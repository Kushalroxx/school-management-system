# School Management System: MVP Workflows

Companion document: `school-requirements.md`

```mermaid
flowchart LR
    A[Setup] --> B[Admission] --> C[Fees] --> D[Classes and attendance] --> E[Exam and admit card] --> F[Results] --> G[Year end]
    G -- Promote or repeat --> C
    G -- Graduate or leave --> H[Stored history]
```

## 1. Academic year setup (Admin)
1. Create the academic year, classes, sections with seat limits, and streams.
2. Add subjects, marking each as language, compulsory, elective or additional.
3. Enter board rules and semester fees, including stream or subject fees.
4. Create teacher accounts and assign sections and subjects.

## 2. Admission
1. Applicant creates a login, fills in the form and uploads a photo.
2. Applicant chooses subjects, plus a stream for Class 11.
3. System flags choices that break school offerings or board rules.
4. Admin asks for changes, approves or rejects.
5. On approval, admin assigns a section with a free seat.
6. System creates the student ID and roll number.

Status: `Submitted → Changes needed → Submitted → Approved / Rejected`

If all sections are full, the application waits until a seat is free or the limit is raised.

## 3. Fees and receipt
1. Admin creates semester dues. Class, stream and subject fees are added automatically.
2. Student pays at the office and admin records the amount.
3. System updates the balance and creates a receipt to print.

Status: `Unpaid → Partly paid → Paid`

## 4. Attendance
1. Teacher opens an assigned section.
2. All students start as present; teacher marks absentees and saves.
3. Teacher and admin view monthly totals.

## 5. Exam setup (Admin)
1. Choose the board, semester and class.
2. Add each subject's paper with date, time and maximum marks.
3. System warns if a student has two papers at the same time.

## 6. Admit card
1. If the balance is zero or an exception is approved, the card is available.
2. It lists only the student's selected papers.
3. Student downloads it, or admin prints a whole section.

## 7. Marks and results
1. Teacher enters marks for assigned subjects. Only students taking the subject are listed.
2. Admin checks for missing marks.
3. System calculates totals, grades and pass status using board rules.
4. Admin publishes; students view and print report cards.

The admin can correct a mistake and publish again.

## 8. Notices and dashboards
1. Admin writes a notice and chooses the school, a class, section, stream or subject group.
2. It appears on the matching students' dashboards.
3. Dashboards show current figures and pending tasks when opened.

## 9. Year end
1. After results, admin chooses promote, repeat or graduate for each student.
2. Admin places continuing students as follows.

| Move | Before section placement |
|---|---|
| Class 10 to 11 | Student chooses stream and subjects; admin checks and approves them |
| Class 11 to 12 | Approved stream and subjects are carried forward |
| Other classes | New class subjects are applied; student chooses any options |

3. Admin assigns sections, and new roll numbers are generated.
4. Unpaid balances stay. The previous year remains in the student's history.

## 10. Graduation or exit
1. Admin marks the student Graduated, or Left with date and reason.
2. System warns of any unpaid balance.
3. Records, receipts and yearly history of section, stream and subjects stay searchable.

## 11. Demo script (about 10 minutes)

| Step | Role | Show |
|---|---|---|
| 1 | Applicant | Apply for Class 11, choosing Science and subjects |
| 2 | Admin | Check choices, approve and assign a section |
| 3 | Admin | Create dues with a lab fee, take part payment, print receipt |
| 4 | Student | Admit card blocked, balance shown |
| 5 | Admin, Student | Record the rest; download the admit card |
| 6 | Teacher | Mark attendance and enter marks |
| 7 | Admin | Publish results |
| 8 | Student | Print the report card |
| 9 | Admin | Send a notice to the Science stream; show the dashboard |
| 10 | Admin | Promote to Class 12 and show the history |

Prepare setup, the exam schedule, other subjects' marks and other students in advance.
