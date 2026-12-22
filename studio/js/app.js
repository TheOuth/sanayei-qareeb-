/* ستوديو ساهلة: المحرر (طبقات + مقابض + شريط أدوات سياقي + لوحات نصف شاشة) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }, S = window.SQS, LS = 'sqs2';
  var cv = $('#cv'), stage = $('#stage'), ov = $('#ov'), fr = $('#fr');
  var D = null, st = { sel: null, trade: 0, sz: 'p', pal: null, dirty: false, tab: 'tpl', tool: null, open: true, cat: 'all', id: { site: 'saqapp.net/sahla', logo: true, foot: true } };

  /* ---------- أيقونات الواجهة ---------- */
  var UI = {
    undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3', mine: 'M3 7h18v13H3zM8 7V4h8v3',
    tpl: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', add: 'M12 4v16M4 12h16', bg: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6', layers: 'M12 3 3 8l9 5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
    id: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8z', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', font: 'M3 19 8.5 5 14 19M5 14h7M17 11v8M17 13a3 3 0 0 1 5 0v6',
    color: 'M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.2-.4-1.2.2-2.2 1.6-2.2h2.4A3.6 3.6 0 0 0 21 9.1C21 5.7 17 3 12 3z', size: 'M4 20 20 4M4 20v-6M4 20h6M20 4v6M20 4h-6',
    align: 'M4 6h16M4 12h10M4 18h14', stroke: 'M5 5h14v14H5z', shadow: 'M5 5h11v11H5zM9 20h11V9', fill: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z', opacity: 'M12 3a9 9 0 1 0 0 18zM12 3v18M12 3a9 9 0 0 1 0 18',
    copy: 'M8 8h12v12H8zM4 16V4h12', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
    unlock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.6-1.6', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', eyeoff: 'M3 3l18 18M10.6 6.2A9 9 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3 3.6M6.6 7.6A17 17 0 0 0 2 12s4 6 10 6a9 9 0 0 0 3-.5',
    text: 'M5 6V4h14v2M12 4v16M9 20h6', shape: 'M4 4h9v9H4zM12 12h8v8h-8z', filter: 'M4 6h16M7 12h10M10 18h4', center: 'M12 3v18M3 12h18', close: 'M6 6l12 12M18 6 6 18', pill: 'M3 8h18v8H3z',
    image: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01', mask: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', swap: 'M4 8h13l-3-3M20 16H7l3 3', star: 'M12 2.6l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17l-5.7 3.1 1.1-6.3L2.8 9.3l6.4-.9z'
  };
  function svg(name, sz) {
    sz = sz || 24; var a = 'width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
    if (S.MDI && S.MDI[name]) return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="currentColor"><path d="' + S.MDI[name] + '"/></svg>';
    if (UI[name]) return '<svg ' + a + '><path d="' + UI[name] + '"/></svg>';
    var ic = S.ICONS[name]; if (!ic) return '';
    return '<svg ' + a + '>' + ic.map(function (o) { return o[0] === 'f' ? '<path d="' + o[1] + '" fill="currentColor" fill-opacity=".18" stroke="none"/>' : o[0] === 'm' ? '<path d="' + o[1] + '" fill="currentColor" stroke="none"/>' : '<path d="' + o[1] + '"/>'; }).join('') + '</svg>';
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }

  /* ---------- حالة المستند ---------- */
  function lay(id) { for (var i = 0; i < D.layers.length; i++) if (D.layers[i].id === id) return D.layers[i]; return null; }
  function members(L) { return L && L.grp ? D.layers.filter(function (x) { return x.grp === L.grp; }) : (L ? [L] : []); }
  function cur() { return st.sel ? lay(st.sel) : null; }
  function trade() { return S.TRADES[st.trade] || S.TRADES[0]; }
  function snapJSON() { return JSON.stringify(D, function (k, v) { return k.charAt(0) === '_' ? undefined : v; }); }
  function ensureFonts() { var ids = {}; D.layers.forEach(function (L) { if (L.t === 'text') ids[L.font] = 1; }); return Promise.all(Object.keys(ids).map(function (f) { return S.loadFont(f); })); }
  function ensureImgs() {
    var ps = []; function need(src, data) { if (src && !S.IMGS[src] && data) ps.push(S.loadImage(data, src).catch(function () { })); }
    D.layers.forEach(function (L) { if (L.t === 'img') need(L.src, L.data); }); if (D.bg && D.bg.img) need(D.bg.img, D.bg.data);
    return Promise.all(ps);
  }
  var drawQ = 0;
  var fast = null; // أثناء السحب: {ids, cache}
  function fastK() { return Math.max(.4, Math.min(1, (cv.clientWidth || 360) * 1.3 / D.w)); }
  function paint() { if (fast && fast.ids) S.renderFast(cv, D, { scale: fastK(), ids: fast.ids, cache: fast.cache }); else if (fast) S.renderDoc(cv, D, { scale: fastK() }); else S.renderDoc(cv, D); }
  function draw() { if (drawQ) return; drawQ = requestAnimationFrame(function () { drawQ = 0; paint(); frame(); }); }
  function redrawNow() { cancelAnimationFrame(drawQ); drawQ = 0; paint(); frame(); }

  /* سجل التراجع */
  var hist = [], hi = -1, htm = 0, ptm = 0;
  function hbtn() { $('#undo').disabled = hi <= 0; $('#redo').disabled = hi >= hist.length - 1; }
  function hpush() { clearTimeout(htm); var s = snapJSON(); if (hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 60) hist.shift(); hi = hist.length - 1; hbtn(); persist(); }
  function change(opt) { st.dirty = true; draw(); clearTimeout(htm); htm = setTimeout(hpush, 450); if (!opt || !opt.keepStrip) updateStrip(true); }
  function hrestore() { D = JSON.parse(hist[hi]); if (st.sel && !lay(st.sel)) st.sel = null; Promise.all([ensureFonts(), ensureImgs()]).then(function () { redrawNow(); fullUI(); hbtn(); persist(); }); }
  function undo() { hpush(); if (hi <= 0) return; hi--; hrestore(); toast('تراجعت خطوة'); }
  function redo() { hpush(); if (hi >= hist.length - 1) return; hi++; hrestore(); toast('أعدت الخطوة'); }
  function persist() { clearTimeout(ptm); ptm = setTimeout(function () { try { localStorage.setItem(LS, JSON.stringify({ D: JSON.parse(snapJSON()), st: { trade: st.trade, sz: st.sz, pal: st.pal, dirty: st.dirty, id: st.id, cat: st.cat } })); } catch (e) { } }, 300); }

  function setDoc(d, keepHist) {
    D = d; st.sel = null; st.tool = null;
    return Promise.all([ensureFonts(), ensureImgs()]).then(function () {
      idApply(); fit(); redrawNow(); fullUI(); if (!keepHist) { hist = []; hi = -1; hpush(); }
    });
  }
  function newFromTpl(id) {
    var tp = S.tplById(id || (D && D.tpl)) || S.tplById("hero"), pal = st.pal || tp.pal;
    st.dirty = false; return setDoc(S.buildDoc(tp.id, st.sz, pal, trade()));
  }

  /* ---------- الهوية: تُطبَّق على كل تصميم ---------- */
  function idApply() {
    D.layers.forEach(function (L) {
      if (L.nm === 'رابط الموقع') { L.txt = st.id.site; L.hide = !st.id.foot; }
      if (L.nm === 'خلفية جوجل بلاي' || L.nm === 'جوجل بلاي') L.hide = !st.id.foot;
      if (L.nm === 'الشعار' || L.nm === 'اسم الخدمة') L.hide = !st.id.logo;
    });
  }

  /* ---------- الأبعاد والعرض ---------- */
  var K = 1; // بكسل المستند لكل بكسل شاشة
  function fit() {
    if (!D) return; var b = $('#stagebox'), aw = b.clientWidth - 20, ah = b.clientHeight - 20; if (aw < 50 || ah < 50) return;
    var s = Math.min(aw / D.w, ah / D.h), w = Math.floor(D.w * s), h = Math.floor(D.h * s);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; K = D.w / w;
    var r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    ov.style.cssText = 'left:' + (r.left - sr.left) + 'px;top:' + (r.top - sr.top) + 'px;width:' + w + 'px;height:' + h + 'px';
    frame();
  }
  function frame() {
    var L = cur(); if (!L || L.hide) { fr.hidden = true; return; }
    if (L.t === 'text') S.layoutText(L);
    fr.hidden = false; var w = L.w / K, h = L.h / K;
    fr.style.cssText = 'left:' + ((L.x - L.w / 2) / K) + 'px;top:' + ((L.y - L.h / 2) / K) + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotate(' + (L.r || 0) + 'deg)';
    fr.classList.toggle('lk', !!L.lock); fr.classList.toggle('sm', w < 70 || h < 70);
    $$('.sd', fr).forEach(function (e) { e.style.display = (L.t === 'icon' || L.lock) ? 'none' : ''; });
  }
  addEventListener('resize', function () { fit(); });
  if (window.ResizeObserver) new ResizeObserver(function () { fit(); }).observe($('#stagebox'));

  /* ---------- اللمس: تحديد وتحريك وتكبير وتدوير ---------- */
  var ptrs = {}, mode = null, g = null;
  function dpt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * K, y: (e.clientY - r.top) * K }; }
  function hitTop(p, big) {
    for (var i = D.layers.length - 1; i >= 0; i--) {
      var L = D.layers[i]; if (L.hide || L.lock) continue;
      if (!big && L.t !== 'text' && L.w * L.h > D.w * D.h * .7 && L.id !== st.sel && !L.ph) continue;
      if (S.hitLayer(L, p.x, p.y)) return L;
    } return null;
  }
  function guides(show) { $('#gx').hidden = !show.x; $('#gy').hidden = !show.y; if (show.x) $('#gx').style.left = show.x / K + 'px'; if (show.y) $('#gy').style.top = show.y / K + 'px'; }
  var dtap = { t: 0, id: null };
  stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('#strip,#sheet')) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; try { stage.setPointerCapture(e.pointerId); } catch (x) { }
    var n = Object.keys(ptrs).length, L = cur(), p = dpt(e);
    if (n === 2 && L && !L.lock) { var ks = Object.keys(ptrs), a = ptrs[ks[0]], b = ptrs[ks[1]]; mode = 'pinch'; g = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), s: JSON.parse(JSON.stringify(L, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })) }; e.preventDefault(); return; }
    if (n > 1) return;
    var hd = e.target.closest('.hd');
    if (hd && L && !L.lock) {
      var h = hd.dataset.h, c0 = { x: L.x, y: L.y };
      if (h === 'rot') { mode = 'rot'; g = { a0: Math.atan2(p.y - c0.y, p.x - c0.x), r0: L.r || 0, c: c0 }; }
      else if (h === 'ml' || h === 'mr') { mode = 'side'; g = { h: h, p0: p, w0: L.w, x0: L.x, y0: L.y, r: (L.r || 0) * Math.PI / 180 }; }
      else { mode = 'scale'; g = { d0: Math.hypot(p.x - c0.x, p.y - c0.y) || 1, c: c0, s: { fs: L.fs, w: L.w, h: L.h } }; }
      e.preventDefault(); return;
    }
    var t = hitTop(p);
    if (!t) {
      if (st.sel) { st.sel = null; fullUI(); frame(); }
      mode = 'bgwait'; g = { p0: p, moved: false, lp: setTimeout(function () { if (mode !== 'bgwait' || g.moved) return; var b2 = hitTop(g.p0, true); if (b2) { select(b2.id); mode = 'move'; g = mvState(b2, g.p0); if (navigator.vibrate) navigator.vibrate(15); toast('اسحب لتحريك العنصر'); } }, 380) };
      e.preventDefault(); return;
    }
    var now = Date.now(); if (dtap.id === t.id && now - dtap.t < 360 && t.t === 'text') { dtap = { t: 0, id: null }; select(t.id); st.tool = 'text'; sheetUI(); e.preventDefault(); return; }
    dtap = { t: now, id: t.id };
    if (st.sel !== t.id) { st.sel = t.id; fullUI(); }
    frame(); mode = 'move'; g = mvState(t, p); e.preventDefault();
  });
  function mvState(t, p) { return { p0: p, x0: t.x, y0: t.y, moved: false, mem: members(t).map(function (m) { return { L: m, x0: m.x, y0: m.y }; }) }; }
  function bgTarget() { return D.bg && D.bg.img ? D.bg : null; }
  function select(id) { st.sel = id; fullUI(); frame(); }
  stage.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (mode === 'bgwait' || mode === 'bgpan') {
      var pp = dpt(e);
      if (mode === 'bgwait') {
        if (Math.hypot(pp.x - g.p0.x, pp.y - g.p0.y) < 6 * K) return;
        g.moved = true; clearTimeout(g.lp); var bt = bgTarget(); if (!bt) { mode = null; return; }
        mode = 'bgpan'; g.t = bt; g.o0 = { ox: bt.ox || 0, oy: bt.oy || 0 };
      }
      if (!fast) fast = { cache: {}, ids: null };
      g.t.ox = Math.max(-1.5, Math.min(1.5, g.o0.ox + (pp.x - g.p0.x) / (D.w * .5))); g.t.oy = Math.max(-1.5, Math.min(1.5, g.o0.oy + (pp.y - g.p0.y) / (D.h * .5)));
      change({ keepStrip: true }); return;
    }
    var L = cur(); if (!mode || !L) return; var p = dpt(e);
    if (mode === 'move' && L.ph) return; /* مكان الصورة الفارغ: اضغط للاختيار فقط بلا سحب */
    if (!fast) { fast = { cache: {}, ids: {} }; (mode === 'move' ? members(L) : [L]).forEach(function (m) { fast.ids[m.id] = 1; }); }
    if (mode === 'pinch') {
      var ks = Object.keys(ptrs); if (ks.length < 2) return; var a = ptrs[ks[0]], b = ptrs[ks[1]], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), r = d / g.d;
      scaleLayer(L, g.s, r); L.r = Math.round((g.s.r || 0) + (an - g.a) * 180 / Math.PI); change({ keepStrip: true }); return;
    }
    if (mode === 'move') {
      var dx = p.x - g.p0.x, dy = p.y - g.p0.y; if (!g.moved && Math.hypot(dx, dy) < 4 * K) return; g.moved = true;
      var nx = g.x0 + dx, ny = g.y0 + dy, thr = 8 * K, sx = null, sy = null, xs = [D.w / 2, D.w * .07, D.w * .93], ys = [D.h / 2];
      D.layers.forEach(function (o) { if (o.id !== L.id && !o.hide && o.w * o.h < D.w * D.h * .6) { xs.push(o.x, o.x - o.w / 2, o.x + o.w / 2); ys.push(o.y, o.y - o.h / 2, o.y + o.h / 2); } });
      var ex = [0, -L.w / 2, L.w / 2], ey = [0, -L.h / 2, L.h / 2], bx = thr, by = thr;
      ex.forEach(function (o) { xs.forEach(function (t) { var dd = t - (nx + o); if (Math.abs(dd) < bx) { bx = Math.abs(dd); sx = t; nx += dd; } }); });
      ey.forEach(function (o) { ys.forEach(function (t) { var dd = t - (ny + o); if (Math.abs(dd) < by) { by = Math.abs(dd); sy = t; ny += dd; } }); });
      var ddx = nx - g.x0, ddy = ny - g.y0; g.mem.forEach(function (m) { m.L.x = m.x0 + ddx; m.L.y = m.y0 + ddy; }); guides({ x: sx, y: sy }); change({ keepStrip: true }); return;
    }
    if (mode === 'scale') { var r2 = Math.hypot(p.x - g.c.x, p.y - g.c.y) / g.d0; scaleLayer(L, g.s, r2); change({ keepStrip: true }); return; }
    if (mode === 'rot') { var an2 = Math.atan2(p.y - g.c.y, p.x - g.c.x), r3 = g.r0 + (an2 - g.a0) * 180 / Math.PI; r3 = Math.round(r3); [0, 90, 180, -90, -180, 270].forEach(function (z) { if (Math.abs(r3 - z) < 4) r3 = z; }); L.r = r3; change({ keepStrip: true }); return; }
    if (mode === 'side') {
      var ca = Math.cos(g.r), sa = Math.sin(g.r), dx2 = p.x - g.p0.x, dy2 = p.y - g.p0.y, d2 = dx2 * ca + dy2 * sa, sg = g.h === 'mr' ? 1 : -1;
      var nw = Math.max(40, g.w0 + sg * d2), dd2 = (nw - g.w0) / 2 * sg; L.w = nw; L.x = g.x0 + dd2 * ca; L.y = g.y0 + dd2 * sa; change({ keepStrip: true }); return;
    }
  });
  function scaleLayer(L, s0, r) {
    r = Math.max(.1, Math.min(8, r));
    if (L.t === 'text') { L.fs = Math.max(10, Math.min(700, s0.fs * r)); L.w = s0.w * r; if (L.pill) L.pill.pad = (L.pill.pad || 0); }
    else { L.w = Math.max(10, s0.w * r); L.h = Math.max(10, s0.h * r); }
  }
  ['pointerup', 'pointercancel'].forEach(function (n) {
    stage.addEventListener(n, function (e) {
      delete ptrs[e.pointerId]; if (g && g.lp) clearTimeout(g.lp); if (Object.keys(ptrs).length < 2 && mode === 'pinch') mode = null;
      if (!Object.keys(ptrs).length) { mode = null; guides({}); clearTimeout(htm); htm = setTimeout(hpush, 200); if (fast) { fast = null; redrawNow(); } }
    });
  });

  /* ---------- أدوات الطبقات ---------- */
  function addLayer(L, noSel) { L.id = S.uid(); D.layers.push(L); if (!noSel) st.sel = L.id; st.tool = null; change(); fullUI(); return L; }
  function dup() {
    var L = cur(); if (!L) return; var ng = L.grp ? 'g' + S.uid() : null, last = null;
    members(L).forEach(function (m) { var c = JSON.parse(JSON.stringify(m, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })); c.id = S.uid(); c.x += 36; c.y += 36; c.bind = null; if (ng) c.grp = ng; D.layers.push(c); if (m.id === L.id) last = c; });
    st.sel = last.id; change(); fullUI();
  }
  function del() { var L = cur(); if (!L) return; var ids = members(L).map(function (m) { return m.id; }); D.layers = D.layers.filter(function (x) { return ids.indexOf(x.id) < 0; }); st.sel = null; st.tool = null; change(); fullUI(); }
  function mv(d) { var L = cur(); if (!L) return; var i = D.layers.indexOf(L), j = Math.max(0, Math.min(D.layers.length - 1, i + d)); D.layers.splice(i, 1); D.layers.splice(j, 0, L); change(); if (st.tab === 'layers') sheetUI(); }

  /* ---------- الشريط السياقي ---------- */
  function btn(k, ic, lb, on) { return '<button type="button" data-k="' + k + '"' + (on ? ' class="on"' : '') + '>' + svg(ic, 22) + '<span>' + lb + '</span></button>'; }
  function stripHTML(L) {
    var h = '';
    if (L.t === 'text') h += btn('text', 'edit', 'تعديل') + btn('font', 'font', 'الخط') + btn('color', 'color', 'اللون') + btn('size', 'size', 'الحجم') + btn('align', 'align', 'محاذاة') + btn('stroke', 'stroke', 'حد') + btn('shadow', 'shadow', 'ظل') + btn('bgpill', 'pill', 'خلفية') + btn('opacity', 'opacity', 'شفافية');
    else if (L.t === 'shape') h += btn('shape', 'shape', 'الشكل') + btn('color', 'color', 'اللون') + btn('stroke', 'stroke', 'حد') + btn('size', 'size', 'الحجم') + btn('shadow', 'shadow', 'ظل') + btn('opacity', 'opacity', 'شفافية');
    else if (L.t === 'icon') h += btn('icon', 'star', 'الأيقونة') + btn('color', 'color', 'اللون') + btn('size', 'size', 'الحجم') + btn('shadow', 'shadow', 'ظل') + btn('opacity', 'opacity', 'شفافية');
    else if (L.t === 'img') h += btn('imgswap', 'swap', 'استبدال') + btn('imgmask', 'mask', 'الشكل') + btn('imgadj', 'filter', 'ضبط') + btn('size', 'size', 'الحجم') + btn('stroke', 'stroke', 'حد') + btn('shadow', 'shadow', 'ظل') + btn('opacity', 'opacity', 'شفافية');
    h += '<i class="sp"></i>' + btn('center', 'center', 'توسيط') + btn('dup', 'copy', 'تكرار') + btn('up', 'up', 'للأمام') + btn('down', 'down', 'للخلف') + btn('lock', L.lock ? 'lock' : 'unlock', L.lock ? 'مقفول' : 'قفل') + btn('del', 'trash', 'حذف');
    return h;
  }
  function updateStrip(soft) {
    var L = cur(), s = $('#strip'); if (!L) { s.hidden = false; s.dataset.key = ''; s.innerHTML = '<span class="sh">اضغط على أي عنصر لتعديله · اضغط مطوّلاً لتحريك الصورة الكبيرة</span>'; return; }
    var key = L.id + L.t + (L.lock ? 1 : 0); if (soft && s.dataset.key === key) return;
    s.dataset.key = key; s.hidden = false; s.innerHTML = stripHTML(L);
    $$('button', s).forEach(function (b) { b.classList.toggle('on', b.dataset.k === st.tool); });
  }
  $('#strip').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var k = b.dataset.k, L = cur(); if (!L) return;
    if (k === 'dup') return dup(); if (k === 'del') return del(); if (k === 'up') return mv(1); if (k === 'down') return mv(-1);
    if (k === 'lock') { var lk = !L.lock; members(L).forEach(function (m) { m.lock = lk; }); change(); updateStrip(); frame(); return; }
    if (k === 'center') { L.x = D.w / 2; change(); return; }
    if (k === 'imgswap') { pickImage(function (src, data) { L.src = src; L.data = data; L.ph = 0; L.z = 1; L.ox = 0; L.oy = 0; change(); }); return; }
    st.tool = st.tool === k ? null : k; st.open = true; sheetUI(); updateStrip();
  });
  function fullUI() { updateStrip(); sheetUI(); navUI(); frame(); }

  /* ---------- اللوحة السفلية ---------- */
  var TITLES = { tpl: 'القوالب', add: 'إضافة', bg: 'الخلفية', layers: 'الطبقات', id: 'هويتي', text: 'تعديل النص', font: 'الخط', color: 'اللون', size: 'الحجم', align: 'المحاذاة', stroke: 'الحد', shadow: 'الظل', bgpill: 'خلفية النص', opacity: 'الشفافية', shape: 'الشكل', icon: 'الأيقونة', imgmask: 'شكل الصورة', imgadj: 'ضبط الصورة' };
  function navUI() { $$('#tabs button').forEach(function (b) { b.classList.toggle('on', !st.tool && b.dataset.t === st.tab); }); }
  function sheetUI() {
    var sh = $('#sheet'), main = $('#main'), key = st.tool || st.tab;
    st.open = true;
    sh.hidden = false; main.classList.remove('noshade'); $('#shTitle').textContent = TITLES[key] || '';
    var body = $('#shBody'), keep = (sheetUI.last === key) ? body.scrollTop : 0; sheetUI.last = key; body._keep = keep; body.innerHTML = '';
    $('#shClose').hidden = !st.tool;
    var L = cur(); if (st.tool && !L) st.tool = null;
    (PANELS[st.tool || st.tab] || function () { })(body, L);
    if (keep) body.scrollTop = keep; navUI();
  }
  $('#tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    st.tab = b.dataset.t; st.tool = null; st.open = true;
    sheetUI(); updateStrip();
  });
  $('#shClose').onclick = function () { st.tool = null; sheetUI(); updateStrip(); };

  /* مكوّنات اللوحات */
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function swatchColors() { var P = S.PAL[D.pal] || S.PAL.sky; return [P.ink, P.pale, P.acc, P.acc2, P.a, P.b, '#FFFFFF', '#000000', '#FFC83D', '#FF6A3D', '#E5322D', '#FF5CA8', '#9A4DE0', '#35A0FF', '#19C3A5', '#52C04A', '#0A2A5E', '#F5F9FF']; }
  function colorRow(host, cur, on, o) {
    o = o || {}; var cols = swatchColors(), seen = {}; cols = cols.filter(function (c) { c = c.toUpperCase(); if (seen[c]) return false; seen[c] = 1; return true; });
    var h = '<div class="cs">' + (o.none ? '<button type="button" class="none' + (!cur ? ' on' : '') + '" data-c="">بدون</button>' : '') + cols.map(function (c) { return '<button type="button" data-c="' + c + '" class="' + ((cur || '').toUpperCase() === c.toUpperCase() ? 'on' : '') + '" style="background:' + c + '"></button>'; }).join('') + '<label class="cc"><input type="color" value="' + (/^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#ffffff') + '"></label></div>';
    var n = el(h); host.appendChild(n);
    n.onclick = function (e) { var b = e.target.closest('button'); if (b) { on(b.dataset.c); $$('button', n).forEach(function (x) { x.classList.toggle('on', x === b); }); } };
    n.querySelector('input').oninput = function () { on(this.value); };
  }
  function slider(host, lb, min, max, step, val, on, unit) {
    var n = el('<label class="sl"><span>' + lb + ' <b>' + Math.round(val * 100) / 100 + (unit || '') + '</b></span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>');
    var inp = n.querySelector('input'), b = n.querySelector('b'); inp.oninput = function () { b.textContent = Math.round(this.value * 100) / 100 + (unit || ''); on(+this.value); }; host.appendChild(n); return n;
  }
  function seg(host, items, cur, on) {
    var n = el('<div class="seg">' + items.map(function (i) { return '<button type="button" data-v="' + i[0] + '" class="' + (String(cur) === String(i[0]) ? 'on' : '') + '">' + i[1] + '</button>'; }).join('') + '</div>');
    n.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', n).forEach(function (x) { x.classList.toggle('on', x === b); }); on(b.dataset.v); }; host.appendChild(n); return n;
  }
  function lbl(host, t) { host.appendChild(el('<div class="lbl">' + t + '</div>')); }
  function pickImage(cb) {
    var f = $('#pick'); f.value = ''; f.onchange = function () {
      var file = f.files[0]; if (!file) return; var im = new Image(), url = URL.createObjectURL(file);
      im.onload = function () {
        var q = Math.min(1, (/png|webp|gif|svg/i.test(file.type || '') ? 1200 : 1500) / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * q); c.height = Math.round(im.height * q);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var png = /png|webp|gif|svg/i.test(file.type || ''), data = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .86), key = 'u' + S.uid();
        S.loadImage(data, key).then(function () { cb(key, data); }); URL.revokeObjectURL(url);
      }; im.src = url;
    }; f.click();
  }

  var PANELS = {};
  /* --- القوالب --- */
  var thumbCache = {};
  function thumbFor(tp) {
    var key = [tp.id, st.sz, st.pal || tp.pal, st.trade].join('|'); if (thumbCache[key]) return thumbCache[key];
    var c = document.createElement('canvas'), d = S.buildDoc(tp.id, st.sz, st.pal || tp.pal, trade()); S.renderDoc(c, d, { scale: Math.min(1, 300 / Math.max(d.w, d.h)) }); return thumbCache[key] = c.toDataURL('image/jpeg', .8);
  }
  PANELS.tpl = function (body) {
    var cats = [['all', 'الكل']].concat(Object.keys(S.CATS).map(function (k) { return [k, S.CATS[k]]; }));
    var top = el('<div class="tplbar"></div>'); body.appendChild(top);
    var svc = el('<button type="button" class="chip big">' + svg(trade().ic, 18) + ' الخدمة: <b>' + esc(trade().n) + '</b> ▾</button>'); svc.onclick = servicePicker; top.appendChild(svc);
    var szs = el('<div class="chips">' + Object.keys(S.SZ).map(function (k) { return '<button type="button" data-z="' + k + '" class="' + (st.sz === k ? 'on' : '') + '">' + S.SZ[k].n + '<small>' + S.SZ[k].d + '</small></button>'; }).join('') + '</div>');
    szs.onclick = function (e) { var b = e.target.closest('button'); if (b) setSize(b.dataset.z); }; body.appendChild(szs);
    var pals = el('<div class="pals">' + Object.keys(S.PAL).map(function (k) { var P = S.PAL[k]; return '<button type="button" data-p="' + k + '" title="' + P.n + '" class="' + ((st.pal || D.pal) === k ? 'on' : '') + '" style="background:linear-gradient(135deg,' + P.a + ',' + P.b + ')"></button>'; }).join('') + '</div>');
    pals.onclick = function (e) { var b = e.target.closest('button'); if (b) setPal(b.dataset.p); }; body.appendChild(pals);
    body.appendChild(el('<div class="seg cats">' + cats.map(function (c) { return '<button type="button" data-c="' + c[0] + '" class="' + (st.cat === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>'));
    $('.cats', body).onclick = function (e) { var b = e.target.closest('button'); if (b) { st.cat = b.dataset.c; sheetUI(); } };
    var grid = el('<div class="tgrid2"></div>'); body.appendChild(grid);
    var list = S.TEMPLATES2.filter(function (t) { return st.cat === 'all' || t.cat === st.cat; }), i = 0;
    (function next() { if (!grid.isConnected || i >= list.length) return; var tp = list[i++], b = el('<button type="button" class="tt' + (D.tpl === tp.id ? ' on' : '') + '"><img alt="" src="' + thumbFor(tp) + '"><span>' + tp.nm + '</span></button>'); b.onclick = function () { applyTpl(tp.id); }; grid.appendChild(b); if (body._keep) body.scrollTop = body._keep; setTimeout(next, 0); })();
  };
  function applyTpl(id) {
    var go = function () { newFromTpl(id).then(function () { st.tool = null; sheetUI(); }); };
    if (st.dirty && !confirm('تطبيق القالب يستبدل تصميمك الحالي. متابعة؟')) return; go();
  }
  function setPal(k) {
    if (!st.dirty) { st.pal = k; newFromTpl(D.tpl); return; }
    var o = S.PAL[D.pal], n = S.PAL[k], map = {}; ['a', 'b', 'ink', 'pale', 'acc', 'acc2', 'soft'].forEach(function (f) { map[o[f].toUpperCase()] = n[f]; });
    function m(v) { return typeof v === 'string' && map[v.toUpperCase()] ? map[v.toUpperCase()] : v; }
    function walk(x) { if (!x || typeof x !== 'object') return; Object.keys(x).forEach(function (kk) { if (kk === 'txt' || kk === 'nm' || kk === 'data' || kk === 'id') return; if (typeof x[kk] === 'string') x[kk] = m(x[kk]); else walk(x[kk]); }); }
    D.layers.forEach(walk); walk(D.bg); walk(D.pat); D.pal = k; st.pal = k; change(); sheetUI();
  }
  function setSize(z) {
    if (z === st.sz) return; st.sz = z;
    if (!st.dirty) { newFromTpl(D.tpl); return; }
    var n = S.SZ[z], sx = n.w / D.w, sy = n.h / D.h, s = Math.min(sx, sy);
    D.layers.forEach(function (L) { L.x *= sx; L.y *= sy; L.w *= s; L.h *= s; if (L.t === 'text') L.fs *= s; if (L.stroke && L.stroke.w) L.stroke.w *= s; });
    D.w = n.w; D.h = n.h; D.sz = z; fit(); change(); sheetUI();
  }
  function setTrade(i) {
    st.trade = i; if (!st.dirty) { newFromTpl(D.tpl); return; }
    var d2 = S.buildDoc(D.tpl, st.sz, D.pal, trade()); D.layers.forEach(function (L) { if (!L.bind) return; var m = d2.layers.filter(function (x) { return x.bind === L.bind; })[0]; if (!m) return; if (L.t === 'text' && L.txt === L.gen) { L.txt = m.txt; L.gen = m.gen; L.fs = m.fs; } else if (L.t === 'icon' && L.name === L.gen) { L.name = m.name; L.gen = m.gen; } });
    D.tr = trade().n; change(); sheetUI();
  }
  function popup(title, node) {
    var m = el('<div class="modal pop"><div class="modalp"><h2>' + title + '<button class="ic dk" type="button">✕</button></h2></div></div>'); m.firstChild.appendChild(node); document.body.appendChild(m);
    m.querySelector('h2 button').onclick = function () { m.remove(); }; m.onclick = function (e) { if (e.target === m) m.remove(); }; return m;
  }
  function servicePicker() {
    var n = el('<div><input type="search" id="sq" placeholder="ابحث عن خدمة…"><div class="svclist"></div></div>'), list = $('.svclist', n);
    function paint() { var q = $('#sq', n).value.trim(); list.innerHTML = S.TRADES.map(function (t, i) { return (!q || t.n.indexOf(q) > -1 || t.p.indexOf(q) > -1) ? '<button type="button" data-i="' + i + '" class="' + (i === st.trade ? 'on' : '') + '">' + svg(t.ic, 26) + '<span>' + esc(t.n) + '</span></button>' : ''; }).join(''); }
    var m = popup('اختر الخدمة', n); paint(); n.querySelector('#sq').oninput = paint;
    list.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; m.remove(); setTrade(+b.dataset.i); };
  }

  /* --- إضافة --- */
  var SHAPES = [['rect', 'مستطيل'], ['round', 'مدوّر'], ['circle', 'دائرة'], ['pill', 'كبسولة'], ['star', 'نجمة'], ['burst', 'انفجار'], ['heart', 'قلب'], ['tri', 'مثلث'], ['diamond', 'معيّن'], ['arrow', 'سهم'], ['blob', 'بقعة'], ['line', 'خط']];
  function shapeLayer(k) {
    var P = S.PAL[D.pal] || S.PAL.sky, s = D.w * .3, L = { t: 'shape', k: k === 'round' ? 'rect' : k, w: s, h: k === 'pill' ? s * .4 : k === 'line' ? s : (k === 'rect' || k === 'round') ? s * .7 : s, x: D.w / 2, y: D.h / 2, r: 0, fill: { c1: P.acc }, stroke: null, rad: k === 'round' ? s * .12 : 0, seed: 3, nm: 'شكل' };
    if (k === 'line') { L.stroke = { c: P.pale, w: 10 }; L.fill = null; L.h = 10; } return L;
  }
  function textLayer(big) {
    var P = S.PAL[D.pal] || S.PAL.sky, col = P.light ? P.ink : P.pale;
    var L = { t: 'text', txt: big ? 'اكتب عنوانك هنا' : 'اكتب نصك هنا', font: 'baloo', wt: 800, fs: big ? D.w * .09 : D.w * .05, col: col, hl: P.acc, al: 'c', lh: 1.25, w: D.w * .8, x: D.w / 2, y: D.h / 2, r: 0, nm: 'نص' }; S.layoutText(L); return L;
  }
  var BADGES = [
    ['جديد!', function (P) { return [{ t: 'shape', k: 'burst', w: 300, h: 300, fill: { c1: P.acc }, sh: { c: 'rgba(0,0,0,.25)', b: 26, x: 0, y: 10 } }, { t: 'text', txt: 'جديد!', font: 'baloo', wt: 800, fs: 84, col: P.ink, al: 'c', w: 260, lh: 1.1, r: -8 }]; }],
    ['زر ابدأ', function (P) { return [{ t: 'shape', k: 'pill', w: 460, h: 110, fill: { c1: P.acc }, sh: { c: 'rgba(0,0,0,.25)', b: 24, x: 0, y: 10 } }, { t: 'text', txt: 'ابدأ الآن', font: 'baloo', wt: 800, fs: 52, col: P.ink, al: 'c', w: 440, lh: 1.1 }]; }],
    ['موثّق', function (P) { return [{ t: 'shape', k: 'pill', w: 340, h: 96, fill: { c1: '#19A65B' } }, { t: 'icon', name: 'check', w: 60, h: 60, ink: '#FFFFFF', acc: '#FFFFFF', style: 'line', x: 110 }, { t: 'text', txt: 'موثّق', font: 'baloo', wt: 800, fs: 48, col: '#FFFFFF', al: 'c', w: 200, lh: 1.1, dx: -34 }]; }],
    ['٥ نجوم', function (P) { var o = [{ t: 'shape', k: 'pill', w: 420, h: 96, fill: { c1: '#FFFFFF' }, sh: { c: 'rgba(0,0,0,.2)', b: 22, x: 0, y: 8 } }]; for (var i = 0; i < 5; i++) o.push({ t: 'icon', name: 'star', w: 62, h: 62, ink: '#E0A400', acc: '#FFC83D', dx: (i - 2) * 76 }); return o; }],
    ['شارة', function (P) { return [{ t: 'shape', k: 'circle', w: 260, h: 260, fill: { c1: P.acc2 }, stroke: { c: '#FFFFFF', w: 10 }, sh: { c: 'rgba(0,0,0,.25)', b: 26, x: 0, y: 10 } }, { t: 'text', txt: 'خصم\n٢٠٪', font: 'baloo', wt: 800, fs: 70, col: '#FFFFFF', al: 'c', w: 220, lh: 1.05, r: -10 }]; }]
  ];
  PANELS.add = function (body) {
    body.appendChild(el('<div class="addgrid"><button type="button" data-a="h1">' + svg('text', 26) + '<span>عنوان</span></button><button type="button" data-a="t">' + svg('edit', 26) + '<span>نص</span></button><button type="button" data-a="img">' + svg('image', 26) + '<span>صورة</span></button><button type="button" data-a="ic">' + svg('star', 26) + '<span>أيقونة</span></button></div>'));
    var ag = $('.addgrid', body);
    ag.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var a = b.dataset.a;
      if (a === 'h1') addLayer(textLayer(true)); else if (a === 't') addLayer(textLayer(false));
      else if (a === 'img') pickImage(function (src, data) { var im = S.IMGS[src], w = D.w * .6, h = w * im.height / im.width; if (h > D.h * .6) { h = D.h * .6; w = h * im.width / im.height; } addLayer({ t: 'img', src: src, data: data, w: w, h: h, x: D.w / 2, y: D.h / 2, r: 0, mask: 'round', z: 1, ox: 0, oy: 0, nm: 'صورة' }); });
      else if (a === 'ic') { st.tool = 'iconAdd'; sheetUI(); }
    };
    lbl(body, 'أشكال');
    body.appendChild(el('<div class="shgrid">' + SHAPES.map(function (s) { return '<button type="button" data-s="' + s[0] + '"><i class="shp s-' + s[0] + '"></i><span>' + s[1] + '</span></button>'; }).join('') + '</div>'));
    $('.shgrid', body).onclick = function (e) { var b = e.target.closest('button'); if (b) addLayer(shapeLayer(b.dataset.s)); };
    lbl(body, 'ملصقات جاهزة');
    body.appendChild(el('<div class="shgrid bd">' + BADGES.map(function (b, i) { return '<button type="button" data-b="' + i + '"><span>' + b[0] + '</span></button>'; }).join('') + '</div>'));
    $('.bd', body).onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var P = S.PAL[D.pal] || S.PAL.sky, parts = BADGES[+b.dataset.b][1](P), ids = [], cx = D.w / 2, cy = D.h / 2;
      parts.forEach(function (p) { var dx = p.dx || 0; delete p.dx; p.id = S.uid(); p.x = cx + dx; p.y = cy; p.r = p.r || 0; if (p.t === 'text') S.layoutText(Object.assign(p, { hl: P.acc })); D.layers.push(p); ids.push(p.id); });
      st.sel = ids[ids.length - 1]; change(); fullUI();
    };
  };
  PANELS.iconAdd = function (body) { iconGrid(body, null, function (name) { var P = S.PAL[D.pal] || S.PAL.sky; addLayer({ t: 'icon', name: name, w: D.w * .22, h: D.w * .22, x: D.w / 2, y: D.h / 2, r: 0, ink: P.light ? P.ink : P.pale, acc: P.acc, style: 'duo', nm: 'أيقونة' }); }); };
  TITLES.iconAdd = 'اختر أيقونة';
  function iconGrid(body, cur, on) {
    var n = el('<div class="icgrid">' + (S.MDI_LIST || Object.keys(S.ICONS)).map(function (k) { return '<button type="button" data-n="' + k + '" class="' + (k === cur ? 'on' : '') + '">' + svg(k, 30) + '</button>'; }).join('') + '</div>');
    n.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', n).forEach(function (x) { x.classList.toggle('on', x === b); }); on(b.dataset.n); }; body.appendChild(n);
  }

  /* --- الخلفية --- */
  PANELS.bg = function (body) {
    var b = D.bg || (D.bg = { c1: '#ffffff' }), chg = function () { change({ keepStrip: true }); };
    lbl(body, 'لون ثابت'); colorRow(body, b.c2 ? '' : b.c1, function (c) { b.c1 = c; delete b.c2; chg(); });
    lbl(body, 'تدرّج');
    body.appendChild(el('<div class="gradrow">' + Object.keys(S.PAL).map(function (k) { var P = S.PAL[k]; return '<button type="button" data-p="' + k + '" style="background:linear-gradient(160deg,' + P.a + ',' + P.b + ')"></button>'; }).join('') + '</div>'));
    $('.gradrow', body).onclick = function (e) { var x = e.target.closest('button'); if (!x) return; var P = S.PAL[x.dataset.p]; b.c1 = P.a; b.c2 = P.b; b.ang = b.ang == null ? 160 : b.ang; chg(); sheetUI(); };
    if (b.c2) { slider(body, 'اتجاه التدرّج', 0, 360, 5, b.ang == null ? 160 : b.ang, function (v) { b.ang = v; chg(); }, '°'); lbl(body, 'اللون الثاني'); colorRow(body, b.c2, function (c) { b.c2 = c; chg(); }); }
    lbl(body, 'نقش'); var pt = D.pat || {};
    seg(body, [['', 'بدون'], ['dots', 'نقاط'], ['grid', 'شبكة'], ['lines', 'خطوط'], ['rings', 'دوائر']], pt.k || '', function (v) { D.pat = v ? { k: v, c: (pt.c || '#ffffff'), a: pt.a == null ? .1 : pt.a, s: pt.s, cx: pt.cx, cy: pt.cy } : null; chg(); sheetUI(); });
    if (D.pat) { slider(body, 'وضوح النقش', 0.02, .4, .02, D.pat.a == null ? .1 : D.pat.a, function (v) { D.pat.a = v; chg(); }); }
    lbl(body, 'صورة خلفية');
    var pb = el('<div class="row2"><button type="button" class="btn2">＋ اختر صورة</button><button type="button" class="btn2 danger">إزالة</button></div>'); body.appendChild(pb);
    pb.children[0].onclick = function () { pickImage(function (src, data) { b.img = src; b.data = data; b.dim = .25; b.dimc = '#000000'; chg(); sheetUI(); }); };
    pb.children[1].onclick = function () { delete b.img; delete b.data; chg(); sheetUI(); };
    if (b.img) { slider(body, 'تعتيم', 0, .9, .05, b.dim || 0, function (v) { b.dim = v; chg(); }); slider(body, 'تكبير', 1, 3, .05, b.z || 1, function (v) { b.z = v; chg(); }); slider(body, 'يمين / يسار', -1, 1, .05, b.ox || 0, function (v) { b.ox = v; chg(); }); slider(body, 'أعلى / أسفل', -1, 1, .05, b.oy || 0, function (v) { b.oy = v; chg(); }); }
  };

  /* --- الطبقات --- */
  var LN = { text: 'نص', shape: 'شكل', icon: 'أيقونة', img: 'صورة' };
  PANELS.layers = function (body) {
    var n = el('<div class="llist"></div>'), seen = {}; body.appendChild(n);
    D.layers.slice().reverse().forEach(function (L) {
      if (L.grp) { if (seen[L.grp]) return; seen[L.grp] = 1; }
      var mem = members(L), main = mem.filter(function (m) { return m.t !== 'shape'; }).pop() || L;
      var nm = L.grp ? (L.gname || 'مجموعة') + (main.t === 'text' ? ' · ' + (main.txt || '').replace(/[\n*]/g, ' ').slice(0, 18) : '') : (L.t === 'text' ? (L.txt || '').replace(/[\n*]/g, ' ').slice(0, 26) : (L.nm || LN[L.t]));
      var hide = mem.every(function (m) { return m.hide; }), lock = mem.every(function (m) { return m.lock; }), on = mem.some(function (m) { return m.id === st.sel; });
      n.appendChild(el('<div class="lr' + (on ? ' on' : '') + (hide ? ' off' : '') + '" data-id="' + main.id + '"><i class="lt">' + svg(L.grp ? 'layers' : L.t === 'text' ? 'text' : L.t === 'img' ? 'image' : L.t === 'icon' ? 'star' : 'shape', 18) + '</i><span class="nm">' + esc(nm || LN[L.t]) + '</span><button type="button" data-a="eye">' + svg(hide ? 'eyeoff' : 'eye', 18) + '</button><button type="button" data-a="lock">' + svg(lock ? 'lock' : 'unlock', 18) + '</button><button type="button" data-a="del">' + svg('trash', 18) + '</button></div>'));
    });
    n.onclick = function (e) {
      var r = e.target.closest('.lr'); if (!r) return; var L = lay(r.dataset.id), a = e.target.closest('button'); if (!L) return; var mem = members(L);
      if (a && a.dataset.a === 'eye') { var h = !mem.every(function (m) { return m.hide; }); mem.forEach(function (m) { m.hide = h; }); change({ keepStrip: true }); sheetUI(); frame(); return; }
      if (a && a.dataset.a === 'lock') { var l = !mem.every(function (m) { return m.lock; }); mem.forEach(function (m) { m.lock = l; }); change(); sheetUI(); return; }
      if (a && a.dataset.a === 'del') { var ids = mem.map(function (m) { return m.id; }); D.layers = D.layers.filter(function (x) { return ids.indexOf(x.id) < 0; }); if (st.sel && !lay(st.sel)) st.sel = null; change(); fullUI(); return; }
      st.sel = L.id; fullUI();
    };
  };

  /* --- الهوية --- */
  PANELS.id = function (body) {
    lbl(body, 'تُطبَّق على كل تصاميمك');
    var f = el('<label class="fld">رابط الموقع<input id="idsite" dir="ltr"></label>'); body.appendChild(f); var inp = $('input', f); inp.value = st.id.site; inp.oninput = function () { st.id.site = this.value; idApply(); change({ keepStrip: true }); };
    body.appendChild(el('<div class="chk"><label><input type="checkbox" id="idlogo"> إظهار الشعار واسم الخدمة</label><label><input type="checkbox" id="idfoot"> إظهار الشريط السفلي (الرابط وجوجل بلاي)</label></div>'));
    $('#idlogo', body).checked = st.id.logo; $('#idfoot', body).checked = st.id.foot;
    $('#idlogo', body).onchange = function () { st.id.logo = this.checked; idApply(); change({ keepStrip: true }); };
    $('#idfoot', body).onchange = function () { st.id.foot = this.checked; idApply(); change({ keepStrip: true }); };
    body.appendChild(el('<p class="hint">لتغيير الألوان استخدم «القوالب» ثم اختر اللوحة اللونية. ولتغيير الخط حدّد أي نص ثم «الخط».</p>'));
    var clr = el('<button type="button" class="btn2 danger">مسح كل شيء وإعادة الضبط</button>'); body.appendChild(clr); clr.onclick = function () { if (!confirm('مسح التصميم الحالي والإعدادات؟')) return; try { localStorage.removeItem(LS); } catch (e) { } location.reload(); };
  };

  /* --- أدوات العنصر المحدد --- */
  PANELS.text = function (body, L) {
    var ta = el('<textarea rows="3" id="ttx"></textarea>'); body.appendChild(ta); ta.value = L.txt;
    var wl = el('<div class="wl">اضغط كلمة لتمييزها بلون العنوان المميّز</div>'), wd = el('<div class="words"></div>'); body.appendChild(wl); body.appendChild(wd);
    function flags(raw) { var on = false, out = []; String(raw).split('\n').forEach(function (ln) { ln.split(/\s+/).filter(Boolean).forEach(function (t) { var a = on; for (var i = 0; i < t.length; i++) if (t[i] === '*') { on = !on; if (on) a = true; } out.push(a); }); }); return out; }
    function clean(raw) { return String(raw).replace(/\*/g, ''); }
    function words(raw) { var o = []; clean(raw).split('\n').forEach(function (ln) { ln.split(/\s+/).filter(Boolean).forEach(function (w) { o.push(w); }); }); return o; }
    function compose(raw, fl) { var k = 0; return clean(raw).split('\n').map(function (ln) { var o = [], run = false; ln.split(/\s+/).filter(Boolean).forEach(function (w) { var on = !!fl[k++]; if (on && !run) { o.push('*' + w); run = true; } else if (!on && run) { o[o.length - 1] += '*'; o.push(w); run = false; } else o.push(w); }); if (run) o[o.length - 1] += '*'; return o.join(' '); }).join('\n'); }
    function paint() { var w = words(L.txt), f = flags(L.txt); wd.innerHTML = w.map(function (x, i) { return '<button type="button" data-i="' + i + '" class="' + (f[i] ? 'on' : '') + '">' + esc(x) + '</button>'; }).join(''); }
    ta.oninput = function () { var oldW = words(L.txt).length, f = flags(L.txt).slice(0, words(ta.value).length); while (f.length < words(ta.value).length) f.push(false); L.txt = compose(ta.value.replace(/\*/g, ''), f); if (L.gen != null && L.txt !== L.gen) { } paint(); change({ keepStrip: true }); };
    wd.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var f = flags(L.txt), i = +b.dataset.i; f[i] = !f[i]; L.txt = compose(L.txt, f); ta.value = clean(L.txt); paint(); change({ keepStrip: true }); };
    paint(); setTimeout(function () { try { ta.focus(); } catch (e) { } }, 60);
  };
  PANELS.font = function (body, L) {
    lbl(body, 'الوزن'); seg(body, [[500, 'عادي'], [700, 'عريض'], [900, 'ثقيل']], L.wt >= 850 ? 900 : L.wt >= 650 ? 700 : 500, function (v) { L.wt = +v; change({ keepStrip: true }); });
    var list = el('<div class="flist"></div>'); body.appendChild(list);
    S.FONTS.forEach(function (f) { var b = el('<button type="button" data-f="' + f.id + '" class="' + (L.font === f.id ? 'on' : '') + '"><span style="font-family:\'' + f.f + '\'">ساهلة · خدمتك أسهل</span><small>' + f.n + '</small></button>'); list.appendChild(b); S.loadFont(f.id); });
    list.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', list).forEach(function (x) { x.classList.toggle('on', x === b); }); L.font = b.dataset.f; S.loadFont(L.font).then(function () { change({ keepStrip: true }); }); };
  };
  PANELS.color = function (body, L) {
    var chg = function () { change({ keepStrip: true }); };
    if (L.t === 'text') {
      lbl(body, 'لون النص'); colorRow(body, L.col, function (c) { L.col = c; chg(); }); lbl(body, 'لون الكلمات المميّزة'); colorRow(body, L.hl, function (c) { L.hl = c; chg(); });
    } else if (L.t === 'shape') {
      lbl(body, 'لون التعبئة'); colorRow(body, L.fill && L.fill.c1, function (c) { L.fill = Object.assign({}, L.fill || {}, { c1: c }); if (!L.fill.c2) delete L.fill.c2; chg(); }, { none: true });
      lbl(body, 'تدرّج (لون ثانٍ)'); colorRow(body, L.fill && L.fill.c2, function (c) { L.fill = Object.assign({ c1: '#FFC83D' }, L.fill || {}); if (c) L.fill.c2 = c; else delete L.fill.c2; chg(); }, { none: true });
    } else if (L.t === 'icon') {
      lbl(body, 'لون الخط'); colorRow(body, L.ink, function (c) { L.ink = c; chg(); }); lbl(body, 'لون التعبئة'); colorRow(body, L.acc, function (c) { L.acc = c; chg(); });
      lbl(body, 'النمط'); seg(body, [['duo', 'ثنائي'], ['line', 'خطّي'], ['solid', 'ممتلئ']], L.style || 'duo', function (v) { L.style = v; chg(); });
      slider(body, 'سماكة الخط', 1, 3, .1, L.lw || 1.7, function (v) { L.lw = v; chg(); });
    }
  };
  PANELS.size = function (body, L) {
    if (L.t === 'text') { slider(body, 'حجم الخط', 12, 400, 1, Math.round(L.fs), function (v) { L.fs = v; chg2(); }); slider(body, 'عرض الصندوق', 80, D.w * 1.2, 5, Math.round(L.w), function (v) { L.w = v; chg2(); }); slider(body, 'الدوران', -180, 180, 1, L.r || 0, function (v) { L.r = v; chg2(); }, '°'); }
    else { var asp = L.h / L.w; slider(body, 'الحجم', 20, D.w * 1.4, 2, Math.round(L.w), function (v) { L.w = v; L.h = L.t === 'icon' ? v : v * asp; chg2(); }); slider(body, 'الدوران', -180, 180, 1, L.r || 0, function (v) { L.r = v; chg2(); }, '°'); if (L.t === 'shape' && L.k !== 'circle') slider(body, 'الارتفاع', 6, D.h, 2, Math.round(L.h), function (v) { L.h = v; chg2(); }); }
    function chg2() { change({ keepStrip: true }); }
  };
  PANELS.align = function (body, L) {
    seg(body, [['r', 'يمين'], ['c', 'وسط'], ['l', 'يسار']], L.al || 'r', function (v) { L.al = v; change({ keepStrip: true }); });
    slider(body, 'تباعد الأسطر', .9, 2, .05, L.lh || 1.2, function (v) { L.lh = v; change({ keepStrip: true }); });
  };
  PANELS.stroke = function (body, L) {
    var chg = function () { change({ keepStrip: true }); }; var o = L.t === 'text' ? 'sk' : 'stroke';
    lbl(body, L.t === 'text' ? 'حدّ الحروف' : 'الحدّ'); colorRow(body, L[o] && L[o].c, function (c) { L[o] = Object.assign({ w: L.t === 'text' ? 8 : 6 }, L[o] || {}, { c: c }); if (!L[o].w) L[o].w = 6; chg(); }, { none: true });
    $('.none', body).onclick = function () { L[o] = null; chg(); sheetUI(); };
    slider(body, 'السماكة', 0, 40, 1, (L[o] && L[o].w) || 0, function (v) { if (!L[o]) L[o] = { c: '#FFFFFF', w: 0 }; L[o].w = v; chg(); });
  };
  PANELS.shadow = function (body, L) {
    var chg = function () { change({ keepStrip: true }); }, sh = L.sh || null;
    seg(body, [['', 'بدون'], ['soft', 'ناعم'], ['hard', 'صلب'], ['glow', 'توهّج']], !sh ? '' : sh.b === 0 ? 'hard' : sh.glow ? 'glow' : 'soft', function (v) {
      if (!v) L.sh = null; else if (v === 'soft') L.sh = { c: 'rgba(8,20,60,.35)', b: 36, x: 0, y: 14 }; else if (v === 'hard') L.sh = { c: 'rgba(8,20,60,.55)', b: 0, x: 8, y: 8 }; else L.sh = { c: S.PAL[D.pal].acc, b: 40, x: 0, y: 0, glow: 1 };
      chg(); sheetUI();
    });
    if (L.sh) { slider(body, 'الضبابية', 0, 80, 1, L.sh.b, function (v) { L.sh.b = v; chg(); }); slider(body, 'الإزاحة', -40, 40, 1, L.sh.y || 0, function (v) { L.sh.y = v; L.sh.x = L.sh.b === 0 ? v : 0; chg(); }); }
  };
  PANELS.bgpill = function (body, L) {
    var chg = function () { change({ keepStrip: true }); };
    colorRow(body, L.pill && L.pill.c, function (c) { L.pill = Object.assign({ pad: L.fs * .3 }, L.pill || {}, { c: c }); chg(); }, { none: true });
    $('.none', body).onclick = function () { L.pill = null; chg(); sheetUI(); };
    if (L.pill) slider(body, 'الحشوة', 0, 80, 1, Math.round(L.pill.pad || 0), function (v) { L.pill.pad = v; chg(); });
  };
  PANELS.opacity = function (body, L) { slider(body, 'الشفافية', 5, 100, 1, Math.round((L.o == null ? 1 : L.o) * 100), function (v) { L.o = v / 100; change({ keepStrip: true }); }, '%'); };
  PANELS.shape = function (body, L) {
    seg(body, SHAPES.map(function (s) { return [s[0], s[1]]; }), L.k === 'rect' && L.rad > 0 ? 'round' : L.k, function (v) { L.k = v === 'round' ? 'rect' : v; if (v === 'round' && !L.rad) L.rad = Math.min(L.w, L.h) * .15; if (v === 'rect') L.rad = 0; change({ keepStrip: true }); sheetUI(); });
    if (L.k === 'rect') slider(body, 'استدارة الزوايا', 0, Math.min(L.w, L.h) / 2, 2, L.rad || 0, function (v) { L.rad = v; change({ keepStrip: true }); });
  };
  PANELS.icon = function (body, L) { iconGrid(body, L.name, function (n) { L.name = n; L.gen = null; change({ keepStrip: true }); }); };
  PANELS.imgmask = function (body, L) {
    seg(body, [['rect', 'مستطيل'], ['round', 'مدوّر'], ['circle', 'دائرة'], ['blob', 'بقعة']], L.mask || 'rect', function (v) { L.mask = v; change({ keepStrip: true }); });
    slider(body, 'استدارة الزوايا', 0, Math.min(L.w, L.h) / 2, 2, L.rad == null ? Math.min(L.w, L.h) * .1 : L.rad, function (v) { L.rad = v; change({ keepStrip: true }); });
  };
  var FILTERS = [['', 'أصلي', null], ['bw', 'أبيض وأسود', { gr: 1 }], ['warm', 'دافئ', { sp: 30, sa: 120 }], ['vivid', 'زاهٍ', { sa: 150, co: 110 }], ['soft', 'ناعم', { br: 108, co: 90 }], ['dark', 'غامق', { br: 85, co: 120 }]];
  PANELS.imgadj = function (body, L) {
    var f = L.f = L.f || {}, chg = function () { change({ keepStrip: true }); };
    lbl(body, 'فلاتر'); var fl = el('<div class="chips">' + FILTERS.map(function (x) { return '<button type="button" data-k="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'); body.appendChild(fl);
    fl.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var x = FILTERS.filter(function (y) { return y[0] === b.dataset.k; })[0]; L.f = x[2] ? Object.assign({}, x[2]) : {}; chg(); sheetUI(); };
    slider(body, 'السطوع', 50, 150, 1, f.br == null ? 100 : f.br, function (v) { L.f.br = v; chg(); }, '%'); slider(body, 'التباين', 50, 150, 1, f.co == null ? 100 : f.co, function (v) { L.f.co = v; chg(); }, '%'); slider(body, 'التشبّع', 0, 200, 1, f.sa == null ? 100 : f.sa, function (v) { L.f.sa = v; chg(); }, '%');
    lbl(body, 'ضبط الإطار'); slider(body, 'تكبير', 1, 3, .05, L.z || 1, function (v) { L.z = v; chg(); }); slider(body, 'يمين / يسار', -1, 1, .05, L.ox || 0, function (v) { L.ox = v; chg(); }); slider(body, 'أعلى / أسفل', -1, 1, .05, L.oy || 0, function (v) { L.oy = v; chg(); });
  };

  /* ---------- التصدير والتصاميم المحفوظة ---------- */
  function bridge() { return window.StudioApp || null; }
  window.__studioDone = function (r) { toast(r === 'ok' ? (window.__studioOk || 'تم') : 'تعذّر: ' + r); };
  function enc(c, bn) { if (!bn) return { url: c.toDataURL('image/png'), ext: 'png', type: 'image/png' }; var q = .92, u = c.toDataURL('image/jpeg', q); while (u.length > 540000 && q > .4) { q -= .07; u = c.toDataURL('image/jpeg', q); } return { url: u, ext: 'jpg', type: 'image/jpeg' }; }
  function fname(ext, z) { var n = S.SZ[z || st.sz]; return 'sahla-' + trade().n.replace(/\s+/g, '-') + '-' + n.w + 'x' + n.h + '.' + ext; }
  function renderFull(doc) { var c = document.createElement('canvas'); S.renderDoc(c, doc); return c; }
  function dlUrl(e, name) { var bin = atob(e.url.split(',')[1]), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([arr], { type: e.type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function caption() { var h = '', s = ''; D.layers.forEach(function (L) { if (L.t === 'text' && L.bind === 'head') h = L.txt; if (L.t === 'text' && L.bind === 'sub') s = L.txt; }); return (h.replace(/[*]/g, '').replace(/\n/g, ' ') + '\n' + s.replace(/\n/g, ' ') + '\n\n🔗 ' + st.id.site + '\n#ساهلة #السودان').trim(); }
  $('#exp').onclick = function () { hpush(); $('#cap').value = caption(); $('#bpBtn').hidden = st.sz !== 'b'; $('#sh').hidden = !bridge(); $('#xsheet').hidden = false; };
  $('#xX').onclick = function () { $('#xsheet').hidden = true; };
  $('#dl').onclick = function () {
    var e = enc(renderFull(D), st.sz === 'b'), br = bridge(), nm = fname(e.ext);
    if (br) { window.__studioOk = st.sz === 'b' ? 'تم الحفظ ✓ ارفعه من لوحة التحكم ← الإعدادات ← البنر الإعلاني' : 'تم الحفظ في المعرض ✓'; br.postMessage(JSON.stringify({ act: 'save', data: e.url, name: nm })); } else { dlUrl(e, nm); if (st.sz === 'b') toast('ارفعه من لوحة التحكم ← الإعدادات ← البنر الإعلاني'); }
  };
  $('#sh').onclick = function () { var e = enc(renderFull(D), st.sz === 'b'); window.__studioOk = 'تمت المشاركة'; bridge().postMessage(JSON.stringify({ act: 'share', data: e.url, name: fname(e.ext) })); };
  $('#full').onclick = function () { $('#xsheet').hidden = true; $('#fullImg').src = renderFull(D).toDataURL('image/jpeg', .9); $('#fullv').hidden = false; };
  $('#fullv').onclick = function () { this.hidden = true; };
  $('#capCopy').onclick = function () { var ta = $('#cap'), ok = function () { toast('تم النسخ ✓'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, function () { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { } }); else { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { } } };
  $('#bpBtn').onclick = function () { var u = renderFull(D).toDataURL('image/jpeg', .9); $$('#bprev .bi').forEach(function (im) { im.src = u; }); $('#xsheet').hidden = true; $('#bprev').hidden = false; };
  $('#bpX').onclick = function () { $('#bprev').hidden = true; };
  $('#allsz').onclick = function () {
    var keys = Object.keys(S.SZ), i = 0, br = bridge(); $('#xsheet').hidden = true; toast('جارٍ تجهيز ' + keys.length + ' مقاسات…'); window.__studioOk = 'تم الحفظ ✓';
    var base = JSON.parse(snapJSON());
    (function next() {
      if (i >= keys.length) { toast('تم تصدير كل المقاسات ✓'); return; }
      var z = keys[i++], n = S.SZ[z], d = JSON.parse(JSON.stringify(base)), sx = n.w / d.w, sy = n.h / d.h, s = Math.min(sx, sy);
      if (z !== st.sz) { d.layers.forEach(function (L) { L.x *= sx; L.y *= sy; L.w *= s; L.h *= s; if (L.t === 'text') L.fs *= s; }); d.w = n.w; d.h = n.h; }
      var e = enc(renderFull(d), z === 'b'); if (br) br.postMessage(JSON.stringify({ act: 'save', data: e.url, name: fname(e.ext, z) })); else dlUrl(e, fname(e.ext, z)); setTimeout(next, 800);
    })();
  };
  var DL = 'sqs2_drafts';
  function dget() { try { return JSON.parse(localStorage.getItem(DL) || '[]'); } catch (e) { return []; } }
  function dpaint() { var L = dget(); $('#dGrid').innerHTML = L.length ? L.map(function (x) { return '<div class="dc"><button type="button" data-o="' + x.id + '"><img src="' + x.th + '" alt=""><span>' + esc(x.n) + '</span></button><b data-x="' + x.id + '" role="button" aria-label="حذف">✕</b></div>'; }).join('') : '<p class="hint">لا توجد تصاميم محفوظة بعد.</p>'; }
  $('#mine').onclick = function () { dpaint(); $('#dsheet').hidden = false; };
  $('#dX').onclick = function () { $('#dsheet').hidden = true; };
  $('#dSave').onclick = function () {
    hpush(); var t = document.createElement('canvas'); S.renderDoc(t, D, { scale: 260 / D.w });
    var L = dget(); L.unshift({ id: Date.now(), n: trade().n, d: JSON.parse(snapJSON()), s: { trade: st.trade, sz: st.sz, pal: st.pal, dirty: st.dirty }, th: t.toDataURL('image/jpeg', .7) }); L = L.slice(0, 12);
    var ok = false; while (L.length && !ok) { try { localStorage.setItem(DL, JSON.stringify(L)); ok = true; } catch (e) { L.pop(); } } toast(ok ? 'تم حفظ التصميم ✓' : 'تعذّر الحفظ، المساحة ممتلئة'); dpaint();
  };
  $('#dGrid').onclick = function (e) {
    var x = e.target.closest('[data-x]'), o = e.target.closest('[data-o]'), L = dget();
    if (x) { L = L.filter(function (d) { return String(d.id) !== x.dataset.x; }); try { localStorage.setItem(DL, JSON.stringify(L)); } catch (er) { } dpaint(); return; }
    if (o) { var d = L.filter(function (z) { return String(z.id) === o.dataset.o; })[0]; if (!d) return; Object.assign(st, d.s); setDoc(d.d).then(function () { st.dirty = d.s.dirty; $('#dsheet').hidden = true; toast('فُتح التصميم'); }); }
  };
  $('#undo').onclick = undo; $('#redo').onclick = redo;
  $('#undo').innerHTML = svg('undo', 22); $('#redo').innerHTML = svg('redo', 22); $('#mine').innerHTML = svg('mine', 22);
  var NAV = { tpl: ['tpl', 'قوالب'], add: ['add', 'إضافة'], bg: ['bg', 'الخلفية'], layers: ['layers', 'الطبقات'], id: ['id', 'هويتي'] };
  $$('#tabs button').forEach(function (b) { var n = NAV[b.dataset.t]; b.innerHTML = svg(n[0], 24) + '<span>' + n[1] + '</span>'; });
  document.addEventListener('focusin', function (e) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox' && e.target.type !== 'color') $('#main').classList.add('typing'); });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) $('#main').classList.remove('typing'); setTimeout(fit, 60); }, 120); });

  /* ---------- البدء ---------- */
  function start() {
    var saved = null; try { saved = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { }
    var fonts = Promise.all(['baloo', 'tajawal', 'lalezar'].map(S.loadFont)), logo = S.loadImage('assets/logo.png', 'logo').catch(function () { });
    Promise.all([fonts, logo]).then(function () {
      if (saved && saved.D && saved.D.v === 2) { Object.assign(st, saved.st || {}); if (st.id && /garib/.test(st.id.site || '')) st.id.site = st.id.site.replace('garib', 'sahla'); (saved.D.layers || []).forEach(function (L) { if (L.t === 'text') { if (/garib/.test(L.txt || '')) L.txt = L.txt.replace('garib', 'sahla'); L.txt = (L.txt || '').replace(/زول قريب/g, 'ساهلة'); } }); return setDoc(saved.D); }
      return newFromTpl('hero');
    }).then(function () { window.SQS.debug = { st: st, D: function () { return D; } }; });
  }
  start();
})();
