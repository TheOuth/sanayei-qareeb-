import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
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
          RepaintBoundary(key: _key, child: _card(widget.p)),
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
    final svc = ((p['services'] as List?) ?? const []).take(3).map((e) => Meta.serviceName(e.toString())).where((e) => e.isNotEmpty).join(' · ');
    final r = p['rating'] as num?;
    final jobs = (p['jobs'] ?? 0);
    final views = (p['views'] ?? 0);
    Widget stat(String v, String l) => Expanded(
          child: Column(children: [
            Text(v, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFF0F2A4A))),
            const SizedBox(height: 2),
            Text(l, style: const TextStyle(fontSize: 11.5, color: Color(0xFF5B6F86), fontWeight: FontWeight.w600)),
          ]),
        );
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          gradient: const LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: [Color(0xFF2B8CF0), Color(0xFF1B5FC4)]),
        ),
        padding: const EdgeInsets.all(14),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Row(children: [
            Text('ساهلة', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
            Spacer(),
            Text('خدمتك أسهل وأقرب', style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w700)),
          ]),
          const SizedBox(height: 12),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(14, 18, 14, 14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
            child: Column(children: [
              Avatar(photo: p['photo'], name: p['name'] ?? '', size: 84),
              const SizedBox(height: 10),
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                Flexible(child: Text('${p['name'] ?? ''}', maxLines: 2, textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFF0F2A4A)))),
                const SizedBox(width: 6),
                TierBadge(p: p, size: 22),
              ]),
              if (svc.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(svc, textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF2B8CF0), fontWeight: FontWeight.w700, fontSize: 13.5))),
              const SizedBox(height: 14),
              Row(children: [
                stat('$jobs', 'خدمة مكتملة'),
                stat(r == null ? '—' : '${(r / 5 * 100).round()}%', 'التقييم'),
                stat('$views', 'مشاهدة'),
              ]),
              const SizedBox(height: 14),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 10),
                decoration: BoxDecoration(color: const Color(0xFFEAF3FE), borderRadius: BorderRadius.circular(12)),
                child: Text(_link.replaceFirst('https://', ''), textDirection: TextDirection.ltr, textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF1B5FC4), fontWeight: FontWeight.w700, fontSize: 12.5)),
              ),
            ]),
          ),
          const SizedBox(height: 10),
          const Text('اطلب الخدمة من أقرب مقدم خدمة ليك', style: TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w700)),
        ]),
      ),
    );
  }
}
