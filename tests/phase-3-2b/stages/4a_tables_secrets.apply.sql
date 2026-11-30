-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 4a_tables_secrets
begin;
revoke all on table public."pw_reset_codes" from anon, authenticated;
revoke all on table public."account_delete_codes" from anon, authenticated;
revoke all on table public."accounts" from anon, authenticated;
commit;
