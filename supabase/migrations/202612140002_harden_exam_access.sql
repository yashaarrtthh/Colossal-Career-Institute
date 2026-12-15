-- Hardening for secure attempts. Apply after 202612140001_secure_exam_attempts.sql.
alter table public.test_attempts
  add column if not exists violation_count integer not null default 0 check (violation_count >= 0),
  add column if not exists last_interruption_at timestamptz;

create index if not exists test_attempts_monitoring_status_idx on public.test_attempts(test_id, status, violation_count desc, last_activity_at desc);

create or replace function public.assert_test_access(p_test_id uuid)
returns public.tests
language plpgsql security definer set search_path = public as $$
declare t public.tests;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into t from public.tests where id = p_test_id and published = true;
  if not found then raise exception 'Test is unavailable'; end if;
  if not public.is_admin() and t.course_id is not null and not exists (
    select 1 from public.enrollments e where e.student_id = auth.uid() and e.course_id = t.course_id and e.status = 'active'
  ) then raise exception 'You are not enrolled for this test'; end if;
  if t.starts_at is not null and now() < t.starts_at then raise exception 'Test has not started yet'; end if;
  if t.ends_at is not null and now() > t.ends_at then raise exception 'Test is closed'; end if;
  return t;
end $$;

create or replace function public.validate_test_answers(p_attempt_id uuid, p_answers jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare t public.tests; answer_key text; question jsonb; answer jsonb; option_count integer;
begin
  if jsonb_typeof(p_answers) <> 'object' then raise exception 'Answers must be an object'; end if;
  select tests.* into t from public.test_attempts join public.tests on tests.id = test_attempts.test_id where test_attempts.id = p_attempt_id;
  if not found then raise exception 'Test not found'; end if;
  for answer_key in select jsonb_object_keys(p_answers) loop
    select value into question from jsonb_array_elements(t.questions) where value->>'id' = answer_key limit 1;
    if question is null then raise exception 'Unknown question'; end if;
    answer := p_answers -> answer_key;
    if t.test_type = 'objective' then
      option_count := coalesce(jsonb_array_length(question->'options'), 0);
      if jsonb_typeof(answer) <> 'number' or (answer #>> '{}') !~ '^[0-9]+$' or (answer #>> '{}')::integer < 0 or (answer #>> '{}')::integer >= option_count then
        raise exception 'Invalid objective answer';
      end if;
    elsif jsonb_typeof(answer) <> 'string' then
      raise exception 'Invalid subjective answer';
    end if;
  end loop;
end $$;

create or replace function public.start_or_resume_test_attempt(p_test_id uuid)
returns public.test_attempts
language plpgsql security definer set search_path = public as $$
declare t public.tests; a public.test_attempts; order_json jsonb := '[]'::jsonb; options_json jsonb := '{}'::jsonb; q jsonb; n integer;
begin
  t := public.assert_test_access(p_test_id);
  select * into a from public.test_attempts where test_id = p_test_id and student_id = auth.uid() and status = 'active' for update;
  if found then
    if now() >= a.deadline_at then perform public.exam_complete_attempt(a.id, true); raise exception 'This attempt has expired'; end if;
    if coalesce((t.exam_settings->>'allow_resume')::boolean, true) = false then raise exception 'Resuming this test is disabled'; end if;
    update public.test_attempts set last_activity_at = now() where id = a.id returning * into a;
    insert into public.test_activity_logs(attempt_id, student_id, event_type) values (a.id, auth.uid(), 'attempt_resumed'); return a;
  end if;
  select count(*) + 1 into n from public.test_attempts where test_id = p_test_id and student_id = auth.uid();
  if n > t.attempt_limit then raise exception 'Attempt limit reached'; end if;
  if coalesce((t.exam_settings->>'randomize_questions')::boolean, false) then select coalesce(jsonb_agg(value->>'id'), '[]'::jsonb) into order_json from (select value from jsonb_array_elements(t.questions) order by random()) s;
  else select coalesce(jsonb_agg(value->>'id'), '[]'::jsonb) into order_json from jsonb_array_elements(t.questions); end if;
  if coalesce((t.exam_settings->>'randomize_options')::boolean, false) then for q in select value from jsonb_array_elements(t.questions) loop if jsonb_typeof(q->'options') = 'array' then select jsonb_set(options_json, array[q->>'id'], coalesce(jsonb_agg(idx), '[]'::jsonb), true) into options_json from (select to_jsonb(i) idx from generate_series(0, jsonb_array_length(q->'options') - 1) i order by random()) shuffled; end if; end loop; end if;
  insert into public.test_attempts(test_id, student_id, attempt_number, status, started_at, deadline_at, last_activity_at, question_order, option_orders, score, max_score, evaluation_status)
  values (p_test_id, auth.uid(), n, 'active', now(), least(now() + make_interval(mins => t.duration_minutes), coalesce(t.ends_at, 'infinity'::timestamptz)), now(), order_json, options_json, null, 0, case when t.test_type = 'objective' then 'evaluated' else 'pending' end) returning * into a;
  insert into public.test_activity_logs(attempt_id, student_id, event_type) values (a.id, auth.uid(), 'attempt_started'); return a;
end $$;

create or replace function public.save_test_attempt_answers(p_attempt_id uuid, p_answers jsonb, p_version integer)
returns public.test_attempts
language plpgsql security definer set search_path = public as $$
declare a public.test_attempts;
begin
  select * into a from public.test_attempts where id = p_attempt_id and student_id = auth.uid() for update;
  if not found then raise exception 'Attempt not found'; end if;
  if a.status <> 'active' or now() >= a.deadline_at then if a.status = 'active' then perform public.exam_complete_attempt(a.id, true); end if; raise exception 'Attempt has expired or been submitted'; end if;
  if p_version <= a.answer_version then return a; end if;
  perform public.validate_test_answers(a.id, p_answers);
  update public.test_attempts set answers = p_answers, answer_version = p_version, last_activity_at = now() where id = a.id returning * into a;
  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata) values (a.id, auth.uid(), 'answer_saved', jsonb_build_object('version', p_version)); return a;
end $$;

create or replace function public.record_test_activity(p_attempt_id uuid, p_event_type text, p_metadata jsonb default '{}'::jsonb)
returns public.test_attempts language plpgsql security definer set search_path = public as $$
declare a public.test_attempts; t public.tests; threshold integer; action text; is_violation boolean;
begin
  select * into a from public.test_attempts where id = p_attempt_id and student_id = auth.uid() for update;
  if not found then raise exception 'Attempt not found'; end if;
  if a.status = 'active' and now() >= a.deadline_at then return public.exam_complete_attempt(a.id, true); end if;
  if a.status <> 'active' then return a; end if;
  is_violation := p_event_type in ('fullscreen_exited', 'visibility_hidden', 'focus_lost');
  if is_violation then update public.test_attempts set violation_count = violation_count + 1, last_interruption_at = now(), last_activity_at = now() where id = a.id returning * into a; else update public.test_attempts set last_activity_at = now() where id = a.id returning * into a; end if;
  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata) values (a.id, auth.uid(), p_event_type, coalesce(p_metadata, '{}'::jsonb));
  select * into t from public.tests where id = a.test_id;
  threshold := greatest(1, coalesce((t.exam_settings->>'warning_threshold')::integer, 3)); action := coalesce(t.exam_settings->>'violation_action', 'record');
  if is_violation and a.violation_count >= threshold and action = 'submit' then
    insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata) values (a.id, auth.uid(), 'violation_action', jsonb_build_object('action','submit','count',a.violation_count));
    return public.exam_complete_attempt(a.id, false);
  end if;
  return a;
