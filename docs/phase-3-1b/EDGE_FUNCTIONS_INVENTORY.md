# Edge Functions inventory (read-only retrieval, 2026-11-30)

All six are ACTIVE with `verify_jwt = false` and no import map. Sources: `db/snapshot/production/10_edge_functions/<name>/index.ts`. Nothing was deployed or changed.

| Name | Version | verify_jwt | Bundle sha256 (from API) | Source retrieved | Purpose |
|---|---|---|---|---|---|
| send-reset-code | 2 | false | 65a41be9…8964 | yes | password-reset code email (calls RPC `issue_reset_code`) |
| send-issue-mail | 3 | false | f611330f…229c | yes | issue-report ack/status email (RPCs `issue_mail_ack`, `issue_mail_status`) |
| send-email-code | 11 | false | 5e8cecb3…c0a37c | yes | email verify / delete-account codes (RPCs `issue_email_code`, `issue_delete_code`, `issue_account_delete_code`) |
| send-inactive-reminder | 2 | false | a9c62ea5…cf5 | yes | inactive-account reminder (RPC `admin_inactive_remind`) |
| upload-photo | 5 | false | 9af21d58…f5ec077 | yes | avatar upload to Storage bucket `avatars` (checks provider id+token via REST on `providers`) |
| send-push | 10 | false | b981b95d…a29d | yes | FCM v1 push; guarded by `x-push-secret` compared with RPC `push_secret_for_function` |

## Environment variable names used (values NOT exported)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — all six
- `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` — send-reset-code, send-issue-mail, send-email-code, send-inactive-reminder
- `FIREBASE_SERVICE_ACCOUNT` — send-push
Whether each variable is currently set in production was not checked (values/secrets are out of scope).

## External dependencies
Brevo SMTP API (`api.brevo.com`), Google OAuth/FCM (`oauth2.googleapis.com`, `fcm.googleapis.com`), Supabase REST/Storage. No imports/npm packages (Deno built-ins only).

## Observations (documented only, not fixed)
- All use the service-role key and bypass RLS; with `verify_jwt=false` the function itself is the only gate.
- `send-email-code`, `send-reset-code`, `send-issue-mail` (ack mode) and `upload-photo` are callable by anyone who can reach the URL; protection relies on the RPC/token checks inside. No rate limit is visible in the function code (RPCs may have `rate_hit`).
- `send-email-code` can return the names of present BREVO-containing env vars in its not_configured error; `send-push` error responses can echo small diagnostics (lengths/first/last character of the service-account string). Possible information exposure; not changed.
- `upload-photo` compares provider token via a REST query string filter on the `providers` table.
