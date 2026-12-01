# Schema source validation framework (Phase 3.2-E)

**Status: framework only. NO validation result exists because the export file has not been provided. Nothing below is a result.**

## Acceptance steps (all file-only; no database, no network)
1. Record SHA-256 and size of the original; store it read-only; never edit it.
2. Make a separate review copy; record its SHA-256 (must equal the original until a sanitization step is explicitly approved).
3. `python3 -I tooling/phase-3-2e/dump_review.py ORIGINAL.sql --snapshot db/snapshot/production --out REVIEW_DIR`
   - exit 1 ⇒ stop and report; exit 0 ⇒ continue to human review (REVIEW items still need a person).
4. Human review of every REVIEW finding (GRANT/REVOKE, URLs, production references, extensions, SELECT statements).
5. Only after approval: `sanitize_schema.py` on the copy (3.2-D), report kept; then `structure_diff.py` rules derived from its report.
6. Never execute the dump or the sanitized copy in this phase.

## What `dump_review.py` checks (tested on synthetic input: 9 tests pass)
Parses safely (quotes, dollar quotes, comments; unterminated ⇒ fatal), classifies every statement; BLOCKING: COPY/INSERT/UPDATE/DELETE/TRUNCATE/DROP, role/server-level statements, unknown statements, secret-like patterns (values never printed). REVIEW: production ref, any URL host, GRANT/REVOKE, default privileges, ownership, extensions, other SELECTs. Compares tables, columns, functions, triggers, indexes, constraints, sequences, extensions, RLS tables and function bodies against the 3.1-B snapshot; every missing/extra/different item is listed.

## Known gaps of the checker
- Function **overloads**: production has none (171 unique names), so matching is by name; overload detection is not implemented.
- Grants/ACLs and default ACLs are classified and counted, but **not compared item by item** with the snapshot (07_permissions, 08_default_acl) — this needs a human or a later extension. Not claimed as validated.
- Column types/defaults/nullability are not compared (names only).
- Function body comparison is whitespace-normalized text; `pg_dump` and `pg_get_functiondef` may format headers differently (only bodies are compared).
- Never run against a real dump yet; real-format surprises are possible.
