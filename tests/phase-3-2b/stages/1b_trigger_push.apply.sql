-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 1b_trigger_push
begin;
revoke execute on function public."trg_push_notification"() from public, anon, authenticated;
revoke execute on function public."trg_push_client_accept"() from public, anon, authenticated;
revoke execute on function public."trg_push_client_prov_done"() from public, anon, authenticated;
commit;
