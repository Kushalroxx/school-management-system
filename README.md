# School Management System

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Generate a unique Better Auth secret and set it as `BETTER_AUTH_SECRET`:
   `npx auth@latest secret`
3. Set `BETTER_AUTH_URL` to the application origin and configure `DATABASE_PATH`.
4. Generate and apply the Drizzle migrations:
   `npm run db:generate` followed by `npm run db:migrate`.
5. Create the first administrator with the Better Auth CLI. It prompts for the
   password when `--password` is omitted:
   `npx auth@latest create-admin --config ./lib/auth/config.ts --email admin@example.com --name "School Administrator" --role admin --data '{"username":"admin","displayUsername":"admin"}'`
6. Start the application with `npm run dev` and sign in at `/login`.

Applicants can create student accounts at `/register`; those accounts receive
the student role and continue to the admission form. Administrators create
teacher accounts and assign roles in the admin setup. Sign-in accepts a
username or email with a password; Better Auth manages password hashing,
sessions and password reset tokens.

Password recovery sends expiring reset links through SMTP. Configure
`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and
`SMTP_FROM` before enabling this workflow. Use HTTPS for `BETTER_AUTH_URL` in
production.

The academic setup uses a shared class catalogue linked to individual academic
years. Sections, streams, subjects, board rules, fees and teacher assignments
are scoped to those year/class offerings. Academic mutations are implemented
as authenticated Server Actions.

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

The current database driver is SQLite with WAL mode and a local database file.
This supports a single application instance; move to a shared database such as
PostgreSQL before scaling horizontally.
