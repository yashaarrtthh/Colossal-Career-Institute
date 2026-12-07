-- Colossal Career Institute — initial PostgreSQL schema for Supabase
-- Apply this file in Supabase SQL Editor before connecting the portal.

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('student', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enquiry_status as enum ('new', 'contacted', 'counselling_scheduled', 'admitted', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.doubt_status as enum ('open', 'in_progress', 'answered', 'closed');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role public.app_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  level text,
  subjects text[] not null default '{}',
  description text,
  mode text[] not null default '{offline,online}',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faculty (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  subject text not null,
  qualification text,
  experience_years numeric(4,1),
  bio text,
  photo_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique,
  student_name text not null,
  guardian_name text not null,
  phone text not null,
  email text,
  class_level text not null,
  target_exam text not null,
  learning_mode text not null,
  message text,
  status public.enquiry_status not null default 'new',
  assigned_to uuid references public.profiles(id) on delete set null,
  follow_up_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists enquiries_created_at_idx on public.enquiries(created_at desc);
create index if not exists enquiries_phone_idx on public.enquiries(phone);
create index if not exists enquiries_status_idx on public.enquiries(status);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'cancelled')),
  progress numeric(5,2) not null default 0 check (progress >= 0 and progress <= 100),
  enrolled_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(student_id, course_id)
);
create index if not exists enrollments_student_idx on public.enrollments(student_id);

create table if not exists public.lectures (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  title text not null,
  description text,
  video_url text,
  live_url text,
  starts_at timestamptz,
  duration_minutes integer,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lectures_course_idx on public.lectures(course_id);

create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  title text not null,
  description text,
  file_url text,
  storage_path text,
  file_type text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  title text not null,
  description text,
  starts_at timestamptz,
  duration_minutes integer not null default 60,
  max_score numeric(8,2),
  questions jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(8,2) not null default 0,
  max_score numeric(8,2) not null default 0,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(test_id, student_id)
);
create index if not exists test_attempts_student_idx on public.test_attempts(student_id, submitted_at desc);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doubt_tickets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  topic text not null,
  question text not null,
  answer text,
  status public.doubt_status not null default 'open',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists doubt_tickets_student_idx on public.doubt_tickets(student_id, created_at desc);
create index if not exists doubt_tickets_status_idx on public.doubt_tickets(status);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  course_label text,
  quote text,
  video_url text,
  photo_url text,
  consent_confirmed boolean not null default false,
  verified boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Enable RLS on every user-facing table.
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.faculty enable row level security;
alter table public.enquiries enable row level security;
alter table public.enrollments enable row level security;
alter table public.lectures enable row level security;
alter table public.study_materials enable row level security;
alter table public.tests enable row level security;
alter table public.test_attempts enable row level security;
alter table public.announcements enable row level security;
alter table public.doubt_tickets enable row level security;
alter table public.testimonials enable row level security;
alter table public.site_settings enable row level security;

-- Profiles: a student can only read their own profile; admins can read all profiles.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid() and role = 'student');
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for all to authenticated
using (public.is_admin()) with check (public.is_admin());

