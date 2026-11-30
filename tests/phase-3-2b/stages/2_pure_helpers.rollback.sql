-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 2_pure_helpers
begin;
grant execute on function public."check_full_name"(t text) to PUBLIC, anon, authenticated;
grant execute on function public."client_ip"() to PUBLIC, anon, authenticated;
grant execute on function public."name_match"(a text, b text) to PUBLIC, anon, authenticated;
grant execute on function public."norm_ar"(t text) to PUBLIC, anon, authenticated;
grant execute on function public."profile_missing"(p providers) to PUBLIC, anon, authenticated;
grant execute on function public."provider_is_new"(p providers) to PUBLIC, anon, authenticated;
grant execute on function public."req_state"(r requests) to PUBLIC, anon, authenticated;
grant execute on function public."tier_name_ar"(t text) to PUBLIC, anon, authenticated;
grant execute on function public."tier_rank"(t text) to PUBLIC, anon, authenticated;
commit;
