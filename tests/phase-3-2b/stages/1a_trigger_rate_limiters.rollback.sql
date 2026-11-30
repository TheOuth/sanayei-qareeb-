-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 1a_trigger_rate_limiters
begin;
grant execute on function public."trg_rate_providers"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_rate_reports"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_rate_requests"() to PUBLIC, anon, authenticated;
commit;
