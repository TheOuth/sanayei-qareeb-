(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }, S = window.SQS, LS = 'sqs_v1';
  var st = { aud: 'c', idx: 0, size: 'p', headFont: 'baloo', bodyFont: 'tajawal', theme: 'blue', iconSet: '3d', custom: {}, showLogo: true, brandOn: true, brand: 'زول قريب', photoMode: 'card', kash: 0, social: ['fb', 'ig', 'x', 'tt'], site: 'saqapp.net/garib', label: 'زول قريب', playText: 'متوفر على Google Play', fields: {}, tab: 'tpl' };
  try { Object.assign(st, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
  if (st.brand === 'قريب') st.brand = 'زول قريب'; if (st.label === 'قريب') st.label = 'زول قريب';
  if (st.icons === false) { st.iconSet = 'off'; delete st.icons; }
  var photo = null, customImg = null, pos = { x: 0, y: 0, z: 1 }, dim = 0.6, busy = $('#busy'), cv = $('#cv'), timer = 0, sel = null, hits = [];
  var NCHIP = { glass: 2, rings: 0, ghost: 3, trio: 3, arch: 3, photo: 3, hub: 6, cards: 4 };
  var NAMES = { head: 'العنوان', sub: 'السطر الداعم', cta: 'الزر', ghost: 'الكلمة الكبيرة', logo: 'الشعار واسم الخدمة', footer: 'الشريط السفلي', icon: 'الأيقونة الرئيسية', sat1: 'أيقونة جانبية 1', sat2: 'أيقونة جانبية 2', rings: 'الدوائر الخلفية', stripes: 'الخطوط الجانبية' };
  function nameOf(id) { var m = /^(chip|node|row)(\d+)$/.exec(id); if (m) return ({ chip: 'شارة ', node: 'دائرة ', row: 'سطر ' })[m[1]] + (+m[2] + 1); return NAMES[id] || id; }
  function textKey(id) { if (id === 'head' || id === 'sub' || id === 'cta' || id === 'ghost') return id; var m = /^(chip|node|row)(\d+)$/.exec(id); return m ? 'c' + m[2] : null; }
  function iconable(id) { return id === 'icon' || /^(sat\d|node\d+|row\d+)$/.test(id); }
  var CI = {};
  function save() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } if (!hl) { clearTimeout(htm); htm = setTimeout(hpush, 450); } }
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
    var q = ($('#tq').value || '').trim(), shown = q ? L.filter(function (x) { return ((x.d.g || '') + ' ' + x.d.n).indexOf(q) > -1; }).slice(0, 60) : G.m[g];
    $('#tplGrid').innerHTML = !shown.length ? '<p class="hint">لا توجد نتائج</p>' : shown.map(function (x) {
      var t = S.THEMES[(st.fields[x.i] && st.fields[x.i].theme) || x.d.theme] || S.THEMES.blue, nm = q ? x.d.n : (x.d.n.indexOf(' · ') > -1 ? x.d.n.split(' · ').pop() : x.d.n);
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
  function compose(clean, fl, cl) {
    var k = 0;
    return String(clean || '').split('\n').map(function (ln) {
      var toks = ln.split(/\s+/).filter(Boolean), o = [], run = false;
      toks.forEach(function (w) {
        var c = cl && cl[k], on = !c && !!(fl && fl[k]); k++;
        if (c) { if (run) { o[o.length - 1] += '*'; run = false; } o.push('{#' + c.slice(1) + '|' + w + '}'); }
        else if (on && !run) { o.push('*' + w); run = true; }
        else if (!on && run) { o[o.length - 1] += '*'; o.push(w); run = false; }
        else o.push(w);
      });
      if (run) o[o.length - 1] += '*';
      return o.join(' ');
    }).join('\n');
  }
  function txt(k) { var f = F(), d = cur(); var raw = f[k] != null ? f[k] : d[k]; return String(raw).replace(/\*/g, ''); }
  function fl(k) { var f = F(); return f[k + 'F'] || flagsOf(cur()[k]); }
  var PAL = ['#FFFFFF', '#FFD23F', '#FFB020', '#FF7A1A', '#FF4D4D', '#FF5CA8', '#B15CFF', '#3EA6FF', '#2BD9C5', '#5BE37A', '#0A2A5E', '#000000'];
  var WS = {}, WO = {};
  // واجهة نص + كلمات: اضغط كلمة ثم اختر لونها (لكل كلمة لون مستقل)
  function wordsUI(k, host, rows) {
    host.innerHTML = '<textarea rows="' + (rows || 2) + '"></textarea><div class="wl">اضغط على كلمة لتلوينها</div><div class="words"></div><div class="wbar" hidden></div>';
    var ta = host.querySelector('textarea'), wd = host.querySelector('.words'), bar = host.querySelector('.wbar');
    ta.value = txt(k);
    function cl() { return F()[k + 'C'] || []; }
    function paint() {
      var w = wordsOf(ta.value), f = fl(k), c = cl(), si = WS[k];
      wd.innerHTML = w.map(function (x, i) { var col = c[i]; return '<button type="button" data-i="' + i + '" class="' + (f[i] && !col ? 'on ' : '') + (si === i ? 'sel' : '') + '"' + (col ? ' style="background:' + col + ';border-color:' + col + ';color:' + (lum(col) > .6 ? '#222' : '#fff') + '"' : '') + '>' + x.replace(/</g, '&lt;') + '</button>'; }).join('');
      bar.hidden = si == null || si >= w.length;
      if (!bar.hidden) {
        var cc = c[si] || '';
        bar.innerHTML = PAL.map(function (x) { return '<button type="button" data-c="' + x + '" class="sw1' + (cc === x ? ' on' : '') + '" style="background:' + x + '"></button>'; }).join('') +
          '<label class="cc"><input type="color" value="' + (cc || '#FFD23F') + '"></label><button type="button" data-a="none">بدون لون</button><div class="wbtns"><button type="button" data-a="ok" class="okb">تم</button><button type="button" data-a="cancel">إلغاء</button></div>';
      }
    }
    function setC(i, col) { var c = cl().slice(); while (c.length <= i) c.push(''); c[i] = col; F()[k + 'C'] = c; save(); }
    ta.oninput = function () { var n = wordsOf(this.value).length; F()[k + 'F'] = fl(k).slice(0, n); if (F()[k + 'C']) F()[k + 'C'] = F()[k + 'C'].slice(0, n); put(k, this.value); if (WS[k] >= n) WS[k] = null; paint(); draw(); };
    wd.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var i = +b.dataset.i; WS[k] = i; WO[k] = { c: cl()[i] || '', f: !!fl(k)[i] }; paint(); };
    bar.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var i = WS[k], a = b.dataset.a;
      if (b.dataset.c) setC(i, b.dataset.c);
      else if (a === 'none') { setC(i, ''); var f2 = fl(k).slice(); f2[i] = false; F()[k + 'F'] = f2; save(); }
      else if (a === 'cancel') { var o = WO[k] || {}; setC(i, o.c || ''); var f3 = fl(k).slice(); f3[i] = !!o.f; F()[k + 'F'] = f3; save(); WS[k] = null; }
      else if (a === 'ok') { WS[k] = null; }
      paint(); draw(true);
    };
    bar.addEventListener('input', function (e) { if (e.target.type === 'color') { setC(WS[k], e.target.value); draw(); var b = wd.querySelector('[data-i="' + WS[k] + '"]'); if (b) { b.style.background = b.style.borderColor = e.target.value; } } });
    bar.addEventListener('change', function (e) { if (e.target.type === 'color') paint(); });
    paint();
  }
  function lum(h) { var n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
  function buildTexts() { wordsUI('head', $('#headBox')); wordsUI('sub', $('#subBox')); }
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
    WS = {};
    ['cta', 'ghost'].forEach(function (k) { $('#' + k).value = f[k] != null ? f[k] : d[k]; });
    buildTexts(); allSw();
    if (!f.theme) f.theme = d.theme; st.theme = f.theme;
    buildChips(); sel = null; closeSheet(); loadCustom(); ui();
  }
  function buildChips() {
    var d = cur(), f = F(), n = NCHIP[d.layout] != null ? NCHIP[d.layout] : 3, h = '';
    for (var i = 0; i < n; i++) h += '<label>عنصر ' + (i + 1) + '<input data-c="' + i + '" value="' + String(f['c' + i] != null ? f['c' + i] : (d.chips[i] || '')).replace(/"/g, '&quot;') + '"></label>';
    $('#chipBox').innerHTML = h; $('#chipBox').hidden = !n;
    $('#ghostW').hidden = d.layout !== 'ghost';
  }
  function loadCustom() {
    CI = {}; var c = F().cust || {};
    Object.keys(c).forEach(function (id) { var im = new Image(); im.onload = function () { CI[id] = im; draw(); }; im.src = c[id]; });
  }
  function mark(sel_, attr, val) { $$(sel_).forEach(function (b) { b.classList.toggle('on', b.getAttribute(attr) === val); }); }
  function ui() {
    mark('#sizes button,#sizes2 button', 'data-z', st.size); mark('#iconSeg2 button', 'data-i', st.iconSet); mark('#aud button', 'data-a', st.aud); mark('#themes button', 'data-t', st.theme);
    mark('#iconSeg button', 'data-i', st.iconSet); mark('#pmodeSeg button', 'data-m', st.photoMode);
    $$('.pane').forEach(function (p) { p.hidden = p.dataset.p !== st.tab; });
    $('#hf').value = st.headFont; $('#bf').value = st.bodyFont;
    $('#logoS').checked = st.showLogo; $('#brandOn').checked = st.brandOn; $('#brand').value = st.brand;
    $('#kash').value = st.kash; $('#kv').textContent = st.kash;
    $('#site').value = st.site; $('#label').value = st.label; $('#playText').value = st.playText;
    $$('[data-s]').forEach(function (b) { b.checked = st.social.indexOf(b.dataset.s) > -1; });
    $('#pctl').hidden = !photo; $('#pz').value = Math.round(pos.z * 100); $('#zv').textContent = Math.round(pos.z * 100);
    $('#px').value = Math.round(pos.x * 100); $('#py').value = Math.round(pos.y * 100); $('#pd').value = Math.round(dim * 100); $('#dv').textContent = Math.round(dim * 100);
    $('#dimw').hidden = !(st.photoMode === 'bg' || ['photo', 'cards'].indexOf(cur().layout) > -1);
    $('#brand').disabled = !st.brandOn;
    $('#sel').hidden = true; cv.style.touchAction = 'none';
    $('#bpBtn').hidden = st.size !== 'b';
    updSel();
  }
  function data() {
    var d = cur(), f = F(), g = function (k) { return (k === 'head' || k === 'sub') ? compose(txt(k), fl(k), f[k + 'C']) : (f[k] != null ? f[k] : d[k]); }, ch = [];
    for (var i = 0; i < 6; i++) ch.push(f['c' + i] != null ? f['c' + i] : (d.chips[i] || ''));
    return {
      layout: d.layout, theme: st.theme, size: st.size, icon: d.icon, sat1: d.sat1, sat2: d.sat2, head: g('head'), sub: g('sub'), cta: g('cta'), ghost: g('ghost'), chips: ch,
      pos: pos, dim: dim, kash: st.kash, icons: st.iconSet !== 'off', iconSet: st.iconSet === 'off' ? 'line' : st.iconSet, customImg: customImg, showLogo: st.showLogo, brand: st.brandOn ? (st.brand || '') : '',
      photo: photo, photoMode: st.photoMode, site: st.site, label: st.label, playText: st.playText, social: st.social, headFont: st.headFont, bodyFont: st.bodyFont, off: f.off || {}, customs: CI, iconOv: f.iconOv || {}, backA: st.backA, hl: f.hl, tc: f.tc, sc: f.sc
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
  var TT = { tpl: 'القوالب', txt: 'النصوص', els: 'العناصر', img: 'الصورة', look: 'هويتي' }, isOpen = true;
  function applyOpen() { $('#main').classList.toggle('closed', !isOpen); $('#shTitle').textContent = TT[st.tab] || ''; $$('#tabs button').forEach(function (b) { b.classList.toggle('on', isOpen && b.dataset.t === st.tab); }); setTimeout(fit, 30); }
  function fit() { var s_ = $('.stage'); if (matchMedia('(min-width:900px)').matches) cv.style.maxHeight = ''; else { var h = s_.clientHeight - 10; if (h > 60) cv.style.maxHeight = h + 'px'; } updSel(); }
  $('#tabs').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (isOpen && st.tab === b.dataset.t) { isOpen = false; applyOpen(); return; }
    st.tab = b.dataset.t; isOpen = true; closeSheet(); if (st.tab === 'txt') { buildTexts(); buildChips(); } if (st.tab === 'look') fprev(); save(); ui(); applyOpen();
  };
  $('#shClose').onclick = function () { isOpen = false; applyOpen(); };
  $('#tq').oninput = function () { fillTpl(); };
  if (window.ResizeObserver) new ResizeObserver(function () { fit(); }).observe($('.stage'));

  // ---------- الألوان والشعار
  $('#themes').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.t; put('theme', st.theme); ui(); draw(); };
  $('#logoS').onchange = function () { st.showLogo = this.checked; save(); ui(); draw(); };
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
  function setPos() { pos.z = $('#pz').value / 100; pos.x = $('#px').value / 100; pos.y = $('#py').value / 100; dim = $('#pd').value / 100; $('#zv').textContent = $('#pz').value; $('#dv').textContent = $('#pd').value; draw(); }
  ['pz', 'px', 'py', 'pd'].forEach(function (id) { $('#' + id).oninput = setPos; });
  $('#pReset').onclick = function () { pos.x = 0; pos.y = 0; pos.z = 1; ui(); draw(); };
  $('#rmPhoto').onclick = function () { photo = null; $('#photo').value = ''; ui(); draw(); };

  // ---------- تحريك العناصر وتحريرها
  S.ICON_LIST = ["alarm-clock", "artist-palette", "automobile", "axe", "bank", "bathtub", "battery", "bed", "bellhop-bell", "books", "brick", "broom", "bucket", "bug", "bullseye", "bus", "busts-in-silhouette", "camera", "candle", "carpentry-saw", "chart-increasing", "check-mark-button", "clipboard", "coin", "compass", "couch-and-lamp", "credit-card", "crown", "delivery-truck", "desktop-computer", "door", "droplet", "electric-plug", "fire-extinguisher", "fuel-pump", "gear", "gem-stone", "graduation-cap", "hammer", "hammer-and-wrench", "handshake", "high-voltage", "house", "key", "ladder", "laptop", "light-bulb", "lipstick", "locked", "magnifying-glass-tilted-left", "megaphone", "memo", "mobile-phone", "money-bag", "motorcycle", "nut-and-bolt", "oil-drum", "open-book", "package", "paintbrush", "pick", "plunger", "potted-plant", "printer", "radio", "razor", "ring-buoy", "rocket", "round-pushpin", "satellite", "satellite-antenna", "school", "scissors", "screwdriver", "seedling", "sewing-needle", "shower", "snowflake", "soap", "sparkles", "sponge", "star", "sun", "taxi", "telephone-receiver", "television", "thread", "toilet", "toolbox", "trophy", "wheel", "window", "wood", "world-map", "wrapped-gift", "wrench"]; var ICONS3D = null, dtap = { t: 0, id: null };
  function offv(id) { var o = (F().off || {})[id]; return o || {}; }
  function updSel() {
    var box = $('#sel'), h = null;
    hits.forEach(function (x) { if (x.id === sel) h = x; });
    elPanel();
    if (!sel || !h || h.hid) { box.hidden = true; $('#selCtl').hidden = true; $('#selHint').hidden = false; return; }
    var k = cv.clientWidth / cv.width, p = 3;
    box.style.left = (cv.offsetLeft + h.x * k - p) + 'px'; box.style.top = (cv.offsetTop + h.y * k - p) + 'px';
    box.style.width = (h.w * k + p * 2) + 'px'; box.style.height = (h.h * k + p * 2) + 'px'; box.hidden = false;
    $('#selCtl').hidden = false; $('#selHint').hidden = true; $('#selName').textContent = nameOf(sel);
  }
  function elPanel() {
    if (st.tab !== 'els') return;
    var o = F().off || {};
    $('#elList').innerHTML = hits.map(function (h) {
      var v = o[h.id] || {}, m = v.x || v.y || (v.s && v.s !== 1) || v.r || v.back || (v.a != null && v.a < 1) || (F().cust || {})[h.id] || (F().iconOv || {})[h.id];
      return '<div class="er' + (h.id === sel ? ' on' : '') + (v.h ? ' off' : '') + '"><label><input type="checkbox" data-v="' + h.id + '"' + (v.h ? '' : ' checked') + '><span>' + nameOf(h.id) + (m ? ' <em>•</em>' : '') + '</span></label>' + (h.nh ? '' : '<button type="button" data-e="' + h.id + '">تعديل ›</button>') + '</div>';
    }).join('');
    $('#backA').value = Math.round((st.backA == null ? 1 : st.backA) * 100); $('#vBA').textContent = $('#backA').value;
    $('#backBox').hidden = !photo;
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; }
  function hitAt(p) { for (var i = hits.length - 1; i >= 0; i--) { var h = hits[i], m = cv.width * .015; if (h.hid || h.nh) continue; if (p.x >= h.x - m && p.x <= h.x + h.w + m && p.y >= h.y - m && p.y <= h.y + h.h + m) return h.id; } return null; }
  function off(id) { var f = F(); f.off = f.off || {}; return f.off[id] = f.off[id] || { x: 0, y: 0, s: 1 }; }
  (function () {
    var drag = null;
    cv.addEventListener('pointerdown', function (e) {
      var p = pt(e), id = hitAt(p), now = Date.now();
      if (id) {
        if (dtap.id === id && now - dtap.t < 380) { dtap = { t: 0, id: null }; sel = id; updSel(); openSheet(id); e.preventDefault(); return; }
        dtap = { t: now, id: id }; sel = id; var o = off(id); drag = { t: 'el', id: id, p: p, ox: o.x, oy: o.y, mv: false }; updSel();
      } else if (photo) { drag = { t: 'ph', x: e.clientX, y: e.clientY }; sel = null; updSel(); }
      else { sel = null; updSel(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (drag.t === 'el') { var p = pt(e), o = off(drag.id), dx = p.x - drag.p.x, dy = p.y - drag.p.y; if (!drag.mv && Math.abs(dx) + Math.abs(dy) < cv.width * .01) return; drag.mv = true; dtap = { t: 0, id: null }; o.x = drag.ox + dx / cv.width; o.y = drag.oy + dy / cv.height; draw(true); }
      else { var r = cv.getBoundingClientRect(); pos.x = Math.max(-1, Math.min(1, pos.x - (e.clientX - drag.x) / (r.width * .5))); pos.y = Math.max(-1, Math.min(1, pos.y - (e.clientY - drag.y) / (r.height * .5))); drag.x = e.clientX; drag.y = e.clientY; $('#px').value = Math.round(pos.x * 100); $('#py').value = Math.round(pos.y * 100); draw(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { if (drag && drag.t === 'el') save(); drag = null; }); });
    cv.addEventListener('wheel', function (e) { if (!photo) return; e.preventDefault(); pos.z = Math.max(1, Math.min(3, pos.z - e.deltaY * .002)); ui(); draw(); }, { passive: false });
  })();
  function scale(m) { if (!sel) return; var o = off(sel); o.s = Math.max(.3, Math.min(3, (o.s || 1) * m)); save(); draw(true); if (!$('#esheet').hidden) fillSheetCtl(); }
  $('#elList').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; sel = b.dataset.e; updSel(); openSheet(sel); };
  $('#elList').onchange = function (e) { var c = e.target; if (!c.dataset.v) return; off(c.dataset.v).h = !c.checked; save(); draw(true); };
  $('#elAll').onclick = function () { var o = F().off = F().off || {}; hits.forEach(function (h) { if (o[h.id]) o[h.id].h = false; }); save(); draw(true); };
  $('#backA').oninput = function () { st.backA = this.value / 100; $('#vBA').textContent = this.value; save(); draw(); };
  $('#eResetAll').onclick = function () { var f = F(); f.off = {}; delete f.cust; delete f.iconOv; CI = {}; save(); draw(true); toast('رجعت العناصر لأماكنها'); };
  $('#sPlus').onclick = function () { scale(1.1); }; $('#sMinus').onclick = function () { scale(1 / 1.1); };
  $('#sReset').onclick = function () { if (!sel) return; var f = F(); if (f.off) delete f.off[sel]; save(); draw(true); };
  $('#sDone').onclick = function () { sel = null; updSel(); };
  $('#sHide').onclick = function () { if (!sel) return; off(sel).h = true; sel = null; save(); draw(true); toast('تم إخفاء العنصر — أعده من أداة «عناصر»'); };
  $('#sEdit').onclick = function () { if (sel) openSheet(sel); };
  addEventListener('resize', updSel);

  // ---------- نافذة تعديل العنصر (نقرتان على العنصر)
  function closeSheet() { $('#esheet').hidden = true; $('#main').classList.remove('sheeted'); }
  function openSheet(id) {
    var sh = $('#esheet'), k = textKey(id), h = '';
    sel = id; sh.dataset.id = id;
    h += '<div class="sh-h"><b>' + nameOf(id) + '</b><label class="shv"><input type="checkbox" id="shShow"' + (offv(id).h ? '' : ' checked') + '> ظاهر</label><button type="button" id="shX" class="x">✕</button></div><div class="sh-b">';
    if (k === 'head' || k === 'sub') h += '<div id="shTxt"></div>';
    else if (k) h += '<label>النص<input id="shIn"></label>';
    if (iconable(id)) h += '<div class="lbl">الأيقونة</div><div class="row2"><label class="upl"><input type="file" id="shImg" accept="image/*"><span>＋ استبدال بصورة</span></label><button type="button" id="shPick" class="btn2">اختيار أيقونة</button></div><div id="shGrid" class="igrid" hidden></div><button type="button" id="shIcoReset" class="link">إرجاع الأيقونة الأصلية</button>';
    h += '<label>الحجم <b id="vS">100</b>%<input id="eS" type="range" min="30" max="300" step="5"></label>' +
      '<label>الدوران <b id="vR">0</b>°<input id="eR" type="range" min="-180" max="180" step="1"></label>' +
      '<label>الشفافية <b id="vA">100</b>%<input id="eA" type="range" min="10" max="100" step="5"></label>';
    h += '<div class="lbl">تحريك دقيق <span id="nrd" class="nrd"></span></div><div class="nudge"><div class="seg" id="nstep"><button type="button" data-n="1">1 بكسل</button><button type="button" data-n="4">4</button><button type="button" data-n="16">16</button></div><div class="pad"><button type="button" data-d="u">▲</button><button type="button" data-d="l">◀</button><button type="button" data-d="c" title="إرجاع">●</button><button type="button" data-d="r">▶</button><button type="button" data-d="d">▼</button></div></div>';
    h += '<label class="chk1" id="shBackW"><input type="checkbox" id="shBack"> النص خلف الصورة المرفقة</label>';
    h += '<div class="row2"><button id="eReset" class="btn2" type="button">إرجاع العنصر</button><button id="shDone" class="btn2 ok" type="button">تم</button></div></div>';
    sh.innerHTML = h; sh.hidden = false; $('#main').classList.add('sheeted');
    if (k === 'head' || k === 'sub') wordsUI(k, $('#shTxt'));
    else if (k) { var inp = $('#shIn'), d = cur(), f = F(); inp.value = k.charAt(0) === 'c' && k.length === 2 ? (f[k] != null ? f[k] : (d.chips[+k.slice(1)] || '')) : (f[k] != null ? f[k] : d[k]); inp.oninput = function () { put(k, this.value); draw(); }; }
    $('#shBackW').hidden = !photo;
    fillSheetCtl();
    (function () {
      var step = st.nstep || 4, tm = 0, iv = 0;
      function mk() { $$('#nstep button').forEach(function (b) { b.classList.toggle('on', +b.dataset.n === step); }); }
      function rd() { var o = offv(id); $('#nrd').textContent = 'س ' + Math.round((o.x || 0) * cv.width) + ' · ص ' + Math.round((o.y || 0) * cv.height); }
      function mv(d) { var o = off(id); if (d === 'c') { o.x = 0; o.y = 0; } else { var kx = step / cv.width, ky = step / cv.height; if (d === 'u') o.y -= ky; else if (d === 'd') o.y += ky; else if (d === 'l') o.x -= kx; else o.x += kx; } save(); draw(true); rd(); }
      mk(); rd();
      $('#nstep').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; step = +b.dataset.n; st.nstep = step; save(); mk(); };
      var pad = $('.nudge .pad');
      pad.addEventListener('pointerdown', function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var d = b.dataset.d; mv(d); if (d === 'c') return; clearTimeout(tm); clearInterval(iv); tm = setTimeout(function () { iv = setInterval(function () { mv(d); }, 45); }, 380); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { pad.addEventListener(n, function () { clearTimeout(tm); clearInterval(iv); }); });
    })();
    $('#shX').onclick = $('#shDone').onclick = function () { closeSheet(); buildTexts(); buildChips(); };
    $('#shShow').onchange = function () { off(id).h = !this.checked; save(); draw(true); };
    ['eS', 'eR', 'eA'].forEach(function (i) { $('#' + i).oninput = function () { var o = off(id); o.s = $('#eS').value / 100; o.r = +$('#eR').value; o.a = $('#eA').value / 100; $('#vS').textContent = $('#eS').value; $('#vR').textContent = $('#eR').value; $('#vA').textContent = $('#eA').value; save(); draw(true); }; });
    $('#shBack').onchange = function () { off(id).back = this.checked; save(); draw(true); };
    $('#eReset').onclick = function () { var f = F(); if (f.off) delete f.off[id]; save(); draw(true); fillSheetCtl(); };
    if (iconable(id)) {
      $('#shImg').onchange = function () {
        var fl_ = this.files[0]; if (!fl_) return; var im = new Image();
        im.onload = function () {
          var q = Math.min(1, 512 / Math.max(im.width, im.height)), t = document.createElement('canvas'); t.width = Math.round(im.width * q); t.height = Math.round(im.height * q);
          t.getContext('2d').drawImage(im, 0, 0, t.width, t.height);
          var f = F(); f.cust = f.cust || {}; try { f.cust[id] = t.toDataURL('image/png'); } catch (x) { } CI[id] = t; save(); draw(true); toast('تم استبدال الأيقونة');
        }; im.src = URL.createObjectURL(fl_);
      };
      $('#shPick').onclick = function () {
        var g = $('#shGrid'); g.hidden = !g.hidden; if (g.hidden) return;
        if (!ICONS3D) ICONS3D = (S.ICON_LIST || []);
        g.innerHTML = ICONS3D.map(function (n) { return '<button type="button" data-n="' + n + '"><img src="assets/3d/' + n + '.png" alt="" loading="lazy"></button>'; }).join('');
      };
      $('#shGrid').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var f = F(); f.iconOv = f.iconOv || {}; f.iconOv[id] = '@' + b.dataset.n; if (f.cust) delete f.cust[id]; delete CI[id]; save(); draw(true); };
      $('#shIcoReset').onclick = function () { var f = F(); if (f.iconOv) delete f.iconOv[id]; if (f.cust) delete f.cust[id]; delete CI[id]; save(); draw(true); };
    }
  }
  function fillSheetCtl() {
    var id = $('#esheet').dataset.id, v = offv(id); if (!$('#eS')) return;
    var s = Math.round((v.s || 1) * 100), a = v.a != null ? Math.round(v.a * 100) : 100;
    $('#eS').value = s; $('#vS').textContent = s; $('#eR').value = v.r || 0; $('#vR').textContent = v.r || 0; $('#eA').value = a; $('#vA').textContent = a; $('#shBack').checked = !!v.back;
  }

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
  $('#full').onclick = function () { $('#xsheet').hidden = true; $('#fullImg').src = cv.toDataURL('image/jpeg', .92); $('#fullv').hidden = false; };
  $('#fullv').onclick = function () { this.hidden = true; };
  var mainEl = $('#main');
  document.addEventListener('focusin', function (e) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox' && e.target.type !== 'file') { mainEl.classList.add('typing'); setTimeout(function () { try { e.target.scrollIntoView({ block: 'nearest' }); } catch (x) { } }, 250); } });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) mainEl.classList.remove('typing'); }, 150); });
  addEventListener('resize', function () { setTimeout(updSel, 50); });

  // ---------- التحميل والمشاركة (جسر تطبيق الأندرويد)
  function bridge() { return window.StudioApp || null; }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }
  /* البنر 3:1 يُصدَّر JPEG أخف من 540 ك.ب (حد الرفع في لوحة التحكم)، وغيره PNG */
  function isBn() { return st.size === 'b'; }
  function enc(c, bn) {
    if (!bn) return { url: c.toDataURL('image/png'), ext: 'png', type: 'image/png' };
    var q = 0.92, u = c.toDataURL('image/jpeg', q);
    while (u.length > 540000 && q > 0.4) { q -= 0.07; u = c.toDataURL('image/jpeg', q); }
    return { url: u, ext: 'jpg', type: 'image/jpeg' };
  }
  function encode() { return enc(cv, isBn()); }
  function dlUrl(e, name) {
    var bin = atob(e.url.split(',')[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var blob = new Blob([arr], { type: e.type }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function fname(ext, k) { var d = cur(), z = S.SIZES[k || st.size]; return 'qareeb-' + (st.aud === 'c' ? 'zaboon' : 'muqaddim') + '-' + d.n.replace(/\s+/g, '-') + '-' + z.w + 'x' + z.h + '.' + (ext || 'png'); }
  window.__studioDone = function (r) { toast(r === 'ok' ? window.__studioOk : 'تعذّر: ' + r); };
  function act(kind, okMsg) {
    var br = bridge(); if (!br) return false;
    window.__studioOk = okMsg; var e = encode();
    br.postMessage(JSON.stringify({ act: kind, data: e.url, name: fname(e.ext) }));
    return true;
  }
  $('#dl').onclick = function () {
    if (act('save', isBn() ? 'تم الحفظ ✓ ارفعه من لوحة التحكم ← الإعدادات ← البنر الإعلاني' : 'تم الحفظ في المعرض ✓')) return;
    var e = encode(); dlUrl(e, fname(e.ext));
    if (isBn()) toast('ارفعه من لوحة التحكم ← الإعدادات ← البنر الإعلاني');
  };
  $('#sh').onclick = function () { act('share', 'تمت المشاركة'); };
  if (bridge()) $('#sh').hidden = false;


  // ---------- التراجع والإعادة
  var DK = ['fields', 'idx', 'size', 'aud', 'iconSet', 'photoMode', 'kash', 'backA', 'showLogo', 'theme'], hist = [], hi = -1, hl = false, htm = 0;
  function snap() { var o = {}; DK.forEach(function (k) { o[k] = st[k]; }); return JSON.stringify(o); }
  function hbtn() { $('#undo').disabled = hi <= 0; $('#redo').disabled = hi >= hist.length - 1; }
  function hpush() { clearTimeout(htm); var s_ = snap(); if (hist[hi] === s_) return; hist = hist.slice(0, hi + 1); hist.push(s_); if (hist.length > 60) hist.shift(); hi = hist.length - 1; hbtn(); }
  function apply(s_) { var o = JSON.parse(s_); hl = true; DK.forEach(function (k) { if (o[k] !== undefined) st[k] = o[k]; }); fillTpl(); loadTpl(); save(); hl = false; ui(); draw(true); }
  function hgo(d) { hpush(); var n = hi + d; if (n < 0 || n >= hist.length) return; hi = n; apply(hist[hi]); hbtn(); toast(d < 0 ? 'تراجعت خطوة' : 'أعدت الخطوة'); }
  $('#undo').onclick = function () { hgo(-1); }; $('#redo').onclick = function () { hgo(1); };

  // ---------- تصاميمي (مسودات على الجهاز)
  var DL = 'sqs_drafts';
  function dget() { try { return JSON.parse(localStorage.getItem(DL) || '[]'); } catch (e) { return []; } }
  function dpaint() {
    var L = dget();
    $('#dGrid').innerHTML = L.length ? L.map(function (x) { return '<div class="dc"><button type="button" data-o="' + x.id + '"><img src="' + x.th + '" alt=""><span>' + x.n.replace(/</g, '&lt;') + '</span></button><b data-x="' + x.id + '" role="button" aria-label="حذف">✕</b></div>'; }).join('') : '<p class="hint">لا توجد تصاميم محفوظة بعد.</p>';
  }
  $('#mine').onclick = function () { dpaint(); $('#dsheet').hidden = false; };
  $('#dX').onclick = function () { $('#dsheet').hidden = true; };
  $('#dSave').onclick = function () {
    hpush(); var t = document.createElement('canvas'), k = 260 / cv.width; t.width = 260; t.height = Math.max(1, Math.round(cv.height * k));
    t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
    var L = dget(); L.unshift({ id: Date.now(), n: cur().n, s: snap(), th: t.toDataURL('image/jpeg', .7) }); L = L.slice(0, 12);
    try { localStorage.setItem(DL, JSON.stringify(L)); toast('تم حفظ التصميم ✓'); } catch (e) { toast('تعذّر الحفظ، المساحة ممتلئة'); }
    dpaint();
  };
  $('#dGrid').onclick = function (e) {
    var x = e.target.closest('[data-x]'), o = e.target.closest('[data-o]'), L = dget();
    if (x) { L = L.filter(function (d) { return String(d.id) !== x.dataset.x; }); try { localStorage.setItem(DL, JSON.stringify(L)); } catch (er) { } dpaint(); return; }
    if (o) { var d = L.filter(function (z) { return String(z.id) === o.dataset.o; })[0]; if (!d) return; apply(d.s); hpush(); $('#dsheet').hidden = true; toast('فُتح التصميم'); }
  };

  // ---------- التصدير
  function caption() { var h = txt('head').replace(/\n/g, ' '), s_ = txt('sub').replace(/\n/g, ' '); return h + '\n' + s_ + '\n\n🔗 ' + st.site + '\n#زول_قريب #السودان'; }
  $('#exp').onclick = function () { $('#cap').value = caption(); ui(); $('#xsheet').hidden = false; };
  $('#xX').onclick = function () { $('#xsheet').hidden = true; };
  $('#capCopy').onclick = function () {
    var ta = $('#cap'), ok = function () { toast('تم النسخ ✓'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, function () { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { } });
    else { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { } }
  };
  $('#allsz').onclick = function () {
    var keys = Object.keys(S.SIZES), i = 0, br = bridge(); $('#xsheet').hidden = true; toast('جارٍ تجهيز ' + keys.length + ' مقاسات…');
    window.__studioOk = 'تم الحفظ ✓';
    (function next() {
      if (i >= keys.length) { draw(true); toast('تم تصدير كل المقاسات ✓'); return; }
      var k = keys[i++], c = document.createElement('canvas'), d = data(); d.size = k;
      S.render(c, d).then(function () {
        var e = enc(c, k === 'b');
        if (br) br.postMessage(JSON.stringify({ act: 'save', data: e.url, name: fname(e.ext, k) }));
        else dlUrl(e, fname(e.ext, k));
        setTimeout(next, 800);
      });
    })();
  };
  function bpOpen() { var u = cv.toDataURL('image/jpeg', .9); $$('#bprev .bi').forEach(function (im) { im.src = u; }); $('#xsheet').hidden = true; $('#bprev').hidden = false; }
  $('#bpBtn').onclick = bpOpen; $('#bpX').onclick = function () { $('#bprev').hidden = true; };

  fillTpl(); loadTpl(); draw(); hpush(); applyOpen();
  window.SQS.debug = { st: st, draw: draw, go: go };
})();