end $$;

create or replace function public.expire_overdue_test_attempts()
returns integer language plpgsql security definer set search_path = public as $$
declare a public.test_attempts; total integer := 0;
begin
  for a in select * from public.test_attempts where status = 'active' and deadline_at <= now() for update skip locked loop perform public.exam_complete_attempt(a.id, true); total := total + 1; end loop;
  return total;
end $$;

revoke all on function public.assert_test_access(uuid), public.validate_test_answers(uuid, jsonb), public.exam_complete_attempt(uuid, boolean), public.expire_overdue_test_attempts() from public, anon, authenticated;
revoke all on function public.start_or_resume_test_attempt(uuid), public.save_test_attempt_answers(uuid, jsonb, integer), public.submit_test_attempt(uuid), public.log_test_activity(uuid, text, jsonb) from public, authenticated;
grant execute on function public.start_or_resume_test_attempt(uuid), public.save_test_attempt_answers(uuid, jsonb, integer), public.submit_test_attempt(uuid), public.record_test_activity(uuid, text, jsonb) to authenticated;

-- Supabase supports pg_cron. If it is not enabled for a self-hosted project,
-- the application still enforces deadlines on every request, but an external
-- scheduler must invoke expire_overdue_test_attempts() once per minute.
do $$ begin
  create extension if not exists pg_cron;
exception when undefined_file then
  raise notice 'pg_cron is unavailable; configure an external scheduler for expire_overdue_test_attempts()';
end $$;
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    execute 'select cron.unschedule(jobid) from cron.job where jobname = ''cci-expire-overdue-attempts''';
    execute 'select cron.schedule(''cci-expire-overdue-attempts'', ''* * * * *'', ''select public.expire_overdue_test_attempts()'')';
  end if;
end $$;
