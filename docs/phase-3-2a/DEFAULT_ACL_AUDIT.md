# Default ACL audit (Phase 3.2-A, read-only)

Source: `pg_default_acl`, 27 rows (`db/snapshot/production/08_default_acl/default_acl.txt`). Nothing was changed.

## Verified facts
- Default ACLs only affect objects created in the future by the named role in the named schema; they do not alter existing objects.
- In schema `public`, role `postgres` (the owner of every table, sequence and function in `public`; VERIFIED) has defaults that grant **anon, authenticated and service_role** full privileges on every new table (`arwdDxtm`), sequence (`rwU`) and function (`X`). `supabase_admin` has identical defaults in `public` but owns no objects there.
- The function default contains no PUBLIC entry, so new functions get EXECUTE for postgres/anon/authenticated/service_role but not PUBLIC. 67 older functions carry an explicit PUBLIC EXECUTE (created before that default or by the platform default); 66 carry anon+authenticated; 38 are restricted to postgres+service_role (explicit REVOKEs applied earlier; the migration that applied them could not be identified because migration bodies are not retrievable here).
- Consequence (inference, consistent with the data): the 10 tables and 2 sequences that carry anon/authenticated grants are the objects created after the earlier manual REVOKEs and therefore inherited these defaults; the other 17 tables had them revoked by hand. Every new migration that creates a table or function silently re-opens the exposure.
- Other schemas (storage, auth, realtime, graphql*, extensions, cron) show Supabase platform defaults; changing them is out of scope and risky.

