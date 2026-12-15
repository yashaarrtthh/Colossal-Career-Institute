-- Apply after 202612140002_harden_exam_access.sql.
-- Keep pg_temp explicitly last for every security-definer function used by the platform.
alter function public.handle_new_user() set search_path = public, pg_temp;
alter function public.is_admin() set search_path = public, pg_temp;
alter function public.exam_complete_attempt(uuid, boolean) set search_path = public, pg_temp;
alter function public.start_or_resume_test_attempt(uuid) set search_path = public, pg_temp;
alter function public.save_test_attempt_answers(uuid, jsonb, integer) set search_path = public, pg_temp;
alter function public.submit_test_attempt(uuid) set search_path = public, pg_temp;
alter function public.log_test_activity(uuid, text, jsonb) set search_path = public, pg_temp;
alter function public.assert_test_access(uuid) set search_path = public, pg_temp;
alter function public.validate_test_answers(uuid, jsonb) set search_path = public, pg_temp;
alter function public.record_test_activity(uuid, text, jsonb) set search_path = public, pg_temp;
alter function public.expire_overdue_test_attempts() set search_path = public, pg_temp;

-- PostgreSQL grants EXECUTE to PUBLIC by default for newly-created functions.
revoke all on function public.record_test_activity(uuid, text, jsonb) from public, anon;
grant execute on function public.record_test_activity(uuid, text, jsonb) to authenticated;
