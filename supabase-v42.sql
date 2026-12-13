-- v42: خدمات جديدة (محامي، عربات شفط الصرف الصحي) + إخفاء الخدمات التي بلا مقدمي خدمة (تحكم من الإدارة)
insert into services (id, name, icon, sort, active, cat, featured, tag) values
  ('lawyer', 'محامي', '⚖️', 490, true, 'pro', false, 'جديدة'),
  ('sewage', 'عربات شفط الصرف الصحي', '🚛', 500, true, 'home', false, 'جديدة')
on conflict (id) do nothing;
update services set cat = 'pro' where id = 's76a19316' and coalesce(cat, '') = '';

create or replace function list_services() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'icon', s.icon, 'active', s.active, 'cat', s.cat, 'featured', s.featured, 'feat_order', s.feat_order, 'tag', s.tag,
    'n', (select count(*) from providers p where p.status = 'approved' and s.id = any(p.services))) order by s.sort, s.name), '[]'::jsonb) from services s;
$$;

create or replace function app_config() returns jsonb language sql stable security definer set search_path = public as $$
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
    'apk_on', coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' and coalesce((select value from app_settings where key = 'apk_url'), '') <> '',
    'apk_url', case when coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' then coalesce((select value from app_settings where key = 'apk_url'), '') else '' end,
    'soc_fb', coalesce(nullif((select value from app_settings where key = 'soc_fb'), ''), 'SanayeiSD'),
    'soc_ig', coalesce(nullif((select value from app_settings where key = 'soc_ig'), ''), 'SanayeiSD'),
    'soc_tt', coalesce(nullif((select value from app_settings where key = 'soc_tt'), ''), 'SanayeiSD'),
    'soc_x', coalesce(nullif((select value from app_settings where key = 'soc_x'), ''), 'SanayeiSD'),
    'hide_empty', coalesce((select value from app_settings where key = 'hide_empty'), '0') = '1');
$$;

create or replace function admin_set_hide_empty(p_code text, p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  insert into app_settings(key, value) values ('hide_empty', case when p_on then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  return true;
end $$;
revoke execute on function admin_set_hide_empty(text, boolean) from public;
grant execute on function admin_set_hide_empty(text, boolean) to anon, authenticated;
