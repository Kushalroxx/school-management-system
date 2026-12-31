# GOBT School Management System — Simplified & Secure MVP Workflow

**Updated product direction:** only two application roles — **Admin** and **Applicant** — with **RFID-based automatic attendance**. The aim is to keep the system easy to operate, reliable under everyday school conditions, and secure for student data.

> This document is a simplified implementation proposal based on the supplied GOBT School Management System brochure and the existing MVP workflow. School-specific policies (fees, board rules, grading, attendance timings and admission documents) must be confirmed with the school before they are treated as final.

---

## 1. Product goal

Build one central system through which the school can:

1. Configure its academic year, classes, sections, subjects and fees.
2. Receive and review admission applications.
3. Enrol approved applicants and assign their class and section.
4. Record payments and issue receipts.
5. capture attendance automatically through RFID devices.
6. Schedule examinations, issue admit cards, enter marks and publish results.
7. Publish notices and show relevant information on dashboards.
8. Promote students, record graduation/exit and preserve academic history.
9. Send fee reminders and apply the school's approved overdue penalty.
10. Alert parents/guardians of absence by push notification and SMS.
11. Show the daily payment collection report on the Admin dashboard.

**Keep the product simple:** one Admin workspace and one Applicant portal. Do not create separate Teacher, Accounts, Student or Guardian login roles in this MVP. Admin performs the authorized school-side operations. An Applicant account continues to be the same account after admission and receives student-facing access based on its application/enrolment status.

---

## 2. Only two roles

### 2.1 Admin

The Admin is the authorized school operator. Admin can:

- Configure school profile and academic years.
- Create classes, sections, seat limits, streams and subjects.
- Configure board rules, fee plans, exam schedules and grading rules.
- Review applications and request corrections, approve or reject them.
- Assign approved students to sections and generate student/roll numbers.
- Register and manage RFID devices and map RFID cards/tags to students.
- Review attendance, correct genuine exceptions and view attendance reports.
- Record payments, manage dues and issue receipts.
- Generate admit cards, enter or import marks, validate and publish results.
- Publish notices and view school dashboards.
- Promote, repeat, graduate or mark students as left.
- Manage users, security settings, backups and audit history.
- Create and Delete records in every module (safe delete rules in section 6.12).
- Set fee reminder and penalty rules, confirm absentees and check notification delivery.
- View and export the daily payment collection report.

Admin access should still be protected by permissions within the Admin role where necessary. For example, sensitive actions such as refunding a payment, changing published marks or running year-end promotion should require an explicit confirmation and be recorded. These are action-level safeguards, not additional login roles.

### 2.2 Applicant

The Applicant is the only non-admin account. Before admission, the person uses the portal to:

- Register and sign in.
- Complete an admission application.
- Enter student and guardian/contact information.
- Upload required documents and a photograph.
- Select a class, stream and subjects where applicable.
- View application status and respond to correction requests.
- View the admission decision.

After approval, the same account becomes an **enrolled applicant/student portal account**. No third role is created. Based on enrolment status, the account can:

- View student ID, roll number, class, section, stream and subjects.
- View fees, payment history and receipts.
- View attendance records captured by RFID and any approved corrections.
- Download an eligible admit card.
- View and print published results/report cards.
- Read notices intended for the student's class, section, stream or subject group.
- Receive fee reminders and absence alerts, and allow or turn off push notifications on their device.
- Create and delete only their own unsubmitted application drafts and uploaded files.

Applicants must never be able to view or edit another student's records, school-wide financial information, unpublished marks or Admin-only settings.

---

## 3. Simplified main navigation

### Admin workspace

| Menu | Purpose |
|---|---|
| Dashboard | Today's collection report, attendance and absentees, pending applications, dues, upcoming exams and tasks |
| Admissions & Students | Applications, student profiles, documents, enrolment and student history |
| Academics | Academic years, classes, sections, streams, subjects and board rules |
| RFID Attendance | Devices, card mapping, live scan status, exceptions and reports |
| Fees & Receipts | Fee plans, dues, reminders, overdue penalty, payments, receipts and daily collection report |
| Exams & Results | Exam schedule, admit cards, marks, validation and result publication |
| Notices & Notifications | Notices, push/SMS templates and delivery status |
| Settings & Security | School profile, Admin account, device settings, audit logs and backups |

### Applicant portal

| Menu | Purpose |
|---|---|
| Dashboard | Application status or enrolled-student summary and important alerts |
| Application / Profile | Application details, profile and correction requests |
| Fees & Receipts | Dues, payment history and receipts |
| Attendance | RFID attendance history and approved corrections |
| Exams & Results | Exam schedule, admit card and published report card |
| Notices & Alerts | Notices, fee reminders and absence alerts |

Only show menus and data that match the account's current status. For example, an applicant who has not yet been admitted should not see an enrolled student's attendance or result pages.

**Every Admin list page has a `Create` button and every record has a `Delete` button** (see section 6.12).

---

## 4. Complete end-to-end system flow

