import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import '../prefs.dart';
import '../widgets.dart' show openUrl, openSocial, authFx, Avatar, TierBadge, shortName;
import '../core.dart';
import '../push.dart';
import '../theme.dart';
import '../prefs.dart';
import 'requests.dart';
import 'login.dart';
import 'register.dart';
import 'dashboard.dart';
import 'my_profile.dart';
import 'about.dart';
import 'report_issue.dart';
import 'location.dart';
import 'notifications.dart';
import 'store_dialog.dart';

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

/// جرس الرسائل لمقدم الخدمة المسجّل، وعليه عدّاد أحمر للرسائل غير المقروءة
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

/// بطاقة مقدم الخدمة في رأس القائمة: الصورة والاسم والشارة والمشاهدات وحالة التوفر (للعرض فقط، التعديل من «ملفي»)
class _ProvCard extends StatefulWidget {
  const _ProvCard();
  @override
  State<_ProvCard> createState() => _ProvCardState();
}

class _ProvCardState extends State<_ProvCard> {
  static Map? _cache;
  Map? _me;
  @override
  void initState() {
    super.initState();
    _me = _cache;
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await Api.rpc('provider_self', {'p_id': Store.pid, 'p_token': Store.token});
      if (r is Map) {
        _cache = r;
        if (mounted) setState(() => _me = r);
      }
    } catch (_) {}
  }

  Widget _chip(IconData ic, String t, {Color? dot}) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
        decoration: BoxDecoration(color: Colors.white.withOpacity(.18), borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (dot != null) Container(width: 8, height: 8, margin: const EdgeInsetsDirectional.only(end: 6), decoration: BoxDecoration(color: dot, shape: BoxShape.circle)) else ...[Icon(ic, size: 14, color: Colors.white), const SizedBox(width: 5)],
          Text(t, style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w600)),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    final me = _me ?? const {};
    final name = (me['name'] ?? Store.meName).toString();
    final photo = (me['photo'] ?? Store.mePhoto).toString();
    final avail = me['available'] == true;
    final views = ((me['views'] ?? 0) as num).toInt();
    final svc = (me['services'] as List?) ?? const [];
    final sub = svc.isEmpty ? 'مقدم خدمة' : svc.take(2).map((e) => Meta.serviceName(e.toString())).join('، ');
    return Material(
      color: Colors.white.withOpacity(.16),
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () {
          Navigator.pop(context);
          openPage('MyProfileScreen', () => const MyProfileScreen());
        },
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Avatar(photo: photo.isEmpty ? null : photo, name: name, size: 54),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(name.isEmpty ? 'حسابي' : shortName(name), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16))),
                  const SizedBox(width: 5),
                  TierBadge(p: me, size: 19),
                ]),
                const SizedBox(height: 2),
                Text(sub, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white70, fontSize: 12)),
              ])),
              const Icon(Icons.chevron_left_rounded, color: Colors.white70),
            ]),
            const SizedBox(height: 10),
            Wrap(spacing: 8, runSpacing: 6, children: [
              _chip(Icons.visibility_outlined, views > 0 ? '$views مشاهدة · 30 يوم' : 'لا مشاهدات بعد'),
              _chip(Icons.circle, avail ? 'متاح الآن' : 'غير متاح الآن', dot: avail ? const Color(0xFF4ADE80) : Colors.white54),
            ]),
          ]),
        ),
      ),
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
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
      child: Material(
        color: on ? const Color(0xFFE3F0FD) : Colors.transparent,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap ?? () => _go(context, key, build ?? () => const SizedBox()),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
            child: Row(children: [
              Container(
                width: 36, height: 36,
                decoration: BoxDecoration(color: on ? C.blue : const Color(0xFFEAF1FB), borderRadius: BorderRadius.circular(11)),
                child: Icon(icon, size: 20, color: on ? Colors.white : C.blue),
              ),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text(title, style: TextStyle(fontSize: 14.5, fontWeight: on ? FontWeight.w800 : FontWeight.w600, color: on ? C.blue : C.ink)),
                if (subtitle != null) Text(subtitle, style: const TextStyle(fontSize: 11, color: C.mute)),
              ])),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _cap(String t) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 4),
        child: Text(t, style: const TextStyle(fontSize: 11.5, color: C.mute, fontWeight: FontWeight.w700, letterSpacing: .3)),
      );

  Widget _header(BuildContext context) {
    final top = MediaQueryData.fromView(View.of(context)).padding.top;
    final name = Store.aName.isNotEmpty ? Store.aName : (Store.meName.isNotEmpty ? Store.meName : '');
    return Container(
      padding: EdgeInsets.fromLTRB(16, top + 14, 10, 16),
      decoration: const BoxDecoration(gradient: LinearGradient(colors: [C.navy, C.blue], begin: Alignment.topRight, end: Alignment.bottomLeft)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(padding: const EdgeInsets.all(3), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)), child: ClipRRect(borderRadius: BorderRadius.circular(11), child: Reinvert(child: Image.asset('assets/icon.png', width: 40, height: 40)))),
          const SizedBox(width: 10),
          const Expanded(child: Text('ساهلة', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white))),
          IconButton(icon: const Icon(Icons.close_rounded, color: Colors.white), tooltip: 'إغلاق', onPressed: () => Navigator.pop(context)),
        ]),
        const SizedBox(height: 6),
        const Text('خدمتك أسهل وأقرب', style: TextStyle(color: Colors.white70, fontSize: 12.5)),
        const SizedBox(height: 12),
        if (Store.loggedIn)
          const _ProvCard()
        else if (Store.hasAccount)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(color: Colors.white.withOpacity(.16), borderRadius: BorderRadius.circular(14)),
            child: Row(children: [
              CircleAvatar(radius: 18, backgroundColor: Colors.white, child: Text(name.isEmpty ? '👤' : name.characters.first, style: const TextStyle(color: C.blue, fontWeight: FontWeight.w800, fontSize: 16))),
              const SizedBox(width: 10),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(name.isEmpty ? 'حسابي' : name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                Text(Store.loggedIn ? 'مقدم خدمة' : 'زبون', style: const TextStyle(color: Colors.white70, fontSize: 11.5)),
              ])),
            ]),
          )
        else
          const Text('اطلب الخدمة من أقرب مقدم خدمة ليك', style: TextStyle(color: Colors.white70, fontSize: 12.5)),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: SafeArea(
        top: false,
        child: Column(children: [
          _header(context),
          Expanded(child: ListView(padding: const EdgeInsets.only(bottom: 8), children: [
          _cap('التصفح'),
          _item(context, 'home', Icons.home_rounded, 'الرئيسية'),
          _item(context, 'requests', Icons.history_rounded, 'طلباتي', build: () => const RequestsScreen()),
          if (!Store.hasAccount) ...[
            _cap('حسابي'),
            _item(context, 'login', Icons.login_rounded, 'تسجيل الدخول', build: () => const LoginScreen()),
          ],
          _cap('أنا مقدم خدمة'),
          if (Store.loggedIn)
            ...[
              _item(context, 'dash', Icons.dashboard_rounded, 'لوحة الخدمات', build: () => const DashboardScreen()),
              _item(context, 'me', Icons.person_rounded, 'ملفي', build: () => const MyProfileScreen()),
            ]
          else
            _item(context, 'register', Icons.app_registration_rounded, Store.aid != null ? 'التسجيل كمقدم خدمة' : 'إنشاء حساب', subtitle: 'اعرض خدمتك حسب المهارات العندك', build: () => const RegisterScreen()),
          _cap('المساعدة'),
          _item(context, 'about', Icons.info_outline_rounded, 'عن التطبيق والدعم', build: () => const AboutScreen()),
          _item(context, 'report', Icons.flag_outlined, 'الإبلاغ عن مشكلة', build: () => const ReportIssueScreen()),
          if (kIsWeb && StoreDialog.url.isNotEmpty)
            ListTile(leading: const Icon(Icons.download_rounded, color: C.blue), title: const Text('حمّل التطبيق', style: TextStyle(fontWeight: FontWeight.w600)), onTap: () { Navigator.pop(context); StoreDialog.show(); }),
          _cap('الإعدادات'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: ValueListenableBuilder<String>(
              valueListenable: AppPrefs.theme,
              builder: (_, t, __) => SegmentedButton<String>(
                showSelectedIcon: false,
                segments: const [ButtonSegment(value: 'light', label: Text('عادي')), ButtonSegment(value: 'dark', label: Text('ليلي'))],
                selected: {t},
                onSelectionChanged: (v) => AppPrefs.setTheme(v.first),
              ),
            ),
          ),
          ValueListenableBuilder<bool>(
            valueListenable: AppPrefs.guideOn,
            builder: (_, on, __) => SwitchListTile(
              title: const Text('🤖 الروبوت المساعد العائم', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14.5)),
              value: on,
              onChanged: AppPrefs.setGuide,
            ),
          ),
          const SizedBox(height: 10),
          const _Socials(),
          const _DoneCounter(),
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
                authFx(login: false);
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
  static String _u(String k) {
    final v = (Meta.cfg['soc_$k'] ?? '').toString().replaceFirst('@', '');
    return RegExp(r'^[A-Za-z0-9._]{1,40}$').hasMatch(v) ? v : 'SanayeiSD';
  }

  Widget _btn(String label, Widget icon, String url, {String? app, Color? color, Gradient? gradient}) => InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => openSocial(url, app),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 6),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Reinvert(
              child: Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(color: color, gradient: gradient, shape: BoxShape.circle, boxShadow: [BoxShadow(color: (color ?? const Color(0xFFE4405F)).withOpacity(.30), blurRadius: 8, offset: const Offset(0, 3))]),
                child: Center(child: icon),
              ),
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
        const Text('تابعنا على مواقع التواصل', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5, color: C.mute)),
        const SizedBox(height: 8),
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          _btn('فيسبوك', const Text('f', style: TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w900, height: 1.05)), 'https://www.facebook.com/${_u('fb')}', app: 'fb://facewebmodal/f?href=https://www.facebook.com/${_u('fb')}', color: const Color(0xFF1877F2)),
          _btn('إنستغرام', const CustomPaint(size: Size(24, 24), painter: _GlyphPainter('ig')), 'https://www.instagram.com/${_u('ig')}', app: 'instagram://user?username=${_u('ig')}',
              gradient: const LinearGradient(begin: Alignment.bottomLeft, end: Alignment.topRight, colors: [Color(0xFFFEDA75), Color(0xFFFA7E1E), Color(0xFFD62976), Color(0xFF962FBF), Color(0xFF4F5BD5)])),
          _btn('تيك توك', const Icon(Icons.music_note_rounded, color: Colors.white, size: 25), 'https://www.tiktok.com/@${_u('tt')}', color: const Color(0xFF111111)),
          _btn('X', const CustomPaint(size: Size(22, 22), painter: _GlyphPainter('x')), 'https://x.com/${_u('x')}', app: 'twitter://user?screen_name=${_u('x')}', color: const Color(0xFF111111)),
        ]),
        const SizedBox(height: 6),
        InkWell(
          onTap: () => openSocial('https://saqapp.net/sahla', null),
          borderRadius: BorderRadius.circular(8),
          child: const Padding(padding: EdgeInsets.symmetric(horizontal: 10, vertical: 4), child: Text('موقع ساهلة', style: TextStyle(color: C.blue, fontWeight: FontWeight.w800, fontSize: 13.5))),
        ),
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


/// عدد الخدمات المنفذة فعليًا عبر المنصة (يظهر فقط إن فعّلته الإدارة من لوحة التحكم؛ والرقم حقيقي دائمًا)
class _DoneCounter extends StatelessWidget {
  const _DoneCounter();
  @override
  Widget build(BuildContext context) {
    final on = Meta.cfg['show_done_count'] == true;
    final n = ((Meta.cfg['done_count'] ?? 0) as num).toInt();
    if (!on || n <= 0) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(color: C.green.withOpacity(.08), borderRadius: BorderRadius.circular(14), border: Border.all(color: C.green.withOpacity(.28))),
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Icon(Icons.verified_rounded, color: C.green, size: 20),
          const SizedBox(width: 8),
          Flexible(child: Text('$n خدمة نُفّذت عبر ساهلة', textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF14724A), fontWeight: FontWeight.w800, fontSize: 13))),
        ]),
      ),
    );
  }
}
