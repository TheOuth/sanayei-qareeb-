import 'package:flutter/material.dart';
import '../widgets.dart' show openUrl, openSocial;
import '../core.dart';
import '../push.dart';
import '../theme.dart';
import 'requests.dart';
import 'login.dart';
import 'register.dart';
import 'account.dart';
import 'dashboard.dart';
import 'my_profile.dart';
import 'about.dart';
import 'report_issue.dart';
import 'location.dart';
import 'notifications.dart';

/// زر القائمة (ثلاث خطوط) يفتح القائمة الجانبية للصفحة الحالية
class MenuBtn extends StatelessWidget {
  const MenuBtn({super.key});
  @override
  Widget build(BuildContext context) => Builder(
        builder: (c) => IconButton(icon: const Icon(Icons.menu_rounded, size: 28), onPressed: () => Scaffold.of(c).openDrawer()),
      );
}

/// شريط علوي موحّد: سهم رجوع + عنوان + زر القائمة
AppBar bar(String title, {List<Widget> actions = const [], bool menu = true, bool bell = true}) => AppBar(
      automaticallyImplyLeading: false,
      leading: const BackButton(),
      title: Text(title),
      actions: [...actions, if (bell) const BellBtn(), if (menu) const MenuBtn()],
    );

/// جرس الرسائل للصنايعي المسجّل، وعليه عدّاد أحمر للرسائل غير المقروءة
class BellBtn extends StatelessWidget {
  final bool light;
  const BellBtn({super.key, this.light = false});
  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<int>(
      valueListenable: Store.tick,
      builder: (_, __, ___) {
        if (!Store.loggedIn) return const SizedBox.shrink();
        return ValueListenableBuilder<int>(
          valueListenable: Store.unread,
          builder: (ctx, n, ___) => IconButton(
            tooltip: 'الرسائل',
            onPressed: () => openPage('NotificationsScreen', () => const NotificationsScreen()),
            icon: Stack(clipBehavior: Clip.none, children: [
              Icon(n > 0 ? Icons.mark_email_unread_rounded : Icons.mail_outline_rounded, size: 27, color: light ? Colors.white : null),
              if (n == 0)
                ValueListenableBuilder<bool>(
                  valueListenable: Push.allowed,
                  builder: (_, ok, __) => ok ? const SizedBox.shrink() : Positioned(top: -1, right: -1, child: Container(width: 11, height: 11, decoration: BoxDecoration(color: const Color(0xFFF59E0B), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 1.5)))),
                ),
              if (n > 0)
                Positioned(
                  top: -5, right: -5,
                  child: Container(
                    constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    decoration: BoxDecoration(color: C.red, borderRadius: BorderRadius.circular(9), border: Border.all(color: Colors.white, width: 1.5)),
                    alignment: Alignment.center,
                    child: Text(n > 99 ? '99+' : '$n', style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w700, height: 1.1)),
                  ),
                ),
            ]),
          ),
        );
      },
    );
  }
}

class AppDrawer extends StatelessWidget {
  /// home | requests | dash | login | register | about
  final String current;
  final Future<void> Function()? onLocation;
  /// عند الضغط على الصفحة الحالية: تحديثها فقط (بدل الرجوع)
  final Future<void> Function()? onRefresh;
  const AppDrawer({super.key, required this.current, this.onLocation, this.onRefresh});

  void _go(BuildContext context, String key, Widget Function() build) {
    Navigator.pop(context); // يغلق القائمة
    if (key == current) {
      // الصفحة الحالية: تحديث فقط ولا انتقال
      if (key == 'home') {
        onRefresh?.call();
      } else {
        Navigator.pushReplacement(context, PageRouteBuilder(pageBuilder: (_, __, ___) => build(), transitionDuration: Duration.zero, reverseTransitionDuration: Duration.zero));
      }
      return;
    }
    if (key == 'home') {
      Navigator.of(context).popUntil((r) => r.isFirst);
      return;
    }
    final route = MaterialPageRoute(builder: (_) => build());
    if (current == 'home') {
      Navigator.push(context, route);
    } else {
      Navigator.pushReplacement(context, route);
    }
  }

