import 'dart:async';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'prefs.dart';
import 'package:url_launcher/url_launcher.dart';
import 'core.dart';
import 'theme.dart';
import 'widgets.dart';

/// بنر إعلاني في الرئيسية: صور بلا نص من لوحة المدير. يتحرك تلقائيًا، وأي تحريك يدوي يوقفه مدة كافية.
class HomeBanner extends StatefulWidget {
  const HomeBanner({super.key});
  @override
  State<HomeBanner> createState() => _HomeBannerState();
}

class _HomeBannerState extends State<HomeBanner> {
  List<Uint8List> _imgs = [];
  List<String> _urls = [];
  final PageController _pc = PageController();
  Timer? _t;
  int _i = 0;
  DateTime _pausedUntil = DateTime.fromMillisecondsSinceEpoch(0);

  @override
  void initState() {
    super.initState();
    final c = Store.cacheGet('banners');
    if (c is List) _set(c);
    _load();
    _t = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!mounted || _imgs.length < 2 || !_pc.hasClients) return;
      if (DateTime.now().isBefore(_pausedUntil)) return;
      _pc.animateToPage((_i + 1) % _imgs.length, duration: const Duration(milliseconds: 500), curve: Curves.easeInOut);
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    _pc.dispose();
    super.dispose();
  }

  void _set(List l) {
    final out = <Uint8List>[];
    final us = <String>[];
    for (final e in l) {
      final b = photoBytes(e is Map ? (e['img'] ?? '').toString() : null);
      if (b != null) {
        out.add(b);
        final u = e is Map ? (e['url'] ?? '').toString() : '';
        us.add(RegExp(r'^https://\S+$', caseSensitive: false).hasMatch(u) ? u : '');
      }
    }
    _imgs = out;
    _urls = us;
    if (_i >= out.length) _i = 0;
  }

  Future<void> _load() async {
    try {
      final r = await Api.rpc('list_banners', {'p_for': 'app'});
      if (r is List) {
        await Store.cachePut('banners', r);
        if (mounted) setState(() => _set(r));
      }
    } catch (_) {}
  }

  void _manual(int to) {
    _pausedUntil = DateTime.now().add(const Duration(seconds: 25));
    final n = _imgs.length;
    _pc.animateToPage((to + n) % n, duration: const Duration(milliseconds: 350), curve: Curves.easeInOut);
  }

  Future<void> _open(int i) async {
    if (i >= _urls.length || _urls[i].isEmpty) return;
    try {
      await launchUrl(Uri.parse(_urls[i]), mode: LaunchMode.externalApplication);
    } catch (_) {}
  }

  Widget _arrow(IconData i, VoidCallback f) => GestureDetector(
        onTap: f,
        child: Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(color: Colors.black.withOpacity(.32), shape: BoxShape.circle),
          child: Icon(i, color: Colors.white, size: 20),
        ),
      );

  @override
  Widget build(BuildContext context) {
    if (_imgs.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
      child: AspectRatio(
        aspectRatio: 3,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: Reinvert(child: Stack(children: [
            Positioned.fill(
              child: Listener(
                onPointerDown: (_) => _pausedUntil = DateTime.now().add(const Duration(seconds: 25)),
                child: PageView.builder(
                  controller: _pc,
                  itemCount: _imgs.length,
                  onPageChanged: (i) => setState(() => _i = i),
                  itemBuilder: (_, i) => GestureDetector(onTap: () => _open(i), child: Image.memory(_imgs[i], fit: BoxFit.cover, width: double.infinity, height: double.infinity, gaplessPlayback: true)),
                ),
              ),
            ),
            if (_imgs.length > 1) ...[
              Positioned(right: 6, top: 0, bottom: 0, child: Center(child: _arrow(Icons.chevron_right_rounded, () => _manual(_i - 1)))),
              Positioned(left: 6, top: 0, bottom: 0, child: Center(child: _arrow(Icons.chevron_left_rounded, () => _manual(_i + 1)))),
              Positioned(
                bottom: 5,
                left: 0,
                right: 0,
                child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  for (var k = 0; k < _imgs.length; k++)
                    Container(margin: const EdgeInsets.symmetric(horizontal: 2), width: k == _i ? 12 : 5, height: 5, decoration: BoxDecoration(color: Colors.white.withOpacity(k == _i ? .95 : .55), borderRadius: BorderRadius.circular(3))),
                ]),
              ),
            ],
          ])),
        ),
      ),
    );
  }
}
