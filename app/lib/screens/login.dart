import 'package:flutter/material.dart';
import 'app_drawer.dart';
import '../core.dart';
import '../widgets.dart';
import '../mascot.dart';
import 'register.dart';
import 'dashboard.dart';
import 'forgot.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _ph = TextEditingController();
  final _pw = TextEditingController();
  final _id = TextEditingController();
  final _mc = MascotController();
  bool _busy = false, _show = false, _byPhone = true;

  @override
  void initState() {
    super.initState();
    final lp = Store.lastPhone;
    if (lp.isNotEmpty) _ph.text = phoneBody(lp);
    _ph.addListener(() => _mc.typing(_ph.text));
    _id.addListener(() => _mc.typing(_id.text));
  }

  Future<void> _go() async {
    String ph;
    if (_byPhone) {
      ph = normalizePhone('0${_ph.text}');
      if (ph.isEmpty) return toast(context, 'اكتب رقم هاتفك: 9 أرقام تبدأ بـ 9 أو 1 (بدون صفر)');
    } else {
      ph = _id.text.trim();
      if (ph.length < 3) return toast(context, 'اكتب اسم المستخدم أو البريد الإلكتروني');
    }
    if (_pw.text.isEmpty) return toast(context, 'اكتب كلمة السر');
    setState(() => _busy = true);
    try {
      final r = await Api.rpc('account_login', {'p_login': ph, 'p_password': _pw.text, 'p_anon': Store.anon});
      if (r['ok'] == true) {
        if (_byPhone) await Store.setLastPhone(localPhone(ph));
        await Store.signInAccount(r);
        Store.refreshMe();
        if (!mounted) return;
        _mc.happy();
        await Future.delayed(const Duration(milliseconds: 700));
        if (!mounted) return;
        Navigator.of(context).popUntil((r) => r.isFirst);
        Store.runAfterAuth();
        var banned = false;
        if (Store.loggedIn) try {
          final me = await Api.rpc('provider_self', {'p_id': Store.pid, 'p_token': Store.token});
          banned = me is Map && me['status'] == 'banned';
        } catch (_) {}
        if (banned) {
          openPage('DashboardScreen', () => const DashboardScreen());
        } else {
          authFx(login: true, name: Store.meName);
        }
      } else {
        final e = (r['error'] ?? 'invalid').toString();
        final em = e == 'invalid' ? (_byPhone ? 'الرقم أو كلمة السر غير صحيحة' : 'البيانات أو كلمة السر غير صحيحة') : errMsg(e);
        _mc.oops('$em 🤔');
        toast(context, em);
      }
    } catch (e) {
      if (mounted) {
        _mc.oops(errMsg(e));
        toast(context, errMsg(e));
      }
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: const AppDrawer(current: 'login'),
      appBar: bar('تسجيل الدخول'),
      body: AutofillGroup(child: ListView(padding: const EdgeInsets.all(20), children: [
        Center(child: QareebMascot(controller: _mc, tips: const ['اكتب رقم هاتفك أو اسم المستخدم 📱', 'اضغط العين لتتأكد من كلمة السر 👁️', 'ما تشارك كلمة السر مع أحد، حتى معي 🙈', 'نسيتها؟ اضغط «نسيت كلمة السر» وأنا معاك', 'ما عندك حساب؟ اضغط «إنشاء حساب جديد» 💪'])),
        const SizedBox(height: 4),
        if (_byPhone)
          Focus(onFocusChange: _mc.phoneFocus, child: PhoneField(controller: _ph, label: 'رقم الهاتف', autofill: const [AutofillHints.username, AutofillHints.telephoneNumber], action: TextInputAction.next))
        else
          Focus(onFocusChange: _mc.phoneFocus, child: TextField(controller: _id, keyboardType: TextInputType.emailAddress, textDirection: TextDirection.ltr, autofillHints: const [AutofillHints.username, AutofillHints.email], textInputAction: TextInputAction.next, decoration: const InputDecoration(labelText: 'اسم المستخدم أو البريد الإلكتروني', hintText: 'username أو name@mail.com'))),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: TextButton(onPressed: () => setState(() => _byPhone = !_byPhone), child: Text(_byPhone ? 'الدخول باسم المستخدم أو البريد الإلكتروني' : 'الدخول برقم الهاتف')),
        ),
        const SizedBox(height: 4),
        Focus(onFocusChange: (f) => _mc.passFocus(f, _show), child: MascotShake(controller: _mc, child: TextField(
          controller: _pw,
          obscureText: !_show,
          autofillHints: const [AutofillHints.password],
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _busy ? null : _go(),
          decoration: InputDecoration(labelText: 'كلمة السر', suffixIcon: IconButton(icon: Icon(_show ? Icons.visibility_off : Icons.visibility), onPressed: () {
            setState(() => _show = !_show);
            _mc.eyeToggle(_show);
          })),
        ))),
        const SizedBox(height: 18),
        FilledButton(onPressed: _busy ? null : _go, child: Text(_busy ? 'جارٍ الدخول…' : 'دخول')),
        const SizedBox(height: 10),
        OutlinedButton(onPressed: () => Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const RegisterScreen())), child: const Text('ما عندي حساب؟ إنشاء حساب جديد')),
        const SizedBox(height: 10),
        TextButton(
          onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ForgotPasswordScreen(initial: _byPhone ? (_ph.text.trim().isEmpty ? '' : '0${_ph.text.trim()}') : _id.text.trim()))),
          child: const Text('نسيت كلمة السر؟'),
        ),
      ])),
    );
  }
}