```mermaid
flowchart TD
    A[Admin creates school workspace] --> B[Configure academic year, classes, sections and subjects]
    B --> C[Configure fees, rules and exam settings]
    C --> D[Register RFID devices and prepare student card mapping]
    D --> E[Applicant registers and submits application]
    E --> F[Admin reviews application]
    F -->|Correction needed| G[Applicant updates and resubmits]
    G --> F
    F -->|Rejected| H[Application closed with reason]
    F -->|Approved| I[Admin assigns class and section]
    I --> J[System creates student ID and roll number]
    J --> K[Admin maps RFID card/tag to student]
    K --> L[Daily RFID scans create attendance events]
    L --> M[Admin reviews exceptions and attendance reports]
    J --> N[Fees, receipts and student account]
    J --> O[Exam schedule and admit-card eligibility]
    O --> P[Admin enters/imports marks and validates]
    P --> Q[Admin publishes results]
    Q --> R[Applicant views published report card]
    M --> S[Year-end review]
    N --> S
    Q --> S
    N --> V[Fee reminder by push and SMS]
    V -->|Unpaid after due date and grace| W[Overdue penalty added once per rule]
    N --> X[Daily collection report on Admin dashboard]
    M -->|Absence confirmed| Y[Absent alert by push and SMS]
    S -->|Promote or repeat| T[New year placement and new roll number]
    S -->|Graduate or leave| U[Preserve student history]
```

**In plain language:** Admin sets up the school → Applicant applies → Admin reviews and approves → Admin assigns a class/section → system creates the student record → Admin maps an RFID card → attendance is captured automatically → absent students' guardians are alerted → fees are reminded, collected and reported daily → exams are managed → results are published → the next academic year is processed.

---

## 5. Client / checker walkthrough — how the complete system works from first day to last

This section explains the system as one continuous story. A school representative, project checker or client can follow it without needing to understand the database or code. It shows **who starts an action, what the system does, what the other person sees and what happens next**.

### 5.1 Before the school starts using the system

**Step 1 — School onboarding**
- The school provides its official details and confirms its academic and operational policies.
- The technical team creates the school's workspace and the first Admin account.
- Admin signs in and checks the school profile, contact details and timezone.
- The system records the setup activity in the audit history.

**Output:** the school has a secure workspace and one authorized Admin account.

**Step 2 — Admin prepares the academic year**
- Admin creates the academic year and sets its start/end dates.
- Admin creates classes, sections and seat capacities.
- Admin adds streams and subjects where required, then configures subject combinations and board rules.
- Admin sets fee heads, fee plans, due dates and exam terms.
- The system validates required setup and warns about missing or conflicting information.

**Output:** the school is ready to accept applications for the selected academic year.

**Step 3 — Admin prepares RFID attendance**
- Admin registers each RFID reader and assigns it to an entrance or approved location.
- Admin tests the reader, network connection and device time.
- At this stage, cards can be mapped to existing students; new students receive their card mapping after admission approval.
- The dashboard shows whether each device is online and when it last synced.

**Output:** RFID devices are registered and ready; no attendance is fabricated before a student's card is mapped.

### 5.2 Admission: from a new applicant to an enrolled student

**Step 4 — Applicant creates an account and applies**
- Applicant opens the portal, registers and signs in.
- Applicant chooses the admission class and, if applicable, a stream and subject preferences.
- Applicant enters student and guardian details and uploads the required documents.
- Applicant reviews the information and submits the application.
- The system validates required fields and files, assigns an application number and displays `Submitted`.

**Applicant sees:** application number, submitted date and current status.

**Step 5 — Admin checks the application**
- Admin opens the pending application queue.
- Admin checks the details, documents, requested class and subject choices.
- If information is incomplete, Admin selects `Changes needed` and writes a clear correction note.
- Applicant receives the request in the portal, edits the application and resubmits it. The application returns to Admin's review queue with its previous history retained.
- If the application does not meet the school's admission requirements, Admin rejects it with a reason.
- If it meets the requirements, Admin approves it.

**Output:** each application reaches a traceable decision: changes needed, rejected or approved.

**Step 6 — Approved applicant becomes an enrolled student**
- Admin selects a class and a section with available seats.
- The system checks the seat limit and prevents over-allocation.
- The system creates or activates the linked student record, generates a unique student ID and assigns a roll number according to school policy.
- The existing Applicant login remains the same. It now displays the enrolled-student portal pages permitted by the account's enrolment status; no third role is created.
- Admin records the RFID card/tag assigned to that student and tests the mapping.

**Applicant sees:** admission confirmation, student ID, roll number, class, section and relevant next steps.

**Output:** the student is enrolled, placed in a section and ready for normal school operations.

### 5.3 Everyday school operation

