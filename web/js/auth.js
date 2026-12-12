/* قريب (الويب الخفيف): شاشات الحسابات — login, register, forgot, deleteAccount, banned, welcome.
   منقولة من login.dart / register.dart / forgot.dart / delete_account.dart / banned.dart / onboarding.dart.
   يصدّر: SQ.ui.bannedView(el) لتضمين صفحة الحظر داخل لوحة الخدمات/ملفي كما في Dart. */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, esc = SQ.esc, $ = U.$;
  var IC = U.icons;
  IC.shieldX = IC.shieldX || '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>';
  IC.hourglass = IC.hourglass || '<path d="M6 2h12M6 22h12M7 2v4a5 5 0 0 0 2 4l3 2-3 2a5 5 0 0 0-2 4v2M17 2v4a5 5 0 0 1-2 4l-3 2 3 2a5 5 0 0 1 2 4v2"/>';
  IC.gavel = IC.gavel || '<path d="M14 13l-8.5 8.5a2.1 2.1 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>';
  IC.headset = IC.headset || '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 15a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2zM3 15a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2z"/><path d="M18 17v1a3 3 0 0 1-3 3h-2"/>';
  IC.mailCheck = IC.mailCheck || '<path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"/><path d="M22 7l-10 6L2 7M16 19l2 2 4-4"/>';
  IC.handshake = IC.handshake || '<path d="M11 17l2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.8-3.8a2.5 2.5 0 0 0-3.5 0l-.7.7a1.4 1.4 0 0 1-2 0 1.4 1.4 0 0 0-2 0L2 14M2 8l1 1M22 8l-1 1M7 20l1.5 1.5a1.4 1.4 0 0 0 2-2"/>';
  IC.helmet = IC.helmet || '<path d="M2 18h20v2H2zM4 18v-2a8 8 0 0 1 16 0v2M12 4v6M8 8l1 3M16 8l-1 3"/>';

  U.css('auth',
    '.au{padding:4px 4px 0}.au .btn+.btn,.au .btn+.btn-t{margin-top:10px}.au .btn-t{display:block;width:100%;min-height:44px}' +
    '.au .btn-t.lgsw{width:auto;display:inline-block;padding-inline:8px;margin-top:0}' +
    '.pw-w{display:flex;align-items:center;border:1px solid var(--hair);border-radius:12px;background:#fff;overflow:hidden}.pw-w:focus-within{border-color:var(--blue);box-shadow:0 0 0 1.5px var(--blue)}' +
    '.pw-w input{border:0!important;box-shadow:none!important;flex:1;min-width:0}.pw-t{border:0;background:none;width:48px;height:48px;color:var(--mute);cursor:pointer;display:grid;place-items:center;flex:none}' +
    '.au .fld{margin-bottom:12px}.au input[disabled]{background:#F3F6FA;color:var(--mute)}' +
    '.codein{text-align:center!important;font-size:26px;letter-spacing:8px;font-weight:800;padding:8px 14px!important}' +
    '.codein4{text-align:center!important;direction:ltr;font-size:28px;letter-spacing:12px;padding:8px 14px!important}' +
    '.au-g{color:var(--green);font-weight:700;margin:14px 0 10px}.au-lead{line-height:1.7;color:var(--mute);margin:0 0 14px}' +
    '.sup{margin-top:14px;padding:14px;background:#FFF4E0;border-radius:14px}.sup b{display:block;font-weight:700;line-height:1.6}.sup p{margin:6px 0 0;line-height:1.7;font-size:13px}.sup .btn{margin-top:10px;color:var(--blue)}' +
    '.dwarn{padding:14px;background:#FFF1F1;border:1px solid #F3C6C6;border-radius:14px;color:var(--red);font-weight:600;line-height:1.6}' +
    '.dnote{padding:12px;background:#FFF8E6;border-radius:12px;line-height:1.6;margin-bottom:10px}' +
    '.btn.red{background:var(--red);border-color:var(--red);color:#fff;min-height:50px}.btn.mail{background:#fff;color:var(--blue);border-color:var(--hair)}' +
    '.ban{padding:18px 2px}.ban-h{padding:18px;background:#FFEDED;border:1px solid rgba(214,69,69,.3);border-radius:18px;text-align:center}.ban-h h2{font-size:20px;font-weight:800;color:var(--red);margin:8px 0}.ban-h p{margin:8px 0 0;line-height:1.7}' +
    '.ban-n{margin-bottom:12px;padding:14px;border-radius:14px;border:1px solid}.ban-n .t{display:flex;gap:8px;align-items:center;font-weight:800}.ban-n p{margin:6px 0 0;line-height:1.6}.ban-n hr{border:0;border-top:1px solid var(--hair);margin:14px 0 10px}.ban-n .q{color:var(--mute);font-size:13px;line-height:1.6}' +
    '.ban .btn{margin-top:0}.ban-card{background:#fff;border:1px solid var(--hair);border-radius:16px;padding:16px}.ban-card h3{font-size:17px;font-weight:800;margin-bottom:6px}.ban-card .lead{color:var(--mute);line-height:1.7;margin:0 0 14px}.ban-card .lb{font-weight:700;margin:0 0 6px}' +
    '.ban-cnt{text-align:end;font-size:12px;color:var(--mute);margin-top:2px}.ban-card .chk{align-items:flex-start;font-size:13.5px;line-height:1.5}.ban-btns{display:flex;gap:10px;align-items:center;margin-top:8px}.ban-btns .btn{flex:1}.ban-btns .btn-t{padding:0 12px}' +
    '.wl{position:fixed;inset:0;z-index:90;background:linear-gradient(180deg,#0F3A68,#1F6FD0,#2B8CF0);color:#fff;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}' +
    '.wl-top{display:flex;justify-content:flex-start}.wl-top button{background:none;border:0;color:rgba(255,255,255,.7);font-size:15px;padding:12px 16px;cursor:pointer}' +
    '.wl-pg{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 28px;max-width:520px;width:100%;margin:0 auto;overflow:auto;touch-action:pan-y}' +
    '.wl-ic{width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.16);display:grid;place-items:center;margin-bottom:26px;flex:none}' +
    '.wl-pg h2{font-size:25px;font-weight:800;margin-bottom:12px}.wl-pg p{margin:0;font-size:16px;line-height:1.8;color:rgba(255,255,255,.92)}' +
    '.wl-dots{display:flex;justify-content:center}.wl-dots i{height:8px;width:8px;border-radius:8px;background:rgba(255,255,255,.38);margin:0 4px;transition:width .25s,background .25s}.wl-dots i.on{width:24px;background:#fff}' +
    '.wl-bt{padding:20px 24px 22px;max-width:520px;width:100%;margin:0 auto}.wl-bt .btn{background:#fff;color:var(--blue);border-color:#fff;font-size:16px;font-weight:800;min-height:50px}.wl-bt .btn-t{color:#fff;font-size:15px;font-weight:600;display:block;width:100%;margin-top:8px}' +
    '.wl-h{margin-top:22px;padding:14px;background:#fff;border-radius:18px;color:var(--ink);text-align:start;width:100%}.wl-h .r{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:700}.wl-h hr{border:0;border-top:1px solid var(--hair);margin:11px 0}' +
    '.wl-mb{padding:8px;background:rgba(43,140,240,.12);border:1.6px solid var(--blue);border-radius:10px;display:grid;flex:none}.wl-rb{padding:8px 10px;background:var(--blue);border-radius:10px;display:flex;align-items:center;gap:4px;color:#fff;font-size:12px;font-weight:700;flex:none}');

  function eye(show) { return U.icon(show ? 'eyeOff' : 'eye', 22); }
  function pwField(id, label, o) {
    o = o || {};
    return '<label class="fld"><span class="fld-l">' + esc(label) + '</span><span class="pw-w"><input id="' + id + '" type="password" autocomplete="' + (o.ac || 'current-password') + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + (o.noEye ? '' : '<button type="button" class="pw-t" data-eye aria-label="إظهار كلمة السر">' + eye(false) + '</button>') + '</span></label>';
  }
  /* يبدّل إظهار حقول كلمة السر داخل root */
  function bindEye(root) {
    var show = false;
    U.on(root, 'click', '[data-eye]', function () {
      show = !show;
      U.$$('.pw-w input', root).forEach(function (i) { i.type = show ? 'text' : 'password'; });
      U.$$('[data-eye]', root).forEach(function (b) { b.innerHTML = eye(show); });
    });
  }
  function live(el) { return el.isConnected; }

  /* ================= تسجيل الدخول ================= */
  SQ.screens.login = function (el, params, ctx) {
    ctx.bar({ title: 'تسجيل الدخول' });
    var byPhone = true, busy = false, phv = S.lastPhone ? SQ.phoneBody(S.lastPhone) : '', idv = '';
    el.innerHTML = '<form class="au" id="lgF" novalidate><div id="lgFld"></div><div><button type="button" class="btn-t lgsw" id="lgSw"></button></div><div style="height:4px"></div>' +
      pwField('lgPw', 'كلمة السر') + '<div style="height:6px"></div><button type="submit" class="btn" id="lgGo">دخول</button>' +
      '<button type="button" class="btn btn-o" id="lgReg">ما عندي حساب؟ إنشاء حساب جديد</button><button type="button" class="btn-t" id="lgForgot">نسيت كلمة السر؟</button></form>';
    function field() {
      $('#lgFld', el).innerHTML = byPhone ? U.phoneField({ label: 'رقم الهاتف', id: 'lgPh', autocomplete: 'username', value: phv })
        : '<label class="fld"><span class="fld-l">اسم المستخدم أو البريد الإلكتروني</span><input id="lgId" type="text" dir="ltr" inputmode="email" autocomplete="username" autocapitalize="none" placeholder="username أو name@mail.com" value="' + esc(idv) + '"></label>';
      $('#lgSw', el).textContent = byPhone ? 'الدخول باسم المستخدم أو البريد الإلكتروني' : 'الدخول برقم الهاتف';
    }
    function cur() { var a = $('#lgPh', el), b = $('#lgId', el); if (a) phv = a.value; if (b) idv = b.value; }
    field(); bindEye(el);
    var mas = null; SQ.loadScript('mascot').then(function () { if (live(el) && SQ.mascot) mas = SQ.mascot($('#lgF', el), { tips: ['اكتب رقم هاتفك أو اسم المستخدم 📱', 'اضغط العين لتتأكد من كلمة السر 👁️', 'ما تشارك كلمة السر مع أحد، حتى معي 🙈', 'نسيتها؟ اضغط «نسيت كلمة السر» وأنا معاك', 'ما عندك حساب؟ اضغط «إنشاء حساب جديد» 💪'] }); }).catch(function () { /* الشخصية زخرفة فقط */ });
    $('#lgSw', el).addEventListener('click', function () { cur(); byPhone = !byPhone; field(); });
    $('#lgReg', el).addEventListener('click', function () { SQ.replace('/register'); });
    $('#lgForgot', el).addEventListener('click', function () { cur(); var v = byPhone ? (phv.trim() ? '0' + phv.trim() : '') : idv.trim(); SQ.go('/forgot' + (v ? '?i=' + encodeURIComponent(v) : '')); });
    function setBusy(b) { busy = b; var g = $('#lgGo', el); g.disabled = b; g.textContent = b ? 'جارٍ الدخول…' : 'دخول'; }
    function go() {
      if (busy) return;
      cur(); var ph;
      if (byPhone) { ph = SQ.normalizePhone('0' + phv); if (!ph) return U.toast('اكتب رقم هاتفك: 9 أرقام تبدأ بـ 9 أو 1 (بدون صفر)'); }
      else { ph = idv.trim(); if (ph.length < 3) return U.toast('اكتب اسم المستخدم أو البريد الإلكتروني'); }
      var pw = $('#lgPw', el).value;
      if (!pw) return U.toast('اكتب كلمة السر');
      setBusy(true);
      SQ.rpc('account_login', { p_login: ph, p_password: pw, p_anon: S.anon }).then(function (r) {
        if (r && r.ok === true) {
          if (byPhone) S.setLastPhone(SQ.localPhone(ph));
          if (mas) mas.happy();
          S.signInAccount(r); S.refreshMe();
          return new Promise(function (ok) { setTimeout(ok, mas ? 650 : 0); }).then(function () {
          if (!live(el)) return;
          if (!S.loggedIn) { U.authFx(true, S.meName); SQ.replace(S.takeAfter() || '/'); return; }
          return SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (me) { return !!(me && me.status === 'banned'); }, function () { return false; }).then(function (banned) {
            if (banned) SQ.replace('/dash'); else { U.authFx(true, S.meName); SQ.replace(S.takeAfter() || '/'); }
          });
          });
        }
        var e = String((r && r.error) || 'invalid');
        var em = e === 'invalid' ? (byPhone ? 'الرقم أو كلمة السر غير صحيحة' : 'البيانات أو كلمة السر غير صحيحة') : SQ.errMsg(e);
        if (mas) mas.oops(em + ' 🤔'); U.toast(em);
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { if (live(el)) setBusy(false); });
    }
    $('#lgF', el).addEventListener('submit', function (e) { e.preventDefault(); go(); });
  };

  /* ================= إنشاء حساب / التسجيل كمقدم خدمة (يحتضن نموذج الملف profile_form.js) ================= */
  SQ.screens.register = function (el, params, ctx) {
    var fromAcc = !!(S.aid && S.atoken);
    ctx.bar({ title: fromAcc ? 'التسجيل كمقدم خدمة' : 'إنشاء حساب' });
    el.innerHTML = U.spinner();
    var header = fromAcc ? '<div class="note" style="margin-bottom:14px;padding:12px;border-radius:12px;line-height:1.5;font-weight:600">حسابك موجود. أكمل بيانات عملك وسيصير حسابك حساب مقدم خدمة بنفس الدخول.</div>' : U.registrationNote();
    function onSubmit(body) {
      var p;
      if (fromAcc) {
        p = SQ.rpc('account_become_provider', { p_id: S.aid, p_token: S.atoken, p: body }).then(function (r) { S.signIn(String(r.id), String(r.token)); });
      } else {
        p = SQ.rpc('register_provider', { p: body }).then(function (r) {
          // نربطه بالحساب الموحّد ليكون عنده دخول واحد
          return SQ.rpc('account_login', { p_login: body.phone, p_password: body.password, p_anon: S.anon }).then(function (a) { if (a && a.ok === true) S.signInAccount(a); }, function () { }).then(function () { if (!S.loggedIn) S.signIn(String(r.id), String(r.token)); });
        });
      }
      return p.then(function () {
        S.refreshMe(); SQ.replace('/');
        U.toast('تم إنشاء ملفك وهو قيد المراجعة. تابع حالته من «ملفي» في القائمة');
      });
    }
    return mountProfileForm(el, { isRegister: true, fromAccount: fromAcc, header: header, onSubmit: onSubmit });
  };
  /* العقد مع profile_form.js: SQ.ui.profileForm(el, {isRegister, fromAccount, initial, header(html), footer(html), onSubmit(body)->Promise}) */
  function mountProfileForm(el, o) {
    var dead = false, cl;
    function mount() { if (!dead && live(el) && U.profileForm) { el.innerHTML = ''; cl = U.profileForm(el, o); } }
    if (U.profileForm) mount();
    else SQ.loadScript('register_form').then(function () { if (U.profileForm) mount(); else throw new Error('profileForm'); }).catch(function (e) { if (!dead && live(el)) el.innerHTML = U.errorRetry(e); });
    return function () { dead = true; if (typeof cl === 'function') cl(); };
  }

  /* ================= استعادة كلمة السر ================= */
  SQ.screens.forgot = function (el, params, ctx) {
    ctx.bar({ title: 'استعادة كلمة السر', menu: false, bell: false });
    var busy = false, sent = false, noEmail = false, masked = '', cool = 0, timer = null;
    el.innerHTML = '<div class="au"><p class="au-lead">اكتب رقم هاتفك أو اسم المستخدم أو بريدك، وسنرسل رمزًا من 6 أرقام إلى بريدك الموثّق.</p>' +
      '<label class="fld"><span class="fld-l">رقم الهاتف أو اسم المستخدم أو البريد</span><input id="fgId" type="text" dir="ltr" inputmode="email" autocapitalize="none" autocomplete="username" placeholder="9XXXXXXXX أو username" value="' + esc(params.i || '') + '"></label>' +
      '<div id="fgA"><button type="button" class="btn" id="fgSend">أرسل الرمز</button>' + U.spamTip() + '<div id="fgSup"></div></div>' +
      '<div id="fgB" style="display:none"><div id="fgM"></div>' +
      '<label class="fld"><span class="fld-l">الرمز (6 أرقام)</span><input id="fgCode" class="codein" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>' +
      pwField('fgPw', 'كلمة السر الجديدة', { ac: 'new-password' }) + pwField('fgPw2', 'أعد كتابة كلمة السر', { ac: 'new-password', noEye: true }) +
      '<div style="height:4px"></div><button type="button" class="btn" id="fgReset">تغيير كلمة السر ودخول</button><button type="button" class="btn-t" id="fgRe"></button>' + U.spamTip() + '</div></div>';
    bindEye(el);
    SQ.loadScript('mascot').then(function () { var f = el.querySelector('.au'); if (live(el) && f && SQ.mascot) SQ.mascot(f, { tips: ['اكتب رقم هاتفك أو اسم المستخدم أو بريدك ثم «أرسل الرمز» 📩', 'الرمز من 6 أرقام يصلك على بريدك الموثّق', 'ما وصلك؟ شوف مجلد الرسائل غير المرغوبة (Spam)', 'اختر كلمة سر جديدة 6 أحرف على الأقل 🔐'] }); }).catch(function () { /* زخرفة فقط */ });
    function login() {
      var t = $('#fgId', el).value.trim(), d = t.replace(/[\s\-]/g, '');
      if (/^[+٠-٩0-9]+$/.test(d)) { var n = SQ.normalizePhone(/^[0+٠]/.test(d) ? d : '0' + d); if (n) return n; }
      return t;
    }
    function sync() {
      $('#fgId', el).disabled = sent;
      $('#fgA', el).style.display = sent ? 'none' : ''; $('#fgB', el).style.display = sent ? '' : 'none';
      var s = $('#fgSend', el); s.disabled = busy; s.textContent = busy ? 'جارٍ الإرسال…' : 'أرسل الرمز';
      var rs = $('#fgReset', el); rs.disabled = busy; rs.textContent = busy ? 'جارٍ الحفظ…' : 'تغيير كلمة السر ودخول';
      var re = $('#fgRe', el); re.disabled = cool > 0 || busy; re.textContent = cool > 0 ? 'إعادة الإرسال بعد ' + cool + ' ث' : 'لم يصلك الرمز؟ أعد الإرسال';
      $('#fgM', el).innerHTML = masked ? '<div class="au-g">أرسلنا الرمز إلى ' + esc(masked) + '</div>' : '';
      var wa = String(SQ.meta.cfg.support_whatsapp || '').replace(/\D/g, '');
      $('#fgSup', el).innerHTML = noEmail ? '<div class="sup"><b>حسابك لا يملك بريدًا موثّقًا، لذلك لا نستطيع إرسال رمز إليه.</b><p>تواصل مع الدعم ليعيدوا لك كلمة السر بعد التحقق من هويتك. وبعد دخولك وثّق بريدك من تعديل الملف حتى تستعيد حسابك بنفسك مستقبلًا.</p>' +
        (wa ? '<button type="button" class="btn" data-wa="' + esc(wa) + '">' + U.icon('chat', 20, '#1FA463') + 'تواصل مع الدعم</button>' : '') + '</div>' : '';
    }
    U.on(el, 'click', '[data-wa]', function (e, b) { SQ.openUrl('https://wa.me/' + b.getAttribute('data-wa')); });
    function startCool() {
      clearInterval(timer); cool = 60;
      timer = setInterval(function () { if (!live(el)) { clearInterval(timer); return; } cool--; if (cool <= 0) clearInterval(timer); sync(); }, 1000);
    }
    function send() {
      var l = login();
      if (l.length < 3) return U.toast('اكتب رقم هاتفك أو اسم المستخدم أو بريدك');
      busy = true; noEmail = false; sync();
      SQ.callFn('send-reset-code', { login: l }).then(function (r) {
        if (!live(el)) return;
        if (r && r.hint === 'no_email') noEmail = true;
        else { sent = true; masked = String((r && r.masked) || ''); startCool(); U.toast('إن كان الحساب موجودًا وبريده موثّقًا فقد أرسلنا الرمز (تفقد الرسائل غير المرغوبة)'); }
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el)) sync(); });
    }
    function reset() {
      var code = $('#fgCode', el).value.trim(), pw = $('#fgPw', el).value, pw2 = $('#fgPw2', el).value;
      if (code.length !== 6) return U.toast('اكتب الرمز المكوّن من 6 أرقام');
      if (pw.length < 6) return U.toast('كلمة السر الجديدة 6 أحرف على الأقل');
      if (pw !== pw2) return U.toast('كلمتا السر غير متطابقتين');
      busy = true; sync();
      SQ.rpc('reset_password_with_code', { p_login: login(), p_code: code, p_new: pw }).then(function (r) {
        if (!live(el)) return;
        if (r && r.ok === true) { S.signIn(String(r.id), String(r.token)); S.refreshMe(); SQ.replace('/'); U.toast('تم تغيير كلمة السر وتسجيل دخولك'); return; }
        var e = String((r && r.error) || '');
        U.toast(e === 'wrong' ? 'الرمز غير صحيح (متبقي ' + r.left + ' محاولات)' : e === 'expired' ? 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا' : e === 'too_many' ? 'محاولات كثيرة، اطلب رمزًا جديدًا' : e === 'weak' ? 'كلمة السر قصيرة (6 أحرف على الأقل)' : 'اطلب رمزًا جديدًا');
        if (e === 'expired' || e === 'too_many' || e === 'no_code') $('#fgCode', el).value = '';
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el)) sync(); });
    }
    $('#fgSend', el).addEventListener('click', send); $('#fgRe', el).addEventListener('click', send); $('#fgReset', el).addEventListener('click', reset);
    $('#fgId', el).addEventListener('keydown', function (e) { if (e.key === 'Enter' && !busy && !sent) { e.preventDefault(); send(); } });
    sync();
    return function () { clearInterval(timer); };
  };

  /* ================= حذف الحساب ================= */
  SQ.screens.deleteAccount = function (el, params, ctx) {
    ctx.bar({ title: 'حذف الحساب', menu: false });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    var timer = null;
    function load() {
      el.innerHTML = U.spinner();
      SQ.rpc('provider_self', { p_id: S.pid, p_token: S.token }).then(function (me) {
        if (!live(el)) return;
        var email = String((me && me.email) || ''); draw(!!(me && me.email_verified === true && email), email);
      }).catch(function (e) { if (live(el)) el.innerHTML = U.errorRetry(e); });
    }
    function draw(verified, email) {
      var sent = false, sending = false, busy = false, cool = 0;
      el.innerHTML = '<div class="dwarn">تنبيه: حذف الحساب نهائي. سيختفي ملفك من البحث وتُحذف تقييماتك وطلباتك ولا يمكن استرجاعها.</div>' +
        '<div style="height:16px"></div><div class="b">الخطوة 1: كلمة السر</div><div style="height:6px"></div><input id="dwPw" type="password" autocomplete="current-password" placeholder="كلمة سر حسابك"><div style="height:18px"></div>' +
        (verified ? '<div class="b">الخطوة 2: رمز يصل إلى بريدك (<span dir="ltr">' + esc(email) + '</span>)</div><div style="height:6px"></div><button type="button" class="btn btn-o" id="dwSend"></button>' + U.spamTip() +
          '<div id="dwCodeW" style="display:none;margin-top:8px"><input id="dwCode" class="codein4" type="text" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="one-time-code"></div><div style="height:10px"></div>'
          : '<div class="dnote">لم توثّق بريدًا إلكترونيًا، لذلك الحذف يتطلب كلمة السر فقط. لحماية أقوى وثّق بريدك من «تعديل الملف» فيُطلب رمز إضافي عند الحذف.</div>') +
        '<label class="chk"><input type="checkbox" id="dwAgree"><span>أفهم أن الحذف نهائي ولا رجعة فيه</span></label><div style="height:8px"></div><button type="button" class="btn red" id="dwDel"></button>';
      function sync() {
        var d = $('#dwDel', el); d.disabled = busy || !$('#dwAgree', el).checked; d.textContent = busy ? 'جارٍ الحذف…' : 'حذف حسابي نهائيًا';
        if (verified) {
          var s = $('#dwSend', el); s.disabled = sending || cool > 0;
          s.innerHTML = U.icon('mailCheck', 18) + (sending ? 'جارٍ الإرسال…' : cool > 0 ? 'إعادة الإرسال (' + cool + ')' : (sent ? 'إرسال رمز جديد' : 'أرسل رمز الحذف'));
          $('#dwCodeW', el).style.display = sent ? '' : 'none';
        }
      }
      function startCool() {
        clearInterval(timer); cool = 60;
        timer = setInterval(function () { if (!live(el)) { clearInterval(timer); return; } cool--; if (cool <= 0) clearInterval(timer); sync(); }, 1000);
      }
      function sendCode() {
        sending = true; sync();
        SQ.callFn('send-email-code', { id: S.pid, token: S.token, purpose: 'delete' }).then(function () {
          if (!live(el)) return; sent = true; startCool(); U.toast('أرسلنا رمز الحذف إلى بريدك');
        }).catch(function (e) { if (!live(el)) return; if (e && e.code === 'wait') sent = true; U.toast(SQ.errMsg(e)); }).then(function () { sending = false; if (live(el)) sync(); });
      }
      function del() {
        var pw = $('#dwPw', el).value; if (!pw) return U.toast('اكتب كلمة السر');
        var code = verified ? $('#dwCode', el).value.trim() : '';
        if (verified && code.length !== 4) return U.toast('اكتب رمز الحذف الذي وصل لبريدك');
        U.confirm('سيُحذف حسابك وكل بياناتك نهائيًا ولا يمكن استرجاعه.', { title: 'تأكيد أخير', cancel: 'تراجع', ok: 'احذف نهائيًا', danger: true }).then(function (ok) {
          if (!ok || !live(el)) return;
          busy = true; sync();
          SQ.rpc('delete_account', { p_id: S.pid, p_token: S.token, p_password: pw, p_code: verified ? code : null }).then(function (r) {
            if (r && r.ok === true) { S.signOut(); U.toast('تم حذف حسابك'); SQ.replace('/'); return; }
            if (!live(el)) return;
            var e = r && r.error;
            U.toast(e === 'wrong_password' ? 'كلمة السر غير صحيحة' : e === 'wrong_code' ? 'الرمز غير صحيح (متبقي ' + r.left + ' محاولات)' : e === 'expired' ? 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا' : e === 'too_many' ? 'محاولات كثيرة، اطلب رمزًا جديدًا' : e === 'locked' ? 'محاولات كثيرة، حاول بعد 15 دقيقة' : 'اطلب رمز حذف جديدًا');
            if ((e === 'wrong_code' || e === 'expired' || e === 'too_many') && verified) $('#dwCode', el).value = '';
          }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el)) sync(); });
        });
      }
      $('#dwAgree', el).addEventListener('change', sync); $('#dwDel', el).addEventListener('click', del);
      if (verified) $('#dwSend', el).addEventListener('click', sendCode);
      sync();
    }
    load();
    return function () { clearInterval(timer); };
  };

  /* ================= الحساب المحظور (شاشة، ومكوّن للتضمين: U.bannedView(el)) ================= */
  var KINDS = [['mistake', 'أرى أن الحظر تم عن طريق الخطأ'], ['regret', 'أقرّ بالمخالفة وألتزم بعدم تكرارها'], ['pay', 'سأسدّد العمولة المستحقة'], ['other', 'سبب آخر']];
  U.bannedView = function (el) {
    var d = null, err = null, form = false, busy = false, pledge = false, kind = 'mistake', body = '';
    function load() {
      return SQ.rpc('provider_ban_info', { p_id: S.pid, p_token: S.token }).then(function (r) { if (!live(el)) return; d = r || {}; err = null; draw(); }).catch(function (e) { if (!live(el)) return; err = e; draw(); });
    }
    function note(ic, c, t, b, q) {
      return '<div class="ban-n" style="background:' + c + '14;border-color:' + c + '4D"><div class="t" style="color:' + c + '">' + U.icon(ic, 24, c) + esc(t) + '</div><p>' + esc(b) + '</p>' + (q ? '<hr><div class="q">طعنك: ' + esc(q) + '</div>' : '') + '</div>';
    }
    function draw() {
      if (err) { el.innerHTML = U.errorRetry(err); return; }
      if (!d) { el.innerHTML = U.spinner(); return; }
      var ap = d.appeal && typeof d.appeal === 'object' ? d.appeal : null, reason = String(d.reason == null ? '' : d.reason), due = +d.due || 0;
      var wa = String(SQ.meta.cfg.support_whatsapp || '').replace(/\D/g, '');
      var h = '<div class="ban"><div class="ban-h">' + U.icon('shieldX', 56, '#D64545') + '<h2>حسابك محظور</h2><p>تم حظر حسابك لمخالفة قوانين التطبيق. لن يظهر ملفك للزبائن ولن تصلك طلبات.</p>' +
        (reason ? '<p style="font-weight:700;line-height:1.6">السبب: ' + esc(reason) + '</p>' : '') + (due > 0 ? '<p style="color:#7A4300;font-weight:700;margin-top:6px">عمولة غير مسدّدة: ' + Math.round(due) + ' جنيه</p>' : '') + '</div><div style="height:16px"></div>';
      if (ap && ap.status === 'pending') h += note('hourglass', '#2B8CF0', 'طعنك قيد المراجعة', 'سنراجع طلبك ونبلغك بالنتيجة هنا. لا حاجة لإرسال طعن آخر.', String(ap.body || ''));
      else {
        if (ap && ap.status === 'rejected') h += note('info', '#B45309', 'لم يُقبل طعنك السابق', String(ap.note || '') === '' ? 'راجعنا طلبك ولم نجد ما يستدعي استعادة الحساب حاليًا.' : 'ملاحظة الإدارة: ' + ap.note);
        if (d.can_appeal === true && !form) h += '<button type="button" class="btn" id="bnOpen" style="min-height:52px">' + U.icon('gavel', 22, '#fff') + 'تقديم طعن</button>';
        if (ap && ap.status === 'rejected' && d.can_appeal !== true) h += '<div class="mute sm" style="text-align:center;font-size:13px">يمكنك تقديم طعن جديد بعد 3 أيام من الرد على طعنك السابق.</div>';
      }
      if (form) {
        h += '<div class="ban-card"><h3>فرصة لمراجعة حسابك</h3><p class="lead">قد تُستعاد حسابك إذا التزمت بقواعد التطبيق: إكمال الخدمة وتأكيدها من داخل التطبيق، وعدم إنهاء أي خدمة خارجه دون إعلامنا، وسداد أي عمولة مستحقة.</p><div class="lb">سبب الطعن</div><div class="chips">' +
          KINDS.map(function (k) { return '<button type="button" class="chip' + (kind === k[0] ? ' on' : '') + '" data-k="' + k[0] + '">' + esc(k[1]) + '</button>'; }).join('') + '</div><div style="height:14px"></div>' +
          '<label class="fld" style="margin:0"><span class="fld-l">اكتب توضيحك</span><textarea id="bnBody" rows="5" maxlength="800" placeholder="اشرح ما حدث ولماذا ترى أنه يجب استعادة حسابك">' + esc(body) + '</textarea></label><div class="ban-cnt" id="bnCnt">' + body.length + '/800</div>' +
          '<label class="chk"><input type="checkbox" id="bnPl"' + (pledge ? ' checked' : '') + '><span>أتعهد بإكمال الخدمات من داخل التطبيق وسداد العمولة المستحقة</span></label><div style="height:8px"></div>' +
          '<div class="ban-btns"><button type="button" class="btn" id="bnSend"' + (busy ? ' disabled' : '') + '>' + (busy ? 'جارٍ الإرسال…' : 'إرسال الطعن') + '</button><button type="button" class="btn-t" id="bnCancel">إلغاء</button></div></div>';
      }
      h += '<div style="height:14px"></div>' + (wa ? '<button type="button" class="btn btn-o" data-wa="' + esc(wa) + '">' + U.icon('headset', 20) + 'تواصل مع الدعم</button>' : '') + '</div>';
      el.innerHTML = h;
    }
    function send() {
      if (body.trim().length < 15) return U.toast('اكتب توضيحًا لا يقل عن 15 حرفًا');
      if (!pledge) return U.toast('أكّد التعهد أولًا');
      busy = true; draw();
      SQ.rpc('submit_appeal', { p_id: S.pid, p_token: S.token, p_kind: kind, p_body: body.trim() }).then(function () {
        if (live(el)) { U.toast('وصلنا طعنك وسنراجعه قريبًا'); form = false; body = ''; }
        return load();
      }).catch(function (e) { if (live(el)) U.toast(SQ.errMsg(e)); }).then(function () { busy = false; if (live(el)) draw(); });
    }
    U.on(el, 'click', '#bnOpen', function () { form = true; draw(); });
    U.on(el, 'click', '#bnCancel', function () { form = false; draw(); });
    U.on(el, 'click', '[data-k]', function (e, b) { kind = b.getAttribute('data-k'); U.$$('[data-k]', el).forEach(function (x) { x.classList.toggle('on', x === b); }); });
    U.on(el, 'click', '#bnSend', send);
    U.on(el, 'click', '[data-wa]', function (e, b) { SQ.openUrl('https://wa.me/' + b.getAttribute('data-wa')); });
    el.addEventListener('input', function (e) { if (e.target.id === 'bnBody') { body = e.target.value; var c = $('#bnCnt', el); if (c) c.textContent = body.length + '/800'; } });
    el.addEventListener('change', function (e) { if (e.target.id === 'bnPl') pledge = e.target.checked; });
    draw(); load();
  };
  SQ.screens.banned = function (el, params, ctx) {
    ctx.bar({ title: 'لوحة الخدمات' });
    if (!S.loggedIn) { SQ.replace('/login'); return; }
    U.bannedView(el);
  };

  /* ================= شاشة الترحيب (للتطبيق فقط في Dart؛ على الويب تظهر عند طلبها صراحةً عبر #/welcome) ================= */
  SQ.screens.welcome = function (el, params, ctx) {
    ctx.bar({ hide: true });
    var i = 0, ov = document.createElement('div'); ov.className = 'wl'; document.body.appendChild(ov);
    function done() { S.set('onb_done', '1'); S.set('onboarded_v1', 'true'); }
    function finish(reg) { done(); ov.remove(); SQ.replace('/'); if (reg) SQ.go('/register'); }
    var hint = '<div class="wl-h"><div class="r"><span class="wl-mb">' + U.icon('menu', 24, '#2B8CF0') + '</span><span class="grow">1. اضغط على زر القائمة في أعلى الصفحة الرئيسية</span></div><hr>' +
      '<div class="r"><span class="wl-rb">' + U.icon('userPlus', 18, '#fff') + 'إنشاء حساب</span><span class="grow">2. اختر «إنشاء حساب» ثم أكمل بياناتك</span></div></div>';
    var PG = [['search', 'ابحث عن مقدم خدمة قريب', 'اختر الخدمة التي تحتاجها وسنعرض لك أقرب مقدمي الخدمة إليك، وتتواصل معهم مباشرة بالاتصال أو الواتساب، بدون تسجيل ومجانًا.', ''],
      ['handshake', 'اطلب الخدمة بسهولة', 'اضغط «طلب الخدمة» ليصل طلبك لمقدم الخدمة، وعندما يقبله يظهر لك رقمه فورًا مع إشعار على هاتفك.', ''],
      ['helmet', 'هل أنت مقدم خدمة؟', 'اعرض خدمتك لآلاف الباحثين عنها في منطقتك. أنشئ حسابك من القائمة الجانبية:', hint]];
    function draw() {
      var p = PG[i], last = i === 2;
      ov.innerHTML = '<div class="wl-top"><button type="button" data-w="skip">تخطي</button></div><div class="wl-pg"><div class="wl-ic">' + U.icon(p[0], 50, '#fff') + '</div><h2>' + esc(p[1]) + '</h2><p>' + esc(p[2]) + '</p>' + p[3] + '</div>' +
        '<div class="wl-dots">' + [0, 1, 2].map(function (k) { return '<i' + (k === i ? ' class="on"' : '') + '></i>'; }).join('') + '</div><div class="wl-bt">' +
        (last ? '<button type="button" class="btn" data-w="reg">إنشاء حساب مقدم خدمة الآن</button><button type="button" class="btn-t" data-w="skip">أنا زبون، ابدأ التصفح</button>' : '<button type="button" class="btn" data-w="next">التالي</button>') + '</div>';
    }
    U.on(ov, 'click', '[data-w]', function (e, b) { var k = b.getAttribute('data-w'); if (k === 'next') { i = Math.min(2, i + 1); draw(); } else finish(k === 'reg'); });
    var x0 = null;
    ov.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) < 60) return; var n = Math.max(0, Math.min(2, i + (dx > 0 ? 1 : -1))); if (n !== i) { i = n; draw(); } }, { passive: true });
    draw();
    return function () { if (ov.parentNode) ov.remove(); };
  };
})();
