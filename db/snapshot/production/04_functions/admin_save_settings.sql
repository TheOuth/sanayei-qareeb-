-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_save_settings(p_code text, p jsonb)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 92bb98820d96a31009acb54c7d8dcc36 | chars: 4202

CREATE OR REPLACE FUNCTION public.admin_save_settings(p_code text, p jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cp numeric := greatest(0, least(coalesce(nullif(p->>'commission_pct', '')::numeric, 0), 30)); cf numeric := greatest(0, least(coalesce(nullif(p->>'commission_fixed', '')::numeric, 0), 1000000)); k text; pf bigint; pc bigint; pm jsonb;
begin
  perform assert_admin(p_code);
  insert into app_settings(key, value) values ('support_whatsapp', left(coalesce(p->>'support_whatsapp', ''), 30)) on conflict (key) do update set value = excluded.value;
  insert into app_settings(key, value) values ('support_email', left(coalesce(p->>'support_email', ''), 100)) on conflict (key) do update set value = excluded.value;
  insert into app_settings(key, value) values ('commission_pct', cp::text) on conflict (key) do update set value = excluded.value;
  insert into app_settings(key, value) values ('commission_fixed', cf::text) on conflict (key) do update set value = excluded.value;
  if p ? 'price_floor' or p ? 'price_cap' then
    pf := greatest(0, least(coalesce(nullif(p->>'price_floor', '')::bigint, 10000), 1000000000));
    pc := greatest(0, least(coalesce(nullif(p->>'price_cap', '')::bigint, 1000000), 1000000000000));
    if pc < pf then raise exception 'invalid'; end if;
    insert into app_settings(key, value) values ('price_floor', pf::text) on conflict (key) do update set value = excluded.value;
    insert into app_settings(key, value) values ('price_cap', pc::text) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'pay_methods' then
    if jsonb_typeof(p->'pay_methods') is distinct from 'array' or jsonb_array_length(p->'pay_methods') > 8 then raise exception 'invalid'; end if;
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', left(regexp_replace(lower(coalesce(x->>'id', '')), '[^a-z0-9_]', '', 'g'), 20),
        'name', left(trim(coalesce(x->>'name', '')), 30),
        'account_no', left(trim(coalesce(x->>'account_no', '')), 40),
        'account_name', left(trim(coalesce(x->>'account_name', '')), 60),
        'on', coalesce((x->>'on')::boolean, false))), '[]'::jsonb)
      into pm from jsonb_array_elements(p->'pay_methods') x where coalesce(x->>'id', '') <> '' and coalesce(x->>'name', '') <> '';
    insert into app_settings(key, value) values ('pay_methods', pm::text) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'min_build' then
    insert into app_settings(key, value) values ('min_build', greatest(0, least(coalesce(nullif(p->>'min_build', '')::int, 0), 1000000))::text) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'latest_build' then
    insert into app_settings(key, value) values ('latest_build', greatest(0, least(coalesce(nullif(p->>'latest_build', '')::int, 0), 1000000))::text) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'update_url' then
    if coalesce(p->>'update_url', '') <> '' and (p->>'update_url') !~ '^https://' then raise exception 'invalid'; end if;
    insert into app_settings(key, value) values ('update_url', left(coalesce(p->>'update_url', ''), 300)) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'update_msg' then
    insert into app_settings(key, value) values ('update_msg', left(coalesce(p->>'update_msg', ''), 300)) on conflict (key) do update set value = excluded.value;
  end if;
  foreach k in array array['commission_text', 'commission_account_no', 'commission_account_name', 'commission_whatsapp', 'closed_states', 'legal_privacy', 'legal_terms'] loop
    if p ? k then
      insert into app_settings(key, value) values (k, left(coalesce(p->>k, ''), case when k = 'commission_text' then 600 when k = 'closed_states' then 400 when k like 'legal_%' then 30000 else 120 end))
      on conflict (key) do update set value = excluded.value;
      if k like 'legal_%' then insert into app_settings(key, value) values ('legal_updated', (extract(epoch from now()) * 1000)::bigint::text) on conflict (key) do update set value = excluded.value; end if;
    end if;
  end loop;
  return true;
end $function$