**Step 7 — Student attendance is captured by RFID**
- On a school day, the student taps the mapped RFID card at the reader.
- The reader sends a device-authenticated scan event to the server.
- The server checks the device, card mapping, event ID, timestamp and attendance rules.
- A valid first scan is used to calculate the attendance status under the school's configured arrival window. A late scan can be marked `Late`.
- Repeated scans are prevented from creating duplicate attendance records.
- If a device is offline, its supported local queue stores events for later authenticated sync. The dashboard flags delayed sync rather than pretending the data has arrived.
- At the configured cutoff, missing scans are shown as `No scan / Review required` until the school's approved rule or Admin review determines the final status.
- Admin checks exceptions such as a lost card, an unrecognised UID, device outage or a student whose scan is missing. Any manual correction requires a reason and is audited.
- Admin reviews the absentee list and clicks `Confirm & Notify`. The system sends one push notification and one SMS for each confirmed absent student.
- Applicant opens the portal to view the attendance history and any approved correction.

**Output:** attendance is captured with an event trail, exceptions are visible, and the Applicant can see their own attendance.

**Step 8 — Fees are assigned, paid and receipted**
- The system applies the configured fee plan to the enrolled student.
- Applicant checks the fee statement and outstanding balance in the portal.
- When the school receives a payment, Admin records the amount, date, payment method and reference.
- The system updates the balance and generates a unique receipt.
- Applicant views or downloads the receipt. Partial payments remain visible as a balance until cleared.
- The system sends reminders for unpaid dues and, if the school has enabled it, adds the overdue penalty as a separate charge.
- The Admin dashboard updates the day's collection report.

**Output:** the fee ledger and receipt history are updated and available to the correct account.

**Step 9 — Exams are prepared**
- Admin creates the exam/term and adds papers for the relevant classes and subjects.
- Admin sets dates, times, maximum marks and pass marks.
- The system checks subject registration and timetable conflicts.
- The system applies the school's configured admit-card eligibility policy. Any exception is approved and recorded by Admin.
- Applicant sees the exam schedule and downloads the admit card when it becomes available.

**Output:** eligible students have the correct exam information and admit card.

**Step 10 — Marks are entered and results are published**
- After the exam, Admin enters or imports marks against the correct student and paper.
- The system checks missing marks, marks above the maximum, absent status and invalid subject registration.
- Admin reviews totals and grades against the configured rules and resolves blocking errors.
- Admin publishes the results only after validation.
- Applicant can then view and print the published report card. Unpublished marks remain private.
- If a published mark needs correction, Admin gives a reason and the system preserves the earlier result revision.

**Output:** verified results are published to the correct Applicant accounts, with a revision trail for later corrections.

**Step 11 — Notices and communication**
- Admin writes a notice, selects its audience and previews it.
- Admin publishes it to the whole school or the selected class, section, stream or subject group.
- The system shows it only to matching Applicant accounts.
- The dashboards summarize relevant actions: pending application corrections, attendance, fees, upcoming exams, admit cards, results and notices.

**Output:** school information reaches the intended audience without exposing unrelated student information.

### 5.4 End of academic year

**Step 12 — Admin closes and reviews the year**
- Admin checks that results are published and reviews unresolved attendance, fee and student-status items.
- Admin selects the next academic year and confirms that its classes, sections, subjects and rules are ready.
- The system displays a preview of each student's proposed next-year outcome and flags blockers.

**Step 13 — Admin processes each student's next step**
- Admin selects `Promote`, `Repeat`, `Graduate`, `Left/Transfer` or `Hold for review` according to the school's decision.
- Where a student moves from Class 10 to Class 11, the stream and subject choices are checked against the school's approved combinations.
- Admin assigns the next year's section and reviews the proposed roll numbers.
- Admin confirms the rollover. The system creates the new-year enrolment while preserving the old-year class, section, subjects, attendance, fees and results as historical records.

**Output:** continuing students are placed in the new academic year; graduating or transferred students are moved to the correct status; historical records remain available to authorized Admin users.

### 5.5 What happens if something goes wrong?

| Situation | System response | Admin / school response |
|---|---|---|
| Applicant submits incomplete information | Shows validation errors or requests correction | Applicant corrects and resubmits |
| Requested section is full | Prevents over-capacity placement | Admin selects another section or follows the school's waitlist policy |
| Student loses RFID card | Old card can be deactivated; new card can be mapped | Admin verifies the student and records replacement |
| RFID reader or network is offline | Shows device issue; queued events sync later if supported | Admin uses the approved manual attendance fallback and reconciles it later |
| No RFID scan is received | Shows `No scan / Review required` | Admin checks leave, missed scan or device issue before finalizing status under school policy |
| Duplicate scan or network retry | Event ID/idempotency rules prevent duplicate attendance | Admin reviews only if the event is flagged as an exception |
| Payment request is retried | Unique reference prevents duplicate payment/receipt | Admin checks the payment reference and reconciles if necessary |
| Marks are invalid or incomplete | Blocks result publication until blocking errors are resolved | Admin corrects and validates the marks |
| SMS or push fails | Records the failure and retries up to 3 times | Admin checks the number or contacts the guardian |
| Student marked absent by mistake | Correction is audited and a correction message is sent | Admin corrects attendance with a reason |
| Wrong penalty applied | Penalty can be waived, history is kept | Admin waives it with a reason |
| Record deleted by mistake | Record stays in `Deleted items` | Admin restores it |
| Result is changed after publication | Keeps the previous revision and records the reason | Authorized Admin performs and reviews the correction |

