# Admin function audit (Phase 3.2-A, read-only)

Scope: all 63 `admin_*` functions plus the non-admin functions that call `assert_admin` (`issue_mail_status`). Nothing was changed; the admin code and its mechanism were not modified.

## Verified facts (catalog + function source)
1. **Mechanism.** `assert_admin(p_code)`: `if p_code is null or p_code <> (select value from app_settings where key='admin_code') then perform pg_sleep(1.5); raise exception 'forbidden'`. The code is a single shared secret stored as plain text in `app_settings` (row exists, non-empty; **value not read or exported**). It contains uppercase letters and symbols (boolean class checks only; length 8 known from earlier phases). It is not hashed.
2. **Enforcement is inside the database.** All 63 admin functions call `assert_admin(p_code)` as their first action (static check of every body: 63/63). It is not only a client-side check. `issue_mail_status` (not named admin_) also calls it.
3. **Exposure.** 62 of 63 are EXECUTE-granted to anon and authenticated (21 also to PUBLIC explicitly); the admin web page runs with the public anon key, so anon access is by design today. `admin_inactive_remind` is restricted to service_role and is reached only through the `send-inactive-reminder` Edge Function.
4. **How the code is supplied.** As parameter `p_code` in every RPC body (`db.js` → `SB.rpc(...)`), kept in the browser `sessionStorage` key `sq_admin` after `admin_check`; also sent to Edge Functions `send-inactive-reminder` and `send-issue-mail` (mode status) in JSON bodies. The `code` therefore travels with each request over HTTPS and may appear in any request-body logging (UNVERIFIED whether the platform logs bodies).
5. **Rate limiting / lockout.** Only the 1.5 s `pg_sleep` on each failure. There is no failure counter, no lockout, no IP throttle, no use of `rate_hit` in `assert_admin`. The sleep delays a single sequential client; concurrent requests are not limited (platform limits: role `anon` `statement_timeout=3s`, `authenticator` `statement_timeout=8s`, `lock_timeout=8s`; connection pool and API gateway limits are platform-managed and not assessed). The same guessing path exists via the two Edge Functions that forward the code, and every failed attempt through them also hits `assert_admin` (same 1.5 s sleep).
6. **No alternate RPC bypass found (static analysis).** No non-admin function calls an `admin_*` function or `assert_admin` except `issue_mail_status`; no client function returns raw `app_settings` rows or the `admin_code` value (`app_config`, `legal_texts`, `state_closed` select specific keys; `admin_get_settings` uses a key whitelist). `admin_code` appears only in `assert_admin` and `admin_change_code`. `admin_save_settings` writes only a fixed whitelist of keys, so it cannot overwrite `admin_code`. No client function dumps provider/account rows with `password_hash`/`token` (`to_jsonb(row)`/`row_to_json` is not used anywhere in `public`).
7. **Authorization identity.** There is no per-admin identity: any holder of the code is a full admin; there is no admin audit of "who" (`audit_log` records provider changes via `trg_audit_providers`, not admin identity).

## Static findings (risks; nothing fixed)
- **F1 — Fail-open if the setting is missing (latent).** If the `admin_code` row were deleted or NULL, `p_code <> NULL` evaluates to NULL and PL/pgSQL `IF NULL` does not raise, so `assert_admin` would **pass for any non-null code**. Currently not exploitable because the row exists and is non-empty (VERIFIED). A hardening change should make the check NULL-safe (`IS DISTINCT FROM`) — separate phase.
- **F2 — Unbounded guessing.** No lockout; parallel requests are not limited by the function. Practical feasibility depends on code entropy (mixed case + symbols, 8 chars) and platform throttling (unknown). Estimated as hard but not prevented.
- **F3 — Non-constant-time, plaintext comparison.** Plain `<>` on a plaintext secret; DB read access (backups, dashboard) reveals the code.
- **F4 — Single shared secret, no identity, no rotation reminder.** Compromise of the code = full control of providers, payments, settings, notifications; `admin_change_code` accepts any code of length ≥ 8 (no complexity rule).
- **F5 — High-impact settings.** `admin_save_settings` can set `update_url` (https only) and `min_build/latest_build`: an attacker with the code could point the forced-update flow to a malicious APK URL. This turns F2 into a supply-chain risk for installed apps.
- **F6 — Admin operations are anon-callable by design.** Revoking anon would break the admin page today; hardening must change the access path (e.g., a service-role Edge proxy or authenticated admin role) together with the code mechanism, not via a privilege revoke alone.
- **F7 — Two Edge Functions relay the admin code** (`send-inactive-reminder`, `send-issue-mail` mode=status) without their own throttling (`verify_jwt=false`).
- **F8 — `admin_check` is an oracle** for code guessing (returns success/failure like any admin function, with the same 1.5 s delay).

