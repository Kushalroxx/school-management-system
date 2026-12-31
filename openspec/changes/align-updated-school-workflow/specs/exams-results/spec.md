# Spec Delta

## Purpose

Manage exam schedules, eligibility, marks, and published results so students receive accurate exam information and results are released only after validated review.

## ADDED Requirements

### Requirement: Admin can schedule exams without invalid conflicts
The system SHALL allow an Admin to create exams and papers for configured classes and subjects, and MUST prevent invalid timetable or subject-registration conflicts.

#### Scenario: Valid paper is scheduled
- **WHEN** an Admin creates an exam paper with valid date, time, marks, and subject mapping
- **THEN** the system saves the paper and makes it available for eligibility, admit-card, and marks workflows

#### Scenario: Conflicting schedule is rejected
- **WHEN** an Admin schedules a paper that conflicts with an existing timetable constraint for the same student exam scope
- **THEN** the system rejects the schedule and identifies the conflict

### Requirement: Admit-card eligibility follows configured rules
The system SHALL determine admit-card availability from school-configured eligibility rules and SHALL record any Admin-approved exception.

#### Scenario: Eligible student can access admit card
- **WHEN** a student meets all configured admit-card eligibility rules for an exam
- **THEN** the system allows the Applicant account to view and download the admit card

#### Scenario: Exception is required and approved
- **WHEN** a student does not meet an eligibility rule and an Admin records an approved exception with reason
- **THEN** the system allows admit-card access for that exam and stores the exception audit record

### Requirement: Marks validation blocks invalid publication
The system SHALL validate marks entry for registered subject enrollment, missing values, absent handling, and maximum marks before publication.

#### Scenario: Invalid mark is rejected
- **WHEN** an Admin enters a mark above the configured maximum or for a student not registered for the subject
- **THEN** the system rejects the entry and does not publish or store it as a valid result

#### Scenario: Missing marks block publication
- **WHEN** an Admin attempts to publish results while required marks are missing or unresolved
- **THEN** the system blocks publication and reports the blocking validation errors

### Requirement: Published results are versioned and correctable
The system SHALL publish results only after successful validation and SHALL preserve prior published result versions when an authorized correction is made.

#### Scenario: Applicant views only published results
- **WHEN** an Applicant opens results before an exam result is published
- **THEN** the system does not show unpublished marks or unpublished report cards

#### Scenario: Authorized correction creates a new result revision
- **WHEN** an authorized Admin corrects a published result with a reason
- **THEN** the system preserves the previous published version, stores a new revision, and records who made the change and why
