# Dev database restoration blueprint (Phase 3.2-C — plan only; nothing executed)

Applies to Option B (second Supabase project; recommended) and, with noted differences, Option C. **No production data is copied. Legacy `supabase*.sql` is never executed.** Every gate must pass before the next step; any failure stops the process.

## Source material status
Verified: 171 function definitions, constraints, indexes, triggers, RLS flags, ACLs/default ACLs, extensions, cron job (all in `db/snapshot/production/`). To be extracted or verified: executable table DDL, sequence parameters, bucket options, non-secret seed rows, Edge source equality (see RECONSTRUCTION_GAP_ANALYSIS.md).

## Reconstruction paths for the missing table DDL
| Path | What | Fidelity | Needs | Risk |
|---|---|---|---|---|
| **R1 (preferred)** | Owner runs a **schema-only** dump of production (`pg_dump --schema-only --no-owner` v17, or `supabase db dump`, which may need Docker [U]) limited to schema `public` (+ the bucket row if wanted), and shares the file. The file goes through the sanitize step (I-2) | highest (native DDL incl. sequences, defaults, ownership) | owner's computer with pg_dump 17 and the production DB password (stays with the owner) | low; read-only for production |
| **R2 (fallback)** | Claude generates `CREATE TABLE`/sequence DDL from additional **read-only** catalog queries on production (columns, defaults, identity, sequence params, collation, comments), plus the existing constraint/index/trigger/function exports | high but reconstructed; must be proven by the structural capture diff | explicit owner approval for read-only SELECT on production catalogs and the non-secret seed tables | low–medium (transcription risk mitigated by the diff gate) |
| R3 (rejected) | Execute legacy repo SQL | low (stale: 36 differ, 92 missing) | — | not allowed |

## Steps
**Step 0 – Approvals and prerequisites** (OWNER_DECISION.md): option, path, cost confirmation, backup of production.
**Step 1 – Tooling written and reviewed first (still no execution):**
- `structure_capture.sql` — read-only capture of columns/types/defaults, constraints, index definitions, triggers, function body md5, sequence params, extensions; runs on both production (read-only) and dev; `structure_diff.py` compares.
- `sanitize_schema.py` — replaces the production ref with the dev ref in function/Storage URLs, strips owner/role statements and any data, and fails if the production ref remains (Gate G1).
- `isolation_check.sql` — gates G1–G5 of EXTERNAL_CONNECTION_ISOLATION.md.
- `seed_synthetic.sql` — synthetic `services` catalog and `app_settings` (non-secret keys; dev-only `admin_code`).
**Step 2 – Create the dev project** (after approval; shows the real cost first). Record ref/URL only. Confirm ref ≠ production (G0). Enable the extensions that production has: `pgcrypto`, `pg_net`, `pg_cron`, `uuid-ossp` (and `pg_stat_statements`/`supabase_vault` only if the dump needs them). Check the dev PostgreSQL major version = 17 (G0b).
**Step 3 – Apply the sanitized schema in this order:** extensions → sequences → tables (FK dependency order) → constraints → indexes → all 171 functions (verbatim from the verified snapshot after sanitize) → triggers → enable RLS (27 tables, 0 policies) → ACLs and default ACLs as captured (no change to privileges in this phase) → bucket `avatars` (public) → **no cron job**.
**Step 4 – Isolation gates** (G1–G5). Stop on any failure.
**Step 5 – Structural proof:** run `structure_capture.sql` on dev and on production (read-only) and `structure_diff.py`; run `privilege/capture.sql` + `privilege_diff.py` from 3.2-B; expected: identical except sanitized URLs. Record function md5 comparison (only the 6 sanitized functions may differ, and only by the ref).
**Step 6 – Seeds:** synthetic data only (`seed_synthetic.sql`). Verify RPCs `list_services`, `app_config`, `legal_texts` return data.
**Step 7 – Edge Functions (dev only):** deploy the 6 sources to the dev project (never to production), verify `verify_jwt=false` as in production, set only dev-safe secrets (Brevo and Firebase unset). Optionally compare with the owner's `supabase functions download` of production.
**Step 8 – Baseline:** run `run_regression.py` (3.2-B) against dev; record pass/fail honestly, including expected `503 not_configured` for email/push paths.
**Step 9 – Only then** consider the Phase 3.2-B stage migrations on dev, each with its apply/rollback/expected files, and capture diffs.

## Compatibility checks
- PostgreSQL: production 17.12; dev must be 17.x; if Option C, pin `major_version = 17` in the CLI config [U] and verify with `select version()`.
- PostgREST exposes `public`; client calls are `/rest/v1/rpc/<fn>` only (no table REST) — verify via the regression runner.
- `MAINTAIN` table privilege exists in 17 (kept in ACL comparisons).
- pg_cron/pg_net: confirm present in dev (Option B yes on hosted [I]; Option C [U]).

## Rollback / recovery of the dev environment
Dev is disposable: delete and recreate the dev project (Option B) or `supabase db reset`/remove containers (Option C). Production is never part of the loop. If a gate fails, delete the dev project and restart from Step 2 with a corrected sanitize step.

## Time/effort (estimate, not commitment)
Tooling (Step 1) is the main work; project creation, load and baseline are short once the dump exists.

## Explicit non-goals
No production SQL, no migrations, no privilege changes, no app changes, no merge to main in this blueprint.
