# Spec Delta

## Purpose

Manage the admission journey from application to approved placement so applicants and Admins can complete enrollment decisions with clear status, ownership, and capacity controls.

## ADDED Requirements

### Requirement: Applicant can submit and maintain their own application
The system SHALL allow an Applicant to create, view, update, and resubmit only their own admission application according to the application's current status.

#### Scenario: Applicant submits a complete application
- **WHEN** an Applicant submits an application with required fields, valid class/stream/subject choices, and required documents
- **THEN** the system stores the application, assigns an application reference, and sets status to `Submitted`

#### Scenario: Applicant edits only when changes are requested
- **WHEN** an Applicant attempts to edit an application that is not in a changes-requested state
- **THEN** the system rejects the edit and keeps the existing application unchanged

### Requirement: Admin reviews applications with explicit decisions
The system SHALL allow an Admin to review submitted applications and record an explicit decision of changes needed, approved, or rejected with a reason when required.

#### Scenario: Admin requests corrections
- **WHEN** an Admin marks a submitted application as changes needed and provides a correction message
- **THEN** the system records the decision, makes the message visible to the owning Applicant, and allows the Applicant to resubmit

#### Scenario: Admin rejects an application
- **WHEN** an Admin rejects an application
- **THEN** the system records the rejected status and reason and prevents placement of that application unless a later authorized review changes its status

### Requirement: Placement creates or links the student record safely
The system SHALL place an approved application into a class and section only when capacity and eligibility checks pass, and SHALL create or link the student enrollment record without exceeding section limits.

#### Scenario: Approved application is placed
- **WHEN** an Admin places an approved application into a section with available seats
- **THEN** the system creates or links the student record, assigns required student identifiers, creates the enrollment for the academic year, and keeps the Applicant account as the same login

#### Scenario: Section is full
- **WHEN** an Admin attempts to place an approved application into a section that has no available seat
- **THEN** the system blocks the placement, does not exceed the seat limit, and leaves the application in an approved awaiting-placement state defined by school policy

### Requirement: Applicant-owned drafts and uploads are controlled
The system SHALL allow an Applicant to delete only their own unsubmitted draft data and their own uploaded files that are not required to preserve a submitted or finalized school record.

#### Scenario: Applicant deletes an unsubmitted upload
- **WHEN** an Applicant deletes a file attached to their own unsubmitted draft
- **THEN** the system removes the file from applicant access and prevents its use in future submission unless uploaded again

#### Scenario: Applicant cannot delete submitted record history
- **WHEN** an Applicant attempts to delete a submitted application record or a school-retained document required by policy
- **THEN** the system denies the deletion and preserves the record
