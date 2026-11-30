-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: register_provider(p jsonb)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 28e69832e20dfe31e5923a6ebc940bfa | chars: 1907

CREATE OR REPLACE FUNCTION public.register_provider(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pid uuid; tk text; ph text := norm_phone(p->>'phone'); wa text := coalesce(norm_phone(nullif(p->>'whatsapp', '')), norm_phone(p->>'phone')); bd date; cs text := left(trim(coalesce(p->>'custom_service', '')), 40);
  pmin int := coalesce((p->>'price')::int, 0); pmax int := coalesce((p->>'price_max')::int, 0);
begin
  if ph is null or wa is null then raise exception 'invalid_phone'; end if; perform check_full_name(p->>'name');
  if length(coalesce(p->>'password', '')) < 6 then raise exception 'weak'; end if;
  if jsonb_typeof(p->'services') is distinct from 'array' or (jsonb_array_length(p->'services') = 0 and length(cs) < 2) then raise exception 'invalid'; end if;
  if pmax = 0 then pmax := pmin; end if;
  if pmax < pmin then raise exception 'invalid_price'; end if;
  perform check_photo(p->>'photo');
  bd := check_birth(p->>'birth_date', true);
  insert into providers(name, phone, whatsapp, state_id, city_id, hood, lat, lng, radius, services, experience, price, price_max, bio, work_from, work_to, password_hash, photo, birth_date)
  values (left(p->>'name', 80), ph, wa, p->>'state_id', p->>'city_id', left(coalesce(p->>'hood',''), 60),
          (p->>'lat')::double precision, (p->>'lng')::double precision, p->>'radius',
          array(select jsonb_array_elements_text(p->'services')), (p->>'experience')::int, pmin, pmax,
          left(coalesce(p->>'bio',''), 200), p->>'from', p->>'to', crypt(p->>'password', gen_salt('bf')), coalesce(p->>'photo', ''), bd)
  returning id, token into pid, tk;
  if length(cs) >= 2 then insert into custom_services(provider_id, name, note) values (pid, cs, left(coalesce(p->>'custom_note', ''), 200)); end if;
  return jsonb_build_object('id', pid, 'token', tk);
end $function$
