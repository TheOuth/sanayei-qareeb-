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
