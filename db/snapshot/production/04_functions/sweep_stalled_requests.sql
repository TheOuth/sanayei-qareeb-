-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: sweep_stalled_requests()
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 181073ba536eea984732c79b358548e9 | chars: 2494

CREATE OR REPLACE FUNCTION public.sweep_stalled_requests()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r record; a int := 0; b int := 0; c int := 0;
begin
  for r in select q.id, q.provider_id, q.anon_id, p.name pname from requests q join providers p on p.id = q.provider_id
           where q.accept_status = 'accepted' and q.status = 'new' and q.stall_stage < 3 and coalesce(q.accepted_at, q.created_at) < now() - interval '7 days' loop
    update requests set accept_status = 'lapsed', stall_stage = 3 where id = r.id;
    perform notif_add(r.provider_id, 'request', 'أُغلق طلب لعدم التأكيد', 'مضت 7 أيام على قبولك طلبًا دون تأكيد من الطرفين فأُغلق تلقائيًا، ولم تُحتسب خدمة ولا عمولة. إن أنجزتماه فعلًا فاطلب من الزبون إعادة الطلب.');
    perform _push_client(r.anon_id, 'أُغلق طلبك تلقائيًا', 'مضت 7 أيام على قبول ' || coalesce(r.pname, 'الصنايعي') || ' لطلبك دون تأكيد فأُغلق. يمكنك طلب الخدمة مجددًا متى شئت.');
    c := c + 1;
  end loop;
  for r in select q.id, q.provider_id, q.anon_id, p.name pname from requests q join providers p on p.id = q.provider_id
           where q.accept_status = 'accepted' and q.status = 'new' and q.stall_stage < 2 and coalesce(q.accepted_at, q.created_at) < now() - interval '3 days' loop
    update requests set stall_stage = 2 where id = r.id;
    perform notif_add(r.provider_id, 'request', 'طلب معلّق منذ 3 أيام', 'طلب مقبول لم يُؤكَّد بعد. أكّد إنجازه من لوحتك إن تمّ، وإلا سيُغلق تلقائيًا بعد 7 أيام من قبوله.');
    perform _push_client(r.anon_id, 'طلبك ما زال معلّقًا', 'هل نُفّذت الخدمة مع ' || coalesce(r.pname, 'الصنايعي') || '؟ افتح «طلباتي» وأكّد الإنجاز أو أخبرنا أنكما لم تتفقا.');
    b := b + 1;
  end loop;
  for r in select q.id, q.provider_id, q.anon_id, p.name pname from requests q join providers p on p.id = q.provider_id
           where q.accept_status = 'accepted' and q.status = 'new' and q.stall_stage < 1 and coalesce(q.accepted_at, q.created_at) < now() - interval '48 hours' loop
    update requests set stall_stage = 1 where id = r.id;
    perform notif_add(r.provider_id, 'request', 'هل نُفّذت الخدمة؟', 'مرّ يومان على قبولك طلبًا دون تأكيد. أكّد إنجازه من لوحتك حتى يُحتسب لك.');
    perform _push_client(r.anon_id, 'هل انتهت الخدمة؟', coalesce(r.pname, 'الصنايعي') || ' ينتظر تأكيدك. افتح «طلباتي» وأكّد الإنجاز أو أخبرنا بما حدث.');
    a := a + 1;
  end loop;
  return jsonb_build_object('stage1', a, 'stage2', b, 'closed', c);
end $function$
