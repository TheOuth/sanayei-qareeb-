-- v32: إعادة تسمية الخدمة من «صنايعي قريب» إلى «قريب» في نصوص الإشعارات (نصوص فقط، لا تغيير في المنطق)
do $$
declare r record; d text;
begin
  for r in
    select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and p.proname in ('admin_nudge_stalled','provider_remind_client','sweep_stalled_requests','trg_notif_provider','trg_push_client_accept','trg_push_client_prov_done')
  loop
    d := pg_get_functiondef(r.oid);
    d := replace(d, 'أهلًا بك في صنايعي قريب', 'أهلًا بك في قريب');
    d := replace(d, '''الصنايعي''', '''مقدم الخدمة''');
    execute d;
  end loop;
end $$;
