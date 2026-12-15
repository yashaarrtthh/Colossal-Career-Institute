# CCI source fixes — 15 December 2026

This patch bundle updates the existing CCI project. It is not a deployment package.

## Apply the source changes

1. Back up your current `cci-platform` folder first.
2. Extract this ZIP into `~/Desktop/PROJECTS/CCI` (the parent folder). The ZIP already contains a top-level `cci-platform/` folder, so the files will merge into your existing project.
3. Allow the listed files to be replaced.
4. Keep your existing `.env.local`, `node_modules`, `.next`, `.git`, and Vercel settings. They are intentionally not included in this ZIP.
5. In VS Code terminal, run:

   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

## Important: migration order

The new migration is:

`supabase/migrations/202612150004_finalize_automatic_submissions.sql`

It must run after migrations `202612140001_secure_exam_attempts.sql`, `202612140002_harden_exam_access.sql`, and `202612150003_exam_audit_hardening.sql`.

Apply migrations only in a separate **staging Supabase project** first. If migrations 001–003 have not been applied there, apply all four in filename order. If 001–003 are already applied, apply only 004. Do not blindly re-run migrations already recorded as applied.

Do not apply these migrations to production until staging QA passes.

## What changed

- Fixed `datetime-local` formatting so a stored UTC timestamp displays in the browser's local timezone and round-trips correctly on save.
- Student Results now includes only attempts with `status = submitted` and a non-null `submitted_at`, so active attempts are hidden.
- Added explicit automatic submission reasons: `deadline` and `violation`.
- Automatic expiry now finalizes attempts as `submitted`, allowing subjective answers to reach teacher evaluation; manual submissions remain distinguishable.
- Corrected the disciplinary auto-submit path so `automatic_submission = true`.
- Added backfill logic for attempts created by the earlier automatic-expiry/disciplinary implementation.
- Student UI shows whether an attempt was auto-submitted due to the time limit or an exam rule.
- Image deletion now permits any authenticated admin who passes the existing Supabase Storage admin RLS policy, while validating the UUID-based image path.
- Image cleanup failures are surfaced instead of silently appearing successful.
- Fixed repository-wide ESLint errors (JSX apostrophes and explicit `any` types); adjusted Supabase relation handling to arrays.

## Verification performed in this workspace

- `npm run typecheck` — PASS.
- `npm run lint` — PASS, 0 errors and 2 warnings for direct `<img>` use with signed image URLs.
- Local date/time formatting round-trip with `TZ=Asia/Kolkata` — PASS.
- Image path validation smoke test — PASS (valid UUID path accepted; traversal and unsupported extension rejected).
- SQL structure/static checks — PASS. The migration has **not** been executed against PostgreSQL/Supabase.
- `npm run build` — NOT VERIFIED. Next.js attempted to download `@next/swc-linux-x64-gnu`, but network access to `registry.npmjs.org` failed (`EAI_AGAIN`). Run the build on your Mac where the project's platform-specific SWC package is available.

## Not tested

- Supabase migration execution, RLS and Storage runtime permissions.
- Real student/admin browser workflows, auto-expiry scheduler, subjective evaluation after expiry, and live monitoring.
- Vercel deployment.

No database was changed and nothing was deployed while preparing this patch.
