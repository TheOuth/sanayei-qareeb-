-- v40: معرض الأعمال (حتى 5 صور بشرح قصير) لكل مقدم خدمة
alter table providers add column if not exists portfolio jsonb not null default '[]'::jsonb;
create or replace function set_portfolio(p_id uuid, p_token text, p_items jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare it jsonb; clean jsonb := '[]'::jsonb; n int := 0; im text; cp text;
begin
  perform 1 from providers where id = p_id and token = p_token and status <> 'banned';
  if not found then raise exception 'forbidden'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'invalid'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    im := coalesce(it->>'img', ''); cp := left(btrim(coalesce(it->>'cap', '')), 120);
    if im = '' then continue; end if;
    if not (im ~ '^data:image/(jpeg|png|webp);base64,' or im ~ '^https://') or length(im) > 400000 then raise exception 'invalid'; end if;
    n := n + 1; if n > 5 then raise exception 'too_many'; end if;
    clean := clean || jsonb_build_array(jsonb_build_object('img', im, 'cap', cp));
  end loop;
  update providers set portfolio = clean where id = p_id;
  return true;
end $$;
create or replace function provider_public_portfolio(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select portfolio from providers where id = p_id and status = 'approved'), '[]'::jsonb);
$$;
create or replace function provider_my_portfolio(p_id uuid, p_token text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select portfolio from providers where id = p_id and token = p_token), '[]'::jsonb);
$$;
grant execute on function set_portfolio(uuid,text,jsonb), provider_public_portfolio(uuid), provider_my_portfolio(uuid,text) to anon, authenticated;
