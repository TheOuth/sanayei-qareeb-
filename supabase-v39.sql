-- v39: قوائم عامة لملف المقدم عند الزبون (بدون أي بيانات عن الزبائن)
create or replace function provider_public_jobs(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('service', coalesce(s.name,'خدمة'), 'icon', coalesce(s.icon,'🔧'),
    'ts', (extract(epoch from q.created_at)*1000)::bigint) order by q.created_at desc), '[]'::jsonb)
  from (select * from requests where provider_id = p_id and status = 'done' and prov_confirm = 'done'
        and exists (select 1 from providers where id = p_id and status = 'approved')
        order by created_at desc limit 100) q left join services s on s.id = q.service;
$$;
create or replace function provider_public_reviews(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('stars', stars, 'comment', comment, 'success', success,
    'ts', (extract(epoch from created_at)*1000)::bigint) order by created_at desc), '[]'::jsonb)
  from (select * from reviews where provider_id = p_id
        and exists (select 1 from providers where id = p_id and status = 'approved')
        order by created_at desc limit 100) r;
$$;
grant execute on function provider_public_jobs(uuid), provider_public_reviews(uuid) to anon, authenticated;
