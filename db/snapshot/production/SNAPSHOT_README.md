# Production snapshot (archival) — Supabase project pwqtvixjkpvyajqmfqpa

**ARCHIVAL REFERENCE ONLY. NOT MIGRATIONS. DO NOT APPLY TO ANY DATABASE.**
Taken 2026-11-30 by read-only catalog queries and read-only Edge Function retrieval. Server: PostgreSQL 17.12. Schema: `public`.
No data rows were read except catalog metadata. No secrets are included (see docs/phase-3-1b/VALIDATION_REPORT.md).

| Folder | Content | Status |
|---|---|---|
| 00_metadata | server version, schemas, functions_manifest.json (signature, language, volatility, security mode, search_path config, owner, ACL, length, md5), migration_history.txt | complete |
| 01_extensions | 7 extensions with versions | complete |
| 02_tables | 27 tables + 2 sequences, 222 columns (types, NOT NULL, defaults, generated/identity) as descriptive text | complete (descriptive; not CREATE statements) |
| 03_constraints_indexes | 66 constraints (pg_get_constraintdef), 55 indexes (pg_indexes.indexdef) | complete |
| 04_functions | 171 files, one per function (no overloads exist; file header carries the full signature) | complete, md5-verified |
| 05_triggers | 19 triggers (pg_get_triggerdef) | complete |
| 06_rls_policies | RLS flag per table; policies = 0 | complete |
| 07_permissions | table/sequence ACLs, schema and column privileges; function ACLs are in 04_functions headers and the manifest | complete |
| 08_default_acl | 27 default ACL rows (all schemas) | complete |
| 09_cron | 1 job (`sweep-stalled`, `7 * * * *`, active) | complete |
| 10_edge_functions | 6 deployed Edge Function sources (index.ts) | retrieved; see EXPORT_LIMITATIONS.md |

These files are archival text. They are outside any folder read by migration tooling (`supabase/migrations` does not exist in this repo; CI does not read `db/`).
Table definitions are reconstructed descriptions, not DDL; function definitions are exact `pg_get_functiondef()` output.
