# Table and sequence privileges (Phase 3.2-A, read-only)

## Verified (catalog, 2026-11-30)
- 27 tables, all owned by `postgres`, **RLS enabled on all 27, 0 policies** (default-deny for anon/authenticated; `FORCE ROW LEVEL SECURITY` is off, which only matters for the table owner).
- Roles: `anon`, `authenticated`: NOLOGIN, no BYPASSRLS, not superuser. `service_role` and `postgres` have BYPASSRLS. `authenticator` (login) inherits nothing (NOINHERIT) and switches to anon/authenticated per JWT.
- 17 tables have grants only to `service_role` (+ owner). **10 tables** carry full privileges (`arwdDxtm` = INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN) for **anon and authenticated** in addition to service_role: account_delete_codes, accounts, client_devices, commissions, issue_reports, notif_hidden, notif_seen, pw_reset_codes, reserved_usernames, reviews_hidden. `has_table_privilege('anon', t, 'select'/'insert')` is TRUE for exactly these 10 and FALSE for the other 17.
- **2 sequences** (`audit_log_id_seq`, `commission_payments_seq_seq`) grant `rwU` (SELECT, UPDATE, USAGE) to anon and authenticated.
- No column-level ACLs. Schema `public`: anon/authenticated/service_role have USAGE, nobody but owner has CREATE.
- `supabase_realtime` publication exists with **0 tables**, so Realtime delivers no table changes.
- Client code (Flutter app, portal, admin, legacy site, CI) never calls `/rest/v1/<table>`: every `/rest/v1/` call in source is `/rest/v1/rpc/<fn>` (STATIC search over app/lib, portal, admin.js, db.js, app.js, common.js, index.html, .github). Edge Functions use the service-role key (REST on `providers`, `device_tokens`, `client_devices` and Storage).
- Storage: one bucket `avatars` (public read), 0 policies on `storage.*`; writes happen only through the `upload-photo` Edge Function (service role).

## Why the excess grants are not currently exploitable (and why they still matter)
With RLS on and no policy, anon/authenticated SELECT returns no rows and INSERT/UPDATE/DELETE are rejected by RLS. This is the only barrier (VERIFIED by catalog state; **not exercised by sending anon REST requests**, which was out of scope). Any of these would turn the grants into a data exposure: someone adds a permissive policy, disables RLS on a table for debugging, or `ALTER TABLE ... FORCE`/policy changes through the dashboard. TRUNCATE, REFERENCES and TRIGGER are not subject to RLS: **`TRUNCATE` on these 10 tables by anon is not blocked by RLS** (RLS does not apply to TRUNCATE; privilege is the only guard) — this is the most concrete risk of the grants, unverified by execution (a truncate test would be modifying). It is a PostgreSQL rule documented for TRUNCATE; PostgREST does not expose TRUNCATE over REST, so practical reachability from the Data API is believed nil (UNVERIFIED).
Sensitive contents: accounts (password_hash, token), pw_reset_codes, account_delete_codes (code hashes), issue_reports (emails), client_devices (FCM tokens).

