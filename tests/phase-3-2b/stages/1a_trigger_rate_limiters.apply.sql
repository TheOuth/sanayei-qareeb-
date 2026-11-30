-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 1a_trigger_rate_limiters
begin;
revoke execute on function public."trg_rate_providers"() from public, anon, authenticated;
revoke execute on function public."trg_rate_reports"() from public, anon, authenticated;
revoke execute on function public."trg_rate_requests"() from public, anon, authenticated;
commit;
