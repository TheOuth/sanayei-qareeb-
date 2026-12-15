#!/usr/bin/env python3
"""يولّد ملفات SQL لاسترجاع نسخة احتياطية (sabil-backup-*.json) من لوحة التحكم.

الاستعمال:
  python3 tools/restore_backup.py backup.json out_dir [--truncate] [--schema public] [--chunk-kb 600]

الناتج: ملفات مرقمة 000_..., 001_... تُنفَّذ بالترتيب على قاعدة فيها الهيكل (supabase.sql ثم v2..v54):
  psql "$DB_URL" -f out_dir/000_prepare.sql -f out_dir/001_*.sql ... -f out_dir/zzz_verify.sql
أو الصق كل ملف في Supabase SQL editor بالترتيب (الملفات أقل من 700 ك.ب لتناسب الحد).

--truncate  يحذف محتوى الجداول أولًا (استعمله فقط لقاعدة فيها بيانات تالفة تريد استبدالها).
كل ملف يعطّل المشغّلات (session_replication_role=replica) حتى لا تُرسل إشعارات ولا تتكرر سجلات التدقيق.
"""
import json, os, sys

ORDER = ['accounts', 'providers', 'services', 'app_settings', 'commission_rules', 'requests',
         'commissions', 'commission_payments', 'reviews', 'reviews_hidden', 'custom_services',
         'notifications', 'notif_seen', 'notif_hidden', 'name_change_requests',
         'contact_change_requests', 'ban_appeals', 'bans', 'reports', 'issue_reports',
         'home_banners', 'reserved_usernames', 'audit_log', 'device_tokens', 'client_devices']
IDENTITY = {'commission_payments': 'seq'}  # جداول فيها عمود identity يلزم ضبط عدّاده بعد الإدخال


def tag_for(text):
    n = 0
    while True:
        tag = '$bk%d$' % n if n else '$bk$'
        if tag not in text:
            return tag
        n += 1


def main(argv):
    args = [a for a in argv if not a.startswith('--')]
    opt = {}
    i = 0
    flags = [a for a in argv if a.startswith('--')]
    truncate = '--truncate' in flags
    schema, chunk_kb = 'public', 600
    for j, a in enumerate(argv):
        if a == '--schema':
            schema = argv[j + 1]
            args.remove(schema)
        if a == '--chunk-kb':
            chunk_kb = int(argv[j + 1])
            args.remove(argv[j + 1])
    if len(args) != 2:
        print(__doc__)
        return 2
    src, out = args
    with open(src, encoding='utf-8') as f:
        data = json.load(f)
    if data.get('format') != 'sabil-backup-1':
        print('ملف غير معروف (format)')
        return 1
    tables = data['tables']
    for t, n in data.get('counts', {}).items():
        if len(tables.get(t, [])) != n:
            print('الملف تالف: عدد صفوف %s لا يطابق' % t)
            return 1
    os.makedirs(out, exist_ok=True)
    names = [t for t in ORDER if t in tables] + [t for t in tables if t not in ORDER]
    pre = ['set session_replication_role = replica;']
    if truncate:
        pre.append('truncate %s restart identity cascade;' % ', '.join('%s.%s' % (schema, t) for t in reversed(names)))
    with open(os.path.join(out, '000_prepare.sql'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(pre) + '\n')
    seq = 1
    limit = chunk_kb * 1024
    for t in names:
        rows = tables[t]
        i = 0
        while i < len(rows):
            batch, size = [], 0
            while i < len(rows) and (not batch or size + len(json.dumps(rows[i], ensure_ascii=False)) < limit):
                batch.append(rows[i])
                size += len(json.dumps(rows[i], ensure_ascii=False))
                i += 1
            js = json.dumps(batch, ensure_ascii=False)
            tag = tag_for(js)
            sql = ('set session_replication_role = replica;\n'
                   'insert into %s.%s overriding system value\n'
                   'select * from jsonb_populate_recordset(null::%s.%s, %s%s%s::jsonb);\n'
                   % (schema, t, schema, t, tag, js, tag))
            with open(os.path.join(out, '%03d_%s.sql' % (seq, t)), 'w', encoding='utf-8') as f:
                f.write(sql)
            seq += 1
    v = []
    for t, col in IDENTITY.items():
        if t in tables:
            v.append("select setval(pg_get_serial_sequence('%s.%s','%s'), greatest(coalesce((select max(%s) from %s.%s),0),1));" % (schema, t, col, col, schema, t))
    v.append('-- يجب أن يطابق العدد المتوقع في كل سطر:')
    v.append('select ' + ' union all select '.join(
        "'%s' as t, (select count(*) from %s.%s) as actual, %d as expected" % (t, schema, t, len(tables[t])) for t in names) + ';')
    with open(os.path.join(out, 'zzz_verify.sql'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(v) + '\n')
    print('تم: %d ملف في %s (%d جدول)' % (seq + 1, out, len(names)))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
