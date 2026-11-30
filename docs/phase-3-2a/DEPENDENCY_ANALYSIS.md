# Dependency and regression analysis (Phase 3.2-A, read-only)

## Method (what was actually done)
1. Parsed all 171 function definitions in `db/snapshot/production/04_functions/` (exact `pg_get_functiondef` output, md5-verified in Phase 3.1-B).
2. For each function name: searched quoted/`/rpc/` occurrences in Flutter source (`app/lib/**/*.dart`), portal (`portal/*.js,*.html`), admin (`admin.js`, `admin.html`), shared/legacy site (`db.js`, `app.js`, `common.js`, `index.html`, `sw.js`, `web_boot.html`) and the Edge Function snapshots (`10_edge_functions`).
3. For each function body: regex for calls to other public functions, table access (`from/join/update/into/delete from`), `assert_admin(`, `_reporter(`, `rate_hit(`, `net.http`, `execute` (dynamic SQL).
4. Catalog queries (read-only): `pg_trigger`, `pg_depend` (functions used by defaults, constraints, indexes, policies, rules), `cron.job`, `pg_publication_tables`, role attributes.
5. CI workflows (`.github/workflows/build-flutter.yml`, `keepalive.yml`): only `keepalive.yml` touches the DB (calls RPC `list_services` with the publishable key).
Results are STATIC ANALYSIS; absence of a source match is never treated as proof of non-use.

## Results
| Question | Result | Status |
|---|---|---|
| RPC names called by clients (app+portal+admin/site) | 108 distinct, **all exist in production**; 109 functions have a client-source match (includes 1 extra textual match) | static |
| By source | app 42, portal 6 (`account_delete, account_login, account_register, account_self, app_config, legal_texts`), db.js (admin + legacy site) 85, Edge 8 | static |
| Does the app call any `admin_*` function? | no | static |
| Direct table access from clients (`/rest/v1/<table>`) | none found; all `/rest/v1/` calls are `/rpc/` | static |
| Dynamic SQL (`EXECUTE`) in any function | **none** in the 171 bodies | static |
| Functions with no caller of any kind | 1: `delete_provider` (already not executable by anon/authenticated; superseded by `delete_account`) | static |
| Functions reachable only indirectly (other function, trigger, cron) | 53 | static |
| Scheduled jobs | 1: `sweep-stalled` (`7 * * * *`) → `sweep_stalled_requests()`; function is not client-executable; runs as the cron owner | verified |
| Database objects depending on functions | only 18 triggers (+ internal calls); **no** column default, constraint, index, policy, view or rule uses a `public` function | verified |
| Edge Functions → RPC | `send-reset-code`→`issue_reset_code`; `send-email-code`→`issue_email_code`,`issue_delete_code`,`issue_account_delete_code`; `send-issue-mail`→`issue_mail_ack`,`issue_mail_status`; `send-inactive-reminder`→`admin_inactive_remind`; `send-push`→`push_secret_for_function`. All use the service-role key (service_role keeps EXECUTE on all 171) | static + verified ACL |
| DB → Edge | `net.http_post` to `send-push` from `_push_client`, `provider_remind_client`, `trg_push_client_accept`, `trg_push_client_prov_done`, `trg_push_notification` (read `push_cfg` secret) | static |
| Owner of all objects | `postgres` (171/171 functions, 27/27 tables) | verified |
| SECURITY DEFINER functions calling INVOKER helpers | yes (e.g. `check_full_name`, `req_state`, `profile_missing`, `provider_is_new`): the call runs as the definer (owner), so revoking client roles' EXECUTE on those helpers does not affect them | PG semantics + static; NEEDS TESTING |
| Functions callable by REST that could not be tied to a client | `issue_mail_ack`, `issue_mail_status` (Edge only), 9 pure helpers (called only by DEFINER functions) | static |

