# Limitations (Phase 3.2-D) — stated plainly

- **Not tested against Supabase hosted services.** Tests used local PostgreSQL 16.15 with minimal synthetic tables and stub roles (anon/authenticated/service_role). Production is PostgreSQL 17.12. Not exercised: pg_cron and pg_net (absent locally; guarded paths tested only for the "not installed" branch), `storage.buckets` column layout (absent locally; the "present" branch of capture bucket and check 11 is untested), PostgREST, Auth, Edge Functions, the real 171-function/27-table schema.
- The structure_capture on the real production schema was not run in this phase (prohibited); its output size (~220 KB) and behavior on production objects are therefore unverified here.
- PG16 vs PG17 catalog differences could alter `pg_get_functiondef`/`pg_get_constraintdef` text; the diff flags major-version differences, but formatting differences across majors are possible.
- Sanitizer is pattern based (see Security Review, residual risk 1). It only handles files; it does not rebuild the schema. Producing a schema source (owner-run schema-only pg_dump, or catalog reconstruction) is still undecided and not part of this phase.
- Tables/indexes/triggers are not covered by the sanitizer's URL substitution beyond the hazard functions; the 171 function files are the tested corpus.
- isolation_check checks 12–14 are manual. Check 2's volume heuristic gives WARN, not proof.
- seed_synthetic.sql was tested only against a minimal local schema, not the real tables (columns of services etc. assumed from the snapshot).
- Information not extractable from the repository/snapshot (cron command text, Edge env values, secret values, real table DDL beyond catalog metadata) is intentionally not captured and is not guessed.
