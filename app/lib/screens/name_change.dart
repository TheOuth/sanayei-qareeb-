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


/// طلب تغيير رقم الواتساب أو البريد الإلكتروني: يصل للإدارة وترد خلال 24 ساعة (مثل تغيير الاسم).
class ContactChangeScreen extends StatefulWidget {
  final String kind; // whatsapp | email
  final String current;
  const ContactChangeScreen({super.key, required this.kind, required this.current});
  @override
  State<ContactChangeScreen> createState() => _ContactChangeScreenState();
}

class _ContactChangeScreenState extends State<ContactChangeScreen> {
  final _val = TextEditingController(), _why = TextEditingController();
  bool _busy = false, _loading = true;
  Map? _last;
  bool get _wa => widget.kind == 'whatsapp';
  bool get _bd => widget.kind == 'birth';
  DateTime? _picked;
  String get _label => _wa ? 'رقم الواتساب' : (_bd ? 'تاريخ الميلاد' : 'البريد الإلكتروني');

  String _fmt(DateTime d) => '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  Future<void> _pick() async {
    final now = DateTime.now();
    final last = DateTime(now.year - 18, now.month, now.day);
    final d = await showDatePicker(context: context, initialDate: _picked ?? last, firstDate: DateTime(1930), lastDate: last, helpText: 'تاريخ الميلاد (18 سنة فأكثر)');
    if (d != null && mounted) setState(() => _picked = d);
  }

  @override
  void initState() {
    super.initState();
    _loadLast();
  }

  Future<void> _loadLast() async {
    try {
      final r = await Api.rpc('my_contact_changes', {'p_id': Store.pid, 'p_token': Store.token});
      if (mounted && r is List) {
        for (final x in r) {
          if (x is Map && x['kind'] == widget.kind) setState(() => _last = x);
        }
      }
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _send() async {
    var v = _val.text.trim();
    final w = _why.text.trim();
    if (_bd) {
      if (_picked == null) return toast(context, 'اختر تاريخ ميلادك الصحيح');
      v = _fmt(_picked!);
    } else if (_wa) {
      v = normalizePhone('0$v');
      if (v.isEmpty) return toast(context, 'رقم الواتساب غير صحيح. اكتب 9 أرقام تبدأ بـ 9 أو 1');
    } else {
      v = v.toLowerCase();
      if (!RegExp(r'^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$').hasMatch(v)) return toast(context, 'البريد الإلكتروني غير صحيح');
    }
    if (w.length < 5) return toast(context, 'اشرح سبب طلب التغيير');
    setState(() => _busy = true);
    try {
      await Api.rpc('request_contact_change', {'p_id': Store.pid, 'p_token': Store.token, 'p_kind': widget.kind, 'p_value': v, 'p_reason': w});
      if (!mounted) return;
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          icon: const Icon(Icons.check_circle_rounded, color: C.green, size: 44),
          title: const Text('تم إرسال الطلب بنجاح'),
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

  @override
  Widget build(BuildContext context) {
    final pending = _last != null && _last!['status'] == 'pending';
    final st = (_last?['status'] ?? '').toString();
    final c = st == 'pending' ? C.blue : (st == 'accepted' ? C.green : C.red);
    final msg = st == 'pending' ? 'طلبك لتغيير $_label إلى «${_last?['new_value']}» قيد المراجعة.' : (st == 'accepted' ? 'تم قبول آخر طلب لتغيير $_label.' : 'لم يُقبل آخر طلب لتغيير $_label.');
    final note = (_last?['admin_note'] ?? '').toString();
    return Scaffold(
      appBar: bar('طلب تغيير $_label', menu: false),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(padding: const EdgeInsets.all(20), children: [
              if (_last != null)
                Container(
                  margin: const EdgeInsets.only(bottom: 14),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: c.withOpacity(.10), borderRadius: BorderRadius.circular(12), border: Border.all(color: c.withOpacity(.4))),
                  child: Text(note.isEmpty ? msg : '$msg\n$note', style: TextStyle(color: c, fontWeight: FontWeight.w700, height: 1.5)),
                ),
              Text('$_label الحالي: ${widget.current.isEmpty ? 'غير مضاف' : widget.current}', textDirection: TextDirection.rtl, style: const TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              const Text('لحماية حسابك لا يُغيَّر إلا بعد مراجعة الإدارة.', style: TextStyle(color: C.mute, fontSize: 12.5)),
              const SizedBox(height: 12),
              if (_bd)
                OutlinedButton.icon(onPressed: pending ? null : _pick, icon: const Icon(Icons.cake_rounded, size: 18), label: Text(_picked == null ? 'اختر تاريخ الميلاد الجديد' : _fmt(_picked!)))
              else if (_wa)
                PhoneField(controller: _val, label: 'رقم الواتساب الجديد')
              else
                TextField(controller: _val, enabled: !pending, keyboardType: TextInputType.emailAddress, textDirection: TextDirection.ltr, decoration: const InputDecoration(labelText: 'البريد الإلكتروني الجديد')),
              const SizedBox(height: 10),
              TextField(controller: _why, enabled: !pending, maxLines: 3, maxLength: 500, decoration: const InputDecoration(labelText: 'سبب طلب التغيير', alignLabelWithHint: true)),
              const SizedBox(height: 10),
              FilledButton(onPressed: (_busy || pending) ? null : _send, child: Text(_busy ? 'جارٍ الإرسال…' : (pending ? 'يوجد طلب قيد المراجعة' : 'إرسال الطلب'))),
            ]),
    );
  }
}