## Per-object table
| Table | Grants | RLS | Policies | RPCs reading/writing it (static; count + first six) | Direct REST/client access | Sensitive | Proposed action (NOT applied) | Class |
|---|---|---|---|---|---|---|---|---|
| account_delete_codes | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 2 (account_delete, issue_account_delete_code) | none found | yes: delete-account code hashes | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| accounts | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 11 (_reporter, account_become_provider, account_delete, account_login, account_register, account_self…) | none found | yes: account profile, password_hash, token | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| app_settings | service_role only | enabled | 0 | 12 (_pay_methods, _unpaid_jobs, admin_change_code, admin_get_settings, admin_save_settings, app_config…) | none found | n/a | none | — |
| audit_log | service_role only | enabled | 0 | 11 (admin_appeal_decide, admin_audit, admin_badge_decide, admin_ban_provider, admin_commission_paid, admin_review_delete…) | none found | n/a | none | — |
| ban_appeals | service_role only | enabled | 0 | 6 (admin_appeal_decide, admin_bans, admin_set_status, admin_unban, provider_ban_info, submit_appeal) | none found | n/a | none | — |
| bans | service_role only | enabled | 0 | 6 (admin_ban_provider, admin_bans, admin_set_status, admin_unban, provider_ban_info, trg_ban_check) | none found | n/a | none | — |
| client_devices | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 2 (account_delete, register_client_device) | none found | yes: FCM tokens + anon ids | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| commission_payments | service_role only | enabled | 0 | 5 (_unpaid_jobs, admin_add_payment, admin_commission_ledger, admin_delete_payment, admin_update_payment) | none found | n/a | none | — |
| commissions | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 10 (admin_bans, admin_commission_paid, admin_commissions, admin_counts, admin_remind_commission, admin_totals…) | none found | yes: commission amounts per provider | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| custom_services | service_role only | enabled | 0 | 6 (admin_counts, admin_custom_services, admin_decide_custom, my_custom_services, register_provider, suggest_service) | none found | n/a | none | — |
| delete_codes | service_role only | enabled | 0 | 2 (delete_account, issue_delete_code) | none found | n/a | none | — |
| device_tokens | service_role only | enabled | 0 | 2 (register_device, unregister_device) | none found | n/a | none | — |
| email_codes | service_role only | enabled | 0 | 3 (issue_email_code, providers_email_reset, verify_email_code) | none found | n/a | none | — |
| issue_reports | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 6 (admin_issue_set, admin_issues, admin_overview, issue_mail_ack, issue_mail_status, submit_issue) | none found | yes: reporter email + free text | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| notif_hidden | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 3 (delete_notifications, provider_notif_count, provider_notifications) | none found | yes: notification state | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| notif_seen | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 3 (notif_mark_read, provider_notif_count, provider_notifications) | none found | yes: notification state | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| notifications | service_role only | enabled | 0 | 7 (admin_remind_commission, delete_notifications, notif_add, provider_notif_count, provider_notifications, rate_hit…) | none found | n/a | none | — |
| providers | service_role only | enabled | 0 | 87 (_account_json, _find_provider_by_login, _reporter, _unpaid_jobs, account_become_provider, account_delete…) | none found | n/a | none | — |
| push_cfg | service_role only | enabled | 0 | 6 (_push_client, provider_remind_client, push_secret_for_function, trg_push_client_accept, trg_push_client_prov_done, trg_push_notification) | none found | n/a | none | — |
| pw_reset_codes | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 2 (issue_reset_code, reset_password_with_code) | none found | yes: password-reset code hashes | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| rate_limits | service_role only | enabled | 0 | 1 (rate_hit) | none found | n/a | none | — |
| reports | service_role only | enabled | 0 | 5 (admin_overview, admin_reports, admin_resolve_report, admin_stats, report_provider) | none found | n/a | none | — |
| requests | service_role only | enabled | 0 | 33 (_account_claim, _unpaid_jobs, account_delete, add_review, admin_accounts, admin_ban_provider…) | none found | n/a | none | — |
| reserved_usernames | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 6 (admin_reserved_add, admin_reserved_assign, admin_reserved_list, admin_reserved_remove, admin_set_username, set_username) | none found | yes: reserved handles | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| reviews | service_role only | enabled | 0 | 11 (add_review, admin_overview, admin_providers, admin_review_delete, admin_review_hide, admin_review_restore…) | none found | n/a | none | — |
| reviews_hidden | anon+authenticated+service_role: ALL (arwdDxtm) | enabled | 0 | 4 (admin_review_delete, admin_review_hide, admin_review_restore, admin_reviews) | none found | yes: moderation state | REVOKE ALL ON TABLE FROM anon, authenticated (keep service_role/postgres) | NEEDS TESTING |
| services | service_role only | enabled | 0 | 15 (admin_commissions, admin_decide_custom, admin_delete_service, admin_overview, admin_reorder_featured, admin_reorder_services…) | none found | n/a | none | — |

Sequences:
| Sequence | Grants | Used by | Proposed | Class |
|---|---|---|---|---|
| audit_log_id_seq | postgres, anon, authenticated, service_role: rwU | default of `audit_log.id`; inserts by `trg_audit_providers` (DEFINER, runs as owner) | REVOKE ALL ON SEQUENCE FROM anon, authenticated | NEEDS TESTING |
| commission_payments_seq_seq | same | `commission_payments.seq`; inserts by `admin_add_payment` (DEFINER) | same | NEEDS TESTING |

## Regression analysis
- All reads/writes of these tables found in source are inside SECURITY DEFINER functions owned by `postgres`, which execute with the owner's table privileges, not anon's. Revoking from anon/authenticated does not affect them.
- Edge Functions use `service_role`, which keeps its grants.
- Risks: (a) an undiscovered direct table call (dynamic client code, third-party tool, cached old APK) would start failing; mitigated by the source search plus a pre-change check of PostgREST logs for `/rest/v1/<table>` requests (`query_logs`, read-only); (b) `nextval` defaults evaluated for definer inserts continue to work; (c) default ACL (see DEFAULT_ACL_AUDIT.md) must be fixed in a separate step or the same grants reappear on new tables.
- Old APK builds in the field call the same RPC names; no old build is known to use table REST (UNVERIFIED for older APK builds still installed on phones).

## Proposed action sequence (not applied)
1. Check API logs for any anon/authenticated request to the 10 tables or the two sequences over a representative window (read-only).
2. On a development branch: apply REVOKEs for the 10 tables + 2 sequences, run the end-to-end flows (register, login, request lifecycle, reviews, notifications, delete account, password reset, issue report, admin panel pages that touch these tables).
3. Apply in production as one reviewed migration per table group; rollback = `GRANT ALL ON TABLE ... TO anon, authenticated` (exact previous ACL archived in `07_permissions/relation_acls.txt`).
