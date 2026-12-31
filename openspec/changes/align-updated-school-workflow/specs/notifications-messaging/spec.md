# Spec Delta

## Purpose

Deliver attendance and fee notifications through approved push and SMS channels so the right people receive timely messages and Admins can see delivery outcomes.

## ADDED Requirements

### Requirement: Notification delivery uses approved channels and templates
The system SHALL send notifications only through school-approved channels and approved message templates for the supported workflow event.

#### Scenario: Absence alert uses approved channels
- **WHEN** an Admin confirms an absence alert for a student with an eligible contact and registered push subscription
- **THEN** the system queues the approved SMS and push messages for that absence event

#### Scenario: Missing approved configuration blocks sending
- **WHEN** a notification event occurs but required channel configuration or approved template is missing
- **THEN** the system does not send an unapproved message and records the configuration failure for Admin review

### Requirement: Notification processing is asynchronous and idempotent
The system SHALL queue notification delivery so provider latency does not block attendance or payment workflows. The system MUST prevent duplicate notifications for the same event key and MUST limit retries.

#### Scenario: Provider outage does not block payment recording
- **WHEN** a payment is recorded while the messaging provider is unavailable
- **THEN** the system completes the payment workflow and records the related notification as queued or failed for retry

#### Scenario: Duplicate absence event is not sent twice
- **WHEN** the same confirmed absence notification event is processed more than once
- **THEN** the system sends at most one absence alert per student per school day for that event type

#### Scenario: Failed delivery retries within limit
- **WHEN** a queued notification fails due to a transient provider error
- **THEN** the system retries delivery up to the configured retry limit and records each attempt outcome

### Requirement: Admin can review notification status
The system SHALL show Admins notification delivery status, including queued, sent, delivered when provider confirmation is available, or failed.

#### Scenario: Admin inspects a failed message
- **WHEN** an Admin opens notification delivery status for a failed message
- **THEN** the system shows the event type, target channel, failure status, and last attempt time without exposing secrets

### Requirement: Fee reminders and correction messages follow workflow rules
The system SHALL send fee reminders only for unpaid or partly paid dues according to configured schedule rules and SHALL send correction messages when a notified absence is later corrected.

#### Scenario: Paid due stops reminders
- **WHEN** a due balance becomes fully paid
- **THEN** the system stops future scheduled fee reminders for that due

#### Scenario: Corrected absence triggers correction notice
- **WHEN** an Admin corrects an attendance record after an absence alert was sent
- **THEN** the system records and queues an approved correction message for the affected account/contact
