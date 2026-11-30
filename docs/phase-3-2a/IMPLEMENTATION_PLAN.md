# Staged privilege-hardening plan (Phase 3.2-A — PLAN ONLY, nothing applied)

Scope of the later phase (3.2-B, needs explicit approval): privilege changes only. Admin-code hardening (3.3), token storage, and CI permissions are separate phases and are NOT mixed into these migrations.
No blanket revokes. Each stage = one or a few reviewed migrations, each with its own rollback, tests before/after, and a stop point.
Production today has no real users (owner statement), which lowers the impact of a failed stage but does not remove the need for the checks below.

## Stage 0 — Preconditions (read-only / non-production)
1. Create a Supabase development branch (or restore a copy) of project `pwqtvixjkpvyajqmfqpa`. Not production. (Creating a branch may incur cost: owner decision.)
2. Pull API and Postgres logs for the widest available window (`query_logs`, read-only) and search for `/rest/v1/<table>` (non-`rpc`) requests to the 10 tables + 2 sequences, and for calls to the 11 trigger functions, 9 helpers, `issue_mail_ack`, `issue_mail_status` by anon/authenticated. Any hit stops the related stage.
3. Record a baseline: ACL+definition hash of all functions (currently `decabfab031dd20f9ca6d41e80b2cb58`, re-verified equal to the 3.1-B snapshot on 2026-11-30), `relacl` for all relations, `pg_default_acl`.
4. Write the regression script (below) and run it on the dev branch BEFORE any change to get the baseline results.

### Regression script (run before and after every stage, on the dev branch, through the REST API with the anon key — the same path the clients use)
- Client: `nearby_providers`, `featured_providers`, `get_provider`, `list_services`, `app_config`, `legal_texts`, `create_request`, `my_requests`, `cancel_request`, `add_review`, `register_client_device`, `report_provider`, `submit_issue` (account + provider reporter).
- Provider: `register_provider`, `provider_login`, `provider_self`, `update_profile`, `set_available`, `set_hours`, `provider_requests`, `provider_respond_request`, `provider_confirm_request` (both-sides completion → commission row + notifications), `provider_notifications`, `notif_mark_read`, `delete_notifications`, `provider_commissions`, `register_device`.
- Account/portal: `account_register`, `account_login`, `account_self`, `account_become_provider`, `account_delete` (with email code), password reset (`send-reset-code` → `reset_password_with_code`), `send-email-code` verify flow.
- Admin page: open every tab (overview, providers, requests, payments/ledger, reviews hide/restore, badges, bans/appeals, services/featured, settings, issues incl. status email, accounts, Sabil overview, reserved usernames, stalled/inactive reminders).
- Triggers: confirm after each flow that the expected rows exist: `notifications`, `commissions`, `audit_log`, rate-limit rows, and that `net.http_post` calls to `send-push` are queued (`net._http_response`).
- Edge Functions: invoke each of the 6 once with valid input.
- Cron: run `select public.sweep_stalled_requests()` as postgres on the dev branch.
- Catalog: `has_function_privilege` / `has_table_privilege` matrix for anon, authenticated, PUBLIC, service_role on every object touched.
Pass criterion: identical results and side effects to baseline; only the intended privilege differences in the catalog matrix.

## Stage 1 — Trigger functions (11) — lowest risk, no client path
Objects (all `public`, no arguments): `trg_push_notification`, `trg_audit_providers`, `trg_ban_check`, `trg_check_price`, `trg_gray_pending`, `trg_rate_providers`, `trg_rate_reports`, `trg_rate_requests`, `trg_commission`, `trg_push_client_accept`, `trg_push_client_prov_done`.
Migration 1a (rate limiters, 3) / 1b (push, 3) / 1c (rest, 5):
```sql
REVOKE EXECUTE ON FUNCTION public.<fn>() FROM PUBLIC, anon, authenticated;
```
Rollback: `GRANT EXECUTE ON FUNCTION public.<fn>() TO PUBLIC, anon, authenticated;` (restores the exact prior ACL; prior ACL is in each `04_functions/<fn>.sql` header).
Tests: regression script; plus `select has_function_privilege('anon','public.<fn>()','execute')` = false; confirm the trigger still fires (insert via RPC) because PostgreSQL checks EXECUTE at CREATE TRIGGER, not at fire time (to be proven on the dev branch — this is the main NEEDS TESTING item; production already has 7 trigger functions without client EXECUTE that work).
Class: NEEDS TESTING.