### 5.6 One-page flow for the client presentation

```mermaid
flowchart TD
    A[School onboarding] --> B[First Admin account created]
    B --> C[Admin configures academic year, classes, sections, subjects and rules]
    C --> D[Admin configures fees and exams]
    D --> E[Admin registers and tests RFID readers]
    E --> F[Applicant registers and submits admission form]
    F --> G[Admin reviews details and documents]
    G --> H{Admission decision}
    H -->|Correction required| I[Applicant corrects and resubmits]
    I --> G
    H -->|Rejected| J[Application closed with reason]
    H -->|Approved| K[Admin assigns class and section]
    K --> L[System creates student ID and roll number]
    L --> M[Admin maps RFID card to student]
    M --> N[Daily RFID scan and automatic attendance processing]
    N --> O[Admin reviews exceptions; Applicant views attendance]
    L --> P[Fees assigned, payment recorded and receipt issued]
    L --> Q[Exam timetable and admit-card eligibility]
    Q --> R[Exam conducted; Admin enters and validates marks]
    R --> S[Admin publishes result]
    S --> T[Applicant views report card]
    O --> U[End-of-year review]
    P --> U
    P --> P1[Fee reminder by push and SMS]
    P1 -->|Still unpaid after grace| P2[Overdue penalty]
    P --> P3[Daily collection report]
    O --> O1[Confirmed absence: push and SMS alert]
    T --> U
    U --> V{Student outcome}
    V -->|Promote / Repeat| W[New-year enrolment and section placement]
    V -->|Graduate / Transfer| X[Close active enrolment and preserve history]
    V -->|Hold| Y[Keep pending for Admin review]
    W --> C
```

**How to explain it to the checker/client:** “The Admin first prepares the school and academic year. Applicants then apply through the portal. Admin verifies and approves applications, assigns sections and maps RFID cards. From that point, attendance is captured automatically when students scan their cards. The same portal supports fees and receipts, fee reminders, the daily collection report, absence alerts, exams and admit cards, marks and published results, and school notices. At year-end, Admin promotes, repeats, graduates or transfers students. The system preserves previous-year records throughout. There are only two login roles—Admin and Applicant—and every sensitive action is checked and recorded.”

---

## 6. Step-by-step workflows

### 6.1 One-time school and academic setup — Admin

1. Create the school profile: name, address, contact information, logo and timezone.
2. Create the academic year with start and end dates and mark the correct year active.
3. Create classes and sections. Set a seat limit for each section.
4. Add streams where required, especially for Classes 11 and 12.
5. Add subjects and mark each as language, compulsory, elective or additional.
6. Configure board-specific subject combinations, marks, pass rules and grading rules.
7. Configure semester/term fee heads, due dates, instalments and approved concessions.
8. Configure exam terms and the basic examination calendar.
9. Review a setup checklist and resolve missing required settings.

**Important:** Do not hard-code one board's rules for every school. Store the school's confirmed rules as configuration and validate subject choices against those rules.

### 6.2 Admission — Applicant and Admin

1. Applicant creates an account and verifies the contact method required by the school.
2. Applicant selects the requested class; for Class 11, selects an available stream and subjects.
3. Applicant fills in student and guardian/contact details and uploads required documents and a photograph.
4. The system validates required fields, file types, file sizes and subject combinations.
5. The system flags possible duplicate applications for Admin review; it must not automatically merge records.
6. Admin reviews the application and documents.
7. Admin chooses one status:
   - `Submitted`
   - `Changes needed`
   - `Approved`
   - `Rejected`
8. If changes are needed, Admin gives a clear reason. Applicant updates and resubmits.
9. If approved, Admin selects a section with available capacity.
10. The system creates the student ID and roll number and converts the account's access to the enrolled-student view under the same Applicant role.

If all sections are full, keep the application in an approved-but-awaiting-placement or waitlist state, as confirmed by the school. Do not exceed the section seat limit silently.

### 6.3 Fees and receipts — Admin and Applicant

1. Admin configures fee heads and assigns a fee plan by class, stream, subject or selected student.
2. The system calculates the student's dues and shows an Admin preview before charges are posted.
3. Applicant can view the fee statement and outstanding balance.
4. When payment is made at the school office, Admin records the amount, date, method and reference details.
5. The system updates the balance and creates one unique receipt.
6. Applicant can view or download the receipt.
7. Payment states are:
   - `Unpaid`
   - `Partly paid`
   - `Paid`

**Reliability rule:** use a unique payment reference/idempotency key so that retrying a submission cannot create a duplicate payment or receipt. Refunds, discounts, waivers and late fees must be separately authorized and audited. Do not mark an online payment as successful until the payment provider confirms it.

