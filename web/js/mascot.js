/* «دبّوس قريب» v2: شخصية كرتونية بأسلوب بيكسار (SVG + حركة بنوابض فيزيائية 60fps، بلا مكتبات)
   - جسم لامع بتدرجات وإضاءة وحافة ضوء، عينان كبيرتان بحدقة وانعكاسين، حاجبان وخدّان
   - Squash & Stretch، تنفّس، رمش بتوقّع، حركات عين صغيرة، رأس يلتفت مع النظر
   - تتبع الكتابة، تغطي عينيها بيديها عند كلمة السر وتنظر من بين أصابعها عند إظهارها
   - حزن (هزّ رأس) عند الخطأ، قفزة فرح عند النجاح
   الواجهة: SQ.mascot(host) → track / idle / cover / sad / happy. تحترم prefers-reduced-motion. */
(function () {
  var SQ = window.SQ, uid = 0;
  var st = document.createElement('style');
  st.textContent = '.mas{display:flex;justify-content:center;margin:0 0 6px;height:156px;pointer-events:none}' +
    '.mas svg{height:156px;width:auto;overflow:visible}';
  document.head.appendChild(st);
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  function Sp(x, k, d) { this.x = x; this.v = 0; this.t = x; this.k = k || 190; this.d = d || 15; }
  Sp.prototype.set = function (t) { this.t = t; if (RM) { this.x = t; this.v = 0; } };
  Sp.prototype.step = function (dt) { var a = this.k * (this.t - this.x) - this.d * this.v; this.v += a * dt; this.x += this.v * dt; };

  function svg(p) {
    var G = 'url(#' + p + 'b)', Y = '<path';
    return '<svg viewBox="0 0 200 224" aria-hidden="true"><defs>' +
      '<radialGradient id="' + p + 'b" gradientUnits="userSpaceOnUse" cx="78" cy="50" r="170"><stop offset="0" stop-color="#7AD0FF"/><stop offset=".38" stop-color="#2F93F2"/><stop offset="1" stop-color="#0F4DB0"/></radialGradient>' +
      '<radialGradient id="' + p + 'h" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + p + 'r" x1="1" y1=".2" x2=".4" y2=".8"><stop offset="0" stop-color="#9BE3FF" stop-opacity=".9"/><stop offset=".25" stop-color="#9BE3FF" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="' + p + 'e" cx=".45" cy=".35" r=".8"><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#D5E3F3"/></radialGradient>' +
      '<radialGradient id="' + p + 'i" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#1E4F8F"/><stop offset=".55" stop-color="#2A6FC4"/><stop offset="1" stop-color="#123B72"/></radialGradient>' +
      '<radialGradient id="' + p + 'g" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#C9D8EC"/></radialGradient>' +
      '<radialGradient id="' + p + 'c"><stop offset="0" stop-color="#FF7C9A" stop-opacity=".65"/><stop offset="1" stop-color="#FF7C9A" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + p + 'EL"><ellipse cx="74" cy="86" rx="18" ry="22"/></clipPath>' +
      '<clipPath id="' + p + 'ER"><ellipse cx="126" cy="86" rx="18" ry="22"/></clipPath>' +
      '<clipPath id="' + p + 'MC"><path id="' + p + 'mc" d=""/></clipPath>' +
      '</defs>' +
      '<ellipse id="' + p + 'sh" cx="100" cy="212" rx="40" ry="7" fill="#0B2A5A" opacity=".16"/>' +
      '<g id="' + p + 'bd">' +
      '<g id="' + p + 'ar"><line id="' + p + 'aL" x1="50" y1="128" x2="22" y2="142" stroke="#1659BE" stroke-width="13" stroke-linecap="round"/>' +
      '<line id="' + p + 'aR" x1="150" y1="128" x2="178" y2="142" stroke="#1659BE" stroke-width="13" stroke-linecap="round"/></g>' +
      Y + ' d="M100 204 C100 204 28 134 28 88 A72 72 0 1 1 172 88 C172 134 100 204 100 204 Z" fill="' + G + '"/>' +
      Y + ' d="M100 204 C100 204 28 134 28 88 A72 72 0 1 1 172 88 C172 134 100 204 100 204 Z" fill="none" stroke="url(#' + p + 'r)" stroke-width="5"/>' +
      '<ellipse cx="66" cy="42" rx="34" ry="20" transform="rotate(-28 66 42)" fill="url(#' + p + 'h)"/>' +
      '<ellipse cx="38" cy="86" rx="4" ry="12" fill="#fff" opacity=".18"/>' +
      '<g id="' + p + 'fc">' +
      '<circle id="' + p + 'cL" cx="52" cy="114" r="13" fill="url(#' + p + 'c)"/><circle id="' + p + 'cR" cx="148" cy="114" r="13" fill="url(#' + p + 'c)"/>' +
      eye(p, 'L', 74) + eye(p, 'R', 126) +
      '<g id="' + p + 'bL"><path d="M-15 2 Q0 -6 15 2" stroke="#12305F" stroke-width="6.5" fill="none" stroke-linecap="round"/></g>' +
      '<g id="' + p + 'bR"><path d="M-15 2 Q0 -6 15 2" stroke="#12305F" stroke-width="6.5" fill="none" stroke-linecap="round"/></g>' +
      '<path id="' + p + 'mo" d="" fill="#3A0F25" stroke="#12305F" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<ellipse id="' + p + 'tg" cx="100" cy="134" rx="10" ry="6.5" fill="#FF6F8E" clip-path="url(#' + p + 'MC)" opacity="0"/>' +
      '</g></g>' +
      hand(p, 'L') + hand(p, 'R') +
      '</svg>';
  }
  function eye(p, s, cx) {
    return '<g><ellipse cx="' + cx + '" cy="86" rx="18" ry="22" fill="url(#' + p + 'e)"/>' +
      '<g clip-path="url(#' + p + 'E' + s + ')">' +
      '<g id="' + p + 'p' + s + '"><circle cx="' + cx + '" cy="90" r="12.5" fill="url(#' + p + 'i)"/><circle cx="' + cx + '" cy="90" r="6.2" fill="#07142B"/>' +
      '<circle cx="' + (cx - 4.5) + '" cy="84.5" r="4.4" fill="#fff"/><circle cx="' + (cx + 4.5) + '" cy="95" r="2" fill="#fff" opacity=".9"/></g>' +
      '<rect id="' + p + 'l' + s + '" x="' + (cx - 26) + '" y="40" width="52" height="24" fill="url(#' + p + 'b)"/>' +
      '<rect id="' + p + 'q' + s + '" x="' + (cx - 26) + '" y="62" width="52" height="3" fill="#0F4DB0" opacity=".55"/></g></g>';
  }
  function hand(p, s) {
    return '<g id="' + p + 'h' + s + '"><ellipse cx="0" cy="0" rx="16" ry="14" fill="url(#' + p + 'g)" stroke="#B7C9E2" stroke-width="1.5"/>' +
      '<ellipse cx="' + (s === 'L' ? 12 : -12) + '" cy="-8" rx="6.5" ry="8" transform="rotate(' + (s === 'L' ? 28 : -28) + ' ' + (s === 'L' ? 12 : -12) + ' -8)" fill="url(#' + p + 'g)" stroke="#B7C9E2" stroke-width="1.5"/></g>';
  }

  SQ.mascot = function (host) {
    var p = 'ms' + (++uid) + '_';
    host.insertAdjacentHTML('afterbegin', '<div class="mas">' + svg(p) + '</div>');
    var box = host.querySelector('.mas'), $ = function (i) { return box.querySelector('#' + p + i); };
    var el = {
      sh: $('sh'), bd: $('bd'), fc: $('fc'), pL: $('pL'), pR: $('pR'), lL: $('lL'), lR: $('lR'), qL: $('qL'), qR: $('qR'),
      bL: $('bL'), bR: $('bR'), mo: $('mo'), mc: $('mc'), tg: $('tg'), hL: $('hL'), hR: $('hR'), aL: $('aL'), aR: $('aR'), cL: $('cL'), cR: $('cR')
    };
    var S = {
      lx: new Sp(0, 150, 16), ly: new Sp(0, 150, 16), tilt: new Sp(0, 120, 12), tx: new Sp(0, 260, 9),
      sy: new Sp(1, 240, 12), jy: new Sp(0, 210, 13),
      lidL: new Sp(0, 700, 38), lidR: new Sp(0, 700, 38),
      brY: new Sp(0, 200, 16), brR: new Sp(0, 200, 16), ps: new Sp(1, 200, 14), ch: new Sp(1, 200, 14),
      mw: new Sp(20, 220, 17), mt: new Sp(12, 220, 17), mb: new Sp(12, 220, 17),
      hLx: new Sp(22, 230, 15), hLy: new Sp(142, 230, 15), hRx: new Sp(178, 230, 15), hRy: new Sp(142, 230, 15), hs: new Sp(1, 230, 15)
    };
    var covered = false, peek = false, base = 0, tok = 0, timers = [], wob = 0, nextBlink = 1.2, nextSac = 2, last = 0, t0 = 0;
    function later(f, ms) { var id = setTimeout(f, ms); timers.push(id); return id; }
    function clearAll() { timers.forEach(clearTimeout); timers = []; }

    function mouth(w, t, b) { S.mw.set(w); S.mt.set(t); S.mb.set(b); }
    function lids(v) { base = v; if (!covered) { S.lidL.set(v); S.lidR.set(v); } }
    function brows(y, rl, rr) { S.brY.set(y); S.brR.set(rl); S.brR.rr = rr; }
    function rest() {
      S.hLx.set(22); S.hLy.set(142); S.hRx.set(178); S.hRy.set(142); S.hs.set(1);
    }
    function pose(kind) {
      if (kind === 'smile') { mouth(20, 12, 12); lids(0); brows(0, 0, 0); S.ps.set(1); S.ch.set(1); }
      if (kind === 'flat') { mouth(14, 3, 3); lids(0); brows(2, 0, 0); S.ps.set(1); S.ch.set(1); }
      if (kind === 'sad') { mouth(16, -14, -14); lids(.22); brows(4, -15, 15); S.ps.set(1.05); S.ch.set(.5); }
      if (kind === 'big') { mouth(25, 6, 46); lids(.2); brows(-8, 5, -5); S.ps.set(1.18); S.ch.set(1.3); }
    }
    pose('smile');

    function frame(ts) {
      if (!box.isConnected) return;
      var now = ts / 1000; if (!t0) t0 = now;
      var dt = Math.min(.033, now - (last || now)); last = now; var tt = now - t0;
      for (var n = 0; n < 2; n++) for (var k in S) S[k].step(dt / 2);
      /* رمش تلقائي بتوقّع (يغلق ثم يفتح) وحركات عين صغيرة */
      if (!RM) {
        if (tt > nextBlink && !covered) {
          nextBlink = tt + 2.4 + Math.random() * 3.2;
          S.lidL.set(1); S.lidR.set(1); later(function () { S.lidL.set(base); S.lidR.set(base); }, 95);
          if (Math.random() < .25) { later(function () { S.lidL.set(1); S.lidR.set(1); later(function () { S.lidL.set(base); S.lidR.set(base); }, 90); }, 260); }
        }
        if (tt > nextSac && !tracking) { nextSac = tt + 1.4 + Math.random() * 2.2; S.lx.set((Math.random() - .5) * .5); S.ly.set((Math.random() - .5) * .35); }
      }
      var br = RM ? 0 : Math.sin(tt * 2.1), bob = RM ? 0 : Math.sin(tt * 1.3);
      var sy = S.sy.x + br * .012, sx = 1 / Math.max(.8, sy) * (1 + (1 - S.sy.x) * .0) ;
      sx = 1 + (1 - sy) * .55;
      var jy = S.jy.x + bob * 2;
      el.bd.setAttribute('transform', 'translate(' + S.tx.x.toFixed(2) + ',' + jy.toFixed(2) + ') translate(100,204) rotate(' + S.tilt.x.toFixed(2) + ') scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ') translate(-100,-204)');
      var air = Math.max(0, -S.jy.x);
      el.sh.setAttribute('rx', (40 - air * .35).toFixed(1)); el.sh.setAttribute('opacity', (.16 - air * .002).toFixed(3));
      el.fc.setAttribute('transform', 'translate(' + (S.lx.x * 5).toFixed(2) + ',' + (S.ly.x * 3).toFixed(2) + ')');
      var px = 'translate(' + (S.lx.x * 5.5).toFixed(2) + ',' + (S.ly.x * 6).toFixed(2) + ') translate(0,0)';
      el.pL.setAttribute('transform', px + ' scale(' + S.ps.x.toFixed(3) + ')'); el.pR.setAttribute('transform', px + ' scale(' + S.ps.x.toFixed(3) + ')');
      /* scale حول مركز الحدقة */
      el.pL.style.transformOrigin = '74px 90px'; el.pR.style.transformOrigin = '126px 90px';
      var lc = Math.max(0, Math.min(1, S.lidL.x)), rc = Math.max(0, Math.min(1, S.lidR.x));
      el.lL.setAttribute('height', (24 + lc * 46).toFixed(1)); el.qL.setAttribute('y', (62 + lc * 46).toFixed(1));
      el.lR.setAttribute('height', (24 + rc * 46).toFixed(1)); el.qR.setAttribute('y', (62 + rc * 46).toFixed(1));
      el.qL.setAttribute('opacity', lc > .03 ? .55 : 0); el.qR.setAttribute('opacity', rc > .03 ? .55 : 0);
      el.bL.setAttribute('transform', 'translate(74,' + (54 + S.brY.x - lc * 2).toFixed(2) + ') rotate(' + S.brR.x.toFixed(2) + ')');
      el.bR.setAttribute('transform', 'translate(126,' + (54 + S.brY.x - rc * 2).toFixed(2) + ') rotate(' + (-S.brR.x).toFixed(2) + ')');
      var w = S.mw.x, y0 = 126, d = 'M' + (100 - w).toFixed(1) + ' ' + y0 + ' Q100 ' + (y0 + S.mt.x).toFixed(1) + ' ' + (100 + w).toFixed(1) + ' ' + y0 + ' Q100 ' + (y0 + S.mb.x).toFixed(1) + ' ' + (100 - w).toFixed(1) + ' ' + y0 + ' Z';
      el.mo.setAttribute('d', d); el.mc.setAttribute('d', d);
      var open = Math.max(0, Math.min(1, (S.mb.x - S.mt.x - 6) / 30));
      el.tg.setAttribute('opacity', open.toFixed(2)); el.tg.setAttribute('cy', (y0 + S.mb.x / 2 - 3).toFixed(1));
      el.cL.setAttribute('r', (13 * S.ch.x).toFixed(1)); el.cR.setAttribute('r', (13 * S.ch.x).toFixed(1));
      var hw = RM ? 0 : Math.sin(tt * 2.4) * 1.5, hs = S.hs.x, calm = covered ? 0 : 1;
      el.hL.setAttribute('transform', 'translate(' + S.hLx.x.toFixed(1) + ',' + (S.hLy.x + hw * calm).toFixed(1) + ') scale(' + hs.toFixed(3) + ')');
      el.hR.setAttribute('transform', 'translate(' + S.hRx.x.toFixed(1) + ',' + (S.hRy.x - hw * calm).toFixed(1) + ') scale(' + hs.toFixed(3) + ')');
      el.aL.setAttribute('x2', S.hLx.x.toFixed(1)); el.aL.setAttribute('y2', (S.hLy.x + hw * calm).toFixed(1));
      el.aR.setAttribute('x2', S.hRx.x.toFixed(1)); el.aR.setAttribute('y2', (S.hRy.x - hw * calm).toFixed(1));
      raf = requestAnimationFrame(frame);
    }
    var raf, tracking = false;
    raf = requestAnimationFrame(frame);

    function cancelAct() { tok++; clearAll(); S.sy.set(1); S.jy.set(0); }
    function applyHands() {
      if (!covered) { rest(); return; }
      S.hs.set(1.35);
      S.hRx.set(126); S.hRy.set(92);
      if (peek) { S.hLx.set(60); S.hLy.set(58); } else { S.hLx.set(74); S.hLy.set(92); }
    }
    var api = {
      track: function (input) {
        tracking = true;
        var p2 = Math.max(0, Math.min(1, input.value.length / 14));
        S.lx.set(-.9 + 1.8 * p2); S.ly.set(.55); S.tilt.set((-.9 + 1.8 * p2) * 3);
        if (!covered) pose('smile');
      },
      idle: function () { tracking = false; S.lx.set(0); S.ly.set(0); S.tilt.set(0); if (!covered) pose('smile'); },
      cover: function (on, withPeek) {
        cancelAct(); covered = !!on; peek = !!withPeek; applyHands();
        if (on) {
          tracking = false; S.tilt.set(0);
          if (peek) { S.lx.set(.2); S.ly.set(.5); pose('smile'); mouth(13, 8, 14); lids(.1); S.lidR.set(.1); }
          else { S.lx.set(0); S.ly.set(0); pose('flat'); S.lidL.set(.15); S.lidR.set(.15); }
        } else { pose('smile'); S.lidL.set(0); S.lidR.set(0); }
      },
      sad: function () {
        cancelAct(); var me = tok; tracking = false; if (covered) { covered = false; applyHands(); }
        pose('sad'); S.lx.set(0); S.ly.set(.9); S.sy.set(.95);
        S.tx.v = 420; S.tilt.v = -90;
        later(function () { if (me === tok) { S.tx.v = -330; S.tilt.v = 70; } }, 170);
        later(function () { if (me === tok) { S.tx.v = 240; S.tilt.v = -45; } }, 330);
        later(function () { if (me !== tok) return; S.sy.set(1); pose('smile'); S.ly.set(0); }, 1900);
      },
      happy: function () {
        cancelAct(); var me = tok; tracking = false; if (covered) { covered = false; applyHands(); }
        pose('big'); S.lx.set(0); S.ly.set(-.4);
        S.sy.set(.82);                                  /* توقّع: انحناء */
        later(function () { if (me !== tok) return; S.sy.set(1.14); S.jy.set(-30); S.tilt.set(-5); }, 130);  /* قفز */
        later(function () { if (me !== tok) return; S.jy.set(0); S.sy.set(.88); S.tilt.set(4); }, 420);       /* هبوط */
        later(function () { if (me !== tok) return; S.sy.set(1); S.tilt.set(0); }, 560);
        later(function () { if (me !== tok) return; S.hLx.set(14); S.hLy.set(100); S.hRx.set(186); S.hRy.set(100); }, 200);  /* ترحيب بالأيدي */
        later(function () { if (me === tok) rest(); }, 1100);
      }
    };

    function isPw(e) { return e.matches && e.matches('.pw-w input'); }
    function isEyeOn() { var i = host.querySelector('.pw-w input'); return !!(i && i.type === 'text'); }
    host.addEventListener('focusin', function (e) {
      var t = e.target; if (!t || t.tagName !== 'INPUT') return;
      if (isPw(t)) api.cover(true, isEyeOn()); else { api.cover(false); api.track(t); }
    });
    host.addEventListener('input', function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && !isPw(t)) api.track(t); });
    host.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (a && a.closest && a.closest('[data-eye]')) return; if (!a || a.tagName !== 'INPUT' || !host.contains(a)) { api.cover(false); api.idle(); } }, 60); });
    host.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-eye]')) setTimeout(function () { var on = isEyeOn(); covered = true; api.cover(true, on); }, 20); });
    return api;
  };
})();
