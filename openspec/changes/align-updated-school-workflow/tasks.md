# Tasks

## 1. Foundation and schema

- [ ] 1.1 Add additive Drizzle schema/migrations for school settings, audit logs, role alignment, RFID devices/cards/events, attendance adjustments, notification tables, payment metadata/idempotency, and result revisions; verify `npm run db:generate` and `npm run db:migrate:local` succeed.
- [ ] 1.2 Add shared domain types/validation schemas for new config and workflow payloads; verify `npm run typecheck` passes for the new schema/types.

## 2. Role and access alignment

- [ ] 2.1 Update auth config/permissions/session guards to Admin/Applicant-only roles and status-gated access; verify unauthorized role/ownership action tests fail before and pass after.
- [ ] 2.2 Replace teacher/admin-student route structure and navigation with Admin/Applicant portals and remove teacher-only UI paths; verify protected routes redirect/deny correctly by role.

## 3. Admissions, setup, and lifecycle

- [ ] 3.1 Implement school setup/profile/policy settings services, actions, and Admin pages using configured values only; verify settings persistence and validation tests.
- [ ] 3.2 Update admissions/placement workflows for Applicant-owned drafts, review states, capacity-safe placement, and audit logging; verify placement cannot overfill sections and audit rows are created.
- [ ] 3.3 Implement student lifecycle/year-end outcomes (promote/repeat/graduate/left-transfer/hold) with preserved history and post-exit access policy checks; verify year-end/history tests.

## 4. RFID attendance

- [ ] 4.1 Implement Admin device/card management services/actions/UI with deactivation/replacement and audit records; verify device/card lifecycle tests.
- [ ] 4.2 Implement authenticated RFID scan ingestion/sync route handlers with idempotent event storage and daily outcome derivation; verify duplicate replay and offline-sync tests.
- [ ] 4.3 Implement attendance exception review, immutable correction adjustments, and manual fallback reconciliation; verify correction history and no-overwrite tests.

## 5. Fees, receipts, and reporting

- [ ] 5.1 Update fee due/payment flows with method/reference/idempotency, atomic receipt creation, and balance-safe retries; verify duplicate-submission tests create one payment/receipt.
- [ ] 5.2 Implement void/refund/waiver/cancel-safe lifecycle actions and daily collection/cash-closing reports with exports; verify net totals include voids/refunds correctly.
- [ ] 5.3 Implement configurable reminder/penalty scheduling rules (no invented defaults) and idempotent charge/reminder generation; verify scheduler rerun does not duplicate reminders/penalties.

## 6. Notifications and messaging

- [ ] 6.1 Implement notification config/template/subscription/queue services with Worker-compatible HTTP provider adapters; verify provider failures do not block source workflows.
- [ ] 6.2 Wire absence-confirmation, fee-reminder, and correction-message events with dedupe keys and retry limits; verify delivery-status and one-per-day absence-alert tests.
- [ ] 6.3 Add Admin notification status views and operational logging/alerts for failed deliveries; verify status rendering and retry visibility.

## 7. Exams, results, notices, dashboards

- [ ] 7.1 Implement exam registration/conflict checks and configurable admit-card eligibility/exception flows; verify conflict and eligibility tests.
- [ ] 7.2 Implement marks validation, publish blocking, and versioned result corrections/withdrawals with audit history; verify unpublished results are hidden and revisions preserved.
- [ ] 7.3 Implement targeted notices preview/publish and Admin/Applicant dashboards with required summaries; verify audience filtering and dashboard metric tests.

## 8. Verification and operational readiness

- [ ] 8.1 Add automated tests for authz/ownership, admissions placement, RFID idempotency, payment idempotency/voids, result revision, notifications dedupe/retry, and year-end rollover; verify the test suite passes.
- [ ] 8.2 Update docs/runbooks for migrations, backup/restore drill, RFID manual fallback, and notification/provider configuration; verify documented commands/procedures match implementation.

## Workflow follow-up

- Verify the change artifacts cover the approved requirements before implementation starts.
- Apply the change in a new implementation request/workflow after artifact review.
- Run `openspec verify` and archive the change only after implementation and review requirements are satisfied.
