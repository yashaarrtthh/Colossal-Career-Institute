-- Secure, resumable online examination upgrade. This migration is additive and
-- keeps existing tests and submitted attempts intact.
create extension if not exists pgcrypto;

alter table public.tests
  add column if not exists ends_at timestamptz,
  add column if not exists attempt_limit integer not null default 1 check (attempt_limit > 0),
  add column if not exists exam_settings jsonb not null default '{"randomize_questions":false,"randomize_options":false,"require_fullscreen":false,"warning_threshold":3,"violation_action":"record","auto_submit":true,"allow_resume":true,"result_visibility":"after_submission","answer_key_visibility":"never"}'::jsonb;

-- These fields were already used by the application UI, but were missing from
-- the bootstrap schema. Add them safely for installations created from it.
alter table public.tests
  add column if not exists test_type text not null default 'objective' check (test_type in ('objective', 'subjective')),
  add column if not exists exam_type text not null default 'jee_main',
  add column if not exists subject text,
  add column if not exists answer_format text,
  add column if not exists marking_scheme jsonb not null default '{}'::jsonb;

alter table public.test_attempts
  add column if not exists attempt_number integer not null default 1,
  add column if not exists evaluation_status text not null default 'evaluated' check (evaluation_status in ('pending', 'evaluated')),
  add column if not exists status text not null default 'submitted' check (status in ('active', 'submitted', 'expired')),
  add column if not exists started_at timestamptz,
  add column if not exists deadline_at timestamptz,
  add column if not exists last_activity_at timestamptz,
  add column if not exists question_order jsonb not null default '[]'::jsonb,
  add column if not exists option_orders jsonb not null default '{}'::jsonb,
  add column if not exists answer_version integer not null default 0,
  add column if not exists automatic_submission boolean not null default false;

alter table public.test_attempts alter column submitted_at drop not null;
alter table public.test_attempts alter column score drop not null;
alter table public.test_attempts drop constraint if exists test_attempts_test_id_student_id_key;
create unique index if not exists test_attempts_test_student_number_key on public.test_attempts(test_id, student_id, attempt_number);
create unique index if not exists test_attempts_one_active_key on public.test_attempts(test_id, student_id) where status = 'active';
create index if not exists test_attempts_live_monitoring_idx on public.test_attempts(test_id, status, last_activity_at desc);
create index if not exists test_attempts_deadline_idx on public.test_attempts(deadline_at) where status = 'active';

