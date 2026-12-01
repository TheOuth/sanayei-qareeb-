-- structure_capture.sql  (Phase 3.2-D)  — STRICTLY READ-ONLY (SELECT only).
-- Produces ONE row, column "capture": a JSON array of objects {"k": <stable key>, ...fields}. Sorted by key.
-- Covers (schema public unless stated): server major version, extensions, relations (tables/sequences/views) with owner,
-- RLS/FORCE RLS, relation ACL, columns (type/default/nullability/identity/generated/collation/position/column ACL),
-- constraints, indexes, sequence parameters + ownership, triggers (full definition + enabled state), functions
-- (owner, SECURITY mode, search_path/config, volatility, language, return type, full definition, md5, length, EXECUTE ACL),
-- RLS policies (public + storage), schema ACL, default ACLs (all schemas), publications, cron job METADATA, Storage bucket config.
-- It never reads user data. Cron: only schedule/active and md5+length of the command (the command text is NOT captured, since
-- some projects put credentials in cron commands). Storage: bucket configuration only (no objects).
-- Safe on production and on dev, but in THIS project it has only been run on a disposable local PostgreSQL (see TOOLING_TEST_REPORT.md).
-- Recommended invocation: psql -At -v ON_ERROR_STOP=1 -c "set default_transaction_read_only=on" -f structure_capture.sql
-- Function definitions can be large (~220 KB for 171 functions): the Supabase SQL API may save such output to a file.
select coalesce(jsonb_agg(o order by o->>'k'), '[]'::jsonb) as capture from (
  select jsonb_build_object('k','meta:server','major',(current_setting('server_version_num')::int/10000),'version',version()) as o
  union all
  select jsonb_build_object('k','ext:'||e.extname,'version',e.extversion,'schema',n.nspname)
  from pg_extension e join pg_namespace n on n.oid=e.extnamespace
  union all
  select jsonb_build_object('k','rel:public.'||c.relname,'kind',c.relkind::text,'owner',pg_get_userbyid(c.relowner),
    'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'persistence',c.relpersistence::text,'reloptions',coalesce(c.reloptions::text,''),
    'acl',coalesce((select string_agg(e, ',' order by e) from (select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end||':'||a.privilege_type||case when a.is_grantable then '*' else '' end as e
       from aclexplode(coalesce(c.relacl,acldefault(case when c.relkind='S' then 's'::"char" else 'r'::"char" end,c.relowner))) a) q),''))
  from pg_class c where c.relnamespace='public'::regnamespace and c.relkind in ('r','p','v','m','S','f')
  union all
  select jsonb_build_object('k','col:public.'||c.relname||'.'||a.attname,
    'pos',(row_number() over (partition by a.attrelid order by a.attnum))::int,
    'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'default',coalesce(pg_get_expr(d.adbin,d.adrelid),''),
    'generated',a.attgenerated::text,'identity',a.attidentity::text,
    'collation',case when a.attcollation<>t.typcollation then (select collname from pg_collation where oid=a.attcollation) else '' end,
    'acl',coalesce(a.attacl::text,''))
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_type t on t.oid=a.atttypid
  left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
  where c.relnamespace='public'::regnamespace and c.relkind in ('r','p','v','m','f') and a.attnum>0 and not a.attisdropped
  union all
  select jsonb_build_object('k','con:public.'||cl.relname||'.'||co.conname,'type',co.contype::text,'def',pg_get_constraintdef(co.oid),
    'validated',co.convalidated,'deferrable',co.condeferrable,'deferred',co.condeferred)
  from pg_constraint co join pg_class cl on cl.oid=co.conrelid where co.connamespace='public'::regnamespace
  union all
  select jsonb_build_object('k','idx:public.'||ic.relname,'table',tc.relname,'def',pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'primary',i.indisprimary,'unique',i.indisunique)
  from pg_index i join pg_class ic on ic.oid=i.indexrelid join pg_class tc on tc.oid=i.indrelid where ic.relnamespace='public'::regnamespace
  union all
  select jsonb_build_object('k','seq:public.'||c.relname,'type',format_type(s.seqtypid,null),'start',s.seqstart::text,'increment',s.seqincrement::text,
    'min',s.seqmin::text,'max',s.seqmax::text,'cache',s.seqcache::text,'cycle',s.seqcycle,'owner',pg_get_userbyid(c.relowner),
    'owned_by',coalesce((select rc.relname||'.'||ra.attname from pg_depend d join pg_class rc on rc.oid=d.refobjid join pg_attribute ra on ra.attrelid=d.refobjid and ra.attnum=d.refobjsubid
       where d.classid='pg_class'::regclass and d.objid=s.seqrelid and d.deptype in ('a','i') limit 1),''))
  from pg_sequence s join pg_class c on c.oid=s.seqrelid where c.relnamespace='public'::regnamespace
  union all
  select jsonb_build_object('k','trg:public.'||c.relname||'.'||t.tgname,'enabled',t.tgenabled::text,'function',p.proname,'def',pg_get_triggerdef(t.oid))
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_proc p on p.oid=t.tgfoid where not t.tgisinternal and c.relnamespace='public'::regnamespace
  union all
  select jsonb_build_object('k','func:public.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')','kind',p.prokind::text,
    'owner',pg_get_userbyid(p.proowner),'secdef',p.prosecdef,'volatility',p.provolatile::text,'strict',p.proisstrict,'parallel',p.proparallel::text,
    'language',(select lanname from pg_language l where l.oid=p.prolang),'returns',pg_get_function_result(p.oid),'config',coalesce(p.proconfig::text,''),
    'def',pg_get_functiondef(p.oid),'md5',md5(pg_get_functiondef(p.oid)),'len',length(pg_get_functiondef(p.oid)),
    'anon',has_function_privilege('anon',p.oid,'execute'),'authenticated',has_function_privilege('authenticated',p.oid,'execute'),
    'service_role',has_function_privilege('service_role',p.oid,'execute'),
    'public',exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE'),
    'acl',coalesce((select string_agg(e, ',' order by e) from (select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end||':'||a.privilege_type||case when a.is_grantable then '*' else '' end as e
       from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) q),''))
  from pg_proc p where p.pronamespace='public'::regnamespace and p.prokind in ('f','p')
    and not exists (select 1 from pg_depend d where d.classid='pg_proc'::regclass and d.objid=p.oid and d.deptype='e')
  union all
  select jsonb_build_object('k','policy:'||schemaname||'.'||tablename||'.'||policyname,'cmd',cmd,'permissive',permissive,'roles',roles::text,'qual',coalesce(qual,''),'check',coalesce(with_check,''))
  from pg_policies where schemaname in ('public','storage')
  union all
  select jsonb_build_object('k','schema:public','owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl::text,'')) from pg_namespace where nspname='public'
  union all
  select jsonb_build_object('k','defacl:'||pg_get_userbyid(d.defaclrole)||':'||coalesce((select nspname from pg_namespace n where n.oid=d.defaclnamespace),'*')||':'||d.defaclobjtype::text,
    'acl',coalesce((select string_agg(e, ',' order by e) from (select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end||':'||a.privilege_type as e from aclexplode(d.defaclacl) a) q),''))
  from pg_default_acl d
  union all
  select jsonb_build_object('k','pub:'||p.pubname,'all_tables',p.puballtables,'tables',coalesce((select string_agg(schemaname||'.'||tablename, ',' order by schemaname,tablename) from pg_publication_tables t where t.pubname=p.pubname),''))
  from pg_publication p
  union all
  -- pg_cron job metadata (guarded: returns nothing when cron.job does not exist). NO command text is captured.
  select jsonb_build_object('k','cron:'||x.jobid||':'||x.jobname,'schedule',x.schedule,'active',x.active,'command_md5',x.cmd_md5,'command_len',x.cmd_len,'command_has_url',x.has_url)
  from xmltable('/table/row' passing query_to_xml(case when to_regclass('cron.job') is not null
      then 'select jobid, coalesce(jobname,'''') as jobname, schedule, active::text as active, md5(command) as cmd_md5, length(command) as cmd_len, (command ~* ''https?://'')::text as has_url from cron.job'
      else 'select 1 as jobid where false' end, false, false, '')
    columns jobid text path 'jobid', jobname text path 'jobname', schedule text path 'schedule', active text path 'active', cmd_md5 text path 'cmd_md5', cmd_len text path 'cmd_len', has_url text path 'has_url') x
  union all
  -- Storage bucket configuration (guarded: nothing when storage.buckets does not exist). No objects are read.
  select jsonb_build_object('k','bucket:'||x.id,'name',x.name,'public',x.is_public,'file_size_limit',x.fsl,'allowed_mime_types',x.mimes)
  from xmltable('/table/row' passing query_to_xml(case when to_regclass('storage.buckets') is not null
      then 'select id, name, public::text as is_public, coalesce(file_size_limit::text,'''') as fsl, coalesce(allowed_mime_types::text,'''') as mimes from storage.buckets'
      else 'select 1 as id where false' end, false, false, '')
    columns id text path 'id', name text path 'name', is_public text path 'is_public', fsl text path 'fsl', mimes text path 'mimes') x
) s;
