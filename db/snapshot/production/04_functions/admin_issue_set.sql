-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_issue_set(p_code text, p_id uuid, p_status text, p_note text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): bb2cba0c78146f6908a08243cacbd140 | chars: 495

CREATE OR REPLACE FUNCTION public.admin_issue_set(p_code text, p_id uuid, p_status text, p_note text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  if p_status not in ('new','review','resolved','rejected') then raise exception 'invalid'; end if;
  update issue_reports set status = p_status, admin_note = left(coalesce(p_note,''), 1500), updated_at = now() where id = p_id;
  return found;
end $function$
