# Reconstruction gap analysis (Phase 3.2-C — planning only)

Goal: decide what is already available to build a development database compatible with production, and what is still missing. **The archival snapshot (`db/snapshot/production/`) is not an executable or complete reconstruction package. Legacy repo SQL is not used.** No SQL was run on production in this phase; every statement below comes from existing local files.

## Inventory of available material
| Component | Available now | Quality | Missing / to verify | How it could be obtained (not done) |
|---|---|---|---|---|
| Functions (171) | Exact `pg_get_functiondef` text, one file each, signature in header, md5 verified against the database (3.1-B); no overloads | **Complete and verified** | Nothing for definitions. Five bodies hard-code the production Edge URL and one the production Storage URL (isolation issue, not a gap) | — |
| Tables / columns (27 + 2 sequences, 222 columns) | Descriptive text: names, types, NOT NULL, defaults, generated/identity | **Incomplete for DDL**: not CREATE statements | Table creation order, column collation, comments, storage parameters, sequence parameters (start/increment/min/max/cache/owned-by), identity options, unlogged/temp flags, owner of sequences | owner-run schema-only `pg_dump`, or additional read-only catalog queries (needs approval) |
| Constraints (66) | `pg_get_constraintdef` text (PK/FK/unique/check, FK actions included) | Good | Deferrable/validated flags are inside the definition; constraint-to-index ownership not separately listed | same |
| Indexes (55) | Full `indexdef` | Complete | none known | — |
| Triggers (19) | Full `pg_get_triggerdef`, enabled state | Complete | none known | — |
| RLS | Enabled flag on 27 tables, 0 policies | Complete for `public` | `FORCE ROW LEVEL SECURITY` = off (captured) | — |
| ACLs | Relation ACLs, function ACLs (in headers/manifest), default ACLs (27 rows), schema `public` privileges, column ACLs (none) | Complete for `public` | Role definitions/memberships of platform roles (created by Supabase in any project) | — |
| Extensions | 7 with versions (pg_cron 1.6.4, pg_net 0.20.4, pg_stat_statements 1.11, pgcrypto 1.3, plpgsql, supabase_vault 0.3.2, uuid-ossp 1.1) on PostgreSQL 17.12 | Complete | Which extensions the app code truly needs in dev (pgcrypto/pg_net/pg_cron yes: used by functions); vault use unknown | — |
| Cron | 1 job `sweep-stalled`, `7 * * * *`, command `select public.sweep_stalled_requests()` | Complete | none | — |
| Storage | Bucket `avatars` (public); 0 policies on `storage.*` | Partial | bucket file-size limit and allowed MIME types not exported; existing objects (not needed) | read-only query of `storage.buckets` columns |
| Edge Functions (6) | Source `index.ts` for all 6; `verify_jwt=false`; env var **names** | Source **transcribed by Claude from the API response**; not byte-verified (bundle hash not recomputable) | Exact equality with deployed bundle; `import_map` none | owner runs `supabase functions download` and diffs |
| Seed/config data | Not exported by design. Setting keys referenced in function bodies (static): `commission_pct`, `commission_fixed`, `commission_text`, `commission_whatsapp`, `commission_account_no`, `commission_account_name`, `pay_methods`, `price_floor`, `price_cap`, `closed_states`, `min_build`, `latest_build`, `update_url`, `update_msg`, `support_email`, `support_whatsapp`, `legal_terms`, `legal_privacy`, `legal_updated`, `admin_code` | Key list is a static inference | Actual rows of `app_settings` (non-secret), the `services` catalog (categories, featured, tags — changed after the legacy SQL), `reserved_usernames`, `push_cfg` (secret: must NOT be copied) | read-only non-secret SELECT on production, or synthetic seeds written from the key list |
| Legacy repo SQL (`supabase*.sql`, 26 files) | Present | **Stale and diverged**: 36 functions differ, 92 are absent; production has 63 migrations vs 26 files; contains seed inserts for `services`/`app_settings` in v2, v4, v7 and `supabase.sql` that production later changed | — | **Must not be executed** |
| Migration history | 63 names/versions only | Names only | bodies not retrievable | — |
| Existing snapshot archive | `db/snapshot/production/` (3.1-B) | archival, not migrations | see rows above | — |

## What is missing to build a compatible dev database
1. **Executable table DDL** (the largest gap). Options: (R1) a schema-only dump taken by the owner from production, or (R2) generating `CREATE TABLE` from additional read-only catalog queries. Neither has been done.
2. **Sequence parameters** and ownership (only 2 sequences, but needed for exactness).
3. **Seed data** (non-secret): `app_settings` values, `services` catalog. Without `services`, most client RPCs return empty lists and the request flow cannot be exercised.
4. **Edge Function source verification** (byte-exactness).
5. **Storage bucket options**.
6. **Version matching**: production is PostgreSQL 17.12. A hosted dev project will get a current 17.x (compatibility [I]); a local Supabase image may be another major unless pinned [U].
7. **A structural comparison tool**: `privilege/capture.sql` (3.2-B) covers privileges/RLS/triggers shape only; a new read-only capture for columns, constraints, index definitions and function body md5 is needed so the dev DB can be proven equal to production (to be written, not written now).
8. **Platform service compatibility** check: PostgREST schema exposure (`public`), pg_net/pg_cron availability on the dev target, Storage and Edge runtime.

## What must never be copied
Production data rows (accounts, providers, requests, tokens, password hashes, FCM tokens, codes), `push_cfg` secret, `admin_code`, service-role/anon keys, Brevo key, Firebase service account.

## Verified vs needs extraction
- **Verified source material:** 171 function definitions; constraints, indexes, triggers, ACLs/default ACLs, extensions, cron, RLS flags (catalog exports, 3.1-B, unchanged per the hash check of 3.2-A/B).
- **Still to extract or verify:** executable table DDL, sequence parameters, bucket options, seed rows, Edge source byte-equality, PostgreSQL/image version alignment.
