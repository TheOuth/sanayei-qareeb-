/* قريب (الويب الخفيف): مكوّنات الواجهة المشتركة. كلها تعيد نصوص HTML (إلا ما ذُكر)، والنصوص الواردة تُمرَّر عبر SQ.esc. */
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
    if (/^data:image\/(png|jpe?g|webp|gif);base64,/.test(p) || /^https:\/\//.test(p)) return '<span class="av" style="' + style + '"><span class="av-i">' + ini + '</span><img src="' + esc(p) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>';
    return '<span class="av" style="' + style + '"><span class="av-i">' + ini + '</span></span>';
  };
  U._p = {};
  U.reg = function (p) { if (p && p.id != null) U._p[p.id] = p; return p; };
  /* ---------- مساحات الإعلانات (الموقع فقط، مقفلة افتراضيًا، لا تظهر في الطلب/الدفع/المحادثة) ---------- */
  /* اختيار الخدمات: شريط المختار + بحث + تصنيفات مطوية (مشترك بين التسجيل وتعديل الملف) */
  U.svcPicker = function (M, sel) {
    function chip(s) { return '<button type="button" class="chip' + (sel.indexOf(s.id) >= 0 ? ' on' : '') + '" data-sv="' + esc(s.id) + '" data-n="' + esc(s.name) + '">' + esc(s.icon + ' ' + s.name) + '</button>'; }
    var cats = M.cats.map(function (c) {
      var l = M.services.filter(function (s) { return s.cat === c.id; }); if (!l.length) return '';
      var n = l.filter(function (s) { return sel.indexOf(s.id) >= 0; }).length;
      return '<details class="svc"' + (n ? ' open' : '') + '><summary><span style="color:' + esc(c.color) + '">' + esc(c.icon + ' ' + c.name) + '</span><span class="svc-r"><b class="svc-n"' + (n ? '' : ' hidden') + '>' + n + '</b><small>' + l.length + '</small></span></summary><div class="sv-g">' + l.map(chip).join('') + '</div></details>';
    }).join('');
    return '<div class="svp"><div class="svp-sel" id="svSel"></div><label class="fld"><span class="fld-l">ابحث عن خدمة</span><input type="search" id="svQ" autocomplete="off"></label><div id="svNo" class="mute" style="font-size:12.5px;margin:6px 2px" hidden>لا توجد خدمة بهذا الاسم. يمكنك اقتراح خدمة خاصة.</div>' + cats + '</div>';
  };
  U.svcPickerBind = function (el, sel, M) {
    function names() { var o = {}; M.services.forEach(function (s) { o[s.id] = s.icon + ' ' + s.name; }); return o; }
    var NM = names();
    function strip() {
      var b = el.querySelector('#svSel'); if (!b) return;
      b.innerHTML = '<b style="font-size:13.5px">اخترت ' + sel.length + ' من 3</b>' + (sel.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + sel.map(function (id) { return '<button type="button" class="chip on" data-sx="' + esc(id) + '">' + esc(NM[id] || id) + ' ✕</button>'; }).join('') + '</div>' : '<div class="mute" style="font-size:12.5px;margin-top:4px">ابحث أو افتح تصنيفًا واختر خدماتك</div>');
      el.querySelectorAll('details.svc').forEach(function (d) { var n = d.querySelectorAll('[data-sv].on').length, nb = d.querySelector('.svc-n'); nb.textContent = n; nb.hidden = !n; });
    }
    function toggle(id) {
      var k = sel.indexOf(id);
      if (k >= 0) sel.splice(k, 1); else { if (sel.length >= 3) return U.toast('يمكنك اختيار 3 خدمات كحد أقصى'); sel.push(id); }
      el.querySelectorAll('[data-sv="' + id + '"]').forEach(function (x) { x.classList.toggle('on', sel.indexOf(id) >= 0); });
      strip();
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-sv],[data-sx]') : null; if (!b || !el.contains(b)) return;
      toggle(b.getAttribute('data-sv') || b.getAttribute('data-sx'));
    });
    el.addEventListener('input', function (e) {
      if (e.target.id !== 'svQ') return;
      var q = e.target.value.trim(), any = false;
      el.querySelectorAll('details.svc').forEach(function (d) {
        var hit = 0;
        d.querySelectorAll('[data-sv]').forEach(function (c) { var m = !q || c.getAttribute('data-n').indexOf(q) >= 0; c.hidden = !m; if (m) hit++; });
        d.hidden = !!q && !hit; if (q) d.open = hit > 0; if (hit) any = true;
      });
      var no = el.querySelector('#svNo'); if (no) no.hidden = !q || any;
    });
    strip();
  };

  U.adSlot = function (name) { return '<div class="adslot" hidden data-ad="' + name + '"><span class="adl">إعلان</span><div class="adbox"></div></div>'; };
  var adCfg = null;
  U.adInit = function (root) {
    var slots = U.$$ ? U.$$('.adslot', root) : [].slice.call((root || document).querySelectorAll('.adslot'));
    if (!slots.length) return;
    if (!adCfg) adCfg = SQ.rpc('ads_config').catch(function () { return null; });
    adCfg.then(function (c) {
      if (!c || c.on !== true || !/^ca-pub-\d+$/.test(c.client || '') || !/^\d+$/.test(c.slot || '')) return;
      if (!document.getElementById('adsjs')) { var s = document.createElement('script'); s.id = 'adsjs'; s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + c.client; document.head.appendChild(s); }
      slots.forEach(function (el) {
        if (!document.body.contains(el) || el.getAttribute('data-done')) return;
        el.setAttribute('data-done', '1'); el.hidden = false;
        var ins = document.createElement('ins'); ins.className = 'adsbygoogle'; ins.style.display = 'block';
        ins.setAttribute('data-ad-client', c.client); ins.setAttribute('data-ad-slot', c.slot); ins.setAttribute('data-ad-format', 'auto'); ins.setAttribute('data-full-width-responsive', 'true');
        el.querySelector('.adbox').appendChild(ins);
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { el.hidden = true; return; }
        new MutationObserver(function () { if (ins.getAttribute('data-ad-status') === 'unfilled') el.hidden = true; }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
      });
    });
  };
  U.tierBadge = function (p, size, tip, outl) {
    var t = SQ.meta.tierOfProvider(p); if (!t) return '';
    U.reg(p); var s = size || 17;
    if (outl) { s = Math.round(s * 1.156); return '<img class="tier" src="img/badge-' + t + '-w.png" width="' + s + '" height="' + s + '" alt="شارة ' + SQ.meta.tierName(t) + '">'; }
    return '<img class="tier"' + (tip ? ' data-btip="' + esc(p.id) + '" style="cursor:pointer"' : '') + ' src="img/badge-' + t + '.png" width="' + s + '" height="' + s + '" alt="شارة ' + SQ.meta.tierName(t) + '">';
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
  U.views = function (p, short, force) {
    var n = +p.views || 0; if (n <= 0 && !force) return '';
    return '<span class="vw">' + U.icon('eye', 12, 'currentColor') + n + (short ? '' : ' مشاهدة') + '</span>';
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


  /* ======== مكوّنات مشتركة (تُستعمل في عدة شاشات) ======== */
  U.css('shared', '.rr{display:inline-grid;place-items:center;position:relative;vertical-align:middle}.rr svg{position:absolute;inset:0;transform:rotate(-90deg)}.rr b{position:relative;font-weight:800}.rr-l{display:inline-flex;align-items:center;gap:8px}.rr-l b{font-size:13px}.rr-l small{display:block;font-size:11.5px;color:var(--mute)}' +
    '.sn{margin-bottom:10px;background:#FFF4D6;border:1px solid #F0C95A;border-radius:14px}.sn-h{display:flex;align-items:center;gap:8px;width:100%;padding:9px 12px;border:0;background:none;cursor:pointer;color:#6B4A00;font-weight:800;font-size:13.5px;text-align:start}.sn-b{display:none;padding:0 12px 12px;color:#6B4A00;line-height:1.6;font-size:13px;white-space:pre-line}.sn.open .sn-b{display:block}.sn.open .sn-c{transform:rotate(180deg)}' +
    '.regnote{margin-bottom:14px;padding:12px;background:#FFF4D6;border:1px solid #F0C95A;border-radius:12px;display:flex;gap:8px;color:#6B4A00;line-height:1.5;font-weight:600}' +
    '.spamtip{margin-top:8px;padding:10px;background:#FFF6E5;border-radius:12px;display:flex;gap:8px;font-size:12.5px;line-height:1.5;color:#7A5A12}' +
    '.joined{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:20px;background:rgba(43,140,240,.08);border:1px solid rgba(43,140,240,.22);font-size:12px;font-weight:700;color:var(--navy)}' +
    '.msc{padding:12px 14px 14px;background:#fff;border:1px solid var(--hair);border-radius:16px}.msc-h{display:flex;align-items:center;gap:6px;font-weight:800;font-size:15px}.msc-h small{color:var(--mute);font-weight:700;font-size:13px}.msc-h .btn-t{margin-inline-start:auto;font-size:13px}.msc-w{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.msc-i{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border-radius:12px;font-weight:800;font-size:13.5px;border:1px solid}.msc-i span{font-size:18px}' +
    '.btip{display:inline-block;margin-top:2px;color:#2B8CF0;font-size:12.5px;font-weight:700;cursor:pointer}.bs{display:grid;justify-items:center;text-align:center;gap:6px;padding:4px 0 6px}.bs-i{width:76px;height:76px;border-radius:50%;background:var(--bg2,#F2F6FC);display:grid;place-items:center}.bs-t{font-size:18px}.bs-p{margin:0 0 8px;color:var(--mute);line-height:1.6;font-size:14px}.bs .btn{width:100%}' +
    '.bh-top{display:flex;align-items:center;gap:10px;padding:6px 0}.bh-top b{display:block;font-size:15px}.bh-top small{color:var(--mute);font-size:12px}.bh-n{margin:6px 0;color:#2B8CF0;font-size:12.5px;font-weight:600}.bh-bar{height:5px;border-radius:3px;background:var(--hair);overflow:hidden;margin:10px 0 5px}.bh-bar i{display:block;height:100%;background:#2B8CF0}.bh-hr{border:0;border-top:1px solid var(--hair);margin:14px 0 8px}.bh-t{font-size:13.5px}.bh-l{display:flex;gap:8px;align-items:flex-start;padding:5px 0;font-size:12.5px;line-height:1.5}.bh-l span{color:var(--mute)}.bh-l b{color:var(--ink,#1B2733)}.bh-f{font-size:11.5px;line-height:1.6;margin-top:8px}'+
    '.pcards-t{display:flex;align-items:center;justify-content:center;gap:6px;font-weight:800;font-size:14.5px;color:var(--navy);margin-bottom:10px}.pcards{display:flex;flex-wrap:wrap;gap:10px}.pcard{flex:1 1 calc(50% - 5px);min-width:0;display:flex;align-items:center;gap:10px;padding:12px;border-radius:14px;color:#fff;text-decoration:none;box-shadow:0 5px 12px rgba(0,0,0,.18)}.pcards.one .pcard{flex-basis:100%}.pcard-g{width:38px;height:38px;border-radius:10px;background:rgba(255,255,255,.2);display:grid;place-items:center;flex:none}.pcard-t{flex:1;min-width:0}.pcard-t b{display:block;font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pcard-t small{display:block;font-size:11px;font-weight:600;opacity:.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}');

  U.reply = function (p, size, label) {
    var v = p.reply_pct; if (v == null) return '';
    var pct = Math.max(0, Math.min(100, Math.round(+v))), s = size || 36, st = s / 9, r = (s - st) / 2, c = 2 * Math.PI * r;
    var col = pct >= 80 ? '#1A7F4B' : pct >= 50 ? '#B45309' : '#B42318';
    var ring = '<span class="rr" style="width:' + s + 'px;height:' + s + 'px" title="سرعة الرد"><svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '"><circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-opacity=".15" stroke-width="' + st + '"/><circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + st + '" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100) + ' ' + c + '"/></svg><b style="font-size:' + (s * .30) + 'px;color:' + col + '">' + pct + '%</b></span>';
    return label ? '<span class="rr-l">' + ring + '<span><b>سرعة الرد</b><small>ردّ خلال 15 دقيقة على ' + pct + '% من الطلبات</small></span></span>' : ring;
  };
  U.replyRing = U.reply;
  var SAFE_C = ['لا تحوّل أي مبلغ مالي قبل اكتمال الخدمة بالكامل واستلامها.', 'الدفع والتسليم يتمّان وجهًا لوجه بعد التأكد من إنجاز الخدمة.'];
  var SAFE_P = ['لا تشترِ أي شيء على حسابك الخاص (مواد أو أدوات) قبل الاتفاق مع الزبون وسداد ثمنها.', 'لا تنفّذ خدمات في مناطق غير آمنة أو أماكن مشبوهة.', 'اذهب لتنفيذ الخدمات في أوقات آمنة، وحافظ على نفسك.'];
  var SAFE_F = 'التطبيق غير مسؤول عن أي تصرفات أو معاملات تتم خارج هذه التعليمات.';
  U.safetyNote = function (provider) {
    var txt = (provider ? SAFE_P : SAFE_C).map(function (x) { return '• ' + x; }).join('\n') + '\n• ' + SAFE_F;
    return '<div class="sn"><button type="button" class="sn-h" data-sn>' + U.icon('shield', 18, '#9A6B00') + '<span class="grow">حافظ على حقك</span><span class="sn-c">' + U.icon('chevD', 20, '#9A6B00') + '</span></button><div class="sn-b">' + esc(txt) + '</div></div>';
  };
  /* تنبيه واضح قبل طلب الخدمة (للزبون) وقبل قبول الطلب (لمقدم الخدمة): يرجع Promise بقيمة true عند الموافقة */
  /* الفرز: خيارات موحدة + ترتيب محلي مستقر (المتاحون أولًا ثم المفتاح) */
  U.SORTS = [['', 'الأنسب'], ['near', 'الأقرب'], ['rating', 'الأعلى تقييمًا'], ['reply', 'الأسرع ردًا'], ['oldest', 'الأقدم انضمامًا'], ['jobs', 'الأكثر تنفيذًا']];
  U.sortSelect = function (v) {
    return '<label class="srt"><span>فرز</span><select data-sort aria-label="فرز حسب">' + U.SORTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
  };
  /* المسافة لا تظهر لصاحب الملف نفسه */
  U.distOf = function (p) { return (SQ.store && SQ.store.pid && p && String(p.id == null ? p.provider_id : p.id) === String(SQ.store.pid)) ? null : (p ? p.distance_km : null); };
  U.sortItems = function (items, k) {
    if (!k) return items;
    var key = function (p) {
      if (k === 'near') return p.distance_km == null ? 1e9 : +p.distance_km;
      if (k === 'rating') return p.rating == null ? 1 : -(+p.rating);
      if (k === 'reply') return p.reply_pct == null ? 1 : -(+p.reply_pct);
      if (k === 'oldest') return p.joined ? Date.parse(p.joined) || 9e15 : 9e15;
      return -(+p.jobs || 0);
    };
    return items.map(function (p, i) { return { p: p, i: i, a: p.available === true ? 0 : 1, k: key(p) }; })
      .sort(function (x, y) { return x.k - y.k || x.a - y.a || x.i - y.i; }).map(function (x) { return x.p; });
  };
  U.commissionLine = function (c) {
    if (c == null || c === '') return '';
    c = +c; if (!(c > 0)) return 'لا توجد عمولة على هذه الخدمة.';
    return 'عمولة هذه الخدمة: ' + String(Math.round(c)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' جنيه، تُدفع للمنصة بعد إتمام الخدمة.';
  };
  U.safetyConfirm = function (provider, okLabel, commission) {
    return new Promise(function (res) {
      var done = false; function fin(v) { if (!done) { done = true; res(v); } }
      U.dialog({
        body: '<div style="text-align:center">' + U.icon('shield', 38, '#B7791F') + '</div><h3 style="text-align:center;margin:8px 0 10px">' + (provider ? 'تنبيه مهم قبل قبول الطلب' : 'تنبيه مهم قبل طلب الخدمة') + '</h3>' +
          '<ul class="sfl">' + (provider ? SAFE_P : SAFE_C).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="sff">' + esc(SAFE_F) + '</p>' + (provider && commission != null ? '<p class="sfc">' + U.icon('wallet', 18, '#1B6EDB') + '<span>' + esc(U.commissionLine(commission)) + '</span></p>' : ''),
        onClose: function () { fin(false); },
        actions: [{ label: okLabel, primary: true, cb: function () { fin(true); } }, { label: 'إلغاء', cb: function () { fin(false); } }]
      });
    });
  };
  U.on(document, 'click', '[data-sn]', function (e, el) { el.parentNode.classList.toggle('open'); });
  U.spamTip = function () { return '<div class="spamtip">' + U.icon('info', 18, '#B7791F') + '<span>إذا لم تصلك الرسالة، افتح بريدك وراجع مجلد الرسائل غير المرغوب فيها (Spam).</span></div>'; };
  U.registrationNote = function () { return '<div class="regnote">' + U.icon('info', 20, '#9A6B00') + '<span>التسجيل خاص بمقدمي الخدمات. إذا كنت تبحث عن خدمة فلا تحتاج إلى تسجيل.</span></div>'; };
  U.joinedChip = function (p) { var l = SQ.joinedLabel(p.joined); return l ? '<span class="joined">' + U.icon('calendar', 15, '#2B8CF0') + 'عضو منذ ' + esc(l) + '</span>' : ''; };
  U.myServicesCard = function (p, withEdit) {
    var ids = (p.services || []).map(String); if (!ids.length) return '';
    var chips = ids.map(function (id) {
      var s = SQ.meta.service(id), col = SQ.meta.cat(s ? s.cat : 'other').color || '#5B6F86';
      return '<span class="msc-i" style="background:' + col + '1A;border-color:' + col + '59;color:' + col + '"><span>' + esc(s ? s.icon : '🔧') + '</span><b style="color:#10233A">' + esc(SQ.meta.serviceName(id)) + '</b></span>';
    }).join('');
    return '<div class="msc"><div class="msc-h">' + U.icon('tool', 18, '#2B8CF0') + 'خدماتك <small>' + ids.length + '</small>' + (withEdit ? '<button type="button" class="btn-t" data-go="/edit">تعديل</button>' : '') + '</div><div class="msc-w">' + chips + '</div></div>';
  };
  /* الضغط على الشارة في ملف مقدم الخدمة: تلميحة زرقاء صغيرة 3 ثوانٍ «كيف أحصل على التوثيق؟» تفتح الصفحة المستقلة (لا تُفتح إلا من هنا) */
  var _btT = 0;
  U.badgeTip = function (id, own, anchor) {
    clearTimeout(_btT); var old = document.querySelector('.btipf'); if (old) old.remove();
    var tip = document.createElement('a'); tip.className = 'btipf'; tip.setAttribute('role', 'link'); tip.textContent = 'كيف أحصل عليها؟'; document.body.appendChild(tip);
    var r = anchor ? anchor.getBoundingClientRect() : { top: 120, left: 40, right: 60, width: 20 }, w = tip.offsetWidth, vw = document.documentElement.clientWidth;
    var left = Math.max(8, Math.min(r.left - 6, vw - w - 8)); tip.style.left = left + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 10) + 'px';
    tip.style.setProperty('--ax', Math.max(10, Math.min(w - 16, r.left + r.width / 2 - left - 5)) + 'px');
    function kill() { clearTimeout(_btT); tip.remove(); document.removeEventListener('click', away, true); }
    function away(e) { if (e.target !== tip) kill(); }
    tip.addEventListener('click', function (e) { e.stopPropagation(); kill(); SQ.badgeFrom = { id: String(id), own: !!own }; SQ.go('/badge/' + encodeURIComponent(id)); });
    setTimeout(function () { document.addEventListener('click', away, true); }, 0);
    _btT = setTimeout(kill, 3500);
  };
  /* محتوى صفحة «كيف حصل على الشارة» */
  U.badgeHowHtml = function (p, own) {
    var M = SQ.meta, jobs = +p.jobs || 0, t = M.tierOfProvider(p), gs = String(p.gray_status || ''), ORD = ['', 'gray', 'green', 'blue', 'gold'], rk = ORD.indexOf(t), byJobs = ORD.indexOf(M.tierOf ? M.tierOf(jobs) : (jobs >= 100 ? 'gold' : jobs >= 25 ? 'blue' : jobs >= 5 ? 'green' : '')), granted = rk >= 2 && byJobs < rk, next = rk >= 4 ? null : rk >= 3 ? 100 : rk >= 2 ? 25 : 5, left = next == null ? 0 : Math.max(0, next - jobs);
    var pct = next == null ? 100 : Math.min(100, Math.round(jobs * 100 / next));
    var note = own && gs === 'pending' ? 'ملفك مكتمل وبانتظار موافقة الإدارة على الشارة الرمادية' : own && gs === 'rejected' ? 'لم تُمنح الشارة الرمادية. راجع بياناتك وتواصل مع الدعم' : granted ? 'ممنوحة من الإدارة' : '';
    function lv(b, l, h) { return '<div class="bh-l"><img src="img/badge-' + b + '.png" width="18" height="18" alt=""><span><b>' + l + ':</b> ' + h + '</span></div>'; }
    return '<div class="bh-top"><span>' + (t ? '<img src="img/badge-' + t + '.png" width="40" height="40" alt="">' : U.icon('verified', 36, '#9AA7B8')) + '</span><div><b>' + esc(t ? 'شارة ' + M.tierName(t) : 'بدون شارة') + '</b><small>' + esc(p.name ? SQ.shortName(p.name) : '') + ' · ' + jobs + ' أعمال مؤكدة</small></div></div>' +
      (note ? '<p class="bh-n">' + esc(note) + '</p>' : '') +
      (next == null ? '<p class="bh-n" style="color:#1FA463">وصلت لأعلى مستوى من الشارات</p>' : '<div class="bh-bar"><i style="width:' + pct + '%"></i></div><small class="mute">باقي ' + left + ' للشارة التالية (' + jobs + ' من ' + next + ')</small>') +
      '<hr class="bh-hr"><b class="bh-t">المستويات</b>' + lv('gray', 'رمادية', 'اكتمال بيانات الملف ومراجعة الإدارة لها') + lv('green', 'خضراء', '5 معاملات ناجحة') + lv('blue', 'زرقاء', '25 معاملة ناجحة') + lv('gold', 'ذهبية', '100 معاملة ناجحة') +
      '<p class="mute bh-f">تُحسب المعاملة الناجحة عندما يقول العميل «تمت الخدمة» ويؤكدها مقدم الخدمة، ومن عملاء مختلفين.</p>';
  };
  /* بطاقات المنصات في إشعارات المسابقات: مستطيلة، والرابط مخفي خلف البطاقة */
  var BR = { facebook: ['فيسبوك', 'linear-gradient(225deg,#1877F2,#0B5BD3)', 'صفحتنا على فيسبوك'], instagram: ['إنستغرام', 'linear-gradient(225deg,#F58529,#DD2A7B,#8134AF)', 'حسابنا على إنستغرام'], tiktok: ['تيك توك', 'linear-gradient(225deg,#25F4EE,#111,#FE2C55)', 'حسابنا على تيك توك'], x: ['X', 'linear-gradient(225deg,#1B1B1B,#000)', 'حسابنا على X'], youtube: ['يوتيوب', 'linear-gradient(225deg,#FF0000,#B80000)', 'قناتنا على يوتيوب'], telegram: ['تيليجرام', 'linear-gradient(225deg,#2AABEE,#1C93D6)', 'قناتنا على تيليجرام'], whatsapp: ['واتساب', 'linear-gradient(225deg,#25D366,#128C7E)', 'تواصل عبر واتساب'], play: ['Google Play', 'linear-gradient(225deg,#00C26E,#0A7AFF)', 'حمّل من متجر Google'], site: ['الموقع الإلكتروني', 'linear-gradient(225deg,#2E92F5,#0A3B94)', 'افتح موقع ساهلة'], apk: ['تحميل التطبيق', 'linear-gradient(225deg,#FF9F1C,#E4572E)', 'حزمة التثبيت من الموقع'], link: ['رابط', 'linear-gradient(225deg,#5B6F8C,#2B3C57)', 'اضغط للفتح'] };
  IC.store = '<path d="M3 3l17 9-17 9V3z"/><path d="M3 3l11 9M3 21l11-9"/>'; IC.globe = '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>';
  var BG = { facebook: '<b style="font-size:27px;font-weight:900;line-height:1">f</b>', instagram: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"><rect x="1.5" y="1.5" width="21" height="21" rx="7"/><circle cx="12" cy="12" r="5"/><circle cx="18" cy="6" r="1.2" fill="#fff" stroke="none"/></svg>', tiktok: U.icon('music', 23, '#fff'), x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-linecap="round"><path d="M3 2.5l18 19" stroke-width="3"/><path d="M21 2.5L3 21.5" stroke-width="2"/></svg>', youtube: '<svg width="24" height="24" viewBox="0 0 24 24"><rect x="0" y="4" width="24" height="16" rx="5" fill="#fff"/><path d="M10 8.5l5 3.5-5 3.5z" fill="#D00000"/></svg>', telegram: U.icon('send', 21, '#fff'), whatsapp: U.icon('chat', 21, '#fff'), play: U.icon('store', 23, '#fff'), site: U.icon('globe', 23, '#fff'), apk: U.icon('download', 23, '#fff'), link: U.icon('external', 22, '#fff') };
  U.promoLinksOf = function (raw) {
    try { var v = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!Array.isArray(v)) return []; return v.filter(function (e) { return e && BR[e.p] && /^https:\/\//.test(String(e.u || '')); }).map(function (e) { return { p: e.p, u: String(e.u), l: String(e.l || '') }; }); } catch (e) { return []; }
  };
  U.promoCards = function (links) {
    if (!links || !links.length) return '';
    return '<div class="pcards-t">' + U.icon('touch', 18, '#2B8CF0') + 'اضغط للانتقال</div><div class="pcards' + (links.length === 1 ? ' one' : '') + '">' + links.map(function (l) {
      var b = BR[l.p]; return '<a class="pcard" href="' + esc(l.u) + '" target="_blank" rel="noopener noreferrer" style="background:' + b[1] + '"><span class="pcard-g">' + BG[l.p] + '</span><span class="pcard-t"><b>' + b[0] + '</b><small>' + esc(l.l || b[2]) + '</small></span>' + U.icon('chevL', 16, '#fff') + '</a>';
    }).join('') + '</div>';
  };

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
  /* الصفحة التالية تُحمَّل من جديد، لذا يُحفظ التأثير ويظهر بعد التحميل */
  U.authFx = function (login, name) { try { sessionStorage.setItem('sq_fx', JSON.stringify([login ? 1 : 0, name || ''])); } catch (e) { U.showFx(login, name); } };
  U.takeFx = function () { try { var v = sessionStorage.getItem('sq_fx'); if (v) { sessionStorage.removeItem('sq_fx'); var a = JSON.parse(v); U.showFx(!!a[0], a[1]); } } catch (e) { /* ignore */ } };
  U.showFx = function (login, name) {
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
  /* تذكير موسمي للرئيسية */
  U.season = function (now) {
    var d = now || new Date(), m = d.getMonth() + 1, y = d.getFullYear(), t0 = Date.UTC(y, d.getMonth(), d.getDate());
    var ram = [[2027, 2, 8], [2028, 1, 28], [2029, 1, 17], [2030, 1, 6]];
    for (var i = 0; i < ram.length; i++) { var diff = Math.round((Date.UTC(ram[i][0], ram[i][1] - 1, ram[i][2]) - t0) / 864e5); if (diff >= 0 && diff <= 14) return { key: 'ram' + ram[i][0], emoji: '🌙', title: 'رمضان قريب', text: 'جهّز بيتك: نظافة عميقة، دهان، وفحص الأجهزة قبل الزحمة.', svc: 'cleaning' }; }
    if (m >= 3 && m <= 4) return { key: 'hot' + y, emoji: '❄️', title: 'الصيف قادم', text: 'حان وقت صيانة وتنظيف المكيفات قبل أن تشتد الحرارة.', svc: 'ac' };
    if (m >= 5 && m <= 6) return { key: 'rain' + y, emoji: '🌧️', title: 'قبل الخريف', text: 'افحص الأسطح والتسريبات وتصريف المياه قبل الأمطار.', svc: 'plumbing' };
    if (m >= 7 && m <= 9) return { key: 'wet' + y, emoji: '⚡', title: 'موسم الأمطار', text: 'تأكد من سلامة التوصيلات الكهربائية والأسلاك المكشوفة.', svc: 'electric' };
    return null;
  };
  U.seasonCard = function () {
    var s = U.season(); if (!s || SQ.store.get('season_x') === s.key) return '';
    var sv = SQ.meta.service(s.svc);
    return '<div class="seas"' + (sv ? ' data-go="/service/' + esc(s.svc) + '" role="link"' : '') + '><span class="seas-e">' + s.emoji + '</span><div class="grow"><b>' + esc(s.title) + '</b><p>' + esc(s.text) + '</p>' + (sv ? '<small>اعرض ' + esc(sv.name) + ' ›</small>' : '') + '</div><button type="button" class="seas-x" data-seasx="' + esc(s.key) + '" aria-label="إخفاء">' + U.icon('x', 18, '#6B4A00') + '</button></div>';
  };
  /* بطاقة مقدم الخدمة كصورة قابلة للمشاركة */
  U.loadQr = function () {
    return new Promise(function (res) {
      if (SQ.qr) return res(true);
      var sc = document.createElement('script'); sc.src = 'js/qr.js?v=' + (SQ.ver || '1'); sc.onload = function () { res(!!SQ.qr); }; sc.onerror = function () { res(false); }; document.head.appendChild(sc);
    });
  };
  U.shareCard = function (p) {
    var link = SQ.profileLink(p.username), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), M = SQ.meta, jobs = +p.jobs || 0, rt = p.rating == null ? '—' : Math.round(p.rating / 5 * 100) + '%';
    var F = 'Readex Pro, Tahoma, sans-serif', NAVY = '#0F2A4A', BLUE = '#2B8CF0', tier = M.tierOfProvider(p);
    var sv0 = (p.services || [])[0], head = [sv0 ? M.serviceName(String(sv0)) : '', M.cityName ? M.cityName(p.city_id) : ''].filter(Boolean).join(' · ');
    function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function img(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
    function fit(t, px, wt, max) { g.font = wt + ' ' + px + 'px ' + F; t = String(t); while (g.measureText(t).width > max && t.length > 2) t = t.slice(0, -2) + '…'; return t; }
    var ph = String(p.photo || ''), photoUrl = ph && !/^https?:|^data:/.test(ph) ? '' : ph;
    return Promise.all([img(photoUrl), img(tier ? 'img/badge-' + tier + '.png' : ''), U.loadQr()]).then(function (im) {
      /* الخلفية: تدرّج أزرق مع دوائر زخرفية */
      var gr = g.createLinearGradient(W, 0, 0, H); gr.addColorStop(0, '#2B8CF0'); gr.addColorStop(1, '#154FA8'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.07)'; [[1000, 120, 260], [80, 1180, 330], [980, 1250, 170], [60, 260, 120]].forEach(function (a) { g.beginPath(); g.arc(a[0], a[1], a[2], 0, 7); g.fill(); });
      g.fillStyle = 'rgba(255,255,255,.14)'; for (var x = 0; x < 6; x++) for (var y = 0; y < 3; y++) { g.beginPath(); g.arc(120 + x * 26, 1270 + y * 22, 3, 0, 7); g.fill(); }
      g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '900 66px ' + F; g.fillText('ساهلة', W - 70, 118);
      g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 30px ' + F; g.fillText('خدمتك أسهل وأقرب', 70, 112);
      /* البطاقة البيضاء */
      g.save(); g.shadowColor = 'rgba(8,30,70,.35)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = '#fff'; rr(60, 165, W - 120, 1030, 56); g.fill(); g.restore();
      /* الصورة يمينًا */
      var R = 112, cx = W - 60 - 52 - R, cy = 165 + 52 + R;
      g.beginPath(); g.arc(cx, cy, R + 12, 0, 7); g.fillStyle = tier === 'gold' ? '#F2B40C' : tier === 'green' ? '#34B25A' : BLUE; g.fill();
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      if (im[0]) { var iw = im[0].width, ih = im[0].height, sc = Math.max(R * 2 / iw, R * 2 / ih); g.drawImage(im[0], cx - iw * sc / 2, cy - ih * sc / 2, iw * sc, ih * sc); }
      else { g.fillStyle = '#EAF3FE'; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.fillStyle = BLUE; g.textAlign = 'center'; g.font = '800 120px ' + F; g.fillText(String(p.name || '').charAt(0), cx, cy + 42); }
      g.restore();
      /* الاسم وعلامة التوثيق ثم الخدمة */
      var tx = cx - R - 46, maxW = tx - 120 - (im[1] ? 64 : 0); g.textAlign = 'right'; g.fillStyle = NAVY;
      var nm = fit(p.name || '', 54, 800, maxW); g.font = '800 54px ' + F; g.fillText(nm, tx, cy - 14);
      if (im[1]) { var nw = g.measureText(nm).width; g.drawImage(im[1], tx - nw - 64, cy - 14 - 46, 52, 52); }
      g.fillStyle = BLUE; g.fillText(fit(head, 36, 700, tx - 100), tx, cy + 44);
      if (p.username) { g.fillStyle = '#7A8CA3'; g.font = '600 30px ' + F; g.direction = 'ltr'; g.textAlign = 'right'; g.fillText('@' + p.username, tx, cy + 98); g.direction = 'rtl'; }
      /* الإحصاءات */
      var sy = 165 + 52 + R * 2 + 56; g.fillStyle = '#F2F7FE'; rr(100, sy, W - 200, 150, 34); g.fill();
      var st = [[String(jobs), 'خدمة مكتملة'], [rt, 'التقييم'], [String(+p.views || 0), 'مشاهدة']];
      g.textAlign = 'center'; st.forEach(function (a, i) { var x = 880 - i * 340; g.fillStyle = NAVY; g.font = '800 60px ' + F; g.fillText(a[0], x, sy + 72); g.fillStyle = '#5B6F86'; g.font = '600 28px ' + F; g.fillText(a[1], x, sy + 120); if (i < 2) { g.fillStyle = '#D5E3F5'; g.fillRect(x - 170 - 1, sy + 30, 2, 90); } });
      /* باركود الملف */
      var q = im[2] && SQ.qr ? SQ.qr(link) : null, qy = sy + 150 + 44, QS = 330;
      if (q) {
        var pad = 24, cell = Math.floor(QS / q.n), qs = cell * q.n, qx = (W - qs) / 2;
        g.fillStyle = '#fff'; g.strokeStyle = '#D5E3F5'; g.lineWidth = 3; rr(qx - pad, qy - pad, qs + pad * 2, qs + pad * 2, 28); g.fill(); g.stroke();
        g.fillStyle = NAVY; for (var r2 = 0; r2 < q.n; r2++) for (var c2 = 0; c2 < q.n; c2++) if (q.dark(r2, c2)) g.fillRect(qx + c2 * cell, qy + r2 * cell, cell, cell);
        qy += qs + pad + 44;
      } else qy += 60;
      g.textAlign = 'center'; g.fillStyle = NAVY; g.font = '800 34px ' + F; g.fillText('امسح الرمز لفتح ملفي في ساهلة', W / 2, qy);
      g.direction = 'ltr'; g.fillStyle = '#1B5FC4'; g.font = '700 30px ' + F; g.fillText(link.replace(/^https?:\/\//, ''), W / 2, qy + 50); g.direction = 'rtl';
      g.fillStyle = '#fff'; g.font = '700 38px ' + F; g.fillText('اطلب الخدمة من أقرب مقدم خدمة ليك', W / 2, 1278);
      return c;
    });
  };
  U.shareCardDialog = function (p) {
    var text = String(p.name) + ' على ساهلة\n' + SQ.profileLink(p.username);
    U.shareCard(p).then(function (c) {
      c.style.cssText = 'width:100%;max-width:340px;border-radius:14px;display:block;margin:0 auto';
      c.toBlob(function (blob) {
        var file = blob ? new File([blob], 'sahla-card.png', { type: 'image/png' }) : null;
        U.dialog({ title: 'بطاقة للمشاركة', body: '<div id="scHost"></div>', onOpen: function (ov) { ov.querySelector('#scHost').appendChild(c); }, actions: [
          { label: 'مشاركة الصورة', primary: true, cb: function () {
            if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: text }).catch(function () { });
            else if (blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sahla-card.png'; document.body.appendChild(a); a.click(); a.remove(); }
          } },
          { label: 'مشاركة الرابط فقط', cb: function () { U.share({ text: text }); } }] });
      }, 'image/png');
    });
  };
  U.share = function (o) { if (navigator.share) { return navigator.share(o).catch(function () { }); } return U.copy(o.url || o.text || ''); };
})();