-- Public catalogue surfaces only published courses and faculty.
drop policy if exists "courses_public_published" on public.courses;
create policy "courses_public_published" on public.courses for select using (published = true);
drop policy if exists "courses_admin_all" on public.courses;
create policy "courses_admin_all" on public.courses for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "faculty_public_published" on public.faculty;
create policy "faculty_public_published" on public.faculty for select using (published = true);
drop policy if exists "faculty_admin_all" on public.faculty;
create policy "faculty_admin_all" on public.faculty for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Enquiries are created only through the server-side route using a server-only key.
drop policy if exists "enquiries_admin_all" on public.enquiries;
create policy "enquiries_admin_all" on public.enquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Enrolments are visible to the enrolled student or an administrator.
drop policy if exists "enrollments_student_read" on public.enrollments;
create policy "enrollments_student_read" on public.enrollments for select to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "enrollments_admin_all" on public.enrollments;
create policy "enrollments_admin_all" on public.enrollments for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Authenticated students can read only published course content. RLS is the source of truth.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['lectures','study_materials','tests'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_student_published', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((published = true AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.student_id = auth.uid() AND e.course_id = public.%I.course_id))) OR public.is_admin())', t || '_student_published', t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin_all', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t || '_admin_all', t);
  END LOOP;
END $$;

-- Test attempts: student can submit/read own; admin can inspect all.
drop policy if exists "attempts_student_read" on public.test_attempts;
create policy "attempts_student_read" on public.test_attempts for select to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "attempts_student_insert" on public.test_attempts;
create policy "attempts_student_insert" on public.test_attempts for insert to authenticated with check (student_id = auth.uid());
drop policy if exists "attempts_admin_all" on public.test_attempts;
create policy "attempts_admin_all" on public.test_attempts for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Announcements are visible to authenticated students only when published.
drop policy if exists "announcements_student_read" on public.announcements;
create policy "announcements_student_read" on public.announcements for select to authenticated using (published = true or public.is_admin());
drop policy if exists "announcements_admin_all" on public.announcements;
create policy "announcements_admin_all" on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Doubt tickets are private to the student who submitted them and institute admins.
drop policy if exists "doubts_student_select" on public.doubt_tickets;
create policy "doubts_student_select" on public.doubt_tickets for select to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "doubts_student_insert" on public.doubt_tickets;
create policy "doubts_student_insert" on public.doubt_tickets for insert to authenticated with check (student_id = auth.uid());
drop policy if exists "doubts_admin_update" on public.doubt_tickets;
create policy "doubts_admin_update" on public.doubt_tickets for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Testimonials require consent, verification AND publication before they are public.
drop policy if exists "testimonials_public_approved" on public.testimonials;
create policy "testimonials_public_approved" on public.testimonials for select using (published = true and consent_confirmed = true and verified = true);
drop policy if exists "testimonials_admin_all" on public.testimonials;
create policy "testimonials_admin_all" on public.testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "settings_admin_all" on public.site_settings;
create policy "settings_admin_all" on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Helpful storage buckets. Keep uploaded learning files private by default.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cci-study-materials', 'cci-study-materials', false, 52428800, array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

-- Admins can manage study files; enrolled users should receive downloads via signed URLs.
drop policy if exists "cci_materials_admin_manage" on storage.objects;
create policy "cci_materials_admin_manage" on storage.objects for all to authenticated
using (bucket_id = 'cci-study-materials' and public.is_admin())
with check (bucket_id = 'cci-study-materials' and public.is_admin());
drop policy if exists "cci_materials_student_read_enrolled" on storage.objects;
create policy "cci_materials_student_read_enrolled" on storage.objects for select to authenticated
using (bucket_id = 'cci-study-materials' and exists (
  select 1 from public.enrollments e
  where e.student_id = auth.uid() and e.course_id::text = split_part(name, '/', 1)
));

-- IMPORTANT: after creating the designated institute administrator account, run once:
-- update public.profiles set role = 'admin' where email = 'YOUR_ADMIN_EMAIL';

-- Seed the six programmes confirmed in the institute brief. These are visible on the public site.
insert into public.courses (slug, title, category, level, subjects, description, mode, published) values
('jee-main-advanced', 'IIT-JEE Main & Advanced', 'Entrance preparation', 'Senior secondary', array['Physics','Chemistry','Mathematics'], 'Focused preparation for IIT-JEE Main and Advanced.', array['online','offline'], true),
('neet-ug', 'NEET UG', 'Entrance preparation', 'Senior secondary', array['Physics','Chemistry','Biology'], 'Focused preparation for NEET UG.', array['online','offline'], true),
('class-9-foundation', 'Class 9 Foundation', 'Foundation', 'Class 9', array['Physics','Chemistry','Mathematics','Biology'], 'Foundation learning for Class 9 students.', array['online','offline'], true),
('class-10-foundation', 'Class 10 Foundation', 'Foundation', 'Class 10', array['Physics','Chemistry','Mathematics','Biology'], 'Foundation learning for Class 10 students.', array['online','offline'], true),
('class-11-science', 'Class 11 Science', 'School academics', 'Class 11', array['Physics','Chemistry','Mathematics','Biology'], 'Science learning for Class 11 students.', array['online','offline'], true),
('class-12-science', 'Class 12 Science', 'School academics', 'Class 12', array['Physics','Chemistry','Mathematics','Biology'], 'Science learning for Class 12 students.', array['online','offline'], true)
on conflict (slug) do update set title = excluded.title, category = excluded.category, level = excluded.level, subjects = excluded.subjects, description = excluded.description, mode = excluded.mode, published = excluded.published, updated_at = now();
