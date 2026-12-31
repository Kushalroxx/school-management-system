# OpenSpec Codebase Gap Analysis — GOBT School Management System

**Report date:** 2026-12-31
**Analysis mode:** OpenSpec Explore (read-only discovery). No application code, schema, migration, configuration, or existing document was modified. The only file created is this report.
**Analyzed commit:** `a67f03f` (`feat: expand demo seed coverage and improve fee payment form`) with uncommitted/untracked additions of `docs/school_workflow_updared.md` and the fresh `openspec/` tree.
**Primary requirements source (per user correction):** `docs/school_workflow_updared.md` — *GOBT School Management System — Simplified & Secure MVP Workflow* (hereafter **"the Updated Workflow"**).
**Baseline requirements sources:** `docs/school-requirements(2).md` (FR-01…FR-27, hereafter **"the MVP Requirements"**), `docs/school-workflows(2).md` (10-step workflow), and `docs/school_management_erd_mermaid.md` (ERD/flow diagrams).

> **Note on the requested path.** The task brief named `docs/YOUR_REQUIREMENTS_FILE.md`, which does not exist in the repository. The actual requirements documents are the three files listed above; the user subsequently designated `docs/school_workflow_updared.md` as the primary source of truth.

---

## 0. How to read this report

- **Status labels** used in every mapping table:
  - **DONE** — implemented end-to-end (schema + action/service + UI + authorization), with evidence.
  - **PARTIAL** — core path works but a required branch, control, field, or safeguard is missing.
  - **DIVERGENT** — implemented differently from the Updated Workflow in a way that needs an explicit product decision.
  - **MISSING** — no schema, code, route, or UI found.
  - **BROKEN/RISK** — present but contains a correctness, security, or operational defect/risk.
- **Evidence** is given as repository-relative `path:line` references verified during analysis. Line numbers drift as the code changes; use them as starting points.
- This is an **analysis and decision document**, not an OpenSpec change. No `openspec/changes/<name>/` was scaffolded. Section 17 proposes how to turn the conclusions into OpenSpec capabilities/changes after the open questions are answered.
- All monetary values in code are **integer paise** (good). Dates are ISO `YYYY-MM-DD` strings or ISO timestamps; the business timezone is currently hard-coded to `Asia/Kolkata`.

---

## 1. Executive summary

The repository is a **mature, working MVP of the *old* three-role specification** (Admin / Teacher / Student-Applicant). It already covers the complete academic lifecycle with unusually strong data-integrity engineering for an MVP: admission → placement → fees/receipts → manual attendance → exams/admit cards → marks/results → notices → year-end promotion/graduation/exit → archived history. `npm run typecheck` and `npm run lint` both pass cleanly. There are 35 D1 tables across 14 migrations, 16 Server Action files exporting 38 actions, 48 route pages, ~57 feature components, and ~14.5k lines in `lib/` + `app/actions/` alone.

The **Updated Workflow is a materially different product contract**, not just a list of additions. Five strategic gaps dominate:

