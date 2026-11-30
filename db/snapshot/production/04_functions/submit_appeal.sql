-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: submit_appeal(p_id uuid, p_token text, p_kind text, p_body text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 5cda16437d58e7cacdc8136b9ac33cc1 | chars: 1003

CREATE OR REPLACE FUNCTION public.submit_appeal(p_id uuid, p_token text, p_kind text, p_body text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers; ap ban_appeals;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.status <> 'banned' then raise exception 'invalid'; end if;
  if length(trim(coalesce(p_body, ''))) < 15 then raise exception 'invalid'; end if;
  select * into ap from ban_appeals where provider_id = p_id order by created_at desc limit 1;
  if ap.id is not null and ap.status = 'pending' then raise exception 'appeal_pending'; end if;
  if ap.id is not null and ap.status = 'rejected' and ap.decided_at > now() - interval '3 days' then raise exception 'appeal_wait'; end if;
  insert into ban_appeals(provider_id, kind, body) values (p_id, left(coalesce(p_kind, ''), 40), left(trim(p_body), 800));
  return true;
end $function$
