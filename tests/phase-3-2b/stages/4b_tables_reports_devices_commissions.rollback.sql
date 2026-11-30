-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 4b_tables_reports_devices_commissions
begin;
grant all on table public."issue_reports" to anon, authenticated;
grant all on table public."client_devices" to anon, authenticated;
grant all on table public."commissions" to anon, authenticated;
commit;
