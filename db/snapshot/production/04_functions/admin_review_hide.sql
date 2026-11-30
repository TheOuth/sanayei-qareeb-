-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_review_hide(p_code text, p_id uuid, p_reason text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 14a68dbc2bb5720e8f2cb7336e47a347 | chars: 785

CREATE OR REPLACE FUNCTION public.admin_review_hide(p_code text, p_id uuid, p_reason text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r reviews;
begin
  perform assert_admin(p_code);
  select * into r from reviews where id = p_id;
  if not found then raise exception 'not_found'; end if;
  insert into reviews_hidden(id, request_id, provider_id, stars, comment, success, created_at, reason) values (r.id, r.request_id, r.provider_id, r.stars, r.comment, r.success, r.created_at, left(coalesce(p_reason,''),200));
  delete from reviews where id = p_id;
  insert into audit_log(action, provider_id, detail) values ('review_hide', r.provider_id, left(coalesce(p_reason,''),200));
  return true;
end $function$
