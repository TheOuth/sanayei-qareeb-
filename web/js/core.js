/* قريب (الويب الخفيف): النواة — الاتصال بالخادم، الجلسة، البيانات الثابتة، دوال مساعدة.
   لا مكتبات خارجية. كل شيء تحت window.SQ. */
(function () {
  'use strict';
  var SQ = window.SQ = { ui: {}, screens: {} };

  SQ.cfg = {
    apiUrl: 'https://pwqtvixjkpvyajqmfqpa.supabase.co',
    apiKey: 'sb_publishable_sFHW2864oPilfQvjs3txaA__QjKY0sG',
    siteUrl: 'https://saqapp.net/sahla',
    commissionNote: 5000
  };
  // للاختبار فقط: ?api=http://127.0.0.1:PORT يوجّه الاتصال لخادم تجريبي محلي (يُتجاهل على الموقع الحقيقي)
  try {
    var q = new URLSearchParams(location.search).get('api');
    if (q) sessionStorage.setItem('sq_api', q); else q = sessionStorage.getItem('sq_api');
    if (q && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q)) { SQ.cfg.apiUrl = q; SQ.cfg.noCache = true; }
  } catch (e) { /* ignore */ }

  /* ---------- التخزين المحلي (نفس مفاتيح تطبيق Flutter) ---------- */
  var mem = {};
  /* نفس صيغة shared_preferences في Flutter Web وبوابة سبيل: المفتاح flutter.<اسم> والقيمة JSON
     (النصوص بين علامتي تنصيص؛ store_seen/upd_seen أرقام؛ onboarded_v1 منطقي). هذا ما يجعل الجلسة مشتركة. */
  var P = 'flutter.', NUMK = { store_seen: 1, upd_seen: 1 }, BOOLK = { onboarded_v1: 1 };
  function rd(k) {
    var raw = localStorage.getItem(P + k);
    if (raw !== null) { try { var v = JSON.parse(raw); return v === null ? null : String(v); } catch (e) { return raw; } }
    return localStorage.getItem(k); /* توافق مع نسخ الويب الخفيف السابقة (بلا بادئة) */
  }
  function wr(k, v) {
    var x = String(v), enc = NUMK[k] && /^\d+$/.test(x) ? x : BOOLK[k] ? (x === 'true' || x === '1' ? 'true' : 'false') : JSON.stringify(x);
    localStorage.setItem(P + k, enc); localStorage.removeItem(k);
  }
  var S = SQ.store = {
    get: function (k) { try { var v = rd(k); return v === null ? (mem[k] === undefined ? null : mem[k]) : v; } catch (e) { return mem[k] === undefined ? null : mem[k]; } },
    set: function (k, v) { mem[k] = String(v); try { wr(k, v); } catch (e) { /* ignore */ } },
    del: function (k) { delete mem[k]; try { localStorage.removeItem(P + k); localStorage.removeItem(k); } catch (e) { /* ignore */ } },
    json: function (k) { try { var s = S.get(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
    setJson: function (k, v) { S.set(k, JSON.stringify(v)); },
    cachePut: function (k, v) { S.setJson('c_' + k, { t: Date.now(), v: v }); },
    cacheGet: function (k, maxAgeMin) { var o = S.json('c_' + k); if (!o) return null; if (maxAgeMin && Date.now() - o.t > maxAgeMin * 60000) return null; return o.v; },
    listeners: [],
    onChange: function (f) { S.listeners.push(f); },
    tick: function () { S.listeners.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); }
  };
  Object.defineProperties(S, {
    anon: { get: function () { var a = S.get('anon'); if (!a) { var r = new Uint8Array(24); (window.crypto || window.msCrypto).getRandomValues(r); a = 'a' + Array.prototype.map.call(r, function (x) { return (x % 36).toString(36); }).join(''); S.set('anon', a); } return a; } },
    pid: { get: function () { return S.get('pid'); } },
    token: { get: function () { return S.get('token'); } },
    loggedIn: { get: function () { return !!(S.get('pid') && S.get('token')); } },
    aid: { get: function () { return S.get('aid'); } },
    atoken: { get: function () { return S.get('atoken'); } },
    hasAccount: { get: function () { return !!((S.get('aid') && S.get('atoken')) || S.loggedIn); } },
    aName: { get: function () { return S.get('a_name') || ''; } },
    aPhone: { get: function () { return S.get('a_phone') || ''; } },
    accountNeedsPhone: { get: function () { return !!S.get('aid') && !S.get('a_phone'); } },
    lastPhone: { get: function () { return S.get('last_phone') || ''; } },
    mePhoto: { get: function () { return S.get('me_photo') || ''; } },
    meName: { get: function () { return S.get('me_name') || ''; } },
    loc: { get: function () { return S.json('loc'); } }
  });
  S.unread = 0;
  S.reqInfo = [0, 0, 0]; // [هل لديه طلبات؟، ردود جديدة، معلّقة]
  /* بعد الدخول: المسار يُحفظ في sessionStorage لأن كل رابط يحمّل صفحة جديدة */
  S.setAfter = function (path) { try { sessionStorage.setItem('sq_after', path); } catch (e) { /* ignore */ } };
  S.takeAfter = function () { var p = null; try { p = sessionStorage.getItem('sq_after'); sessionStorage.removeItem('sq_after'); } catch (e) { /* ignore */ } return p; };
  S.setLastPhone = function (v) { S.set('last_phone', v); };
  S.setLoc = function (l) { if (l) S.setJson('loc', l); else S.del('loc'); };
  S.signIn = function (id, t) { S.set('pid', id); S.set('token', t); S.tick(); S.refreshUnread(); };
  S.signInAccount = function (r) {
    S.set('aid', String(r.account_id)); S.set('atoken', String(r.account_token));
    S.set('a_name', r.name || ''); S.set('a_phone', r.phone || '');
    if (r.provider_id != null && r.provider_token != null) S.signIn(String(r.provider_id), String(r.provider_token));
    else { S.del('pid'); S.del('token'); S.tick(); }
  };
  S.signOut = function () {
    ['pid', 'token', 'aid', 'atoken', 'a_name', 'a_phone', 'me_photo', 'me_name'].forEach(S.del);
    S.unread = 0; S.tick();
  };
  S.setMe = function (name, photo) { S.set('me_name', name || ''); S.set('me_photo', photo || ''); S.tick(); };
  S.refreshMe = function () {
    return SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (me) { S.setMe(me.name, me.photo); }).catch(function () { });
  };
  S.refreshUnread = function () {
    if (!S.loggedIn) { S.unread = 0; S.tick(); return Promise.resolve(); }
    return SQ.rpc('provider_notif_count', { p_id: S.pid, p_token: S.token }).then(function (c) { S.unread = typeof c === 'number' ? c : 0; S.tick(); }).catch(function () { });
  };
  S.notMine = function (r) { return Array.isArray(r) && S.loggedIn ? r.filter(function (x) { return String(x.provider_id) !== String(S.pid); }) : r; };
  S.reqActive = [0, 0, null];
  S.setActive = function (r) {
    var cut = Date.now() - 7 * 86400000, act = (r || []).filter(function (x) { return x.status === 'new' && x.ts > cut; });
    S.reqActive = [act.filter(function (x) { return x.accept === 'accepted'; }).length, act.filter(function (x) { return x.accept === 'pending'; }).length];
  };
  S.refreshReqBadge = function () {
    return SQ.rpc('my_requests', { p_anon: S.anon }).then(function (r) {
      r = S.notMine(r);
      var seen = S.json('req_seen') || {}, first = S.get('req_seen') === null, badge = 0, pend = 0, cutoff = Date.now() - 3 * 86400000;
      r.forEach(function (x) {
        var a = String(x.accept || '');
        if (a === 'pending') pend++;
        else if ((a === 'accepted' || a === 'declined') && x.ts > cutoff && seen[String(x.id)] !== a) badge++;
      });
      if (first) { S.markReqsSeen(r); badge = 0; }
      S.setActive(r); S.reqInfo = [r.length ? 1 : 0, badge, pend]; S.tick();
    }).catch(function () { });
  };
  S.markReqsSeen = function (r) {
    var m = {}; r.forEach(function (x) { m[String(x.id)] = String(x.accept || ''); });
    S.setJson('req_seen', m);
    S.setActive(r); S.reqInfo = [r.length ? 1 : 0, 0, r.filter(function (x) { return x.accept === 'pending'; }).length]; S.tick();
  };

  /* ---------- الاتصال بالخادم ---------- */
  function ApiError(code) { this.code = code; this.message = code; }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.toString = function () { return this.code; };
  SQ.ApiError = ApiError;

  /* شريط حالة الاتصال تحت رأس الصفحة: لا يستهلك بيانات (يعتمد على إشارة المتصفح ونجاح/فشل الطلبات) */
  var netOff = false, netT = 0, netProbe = 0;
  function netBar() {
    var b = document.getElementById('netbar'), h = document.getElementById('site');
    if (!b && h) { b = document.createElement('div'); b.id = 'netbar'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); h.appendChild(b); }
    return b;
  }
  function netSet(off) {
    if (off === netOff) return;
    var b = netBar(); netOff = off; clearTimeout(netT);
    if (!b) return;
    if (off) { b.className = 'nb off on'; b.textContent = 'لا يوجد اتصال بالإنترنت'; if (!netProbe) netProbe = setInterval(probe, 6000); }
    else { clearInterval(netProbe); netProbe = 0; b.className = 'nb ok on'; b.textContent = 'عاد الاتصال'; netT = setTimeout(function () { b.className = 'nb'; }, 2200); }
  }
  function probe() {
    if (!netOff) return;
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    fetch(SQ.cfg.apiUrl + '/rest/v1/', { headers: { apikey: SQ.cfg.apiKey }, signal: ctl ? ctl.signal : undefined })
      .then(function () { clearTimeout(t); netSet(false); }).catch(function () { clearTimeout(t); });
  }
  window.addEventListener('offline', function () { netSet(true); });
  window.addEventListener('online', function () { if (netOff) probe(); });
  document.addEventListener('DOMContentLoaded', function () { if (navigator.onLine === false) netSet(true); });
  function post(path, body, ms) {
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return fetch(SQ.cfg.apiUrl + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SQ.cfg.apiKey }, body: JSON.stringify(body || {}), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); netSet(false); return r.text().then(function (txt) { var d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) { /* ignore */ } return { r: r, d: d }; }); })
      .catch(function (e) { clearTimeout(t); if (!(e && e.name === 'AbortError') || navigator.onLine === false) netSet(true); throw new ApiError(e && e.name === 'AbortError' ? 'TimeoutException' : 'Failed host'); });
  }
  /* كاش خفيف لقراءات عامة: يجعل الرجوع والتنقل بين الصفحات فوريًا.
     أحدث من دقيقتين: يُعاد كما هو. حتى 10 دقائق: يُعرض فورًا ويُحدَّث في الخلفية. أي عملية تعديل تمسح الكاش. */
  var RC = {}, RCN = 0, CACHEABLE = { nearby_providers: 1, featured_providers: 1, get_provider: 1, list_services: 1, legal_texts: 1 }, FRESH = 120000, STALE = 600000;
  var WRITES = /^(add_|create_|cancel_|update_|set_|save_|delete_|register_|account_become|provider_respond|provider_confirm|provider_remind|request_|report_|submit_|suggest_|verify_|reset_|notif_|admin_)/;
  function rpcRaw(fn, args) {
    return post('/rest/v1/rpc/' + fn, args, 25000).then(function (x) {
      if (x.r.status >= 300) {
        var m = (x.d && (x.d.message || x.d.hint)) || ('HTTP ' + x.r.status);
        if (String(m).indexOf('duplicate key') >= 0) m = 'duplicate';
        throw new ApiError(String(m));
      }
      return x.d;
    });
  }
  function copy(d) { try { return d === undefined ? d : JSON.parse(JSON.stringify(d)); } catch (e) { return d; } }
  SQ.clearCache = function () { RC = {}; RCN = 0; };
  SQ.rpc = function (fn, args) {
    if (!CACHEABLE[fn] || (SQ.cfg.noCache && !window.__RC)) {
      return rpcRaw(fn, args).then(function (d) { if (WRITES.test(fn)) SQ.clearCache(); return d; });
    }
    var key = fn + JSON.stringify(args || {}), e = RC[key], age = e ? Date.now() - e.t : 1e12;
    function load() {
      return rpcRaw(fn, args).then(function (d) {
        if (RCN > 60) SQ.clearCache();
        if (!RC[key]) RCN++;
        RC[key] = { t: Date.now(), d: copy(d) }; return d;
      });
    }
    if (e && age < FRESH) return Promise.resolve(copy(e.d));
    if (e && age < STALE) { load().catch(function () { /* نُبقي القديم */ }); return Promise.resolve(copy(e.d)); }
    return load();
  };
  SQ.callFn = function (name, body) {
    return post('/functions/v1/' + name, body, 30000).then(function (x) {
      if (x.r.status >= 300) {
        var e = (x.d && x.d.error) || 'failed';
        if (e === 'not_configured' && x.d) throw new ApiError('not_configured:' + (x.d.missing || []).join(',') + '|' + (x.d.seen || []).join(','));
        if (e === 'send_failed' && x.d) throw new ApiError('send_failed:' + (x.d.status || ''));
        throw new ApiError(e);
      }
      return x.d;
    });
  };

  var NF = function (v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  SQ.nf = NF;

  var ERR = {
    forbidden: 'غير مسموح. سجّل الدخول من جديد', invalid_phone: 'رقم الهاتف غير صحيح', weak: 'كلمة السر قصيرة (6 أحرف على الأقل)',
    full_name: 'اكتب اسمك الرباعي كاملًا (أربع كلمات)', phone_taken: 'هذا الرقم مسجّل من قبل. سجّل الدخول بدل إنشاء حساب جديد',
    email_taken: 'هذا البريد مسجّل لحساب آخر. استخدم بريدًا مختلفًا', already_provider: 'حسابك مسجّل كمقدم خدمة من قبل', birth_required: 'تاريخ الميلاد مطلوب',
    invalid_birth: 'تاريخ الميلاد غير صحيح', underage: 'التطبيق لمن هم 18 سنة فأكثر', link_required: 'ضع رابط صفحة المستخدم المُبلَّغ عنه',
    rate_limited: 'محاولات كثيرة في وقت قصير. حاول بعد قليل', upload_failed: 'تعذّر رفع الصورة، حاول مرة أخرى', too_big: 'الصورة كبيرة جدًا',
    wait: 'انتظر دقيقة ثم أعد إرسال الرمز', limit: 'وصلت للحد اليومي لإرسال الرموز، حاول غدًا', not_configured: 'خدمة البريد غير مفعّلة بعد',
    send_failed: 'تعذّر إرسال البريد، تأكد من العنوان وحاول لاحقًا', no_email: 'احفظ بريدك أولًا', unavailable: 'مقدم الخدمة غير متاح الآن',
    too_many_pending: 'لديك 5 طلبات بانتظار الرد. انتظر ردّ أحدهم', provider_busy: 'هذا المزوّد لديه طلبات كثيرة بانتظار الرد الآن، جرّب غيره أو حاول لاحقًا', daily_limit: 'وصلت للحد اليومي للطلبات، حاول غدًا',
    already_today: 'اعتذر هذا مقدم الخدمة عن طلبك اليوم', not_accepted: 'لم يقبل مقدم الخدمة هذا الطلب',
    banned_contact: 'لا يمكن استخدام هذه البيانات لأن حسابًا مرتبطًا بها محظور. تواصل مع الدعم', appeal_pending: 'لديك طعن قيد المراجعة',
    appeal_wait: 'يمكنك تقديم طعن جديد بعد 3 أيام من الرد على طعنك السابق', self_request: 'لا يمكنك طلب خدمتك من نفسك',
    state_closed: 'الخدمة غير متاحة حاليًا في هذه الولاية', too_many_services: 'يمكنك اختيار 3 خدمات كحد أقصى',
    same_name: 'الاسم الجديد مطابق لاسمك الحالي', already_pending: 'لديك طلب قيد المراجعة بالفعل', no_verified_email: 'وثّق بريدك أولًا من تعديل الملف',
    invalid_email: 'البريد الإلكتروني غير صحيح', invalid_username: 'اسم المستخدم: حروف إنجليزية وأرقام (3 إلى 20) ويبدأ بحرف',
    taken: 'اسم المستخدم مستخدم، جرّب غيره', reserved: 'هذا الاسم محجوز للإدارة، اختر اسمًا آخر', already: 'تم هذا الإجراء من قبل',
    duplicate: 'هذه البيانات مسجّلة من قبل', invalid: 'بيانات غير صحيحة', not_found: 'غير موجود', locked: 'تم إيقاف الدخول مؤقتًا. حاول بعد 15 دقيقة',
    wrong_password: 'كلمة السر الحالية غير صحيحة', same_value: 'القيمة الجديدة مطابقة للحالية', no_password: 'لا توجد كلمة سر لهذا الحساب'
  };
  SQ.errMsg = function (e) {
    var c = e && e.code != null ? e.code : String(e && e.message || e);
    if (c.indexOf('not_configured:') === 0) { var p = c.substring(15).split('|'); return 'خدمة البريد غير مفعّلة. لم يُضبط في Supabase: ' + p[0]; }
    if (c.indexOf('send_failed:') === 0) { var st = c.substring(12); return st === '401' ? 'Brevo رفض المفتاح: تأكد من المفتاح وأن تقييد عناوين IP مغلق' : st === '400' ? 'Brevo رفض الإرسال: غالبًا عنوان المرسِل غير موثّق عندهم' : 'تعذّر إرسال البريد (رمز ' + st + ')'; }
    if (ERR[c]) return ERR[c];
    if (c.indexOf('Failed host') >= 0 || c.indexOf('Failed to fetch') >= 0 || c.indexOf('NetworkError') >= 0) return 'لا يوجد اتصال بالإنترنت';
    if (c.indexOf('TimeoutException') >= 0) return 'الاتصال بطيء، حاول مرة أخرى';
    return 'حدث خطأ، حاول مرة أخرى';
  };

  /* ---------- دوال مساعدة ---------- */
  SQ.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  SQ.shortName = function (n) { return String(n || '').trim().split(/\s+/).slice(0, 2).join(' '); };
  SQ.isFullName = function (n) { var p = String(n || '').trim().split(/\s+/); return p.length >= 4 && p.every(function (x) { return x.length >= 2; }); };
  SQ.normalizePhone = function (raw) {
    var d = String(raw || '').replace(/[٠-٩]/g, function (m) { return String(m.charCodeAt(0) - 1632); }).replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.substring(2);
    if (d.indexOf('249') === 0) d = d.substring(3);
    if (d.indexOf('0') === 0) d = d.substring(1);
    return /^[19]\d{8}$/.test(d) ? '+249' + d : '';
  };
  SQ.phoneBody = function (p) { var n = SQ.normalizePhone(p); return n ? n.substring(4) : ''; };
  SQ.localPhone = function (p) { var n = SQ.normalizePhone(p); return n ? '0' + n.substring(4) : p; };
  SQ.t12 = function (v) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(v == null ? '' : v)); if (!m) return String(v == null ? '' : v);
    var h = +m[1], h12 = h % 12 === 0 ? 12 : h % 12; return h12 + ':' + m[2] + ' ' + (h < 12 ? 'ص' : 'م');
  };
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  SQ.joinedLabel = function (j) { var m = /^(\d{4})-(\d{2})-/.exec(String(j || '')); if (!m) return null; var mo = +m[2]; return mo >= 1 && mo <= 12 ? AR_MONTHS[mo - 1] + ' ' + m[1] : null; };
  SQ.haversine = function (a, b, c, d) { var r = 6371, rad = function (x) { return x * Math.PI / 180; }, dl = rad(c - a), dn = rad(d - b); var h = Math.pow(Math.sin(dl / 2), 2) + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.pow(Math.sin(dn / 2), 2); return 2 * r * Math.asin(Math.sqrt(h)); };
  SQ.nearestCity = function (lat, lng) {
    var best = null, bd = 1e9; SQ.meta.states.forEach(function (s) { s.cities.forEach(function (c) { if (/_other$/.test(c.id)) return; var d = SQ.haversine(lat, lng, c.lat, c.lng); if (d < bd) { bd = d; best = c; } }); }); return best;
  };
  SQ.openUrl = function (u) { try { window.open(u, '_blank', 'noopener'); } catch (e) { location.href = u; } };

  /* ---------- البيانات الثابتة: الولايات، الفئات، الخدمات، إعدادات الإدارة ---------- */
  var M = SQ.meta = { states: [], cats: [], services: [], keywords: {}, cfg: {}, legal: {} };
  function setServices(l, fromAsset) {
    var out = [];
    l.forEach(function (s) {
      if (!fromAsset && s.active === false) return;
      var cat = (typeof s.cat === 'string' && s.cat) ? s.cat : 'other';
      if (fromAsset && s.cat && typeof s.cat === 'object') cat = s.cat.id;
      out.push({ id: s.id, name: s.name, icon: s.icon || '', cat: cat, featured: s.featured === true, featOrder: +s.feat_order || 0, tag: String(s.tag || ''), n: s.n == null ? -1 : +s.n });
    });
    if (out.length) M.services = out;
  }
  M.load = function () {
    return Promise.all([fetch('data/geo.json').then(function (r) { return r.json(); }), fetch('data/meta.json').then(function (r) { return r.json(); })]).then(function (a) {
      M.states = a[0];
      M.cats = a[1].categories; M.cats.forEach(function (c) { if (!/^#[0-9A-Fa-f]{6}$/.test(String(c.color || ''))) c.color = '#2E92F5'; }); M.keywords = a[1].keywords || {};
      setServices(a[1].services, true);
      var c = S.cacheGet('services'); if (c) setServices(c);
      var cc = S.cacheGet('cfg'); if (cc) M.cfg = cc;
      var lg = S.cacheGet('legal'); if (lg) M.legal = lg;
    });
  };
  M.refresh = function () {
    var p1 = SQ.rpc('list_services').then(function (r) { S.cachePut('services', r); setServices(r); }).catch(function () { });
    var p2 = SQ.rpc('app_config').then(function (c) { if (c && typeof c === 'object') { M.cfg = c; S.cachePut('cfg', c); } }).catch(function () { });
    var p3 = SQ.rpc('legal_texts').then(function (l) { if (l && typeof l === 'object') { M.legal = l; S.cachePut('legal', l); } }).catch(function () { });
    return Promise.all([p1, p2, p3]);
  };
  M.closedStates = function () { return String(M.cfg.closed_states || '').split(',').map(function (e) { return e.trim(); }).filter(Boolean); };
  M.stateClosed = function (id) { return M.closedStates().indexOf(id) >= 0; };
  M.service = function (id) { for (var i = 0; i < M.services.length; i++) if (M.services[i].id === id) return M.services[i]; return null; };
  M.serviceName = function (id) { var s = M.service(id); return s ? s.name : id; };
  M.cat = function (id) { for (var i = 0; i < M.cats.length; i++) if (M.cats[i].id === id) return M.cats[i]; return M.cats[M.cats.length - 1]; };
  /* الخدمات الظاهرة في التصفح: إن فعّلت الإدارة الإخفاء تُحذف الخدمات التي بلا مقدمي خدمة */
  M.browsable = function () { return M.cfg.hide_empty === true ? M.services.filter(function (s) { return s.n !== 0; }) : M.services; };
  M.featured = function () { return M.browsable().filter(function (s) { return s.featured; }).sort(function (a, b) { return a.featOrder - b.featOrder; }); };
  M.city = function (id) { for (var i = 0; i < M.states.length; i++) for (var j = 0; j < M.states[i].cities.length; j++) if (M.states[i].cities[j].id === id) return M.states[i].cities[j]; return null; };
  M.cityName = function (id) { var c = M.city(id); return c ? c.name : ''; };
  M.stateOf = function (cityId) { for (var i = 0; i < M.states.length; i++) for (var j = 0; j < M.states[i].cities.length; j++) if (M.states[i].cities[j].id === cityId) return M.states[i]; return null; };
  M.norm = function (s) { return String(s || '').replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().trim(); };
  M.search = function (q) { var n = M.norm(q); if (!n) return M.browsable(); return M.browsable().filter(function (s) { return M.norm(s.name).indexOf(n) >= 0 || M.norm(M.keywords[s.id] || '').indexOf(n) >= 0; }); };
  M.tierOf = function (jobs) { return jobs >= 100 ? 'gold' : jobs >= 25 ? 'blue' : jobs >= 5 ? 'green' : ''; };
  M.tierName = function (t) { return { gold: 'ذهبية', blue: 'زرقاء', green: 'خضراء', gray: 'رمادية' }[t] || ''; };
  M.tierOfProvider = function (p) { var t = String(p.tier || ''); return t ? t : M.tierOf(+p.jobs || 0); };

  /* ---------- نبضة الحضور: «نشط الآن» لمقدم الخدمة المسجّل ---------- */
  SQ.presence = function () {
    function ping() { if (S.loggedIn && !document.hidden) SQ.rpc('provider_ping', { p_id: S.pid, p_token: S.token }).catch(function () { }); }
    ping(); setInterval(ping, 120000); document.addEventListener('visibilitychange', ping);
  };
})();
