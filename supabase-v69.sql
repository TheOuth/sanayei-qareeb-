-- v69: حذف السعر (الأدنى والأعلى) نهائيًا من التطبيق والموقع والإدارة.
-- أُزيل فحص السعر، وأُصفّرت الأسعار المحفوظة، وأُعيد توزيع نسب اكتمال الملف: الصورة 30 + النبذة 30 + الخبرة 20 + كلمة السر 20 (وسقف 90 حتى يُؤكَّد البريد).
drop trigger if exists providers_check_price on providers;
update providers set price = 0, price_max = 0 where price <> 0 or price_max <> 0;
-- (profile_pct و profile_missing أُعيد تعريفهما بلا السعر؛ ونص الخصوصية حُدّث)
