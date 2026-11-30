-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 4c_tables_misc
begin;
revoke all on table public."notif_hidden" from anon, authenticated;
revoke all on table public."notif_seen" from anon, authenticated;
revoke all on table public."reserved_usernames" from anon, authenticated;
revoke all on table public."reviews_hidden" from anon, authenticated;
commit;
