import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'prefs.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:url_launcher/url_launcher.dart';
import 'core.dart';
import 'theme.dart';

/// الاسم الأول والثاني فقط (الكامل يظهر في ملف مقدم الخدمة)
String shortName(String n) {
  final parts = n.trim().split(RegExp(r'\s+'));
  return parts.take(2).join(' ');
}

/// الاسم الرباعي: أربع كلمات على الأقل
bool isFullName(String n) {
  final parts = n.trim().split(RegExp(r'\s+'));
  return parts.length >= 4 && parts.every((x) => x.length >= 2);
}

void toast(BuildContext c, String m) {
  ScaffoldMessenger.of(c)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(m), behavior: SnackBarBehavior.floating));
}

/// تنبيه الدخول/الخروج: لوحة عريضة في منتصف الشاشة، دائرة تحميل نصف ثانية ثم «تم بنجاح»
void authFx({required bool login, String? name}) {
  final overlay = navKey.currentState?.overlay;
  if (overlay == null) return;
  HapticFeedback.lightImpact();
  late OverlayEntry entry;
  entry = OverlayEntry(builder: (_) => _AuthFx(login: login, name: name, onDone: () => entry.remove()));
  overlay.insert(entry);
}

class _AuthFx extends StatefulWidget {
  final bool login;
  final String? name;
  final VoidCallback onDone;
  const _AuthFx({required this.login, this.name, required this.onDone});
  @override
  State<_AuthFx> createState() => _AuthFxState();
}

