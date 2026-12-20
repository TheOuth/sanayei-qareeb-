/* قريب (الويب الخفيف): شاشات مقدم الخدمة — لوحة الخدمات، ملفي، العمولة، الرسائل، تفاصيل الرسالة، طلب تغيير الاسم.
   نقل أمين من dashboard.dart و my_profile.dart و commission.dart و notifications.dart و notification_detail.dart و name_change.dart. */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, M = SQ.meta, esc = SQ.esc, on = U.on, icon = U.icon, $ = U.$;

  /* أيقونات إضافية */
  var IC = U.icons;
  IC.medal = '<circle cx="12" cy="9" r="6"/><path d="M8.2 14L7 22l5-3 5 3-1.2-8"/>';
  IC.heart = '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>';
  IC.celebrate = '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>';
  IC.sysUp = '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 16V9M9 12l3-3 3 3"/>';
  IC.trendDown = '<path d="M23 18l-9.5-9.5-5 5L1 6M17 18h6v-6"/>';
  IC.arrowDown = '<path d="M12 5v14M19 12l-7 7-7-7"/>';
  IC.doneAll = '<path d="M2 12l5 5L18 6M22 6L11 17"/>';
  IC.checklist = '<path d="M3 5l2 2 3-3M3 12l2 2 3-3M3 19l2 2 3-3M12 6h9M12 13h9M12 20h9"/>';
  IC.selectAll = '<rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3 3"/><path d="M8 12l3 3 5-6"/>';
  IC.deselect = '<rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3 3"/><path d="M9 9l6 6M15 9l-6 6"/>';
  IC.circle = '<circle cx="12" cy="12" r="9"/>';
  IC.bulb = '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>';
  IC.hourglass = IC.hourglass || '<path d="M6 2h12M6 22h12M7 2v4a5 5 0 0 0 2 4l3 2-3 2a5 5 0 0 0-2 4v4M17 2v4a5 5 0 0 1-2 4l-3 2 3 2a5 5 0 0 1 2 4v4"/>';

  U.css('provider',
    '.pv-c{background:#fff;border:1px solid var(--hair);border-radius:16px}.pv-p{padding:14px}' +
    '.pv-g{margin-top:10px}' +
    '.pv-tip{display:flex;align-items:flex-start;gap:6px;font-size:12.5px;line-height:1.5;color:var(--mute);padding-top:6px}.pv-tip .ic{margin-top:2px}' +
    '.pv-note{border-radius:16px;padding:14px;line-height:1.5;margin-bottom:10px}' +
    '.pv-hd{display:flex;align-items:center;gap:10px}.pv-hd h2{font-size:17px;font-weight:800}' +
    '.pv-vis{display:flex;align-items:center;gap:5px;margin-top:2px;font-size:12.5px;font-weight:600;cursor:pointer;background:none;border:0;padding:0;text-align:start}.pv-vis i{width:9px;height:9px;border-radius:50%;flex:none}' +
    '.pv-com{display:flex;align-items:center;gap:10px;width:100%;padding:14px;margin-bottom:12px;background:#FFF1E0;border:1px solid #F2B36B;border-radius:16px;cursor:pointer;text-align:start;color:#7A4300;font-weight:700;line-height:1.5}' +
    '.pv-stats{display:flex;background:#fff;border:1px solid var(--hair);border-radius:16px}.pv-st{flex:1;padding:10px 0;text-align:center;position:relative}.pv-st+.pv-st:before{content:"";position:absolute;inset-inline-start:0;top:12px;bottom:12px;width:1px;background:var(--hair)}' +
    '.pv-st div{display:flex;align-items:center;justify-content:center;gap:5px;font-size:19px;font-weight:800}.pv-st small{display:block;margin-top:2px;font-size:11.5px;color:var(--mute)}' +
    '.pv-sec{display:flex;align-items:center;gap:6px;padding:8px 0 2px;font-weight:800;font-size:15.5px}.pv-sec b{color:#fff;font-size:12px;font-weight:700;padding:1px 8px;border-radius:10px}' +
    '.pv-rq{margin-bottom:8px;padding:12px;background:#fff;border:1px solid var(--hair);border-radius:16px}.pv-rq.pend{background:#FFF8E1}' +
    '.pv-rq .top{display:flex;align-items:center;gap:8px}.pv-rq .top b{flex:1;min-width:0;font-weight:700}.pv-rq .top small{color:var(--mute);font-size:12px}' +
    '.pv-rq .sub{margin:4px 0 10px;color:var(--mute);font-size:12.5px}.pv-rq .two{display:flex;gap:10px}.pv-rq .two .btn{flex:1}' +
    '.pv-steps{display:flex;flex-wrap:wrap;gap:4px 14px;margin:6px 0}.pv-steps span{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;font-weight:600;color:var(--mute)}.pv-steps span.ok{color:var(--green)}' +
    '.pv-help{font-size:12.5px;line-height:1.5;font-weight:600;margin-bottom:0}' +
    '.pv-rq .btn{min-height:40px}.pv-rq .btn.gr{background:var(--green);border-color:var(--green)}' +
    '.pv-empty{display:flex;align-items:center;gap:10px;margin:4px 0 8px;padding:14px;background:#fff;border:1px solid var(--hair);border-radius:16px;color:var(--mute);line-height:1.5;font-size:13.5px}' +
    '.pv-hist summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:6px 0}.pv-hist summary::-webkit-details-marker{display:none}.pv-hist summary b{font-weight:800;font-size:15.5px;display:block}.pv-hist summary small{font-size:12px;color:var(--mute);display:block}.pv-hist[open] .pv-chv{transform:rotate(180deg)}.pv-hist .pv-chv{margin-inline-start:auto;color:var(--mute)}' +
    '.pv-bar{height:8px;border-radius:6px;background:#DDE6F0;overflow:hidden;margin-top:8px}.pv-bar i{display:block;height:100%;border-radius:6px;background:var(--blue)}.pv-bar.g i{background:var(--green)}' +
    '.pv-sw{display:flex;align-items:center;gap:12px;padding:12px 14px 0}.pv-sw .grow b{display:block;font-weight:700}.pv-sw .grow small{color:var(--mute);font-size:13px}' +
    '.pv-tg{position:relative;width:52px;height:32px;border-radius:16px;border:2px solid #76808C;background:#E4E8ED;cursor:pointer;flex:none;padding:0;transition:.15s}.pv-tg:after{content:"";position:absolute;top:50%;inset-inline-start:6px;width:16px;height:16px;border-radius:50%;background:#76808C;transform:translateY(-50%);transition:.15s}' +
    '.pv-tg.on{background:var(--blue);border-color:var(--blue)}.pv-tg.on:after{width:24px;height:24px;inset-inline-start:22px;background:#fff}' +
    '.pv-link{margin-top:8px;padding:10px;border-radius:12px;background:#F3F8FF;font-size:12.5px;color:var(--mute);direction:ltr;text-align:left;word-break:break-all}' +
    '.pv-two{display:flex;gap:8px;margin-top:10px}.pv-two .btn{flex:1}' +
    '.pv-field{display:flex;align-items:center;margin-bottom:10px;padding:10px 6px 10px 14px;background:#fff;border:1px solid var(--hair);border-radius:14px}.pv-field .grow small{display:block;color:var(--mute);font-size:12px}.pv-field .grow b{display:block;margin-top:2px;font-weight:800}.pv-field .grow b.v{font-size:18px;letter-spacing:.5px;direction:ltr;text-align:left}.pv-field .grow b.e{font-size:14px;color:var(--mute)}.pv-field .bt{border:0;background:none;width:42px;height:42px;display:grid;place-items:center;cursor:pointer}' +
    '@keyframes pvAcc{from{opacity:0;transform:translateY(-8px) scale(.98)}to{opacity:1;transform:none}}.pv-acc{animation:pvAcc .3s ease-out}' +
    '.pv-tile{width:78px;padding:10px 6px 8px;background:#fff;border:1px solid var(--hair);border-radius:16px;cursor:pointer;text-align:center;transition:.18s}.pv-tile.on{background:rgba(43,140,240,.08);border:2px solid var(--blue);padding:9px 5px 7px}.pv-tile .lg{width:46px;height:46px;margin:0 auto;display:grid;place-items:center}.pv-tile .lg img{width:46px;height:46px;object-fit:contain}.pv-tile .lg i{width:46px;height:46px;border-radius:12px;display:grid;place-items:center;font-style:normal;font-size:22px;font-weight:900}.pv-tile span{display:block;margin-top:6px;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pv-tile.on span{font-weight:800;color:var(--blue)}' +
    '.pv-hero{padding:16px;border-radius:18px;background:linear-gradient(to left,#2E86DE,#5BB0FF);color:#fff}.pv-hero h3{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:800}.pv-hero p{margin:10px 0 0;line-height:1.7;font-size:14.5px;white-space:pre-line}.pv-hero p+p{margin-top:8px;font-weight:700;font-size:14px}' +
    '.pv-due{display:flex;align-items:center;gap:12px;padding:8px 14px;margin-top:8px;background:#fff;border:1px solid var(--hair);border-radius:16px}.pv-due .grow b{display:block;font-weight:500;font-size:14px}.pv-due .grow small{color:var(--mute);font-size:12px}.pv-due>b{font-weight:700;font-size:14px}' +
    '.pv-nl{display:flex;flex-direction:column;gap:8px}.pv-n{display:flex;align-items:center;gap:12px;padding:12px 14px;background:#fff;border:1px solid var(--hair);border-radius:16px;cursor:pointer;user-select:none;-webkit-user-select:none}.pv-n.un{background:#E3F0FD;border-color:rgba(43,140,240,.4)}.pv-n.un.dn{background:#FFEDED;border-color:rgba(214,69,69,.35)}.pv-n.pk{background:#FDE8E8;border-color:rgba(214,69,69,.5)}' +
    '.pv-n .lead{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none;position:relative}.pv-n .lead img{width:40px;height:40px}.pv-n .lead .dw{position:absolute;bottom:-3px;inset-inline-start:-3px;width:20px;height:20px;border-radius:50%;background:var(--red);display:grid;place-items:center}' +
    '.pv-n .mid{flex:1;min-width:0}.pv-n .tt{display:flex;align-items:center;gap:7px}.pv-n .tt b{flex:1;min-width:0;font-weight:600}.pv-n.un .tt b{font-weight:800}.pv-n .tt i{width:9px;height:9px;border-radius:50%;background:var(--blue);flex:none}.pv-n.dn .tt i{background:var(--red)}.pv-n .tt em{font-style:normal;background:var(--blue);color:#fff;font-size:10px;font-weight:700;padding:1px 7px;border-radius:8px}.pv-n.dn .tt em{background:var(--red)}' +
    '.pv-n .bd{margin-top:4px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}.pv-n .ag{margin-top:4px;font-size:11px;color:var(--mute)}.pv-n input{width:22px;height:22px;accent-color:var(--blue);flex:none}' +
    '.pv-dt{padding:18px;background:#fff;border:1px solid var(--hair);border-radius:18px}.pv-dt h2{font-size:19px;font-weight:800;line-height:1.5}.pv-dt small{display:block;margin-top:4px;font-size:12px;color:var(--mute)}.pv-dt hr{border:0;border-top:1px solid var(--hair);margin:14px 0}.pv-dt p{margin:0;font-size:15.5px;line-height:1.9;white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text}' +
    '.pv-ln{display:flex;margin-top:10px}.pv-ln a{direction:ltr;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:inline-block;max-width:100%}' +
    '.pv-nm{padding:12px;border-radius:12px;margin-bottom:14px;display:flex;gap:8px;align-items:flex-start;font-weight:700;line-height:1.5;white-space:pre-line}' +
    '.pv-cnt{text-align:end;font-size:12px;color:var(--mute);margin-top:-8px;margin-bottom:10px}');

  function fi(kind, size, col) {
    return '<svg class="ic" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="' + col + '"/>' + (kind === 'ok' ? '<path d="M8 12.5l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M9 9l6 6M15 9l-6 6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>') + '</svg>';
  }
  function tip(ic, t, c) { c = c || '#5B6F86'; return '<div class="pv-tip" style="color:' + c + '">' + icon(ic, 15, c) + '<span>' + esc(t) + '</span></div>'; }
  function live(el) { return el.isConnected; }
  function guard(el, ctx, title) {
    ctx.bar({ title: title });
    if (!S.loggedIn) { SQ.replace('/login'); return false; }
    return true;
  }
  function showBan(el) {
    el.innerHTML = '<div id="pvBan"></div>'; var h = $('#pvBan', el);
    (U.bannedView ? Promise.resolve() : SQ.loadScript('auth')).then(function () { if (live(el)) U.bannedView(h); }).catch(function (e) { if (live(el)) h.innerHTML = U.errorRetry(e); });
  }
  function forbidden(e) { return e && e.code === 'forbidden'; }
  function ago(ts) {
    var m = Math.floor((Date.now() - ts) / 60000);
    if (m < 60) return 'قبل ' + (m < 1 ? 1 : m) + ' دقيقة';
    if (m < 1440) return 'قبل ' + Math.floor(m / 60) + ' ساعة';
    return 'قبل ' + Math.floor(m / 1440) + ' يوم';
  }
  function copyText(text, msg) {
    function fb() { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* ignore */ } t.remove(); }
    var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(fb) : (fb(), Promise.resolve());
    p.then(function () { U.toast(msg); });
  }

  /* ======================= لوحة الخدمات ======================= */
  function dashboard(el, params, ctx) {
    if (!guard(el, ctx, 'لوحة الخدمات')) return;
    var me = null, reqs = [], err = null, busy = {}, byId = {}, tabSel = -1;
    el.innerHTML = U.spinner();
    function loadAll() {
      return SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (m) {
        var rq = Promise.resolve([]);
        if (m.status === 'approved') rq = SQ.rpc('provider_requests', { p_id: S.pid, p_token: S.token }).then(function (r) { return Array.isArray(r) ? r : []; }).catch(function () { return []; });
        return rq.then(function (r) { S.setMe(String(m.name == null ? '' : m.name), String(m.photo == null ? '' : m.photo)); if (!live(el)) return; me = m; reqs = r; err = null; draw(); });
      }).catch(function (e) {
        if (!live(el)) return;
        if (forbidden(e)) { S.signOut(); SQ.replace('/'); return; }
        err = e; draw();
      });
    }
    function finished(r) { var cl = String(r.client == null ? 'new' : r.client), pc = r.confirm == null ? null : String(r.confirm); return (cl === 'done' && pc === 'done') || cl === 'failed' || cl === 'not_agreed' || pc === 'not_done'; }
    function csText(s) { return { 'new': 'لم يؤكد', done: 'تمت الخدمة', failed: 'لم تنجح', not_agreed: 'لم نتفق' }[s] || s; }
    function section(ic, c, title, n) { return '<div class="pv-sec">' + icon(ic, 19, c) + '<span>' + title + '</span>' + (n > 0 ? '<b style="background:' + c + '">' + n + '</b>' : '') + '</div>'; }
    function placeLine(r) {
      var h = String(r.hood || '').trim(), l = String(r.landmark || '').trim(); if (!h && !l) return '';
      return '<div class="sub" style="display:flex;gap:4px;align-items:flex-start;font-weight:700;color:var(--navy)">' + icon('pin', 14, '#2B8CF0') + '<span>' + esc([h ? 'الحي: ' + h : '', l ? 'قرب ' + l : ''].filter(Boolean).join(' · ')) + '</span></div>';
    }
    function reqCard(r) {
      byId[String(r.id)] = r;
      var acc = String(r.accept == null ? 'accepted' : r.accept), id = esc(r.id), title = '<b>' + esc(M.serviceName(String(r.service == null ? '' : r.service))) + '</b>', body;
      if (acc === 'pending') {
        body = '<div class="top">' + title + '<small>' + ago(+r.ts) + '</small></div><div class="sub">عميل يطلب هذه الخدمة. اقبل ليظهر له رقمك.</div>' + placeLine(r) + (r.commission != null ? '<div class="rcm">' + icon('wallet', 14, '#2B8CF0') + '<span>' + esc(U.commissionLine(r.commission)) + '</span></div>' : '') + '<div class="two"><button type="button" class="btn gr" data-acc="' + id + '">قبول</button><button type="button" class="btn btn-o" data-rej="' + id + '">اعتذار</button></div>';
      } else if (acc === 'accepted') {
        var cl = String(r.client == null ? 'new' : r.client), pc = r.confirm == null ? null : String(r.confirm);
        var complete = cl === 'done' && pc === 'done', closed = cl === 'failed' || cl === 'not_agreed' || pc === 'not_done', help, hc = '#5B6F86';
        if (complete) { help = 'خدمة مكتملة ✓ أُضيفت إلى ملفك وتُحتسب في شارتك.'; hc = '#1FA463'; }
        else if (closed) help = cl === 'not_agreed' ? 'أغلق الزبون الطلب (لم تتفقا).' : 'لم تُحتسب هذه الخدمة.';
        else if (pc == null) { help = cl === 'done' ? 'الزبون أكّد إنجاز الخدمة. أكّدها أنت الآن لتُضاف إلى ملفك.' : 'أنجزت الخدمة؟ أكّدها الآن. لا تُحتسب لك إلا بتأكيد الطرفين.'; hc = '#2B8CF0'; }
        else { help = 'بانتظار تأكيد الزبون. الخدمة لا تُضاف إلى ملفك وشارتك حتى يؤكد.'; hc = '#B45309'; }
        var step = function (who, ok, no) { return '<span class="' + (ok ? 'ok' : '') + '">' + (ok ? fi('ok', 18, '#1FA463') : no ? fi('no', 18, '#D64545') : icon('circle', 18, '#5B6F86')) + esc(who) + '</span>'; };
        body = '<div class="top">' + title + '<small>' + ago(+r.ts) + '</small></div>' + placeLine(r) + '<div class="pv-steps">' +
          step('الزبون: ' + (cl === 'done' ? 'أكّد' : cl === 'new' ? 'لم يؤكد' : csText(cl)), cl === 'done', cl === 'failed' || cl === 'not_agreed') +
          step('أنت: ' + (pc === 'done' ? 'أكّدت' : pc === 'not_done' ? 'لم تتم' : 'لم تؤكد'), pc === 'done', pc === 'not_done') + '</div>' +
          '<div class="pv-help" style="color:' + hc + '">' + esc(help) + '</div>';
        if (r.dispute) {
          var dt = { pending: ['⏳ اعتراضك قيد المراجعة من الإدارة.', '#2B8CF0'], accepted: ['✓ قُبل اعتراضك واحتُسبت الخدمة.', '#1FA463'], rejected: ['✕ رُفض الاعتراض.' + (r.dispute_note ? ' ' + r.dispute_note : ''), '#D64545'] }[r.dispute] || ['', '#5B6F86'];
          body += '<div class="pv-help" style="color:' + dt[1] + ';font-weight:700;margin-top:6px">' + esc(dt[0]) + '</div>';
        } else if (r.can_dispute === true) {
          body += '<button type="button" class="btn btn-o mt8" data-ds="' + id + '" style="min-height:40px">' + icon('info', 18) + 'اعتراض وطلب مراجعة الإدارة</button>';
        }
        if (!complete && !closed) {
          body += '<div class="two" style="margin-top:8px">' + (pc == null ? '<button type="button" class="btn" data-cf="' + id + '">أكّدت إنجاز الخدمة</button>' : '') +
            (pc === 'done' && cl === 'new' ? '<button type="button" class="btn btn-o" data-rm="' + id + '">' + icon('bell', 18) + 'ذكّر الزبون بالتأكيد</button>' : '') + '</div>';
        }
      } else {
        var t = { declined: 'اعتذرت', expired: 'انتهت المهلة دون رد', lapsed: 'أُغلق لعدم التأكيد', taken: 'بدأ العميل مع مقدم خدمة آخر' }[acc] || acc;
        body = '<div class="top">' + title + '<small>' + esc(t) + ' · ' + ago(+r.ts) + '</small></div>';
      }
      return '<div class="pv-rq' + (acc === 'pending' ? ' pend' : '') + '">' + body + '</div>';
    }
    function draw() {
      if (err) { el.innerHTML = U.errorRetry(err); return; }
      var status = String(me.status == null ? '' : me.status);
      if (status === 'banned') { showBan(el); return; }
      byId = {};
      var jobs = +me.jobs || 0;
      var fresh = reqs.filter(function (r) { return r.accept === 'pending'; });
      var active = reqs.filter(function (r) { return r.accept === 'accepted' && !finished(r); });
      var hist = reqs.filter(function (r) { return r.accept !== 'pending' && !(r.accept === 'accepted' && !finished(r)); });
      var waitingMe = active.filter(function (r) { return r.confirm == null && r.client === 'done'; }).length;
      var visible = me.available === true;
      var tab = tabSel;
      if (tab < 0) tab = fresh.length ? 0 : (active.length ? 1 : 0);
      var h = '<div class="dhero"><div class="dh-t">' + U.avatar(me.photo, me.name || '', 54) + '<div class="grow"><h2>أهلًا ' + esc(SQ.shortName(String(me.name || ''))) + (M.tierOfProvider(me) ? ' <span class="phb" data-btip="' + esc(me.id == null ? S.pid : me.id) + '">' + U.tierBadge(me, 20) + '</span>' : ' 👋') + '</h2>';
      if (status === 'approved') {
        h += '<button type="button" class="dh-vis" data-go="/me"><i class="' + (visible ? 'on' : '') + '"></i><span>' +
          esc(visible ? 'ملفك ظاهر للزبائن' : (me.flag === true ? 'ملفك غير ظاهر الآن لأنك خارج ساعات العمل (' + SQ.t12(me.from) + ' - ' + SQ.t12(me.to) + ')' : 'ملفك غير ظاهر لأن حالتك «غير متاح» — فعّلها من «ملفي»')) + '</span></button>';
      }
      h += '</div></div>';
      if (status === 'approved') {
        var rp = me.reply_pct == null ? '—' : Math.max(0, Math.min(100, Math.round(+me.reply_pct))) + '%';
        function kp(n, label, t) { return '<' + (t != null ? 'button type="button" data-tab="' + t + '"' : 'div') + ' class="dk' + (t === tab ? ' on' : '') + '"><b>' + n + '</b><span>' + label + '</span></' + (t != null ? 'button' : 'div') + '>'; }
        h += '<div class="dks">' + kp(fresh.length, 'جديدة', 0) + kp(active.length, 'قيد التنفيذ', 1) + kp(jobs, 'مكتملة', 2) + kp(rp, 'سرعة الرد', null) + '</div>';
      }
      h += '</div>';
      if (status === 'pending') h += '<div class="pv-note" style="background:#E3F0FD">حسابك قيد المراجعة. سنتواصل معك على الواتساب للتحقق ثم يظهر ملفك للزبائن.</div>';
      else if (status !== 'approved') h += '<div class="pv-note" style="background:#FFE3E3">حسابك غير مفعّل حاليًا. تواصل مع الدعم.</div>';
      if (status === 'approved' && (+me.commission_due || 0) > 0) {
        h += '<button type="button" class="pv-com" data-go="/commission">' + icon('wallet', 24, '#E67E22') + '<span class="grow">عمولة مستحقة ' + Math.round(+me.commission_due) + ' جنيه — اضغط لعرض رسالة الإدارة وإرسال الإشعار</span>' + icon('chevL', 24, '#E67E22') + '</button>';
      }
      if (status === 'approved') {
        h += '<div class="dtabs">' + [['جديدة', fresh.length], ['قيد التنفيذ', active.length], ['السجل', hist.length]].map(function (t, i) { return '<button type="button" data-tab="' + i + '" class="' + (tab === i ? 'on' : '') + '">' + t[0] + (t[1] ? ' <em>' + t[1] + '</em>' : '') + '</button>'; }).join('') + '</div>';
        if (tab === 0) {
          if (fresh.length) h += tip('bulb', 'اقبل أو اعتذر بسرعة؛ تنتظر مهلة الطلب ساعتين.') + '<div style="height:6px"></div>' + fresh.map(reqCard).join('');
          else h += '<div class="pv-empty">' + icon('inbox', 24, '#5B6F86') + '<span class="grow">' + esc(visible ? 'لا توجد طلبات جديدة الآن. سنُنبّهك فور وصول طلب جديد.' : 'لا توجد طلبات. ملفك غير ظاهر للزبائن حاليًا.') + '</span></div>';
        } else if (tab === 1) {
          if (waitingMe > 0) h += tip('bulb', waitingMe + ' خدمة أكّد الزبون إنجازها وتنتظر تأكيدك.', '#2B8CF0') + '<div style="height:6px"></div>';
          h += active.length ? active.map(reqCard).join('') : '<div class="pv-empty">' + icon('inbox', 24, '#5B6F86') + '<span class="grow">لا توجد خدمات قيد التنفيذ.</span></div>';
        } else {
          h += hist.length ? '<div class="mute sm" style="margin:0 2px 8px">آخر 60 يومًا: المكتملة والمعتذَر عنها والمنتهية</div>' + hist.map(reqCard).join('') : '<div class="pv-empty">' + icon('inbox', 24, '#5B6F86') + '<span class="grow">السجل فارغ.</span></div>';
        }
        h += '<div style="height:14px"></div>' + U.myServicesCard(me, true) + '<div style="height:10px"></div>' + U.safetyNote(true);
      }
      el.innerHTML = h + '<div style="height:30px"></div>';
    }
    function respond(id, accept) {
      if (!accept) return doRespond(id, false);
      if (!byId[id] || busy[id]) return;
      U.safetyConfirm(true, 'فهمت، قبول الطلب', byId[id].commission).then(function (ok) { if (ok && live(el)) doRespond(id, true); });
    }
    function doRespond(id, accept) {
      var r = byId[id]; if (!r || busy[id]) return; busy[id] = 1;
      SQ.rpc('provider_respond_request', { p_id: S.pid, p_token: S.token, p_request: r.id, p_accept: accept }).then(function (res) {
        if (!live(el)) return;
        if (res && typeof res === 'object') {
          if (res.ok === true) U.toast(accept ? 'تم القبول. ظهر رقمك للزبون وسيتصل بك' : 'تم الاعتذار');
          else U.toast(res.state === 'expired' ? 'انتهت مهلة هذا الطلب' : 'لم يعد الطلب متاحًا');
        }
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { delete busy[id]; if (live(el)) loadAll(); });
    }
    function send(r, done, amt) {
      SQ.rpc('provider_confirm_request', { p_id: S.pid, p_token: S.token, p_request: r.id, p_done: done, p_amount: amt }).then(function () { if (live(el)) loadAll(); }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); });
    }
    function confirmDlg(r) {
      U.dialog({
        title: 'هل تمت الخدمة؟',
        body: '<div>' + esc(M.serviceName(String(r.service == null ? '' : r.service)) + ' — ' + (r.channel === 'call' ? 'اتصال' : 'واتساب')) + '</div><label class="fld mt12" style="margin:10px 0 0"><span class="fld-l">المبلغ المتفق عليه (جنيه)</span><input type="number" inputmode="decimal" id="pvAmt"></label>',
        actions: [
          { label: 'لم تتم', cb: function () { send(r, false, null); } },
          { label: 'تمت', primary: true, cb: function (h) { var t = String(h.el.querySelector('#pvAmt').value).trim(), n = t === '' ? NaN : Number(t); send(r, true, isFinite(n) ? n : null); } }]
      });
    }
    function remind(id) {
      var r = byId[id]; if (!r) return;
      SQ.rpc('provider_remind_client', { p_id: S.pid, p_token: S.token, p_request: r.id }).then(function (res) {
        var st = res && typeof res === 'object' ? String(res.state == null ? '' : res.state) : '';
        U.toast(res && typeof res === 'object' && res.ok === true ? 'أرسلنا تذكيرًا للزبون' : (st === 'too_soon' ? 'ذكّرته مؤخرًا. جرّب بعد عدة ساعات' : 'الطلب مغلق'));
      }).catch(function (e) { U.toast(SQ.errMsg(e)); });
    }
    on(el, 'click', '[data-tab]', function (e, b) { tabSel = +b.getAttribute('data-tab'); draw(); });
    on(el, 'click', '[data-acc]', function (e, b) { respond(b.getAttribute('data-acc'), true); });
    on(el, 'click', '[data-rej]', function (e, b) { respond(b.getAttribute('data-rej'), false); });
    on(el, 'click', '[data-cf]', function (e, b) { var r = byId[b.getAttribute('data-cf')]; if (r) confirmDlg(r); });
    on(el, 'click', '[data-rm]', function (e, b) { remind(b.getAttribute('data-rm')); });
    loadAll();
  }
  SQ.screens.dashboard = dashboard;
  SQ.screens.dash = dashboard;

  /* ======================= ملفي ======================= */
  SQ.screens.myProfile = function (el, params, ctx) {
    if (!guard(el, ctx, 'ملفي')) return;
    var me = null, err = null;
    el.innerHTML = U.spinner();
    function loadMe() {
      return SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (m) {
        S.setMe(String(m.name == null ? '' : m.name), String(m.photo == null ? '' : m.photo));
        if (!live(el)) return; me = m; err = null; draw();
      }).catch(function (e) {
        if (!live(el)) return;
        if (forbidden(e)) { S.signOut(); SQ.replace('/'); return; }
        err = e; draw();
      });
    }
    var MISS = { photo: 'الصورة', bio: 'الوصف (20 حرفًا)', hood: 'الحي', price: 'أدنى سعر', price_max: 'أعلى سعر', experience: 'سنوات الخبرة', password: 'كلمة السر', email: 'تأكيد البريد (من تعديل الملف)' };
    function link() { return SQ.profileLink(String(me.username == null ? '' : me.username)); }
    function draw() {
      if (err) { el.innerHTML = U.errorRetry(err); return; }
      var status = String(me.status == null ? '' : me.status);
      if (status === 'banned') { showBan(el); return; }
      if (me.id == null) me.id = S.pid;
      var jobs = +me.jobs || 0, tier = M.tierOfProvider(me), rk0 = ['', 'gray', 'green', 'blue', 'gold'].indexOf(tier), next = rk0 >= 4 ? null : rk0 >= 3 ? 100 : rk0 >= 2 ? 25 : 5, gs = String(me.gray_status == null ? '' : me.gray_status);
      var pct = +me.pct || 0, missing = Array.isArray(me.missing) ? me.missing : [], user = String(me.username == null ? '' : me.username), lk = link();
      var h = '<div class="pv-c pv-p" style="padding:16px"><div class="row" style="gap:12px">' + U.avatar(me.photo, me.name || '', 74) + '<div class="grow"><div class="row" style="gap:6px"><b style="font-size:18px;font-weight:800;min-width:0;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(me.name || '') + '</b>' + U.tierBadge(me, 18, true) + '</div>' + (tier ? '<div class="btip-box" data-for="' + esc(me.id) + '"></div>' : '') +
        (user ? '<div class="ltr" style="color:#2B8CF0;font-weight:600;font-size:13px;direction:ltr;text-align:start">@' + esc(user) + '</div>' : '') + '<div style="margin-top:2px">' + U.seenLabel({ seen_s: 0 }) + '</div><div style="margin-top:4px"><span class="vw">' + icon('eye', 13, 'currentColor') + (+me.views || 0) + ' مشاهدة · آخر 30 يوم</span></div><div style="margin-top:6px">' + U.joinedChip(me) + '</div></div></div>' +
        '<button type="button" class="btn mt12" data-go="/edit" style="min-height:46px">' + icon('edit', 18, '#fff') + 'تعديل الملف</button>' +
        (status === 'approved' ? '<button type="button" class="btn btn-o mt8" data-go="/p/' + esc(S.pid) + '" style="min-height:44px">' + icon('eye', 18) + 'شاهد ملفك كما يراه الزبون</button>' : '') + '</div><div style="height:10px"></div>';
      if (status === 'pending') h += '<div class="pv-note" style="background:#E3F0FD">حسابك قيد المراجعة. سنتواصل معك على الواتساب للتحقق ثم يظهر ملفك للزبائن.</div>';
      if (status !== 'pending' && status !== 'approved') h += '<div class="pv-note" style="background:#FFE3E3">حسابك غير مفعّل حاليًا. تواصل مع الدعم.</div>';
      if (me.birth_date == null) h += '<div class="pv-note" style="background:#FFF4D6;padding:12px">أضف تاريخ ميلادك الحقيقي من "تعديل الملف" (مطلوب 18+).</div>';
      var ful = pct >= 100;
      h += '<div class="pv-c pv-p" id="pvComp" style="cursor:pointer"><div class="row"><b style="font-weight:800">اكتمال الملف</b><span class="grow"></span><b style="font-weight:800;color:' + (ful ? '#1FA463' : '#2B8CF0') + '">' + pct + '%</b></div><div class="pv-bar' + (ful ? ' g' : '') + '"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>' +
        (pct < 100 && missing.length ? tip('bulb', 'ينقصك: ' + missing.map(function (k) { return MISS[k] || k; }).join('، '), '#B45309') : tip('checkCircle', 'ملفك مكتمل. الملفات المكتملة تظهر أعلى في القوائم.', '#1FA463')) + '<div class="mute" style="margin-top:6px;font-size:12px">اضغط لعرض التفاصيل ›</div></div>';
      if (status === 'approved') {
        h += '<div style="height:4px"></div><div class="pv-c" style="padding-bottom:12px"><div class="pv-sw"><div class="grow"><b>أنا متاح الآن</b><small>' + esc(me.available === true ? 'ملفك ظاهر للزبائن' : me.flag === true ? 'خارج ساعات العمل (' + SQ.t12(me.from) + ' - ' + SQ.t12(me.to) + ')' : 'غير ظاهر في القوائم') + '</small></div><button type="button" class="pv-tg' + (me.flag === true ? ' on' : '') + '" id="pvTg" role="switch" aria-checked="' + (me.flag === true) + '" aria-label="أنا متاح الآن"></button></div><div style="padding:0 16px">' + tip('bulb', 'أوقفه عندما تكون مشغولًا حتى لا تصلك طلبات لا تستطيع تلبيتها. ساعات العمل تُعدَّل من «تعديل الملف».') + '</div></div>';
        h += '<div style="height:4px"></div><div class="pv-c pv-p" id="pvTrust" style="cursor:pointer"><div class="row" style="gap:8px">' + (tier ? '<img src="img/badge-' + esc(tier) + '.png" width="36" height="36" alt="">' : '') + '<b class="grow" style="font-weight:800">' + esc(tier ? 'شارة ' + M.tierName(tier) : 'لم تحصل على شارة بعد') + '</b><span>' + jobs + ' خدمة مكتملة</span>' + icon('info', 18, '#2B8CF0') + '</div>' +
          (gs === 'pending' ? tip('hourglass', 'ملفك مكتمل ✓ وينتظر موافقة الإدارة على الشارة الرمادية.', '#2B8CF0') : '') + (gs === 'doc_requested' ? '<button type="button" class="btn mt8" data-go="/verify" style="min-height:42px">🪪 الحصول على شارة التوثيق التوثيق</button>' : '') + (gs === 'doc_sent' ? tip('hourglass', 'وثيقتك وصلت وتنتظر مراجعة الإدارة.', '#2B8CF0') : '') + (gs === 'none' && pct < 100 ? tip('bulb', 'أكمل ملفك 100% لتُراجَع للحصول على الشارة الرمادية.') : '') +
          (next != null ? '<div class="pv-bar" style="margin-top:10px"><i style="width:' + Math.max(0, Math.min(100, jobs / next * 100)) + '%"></i></div><div class="mute" style="margin-top:4px;font-size:12px">باقي ' + (next - jobs) + ' خدمة للشارة التالية</div>' : '') +
          tip('touch', 'اضغط لمعرفة كيف تحصل على كل شارة. تُحتسب الخدمة عندما يؤكدها الزبون وتؤكدها أنت.') + '</div>';
      }
      h += '<div style="height:4px"></div><div class="pv-c pv-p"><b style="font-weight:800">رابط ملفك</b><div class="pv-link">' + esc(lk) + '</div><div class="pv-two"><button type="button" class="btn btn-o" id="pvCopy">' + icon('copy', 18) + 'نسخ</button><button type="button" class="btn" id="pvShare">' + icon('share', 18, '#fff') + 'مشاركة</button></div>' + tip('bulb', 'شارك رابطك مع زبائنك ليطلبوك مباشرة.') + '</div>' +
        '<div style="height:16px"></div><button type="button" class="btn btn-o danger" data-go="/delete-account">حذف حسابي</button><div style="height:30px"></div>';
      el.innerHTML = h;
    }
    on(el, 'click', '#pvTg', function (e, b) {
      var v = !(me && me.flag === true); b.classList.toggle('on', v);
      SQ.rpc('set_available', { p_id: S.pid, p_token: S.token, p_value: v }).then(function () { if (live(el)) loadMe(); }).catch(function (er) { U.toast(SQ.errMsg(er)); if (live(el)) draw(); });
    });
    on(el, 'click', '[data-ds]', function (e, t) {
      var rid = t.getAttribute('data-ds');
      U.dialog({ title: 'اعتراض على الخدمة',
        body: '<p class="dlg-p" style="font-size:12.5px;line-height:1.7">اشرح للإدارة ماذا حدث (10 أحرف على الأقل). ستراجع الإدارة الطلب وتبلغك بالنتيجة، وإذا قبلته تُحتسب الخدمة وتُضاف إلى ملفك. يمكنك الاعتراض خلال 14 يومًا، بحد أقصى 5 اعتراضات في الشهر.</p><textarea id="dsTx" rows="4" maxlength="600" style="width:100%" placeholder="مثال: أنجزت الخدمة والزبون لم يؤكد"></textarea><div id="dsEr" style="color:#D64545;font-size:12.5px;font-weight:700;margin-top:6px"></div>',
        actions: [{ label: 'إلغاء' }, { label: 'إرسال الاعتراض', primary: true, cb: function (h) {
          var tx = h.el.querySelector('#dsTx').value.trim(), er = h.el.querySelector('#dsEr');
          if (tx.length < 10) { er.textContent = 'اكتب 10 أحرف على الأقل'; return false; }
          SQ.rpc('provider_open_dispute', { p_id: S.pid, p_token: S.token, p_request: rid, p_reason: tx }).then(function (r) {
            if (r === 'ok') { h.close(); U.toast('وصل اعتراضك للإدارة'); if (live(el)) loadAll(); return; }
            er.textContent = { short: 'اكتب 10 أحرف على الأقل', not_eligible: 'لا يمكن الاعتراض على هذا الطلب', too_early: 'انتظر 3 أيام من تأكيدك قبل الاعتراض', expired: 'انتهت مهلة الاعتراض (14 يومًا)', exists: 'سبق أن اعترضت على هذا الطلب', limit: 'وصلت الحد الأقصى للاعتراضات هذا الشهر' }[r] || 'تعذّر الإرسال';
          }).catch(function (e2) { er.textContent = SQ.errMsg(e2); });
          return false;
        } }] });
    });
    on(el, 'click', '#pvComp', function () {
      if (!me) return;
      var ms = {}; (Array.isArray(me.missing) ? me.missing : []).forEach(function (k) { ms[k] = 1; });
      var ord = [['photo', 'الصورة الشخصية (30%)'], ['bio', 'الوصف، 20 حرفًا على الأقل (25%)'], ['hood', 'اسم الحي (15%)'], ['price', 'أدنى سعر'], ['price_max', 'أعلى سعر'], ['experience', 'سنوات الخبرة'], ['email', 'تأكيد البريد الإلكتروني'], ['password', 'كلمة السر']];
      var known = {}; ord.forEach(function (o) { known[o[0]] = 1; });
      Object.keys(ms).forEach(function (k) { if (!known[k]) ord.push([k, MISS[k] || k]); });
      var rows = ord.filter(function (o) { return o[0] !== 'email' && o[0] !== 'password' || ms[o[0]]; }).map(function (o) {
        var done = !ms[o[0]], c = done ? '#1FA463' : '#E08A00';
        return '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:6px;border-radius:12px;border:1px solid ' + c + '55;background:' + c + '14;font-size:13px;font-weight:700"><span style="color:' + c + '">' + (done ? '✓' : '!') + '</span><span style="flex:1;' + (done ? 'color:' + c : '') + '">' + esc(o[1]) + '</span>' + (done ? '' : '<button type="button" class="btn" data-ed="1" style="min-height:28px;height:28px;padding:0 12px;font-size:12px;background:' + c + '">تعديل</button>') + '</div>';
      }).join('');
      var hd = U.dialog({ title: 'اكتمال الملف ' + pct + '%', body: '<div style="max-height:60vh;overflow:auto">' + rows + '</div>', actions: [{ label: 'إغلاق' }] });
      hd.el.addEventListener('click', function (e) { if (e.target.closest('[data-ed]')) { hd.close(); SQ.go('/edit'); } });
    });
    on(el, 'click', '#pvTrust', function () { if (me) { var id = me.id == null ? S.pid : me.id; U._p[id] = me; SQ.badgeFrom = { id: String(id), own: true }; SQ.go('/badge/' + encodeURIComponent(id)); } });
    on(el, 'click', '#pvCopy', function () { copyText(link(), 'تم نسخ الرابط'); });
    on(el, 'click', '#pvShare', function () { U.shareCardDialog(me); });
    loadMe();
  };

  /* ======================= العمولة ======================= */
  SQ.screens.commission = function (el, params, ctx) {
    if (!guard(el, ctx, 'رسالة من الإدارة')) return;
    var d = null, err = null, pick = null, rimg = '', rref = '', ramt = '', rbusy = false;
    el.innerHTML = U.spinner();
    function keepIn() {}
    function rbox(total) {
      var r = d.receipt && typeof d.receipt === 'object' ? d.receipt : null, st = r ? String(r.status) : '';
      if (st === 'pending') return '<div class="pv-note" style="background:#E3F0FD;color:#2B8CF0;font-weight:700">إيصالك بمبلغ ' + n(r.amount) + ' جنيه قيد المراجعة. تصلك النتيجة في صندوق الرسائل، وتُحذف صورة الإيصال فور القرار.</div>';
      if (!ramt) ramt = String(Math.round(total));
      return '<div class="pv-c pv-p"><b style="font-weight:800;font-size:16px">أرسل إيصال التحويل</b><div class="mute" style="font-size:12.5px;line-height:1.6;margin:4px 0 8px">بعد التحويل ارفع صورة الإيصال هنا. تُحذف الصورة بشكل فوري بعد المراجعة، والهدف منها حماية مستخدمي التطبيق من المحتالين.</div>' +
        (st === 'rejected' ? '<div style="color:#D64545;font-weight:700;font-size:13px;margin-bottom:6px">لم يُقبل إيصالك السابق' + (r.note ? ': ' + esc(r.note) : '') + '. أعد الإرسال.</div>' : '') +
        '<label class="field"><span>المبلغ المحوَّل (جنيه)</span><input id="rcA" inputmode="numeric" value="' + esc(ramt) + '"></label>' +
        '<label class="field"><span>رقم العملية (من كشف الحساب)</span><input id="rcR" dir="ltr" value="' + esc(rref) + '"></label>' +
        (rimg ? '<img src="' + esc(rimg) + '" style="max-width:100%;max-height:200px;border-radius:10px;margin:8px 0" alt="">' : '') +
        '<input type="file" id="rcF" accept="image/*" hidden><button type="button" class="btn btn-o" id="rcPick">' + (rimg ? 'تغيير الصورة' : 'اختيار صورة الإيصال') + '</button>' +
        '<button type="button" class="btn mt8" id="rcGo"' + (rbusy ? ' disabled' : '') + '>' + (rbusy ? 'جارٍ الإرسال…' : 'إرسال الإيصال') + '</button></div>';
    }
    function loadC() {
      return SQ.rpc('provider_commissions', { p_id: S.pid, p_token: S.token }).then(function (r) { if (live(el)) { d = r || {}; err = null; draw(); } }).catch(function (e) { if (live(el)) { err = e; draw(); } });
    }
    function n(v) { return SQ.nf(Math.round(+v || 0)); }
    function waNumber(raw) {
      var x = String(raw || '').replace(/\D/g, '');
      if (x.indexOf('00') === 0) x = x.substring(2);
      if (x.indexOf('0') === 0) x = '249' + x.substring(1);
      if (/^[19]\d{8}$/.test(x)) x = '249' + x;
      return x;
    }
    function field(label, value) {
      var empty = !value;
      return '<div class="pv-field"><div class="grow"><small>' + esc(label) + '</small><b class="' + (empty ? 'e' : 'v') + '">' + esc(empty ? 'سيضيفه المدير قريبًا' : value) + '</b></div>' + (empty ? '' : '<button type="button" class="bt" data-cp="' + esc(value) + '" data-w="' + esc(label) + '" aria-label="نسخ">' + icon('copy', 22, '#2B8CF0') + '</button>') + '</div>';
    }
    var TINT = { bankak: '#E67E22', fawry: '#F5C518', ocash: '#1FA463', mashreq: '#D64545', sahl: '#6D5BEF' }, PAYIMG = { bankak: 1, fawry: 1, mashreq: 1 };
    function tile(m) {
      var id = String(m.id == null ? '' : m.id), name = String(m.name == null ? '' : m.name), onn = pick === id, tint = TINT[id] || '#2B8CF0';
      return '<button type="button" class="pv-tile' + (onn ? ' on' : '') + '" data-pick="' + esc(id) + '"><div class="lg">' + (PAYIMG[id] ? '<img src="img/' + esc(id) + '.png" alt="" loading="lazy">' : '<i style="background:' + tint + '29;color:' + tint + '">' + esc(name ? Array.from(name)[0] : '؟') + '</i>') + '</div><span>' + esc(name) + '</span></button>';
    }
    function draw() {
      if (err) { el.innerHTML = U.errorRetry(err); return; }
      var due = Array.isArray(d.due) ? d.due : [], methods = Array.isArray(d.methods) ? d.methods : [], total = +d.total || 0, amt = +d.amount || 0;
      var acct = String(d.account_no == null ? '' : d.account_no), name = String(d.account_name == null ? '' : d.account_name);
      var text = String(d.text == null ? '' : d.text).split('{amount}').join(n(due.length > 1 ? total : due.length === 1 ? due[0].amount : amt));
      if (!due.length) { el.innerHTML = '<div style="padding:60px 8px 0;text-align:center">' + icon('verified', 72, '#1FA463') + '<div style="margin-top:12px;font-size:18px;font-weight:800">لا توجد عمولة مستحقة</div><div class="mute" style="margin-top:6px">استلمت الإدارة عمولتك. شكرًا لالتزامك!</div></div>'; return; }
      var h = '<div class="pv-hero"><h3>' + icon('celebrate', 24, '#fff') + 'تهانينا على إكمال الخدمة</h3><p>' + esc(text) + '</p>' + (due.length > 1 ? '<p>عدد الخدمات المستحقة: ' + due.length + ' — الإجمالي ' + n(total) + ' جنيه</p>' : '') + '</div><div style="height:16px"></div>';
      if (methods.length) {
        var cur = null; methods.forEach(function (m) { if (m && m.id === pick) cur = m; });
        h += '<div style="font-weight:800;font-size:16px">طريقة الدفع</div><div class="mute" style="font-size:12.5px;margin:4px 0 10px">اختر التطبيق الذي ستحوّل منه ليظهر لك رقم الحساب</div><div style="display:flex;flex-wrap:wrap;gap:8px">' + methods.map(tile).join('') + '</div>' +
          (cur ? '<div class="pv-acc" style="margin-top:12px;border:1.5px solid ' + (TINT[cur.id] || '#2B8CF0') + '66;background:' + (TINT[cur.id] || '#2B8CF0') + '12;border-radius:16px;padding:10px"><div style="font-weight:800;margin:0 4px 8px">الدفع عبر ' + esc(cur.name) + '</div>' + field('رقم الحساب (' + cur.name + ')', String(cur.account_no == null ? '' : cur.account_no)) + field('اسم الحساب', String(cur.account_name == null ? '' : cur.account_name)) + '</div>' : '');
      } else h += field('رقم الحساب', acct) + field('اسم الحساب', name);
      h += '<div style="height:14px"></div>' + rbox(total) + '<div style="height:16px"></div><div style="font-weight:800">الخدمات المستحقة</div><div style="height:2px"></div>' +
        due.map(function (x) {
          var t = new Date(+x.ts);
          return '<div class="pv-due">' + icon('checkCircle', 24, '#1FA463') + '<div class="grow"><b>' + esc(x.service == null ? 'خدمة' : x.service) + '</b><small>' + t.getDate() + '/' + (t.getMonth() + 1) + '/' + t.getFullYear() + '</small></div><b>' + n(x.amount) + ' جنيه</b></div>';
        }).join('') + '<div class="mute" style="margin-top:10px;font-size:12px;line-height:1.6">تبقى هذه الرسالة ظاهرة حتى تؤكد الإدارة استلام المبلغ. العمولة على مقدم الخدمة فقط، والزبون لا يدفع أي شيء للتطبيق.</div><div style="height:20px"></div>';
      el.innerHTML = h;
    }
    on(el, 'click', '[data-pick]', function (e, b) { var id = b.getAttribute('data-pick'); pick = pick === id ? null : id; draw(); });
    on(el, 'click', '[data-cp]', function (e, b) { copyText(b.getAttribute('data-cp'), 'تم نسخ ' + b.getAttribute('data-w')); });
    on(el, 'click', '#rcPick', function () { $('#rcF', el).click(); });
    el.addEventListener('change', function (e) {
      if (e.target.id !== 'rcF') return;
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var url = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); U.toast('تعذّر اختيار الصورة'); };
      im.onload = function () {
        URL.revokeObjectURL(url);
        try {
          var w = im.naturalWidth, h = im.naturalHeight, r = Math.min(1, 1280 / Math.max(w, h)), cv = document.createElement('canvas');
          cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          var q = 0.8, x = cv.toDataURL('image/jpeg', q);
          while (x.length > 850000 && q > 0.3) { q -= 0.1; x = cv.toDataURL('image/jpeg', q); }
          if (x.length > 850000) return U.toast('الصورة كبيرة جدًا، اختر صورة أخرى');
          rimg = x; keepIn(); draw();
        } catch (z) { U.toast('تعذّر اختيار الصورة'); }
      };
      im.src = url;
    });
    el.addEventListener('input', function (e) { if (e.target.id === 'rcA') ramt = e.target.value; if (e.target.id === 'rcR') rref = e.target.value; });
    on(el, 'click', '#rcGo', function () {
      var a = parseFloat(String(ramt).replace(/,/g, '')) || (+d.total || 0), ref = String(rref).trim();
      if (!rimg) return U.toast('أرفق صورة إيصال التحويل');
      if (ref.length < 4) return U.toast('اكتب رقم العملية كما في كشف الحساب');
      rbusy = true; draw();
      SQ.rpc('provider_submit_receipt', { p_id: S.pid, p_token: S.token, p_amount: a, p_ref: ref, p_img: rimg }).then(function () {
        rimg = ''; rref = ''; U.toast('وصل الإيصال وسنراجعه قريبًا'); return loadC();
      }).catch(function (e) {
        var m = String((e && e.message) || e);
        U.toast(m.indexOf('dup_ref') >= 0 ? 'رقم العملية هذا مستخدم من قبل' : m.indexOf('already_pending') >= 0 ? 'لديك إيصال قيد المراجعة بالفعل' : m.indexOf('bad_ref') >= 0 ? 'رقم العملية غير صحيح' : SQ.errMsg(e));
      }).then(function () { rbusy = false; if (live(el)) draw(); });
    });
    loadC();
  };

  /* ======================= الرسائل ======================= */
  var NCACHE = {};
  var URL_RE = /https?:\/\/[^\s<>"]+/gi;
  function baseKind(k) { return String(k == null ? '' : k).split(':')[0]; }
  var N_IC = { request: 'download', confirm: 'checkCircle', review: 'star', badge: 'medal', verify: 'verified', verify_doc: 'verified', account: 'user', name_ok: 'checkCircle', name_no: 'xCircle', broadcast: 'campaign', promo: 'gift', service: 'tool', commission: 'wallet', commission_thanks: 'heart', completed: 'celebrate', update: 'sysUp' };
  var N_CO = { request: '#2B8CF0', confirm: '#1FA463', review: '#E0A21B', badge: '#E0A21B', verify: '#2B8CF0', account: '#0F3A68', name_ok: '#1FA463', name_no: '#D64545', service: '#2B8CF0', commission: '#E67E22', commission_thanks: '#1FA463', completed: '#1FA463', update: '#2B8CF0', promo: '#E91E63' };
  function nIcon(b) { return N_IC[b] || 'mail'; }
  function nColor(b) { return N_CO[b] || '#6D5BEF'; }
  /* الوجهة: مسار القسم المرتبط بالرسالة أو null */
  function nTarget(k) {
    switch (baseKind(k)) {
      case 'commission': return '/commission';
      case 'completed': case 'request': case 'confirm': case 'review': return '/dash';
      case 'badge': case 'badge_down': case 'account': case 'name_ok': case 'name_no': return '/me';
      case 'service': case 'verify': return '/edit';
      case 'verify_doc': return '/verify';
    }
    return null;
  }
  var DIRECT = ['commission', 'request', 'confirm', 'review', 'badge', 'badge_down', 'account', 'service', 'verify', 'verify_doc', 'name_ok', 'name_no'];

  SQ.screens.notifications = function (el, params, ctx) {
    if (!guard(el, ctx, 'الرسائل')) return;
    var items = null, err = null, sel = {}, selecting = false, nSel = 0;
    function selCount() { return Object.keys(sel).length; }
    function drawBar() {
      var act = document.createElement('span'); act.style.cssText = 'display:flex;align-items:center';
      var b = function (id, ic, label, dis) { return '<button type="button" class="bt" data-b="' + id + '" title="' + label + '" aria-label="' + label + '"' + (dis ? ' disabled style="opacity:.4"' : '') + '>' + icon(ic, 24) + '</button>'; };
      if (!selecting) {
        act.innerHTML = (items && items.some(function (e) { return e.unread === true; }) ? b('all', 'doneAll', 'تعليم الكل كمقروء') : '') + (items && items.length ? b('sel', 'checklist', 'تحديد') : '');
        ctx.bar({ title: 'الرسائل', bell: false, actions: act });
      } else {
        var total = items ? items.length : 0, allOn = total > 0 && selCount() === total;
        act.innerHTML = b('x', 'x', 'إلغاء التحديد') + b('selall', allOn ? 'deselect' : 'selectAll', allOn ? 'إلغاء تحديد الكل' : 'تحديد الكل') + b('del', 'trash', 'حذف', !selCount());
        ctx.bar({ title: selCount() ? 'تم تحديد ' + selCount() : 'حدد الرسائل', bell: false, back: false, actions: act });
      }
      act.addEventListener('click', function (e) {
        var t = e.target.closest('[data-b]'); if (!t || t.disabled) return; var k = t.getAttribute('data-b');
        if (k === 'all') readAll(); else if (k === 'sel') { selecting = true; draw(); }
        else if (k === 'x') exitSel();
        else if (k === 'selall') { var allOn2 = items.length > 0 && selCount() === items.length; sel = {}; if (!allOn2) items.forEach(function (n) { sel[String(n.id)] = 1; }); draw(); }
        else if (k === 'del') del();
      });
    }
    function exitSel() { selecting = false; sel = {}; draw(); }
    function loadN() {
      err = null;
      return SQ.rpc('provider_notifications', { p_id: S.pid, p_token: S.token }).then(function (r) {
        S.refreshUnread();
        if (!live(el)) return; items = (r && Array.isArray(r.items)) ? r.items : []; draw();
      }).catch(function (e) { if (live(el)) { err = e; draw(); } });
    }
    function readOne(n) {
      if (n.unread !== true) return;
      n.unread = false; if (S.unread > 0) { S.unread--; S.tick(); }
      SQ.rpc('notif_mark_read', { p_id: S.pid, p_token: S.token, p_ids: [n.id] }).catch(function () { });
    }
    function readAll() {
      (items || []).forEach(function (n) { n.unread = false; }); S.unread = 0; S.tick(); draw();
      SQ.rpc('notif_mark_read', { p_id: S.pid, p_token: S.token }).catch(function () { });
    }
    function del() {
      var ids = Object.keys(sel); if (!ids.length) return;
      var all = items && ids.length === items.length;
      U.dialog({ title: 'حذف الرسائل', body: '<p class="dlg-p">' + esc(all ? 'سيتم حذف كل الرسائل المعروضة (' + ids.length + '). لا يمكن التراجع.' : 'سيتم حذف ' + ids.length + ' رسالة. لا يمكن التراجع.') + '</p>', actions: [
        { label: 'إلغاء' },
        { label: 'حذف', primary: true, danger: true, cb: function () {
          SQ.rpc('delete_notifications', { p_id: S.pid, p_token: S.token, p_ids: ids }).then(function () {
            if (!live(el)) return; selecting = false; sel = {};
            return loadN().then(function () { S.refreshUnread(); U.toast('تم الحذف'); });
          }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); });
        } }] });
    }
    function lead(k) {
      var parts = String(k).split(':'), base = parts[0], tier = parts[1] || '';
      if ((base === 'badge' || base === 'badge_down') && ['gray', 'green', 'blue', 'gold'].indexOf(tier) >= 0) {
        var img = '<img src="img/badge-' + tier + '.png" width="40" height="40" alt="" loading="lazy">';
        return '<span class="lead">' + img + (base === 'badge_down' ? '<span class="dw">' + icon('arrowDown', 13, '#fff') + '</span>' : '') + '</span>';
      }
      if (base === 'badge_down') return '<span class="lead" style="background:rgba(214,69,69,.12)">' + icon('trendDown', 24, '#D64545') + '</span>';
      var c = nColor(base); return '<span class="lead" style="background:' + c + '1F">' + icon(nIcon(base), 24, c) + '</span>';
    }
    function when(ts) {
      var m = Math.floor((Date.now() - ts) / 60000);
      if (m < 1) return 'الآن'; if (m < 60) return 'قبل ' + m + ' دقيقة'; if (m < 1440) return 'قبل ' + Math.floor(m / 60) + ' ساعة'; return 'قبل ' + Math.floor(m / 1440) + ' يوم';
    }
    function draw() {
      drawBar();
      if (err) { el.innerHTML = U.errorRetry(err); return; }
      if (!items) { el.innerHTML = U.spinner(); return; }
      if (!items.length) { el.innerHTML = U.empty('لا توجد رسائل حتى الآن. ستصلك هنا الطلبات والتقييمات ورسائل الإدارة', 'bell'); return; }
      el.innerHTML = '<div class="pv-nl">' + items.map(function (n) {
        var k = String(n.kind == null ? '' : n.kind), un = n.unread === true, dn = k.indexOf('badge_down') === 0, id = String(n.id), pk = !!sel[id];
        return '<div class="pv-n' + (un ? ' un' : '') + (dn ? ' dn' : '') + (pk ? ' pk' : '') + '" data-n="' + esc(id) + '">' + (selecting ? '<input type="checkbox"' + (pk ? ' checked' : '') + ' tabindex="-1" aria-label="تحديد">' : lead(k)) +
          '<div class="mid"><div class="tt">' + (un && !selecting ? '<i></i>' : '') + '<b>' + esc(n.title) + '</b>' + (un && !selecting ? '<em>جديد</em>' : '') + '</div><div class="bd">' + esc(n.body) + '</div><div class="ag">' + when(+n.ts) + '</div></div>' + (selecting ? '' : icon('chevL', 24, '#5B6F86')) + '</div>';
      }).join('') + '</div>';
    }
    function find(id) { for (var i = 0; i < items.length; i++) if (String(items[i].id) === id) return items[i]; return null; }
    function toggle(id) { selecting = true; if (sel[id]) delete sel[id]; else sel[id] = 1; draw(); }
    function open(n) {
      var k = String(n.kind == null ? '' : n.kind), base = baseKind(k), t = nTarget(k), body = String(n.body == null ? '' : n.body);
      var g = groupOf(base); if (g) return SQ.go('/messages/' + g);
      if (t && DIRECT.indexOf(base) >= 0 && body.length <= 110 && !/https?:\/\/[^\s<>"]+/i.test(body)) return SQ.go(t);
      NCACHE[String(n.id)] = n; SQ.go('/notification/' + encodeURIComponent(String(n.id)));
    }
    var lp = null, lpFired = false;
    function lpStart(e) { var t = e.target.closest('[data-n]'); if (!t) return; lpFired = false; clearTimeout(lp); lp = setTimeout(function () { lpFired = true; toggle(t.getAttribute('data-n')); }, 500); }
    function lpEnd() { clearTimeout(lp); }
    el.addEventListener('touchstart', lpStart, { passive: true }); el.addEventListener('touchend', lpEnd); el.addEventListener('touchmove', lpEnd, { passive: true }); el.addEventListener('touchcancel', lpEnd);
    el.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-n]')) e.preventDefault(); });
    on(el, 'click', '[data-n]', function (e, t) {
      if (lpFired) { lpFired = false; return; }
      var id = t.getAttribute('data-n'); if (selecting) return toggle(id);
      var n = find(id); if (!n) return; readOne(n); open(n);
    });
    draw(); loadN();
  };

  /* صفحات الرسائل المجمّعة: التوثيق، طلبات التغيير، الخدمات الخاصة، الإدارة */
  var GROUPS = {
    badges: { title: 'رسائل التوثيق', ic: 'medal', col: '#E0A21B', kinds: ['badge', 'badge_down'], empty: 'لا توجد رسائل توثيق بعد' },
    changes: { title: 'طلبات التغيير', ic: 'edit', col: '#2B8CF0', kinds: ['name_ok', 'name_no'], empty: 'لا توجد ردود على طلبات التغيير بعد' },
    services: { title: 'الخدمات الخاصة', ic: 'tool', col: '#2B8CF0', kinds: ['service'], empty: 'لا توجد رسائل عن الخدمات بعد' },
    admin: { title: 'رسائل الإدارة', ic: 'user', col: '#0F3A68', kinds: ['account', 'admin', 'commission_thanks'], empty: 'لا توجد رسائل من الإدارة بعد' }
  };
  function groupOf(base) { for (var g in GROUPS) if (GROUPS[g].kinds.indexOf(base) >= 0) return g; return null; }
  SQ.screens.notifGroup = function (el, params, ctx) {
    var G = GROUPS[params.g];
    if (!G) { SQ.replace('/notifications'); return; }
    if (!guard(el, ctx, G.title)) return;
    ctx.bar({ title: G.title, bell: false });
    el.innerHTML = U.spinner();
    var dead = false;
    function when(ts) { var d = new Date(+ts), h = d.getHours() % 12 || 12, m = d.getMinutes(); return d.getFullYear() + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2) + '  ' + h + ':' + ('0' + m).slice(-2) + ' ' + (d.getHours() < 12 ? 'ص' : 'م'); }
    SQ.rpc('provider_notifications', { p_id: S.pid, p_token: S.token }).then(function (r) {
      if (dead) return;
      var all = (r && Array.isArray(r.items)) ? r.items : [];
      var mine = all.filter(function (n) { return G.kinds.indexOf(baseKind(n.kind)) >= 0; });
      var ids = mine.filter(function (n) { return n.unread === true; }).map(function (n) { return n.id; });
      if (ids.length) SQ.rpc('notif_mark_read', { p_id: S.pid, p_token: S.token, p_ids: ids }).then(function () { S.refreshUnread(); }).catch(function () { });
      if (!mine.length) { el.innerHTML = U.empty(G.empty, G.ic); return; }
      el.innerHTML = mine.map(function (n) {
        var k = String(n.kind), tier = k.split(':')[1] || '', ok = baseKind(k) === 'name_ok', no = baseKind(k) === 'name_no', lead;
        if (/^badge/.test(k) && ['gray', 'green', 'blue', 'gold'].indexOf(tier) >= 0) lead = '<img src="img/badge-' + tier + '.png" width="40" height="40" alt=""' + (/^badge_down/.test(k) ? ' style="opacity:.55"' : '') + '>';
        else lead = icon(ok ? 'checkCircle' : (no ? 'xCircle' : G.ic), 32, ok ? '#1FA463' : (no ? '#D64545' : G.col));
        return '<div class="gm"><span class="gm-l">' + lead + '</span><div class="grow"><b>' + esc(n.title) + '</b>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') + '<small>' + when(n.ts) + '</small></div></div>';
      }).join('');
    }).catch(function (e) { if (!dead) el.innerHTML = U.errorRetry(e); });
    return function () { dead = true; };
  };

  /* ======================= تفاصيل الرسالة ======================= */
  SQ.screens.notificationDetail = function (el, params, ctx) {
    ctx.bar({ title: 'الرسالة', bell: false, menu: false });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    var id = String(params.id);
    function show(n) {
      var title = String(n.title == null ? '' : n.title), body = String(n.body == null ? '' : n.body), kindFull = String(n.kind == null ? '' : n.kind), kind = baseKind(kindFull), promo = kind === 'promo';
      var d = new Date(+n.ts), p2 = function (v) { return (v < 10 ? '0' : '') + v; };
      var when = d.getFullYear() + '/' + p2(d.getMonth() + 1) + '/' + p2(d.getDate()) + '  ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
      var cards = U.promoLinksOf(n.links), links = [];
      if (!promo && !cards.length) (body.match(URL_RE) || []).forEach(function (u) { u = u.replace(/[).,،؛]+$/, ''); if (/^https:\/\//i.test(u) && links.indexOf(u) < 0) links.push(u); });
      var upUrl = String(M.cfg.update_url == null ? '' : M.cfg.update_url), upOk = /^https:\/\//i.test(upUrl), t = nTarget(kindFull);
      var h = '<div class="pv-dt"><h2>' + esc(title) + '</h2><small>' + when + '</small>' + (body ? '<hr><p>' + esc(body) + '</p>' : '') + '</div>';
      if (cards.length) h += '<div style="height:18px"></div>' + U.promoCards(cards);
      links.filter(function (u) { return !(kind === 'update' && u === upUrl); }).forEach(function (u) {
        h += '<div class="pv-ln"><a class="btn btn-o" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + icon('external', 20) + '<span style="direction:ltr;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">' + esc(u.replace(/^https?:\/\//i, '')) + '</span></a></div>';
      });
      if (t) h += '<button type="button" class="btn btn-o" style="margin-top:10px" data-go="' + esc(t) + '">' + (kind === 'verify_doc' ? 'الحصول على شارة التوثيق' : 'فتح القسم') + '</button>';
      el.innerHTML = h;
    }
    if (NCACHE[id]) { show(NCACHE[id]); return; }
    el.innerHTML = U.spinner();
    SQ.rpc('provider_notifications', { p_id: S.pid, p_token: S.token }).then(function (r) {
      if (!live(el)) return;
      var f = ((r && r.items) || []).filter(function (x) { return String(x.id) === id; })[0];
      if (!f) { el.innerHTML = U.empty('الرسالة غير موجودة', 'mail'); return; }
      NCACHE[id] = f; show(f);
    }).catch(function (e) { if (live(el)) el.innerHTML = U.errorRetry(e); });
  };

  /* ======================= طلب تغيير الاسم ======================= */
  SQ.screens.nameChange = function (el, params, ctx) {
    ctx.bar({ title: 'طلب تغيير الاسم', menu: false });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    var cur = S.meName || '', last = null, busy = false, nm = '', why = '';
    el.innerHTML = U.spinner();
    function status(m) {
      var st = String(m.status == null ? '' : m.status), note = String(m.admin_note == null ? '' : m.admin_note), c, ic, t;
      if (st === 'pending') { c = '#2B8CF0'; ic = 'hourglass'; t = 'طلبك لتغيير الاسم إلى «' + m.new_name + '» قيد المراجعة. سيتم الرد عليك في غضون 24 ساعة.'; }
      else if (st === 'accepted') { c = '#1FA463'; ic = 'checkCircle'; t = 'تم قبول آخر طلب لتغيير اسمك إلى «' + m.new_name + '».'; }
      else { c = '#D64545'; ic = 'xCircle'; t = 'لم يُقبل آخر طلب لتغيير الاسم إلى «' + m.new_name + '».'; }
      return '<div class="pv-nm" style="background:' + c + '1A;border:1px solid ' + c + '66;color:' + c + '">' + icon(ic, 22, c) + '<span class="grow">' + esc(note ? t + '\n' + note : t) + '</span></div>';
    }
    function draw() {
      var pending = !!last && last.status === 'pending';
      el.innerHTML = '<div style="padding:4px 4px 0">' + (last ? status(last) : '') + '<div style="font-weight:700">' + esc('اسمك الحالي: ' + cur) + '</div><div style="height:12px"></div>' +
        '<label class="fld"><span class="fld-l">الاسم الجديد (رباعي)</span><input type="text" id="ncN" value="' + esc(nm) + '"' + (pending ? ' disabled' : '') + ' autocomplete="name"></label>' +
        '<label class="fld"><span class="fld-l">سبب طلب التغيير</span><textarea id="ncW" rows="4" maxlength="500"' + (pending ? ' disabled' : '') + '>' + esc(why) + '</textarea></label><div class="pv-cnt" id="ncC">' + why.length + '/500</div>' +
        '<button type="button" class="btn" id="ncGo"' + (busy || pending ? ' disabled' : '') + '>' + (busy ? 'جارٍ الإرسال…' : pending ? 'يوجد طلب قيد المراجعة' : 'إرسال') + '</button></div>';
    }
    el.addEventListener('input', function (e) {
      if (e.target.id === 'ncN') nm = e.target.value;
      else if (e.target.id === 'ncW') { why = e.target.value; var c = $('#ncC', el); if (c) c.textContent = why.length + '/500'; }
    });
    on(el, 'click', '#ncGo', function () {
      var n = nm.trim(), w = why.trim();
      if (!SQ.isFullName(n)) return U.toast('اكتب الاسم الجديد رباعيًا كاملًا (أربع كلمات)');
      if (n === cur.trim()) return U.toast('الاسم الجديد مطابق لاسمك الحالي');
      if (w.length < 5) return U.toast('اشرح سبب طلب التغيير');
      busy = true; draw();
      SQ.rpc('request_name_change', { p_id: S.pid, p_token: S.token, p_new_name: n, p_reason: w }).then(function () {
        if (!live(el)) return;
        var gone = false; function bk() { if (gone) return; gone = true; if (live(el)) SQ.back(); }
        U.dialog({ title: 'تم إرسال النموذج بنجاح', body: '<div style="text-align:center">' + icon('checkCircle', 44, '#1FA463') + '<p class="dlg-p" style="margin-top:8px">سيتم الرد عليك في غضون 24 ساعة، وتصلك النتيجة في صندوق الرسائل.</p></div>', actions: [{ label: 'حسنًا', primary: true, cb: bk }], onClose: bk });
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el)) { var a = $('#ncN', el); if (a) draw(); } });
    });
    var pr = [SQ.rpc('my_name_change', { p_id: S.pid, p_token: S.token }).then(function (r) { last = r && typeof r === 'object' ? r : null; }).catch(function () { })];
    if (!cur) pr.push(SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (m) { cur = String(m.name == null ? '' : m.name); }).catch(function () { }));
    Promise.all(pr).then(function () { if (live(el)) draw(); });
  };


  /* ================= توثيق الحساب بوثيقة ================= */
  SQ.screens.verifyDoc = function (el, params, ctx) {
    ctx.bar({ title: 'الحصول على شارة التوثيق', menu: false });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    var gs = null, type = 'national_id', img = '', busy = false, TY = [['national_id', 'الرقم الوطني'], ['passport', 'جواز سفر'], ['license', 'رخصة قيادة'], ['birth_cert', 'شهادة ميلاد']];
    el.innerHTML = U.spinner();
    function draw() {
      var h = '<div style="padding:4px 4px 0">';
      if (gs === 'doc_sent') h += '<div class="pv-nm" style="background:#2B8CF01A;border:1px solid #2B8CF066;color:#2B8CF0">' + icon('hourglass', 22, '#2B8CF0') + '<span class="grow">وثيقتك وصلت وتنتظر مراجعة الإدارة. تصلك النتيجة في صندوق الرسائل.</span></div>';
      else if (gs === 'approved') h += '<div class="pv-nm" style="background:#1FA4631A;border:1px solid #1FA46366;color:#1FA463">' + icon('checkCircle', 22, '#1FA463') + '<span class="grow">حسابك موثّق ✓</span></div>';
      else if (gs !== 'doc_requested') h += '<div class="pv-nm" style="background:#FFF4D6;color:#B45309"><span class="grow">لا يوجد طلب توثيق حاليًا. أكمل ملفك 100% وستطلب الإدارة وثيقتك.</span></div>';
      if (gs === 'doc_requested') {
        h += '<p class="dlg-p">اختر نوع الوثيقة ثم ارفع صورة واحدة واضحة. تُحذف الصورة بشكل فوري بعد المراجعة، والهدف منها حماية مستخدمي التطبيق من المحتالين.</p><label class="fld"><span class="fld-l">نوع الوثيقة</span><select id="vdT">' + TY.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === type ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
          (img ? '<img src="' + esc(img) + '" style="max-width:100%;border-radius:10px;margin:8px 0" alt="">' : '') +
          '<input type="file" id="vdF" accept="image/*" hidden><button type="button" class="btn btn-o" id="vdPick">' + (img ? 'تغيير الصورة' : 'اختيار صورة الوثيقة') + '</button>' +
          '<button type="button" class="btn mt8" id="vdGo"' + (busy || !img ? ' disabled' : '') + '>' + (busy ? 'جارٍ الإرسال…' : 'إرسال للمراجعة') + '</button>';
      }
      el.innerHTML = h + '</div>';
    }
    on(el, 'click', '#vdPick', function () { $('#vdF', el).click(); });
    el.addEventListener('change', function (e) {
      if (e.target.id === 'vdT') { type = e.target.value; return; }
      if (e.target.id !== 'vdF') return;
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var url = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); U.toast('تعذّر اختيار الصورة'); };
      im.onload = function () {
        URL.revokeObjectURL(url);
        try {
          var w = im.naturalWidth, h = im.naturalHeight, r = Math.min(1, 1280 / Math.max(w, h)), cv = document.createElement('canvas');
          cv.width = Math.round(w * r); cv.height = Math.round(h * r); var g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
          var q = 0.8, d = cv.toDataURL('image/jpeg', q);
          while (d.length > 850000 && q > 0.3) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
          if (d.length > 850000) return U.toast('الصورة كبيرة جدًا، اختر صورة أخرى');
          img = d; draw();
        } catch (x) { U.toast('تعذّر اختيار الصورة'); }
      };
      im.src = url;
    });
    on(el, 'click', '#vdGo', function () {
      if (!img) return;
      busy = true; draw();
      SQ.rpc('provider_submit_verify_doc', { p_id: S.pid, p_token: S.token, p_type: type, p_img: img }).then(function () {
        if (!live(el)) return; gs = 'doc_sent'; img = ''; U.toast('وصلت الوثيقة وتنتظر المراجعة');
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el)) draw(); });
    });
    SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (m) { gs = String(m.gray_status == null ? '' : m.gray_status); if (live(el)) draw(); }).catch(function (e) { if (live(el)) el.innerHTML = U.errorRetry(SQ.errMsg(e)); });
  };

  /* ================= طلب تغيير الواتساب / البريد (بموافقة الإدارة) ================= */
  SQ.screens.contactChange = function (el, params, ctx) {
    var kind = params.kind === 'email' ? 'email' : params.kind === 'birth' ? 'birth' : 'whatsapp', wa = kind === 'whatsapp', bd = kind === 'birth', lbl = wa ? 'رقم الواتساب' : bd ? 'تاريخ الميلاد' : 'البريد الإلكتروني';
    var maxD = (function () { var d = new Date(); d.setFullYear(d.getFullYear() - 18); return d.toISOString().slice(0, 10); })();
    ctx.bar({ title: 'طلب تغيير ' + lbl, menu: false });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    var cur = '', last = null, busy = false, nv = '', why = '';
    el.innerHTML = U.spinner();
    function draw() {
      var pending = !!last && last.status === 'pending', box = '';
      if (last) {
        var st = String(last.status), c = st === 'pending' ? '#2B8CF0' : st === 'accepted' ? '#1FA463' : '#D64545', note = String(last.admin_note || '');
        var t = st === 'pending' ? 'طلبك لتغيير ' + lbl + ' إلى «' + last.new_value + '» قيد المراجعة.' : st === 'accepted' ? 'تم قبول آخر طلب لتغيير ' + lbl + '.' : 'لم يُقبل آخر طلب لتغيير ' + lbl + '.';
        box = '<div class="pv-nm" style="background:' + c + '1A;border:1px solid ' + c + '66;color:' + c + '"><span class="grow">' + esc(note ? t + '\n' + note : t) + '</span></div>';
      }
      el.innerHTML = '<div style="padding:4px 4px 0">' + box + '<div style="font-weight:700">' + esc(lbl + ' الحالي: ' + (cur || 'غير مضاف')) + '</div><div class="mute sm" style="margin:4px 0 12px">لحماية حسابك لا يُغيَّر إلا بعد مراجعة الإدارة.</div>' +
        (bd ? '<label class="fld"><span class="fld-l">تاريخ الميلاد الجديد (18 سنة فأكثر)</span><input type="date" id="ccV" dir="ltr" max="' + maxD + '" min="1930-01-01" value="' + esc(nv) + '"' + (pending ? ' disabled' : '') + '></label>' : wa ? U.phoneField({ id: 'ccV', label: 'رقم الواتساب الجديد', value: nv }) : '<label class="fld"><span class="fld-l">البريد الإلكتروني الجديد</span><input type="text" id="ccV" dir="ltr" inputmode="email" autocapitalize="off" value="' + esc(nv) + '"' + (pending ? ' disabled' : '') + '></label>') +
        '<label class="fld"><span class="fld-l">سبب طلب التغيير</span><textarea id="ccW" rows="3" maxlength="500"' + (pending ? ' disabled' : '') + '>' + esc(why) + '</textarea></label>' +
        '<button type="button" class="btn" id="ccGo"' + (busy || pending ? ' disabled' : '') + '>' + (busy ? 'جارٍ الإرسال…' : pending ? 'يوجد طلب قيد المراجعة' : 'إرسال الطلب') + '</button></div>';
    }
    el.addEventListener('input', function (e) { if (e.target.id === 'ccV') nv = e.target.value; else if (e.target.id === 'ccW') why = e.target.value; });
    on(el, 'click', '#ccGo', function () {
      var v = nv.trim(), w = why.trim();
      if (bd) { if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v > maxD) return U.toast('اختر تاريخ ميلادك الصحيح (18 سنة فأكثر)'); }
      else if (wa) { v = SQ.normalizePhone('0' + v); if (!v) return U.toast('رقم الواتساب غير صحيح. اكتب 9 أرقام تبدأ بـ 9 أو 1'); }
      else { v = v.toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/.test(v)) return U.toast('البريد الإلكتروني غير صحيح'); }
      if (w.length < 5) return U.toast('اشرح سبب طلب التغيير');
      busy = true; draw();
      SQ.rpc('request_contact_change', { p_id: S.pid, p_token: S.token, p_kind: kind, p_value: v, p_reason: w }).then(function () {
        if (!live(el)) return;
        var gone = false; function bk() { if (gone) return; gone = true; if (live(el)) SQ.back(); }
        U.dialog({ title: 'تم إرسال الطلب بنجاح', body: '<div style="text-align:center">' + icon('checkCircle', 44, '#1FA463') + '<p class="dlg-p" style="margin-top:8px">سيتم الرد عليك في غضون 24 ساعة، وتصلك النتيجة في صندوق الرسائل.</p></div>', actions: [{ label: 'حسنًا', primary: true, cb: bk }], onClose: bk });
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el) && $('#ccV', el)) draw(); });
    });
    SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (m) { cur = wa ? (m.whatsapp ? '0' + SQ.phoneBody(String(m.whatsapp)) : '') : bd ? String(m.birth_date || '').slice(0, 10) : String(m.email || ''); })
      .catch(function () { })
      .then(function () { return SQ.rpc('my_contact_changes', { p_id: S.pid, p_token: S.token }).then(function (r) { (Array.isArray(r) ? r : []).forEach(function (x) { if (x.kind === kind) last = x; }); }).catch(function () { }); })
      .then(function () { if (live(el)) draw(); });
  };
})();
