# Development environment options (Phase 3.2-C — planning only)

Nothing was created, upgraded, deployed or executed against production in this phase. Facts below are marked: **[V]** verified from a source named in the text, **[I]** inferred, **[U]** unverified.

## Facts gathered
| Fact | Status | Source |
|---|---|---|
| Account has exactly 1 project (production, `pwqtvixjkpvyajqmfqpa`, eu-central-1, PostgreSQL 17.12), 0 branches, org plan **free** | [V] | Supabase API (3.2-B) |
| Free plan: "Limit of 2 active projects"; 500 MB database; 1 GB file storage; 5 GB egress; 500,000 Edge invocations; projects paused after 1 week of inactivity; automatic backups **not included**; database branching **not included** | [V] | supabase.com/pricing (fetched 2026-12-01) |
| Pro plan from $25/month with $10 compute credit; branching $0.01344 per branch per hour (≈ $9.68 per 30-day month if one branch runs continuously, lower if deleted after tests) | [V] | supabase.com/pricing |
| Local Supabase needs a container runtime (Docker Desktop / OrbStack / Podman / Rancher / colima) or an experimental native runtime (Linux, Apple silicon macOS); minimum resources not stated on the page; `supabase init` + `supabase start`; local services: Postgres, REST, Auth, Storage, Realtime, Edge Functions, Studio, Mailpit | [V] | Supabase CLI docs (fetched 2026-12-01) |
| Whether `pg_cron` and `pg_net` are available in the local stack | [U] | not stated by the fetched page |
| This sandbox: Docker CLI is installed, the Docker daemon is **not running** (`/var/run/docker.sock` missing), so local Supabase cannot be started here | [V] | `docker info` |
| Owner's own computer (OS, Docker availability, RAM) | [U] | not known |
| Production on the Free plan has no automatic backups, so no restore point exists besides manual exports | [V] per pricing page; [U] for this project's dashboard (not inspected) | pricing |

## Option B — second Supabase project (hosted, Free plan)
- **Cost:** expected $0 (Free plan allows 2 active projects; production uses 1). [I] The slot count is per-organization/account rules and was not verified for this account; `create_project` requires an explicit cost confirmation, which would show the real cost (not executed).
- **Setup complexity:** low–medium. Create project, load schema (see RESTORATION_BLUEPRINT.md), deploy 6 Edge Functions, set dev-only secrets.
- **Isolation:** strongest of the practical options — different project ref, URL, API keys, Storage, Edge secrets, database. Remaining cross-environment risk is only what is hard-coded inside production function bodies (5 push URLs, 1 storage URL) which the blueprint neutralizes before use.
- **Compatibility:** best: same managed stack (PostgreSQL 17, PostgREST, pg_net, pg_cron, Storage, real Edge runtime).
- **Testing capability:** full: REST as the clients use it, triggers, pg_net calls, cron (manually), Storage, Edge Functions. Email/push tests need dev-only credentials or are intentionally disabled.
- **Restoration effort:** medium: schema reconstruction + seeds + Edge deploy.
- **Limits:** 500 MB DB / 1 GB storage / pause after 1 week of inactivity (acceptable for dev); the dev project counts toward the 2-project limit.
- **Risk:** low; deleting the dev project removes everything.

## Option C — local Supabase with Docker (owner's machine)
- **Cost:** $0.
- **Setup complexity:** medium–high: needs a computer with Docker (or compatible runtime), enough RAM/disk, first-run image downloads, `supabase init/start`, keeping the CLI/images current. [U] owner has such a machine.
- **Isolation:** strong by construction (everything on localhost). Remaining risk: functions that call `net.http_post` still reach the internet from the local DB container and could hit production URLs unless neutralized (same blueprint step).
- **Compatibility:** good but not identical: image versions may differ from production PostgreSQL 17.12/platform; `pg_cron`/`pg_net` availability [U]; local Edge runtime exists; Mailpit catches only SMTP mail, while the project's Edge Functions send through the Brevo HTTP API (not SMTP), so Mailpit would not capture those emails.
- **Testing capability:** high for DB/REST/triggers; Edge Functions locally via `supabase functions serve`; Storage local; push/email to be stubbed.
- **Restoration effort:** medium–high (same schema work + local toolchain).
- **Cannot be done from this sandbox** (no Docker daemon): the owner or a machine of the owner's must run it.

## Option A — Supabase branch (reference only; not recommended now)
Requires upgrading to Pro ($25/month) and about $0.01344/hour per branch. Not authorized in this phase and not needed if Option B works. A side benefit of upgrading would be automatic backups for production (not a reason to choose branching by itself).

## Option D — disposable local PostgreSQL (already built in 3.2-B)
Free, already validated for privilege/rollback/default-ACL logic only; cannot test Edge, pg_net, pg_cron, PostgREST, real function bodies or triggers. Keep it as a complement for privilege tests.

## Comparison
| Criterion | B: second project | C: local Docker | A: branch | D: local PG mirror |
|---|---|---|---|---|
| Cost | ~$0 (expected) | $0 | $25/mo + ~$9.68/mo/branch if always on | $0 |
| Setup complexity | low–medium | medium–high | low | done |
| Isolation | strong | strong (localhost), outbound calls need neutralizing | medium (copies prod function bodies incl. URLs) | strongest |
| Compatibility with prod | highest | good, not identical | highest | privilege-only |
| Testing capabilities | full | high (cron/net [U]) | full | privileges only |
| Restoration effort | medium | medium–high | low (schema copied) | none |
| Feasible from this sandbox | yes, after approval | no (no Docker daemon) | after upgrade | yes |

## Recommendation
**Option B (second Supabase project on the Free plan)** as the primary development environment, with Option D kept for fast privilege checks. Option C only if the owner has a suitable computer and wants a free, fully offline setup. Option A is not recommended unless the owner also wants to upgrade production for backups.
