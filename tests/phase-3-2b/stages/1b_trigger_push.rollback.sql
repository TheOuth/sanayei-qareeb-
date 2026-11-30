-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 1b_trigger_push
begin;
grant execute on function public."trg_push_notification"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_push_client_accept"() to PUBLIC, anon, authenticated;
grant execute on function public."trg_push_client_prov_done"() to PUBLIC, anon, authenticated;
commit;
