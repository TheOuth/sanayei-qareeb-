/* ستوديو قريب: محرك الرسم (Canvas). كل شيء يُرسم بالبكسل الأصلي ثم يُصدَّر PNG. */
(function () {
  'use strict';
  var SQS = window.SQS = window.SQS || {};

  // ---------------------------------------------------------------- الخطوط
  var FONTS = [
    { id: 'baloo', n: 'Baloo Bhaijaan', f: 'SQ Baloo', faces: [['baloo.ttf', '400 800']] },
    { id: 'mada', n: 'Mada', f: 'SQ Mada', faces: [['mada.ttf', '200 900']] },
    { id: 'lalezar', n: 'Lalezar', f: 'SQ Lalezar', faces: [['lalezar.ttf', '400']] },
    { id: 'cairo', n: 'Cairo', f: 'SQ Cairo', faces: [['cairo.ttf', '200 1000']] },
    { id: 'tajawal', n: 'Tajawal', f: 'SQ Tajawal', faces: [['tajawal-reg.ttf', '400'], ['tajawal-bold.ttf', '700'], ['tajawal-black.ttf', '900']] },
    { id: 'readex', n: 'Readex Pro', f: 'SQ Readex', faces: [['readex.ttf', '160 700']] },
    { id: 'kufi', n: 'Noto Kufi', f: 'SQ Kufi', faces: [['kufi.ttf', '100 900']] },
    { id: 'changa', n: 'Changa', f: 'SQ Changa', faces: [['changa.ttf', '200 800']] },
    { id: 'almarai', n: 'Almarai', f: 'SQ Almarai', faces: [['almarai.ttf', '400'], ['almarai-xb.ttf', '800']] },
    { id: 'vazir', n: 'Vazirmatn', f: 'SQ Vazir', faces: [['vazir.ttf', '100 900']] },
    { id: 'plex', n: 'IBM Plex Arabic', f: 'SQ Plex', faces: [['plex.ttf', '400'], ['plex-b.ttf', '700']] },
    { id: 'elmessiri', n: 'El Messiri', f: 'SQ ElMessiri', faces: [['elmessiri.ttf', '400 700']] },
    { id: 'ruqaa', n: 'Aref Ruqaa (خط رقعة)', f: 'SQ Ruqaa', faces: [['ruqaa.ttf', '700']] }
  ];
  var fontMap = {}; FONTS.forEach(function (f) { fontMap[f.id] = f; });
  var loaded = {};
  function loadFont(id) {
    var f = fontMap[id] || fontMap.baloo;
    if (loaded[f.id]) return loaded[f.id];
    loaded[f.id] = Promise.all(f.faces.map(function (x) {
      var ff = new FontFace(f.f, 'url(fonts/' + x[0] + ')', { weight: x[1] });
      return ff.load().then(function (r) { document.fonts.add(r); });
    })).catch(function () { });
    return loaded[f.id];
  }
  function fam(id) { return '"' + (fontMap[id] || fontMap.baloo).f + '"'; }

  // ---------------------------------------------------------------- الألوان
  var THEMES = {
    blue:   { n: 'أزرق قريب', c1: '#2E92F5', c2: '#0A3B94', acc: '#FFB020', ink: '#0A2A5E' },
    navy:   { n: 'كحلي', c1: '#1B3A8C', c2: '#071544', acc: '#FFC21A', ink: '#0A1A4A' },
    sky:    { n: 'سماوي', c1: '#35B6F5', c2: '#0F6FC2', acc: '#FFE066', ink: '#0A3D6E' },
    teal:   { n: 'تركوازي', c1: '#16B7A6', c2: '#0B5C75', acc: '#FFD23F', ink: '#0A4252' },
    green:  { n: 'أخضر', c1: '#5BB421', c2: '#1E6B22', acc: '#FFC93C', ink: '#154A19' },
    purple: { n: 'بنفسجي', c1: '#8E3BD0', c2: '#3E1478', acc: '#FFB020', ink: '#2E0F5C' },
    orange: { n: 'برتقالي', c1: '#FF8A1F', c2: '#C2410C', acc: '#FFFFFF', ink: '#7A2A06' },
    red:    { n: 'أحمر', c1: '#E5322D', c2: '#8E0F17', acc: '#FFD23F', ink: '#6A0A10' },
    dark:   { n: 'داكن', c1: '#1D2B45', c2: '#0A0F1C', acc: '#35B6F5', ink: '#0A0F1C' }
  };

  // ---------------------------------------------------------------- مقاسات فيسبوك
  var SIZES = {
    p: { w: 1080, h: 1350, n: 'عمودي 4:5', d: '1080×1350' },
    s: { w: 1080, h: 1080, n: 'مربع 1:1', d: '1080×1080' },
    l: { w: 1200, h: 630, n: 'أفقي', d: '1200×630' }
  };

  // ---------------------------------------------------------------- أدوات عامة
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  var noiseTile = null;
  function noise() {
    if (noiseTile) return noiseTile;
    var t = document.createElement('canvas'); t.width = t.height = 220;
    var cx = t.getContext('2d'), id = cx.createImageData(220, 220), s = 12345;
    for (var i = 0; i < id.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0; var v = (s >>> 24);
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 26;
    }
    cx.putImageData(id, 0, 0); noiseTile = t; return t;
  }
  var images = {};
  function img(src) {
    if (images[src]) return images[src];
    images[src] = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; });
    return images[src];
  }
  function hexA(h, a) {
    var n = parseInt(h.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  // ---------------------------------------------------------------- الأيقونات
  var P2D = {};
  var M3 = { wrench: 'wrench', bolt: 'high-voltage', snow: 'snowflake', sun: 'sun', hammer: 'hammer', roller: 'paintbrush', drop: 'droplet', car: 'automobile', phone: 'mobile-phone', truck: 'delivery-truck', broom: 'broom', scissors: 'scissors', key: 'key', plug: 'electric-plug', gear: 'gear', house: 'house', users: 'busts-in-silhouette', star: 'star', check: 'check-mark-button', pin: 'round-pushpin', shield: 'locked', clock: 'alarm-clock', call: 'telephone-receiver', bulb: 'light-bulb', cap: 'graduation-cap', fan: 'snowflake', battery: 'battery', screwdriver: 'screwdriver', toolbox: 'toolbox', wallet: 'money-bag', megaphone: 'megaphone', handshake: 'handshake', rocket: 'rocket', gift: 'wrapped-gift', chat: 'memo', magnify: 'magnifying-glass-tilted-left', user: 'busts-in-silhouette', trend: 'chart-increasing', coins: 'coin', tag: 'bullseye', sparkle: 'sparkles' };
  var HITS = [];
  /* تحريك العناصر: D.off[id] = {x,y,s} (x وy كنسبة من العرض/الارتفاع، s مقياس) */
  function applyOff(c, id, bb) {
    var D = CUR.D, o = (D.off && D.off[id]) || {}, s = o.s || 1, dx = (o.x || 0) * CUR.W, dy = (o.y || 0) * CUR.H, cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
    c.translate(dx, dy); c.translate(cx, cy); if (o.r) c.rotate(o.r * Math.PI / 180); c.scale(s, s); c.translate(-cx, -cy);
    if (o.h) c.globalAlpha = 0; else if (o.a != null && o.a < 1) c.globalAlpha *= o.a;
    HITS.push({ id: id, x: cx + dx - bb.w * s / 2, y: cy + dy - bb.h * s / 2, w: bb.w * s, h: bb.h * s, hid: !!o.h });
  }
  var CUR = { set: '3d', custom: null, imgs: {}, D: null, pos: { x: 0, y: 0, z: 1 } };
  function icon(c, key, x, y, s, main, layer, layerA) {
    var D = CUR.D, id = !D ? null : (key === D.icon || key === '__c') ? 'icon' : key === D.sat1 ? 'sat1' : key === D.sat2 ? 'sat2' : null;
    if (!id) return icon0(c, key, x, y, s, main, layer, layerA);
    c.save(); applyOff(c, id, { x: x, y: y, w: s, h: s }); icon0(c, key, x, y, s, main, layer, layerA); c.restore();
  }
  function icon0(c, key, x, y, s, main, layer, layerA) {
    var im = key === '__c' ? CUR.custom : (CUR.set === '3d' ? CUR.imgs[key] : null);
    if (im) {
      var k = Math.min(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
      c.save(); c.shadowColor = 'rgba(3,15,55,.32)'; c.shadowBlur = s * .1; c.shadowOffsetY = s * .04;
      c.drawImage(im, x + (s - w) / 2, y + (s - h) / 2, w, h); c.restore(); return;
    }
    lineIcon(c, key === '__c' ? 'star' : key, x, y, s, main, layer, layerA);
  }
  function lineIcon(c, key, x, y, s, main, layer, layerA) {
    var ic = (window.ICONS || {})[key]; if (!ic) return;
    var k = ic.p.map(function (p) { return p[0]; }).join('|');
    var vb = ic.vb.split(' ').map(Number), sc = s / vb[2];
    var baseA = c.globalAlpha; c.save(); c.translate(x, y); c.scale(sc, sc);
    ic.p.forEach(function (p, i) {
      var path = P2D[key + i] || (P2D[key + i] = new Path2D(p[0]));
      var isLayer = p[1] < 1;
      c.globalAlpha = baseA * (isLayer ? (layerA == null ? .35 : layerA) : 1);
      c.fillStyle = isLayer ? (layer || main) : main;
      c.fill(path);
    });
    c.restore();
  }

  // ---------------------------------------------------------------- النص العربي
  var DUAL = 'بتثجحخسشصضطظعغفقكلمنهيىئ';
  function stretch(word, n) {
    if (!n) return word;
    var ch = Array.from(word);
    for (var i = 0; i < ch.length - 1; i++) {
      if (DUAL.indexOf(ch[i]) < 0) continue;
      var j = i + 1; while (j < ch.length && /[ً-ٰٟ]/.test(ch[j])) j++;
      if (j >= ch.length) break;
      var pos = i + 1; while (pos < ch.length && /[ً-ٰٟ]/.test(ch[pos])) pos++;
      ch.splice(pos, 0, new Array(n + 1).join('ـ'));
      return ch.join('');
    }
    return word;
  }
  // يحوّل النص إلى أسطر من كلمات: *كلمة* تعني لون التمييز، والسطر الجديد يُحترم
  function parse(text, kash) {
    var lines = String(text || '').split('\n'), out = [], acc = false;
    lines.forEach(function (ln) {
      var words = [], prevGlue = false;
      ln.split(/(\*)/).forEach(function (part) {
        if (part === '*') { acc = !acc; return; }
        if (!part) return;
        var first = true;
        part.split(/\s+/).forEach(function (w, i) {
          if (!w) { if (i > 0 || /^\s/.test(part)) prevGlue = false; return; }
          var startsSp = /^\s/.test(part);
          words.push({ w: acc ? stretch(w, kash) : w, a: acc, g: first && !startsSp && prevGlue && words.length > 0 });
          first = false; prevGlue = false;
        });
        prevGlue = !/\s$/.test(part);
      });
      out.push(words);
    });
    return out;
  }
  function wrapPar(c, par, maxW, sp) {
    var lines = [], cur = [], curW = 0;
    par.forEach(function (t) {
      var w = c.measureText(t.w).width;
      if (cur.length && !t.g && curW + sp + w > maxW) { lines.push({ t: cur, w: curW }); cur = []; curW = 0; }
      curW += (cur.length && !t.g ? sp : 0) + w; cur.push({ w: t.w, a: t.a, m: w, g: t.g });
    });
    if (cur.length || !lines.length) lines.push({ t: cur, w: curW });
    return lines;
  }
  /* يرسم فقرة نص ويرجع الارتفاع. o: {x,y,w,align,size,min,maxLines,lh,color,acc,fam,weight,kash,maxH,alpha} */
  function textBlock(c, text, o) {
    var size = o.size, lines, lh;
    var pars = parse(text, o.kash || 0);
    for (; ;) {
      c.font = (o.weight || 700) + ' ' + size + 'px ' + o.fam; c.direction = 'rtl';
      var sp = c.measureText(' ').width || size * .25;
      lines = []; pars.forEach(function (p) { wrapPar(c, p, o.w, sp).forEach(function (l) { lines.push(l); }); });
      lh = size * (o.lh || 1.25);
      if (o.balance && lines.length > 1) {
        var n0 = lines.length, lo = o.w * .45, hi = o.w, best = o.w;
        for (var it = 0; it < 9; it++) {
          var mid = (lo + hi) / 2, cnt = 0, nl = [];
          pars.forEach(function (p) { wrapPar(c, p, mid, sp).forEach(function (l) { nl.push(l); }); });
          if (nl.length === n0 && !nl.some(function (l) { return l.w > mid + 1; })) { best = mid; hi = mid; lines = nl; } else lo = mid;
        }
      }
      var tooW = lines.some(function (l) { return l.w > o.w + 1; });
      var tooH = (o.maxLines && lines.length > o.maxLines) || (o.maxH && lines.length * lh > o.maxH);
      if ((!tooW && !tooH) || size <= (o.min || 20)) break;
      size -= 2;
    }
    if (o.measure) return { h: lines.length * lh, size: size, lines: lines.length };
    c.textBaseline = 'alphabetic'; c.textAlign = 'right';
    var baseA = c.globalAlpha;
    c.save();
    if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = size * .25; c.shadowOffsetY = size * .08; }
    var y = o.y + size * .86;
    lines.forEach(function (l) {
      var xr = o.align === 'center' ? o.x + o.w / 2 + l.w / 2 : o.align === 'left' ? o.x + l.w : o.x + o.w;
      l.t.forEach(function (t) {
        c.fillStyle = t.a ? (o.acc || o.color) : o.color; c.globalAlpha = baseA * (o.alpha == null ? 1 : o.alpha);
        c.fillText(t.w, xr, y); xr -= t.m + ((l.t[l.t.indexOf(t) + 1] || {}).g ? 0 : sp);
      });
      y += lh;
    });
    c.restore();
    return { h: lines.length * lh, size: size, lines: lines.length };
  }

  // ---------------------------------------------------------------- الخلفية والتفاصيل
  function background(c, W, H, th, o) {
    o = o || {};
    var g = c.createLinearGradient(W * .15, 0, W * .85, H);
    g.addColorStop(0, th.c1); g.addColorStop(1, th.c2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var r1 = c.createRadialGradient(W * (o.gx || .72), H * (o.gy || .28), 0, W * (o.gx || .72), H * (o.gy || .28), W * .75);
    r1.addColorStop(0, 'rgba(255,255,255,.26)'); r1.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = r1; c.fillRect(0, 0, W, H);
    var r2 = c.createRadialGradient(W * .1, H * .95, 0, W * .1, H * .95, W * .7);
    r2.addColorStop(0, hexA(th.acc, .20)); r2.addColorStop(1, hexA(th.acc, 0));
    c.fillStyle = r2; c.fillRect(0, 0, W, H);
    c.fillStyle = c.createPattern(noise(), 'repeat'); c.globalAlpha = .5; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    if (CUR.D && CUR.D.photo && CUR.D.photoMode === 'bg') photoBg(c, W, H);
  }
  function glass(c, x, y, w, h, r, a) {
    a = a == null ? .2 : a;
    c.save();
    c.shadowColor = 'rgba(4,18,60,.38)'; c.shadowBlur = Math.min(w, h) * .22; c.shadowOffsetY = Math.min(w, h) * .09;
    var g = c.createLinearGradient(x, y, x + w * .4, y + h);
    g.addColorStop(0, 'rgba(255,255,255,' + (a + .12) + ')'); g.addColorStop(1, 'rgba(255,255,255,' + (a - .06) + ')');
    c.fillStyle = g; rr(c, x, y, w, h, r); c.fill(); c.restore();
    var s = c.createLinearGradient(x, y, x + w, y + h);
    s.addColorStop(0, 'rgba(255,255,255,.75)'); s.addColorStop(.5, 'rgba(255,255,255,.12)'); s.addColorStop(1, 'rgba(255,255,255,.35)');
    c.lineWidth = Math.max(2, Math.min(w, h) * .012); c.strokeStyle = s; rr(c, x, y, w, h, r); c.stroke();
  }
  /* موضع الصورة داخل الإطار: تكبير z وإزاحة x,y (من -1 إلى 1) */
  function placeImg(im, x, y, w, h) {
    var p = CUR.pos || { x: 0, y: 0, z: 1 }, z = Math.max(1, +p.z || 1), k = Math.max(w / im.width, h / im.height) * z, iw = im.width * k, ih = im.height * k;
    var ox = x + (w - iw) / 2 - (+p.x || 0) * (iw - w) / 2, oy = y + (h - ih) / 2 - (+p.y || 0) * (ih - h) / 2;
    return [ox, oy, iw, ih];
  }
  function cover(c, im, x, y, w, h, r) {
    c.save(); rr(c, x, y, w, h, r); c.clip();
    var q = placeImg(im, x, y, w, h); c.drawImage(im, q[0], q[1], q[2], q[3]); c.restore();
  }
  /* صورة الخلفية الكاملة (فوق الشريط السفلي) مع تعتيم بلون القالب */
  function photoBg(c, W, H) {
    var D = CUR.D, L = layout(W, H), th = D.th, dim = D.dim == null ? .6 : D.dim;
    cover(c, D.photo, 0, 0, W, L.fy, 0);
    var g = c.createLinearGradient(0, 0, 0, L.fy);
    g.addColorStop(0, hexA(th.c2, Math.min(.95, dim + .3))); g.addColorStop(.5, hexA(th.c1, dim * .35)); g.addColorStop(1, hexA(th.c2, Math.min(.95, dim + .25)));
    c.fillStyle = g; c.fillRect(0, 0, W, L.fy);
  }
  /* خطوط مائلة في الزاوية العليا (لمسة من الإعلانات المرجعية) */
  function stripes(c, L, D) {
    var w = L.W * .26, h = L.W * .075, x0 = L.W - w, n = 4;
    c.save(); c.beginPath(); c.rect(x0, 0, w, h); c.clip();
    c.fillStyle = 'rgba(255,255,255,.92)';
    for (var i = 0; i < n; i++) { var x = x0 + i * w * .17; c.beginPath(); c.moveTo(x + h, 0); c.lineTo(x + h + w * .09, 0); c.lineTo(x + w * .09, h); c.lineTo(x, h); c.closePath(); c.fill(); }
    c.restore();
  }
  function pill(c, x, y, w, h, fill, text, color, fm, size, weight) {
    c.save();
    c.shadowColor = 'rgba(4,18,60,.3)'; c.shadowBlur = h * .35; c.shadowOffsetY = h * .12;
    c.fillStyle = fill; rr(c, x, y, w, h, h / 2); c.fill(); c.restore();
    c.font = (weight || 800) + ' ' + size + 'px ' + fm; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = color; c.fillText(text, x + w / 2, y + h / 2 + size * .3);
  }
  function pillW(c, text, fm, size, weight, pad) {
    c.font = (weight || 800) + ' ' + size + 'px ' + fm; c.direction = 'rtl';
    return Math.ceil(c.measureText(text).width + pad * 2);
  }

  // ---------------------------------------------------------------- التخطيط المتجاوب
  function layout(W, H) {
    var asp = W / H, m = Math.round(W * .07), fh = Math.round(H * (H < 700 ? .14 : .105));
    var L = { W: W, H: H, m: m, fh: fh, fy: H - fh };
    L.ctaH = Math.round(Math.min(W, 1080) * (asp > 1.5 ? .085 : .078));
    if (asp > 1.5) {
      L.k = 'l';
      L.head = { x: W * .47, y: m * .9, w: W * .53 - m, align: 'right' };
      L.hero = { x: m, y: m * .8, w: W * .42 - m, h: L.fy - m * 1.6 };
      L.cta = { x: W * .47, y: L.fy - m * .55 - L.ctaH, w: W * .53 - m };
      L.headSize = 64; L.subSize = 27; L.logo = Math.round(W * .06);
    } else {
      L.k = asp < .9 ? 'p' : 's';
      var hz = H * .335;
      L.head = { x: m, y: m * 1.5, w: W - m * 2, h: hz - m, align: 'right' };
      var y0 = H * (L.k === 'p' ? .385 : .385);
      L.cta = { x: m, y: L.fy - m * .6 - L.ctaH, w: W - m * 2 };
      L.hero = { x: m, y: y0, w: W - m * 2, h: L.cta.y - y0 - m * .4 };
      L.headSize = L.k === 'p' ? 116 : 96; L.subSize = L.k === 'p' ? 40 : 34; L.logo = Math.round(W * .085);
    }
    return L;
  }

  // ---------------------------------------------------------------- عناصر مشتركة
  function head(c, L, D, align) {
    var h = L.head, F = D.F;
    align = align || h.align;
    var ho = {
      x: h.x, y: h.y, w: h.w, align: align, size: L.headSize * (D.headScale || 1), min: 40, maxLines: L.k === 'l' ? 4 : 3, lh: 1.26,
      color: D.tc || '#fff', acc: D.hl || D.th.acc, fam: F.head, weight: D.headWeight || 800, kash: D.kash, shadow: 'rgba(3,15,55,.35)',
      maxH: L.k === 'l' ? L.fy * .46 : L.head.h * .68, balance: align === 'center'
    };
    c.save(); var m0 = textBlock(c, D.head, Object.assign({}, ho, { measure: true, shadow: null })); c.restore();
    c.save(); applyOff(c, 'head', { x: h.x, y: h.y, w: h.w, h: m0.h }); textBlock(c, D.head, ho); c.restore();
    var y = h.y + m0.h + L.W * .018;
    if (D.sub) {
      var sw = h.w * (align === 'center' ? .88 : .94), sx = align === 'center' ? h.x + (h.w - sw) / 2 : align === 'right' ? h.x + h.w - sw : h.x;
      var so = { x: sx, y: y, w: sw, align: align, size: L.subSize, min: 18, maxLines: L.k === 'l' ? 2 : 3, lh: 1.5, color: D.sc || 'rgba(255,255,255,.92)', fam: F.body, weight: 500, acc: D.hl || D.th.acc, balance: true };
      var sub = textBlock(c, D.sub, { x: 0, y: -999, w: sw, align: 'right', size: L.subSize, min: 18, maxLines: L.k === 'l' ? 2 : 3, lh: 1.5, measure: true, fam: F.body, weight: 500, balance: true });
      c.save(); applyOff(c, 'sub', { x: sx, y: y, w: sw, h: sub.h }); textBlock(c, D.sub, so); c.restore();
      y += sub.h;
    }
    return y;
  }
  function cta(c, L, D, align, below) {
    if (!D.cta) return;
    if (L.k === 'l' && below != null) L.cta.y = Math.min(L.fy - L.m * .45 - L.ctaH, below + L.m * .35);
    var F = D.F, size = Math.round(L.ctaH * .46), w = pillW(c, D.cta, F.head, size, 800, L.ctaH * .6), a = L.cta;
    var x = align === 'center' ? a.x + (a.w - w) / 2 : a.x + a.w - w;
    if (L.k === 'l') x = a.x + a.w - w;
    c.save(); applyOff(c, 'cta', { x: x, y: a.y, w: w, h: L.ctaH }); pill(c, x, a.y, w, L.ctaH, (D.hl || D.th.acc), D.cta, D.th.ink, F.head, size, 800); c.restore();
  }
  function logo(c, L, D, im) {
    if (!D.showLogo || !im) return;
    var s = L.logo, x = L.m * .75, y = L.m * .6; c.save();
    applyOff(c, 'logo', { x: x, y: y, w: s * (D.brand ? 3.2 : 1), h: s });
    c.shadowColor = 'rgba(4,18,60,.35)'; c.shadowBlur = s * .3; c.shadowOffsetY = s * .1;
    rr(c, x, y, s, s, s * .24); c.clip(); c.drawImage(im, x, y, s, s); c.restore();
    if (D.brand) {
      c.save(); c.font = '800 ' + Math.round(s * .56) + 'px ' + D.F.head; c.direction = 'rtl'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillStyle = '#fff'; c.shadowColor = 'rgba(4,18,60,.45)'; c.shadowBlur = s * .22; c.shadowOffsetY = s * .05;
      c.fillText(D.brand, x + s + s * .2, y + s * .52); c.restore();
    }
  }
  // الشريط السفلي: الرابط + أيقونة جوجل بلاي يمينًا، وكلمة «قريب» فوق أيقونات التواصل يسارًا
  function footer(c, L, D, mode, play) {
    var W = L.W, y = L.fy, h = L.fh, F = D.F, th = D.th, band = mode === 'band';
    var ink = band ? th.ink : '#fff';
    if (band) {
      c.save(); c.shadowColor = 'rgba(4,18,60,.25)'; c.shadowBlur = 30; c.shadowOffsetY = -6;
      c.fillStyle = '#fff'; c.fillRect(0, y, W, h); c.restore();
      var g = c.createLinearGradient(0, y, W, y); g.addColorStop(0, th.c1); g.addColorStop(1, th.acc);
      c.fillStyle = g; c.fillRect(0, y, W, Math.max(5, h * .05));
    }
    var cy = y + h / 2 + (band ? h * .02 : 0), m = L.m * .8;
    c.textBaseline = 'middle';
    // اليمين: أيقونة بلاي + نص «متوفر على Google Play»، كلها على محور أفقي واحد
    var ps = h * .54;
    if (play) c.drawImage(play, W - m - ps, cy - ps / 2, ps, ps);
    if (D.playText) {
      var pl = String(D.playText).replace(/\s+(Google)/, '\n$1').split('\n'), pf = Math.round(h * (pl.length > 1 ? .19 : .21)), lh = pf * 1.22;
      c.font = '700 ' + pf + 'px ' + F.head; c.direction = 'rtl'; c.textAlign = 'right'; c.fillStyle = ink;
      pl.forEach(function (t, i) { c.fillText(t, W - m - ps - h * .14, cy + (i - (pl.length - 1) / 2) * lh); });
    }
    // الوسط: أيقونة الويب + الرابط
    var sf = Math.round(h * .25), gs = h * .3;
    c.font = '800 ' + sf + 'px ' + F.head; c.direction = 'ltr'; c.textAlign = 'left';
    var sw = c.measureText(D.site || '').width, gx = W / 2 - (sw + gs + h * .12) / 2;
    if (D.site) {
      c.strokeStyle = band ? th.c1 : '#fff'; c.lineWidth = Math.max(2, gs * .09);
      c.beginPath(); c.arc(gx + gs / 2, cy, gs / 2, 0, 7); c.stroke();
      c.beginPath(); c.ellipse(gx + gs / 2, cy, gs * .2, gs / 2, 0, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(gx, cy); c.lineTo(gx + gs, cy); c.stroke();
      c.fillStyle = ink; c.fillText(D.site, gx + gs + h * .12, cy + sf * .04);
    }
    // اليسار: كلمة قريب فوق أيقونات التواصل، الكتلة كلها متوسّطة عموديًا
    var ds = h * .32, gap = h * .09, lf = Math.round(h * .2), lg = h * .07, keys = ['fb', 'ig', 'x', 'tt', 'wa'].filter(function (k) { return D.social.indexOf(k) > -1; });
    var bh = (D.label ? lf + lg : 0) + ds, top = cy - bh / 2, x0 = m;
    if (D.label) { c.font = '800 ' + lf + 'px ' + F.head; c.direction = 'rtl'; c.textAlign = 'left'; c.fillStyle = ink; c.fillText(D.label, x0, top + lf / 2); }
    var iy = top + (D.label ? lf + lg : 0) + ds / 2;
    keys.forEach(function (k, i) {
      var cx0 = x0 + i * (ds + gap);
      c.fillStyle = band ? th.c1 : 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(cx0 + ds / 2, iy, ds / 2, 0, 7); c.fill();
      icon(c, k, cx0 + ds * .24, iy - ds * .26, ds * .52, band ? '#fff' : th.c2);
    });
    c.textBaseline = 'alphabetic';
  }

  // ---------------------------------------------------------------- القوالب
  var T = {};

  // 1) زجاجي: بطاقة زجاجية كبيرة وحولها بطاقات صغيرة عائمة
  T.glass = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .3, gy: .45 });
    logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var H = L.hero, F = D.F, s = Math.min(H.w * .7, H.h * .92), cx = H.x + H.w / 2, cy = H.y + H.h / 2;
    var x = cx - s / 2, y = cy - s / 2;
    // هالة خلف البطاقة
    var g = c.createRadialGradient(cx, cy, 0, cx, cy, s * .95); g.addColorStop(0, hexA(D.th.acc, .28)); g.addColorStop(1, hexA(D.th.acc, 0));
    c.fillStyle = g; c.fillRect(H.x - L.m, H.y - L.m, H.w + L.m * 2, H.h + L.m * 2);
    glass(c, x, y, s, s, s * .2, .22);
    if (D.photo && D.photoMode === 'card') cover(c, D.photo, x + s * .035, y + s * .035, s * .93, s * .93, s * .17);
    else if (D.icons) icon(c, D.icon, x + s * .16, y + s * .16, s * .68, '#fff', '#fff', .3);
    // بطاقتان صغيرتان
    var sm = s * .36, sats = [[x - sm * .55, y + s * .02, D.sat1, D.chips[0], 0], [x + s - sm * .45, y + s * .62, D.sat2, D.chips[1], 1]];
    sats.forEach(function (a) {
      glass(c, a[0], a[1], sm, sm, sm * .24, .26);
      if (D.icons) icon(c, a[2], a[0] + sm * .2, a[1] + sm * .14, sm * .6, '#fff', '#fff', .3);
      if (a[3]) {
        var fs = Math.round(sm * .17), w = pillW(c, a[3], F.head, fs, 800, sm * .12);
        pill(c, a[0] + (sm - w) / 2, a[1] + sm - fs * .9, w, fs * 1.9, (D.hl || D.th.acc), a[3], D.th.ink, F.head, fs, 800);
      }
    });
    footer(c, L, D, 'band', R.play);
  };

  // 2) الحلقات: دوائر القرب المتحدة المركز
  T.rings = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .5, gy: .62 });
    var H = L.hero, cx = H.x + H.w / 2, cy = H.y + H.h / 2, R0 = Math.min(H.w, H.h) / 2;
    if (L.k === 'l') { cx = H.x + H.w / 2; }
    for (var i = 1; i <= 5; i++) {
      c.beginPath(); c.arc(cx, cy, R0 * (.3 + i * .21), 0, 7);
      c.lineWidth = Math.max(2, L.W * .0028); c.strokeStyle = 'rgba(255,255,255,' + (.42 - i * .06) + ')'; c.stroke();
    }
    var gl = c.createRadialGradient(cx, cy, 0, cx, cy, R0 * 1.3); gl.addColorStop(0, 'rgba(255,255,255,.28)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(0, 0, L.W, L.H);
    logo(c, L, D, R.logo);
    var hb = head(c, L, D, L.k === 'l' ? 'right' : 'center'); cta(c, L, D, 'center', hb);
    var r = R0 * .5;
    c.save(); c.shadowColor = 'rgba(3,15,55,.45)'; c.shadowBlur = r * .5; c.shadowOffsetY = r * .16;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.restore();
    if (D.photo && D.photoMode === 'card') {
      c.save(); c.beginPath(); c.arc(cx, cy, r * .94, 0, 7); c.clip();
      var q = placeImg(D.photo, cx - r * .94, cy - r * .94, r * 1.88, r * 1.88); c.drawImage(D.photo, q[0], q[1], q[2], q[3]); c.restore();
    } else if (D.icons) icon(c, D.icon, cx - r * .62, cy - r * .62, r * 1.24, D.th.c1, D.th.acc, .75);
    // أقمار صغيرة على الحلقات
    if (D.icons) [[-0.7, D.sat1], [0.25, D.sat2]].forEach(function (a, k) {
      var ang = a[0] * Math.PI, rad = R0 * (k ? .93 : .72), px = cx + Math.cos(ang) * rad * 1.0, py = cy + Math.sin(ang) * rad;
      var s = R0 * .3; c.save(); c.shadowColor = 'rgba(3,15,55,.4)'; c.shadowBlur = s * .5; c.shadowOffsetY = s * .12;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, s * .62, 0, 7); c.fill(); c.restore();
      icon(c, a[1], px - s * .42, py - s * .42, s * .84, D.th.ink, D.th.ink, .35);
    });
    footer(c, L, D, 'clear', R.play);
  };

  // 3) الكلمة العملاقة: اسم المهنة ضخم شبه شفاف خلف الأيقونة
  T.ghost = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .25, gy: .7 });
    var H = L.hero, F = D.F;
    // الكلمة العملاقة
    var word = D.ghost || '', gs = L.W * (L.k === 'l' ? .5 : .62), gw = L.k === 'l' ? H.w * 1.05 : L.W * .96;
    c.save(); c.font = '800 ' + gs + 'px ' + F.head; c.direction = 'rtl'; c.textAlign = 'center';
    var mw = c.measureText(word).width; gs *= gw / mw;
    c.font = '800 ' + gs + 'px ' + F.head; c.fillStyle = 'rgba(255,255,255,.12)';
    var gx = L.k === 'l' ? H.x + H.w / 2 : L.W / 2, gy = H.y + H.h * .62 + gs * .2; applyOff(c, 'ghost', { x: gx - gw / 2, y: gy - gs * .8, w: gw, h: gs * 1.1 }); c.fillText(word, gx, gy); c.restore();
    logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var cx = H.x + H.w / 2, cy = H.y + H.h * .48, s = Math.min(H.w * .66, H.h * .8);
    if (D.photo && D.photoMode === 'card') {
      c.save(); c.shadowColor = 'rgba(3,15,55,.5)'; c.shadowBlur = 50; c.shadowOffsetY = 24;
      rr(c, cx - s / 2, cy - s / 2, s, s, s * .14); c.fillStyle = '#fff'; c.fill(); c.restore();
      cover(c, D.photo, cx - s / 2 + s * .03, cy - s / 2 + s * .03, s * .94, s * .94, s * .11);
    } else if (D.icons) {
      c.save(); c.shadowColor = 'rgba(3,15,55,.5)'; c.shadowBlur = s * .22; c.shadowOffsetY = s * .1;
      icon(c, D.icon, cx - s / 2, cy - s / 2, s, '#fff', '#fff', .28); c.restore();
    }
    // وسوم صغيرة تحت الأيقونة
    var tags = D.chips.filter(Boolean), fs = Math.round(L.W * (L.k === 'l' ? .026 : .032)), ty = cy + s / 2 + fs * .8;
    if (tags.length && ty + fs * 2.2 < L.cta.y) {
      var ws = tags.map(function (t) { return pillW(c, t, F.head, fs, 700, fs * .7); }), tot = ws.reduce(function (a, b) { return a + b; }, 0) + (tags.length - 1) * fs * .5;
      var x = cx + tot / 2;
      tags.forEach(function (t, i) {
        x -= ws[i];
        c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x, ty, ws[i], fs * 2.1, fs * 1.05); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.stroke();
        c.font = '700 ' + fs + 'px ' + F.head; c.fillStyle = '#fff'; c.direction = 'rtl'; c.textAlign = 'center'; c.fillText(t, x + ws[i] / 2, ty + fs * 1.4);
        x -= fs * .5;
      });
    }
    footer(c, L, D, 'band', R.play);
  };

  // 4) الثلاثي: ثلاث بطاقات زجاجية متدرجة، الأيقونة الرئيسية في الوسط
  T.trio = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .7, gy: .4 });
    logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var H = L.hero, F = D.F, cx = H.x + H.w / 2, cy = H.y + H.h / 2;
    var big = Math.min(H.w * .46, H.h * .86), sm = big * .62;
    var gap = Math.min(H.w * .03, big * .08), tot = big + 2 * sm + 2 * gap;
    if (tot > H.w) { var k = H.w / tot; big *= k; sm *= k; gap *= k; }
    var x0 = cx + (big + 2 * sm + 2 * gap) / 2;                     // RTL: يبدأ من اليمين
    var xs = [x0 - sm, x0 - sm - gap - big, x0 - 2 * sm - 2 * gap - big];
    var items = [[xs[0], cy - sm / 2 - big * .1, sm, D.sat1, 1], [xs[1], cy - big / 2, big, D.icon, 0], [xs[2], cy - sm / 2 + big * .1, sm, D.sat2, 2]];
    items.forEach(function (a) {
      glass(c, a[0], a[1], a[2], a[2], a[2] * .2, a[4] ? .18 : .26);
      if (!a[4] && D.photo && D.photoMode === 'card') cover(c, D.photo, a[0] + a[2] * .04, a[1] + a[2] * .04, a[2] * .92, a[2] * .92, a[2] * .16);
      else if (D.icons) icon(c, a[3], a[0] + a[2] * .14, a[1] + a[2] * .14, a[2] * .72, '#fff', '#fff', .3);
    });
    var tags = D.chips.filter(Boolean), fs = Math.round(big * .13);
    if (tags.length) {
      var ws = tags.map(function (t) { return pillW(c, t, F.head, fs, 800, fs * .8); }), tt = ws.reduce(function (a, b) { return a + b; }, 0) + (tags.length - 1) * fs * .5;
      var x = cx + tt / 2, ty = Math.min(cy + big / 2 + fs * .6, L.cta.y - fs * 2.6);
      tags.forEach(function (t, i) { x -= ws[i]; pill(c, x, ty, ws[i], fs * 1.9, (D.hl || D.th.acc), t, D.th.ink, F.head, fs, 800); x -= fs * .5; });
    }
    footer(c, L, D, 'band', R.play);
  };

  // 5) القوس: قوس كبير يحتضن الأيقونة، مع وسوم جانبية
  T.arch = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .5, gy: .55 });
    logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var H = L.hero, F = D.F, aw = Math.min(H.w * .56, H.h * .72), ah = Math.min(H.h * .98, aw * 1.3), cx = H.x + H.w / 2 + (L.k === 'l' ? 0 : H.w * .08), ax = cx - aw / 2, ay = H.y + (H.h - ah) / 2;
    c.save(); c.beginPath(); c.moveTo(ax, ay + ah); c.lineTo(ax, ay + aw / 2); c.arc(cx, ay + aw / 2, aw / 2, Math.PI, 0); c.lineTo(ax + aw, ay + ah); c.closePath();
    var g = c.createLinearGradient(0, ay, 0, ay + ah); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,.06)');
    c.fillStyle = g; c.fill(); c.lineWidth = Math.max(2, aw * .012); c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
    if (D.photo && D.photoMode === 'card') { c.clip(); var q = placeImg(D.photo, ax, ay, aw, ah); c.drawImage(D.photo, q[0], q[1], q[2], q[3]); }
    c.restore();
    if (!(D.photo && D.photoMode === 'card') && D.icons) {
      var s = aw * .72, sy = ay + ah * .5 - s / 2;
      var gl = c.createRadialGradient(cx, sy + s / 2, 0, cx, sy + s / 2, s * .8); gl.addColorStop(0, hexA(D.th.acc, .4)); gl.addColorStop(1, hexA(D.th.acc, 0));
      c.fillStyle = gl; c.fillRect(ax - s * .3, ay, aw + s * .6, ah);
      icon(c, D.icon, cx - s / 2, sy, s, '#fff', '#fff', .3);
    }
    if (D.icons) [[D.sat1, ax - aw * .16, ay + ah * .5], [D.sat2, ax + aw * .72, ay + ah * .08]].forEach(function (a) {
      var q = aw * .3; c.save(); c.fillStyle = '#fff'; c.shadowColor = 'rgba(3,15,55,.4)'; c.shadowBlur = q * .4; c.shadowOffsetY = q * .1;
      c.beginPath(); c.arc(a[1] + q / 2, a[2] + q / 2, q * .56, 0, 7); c.fill(); c.restore(); icon(c, a[0], a[1] + q * .1, a[2] + q * .1, q * .8, D.th.c1, D.th.acc, .75);
    });
    var tags = D.chips.filter(Boolean).slice(0, 3), fs = Math.round(aw * .07);
    if (tags.length) {
      var ws = tags.map(function (t) { return pillW(c, t, F.head, fs, 800, fs * .8); }), tt = ws.reduce(function (q, w) { return q + w; }, 0) + (tags.length - 1) * fs * .4;
      while (tags.length > 1 && tt > aw * 1.3) { tags.pop(); ws.pop(); tt = ws.reduce(function (q, w) { return q + w; }, 0) + (tags.length - 1) * fs * .4; }
      var x = cx + tt / 2, py = ay + ah - fs * 1.1;
      tags.forEach(function (t, i) { x -= ws[i]; pill(c, x, py, ws[i], fs * 1.9, (D.hl || D.th.acc), t, D.th.ink, F.head, fs, 800); x -= fs * .4; });
    }
    footer(c, L, D, 'band', R.play);
  };

  function wrapLines(c, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines || 3);
  }

  // 6) سينمائي: صورة (أو أيقونة بإضاءة) بملء الإطار مع عنوان قوي وخطوط الزاوية
  T.photo = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .3, gy: .6 });
    var H = L.hero, F = D.F;
    if (!D.photo && D.icons) {
      var s = Math.min(H.w * .62, H.h * .78), cx = H.x + H.w * .5, cy = H.y + H.h * .42;
      var gl = c.createRadialGradient(cx, cy, 0, cx, cy, s * .75); gl.addColorStop(0, hexA(D.th.acc, .45)); gl.addColorStop(1, hexA(D.th.acc, 0));
      c.fillStyle = gl; c.fillRect(0, 0, L.W, L.fy);
      icon(c, D.icon, cx - s / 2, cy - s / 2, s, '#fff', '#fff', .3);
      [[D.sat1, cx - s * .78, cy - s * .55], [D.sat2, cx + s * .5, cy - s * .12]].forEach(function (a) {
        var q = s * .3; glass(c, a[1], a[2], q, q, q * .3, .22); icon(c, a[0], a[1] + q * .16, a[2] + q * .16, q * .68, '#fff', '#fff', .3);
      });
    }
    stripes(c, L, D); logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var tags = D.chips.filter(Boolean).slice(0, 3), fs = Math.round(L.W * (L.k === 'l' ? .026 : .034));
    if (tags.length) {
      var ws = tags.map(function (t) { return pillW(c, t, F.head, fs, 800, fs * .8); }), tt = ws.reduce(function (q, w) { return q + w; }, 0) + (tags.length - 1) * fs * .5;
      var x = (L.k === 'l' ? H.x + H.w / 2 : L.W - L.m) + (L.k === 'l' ? tt / 2 : 0), ty = L.cta.y - fs * 3.2;
      tags.forEach(function (t, i) { x -= ws[i]; pill(c, x, ty, ws[i], fs * 1.9, (D.hl || D.th.acc), t, D.th.ink, F.head, fs, 800); x -= fs * .5; });
    }
    footer(c, L, D, 'band', R.play);
  };

  // 7) المحور: أيقونة مركزية تحيط بها ست خدمات في دوائر رفيعة
  T.hub = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .5, gy: .5 });
    logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var H = L.hero, F = D.F, cx = H.x + H.w / 2, cy = H.y + H.h / 2, nr = Math.min(H.w, H.h) * .155, rx = H.w / 2 - nr * 1.05, ry = H.h / 2 - nr * 1.05;
    var items = D.chips.filter(Boolean).slice(0, 6), ang = [-90, -30, 30, 90, 150, 210];
    var pts = items.map(function (t, i) { var a = ang[i] * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, t]; });
    // خطوط الوصل
    pts.forEach(function (p) {
      var dx = p[0] - cx, dy = p[1] - cy, d = Math.sqrt(dx * dx + dy * dy), ux = dx / d, uy = dy / d, s0 = nr * 1.5, s1 = d - nr;
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(2, L.W * .0026); c.beginPath(); c.moveTo(cx + ux * s0, cy + uy * s0); c.lineTo(cx + ux * s1, cy + uy * s1); c.stroke();
      c.save(); c.shadowColor = D.th.acc; c.shadowBlur = nr * .3; c.fillStyle = D.th.acc; c.beginPath(); c.arc(cx + ux * s1, cy + uy * s1, nr * .08, 0, 7); c.fill(); c.restore();
    });
    // المركز
    var cs = nr * 2.5; glass(c, cx - cs / 2, cy - cs / 2, cs, cs, cs * .26, .26);
    if (D.photo && D.photoMode === 'card') cover(c, D.photo, cx - cs / 2 + cs * .04, cy - cs / 2 + cs * .04, cs * .92, cs * .92, cs * .22);
    else if (D.icons) icon(c, D.icon, cx - cs * .36, cy - cs * .36, cs * .72, '#fff', '#fff', .3);
    // الدوائر
    var fs = Math.round(nr * .33);
    pts.forEach(function (p) {
      c.save(); c.shadowColor = 'rgba(4,18,60,.3)'; c.shadowBlur = nr * .3; c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(p[0], p[1], nr, 0, 7); c.fill(); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(2.5, L.W * .003); c.beginPath(); c.arc(p[0], p[1], nr, 0, 7); c.stroke();
      c.font = '800 ' + fs + 'px ' + F.head; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      var ln = wrapLines(c, p[2], nr * 1.55, 3), y0 = p[1] - (ln.length - 1) * fs * .62 + fs * .3;
      ln.forEach(function (t, i) { c.fillText(t, p[0], y0 + i * fs * 1.25); });
    });
    footer(c, L, D, 'band', R.play);
  };

  // 8) البطاقات: أسطر زجاجية متتالية (خطوات أو مزايا) بأيقونة لكل سطر
  T.cards = function (c, L, D, R) {
    background(c, L.W, L.H, D.th, { gx: .75, gy: .35 });
    logo(c, L, D, R.logo);
    var hb = head(c, L, D); cta(c, L, D, null, hb);
    var H = L.hero, F = D.F, rows = D.chips.filter(Boolean).slice(0, 4), n = rows.length || 1, gap = H.h * .035;
    var rh = Math.min((H.h - gap * (n - 1)) / n, L.W * .2), tot = rh * n + gap * (n - 1), y0 = H.y + (H.h - tot) / 2, keys = [D.icon, D.sat1, D.sat2, 'check'];
    rows.forEach(function (t, i) {
      var off = (i % 2 ? -1 : 1) * H.w * .015, x = H.x + off, w = H.w - Math.abs(off) * 2, y = y0 + i * (rh + gap);
      glass(c, x, y, w, rh, rh * .3, .2);
      var q = rh * .66, ix = x + w - rh * .17 - q;
      c.save(); c.fillStyle = 'rgba(255,255,255,.96)'; c.shadowColor = 'rgba(3,15,55,.3)'; c.shadowBlur = q * .2; c.beginPath(); c.arc(ix + q / 2, y + rh / 2, q / 2, 0, 7); c.fill(); c.restore();
      if (D.icons) icon(c, keys[i], ix + q * .14, y + rh / 2 - q * .36, q * .72, D.th.c1, D.th.acc, .75);
      var fs = Math.round(rh * .3), tw = ix - x - rh * .3; c.font = '800 ' + fs + 'px ' + F.head; c.direction = 'rtl';
      while (c.measureText(t).width > tw && fs > 14) { fs -= 2; c.font = '800 ' + fs + 'px ' + F.head; }
      c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.fillText(t, ix - rh * .2, y + rh / 2 + fs * .32);
    });
    footer(c, L, D, 'band', R.play);
  };

  // ---------------------------------------------------------------- الواجهة العامة
  SQS.FONTS = FONTS; SQS.THEMES = THEMES; SQS.SIZES = SIZES; SQS.TEMPLATES = T; SQS.loadFont = loadFont;
  SQS.hits = function () { return HITS.slice(); };
  SQS.render = function (cv, D) {
    var S = SIZES[D.size] || SIZES.p, W = S.w, H = S.h; cv.width = W; cv.height = H;
    var c = cv.getContext('2d'), L = layout(W, H);
    D.F = { head: fam(D.headFont), body: fam(D.bodyFont) };
    D.th = Object.assign({}, THEMES[D.theme] || THEMES.blue);
    CUR.W = W; CUR.H = H; HITS.length = 0; CUR.D = D; CUR.pos = D.pos || { x: 0, y: 0, z: 1 };
    if ((D.layout === 'photo' || D.layout === 'cards') && D.photo) D.photoMode = 'bg';
    CUR.set = D.iconSet || '3d'; CUR.custom = D.customImg || null; CUR.imgs = {};
    if (CUR.custom) D.icon = '__c';
    var need = [D.icon, D.sat1, D.sat2, 'check'].filter(function (k) { return k && k !== '__c'; });
    return Promise.all(need.map(function (k) { return img('assets/3d/' + (M3[k] || k) + '.png').then(function (i) { CUR.imgs[k] = i; }); })).then(function () {
      return Promise.all([loadFont(D.headFont), loadFont(D.bodyFont), img('assets/logo.png'), img('assets/play.png')]);
    }).then(function (r) {
      (T[D.layout] || T.glass)(c, L, D, { logo: r[2], play: r[3] });
    });
  };
})();
