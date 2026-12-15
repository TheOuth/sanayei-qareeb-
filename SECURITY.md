# الأمان

## كود الإدارة
- مخزّن مشفّراً (SHA-256 + ملح) في `app_settings` (`admin_code_hash`, `admin_code_salt`)، ولا يوجد نص صريح.
- المحاولات الخاطئة تُنفَّذ تسلسلياً بقفل عام (`pg_advisory_xact_lock`) مع تأخير 1.5 ثانية، فلا يمكن التخمين المتوازي.
- التغيير من لوحة التحكم (الحد الأدنى 10 خانات).

## رؤوس الأمان
تُضاف عبر `.htaccess` (Apache). إن كان الموقع على nginx فقط (قد يتجاهل Plesk ملفات htaccess)، أضِف في «Additional nginx directives» للدومين:

```
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(self), camera=(), microphone=(), payment=()" always;
add_header Strict-Transport-Security "max-age=31536000" always;
location ~ /\.(?!well-known) { deny all; }
location ~* \.(sql|bak|old|orig|log)$ { deny all; }
autoindex off;
```

## تطبيق أندرويد
- `allowBackup=false` و`usesCleartextTraffic=false`.
- بناء الإصدار بـ `--obfuscate`.
- التوقيع من أسرار GitHub (لا مفاتيح في المستودع).

## قاعدة البيانات
- كل الجداول RLS مفعّل بلا سياسات: الوصول فقط عبر دوال SECURITY DEFINER التي تتحقق من الرمز/الكود.
- قفل 15 دقيقة بعد 5 محاولات دخول خاطئة للحسابات.

## مراجعة 2026-12-14 (v50)
- سُحبت صلاحيات الجداول المباشرة عن `anon`/`authenticated` (RLS كان يحميها أصلًا؛ هذه طبقة ثانية). الوصول عبر الدوال فقط.
- دوال المحفزات `trg_*` لم تعد قابلة للاستدعاء من الخارج.
- `client_ip()` لم يعد يثق بأول قيمة في `x-forwarded-for` (قابلة للتزوير)؛ يستخدم `cf-connecting-ip` ثم `x-real-ip` ثم آخر قيمة.
- تسجيل الحسابات `account_register`: 10 محاولات/ساعة لكل عنوان.
- رأس `Content-Security-Policy` مبدئي (frame-ancestors/base-uri/object-src/form-action) دون المساس بالسكربتات. CSP كامل يحتاج اختبارًا مع Flutter وAdSense.
- رموز البريد: 5 إرسالات/يوم و3-5 محاولات لكل رمز؛ دوال `issue_*` غير قابلة للاستدعاء من العميل.
- متبقٍ: حد عام للطلبات على مستوى الخادم (Cloudflare)، إخفاء الفرق بين «مقفل» و«غير موجود» عند الدخول، سياسة CSP كاملة.

## مراجعة 2026-12-15
- فاحص Supabase الأمني: لا مشاكل حرجة. المتبقي بالتصميم: 154 دالة RPC بصلاحية SECURITY DEFINER قابلة للتنفيذ من anon (كل الوصول عبر RPC مع فحص الرمز/كود الإدارة)، و33 جدولًا بـ RLS بلا سياسات (مقصود: لا وصول مباشر). أُصلح تحذير search_path في client_ip (v53).
- اختبار بصلاحية anon: رموز مزيفة ترفض (forbidden)، مدخلات HTML خبيثة ترفض أو تُنظَّف، القراءة/الكتابة المباشرة على الجداول مرفوضة.
- المستودع عام وفيه secret scanning وpush protection مفعّلان. لا مفاتيح خدمة ولا كود إدارة في الكود. مفتاح Firebase في google-services.json مفتاح عميل علني بطبيعته ويُقيَّد من Google Cloud بحزمة التطبيق وSHA-1.
- Cloudflare: DNS فقط (رمادي). التفعيل البرتقالي قطع الاتصال (ERR_CONNECTION_RESET) على زين وسوداني، فأُلغي. لا تفعّل HSTS.
