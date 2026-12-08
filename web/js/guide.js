/* مساعد الصفحة: زر روبوت عائم. تظهر «محتاج مساعدة؟» ثانيتين عند فتح كل صفحة، والشرح لا يظهر إلا عند الضغط.
   SQ.guideRoute(name) تُستدعى من app.js بعد رسم كل شاشة. */
(function () {
  var SQ = window.SQ, U = SQ.ui, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var P = {
    home: ['الصفحة الرئيسية', 'من هنا تجد أقرب مقدم خدمة لك مجانًا.', ['اختر الخدمة التي تحتاجها (كهرباء، سباكة، نجارة…).', 'اسمح بالموقع ليرتب لك المقدّمين من الأقرب إلى الأبعد.', 'تواصل مع المقدّم بالاتصال أو الواتساب مباشرة، لا تدفع شيئًا للتطبيق.'], ['اقرأ التقييمات قبل أن تختار.', 'اتفق على السعر قبل بدء العمل.']],
    list: ['قائمة المقدّمين', 'هؤلاء مقدّمو هذه الخدمة مرتّبون حسب القرب والتقييم.', ['اضغط على أي مقدّم لترى ملفه كاملًا.', 'زر الاتصال والواتساب يوصلانك له مباشرة.', 'إن لم تجد أحدًا قريبًا جرّب مدينة أو حيًّا آخر.'], ['قارن بين اثنين أو ثلاثة قبل القرار.', 'انتبه لشارة التوثيق والتقييمات.']],
    provider: ['ملف مقدّم الخدمة', 'هنا كل ما تحتاجه لتقرر: الخبرة والأسعار والتقييمات.', ['اقرأ النبذة وأوقات العمل والسعر.', 'اتصل أو راسل على الواتساب لتتفق معه.', 'بعد انتهاء الخدمة قيّمه ليستفيد غيرك.'], ['اذكر له وصف المشكلة بوضوح لتحصل على سعر أدق.', 'لا تحوّل مالًا قبل بدء العمل.']],
    requests: ['طلباتي', 'هنا تجد الخدمات التي طلبتها وحالتها.', ['افتح أي طلب لترى التفاصيل.', 'بعد اكتمال الخدمة ضع تقييمك.'], ['التقييم الصادق يساعد مقدّمي الخدمة الجيدين.']],
    location: ['موقعي', 'تحديد موقعك يجعل النتائج الأقرب لك تظهر أولًا.', ['اضغط «تحديد موقعي» واسمح للمتصفح.', 'أو اختر الولاية والمدينة بنفسك.'], ['موقعك يُستخدم لحساب المسافة فقط ولا يُنشر.']],
    login: ['تسجيل الدخول', 'هذه الصفحة لمقدّمي الخدمة فقط. الزبون لا يحتاج حسابًا.', ['اكتب رقم هاتفك أو اسم المستخدم وكلمة السر.', 'اضغط العين لتتأكد من كلمة السر.', 'نسيتها؟ اضغط «نسيت كلمة السر».'], ['ليس لديك حساب؟ سجّل كمقدّم خدمة من الأسفل.']],
    register: ['التسجيل كمقدم خدمة', 'املأ بياناتك مرة واحدة ويظهر ملفك للزبائن القريبين.', ['أضف صورة واضحة لوجهك واسمك الرباعي.', 'اختر حتى 3 خدمات تتقنها وحدّد موقعك.', 'اختر كلمة سر قوية، أراقب قوتها معك.', 'وافق على الشروط وأرسل.'], ['الملف الكامل يحصل على طلبات أكثر بكثير.', 'اكتب نبذة تذكر فيها خبرتك وما يميزك.']],
    forgot: ['استعادة كلمة السر', 'نسيت كلمة السر؟ استعدها بثلاث خطوات.', ['اكتب رقم هاتفك أو اسم المستخدم أو بريدك ثم «أرسل الرمز».', 'افتح بريدك وانسخ الرمز المكوّن من 6 أرقام.', 'اكتب الرمز وكلمة سر جديدة (6 أحرف على الأقل) فتدخل مباشرة.'], ['لم يصل الرمز؟ تفقد الرسائل غير المرغوبة وانتظر قليلًا ثم أعد الإرسال.', 'بلا بريد موثّق؟ تواصل مع الدعم.']],
    deleteAccount: ['حذف الحساب', 'الحذف نهائي ولا يمكن استرجاعه.', ['اكتب كلمة سر حسابك.', 'إن وثّقت بريدك سيصلك رمز أدخله.', 'أكّد الفهم ثم اضغط حذف.'], ['تريد فقط إيقاف الظهور؟ عدّل ملفك بدل الحذف.']],
    dashboard: ['لوحة الخدمات', 'هنا ترى نشاطك وطلباتك وتقييماتك.', ['تابع عدد الزبائن والطلبات.', 'اكتمال الملف يرفع ظهورك في البحث.', 'تفقد الرسائل والعمولة بين وقت وآخر.'], ['ردّ بسرعة على الزبائن، فالسرعة تكسب الثقة.', 'اطلب من زبائنك السابقين تقييمك.']],
    myProfile: ['ملفك الشخصي', 'هذا ما يراه الزبائن عنك.', ['اضغط «تعديل الملف» لتغيير بياناتك.', 'ملأ كل الحقول يرفع نسبة الاكتمال ويظهرك أعلى.', 'غيّر الاسم عبر «طلب تغيير الاسم» وتوافق عليه الإدارة.'], ['صورة واضحة بابتسامة تضاعف الثقة.', 'نبذة محددة (ماذا تعمل، منذ متى، ماذا يميزك).', 'سعر واضح ومعقول وأوقات عمل دقيقة.', 'حدّث موقعك الدقيق بالـ GPS.', 'وثّق بريدك لتستعيد حسابك بنفسك.']],
    profileForm: ['تعديل الملف', 'كل حقل تملؤه يزيد فرصتك في كسب العملاء.', ['الصورة 30% والنبذة 25% والحي 15% من الاكتمال.', 'اكتب الخبرة والسعر الأدنى والأعلى.', 'حدّد أوقات عملك ثم احفظ.'], ['انظر لرسائل «ناقص» تحت الحقول، فهي ما ينقصك.', 'لا تنس توثيق بريدك الإلكتروني.']],
    commission: ['العمولة', 'العمولة على مقدّم الخدمة فقط، والزبون لا يدفع شيئًا.', ['اختر طريقة الدفع لتظهر لك بيانات الحساب.', 'حوّل المبلغ ثم أرسل إشعارًا للإدارة بالواتساب.', 'تبقى الرسالة حتى تؤكد الإدارة الاستلام.'], ['سدّد في وقتها حتى يبقى ملفك ظاهرًا دون مشاكل.']],
    notifications: ['الرسائل', 'رسائل الإدارة والتنبيهات المهمة لحسابك.', ['اضغط على أي رسالة لقراءتها كاملة.'], ['اقرأها أولًا بأول فقد تحتوي على عمولة أو تنبيه.']],
    notificationDetail: ['الرسالة', 'هذه رسالة كاملة من الإدارة.', ['اقرأ التفاصيل وافعل ما فيها إن طُلب منك.'], ['لأي استفسار تواصل مع الدعم من «عن التطبيق».']],
    nameChange: ['طلب تغيير الاسم', 'الاسم لا يُغيّر مباشرة، بل بطلب تراجعه الإدارة.', ['اكتب الاسم الجديد الصحيح (رباعي).', 'أرسل الطلب وانتظر الموافقة.'], ['استخدم اسمك الحقيقي لتكسب ثقة الزبائن.']],
    about: ['عن التطبيق', 'تعرّف على قريب وتواصل مع الدعم.', ['اقرأ الخصوصية والقوانين.', 'تواصل مع الدعم على الواتساب.'], ['وجدت مشكلة؟ استخدم «الإبلاغ عن مشكلة».']],
    legal: ['الخصوصية والقوانين', 'هنا ما نجمعه من بيانات ولماذا، وقوانين الاستخدام.', ['اقرأ الأقسام بالترتيب.'], ['نحترم خصوصيتك ولا نحتفظ بصور الهويات.']],
    report: ['الإبلاغ عن مشكلة', 'ساعدنا نحسّن الخدمة ونحميك.', ['اختر نوع المشكلة واكتب التفاصيل.', 'أضف ما يوضحها ثم أرسل.'], ['كلما كان الوصف أدق كان حلّها أسرع.']]
  };
  var NO = { welcome: 1, banned: 1 };
  U.css('guide', '#gd{position:fixed;left:14px;bottom:18px;z-index:40;direction:rtl}' +
    '#gd .fab{width:56px;height:56px;border-radius:50%;border:0;padding:0;background:#fff;box-shadow:0 6px 20px rgba(15,58,104,.28);cursor:pointer;display:grid;place-items:center;transition:transform .25s,opacity .25s}' +
    '#gd .fab:active{transform:scale(.92)}#gd.open .fab{transform:scale(.4);opacity:0;pointer-events:none}' +
    '#gd .hi{position:absolute;bottom:64px;left:0;background:#fff;color:var(--ink);font-weight:800;font-size:13px;padding:8px 12px;border-radius:14px 14px 14px 4px;box-shadow:0 4px 16px rgba(15,58,104,.2);white-space:nowrap;opacity:0;transform:translateY(8px) scale(.9);transform-origin:bottom left;transition:.3s;pointer-events:none}' +
    '#gd .hi.on{opacity:1;transform:none}' +
    '#gd .pn{position:absolute;left:0;bottom:0;width:min(86vw,320px);max-height:min(70vh,520px);overflow:auto;background:#fff;border-radius:20px;box-shadow:0 10px 36px rgba(15,58,104,.32);padding:14px 16px 16px;transform:scale(.2);transform-origin:bottom left;opacity:0;pointer-events:none;transition:transform .32s cubic-bezier(.3,1.3,.5,1),opacity .2s}' +
    '#gd.open .pn{transform:none;opacity:1;pointer-events:auto}' +
    '#gd .pn h4{margin:0;font-size:16px;color:var(--navy)}#gd .pn p{margin:6px 0 8px;font-size:13.5px;line-height:1.7;color:var(--ink)}' +
    '#gd .pn h5{margin:10px 0 4px;font-size:13px;color:var(--blue)}#gd .pn ul{margin:0;padding:0 18px 0 0;font-size:13px;line-height:1.75;color:var(--ink)}' +
    '#gd .hd{display:flex;align-items:center;gap:8px}#gd .hd svg{flex:none}#gd .hd h4{flex:1}' +
    '#gd .mn{border:0;background:var(--soft);color:var(--navy);width:32px;height:32px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}' +
    '@media (prefers-reduced-motion:reduce){#gd *{transition:none!important}}');
  var HEAD = '<svg viewBox="0 0 60 60" width="%s" height="%s"><defs><linearGradient id="gdg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6DB6FF"/><stop offset="1" stop-color="#2B8CF0"/></linearGradient></defs><line x1="30" y1="6" x2="30" y2="14" stroke="#0F3A68" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="6" r="3.5" fill="#E0A21B"/><rect x="8" y="14" width="44" height="38" rx="16" fill="url(#gdg)"/><rect x="14" y="22" width="32" height="22" rx="10" fill="#0F3A68"/><circle cx="24" cy="32" r="4" fill="#7FF0FF"/><circle cx="36" cy="32" r="4" fill="#7FF0FF"/><path d="M25 39q5 4 10 0" stroke="#7FF0FF" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  var el = null, hiT = 0, cur = '';
  function build() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'gd'; el.hidden = true;
    el.innerHTML = '<div class="hi">محتاج مساعدة؟</div><button type="button" class="fab" aria-label="مساعدة الصفحة">' + HEAD.replace(/%s/g, 42) + '</button><div class="pn" role="dialog" aria-label="مساعدة الصفحة"></div>';
    document.body.appendChild(el);
    el.querySelector('.fab').addEventListener('click', function () { open(true); });
    el.querySelector('.pn').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.mn')) open(false); });
    return el;
  }
  function open(on) { build(); el.classList.toggle('open', on); el.querySelector('.hi').classList.remove('on'); clearTimeout(hiT); }
  function list(h, a) { return a && a.length ? '<h5>' + h + '</h5><ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; }
  SQ.guideRoute = function (name) {
    cur = name; build(); clearTimeout(hiT);
    var d = P[name];
    if (!d || NO[name]) { el.hidden = true; el.classList.remove('open'); return; }
    el.hidden = false; el.classList.remove('open');
    el.querySelector('.pn').innerHTML = '<div class="hd">' + HEAD.replace(/%s/g, 34) + '<h4>' + esc(d[0]) + '</h4><button type="button" class="mn" aria-label="تصغير">–</button></div><p>' + esc(d[1]) + '</p>' + list('الخطوات', d[2]) + list('نصائح', d[3]);
    var hi = el.querySelector('.hi'); hi.classList.remove('on');
    hiT = setTimeout(function () { hi.classList.add('on'); hiT = setTimeout(function () { hi.classList.remove('on'); }, 2000); }, 500);
  };
  SQ.guideOpen = function () { if (el && !el.hidden) open(true); };
  SQ.guidePages = P;
})();
