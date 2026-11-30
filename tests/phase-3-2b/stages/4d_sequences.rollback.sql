-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- rollback of stage 4d_sequences
begin;
grant all on sequence public."audit_log_id_seq" to anon, authenticated;
grant all on sequence public."commission_payments_seq_seq" to anon, authenticated;
commit;