class _AuthFxState extends State<_AuthFx> {
  bool _done = false, _out = false;
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 500), () { if (mounted) { setState(() => _done = true); HapticFeedback.mediumImpact(); } });
    Future.delayed(const Duration(milliseconds: 2300), () { if (mounted) setState(() => _out = true); });
    Future.delayed(const Duration(milliseconds: 2600), () { if (mounted) widget.onDone(); });
  }

  @override
  Widget build(BuildContext context) {
    final col = widget.login ? C.green : C.blue;
    final first = (widget.name ?? '').trim().split(RegExp(r'\s+')).first;
    final text = _done
        ? (widget.login ? (first.isEmpty ? 'تم تسجيل الدخول بنجاح' : 'أهلًا $first، تم تسجيل الدخول بنجاح') : 'تم تسجيل الخروج بنجاح. نراك قريبًا')
        : (widget.login ? 'جارٍ تسجيل الدخول…' : 'جارٍ تسجيل الخروج…');
    return Positioned.fill(
      child: IgnorePointer(
        child: AnimatedOpacity(
          duration: const Duration(milliseconds: 250),
          opacity: _out ? 0 : 1,
          child: Container(
            color: Colors.black.withOpacity(.28),
            alignment: Alignment.center,
            padding: const EdgeInsets.symmetric(horizontal: 22),
            child: Material(
              color: Colors.transparent,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 26),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24), border: Border.all(color: col.withOpacity(.45), width: 1.5), boxShadow: [BoxShadow(color: col.withOpacity(.3), blurRadius: 28, offset: const Offset(0, 10))]),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  SizedBox(
                    width: 54,
                    height: 54,
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 220),
                      child: _done
                          ? Icon(widget.login ? Icons.check_circle_rounded : Icons.waving_hand_rounded, key: const ValueKey('ok'), color: col, size: 54)
                          : CircularProgressIndicator(key: const ValueKey('ld'), strokeWidth: 4.5, color: col),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(text, textAlign: TextAlign.center, style: TextStyle(color: col, fontWeight: FontWeight.w800, fontSize: 18, height: 1.5)),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

const _extCh = MethodChannel('sq/ext');

/// فتح خارجي في مهمة مستقلة (يعمل على أندرويد)، وإلا الطريقة العادية
Future<bool> _openExt(String u) async {
  try {
    return (await _extCh.invokeMethod<bool>('open', u)) == true;
  } catch (_) {
    return false;
  }
}

Future<void> openUrl(String u) async {
  if (await _openExt(u)) return;
  try {
    await launchUrl(Uri.parse(u), mode: LaunchMode.externalApplication);
  } catch (_) {}
}

/// يفتح تطبيق المنصة مباشرة إن كان مثبتًا، وإلا المتصفح الخارجي (وليس داخل تطبيقنا)
Future<void> openSocial(String web, String? app) async {
  if (app != null) {
    try {
      if (await _openExt(app)) return;
      if (await launchUrl(Uri.parse(app), mode: LaunchMode.externalNonBrowserApplication)) return;
    } catch (_) {}
  }
  await openUrl(web);
}

double haversine(double a, double b, double c, double d) {
  const r = 6371.0;
  double rad(double x) => x * pi / 180;
  final dl = rad(c - a), dn = rad(d - b);
  final h = pow(sin(dl / 2), 2) + cos(rad(a)) * cos(rad(c)) * pow(sin(dn / 2), 2);
  return 2 * r * asin(sqrt(h));
}

City nearestCity(double lat, double lng) {
  City? best;
  var bd = 1e9;
  for (final s in Meta.states) {
    for (final c in s.cities) {
      if (c.id.endsWith('_other')) continue;
      final d = haversine(lat, lng, c.lat, c.lng);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
  }
  return best!;
}

/// نافذة مساعدة تفتح إعدادات الموقع/التطبيق بضغطة واحدة
Future<void> _locHelp(BuildContext ctx, {required bool service}) async {
  if (!ctx.mounted) return;
  await showDialog(
    context: ctx,
    builder: (d) => AlertDialog(
      icon: const Icon(Icons.location_off_rounded, color: C.blue, size: 40),
      title: Text(service ? 'خدمة الموقع مغلقة' : 'الموقع غير مفعّل للتطبيق', textAlign: TextAlign.center),
      content: Text(service ? 'اضغط الزر وسيفتح لك إعداد الموقع، فعّله ثم ارجع للتطبيق.' : 'اضغط الزر وسيفتح لك إعداد التطبيق، ادخل على «الأذونات» ثم «الموقع» وفعّله، ثم ارجع للتطبيق.', textAlign: TextAlign.center, style: const TextStyle(height: 1.7, fontSize: 15)),
      actionsAlignment: MainAxisAlignment.center,
      actionsOverflowAlignment: OverflowBarAlignment.center,
      actions: [
        FilledButton.icon(
          style: FilledButton.styleFrom(minimumSize: const Size(220, 50)),
          onPressed: () async {
            Navigator.pop(d);
            if (service) { await Geolocator.openLocationSettings(); } else { await Geolocator.openAppSettings(); }
          },
          icon: const Icon(Icons.settings_rounded),
          label: const Text('فتح الإعدادات'),
        ),
        TextButton(onPressed: () => Navigator.pop(d), child: const Text('لاحقًا، سأختار مدينتي')),
      ],
    ),
  );
}

/// يحدد الموقع بالـ GPS ويحفظه. يرجع null عند الفشل.
Future<Map<String, dynamic>?> detectLocation(BuildContext ctx) async {
  try {
    if (!await Geolocator.isLocationServiceEnabled()) {
      await _locHelp(ctx, service: true);
      return null;
    }
    var p = await Geolocator.checkPermission();
    if (p == LocationPermission.denied) p = await Geolocator.requestPermission();
    if (p == LocationPermission.denied || p == LocationPermission.deniedForever) {
      await _locHelp(ctx, service: false);
      return null;
    }
    final pos = await Geolocator.getCurrentPosition(locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium)).timeout(const Duration(seconds: 20));
    final c = nearestCity(pos.latitude, pos.longitude);
    final l = {'lat': pos.latitude, 'lng': pos.longitude, 'city_id': c.id, 'label': c.name, 'gps': true};
    await Store.setLoc(l);
    return l;
  } catch (_) {
    toast(ctx, 'تعذّر تحديد الموقع. اختر مدينتك يدويًا');
    return null;
  }
}

Uint8List? photoBytes(String? p) {
  if (p == null || !p.startsWith('data:image')) return null;
  try {
    return base64Decode(p.substring(p.indexOf(',') + 1));
  } catch (_) {
    return null;
  }
}

class Avatar extends StatelessWidget {
  final String? photo;
  final String name;
  final double size;
  const Avatar({super.key, this.photo, required this.name, this.size = 56});
  @override
  Widget build(BuildContext context) {
    final b = photoBytes(photo);
    return ClipOval(
      child: Container(
        width: size,
        height: size,
        color: const Color(0xFFE3F0FD),
        alignment: Alignment.center,
        child: b != null
            ? Reinvert(child: Image.memory(b, width: size, height: size, fit: BoxFit.cover, gaplessPlayback: true))
            : (photo != null && photo!.startsWith('http'))
                ? Reinvert(child: Image.network(photo!, width: size, height: size, fit: BoxFit.cover, gaplessPlayback: true, cacheWidth: (size * 3).round(), errorBuilder: (_, __, ___) => _initial(), loadingBuilder: (c, w, p) => p == null ? w : _initial()))
                : _initial(),
      ),
    );
  }

  Widget _initial() => Text(name.isEmpty ? '?' : name.characters.first, style: TextStyle(fontSize: size * .42, color: C.blue, fontWeight: FontWeight.w700));
}

class TierBadge extends StatelessWidget {
  final Map p;
  final double size;
  final bool outlined; // حدّ أبيض رفيع يلتصق بشكل الشارة (على الخلفيات الداكنة)
  const TierBadge({super.key, required this.p, this.size = 17, this.outlined = false});
  @override
  Widget build(BuildContext context) {
    final t = Meta.tierOfProvider(p);
    if (t.isEmpty) return const SizedBox.shrink();
    if (outlined) return Reinvert(child: Image.asset('assets/badges/badge-$t-w.png', width: size * 1.156, height: size * 1.156));
    return Reinvert(child: Image.asset('assets/badges/badge-$t.png', width: size, height: size));
  }
}

/// الاسم + الشارة: الضغط على الشارة يُظهر 3 ثوانٍ تلميحة «كيف أحصل على التوثيق؟» تفتح الصفحة المستقلة.
class NameWithBadge extends StatefulWidget {
  final Map p;
  final TextStyle style;
  final double size;
  final bool own;
  final int maxLines;
  final bool onDark;
  const NameWithBadge({super.key, required this.p, required this.style, this.size = 22, this.own = false, this.maxLines = 2, this.onDark = false});
  @override
  State<NameWithBadge> createState() => _NameWithBadgeState();
}

class _NameWithBadgeState extends State<NameWithBadge> {
  bool _tip = false;
  Timer? _t;
  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _show() {
    setState(() => _tip = true);
    _t?.cancel();
    _t = Timer(const Duration(seconds: 3), () {
      if (mounted) setState(() => _tip = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.p;
    final t = Meta.tierOfProvider(p);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text.rich(
        TextSpan(children: [
          TextSpan(text: (p['name'] ?? '').toString()),
          if (t.isNotEmpty) ...[
            const TextSpan(text: ' '),
            WidgetSpan(
              alignment: PlaceholderAlignment.middle,
              child: GestureDetector(
                onTap: _show,
                behavior: HitTestBehavior.opaque,
                child: widget.onDark
                    ? TierBadge(p: p, size: widget.size, outlined: true)
                    : Padding(padding: const EdgeInsets.all(2), child: TierBadge(p: p, size: widget.size)),
              ),
            ),
          ],
        ]),
        maxLines: widget.maxLines,
        overflow: TextOverflow.ellipsis,
        style: widget.style,
      ),
      AnimatedSize(
        duration: const Duration(milliseconds: 150),
        alignment: Alignment.topRight,
        child: _tip
            ? GestureDetector(
                onTap: () {
                  _t?.cancel();
                  setState(() => _tip = false);
                  Navigator.of(context).push(MaterialPageRoute(builder: (_) => BadgeHowScreen(p: p, own: widget.own)));
                },
                child: Padding(padding: const EdgeInsets.only(top: 2), child: Text('كيف أحصل على التوثيق؟  ›', style: TextStyle(color: widget.onDark ? Colors.white : C.blue, fontSize: 12.5, fontWeight: FontWeight.w700, decoration: widget.onDark ? TextDecoration.underline : null, decorationColor: Colors.white))),
              )
            : const SizedBox(width: 0, height: 0),
      ),
    ]);
  }
}

/// صفحة «كيف حصل على الشارة»: لا تُفتح إلا من شارة في ملف مقدم الخدمة، والرجوع منها يعيد إلى الملف.
class BadgeHowScreen extends StatelessWidget {
  final Map p;
  final bool own;
  const BadgeHowScreen({super.key, required this.p, this.own = false});
  @override
  Widget build(BuildContext context) {
    final jobs = (p['jobs'] ?? 0) as int;
    final t = Meta.tierOfProvider(p);
    final gs = (p['gray_status'] ?? '').toString();
    const order = ['', 'gray', 'green', 'blue', 'gold'];
    final rank = order.indexOf(t);
    final byJobs = order.indexOf(Meta.tierOf(jobs));
    final granted = rank >= 2 && byJobs < rank;
    final next = rank >= 4 ? null : (rank >= 3 ? 100 : (rank >= 2 ? 25 : 5));
    final left = next == null ? 0 : (next - jobs < 0 ? 0 : next - jobs);
    final pct = next == null ? 1.0 : (jobs / next).clamp(0.0, 1.0);
    Widget lvl(String badge, String label, String how) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 5),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Reinvert(child: Image.asset('assets/badges/badge-$badge.png', width: 18, height: 18)),
            const SizedBox(width: 8),
            Expanded(child: Text.rich(TextSpan(children: [TextSpan(text: '$label: ', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: how, style: const TextStyle(color: C.mute))]), style: const TextStyle(fontSize: 12.5, height: 1.5))),
          ]),
        );
    final note = (own && gs == 'pending')
        ? 'ملفك مكتمل وبانتظار موافقة الإدارة على الشارة الرمادية'
        : (own && gs == 'rejected')
            ? 'لم تُمنح الشارة الرمادية. راجع بياناتك وتواصل مع الدعم'
            : (granted ? 'ممنوحة من الإدارة' : '');
    return Scaffold(
      appBar: AppBar(title: const Text('كيف أحصل على التوثيق؟')),
      body: ListView(padding: const EdgeInsets.fromLTRB(18, 14, 18, 18), children: [
        Row(children: [
          t.isNotEmpty ? Reinvert(child: Image.asset('assets/badges/badge-$t.png', width: 40, height: 40)) : const Icon(Icons.verified_outlined, size: 36, color: C.mute),
          const SizedBox(width: 10),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t.isNotEmpty ? 'شارة ${Meta.tierName(t)}' : 'بدون شارة', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
            Text('${shortName((p['name'] ?? '').toString())}  ·  $jobs أعمال مؤكدة', style: const TextStyle(color: C.mute, fontSize: 12)),
          ])),
        ]),
        if (note.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(note, style: const TextStyle(color: C.blue, fontSize: 12.5, fontWeight: FontWeight.w600))),
        const SizedBox(height: 12),
        if (next != null) ...[
          ClipRRect(borderRadius: BorderRadius.circular(4), child: LinearProgressIndicator(value: pct, minHeight: 5, backgroundColor: C.hair, color: C.blue)),
          const SizedBox(height: 5),
          Text('باقي $left للشارة التالية ($jobs من $next)', style: const TextStyle(color: C.mute, fontSize: 11.5)),
        ] else
          const Text('وصلت لأعلى مستوى من الشارات', style: TextStyle(color: C.green, fontSize: 12.5, fontWeight: FontWeight.w700)),
        const SizedBox(height: 14),
        const Divider(height: 1, color: C.hair),
        const SizedBox(height: 8),
        const Text('المستويات', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800)),
        lvl('gray', 'رمادية', 'اكتمال بيانات الملف ومراجعة الإدارة لها'),
        lvl('green', 'خضراء', '5 معاملات ناجحة'),
        lvl('blue', 'زرقاء', '25 معاملة ناجحة'),
        lvl('gold', 'ذهبية', '100 معاملة ناجحة'),
        const SizedBox(height: 6),
        const Text('تُحسب المعاملة الناجحة عندما يقول العميل «تمت الخدمة» ويؤكدها مقدم الخدمة، ومن عملاء مختلفين.', style: TextStyle(color: C.mute, fontSize: 11.5, height: 1.6)),
      ]),
    );
  }
}

