import 'dart:async';
import 'package:flutter/material.dart';
import '../prefs.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'app_drawer.dart';

String _dt(int ts) {
  final d = DateTime.fromMillisecondsSinceEpoch(ts);
  return '${d.year}/${d.month.toString().padLeft(2, '0')}/${d.day.toString().padLeft(2, '0')}';
}

/// الخدمات المكتملة لمقدم الخدمة: ملخص حسب النوع ثم القائمة بالتواريخ
class ProviderJobsScreen extends StatefulWidget {
  final String id;
  final String name;
  const ProviderJobsScreen({super.key, required this.id, required this.name});
  @override
  State<ProviderJobsScreen> createState() => _ProviderJobsState();
}

class _ProviderJobsState extends State<ProviderJobsScreen> {
  List? _l;
  Object? _err;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _err = null);
    try {
      final r = await Api.rpc('provider_public_jobs', {'p_id': widget.id});
      if (mounted) setState(() => _l = (r is List) ? r : []);
    } catch (e) {
      if (mounted) setState(() => _err = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = _l;
    final by = <String, int>{};
    final icon = <String, String>{};
    for (final x in l ?? const []) {
      final s = (x['service'] ?? '').toString();
      by[s] = (by[s] ?? 0) + 1;
      icon[s] = (x['icon'] ?? '🔧').toString();
    }
    final keys = by.keys.toList()..sort((a, b) => by[b]!.compareTo(by[a]!));
    return Scaffold(
      appBar: bar('الخدمات المكتملة'),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : l == null
              ? const Center(child: CircularProgressIndicator())
              : l.isEmpty
                  ? const Empty('لم تُسجَّل خدمات مؤكدة بعد', icon: Icons.task_alt_rounded)
                  : ListView(padding: const EdgeInsets.all(16), children: [
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(color: const Color(0xFFE8F6EE), borderRadius: BorderRadius.circular(16)),
                        child: Row(children: [
                          const Icon(Icons.verified_rounded, color: C.green),
                          const SizedBox(width: 10),
                          Expanded(child: Text('${widget.name} أكمل ${l.length} خدمة مؤكدة من الطرفين (الزبون ومقدم الخدمة).', style: const TextStyle(height: 1.6, fontWeight: FontWeight.w700))),
                        ]),
                      ),
                      const SizedBox(height: 14),
                      const Text('حسب نوع الخدمة', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                      const SizedBox(height: 8),
                      Wrap(spacing: 8, runSpacing: 8, children: [
                        for (final k in keys)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: C.hair)),
                            child: Row(mainAxisSize: MainAxisSize.min, children: [Text(icon[k]!, style: const TextStyle(fontSize: 18)), const SizedBox(width: 6), Text('$k  ${by[k]}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))]),
                          ),
                      ]),
                      const SizedBox(height: 16),
                      const Text('آخر الخدمات', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                      const SizedBox(height: 8),
                      for (final x in l)
                        Container(
                          margin: const EdgeInsets.only(bottom: 6),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: C.hair)),
                          child: Row(children: [
                            Text((x['icon'] ?? '🔧').toString(), style: const TextStyle(fontSize: 22)),
                            const SizedBox(width: 10),
                            Expanded(child: Text((x['service'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.w700))),
                            Text(_dt(x['ts'] as int), style: const TextStyle(fontSize: 12, color: C.mute)),
                            const SizedBox(width: 6),
                            const Icon(Icons.check_circle_rounded, size: 18, color: C.green),
                          ]),
                        ),
                    ]),
    );
  }
}

/// كل آراء الزبائن
class ProviderReviewsScreen extends StatefulWidget {
  final String id;
  final int? pct;
  const ProviderReviewsScreen({super.key, required this.id, this.pct});
  @override
  State<ProviderReviewsScreen> createState() => _ProviderReviewsState();
}

