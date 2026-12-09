-- v33: روابط التواصل الاجتماعي قابلة للتعديل من لوحة التحكم (أسماء المستخدمين فقط، الافتراضي SanayeiSD)
create or replace function public.app_config()
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select jsonb_build_object(
    'support_whatsapp', coalesce((select value from app_settings where key = 'support_whatsapp'), ''),
    'support_email', coalesce((select value from app_settings where key = 'support_email'), ''),
    'commission_pct', coalesce((select value from app_settings where key = 'commission_pct'), '0')::numeric,
    'commission_fixed', coalesce((select value from app_settings where key = 'commission_fixed'), '0')::numeric,
    'min_build', coalesce(nullif((select value from app_settings where key = 'min_build'), ''), '0')::int,
    'latest_build', coalesce(nullif((select value from app_settings where key = 'latest_build'), ''), '0')::int,
    'update_url', coalesce((select value from app_settings where key = 'update_url'), ''),
    'update_msg', coalesce((select value from app_settings where key = 'update_msg'), ''),
    'closed_states', coalesce((select value from app_settings where key = 'closed_states'), ''),
    'price_floor', coalesce(nullif((select value from app_settings where key = 'price_floor'), ''), '10000')::bigint,
    'price_cap', coalesce(nullif((select value from app_settings where key = 'price_cap'), ''), '1000000')::bigint,
    'show_done_count', coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1',
    'done_count', case when coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1'
      then (select count(*)::int from requests where status = 'done' and prov_confirm = 'done') else 0 end,
    'show_play', coalesce((select value from app_settings where key = 'show_play'), '0') = '1' and coalesce((select value from app_settings where key = 'play_url'), '') <> '',
    'play_url', case when coalesce((select value from app_settings where key = 'show_play'), '0') = '1' then coalesce((select value from app_settings where key = 'play_url'), '') else '' end,
    'soc_fb', coalesce(nullif((select value from app_settings where key = 'soc_fb'), ''), 'SanayeiSD'),
    'soc_ig', coalesce(nullif((select value from app_settings where key = 'soc_ig'), ''), 'SanayeiSD'),
    'soc_tt', coalesce(nullif((select value from app_settings where key = 'soc_tt'), ''), 'SanayeiSD'),
    'soc_x', coalesce(nullif((select value from app_settings where key = 'soc_x'), ''), 'SanayeiSD'));
$function$;

create or replace function public.admin_save_store_settings(p_code text, p jsonb)
 returns boolean language plpgsql security definer set search_path to 'public'
as $function$
declare k text; v text;
begin
  perform assert_admin(p_code);
  if p ? 'show_done_count' then
    insert into app_settings(key, value) values ('show_done_count', case when (p->>'show_done_count') in ('true', '1') then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'show_play' then
    insert into app_settings(key, value) values ('show_play', case when (p->>'show_play') in ('true', '1') then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'play_url' then
    if btrim(coalesce(p->>'play_url', '')) <> '' and btrim(p->>'play_url') !~* '^https://play\.google\.com/[^\s]*$' then raise exception 'bad_play_url'; end if;
    insert into app_settings(key, value) values ('play_url', left(btrim(coalesce(p->>'play_url', '')), 300)) on conflict (key) do update set value = excluded.value;
  end if;
  foreach k in array array['soc_fb','soc_ig','soc_tt','soc_x'] loop
    if p ? k then
      v := btrim(coalesce(p->>k, ''));
      v := regexp_replace(v, '^@', '');
      if v <> '' and v !~ '^[A-Za-z0-9._]{1,40}$' then raise exception 'bad_social'; end if;
      insert into app_settings(key, value) values (k, v) on conflict (key) do update set value = excluded.value;
    end if;
  end loop;
  return true;
end $function$;
