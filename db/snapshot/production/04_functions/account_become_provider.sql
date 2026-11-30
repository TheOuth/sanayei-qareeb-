-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: account_become_provider(p_id uuid, p_token text, p jsonb)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 0b4822965204ac8536d5fb2ad641097a | chars: 1239

CREATE OR REPLACE FUNCTION public.account_become_provider(p_id uuid, p_token text, p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a accounts; ph text; pid uuid; tk text; r jsonb;
begin
  select * into a from accounts where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if exists (select 1 from providers where account_id = a.id) then raise exception 'already_provider'; end if;
  ph := coalesce(a.phone, norm_phone(p->>'phone'));
  if ph is null then raise exception 'invalid_phone'; end if;
  if a.phone is null then
    if exists (select 1 from accounts where phone = ph) then raise exception 'phone_taken'; end if;
    update accounts set phone = ph where id = a.id;
  end if;
  r := register_provider(p || jsonb_build_object('name', coalesce(nullif(a.name,''), p->>'name')) || jsonb_build_object('phone', ph, 'password', 'tmp' || encode(gen_random_bytes(8),'hex')));
  pid := (r->>'id')::uuid; tk := r->>'token';
  update providers set password_hash = a.password_hash, account_id = a.id, name = coalesce(nullif(a.name,''), name) where id = pid;
  return jsonb_build_object('id', pid, 'token', tk);
end $function$
