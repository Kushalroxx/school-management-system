# School Management System: MVP Requirements

Companion document: `school-workflows.md`

## 1. Goal

Show a school how one student goes from **application to leaving school** in one system.

## 2. Users

| User                            | Access                                       | What makes life easier                                   |
| ------------------------------- | -------------------------------------------- | -------------------------------------------------------- |
| Student / Applicant (or parent) | Own records only                             | Online form, one screen for dues, self-service downloads |
| Teacher                         | Assigned classes, sections and subjects only | One-screen attendance and marks entry                    |
| System Admin (school office)    | Everything                                   | Enter data once, auto totals, one-click printing         |

## 3. Core domain

| Term              | Meaning                                                                              |
| ----------------- | ------------------------------------------------------------------------------------ |
| Application       | A request for admission                                                              |
| Student           | An approved applicant with a permanent student ID                                    |
| Class / Section   | A class (e.g. 11) divided into sections (A, B, C) with seat limits                   |
| Stream            | Science, Commerce or Arts, from Class 11                                             |
| Subject choice    | A student's approved language, compulsory, elective and additional subjects          |
| Board rules       | Allowed subject combinations, semesters, exam marks and pass marks for a board       |
| Enrolment         | One student's class, section, stream, subjects and roll number for one academic year |
| Fee due / Receipt | What a student owes / proof of a payment                                             |
| Exam / Admit card | A semester exam scheduled by subject / permission to sit it                          |
| Student status    | Active, Graduated or Left                                                            |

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

## 4. Requirements

| ID                         | Who            | Requirement                                                                             |
| -------------------------- | -------------- | --------------------------------------------------------------------------------------- |
| **Setup**                  |                |                                                                                         |
| FR-01                      | All            | Log in and see only what the role allows                                                |
| FR-02                      | Admin          | For each academic year, set up classes, sections with seat limits, streams and subjects |
| FR-03                      | Admin          | Set board rules for subject combinations, semesters and exams                           |
| FR-04                      | Admin          | Set semester fees by class, with extra fees by stream or subject (e.g. lab fee)         |
| FR-05                      | Admin          | Create teacher accounts and assign classes, sections and subjects                       |
| **Admission and subjects** |                |                                                                                         |
| FR-06                      | Applicant      | Apply online, choose stream (Class 11) and subjects, and check status                   |
| FR-07                      | Admin          | Check subject choices against school offerings and board rules, then approve or reject  |
| FR-08                      | Admin          | Assign an approved student to a section with a free seat; generate the roll number      |
| **Fees**                   |                |                                                                                         |
| FR-09                      | Admin          | Create semester dues in bulk or for one student                                         |
| FR-10                      | Admin          | Record full or part payments                                                            |
| FR-11                      | Student, Admin | View and print receipts                                                                 |
| **Teaching and exams**     |                |                                                                                         |
| FR-12                      | Teacher, Admin | Record daily attendance by section and view monthly totals                              |
| FR-13                      | Admin          | Create exams and schedule papers by subject                                             |
| FR-14                      | Student, Admin | Print admit cards showing only the student's papers, dates and times                    |
| FR-15                      | Teacher, Admin | Enter marks for each student's approved subjects                                        |
| FR-16                      | Admin          | Check and publish results                                                               |
| FR-17                      | Student, Admin | View and print report cards                                                             |
| **Notices and dashboards** |                |                                                                                         |
| FR-18                      | Admin          | Send notices to the school, a class, section, stream or subject group                   |
| FR-19                      | Student        | See notices meant for them                                                              |
| FR-20                      | Admin          | Dashboard: students, pending applications, fees collected and due                       |
| FR-21                      | Student        | Dashboard: balance, admit card, latest result and notices                               |
| FR-22                      | Teacher        | Dashboard: assigned sections and pending attendance or marks                            |
| **Year end and exit**      |                |                                                                                         |
| FR-23                      | Admin          | Promote, repeat or graduate students in bulk and place them in sections                 |
| FR-24                      | Student, Admin | Confirm Class 11 stream and subjects before section placement                           |
| FR-25                      | Admin          | Carry approved stream and subjects from Class 11 to 12                                  |
| FR-26                      | Admin          | Mark a student as Left, with date and reason                                            |
| FR-27                      | Admin          | View year-by-year history of sections, streams and subjects, including after exit       |

## 5. Rules

1. Student IDs and receipt numbers are unique.
2. Roll numbers are unique within a class and section for an academic year.
3. A section cannot exceed its seat limit.
4. Subject choices need admin approval. Invalid combinations cannot be approved.
5. Balance = all fees charged − payments, including earlier years. A payment cannot exceed the balance.
6. An admit card is available when the balance is zero, or when the office approves an exception.
7. Marks are between 0 and the paper maximum, or "AB" for absent.
8. Pass marks and how additional subjects count come from board rules.
9. Students see results only after they are published.
10. Graduated or Left students get no new dues or admit cards. Records, receipts, unpaid balances and history remain.

## 6. Printouts

- **Receipt:** number, date, student, class, section, semester, fee items, amount paid, balance.
- **Admit card:** photo, name, student ID, class, section, roll number, selected papers with dates and times.
- **Report card:** approved subjects, marks, total, percentage, grade, pass status.

## 7. Basics

Works on phone and desktop, prints on A4, and uses only made-up data in the demo.

## 8. Not in the MVP

Online payment, further staff roles, entrance tests and merit lists, concessions and late fines, multi-step approvals, receipt cancellation, attendance-based admit card rules, SMS or email notifications, detailed analytics.

## 9. Coverage of the ERP feature list

| #   | Feature            | Requirement           | Workflow |
| --- | ------------------ | --------------------- | -------- |
| 1   | Academic year      | FR-02                 | 1        |
| 2   | Class sections     | FR-02, FR-08          | 1, 2     |
| 3   | Admission          | FR-06 to FR-08        | 2        |
| 4   | Class 11 streams   | FR-06, FR-24          | 2, 9     |
| 5   | Subject choices    | FR-06                 | 2        |
| 6   | Subject approval   | FR-03, FR-07          | 2        |
| 7   | Roll numbers       | FR-08, FR-23          | 2, 9     |
| 8   | Fees and receipts  | FR-04, FR-09 to FR-11 | 3        |
| 9   | Teachers           | FR-05, FR-22          | 1        |
| 10  | Attendance         | FR-12                 | 4        |
| 11  | Exams              | FR-03, FR-13          | 5        |
| 12  | Admit cards        | FR-14                 | 6        |
| 13  | Results            | FR-15 to FR-17        | 7        |
| 14  | Notices            | FR-18, FR-19          | 8        |
| 15  | Class 10 to 11     | FR-24                 | 9        |
| 16  | Class 11 to 12     | FR-23, FR-25          | 9        |
| 17  | Graduation or exit | FR-26, FR-27          | 10       |

## 10. To confirm with each school

1. Which board's subject combinations, semester pattern and pass marks apply?
2. How do additional subjects affect the total and pass status?
