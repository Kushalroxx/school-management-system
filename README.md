# School Management System

Next.js 16 application with shadcn/ui, Drizzle ORM, Better Auth, and Cloudflare Workers / D1 deployment via `@opennextjs/cloudflare`.

## Adding UI components

```bash
npx shadcn@latest add button
```

## Accounts and authentication

Applicants can create student accounts at `/register`; those accounts receive
the student role and continue to the admission form. Administrators create
teacher accounts and assign roles in the admin setup. Sign-in accepts a
username or email with a password; Better Auth manages password hashing,
sessions and password reset tokens.

## Admission workflow

Students submit one application per class and academic year, including their
photo and subject selections. The system checks class offerings, streams and
configured board minimums. Administrators can request changes, approve or
reject applications, and place approved students into sections with available
seats. Placement creates the student record, student ID, roll number and
enrollment subject records atomically.

Applicant photos are stored outside the public web root in `.data/admission-photos`
by default. Set `ADMISSION_PHOTO_DIR` to use another private local directory.
The photo endpoint permits access only to the applicant who owns the application
or an administrator.

## Cloudflare Workers & D1 setup

### Local development

1. Copy `.dev.vars.example` to `.dev.vars` and set a strong random `BETTER_AUTH_SECRET`.
2. Generate Cloudflare binding types:
   ```bash
   npm run cf:typegen
   ```
3. Apply Drizzle migrations to the local D1 emulator:
   ```bash
   npm run db:migrate:local
   ```
4. Seed a development admin account (local D1 only) for testing `/login` and `/admin/dashboard`:

   ```bash
   npm run db:seed:admin
   ```

   Default dev credentials (override via `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD`):
   - **Email:** `admin@example.com`
   - **Username:** `admin`
   - **Password:** `Admin@12345678`

   > **Warning:** This script is strictly for local development (`--local` only) and refuses to run when `NODE_ENV=production`. Re-running it updates/resets the existing dev admin account.

5. Optionally seed demo academic setup, exam schedules, sections, and demo staff/student logins (local D1 only):

   ```bash
   npm run db:seed:demo
   ```

   This adds classes 11 and 12, streams, subjects, board rules, exam papers, sections, a teacher assigned to Class 11 Section A Physics, and four enrolled students. It is safe to re-run and does not delete existing data.

   Demo logins:
   - **Teacher:** `teacher@example.com` / `Teacher@123456`
   - **Students:** `student1@example.com` through `student4@example.com` / `Student@123456`

   Use `/admin/marks`, `/teacher/marks`, and `/student/exams` to test marks entry and exam schedules. Student schedules only show papers for the student's approved subjects.

6. Run the Next.js dev server (uses local D1 via `initOpenNextCloudflareForDev()`):
   ```bash
   npm run dev
   ```
7. Preview inside the local Cloudflare Workers runtime (`workerd`):
   ```bash
   npm run cf:preview
   ```

### Database migrations

- Generate a new SQL migration from `lib/db/schema.ts`: `npm run db:generate`
- Apply migrations locally: `npm run db:migrate:local`
- Apply migrations to production D1: `npm run db:migrate:remote`
- Optional remote Drizzle Studio: set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_DATABASE_ID`, and `CLOUDFLARE_D1_TOKEN`, then run `npm run db:studio:remote`

### First-time remote deployment

1. `npx wrangler login`
2. `npx wrangler d1 create school-management-db`
3. Replace the placeholder `database_id` (and update `vars.BETTER_AUTH_URL` to your production URL) in `wrangler.jsonc`
4. `npx wrangler secret put BETTER_AUTH_SECRET`
5. `npm run db:migrate:remote`
6. `npm run cf:deploy`

### Password reset emails

Outbound SMTP (`nodemailer`) is not supported on Cloudflare Workers. `lib/services/auth-email.ts` currently throws `AuthEmailConfigurationError` until wired to an HTTP email provider (e.g., Resend, Brevo, Postmark) or Cloudflare Email Workers.