class Stars extends StatelessWidget {
  final num? rating;
  final int n;
  final bool isNew;
  const Stars({super.key, this.rating, this.n = 0, this.isNew = false});
  @override
  Widget build(BuildContext context) {
    if (rating == null) {
      if (isNew) return Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2), decoration: BoxDecoration(color: C.green.withOpacity(.12), borderRadius: BorderRadius.circular(10)), child: const Text('مستخدم جديد', style: TextStyle(color: C.green, fontSize: 12, fontWeight: FontWeight.w700)));
      return Text(n == 0 ? 'لا تقييمات بعد' : 'تقييم قيد التجميع', style: const TextStyle(color: C.mute, fontSize: 12));
    }
    return Row(mainAxisSize: MainAxisSize.min, children: [
      const Icon(Icons.star_rounded, color: C.gold, size: 18),
      Text(' $rating ', style: const TextStyle(fontWeight: FontWeight.w700)),
      Text('($n)', style: const TextStyle(color: C.mute, fontSize: 12)),
    ]);
  }
}

/// "نشط الآن" أو "آخر ظهور قبل X" تحت أيقونة مقدم الخدمة.
class SeenLabel extends StatelessWidget {
  final Map p;
  final double size;
  const SeenLabel({super.key, required this.p, this.size = 10.5});
  static String? text(Map p) {
    final v = p['seen_s'];
    if (v == null) return null;
    final s = (v as num).toInt();
    if (s < 300) return 'نشط الآن';
    final m = s ~/ 60;
    if (m < 60) return 'آخر ظهور قبل $m د';
    final h = m ~/ 60;
    if (h < 24) return h == 1 ? 'آخر ظهور قبل ساعة' : (h == 2 ? 'آخر ظهور قبل ساعتين' : (h <= 10 ? 'آخر ظهور قبل $h ساعات' : 'آخر ظهور قبل $h ساعة'));
    if (h < 36) return 'آخر ظهور أمس';
    final d = (h / 24).round();
    if (d == 2) return 'آخر ظهور قبل يومين';
    if (d <= 10) return 'آخر ظهور قبل $d أيام';
    if (d < 30) return 'آخر ظهور قبل $d يوم';
    return 'آخر ظهور منذ مدة';
  }
  @override
  Widget build(BuildContext context) {
    final t = text(p);
    if (t == null) return const SizedBox.shrink();
    final on = t == 'نشط الآن';
    return Row(mainAxisSize: MainAxisSize.min, children: [
      if (on) Container(width: 7, height: 7, margin: const EdgeInsetsDirectional.only(end: 4), decoration: const BoxDecoration(color: C.green, shape: BoxShape.circle)),
      Flexible(child: Text(t, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: size, color: on ? C.green : C.mute, fontWeight: on ? FontWeight.w700 : FontWeight.w500))),
    ]);
  }
}

