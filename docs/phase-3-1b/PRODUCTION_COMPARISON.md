# Production snapshot vs repository SQL (2026-11-30)

Method: for each of the 171 production functions, the function body (text between the dollar quotes of `pg_get_functiondef`) was normalized (whitespace removed, lowercased) and hashed, then compared with the hash of the LAST definition of the same name found in the repo `supabase*.sql` files (`supabase.sql`, `supabase-v2..v27.sql`). Overloads: none in production (171 unique names = 171 signatures); the repo was compared by name only.
Header-level attributes (security mode, search_path, language, ownership, grants) are NOT part of the comparison: repo files were not parsed for them, so those differences are **not assessed**.

| Class | Count | Notes |
|---|---|---|
| Exact match (normalized body) | 43 | listed in docs/prod-snapshot/FUNCTIONS.md §A |
| Differences (name in both, body differs) | 36 | §B; repo definition is stale or earlier version |
| Production-only | 92 | §C |
| Repository-only | 0 | no function in repo SQL is absent from production |
| Cannot be compared reliably | 0 functions; but see caveats | |

Caveats (limitations of the comparison):
- 66 function names are defined more than once across repo files (successive redefinitions). Only the last definition (by file order v-number, not by git history) was used; a mis-ordered file would misclassify.
- Normalization ignores whitespace/case only; comments and string literals are compared. A "difference" may be comment-only or cosmetic; a "match" only covers the body.
- Non-function objects (tables, constraints, indexes, triggers, policies, grants) were not compared automatically with repo SQL in this phase: repo files are cumulative ALTER-style scripts and cannot be reliably replayed or diffed here without applying them. Status: **not compared (UNVERIFIED)**.

## Migration history discrepancies (verified)
- Production has 63 applied migrations (00_metadata/migration_history.txt).
- Repo has 26 SQL files: `supabase.sql`, v2–v22, v24–v27 (no v23 file).
- Production migrations with no repo file: v23 (`..._v23_two_sided_completion...`, `v23b`), v19b, v22b, v24b, v3b, `fix_helper_function_search_path`, `admin_code_throttle`, `provider_flag_hours_and_set_hours`, v28–v29 and everything after (`price_limits_v27` … `job_count_counts_all_confirmed`, ~28 migrations), including all unified-account, issue-report, ban/appeal-era follow-ups.
- Name collision: production `v27_notif_per_item_read` vs `price_limits_v27`; repo `supabase-v27.sql` content was not matched to a specific migration by content (UNVERIFIED mapping).
- Version numbering differs: production uses timestamps (2026112…); repo uses v-numbers.

## Edge Functions
- 6 deployed; 0 sources existed in repo before this phase. Snapshot copies now in `db/snapshot/production/10_edge_functions/` (see EXPORT_LIMITATIONS.md §6 for verification limits).

## Inspection of dependencies on the existing SQL files (Step 5)
- No CI workflow references the SQL files (`.github/workflows/build-flutter.yml` and `keepalive.yml`: no `supabase*.sql` usage; keepalive only calls RPC `list_services`).
- No `supabase/migrations` directory and no migration tooling config in the repo.
- Textual references to the filenames exist only in `README.md` (documentation) and `docs/prod-snapshot/RESTORATION_PLAN.md`.
- Git history: last change to any `supabase*.sql` was 2026-11-26 (commit 34a361b); later schema changes were applied directly via Supabase migrations and never committed.
- Files were NOT deleted, renamed, moved or rewritten. Future migration proposal: keep them as `db/legacy/` (history) and add `db/baseline` + new migrations after owner review; not performed.
