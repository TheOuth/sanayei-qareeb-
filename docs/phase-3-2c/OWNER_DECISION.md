# Owner decision (Phase 3.2-C)

## Recommendation
**Option B: create a second Supabase project on the Free plan** and use it as the isolated development environment (with the local PostgreSQL mirror from 3.2-B kept for fast privilege checks).

Why: it is the only option that is isolated (own URL, keys, Storage, Edge secrets), can run the real stack needed to test pg_net, triggers, cron and the six Edge Functions, can be driven from this sandbox, and is expected to cost $0. Local Docker needs a computer and tooling that this sandbox does not have and that the owner may not have.

## Potential costs
| Option | Expected cost | Note |
|---|---|---|
| B second project (Free) | **$0 expected** | Free plan: limit of 2 active projects (production uses 1). The real cost is shown by the project-creation confirmation before anything is created; the slot availability for this account was not verified |
| C local Docker | $0 | needs the owner's computer, Docker, disk/RAM |
| A branch | Pro $25/month + ~$0.01344/hour per branch (~$9.68/month if kept on 24/7) | not recommended now |
No cost has been incurred in this phase.

## Important finding for the owner
The pricing page lists **automatic backups as "Not included" on the Free plan**. If that applies to this project, production has no restore point apart from manual exports. Before any production privilege migration (later phase), the owner should take a manual export of the production schema (and data if desired). Upgrading to Pro would add backups but is a separate decision.

## Requirements
- For B: a free project slot in the Supabase account; a database password for the dev project that the owner creates and keeps (this session never needs the production password).
- To load the schema: **R1** (preferred) — the owner runs a schema-only `pg_dump` of production schema `public` on a computer with pg_dump 17 and shares the file (no data); **or R2** — approve read-only catalog and non-secret seed SELECTs on production so Claude can reconstruct the DDL (no secrets, no user data).
- Dev-only secrets: Brevo and Firebase stay **unset** in dev (emails/pushes impossible by design). Real delivery tests, if ever wanted, need separate Brevo/Firebase test credentials and a separate approval.

## Approvals needed from the owner (each explicit and separate)
1. Choose the option (recommended: B).
2. Approve creating the dev project **after seeing the cost confirmation** (nothing is created without this).
3. Choose the schema path: R1 (owner provides a schema-only dump) or R2 (approve read-only SELECTs on production catalogs and non-secret seed tables).
4. Approve building and reviewing the Step 1 tooling (`structure_capture`, `sanitize_schema`, `isolation_check`, `seed_synthetic`) — scripts only.
5. Approve deploying the 6 Edge Functions to the **dev project only**, with Brevo/Firebase unset.
6. Approve the corrected Stage 5 default-ACL change (also revoke from PUBLIC) for dev testing, and later, separately, any production migration.
7. Confirm that a manual production export exists before any production privilege migration.

## What stays forbidden until approved
Creating a project/branch, upgrading the plan, any SQL on production, deploying Edge Functions, changing secrets, applying migrations, modifying app code, merging into main.
