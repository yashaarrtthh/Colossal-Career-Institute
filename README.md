# Colossal Career Institute — website & learning platform

A responsive EdTech website and initial learning-platform implementation for Colossal Career Institute (CCI), Kota, Rajasthan.

## Stack

- Next.js 16.5.0 App Router + React 19 + TypeScript
- Tailwind CSS 4 (with an authored token-based design system in `app/globals.css`)
- Framer Motion for viewport entrance transitions
- Lucide React icons
- Supabase PostgreSQL, Auth, Storage and Row Level Security
- Zod request validation

## What's built

### Public website

- Premium responsive home page with CCI-specific branding and supplied institute imagery.
- Course discovery for IIT-JEE Main & Advanced, NEET UG, Classes 9 and 10 Foundation, and Classes 11 and 12 Science.
- Dedicated course detail routes and JEE, NEET and Foundation overview pages.
- About, faculty, results, contact and admissions pages.
- Responsive navigation, social links, click-to-call, WhatsApp enquiry and map directions.
- Admission form validation, honeypot field and idempotency ID. When Supabase credentials exist, enquiries are written to PostgreSQL and appear in the admin enquiry view. Without server credentials, the form clearly returns a demo-mode response instead of pretending the enquiry has been stored.
- Metadata, Open Graph defaults, institute JSON-LD, sitemap and robots routes.

### Student portal

- Supabase email/password registration, login, email confirmation callback and password reset flow.
- Protected student routes.
- Dashboard with enrolled course progress and announcements.
- Courses, recorded/live lecture links, study materials, test listing, test results, doubt submission and profile views.
- MCQ test player with a client countdown and server-side score calculation. Correct answers are not returned by the test GET endpoint.

### Admin portal

- Protected admin routes and summary counts.
- Enquiry list with status updates.
- Student and faculty directories.
- Create/publish controls for courses, faculty profiles, lectures, materials, tests and announcements.
- Student enrolment creation using student profile UUID and course UUID.
- Doubt queue with status updates.
- Test authoring accepts a JSON question array (format below).

## Run locally

Requirements: Node.js 20.9+ (Node 22 recommended) and npm.

```bash
cd cci-platform
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

> Dependency installation and `next build` could not be executed in the generation environment because outbound access to `registry.npmjs.org` failed (DNS `EAI_AGAIN`). TypeScript/TSX source was syntax-parsed successfully, but this project still needs `npm install`, type-checking and a real production build on a machine with package-registry access.

## Connect Supabase

1. Create a Supabase project.
2. Copy its project URL and publishable key into `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxx
SUPABASE_SECRET_KEY=sb_secret_xxxxxxxxx
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`SUPABASE_SECRET_KEY` is server-only. Do not prefix it with `NEXT_PUBLIC_`, commit it, or expose it to client components. The code also supports the older `SUPABASE_SERVICE_ROLE_KEY` name as a server-only fallback.

3. In Supabase SQL Editor, run `supabase/schema.sql`. It creates the tables, indexes, role helper, profile trigger, RLS policies, private study-material bucket and six published CCI programme records.
4. In Supabase Authentication settings, enable email/password sign-in and configure the site URL and redirect allow-list. Add `http://localhost:3000/auth/callback` for local development and your production callback URL after deployment.
5. Create the designated institute administrator through the registration page. Then promote that account with the SQL statement in the final comments of `schema.sql`:

```sql
update public.profiles set role = 'admin' where email = 'YOUR_ADMIN_EMAIL';
```

6. Set `NEXT_PUBLIC_SITE_URL` to the actual production origin before launch so metadata and sitemap URLs are correct.

## Authoring an online MCQ test

Use **Admin → Tests → Create an online MCQ test**. The `Questions JSON` field accepts an array like this:

```json
[
  {
    "id": "q1",
    "prompt": "What is the SI unit of force?",
    "options": ["Joule", "Newton", "Watt", "Pascal"],
    "correctOptionIndex": 1,
    "marks": 1
  },
  {
    "id": "q2",
    "prompt": "Which quantity is a vector?",
    "options": ["Speed", "Distance", "Displacement", "Time"],
    "correctOptionIndex": 2,
    "marks": 2
  }
]
```

Question IDs must be unique within a test. `correctOptionIndex` is zero-based. The student endpoint removes answer keys; the submission endpoint scores on the server and stores the attempt.

## Media and content notes

- The CCI emblem was cropped from the supplied promotional poster; the source poster and office photo are retained in `public/media/`.
- The office photo is used as the real institute-space image. No stock photo is presented as a CCI classroom.
- The supplied student interview video is **not** placed in the public asset directory or displayed by default. Add it only after receiving the student's/guardian's explicit publication consent.
- The supplied poster contains a “10 days free trial” claim. It has not been made a live website offer because current availability and terms were not separately confirmed. Confirm before publishing it.
- No student ranks, selection counts, testimonials, faculty names or faculty credentials have been invented. Results and detailed faculty profiles are marked as awaiting verification.

## Current implementation boundaries before launch

- Real authentication, enquiry storage, doubt submission, course enrolment and MCQ scoring require the Supabase setup above.
- The admin portal has create/publish and status-update flows for the sections shown. It does not yet provide bulk operations, full row editing/deletion, file upload UI, advanced filters or pagination; record lists currently cap at 100 rows. Study-material records accept a URL; add an upload workflow and signed-download URL route before using the private Storage bucket operationally.
- The online-test timer runs in the browser. Server-side score calculation and one-attempt uniqueness are implemented, but strict exam timing, proctoring, autosave, question randomisation and anti-cheat controls are not.
- Student account and content permissions rely on the SQL RLS policies. Do not bypass them with a browser-exposed secret key.
- Privacy and terms pages are starter copy and should be reviewed by CCI before production use.
- Add a production rate limiter/CAPTCHA on public enquiry submissions before launch.
- Verify address, phone, operating hours, course availability, batch timings, fees, faculty profiles and all promotional claims with CCI before publishing.

## Important routes

- `/` — public home
- `/courses` and `/courses/[slug]` — programme discovery
- `/jee`, `/neet`, `/foundation` — entrance/foundation pages
- `/results`, `/faculty`, `/about`, `/contact`, `/admissions`
- `/login`, `/register`, `/forgot-password`, `/reset-password`
- `/student/dashboard`, `/student/courses`, `/student/lectures`, `/student/materials`, `/student/tests`, `/student/results`, `/student/doubts`, `/student/profile`
- `/admin/dashboard`, `/admin/students`, `/admin/enrollments`, `/admin/courses`, `/admin/faculty`, `/admin/lectures`, `/admin/enquiries`, `/admin/materials`, `/admin/tests`, `/admin/announcements`, `/admin/doubts`, `/admin/settings`

## Final pre-launch checklist

- Apply the Supabase schema and configure Auth redirects.
- Promote the correct administrator account and verify student/admin access boundaries.
- Confirm the phone, address, hours, current fees, batches and free-trial offer.
- Add verified faculty details and approved student result/testimonial assets.
- Test enquiry delivery, duplicate submission behaviour, email confirmation, password reset, RLS, student enrolment, signed material access and test scoring.
- Run `npm run typecheck`, `npm run lint`, `npm run build` and a mobile/desktop QA pass.
