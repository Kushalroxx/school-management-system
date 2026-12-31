# Spec Delta

## Purpose

Provide the Admin with a single place to define school identity, academic structure, and policy settings so every workflow uses consistent, school-approved rules.

## ADDED Requirements

### Requirement: Admin can manage school profile and academic calendar
The system SHALL allow an Admin to configure school profile details and academic years, including the active academic year used by operations.

#### Scenario: Active academic year is selected
- **WHEN** an Admin sets an academic year as active
- **THEN** the system marks that year as the active year and uses it as the default context for academic-year-scoped setup and operations

#### Scenario: Invalid academic year dates are rejected
- **WHEN** an Admin saves an academic year whose end date is not after its start date
- **THEN** the system rejects the change and shows a validation error

### Requirement: Admin can configure academic structure
The system SHALL allow an Admin to create and maintain classes, sections, seat limits, streams, subjects, and board or subject-combination rules for an academic year.

#### Scenario: Section seat limit is required
- **WHEN** an Admin attempts to save a section without a positive seat limit
- **THEN** the system rejects the section and does not create or update it

#### Scenario: Subject choice is validated against configured rules
- **WHEN** an application or enrollment selection includes subjects that violate configured class, stream, or board-rule constraints
- **THEN** the system rejects the invalid selection and identifies the rule that was not satisfied

### Requirement: Operational policies are configurable without invented defaults
The system SHALL store school-approved operational policy settings needed by workflows, including attendance handling, admit-card eligibility, fee reminder/penalty rules, and notification timing. The system MUST NOT apply a business policy value unless it has been configured or explicitly approved for use.

#### Scenario: Unconfigured penalty rule does not create charges
- **WHEN** a fee becomes overdue and no school-approved overdue penalty rule is configured
- **THEN** the system does not add an overdue penalty charge

#### Scenario: Admin updates a policy setting
- **WHEN** an Admin saves a valid policy setting
- **THEN** the system uses the saved setting for subsequent workflow decisions and preserves the change in the audit record
