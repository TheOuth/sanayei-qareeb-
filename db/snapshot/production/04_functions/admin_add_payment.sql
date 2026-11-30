-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_add_payment(p_code text, p_id uuid, p_amount numeric, p_note text)
-- Returns: uuid | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 1dd613f716ff349c77bcbc170599b08d | chars: 868

CREATE OR REPLACE FUNCTION public.admin_add_payment(p_code text, p_id uuid, p_amount numeric, p_note text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pid uuid; n text := left(btrim(coalesce(p_note, '')), 200);
begin
  perform assert_admin(p_code);
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'invalid'; end if;
  if n = '' then raise exception 'note_required'; end if;
  if not exists (select 1 from providers where id = p_id) then raise exception 'not_found'; end if;
  if exists (select 1 from commission_payments where provider_id = p_id and lower(btrim(note)) = lower(n)) then raise exception 'duplicate_note'; end if;
  insert into commission_payments(provider_id, amount, note) values (p_id, round(p_amount), n) returning id into pid;
  return pid;
end $function$