1. **Role-model conflict (decision-blocking).** The Updated Workflow mandates **exactly two roles — `ADMIN` and `APPLICANT`** — and explicitly removes Teacher/Student/Guardian logins. The shipped system implements **three Better Auth roles — `admin`, `teacher`, `student`** — with teacher-scoped pages, actions, assignments, dashboard, and seed accounts. The user instruction to "respect the project's defined ADMIN and APPLICANT roles" does not match the code: **no `applicant` role exists anywhere** (`lib/auth/permissions.ts:1` defines `admin | teacher | student`). This must be resolved before any role/navigation work (Open Question Q1).
2. **RFID attendance is entirely absent.** The Updated Workflow makes RFID the primary attendance mechanism (devices, card mapping, signed scan ingestion, idempotent events, offline sync, `Late`/`Leave`/`No-scan` states, adjustments). The code has only **manual present/absent registration** (`attendance_records.status` enum is exactly `present|absent`). The existing manual register is a good *fallback*, but the RFID domain (4 new entities + authenticated device API + job) is greenfield.
3. **Notifications and fee automation are absent.** No SMS, web-push, provider, queue, template, subscription, reminder job, penalty rule, or delivery log exists. Fee reminders, configurable overdue penalties (with waiver/audit), and push+SMS absence alerts are all **MISSING**. Password-reset email is also an intentional throwing stub (`lib/services/auth-email.ts`).
4. **Financial operations are thinner than the new contract.** Payments record only amount against a due — **no method, reference, payment date, idempotency key, void/refund, or penalty line**. There is **no daily collection report** (the dashboard's "Fees Collected" is an all-time global sum, `lib/admin/dashboard/queries.ts:171-176`), no cash closing, and no fee due dates/instalments/concessions.
5. **The governance layer required by the Updated Workflow does not exist:** no audit log, no soft-delete/restore ("Deleted items"), no Create/Delete coverage across modules (only notices and admit-card exceptions can be deleted; setup/fee/exam/teacher records are create-only), no result revision snapshots (republish deletes and recreates rows; only an integer `version` survives), no school profile/settings/timezone configuration, no MFA, no automated tests, and no CI.

**What is already strong and should be preserved:** the modular monolith layout; Server-Action mutation pattern with per-action authorization and Zod validation; Drizzle schema with composite foreign keys, partial unique indexes, CHECK constraints, and SQLite triggers for seat capacity and fee-payment integrity; atomic `db.batch([...])` writes (D1 has no interactive transactions); ownership-scoped student reads (receipts/photos/applications); money-as-paise; deterministic IST date formatters; and a comprehensive demo seed that exercises every existing workflow.

**Recommended posture:** do **not** rewrite. Treat the current system as the Phase-1/2 foundation of the Updated Workflow, resolve the role/policy decisions in Section 16 first, then deliver the new contract as a sequence of OpenSpec changes (Section 17) in the dependency order of Section 14. The biggest net-new builds are **(a) role convergence, (b) governance (audit + soft-delete + settings), (c) fees operations + jobs + daily report, (d) notifications platform, and (e) RFID attendance**.

### 1.1 Readiness against the Updated Workflow at a glance

| Updated Workflow area | Readiness | Note |
|---|---|---|
| 6.1 School/academic setup | **PARTIAL** | Year/class/section/stream/subject/board/fee/exam setup exists; school profile, fee due dates/instalments/concessions, setup checklist missing; no edit/delete. |
| 6.2 Admission | **DONE/PARTIAL** | Full lifecycle + atomic placement; missing application number, multi-document upload, duplicate flagging, applicant draft delete. |
| 6.3 Fees & receipts | **PARTIAL** | Dues, part payments, receipts, all-year balance exist; missing method/reference/date/idempotency, void/refund, due dates, plans/concessions. |
| 6.4 RFID attendance | **MISSING** (manual attendance DONE) | No devices/cards/events/adjustments/API; manual register + summaries + CSV exist. |
| 6.5 Exams & admit cards | **DONE/PARTIAL** | Papers, clash warnings, fee-gated cards + exceptions, bulk print; pass marks per paper and configurable eligibility policy missing. |
| 6.6 Marks & results | **PARTIAL** | Entry, validation gate, publish, report cards; no import, no revision snapshots/withdraw, additional-subject rules not modeled. |
| 6.7 Notices & dashboards | **PARTIAL** | Targeted notices + rich dashboards exist; attachments/preview and notification channels missing; dashboard lacks collection/attendance/device cards. |
| 6.8 Year-end | **PARTIAL** | Decisions, student choices, approval, placement, history; no `Hold`, no publish/attendance blocker checks, no rollover preview report. |
| 6.9 Graduation/exit | **DONE/PARTIAL** | Status + date + reason + balance warning + history; post-exit portal-access policy not configurable. |
| 6.10 Reminders & penalty | **MISSING** | No rules, job, queue, penalty ledger, waiver. |
| 6.11 Absent push+SMS | **MISSING** | No confirm-and-notify flow, provider, subscriptions, templates, delivery status. |
| 6.12 Create/Delete/Restore | **MOSTLY MISSING** | Delete only for notices/exceptions; no soft-delete/recycle bin; no void/waive/withdraw. |
| 6.13 Daily collection report | **MISSING** | No method/date data to build it; no report/export/cash closing. |
| 7 Security & stability | **PARTIAL** | Good auth/validation/ownership; missing audit, MFA, rate limiting, security headers, tests, backups verification. |
| 11 Acceptance checklist (25 items) | **~10 fully met, ~7 partial, ~8 missing** | Item-by-item in Section 5.4. |

---

## 2. Methodology and evidence scope

1. Read all three requirements/workflow documents in full, with the Updated Workflow treated as the target contract and the older MVP docs treated as the description of what the current code was built against.
2. Enumerated the repository tree (`app/`, `components/`, `lib/`, `drizzle/`, `scripts/`, `openspec/`, configs).
3. Read in full or in targeted sections: `lib/db/schema.ts` (all 1,149 lines), all 16 action files, auth core (`lib/auth/*`), key services (`fees`, `results`, `admission`, `year-end`, `exams`, `marks`, `academic`, `admission-photos`), dashboard/student/attendance/admit-card queries, validation schemas, representative pages and forms, the fee trigger migration `drizzle/0011_*.sql`, configs (`next.config.ts`, `wrangler.jsonc`, `package.json`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `.dev.vars.example`), and README/AGENTS.
4. Ran read-only verification: `npm run typecheck` (pass), `npm run lint` (pass), `npm audit` (advisories noted in §9.6), `openspec list --json` / `openspec list --specs` (OpenSpec root present, **0 changes, 0 specs**), and repository-wide searches for RFID/SMS/push/cron/audit/soft-delete/CSV/export/idempotency patterns.
5. Used two read-only exploration agents for exhaustive page/component and service/query inventories; their findings were cross-checked against direct reads.

**Limitations:** the running application was not clicked through in a browser; conclusions about UI behavior come from page/component source. The local D1 database contents were not inspected (the root `sqlite.db` is a 4 KB untracked artifact; runtime data lives under `.wrangler/state`). Third-party provider behavior (UploadThing, Better Auth defaults, future SMS/push vendors) was assessed from configuration and source, not live testing.

---

## 3. Requirements-source conflicts that must be acknowledged

The repository contains **two generations of product requirements with contradictory decisions**. The Updated Workflow says it is "based on the supplied GOBT brochure and the existing MVP workflow," but it reverses several explicit MVP decisions:

| Topic | Old MVP docs (`school-requirements(2).md` §2, §8) | Updated Workflow (`school_workflow_updared.md`) | Current code |
|---|---|---|---|
| Roles | Admin, **Teacher**, Student/Applicant (3 personas; FR-05/12/15/22 teacher features) | **Exactly two: ADMIN and APPLICANT**; no Teacher/Student/Guardian logins (§2, §7, §11) | 3 roles `admin/teacher/student` fully implemented |
| Attendance | Teacher records daily attendance (FR-12); SMS explicitly out of MVP (§8) | **RFID automatic** + manual fallback; absence **push + SMS** (§6.4, §6.11) | Manual present/absent only |
| Late fees/fines | "concessions and late fines" **not in MVP** (§8) | Configurable overdue penalty + waiver (§6.10) | None |
| Notifications | "SMS or email notifications" **not in MVP** (§8) | Push + SMS in this release; email/WhatsApp later (§6.7, §6.10–11) | In-app notices only |
| Delete | Not specified | Create/Delete in every module; soft-delete + restore; void/waive/withdraw (§6.12) | Hard delete for notices/exceptions only |
| Payments | Record full/part payment (FR-10) | Method, reference, date, idempotency, void/refund, daily report (§6.3, §6.13) | Amount-only payments |
| Audit | ERD mentions "audit log" in one diagram label only | Audit records for ~12 action classes (§7, §9, §11) | No audit table/code |
| School profile | Not required | School profile, logo, timezone (§6.1) | Env/constant school name; hard-coded IST |
| Documents | Photo only (FR-06) | Required documents **and** photo, private storage (§2.2, §6.2, §7) | Photo only via UploadThing (public URLs) |
| Result corrections | "admin can correct a mistake and publish again" (workflow §7) | Reasoned correction with **revision history** (§6.6) | Overwrite + version counter only |

**Implication:** the old FR-01…FR-27 mapping in §5.3 measures the code against the contract it was built for; the Updated Workflow mapping in §5.1–5.2 measures the target contract. Both are useful: the first shows the existing foundation, the second shows the remaining distance. The user has named the Updated Workflow primary, so new work should target it — but the role reversal (Q1) and the previously-excluded scope items (Q2) need explicit sign-off because they invalidate shipped, seeded, documented features (teacher logins).

---

## 4. Existing architecture and project structure

### 4.1 Stack and runtime

| Layer | Technology (verified in `package.json`) |
|---|---|
| Framework | Next.js **16.5.3** App Router, React **19.3.1**, TypeScript 5 (`strict: true`) |
| UI | Tailwind CSS v4, `@base-ui/react` (the single `components/ui/button.tsx` wraps Base UI; **no `asChild`** — use styled `Link`), `lucide-react` icons, `next-themes`, `cn`/class-variance-authority; shadcn CLI configured (`components.json`) but only one primitive present; most UI is hand-built |
| Auth | Better Auth **1.7.32** with Drizzle adapter, **username + admin plugins**; password min 12; sessions 8 h (`lib/auth/config.ts:52-92`) |
| Database | Cloudflare **D1 (SQLite)** via `drizzle-orm` 0.45.4 D1 driver; Drizzle Kit 0.31; 14 SQL migrations |
| File storage | UploadThing 7 (`/api/uploadthing`), photos only; access gated in-app via `/api/admissions/[applicationId]/photo` redirect |
| Deployment | `@opennextjs/cloudflare` 1.21 + Wrangler 4; worker entry generated at `.open-next/worker.js`; `wrangler.jsonc` binds only `DB` (D1) + `ASSETS`; **no crons, queues, KV, R2, or rate-limit bindings** |
| Validation | Zod 4.6 (server-side schemas in `lib/validations/*`); some actions use inline Zod/hand-rolled checks |
| Money | Integer paise everywhere (`lib/validations/money.ts`, `lib/studentLifecycle/format.ts:14-21`) |
| Tests | **None** — no test runner, no `*.test.*`/`*.spec.*` files, no test script, no CI workflow (`.github/` absent) |

### 4.2 Request/action architecture

```
Browser (RSC pages + client form components)
   |  - Server Components read via lib/**/queries.ts and lib/services/*
   |  - Client components call Server Actions (app/actions/*.ts) or JSON actions
   v
Next.js App Router (app/(auth), app/(dashboard)/{admin,teacher,student})
   |  Layout guards: requireRole('admin'|'teacher'|'student')
   |  Actions re-check auth themselves: assertAdmin() / assertStaff() /
   |     requireRole('student') / inline getSession role checks
   v
lib/auth/session.ts (Better Auth server session; redirect vs throw variants)
lib/validations/* (Zod safeParse)
lib/services/* (server-only business logic + workflow orchestration)
lib/**/queries.ts (read models for pages)
   v
lib/db/index.ts -> getDb() React-cached Drizzle client over getCloudflareContext().env.DB
   v
Cloudflare D1 / SQLite (FKs, CHECKs, partial unique indexes, triggers)
```

- **No middleware file** exists. Route protection is enforced by role layouts (`app/(dashboard)/admin/layout.tsx:12`, `teacher/layout.tsx:12`, `student/layout.tsx:17`) plus in-action checks. The shared `/notices` and `/dashboard` pages perform their own `requireUser`/redirect.
- **Every mutation action enforces authorization internally** (verified across all 16 action files); UI hiding is not the only gate. This matches AGENTS.md and is a genuine strength.
- **D1 has no interactive transactions**; atomicity uses `db.batch([...])` (e.g., admission placement `app/actions/admission.ts:594-598`, payment+receipt `app/actions/fees.ts:283-309`, result publish `lib/services/results.ts:707-708`, year-end placement `lib/services/year-end.ts:1885-1890`). Two SQLite triggers additionally enforce seat capacity (`drizzle/0002_dusty_nebula.sql:77-…`) and payment balance integrity (`drizzle/0011_boring_liz_osborn.sql:68-131`).
- **Environment/config:** `getCloudflareContext().env` is the source of bindings; `process.env` fallback exists for non-worker contexts (per AGENTS.md; e.g., `lib/uploadthing/runtime.ts`). `.dev.vars.example` lists only `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `UPLOADTHING_TOKEN` (+ optional callback URL). No SMS/push/cron/provider variables exist.

### 4.3 Directory map (as built)

```
app/
  page.tsx                         redirects to /dashboard
  layout.tsx, globals.css
  (auth)/                          login, register, forgot/reset-password
  (dashboard)/
    dashboard/page.tsx             role -> /admin|/teacher|/student dashboard
    notices/page.tsx               role -> /admin/notices or /student/notices
    admin/                         25 pages: dashboard, admissions(+[id]),
                                   academic-setup (11 pages), fees(+receipt),
                                   attendance, marks, results, admit-cards(+print),
                                   notices, year-end, student-lifecycle(+[userId])
    teacher/                       dashboard, attendance, marks (3 pages)
    student/                       dashboard, admissions(+apply), attendance,
                                   fees(+receipt), exams, admit-cards(+[examId]),
                                   results(+[examId]), progression, notices (13)
  actions/                         16 files, 38 "use server" actions
  api/
    auth/[...all]                  Better Auth handler
    uploadthing/                   UploadThing route + core (admissionPhoto only)
    admissions/[applicationId]/photo  ownership-gated 302 to UploadThing
    health/                        unauthenticated DB SELECT 1
components/
  ui/button.tsx                    only shadcn primitive
  admin/{dashboard,academic-setup,admissions,fees,notices,year-end}/...
  admissions/, admitCards/, attendance/, marks/, results/, studentLifecycle/,
  dashboard/ (sidebar/header/user-menu), auth/
lib/
  auth/ (config, session, permissions)
  db/ (schema.ts 1149 lines, index.ts)
  validations/ (academic, admission, auth.schema, exam, fees, marks, money,
                notice, year-end)
  services/ (academic, admission, admission-photos, auth-email[stub], exams,
             fees, marks, results, year-end)
  queries by domain: admin/dashboard, admitCards, attendance/{queries,format},
    notices, student, studentLifecycle, teacher, dateFormat, grading, utils
drizzle/                           0000..0013 SQL + meta snapshots/journal
scripts/                           seed-admin.mjs, seed-demo.mjs (~2.3k lines)
openspec/                          config.yaml + empty changes/ specs/ (.gitkeep)
docs/                              requirements, workflows, ERD, this report
```

Measured size: **48 `page.tsx` files**, **16 action files / 38 actions**, **57 feature components** (excluding `components/ui`), **40 `lib/**.ts` files**, **35 schema tables**, **14 migrations**.

### 4.4 Development and data workflow (unchanged by this analysis)

- `npm run dev` (Next dev with `--webpack`), `typecheck`, `lint`, `format`.
- DB: edit `lib/db/schema.ts` → `npm run db:generate` → `npm run db:migrate:local` (wrangler D1 local). Never edit existing migrations.
- Seeds: `db:seed:admin` and `db:seed:demo` (refuse `NODE_ENV=production`; local D1 only). The demo seed covers every existing workflow and creates teacher/student/applicant/alumni logins (README lines 88-102).
- Deploy path exists (`cf:build`, `cf:preview`, `cf:deploy`) with a real D1 `database_id` committed in `wrangler.jsonc` (the ID is an identifier, not a secret; `BETTER_AUTH_SECRET` and `UPLOADTHING_TOKEN` must remain Worker secrets).

---

## 5. Current database entities and relationships

All 35 tables are defined in `lib/db/schema.ts` and match the 14 applied migrations (verified by listing `CREATE TABLE` statements — no orphan/missing tables). The schema is the strongest and most constraint-rich part of the codebase.

### 5.1 Entity relationship map (as built)

```
Better Auth identity                Academic structure (year-scoped offerings)
----------------------              ------------------------------------------
users (role admin/teacher/student)  academic_years 1--* academic_year_classes
  | 1                               classes 1--* academic_year_classes
  +-- auth_sessions                    academic_year_classes 1--* streams
  +-- auth_accounts                    academic_year_classes 1--* sections(seat_limit)
  +-- auth_verifications              academic_year_classes 1--* subjects (category)
  |                                   academic_year_classes 1--1 board_rules
teachers *--1 users                   academic_year_classes 1--* fee_structures
teacher_assignments *--1 teachers      (base / stream-scoped / subject-scoped)
teacher_assignments *--1 sections
teacher_assignments *--1 subjects

Admission & enrolment               Fees
---------------------               ----
admission_applications *--1 users   fee_structures (template)
  (source admission|promotion,       fee_dues *--1 admission_applications (via application_id)
   status submitted|changes_needed|       |  (unique application_id+semester)
   approved|rejected, revision)           +--* fee_due_items (snapshot/description)
  +--* admission_application_subjects     +--* fee_payments *--1 fee_receipts (1:1)
  +--1 admission_photo_uploads (by key)   triggers maintain paid_paise/status
students 1--1 users (student_number,
  status active|graduated|left,
  exit_reason, status_changed_at)
enrollments 1--1 admission_applications (PK application_id)
  *--1 students(users), sections, streams
  +--* enrollment_subjects

Teaching / attendance / exams       Results & progression
---------------------------------   ----------------------
attendance_records                  exams *--* papers (subject/date/time/max)
  PK(application_id,date)             marks PK(paper_id,application_id)
  status present|absent               result_publications 1--1 exams (version)
  (manual upsert)                     student_results PK(exam,application)
                                      student_result_subjects
notices (target school/class/          student_promotions (decision promote|repeat|graduate,
 section/stream/subject + CHECK         status awaiting_choice..placed/graduated)
 scope consistency)                      +--* student_promotion_subjects
                                      admit_card_exceptions PK(exam,application)
```

### 5.2 Table inventory by bounded context

| Context | Tables | Key constraints / notes |
|---|---|---|
| Identity (Better Auth) | `users`, `auth_sessions`, `auth_accounts`, `auth_verifications` | Case-insensitive email unique index; username unique; role enum `admin/teacher/student` default `student`; ban fields. Must stay compatible with Better Auth config. |
| Staff | `teachers` | `user_id` unique, `employee_code` unique. |
| Academic calendar | `academic_years` | Label unique; partial unique index allows only one active year. |
| Catalogue | `classes`, `academic_year_classes`, `streams`, `sections`, `subjects` | Year+class unique; class name case-insensitive unique; class sort order unique; section `seat_limit > 0`; stream/subject composite offering FKs; subject code unique per scope (base vs stream) via partial indexes; category enum `language/compulsory/elective/additional`. |
| Board rules | `board_rules` | One per year-class; semester count 1–12; pass % 1–100; non-negative minimums; grade scale stored as JSON text (default from `lib/grading.ts`). |
| Fees | `fee_structures`, `fee_dues`, `fee_due_items`, `fee_payments`, `fee_receipts` | Scope-exclusive CHECK (stream XOR subject); due unique per application+semester; `paid <= total` CHECK; payment amount > 0; receipt number/payment unique; **triggers** enforce no-overpay and recompute paid/status on payment insert/delete. |
| Admission | `admission_applications`, `admission_application_subjects`, `admission_photo_uploads` | One application per user+year-class (also used by promotions); status/source enums; revision for optimistic concurrency; composite offering FKs. |
| Student/enrolment | `students`, `enrollments`, `enrollment_subjects` | Student number unique; enrollment PK is the application id; unique user+offering; unique section+roll; composite FKs to sections/streams/subjects. |
| Staffing | `teacher_assignments` | Unique teacher+section+subject; unique section+subject (one teacher per section-subject). |
| Attendance | `attendance_records` | PK `(application_id, attendance_date)`; status enum `present/absent`; section/date index. **No adjustment/history table.** |
| Exams | `exams`, `papers` | One exam per offering+semester; paper unique per exam+subject; `end_time > start_time`; max marks > 0. **No per-paper pass marks column.** |
| Marks | `marks` | PK `(paper_id, application_id)`; CHECK allows absent+null score or present+non-null score ≥ 0; composite FKs enforce paper subject and enrollment subject. **No DB upper-bound check vs paper max.** |
| Results | `result_publications`, `student_results`, `student_result_subjects` | Publication version integer; result PK exam+application; subject result PK exam+application+paper; cascade delete of subject rows with result. **No revision/snapshot table.** |
| Year-end | `student_promotions`, `student_promotion_subjects` | Decision enum `promote/repeat/graduate` (**no hold**); status enum; unique source application and target application; composite offering FKs. |
| Admit cards | `admit_card_exceptions` | PK exam+application; status pending/approved/rejected; reason/decision note. |
| Communication | `notices` | Target enum + a large CHECK enforcing exactly the right scope columns per target type; composite offering FKs. **No attachments, no delivery channel fields.** |

### 5.3 Cross-cutting database mechanics worth preserving

- **Composite "offering" keys** (`id, academic_year_class_id`) on streams/sections/subjects/exams/enrollments and matching composite foreign keys prevent cross-year/cross-class joins at the database level. This is sophisticated and should be retained in any extension.
- **Partial unique indexes** encode "one active year," "one base fee per class+semester," "one stream fee," etc.
- **Triggers:**
  - `enrollments_section_capacity_before_insert/update` in `drizzle/0002_dusty_nebula.sql` (seat limit enforced in the engine).
  - `fee_payments_capacity_before_insert` (overpay abort), `fee_dues_paid_after_payment_insert`, `fee_dues_paid_after_payment_delete` in `drizzle/0011_boring_liz_osborn.sql`.
- **Money integrity:** integer paise + CHECK constraints + trigger-maintained `paid_paise/status`; the application never updates `fee_dues.paid_paise` directly.
- **Idempotency at the data layer** exists for placement (conditional `INSERT … SELECT` with `NOT EXISTS` seat subqueries in `app/actions/admission.ts:533-598`) and year-end rollover (unique promotion/application/enrollment indexes + conditional SQL), but **not for payment submission** (no client key).
- **Time handling:** dates are text (`YYYY-MM-DD`) and timestamps are ISO text; business-day helpers assume IST. There is no `school`/tenant table and therefore **no `school_id`** — the system is single-school by design.

### 5.4 Data-model gaps versus Updated Workflow §9 (target entities)

| Required entity (doc §9) | Status | Where it lives today / gap |
|---|---|---|
| `School` (profile, logo, timezone) | MISSING | Only `NEXT_PUBLIC_SCHOOL_NAME` fallback in `admitCardSheet.tsx:61` and lifecycle page; no table/settings UI. |
| `User` with exactly ADMIN/APPLICANT | DIVERGENT | `users.role` enum has admin/teacher/student; applicant is the `student` role pre/post-admission. |
| `AcademicYear`, `Class`, `Section`, `Stream`, `Subject`, `BoardRule` | DONE | Plus year-class offerings and grade-scale JSON. |
| `AdmissionApplication` | DONE/PARTIAL | No application number column; no multi-document table. |
| `Student` | DONE | `students` 1:1 user with lifecycle status. |
| `GuardianContact` | PARTIAL | Only `guardian_name` + `guardian_phone` columns on the application; no verification, no separate contact entity, no multiple contacts. |
| `StudentEnrollment` | DONE | `enrollments` + `enrollment_subjects`. |
| `FeeHead` / `FeePlan` | PARTIAL | `fee_structures` acts as plan template (base/stream/subject per semester); no due dates, instalments, concessions, plan assignment to selected students. |
| `StudentCharge` | PARTIAL | `fee_dues` + `fee_due_items`; no penalty/charge type, no due date, no cancellation. |
| `Payment` | PARTIAL | `fee_payments`; missing method/reference/date/idempotency/void/refund. |
| `Receipt` | DONE/PARTIAL | `fee_receipts` snapshot; no void/reprint-of-voided handling. |
| `RfidDevice`, `RfidCard`, `RfidScanEvent` | MISSING | No tables, routes, or credentials. |
| `AttendanceRecord` | PARTIAL | Present/absent only; no late/leave/no-scan/device status. |
| `AttendanceAdjustment` | MISSING | Corrections overwrite the row; no reason/history. |
| `Exam`, `ExamPaper` | DONE/PARTIAL | No per-paper pass marks; no exam registration entity (enrollment subjects serve this). |
| `ExamRegistration` | PARTIAL | `enrollment_subjects` + `admission_application_subjects`; no exam-specific registration/eligibility snapshot. |
| `Mark` | DONE | With absent marker and composite FKs. |
| `PublishedResult` / `ResultRevision` | PARTIAL | `result_publications` + result rows; **no revision history** (rows replaced on republish). |
| `Notice` | DONE/PARTIAL | Targeted notices; no attachments, channels, or delivery records. |
| `FeeReminderRule` / `PenaltyRule` | MISSING | No policy/settings tables. |
| `PushSubscription` | MISSING | No web-push storage. |
| `NotificationTemplate` / `Notification` (queue + status) | MISSING | No outbox/queue/delivery log. |
| `DailyCashClosing` | MISSING | No cash reconciliation table. |
| `AuditLog` | MISSING | No audit table or writer. |
| Soft-delete / recycle bin columns | MISSING | No `deleted_at`/`deleted_by` on any entity. |

---

## 6. Implemented features (the existing foundation)

The current system delivers the **old MVP end-to-end**. The list below is what a checker can already exercise with `npm run db:seed:demo` (README lines 88-102).

### 6.1 Identity, registration and access

- Email **or** username sign-in with password (`app/actions/auth.actions.ts:19-63`); Better Auth username + admin plugins; 12-char minimum; session 8 h, sliding 1 h (`lib/auth/config.ts:70-73`).
- Public applicant self-registration (`registerApplicantAction` → `signUpEmail`, default role `student`; no role field accepted, so no privilege escalation).
- Password reset request/reset actions exist with generic anti-enumeration messaging, but **email delivery is a deliberate stub that throws** (`lib/services/auth-email.ts`; `requestPasswordResetAction` returns the configuration error).
- Role guards: `requireUser`, `requireRole` (redirect), `assertAdmin`, `assertStaff` (throw) in `lib/auth/session.ts`. Banned users are rejected.
- Admin-created teacher accounts via Better Auth `createUser` with compensating deletion of the auth user if the teacher row fails (`app/actions/teacher.ts:46-128`).

### 6.2 Academic setup (Admin)

- Academic years with start/end dates and single-active-year activation in an atomic batch (`app/actions/academic-year.ts`).
- Class catalogue + year-class offerings with streams-enabled flag; sections with seat limits; streams; subjects with four categories and stream scoping; board rules with semester count, language/compulsory/elective minimums, pass percentage, and a validated custom grade scale (`app/actions/class.ts`, `subject.ts`; `lib/validations/academic.ts`).
- Fee structures per class/semester with optional stream or subject scope (`app/actions/fee.ts`).
- Teacher creation and section-subject assignment with offering-consistency checks (`app/actions/teacher.ts`).
- Exam + paper scheduling with date-within-year validation, time ordering, duplicate-subject guard, and **timetable clash detection** (`app/actions/exam.ts`, `lib/services/exams.ts`).
- **All setup screens are create-only** (board rules are an upsert). There are no edit/delete actions for years, classes, offerings, sections, streams, subjects, fee structures, exams, papers, teachers, or assignments.

### 6.3 Admission and placement

- Applicant application form with class/stream/subject selection, guardian/contact fields, prior school, DOB/gender/address, and required photo upload (UploadThing; 2 MB JPEG/PNG/WebP; ownership recorded in `admission_photo_uploads`).
- Server-side offering + board-minimum validation (`validateAdmissionSelection`, `lib/services/admission.ts:184-257`); hard invalid-offering issues block submit; all issues block approval/placement.
- Full status lifecycle `Submitted → Changes needed → Submitted → Approved/Rejected` with admin messages, revision-based optimistic concurrency, and ownership checks (`app/actions/admission.ts`).
- Admin review queue and detail page; approve/reject/request-changes actions.
- Atomic placement into a seat-limited section that creates the `students` row, student number (`STU-<year>-<appId>`), enrollment, sequential per-section roll number (`printf('%03d', max+1)`), and enrollment subjects in one batch with SQL seat/duplicate guards (`admission.ts:486-677`).
- Approved-but-unplaced waiting state is supported (no forced placement).
- One application per user per year-class (also reused for promotion records via `source`).

### 6.4 Fees and receipts

- Bulk or single-student semester due creation; automatic fee-item calculation from base + stream + subject structures, or one admin override amount; duplicate-semester skipping with clear counts (`app/actions/fees.ts:36-213`, `lib/services/fees.ts:251-334`).
- Full/part payment recording with balance check in the action **and** an overpay-abort trigger; payment + receipt inserted atomically; receipt number `RCT-<year>-<UUID>`; receipt stores student/class/section/semester/amount/balance snapshot.
- Student fee workspace: all-year balance, status/year filters, sorting, receipt search, printable receipts; admin fee workspace with due creation and payment forms.
- Cross-year balance aggregation by `userId` in student, dashboard, lifecycle, and year-end queries (verified).
- **No** payment method/reference/date, void/refund, due date, instalment, concession, penalty, reminder, or daily report.

### 6.5 Attendance (manual)

- Teacher/admin daily register: all students default present; absentees submitted; server validates role/section assignment, date format, no-future-date, date within active year, roster eligibility (including exited-student date rules), and rejects out-of-roster IDs; batched upsert (`app/actions/attendance.ts`).
- Admin school overview with per-section status, turnout, absentee list, and a **<75% attendance watchlist** (reporting only), plus client-side CSV export of status/absentees.
- Section daily register, monthly summary, and yearly summary with CSV export; student attendance calendar/month picker and percentage views.
- Attendance percentages use **days with saved records** as denominator (not a working-day calendar). No late/leave/half-day states, no correction reason/history, no RFID.

### 6.6 Exams, admit cards, marks, results

- Exam/paper setup as above; student exam schedule page shows only that student's papers.
- Admit-card eligibility = **semester fee cleared OR approved exception** (`lib/admitCards/queries.ts:139-174`); reason codes include `fee_not_generated`; students can request exceptions (10–500 chars), admins approve/reject/revoke; student card page and admin section bulk print render photo, student/roll IDs, papers/dates/times, and clearance label. **No attendance criterion is evaluated.**
- Marks entry for admin and assigned teachers, scoped to paper+section and the registered roster; accepts integer 0..max or `AB`; clear deletes the mark; batched upsert with duplicate-field protection (`app/actions/marks.ts`, `lib/validations/marks.ts`).
- Result workspace computes per-subject and aggregate percentages/grades/pass using board rules; **publication is blocked while any applicable mark is missing**; absent marks count as 0/fail; publish writes publication (version++), deletes and recreates result rows in one batch; UI flags "changed since publication" and pending/missing counts.
- Student results list and printable report card; results are only readable after publication (queries join `result_publications`).
- **No** marks CSV import, per-paper pass marks, result withdraw, or revision snapshot.

### 6.7 Notices and dashboards

- Admin creates notices targeted to school/class/section/stream/subject with server re-validation of every scope id and a database CHECK enforcing target/scope consistency; hard delete exists (`deleteNoticeAction`).
- Targeted notice queries for students; admin notice list/stats; shared `/notices` redirect.
- Admin dashboard: 6 KPI cards (enrolled/seats, pending apps, teachers/assignments, notices, all-time fees collected/due), pending-task list (applications, missing marks, awaiting/republish results), class capacity/setup-readiness, recent applications/notices.
- Student dashboard: adaptive application/admission status, student/roll IDs, placement, subjects, attendance %, latest result, all-year fee balance, admit-card readiness, notices, and context-aware pending tasks.
- Teacher dashboard: assigned sections and pending attendance/marks tasks (per `lib/teacher/queries.ts`).

### 6.8 Year-end, progression and student lifecycle

- Admin year-end workspace with source/target years, target offering readiness, per-student issues, bulk decisions **promote/repeat/graduate** (≤500/batch), and unpaid-balance acknowledgement for graduation.
- Class 10→11 (and other choice points): student submits stream/subject preferences (`/student/progression`), admin approves choices, then places into a target section; Class 11→12 carries approved stream/subjects; promotion creates a new `source='promotion'` approved application, enrollment, roll number, and copied subjects atomically.
- Layered idempotency: unique promotion/application/enrollment indexes, "already placed/later-year enrollment" guards, conditional SQL, and constraint-error translation.
- Student lifecycle directory with filters (status/year/class/stream/balance/search), detail page with full yearly history, and status control to mark graduated/left with effective date + reason, live unpaid-balance warning/acknowledgement, open-promotion confirmations, and restore-to-active.
- Exited students retain records/receipts/history; new applications and admit-card exceptions are blocked for non-active accounts; the student layout shows a status/balance banner.

### 6.9 Platform/ops positives already in place

- Typecheck and lint are clean; strict TS; consistent server-action state shapes; Zod validation on all form paths; structured constraint-error translation (`isDatabaseConstraintError`).
- Good secret hygiene: `.dev.vars`, `.env*`, `*.db*`, `.wrangler/`, `.data/` are git-ignored; only `.env.example`/`.dev.vars.example` are tracked; no secrets found in tracked files.
- Health endpoint; UploadThing ownership records; photo route returns 404 (not 403) to avoid existence disclosure and sets `private, no-store`.
- Deterministic date formatters to avoid server/client hydration mismatch (`lib/dateFormat.ts`).
- Demo seed is idempotent-ish (`INSERT OR IGNORE`/upserts) and covers every workflow including alumni and a future target year.

<!--CONTINUE-->
