-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 2_pure_helpers
begin;
revoke execute on function public."check_full_name"(t text) from public, anon, authenticated;
revoke execute on function public."client_ip"() from public, anon, authenticated;
revoke execute on function public."name_match"(a text, b text) from public, anon, authenticated;
revoke execute on function public."norm_ar"(t text) from public, anon, authenticated;
revoke execute on function public."profile_missing"(p providers) from public, anon, authenticated;
revoke execute on function public."provider_is_new"(p providers) from public, anon, authenticated;
revoke execute on function public."req_state"(r requests) from public, anon, authenticated;
revoke execute on function public."tier_name_ar"(t text) from public, anon, authenticated;
revoke execute on function public."tier_rank"(t text) from public, anon, authenticated;
commit;
