-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: add_review(p_request uuid, p_anon text, p_outcome text, p_stars integer, p_comment text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 01daaf19ee9a05c6b664a5893f593b0b | chars: 1064

CREATE OR REPLACE FUNCTION public.add_review(p_request uuid, p_anon text, p_outcome text, p_stars integer, p_comment text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rq requests;
begin
  select * into rq from requests where id = p_request and anon_id = p_anon;
  if not found then raise exception 'forbidden'; end if;
  if rq.accept_status <> 'accepted' then raise exception 'not_accepted'; end if;
  if rq.status <> 'new' then raise exception 'already'; end if;
  if p_outcome = 'not_agreed' then update requests set status = 'not_agreed' where id = p_request; return true; end if;
  if p_outcome not in ('done','failed') then raise exception 'forbidden'; end if;
  update requests set status = p_outcome where id = p_request;
  insert into reviews(request_id, provider_id, stars, comment, success)
    values (p_request, rq.provider_id, case when p_stars is null then null else greatest(1, least(5, p_stars)) end, left(coalesce(p_comment, ''), 300), p_outcome = 'done');
  return true;
end $function$
