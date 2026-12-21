/* قريب (الويب الخفيف): شاشات متفرقة — about, legal, report, location + hooks.start (نافذة الإشعار الترويجي) + hooks.storeDialog (نافذة تنزيل التطبيق).
   منقولة من about.dart / legal.dart / report_issue.dart / location.dart / promo_cards.dart (Promo) / store_dialog.dart.
   يصدّر: SQ.ui.legalSheet(initial) = LegalScreen.showSheet (الشروط والأحكام في ورقة فوق الصفحة الحالية). */
(function () {
  'use strict';
  var SQ = window.SQ, U = SQ.ui, S = SQ.store, esc = SQ.esc, $ = U.$, M = SQ.meta;
  var IC = U.icons;
  IC.gavel = IC.gavel || '<path d="M14 13l-8.5 8.5a2.1 2.1 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>';
  IC.target = '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>';
  IC.store = '<path d="M3 3l17 9-17 9V3z"/><path d="M3 3l11 9M3 21l11-9"/>';

  U.css('misc',
    '.lt2{display:flex;align-items:center;gap:16px;width:100%;min-height:56px;padding:0 16px;border:0;background:none;text-align:start;font-size:16px;color:var(--ink);cursor:pointer;text-decoration:none}.lt2:active{background:var(--soft)}.lt2 .grow{min-width:0}' +
    '.card.nop{padding:0;overflow:hidden}.card.nop+.card.nop{margin-top:10px}.card.dis{background:#F1F3F6}.lt2[disabled]{cursor:default}.lt2[disabled]:active{background:none}.lt2 small{display:block;color:var(--red);font-size:12.5px}' +
    '.lg-tabs{display:flex;background:#fff;border-bottom:1px solid var(--hair)}.lg-tabs button{flex:1;height:48px;border:0;border-bottom:2px solid transparent;background:none;font-size:14px;font-weight:600;color:var(--mute);cursor:pointer}.lg-tabs button.on{color:var(--blue);border-bottom-color:var(--blue)}' +
    '.lg-b{padding:14px 16px 30px}.lg-c{margin-bottom:12px;padding:14px}.lg-c h3{font-size:15.5px;font-weight:800;color:var(--blue);margin:0 0 8px}.lg-c .li{display:flex;align-items:flex-start;margin-bottom:6px;line-height:1.7}.lg-c .li i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--mute);margin:12px 0 0 8px}.lg-c .li span{flex:1;white-space:pre-wrap}' +
    '.btn-o.gr{color:var(--ink)}.lg-sh{display:flex;flex-direction:column;height:calc(92vh - 40px)}.lg-sh .hd{display:flex;align-items:center;padding:6px 0 0}.lg-sh .hd b{flex:1;font-size:18px;font-weight:800;padding-inline-start:8px}.lg-sh .hd button{border:0;background:none;width:40px;height:40px;display:grid;place-items:center;cursor:pointer}.lg-sh .lg-sc{flex:1;overflow:auto;margin:0 -20px}.lg-sh .lg-b{padding:14px 16px 10px}.lg-sh .lg-tabs{margin:0 -20px}' +
    '.rp-n{display:flex;flex-direction:column;align-items:center;text-align:center;padding:28px 12px}.rp-ic{display:grid;place-items:center;border-radius:50%}.rp-n h2{font-size:20px;font-weight:800;margin:16px 0 8px}.rp-n p{margin:0 0 20px;color:var(--mute);line-height:1.6}.rp-n .btn{min-height:50px}' +
    '.rp-ok h2{font-size:22px;margin:22px 0 8px}.rp-ok p{font-size:15px;margin:0}.rp-ok .spamtip{text-align:start}' +
    '.rp-f .fld{margin-bottom:14px}.rp-f .e{display:none;color:var(--red);font-size:12px;margin-top:4px}.rp-f .bad .e{display:block}.rp-f .bad input,.rp-f .bad select,.rp-f .bad textarea{border-color:var(--red)}.rp-f .h{display:block;color:var(--mute);font-size:12px;margin-top:4px;line-height:1.4}.rp-f .cnt{text-align:end;font-size:12px;color:var(--mute);margin-top:2px}' +
    '.rp-f .chips{gap:6px;margin:-6px 0 14px}.rp-f .chip{padding:5px 12px;font-size:12px}.rp-f .btn{min-height:52px;margin-top:4px}.rp-f select{appearance:auto}' +
    '.dlg.pp{padding:0;overflow:hidden;max-width:420px;border-radius:22px;box-shadow:0 12px 30px rgba(0,0,0,.25);display:flex;flex-direction:column}' +
    '.pp-h{display:flex;align-items:center;gap:12px;padding:18px 18px 16px;background:linear-gradient(to bottom left,var(--blue),var(--navy));color:#fff}.pp-h .ic0{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.2);display:grid;place-items:center;flex:none}.pp-h b{flex:1;font-size:17px;font-weight:800;line-height:1.4}.pp-h button{border:0;background:none;padding:4px;cursor:pointer;display:grid}' +
    '.up{display:grid;gap:12px;padding:6px 0}.up-h{text-align:center;display:grid;justify-items:center;gap:6px;padding:10px 6px}.up-ic{width:68px;height:68px;border-radius:20px;background:linear-gradient(135deg,#2E92F5,#0A3B94);display:grid;place-items:center;box-shadow:0 8px 20px rgba(10,59,148,.25)}.up-h h2{margin:6px 0 0;font-size:21px}.up-h p{margin:0;color:var(--mute);line-height:1.7;font-size:14px}' +
    '.up-b{display:flex;align-items:center;gap:12px;padding:16px;border-radius:18px;color:#fff;text-decoration:none;box-shadow:0 6px 16px rgba(0,0,0,.14)}.up-b b{display:block;font-size:16px;line-height:1.5}.up-b small{opacity:.85;font-size:12.5px}.up-b.play{background:linear-gradient(225deg,#00C26E,#0A7AFF)}.up-b.apk{background:linear-gradient(225deg,#FF9F1C,#E4572E)}.up-b.ios{background:linear-gradient(225deg,#4A5568,#111827)}.up-b.off{background:#E6ECF4;color:#7A8AA3;box-shadow:none}.up-i{width:46px;height:46px;border-radius:14px;background:rgba(255,255,255,.2);display:grid;place-items:center;flex:none}.up-b.off .up-i{background:#D5DEEA}.up-or{display:flex;align-items:center;gap:10px;color:var(--mute);font-size:13px}.up-or:before,.up-or:after{content:"";flex:1;height:1px;background:var(--hair)}.up-n{margin:0;color:var(--mute);font-size:12.5px;line-height:1.7;text-align:center}' +
    '.pp-b{padding:18px;overflow:auto;font-size:15px;line-height:1.9}.pp-b .tx{white-space:pre-wrap}.pp-b .tx+.pcards-t{margin-top:18px}' +
    '.dlg.sd{max-width:460px;border-radius:22px}.sd-h{display:flex;align-items:center;gap:8px}.sd-h b{flex:1;font-size:18px;font-weight:800}.sd-h button{border:0;background:none;padding:4px;cursor:pointer;display:grid}.sd-p{margin:6px 0 18px;color:var(--mute);line-height:1.6;font-size:13.5px}' +
    '.sd-r{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center}.sd-bt{flex:1 1 230px;display:flex;align-items:center;gap:12px;height:62px;padding:0 16px;background:#111;border:1.2px solid #A6A6A6;border-radius:14px;color:#fff;text-decoration:none}.sd-bt small{display:block;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.85);line-height:1.4}.sd-bt b{display:block;font-size:21px;font-weight:800;line-height:1.1;direction:ltr;text-align:start}' +
    '.sd-q{display:flex;flex-direction:column;align-items:center;flex:none}.sd-q .bx{padding:8px;background:#fff;border:1px solid var(--hair);border-radius:14px;line-height:0}.sd-q span{margin-top:6px;color:var(--mute);font-size:11.5px;font-weight:600}');

  function waDigits() { return String(M.cfg.support_whatsapp || '').replace(/\D/g, ''); }

  /* ================= عن التطبيق ================= */
  SQ.screens.about = function (el, params, ctx) {
    ctx.bar({ title: 'عن التطبيق' });
    var wa = waDigits(), mail = String(M.cfg.support_email || '');
    var h = '<p style="margin:0 0 14px;line-height:1.6">ساهلة يوصلك بأقرب مقدم خدمة في منطقتك بالاتصال أو الواتساب مباشرة، مجانًا للزبائن.</p>';
    if (wa) h += '<div class="card nop"><a class="lt2" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">' + U.icon('chat', 24, '#1FA463') + '<span class="grow">الدعم على واتساب</span></a></div>';
    if (mail) h += '<div class="card nop"><a class="lt2" href="mailto:' + esc(mail) + '">' + U.icon('mail', 24, '#44546A') + '<span class="grow">' + esc(mail) + '</span></a></div>';
    h += '<div class="card nop"><button type="button" class="lt2" data-go="/legal/privacy">' + U.icon('shield', 24, '#44546A') + '<span class="grow">سياسة الخصوصية</span>' + U.icon('chevL', 24, '#44546A') + '</button></div>' +
      '<div class="card nop"><button type="button" class="lt2" data-go="/legal/terms">' + U.icon('gavel', 24, '#44546A') + '<span class="grow">قوانين التطبيق</span>' + U.icon('chevL', 24, '#44546A') + '</button></div>' +
      '<div style="height:20px"></div><div class="mute" style="text-align:center;font-size:12px">الإصدار 1.0.0 (' + esc(SQ.ver || '1') + ')</div>';
    el.innerHTML = h;
  };

  /* ================= كيف حصل على الشارة (صفحة مستقلة: لا تُفتح إلا من شارة في ملف مقدم الخدمة) ================= */
  SQ.screens.badgeHow = function (el, params, ctx) {
    ctx.bar({ title: 'كيف أحصل على التوثيق؟', bell: false });
    var f = SQ.badgeFrom, S = SQ.store, id = params.id, own = !!(S.pid != null && String(S.pid) === String(id)) || !!(f && f.own);
    var p = U._p && U._p[id] ? U._p[id] : null;
    function show(p) {
      el.innerHTML = '<div class="bh">' + U.badgeHowHtml(p, own) + '</div><button type="button" class="btn btn-o mt12" id="bhBack">رجوع</button>';
      var b = el.querySelector('#bhBack'); if (b) b.addEventListener('click', function () { SQ.back(); });
    }
    if (p) return show(p);
    el.innerHTML = U.spinner();
    SQ.rpc('get_provider', { p_id: id, p_lat: null, p_lng: null }).then(function (r) { if (r && typeof r === 'object' && r.id != null) show(r); else SQ.replace('/'); }).catch(function (e) { el.innerHTML = U.errorRetry(e); });
  };

  /* ================= صفحة تحميل التطبيق: Google Play + App Store + ملف APK مباشر (غير المتاح يظهر «غير متاح حالياً») ================= */
  SQ.screens.updatePage = function (el, params, ctx) {
    ctx.bar({ title: 'تحميل التطبيق' });
    if ('apk_on' in (M.cfg || {})) draw(M.cfg); else el.innerHTML = U.spinner();
    SQ.rpc('app_config').then(function (c) { if (c && typeof c === 'object') { M.cfg = c; if (el.isConnected) draw(c); } }).catch(function () { if (el.isConnected && !el.querySelector('.up')) draw(M.cfg || {}); });
    function draw(c) {
    var play = c.show_play === true && /^https:\/\/play\.google\.com\//.test(String(c.play_url || '')) ? String(c.play_url) : '';
    var ios = c.show_ios === true && /^https:\/\/(apps|itunes)\.apple\.com\//.test(String(c.ios_url || '')) ? String(c.ios_url) : '';
    var apk = c.apk_on === true && /^https:\/\//.test(String(c.apk_url || '')) ? String(c.apk_url) : '';
    var msg = String(c.update_msg || '') || 'حمّل أحدث نسخة من ساهلة أو حدّث نسختك لتحصل على أحدث الميزات والإصلاحات، وبياناتك محفوظة.';
    function btn(cls, href, ico, title, sub, on, dl) {
      return on ? '<a class="up-b ' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"' + (dl ? ' download' : '') + '><span class="up-i">' + ico + '</span><span class="grow"><b>' + title + '</b><small>' + sub + '</small></span>' + U.icon('chevL', 20, '#fff') + '</a>'
        : '<div class="up-b off"><span class="up-i">' + ico + '</span><span class="grow"><b>' + title + '</b><small>غير متاح حالياً</small></span></div>';
    }
    el.innerHTML = '<div class="up"><div class="up-h"><span class="up-ic">' + U.icon('download', 32, '#fff') + '</span><h2>تحميل التطبيق</h2><p>' + esc(msg) + '</p></div>' +
      btn('play', play, U.icon('store', 26, '#fff'), 'تحميل من متجر Google', 'Google Play · أندرويد', !!play, false) +
      btn('ios', ios, U.icon('store', 26, '#fff'), 'تحميل من App Store', 'App Store · آيفون', !!ios, false) +
      '<div class="up-or"><span>أو</span></div>' +
      btn('apk', apk, U.icon('download', 26, '#fff'), 'تحميل حزمة التثبيت مباشرة من الموقع الإلكتروني', 'ملف APK · أندرويد', !!apk, true) +
      (apk ? '<p class="up-n">بعد التنزيل افتح الملف واسمح بالتثبيت من هذا المصدر إن طُلب منك، وسيتحدّث التطبيق مع بقاء بياناتك.</p>' : '') + '</div>';
    }
  };

  /* ================= الخصوصية والقوانين ================= */
  var PRIVACY = [
    ['من نحن', ['ساهلة تطبيق يربط طالب الخدمة بأقرب مقدم خدمة في منطقته، ويتم التواصل بينهما بالاتصال أو الواتساب مباشرة. نحترم خصوصيتك، وهذه الصفحة توضح ما نجمعه ولماذا.']],
    ['البيانات التي نجمعها', [
      'من مقدم الخدمة: الاسم، الهاتف والواتساب، تاريخ الميلاد (للتحقق من العمر ومنع تكرار الحسابات المحظورة)، الولاية والمدينة والحي، الموقع التقريبي عند التسجيل، المهارات، سنوات الخبرة، النبذة، أوقات العمل، والصورة الشخصية.',
      'من طالب الخدمة: معرّف عشوائي مجهول محفوظ في جهازه (بلا اسم ولا هاتف)، وسجل الطلبات والتقييمات التي يرسلها. موقعه يُستخدم لحساب المسافة فقط.',
      'مستندات التوثيق وإيصالات دفع العمولة نستخدمها للتحقق فقط، ويحذف الملف بشكل فوري بعد المراجعة، والهدف منه حماية مستخدمي التطبيق من المحتالين. لا نحتفظ بصور الهويات أو الإيصالات.']],
    ['لماذا نستخدمها', [
      'عرض أقرب مقدم خدمة وحساب المسافة التقريبية.',
      'تمكين التواصل بين الطرفين وإرسال إشعارات الطلبات.',
      'عرض التقييمات والخدمات المكتملة وحساب الشارات.',
      'مراجعة الحسابات ومعالجة البلاغات ومنع المخالفات.']],
    ['من يرى بياناتك', [
      'يظهر هاتف مقدم الخدمة وواتسابه لطالب الخدمة بعد أن يقبل مقدم الخدمة الطلب فقط.',
      'الموقع الدقيق لمقدم الخدمة لا يظهر لأحد؛ تظهر المسافة التقريبية.',
      'موقع طالب الخدمة لا يُرسل لمقدم الخدمة.',
      'مدير التطبيق يطّلع على بيانات التسجيل لمراجعتها.',
      'لا نبيع بياناتك ولا نشاركها مع جهات إعلانية.']],
    ['الموقع والإشعارات', ['نطلب الموقع عند الحاجة فقط ولا نتتبعك في الخلفية، ويمكنك رفض الإذن واختيار موقعك يدويًا. الإشعارات تُستخدم لتنبيهك بالطلبات والرسائل المهمة، ويمكنك إيقافها من إعدادات الهاتف.']],
    ['التخزين والأمان', ['تُحفظ البيانات في قاعدة بيانات مؤمَّنة، وتُحفظ على جهازك إعداداتك فقط (دورك، آخر موقع، معرّفك المجهول). كلمات السر لا تُخزَّن نصًّا.']],
    ['الحظر وحفظ بيانات المخالفين', ['عند حظر حساب لمخالفة القوانين نحتفظ بالحد الأدنى من بياناته (الهاتف/البريد/الاسم وتاريخ الميلاد) لمنع إعادة التسجيل بالمخالفة، حتى لو حُذف الحساب.']],
    ['حذف بياناتك', ['يمكنك حذف حسابك من داخل التطبيق (ملفي ← حذف الحساب)، أو طلب الحذف من الدعم، ويتم الحذف خلال 7 أيام عدا ما يلزم لمنع المخالفات كما ورد أعلاه.']],
    ['الأطفال', ['التطبيق لمن هم 18 سنة فأكثر.']]
  ];
  var TERMS = [
    ['الاستخدام العام', [
      'التطبيق وسيط للتعارف بين طالب الخدمة ومقدم الخدمة، وليس طرفًا في الاتفاق بينهما ولا يضمن جودة العمل. الخدمة مجانية للزبائن.',
      'يجب أن تكون المعلومات المسجّلة صحيحة وخاصة بك، ويُمنع انتحال الشخصية أو تكرار الحسابات.']],
    ['السلامة والدفع', [
      'لا تحوّل أي مبلغ ولا تدفع قبل انتهاء الخدمة وتسلّمها؛ الدفع يكون وجهًا لوجه.',
      'تجنّب مشاركة بياناتك البنكية أو أي رموز تحقق مع أي شخص.',
      'أبلغ عن أي سلوك مريب من زر البلاغ في صفحة مقدم الخدمة.']],
    ['الطلبات وإتمام الخدمة', [
      'يقبل مقدم الخدمة الطلب أو يعتذر عنه، ولا يُحتسب الطلب خدمة مكتملة إلا بتأكيد الطرفين.',
      'إنهاء الخدمة بالاتفاق خارج التطبيق دون إعلامه، أو التحايل على تأكيد الإكمال، مخالفة قد تعرّض الحساب للإيقاف أو الحظر.',
      'التقييم اختياري ويجب أن يكون صادقًا ولائقًا. تُحذف التقييمات المسيئة أو المزوّرة.']],
    ['عمولة مقدم الخدمة', [
      'يدفع مقدم الخدمة للإدارة عمولة ثابتة عن كل خدمة مكتملة بتأكيد الطرفين، وقيمتها تحددها الإدارة وتظهر له داخل التطبيق. لا تؤخذ أي عمولة من الزبون.',
      'عند استحقاق العمولة تظهر رسالة بطريقة السداد، ويرسل مقدم الخدمة إشعار الدفع للإدارة، وتبقى الرسالة حتى تؤكد الإدارة الاستلام.',
      'التأخر المتكرر في سداد العمولة قد يؤدي إلى تنبيهات ثم تقييد الظهور أو الإيقاف.']],
    ['الشارات والترتيب', ['تُمنح الشارات حسب عدد الخدمات المكتملة وسلوك الحساب، ويتأثر ترتيب الظهور بالخدمات المكتملة والتقييم وسرعة الرد. قد تُسحب الشارة عند المخالفة.']],
    ['الحظر والطعن', [
      'يجوز للإدارة إيقاف أو حظر أي حساب يخالف هذه القوانين. المحظور لا يستطيع التسجيل مجددًا برقمه أو بريده أو ببياناته.',
      'يستطيع صاحب الحساب المحظور تقديم طعن من صفحة الحظر، وتراجعه الإدارة، وقد يُستعاد الحساب إذا لم تكن المخالفة جسيمة.']],
    ['الحسابات غير النشطة', [
      'يُحذف الحساب الذي لا يُسجَّل الدخول إليه لمدة 6 أشهر متواصلة (180 يومًا).',
      'قبل الحذف بـ 10 أيام نرسل تذكيرًا إلى بريدك المسجّل (إن وُجد) وإشعارًا داخل التطبيق؛ يكفي أن تفتح التطبيق وتسجّل الدخول ليبقى حسابك.']],
    ['تعديل القوانين', ['قد نحدّث هذه القوانين عند الحاجة، واستمرارك في استخدام التطبيق يعني موافقتك على النسخة المحدّثة.']]
  ];
  /* نص المدير: سطر يبدأ بـ ## عنوان، وكل سطر بعده فقرة أو نقطة (- اختيارية). فارغ => النص المضمّن. */
  function parseLegal(raw) {
    var t = String(raw == null ? '' : raw).trim(); if (!t) return null;
    var out = [], title = '', items = [];
    function flush() { if (title || items.length) out.push([title, items]); title = ''; items = []; }
    t.split('\n').forEach(function (l) {
      var x = l.trim(); if (!x) return;
      if (x.indexOf('##') === 0) { flush(); title = x.replace(/^#+\s*/, ''); } else items.push(x.replace(/^-\s*/, ''));
    });
    flush();
    return out.length ? out : null;
  }
  function sections(items) {
    var h = items.map(function (s) {
      return '<div class="card lg-c"><h3>' + esc(s[0]) + '</h3>' + s[1].map(function (l) { return '<div class="li"><i></i><span>' + esc(l) + '</span></div>'; }).join('') + '</div>';
    }).join('');
    var wa = waDigits();
    if (wa) h += '<a class="btn btn-o gr" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">' + U.icon('chat', 20, '#1FA463') + 'تواصل مع الدعم</a>';
    return h;
  }
  function legalData() { return [parseLegal(M.legal && M.legal.privacy) || PRIVACY, parseLegal(M.legal && M.legal.terms) || TERMS]; }
  var TABS = ['سياسة الخصوصية', 'قوانين التطبيق'];
  function tabsHtml(i) { return '<div class="lg-tabs" role="tablist">' + TABS.map(function (t, k) { return '<button type="button" role="tab" data-t="' + k + '" class="' + (k === i ? 'on' : '') + '">' + t + '</button>'; }).join('') + '</div>'; }
  function bindTabs(root, body, start) {
    var d = legalData();
    function show(i) { U.$$('.lg-tabs button', root).forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); }); body.innerHTML = sections(d[i]); body.scrollTop = 0; window.scrollTo(0, 0); }
    U.on(root, 'click', '[data-t]', function (e, b) { show(+b.getAttribute('data-t')); });
    show(start);
  }
  SQ.screens.legal = function (el, params, ctx) {
    ctx.bar({ title: 'الخصوصية والقوانين' }); ctx.flush(true);
    var i = params.kind === 'terms' ? 1 : 0;
    el.innerHTML = tabsHtml(i) + '<div class="lg-b" id="lgBody"></div>';
    bindTabs(el, $('#lgBody', el), i);
    return function () { ctx.flush(false); };
  };
  /* الشروط والأحكام في ورقة فوق الصفحة الحالية (initial: 0 خصوصية، 1 قوانين) */
  U.legalSheet = function (initial) {
    var i = initial == null ? 1 : initial;
    var h = U.sheet('<div class="lg-sh"><div class="hd"><b>الشروط والأحكام</b><button type="button" data-close aria-label="إغلاق">' + U.icon('x', 24) + '</button></div>' + tabsHtml(i) +
      '<div class="lg-sc"><div class="lg-b" id="lgsBody"></div></div><div style="padding-top:4px"><button type="button" class="btn" data-close>تم، رجوع</button></div></div>');
    bindTabs(h.el, $('#lgsBody', h.el), i);
    return h;
  };

  /* ================= موقعي ================= */
  SQ.screens.location = function (el, params, ctx) {
    var st = null, busy = false, origBack = SQ.back;
    function setBack(on) { SQ.back = on ? function () { st = null; draw(); } : origBack; }
    function draw() {
      ctx.bar({ title: st ? st.name : 'موقعي' }); setBack(!!st);
      var h = '';
      if (!st) {
        h += '<div class="card" style="padding:12px;margin-bottom:12px"><b style="font-weight:800">وصف أدق لمكانك (اختياري)</b><p class="mute" style="margin:2px 0 10px;font-size:12.5px;line-height:1.5">يساعد مقدم الخدمة على الوصول إليك بسرعة. الحي يراه مع طلبك، وأقرب معلم يراه بعد قبوله فقط.</p>' +
          '<label class="fld"><span class="fld-l">الحي أو المربع</span><input id="lcHood" maxlength="40" placeholder="مثال: الصحافة زلط" value="' + esc(S.get('hood') || '') + '"></label>' +
          '<label class="fld"><span class="fld-l">أقرب معلم</span><input id="lcLm" maxlength="60" placeholder="مثال: بالقرب من مسجد النور" value="' + esc(S.get('landmark') || '') + '"></label></div>';
        h += '<button type="button" class="btn" id="lcGps"' + (busy ? ' disabled' : '') + '>' + (busy ? '<i class="spin" style="width:18px;height:18px;border-width:2px;border-color:rgba(255,255,255,.5);border-top-color:#fff"></i>' : U.icon('target', 22, '#fff')) + 'حدّد موقعي تلقائيًا (GPS)</button>' +
          '<p class="mute" style="margin:6px 0 10px;font-size:13px">الـ GPS يعطيك الأقرب بدقة. أو اختر ولايتك ثم مدينتك:</p>';
        M.states.forEach(function (s) {
          var c = M.stateClosed(s.id);
          h += '<div class="card nop' + (c ? ' dis' : '') + '"><button type="button" class="lt2" data-st="' + esc(s.id) + '"' + (c ? ' disabled' : '') + '><span class="grow">' + esc(s.name) + (c ? '<small>غير متاحة حاليًا</small>' : '') + '</span>' + U.icon(c ? 'lock' : 'chevL', 24, c ? '#5B6F86' : '#44546A') + '</button></div>';
        });
      } else {
        st.cities.forEach(function (c) { h += '<div class="card nop"><button type="button" class="lt2" data-ct="' + esc(c.id) + '"><span class="grow">' + esc(c.name) + '</span></button></div>'; });
      }
      el.innerHTML = h; window.scrollTo(0, 0);
    }
    el.addEventListener('input', function (e) {
      var t = e.target; if (!t || (t.id !== 'lcHood' && t.id !== 'lcLm')) return;
      S.set(t.id === 'lcHood' ? 'hood' : 'landmark', t.value.trim());
    });
    U.on(el, 'click', '#lcGps', function () {
      if (busy) return; busy = true; draw();
      U.detectLocation().then(function (l) {
        busy = false;
        if (!el.isConnected) return;
        if (!l) { draw(); return; }
        var s = M.stateOf(String(l.city_id || ''));
        if (s && M.stateClosed(s.id)) U.toast('الخدمة غير متاحة حاليًا في ولاية ' + s.name);
        origBack();
      });
    });
    U.on(el, 'click', '[data-st]', function (e, b) { var id = b.getAttribute('data-st'); st = M.states.filter(function (s) { return s.id === id; })[0] || null; if (st) draw(); });
    U.on(el, 'click', '[data-ct]', function (e, b) {
      var id = b.getAttribute('data-ct'), c = st && st.cities.filter(function (x) { return x.id === id; })[0]; if (!c) return;
      S.setLoc({ lat: c.lat, lng: c.lng, city_id: c.id, label: c.name, gps: false }); origBack();
    });
    draw();
    return function () { SQ.back = origBack; };
  };

  /* ================= الإبلاغ عن مشكلة ================= */
  var KINDS = ['مشكلة في التطبيق', 'الإبلاغ عن مستخدم', 'الإبلاغ عن ثغرة أو عطل', 'مشكلة في حسابي', 'مشكلة في طلب أو خدمة', 'اقتراح أو ملاحظة', 'أخرى'];
  var PLACES = ['الصفحة الرئيسية', 'لوحة الخدمات', 'ملفي', 'طلباتي', 'الإشعارات', 'تسجيل الدخول', 'إنشاء حساب', 'صفحة مقدم خدمة'];
  var LINK_RE = /^(https?:\/\/)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}\/\S+/i, MAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  SQ.screens.report = function (el, params, ctx) {
    ctx.bar({ title: 'الإبلاغ عن مشكلة' });
    var alive = true;
    function cleanup() { alive = false; }
    if (!S.hasAccount) {
      el.innerHTML = '<div class="rp-n"><span class="rp-ic" style="width:84px;height:84px;background:#E3F0FD">' + U.icon('lock', 40, '#2B8CF0') + '</span><h2>سجّل الدخول للإبلاغ</h2><p>نحتاج حسابك حتى نتابع بلاغك ونرد عليك. سجّل الدخول أو أنشئ حسابًا ثم ارجع هنا.</p>' +
        '<button type="button" class="btn" id="rpLogin">' + U.icon('login', 22, '#fff') + 'تسجيل الدخول / إنشاء حساب</button></div>';
      $('#rpLogin', el).addEventListener('click', function () { S.setAfter('/report'); SQ.go('/login'); });
      return cleanup;
    }
    var tried = false, busy = false;
    el.innerHTML = '<div class="rp-f"><div class="mute" style="margin-bottom:12px">كل الحقول مطلوبة</div>' +
      '<div class="fld" id="fK"><span class="fld-l">نوع البلاغ</span><select id="rpK"><option value="" selected disabled></option>' + KINDS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select><span class="e">هذا الحقل مطلوب</span></div>' +
      '<div class="fld" id="fW"><span class="fld-l">مكان المشكلة</span><input id="rpW" type="text" autocomplete="off"><span class="h" id="rpWh"></span><span class="e" id="rpWe"></span></div>' +
      '<div class="chips" id="rpCh">' + PLACES.map(function (p) { return '<button type="button" class="chip" data-pl="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') + '</div>' +
      '<div class="fld" id="fD"><span class="fld-l">وصف المشكلة</span><textarea id="rpD" rows="6" maxlength="2000" placeholder="اشرح ما حدث بالتفصيل (10 أحرف على الأقل)" style="min-height:150px"></textarea><div class="cnt" id="rpC">0/2000</div><span class="e">هذا الحقل مطلوب</span></div>' +
      '<div class="fld" id="fM"><span class="fld-l">البريد الإلكتروني للتواصل</span><input id="rpM" type="email" dir="ltr" inputmode="email" autocomplete="email" autocapitalize="none"><span class="e">اكتب بريدًا صحيحًا</span></div>' +
      '<button type="button" class="btn" id="rpGo">إرسال</button></div>';
    var K = $('#rpK', el), W = $('#rpW', el), Dd = $('#rpD', el), Mm = $('#rpM', el), go = $('#rpGo', el);
    function isUser() { return K.value === 'الإبلاغ عن مستخدم'; }
    function okWhere() { var v = W.value.trim(); return v.length >= 3 && (!isUser() || LINK_RE.test(v)); }
    function valid() { return !!K.value && okWhere() && Dd.value.trim().length >= 10 && MAIL_RE.test(Mm.value.trim()); }
    function paint() {
      var u = isUser();
      W.placeholder = u ? 'الصق رابط صفحة المستخدم' : 'مثال: الصفحة الرئيسية، لوحة الخدمات...'; W.dir = u ? 'ltr' : ''; W.inputMode = u ? 'url' : 'text';
      $('#rpWh', el).textContent = u ? 'افتح صفحة المستخدم وانسخ رابطها (مثل saqapp.net/sahla/اسم_المستخدم)' : 'اكتب أين ظهرت المشكلة أو اختر من الاقتراحات';
      $('#rpCh', el).style.display = u ? 'none' : '';
      $('#rpC', el).textContent = Dd.value.length + '/2000';
      $('#rpWe', el).textContent = u ? 'ضع رابط صفحة المستخدم' : 'هذا الحقل مطلوب';
      $('#fK', el).classList.toggle('bad', tried && !K.value);
      $('#fW', el).classList.toggle('bad', tried && !okWhere());
      $('#fD', el).classList.toggle('bad', tried && Dd.value.trim().length < 10);
      $('#fM', el).classList.toggle('bad', tried && !MAIL_RE.test(Mm.value.trim()));
    }
    paint();
    ['input', 'change'].forEach(function (ev) { el.addEventListener(ev, paint); });
    U.on(el, 'click', '[data-pl]', function (e, b) { W.value = b.getAttribute('data-pl'); paint(); });
    go.addEventListener('click', function () {
      tried = true; paint(); if (!valid() || busy) return;
      busy = true; go.disabled = true; go.innerHTML = '<i class="spin" style="width:22px;height:22px;border-width:2.5px;border-color:rgba(255,255,255,.5);border-top-color:#fff"></i>';
      SQ.rpc('submit_issue', { p_acc: S.aid, p_acc_token: S.atoken, p_pid: S.pid, p_ptoken: S.token, p_kind: K.value, p_url: W.value.trim(), p_desc: Dd.value.trim(), p_email: Mm.value.trim() }).then(function (id) {
        // بريد التأكيد: إن تعثّر لا يمنع نجاح البلاغ
        return SQ.callFn('send-issue-mail', { issue: String(id), acc: S.aid, acc_token: S.atoken, pid: S.pid, ptoken: S.token }).then(function () { }, function () { }).then(function () {
          if (!alive) return;
          el.innerHTML = '<div class="rp-n rp-ok"><span class="rp-ic" style="width:112px;height:112px;background:#E6F6EE;box-shadow:0 0 24px 2px rgba(31,164,99,.25)">' + U.icon('checkCircle', 76, '#1FA463') + '</span><h2>تم استلام طلبك</h2><p>راجع بريدك الإلكتروني لمتابعة تطور البلاغ</p>' + U.spamTip() + '</div>';
        });
      }).catch(function (e) {
        if (!alive) return;
        U.toast(SQ.errMsg(e)); busy = false; go.disabled = false; go.textContent = 'إرسال';
      });
    });
    return cleanup;
  };

  /* ================= نافذة الإشعار الترويجي: مرة واحدة لكل إشعار ================= */
  var promoShowing = false, storeShowing = false;
  function promoPopup() {
    if (promoShowing) return Promise.resolve();
    return SQ.rpc('promo_latest', { p_popup_only: true }).then(function (p) { return p && typeof p === 'object' && !Array.isArray(p) ? p : null; }, function () { return null; }).then(function (p) {
      if (!p || U.$('.ov')) return;
      var id = String(p.id == null ? '' : p.id), seen = S.get('promo_seen');
      if (!id || id === seen) return;
      promoShowing = true; S.set('promo_seen', id);
      var body = String(p.body == null ? '' : p.body), links = U.promoLinksOf(p.links);
      var h = U.dialog({
        body: '<div class="pp-h"><span class="ic0">' + U.icon('campaign', 24, '#fff') + '</span><b>' + esc(p.title) + '</b><button type="button" data-pc aria-label="إغلاق">' + U.icon('x', 24, '#fff') + '</button></div>' +
          '<div class="pp-b">' + (body ? '<div class="tx">' + esc(body) + '</div>' : '') + U.promoCards(links) + '</div>',
        onClose: function () { promoShowing = false; },
        onOpen: function (ov) {
          var d = ov.firstChild; d.classList.add('pp');
          U.on(ov, 'click', '[data-pc]', function () { h.close(); promoShowing = false; });
        }
      });
    });
  }

  /* ================= نافذة تنزيل التطبيق من المتجر (زر نصي + QR) ================= */
  function storeUrl() {
    if (M.cfg.show_play !== true) return '';
    var u = String(M.cfg.play_url || ''); return /^https:\/\/play\.google\.com\//.test(u) ? u : '';
  }
  function storeShow() {
    var url = storeUrl(); if (!url || storeShowing) return;
    storeShowing = true;
    var h = U.dialog({
      body: '<div class="sd-h"><b>حمّل تطبيق ساهلة</b><button type="button" data-sc aria-label="إغلاق">' + U.icon('x', 24, '#5B6F86') + '</button></div>' +
        '<p class="sd-p">أسرع وأسهل على هاتفك، مع إشعارات فورية بالطلبات.</p>' +
        '<div class="sd-r"><a class="sd-bt" href="' + esc(url) + '" target="_blank" rel="noopener">' + U.icon('store', 30, '#fff') + '<span class="grow"><small>حمّله الآن من</small><b>Google Play</b></span></a>' +
        '<div class="sd-q"><div class="bx" id="sdQr" style="width:134px;height:134px"></div><span>امسح الرمز بهاتفك</span></div></div>',
      onClose: function () { storeShowing = false; },
      onOpen: function (ov) {
        ov.firstChild.classList.add('sd');
        U.on(ov, 'click', '[data-sc]', function () { h.close(); storeShowing = false; });
        SQ.loadScript('qr').then(function () { var b = $('#sdQr', ov); if (b) b.innerHTML = SQ.qr(url, { border: 0, size: 118 }); }).catch(function () { var q = $('.sd-q', ov); if (q) q.style.display = 'none'; });
      }
    });
    return h;
  }
  SQ.hooks.storeDialog = storeShow;

  /* تظهر مرة كل 3 أيام للزائر */
  function storeMaybe() {
    if (storeShowing || promoShowing || !storeUrl() || U.$('.ov')) return;
    var now = Date.now(), last = +S.get('store_seen') || 0;
    if (now - last < 3 * 24 * 3600 * 1000) return;
    S.set('store_seen', now); storeShow();
  }
  /* يُستدعى بعد ~1.6 ثانية من البدء: الإشعار الترويجي أولًا، ثم نافذة المتجر عند الثانية 4.5 من البدء */
  SQ.hooks.start = function () {
    promoPopup();
  };
})();
