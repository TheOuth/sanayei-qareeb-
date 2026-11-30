-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 5_default_acl
begin;
alter default privileges for role postgres in schema public grant select,insert,update,delete,truncate,references,trigger on tables to anon, authenticated;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated;
alter default privileges for role postgres in schema public grant execute on functions to anon, authenticated;
alter default privileges for role postgres grant execute on functions to public;
commit;