class _ProviderReviewsState extends State<ProviderReviewsScreen> {
  List? _l;
  Object? _err;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _err = null);
    try {
      final r = await Api.rpc('provider_public_reviews', {'p_id': widget.id});
      if (mounted) setState(() => _l = (r is List) ? r : []);
    } catch (e) {
      if (mounted) setState(() => _err = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = _l;
    return Scaffold(
      appBar: bar('التقييمات'),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : l == null
              ? const Center(child: CircularProgressIndicator())
              : l.isEmpty
                  ? const Empty('لا توجد آراء بعد. التقييم اختياري ويضيفه الزبون بعد الخدمة.', icon: Icons.star_outline_rounded)
                  : ListView(padding: const EdgeInsets.all(16), children: [
                      if (widget.pct != null)
                        Padding(padding: const EdgeInsets.only(bottom: 10), child: Text('رضا العملاء ${widget.pct}% — من ${l.length} رأي', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15))),
                      for (final r in l)
                        Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Row(children: [
                              if (r['stars'] != null) ...List.generate(5, (i) => Icon(i < (r['stars'] as num) ? Icons.star_rounded : Icons.star_outline_rounded, size: 18, color: const Color(0xFFF5A623))),
                              if (r['stars'] == null) const Text('بلا تقييم بالنجوم', style: TextStyle(color: C.mute, fontSize: 12)),
                              const Spacer(),
                              Icon(r['success'] == true ? Icons.check_circle_rounded : Icons.cancel_rounded, size: 16, color: r['success'] == true ? C.green : C.red),
                              const SizedBox(width: 4),
                              Text(r['success'] == true ? 'خدمة ناجحة' : 'لم تنجح', style: TextStyle(fontSize: 12, color: r['success'] == true ? C.green : C.red, fontWeight: FontWeight.w700)),
                            ]),
                            if ((r['name'] ?? '').toString().isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(r['name'].toString(), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12.5, color: C.navy))),
                            if ((r['comment'] ?? '').toString().isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(r['comment'].toString(), style: const TextStyle(height: 1.6))),
                            Padding(padding: const EdgeInsets.only(top: 6), child: Text(_dt(r['ts'] as int), style: const TextStyle(fontSize: 11, color: C.mute))),
                          ]),
                        ),
                    ]),
    );
  }
}

/// شرح سرعة الرد
class ReplySpeedScreen extends StatelessWidget {
  final int? pct;
  final String name;
  const ReplySpeedScreen({super.key, required this.pct, required this.name});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: bar('سرعة الرد'),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(color: const Color(0xFFE3F0FD), borderRadius: BorderRadius.circular(18)),
          child: Column(children: [
            Text(pct == null ? '—' : '$pct%', style: const TextStyle(fontSize: 44, fontWeight: FontWeight.w800, color: C.blue)),
            const SizedBox(height: 4),
            Text(pct == null ? 'لم تظهر النسبة بعد' : '$name يردّ على طلبات الزبائن خلال 15 دقيقة بهذه النسبة', textAlign: TextAlign.center, style: const TextStyle(height: 1.6, fontWeight: FontWeight.w700)),
          ]),
        ),
        const SizedBox(height: 14),
        for (final t in const [
          'نحسب كم طلبًا قبِله مقدم الخدمة أو ردّ عليه خلال 15 دقيقة من وصوله.',
          'النسبة تظهر بعد 3 طلبات على الأقل حتى تكون عادلة.',
          'كلما زادت النسبة فهو أسرع في الرد، وتقلّ فرصة أن تنتظر طويلًا.',
          'إن لم يرد بسرعة فيمكنك دائمًا طلب الخدمة من مقدم آخر في نفس الوقت.',
        ])
          Padding(padding: const EdgeInsets.only(bottom: 10), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [const Icon(Icons.bolt_rounded, size: 18, color: C.blue), const SizedBox(width: 8), Expanded(child: Text(t, style: const TextStyle(height: 1.6)))])),
      ]),
    );
  }
}

/// معرض الأعمال السابقة: سلايد تلقائي كل 3 ثوانٍ، يتوقف عند التحريك اليدوي
class PortfolioViewScreen extends StatefulWidget {
  final String id;
  final String name;
  final String years;
  const PortfolioViewScreen({super.key, required this.id, required this.name, required this.years});
  @override
  State<PortfolioViewScreen> createState() => _PortfolioViewState();
}

