# Export exclusions (Phase 3.2-E)

## Excluded by construction (`--schema-only --schema=public`)
All table rows: accounts, providers, clients, requests/jobs, notifications, audit_log, bans, commissions/payments, client_devices/device_tokens (FCM tokens), password hashes, tokens, verification/reset codes, `app_settings` (including the real `admin_code`), `push_cfg` (production push secret), `services` catalog rows. Sequence current values are also not exported.

## Not in a `--schema=public` dump (must be handled separately, none copied from production in this phase)
| Item | Where it comes from for reconstruction |
|---|---|
| Extensions (pg_cron 1.6.4, pg_net 0.20.4, pg_stat_statements 1.11, pgcrypto 1.3, plpgsql, supabase_vault 0.3.2, uuid-ossp 1.1) | Enabled by the dev project/owner; versions compared with the 3.1-B list |
| `sweep-stalled` cron job (`7 * * * *`) | Stays **absent** in dev (3.2-C isolation rule); metadata in snapshot 09_cron |
| Storage bucket `avatars` (public) and its objects | Bucket config re-created by owner decision; **no objects** |
| Six Edge Functions (source in snapshot 10_edge_functions) | Not deployed in this phase; env values never exported |
| Secrets: BREVO_API_KEY, BREVO_SENDER_EMAIL, FIREBASE_SERVICE_ACCOUNT, service-role key, push secret | Never exported; dev uses unset/`DEV-` values |
| Real `admin_code` | Never exported; dev gets `DEV-ONLY-…` from `seed_synthetic.sql` |
| `services` catalog | Synthetic `syn_*` rows (seed), not production rows |
| Auth/`auth` schema users | Not applicable (app uses its own tables) / never copied |

If any excluded item appears in the file, that is a **blocking finding**.
