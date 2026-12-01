-- isolation_check.sql  (Phase 3.2-D) — STRICTLY READ-ONLY verification for a FUTURE development database.
-- It only SELECTs from catalogs and (guarded) from cron.job, net.http_request_queue, storage.buckets, app_settings, push_cfg.
-- It never sends HTTP requests, e-mails or pushes, and never writes. Secret values are NEVER output (only counts / prefixes checks).
-- BEFORE RUNNING: replace REPLACE_WITH_DEV_REF (line with 'as dev', once only) with the 20-character development project reference.
-- Recommended: psql -At -v ON_ERROR_STOP=1 -c "set default_transaction_read_only=on" -f isolation_check.sql
-- Output: rows (ord, check, status, detail); status is PASS / FAIL / WARN / MANUAL. The LAST row (ord 99, OVERALL) is FAIL when any check failed.
-- IMPORTANT: if run on PRODUCTION this script is designed to FAIL (production functions contain the production reference, there is no
-- dev marker, and its admin code is not DEV-ONLY-). A FAIL on 03/02 therefore also means "this may not be a dev database".
-- Not verifiable from SQL: the project/database identity itself, Edge Function environment variables, Edge deployments. See MANUAL rows.
with p as (
  select 'REPLACE_WITH_DEV_REF'::text as dev, 'pwqtvixjkpvyajqmfqpa'::text as prod
), fn as (          -- non-extension functions in schema public (full definitions)
  select pr.proname, pg_get_functiondef(pr.oid) as d
  from pg_proc pr
  where pr.pronamespace = 'public'::regnamespace and pr.prokind in ('f','p')
    and not exists (select 1 from pg_depend dp where dp.classid='pg_proc'::regclass and dp.objid=pr.oid and dp.deptype='e')
), cron_jobs as (   -- guarded: empty when pg_cron is not installed
  select x.jobid, x.active, x.has_prod
  from p, xmltable('/table/row' passing query_to_xml(
         case when to_regclass('cron.job') is not null
              then 'select jobid::text as jobid, active::text as active, (command ilike ''%'||p.prod||'%'')::text as has_prod from cron.job'
              else 'select 1 as jobid where false' end, false, false, '')
       columns jobid text path 'jobid', active text path 'active', has_prod text path 'has_prod') x
), netq as (        -- guarded: pending pg_net requests (URL host only is used; nothing is sent)
  select x.url
  from xmltable('/table/row' passing query_to_xml(
         case when to_regclass('net.http_request_queue') is not null
                   and exists (select 1 from information_schema.columns where table_schema='net' and table_name='http_request_queue' and column_name='url')
              then 'select url::text as url from net.http_request_queue'
              else 'select 1 as url where false' end, false, false, '')
       columns url text path 'url') x
), r as (
  select 1 as ord, 'params: dev reference supplied, well-formed, not the production reference' as chk,
    case when dev = ('REPLACE_WITH_' || 'DEV_REF') then 'FAIL' when dev !~ '^[a-z0-9]{20}$' then 'FAIL' when dev = prod then 'FAIL' else 'PASS' end as status,
    case when dev = ('REPLACE_WITH_' || 'DEV_REF') then 'placeholder not replaced' when dev !~ '^[a-z0-9]{20}$' then 'not a 20-char lowercase/digit reference' when dev = prod then 'dev reference equals production reference' else 'ok' end as detail
  from p
  union all
  select 2, 'identity evidence: dev marker present, admin code is DEV-ONLY-, no production-like data',
    case when coalesce((select value from app_settings where key='env_marker'),'') <> 'DEV-SYNTHETIC-ENV' then 'FAIL'
         when coalesce((select value from app_settings where key='admin_code'),'') !~ '^DEV-ONLY-' then 'FAIL'
         when (select count(*) from accounts) > 50 or (select count(*) from providers) > 50 then 'WARN' else 'PASS' end,
    'env_marker='||case when coalesce((select value from app_settings where key='env_marker'),'')='DEV-SYNTHETIC-ENV' then 'present' else 'MISSING or wrong' end
      ||'; admin_code '||case when coalesce((select value from app_settings where key='admin_code'),'') ~ '^DEV-ONLY-' then 'has DEV-ONLY- prefix' else 'does NOT have DEV-ONLY- prefix' end
      ||'; accounts='||(select count(*) from accounts)||', providers='||(select count(*) from providers)||' (a real-looking volume gives WARN)'
  union all
  select 3, 'no production project reference in any public function definition',
    case when n=0 then 'PASS' else 'FAIL' end, case when n=0 then 'none found' else n||' function(s): '||names end
  from (select count(*) n, coalesce(string_agg(proname, ', ' order by proname),'') names from fn, p where fn.d ilike '%'||p.prod||'%') q
  union all
  select 4, 'no production reference in app_settings values, push_cfg values, cron commands or the pg_net queue',
    case when (select count(*) from app_settings, p where value ilike '%'||p.prod||'%')
            + (select count(*) from push_cfg, p where v ilike '%'||p.prod||'%')
            + (select count(*) from cron_jobs where has_prod='true')
            + (select count(*) from netq, p where url ilike '%'||p.prod||'%') = 0 then 'PASS' else 'FAIL' end,
    'app_settings='||(select count(*) from app_settings, p where value ilike '%'||p.prod||'%')
      ||', push_cfg='||(select count(*) from push_cfg, p where v ilike '%'||p.prod||'%')
      ||', cron='||(select count(*) from cron_jobs where has_prod='true')
      ||', net queue='||(select count(*) from netq, p where url ilike '%'||p.prod||'%')
  union all
  select 5, 'every URL host found in public function definitions is the dev project host',
    case when n=0 then 'PASS' else 'FAIL' end, case when n=0 then 'no unexpected hosts' else 'unexpected host(s): '||hosts end
  from (select count(*) n, coalesce(string_agg(distinct h, ', '),'') hosts from (
          select lower((regexp_matches(fn.d, 'https?://([A-Za-z0-9._-]+)', 'g'))[1]) h from fn) t, p
        where h <> p.dev||'.supabase.co') q
  union all
  select 6, 'the 5 push functions target the dev send-push URL',
    case when count(*) filter (where d ilike '%'||p.dev||'.supabase.co/functions/v1/send-push%') = 5 then 'PASS' else 'FAIL' end,
    count(*) filter (where d ilike '%'||p.dev||'.supabase.co/functions/v1/send-push%')||' of '||count(*)||' expected functions reference the dev URL (expected: _push_client, provider_remind_client, trg_push_client_accept, trg_push_client_prov_done, trg_push_notification)'
  from fn, p where proname in ('_push_client','provider_remind_client','trg_push_client_accept','trg_push_client_prov_done','trg_push_notification')
  union all
  select 7, 'check_photo targets the dev Storage URL',
    case when count(*) filter (where d ilike '%'||p.dev||'.supabase.co/storage/v1/object/public/avatars/%') = 1 then 'PASS' else 'FAIL' end,
    count(*) filter (where d ilike '%'||p.dev||'.supabase.co/storage/v1/object/public/avatars/%')||' of '||count(*)||' check_photo definition(s) reference the dev avatars URL'
  from fn, p where proname = 'check_photo'
  union all
  select 8, 'cron: no job, or only inactive jobs',
    case when (select count(*) from cron_jobs where active='true') = 0 then 'PASS' else 'FAIL' end,
    (select count(*) from cron_jobs)||' job(s), '||(select count(*) from cron_jobs where active='true')||' active; pg_cron '||case when to_regclass('cron.job') is null then 'not installed' else 'installed' end
  union all
  select 9, 'push configuration is dev-only (every push_cfg value starts with DEV-)',
    case when (select count(*) from push_cfg) = 0 then 'FAIL' when (select count(*) from push_cfg where v !~ '^DEV-') > 0 then 'FAIL' else 'PASS' end,
    (select count(*) from push_cfg)||' row(s); '||(select count(*) from push_cfg where v !~ '^DEV-')||' without the DEV- prefix (values not shown)'
  union all
  select 10, 'pg_net: no pending request targets a non-dev host',
    case when (select count(*) from netq, p where url not ilike '%'||p.dev||'.supabase.co%') = 0 then 'PASS' else 'FAIL' end,
    (select count(*) from netq)||' queued request(s); '||(select count(*) from netq, p where url not ilike '%'||p.dev||'.supabase.co%')||' to non-dev hosts; pg_net '||case when to_regclass('net.http_request_queue') is null then 'queue not found (extension absent or different version: UNVERIFIED)' else 'queue read' end
  union all
  select 11, 'Storage: bucket avatars exists (own bucket in this database)',
    case when exists (select 1 from xmltable('/table/row' passing query_to_xml(case when to_regclass('storage.buckets') is not null then 'select id::text as id from storage.buckets' else 'select 1 as id where false' end,false,false,'') columns id text path 'id') b where b.id='avatars') then 'PASS' else 'WARN' end,
    'storage.buckets '||case when to_regclass('storage.buckets') is null then 'not present' else 'present' end
  union all
  select 12, 'MANUAL: Edge Function environment (cannot be read from SQL)', 'MANUAL',
    'Confirm in the DEV project dashboard: BREVO_API_KEY, BREVO_SENDER_EMAIL and FIREBASE_SERVICE_ACCOUNT are NOT set (so e-mail/push return 503 not_configured); functions are deployed only to the dev project'
  union all
  select 13, 'MANUAL: project identity (cannot be proven from SQL)', 'MANUAL',
    'Confirm the connection/API URL belongs to the dev project (not pwqtvixjkpvyajqmfqpa) and that no production key is in this session'
  union all
  select 14, 'MANUAL: production watch', 'MANUAL',
    'During the first tests, read-only check production Edge/Postgres logs for unexpected send-push requests (see EXTERNAL_CONNECTION_ISOLATION.md I-8)'
)
select ord, chk as "check", status, detail from r
union all
select 99, 'OVERALL', case when exists (select 1 from r where status='FAIL') then 'FAIL' else 'PASS (manual items pending)' end,
       (select count(*) from r where status='FAIL')||' failed, '||(select count(*) from r where status='WARN')||' warning(s), '||(select count(*) from r where status='MANUAL')||' manual item(s)'
order by ord;
