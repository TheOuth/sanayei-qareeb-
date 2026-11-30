# Trigger function audit (Phase 3.2-A, read-only)

Scope: 18 functions bound to 19 triggers (catalog `pg_trigger`, snapshot `05_triggers/triggers.txt`). No change was made.

## Verified facts
- A trigger function cannot be called as an RPC. **VERIFIED by a read-only test:** `select public.trg_rate_requests()` fails with `0A000: trigger functions can only be called as triggers` at compilation, before any body statement runs. The test was run only on a function with no side effects reachable (the error occurs at compile time). So EXECUTE granted to anon/PUBLIC on these functions is not an RPC attack path; it is unnecessary privilege.
- 11 of the 18 are EXECUTE-granted to anon/authenticated (and 11 with explicit PUBLIC); 7 are already restricted to postgres/service_role (`trg_notif_*` (4), `trg_provider_sync_account`, `providers_email_reset`, `providers_set_username`) and the triggers work in production → empirical (not conclusive: triggers fire under SECURITY DEFINER RPCs as owner) evidence that fire-time EXECUTE is not needed by the client roles.
- No function in `public` is used by a column default, CHECK/other constraint, index expression, RLS policy or view (catalog `pg_depend` query: only triggers depend on functions). So revoking EXECUTE from client roles on trigger functions cannot break defaults/constraints.
- All dependent triggers are on tables written by SECURITY DEFINER RPCs owned by `postgres` (all 171 functions are owned by `postgres`).

## Static / inferred (needs testing)
- PostgreSQL checks EXECUTE on a trigger function when the trigger is created (`CREATE TRIGGER`), not each time it fires (from PostgreSQL behavior/docs; **not verified here** because testing requires a modifying action or a branch database). Therefore revoking client-role EXECUTE is expected to be safe, but it is classified NEEDS TESTING.
- Trigger functions that are SECURITY DEFINER read `push_cfg` (secret) and call `net.http_post` to the `send-push` Edge Function; their bodies are definer-owned and unaffected by caller role.

## Triggers and functions
| Table | Trigger | Timing/event | Function | Security | anon/auth EXECUTE | PUBLIC | Side effects (static) | Safest configuration | Class |
|---|---|---|---|---|---|---|---|---|---|
| notifications | push_on_notification | AFTER INSERT | `trg_push_notification` | DEFINER | anon+auth | Y | net.http (calls send-push edge fn) | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| providers | audit_providers_d | AFTER DELETE | `trg_audit_providers` | DEFINER | anon+auth | Y | writes | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| providers | audit_providers_u | AFTER UPDATE | `trg_audit_providers` | DEFINER | anon+auth | Y | writes | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| providers | ban_check_biu | BEFORE INSERT OR UPDATE OF name, birth_date, email, phone | `trg_ban_check` | DEFINER | anon+auth | Y | calls name_match,norm_ar | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| providers | notif_provider_au | AFTER UPDATE OF status, verified | `trg_notif_provider` | DEFINER | none (service_role only) | N | calls notif_add | none (already restricted) | — |
| providers | providers_check_price | BEFORE INSERT OR UPDATE OF price, price_max | `trg_check_price` | DEFINER | anon+auth | Y | - | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| providers | providers_email_bu | BEFORE UPDATE OF email | `providers_email_reset` | INVOKER | none (service_role only) | N | writes | none (already restricted) | — |
| providers | providers_gray_pending | BEFORE INSERT OR UPDATE | `trg_gray_pending` | INVOKER | anon+auth | Y | calls profile_pct | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| providers | providers_sync_account | AFTER INSERT OR UPDATE OF phone, name, email, email_verified, password_hash, account_id | `trg_provider_sync_account` | DEFINER | none (service_role only) | N | writes | none (already restricted) | — |
| providers | providers_username_bi | BEFORE INSERT | `providers_set_username` | INVOKER | none (service_role only) | N | calls gen_username | none (already restricted) | — |
| providers | rate_providers | BEFORE INSERT | `trg_rate_providers` | DEFINER | anon+auth | Y | calls client_ip,rate_hit | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| reports | rate_reports | BEFORE INSERT | `trg_rate_reports` | DEFINER | anon+auth | Y | calls rate_hit | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| requests | commission_au | AFTER UPDATE OF status, prov_confirm | `trg_commission` | DEFINER | anon+auth | Y | writes; calls notif_add | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| requests | notif_done_au | AFTER UPDATE OF status, prov_confirm | `trg_notif_done` | DEFINER | none (service_role only) | N | calls job_count,notif_add,tier_name_ar | none (already restricted) | — |
| requests | notif_request_ai | AFTER INSERT | `trg_notif_request` | DEFINER | none (service_role only) | N | calls notif_add | none (already restricted) | — |
| requests | push_client_accept | AFTER UPDATE OF accept_status | `trg_push_client_accept` | DEFINER | anon+auth | Y | net.http (calls send-push edge fn) | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| requests | push_client_prov_done | AFTER UPDATE OF prov_confirm | `trg_push_client_prov_done` | DEFINER | anon+auth | Y | net.http (calls send-push edge fn) | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| requests | rate_requests | BEFORE INSERT | `trg_rate_requests` | DEFINER | anon+auth | Y | calls rate_hit | REVOKE EXECUTE from PUBLIC,anon,authenticated | NEEDS TESTING |
| reviews | notif_review_ai | AFTER INSERT | `trg_notif_review` | DEFINER | none (service_role only) | N | calls notif_add | none (already restricted) | — |

## Proposed safest configuration (not applied)
For each trigger function with anon/PUBLIC EXECUTE: `REVOKE EXECUTE ON FUNCTION public.<fn>(<args>) FROM PUBLIC, anon, authenticated;` keep owner `postgres` and `service_role`. Do it one function (or one small group) per migration, after the test below, never blanket-by-schema.

## Required test before any revoke (NEEDS TESTING)
On a Supabase development branch (or a restored copy), not production: (1) record baseline: insert a request via `create_request`, accept/complete via provider RPCs, add review, report a provider, register a provider; (2) apply the revoke for the trigger functions; (3) repeat the same flows through the REST API with the anon key; (4) confirm rows, notifications and push calls are identical; (5) confirm `has_function_privilege('anon', fn, 'execute')` is false. Rollback: `GRANT EXECUTE ON FUNCTION ... TO anon, authenticated;` (restores the exact prior ACL; the prior ACL is archived in `04_functions/*.sql` headers).

## Unverified
- Fire-time EXECUTE behavior (see above).
- Whether any non-public schema trigger uses these functions (only `public` was inspected).
