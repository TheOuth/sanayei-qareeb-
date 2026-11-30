-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 5_default_acl
begin;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
-- REQUIRED: without this global statement new functions still get EXECUTE for PUBLIC (hence anon/authenticated). Verified on the local mirror.
alter default privileges for role postgres revoke execute on functions from public;
commit;
