-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 4c_tables_misc
begin;
grant all on table public."notif_hidden" to anon, authenticated;
grant all on table public."notif_seen" to anon, authenticated;
grant all on table public."reserved_usernames" to anon, authenticated;
grant all on table public."reviews_hidden" to anon, authenticated;
commit;
