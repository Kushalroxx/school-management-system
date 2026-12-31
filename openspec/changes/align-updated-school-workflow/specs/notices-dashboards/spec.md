# Spec Delta

## Purpose

Show the right operational information and notices to Admins and Applicants so each user can act on current tasks without seeing unrelated or unauthorized data.

## ADDED Requirements

### Requirement: Admin dashboard summarizes actionable school operations
The system SHALL present an Admin dashboard with actionable summaries for admissions, attendance exceptions, fees/collections, exams/results, and notice activity relevant to the active school context.

#### Scenario: Admin sees pending operational items
- **WHEN** an Admin opens the dashboard
- **THEN** the system shows current counts or summaries for pending admission reviews, attendance exceptions, due/collection items, and exam or result tasks

#### Scenario: Dashboard data respects school-day context
- **WHEN** the Admin views daily collection or attendance summaries
- **THEN** the system calculates those summaries using the configured school timezone and selected date context

### Requirement: Applicant dashboard is status-appropriate
The system SHALL present an Applicant dashboard that reflects the account's current application or enrollment status and includes only authorized next actions.

#### Scenario: Applicant with submitted application sees application status
- **WHEN** an Applicant with no approved placement signs in
- **THEN** the dashboard shows application status and any correction request instead of enrolled-student-only modules

#### Scenario: Enrolled Applicant sees student summary
- **WHEN** an enrolled Applicant signs in
- **THEN** the dashboard shows authorized summaries such as attendance, dues, exam/admit-card availability, published results, and notices

### Requirement: Notices are targeted and previewed before publication
The system SHALL allow an Admin to target notices to the whole school or a selected class, section, stream, or subject group and preview the audience before publishing.

#### Scenario: Targeted notice reaches matching Applicant
- **WHEN** an Admin publishes a notice for a specific class or section
- **THEN** only Applicants whose enrollment matches that audience can view the notice

#### Scenario: Admin previews notice audience
- **WHEN** an Admin prepares a notice for publication
- **THEN** the system shows the selected audience before the publish action is completed
