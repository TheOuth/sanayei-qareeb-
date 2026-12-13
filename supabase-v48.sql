-- v48: سحب كل شارات مقدم الخدمة كعقوبة (badge_block)
alter table public.providers add column if not exists badge_block boolean not null default false;

create or replace function public.provider_tier(p providers) returns text language plpgsql stable security definer set search_path to 'public' as $function$
declare j int := job_count(p.id); a text := '';
begin
  if p.badge_block then return ''; end if;
  a := case when j >= 100 then 'gold' when j >= 25 then 'blue' when j >= 5 then 'green' else '' end;
  if p.gray_status = 'approved' and tier_rank('gray') > tier_rank(a) then a := 'gray'; end if;
  if tier_rank(p.badge_manual) > tier_rank(a) then a := p.badge_manual; end if;
  return a;
end $function$;

create or replace function public.admin_badges(p_code text, p_filter text default 'pending', p_q text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x order by (x->>'created')::bigint desc) from (
    select jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'city_id', p.city_id, 'photo', p.photo, 'jobs', job_count(p.id), 'pct', profile_pct(p),
      'gray_status', p.gray_status, 'manual', p.badge_manual, 'reason', p.badge_reason, 'tier', provider_tier(p), 'verified', p.verified, 'blocked', p.badge_block,
      'created', (extract(epoch from p.created_at) * 1000)::bigint) x
    from providers p
    where p.status in ('approved','suspended')
      and (case p_filter when 'pending' then p.gray_status = 'pending' when 'manual' then p.badge_manual <> '' when 'blocked' then p.badge_block when 'all' then true else false end)
      and (p_q is null or p_q = '' or p.name ilike '%' || p_q || '%' or p.phone like '%' || p_q || '%')
    limit 100) z), '[]'::jsonb);
end $function$;

create or replace function public.admin_set_badge_block(p_code text, p_id uuid, p_block boolean, p_reason text default null) returns boolean language plpgsql security definer set search_path to 'public' as $function$
declare pr providers;
begin
  perform assert_admin(p_code);
  select * into pr from providers where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if pr.badge_block = coalesce(p_block, false) then return true; end if;
  update providers set badge_block = coalesce(p_block, false), badge_reason = case when coalesce(p_block, false) then left(coalesce(p_reason, ''), 200) else '' end where id = p_id;
  insert into audit_log(action, provider_id, detail) values (case when p_block then 'badge_block' else 'badge_unblock' end, p_id, left(coalesce(p_reason, ''), 150));
  if p_block then
    perform notif_add(p_id, 'badge_down:none', 'تم سحب شاراتك', 'سحبت الإدارة جميع شاراتك. ' || coalesce(nullif(trim(p_reason), ''), 'للاستفسار تواصل مع الدعم.'));
  else
    perform notif_add(p_id, 'account', 'أُعيدت شاراتك', 'أعادت الإدارة شاراتك حسب أعمالك المكتملة. شكرًا لالتزامك.');
  end if;
  return true;
end $function$;
revoke execute on function public.admin_set_badge_block(text,uuid,boolean,text) from public;
grant execute on function public.admin_set_badge_block(text,uuid,boolean,text) to anon, authenticated;
