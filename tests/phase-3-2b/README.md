# Phase 3.2-B preparation — test assets (NOT migrations, NOT authorized to run on production)

Everything here is preparation. Nothing in this folder may be applied to production without explicit owner approval.
- `privilege/capture.sql` — READ-ONLY (SELECT only) canonical capture of privileges. Safe to run on any database.
- `privilege/privilege_diff.py` — compares two captures against an expected-changes file.
- `stages/*.apply.sql` / `*.rollback.sql` — the proposed 3.2-B stages and their rollbacks. **Run only on a disposable/dev database.**
- `regression/run_regression.py` — REST regression runner; refuses to run against the production project ref.
- `local_mirror/` — builds a disposable local PostgreSQL mirror (stub functions + tables with production ACLs) used to validate the harness, rollbacks and default-ACL behavior.