## Internal/helper/trigger/edge-only functions and who depends on them
| Function | Category | Called by (DB functions) | Trigger(s) | Edge callers | Cron | It calls |
|---|---|---|---|---|---|---|
| _account_claim | INTERNAL | account_login, account_register | - | - | - | - |
| _account_json | INTERNAL | account_login, account_register, account_self | - | - | - | - |
| _find_provider_by_login | INTERNAL | issue_reset_code, reset_password_with_code | - | - | - | norm_phone |
| _pay_methods | INTERNAL | admin_get_settings, provider_commissions | - | - | - | - |
| _push_client | INTERNAL | admin_nudge_stalled, sweep_stalled_requests | - | - | - | - |
| _reporter | INTERNAL | issue_mail_ack, report_provider, submit_issue | - | - | - | - |
| _unpaid_jobs | INTERNAL | admin_counts | - | - | - | - |
| apply_profile | INTERNAL | admin_update_provider, update_profile | - | - | - | check_birth, check_email, check_full_name, check_photo, norm_phone |
| assert_admin | INTERNAL | admin_accounts, admin_add_payment, admin_appeal_decide, admin_audit, admin_badge_decide, admin_badges, admin_ban_provider, admin_bans, admin_change_code, admin_check, admin_commission_ledger, admin_commission_paid, admin_commissions, admin_confirm_report, admin_counts, admin_create_provider, admin_custom_services, admin_decide_custom, admin_delete_payment, admin_delete_provider, admin_delete_service, admin_dismiss_match, admin_get_settings, admin_inactive, admin_inactive_remind, admin_issue_set, admin_issues, admin_list, admin_nudge_stalled, admin_overview, admin_providers, admin_remind_commission, admin_reorder_featured, admin_reorder_services, admin_reports, admin_requests, admin_requests_series, admin_reserved_add, admin_reserved_assign, admin_reserved_list, admin_reserved_remove, admin_reset_password, admin_resolve_report, admin_review_delete, admin_review_hide, admin_review_restore, admin_reviews, admin_sabil_overview, admin_save_service, admin_save_settings, admin_send_notification, admin_service_counter, admin_services, admin_set_badge, admin_set_status, admin_set_username, admin_set_verified, admin_stalled, admin_stats, admin_totals, admin_unban, admin_update_payment, admin_update_provider, issue_mail_status | - | - | - | - |
| check_birth | INTERNAL | admin_create_provider, apply_profile, register_provider | - | - | - | - |
| check_email | INTERNAL | apply_profile | - | - | - | - |
| check_full_name | PURE-HELPER | account_register, apply_profile, register_provider | - | - | - | - |
| check_photo | INTERNAL | admin_create_provider, apply_profile, register_provider | - | - | - | - |
| check_username | INTERNAL | admin_set_username, set_username | - | - | - | - |
| client_ip | PURE-HELPER | trg_rate_providers | - | - | - | - |
| delete_provider | INTERNAL | - | - | - | - | - |
| gen_username | INTERNAL | providers_set_username | - | - | - | - |
| haversine_km | INTERNAL | featured_providers, get_provider, nearby_providers | - | - | - | - |
| in_hours | INTERNAL | provider_public, provider_self | - | - | - | - |
| is_available | INTERNAL | admin_overview, admin_providers, featured_providers, nearby_providers, provider_public | - | - | - | - |
| issue_account_delete_code | INTERNAL | - | - | - | - | - |
| issue_delete_code | INTERNAL | - | - | - | - | - |
| issue_email_code | INTERNAL | - | - | - | - | - |
| issue_mail_ack | EDGE-ONLY | - | - | - | - | _reporter |
| issue_mail_status | EDGE-ONLY | - | - | - | - | assert_admin |
| issue_reset_code | INTERNAL | - | - | - | - | _find_provider_by_login |
| job_count | INTERNAL | admin_badges, admin_providers, featured_providers, nearby_providers, provider_public, provider_tier, trg_notif_done | - | - | - | - |
| name_match | PURE-HELPER | trg_ban_check | - | - | - | - |
| norm_ar | PURE-HELPER | admin_ban_provider, trg_ban_check | - | - | - | - |
| norm_phone | INTERNAL | _find_provider_by_login, account_become_provider, account_login, account_register, admin_create_provider, apply_profile, provider_login, register_provider | - | - | - | - |
| notif_add | INTERNAL | admin_badge_decide, admin_commission_paid, admin_decide_custom, admin_inactive_remind, admin_nudge_stalled, admin_remind_commission, admin_send_notification, admin_set_badge, admin_unban, sweep_stalled_requests, trg_commission, trg_notif_done, trg_notif_provider, trg_notif_request, trg_notif_review | - | - | - | - |
| profile_missing | PURE-HELPER | provider_self | - | - | - | - |
| profile_pct | INTERNAL | admin_badges, admin_providers, featured_providers, nearby_providers, provider_self, trg_gray_pending | - | - | - | - |
| provider_is_new | PURE-HELPER | provider_public | - | - | - | - |
| provider_public | INTERNAL | featured_providers, get_provider, nearby_providers, provider_self | - | - | - | in_hours, is_available, job_count, provider_is_new, provider_tier, reply_stat, state_closed |
| providers_email_reset | TRIGGER | - | providers.providers_email_bu | - | - | - |
| providers_set_username | TRIGGER | - | providers.providers_username_bi | - | - | gen_username |
| push_secret_for_function | INTERNAL | - | - | - | - | - |
| rate_hit | INTERNAL | register_client_device, submit_issue, trg_rate_providers, trg_rate_reports, trg_rate_requests | - | - | - | - |
| req_state | PURE-HELPER | admin_requests, my_requests, provider_requests, provider_respond_request | - | - | - | - |
| sweep_stalled_requests | INTERNAL | - | - | - | sweep-stalled | _push_client, notif_add |
| tier_name_ar | PURE-HELPER | admin_set_badge, trg_notif_done | - | - | - | - |
| tier_rank | PURE-HELPER | admin_set_badge, provider_tier | - | - | - | - |
| trg_audit_providers | TRIGGER | - | providers.audit_providers_d, providers.audit_providers_u | - | - | - |
| trg_ban_check | TRIGGER | - | providers.ban_check_biu | - | - | name_match, norm_ar |
| trg_check_price | TRIGGER | - | providers.providers_check_price | - | - | - |
| trg_commission | TRIGGER | - | requests.commission_au | - | - | notif_add |
| trg_gray_pending | TRIGGER | - | providers.providers_gray_pending | - | - | profile_pct |
| trg_notif_done | TRIGGER | - | requests.notif_done_au | - | - | job_count, notif_add, tier_name_ar |
| trg_notif_provider | TRIGGER | - | providers.notif_provider_au | - | - | notif_add |
| trg_notif_request | TRIGGER | - | requests.notif_request_ai | - | - | notif_add |
| trg_notif_review | TRIGGER | - | reviews.notif_review_ai | - | - | notif_add |
| trg_provider_sync_account | TRIGGER | - | providers.providers_sync_account | - | - | - |
| trg_push_client_accept | TRIGGER | - | requests.push_client_accept | - | - | - |
| trg_push_client_prov_done | TRIGGER | - | requests.push_client_prov_done | - | - | - |
| trg_push_notification | TRIGGER | - | notifications.push_on_notification | - | - | - |
| trg_rate_providers | TRIGGER | - | providers.rate_providers | - | - | client_ip, rate_hit |
| trg_rate_reports | TRIGGER | - | reports.rate_reports | - | - | rate_hit |
| trg_rate_requests | TRIGGER | - | requests.rate_requests | - | - | rate_hit |

