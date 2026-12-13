/* قريب (الويب الخفيف): نموذج التسجيل كمقدم خدمة — U.profileForm(el, {isRegister, fromAccount, header(html), onSubmit(body)->Promise}).
   منقول من profile_form.dart (وضع التسجيل). يعرض «روبوت زول قريب» أعلى النموذج ويتفاعل مع قوة كلمة السر. */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, M = SQ.meta, esc = SQ.esc, icon = U.icon, $ = U.$, on = U.on;
  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* قوة كلمة السر: -1 فارغة، 0 قصيرة، 1 ضعيفة، 2 مقبولة، 3 قوية، 4 ممتازة */
  SQ.pwLevel = function (p) {
    p = String(p || ''); if (!p) return -1; if (p.length < 6) return 0;
    var pts = (p.length >= 8 ? 1 : 0) + (p.length >= 12 ? 1 : 0) + (/\d/.test(p) && /[A-Za-z؀-ۿ]/.test(p) ? 1 : 0) + (/[a-z]/.test(p) && /[A-Z]/.test(p) ? 1 : 0) + (/[^\w\s؀-ۿ]/.test(p) ? 1 : 0);
    return pts <= 1 ? 1 : pts === 2 ? 2 : pts === 3 ? 3 : 4;
  };
  var LV = [['قصيرة: أكمل 6 أحرف', '#F0A020'], ['ضعيفة: زدها أحرفًا وأرقامًا', '#F0A020'], ['مقبولة', '#2B8CF0'], ['قوية', '#1FA463'], ['ممتازة', '#12803F']];

  U.css('rg',
    '.rg-s{padding:18px 0 8px;font-weight:700;font-size:15px;color:var(--navy)}' +
    '.rg-ph{display:flex;justify-content:center;margin-top:4px}.rg-pk{position:relative;border:0;background:none;padding:0;cursor:pointer;width:96px;height:96px;border-radius:50%}' +
    '.rg-pk .rg-cam{position:absolute;bottom:0;left:0;width:32px;height:32px;border-radius:50%;background:var(--blue);display:grid;place-items:center}' +
    '.rg-c{text-align:center;color:var(--mute);font-size:12px;margin:4px 0 6px}' +
    '.rg-g3{display:flex;gap:8px}.rg-g3 .fld{margin:0}.rg-g3 .f1{flex:1;min-width:0}.rg-g3 .f2{flex:2;min-width:0}' +
    '.rg-rd{display:flex;flex-wrap:wrap;gap:4px 6px}.rg-sv .chip,.rg-rd .chip{min-height:32px;padding:5px 12px}' +
    '.rg-two{display:flex;gap:8px}.rg-two>*{flex:1;min-width:0}.rg-hint{margin-top:6px;color:var(--mute);font-size:12px;line-height:1.5}' +
    '.rg-tm{position:relative;overflow:hidden}.rg-tm input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}' +
    '.rg-cnt{text-align:end;font-size:12px;color:var(--mute);margin-top:-8px}' +
    '.rg-bar{display:flex;gap:4px;margin:-6px 0 4px}.rg-bar i{flex:1;height:5px;border-radius:3px;background:#E3EAF3;transition:background .25s}' +
    '.rg-bt{font-size:12.5px;font-weight:700;min-height:18px;margin-bottom:8px}' +
    '.rg-lk{color:var(--blue);font-weight:800;text-decoration:underline;cursor:pointer;background:none;border:0;padding:0;font:inherit}');

  function val(v) { return v == null ? '' : String(v); }
  function toInt(s) { var t = String(s == null ? '' : s).replace(/[٠-٩]/g, function (m) { return String(m.charCodeAt(0) - 1632); }).trim(); return /^[+-]?\d+$/.test(t) ? parseInt(t, 10) : null; }
  function hm(v, d) { var m = /^(\d{1,2}):(\d{2})/.exec(val(v)); return m ? (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2] : d; }
  function opts(list, cur, ph) { return '<option value="">' + esc(ph) + '</option>' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function fld(label, inner, note) { return '<label class="fld"><span class="fld-l">' + esc(label) + '</span>' + inner + (note ? '<span class="fld-n">' + esc(note) + '</span>' : '') + '</label>'; }
  function eye(show) { return icon(show ? 'eyeOff' : 'eye', 22); }

  U.profileForm = function (el, o) {
    var alive = true, fromAcc = !!o.fromAccount, askPhone = !fromAcc || S.accountNeedsPhone, askPw = !fromAcc;
    var st = null, cityId = '', services = [], radius = '10', from = '08:00', to = '20:00', photo = '', lat = null, lng = null, busy = false, picBusy = false, customName = '', customNote = '', ok18 = false, mas = null, showPw = false;
    var nowY = new Date().getFullYear(), days = [], yrs = [], i;
    for (i = 1; i <= 31; i++) days.push([i, String(i)]);
    for (i = 0; i <= nowY - 1950; i++) yrs.push([nowY - i, String(nowY - i)]);
    var mons = AR_M.map(function (m, k) { return [k + 1, m]; });
    var states = M.states.map(function (s) { return [s.id, s.name]; });
    function cities() { return st ? st.cities.map(function (c) { return [c.id, c.name]; }) : []; }
    function live() { return alive && el.isConnected; }
    function v(id) { return $('#' + id, el).value; }

    var chips = M.cats.map(function (c) { var l = M.services.filter(function (s) { return s.cat === c.id; }); if (!l.length) return ''; return '<div style="font-weight:800;font-size:13px;margin:12px 0 6px;color:' + esc(c.color) + '">' + esc(c.icon + ' ' + c.name) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + l.map(function (s) { return '<button type="button" class="chip" data-sv="' + esc(s.id) + '">' + esc(s.icon + ' ' + s.name) + '</button>'; }).join('') + '</div>'; }).join('');
    var rads = [['5', '5 كم'], ['10', '10 كم'], ['20', '20 كم'], ['all', 'كل المدينة']].map(function (r) { return '<button type="button" class="chip' + (radius === r[0] ? ' on' : '') + '" data-rd="' + r[0] + '">' + esc(r[1]) + '</button>'; }).join('');

    el.innerHTML = (o.header || '') +
      '<div id="rgPh"></div><div class="rg-c">صورة شخصية واضحة (تزيد ثقة الزبائن)</div>' +
      '<div class="rg-s">بياناتك</div>' +
      fld('الاسم الرباعي', '<input type="text" id="rgName" autocomplete="name"' + (fromAcc ? ' readonly value="' + esc(S.aName || '') + '"' : '') + '>', fromAcc ? '' : 'اسمك الحقيقي كما في الهوية. لا يمكن تغييره بعد التسجيل') +
      (askPhone ? U.phoneField({ label: 'رقم الهاتف', id: 'rgPhone', autocomplete: 'username' }) : '') +
      U.phoneField({ label: 'رقم الواتساب', id: 'rgWa', autocomplete: 'off' }) + (fromAcc ? '' : '<div class="rg-hint" style="margin:-6px 0 10px">اتركه فارغًا لو هو نفس رقم الهاتف</div>') +
      (askPw ? '<label class="fld"><span class="fld-l">كلمة السر (6 أحرف على الأقل)</span><span class="pw-w"><input id="rgPw" type="password" autocomplete="new-password"><button type="button" class="pw-t" data-eye aria-label="إظهار كلمة السر">' + eye(false) + '</button></span></label>' +
        '<div class="rg-bar" id="rgBar"><i></i><i></i><i></i><i></i></div><div class="rg-bt" id="rgBt"></div>' : '') +
      '<div class="rg-s">تاريخ الميلاد (18 سنة فأكثر) — اكتب عمرك الحقيقي</div>' +
      '<div class="rg-g3"><div class="f1">' + fld('اليوم', '<select id="rgD">' + opts(days, '', 'اليوم') + '</select>') + '</div><div class="f2">' + fld('الشهر', '<select id="rgM">' + opts(mons, '', 'الشهر') + '</select>') + '</div><div class="f2">' + fld('السنة', '<select id="rgY">' + opts(yrs, '', 'السنة') + '</select>') + '</div></div>' +
      '<div class="rg-s">موقعك</div>' +
      fld('الولاية', '<select id="rgSt">' + opts(states, '', 'الولاية') + '</select>') + fld('المدينة / المنطقة', '<select id="rgCt">' + opts([], '', 'المدينة / المنطقة') + '</select>') +
      fld('الحي', '<input type="text" id="rgHood">') + '<button type="button" class="btn btn-o" id="rgGps"></button>' +
      '<div class="rg-s">خدماتك (حتى 3 خدمات)</div><div class="rg-sv">' + chips + '</div>' +
      '<div style="margin-top:8px"><button type="button" class="btn btn-o" id="rgCu" style="min-height:40px">' + icon('addCircle', 18) + 'خدمتي غير موجودة؟ اقترح خدمة خاصة</button><div id="rgCl"></div></div>' +
      '<div class="rg-s">نطاق التغطية</div><div class="rg-rd" id="rgRd">' + rads + '</div>' +
      '<div class="rg-s">العمل</div>' + fld('سنوات الخبرة', '<input type="text" id="rgExp" inputmode="numeric">') +
      '<div class="rg-two">' + fld('أدنى سعر (جنيه)', '<input type="text" id="rgPr" inputmode="numeric">') + fld('أعلى سعر (جنيه)', '<input type="text" id="rgPx" inputmode="numeric">') + '</div>' +
      '<div class="rg-hint" style="margin-top:-6px">السعر النهائي يُحدَّد بالاتفاق مع الزبون بعد أن تعرف حجم الخدمة، ويقع بين الأدنى والأعلى. يظهر هذا للزبون في ملفك.</div>' +
      '<div class="rg-two" style="margin-top:10px"><label class="btn btn-o rg-tm" id="rgFrom"><span></span><input type="time" id="rgTf"></label><label class="btn btn-o rg-tm" id="rgTo"><span></span><input type="time" id="rgTt"></label></div>' +
      '<label class="fld" style="margin-top:10px"><span class="fld-l">نبذة عنك وعن شغلك</span><textarea id="rgBio" rows="3" maxlength="200"></textarea></label><div class="rg-cnt" id="rgBioC"></div>' +
      '<label class="chk" style="align-items:flex-start;font-size:13px;line-height:1.6"><input type="checkbox" id="rgOk"><span>أقرّ أن عمري 18 سنة فأكثر وأن بياناتي صحيحة، وأوافق على <button type="button" class="rg-lk" id="rgLg">الشروط والأحكام</button>، والتواصل معي للتحقق من هويتي.</span></label>' +
      (o.footer || '') + '<div style="height:10px"></div><button type="button" class="btn" id="rgGo">إنشاء الحساب</button><div style="height:30px"></div>';

    function drawPhoto() { $('#rgPh', el).innerHTML = '<div class="rg-ph"><button type="button" class="rg-pk" id="rgPick" aria-label="تغيير الصورة"' + (picBusy ? ' disabled' : '') + '>' + U.avatar(photo, v('rgName'), 96) + '<span class="rg-cam">' + icon('camera', 16, '#fff') + '</span></button></div><input type="file" id="rgFile" accept="image/*" hidden>'; }
    function drawGps() { $('#rgGps', el).innerHTML = icon(lat == null ? 'gpsFix' : 'checkCircle', 20) + (lat == null ? 'حدّد موقعي الدقيق بالـ GPS (موصى به)' : 'تم حفظ موقعك الدقيق'); }
    function drawTimes() { $('#rgFrom span', el).textContent = 'من ' + SQ.t12(from); $('#rgTo span', el).textContent = 'إلى ' + SQ.t12(to); $('#rgTf', el).value = from; $('#rgTt', el).value = to; }
    function drawCustom() { $('#rgCl', el).innerHTML = customName ? '<div class="pf-cs" style="font-size:12.5px;margin-top:6px;color:#1FA463">' + esc('✓ خدمة مقترحة: ' + customName + ' (تراجعها الإدارة)') + ' <button type="button" class="btn-t" id="rgCx" style="font-size:12px">إزالة</button></div>' : ''; }
    function drawPw() {
      if (!askPw) return; var l = SQ.pwLevel(v('rgPw')), segs = $('#rgBar', el).children, n = l < 0 ? 0 : l <= 1 ? 1 : l, k;
      for (k = 0; k < 4; k++) segs[k].style.background = k < n ? LV[l][1] : '';
      var bt = $('#rgBt', el); bt.textContent = l < 0 ? '' : LV[l][0]; bt.style.color = l < 0 ? '' : LV[l][1];
    }
    drawPhoto(); drawGps(); drawTimes(); drawCustom(); drawPw();

    /* الروبوت */
    SQ.loadScript('mascot').then(function () { if (alive && el.isConnected && SQ.mascot) mas = SQ.mascot(el, { tips: ['الصورة الواضحة تكسبك ثقة أكثر 📸', 'اكتب اسمك الرباعي الحقيقي', 'اختر كلمة سر قوية: حروف وأرقام ورموز 🔐', 'اكتب نبذة تذكر فيها خبرتك ✍️', 'اختر حتى 3 خدمات تتقنها 🛠️', 'حدّد موقعك بالـ GPS ليجدك الزبائن القريبون 📍'], firstHint: 'أهلًا بك! اكتب اسمك الرباعي ✍️', strength: askPw }); }).catch(function () { /* زخرفة فقط */ });

    function pickPhoto(file) {
      if (!file) return;
      function fail() { if (live()) U.toast('تعذّر اختيار الصورة'); }
      var url = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); fail(); };
      im.onload = function () {
        URL.revokeObjectURL(url);
        try {
          var w = im.naturalWidth, h = im.naturalHeight, side = Math.min(w, h), size = 128, out = '', cv = document.createElement('canvas'), g, q, s;
          while (size >= 64 && !out) {
            cv.width = cv.height = size; g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
            for (q = 0.7; q >= 0.39; q -= 0.1) { s = cv.toDataURL('image/jpeg', q); if (s.length <= 50000) { out = s; break; } }
            size -= 32;
          }
          if (out && live()) { photo = out; drawPhoto(); } else fail();
        } catch (e) { fail(); }
      };
      im.src = url;
    }
    function customDlg() {
      U.dialog({ title: 'اقتراح خدمة خاصة',
        body: '<p class="dlg-p" style="font-size:12.5px;line-height:1.5">إن كانت خدمتك غير موجودة في القائمة اكتبها هنا. تراجعها الإدارة وقد تضيفها للجميع.</p>' + fld('اسم الخدمة', '<input type="text" id="rgCn" maxlength="40">') + fld('وصف قصير (اختياري)', '<textarea id="rgCd" rows="2" maxlength="200" style="min-height:70px"></textarea>'),
        actions: [{ label: 'إلغاء' }, { label: 'إرسال للإدارة', primary: true, cb: function (h) {
          var nm = $('#rgCn', h.el).value.trim(), d = $('#rgCd', h.el).value.trim();
          if (nm.length < 2) { U.toast('اكتب اسم الخدمة'); return; }
          customName = nm; customNote = d; drawCustom();
        } }] });
    }
    function fail(msg) { if (mas) mas.oops(msg + ' 🤔'); U.toast(msg); }

    function submit() {
      if (busy) return;
      var name = v('rgName').trim();
      if (!SQ.isFullName(name)) return fail('اكتب اسمك الرباعي كاملًا (أربع كلمات)');
      var ph = '';
      if (askPhone) { ph = SQ.normalizePhone('0' + v('rgPhone')); if (!ph) return fail('رقم الهاتف غير صحيح. اكتب 9 أرقام تبدأ بـ 9 أو 1'); }
      if (askPw && v('rgPw').length < 6) return fail('كلمة السر 6 أحرف على الأقل');
      if (!$('#rgOk', el).checked) return fail('أقرّ بأن عمرك 18 سنة فأكثر ووافق على الشروط والأحكام');
      var d = toInt(v('rgD')), m = toInt(v('rgM')), y = toInt(v('rgY'));
      if (d == null || m == null || y == null) return fail('اختر تاريخ ميلادك الحقيقي');
      if (!cityId) return fail('اختر مدينتك');
      if (!services.length && !customName) return fail('اختر خدمة واحدة على الأقل أو اقترح خدمة خاصة');
      var exp = toInt(v('rgExp')); if (exp == null) return fail('اكتب سنوات الخبرة');
      var waRaw = v('rgWa').trim(), wa = waRaw ? SQ.normalizePhone('0' + waRaw) : ''; if (waRaw && !wa) return fail('رقم الواتساب غير صحيح');
      var city = M.city(cityId);
      function p2(n, l) { var s = String(n); while (s.length < l) s = '0' + s; return s; }
      var body = { name: name, whatsapp: wa, state_id: st.id, city_id: city.id, hood: v('rgHood').trim(), lat: lat != null ? lat : city.lat, lng: lng != null ? lng : city.lng, radius: radius, services: services.slice(), experience: exp, price: toInt(v('rgPr')) || 0, price_max: toInt(v('rgPx')) || 0, bio: v('rgBio').trim(), from: from, to: to, photo: photo, birth_date: p2(y, 4) + '-' + p2(m, 2) + '-' + p2(d, 2) };
      if (ph) body.phone = ph;
      if (askPw) body.password = v('rgPw');
      if (customName) { body.custom_service = customName; body.custom_note = customNote; }
      var pmn = body.price, pmx = body.price_max, fl = SQ.priceFloor(), cp = SQ.priceCap();
      if (pmn > 0 && pmx > 0 && pmx < pmn) return fail('أعلى سعر يجب ألا يقل عن أدنى سعر');
      if ((pmn > 0 && (pmn < fl || pmn > cp)) || (pmx > 0 && (pmx < fl || pmx > cp))) return fail(SQ.priceRangeMsg());
      busy = true; var b = $('#rgGo', el); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
      Promise.resolve(o.onSubmit(body)).then(function () { if (ph) S.setLastPhone(SQ.localPhone ? SQ.localPhone(ph) : ph); }).catch(function (e) {
        if (!live()) return; busy = false; b.disabled = false; b.textContent = 'إنشاء الحساب'; fail(SQ.errMsg(e));
      });
    }

    on(el, 'click', '#rgPick', function () { $('#rgFile', el).click(); });
    el.addEventListener('change', function (e) {
      var id = e.target.id;
      if (id === 'rgFile') { var f = e.target.files && e.target.files[0]; e.target.value = ''; pickPhoto(f); }
      else if (id === 'rgSt') { st = M.states.filter(function (s) { return s.id === e.target.value; })[0] || null; cityId = ''; $('#rgCt', el).innerHTML = opts(cities(), '', 'المدينة / المنطقة'); }
      else if (id === 'rgCt') cityId = e.target.value;
      else if (id === 'rgTf') { from = hm(e.target.value, from); drawTimes(); }
      else if (id === 'rgTt') { to = hm(e.target.value, to); drawTimes(); }
    });
    el.addEventListener('input', function (e) {
      var id = e.target.id;
      if (id === 'rgBio') $('#rgBioC', el).textContent = v('rgBio').length + '/200';
      else if (id === 'rgPw') drawPw();
    });
    on(el, 'click', '[data-eye]', function () {
      showPw = !showPw; var pw = $('#rgPw', el); if (pw) pw.type = showPw ? 'text' : 'password';
      U.$$('[data-eye]', el).forEach(function (b) { b.innerHTML = eye(showPw); });
    });
    on(el, 'click', '#rgGps', function () { U.detectLocation().then(function (l) { if (l && live()) { lat = l.lat; lng = l.lng; drawGps(); U.toast('تم حفظ موقعك الدقيق'); } }); });
    on(el, 'click', '[data-sv]', function (e, b) {
      var id = b.getAttribute('data-sv'), k = services.indexOf(id);
      if (k >= 0) { services.splice(k, 1); b.classList.remove('on'); return; }
      if (services.length >= 3) return U.toast('يمكنك اختيار 3 خدمات كحد أقصى');
      services.push(id); b.classList.add('on');
    });
    on(el, 'click', '[data-rd]', function (e, b) { radius = b.getAttribute('data-rd'); U.$$('[data-rd]', el).forEach(function (x) { x.classList.toggle('on', x === b); }); });
    on(el, 'click', '#rgCu', customDlg);
    on(el, 'click', '#rgCx', function () { customName = ''; customNote = ''; drawCustom(); });
    on(el, 'click', '#rgLg', function () { (U.legalSheet ? Promise.resolve() : SQ.loadScript('misc')).then(function () { if (U.legalSheet) U.legalSheet(1); }); });
    on(el, 'click', '#rgGo', submit);
    return function () { alive = false; };
  };
})();
