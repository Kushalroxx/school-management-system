# Spec Delta

## Purpose

Define who can use the school system and what each role can see or do, so school staff and applicants use one secure account model with predictable access.

## ADDED Requirements

### Requirement: Only Admin and Applicant roles exist
The system SHALL recognize exactly two application roles: `Admin` and `Applicant`. The system MUST NOT create, assign, or expose any additional login role for staff, teachers, students, guardians, or other users.

#### Scenario: Role assignment is limited to supported roles
- **WHEN** an account is created or its role is changed through an application workflow
- **THEN** the system accepts only `Admin` or `Applicant` and rejects any other role value

#### Scenario: Existing non-conforming role is denied access
- **WHEN** an account with a role outside `Admin` or `Applicant` attempts to access a protected portal route or protected action
- **THEN** the system denies access and does not expose protected data or mutation controls

### Requirement: Applicant account remains the same account after admission
The system SHALL preserve the same authenticated account when an applicant is admitted. Admission MUST change the account's permitted student-facing access based on application and enrollment status, not by creating a separate student login role.

#### Scenario: Approved applicant uses the same login
- **WHEN** an applicant whose admission has been approved signs in with the same account credentials used during application
- **THEN** the system treats the account as the same `Applicant` account and shows enrolled-student portal access allowed by that account's status

### Requirement: Portal access is status-gated and ownership-bound
The system SHALL show Applicant portal menus and data only for records owned by the signed-in Applicant and only when the account's current application or enrollment status permits that feature.

#### Scenario: Applicant cannot view another person's records
- **WHEN** an Applicant requests an application, student profile, attendance, fee, receipt, admit card, result, or notice detail that belongs to another account
- **THEN** the system denies access or returns not-found behavior and does not reveal the other record's contents

#### Scenario: Unadmitted applicant cannot access enrolled-only pages
- **WHEN** an Applicant who has no active admitted enrollment opens an enrolled-student-only page such as attendance history or published report card
- **THEN** the system blocks the enrolled-only view and shows only status-appropriate navigation and information

### Requirement: Sensitive actions require server-side authorization
The system MUST enforce role and permission checks on the server for every protected page, route handler, server action, and data mutation. UI visibility MUST NOT be the only access control.

#### Scenario: Direct action call without permission is rejected
- **WHEN** a user without the required Admin permission submits a protected Admin action directly
- **THEN** the system rejects the action before changing data and records no protected side effect

#### Scenario: Admin access requires an active authenticated Admin session
- **WHEN** a request reaches an Admin-only route or action without an active authenticated Admin session
- **THEN** the system denies access and redirects or returns an authorization error appropriate to the interface
