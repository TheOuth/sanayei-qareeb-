-- v59: استبدال الاسم القديم بـ «ساهلة» في النصوص المخزّنة
update app_settings set value = replace(value, 'زول قريب', 'ساهلة') where key = 'legal_privacy' and value like '%زول قريب%';
update notifications set body = replace(body, 'أهلًا بك في قريب', 'أهلًا بك في ساهلة') where body like '%أهلًا بك في قريب%';
update notifications set body = replace(replace(body, 'تطبيق صنايعي قريب', 'تطبيق ساهلة'), 'فريق صنايعي قريب', 'فريق ساهلة') where title = 'تهنئة بإتمام خدمة' and body like '%صنايعي قريب%';
