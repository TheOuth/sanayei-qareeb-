// تذكير الحسابات غير النشطة: يتحقق من رمز المدير داخل الدالة، يسجل التذكير ويرسل بريدًا عبر Brevo.
const J = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: J });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: J });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const KEY = (Deno.env.get('BREVO_API_KEY') || '').trim();
  const SENDER = (Deno.env.get('BREVO_SENDER_EMAIL') || '').trim();
  const URL_ = Deno.env.get('SUPABASE_URL')!;
  const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  let body: { code?: string; id?: string } = {};
  try { body = await req.json(); } catch (_) { return out({ error: 'invalid' }, 400); }
  if (!body.code || !body.id) return out({ error: 'invalid' }, 400);

  const r = await fetch(`${URL_}/rest/v1/rpc/admin_inactive_remind`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SRV, Authorization: `Bearer ${SRV}` },
    body: JSON.stringify({ p_code: body.code, p_id: body.id }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return out({ error: String(d.message || 'failed') }, r.status === 400 ? 400 : 403);
  // الإشعار داخل التطبيق سُجّل؛ البريد اختياري
  if (!d.email) return out({ ok: true, emailed: false, why: 'no_email' });
  if (!KEY || !SENDER) return out({ ok: true, emailed: false, why: 'not_configured' });

  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:460px;margin:auto;padding:20px;border:1px solid #DCE8F5;border-radius:16px">` +
    `<h2 style="color:#0F3A68;margin:0 0 8px">صنايعي قريب</h2>` +
    `<p style="color:#10233A">أهلًا ${String(d.name || '').replace(/[<>&]/g, '')}،</p>` +
    `<p style="color:#10233A">لم تدخل حسابك منذ ${d.days} يومًا. تُحذف الحسابات غير النشطة بعد 6 أشهر، وتبقى لك <b>${d.left} يومًا</b> فقط.</p>` +
    `<p style="color:#10233A">افتح التطبيق وسجّل الدخول مرة واحدة ليبقى حسابك وتقييماتك محفوظة.</p>` +
    `<p style="text-align:center"><a href="https://saqapp.net" style="display:inline-block;background:#2B8CF0;color:#fff;padding:12px 26px;border-radius:12px;text-decoration:none;font-weight:700">فتح صنايعي قريب</a></p></div>`;
  const b = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'صنايعي قريب', email: SENDER },
      to: [{ email: d.email }],
      subject: 'حسابك في صنايعي قريب سيُحذف لعدم النشاط',
      htmlContent: html,
      textContent: `لم تدخل حسابك منذ ${d.days} يومًا وتبقى ${d.left} يومًا قبل الحذف. افتح https://saqapp.net وسجّل الدخول.`,
    }),
  });
  if (!b.ok) { console.log('brevo_error', b.status, (await b.text()).slice(0, 300)); return out({ ok: true, emailed: false, why: 'send_failed' }); }
  return out({ ok: true, emailed: true });
});
