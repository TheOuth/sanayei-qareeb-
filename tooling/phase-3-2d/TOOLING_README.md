# Phase 3.2-D — Reconstruction & Isolation Tooling

**Scope: tooling preparation and testing only.** Nothing here was run against production or any Supabase project. No project was created, no migration applied, no Edge Function deployed, no secret changed, no app code modified, nothing merged.

## Tools
| Tool | File | Touches DB? | Purpose |
|---|---|---|---|
| A | `structure_capture.sql` | read-only SELECT | One JSON array describing structure (relations, columns, constraints, indexes, triggers, functions + md5, ACLs, RLS, policies, cron *metadata*, bucket config). No user data, no cron command text. |
| B | `structure_diff.py` | no (files) | Compares two captures. Exit 0 = identical/explained, 1 = unexplained differences, 2 = bad input. |
| C | `sanitize_schema.py` | no (files) | Fail-closed sanitizer: replaces production ref/URLs with dev values, rejects secrets/unknown hosts/dangerous statements, writes a report. |
| D | `isolation_check.sql` | read-only SELECT | Verifies a *future* dev DB is isolated. Designed to FAIL on production. |
| E | `seed_synthetic.sql` | writes (dev only) | Synthetic bootstrap data. **Not executed anywhere.** Guard aborts on production-like state. |

## Usage (for a later, approved phase — not run now)
```
# A: capture (read-only)
psql -At -v ON_ERROR_STOP=1 -c "set default_transaction_read_only=on" -f structure_capture.sql > cap.json

# C: sanitize exported files (never edits inputs)
python3 -I sanitize_schema.py --input db/snapshot/production/04_functions/*.sql --out OUT --dev-ref <DEV_REF> --prod-ref <PROD_REF>
python3 -I sanitize_schema.py --mode seed --input seed_synthetic.sql --out OUT_SEED --dev-ref <DEV_REF> --prod-ref <PROD_REF>

# B: compare
python3 -I structure_diff.py prod_cap.json dev_cap.json [--sanitized OUT/sanitization_rules.json] [--json diff.json]

# D: replace the placeholder REPLACE_WITH_DEV_REF (line with "as dev") with the dev ref, then run read-only
psql -At -v ON_ERROR_STOP=1 -c "set default_transaction_read_only=on" -f isolation_check_dev.sql
```
Never run E against production; never run D or A with a production connection unless the owner decides to capture production read-only (A only).

## Tests
`python3 -I run_tests.py [-v] [pattern]` from this directory. 52 tests (17 diff, 24 sanitizer, 11 DB). DB tests need a local PostgreSQL binary; they start a throw-away cluster on a unix socket under /var/tmp (no TCP, no network) and delete it afterwards; they are reported as *skipped* (never passed) if that is impossible.

## Compatibility
Tests ran on local PostgreSQL 16.15; production is PostgreSQL 17.12. SQL uses only catalog views/functions present in both. Not tested against Supabase hosted services — see `TOOLING_LIMITATIONS.md`.
