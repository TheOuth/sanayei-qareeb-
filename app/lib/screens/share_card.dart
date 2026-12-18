import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:share_plus/share_plus.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';

/// بطاقة مقدم الخدمة كصورة جاهزة للمشاركة (واتساب وغيره) مع رابط الملف.
Future<void> showShareCard(BuildContext context, Map p) {
  return showDialog(context: context, builder: (_) => _ShareCardDialog(p: p));
}

class _ShareCardDialog extends StatefulWidget {
  final Map p;
  const _ShareCardDialog({required this.p});
  @override
  State<_ShareCardDialog> createState() => _ShareCardDialogState();
}

class _ShareCardDialogState extends State<_ShareCardDialog> {
  final _key = GlobalKey();
  bool _busy = false;

  String get _link => Config.profileLink(widget.p['username']);
  String get _text => '${widget.p['name']} على ساهلة\n$_link';

  Future<void> _shareImage() async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final b = _key.currentContext!.findRenderObject() as RenderRepaintBoundary;
      final img = await b.toImage(pixelRatio: 3);
      final data = await img.toByteData(format: ui.ImageByteFormat.png);
      if (data == null) throw 'x';
      final bytes = data.buffer.asUint8List();
      await Share.shareXFiles([XFile.fromData(bytes, mimeType: 'image/png', name: 'sahla-card.png')], text: _text);
    } catch (_) {
      await Share.share(_text);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 24),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(14),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          FittedBox(child: RepaintBoundary(key: _key, child: _card(widget.p))),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: _busy ? null : _shareImage,
              icon: const Icon(Icons.image_rounded, size: 18),
              label: Text(_busy ? 'جارٍ التجهيز...' : 'مشاركة البطاقة كصورة'),
            ),
          ),
          const SizedBox(height: 6),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () => Share.share(_text),
              icon: const Icon(Icons.link_rounded, size: 18),
              label: const Text('مشاركة الرابط فقط'),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _card(Map p) {
    const navy = Color(0xFF0F2A4A);
    const blue = Color(0xFF2B8CF0);
    final sv0 = ((p['services'] as List?) ?? const []).isNotEmpty ? Meta.serviceName((p['services'] as List).first.toString()) : '';
    final city = Meta.cityName((p['city_id'] ?? '').toString());
    final head = [if (sv0.isNotEmpty) sv0, if (city.isNotEmpty) city].join(' · ');
    final r = p['rating'] as num?;
    final tier = (p['tier'] ?? '').toString();
    final ring = tier == 'gold' ? const Color(0xFFF2B40C) : tier == 'green' ? const Color(0xFF34B25A) : blue;
    Widget stat(String v, String l) => Expanded(
          child: Column(children: [
            Text(v, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: navy)),
            const SizedBox(height: 1),
            Text(l, style: const TextStyle(fontSize: 9.5, color: Color(0xFF5B6F86), fontWeight: FontWeight.w600)),
          ]),
        );
    Widget div() => Container(width: 1, height: 28, color: const Color(0xFFD5E3F5));
    return Directionality(
      textDirection: TextDirection.rtl,
      child: SizedBox(
        width: 360,
        height: 450,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(22),
          child: Stack(children: [
            Positioned.fill(child: Container(decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: [Color(0xFF2B8CF0), Color(0xFF154FA8)])))),
            Positioned(top: -50, right: -60, child: Container(width: 150, height: 150, decoration: const BoxDecoration(shape: BoxShape.circle, color: Color(0x12FFFFFF)))),
            Positioned(bottom: -70, left: -50, child: Container(width: 190, height: 190, decoration: const BoxDecoration(shape: BoxShape.circle, color: Color(0x12FFFFFF)))),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 14),
              child: Column(children: [
                const Row(children: [
                  Text('ساهلة', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w900)),
                  Spacer(),
                  Text('خدمتك أسهل وأقرب', style: TextStyle(color: Color(0xDDFFFFFF), fontSize: 10.5, fontWeight: FontWeight.w700)),
                ]),
                const SizedBox(height: 12),
                Expanded(
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 10),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(19), boxShadow: const [BoxShadow(color: Color(0x59081E46), blurRadius: 18, offset: Offset(0, 6))]),
                    child: Column(children: [
                      Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
                        Container(
                          padding: const EdgeInsets.all(4),
                          decoration: BoxDecoration(shape: BoxShape.circle, color: ring),
                          child: ClipOval(child: Avatar(photo: p['photo'], name: p['name'] ?? '', size: 74)),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Row(children: [
                              Flexible(child: Text('${p['name'] ?? ''}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, height: 1.25, fontWeight: FontWeight.w800, color: navy))),
                              const SizedBox(width: 5),
                              TierBadge(p: p, size: 19),
                            ]),
                            if (head.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 3), child: Text(head, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: blue, fontWeight: FontWeight.w700, fontSize: 12.5))),
                            if ((p['username'] ?? '').toString().isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text('@${p['username']}', textDirection: TextDirection.ltr, style: const TextStyle(color: Color(0xFF7A8CA3), fontWeight: FontWeight.w600, fontSize: 11))),
                          ]),
                        ),
                      ]),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        decoration: BoxDecoration(color: const Color(0xFFF2F7FE), borderRadius: BorderRadius.circular(12)),
                        child: Row(children: [
                          stat('${p['jobs'] ?? 0}', 'خدمة مكتملة'),
                          div(),
                          stat(r == null ? '—' : '${(r / 5 * 100).round()}%', 'التقييم'),
                          div(),
                          stat('${p['views'] ?? 0}', 'مشاهدة'),
                        ]),
                      ),
                      const Spacer(),
                      Container(
                        padding: const EdgeInsets.all(7),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFD5E3F5))),
                        child: QrImageView(
                          data: _link,
                          size: 112,
                          padding: EdgeInsets.zero,
                          backgroundColor: Colors.white,
                          eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: navy),
                          dataModuleStyle: const QrDataModuleStyle(dataModuleShape: QrDataModuleShape.square, color: navy),
                        ),
                      ),
                      const SizedBox(height: 7),
                      const Text('امسح الرمز لفتح ملفي في ساهلة', style: TextStyle(color: navy, fontWeight: FontWeight.w800, fontSize: 11.5)),
                      Text(_link.replaceFirst('https://', ''), textDirection: TextDirection.ltr, style: const TextStyle(color: Color(0xFF1B5FC4), fontWeight: FontWeight.w700, fontSize: 10)),
                    ]),
                  ),
                ),
                const SizedBox(height: 10),
                const Text('اطلب الخدمة من أقرب مقدم خدمة ليك', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}
