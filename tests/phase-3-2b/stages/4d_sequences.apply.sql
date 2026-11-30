-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.
-- Run only on a disposable/dev database after owner approval.
-- stage 4d_sequences
begin;
revoke all on sequence public."audit_log_id_seq" from anon, authenticated;
revoke all on sequence public."commission_payments_seq_seq" from anon, authenticated;
commit;
