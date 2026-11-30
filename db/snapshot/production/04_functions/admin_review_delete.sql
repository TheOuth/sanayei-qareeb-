-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_review_delete(p_code text, p_id uuid)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): bf1a0380cb12697007ff5f7c3f48496f | chars: 586

CREATE OR REPLACE FUNCTION public.admin_review_delete(p_code text, p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pid uuid;
begin
  perform assert_admin(p_code);
  select provider_id into pid from reviews where id = p_id;
  if pid is null then select provider_id into pid from reviews_hidden where id = p_id; end if;
  delete from reviews where id = p_id; delete from reviews_hidden where id = p_id;
  insert into audit_log(action, provider_id, detail) values ('review_delete', pid, '');
  return true;
end $function$
