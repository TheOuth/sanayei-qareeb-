-- يرجع provider_notifications لتعريفه السابق ثم يحذف دوال v30 وأعمدتها (الإشعارات الترويجية المخزنة تبقى صفوفًا نصية بلا روابط)
create or replace function provider_notifications(p_id uuid, p_token text, p_mark boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare pr providers; res jsonb;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(x order by x.ts desc) from (
        select n.id, n.kind, n.title, n.body, (extract(epoch from n.created_at) * 1000)::bigint ts,
          (n.created_at > pr.notif_read_at and not exists (select 1 from notif_seen s where s.provider_id = p_id and s.notif_id = n.id)) as unread
        from notifications n where (n.provider_id = p_id or n.provider_id is null) and n.created_at > pr.created_at
          and not exists (select 1 from notif_hidden h where h.provider_id = p_id and h.notif_id = n.id)
        order by n.created_at desc limit 60) x), '[]'::jsonb)) into res;
  if p_mark then update providers set notif_read_at = now() where id = p_id; end if;
  return res;
end $$;
drop function if exists promo_latest(boolean);
drop function if exists admin_promo_stop(text, uuid);
drop function if exists admin_promos(text);
drop function if exists admin_send_promo(text, text, text, jsonb, int);
drop function if exists promo_clean_links(jsonb);
alter table notifications drop column if exists popup_until;
alter table notifications drop column if exists links;
