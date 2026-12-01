# Schema completeness report (Phase 3.2-E)

**Status: NOT PERFORMED — no export file to compare. The export cannot be called complete.**

Reference (3.1-B snapshot, verified loadable by `dump_review.py`): functions 171, tables 27, columns 222, sequences 2, indexes 55, constraints 66, triggers 19, RLS tables 27, extensions 7.

Comparison categories to be filled from `dump_review.py` output: tables, columns, constraints, indexes, sequences, functions (overloads: none in production), function bodies, triggers, RLS, grants, default ACLs, extensions. For each: missing / extra / unexplained. Grants and default ACLs require manual or extended comparison (see validation gaps). Extensions are expected to be absent from a `--schema=public` dump and are covered by the snapshot.
