# Proposal

## Why

The updated requirements in `docs/school_workflow_updared.md` define a different product direction than the current codebase: a two-role (Admin, Applicant) school MVP with RFID-driven attendance, notifications/reminders, auditable financial operations, and safe record lifecycle controls. The codebase currently implements a partial three-role system (admin/teacher/student) with manual attendance and no audit/notification/reminder/RFID/void-reporting infrastructure, so a coordinated change is needed to align behavior, data model, and workflows with the approved requirements.

## What Changes

- Align product access to exactly two application roles: **Admin** and **Applicant** (Applicant becomes enrolled-student portal account after approval). **BREAKING**: remove/replace teacher-role routes, actions, navigation, and role assumptions.
- Add school setup/settings capabilities for school profile, timezone, academic/operational policy configuration, and Admin security/operations controls.
- Harden admissions and placement to match the updated workflow (status-based applicant portal, correction loop, placement constraints, explicit awaiting-placement/waitlist handling as approved, applicant-owned draft/file deletion rules).
- Replace manual-only attendance with RFID-first attendance: device registration/auth, card mapping lifecycle, scan ingestion API, idempotent event processing, attendance states, exception review, immutable corrections, offline sync reconciliation, and manual fallback.
- Expand fees/receipts into auditable collections: payment method/reference/idempotency, duplicate prevention, receipt/void/refund handling, reminder/penalty rule configuration (values provided by school policy), daily collection report, and day-end cash closing.
- Add notifications/messaging: push subscription and SMS delivery abstractions (HTTP provider, Worker-compatible), templates, queue/retry/idempotency, delivery status, absence alerts, fee reminders, and correction messages.
- Expand exams/results: exam registration/timetable conflict checks, configurable admit-card eligibility, marks validation/publish rules, result revisions/withdrawal with reason, and applicant-visible published artifacts.
- Add notices/dashboards/reporting aligned to Admin/Applicant portals and status-gated visibility.
- Add student lifecycle/year-end outcomes including promote/repeat/graduate/left-transfer/hold-for-review (as approved), history preservation, and post-exit access policy handling.
- Add cross-cutting governance: audit log, safe delete/restore/void/cancel/waive rules, backup/restore procedures, and monitoring for critical failures. **BREAKING**: destructive deletes for protected financial/academic/audit records are disallowed.

## Capabilities

### New Capabilities
- `role-based-access`: Enforce Admin/Applicant-only access, status-based portal visibility, and server-side authorization for all sensitive reads/writes.
- `school-setup`: Manage school profile, timezone, academic setup, and configurable school-policy settings used by workflows.
- `admissions-placement`: Handle applicant registration/application, review/correction decisions, section placement, and student-record creation.
- `rfid-attendance`: Capture RFID attendance events and manage devices, cards, exceptions, corrections, and fallback reconciliation.
- `fees-receipts`: Manage fee plans/dues, payments/receipts, collection reporting, and approved overdue/void/refund/waiver controls.
- `notifications-messaging`: Deliver and track push/SMS notifications for absence and fee workflows with safe retries and idempotency.
- `exams-results`: Manage exam schedules, admit-card eligibility, marks validation, result publication, and controlled revisions.
- `notices-dashboards`: Provide role-appropriate notices and dashboard summaries for operational and student-facing workflows.
- `student-lifecycle`: Manage year-end progression, graduation/exit states, and preservation of historical records.
- `audit-and-record-safety`: Record sensitive actions and enforce non-destructive record lifecycle, backup, and operational safety controls.

### Modified Capabilities
- None (no existing OpenSpec specs).

## Impact

- **Auth/roles:** `lib/auth/config.ts`, `lib/auth/permissions.ts`, `lib/auth/session.ts`, auth actions/pages, role redirects/layouts/nav.
- **Data model/migrations:** `lib/db/schema.ts`, new Drizzle migrations for school settings, RFID, notifications, audit/logical-delete/payment metadata/revisions/reminders/penalties/cash closing.
- **Server actions/services:** `app/actions/*`, `lib/services/*`, validation schemas in `lib/validations/*` for all affected modules.
- **Routes/UI:** admin/student dashboard and module pages; remove teacher pages; add RFID/settings/notifications/reporting views.
- **APIs:** add authenticated RFID ingestion endpoint(s); keep auth/uploadthing/health; add notification/webhook endpoints only if required by approved providers.
- **Integrations:** UploadThing remains for documents/photos; add Worker-compatible HTTP SMS/push provider adapters and scheduled job runner.
- **Operations:** backup/restore scripts/runbooks, monitoring, migration/backfill for existing role/data records.
- **Policy dependency:** penalty rates/schedules/provider choices/attendance cutoff rules remain externally approved configuration and must not be invented.