Reminders, overdue penalty and the daily report are described in sections 6.10 and 6.13.

### 6.4 Automatic RFID attendance — Admin, Applicant and RFID devices

Attendance is captured by RFID hardware; no Teacher login or manual teacher attendance role is required in this MVP.

#### Initial RFID setup

1. Admin registers each reader/device with a unique device identity.
2. Admin assigns the device to a school entrance or approved attendance location.
3. Admin maps each student's RFID card/tag UID to the correct student record.
4. Admin tests the reader and confirms that its clock/timezone and network connection are correct.
5. Admin can deactivate a lost card/tag and issue/map a replacement.

#### Daily attendance flow

1. Student taps the assigned RFID card/tag at the reader.
2. Reader sends the card UID, device ID and scan timestamp to the attendance service.
3. Server authenticates the device and checks whether the card is active and mapped to an enrolled student.
4. Server validates the academic date, school attendance window and duplicate-scan rules.
5. A valid scan creates an attendance event. The first valid scan in the configured arrival window can mark the student `Present`; a scan after the configured cutoff can mark the student `Late`.
6. Repeated scans within the duplicate-suppression window are stored or ignored according to the event policy, but must not create multiple attendance entries.
7. Admin dashboard shows successful scans, unrecognised cards, device offline status and students with no valid scan.
8. At the configured cutoff, the system can flag students with no scan as `No scan / Review required`. It should not automatically treat every missing scan as an absence unless the school has explicitly approved that policy.
9. Admin confirms absentees, which starts the absence alerts (section 6.11), reviews exceptions and can correct attendance with a reason. Every correction records the Admin, timestamp, old value, new value and reason.
10. Applicant can view their attendance history and any approved correction.

#### Recommended attendance states

