# Findings (documented only — no fix applied; fixes belong to Phase 3.2+)

1. **Repo is not a source of truth**: 92 live functions absent from repo SQL, 36 stale. Rebuilding from repo would lose features (accounts, bans, badges, issues, commissions, etc.).
2. **Edge Function sources missing from repo** (6 deployed, incl. send-issue-mail). All verify_jwt=false.
3. **Admin code**: single plaintext code in `app_settings`, 8 chars, compared in `assert_admin`; 1.5 s sleep on failure but no lockout/rate limit. All admin_* RPCs are executable by anon and rely only on this code.
4. **Default ACL** grants EXECUTE/table privileges to anon/authenticated/PUBLIC on every new object (so any new function is exposed by default).
5. **10 tables + 2 sequences have full anon/authenticated table grants**; protected only because RLS is enabled with **0 policies** (deny-all). Grants are excess privilege.
6. **Trigger functions** granted EXECUTE to anon/PUBLIC unnecessarily.
7. **Session tokens** for provider/account passed as RPC params and stored client-side in SharedPreferences (not encrypted).
8. No hardcoded secrets found in function bodies (scanned for key/URL patterns); push uses `push_secret_for_function`.
9. CI: workflow-level `contents: write`, unpinned Flutter stable.
10. Migration history in Supabase differs from repo files (repo has v2..v27 with gaps, no v23).
