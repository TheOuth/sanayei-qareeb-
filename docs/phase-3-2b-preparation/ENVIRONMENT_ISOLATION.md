# Environment isolation (Phase 3.2-B preparation)

**Conclusion: no isolated Supabase development environment exists today, and none was created. Creating one needs the owner's approval (cost / plan). Nothing that depends on a Supabase dev environment (schema comparison against a dev DB, regression baseline, Edge Function tests, trigger side effects, cron) was run.** A disposable *local* PostgreSQL mirror was built instead for the parts that can be validated safely without Supabase (see below).

## Verified facts (read-only MCP calls, 2026-11-30)
| Item | Result |
|---|---|
| Projects in the account | exactly 1: `sanayei-qareeb`, ref `pwqtvixjkpvyajqmfqpa`, region eu-central-1, PostgreSQL 17.12, ACTIVE_HEALTHY, created 2026-11-20 — **this is production** |
| Development branches (`list_branches`) | none (0) |
| Organization | "TheOuth's Org", plan **free** |
| API URL | `https://pwqtvixjkpvyajqmfqpa.supabase.co` (production) |
| DB host | `db.pwqtvixjkpvyajqmfqpa.supabase.co` (production). No connection string/password is available to this session and none was used; all DB access was through the Supabase API tools. |
| Keys and secrets | not read, not printed, not stored. Edge Function secrets (Brevo, Firebase, service role) exist only in production; no separate set exists. |

## What could not be verified (because there is no dev environment)
Dev project identity, dev DB identity/connection path, dev environment variables, dev API URL, dev key separation, dev Storage isolation (production has one public bucket `avatars`), dev Edge Function environment separation. These are NOT claimed isolated.

## Options to establish a dev environment (owner decision; nothing created)
| Option | Cost / requirement | Notes |
|---|---|---|
| A. Supabase development branch of the production project | branching is a paid-plan feature (org is on **free**) — plan upgrade/cost; not verified by calling `create_branch` because creation itself would incur cost | A branch copies production schema (not data); Edge Functions/secrets handling must be checked |
| B. Second Supabase project | may be free if the free-plan project slots allow it (unverified); `create_project` requires explicit cost confirmation | cleanest isolation (different ref, keys, storage, Edge secrets); needs the snapshot applied by a reviewed process, not from legacy SQL |
| C. Local Supabase stack (CLI + Docker) | Docker daemon is not running in this sandbox and image downloads are probably blocked | would be the best free option on the owner's own machine |
| D. Disposable local PostgreSQL (built in this phase) | free, isolated by construction (unix socket only, no network listener) | validates privileges/rollback/default-ACL only; not Edge Functions, pg_net, pg_cron, PostgREST, or real function bodies |

## ISOLATION RISK found in the production definitions (affects options A–C)
Five SECURITY DEFINER functions hard-code the **production** Edge Function URL `https://pwqtvixjkpvyajqmfqpa.supabase.co/functions/v1/send-push` and send the `push_cfg` secret: `_push_client`, `provider_remind_client`, `trg_push_client_accept`, `trg_push_client_prov_done`, `trg_push_notification` (plus a production Storage URL inside `check_photo`). Any dev database created from these definitions (branch, restore, snapshot) would POST push requests to the **production** `send-push` function. Whether that causes real pushes depends on whether the dev `push_cfg.secret` equals production's (production returns 403 otherwise). A broadcast (no `provider_id`/`anon_id`) goes to FCM topic `all`, i.e. every production device.
Required mitigation before any dev testing: in the dev DB, do not copy production's `push_cfg` secret and repoint or disable the `net.http_post` URL (dev-only change, done on the dev DB itself), then verify with a harmless call that no request reaches production (check production Edge logs read-only). `check_photo` would also need the dev Storage URL for photo tests.
Other cross-environment hazards to check on any dev DB: pg_cron job `sweep-stalled` (`7 * * * *`) would also call `_push_client`; Edge Functions in dev must use dev secrets only; Brevo key must not be copied (tests would email real addresses — use `@example.invalid`).

## Operations that could affect production — status in this phase
None executed. This phase ran only: read-only MCP listings (`list_projects`, `list_branches`, `list_organizations`, `get_organization`, `get_project_url`), two read-only `SELECT` catalog queries on production (the privilege capture query, and the earlier hash check), and local-only tooling. The local PostgreSQL has no network listener (`listen_addresses=''`) and no credentials for production.
