# Snapshot validation report (2026-11-30)

## Verified (executed checks)
| Check | Result |
|---|---|
| Function inventory completeness | 171 production functions (`pg_proc`, schema public) → 171 files, 171 unique (name, argument-type) signatures; 0 missing, 0 extra |
| Overloads | none exist in production (171 names = 171 signatures); file naming supports overloads via a hash suffix if any appear |
| Truncation | every function definition re-hashed from the written file: md5 and character length equal the values computed in-database by `md5(pg_get_functiondef(oid))` / `length(...)` for 171/171 |
| Function attributes captured | argument types, return type, language (plpgsql/sql), volatility, security mode (149 DEFINER, 22 INVOKER), proconfig (all 149 DEFINER have search_path set; 3 INVOKER have none), owner, proacl |
| Tables / columns | 27 tables + 2 sequences; 222 columns |
| Constraints / indexes / triggers | 66 / 55 / 19 exported (counts equal earlier Phase 3.1 inventory) |
| RLS | enabled on all 27 tables; policies = 0 (exported) |
| Grants / default ACL | table & sequence ACLs, schema USAGE/CREATE, column ACLs (none), 27 default-ACL rows exported |
| Extensions / cron | 7 extensions; 1 cron job |
| Edge Functions | 6 of 6 deployed sources retrieved; verification against deployed bundle not possible (see limitations) |
| Secret scan | patterns run over all files under db/snapshot/production: JWT (`eyJ…`), PEM private keys, Brevo keys (`xkeysib-`), `sk-`/`sb_secret_` keys, quoted credential literals, `Bearer` tokens, 32+ hex strings. Result: no secrets found. The only 32-hex strings are the md5 values written in headers/manifest; URLs found are the public project URL (function URL for send-push and avatars public path). No values of `app_settings`, Vault or env variables were read or exported |
| Difference vs Phase 3.1 inventory | counts identical (171 functions, 27 tables, 222 columns, 66 constraints, 55 indexes, 19 triggers, 0 policies, 6 edge functions). Match/diff split 43/36/92 confirms the later Phase 3.1 pass (earlier 44/35 figure was a normalization artefact) |

## Not verified / limitations
- Not a pg_dump: table DDL is descriptive, not executable DDL; non-`public` schemas, storage policies/bucket options, publication and event-trigger definitions not exported (EXPORT_LIMITATIONS.md).
- Edge Function sources: transcribed from the API response; no byte-level verification possible.
- Non-function objects were not compared with the repo SQL.
- Whether the function bodies contain secrets in a form not matched by the patterns above cannot be excluded; manual review of the admin/push functions showed references only to table lookups and the `push_secret_for_function()` RPC.

## Production safety
Only SELECT/catalog queries, `list_migrations`, `list_edge_functions`, `get_edge_function` were executed. No DDL/DML, no deploy, no secret/cron/auth changes.
