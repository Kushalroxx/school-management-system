<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project

Next.js 16 (App Router) + React 19, Drizzle ORM on Cloudflare D1 (SQLite), Better Auth, UploadThing, shadcn/ui, Tailwind v4. Deployed with `@opennextjs/cloudflare`; read `README.md` for full setup/deploy/UploadThing details.

## Commands

- `npm run dev` — Next dev with `--webpack` (do not drop the flag). Uses local D1 via `initOpenNextCloudflareForDev()` in `next.config.ts`.
- `npm run typecheck` / `npm run lint` / `npm run format` — no test suite exists; verify with typecheck + lint.
- `npm run cf:typegen` — regenerate `cloudflare-env.d.ts` (generated, excluded from ESLint) after changing bindings in `wrangler.jsonc`; don't hand-edit it.
- `npm run cf:build` / `cf:preview` / `cf:deploy` — OpenNext Worker build/preview/deploy.
- Local DB setup: `npm run db:migrate:local`, then `npm run db:seed:admin` (admin@example.com / admin / Admin@12345678) and optionally `npm run db:seed:demo` (demo teacher/student logins in README; also seeds a `2027-28` Class 12 target for testing year end). Seeds refuse `NODE_ENV=production` and write to local D1 only.
- DB changes: edit `lib/db/schema.ts`, `npm run db:generate`, then `npm run db:migrate:local`. Never edit existing SQL in `drizzle/`; add a new migration. `drizzle.local.config.ts` points at the local D1 sqlite file under `.wrangler/state` (filename can change if local state is reset).

## Architecture

- `app/actions/*.ts` — all `"use server"` server actions. Pattern: auth check (`assertAdmin` / `assertStaff` from `lib/auth/session.ts`), `zod` `safeParse` from `lib/validations/*`, business/data logic either inline or via `lib/services/*` (`server-only`), return `{ success, message, ... }` state objects or `redirect`.
- `lib/services/*` — DB access and workflow logic; `lib/**/queries.ts` and `lib/**/queries/*` — read queries for pages. Pages pass data to `components/*`.
- `lib/db/index.ts` — `getDb()` is React-`cache`d and reads `getCloudflareContext().env.DB`. Never create your own Drizzle client or read env directly from `process.env` in server code; read `getCloudflareContext().env` (fall back to `process.env` for non-worker contexts, see `lib/uploadthing/runtime.ts`). Locally vars live in `.dev.vars`.
- Roles: `admin`, `teacher`, `student` (Better Auth admin plugin; default role `student`). `requireUser`/`requireRole` redirect; `assertAdmin`/`assertStaff` throw, intended for actions/services.
- Auth routes/API: `/api/auth/[...all]`, `/api/uploadthing`, `/api/admissions/[applicationId]/photo`, `/api/health`.
- `admission_applications.source` is `admission` or `promotion`. Year-end placement (`lib/services/year-end.ts`, `/admin/year-end`, `/student/progression`) creates approved `source='promotion'` applications and enrollments; normal admission lists, reviews, student application queries, and admission actions must filter to `source='admission'` or promotion records will leak in. Year-end stages decisions/choices in `student_promotions` and `student_promotion_subjects`; student lifecycle is `students.status` (`active` / `graduated` / `left`).
- `lib/grading.ts` holds grade scale parsing/normalization; `docs/` has requirements, workflows and ERD (useful domain reference).

## Gotchas

- D1 does not support interactive transactions. Use `db.batch([...])` for atomic writes (see `app/actions/admission.ts`, `app/actions/marks.ts`, `lib/services/results.ts`). Never use `db.transaction()`.
- Every mutation should `revalidatePath(...)` and enforce role checks inside the action — don't rely on route/layout guards.
- `components/ui/button.tsx` wraps Base UI Button and has no `asChild` prop; for link-styled buttons, render a styled `Link` (as existing pages do).
- Better Auth schema tables in `lib/db/schema.ts` (`users`, `authSessions`, `authAccounts`, `authVerifications`) must stay compatible with the plugin config in `lib/auth/config.ts` (username + admin plugins; password min 12 chars).
- Password reset email is intentionally a stub that throws (`lib/services/auth-email.ts`); nodemailer/SMTP won't run on Workers. Don't "fix" it with nodemailer — needs an HTTP email provider.
- UploadThing callbacks don't work against a local production build/preview (`cf:preview` on localhost); use `npm run dev` locally or test against the deployed Worker. Photo serving must stay gated in-app (UploadThing URLs are public).
- Server action body limit is 3 MB (`next.config.ts`); images are unoptimized.
- `CLAUDE.md` just points to this file; keep this file as the single source of instructions.
