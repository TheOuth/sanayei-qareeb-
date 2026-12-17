/* قوالب ستوديو زول قريب: كل قالب «مولّد» يبني طبقات حسب المقاس واللوحة اللونية ومحتوى المهنة. */
(function () {
  'use strict';
  var S = window.SQS = window.SQS || {};
  var SZ = {
    p: { w: 1080, h: 1350, n: 'منشور عمودي', d: '4:5', k: 'tall' },
    s: { w: 1080, h: 1080, n: 'منشور مربع', d: '1:1', k: 'sq' },
    st: { w: 1080, h: 1920, n: 'قصة / ريلز', d: '9:16', k: 'tall' },
    l: { w: 1200, h: 630, n: 'أفقي', d: '1.9:1', k: 'wide' },
    b: { w: 1200, h: 400, n: 'بنر التطبيق', d: '3:1', k: 'ban' }
  };
  S.SZ = SZ;
  var PAL = {
    sky:   { n: 'سماوي', a: '#35A0FF', b: '#0B3FA0', ink: '#0A2A5E', pale: '#FFFFFF', acc: '#FFC83D', acc2: '#FF6A3D', soft: '#E8F3FF', dark: false },
    navy:  { n: 'كحلي', a: '#1B2F6B', b: '#0A1233', ink: '#0A1233', pale: '#FFFFFF', acc: '#FFC83D', acc2: '#35A0FF', soft: '#E6ECFA', dark: true },
    mint:  { n: 'نعناعي', a: '#19C3A5', b: '#08647A', ink: '#053F4D', pale: '#FFFFFF', acc: '#FFE066', acc2: '#FF6A3D', soft: '#DFF8F3', dark: false },
    forest:{ n: 'أخضر', a: '#52C04A', b: '#17683A', ink: '#0F4A27', pale: '#FFFFFF', acc: '#FFE066', acc2: '#FF8A1F', soft: '#E4F6DF', dark: false },
    violet:{ n: 'بنفسجي', a: '#9A4DE0', b: '#37116F', ink: '#2A0D57', pale: '#FFFFFF', acc: '#FFC83D', acc2: '#FF5CA8', soft: '#F0E6FD', dark: false },
    sunset:{ n: 'غروب', a: '#FF9A3D', b: '#E5322D', ink: '#4A1308', pale: '#FFFFFF', acc: '#FFF0B8', acc2: '#0B3FA0', soft: '#FFEBDD', dark: false },
    rose:  { n: 'وردي', a: '#FF6B95', b: '#B0245A', ink: '#5A0E2E', pale: '#FFFFFF', acc: '#FFE08A', acc2: '#35A0FF', soft: '#FFE6EE', dark: false },
    sand:  { n: 'رملي فاتح', a: '#FFF8EA', b: '#FFE7BF', ink: '#2B1B0C', pale: '#FFFFFF', acc: '#FF6A3D', acc2: '#0B7A6B', soft: '#FFF1D6', dark: false, light: true },
    cloud: { n: 'سحابي فاتح', a: '#F5F9FF', b: '#D9E9FF', ink: '#0A2A5E', pale: '#FFFFFF', acc: '#2E92F5', acc2: '#FF8A1F', soft: '#EAF3FF', dark: false, light: true },
    night: { n: 'ليلي', a: '#161B26', b: '#07090F', ink: '#07090F', pale: '#FFFFFF', acc: '#FFC83D', acc2: '#35A0FF', soft: '#1E2533', dark: true }
  };
  S.PAL = PAL;
  function fontFor(F) { return F; }
  function rnd(seed) { var s = seed || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* ---------- مولّد الطبقات ---------- */
  function Ctx(sz, pal, trade, opt) {
    var d = SZ[sz], c = { sz: sz, W: d.w, H: d.h, k: d.k, P: PAL[pal] || PAL.sky, pal: pal, T: trade, o: opt || {}, layers: [], bgd: null, pat: null };
    c.m = Math.round(c.W * .07);
    c.add = function (L) { L.id = S.uid(); if (L.x == null) L.x = c.W / 2; if (L.y == null) L.y = c.H / 2; c.layers.push(L); return L; };
    /* نص: top = أعلى الصندوق، cx = مركز الصندوق الأفقي */
    c.text = function (o) {
      var L = { t: 'text', txt: o.txt, font: o.font || 'baloo', wt: o.wt || 800, col: o.col || c.P.pale, hl: o.hl || c.P.acc, al: o.al || 'r', lh: o.lh || 1.22, w: o.w, fs: o.fs || 60, sk: o.sk || null, pill: o.pill || null, sh: o.sh || null, o: o.o, r: o.r || 0, bind: o.bind, nm: o.nm };
      if (o.fit) { var fs = o.fit[0]; while (fs > o.fit[1]) { L.fs = fs; S.layoutText(L); var big = L.h > o.fit[2]; if (!big) { var tooWide = false; L._lines.forEach(function (ln) { ln.ws.forEach(function (w) { if (w.w > L.w) tooWide = true; }); }); if (!tooWide) break; } fs -= 2; } L.fs = fs; }
      S.layoutText(L); L.x = o.cx; L.y = (o.top != null ? o.top : o.cy - L.h / 2) + L.h / 2; if (o.bind) L.gen = L.txt;
      return c.add(L);
    };
    c.shape = function (o) { var L = { t: 'shape', k: o.k || 'rect', w: o.w, h: o.h == null ? o.w : o.h, x: o.x, y: o.y, r: o.r || 0, fill: o.fill == null ? null : (typeof o.fill === 'string' ? { c1: o.fill } : o.fill), stroke: o.stroke || null, rad: o.rad || 0, sh: o.sh || null, o: o.o, seed: o.seed, nm: o.nm }; return c.add(L); };
    c.icon = function (o) { var L = { t: 'icon', name: o.name, w: o.s, h: o.s, x: o.x, y: o.y, r: o.r || 0, ink: o.ink || c.P.ink, acc: o.acc || c.P.acc, style: o.style || 'duo', lw: o.lw, sh: o.sh || null, o: o.o, bind: o.bind, nm: o.nm }; if (o.bind) L.gen = o.name; return c.add(L); };
    c.img = function (o) { return c.add({ t: 'img', src: o.src, w: o.w, h: o.h, x: o.x, y: o.y, r: o.r || 0, mask: o.mask || 'round', rad: o.rad, z: 1, ox: 0, oy: 0, sh: o.sh || null, stroke: o.stroke || null, nm: o.nm }); };
    c.bg = function (a, b, ang, mode) { c.bgd = { c1: a, c2: b, ang: ang == null ? 160 : ang, mode: mode }; };
    return c;
  }
  var softSh = function (a, b, y) { return { c: 'rgba(8,20,60,' + (a == null ? .28 : a) + ')', b: b == null ? 40 : b, x: 0, y: y == null ? 16 : y }; };

  /* ---------- مناطق التخطيط حسب المقاس ---------- */
  function regions(c, o) {
    o = o || {}; var W = c.W, H = c.H, m = c.m, r = {};
    if (c.k === 'ban') {
      var m2 = 34; r.art = { x: m2, y: m2 * .7, w: W * .27, h: H - m2 * 1.4 }; r.txt = { x: W * .33, y: m2, w: W * .62, h: H - m2 * 2 };
      r.foot = null; r.brand = null; r.cta = { x: W * .33, w: W * .62, y: H - m2 - 64, h: 64 };
    } else if (c.k === 'wide') {
      r.art = { x: m, y: m + 20, w: W * .36, h: H - m * 2 - 90 }; r.txt = { x: W * .42, y: m + 70, w: W * .52 - 0, h: H * .5 };
      r.foot = { y: H - 62, h: 62 }; r.brand = { x: W - m, y: m * .8 }; r.cta = { x: W * .42, w: W * .52, y: H - 62 - 86, h: 66 };
    } else {
      var story = c.sz === 'st', fh = H * (c.k === 'sq' ? .08 : .062), top = m * 1.2 + 70 + (story ? 150 : 0), ctaH = Math.round(W * .085), tall = c.H / c.W;
      var artH = o.artH || (c.k === 'sq' ? H * .4 : H * (tall > 1.6 ? .36 : .4));
      r.foot = { y: H - fh - m * .25 - (story ? 230 : 0), h: fh }; r.brand = { x: W - m, y: m * 1.05 + (story ? 150 : 0) };
      r.cta = { x: m, w: W - m * 2, y: r.foot.y - ctaH - m * .9, h: ctaH };
      if (o.textFirst) { r.txt = { x: m, y: top, w: W - m * 2, h: H * (c.k === 'sq' ? .36 : .3) }; r.art = { x: m, y: r.txt.y + r.txt.h + 10, w: W - m * 2, h: r.cta.y - (r.txt.y + r.txt.h) - 30 }; }
      else { r.art = { x: m, y: top, w: W - m * 2, h: artH }; r.txt = { x: m, y: r.art.y + r.art.h + m * .5, w: W - m * 2, h: r.cta.y - (r.art.y + r.art.h) - m * .9 }; }
    }
    return r;
  }

  /* في الأفقي والبنر: عنوان بعرض كامل وتحته صف من العناصر */
  function fullRow(c, R) {
    var W = c.W, H = c.H;
    if (c.k === 'wide') { R.txt = { x: c.m, y: 118, w: W - c.m * 2, h: 128, full: 1 }; R.art = { x: c.m, y: 262, w: W - c.m * 2, h: H - 62 - 258 - 14 }; R.cta = null; }
    else if (c.k === 'ban') { R.txt = { x: 40, y: 28, w: W - 80, h: 84, full: 1 }; R.art = { x: 40, y: 124, w: W - 80, h: H - 124 - 28 }; R.cta = null; }
    return R;
  }
  /* ---------- مكوّنات مشتركة ---------- */
  function brandMark(c, R, dark) {
    if (!R.brand) return;
    var P = c.P, W = c.W, s = c.k === 'wide' ? 52 : Math.round(c.W * .06), tx = dark ? P.ink : P.pale;
    c.img({ src: 'logo', w: s, h: s, x: R.brand.x - s / 2, y: R.brand.y + s / 2, mask: 'round', rad: s * .26, nm: 'الشعار' });
    c.text({ txt: 'زول قريب', font: 'baloo', wt: 800, fs: Math.round(s * .56), col: tx, w: 300, al: 'r', cx: R.brand.x - s - 14 - 150, top: R.brand.y + s * .12, nm: 'اسم الخدمة' });
  }
  function footer(c, R, dark) {
    if (!R.foot) return; var P = c.P, W = c.W, y = R.foot.y + R.foot.h / 2, col = dark ? P.ink : P.pale;
    c.text({ txt: 'saqapp.net/garib', font: 'tajawal', wt: 700, fs: Math.round(R.foot.h * .36), col: col, o: .92, w: 460, al: 'l', cx: c.m + 230, top: y - R.foot.h * .22, nm: 'رابط الموقع' });
    var pw = Math.round(W * .27), ph = Math.round(R.foot.h * .72);
    c.shape({ k: 'pill', w: pw, h: ph, x: W - c.m - pw / 2, y: y, fill: dark ? P.ink : 'rgba(255,255,255,.16)', stroke: dark ? null : { c: 'rgba(255,255,255,.55)', w: 2 }, nm: 'خلفية جوجل بلاي' });
    c.text({ txt: 'متوفر على Google Play', font: 'tajawal', wt: 700, fs: Math.round(ph * .36), col: P.pale, w: pw * 2, al: 'c', cx: W - c.m - pw / 2, top: y - ph * .21, nm: 'جوجل بلاي' });
  }
  function cta(c, R, label, o) {
    o = o || {}; if (o.skipWide && (c.k === 'wide' || c.k === 'ban')) return; var P = c.P, b = R.cta, w = o.w || Math.min(b.w, c.k === 'ban' ? 300 : c.W * .62), h = b.h, x = o.x != null ? o.x : (c.k === 'wide' || c.k === 'ban' ? b.x + w / 2 : c.W / 2);
    c.shape({ k: 'pill', w: w, h: h, x: x, y: b.y + h / 2, fill: o.fill || P.acc, sh: softSh(.25, 24, 10), nm: 'زر الدعوة' });
    c.text({ txt: label, bind: 'cta', font: 'baloo', wt: 800, fs: Math.round(h * .46), col: o.col || P.ink, w: w, al: 'c', cx: x, top: b.y + h * .22, nm: 'نص الزر' });
  }
  function head(c, R, txt, o) {
    o = o || {}; if (R.txt.full) txt = txt.replace(/\n/g, ' '); var P = c.P, bx = R.txt, al = o.al || (c.k === 'wide' || c.k === 'ban' ? 'r' : 'r'), mx = c.k === 'ban' ? 62 : c.k === 'wide' ? 78 : (c.W * .092);
    return c.text({ txt: txt, bind: 'head', font: o.font || 'baloo', wt: o.wt || 800, fs: 80, col: o.col || P.pale, hl: o.hl || P.acc, al: al, w: bx.w, cx: bx.x + bx.w / 2, top: bx.y, fit: [o.max || mx, 30, o.h || (bx.full ? bx.h * .98 : c.k === 'ban' ? bx.h * .5 : bx.h * .58)], lh: o.lh || 1.18, sk: o.sk, sh: o.sh, nm: 'العنوان' });
  }
  function sub(c, R, hd, txt, o) {
    o = o || {}; if (c.k === 'ban') return null; var P = c.P, bx = R.txt;
    var top = hd.y + hd.h / 2 + 16, lim = (R.cta ? R.cta.y : c.H - 80) - top - 18, f0 = Math.round(c.W * (c.k === 'wide' ? .026 : .036));
    return c.text({ txt: txt, bind: 'sub', font: 'tajawal', wt: 500, fs: f0, col: o.col || P.pale, o: .9, al: o.al || 'r', w: bx.w, cx: bx.x + bx.w / 2, top: top, lh: 1.4, fit: [f0, 16, Math.max(40, lim)], nm: 'السطر الداعم' });
  }
  /* بلاطة أيقونة كبيرة بإطار */
  function tile(c, x, y, s, name, o) {
    o = o || {}; var P = c.P;
    c.shape({ k: 'rect', rad: s * .26, w: s, h: s, x: x, y: y, r: o.r || 0, fill: o.fill || { c1: P.pale }, sh: softSh(.28, 50, 22), nm: 'بلاطة' });
    return c.icon({ name: name, s: s * .62, x: x, y: y, r: o.r || 0, ink: o.ink || P.ink, acc: o.acc || P.acc, lw: o.lw || 1.5, bind: o.bind, nm: 'أيقونة' });
  }
  function sparkles(c, box, n, seed, col) {
    var r = rnd(seed); for (var i = 0; i < n; i++) { var s = 14 + r() * 30; c.shape({ k: 'star', w: s, h: s, x: box.x + r() * box.w, y: box.y + r() * box.h, r: r() * 40, fill: col || c.P.acc, o: .55 + r() * .4, nm: 'نجمة' }); }
  }
  function blobs(c, specs) { specs.forEach(function (b) { c.shape({ k: b.k || 'circle', w: b.w, h: b.h || b.w, x: b.x, y: b.y, fill: b.fill, o: b.o, seed: b.seed, stroke: b.stroke, nm: 'زخرفة' }); }); }
  function tags(c, box, list, o) {
    o = o || {}; var P = c.P, x = box.x + box.w, y = box.y, fs = o.fs || Math.round(c.W * .03), pad = fs * .7, rows = 0;
    list.forEach(function (t, i) {
      var L = { t: 'text', txt: t, font: 'tajawal', wt: 800, fs: fs, w: 600 }; S.layoutText(L); var w = Math.max(L._mw, 10) + pad * 2.2, h = fs * 1.9;
      if (x - w < box.x) { x = box.x + box.w; y += h + 12; }
      c.shape({ k: 'pill', w: w, h: h, x: x - w / 2, y: y + h / 2, fill: o.fill || 'rgba(255,255,255,.18)', stroke: o.stroke || { c: 'rgba(255,255,255,.5)', w: 2 }, nm: 'وسم' });
      c.text({ txt: t, font: 'tajawal', wt: 800, fs: fs, col: o.col || P.pale, w: w, al: 'c', cx: x - w / 2, top: y + h * .2, nm: 'وسم' });
      x -= w + 12;
    });
  }

  /* ---------- القوالب ---------- */
  var T = [];
  function add(id, nm, cat, pal, mk, o) { T.push({ id: id, nm: nm, cat: cat, pal: pal, mk: mk, o: o || {} }); }

  // 1) الأيقونة الكبيرة
  add('hero', 'الأيقونة الكبيرة', 'download', 'sky', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h) * (c.k === 'tall' || c.k === 'sq' ? .78 : .92);
    c.bg(P.a, P.b, 160); c.pat = { k: 'dots', c: '#ffffff', a: .1 };
    blobs(c, [{ k: 'circle', w: s * 1.55, x: cx, y: cy, fill: 'rgba(255,255,255,.1)' }, { k: 'circle', w: s * 1.15, x: cx, y: cy, fill: 'rgba(255,255,255,.12)' }]);
    tile(c, cx, cy, s * .78, t.ic, { r: -6, bind: 'ic' });
    tile(c, cx - s * .52, cy - s * .38, s * .3, t.ic2, { r: -12, fill: { c1: P.acc }, ink: P.ink, acc: P.pale });
    tile(c, cx + s * .5, cy + s * .34, s * .27, t.ic3, { r: 10 });
    sparkles(c, { x: a.x, y: a.y, w: a.w, h: a.h }, 7, 11);
    brandMark(c, R); var h = head(c, R, t.h); sub(c, R, h, t.s); cta(c, R, 'حمّل تطبيق زول قريب'); footer(c, R);
  });

  // 2) طباعي جريء
  add('type', 'طباعي جريء', 'download', 'night', function (c, t) {
    var P = c.P, R = regions(c, { textFirst: true }), a = R.art;
    c.bg(P.a, P.b, 180); c.pat = { k: 'grid', c: '#ffffff', a: .05, s: 90 };
    blobs(c, [{ k: 'blob', w: c.W * .9, h: c.W * .8, x: c.W * .15, y: c.H * .86, fill: { c1: P.acc2, c2: P.acc, ang: 135 }, o: .16, seed: 4 }]);
    brandMark(c, R);
    var big = c.W * (c.k === 'ban' ? .09 : .125), h = head(c, R, t.h, { max: big, font: 'lalezar', wt: 400, h: R.txt.h * (c.k === 'tall' || c.k === 'sq' ? 1.15 : .85), lh: 1.08, col: P.pale });
    var u = h.y + h.h / 2 + 8; c.shape({ k: 'pill', w: c.W * .22, h: 14, x: R.txt.x + R.txt.w - c.W * .11, y: u, fill: P.acc, nm: 'خط' });
    sub(c, R, { y: h.y + 20, h: h.h }, t.s, { col: P.pale });
    var cx = a.x + a.w / 2, cy = a.y + a.h * .52, s = Math.min(a.w, a.h) * .7;
    c.icon({ name: t.ic, s: s, x: c.k === 'wide' || c.k === 'ban' ? a.x + a.w / 2 : cx - a.w * .2, y: cy, ink: P.pale, acc: P.acc, lw: 1.3, r: -6, bind: 'ic', nm: 'أيقونة' });
    c.icon({ name: t.ic2, s: s * .42, x: cx + a.w * .26, y: cy - s * .22, ink: P.pale, acc: P.acc2, lw: 1.5, r: 10, bind: 'ic2', nm: 'أيقونة' });
    cta(c, R, 'حمّل تطبيق زول قريب', { fill: P.acc, col: P.ink }); footer(c, R);
  });

  // 3) شاشة الجوال
  add('phone', 'شاشة الجوال', 'download', 'cloud', function (c, t) {
    var P = c.P, R = regions(c, { textFirst: true }), a = R.art;
    c.bg(P.a, P.b, 170);
    blobs(c, [{ k: 'circle', w: c.W * .8, x: c.W * .85, y: c.H * .5, fill: P.acc, o: .2 }, { k: 'circle', w: c.W * .45, x: c.W * .05, y: c.H * .35, fill: P.acc2, o: .15 }]);
    brandMark(c, R, true);
    var h = head(c, R, t.h, { col: P.ink, hl: P.acc }); sub(c, R, h, t.s, { col: P.ink });
    var ph = Math.min(a.h * .98, a.w * 1.2), pw = ph / 2, px = a.x + a.w / 2, py = a.y + a.h / 2 + (c.k === 'wide' ? 0 : 20);
    if (c.k === 'wide' || c.k === 'ban') { px = a.x + a.w / 2; }
    c.shape({ k: 'rect', rad: pw * .13, w: pw, h: ph, x: px, y: py, fill: P.ink, sh: softSh(.35, 60, 26), nm: 'الجوال' });
    c.shape({ k: 'rect', rad: pw * .1, w: pw * .93, h: ph * .955, x: px, y: py, fill: '#F6FAFF', nm: 'الشاشة' });
    c.shape({ k: 'pill', w: pw * .3, h: ph * .018, x: px, y: py - ph * .45, fill: P.ink, nm: 'الشق' });
    c.shape({ k: 'rect', rad: pw * .06, w: pw * .8, h: ph * .1, x: px, y: py - ph * .33, fill: '#FFFFFF', stroke: { c: '#dfe9f6', w: 2 }, nm: 'بحث' });
    c.icon({ name: 'search', s: pw * .09, x: px + pw * .3, y: py - ph * .33, ink: P.ink, acc: P.acc, style: 'line', lw: 2, nm: 'بحث' });
    for (var i = 0; i < 3; i++) {
      var yy = py - ph * .17 + i * ph * .165;
      c.shape({ k: 'rect', rad: pw * .06, w: pw * .8, h: ph * .14, x: px, y: yy, fill: '#FFFFFF', sh: softSh(.1, 14, 4), nm: 'بطاقة' });
      c.shape({ k: 'circle', w: ph * .085, x: px + pw * .26, y: yy, fill: [P.a, P.acc, P.acc2][i], nm: 'صورة' });
      c.shape({ k: 'pill', w: pw * .32, h: ph * .02, x: px - pw * .02, y: yy - ph * .025, fill: '#C9D6EA', nm: 'سطر' });
      c.shape({ k: 'pill', w: pw * .22, h: ph * .016, x: px - pw * .07, y: yy + ph * .02, fill: '#E1E9F5', nm: 'سطر' });
      c.icon({ name: 'star', s: pw * .06, x: px - pw * .26, y: yy, ink: '#E0A400', acc: P.acc, nm: 'نجمة' });
    }
    cta(c, R, 'حمّل تطبيق زول قريب', { fill: P.ink, col: P.pale }); footer(c, R, true);
  });

  // 4) نصفان
  add('split', 'نصفان', 'download', 'violet', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, W = c.W, H = c.H;
    c.bg(P.a, P.b, 150);
    var wideMode = c.k === 'wide' || c.k === 'ban';
    if (!wideMode) {
      c.shape({ k: 'rect', w: W * 2.2, h: H, x: W / 2, y: R.txt.y - 90 + H / 2, r: -5, fill: { c1: P.pale }, sh: softSh(.2, 40, -8), nm: 'قطع' });
      var cx = a.x + a.w / 2, cy = a.y + a.h * .42, s = a.h * .66;
      c.shape({ k: 'circle', w: s * 1.2, x: cx, y: cy, fill: 'rgba(255,255,255,.16)', nm: 'هالة' });
      c.icon({ name: t.ic, s: s, x: cx, y: cy, ink: P.pale, acc: P.acc, lw: 1.4, bind: 'ic', nm: 'أيقونة' });
      c.icon({ name: t.ic2, s: s * .38, x: cx - s * .62, y: cy + s * .2, ink: P.pale, acc: P.acc2, r: -10, bind: 'ic2', nm: 'أيقونة' });
      c.icon({ name: t.ic3, s: s * .34, x: cx + s * .62, y: cy - s * .26, ink: P.pale, acc: P.acc2, r: 12, bind: 'ic3', nm: 'أيقونة' });
      brandMark(c, R);
      var h = head(c, R, t.h, { col: P.ink, hl: P.a }); sub(c, R, h, t.s, { col: P.ink }); cta(c, R, 'حمّل تطبيق زول قريب', { fill: P.ink, col: P.pale }); footer(c, R, true);
    } else {
      c.shape({ k: 'rect', w: W * .62, h: H * 1.6, x: W * .66, y: H / 2, r: 8, fill: P.pale, nm: 'قطع' });
      var s2 = Math.min(a.w, a.h) * .9; c.icon({ name: t.ic, s: s2, x: a.x + a.w / 2, y: a.y + a.h / 2, ink: P.pale, acc: P.acc, lw: 1.4, bind: 'ic', nm: 'أيقونة' });
      var h2 = head(c, R, t.h, { col: P.ink, hl: P.a }); sub(c, R, h2, t.s, { col: P.ink }); cta(c, R, 'حمّل تطبيق زول قريب', { fill: P.ink, col: P.pale }); footer(c, R, true);
    }
  });

  // 5) ملصق ورقي
  add('paper', 'ملصق ورقي', 'download', 'sand', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, W = c.W;
    c.bg(P.a, P.b, 170); c.pat = { k: 'dots', c: '#2B1B0C', a: .08, s: 46 };
    brandMark(c, R, true);
    var cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h) * .9;
    c.shape({ k: 'blob', w: s * 1.15, h: s * 1.05, x: cx, y: cy, fill: P.acc, seed: 9, nm: 'بقعة' });
    c.shape({ k: 'blob', w: s * 1.02, h: s * .95, x: cx + 14, y: cy + 16, fill: P.ink, o: .9, seed: 9, nm: 'ظل صلب' });
    c.shape({ k: 'blob', w: s * 1.05, h: s * .98, x: cx, y: cy, fill: P.acc2, seed: 5, nm: 'بقعة' });
    c.icon({ name: t.ic, s: s * .62, x: cx, y: cy, ink: P.ink, acc: P.pale, lw: 1.6, r: -6, bind: 'ic', nm: 'أيقونة' });
    c.icon({ name: 'star', s: s * .2, x: cx + s * .48, y: cy - s * .42, ink: P.ink, acc: P.acc, r: 14, nm: 'نجمة' });
    c.icon({ name: 'spark', s: s * .16, x: cx - s * .52, y: cy + s * .34, ink: P.ink, acc: P.pale, nm: 'لمعة' });
    var h = head(c, R, t.h, { col: P.ink, hl: P.acc2, sh: { c: P.pale, b: 0, x: 4, y: 4 } }); sub(c, R, h, t.s, { col: P.ink });
    cta(c, R, 'حمّل تطبيق زول قريب', { fill: P.ink, col: P.pale }); footer(c, R, true);
  });

  // 6) الأسئلة: ماذا تفعل؟ (تفاعل)
  add('poll', 'سؤال للجمهور', 'engage', 'navy', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), W = c.W, H = c.H, a = R.art;
    c.bg(P.a, P.b, 165); c.pat = { k: 'rings', c: '#ffffff', a: .06, cx: .5, cy: .3 };
    brandMark(c, R);
    var q = 'عطل ' + t.n + ' فجأة،\nماذا تفعل؟';
    var h = head(c, R, q.replace('عطل ' + t.n, 'عطل *' + t.n + '*'), { max: W * .1 });
    var opts = [['أتصل بأي رقم', 'x', P.acc2], ['أفتح زول قريب', 'check', P.acc]];
    if (c.k === 'wide' || c.k === 'ban') { var bw = (R.txt.w - 24) / 2; }
    var vertical = c.k === 'tall' || c.k === 'sq', bw2 = vertical ? a.w : (a.w - 24) / 2, bh = vertical ? Math.min(a.h / 2 - 16, c.sz === 'st' ? 300 : 210) : a.h * .9;
    var cols = [['أ', 'أبحث بين المعارف', 'x'], ['ب', 'أفتح زول قريب', 'check']];
    cols.forEach(function (o, i) {
      var y = vertical ? a.y + 20 + i * (bh + 26) : a.y + a.h / 2, x = vertical ? a.x + a.w / 2 : (a.x + a.w) - bw2 / 2 - i * (bw2 + 24), good = i === 1;
      c.shape({ k: 'rect', rad: 34, w: bw2, h: bh, x: x, y: y + (vertical ? bh / 2 : 0), fill: good ? { c1: P.acc } : { c1: 'rgba(255,255,255,.1)' }, stroke: good ? null : { c: 'rgba(255,255,255,.4)', w: 3 }, sh: good ? softSh(.3, 30, 12) : null, nm: 'خيار' });
      var yy = y + (vertical ? bh / 2 : 0);
      c.shape({ k: 'circle', w: bh * .5, x: x + bw2 / 2 - bh * .42, y: yy, fill: good ? P.ink : 'rgba(255,255,255,.2)', nm: 'حرف' });
      c.text({ txt: o[0], font: 'baloo', wt: 800, fs: bh * .3, col: good ? P.acc : P.pale, w: bh * .5, al: 'c', cx: x + bw2 / 2 - bh * .42, top: yy - bh * .24, nm: 'حرف الخيار' });
      c.text({ txt: o[1], font: 'baloo', wt: 800, fs: Math.round(bh * .26), col: good ? P.ink : P.pale, w: bw2 - bh * .95, al: 'r', cx: x - bh * .2, top: yy - bh * .17, fit: [Math.round(bh * .26), 16, bh * .5], nm: 'نص الخيار' });
    });
    if (R.cta) c.text({ txt: 'اكتب (أ) أو (ب) في التعليقات 👇', font: 'tajawal', wt: 800, fs: Math.round(W * .04), col: P.pale, w: W - c.m * 2, al: 'c', cx: W / 2, top: R.cta.y + R.cta.h * .1, nm: 'دعوة للتعليق' });
    footer(c, R);
  });

  // 7) ثلاث خطوات
  add('steps', 'ثلاث خطوات', 'engage', 'mint', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), W = c.W, a = R.art;
    c.bg(P.a, P.b, 165); c.pat = { k: 'dots', c: '#ffffff', a: .1 };
    brandMark(c, R);
    var h = head(c, R, 'اطلب ' + t.n + '\nبـ*ثلاث* خطوات', { max: W * .105 });
    var st = [['اختر الخدمة', 'search'], ['تواصل مباشرة مع الأقرب', 'chat'], ['نفّذ وقيّم التجربة', 'star']];
    var vert = c.k === 'tall' || c.k === 'sq', gap = 18, bw = vert ? a.w : (a.w - gap * 2) / 3, bh = vert ? Math.min((a.h - gap * 2) / 3, 190) : a.h * .84;
    st.forEach(function (o, i) {
      var x = vert ? a.x + a.w / 2 : a.x + a.w - bw / 2 - i * (bw + gap), y = vert ? a.y + bh / 2 + i * (bh + gap) : a.y + a.h / 2;
      c.shape({ k: 'rect', rad: 30, w: bw, h: bh, x: x, y: y, fill: 'rgba(255,255,255,.95)', sh: softSh(.18, 26, 10), nm: 'بطاقة' });
      var d = Math.min(bh * .66, 120), ix = vert ? x + bw / 2 - d * .75 : x, iy = vert ? y : y - bh * .2;
      c.shape({ k: 'circle', w: d, x: ix, y: iy, fill: P.ink, nm: 'دائرة' });
      c.icon({ name: o[1], s: d * .56, x: ix, y: iy, ink: P.pale, acc: P.acc, nm: 'أيقونة' });
      c.shape({ k: 'circle', w: d * .38, x: ix + d * .4, y: iy - d * .4, fill: P.acc, nm: 'رقم' });
      c.text({ txt: String(i + 1), font: 'baloo', wt: 800, fs: d * .26, col: P.ink, w: d, al: 'c', cx: ix + d * .4, top: iy - d * .4 - d * .17, nm: 'رقم' });
      var tw = vert ? bw - d - 90 : bw - 30, re = vert ? ix - d / 2 - 22 : x + tw / 2;
      c.text({ txt: o[0], font: 'baloo', wt: 800, fs: 40, col: P.ink, w: tw, al: vert ? 'r' : 'c', cx: vert ? re - tw / 2 : x, top: vert ? y - bh * .17 : y + bh * .08, fit: [vert ? Math.round(bh * .24) : 44, 18, vert ? bh * .6 : bh * .34], nm: 'الخطوة' });
    });
    cta(c, R, 'جرّب زول قريب الآن', { fill: P.ink, col: P.pale, skipWide: true }); footer(c, R);
  });

  // 8) رأي عميل
  add('quote', 'رأي عميل', 'engage', 'sand', function (c, t) {
    var P = c.P, R = regions(c, { textFirst: true }), W = c.W, H = c.H, a = R.art;
    c.bg(P.a, P.b, 170); c.pat = { k: 'dots', c: '#2B1B0C', a: .07, s: 50 };
    brandMark(c, R, true);
    var cx = W / 2, wd = c.k === 'wide' || c.k === 'ban', avail = R.cta.y - R.txt.y - 30, top = wd ? (c.k === 'wide' ? 80 : 26) : 0, ch = wd ? R.cta.y - top - 16 : Math.min(avail, W * .82), cw = W - c.m * 2; if (!wd) top = R.txt.y + (avail - ch) / 2 + 10; if (wd) { cw = W * .84; }
        c.shape({ k: 'rect', rad: 44, w: cw, h: ch, x: cx, y: top + ch / 2, fill: P.pale, sh: softSh(.18, 40, 16), nm: 'بطاقة الرأي' });
    c.shape({ k: 'circle', w: Math.min(cw, ch) * .2, x: cx + cw / 2 - Math.min(cw, ch) * .2, y: top, fill: P.acc2, nm: 'دائرة' });
    c.text({ txt: '”', font: 'lalezar', wt: 400, fs: Math.min(cw, ch) * .32, col: P.pale, w: 200, al: 'c', cx: cx + cw / 2 - Math.min(cw, ch) * .2, top: top - Math.min(cw, ch) * .06, nm: 'علامة اقتباس' });
    for (var i = 0; i < 5; i++) c.icon({ name: 'star', s: cw * .07, x: cx + cw * .26 - i * cw * .08, y: top + ch * .16, ink: '#E0A400', acc: '#FFC83D', nm: 'نجمة' });
    c.text({ txt: 'جاني ال' + t.p + ' في نص ساعة وخلّص الشغل بإتقان. وفّرت وقت وتعب كتير، الله يعطيهم العافية!', font: 'tajawal', wt: 700, fs: 56, col: P.ink, w: cw - 100, al: 'r', cx: cx, top: top + ch * .25, fit: [Math.round(cw * .062), 16, ch * (wd ? .5 : .46)], lh: 1.4, nm: 'نص الرأي' });
    c.shape({ k: 'circle', w: ch * .12, x: cx + cw / 2 - ch * .12, y: top + ch * .88, fill: P.a, nm: 'صورة' });
    c.icon({ name: 'user', s: ch * .08, x: cx + cw / 2 - ch * .12, y: top + ch * .88, ink: P.pale, acc: P.pale, style: 'solid', nm: 'عميل' });
    c.text({ txt: 'عميل من الخرطوم', font: 'baloo', wt: 700, fs: Math.round(ch * .06), col: P.ink, w: cw * .6, al: 'r', cx: cx + cw / 2 - ch * .12 - cw * .3 - ch * .09, top: top + ch * .85, nm: 'اسم العميل' });
    cta(c, R, 'جرّب زول قريب الآن', { fill: P.acc2, col: P.pale }); footer(c, R, true);
  });

  // 9) نصيحة
  add('tip', 'نصيحة اليوم', 'engage', 'cloud', function (c, t) {
    var P = c.P, R = regions(c, { textFirst: true }), W = c.W, a = R.art;
    c.bg(P.a, P.b, 170);
    blobs(c, [{ k: 'blob', w: W * .8, h: W * .7, x: W * .9, y: c.H * .12, fill: P.acc, o: .35, seed: 2 }, { k: 'blob', w: W * .6, h: W * .55, x: W * .05, y: c.H * .9, fill: P.acc2, o: .18, seed: 6 }]);
    brandMark(c, R, true);
    c.shape({ k: 'pill', w: W * .3, h: 62, x: R.txt.x + R.txt.w - W * .15, y: R.txt.y + 30, fill: P.ink, nm: 'وسم' });
    c.text({ txt: 'نصيحة اليوم', font: 'baloo', wt: 800, fs: 34, col: P.acc, w: W * .3, al: 'c', cx: R.txt.x + R.txt.w - W * .15, top: R.txt.y + 8, nm: 'وسم' });
    R.txt.y += 80; var h = head(c, R, 'لا تؤجّل صيانة\n*' + t.n + '*', { col: P.ink, hl: P.acc, max: W * .11 }); sub(c, R, h, 'العطل الصغير اليوم يصير فاتورة كبيرة بكرة. الفحص المبكّر عند أهل الاختصاص يوفّر عليك الكثير.', { col: P.ink });
    var cx = a.x + a.w / 2, cy = a.y + a.h * .58, s = a.h * .5;
    c.shape({ k: 'circle', w: s * 1.25, x: cx, y: cy, fill: P.pale, sh: softSh(.14, 34, 12), nm: 'دائرة' });
    c.icon({ name: 'bulb', s: s * .7, x: cx, y: cy, ink: P.ink, acc: P.acc, lw: 1.5, nm: 'مصباح' });
    c.icon({ name: t.ic, s: s * .34, x: cx - s * .62, y: cy + s * .3, ink: P.ink, acc: P.acc2, r: -8, bind: 'ic', nm: 'أيقونة' });
    cta(c, R, 'اطلب مقدّم خدمة قريب', { fill: P.ink, col: P.pale }); footer(c, R, true);
  });

  // 10) استقطاب مقدّم خدمة
  add('join', 'انضم كمقدّم خدمة', 'provider', 'forest', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, W = c.W;
    c.bg(P.a, P.b, 160); c.pat = { k: 'lines', c: '#ffffff', a: .07, s: 60 };
    var cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h) * .88;
    c.shape({ k: 'circle', w: s * 1.1, x: cx, y: cy, fill: 'rgba(255,255,255,.14)', nm: 'هالة' });
    c.shape({ k: 'rect', rad: s * .14, w: s * .84, h: s * .6, x: cx, y: cy - s * .04, fill: P.pale, sh: softSh(.25, 40, 16), r: -4, nm: 'بطاقة الملف' });
    c.shape({ k: 'circle', w: s * .3, x: cx + s * .26, y: cy - s * .08, fill: P.a, r: -4, nm: 'صورة' });
    c.icon({ name: t.ic, s: s * .2, x: cx + s * .26, y: cy - s * .08, ink: P.pale, acc: P.pale, style: 'solid', r: -4, bind: 'ic', nm: 'أيقونة' });
    c.text({ txt: 'ال' + t.p, font: 'baloo', wt: 800, fs: s * .1, col: P.ink, w: s * .4, al: 'r', cx: cx - s * .12, top: cy - s * .2, nm: 'المهنة' });
    for (var i = 0; i < 5; i++) c.icon({ name: 'star', s: s * .07, x: cx + s * .0 - i * s * .075 + s * .1, y: cy + s * .06, ink: '#E0A400', acc: '#FFC83D', nm: 'نجمة' });
    c.shape({ k: 'pill', w: s * .3, h: s * .09, x: cx + s * .22, y: cy + s * .2, fill: P.acc, nm: 'شارة' });
    c.text({ txt: 'موثّق', font: 'baloo', wt: 800, fs: s * .055, col: P.ink, w: s * .3, al: 'c', cx: cx + s * .22, top: cy + s * .2 - s * .036, nm: 'شارة' });
    c.shape({ k: 'pill', w: s * .5, h: s * .06, x: cx - s * .14, y: cy + s * .22, fill: '#DDE6EF', nm: 'سطر' });
    c.icon({ name: 'check', s: s * .22, x: cx - s * .46, y: cy + s * .42, ink: P.ink, acc: P.acc, r: -8, nm: 'صح' });
    c.icon({ name: 'coin', s: s * .22, x: cx + s * .5, y: cy + s * .42, ink: P.ink, acc: P.acc, r: 8, nm: 'عملة' });
    sparkles(c, a, 6, 5);
    brandMark(c, R);
    var h = head(c, R, 'هل أنت *' + t.p + '*؟\nالزبائن يبحثون عنك', { max: W * .098 }); sub(c, R, h, 'سجّل في زول قريب وخلّي الزبائن القريبين منك يتواصلوا معاك مباشرة');
    cta(c, R, 'سجّل الآن مجانًا', { fill: P.acc, col: P.ink }); footer(c, R);
  });

  // 11) أرقام
  add('stats', 'بالأرقام', 'engage', 'violet', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), W = c.W, a = R.art;
    c.bg(P.a, P.b, 160); c.pat = { k: 'dots', c: '#ffffff', a: .1 };
    brandMark(c, R);
    var h = head(c, R, 'كل خدماتك\nفي *تطبيق واحد*', { max: W * .105 });
    var st = [['+80', 'مهنة وخدمة'], ['0', 'عمولة على الزبون'], ['24/7', 'تواصل مباشر']];
    var vert = c.k === 'tall' || c.k === 'sq', gap = 18, bw = vert ? a.w : (a.w - gap * 2) / 3, bh = vert ? (a.h - gap * 2) / 3 : a.h * .8;
    st.forEach(function (o, i) {
      var x = vert ? a.x + a.w / 2 : a.x + a.w - bw / 2 - i * (bw + gap), y = vert ? a.y + bh / 2 + i * (bh + gap) : a.y + a.h / 2;
      c.shape({ k: 'rect', rad: 30, w: bw, h: bh, x: x, y: y, fill: i === 1 ? P.acc : 'rgba(255,255,255,.14)', stroke: i === 1 ? null : { c: 'rgba(255,255,255,.35)', w: 2 }, sh: i === 1 ? softSh(.3, 30, 12) : null, nm: 'بطاقة' });
      c.text({ txt: o[0], font: 'lalezar', wt: 400, fs: bh * (vert ? .52 : .34), col: i === 1 ? P.ink : P.pale, w: bw * (vert ? .46 : .9), al: 'c', cx: vert ? x + bw * .24 : x, top: vert ? y - bh * .3 : y - bh * .36, fit: [Math.round(bh * (vert ? .6 : .36)), 20, bh * .7], nm: 'الرقم' });
      c.text({ txt: o[1], font: 'baloo', wt: 700, fs: bh * (vert ? .2 : .11), col: i === 1 ? P.ink : P.pale, w: bw * (vert ? .46 : .9), al: 'c', cx: vert ? x - bw * .24 : x, top: vert ? y - bh * .1 : y + bh * .1, fit: [Math.round(bh * (vert ? .22 : .12)), 14, bh * .4], nm: 'الوصف' });
    });
    cta(c, R, 'حمّل تطبيق زول قريب', { skipWide: true }); footer(c, R);
  });

  // 12) عرض / جديد
  add('burst', 'إعلان بارز', 'download', 'sunset', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, W = c.W;
    c.bg(P.a, P.b, 150); c.pat = { k: 'rings', c: '#ffffff', a: .09, cx: .5, cy: .3 };
    var cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h) * .92;
    c.shape({ k: 'burst', w: s, h: s, x: cx, y: cy, fill: P.acc, r: 8, sh: softSh(.3, 40, 14), nm: 'انفجار' });
    c.shape({ k: 'circle', w: s * .72, x: cx, y: cy, fill: P.pale, nm: 'دائرة' });
    c.icon({ name: t.ic, s: s * .5, x: cx, y: cy, ink: P.ink, acc: P.acc2, lw: 1.5, r: -6, bind: 'ic', nm: 'أيقونة' });
    c.shape({ k: 'pill', w: s * .5, h: s * .13, x: cx + s * .02, y: cy + s * .46, fill: P.ink, r: -4, nm: 'شريط' });
    c.text({ txt: 'متاح الآن', font: 'baloo', wt: 800, fs: s * .08, col: P.acc, w: s * .5, al: 'c', cx: cx + s * .02, top: cy + s * .46 - s * .052, r: -4, nm: 'نص الشريط' });
    brandMark(c, R);
    var h = head(c, R, t.h, { col: P.pale, hl: P.acc }); sub(c, R, h, t.s); cta(c, R, 'حمّل تطبيق زول قريب', { fill: P.pale, col: P.acc2 === '#0B3FA0' ? P.ink : P.ink }); footer(c, R);
  });

  /* ====================== قوالب الدفعة الثانية ====================== */
  function cells(a, n, cols, gap) {
    gap = gap == null ? 16 : gap; var rows = Math.ceil(n / cols), cw = (a.w - gap * (cols - 1)) / cols, ch = (a.h - gap * (rows - 1)) / rows, o = [];
    for (var i = 0; i < n; i++) { var r = Math.floor(i / cols), k = i % cols; o.push({ x: a.x + a.w - cw / 2 - k * (cw + gap), y: a.y + ch / 2 + r * (ch + gap), w: cw, h: ch }); }
    return o;
  }
  function other(c, k) { var L = S.TRADES, i = L.indexOf(c.T); return L[((i < 0 ? 0 : i) + k * 11 + 3) % L.length]; }
  function card(c, x, y, w, h, o) { o = o || {}; return c.shape({ k: 'rect', rad: o.rad == null ? Math.min(w, h) * .2 : o.rad, w: w, h: h, x: x, y: y, fill: o.fill || 'rgba(255,255,255,.96)', stroke: o.stroke || null, sh: o.sh === 0 ? null : softSh(.2, 28, 10), nm: o.nm || 'بطاقة' }); }

  // 13) عرض وخصم
  add('offer', 'عرض وخصم', 'download', 'sunset', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h) * .98;
    c.bg(P.a, P.b, 150); c.pat = { k: 'rings', c: '#ffffff', a: .08, cx: .5, cy: .3 };
    c.shape({ k: 'burst', w: s * 1.04, h: s * 1.04, x: cx + 10, y: cy + 14, fill: P.ink, o: .35, nm: 'ظل الشارة' });
    c.shape({ k: 'burst', w: s, h: s, x: cx, y: cy, fill: P.acc, r: 8, sh: softSh(.25, 30, 12), nm: 'شارة' });
    c.text({ txt: 'خصم', font: 'baloo', wt: 800, fs: s * .17, col: P.ink, w: s * .7, al: 'c', cx: cx, cy: cy - s * .21, r: -6, nm: 'خصم' });
    c.text({ txt: '٪', font: 'lalezar', wt: 400, fs: s * .2, col: P.ink, w: s * .3, al: 'c', cx: cx - s * .27, cy: cy + s * .12, r: -6, nm: 'علامة النسبة' });
    c.text({ txt: '٢٠', font: 'lalezar', wt: 400, fs: s * .42, col: P.ink, w: s * .6, al: 'c', cx: cx + s * .06, cy: cy + s * .05, r: -6, sh: { c: 'rgba(255,255,255,.9)', b: 0, x: 4, y: 4 }, nm: 'نسبة الخصم' });
    c.text({ txt: 'على أول طلب', font: 'baloo', wt: 800, fs: s * .1, col: P.ink, w: s * .7, al: 'c', cx: cx, cy: cy + s * .31, r: -6, nm: 'على أول طلب' });
    tile(c, a.x + a.w * .1, a.y + a.h * .1, s * .2, t.ic, { r: -12, fill: { c1: P.pale } });
    brandMark(c, R); var h = head(c, R, 'أول طلب *' + t.n + '*\nبسعر أحسن'); sub(c, R, h, 'عرض لفترة محدودة لمن يحمّل التطبيق'); cta(c, R, 'اطلب الآن', { fill: P.ink, col: P.pale }); footer(c, R);
  });

  // 14) قبل وبعد
  add('before', 'قبل وبعد', 'engage', 'navy', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art, cs = cells(a, 2, 2, 22);
    c.bg(P.a, P.b, 165); c.pat = { k: 'grid', c: '#ffffff', a: .05, s: 80 }; brandMark(c, R);
    var h = head(c, R, t.n + ' تعطّلت؟\nخلّيها *زي الجديدة*', { max: c.W * .1 });
    [['قبل', '#FF5C5C', 'alert-circle', cs[0]], ['بعد', '#2FCB78', 'check-circle', cs[1]]].forEach(function (o, i) {
      var q = o[3], ic = Math.min(q.w, q.h) * .5;
      card(c, q.x, q.y, q.w, q.h, { fill: i ? 'rgba(255,255,255,.97)' : 'rgba(255,255,255,.14)', stroke: i ? null : { c: 'rgba(255,255,255,.5)', w: 3, dash: [14, 10] } });
      c.shape({ k: 'pill', w: q.w * .42, h: q.h * .17, x: q.x, y: q.y - q.h / 2 + q.h * .12, fill: o[1], nm: 'وسم' });
      c.text({ txt: o[0], font: 'baloo', wt: 800, fs: q.h * .11, col: '#fff', w: q.w * .42, al: 'c', cx: q.x, cy: q.y - q.h / 2 + q.h * .12, nm: 'وسم' });
      c.icon({ name: t.ic, s: ic, x: q.x, y: q.y + q.h * .08, ink: i ? P.ink : 'rgba(255,255,255,.55)', acc: i ? P.acc : 'rgba(255,255,255,.25)', style: i ? 'duo' : 'solid', o: i ? 1 : .8, nm: 'أيقونة' });
      c.icon({ name: o[2], s: ic * .46, x: q.x + ic * .42, y: q.y + q.h * .08 - ic * .4, ink: o[1], acc: '#fff', style: 'solid', nm: 'علامة' });
    });
    c.shape({ k: 'circle', w: Math.min(cs[0].w, cs[0].h) * .24, x: a.x + a.w / 2, y: a.y + a.h / 2, fill: P.acc, sh: softSh(.3, 20, 8), nm: 'سهم' });
    c.icon({ name: 'arrow-left-bold', s: Math.min(cs[0].w, cs[0].h) * .14, x: a.x + a.w / 2, y: a.y + a.h / 2, ink: P.ink, style: 'solid', nm: 'سهم' });
    cta(c, R, 'اطلب أقرب ' + t.p, { fill: P.acc, skipWide: true }); footer(c, R);
  });

  // 15) لماذا زول قريب؟ (قائمة تحقق)
  add('why', 'لماذا زول قريب؟', 'download', 'mint', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art, vert = c.k === 'tall' || c.k === 'sq', cs = cells(a, 4, vert ? 1 : c.k === 'ban' ? 4 : 2, 14);
    c.bg(P.a, P.b, 160); c.pat = { k: 'dots', c: '#ffffff', a: .1 }; brandMark(c, R);
    var h = head(c, R, 'ليه *زول قريب* ؟', { max: c.W * .115 });
    var L = [['أقرب ' + t.p + ' ليك', 'map-marker-check'], ['تواصل مباشر بدون وسيط', 'phone-in-talk'], ['تقييمات حقيقية من الناس', 'star-circle'], ['التطبيق مجاني', 'gift-open']];
    cs.forEach(function (q, i) {
      card(c, q.x, q.y, q.w, q.h, { rad: q.h * .3 }); var d = Math.min(q.h * .66, 96), ix = q.x + q.w / 2 - d * .75;
      c.shape({ k: 'circle', w: d, x: ix, y: q.y, fill: P.ink, nm: 'دائرة' }); c.icon({ name: L[i][1], s: d * .58, x: ix, y: q.y, ink: P.pale, acc: P.acc, style: 'solid', nm: 'أيقونة' });
      var tw = q.w - d - 60; c.text({ txt: L[i][0], font: 'baloo', wt: 800, fs: 40, col: P.ink, w: tw, al: 'r', cx: ix - d / 2 - 18 - tw / 2, cy: q.y, fit: [c.k === 'ban' ? 26 : Math.round(q.h * .44), 16, q.h * .8], nm: 'ميزة' });
    });
    cta(c, R, 'حمّل التطبيق مجاناً', { fill: P.ink, col: P.pale, skipWide: true }); footer(c, R);
  });

  // 16) مقارنة
  add('compare', 'الطريقة القديمة وزول قريب', 'engage', 'violet', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art, cs = cells(a, 2, 2, 20);
    c.bg(P.a, P.b, 170); c.pat = { k: 'dots', c: '#ffffff', a: .08 }; brandMark(c, R);
    var h = head(c, R, 'بدل ما تدوّر على ' + t.p + '…\n*زول قريب* يلقاه ليك', { max: c.W * .09 });
    var cols = [['زمان', ['تسأل وتتصل بناس كتار', 'تنتظر وتضيع وقت', 'ما في تقييمات'], 'close-circle', '#FF6B6B', 'rgba(255,255,255,.12)', '#fff'], ['زول قريب', ['تلقى الأقرب في ثواني', 'تكلّمه مباشرة', 'تقييمات حقيقية'], 'check-circle', '#2FCB78', 'rgba(255,255,255,.97)', P.ink]];
    cols.forEach(function (o, i) {
      var q = cs[i]; card(c, q.x, q.y, q.w, q.h, { fill: o[4], sh: i ? undefined : 0, stroke: i ? { c: P.acc, w: 5 } : { c: 'rgba(255,255,255,.35)', w: 2 }, rad: 34 });
      c.text({ txt: o[0], font: 'baloo', wt: 800, fs: q.h * .11, col: i ? P.b : P.acc, w: q.w - 40, al: 'c', cx: q.x, cy: q.y - q.h * .38, nm: 'عنوان العمود' });
      for (var k = 0; k < 3; k++) { var yy = q.y - q.h * .14 + k * q.h * .25;
        c.icon({ name: o[2], s: q.h * .12, x: q.x + q.w / 2 - q.h * .12, y: yy, ink: o[3], style: 'solid', nm: 'علامة' });
        c.text({ txt: o[1][k], font: 'tajawal', wt: 800, fs: 30, col: o[5], w: q.w - q.h * .3, al: 'r', cx: q.x - q.h * .08, cy: yy, fit: [Math.round(q.h * .085), 14, q.h * .2], nm: 'نقطة' }); }
    });
    cta(c, R, 'جرّب زول قريب', { fill: P.acc, skipWide: true }); footer(c, R);
  });

  // 17) رمضان
  add('ramadan', 'رمضان كريم', 'download', 'night', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h);
    c.bg('#1B2F6B', '#070B1F', 170); c.pat = { k: 'dots', c: '#FFD76A', a: .07 }; sparkles(c, { x: 0, y: 0, w: c.W, h: c.H * .55 }, 16, 5, '#FFD76A'); brandMark(c, R);
    c.shape({ k: 'circle', w: s * 1.2, x: cx, y: cy, fill: 'rgba(255,215,106,.09)', nm: 'هالة' });
    c.icon({ name: 'moon-waning-crescent', s: s * .95, x: cx + s * .06, y: cy, ink: '#FFD76A', style: 'solid', sh: { c: 'rgba(255,200,60,.55)', b: 60, x: 0, y: 0 }, nm: 'هلال' });
    c.icon({ name: 'mosque', s: s * .38, x: cx - s * .3, y: cy + s * .34, ink: '#FFFFFF', style: 'solid', o: .95, nm: 'مسجد' });
    c.icon({ name: 'star-four-points', s: s * .2, x: cx + s * .28, y: cy - s * .26, ink: '#FFFFFF', style: 'solid', nm: 'نجمة' });
    var h = head(c, R, 'رمضان *كريم*', { font: 'ruqaa', wt: 700, max: c.W * .15, hl: '#FFD76A', col: '#FFFFFF' }); sub(c, R, h, 'كل عام وأنتم بخير، وزول قريب جاهز لخدمتك في أي وقت'); cta(c, R, 'حمّل تطبيق زول قريب', { fill: '#FFD76A', col: '#1B2F6B' }); footer(c, R);
  });

  // 18) عيد
  add('eid', 'عيد مبارك', 'download', 'violet', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h);
    c.bg('#9A4DE0', '#37116F', 160); c.pat = { k: 'rings', c: '#ffffff', a: .08, cx: .5, cy: .3 }; sparkles(c, { x: 0, y: 0, w: c.W, h: c.H * .6 }, 18, 9, '#FFE08A'); brandMark(c, R);
    c.shape({ k: 'circle', w: s * 1.05, x: cx, y: cy, fill: 'rgba(255,255,255,.12)', nm: 'هالة' });
    c.icon({ name: 'party-popper', s: s * .55, x: cx, y: cy, ink: '#FFFFFF', acc: '#FFC83D', style: 'duo', sh: softSh(.3, 30, 14), nm: 'احتفال' });
    c.icon({ name: 'balloon', s: s * .3, x: cx - s * .42, y: cy - s * .12, ink: '#FF5CA8', style: 'solid', r: -14, nm: 'بالون' });
    c.icon({ name: 'balloon', s: s * .26, x: cx + s * .44, y: cy - s * .18, ink: '#FFC83D', style: 'solid', r: 12, nm: 'بالون' });
    c.icon({ name: 'gift', s: s * .26, x: cx + s * .38, y: cy + s * .34, ink: '#FFFFFF', style: 'solid', r: 8, nm: 'هدية' });
    var h = head(c, R, 'عيد *مبارك*', { font: 'ruqaa', wt: 700, max: c.W * .15, hl: '#FFE08A' }); sub(c, R, h, 'كل عام وأنتم بخير. زول قريب يهنّئكم ويخدمكم طوال العيد'); cta(c, R, 'حمّل تطبيق زول قريب', { fill: '#FFE08A', col: '#37116F' }); footer(c, R);
  });

  // 19) صح أم خطأ
  add('myth', 'صح أم خطأ؟', 'engage', 'rose', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art, cs = cells(a, 2, 2, 22);
    c.bg(P.a, P.b, 160); c.pat = { k: 'rings', c: '#ffffff', a: .07, cx: .5, cy: .2 }; brandMark(c, R);
    var h = head(c, R, 'تقدر تلقى ' + t.p + '\n*في دقايق* من موبايلك؟', { max: c.W * .095 });
    [['صح', 'check-circle', '#19A65B'], ['خطأ', 'close-circle', '#E5322D']].forEach(function (o, i) {
      var q = cs[i], d = Math.min(q.h * .5, q.w * .4);
      card(c, q.x, q.y, q.w, q.h, { rad: 40 }); c.shape({ k: 'circle', w: d * 1.35, x: q.x, y: q.y - q.h * .08, fill: o[2], o: .14, nm: 'هالة' });
      c.icon({ name: o[1], s: d, x: q.x, y: q.y - q.h * .08, ink: o[2], style: 'solid', nm: 'أيقونة' });
      c.text({ txt: o[0], font: 'baloo', wt: 800, fs: q.h * .15, col: o[2], w: q.w, al: 'c', cx: q.x, cy: q.y + q.h * .3, nm: 'الخيار' });
    });
    if (c.k === 'tall' || c.k === 'sq') c.text({ txt: 'اكتب إجابتك في التعليقات', font: 'tajawal', wt: 800, fs: c.W * .034, col: P.pale, w: c.W * .8, al: 'c', cx: c.W / 2, top: R.cta.y + R.cta.h * .2, nm: 'دعوة' });
    footer(c, R);
  });

  // 20) للمقدّمين: اكسب
  add('earn', 'اكسب من مهارتك', 'provider', 'forest', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h);
    c.bg(P.a, P.b, 160); c.pat = { k: 'dots', c: '#ffffff', a: .1 }; brandMark(c, R);
    c.shape({ k: 'circle', w: s * 1.1, x: cx, y: cy, fill: 'rgba(255,255,255,.12)', nm: 'هالة' });
    tile(c, cx, cy, s * .72, 'cash-multiple', { r: -5, fill: { c1: P.acc }, ink: P.ink, acc: P.pale });
    tile(c, cx - s * .55, cy - s * .22, s * .3, t.ic, { r: -10 }); tile(c, cx + s * .52, cy + s * .26, s * .28, 'account-star', { r: 10 });
    var h = head(c, R, 'حوّل مهارتك في *' + t.n + '*\nإلى دخل', { max: c.W * .09 }); sub(c, R, h, 'سجّل مجاناً، استقبل الطلبات القريبة، واكسب بدون عمولة'); cta(c, R, 'سجّل كمقدّم خدمة', { fill: P.acc, col: P.ink }); footer(c, R);
  });

  // 21) مقدّم الخدمة المميز
  add('spotlight', 'مقدّم مميّز', 'provider', 'cloud', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art; c.bg(P.a, P.b, 170); c.pat = { k: 'dots', c: P.acc, a: .1 }; brandMark(c, R, true);
    var h = head(c, R, 'مقدّم الأسبوع\n*في ' + t.n + '*', { col: P.ink, max: c.W * .095 });
    var w = Math.min(a.w, a.h * 1.5, 900), q = { x: a.x + a.w / 2, y: a.y + a.h / 2, w: w, h: a.h * .98 };
    card(c, q.x, q.y, q.w, q.h, { rad: 44, fill: '#FFFFFF' }); var d = Math.min(q.h * .5, q.w * .3), ax = q.x + q.w / 2 - d * .62 - 26;
    c.shape({ k: 'circle', w: d * 1.1, x: ax, y: q.y, fill: P.acc, nm: 'إطار الصورة' }); c.shape({ k: 'circle', w: d, x: ax, y: q.y, fill: P.soft, nm: 'خلفية الصورة' });
    c.icon({ name: 'account', s: d * .82, x: ax, y: q.y + d * .04, ink: P.acc, style: 'solid', nm: 'صورة المقدّم (استبدلها)' });
    var rt = ax - d * .55 - 24, lf = q.x - q.w / 2 + 28, tw = rt - lf, tx = (rt + lf) / 2, sz = Math.min(q.h * .1, tw / 6.5);
    c.text({ txt: 'اسم المقدّم', font: 'baloo', wt: 800, fs: q.h * .13, col: P.ink, w: tw, al: 'r', cx: tx, cy: q.y - q.h * .26, fit: [Math.round(q.h * .14), 16, q.h * .22], nm: 'اسم المقدّم' });
    c.text({ txt: t.p + ' موثّق', font: 'tajawal', wt: 800, fs: q.h * .08, col: P.acc, w: tw, al: 'r', cx: tx, cy: q.y - q.h * .05, fit: [Math.round(q.h * .085), 14, q.h * .14], nm: 'التخصص' });
    for (var i = 0; i < 5; i++) c.icon({ name: 'star', s: sz, x: rt - sz / 2 - i * sz * 1.08, y: q.y + q.h * .17, ink: '#FFB400', style: 'solid', nm: 'نجمة' });
    var pw = Math.min(tw, q.h * .62); c.shape({ k: 'pill', w: pw, h: q.h * .15, x: rt - pw / 2, y: q.y + q.h * .35, fill: P.soft, nm: 'وسم' });
    c.icon({ name: 'check-decagram', s: q.h * .1, x: rt - q.h * .09, y: q.y + q.h * .35, ink: '#19A65B', style: 'solid', nm: 'توثيق' });
    c.text({ txt: 'عمل متقن', font: 'tajawal', wt: 800, fs: q.h * .07, col: P.ink, w: pw - q.h * .22, al: 'r', cx: rt - q.h * .17 - (pw - q.h * .22) / 2, cy: q.y + q.h * .35, nm: 'وسم' });
    cta(c, R, 'تواصل عبر زول قريب', { fill: P.ink, col: P.pale, skipWide: true }); footer(c, R, true);
  });

  // 22) الأقرب إليك
  add('map', 'الأقرب إليك', 'download', 'mint', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h);
    c.bg(P.a, P.b, 170); c.pat = { k: 'grid', c: '#ffffff', a: .1, s: 70 }; brandMark(c, R);
    [1.5, 1.08, .66].forEach(function (k, i) { c.shape({ k: 'circle', w: s * k, x: cx, y: cy, fill: 'rgba(255,255,255,' + (.06 + i * .05) + ')', stroke: { c: 'rgba(255,255,255,.35)', w: 3, dash: [12, 10] }, nm: 'دائرة المسافة' }); });
    [[-.5, -.28], [.46, -.34], [-.4, .4], [.5, .32]].forEach(function (p, i) { c.icon({ name: 'map-marker', s: s * .17, x: cx + p[0] * s, y: cy + p[1] * s, ink: i % 2 ? P.acc : P.pale, style: 'solid', o: .85, nm: 'موقع' }); });
    c.shape({ k: 'circle', w: s * .5, x: cx, y: cy + s * .04, fill: P.acc, sh: softSh(.3, 30, 12), nm: 'دبوس' }); c.icon({ name: 'map-marker', s: s * .42, x: cx, y: cy - s * .06, ink: P.ink, acc: P.pale, style: 'solid', sh: softSh(.3, 20, 8), nm: 'دبوس' });
    c.icon({ name: t.ic, s: s * .17, x: cx, y: cy - s * .1, ink: P.pale, style: 'solid', nm: 'أيقونة' });
    c.shape({ k: 'pill', w: s * .5, h: s * .13, x: cx + s * .06, y: cy + s * .36, fill: P.pale, sh: softSh(.25, 20, 8), nm: 'وسم المسافة' }); c.text({ txt: 'على بعد ٥٠٠ متر', font: 'baloo', wt: 800, fs: s * .065, col: P.ink, w: s * .5, al: 'c', cx: cx + s * .06, cy: cy + s * .36, nm: 'وسم المسافة' });
    var h = head(c, R, 'أقرب ' + t.p + '\n*على بعد خطوات* منك'); sub(c, R, h, 'زول قريب يعرض لك الأقرب إلى موقعك مباشرة'); cta(c, R, 'اعرف الأقرب الآن', { fill: P.ink, col: P.pale }); footer(c, R);
  });

  // 23) كل الخدمات (شبكة)
  add('grid6', 'شبكة الخدمات', 'download', 'sky', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art, cs = cells(a, 6, c.k === 'ban' ? 6 : 3, 14);
    c.bg(P.a, P.b, 160); c.pat = { k: 'dots', c: '#ffffff', a: .1 }; brandMark(c, R);
    var h = head(c, R, 'كل خدماتك في *تطبيق واحد*', { max: c.W * .1 });
    cs.forEach(function (q, i) {
      var tr = i === 0 ? t : other(c, i); card(c, q.x, q.y, q.w, q.h, { rad: 28, fill: i === 0 ? P.acc : 'rgba(255,255,255,.96)' });
      var d = Math.min(q.w * .5, q.h * (c.k === 'ban' ? .55 : .48)); c.icon({ name: tr.ic, s: d, x: q.x, y: q.y - q.h * (c.k === 'ban' ? .13 : .13), ink: P.ink, acc: i === 0 ? P.pale : P.acc, nm: 'أيقونة' });
      c.text({ txt: tr.n, font: 'baloo', wt: 800, fs: 30, col: P.ink, w: q.w - 14, al: 'c', cx: q.x, cy: q.y + q.h * .32, fit: [Math.round(q.h * .14), 12, q.h * .26], nm: 'اسم الخدمة' });
    });
    cta(c, R, '+٨٠ خدمة، حمّل التطبيق', { fill: P.ink, col: P.pale, skipWide: true }); footer(c, R);
  });

  // 24) محادثة
  add('chat', 'محادثة', 'engage', 'cloud', function (c, t) {
    var P = c.P, R = fullRow(c, regions(c, { textFirst: true })), a = R.art; c.bg(P.a, P.b, 175); c.pat = { k: 'dots', c: P.acc, a: .12 }; brandMark(c, R, true);
    var h = head(c, R, 'تعرف ' + t.p + ' كويس؟\n*اسأل زول قريب*', { col: P.ink, max: c.W * .095 });
    var bw = a.w * (c.k === 'ban' ? .46 : .78), bh = a.h * .42, ru = a.x + a.w, yy = [a.y + a.h * .24, a.y + a.h * .76];
    c.shape({ k: 'rect', rad: bh * .3, w: bw, h: bh, x: ru - bw / 2, y: yy[0], fill: '#FFFFFF', sh: softSh(.14, 22, 8), nm: 'فقاعة الزبون' });
    c.text({ txt: 'محتاج ' + t.p + ' كويس وقريب مني', font: 'baloo', wt: 800, fs: 44, col: P.ink, w: bw - 50, al: 'r', cx: ru - bw / 2, cy: yy[0], fit: [Math.round(bh * .3), 16, bh * .72], nm: 'سؤال الزبون' });
    c.shape({ k: 'rect', rad: bh * .3, w: bw, h: bh, x: a.x + bw / 2, y: yy[1], fill: P.acc, sh: softSh(.2, 22, 8), nm: 'فقاعة الرد' });
    c.text({ txt: 'لقيت ليك ٣ في منطقتك، كلّمهم الآن', font: 'baloo', wt: 800, fs: 44, col: '#fff', w: bw - 50, al: 'r', cx: a.x + bw / 2, cy: yy[1], fit: [Math.round(bh * .3), 16, bh * .72], nm: 'رد التطبيق' });
    c.shape({ k: 'circle', w: bh * .5, x: a.x + bw + bh * .3, y: yy[1], fill: P.ink, nm: 'أفاتار' }); c.icon({ name: t.ic, s: bh * .3, x: a.x + bw + bh * .3, y: yy[1], ink: '#fff', style: 'solid', nm: 'أيقونة' });
    cta(c, R, 'جرّبها الآن', { fill: P.ink, col: P.pale, skipWide: true }); footer(c, R, true);
  });

  // 25) عطل طارئ
  add('urgent', 'عطل طارئ', 'download', 'sunset', function (c, t) {
    var P = c.P, R = regions(c), a = R.art, cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = Math.min(a.w, a.h);
    c.bg('#E5322D', '#7A0F18', 165); c.pat = { k: 'lines', c: '#ffffff', a: .06 }; brandMark(c, R);
    [1.5, 1.1, .8].forEach(function (k, i) { c.shape({ k: 'circle', w: s * k, x: cx, y: cy, fill: 'rgba(255,255,255,' + (.05 + i * .04) + ')', nm: 'نبض' }); });
    c.icon({ name: 'alert', s: s * .46, x: cx, y: cy - s * .08, ink: '#FFC83D', style: 'solid', sh: softSh(.35, 30, 10), nm: 'تحذير' });
    c.text({ txt: '٢٤/٧', font: 'lalezar', wt: 400, fs: s * .3, col: '#FFFFFF', w: s * 1.1, al: 'c', cx: cx, cy: cy + s * .32, sh: softSh(.35, 14, 6), nm: 'الأرقام' });
    var h = head(c, R, t.n + ' طارئة؟\n*زول قريب* يلحقك', { hl: '#FFC83D' }); sub(c, R, h, 'أقرب ' + t.p + ' متاح الآن، كلّمه مباشرة'); cta(c, R, 'اطلب الآن', { fill: '#FFC83D', col: '#4A1308' }); footer(c, R);
  });

  S.TEMPLATES2 = T;
  S.tplById = function (id) { return T.filter(function (x) { return x.id === id; })[0]; };
  S.CATS = { download: 'حمّل التطبيق', engage: 'تفاعل', provider: 'مقدّمو الخدمة' };

  /* بناء مستند من قالب */
  // ربط الطبقات: شكل + نصوص/أيقونات داخله = مجموعة واحدة، وكذلك الشعار + اسم الخدمة
  function groupLayers(ls, W, H) {
    var n = 0, nmG = { 'خلفية جوجل بلاي': 'جوجل بلاي', 'زر الدعوة': 'زر التحميل', 'بلاطة': 'بطاقة', 'وسم': 'وسم', 'الشعار': 'الشعار' };
    function gid(L, name) { n++; return 'g' + n + (L.id || ''); }
    for (var i = 0; i < ls.length; i++) {
      var A = ls[i]; if (A.grp) continue;
      if (A.nm === 'الشعار' && ls[i + 1] && ls[i + 1].nm === 'اسم الخدمة') { A.grp = ls[i + 1].grp = 'g' + (++n); A.gname = ls[i + 1].gname = 'الشعار'; continue; }
      if (A.t !== 'shape' || A.nm === 'زخرفة' || A.nm === 'نجمة' || A.w * A.h > W * H * .5) continue;
      var mem = [];
      for (var j = i + 1; j < ls.length; j++) {
        var B = ls[j]; if (B.t === 'shape' || B.t === 'img' || B.grp) break;
        if (Math.abs(B.x - A.x) > A.w / 2 || Math.abs(B.y - A.y) > A.h / 2 + 4) break;
        mem.push(B);
      }
      if (mem.length) { var id = 'g' + (++n); A.grp = id; A.gname = nmG[A.nm] || 'مجموعة'; mem.forEach(function (m) { m.grp = id; m.gname = A.gname; }); }
    }
  }
  S.buildDoc = function (tplId, sz, pal, trade, opt) {
    var tp = S.tplById(tplId) || T[0], c = Ctx(sz, pal || tp.pal, trade, opt);
    tp.mk(c, trade);
    groupLayers(c.layers, c.W, c.H);
    return { v: 2, tpl: tplId, sz: sz, pal: pal || tp.pal, tr: trade.n, w: c.W, h: c.H, bg: c.bgd, pat: c.pat, layers: c.layers };
  };
})();