- `Present`
- `Late`
- `Absent` (only after the school's approved cutoff/review rule)
- `Leave` (entered by Admin based on approved leave)
- `No scan / Review required`
- `Device issue / Pending sync` (operational status, not a final attendance status)

#### RFID safety and reliability controls

- Do not trust a card UID alone as proof of identity. Basic RFID cards can be cloned or shared. Use a suitable secure card technology and reader for the school's risk level; consider a second verification or supervised entry for high-risk use.
- Keep card UID mapping private; never display full UID in the Applicant portal.
- Authenticate each reader to the server using a unique device credential. Revoke credentials for lost or compromised devices.
- Encrypt network traffic. Store secrets outside source code and rotate them.
- Use server-generated timestamps where possible; monitor reader clock drift.
- Give every scan a unique event ID. Enforce idempotency and database uniqueness to prevent duplicate attendance from retries.
- If the network is unavailable, a reader may queue signed events locally and sync later. The server must validate event IDs, device identity and timestamp limits on sync.
- Show device health and last successful sync to Admin.
- Keep an immutable scan-event history. Attendance corrections should create an adjustment record, not erase the original event.
- Protect the device endpoint with rate limits, input validation and monitoring.

**Practical limitation:** RFID confirms that a card/tag was scanned, not with certainty that the assigned student personally entered. The school should define supervision and lost-card procedures.

### 6.5 Exam setup and admit cards — Admin and Applicant

1. Admin selects the academic year, board, term/semester and class.
2. Admin creates papers for the relevant subjects with date, time, maximum marks and pass marks.
3. The system checks for timetable clashes for students taking multiple subjects.
4. The system checks each student's selected subjects and eligibility.
5. Admit-card eligibility is calculated from the school's approved policy. For example, a zero balance may be required, or Admin may record an approved exception.
6. Applicant can download the admit card when eligible. Admin can print a section's admit cards when needed.
7. Admit cards list only the student's selected/registered papers.

Do not make fee clearance a universal hard-coded rule; confirm it with the school and provide an audited exception path.

### 6.6 Marks and results — Admin and Applicant

1. Admin enters or imports marks for each paper. Only students registered for that subject should be included.
2. The system validates missing marks, marks above the maximum, invalid student/subject combinations and absent status.
3. Admin reviews totals, grades and pass/fail calculations against the configured board rules.
4. Admin resolves all blocking validation errors.
5. Admin publishes the result.
6. Applicant can view and print the published report card.
7. If a published result needs correction, Admin must provide a reason. Keep the previous version and record the new revision in the audit log.

### 6.7 Notices and dashboards

1. Admin creates a notice with title, content and optional attachment.
2. Admin chooses the audience: whole school, class, section, stream or subject group.
3. Admin previews and publishes the notice.
4. The notice appears only on matching Applicant dashboards.
5. Dashboard cards show relevant items such as application status, due fees, attendance summary, exam schedule, admit-card availability, published results and notices.
6. Admin dashboard shows pending applications, RFID device health, attendance exceptions, dues, upcoming exams and tasks.

Push and SMS are part of this release (sections 6.10 and 6.11). Email and WhatsApp can be added later. If a messaging provider is down, attendance and fees must keep working.

### 6.8 Year-end progression

1. Admin selects the current academic year and the new target year.
2. The system checks that the target year's classes, sections, subjects and rules are configured.
3. The system lists blockers, such as unpublished results or unresolved student status.
4. Admin chooses each student's outcome: `Promote`, `Repeat`, `Graduate`, `Left/Transfer` or `Hold for review`.
5. For Class 10 to 11, the Applicant can submit a stream/subject preference if the school allows it; Admin validates and approves the combination.
6. For Class 11 to 12, carry forward the approved stream and subjects unless the school permits a change.
7. For other classes, apply the new class's subject rules and collect choices where required.
8. Admin assigns sections and previews the complete change set.
9. Admin confirms the bulk rollover. The system generates new roll numbers where required and preserves the previous year's class, section, stream and subject history.
10. Unpaid balances carry forward according to the school's confirmed policy.

Never overwrite the previous academic year's records. Provide a safe preview, explicit confirmation and a documented recovery process.

### 6.9 Graduation or exit

1. Admin marks the student `Graduated` or `Left/Transferred`.
2. Admin records the effective date and reason.
3. The system warns about unpaid balances or pending administrative items.
4. Student's applications, receipts, attendance, results and yearly academic history remain searchable by authorized Admin users.
5. Applicant portal access is changed according to the school's retention and post-exit access policy.

---

### 6.10 Fee reminders and overdue penalty

**Admin sets once:** due dates, reminder days, grace period, penalty type (fixed or per day) and maximum penalty.

1. A scheduled job checks unpaid and partly paid charges every day.
2. It sends a push notification and SMS **7 days before** the due date, **on** the due date, **3 days after** it, and then weekly. These are editable defaults.
3. Reminders stop once the balance is paid.
4. After the grace period, the system adds the penalty as a separate line on the unpaid charge, never above the maximum.
5. Running the job twice must not send the same reminder or add the same penalty twice.
6. Admin can waive a penalty with a reason. The waiver is audited.

**Penalty is switched off until the school confirms the amount and rules.**

Sample reminder: `Fee of ₹{amount} for {student} is due on {date}. Please pay at the school office.`

### 6.11 Absent notification (push + SMS)

1. At the cutoff time, students with no valid scan appear as `No scan / Review required`.
2. Admin removes students on approved leave or with scan problems.
3. Admin clicks `Confirm & Notify`. The remaining students are marked `Absent`.
4. The system sends SMS to the verified guardian mobile number and push to the registered devices on the student's Applicant account.
5. Only one absence alert is sent per student per day.
6. If a reader is offline or waiting to sync, the system warns Admin and holds the affected alerts until reviewed.
7. If attendance is corrected later, a correction message is sent.
8. Admin can see `Queued`, `Sent`, `Delivered` (where the provider reports it) or `Failed`.

Sample alert: `{student} was marked absent on {date}. Please contact the school if this is incorrect.`

**SMS setup:** choose an SMS provider. For SMS in India, complete DLT registration of the sender ID and message templates before launch. **Push setup:** use web push; the user must allow notifications, so SMS remains essential.

### 6.12 Create and Delete buttons

Every Admin module has `Create` and `Delete`. `Delete` always asks for confirmation and is checked on the server.

| Record type | What `Delete` does |
|---|---|
| Unused setup data and drafts | Permanently deletes |
| Students, classes, sections, fee plans, exams, notices, devices, cards and other used records | Moves to `Deleted items`; Admin can restore |
| Payments and receipts | Button reads `Void`: needs a reason, keeps the original, updates balance and report |
| Charges and penalties | `Cancel` or `Waive` with a reason |
| Published results | `Withdraw` with a reason; revisions are kept |
| Attendance | Correction entry; original scan is kept |
| Audit logs | Cannot be deleted from the application |

- A class or section with active students cannot be deleted until they are moved.
- The last Admin account cannot be deleted.
- Deleting a card or device also deactivates it immediately.
- Applicants can delete only their own unsubmitted drafts and files.
- Permanent removal of personal data follows the school's retention policy.

### 6.13 Daily payment collection report (Admin dashboard)

| Dashboard item | Shows |
|---|---|
| Today's collection | Net amount received today |
| By method | Cash, UPI, card, bank transfer, cheque |
| Receipts | Number issued and number voided |
| Penalty collected | Penalty part of today's payments |
| Pending dues | Total outstanding and overdue |
| Payment list | Time, student, class, amount, method, receipt number |

1. The report updates as soon as a payment is saved or voided.
2. Admin can select another date and filter by class or payment method.
3. Admin can print it or export CSV.
4. Voids and refunds are shown separately: **Net = received − voided − refunded**. Each payment is counted once.
5. The day is calculated in the school's timezone.
6. At day end, Admin matches the cash total with cash in hand and records any difference.

### 6.14 Complete daily workflow

```mermaid
flowchart TD
    A[School day starts] --> B[Students tap RFID cards]
    B --> C[Server verifies and records attendance]
    C --> D[Cutoff: show no-scan list]
    D --> E[Admin reviews leave and device issues]
    E --> F[Confirm and Notify]
    F --> G[Push and SMS to guardians and student account]
    A --> H[Daily fee job]
    H --> I{Charge unpaid?}
    I -->|Reminder day| J[Send push and SMS reminder]
    I -->|Past grace and penalty enabled| K[Add penalty once]
    I -->|Paid| L[No action]
    A --> M[Admin records payments]
    M --> N[Receipt and balance update]
    N --> O[Dashboard collection report]
    O --> P[Day-end cash check]
```

---

## 7. Security and stability requirements

These are release requirements, not optional polish.

### Identity and access

- Use a proven authentication library/service; do not invent password storage or session cryptography.
- Store passwords only as strong salted password hashes using a current password-hashing algorithm.
- Use secure, HTTP-only, same-site session cookies and rotate/revoke sessions when credentials change.
- Require verified email or phone as appropriate to the school's process.
- Enable multi-factor authentication for Admin where practical.
- Enforce authorization on the server for every read and write. Hiding a button in the UI is not access control.
- Applicants can access only their own application and linked student record.
- Keep exactly two application roles: `ADMIN` and `APPLICANT`. Use record ownership, account status and action-level authorization rather than creating extra roles.

### Data protection

- Validate all inputs on the server.
- Restrict uploads by file type, size and content checks; store documents in private storage, not a public folder.
- Use expiring, authorized download links for private documents.
- Encrypt traffic with HTTPS and protect database/storage backups.
- Keep secrets and device credentials in environment/secret management, never in Git.
- Minimize the personal data collected and define retention/deletion rules with the school.
- Keep schools logically isolated if the platform supports multiple schools. Every school-owned query must be scoped to the authenticated school.

### Notification safety

- Send alerts only to verified numbers and the correct linked account.
- Keep messages short; avoid unnecessary student details, especially on lock screens.
- Queue messages so a slow provider never blocks attendance or payments.
- Use a unique message key to prevent duplicates, and limit retries.
- Keep provider keys in secret storage and monitor SMS failures and cost.

### Database correctness

- Use foreign keys, unique constraints and transactions for critical workflows.
- Store money as integer paise, not floating-point numbers.
- Use stable internal IDs; keep student IDs, roll numbers and receipt numbers as separate human-readable identifiers.
- Prevent duplicate application submissions, payment records, receipts, RFID scan events and rollover operations.
- Keep audit records for approvals, rejections, payment changes, attendance corrections, mark changes, result publication, card mapping, deletes, restores, payment voids, penalty waivers and year-end actions.

### Operations and recovery

- Separate development, staging and production environments.
- Run automated tests for notifications, penalties, delete permissions, daily report totals, admission, payments, RFID duplicate scans, attendance cutoff, result validation and year-end rollover.
- Apply database migrations in a controlled process.
- Back up the database and private files automatically.
- Test restoration regularly; a backup is not proven until it has been restored.
- Monitor application errors, failed logins, unusual Admin actions, device downtime and delayed RFID sync.
- Define a manual attendance fallback process for device/network outages, with later reconciliation and audit history.

---

## 8. Recommended technical direction

Start with a **modular monolith**: one application with clear internal modules. It is simpler to build, test and operate than starting with microservices.

| Layer | Recommendation |
|---|---|
| Frontend | Next.js + TypeScript |
| Server operations | Server Actions for suitable form mutations; route handlers for RFID device ingestion, webhooks and external integrations |
| Validation | Shared schema validation on the server and user-friendly client feedback |
| ORM | Drizzle ORM |
| Database | SQLite for local demo/testing or a carefully controlled single-instance pilot; managed PostgreSQL is recommended for a production school system with concurrent users, multiple app instances or stronger operational requirements |
| Authentication | Established authentication solution with secure sessions |
| File storage | Private object storage for admission documents and report files |
| RFID integration | Device-specific adapter/API that authenticates readers and normalizes scan events |
| Scheduled jobs | One daily/cutoff job runner for reminders, penalties and message retries |
| Notifications | Web push plus one SMS provider, sent through a database queue |
| Monitoring | Structured logs, error monitoring, device-health monitoring and backup alerts |

### Suggested code modules

```text
src/
  app/
    (auth)/
      login/
      register/
    admin/
      dashboard/
      admissions/
      students/
      academics/
      attendance/
      fees/
      exams/
      notices/
      settings/
    portal/
      dashboard/
      application/
      profile/
      fees/
      attendance/
      exams/
      notices/
    api/
      rfid/
        events/
  modules/
    auth/
    admissions/
    students/
    academics/
    fees/
    attendance/
    rfid/
    exams/
    results/
    notices/
    notifications/
    reports/
    jobs/
    audit/
  db/
    schema/
    migrations/
  lib/
    permissions/
    validation/
    storage/
    security/
```

The RFID reader endpoint should be separate from ordinary Applicant-facing actions. It should accept only authenticated device events, not arbitrary browser requests.

---

## 9. Core data entities

A first version will likely need these main entities:

- `School`
- `User` — exactly two role values: `ADMIN` and `APPLICANT`
- `AcademicYear`
- `Class`
- `Section`
- `Stream`
- `Subject`
- `BoardRule` / `SubjectCombination`
- `AdmissionApplication`
- `Student`
- `GuardianContact`
- `StudentEnrollment`
- `FeeHead`
- `FeePlan`
- `StudentCharge`
- `Payment`
- `Receipt`
- `RfidDevice`
- `RfidCard`
- `RfidScanEvent`
- `AttendanceRecord`
- `AttendanceAdjustment`
- `Exam`
- `ExamPaper`
- `ExamRegistration`
- `Mark`
- `PublishedResult` / `ResultRevision`
- `Notice`
- `FeeReminderRule` / `PenaltyRule`
- `PushSubscription`
- `NotificationTemplate`
- `Notification` (queue and delivery status)
- `DailyCashClosing`
- `AuditLog`

Keep `User` separate from `Student`. An Applicant login can be linked to an application first and to a student record after approval. This allows the same account to continue after admission without introducing a third role.

---

## 10. Delivery plan

### Phase 1 — Secure foundation
- Authentication with only Admin and Applicant roles.
- School setup and academic configuration.
- Server-side authorization, audit log and backup foundation.
- Common Create/Delete/Restore pattern used by every module.

### Phase 2 — Admission and student records
- Applicant registration and application.
- Admin review, correction request, approval/rejection.
- Student ID, roll number and section placement.

### Phase 3 — RFID attendance
- Device registration and authentication.
- RFID card mapping and replacement/deactivation.
- Scan ingestion, duplicate protection, offline sync and Admin exception review.
- Applicant attendance view.
- Absent confirmation with push and SMS alerts.

### Phase 4 — Fees and examinations
- Fee plans, payment entry and receipts.
- Fee reminders, overdue penalty and daily collection report.
- Exam setup, admit-card rules, marks validation and result publication.

### Phase 5 — Notices, reports and year-end
- Role-appropriate dashboards and notices.
- Promotion/repeat/graduation workflow.
- Data import, training, monitoring and pilot launch.

Add online payment, WhatsApp, email, timetable, transport, library, hostel, biometrics and AI only after the core pilot is stable and the school confirms the need.

---

## 11. Acceptance checklist

The MVP is ready for a school pilot only when:

- [ ] Exactly two application roles exist: Admin and Applicant.
- [ ] Applicant can submit an application and respond to correction requests.
- [ ] Admin can approve/reject applications and assign a section without exceeding seat limits.
- [ ] Approved Applicant account continues as the enrolled-student portal account.
- [ ] Student ID and roll number are unique and correctly linked.
- [ ] Admin can register/revoke RFID devices and map/deactivate student cards.
- [ ] A valid RFID scan creates the correct attendance event.
- [ ] Repeated scan retries do not create duplicate attendance.
- [ ] Offline RFID events can sync safely and are visible for reconciliation.
- [ ] Missing scans are handled using the school's approved cutoff/review policy.
- [ ] Attendance corrections require a reason and create an audit record.
- [ ] Payment retries cannot create duplicate payments or receipts.
- [ ] Admit-card eligibility follows configurable school rules.
- [ ] Invalid or incomplete marks cannot be published.
- [ ] Result corrections preserve the earlier version and audit history.
- [ ] Applicant can view only their own permitted information.
- [ ] Admin actions are authenticated, authorized and logged.
- [ ] Backups are created and a restore test succeeds.
- [ ] A documented manual attendance fallback exists for RFID/network failure.
- [ ] Fee reminders reach the correct account and stop after payment.
- [ ] Overdue penalty follows the approved rule, never applies twice and can be waived with audit.
- [ ] Confirmed absence sends one push and one SMS; failures are visible.
- [ ] No absence alert is sent for unreviewed device outages.
- [ ] Create and Delete work in every module, and deleted records can be restored where stated.
- [ ] Payments, published results and audit history cannot be permanently deleted.
- [ ] Daily collection totals match the receipts, including voids and refunds.

---

## 12. Final product recommendation

Keep the first release focused on the complete essential school journey:

**Admin setup → Applicant admission → Admin approval and placement → RFID card mapping → automatic attendance → absent alerts → fee reminders, penalty, receipts and daily collection report → exams and admit cards → marks and results → notices and dashboards → year-end progression.**

The two-role model keeps the user experience simple. RFID reduces routine manual attendance work. Server-side authorization, device authentication, duplicate protection, audit history, tested backups and a manual fallback keep the system safer and more dependable.

Do not promise that RFID alone proves a student's identity, and do not automatically mark a student absent just because no scan arrived until the school has approved the cutoff and exception process. Confirm school policies before implementation and pilot the RFID workflow at the actual school entrance before full rollout.
