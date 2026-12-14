import 'dart:convert';
import 'package:flutter/material.dart';
import '../prefs.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'notification_detail.dart';

/// بطاقات المنصات (مستطيلة) لإشعارات المسابقات: الرابط مخفي خلف البطاقة ولا يظهر نصًا في أي مكان.
class _Brand {
  final String name;
  final List<Color> colors;
  final String sub;
  const _Brand(this.name, this.colors, this.sub);
}

const _brands = <String, _Brand>{
  'facebook': _Brand('فيسبوك', [Color(0xFF1877F2), Color(0xFF0B5BD3)], 'صفحتنا على فيسبوك'),
  'instagram': _Brand('إنستغرام', [Color(0xFFF58529), Color(0xFFDD2A7B), Color(0xFF8134AF)], 'حسابنا على إنستغرام'),
  'tiktok': _Brand('تيك توك', [Color(0xFF25F4EE), Color(0xFF111111), Color(0xFFFE2C55)], 'حسابنا على تيك توك'),
  'x': _Brand('X', [Color(0xFF1B1B1B), Color(0xFF000000)], 'حسابنا على X'),
  'youtube': _Brand('يوتيوب', [Color(0xFFFF0000), Color(0xFFB80000)], 'قناتنا على يوتيوب'),
  'telegram': _Brand('تيليجرام', [Color(0xFF2AABEE), Color(0xFF1C93D6)], 'قناتنا على تيليجرام'),
  'whatsapp': _Brand('واتساب', [Color(0xFF25D366), Color(0xFF128C7E)], 'تواصل عبر واتساب'),
  'play': _Brand('Google Play', [Color(0xFF00C26E), Color(0xFF0A7AFF)], 'حمّل من متجر Google'),
  'site': _Brand('الموقع الإلكتروني', [Color(0xFF2E92F5), Color(0xFF0A3B94)], 'افتح موقع زول قريب'),
  'apk': _Brand('تحميل التطبيق', [Color(0xFFFF9F1C), Color(0xFFE4572E)], 'حزمة التثبيت من الموقع'),
  'link': _Brand('رابط', [Color(0xFF5B6F8C), Color(0xFF2B3C57)], 'اضغط للفتح'),
};

/// يقرأ الروابط من حقل links (قائمة أو نص JSON) ويتجاهل أي عنصر غير صالح
List<Map<String, String>> promoLinksOf(dynamic raw) {
  try {
    final v = raw is String ? jsonDecode(raw) : raw;
    if (v is! List) return [];
    final out = <Map<String, String>>[];
    for (final e in v) {
      if (e is! Map) continue;
      final p = (e['p'] ?? '').toString();
      final u = (e['u'] ?? '').toString();
      if (p == 'site' || !_brands.containsKey(p) || !u.startsWith('https://')) continue;
      out.add({'p': p, 'u': u.replaceFirst('/#/update', '/update'), 'l': (e['l'] ?? '').toString()});
    }
    return out;
  } catch (_) {
    return [];
  }
}

class PromoCards extends StatelessWidget {
  final List<Map<String, String>> links;
  const PromoCards({super.key, required this.links});

  @override
  Widget build(BuildContext context) {
    if (links.isEmpty) return const SizedBox.shrink();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Row(mainAxisAlignment: MainAxisAlignment.center, children: [
        const Icon(Icons.touch_app_rounded, size: 18, color: C.blue),
        const SizedBox(width: 6),
        const Text('اضغط للانتقال', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5, color: C.navy)),
      ]),
      const SizedBox(height: 10),
      LayoutBuilder(builder: (ctx, c) {
        final two = links.length > 1;
        final w = two ? (c.maxWidth - 10) / 2 : c.maxWidth;
        return Wrap(spacing: 10, runSpacing: 10, alignment: WrapAlignment.center, children: [
          for (final l in links) SizedBox(width: w, child: _PromoCard(l: l)),
        ]);
      }),
    ]);
  }
}

class _PromoCard extends StatelessWidget {
  final Map<String, String> l;
  const _PromoCard({required this.l});

  @override
  Widget build(BuildContext context) {
    final b = _brands[l['p']]!;
    final label = (l['l'] ?? '').isNotEmpty ? l['l']! : b.sub;
    return Reinvert(child: Material(
      color: Colors.transparent,
      child: Ink(
        decoration: BoxDecoration(
          gradient: LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: b.colors),
          borderRadius: BorderRadius.circular(14),
          boxShadow: [BoxShadow(color: b.colors.first.withOpacity(.30), blurRadius: 12, offset: const Offset(0, 5))],
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: () => openUrl(l['u']!),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            child: Row(children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(color: Colors.white.withOpacity(.20), borderRadius: BorderRadius.circular(10)),
                child: Center(child: _glyph(l['p']!)),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                  Text(b.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 14.5)),
                  const SizedBox(height: 2),
                  Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: Colors.white.withOpacity(.88), fontSize: 11, fontWeight: FontWeight.w600)),
                ]),
              ),
              const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 15),
            ]),
          ),
        ),
      ),
    ));
  }

  Widget _glyph(String p) {
    switch (p) {
      case 'facebook':
        return const Text('f', style: TextStyle(color: Colors.white, fontSize: 27, fontWeight: FontWeight.w900, height: 1.05));
      case 'tiktok':
        return const Icon(Icons.music_note_rounded, color: Colors.white, size: 23);
      case 'telegram':
        return const Icon(Icons.send_rounded, color: Colors.white, size: 21);
      case 'whatsapp':
        return const Icon(Icons.chat_rounded, color: Colors.white, size: 21);
      case 'play':
        return const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 27);
      case 'site':
        return const Icon(Icons.language_rounded, color: Colors.white, size: 23);
      case 'apk':
        return const Icon(Icons.download_rounded, color: Colors.white, size: 23);
      case 'link':
        return const Icon(Icons.open_in_new_rounded, color: Colors.white, size: 21);
      default:
        return CustomPaint(size: const Size(22, 22), painter: _PromoGlyph(p));
    }
  }
}

