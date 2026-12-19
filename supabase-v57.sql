-- v57: ترتيب صريح، فحص اسم المستخدم المباشر، رسالة ترحيب «ساهلة»
CREATE OR REPLACE FUNCTION public.featured_providers(p_lat double precision, p_lng double precision, p_limit integer, p_offset integer, p_sort text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare lim int := greatest(1, least(coalesce(p_limit, 12), 24)); off int := greatest(0, coalesce(p_offset, 0)); items jsonb; n int;
begin
  with c as (
    select p, case when p_lat is null or p_lng is null then null else haversine_km(p_lat, p_lng, p.lat, p.lng) end d,
           (select coalesce(avg(stars),0) from reviews r where r.provider_id = p.id) av,
           (select count(stars) from reviews r where r.provider_id = p.id) rn,
           (select count(*) from reviews r where r.provider_id = p.id and success) ok,
           profile_pct(p) + (case when p.verified then 20 else 0 end) + least(job_count(p.id), 30) * 3
             + least((select count(*) from requests q where q.provider_id = p.id and q.created_at > now() - interval '30 days'), 10)::int * 5 score,
           is_available(p) av_now, job_count(p.id) jc,
           (select case when (rs->>'n')::int >= 3 then 100.0 * (rs->>'fast')::int / (rs->>'n')::int else -1 end from (select reply_stat(p.id) rs) z) rp
    from providers p where p.status = 'approved' and not state_closed(p.state_id)
  ), o as (
    select *, coalesce(floor(d / 3), 0) band, case when rn >= 3 then av else 0 end sav,
      (case when coalesce(p_sort,'') = '' then av_now else false end) pri,
      case coalesce(p_sort,'') when 'near' then coalesce(d, 1e9)
        when 'rating' then -(case when rn >= 3 then av else -1 end)
        when 'reply' then -rp
        when 'oldest' then extract(epoch from (p).created_at)
        when 'jobs' then -jc::double precision
        else 0 end sk
    from c
  ), pg as (
    select * from o order by pri desc, sk, av_now desc, band, score desc, sav desc, ok desc, d nulls last, (p).created_at limit lim + 1 offset off
  )
  select coalesce(jsonb_agg(provider_public(p, d) order by pri desc, sk, av_now desc, band, score desc, sav desc, ok desc, d nulls last), '[]'::jsonb), count(*) into items, n
  from (select * from pg limit lim) z;
  return jsonb_build_object('items', items,
    'more', exists (select 1 from providers where status = 'approved' and not state_closed(state_id) offset off + lim));
end $function$;

CREATE OR REPLACE FUNCTION public.username_status(p_id uuid, p_token text, p_username text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u text := lower(btrim(coalesce(p_username, ''))); pr providers;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.username_changed then return 'already'; end if;
  if u = lower(coalesce(pr.username, '')) then return 'same'; end if;
  if length(u) < 3 then return 'short'; end if;
  if length(u) > 20 then return 'long'; end if;
  if u !~ '^[a-z]' then return 'start'; end if;
  if u !~ '^[a-z0-9_]+$' then return 'chars'; end if;
  if exists (select 1 from reserved_usernames r where r.name = u and r.assigned_to is distinct from p_id) then return 'reserved'; end if;
  if exists (select 1 from providers where lower(username) = u and id <> p_id) then return 'taken'; end if;
  return 'ok';
end $function$;

CREATE OR REPLACE FUNCTION public.trg_notif_provider()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status is distinct from old.status then
    if new.status = 'approved' then perform notif_add(new.id, 'account', 'تم قبول حسابك', E'أهلًا بك في ساهلة، ونتمنى لك التوفيق. ملفك الآن ظاهر للزبائن.\nأكمل بياناتك الشخصية لتظهر في أعلى الاقتراحات وتزيد عدد طلباتك، وبإكمالها تنال علامة التوثيق التي تمنحك ثقة الزبائن.');
    elsif new.status = 'rejected' then perform notif_add(new.id, 'account', 'لم يُقبل حسابك', 'تواصل مع الدعم لمعرفة السبب وتصحيح بياناتك.');
    elsif new.status = 'suspended' then perform notif_add(new.id, 'account', 'تم إيقاف حسابك مؤقتًا', 'تواصل مع الدعم لمعرفة التفاصيل.');
    end if;
  end if;
  if new.verified and not old.verified then
    perform notif_add(new.id, 'verify', 'تم توثيق هويتك', 'حصلت على علامة التوثيق. سيراها الزبائن بجانب اسمك.');
  end if;
  return new;
end $function$;

grant execute on function username_status(uuid,text,text) to anon, authenticated;
