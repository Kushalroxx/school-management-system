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
    APPLICATION ||--o| STUDENT : becomes
    STUDENT }o--o{ GUARDIAN : has
    STUDENT ||--o{ ENROLMENT : has
    CLASS_SECTION ||--o{ ENROLMENT : contains
    CLASS_SECTION }o--o{ SUBJECT : studies
    ENROLMENT ||--o{ INVOICE : billed
    INVOICE ||--o{ PAYMENT : settled_by
    PAYMENT ||--|| RECEIPT : produces
    EXAM ||--o{ ADMIT_CARD : issues
    ENROLMENT ||--o{ ADMIT_CARD : receives
    EXAM ||--o{ MARK : records
    ENROLMENT ||--o{ MARK : earns
    SUBJECT ||--o{ MARK : for
```

## 5. Marks Entry, Approval & Correction Flow

```mermaid
flowchart LR
    T["Teacher Draft Entry<br/>(0..Max or AB)"] --> CHK["Admin Completeness Check"]
    CHK --> CALC["Auto Totals, % & Grades<br/>(Board rules, >=33% pass)"]
    CALC --> PUB["Publish Results<br/>(Report cards available)"]
    PUB -. "Approved correction" .-> CALC
```
