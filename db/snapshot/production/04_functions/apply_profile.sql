-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: apply_profile(p_id uuid, p jsonb, p_admin boolean)
-- Returns: void | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 4b158ba7b63c5760961c3137e699a657 | chars: 2593

CREATE OR REPLACE FUNCTION public.apply_profile(p_id uuid, p jsonb, p_admin boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare wa text; ph text; bd date; em text; pmin int; pmax int;
begin
  if p ? 'services' and (jsonb_typeof(p->'services') is distinct from 'array' or jsonb_array_length(p->'services') = 0) then raise exception 'invalid'; end if;
  if nullif(p->>'whatsapp', '') is not null then wa := norm_phone(p->>'whatsapp'); if wa is null then raise exception 'invalid_phone'; end if; end if;
  if p_admin and nullif(p->>'phone', '') is not null then ph := norm_phone(p->>'phone'); if ph is null then raise exception 'invalid_phone'; end if; end if;
  if p ? 'email' then em := check_email(p->>'email'); end if;
  if p ? 'photo' then perform check_photo(p->>'photo'); end if;
  if nullif(p->>'birth_date', '') is not null then bd := check_birth(p->>'birth_date', true); end if;
  pmin := (p->>'price')::int; pmax := (p->>'price_max')::int;
  if pmin is not null and pmax is not null and pmax > 0 and pmax < pmin then raise exception 'invalid_price'; end if;
  update providers set
    name = case when p_admin and nullif(trim(p->>'name'), '') is not null and trim(p->>'name') <> name then check_full_name(p->>'name') else name end,
    whatsapp = coalesce(wa, whatsapp),
    phone = coalesce(ph, phone),
    state_id = coalesce(nullif(p->>'state_id', ''), state_id),
    city_id = coalesce(nullif(p->>'city_id', ''), city_id),
    hood = case when p ? 'hood' then left(coalesce(p->>'hood', ''), 60) else hood end,
    lat = coalesce((p->>'lat')::double precision, lat),
    lng = coalesce((p->>'lng')::double precision, lng),
    radius = coalesce(nullif(p->>'radius', ''), radius),
    services = case when p ? 'services' then array(select jsonb_array_elements_text(p->'services')) else services end,
    experience = coalesce((p->>'experience')::int, experience),
    price = coalesce(pmin, price),
    price_max = coalesce(nullif(pmax, 0), greatest(price_max, coalesce(pmin, price))),
    bio = case when p ? 'bio' then left(coalesce(p->>'bio', ''), 200) else bio end,
    photo = case when p ? 'photo' then coalesce(p->>'photo', '') else photo end,
    birth_date = coalesce(bd, birth_date),
    email = case when p ? 'email' then em else email end,
    work_from = coalesce(nullif(p->>'from', ''), work_from),
    work_to = coalesce(nullif(p->>'to', ''), work_to),
    admin_note = case when p_admin and p ? 'admin_note' then left(coalesce(p->>'admin_note', ''), 500) else admin_note end
  where id = p_id;
end $function$