/// عدد مشاهدات ملف مقدم الخدمة (آخر 30 يومًا). يظهر من أول مشاهدة
class ViewsLabel extends StatelessWidget {
  final Map p;
  final double size;
  final bool short;
  const ViewsLabel({super.key, required this.p, this.size = 12, this.short = false});
  @override
  Widget build(BuildContext context) {
    final v = ((p['views'] ?? 0) as num).toInt();
    if (v <= 0) return const SizedBox.shrink();
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Icon(Icons.visibility_outlined, size: size + 2, color: C.mute),
      const SizedBox(width: 3),
      Text(short ? '$v' : '$v مشاهدة', style: TextStyle(fontSize: size, color: C.mute)),
    ]);
  }
}

class ProviderCard extends StatelessWidget {
  final Map p;
  final VoidCallback onTap;
  const ProviderCard({super.key, required this.p, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final services = (p['services'] as List).map((e) => Meta.serviceName(e.toString())).take(3).join('، ');
    final avail = p['available'] == true;
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(children: [
            SizedBox(width: 74, child: Column(mainAxisSize: MainAxisSize.min, children: [
              Avatar(photo: p['photo'], name: p['name'] ?? '', size: 60),
              const SizedBox(height: 4),
              SeenLabel(p: p, size: 10),
            ])),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(shortName((p['name'] ?? '').toString()), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                  const SizedBox(width: 6),
                  TierBadge(p: p),
                ]),
                const SizedBox(height: 2),
                Text(services, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: C.mute, fontSize: 13)),
                const SizedBox(height: 4),
                Wrap(spacing: 10, runSpacing: 2, crossAxisAlignment: WrapCrossAlignment.center, children: [
                  Stars(rating: p['rating'] as num?, n: (p['rating_n'] ?? 0) as int, isNew: p['is_new'] == true),
                  if (cityOf(p).isNotEmpty) Text('📍 ${cityOf(p)}', style: const TextStyle(fontSize: 12, color: C.mute)),
                  if (p['age'] != null) Text('${p['age']} سنة', style: const TextStyle(fontSize: 12, color: C.mute)),
                  ReplyRing(p: p, size: 30),
                  ViewsLabel(p: p),
                ]),
              ]),
            ),
            Column(children: [
              Container(width: 10, height: 10, decoration: BoxDecoration(color: avail ? C.green : Colors.grey, shape: BoxShape.circle)),
              const SizedBox(height: 4),
              Text(avail ? 'متاح' : (p['off'] == 'hours' ? 'خارج وقت العمل' : 'غير متاح الآن'), style: TextStyle(fontSize: 11, color: avail ? C.green : C.mute)),
            ]),
          ]),
        ),
      ),
    );
  }
}

