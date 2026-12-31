# Spec Delta

## Purpose

Manage student charges, payments, receipts, and daily collections so school fee handling is accurate, traceable, and safe from duplicate or destructive financial actions.

## ADDED Requirements

### Requirement: Admin can configure and post student dues
The system SHALL allow an Admin to configure fee structures and create student dues based on approved class, stream, subject, and semester rules.

#### Scenario: Dues are created for eligible students
- **WHEN** an Admin creates semester dues for a valid class or student selection
- **THEN** the system calculates or applies the configured charge items, stores the due record, and shows the resulting balance

#### Scenario: Missing fee configuration blocks due creation
- **WHEN** an Admin attempts to create dues for a student scope that has no applicable fee configuration
- **THEN** the system blocks the creation and reports the missing configuration

### Requirement: Payment recording is idempotent and receipted
The system SHALL record each accepted payment with a unique reference or idempotency key and SHALL issue at most one receipt for that accepted payment.

#### Scenario: Successful payment creates one receipt
- **WHEN** an Admin records a valid payment within the outstanding balance
- **THEN** the system stores the payment, updates the balance, creates one unique receipt, and makes the receipt visible to authorized users

#### Scenario: Retried payment request does not duplicate records
- **WHEN** the same payment submission is retried with the same idempotency key or provider reference
- **THEN** the system returns the original recorded result and does not create a duplicate payment or duplicate receipt

### Requirement: Financial corrections are non-destructive
The system MUST NOT permanently delete payment, receipt, or audit-protected financial records. Corrections SHALL use authorized void, refund, waiver, or adjustment records with reason and audit history.

#### Scenario: Admin voids a payment
- **WHEN** an authorized Admin voids a recorded payment with a reason
- **THEN** the system preserves the original payment and receipt records, marks the payment as voided, updates balances and reports, and stores the audit entry

#### Scenario: Unauthorized destructive delete is rejected
- **WHEN** any user attempts to permanently delete a payment, receipt, or protected financial ledger record
- **THEN** the system rejects the action and preserves the record

### Requirement: Daily collection reporting is accurate
The system SHALL provide an Admin daily collection report for a selected school day that includes totals by payment method, receipt counts, voids/refunds, penalty totals, and net collected amount.

#### Scenario: Daily report reflects a void
- **WHEN** a payment recorded on a day is later voided
- **THEN** the daily collection report shows the original collection and the voided amount separately and calculates net totals correctly

#### Scenario: Admin exports the daily report
- **WHEN** an Admin exports or prints the daily collection report for a selected date
- **THEN** the system produces a report using the same totals and line items shown in the dashboard for that date
