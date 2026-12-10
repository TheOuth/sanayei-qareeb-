(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }, S = window.SQS, LS = 'sqs_v1';
  var st = { aud: 'c', idx: 0, size: 'p', headFont: 'baloo', bodyFont: 'tajawal', theme: 'blue', iconSet: '3d', custom: {}, showLogo: true, brandOn: true, brand: 'قريب', photoMode: 'card', kash: 0, social: ['fb', 'ig', 'x', 'tt'], site: 'saqapp.net/garib', label: 'قريب', playText: 'متوفر على Google Play', fields: {}, tab: 'tpl' };
  try { Object.assign(st, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
  if (st.icons === false) { st.iconSet = 'off'; delete st.icons; }
  var photo = null, customImg = null, pos = { x: 0, y: 0, z: 1 }, dim = 0.6, busy = $('#busy'), cv = $('#cv'), timer = 0, sel = null, hits = [];
  var NCHIP = { glass: 2, rings: 0, ghost: 3, trio: 3, arch: 3, photo: 3, hub: 6, cards: 4 };
  var NAMES = { head: 'العنوان', sub: 'السطر الداعم', cta: 'الزر', ghost: 'الكلمة الكبيرة' };
  function save() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } }
  function cur() { return S.DATA[st.idx]; }
  function F() { return st.fields[st.idx] = st.fields[st.idx] || {}; }
  function list() { return S.DATA.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return x.d.a === st.aud; }); }

  // ---------- القوائم
  function fillTpl() {
    var L = list(); if (!L.some(function (x) { return x.i === st.idx; })) st.idx = L[0].i;
    var html = '', g = null, k = 0;
    L.forEach(function (x) {
      var gg = x.d.g || '';
      if (gg !== g) { if (g !== null) html += '</optgroup>'; html += '<optgroup label="' + gg + '">'; g = gg; }
      html += '<option value="' + x.i + '">' + (++k) + ' — ' + x.d.n + '</option>';
    });
    $('#tpl').innerHTML = html + '</optgroup>'; $('#tpl').value = st.idx; $('#tplCount').textContent = '(' + L.length + ' قالباً)';
  }
  $('#sizes').innerHTML = Object.keys(S.SIZES).map(function (k) { return '<button type="button" data-z="' + k + '">' + S.SIZES[k].n + '<br><small>' + (S.SIZES[k].d||'') + '</small></button>'; }).join('');
  var fopts = S.FONTS.map(function (f) { return '<option value="' + f.id + '">' + f.n + '</option>'; }).join('');
  $('#hf').innerHTML = fopts; $('#bf').innerHTML = fopts;
  $('#themes').innerHTML = Object.keys(S.THEMES).map(function (k) { var t = S.THEMES[k]; return '<button type="button" data-t="' + k + '" title="' + t.n + '" style="background:linear-gradient(135deg,' + t.c1 + ',' + t.c2 + ')"></button>'; }).join('');
  var soc = { fb: 'فيسبوك', ig: 'إنستغرام', x: 'X', tt: 'تيك توك', wa: 'واتساب' };
  $('#soc').innerHTML = Object.keys(soc).map(function (k) { return '<label><input type="checkbox" data-s="' + k + '"> ' + soc[k] + '</label>'; }).join('');

  // ---------- تحميل القالب
  function loadTpl() {
    var d = cur(), f = F();
    ['head', 'sub', 'cta', 'ghost'].forEach(function (k) { $('#' + k).value = f[k] != null ? f[k] : d[k]; });
    if (!f.theme) f.theme = d.theme; st.theme = f.theme;
    buildChips(); sel = null; loadCustom(); ui();
  }
  function buildChips() {
    var d = cur(), f = F(), n = NCHIP[d.layout] != null ? NCHIP[d.layout] : 3, h = '';
    for (var i = 0; i < n; i++) h += '<label>عنصر ' + (i + 1) + '<input data-c="' + i + '" value="' + String(f['c' + i] != null ? f['c' + i] : (d.chips[i] || '')).replace(/"/g, '&quot;') + '"></label>';
    $('#chipBox').innerHTML = h; $('#chipBox').hidden = !n;
    $('#ghostW').hidden = d.layout !== 'ghost';
  }
  function loadCustom() {
    var u = st.custom[cur().n + cur().a]; customImg = null;
    if (u) { var im = new Image(); im.onload = function () { customImg = im; ui(); draw(); }; im.src = u; }
  }
  function mark(sel_, attr, val) { $$(sel_).forEach(function (b) { b.classList.toggle('on', b.getAttribute(attr) === val); }); }
  function ui() {
    mark('#sizes button', 'data-z', st.size); mark('#aud button', 'data-a', st.aud); mark('#themes button', 'data-t', st.theme);
    mark('#iconSeg button', 'data-i', st.iconSet); mark('#pmodeSeg button', 'data-m', st.photoMode); mark('#tabs button', 'data-t', st.tab);
    $$('.pane').forEach(function (p) { p.hidden = p.dataset.p !== st.tab; });
    $('#hf').value = st.headFont; $('#bf').value = st.bodyFont;
    $('#logo').checked = st.showLogo; $('#brandOn').checked = st.brandOn; $('#brand').value = st.brand;
    $('#kash').value = st.kash; $('#kv').textContent = st.kash;
    $('#site').value = st.site; $('#label').value = st.label; $('#playText').value = st.playText;
    $$('[data-s]').forEach(function (b) { b.checked = st.social.indexOf(b.dataset.s) > -1; });
    $('#pctl').hidden = !photo; $('#pz').value = Math.round(pos.z * 100); $('#zv').textContent = Math.round(pos.z * 100);
    $('#px').value = Math.round(pos.x * 100); $('#py').value = Math.round(pos.y * 100); $('#pd').value = Math.round(dim * 100); $('#dv').textContent = Math.round(dim * 100);
    $('#dimw').hidden = !(st.photoMode === 'bg' || ['photo', 'cards'].indexOf(cur().layout) > -1);
    $('#rmIcon').hidden = !customImg; $('#brand').disabled = !st.brandOn;
    $('#sel').hidden = true; cv.style.touchAction = 'none';
    updSel();
  }
  function data() {
    var d = cur(), f = F(), g = function (k) { return f[k] != null ? f[k] : d[k]; }, ch = [];
    for (var i = 0; i < 6; i++) ch.push(f['c' + i] != null ? f['c' + i] : (d.chips[i] || ''));
    return {
      layout: d.layout, theme: st.theme, size: st.size, icon: d.icon, sat1: d.sat1, sat2: d.sat2, head: g('head'), sub: g('sub'), cta: g('cta'), ghost: g('ghost'), chips: ch,
      pos: pos, dim: dim, kash: st.kash, icons: st.iconSet !== 'off', iconSet: st.iconSet === 'off' ? 'line' : st.iconSet, customImg: customImg, showLogo: st.showLogo, brand: st.brandOn ? (st.brand || '') : '',
      photo: photo, photoMode: st.photoMode, site: st.site, label: st.label, playText: st.playText, social: st.social, headFont: st.headFont, bodyFont: st.bodyFont, off: f.off || {}
    };
  }
  function draw(now) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      busy.classList.add('on');
      S.render(cv, data()).then(function () { busy.classList.remove('on'); hits = S.hits(); updSel(); });
    }, now ? 0 : 50);
  }
  function put(k, v) { F()[k] = v; save(); }

  // ---------- النصوص
  ['head', 'sub', 'cta', 'ghost'].forEach(function (k) { $('#' + k).addEventListener('input', function () { put(k, this.value); draw(); }); });
  $('#chipBox').addEventListener('input', function (e) { var i = e.target.dataset.c; if (i != null) { put('c' + i, e.target.value); draw(); } });
  $('#resetTpl').onclick = function () { var f = F(); st.fields[st.idx] = {}; save(); loadTpl(); draw(); toast('رجعت النصوص كما كانت'); };

  // ---------- القالب
  function go(i) { st.idx = i; fillTpl(); loadTpl(); save(); draw(); }
  $('#tpl').onchange = function () { go(+this.value); };
  function step(dlt) { var L = list(), k = 0; L.forEach(function (x, j) { if (x.i === st.idx) k = j; }); go(L[(k + dlt + L.length) % L.length].i); }
  $('#prev').onclick = function () { step(-1); }; $('#next').onclick = function () { step(1); };
  $('#rand').onclick = function () { var L = list(); go(L[Math.floor(Math.random() * L.length)].i); };
  $('#aud').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.aud = b.dataset.a; fillTpl(); loadTpl(); save(); draw(); };
  $('#sizes').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.size = b.dataset.z; save(); ui(); draw(); };
  $('#tabs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.tab = b.dataset.t; save(); ui(); };

  // ---------- الألوان والشعار
  $('#themes').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.t; put('theme', st.theme); ui(); draw(); };
  $('#logo').onchange = function () { st.showLogo = this.checked; save(); draw(); };
  $('#brandOn').onchange = function () { st.brandOn = this.checked; save(); ui(); draw(); };
  $('#brand').oninput = function () { st.brand = this.value; save(); draw(); };
  $('#kash').oninput = function () { st.kash = +this.value; $('#kv').textContent = st.kash; save(); draw(); };

  // ---------- الشريط السفلي
  ['site', 'label', 'playText'].forEach(function (k) { $('#' + k).addEventListener('input', function () { st[k] = this.value; save(); draw(); }); });
  $('#soc').onchange = function () { st.social = $$('[data-s]').filter(function (b) { return b.checked; }).map(function (b) { return b.dataset.s; }); save(); draw(); };

  // ---------- الصورة والأيقونة
  $('#photo').onchange = function () {
    var f = this.files[0]; if (!f) return; var im = new Image();
    im.onload = function () { photo = im; pos.x = 0; pos.y = 0; pos.z = 1; ui(); draw(); }; im.src = URL.createObjectURL(f);
  };
  $('#pmodeSeg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.photoMode = b.dataset.m; save(); ui(); draw(); };
  $('#iconSeg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.iconSet = b.dataset.i; save(); ui(); draw(); };
  $('#iconImg').onchange = function () {
    var f = this.files[0]; if (!f) return; var im = new Image();
    im.onload = function () {
      var k = Math.min(1, 640 / Math.max(im.width, im.height)), t = document.createElement('canvas'); t.width = Math.round(im.width * k); t.height = Math.round(im.height * k);
      t.getContext('2d').drawImage(im, 0, 0, t.width, t.height);
      try { st.custom[cur().n + cur().a] = t.toDataURL('image/png'); save(); } catch (e) { }
      customImg = t; ui(); draw();
    }; im.src = URL.createObjectURL(f);
  };
  $('#rmIcon').onclick = function () { delete st.custom[cur().n + cur().a]; customImg = null; $('#iconImg').value = ''; save(); ui(); draw(); };
  function setPos() { pos.z = $('#pz').value / 100; pos.x = $('#px').value / 100; pos.y = $('#py').value / 100; dim = $('#pd').value / 100; $('#zv').textContent = $('#pz').value; $('#dv').textContent = $('#pd').value; draw(); }
  ['pz', 'px', 'py', 'pd'].forEach(function (id) { $('#' + id).oninput = setPos; });
  $('#pReset').onclick = function () { pos.x = 0; pos.y = 0; pos.z = 1; ui(); draw(); };
  $('#rmPhoto').onclick = function () { photo = null; $('#photo').value = ''; ui(); draw(); };

  // ---------- تحريك العناصر على المعاينة
  function updSel() {
    var box = $('#sel'), h = null;
    hits.forEach(function (x) { if (x.id === sel) h = x; });
    if (!sel || !h) { box.hidden = true; $('#selCtl').hidden = true; $('#selHint').hidden = false; if (sel && !h) sel = null; return; }
    var k = cv.clientWidth / cv.width, p = 3;
    box.style.left = (cv.offsetLeft + h.x * k - p) + 'px'; box.style.top = (cv.offsetTop + h.y * k - p) + 'px';
    box.style.width = (h.w * k + p * 2) + 'px'; box.style.height = (h.h * k + p * 2) + 'px'; box.hidden = false;
    $('#selCtl').hidden = false; $('#selHint').hidden = true; $('#selName').textContent = NAMES[sel] || sel;
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; }
  function hitAt(p) { for (var i = hits.length - 1; i >= 0; i--) { var h = hits[i], m = cv.width * .015; if (p.x >= h.x - m && p.x <= h.x + h.w + m && p.y >= h.y - m && p.y <= h.y + h.h + m) return h.id; } return null; }
  function off(id) { var f = F(); f.off = f.off || {}; return f.off[id] = f.off[id] || { x: 0, y: 0, s: 1 }; }
  (function () {
    var drag = null;
    cv.addEventListener('pointerdown', function (e) {
      var p = pt(e), id = hitAt(p);
      if (id) { sel = id; var o = off(id); drag = { t: 'el', id: id, p: p, ox: o.x, oy: o.y }; updSel(); }
      else if (photo) { drag = { t: 'ph', x: e.clientX, y: e.clientY }; sel = null; updSel(); }
      else { sel = null; updSel(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (drag.t === 'el') { var p = pt(e), o = off(drag.id); o.x = drag.ox + (p.x - drag.p.x) / cv.width; o.y = drag.oy + (p.y - drag.p.y) / cv.height; draw(true); }
      else { var r = cv.getBoundingClientRect(); pos.x = Math.max(-1, Math.min(1, pos.x - (e.clientX - drag.x) / (r.width * .5))); pos.y = Math.max(-1, Math.min(1, pos.y - (e.clientY - drag.y) / (r.height * .5))); drag.x = e.clientX; drag.y = e.clientY; $('#px').value = Math.round(pos.x * 100); $('#py').value = Math.round(pos.y * 100); draw(true); }
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { if (drag && drag.t === 'el') save(); drag = null; }); });
    cv.addEventListener('wheel', function (e) { if (!photo) return; e.preventDefault(); pos.z = Math.max(1, Math.min(3, pos.z - e.deltaY * .002)); ui(); draw(); }, { passive: false });
  })();
  function scale(m) { if (!sel) return; var o = off(sel); o.s = Math.max(.4, Math.min(2.5, o.s * m)); save(); draw(true); }
  $('#sPlus').onclick = function () { scale(1.1); }; $('#sMinus').onclick = function () { scale(1 / 1.1); };
  $('#sReset').onclick = function () { if (!sel) return; var f = F(); if (f.off) delete f.off[sel]; save(); draw(true); };
  $('#sDone').onclick = function () { sel = null; updSel(); };
  addEventListener('resize', updSel);

  // ---------- الإعدادات
  $('#gear').onclick = function () { $('#sheet').hidden = false; fprev(); };
  $('#x').onclick = function () { $('#sheet').hidden = true; };
  $('#sheet').onclick = function (e) { if (e.target === this) this.hidden = true; };
  function fprev() { var p = $('#fprev'); S.loadFont(st.headFont).then(function () { var f = S.FONTS.filter(function (x) { return x.id === st.headFont; })[0]; p.style.fontFamily = '"' + f.f + '"'; p.style.fontWeight = 800; }); }
  $('#hf').onchange = function () { st.headFont = this.value; save(); fprev(); draw(); };
  $('#bf').onchange = function () { st.bodyFont = this.value; save(); draw(); };

  // ---------- التحميل والمشاركة (جسر تطبيق الأندرويد)
  function bridge() { return window.StudioApp || null; }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }
  function fname() { var d = cur(); return 'qareeb-' + (st.aud === 'c' ? 'zaboon' : 'muqaddim') + '-' + d.n.replace(/\s+/g, '-') + '-' + S.SIZES[st.size].w + 'x' + S.SIZES[st.size].h + '.png'; }
  window.__studioDone = function (r) { toast(r === 'ok' ? window.__studioOk : 'تعذّر: ' + r); };
  function act(kind, okMsg) {
    var br = bridge(); if (!br) return false;
    window.__studioOk = okMsg;
    br.postMessage(JSON.stringify({ act: kind, data: cv.toDataURL('image/png'), name: fname() }));
    return true;
  }
  $('#dl').onclick = function () {
    if (act('save', 'تم الحفظ في المعرض ✓')) return;
    cv.toBlob(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname();
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/png');
  };
  $('#sh').onclick = function () { act('share', 'تمت المشاركة'); };
  if (bridge()) $('#sh').hidden = false;

  fillTpl(); loadTpl(); draw();
  window.SQS.debug = { st: st, draw: draw, go: go };
})();