class ProviderGridCard extends StatelessWidget {
  final Map p;
  final VoidCallback onTap;
  const ProviderGridCard({super.key, required this.p, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final services = (p['services'] as List).map((e) => Meta.serviceName(e.toString())).take(2).join('، ');
    final avail = p['available'] == true;
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Stack(clipBehavior: Clip.none, children: [
              Avatar(photo: p['photo'], name: p['name'] ?? '', size: 64),
              Positioned(
                bottom: 0, left: 0,
                child: Container(width: 14, height: 14, decoration: BoxDecoration(color: avail ? C.green : Colors.grey, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2))),
              ),
            ]),
            const SizedBox(height: 3),
            SeenLabel(p: p),
            const SizedBox(height: 5),
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Flexible(child: Text(shortName((p['name'] ?? '').toString()), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
              const SizedBox(width: 4),
              TierBadge(p: p, size: 18),
            ]),
            const SizedBox(height: 2),
            Text(services, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(color: C.mute, fontSize: 12)),
            const SizedBox(height: 6),
            Stars(rating: p['rating'] as num?, n: (p['rating_n'] ?? 0) as int, isNew: p['is_new'] == true),
            if (p['reply_pct'] != null) Padding(padding: const EdgeInsets.only(top: 4), child: ReplyRing(p: p, size: 30)),
            if (((p['views'] ?? 0) as num) > 0) Padding(padding: const EdgeInsets.only(top: 3), child: ViewsLabel(p: p, size: 11)),
            const SizedBox(height: 2),
            Text(avail ? 'متاح الآن' : (p['off'] == 'hours' ? 'خارج وقت العمل' : 'غير متاح الآن'), style: TextStyle(fontSize: 11, color: avail ? C.green : C.mute)),
            if (cityOf(p).isNotEmpty) Text('📍 ${cityOf(p)}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, color: C.mute)),
          ]),
        ),
      ),
    );
  }
}

/// المسافة لا تظهر لصاحب الملف نفسه (تظهر للآخرين فقط)
/// اسم مدينة مقدم الخدمة (بدل المسافة بالكيلومتر)
String cityOf(Map p) => Meta.cityName((p['city_id'] ?? '').toString());

dynamic distOf(Map p) {
  if (Store.loggedIn && (p['id'] ?? p['provider_id'])?.toString() == Store.pid) return null;
  return p['distance_km'];
}

/// بطاقة مقدم الخدمة المختصرة: 4 في الصف (الصورة، نقطة التوفر، الاسم، الشارة، الخدمة، التقييم، المسافة)
class ProviderMini extends StatelessWidget {
  final Map p;
  final VoidCallback onTap;
  const ProviderMini({super.key, required this.p, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final svc = (p['services'] as List?) ?? const [];
    final first = svc.isEmpty ? '' : Meta.serviceName(svc.first.toString());
    final more = svc.length > 1 ? ' +${svc.length - 1}' : '';
    final avail = p['available'] == true;
    final r = p['rating'] as num?;
    final n = (p['rating_n'] ?? 0) as int;
    return Card(
      margin: EdgeInsets.zero,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(4, 8, 4, 6),
          child: Column(mainAxisAlignment: MainAxisAlignment.start, children: [
            Stack(clipBehavior: Clip.none, children: [
              Avatar(photo: p['photo'], name: p['name'] ?? '', size: 66),
              Positioned(
                bottom: 1, left: 1,
                child: Container(width: 15, height: 15, decoration: BoxDecoration(color: avail ? C.green : Colors.grey, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2))),
              ),
            ]),
            const SizedBox(height: 5),
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Flexible(child: Text(shortName((p['name'] ?? '').toString()), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700))),
              const SizedBox(width: 3),
              TierBadge(p: p, size: 14),
            ]),
            const SizedBox(height: 2),
            Text('$first$more', maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(color: C.mute, fontSize: 11.5)),
            const Spacer(),
            if (r != null && n > 0)
              Row(mainAxisAlignment: MainAxisAlignment.center, mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.star_rounded, size: 13, color: C.gold),
                const SizedBox(width: 2),
                Text(r.toStringAsFixed(1), style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700)),
              ])
            else
              const SizedBox(height: 14),
            const SizedBox(height: 2),
            Text(cityOf(p).isNotEmpty ? '📍 ${cityOf(p)}' : '', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10.5, color: C.mute)),
            ViewsLabel(p: p, size: 10, short: true),
          ]),
        ),
      ),
    );
  }
}

class Empty extends StatelessWidget {
  final String text;
  final IconData icon;
  const Empty(this.text, {super.key, this.icon = Icons.search_off_rounded});
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, size: 56, color: C.hair),
            const SizedBox(height: 12),
            Text(text, textAlign: TextAlign.center, style: const TextStyle(color: C.mute)),
          ]),
        ),
      );
}

class ErrorRetry extends StatelessWidget {
  final Object error;
  final VoidCallback onRetry;
  const ErrorRetry(this.error, this.onRetry, {super.key});
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.wifi_off_rounded, size: 48, color: C.mute),
            const SizedBox(height: 10),
            Text(errMsg(error), textAlign: TextAlign.center),
            const SizedBox(height: 12),
            OutlinedButton(onPressed: onRetry, child: const Text('إعادة المحاولة')),
          ]),
        ),
      );
}


/// سرعة الرد: نسبة الطلبات التي ردّ عليها مقدم الخدمة خلال 15 دقيقة، داخل دائرة
class ReplyRing extends StatelessWidget {
  final Map p;
  final double size;
  final bool label;
  const ReplyRing({super.key, required this.p, this.size = 36, this.label = false});
  @override
  Widget build(BuildContext context) {
    final v = p['reply_pct'];
    if (v == null) return const SizedBox.shrink();
    final pct = (v as num).toInt().clamp(0, 100);
    final col = pct >= 80 ? const Color(0xFF1A7F4B) : (pct >= 50 ? const Color(0xFFB45309) : const Color(0xFFB42318));
    final ring = SizedBox(
      width: size,
      height: size,
      child: Stack(alignment: Alignment.center, children: [
        SizedBox(width: size, height: size, child: CircularProgressIndicator(value: pct / 100, strokeWidth: size / 9, backgroundColor: col.withOpacity(.15), valueColor: AlwaysStoppedAnimation(col))),
        Text('$pct%', style: TextStyle(fontSize: size * .30, fontWeight: FontWeight.w800, color: col)),
      ]),
    );
    if (!label) return Tooltip(message: 'سرعة الرد', child: ring);
    return Row(mainAxisSize: MainAxisSize.min, children: [
      ring,
      const SizedBox(width: 8),
      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('سرعة الرد', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
        Text('ردّ خلال 15 دقيقة على $pct% من الطلبات', style: const TextStyle(fontSize: 11.5, color: C.mute)),
      ]),
    ]);
  }
}

