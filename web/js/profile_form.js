/* قريب (الويب الخفيف): تعديل الملف (/edit) — نقل أمين من profile_form.dart (وضع التعديل) و _EditScreen في dashboard.dart. */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, M = SQ.meta, esc = SQ.esc, on = U.on, icon = U.icon, $ = U.$;

  U.icons.addCircle = U.icons.addCircle || '<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>';
  U.icons.editNote = U.icons.editNote || '<path d="M3 21h4L19 9a2.8 2.8 0 0 0-4-4L3 17zM13 7l4 4"/>';
  U.icons.mailCheck = U.icons.mailCheck || '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M22 6l-10 7L2 6M8 14l2 2 4-4"/>';
  U.icons.gpsFix = U.icons.gpsFix || '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>';

  U.css('pf',
    '.sv-h{font-weight:800;font-size:13px;margin:12px 0 6px}.sv-g{display:flex;flex-wrap:wrap;gap:6px}' +
    '.gal-i{display:flex;gap:8px;align-items:center;margin-bottom:8px}.gal-i img{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:none}.gal-i input{width:100%}.gal-i .mini{flex:none}' +
    '.pf-acc{background:#fff;border:1px solid var(--hair);border-radius:16px;margin-top:10px;overflow:hidden}.pf-acc>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:13px 14px;font-weight:800;font-size:14.5px}.pf-acc>summary::-webkit-details-marker{display:none}.pf-acc>summary::after{content:"تعديل";margin-inline-start:auto;color:#2B8CF0;font-size:13px;font-weight:700}.pf-acc[open]>summary::after{content:"إغلاق"}.pf-acc>.pf-in{padding:0 14px 14px}.pf-acc .pf-s{padding:14px 0 8px;font-size:13.5px}.pf-warn{color:#B45309;font-size:12px;font-weight:600}'+
    '.pf-s{padding:18px 0 8px;font-weight:700;font-size:15px;color:var(--navy)}' +
    '.pf-ph{display:flex;justify-content:center}.pf-pw{position:relative;border:0;background:none;padding:0;cursor:pointer;width:96px;height:96px;border-radius:50%}' +
    '.pf-pw .pf-cam{position:absolute;bottom:0;left:0;width:32px;height:32px;border-radius:50%;background:var(--blue);display:grid;place-items:center}' +
    '.pf-pw[disabled]{opacity:.6}' +
    '.pf-c{text-align:center;margin-top:4px;color:var(--mute);font-size:12px}' +
    '.pf-need{display:flex;align-items:flex-start;gap:4px;margin-top:4px;color:#B45309;font-size:12px}.pf-need .ic{margin-top:1px}.pf-need.c{justify-content:center}' +
    '.pf-lock{position:relative}.pf-lock input{padding-inline-end:40px}.pf-lock .ic{position:absolute;top:15px;inset-inline-end:12px}' +
    '.pf-nm{display:inline-flex;align-items:center;gap:4px;margin:-6px 0 6px;padding:0 4px;min-height:30px;font-size:12px}' +
    '.pf-g3{display:flex;gap:8px}.pf-g3 .fld{margin:0}.pf-g3 .f1{flex:1;min-width:0}.pf-g3 .f2{flex:2;min-width:0}' +
    '.pf-w{background:#FFF4D6;border:1px solid #F0C95A;border-radius:10px;padding:10px;margin:8px 0;display:flex;gap:8px;font-size:12.5px;color:#6B4A00;align-items:flex-start}' +
    '.pf-sv{display:flex;flex-wrap:wrap;gap:4px 6px}.pf-sv .chip,.pf-rd .chip{min-height:32px;padding:5px 12px}.pf-rd{display:flex;flex-wrap:wrap;gap:6px}' +
    '.pf-cs{font-size:12.5px;margin-top:6px}' +
    '.pf-cu{display:flex;align-items:center;gap:6px;margin-top:6px}.pf-cu span{flex:1}' +
    '.pf-two{display:flex;gap:8px}.pf-two>*{flex:1;min-width:0}' +
    '.pf-hint{margin-top:6px;color:var(--mute);font-size:12px;line-height:1.5}' +
    '.pf-tm{position:relative;overflow:hidden}.pf-tm input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}' +
    '.pf-cnt{text-align:end;font-size:12px;color:var(--mute);margin-top:-8px}' +
    '.pf-code{margin-top:8px;padding:12px;background:#F3F8FF;border:1px solid #DCE8F5;border-radius:14px}.pf-code b{display:block;font-weight:600;margin-bottom:8px}' +
    '.pf-code input{text-align:center;font-size:28px;letter-spacing:12px;direction:ltr}.pf-code .pf-two{margin-top:8px}.pf-code .pf-two .btn-o{flex:none;width:auto;padding:0 14px}' +
    '.pf-ok{display:flex;align-items:center;gap:6px;margin-top:6px;color:var(--green);font-weight:600}' +
    '.pf-em{margin-top:6px}.pf-em .btn{width:auto;min-height:40px;padding:0 16px}.pf-em .row{gap:4px}' +
    '.pf-bx{margin-bottom:8px;padding:14px;background:#E3F0FD;border:1px solid rgba(43,140,240,.3);border-radius:16px}.pf-bx>b{display:block;font-weight:700;margin-bottom:8px}' +
    '.pf-lk{padding:10px;background:#fff;border-radius:12px}.pf-lk .u{font-size:18px;font-weight:700;color:var(--blue);direction:ltr;text-align:left}.pf-lk .l{margin-top:4px;font-size:12px;color:var(--mute);direction:ltr;text-align:left;word-break:break-all}' +
    '.pf-bx .pf-two{margin-top:10px}.pf-bx .btn-t{display:inline-flex;align-items:center;gap:4px;margin-top:6px;padding:6px 4px}' +
    '.pf-pre{display:flex;align-items:center;direction:ltr;border:1px solid var(--hair);border-radius:12px;overflow:hidden}.pf-pre span{padding:0 0 0 12px;color:var(--mute);font-size:13px;white-space:nowrap}.pf-pre input{border:0!important;box-shadow:none!important;padding-inline-start:0!important;direction:ltr;text-align:left}');

  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/;
  function val(v) { return v == null ? '' : String(v); }
  function toInt(s) { var t = String(s == null ? '' : s).replace(/[٠-٩]/g, function (m) { return String(m.charCodeAt(0) - 1632); }).trim(); return /^[+-]?\d+$/.test(t) ? parseInt(t, 10) : null; }
  function hm(v, d) { var m = /^(\d{1,2}):(\d{2})/.exec(val(v)); return m ? (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2] : d; }
  function need(c, msg, cls) { return c ? '<div class="pf-need' + (cls ? ' ' + cls : '') + '">' + icon('alert', 15, '#B45309') + '<span>' + esc(msg) + '</span></div>' : ''; }
  function opts(list, cur, ph) {
    return '<option value="">' + esc(ph) + '</option>' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
  }
  function fld(label, inner, note) { return '<label class="fld"><span class="fld-l">' + esc(label) + '</span>' + inner + (note ? '<span class="fld-n">' + esc(note) + '</span>' : '') + '</label>'; }

  SQ.screens.profileForm = function (el, params, ctx) {
    ctx.bar({ title: 'تعديل الملف', menu: false });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    var alive = true, coolT = null;
    el.innerHTML = U.spinner();
    function live() { return alive && el.isConnected; }
    function load() {
      el.innerHTML = U.spinner();
      SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (me) {
        if (!live()) return;
        if (!me || typeof me !== 'object') throw new SQ.ApiError('invalid');
        S.setMe(val(me.name), val(me.photo));
        build(me);
      }).catch(function (e) {
        if (!live()) return;
        if (e && e.code === 'forbidden') { S.signOut(); SQ.replace('/'); return; }
        el.innerHTML = U.errorRetry(e);
      });
    }
    el.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) { e.stopPropagation(); load(); } });

    function build(me) {
      var st = null, cityId = '', services = (Array.isArray(me.services) ? me.services : []).map(String), radius = val(me.radius || '10') || '10';
      var from = hm(me.from, '08:00'), to = hm(me.to, '20:00'), photo = val(me.photo), name = val(me.name);
      var priceV = val(me.price), pmaxV = val((+me.price_max || 0) === 0 ? me.price : me.price_max);
      var c0 = M.city(val(me.city_id)); if (c0) { cityId = c0.id; st = M.stateOf(c0.id); }
      var bd = me.birth_date, by = '', bm = '', bdd = '';
      if (typeof bd === 'string' && bd.length >= 10) { by = parseInt(bd.substring(0, 4), 10) || ''; bm = parseInt(bd.substring(5, 7), 10) || ''; bdd = parseInt(bd.substring(8, 10), 10) || ''; }
      var bdLocked = !!(by && bm && bdd);
      var savedEmail = val(me.email), verified = false, codeOpen = false, savingEmail = false, sending = false, checking = false, cool = 0;
      var lat = null, lng = null, busy = false, picBusy = false, custom = [], user = val(me.username), changed = me.username_changed === true;
      var nowY = new Date().getFullYear();

      var days = [], yrs = [], i;
      for (i = 1; i <= 31; i++) days.push([i, String(i)]);
      for (i = 0; i <= nowY - 1950; i++) yrs.push([nowY - i, String(nowY - i)]);
      var mons = AR_M.map(function (m, k) { return [k + 1, m]; });
      var states = M.states.map(function (s) { return [s.id, s.name]; });
      function cities() { return st ? st.cities.map(function (c) { return [c.id, c.name]; }) : []; }

      var chips = M.cats.map(function (c) { var l = M.services.filter(function (s) { return s.cat === c.id; }); if (!l.length) return ''; return '<div class="sv-h" style="color:' + esc(c.color) + '">' + esc(c.icon + ' ' + c.name) + '</div><div class="sv-g">' + l.map(function (s) { return '<button type="button" class="chip' + (services.indexOf(s.id) >= 0 ? ' on' : '') + '" data-sv="' + esc(s.id) + '">' + esc(s.icon + ' ' + s.name) + '</button>'; }).join('') + '</div>'; }).join('');
      var rads = [['5', '5 كم'], ['10', '10 كم'], ['20', '20 كم'], ['all', 'كل المدينة']].map(function (r) { return '<button type="button" class="chip' + (radius === r[0] ? ' on' : '') + '" data-rd="' + r[0] + '">' + esc(r[1]) + '</button>'; }).join('');

      var gOpen = false;
      function grp(t) { var h = (gOpen ? '</div></details>' : '') + '<details class="pf-acc"><summary>' + esc(t) + '</summary><div class="pf-in">'; gOpen = true; return h; }
      el.innerHTML =
        '<div id="pfPh"></div>' +
        '<div class="pf-c">صورة شخصية واضحة (تزيد ثقة الزبائن)</div><div id="pfPhN"></div>' +
        '<input type="file" id="pfFile" accept="image/*" hidden>' +
        grp('البيانات الشخصية والأمان') +
        '<div class="fld pf-lock"><span class="fld-l">الاسم الرباعي</span><input type="text" id="pfName" value="' + esc(name) + '" readonly>' + icon('lock', 18, '#5B6F86') + '</div>' +
        '<button type="button" class="btn-t pf-nm" data-go="/name-change">' + icon('editNote', 16) + 'طلب تغيير الاسم</button>' +
        '<div class="fld pf-lock"><span class="fld-l">رقم الواتساب</span><input type="text" id="pfWa" dir="ltr" value="' + esc(me.whatsapp ? '0' + SQ.phoneBody(val(me.whatsapp)) : '') + '" readonly>' + icon('lock', 18, '#5B6F86') + '</div>' +
        '<button type="button" class="btn-t pf-nm" data-go="/contact-change/whatsapp">' + icon('editNote', 16) + 'طلب تغيير رقم الواتساب</button>' +
        '<div class="fld' + (me.email_verified === true && val(me.email) ? ' pf-lock' : '') + '"><span class="fld-l">البريد الإلكتروني</span><input type="email" id="pfEm" dir="ltr" value="' + esc(val(me.email)) + '" autocomplete="email" autocapitalize="off"' + (me.email_verified === true && val(me.email) ? ' readonly' : '') + '></div>' +
        '<div id="pfEmSt" class="pf-em"></div>' +
        '<button type="button" class="btn btn-o" id="pfPw" style="min-height:42px;margin-top:6px">' + icon('lock', 18) + (me.has_password === true ? 'تغيير كلمة السر' : 'إنشاء كلمة سر') + '</button>' +
        (bdLocked
          ? '<div class="fld pf-lock"><span class="fld-l">تاريخ الميلاد</span><input type="text" id="pfBd" dir="ltr" value="' + esc(by + '-' + String(bm).padStart(2, '0') + '-' + String(bdd).padStart(2, '0')) + '" readonly>' + icon('lock', 18, '#5B6F86') + '</div>' +
            '<button type="button" class="btn-t pf-nm" data-go="/contact-change/birth">' + icon('editNote', 16) + 'طلب تغيير تاريخ الميلاد</button>'
          : '<div class="pf-s">تاريخ الميلاد (18 سنة فأكثر) — اكتب عمرك الحقيقي</div>' +
        '<div class="pf-g3"><div class="f1">' + fld('اليوم', '<select id="pfD">' + opts(days, bdd, 'اليوم') + '</select>') + '</div><div class="f2">' + fld('الشهر', '<select id="pfM">' + opts(mons, bm, 'الشهر') + '</select>') + '</div><div class="f2">' + fld('السنة', '<select id="pfY">' + opts(yrs, by, 'السنة') + '</select>') + '</div></div>') +
        grp('الموقع') +
        fld('الولاية', '<select id="pfSt">' + opts(states, st ? st.id : '', 'الولاية') + '</select>') +
        fld('المدينة / المنطقة', '<select id="pfCt">' + opts(cities(), cityId, 'المدينة / المنطقة') + '</select>') +
        '<div class="pf-w">' + icon('info', 18, '#9A6B00') + '<span>إذا انتقلت لمدينة أخرى قم بتحديث موقعك الحالي</span></div>' +
        '<div style="height:10px"></div>' +
        fld('الحي', '<input type="text" id="pfHood" value="' + esc(val(me.hood)) + '">') + '<div id="pfHoodN" style="margin:-8px 0 10px"></div>' +
        '<button type="button" class="btn btn-o" id="pfGps"></button>' +
        grp('الخدمات والتغطية') +
        '<div class="pf-sv" id="pfSv">' + chips + '</div>' +
        '<div style="margin-top:8px"><button type="button" class="btn btn-o" id="pfCu" style="min-height:40px">' + icon('addCircle', 18) + 'خدمتي غير موجودة؟ اقترح خدمة خاصة</button><div id="pfCl"></div></div>' +
        '<div class="pf-s">نطاق التغطية</div><div class="pf-rd" id="pfRd">' + rads + '</div>' +
        grp('العمل والأسعار') +
        fld('سنوات الخبرة', '<input type="text" id="pfExp" inputmode="numeric" value="' + esc(val(me.experience)) + '">') + '<div id="pfExpN" style="margin:-8px 0 10px"></div>' +
        '<div class="pf-two">' + fld('أدنى سعر (جنيه)', '<input type="text" id="pfPr" inputmode="numeric" value="' + esc(priceV) + '">') + fld('أعلى سعر (جنيه)', '<input type="text" id="pfPx" inputmode="numeric" value="' + esc(pmaxV) + '">') + '</div>' +
        '<div class="pf-hint" style="margin-top:-6px">السعر النهائي يُحدَّد بالاتفاق مع الزبون بعد أن تعرف حجم الخدمة، ويقع بين الأدنى والأعلى. يظهر هذا للزبون في ملفك.</div><div id="pfPrN"></div>' +
        '<div class="pf-two" style="margin-top:10px"><label class="btn btn-o pf-tm" id="pfFrom"><span></span><input type="time" id="pfTf"></label><label class="btn btn-o pf-tm" id="pfTo"><span></span><input type="time" id="pfTt"></label></div>' +
        grp('معرض الأعمال') + '<div class="pf-hint">أضف حتى 5 صور لأعمالك السابقة مع وصف قصير لكل صورة. تظهر للزبائن عند الضغط على «سنة خبرة» في ملفك.</div><div id="pfGal"></div><input type="file" id="pfGalF" accept="image/*" hidden>' +
        grp('النبذة') +
        '<label class="fld" style="margin-top:10px"><span class="fld-l">نبذة عنك وعن شغلك</span><textarea id="pfBio" rows="3" maxlength="200">' + esc(val(me.bio)) + '</textarea></label><div class="pf-cnt" id="pfBioC"></div><div id="pfBioN"></div>' +
        '</div></details>' +
        '<div style="height:16px"></div><div id="pfBox"></div>' +
        '<button type="button" class="btn" id="pfSave" style="margin-top:10px">حفظ التعديلات</button><div style="height:30px"></div>';

      /* ---- أدوات ---- */
      function v(id) { return $('#' + id, el).value; }
      function lower() { return v('pfEm').trim().toLowerCase(); }
      function drawPhoto() {
        $('#pfPh', el).innerHTML = '<div class="pf-ph"><button type="button" class="pf-pw" id="pfPick" aria-label="تغيير الصورة"' + (picBusy ? ' disabled' : '') + '>' + U.avatar(photo, name, 96) + '<span class="pf-cam">' + icon('camera', 16, '#fff') + '</span></button></div>';
        $('#pfPhN', el).innerHTML = need(!photo, 'ناقص: أضف صورة شخصية (30% من اكتمال الملف)', 'c');
      }
      function drawGps() { var b = $('#pfGps', el); b.innerHTML = icon(lat == null ? 'gpsFix' : 'checkCircle', 20) + (lat == null ? 'حدّد موقعي الدقيق بالـ GPS (موصى به)' : 'تم حفظ موقعك الدقيق'); }
      function drawNeeds() {
        var hood = v('pfHood').trim(), exp = toInt(v('pfExp')) || 0, pmn = toInt(v('pfPr')) || 0, pmx = toInt(v('pfPx')) || 0, bio = v('pfBio').trim().length;
        $('#pfHoodN', el).innerHTML = need(!hood, 'ناقص: اكتب اسم حيّك (15% من اكتمال الملف)');
        $('#pfExpN', el).innerHTML = need(exp <= 0, 'ناقص: اكتب سنوات خبرتك (سنة على الأقل) (10%)');
        $('#pfPrN', el).innerHTML = need(pmn <= 0, 'ناقص: اكتب أدنى سعر لخدمتك (10%). ' + SQ.priceRangeMsg()) + need(pmn > 0 && pmx < pmn, 'اكتب أعلى سعر (لا يقل عن الأدنى)');
        $('#pfBioN', el).innerHTML = need(bio < 20, 'ناقص: اكتب وصفًا لا يقل عن 20 حرفًا (25% من اكتمال الملف)، متبقي ' + (20 - bio) + ' حرفًا');
        $('#pfBioC', el).textContent = v('pfBio').length + '/200';
      }
      function drawTimes() { $('#pfFrom span', el).textContent = 'من ' + SQ.t12(from); $('#pfTo span', el).textContent = 'إلى ' + SQ.t12(to); $('#pfTf', el).value = from; $('#pfTt', el).value = to; }
      var CS = { pending: ['بانتظار موافقة الإدارة', '#B45309'], approved: ['تمت الموافقة', '#1FA463'], rejected: ['لم تُقبل', '#D64545'] };
      function drawCustom() {
        $('#pfCl', el).innerHTML = custom.filter(function (x) { return x && x.status !== 'approved'; }).slice(0, 5).map(function (c) {
          var s = CS[c.status] || ['', '#5B6F86'], sg = val(c.suggest);
          return '<div class="pf-cs" style="color:' + s[1] + '">' + esc('• ' + val(c.name) + ' — ' + s[0] + (sg ? ' (اقتراح الإدارة: ' + sg + ')' : '')) + '</div>';
        }).join('');
      }
      function loadCustom() {
        return SQ.rpc('my_custom_services', { p_id: S.pid, p_token: S.token }).then(function (r) { if (live() && Array.isArray(r)) { custom = r; drawCustom(); } }).catch(function () { });
      }

      /* ---- البريد ---- */
      function emailRe() { return EMAIL_RE.test(lower()); }
      function drawEmail() {
        var box = $('#pfEmSt', el), typed = lower(), inp = $('#pfEm', el);
        var verOk = savedEmail !== '' && typed === savedEmail && (verified || me.email_verified === true);
        if (verOk) {
          if (inp) { inp.readOnly = true; if (inp.parentNode) inp.parentNode.classList.add('pf-lock'); }
          box.innerHTML = '<div class="pf-ok"><span>✅</span><span>تم التحقق من البريد</span></div><div class="fld-h" style="font-size:12px;color:#5B6F86;margin:2px 4px">يتغير بطلب وموافقة الإدارة</div><button type="button" class="btn-t pf-nm" data-go="/contact-change/email">' + icon('editNote', 16) + 'طلب تغيير البريد الإلكتروني</button>';
          return;
        }
        if (!typed) { box.innerHTML = ''; return; }
        var bz = savingEmail || sending, h = '';
        if (typed !== savedEmail || !codeOpen) {
          h += '<div class="row"><button type="button" class="btn" id="pfEmGo"' + (bz || !emailRe() ? ' disabled' : '') + '>' + icon('check', 18, '#fff') + (bz ? 'جارٍ الإرسال…' : 'موافق') + '</button>' +
            (savedEmail && typed === savedEmail && !codeOpen ? '<button type="button" class="btn-t" id="pfHave">لدي رمز</button>' : '') + '</div>';
        }
        if (codeOpen && typed === savedEmail) {
          h += '<div class="pf-code"><b>اكتب الرمز الذي وصل إلى بريدك</b><input type="text" id="pfCode" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="one-time-code">' +
            '<div class="pf-two"><button type="button" class="btn" id="pfChk"' + (checking ? ' disabled' : '') + '>' + (checking ? 'جارٍ التحقق…' : 'تأكيد البريد') + '</button><button type="button" class="btn btn-o" id="pfRe"' + (sending || cool > 0 ? ' disabled' : '') + '>' + (cool > 0 ? 'إعادة الإرسال (' + cool + ')' : 'إرسال رمز جديد') + '</button></div></div>' + U.spamTip();
        }
        var keep = $('#pfCode', el), kv = keep ? keep.value : '';
        box.innerHTML = h; var nc = $('#pfCode', el); if (nc && kv) nc.value = kv;
      }
      function updCool() { var b = $('#pfRe', el); if (b) { b.disabled = sending || cool > 0; b.textContent = cool > 0 ? 'إعادة الإرسال (' + cool + ')' : 'إرسال رمز جديد'; } }
      function startCool() {
        if (coolT) clearInterval(coolT); cool = 60; updCool();
        coolT = setInterval(function () { if (!live()) { clearInterval(coolT); return; } cool--; updCool(); if (cool <= 0) clearInterval(coolT); }, 1000);
      }
      function saveEmail() {
        var em = lower();
        if (em && !EMAIL_RE.test(em)) return U.toast('البريد الإلكتروني غير صحيح');
        savingEmail = true; drawEmail();
        SQ.rpc('update_profile', { p_id: S.pid, p_token: S.token, p: { email: em } }).then(function () {
          if (!live()) return; savedEmail = em; verified = false; codeOpen = false; savingEmail = false; drawEmail();
          U.toast(em === '' ? 'تم حذف البريد' : 'تم حفظ البريد. اضغط "أرسل رمز التأكيد" لتوثيقه');
        }).catch(function (e) { if (!live()) return; savingEmail = false; drawEmail(); U.toast(SQ.errMsg(e)); });
      }
      function confirmEmail() {
        var em = lower();
        if (!EMAIL_RE.test(em)) return U.toast('البريد الإلكتروني غير صحيح');
        savingEmail = true; drawEmail();
        SQ.rpc('update_profile', { p_id: S.pid, p_token: S.token, p: { email: em } }).then(function () {
          return SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token });
        }).then(function (m) {
          if (!live()) return; savingEmail = false;
          if (!m || String(m.email || '').toLowerCase() !== em) { drawEmail(); return U.toast('تعذّر حفظ البريد، حاول مرة أخرى'); }
          savedEmail = em; verified = m.email_verified === true; codeOpen = false;
          if (verified) { me.email = m.email; me.email_verified = true; drawEmail(); return; }
          sendCode();
        }).catch(function (e) { if (!live()) return; savingEmail = false; drawEmail(); U.toast(SQ.errMsg(e)); });
      }
      function sendCode() {
        sending = true; drawEmail();
        SQ.callFn('send-email-code', { id: S.pid, token: S.token }).then(function () {
          if (!live()) return; sending = false; codeOpen = true; drawEmail(); startCool();
          U.toast('أرسلنا رمزًا من 4 أرقام إلى بريدك (تفقد الرسائل غير المرغوبة أيضًا)');
        }).catch(function (e) {
          if (!live()) return; sending = false;
          if (e && e.code === 'wait') codeOpen = true;
          drawEmail(); U.toast(SQ.errMsg(e));
        });
      }
      function checkCode() {
        var c = ($('#pfCode', el) || { value: '' }).value.trim();
        if (c.length !== 4) return U.toast('اكتب الرمز المكوّن من 4 أرقام');
        checking = true; drawEmail(); var inp = $('#pfCode', el); if (inp) inp.value = c;
        SQ.rpc('verify_email_code', { p_id: S.pid, p_token: S.token, p_code: c }).then(function (r) {
          if (!live()) return; checking = false;
          if (r && r.ok === true) { verified = true; codeOpen = false; drawEmail(); U.toast('تم توثيق بريدك ✓'); return; }
          var e = r && r.error; drawEmail();
          if (e === 'wrong') U.toast('الرمز غير صحيح (متبقي ' + r.left + ' محاولات). أعد الكتابة');
          else U.toast(e === 'expired' ? 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا' : e === 'too_many' ? 'محاولات كثيرة. اطلب رمزًا جديدًا' : 'اطلب رمزًا جديدًا');
        }).catch(function (e) { if (!live()) return; checking = false; drawEmail(); U.toast(SQ.errMsg(e)); });
      }

      /* ---- الصورة ---- */
      function pickPhoto(file) {
        if (!file) return;
        function fail() { if (live()) U.toast('تعذّر اختيار الصورة'); }
        var url = URL.createObjectURL(file), im = new Image();
        im.onerror = function () { URL.revokeObjectURL(url); fail(); };
        im.onload = function () {
          URL.revokeObjectURL(url);
          try {
            var w = im.naturalWidth, h = im.naturalHeight, side = Math.min(w, h), cv = document.createElement('canvas'), g;
            cv.width = cv.height = 320; g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
            g.drawImage(im, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 320, 320);
            var b64 = cv.toDataURL('image/jpeg', 0.8).split(',')[1];
            picBusy = true; drawPhoto();
            SQ.callFn('upload-photo', { id: S.pid, token: S.token, image: b64 }).then(function (r) {
              if (!live()) return; photo = val(r && r.url); picBusy = false; drawPhoto();
            }).catch(function (e) { if (!live()) return; picBusy = false; drawPhoto(); U.toast(SQ.errMsg(e)); });
          } catch (e) { fail(); }
        };
        im.src = url;
      }

      /* ---- رابط الملف واسم المستخدم ---- */
      function link() { return SQ.profileLink(user); }
      function drawBox() {
        $('#pfBox', el).innerHTML = '<div class="pf-bx" style="display:flex;align-items:center;gap:8px;padding:8px 14px"><div class="u" dir="ltr" style="flex:1;font-weight:800;color:#1F6FD0;font-size:16px;text-align:start">@' + esc(user) + '</div>' +
          (changed ? '<span style="font-size:12px;color:#5B6F86">تم استخدام التغيير</span>' : '<button type="button" class="btn-t" id="pfRen" style="font-size:13px">' + icon('edit', 16) + 'تغيير (مرة واحدة)</button>') + '</div>';
      }
      var UN_MSG = { short: 'قصير جدًا، الحد الأدنى 3 أحرف', long: 'طويل جدًا، الحد الأقصى 20 حرفًا', start: 'يجب أن يبدأ بحرف إنجليزي', chars: 'حروف غير مسموحة: استخدم حروفًا إنجليزية وأرقامًا و _ فقط', taken: 'اسم المستخدم هذا غير متاح', reserved: 'هذا الاسم محجوز', same: 'هذا هو اسمك الحالي', already: 'سبق أن غيّرت اسم المستخدم', error: 'تعذّر التحقق، حاول مرة أخرى' };
      function rename() {
        var st = 'same', seq = 0, timer = null, saving = false;
        U.dialog({ title: 'تغيير اسم المستخدم',
          body: '<p class="dlg-p" style="font-size:12px;line-height:1.6">يمكن تغييره مرة واحدة فقط، فاختره بعناية. حروف إنجليزية وأرقام و _ (3 إلى 20)، يبدأ بحرف، وتتحول تلقائيًا إلى حروف صغيرة.</p><div class="pf-pre"><span>@</span><input type="text" id="pfUn" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="username" value="' + esc(user) + '"></div><div id="pfUnM" style="font-size:12.5px;font-weight:700;margin-top:6px;min-height:18px"></div>',
          onOpen: function (ov) {
            var i = $('#pfUn', ov), m = $('#pfUnM', ov), ok = $('.dlg-a .btn:last-child', ov) || null;
            function paint(txt, col) { m.textContent = txt || ''; m.style.color = col || '#D64545'; i.style.borderColor = txt ? col : ''; }
            function setBtn() { var bs = ov.querySelectorAll('button'), b = bs[bs.length - 1]; if (b) { b.disabled = st !== 'ok' || saving; b.style.opacity = b.disabled ? .5 : 1; } }
            function check() {
              clearTimeout(timer);
              var t = i.value.trim().toLowerCase();
              if (t === user.toLowerCase()) { st = 'same'; paint('', ''); return setBtn(); }
              if (t.length < 3) st = 'short'; else if (t.length > 20) st = 'long'; else if (!/^[a-z]/.test(t)) st = 'start'; else if (!/^[a-z0-9_]+$/.test(t)) st = 'chars'; else st = '';
              if (st) { paint(UN_MSG[st], '#D64545'); return setBtn(); }
              st = 'wait'; paint('جارٍ التحقق…', '#5B6F86'); setBtn();
              var my = ++seq;
              timer = setTimeout(function () {
                SQ.rpc('username_status', { p_id: S.pid, p_token: S.token, p_username: t }).then(function (r) {
                  if (my !== seq) return; st = val(r);
                  if (st === 'ok') paint('✓ متاح', '#1E9E5A'); else paint(UN_MSG[st] || UN_MSG.error, '#D64545');
                  setBtn();
                }).catch(function () { if (my !== seq) return; st = 'error'; paint(UN_MSG.error, '#D64545'); setBtn(); });
              }, 450);
            }
            i.addEventListener('input', function () { var t = i.value.toLowerCase().replace(/[^a-z0-9_]/g, '').substring(0, 20); if (t !== i.value) i.value = t; check(); });
            ov._unChk = function () { saving = true; setBtn(); }; ov._unBad = function (t) { saving = false; st = 'ok'; paint(t, '#D64545'); setBtn(); };
            setTimeout(function () { setBtn(); i.focus(); }, 0);
          },
          actions: [{ label: 'إلغاء' }, { label: 'حفظ', primary: true, cb: function (h) {
            if (st !== 'ok' || saving) return false;
            var nv = $('#pfUn', h.el).value.trim();
            h.el._unChk && h.el._unChk();
            SQ.rpc('set_username', { p_id: S.pid, p_token: S.token, p_username: nv }).then(function (r) { if (!live()) return; user = val(r); changed = true; drawBox(); h.close(); }).catch(function (e) { h.el._unBad && h.el._unBad(SQ.errMsg(e)); });
            return false;
          } }] });
      }

      function pwDlg() {
        var hasPw = me.has_password === true;
        U.dialog({ title: hasPw ? 'تغيير كلمة السر' : 'إنشاء كلمة سر',
          body: (hasPw ? fld('كلمة السر الحالية', '<input type="password" id="pwO" autocomplete="current-password">') : '') + fld('كلمة السر الجديدة (6 أحرف على الأقل)', '<input type="password" id="pwN" autocomplete="new-password">') + fld('أعد كتابة كلمة السر الجديدة', '<input type="password" id="pwC" autocomplete="new-password">') + '<div class="pf-need" id="pwE" style="display:none"></div>',
          actions: [{ label: 'إلغاء' }, { label: 'حفظ', primary: true, cb: function (h) {
            var o = hasPw ? $('#pwO', h.el).value : null, n = $('#pwN', h.el).value, c = $('#pwC', h.el).value, er = $('#pwE', h.el);
            function bad(t) { er.style.display = ''; er.textContent = t; return false; }
            if (hasPw && !o) return bad('اكتب كلمة السر الحالية');
            if (n.length < 6) return bad('كلمة السر 6 أحرف على الأقل');
            if (n !== c) return bad('كلمتا السر غير متطابقتين');
            SQ.rpc('set_password', { p_id: S.pid, p_token: S.token, p_new: n, p_old: o }).then(function (r) {
              if (r && r.token) S.signIn(S.pid, r.token);
              me.has_password = true; U.toast('تم تغيير كلمة السر'); var b = $('#pfPw', el); if (b) b.lastChild.textContent = 'تغيير كلمة السر';
              h.close();
            }).catch(function (e) { bad(SQ.errMsg(e)); });
            return false;
          } }],
          onOpen: function (ov) {
            var tg = document.createElement('label'); tg.className = 'chk'; tg.innerHTML = '<input type="checkbox"><span>إظهار كلمات السر</span>';
            var box = $('.dlg-b', ov); box.appendChild(tg);
            tg.firstChild.addEventListener('change', function () { ['pwO', 'pwN', 'pwC'].forEach(function (i) { var x = $('#' + i, ov); if (x) x.type = tg.firstChild.checked ? 'text' : 'password'; }); });
          } });
      }

      /* ---- خدمة خاصة ---- */
      function customDlg() {
        U.dialog({ title: 'اقتراح خدمة خاصة',
          body: '<p class="dlg-p" style="font-size:12.5px;line-height:1.5">إن كانت خدمتك غير موجودة في القائمة اكتبها هنا. تراجعها الإدارة وقد تضيفها للجميع.</p>' + fld('اسم الخدمة', '<input type="text" id="pfCn" maxlength="40">') + fld('وصف قصير (اختياري)', '<textarea id="pfCd" rows="2" maxlength="200" style="min-height:70px"></textarea>'),
          actions: [{ label: 'إلغاء' }, { label: 'إرسال للإدارة', primary: true, cb: function (h) {
            var nm = $('#pfCn', h.el).value.trim(), d = $('#pfCd', h.el).value.trim();
            if (nm.length < 2) { U.toast('اكتب اسم الخدمة'); return; }
            SQ.rpc('suggest_service', { p_id: S.pid, p_token: S.token, p_name: nm, p_note: d }).then(function () {
              if (!live()) return; U.toast('أرسلنا اقتراحك للإدارة وسنخبرك بالقرار في الرسائل'); return loadCustom();
            }).catch(function (e) { if (live()) U.toast(SQ.errMsg(e)); });
          } }] });
      }

      /* ---- الحفظ ---- */
      function submit() {
        if (busy) return;
        var d = bdLocked ? 1 : toInt(v('pfD')), m = bdLocked ? 1 : toInt(v('pfM')), y = bdLocked ? 2000 : toInt(v('pfY'));
        if (!bdLocked && (d == null || m == null || y == null)) return U.toast('اختر تاريخ ميلادك الحقيقي');
        if (!cityId) return U.toast('اختر مدينتك');
        if (!services.length) return U.toast('اختر خدمة واحدة على الأقل أو اقترح خدمة خاصة');
        var exp = toInt(v('pfExp'));
        if (exp == null) return U.toast('اكتب سنوات الخبرة');
        var city = M.city(cityId);
        function p2(n, l) { var s = String(n); while (s.length < l) s = '0' + s; return s; }
        var body = {
          name: v('pfName').trim(), state_id: st.id, city_id: city.id, hood: v('pfHood').trim(), lat: lat != null ? lat : city.lat, lng: lng != null ? lng : city.lng,
          radius: radius, services: services.slice(), experience: exp, price: toInt(v('pfPr')) || 0, price_max: toInt(v('pfPx')) || 0, bio: v('pfBio').trim(), from: from, to: to, photo: photo,
          birth_date: p2(y, 4) + '-' + p2(m, 2) + '-' + p2(d, 2)
        };
        if (bdLocked) delete body.birth_date;
        if (lat == null) { delete body.lat; delete body.lng; }
        var pmn = body.price, pmx = body.price_max, fl = SQ.priceFloor(), cp = SQ.priceCap();
        if (pmn > 0 && pmx > 0 && pmx < pmn) return U.toast('أعلى سعر يجب ألا يقل عن أدنى سعر');
        if (pmn > 0 && (pmn < fl || pmn > cp)) return U.toast(SQ.priceRangeMsg());
        if (pmx > 0 && (pmx < fl || pmx > cp)) return U.toast(SQ.priceRangeMsg());
        busy = true; var b = $('#pfSave', el); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
        SQ.rpc('update_profile', { p_id: S.pid, p_token: S.token, p: body }).then(function () {
          if (!live()) return; busy = false; SQ.back();
        }).catch(function (e) {
          if (!live()) return; busy = false; b.disabled = false; b.textContent = 'حفظ التعديلات'; U.toast(SQ.errMsg(e));
        });
      }


      /* ---- معرض الأعمال ---- */
      var gal = [], galBusy = false;
      function drawGal() {
        var b = $('#pfGal', el); if (!b) return;
        b.innerHTML = gal.map(function (g, i) { return '<div class="gal-i"><img src="' + esc(g.img) + '" alt=""><div class="grow"><input type="text" maxlength="120" data-gc="' + i + '" placeholder="وصف قصير للعمل" value="' + esc(g.cap || '') + '"></div><button type="button" class="mini" data-gd="' + i + '" aria-label="حذف">✕</button></div>'; }).join('') +
          (gal.length < 5 ? '<button type="button" class="btn btn-o" id="pfGalAdd" style="min-height:42px">' + icon('image', 18) + 'إضافة عمل (' + gal.length + '/5)</button>' : '') +
          (gal.length || galBusy ? '<button type="button" class="btn" id="pfGalSave" style="min-height:42px;margin-top:8px"' + (galBusy ? ' disabled' : '') + '>' + (galBusy ? 'جارٍ الحفظ…' : 'حفظ المعرض') + '</button>' : '');
      }
      SQ.rpc('provider_my_portfolio', { p_id: S.pid, p_token: S.token }).then(function (r) { if (live() && Array.isArray(r)) { gal = r.map(function (x) { return { img: String(x.img || ''), cap: String(x.cap || '') }; }); drawGal(); } }).catch(function () { });
      drawGal();
      on(el, 'click', '#pfGalAdd', function () { $('#pfGalF', el).click(); });
      on(el, 'click', '[data-gd]', function (e, b) { gal.splice(+b.getAttribute('data-gd'), 1); drawGal(); });
      el.addEventListener('input', function (e) { var i = e.target.getAttribute && e.target.getAttribute('data-gc'); if (i != null && gal[+i]) gal[+i].cap = e.target.value; });
      $('#pfGalF', el).addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        var url = URL.createObjectURL(f), im = new Image();
        im.onerror = function () { URL.revokeObjectURL(url); U.toast('تعذّر اختيار الصورة'); };
        im.onload = function () {
          URL.revokeObjectURL(url);
          try {
            var w = im.naturalWidth, h = im.naturalHeight, r = Math.min(1, 800 / Math.max(w, h)), cv = document.createElement('canvas'), g;
            cv.width = Math.round(w * r); cv.height = Math.round(h * r); g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height);
            var q = 0.72, d = cv.toDataURL('image/jpeg', q);
            while (d.length > 390000 && q > 0.3) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
            if (d.length > 390000) return U.toast('الصورة كبيرة جدًا، اختر صورة أخرى');
            gal.push({ img: d, cap: '' }); drawGal();
          } catch (x) { U.toast('تعذّر اختيار الصورة'); }
        };
        im.src = url;
      });
      on(el, 'click', '#pfGalSave', function () {
        if (galBusy) return; galBusy = true; drawGal();
        SQ.rpc('set_portfolio', { p_id: S.pid, p_token: S.token, p_items: gal.map(function (g) { return { img: g.img, cap: String(g.cap || '').trim() }; }) })
          .then(function () { U.toast('تم حفظ معرض الأعمال'); }).catch(function (e) { U.toast(SQ.errMsg(e)); }).then(function () { galBusy = false; if (live()) drawGal(); });
      });

      /* ---- الأحداث ---- */
      on(el, 'click', '#pfPick', function () { $('#pfFile', el).click(); });
      $('#pfFile', el).addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; pickPhoto(f); });
      on(el, 'click', '#pfGps', function () {
        U.detectLocation().then(function (l) { if (l && live()) { lat = l.lat; lng = l.lng; drawGps(); U.toast('تم حفظ موقعك الدقيق'); } });
      });
      on(el, 'click', '[data-sv]', function (e, b) {
        var id = b.getAttribute('data-sv'), k = services.indexOf(id);
        if (k >= 0) { services.splice(k, 1); b.classList.remove('on'); return; }
        if (services.length >= 3) return U.toast('يمكنك اختيار 3 خدمات كحد أقصى');
        services.push(id); b.classList.add('on');
      });
      on(el, 'click', '[data-rd]', function (e, b) { radius = b.getAttribute('data-rd'); U.$$('[data-rd]', el).forEach(function (x) { x.classList.toggle('on', x === b); }); });
      on(el, 'click', '#pfCu', customDlg);
      on(el, 'click', '#pfPw', pwDlg);
      on(el, 'click', '#pfEmGo', function () { lower() ? confirmEmail() : saveEmail(); });
      on(el, 'click', '#pfSend', sendCode);
      on(el, 'click', '#pfRe', sendCode);
      on(el, 'click', '#pfHave', function () { codeOpen = true; drawEmail(); });
      on(el, 'click', '#pfChk', checkCode);
      on(el, 'click', '#pfRen', rename);
      on(el, 'click', '#pfSave', submit);
      el.addEventListener('change', function (e) {
        var id = e.target.id;
        if (id === 'pfSt') {
          st = M.states.filter(function (s) { return s.id === e.target.value; })[0] || null; cityId = '';
          $('#pfCt', el).innerHTML = opts(cities(), '', 'المدينة / المنطقة');
        } else if (id === 'pfCt') cityId = e.target.value;
        else if (id === 'pfTf') { from = hm(e.target.value, from); drawTimes(); }
        else if (id === 'pfTt') { to = hm(e.target.value, to); drawTimes(); }
      });
      el.addEventListener('input', function (e) {
        var id = e.target.id;
        if (id === 'pfEm') drawEmail();
        else if (id === 'pfHood' || id === 'pfExp' || id === 'pfPr' || id === 'pfPx' || id === 'pfBio') drawNeeds();
      });

      drawPhoto(); drawGps(); drawNeeds(); drawTimes(); drawEmail(); drawBox(); drawCustom(); loadCustom();
    }
    load();
    return function () { alive = false; if (coolT) clearInterval(coolT); };
  };
})();
