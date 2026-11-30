-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_respond_request(p_id uuid, p_token text, p_request uuid, p_accept boolean)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): c434840a2a7b926210a6d154870fbab7 | chars: 1206

CREATE OR REPLACE FUNCTION public.provider_respond_request(p_id uuid, p_token text, p_request uuid, p_accept boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rq requests;
begin
  if not exists (select 1 from providers where id = p_id and token = p_token and status <> 'banned') then raise exception 'forbidden'; end if;
  select * into rq from requests where id = p_request and provider_id = p_id for update;
  if not found then raise exception 'forbidden'; end if;
  if req_state(rq) <> 'pending' then return jsonb_build_object('ok', false, 'state', req_state(rq)); end if;
  if p_accept then
    update requests set accept_status = 'accepted', responded_at = now(), accepted_at = now() where id = rq.id;
    update requests set accept_status = 'taken' where anon_id = rq.anon_id and id <> rq.id and accept_status = 'pending'
      and service = rq.service and created_at > now() - interval '24 hours';
    return jsonb_build_object('ok', true, 'state', 'accepted');
  end if;
  update requests set accept_status = 'declined', responded_at = now() where id = rq.id;
  return jsonb_build_object('ok', true, 'state', 'declined');
end $function$
