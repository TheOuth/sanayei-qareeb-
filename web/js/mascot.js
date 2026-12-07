/* «دبّوس قريب» v2: شخصية كرتونية بأسلوب بيكسار (SVG + حركة بنوابض فيزيائية 60fps، بلا مكتبات)
   - جسم لامع بتدرجات وإضاءة وحافة ضوء، عينان كبيرتان بحدقة وانعكاسين، حاجبان وخدّان
   - Squash & Stretch، تنفّس، رمش بتوقّع، حركات عين صغيرة، رأس يلتفت مع النظر
   - تتبع الكتابة، تغطي عينيها بيديها عند كلمة السر وتنظر من بين أصابعها عند إظهارها
   - حزن (هزّ رأس) عند الخطأ، قفزة فرح عند النجاح
   الواجهة: SQ.mascot(host) → track / idle / cover / sad / happy. تحترم prefers-reduced-motion. */
(function () {
  var SQ = window.SQ, uid = 0;
  var st = document.createElement('style');
  st.textContent = '.mas{display:flex;justify-content:center;margin:0 0 6px;height:170px;pointer-events:none}' +
    '.mas svg{height:170px;width:auto;overflow:visible}.mas canvas{height:170px;width:auto;display:none;-webkit-mask-image:linear-gradient(#000 88%,transparent);mask-image:linear-gradient(#000 88%,transparent)}.mas.g3 svg{display:none}.mas.g3 canvas{display:block}';
  document.head.appendChild(st);
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  function Sp(x, k, d) { this.x = x; this.v = 0; this.t = x; this.k = k || 190; this.d = d || 15; }
  Sp.prototype.set = function (t) { this.t = t; if (RM) { this.x = t; this.v = 0; } };
  Sp.prototype.step = function (dt) { var a = this.k * (this.t - this.x) - this.d * this.v; this.v += a * dt; this.x += this.v * dt; };

  var CY = '#00BEFF';
  function svg(p) {
    var u = function (n) { return 'url(#' + p + n + ')'; };
    return '<svg viewBox="0 0 220 206" aria-hidden="true"><defs>' +
      '<radialGradient id="' + p + 'w" gradientUnits="userSpaceOnUse" cx="86" cy="42" r="150"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#E6EEF8"/><stop offset="1" stop-color="#A3B7D4"/></radialGradient>' +
      '<radialGradient id="' + p + 'b" gradientUnits="userSpaceOnUse" cx="80" cy="60" r="150"><stop offset="0" stop-color="#4B9AFF"/><stop offset=".45" stop-color="#1269EB"/><stop offset="1" stop-color="#0A3A94"/></radialGradient>' +
      '<radialGradient id="' + p + 's" gradientUnits="userSpaceOnUse" cx="96" cy="70" r="80"><stop offset="0" stop-color="#10213F"/><stop offset="1" stop-color="#050A16"/></radialGradient>' +
      '<radialGradient id="' + p + 'g" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#C3D3E8"/></radialGradient>' +
      '<radialGradient id="' + p + 'd" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#6FD8FF"/><stop offset="1" stop-color="#0098E0"/></radialGradient>' +
      '<radialGradient id="' + p + 'c"><stop offset="0" stop-color="#FF7CA8" stop-opacity=".55"/><stop offset="1" stop-color="#FF7CA8" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + p + 'SC"><ellipse cx="110" cy="88" rx="54" ry="38"/></clipPath>' +
      '<clipPath id="' + p + 'BC"><rect x="-40" y="0" width="300" height="200"/></clipPath>' +
      '</defs>' +
      '<ellipse id="' + p + 'sh" cx="110" cy="200" rx="62" ry="6" fill="#0B2A5A" opacity=".16"/>' +
      '<g id="' + p + 'bd" clip-path="' + u('BC') + '">' +
      /* الجذع */
      '<ellipse cx="110" cy="196" rx="52" ry="40" fill="' + u('w') + '"/>' +
      '<ellipse cx="110" cy="190" rx="38" ry="31" fill="' + u('b') + '"/>' +
      '<g fill="none" stroke="#F2F6FC" stroke-width="2.6" stroke-linejoin="round"><path d="M92 170 l5 -8.5 h10 l5 8.5 l-5 8.5 h-10 z" transform="translate(-4,0)"/><path d="M92 170 l5 -8.5 h10 l5 8.5 l-5 8.5 h-10 z" transform="translate(16,0)"/></g>' +
      '<circle cx="110" cy="170" r="3.4" fill="#FF8B00"/>' +
      /* الكتفان */
      '<circle cx="54" cy="158" r="17" fill="' + u('b') + '"/><rect x="38" y="154" width="32" height="6" rx="3" fill="#FF8B00" transform="rotate(-18 54 157)"/>' +
      '<circle cx="166" cy="158" r="17" fill="' + u('b') + '"/><rect x="150" y="154" width="32" height="6" rx="3" fill="#FF8B00" transform="rotate(18 166 157)"/>' +
      /* الرقبة */
      '<rect x="98" y="136" width="24" height="16" rx="6" fill="#0F2341"/><rect x="95" y="141" width="30" height="6" rx="3" fill="' + u('b') + '"/>' +
      /* الرأس */
      '<g id="' + p + 'hd">' +
      '<ellipse cx="38" cy="86" rx="14" ry="25" fill="' + u('b') + '"/><ellipse cx="38" cy="86" rx="7" ry="14" fill="#FF8B00" opacity=".9"/>' +
      '<ellipse cx="182" cy="86" rx="14" ry="25" fill="' + u('b') + '"/><ellipse cx="182" cy="86" rx="7" ry="14" fill="#FF8B00" opacity=".9"/>' +
      '<ellipse cx="110" cy="84" rx="74" ry="62" fill="' + u('w') + '"/>' +
      '<ellipse cx="110" cy="24" rx="30" ry="7.5" fill="' + u('b') + '"/><rect id="' + p + 'ind" x="118" y="18" width="14" height="5" rx="2.5" fill="#FF8B00"/>' +
      '<ellipse cx="70" cy="40" rx="30" ry="12" transform="rotate(-30 70 40)" fill="#fff" opacity=".5"/>' +
      '<g id="' + p + 'sc"><ellipse cx="110" cy="88" rx="59" ry="43" fill="' + u('b') + '"/><ellipse cx="110" cy="88" rx="55" ry="39.5" fill="' + u('s') + '"/>' +
      '<g clip-path="' + u('SC') + '"><g id="' + p + 'fc">' +
      '<ellipse id="' + p + 'cL" cx="68" cy="102" rx="12" ry="8" fill="' + u('c') + '"/><ellipse id="' + p + 'cR" cx="152" cy="102" rx="12" ry="8" fill="' + u('c') + '"/>' +
      eye(p, 'L', 86) + eye(p, 'R', 134) +
      '<path id="' + p + 'mo" d="" fill="' + CY + '" fill-opacity=".28" stroke="' + CY + '" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      '</g><ellipse cx="86" cy="64" rx="34" ry="10" transform="rotate(-18 86 64)" fill="#fff" opacity=".07"/></g></g>' +
      '</g>' +
      '<g id="' + p + 'ar"><line id="' + p + 'amL" x1="50" y1="160" x2="28" y2="180" stroke="#9FB3D1" stroke-width="18" stroke-linecap="round"/><line id="' + p + 'amR" x1="170" y1="160" x2="192" y2="180" stroke="#9FB3D1" stroke-width="18" stroke-linecap="round"/>' +
      '<line id="' + p + 'am2L" x1="50" y1="160" x2="28" y2="180" stroke="#F2F6FC" stroke-width="14" stroke-linecap="round"/><line id="' + p + 'am2R" x1="170" y1="160" x2="192" y2="180" stroke="#F2F6FC" stroke-width="14" stroke-linecap="round"/></g>' +
      '</g>' +
      hand(p, 'L') + hand(p, 'R') +
      '</svg>';
  }
  function eye(p, s, cx) {
    return '<g id="' + p + 'e' + s + '"><path id="' + p + 'a' + s + '" d="M' + (cx - 13) + ' 74 Q' + cx + ' 58 ' + (cx + 13) + ' 74" fill="none" stroke="' + CY + '" stroke-width="5.5" stroke-linecap="round"/>' +
      '<g id="' + p + 'p' + s + '"><ellipse cx="' + cx + '" cy="88" rx="9" ry="9.5" fill="url(#' + p + 'd)"/><circle cx="' + (cx - 3) + '" cy="84.5" r="2.8" fill="#fff" opacity=".9"/></g></g>';
  }
  function hand(p, s) {
    var th = s === 'L' ? 1 : -1;
    return '<g id="' + p + 'h' + s + '"><rect x="-13" y="-22" width="26" height="9" rx="4" fill="#1269EB" transform="translate(0,2)" opacity="0"/>' +
      '<ellipse cx="0" cy="0" rx="17" ry="14.5" fill="url(#' + p + 'g)" stroke="#A9BCD8" stroke-width="1.6"/>' +
      '<ellipse cx="' + (13 * th) + '" cy="-7" rx="6.5" ry="8.5" transform="rotate(' + (28 * th) + ' ' + (13 * th) + ' -7)" fill="url(#' + p + 'g)" stroke="#A9BCD8" stroke-width="1.6"/></g>';
  }

  /* ===== نسخة SVG (احتياطية وتظهر فورًا أثناء تحميل النسخة ثلاثية الأبعاد) ===== */
  function svgMascot(box) {
    var p = 'ms' + (++uid) + '_';
    box.insertAdjacentHTML('afterbegin', svg(p));
    var $ = function (i) { return box.querySelector('#' + p + i); };
    var el = {
      sh: $('sh'), bd: $('bd'), hd: $('hd'), sc: $('sc'), fc: $('fc'), ind: $('ind'),
      pL: $('pL'), pR: $('pR'), eL: $('eL'), eR: $('eR'),
      mo: $('mo'), hL: $('hL'), hR: $('hR'), cL: $('cL'), cR: $('cR'),
      lnL: $('amL'), lnR: $('amR'), l2L: $('am2L'), l2R: $('am2R')
    };
    var S = {
      lx: new Sp(0, 150, 16), ly: new Sp(0, 150, 16), tilt: new Sp(0, 120, 12), tx: new Sp(0, 260, 9),
      sy: new Sp(1, 240, 12), jy: new Sp(0, 210, 13), hr: new Sp(0, 90, 9),
      lidL: new Sp(0, 700, 38), lidR: new Sp(0, 700, 38),
      ar: new Sp(0, 200, 16), ay: new Sp(0, 200, 16), hp: new Sp(0, 220, 16), ps: new Sp(1, 200, 14), ch: new Sp(1, 200, 14),
      mw: new Sp(14, 220, 17), mt: new Sp(10, 220, 17), mb: new Sp(10, 220, 17),
      hLx: new Sp(28, 230, 15), hLy: new Sp(182, 230, 15), hRx: new Sp(192, 230, 15), hRy: new Sp(182, 230, 15), hs: new Sp(1, 230, 15)
    };
    var covered = false, peek = false, base = 0, tok = 0, timers = [], nextBlink = 1.2, nextSac = 2, last = 0, t0 = 0, raf, tracking = false, stopped = false;
    function later(f, ms) { var id = setTimeout(f, ms); timers.push(id); return id; }
    function mouth(w, t, b) { S.mw.set(w); S.mt.set(t); S.mb.set(b); }
    function lids(v) { base = v; if (!covered) { S.lidL.set(v); S.lidR.set(v); } }
    function rest() { S.hLx.set(28); S.hLy.set(182); S.hRx.set(192); S.hRy.set(182); S.hs.set(1); }
    function pose(k) {
      S.hp.set(0);
      if (k === 'smile') { mouth(14, 10, 10); lids(0); S.ar.set(0); S.ay.set(0); S.ps.set(1); S.ch.set(1); }
      if (k === 'flat') { mouth(9, 2, 2); lids(0); S.ar.set(0); S.ay.set(2); S.ps.set(1); S.ch.set(1); }
      if (k === 'sad') { mouth(13, -10, -10); lids(.25); S.ar.set(-16); S.ay.set(4); S.ps.set(1.05); S.ch.set(.3); }
      if (k === 'big') { mouth(19, 4, 34); lids(0); S.ar.set(0); S.ay.set(2); S.hp.set(1); S.ps.set(1); S.ch.set(1.5); }
    }
    pose('smile');

    function frame(ts) {
      if (stopped || !box.isConnected) return;
      var now = ts / 1000; if (!t0) t0 = now;
      var dt = Math.min(.033, now - (last || now)); last = now; var tt = now - t0;
      for (var n = 0; n < 2; n++) for (var k in S) S[k].step(dt / 2);
      if (!RM) {
        if (tt > nextBlink && !covered) {
          nextBlink = tt + 2.4 + Math.random() * 3.2;
          S.lidL.set(1); S.lidR.set(1); later(function () { S.lidL.set(base); S.lidR.set(base); }, 95);
          if (Math.random() < .25) later(function () { S.lidL.set(1); S.lidR.set(1); later(function () { S.lidL.set(base); S.lidR.set(base); }, 90); }, 260);
        }
        if (tt > nextSac && !tracking) { nextSac = tt + 1.4 + Math.random() * 2.2; S.lx.set((Math.random() - .5) * .5); S.ly.set((Math.random() - .5) * .35); }
      }
      var br = RM ? 0 : Math.sin(tt * 2.1), bob = RM ? 0 : Math.sin(tt * 1.3);
      var sy = S.sy.x + br * .01, sx = 1 + (1 - sy) * .55, jy = S.jy.x + bob * 1.5;
      el.bd.setAttribute('transform', 'translate(' + S.tx.x.toFixed(2) + ',' + jy.toFixed(2) + ') translate(110,200) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ') translate(-110,-200)');
      var air = Math.max(0, -S.jy.x);
      el.sh.setAttribute('rx', (62 - air * .5).toFixed(1)); el.sh.setAttribute('opacity', (.16 - air * .002).toFixed(3));
      /* الرأس: يلتفت ويميل ويتأخر عن الجسم (follow-through) */
      var lag = -S.jy.v * .02 - S.tx.v * .004;
      el.hd.setAttribute('transform', 'translate(' + (S.lx.x * 4).toFixed(2) + ',' + (S.ly.x * 2 + lag).toFixed(2) + ') rotate(' + (S.tilt.x + S.hr.x + S.tx.v * .01).toFixed(2) + ' 110 140)');
      /* الشاشة: الوجه يتحرك أكثر من إطار الشاشة = إحساس بالعمق */
      el.sc.setAttribute('transform', 'translate(' + (S.lx.x * 3).toFixed(2) + ',' + (S.ly.x * 2).toFixed(2) + ')');
      el.fc.setAttribute('transform', 'translate(' + (S.lx.x * 7).toFixed(2) + ',' + (S.ly.x * 4).toFixed(2) + ')');
      var lc = Math.max(0, Math.min(1, S.lidL.x)), rc = Math.max(0, Math.min(1, S.lidR.x)), hp = Math.max(0, Math.min(1.1, S.hp.x));
      function eyeT(ps, c, cx, side) {
        var sc = Math.max(.08, 1 - c * .92) * (1 - hp * .95);
        ps.setAttribute('transform', 'translate(' + cx + ',88) translate(' + (S.lx.x * 2.2).toFixed(2) + ',' + (S.ly.x * 2.5).toFixed(2) + ') scale(' + (S.ps.x * (1 + hp * .1)).toFixed(3) + ',' + (S.ps.x * sc).toFixed(3) + ') translate(' + (-cx) + ',-88)');
      }
      eyeT(el.pL, lc, 86); eyeT(el.pR, rc, 134);
      el.eL.setAttribute('transform', 'translate(0,' + (S.ay.x + hp * 9 + lc * 6).toFixed(2) + ') rotate(' + S.ar.x.toFixed(2) + ' 86 74)');
      el.eR.setAttribute('transform', 'translate(0,' + (S.ay.x + hp * 9 + rc * 6).toFixed(2) + ') rotate(' + (-S.ar.x).toFixed(2) + ' 134 74)');
      var w = S.mw.x, y0 = 108, d = 'M' + (110 - w).toFixed(1) + ' ' + y0 + ' Q110 ' + (y0 + S.mt.x).toFixed(1) + ' ' + (110 + w).toFixed(1) + ' ' + y0 + ' Q110 ' + (y0 + S.mb.x).toFixed(1) + ' ' + (110 - w).toFixed(1) + ' ' + y0 + ' Z';
      el.mo.setAttribute('d', d);
      el.cL.setAttribute('rx', (12 * S.ch.x).toFixed(1)); el.cR.setAttribute('rx', (12 * S.ch.x).toFixed(1));
      el.ind.setAttribute('opacity', RM ? 1 : (.65 + .35 * Math.sin(tt * 3.2)).toFixed(2));
      var hw = RM ? 0 : Math.sin(tt * 2.4) * 1.5, calm = covered ? 0 : 1, hs = S.hs.x;
      var ly2 = S.hLy.x + hw * calm, ry2 = S.hRy.x - hw * calm;
      el.hL.setAttribute('transform', 'translate(' + S.hLx.x.toFixed(1) + ',' + ly2.toFixed(1) + ') scale(' + hs.toFixed(3) + ')');
      el.hR.setAttribute('transform', 'translate(' + S.hRx.x.toFixed(1) + ',' + ry2.toFixed(1) + ') scale(' + hs.toFixed(3) + ')');
      [el.lnL, el.l2L].forEach(function (l) { l.setAttribute('x2', S.hLx.x.toFixed(1)); l.setAttribute('y2', ly2.toFixed(1)); });
      [el.lnR, el.l2R].forEach(function (l) { l.setAttribute('x2', S.hRx.x.toFixed(1)); l.setAttribute('y2', ry2.toFixed(1)); });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function cancelAct() { tok++; timers.forEach(clearTimeout); timers = []; S.sy.set(1); S.jy.set(0); S.hr.set(0); }
    function applyHands() {
      if (!covered) { rest(); return; }
      S.hs.set(1.5); S.hRx.set(134); S.hRy.set(90);
      if (peek) { S.hLx.set(70); S.hLy.set(62); } else { S.hLx.set(86); S.hLy.set(90); }
    }
    var api = {
      track: function (input) {
        tracking = true;
        var q = Math.max(0, Math.min(1, input.value.length / 14)), x = -.9 + 1.8 * q;
        S.lx.set(x); S.ly.set(.5); S.tilt.set(x * 3);
        if (!covered) pose('smile');
      },
      idle: function () { tracking = false; S.lx.set(0); S.ly.set(0); S.tilt.set(0); if (!covered) pose('smile'); },
      cover: function (on, withPeek) {
        cancelAct(); covered = !!on; peek = !!withPeek; applyHands();
        if (on) {
          tracking = false; S.tilt.set(0);
          if (peek) { S.lx.set(.25); S.ly.set(.4); pose('smile'); mouth(10, 7, 12); S.lidL.set(.1); S.lidR.set(.1); }
          else { S.lx.set(0); S.ly.set(0); pose('flat'); S.lidL.set(.15); S.lidR.set(.15); }
        } else { pose('smile'); S.lidL.set(0); S.lidR.set(0); }
      },
      sad: function () {
        cancelAct(); var me = tok; tracking = false; if (covered) { covered = false; applyHands(); }
        pose('sad'); S.lx.set(0); S.ly.set(.9); S.sy.set(.96);
        S.tx.v = 420; S.hr.v = -80;
        later(function () { if (me === tok) { S.tx.v = -330; S.hr.v = 70; } }, 170);
        later(function () { if (me === tok) { S.tx.v = 240; S.hr.v = -40; } }, 330);
        later(function () { if (me !== tok) return; S.sy.set(1); pose('smile'); S.ly.set(0); }, 1900);
      },
      happy: function () {
        cancelAct(); var me = tok; tracking = false; if (covered) { covered = false; applyHands(); }
        pose('big'); S.lx.set(0); S.ly.set(-.3);
        S.sy.set(.84);
        later(function () { if (me !== tok) return; S.sy.set(1.12); S.jy.set(-30); S.tilt.set(-4); }, 130);
        later(function () { if (me !== tok) return; S.jy.set(0); S.sy.set(.9); S.tilt.set(3); }, 420);
        later(function () { if (me !== tok) return; S.sy.set(1); S.tilt.set(0); }, 560);
        later(function () { if (me !== tok) return; S.hLx.set(22); S.hLy.set(120); S.hRx.set(198); S.hRy.set(120); }, 200);
        later(function () { if (me === tok) rest(); }, 1100);
      }
    };

    api.stop = function () { stopped = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
    return api;
  }

  /* ===== الربط بحقول النموذج + اختيار 3D أو SVG ===== */
  var gl2ok;
  function hasGL2() {
    if (gl2ok === undefined) { try { var c = document.createElement('canvas'); gl2ok = !!c.getContext('webgl2'); } catch (e) { gl2ok = false; } }
    return gl2ok;
  }
  SQ._Sp = Sp; SQ._RM = RM;
  SQ.mascot = function (host) {
    host.insertAdjacentHTML('afterbegin', '<div class="mas"></div>');
    var box = host.querySelector('.mas'), cur = svgMascot(box), last = ['idle'], dead = false;
    function call(m, a, keep) { if (keep) last = [m].concat(a); cur[m].apply(cur, a); }
    var api = {
      track: function (i) { call('track', [i], 1); }, idle: function () { call('idle', [], 1); },
      cover: function (on, pk) { call('cover', [on, pk], 1); },
      sad: function () { call('sad', []); }, happy: function () { call('happy', []); }
    };
    if (!window.NO3D && hasGL2() && !(navigator.connection && navigator.connection.saveData)) {
      SQ.loadScript('mascot3d').then(function () { return SQ.mascot3d(box); }).then(function (m3) {
        if (!m3) return;
        if (dead || !box.isConnected) { m3.stop(); return; }
        var old = cur; cur = m3; var f = last; m3[f[0]].apply(m3, f.slice(1));
        m3.show(function () { box.classList.add('g3'); old.stop(); });
      }).catch(function () {});
    }
    function isPw(e) { return e.matches && e.matches('.pw-w input'); }
    function isEyeOn() { var i = host.querySelector('.pw-w input'); return !!(i && i.type === 'text'); }
    host.addEventListener('focusin', function (e) {
      var t = e.target; if (!t || t.tagName !== 'INPUT') return;
      if (isPw(t)) api.cover(true, isEyeOn()); else { api.cover(false); api.track(t); }
    });
    host.addEventListener('input', function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && !isPw(t)) api.track(t); });
    host.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (a && a.closest && a.closest('[data-eye]')) return; if (!a || a.tagName !== 'INPUT' || !host.contains(a)) { api.cover(false); api.idle(); } }, 60); });
    host.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-eye]')) setTimeout(function () { api.cover(true, isEyeOn()); }, 20); });
    return api;
  };
})();
