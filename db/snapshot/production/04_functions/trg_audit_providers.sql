-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_audit_providers()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 8ec575cdb05da3c803a2c34c6ce0d529 | chars: 746

CREATE OR REPLACE FUNCTION public.trg_audit_providers()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'DELETE' then
    insert into audit_log(action, provider_id, detail) values ('delete_provider', old.id, old.name || ' ' || old.phone);
    return old;
  end if;
  if new.status is distinct from old.status then insert into audit_log(action, provider_id, detail) values ('status', new.id, old.status || ' → ' || new.status || ' (' || new.name || ')'); end if;
  if new.verified is distinct from old.verified then insert into audit_log(action, provider_id, detail) values ('verified', new.id, new.verified::text || ' (' || new.name || ')'); end if;
  return new;
end $function$
