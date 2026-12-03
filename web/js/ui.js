/* صنايعي قريب (الويب الخفيف): مكوّنات الواجهة المشتركة. كلها تعيد نصوص HTML (إلا ما ذُكر)، والنصوص الواردة تُمرَّر عبر SQ.esc. */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, esc = SQ.esc;

  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* تفويض أحداث: U.on(root, 'click', '[data-x]', function(e, el){...}) */
  U.on = function (root, ev, sel, fn) {
    root.addEventListener(ev, function (e) { var t = e.target.closest ? e.target.closest(sel) : null; if (t && root.contains(t)) fn.call(t, e, t); });
  };

  /* أنماط خاصة بشاشة/ملف: U.css('client', '.x{...}') تُحقن مرة واحدة */
  U.css = function (id, text) { if (document.getElementById('css-' + id)) return; var s = document.createElement('style'); s.id = 'css-' + id; s.textContent = text; document.head.appendChild(s); };

  /* ---------- الأيقونات (خطّية 24×24) ---------- */
  var IC = {
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    verified: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    mail: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M22 6l-10 7L2 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevL: '<path d="M15 18l-6-6 6-6"/>',
    chevR: '<path d="M9 18l6-6-6-6"/>',
    chevD: '<path d="M6 9l6 6 6-6"/>',
    chevU: '<path d="M18 15l-6-6-6 6"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    wifiOff: '<path d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.58 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
    campaign: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    gift: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    play: '<path d="M5 3l14 9-14 9V3z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    wallet: '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    gps: '<path d="M3 11l19-9-9 19-2-8-8-2z"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>',
    touch: '<path d="M9 11V5a2 2 0 0 1 4 0v6M13 10V8a2 2 0 0 1 4 0v4M17 12a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-2a7 7 0 0 1-6-3.5L4 14a2 2 0 0 1 3.5-2L9 14"/>',
    dot: '<circle cx="12" cy="12" r="5" fill="currentColor"/>'
  };
  U.icons = IC;
  U.icon = function (n, size, color, extra) {
    var s = size || 22;
    return '<svg class="ic' + (extra ? ' ' + extra : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>';
  };

  /* ---------- رسائل صغيرة ---------- */
  var toastT;
  U.toast = function (m) {
    var el = U.$('#toast'); if (!el) return;
    el.textContent = m; el.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('show'); }, 3200);
  };

  /* ---------- نافذة حوار: U.dialog({title, body(html), actions:[{label, primary, danger, keep, cb}], onOpen(el), dismiss}) ----------
     تعيد {el, close}. زر بلا cb أو cb لا تعيد false يغلق النافذة؛ keep:true يبقيها مفتوحة. */
  U.dialog = function (o) {
    var ov = document.createElement('div'); ov.className = 'ov';
    var acts = (o.actions || []).map(function (a, i) { return '<button type="button" class="btn ' + (a.primary ? '' : 'btn-o') + (a.danger ? ' danger' : '') + '" data-a="' + i + '">' + esc(a.label) + '</button>'; }).join('');
    ov.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + (o.title ? '<h3>' + esc(o.title) + '</h3>' : '') + '<div class="dlg-b">' + (o.body || '') + '</div>' + (acts ? '<div class="dlg-a">' + acts + '</div>' : '') + '</div>';
    document.body.appendChild(ov); document.body.classList.add('noscroll');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); if (!U.$('.ov')) document.body.classList.remove('noscroll'); }
    var h = { el: ov, close: close };
    ov.addEventListener('click', function (e) {
      if (e.target === ov && o.dismiss !== false) { close(); if (o.onClose) o.onClose(); return; }
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = o.actions[+b.getAttribute('data-a')]; var r = a.cb ? a.cb(h) : undefined;
      if (!a.keep && r !== false) close();
    });
    if (o.onOpen) o.onOpen(ov, h);
    return h;
  };
  U.alert = function (title, msg) { return new Promise(function (res) { U.dialog({ title: title, body: '<p class="dlg-p">' + esc(msg || '') + '</p>', actions: [{ label: 'حسنًا', primary: true, cb: function () { res(); } }], onClose: res }); }); };
  U.confirm = function (msg, o) {
    o = o || {};
    return new Promise(function (res) {
      U.dialog({ title: o.title || '', body: '<p class="dlg-p">' + esc(msg) + '</p>', onClose: function () { res(false); }, actions: [
        { label: o.cancel || 'إلغاء', cb: function () { res(false); } },
        { label: o.ok || 'تأكيد', primary: true, danger: !!o.danger, cb: function () { res(true); } }] });
    });
  };
  /* ورقة سفلية: U.sheet(html, {onOpen}) تعيد {el, close} */
  U.sheet = function (html, o) {
    o = o || {};
    var ov = document.createElement('div'); ov.className = 'ov sheet-ov';
    ov.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div><div class="sheet-b">' + html + '</div></div>';
    document.body.appendChild(ov); document.body.classList.add('noscroll');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); if (!U.$('.ov')) document.body.classList.remove('noscroll'); }
    var h = { el: ov, close: close };
    ov.addEventListener('click', function (e) { if (e.target === ov) { close(); if (o.onClose) o.onClose(); } else if (e.target.closest('[data-close]')) close(); });
    if (o.onOpen) o.onOpen(ov, h);
    return h;
  };

  /* ---------- مكوّنات عرض ---------- */
  U.avatar = function (photo, name, size) {
    var s = size || 56, p = String(photo || ''), ini = esc((String(name || '').trim().charAt(0)) || '?');
    var style = 'width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * .42) + 'px';
    if (/^data:image/.test(p) || /^https?:/.test(p)) return '<span class="av" style="' + style + '"><span class="av-i">' + ini + '</span><img src="' + esc(p) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>';
    return '<span class="av" style="' + style + '"><span class="av-i">' + ini + '</span></span>';
  };
  U._p = {};
  U.reg = function (p) { if (p && p.id != null) U._p[p.id] = p; return p; };
  U.tierBadge = function (p, size) {
    var t = SQ.meta.tierOfProvider(p); if (!t) return '';
    U.reg(p); var s = size || 20;
    return '<img class="tier" data-trust="' + esc(p.id) + '" src="img/badge-' + t + '.png" width="' + s + '" height="' + s + '" alt="شارة ' + SQ.meta.tierName(t) + '">';
  };
  U.stars = function (p) {
    var rating = p.rating, n = +p.rating_n || 0;
    if (rating == null) {
      if (p.is_new === true) return '<span class="pill pill-g">مستخدم جديد</span>';
      return '<span class="mute sm">' + (n === 0 ? 'لا تقييمات بعد' : 'تقييم قيد التجميع') + '</span>';
    }
    return '<span class="stars">' + U.icon('star', 17, '#E0A21B').replace('fill="none"', 'fill="#E0A21B"') + '<b> ' + esc(rating) + ' </b><span class="mute sm">(' + n + ')</span></span>';
  };
  U.seenText = function (p) {
    var v = p.seen_s; if (v == null) return null;
    var s = +v; if (s < 300) return 'نشط الآن';
    var m = Math.floor(s / 60); if (m < 60) return 'آخر ظهور قبل ' + m + ' د';
    var h = Math.floor(m / 60);
    if (h < 24) return h === 1 ? 'آخر ظهور قبل ساعة' : h === 2 ? 'آخر ظهور قبل ساعتين' : h <= 10 ? 'آخر ظهور قبل ' + h + ' ساعات' : 'آخر ظهور قبل ' + h + ' ساعة';
    if (h < 36) return 'آخر ظهور أمس';
    var d = Math.round(h / 24);
    if (d === 2) return 'آخر ظهور قبل يومين';
    if (d <= 10) return 'آخر ظهور قبل ' + d + ' أيام';
    if (d < 30) return 'آخر ظهور قبل ' + d + ' يوم';
    return 'آخر ظهور منذ مدة';
  };
  U.seenLabel = function (p) {
    var t = U.seenText(p); if (!t) return '';
    var on = t === 'نشط الآن';
    return '<span class="seen' + (on ? ' on' : '') + '">' + (on ? '<i class="dot-g"></i>' : '') + esc(t) + '</span>';
  };
  U.empty = function (text, icon) { return '<div class="empty">' + U.icon(icon || 'search', 56, '#DCE8F5') + '<p>' + esc(text) + '</p></div>'; };
  U.errorRetry = function (err) { return '<div class="empty err">' + U.icon('wifiOff', 48, '#5B6F86') + '<p>' + esc(SQ.errMsg(err)) + '</p><button type="button" class="btn btn-o" data-retry>إعادة المحاولة</button></div>'; };
  U.spinner = function () { return '<div class="spin-w"><i class="spin"></i></div>'; };
  /* حقل الهاتف: الصفر ثابت قبل الحقل، والمستخدم يكتب 9 أرقام (يتولى app.js ضبط المدخلات في أي حقل .phone-in) */
  U.phoneField = function (o) {
    return '<label class="fld"><span class="fld-l">' + esc(o.label) + '</span><span class="phone-w" dir="ltr"><b>0</b><input class="phone-in" id="' + esc(o.id) + '" type="tel" inputmode="numeric" autocomplete="' + (o.autocomplete || 'tel') + '" placeholder="9xxxxxxxx" value="' + esc(o.value || '') + '" maxlength="12"></span><span class="fld-n">' + esc(o.note || 'لا تكتب الصفر وابدأ بالرقم الذي يليه') + '</span></label>';
  };
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('phone-in')) return;
    var d = t.value.replace(/[٠-٩]/g, function (m) { return String(m.charCodeAt(0) - 1632); }).replace(/\D/g, '');
    if (d.indexOf('249') === 0 && d.length > 9) d = d.substring(3);
    d = d.replace(/^0+/, '').substring(0, 9);
    if (t.value !== d) t.value = d;
  });

  /* ---------- موقع الجهاز ---------- */
  U.detectLocation = function () {
    return new Promise(function (res) {
      if (!navigator.geolocation) { U.toast('المتصفح لا يدعم تحديد الموقع. اختر مدينتك يدويًا'); return res(null); }
      navigator.geolocation.getCurrentPosition(function (pos) {
        var c = SQ.nearestCity(pos.coords.latitude, pos.coords.longitude);
        var l = { lat: pos.coords.latitude, lng: pos.coords.longitude, city_id: c.id, label: c.name, gps: true };
        SQ.store.setLoc(l); res(l);
      }, function (err) { U.toast(err && err.code === 1 ? 'لم يُسمح بالموقع. اختر مدينتك يدويًا' : 'تعذّر تحديد الموقع. اختر مدينتك يدويًا'); res(null); }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 });
    });
  };

  /* ---------- تأثير الدخول/الخروج: شريط صغير يهبط من أعلى ثم يختفي ---------- */
  U.authFx = function (login, name) {
    try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* ignore */ }
    var d = document.createElement('div'); d.className = 'authfx ' + (login ? 'in' : 'out');
    d.innerHTML = U.icon(login ? 'checkCircle' : 'logout', 20) + '<span>' + esc(login ? (name ? 'أهلًا ' + SQ.shortName(name) + '، تم تسجيل الدخول' : 'تم تسجيل الدخول') : 'تم تسجيل الخروج، نراك قريبًا') + '</span>';
    document.body.appendChild(d); setTimeout(function () { d.classList.add('go'); }, 30); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2200);
  };
  U.copy = function (text) {
    return (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { U.toast('تم النسخ'); }, function () {
      var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); U.toast('تم النسخ'); } catch (e) { /* ignore */ } t.remove();
    });
  };
  U.share = function (o) { if (navigator.share) { return navigator.share(o).catch(function () { }); } return U.copy(o.url || o.text || ''); };
})();
