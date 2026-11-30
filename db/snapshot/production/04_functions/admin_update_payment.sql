-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_update_payment(p_code text, p_pid uuid, p_amount numeric, p_note text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 45ddf5ecec006b1a0c1cb9ae3733aa81 | chars: 895

CREATE OR REPLACE FUNCTION public.admin_update_payment(p_code text, p_pid uuid, p_amount numeric, p_note text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n text := left(btrim(coalesce(p_note, '')), 200); prov uuid;
begin
  perform assert_admin(p_code);
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'invalid'; end if;
  if n = '' then raise exception 'note_required'; end if;
  select provider_id into prov from commission_payments where id = p_pid;
  if prov is null then raise exception 'not_found'; end if;
  if exists (select 1 from commission_payments where provider_id = prov and id <> p_pid and lower(btrim(note)) = lower(n)) then raise exception 'duplicate_note'; end if;
  update commission_payments set amount = round(p_amount), note = n where id = p_pid;
  return true;
end $function$