  Widget _item(BuildContext context, String key, IconData icon, String title, {Widget Function()? build, VoidCallback? onTap, String? subtitle}) {
    final on = key == current;
    return Container(
      decoration: BoxDecoration(
        color: on ? const Color(0xFFE3F0FD) : Colors.transparent,
        border: BorderDirectional(end: BorderSide(color: on ? C.blue : Colors.transparent, width: 5)),
      ),
      child: ListTile(
        leading: Icon(icon, color: on ? C.blue : C.mute),
        title: Text(title, style: TextStyle(fontWeight: on ? FontWeight.w700 : FontWeight.w500, color: on ? C.blue : C.ink)),
        subtitle: subtitle == null ? null : Text(subtitle, style: const TextStyle(fontSize: 11)),
        onTap: onTap ?? () => _go(context, key, build ?? () => const SizedBox()),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: SafeArea(
        child: Column(children: [
          Expanded(child: ListView(padding: EdgeInsets.zero, children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(children: [
              ClipRRect(borderRadius: BorderRadius.circular(12), child: Image.asset('assets/icon.png', width: 44, height: 44)),
              const SizedBox(width: 10),
              const Expanded(child: Text('صنايعي قريب', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
              IconButton(icon: const Icon(Icons.close_rounded), tooltip: 'إغلاق', onPressed: () => Navigator.pop(context)),
            ]),
          ),
          const Divider(height: 1),
          _item(context, 'home', Icons.home_rounded, 'الرئيسية'),
          _item(context, 'requests', Icons.history_rounded, 'طلباتي', build: () => const RequestsScreen()),
          _item(context, 'location', Icons.place_rounded, 'تغيير موقعي', onTap: () async {
            Navigator.pop(context);
            if (onLocation != null) {
              await onLocation!();
            } else {
              await Navigator.push(context, MaterialPageRoute(builder: (_) => const LocationScreen()));
            }
          }),
          const Divider(),
          if (!Store.hasAccount) ...[
            _item(context, 'login', Icons.login_rounded, 'تسجيل الدخول', build: () => const LoginScreen()),
            _item(context, 'signup', Icons.person_add_alt_1_rounded, 'إنشاء حساب', subtitle: 'احفظ طلباتك وتابعها من أي جهاز', build: () => const AccountRegisterScreen()),
            const Divider(),
          ] else if (Store.aName.isNotEmpty || Store.aid != null)
            Padding(padding: const EdgeInsets.fromLTRB(16, 6, 16, 6), child: Row(children: [
              const Icon(Icons.account_circle_rounded, color: C.blue),
              const SizedBox(width: 8),
              Expanded(child: Text(Store.aName.isNotEmpty ? Store.aName : 'حسابي', style: const TextStyle(fontWeight: FontWeight.w700))),
            ])),
          const Padding(padding: EdgeInsets.fromLTRB(16, 4, 16, 4), child: Text('أنا صنايعي', style: TextStyle(color: C.mute, fontWeight: FontWeight.w600))),
          if (Store.loggedIn)
            ...[
              _item(context, 'dash', Icons.dashboard_rounded, 'لوحة الخدمات', build: () => const DashboardScreen()),
              _item(context, 'me', Icons.person_rounded, 'ملفي', build: () => const MyProfileScreen()),
            ]
          else
            _item(context, 'register', Icons.app_registration_rounded, Store.aid != null ? 'التسجيل كصنايعي' : 'إنشاء حساب صنايعي', subtitle: 'اعرض خدمتك حسب المهارات العندك', build: () => const RegisterScreen()),
          const Divider(),
          _item(context, 'about', Icons.info_outline_rounded, 'عن التطبيق والدعم', build: () => const AboutScreen()),
          _item(context, 'report', Icons.flag_outlined, 'الإبلاغ عن مشكلة', build: () => const ReportIssueScreen()),
          const Divider(),
          const _Socials(),
          const SizedBox(height: 8),
        ])),
          if (Store.hasAccount) ...[
            const Divider(height: 1),
            ListTile(
              leading: const Icon(Icons.logout_rounded, color: C.red),
              title: const Text('تسجيل الخروج', style: TextStyle(color: C.red, fontWeight: FontWeight.w600)),
              onTap: () async {
                final nav = Navigator.of(context);
                final root = navKey.currentContext ?? context;
                nav.pop();
                final ok = await showDialog<bool>(
                  context: root,
                  builder: (dctx) => AlertDialog(
                    title: const Text('تسجيل الخروج'),
                    content: Text(Store.loggedIn ? 'إذا سجّلت الخروج فلن تصلك إشعارات الطلبات، ولن تعرف أن عميلًا طلب خدمتك، وسيضيع عليك العمل ويتأخر ردّك (وتنخفض نسبة سرعة الرد).\n\nالأفضل لك البقاء مسجّلًا. هل تريد الخروج فعلًا؟' : 'هل تريد تسجيل الخروج من حسابك؟', style: TextStyle(height: 1.6)),
                    actions: [
                      FilledButton(onPressed: () => Navigator.pop(dctx, false), child: const Text('البقاء مسجّلًا')),
                      TextButton(style: TextButton.styleFrom(foregroundColor: C.red), onPressed: () => Navigator.pop(dctx, true), child: const Text('خروج')),
                    ],
                  ),
                );
                if (ok != true) return;
                await Store.signOut();
                nav.popUntil((r) => r.isFirst);
              },
            ),
          ],
        ]),
      ),
    );
  }
}


/// حسابات التطبيق على مواقع التواصل (اسم المستخدم موحّد)
class _Socials extends StatelessWidget {
  const _Socials();
  static const user = 'SanayeiSD';