## All 27 entries
| # | Role | Schema | Object type | ACL | Effect on anon/authenticated/PUBLIC | Decision |
|---|---|---|---|---|---|---|
| 1 | postgres | public | tables | `{postgres=arwdDxtm/postgres,anon=arwdDxtm/postgres,authenticated=arwdDxtm/postgres,service_role=arwdDxtm/postgres}` | **grants anon/authenticated on every new table in public** | PROPOSE REVOKE for anon,authenticated |
| 2 | postgres | public | functions | `{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` | **grants anon/authenticated on every new function in public** | PROPOSE REVOKE for anon,authenticated |
| 3 | postgres | public | sequences | `{postgres=rwU/postgres,anon=rwU/postgres,authenticated=rwU/postgres,service_role=rwU/postgres}` | **grants anon/authenticated on every new sequence in public** | PROPOSE REVOKE for anon,authenticated |
| 4 | supabase_admin | public | sequences | `{postgres=rwU/supabase_admin,anon=rwU/supabase_admin,authenticated=rwU/supabase_admin,service_role=rwU/supabase_admin}` | **grants anon/authenticated on every new sequence in public** | platform-managed; no objects in public are owned by supabase_admin (verified owners) → low relevance; leave |
| 5 | supabase_admin | public | tables | `{postgres=arwdDxtm/supabase_admin,anon=arwdDxtm/supabase_admin,authenticated=arwdDxtm/supabase_admin,service_role=arwdDxtm/supabase_admin}` | **grants anon/authenticated on every new table in public** | platform-managed; no objects in public are owned by supabase_admin (verified owners) → low relevance; leave |
| 6 | supabase_admin | public | functions | `{postgres=X/supabase_admin,anon=X/supabase_admin,authenticated=X/supabase_admin,service_role=X/supabase_admin}` | **grants anon/authenticated on every new function in public** | platform-managed; no objects in public are owned by supabase_admin (verified owners) → low relevance; leave |
| 7 | postgres | storage | tables | `{postgres=arwdDxtm/postgres,anon=arwdDxtm/postgres,authenticated=arwdDxtm/postgres,service_role=arwdDxtm/postgres}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 8 | postgres | storage | functions | `{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 9 | postgres | storage | sequences | `{postgres=rwU/postgres,anon=rwU/postgres,authenticated=rwU/postgres,service_role=rwU/postgres}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 10 | supabase_auth_admin | auth | tables | `{postgres=arwdDxtm/supabase_auth_admin,dashboard_user=arwdDxtm/supabase_auth_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 11 | supabase_auth_admin | auth | sequences | `{postgres=rwU/supabase_auth_admin,dashboard_user=rwU/supabase_auth_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 12 | supabase_auth_admin | auth | functions | `{postgres=X/supabase_auth_admin,dashboard_user=X/supabase_auth_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 13 | supabase_admin | graphql_public | sequences | `{postgres=rwU/supabase_admin,anon=rwU/supabase_admin,authenticated=rwU/supabase_admin,service_role=rwU/supabase_admin}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 14 | supabase_admin | graphql_public | tables | `{postgres=arwdDxtm/supabase_admin,anon=arwdDxtm/supabase_admin,authenticated=arwdDxtm/supabase_admin,service_role=arwdDxtm/supabase_admin}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 15 | supabase_admin | graphql_public | functions | `{postgres=X/supabase_admin,anon=X/supabase_admin,authenticated=X/supabase_admin,service_role=X/supabase_admin}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 16 | supabase_admin | extensions | tables | `{postgres=a*r*w*d*D*x*t*m*/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 17 | supabase_admin | extensions | functions | `{postgres=X*/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 18 | supabase_admin | extensions | sequences | `{postgres=r*w*U*/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 19 | supabase_admin | graphql | tables | `{postgres=arwdDxtm/supabase_admin,anon=arwdDxtm/supabase_admin,authenticated=arwdDxtm/supabase_admin,service_role=arwdDxtm/supabase_admin}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 20 | supabase_admin | graphql | functions | `{postgres=X/supabase_admin,anon=X/supabase_admin,authenticated=X/supabase_admin,service_role=X/supabase_admin}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 21 | supabase_admin | graphql | sequences | `{postgres=rwU/supabase_admin,anon=rwU/supabase_admin,authenticated=rwU/supabase_admin,service_role=rwU/supabase_admin}` | anon/authenticated/PUBLIC: anon/authenticated | out of scope: Supabase-managed schema; do not change |
| 22 | supabase_admin | realtime | sequences | `{postgres=rwU/supabase_admin,dashboard_user=rwU/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 23 | supabase_admin | realtime | functions | `{postgres=X/supabase_admin,dashboard_user=X/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 24 | supabase_admin | realtime | tables | `{postgres=a*r*wdDxtm/supabase_admin,dashboard_user=arwdDxtm/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 25 | supabase_admin | cron | sequences | `{postgres=r*w*U*/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 26 | supabase_admin | cron | tables | `{postgres=a*r*w*d*D*x*t*m*/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |
| 27 | supabase_admin | cron | functions | `{postgres=X*/supabase_admin}` | anon/authenticated/PUBLIC: none | out of scope: Supabase-managed schema; do not change |

## Does existing functionality depend on these defaults?
- **Existing objects: no.** Defaults do not apply retroactively; production behavior is determined by each object's own ACL.
- **Future migrations: yes, by habit.** Inferred (not verifiable without migration bodies): recent client RPCs (e.g. `submit_issue`, `account_*`) have the `anon,authenticated,service_role` ACL shape that the default produces, so they likely obtained anon EXECUTE from it rather than from an explicit GRANT. After a change, every migration that adds a client-callable RPC must contain an explicit `GRANT EXECUTE ON FUNCTION ... TO anon, authenticated;` and every admin-facing RPC must be a deliberate decision. This is a process change; it is the main regression risk of changing defaults (a new RPC would be created "closed" and the client call would fail with 404/permission denied).

## Proposed safer configuration (NOT applied; for review)
```sql
-- for objects created by postgres in schema public
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES    FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
-- service_role and postgres keep their defaults. New client RPCs then require an explicit GRANT in the same migration.
```
Classification: **NEEDS TESTING** (affects only future objects; test by creating a throwaway table/function on a development branch and confirming the ACLs, then confirming a migration with explicit GRANT works). Rollback: `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;` (and SEQUENCES / FUNCTIONS equivalently), restoring the exact archived entries. Sequence relative to other work: apply AFTER the existing-object revokes (so no new object slips in between) but it is independent of them.
Not proposed: changes to `supabase_admin` entries or to other schemas.
