-- supabase-v29.sql : delete_account (حذف حسابي من ملف مقدم الخدمة) يحذف الحساب الموحّد أيضًا، لا الملف فقط.
-- سبب التعديل: بعد الحذف كان تسجيل الدخول بنفس الهاتف وكلمة السر ينجح كحساب زبون بلا ملف.

CREATE OR REPLACE FUNCTION public.delete_account(p_id uuid, p_token text, p_password text, p_code text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; ec delete_codes;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.locked_until is not null and pr.locked_until > now() then return jsonb_build_object('ok',false,'error','locked'); end if;
  if pr.password_hash is null or pr.password_hash <> crypt(coalesce(p_password,''), pr.password_hash) then
    update providers set login_fails = case when login_fails + 1 >= 5 then 0 else login_fails + 1 end,
      locked_until = case when login_fails + 1 >= 5 then now() + interval '15 minutes' else locked_until end where id = p_id;
    perform pg_sleep(1);
    return jsonb_build_object('ok',false,'error','wrong_password');
  end if;
  if pr.email is not null and coalesce(pr.email_verified,false) then
    select * into ec from delete_codes where provider_id = p_id;
    if not found then return jsonb_build_object('ok',false,'error','no_code'); end if;
    if ec.expires_at < now() then delete from delete_codes where provider_id = p_id; return jsonb_build_object('ok',false,'error','expired'); end if;
    if ec.attempts >= 3 then delete from delete_codes where provider_id = p_id; return jsonb_build_object('ok',false,'error','too_many'); end if;
    if ec.code_hash <> encode(digest(trim(coalesce(p_code,'')) || p_id::text || 'del','sha256'),'hex') then
      update delete_codes set attempts = attempts + 1 where provider_id = p_id;
      return jsonb_build_object('ok',false,'error','wrong_code','left',2 - ec.attempts);
    end if;
  end if;
  delete from providers where id = p_id;
  -- v29: حذف الحساب الموحّد المرتبط أيضًا (كان يبقى حساب زبون يسجّل الدخول بنفس البيانات)
  if pr.account_id is not null then
    update requests set client_account_id = null where client_account_id = pr.account_id;
    delete from client_devices where account_id = pr.account_id;
    delete from accounts where id = pr.account_id;
  end if;
  return jsonb_build_object('ok',true);
end $function$;
