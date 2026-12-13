// FCM v1 push. Called by a DB trigger with x-push-secret. provider_id => provider devices; anon_id => client devices; neither => topic 'all'.
// v11: لا يُحذف رمز الجهاز إلا إذا قال FCM إنه غير صالح فعلًا (UNREGISTERED)، وتُسجَّل الإخفاقات في push_log للتشخيص.
const J = { 'Content-Type': 'application/json; charset=utf-8' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: J });
const URL_ = Deno.env.get('SUPABASE_URL')!;
const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SH = { apikey: SRV, Authorization: `Bearer ${SRV}`, 'Content-Type': 'application/json' };

type SA = { client_email: string; private_key: string; project_id: string };

function parseSA(raw0: string): SA | null {
  let raw = raw0.trim();
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) raw = raw.slice(1, -1).trim();
  const ok = (o: any): SA | null => (o && o.client_email && o.private_key && o.project_id ? { client_email: o.client_email, private_key: String(o.private_key), project_id: o.project_id } : null);
  try { const r = ok(JSON.parse(raw)); if (r) return r; } catch (_) { /* next */ }
  if (!raw.startsWith('{')) { try { const r = ok(JSON.parse(atob(raw))); if (r) return r; } catch (_) { /* next */ } }
  const f = (k: string) => { const m = raw.match(new RegExp('"' + k + '"\\s*:\\s*"([\\s\\S]*?)"\\s*[,}]')); return m ? m[1] : ''; };
  return ok({ client_email: f('client_email'), private_key: f('private_key'), project_id: f('project_id') });
}

function pemBody(k: string): string {
  let s = k.replace(/-----BEGIN[^-]*-----/g, '').replace(/-----END[^-]*-----/g, '');
  s = s.split('\\n').join('').split('\\r').join('');
  return s.replace(/[^A-Za-z0-9+\/=]/g, '');
}

const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (o: unknown) => b64u(new TextEncoder().encode(JSON.stringify(o)));

let cached: { tok: string; exp: number } | null = null;
async function accessToken(sa: SA): Promise<string> {
  if (cached && cached.exp > Date.now() + 60000) return cached.tok;
  const now = Math.floor(Date.now() / 1000);
  const head = enc({ alg: 'RS256', typ: 'JWT' });
  const claim = enc({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const pem = pemBody(sa.private_key);
  if (pem.length < 1000) throw new Error('private_key_too_short rawlen=' + sa.private_key.length + ' bodylen=' + pem.length + ' head=' + sa.private_key.slice(0, 30).replace(/[A-Za-z0-9+\/]{12,}/g, '…'));
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claim}`));
  const jwt = `${head}.${claim}.${b64u(sig)}`;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  const d = await r.json();
  if (!d.access_token) throw new Error('token_failed:' + (d.error || '') + ':' + (d.error_description || ''));
  cached = { tok: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return cached.tok;
}

async function logFail(target: string, status: number, detail: string) {
  try { await fetch(`${URL_}/rest/v1/push_log`, { method: 'POST', headers: SH, body: JSON.stringify({ target: target.slice(0, 60), status, detail: detail.slice(0, 400) }) }); } catch (_) { /* ignore */ }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const sr = await fetch(`${URL_}/rest/v1/rpc/push_secret_for_function`, { method: 'POST', headers: SH, body: '{}' });
  const secret = await sr.json().catch(() => null);
  if (!secret || req.headers.get('x-push-secret') !== secret) return out({ error: 'forbidden' }, 403);

  const raw = (Deno.env.get('FIREBASE_SERVICE_ACCOUNT') || '').trim();
  if (!raw) return out({ error: 'not_configured' }, 503);
  const sa = parseSA(raw);
  if (!sa) return out({ error: 'bad_service_account', len: raw.length, first: raw.slice(0, 1), last: raw.slice(-1), has_key: raw.includes('private_key'), has_email: raw.includes('client_email') }, 503);

  let b: { provider_id?: string | null; anon_id?: string | null; title?: string; body?: string; kind?: string } = {};
  try { b = await req.json(); } catch (_) { return out({ error: 'invalid' }, 400); }
  const title = String(b.title || '').slice(0, 120);
  const body = String(b.body || '').slice(0, 300);
  if (!title) return out({ error: 'invalid' }, 400);

  let tok: string;
  try { tok = await accessToken(sa); } catch (e) { await logFail('auth', 503, String((e as Error).message)); return out({ error: 'auth_failed', detail: String((e as Error).message).slice(0, 250), rawlen: raw.length }, 503); }
  // قناة الصوت: الطلبات وقبولها بصوت أعلى وأدفأ، وغيرها بنغمة هادئة (القنوات معرّفة داخل التطبيق)
  const kind = String(b.kind || '');
  const channel = kind === 'request' || kind === 'client_accept' ? 'sq_request' : 'sq_alerts';
  const send = (target: Record<string, string>) =>
    fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { ...target, notification: { title, body: body || ' ' }, data: { kind }, android: { priority: 'HIGH', notification: { channel_id: channel } } } }),
    });

  if (!b.provider_id && !b.anon_id) {
    const r = await send({ topic: 'all' });
    if (!r.ok) await logFail('topic:all', r.status, await r.text().catch(() => ''));
    return out({ ok: r.ok, status: r.status });
  }
  const table = b.provider_id ? 'device_tokens' : 'client_devices';
  const col = b.provider_id ? 'provider_id' : 'anon_id';
  const val = String(b.provider_id || b.anon_id);
  const q = await fetch(`${URL_}/rest/v1/${table}?${col}=eq.${encodeURIComponent(val)}&select=fcm`, { headers: SH });
  const rows: { fcm: string }[] = await q.json().catch(() => []);
  if (!rows.length) await logFail(`${col}:${val}`, 0, 'no_devices');
  let sent = 0;
  for (const row of rows) {
    const r = await send({ token: row.fcm });
    if (r.ok) { sent++; continue; }
    const txt = await r.text().catch(() => '');
    // نحذف الرمز فقط إذا كان غير مسجَّل فعلًا؛ أي خطأ آخر (حصة، خطأ مؤقت، حمولة) لا يلمس الرمز
    const dead = r.status === 404 || /UNREGISTERED|registration token is not a valid|Requested entity was not found/i.test(txt);
    await logFail(`${col}:${val}`, r.status, (dead ? 'dead_token ' : '') + txt);
    if (dead) await fetch(`${URL_}/rest/v1/${table}?fcm=eq.${encodeURIComponent(row.fcm)}`, { method: 'DELETE', headers: SH });
  }
  return out({ ok: true, sent });
});
