/* قوالب ستوديو قريب. a: c = للزبائن، p = لاستقطاب مقدّمي الخدمة. النص: *كلمة* = لون التمييز */
(function () {
  var C = 'حمّل تطبيق قريب', P = 'سجّل مجانًا الآن';
  window.SQS = window.SQS || {};
  SQS.DATA = [
    { a: 'c', n: 'سباكة', icon: 'wrench', sat1: 'drop', sat2: 'check', layout: 'glass', theme: 'blue', head: 'تسريب مويه؟\n*قريب* يلحقك', sub: 'أقرب سبّاك ليك في دقايق، بدون تعب ولا مشاوير', ghost: 'سباكة', chips: ['سريع', 'موثوق', 'قريب منك'], cta: C },
    { a: 'c', n: 'كهرباء', icon: 'bolt', sat1: 'plug', sat2: 'bulb', layout: 'rings', theme: 'navy', head: 'الكهربا قاطعة؟\n*قريب* يرجّعها', sub: 'فنّي كهرباء قريب منك، تواصل معاه مباشرة', ghost: 'كهرباء', chips: ['فنّي', 'قريب'], cta: C },
    { a: 'c', n: 'تكييف وتبريد', icon: 'snow', sat1: 'fan', sat2: 'check', layout: 'ghost', theme: 'sky', head: 'الحر زاد؟\n*قريب* يبرّدك', sub: 'صيانة وتركيب المكيّفات عند باب بيتك', ghost: 'تكييف', chips: ['صيانة', 'تركيب', 'تعبئة غاز'], cta: C },
    { a: 'p', n: 'سبّاك', icon: 'wrench', sat1: 'users', sat2: 'star', layout: 'ghost', theme: 'blue', head: 'هل أنت *سبّاك*؟\nالزبائن يبحثون عنك', sub: 'سجّل مجانًا في قريب وخلّي الزبائن القريبين منك يتواصلوا معاك', ghost: 'سبّاك', chips: ['مجاني', 'بدون عمولة', 'زبائن قريبين'], cta: P },
    { a: 'p', n: 'كهربائي', icon: 'bolt', sat1: 'trend', sat2: 'users', layout: 'glass', theme: 'purple', head: 'اكسب *زبائن* أكثر\nبكل سهولة', sub: 'ملفك في قريب يظهر لكل من يبحث عن كهربائي بجانبه', ghost: 'كهربائي', chips: ['ملف مجاني', 'تقييمات'], cta: P },
    { a: 'p', n: 'فنّي تكييف', icon: 'snow', sat1: 'star', sat2: 'users', layout: 'rings', theme: 'green', head: 'صنعتك *تكسّب*\nوقريب يوصّلها', sub: 'انضم لمقدّمي الخدمة وخلّي الناس تلقاك في أي وقت', ghost: 'تكييف', chips: ['انضم', 'اكسب'], cta: P }
  ];
})();