  Widget _btn(String label, Widget icon, String url, {String? app, Color? color, Gradient? gradient}) => InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => openSocial(url, app),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 6),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(
              width: 46,
              height: 46,
              decoration: BoxDecoration(color: color, gradient: gradient, shape: BoxShape.circle, boxShadow: [BoxShadow(color: (color ?? const Color(0xFFE4405F)).withOpacity(.30), blurRadius: 8, offset: const Offset(0, 3))]),
              child: Center(child: icon),
            ),
            const SizedBox(height: 5),
            Text(label, style: const TextStyle(fontSize: 11, color: C.mute, fontWeight: FontWeight.w600)),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 6),
      child: Column(children: [
        const Text('تابعنا على مواقع التواصل الاجتماعي', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
        const SizedBox(height: 10),
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          _btn('فيسبوك', const Text('f', style: TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w900, height: 1.05)), 'https://www.facebook.com/$user', app: 'fb://facewebmodal/f?href=https://www.facebook.com/$user', color: const Color(0xFF1877F2)),
          _btn('إنستغرام', const CustomPaint(size: Size(24, 24), painter: _GlyphPainter('ig')), 'https://www.instagram.com/$user', app: 'instagram://user?username=$user',
              gradient: const LinearGradient(begin: Alignment.bottomLeft, end: Alignment.topRight, colors: [Color(0xFFFEDA75), Color(0xFFFA7E1E), Color(0xFFD62976), Color(0xFF962FBF), Color(0xFF4F5BD5)])),
          _btn('تيك توك', const Icon(Icons.music_note_rounded, color: Colors.white, size: 25), 'https://www.tiktok.com/@$user', app: 'snssdk1233://user/profile/$user', color: const Color(0xFF111111)),
          _btn('X', const CustomPaint(size: Size(22, 22), painter: _GlyphPainter('x')), 'https://x.com/$user', app: 'twitter://user?screen_name=$user', color: const Color(0xFF111111)),
        ]),
        const SizedBox(height: 6),
        const Text('@$user', textDirection: TextDirection.ltr, style: TextStyle(color: C.blue, fontWeight: FontWeight.w700, fontSize: 13)),
      ]),
    );
  }
}

/// رسم بسيط لشعاري إنستغرام و X (لا توجد أيقونات ماركات في Material)
class _GlyphPainter extends CustomPainter {
  final String kind;
  const _GlyphPainter(this.kind);
  @override
  void paint(Canvas c, Size s) {
    final w = Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeCap = StrokeCap.round;
    if (kind == 'ig') {
      w.strokeWidth = 2.2;
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(1.2, 1.2, s.width - 2.4, s.height - 2.4), const Radius.circular(7)), w);
      c.drawCircle(Offset(s.width / 2, s.height / 2), s.width * .22, w);
      c.drawCircle(Offset(s.width * .76, s.height * .24), 1.3, Paint()..color = Colors.white);
    } else {
      w.strokeWidth = 3.0;
      c.drawLine(Offset(s.width * .1, s.height * .06), Offset(s.width * .9, s.height * .94), w);
      w.strokeWidth = 2.0;
      c.drawLine(Offset(s.width * .9, s.height * .06), Offset(s.width * .1, s.height * .94), w);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}
