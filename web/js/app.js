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
    ['/requests', 'client', 'requests', 'requests'],
    ['/location', 'misc', 'location', ''],
    ['/login', 'auth', 'login', 'login'],
    ['/register', 'auth', 'register', 'register'],
    ['/forgot', 'auth', 'forgot', ''],
    ['/delete-account', 'auth', 'deleteAccount', ''],
    ['/banned', 'auth', 'banned', ''],
    ['/welcome', 'auth', 'welcome', ''],
    ['/dash', 'provider', 'dashboard', 'dash'],
    ['/me', 'provider', 'myProfile', 'me'],
    ['/edit', 'profile_form', 'profileForm', ''],
    ['/commission', 'provider', 'commission', ''],
    ['/notifications', 'provider', 'notifications', ''],
    ['/notification/:id', 'provider', 'notificationDetail', ''],
    ['/name-change', 'provider', 'nameChange', ''],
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

  /* ---------- الشريط العلوي ---------- */
  var barEl = $('#bar'), titleEl = $('#barTitle'), actEl = $('#barActions'), backEl = $('#barBack');
  var cur = { nav: '', path: '/' }, bellOn = true;
  SQ.bar = function (o) {
    o = o || {};
    barEl.classList.toggle('hide', !!o.hide);
    titleEl.textContent = o.title == null ? 'قريب' : o.title;
    backEl.style.visibility = (o.back === false || (o.back == null && cur.path === '/')) ? 'hidden' : 'visible';
    actEl.innerHTML = '';
    if (o.actions) { if (typeof o.actions === 'string') actEl.innerHTML = o.actions; else actEl.appendChild(o.actions); }
    bellOn = o.bell !== false;
    $('#barBell').style.display = !bellOn || !S.loggedIn ? 'none' : '';
    $('#barMenu').style.display = o.menu === false ? 'none' : '';
    renderBell();
  };
  function renderBell() {
    var n = S.unread, b = $('#barBell');
    b.innerHTML = U.icon(n > 0 ? 'bell' : 'bell', 24) + (n > 0 ? '<span class="badge">' + (n > 99 ? '99+' : n) + '</span>' : '');
  }

  /* ---------- التنقل ---------- */
  var stack = [];
  SQ.go = function (path) {
    var m = /^\/p\/([^?]+)\?(.*)$/.exec(path), uq = null;
    if (m) { var qs = new URLSearchParams(m[2]); var u = qs.get('u'); if (u && /^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(u)) { qs.delete('u'); uq = { u: u, id: decodeURIComponent(m[1]), q: qs.toString() }; } }
    if (uq) { /* رابط الصنايعي باسم المستخدم مباشرة بلا المرور بـ #/p/المعرّف */
      UM[uq.u.toLowerCase()] = { id: uq.id, q: uq.q };
      try { history.pushState(null, '', userUrl(uq.u)); } catch (e) { /* ignore */ }
      route(); return;
    }
    if (location.hash === '#' + path) route(); else location.hash = '#' + path;
  };
  SQ.replace = function (path) { history.replaceState(null, '', '#' + path); route(); };
  SQ.back = function () { if (stack.length > 1) history.back(); else SQ.replace('/'); };
  SQ.refresh = function () { route(); };
  SQ.cur = function () { return cur; };
  var seq = 0, cleanup = null;
  /* رابط ملف الصنايعي يظهر في شريط العنوان باسم المستخدم: /garib/اسم (بدل #/p/المعرّف) */
  var UM = {};
  function baseDir() { return location.pathname.replace(/[^/]*$/, ''); }
  /* الرابط النظيف /garib/اسم يحتاج دعم الخادم عند التحديث؛ نختبره مرة ونحفظ النتيجة، وإن لم يُدعم نستخدم ?u=اسم الذي يعمل دائمًا */
  var cleanOK = (function () { try { var c = JSON.parse(localStorage.getItem('sq_clean') || 'null'); return c && Date.now() - c.t < 864e5 ? c.v : null; } catch (e) { return null; } })();
  function probeClean() {
    if (cleanOK !== null || !window.fetch) return;
    fetch(baseDir() + 'qprobe' + Date.now().toString(36), { cache: 'no-store' }).then(function (r) { return r.status === 200; }).catch(function () { return false; }).then(function (v) {
      cleanOK = v; try { localStorage.setItem('sq_clean', JSON.stringify({ v: v, t: Date.now() })); } catch (e) { /* ignore */ }
    });
  }
  probeClean();
  SQ.profileLink = function (u) { return cleanOK ? SQ.cfg.siteUrl + '/' + u : SQ.cfg.siteUrl + '/?u=' + encodeURIComponent(u); };
  function userUrl(u) {
    if (cleanOK) return baseDir() + u + cleanSearch();
    var q = new URLSearchParams(location.search); q.set('u', u); return baseDir() + '?' + q.toString();
  }
  function cleanSearch() { var q = new URLSearchParams(location.search); q.delete('u'); var t = q.toString(); return t ? '?' + t : ''; }
  SQ.showUsername = function (username, id, q) {
    if (!username || !/^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(username)) return;
    UM[username.toLowerCase()] = { id: String(id), q: q || '' };
    try { history.replaceState(null, '', userUrl(username)); } catch (e) { /* ignore */ }
  };
  function userPathId() {
    if (location.hash) return null;
    var last = (location.pathname.split('/').filter(Boolean).pop() || '').toLowerCase(), u = (new URLSearchParams(location.search).get('u') || '').toLowerCase();
    return UM[last] || (u && UM[u]) || null;
  }
  function parse() {
    var uid = userPathId();
    var h = uid ? '/p/' + uid.id + (uid.q ? '?' + uid.q : '') : (location.hash.replace(/^#/, '') || '/'); var q = {}, i = h.indexOf('?');
    if (i >= 0) { h.substring(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.substring(0, i); }
    return { path: h, q: q };
  }
  var scrollMem = {};
  try { history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ }
  function route() {
    var p = parse(), id = ++seq, m = null, r = null;
    for (var i = 0; i < compiled.length; i++) { m = compiled[i].re.exec(p.path); if (m) { r = compiled[i]; break; } }
    if (!r) { SQ.replace('/'); return; }
    // مكدس بسيط لمعرفة هل الرجوع ممكن
    var prevPath = cur && cur.path, isBack = stack.length > 1 && stack[stack.length - 2] === p.path;
    if (prevPath) scrollMem[prevPath] = window.pageYOffset || 0;
    if (isBack) stack.pop(); else if (stack[stack.length - 1] !== p.path) stack.push(p.path);
    var params = {}; r.keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); }); for (var k in p.q) params[k] = p.q[k];
    cur = { nav: r.nav, path: p.path, name: r.name };
    if (r.name === 'provider' && p.q.u && location.hash) {
      var uq = Object.keys(p.q).filter(function (k) { return k !== 'u'; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(p.q[k]); }).join('&');
      SQ.showUsername(p.q.u, params.id, uq);
    }
    if (location.hash && UM[(location.pathname.split('/').pop() || '').toLowerCase()]) { try { history.replaceState(null, '', baseDir() + location.search + location.hash); } catch (e) { /* ignore */ } }
    closeDrawer();
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    var view = $('#view'); view.className = ''; view.innerHTML = U.spinner();
    SQ.bar({ title: 'قريب' });
    var restoreY = isBack && scrollMem[p.path] ? scrollMem[p.path] : 0;
    if (!restoreY) window.scrollTo(0, 0);
    loadScript(r.file).then(function () {
      if (id !== seq) return;
      var fn = SQ.screens[r.name]; if (!fn) throw new Error('missing screen ' + r.name);
      var sec = document.createElement('section'); sec.className = 'screen'; view.innerHTML = ''; view.appendChild(sec);
      var out = fn(sec, params, { go: SQ.go, replace: SQ.replace, back: SQ.back, bar: SQ.bar, flush: function (on) { view.classList.toggle('flush', !!on); } });
      if (typeof out === 'function') cleanup = out;
      highlight();
      loadScript('guide').then(function () { if (id === seq) SQ.guideRoute(r.name); }).catch(function () { });
      if (restoreY) { var tries = 0; (function put() { window.scrollTo(0, restoreY); if (++tries < 7 && Math.abs((window.pageYOffset || 0) - restoreY) > 2) setTimeout(put, 140); })(); }
    }).catch(function (e) {
      if (id !== seq) return;
      $('#view').innerHTML = U.errorRetry(e);
    });
  }
  U.on(document, 'click', '[data-retry]', function () { route(); });
  U.on(document, 'click', '[data-go]', function (e, el) { e.preventDefault(); SQ.go(el.getAttribute('data-go')); });
  U.on(document, 'click', '[data-trust]', function (e, el) { var p = U._p[el.getAttribute('data-trust')]; if (!p) return; e.stopPropagation(); loadScript('client').then(function () { if (U.trustSheet) U.trustSheet(p); }); });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', function () { setTimeout(function () { if (parse().path !== cur.path) route(); }, 60); });

  /* ---------- القائمة الجانبية ---------- */
  var dr = $('#drawer'), dov = $('#dr-ov');
  function openDrawer() { renderDrawer(); dr.classList.add('open'); dov.classList.add('open'); document.body.classList.add('noscroll'); }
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
      '</div><div class="soc-u">قريب</div></div>';
  }
  function doneCounter() {
    var c = SQ.meta.cfg, n = +c.done_count || 0;
    if (c.show_done_count !== true || n <= 0) return '';
    return '<div class="donec">' + U.icon('verified', 20, '#1FA463') + '<span>' + n + ' خدمة نُفّذت عبر قريب</span></div>';
  }
  function playItem() { var u = SQ.meta.cfg.show_play === true ? String(SQ.meta.cfg.play_url || '') : ''; return /^https:\/\/play\.google\.com\//.test(u) ? ditem('dl', 'download', 'حمّل التطبيق') : ''; }
  function renderDrawer() {
    var name = S.aName || S.meName || '';
    var head = '<div class="dr-head"><div class="dr-top"><span class="dr-logo"><img src="img/icon-192.png" width="40" height="40" alt=""></span><b class="grow">قريب</b><button type="button" class="bt" data-dk="close" aria-label="إغلاق">' + U.icon('x', 22, '#fff') + '</button></div><div class="dr-tag">خدمتك أسهل وأقرب</div>' +
      (S.hasAccount ? '<div class="dr-acc"><span class="dr-av">' + esc(name ? name.charAt(0) : '👤') + '</span><div class="grow"><b>' + esc(name || 'حسابي') + '</b><small>' + (S.loggedIn ? 'مقدم خدمة' : 'زبون') + '</small></div></div>' : '<div class="dr-sub">اطلب الخدمة من أقرب مقدم خدمة ليك</div>') + '</div>';
    var ri = S.reqInfo, body = '<div class="dr-cap">التصفح</div>' + ditem('home', 'home', 'الرئيسية') + ditem('requests', 'clock', 'طلباتي', { badge: ri[1] > 0 ? ri[1] : 0 }) + ditem('location', 'pin', 'تغيير موقعي');
    if (!S.hasAccount) body += '<div class="dr-cap">حسابي</div>' + ditem('login', 'login', 'تسجيل الدخول');
    body += '<div class="dr-cap">أنا مقدم خدمة</div>' + (S.loggedIn ? ditem('dash', 'briefcase', 'لوحة الخدمات') + ditem('me', 'user', 'ملفي') : ditem('register', 'userPlus', S.aid ? 'التسجيل كمقدم خدمة' : 'إنشاء حساب', { sub: 'اعرض خدمتك حسب المهارات العندك' }));
    body += '<div class="dr-cap">المساعدة</div>' + ditem('about', 'info', 'عن التطبيق والدعم') + ditem('report', 'flag', 'الإبلاغ عن مشكلة') + ditem('update', 'download', 'تحديث التطبيق') + playItem() + socials() + doneCounter();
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
  $('#barBack').addEventListener('click', function () { SQ.back(); });
  $('#barBell').addEventListener('click', function () { SQ.go('/notifications'); });
  function highlight() { /* القائمة تُرسم عند الفتح */ }
  S.onChange(function () { renderBell(); $('#barBell').style.display = S.loggedIn && bellOn && !barEl.classList.contains('hide') ? '' : 'none'; });

  /* ---------- البدء ---------- */
  function hideBoot() { var b = $('#boot'); if (b) { b.classList.add('gone'); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 400); } }
  function deepLink() {
    // saqapp.net/garib/اسم_المستخدم  أو  ?u=اسم
    var seg = location.pathname.replace(/\/+$/, '').split('/').filter(Boolean), last = seg[seg.length - 1] || '';
    var name = new URLSearchParams(location.search).get('u');
    if (!name && /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(last) && last !== 'index' && seg.length >= 2 && seg[seg.length - 2] === 'garib') name = last;
    if (!name || location.hash.length > 2) return Promise.resolve(false);
    return SQ.rpc('provider_id_by_username', { p: name.toLowerCase() }).then(function (id) {
      if (id) { SQ.showUsername(name, id); return true; }
      SQ.hooks.missingUser = name; return false;
    }).catch(function () { return false; });
  }
  function start() {
    SQ.meta.load().catch(function () { /* الاحتياطي: لا شيء */ }).then(function () {
      return deepLink();
    }).then(function (deep) {
      if (!deep && !location.hash && !S.get('onb_done') && SQ.meta.states.length) { /* شاشة الترحيب الأولى */ }
      route(); hideBoot();
      SQ.meta.refresh().then(function () { if (cur.path === '/') route(); });
      SQ.presence(); S.refreshUnread(); S.refreshReqBadge();
      setTimeout(function () { loadScript('misc').then(function () { if (SQ.hooks.start) SQ.hooks.start(); }).catch(function () { }); }, 1600);
    });
  }
  SQ.start = start;
})();
