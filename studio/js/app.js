(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, S = window.SQS, LS = 'sqs_v1';
  var st = { aud: 'c', idx: 0, size: 'p', headFont: 'baloo', bodyFont: 'tajawal', theme: 'blue', icons: true, iconSet: '3d', custom: {}, showLogo: true, photoMode: 'card', kash: 0, social: ['fb', 'ig', 'x', 'tt'], site: 'saqapp.net/garib', label: 'قريب', playText: 'متوفر على Google Play', fields: {} };
  try { Object.assign(st, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
  var photo = null, customImg = null, busy = $('#busy'), cv = $('#cv'), timer = 0;
  function save() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } }
  function list() { return S.DATA.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return x.d.a === st.aud; }); }
  function cur() { return S.DATA[st.idx]; }

  // القوائم
  function fillTpl() {
    var L = list(); if (!L.some(function (x) { return x.i === st.idx; })) st.idx = L[0].i;
    $('#tpl').innerHTML = L.map(function (x, k) { return '<option value="' + x.i + '">' + (k + 1) + ' — ' + x.d.n + '</option>'; }).join('');
    $('#tpl').value = st.idx;
  }
  $('#size').innerHTML = Object.keys(S.SIZES).map(function (k) { return '<option value="' + k + '">' + S.SIZES[k].n + '</option>'; }).join('');
  $('#dsize').innerHTML = $('#size').innerHTML;
  var fopts = S.FONTS.map(function (f) { return '<option value="' + f.id + '">' + f.n + '</option>'; }).join('');
  $('#hf').innerHTML = fopts; $('#bf').innerHTML = fopts;
  $('#themes').innerHTML = Object.keys(S.THEMES).map(function (k) { var t = S.THEMES[k]; return '<button type="button" data-t="' + k + '" title="' + t.n + '" style="background:linear-gradient(135deg,' + t.c1 + ',' + t.c2 + ')"></button>'; }).join('');
  var soc = { fb: 'فيسبوك', ig: 'إنستغرام', x: 'X', tt: 'تيك توك', wa: 'واتساب' };
  $('#soc').innerHTML = Object.keys(soc).map(function (k) { return '<label><input type="checkbox" data-s="' + k + '"> ' + soc[k] + '</label>'; }).join('');

  // تحميل قيم القالب في الحقول
  var IDS = { head: 'head', sub: 'sub', cta: 'cta', ghost: 'ghost' };
  function loadTpl(keep) {
    var d = cur(), f = keep ? (st.fields[st.idx] || {}) : {};
    st.fields[st.idx] = f;
    Object.keys(IDS).forEach(function (k) { $('#' + IDS[k]).value = f[k] != null ? f[k] : d[k]; });
    [0, 1, 2].forEach(function (i) { var key = 'c' + i; $('#' + key).value = f[key] != null ? f[key] : (d.chips[i] || ''); });
    if (!f.theme) f.theme = d.theme; st.theme = f.theme;
    loadCustom(); ui();
  }
  function loadCustom() {
    var u = st.custom[cur().n + cur().a]; customImg = null;
    if (u) { var im = new Image(); im.onload = function () { customImg = im; ui(); draw(); }; im.src = u; }
  }
  function ui() {
    $('#size').value = st.size; $('#hf').value = st.headFont; $('#bf').value = st.bodyFont;
    $('#icons').checked = st.icons; $('#logo').checked = st.showLogo; $('#pmode').value = st.photoMode;
    $('#kash').value = st.kash; $('#kv').textContent = st.kash;
    $('#site').value = st.site; $('#label').value = st.label; $('#playText').value = st.playText;
    document.querySelectorAll('[data-s]').forEach(function (b) { b.checked = st.social.indexOf(b.dataset.s) > -1; });
    document.querySelectorAll('#themes button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === st.theme); });
    document.querySelectorAll('#aud button').forEach(function (b) { b.classList.toggle('on', b.dataset.a === st.aud); });
    $('#rmPhoto').hidden = !photo; $('#iset').value = st.iconSet; $('#rmIcon').hidden = !customImg;
  }
  function data() {
    var d = cur(), g = function (k) { return $('#' + k).value; };
    return {
      layout: d.layout, theme: st.theme, size: st.size, icon: d.icon, sat1: d.sat1, sat2: d.sat2, head: g('head'), sub: g('sub'), cta: g('cta'), ghost: g('ghost'),
      chips: [g('c0'), g('c1'), g('c2')], kash: st.kash, icons: st.icons, iconSet: st.iconSet, customImg: customImg, showLogo: st.showLogo, photo: photo, photoMode: st.photoMode,
      site: st.site, label: st.label, playText: st.playText, social: st.social, headFont: st.headFont, bodyFont: st.bodyFont
    };
  }
  function draw() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      busy.classList.add('on');
      S.render(cv, data()).then(function () { busy.classList.remove('on'); });
    }, 60);
  }
  function persistFields() {
    var f = st.fields[st.idx] = st.fields[st.idx] || {};
    ['head', 'sub', 'cta', 'ghost', 'c0', 'c1', 'c2'].forEach(function (k) { f[k] = $('#' + k).value; });
    f.theme = st.theme; save();
  }

  // أحداث
  document.querySelectorAll('textarea,input[type=text],#cta,#ghost,#c0,#c1,#c2,#head,#sub').forEach(function (e) { e.addEventListener('input', function () { persistFields(); draw(); }); });
  $('#tpl').onchange = function () { st.idx = +this.value; loadTpl(true); save(); draw(); };
  $('#size').onchange = function () { st.size = this.value; save(); draw(); };
  $('#aud').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.aud = b.dataset.a; fillTpl(); loadTpl(true); save(); draw(); };
  $('#themes').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.t; persistFields(); ui(); draw(); };
  $('#icons').onchange = function () { st.icons = this.checked; save(); draw(); };
  $('#logo').onchange = function () { st.showLogo = this.checked; save(); draw(); };
  $('#pmode').onchange = function () { st.photoMode = this.value; save(); draw(); };
  $('#kash').oninput = function () { st.kash = +this.value; $('#kv').textContent = st.kash; save(); draw(); };
  ['site', 'label', 'playText'].forEach(function (k) { $('#' + k).addEventListener('input', function () { st[k] = this.value; save(); draw(); }); });
  $('#soc').onchange = function () { st.social = Array.from(document.querySelectorAll('[data-s]')).filter(function (b) { return b.checked; }).map(function (b) { return b.dataset.s; }); save(); draw(); };
  $('#photo').onchange = function () {
    var f = this.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image();
    im.onload = function () { photo = im; ui(); draw(); }; im.src = u;
  };
  $('#iset').onchange = function () { st.iconSet = this.value; save(); draw(); };
  $('#iconImg').onchange = function () {
    var f = this.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 640 / Math.max(im.width, im.height)), t = document.createElement('canvas'); t.width = Math.round(im.width * k); t.height = Math.round(im.height * k);
      t.getContext('2d').drawImage(im, 0, 0, t.width, t.height);
      try { st.custom[cur().n + cur().a] = t.toDataURL('image/png'); save(); } catch (e) { }
      customImg = t; ui(); draw();
    }; im.src = u;
  };
  $('#rmIcon').onclick = function () { delete st.custom[cur().n + cur().a]; customImg = null; $('#iconImg').value = ''; save(); ui(); draw(); };
  $('#rmPhoto').onclick = function () { photo = null; $('#photo').value = ''; ui(); draw(); };
  $('#gear').onclick = function () { $('#sheet').hidden = false; $('#dsize').value = st.size; fprev(); };
  $('#x').onclick = function () { $('#sheet').hidden = true; };
  $('#sheet').onclick = function (e) { if (e.target === this) this.hidden = true; };
  function fprev() {
    var p = $('#fprev'); S.loadFont(st.headFont).then(function () { var f = S.FONTS.filter(function (x) { return x.id === st.headFont; })[0]; p.style.fontFamily = '"' + f.f + '"'; p.style.fontWeight = 800; });
  }
  $('#hf').onchange = function () { st.headFont = this.value; save(); fprev(); draw(); };
  $('#bf').onchange = function () { st.bodyFont = this.value; save(); draw(); };
  $('#dsize').onchange = function () { st.size = this.value; save(); ui(); draw(); };
  // داخل تطبيق الأندرويد: الحفظ في المعرض والمشاركة عبر جسر Flutter
  function bridge() { return window.flutter_inappwebview && window.flutter_inappwebview.callHandler ? window.flutter_inappwebview : null; }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }
  function fname() { var d = cur(); return 'qareeb-' + (st.aud === 'c' ? 'zaboon' : 'muqaddim') + '-' + d.n.replace(/\s+/g, '-') + '-' + S.SIZES[st.size].w + 'x' + S.SIZES[st.size].h + '.png'; }
  function act(handler, okMsg) {
    var br = bridge(); if (!br) return false;
    br.callHandler(handler, cv.toDataURL('image/png'), fname()).then(function (r) { toast(r === 'ok' ? okMsg : 'تعذّر: ' + r); }).catch(function (e) { toast('تعذّر: ' + e); });
    return true;
  }
  $('#dl').onclick = function () {
    if (act('saveImage', 'تم الحفظ في المعرض ✓')) return;
    cv.toBlob(function (b) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = fname();
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/png');
  };
  $('#sh').onclick = function () { act('shareImage', 'تمت المشاركة'); };
  window.addEventListener('flutterInAppWebViewPlatformReady', function () { $('#sh').hidden = false; });
  if (bridge()) $('#sh').hidden = false;

  fillTpl(); loadTpl(true); draw();
  window.SQS.debug = { st: st, draw: draw };
})();
