/* ستوديو ساهلة: محرك الطبقات. المستند = خلفية + طبقات (نص، شكل، صورة، أيقونة) تُرسم بالترتيب.
   الإحداثيات بالبكسل الأصلي للمقاس. x,y = مركز الطبقة، r = الدوران بالدرجات. */
(function () {
  'use strict';
  var S = window.SQS = window.SQS || {};
  var MC = document.createElement('canvas').getContext('2d');
  var IMGS = {}; S.IMGS = IMGS;               // مفتاح → عنصر صورة محمّلة
  var uid = 0; S.uid = function () { return 'L' + (++uid) + Math.floor(Math.random() * 1e4).toString(36); };

  function fontOf(id) { var f = (S.FONTS || []).filter(function (x) { return x.id === id; })[0] || (S.FONTS || [])[0]; return f ? '"' + f.f + '"' : 'sans-serif'; }
  function hexA(h, a) { if (!h) return 'rgba(0,0,0,0)'; if (h.charAt(0) !== '#') return h; var n = parseInt(h.length === 4 ? h.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3').slice(1) : h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  S.hexA = hexA;
  function fillOf(c, f, w, h) {
    if (!f) return null;
    if (typeof f === 'string') return f;
    if (!f.c2) return f.c1;
    var a = (f.ang == null ? 135 : f.ang) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(w * dx) + Math.abs(h * dy), g;
    if (f.rad) { g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(w, h) * .62); }
    else g = c.createLinearGradient(-dx * L / 2, -dy * L / 2, dx * L / 2, dy * L / 2);
    g.addColorStop(0, f.c1); g.addColorStop(1, f.c2); return g;
  }

  /* ---------- النص ---------- */
  function tokens(txt, hl) {
    var out = [], on = false;
    String(txt || '').split('\n').forEach(function (ln) {
      var ws = [];
      ln.split(/\s+/).filter(Boolean).forEach(function (w) {
        var any = on, cl = '';
        for (var i = 0; i < w.length; i++) if (w[i] === '*') { on = !on; if (on) any = true; }
        cl = w.replace(/\*/g, '');
        if (cl) ws.push({ t: cl, hl: any });
      });
      out.push(ws);
    });
    return out;
  }
  function setFont(c, L) { c.font = (L.wt || 700) + ' ' + L.fs + 'px ' + fontOf(L.font); c.direction = 'rtl'; c.textBaseline = 'alphabetic'; }
  /* تقسيم النص إلى أسطر بحسب عرض الصندوق، ويُحدّث L.h */
  function layoutText(L) {
    var c = MC; setFont(c, L);
    var sp = c.measureText(' ').width * (L.sp == null ? 1 : L.sp), maxW = L.w, lines = [];
    tokens(L.txt, L.hl).forEach(function (par) {
      if (!par.length) { lines.push({ ws: [], w: 0 }); return; }
      var cur = { ws: [], w: 0 };
      par.forEach(function (wd) {
        wd.w = c.measureText(wd.t).width;
        var nw = cur.ws.length ? cur.w + sp + wd.w : wd.w;
        if (cur.ws.length && nw > maxW) { lines.push(cur); cur = { ws: [wd], w: wd.w }; } else { cur.ws.push(wd); cur.w = nw; }
      });
      lines.push(cur);
    });
    var lh = L.fs * (L.lh || 1.3);
    L._lines = lines; L._sp = sp; L._lh = lh;
    L.h = Math.max(lh, lines.length * lh) + (L.pill ? (L.pill.pad || 0) * 2 : 0);
    var mw = 0; lines.forEach(function (l) { mw = Math.max(mw, l.w); }); L._mw = mw;
    return L;
  }
  S.layoutText = layoutText;
  function drawText(c, L) {
    layoutText(L); setFont(c, L);
    var lines = L._lines, lh = L._lh, sp = L._sp, pad = L.pill ? (L.pill.pad || 0) : 0, bw = L.w, top = -L.h / 2 + pad, al = L.al || 'r';
    if (L.pill) {
      var pw = Math.min(bw + pad * 2, L._mw + pad * 2.6), px = al === 'c' ? -pw / 2 : al === 'r' ? bw / 2 - pw + pad : -bw / 2 - pad;
      c.fillStyle = L.pill.c; rr(c, px, -L.h / 2, pw, L.h, L.pill.rad == null ? L.h / 2 : L.pill.rad); c.fill();
    }
    lines.forEach(function (ln, i) {
      var y = top + i * lh + lh * .72, x0;
      if (al === 'c') x0 = ln.w / 2; else if (al === 'r') x0 = bw / 2; else x0 = -bw / 2 + ln.w;
      var x = x0;
      ln.ws.forEach(function (wd, k) {
        c.textAlign = 'right';
        var col = wd.hl && L.hl ? L.hl : L.col;
        if (L.sk && L.sk.w) { c.lineWidth = L.sk.w; c.strokeStyle = L.sk.c; c.lineJoin = 'round'; c.strokeText(wd.t, x, y); }
        c.fillStyle = col; c.fillText(wd.t, x, y);
        x -= wd.w + sp;
      });
    });
  }

  /* ---------- الأشكال ---------- */
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function starPath(c, R, n, ir) { c.beginPath(); for (var i = 0; i < n * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * ir : R; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
  function blobPath(c, w, h, seed) {
    var n = 8, pts = [], s = seed || 1; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, k = .78 + rnd() * .22; pts.push([Math.cos(a) * w / 2 * k, Math.sin(a) * h / 2 * k]); }
    c.beginPath(); var m = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, st = m(pts[n - 1], pts[0]); c.moveTo(st[0], st[1]);
    for (i = 0; i < n; i++) { var p = pts[i], q = m(p, pts[(i + 1) % n]); c.quadraticCurveTo(p[0], p[1], q[0], q[1]); } c.closePath();
  }
  function heartPath(c, w, h) { c.beginPath(); c.moveTo(0, h * .42); c.bezierCurveTo(-w * .55, h * .05, -w * .42, -h * .5, 0, -h * .2); c.bezierCurveTo(w * .42, -h * .5, w * .55, h * .05, 0, h * .42); c.closePath(); }
  function shapePath(c, L) {
    var w = L.w, h = L.h, k = L.k;
    if (k === 'circle') { c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); }
    else if (k === 'tri') { c.beginPath(); c.moveTo(0, -h / 2); c.lineTo(w / 2, h / 2); c.lineTo(-w / 2, h / 2); c.closePath(); }
    else if (k === 'star') starPath(c, Math.min(w, h) / 2, 5, .46);
    else if (k === 'burst') starPath(c, Math.min(w, h) / 2, 14, .82);
    else if (k === 'blob') blobPath(c, w, h, L.seed);
    else if (k === 'heart') heartPath(c, w, h);
    else if (k === 'diamond') { c.beginPath(); c.moveTo(0, -h / 2); c.lineTo(w / 2, 0); c.lineTo(0, h / 2); c.lineTo(-w / 2, 0); c.closePath(); }
    else if (k === 'arrow') { var t = h * .22; c.beginPath(); c.moveTo(-w / 2, -t); c.lineTo(w * .1, -t); c.lineTo(w * .1, -h / 2); c.lineTo(w / 2, 0); c.lineTo(w * .1, h / 2); c.lineTo(w * .1, t); c.lineTo(-w / 2, t); c.closePath(); }
    else if (k === 'line') { c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); }
    else rr(c, -w / 2, -h / 2, w, h, k === 'pill' ? Math.min(w, h) / 2 : (L.rad || 0));
  }
  function drawShape(c, L) {
    shapePath(c, L);
    var f = fillOf(c, L.fill, L.w, L.h);
    if (f && L.k !== 'line') { c.fillStyle = f; c.fill(); }
    if (L.stroke && L.stroke.w) { c.lineWidth = L.stroke.w; c.strokeStyle = L.stroke.c; c.lineJoin = 'round'; c.lineCap = 'round'; if (L.stroke.dash) c.setLineDash([L.stroke.w * 2, L.stroke.w * 1.6]); c.stroke(); c.setLineDash([]); }
  }

  /* ---------- الصور ---------- */
  function filterStr(f) {
    if (!f) return 'none'; var a = [];
    if (f.br != null && f.br !== 100) a.push('brightness(' + f.br + '%)');
    if (f.co != null && f.co !== 100) a.push('contrast(' + f.co + '%)');
    if (f.sa != null && f.sa !== 100) a.push('saturate(' + f.sa + '%)');
    if (f.bl) a.push('blur(' + f.bl + 'px)');
    if (f.gr) a.push('grayscale(100%)');
    if (f.sp) a.push('sepia(' + f.sp + '%)');
    return a.length ? a.join(' ') : 'none';
  }
  function coverRect(im, w, h, z, ox, oy) {
    var s = Math.max(w / im.width, h / im.height) * (z || 1), dw = im.width * s, dh = im.height * s;
    return { x: -dw / 2 + (ox || 0) * w * .5, y: -dh / 2 + (oy || 0) * h * .5, w: dw, h: dh };
  }
  function drawImg(c, L) {
    var im = IMGS[L.src]; var w = L.w, h = L.h;
    c.save();
    if (L.mask === 'circle') { c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); c.clip(); }
    else if (L.mask === 'blob') { blobPath(c, w, h, L.seed || 3); c.clip(); }
    else { rr(c, -w / 2, -h / 2, w, h, L.mask === 'round' ? (L.rad == null ? Math.min(w, h) * .1 : L.rad) : 0); c.clip(); }
    if (im) {
      var r = coverRect(im, w, h, L.z, L.ox, L.oy);
      c.filter = filterStr(L.f);
      c.drawImage(im, r.x, r.y, r.w, r.h); c.filter = 'none';
      if (L.f && L.f.tint) { c.globalCompositeOperation = 'soft-light'; c.fillStyle = L.f.tint; c.fillRect(-w / 2, -h / 2, w, h); c.globalCompositeOperation = 'source-over'; }
    } else if (L.ph) {
      var gp = c.createLinearGradient(0, -h / 2, 0, h / 2); gp.addColorStop(0, (L.phc && L.phc[0]) || '#35A0FF'); gp.addColorStop(1, (L.phc && L.phc[1]) || '#0B3FA0'); c.fillStyle = gp; c.fillRect(-w / 2, -h / 2, w, h);
      S.drawIcon(c, 'account', -Math.min(w, h) * .3, -Math.min(w, h) * .12, Math.min(w, h) * .6, 'rgba(255,255,255,.2)', '#fff', 'solid'); c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '700 ' + Math.max(16, Math.round(Math.min(w, h) * .05)) + 'px Tajawal, sans-serif'; c.textAlign = 'center'; c.fillText('＋ اضغط لإضافة صورتك', 0, h * .3);
    } else { c.fillStyle = '#dbe5f3'; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = '#8aa0c0'; c.font = '700 ' + Math.round(h * .12) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('＋ صورة', 0, 0); }
    c.restore();
    if (L.stroke && L.stroke.w) { shapePath(c, { k: L.mask === 'circle' ? 'circle' : 'rect', w: w, h: h, rad: L.mask === 'round' ? (L.rad == null ? Math.min(w, h) * .1 : L.rad) : 0 }); c.lineWidth = L.stroke.w; c.strokeStyle = L.stroke.c; c.stroke(); }
  }

  /* ---------- الخلفية ---------- */
  function drawBg(c, D) {
    var W = D.w, H = D.h, b = D.bg || { c1: '#fff' };
    c.save();
    if (b.c2) {
      var a = (b.ang == null ? 160 : b.ang) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(W * dx) + Math.abs(H * dy), g;
      if (b.mode === 'rad') g = c.createRadialGradient(W * (b.cx == null ? .5 : b.cx), H * (b.cy == null ? .3 : b.cy), 0, W * (b.cx == null ? .5 : b.cx), H * (b.cy == null ? .3 : b.cy), Math.max(W, H) * .85);
      else g = c.createLinearGradient(W / 2 - dx * L / 2, H / 2 - dy * L / 2, W / 2 + dx * L / 2, H / 2 + dy * L / 2);
      g.addColorStop(0, b.c1); g.addColorStop(1, b.c2); c.fillStyle = g;
    } else c.fillStyle = b.c1;
    c.fillRect(0, 0, W, H);
    if (b.img && IMGS[b.img]) {
      var im = IMGS[b.img], s = Math.max(W / im.width, H / im.height) * (b.z || 1);
      c.filter = filterStr(b.f); c.drawImage(im, (W - im.width * s) / 2 + (b.ox || 0) * W * .5, (H - im.height * s) / 2 + (b.oy || 0) * H * .5, im.width * s, im.height * s); c.filter = 'none';
      if (b.dim) { c.fillStyle = hexA(b.dimc || '#000000', b.dim); c.fillRect(0, 0, W, H); }
    }
    var p = D.pat;
    if (p && p.k) {
      c.fillStyle = hexA(p.c || '#ffffff', p.a == null ? .12 : p.a); c.strokeStyle = c.fillStyle; var g2 = p.s || Math.round(W / 22);
      if (p.k === 'dots') { for (var y = g2 / 2; y < H; y += g2) for (var x = g2 / 2 + ((Math.round(y / g2) % 2) ? g2 / 2 : 0); x < W; x += g2) { c.beginPath(); c.arc(x, y, g2 * .09, 0, 7); c.fill(); } }
      else if (p.k === 'grid') { c.lineWidth = 1.5; for (x = 0; x < W; x += g2) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (y = 0; y < H; y += g2) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }
      else if (p.k === 'lines') { c.lineWidth = g2 * .18; for (x = -H; x < W; x += g2 * 1.4) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + H, 0); c.stroke(); } }
      else if (p.k === 'rings') { c.lineWidth = g2 * .12; for (var r = g2 * 2; r < Math.max(W, H) * 1.2; r += g2 * 1.6) { c.beginPath(); c.arc(W * (p.cx == null ? .5 : p.cx), H * (p.cy == null ? .5 : p.cy), r, 0, 7); c.stroke(); } }
    }
    c.restore();
  }

  /* ---------- الرسم الكامل ---------- */
  function drawLayer(c, L) {
    if (L.hide) return;
    c.save();
    c.translate(L.x, L.y); if (L.r) c.rotate(L.r * Math.PI / 180);
    c.globalAlpha = L.o == null ? 1 : L.o;
    if (L.sh && L.sh.b != null) { c.shadowColor = L.sh.c; c.shadowBlur = L.sh.b; c.shadowOffsetX = L.sh.x || 0; c.shadowOffsetY = L.sh.y || 0; }
    if (L.t === 'text') drawText(c, L);
    else if (L.t === 'shape') drawShape(c, L);
    else if (L.t === 'img') drawImg(c, L);
    else if (L.t === 'icon') { c.translate(-L.w / 2, -L.h / 2); S.drawIcon(c, L.name, 0, 0, Math.min(L.w, L.h), L.ink || '#0A2A5E', L.acc || '#FFC83D', L.style || 'duo', L.lw); }
    c.restore();
  }
  S.drawLayer = drawLayer;
  S.renderDoc = function (cv, D, o) {
    o = o || {};
    var k = o.scale || 1, cw = Math.round(D.w * k), chh = Math.round(D.h * k);
    if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; }
    var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, chh); c.scale(k, k);
    drawBg(c, D);
    D.layers.forEach(function (L) { if (L.t === 'text') layoutText(L); drawLayer(c, L); });
    if (o.safe) {  // حدود آمنة (بنر التطبيق)
      c.save(); c.setLineDash([12, 10]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeRect(D.w * .04, D.h * .08, D.w * .92, D.h * .84); c.restore();
    }
  };
  /* رسم سريع أثناء السحب: الطبقات الثابتة تُخزَّن صورة واحدة (تحت/فوق) وتُرسم الطبقات المتحركة فقط */
  function mkCv(w, h) { var x = document.createElement('canvas'); x.width = w; x.height = h; return x; }
  S.renderFast = function (cv, D, o) {
    var k = o.scale, cw = Math.round(D.w * k), chh = Math.round(D.h * k), ch = o.cache, lo = 1e9, hi = -1;
    D.layers.forEach(function (L, i) { if (o.ids[L.id]) { if (i < lo) lo = i; if (i > hi) hi = i; } });
    if (hi < 0) return S.renderDoc(cv, D, { scale: k });
    if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; }
    if (!ch.below || ch.k !== k || ch.lo !== lo || ch.hi !== hi) {
      ch.k = k; ch.lo = lo; ch.hi = hi; ch.below = mkCv(cw, chh); ch.above = mkCv(cw, chh);
      var cb = ch.below.getContext('2d'); cb.scale(k, k); drawBg(cb, D);
      var ca = ch.above.getContext('2d'); ca.scale(k, k);
      D.layers.forEach(function (L, i) { if (i < lo) { if (L.t === 'text') layoutText(L); drawLayer(cb, L); } else if (i > hi) { if (L.t === 'text') layoutText(L); drawLayer(ca, L); } });
    }
    var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, chh); c.drawImage(ch.below, 0, 0);
    c.save(); c.scale(k, k); for (var i = lo; i <= hi; i++) { var L = D.layers[i]; if (L.t === 'text') layoutText(L); drawLayer(c, L); } c.restore();
    c.drawImage(ch.above, 0, 0);
  };
  /* صندوق الطبقة بعد التدوير: مركزه ونصف أبعاده */
  S.hitLayer = function (L, px, py) {
    var a = -(L.r || 0) * Math.PI / 180, dx = px - L.x, dy = py - L.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a), m = 6;
    var w = L.w, h = L.h;
    return Math.abs(lx) <= w / 2 + m && Math.abs(ly) <= h / 2 + m;
  };
  S.loadImage = function (src, key) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { IMGS[key] = im; ok(im); }; im.onerror = no; im.src = src; });
  };
})();