class _PromoGlyph extends CustomPainter {
  final String kind;
  const _PromoGlyph(this.kind);
  @override
  void paint(Canvas c, Size s) {
    final w = Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeCap = StrokeCap.round;
    if (kind == 'instagram') {
      w.strokeWidth = 2.1;
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(1.2, 1.2, s.width - 2.4, s.height - 2.4), const Radius.circular(7)), w);
      c.drawCircle(Offset(s.width / 2, s.height / 2), s.width * .22, w);
      c.drawCircle(Offset(s.width * .76, s.height * .24), 1.3, Paint()..color = Colors.white);
    } else if (kind == 'youtube') {
      final f = Paint()..color = Colors.white;
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(0, s.height * .15, s.width, s.height * .7), const Radius.circular(6)), f);
      final t = Path()
        ..moveTo(s.width * .42, s.height * .34)
        ..lineTo(s.width * .68, s.height * .5)
        ..lineTo(s.width * .42, s.height * .66)
        ..close();
      c.drawPath(t, Paint()..color = const Color(0xFFD00000));
    } else {
      w.strokeWidth = 2.8;
      c.drawLine(Offset(s.width * .1, s.height * .06), Offset(s.width * .9, s.height * .94), w);
      w.strokeWidth = 1.9;
      c.drawLine(Offset(s.width * .9, s.height * .06), Offset(s.width * .1, s.height * .94), w);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

/// النافذة التي تظهر عند فتح التطبيق (مرة واحدة لكل إشعار) + فتح آخر إشعار ترويجي من الإشعار الخارجي
class Promo {
  static const _seenKey = 'promo_seen';
  static bool _showing = false;
  static bool get showing => _showing;

  static Future<Map?> _latest(bool popupOnly) async {
    try {
      final r = await Api.rpc('promo_latest', {'p_popup_only': popupOnly});
      return r is Map ? r : null;
    } catch (_) {
      return null;
    }
  }

  /// عند فتح التطبيق: تظهر النافذة إن كان هناك إشعار فعّال لم يره هذا الجهاز بعد
  static Future<void> checkPopup() async {
    if (_showing) return;
    final p = await _latest(true);
    if (p == null) return;
    final id = (p['id'] ?? '').toString();
    String? seen;
    try {
      seen = Store.p.getString(_seenKey);
    } catch (_) {}
    if (id.isEmpty || id == seen) return;
    final ctx = navKey.currentState?.overlay?.context;
    if (ctx == null) return;
    _showing = true;
    try {
      await Store.p.setString(_seenKey, id);
    } catch (_) {}
    try {
      await showGeneralDialog(
        context: ctx,
        barrierDismissible: true,
        barrierLabel: 'إغلاق',
        barrierColor: Colors.black.withOpacity(.55),
        transitionDuration: const Duration(milliseconds: 280),
        pageBuilder: (c, _, __) => _PromoDialog(p: p),
        transitionBuilder: (c, a, _, child) => FadeTransition(opacity: a, child: ScaleTransition(scale: Tween(begin: .92, end: 1.0).animate(CurvedAnimation(parent: a, curve: Curves.easeOutBack)), child: child)),
      );
    } finally {
      _showing = false;
    }
  }

  /// الضغط على إشعار المسابقة من خارج التطبيق: صفحة التفاصيل بالبطاقات
  static Future<bool> openLatest() async {
    final p = await _latest(false);
    final nav = navKey.currentState;
    if (p == null || nav == null) return false;
    nav.push(MaterialPageRoute(builder: (_) => NotificationDetailScreen(n: {...p, 'kind': 'promo'})));
    return true;
  }
}

class _PromoDialog extends StatelessWidget {
  final Map p;
  const _PromoDialog({required this.p});

  @override
  Widget build(BuildContext context) {
    final links = promoLinksOf(p['links']);
    final body = (p['body'] ?? '').toString();
    return Center(
      child: Material(
        color: Colors.transparent,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Container(
            margin: const EdgeInsets.symmetric(horizontal: 20),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22), boxShadow: [BoxShadow(color: Colors.black.withOpacity(.25), blurRadius: 30, offset: const Offset(0, 12))]),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(22),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
                  decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: [C.blue, C.navy])),
                  child: Row(children: [
                    Container(width: 40, height: 40, decoration: BoxDecoration(color: Colors.white.withOpacity(.2), borderRadius: BorderRadius.circular(12)), child: const Icon(Icons.campaign_rounded, color: Colors.white)),
                    const SizedBox(width: 12),
                    Expanded(child: Text((p['title'] ?? '').toString(), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 17, height: 1.4))),
                    InkWell(onTap: () => Navigator.of(context).pop(), borderRadius: BorderRadius.circular(20), child: const Padding(padding: EdgeInsets.all(4), child: Icon(Icons.close_rounded, color: Colors.white))),
                  ]),
                ),
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(18),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      if (body.isNotEmpty) Text(body, style: const TextStyle(fontSize: 15, height: 1.9)),
                      if (body.isNotEmpty && links.isNotEmpty) const SizedBox(height: 18),
                      PromoCards(links: links),
                    ]),
                  ),
                ),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

