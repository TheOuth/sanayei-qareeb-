# Plan to restore production definitions into organized repo SQL (not executed)

Constraint now: no direct DB connection here; only catalog queries via API. Full bodies can be exported via `pg_get_functiondef()` queries (read-only) or `supabase db dump --schema public` run by the owner/CI.

Proposed layout (new folder `db/`, separate PR):
- `db/00_extensions.sql`, `db/01_tables.sql`, `db/02_constraints_indexes.sql`, `db/03_functions/<name>.sql` (one file per function, `CREATE OR REPLACE`), `db/04_triggers.sql`, `db/05_rls.sql`, `db/06_grants.sql` (record CURRENT grants as-is), `db/07_cron.sql`, `db/08_seed_settings.sql` (no secrets).
- `supabase/functions/<name>/index.ts` for the 6 Edge Functions (download via `supabase functions download`).
- Mark old `supabase-v*.sql` as historical (move to `db/legacy/`), do not delete.
Steps: (1) export per-function DDL with pg_get_functiondef for all 171; (2) export tables/constraints/indexes/triggers; (3) diff against live in CI (nightly drift check); (4) only then Phase 3.2 changes (revokes, admin hardening) as new migrations on top.