## Stage 2 — Pure INVOKER helpers (9)
Objects: `check_full_name(text)`, `client_ip()`, `name_match(text,text)`, `norm_ar(text)`, `profile_missing(providers)`, `provider_is_new(providers)`, `req_state(requests)`, `tier_name_ar(text)`, `tier_rank(text)`.
```sql
REVOKE EXECUTE ON FUNCTION public.<fn>(<args>) FROM PUBLIC, anon, authenticated;
```
Callers are SECURITY DEFINER functions owned by `postgres` (they run the helper as owner), found statically. Rollback: matching `GRANT ... TO PUBLIC, anon, authenticated`.
Tests: regression script with focus on `account_register`, `register_provider`, `update_profile`, `my_requests`, `provider_requests`, `get_provider`, `provider_self`, ban checks (`trg_ban_check`), `admin_set_badge`.
Class: NEEDS TESTING. Caveat: if any helper is called inside an INVOKER function executed by a client role, that flow would break; the regression script covers it, and the static search found none.

## Stage 3 — Edge-only RPCs (2)
`issue_mail_ack(uuid,uuid,text,uuid,text)`, `issue_mail_status(text,uuid)`: revoke from PUBLIC, anon, authenticated; service_role keeps EXECUTE (Edge Functions use the service role).
Tests: `send-issue-mail` in ack and status modes through the app and the admin page. Rollback: GRANT back. Class: NEEDS TESTING (old cached admin/site builds could call them directly: check logs in Stage 0).

## Stage 4 — Tables and sequences (10 + 2)
Order by sensitivity, one migration per group, each followed by the regression script:
- 4a secrets: `pw_reset_codes`, `account_delete_codes`, `accounts`.
- 4b: `issue_reports`, `client_devices`, `commissions`.
- 4c: `notif_hidden`, `notif_seen`, `reserved_usernames`, `reviews_hidden`.
- 4d sequences: `audit_log_id_seq`, `commission_payments_seq_seq`.
```sql
REVOKE ALL ON TABLE public.<t> FROM anon, authenticated;      -- 4a–4c
REVOKE ALL ON SEQUENCE public.<s> FROM anon, authenticated;   -- 4d
```
Rollback: `GRANT ALL ON TABLE public.<t> TO anon, authenticated;` / `GRANT ALL ON SEQUENCE ... TO anon, authenticated;` (exact prior ACL `arwdDxtm` / `rwU`).
Tests: regression script (all RPCs touch these tables as the definer owner); direct REST check with the anon key: `GET /rest/v1/<t>` returns 401/403 `permission denied` instead of `[]` (behavior change is expected and desirable); Edge `upload-photo`/`send-*` still work.
Class: NEEDS TESTING.

## Stage 5 — Default ACL (future objects only)
```sql
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES    FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
```
Do after Stages 1–4. Rollback: the three `GRANT ALL ... TO anon, authenticated` default-privilege statements.
Process rule afterwards: every migration that adds a client-callable RPC must contain an explicit `GRANT EXECUTE ... TO anon, authenticated`; an admin RPC needs a conscious decision.
Tests: create a throwaway table/function on the dev branch, confirm ACLs, confirm a migration with explicit GRANT works. Class: NEEDS TESTING.

## Explicitly NOT in 3.2-B (DO NOT CHANGE YET)
- The 62 anon-executable `admin_*` functions and `assert_admin` (needs the admin-access redesign: Phase 3.3).
- The 49 client-facing functions (28 token, 11 anon/credential, 10 public-read) — required by clients. Note: the 67 functions with explicit PUBLIC EXECUTE should only be revisited together with an explicit GRANT to anon/authenticated first, otherwise clients lose access.
- Any change to RLS, tokens, admin code, app code, Edge deployment, or CI.
- Schemas other than `public`.

## Recovery strategy if something breaks
1. Run the pre-written rollback migration for the failing stage (one statement per object, restores the archived ACL byte-for-byte); no data is touched by any stage.
2. If production is unreachable by the usual path, the owner can run the rollback from the Supabase SQL editor (runs as `postgres`, unaffected by these privileges).
3. Re-run the catalog hash check against the baseline to prove the ACL state is restored.
4. Keep stages separate so a failure never spans more than one stage; do not proceed to the next stage until the previous one has passed the regression script on dev and a smoke test on production.

## Validation of each migration
Before: baseline ACL hash + regression results saved. After: (a) catalog diff shows only the objects/roles named in that migration; (b) regression script identical to baseline; (c) log check for new `permission denied` errors for 24 h. Sign-off by the owner and the reviewer before the next stage.
