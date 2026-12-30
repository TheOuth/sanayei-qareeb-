/* ساهلة - لوحة المدير (صفحة منفصلة، غير مرتبطة بالتطبيق العام) */
(function () {
  'use strict';
  var SQ = window.SQ, C = SQ.CONFIG, db = SQ.db, U = SQ.ui, esc = U.esc, toast = U.toast, on = U.on, modal = U.modal, closeModal = U.closeModal;
  var $app = document.getElementById('app');
  var code = '', tab = 'overview', ov = null, cn = { badges: 0, custom: 0 }, bf = { filter: 'docs', q: '' };
  var pf = { q: '', status: '', service: '', city: '', limit: 30, offset: 0 }, rf = { status: '' };
  var rows = {}; // نسخة مقدمي الخدمة المعروضين حسب المعرّف
  var mp = null, rng = '7d'; // مقدم الخدمة المفتوح في صفحة الإدارة، وفترة الطلبات في النظرة العامة
  try { code = sessionStorage.getItem('sq_admin') || ''; } catch (e) {}
  document.body.classList.add('admin');

  var TABS = [['overview', 'نظرة عامة'], ['providers', 'مقدمو الخدمة'], ['activity', 'النشاط والإحصاءات'], ['badges', 'الشارات'], ['reviews', 'التقييمات'], ['names', 'الأسماء المحجوزة'], ['namechg', 'طلبات التغيير'], ['requests', 'الطلبات'], ['stalled', 'معلّقة'], ['confirmed', 'المؤكدة'], ['disputes', 'الاعتراضات'], ['inactive', 'غير النشطة'], ['counter', 'عداد الخدمات'], ['payments', 'الدفعيات'], ['receipts', 'الإيصالات'], ['services', 'الخدمات'], ['custom', 'خدمات مقترحة'], ['promo', 'إشعار مسابقة'], ['bans', 'الحظر'], ['reports', 'البلاغات'], ['issues', 'مشاكل التطبيق'], ['settings', 'الإعدادات']];
  /* عناوين المجموعات في القائمة (تظهر قبل أول تبويب من كل مجموعة) */
  /* المجموعات الرئيسية للجوال: شريط مجموعات ثم شريط فرعي لتبويبات المجموعة المختارة */
  var GDEF = [['الرئيسية', ['overview']], ['الناس', ['providers', 'activity', 'badges', 'reviews', 'names', 'namechg', 'inactive']], ['الطلبات', ['requests', 'stalled', 'confirmed', 'disputes', 'counter']], ['المال', ['payments', 'receipts']], ['المحتوى', ['services', 'custom', 'promo']], ['الدعم', ['bans', 'reports', 'issues']], ['النظام', ['settings']]];
  function groupOf(t) { for (var i = 0; i < GDEF.length; i++) if (GDEF[i][1].indexOf(t) >= 0) return i; return 0; }
  var GROUPS = { overview: 'الرئيسية', providers: 'الناس', requests: 'الطلبات', payments: 'المال', services: 'الخدمات والمحتوى', bans: 'الرقابة والدعم', settings: 'النظام' };
  /* الخدمات: كل خدمة جديدة تُضاف هنا بقسمها وتبويباتها المستقلة (ثم دوال العرض في render) */
  var SERVICES = [
    { id: 'sabil', name: 'سبيل', sub: 'المنصة والحسابات', home: 's_overview', tabs: [['s_overview', 'نظرة عامة'], ['s_accounts', 'الحسابات']] },
    { id: 'sanayei', name: 'ساهلة', sub: 'خدمة', home: 'overview', tabs: TABS }
  ];
  var svc = 'sanayei';
  try { svc = sessionStorage.getItem('sq_admin_svc') || 'sanayei'; } catch (e) {}
  if (!SERVICES.some(function (x) { return x.id === svc; })) svc = 'sanayei';
  function curSvc() { return SERVICES.filter(function (x) { return x.id === svc; })[0]; }
  function setSvc(id) { svc = id; try { sessionStorage.setItem('sq_admin_svc', id); } catch (e) {} tab = curSvc().home; mp = null; }
  var STATUS = { pending: ['بانتظار الموافقة', 'warn'], approved: ['معتمد', ''], suspended: ['موقوف', 'bad'], rejected: ['مرفوض', 'bad'], banned: ['محظور', 'bad'] };
  var REQ = { 'new': 'بانتظار رأي الزبون', done: 'ناجحة', failed: 'فاشلة', not_agreed: 'ما اتفقنا' };

  function refOf(p) { return String(p.id).replace(/-/g, '').slice(0, 4).toUpperCase(); }
  var SIGN = '\n\n— فريق ' + C.appName;
  function waText(p) {
    var svcs = U.svcNames(p.services), city = SQ.cityName(p.city_id) || '', hi = 'السلام عليكم أخي/أختي ' + p.name + '\n';
    if (p.status === 'pending') return hi + 'معك فريق ' + C.appName + '. استلمنا طلب انضمامك (' + svcs + ' - ' + city + ').\nللتأكيد رد برقم طلبك: ' + refOf(p) + ' وكلمة "تأكيد".\nلترتيب أفضل أضف صورة ووصفا من ملفك.' + SIGN;
    if (p.status === 'approved') return hi + 'تم اعتماد حسابك في ' + C.appName + '. فعّل زر "متاح" ليصلك الزبائن.\nالتطبيق: ' + appUrl() + SIGN;
    if (p.status === 'rejected') return hi + 'شكرا لتسجيلك في ' + C.appName + '. لم نتمكن من اعتماد طلبك حاليا لحاجة بياناتك للاستكمال. رد هنا لنساعدك.' + SIGN;
    if (p.status === 'suspended') return hi + 'تم إيقاف ظهور حسابك في ' + C.appName + ' مؤقتا للمراجعة. رد هنا لنحل الأمر سريعا.' + SIGN;
    return hi + 'معك فريق ' + C.appName + '.' + SIGN;
  }
  /* قوالب الرسائل اليدوية (واتساب / إيميل / نسخ): قصيرة وبلا رموز تعبيرية */
  function msgTemplates(x) {
    var hi = 'السلام عليكم أخي/أختي ' + x.name + '\n', t = SQ.tierOf(x.jobs), nx = SQ.nextTier(x.jobs), url = appUrl() + (x.username ? x.username : '');
    var next = nx ? ' باقي ' + (nx.min - x.jobs) + ' عمل لشارة «' + nx.name + '».' : ' وصلت لأعلى شارة، شكرا لتميزك.';
    return [
      { id: 'done', label: 'تهنئة بإتمام خدمة', subject: 'مبروك إتمام خدمة جديدة', body: hi + 'مبروك، تم تأكيد إتمامك خدمة جديدة. أعمالك المؤكدة: ' + x.jobs + (t ? '، شارتك: ' + t.name : '') + '.' + next + SIGN },
      { id: 'badge', label: 'تهنئة بشارة', subject: 'مبروك شارتك الجديدة', body: hi + (t ? 'مبروك، حصلت على شارة «' + t.name + '» بعد ' + x.jobs + ' عمل مؤكد. تزيد الشارة ثقة الزبائن وترفع ظهورك.' : 'أول شارة إنجاز تحصل عليها بعد ' + SQ.TIERS[SQ.TIERS.length - 1].min + ' أعمال مؤكدة ونحن معك.') + '\nرابط ملفك: ' + url + SIGN },
      { id: 'how', label: 'كيف أحصل على التوثيق', subject: 'كيف تحصل على علامة التوثيق', body: hi + 'للحصول على علامة التوثيق أرسل لنا صورة وثيقة سارية (بطاقة أو رخصة أو جواز) مع صورة لك تحملها، وسنحذف الصور بعد التحقق. شارات الإنجاز تظهر تلقائيا مع الأعمال المؤكدة من عملائك.' + SIGN }
    ];
  }
  function msgModal(x) {
    var T = msgTemplates(x), cur = 0;
    modal('<h3>رسالة إلى ' + esc(x.name) + '</h3><div class="seg" id="mt_t" style="flex-wrap:wrap;gap:6px">' + T.map(function (t, i) { return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' + t.label + '</button>'; }).join('') + '</div>' +
      '<label class="field mt"><span>نص الرسالة (يمكنك تعديله قبل الإرسال)</span><textarea id="mt_b" rows="7" style="min-height:150px"></textarea></label>' +
      '<div class="btnrow"><button class="btn wa" id="mt_wa">واتساب</button><button class="btn ghost" id="mt_em">إيميل</button><button class="btn ghost" id="mt_cp">نسخ</button></div>' +
      (x.id ? '<button class="btn ghost mt" id="mt_in" style="width:100%">إرسال كإشعار داخل التطبيق</button>' : '') +
      '<button class="btn ghost mt" id="mt_x" style="width:100%">إغلاق</button>');
    var ta = document.getElementById('mt_b'); ta.value = T[0].body;
    document.getElementById('mt_t').addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return; cur = +b.getAttribute('data-i'); ta.value = T[cur].body;
      U.each('#mt_t .chip', function (c) { c.classList.toggle('on', c === b); });
    });
    on('mt_x', 'click', closeModal);
    on('mt_wa', 'click', function () { window.open('https://wa.me/' + SQ.util.digits(x.phone) + '?text=' + encodeURIComponent(ta.value), '_blank'); });
    on('mt_em', 'click', function () { if (!x.email) toast('لا يوجد بريد لهذا مقدم الخدمة بعد، أضفه من تعديل الملف'); window.location.href = 'mailto:' + encodeURIComponent(x.email || '') + '?subject=' + encodeURIComponent(T[cur].subject) + '&body=' + encodeURIComponent(ta.value.replace(/\*/g, '')); });
    on('mt_in', 'click', async function () {
      var body = ta.value.replace(/\*/g, '').trim(); if (!body) return toast('الرسالة فارغة');
      try { await db.adminSendNotification(code, x.id, T[cur].label, body); toast('وصلت الرسالة لجرس مقدم الخدمة'); } catch (e) { toast(U.errMsg ? U.errMsg(e) : 'تعذر الإرسال'); }
    });
    on('mt_cp', 'click', function () { ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand('copy'); } toast('تم نسخ الرسالة'); });
  }
  function appUrl() { return location.origin + location.pathname.replace(/admin\.html$/, ''); }
  function localPhone(p) { return SQ.util.localPhone(p); }
  function fmtDate(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pill(t, cls) { return '<span class="pill ' + (cls || '') + '">' + esc(t) + '</span>'; }
  function logout() { code = ''; try { sessionStorage.removeItem('sq_admin'); } catch (e) {} render(); }
  function guard(e) {
    if (e && /forbidden/i.test(e.message || '')) { toast('انتهت الجلسة، ادخل من جديد'); logout(); return true; }
    return false;
  }
  function fail(e) { if (!guard(e)) toast(U.errMsg(e)); }
  function copyText(t) {
    try { if (navigator.clipboard) return navigator.clipboard.writeText(t).then(function () { toast('تم النسخ'); }); } catch (e) {}
    var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); toast('تم النسخ'); } catch (e) {} document.body.removeChild(a);
  }

  /* ---------- الدخول ---------- */
  function login() {
    $app.innerHTML = '<header class="top"><span class="back ghost"></span><h1>إدارة ساهلة</h1><span class="back ghost"></span></header><main class="main" style="max-width:420px;margin:0 auto">' +
      '<div class="h2" style="margin-top:20px">دخول المدير</div>' + U.pwHtml('code', 'رمز المدير') +
      (SQ.demo ? '<p class="note">وضع تجريبي: الرمز ' + esc(C.adminCode) + '</p>' : '') + '<button class="btn primary" id="ok" style="width:100%">دخول</button></main>';
    var go = async function () {
      var v = document.getElementById('code').value.trim(); if (!v) return;
      var b = document.getElementById('ok'); b.disabled = true;
      try { await db.adminCheck(v); code = v; try { sessionStorage.setItem('sq_admin', v); } catch (e) {} render(); }
      catch (e) { b.disabled = false; toast('الرمز غير صحيح'); }
    };
    on('ok', 'click', go); on('code', 'keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  /* ---------- الهيكل ---------- */
  function tabCount(k) {
    var c = cn || {}, o = ov || {};
    switch (k) {
      case 'providers': return c.join != null ? c.join : (o.pending || 0);
      case 'reports': return c.reports != null ? c.reports : (o.reports_open || 0);
      case 'issues': return c.issues != null ? c.issues : (o.issues_open || 0);
      case 'badges': return c.badges || 0;
      case 'custom': return c.custom || 0;
      case 'disputes': return c.disputes || 0;
      case 'namechg': return c.namechg || 0;
      case 'bans': return c.appeals || 0;
      case 'receipts': return c.receipts || 0;
      case 'payments': return c.unpaid != null ? c.unpaid : (c.commissions || 0);
      default: return 0;
    }
  }
  function setBadge(b, n) {
    var sp = b.querySelector('.cnt');
    if (n) { if (!sp) { sp = document.createElement('span'); sp.className = 'cnt'; b.appendChild(sp); } sp.textContent = n; } else if (sp) sp.remove();
  }
  /* تحديث أرقام التنبيه في القوائم فقط (بدون إعادة رسم المحتوى فيبقى موضع التمرير) */
  async function refreshNav() {
    if (!code || svc !== 'sanayei') return;
    try { ov = await db.adminOverview(code); cn = await db.adminCounts(code); } catch (e) { return; }
    U.each('.anav button[data-tab]', function (b) { setBadge(b, tabCount(b.getAttribute('data-tab'))); });
    U.each('.gnav button[data-grp]', function (b) {
      var g = GDEF[+b.getAttribute('data-grp')]; if (!g) return;
      setBadge(b, g[1].reduce(function (a, k) { return a + (+tabCount(k) || 0); }, 0));
    });
    var tot = GDEF.reduce(function (a, g) { return a + g[1].reduce(function (x, k) { return x + (+tabCount(k) || 0); }, 0); }, 0);
    document.title = (tot ? '(' + tot + ') ' : '') + 'إدارة ساهلة';
  }
  function shell(inner) {
    /* حفظ مواضع تمرير الأشرطة حتى لا ترجع للبداية عند تبديل القسم */
    var oldG = document.querySelector('.gnav'), oldA = document.querySelector('.anav'), sg = oldG ? oldG.scrollLeft : 0, sa = oldA ? oldA.scrollLeft : 0, sw0 = oldA ? oldA.scrollTop : 0;
    var sw = '<div class="svcsw">' + SERVICES.map(function (x) { return '<button class="' + (svc === x.id ? 'on' : '') + '" data-svc="' + x.id + '"><b>' + esc(x.name) + '</b><small>' + esc(x.sub) + '</small></button>'; }).join('') + '</div>';
    var curG = groupOf(tab), isS = svc === 'sanayei';
    var gnav = isS ? '<nav class="gnav">' + GDEF.map(function (g, i) {
      var n = g[1].reduce(function (a, k) { return a + (+tabCount(k) || 0); }, 0);
      return '<button class="' + (i === curG ? 'on' : '') + '" data-grp="' + i + '">' + g[0] + (n ? '<span class="cnt">' + n + '</span>' : '') + '</button>';
    }).join('') + '</nav>' : '';
    var qs = isS ? '<div class="qs"><input id="qs" type="search" placeholder="ابحث عن قسم…" autocomplete="off"><div id="qsr"></div></div>' : '';
    var nav = sw + curSvc().tabs.map(function (t) {
      var n = tabCount(t[0]);
      return (isS && GROUPS[t[0]] ? '<span class="grp">' + GROUPS[t[0]] + '</span>' : '') + '<button class="' + (tab === t[0] ? 'on' : '') + (isS && groupOf(t[0]) === curG ? ' cur' : '') + '" data-tab="' + t[0] + '"' + (isS ? ' data-g="' + groupOf(t[0]) + '"' : '') + '>' + t[1] + (n ? '<span class="cnt">' + n + '</span>' : '') + '</button>';
    }).join('');
    $app.innerHTML = '<header class="top"><a class="back" href="' + esc(svc === 'sabil' ? location.origin + '/' : appUrl() + 'sahla/') + '" title="' + (svc === 'sabil' ? 'فتح بوابة سبيل' : 'فتح التطبيق') + '" aria-label="فتح">' + SQ.I('home', 22) + '</a><h1>إدارة ' + esc(curSvc().name) + '</h1><button class="back" id="out" title="خروج" aria-label="خروج">' + SQ.I('out', 22) + '</button></header>' +
      qs + gnav + '<nav class="anav">' + nav + '</nav><main class="main">' + inner + '</main>';
    var na = document.querySelector('.anav'), ng = document.querySelector('.gnav');
    if (na) { na.scrollLeft = sa; na.scrollTop = sw0; }
    if (ng) { ng.scrollLeft = sg; var gb = ng.querySelector('.on'); if (gb && (gb.offsetLeft < ng.scrollLeft || gb.offsetLeft + gb.offsetWidth > ng.scrollLeft + ng.clientWidth)) gb.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    var ab = na && na.querySelector('button.on'); if (ab && na.scrollWidth > na.clientWidth && (ab.offsetLeft < na.scrollLeft || ab.offsetLeft + ab.offsetWidth > na.scrollLeft + na.clientWidth)) ab.scrollIntoView({ inline: 'center', block: 'nearest' });
    U.each('.gnav button[data-grp]', function (b) { b.addEventListener('click', function () { var g = GDEF[+b.getAttribute('data-grp')]; if (!g || +b.getAttribute('data-grp') === groupOf(tab)) return; tab = g[1][0]; mp = null; pending(b); render(); }); });
    var qi = document.getElementById('qs'), qr = document.getElementById('qsr');
    if (qi) qi.addEventListener('input', function () {
      var v = qi.value.trim(); if (!v) { qr.innerHTML = ''; return; }
      var hits = curSvc().tabs.filter(function (t) { return t[1].indexOf(v) >= 0; }).slice(0, 8);
      qr.innerHTML = hits.length ? hits.map(function (t) { return '<button type="button" data-q="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') : '<span>لا يوجد قسم بهذا الاسم</span>';
    });
    if (qr) qr.addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (!b) return; tab = b.getAttribute('data-q'); mp = null; render(); });
    on('out', 'click', logout);
    U.each('.anav button[data-tab]', function (b) { b.addEventListener('click', function () { if (b.getAttribute('data-tab') === tab && b.classList.contains('on')) return; tab = b.getAttribute('data-tab'); mp = null; pending(b); render(); }); });
    U.each('.anav button[data-svc]', function (b) { b.addEventListener('click', function () { if (b.classList.contains('on')) return; setSvc(b.getAttribute('data-svc')); pending(b); render(); }); });
  }
  /* استجابة فورية: يُفعَّل الزر المضغوط ويظهر مؤشر تحميل قبل وصول البيانات */
  function pending(b) {
    var nav = b.parentNode; if (nav) nav.querySelectorAll('button.on').forEach(function (x) { if (x.hasAttribute(b.hasAttribute('data-tab') ? 'data-tab' : 'data-svc')) x.classList.remove('on'); });
    b.classList.add('on');
    var mn = document.querySelector('.main'); if (mn) mn.innerHTML = '<div class="spin">جاري التحميل...</div>';
  }
  /* حماية من الضغط المتكرر: أي زر إجراء يتجاهل الضغطات التالية لمدة قصيرة ويظهر مشغولًا */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.btn, button.editbtn, button[id$="_save"]'); if (!b || b.classList.contains('mini')) return;
    if (b._busy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    b._busy = true; b.classList.add('busy'); setTimeout(function () { b._busy = false; b.classList.remove('busy'); }, 900);
  }, true);

  /* تحديث تلقائي لعدّادات التبويبات كل دقيقة دون إزعاج ما تعمل عليه */
  setInterval(refreshNav, 45000);
  setTimeout(refreshNav, 2500);

  var rtok = 0;
  async function render() {
    if (!code) return login();
    var my = ++rtok;
    if (svc === 'sabil') return ({ s_overview: viewSabilOverview, s_accounts: viewSabilAccounts }[tab] || viewSabilOverview)();
    if (!curSvc().tabs.some(function (t) { return t[0] === tab; })) tab = curSvc().home;
    try { ov = await db.adminOverview(code); } catch (e) { if (guard(e)) return; ov = null; }
    try { if (ov) ov.totals = await db.adminTotals(code); } catch (e) {}
    try { cn = await db.adminCounts(code); } catch (e) { cn = { badges: 0, custom: 0 }; }
    if (my !== rtok) return; /* ضغطة أحدث بدأت: تجاهل هذا العرض القديم */
    ({ overview: viewOverview, custom: viewCustom, badges: viewBadges, providers: viewProviders, requests: viewRequests, confirmed: viewConfirmed, payments: viewPayments, services: viewServices, reports: viewReports, activity: viewActivity, namechg: viewNameChg, promo: viewPromo, issues: viewIssues, settings: viewSettings, bans: viewBans, reviews: viewReviews, names: viewNames, stalled: viewStalled, counter: viewCounter, inactive: viewInactive, disputes: viewDisputes, receipts: viewReceipts })[tab]();
  }


  /* ---------- سبيل: المنصة والحسابات الموحّدة ---------- */
  async function viewSabilOverview() {
    shell('<div class="spin">جاري التحميل...</div>');
    var o; try { o = await db.adminSabilOverview(code); } catch (e) { return fail(e); }
    var days = o.by_day || [], max = Math.max.apply(null, days.map(function (d) { return d.n; }).concat([1]));
    document.querySelector('.main').innerHTML = '<div class="sgrid">' + [
      ['إجمالي الحسابات', o.accounts], ['حسابات عملاء فقط', o.clients_only], ['حسابات مقدمي خدمة', o.providers], ['لديها بريد إلكتروني', o.with_email], ['جديدة هذا الأسبوع', o.new_7d], ['نشطة هذا الأسبوع', o.active_7d]
    ].map(function (x) { return '<div class="sbox"><b>' + x[1] + '</b><small>' + x[0] + '</small></div>'; }).join('') + '</div>' +
      '<div class="card"><b>الحسابات الجديدة (آخر 14 يوما)</b>' + (days.length ? '<div class="bars">' + days.map(function (d) { return '<div class="bar-c" title="' + esc(d.d) + ': ' + d.n + '"><i style="height:' + Math.max(6, Math.round(d.n / max * 100)) + '%"></i><small>' + esc(String(d.d).slice(5)) + '</small></div>'; }).join('') + '</div>' : '<p class="muted">لا حسابات جديدة</p>') + '</div>' +
      '<div class="card"><b>عن هذا القسم</b><p class="note">الحساب الموحّد يخص منصة سبيل ويُستخدم في كل خدماتها. إعدادات كل خدمة وطلباتها وبياناتها في قسمها المستقل من الأعلى.</p></div>';
  }
  var af = { q: '', offset: 0 };
  async function viewSabilAccounts() {
    shell('<div class="toolbar"><input id="ac_q" type="search" placeholder="ابحث بالاسم أو الهاتف أو البريد" value="' + esc(af.q) + '"></div><div id="ac_list" class="plist"><div class="spin">جاري التحميل...</div></div>');
    var t; on('ac_q', 'input', function () { clearTimeout(t); t = setTimeout(function () { af.q = document.getElementById('ac_q').value.trim(); af.offset = 0; loadAccounts(); }, 300); });
    loadAccounts();
  }
  async function loadAccounts() {
    var box = document.getElementById('ac_list'); if (!box) return;
    var r; try { r = await db.adminAccounts(code, { q: af.q, limit: 30, offset: af.offset }); } catch (e) { return fail(e); }
    var items = r.items || [];
    box.innerHTML = items.length ? items.map(function (a) {
      var kind = a.provider_id ? pill('مقدم خدمة', a.provider_status === 'approved' ? '' : 'warn') : pill('عميل', '');
      return '<div class="card prow"><div class="pr-main"><div class="pr-name">' + esc(a.name || '') + '</div><div class="pr-sub"><span class="ltr">' + esc(a.phone || '—') + '</span>' + (a.email ? ' · <span class="ltr">' + esc(a.email) + '</span>' : '') + ' · سُجّل ' + fmtDate(a.created_at) + (a.last_seen ? ' · آخر ظهور ' + fmtDate(a.last_seen) : '') + ' · طلبات: ' + (a.requests || 0) + '</div></div>' + kind + '</div>';
    }).join('') + '<p class="note" style="text-align:center">' + items.length + ' من ' + r.total + '</p>' + (r.total > af.offset + items.length ? '<div class="btnrow" style="justify-content:center"><button class="btn ghost" id="ac_more">عرض المزيد</button></div>' : '') : '<div class="empty"><div class="big">👤</div>لا توجد حسابات</div>';
    var m = document.getElementById('ac_more'); if (m) m.onclick = function () { af.offset += 30; loadAccounts(); };
  }

  /* ---------- نظرة عامة ---------- */
  function viewOverview() {
    if (!ov) { shell('<div class="empty"><div class="big">📶</div>تعذر الاتصال<div class="mt"><button class="btn primary" id="retry">إعادة المحاولة</button></div></div>'); return on('retry', 'click', render); }
    var tt = ov.totals || {}; var max = Math.max.apply(null, ov.by_day.map(function (d) { return d.n; }).concat([1]));
    var body = (ov.pending ? '<div class="banner">🔔 عندك <b>' + ov.pending + '</b> طلب انضمام بانتظار موافقتك.<br><button class="btn primary" id="goPending">راجع الطلبات الآن</button></div>' : '') +
      '<div class="card" style="background:linear-gradient(135deg,#0F4C8A,#2B8CF0);color:#fff"><b>💰 الأرباح الكلية</b><div style="font-size:30px;font-weight:800;margin:6px 0">' + Number(tt.earn_total || 0).toLocaleString('en') + ' <small style="font-size:14px">جنيه</small></div><div style="display:flex;gap:18px;flex-wrap:wrap;font-size:13px;opacity:.95"><span>✔ محصّل: <b>' + Number(tt.earn_paid || 0).toLocaleString('en') + '</b></span><span>⏳ مستحق: <b>' + Number(tt.earn_due || 0).toLocaleString('en') + '</b></span><span>🛠 إجمالي الخدمات المكتملة: <b>' + Number(tt.services_total || 0).toLocaleString('en') + '</b></span></div>' + (tt.first_ts ? '<div style="font-size:12px;opacity:.85;margin-top:6px">من ' + fmtDate(tt.first_ts) + ' إلى ' + fmtDate(tt.last_ts) + '</div>' : '') + '</div>' +
      '<div class="sgrid">' + [
        ['معتمدون', ov.approved, ''], ['بانتظار الموافقة', ov.pending, ov.pending ? 'warn' : ''], ['متاحون الآن', ov.available_now, ''], ['موقوفون', ov.suspended, ''],
        ['طلبات اليوم', ov.requests_today, ''], ['طلبات الأسبوع', ov.requests_week, ''], ['إجمالي الطلبات', ov.requests_total, ''], ['متوسط التقييم', ov.reviews_total ? '★ ' + ov.avg_rating : '-', '']
      ].map(function (x) { return '<div class="sbox ' + x[2] + '"><b>' + x[1] + '</b><small>' + x[0] + '</small></div>'; }).join('') + '</div>' +
      '<div class="agrid"><div class="card"><div class="rhead"><b>الطلبات</b><select id="rngSel" class="rsel">' + [['7d', 'آخر 7 أيام'], ['28d', 'آخر 28 يوما'], ['6m', 'آخر 6 أشهر'], ['1y', 'آخر سنة'], ['all', 'كل الوقت']].map(function (r) { return '<option value="' + r[0] + '"' + (rng === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></div><div id="rngBox"><div class="spin">...</div></div></div>' +
      '<div class="card"><b>أكثر الخدمات طلبا</b><table class="tbl"><tr><th>الخدمة</th><th>مقدمي خدمة</th><th>طلبات الأسبوع</th></tr>' + ov.top_services.map(function (s) {
        return '<tr><td>' + esc(s.icon) + ' ' + esc(s.name) + '</td><td>' + s.providers + '</td><td>' + s.requests_week + '</td></tr>';
      }).join('') + '</table></div>' +
      '<div class="card"><b>مقدمو الخدمة حسب المدينة</b>' + (ov.by_city.length ? '<table class="tbl">' + ov.by_city.map(function (c) { return '<tr><td>' + esc(SQ.cityName(c.city_id) || c.city_id) + '</td><td>' + c.n + '</td></tr>'; }).join('') + '</table>' : '<p class="muted">لا يوجد بعد</p>') + '</div>' +
      '<div class="card"><b>إجراءات سريعة</b><div class="btnrow"><button class="btn primary" id="qAdd">➕ إضافة مقدم خدمة</button><button class="btn ghost" id="qSvc">🧰 إدارة الخدمات</button><button class="btn ghost" id="qCsv">⬇ تصدير مقدمي الخدمة (CSV)</button></div></div></div>';
    shell(body);
    on('rngSel', 'change', function () { rng = this.value; loadSeries(); });
    loadSeries();
    on('goPending', 'click', function () { pf.status = 'pending'; pf.offset = 0; tab = 'providers'; render(); });
    on('qAdd', 'click', function () { tab = 'providers'; render().then(function () { openProvForm(null); }); });
    on('qSvc', 'click', function () { tab = 'services'; render(); });
    on('qCsv', 'click', function () { exportCsv({}); });
  }

  async function loadSeries() {
    var box = document.getElementById('rngBox'); if (!box) return;
    var r;
    try { r = await db.adminRequestsSeries(code, rng); } catch (e) { box.innerHTML = '<p class="muted">تعذر تحميل الإحصاء</p>'; return; }
    box = document.getElementById('rngBox'); if (!box) return;
    var pts = r.points || [], max = Math.max.apply(null, pts.map(function (d) { return d.n; }).concat([1])), dense = pts.length > 14, step = pts.length > 14 ? Math.ceil(pts.length / 7) : 1;
    var cmp = '';
    if (r.prev != null) {
      if (r.prev === 0) cmp = r.total > 0 ? '<span class="up">جديد مقارنة بالفترة السابقة</span>' : '';
      else { var ch = Math.round((r.total - r.prev) / r.prev * 100); cmp = '<span class="' + (ch >= 0 ? 'up' : 'down') + '">' + (ch >= 0 ? '▲ ' : '▼ ') + Math.abs(ch) + '% عن الفترة السابقة (' + r.prev + ')</span>'; }
    }
    box.innerHTML = '<div class="rtotal"><b>' + Number(r.total).toLocaleString('en') + '</b> طلب ' + cmp + '</div><div class="bars' + (dense ? ' dense' : '') + '">' + pts.map(function (d, i) {
      return '<div class="bar"><b>' + (dense && !d.n ? '' : d.n) + '</b><i style="height:' + Math.round(d.n / max * 100) + '%"></i><small>' + (i % step === 0 || i === pts.length - 1 ? esc(d.d) : '') + '</small></div>';
    }).join('') + '</div>';
  }

  /* ---------- التقييمات: مراجعة وإخفاء وحذف ---------- */
  var rv = { filter: 'all', q: '' };
  async function viewReviews() {
    shell('<div class="toolbar"><input id="rq" type="search" placeholder="ابحث باسم مقدم الخدمة أو بنص التعليق" value="' + esc(rv.q) + '"><select id="rf">' + [['all', 'كل التقييمات'], ['low', 'منخفضة أو غير ناجحة'], ['comments', 'فيها تعليق'], ['hidden', 'المخفية']].map(function (f) { return '<option value="' + f[0] + '"' + (rv.filter === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select></div>' +
      '<p class="note">إخفاء التقييم يزيله من نسبة مقدم الخدمة وعرضه للزبائن، ويمكنك إرجاعه. الحذف نهائي. عدد الخدمات المكتملة لا يتأثر.</p><div id="rvlist" class="plist"><div class="spin">جاري التحميل...</div></div>');
    var t; on('rq', 'input', function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { rv.q = v.trim(); loadReviews(); }, 350); });
    on('rf', 'change', function () { rv.filter = this.value; loadReviews(); });
    document.getElementById('rvlist').addEventListener('click', onReviewAct);
    loadReviews();
  }


  /* ---------- طلبات معلّقة + حسابات غير نشطة ---------- */
  async function viewStalled() {
    shell('<div class="card"><b>طلبات مقبولة ومعلّقة أكثر من 3 أيام</b><p class="note">النظام يذكّر الطرفين تلقائيا بعد 48 ساعة وعند 3 أيام، ويغلق الطلب تلقائيا عند 7 أيام دون عمولة ولا أثر على التقييم. من هنا يمكنك تذكيرهما يدويا (مرة كل 6 ساعات).</p></div><div id="st_list" class="plist"><div class="spin">جاري التحميل...</div></div>');
    document.getElementById('st_list').addEventListener('click', async function (e) {
      var b = e.target.closest('[data-st]'); if (!b) return;
      try { await db.adminNudgeStalled(code, b.getAttribute('data-st')); toast('تم إرسال التذكير'); loadStalled(); } catch (x) { fail(/cooldown/.test(x.message) ? new Error('أُرسل تذكير قبل أقل من 6 ساعات') : x); }
    });
    loadStalled();
  }
  async function loadStalled() {
    var box = document.getElementById('st_list'); if (!box) return;
    var rows; try { rows = await db.adminStalled(code); } catch (e) { return fail(e); }
    box.innerHTML = rows.length ? rows.map(function (r) {
      return '<div class="card prow"><div class="pr-main"><div class="pr-name">' + esc(r.provider || '') + '</div><div class="pr-sub">' + esc(r.service || '') + ' · <span class="ltr">' + esc(r.phone || '') + '</span></div></div>' +
        pill('منذ ' + r.days + ' أيام', r.days >= 6 ? 'bad' : 'warn') + '<div class="btnrow"><button class="btn ghost" data-st="' + r.id + '">تذكير الطرفين</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">✅</div>لا توجد طلبات معلّقة</div>';
  }

  /* ---------- عداد الخدمات: جارية / مكتملة / مرفوضة بعد البدء لكل مقدم خدمة ---------- */
  var cs = { key: 'rejected', dir: -1, q: '' }, cdata = [];
  async function viewCounter() {
    shell('<div class="card"><b>عداد الخدمات</b><p class="note">يحسب الطلبات التي <b>قُبلت وبدأت</b> فقط. «مرفوضة» = أفاد مقدم الخدمة بعد القبول أنها «لم تتم». الرفض المبدئي قبل القبول لا يُحسب لأنه لا يكشف رقم التواصل. رتّب بالضغط على عنوان العمود لمعرفة الأكثر رفضًا أو الأكثر تنفيذًا.</p>' +
      '<div class="toolbar" style="display:flex;flex-direction:column;gap:8px"><input id="ct_q" placeholder="بحث بالاسم أو الرقم أو اسم المستخدم" value="' + esc(cs.q) + '"><select id="ct_s"><option value="rejected">الأكثر رفضًا</option><option value="rate">أعلى نسبة رفض</option><option value="done">الأكثر تنفيذًا</option><option value="running">الأكثر جريانًا</option><option value="total">الأكثر طلبات</option></select></div></div>' +
      '<div id="ct_box"><div class="spin">جاري التحميل...</div></div>');
    document.getElementById('ct_s').value = cs.key;
    document.getElementById('ct_q').addEventListener('input', function (e) { cs.q = e.target.value; drawCounter(); });
    document.getElementById('ct_s').addEventListener('change', function (e) { cs.key = e.target.value; cs.dir = -1; drawCounter(); });
    try { cdata = await db.adminServiceCounter(code); } catch (e) { return fail(e); }
    cdata.forEach(function (r) { r.total = r.running + r.done + r.rejected; r.rate = r.total ? r.rejected / r.total : 0; });
    drawCounter();
  }
  function drawCounter() {
    var box = document.getElementById('ct_box'); if (!box) return;
    var q = cs.q.trim().toLowerCase();
    var rows = cdata.filter(function (r) { return !q || (r.name || '').toLowerCase().indexOf(q) >= 0 || (r.phone || '').indexOf(q) >= 0 || (r.username || '').toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return cs.dir * ((a[cs.key] - b[cs.key]) || (a.rejected - b.rejected)); });
    var sum = cdata.reduce(function (m, r) { m.running += r.running; m.done += r.done; m.rejected += r.rejected; return m; }, { running: 0, done: 0, rejected: 0 });
    var th = function (k, t) { return '<th class="srt' + (cs.key === k ? ' on' : '') + '" data-k="' + k + '">' + t + (cs.key === k ? (cs.dir < 0 ? ' ▼' : ' ▲') : '') + '</th>'; };
    box.innerHTML = '<div class="stats"><div class="stat"><b>' + sum.running + '</b><span>جارية</span></div><div class="stat"><b>' + sum.done + '</b><span>مكتملة</span></div><div class="stat"><b>' + sum.rejected + '</b><span>مرفوضة بعد البدء</span></div></div>' +
      (rows.length ? '<div class="card"><div class="tbl-wrap"><table class="tbl ctbl"><thead><tr><th>مقدم الخدمة</th>' + th('running', 'جارية') + th('done', 'مكتملة') + th('rejected', 'مرفوضة') + th('rate', 'نسبة الرفض') + th('total', 'الإجمالي') + '</tr></thead><tbody>' +
        rows.map(function (r) {
          var pc = Math.round(r.rate * 100), tone = r.total >= 3 && pc >= 50 ? 'bad' : (r.rejected >= 2 && pc >= 30 ? 'warn' : 'ok');
          return '<tr><td><b>' + esc(r.name || '') + '</b><div class="pr-sub"><span class="ltr">' + esc(r.phone || '') + '</span>' + (r.username ? ' · @' + esc(r.username) : '') + '</div></td>' +
            '<td>' + r.running + '</td><td>' + r.done + '</td><td><b>' + r.rejected + '</b></td>' +
            '<td>' + pill(pc + '%', tone) + '<div class="bar"><i class="' + tone + '" style="width:' + pc + '%"></i></div></td><td>' + r.total + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' : '<div class="empty"><div class="big">📊</div>لا توجد نتائج</div>');
    U.each('#ct_box th.srt', function (h) { h.addEventListener('click', function () { var k = h.getAttribute('data-k'); if (cs.key === k) cs.dir = -cs.dir; else { cs.key = k; cs.dir = -1; } var sel = document.getElementById('ct_s'); if (sel && [].some.call(sel.options, function (o) { return o.value === k; })) sel.value = k; drawCounter(); }); });
  }
  async function viewInactive() {
    shell('<div class="card"><b>حسابات لم تدخل منذ 5 أشهر فأكثر</b><p class="note">تُحذف الحسابات بعد 6 أشهر (180 يوما) من آخر ظهور. أرسل تذكيرا بالبريد وبإشعار داخل التطبيق قبل الموعد بـ 10 أيام (عند بقاء 10 أيام أو أقل). الحذف يدوي منك.</p></div><div id="in_list" class="plist"><div class="spin">جاري التحميل...</div></div>');
    document.getElementById('in_list').addEventListener('click', async function (e) {
      var b = e.target.closest('[data-in]'); if (!b) return;
      var id = b.getAttribute('data-id'), a = b.getAttribute('data-in');
      try {
        if (a === 'mail') { var r = await db.adminInactiveRemind(code, id); toast(r.emailed ? 'أُرسل البريد والإشعار' : 'أُرسل الإشعار داخل التطبيق فقط' + (r.why === 'no_email' ? ' (لا بريد)' : '')); return loadInactive(); }
        if (!confirm('حذف هذا الحساب نهائيا؟')) return;
        await db.adminDeleteProvider(code, id); toast('تم الحذف'); loadInactive();
      } catch (x) { fail(/cooldown/.test(x.message) ? new Error('أُرسل تذكير قبل أقل من 3 أيام') : x); }
    });
    loadInactive();
  }
  async function loadInactive() {
    var box = document.getElementById('in_list'); if (!box) return;
    var rows; try { rows = await db.adminInactive(code, 150); } catch (e) { return fail(e); }
    box.innerHTML = rows.length ? rows.map(function (r) {
      var left = r.left, tone = left <= 0 ? 'bad' : (left <= 10 ? 'warn' : 'ok');
      return '<div class="card prow"><div class="pr-main"><div class="pr-name">' + esc(r.name || '') + '</div><div class="pr-sub">آخر ظهور قبل ' + r.days + ' يوما · <span class="ltr">' + esc(r.phone || '') + '</span>' + (r.email ? ' · ✉' : ' · بلا بريد') + (r.reminded_at ? ' · ذُكّر ' + fmtDate(r.reminded_at) : '') + '</div></div>' +
        pill(left <= 0 ? 'انتهت المهلة' : 'تبقى ' + left + ' يوما', tone) +
        '<div class="btnrow"><button class="btn ghost" data-in="mail" data-id="' + r.id + '">تذكير</button><button class="btn danger" data-in="del" data-id="' + r.id + '">حذف</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">🌿</div>كل الحسابات نشطة</div>';
  }

  /* ---------- الأسماء المحجوزة ---------- */
  async function viewNames() {
    shell('<div class="card"><b>حجز أسماء مستخدمين</b><p class="note">أسماء لا يستطيع أي مستخدم اختيارها بنفسه، وتمنحها أنت وحدك لمن تشاء. الصق عدة أسماء مفصولة بسطر أو فاصلة أو مسافة (حروف إنجليزية صغيرة وأرقام و _ من 3 إلى 20).</p>' +
      '<label class="field"><span>الأسماء</span><textarea id="rs_n" rows="4" class="ltr" placeholder="electrician&#10;plumber&#10;carpenter"></textarea></label>' +
      '<label class="field"><span>ملاحظة (اختياري)</span><input id="rs_note" maxlength="120" placeholder="مثال: أسماء مهن"></label>' +
      '<button class="btn primary" id="rs_add" style="width:100%">حجز الأسماء</button></div>' +
      '<div class="toolbar"><input id="rs_q" type="search" placeholder="ابحث في الأسماء المحجوزة"></div><div id="rs_list" class="plist"></div>');
    on('rs_add', 'click', async function () {
      var n = document.getElementById('rs_n').value.trim(); if (!n) return toast('اكتب اسما واحدا على الأقل');
      try { var r = await db.adminReservedAdd(code, n, document.getElementById('rs_note').value.trim()); document.getElementById('rs_n').value = ''; toast('تم حجز ' + r.added + ' اسم' + (r.invalid ? ' (وتجاهلنا ' + r.invalid + ' غير صالح)' : '')); loadNames(); } catch (e) { fail(e); }
    });
    on('rs_q', 'input', function () { loadNames(); });
    document.getElementById('rs_list').addEventListener('click', onNameAct);
    loadNames();
  }
  var nmRows = [];
  async function loadNames() {
    var box = document.getElementById('rs_list'); if (!box) return;
    try { nmRows = await db.adminReservedList(code); } catch (e) { return fail(e); }
    var q = (document.getElementById('rs_q').value || '').trim().toLowerCase();
    var rows = nmRows.filter(function (r) { return !q || r.name.indexOf(q) >= 0 || (r.note || '').toLowerCase().indexOf(q) >= 0; });
    box.innerHTML = rows.length ? rows.map(function (r) {
      return '<div class="card prow"><div class="pr-main"><div class="pr-name ltr">@' + esc(r.name) + '</div><div class="pr-sub">' + (r.assigned_to ? 'ممنوح لـ ' + esc(r.assigned_name || '') : (r.note ? esc(r.note) : 'غير ممنوح')) + '</div></div>' +
        (r.assigned_to ? pill('ممنوح', 'ok') : pill('محجوز', 'warn')) +
        '<div class="btnrow"><button class="btn ghost" data-nm="give" data-n="' + esc(r.name) + '">منح</button><button class="btn danger" data-nm="del" data-n="' + esc(r.name) + '">فك الحجز</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">🔒</div>لا توجد أسماء محجوزة</div>';
  }
  async function onNameAct(e) {
    var b = e.target.closest('[data-nm]'); if (!b) return;
    var n = b.getAttribute('data-n'), a = b.getAttribute('data-nm');
    try {
      if (a === 'del') { if (!confirm('فك حجز @' + n + '؟ سيستطيع أي مستخدم اختياره.')) return; await db.adminReservedRemove(code, n); toast('تم فك الحجز'); return loadNames(); }
      modal('<h3>منح @' + esc(n) + '</h3><p class="note">اكتب رقم هاتف مقدم الخدمة (أو اسم مستخدمه الحالي) وسيتغير اسمه فورا إلى هذا الاسم.</p>' +
        '<label class="field"><span>رقم الهاتف أو اسم المستخدم</span><input id="gv_q" class="ltr" placeholder="9XXXXXXXX"></label><div id="gv_r" class="note"></div>' +
        '<div class="row2 mt"><button class="btn ghost" id="gv_x">إلغاء</button><button class="btn primary" id="gv_ok">منح</button></div>');
      on('gv_x', 'click', closeModal);
      on('gv_ok', 'click', async function () {
        var q = document.getElementById('gv_q').value.trim(); if (!q) return toast('اكتب رقم الهاتف');
        try {
          var rs = await db.adminProviders(code, { q: q, status: '', service: '', city: '', limit: 5, offset: 0 }), items = rs.items || [];
          if (items.length !== 1) return toast(items.length ? 'يوجد أكثر من نتيجة، اكتب الرقم كاملا' : 'لم نجد مقدم خدمة بهذه البيانات');
          if (!confirm('منح @' + n + ' إلى ' + items[0].name + '؟')) return;
          await db.adminReservedAssign(code, n, items[0].id); closeModal(); toast('تم المنح'); loadNames();
        } catch (x) { closeModal(); fail(x); }
      });
    } catch (x) { fail(x); }
  }
  var rvRows = {};
  async function loadReviews() {
    var box = document.getElementById('rvlist'); if (!box) return;
    var list;
    try { list = await db.adminReviews(code, rv.filter, rv.q); } catch (e) { return fail(e); }
    rvRows = {};
    box.innerHTML = list.length ? list.map(function (r) {
      rvRows[r.id] = r;
      var stars = r.stars ? '<span class="star">' + '★'.repeat(r.stars) + '<span style="color:#cbd5e1">' + '★'.repeat(5 - r.stars) + '</span></span>' : '<span class="muted">بلا نجوم</span>';
      return '<div class="card rvcard' + (r.hidden ? ' hid' : '') + '"><div class="rv-top"><b>' + esc(r.provider) + '</b>' + stars + (r.success ? pill('ناجحة') : pill('لم تنجح', 'bad')) + (r.hidden ? pill('مخفي', 'warn') : '') + '<span class="muted" style="margin-inline-start:auto">' + fmtDate(r.ts) + '</span></div>' +
        (r.comment ? '<p class="rv-c">' + esc(r.comment) + '</p>' : '<p class="muted">بلا تعليق</p>') + (r.hidden && r.reason ? '<p class="note">سبب الإخفاء: ' + esc(r.reason) + '</p>' : '') +
        '<div class="btnrow">' + (r.hidden ? '<button class="btn primary" data-rv="restore" data-id="' + r.id + '">إرجاع</button>' : '<button class="btn ghost" data-rv="hide" data-id="' + r.id + '">إخفاء</button>') + '<button class="btn danger" data-rv="del" data-id="' + r.id + '">حذف نهائي</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">☆</div>لا توجد تقييمات</div>';
  }
  async function onReviewAct(e) {
    var b = e.target.closest('[data-rv]'); if (!b) return;
    var id = b.getAttribute('data-id'), a = b.getAttribute('data-rv');
    try {
      if (a === 'hide') { var why = prompt('سبب الإخفاء (للسجل فقط):', 'تقييم غير لائق'); if (why === null) return; await db.adminReviewHide(code, id, why.trim()); toast('تم الإخفاء'); }
      else if (a === 'restore') { await db.adminReviewRestore(code, id); toast('تم الإرجاع'); }
      else if (a === 'del') { if (!confirm('حذف هذا التقييم نهائيا؟ لا يمكن التراجع.')) return; await db.adminReviewDelete(code, id); toast('تم الحذف'); }
      loadReviews();
    } catch (x) { fail(x); }
  }

  /* ---------- مقدمي الخدمة ---------- */
  function cityFilterOptions(sel) {
    return '<option value="">كل المدن</option>' + SQ.COUNTRY.states.map(function (s) {
      return '<optgroup label="' + esc(s.name) + '">' + s.cities.map(function (c) { return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  function viewProviders() {
    shell('<div class="toolbar"><input id="q" type="search" placeholder="🔍 ابحث بالاسم أو الهاتف" value="' + esc(pf.q) + '">' +
      '<select id="fs"><option value="">كل الحالات</option>' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (pf.status === k ? ' selected' : '') + '>' + STATUS[k][0] + '</option>'; }).join('') + '</select>' +
      '<select id="fv"><option value="">كل الخدمات</option>' + SQ.SERVICES.map(function (s) { return '<option value="' + s.id + '"' + (pf.service === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<select id="fc">' + cityFilterOptions(pf.city) + '</select>' +
      '<button class="btn primary" id="add">➕ إضافة مقدم خدمة</button><button class="btn ghost" id="csv">⬇ CSV</button>' + (cn.badges ? '<button class="btn ghost" id="pbadges">🏅 شارات بانتظارك (' + cn.badges + ')</button>' : '') + '</div>' +
      '<div class="muted" id="pcount" style="margin-bottom:8px"></div><div id="plist" class="plist"></div><div class="center mt" id="more"></div>');
    var t;
    on('q', 'input', function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { pf.q = v.trim(); pf.offset = 0; loadProviders(true); }, 350); });
    [['fs', 'status'], ['fv', 'service'], ['fc', 'city']].forEach(function (x) { on(x[0], 'change', function () { pf[x[1]] = this.value; pf.offset = 0; loadProviders(true); }); });
    on('add', 'click', function () { openProvForm(null); });
    on('csv', 'click', function () { exportCsv(pf); });
    on('pbadges', 'click', openPendingBadges);
    var list = document.getElementById('plist');
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      provAction(b.getAttribute('data-act'), rows[b.getAttribute('data-id')], b);
    });
    loadProviders(true);
  }

  async function loadProviders(reset) {
    var list = document.getElementById('plist'), cnt = document.getElementById('pcount'), more = document.getElementById('more');
    if (!list) return;
    if (reset) { pf.offset = 0; list.innerHTML = '<div class="spin">جاري التحميل...</div>'; more.innerHTML = ''; }
    var res;
    try { res = await db.adminProviders(code, pf); } catch (e) { return fail(e); }
    if (reset) list.innerHTML = '';
    res.items.forEach(function (p) { rows[p.id] = p; list.insertAdjacentHTML('beforeend', provCard(p)); });
    var shown = pf.offset + res.items.length;
    cnt.textContent = res.total ? 'عرض ' + shown + ' من ' + res.total : '';
    if (!res.total) list.innerHTML = '<div class="empty"><div class="big">🔎</div>لا توجد نتائج</div>';
    more.innerHTML = shown < res.total ? '<button class="btn ghost" id="moreBtn" style="width:100%">عرض المزيد</button>' : '';
    on('moreBtn', 'click', function () { pf.offset = shown; loadProviders(false); });
  }

  /* صف مضغوط: الاسم والحالة وسطر صغير؛ الضغط يفتح صفحة مقدم الخدمة كاملة */
  function provCard(p) {
    var st = STATUS[p.status] || ['—', ''];
    var sub = [SQ.cityName(p.city_id) || p.city_id, (p.jobs || 0) + ' عمل مؤكد', p.rating != null ? '★ ' + p.rating : 'بلا تقييم', U.timeAgo(p.last_seen)].join(' · ');
    var q = p.status === 'pending' ? '<span class="prq"><button class="btn primary" data-act="approved" data-id="' + p.id + '">موافقة</button><button class="btn danger" data-act="rejected" data-id="' + p.id + '">رفض</button></span>' : '<span class="mng">إدارة</span>';
    return '<div class="prow" data-act="manage" data-id="' + p.id + '">' + U.avatar(p) + '<div class="pr-main"><div class="pr-name">' + esc(p.name) + ' ' + pill(st[0], st[1]) + (p.verified ? ' <span class="vtag">موثّق</span>' : '') + (p.ban_match && p.status !== 'banned' ? ' ' + pill('يتطابق مع محظور', 'bad') : '') + '</div><div class="pr-sub">' + esc(sub) + '</div></div>' + q + '</div>';
  }

  /* ---------- لوحة إدارة مقدم خدمة واحد: الحالة، الشارة، التواصل، الحساب ---------- */
  function kvRow(k, v) { return '<div class="kv"><span class="muted">' + k + '</span><span>' + v + '</span></div>'; }
  function openManage(p) {
    mp = p.id; rows[p.id] = p;
    var st = STATUS[p.status] || ['—', ''];
    var wa = 'https://wa.me/' + SQ.util.digits(p.whatsapp || p.phone) + '?text=' + encodeURIComponent(waText(p));
    var statusBtns = [];
    if (p.status === 'approved') statusBtns.push('<button class="btn danger" data-ma="suspended">إيقاف مؤقت</button>');
    if (p.status === 'suspended' || p.status === 'rejected') statusBtns.push('<button class="btn primary" data-ma="approved">اعتماد</button>');
    if (p.status === 'pending') statusBtns.push('<button class="btn primary" data-ma="approved">موافقة</button><button class="btn danger" data-ma="rejected">رفض</button>');
    if (p.ban_match && p.status !== 'banned') statusBtns.push('<button class="btn ghost" data-ma="dismiss">تجاهل تطابق الحظر</button>');
    var data = '<div class="card"><div class="top2">' + U.avatar(p, 'big') + '<div class="pname">' + esc(p.name) + '<div style="margin-top:4px">' + pill(st[0], st[1]) + (p.verified ? ' <span class="vtag">موثّق</span>' : ' ' + pill('غير موثّق', 'warn')) + ' ' + pill('ملف ' + p.pct + '%', p.pct >= 70 ? '' : 'warn') + (p.ban_match && p.status !== 'banned' ? ' ' + pill('يتطابق مع محظور', 'bad') : '') + (!p.has_password ? ' ' + pill('بلا كلمة سر', 'warn') : '') + '</div></div></div>' +
      '<div class="kvs">' + kvRow('الهاتف', '<span class="ltr">' + esc(p.phone) + '</span>') + kvRow('واتساب', '<span class="ltr">' + esc(p.whatsapp || p.phone) + '</span>') + (p.email ? kvRow('البريد', '<span class="ltr">' + esc(p.email) + '</span>') : '') +
      kvRow('اسم المستخدم', '<span class="ltr">@' + esc(p.username || '') + '</span>') + kvRow('الخدمات', esc(U.svcNames(p.services))) + kvRow('المنطقة', esc((p.hood ? p.hood + '، ' : '') + (SQ.cityName(p.city_id) || p.city_id))) +
      kvRow('الخبرة', p.experience + ' سنة') + kvRow('العمر', p.age ? p.age + ' سنة' : '<span class="dangertxt">بلا تاريخ ميلاد</span>') +
      kvRow('الأعمال المؤكدة', (p.jobs || 0)) + kvRow('الطلبات', p.requests_week + ' هذا الأسبوع / ' + p.requests_total + ' الكل') + kvRow('التقييم', (p.rating != null ? '★ ' + p.rating + ' (' + p.rating_n + ')' : 'بلا تقييم') + ' · ناجحة ' + p.ok + ' · فاشلة ' + p.fail) +
      kvRow('رقم الطلب', '<b class="ltr">' + refOf(p) + '</b>') + kvRow('التسجيل', fmtDate(p.created)) + kvRow('آخر ظهور', U.timeAgo(p.last_seen)) + '</div>' +
      (p.bio ? '<p class="note">' + esc(p.bio) + '</p>' : '') + (p.admin_note ? '<p class="note">ملاحظة: ' + esc(p.admin_note) + '</p>' : '') + (p.verified && p.verify_doc ? '<p class="note">التحقق: ' + esc(p.verify_doc) + '</p>' : '') + '</div>';
    shell('<div class="mhead"><button class="btn ghost" id="mp_back">‹ مقدمو الخدمة</button><b>إدارة مقدم الخدمة</b></div>' + data +
      '<div class="mgrp"><b>الحالة</b>' + (statusBtns.length ? '<div class="btnrow">' + statusBtns.join('') + '</div>' : '<p class="note">لا إجراءات متاحة لهذه الحالة. استخدم «الحظر» أدناه عند الحاجة.</p>') + '</div>' +
      '<div class="mgrp"><b>الشارة</b><div id="mg_badge" class="muted">جارٍ التحميل…</div></div>' +
      '<div class="mgrp"><b>التواصل</b><div class="btnrow"><button class="btn primary" data-ma="msg">رسالة خاصة</button><a class="btn wa" href="' + wa + '" target="_blank" rel="noopener">واتساب</a><a class="btn ghost" href="tel:' + esc(p.phone) + '">اتصال</a></div></div>' +
      '<div class="mgrp"><b>الحساب</b><div class="btnrow"><button class="btn ghost" data-ma="edit">تعديل البيانات</button><button class="btn ghost" data-ma="verify">' + (p.verified ? 'إلغاء التوثيق' : 'توثيق') + '</button><button class="btn ghost" data-ma="uname">اسم المستخدم</button><button class="btn ghost" data-ma="pw">كلمة السر</button></div></div>' +
      '<div class="mgrp" style="border-color:#f3c0c0"><b style="color:#b42318">منطقة الخطر</b><div class="btnrow">' + (p.status !== 'banned' ? '<button class="btn danger" data-ma="banned">حظر</button>' : '<button class="btn primary" data-ma="unban">رفع الحظر</button>') + '<button class="btn danger" data-ma="del">حذف نهائي</button></div></div>');
    on('mp_back', 'click', function () { mp = null; viewProviders(); });
    document.querySelector('main.main').onclick = function (e) {
      var b = e.target.closest('[data-ma]'); if (!b) return;
      provAction(b.getAttribute('data-ma'), p, { disabled: false });
    };
    window.scrollTo(0, 0);
    loadManageBadge(p);
  }
  async function loadManageBadge(p) {
    var box = document.getElementById('mg_badge'); if (!box) return;
    var r = null;
    try { var rows = await db.adminBadges(code, 'all', p.phone); r = (rows || []).filter(function (x) { return x.id === p.id; })[0] || null; } catch (e) {}
    box = document.getElementById('mg_badge'); if (!box) return;
    if (!r) { box.textContent = (p.status === 'approved' || p.status === 'suspended') ? 'تعذر تحميل بيانات الشارة' : 'الشارات تُمنح بعد اعتماد الحساب'; return; }
    box.className = '';
    box.innerHTML = '<p class="note">الحالية: <b>' + TIER_NAMES[r.tier || ''] + '</b> · أعمال مؤكدة ' + r.jobs + ' · اكتمال الملف ' + r.pct + '% · الرمادية: ' + GRAY[r.gray_status] + (r.manual ? ' · منح يدوي: ' + TIER_NAMES[r.manual] + (r.reason ? ' (' + esc(r.reason) + ')' : '') : '') + '</p>' +
      (r.gray_status === 'pending' ? '<div class="btnrow"><button class="btn primary" data-bg="ok">✔ اعتماد الرمادية</button><button class="btn danger" data-bg="no">✖ رفض</button></div>' : '') +
      '<div class="row2"><label class="field"><span>منح شارة</span><select id="mg_t">' + ['gray', 'green', 'blue', 'gold'].map(function (k) { return '<option value="' + k + '">' + TIER_NAMES[k] + '</option>'; }).join('') + '</select></label><label class="field"><span>السبب (يصل لمقدم الخدمة)</span><input id="mg_r" maxlength="200" placeholder="مثال: أبلغ عن خطأ"></label></div>' +
      '<div class="btnrow"><button class="btn primary" data-bg="grant">🏅 منح</button>' + (r.manual ? '<button class="btn ghost" data-bg="revoke">إزالة المنح اليدوي</button>' : '') + (r.blocked ? '<button class="btn primary" data-bg="unblock">↩ إعادة الشارات</button>' : '<button class="btn danger" data-bg="block">⛔ سحب كل الشارات (عقوبة)</button>') + '</div>';
    box.onclick = async function (e) {
      var b = e.target.closest('[data-bg]'); if (!b) return; var act = b.getAttribute('data-bg');
      try {
        if (act === 'ok') { b.disabled = true; await db.adminBadgeDecide(code, p.id, true, ''); toast('تم الاعتماد وأُرسلت تهنئة'); }
        else if (act === 'no') { var note = prompt('سبب الرفض (يصل لمقدم الخدمة):', ''); if (note === null) return; b.disabled = true; await db.adminBadgeDecide(code, p.id, false, note); toast('تم الرفض'); }
        else if (act === 'grant') { var t = document.getElementById('mg_t').value; if (!confirm('منح الشارة ' + TIER_NAMES[t] + ' لـ ' + p.name + '؟')) return; b.disabled = true; await db.adminSetBadge(code, p.id, t, document.getElementById('mg_r').value.trim()); toast('تم المنح وأُرسل إشعار'); }
        else if (act === 'revoke') { if (!confirm('إزالة الشارة الممنوحة يدويًا؟')) return; b.disabled = true; await db.adminSetBadge(code, p.id, '', ''); toast('تمت الإزالة'); }
        else if (act === 'block') { var why3 = prompt('سحب كل شارات ' + p.name + ' (الرمادية والتلقائية واليدوية). اكتب السبب (يصل لمقدم الخدمة):', ''); if (why3 === null) return; b.disabled = true; await db.adminSetBadgeBlock(code, p.id, true, why3); toast('تم سحب الشارات وأُرسل إشعار'); }
        else if (act === 'unblock') { if (!confirm('إعادة شارات ' + p.name + ' حسب أعماله؟')) return; b.disabled = true; await db.adminSetBadgeBlock(code, p.id, false, ''); toast('تمت الإعادة'); }
        loadManageBadge(p);
        try { ov = await db.adminOverview(code); cn = await db.adminCounts(code); } catch (x) {}
      } catch (x) { b.disabled = false; fail(x); }
    };
  }

  async function provAction(a, p, btn) {
    if (!p) return;
    if (a === 'manage') return openManage(p);
    if (a === 'edit') return openProvForm(p);
    if (a === 'msg') return msgModal({ id: p.id, name: p.name, phone: p.whatsapp || p.phone, jobs: p.jobs || 0, verified: p.verified, username: p.username, email: p.email || '' });
    if (a === 'uname') {
      modal('<h3>اسم المستخدم لـ ' + esc(p.name) + '</h3><p class="note">للتعديل بعد تواصل مقدم الخدمة مع الدعم. لا يستهلك مرته الواحدة. رابطه: <span class="ltr">' + esc(appUrl()) + esc(p.username || '') + '</span></p>' +
        '<label class="field"><span>الاسم (حروف إنجليزية صغيرة وأرقام و _)</span><input id="un_v" class="ltr" maxlength="20" autocapitalize="none" value="' + esc(p.username || '') + '"></label>' +
        '<div class="row2 mt"><button class="btn ghost" id="un_x">إلغاء</button><button class="btn primary" id="un_ok">حفظ</button></div>');
      on('un_x', 'click', closeModal);
      on('un_ok', 'click', async function () {
        var v = document.getElementById('un_v').value.trim().toLowerCase();
        if (!/^[a-z][a-z0-9_]{2,19}$/.test(v)) return toast(U.errMsg(new Error('invalid_username')));
        try { await db.adminSetUsername(code, p.id, v); closeModal(); toast('تم تعديل اسم المستخدم'); refreshAll(); } catch (e) { closeModal(); fail(e); }
      });
      return;
    }
    if (a === 'pw') return openResetPw(p);
    if (a === 'verify') {
      if (p.verified) { try { await db.adminSetVerified(code, p.id, false); toast('أُلغي التوثيق'); refreshAll(); } catch (e) { fail(e); } return; }
      modal('<h3>توثيق ' + esc(p.name) + '</h3><p class="note">سجّل ما تحققت منه فقط. لا تحفظ صور الهوية، واحذفها من واتساب بعد التحقق.</p>' +
        '<label class="field"><span>نوع الوثيقة التي رأيتها</span><select id="vd"><option>بطاقة قومية</option><option>رخصة قيادة</option><option>جواز سفر</option><option>شهادة مهنية</option><option>تزكية من مقدم خدمة موثّق</option><option>معرفة شخصية</option></select></label>' +
        '<label class="field"><span>ملاحظة (اختياري)</span><input id="vn" maxlength="120" placeholder="مثال: صورة مع الهوية تطابقت"></label>' +
        '<div class="row2 mt"><button class="btn ghost" id="vx">إلغاء</button><button class="btn primary" id="vk">توثيق</button></div>');
      on('vx', 'click', closeModal);
      on('vk', 'click', async function () {
        var doc = document.getElementById('vd').value + ' · ' + new Date().toISOString().slice(0, 10) + (document.getElementById('vn').value.trim() ? ' · ' + document.getElementById('vn').value.trim() : '');
        try { await db.adminSetVerified(code, p.id, true, doc); closeModal(); toast('تم توثيق مقدم الخدمة ✔'); refreshAll(); } catch (e) { closeModal(); fail(e); }
      });
      return;
    }
    if (a === 'del') {
      modal('<h3>حذف مقدم الخدمة</h3><p>سيُحذف <b>' + esc(p.name) + '</b> وكل طلباته وتقييماته نهائيا. هذا لا يمكن التراجع عنه. يمكنك بدل ذلك <b>إيقافه</b>.</p><div class="row2 mt"><button class="btn ghost" id="dn">إلغاء</button><button class="btn danger" id="dy">نعم، احذف</button></div>');
      on('dn', 'click', closeModal);
      on('dy', 'click', async function () { try { await db.adminDeleteProvider(code, p.id); closeModal(); toast('تم الحذف'); refreshAll(); } catch (e) { fail(e); } });
      return;
    }
    if (a === 'banned') {
      var why = prompt('سبب الحظر (يظهر لمقدم الخدمة في صفحة الحظر):', 'مخالفة قوانين التطبيق'); if (why === null) return;
      btn.disabled = true;
      try { await db.adminBan(code, p.id, why.trim()); toast('تم الحظر'); refreshAll(); } catch (e) { btn.disabled = false; fail(e); }
      return;
    }
    if (a === 'unban') {
      var nt = prompt('رسالة تصل لمقدم الخدمة عند رفع الحظر (اختياري):', ''); if (nt === null) return;
      btn.disabled = true;
      try { await db.adminUnban(code, p.id, nt.trim()); toast('تم رفع الحظر'); refreshAll(); } catch (e) { btn.disabled = false; fail(e); }
      return;
    }
    if (a === 'dismiss') {
      btn.disabled = true;
      try { await db.adminDismissMatch(code, p.id); toast('تم التجاهل'); refreshAll(); } catch (e) { btn.disabled = false; fail(e); }
      return;
    }
    var names = { approved: 'اعتماد', rejected: 'رفض', suspended: 'إيقاف' };
    if ((a === 'rejected' || a === 'suspended') && !confirm(names[a] + ' ' + p.name + '؟')) return;
    btn.disabled = true;
    try { await db.adminSetStatus(code, p.id, a); toast('تم'); refreshAll(); } catch (e) { btn.disabled = false; fail(e); }
  }
  async function refreshAll() {
    try { ov = await db.adminOverview(code); } catch (e) {}
    if (mp && tab === 'providers') {
      var cur = rows[mp], np = null;
      try { var rs = await db.adminProviders(code, { q: cur ? cur.phone : '', status: '', service: '', city: '', limit: 10, offset: 0 }); np = (rs.items || []).filter(function (x) { return x.id === mp; })[0] || null; } catch (e) {}
      if (np) return openManage(np);
      mp = null; return viewProviders();
    }
    if (tab === 'providers') { shellKeep(); loadProviders(true); } else render(); }
  function shellKeep() { /* تحديث عدّاد الشريط فقط */
    var b = document.querySelector('.anav button[data-tab="providers"]'); if (!b || !ov) return;
    b.innerHTML = 'مقدمو الخدمة' + (ov.pending ? '<span class="cnt">' + ov.pending + '</span>' : '');
  }

  /* نموذج إضافة/تعديل مقدم خدمة */
  function openProvForm(p) {
    var isNew = !p, d = p || { services: [], radius: '10', from: '08:00', to: '20:00', state_id: '', city_id: '' }, services = (d.services || []).slice();
    modal('<h3>' + (isNew ? 'إضافة مقدم خدمة' : 'تعديل ' + esc(p.name)) + '</h3>' +
      '<label class="field"><span>الاسم الكامل</span><input id="f_nm" value="' + esc(d.name || '') + '"></label>' +
      U.photoHtml('f_ph_') + U.birthHtml('f_bd', d.birth_date, 'اختياري هنا. اكتب التاريخ الحقيقي كما في الوثيقة.') +
      '<label class="field"><span>رقم الهاتف</span><div class="phone-wrap"><b>' + SQ.COUNTRY.dial + '</b><input id="f_ph" class="ltr" inputmode="tel" value="' + esc(localPhone(d.phone)) + '" placeholder="' + SQ.COUNTRY.phoneHint + '"></div></label>' +
      '<label class="field"><span>البريد الإلكتروني (اختياري)</span><input id="f_em" class="ltr" type="email" value="' + esc(d.email || '') + '"></label>' +
      '<label class="field"><span>رقم الواتساب (اتركه فارغا إن كان نفس الهاتف)</span><div class="phone-wrap"><b>' + SQ.COUNTRY.dial + '</b><input id="f_wa" class="ltr" inputmode="tel" value="' + esc(d.whatsapp && d.whatsapp !== d.phone ? localPhone(d.whatsapp) : '') + '"></div></label>' +
      U.svcFieldHtml('f_sv') +
      '<div class="row2"><label class="field"><span>الولاية</span><select id="f_st">' + U.stateOptions(d.state_id) + '</select></label><label class="field"><span>المدينة</span><select id="f_ct">' + U.cityOptions(d.state_id, d.city_id) + '</select></label></div>' +
      '<label class="field"><span>الحي</span><input id="f_hd" value="' + esc(d.hood || '') + '"></label>' +
      '<div class="row2"><label class="field"><span>النطاق</span><select id="f_rd">' + [['5', '5 كم'], ['10', '10 كم'], ['20', '20 كم'], ['all', 'كل المدينة']].map(function (r) { return '<option value="' + r[0] + '"' + (String(d.radius) === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>الخبرة (سنة)</span><input id="f_ex" type="number" min="0" value="' + esc(d.experience == null ? '' : d.experience) + '"></label></div>' +
      '<label class="field"><span>وصف المهارة</span><textarea id="f_bio" maxlength="200">' + esc(d.bio || '') + '</textarea></label>' +
      '<div class="row2"><label class="field"><span>من الساعة</span><input id="f_fr" type="time" class="ltr" value="' + esc(d.from) + '"></label><label class="field"><span>إلى الساعة</span><input id="f_to" type="time" class="ltr" value="' + esc(d.to) + '"></label></div>' +
      '<label class="field"><span>ملاحظة خاصة بك (لا يراها مقدم الخدمة)</span><textarea id="f_nt" maxlength="500">' + esc(d.admin_note || '') + '</textarea></label>' +
      (isNew ? '<label class="field"><span>كلمة سر مؤقتة لمقدم الخدمة</span><div class="row2" style="gap:6px"><input id="f_pw" class="ltr" value="' + U.randomPassword() + '"><button type="button" class="btn ghost small" id="f_gen">🎲 جديدة</button></div><small>يغيرها بنفسه من ملفه الشخصي. يُنشأ حسابه معتمدا مباشرة.</small></label>' : '') +
      '<div class="row2"><button class="btn ghost" id="f_cancel">إلغاء</button><button class="btn primary" id="f_save">' + (isNew ? 'إنشاء الحساب' : 'حفظ') + '</button></div>');
    var photoSt = { name: d.name || '', photo: d.photo || '' };
    U.bindStateCity('f_st', 'f_ct'); U.bindSvcField('f_sv', services); U.bindPhoto('f_ph_', photoSt);
    on('f_gen', 'click', function () { document.getElementById('f_pw').value = U.randomPassword(); });
    on('f_cancel', 'click', closeModal);
    on('f_save', 'click', async function () {
      var g = function (id) { return document.getElementById(id).value; };
      var nm = g('f_nm').trim(), ph = SQ.util.normalizePhone(g('f_ph')), waRaw = g('f_wa').trim(), wa = waRaw ? SQ.util.normalizePhone(waRaw) : ph;
      var st = g('f_st'), ct = g('f_ct');
      if (nm.length < 3) return toast('اكتب الاسم الكامل');
      var be = U.birthErr(U.birthVal('f_bd'), false); if (be) return toast(be);
      if (!ph) return toast('رقم الهاتف غير صحيح');
      if (!wa) return toast('رقم الواتساب غير صحيح');
      if (!services.length) return toast('اختر خدمة واحدة على الأقل');
      if (!st || !ct) return toast('اختر الولاية والمدينة');
      if (g('f_ex') === '') return toast('اكتب الخبرة');
      var o = { email: g('f_em').trim(), name: nm, birth_date: U.birthVal('f_bd'), phone: ph, whatsapp: wa, services: services, state_id: st, city_id: ct, hood: g('f_hd').trim(), radius: g('f_rd'), experience: +g('f_ex'), price: 0, price_max: 0,
        bio: g('f_bio').trim(), photo: photoSt.photo, from: g('f_fr') || '08:00', to: g('f_to') || '20:00', admin_note: g('f_nt').trim() };
      var cc = SQ.findCity(ct).city;
      if (isNew || ct !== d.city_id) { o.lat = cc.lat; o.lng = cc.lng; }
      var b = document.getElementById('f_save'); b.disabled = true;
      try {
        if (isNew) {
          o.password = g('f_pw').trim();
          if (o.password.length < 6) { b.disabled = false; return toast('كلمة السر 6 أحرف على الأقل'); }
          await db.adminCreateProvider(code, o); showCreds(nm, ph, o.password, 'تم إنشاء الحساب ✅');
        } else { await db.adminUpdateProvider(code, p.id, o); closeModal(); toast('تم الحفظ'); }
        refreshAll();
      } catch (e) { b.disabled = false; fail(e); }
    });
  }

  function showCreds(name, phone, pw, title) {
    var msg = 'السلام عليكم ورحمة الله وبركاته أخي/أختي ' + name + ' 🌿\nمعك فريق *' + C.appName + '*. تم تجهيز حسابك واعتماده ✅\n\nالتطبيق: ' + appUrl() + '\nالهاتف: ' + phone + '\nكلمة السر: ' + pw + '\n\n🔐 يمكنك تغيير كلمة السر من ملفك الشخصي.\n💡 أضف صورتك ووصفا لمهارتك ليتقدم ترتيبك أمام الزبائن.' + SIGN;
    modal('<h3>' + esc(title) + '</h3><p>أرسل هذه البيانات لمقدم الخدمة ليدخل بها التطبيق (لن تظهر لك كلمة السر مرة ثانية):</p><div class="copybox">' + esc(phone) + '<br>' + esc(pw) + '</div>' +
      '<div class="btnrow"><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + SQ.util.digits(phone) + '?text=' + encodeURIComponent(msg) + '">إرسال عبر واتساب</a><button class="btn ghost" id="cp">نسخ</button></div><button class="btn primary mt" id="cok" style="width:100%">تم</button>');
    on('cp', 'click', function () { copyText(msg); }); on('cok', 'click', closeModal);
  }

  function openResetPw(p) {
    modal('<h3>كلمة سر جديدة لـ ' + esc(p.name) + '</h3><p class="note">سيُسجَّل خروجه من كل الأجهزة. أرسل له الكلمة الجديدة.</p>' +
      '<label class="field"><span>كلمة السر الجديدة</span><div class="row2" style="gap:6px"><input id="r_pw" class="ltr" value="' + U.randomPassword() + '"><button type="button" class="btn ghost small" id="r_gen">🎲 جديدة</button></div></label>' +
      '<div class="row2"><button class="btn ghost" id="r_cancel">إلغاء</button><button class="btn primary" id="r_save">حفظ</button></div>');
    on('r_gen', 'click', function () { document.getElementById('r_pw').value = U.randomPassword(); });
    on('r_cancel', 'click', closeModal);
    on('r_save', 'click', async function () {
      var pw = document.getElementById('r_pw').value.trim();
      if (pw.length < 6) return toast('كلمة السر 6 أحرف على الأقل');
      try { await db.adminResetPassword(code, p.id, pw); showCreds(p.name, p.phone, pw, 'تم تعيين كلمة السر ✅'); loadProviders(true); } catch (e) { fail(e); }
    });
  }

  /* نسخة كاملة: تنزّل كل جدول على دفعات صغيرة (الصور داخل الجداول) وتجمعها في ملف JSON واحد */
  async function fullBackup() {
    var btn = document.getElementById('c_full'), prog = document.getElementById('bk_prog');
    if (btn && btn.disabled) return;
    if (btn) btn.disabled = true;
    var say = function (m) { if (prog) prog.textContent = m; };
    try {
      var list = await db.adminBackupTables(code), out = { format: 'sabil-backup-1', created: new Date().toISOString(), tables: {} }, total = 0, done = 0;
      list.forEach(function (x) { total += x.n; });
      for (var i = 0; i < list.length; i++) {
        var x = list[i], rows = [], off = 0;
        while (off < x.n) {
          say('جارٍ تنزيل ' + x.t + ' (' + done + ' من ' + total + ')...');
          var part = await db.adminBackupRows(code, x.t, off, x.batch);
          if (!part || !part.length) break;
          rows = rows.concat(part); off += part.length; done += part.length;
        }
        /* تحقق: العدد المنزَّل يجب ألا يقل عن المتوقع، وإلا نخبر المدير بدل أن نسلّمه نسخة ناقصة بصمت */
        if (rows.length < x.n) throw new Error('جدول ' + x.t + ' ناقص (' + rows.length + ' من ' + x.n + ')، أعد المحاولة');
        out.tables[x.t] = rows;
      }
      out.counts = {}; Object.keys(out.tables).forEach(function (k) { out.counts[k] = out.tables[k].length; });
      var blob = new Blob([JSON.stringify(out)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'sabil-backup-' + fmtDate(Date.now()) + '.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      try { localStorage.setItem('sq_last_backup', String(Date.now())); } catch (e) {}
      say('تم: ' + done + ' سجل في ' + list.length + ' جدول (' + Math.round(blob.size / 1024) + ' ك.ب).');
      toast('تم تنزيل النسخة الكاملة');
    } catch (e) { say(''); fail(e); }
    if (btn) btn.disabled = false;
  }

  async function exportCsv(f) {
    var res;
    try { res = await db.adminProviders(code, { q: f.q || '', status: f.status || '', service: f.service || '', city: f.city || '', limit: 1000, offset: 0 }); } catch (e) { return fail(e); }
    var head = ['الاسم', 'الهاتف', 'الواتساب', 'الخدمات', 'الولاية', 'المدينة', 'الحي', 'الحالة', 'الخبرة', 'التقييم', 'عدد التقييمات', 'ناجحة', 'فاشلة', 'طلبات الأسبوع', 'إجمالي الطلبات', 'تاريخ التسجيل', 'ملاحظة'];
    var q = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var lines = [head.map(q).join(',')].concat(res.items.map(function (p) {
      return [p.name, p.phone, p.whatsapp, U.svcNames(p.services), SQ.stateName(p.state_id), SQ.cityName(p.city_id), p.hood, (STATUS[p.status] || [p.status])[0], p.experience, p.rating == null ? '' : p.rating, p.rating_n, p.ok, p.fail, p.requests_week, p.requests_total, fmtDate(p.created), p.admin_note].map(q).join(',');
    }));
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'sanayei-providers-' + fmtDate(Date.now()) + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    toast('تم تنزيل ' + res.items.length + ' سجل');
  }

  /* ---------- الطلبات ---------- */
  async function viewRequests() {
    shell('<div class="toolbar"><select id="rs"><option value="">كل الحالات</option>' + Object.keys(REQ).map(function (k) { return '<option value="' + k + '"' + (rf.status === k ? ' selected' : '') + '>' + REQ[k] + '</option>'; }).join('') + '</select></div><div id="rlist" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    on('rs', 'change', function () { rf.status = this.value; viewRequests(); });
    var list;
    try { list = await db.adminRequests(code, 100, rf.status); } catch (e) { return fail(e); }
    var el = document.getElementById('rlist'); if (!el) return;
    el.innerHTML = list.length ? list.map(function (r) {
      return '<div class="card"><div class="pname">' + esc(r.provider_name) + '</div><div class="psvc">' + esc(U.svc(r.service).icon + ' ' + U.svc(r.service).name) + ' · ' + esc(SQ.cityName(r.city_id) || '') + '</div><div class="meta"><span>' + ({ pending: '⏳ بانتظار الرد', accepted: '✅ قُبل', declined: '✋ اعتذر', expired: '⌛ انتهت المهلة', taken: '🔁 أُخذ', cancelled: '🚫 ألغاه الزبون' }[r.accept] || (r.channel === 'call' ? '📞 اتصال' : '💬 واتساب')) + (r.reply_secs != null ? ' · ردّ خلال ' + (r.reply_secs < 60 ? r.reply_secs + ' ث' : Math.round(r.reply_secs / 60) + ' د') : '') + '</span><span>' + pill(REQ[r.status] || r.status, r.status === 'done' ? '' : r.status === 'failed' ? 'bad' : 'warn') + '</span>' + (r.confirm === 'done' ? '<span>' + pill('مقدم الخدمة: نفّذ' + (r.amount ? ' · ' + Number(r.amount).toLocaleString('en') : ''), '') + '</span>' : r.confirm === 'not_done' ? '<span>' + pill('مقدم الخدمة: لم تتم', 'warn') + '</span>' : '') + '<span class="muted">' + U.timeAgo(r.ts) + '</span></div></div>';
    }).join('') : '<div class="empty"><div class="big">📋</div>لا توجد طلبات</div>';
  }

  /* ---------- دفعيات العمولة ---------- */
  async function viewPayments() {
    shell('<div id="paybox"><div class="spin">جاري التحميل...</div></div>');
    var list, cfg = {};
    var dueList = [];
    try { list = await db.adminCommissionLedger(code); cfg = await db.adminGetSettings(code); dueList = await db.adminCommissions(code, 'due'); } catch (e) { return fail(e); }
    var fx = +cfg.commission_fixed || 0, box = document.getElementById('paybox'); if (!box) return;
    var dueBy = {}; dueList.forEach(function (c) { var g = dueBy[c.provider_id] || (dueBy[c.provider_id] = { pid: c.provider_id, id: c.id, name: c.provider_name, phone: c.phone, n: 0, total: 0, svc: [] }); g.n++; g.total += +c.amount; g.svc.push(c.service); });
    var dueRows = Object.keys(dueBy).map(function (k) { return dueBy[k]; });
    var dueHtml = '<div class="card"><b>عمولات مستحقة بانتظار الاستلام</b><p class="note">تظهر لمقدم الخدمة كرسالة منك حتى تضغط «تم استلام المبلغ» بعد وصول التحويل.</p>' +
      (dueRows.length ? dueRows.map(function (g) { return '<div class="kv"><span><b>' + esc(g.name) + '</b> <small class="ltr muted">' + esc(g.phone) + '</small><br><small class="muted">' + g.n + ' خدمة · ' + esc(g.svc.slice(0, 3).join('، ')) + '</small></span><span><b>' + g.total.toLocaleString('en') + '</b> جنيه <button class="btn primary" style="padding:6px 10px" data-cp="' + g.id + '">✔ تم الاستلام</button> <button class="btn ghost" style="padding:6px 10px" data-rm="' + g.pid + '" title="يصل لمقدم الخدمة إشعار ورسالة تذكير">🔔 تذكير</button></span></div>'; }).join('') : '<p class="note">لا توجد عمولات مستحقة الآن ✓</p>') + '</div>';
    function due(x) { return x.owed != null ? +x.owed : x.jobs * fx; }
    var T = list.reduce(function (a, x) { a.d += due(x); a.p += x.paid; a.n += x.pay_count; return a; }, { d: 0, p: 0, n: 0 });
    box.innerHTML = dueHtml + '<div class="stats"><div class="stat"><b>' + T.d.toLocaleString('en') + '</b><small>المستحق</small></div><div class="stat"><b>' + T.p.toLocaleString('en') + '</b><small>المحصّل (' + T.n + ' دفعة)</small></div><div class="stat"><b>' + (T.d - T.p).toLocaleString('en') + '</b><small>المتبقي</small></div></div>' +
      '<p class="note">العمولة الحالية ' + fx.toLocaleString('en') + ' جنيه لكل خدمة مؤكدة من الطرفين، وتُطبّق على كل الأعمال السابقة. غيّرها من الإعدادات.</p>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>مقدم الخدمة</th><th>أعمال مؤكدة</th><th>المستحق</th><th>المدفوع</th><th>المتبقي</th><th>عدد الدفعات</th><th>آخر دفعة</th><th></th></tr></thead><tbody>' +
        list.map(function (x, i) {
          var rest = due(x) - x.paid;
          return '<tr><td><b>' + esc(x.name) + '</b><br><small class="ltr muted">' + esc(x.phone) + '</small></td><td>' + x.jobs + '</td><td>' + due(x).toLocaleString('en') + '</td><td>' + x.paid.toLocaleString('en') + '</td><td>' + (rest > 0 ? '<span class="dangertxt">' + rest.toLocaleString('en') + '</span>' + (fx > 0 ? '<br><small class="muted">' + Math.ceil(rest / fx) + ' خدمة بانتظار الدفع</small>' : '') : rest < 0 ? '<span class="muted">+' + (-rest).toLocaleString('en') + ' مقدم</span>' : '<span class="okc">مسدد</span>') + '</td><td>' + x.pay_count + '</td><td>' + (x.last_paid ? '<b>#' + x.last_seq + '</b> · ' + fmtDate(x.last_paid) + (x.last_note ? '<br><small class="muted">' + esc(x.last_note) + '</small>' : '') : '—') + '</td><td class="nw">' + '<button class="mini" data-pi="' + i + '" data-pa="add">+ دفعة</button>' + (x.pay_count > 0 ? ' <button class="mini" data-pi="' + i + '" data-pa="log">📋 الدفعات (' + x.pay_count + ')</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><div class="big">💰</div>لا توجد أعمال مؤكدة ولا دفعيات بعد</div>');
    box.onclick = async function (e) {
      var rm = e.target.closest('[data-rm]');
      if (rm) { if (!confirm('إرسال تذكير بالعمولة المستحقة لهذا مقدم الخدمة؟')) return; try { await db.adminRemindCommission(code, rm.getAttribute('data-rm')); toast('تم إرسال التذكير'); } catch (err) { toast(/remind_cooldown/.test(String(err && err.message || err)) ? 'أُرسل تذكير قبل أقل من 6 ساعات' : /nothing_due/.test(String(err && err.message || err)) ? 'لا توجد عمولة مستحقة' : U.errMsg(err)); } return; }
      var cp = e.target.closest('[data-cp]');
      if (cp) {
        var cid = cp.getAttribute('data-cp'), g = dueRows.filter(function (r) { return r.id === cid; })[0]; if (!g) return;
        modal('<h3>تأكيد استلام عمولة ' + esc(g.name) + '</h3><p class="note">تُسجَّل كدفعة جديدة لها رقمها وملاحظتها الخاصة، وتختفي رسالة العمولة من لدى مقدم الخدمة.</p>' +
          '<label class="field"><span>المبلغ المستلم (جنيه)</span><input id="cf_a" class="ltr" inputmode="numeric" value="' + Math.round(g.total) + '"></label>' +
          '<label class="field"><span>ملاحظة هذه الدفعة (مطلوبة): رقم العملية، بنكك... ولا تتكرر لنفس مقدم الخدمة</span><input id="cf_n" maxlength="100" placeholder="مثال: بنكك - عملية 123456"></label>' +
          '<div class="row2 mt"><button class="btn ghost" id="cf_x">إلغاء</button><button class="btn primary" id="cf_ok">تأكيد الاستلام</button></div>');
        on('cf_x', 'click', closeModal);
        on('cf_ok', 'click', async function () {
          var v = String(document.getElementById('cf_a').value).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, '');
          if (!v || +v <= 0) return toast('اكتب المبلغ');
          if (!document.getElementById('cf_n').value.trim()) return toast('اكتب ملاحظة هذه الدفعة (رقم العملية)');
          try { await db.adminAddPayment(code, g.pid, +v, document.getElementById('cf_n').value.trim()); await db.adminCommissionPaid(code, cid, true); closeModal(); toast('تم تأكيد الاستلام وتسجيل الدفعة'); viewPayments(); refreshCounts(); } catch (err) { closeModal(); fail(err); }
        });
        return;
      }
      var b = e.target.closest('[data-pa]'); if (!b) return; var x = list[+b.getAttribute('data-pi')];
      if (b.getAttribute('data-pa') === 'add') {
        modal('<h3>تسجيل دفعة من ' + esc(x.name) + '</h3><label class="field"><span>المبلغ (جنيه)</span><input id="pm_a" class="ltr" inputmode="numeric" value="' + (fx || '') + '"></label><label class="field"><span>ملاحظة هذه الدفعة (مطلوبة): رقم العملية، بنكك، كاش... ولا تتكرر لنفس مقدم الخدمة</span><input id="pm_n" maxlength="100" placeholder="مثال: بنكك - عملية 123456"></label><div class="row2 mt"><button class="btn ghost" id="pm_x">إلغاء</button><button class="btn primary" id="pm_ok">تسجيل</button></div>');
        on('pm_x', 'click', closeModal);
        on('pm_ok', 'click', async function () {
          var v = String(document.getElementById('pm_a').value).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, '');
          if (!v || +v <= 0) return toast('اكتب المبلغ');
          if (!document.getElementById('pm_n').value.trim()) return toast('اكتب ملاحظة هذه الدفعة (رقم العملية)');
          try { await db.adminAddPayment(code, x.provider_id, +v, document.getElementById('pm_n').value.trim()); closeModal(); toast('تم تسجيل الدفعة'); viewPayments(); } catch (err) { closeModal(); fail(err); }
        });
      } else {
        modal('<h3>دفعات ' + esc(x.name) + '</h3><p class="note">عدّل المبلغ أو الملاحظة، أو احذف الدفعة المسجّلة بالخطأ، حتى تبقى الأرقام والإحصائيات دقيقة.</p>' + (x.payments.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>رقم الدفعة</th><th>التاريخ</th><th>المبلغ</th><th>ملاحظة</th><th></th></tr></thead><tbody>' + x.payments.map(function (p, k) { return '<tr><td><b>#' + (p.seq || '') + '</b></td><td>' + fmtDate(p.ts) + '</td><td>' + Number(p.amount).toLocaleString('en') + '</td><td>' + esc(p.note || '') + '</td><td class="nw"><button class="mini" data-ed="' + k + '" title="تعديل">✏</button> <button class="mini" data-del="' + p.id + '" title="حذف">🗑</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="note">لا توجد دفعات.</p>') + '<div class="row2 mt"><button class="btn ghost" id="pl_x">إغلاق</button><button class="btn primary" id="pl_add">+ دفعة جديدة</button></div>');
        on('pl_add', 'click', function () { closeModal(); var pb = document.querySelector('[data-pa="add"][data-pi="' + b.getAttribute('data-pi') + '"]'); if (pb) pb.click(); });
        on('pl_x', 'click', closeModal);
        var mb = document.getElementById('modal'); mb.onclick = async function (ev) {
          var ed = ev.target.closest('[data-ed]');
          if (ed) {
            var pp = x.payments[+ed.getAttribute('data-ed')];
            modal('<h3>تعديل دفعة</h3><label class="field"><span>المبلغ (جنيه)</span><input id="pe_a" class="ltr" inputmode="numeric" value="' + Number(pp.amount) + '"></label><label class="field"><span>ملاحظة</span><input id="pe_n" maxlength="100" value="' + esc(pp.note || '') + '"></label><div class="row2 mt"><button class="btn ghost" id="pe_x">إلغاء</button><button class="btn primary" id="pe_ok">حفظ التعديل</button></div>');
            on('pe_x', 'click', closeModal);
            on('pe_ok', 'click', async function () {
              var v2 = String(document.getElementById('pe_a').value).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, '');
              if (!v2 || +v2 <= 0) return toast('اكتب المبلغ');
              if (!document.getElementById('pe_n').value.trim()) return toast('اكتب ملاحظة الدفعة');
              try { await db.adminUpdatePayment(code, pp.id, +v2, document.getElementById('pe_n').value.trim()); closeModal(); toast('تم تعديل الدفعة'); viewPayments(); } catch (err) { closeModal(); fail(err); }
            });
            return;
          }
          var dl = ev.target.closest('[data-del]'); if (!dl) return;
          if (!confirm('حذف هذه الدفعة نهائيًا؟')) return;
          try { await db.adminDeletePayment(code, dl.getAttribute('data-del')); closeModal(); toast('تم حذف الدفعة'); viewPayments(); } catch (err) { closeModal(); fail(err); }
        };
      }
    };
  }

  /* ---------- الطلبات المؤكدة من الطرفين ---------- */
  var cdays = 30;
  async function viewConfirmed() {
    shell('<div class="toolbar"><select id="cd">' + [7, 30, 90, 365].map(function (n) { return '<option value="' + n + '"' + (cdays === n ? ' selected' : '') + '>آخر ' + n + ' يوم</option>'; }).join('') + '</select></div><div id="clist"><div class="spin">جاري التحميل...</div></div>');
    on('cd', 'change', function () { cdays = +this.value; viewConfirmed(); });
    var list;
    try { list = await db.adminConfirmReport(code, cdays); } catch (e) { return fail(e); }
    var el = document.getElementById('clist'); if (!el) return;
    var cfg2 = {}; try { cfg2 = await db.adminGetSettings(code); } catch (e) {}
    function due(x) { return Math.round(x.both * (+cfg2.commission_fixed || 0) + x.amount * (+cfg2.commission_pct || 0) / 100); }
    var tot = list.reduce(function (a, x) { a.t += x.total; a.b += x.both; a.m += x.mismatch; a.s += x.amount; a.d += due(x); return a; }, { t: 0, b: 0, m: 0, s: 0, d: 0 });
    el.onclick = function (e) { var b = e.target.closest('[data-msg]'); if (!b) return; var x = list.filter(function (y) { return y.provider_id === b.getAttribute('data-msg'); })[0]; if (x) msgModal({ id: x.provider_id, name: x.name, phone: x.phone, jobs: x.both, verified: x.verified }); };
    el.innerHTML = '<div class="stats"><div class="stat"><b>' + tot.t + '</b><small>كل الطلبات</small></div><div class="stat"><b>' + tot.b + '</b><small>مؤكدة من الطرفين</small></div><div class="stat"><b>' + tot.m + '</b><small>غير متطابقة</small></div></div>' + ((+cfg2.commission_fixed > 0 || +cfg2.commission_pct > 0) ? '<div class="card"><div class="kv"><span>العمولة المستحقة (تقديرية)</span><b>' + tot.d.toLocaleString('en') + ' جنيه</b></div></div>' : '') +
      '<p class="note">المؤكد من الطرفين = قال الزبون "تمت الخدمة" وأكد مقدم الخدمة التنفيذ. المبلغ يصرّح به مقدم الخدمة، فاعتبره تقديريا. "غير متطابق" يحتاج مراجعتك.</p>' +
      '<div class="agrid">' + (list.length ? list.map(function (x) {
        return '<div class="card"><div class="pname">' + esc(x.name) + (x.verified ? ' ✓' : '') + '</div><div class="meta"><span>طلبات: ' + x.total + '</span><span>الزبائن: ' + x.client_done + '</span><span>مقدم الخدمة: ' + x.provider_done + '</span></div>' +
          '<div class="meta"><span>' + pill('مؤكدة: ' + x.both, x.both ? '' : 'warn') + '</span>' + (x.mismatch ? '<span>' + pill('غير متطابقة: ' + x.mismatch, 'bad') + '</span>' : '') + '<span class="muted">' + Number(x.amount).toLocaleString('en') + ' جنيه</span><button class="mini" data-msg="' + esc(x.provider_id) + '">✉️ رسالة</button>' + (due(x) ? '<span>' + pill('عمولة: ' + due(x).toLocaleString('en'), 'warn') + '</span>' : '') + '</div></div>';
      }).join('') : '<div class="empty"><div class="big">🤝</div>لا توجد بيانات في هذه الفترة</div>') + '</div>';
  }

  /* ---------- الخدمات ---------- */
  async function viewServices() {
    shell('<div class="toolbar"><button class="btn primary" id="addSv">➕ إضافة خدمة</button></div><p class="note" style="margin:-4px 0 12px">رتّب الخدمات بالأسهم، وعدّل الاسم والأيقونة، أو أخفِ الخدمة (لا تظهر للزبائن ولا في التسجيل). لا تُحذف إلا الخدمة التي لا يستخدمها أي مقدم خدمة. التغيير يظهر في التطبيق فورا.</p><div id="slist"><div class="spin">جاري التحميل...</div></div>');
    on('addSv', 'click', function () { openSvcForm(null); });
    var list;
    try { list = await db.adminServices(code); } catch (e) { return fail(e); }
    var el = document.getElementById('slist'); if (!el) return;
    var feat = list.filter(function (x) { return x.featured; }).sort(function (x, y) { return x.feat_order - y.feat_order; });
    var fhtml = '<div class="card" style="margin-bottom:14px"><b>⭐ الأكثر طلبًا (تظهر أولا في التطبيق والموقع)</b>' + (feat.length ? feat.map(function (s, i) {
      return '<div class="srv" style="margin-top:8px"><div><button class="mini" data-m="fup" data-id="' + s.id + '"' + (i === 0 ? ' disabled' : '') + '>▲</button><br><button class="mini" data-m="fdn" data-id="' + s.id + '"' + (i === feat.length - 1 ? ' disabled' : '') + '>▼</button></div><div class="si">' + esc(s.icon) + '</div><div class="nm"><b>' + esc(s.name) + '</b><small>' + esc(s.tag || 'بدون وسم') + (s.active ? '' : ' · مخفية') + '</small></div><button class="mini" data-m="unf" data-id="' + s.id + '" title="إزالة من المميزة">⭐✖</button></div>';
    }).join('') : '<p class="note">لا توجد خدمات مميزة. اضغط ☆ بجانب أي خدمة لإضافتها.</p>') + '</div>';
    el.innerHTML = fhtml + list.map(function (s, i) {
      return '<div class="srv ' + (s.active ? '' : 'off') + '"><div><button class="mini" data-m="up" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + '>▲</button><br><button class="mini" data-m="dn" data-i="' + i + '"' + (i === list.length - 1 ? ' disabled' : '') + '>▼</button></div>' +
        '<div class="si">' + esc(s.icon) + '</div><div class="nm"><b>' + esc(s.name) + '</b><small>' + esc(SQ.catOf(s).icon + ' ' + SQ.catOf(s).name) + ' · ' + s.providers + ' مقدم خدمة' + (s.active ? '' : ' · مخفية') + '</small></div>' +
        '<button class="mini" data-m="ft" data-i="' + i + '" title="مميزة">' + (s.featured ? '⭐' : '☆') + '</button><button class="mini" data-m="tg" data-i="' + i + '" title="' + (s.active ? 'إخفاء' : 'إظهار') + '">' + (s.active ? '👁' : '🚫') + '</button><button class="mini" data-m="ed" data-i="' + i + '" title="تعديل">✏️</button><button class="mini" data-m="del" data-i="' + i + '" title="حذف">🗑</button></div>';
    }).join('');
    el.onclick = async function (e) {
      var b = e.target.closest('[data-m]'); if (!b || b.disabled) return;
      var i = +b.getAttribute('data-i'), m = b.getAttribute('data-m'), s = list[i];
      try {
        if (m === 'fup' || m === 'fdn' || m === 'unf') {
          var ids = feat.map(function (x) { return x.id; }), id = b.getAttribute('data-id'), k = ids.indexOf(id);
          if (m === 'unf') { var f = list.filter(function (x) { return x.id === id; })[0]; await db.adminSaveService(code, f.id, f.name, f.icon, f.active, f.cat || SQ.catOf(f).id, false, null); }
          else { var j2 = m === 'fup' ? k - 1 : k + 1, tt = ids[k]; ids[k] = ids[j2]; ids[j2] = tt; await db.adminReorderFeatured(code, ids); }
          await SQ.refreshServices(); return viewServices();
        }
        if (m === 'ft') { await db.adminSaveService(code, s.id, s.name, s.icon, s.active, s.cat || SQ.catOf(s).id, !s.featured, null); await SQ.refreshServices(); return viewServices(); }
        if (m === 'up' || m === 'dn') {
          var j = m === 'up' ? i - 1 : i + 1, t = list[i]; list[i] = list[j]; list[j] = t;
          await db.adminReorderServices(code, list.map(function (x) { return x.id; })); await SQ.refreshServices(); viewServices();
        } else if (m === 'tg') { await db.adminSaveService(code, s.id, s.name, s.icon, !s.active, s.cat || SQ.catOf(s).id); await SQ.refreshServices(); viewServices(); }
        else if (m === 'ed') openSvcForm(s);
        else if (m === 'del') {
          modal('<h3>حذف الخدمة</h3><p>حذف <b>' + esc(s.name) + '</b> نهائيا؟' + (s.providers ? '<br><span class="dangertxt">يستخدمها ' + s.providers + ' مقدم خدمة، فلن يُسمح بالحذف. أخفِها بدل ذلك.</span>' : '') + '</p><div class="row2 mt"><button class="btn ghost" id="dn">إلغاء</button><button class="btn danger" id="dy">حذف</button></div>');
          on('dn', 'click', closeModal);
          on('dy', 'click', async function () { try { await db.adminDeleteService(code, s.id); closeModal(); await SQ.refreshServices(); toast('تم الحذف'); viewServices(); } catch (x) { closeModal(); fail(x); } });
        }
      } catch (x) { fail(x); }
    };
  }

  var EMO_LIB = {"🛠️ حرف وأدوات": ["🔧", "🔨", "🛠️", "⚙️", "🪛", "🪚", "🔩", "⛏️", "🪓", "📐", "📏", "🧰", "🪜", "🧲", "🔑", "🗝️", "🔒", "🚪", "🪟", "🧱", "🪣", "🧯", "🪤", "⚒️", "🔦", "🪝", "⛓️"], "⚡ كهرباء وطاقة": ["⚡", "🔌", "💡", "🔋", "🪫", "☀️", "🌞", "🌩️", "🔆", "🕯️", "🛢️", "⛽", "🏭", "🌬️", "🔥", "💧", "🚰", "🚿", "🛁", "🚽", "🌊", "⛲", "🧊", "❄️", "🌡️"], "📱 أجهزة وإلكترونيات": ["📱", "💻", "🖥️", "⌨️", "🖨️", "📺", "📹", "📷", "📡", "📶", "🎧", "🔊", "🎮", "🕹️", "📟", "☎️", "🔭", "⌚", "💾", "🖲️", "📻", "🛰️", "🎥", "📼", "🧮", "🔍"], "🏠 بيت ونظافة": ["🏠", "🏡", "🏢", "🛋️", "🛏️", "🪑", "🧹", "🧺", "🧼", "🧽", "🪠", "🧴", "🚪", "🪞", "🧻", "🪴", "🌿", "🌳", "🪁", "🧸", "🍽️", "🍳", "🥘", "🫧", "🗑️", "🪥", "🪒"], "🚗 نقل ومواصلات": ["🚗", "🚚", "🚛", "🚐", "🚌", "🏍️", "🚲", "🛵", "🚜", "✈️", "🚢", "⛵", "🛻", "🏎️", "🚑", "🚒", "🛞", "⛟", "📦", "📮", "🧳", "🗺️", "🧭"], "🎓 تعليم وكتب": ["🎓", "📚", "📖", "📝", "✏️", "🖊️", "🗣️", "👨‍🏫", "👩‍🏫", "🏫", "🧠", "🔬", "🧪", "🔢", "🔤", "🌍", "🕌", "📓", "📒", "🎒", "💯", "🏅", "🧑‍🎓", "🎨", "🎼"], "👗 شخصي وجمال": ["🧵", "🪡", "👗", "👔", "👕", "👖", "👞", "👜", "💈", "✂️", "💇", "💅", "💄", "🧖", "💍", "🕶️", "🧢", "👑", "🪮", "🧦", "🧥", "👚"], "🐑 حيوانات وطبيعة": ["🐑", "🐐", "🐄", "🐪", "🐎", "🐓", "🐕", "🐈", "🐟", "🐝", "🌾", "🌱", "🚜", "🥛", "🍯", "🌴", "🌵", "🪵", "⛺", "🏞️", "🦅", "🐢"], "🍞 طعام ومناسبات": ["🍞", "🥖", "🍰", "🎂", "🍗", "🥩", "🍕", "☕", "🫖", "🍉", "🍅", "🥕", "🧆", "🥙", "🍲", "🎉", "🎈", "🎁", "📸", "🎤", "🎵", "💐", "🕋", "🥁"], "🩺 صحة وأمان": ["🩺", "💊", "🩹", "🏥", "🧑‍⚕️", "🦷", "👓", "🦺", "🧯", "🚨", "🛡️", "👷", "🪖", "🦯", "♿", "🧬", "🩸", "💉", "🏋️", "🧘", "⛑️", "🔐"], "➕ متفرقات": ["➕", "⭐", "✨", "🔔", "📍", "📌", "✅", "🏆", "💼", "🧾", "💰", "💳", "🏦", "📊", "🤝", "📞", "✉️", "⏰", "🌐", "♻️", "🎯", "🧩", "🪙", "🔖"]};
  var TAGS = ['', 'الأكثر طلبًا', 'مقترحة', 'جديدة'];
  function openSvcForm(s) {
    var tabs = Object.keys(EMO_LIB);
    modal('<h3>' + (s ? 'تعديل الخدمة' : 'إضافة خدمة') + '</h3><label class="field"><span>اسم الخدمة</span><input id="s_nm" maxlength="40" value="' + esc(s ? s.name : '') + '"></label>' +
      '<label class="field"><span>الأيقونة (اكتب أو اختر)</span><input id="s_ic" maxlength="8" value="' + esc(s ? s.icon : '🔧') + '" style="font-size:24px;text-align:center"></label>' +
      '<input id="s_es" placeholder="🔍 ابحث في الأيقونات (اكتب اسم القسم)" style="width:100%;margin:6px 0;padding:8px;border:1px solid #cfd8e6;border-radius:10px">' +
      '<div class="emotabs" id="s_et" style="display:flex;gap:6px;overflow-x:auto;padding:4px 0">' + tabs.map(function (t, i) { return '<button type="button" class="mini" data-t="' + i + '" style="white-space:nowrap">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="emojis" id="s_eg" style="max-height:150px;overflow:auto"></div>' +
      '<label class="field"><span>التصنيف</span><select id="s_ct">' + SQ.CATEGORIES.map(function (c) { return '<option value="' + c.id + '"' + ((s ? (s.cat || SQ.catOf(s).id) : 'home') === c.id ? ' selected' : '') + '>' + c.icon + ' ' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="check"><input type="checkbox" id="s_ac"' + (!s || s.active ? ' checked' : '') + '> ظاهرة للزبائن وفي التسجيل</label>' +
      '<label class="check"><input type="checkbox" id="s_ft"' + (s && s.featured ? ' checked' : '') + '> ⭐ مميزة (تظهر أولا في قسم "الأكثر طلبًا")</label>' +
      '<label class="field"><span>وسم على البطاقة</span><select id="s_tg">' + TAGS.map(function (t) { return '<option value="' + t + '"' + ((s && s.tag || '') === t ? ' selected' : '') + '>' + (t || 'بدون وسم') + '</option>'; }).join('') + '</select></label>' +
      '<div class="row2"><button class="btn ghost" id="s_cancel">إلغاء</button><button class="btn primary" id="s_save">حفظ</button></div>');
    var eg = document.getElementById('s_eg');
    function showList(list) { eg.innerHTML = list.map(function (e) { return '<button type="button" data-e="' + e + '">' + e + '</button>'; }).join(''); }
    showList(EMO_LIB[tabs[0]]);
    document.getElementById('s_et').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { document.getElementById('s_es').value = ''; showList(EMO_LIB[tabs[+b.getAttribute('data-t')]]); } };
    document.getElementById('s_es').oninput = function () {
      var q = this.value.trim(); if (!q) return showList(EMO_LIB[tabs[0]]);
      var out = []; tabs.forEach(function (t) { if (t.indexOf(q) > -1) out = out.concat(EMO_LIB[t]); }); showList(out);
    };
    eg.onclick = function (e) { var b = e.target.closest('[data-e]'); if (b) document.getElementById('s_ic').value = b.getAttribute('data-e'); };
    on('s_cancel', 'click', closeModal);
    on('s_save', 'click', async function () {
      var nm = document.getElementById('s_nm').value.trim(), ic = document.getElementById('s_ic').value.trim() || '🔧';
      if (nm.length < 2) return toast('اكتب اسم الخدمة');
      try { await db.adminSaveService(code, s ? s.id : '', nm, ic, document.getElementById('s_ac').checked, document.getElementById('s_ct').value, document.getElementById('s_ft').checked, document.getElementById('s_tg').value); closeModal(); await SQ.refreshServices(); toast('تم الحفظ'); viewServices(); } catch (e) { fail(e); }
    });
  }

  /* ---------- البلاغات ---------- */
  var ISS = { new: ['جديد', 'warn'], review: ['قيد المراجعة', 'warn'], resolved: ['تم الحل', ''], rejected: ['مغلق', 'bad'] };
  async function viewIssues() {
    var closed = !!window.__issClosed;
    shell('<div style="margin-bottom:10px"><button class="btn ' + (closed ? 'ghost' : 'primary') + '" id="is_o">المفتوحة</button> <button class="btn ' + (closed ? 'primary' : 'ghost') + '" id="is_c">المحلولة والمغلقة</button></div><div id="islist" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    on('is_o', 'click', function () { window.__issClosed = false; viewIssues(); });
    on('is_c', 'click', function () { window.__issClosed = true; viewIssues(); });
    var rows;
    try { rows = await db.adminIssues(code, closed); } catch (e) { return fail(e); }
    var el = document.getElementById('islist'); if (!el) return;
    el.innerHTML = rows.length ? rows.map(function (r) {
      var u = /^https?:\/\//i.test(r.url) ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url) + '</a>' : esc(r.url);
      return '<div class="card"><div class="pname">' + esc(r.kind) + ' ' + pill(ISS[r.status][0], ISS[r.status][1]) + '</div>' +
        '<div class="psvc">من: <b>' + esc(r.reporter || '—') + '</b> (' + (r.reporter_kind === 'provider' ? 'مقدم خدمة' : 'حساب') + ') · ' + esc(r.email) + ' · ' + U.timeAgo(r.ts) + '</div>' +
        '<div class="psvc">المكان: ' + u + '</div><p style="white-space:pre-wrap;margin:8px 0">' + esc(r.descr) + '</p>' +
        '<select data-st="' + r.id + '">' + Object.keys(ISS).map(function (k) { return '<option value="' + k + '"' + (k === r.status ? ' selected' : '') + '>' + ISS[k][0] + '</option>'; }).join('') + '</select> ' +
        '<textarea data-nt="' + r.id + '" rows="5" maxlength="1500" placeholder="اكتب رسالة تصل لصاحب البلاغ بالبريد (اختياري، يمكن عدة أسطر)" style="width:100%;margin:6px 0;padding:10px;border:1px solid #cfd8e6;border-radius:10px;font:inherit;resize:vertical;min-height:110px">' + esc(r.note || '') + '</textarea>' +
        '<div class="btnrow"><button class="btn primary" data-sv="' + r.id + '">حفظ وإبلاغ صاحب البلاغ بالبريد</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">✔</div>لا توجد بلاغات</div>';
    el.onclick = async function (e) {
      var b = e.target.closest('[data-sv]'); if (!b) return; var id = b.getAttribute('data-sv'); b.disabled = true;
      try {
        await db.adminIssueSet(code, id, el.querySelector('[data-st="' + id + '"]').value, el.querySelector('[data-nt="' + id + '"]').value, true);
        toast('تم الحفظ وأُرسل البريد'); try { ov = await db.adminOverview(code); } catch (_) {} viewIssues();
      } catch (x) { b.disabled = false; fail(x); }
    };
  }

  var DSP = { pending: ['بانتظار القرار', 'warn'], accepted: ['مقبول', ''], rejected: ['مرفوض', 'bad'] };
  async function viewReceipts() {
    var st = window.__rcSt || 'pending';
    shell('<div style="margin-bottom:10px"><button class="btn ' + (st === 'pending' ? 'primary' : 'ghost') + '" id="rc_p">بانتظار المراجعة</button> <button class="btn ' + (st === 'all' ? 'primary' : 'ghost') + '" id="rc_a">السجل</button></div><div id="rclist" class="agrid"><div class="spin">جاري التحميل…</div></div>');
    on('rc_p', 'click', function () { window.__rcSt = 'pending'; viewReceipts(); });
    on('rc_a', 'click', function () { window.__rcSt = 'all'; viewReceipts(); });
    var rows;
    try { rows = await db.adminReceipts(code, st); } catch (e) { return fail(e); }
    var el = document.getElementById('rclist'); if (!el) return;
    var RS = { pending: ['بانتظار المراجعة', 'warn'], accepted: ['مقبول', 'ok'], rejected: ['مرفوض', 'bad'] };
    el.innerHTML = rows.length ? rows.map(function (r) {
      var d = RS[r.status] || [r.status, ''];
      return '<div class="card"><div class="pname">' + esc(r.name || '—') + ' ' + pill(d[0], d[1]) + '</div>' +
        '<div class="psvc">المبلغ: <b>' + esc(Math.round(+r.amount || 0).toLocaleString('en')) + '</b> جنيه · المستحق الآن: <b>' + esc(Math.round(+r.due || 0).toLocaleString('en')) + '</b></div>' +
        '<div class="psvc">رقم العملية: <b dir="ltr">' + esc(r.ref_no) + '</b> · ' + U.timeAgo(+r.ts) + ' · ' + esc(r.phone || '') + '</div>' +
        (r.status === 'pending' ? '<div id="ri_' + r.id + '"><button class="btn ghost" data-img="' + r.id + '">عرض الإيصال</button></div>' +
          '<input data-am="' + r.id + '" value="' + esc(Math.round(+r.amount || 0)) + '" inputmode="numeric" style="width:100%;margin:6px 0;padding:10px;border:1px solid #cfdcec;border-radius:10px" placeholder="المبلغ المعتمد">' +
          '<textarea data-nt="' + r.id + '" rows="2" maxlength="200" placeholder="ملاحظة للمزوّد (تظهر عند الرفض)" style="width:100%;margin:6px 0;padding:10px;border:1px solid #cfdcec;border-radius:10px"></textarea>' +
          '<div class="btnrow"><button class="btn primary" data-ok="' + r.id + '">قبول وتسوية العمولة</button><button class="btn ghost" data-no="' + r.id + '">رفض</button></div>' +
          '<div class="psvc" style="font-size:12px">تُحذف صورة الإيصال فور القرار.</div>'
          : (r.note ? '<div class="psvc">ملاحظة: ' + esc(r.note) + '</div>' : '')) + '</div>';
    }).join('') : '<div class="empty"><div class="big">✔</div>لا توجد إيصالات</div>';
    el.onclick = async function (e) {
      var im = e.target.closest('[data-img]');
      if (im) {
        var id0 = im.getAttribute('data-img'); im.disabled = true;
        try { var x = await db.adminReceiptImg(code, id0); document.getElementById('ri_' + id0).innerHTML = x ? '<img src="' + esc(x) + '" style="max-width:100%;border-radius:10px" alt="">' : '<div class="psvc">لا توجد صورة</div>'; }
        catch (z) { im.disabled = false; fail(z); }
        return;
      }
      var b = e.target.closest('[data-ok],[data-no]'); if (!b) return;
      var acc = b.hasAttribute('data-ok'), id = b.getAttribute(acc ? 'data-ok' : 'data-no'); b.disabled = true;
      var am = +((el.querySelector('[data-am="' + id + '"]') || {}).value || 0), nt = (el.querySelector('[data-nt="' + id + '"]') || {}).value || '';
      try {
        var n = await db.adminReceiptDecide(code, id, acc, am || null, nt);
        toast(acc ? 'سُوّيت ' + n + ' عمولة وحُذف الإيصال' : 'رُفض الإيصال وحُذف');
        try { cn = await db.adminCounts(code); } catch (_) {} viewReceipts();
      } catch (x) { b.disabled = false; fail(x); }
    };
  }
  async function viewDisputes() {
    var st = window.__dspSt || 'pending';
    shell('<div style="margin-bottom:10px"><button class="btn ' + (st === 'pending' ? 'primary' : 'ghost') + '" id="dp_p">بانتظار القرار</button> <button class="btn ' + (st === 'all' ? 'primary' : 'ghost') + '" id="dp_a">الكل</button></div><div id="dplist" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    on('dp_p', 'click', function () { window.__dspSt = 'pending'; viewDisputes(); });
    on('dp_a', 'click', function () { window.__dspSt = 'all'; viewDisputes(); });
    var rows;
    try { rows = await db.adminDisputes(code, st); } catch (e) { return fail(e); }
    var el = document.getElementById('dplist'); if (!el) return;
    var CS = { 'new': 'لم يؤكد', done: 'أكّد', failed: 'قال لم تنجح', not_agreed: 'قال لم نتفق' };
    el.innerHTML = rows.length ? rows.map(function (r) {
      var d = DSP[r.status] || [r.status, ''];
      return '<div class="card"><div class="pname">' + esc(r.provider || '—') + ' ' + pill(d[0], d[1]) + '</div>' +
        '<div class="psvc">الخدمة: <b>' + esc(r.service || '') + '</b> · الطلب: ' + U.timeAgo(new Date(r.req_created).getTime()) + (r.amount ? ' · المبلغ المذكور: ' + esc(r.amount) : '') + '</div>' +
        '<div class="psvc">الزبون: <b>' + esc(CS[r.client_status] || r.client_status) + '</b> · المزوّد: <b>' + (r.prov_confirm === 'done' ? 'أكّد الإنجاز' : esc(r.prov_confirm || '—')) + '</b></div>' +
        '<div class="psvc">واتساب المزوّد: ' + esc(r.whatsapp || r.phone || '—') + ' · ' + U.timeAgo(new Date(r.created).getTime()) + '</div>' +
        '<p style="white-space:pre-wrap;margin:8px 0;background:#F6FAFF;border-radius:10px;padding:10px">' + esc(r.reason) + '</p>' +
        (r.status === 'pending' ? '<textarea data-nt="' + r.id + '" rows="2" maxlength="300" placeholder="ملاحظة تصل للمزوّد (اختياري)" style="width:100%;margin:6px 0;padding:10px;border:1px solid #cfdcec;border-radius:10px"></textarea>' +
          '<div class="btnrow"><button class="btn primary" data-ok="' + r.id + '">احتساب الخدمة (قبول)</button><button class="btn ghost" data-no="' + r.id + '">رفض الاعتراض</button></div>'
          : (r.admin_note ? '<div class="psvc">ملاحظة الإدارة: ' + esc(r.admin_note) + '</div>' : '')) + '</div>';
    }).join('') : '<div class="empty"><div class="big">✔</div>لا توجد اعتراضات</div>';
    el.onclick = async function (e) {
      var b = e.target.closest('[data-ok],[data-no]'); if (!b) return;
      var acc = b.hasAttribute('data-ok'), id = b.getAttribute(acc ? 'data-ok' : 'data-no'); b.disabled = true;
      try {
        await db.adminDisputeDecide(code, id, acc, (el.querySelector('[data-nt="' + id + '"]') || {}).value || '');
        toast(acc ? 'احتُسبت الخدمة وأُبلغ المزوّد' : 'رُفض الاعتراض وأُبلغ المزوّد');
        try { cn = await db.adminCounts(code); } catch (_) {} viewDisputes();
      } catch (x) { b.disabled = false; fail(x); }
    };
  }

  async function viewReports() {
    shell('<div id="rpcnt"></div><div id="rplist" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    var reps, cnts = [];
    try { reps = await db.adminReports(code); } catch (e) { return fail(e); }
    try { cnts = await db.adminReportCounts(code); } catch (e) { cnts = []; }
    var ce = document.getElementById('rpcnt');
    if (ce) {
      ce.innerHTML = '<div class="card"><b>عدد البلاغات لكل مقدم خدمة</b><p class="note">يشمل كل البلاغات (المفتوحة والمحلولة). إن وصلك بلاغ من «مشاكل التطبيق» عن مقدم خدمة محدد وتأكدت أنه هو، اضغط «➕ بلاغ» لزيادة عدّاده يدويًا.</p>' +
        (cnts.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>مقدم الخدمة</th><th>الإجمالي</th><th>مفتوحة</th><th>محلولة</th><th>يدوية</th><th>آخر بلاغ</th><th></th></tr></thead><tbody>' + cnts.map(function (c) {
          return '<tr><td><b>' + esc(c.name) + '</b> ' + pill((STATUS[c.status] || ['—'])[0], c.status === 'approved' ? '' : 'bad') + '<br><small class="ltr muted">' + esc(c.phone) + '</small></td><td><b>' + c.total + '</b></td><td>' + c.open + '</td><td>' + c.resolved + '</td><td>' + c.manual + '</td><td>' + U.timeAgo(c.last_ts) + '</td><td><button class="btn ghost" data-addrep="' + c.provider_id + '">➕ بلاغ</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="note">لا توجد بلاغات مسجّلة بعد.</p>') +
        '<div class="mt"><button class="btn ghost" id="rp_pick">➕ إضافة بلاغ يدوي لمقدم خدمة آخر</button></div></div>';
      ce.onclick = async function (e) {
        var b = e.target.closest('[data-addrep]'); if (!b) return;
        var note = prompt('ملاحظة البلاغ اليدوي (اختياري):', ''); if (note === null) return;
        b.disabled = true;
        try { await db.adminAddReport(code, b.getAttribute('data-addrep'), note); toast('زاد عدّاد البلاغات'); render(); } catch (x) { b.disabled = false; fail(x); }
      };
      on('rp_pick', 'click', async function () {
        var q = prompt('رقم هاتف مقدم الخدمة (أو جزء من اسمه):', ''); if (!q) return;
        try {
          var res = await db.adminProviders(code, { q: q, status: '', service: '', city: '', limit: 5, offset: 0 });
          var items = (res && res.items) || [];
          if (items.length !== 1) return toast(items.length ? 'يوجد أكثر من نتيجة، اكتب الرقم كاملًا' : 'لم نجد مقدم خدمة بهذه البيانات');
          if (!confirm('إضافة بلاغ يدوي على: ' + items[0].name + '؟')) return;
          await db.adminAddReport(code, items[0].id, ''); toast('زاد عدّاد البلاغات'); render();
        } catch (x) { fail(x); }
      });
    }
    var el = document.getElementById('rplist'); if (!el) return;
    var grp = {}, order = [];
    reps.forEach(function (r) { var k = r.provider_id + '|' + r.rk; if (!grp[k]) { grp[k] = []; order.push(k); } grp[k].push(r); });
    el.innerHTML = order.length ? order.map(function (k) {
      var g = grp[k], r = g[0], n = g.length, ids = g.map(function (x) { return x.id; }).join(',');
      return '<div class="card"><div class="pname">' + esc(r.provider_name) + ' ' + pill((STATUS[r.provider_status] || ['—'])[0], r.provider_status === 'approved' ? '' : 'bad') + (n > 1 ? ' ' + pill(n + ' بلاغات من نفس الجهاز', 'warn') : '') + '</div>' +
        '<div class="psvc">المبلّغ: ' + (r.reporter ? esc(r.reporter) : 'زائر بلا حساب') + ' · آخر بلاغ ' + U.timeAgo(r.ts) + '</div>' +
        (n > 1 ? '<details style="margin:6px 0"><summary class="note" style="cursor:pointer">عرض الأسباب (' + n + ')</summary>' + g.map(function (x) { return '<div class="psvc">• ' + esc(x.reason) + ' · ' + U.timeAgo(x.ts) + '</div>'; }).join('') + '</details>' : '<div class="psvc">السبب: ' + esc(r.reason) + '</div>') +
        '<div class="btnrow">' + (r.provider_status === 'approved' ? '<button class="btn danger" data-act="suspend" data-id="' + r.provider_id + '">⛔ إيقاف مقدم الخدمة</button>' : '') + '<button class="btn ghost" data-act="resolve" data-ids="' + ids + '">✔ تم الحل' + (n > 1 ? ' للكل (' + n + ')' : '') + '</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">✔</div>لا توجد بلاغات</div>';
    el.onclick = async function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return; b.disabled = true;
      try {
        if (b.getAttribute('data-act') === 'resolve') await db.adminResolveReports(code, b.getAttribute('data-ids').split(','));
        else await db.adminSetStatus(code, b.getAttribute('data-id'), 'suspended');
        toast('تم'); render();
      } catch (x) { b.disabled = false; fail(x); }
    };
  }


  /* ---------- النشاط والإحصاءات (أرقام فقط، بلا أسماء) ---------- */
  var actSort = { k: 'c7', dir: -1 };
  async function viewActivity() {
    shell('<div id="acbox"><div class="spin">جاري التحميل...</div></div>');
    var d;
    try { d = await db.adminActivity(code); } catch (e) { return fail(e); }
    var box = document.getElementById('acbox'); if (!box) return; if (!d) { box.innerHTML = '<div class="empty">لا توجد بيانات</div>'; return; }
    var nf = function (v) { return Number(v || 0).toLocaleString('en'); };
    function tile(t, a, b, c) { return '<div class="card" style="flex:1;min-width:150px"><b>' + t + '</b><div style="display:flex;gap:14px;margin-top:6px;text-align:center"><div><div style="font-size:22px;font-weight:800">' + nf(a) + '</div><small class="muted">اليوم</small></div><div><div style="font-size:22px;font-weight:800">' + nf(b) + '</div><small class="muted">7 أيام</small></div><div><div style="font-size:22px;font-weight:800">' + nf(c) + '</div><small class="muted">30 يومًا</small></div></div></div>'; }
    var mx = Math.max.apply(null, d.series.map(function (x) { return Math.max(x.clients, x.providers); }).concat([1]));
    var bars = d.series.map(function (x) {
      return '<div style="flex:1;text-align:center;min-width:0"><div style="height:90px;display:flex;align-items:flex-end;justify-content:center;gap:2px"><div title="زبائن ' + x.clients + '" style="width:42%;background:#2B8CF0;border-radius:3px 3px 0 0;height:' + Math.round(x.clients / mx * 90) + 'px"></div><div title="مقدمو خدمة ' + x.providers + '" style="width:42%;background:#FF8A00;border-radius:3px 3px 0 0;height:' + Math.round(x.providers / mx * 90) + 'px"></div></div><small class="muted" style="font-size:10px">' + esc(x.day.slice(8)) + '</small></div>';
    }).join('');
    var COLS = [['city', 'المدينة'], ['c1', 'زبائن اليوم'], ['c7', 'زبائن 7 أيام'], ['c30', 'زبائن 30 يومًا'], ['p1', 'مقدمو خدمة اليوم'], ['p7', 'مقدمو خدمة 7 أيام'], ['p30', 'مقدمو خدمة 30 يومًا'], ['pt', 'مقدمو الخدمة المسجّلون']];
    function cityLabel(c) { return c ? (SQ.cityName(c) || c) : 'غير محدد'; }
    function table() {
      var rows = d.cities.slice().sort(function (a, b) {
        if (actSort.k === 'city') return actSort.dir * cityLabel(a.city).localeCompare(cityLabel(b.city), 'ar');
        return actSort.dir * ((a[actSort.k] || 0) - (b[actSort.k] || 0)) || cityLabel(a.city).localeCompare(cityLabel(b.city), 'ar');
      });
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + COLS.map(function (c) { return '<th data-sk="' + c[0] + '" style="cursor:pointer;white-space:nowrap">' + c[1] + (actSort.k === c[0] ? (actSort.dir < 0 ? ' ▼' : ' ▲') : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><td><b>' + esc(cityLabel(r.city)) + '</b></td>' + COLS.slice(1).map(function (c) { return '<td>' + nf(r[c[0]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    box.innerHTML = '<div class="card"><b>النشاط والإحصاءات</b><p class="note">أرقام مجمّعة فقط بلا أسماء ولا بيانات شخصية، لمعرفة أداء الخدمة. «النشط» هو من فتح التطبيق أو الموقع في ذلك اليوم (يُحسب مرة واحدة لكل جهاز). إحصاء الزبائن يبدأ من تاريخ نشر هذا التحديث، ويكتمل مع تحديث التطبيق عند المستخدمين. مدينة الزبون هي المدينة التي اختارها أو حدّدها GPS في التطبيق (وإن لم يحدّد فتظهر «غير محدد»).</p></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' + tile('زبائن نشطون', d.clients.d1, d.clients.d7, d.clients.d30) + tile('مقدمو خدمة نشطون (من ' + nf(d.providers.total) + ' مسجّل)', d.providers.d1, d.providers.d7, d.providers.d30) + '</div>' +
      '<div class="card"><b>الزبائن النشطون خلال 7 أيام حسب المنصة</b><div style="margin-top:6px">📱 التطبيق: <b>' + nf(d.src.app) + '</b> · 🌐 الموقع: <b>' + nf(d.src.web) + '</b></div></div>' +
      '<div class="card"><b>آخر 14 يومًا</b> <small class="muted">(<span style="color:#2B8CF0">■</span> زبائن · <span style="color:#FF8A00">■</span> مقدمو خدمة)</small><div style="display:flex;gap:3px;margin-top:8px;direction:ltr">' + bars + '</div></div>' +
      '<div class="card"><b>حسب المدينة</b> <small class="muted">(اضغط على عنوان العمود للفرز)</small><div id="actbl" style="margin-top:6px">' + table() + '</div></div>';
    document.getElementById('actbl').onclick = function (e) {
      var th = e.target.closest('[data-sk]'); if (!th) return; var k = th.getAttribute('data-sk');
      actSort = { k: k, dir: actSort.k === k ? -actSort.dir : (k === 'city' ? 1 : -1) };
      document.getElementById('actbl').innerHTML = table();
    };
  }

  /* ---------- طلبات تغيير الاسم ---------- */
  async function viewNameChg() {
    shell('<div id="nclist" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    var rows;
    var crows = [];
    try { rows = await db.adminNameChanges(code); } catch (e) { return fail(e); }
    try { crows = await db.adminContactChanges(code); } catch (e) { crows = []; }
    var el = document.getElementById('nclist'); if (!el) return;
    var ST = { pending: ['بانتظار الرد', 'warn'], accepted: ['مقبول ✅', ''], rejected: ['مرفوض ❌', 'bad'] };
    el.innerHTML = rows.length ? rows.map(function (r) {
      return '<div class="card"><div class="pname">' + esc(r.old_name) + ' ← <b>' + esc(r.new_name) + '</b> ' + pill(ST[r.status][0], ST[r.status][1]) + '</div>' +
        '<div class="psvc">السبب: ' + esc(r.reason) + ' · <span class="ltr">' + esc(r.phone) + '</span> · ' + U.timeAgo(r.ts) + (r.admin_note ? ' · ردّك: ' + esc(r.admin_note) : '') + '</div>' +
        (r.status === 'pending' ? '<div class="btnrow"><button class="btn primary" data-nc="ok" data-id="' + r.id + '">✅ قبول</button><button class="btn danger" data-nc="no" data-id="' + r.id + '">❌ رفض</button></div>' : '') + '</div>';
    }).join('') : '<div class="empty"><div class="big">✔</div>لا توجد طلبات تغيير اسم</div>';
    el.innerHTML += '<div class="card"><b>طلبات تغيير الواتساب والبريد وتاريخ الميلاد</b></div>' + (crows.length ? crows.map(function (r) {
      var K = r.kind === 'email' ? 'البريد' : (r.kind === 'birth' ? 'تاريخ الميلاد' : 'الواتساب');
      return '<div class="card"><div class="pname">' + K + ': <span class="ltr">' + esc(r.old_value || '—') + '</span> ← <b class="ltr">' + esc(r.new_value) + '</b> ' + pill(ST[r.status][0], ST[r.status][1]) + '</div>' +
        '<div class="psvc">' + esc(r.name) + ' · السبب: ' + esc(r.reason) + ' · <span class="ltr">' + esc(r.phone) + '</span> · ' + U.timeAgo(r.ts) + (r.admin_note ? ' · ردّك: ' + esc(r.admin_note) : '') + '</div>' +
        (r.status === 'pending' ? '<div class="btnrow"><button class="btn primary" data-cc="ok" data-id="' + r.id + '">✅ قبول</button><button class="btn danger" data-cc="no" data-id="' + r.id + '">❌ رفض</button></div>' : '') + '</div>';
    }).join('') : '<div class="empty">لا توجد طلبات</div>');
    el.onclick = async function (e) {
      var cb = e.target.closest('[data-cc]');
      if (cb) {
        var ok = cb.getAttribute('data-cc') === 'ok';
        var nt = prompt(ok ? 'رسالة تصل لمقدم الخدمة (اختياري):' : 'سبب الرفض (يصل لمقدم الخدمة):', ''); if (nt === null) return;
        cb.disabled = true;
        try { await db.adminDecideContactChange(code, cb.getAttribute('data-id'), ok, nt); toast(ok ? 'تم القبول وتحديث البيانات' : 'تم الرفض'); render(); } catch (er) { fail(er); }
        return;
      }
      var b = e.target.closest('[data-nc]'); if (!b) return;
      var acc = b.getAttribute('data-nc') === 'ok';
      var note = prompt(acc ? 'رسالة تهنئة تصل لمقدم الخدمة (اختياري):' : 'سبب الرفض (يصل لمقدم الخدمة):', acc ? 'مبروك، تم تغيير اسمك.' : ''); if (note === null) return;
      b.disabled = true;
      try { await db.adminDecideNameChange(code, b.getAttribute('data-id'), acc, note); toast(acc ? 'تم القبول وأُرسلت الرسالة' : 'تم الرفض وأُرسلت الرسالة'); render(); } catch (x) { b.disabled = false; fail(x); }
    };
  }

  /* ===== إشعار مسابقة/ترويج: نص + بطاقات منصات (الرابط مخفي خلف البطاقة) ===== */
  var PROMO_P = [
    ['facebook', 'فيسبوك', 'linear-gradient(135deg,#1877F2,#0B5BD3)', 'https://www.facebook.com/...'],
    ['instagram', 'إنستغرام', 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)', 'https://www.instagram.com/...'],
    ['tiktok', 'تيك توك', 'linear-gradient(135deg,#25F4EE,#111,#FE2C55)', 'https://www.tiktok.com/@...'],
    ['x', 'X', 'linear-gradient(135deg,#1b1b1b,#000)', 'https://x.com/...'],
    ['youtube', 'يوتيوب', 'linear-gradient(135deg,#FF0000,#B80000)', 'https://www.youtube.com/...'],
    ['telegram', 'تيليجرام', 'linear-gradient(135deg,#2AABEE,#1C93D6)', 'https://t.me/...'],
    ['whatsapp', 'واتساب', 'linear-gradient(135deg,#25D366,#128C7E)', 'https://wa.me/... أو https://chat.whatsapp.com/...'],
    ['play', 'Google Play', 'linear-gradient(135deg,#00C26E,#0A7AFF)', 'https://play.google.com/store/apps/details?id=...'],
    ['apk', 'تحميل التطبيق (صفحة التحديث)', 'linear-gradient(135deg,#FF9F1C,#E4572E)', 'https://saqapp.net/sahla/update'],
    ['link', 'رابط آخر', 'linear-gradient(135deg,#5B6F8C,#2B3C57)', 'https://...']
  ];
  function promoMem(k, v) { try { if (v === undefined) return localStorage.getItem('sq_promo_' + k) || ''; localStorage.setItem('sq_promo_' + k, v); } catch (e) { return ''; } }
  async function viewPromo() {
    shell('<div class="card"><b>إشعار مسابقة أو ترويج</b><p class="note">يصل لكل من ثبّت التطبيق كإشعار على الهاتف، ويظهر لمقدمي الخدمة في جرس الرسائل. الروابط لا تظهر نصًا أبدًا، بل خلف بطاقات المنصات.</p>' +
      '<label class="field"><span>العنوان</span><input id="pr_t" maxlength="100" placeholder="🎁 مسابقة سبيل الكبرى"></label>' +
      '<label class="field"><span>نص الرسالة (بدون روابط)</span><textarea id="pr_b" rows="4" maxlength="500" placeholder="شارك في المسابقة على صفحتنا واربح..."></textarea></label>' +
      '<b style="display:block;margin:10px 0 4px">المنصات التي تظهر بطاقاتها (اختر واحدة أو أكثر)</b>' +
      PROMO_P.map(function (p) {
        return '<div class="kv" style="display:block;border:1px solid #dce8f5;border-radius:12px;padding:10px;margin:8px 0"><label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" data-pc="' + p[0] + '" style="width:20px;height:20px"><span style="background:' + p[2] + ';color:#fff;border-radius:8px;padding:3px 12px;font-weight:700">' + p[1] + '</span></label>' +
          '<div data-pbox="' + p[0] + '" style="display:none;margin-top:8px"><input class="ltr" data-pu="' + p[0] + '" placeholder="' + esc(p[3]) + '" maxlength="300" value="' + esc(promoMem(p[0])) + '"><input data-pl="' + p[0] + '" maxlength="24" placeholder="كلمة تحت اسم المنصة (اختياري) مثل: صفحة المسابقة" style="margin-top:6px"></div></div>';
      }).join('') +
      '<label class="field"><span>عرضها عند فتح التطبيق</span><select id="pr_pop"><option value="0">لا، فقط في الإشعار والرسائل</option><option value="24">نافذة عند فتح التطبيق لمدة 24 ساعة</option><option value="72">نافذة لمدة 3 أيام</option><option value="168">نافذة لمدة 7 أيام</option><option value="720">نافذة لمدة 30 يومًا</option></select></label>' +
      '<b style="display:block;margin:10px 0 4px">معاينة</b><div id="pr_pv"></div>' +
      '<button class="btn primary" id="pr_send" style="width:100%;margin-top:12px">🎁 إرسال للجميع</button></div>' +
      '<div class="card"><b>آخر الإشعارات الترويجية</b><div id="pr_list"><div class="spin">جاري التحميل...</div></div></div>');
    function chosen() {
      return PROMO_P.filter(function (p) { return document.querySelector('[data-pc="' + p[0] + '"]').checked; }).map(function (p) {
        return { p: p[0], u: document.querySelector('[data-pu="' + p[0] + '"]').value.trim(), l: document.querySelector('[data-pl="' + p[0] + '"]').value.trim() };
      });
    }
    function preview() {
      var ch = chosen(), t = document.getElementById('pr_t').value.trim(), b = document.getElementById('pr_b').value.trim();
      PROMO_P.forEach(function (p) { document.querySelector('[data-pbox="' + p[0] + '"]').style.display = document.querySelector('[data-pc="' + p[0] + '"]').checked ? '' : 'none'; });
      var bg = {}; PROMO_P.forEach(function (p) { bg[p[0]] = [p[1], p[2]]; });
      document.getElementById('pr_pv').innerHTML = '<div style="max-width:380px;border-radius:18px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.18);background:#fff"><div style="background:linear-gradient(135deg,#2B8CF0,#0F3A68);color:#fff;padding:14px;font-weight:800">' + esc(t || 'عنوان الإشعار') + '</div><div style="padding:14px"><div style="line-height:1.9;white-space:pre-wrap">' + esc(b || 'نص الرسالة...') + '</div>' +
        (ch.length ? '<div style="text-align:center;font-weight:800;color:#0F3A68;margin:14px 0 8px">☝️ اضغط للانتقال</div><div style="display:flex;flex-wrap:wrap;gap:8px">' + ch.map(function (c) { return '<div style="flex:1 1 ' + (ch.length > 1 ? '45%' : '100%') + ';background:' + bg[c.p][1] + ';color:#fff;border-radius:12px;padding:10px 12px"><b>' + bg[c.p][0] + '</b><div style="font-size:11px;opacity:.9">' + esc(c.l || '') + '</div></div>'; }).join('') + '</div>' : '') + '</div></div>';
    }
    ['pr_t', 'pr_b'].forEach(function (id) { on(id, 'input', preview); });
    document.querySelectorAll('[data-pc]').forEach(function (x) { x.onchange = preview; });
    document.querySelectorAll('[data-pl]').forEach(function (x) { x.oninput = preview; });
    preview();
    async function loadList() {
      var el = document.getElementById('pr_list'); if (!el) return;
      try {
        var rows = await db.adminPromos(code);
        el.innerHTML = rows.length ? rows.map(function (r) { return '<div class="kv"><span><b>' + esc(r.title) + '</b><br><small class="muted">' + U.timeAgo(r.ts) + ' · ' + r.nlinks + ' بطاقة' + (r.popup ? ' · <span style="color:#1FA463">النافذة فعّالة</span>' : '') + '</small></span>' + (r.popup ? '<button class="btn ghost" data-ps="' + r.id + '" style="width:auto;padding:6px 12px">إيقاف النافذة</button>' : '') + '</div>'; }).join('') : '<p class="note">لا توجد إشعارات ترويجية بعد.</p>';
      } catch (e) { el.innerHTML = '<p class="note">تعذر التحميل</p>'; }
    }
    document.getElementById('pr_list').onclick = async function (e) {
      var b = e.target.closest('[data-ps]'); if (!b) return;
      b.disabled = true;
      try { await db.adminPromoStop(code, b.getAttribute('data-ps')); toast('أُوقفت النافذة'); loadList(); } catch (x) { fail(x); }
    };
    loadList();
    on('pr_send', 'click', async function () {
      var t = document.getElementById('pr_t').value.trim(), b = document.getElementById('pr_b').value.trim(), ch = chosen();
      if (!t) return toast('اكتب عنوانا للإشعار');
      if (/(https?:\/\/|www\.)/i.test(t + ' ' + b)) return toast('لا تكتب روابط داخل النص، ضعها في خانات المنصات');
      for (var i = 0; i < ch.length; i++) if (!/^https:\/\//i.test(ch[i].u)) return toast('رابط ' + PROMO_P.filter(function (p) { return p[0] === ch[i].p; })[0][1] + ' يجب أن يبدأ بـ https://');
      if (!confirm('إرسال هذا الإشعار لجميع مستخدمي التطبيق؟')) return;
      var btn = document.getElementById('pr_send'); btn.disabled = true;
      try {
        await db.adminSendPromo(code, t, b, ch, +document.getElementById('pr_pop').value);
        ch.forEach(function (c) { promoMem(c.p, c.u); });
        toast('تم الإرسال للجميع'); document.getElementById('pr_t').value = ''; document.getElementById('pr_b').value = ''; preview(); loadList();
      } catch (e) {
        var m = String((e && e.message) || e);
        toast(/bad_link/.test(m) ? 'رابط غير مقبول: يجب أن يكون https وبنطاق المنصة نفسها' : /no_links_in_text/.test(m) ? 'لا روابط داخل النص' : /too_many/.test(m) ? 'الحد الأقصى 6 بطاقات' : 'تعذر الإرسال');
      }
      btn.disabled = false;
    });
  }

  async function openPendingBadges() {
    var rows;
    try { rows = await db.adminBadges(code, 'pending', ''); } catch (e) { return fail(e); }
    modal('<h3>شارات رمادية بانتظار موافقتك</h3>' + (rows.length ? rows.map(function (r) {
      return '<div class="kv"><span><b>' + esc(r.name) + '</b><br><small class="muted">' + esc(r.phone) + ' · اكتمال الملف ' + r.pct + '%</small></span><span><button class="btn primary" style="padding:6px 10px" data-bok="' + r.id + '">✔</button> <button class="btn danger" style="padding:6px 10px" data-bno="' + r.id + '">✖</button></span></div>';
    }).join('') : '<p class="note">لا توجد طلبات الآن ✓</p>') + '<button class="btn ghost mt" id="pb_x" style="width:100%">إغلاق</button>');
    on('pb_x', 'click', closeModal);
    document.getElementById('modal').onclick = async function (e) {
      var ok = e.target.closest('[data-bok]'), no = e.target.closest('[data-bno]');
      try {
        if (ok) await db.adminBadgeDecide(code, ok.getAttribute('data-bok'), true, '');
        else if (no) { var note = prompt('سبب الرفض (يصل لمقدم الخدمة):', ''); if (note === null) return; await db.adminBadgeDecide(code, no.getAttribute('data-bno'), false, note); }
        else return;
        closeModal(); toast('تم'); render();
      } catch (x) { fail(x); }
    };
  }

  /* ---------- الشارات ---------- */
  var TIER_NAMES = { '': 'بدون', gray: 'رمادية', green: 'خضراء', blue: 'زرقاء', gold: 'ذهبية' };
  var GRAY = { none: 'لم يكتمل الملف', pending: 'بانتظار الموافقة', doc_requested: 'بانتظار رفع الوثيقة', doc_sent: 'وثيقة للمراجعة', approved: 'معتمدة (موثّق)', rejected: 'مرفوضة' };
  var DOCT = { passport: 'جواز سفر', national_id: 'رقم وطني', license: 'رخصة قيادة', birth_cert: 'شهادة ميلاد' };
  async function viewBadges() {
    shell('<div class="card"><b>الشارات</b><p class="note">الرمادية: تُطلب الوثيقة من مقدم الخدمة تلقائيًا عند اكتمال ملفه 100%، وعليك مراجعة وثيقته هنا (قبول أو رفض). الخضراء 5 معاملات ناجحة، الزرقاء 25، الذهبية 100 (تلقائية). ويمكنك منح أي شارة يدويًا، مثلًا مكافأة لمن أبلغ عن خطأ أو اقترح ميزة.</p>' +
      '<div class="btnrow"><button class="btn ' + (bf.filter === 'docs' ? 'primary' : 'ghost') + '" data-f="docs">وثائق للمراجعة' + (cn.badges ? ' (' + cn.badges + ')' : '') + '</button><button class="btn ' + (bf.filter === 'requested' ? 'primary' : 'ghost') + '" data-f="requested">بانتظار رفع الوثيقة</button><button class="btn ' + (bf.filter === 'manual' ? 'primary' : 'ghost') + '" data-f="manual">الممنوحة يدويًا</button><button class="btn ' + (bf.filter === 'blocked' ? 'primary' : 'ghost') + '" data-f="blocked">الشارات المسحوبة</button></div>' +
      '<div style="display:flex;gap:8px;align-items:flex-end;margin-top:8px"><label class="field" style="flex:1;min-width:0;margin:0"><span style="white-space:nowrap">بحث بالاسم أو الهاتف</span><input id="bq" value="' + esc(bf.q) + '" style="width:100%"></label><button class="btn ghost" id="bqgo" style="flex:none;width:auto;padding:10px 18px">بحث</button></div></div>' +
      '<div id="bl" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    U.each('[data-f]', function (b) { b.addEventListener('click', function () { bf.filter = b.getAttribute('data-f'); bf.q = ''; viewBadges(); }); });
    on('bqgo', 'click', function () { bf.q = document.getElementById('bq').value.trim(); bf.filter = bf.q ? 'all' : bf.filter; viewBadges(); });
    var rows;
    try { rows = await db.adminBadges(code, bf.filter, bf.q); } catch (e) { return fail(e); }
    var el = document.getElementById('bl'); if (!el) return;
    el.innerHTML = rows.length ? rows.map(function (r) {
      return '<div class="card"><div class="pname">' + esc(r.name) + ' ' + pill('الشارة: ' + TIER_NAMES[r.tier || ''], r.tier ? '' : 'bad') + ' ' + (r.blocked ? pill('الشارات مسحوبة', 'bad') + ' ' : '') + (r.gray_status === 'pending' || r.gray_status === 'doc_sent' ? pill('بانتظارك', 'warn') : '') + '</div>' +
        '<div class="psvc">' + esc(r.phone) + ' · ' + esc(SQ.cityName(r.city_id) || r.city_id || '') + ' · أعمال مؤكدة: ' + r.jobs + ' · اكتمال الملف ' + r.pct + '% · الرمادية: ' + GRAY[r.gray_status] + (r.manual ? ' · منح يدوي: ' + TIER_NAMES[r.manual] + (r.reason ? ' (' + esc(r.reason) + ')' : '') : '') + '</div>' +
        (r.gray_status === 'pending' ? '<div class="btnrow"><button class="btn primary" data-act="req" data-id="' + r.id + '">📄 طلب وثيقة التوثيق</button><button class="btn ghost" data-act="ok" data-id="' + r.id + '">اعتماد مباشر بدون وثيقة</button><button class="btn danger" data-act="no" data-id="' + r.id + '">✖ رفض</button></div>' : '') +
        (r.gray_status === 'doc_requested' ? '<div class="btnrow"><button class="btn ghost" data-act="req" data-id="' + r.id + '">إعادة إرسال الطلب</button></div>' : '') +
        (r.gray_status === 'doc_sent' ? '<div class="btnrow"><button class="btn primary" data-act="view" data-id="' + r.id + '">👁 فتح الوثيقة للمراجعة</button></div><div id="dv_' + r.id + '"></div>' : '') +
        '<div class="row2" style="margin-top:8px"><label class="field"><span>منح يدوي</span><select data-t="' + r.id + '">' + ['gray', 'green', 'blue', 'gold'].map(function (k) { return '<option value="' + k + '">' + TIER_NAMES[k] + '</option>'; }).join('') + '</select></label><label class="field"><span>السبب (يصل لمقدم الخدمة)</span><input data-r="' + r.id + '" maxlength="200" placeholder="مثال: أبلغ عن خطأ في التطبيق"></label></div>' +
        '<div class="btnrow"><button class="btn primary" data-act="grant" data-id="' + r.id + '">🏅 منح</button>' + (r.manual ? '<button class="btn ghost" data-act="revoke" data-id="' + r.id + '">إزالة المنح اليدوي</button>' : '') + (r.blocked ? '<button class="btn primary" data-act="unblock" data-id="' + r.id + '">↩ إعادة الشارات</button>' : '<button class="btn danger" data-act="block" data-id="' + r.id + '">⛔ سحب كل الشارات (عقوبة)</button>') + '</div></div>';
    }).join('') : '<div class="empty"><div class="big">🏅</div>لا توجد نتائج</div>';
    el.onclick = async function (e) {
      var zi = e.target.closest('[data-zoom]');
      if (zi) { var zo = zi.getAttribute('data-zoom') === '2'; zi.setAttribute('data-zoom', zo ? '1' : '2'); zi.style.maxHeight = zo ? '340px' : 'none'; zi.style.cursor = zo ? 'zoom-in' : 'zoom-out'; return; }
      var b = e.target.closest('[data-act]'); if (!b) return; var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
      try {
        if (act === 'ok') { b.disabled = true; await db.adminBadgeDecide(code, id, true, ''); toast('تم الاعتماد وأُرسل إشعار تهنئة'); }
        else if (act === 'no') { var note = prompt('سبب الرفض (يصل لمقدم الخدمة):', ''); if (note === null) return; b.disabled = true; await db.adminBadgeDecide(code, id, false, note); toast('تم الرفض'); }
        else if (act === 'req') { b.disabled = true; await db.adminVerifyRequest(code, id); toast('أُرسل طلب الوثيقة لمقدم الخدمة'); }
        else if (act === 'view') {
          var d = await db.adminVerifyDocImg(code, id), box = document.getElementById('dv_' + id);
          if (!d || !d.img) { toast('لا توجد صورة'); return; }
          var age = ''; if (d.birth_date) { var bd = new Date(d.birth_date), nw = new Date(); var ag = nw.getFullYear() - bd.getFullYear(); if (nw < new Date(nw.getFullYear(), bd.getMonth(), bd.getDate())) ag--; age = ' (العمر ' + ag + ' سنة)'; }
          var up = d.uploaded ? new Date(d.uploaded).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : '';
          var REASONS = ['الصورة غير واضحة', 'البيانات في الوثيقة لا تطابق الحساب', 'الوثيقة منتهية أو غير مقبولة', 'الصورة مقصوصة أو ناقصة'];
          box.innerHTML = '<div style="border:1px solid #cfe0f5;background:#f4f9ff;border-radius:12px;padding:10px;margin-top:8px"><div style="display:flex;gap:12px;align-items:center">' +
            (d.photo ? '<img src="' + esc(d.photo) + '" alt="" style="width:84px;height:84px;border-radius:12px;object-fit:cover;flex:none">' : '<div style="width:84px;height:84px;border-radius:12px;background:#dfe9f6;flex:none"></div>') +
            '<div style="min-width:0;line-height:1.9"><b style="font-size:17px">' + esc(d.name || '') + '</b><br>🎂 ' + (d.birth_date ? esc(d.birth_date) + age : '<span style="color:#c0392b">لم يُسجّل تاريخ الميلاد</span>') + '<br>📞 <span dir="ltr">' + esc(d.phone || '') + '</span> · 📍 ' + esc(SQ.cityName(d.city_id) || '') + '<br>🪪 ' + esc(DOCT[d.doc_type] || d.doc_type) + (up ? ' · رُفعت ' + esc(up) : '') + '</div></div>' +
            '<p class="note" style="margin:8px 0 4px">قارن الاسم وتاريخ الميلاد مع ما في الوثيقة. اضغط الصورة لتكبيرها.</p>' +
            '<img data-zoom="1" src="' + esc(d.img) + '" style="width:100%;max-height:340px;object-fit:contain;background:#000;border-radius:8px;cursor:zoom-in"></div>' +
            '<div class="btnrow"><button class="btn primary" data-act="vok" data-id="' + id + '" style="flex:1">✔ قبول وتوثيق (وتُحذف الصورة)</button></div>' +
            '<p class="note" style="margin:8px 0 4px">رفض بضغطة واحدة (يصل السبب لمقدم الخدمة وتُحذف الصورة):</p><div class="btnrow">' + REASONS.map(function (t) { return '<button class="btn danger" data-act="vno" data-id="' + id + '" data-why="' + esc(t) + '">✖ ' + esc(t) + '</button>'; }).join('') + '<button class="btn ghost" data-act="vno" data-id="' + id + '" data-why="">✖ سبب آخر…</button></div>';
          return;
        }
        else if (act === 'vok') { b.disabled = true; await db.adminVerifyDecide(code, id, true, ''); toast('تم التوثيق وحُذفت الصورة'); }
        else if (act === 'vno') { var n2 = b.getAttribute('data-why'); if (!n2) { n2 = prompt('سبب الرفض (يصل لمقدم الخدمة):', ''); if (n2 === null || !n2.trim()) return; } b.disabled = true; await db.adminVerifyDecide(code, id, false, n2); toast('تم الرفض وحُذفت الصورة'); }
        else if (act === 'grant') {
          var t = document.querySelector('[data-t="' + id + '"]').value, why = document.querySelector('[data-r="' + id + '"]').value.trim();
          if (!confirm('منح الشارة ' + TIER_NAMES[t] + ' لهذا مقدم الخدمة؟')) return; b.disabled = true; await db.adminSetBadge(code, id, t, why); toast('تم المنح وأُرسل إشعار');
        } else if (act === 'revoke') { if (!confirm('إزالة الشارة الممنوحة يدويًا؟')) return; b.disabled = true; await db.adminSetBadge(code, id, '', ''); toast('تمت الإزالة'); }
        else if (act === 'block') { var why2 = prompt('سحب كل شارات هذا الحساب (الرمادية والتلقائية واليدوية). اكتب السبب (يصل لمقدم الخدمة):', ''); if (why2 === null) return; b.disabled = true; await db.adminSetBadgeBlock(code, id, true, why2); toast('تم سحب الشارات وأُرسل إشعار'); }
        else if (act === 'unblock') { if (!confirm('إعادة شارات هذا الحساب حسب أعماله؟')) return; b.disabled = true; await db.adminSetBadgeBlock(code, id, false, ''); toast('تمت الإعادة'); }
        render();
      } catch (x) { b.disabled = false; fail(x); }
    };
  }

  /* ---------- الخدمات المقترحة من مقدمي الخدمة ---------- */
  var cf = { status: 'pending' };
  async function viewCustom() {
    shell('<div class="card"><b>خدمات يقترحها مقدمي الخدمة</b><p class="note">وافق لتصبح خدمة دائمة تظهر للجميع (يمكنك تعديل الاسم والأيقونة)، أو اربطها بخدمة موجودة، أو ارفض مع اقتراح بديل يصل لمقدم الخدمة.</p><div class="btnrow"><button class="btn ' + (cf.status === 'pending' ? 'primary' : 'ghost') + '" data-s="pending">بانتظار القرار' + (cn.custom ? ' (' + cn.custom + ')' : '') + '</button><button class="btn ' + (cf.status === 'all' ? 'primary' : 'ghost') + '" data-s="all">الكل</button></div></div><div id="cl" class="agrid"><div class="spin">جاري التحميل...</div></div>');
    U.each('[data-s]', function (b) { b.addEventListener('click', function () { cf.status = b.getAttribute('data-s'); viewCustom(); }); });
    var rows, svcs = [];
    try { rows = await db.adminCustomServices(code, cf.status); svcs = (await db.adminServices(code)) || []; } catch (e) { return fail(e); }
    var el = document.getElementById('cl'); if (!el) return;
    var opts = '<option value="">— خدمة جديدة —</option>' + svcs.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc((s.icon || '') + ' ' + s.name) + '</option>'; }).join('');
    var ST = { pending: ['بانتظار القرار', 'warn'], approved: ['تمت الموافقة', ''], rejected: ['مرفوضة', 'bad'] };
    el.innerHTML = rows.length ? rows.map(function (r) {
      var st = ST[r.status] || ['', ''];
      return '<div class="card"><div class="pname">' + esc(r.name) + ' ' + pill(st[0], st[1]) + '</div><div class="psvc">من: ' + esc(r.provider) + ' · ' + esc(r.phone) + ' · ' + esc(SQ.cityName(r.city_id) || '') + (r.note ? '<br>وصفه: ' + esc(r.note) : '') + (r.admin_note ? '<br>ملاحظتك: ' + esc(r.admin_note) : '') + (r.suggest ? '<br>اقتراحك: ' + esc(r.suggest) : '') + '</div>' +
        (r.status === 'pending' ? '<div class="row2"><label class="field"><span>اسم الخدمة النهائي</span><input data-n="' + r.id + '" value="' + esc(r.name) + '" maxlength="40"></label><label class="field"><span>أيقونة (إيموجي)</span><input data-i="' + r.id + '" value="🔧" maxlength="4"></label></div>' +
          '<label class="field"><span>أو اربطها بخدمة موجودة</span><select data-e="' + r.id + '">' + opts + '</select></label>' +
          '<div class="row2"><label class="field"><span>ملاحظة لمقدم الخدمة (اختياري)</span><input data-m="' + r.id + '" maxlength="200"></label><label class="field"><span>خدمة بديلة نقترحها (عند الرفض)</span><input data-g="' + r.id + '" maxlength="100"></label></div>' +
          '<div class="btnrow"><button class="btn primary" data-act="ap" data-id="' + r.id + '">✔ موافقة</button><button class="btn danger" data-act="rj" data-id="' + r.id + '">✖ رفض</button></div>' : '') + '</div>';
    }).join('') : '<div class="empty"><div class="big">🛠</div>لا توجد اقتراحات</div>';
    el.onclick = async function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return; var id = b.getAttribute('data-id'), q = function (k) { var x = document.querySelector('[data-' + k + '="' + id + '"]'); return x ? x.value.trim() : ''; };
      var act = b.getAttribute('data-act'); b.disabled = true;
      try {
        if (act === 'ap') await db.adminDecideCustom(code, id, { action: 'approve', name: q('n'), icon: q('i'), existing: q('e'), note: q('m') });
        else await db.adminDecideCustom(code, id, { action: 'reject', note: q('m'), suggest: q('g') });
        toast('تم، وأُرسل إشعار لمقدم الخدمة'); render();
      } catch (x) { b.disabled = false; fail(x); }
    };
  }

  /* ---------- الحظر والطعون ---------- */
  async function viewBans() {
    shell('<div id="banbox"><div class="spin">جاري التحميل...</div></div>');
    var d;
    try { d = await db.adminBans(code); } catch (e) { return fail(e); }
    var box = document.getElementById('banbox'); if (!box) return;
    var kinds = { mistake: 'حظر بالخطأ', regret: 'يقرّ ويلتزم', pay: 'سيسدّد العمولة', other: 'سبب آخر' };
    var pend = d.appeals.filter(function (a) { return a.status === 'pending'; });
    box.innerHTML =
      '<div class="card"><b>طعون بانتظار القرار (' + pend.length + ')</b>' + (d.appeals.length ? d.appeals.map(function (a, i) {
        return '<div class="kv" style="display:block;border-top:1px solid #eee;padding:10px 0"><b>' + esc(a.name) + '</b> <small class="ltr muted">' + esc(a.phone) + '</small> ' + pill(a.status === 'pending' ? 'بانتظار القرار' : (a.status === 'accepted' ? 'قُبل' : 'رُفض'), a.status === 'pending' ? 'warn' : (a.status === 'accepted' ? '' : 'bad')) +
          '<br><small class="muted">' + esc(kinds[a.kind] || a.kind || '') + ' · ' + U.timeAgo(a.ts) + (a.reason ? ' · سبب الحظر: ' + esc(a.reason) : '') + (+a.due > 0 ? ' · <span class="dangertxt">عمولة غير مسددة ' + Number(a.due).toLocaleString('en') + '</span>' : '') + '</small>' +
          '<p class="note">' + esc(a.body) + '</p>' + (a.note ? '<p class="note">ردّنا: ' + esc(a.note) + '</p>' : '') +
          (a.status === 'pending' ? '<div class="btnrow"><button class="btn primary" data-ap="1" data-i="' + i + '">♻ قبول واستعادة الحساب</button><button class="btn danger" data-ap="0" data-i="' + i + '">✖ رفض الطعن</button></div>' : '') + '</div>';
      }).join('') : '<p class="note">لا توجد طعون.</p>') + '</div>' +
      '<div class="card"><b>تطابقات مع محظورين (' + d.matches.length + ')</b><p class="note">متقدمون جدد يتطابق اسمهم وتاريخ ميلادهم مع شخص محظور. تحقق ثم احظر أو تجاهل.</p>' + (d.matches.length ? d.matches.map(function (m, i) {
        return '<div class="kv" style="display:block;border-top:1px solid #eee;padding:10px 0"><b>' + esc(m.name) + '</b> <small class="ltr muted">' + esc(m.phone) + '</small> ' + pill((STATUS[m.status] || ['—'])[0], m.status === 'approved' ? '' : 'warn') +
          '<br><small class="muted">يتطابق مع المحظور: <b>' + esc(m.ban_name) + '</b> (<span class="ltr">' + esc(m.ban_phone) + '</span>) · ميلاد ' + esc(String(m.birth_date || '')) + (m.ban_reason ? ' · ' + esc(m.ban_reason) : '') + '</small>' +
          '<div class="btnrow"><button class="btn danger" data-mt="ban" data-i="' + i + '">🚫 حظر</button><button class="btn ghost" data-mt="ok" data-i="' + i + '">تجاهل (ليس نفس الشخص)</button></div></div>';
      }).join('') : '<p class="note">لا توجد تطابقات ✓</p>') + '</div>' +
      '<div class="card"><b>المحظورون (' + d.banned.length + ')</b><p class="note">أرقامهم وبريدهم مرفوضة عند التسجيل أو التعديل، حتى لو حذفوا حسابهم.</p>' + (d.banned.length ? d.banned.map(function (b, i) {
        return '<div class="kv" style="display:block;border-top:1px solid #eee;padding:10px 0"><b>' + esc(b.name) + '</b> <small class="ltr muted">' + esc(b.phone) + (b.email ? ' · ' + esc(b.email) : '') + '</small><br><small class="muted">ميلاد ' + esc(String(b.birth_date || '—')) + ' · ' + U.timeAgo(b.ts) + (b.reason ? ' · ' + esc(b.reason) : '') + (+b.due > 0 ? ' · <span class="dangertxt">عمولة غير مسددة ' + Number(b.due).toLocaleString('en') + '</span>' : '') + (b.exists ? '' : ' · الحساب محذوف') + '</small>' +
          (b.exists ? '<div class="btnrow"><button class="btn primary" data-bn="' + i + '">♻ رفع الحظر</button></div>' : '') + '</div>';
      }).join('') : '<p class="note">لا يوجد محظورون.</p>') + '</div>';
    box.onclick = async function (e) {
      var t = e.target.closest('button'); if (!t) return;
      try {
        if (t.hasAttribute('data-ap')) {
          var a = pend[+t.getAttribute('data-i')] || d.appeals[+t.getAttribute('data-i')], acc = t.getAttribute('data-ap') === '1';
          var nt = prompt(acc ? 'رسالة لمقدم الخدمة عند الاستعادة (اختياري):' : 'سبب الرفض (يظهر لمقدم الخدمة):', ''); if (nt === null) return;
          await db.adminAppealDecide(code, a.id, acc, nt.trim()); toast(acc ? 'تمت استعادة الحساب' : 'تم رفض الطعن');
        } else if (t.hasAttribute('data-mt')) {
          var m = d.matches[+t.getAttribute('data-i')];
          if (t.getAttribute('data-mt') === 'ban') { var why = prompt('سبب الحظر:', 'تحايل بعد الحظر'); if (why === null) return; await db.adminBan(code, m.id, why.trim()); toast('تم الحظر'); }
          else { await db.adminDismissMatch(code, m.id); toast('تم التجاهل'); }
        } else if (t.hasAttribute('data-bn')) {
          var b = d.banned[+t.getAttribute('data-bn')]; var n2 = prompt('رسالة لمقدم الخدمة عند رفع الحظر (اختياري):', ''); if (n2 === null) return;
          await db.adminUnban(code, b.provider_id, n2.trim()); toast('تم رفع الحظر');
        } else return;
        viewBans();
      } catch (err) { fail(err); }
    };
  }

  /* ---------- الإعدادات ---------- */
  var PAY_DEF = [['bankak', 'بنكك'], ['fawry', 'فوري'], ['ocash', 'أوكاش'], ['mashreq', 'المشرق'], ['sahl', 'ساهل']];
  function payRows(cfg) {
    var cur = (cfg && cfg.pay_methods) || [], by = {};
    cur.forEach(function (m) { by[m.id] = m; });
    return PAY_DEF.map(function (d) {
      var m = by[d[0]] || {};
      return '<div class="paym" data-pid="' + d[0] + '"><label class="kv" style="cursor:pointer"><b>' + d[1] + '</b><input type="checkbox" class="pm_on"' + (m.on ? ' checked' : '') + ' style="width:auto"></label>' +
        '<div class="row2"><label class="field"><span>رقم الحساب</span><input class="ltr pm_no" maxlength="40" value="' + esc(m.account_no || '') + '"></label><label class="field"><span>اسم صاحب الحساب</span><input class="pm_nm" maxlength="60" value="' + esc(m.account_name || '') + '"></label></div></div>';
    }).join('');
  }
  async function viewSettings() {
    var cfg = {};
    try { cfg = await db.adminGetSettings(code); } catch (e) { return fail(e); }
    var ads = {}; try { ads = await db.adminGetAds(code); } catch (e) {}
    var bn = { on: false, items: [] }; try { bn = await db.adminBanners(code); } catch (e) {}
    var hideEmpty = false; try { hideEmpty = await db.adminGetHideEmpty(code); } catch (e) {}
    var closedSet = String(cfg.closed_states || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    shell('<div class="agrid"><div class="card"><b>بيانات الدعم</b><p class="note">تظهر لمقدم الخدمةة والزبائن في زر "تواصل مع الدعم".</p>' +
      '<label class="field"><span>واتساب الدعم (بصيغة دولية بدون +)</span><input id="c_wa" class="ltr" inputmode="tel" placeholder="249912345678" value="' + esc(cfg.support_whatsapp || '') + '"></label>' +
      '<label class="field"><span>بريد الدعم</span><input id="c_em" class="ltr" type="email" value="' + esc(cfg.support_email || '') + '"></label><button class="btn primary" id="c_save" style="width:100%">حفظ</button></div>' +
      '<div class="card"><b>الفترة المجانية للعمولة</b>' + (function () { var fu = +cfg.commission_free_until || 0; return fu > Date.now() ? '<p class="note" style="color:#1E9E5A;font-weight:700">العمولة متوقفة الآن. تعود تلقائيًا بتاريخ ' + new Date(fu).toLocaleDateString('en-GB') + '.</p>' : '<p class="note">العمولة مفعّلة حاليًا. ابدأ فترة مجانية لتشجيع الناس: لا تُحتسب عمولة على أي خدمة في هذه الفترة، وتعود تلقائيًا عند انتهائها أو بزر التفعيل. العمولات المستحقة قبلها تبقى كما هي، ولا تُحتسب بأثر رجعي على الفترة المجانية.</p>'; })() +
      '<label class="field"><span>مدة الفترة المجانية</span><select id="fp_m"><option value="3">3 أشهر</option><option value="6" selected>6 أشهر</option><option value="12">سنة</option></select></label>' +
      '<div class="btnrow"><button class="btn primary" id="fp_start">بدء الفترة المجانية</button><button class="btn ghost" id="fp_end">إنهاء وتفعيل العمولة الآن</button></div></div>' +
      '<div class="card"><b>عمولة الخدمة</b><p class="note">على مقدم الخدمة فقط؛ الزبون مجانًا. تُستحق عند اكتمال الخدمة بتأكيد الطرفين. عدّلها بما يناسب السوق (الافتراضي 5000 جنيه)، وتسري على الخدمات الجديدة فقط. اترك النسبة 0.</p>' +
      '<div class="row2"><label class="field"><span>مبلغ ثابت لكل خدمة (جنيه)</span><input id="c_fx" class="ltr" inputmode="numeric" value="' + esc(String(cfg.commission_fixed || 0)) + '"></label><label class="field"><span>نسبة من المبلغ (%)</span><input id="c_pc" class="ltr" inputmode="decimal" value="' + esc(String(cfg.commission_pct || 0)) + '"></label></div></div>' +
      '<div class="card"><b>رسالة العمولة وطرق الدفع</b><p class="note">تصل مقدم الخدمة بعد اكتمال الخدمة كرسالة منك، وتبقى حتى تؤكد استلام المبلغ. اكتب {amount} مكان المبلغ (يُحسب حسب الخدمة). فعّل طرق الدفع التي تستقبل عليها فقط؛ ويمكنك إخفاء أي طريقة مؤقتًا بإزالة العلامة عنها (مثلًا لاختيار بنك معين لفترة).</p>' +
      '<label class="field"><span>نص الرسالة</span><textarea id="m_txt" rows="4" maxlength="600">' + esc(cfg.commission_text || '') + '</textarea></label>' +
      '<label class="field"><span>واتساب استلام الإشعار (بصيغة دولية بدون +)</span><input id="m_wa" class="ltr" inputmode="tel" placeholder="249912345678" value="' + esc(cfg.commission_whatsapp || '') + '"></label>' +
      '<div class="sub">طرق الدفع</div><div id="pm_box">' + payRows(cfg) + '</div>' +
      '<button class="btn primary" id="m_save" style="width:100%">حفظ</button></div>' +
      '<div class="card"><b>عمولة كل خدمة</b><p class="note">المبلغ الافتراضي ' + (+cfg.commission_fixed || 0).toLocaleString('en') + ' جنيه يسري على كل الخدمات. هنا تحدد مبلغًا مختلفًا لقسم كامل أو لخدمة بعينها، أو تجعلها مجانية فلا تظهر في الدفعيات. الخدمة تتفوق على القسم، والقسم يتفوق على الافتراضي. التغيير يسري على الخدمات القادمة فقط.</p><button class="btn ghost" id="cr_open" style="width:100%">إدارة عمولة الخدمات والأقسام</button><div id="cr_box"></div></div>' +
      '<div class="card"><b>نصوص الشروط والخصوصية</b><p class="note">تظهر في التطبيق فورًا دون تحديثه. العنوان سطر يبدأ بـ ## والباقي فقرات؛ ويبدأ السطر بـ - لنقطة في قائمة. النصوص جاهزة، عدّلها وغيّر ما تشاء ثم احفظ، وتظهر فورًا في التطبيق والموقع. إن أفرغت الخانة يعود النص الافتراضي المضمّن.</p>' +
      '<label class="field"><span>سياسة الخصوصية</span><textarea id="lg_p" rows="8" maxlength="30000" placeholder="## من نحن&#10;نص الفقرة...">' + esc(cfg.legal_privacy || '') + '</textarea></label>' +
      '<label class="field"><span>قوانين الاستخدام والشروط</span><textarea id="lg_t" rows="8" maxlength="30000" placeholder="## الاستخدام العام&#10;- نقطة...">' + esc(cfg.legal_terms || '') + '</textarea></label>' +
      '<button class="btn primary" id="lg_save" style="width:100%">حفظ النصوص</button></div>' +
      '<div class="card"><b>البنر الإعلاني في الرئيسية</b><p class="note">صور بلا نص تظهر تحت الشريط الأزرق في الصفحة الرئيسية (التطبيق والموقع) وتتحرك تلقائيًا، وللمستخدم أزرار يمين ويسار. المقاس المطلوب <b>1200×400</b> (نسبة 3:1) وتُقصّ تلقائيًا. حتى 8 صور.</p>' +
      '<label class="chk"><input type="checkbox" id="bn_on"' + (bn.on ? ' checked' : '') + '> إظهار البنر للمستخدمين</label>' +
      '<div id="bn_list">' + (bn.items || []).map(function (b) { return '<div class="kv" style="gap:10px;flex-wrap:wrap"><img src="' + esc(b.img) + '" alt="" style="width:150px;height:50px;object-fit:cover;border-radius:8px;flex:none"><input type="url" dir="ltr" placeholder="https://… رابط البنر (اختياري)" value="' + esc(b.url || '') + '" data-bu="' + esc(b.id) + '" style="flex:1;min-width:0"><button class="btn" data-bs="' + esc(b.id) + '" style="width:auto;padding:0 12px">حفظ الرابط</button><button class="btn danger" data-bd="' + esc(b.id) + '" style="width:auto;padding:0 14px">حذف</button><span style="flex-basis:100%;display:flex;gap:16px;align-items:center;font-size:13px">يظهر في:<label class="chk" style="margin:0"><input type="checkbox" data-bta="' + esc(b.id) + '"' + (b.target !== 'web' ? ' checked' : '') + '> التطبيق</label><label class="chk" style="margin:0"><input type="checkbox" data-btw="' + esc(b.id) + '"' + (b.target !== 'app' ? ' checked' : '') + '> الموقع</label></span></div>'; }).join('') + ((bn.items || []).length ? '' : '<p class="note">لا توجد صور بعد.</p>') + '</div>' +
      '<div style="display:flex;gap:16px;align-items:center;margin:8px 0">يظهر في:<label class="chk" style="margin:0"><input type="checkbox" id="bn_ta" checked> التطبيق</label><label class="chk" style="margin:0"><input type="checkbox" id="bn_tw" checked> الموقع</label></div><label class="field"><span>رابط البنر الجديد (اختياري، يبدأ بـ https)</span><input type="url" dir="ltr" id="bn_url" placeholder="https://example.com"></label><label class="field"><span>إضافة صورة جديدة</span><input type="file" id="bn_file" accept="image/*"></label><div id="bn_msg" class="note"></div></div>' +
      '<div class="card"><b>إخفاء الخدمات الفارغة</b><p class="note">عند التفعيل لا تظهر للزبائن (في التطبيق والموقع) الخدمات التي ليس فيها أي مقدم خدمة معتمد بعد. تبقى متاحة لمقدمي الخدمة عند التسجيل، وتظهر تلقائيًا حين ينضم أول مقدم خدمة.</p><label class="chk"><input type="checkbox" id="he_on"' + (hideEmpty ? ' checked' : '') + '> إخفاء الخدمات التي بلا مقدمي خدمة</label><button class="btn primary" id="he_save" style="width:100%">حفظ</button></div>' +
      '<div class="card"><b>الولايات المتاحة</b><p class="note">أزل العلامة عن الولاية غير الآمنة؛ تظهر في التطبيق «غير متاحة حاليًا» ولا يظهر مقدم خدمةتها للزبائن ولا يُقبل الطلب منها.</p><div id="st_box">' +
      SQ.COUNTRY.states.map(function (s) { return '<label class="kv" style="cursor:pointer"><span>' + esc(s.name) + '</span><input type="checkbox" data-st="' + esc(s.id) + '"' + (closedSet.indexOf(s.id) < 0 ? ' checked' : '') + ' style="width:22px;height:22px"></label>'; }).join('') + '</div>' +
      '<button class="btn primary mt" id="st_save" style="width:100%">حفظ الولايات</button></div>' +
      '<div class="card"><b>عدد الخدمات المنفذة</b><p class="note">يظهر في القائمة الجانبية تحت وسائل التواصل (التطبيق والموقع). الرقم حقيقي دائمًا: الطلبات التي أكّدها مقدم الخدمة كمكتملة. لا يُعدَّل يدويًا.</p><div class="kv"><span>الرقم الحقيقي الآن</span><b>' + esc(String(cfg.admin_done_real == null ? 0 : cfg.admin_done_real)) + '</b></div><label class="chk"><input type="checkbox" id="dc_on"' + (cfg.admin_show_done ? ' checked' : '') + '> إظهار العدد للمستخدمين</label><button class="btn primary" id="dc_save" style="width:100%">حفظ</button></div>' +
      '<div class="card"><b>روابط التواصل الاجتماعي</b><p class="note">اكتب اسم المستخدم فقط (بدون @ ولا رابط). تتغير الأيقونات في التطبيق والموقع فورًا.</p>' + [['fb', 'فيسبوك'], ['ig', 'إنستغرام'], ['tt', 'تيك توك'], ['x', 'X (تويتر)']].map(function (x) { return '<label class="field"><span>' + x[1] + '</span><input id="so_' + x[0] + '" class="ltr" maxlength="40" autocapitalize="off" value="' + esc(cfg['soc_' + x[0]] || '') + '"></label>'; }).join('') + '<button class="btn primary" id="so_save" style="width:100%">حفظ الروابط</button></div>' +
      '<div class="card"><b>إعلانات الموقع (Google AdSense)</b><p class="note">تظهر في الموقع فقط وليس في التطبيق، وبعيدًا عن الأزرار وصفحات الطلب والدفع والمحادثة. مقفلة افتراضيًا.</p>' +
      '<label class="field"><span>معرّف الناشر (ca-pub-...)</span><input id="ad_c" class="ltr" maxlength="40" value="' + esc(ads.client || '') + '"></label>' +
      '<label class="field"><span>معرّف وحدة الإعلان (أرقام)</span><input id="ad_s" class="ltr" inputmode="numeric" maxlength="20" value="' + esc(ads.slot || '') + '"></label>' +
      '<label class="chk"><input type="checkbox" id="ad_on"' + (ads.on ? ' checked' : '') + '> إظهار الإعلانات في الموقع</label>' +
      '<button class="btn primary mt" id="ad_save" style="width:100%">حفظ الإعلانات</button></div>' +
      '<div class="card"><b>روابط تحميل التطبيق (المتاجر)</b><p class="note">تظهر في صفحة «تحميل التطبيق» بالموقع (من القائمة وأسفل الصفحة). كل خيار غير مفعّل يظهر للزوار «غير متاح حالياً». لا يُرفع أي ملف من هنا.</p><label class="field"><span>رابط التطبيق في Google Play</span><input id="sp_url" class="ltr" maxlength="300" placeholder="https://play.google.com/store/apps/details?id=..." value="' + esc(cfg.admin_play_url || '') + '"></label><label class="chk"><input type="checkbox" id="sp_on"' + (cfg.admin_show_play ? ' checked' : '') + '> إتاحة التحميل من Google Play</label><label class="field"><span>رابط التطبيق في App Store (آيفون)</span><input id="ip_url" class="ltr" maxlength="300" placeholder="https://apps.apple.com/app/..." value="' + esc(cfg.admin_ios_url || '') + '"></label><label class="chk"><input type="checkbox" id="ip_on"' + (cfg.admin_show_ios ? ' checked' : '') + '> إتاحة التحميل من App Store</label><button class="btn primary" id="sp_save" style="width:100%">حفظ</button></div>' +
      '<div class="card"><b>تنبيهات الإدارة على جوالك</b><p class="note">اختر حساب مقدم خدمة (حسابك التجريبي) لتصله إشعارات في الجوال عند: طلب انضمام جديد، وثيقة توثيق للمراجعة، بلاغ جديد، نزاع جديد. الحساب للتنبيه فقط ولا يملك أي صلاحية. يجب أن تدخل به في تطبيق ساهلة على جوالك. الأحداث المتقاربة (خلال 3 دقائق) تُجمع في إشعار واحد.</p>' +
      '<div id="al_cur" class="note">جاري التحميل...</div>' +
      '<label class="field"><span>رقم هاتف الحساب</span><input id="al_ph" class="ltr" inputmode="tel" placeholder="09xxxxxxxx"></label>' +
      '<div class="btnrow"><button class="btn primary" id="al_save" style="flex:1">حفظ وإرسال إشعار تجريبي</button><button class="btn ghost" id="al_test">إرسال تجريبي</button><button class="btn danger" id="al_off">إيقاف</button></div></div>' +
      '<div class="card"><b>تحديث التطبيق</b><p class="note">رقم النسخة يظهر في صفحة «عن التطبيق». «الحد الأدنى» أي نسخة أقل منه تُمنع من العمل حتى تتحدث (استخدمه للتحديثات الحرجة فقط). «الأحدث» يعرض تنبيهًا يمكن تجاوزه.</p><div class="row2"><label class="field"><span>الحد الأدنى الإجباري</span><input id="u_min" class="ltr" inputmode="numeric" value="' + esc(String(cfg.min_build || 0)) + '"></label><label class="field"><span>أحدث نسخة</span><input id="u_last" class="ltr" inputmode="numeric" value="' + esc(String(cfg.latest_build || 0)) + '"></label></div><label class="field"><span>رابط التحديث (https)</span><input id="u_url" class="ltr" value="' + esc(cfg.update_url || '') + '" placeholder="https://github.com/TheOuth/sanayei-qareeb-/releases/latest/download/Sahla.apk"></label><label class="field"><span>رسالة للمستخدم (اختياري)</span><input id="u_msg" maxlength="300" value="' + esc(cfg.update_msg || '') + '"></label><button class="btn primary" id="u_save" style="width:100%">حفظ إعدادات التحديث</button></div>' +
      '<div class="card"><b>ملف التطبيق على الموقع (APK)</b><p class="note">يظهر في صفحة «تحديث التطبيق» بالموقع وفي رسالة التحديث الإجبارية. ارفع ملف التطبيق من هنا مباشرة، أو ضع رابطًا جاهزًا. إن لم يكن الخيار جاهزًا (مثل متجر Google قبل النشر) أوقفه فيظهر «غير متاح حالياً».</p>' +
      '<div class="kv"><span>الملف الحالي</span><b class="ltr" style="word-break:break-all;font-size:12px">' + esc(cfg.admin_apk_url || 'لا يوجد') + '</b></div>' +
      '<label class="field"><span>رفع ملف جديد (.apk)</span><input type="file" id="apk_file" accept=".apk,application/vnd.android.package-archive"></label><div id="apk_pct" class="note" style="display:none"></div>' +
      '<label class="field"><span>أو رابط مباشر للملف</span><input id="apk_url" class="ltr" maxlength="300" value="' + esc(cfg.admin_apk_url || '') + '" placeholder="https://..."></label>' +
      '<label class="chk"><input type="checkbox" id="apk_on"' + (cfg.admin_apk_on ? ' checked' : '') + '> إتاحة التحميل من الموقع</label>' +
      '<button class="btn primary" id="apk_save" style="width:100%">حفظ خيارات التحديث</button></div>' +
'<div class="card"><b>إشعار لجميع مقدمي الخدمة</b><p class="note">يصل إلى جرس الرسائل في تطبيق كل مقدم خدمة (تحديث جديد، تنبيه، إعلان). يمكنك إضافة أزرار روابط تُفتح بالضغط مباشرة.</p><label class="field"><span>العنوان</span><input id="bc_t" maxlength="100"></label><label class="field"><span>النص (بدون روابط)</span><textarea id="bc_b" rows="3" maxlength="500"></textarea></label>' +
      '<b style="display:block;margin:8px 0 4px">أزرار الروابط (اختياري)</b>' +
      '<label class="chk"><input type="checkbox" id="bc_play"> زر Google Play</label>' +
      '<label class="chk"><input type="checkbox" id="bc_apk"> زر «تحميل التطبيق» (صفحة التحديث في الموقع)</label>' +
      '<label class="field"><span>رابط آخر (اختياري)</span><input id="bc_url" class="ltr" maxlength="300" placeholder="https://..."></label><label class="field"><span>كلمة تظهر على الزر</span><input id="bc_lbl" maxlength="40" placeholder="مثال: اقرأ التفاصيل"></label>' +
      '<label class="chk"><input type="checkbox" id="bc_up"> رسالة تحديث (تظهر بتصنيف «تحديث»)</label><button class="btn primary" id="bc_send" style="width:100%">🔔 إرسال للجميع</button></div>' +

      '<div class="card"><div class="rhead"><b>سجل النشاط</b><button class="mini" id="au_hide" style="display:none;width:auto;padding:0 12px" title="تصغير">▲ تصغير</button></div><p class="note">آخر تغييرات الحالة والتوثيق وحذف الحسابات.</p><button class="btn ghost" id="au_show" style="width:100%">عرض السجل</button><div id="au_list"></div></div>' +
      '<div class="card"><b>تغيير رمز المدير</b>' + U.pwHtml('k_new', 'الرمز الجديد', '8 أحرف على الأقل، لا تشاركه') + U.pwHtml('k_new2', 'أعد كتابته') + '<button class="btn primary" id="k_save" style="width:100%">تغيير الرمز</button></div>' +
      '<div class="card"><b>نسخة احتياطية</b><p class="note">نزّل بيانات كل مقدمي الخدمة في ملف يفتح في Excel. أنصح بفعل ذلك أسبوعيا.</p><button class="btn ghost" id="c_csv" style="width:100%">⬇ تنزيل كل مقدمي الخدمة (CSV)</button></div>' +
      '<div class="card"><b>نسخة احتياطية كاملة (للاسترجاع)</b><p class="note">ملف JSON فيه كل الجداول والصور كما هي، يُستعمل لإعادة البيانات لو فُقدت. <b>فيه بيانات حساسة</b>: احفظه على جهازك فقط ولا ترسله لأحد. <span id="bk_last"></span></p><button class="btn primary" id="c_full" style="width:100%">⬇ نسخة كاملة (JSON)</button><div id="bk_prog" class="note"></div></div>' +
      '<div class="card"><b>روابط</b><div class="kv"><span>التطبيق</span><a href="' + esc(appUrl()) + '" target="_blank" rel="noopener">فتح</a></div><div class="kv"><span>سياسة الخصوصية</span><a href="' + esc(appUrl()) + 'privacy-policy.html" target="_blank" rel="noopener">فتح</a></div></div></div>');
    function baseCfg() { return { support_whatsapp: cfg.support_whatsapp || '', support_email: cfg.support_email || '', commission_pct: cfg.commission_pct || 0, commission_fixed: cfg.commission_fixed || 0 }; }
    on('bn_on', 'change', async function () { try { await db.adminSetBannerOn(code, document.getElementById('bn_on').checked); toast('تم'); } catch (e) { fail(e); } });
    on('bn_list', 'change', async function (e) {
      var c = e.target.closest('[data-bta],[data-btw]'); if (!c) return; var id = c.getAttribute('data-bta') || c.getAttribute('data-btw');
      var a = document.querySelector('[data-bta="' + id + '"]'), w = document.querySelector('[data-btw="' + id + '"]');
      if (!a.checked && !w.checked) { c.checked = true; return toast('اختر التطبيق أو الموقع أو الاثنين معًا'); }
      try { await db.adminSetBannerTarget(code, id, a.checked && w.checked ? 'both' : a.checked ? 'app' : 'web'); toast('تم الحفظ'); } catch (er) { c.checked = !c.checked; fail(er); }
    });
    on('bn_list', 'click', async function (e) { var sv = e.target.closest('[data-bs]'); if (sv) { var id = sv.getAttribute('data-bs'), inp = document.querySelector('[data-bu="' + id + '"]'), v = inp.value.trim(); if (v && !/^https:\/\/\S+$/i.test(v)) return toast('الرابط يجب أن يبدأ بـ https://'); try { await db.adminSetBannerUrl(code, id, v); toast('تم حفظ الرابط'); } catch (er) { fail(er); } return; } var b = e.target.closest('[data-bd]'); if (!b || !confirm('حذف هذه الصورة؟')) return; try { await db.adminDeleteBanner(code, b.getAttribute('data-bd')); toast('تم الحذف'); viewSettings(); } catch (er) { fail(er); } });
    on('bn_file', 'change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return; var msg = document.getElementById('bn_msg'); msg.textContent = 'جارٍ الرفع…';
      var url = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); msg.textContent = 'تعذّر قراءة الصورة'; };
      im.onload = async function () {
        URL.revokeObjectURL(url);
        try {
          var W = 1200, H = 400, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
          var r = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
          var q = 0.82, d = cv.toDataURL('image/jpeg', q); while (d.length > 540000 && q > 0.3) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
          var bu = document.getElementById('bn_url').value.trim(); if (bu && !/^https:\/\/\S+$/i.test(bu)) { msg.textContent = ''; return toast('الرابط يجب أن يبدأ بـ https://'); }
          var ta = document.getElementById('bn_ta').checked, tw = document.getElementById('bn_tw').checked; if (!ta && !tw) { msg.textContent = ''; return toast('اختر التطبيق أو الموقع أو الاثنين معًا'); }
          await db.adminAddBanner(code, d, bu, ta && tw ? 'both' : ta ? 'app' : 'web'); toast('تمت الإضافة'); viewSettings();
        } catch (er) { msg.textContent = ''; fail(er); }
      };
      im.src = url;
    });
    on('he_save', 'click', async function () { try { await db.adminSetHideEmpty(code, document.getElementById('he_on').checked); toast('تم الحفظ'); viewSettings(); } catch (e) { fail(e); } });
    on('m_save', 'click', async function () {
      var arr = [];
      document.querySelectorAll('#pm_box .paym').forEach(function (r) {
        var id = r.getAttribute('data-pid'), nm = (PAY_DEF.filter(function (d) { return d[0] === id; })[0] || [id, id])[1];
        arr.push({ id: id, name: nm, on: r.querySelector('.pm_on').checked, account_no: r.querySelector('.pm_no').value.trim(), account_name: r.querySelector('.pm_nm').value.trim() });
      });
      var bad = arr.filter(function (m) { return m.on && !m.account_no; });
      if (bad.length) return toast('اكتب رقم الحساب لـ ' + bad[0].name + ' أو أزل العلامة عنه');
      var o = baseCfg(); o.pay_methods = arr; o.commission_text = document.getElementById('m_txt').value.trim(); o.commission_whatsapp = document.getElementById('m_wa').value.replace(/\D/g, '');
      o.commission_account_no = ''; o.commission_account_name = ''; /* الحساب العام ألغي: كل شيء من طرق الدفع */
      try { await db.adminSaveSettings(code, o); toast('تم الحفظ'); viewSettings(); } catch (e) { fail(e); }
    });
    on('cr_open', 'click', async function () {
      var box = document.getElementById('cr_box'); box.innerHTML = '<div class="spin">جاري التحميل...</div>';
      var d; try { d = await db.adminCommissionRules(code); } catch (e) { box.innerHTML = ''; return fail(e); }
      var rules = { service: {}, cat: {} }; (d.rules || []).forEach(function (r) { rules[r.kind][r.key] = +r.amount; });
      var def = +d['default'] || 0;
      function eff(sv) { if (rules.service[sv.id] != null) return rules.service[sv.id]; if (rules.cat[sv.cat] != null) return rules.cat[sv.cat]; return def; }
      function row(kind, key, name, val, inherited) {
        var free = val === 0;
        return '<div class="cr-r" data-k="' + kind + '" data-i="' + esc(key) + '"><span class="cr-n">' + esc(name) + '</span><input class="ltr cr-v" inputmode="numeric" maxlength="9" placeholder="' + (inherited != null ? (inherited === 0 ? 'مجانية' : inherited.toLocaleString('en')) : 'افتراضي') + '" value="' + (val != null && val !== 0 ? val : '') + '"' + (free ? ' disabled' : '') + '><label class="chk cr-f"><input type="checkbox" class="cr-z"' + (free ? ' checked' : '') + '> مجانية</label></div>';
      }
      function html(q) {
        q = (q || '').trim();
        return SQ.CATEGORIES.map(function (c) {
          var list = SQ.SERVICES.filter(function (sv) { return sv.cat === c.id && sv.active !== false && (!q || sv.name.indexOf(q) >= 0 || c.name.indexOf(q) >= 0); });
          if (!list.length) return '';
          var cv = rules.cat[c.id], cinh = cv != null ? cv : def;
          return '<details class="cr-c"' + (q ? ' open' : '') + '><summary><b>' + esc(c.name) + '</b> <span class="muted">(' + list.length + ')</span></summary>' + row('cat', c.id, 'كل قسم ' + c.name, cv != null ? cv : null, def) + '<div class="cr-s">' + list.map(function (sv) { return row('service', sv.id, sv.icon + ' ' + sv.name, rules.service[sv.id] != null ? rules.service[sv.id] : null, cinh); }).join('') + '</div></details>';
        }).join('') || '<p class="note">لا نتائج.</p>';
      }
      box.innerHTML = '<input id="cr_q" placeholder="ابحث عن خدمة أو قسم" style="margin:10px 0"><div id="cr_l">' + html('') + '</div><p class="note">اترك الخانة فارغة لاستخدام المبلغ الافتراضي، أو اكتب مبلغًا، أو اختر «مجانية». يُحفظ التغيير فور الخروج من الخانة.</p>';
      var cur = ''; on('cr_q', 'input', function () { cur = this.value; document.getElementById('cr_l').innerHTML = html(cur); });
      async function save(r, amount) {
        var kind = r.getAttribute('data-k'), key = r.getAttribute('data-i');
        try { await db.adminSetCommissionRule(code, kind, key, amount); if (amount == null) delete rules[kind][key]; else rules[kind][key] = amount; toast('تم الحفظ'); document.getElementById('cr_l').innerHTML = html(cur); } catch (e) { fail(e); }
      }
      var L = document.getElementById('cr_l');
      L.addEventListener('change', function (e) {
        var r = e.target.closest('.cr-r'); if (!r) return;
        if (e.target.classList.contains('cr-z')) return save(r, e.target.checked ? 0 : null);
        if (e.target.classList.contains('cr-v')) { var v = e.target.value.replace(/\D/g, ''); return save(r, v === '' ? null : +v); }
      });
    });
    on('st_save', 'click', async function () {
      var closed = [].slice.call(document.querySelectorAll('#st_box [data-st]')).filter(function (x) { return !x.checked; }).map(function (x) { return x.getAttribute('data-st'); });
      if (closed.length && !confirm('ستُغلق ' + closed.length + ' ولاية. متأكد؟')) return;
      var o = baseCfg(); o.closed_states = closed.join(',');
      try { await db.adminSaveSettings(code, o); toast('تم حفظ الولايات'); viewSettings(); } catch (e) { fail(e); }
    });
    on('c_csv', 'click', function () { exportCsv({}); });
    (function () {
      var el = document.getElementById('bk_last'); if (!el) return;
      var t = 0; try { t = +localStorage.getItem('sq_last_backup') || 0; } catch (e) {}
      if (!t) { el.innerHTML = '<b style="color:#c0392b">لم تُنزَّل نسخة كاملة من هذا الجهاز بعد.</b>'; return; }
      var d = Math.floor((Date.now() - t) / 864e5);
      el.innerHTML = d >= 7 ? '<b style="color:#c0392b">آخر نسخة قبل ' + d + ' يوم، حان وقت نسخة جديدة.</b>' : 'آخر نسخة من هذا الجهاز: ' + (d ? 'قبل ' + d + ' يوم' : 'اليوم') + '.';
    })();
    on('c_full', 'click', fullBackup);
    on('au_show', 'click', async function () {
      var box = document.getElementById('au_list');
      try {
        var rows = await db.adminAudit(code, 100);
        var ST = { pending: 'بانتظار الموافقة', approved: 'معتمد', suspended: 'موقوف', rejected: 'مرفوض' };
        var TR = { gold: 'الذهبية', green: 'الخضراء', blue: 'الزرقاء', gray: 'الرمادية', verified: 'التوثيق' };
        function strip(d) { return String(d || '').replace(/\s*\([^)]*\)\s*$/, '').trim(); }
        function say(r) {
          var d = String(r.detail || ''), who = r.name || (d.match(/\(([^)]*)\)\s*$/) || [])[1] || '';
          var w = who ? ' — ' + who : '';
          switch (r.action) {
            case 'status': var m = strip(d).split('→'); return 'تغيير حالة الحساب' + w + ': من «' + (ST[(m[0] || '').trim()] || (m[0] || '').trim()) + '» إلى «' + (ST[(m[1] || '').trim()] || (m[1] || '').trim()) + '»';
            case 'verified': return (/^true/.test(d) ? 'تم توثيق الحساب' : 'أُلغي توثيق الحساب') + w;
            case 'verify_requested': return 'طلب وثيقة التوثيق' + w;
            case 'verify_rejected': return 'رفض وثيقة التوثيق' + w + (d ? ' (السبب: ' + d + ')' : '');
            case 'gray_rejected': return 'رفض الشارة الرمادية' + w + (d ? ' (السبب: ' + d + ')' : '');
            case 'gray_approved': return 'اعتماد الشارة الرمادية (ملف مكتمل)' + w;
            case 'badge_manual': var bm = d.split(' - '), t = (bm[0] || '').trim(), why = bm.slice(1).join(' - ').trim(); return (t === 'إزالة' ? 'إزالة الشارة' : 'منح الشارة ' + (TR[t] || t)) + w + (why ? ' (السبب: ' + why + ')' : '');
            case 'badge_block': return 'سحب كل الشارات (عقوبة)' + w + (d ? ' (السبب: ' + d + ')' : '');
            case 'badge_unblock': return 'إعادة الشارات' + w;
            case 'commission_paid': return 'تأكيد استلام عمولة' + w + (d ? ' (' + d.replace(/^1 عمولة$/, 'عمولة واحدة') + ')' : '');
            case 'delete_provider': return 'حذف الحساب: ' + d;
            case 'review_hide': return 'إخفاء تقييم' + w;
            case 'review_restore': return 'إرجاع تقييم' + w;
            case 'review_delete': return 'حذف تقييم' + w;
            default: return r.action + (d ? ': ' + d : '') + w;
          }
        }
        box.innerHTML = rows.length ? rows.map(function (r) { return '<div class="kv"><span>' + esc(say(r)) + '</span><span class="note">' + esc(new Date(r.at).toLocaleString('ar-EG')) + '</span></div>'; }).join('') : '<p class="note">لا توجد أحداث بعد.</p>';
        document.getElementById('au_hide').style.display = ''; document.getElementById('au_show').style.display = 'none';
      } catch (e) { toast('تعذر تحميل السجل'); }
    });
    on('au_hide', 'click', function () { document.getElementById('au_list').innerHTML = ''; document.getElementById('au_hide').style.display = 'none'; var sh = document.getElementById('au_show'); sh.style.display = ''; sh.textContent = 'عرض السجل'; });
    (async function () {
      var cur = document.getElementById('al_cur'); if (!cur) return;
      function show(a) { cur.innerHTML = a ? 'الحساب الحالي: <b>' + esc(a.name) + '</b> <span dir="ltr">' + esc(a.phone) + '</span>' : 'التنبيهات متوقفة (لم يُختر حساب).'; }
      try { show(await db.adminAlertGet(code)); } catch (e) { cur.textContent = 'تعذر التحميل'; }
      on('al_save', 'click', async function () {
        var ph = document.getElementById('al_ph').value.trim(); if (!ph) return toast('اكتب رقم هاتف الحساب');
        try { var a = await db.adminAlertSet(code, ph); show(a); toast('تم الربط وأُرسل إشعار تجريبي'); document.getElementById('al_ph').value = ''; } catch (e) { toast(String(e && e.message || e).indexOf('not_found') >= 0 ? 'لا يوجد مقدم خدمة بهذا الرقم' : 'تعذر الحفظ'); }
      });
      on('al_test', 'click', async function () { try { toast(await db.adminAlertTest(code) ? 'أُرسل إشعار تجريبي' : 'لم يُختر حساب بعد'); } catch (e) { fail(e); } });
      on('al_off', 'click', async function () { if (!confirm('إيقاف تنبيهات الإدارة؟')) return; try { await db.adminAlertSet(code, ''); show(null); toast('تم الإيقاف'); } catch (e) { fail(e); } });
    })();
    lockCards([['c_save', 'c_fx'], 'm_save', 'lg_save', 'st_save', 'u_save', 'k_save', 'he_save', 'dc_save', 'so_save', 'ad_save', 'sp_save', 'apk_save']);
    accordion();
    on('bc_send', 'click', async function () {
      var t = document.getElementById('bc_t').value.trim(), b = document.getElementById('bc_b').value.trim(), links = [];
      if (!t) return toast('اكتب عنوانا للإشعار');
      var lbl = document.getElementById('bc_lbl').value.trim(), url = document.getElementById('bc_url').value.trim(), site = 'https://saqapp.net/sahla/';
      if (document.getElementById('bc_play').checked) { if (!/^https:\/\/play\.google\.com\//.test(cfg.admin_play_url || '')) return toast('ضع رابط Google Play أولًا في بطاقة «تنزيل التطبيق من المتجر»'); links.push({ p: 'play', u: cfg.admin_play_url, l: '' }); }
      if (document.getElementById('bc_apk').checked) links.push({ p: 'apk', u: site + 'update', l: '' });
      if (url) { if (!/^https:\/\//i.test(url)) return toast('الرابط يجب أن يبدأ بـ https://'); links.push({ p: 'link', u: url, l: lbl }); }
      if (/(https?:\/\/|www\.)/i.test(t + ' ' + b)) return toast('لا تكتب الروابط داخل النص، استخدم أزرار الروابط');
      if (!confirm('إرسال هذا الإشعار لجميع مقدمي الخدمة؟')) return;
      try { await db.adminSendBroadcast(code, t, b, links, document.getElementById('bc_up').checked ? 'update' : null); ['bc_t', 'bc_b', 'bc_url', 'bc_lbl'].forEach(function (i) { document.getElementById(i).value = ''; }); ['bc_up', 'bc_play', 'bc_apk'].forEach(function (i) { document.getElementById(i).checked = false; }); toast('أُرسل الإشعار للجميع'); } catch (e) { fail(e); }
    });
    on('apk_file', 'change', async function () {
      var f = this.files[0]; if (!f) return;
      if (!/\.apk$/i.test(f.name)) return toast('اختر ملف بامتداد .apk');
      if (f.size > 60 * 1024 * 1024) return toast('الملف أكبر من 60 ميغابايت');
      var pc = document.getElementById('apk_pct'); pc.style.display = 'block'; pc.textContent = 'جاري الرفع... 0%';
      try {
        var hd = new Uint8Array(await f.slice(0, 4).arrayBuffer());
        if (hd[0] !== 0x50 || hd[1] !== 0x4B) { pc.textContent = 'هذا الملف ليس حزمة تطبيق صالحة (APK). تأكد أنك تختار Sahla.apk نفسه وليس ملفًا مضغوطًا أو منزّلًا بشكل ناقص.'; return; }
        var u = await db.adminApkUpload(code, f, function (n) { pc.textContent = 'جاري الرفع... ' + n + '%'; }, function (m) { pc.textContent = m; });
        document.getElementById('apk_url').value = u; pc.textContent += ' ✓ اضغط «حفظ خيارات التحديث» لاعتماده';
      } catch (e) { pc.textContent = e && e.message === 'apk_mismatch' ? 'الملف المرفوع لا يطابق الأصلي (تلف أثناء الرفع). أعد المحاولة.' : 'تعذر الرفع: ' + (e && e.message || ''); }
    });
    on('apk_save', 'click', async function () {
      var u = document.getElementById('apk_url').value.trim(), on_ = document.getElementById('apk_on').checked;
      if (on_ && !u) return toast('ارفع الملف أو ضع الرابط أولًا');
      try { await db.adminSaveUpdateSettings(code, { apk_url: u, apk_on: on_ }); toast('تم الحفظ'); viewSettings(); } catch (e) { fail(e); }
    });
    on('fp_start', 'click', async function () { var m = +document.getElementById('fp_m').value; if (!confirm('بدء فترة مجانية ' + m + ' أشهر؟ لن تُحتسب عمولة على أي خدمة خلالها.')) return; try { await db.adminSetFreePeriod(code, m); toast('بدأت الفترة المجانية'); viewSettings(); } catch (e) { fail(e); } });
    on('fp_end', 'click', async function () { if (!confirm('إنهاء الفترة المجانية وتفعيل العمولة الآن؟')) return; try { await db.adminSetFreePeriod(code, 0); toast('تم تفعيل العمولة'); viewSettings(); } catch (e) { fail(e); } });
    on('c_save', 'click', async function () {
      try { await db.adminSaveSettings(code, { support_whatsapp: document.getElementById('c_wa').value.replace(/\D/g, ''), support_email: document.getElementById('c_em').value.trim(), commission_pct: document.getElementById('c_pc').value, commission_fixed: document.getElementById('c_fx').value }); toast('تم الحفظ'); viewSettings(); } catch (e) { fail(e); }
    });

    on('dc_save', 'click', async function () {
      try { await db.adminSaveStoreSettings(code, { show_done_count: document.getElementById('dc_on').checked }); toast(document.getElementById('dc_on').checked ? 'العدد ظاهر الآن للمستخدمين' : 'تم إخفاء العدد'); viewSettings(); } catch (e) { fail(e); }
    });
    on('so_save', 'click', async function () {
      var o = {}, bad = false;
      ['fb', 'ig', 'tt', 'x'].forEach(function (k) { var v = document.getElementById('so_' + k).value.trim().replace(/^@/, ''); if (v && !/^[A-Za-z0-9._]{1,40}$/.test(v)) bad = true; o['soc_' + k] = v; });
      if (bad) return toast('اسم المستخدم: حروف إنجليزية وأرقام ونقطة وشرطة سفلية فقط');
      try { await db.adminSaveStoreSettings(code, o); toast('تم حفظ الروابط'); viewSettings(); } catch (e) { fail(e); }
    });
    on('ad_save', 'click', async function () {
      var c = document.getElementById('ad_c').value.trim(), s = document.getElementById('ad_s').value.trim(), o = document.getElementById('ad_on').checked;
      if (o && (!/^ca-pub-\d{8,20}$/.test(c) || !/^\d{5,20}$/.test(s))) return toast('اكتب معرّف الناشر ومعرّف الوحدة بشكل صحيح');
      try { await db.adminSaveAds(code, { client: c, slot: s, on: o }); toast(o ? 'الإعلانات ظاهرة الآن في الموقع' : 'تم الحفظ والإعلانات مخفية'); viewSettings(); } catch (e) { fail(e); }
    });
    on('sp_save', 'click', async function () {
      var u = document.getElementById('sp_url').value.trim(), on_ = document.getElementById('sp_on').checked, iu = document.getElementById('ip_url').value.trim(), ion = document.getElementById('ip_on').checked;
      if (u && !/^https:\/\/play\.google\.com\//i.test(u)) return toast('رابط Google Play يجب أن يبدأ بـ https://play.google.com/');
      if (iu && !/^https:\/\/(apps|itunes)\.apple\.com\//i.test(iu)) return toast('رابط App Store يجب أن يبدأ بـ https://apps.apple.com/');
      if (on_ && !u) return toast('ضع رابط Google Play أولًا');
      if (ion && !iu) return toast('ضع رابط App Store أولًا');
      try { await db.adminSaveStoreSettings(code, { play_url: u, show_play: on_, ios_url: iu, show_ios: ion }); toast('تم الحفظ'); viewSettings(); } catch (e) { fail(e); }
    });
    on('u_save', 'click', async function () {
      var mn = +document.getElementById('u_min').value || 0, lt = +document.getElementById('u_last').value || 0;
      if (mn > 0 && !confirm('سيُمنع كل من نسخته أقل من ' + mn + ' من استخدام التطبيق حتى يتحدث. متأكد؟')) return;
      try { await db.adminSaveSettings(code, { support_whatsapp: cfg.support_whatsapp || '', support_email: cfg.support_email || '', commission_pct: cfg.commission_pct || 0, commission_fixed: cfg.commission_fixed || 0, min_build: mn, latest_build: lt, update_url: document.getElementById('u_url').value.trim(), update_msg: document.getElementById('u_msg').value.trim() }); toast('تم حفظ إعدادات التحديث'); viewSettings(); } catch (e) { fail(e); }
    });
    on('k_save', 'click', async function () {
      var a = document.getElementById('k_new').value, b = document.getElementById('k_new2').value;
      if (a.length < 8) return toast('الرمز 8 أحرف على الأقل');
      if (a !== b) return toast('الرمزان غير متطابقين');
      try { await db.adminChangeCode(code, a); code = a; try { sessionStorage.setItem('sq_admin', a); } catch (e) {} toast('تم تغيير الرمز. احفظه جيدا'); viewSettings(); } catch (e) { fail(e); }
    });
  }

  /* بطاقات الإعدادات مطوية افتراضيًا: العنوان فقط، وبالضغط ينفتح المحتوى (لتقصير الصفحة) */
  function accordion() {
    var grid = document.querySelector('.main .agrid'); if (!grid) return;
    [].slice.call(grid.children).forEach(function (card) {
      if (!card.classList.contains('card')) return;
      var head = card.querySelector(':scope > .rhead') || card.querySelector(':scope > b'); if (!head) return;
      var body = document.createElement('div'); body.className = 'acc-body'; body.hidden = true;
      var n = head.nextSibling; while (n) { var nx = n.nextSibling; body.appendChild(n); n = nx; }
      card.appendChild(body); card.classList.add('acc');
      var cv = document.createElement('span'); cv.className = 'acc-cv'; cv.textContent = '▾';
      if (head.classList.contains('rhead')) head.insertBefore(cv, head.firstChild); else { head.classList.add('acc-h'); head.insertBefore(cv, head.firstChild); }
      function toggle(open) { body.hidden = !open; card.classList.toggle('open', open); }
      head.addEventListener('click', function (e) { if (e.target.closest('.editbtn')) { toggle(true); return; } toggle(body.hidden); });
    });
  }
  /* تقفل بطاقات الإعدادات افتراضيا ويظهر زر «تعديل» لكل بطاقة */
  function lockCards(ids) {
    ids.forEach(function (it) {
      var id = Array.isArray(it) ? it[0] : it, extra = Array.isArray(it) ? it.slice(1) : [];
      var btn = document.getElementById(id); if (!btn) return;
      var card = btn.closest('.card'), cards = [card], title = card.querySelector('b');
      extra.forEach(function (x) { var el = document.getElementById(x); if (el) cards.push(el.closest('.card')); });
      var fields = []; cards.forEach(function (c) { fields = fields.concat([].slice.call(c.querySelectorAll('input,textarea,select'))); });
      fields.forEach(function (f) { f.disabled = true; });
      btn.style.display = 'none';
      var head = document.createElement('div'); head.className = 'rhead'; title.parentNode.insertBefore(head, title); head.appendChild(title);
      var ed = document.createElement('button'); ed.className = 'mini editbtn'; ed.textContent = 'تعديل'; head.appendChild(ed);
      cards.forEach(function (c) { c.classList.add('locked'); });
      ed.addEventListener('click', function () {
        if (card.classList.contains('locked')) {
          cards.forEach(function (c) { c.classList.remove('locked'); }); fields.forEach(function (f) { f.disabled = false; }); btn.style.display = ''; ed.textContent = 'إلغاء';
          var first = card.querySelector('input:not([type=checkbox]),textarea'); if (first) first.focus();
        } else viewSettings();
      });
    });
  }

  /* ---------- الإقلاع ---------- */
  (async function boot() {
    $app.innerHTML = '<div class="spin" style="margin-top:30vh">جاري التحميل...</div>';
    await SQ.refreshServices();
    render();
  })();
})();
