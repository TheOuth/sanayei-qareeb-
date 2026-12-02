import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'promo_cards.dart';

/// نافذة تنزيل التطبيق من المتجر في الموقع: زر المتجر + رمز QR لمن يتصفح من الحاسوب.
/// الرابط والإظهار يتحكم بهما المدير من لوحة التحكم (لا ملفات تُرفع).
class StoreDialog {
  static const _seenKey = 'store_seen';
  static bool _showing = false;

  static String get url {
    if (Meta.cfg['show_play'] != true) return '';
    final u = (Meta.cfg['play_url'] ?? '').toString();
    return u.startsWith('https://play.google.com/') ? u : '';
  }

  /// تظهر مرة كل 3 أيام للزائر (موقع الويب فقط)
  static Future<void> maybeShow() async {
    if (!kIsWeb || _showing || Promo.showing || url.isEmpty) return;
    final now = DateTime.now().millisecondsSinceEpoch;
    try {
      final last = Store.p.getInt(_seenKey) ?? 0;
      if (now - last < 3 * 24 * 3600 * 1000) return;
      await Store.p.setInt(_seenKey, now);
    } catch (_) {}
    await show();
  }

  static Future<void> show() async {
    final ctx = navKey.currentState?.overlay?.context;
    if (ctx == null || url.isEmpty || _showing) return;
    _showing = true;
    try {
      await showDialog(context: ctx, builder: (_) => _Body(url: url));
    } finally {
      _showing = false;
    }
  }
}

class _Body extends StatelessWidget {
  final String url;
  const _Body({required this.url});

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.white,
      insetPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 24),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 460),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Row(children: [
              const Expanded(child: Text('حمّل تطبيق صنايعي قريب', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18))),
              InkWell(onTap: () => Navigator.of(context).pop(), borderRadius: BorderRadius.circular(20), child: const Padding(padding: EdgeInsets.all(4), child: Icon(Icons.close_rounded, color: C.mute))),
            ]),
            const SizedBox(height: 6),
            const Align(alignment: AlignmentDirectional.centerStart, child: Text('أسرع وأسهل على هاتفك، مع إشعارات فورية بالطلبات.', style: TextStyle(color: C.mute, height: 1.6, fontSize: 13.5))),
            const SizedBox(height: 18),
            LayoutBuilder(builder: (ctx, c) {
              final wide = c.maxWidth > 380;
              final btn = _StoreButton(onTap: () => openUrl(url));
              final qr = Column(mainAxisSize: MainAxisSize.min, children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: C.hair)),
                  child: QrImageView(data: url, size: 118, padding: EdgeInsets.zero, backgroundColor: Colors.white),
                ),
                const SizedBox(height: 6),
                const Text('امسح الرمز بهاتفك', style: TextStyle(color: C.mute, fontSize: 11.5, fontWeight: FontWeight.w600)),
              ]);
              return wide
                  ? Row(crossAxisAlignment: CrossAxisAlignment.center, children: [Expanded(child: btn), const SizedBox(width: 16), qr])
                  : Column(children: [btn, const SizedBox(height: 16), qr]);
            }),
          ]),
        ),
      ),
    );
  }
}

/// زر متجر عريض بتصميم داكن (نصي، دون استخدام شعار المتجر الرسمي)
class _StoreButton extends StatelessWidget {
  final VoidCallback onTap;
  const _StoreButton({required this.onTap});
  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF111111),
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Container(
          height: 62,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFA6A6A6), width: 1.2)),
          child: Row(children: [
            const Icon(Icons.shop_two_rounded, color: Colors.white, size: 30),
            const SizedBox(width: 12),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('حمّله الآن من', style: TextStyle(color: Colors.white.withOpacity(.85), fontSize: 11.5, fontWeight: FontWeight.w600)),
                const Text('Google Play', textDirection: TextDirection.ltr, style: TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w800, height: 1.1)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}
