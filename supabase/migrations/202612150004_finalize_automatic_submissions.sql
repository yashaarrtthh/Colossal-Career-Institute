-- Correct automatic exam finalization semantics.
-- Apply after 202612150003_exam_audit_hardening.sql.
-- Deadline and disciplinary auto-submissions are final submissions so subjective
-- answers can be evaluated, while the reason remains explicit and auditable.

begin;

alter table public.test_attempts
  add column if not exists automatic_submission_reason text;

-- Repair attempts finalized by the earlier implementation. Timed-out attempts
-- were marked "expired"; disciplinary submissions were marked submitted but
-- incorrectly recorded as manual. The activity log distinguishes the latter.
update public.test_attempts
set status = 'submitted',
    automatic_submission = true,
    automatic_submission_reason = 'deadline'
where status = 'expired'
  and submitted_at is not null;

update public.test_attempts a
set automatic_submission = true,
    automatic_submission_reason = 'violation'
where a.status = 'submitted'
  and exists (
    select 1
    from public.test_activity_logs l
    where l.attempt_id = a.id
      and l.event_type = 'violation_action'
      and l.metadata ->> 'action' = 'submit'
  );

update public.test_attempts
set automatic_submission_reason = 'deadline'
where automatic_submission = true
  and automatic_submission_reason is null;

update public.test_attempts
set automatic_submission_reason = null
where automatic_submission = false
  and automatic_submission_reason is not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'test_attempts_automatic_submission_reason_check'
      and conrelid = 'public.test_attempts'::regclass
  ) then
    alter table public.test_attempts
      add constraint test_attempts_automatic_submission_reason_check
      check (
        (automatic_submission = true and automatic_submission_reason is not null and automatic_submission_reason in ('deadline', 'violation'))
        or
        (automatic_submission = false and automatic_submission_reason is null)
      );
  end if;
end
$$;

-- The reason-aware finalizer is intentionally not executable by API roles.
-- It is called by other SECURITY DEFINER RPCs only.
create or replace function public.exam_complete_attempt_with_reason(
  p_attempt_id uuid,
  p_automatic boolean,
  p_automatic_reason text
)
returns public.test_attempts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  a public.test_attempts;
  t public.tests;
  q jsonb;
  supplied jsonb;
  total numeric := 0;
  max_total numeric := 0;
  negative numeric := 0;
begin
  if p_automatic and (p_automatic_reason is null or p_automatic_reason not in ('deadline', 'violation')) then
    raise exception 'Invalid automatic submission reason';
  end if;

  if not p_automatic and p_automatic_reason is not null then
    raise exception 'Manual submissions cannot have an automatic submission reason';
  end if;

  select *
  into a
  from public.test_attempts
  where id = p_attempt_id
  for update;

  if not found then
    raise exception 'Attempt not found';
  end if;

  if a.status <> 'active' then
    return a;
  end if;

  select *
  into t
  from public.tests
  where id = a.test_id;

  if not found then
    raise exception 'Test not found';
  end if;

  negative := greatest(0, coalesce((t.marking_scheme ->> 'negative_marks')::numeric, 0));

  for q in
    select value
    from jsonb_array_elements(t.questions)
  loop
    max_total := max_total + coalesce((q ->> 'marks')::numeric, 1);
    supplied := a.answers -> (q ->> 'id');

    if t.test_type = 'objective'
      and supplied is not null
      and jsonb_typeof(supplied) = 'number'
    then
      if (supplied #>> '{}')::integer = coalesce((q ->> 'correctOptionIndex')::integer, -1) then
        total := total + coalesce((q ->> 'marks')::numeric, 1);
      else
        total := total - negative;
      end if;
    end if;
  end loop;

  -- All finalizations use status=submitted. The flag and reason distinguish
  -- manual submissions, deadline expiry, and disciplinary auto-submissions.
  update public.test_attempts
  set status = 'submitted',
      submitted_at = coalesce(submitted_at, now()),
      last_activity_at = now(),
      automatic_submission = p_automatic,
      automatic_submission_reason = case when p_automatic then p_automatic_reason else null end,
      score = case when t.test_type = 'objective' then total else null end,
      max_score = max_total,
      evaluation_status = case when t.test_type = 'objective' then 'evaluated' else 'pending' end
  where id = a.id
  returning * into a;

  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata)
  values (
    a.id,
    a.student_id,
    case when p_automatic then 'automatic_submission' else 'attempt_submitted' end,
    case when p_automatic
      then jsonb_build_object('reason', p_automatic_reason)
      else '{}'::jsonb
    end
  );

  return a;
end
$$;

-- Preserve the existing two-argument function signature for all current callers.
-- Existing automatic finalization callers are deadline-driven.
create or replace function public.exam_complete_attempt(
  p_attempt_id uuid,
  p_automatic boolean default false
)
returns public.test_attempts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  return public.exam_complete_attempt_with_reason(
    p_attempt_id,
    p_automatic,
    case when p_automatic then 'deadline' else null end
  );
end
$$;

-- A violation-triggered finalization is explicitly tagged as "violation".
create or replace function public.record_test_activity(
  p_attempt_id uuid,
  p_event_type text,
  p_metadata jsonb default '{}'::jsonb
)
returns public.test_attempts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  a public.test_attempts;
  t public.tests;
  threshold integer;
  action text;
  is_violation boolean;
begin
  select *
  into a
  from public.test_attempts
  where id = p_attempt_id
    and student_id = auth.uid()
  for update;

  if not found then
    raise exception 'Attempt not found';
  end if;

  if a.status = 'active' and now() >= a.deadline_at then
    return public.exam_complete_attempt(a.id, true);
  end if;

  if a.status <> 'active' then
    return a;
  end if;

  is_violation := p_event_type in ('fullscreen_exited', 'visibility_hidden', 'focus_lost');

  if is_violation then
    update public.test_attempts
    set violation_count = violation_count + 1,
        last_interruption_at = now(),
        last_activity_at = now()
    where id = a.id
    returning * into a;
  else
    update public.test_attempts
    set last_activity_at = now()
    where id = a.id
    returning * into a;
  end if;

  insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata)
  values (a.id, auth.uid(), p_event_type, coalesce(p_metadata, '{}'::jsonb));

  select *
  into t
  from public.tests
  where id = a.test_id;

  threshold := greatest(1, coalesce((t.exam_settings ->> 'warning_threshold')::integer, 3));
  action := coalesce(t.exam_settings ->> 'violation_action', 'record');

  if is_violation and a.violation_count >= threshold and action = 'submit' then
    insert into public.test_activity_logs(attempt_id, student_id, event_type, metadata)
    values (
      a.id,
      auth.uid(),
      'violation_action',
      jsonb_build_object('action', 'submit', 'count', a.violation_count)
    );

    return public.exam_complete_attempt_with_reason(a.id, true, 'violation');
  end if;

  return a;
end
$$;

revoke all on function public.exam_complete_attempt_with_reason(uuid, boolean, text)
  from public, anon, authenticated;
revoke all on function public.exam_complete_attempt(uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.record_test_activity(uuid, text, jsonb)
  from public, anon;
grant execute on function public.record_test_activity(uuid, text, jsonb)
  to authenticated;

commit;
