// رفع صورة الصنايعي إلى Storage (bucket avatars). المصادقة: id + token. الجسم: {id, token, image: base64 JPEG}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const URL_ = Deno.env.get('SUPABASE_URL')!;
  const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const H = { apikey: SRV, Authorization: `Bearer ${SRV}` };
  let b: { id?: string; token?: string; image?: string } = {};
  try { b = await req.json(); } catch (_) { return out({ error: 'invalid' }, 400); }
  if (!b.id || !b.token || !b.image) return out({ error: 'invalid' }, 400);
  if (!/^[0-9a-f-]{36}$/i.test(b.id)) return out({ error: 'invalid' }, 400);
  const q = await fetch(`${URL_}/rest/v1/providers?id=eq.${b.id}&token=eq.${encodeURIComponent(b.token)}&select=id`, { headers: H });
  const rows = await q.json().catch(() => []);
  if (!Array.isArray(rows) || rows.length !== 1) return out({ error: 'forbidden' }, 403);
  let bytes: Uint8Array;
  try {
    const raw = atob(b.image.replace(/^data:image\/jpeg;base64,/, ''));
    bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  } catch (_) { return out({ error: 'invalid' }, 400); }
  if (bytes.length < 200 || bytes.length > 200 * 1024) return out({ error: 'too_big' }, 400);
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return out({ error: 'invalid' }, 400);
  const up = await fetch(`${URL_}/storage/v1/object/avatars/${b.id}.jpg`, {
    method: 'POST',
    headers: { ...H, 'Content-Type': 'image/jpeg', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
    body: bytes,
  });
  if (!up.ok) { console.log('upload_failed', up.status, (await up.text()).slice(0, 200)); return out({ error: 'upload_failed' }, 502); }
  const url = `${URL_}/storage/v1/object/public/avatars/${b.id}.jpg?v=${Date.now()}`;
  return out({ ok: true, url });
});
