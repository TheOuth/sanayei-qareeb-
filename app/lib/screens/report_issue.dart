import 'package:flutter/material.dart';
import '../guide.dart';
import 'app_drawer.dart';
import 'login.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';

/// صفحة الإبلاغ عن مشكلة: لأصحاب الحسابات فقط، وكل الحقول إجبارية
class ReportIssueScreen extends StatefulWidget {
  const ReportIssueScreen({super.key});
  @override
  State<ReportIssueScreen> createState() => _ReportIssueScreenState();
}

class _ReportIssueScreenState extends State<ReportIssueScreen> {
  static const kinds = ['مشكلة في التطبيق', 'الإبلاغ عن مستخدم', 'الإبلاغ عن ثغرة أو عطل', 'مشكلة في حسابي', 'مشكلة في طلب أو خدمة', 'اقتراح أو ملاحظة', 'أخرى'];
  String? _kind;
  final _url = TextEditingController(), _desc = TextEditingController(), _mail = TextEditingController();
  bool _busy = false, _done = false, _tried = false;

  @override
  void dispose() {
    Store.afterAuth = null;
    _url.dispose(); _desc.dispose(); _mail.dispose();
    super.dispose();
  }

  bool get _okMail => RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(_mail.text.trim());
  bool get _isUser => _kind == 'الإبلاغ عن مستخدم';
  static final _linkRe = RegExp(r'^(https?://)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}/\S+', caseSensitive: false);
  bool get _okWhere => _url.text.trim().length >= 3 && (!_isUser || _linkRe.hasMatch(_url.text.trim()));
  static const places = ['الصفحة الرئيسية', 'لوحة الخدمات', 'ملفي', 'طلباتي', 'الإشعارات', 'تسجيل الدخول', 'إنشاء حساب', 'صفحة مقدم خدمة'];
  bool get _valid => _kind != null && _okWhere && _desc.text.trim().length >= 10 && _okMail;

  Future<void> _send() async {
    setState(() => _tried = true);
    if (!_valid) return;
    setState(() => _busy = true);
    try {
      final id = await Api.rpc('submit_issue', {
        'p_acc': Store.aid, 'p_acc_token': Store.atoken, 'p_pid': Store.pid, 'p_ptoken': Store.token,
        'p_kind': _kind, 'p_url': _url.text.trim(), 'p_desc': _desc.text.trim(), 'p_email': _mail.text.trim(),
      });
      // بريد التأكيد: إن تعثّر لا يمنع نجاح البلاغ
      try {
        await callFunction('send-issue-mail', {'issue': id.toString(), 'acc': Store.aid, 'acc_token': Store.atoken, 'pid': Store.pid, 'ptoken': Store.token});
      } catch (_) {}
      if (mounted) setState(() => _done = true);
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _busy = false);
  }

  void _login() {
    Store.afterAuth = () => openPage('ReportIssueScreen', () => const ReportIssueScreen());
    Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  Widget _need() => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(width: 84, height: 84, decoration: const BoxDecoration(color: Color(0xFFE3F0FD), shape: BoxShape.circle), child: const Icon(Icons.lock_outline_rounded, size: 40, color: C.blue)),
            const SizedBox(height: 16),
            const Text('سجّل الدخول للإبلاغ', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            const Text('نحتاج حسابك حتى نتابع بلاغك ونرد عليك. سجّل الدخول أو أنشئ حسابًا ثم ارجع هنا.', textAlign: TextAlign.center, style: TextStyle(color: C.mute, height: 1.6)),
            const SizedBox(height: 20),
            FilledButton.icon(style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), onPressed: _login, icon: const Icon(Icons.login_rounded), label: const Text('تسجيل الدخول / إنشاء حساب')),
          ]),
        ),
      );

  Widget _success() => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(
              width: 112, height: 112,
              decoration: BoxDecoration(color: const Color(0xFFE6F6EE), shape: BoxShape.circle, boxShadow: [BoxShadow(color: C.green.withOpacity(.25), blurRadius: 24, spreadRadius: 2)]),
              child: const Icon(Icons.check_circle_rounded, size: 76, color: C.green),
            ),
            const SizedBox(height: 22),
            const Text('تم استلام طلبك', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            const Text('راجع بريدك الإلكتروني لمتابعة تطور البلاغ', textAlign: TextAlign.center, style: TextStyle(color: C.mute, height: 1.6, fontSize: 15)),
            const SpamTip(),
          ]),
        ),
      );

  InputDecoration _dec(String label, {String? hint, bool bad = false}) => InputDecoration(labelText: label, hintText: hint, errorText: bad ? 'هذا الحقل مطلوب' : null, border: const OutlineInputBorder());

  Widget _form() => ListView(padding: const EdgeInsets.all(16), children: [
        const Text('كل الحقول مطلوبة', style: TextStyle(color: C.mute)),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          value: _kind,
          isExpanded: true,
          decoration: _dec('نوع البلاغ', bad: _tried && _kind == null),
          items: [for (final k in kinds) DropdownMenuItem(value: k, child: Text(k))],
          onChanged: (v) => setState(() => _kind = v),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _url,
          textDirection: _isUser ? TextDirection.ltr : null,
          keyboardType: _isUser ? TextInputType.url : TextInputType.text,
          onChanged: (_) => setState(() {}),
          decoration: InputDecoration(
            labelText: 'مكان المشكلة',
            hintText: _isUser ? 'الصق رابط صفحة المستخدم' : 'مثال: الصفحة الرئيسية، لوحة الخدمات...',
            helperText: _isUser ? 'افتح صفحة المستخدم وانسخ رابطها (مثل saqapp.net/garib/اسم_المستخدم)' : 'اكتب أين ظهرت المشكلة أو اختر من الاقتراحات',
            helperMaxLines: 2,
            errorText: _tried && !_okWhere ? (_isUser ? 'ضع رابط صفحة المستخدم' : 'هذا الحقل مطلوب') : null,
            border: const OutlineInputBorder(),
          ),
        ),
        if (!_isUser) ...[
          const SizedBox(height: 8),
          Wrap(spacing: 6, runSpacing: 4, children: [
            for (final t in places) ActionChip(label: Text(t, style: const TextStyle(fontSize: 12)), onPressed: () => setState(() => _url.text = t)),
          ]),
        ],
        const SizedBox(height: 14),
        TextField(controller: _desc, maxLines: 6, maxLength: 2000, onChanged: (_) => setState(() {}), decoration: _dec('وصف المشكلة', hint: 'اشرح ما حدث بالتفصيل (10 أحرف على الأقل)', bad: _tried && _desc.text.trim().length < 10)),
        const SizedBox(height: 6),
        TextField(controller: _mail, textDirection: TextDirection.ltr, keyboardType: TextInputType.emailAddress, onChanged: (_) => setState(() {}), decoration: _dec('البريد الإلكتروني للتواصل', bad: _tried && !_okMail).copyWith(errorText: _tried && !_okMail ? 'اكتب بريدًا صحيحًا' : null)),
        const SizedBox(height: 18),
        FilledButton(style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: _busy ? null : _send, child: _busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : const Text('إرسال')),
      ]);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: const AppDrawer(current: 'report'),
      floatingActionButton: const GuideFab('الإبلاغ عن مشكلة'), floatingActionButtonLocation: GuideFab.loc, appBar: bar('الإبلاغ عن مشكلة'),
      body: _done ? _success() : (Store.hasAccount ? _form() : _need()),
    );
  }
}
