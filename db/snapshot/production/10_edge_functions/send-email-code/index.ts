// يرسل رمز (4 أرقام) عبر Brevo: purpose = verify (تأكيد البريد) أو delete (تأكيد حذف الحساب). kind='account' لحساب سبيل.
const J = { 'Content-Type': 'application/json; charset=utf-8' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...J, ...CORS } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const KEY = (Deno.env.get('BREVO_API_KEY') || '').trim();
  const SENDER = (Deno.env.get('BREVO_SENDER_EMAIL') || '').trim();
  const URL_ = Deno.env.get('SUPABASE_URL')!;
  const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const missing: string[] = [];
  if (!KEY) missing.push('BREVO_API_KEY');
  if (!SENDER) missing.push('BREVO_SENDER_EMAIL');
  if (missing.length) {
    const seen = Object.keys(Deno.env.toObject()).filter((k) => k.toUpperCase().includes('BREVO'));
    return out({ error: 'not_configured', missing, seen }, 503);
  }
  let body: { id?: string; token?: string; purpose?: string; kind?: string } = {};
  try { body = await req.json(); } catch (_) { return out({ error: 'invalid' }, 400); }
  if (!body.id || !body.token) return out({ error: 'invalid' }, 400);
  const del = body.purpose === 'delete';
  const acc = body.kind === 'account';

  const fn = acc ? 'issue_account_delete_code' : del ? 'issue_delete_code' : 'issue_email_code';
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SRV, Authorization: `Bearer ${SRV}` },
    body: JSON.stringify({ p_id: body.id, p_token: body.token }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return out({ error: String(d?.message || 'failed') }, r.status === 400 ? 400 : 500);

  const brand = acc ? 'سبيل' : 'صنايعي قريب';
  const code = String(d.code);
  const title = del ? 'رمز تأكيد حذف حسابك:' : 'رمز تأكيد بريدك الإلكتروني:';
  const warn = del
    ? 'هناك طلب لحذف حسابك نهائيًا. إن لم تكن أنت من طلبه فلا تشارك هذا الرمز مع أحد وغيّر كلمة السر فورًا.'
    : 'صالح لمدة 10 دقائق. إن لم تطلبه فتجاهل هذه الرسالة ولا تشاركه مع أحد.';
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:420px;margin:auto;padding:20px;border:1px solid #DCE8F5;border-radius:16px">` +
    `<h2 style="color:#0F3A68;margin:0 0 8px">${brand}</h2>` +
    `<p style="color:#10233A">${title}</p>` +
    `<div style="font-size:34px;letter-spacing:10px;font-weight:700;color:${del ? '#D64545' : '#2B8CF0'};text-align:center;padding:14px;background:#F3F8FF;border-radius:12px">${code}</div>` +
    `<p style="color:#5B6F86;font-size:13px">${warn}</p></div>`;

  const b = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: brand, email: SENDER },
      to: [{ email: d.email }],
      subject: `${del ? 'رمز حذف الحساب' : 'رمز التأكيد'} ${code} - ${brand}`,
      htmlContent: html,
      textContent: `${title} ${code} (صالح 10 دقائق)`,
    }),
  });
  if (!b.ok) {
    const t = await b.text();
    console.log('brevo_error', b.status, t.slice(0, 300));
    return out({ error: 'send_failed', status: b.status }, 502);
  }
  return out({ ok: true });
});
