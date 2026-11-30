# Privilege test harness (Phase 3.2-B preparation)

Status: built and **executed on the disposable local mirror** (53/53 checks passed). Not run on a Supabase dev database (none exists). Not run against production except for the single read-only capture `SELECT`.

## Components (`tests/phase-3-2b/`)
- `privilege/capture.sql` — SELECT-only canonical capture, one JSON array. Records, for schema `public`: every function (owner, SECURITY mode, config/search_path, EXECUTE for anon/authenticated/service_role/PUBLIC, full sorted ACL), every relation (kind, owner, RLS, FORCE RLS, sorted ACL), column ACLs, policies, schema ACL, default ACLs (all schemas, per role/object type), triggers. Safe on production (no data, no secrets). ACL entries are sorted so re-ordering after REVOKE/GRANT cannot cause false diffs.
- `privilege/privilege_diff.py` — diffs two captures. With `--expected` it requires the differences to equal the expected file *exactly*: unexpected objects, unexpected fields, wrong values and missing expected changes all fail (exit 1). `--scope` limits object classes; `--ignore-maintain` hides the PG17-only privilege when comparing PG16 and PG17.
- `stages/generate_stages.py` — produces from the archival snapshot, for each stage, `*.apply.sql`, `*.rollback.sql` and `*.expected.json` (expected changes derived from the prior ACLs in the snapshot, independently of the apply SQL). Stages: 1a/1b/1c trigger functions (3+3+5), 2 helpers (9), 3 edge-only RPCs (2), 4a/4b/4c tables (3+3+4), 4d sequences (2), 5 default ACL.
- `local_mirror/build_mirror.py`, `rebuild.sh` — disposable local PostgreSQL mirror (stub functions, empty tables/sequences, exact production ACLs and default ACLs; refuses production targets).
- `run_local_tests.py` — executes the stage tests below on the mirror.

## How to use on a future dev DB (after owner approval)
1. `psql -f privilege/capture.sql > before.json` (prod snapshot equivalent on dev).
2. Apply a stage's `*.apply.sql`; capture `after.json`.
3. `python3 privilege/privilege_diff.py before.json after.json --expected stages/<stage>.expected.json` must say OK.
4. Run `run_regression.py`; compare with the baseline.
5. Rollback with `*.rollback.sql`, capture again, `privilege_diff.py before.json rolled.json` must say IDENTICAL.

## What the harness identifies
Intended changes (the named objects/roles only) and that **unrelated privileges remain unchanged**: the expected-file comparison fails on any extra or missing change in any function, relation, default ACL, policy, schema ACL or trigger. Negative controls proved it catches (a) an extra unrelated revoke and (b) a rollback that adds an extra privilege.
