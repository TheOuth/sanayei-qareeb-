-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_provider_sync_account()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 06297bd4d8f95651d4e38fb0d263953d | chars: 864

CREATE OR REPLACE FUNCTION public.trg_provider_sync_account()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a uuid;
begin
  if new.account_id is null then
    select id into a from accounts where phone = new.phone;
    if a is null then
      insert into accounts(token,name,phone,email,email_verified,password_hash,created_at)
      values (new.token,new.name,new.phone,new.email,coalesce(new.email_verified,false),new.password_hash,new.created_at) returning id into a;
    end if;
    update providers set account_id = a where id = new.id;
  else
    update accounts set phone = new.phone, name = new.name, email = new.email,
      email_verified = coalesce(new.email_verified,false), password_hash = new.password_hash
    where id = new.account_id;
  end if;
  return null;
end $function$
