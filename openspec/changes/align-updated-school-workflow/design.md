# Design

## Context

The current system is a Next.js 16/Drizzle/D1/Better Auth MVP with three roles (`admin`, `teacher`, `student`), manual attendance, basic fees/receipts, exams/results, notices, and year-end flows. See `proposal.md` (Why/What Changes) and `docs/OPENSPEC_CODEBASE_GAP_ANALYSIS.md` for the inspected gap baseline. The target behavior is defined by `docs/school_workflow_updared.md` and the delta specs in this change.

Constraints:
- Preserve the existing stack and App Router/Server Action pattern (`AGENTS.md`).
- D1/SQLite: no interactive transactions; use `db.batch()` for atomic multi-write operations.
- Workers runtime: no SMTP/nodemailer; external integrations must use HTTP-compatible providers.
- Sensitive records must not be destructively deleted; money remains integer paise.
- No school policy values (penalty rates, reminder schedules, attendance cutoffs, provider choices) may be invented.

## Goals / Non-Goals

**Goals:**
- Provide a coherent implementation plan to align code, schema, and workflows to the new capability specs.
- Keep authorization server-side and auditable for all sensitive mutations.
- Make attendance/payments/notifications idempotent and safe under retries/outages.
- Support incremental delivery behind explicit policy configuration.

**Non-Goals:**
- Implementing the change in this planning workflow.
- Selecting SMS/push vendors, DLT templates, or school policy values.
- Migrating to PostgreSQL or introducing non-required infrastructure.
- Adding mobile apps, biometrics, WhatsApp/email delivery, or other post-MVP features.

## Decisions

### 1. Role model: normalize to Admin/Applicant with a migration shim
- **Decision:** Replace role enums/permissions with `admin` and `applicant` (UI labels Admin/Applicant). Map existing `student` accounts to `applicant`; block teacher-only surfaces. Existing teacher accounts/data require an explicit admin-approved migration mapping before enabling the new role gate.
- **Rationale:** The updated workflow requires exactly two roles. A shim avoids silent privilege loss.
- **Alternatives:** Keep `teacher` internally (rejected: conflicts with spec). Recreate accounts (rejected: breaks ownership/history).

### 2. Policy/config store is data-driven
- **Decision:** Add school/profile/policy tables for timezone, attendance windows, admit-card eligibility, reminder/penalty rules, notification settings, and post-exit access. Workflows read config and no-op/flag when required policy is missing.
- **Rationale:** Requirements prohibit invented business rules and require configurable school policy.
- **Alternatives:** Hard-code defaults (rejected). Environment variables only (rejected: admin-managed, auditable settings needed).

### 3. Audit log as append-only cross-cutting service
- **Decision:** Add an `audit_logs` table and `lib/services/audit.ts` helper used by server actions/services for sensitive mutations. Store actor, action, entity type/id, reason, before/after JSON, timestamp; no update/delete APIs.
- **Rationale:** Specs require traceability and non-destructive history.
- **Alternatives:** Per-table ad-hoc logs only (rejected: inconsistent coverage).

### 4. Safe lifecycle instead of destructive deletes
- **Decision:** Add lifecycle metadata/actions by record type: soft-delete/restore for eligible setup records; void/cancel/waive for financial records; withdraw/correct revisions for published results; immutable events for attendance scans. UI labels map to safe actions.
- **Rationale:** Required by audit/record-safety and financial specs.
- **Alternatives:** Physical deletes with manual DB recovery (rejected).

### 5. RFID ingestion uses dedicated authenticated route handlers
- **Decision:** Add route handlers under `app/api/rfid/*` (or equivalent) for device event ingestion/sync; authenticate devices by stored credential/secret hash; validate payloads with zod; enforce event-id uniqueness and idempotent upserts.
- **Rationale:** Device calls are external integrations (not browser form actions) and need explicit auth/rate limiting.
- **Alternatives:** Server action (rejected: wrong trust boundary). UID-only trust (rejected: spoofable).

### 6. Attendance model separates raw events from daily outcomes
- **Decision:** Store immutable `rfid_scan_events`; derive/update `attendance_records` (or equivalent daily outcome) with states `present`, `late`, `absent`, `leave`, `no_scan_review_required`. Corrections create `attendance_adjustments` linked to original outcome.
- **Rationale:** Supports idempotency, offline reconciliation, and auditable corrections.
- **Alternatives:** Overwrite one status row (rejected: loses history).

### 7. Payments use idempotency keys and append-only financial records
- **Decision:** Add payment method/reference/idempotency key fields; unique constraint for idempotency/reference scope; create receipt on accepted payment; void/refund create linked reversal records and balance recomputation.
- **Rationale:** Prevents duplicate payments/receipts and supports daily net reporting.
- **Alternatives:** Random receipt only (current, insufficient).

### 8. Notifications are queued Worker-compatible jobs
- **Decision:** Add notification templates/subscriptions/queue tables and a provider interface for web push and HTTP SMS. Queue from workflows; process via scheduled cron/trigger endpoint with retry limit and event dedupe keys.
- **Rationale:** Provider latency/outage must not block core workflows; Workers need HTTP adapters.
- **Alternatives:** Send inline (rejected). SMTP (rejected on Workers).

### 9. D1-safe atomicity and migration strategy
- **Decision:** Use `db.batch()` for multi-table mutations (placement, payment+receipt+ledger, result publish/revision, scan apply+outcome+audit). Add additive migrations, backfill scripts for role/status/payment metadata, then switch reads/writes.
- **Rationale:** D1 lacks interactive transactions; existing code already uses batches.
- **Alternatives:** `db.transaction()` (rejected by platform constraint).

## Risks / Trade-offs

- [Role migration breaks existing users] → Require pre-migration audit of teacher/student rows, explicit mapping approval, and rollback-safe additive migration.
- [RFID hardware/provider variability] → Define adapter contract and idempotent event schema; keep manual fallback.
- [Notification provider failures/DLT constraints] → Queue with retries/status; keep config external; do not block core actions.
- [D1 batch size/limits] → Chunk large batches (existing pattern) and keep operations bounded.
- [Policy ambiguity delays behavior] → Ship config-driven gates and visible "configuration required" states, not guessed defaults.
- [Existing dirty/unrelated workspace files] → Do not revert unrelated changes; keep implementation commits scoped.

## Migration Plan

1. Add additive schema/migrations for roles/config/audit/RFID/notifications/financial metadata/revisions (no destructive drops first).
2. Backfill role mapping (`student` -> `applicant`) and legacy records; mark unresolved teacher mappings for admin action.
3. Deploy read-compatible code paths, then enable new authorization and workflow gates.
4. Run data backfill/verification for payment references, receipt integrity, attendance state mapping, and audit bootstrap where needed.
5. Enable scheduled jobs/notification processing after provider config is present.
6. Rollback: disable new endpoints/jobs via config/feature flags, retain additive tables, and restore from D1 backup if data corruption occurs.

## Open Questions

- Which existing teacher accounts/workflows map to Admin responsibilities, and who approves that migration?
- What are the school-approved values for attendance cutoff/late/leave rules, reminder schedule, penalty formula/cap, admit-card eligibility, and post-exit access?
- Which SMS/push providers and approved templates will be used (including India DLT details)?
- Is "approved awaiting placement" represented as a separate status or a policy/state view over approved unplaced applications?
