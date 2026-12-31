# Spec Delta

## Purpose

Manage year-end and post-enrollment student outcomes so academic progression is controlled, historical records remain intact, and student status is clear.

## ADDED Requirements

### Requirement: Admin can record year-end outcomes with history preserved
The system SHALL allow an Admin to record an eligible student's year-end outcome as promote, repeat, graduate, left/transfer, or hold for review, while preserving prior academic-year history.

#### Scenario: Student is promoted to the next year
- **WHEN** an Admin confirms promotion for an eligible student into a configured next-year class and section
- **THEN** the system creates the next-year placement as configured and keeps prior-year enrollment, attendance, fees, and result history unchanged

#### Scenario: Student is placed on hold
- **WHEN** an Admin marks a student as hold for review
- **THEN** the system does not create a next-year enrollment and keeps the student visible for later Admin action

### Requirement: Exit outcomes are recorded explicitly
The system SHALL record graduation or left/transfer outcomes with an effective date and reason, and SHALL retain related historical records for authorized Admin access.

#### Scenario: Student exits the school
- **WHEN** an Admin marks a student as graduated or left/transfer
- **THEN** the system stores the status, effective date, and reason and prevents new active-enrollment actions except those allowed by policy

#### Scenario: Historical records remain available
- **WHEN** an Admin views a former student's record after exit
- **THEN** the system shows preserved historical applications, attendance, fees, receipts, and published results according to authorization rules

### Requirement: Post-exit Applicant access follows policy
The system SHALL apply the school's configured post-exit Applicant access policy after graduation or exit.

#### Scenario: Post-exit access is limited by policy
- **WHEN** an exited Applicant signs in after the school's configured post-exit access rule is applied
- **THEN** the system allows only the access permitted by that policy and denies restricted actions
