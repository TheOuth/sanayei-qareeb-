# Regression test plan (Phase 3.2-B preparation)

Status: **runner written and syntax-checked; NOT EXECUTED** (no isolated dev environment). `tests/phase-3-2b/regression/run_regression.py` uses the same path as the real clients (PostgREST `/rest/v1/rpc/<fn>` with the anon key; Edge URLs), refuses to run against the production project, marks all data `ZZTEST<random>`, uses throw-away accounts and `@example.invalid` emails, never prints keys.
Run it before and after every stage on the dev environment; results must be identical (pass set and side effects).

| Workflow (3.2-A) | Automated by the runner | RPCs / objects | Still manual / not automatable here |
|---|---|---|---|
| Client browsing | yes | `list_services`, `app_config`, `legal_texts`, `nearby_providers`, `featured_providers` | `get_provider` for a real id |
| Provider registration/login | yes | `register_provider`, `provider_login`, `provider_self` | state/city/service ids must be supplied (`DEV_STATE_ID`, `DEV_CITY_ID`, `DEV_SERVICE_ID`) |
| Account registration/login | yes | `account_register`, `account_login`, `account_self` | `account_become_provider` |
| Profile updates | yes | `update_profile` | photo upload via `upload-photo` (needs a JPEG; manual) |
| Request lifecycle | yes | `create_request`, `my_requests`, `provider_requests`, `provider_respond_request`, `add_review`, `provider_confirm_request`, `cancel_request` | decline/not-agreed branches, self-request guard |
| Availability and hours | yes | `set_available`, `set_hours` | offline request flow |
| Notifications | yes (read) | `provider_notifications`, `provider_notif_count` | `notif_mark_read`, `delete_notifications` |
| Reviews | yes | `add_review` (stars) | admin hide/restore |
| Reports and appeals | partly | `report_provider`, `submit_issue` | `submit_appeal`, ban/appeal admin flow |
| Password reset / email verification | no | `send-reset-code` → `reset_password_with_code`, `send-email-code` → `verify_email_code` | codes are hashed and emailed; dev must read the code from a test inbox (use a mailbox you own; never the production Brevo key without owner approval) |
| Account deletion | no | `account_delete`, `delete_account`, `send-email-code` (purpose=delete) | needs the emailed code |
| Commission calculations | yes (side effect) | `provider_confirm_request` → `trg_commission` → `commissions`; `provider_commissions` | amounts vs settings `commission_percent`; payment ledger via admin |
| Admin panel | yes (needs `DEV_ADMIN_CODE`) | 16 read-style admin RPCs + wrong-code rejection | write operations (payments, bans, badges, settings), Sabil tabs in the browser UI, status emails |
| Edge Functions | partly | reachability of all 6 with invalid input | real sends (Brevo/FCM), `upload-photo` |
| Trigger side effects | partly | notifications/commission rows (via the flows above) | `audit_log`, rate-limit rows, `net._http_response` for push — read with service-role SQL on dev |
| Cron | no | `select public.sweep_stalled_requests();` as owner on dev | must be run on dev only, after the push URL is neutralized |
| Privilege expectations | separate | `tests/phase-3-2b/privilege` | — |

## Rules
- Dev only; never production. Abort if `DEV_URL` contains `pwqtvixjkpvyajqmfqpa` (enforced).
- Neutralize the production push URL/secret and Brevo/FCM keys first (ENVIRONMENT_ISOLATION.md).
- A test that was not executed is reported as NOT RUN, never as passed.
