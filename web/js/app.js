/* قريب (الويب الخفيف): الهيكل — الراوتر، الشريط العلوي، القائمة الجانبية، البدء.
   كل شاشة ملف مستقل يُحمَّل عند أول استخدام ويسجّل نفسه: SQ.screens.<name> = function (el, params, ctx) { ...; return cleanupFn|undefined } */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, esc = SQ.esc;
  var $ = U.$;
  SQ.hooks = {};

  /* ---------- جدول المسارات: [النمط، ملف الشاشة، اسم الشاشة، عنصر القائمة المميّز] ---------- */
  var ROUTES = [
    ['/', 'client', 'home', 'home'],
    ['/service/:svc', 'client', 'list', ''],
    ['/p/:id', 'client', 'provider', ''],
    ['/p/:id/jobs', 'client', 'provJobs', ''],
    ['/p/:id/reviews', 'client', 'provReviews', ''],
    ['/p/:id/reply', 'client', 'provReply', ''],
    ['/p/:id/portfolio', 'client', 'provPortfolio', ''],
    ['/requests', 'client', 'requests', 'requests'],
    ['/location', 'misc', 'location', ''],
    ['/login', 'auth', 'login', 'login'],
    ['/register', 'auth', 'register', 'register'],
    ['/forgot', 'auth', 'forgot', ''],
    ['/delete-account', 'auth', 'deleteAccount', ''],
    ['/banned', 'auth', 'banned', ''],
    ['/dash', 'provider', 'dashboard', 'dash'],
    ['/me', 'provider', 'myProfile', 'me'],
    ['/edit', 'profile_form', 'profileForm', ''],
    ['/commission', 'provider', 'commission', ''],
    ['/notifications', 'provider', 'notifications', ''],
    ['/notification/:id', 'provider', 'notificationDetail', ''],
    ['/messages/:g', 'provider', 'notifGroup', ''],
    ['/name-change', 'provider', 'nameChange', ''],
    ['/verify', 'provider', 'verifyDoc', ''],
    ['/contact-change/:kind', 'provider', 'contactChange', ''],
    ['/about', 'misc', 'about', 'about'],
    ['/update', 'misc', 'updatePage', ''],
    ['/badge/:id', 'misc', 'badgeHow', ''],
    ['/legal/:kind', 'misc', 'legal', ''],
    ['/report', 'misc', 'report', 'report']
  ];
  var compiled = ROUTES.map(function (r) {
    var keys = [], re = new RegExp('^' + r[0].replace(/:([a-z]+)/g, function (_, k) { keys.push(k); return '([^/]+)'; }) + '$');
    return { re: re, keys: keys, file: r[1], name: r[2], nav: r[3] };
  });
  var loaded = {};
  function loadScript(file) {
    if (loaded[file]) return loaded[file];
    loaded[file] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'js/' + file + '.js?v=' + (SQ.ver || '1'); s.async = true;
      s.onload = res; s.onerror = function () { delete loaded[file]; rej(new Error('load ' + file)); };
      document.head.appendChild(s);
    });
    return loaded[file];
  }
  SQ.loadScript = loadScript;

  /* ---------- رأس الصفحة (عنوان + مسار) ---------- */
  var cur = { nav: '', path: '/' }, bellOn = true;
  var phEl = $('#phead'), phT = $('#phTitle'), phA = $('#phActions'), phC = $('#phCrumb');
  SQ.bar = function (o) {
    o = o || {};
    var home = cur.path === '/' || o.hide;
    phEl.hidden = !!home;
    var t = o.title == null ? '' : String(o.title);
    phT.textContent = t; phA.innerHTML = '';
    if (o.actions) { if (typeof o.actions === 'string') phA.innerHTML = o.actions; else phA.appendChild(o.actions); }
    phC.innerHTML = '<a href="' + BASE + '">الرئيسية</a>' + (t ? '<span aria-hidden="true">‹</span><span>' + esc(t.replace(/^[^\u0600-\u06FFA-Za-z0-9]+/, '')) + '</span>' : '');
    document.title = (t ? t.replace(/^[^\u0600-\u06FFA-Za-z0-9]+/, '') + ' | ' : '') + 'ساهلة';
    try { /* canonical يتبع الصفحة الحالية (خدمة معيّنة تأخذ رابطها الخاص) */
      var cl = document.querySelector('link[rel=canonical]');
      if (cl) { var cu = location.origin + location.pathname; if (/\/service\/$/.test(cu)) { var cm = location.search.match(/[?&]id=([^&]+)/); if (cm) cu += '?id=' + cm[1]; } cl.setAttribute('href', cu); }
    } catch (e) { /* ignore */ }
    bellOn = o.bell !== false;
    $('#barBell').style.display = !bellOn || !S.loggedIn ? 'none' : '';
    renderBell();
  };
  function renderBell() {
    var n = S.unread, b = $('#barBell');
    b.innerHTML = U.icon('bell', 24) + (n > 0 ? '<span class="badge">' + (n > 99 ? '99+' : n) + '</span>' : '');
  }
  function renderNav() {
    var ri = S.reqInfo, h = '';
    function a(href, label, key, extra) { return '<a href="' + BASE + href + '" class="' + (cur.nav === key ? 'on' : '') + '">' + label + (extra || '') + '</a>'; }
    h += a('', 'الرئيسية', 'home') + a('requests', 'طلباتي', 'requests', ri[1] > 0 ? '<i class="nb">' + ri[1] + '</i>' : '') + a('about', 'عن ساهلة', 'about') + a('report', 'الإبلاغ', 'report');
    if (S.loggedIn) h += '<span class="nav-sp"></span>' + a('dash', 'لوحة الخدمات', 'dash') + a('me', 'ملفي', 'me');
    else if (S.hasAccount) h += '<span class="nav-sp"></span>' + a('register', 'التسجيل كمقدم خدمة', 'register');
    else h += '<span class="nav-sp"></span>' + a('login', 'دخول', 'login') + '<a class="nav-cta" href="' + BASE + 'register">إنشاء حساب</a>';
    $('#nav').innerHTML = h;
  }
  function renderFoot() {
    function soc(k) { var v = String((SQ.meta && SQ.meta.cfg && SQ.meta.cfg['soc_' + k]) || '').replace(/^@/, ''); return /^[A-Za-z0-9._]{1,40}$/.test(v) ? v : 'SanayeiSD'; }
    $('#foot').innerHTML = '<div class="wrap ft"><a class="brand" href="' + BASE + '"><img src="img/icon-192.png?v=2" width="30" height="30" alt=""><b>ساهلة</b></a><p>خدمتك أسهل وأقرب. اطلب الخدمة من أقرب مقدم خدمة ليك في كل ولايات السودان.</p>' +
      '<nav class="ft-n"><a href="' + BASE + 'about">عن ساهلة</a><a href="' + BASE + 'report">الإبلاغ</a><a href="' + BASE + 'legal/terms">قوانين الاستخدام</a><a href="' + BASE + 'legal/privacy">الخصوصية</a><a href="' + BASE + 'update">تحميل التطبيق</a></nav>' +
      '<div class="ft-s"><a href="https://www.facebook.com/' + soc('fb') + '" target="_blank" rel="noopener" aria-label="فيسبوك">f</a><a href="https://www.instagram.com/' + soc('ig') + '" target="_blank" rel="noopener" aria-label="إنستغرام">ig</a><a href="https://www.tiktok.com/@' + soc('tt') + '" target="_blank" rel="noopener" aria-label="تيك توك">tt</a><a href="https://x.com/' + soc('x') + '" target="_blank" rel="noopener" aria-label="X">X</a></div></div>' +
      '<div class="wrap ft-c">© ' + new Date().getFullYear() + ' ساهلة — أحد خدمات منصة <a href="/">سبيل</a></div>';
  }

  /* ---------- التنقل: صفحات حقيقية، كل رابط يحمّل صفحة جديدة ---------- */
  var BASE = (/^(.*?\/sahla\/)/i.exec(location.pathname) || [null, location.pathname.replace(/[^/]*$/, '')])[1];
  var RESERVED = {}; 'service p requests location login register forgot delete-account banned dash me edit commission notifications notification messages name-change verify contact-change about update badge legal report admin classic index img js css'.split(' ').forEach(function (k) { RESERVED[k] = 1; });
  var UNAME = /^[A-Za-z][A-Za-z0-9_]{2,19}$/;
  var SUBS = { jobs: 'jobs', reviews: 'reviews', reply: 'reply', portfolio: 'portfolio' };
  var UM = {};
  function relPath() { var r = location.pathname.slice(BASE.length).replace(/^\/+|\/+$/g, ''); return r === 'index.html' ? '' : r; }
  function isUser(seg) { return UNAME.test(seg) && !RESERVED[seg.toLowerCase()]; }
  /* روابط قديمة: #/path تتحول لرابط حقيقي */
  (function legacy() {
    try {
      var h = location.hash;
      if (h && h.length > 2 && h.charAt(1) === '/') location.replace(BASE + h.slice(2) + (h.indexOf('?') < 0 ? location.search : ''));
      else if (h) history.replaceState(null, '', location.pathname + location.search);
    } catch (e) { /* ignore */ }
  })();
  /* روابط ملفات الصنايعية والخدمات تعمل كاستعلام على صفحة حقيقية (p/?id= و service/?id=) فلا تحتاج إعادة كتابة في الخادم */
  SQ.url = function (path) {
    var m = /^\/p\/([^?/]+)(?:\/([a-z]+))?(?:\?(.*))?$/.exec(path);
    if (m) { var qs = new URLSearchParams(m[3] || ''); var o = new URLSearchParams(); o.set('id', decodeURIComponent(m[1])); if (m[2]) o.set('sub', m[2]); qs.forEach(function (v, k) { o.set(k, v); }); return BASE + 'p/?' + o.toString(); }
    m = /^\/service\/([^?/]+)(?:\?(.*))?$/.exec(path);
    if (m) { var o2 = new URLSearchParams(m[2] || ''); o2.set('id', decodeURIComponent(m[1])); return BASE + 'service/?' + o2.toString(); }
    return BASE + path.replace(/^\//, '');
  };
  /* استجابة فورية للتنقل: شريط تقدم أعلى الصفحة وتعتيم خفيف، وتجاهل أي ضغطة إضافية أثناء الانتقال */
  var navigating = false;
  SQ.go = function (path) {
    if (navigating) return; navigating = true;
    try { var b = document.createElement('div'); b.id = 'navbar'; document.body.appendChild(b); document.getElementById('view').classList.add('navwait'); } catch (e) { /* ignore */ }
    setTimeout(function () { navigating = false; }, 4000);
    location.assign(SQ.url(path));
  };
  window.addEventListener('pageshow', function () { navigating = false; var b = document.getElementById('navbar'); if (b) b.remove(); var v = document.getElementById('view'); if (v) v.classList.remove('navwait'); });
  /* منع الضغط المزدوج على أزرار الإجراءات */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.btn, button[type=submit]'); if (!b) return;
    if (b._busy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    b._busy = true; b.classList.add('busy'); setTimeout(function () { b._busy = false; b.classList.remove('busy'); }, 900);
  }, true);
  SQ.replace = function (path) { location.replace(SQ.url(path)); };
  SQ.back = function () {
    var ref = document.referrer, same = false; try { same = !!ref && new URL(ref).origin === location.origin; } catch (e) { /* ignore */ }
    if (same && history.length > 1) history.back(); else location.assign(BASE);
  };
  SQ.refresh = function () { location.reload(); };
  SQ.cur = function () { return cur; };
  var seq = 0, cleanup = null;
  SQ.profileLink = function (u) { return SQ.cfg.siteUrl + '/?u=' + u; };
  SQ.showUsername = function (username, id) {
    if (!username || !isUser(username)) return;
    UM[username.toLowerCase()] = { id: String(id) };
    /* لا نغيّر الرابط الظاهر: الروابط الجميلة لا تعمل بعد التحديث على كل الاستضافات */
  };
  function parse() {
    var rel = relPath(), q = {}, parts = rel.split('/'), h;
    new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; });
    var uid0 = rel === '' && q.u && isUser(q.u) ? UM[q.u.toLowerCase()] : null;
    var uid = uid0 || (parts[0] && parts.length <= 2 && isUser(parts[0]) && (parts.length === 1 || SUBS[parts[1]]) ? UM[parts[0].toLowerCase()] : null);
    h = uid ? '/p/' + uid.id + (!uid0 && parts[1] ? '/' + parts[1] : '') : '/' + rel;
    if (rel === 'p' && q.id) h = '/p/' + encodeURIComponent(q.id) + (q.sub && SUBS[q.sub] ? '/' + q.sub : '');
    else if (rel === 'service' && q.id) h = '/service/' + encodeURIComponent(q.id);
    return { path: h, q: q };
  }
  function route() {
    var p = parse(), id = ++seq, m = null, r = null;
    for (var i = 0; i < compiled.length; i++) { m = compiled[i].re.exec(p.path); if (m) { r = compiled[i]; break; } }
    if (!r) { location.replace(BASE); return; }
    var params = {}; r.keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); }); for (var k in p.q) params[k] = p.q[k];
    cur = { nav: r.nav, path: p.path, name: r.name };
    if (r.name === 'provider' && p.q.u) SQ.showUsername(p.q.u, params.id);
    closeDrawer(); renderNav();
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    var view = $('#view'); view.className = 'wrap'; view.innerHTML = U.spinner();
    SQ.bar({ title: '' });
    loadScript(r.file).then(function () {
      if (id !== seq) return;
      var fn = SQ.screens[r.name]; if (!fn) throw new Error('missing screen ' + r.name);
      var sec = document.createElement('section'); sec.className = 'screen'; view.innerHTML = ''; view.appendChild(sec);
      var out = fn(sec, params, { go: SQ.go, replace: SQ.replace, back: SQ.back, bar: SQ.bar, flush: function (on) { view.classList.toggle('flush', !!on); view.classList.toggle('wide', !!on); }, wide: function (on) { view.classList.toggle('wide', !!on); } });
      if (typeof out === 'function') cleanup = out;
      linkify(sec);
      loadScript('guide').then(function () { if (id === seq) SQ.guideRoute(r.name); }).catch(function () { });
    }).catch(function (e) {
      if (id !== seq) return;
      $('#view').innerHTML = U.errorRetry(e);
    });
  }
  /* العناصر ذات data-go تعمل كروابط: ضغط عادي يفتح الصفحة، وCtrl أو العجلة تفتحها في تبويب جديد */
  function linkify(root) { U.$$('[data-go]', root).forEach(function (e) { if (!e.getAttribute('role')) e.setAttribute('role', 'link'); if (!e.hasAttribute('tabindex') && e.tagName !== 'BUTTON' && e.tagName !== 'A') e.setAttribute('tabindex', '0'); if (e.tagName === 'A') e.setAttribute('href', SQ.url(e.getAttribute('data-go'))); }); }
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) linkify(n); }); }); }).observe(document.getElementById('view'), { childList: true, subtree: true });
  U.on(document, 'click', '[data-retry]', function () { location.reload(); });
  U.on(document, 'click', '[data-go]', function (e, el) {
    var path = el.getAttribute('data-go');
    if (e.ctrlKey || e.metaKey || e.shiftKey) { window.open(SQ.url(path), '_blank'); e.preventDefault(); return; }
    e.preventDefault(); el.classList.add('tapped'); SQ.go(path);
  });
  U.on(document, 'auxclick', '[data-go]', function (e, el) { if (e.button === 1) { e.preventDefault(); window.open(SQ.url(el.getAttribute('data-go')), '_blank'); } });
  U.on(document, 'keydown', '[data-go]', function (e, el) { if ((e.key === 'Enter' || e.key === ' ') && el.tagName !== 'BUTTON' && el.tagName !== 'A') { e.preventDefault(); SQ.go(el.getAttribute('data-go')); } });
  U.on(document, 'click', '[data-btip]', function (e, el) { e.stopPropagation(); var id = el.getAttribute('data-btip'); var own = !!(S.pid != null && String(S.pid) === String(id)); if (U.badgeTip) U.badgeTip(id, own, el); });

  /* ---------- القائمة الجانبية ---------- */
  var dr = $('#drawer'), dov = $('#dr-ov');
  function openDrawer() { loadMe(); renderDrawer(); dr.classList.add('open'); dov.classList.add('open'); document.body.classList.add('noscroll'); }
  function closeDrawer() { dr.classList.remove('open'); dov.classList.remove('open'); if (!U.$('.ov')) document.body.classList.remove('noscroll'); }
  SQ.openDrawer = openDrawer; SQ.closeDrawer = closeDrawer;
  function ditem(key, icon, title, o) {
    o = o || {}; var on = key === cur.nav;
    return '<button type="button" class="dr-i' + (on ? ' on' : '') + '" data-dk="' + key + '"><span class="dr-ic">' + U.icon(icon, 20, on ? '#fff' : '#2B8CF0') + '</span><span class="grow"><b>' + esc(title) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span>' + (o.badge ? '<span class="bd">' + o.badge + '</span>' : '') + '</button>';
  }
  function soc(k) { var v = String((SQ.meta && SQ.meta.cfg && SQ.meta.cfg['soc_' + k]) || '').replace(/^@/, ''); return /^[A-Za-z0-9._]{1,40}$/.test(v) ? v : 'SanayeiSD'; }
  function socials() {
    var G = 'width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"';
    return '<div class="socials-w"><div class="soc-t">تابعنا على مواقع التواصل</div><div class="socials">' +
      '<a class="soc-a" href="https://www.facebook.com/' + soc('fb') + '" target="_blank" rel="noopener"><i class="soc" style="background:#1877F2;font-size:28px;font-weight:900">f</i><span>فيسبوك</span></a>' +
      '<a class="soc-a" href="https://www.instagram.com/' + soc('ig') + '" target="_blank" rel="noopener"><i class="soc" style="background:linear-gradient(45deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)"><svg ' + G + '><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.4"/><circle cx="17.6" cy="6.4" r="1.1" fill="#fff" stroke="none"/></svg></i><span>إنستغرام</span></a>' +
      '<a class="soc-a" href="https://www.tiktok.com/@' + soc('tt') + '" target="_blank" rel="noopener"><i class="soc" style="background:#111"><svg ' + G + '><path d="M9 18V5l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="15" r="3"/></svg></i><span>تيك توك</span></a>' +
      '<a class="soc-a" href="https://x.com/' + soc('x') + '" target="_blank" rel="noopener"><i class="soc" style="background:#111"><svg ' + G + '><path d="M3 2.6l18 18.8" stroke-width="3"/><path d="M21 2.6L3 21.4" stroke-width="2"/></svg></i><span>X</span></a>' +
      '</div><div class="soc-u">ساهلة</div></div>';
  }
  function doneCounter() {
    var c = SQ.meta.cfg, n = +c.done_count || 0;
    if (c.show_done_count !== true || n <= 0) return '';
    return '<div class="donec">' + U.icon('verified', 20, '#1FA463') + '<span>' + n + ' خدمة نُفّذت عبر ساهلة</span></div>';
  }
  function playItem() { var u = SQ.meta.cfg.show_play === true ? String(SQ.meta.cfg.play_url || '') : ''; return /^https:\/\/play\.google\.com\//.test(u) ? ditem('dl', 'download', 'حمّل التطبيق') : ''; }
  var meCache = null, meAt = 0;
  function provCard() {
    var m = meCache || {}, nm = m.name || S.meName || S.aName || '', sv = Array.isArray(m.services) && SQ.meta && SQ.meta.serviceName ? m.services.slice(0, 2).map(function (x) { return SQ.meta.serviceName(String(x)); }).join('، ') : '';
    var photo = m.photo || S.mePhoto || '', n = +m.views || 0, ready = !!meCache;
    return '<button type="button" class="dr-pc" data-dk="me"><span class="dr-pav" style="padding:0">' + (photo ? U.avatar(photo, nm, 50) : esc(nm ? nm.charAt(0) : '👤')) + '</span><div class="grow"><b>' + esc(SQ.shortName ? SQ.shortName(nm) : nm) + (ready ? U.tierBadge(m, 16) : '') + '</b><small>' + esc(sv || 'مقدم خدمة') + '</small>' +
      (ready ? '<div class="dr-chips"><i>' + (n > 0 ? n + ' مشاهدة · 30 يوم' : 'لا مشاهدات بعد') + '</i><i class="' + (m.available === true ? 'on' : 'off') + '">' + (m.available === true ? 'متاح الآن' : 'غير متاح الآن') + '</i></div>' : '') + '</div></button>';
  }
  function loadMe() {
    if (!S.loggedIn) return;
    if (meCache && Date.now() - meAt < 60000) return;
    SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (m) { if (m && typeof m === 'object') { meCache = m; meAt = Date.now(); if (dr.classList.contains('open')) renderDrawer(); } }).catch(function () { });
  }
  function renderDrawer() {
    var name = S.aName || S.meName || '';
    var head = '<div class="dr-head"><div class="dr-top"><span class="dr-logo"><img src="img/icon-192.png?v=2" width="40" height="40" alt=""></span><b class="grow">ساهلة</b><button type="button" class="bt" data-dk="close" aria-label="إغلاق">' + U.icon('x', 22, '#fff') + '</button></div><div class="dr-tag">خدمتك أسهل وأقرب</div>' +
      (S.loggedIn ? provCard() : S.hasAccount ? '<div class="dr-acc"><span class="dr-av">' + esc(name ? name.charAt(0) : '👤') + '</span><div class="grow"><b>' + esc(name || 'حسابي') + '</b><small>' + (S.loggedIn ? 'مقدم خدمة' : 'زبون') + '</small></div></div>' : '<div class="dr-sub">اطلب الخدمة من أقرب مقدم خدمة ليك</div>') + '</div>';
    var ri = S.reqInfo, body = '<div class="dr-cap">التصفح</div>' + ditem('home', 'home', 'الرئيسية') + ditem('requests', 'clock', 'طلباتي', { badge: ri[1] > 0 ? ri[1] : 0 });
    if (!S.hasAccount) body += '<div class="dr-cap">حسابي</div>' + ditem('login', 'login', 'تسجيل الدخول');
    body += '<div class="dr-cap">أنا مقدم خدمة</div>' + (S.loggedIn ? ditem('dash', 'briefcase', 'لوحة الخدمات') + ditem('me', 'user', 'ملفي') : ditem('register', 'userPlus', S.aid ? 'التسجيل كمقدم خدمة' : 'إنشاء حساب', { sub: 'اعرض خدمتك حسب المهارات العندك' }));
    body += '<div class="dr-cap">المساعدة</div>' + ditem('about', 'info', 'عن التطبيق والدعم') + ditem('report', 'flag', 'الإبلاغ عن مشكلة') + ditem('update', 'download', 'تحميل التطبيق') + socials() + doneCounter();
    var th = lsGet('sq_theme') === 'dark' ? 'dark' : 'light', gOn = lsGet('sq_guide') !== 'off';
    body += '<div class="dr-cap">الإعدادات</div><div class="dr-set"><div class="dr-seg">' + [['light', 'عادي'], ['dark', 'ليلي']].map(function (x) { return '<button type="button" data-th="' + x[0] + '" class="' + (th === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><button type="button" class="dr-sw' + (gOn ? ' on' : '') + '" data-rb="1" role="switch" aria-checked="' + gOn + '"><span>🤖 الروبوت المساعد العائم</span><i class="tg"></i></button></div>';
    var foot = S.hasAccount ? '<div class="dr-foot"><button type="button" class="dr-i out" data-dk="logout">' + U.icon('logout', 20, '#D64545') + '<b>تسجيل الخروج</b></button></div>' : '';
    dr.innerHTML = head + '<div id="dr-body">' + body + '</div>' + foot;
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function applyTheme() { var d = lsGet('sq_theme') === 'dark', h = document.documentElement; if (d) h.setAttribute('data-theme', 'dark'); else h.removeAttribute('data-theme'); var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', d ? '#0F1B2A' : '#2B8CF0'); }
  U.on(dr, 'click', '[data-th]', function (e, el) { lsSet('sq_theme', el.getAttribute('data-th')); applyTheme(); renderDrawer(); });
  U.on(dr, 'click', '[data-rb]', function () { var off = lsGet('sq_guide') !== 'off'; lsSet('sq_guide', off ? 'off' : 'on'); document.documentElement.classList.toggle('noguide', off); renderDrawer(); });
  var DK = { home: '/', requests: '/requests', location: '/location', login: '/login', dash: '/dash', me: '/me', register: '/register', about: '/about', report: '/report', update: '/update' };
  U.on(dr, 'click', '[data-dk]', function (e, el) {
    var k = el.getAttribute('data-dk');
    if (k === 'close') return closeDrawer();
    if (k === 'logout') {
      closeDrawer();
      U.dialog({ title: 'تسجيل الخروج', body: '<p class="dlg-p">' + esc(S.loggedIn ? 'إذا سجّلت الخروج فلن تصلك إشعارات الطلبات، ولن تعرف أن عميلًا طلب خدمتك، وسيضيع عليك العمل ويتأخر ردّك (وتنخفض نسبة سرعة الرد).\n\nالأفضل لك البقاء مسجّلًا. هل تريد الخروج فعلًا؟' : 'هل تريد تسجيل الخروج من حسابك؟') + '</p>', actions: [
        { label: 'البقاء مسجّلًا', primary: true },
        { label: 'خروج', danger: true, cb: function () { S.signOut(); U.authFx(false); SQ.replace('/'); } }] });
      return;
    }
    if (k === 'dl') { closeDrawer(); loadScript('misc').then(function () { if (SQ.hooks.storeDialog) SQ.hooks.storeDialog(); }); return; }
    closeDrawer();
    if (DK[k] === cur.path) { route(); return; }
    SQ.go(DK[k]);
  });
  dov.addEventListener('click', closeDrawer);
  $('#barMenu').addEventListener('click', openDrawer);
  $('#barBell').addEventListener('click', function () { SQ.go('/notifications'); });
  function highlight() { /* القائمة تُرسم عند الفتح */ }
  S.onChange(function () { renderBell(); renderNav(); $('#barBell').style.display = S.loggedIn && bellOn ? '' : 'none'; });

  /* ---------- البدء ---------- */
  function deepLink() {
    // saqapp.net/sahla/اسم_المستخدم[/jobs|/reviews|/reply]  (أو ?u=اسم قديم)
    var parts = relPath().split('/'), name = new URLSearchParams(location.search).get('u');
    if (!name && parts[0] && parts.length <= 2 && (parts.length === 1 || SUBS[parts[1]]) && isUser(parts[0])) name = parts[0];
    if (!name || !isUser(name)) return Promise.resolve(false);
    return SQ.rpc('provider_id_by_username', { p: name.toLowerCase() }).then(function (id) {
      if (id) { SQ.showUsername(name, id); return true; }
      SQ.hooks.missingUser = name; return false;
    }).catch(function () { return false; });
  }
  function start() {
    SQ.meta.load().catch(function () { /* الاحتياطي: لا شيء */ }).then(function () {
      return deepLink();
    }).then(function () {
      renderFoot(); route(); U.takeFx();
      SQ.meta.refresh().then(function () { renderFoot(); if (cur.path === '/') route(); });
      SQ.presence(); S.refreshUnread(); S.refreshReqBadge();
      setTimeout(function () { // إحصاء نشاط مجهول للإدارة: مرة في اليوم
        try {
          var dd = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10), l = S.loc;
          if (S.get('pingday') === dd) return;
          SQ.rpc('ping_active', { p_anon: S.anon, p_city: (l && l.city_id) || '', p_src: 'web', p_pid: S.pid || null, p_ptoken: S.pid ? S.token : null }).then(function () { S.set('pingday', dd); }).catch(function () { });
        } catch (e) { }
      }, 3000);
      setTimeout(function () { loadScript('misc').then(function () { if (SQ.hooks.start) SQ.hooks.start(); }).catch(function () { }); }, 1600);
    });
  }
  SQ.start = start;
})();
