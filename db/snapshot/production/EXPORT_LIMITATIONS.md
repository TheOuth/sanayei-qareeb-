# Export limitations (stated, not guessed)

Verified facts and limitations are separated below.

## Method
Read-only SQL through the Supabase API (catalog queries / `pg_get_functiondef`) and read-only `get_edge_function`. `pg_dump` / `supabase db dump` were NOT used (no direct DB connection or CLI access in this environment). Therefore this is a catalog-level export, **not** a pg_dump.

## Limitations
1. **Tables are not exported as CREATE TABLE.** Columns, constraints, indexes, triggers are exported from catalogs as descriptive text. Table/column comments, storage parameters, statistics targets, partitioning, tablespaces and ownership-of-columns were not captured. (Column-level ACLs checked: none.)
2. **Only schema `public` is exported in full.** Schemas `auth`, `storage`, `realtime`, `graphql*`, `vault`, `extensions`, `cron` internals are Supabase-managed and not exported. Storage bucket definitions/policies (e.g. `avatars`) and `storage.objects` policies were not exported.
3. **Verified by count (2026-11-30):** `public` has 0 views/materialized views/foreign tables/partitioned tables and 0 custom types (enum/domain/composite). **Not exported (exist):** 1 publication and 6 event triggers (names/definitions not exported; presumed Supabase-managed, UNVERIFIED), and 1 Storage bucket `avatars` (public=true) with 0 policies on `storage.*` (bucket settings such as size/mime limits not exported).
4. **Role definitions/grants between roles, and pg_cron job history, are not exported.** Cron: one job exported; command text contains no secrets.
5. **Secrets/settings values are not exported:** `app_settings` rows (including the admin code and the push secret), Vault secrets, Edge Function environment values. Only variable NAMES are listed.
6. **Edge Functions: source verification.** Sources were retrieved via the supported `get_edge_function` API for all 6 deployed functions. The API returns a SHA-256 of the *compiled bundle* (`ezbr_sha256`), which cannot be recomputed from `index.ts` here, so byte-for-byte equality with the deployed bundle is **not independently verifiable**. The files were transcribed from the API response into the repo by the assistant (no direct file download path exists); a manual re-check of escapes (regexes, template literals) was done but a transcription error cannot be fully excluded. Recommended: the owner runs `supabase functions download <name>` and diffs.
7. **Migration history** is exported as names/versions only (`list_migrations`); migration SQL bodies are not retrievable here.
8. **Function grants:** effective EXECUTE for anon/authenticated/PUBLIC is derivable from `proacl` in each header; `NULL` proacl means default ACL.
9. Snapshot reflects one point in time (2026-11-30); production can drift afterwards.
