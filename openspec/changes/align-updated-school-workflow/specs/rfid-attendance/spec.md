# Spec Delta

## Purpose

Record student attendance from authorized RFID scans and give Admins safe tools to review exceptions, so attendance is timely, traceable, and reliable under real school conditions.

## ADDED Requirements

### Requirement: Admin manages RFID devices and card assignments
The system SHALL allow an Admin to register RFID devices, assign them to approved locations, and map, replace, or deactivate student RFID cards.

#### Scenario: Lost card is deactivated
- **WHEN** an Admin deactivates a student's RFID card and maps a replacement card
- **THEN** the system stops accepting the old card for attendance and accepts only the active mapped replacement for future scans

#### Scenario: Device identity is required
- **WHEN** an attendance scan request is received from an unregistered or revoked device identity
- **THEN** the system rejects the scan for attendance recording and records the event as unauthorized device activity for Admin review

### Requirement: Scan ingestion is authenticated and idempotent
The system SHALL accept attendance scans only from authenticated devices and MUST process duplicate or retried scan events without creating duplicate attendance records.

#### Scenario: Valid first scan creates an attendance event
- **WHEN** an authenticated device sends a valid scan for an active mapped student within the configured attendance window
- **THEN** the system stores the scan event and creates or updates the day's attendance outcome according to configured attendance rules

#### Scenario: Duplicate retry does not create a second record
- **WHEN** the same scan event is received again because of a retry or network replay
- **THEN** the system recognizes the event as a duplicate and does not create a second attendance record

### Requirement: Attendance outcomes follow configured review rules
The system SHALL assign attendance states using school-configured rules for arrival, late cutoff, absence confirmation, leave, missing scans, and device-sync issues.

#### Scenario: Missing scan is marked for review
- **WHEN** the attendance cutoff passes and no valid scan exists for an enrolled student without approved leave
- **THEN** the system marks the record as `No scan / Review required` unless a school-approved rule explicitly permits automatic absence

#### Scenario: Late scan is recorded as late
- **WHEN** a valid scan arrives after the configured on-time window but within the configured late window
- **THEN** the system records the attendance outcome as `Late`

### Requirement: Corrections preserve original scan history
The system MUST preserve original scan events and attendance outcomes. Manual corrections SHALL require a reason and create an auditable adjustment record.

#### Scenario: Admin corrects attendance
- **WHEN** an Admin changes an attendance outcome after review
- **THEN** the system stores the reason, Admin identity, timestamp, previous value, and new value while keeping the original scan/event history

#### Scenario: Offline sync is reconciled
- **WHEN** a device uploads queued scan events after connectivity is restored
- **THEN** the system validates event identity and timestamps, applies eligible scans, and exposes sync status for Admin reconciliation
