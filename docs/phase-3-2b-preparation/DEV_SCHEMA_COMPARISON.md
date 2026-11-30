# Dev schema comparison (Phase 3.2-B preparation)

## Supabase dev database vs production snapshot: NOT PERFORMED
No isolated Supabase development database exists (see ENVIRONMENT_ISOLATION.md), so the required comparison of functions, tables, triggers, RLS, permissions and default ACL against the production snapshot could not be made. No privilege testing may be done against a mismatched environment. **Proposed method to align a future dev DB safely:** (1) create the dev environment after owner approval; (2) do NOT rebuild from the legacy `supabase-v*.sql`; apply the archival snapshot through a reviewed, dev-only process (or create a branch/restore from backup), then (3) run `tests/phase-3-2b/privilege/capture.sql` on both and compare with `privilege_diff.py` (identical function/table/trigger/RLS/default-ACL keys expected); (4) neutralize the production push URL/secret (isolation risk) before any flow test.

## What WAS compared: local mirror vs production (privilege shape only)
The local mirror (`tests/phase-3-2b/local_mirror/`) was generated from the archival snapshot and compared with a live read-only capture of production (same `capture.sql`, run on both):
| Scope | Result |
|---|---|
| 171 functions: name, argument types, owner, SECURITY mode, search_path config, EXECUTE for anon/authenticated/service_role/PUBLIC, full ACL | **identical** |
| 29 relations (27 tables + 2 sequences): owner, RLS flags, ACL | **identical** (ignoring MAINTAIN) |
| Column ACLs, RLS policies (0) | identical (none) |
| Default ACL rows for `postgres`/`public` (r, S, f) | same grantees; differ only by PG17-only `MAINTAIN` privilege and the owner's own entry shape |
| Schema `public` ACL | same grantees (owner entry shape differs) |
| Default ACL rows of Supabase-managed schemas (storage, auth, realtime, graphql*, extensions, cron) and `supabase_admin` | not mirrored (out of scope) |
| 19 triggers | **not mirrored** (trigger definitions need real columns; stub tables have a single dummy column) |
| Function bodies, table columns/constraints/indexes, data | **not mirrored** — stubs only; the mirror proves privilege handling, not behavior |
Version difference: mirror PostgreSQL 16.15, production 17.12. `MAINTAIN` (table privilege `m`) exists only in 17; the harness has `--ignore-maintain` for this. Default-ACL and GRANT/REVOKE semantics used by the stages are the same in 16 and 17 (not re-verified on 17).
