-- READ-ONLY capture of privilege state (SELECT only). Output: one JSON array of objects (column "capture").
-- Safe on production and on dev. Does not read table data or secrets. Entries inside 'acl' are sorted, so ACL
-- re-ordering after REVOKE/GRANT does not cause false differences.
select coalesce(jsonb_agg(o order by o->>'k'), '[]'::jsonb) as capture from (
  select jsonb_build_object('k','func:public.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',
    'owner',pg_get_userbyid(p.proowner),'secdef',p.prosecdef,'config',coalesce(p.proconfig::text,''),
    'anon',has_function_privilege('anon',p.oid,'execute'),
    'authenticated',has_function_privilege('authenticated',p.oid,'execute'),
    'service_role',has_function_privilege('service_role',p.oid,'execute'),
    'public',exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE'),
    'acl',coalesce((select string_agg(e, ',' order by e) from (select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end||':'||a.privilege_type||case when a.is_grantable then '*' else '' end as e from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) q),'')) o
  from pg_proc p where p.pronamespace='public'::regnamespace
  union all
  select jsonb_build_object('k','rel:public.'||c.relname,'kind',c.relkind::text,'owner',pg_get_userbyid(c.relowner),
    'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'acl',coalesce((select string_agg(e, ',' order by e) from (select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end||':'||a.privilege_type||case when a.is_grantable then '*' else '' end as e from aclexplode(coalesce(c.relacl,acldefault(case when c.relkind='S' then 's'::"char" else 'r'::"char" end,c.relowner))) a) q),''))
  from pg_class c where c.relnamespace='public'::regnamespace and c.relkind in ('r','p','v','m','S','f')
  union all
  select jsonb_build_object('k','col:public.'||c.relname||'.'||a.attname,'acl',a.attacl::text)
  from pg_attribute a join pg_class c on c.oid=a.attrelid where c.relnamespace='public'::regnamespace and a.attacl is not null
  union all
  select jsonb_build_object('k','defacl:'||pg_get_userbyid(d.defaclrole)||':'||coalesce((select nspname from pg_namespace n where n.oid=d.defaclnamespace),'*')||':'||d.defaclobjtype::text,
    'acl',coalesce((select string_agg(e, ',' order by e) from (select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end||':'||a.privilege_type as e from aclexplode(d.defaclacl) a) q),''))
  from pg_default_acl d
  union all
  select jsonb_build_object('k','policy:'||schemaname||'.'||tablename||'.'||policyname,'cmd',cmd,'roles',roles::text,'qual',coalesce(qual,''),'check',coalesce(with_check,''))
  from pg_policies where schemaname='public'
  union all
  select jsonb_build_object('k','schema:'||nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl::text,''))
  from pg_namespace where nspname='public'
  union all
  select jsonb_build_object('k','trigger:public.'||c.relname||'.'||t.tgname,'enabled',t.tgenabled::text,'function',p.proname)
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_proc p on p.oid=t.tgfoid where not t.tgisinternal and c.relnamespace='public'::regnamespace
) s(o);