## Sensitive-operation and caller table
Callers are from static source search (admin.js / db.js / Edge snapshots). `db.js` is shared by the admin page and the legacy site.

| Function | EXECUTE | PUBLIC | Access | Tables (static) | Direct callers | assert_admin | Sensitivity |
|---|---|---|---|---|---|---|---|
| admin_accounts | anon+auth | N | read-only | accounts; providers; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_add_payment | anon+auth | N | writes | commission_payments; providers | - / db.js | yes | HIGH: financial record |
| admin_appeal_decide | anon+auth | N | writes | audit_log; ban_appeals | - / db.js | yes | MED: write |
| admin_audit | anon+auth | Y | read-only | audit_log | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_badge_decide | anon+auth | Y | writes | audit_log; providers | - / db.js | yes | MED: write |
| admin_badges | anon+auth | Y | read-only | providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_ban_provider | anon+auth | N | writes | audit_log; bans; providers; requests | - / db.js | yes | HIGH: ban |
| admin_bans | anon+auth | N | read-only | ban_appeals; bans; commissions; providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_change_code | anon+auth | N | writes | app_settings | - / db.js | yes | CRITICAL: rotates the shared code |
| admin_check | anon+auth | N | read-only | - | - / db.js | yes | LOW: code check oracle |
| admin_commission_ledger | anon+auth | N | read-only | commission_payments; providers; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_commission_paid | anon+auth | Y | writes | audit_log; commissions | - / db.js | yes | HIGH: financial status |
| admin_commissions | anon+auth | Y | read-only | commissions; providers; requests; services | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_confirm_report | anon+auth | N | read-only | providers; requests | - / db.js | yes | MED: write |
| admin_counts | anon+auth | Y | read-only | commissions; custom_services; providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_create_provider | anon+auth | N | writes | providers | - / db.js | yes | HIGH: creates provider with password |
| admin_custom_services | anon+auth | Y | read-only | custom_services; providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_decide_custom | anon+auth | Y | writes | custom_services; providers; services | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_delete_payment | anon+auth | N | writes | commission_payments | - / db.js | yes | HIGH: financial record |
| admin_delete_provider | anon+auth | N | writes | providers | - / db.js | yes | HIGH: deletes provider and data |
| admin_delete_service | anon+auth | N | writes | providers; services | - / db.js | yes | MED |
| admin_dismiss_match | anon+auth | N | writes | providers | - / db.js | yes | MED: write |
| admin_get_settings | anon+auth | N | read-only | app_settings | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_inactive | anon+auth | Y | read-only | providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_inactive_remind | service_role only | N | writes | providers | - / EDGE index.ts | yes | LOW-MED: sends reminder (Edge-only) |
| admin_issue_set | anon+auth | Y | writes | issue_reports | - / db.js | yes | MED: issue status + email trigger path |
| admin_issues | anon+auth | Y | read-only | issue_reports | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_list | anon+auth | N | read-only | providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_nudge_stalled | anon+auth | Y | writes | providers; requests | - / db.js | yes | LOW-MED: sends push/notif |
| admin_overview | anon+auth | N | read-only | issue_reports; providers; reports; requests; reviews; servic | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_providers | anon+auth | N | read-only | providers; requests; reviews | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_remind_commission | anon+auth | N | read-only | commissions; notifications | - / db.js | yes | LOW-MED: sends reminder |
| admin_reorder_featured | anon+auth | Y | writes | services | - / db.js | yes | MED: write |
| admin_reorder_services | anon+auth | N | writes | services | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_reports | anon+auth | N | read-only | providers; reports | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_requests | anon+auth | N | read-only | providers; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_requests_series | anon+auth | N | read-only | requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_reserved_add | anon+auth | Y | writes | reserved_usernames | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_reserved_assign | anon+auth | Y | writes | providers; reserved_usernames | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_reserved_list | anon+auth | Y | read-only | providers; reserved_usernames | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_reserved_remove | anon+auth | Y | writes | reserved_usernames | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_reset_password | anon+auth | N | writes | providers | - / db.js | yes | HIGH: resets a provider password (returns/sets access) |
| admin_resolve_report | anon+auth | N | writes | reports | - / db.js | yes | MED: write |
| admin_review_delete | anon+auth | N | writes | audit_log; reviews; reviews_hidden | - / db.js | yes | MED |
| admin_review_hide | anon+auth | N | writes | audit_log; reviews; reviews_hidden | - / db.js | yes | MED: write |
| admin_review_restore | anon+auth | N | writes | audit_log; reviews; reviews_hidden | - / db.js | yes | MED: write |
| admin_reviews | anon+auth | N | read-only | providers; reviews; reviews_hidden | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_sabil_overview | anon+auth | N | read-only | accounts; providers | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_save_service | anon+auth | Y | writes | services | - / db.js | yes | MED |
| admin_save_settings | anon+auth | N | writes | app_settings | - / db.js | yes | HIGH: commission %, payment accounts, legal text, min/latest build, update_url (https only) |
| admin_send_notification | anon+auth | Y | read-only | - | - / db.js | yes | MED: notifications to users (push via trigger) |
| admin_service_counter | anon+auth | N | read-only | providers; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_services | anon+auth | N | read-only | providers; services | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_set_badge | anon+auth | Y | writes | audit_log; providers | - / db.js | yes | MED |
| admin_set_status | anon+auth | N | writes | ban_appeals; bans; providers | - / db.js | yes | MED: suspends/activates provider |
| admin_set_username | anon+auth | N | writes | providers; reserved_usernames | - / db.js | yes | MED: write |
| admin_set_verified | anon+auth | N | writes | providers | - / db.js | yes | MED: write |
| admin_stalled | anon+auth | Y | read-only | providers; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_stats | anon+auth | N | read-only | providers; reports; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_totals | anon+auth | N | read-only | commissions; requests | - / db.js | yes | READ (exposes PII/financial data to code holder) |
| admin_unban | anon+auth | N | writes | audit_log; ban_appeals; bans; providers | - / db.js | yes | MED |
| admin_update_payment | anon+auth | N | writes | commission_payments | - / db.js | yes | HIGH: financial record |
| admin_update_provider | anon+auth | N | read-only | - | - / db.js | yes | HIGH: edits provider profile |

