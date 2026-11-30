-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_unban(p_code text, p_id uuid, p_note text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): c760c33c323570f1787833d74f535ffa | chars: 878

CREATE OR REPLACE FUNCTION public.admin_unban(p_code text, p_id uuid, p_note text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  update providers set status = 'approved', last_seen = now() where id = p_id and status = 'banned';
  update bans set lifted_at = now() where provider_id = p_id and lifted_at is null;
  update ban_appeals set status = 'accepted', admin_note = left(coalesce(p_note, ''), 300), decided_at = now() where provider_id = p_id and status = 'pending';
  perform notif_add(p_id, 'account', 'تمت استعادة حسابك', coalesce(nullif(p_note, ''), 'راجعنا طلبك وأعدنا تفعيل حسابك. التزم بإكمال الخدمات من داخل التطبيق وسداد العمولة.'));
  insert into audit_log(action, provider_id, detail) values ('unban', p_id, left(coalesce(p_note, ''), 200));
  return true;
end $function$