class _PortfolioViewState extends State<PortfolioViewScreen> {
  List? _l;
  Object? _err;
  final PageController _pc = PageController();
  Timer? _t;
  int _i = 0;
  bool _manual = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _t?.cancel();
    _pc.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _err = null);
    try {
      final r = await Api.rpc('provider_public_portfolio', {'p_id': widget.id});
      if (!mounted) return;
      setState(() => _l = (r is List) ? r : []);
      _auto();
    } catch (e) {
      if (mounted) setState(() => _err = e);
    }
  }

  void _auto() {
    _t?.cancel();
    if (_manual || (_l?.length ?? 0) < 2) return;
    _t = Timer.periodic(const Duration(seconds: 3), (_) {
      if (!mounted || _manual || !_pc.hasClients) return;
      _pc.animateToPage((_i + 1) % _l!.length, duration: const Duration(milliseconds: 450), curve: Curves.easeInOut);
    });
  }

  void _stop() {
    _manual = true;
    _t?.cancel();
  }

  void _go(int to) {
    _stop();
    final n = _l!.length;
    _pc.animateToPage((to + n) % n, duration: const Duration(milliseconds: 350), curve: Curves.easeInOut);
  }

  @override
  Widget build(BuildContext context) {
    final l = _l;
    return Scaffold(
      appBar: bar('معرض الأعمال'),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : l == null
              ? const Center(child: CircularProgressIndicator())
              : ListView(padding: const EdgeInsets.all(16), children: [
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: const Color(0xFFE3F0FD), borderRadius: BorderRadius.circular(16)),
                    child: Row(children: [
                      const Icon(Icons.workspace_premium_rounded, color: C.blue),
                      const SizedBox(width: 10),
                      Expanded(child: Text('${widget.name} — ${widget.years} سنة خبرة', style: const TextStyle(fontWeight: FontWeight.w800, height: 1.5))),
                    ]),
                  ),
                  const SizedBox(height: 14),
                  if (l.isEmpty)
                    const Padding(padding: EdgeInsets.symmetric(vertical: 40), child: Empty('لم يضف صور أعمال سابقة بعد', icon: Icons.photo_library_outlined))
                  else ...[
                    const Text('أعمال سابقة (داخل التطبيق وخارجه)', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                    const SizedBox(height: 10),
                    Stack(alignment: Alignment.center, children: [
                      SizedBox(
                        height: 300,
                        child: Listener(
                          onPointerDown: (_) => _stop(),
                          child: PageView.builder(
                            controller: _pc,
                            itemCount: l.length,
                            onPageChanged: (i) => setState(() => _i = i),
                            itemBuilder: (_, i) {
                              final b = photoBytes((l[i]['img'] ?? '').toString());
                              return Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 4),
                                child: ClipRRect(borderRadius: BorderRadius.circular(18), child: b == null ? Container(color: C.hair, child: const Icon(Icons.image_not_supported_outlined)) : Reinvert(child: Image.memory(b, fit: BoxFit.cover, width: double.infinity))),
                              );
                            },
                          ),
                        ),
                      ),
                      if (l.length > 1) ...[
                        Positioned(right: 8, child: _arrow(Icons.chevron_right_rounded, () => _go(_i - 1))),
                        Positioned(left: 8, child: _arrow(Icons.chevron_left_rounded, () => _go(_i + 1))),
                      ],
                    ]),
                    const SizedBox(height: 12),
                    Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                        decoration: BoxDecoration(color: C.hair, borderRadius: BorderRadius.circular(10)),
                        child: Text('${_i + 1} / ${l.length}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: C.mute)),
                      ),
                    ),
                    const SizedBox(height: 10),
                    if ((l[_i]['cap'] ?? '').toString().isNotEmpty)
                      Text((l[_i]['cap'] ?? '').toString(), textAlign: TextAlign.center, style: const TextStyle(height: 1.7, fontSize: 14.5, color: Color(0xFF3B4A5A))),
                  ],
                ]),
    );
  }

  Widget _arrow(IconData i, VoidCallback f) => Material(
        color: Colors.black.withOpacity(.38),
        shape: const CircleBorder(),
        child: InkWell(customBorder: const CircleBorder(), onTap: f, child: Padding(padding: const EdgeInsets.all(6), child: Icon(i, color: Colors.white, size: 26))),
      );
}
