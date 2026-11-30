-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 4b_tables_reports_devices_commissions
begin;
revoke all on table public."issue_reports" from anon, authenticated;
revoke all on table public."client_devices" from anon, authenticated;
revoke all on table public."commissions" from anon, authenticated;
commit;
