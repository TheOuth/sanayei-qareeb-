-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 4a_tables_secrets
begin;
grant all on table public."pw_reset_codes" to anon, authenticated;
grant all on table public."account_delete_codes" to anon, authenticated;
grant all on table public."accounts" to anon, authenticated;
commit;
