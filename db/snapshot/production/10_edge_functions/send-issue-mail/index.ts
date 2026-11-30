// بريد البلاغات: mode=ack (تأكيد الاستلام لصاحب البلاغ) أو mode=status (تحديث الحالة من المدير)
const J = { 'Content-Type': 'application/json; charset=utf-8' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...J, ...CORS } });
const esc = (s: string) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const ST: Record<string, string> = { new: 'قيد الاستلام', review: 'قيد المراجعة', resolved: 'تم الحل', rejected: 'مغلق' };

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const KEY = (Deno.env.get('BREVO_API_KEY') || '').trim();
  const SENDER = (Deno.env.get('BREVO_SENDER_EMAIL') || '').trim();
  const URL_ = Deno.env.get('SUPABASE_URL')!;
  const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (!KEY || !SENDER) return out({ error: 'not_configured' }, 503);
  let b: Record<string, string> = {};
  try { b = await req.json(); } catch (_) { return out({ error: 'invalid' }, 400); }
  if (!b.issue) return out({ error: 'invalid' }, 400);
  const rpc = async (fn: string, args: unknown) => {
    const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SRV, Authorization: `Bearer ${SRV}` }, body: JSON.stringify(args) });
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, d };
  };
  let info: { email: string; kind: string; id?: string; status?: string; note?: string };
  const ack = b.mode !== 'status';
  if (ack) {
    const r = await rpc('issue_mail_ack', { p_issue: b.issue, p_acc: b.acc || null, p_acc_token: b.acc_token || null, p_pid: b.pid || null, p_ptoken: b.ptoken || null });
    if (!r.ok) return out({ error: String(r.d?.message || 'failed') }, 400);
    info = r.d;
  } else {
    const r = await rpc('issue_mail_status', { p_code: b.code || '', p_id: b.issue });
    if (!r.ok) return out({ error: String(r.d?.message || 'failed') }, 400);
    info = r.d;
  }
  const ref = String(b.issue).slice(0, 8).toUpperCase();
  const line = ack ? 'وصلنا بلاغك وسنراجعه قريبًا. سنرسل لك على هذا البريد أي تحديث على حالته.' : `تم تحديث حالة بلاغك إلى: <b>${esc(ST[info.status || ''] || info.status || '')}</b>`;
  const note = !ack && info.note ? `<p style="color:#10233A;background:#F3F8FF;padding:10px;border-radius:10px;white-space:pre-wrap;line-height:1.7">${esc(info.note)}</p>` : '';
  const tip = '<p style="color:#7A5A12;background:#FFF6E5;padding:8px;border-radius:10px;font-size:12px">إذا وصلتك رسائلنا في مجلد الرسائل غير المرغوب فيها، اضغط «ليست رسالة غير مرغوب فيها» لتصلك الرسائل القادمة في الوارد.</p>';
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:440px;margin:auto;padding:20px;border:1px solid #DCE8F5;border-radius:16px">` +
    `<h2 style="color:#0F3A68;margin:0 0 8px">صنايعي قريب</h2><p style="color:#10233A">${ack ? 'تم استلام طلبك ✅' : 'تحديث على بلاغك'}</p>` +
    `<p style="color:#10233A">${line}</p>${note}<p style="color:#5B6F86;font-size:13px">نوع البلاغ: ${esc(info.kind)} · رقم المتابعة: ${ref}</p>${tip}</div>`;
  const m = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: 'صنايعي قريب', email: SENDER }, to: [{ email: info.email }], subject: ack ? `تم استلام بلاغك (${ref}) - صنايعي قريب` : `تحديث بلاغك (${ref}) - صنايعي قريب`, htmlContent: html }),
  });
  if (!m.ok) { console.log('brevo_error', m.status, (await m.text()).slice(0, 200)); return out({ error: 'send_failed' }, 502); }
  return out({ ok: true });
});
