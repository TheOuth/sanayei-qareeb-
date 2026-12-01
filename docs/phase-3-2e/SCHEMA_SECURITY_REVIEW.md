# Schema security review (Phase 3.2-E)

**Status: review of the actual export NOT PERFORMED (no file). The items below are what is already known from earlier phases and what must be checked in the file.**

## Environment-specific hazards to find in the export (known from the snapshot)
| Hazard | Expected in the dump | Required handling |
|---|---|---|
| `_push_client`, `provider_remind_client`, `trg_push_client_accept`, `trg_push_client_prov_done`, `trg_push_notification` hard-code the production `send-push` URL | yes (function bodies) | replace with dev URL via 3.2-D sanitizer after human review; `isolation_check.sql` 5/6 verifies |
| `check_photo` hard-codes production Storage avatars URL | yes | same; check 7 |
| `push_cfg` (secret under key 'secret') | table structure only; no rows | dev gets `DEV-` value from seed |
| `pg_net` calls (`net.http_post`) inside those functions | yes | must target dev URL only; never executed |
| `pg_cron` job `sweep-stalled` | not in a public dump | stays absent in dev |
| `admin_code` plaintext in `app_settings` | no rows | dev `DEV-ONLY-…`; hardening is Phase 3.3 |
| RLS enabled, 0 policies; default ACLs grant broad rights to anon/authenticated | grants/ACL statements | reviewed by humans; previous 3.2-A audit applies; do not "fix" during reconstruction |

## Rules applied
pg_dump output is not trusted merely for being pg_dump output; any COPY/INSERT, DROP, role/server statement, unknown statement or secret-like pattern stops the process. Execution of the file anywhere is out of scope.

## Residual risks
Pattern-based detection is best effort; owner's local export procedure (production connection, locks) is outside Claude's control; the checker has not seen a real dump yet.