/// تنبيه أعلى شاشتي الدخول والتسجيل: هذا القسم لمقدمي الخدمات فقط
class RegistrationNote extends StatelessWidget {
  const RegistrationNote({super.key});
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: const Color(0xFFFFF4D6), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFF0C95A))),
        child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(Icons.info_outline_rounded, size: 20, color: Color(0xFF9A6B00)),
          SizedBox(width: 8),
          Expanded(child: Text('التسجيل خاص بمقدمي الخدمات. إذا كنت تبحث عن خدمة فلا تحتاج إلى تسجيل.', style: TextStyle(color: Color(0xFF6B4A00), height: 1.5, fontWeight: FontWeight.w600))),
        ]),
      );
}


/// حقل رقم الهاتف: صفر ثابت لا يُعدَّل، ويقبل تسعة أرقام تبدأ بـ 9 أو 1 فقط.
/// القيمة في controller.text هي الأرقام التسعة فقط (أضف '0' أمامها عند الاستخدام).
class PhoneField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String? note;
  final Iterable<String>? autofill;
  final TextInputAction? action;
  final ValueChanged<String>? onSubmitted;
  const PhoneField({super.key, required this.controller, required this.label, this.note, this.autofill, this.action, this.onSubmitted});

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.ltr,
      child: TextField(
        controller: controller,
        keyboardType: TextInputType.number,
        textInputAction: action,
        onSubmitted: onSubmitted,
        autofillHints: autofill,
        inputFormatters: [_PhoneBodyFormatter()],
        style: const TextStyle(fontSize: 17, letterSpacing: 1),
        decoration: InputDecoration(
          labelText: label,
          hintText: '9xxxxxxxx',
          helperText: note ?? 'لا تكتب الصفر وابدأ بالرقم الذي يليه',
          helperMaxLines: 2,
          prefixIcon: Container(
            width: 48,
            alignment: Alignment.center,
            child: const Text('0', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: C.mute)),
          ),
        ),
      ),
    );
  }
}

class _PhoneBodyFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue old, TextEditingValue v) {
    var d = v.text.replaceAllMapped(RegExp('[٠-٩]'), (m) => (m[0]!.codeUnitAt(0) - 1632).toString()).replaceAll(RegExp(r'\D'), '');
    final pasted = v.text.length - old.text.length > 1;
    if (pasted) {
      if (d.startsWith('00249')) {
        d = d.substring(5);
      } else if (d.startsWith('249') && d.length > 9) {
        d = d.substring(3);
      } else if (d.startsWith('0')) {
        d = d.substring(1);
      }
    }
    if (d.isNotEmpty && d[0] != '9' && d[0] != '1') d = ''; // الصفر وأي رقم غير 9/1 غير مقبول
    if (d.length > 9) d = d.substring(0, 9);
    return TextEditingValue(text: d, selection: TextSelection.collapsed(offset: d.length));
  }
}

/// تنبيه السلامة المالية في قسم الطلبات
const kSafeClient = ['لا تحوّل أي مبلغ مالي قبل اكتمال الخدمة بالكامل واستلامها.', 'الدفع والتسليم يتمّان وجهًا لوجه بعد التأكد من إنجاز الخدمة.'];
const kSafeProvider = ['لا تشترِ أي شيء على حسابك الخاص (مواد أو أدوات) قبل الاتفاق مع الزبون وسداد ثمنها.', 'لا تنفّذ خدمات في مناطق غير آمنة أو أماكن مشبوهة.', 'اذهب لتنفيذ الخدمات في أوقات آمنة، وحافظ على نفسك.'];
const kSafeFoot = 'التطبيق غير مسؤول عن أي تصرفات أو معاملات تتم خارج هذه التعليمات.';

/// تنبيه واضح قبل طلب الخدمة (للزبون) وقبل قبول الطلب (لمقدم الخدمة). يرجع true عند الموافقة.
String commissionLine(num? c) {
  if (c == null) return '';
  if (c <= 0) return 'لا توجد عمولة على هذه الخدمة.';
  final s = c.round().toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  return 'عمولة هذه الخدمة: $s جنيه، تُدفع للمنصة بعد إتمام الخدمة.';
}

Future<bool> showSafetyConfirm(BuildContext context, {required bool provider, required String ok, num? commission}) async {
  final items = provider ? kSafeProvider : kSafeClient;
  final r = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      icon: const Icon(Icons.shield_outlined, color: Color(0xFFB7791F), size: 38),
      title: Text(provider ? 'تنبيه مهم قبل قبول الطلب' : 'تنبيه مهم قبل طلب الخدمة', textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
      content: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          for (final t in items) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text('• $t', style: const TextStyle(height: 1.7, fontWeight: FontWeight.w600))),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: const Color(0xFFFFF4D6), borderRadius: BorderRadius.circular(12)),
            child: const Text(kSafeFoot, style: TextStyle(color: Color(0xFF6B4A00), height: 1.7, fontSize: 13, fontWeight: FontWeight.w700)),
          ),
          if (provider && commission != null) ...[
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: const Color(0xFFE8F2FF), borderRadius: BorderRadius.circular(12)),
              child: Row(children: [
                const Icon(Icons.payments_rounded, size: 18, color: Color(0xFF1B6EDB)),
                const SizedBox(width: 8),
                Expanded(child: Text(commissionLine(commission), style: const TextStyle(color: Color(0xFF0B3F8F), height: 1.6, fontSize: 13, fontWeight: FontWeight.w700))),
              ]),
            ),
          ],
        ]),
      ),
      actionsAlignment: MainAxisAlignment.center,
      actionsOverflowAlignment: OverflowBarAlignment.center,
      actions: [
        FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text(ok)),
        TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
      ],
    ),
  );
  return r == true;
}

