# School Management System — ERD (MVP)
```mermaid
erDiagram
    USER_ACCOUNT ||--o{ APPLICATION : reviews
    USER_ACCOUNT o|--o| STUDENT : account_for
    APPLICATION ||--o| STUDENT : approved_as
    STUDENT ||--o{ CLASS_ENROLLMENT : enrolls
    CLASS ||--o{ CLASS_ENROLLMENT : contains
    ACADEMIC_YEAR ||--o{ CLASS_ENROLLMENT : year
    CLASS ||--o{ CLASS_SUBJECT : offers
    SUBJECT ||--o{ CLASS_SUBJECT : included
    ACADEMIC_YEAR ||--|{ SEMESTER : contains
    CLASS ||--o{ FEE_STRUCTURE : priced_for
    SEMESTER ||--o{ FEE_STRUCTURE : fee_period
    STUDENT ||--o{ FEE_DUE : owes
    FEE_STRUCTURE ||--o{ FEE_DUE : generates
    FEE_DUE ||--o{ PAYMENT : paid_by
    PAYMENT ||--|| RECEIPT : generates
    CLASS ||--o{ EXAM : holds
    ACADEMIC_YEAR ||--o{ EXAM : year
    SEMESTER ||--o{ EXAM : period
    EXAM ||--|{ EXAM_SCHEDULE : schedules
    SUBJECT ||--o{ EXAM_SCHEDULE : scheduled
    EXAM ||--o{ ADMIT_CARD : issues
    STUDENT ||--o{ ADMIT_CARD : receives
    EXAM ||--o{ MARK : contains
    STUDENT ||--o{ MARK : earns
    SUBJECT ||--o{ MARK : subject
    USER_ACCOUNT ||--o{ NOTICE : creates
    CLASS o|--o{ NOTICE : optional_target

    USER_ACCOUNT {
      bigint user_id PK
      string username UK
      string email UK
      string password_hash
      enum role
      bigint student_id FK
    }
    APPLICATION {
      bigint application_id PK
      string applicant_name
      string email
      string photo_url
      enum status
      bigint reviewed_by_user_id FK
    }
    STUDENT {
      bigint student_id PK
      string student_code UK
      bigint source_application_id FK,UK
      enum status
      date left_date
      string leaving_reason
    }
    ACADEMIC_YEAR {
      bigint academic_year_id PK
      string label UK
      date start_date
      date end_date
    }
    CLASS {
      bigint class_id PK
      string class_name UK
      boolean is_final_class
    }
    CLASS_ENROLLMENT {
      bigint enrollment_id PK
      bigint student_id FK
      bigint class_id FK
      bigint academic_year_id FK
      string roll_number
      enum status
    }
    SUBJECT {
      bigint subject_id PK
      string subject_code UK
      string subject_name
      decimal max_marks_default
    }
    CLASS_SUBJECT {
      bigint class_subject_id PK
      bigint class_id FK
      bigint subject_id FK
    }
    SEMESTER {
      bigint semester_id PK
      bigint academic_year_id FK
      int semester_no
      string semester_name
    }
    FEE_STRUCTURE {
      bigint fee_structure_id PK
      bigint class_id FK
      bigint semester_id FK
      decimal amount
      date due_date
    }
    FEE_DUE {
      bigint fee_due_id PK
      bigint student_id FK
      bigint fee_structure_id FK
      decimal amount_charged
    }
    PAYMENT {
      bigint payment_id PK
      bigint fee_due_id FK
      decimal amount_paid
      date payment_date
      bigint recorded_by_user_id FK
    }
    RECEIPT {
      bigint receipt_id PK
      bigint payment_id FK,UK
      string receipt_number UK
      datetime issued_at
    }
    EXAM {
      bigint exam_id PK
      bigint class_id FK
      bigint academic_year_id FK
      bigint semester_id FK
      string exam_name
      enum result_status
    }
    EXAM_SCHEDULE {
      bigint schedule_id PK
      bigint exam_id FK
      bigint subject_id FK
      date exam_date
      time start_time
      time end_time
    }
    ADMIT_CARD {
      bigint admit_card_id PK
      bigint exam_id FK
      bigint student_id FK
      boolean fee_exception_allowed
    }
    MARK {
      bigint mark_id PK
      bigint exam_id FK
      bigint student_id FK
      bigint subject_id FK
      decimal marks_obtained
      boolean absent_flag
      decimal max_marks
      string grade
      boolean pass_status
    }
    NOTICE {
      bigint notice_id PK
      bigint created_by_user_id FK
      string title
      string body
      enum target_type
      bigint target_class_id FK
      datetime published_at
    }
```

## Key implementation constraints
- `STUDENT.student_code`, `RECEIPT.receipt_number`, and all login identifiers are unique.
- `CLASS_ENROLLMENT`: unique `(student_id, academic_year_id)` and `(class_id, academic_year_id, roll_number)`.
- `CLASS_SUBJECT`: unique `(class_id, subject_id)`.
- `FEE_STRUCTURE`: unique `(class_id, semester_id)`.
- `FEE_DUE`: unique `(student_id, fee_structure_id)` to avoid duplicate semester dues.
- `PAYMENT.amount_paid > 0`; payment must not exceed the outstanding balance of its fee due.
- `MARK`: unique `(exam_id, student_id, subject_id)`; marks are 0..max_marks or absent.
- `ADMIT_CARD`: unique `(exam_id, student_id)`; issue if total outstanding balance is zero unless exception is allowed.
- Published results only are visible to students; marks and computed totals are hidden until publication.
- Graduated/Left students remain stored and searchable, but cannot receive new dues or admit cards.
- Store receipt as an immutable record tied to a payment. Do not delete historical payments or student records.
