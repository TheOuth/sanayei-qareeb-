-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_ban_check()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): ccf255d67b916f99bbba374e67d8de37 | chars: 988

CREATE OR REPLACE FUNCTION public.trg_ban_check()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare mid uuid; em text := lower(coalesce(new.email, ''));
begin
  if tg_op = 'INSERT' or new.email is distinct from old.email or new.phone is distinct from old.phone then
    if exists (select 1 from bans b where b.lifted_at is null and b.provider_id is distinct from new.id and (b.phone = new.phone or (em <> '' and b.email = em))) then
      raise exception 'banned_contact';
    end if;
  end if;
  if tg_op = 'INSERT' or new.name is distinct from old.name or new.birth_date is distinct from old.birth_date then
    select b.id into mid from bans b where b.lifted_at is null and b.provider_id is distinct from new.id and new.birth_date is not null
      and b.birth_date = new.birth_date and name_match(b.name_norm, norm_ar(new.name)) order by b.created_at desc limit 1;
    new.ban_match := mid;
  end if;
  return new;
end $function$