class SafetyNote extends StatefulWidget {
  final bool provider;
  const SafetyNote({super.key, this.provider = false});
  @override
  State<SafetyNote> createState() => _SafetyNoteState();
}

class _SafetyNoteState extends State<SafetyNote> {
  bool _open = false;
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 10),
        decoration: BoxDecoration(color: const Color(0xFFFFF4D6), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFF0C95A))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => setState(() => _open = !_open),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
              child: Row(children: [
                const Icon(Icons.shield_outlined, size: 18, color: Color(0xFF9A6B00)),
                const SizedBox(width: 8),
                const Expanded(child: Text('حافظ على حقك', style: TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF6B4A00), fontSize: 13.5))),
                Icon(_open ? Icons.keyboard_arrow_up_rounded : Icons.keyboard_arrow_down_rounded, color: const Color(0xFF9A6B00)),
              ]),
            ),
          ),
          if (_open)
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              child: Text(
                '${(widget.provider ? kSafeProvider : kSafeClient).map((e) => '• $e').join('\n')}\n• $kSafeFoot',
                style: const TextStyle(color: Color(0xFF6B4A00), height: 1.6, fontSize: 13),
              ),
            ),
        ]),
      );
}


/// اسم المستخدم: إنجليزي فقط، يتحول تلقائيًا إلى حروف صغيرة، ولا يقبل النقطة أو المسافة أو الحروف العربية
class UsernameFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue o, TextEditingValue n) {
    final t = n.text.toLowerCase().replaceAll(RegExp(r'[^a-z0-9_]'), '');
    final cut = t.length > 20 ? t.substring(0, 20) : t;
    final off = n.selection.baseOffset.clamp(0, cut.length);
    return TextEditingValue(text: cut, selection: TextSelection.collapsed(offset: off));
  }
}

/// تنبيه يظهر بعد أي زر يرسل بريدًا (قد تصل الرسالة إلى الرسائل غير المرغوبة)
class SpamTip extends StatelessWidget {
  const SpamTip({super.key});
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(top: 8),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: const Color(0xFFFFF6E5), borderRadius: BorderRadius.circular(12)),
        child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(Icons.lightbulb_outline_rounded, size: 18, color: Color(0xFFB7791F)),
          SizedBox(width: 8),
          Expanded(child: Text('إذا لم تصلك الرسالة، افتح بريدك وراجع مجلد الرسائل غير المرغوب فيها (Spam).', style: TextStyle(fontSize: 12.5, height: 1.5, color: Color(0xFF7A5A12)))),
        ]),
      );
}


const _arMonths = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/// «نوفمبر 2026» من تاريخ بصيغة YYYY-MM-DD (null إن لم يوجد)
String? joinedLabel(dynamic j) {
  final m = RegExp(r'^(\d{4})-(\d{2})-').firstMatch((j ?? '').toString());
  if (m == null) return null;
  final mo = int.parse(m.group(2)!);
  if (mo < 1 || mo > 12) return null;
  return '${_arMonths[mo - 1]} ${m.group(1)}';
}

/// شارة صغيرة: «عضو منذ نوفمبر 2026»
class JoinedChip extends StatelessWidget {
  final Map p;
  const JoinedChip({super.key, required this.p});
  @override
  Widget build(BuildContext context) {
    final l = joinedLabel(p['joined']);
    if (l == null) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(color: C.blue.withOpacity(.08), borderRadius: BorderRadius.circular(20), border: Border.all(color: C.blue.withOpacity(.22))),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        const Icon(Icons.event_available_rounded, size: 15, color: C.blue),
        const SizedBox(width: 6),
        Text('عضو منذ $l', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: C.navy)),
      ]),
    );
  }
}

/// بطاقة «خدماتك»: الخدمات التي يقدمها مقدم الخدمة كبطاقات ملوّنة مرتبة (تحت شريط الإحصاءات في لوحته)
class MyServicesCard extends StatelessWidget {
  final Map p;
  final VoidCallback? onEdit;
  const MyServicesCard({super.key, required this.p, this.onEdit});
  @override
  Widget build(BuildContext context) {
    final ids = ((p['services'] as List?) ?? []).map((e) => e.toString()).toList();
    if (ids.isEmpty) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(Icons.handyman_rounded, size: 18, color: C.blue),
          const SizedBox(width: 6),
          const Text('خدماتك', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
          const SizedBox(width: 6),
          Text('${ids.length}', style: const TextStyle(color: C.mute, fontWeight: FontWeight.w700, fontSize: 13)),
          const Spacer(),
          if (onEdit != null) InkWell(onTap: onEdit, borderRadius: BorderRadius.circular(10), child: const Padding(padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4), child: Text('تعديل', style: TextStyle(color: C.blue, fontWeight: FontWeight.w700, fontSize: 13)))),
        ]),
        const SizedBox(height: 10),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final id in ids)
            Builder(builder: (_) {
              final s = Meta.service(id);
              final col = Color(Meta.cat(s?.cat ?? 'other').color);
              return Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(color: col.withOpacity(.10), borderRadius: BorderRadius.circular(12), border: Border.all(color: col.withOpacity(.35))),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Text(s?.icon ?? '🔧', style: const TextStyle(fontSize: 18)),
                  const SizedBox(width: 7),
                  Text(Meta.serviceName(id), style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5, color: Color.lerp(col, Colors.black, .35))),
                ]),
              );
            }),
        ]),
      ]),
    );
  }
}


