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

Applicant photos are uploaded directly from the browser to
[UploadThing](https://uploadthing.com) through the `/api/uploadthing` file router.
The server only records upload ownership and stores the UploadThing file key on
the application, so no image files are written to the Worker filesystem. The
photo endpoint permits access only to the applicant who owns the application
or an administrator, and redirects authorized requests to the stored UploadThing
file URL.

### UploadThing setup

1. Create an app in the [UploadThing dashboard](https://uploadthing.com/dashboard)
   and copy its token.
2. Add `UPLOADTHING_TOKEN` to `.dev.vars` for local development.
3. For production, store the token as a Worker secret:
   ```bash
   npx wrangler secret put UPLOADTHING_TOKEN
   ```
4. The callback URL defaults to `${BETTER_AUTH_URL}/api/uploadthing`. If the
   public URL differs from `BETTER_AUTH_URL`, set `UPLOADTHING_CALLBACK_URL` to
   `https://<your-domain>/api/uploadthing` instead.

The `admissionPhoto` route accepts one JPEG, PNG or WebP image up to 2 MB from an
authenticated student. UploadThing file URLs are public by default; access is
still gated in the app through `/api/admissions/[applicationId]/photo`.
Previously uploaded `.data/admission-photos` files are local development files
only and are not migrated automatically; re-upload those photos after switching
to UploadThing.

Local uploads work with `npm run dev` because UploadThing simulates upload
callbacks in development. A production build served locally (for example
`npm run cf:preview` on `localhost`) cannot receive UploadThing callbacks unless
the site is exposed through a public tunnel and `UPLOADTHING_CALLBACK_URL` is set
to that tunnel URL. Test production uploads against the deployed Worker URL.

## Cloudflare Workers & D1 setup

### Local development

1. Copy `.dev.vars.example` to `.dev.vars`, set a strong random `BETTER_AUTH_SECRET`, and add your `UPLOADTHING_TOKEN`.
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

   This seeds coverage for every workflow: class 11/12 setup, streams, subjects, board rules, exams, sections, a teacher assigned to Class 11 Section A Physics, eight active students across Class 11 A/B and Class 12 A, four sample admission applications (submitted, changes needed, rejected, approved awaiting section placement), semester 1 fee dues with full/partial/unpaid payments and receipts, pending and approved admit-card exception samples, Class 12 semester 1 published results, three Class 11 students staged for promotion to 2027-28 Class 12, and two archived former students (graduated and left) with 2025-26 history and fees. It is safe to re-run and does not delete existing data.

   Demo logins:
   - **Teacher:** `teacher@example.com` / `Teacher@123456`
   - **Students:** `student1@example.com` through `student8@example.com` / `Student@123456`
   - **Applicants:** `applicant1@example.com` through `applicant4@example.com` / `Student@123456`
   - **Alumni:** `alumni1@example.com`, `alumni2@example.com` / `Student@123456`

   Use `/admin/marks`, `/teacher/marks`, `/admin/results`, `/student/exams`, `/admin/year-end`, and `/admin/student-lifecycle` to test marks entry, published results, year-end promotion, and archived student history. Student schedules only show papers for the student's approved subjects.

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
5. `npx wrangler secret put UPLOADTHING_TOKEN`
6. `npm run db:migrate:remote`
7. `npm run cf:deploy`

The UploadThing callback URL is derived from `BETTER_AUTH_URL` plus
`/api/uploadthing`. If you use a custom domain or a different public origin, set
`UPLOADTHING_CALLBACK_URL` in `wrangler.jsonc` `vars` (or as a secret) to that
origin's `/api/uploadthing` URL and redeploy.

### Password reset emails

Outbound SMTP (`nodemailer`) is not supported on Cloudflare Workers. `lib/services/auth-email.ts` currently throws `AuthEmailConfigurationError` until wired to an HTTP email provider (e.g., Resend, Brevo, Postmark) or Cloudflare Email Workers.
