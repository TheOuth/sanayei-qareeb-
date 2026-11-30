# Validation report (Phase 3.2-A, read-only)

## What was executed
- Read-only catalog queries on production (`pg_proc`, `pg_class`, `pg_default_acl`, `pg_roles`, `pg_depend`, `pg_trigger`, `pg_publication_tables`, `cron.job`), one hash check after the pause, and `list`/`get` style reads. No GRANT/REVOKE/ALTER/CREATE/DROP/INSERT/UPDATE/DELETE/TRUNCATE ran; no deploy; no config change.
- Local static analysis (Python/grep) of: 171 function definitions in `db/snapshot/production/04_functions/`, `app/lib/**/*.dart`, `portal/*`, `admin.js`, `admin.html`, `db.js`, `app.js`, `common.js`, `index.html`, `sw.js`, `web_boot.html`, Edge Function snapshots, `.github/workflows/*`.
- One disclosed test: `select public.trg_rate_requests()` was run once to confirm that trigger functions cannot be called as RPCs. It failed at compile time with `0A000 trigger functions can only be called as triggers`, so no body statement ran. It is the only call of a production function by a test; no data changed.

## Verified (catalog)
- 171 functions, all owned by `postgres`; 149 DEFINER (all with `search_path`), 22 INVOKER (3 without search_path: `client_ip`, `tier_name_ar`, `tier_rank`).
- EXECUTE classes: 67 PUBLIC+anon+authenticated, 66 anon+authenticated (no PUBLIC), 38 restricted to owner+service_role.
- Categories (matrix): ADMIN 63 (62 anon-executable), INTERNAL 30, CLIENT-TOKEN 28, TRIGGER 18, CLIENT-ANON/CRED 11, PUBLIC-READ 10, PURE-HELPER 9, EDGE-ONLY 2.
- Tables: 27, RLS on all, 0 policies; 10 tables + 2 sequences carry anon/authenticated grants (12 relations); 27 default ACL rows; 0 column ACLs; realtime publication has 0 tables.
- No public function is used by a column default, constraint, index, policy, view or rule; only 18 functions are bound to triggers; 1 cron job.
- **Production unchanged since the 3.1-B snapshot:** after the pause the SHA of (name | proacl | function-definition md5) for all 171 functions is `decabfab031dd20f9ca6d41e80b2cb58`, identical to the value recomputed from the snapshot manifest; relation grants (12) and default ACL rows (27) also unchanged.

## Static analysis (not proof)
- Caller maps (app 42, portal 6, db.js 85, Edge 8 distinct RPCs), no direct `/rest/v1/<table>` use, no dynamic SQL, helper/trigger dependency graph, per-function authorization heuristics, "authz_sufficient" judgments.
- Absence of a source match was never used as proof that a function is unused.

## Unverified / cannot be established here
1. Fire-time EXECUTE behavior of trigger functions (needs a dev branch).
2. Whether any real traffic hits the 10 tables, the 2 sequences, the trigger functions, helpers or the 2 edge-only RPCs (API logs not queried).
3. Old installed APK builds, cached site/admin JS, third-party tools.
4. Platform rate limits and request-body logging for the admin code; brute-force feasibility (not tested: attack simulation out of scope).
5. Live behavior of RLS for anon REST requests (not exercised).
6. Non-`public` schemas and Storage bucket settings.
7. Authorization sufficiency is a code-reading heuristic, not a penetration test; some token/anon-id checks (static long-lived tokens, anon id as bearer) are noted as design risks.

## Outcome
No change classified SAFE CANDIDATE. 22 functions + 10 tables + 2 sequences + default ACL = NEEDS TESTING; the 111 functions (62 anon-executable admin + 49 client-facing) = DO NOT CHANGE YET; 38 are already restricted (no change).
