# Rollback validation (Phase 3.2-B preparation)

Environment: **disposable local PostgreSQL 16.15 mirror** (not a Supabase environment). Nothing was applied or simulated on production. Mirror privilege state was verified identical to production's for functions/relations before testing (DEV_SCHEMA_COMPARISON.md). Full output: `tests/phase-3-2b/local_test_results.txt`.

| Stage | Objects | Apply changes only intended privileges | Rollback restores exact original state (no extra privileges) |
|---|---|---|---|
| 1a rate-limit triggers | 3 functions | PASS | PASS |
| 1b push triggers | 3 | PASS | PASS |
| 1c other triggers | 5 | PASS | PASS |
| 2 pure helpers | 9 | PASS | PASS |
| 3 edge-only RPCs | 2 | PASS | PASS |
| 4a secrets tables | 3 tables | PASS | PASS |
| 4b | 3 tables | PASS | PASS |
| 4c | 4 tables | PASS | PASS |
| 4d | 2 sequences | PASS | PASS |
| 1–4 cumulative | 34 objects | PASS (exactly 34 changed, nothing else) | PASS (reverse order) |
| 5 default ACL | 3 default-ACL rows (+1 global function row) | PASS | PASS |

Functional checks as real roles on the mirror: `anon` loses EXECUTE on a stage-1a function while keeping it on a function outside the stage; `anon` gets `permission denied` on `accounts` after stage 4a and, after rollback, again reads 0 rows (RLS deny-all) exactly like production today; unrelated tables unchanged.
Negative controls: an extra unrelated revoke and an over-granting rollback were both detected.

## Limitations (do not over-read)
- Validates GRANT/REVOKE/ALTER DEFAULT PRIVILEGES semantics and exact ACL restoration only; it does not prove application behavior, trigger firing with real bodies, pg_net/Edge behavior, or PostgREST.
- Rollbacks are compared as sorted ACL sets, not as byte-identical `aclitem[]` order or grantor records; grantor is the owner (`postgres`) in both directions.
- PG16 vs production PG17.
- Rollback of the real Supabase dev environment is still to be validated once it exists.

## CORRECTION to Phase 3.2-A (found by the default-ACL test)
3.2-A proposed revoking default privileges on functions from `anon, authenticated` only (in schema `public`). On the mirror that leaves **PUBLIC EXECUTE** on new functions (`=X/postgres`), so anon/authenticated could still execute new functions. The corrected stage 5 adds `ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;` (global, not schema-limited). With it, a new function has EXECUTE only for postgres and service_role; an explicit `GRANT EXECUTE ... TO anon, authenticated` in a migration still works. The rest of the proposal is unchanged.

## Default ACL validation (Step 6)
- Which roles create future objects (verified, production catalog): all 171 functions and all 29 relations in `public` are owned by `postgres` (0 owned by any other role); `service_role`/`anon`/`authenticated` have no CREATE on `public`; `supabase_admin` owns nothing in `public`. Migrations and the dashboard SQL editor run as `postgres` (inference from ownership). Therefore the relevant default-ACL entries are those `FOR ROLE postgres`; the `supabase_admin` rows in `public` are irrelevant to current objects.
- On the mirror (same default ACLs as production): before stage 5, a new function gets `=X/postgres` + anon + authenticated + service_role, a new table/sequence gets anon + authenticated + service_role. After corrected stage 5 (disposable objects, rolled back): new function — anon=false, authenticated=false, service_role=true; new table — anon SELECT=false, service_role=true; new sequence — anon USAGE=false; an explicit `GRANT EXECUTE` still works. Stage 5 rollback restored the exact default-ACL state. All PASS.
- Not applied to production. Production default ACL unchanged (27 rows).
