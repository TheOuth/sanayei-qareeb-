# Phase 3.1 — Production snapshot (read-only documentation)

Taken: 2026-11-29 from Supabase project `pwqtvixjkpvyajqmfqpa` using read-only SQL (catalog queries only).
**Nothing was changed in production, the app, the admin, or the Edge Functions. Nothing here is applied anywhere.**

## Totals (production, schema `public`)
| Item | Count |
|---|---|
| Functions | 171 (156 SECURITY DEFINER-style counted in FUNCTIONS.md; 10+ INVOKER) |
| Tables | 27 (RLS enabled on all 27, **0 policies**) |
| Columns | 222 |
| Constraints | 66 |
| Indexes | 55 |
| Triggers | 19 |
| Edge Functions | 6 (no sources in repo) |
| RPCs called by app/portal/admin | 108 — all 108 exist live; 55 of them are not in repo SQL |

## Repo vs production (functions)
| Status | Count |
|---|---|
| Match (normalized body md5) | 43 |
| Conflict (exists in both, bodies differ) | 36 |
| Missing in repo (live only) | 92 |
| Repo only (not live) | 0 |

Note: an earlier pass gave 44/35; the one-function difference comes from whitespace/case normalization. The list in FUNCTIONS.md is from the later pass. Treat the exact split match/conflict as ±1 until sources are exported with pg_dump.

## Files
- FUNCTIONS.md — per-status lists and privilege notes
- RISKS.md — dangerous / conflicting items (documented, not fixed)
- RESTORATION_PLAN.md — how to bring production definitions into organized repo SQL

## Not verifiable from this environment (stated, not guessed)
- Exact full function bodies as files: no direct DB connection (pg_dump unavailable); only catalog queries via the Supabase API.
- Edge Function source for the 6 deployed functions in repo (only the deployed versions exist at Supabase).
- Whether repo SQL files were actually applied in order historically (migration history differs from repo files).
- Supabase dashboard-level settings (Auth, network restrictions, secrets values, backups).
