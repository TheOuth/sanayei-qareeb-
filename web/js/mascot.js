/* «دبّوس قريب»: شخصية أصلية على شكل دبوس الموقع تتفاعل مع المستخدم في شاشات الدخول.
   - عيناها تتبعان الكتابة في الحقول النصية
   - تغطي عينيها عند كتابة كلمة السر، وتنظر من بين أصابعها عند إظهارها
   - تحزن عند الخطأ وتفرح عند النجاح
   SVG + CSS فقط (بلا مكتبات)، وتحترم prefers-reduced-motion. */
(function () {
  var SQ = window.SQ, U = SQ.ui;
  var css = '.mas{display:flex;justify-content:center;margin:2px 0 8px;height:128px;pointer-events:none}' +
    '.mas svg{height:128px;width:auto;overflow:visible}' +
    '.mas .pu{transition:transform .22s ease-out}' +
    '.mas .hd{transition:transform .35s cubic-bezier(.3,1.6,.5,1);transform-origin:80px 150px}' +
    '.mas .hn{transition:transform .32s cubic-bezier(.3,1.4,.5,1)}' +
    '.mas .lid{transition:transform .12s ease-in}' +
    '.mas .mo{transition:d .25s ease}' +
    '.mas.blink .lid{animation:masB 4.6s infinite}' +
    '@keyframes masB{0%,94%,100%{transform:scaleY(0)}96%,98%{transform:scaleY(1)}}' +
    '.mas.sad .hd{animation:masS .5s}' +
    '@keyframes masS{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}' +
    '.mas.happy .hd{animation:masH .6s}' +
    '@keyframes masH{0%,100%{transform:translateY(0)}40%{transform:translateY(-12px)}}' +
    '@media (prefers-reduced-motion:reduce){.mas *{transition:none!important;animation:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var SMILE = 'M66 92 Q80 104 94 92', FLAT = 'M68 96 Q80 98 92 96', SAD = 'M68 100 Q80 90 92 100', BIG = 'M62 88 Q80 112 98 88';
  function svg() {
    return '<svg viewBox="0 0 160 170" aria-hidden="true">' +
      '<ellipse cx="80" cy="162" rx="26" ry="5" fill="#0B3A6B" opacity=".12"/>' +
      '<g class="hd">' +
      '<path d="M80 154 C80 154 22 104 22 68 A58 58 0 1 1 138 68 C138 104 80 154 80 154 Z" fill="#2B8CF0"/>' +
      '<path d="M40 52 A44 44 0 0 1 82 24" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="56" cy="68" r="15" fill="#fff"/><circle cx="104" cy="68" r="15" fill="#fff"/>' +
      '<g class="pu" id="masPL"><circle cx="56" cy="70" r="7" fill="#0B2A4A"/><circle cx="58.5" cy="67.5" r="2.2" fill="#fff"/></g>' +
      '<g class="pu" id="masPR"><circle cx="104" cy="70" r="7" fill="#0B2A4A"/><circle cx="106.5" cy="67.5" r="2.2" fill="#fff"/></g>' +
      '<rect class="lid" x="41" y="53" width="30" height="30" rx="15" fill="#2B8CF0" style="transform-origin:56px 53px;transform:scaleY(0)"/>' +
      '<rect class="lid" x="89" y="53" width="30" height="30" rx="15" fill="#2B8CF0" style="transform-origin:104px 53px;transform:scaleY(0)"/>' +
      '<circle cx="42" cy="90" r="6" fill="#FF8FA3" opacity=".45"/><circle cx="118" cy="90" r="6" fill="#FF8FA3" opacity=".45"/>' +
      '<path class="mo" id="masMo" d="' + SMILE + '" stroke="#0B2A4A" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<g class="hn" id="masHL" style="transform:translate(-16px,8px)"><ellipse cx="40" cy="96" rx="15" ry="11" fill="#1F78DB"/><ellipse cx="40" cy="96" rx="15" ry="11" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/></g>' +
      '<g class="hn" id="masHR" style="transform:translate(16px,8px)"><ellipse cx="120" cy="96" rx="15" ry="11" fill="#1F78DB"/><ellipse cx="120" cy="96" rx="15" ry="11" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/></g>' +
      '</g></svg>';
  }

  SQ.mascot = function (host) {
    host.insertAdjacentHTML('afterbegin', '<div class="mas blink">' + svg() + '</div>');
    var box = host.querySelector('.mas'), $ = function (i) { return box.querySelector('#' + i); };
    var pl = $('masPL'), pr = $('masPR'), mo = $('masMo'), hl = $('masHL'), hr = $('masHR'), covered = false, peek = false, t1;
    function look(x, y) { var tx = 'translate(' + (x * 8).toFixed(1) + 'px,' + (y * 5).toFixed(1) + 'px)'; pl.style.transform = tx; pr.style.transform = tx; }
    function hands() {
      if (covered) {
        hl.style.transform = peek ? 'translate(6px,-40px)' : 'translate(16px,-28px)';
        hr.style.transform = 'translate(-16px,-28px)';
      } else { hl.style.transform = 'translate(-16px,8px)'; hr.style.transform = 'translate(16px,8px)'; }
    }
    function mouth(d) { mo.setAttribute('d', d); }
    var api = {
      track: function (input) {
        var len = input.value.length, max = 14, p = Math.max(0, Math.min(1, len / max));
        look(-1 + 2 * p, 0.7); mouth(SMILE);
      },
      idle: function () { look(0, 0); if (!covered) mouth(SMILE); },
      cover: function (on, withPeek) { covered = !!on; peek = !!withPeek; hands(); if (on) { look(0, 0); mouth(FLAT); } else mouth(SMILE); },
      sad: function () { box.classList.remove('sad', 'happy'); void box.offsetWidth; box.classList.add('sad'); mouth(SAD); look(0, 1); clearTimeout(t1); t1 = setTimeout(function () { box.classList.remove('sad'); mouth(SMILE); look(0, 0); }, 1800); },
      happy: function () { box.classList.remove('sad', 'happy'); void box.offsetWidth; box.classList.add('happy'); mouth(BIG); look(0, -0.5); }
    };
    // ربط تلقائي بحقول النموذج داخل المضيف
    function isPw(e) { return e.matches && e.matches('.pw-w input'); }
    function isEyeOn() { var i = host.querySelector('.pw-w input'); return !!(i && i.type === 'text'); }
    host.addEventListener('focusin', function (e) {
      var t = e.target; if (!t || t.tagName !== 'INPUT') return;
      if (isPw(t)) api.cover(true, isEyeOn()); else { api.cover(false); api.track(t); }
    });
    host.addEventListener('input', function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && !isPw(t)) api.track(t); });
    host.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (a && a.closest && a.closest('[data-eye]')) return; if (!a || a.tagName !== 'INPUT' || !host.contains(a)) { api.cover(false); api.idle(); } }, 60); });
    host.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-eye]')) setTimeout(function () { covered = true; peek = isEyeOn(); hands(); }, 20); });
    return api;
  };
})();
