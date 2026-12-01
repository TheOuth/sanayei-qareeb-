# Schema source guide — owner instructions (Phase 3.2-E)

**Status: instructions only. Claude has NOT run this export and has NOT seen any export file.** The password never goes to Claude/ChatGPT; the export runs on the owner's device.

## 1. What is needed
A plain-text, **schema-only** PostgreSQL dump of schema `public` of production (project ref in the Supabase dashboard; PostgreSQL 17.12), taken with **pg_dump version 17 or newer** (an older pg_dump refuses a v17 server).

## 2. Method comparison
| Method | Verdict |
|---|---|
| **M1 (recommended): owner runs `pg_dump --schema-only` locally** | Standard, complete for tables/constraints/indexes/sequences/functions/triggers/RLS/grants. Read-only on the server. Credentials stay on the owner's device. |
| M2: Supabase CLI `supabase db dump` | Wraps pg_dump (needs Docker/CLI login); more moving parts; not necessary. |
| M3: catalog reconstruction by Claude via the Supabase tool (R2 in Phase 3.2-C) | Already the 3.1-B snapshot; not an independent source. Useful as the *comparison reference*, not as the source. |

## 3. Risks of M1 (read before running)
- It is a **read-only** operation, but it **does connect to production** and takes brief ACCESS SHARE locks on every table while reading the catalog (no table data is read with `--schema-only`). Run it at a quiet time; on this small database it should take seconds.
- It needs the database password of a role that can read the schema (the default `postgres` role works). **Do not reset the production database password for this** (that is a production change; not part of this phase). If you do not have the password, stop and tell us.
- The password must not be pasted into any chat, file or commit. Use a prompt or an environment variable in your own terminal only; clear shell history afterwards if needed.
- Do not use `--data-only`, `--inserts`, `--column-inserts`, `--clean`, `--create` or `--section=data`.

## 4. Command (run on your computer; replace the angle-bracket values)
Get the host/user from the dashboard "Connect" panel (session pooler or direct). Then:
```
pg_dump --version                      # must report 17 or higher
pg_dump "host=<HOST> port=5432 dbname=postgres user=<USER> sslmode=require" \
        --schema-only --schema=public --no-owner \
        --file=prod_public_schema_only.sql
```
You will be prompted for the password (do not put it on the command line). Notes:
- `--schema-only` guarantees no table rows. `--no-owner` removes ownership statements (the dev project has its own roles). Privileges (GRANT/REVOKE) are **kept on purpose** (they are in the audit scope).
- `--schema=public` does not dump extensions, `storage`, `cron`, `vault` or `extensions` schemas. Those are covered from the 3.1-B snapshot (extensions list, cron metadata, bucket config) and are listed in `SCHEMA_EXCLUSIONS.md`.
- Whether `ALTER DEFAULT PRIVILEGES` for roles other than schema `public` appear is **not verified**; the completeness check will show it.

## 5. Owner self-check before sending (local, no secrets involved)
```
sha256sum prod_public_schema_only.sql          # send this hash with the file
wc -c prod_public_schema_only.sql
grep -c -E '^(COPY|INSERT) ' prod_public_schema_only.sql      # must print 0
grep -n -i -E 'eyJ|PRIVATE KEY|xkeysib|sb_secret|password' prod_public_schema_only.sql | head   # expected: nothing secret-looking
```
Then attach the file to the chat. Do **not** edit it. Keep your own copy untouched.

## 6. What happens next (still no execution)
`tooling/phase-3-2e/dump_review.py` reads the file (never executes it), classifies every statement, compares it to the 3.1-B snapshot, and a human-readable review is written. Then 3.2-D `sanitize_schema.py` runs only after that review, only on a separate copy.

## 7. Stop conditions
If the file contains `COPY`/`INSERT` data, secret-like values, DROP/TRUNCATE, role/server statements, or cannot be parsed, the review stops and reports; nothing is accepted.
