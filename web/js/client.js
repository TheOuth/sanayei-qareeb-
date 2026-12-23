/* قريب (الويب الخفيف): شاشات الزبون — الرئيسية، قائمة الخدمة، ملف مقدم الخدمة، طلباتي. نقل أمين من home.dart / list.dart / provider.dart / requests.dart
   ويصدّر SQ.ui.providerCard(p, svc?) و SQ.ui.providerGridCard(p). */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, M = SQ.meta, esc = SQ.esc, on = U.on, icon = U.icon, $ = U.$, IC = U.icons;

  /* أيقونات إضافية */
  IC.hourglass = '<path d="M6 2h12M6 22h12M7 2v4a5 5 0 0 0 2 4l3 2-3 2a5 5 0 0 0-2 4v4M17 2v4a5 5 0 0 1-2 4l-3 2 3 2a5 5 0 0 1 2 4v4"/>';
  IC.receipt = '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2z"/><path d="M8 8h8M8 12h8"/>';
  IC.block = '<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/>';
  IC.timerOff = '<circle cx="12" cy="13" r="8"/><path d="M12 9v4M9 2h6M3 3l18 18"/>';
  IC.eventBusy = '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M10 14l4 4M14 14l-4 4"/>';
  IC.swap = '<path d="M7 16V4M3 8l4-4 4 4M17 8v12M21 16l-4 4-4-4"/>';
  IC.handshake = '<path d="M2 12l4-4 4 2 4-2 4 4M6 8v8l4 3 2-2M18 12v4l-4 3-2-2M9 14l3 3"/>';
  IC.fiberNew = '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 15V9l3 6V9M12 9h3M12 12h2M12 15h3"/>';

  U.css('client',
    '.hero{background:linear-gradient(to bottom left,#0F3A68,#2B8CF0);border-radius:0 0 28px 28px;padding:10px 16px 20px;color:#fff}' +
    '.hero-r{display:flex;align-items:center;gap:10px}' +
    '.hm{width:42px;height:42px;border:0;border-radius:12px;background:rgba(255,255,255,.24);display:grid;place-items:center;cursor:pointer;flex:none}' +
    '.hlogo{padding:2px;background:#fff;border-radius:12px;display:grid;flex:none}.hlogo img{border-radius:10px;display:block}' +
    '.htitle{flex:1;min-width:0;font-size:20px;font-weight:700}' +
    '.hacts{display:flex;align-items:center;gap:10px}' +
    '.hq,.hb{position:relative;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.24);border:1px solid rgba(255,255,255,.7);display:grid;place-items:center;cursor:pointer}.hb{background:none;border:0}' +
    '.hq-b{position:absolute;top:-4px;right:-4px;padding:1px 6px;border-radius:10px;background:var(--red);border:1.5px solid #fff;color:#fff;font-size:11px;font-weight:800;line-height:1.3}' +
    '.hq-p{position:absolute;top:0;right:0;width:11px;height:11px;border-radius:50%;background:#FFB020;border:1.5px solid #fff}' +
    '.hav{padding:2px;border:0;border-radius:50%;background:#fff;cursor:pointer;display:grid}' +
    '.hlogin{height:38px;padding:0 12px;border:0;border-radius:19px;background:#fff;color:var(--blue);font-weight:800;font-size:13px;display:flex;align-items:center;gap:4px;cursor:pointer}' +
    '.hh{font-size:19px;font-weight:800;margin:14px 0 12px}' +
    '.hs{display:flex;align-items:center;background:#fff;border-radius:16px;box-shadow:0 3px 8px rgba(0,0,0,.12);color:var(--ink)}' +
    '.hs>.ic{margin-inline-start:12px;color:#5B6F86}' +
    '.hs input[type=text]{flex:1;min-width:0;border:0;box-shadow:none;background:none;border-radius:0;min-height:52px;padding:0 10px;font-size:15px}' +
    '.hs-x{border:0;background:none;width:40px;height:40px;display:grid;place-items:center;cursor:pointer;color:#5B6F86;margin-inline-end:4px}' +
    '.hs-d{width:1px;height:34px;background:var(--hair);flex:none}' +
    '.hs-l{display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 12px;border:0;background:none;cursor:pointer;border-radius:16px 0 0 16px;flex:none}.hs-l small{font-size:9.5px;color:var(--mute);line-height:1.2}' +
    '.htabs{margin:14px 16px 0;padding:4px;background:#fff;border:1px solid var(--hair);border-radius:16px;display:flex}' +
    '.htab{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:11px 0;border:0;border-radius:12px;background:none;color:var(--mute);font-weight:700;cursor:pointer;transition:background .18s}.htab.on{background:var(--blue);color:#fff}' +
    '.hsec{display:flex;align-items:center;gap:6px;padding:18px 16px 8px;font-size:16px;font-weight:700}.hsec span:first-child{font-size:18px}' +
    '.sg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:0 16px}' +
    '.st{position:relative;aspect-ratio:.95;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:6px;background:#fff;border:1px solid var(--hair);border-radius:16px;cursor:pointer;min-width:0;color:var(--ink)}.st:active{background:#f6faff}' +
    '.st-i{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:22px;flex:none}' +
    '.st-n{font-size:12px;font-weight:600;text-align:center;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%}' +
    '.st-t{position:absolute;top:4px;right:4px;padding:2px 6px;border-radius:8px;background:#FF8A00;color:#fff;font-size:9.5px;font-weight:700}' +
    '.stl{display:flex;align-items:center;gap:16px;min-height:56px;padding:8px 16px;background:#fff;border:1px solid var(--hair);border-radius:16px;cursor:pointer;margin-bottom:8px}.stl:active{background:#f6faff}.stl b{flex:1;font-weight:600;font-size:16px}' +
    '.stl-i{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:20px;flex:none}' +
    '.ppb{display:block;margin:22px 16px 8px;padding:18px;border-radius:20px;background:linear-gradient(to bottom left,#0C3076,#123F95);box-shadow:0 6px 14px rgba(12,48,118,.25);text-align:center;color:#fff}.ppb img{height:44px;display:block;margin:0 auto}.ppb b{display:block;margin-top:12px;font-size:15.5px;font-weight:800}.ppb small{display:block;margin-top:4px;color:#FFA733;font-size:13px;font-weight:600}.ppb span{display:inline-flex;align-items:center;gap:6px;margin-top:14px;padding:10px 22px;border-radius:999px;background:#FF8A00;font-size:13.5px;font-weight:700}' +
    /* بطاقات مقدمي الخدمة */
    '.pc{gap:10px;margin-bottom:8px;align-items:center}.pc-a{width:74px;display:flex;flex-direction:column;align-items:center;gap:4px;flex:none}.pc-a .seen{font-size:10px;max-width:74px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pc-m{min-width:0}.pc-n{font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.pc-s{color:var(--mute);font-size:13px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pc-w{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;margin-top:4px}.pc-x{font-size:12px;color:var(--mute)}' +
    '.pc-st{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;text-align:center;flex:none;max-width:70px}.pc-st span{color:var(--mute)}.pc-st.on span{color:var(--green)}' +
    '.pc-d,.gc-d{width:10px;height:10px;border-radius:50%;background:#9E9E9E}.pc-d.on,.gc-d.on{background:var(--green)}' +
    '.gg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(172px,auto);gap:8px}' +
    '.gc{min-height:172px;padding:8px 4px 6px;background:#fff;border:1px solid var(--hair);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;min-width:0}.gc:active{background:#f6faff}' +
    '.gc-av{position:relative;display:grid}.gc-d{position:absolute;bottom:1px;left:1px;width:15px;height:15px;border:2px solid #fff}.gc-star{display:inline-flex;align-items:center;gap:2px;font-size:11.5px;font-weight:700}.gc-r{min-height:16px}.gc-v .vw{font-size:10.5px;gap:2px}.gc-v{font-size:10.5px}' +
    '.gc .seen{margin-top:3px;white-space:nowrap}.gc-n{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:5px;max-width:100%}.gc-n b{font-size:12px;font-weight:700;line-height:1.35;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-width:0;text-align:center}.gc-n{align-items:center}' +
    '.gc-s{margin-top:2px;color:var(--mute);font-size:12px;line-height:1.4;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;max-width:100%}.gc-r{margin-top:6px}.gc-q{margin-top:4px}.gc-t{margin-top:2px;font-size:11px;color:var(--mute)}.gc-t.on{color:var(--green)}' +
    /* القائمة وطلباتي */
    '.lloc{display:flex;align-items:center;gap:4px;width:100%;border:0;background:none;padding:0;cursor:pointer;color:var(--blue);font-weight:600;margin-bottom:10px}.lloc small{margin-inline-start:auto;color:var(--mute);font-size:12px;font-weight:400}' +
    '.lnoloc{text-align:center;padding:48px 20px;max-width:460px;margin:0 auto}.lnoloc p{font-size:22px;font-weight:800;line-height:1.45;margin:14px 0 6px}.lnoloc small{display:block;font-size:15px;color:var(--mute);margin-bottom:20px}.lnoloc .btn{width:100%;height:52px;font-size:17px;font-weight:800}' +
    '.rq{display:block;padding:14px;background:#fff;border:1.4px solid #F59E0B;border-radius:16px;cursor:pointer;margin-bottom:8px}.rq.rc{border-color:var(--green)}' +
    '.rq-h{display:flex;align-items:center;gap:8px}.rq-h b{flex:1;min-width:0;font-weight:700;font-size:16px}.rq-s{margin-top:4px;color:var(--mute);font-size:13px}.rq-a{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin-top:10px}' +
    '.tg{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:10px;font-size:12px;font-weight:700;flex:none}' +
    '.rq-a .btn{min-height:38px;width:auto;padding:0 16px;font-size:14px}.rq-a .btn-t{padding:8px 12px}' +
    '.seg{display:flex;gap:8px;margin-bottom:8px}.seg button{flex:1;padding:10px 0;border:1px solid var(--hair);border-radius:12px;background:none;color:var(--mute);font-weight:700;cursor:pointer}' +
    '.rt-s{display:flex;justify-content:center;gap:0;margin:2px 0}.rt-s button{border:0;background:none;padding:4px;cursor:pointer;line-height:0}' +
    /* ملف مقدم الخدمة */
    '.gl{position:relative;border-radius:18px;overflow:hidden;background:#000;aspect-ratio:4/3;max-height:420px}.gl img{width:100%;height:100%;object-fit:contain;display:block}.gl-a{position:absolute;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;border:0;background:rgba(0,0,0,.4);display:grid;place-items:center;cursor:pointer}.gl-r{right:8px}.gl-l{left:8px}.gl-t{font-weight:800;margin:6px 0 10px}.gl-n{width:max-content;margin:10px auto 0;padding:2px 10px;border-radius:10px;background:var(--hair);font-size:12px;font-weight:700;color:var(--mute)}.gl-c{text-align:center;line-height:1.7;color:#3B4A5A;margin:8px 0}' +
    '.bnr{position:relative;margin:14px 16px 0;aspect-ratio:3/1;border-radius:16px;overflow:hidden;background:var(--hair)}.bnr img{width:100%;height:100%;object-fit:cover;display:block}.bnr-a{position:absolute;top:50%;transform:translateY(-50%);width:28px;height:28px;border-radius:50%;border:0;background:rgba(0,0,0,.32);display:grid;place-items:center;cursor:pointer;padding:0}.bnr-l0{position:absolute;inset:0;z-index:1}.bnr-a,.bnr-d{z-index:2}.bnr-r{right:6px}.bnr-l{left:6px}.bnr-d{position:absolute;bottom:5px;left:0;right:0;display:flex;justify-content:center;gap:4px}.bnr-d i{width:5px;height:5px;border-radius:3px;background:rgba(255,255,255,.55)}.bnr-d i.on{width:12px;background:#fff}@media(min-width:820px){.bnr{max-width:1100px;margin-inline:auto}}' +
    '.pv{padding:16px}.pv .seen{font-size:12px}' +
    '.pban{display:flex;align-items:center;gap:8px;padding:10px 16px;font-weight:700;cursor:pointer;width:100%;border:0;text-align:start}' +
    '.pbot{position:fixed;bottom:0;left:0;right:0;max-width:760px;margin:0 auto;padding:12px;z-index:20}.pbot .btn{min-height:50px}.pbot .btn[disabled]{background:#c9d3df;border-color:#c9d3df;opacity:1;color:#fff}' +
    '.pi{display:flex;align-items:center;gap:6px;margin-bottom:4px;font-size:13px;font-weight:700}' +
    '.pjc{display:inline-flex;align-items:center;gap:6px;padding:5px 10px}' +
    '.pbio{margin-top:8px;padding:12px;background:#fff;border:1px solid var(--hair);border-radius:16px;line-height:1.7;color:#3B4A5A;font-size:13.5px}' +
    '.pnote{display:flex;align-items:center;gap:8px;margin-top:12px;padding:12px;border-radius:14px;background:#FFE9E9;color:var(--red);font-weight:700}' +
    '.poff{display:flex;align-items:center;gap:8px;margin-top:12px;padding:8px 12px;border-radius:12px;background:#FFF4DC;border:1px solid #F3D08A;color:#7A3E00;line-height:1.4;font-size:12.5px;font-weight:600}' +
    '.pst{display:flex;align-items:flex-start;gap:8px;margin-top:12px}.pst>div{flex:1;min-width:0;padding:12px 6px;background:#fff;border:1px solid var(--hair);border-radius:18px;text-align:center}.pst .top{height:54px;display:flex;align-items:center;justify-content:center}.pst b{display:block;margin-top:6px;font-size:13px;font-weight:800}.pst small{display:block;color:var(--mute);font-size:11px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.ptabs{display:flex;margin-top:14px;padding:4px;background:#E9F2FD;border-radius:16px}.ptabs button{flex:1;padding:10px 0;border:0;border-radius:12px;background:none;color:var(--mute);font-weight:800;font-size:13.5px;cursor:pointer;transition:background .18s}.ptabs button.on{background:var(--blue);color:#fff}' +
    '.ph{font-weight:800;font-size:16px;margin-bottom:8px}' +
    '.psk{display:flex;align-items:center;gap:12px;margin-bottom:8px;padding:12px;background:#fff;border:1px solid var(--hair);border-radius:16px}.psk-i{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:22px;flex:none}.psk-m{flex:1;min-width:0}.psk-m b{display:block;font-weight:800;font-size:14.5px;margin-bottom:6px}.psk-bar{height:6px;border-radius:6px;overflow:hidden}.psk-bar i{display:block;height:100%;border-radius:6px}.psk-n{text-align:center;flex:none}.psk-n b{display:block;font-size:22px;font-weight:800;line-height:1.3}.psk-n small{font-size:11px;color:var(--mute)}' +
    '.hg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.hi{aspect-ratio:.92;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px;background:#fff;border:1px solid;border-radius:14px;min-width:0}.hi>span{font-size:22px;line-height:1.3}.hi>b{font-size:12px;font-weight:700;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hi>i{display:inline-flex;align-items:center;gap:3px;margin-top:4px;padding:2px 7px;border-radius:10px;font-size:10.5px;font-weight:700;font-style:normal}.hi>small{margin-top:3px;font-size:10px;color:var(--mute)}' +
    '.rv{margin-bottom:8px;padding:12px;background:#fff;border:1px solid var(--hair);border-radius:16px}.rv-h{display:flex;align-items:center;gap:2px}.rv-h .tg{margin-inline-start:auto;padding:0;background:none;gap:4px}.rv p{margin:8px 0 0;line-height:1.6}.rv small{display:block;margin-top:6px;font-size:11px;color:var(--mute)}' +
    '.kvp{display:flex;justify-content:space-between;gap:12px;padding:8px}.kvp span{color:var(--mute)}.kvp b{font-weight:600}' +
    '.lt{display:block;width:100%;padding:14px 16px;border:0;background:none;text-align:start;font-size:16px;cursor:pointer}.lt:active{background:var(--soft)}.sh-t{padding:10px 16px 8px;font-weight:700;font-size:16px}'
  );

  /* ---------- دوال مساعدة ---------- */
  function tint(c, a) { c = String(c || '#5B6F86'); if (c.length !== 7) return c; var h = Math.round(a * 255).toString(16); return c + (h.length < 2 ? '0' + h : h); }
  function dm(ts) { var d = new Date(+ts); return d.getDate() + '/' + (d.getMonth() + 1); }
  function ymd(ts) { var d = new Date(+ts), z = function (n) { return n < 10 ? '0' + n : '' + n; }; return d.getFullYear() + '/' + z(d.getMonth() + 1) + '/' + z(d.getDate()); }
  function rc(v) { return v == null ? '#5B6F86' : v >= 80 ? '#1A7F4B' : v >= 50 ? '#B45309' : '#B42318'; }
  function ring(pct, col, size) {
    var st = size / 9, r = (size - st) / 2, c = 2 * Math.PI * r, h = size / 2;
    return '<span class="rr" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><circle cx="' + h + '" cy="' + h + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-opacity=".15" stroke-width="' + st + '"/>' +
      (pct == null ? '' : '<circle cx="' + h + '" cy="' + h + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + st + '" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100) + ' ' + c + '"/>') + '</svg><b style="white-space:nowrap;letter-spacing:-.3px;font-size:' + (size * .25) + 'px;color:' + col + '">' + (pct == null ? '—' : pct + '%') + '</b></span>';
  }
  function statusText(p) { return p.available === true ? 'متاح' : (p.off === 'hours' ? 'خارج وقت العمل' : 'غير متاح الآن'); }
  function svcNames(p, n) { return (p.services || []).map(function (e) { return M.serviceName(String(e)); }).slice(0, n).join('، '); }
  /* شارة الثقة داخل بطاقة قابلة للضغط: نمنع انتقال البطاقة ونفتح النافذة (app.js ينفّذ data-go قبل data-trust) */
  function guardTrust(el) {
    el.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-trust]') : null; if (!t) return;
      e.stopPropagation();
    });
  }
  function goUrl(path, q, u) { var t = []; if (q) t.push('s=' + encodeURIComponent(q)); if (u) t.push('u=' + encodeURIComponent(u)); return '/p/' + encodeURIComponent(path) + (t.length ? '?' + t.join('&') : ''); }

  /* ---------- بطاقة مقدم الخدمة (قائمة) ---------- */
  U.providerCard = function (p, svc) {
    U.reg(p); var d = U.distOf(p), av = p.available === true;
    return '<div class="pc" role="link" data-go="' + esc(goUrl(p.id, svc, p.username)) + '"><div class="pc-a">' + U.avatar(p.photo, p.name || '', 60) + U.seenLabel(p) + '</div>' +
      '<div class="pc-m grow"><div class="row" style="gap:6px"><b class="pc-n">' + esc(SQ.shortName(p.name)) + '</b>' + U.tierBadge(p) + '</div><div class="pc-s">' + esc(svcNames(p, 3)) + '</div>' +
      '<div class="pc-w">' + U.stars(p) + (p.city_id && M.cityName(p.city_id) ? '<span class="pc-x">📍 ' + esc(M.cityName(p.city_id)) + '</span>' : '') + (p.age != null ? '<span class="pc-x">' + esc(p.age) + ' سنة</span>' : '') + U.reply(p, 30) + U.views(p) + '</div></div>' +
      '<div class="pc-st' + (av ? ' on' : '') + '"><i class="pc-d' + (av ? ' on' : '') + '"></i><span>' + statusText(p) + '</span></div></div>';
  };
  /* ---------- بطاقة مقدم الخدمة (شبكة) ---------- */
  U.providerGridCard = function (p) {
    U.reg(p); var d = U.distOf(p), av = p.available === true, sv = p.services || [], first = sv.length ? M.serviceName(String(sv[0])) : '', more = sv.length > 1 ? ' +' + (sv.length - 1) : '', n = +p.rating_n || 0;
    return '<div class="gc" role="link" data-go="' + esc(goUrl(p.id, null, p.username)) + '"><div class="gc-av">' + U.avatar(p.photo, p.name || '', 62) + '<i class="gc-d' + (av ? ' on' : '') + '"></i></div>' +
      '<div class="gc-n"><b>' + esc(SQ.shortName(p.name)) + '</b>' + U.tierBadge(p, 14) + '</div><div class="gc-s">' + esc(first + more) + '</div>' +
      '<div class="gc-r">' + (p.rating != null && n > 0 ? '<span class="gc-star"><i style="color:#F5A623;font-style:normal">★</i>' + (+p.rating).toFixed(1) + '</span>' : '') + '</div>' +
      (p.city_id && M.cityName(p.city_id) ? '<div class="gc-km">📍 ' + esc(M.cityName(p.city_id)) + '</div>' : '') + (+p.views > 0 ? '<div class="gc-v">' + U.views(p) + '</div>' : '') + '</div>';
  };

  /* =====================================================================
     الرئيسية
     ===================================================================== */
  var firstHome = true;
  SQ.screens.home = function (el, params, ctx) {
    ctx.bar({ hide: true }); ctx.flush(true);
    var skipInit = firstHome; firstHome = false;
    var bnTimer = null, loc = S.loc, tab = 0, query = '', featured = null, hasMore = false, loadingMore = false, err = null, dead = false, sortK = '';
    var cached = S.cacheGet('featured', 30); if (cached && Array.isArray(cached)) featured = cached;

    el.innerHTML = '<div class="hero"><div class="hero-t"><div class="hh">اطلب الخدمة من أقرب مقدم خدمة ليك</div><p class="hsub">سباكة وكهرباء وتكييف وصيانة وأكثر، في كل ولايات السودان. اختر الخدمة وسنعرض لك الأقرب.</p></div>' +
      '<div class="hs">' + icon('search', 24) + '<input type="text" id="hQ" placeholder="ابحث: سباك، كهربائي، تكييف…" autocomplete="off" enterkeyhint="search"><button type="button" class="hs-x" id="hQx" style="display:none" aria-label="مسح">' + icon('x', 22) + '</button><span class="hs-d"></span>' +
      '<button type="button" class="hs-l" data-loc>' + icon(loc && loc.gps === true ? 'gps' : 'pin', 24, '#2B8CF0') + '<small>اختيار موقعي</small></button></div></div><div id="hAct"></div><div id="hBn"></div>' + U.seasonCard() + '<div class="htabs" id="hT"></div><div id="hB"></div>' +
      '<a class="ppb" href="/" data-sabil><img src="img/sabil-logo.png" alt="سبيل" height="44"><b>أحد خدمات منصة سبيل</b><small>طرق أكثر لحياة أسهل</small><span>زيارة سبيل ' + icon('arrowLeft', 17, '#fff') + '</span></a><div style="height:30px"></div>';

    /* شريط الخدمات الجارية: ثابت حتى تنتهي كل الطلبات */
    function actBar() {
      var box = $('#hAct', el); if (!box) return;
      var a = S.reqActive || [0, 0], acc = a[0], pend = a[1], hot = acc > 0, col = hot ? '#1FA463' : '#2B8CF0';
      if (acc + pend === 0) { box.innerHTML = ''; return; }
      var ttl = hot ? (acc === 1 ? 'لديك خدمة قيد التنفيذ' : 'لديك ' + acc + ' خدمات قيد التنفيذ') : (pend === 1 ? 'طلب بانتظار رد مقدم الخدمة' : pend + ' طلبات بانتظار الرد'),
        sub = hot ? (pend > 0 ? 'و' + pend + ' بانتظار الرد. اضغط للتواصل وإنهاء الطلب' : 'اضغط للتواصل مع مقدم الخدمة وإنهاء الطلب') : 'نبلغك فور قبول طلبك';
      box.innerHTML = '<a href="/requests" data-go="/requests" style="display:flex;align-items:center;gap:12px;margin:12px 16px 0;padding:12px;border-radius:16px;background:' + col + '1A;border:1.5px solid ' + col + '8C;color:inherit;text-decoration:none"><span style="width:42px;height:42px;border-radius:50%;background:' + col + ';color:#fff;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center">' + (hot ? acc : pend) + '</span><span class="grow" style="flex:1"><b style="display:block;font-size:15px">' + ttl + '</b><small style="color:#6B7C93">' + sub + '</small></span></a>';
    }
    actBar(); var actT = setInterval(function () { if (dead) return clearInterval(actT); actBar(); }, 3000);

    /* بنر إعلاني: صور بلا نص من لوحة المدير، تحريك تلقائي وأزرار يمين/يسار، والتحريك اليدوي يوقف التلقائي */
    (function banner() {
      var box = $('#hBn', el), imgs = [], urls = [], i = 0, paused = 0, tm = null;
      function draw() {
        if (!imgs.length) { box.innerHTML = ''; return; }
        var u = urls[i]; box.innerHTML = '<div class="bnr">' + (u ? '<a class="bnr-l0" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer sponsored" aria-label="فتح الإعلان"></a>' : '') + '<img id="bnI" alt="">' + (imgs.length > 1 ? '<button type="button" class="bnr-a bnr-r" data-bn="-1" aria-label="السابق">' + icon('chevR', 20, '#fff') + '</button><button type="button" class="bnr-a bnr-l" data-bn="1" aria-label="التالي">' + icon('chevL', 20, '#fff') + '</button><div class="bnr-d">' + imgs.map(function (x, k) { return '<i' + (k === i ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' : '') + '</div>';
        $('#bnI', el).src = imgs[i];
      }
      function step(d) { i = (i + d + imgs.length) % imgs.length; draw(); }
      function set(l) { var ok = (Array.isArray(l) ? l : []).filter(function (x) { return /^data:image\//.test(String(x && x.img || '')); }); imgs = ok.map(function (x) { return String(x.img); }); urls = ok.map(function (x) { return /^https:\/\/\S+$/i.test(String(x.url || '')) ? String(x.url) : ''; }); if (i >= imgs.length) i = 0; draw(); }
      var c = S.cacheGet('banners'); if (c) set(c);
      SQ.rpc('list_banners', { p_for: 'web' }).then(function (r) { S.cachePut('banners', r); if (!dead) set(r); }).catch(function () { });
      on(el, 'click', '[data-bn]', function (e, b) { paused = Date.now() + 25000; step(+b.getAttribute('data-bn')); });
      tm = setInterval(function () { if (dead || imgs.length < 2 || Date.now() < paused) return; step(1); }, 5000);
      bnTimer = tm;
    })();
    var qEl = $('#hQ', el), qx = $('#hQx', el);

    function renderTabs() {
      function t(i, label, ic) { return '<button type="button" class="htab' + (tab === i ? ' on' : '') + '" data-tab="' + i + '">' + icon(ic, 18, tab === i ? '#fff' : '#5B6F86') + label + '</button>'; }
      $('#hT', el).innerHTML = t(0, 'الخدمات', 'tool') + t(1, 'مقدمو الخدمات', 'user');
      qEl.placeholder = tab === 0 ? 'ابحث: سباك، كهربائي، تكييف…' : 'ابحث باسم مقدم الخدمة أو خدمته';
    }
    function tile(s, col, badge) {
      return '<a class="st" role="link" data-go="/service/' + esc(encodeURIComponent(s.id)) + '"><span class="st-i" style="background:' + tint(col, .12) + '">' + esc(s.icon) + '</span><span class="st-n">' + esc(s.name) + '</span>' + (badge && s.tag ? '<span class="st-t">' + esc(s.tag) + '</span>' : '') + '</a>';
    }
    function servicesBody() {
      var h = '';
      if (query) {
        var found = M.search(query);
        if (!found.length) return '<div style="padding:24px">' + U.empty('ما لقينا خدمة بهذا الاسم. جرّب كلمة ثانية') + '</div>';
        return '<div style="padding:12px 16px 0">' + found.map(function (s) {
          var c = M.cat(s.cat).color;
          return '<a class="stl" role="link" data-go="/service/' + esc(encodeURIComponent(s.id)) + '"><span class="stl-i" style="background:' + tint(c, .12) + '">' + esc(s.icon) + '</span><b>' + esc(s.name) + '</b>' + icon('chevL', 24, '#5B6F86') + '</a>';
        }).join('') + '</div>';
      }
      var fe = M.featured();
      if (fe.length) h += '<div class="hsec"><span>⭐</span><span style="color:#0F3A68">الأكثر طلبًا</span></div><div class="sg">' + fe.map(function (s) { return tile(s, M.cat(s.cat).color, true); }).join('') + '</div>';
      M.cats.forEach(function (c) {
        var items = M.browsable().filter(function (s) { return s.cat === c.id; }); if (!items.length) return;
        h += '<div class="hsec"><span>' + esc(c.icon) + '</span><span style="color:' + esc(c.color) + '">' + esc(c.name) + '</span></div><div class="sg">' + items.map(function (s) { return tile(s, c.color, false); }).join('') + '</div>';
      });
      return h;
    }
    function providersBody() {
      var n = M.norm(query), list = featured;
      if (list && n) list = list.filter(function (p) { return M.norm(p.name || '').indexOf(n) >= 0 || (p.services || []).some(function (s) { return M.norm(M.serviceName(String(s))).indexOf(n) >= 0; }); });
      var h = '<div style="padding:14px 16px 0">';
      if (!list && err) h += U.errorRetry(err);
      else if (!list) h += U.spinner();
      else if (!list.length) h += U.empty('لا يوجد مقدمو خدمات بهذا الاسم');
      else {
        h += '<div class="srow"><span class="mute sm">' + (n ? 'نتائج البحث' : 'كل مقدمي الخدمات') + '</span>' + U.sortSelect(sortK) + '</div>';
        h += '<div class="gg">' + list.map(function (p) { return U.providerGridCard(p); }).join('') + '</div><div style="height:8px"></div>';
        if (hasMore && !n) h += '<div style="text-align:center"><button type="button" class="btn btn-o" style="width:auto" data-more' + (loadingMore ? ' disabled' : '') + '>' + (loadingMore ? 'جارٍ التحميل…' : 'عرض المزيد') + '</button></div>';
      }
      return h + '</div>';
    }
    function renderBody() { $('#hB', el).innerHTML = tab === 1 ? providersBody() : servicesBody(); }

    function load(more) {
      if (more) { if (loadingMore) return; loadingMore = true; renderBody(); }
      var off = more ? (featured ? featured.length : 0) : 0;
      SQ.rpc('featured_providers', { p_lat: loc ? loc.lat : null, p_lng: loc ? loc.lng : null, p_limit: 12, p_offset: off, p_sort: sortK || null }).then(function (r) {
        if (!r || !Array.isArray(r.items)) throw new Error('bad');
        if (!more && !sortK) S.cachePut('featured', r.items);
        if (dead) return;
        featured = more ? (featured || []).concat(r.items) : r.items; hasMore = r.more === true; err = null; loadingMore = false; renderBody();
      }).catch(function (e) { if (dead) return; loadingMore = false; if (featured == null) err = e; renderBody(); });
    }

    on(el, 'click', '[data-seasx]', function (e, b) { e.stopPropagation(); S.set('season_x', b.getAttribute('data-seasx')); var c = b.closest('.seas'); if (c) c.remove(); });
    on(el, 'click', '[data-loc]', function () { ctx.go('/location'); });
    on(el, 'click', '[data-tab]', function (e, b) { tab = +b.getAttribute('data-tab'); renderTabs(); renderBody(); });
    on(el, 'click', '[data-more]', function () { load(true); });
    on(el, 'change', '[data-sort]', function (e, sel) { sortK = sel.value; featured = null; hasMore = false; renderBody(); load(false); });
    qEl.addEventListener('input', function () { query = qEl.value; qx.style.display = query ? '' : 'none'; renderBody(); });
    qx.addEventListener('click', function () { qEl.value = ''; query = ''; qx.style.display = 'none'; renderBody(); qEl.focus(); });
    guardTrust(el);

    function onTick() { }
    S.onChange(onTick);
    var poll = setInterval(function () { S.refreshUnread(); S.refreshReqBadge(); }, 45000);
    renderTabs(); renderBody();
    if (!skipInit) { S.refreshUnread(); S.refreshReqBadge(); }
    if (S.loggedIn && !S.meName) S.refreshMe();
    if (!skipInit) M.refresh().then(function () { if (!dead && tab === 0 && !query) renderBody(); });
    load(false);
    if (SQ.hooks.missingUser) { var mu = SQ.hooks.missingUser; SQ.hooks.missingUser = null; U.toast('لا يوجد مقدم خدمة باسم @' + mu + ' في ساهلة'); }
    return function () { dead = true; clearInterval(bnTimer); clearInterval(poll); var i = S.listeners.indexOf(onTick); if (i >= 0) S.listeners.splice(i, 1); };
  };

  /* =====================================================================
     قائمة مقدمي خدمة معيّنة
     ===================================================================== */
  SQ.screens.list = function (el, params, ctx) {
    var s = M.service(params.svc) || { id: params.svc, name: params.svc, icon: '' };
    ctx.bar({ title: (s.icon ? s.icon + ' ' : '') + s.name }); ctx.wide(true);
    var loc = S.loc, dead = false, sortK = '', last = null, multi = false, sel = [], sending = false, MAXM = 3;
    guardTrust(el);
    function paint() {
      var r = last, tier = r.tier || 'none', items = r.items || [], note = '';
      if (tier === 'nearest_city') note = 'لا يوجد مقدم خدمة ضمن نطاقك الآن، هذه أقرب النتائج في مدينتك.';
      if (tier === 'other_city') note = 'لا يوجد في مدينتك الآن، هؤلاء أقرب مقدمي الخدمة في مدن أخرى.';
      var st = M.stateOf(String(loc.city_id || '')), h = '<div class="lrow"><button type="button" class="lloc" data-loc>' + icon('pin', 18, '#2B8CF0') + esc(loc.label || '') + '<small>تغيير</small></button>' + (items.length > 1 ? U.sortSelect(sortK) : '') + '</div>' + (items.length > 1 ? '<div class="mrow"><button type="button" class="btn btn-o" data-multi>' + (multi ? 'إلغاء الاختيار' : 'أرسل الطلب لأكثر من مقدم خدمة') + '</button>' + (multi ? '<small>اختر حتى ' + MAXM + ' من مقدمي الخدمة وأرسل لهم دفعة واحدة، وأول من يقبل يتواصل معك.</small>' : '') + '</div>' : '');
      if (!items.length) {
        var closed = M.stateClosed(st ? st.id : '');
        h = '<div class="lnoloc">' + icon('pin', 84, '#2B8CF0') + '<p>' + (closed ? 'الخدمة غير متاحة حاليًا في ولايتك' : 'لا يوجد مقدمو خدمة في «' + esc(loc.label || '') + '» حاليًا') + '</p><small>قم باختيار موقع آخر ليظهر لك مقدمو الخدمات</small><button type="button" class="btn" data-loc>اختيار موقع آخر</button></div>';
      }
      else {
        if (note) h += '<div style="margin-bottom:10px;color:var(--mute);font-size:13px">' + esc(note) + '</div>';
        h += '<div class="pcs">' + U.sortItems(items, sortK).map(function (p) {
          var c = U.providerCard(p, s.id); if (!multi) return c;
          var on_ = sel.indexOf(String(p.id)) >= 0;
          return c.replace('data-go="', 'data-pick="' + esc(p.id) + '" data-x="').replace('class="pc"', 'class="pc' + (on_ ? ' sel' : '') + '"').replace('role="link"', 'role="checkbox" aria-checked="' + on_ + '"');
        }).join('') + '</div>';
      }
      el.innerHTML = h + (multi && sel.length ? '<div class="mbar"><button type="button" class="btn" data-msend' + (sending ? ' disabled' : '') + '>أرسل الطلب إلى ' + sel.length + (sel.length === 1 ? ' مقدم خدمة' : ' من مقدمي الخدمة') + '</button></div>' : '') + U.adSlot('svc'); U.adInit(el);
    }
    function load() {
      if (!loc) {
        el.innerHTML = '<div class="lnoloc">' + icon('pin', 84, '#2B8CF0') + '<p>قم باختيار موقعك ليظهر لك مقدمو الخدمات</p><small>نعرض لك الأقرب إليك أولًا</small><button type="button" class="btn" data-loc>اختيار الموقع</button></div>'; return;
      }
      el.innerHTML = U.spinner();
      SQ.rpc('nearby_providers', { p_lat: loc.lat, p_lng: loc.lng, p_service: s.id, p_city: loc.city_id }).then(function (r) {
        if (dead) return;
        if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('bad');
        last = r; paint();
      }).catch(function (e) { if (!dead) el.innerHTML = U.errorRetry(e); });
    }
    on(el, 'change', '[data-sort]', function (e, sel) { sortK = sel.value; if (last) paint(); });
    on(el, 'click', '[data-loc]', function () { ctx.go('/location'); });
    on(el, 'click', '[data-multi]', function () { multi = !multi; sel = []; if (last) paint(); });
    on(el, 'click', '[data-pick]', function (e, c) {
      var id = c.getAttribute('data-pick'), i = sel.indexOf(id);
      if (i >= 0) sel.splice(i, 1); else if (sel.length >= MAXM) { U.toast('الحد الأقصى ' + MAXM + ' مقدمي خدمة في المرة الواحدة'); return; } else sel.push(id);
      var y = window.pageYOffset; paint(); window.scrollTo(0, y);
    });
    on(el, 'click', '[data-msend]', function () {
      if (sending || !sel.length) return;
      U.safetyConfirm(false, 'فهمت، أرسل الطلبات').then(function (go) {
        if (go !== true || dead) return;
        sending = true; paint();
        var l = S.loc, ids = sel.slice(), ok = 0, old = 0, fail = 0;
        return Promise.all(ids.map(function (pid) {
          return SQ.rpc('create_request', { p: { provider_id: pid, anon_id: S.anon, client_pid: S.pid, account_id: S.aid, account_token: S.atoken, service: s.id, hood: S.get('hood') || '', landmark: S.get('landmark') || '', city_id: (l && l.city_id) || ((last.items || []).filter(function (x) { return String(x.id) === String(pid); })[0] || {}).city_id } })
            .then(function (r) { if (r && r.existing === true) old++; else ok++; }, function () { fail++; });
        })).then(function () {
          sending = false; multi = false; sel = []; S.refreshReqBadge(); if (!dead) paint();
          var msg = (ok ? 'أُرسل طلبك إلى ' + ok + (ok === 1 ? ' مقدم خدمة' : ' من مقدمي الخدمة') + '.' : '') + (old ? '\nلديك طلب قائم سابقًا عند ' + old + '.' : '') + (fail ? '\nتعذّر الإرسال إلى ' + fail + '، حاول لاحقًا.' : '');
          U.dialog({ title: ok ? 'تم إرسال طلبك' : 'لم يُرسل طلب جديد', body: '<p class="dlg-p" style="white-space:pre-line;line-height:1.6">' + esc(msg.trim()) + '</p>', actions: [{ label: 'البقاء هنا' }, { label: 'طلباتي', primary: true, cb: function () { ctx.go('/requests'); } }] });
        });
      });
    });
    load();
    return function () { dead = true; };
  };

  /* =====================================================================
     ملف مقدم الخدمة
     ===================================================================== */
  var HIST = {
    done: ['مكتمل', '#1FA463', 'checkCircle'], open: ['جارٍ', '#2B8CF0', 'refresh'], failed: ['لم تتم', '#D64545', 'xCircle'],
    not_agreed: ['لم يُتفق', '#5B6F86', 'handshake'], disputed: ['قيد المراجعة', '#B45309', 'hourglass']
  };
  SQ.screens.provider = function (el, params, ctx) {
    var id = params.id, p = null, err = null, myReq = null, sending = false, tab = 0, dead = false, reqT = null;
    ctx.bar({ title: 'مقدم الخدمة' });
    el.innerHTML = '<div id="pBan"></div><div id="pBody">' + U.spinner() + '</div><div id="pBot"></div>' + U.adSlot('prov'); setTimeout(function () { U.adInit(el); }, 1500);
    guardTrust(el);

    function offTitle() { return p.off === 'hours' ? 'مقدم الخدمة خارج وقت عمله' : p.off === 'busy' ? 'مقدم الخدمة غير متاح حاليًا' : 'مقدم الخدمة غير متصل الآن'; }
    function offMsg() {
      var tail = 'يمكنك إرسال الطلب إذا كنت تريد الاتفاق على الخدمة وتنفيذها في وقت آخر، أو اختيار مقدم خدمة آخر متاح للعمل الآن.';
      if (p.off === 'hours') return 'ساعات عمله من ' + SQ.t12(p.from) + ' إلى ' + SQ.t12(p.to) + '.\n\n' + tail;
      if (p.off === 'busy') return 'حدّد مقدم الخدمة نفسه «غير متاح» في الوقت الحالي، وقد يتأخر في الرد.\n\n' + tail;
      return 'لم يفتح مقدم الخدمة التطبيق منذ فترة، وقد يتأخر في رؤية طلبك.\n\n' + tail;
    }
    function place() { return M.cityName(String(p.city_id || '')); }
    function availText() { return p.available === true ? 'متاح الآن' : (p.off === 'hours' ? 'خارج وقت العمل' : 'غير متاح الآن'); }

    /* --- طلبي الحالي عند مقدم الخدمة --- */
    function loadMyReq() {
      SQ.rpc('my_requests', { p_anon: S.anon }).then(function (r) {
        r = S.notMine(r); var found = null;
        (r || []).some(function (m) {
          if (String(m.provider_id) !== id) return false;
          var a = String(m.accept == null ? '' : m.accept), st = String(m.status == null ? 'new' : m.status);
          if (a === 'pending' || (a === 'accepted' && st === 'new')) { found = m; return true; } return false;
        });
        if (dead) return;
        myReq = found; renderBan(); renderBot();
        clearTimeout(reqT);
        if (found && found.accept === 'pending') reqT = setTimeout(loadMyReq, 20000);
      }).catch(function () { });
    }
    function renderBan() {
      var b = $('#pBan', el), m = myReq;
      if (!m || id === S.pid || !p || !Object.keys(p).length) { b.innerHTML = ''; return; }
      var pend = m.accept === 'pending', col = pend ? '#2B8CF0' : '#1FA463';
      b.innerHTML = '<button type="button" class="pban" data-go="/requests" style="background:' + tint(col, .10) + ';color:' + col + '">' + icon(pend ? 'hourglass' : 'checkCircle', 20, col) + '<span class="grow">' + (pend ? 'تم طلب الخدمة، يرجى انتظار الرد' : 'قبل مقدم الخدمة طلبك. تجد رقمه في «طلباتي»') + '</span>' + icon('chevL', 24, col) + '</button>' +
        (pend ? '<button type="button" class="pban" data-cancelreq="1" style="background:' + tint('#E5484D', .10) + ';color:#E5484D">' + icon('xCircle', 20, '#E5484D') + '<span class="grow">إلغاء الطلب</span>' + icon('chevL', 24, '#E5484D') + '</button>' : '');
    }
    function cancelMyReq() {
      if (!myReq) return;
      U.confirm('هل تريد إلغاء طلبك لهذه الخدمة؟', { title: 'إلغاء الطلب', cancel: 'رجوع', ok: 'نعم، ألغِ', danger: true }).then(function (ok) {
        if (!ok) return;
        SQ.rpc('cancel_request', { p_request: myReq.id, p_anon: S.anon }).then(function () { myReq = null; renderBan(); renderBot(); loadMyReq(); }, function (e) { U.toast(SQ.errMsg(e)); });
      });
    }
    el.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-cancelreq]')) { e.stopPropagation(); cancelMyReq(); } });
    function renderBot() {
      var b = $('#pBot', el);
      if (!p || !Object.keys(p).length || id === S.pid) { b.innerHTML = ''; return; }
      var closed = p.state_closed === true, dis, ic, label;
      if (myReq) dis = myReq.accept === 'pending'; else dis = closed || sending;
      if (sending) ic = '<i class="spin" style="width:18px;height:18px;border-width:2px;border-color:rgba(255,255,255,.4);border-top-color:#fff"></i>';
      else ic = icon(!myReq ? 'tool' : (myReq.accept === 'pending' ? 'hourglass' : 'checkCircle'), 22, '#fff');
      label = closed ? 'غير متاحة حاليًا في هذه الولاية' : (!myReq ? 'طلب الخدمة' : (myReq.accept === 'pending' ? 'تم طلب الخدمة، يرجى انتظار الرد' : 'طلبك مقبول، افتح «طلباتي»'));
      b.innerHTML = '<div class="pbot"><button type="button" class="btn" data-req' + (dis ? ' disabled' : '') + '>' + ic + esc(label) + '</button></div>';
    }

    /* --- الإبلاغ والمشاركة --- */
    function report() {
      U.dialog({
        title: 'إبلاغ عن هذا المستخدم',
        body: '<textarea id="rptT" rows="4" maxlength="300" placeholder="اكتب ملاحظاتك عن المشكلة"></textarea><div class="sm mute" id="rptC" style="text-align:end;margin-top:4px">0/300</div><div id="rptE" style="color:#D64545;font-size:12.5px;font-weight:700;margin-top:4px" hidden>اكتب سبب البلاغ (3 أحرف على الأقل)</div>',
        onOpen: function (ov) { var t = $('#rptT', ov), c = $('#rptC', ov); t.addEventListener('input', function () { c.textContent = t.value.length + '/300'; $('#rptE', ov).hidden = true; }); },
        actions: [{ label: 'إلغاء' }, {
          label: 'إرسال', primary: true, cb: function (h) {
            var v = $('#rptT', h.el).value.trim();
            if (v.length < 3) { $('#rptE', h.el).hidden = false; return false; }
            SQ.rpc('report_provider', { p_id: id, p_anon: S.anon, p_reason: v, p_acc: S.aid, p_acc_token: S.atoken, p_pid: S.pid, p_ptoken: S.token })
              .then(function () { U.toast('وصلنا بلاغك، شكرًا'); }).catch(function (e) { U.toast(SQ.errMsg(e)); });
          }
        }]
      });
    }
    function barActions() {
      var n = document.createElement('span'); n.style.cssText = 'display:flex';
      if (p.username != null) { var s = document.createElement('button'); s.type = 'button'; s.className = 'bt'; s.setAttribute('aria-label', 'مشاركة'); s.innerHTML = icon('share', 22); s.onclick = function () { U.shareCardDialog(p); }; n.appendChild(s); }
      var f = document.createElement('button'); f.type = 'button'; f.className = 'bt'; f.setAttribute('aria-label', 'إبلاغ'); f.innerHTML = icon('flag', 22); f.onclick = report; n.appendChild(f);
      return n;
    }

    /* --- طلب الخدمة --- */
    function pickService() {
      return new Promise(function (res) {
        var list = (p.services || []).map(String);
        if (params.s && list.indexOf(params.s) >= 0) return res(params.s);
        if (list.length === 1) return res(list[0]);
        U.sheet('<div class="sh-t">ما الخدمة التي تحتاجها؟</div>' + list.map(function (x) { return '<button type="button" class="lt" data-sv="' + esc(x) + '">' + esc(M.serviceName(x)) + '</button>'; }).join(''), {
          onClose: function () { res(null); },
          onOpen: function (ov, h) { ov.addEventListener('click', function (e) { var b = e.target.closest('[data-sv]'); if (b) { res(b.getAttribute('data-sv')); h.close(); } }); }
        });
      });
    }
    function offDialog() {
      return new Promise(function (res) {
        U.dialog({
          body: '<div style="text-align:center">' + icon('clock', 34, '#B45309') + '</div><h3 style="text-align:center;margin:8px 0 10px">' + esc(offTitle()) + '</h3><p class="dlg-p" style="white-space:pre-line;line-height:1.7">' + esc(offMsg()) + '</p>',
          onClose: function () { res(false); }, onOpen: function (ov) { $('.dlg-a', ov).style.flexDirection = 'column'; },
          actions: [{ label: 'أرسل الطلب لوقت آخر', primary: true, cb: function () { res(true); } }, { label: 'اختيار مقدم خدمة آخر متاح الآن', cb: function () { res(false); } }]
        });
      });
    }
    function request() {
      pickService().then(function (sid) {
        if (sid == null || dead) return;
        return (p.off != null ? offDialog() : Promise.resolve(true)).then(function (go) { return go === true ? U.safetyConfirm(false, 'فهمت، أرسل الطلب') : false; }).then(function (go) {
          if (go !== true || dead) return;
          sending = true; renderBot();
          var l = S.loc;
          return SQ.rpc('create_request', { p: { provider_id: p.id, anon_id: S.anon, client_pid: S.pid, account_id: S.aid, account_token: S.atoken, service: sid, hood: S.get('hood') || '', landmark: S.get('landmark') || '', city_id: (l && l.city_id) || p.city_id } }).then(function (r) {
            var existing = !!r && r.existing === true;
            sending = false; S.refreshReqBadge(); loadMyReq(); renderBot();
            if (dead) return;
            U.dialog({
              title: existing ? 'لديك طلب قائم عند مقدم الخدمة هذا' : 'تم إرسال طلبك',
              body: '<p class="dlg-p" style="white-space:pre-line;line-height:1.6">' + esc(existing ? 'طلبك السابق ما زال قائمًا (قيد الانتظار أو مقبول)، تجده في "طلباتي". يمكنك إرسال طلب جديد بعد إنهائه أو انتهاء مدته.' : 'سيظهر لك رقم مقدم الخدمة وواتساب في "طلباتي" بمجرد أن يضغط "قبول". يمكنك طلب الخدمة من أكثر من مقدم خدمة، ومن يرد أولًا تبدأ معه.\n\nتنبيه: لا تحوّل أي مبلغ ولا تدفع قبل انتهاء الخدمة وتسلّمها؛ الدفع وجهًا لوجه.') + '</p>',
              actions: [{ label: 'البقاء هنا' }, { label: 'طلباتي', primary: true, cb: function () { ctx.go('/requests'); } }]
            });
          });
        });
      }).catch(function (e) { sending = false; if (!dead) { renderBot(); U.toast(SQ.errMsg(e)); } });
    }

    /* --- المحتوى --- */
    function tabsHtml(rn) {
      function b(i, t) { return '<button type="button" data-t="' + i + '" class="' + (tab === i ? 'on' : '') + '">' + t + '</button>'; }
      return b(0, 'الأعمال') + b(1, rn > 0 ? 'التقييمات (' + rn + ')' : 'التقييمات') + b(2, 'معلومات');
    }
    function worksTab() {
      var sj = p.svc_jobs || {}, list = (p.services || []).map(String), maxN = 1;
      list.sort(function (a, b) { return (+sj[b] || 0) - (+sj[a] || 0); });
      list.forEach(function (x) { if ((+sj[x] || 0) > maxN) maxN = +sj[x]; });
      var h = '<div class="ph">المهارات والخدمات المنجزة</div>' + list.map(function (x) {
        var s = M.service(x), n = +sj[x] || 0, col = M.cat(s ? s.cat : 'other').color, w = n === 0 ? 0 : Math.min(1, Math.max(.08, n / maxN));
        return '<div class="psk" style="border-color:' + (n > 0 ? tint(col, .35) : '#DCE8F5') + '"><span class="psk-i" style="background:' + tint(col, .12) + '">' + esc(s ? s.icon : '🔧') + '</span><div class="psk-m"><b>' + esc(M.serviceName(x)) + '</b><div class="psk-bar" style="background:' + tint(col, .12) + '"><i style="width:' + (w * 100) + '%;background:' + esc(col) + '"></i></div></div><div class="psk-n"><b style="color:' + (n > 0 ? '#1FA463' : '#5B6F86') + '">' + n + '</b><small>' + (n > 0 ? 'مكتملة' : 'لم تُسجَّل') + '</small></div></div>';
      }).join('');
      var hist = p.history || [];
      h += '<div class="ph" style="margin-top:10px">آخر الأعمال</div>';
      if (!hist.length) return h + '<div class="mute">لا توجد أعمال بعد</div>';
      return h + '<div class="hg">' + hist.map(function (x) {
        var m = HIST[x.state] || HIST.open, col = m[1];
        return '<div class="hi" style="border-color:' + tint(col, .35) + '"><span>' + esc(x.icon || '🔧') + '</span><b>' + esc(x.service || '') + '</b><i style="background:' + tint(col, .12) + ';color:' + col + '">' + icon(m[2], 12, col) + m[0] + '</i><small>' + ymd(x.ts) + '</small></div>';
      }).join('') + '</div>';
    }
    function reviewsTab(pct) {
      var reviews = p.reviews || [], ok = +p.ok || 0, fail = +p.fail || 0, col = rc(pct);
      var h = '<div class="card"><div class="row" style="gap:14px">' + ring(pct, col, 62) + '<div class="grow"><div style="font-weight:800;font-size:15px">' + (pct != null ? 'رضا العملاء ' + pct + '%' : 'لا توجد نسبة بعد') + '</div><div class="mute" style="font-size:12px;line-height:1.5;margin-top:4px">' + (pct != null ? 'محسوبة من متوسط تقييمات العملاء (من 5 نجوم).' : 'تظهر النسبة بعد 3 تقييمات على الأقل، حتى تكون عادلة.') + '</div><div style="font-size:12.5px;font-weight:600;margin-top:6px">خدمات نجحت: ' + ok + ' · لم تنجح: ' + fail + '</div></div></div></div><div style="height:10px"></div>';
      if (!reviews.length) h += '<div class="mute" style="padding:8px;line-height:1.6">لا توجد آراء بعد. التقييم اختياري ويضيفه الزبون بعد الخدمة.</div>';
      h += reviews.map(function (r) {
        var st = '', i, okk = r.success === true;
        if (r.stars != null) for (i = 0; i < 5; i++) st += icon('star', 18, '#F5A623').replace('fill="none"', i < +r.stars ? 'fill="#F5A623"' : 'fill="none"'); else st = '<span class="mute" style="font-size:12px">بلا تقييم بالنجوم</span>';
        return '<div class="rv"><div class="rv-h">' + st + '<span class="tg" style="color:' + (okk ? '#1FA463' : '#D64545') + '">' + icon(okk ? 'checkCircle' : 'xCircle', 16, okk ? '#1FA463' : '#D64545') + (okk ? 'خدمة ناجحة' : 'لم تنجح') + '</span></div>' +
          (String(r.name == null ? '' : r.name) ? '<b class="rvn">' + esc(r.name) + '</b>' : '') + (String(r.comment == null ? '' : r.comment) ? '<p>' + esc(r.comment) + '</p>' : '') + '<small>' + ymd(r.ts) + '</small></div>';
      }).join('');
      if (reviews.length) h += '<div class="mute" style="text-align:center;font-size:11.5px">تُعرض آخر 5 آراء.</div>';
      return h;
    }
    function infoTab() {
      function kv(k, v) { return '<div class="kvp"><span>' + k + '</span><b>' + esc(v) + '</b></div>'; }
      return '<div class="card" style="padding:8px">' + kv('الحالة', availText()) + kv('المنطقة', place())  + kv('ساعات العمل', 'من ' + SQ.t12(p.from) + ' إلى ' + SQ.t12(p.to)) + kv('الخبرة', p.experience + ' سنة') +
        (p.age != null ? kv('العمر', p.age + ' سنة') : '') + '</div>';
    }
    function renderTab() {
      var rating = p.rating, pct = rating == null ? null : Math.round(rating / 5 * 100), rn = +p.rating_n || 0;
      $('#pTabs', el).innerHTML = tabsHtml(rn);
      $('#pTC', el).innerHTML = tab === 0 ? worksTab() : tab === 1 ? reviewsTab(pct) : infoTab();
    }
    function renderBody() {
      var b = $('#pBody', el);
      if (err) { b.innerHTML = U.errorRetry(err); return; }
      if (!p) { b.innerHTML = U.spinner(); return; }
      if (!Object.keys(p).length) { b.innerHTML = U.empty('مقدم الخدمة هذا غير متاح'); return; }
      var jobs = +p.jobs || 0, tier = M.tierOfProvider(p), rn = +p.rating_n || 0, rating = p.rating, ratePct = rating == null ? null : Math.round(rating / 5 * 100);
      var replyPct = p.reply_pct == null ? null : Math.max(0, Math.min(100, Math.round(+p.reply_pct)));
      function row(ic, t, c) { return '<div class="pi" style="color:' + c + '">' + icon(ic, 15, c) + '<span class="grow">' + esc(t) + '</span></div>'; }
      var av = p.available === true;
      U.reg(p);
      function sub(k) { return '/p/' + encodeURIComponent(id) + '/' + k + (p.username ? '?u=' + encodeURIComponent(p.username) : ''); }
      function kpi(v, label, k, hint) { return '<' + (k ? 'a data-go="' + esc(sub(k)) + '" class="kp kl"' : 'div class="kp"') + '><b>' + esc(v) + '</b><span>' + label + '</span><small>' + (hint || '') + '</small></' + (k ? 'a' : 'div') + '>'; }
      var h = '<div class="pv"><div class="phero"><div class="row" style="align-items:flex-start;gap:14px">' + U.avatar(p.photo, p.name || '', 78) + '<div class="grow"><b class="phn">' + (function () { var n = String(p.name || ''), k = n.lastIndexOf(' '); return esc(k > 0 ? n.slice(0, k + 1) : '') + '<span style="white-space:nowrap">' + esc(k > 0 ? n.slice(k + 1) : n) + (tier ? '<span class="phb" data-btip="' + esc(p.id) + '">' + U.tierBadge(p, 20, false, true) + '</span>' : '') + '</span>'; })() + '</b>' +
        '<div class="phs">' + esc(svcNames(p, 4)) + '</div>' +
        '<div class="phm"><span class="phd' + (av ? ' on' : '') + '"></span>' + esc(availText()) + '<span>' + icon('pin', 14, '#fff') + esc(place()) + '</span>' + (p.is_new === true ? '<span>مستخدم جديد</span>' : '') + '</div>' +
        '<div class="phj">' + U.seenLabel(p) + U.joinedChip(p) + U.views(p, false, true) + '</div></div></div>' +
        '<div class="pk">' + kpi(String(jobs), 'مكتملة', 'jobs', 'اضغط للتفاصيل') + kpi(ratePct == null ? '—' : ratePct + '%', 'التقييم', 'reviews', rn > 0 ? 'من ' + rn + ' تقييم' : 'اضغط للتفاصيل') + kpi(replyPct == null ? '—' : replyPct + '%', 'سرعة الرد', 'reply', 'اضغط للشرح') + kpi(String(+p.experience || 0), 'سنة خبرة', 'portfolio', 'معرض الأعمال') + '</div></div>';
      if (String(p.bio == null ? '' : p.bio)) h += '<div class="pbio">' + esc(p.bio) + '</div>';
      if (p.state_closed === true) h += '<div class="pnote">' + icon('block', 24, '#D64545') + '<span class="grow">الخدمة غير متاحة حاليًا في هذه الولاية.</span></div>';
      if (p.off != null && p.state_closed !== true) h += '<div class="poff">' + icon('clock', 18, '#B45309') + '<span class="grow">' + esc(offTitle()) + '. يمكنك الطلب والاتفاق على وقت آخر.</span></div>';
      h += '<div class="ptabs" id="pTabs"></div><div id="pTC" style="margin-top:12px"></div><div style="height:70px"></div></div>';
      b.innerHTML = h; renderTab();
    }

    on(el, 'click', '[data-t]', function (e, b) { tab = +b.getAttribute('data-t'); renderTab(); });
    on(el, 'click', '[data-req]', function () {
      if (myReq) { if (myReq.accept !== 'pending') ctx.go('/requests'); return; }
      if (p && p.state_closed !== true && !sending) request();
    });

    var viewed = false;
    function load() {
      var l = S.loc;
      SQ.rpc('get_provider', { p_id: id, p_lat: l ? l.lat : null, p_lng: l ? l.lng : null }).then(function (r) {
        if (dead) return;
        p = (r && typeof r === 'object' && !Array.isArray(r)) ? r : {}; err = null;
        if (!viewed && p.id && String(id) !== String(S.pid)) { viewed = true; SQ.rpc('record_view', { p_id: id, p_viewer: S.anon }).catch(function () { }); }
        if (p.username) SQ.showUsername(p.username, id); ctx.bar({ title: 'مقدم الخدمة', actions: Object.keys(p).length ? barActions() : '' });
        renderBody(); renderBan(); renderBot();
      }).catch(function (e) { if (!dead) { err = e; renderBody(); } });
    }
    load(); loadMyReq();
    return function () { dead = true; clearTimeout(reqT); };
  };

  /* =====================================================================
     صفحات تفاصيل مقدم الخدمة: الخدمات المكتملة، التقييمات، سرعة الرد (للزبائن، بلا بيانات عن زبائن آخرين)
     ===================================================================== */
  function provHead(el, params, ctx, title, then) {
    ctx.bar({ title: title });
    el.innerHTML = U.spinner();
    var l = S.loc; var dead = false;
    SQ.rpc('get_provider', { p_id: params.id, p_lat: l ? l.lat : null, p_lng: l ? l.lng : null }).then(function (p) {
      if (dead) return;
      if (!p || typeof p !== 'object' || !p.id) { el.innerHTML = U.empty('مقدم الخدمة هذا غير متاح'); return; }
      then(p);
    }).catch(function (e) { if (!dead) el.innerHTML = U.errorRetry(e); });
    return function () { dead = true; };
  }
  function pvBack(p, id) { return '<a class="pvb" data-go="/p/' + encodeURIComponent(id) + (p.username ? '?u=' + encodeURIComponent(p.username) : '') + '">' + icon('arrowRight', 18, '#2B8CF0') + 'العودة إلى ملف ' + esc(SQ.shortName(p.name)) + '</a>'; }
  SQ.screens.provJobs = function (el, params, ctx) {
    return provHead(el, params, ctx, 'الخدمات المكتملة', function (p) {
      SQ.rpc('provider_public_jobs', { p_id: params.id }).then(function (l) {
        l = Array.isArray(l) ? l : [];
        var by = {}, ic = {}; l.forEach(function (x) { by[x.service] = (by[x.service] || 0) + 1; ic[x.service] = x.icon; });
        var keys = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
        var h = pvBack(p, params.id);
        if (!l.length) { el.innerHTML = h + U.empty('لم تُسجَّل خدمات مؤكدة بعد', 'checkCircle'); return; }
        h += '<div class="note ok">' + icon('verified', 22, '#1FA463') + '<span>' + esc(SQ.shortName(p.name)) + ' أكمل ' + l.length + ' خدمة مؤكدة من الطرفين (الزبون ومقدم الخدمة).</span></div>' +
          '<div class="ph" style="margin-top:16px">حسب نوع الخدمة</div><div class="chips">' + keys.map(function (k) { return '<span class="chip" style="cursor:default">' + esc(ic[k] || '🔧') + ' ' + esc(k) + ' <b>' + by[k] + '</b></span>'; }).join('') + '</div>' +
          '<div class="ph" style="margin-top:18px">آخر الخدمات</div>' + l.map(function (x) { return '<div class="jr"><span class="jr-i">' + esc(x.icon || '🔧') + '</span><b class="grow">' + esc(x.service) + '</b><small>' + ymd(x.ts) + '</small>' + icon('checkCircle', 18, '#1FA463') + '</div>'; }).join('');
        el.innerHTML = h;
      }).catch(function (e) { el.innerHTML = U.errorRetry(e); });
    });
  };
  SQ.screens.provReviews = function (el, params, ctx) {
    return provHead(el, params, ctx, 'التقييمات', function (p) {
      SQ.rpc('provider_public_reviews', { p_id: params.id }).then(function (l) {
        l = Array.isArray(l) ? l : [];
        var pct = p.rating == null ? null : Math.round(p.rating / 5 * 100), h = pvBack(p, params.id);
        if (!l.length) { el.innerHTML = h + U.empty('لا توجد آراء بعد. التقييم اختياري ويضيفه الزبون بعد الخدمة.', 'star'); return; }
        h += (pct != null ? '<div class="ph">رضا العملاء ' + pct + '% — من ' + l.length + ' رأي</div>' : '') + l.map(function (r) {
          var st = '', i, okk = r.success === true;
          if (r.stars != null) for (i = 0; i < 5; i++) st += icon('star', 18, '#F5A623').replace('fill="none"', i < +r.stars ? 'fill="#F5A623"' : 'fill="none"'); else st = '<span class="mute" style="font-size:12px">بلا تقييم بالنجوم</span>';
          return '<div class="rv"><div class="rv-h">' + st + '<span class="tg" style="color:' + (okk ? '#1FA463' : '#D64545') + '">' + icon(okk ? 'checkCircle' : 'xCircle', 16, okk ? '#1FA463' : '#D64545') + (okk ? 'خدمة ناجحة' : 'لم تنجح') + '</span></div>' +
            (String(r.name == null ? '' : r.name) ? '<b class="rvn">' + esc(r.name) + '</b>' : '') + (String(r.comment == null ? '' : r.comment) ? '<p>' + esc(r.comment) + '</p>' : '') + '<small>' + ymd(r.ts) + '</small></div>';
        }).join('');
        el.innerHTML = h;
      }).catch(function (e) { el.innerHTML = U.errorRetry(e); });
    });
  };
  SQ.screens.provReply = function (el, params, ctx) {
    return provHead(el, params, ctx, 'سرعة الرد', function (p) {
      var pct = p.reply_pct == null ? null : Math.max(0, Math.min(100, Math.round(+p.reply_pct)));
      el.innerHTML = pvBack(p, params.id) + '<div class="rp-big"><b>' + (pct == null ? '—' : pct + '%') + '</b><span>' + (pct == null ? 'لم تظهر النسبة بعد' : esc(SQ.shortName(p.name)) + ' يردّ على طلبات الزبائن خلال 15 دقيقة بهذه النسبة') + '</span></div>' +
        ['نحسب كم طلبًا قبِله مقدم الخدمة أو ردّ عليه خلال 15 دقيقة من وصوله.', 'النسبة تظهر بعد 3 طلبات على الأقل حتى تكون عادلة.', 'كلما زادت النسبة فهو أسرع في الرد، وتقلّ فرصة أن تنتظر طويلًا.', 'إن لم يرد بسرعة فيمكنك دائمًا طلب الخدمة من مقدم آخر في نفس الوقت.'].map(function (t) { return '<p class="rp-i">' + icon('check', 18, '#2B8CF0') + '<span>' + t + '</span></p>'; }).join('');
    });
  };

  SQ.screens.provPortfolio = function (el, params, ctx) {
    var timer = null;
    var stop = provHead(el, params, ctx, 'معرض الأعمال', function (p) {
      SQ.rpc('provider_public_portfolio', { p_id: params.id }).then(function (l) {
        l = Array.isArray(l) ? l : [];
        var head = pvBack(p, params.id) + '<div class="rp-big" style="padding:14px"><span>' + esc(p.name) + ' — ' + (+p.experience || 0) + ' سنة خبرة</span></div>';
        if (!l.length) { el.innerHTML = head + U.empty('لم يضف صور أعمال سابقة بعد'); return; }
        var i = 0, manual = false;
        el.innerHTML = head + '<div class="gl-t">أعمال سابقة (داخل التطبيق وخارجه)</div><div class="gl"><button type="button" class="gl-a gl-r" data-gl="-1" aria-label="السابق">' + icon('chevR', 26, '#fff') + '</button><img id="glImg" alt=""><button type="button" class="gl-a gl-l" data-gl="1" aria-label="التالي">' + icon('chevL', 26, '#fff') + '</button></div><div class="gl-n" id="glN"></div><p class="gl-c" id="glC"></p>';
        function show() { $('#glImg', el).src = String(l[i].img || ''); $('#glN', el).textContent = (i + 1) + ' / ' + l.length; $('#glC', el).textContent = String(l[i].cap || ''); }
        function step(d) { i = (i + d + l.length) % l.length; show(); }
        show();
        on(el, 'click', '[data-gl]', function (e, b) { manual = true; clearInterval(timer); step(+b.getAttribute('data-gl')); });
        if (l.length > 1) timer = setInterval(function () { if (!manual) step(1); }, 3000);
      }).catch(function (e) { el.innerHTML = U.errorRetry(e); });
    });
    return function () { clearInterval(timer); if (stop) stop(); };
  };

  /* =====================================================================
     طلباتي
     ===================================================================== */
  SQ.screens.requests = function (el, params, ctx) {
    ctx.bar({ title: 'طلباتي' });
    var items = null, recv = [], tab = 0, err = null, dead = false, timer = null;
    el.innerHTML = U.spinner();

    function tag(t, c, ic) { return '<span class="tg" style="background:' + tint(c, .12) + ';color:' + c + '">' + icon(ic, 14, c) + esc(t) + '</span>'; }
    var STATUS = { 'new': 'بانتظار تأكيدك', done: 'تمت الخدمة', failed: 'لم تنجح', not_agreed: 'لم نتفق' };
    function card(r) {
      var acc = String(r.accept == null ? 'accepted' : r.accept), st = String(r.status == null ? 'new' : r.status), t, a = '', id = esc(r.id);
      var ph = String(r.phone == null ? '' : r.phone);
      switch (acc) {
        case 'pending': t = tag('بانتظار رد مقدم الخدمة', '#2B8CF0', 'hourglass'); a = '<button type="button" class="btn-t" data-act="cancel" data-i="' + id + '">إلغاء الطلب</button>'; break;
        case 'accepted':
          if (st === 'new') {
            t = tag('قبل طلبك', '#1FA463', 'checkCircle');
            a = ph ? '<button type="button" class="btn" data-act="call" data-i="' + id + '">' + icon('phone', 18, '#fff') + 'اتصال</button><button type="button" class="btn" style="background:#1FA463;border-color:#1FA463" data-act="wa" data-i="' + id + '">' + icon('chat', 18, '#fff') + 'واتساب</button><button type="button" class="btn btn-o" data-act="rate" data-i="' + id + '">تمت الخدمة؟ أكّد</button>'
              : '<button type="button" class="btn btn-o" data-act="rate" data-i="' + id + '">قيّم</button>';
          } else t = tag(STATUS[st] || st, st === 'done' ? '#1FA463' : '#5B6F86', st === 'done' ? 'verified' : 'info');
          break;
        case 'declined': t = tag('اعتذر مقدم الخدمة', '#D64545', 'xCircle'); break;
        case 'expired': t = tag('انتهت المهلة دون رد', '#5B6F86', 'timerOff'); break;
        case 'lapsed': t = tag('أُغلق لعدم التأكيد', '#5B6F86', 'eventBusy'); break;
        case 'taken': t = tag('بدأت مع مقدم خدمة آخر', '#5B6F86', 'swap'); break;
        default: t = tag('ألغيت الطلب', '#5B6F86', 'block');
      }
      return '<div class="rq" data-p="' + esc(r.provider_id) + '"><div class="rq-h"><b>' + esc(r.provider_name || '') + '</b>' + t + '</div><div class="rq-s">' + esc(M.serviceName(String(r.service || ''))) + ' · ' + dm(r.ts) + '</div>' + (a ? '<div class="rq-a">' + a + '</div>' : '') + '</div>';
    }
    function recvCard(r) {
      var acc = String(r.accept == null ? 'accepted' : r.accept), cl = String(r.client == null ? 'new' : r.client), pc = r.confirm == null ? null : String(r.confirm), t;
      if (acc === 'pending') t = tag('بانتظار ردك', '#2B8CF0', 'hourglass');
      else if (acc === 'accepted') {
        if (cl === 'done' && pc === 'done') t = tag('خدمة مكتملة', '#1FA463', 'verified');
        else if (cl === 'failed' || cl === 'not_agreed' || pc === 'not_done') t = tag('لم تُحتسب', '#5B6F86', 'info');
        else t = tag('قبلتَه، بانتظار التأكيد', '#1FA463', 'checkCircle');
      } else if (acc === 'declined') t = tag('اعتذرت', '#D64545', 'xCircle');
      else if (acc === 'lapsed') t = tag('أُغلق لعدم التأكيد', '#5B6F86', 'eventBusy');
      else t = tag('انتهى', '#5B6F86', 'timerOff');
      return '<div class="rq rc" data-dash><div class="rq-h"><div class="grow"><div style="font-weight:700;font-size:16px">' + esc(M.serviceName(String(r.service || ''))) + '</div><div class="rq-s">طلب وصلك · ' + dm(r.ts) + '</div></div>' + t + '</div></div>';
    }
    function render() {
      if (err) { el.innerHTML = U.errorRetry(err); return; }
      if (!items) { el.innerHTML = U.spinner(); return; }
      var showRecv = S.loggedIn && tab === 1, list = showRecv ? recv : items, h = U.safetyNote();
      if (S.loggedIn) h += '<div class="seg"><button type="button" data-tab="0" style="' + (tab === 0 ? 'background:' + tint('#F59E0B', .14) + ';border-color:#F59E0B;color:#F59E0B' : '') + '">طلبتها أنا (' + items.length + ')</button><button type="button" data-tab="1" style="' + (tab === 1 ? 'background:' + tint('#1FA463', .14) + ';border-color:#1FA463;color:#1FA463' : '') + '">وصلتني (' + recv.length + ')</button></div>';
      if (!list.length) h += U.empty(showRecv ? 'لا توجد طلبات وصلتك بعد' : 'ما عندك طلبات بعد. افتح ملف مقدم خدمة واضغط "طلب الخدمة"', 'clock');
      else h += list.map(showRecv ? recvCard : card).join('');
      el.innerHTML = h;
    }
    function find(id) { for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i]; return null; }
    function load() {
      err = null;
      var pr = SQ.rpc('my_requests', { p_anon: S.anon });
      pr.then(function (r) {
        var next = S.loggedIn ? SQ.rpc('provider_requests', { p_id: S.pid, p_token: S.token }).then(function (x) { recv = x || []; }, function () { }) : Promise.resolve();
        return next.then(function () { return r; });
      }).then(function (r) {
        if (dead) return;
        if (!Array.isArray(r)) throw new Error('bad');
        items = S.notMine(r); render(); S.markReqsSeen(items);
        clearTimeout(timer);
        if (r.some(function (x) { return x.accept === 'pending'; })) timer = setTimeout(load, 20000);
      }).catch(function (e) { if (!dead) { err = e; render(); } });
    }
    function cancel(r) { SQ.rpc('cancel_request', { p_request: r.id, p_anon: S.anon }).then(load, function (e) { U.toast(SQ.errMsg(e)); }); }
    function wa(r) {
      var d = String(r.whatsapp != null ? r.whatsapp : r.phone).replace(/\D/g, '');
      SQ.openUrl('https://wa.me/' + d + '?text=' + encodeURIComponent('السلام عليكم، قبلت طلبي في تطبيق ساهلة لخدمة ' + M.serviceName(String(r.service || ''))));
    }
    function rate(r) {
      var outcome = 'done', stars = 0, comment = '', cname = '';
      function paint(ov) {
        var h = '<div class="chips" style="gap:6px">' + [['done', 'تمت الخدمة'], ['failed', 'لم تنجح'], ['not_agreed', 'لم نتفق']].map(function (o) { return '<button type="button" class="chip' + (outcome === o[0] ? ' on' : '') + '" data-o="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
        if (outcome !== 'not_agreed') {
          h += '<div class="mute" style="font-size:12px;margin-top:12px">التقييم اختياري</div><div class="rt-s">';
          for (var i = 1; i <= 5; i++) h += '<button type="button" data-s="' + i + '" aria-label="' + i + '">' + icon('star', 32, '#E0A21B').replace('fill="none"', i <= stars ? 'fill="#E0A21B"' : 'fill="none"') + '</button>';
          h += '</div><input type="text" id="rtN" maxlength="30" placeholder="اسمك (اختياري)" value="' + esc(cname) + '" style="margin-bottom:8px"><textarea id="rtC" rows="2" placeholder="تعليق (اختياري)" style="min-height:60px">' + esc(comment) + '</textarea>';
        }
        $('#rtB', ov).innerHTML = h;
        var c = $('#rtC', ov); if (c) c.addEventListener('input', function () { comment = c.value; });
        var nn = $('#rtN', ov); if (nn) nn.addEventListener('input', function () { cname = nn.value; });
      }
      U.dialog({
        title: 'كيف كانت الخدمة مع ' + SQ.shortName(String(r.provider_name || '')) + '؟', body: '<div id="rtB"></div>',
        onOpen: function (ov) {
          paint(ov);
          ov.addEventListener('click', function (e) {
            var o = e.target.closest('[data-o]'), s = e.target.closest('[data-s]');
            if (o) { outcome = o.getAttribute('data-o'); paint(ov); } else if (s) { var i = +s.getAttribute('data-s'); stars = stars === i ? 0 : i; paint(ov); }
          });
        },
        actions: [{ label: 'إلغاء' }, {
          label: 'إرسال', primary: true, cb: function () {
            SQ.rpc('add_review', { p_request: r.id, p_anon: S.anon, p_outcome: outcome, p_stars: (outcome === 'not_agreed' || stars === 0) ? null : stars, p_comment: comment.trim(), p_name: cname.trim() })
              .then(function () { U.toast('شكرًا لك'); load(); }, function (e) { U.toast(SQ.errMsg(e)); });
          }
        }]
      });
    }
    on(el, 'click', '[data-tab]', function (e, b) { tab = +b.getAttribute('data-tab'); render(); });
    on(el, 'click', '.rq', function (e, c) {
      var b = e.target.closest('[data-act]');
      if (b) {
        var r = find(b.getAttribute('data-i')), a = b.getAttribute('data-act'); if (!r) return;
        if (a === 'cancel') cancel(r); else if (a === 'call') location.href = 'tel:' + String(r.phone || '').replace(/[^\d+]/g, ''); else if (a === 'wa') wa(r); else if (a === 'rate') rate(r);
        return;
      }
      if (c.hasAttribute('data-dash')) ctx.go('/dash'); else ctx.go('/p/' + encodeURIComponent(c.getAttribute('data-p')));
    });
    load();
    return function () { dead = true; clearTimeout(timer); };
  };
})();
