# Schema source review (Phase 3.2-E)

**Status: NOT PERFORMED — the owner has not provided the schema-only export. No review result is fabricated.**

| Item | Value |
|---|---|
| Original file SHA-256 | pending |
| Review copy SHA-256 | pending |
| Statements classified | pending |
| Production references / external URLs | pending |
| Secret-like patterns | pending |
| Unsafe statements | pending |
| Sanitization changes | none (none allowed before human review) |
| Unresolved risks | see `SCHEMA_SECURITY_REVIEW.md` |

Expectations to verify once the file arrives (from the 3.1-B snapshot, not from the export): 27 tables, 222 columns, 2 sequences, 66 constraints, 55 indexes, 19 triggers, 171 functions (149 SECURITY DEFINER), RLS enabled on 27 tables with 0 policies, 7 extensions (outside a `public` dump).
