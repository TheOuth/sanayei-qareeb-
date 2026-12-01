# External connection isolation — mandatory procedure (Phase 3.2-C — plan only)

Objective: the development environment must be unable to send a real push notification, a real email, or to touch production Storage or any production resource, even by mistake. Every step is a **gate**: if any gate fails, stop and do not run any flow test.

## Inventory of external connections (from the verified production definitions)
| Connection | Where it is | Risk in a dev copy |
|---|---|---|
| Production Edge URL `https://pwqtvixjkpvyajqmfqpa.supabase.co/functions/v1/send-push` | hard-coded in 5 functions: `_push_client`, `provider_remind_client`, `trg_push_client_accept`, `trg_push_client_prov_done`, `trg_push_notification` | `net.http_post` from the dev DB would call **production** `send-push`, sending the `push_cfg` secret. Production returns 403 unless the secret equals production's; with a copied secret it would push to real devices (a call without target ids broadcasts to FCM topic `all`) |
| Production Storage URL `.../storage/v1/object/public/avatars/` | `check_photo` | photo URL validation would accept/refer production objects; dev must use its own bucket URL |
| `push_cfg` secret | table `push_cfg` (read by the 5 functions and `push_secret_for_function`) | must be a dev-only random value; never copied |
| FCM (Firebase service account) | env `FIREBASE_SERVICE_ACCOUNT` in `send-push` | real device pushes |
| Brevo (email) | env `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` in 4 Edge Functions | real emails |
| pg_net | extension used by the 5 functions above | outbound HTTP from the database |
| pg_cron | job `sweep-stalled` (`7 * * * *`) → `sweep_stalled_requests()` → `_push_client`/`notif_add` | scheduled pushes without anyone watching |
| Edge Functions (6) | `send-reset-code`, `send-issue-mail`, `send-email-code`, `send-inactive-reminder`, `upload-photo`, `send-push` | use `SUPABASE_URL` and the service-role key of **the project they are deployed in** (automatic per project) plus the secrets above |
| Clients | the Flutter app, portal and admin hard-code the production URL and publishable key (`core.dart`, `app.js`/`db.js`, portal) | a normal app/admin session would talk to production, not dev. Dev testing must use the REST regression runner with explicit `DEV_URL`, which refuses the production ref. Do not modify app code in this phase |
| GitHub `keepalive.yml` | pings production `list_services` | unrelated to dev; must not be copied to dev |

## Mandatory isolation procedure (in order)
**I-1 Separate identity.** Dev project has its own ref, URL, anon/publishable key, service-role key, database password, Storage and Edge secrets. Before any step, record (without secrets) the dev ref and confirm it differs from `pwqtvixjkpvyajqmfqpa`. Keep dev and production keys in separate files/sessions; never put a production key in the dev session or the reverse.

**I-2 Sanitize the schema text BEFORE it is applied (fail-closed).** The schema/function text that will be loaded into dev is first transformed by a reviewed script (`sanitize` step, to be written later): replace the production project ref with the dev ref in the 5 push functions and in `check_photo`. Then run **Gate G1**: `grep -R "pwqtvixjkpvyajqmfqpa"` over the whole text to be applied must return **zero** matches; any match aborts. This way the production URL never exists in the dev database, not even briefly.

**I-3 Create `push_cfg` with a dev-only random secret** (generated in dev, never copied, never printed). **Gate G2:** the value differs from production's (comparison by hash performed by the owner, since the session must not read production's secret).

**I-4 Disarm pg_cron.** Do not create the `sweep-stalled` job in dev (or create it with `active = false`). Run `sweep_stalled_requests()` only manually and only after G1–G3. **Gate G3:** `select * from cron.job` shows no active job.

**I-5 Edge Function secrets in dev:**
| Variable | Dev value | Resulting behavior (verified from the source) |
|---|---|---|
| `BREVO_API_KEY` / `BREVO_SENDER_EMAIL` | **not set** | `send-reset-code`, `send-email-code`, `send-issue-mail` return `503 not_configured`; `send-inactive-reminder` returns `ok, emailed:false, why:not_configured`. No email can leave |
| `FIREBASE_SERVICE_ACCOUNT` | **not set** | `send-push` returns `503 not_configured` after its secret check. No push can leave |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | automatic, belong to the dev project | Edge Functions act only on the dev project |
If the owner later wants to test real delivery: use a **separate** Brevo sender/key and a **separate** Firebase project with a test device, only after an explicit written approval, and still address mail only to `@example.invalid` or the owner's own inbox. Never reuse production credentials.

**I-6 Storage.** Dev has its own `avatars` bucket (created in dev). `upload-photo` writes to `${SUPABASE_URL}` of the dev project. **Gate G4:** every URL in dev function bodies and test data points to the dev ref; no production object is referenced.

**I-7 pg_net containment check.** After loading, **Gate G5:** query dev for function bodies containing any hostname other than the dev ref (e.g. `select proname from pg_proc where prosrc ~ 'https?://' and prosrc !~ '<dev-ref>'` must return only intentionally allowed hosts: none expected). During tests, after each flow, inspect dev `net._http_response`/queue: all rows must target the dev ref.

**I-8 Production watch (read-only).** During and after the first dev tests, check production Edge Function logs (read-only) for `send-push` requests in the test window that did not come from production activity. Any unexpected request → stop, rotate the production `push_cfg` secret (owner action) and investigate.

**I-9 Test data rules.** Synthetic accounts only; emails `*@example.invalid`; phones from a reserved fake range; no production data. Dev `admin_code` is a dev-only random value.

**I-10 Client separation.** Do not point the production app/admin at dev. Use `tests/phase-3-2b/regression/run_regression.py` with `DEV_URL`/dev key (it refuses the production ref). A dev build of the app (separate config) requires a separate approved task.

## Abort criteria
Any gate failing, an unexpected request seen at production, a production key found in the dev session, or an Edge Function in dev reporting the production ref → stop all tests, report, do not continue.

## Same procedure on Option C (local Supabase)
Apply I-2 to I-7 identically; additionally the local DB container can reach the internet, so G1/G5 are mandatory; Edge Functions run with `supabase functions serve` and a local `.env` that must not contain Brevo/Firebase values.