## Unidentified callers (cannot be excluded)
- Old APK builds, cached portal/site JS (`sw.js` cache), third-party tools or manual SQL/REST calls by the owner using the anon key; the dashboard SQL editor runs as `postgres` and is unaffected by role revokes.
- Callers in other repos or services (none known).
- PostgREST/Edge request logs were not queried in this phase (read-only `query_logs` could confirm real traffic before any change).

## Regression classification summary
| Change | Class | Evidence | Why not "SAFE CANDIDATE" |
|---|---|---|---|
| Revoke EXECUTE (PUBLIC/anon/authenticated) on 11 trigger functions | NEEDS TESTING | cannot be called as RPC (verified); no dependency except triggers (verified) | fire-time ACL behavior not verified on a dev DB |
| Revoke EXECUTE on 9 pure INVOKER helpers | NEEDS TESTING | only DEFINER callers found (static) | static search only; 1-line PG semantics must be confirmed |
| Revoke EXECUTE on `issue_mail_ack`, `issue_mail_status` | NEEDS TESTING | only Edge (service_role) callers | must confirm Edge calls succeed after revoke and no client path exists in older builds |
| Revoke table/sequence grants on 10 tables + 2 sequences | NEEDS TESTING | no direct REST use found; all access via DEFINER functions; realtime publication empty | need API-log check + e2e regression |
| Change default ACL for `postgres` in `public` | NEEDS TESTING | future objects only | process impact on future migrations |
| Any change to the 62 anon-executable `admin_*` functions | DO NOT CHANGE YET | admin UI calls them with the anon key | depends on the admin-access redesign |
| Any change to the 49 client-facing functions (28 token + 11 anon/cred + 10 public-read) | DO NOT CHANGE YET | required by app/portal | would break the product |
| None | SAFE CANDIDATE | — | **No change was classified SAFE CANDIDATE**: every candidate relies on static evidence |
