-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_review_restore(p_code text, p_id uuid)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 8a4a9ea60543db725e6f40600c6faf05 | chars: 703

CREATE OR REPLACE FUNCTION public.admin_review_restore(p_code text, p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r reviews_hidden;
begin
  perform assert_admin(p_code);
  select * into r from reviews_hidden where id = p_id;
  if not found then raise exception 'not_found'; end if;
  insert into reviews(id, request_id, provider_id, stars, comment, success, created_at) values (r.id, r.request_id, r.provider_id, r.stars, r.comment, r.success, r.created_at);
  delete from reviews_hidden where id = p_id;
  insert into audit_log(action, provider_id, detail) values ('review_restore', r.provider_id, '');
  return true;
end $function$
