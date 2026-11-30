-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 3_edge_only_rpcs
begin;
grant execute on function public."issue_mail_ack"(p_issue uuid, p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text) to PUBLIC, anon, authenticated;
grant execute on function public."issue_mail_status"(p_code text, p_id uuid) to PUBLIC, anon, authenticated;
commit;
