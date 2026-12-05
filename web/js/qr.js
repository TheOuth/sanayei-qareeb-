/* صنايعي قريب (الويب الخفيف): مولّد رمز QR بلا مكتبات. SQ.qr(text, {ecc:'M'|'L', border:0..8, size:px}) يعيد نص SVG.
   وضع البايت (UTF-8)، اختيار النسخة تلقائيًا (1..40)، تصحيح M ثم L عند الحاجة، واختيار القناع بأقل عقوبة. */
(function () {
  'use strict';
  var SQ = window.SQ;
  var ECW = { L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
  var NB = { L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
  var FMT = { L: 1, M: 0 };

  function rawModules(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function dataCw(v, e) { return Math.floor(rawModules(v) / 8) - ECW[e][v] * NB[e][v]; }
  function utf8(s) { var o = [], b = unescape(encodeURIComponent(s)); for (var i = 0; i < b.length; i++) o.push(b.charCodeAt(i)); return o; }

  /* ---- حقل غالوا GF(256) وريد سولومون ---- */
  var EXP = [], LOG = [];
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function gmul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function rsGen(n) {
    var g = [1];
    for (var i = 0; i < n; i++) { var ng = new Array(g.length + 1).fill(0); for (var j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], EXP[i]); } g = ng; }
    return g;
  }
  function rsRem(data, n) {
    var g = rsGen(n), r = new Array(n).fill(0);
    data.forEach(function (d) {
      var f = d ^ r[0]; r.shift(); r.push(0);
      for (var i = 0; i < n; i++) r[i] ^= gmul(g[i + 1], f);
    });
    return r;
  }

  function encode(text, ecc) {
    var bytes = utf8(text), order = ecc ? [ecc] : ['M', 'L'], ver = 0, e = '';
    for (var k = 0; k < order.length && !ver; k++) {
      for (var v = 1; v <= 40; v++) {
        if (4 + (v < 10 ? 8 : 16) + 8 * bytes.length <= dataCw(v, order[k]) * 8) { ver = v; e = order[k]; break; }
      }
    }
    if (!ver) throw new Error('qr too long');
    var bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    var cap = dataCw(ver, e) * 8;
    put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
    var cw = []; for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var j = 0; j < 8; j++) x = (x << 1) | bits[i + j]; cw.push(x); }
    for (var pad = 0xEC; cw.length < cap / 8; pad ^= 0xEC ^ 0x11) cw.push(pad);
    // تقسيم الكتل وتصحيح الأخطاء ثم التشذير
    var nb = NB[e][ver], ew = ECW[e][ver], raw = Math.floor(rawModules(ver) / 8), shortN = nb - raw % nb, shortLen = Math.floor(raw / nb) - ew;
    var blocks = [], p = 0;
    for (var b = 0; b < nb; b++) { var len = shortLen + (b < shortN ? 0 : 1), d = cw.slice(p, p + len); p += len; blocks.push({ d: d, e: rsRem(d, ew) }); }
    var out = [];
    for (i = 0; i < shortLen + 1; i++) blocks.forEach(function (bl) { if (i < bl.d.length) out.push(bl.d[i]); });
    for (i = 0; i < ew; i++) blocks.forEach(function (bl) { out.push(bl.e[i]); });
    return { ver: ver, ecc: e, cw: out };
  }

  function build(q, fm) {
    var ver = q.ver, n = ver * 4 + 17, m = [], fn = [];
    for (var y = 0; y < n; y++) { m.push(new Array(n).fill(false)); fn.push(new Array(n).fill(false)); }
    function set(x, y, d) { m[y][x] = d; fn[y][x] = true; }
    for (var i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
      }
    }
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    var pos = [];
    if (ver > 1) {
      var na = Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
      pos = [6]; for (i = 0, y = n - 7; i < na - 1; i++, y -= step) pos.splice(1, 0, y);
    }
    pos.forEach(function (cy, a) { pos.forEach(function (cx, b) {
      if ((a === 0 && b === 0) || (a === 0 && b === pos.length - 1) || (a === pos.length - 1 && b === 0)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }); });
    function format(mask) {
      var d = (FMT[q.ecc] << 3) | mask, r = d;
      for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bits = ((d << 10) | r) ^ 0x5412, g = function (i) { return ((bits >>> i) & 1) !== 0; };
      for (i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (i = 0; i < 8; i++) set(n - 1 - i, 8, g(i));
      for (i = 8; i < 15; i++) set(8, n - 15 + i, g(i));
      set(8, n - 8, true);
    }
    format(0);
    if (ver >= 7) {
      var r = ver; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      var vb = (ver << 12) | r;
      for (i = 0; i < 18; i++) { var bt = ((vb >>> i) & 1) !== 0, a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, bt); set(b, a, bt); }
    }
    // وضع الكلمات بالتعرّج
    var bi = 0, total = q.cw.length * 8;
    for (var right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) {
        var x = right - j, up = ((right + 1) & 2) === 0, yy = up ? n - 1 - vert : vert;
        if (!fn[yy][x] && bi < total) { m[yy][x] = ((q.cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
      }
    }
    var MASK = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x, y) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
    function apply(k) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!fn[y][x] && MASK[k](x, y)) m[y][x] = !m[y][x]; }
    function penalty() {
      var s = 0, x, y, k, run, line;
      function runs(get) {
        for (var a = 0; a < n; a++) {
          run = 1; line = [];
          for (var b = 0; b < n; b++) {
            var c = get(a, b);
            if (b > 0 && c === get(a, b - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1;
            line.push(c ? 1 : 0);
          }
          var str = line.join('');
          for (k = 0; k + 11 <= n; k++) { var w = str.substr(k, 11); if (w === '10111010000' || w === '00001011101') s += 40; }
        }
      }
      runs(function (a, b) { return m[a][b]; }); runs(function (a, b) { return m[b][a]; });
      var dark = 0;
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        if (m[y][x]) dark++;
        if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) s += 3;
      }
      return s + (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10;
    }
    var best = 0, bs = 1e9;
    for (var mk = 0; mk < 8; mk++) { if (fm != null && mk !== fm) continue; apply(mk); format(mk); var sc = penalty(); if (sc < bs) { bs = sc; best = mk; } apply(mk); }
    apply(best); format(best);
    return m;
  }

  SQ.qr = function (text, o) {
    o = o || {};
    var q = encode(String(text), o.ecc === 'L' || o.ecc === 'M' ? o.ecc : null), m = build(q, o.mask), n = m.length, bd = o.border == null ? 4 : o.border, t = n + bd * 2, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (!m[y][x]) continue;
      var x0 = x; while (x + 1 < n && m[y][x + 1]) x++;
      d += 'M' + (x0 + bd) + ' ' + (y + bd) + 'h' + (x - x0 + 1) + 'v1h-' + (x - x0 + 1) + 'z';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '"' + (o.size ? ' width="' + o.size + '" height="' + o.size + '"' : '') + ' shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="' + t + '" height="' + t + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  };
})();
