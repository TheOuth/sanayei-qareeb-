import 'package:flutter/material.dart';
import '../guide.dart';
import 'app_drawer.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';

/// نموذج طلب تغيير الاسم: الاسم الجديد + سبب الطلب. يصل للإدارة وترد خلال 24 ساعة.
class NameChangeScreen extends StatefulWidget {
  final String currentName;
  const NameChangeScreen({super.key, required this.currentName});
  @override
  State<NameChangeScreen> createState() => _NameChangeScreenState();
}

class _NameChangeScreenState extends State<NameChangeScreen> {
  final _name = TextEditingController(), _why = TextEditingController();
  bool _busy = false, _loading = true;
  Map? _last;

  @override
  void initState() {
    super.initState();
    _loadLast();
  }

  Future<void> _loadLast() async {
    try {
      final r = await Api.rpc('my_name_change', {'p_id': Store.pid, 'p_token': Store.token});
      if (mounted) setState(() => _last = (r is Map) ? r : null);
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _send() async {
    final n = _name.text.trim();
    final w = _why.text.trim();
    if (!isFullName(n)) return toast(context, 'اكتب الاسم الجديد رباعيًا كاملًا (أربع كلمات)');
    if (n == widget.currentName.trim()) return toast(context, 'الاسم الجديد مطابق لاسمك الحالي');
    if (w.length < 5) return toast(context, 'اشرح سبب طلب التغيير');
    setState(() => _busy = true);
    try {
      await Api.rpc('request_name_change', {'p_id': Store.pid, 'p_token': Store.token, 'p_new_name': n, 'p_reason': w});
      if (!mounted) return;
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          icon: const Icon(Icons.check_circle_rounded, color: C.green, size: 44),
          title: const Text('تم إرسال النموذج بنجاح'),
          content: const Text('سيتم الرد عليك في غضون 24 ساعة، وتصلك النتيجة في صندوق الرسائل.'),
          actions: [FilledButton(onPressed: () => Navigator.pop(ctx), child: const Text('حسنًا'))],
        ),
      );
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _busy = false);
  }

  Widget _statusCard(Map m) {
    final st = (m['status'] ?? '').toString();
    final note = (m['admin_note'] ?? '').toString();
    final (Color c, IconData i, String t) = switch (st) {
      'pending' => (C.blue, Icons.hourglass_top_rounded, 'طلبك لتغيير الاسم إلى «${m['new_name']}» قيد المراجعة. سيتم الرد عليك في غضون 24 ساعة.'),
      'accepted' => (C.green, Icons.check_circle_rounded, 'تم قبول آخر طلب لتغيير اسمك إلى «${m['new_name']}».'),
      _ => (C.red, Icons.cancel_rounded, 'لم يُقبل آخر طلب لتغيير الاسم إلى «${m['new_name']}».'),
    };
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: c.withOpacity(.10), borderRadius: BorderRadius.circular(12), border: Border.all(color: c.withOpacity(.4))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(i, color: c, size: 22),
        const SizedBox(width: 8),
        Expanded(child: Text(note.isEmpty ? t : '$t\n$note', style: TextStyle(color: c, fontWeight: FontWeight.w700, height: 1.5))),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pending = _last != null && _last!['status'] == 'pending';
    return Scaffold(
      floatingActionButton: const GuideFab('طلب تغيير الاسم'), floatingActionButtonLocation: GuideFab.loc, appBar: bar('طلب تغيير الاسم', menu: false),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(padding: const EdgeInsets.all(20), children: [
              if (_last != null) _statusCard(_last!),
              Text('اسمك الحالي: ${widget.currentName}', style: const TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              TextField(controller: _name, enabled: !pending, textInputAction: TextInputAction.next, decoration: const InputDecoration(labelText: 'الاسم الجديد (رباعي)')),
              const SizedBox(height: 10),
              TextField(controller: _why, enabled: !pending, maxLines: 4, maxLength: 500, decoration: const InputDecoration(labelText: 'سبب طلب التغيير', alignLabelWithHint: true)),
              const SizedBox(height: 10),
              FilledButton(onPressed: (_busy || pending) ? null : _send, child: Text(_busy ? 'جارٍ الإرسال…' : (pending ? 'يوجد طلب قيد المراجعة' : 'إرسال'))),
            ]),
    );
  }
}
