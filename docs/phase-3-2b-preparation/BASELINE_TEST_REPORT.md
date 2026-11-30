# Baseline test report (Phase 3.2-B preparation)

## Regression baseline on an isolated Supabase dev environment: **NOT EXECUTED**
No isolated dev environment exists and none was created (ENVIRONMENT_ISOLATION.md). Therefore: no pass/fail baseline exists for client browsing, provider/account flows, request lifecycle, notifications, reviews, reports/appeals, password reset/email, account deletion, commissions, admin panel, Edge Functions, trigger side effects or cron. **No claim is made that these pass.** The runner exists (`tests/phase-3-2b/regression/run_regression.py`), compiles, and its production-refusal guard was tested (`DEV_URL` pointing at the production ref exits with REFUSING; missing env exits with usage). Test accounts/data: none created anywhere.
Existing failures / environment differences for that baseline: unknown (not run).

## What WAS executed (local, disposable, no Supabase)
| Check | Result |
|---|---|
| Local PostgreSQL 16.15 mirror built from the archival snapshot (171 stub functions, 29 relations, exact ACLs, default ACLs) | built |
| Mirror vs live production capture (read-only `SELECT`): functions, relations, columns ACL, policies | identical (see DEV_SCHEMA_COMPARISON.md) |
| `run_local_tests.py`: stage apply/rollback/cumulative/default-ACL/functional/negative-control checks | **53 passed, 0 failed, 53 total** (`tests/phase-3-2b/local_test_results.txt`) |
| `run_regression.py` syntax check and safety guard | passed |

## Observations from the baseline of privilege state (production, read-only)
- Production hash of (function name | ACL | definition md5) over all 171 functions: `decabfab031dd20f9ca6d41e80b2cb58` — equal to the 3.1-B snapshot and to the 3.2-A check (production unchanged); 12 relations with anon grants; 27 default ACL rows; 0 objects owned by non-`postgres`.

## Not tested / limitations
Everything that requires Supabase services (PostgREST, pg_net, pg_cron, Edge Functions, Storage, Brevo/FCM), real function bodies, triggers firing, data, PG17-specific behavior (local is 16), and Docker-based local Supabase (daemon unavailable).
