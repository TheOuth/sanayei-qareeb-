// استعادة كلمة السر: يرسل رمزًا من 6 أرقام إلى البريد الموثّق عبر Brevo. يرد دائمًا ok لتفادي كشف الحسابات، ما عدا تلميح no_email.
const J = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: J });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: J });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const KEY = (Deno.env.get('BREVO_API_KEY') || '').trim();
  const SENDER = (Deno.env.get('BREVO_SENDER_EMAIL') || '').trim();
  const URL_ = Deno.env.get('SUPABASE_URL')!;
  const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (!KEY || !SENDER) return out({ error: 'not_configured' }, 503);
  let body: { login?: string } = {};
  try { body = await req.json(); } catch (_) { return out({ error: 'invalid' }, 400); }
  const login = String(body.login || '').trim().slice(0, 120);
  if (login.length < 3) return out({ error: 'invalid' }, 400);

  const r = await fetch(`${URL_}/rest/v1/rpc/issue_reset_code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SRV, Authorization: `Bearer ${SRV}` },
    body: JSON.stringify({ p_login: login }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return out({ error: 'failed' }, 500);
  if (d.skip) return out(d.why === 'no_verified_email' ? { ok: true, hint: 'no_email' } : { ok: true });

  const code = String(d.code);
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:420px;margin:auto;padding:20px;border:1px solid #DCE8F5;border-radius:16px">` +
    `<h2 style="color:#0F3A68;margin:0 0 8px">صنايعي قريب</h2>` +
    `<p style="color:#10233A">رمز استعادة كلمة السر:</p>` +
    `<div style="font-size:34px;letter-spacing:10px;font-weight:700;color:#2B8CF0;text-align:center;padding:14px;background:#F3F8FF;border-radius:12px">${code}</div>` +
    `<p style="color:#5B6F86;font-size:13px">صالح لمدة 10 دقائق. إن لم تطلب استعادة كلمة السر فتجاهل هذه الرسالة ولا تشارك الرمز مع أحد، فلا يستطيع أحد دخول حسابك بدونه.</p></div>`;
  const b = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'صنايعي قريب', email: SENDER },
      to: [{ email: d.email }],
      subject: `رمز استعادة كلمة السر ${code} - صنايعي قريب`,
      htmlContent: html,
      textContent: `رمز استعادة كلمة السر: ${code} (صالح 10 دقائق)`,
    }),
  });
  if (!b.ok) {
    console.log('brevo_error', b.status, (await b.text()).slice(0, 300));
    return out({ error: 'send_failed' }, 502);
  }
  return out({ ok: true, masked: String(d.email).replace(/^(.).*(@.*)$/, '$1***$2') });
});
