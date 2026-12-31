# Spec Delta

## Purpose

Protect school records and operations by making sensitive actions traceable, preventing destructive data loss, and supporting recovery from operational failures.

## ADDED Requirements

### Requirement: Sensitive actions create audit records
The system SHALL create an audit record for sensitive actions including approvals, rejections, placement, attendance corrections, payment changes, voids, waivers, result publication, result corrections, card/device changes, record lifecycle actions, and year-end decisions.

#### Scenario: Sensitive action is audited
- **WHEN** an Admin performs a sensitive action
- **THEN** the system stores an audit record containing actor identity, action type, target record, timestamp, and relevant before/after or reason details

#### Scenario: Audit records cannot be edited through normal workflows
- **WHEN** any user attempts to modify or delete an audit record through the application
- **THEN** the system denies the action

### Requirement: Protected records use safe lifecycle actions
The system MUST prevent permanent deletion of protected financial, academic, and audit records. The system SHALL provide safe lifecycle actions such as void, cancel, waive, withdraw, correct, or restore according to record type.

#### Scenario: Protected record is voided instead of deleted
- **WHEN** an Admin chooses to remove a protected record from active use
- **THEN** the system applies the allowed non-destructive lifecycle action and preserves the original record history

#### Scenario: Restore returns an eligible record
- **WHEN** an Admin restores a record that is eligible for restore
- **THEN** the system returns the record to active use and records the restore action in the audit log

### Requirement: Operational safeguards support recovery and fallback
The system SHALL provide documented backup/restore procedures and a manual attendance fallback process for RFID or network outages.

#### Scenario: Backup restore is verified
- **WHEN** an administrator performs the documented restore verification procedure
- **THEN** the procedure confirms that backed-up data can be restored to a usable state

#### Scenario: RFID outage uses manual fallback
- **WHEN** RFID attendance capture is unavailable because of device or network failure
- **THEN** Admins can use the documented manual fallback process and later reconcile records without losing audit history
