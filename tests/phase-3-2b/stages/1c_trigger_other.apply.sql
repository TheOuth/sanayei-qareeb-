-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 1c_trigger_other
begin;
revoke execute on function public."trg_audit_providers"() from public, anon, authenticated;
revoke execute on function public."trg_ban_check"() from public, anon, authenticated;
revoke execute on function public."trg_check_price"() from public, anon, authenticated;
revoke execute on function public."trg_gray_pending"() from public, anon, authenticated;
revoke execute on function public."trg_commission"() from public, anon, authenticated;
commit;
