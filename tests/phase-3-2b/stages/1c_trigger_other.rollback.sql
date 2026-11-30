-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 1c_trigger_other
begin;
grant execute on function public."trg_audit_providers"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_ban_check"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_check_price"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_gray_pending"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_commission"() to PUBLIC, anon, authenticated;
commit;
