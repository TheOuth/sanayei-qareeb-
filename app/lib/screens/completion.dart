import 'package:flutter/material.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'dashboard.dart';

/// صفحة اكتمال الملف: قائمة مرتبة بما تم وما ينقص (للعرض فقط) مع زر «تعديل» للناقص.
class CompletionScreen extends StatelessWidget {
  final int pct;
  final List missing;
  const CompletionScreen({super.key, required this.pct, required this.missing});

  static const _items = <List<String>>[
    ['photo', 'الصورة الشخصية', '30%'],
    ['bio', 'الوصف (20 حرفًا على الأقل)', '25%'],
    ['hood', 'اسم الحي', '15%'],
    ['price', 'أدنى سعر', ''],
    ['price_max', 'أعلى سعر', ''],
    ['experience', 'سنوات الخبرة', ''],
    ['email', 'تأكيد البريد الإلكتروني', ''],
    ['password', 'كلمة السر', ''],
  ];

  @override
  Widget build(BuildContext context) {
    final miss = missing.map((e) => e.toString()).toSet();
    final known = _items.map((e) => e[0]).toSet();
    final rows = <List<String>>[
      ..._items.where((e) => !['email', 'password'].contains(e[0]) || miss.contains(e[0])),
      ...miss.where((k) => !known.contains(k)).map((k) => [k, k, '']),
    ];
    return Scaffold(
      appBar: AppBar(title: const Text('اكتمال الملف')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Row(children: [
          Expanded(child: Text(pct >= 100 ? 'ملفك مكتمل 🎉' : 'اكتمل $pct% من ملفك', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
          Text('$pct%', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: pct >= 100 ? C.green : C.blue)),
        ]),
        const SizedBox(height: 8),
        ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: pct / 100, minHeight: 8, color: pct >= 100 ? C.green : C.blue, backgroundColor: C.hair)),
        const SizedBox(height: 6),
        Text(pct >= 100 ? 'الملفات المكتملة تظهر أعلى في القوائم.' : 'أكمل الناقص لتظهر في أعلى الاقتراحات وتنال علامة التوثيق.', style: const TextStyle(fontSize: 12.5, color: C.mute)),
        const SizedBox(height: 14),
        for (final r in rows) _row(context, r, !miss.contains(r[0])),
      ]),
    );
  }

  Widget _row(BuildContext context, List<String> r, bool done) {
    final col = done ? C.green : const Color(0xFFE08A00);
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(color: col.withOpacity(.08), borderRadius: BorderRadius.circular(14), border: Border.all(color: col.withOpacity(.35))),
      child: Row(children: [
        Icon(done ? Icons.check_circle_rounded : Icons.error_outline_rounded, color: col, size: 20),
        const SizedBox(width: 8),
        Expanded(child: Text(r[1] + (r[2].isEmpty ? '' : '  (${r[2]})'), style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: done ? C.green : C.ink))),
        if (!done)
          SizedBox(
            height: 28,
            child: FilledButton(
              style: FilledButton.styleFrom(backgroundColor: col, padding: const EdgeInsets.symmetric(horizontal: 12), minimumSize: const Size(0, 28), textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
              onPressed: () async {
                await openEditProfile(context);
                if (context.mounted) Navigator.pop(context, true);
              },
              child: const Text('تعديل'),
            ),
          ),
      ]),
    );
  }
}