/// الخدمات المنفذة: بطاقات أنيقة لكل مهارة مع عدد المكتمل، وإجمالي في الأعلى.
class JobsByService extends StatelessWidget {
  final Map? svcJobs;
  final List services;
  final int total;
  const JobsByService({super.key, required this.svcJobs, required this.services, required this.total});
  @override
  Widget build(BuildContext context) {
    final sj = svcJobs ?? const {};
    final ids = services.map((e) => e.toString()).toList();
    for (final k in sj.keys) {
      if (!ids.contains(k.toString())) ids.add(k.toString());
    }
    int n(String id) => ((sj[id] ?? 0) as num).toInt();
    ids.sort((a, b) => n(b).compareTo(n(a)));
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const Icon(Icons.task_alt_rounded, size: 18, color: C.green),
            const SizedBox(width: 6),
            const Expanded(child: Text('الخدمات المنفذة', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14))),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              decoration: BoxDecoration(color: C.green.withOpacity(.12), borderRadius: BorderRadius.circular(12)),
              child: Text('$total', style: const TextStyle(color: C.green, fontWeight: FontWeight.w800, fontSize: 13)),
            ),
          ]),
          const SizedBox(height: 10),
          if (ids.isEmpty)
            const Text('أضف خدماتك من «تعديل الملف» وستظهر هنا ما تنجزه منها.', style: TextStyle(color: C.mute, fontSize: 12.5, height: 1.5))
          else
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (final id in ids)
                Builder(builder: (_) {
                  final s = Meta.service(id);
                  final col = Color(Meta.cat(s?.cat ?? 'other').color);
                  final c = n(id);
                  return Container(
                    width: (MediaQuery.of(context).size.width - 32 - 24 - 8) / 2,
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
                    decoration: BoxDecoration(color: col.withOpacity(c > 0 ? .10 : .05), borderRadius: BorderRadius.circular(14), border: Border.all(color: col.withOpacity(c > 0 ? .35 : .15))),
                    child: Row(children: [
                      Text(s?.icon ?? '🔧', style: const TextStyle(fontSize: 20)),
                      const SizedBox(width: 8),
                      Expanded(child: Text(Meta.serviceName(id), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5))),
                      Text('$c', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17, color: c > 0 ? C.green : C.mute)),
                    ]),
                  );
                }),
            ]),
        ]),
      ),
    );
  }
}


/// خيارات فرز مقدمي الخدمة
const kSortOpts = <List<String>>[
  ['', 'الأنسب'],
  ['near', 'الأقرب'],
  ['rating', 'الأعلى تقييمًا'],
  ['reply', 'الأسرع ردًا'],
  ['oldest', 'الأقدم انضمامًا'],
  ['jobs', 'الأكثر تنفيذًا'],
];

/// زر «فرز» صغير منسدل (لا يغيّر تخطيط الصفحة)
class SortMenu extends StatelessWidget {
  final String value;
  final ValueChanged<String> onChanged;
  const SortMenu({super.key, required this.value, required this.onChanged});
  @override
  Widget build(BuildContext context) {
    final cur = kSortOpts.firstWhere((o) => o[0] == value, orElse: () => kSortOpts.first)[1];
    return PopupMenuButton<String>(
      tooltip: 'فرز حسب',
      onSelected: onChanged,
      position: PopupMenuPosition.under,
      itemBuilder: (_) => [
        for (final o in kSortOpts)
          PopupMenuItem<String>(value: o[0], height: 38, child: Text(o[1], style: TextStyle(fontSize: 13.5, fontWeight: o[0] == value ? FontWeight.w800 : FontWeight.w600, color: o[0] == value ? C.blue : null))),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(999), border: Border.all(color: C.hair), color: Colors.white),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.swap_vert_rounded, size: 15, color: C.blue),
          const SizedBox(width: 3),
          Text('فرز: $cur', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: C.blue)),
          const Icon(Icons.keyboard_arrow_down_rounded, size: 16, color: C.blue),
        ]),
      ),
    );
  }
}

/// ترتيب محلي مستقر: المتاحون أولًا ثم مفتاح الفرز
List sortProviders(List items, String k) {
  if (k.isEmpty) return items;
  double key(Map p) {
    switch (k) {
      case 'near':
        return p['distance_km'] == null ? 1e9 : (p['distance_km'] as num).toDouble();
      case 'rating':
        return p['rating'] == null ? 1 : -(p['rating'] as num).toDouble();
      case 'reply':
        return p['reply_pct'] == null ? 1 : -(p['reply_pct'] as num).toDouble();
      case 'oldest':
        return DateTime.tryParse((p['joined'] ?? '').toString())?.millisecondsSinceEpoch.toDouble() ?? 9e15;
      default:
        return -((p['jobs'] ?? 0) as num).toDouble();
    }
  }
  final idx = List<int>.generate(items.length, (i) => i);
  idx.sort((a, b) {
    final pa = items[a] as Map, pb = items[b] as Map;
    final c = key(pa).compareTo(key(pb));
    if (c != 0) return c;
    final av = (pa['available'] == true ? 0 : 1) - (pb['available'] == true ? 0 : 1);
    return av != 0 ? av : a - b;
  });
  return [for (final i in idx) items[i]];
}
