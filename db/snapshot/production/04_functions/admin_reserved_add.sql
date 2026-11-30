-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reserved_add(p_code text, p_names text, p_note text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 391e2aa4ad2222698094f2bffbf7661e | chars: 761

CREATE OR REPLACE FUNCTION public.admin_reserved_add(p_code text, p_names text, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t text; n int := 0; bad int := 0;
begin
  perform assert_admin(p_code);
  foreach t in array regexp_split_to_array(lower(coalesce(p_names, '')), '[\s,;،]+') loop
    t := ltrim(trim(t), '@');
    if t = '' then continue; end if;
    if t !~ '^[a-z][a-z0-9_]{2,19}$' then bad := bad + 1; continue; end if;
    insert into reserved_usernames(name, note) values (t, left(coalesce(p_note, ''), 120)) on conflict (name) do nothing;
    if found then n := n + 1; end if;
  end loop;
  return jsonb_build_object('added', n, 'invalid', bad);
end $function$