## Indirect exposure
- `admin_*` functions call helpers (`_pay_methods`, `_unpaid_jobs`, `provider_tier`, `req_state`, `app_config`, `job_count`, …) that are internal or pure; none of those helpers accepts the code or bypasses `assert_admin`.
- `issue_mail_status` returns the reporter's email and note to a code holder (via the Edge Function).
- `admin_nudge_stalled` and `provider_remind_client`-style functions queue push calls through `net.http` using the `push_cfg` secret (secret stays in DB).

## Proposed actions (NOT applied; separate from privilege changes)
1. Phase 3.2-B privilege work must **not** touch the 62 anon-executable admin functions (DO NOT CHANGE YET).
2. Phase 3.3 (admin hardening, separate approval): NULL-safe comparison; store a bcrypt hash; failure counter + lockout (global and per-source); complexity rule on `admin_change_code`; consider moving admin calls behind an Edge Function using the service role, after which anon EXECUTE on admin functions can be revoked safely; audit log of admin actions.
3. Test before any change: replay the admin panel's full tab set (providers, requests, payments, reviews, badges, bans, services, settings, issues, accounts, Sabil overview) against a dev branch.

## Unverified
- Platform-level API rate limits and request logging.
- Actual brute-force throughput (not tested; a test would be an attack simulation and was out of scope).
