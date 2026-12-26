# School Management System: Architecture & Workflow Diagrams

Companion documents: `school-workflows.md` and `school-requirements.md`

## 1. End-to-End Lifecycle & Year-End Flow

```mermaid
flowchart LR
    A["Setup<br/>(Year, classes, fees, rules)"] --> B["Admission<br/>(Apply, verify, approve, ID)"]
    B --> C["Fees & Receipts<br/>(Unpaid -> Partly paid -> Paid)"]
    C --> D["Classes & Attendance<br/>(Daily & monthly totals)"]
    D --> E["Exam & Admit Card<br/>(Schedule, 75% + dues check)"]
    E --> F["Marks & Results<br/>(Grades, publish, report card)"]
    F --> G{"Year End"}
    G -- "Promote / Repeat" --> C
    G -- "Graduate / Left" --> H["Stored History<br/>(Records, receipts, audit log)"]
```

## 2. Admission Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> ChangesNeeded : Admin requests changes
    ChangesNeeded --> Submitted : Applicant resubmits
    Submitted --> Approved : Seat available & approved
    Submitted --> Rejected : Rejected with reason
    Approved --> [*]
    Rejected --> [*]
```

## 3. Fee & Admit Card Eligibility Gate

```mermaid
flowchart TD
    I["Invoice Created<br/>(Class + Stream + Subject fees)"] --> P{"Payment Recorded?"}
    P -- "No" --> U["Unpaid"]
    P -- "Partial / Pending cheque" --> PP["Partly Paid"]
    P -- "Cleared in full" --> PD["Paid"]
    U --> E{"Balance == 0 or Waiver Approved<br/>AND Attendance >= 75%?"}
    PP --> E
    PD --> E
    E -- "Yes" --> AC["Admit Card Issued<br/>(Single or bulk print)"]
    E -- "No" --> BLK["Admit Card Blocked<br/>(Show reason & balance)"]
```

## 4. Core Domain Entity Relationship Diagram

```mermaid
erDiagram
    APPLICATION |o--o| STUDENT : becomes
    STUDENT ||--o{ ENROLMENT : "has each year"
    SCHOOL_CLASS ||--o{ SECTION : divided_into
    SECTION ||--o{ ENROLMENT : holds
    STREAM |o--o{ ENROLMENT : "chosen in 11 and 12"
    ENROLMENT }o--o{ SUBJECT : takes
    TEACHER }o--o{ SECTION : teaches
    TEACHER }o--o{ SUBJECT : teaches
    ENROLMENT ||--o{ ATTENDANCE : records
    ENROLMENT ||--o{ FEE_DUE : owes
    FEE_DUE ||--o{ RECEIPT : paid_by
    EXAM ||--o{ PAPER : schedules
    SUBJECT ||--o{ PAPER : for
    ENROLMENT ||--o{ MARK : earns
    PAPER ||--o{ MARK : records
```

## 5. Marks Entry, Approval & Correction Flow

```mermaid
flowchart LR
    T["Teacher Draft Entry<br/>(0..Max or AB)"] --> CHK["Admin Completeness Check"]
    CHK --> CALC["Auto Totals, % & Grades<br/>(Board rules, >=33% pass)"]
    CALC --> PUB["Publish Results<br/>(Report cards available)"]
    PUB -. "Approved correction" .-> CALC
```
