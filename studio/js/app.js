(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }, S = window.SQS, LS = 'sqs_v1';
  var st = { aud: 'c', idx: 0, size: 'p', headFont: 'baloo', bodyFont: 'tajawal', theme: 'blue', iconSet: '3d', custom: {}, showLogo: true, brandOn: true, brand: 'قريب', photoMode: 'card', kash: 0, social: ['fb', 'ig', 'x', 'tt'], site: 'saqapp.net/garib', label: 'قريب', playText: 'متوفر على Google Play', fields: {}, tab: 'tpl' };
  try { Object.assign(st, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
  if (st.icons === false) { st.iconSet = 'off'; delete st.icons; }
  var photo = null, customImg = null, pos = { x: 0, y: 0, z: 1 }, dim = 0.6, busy = $('#busy'), cv = $('#cv'), timer = 0, sel = null, hits = [];
  var NCHIP = { glass: 2, rings: 0, ghost: 3, trio: 3, arch: 3, photo: 3, hub: 6, cards: 4 };
  var NAMES = { head: 'العنوان', sub: 'السطر الداعم', cta: 'الزر', ghost: 'الكلمة الكبيرة', logo: 'الشعار', icon: 'الأيقونة الرئيسية', sat1: 'أيقونة جانبية 1', sat2: 'أيقونة جانبية 2' };
  function save() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } }
  function cur() { return S.DATA[st.idx]; }
  function F() { return st.fields[st.idx] = st.fields[st.idx] || {}; }
  function list() { return S.DATA.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return x.d.a === st.aud; }); }

  // ---------- القوائم
  function groups() {
    var m = {}, o = [];
    list().forEach(function (x) { var g = x.d.g || ''; if (!m[g]) { m[g] = []; o.push(g); } m[g].push(x); });
    return { m: m, o: o };
  }
  function fillTpl() {
    var L = list(); if (!L.some(function (x) { return x.i === st.idx; })) st.idx = L[0].i;
    var G = groups(), g = cur().g || '';
    $('#svc').innerHTML = G.o.map(function (k) { return '<option value="' + k + '">' + k + ' (' + G.m[k].length + ')</option>'; }).join('');
    $('#svc').value = g; $('#svcCount').textContent = '(' + G.o.length + ' خدمة · ' + L.length + ' قالباً)';
    $('#tplGrid').innerHTML = G.m[g].map(function (x) {
      var t = S.THEMES[(st.fields[x.i] && st.fields[x.i].theme) || x.d.theme] || S.THEMES.blue, nm = x.d.n.indexOf(' · ') > -1 ? x.d.n.split(' · ').pop() : x.d.n;
      return '<button type="button" data-i="' + x.i + '"' + (x.i === st.idx ? ' class="on"' : '') + '><i style="background:linear-gradient(135deg,' + t.c1 + ',' + t.c2 + ')"></i>' + nm + '</button>';
    }).join('');
  }
  $('#sizes').innerHTML = Object.keys(S.SIZES).map(function (k) { return '<button type="button" data-z="' + k + '">' + S.SIZES[k].n + '<br><small>' + (S.SIZES[k].d || '') + '</small></button>'; }).join(''); $('#sizes2').innerHTML = $('#sizes').innerHTML; $('#tcount').textContent = S.DATA.length + ' قالباً';
  var fopts = S.FONTS.map(function (f) { return '<option value="' + f.id + '">' + f.n + '</option>'; }).join('');
  $('#hf').innerHTML = fopts; $('#bf').innerHTML = fopts;
  $('#themes').innerHTML = Object.keys(S.THEMES).map(function (k) { var t = S.THEMES[k]; return '<button type="button" data-t="' + k + '" title="' + t.n + '" style="background:linear-gradient(135deg,' + t.c1 + ',' + t.c2 + ')"></button>'; }).join('');
  var soc = { fb: 'فيسبوك', ig: 'إنستغرام', x: 'X', tt: 'تيك توك', wa: 'واتساب' };
  $('#soc').innerHTML = Object.keys(soc).map(function (k) { return '<label><input type="checkbox" data-s="' + k + '"> ' + soc[k] + '</label>'; }).join('');

  // ---------- الكلمات الملوّنة: النص يُحفظ نظيفاً والتلوين بقائمة مواضع
  function flagsOf(raw) {
    var acc = false, out = [];
    String(raw || '').split('\n').forEach(function (ln) {
      var toks = ln.split(/\s+/).filter(Boolean);
      toks.forEach(function (t) { var any = acc; for (var i = 0; i < t.length; i++) if (t[i] === '*') { acc = !acc; if (acc) any = true; } out.push(any); });
    });
    return out;
  }
  function wordsOf(clean) { var out = []; String(clean || '').split('\n').forEach(function (ln) { ln.split(/\s+/).filter(Boolean).forEach(function (w) { out.push(w); }); }); return out; }
  function compose(clean, fl) {
    var k = 0;
    return String(clean || '').split('\n').map(function (ln) {
      var toks = ln.split(/\s+/).filter(Boolean), o = [], run = false;
      toks.forEach(function (w) { var on = !!(fl && fl[k++]); if (on && !run) { o.push('*' + w); run = true; } else if (!on && run) { o[o.length - 1] += '*'; o.push(w); run = false; } else o.push(w); });
      if (run) o[o.length - 1] += '*';
      return o.join(' ');
    }).join('\n');
  }
  function txt(k) { var f = F(), d = cur(); var raw = f[k] != null ? f[k] : d[k]; return String(raw).replace(/\*/g, ''); }
  function fl(k) { var f = F(); return f[k + 'F'] || flagsOf(cur()[k]); }
  function buildWords() {
    [['head', 'hW'], ['sub', 'sW']].forEach(function (a) {
      var w = wordsOf($('#' + a[0]).value), f = fl(a[0]);
      $('#' + a[1]).innerHTML = w.map(function (x, i) { return '<button type="button" data-k="' + a[0] + '" data-i="' + i + '"' + (f[i] ? ' class="on"' : '') + '>' + x.replace(/</g, '&lt;') + '</button>'; }).join('');
    });
  }
  ['hW', 'sW'].forEach(function (id) { $('#' + id).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var k = b.dataset.k, i = +b.dataset.i, f = fl(k).slice(); f[i] = !f[i]; F()[k + 'F'] = f; save(); buildWords(); draw(true); }; });
  var PAL = ['#FFFFFF', '#FFD23F', '#FFB020', '#FF7A1A', '#FF4D4D', '#FF5CA8', '#B15CFF', '#3EA6FF', '#2BD9C5', '#5BE37A', '#0A2A5E', '#000000'];
  function swatches(id, key) {
    var box = $('#' + id), f = F(), cur_ = f[key] || '';
    box.innerHTML = '<button type="button" class="auto' + (!cur_ ? ' on' : '') + '" data-c="">تلقائي</button>' + PAL.map(function (c) { return '<button type="button" data-c="' + c + '" class="' + (cur_ === c ? 'on' : '') + '" style="background:' + c + '"></button>'; }).join('') + '<label class="cc' + (cur_ && PAL.indexOf(cur_) < 0 ? ' on' : '') + '"><input type="color" value="' + (cur_ || '#ffffff') + '"></label>';
    box.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.c) F()[key] = b.dataset.c; else delete F()[key]; save(); swatches(id, key); draw(true); };
    box.querySelector('input').oninput = function () { F()[key] = this.value; save(); draw(); };
    box.querySelector('input').onchange = function () { swatches(id, key); };
  }
  function allSw() { swatches('hlSw', 'hl'); swatches('tcSw', 'tc'); swatches('scSw', 'sc'); }

  // ---------- تحميل القالب
  function loadTpl() {
    var d = cur(), f = F();
    ['head', 'sub'].forEach(function (k) { $('#' + k).value = txt(k); });
    ['cta', 'ghost'].forEach(function (k) { $('#' + k).value = f[k] != null ? f[k] : d[k]; });
    buildWords(); allSw();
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
    mark('#sizes button,#sizes2 button', 'data-z', st.size); mark('#iconSeg2 button', 'data-i', st.iconSet); mark('#aud button', 'data-a', st.aud); mark('#themes button', 'data-t', st.theme);
    mark('#iconSeg button', 'data-i', st.iconSet); mark('#pmodeSeg button', 'data-m', st.photoMode); mark('#tabs button', 'data-t', st.tab);
    $$('.pane').forEach(function (p) { p.hidden = p.dataset.p !== st.tab; });
    $('#hf').value = st.headFont; $('#bf').value = st.bodyFont;
    $('#logo').checked = st.showLogo; $('#logoS').checked = st.showLogo; $('#brandOn').checked = st.brandOn; $('#brand').value = st.brand;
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
    var d = cur(), f = F(), g = function (k) { return (k === 'head' || k === 'sub') ? compose(txt(k), fl(k)) : (f[k] != null ? f[k] : d[k]); }, ch = [];
    for (var i = 0; i < 6; i++) ch.push(f['c' + i] != null ? f['c' + i] : (d.chips[i] || ''));
    return {
      layout: d.layout, theme: st.theme, size: st.size, icon: d.icon, sat1: d.sat1, sat2: d.sat2, head: g('head'), sub: g('sub'), cta: g('cta'), ghost: g('ghost'), chips: ch,
      pos: pos, dim: dim, kash: st.kash, icons: st.iconSet !== 'off', iconSet: st.iconSet === 'off' ? 'line' : st.iconSet, customImg: customImg, showLogo: st.showLogo, brand: st.brandOn ? (st.brand || '') : '',
      photo: photo, photoMode: st.photoMode, site: st.site, label: st.label, playText: st.playText, social: st.social, headFont: st.headFont, bodyFont: st.bodyFont, off: f.off || {}, hl: f.hl, tc: f.tc, sc: f.sc
    };
  }
  var buf = document.createElement('canvas'), drawId = 0;
  function draw(now) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      busy.classList.add('on');
      var my = ++drawId;
      S.render(buf, data()).then(function () {
        if (my !== drawId) return;
        if (cv.width !== buf.width || cv.height !== buf.height) { cv.width = buf.width; cv.height = buf.height; }
        cv.getContext('2d').drawImage(buf, 0, 0); busy.classList.remove('on'); hits = S.hits(); updSel();
      });
    }, now ? 0 : 50);
  }
  function put(k, v) { F()[k] = v; save(); }

  // ---------- النصوص
  ['head', 'sub'].forEach(function (k) { $('#' + k).addEventListener('input', function () { var old = fl(k), nw = wordsOf(this.value).length; F()[k + 'F'] = old.slice(0, nw); put(k, this.value); buildWords(); draw(); }); });
  ['cta', 'ghost'].forEach(function (k) { $('#' + k).addEventListener('input', function () { put(k, this.value); draw(); }); });
  $('#chipBox').addEventListener('input', function (e) { var i = e.target.dataset.c; if (i != null) { put('c' + i, e.target.value); draw(); } });
  $('#resetTpl').onclick = function () { var f = F(); st.fields[st.idx] = {}; save(); loadTpl(); draw(); toast('رجعت النصوص كما كانت'); };

  // ---------- القالب
  function go(i) { st.idx = i; fillTpl(); loadTpl(); save(); draw(); }
  $('#svc').onchange = function () { var G = groups(); go(G.m[this.value][0].i); };
  $('#tplGrid').onclick = function (e) { var b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  function svcStep(d) { var G = groups(), k = G.o.indexOf(cur().g || ''); go(G.m[G.o[(k + d + G.o.length) % G.o.length]][0].i); }
  $('#sPrev').onclick = function () { svcStep(-1); }; $('#sNext').onclick = function () { svcStep(1); };
  $('#rand').onclick = function () { var L = list(); go(L[Math.floor(Math.random() * L.length)].i); };
  $('#aud').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.aud = b.dataset.a; fillTpl(); loadTpl(); save(); draw(); };
  ['#sizes', '#sizes2'].forEach(function (q) { $(q).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.size = b.dataset.z; save(); ui(); draw(); }; });
  $('#tabs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.tab = b.dataset.t; save(); ui(); };

  // ---------- الألوان والشعار
  $('#themes').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.t; put('theme', st.theme); ui(); draw(); };
  ['#logo', '#logoS'].forEach(function (q) { $(q).onchange = function () { st.showLogo = this.checked; save(); ui(); draw(); }; });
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
  ['#iconSeg', '#iconSeg2'].forEach(function (q) { $(q).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.iconSet = b.dataset.i; save(); ui(); draw(); }; });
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
    elPanel();
    if (!sel || !h) { box.hidden = true; $('#selCtl').hidden = true; $('#selHint').hidden = false; if (sel && !h) sel = null; return; }
    var k = cv.clientWidth / cv.width, p = 3;
    box.style.left = (cv.offsetLeft + h.x * k - p) + 'px'; box.style.top = (cv.offsetTop + h.y * k - p) + 'px';
    box.style.width = (h.w * k + p * 2) + 'px'; box.style.height = (h.h * k + p * 2) + 'px'; box.hidden = false;
    $('#selCtl').hidden = false; $('#selHint').hidden = true; $('#selName').textContent = NAMES[sel] || sel;
  }
  function elPanel() {
    var ids = hits.map(function (h) { return h.id; }), f = F(), o = f.off || {};
    $('#elList').innerHTML = ids.map(function (id) { var m = o[id] && (o[id].x || o[id].y || (o[id].s && o[id].s !== 1) || o[id].r || o[id].h || (o[id].a != null && o[id].a < 1)); return '<button type="button" data-e="' + id + '" class="' + (id === sel ? 'on ' : '') + (m ? 'mod' : '') + '">' + (NAMES[id] || id) + '</button>'; }).join('');
    var c = $('#elCtl'); c.hidden = !sel; if (!sel) return;
    var v = off(sel); $('#eS').value = Math.round(v.s * 100); $('#vS').textContent = Math.round(v.s * 100); $('#eR').value = v.r || 0; $('#vR').textContent = v.r || 0;
    var a = v.a != null ? Math.round(v.a * 100) : 100; $('#eA').value = a; $('#vA').textContent = a; $('#eHide').textContent = v.h ? 'إظهار العنصر' : 'إخفاء العنصر';
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; }
  function hitAt(p) { for (var i = hits.length - 1; i >= 0; i--) { var h = hits[i], m = cv.width * .015; if (h.hid) continue; if (p.x >= h.x - m && p.x <= h.x + h.w + m && p.y >= h.y - m && p.y <= h.y + h.h + m) return h.id; } return null; }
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
  $('#elList').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; sel = b.dataset.e; updSel(); };
  function setEl() { if (!sel) return; var o = off(sel); o.s = $('#eS').value / 100; o.r = +$('#eR').value; o.a = $('#eA').value / 100; save(); draw(true); }
  ['eS', 'eR', 'eA'].forEach(function (id) { $('#' + id).oninput = setEl; });
  $('.dpad').onclick = function (e) { var b = e.target.closest('button'); if (!b || !sel) return; var o = off(sel), d = b.dataset.d, k = .006; if (d === 'u') o.y -= k; else if (d === 'd') o.y += k; else if (d === 'l') o.x -= k; else if (d === 'r') o.x += k; else { o.x = 0; o.y = 0; } save(); draw(true); };
  $('#eHide').onclick = function () { if (!sel) return; var o = off(sel); o.h = !o.h; save(); draw(true); };
  $('#eReset').onclick = function () { if (!sel) return; var f = F(); if (f.off) delete f.off[sel]; save(); draw(true); };
  $('#eResetAll').onclick = function () { F().off = {}; save(); draw(true); toast('رجعت العناصر لأماكنها'); };
  $('#sPlus').onclick = function () { scale(1.1); }; $('#sMinus').onclick = function () { scale(1 / 1.1); };
  $('#sReset').onclick = function () { if (!sel) return; var f = F(); if (f.off) delete f.off[sel]; save(); draw(true); };
  $('#sDone').onclick = function () { sel = null; updSel(); };
  addEventListener('resize', updSel);

  // ---------- الإعدادات
  $('#gear').onclick = function () { $('#settings').hidden = false; $('#settings').scrollTop = 0; fprev(); };
  $('#back').onclick = function () { $('#settings').hidden = true; draw(); };
  $('#clrPos').onclick = function () { Object.keys(st.fields).forEach(function (k) { delete st.fields[k].off; }); save(); draw(true); toast('تم'); };
  $('#clrTxt').onclick = function () { var o = {}; Object.keys(st.fields).forEach(function (k) { if (st.fields[k].off) o[k] = { off: st.fields[k].off }; }); st.fields = o; save(); loadTpl(); draw(true); toast('تم'); };
  $('#clrAll').onclick = function () { if (!confirm('مسح كل التعديلات والإعدادات؟')) return; try { localStorage.removeItem(LS); } catch (e) { } location.reload(); };
  function fprev() { var p = $('#fprev'); S.loadFont(st.headFont).then(function () { var f = S.FONTS.filter(function (x) { return x.id === st.headFont; })[0]; p.style.fontFamily = '"' + f.f + '"'; p.style.fontWeight = 800; }); }
  $('#hf').onchange = function () { st.headFont = this.value; save(); fprev(); draw(); };
  $('#bf').onchange = function () { st.bodyFont = this.value; save(); draw(); };

  // ---------- معاينة كاملة وحالة الكتابة
  $('#full').onclick = function () { $('#fullImg').src = cv.toDataURL('image/jpeg', .92); $('#fullv').hidden = false; };
  $('#fullv').onclick = function () { this.hidden = true; };
  var mainEl = $('#main');
  document.addEventListener('focusin', function (e) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox' && e.target.type !== 'file') { mainEl.classList.add('typing'); setTimeout(function () { try { e.target.scrollIntoView({ block: 'nearest' }); } catch (x) { } }, 250); } });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) mainEl.classList.remove('typing'); }, 150); });
  addEventListener('resize', function () { setTimeout(updSel, 50); });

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
