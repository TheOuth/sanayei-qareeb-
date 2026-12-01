# Tooling security review (Phase 3.2-D)

## Hazards addressed
`_push_client`, `provider_remind_client`, `trg_push_client_accept`, `trg_push_client_prov_done`, `trg_push_notification` hard-code the production send-push URL and read `push_cfg('secret')`; `check_photo` hard-codes the production Storage avatars URL. A naive copy to dev would make dev push calls hit production.

| Control | Where | Verified by |
|---|---|---|
| Production ref/URL replaced in code (comments redacted) | sanitize_schema.py | real 171-function snapshot sanitizes to exactly the 6 hazard files changed |
| Remaining prod ref, unknown Supabase host, any non-allowed URL host, dynamic URL construction, net.http_* without literal URL → reject | sanitize_schema.py | negative tests |
| Secret-like content (JWT, PEM, Brevo, sb_ keys, Bearer, DB URL with password, long hex, service-account fields) → reject, never printed | sanitize_schema.py | test asserts value absent from output |
| Roles/FDW/cron/DROP/TRUNCATE/COPY/psql meta/server statements and data statements in schema mode → reject | sanitize_schema.py | negative tests |
| Seed mode: only app_settings/services/push_cfg; `.invalid`/`example.test` emails, `000000` phones, `DEV-ONLY-` admin code, `DEV-` secrets | sanitize_schema.py + seed_synthetic.sql | tests incl. real seed file |
| Fail closed: nothing written to `sanitized/` on rejection; inputs never modified | sanitize_schema.py | tests |
| Seed refuses to run if any function references the prod ref, data exists, admin code/push secret not DEV- | seed_synthetic.sql guard | 4 abort cases, DB unchanged |
| Post-build verification: no prod ref anywhere, push + photo URLs = dev, pg_net queue, cron inactive, push_cfg DEV- | isolation_check.sql | pass on clean dev; 8 hazard cases fail; fails on prod-like DB |
| Secret values never printed (only counts/prefix checks) | isolation_check.sql | test |
| Diff detects tampered/truncated captures; unused rules fail | structure_diff.py | tests |
| Capture is read-only and stores no cron command text or user data | structure_capture.sql | run under read_only transaction in tests |

## Review result
All files reviewed line by line: no secrets, no network calls (no socket/urllib/requests/curl in tools or tests), no production SQL executed, no project created, no migration or app code touched. The production ref appears in tools only as a comparison constant (split literal in the seed guard and in test constants).

## Residual risks
1. Regex-based detection is best-effort: a secret in an unrecognized format could pass the sanitizer; human review of the sanitization report is still required.
2. Sanitizer cannot see environment values (Edge Function env vars): isolation_check item 12 is MANUAL.
3. Project identity cannot be proven from SQL (item 13 MANUAL). An operator pointing the seed at production is stopped only by the guard (prod functions contain the prod ref; data exists) — defense in depth, not a substitute for checking the connection.
4. Plain-text admin_code design (known, Phase 3.3) is untouched.
