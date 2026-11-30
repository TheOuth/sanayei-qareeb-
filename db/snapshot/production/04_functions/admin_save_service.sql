-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_save_service(p_code text, p_id text, p_name text, p_icon text, p_active boolean, p_cat text, p_featured boolean, p_tag text)
-- Returns: text | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 5c2a068c195de5d44f94fa5b82d9a165 | chars: 1641

CREATE OR REPLACE FUNCTION public.admin_save_service(p_code text, p_id text, p_name text, p_icon text, p_active boolean, p_cat text DEFAULT NULL::text, p_featured boolean DEFAULT NULL::boolean, p_tag text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sid text := nullif(p_id, ''); c text := left(coalesce(p_cat, ''), 20); t text := left(trim(coalesce(p_tag, '')), 20);
begin
  perform assert_admin(p_code);
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'invalid'; end if;
  if sid is null then
    sid := 's' || substr(md5(random()::text || clock_timestamp()::text), 1, 8);
    insert into services(id, name, icon, sort, active, cat, featured, feat_order, tag)
      values (sid, left(trim(p_name), 40), left(coalesce(nullif(trim(p_icon), ''), '🔧'), 8), coalesce((select max(sort) from services), 0) + 10, coalesce(p_active, true), c,
        coalesce(p_featured, false), coalesce((select max(feat_order) from services), 0) + 10, t);
  else
    update services set name = left(trim(p_name), 40), icon = left(coalesce(nullif(trim(p_icon), ''), icon), 8), active = coalesce(p_active, active),
      cat = case when p_cat is null then cat else c end,
      featured = coalesce(p_featured, featured),
      feat_order = case when coalesce(p_featured, false) and not featured and feat_order = 0 then coalesce((select max(feat_order) from services), 0) + 10 else feat_order end,
      tag = case when p_tag is null then tag else t end
    where id = sid;
    if not found then raise exception 'not_found'; end if;
  end if;
  return sid;
end $function$
