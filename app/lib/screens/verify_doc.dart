import 'dart:convert';
import 'package:flutter/material.dart';
import '../prefs.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker/image_picker.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'app_drawer.dart';

/// توثيق الحساب: يرفع مقدم الخدمة صورة وثيقة واحدة، وتُحذف فور قرار الإدارة.
class VerifyDocScreen extends StatefulWidget {
  const VerifyDocScreen({super.key});
  @override
  State<VerifyDocScreen> createState() => _VerifyDocScreenState();
}

class _VerifyDocScreenState extends State<VerifyDocScreen> {
  static const _types = {'national_id': 'الرقم الوطني', 'passport': 'جواز سفر', 'license': 'رخصة قيادة', 'birth_cert': 'شهادة ميلاد'};
  String? _gs;
  String _type = 'national_id';
  String? _data;
  bool _busy = false, _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final m = await Api.rpc('provider_self', {'p_id': Store.pid, 'p_token': Store.token});
      if (mounted && m is Map) setState(() => _gs = (m['gray_status'] ?? '').toString());
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _pick() async {
    try {
      final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1600, imageQuality: 90);
      if (x == null) return;
      final dec = img.decodeImage(await x.readAsBytes());
      if (dec == null) return;
      var small = dec.width > 1280 ? img.copyResize(dec, width: 1280) : dec;
      var q = 80;
      var s = 'data:image/jpeg;base64,${base64Encode(img.encodeJpg(small, quality: q))}';
      while (s.length > 850000 && q > 30) {
        q -= 10;
        s = 'data:image/jpeg;base64,${base64Encode(img.encodeJpg(small, quality: q))}';
      }
      if (s.length > 850000) return toast(context, 'الصورة كبيرة جدًا، اختر صورة أخرى');
      if (mounted) setState(() => _data = s);
    } catch (_) {
      if (mounted) toast(context, 'تعذّر اختيار الصورة');
    }
  }

  Future<void> _send() async {
    if (_data == null) return;
    setState(() => _busy = true);
    try {
      await Api.rpc('provider_submit_verify_doc', {'p_id': Store.pid, 'p_token': Store.token, 'p_type': _type, 'p_img': _data});
      if (mounted) {
        toast(context, 'وصلت الوثيقة وتنتظر المراجعة');
        setState(() {
          _gs = 'doc_sent';
          _data = null;
        });
      }
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _busy = false);
  }

  Widget _note(Color c, String t) => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: c.withOpacity(.10), borderRadius: BorderRadius.circular(12), border: Border.all(color: c.withOpacity(.4))),
        child: Text(t, style: TextStyle(color: c, fontWeight: FontWeight.w700, height: 1.5)),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: bar('الحصول على شارة التوثيق', menu: false),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(padding: const EdgeInsets.all(20), children: [
              if (_gs == 'doc_sent') _note(C.blue, 'وثيقتك وصلت وتنتظر مراجعة الإدارة. تصلك النتيجة في صندوق الرسائل.'),
              if (_gs == 'approved') _note(C.green, 'حسابك موثّق ✓'),
              if (_gs != 'doc_requested' && _gs != 'doc_sent' && _gs != 'approved') _note(C.blue, 'لا يوجد طلب توثيق حاليًا. أكمل ملفك 100% وستطلب الإدارة وثيقتك.'),
              if (_gs == 'doc_requested') ...[
                const Text('اختر نوع الوثيقة ثم ارفع صورة واحدة واضحة. تُحذف الصورة بشكل فوري بعد المراجعة، والهدف منها حماية مستخدمي التطبيق من المحتالين.', style: TextStyle(height: 1.6)),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _type,
                  decoration: const InputDecoration(labelText: 'نوع الوثيقة'),
                  items: [for (final e in _types.entries) DropdownMenuItem(value: e.key, child: Text(e.value))],
                  onChanged: (v) => setState(() => _type = v ?? _type),
                ),
                const SizedBox(height: 12),
                if (_data != null) ClipRRect(borderRadius: BorderRadius.circular(10), child: Reinvert(child: Image.memory(base64Decode(_data!.split(',').last)))),
                const SizedBox(height: 8),
                OutlinedButton.icon(onPressed: _busy ? null : _pick, icon: const Icon(Icons.image_rounded), label: Text(_data == null ? 'اختيار صورة الوثيقة' : 'تغيير الصورة')),
                const SizedBox(height: 8),
                FilledButton(onPressed: (_busy || _data == null) ? null : _send, child: Text(_busy ? 'جارٍ الإرسال…' : 'إرسال للمراجعة')),
              ],
            ]),
    );
  }
}