create table if not exists public.test_activity_logs (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.test_attempts(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('attempt_started','attempt_resumed','question_visited','answer_saved','answer_changed','marked_for_review','fullscreen_exited','visibility_hidden','focus_lost','returned','network_offline','network_online','attempt_submitted','timer_expired','automatic_submission','violation_action')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists test_activity_logs_attempt_created_idx on public.test_activity_logs(attempt_id, created_at desc);
create index if not exists test_activity_logs_student_created_idx on public.test_activity_logs(student_id, created_at desc);
alter table public.test_activity_logs enable row level security;

drop policy if exists "attempts_student_insert" on public.test_attempts;
drop policy if exists "attempts_student_update" on public.test_attempts;
-- Attempt writes are only made through the authenticated RPCs below. Students
-- retain read access to their own data; administrators retain their existing access.
drop policy if exists "attempt_logs_student_read" on public.test_activity_logs;
create policy "attempt_logs_student_read" on public.test_activity_logs for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists "attempt_logs_admin_all" on public.test_activity_logs;
create policy "attempt_logs_admin_all" on public.test_activity_logs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.exam_complete_attempt(p_attempt_id uuid, p_automatic boolean default false)
returns public.test_attempts
language plpgsql security definer set search_path = public as $$
declare
  a public.test_attempts;
  t public.tests;
  q jsonb;
  supplied jsonb;
  total numeric := 0;
  max_total numeric := 0;
  negative numeric := 0;
begin
  select * into a from public.test_attempts where id = p_attempt_id for update;
  if not found then raise exception 'Attempt not found'; end if;
  if a.status <> 'active' then return a; end if;
  select * into t from public.tests where id = a.test_id;
  negative := greatest(0, coalesce((t.marking_scheme->>'negative_marks')::numeric, 0));
  for q in select value from jsonb_array_elements(t.questions) loop
    max_total := max_total + coalesce((q->>'marks')::numeric, 1);
    supplied := a.answers -> (q->>'id');
    if t.test_type = 'objective' and supplied is not null and jsonb_typeof(supplied) = 'number' then
      if (supplied #>> '{}')::integer = coalesce((q->>'correctOptionIndex')::integer, -1) then
        total := total + coalesce((q->>'marks')::numeric, 1);
      else total := total - negative;
      end if;
    end if;
  end loop;
  update public.test_attempts set
    status = case when p_automatic then 'expired' else 'submitted' end,
    submitted_at = now(), last_activity_at = now(),
    automatic_submission = p_automatic,
    score = case when t.test_type = 'objective' then total else null end,
    max_score = max_total,
    evaluation_status = case when t.test_type = 'objective' then 'evaluated' else 'pending' end
  where id = a.id returning * into a;
  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata)
  values (a.id, a.student_id, case when p_automatic then 'automatic_submission' else 'attempt_submitted' end, '{}'::jsonb);
  return a;
end $$;

create or replace function public.start_or_resume_test_attempt(p_test_id uuid)
returns public.test_attempts
language plpgsql security definer set search_path = public as $$
declare
  t public.tests;
  a public.test_attempts;
  order_json jsonb := '[]'::jsonb;
  options_json jsonb := '{}'::jsonb;
  q jsonb;
  n integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into t from public.tests where id = p_test_id and published = true;
  if not found then raise exception 'Test is unavailable'; end if;
  if t.starts_at is not null and now() < t.starts_at then raise exception 'Test has not started yet'; end if;
  if t.ends_at is not null and now() > t.ends_at then raise exception 'Test is closed'; end if;
  select * into a from public.test_attempts where test_id = p_test_id and student_id = auth.uid() and status = 'active' for update;
  if found then
    if now() >= a.deadline_at then
      perform public.exam_complete_attempt(a.id, true);
      raise exception 'This attempt has expired';
    end if;
    update public.test_attempts set last_activity_at = now() where id = a.id returning * into a;
    insert into public.test_activity_logs(attempt_id, student_id, event_type) values (a.id, auth.uid(), 'attempt_resumed');
    return a;
  end if;
  select count(*) + 1 into n from public.test_attempts where test_id = p_test_id and student_id = auth.uid();
  if n > t.attempt_limit then raise exception 'Attempt limit reached'; end if;
  if coalesce((t.exam_settings->>'randomize_questions')::boolean, false) then
    select coalesce(jsonb_agg(value->>'id'), '[]'::jsonb) into order_json from (select value from jsonb_array_elements(t.questions) order by random()) s;
  else select coalesce(jsonb_agg(value->>'id'), '[]'::jsonb) into order_json from jsonb_array_elements(t.questions); end if;
  if coalesce((t.exam_settings->>'randomize_options')::boolean, false) then
    for q in select value from jsonb_array_elements(t.questions) loop
      if jsonb_typeof(q->'options') = 'array' then
        select jsonb_set(options_json, array[q->>'id'], coalesce(jsonb_agg(idx), '[]'::jsonb), true) into options_json
        from (select to_jsonb(i) idx from generate_series(0, jsonb_array_length(q->'options') - 1) i order by random()) shuffled;
      end if;
    end loop;
  end if;
  insert into public.test_attempts(test_id, student_id, attempt_number, status, started_at, deadline_at, last_activity_at, question_order, option_orders, score, max_score, evaluation_status)
  values (p_test_id, auth.uid(), n, 'active', now(), least(now() + make_interval(mins => t.duration_minutes), coalesce(t.ends_at, 'infinity'::timestamptz)), now(), order_json, options_json, null, 0, case when t.test_type = 'objective' then 'evaluated' else 'pending' end)
  returning * into a;
  insert into public.test_activity_logs(attempt_id, student_id, event_type) values (a.id, auth.uid(), 'attempt_started');
  return a;
end $$;

create or replace function public.save_test_attempt_answers(p_attempt_id uuid, p_answers jsonb, p_version integer)
returns public.test_attempts
language plpgsql security definer set search_path = public as $$
declare a public.test_attempts;
begin
  select * into a from public.test_attempts where id = p_attempt_id and student_id = auth.uid() for update;
  if not found then raise exception 'Attempt not found'; end if;
  if a.status <> 'active' or now() >= a.deadline_at then
    if a.status = 'active' then perform public.exam_complete_attempt(a.id, true); end if;
    raise exception 'Attempt has expired or been submitted';
  end if;
  if p_version <= a.answer_version then return a; end if;
  update public.test_attempts set answers = p_answers, answer_version = p_version, last_activity_at = now() where id = a.id returning * into a;
  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata) values (a.id, auth.uid(), 'answer_saved', jsonb_build_object('version', p_version));
  return a;
end $$;

create or replace function public.submit_test_attempt(p_attempt_id uuid)
returns public.test_attempts
language plpgsql security definer set search_path = public as $$
declare a public.test_attempts;
begin
  select * into a from public.test_attempts where id = p_attempt_id and student_id = auth.uid();
  if not found then raise exception 'Attempt not found'; end if;
  if a.status <> 'active' then return a; end if;
  return public.exam_complete_attempt(a.id, now() >= a.deadline_at);
end $$;

create or replace function public.log_test_activity(p_attempt_id uuid, p_event_type text, p_metadata jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare a public.test_attempts;
begin
  select * into a from public.test_attempts where id = p_attempt_id and student_id = auth.uid();
  if not found then raise exception 'Attempt not found'; end if;
  if a.status = 'active' and now() >= a.deadline_at then perform public.exam_complete_attempt(a.id, true); end if;
  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata) values (a.id, auth.uid(), p_event_type, coalesce(p_metadata, '{}'::jsonb));
end $$;

revoke all on function public.exam_complete_attempt(uuid, boolean) from public;
grant execute on function public.start_or_resume_test_attempt(uuid), public.save_test_attempt_answers(uuid, jsonb, integer), public.submit_test_attempt(uuid), public.log_test_activity(uuid, text, jsonb) to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('cci-test-images', 'cci-test-images', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists "cci_test_images_admin_manage" on storage.objects;
create policy "cci_test_images_admin_manage" on storage.objects for all to authenticated
using (bucket_id = 'cci-test-images' and public.is_admin()) with check (bucket_id = 'cci-test-images' and public.is_admin());
