import 'dart:async';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import '../guide.dart';
import '../urlsync_stub.dart' if (dart.library.html) '../urlsync_web.dart';
import 'package:share_plus/share_plus.dart';
import 'app_drawer.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import '../push.dart';
import 'requests.dart';
import 'provider_details.dart';
import 'share_card.dart';

class ProviderScreen extends StatefulWidget {
  final String id;
  final String? service;
  const ProviderScreen({super.key, required this.id, this.service});
  @override
  State<ProviderScreen> createState() => _ProviderScreenState();
}

class _ProviderScreenState extends State<ProviderScreen> {
  Map? _p;
  Object? _err;

  @override
  void initState() {
    super.initState();
    _load();
    _loadMyReq();
  }

  /// طلبي الحالي عند مقدم الخدمة هذا (بانتظار الرد أو مقبول) لإظهاره أعلى الملف وفي الزر
  Map? _myReq;
  Timer? _reqT;

  Future<void> _loadMyReq() async {
    try {
      final r = Store.notMine(await Api.rpc('my_requests', {'p_anon': Store.anon}) as List);
      Map? found;
      for (final x in r) {
        final m = x as Map;
        if (m['provider_id'].toString() != widget.id) continue;
        final a = (m['accept'] ?? '').toString();
        final st = (m['status'] ?? 'new').toString();
        if (a == 'pending' || (a == 'accepted' && st == 'new')) {
          found = m;
          break;
        }
      }
      if (!mounted) return;
      setState(() => _myReq = found);
      _reqT?.cancel();
      if (found != null && found['accept'] == 'pending') _reqT = Timer(const Duration(seconds: 20), _loadMyReq);
    } catch (_) {}
  }

  Widget _reqBanner() {
    final m = _myReq;
    if (m == null || widget.id == Store.pid) return const SizedBox.shrink();
    final pend = m['accept'] == 'pending';
    final col = pend ? C.blue : C.green;
    final bar = Material(
      color: col.withOpacity(.10),
      child: InkWell(
        onTap: () => openPage('RequestsScreen', () => const RequestsScreen()).then((_) => _loadMyReq()),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(children: [
            Icon(pend ? Icons.hourglass_top_rounded : Icons.check_circle_rounded, color: col, size: 20),
            const SizedBox(width: 8),
            Expanded(child: Text(pend ? 'تم طلب الخدمة، يرجى انتظار الرد' : 'قبل مقدم الخدمة طلبك. تجد رقمه في «طلباتي»', style: TextStyle(color: col, fontWeight: FontWeight.w700))),
            Icon(Icons.chevron_left_rounded, color: col),
          ]),
        ),
      ),
    );
    if (!pend) return bar;
    return Column(mainAxisSize: MainAxisSize.min, children: [
      bar,
      Material(
        color: C.red.withOpacity(.10),
        child: InkWell(
          onTap: _cancelReq,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Row(children: [
              Icon(Icons.cancel_rounded, color: C.red, size: 20),
              const SizedBox(width: 8),
              Expanded(child: Text('إلغاء الطلب', style: TextStyle(color: C.red, fontWeight: FontWeight.w700))),
              Icon(Icons.chevron_left_rounded, color: C.red),
            ]),
          ),
        ),
      ),
    ]);
  }

  Future<void> _cancelReq() async {
    final m = _myReq;
    if (m == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (dctx) => AlertDialog(
        title: const Text('إلغاء الطلب'),
        content: const Text('هل تريد إلغاء طلبك لهذه الخدمة؟'),
        actions: [
          FilledButton(onPressed: () => Navigator.pop(dctx, false), child: const Text('رجوع')),
          TextButton(style: TextButton.styleFrom(foregroundColor: C.red), onPressed: () => Navigator.pop(dctx, true), child: const Text('نعم، ألغِ')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.rpc('cancel_request', {'p_request': m['id'], 'p_anon': Store.anon});
      if (mounted) setState(() => _myReq = null);
      _loadMyReq();
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
  }

  bool _viewed = false;
  Future<void> _load() async {
    setState(() => _err = null);
    try {
      final l = Store.loc;
      final r = await Api.rpc('get_provider', {'p_id': widget.id, 'p_lat': l?['lat'], 'p_lng': l?['lng']});
      if (mounted) setState(() => _p = (r is Map) ? r : {});
      if (!_viewed && r is Map && widget.id != Store.pid) { _viewed = true; Api.rpc('record_view', {'p_id': widget.id, 'p_viewer': Store.anon}).catchError((_) {}); }
      if (kIsWeb && r is Map && r['username'] != null && mounted) setBrowserPath('/sahla/${r['username']}');
    } catch (e) {
      if (mounted) setState(() => _err = e);
    }
  }

  @override
  void dispose() {
    _reqT?.cancel();
    if (kIsWeb) setBrowserPath('/sahla/');
    super.dispose();
  }

  bool _sending = false;

  Future<String?> _pickService(Map p) async {
    final list = (p['services'] as List).map((e) => e.toString()).toList();
    if (widget.service != null && list.contains(widget.service)) return widget.service;
    if (list.length == 1) return list[0];
    return showModalBottomSheet<String>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Padding(padding: EdgeInsets.all(16), child: Text('ما الخدمة التي تحتاجها؟', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16))),
          for (final s in list) ListTile(title: Text(Meta.serviceName(s)), onTap: () => Navigator.pop(ctx, s)),
          const SizedBox(height: 8),
        ]),
      ),
    );
  }

  String _offTitle(Map p) => switch (p['off']) {
        'hours' => 'مقدم الخدمة خارج وقت عمله',
        'busy' => 'مقدم الخدمة غير متاح حاليًا',
        _ => 'مقدم الخدمة غير متصل الآن',
      };

  String _offMsg(Map p) {
    final tail = 'يمكنك إرسال الطلب إذا كنت تريد الاتفاق على الخدمة وتنفيذها في وقت آخر، أو اختيار مقدم خدمة آخر متاح للعمل الآن.';
    switch (p['off']) {
      case 'hours':
        return 'ساعات عمله من ${t12(p['from'])} إلى ${t12(p['to'])}.\n\n$tail';
      case 'busy':
        return 'حدّد مقدم الخدمة نفسه «غير متاح» في الوقت الحالي، وقد يتأخر في الرد.\n\n$tail';
      default:
        return 'لم يفتح مقدم الخدمة التطبيق منذ فترة، وقد يتأخر في رؤية طلبك.\n\n$tail';
    }
  }

  Future<void> _request() async {
    final p = _p!;
    final sid = await _pickService(p);
    if (sid == null || !mounted) return;
    if (p['off'] != null) {
      final go = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          icon: const Icon(Icons.schedule_rounded, color: Color(0xFFB45309), size: 34),
          title: Text(_offTitle(p), textAlign: TextAlign.center),
          content: Text(_offMsg(p), style: const TextStyle(height: 1.7)),
          actionsAlignment: MainAxisAlignment.center,
          actionsOverflowAlignment: OverflowBarAlignment.center,
          actions: [
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('أرسل الطلب لوقت آخر')),
            OutlinedButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('اختيار مقدم خدمة آخر متاح الآن')),
          ],
        ),
      );
      if (go != true || !mounted) return;
    }
    if (!mounted) return;
    if (!await showSafetyConfirm(context, provider: false, ok: 'فهمت، أرسل الطلب') || !mounted) return;
    setState(() => _sending = true);
    try {
      final l = Store.loc;
      final r = await Api.rpc('create_request', {'p': {'provider_id': p['id'], 'anon_id': Store.anon, 'client_pid': Store.pid, 'account_id': Store.aid, 'account_token': Store.atoken, 'service': sid, 'hood': Store.hood, 'landmark': Store.landmark, 'city_id': l?['city_id'] ?? p['city_id']}});
      final existing = r is Map && r['existing'] == true;
      Push.syncClient();
      Store.refreshReqBadge();
      _loadMyReq();
      if (!mounted) return;
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(existing ? 'لديك طلب قائم عند مقدم الخدمة هذا' : 'تم إرسال طلبك'),
          content: Text(existing ? 'طلبك السابق ما زال قائمًا (قيد الانتظار أو مقبول)، تجده في "طلباتي". يمكنك إرسال طلب جديد بعد إنهائه أو انتهاء مدته.' : 'سيظهر لك رقم مقدم الخدمة وواتساب في "طلباتي" بمجرد أن يضغط "قبول". يمكنك طلب الخدمة من أكثر من مقدم خدمة، ومن يرد أولًا تبدأ معه.\n\nتنبيه: لا تحوّل أي مبلغ ولا تدفع قبل انتهاء الخدمة وتسلّمها؛ الدفع وجهًا لوجه.', style: TextStyle(height: 1.6)),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('البقاء هنا')),
            FilledButton(
              onPressed: () {
                Navigator.pop(ctx);
                openPage('RequestsScreen', () => const RequestsScreen());
              },
              child: const Text('طلباتي'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _report() {
    final c = TextEditingController();
    String? err;
    showDialog(
      context: context,
      builder: (dctx) => StatefulBuilder(
        builder: (dctx, setS) => AlertDialog(
          title: const Text('إبلاغ عن هذا المستخدم'),
          content: TextField(controller: c, maxLines: 4, maxLength: 300, onChanged: (_) { if (err != null) setS(() => err = null); }, decoration: InputDecoration(hintText: 'اكتب ملاحظاتك عن المشكلة', errorText: err)),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dctx), child: const Text('إلغاء')),
            FilledButton(
              onPressed: () async {
                if (c.text.trim().length < 3) { setS(() => err = 'اكتب سبب البلاغ (3 أحرف على الأقل)'); return; }
                final reason = c.text.trim();
                Navigator.pop(dctx);
                try {
                  await Api.rpc('report_provider', {'p_id': widget.id, 'p_anon': Store.anon, 'p_reason': reason, 'p_acc': Store.aid, 'p_acc_token': Store.atoken, 'p_pid': Store.pid, 'p_ptoken': Store.token});
                  if (mounted) toast(context, 'وصلنا بلاغك، شكرًا');
                } catch (e) {
                  if (mounted) toast(context, errMsg(e));
                }
              },
              child: const Text('إرسال'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = _p;
    return Scaffold(
      drawer: const AppDrawer(current: 'home'),
      floatingActionButton: const GuideFab('مقدم الخدمة'), floatingActionButtonLocation: GuideFab.loc, appBar: bar(
        'مقدم الخدمة',
        actions: [
          if (p != null && p.isNotEmpty && p['username'] != null)
            IconButton(
              icon: const Icon(Icons.share_rounded),
              onPressed: () => showShareCard(context, p),
            ),
          if (p != null && p.isNotEmpty) IconButton(icon: const Icon(Icons.flag_outlined), onPressed: _report),
        ],
      ),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : p == null
              ? const Center(child: CircularProgressIndicator())
              : p.isEmpty
                  ? const Empty('مقدم الخدمة هذا غير متاح')
                  : Column(children: [_reqBanner(), Expanded(child: _body(p))]),
      bottomNavigationBar: (p == null || p.isEmpty || widget.id == Store.pid)
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)),
                  onPressed: _myReq != null
                      ? (_myReq!['accept'] == 'pending' ? null : () => openPage('RequestsScreen', () => const RequestsScreen()).then((_) => _loadMyReq()))
                      : ((p['state_closed'] != true && !_sending) ? _request : null),
                  icon: _sending
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Icon(_myReq == null ? Icons.handyman_rounded : (_myReq!['accept'] == 'pending' ? Icons.hourglass_top_rounded : Icons.check_circle_rounded)),
                  label: Text(p['state_closed'] == true ? 'غير متاحة حاليًا في هذه الولاية' : (_myReq == null ? 'طلب الخدمة' : (_myReq!['accept'] == 'pending' ? 'تم طلب الخدمة، يرجى انتظار الرد' : 'طلبك مقبول، افتح «طلباتي»'))),
                ),
              ),
            ),
    );
  }

  int _tab = 0;

  String _date(int ts) {
    final d = DateTime.fromMillisecondsSinceEpoch(ts);
    return '${d.year}/${d.month.toString().padLeft(2, '0')}/${d.day.toString().padLeft(2, '0')}';
  }

  Widget _ring(int? pct, Color col, {double size = 44}) => SizedBox(
        width: size,
        height: size,
        child: Stack(alignment: Alignment.center, children: [
          SizedBox(width: size, height: size, child: CircularProgressIndicator(value: pct == null ? 0 : pct / 100, strokeWidth: size / 9, backgroundColor: col.withOpacity(.15), valueColor: AlwaysStoppedAnimation(col))),
          Text(pct == null ? '—' : '$pct%', style: TextStyle(fontSize: size * .30, fontWeight: FontWeight.w800, color: pct == null ? C.mute : col)),
        ]),
      );

  Widget _statTile(Widget top, String label, String sub) => Expanded(
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 6),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
          child: Column(children: [
            SizedBox(height: 46, child: Center(child: top)),
            const SizedBox(height: 4),
            Text(label, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
            Text(sub, textAlign: TextAlign.center, maxLines: 2, style: const TextStyle(color: C.mute, fontSize: 11, height: 1.3)),
          ]),
        ),
      );

  Widget _infoRow(IconData i, String t, Color c) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Row(children: [
          Icon(i, size: 15, color: c),
          const SizedBox(width: 6),
          Expanded(child: Text(t, style: TextStyle(fontSize: 13, color: c, fontWeight: FontWeight.w700))),
        ]),
      );

  Widget _chip(IconData i, String t, Color c) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
        decoration: BoxDecoration(color: c.withOpacity(.10), borderRadius: BorderRadius.circular(12)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(i, size: 14, color: c), const SizedBox(width: 4), Text(t, style: TextStyle(fontSize: 12, color: c, fontWeight: FontWeight.w700))]),
      );

  Widget _tabs(int reviewsN) {
    Widget b(int i, String t) => Expanded(
          child: GestureDetector(
            onTap: () => setState(() => _tab = i),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(color: _tab == i ? C.blue : Colors.transparent, borderRadius: BorderRadius.circular(12)),
              child: Text(t, textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5, color: _tab == i ? Colors.white : C.mute)),
            ),
          ),
        );
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: const Color(0xFFE9F2FD), borderRadius: BorderRadius.circular(16)),
      child: Row(children: [b(0, 'الأعمال'), b(1, reviewsN > 0 ? 'التقييمات ($reviewsN)' : 'التقييمات'), b(2, 'معلومات')]),
    );
  }

  Widget _kpi(String v, String label, {VoidCallback? onTap}) => Expanded(
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
            decoration: BoxDecoration(color: Colors.white.withOpacity(.16), borderRadius: BorderRadius.circular(14)),
            child: Column(children: [
              Text(v, style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w800)),
              const SizedBox(height: 2),
              Text(label, style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w600)),
              SizedBox(height: 14, child: onTap == null ? null : const Icon(Icons.keyboard_arrow_down_rounded, size: 14, color: Color(0xFFEAF2FF))),
            ]),
          ),
        ),
      );

  Widget _hero(Map p, int jobs, num? rating, int rn, int? ratePct, int? replyPct, bool avail, String place) {
    final name = (p['name'] ?? '').toString();
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(22),
        gradient: const LinearGradient(colors: [Color(0xFF1B6EDB), Color(0xFF0B3F8F)], begin: Alignment.topRight, end: Alignment.bottomLeft),
      ),
      child: Column(children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Avatar(photo: p['photo'], name: name, size: 64),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              NameWithBadge(p: p, size: 20, onDark: true, style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800, color: Colors.white)),
              const SizedBox(height: 4),
              Text(((p['services'] as List?) ?? const []).map((e) => Meta.serviceName(e.toString())).take(4).join('، '), maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: const Color(0xFFEAF2FF), fontSize: 12.5, fontWeight: FontWeight.w600, height: 1.35)),
              const SizedBox(height: 6),
              Wrap(spacing: 10, runSpacing: 3, crossAxisAlignment: WrapCrossAlignment.center, children: [
                Row(mainAxisSize: MainAxisSize.min, children: [
                  Container(width: 8, height: 8, decoration: BoxDecoration(color: avail ? const Color(0xFF5CE08F) : Colors.white, shape: BoxShape.circle)),
                  const SizedBox(width: 4),
                  Text(avail ? 'متاح' : (p['off'] == 'hours' ? 'خارج الدوام' : 'غير متاح'), style: const TextStyle(fontSize: 11.5, color: Colors.white, fontWeight: FontWeight.w700)),
                ]),
                Text(place, style: const TextStyle(fontSize: 11.5, color: const Color(0xFFEAF2FF), fontWeight: FontWeight.w600)),
                if (joinedLabel(p['joined']) != null)
                  Row(mainAxisSize: MainAxisSize.min, children: [
                    const Icon(Icons.event_available_rounded, size: 13, color: Color(0xFFEAF2FF)),
                    const SizedBox(width: 3),
                    Text('عضو منذ ${joinedLabel(p['joined'])}', style: const TextStyle(fontSize: 11.5, color: Color(0xFFEAF2FF), fontWeight: FontWeight.w600)),
                  ]),
              ]),
            ]),
          ),
        ]),
        const SizedBox(height: 12),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _kpi('$jobs', 'مكتملة', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProviderJobsScreen(id: widget.id, name: name)))),
          const SizedBox(width: 6),
          _kpi(ratePct == null ? '—' : '$ratePct%', 'التقييم', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProviderReviewsScreen(id: widget.id, pct: ratePct)))),
          const SizedBox(width: 6),
          _kpi(replyPct == null ? '—' : '$replyPct%', 'سرعة الرد', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReplySpeedScreen(pct: replyPct, name: name)))),
          const SizedBox(width: 6),
          _kpi('${p['views'] ?? 0}', 'مشاهدة'),
          const SizedBox(width: 6),
          _kpi('${p['experience'] ?? 0}', 'سنة خبرة', onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => PortfolioViewScreen(id: widget.id, name: name, years: (p['experience'] ?? 0).toString())))),
        ]),
      ]),
    );
  }

  Widget _body(Map p) {
    final jobs = (p['jobs'] ?? 0) as int;
    final rn = (p['rating_n'] ?? 0) as int;
    final rating = p['rating'] as num?;
    final ratePct = rating == null ? null : (rating / 5 * 100).round();
    final replyPct = p['reply_pct'] == null ? null : (p['reply_pct'] as num).toInt().clamp(0, 100);
    final avail = p['available'] == true;
    final place = '${Meta.cityName((p['city_id'] ?? '').toString())}';
    Color rc(int? v) => v == null ? C.mute : (v >= 80 ? const Color(0xFF1A7F4B) : (v >= 50 ? const Color(0xFFB45309) : const Color(0xFFB42318)));
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.all(16), children: [
        _hero(p, jobs, rating, rn, ratePct, replyPct, avail, place),
        if ((p['bio'] ?? '').toString().isNotEmpty) ...[
          const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
            child: Text(p['bio'].toString(), style: const TextStyle(height: 1.7, color: Color(0xFF3B4A5A), fontSize: 13.5)),
          ),
        ],
        if (p['state_closed'] == true) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: const Color(0xFFFFE9E9), borderRadius: BorderRadius.circular(14)),
            child: const Row(children: [
              Icon(Icons.block_rounded, color: C.red),
              SizedBox(width: 8),
              Expanded(child: Text('الخدمة غير متاحة حاليًا في هذه الولاية.', style: TextStyle(color: C.red, fontWeight: FontWeight.w700))),
            ]),
          ),
        ],
        if (p['off'] != null && p['state_closed'] != true) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(color: const Color(0xFFFFF4DC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFF3D08A))),
            child: Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
              const Icon(Icons.schedule_rounded, size: 18, color: Color(0xFFB45309)),
              const SizedBox(width: 8),
              Expanded(child: Text('${_offTitle(p)}. يمكنك الطلب والاتفاق على وقت آخر.', style: const TextStyle(color: Color(0xFF7A3E00), height: 1.4, fontSize: 12.5, fontWeight: FontWeight.w600))),
            ]),
          ),
        ],
        const SizedBox(height: 14),
        _tabs(rn),
        const SizedBox(height: 12),
        if (_tab == 0) _worksTab(p),
        if (_tab == 1) _reviewsTab(p, ratePct, rc(ratePct)),
        if (_tab == 2) _infoTab(p),
        const SizedBox(height: 70),
      ]),
    );
  }

  /// تبويب الأعمال: الخدمات المنجزة لكل مهارة ثم آخر الأعمال
  Widget _worksTab(Map p) {
    final sj = (p['svc_jobs'] as Map?) ?? {};
    final list = (p['services'] as List).map((e) => e.toString()).toList();
    list.sort((a, b) => ((sj[b] ?? 0) as int).compareTo((sj[a] ?? 0) as int));
    final maxN = list.fold<int>(1, (m, id) => ((sj[id] ?? 0) as int) > m ? (sj[id] as int) : m);
    final history = (p['history'] as List?) ?? [];
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Text('المهارات والخدمات المنجزة', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
      const SizedBox(height: 8),
      for (final id in list)
        Builder(builder: (_) {
          final s = Meta.service(id);
          final n = (sj[id] ?? 0) as int;
          final col = Color(Meta.cat(s?.cat ?? 'other').color);
          return Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: n > 0 ? col.withOpacity(.35) : C.hair)),
            child: Row(children: [
              CircleAvatar(radius: 22, backgroundColor: col.withOpacity(.12), child: Text(s?.icon ?? '🔧', style: const TextStyle(fontSize: 22))),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(Meta.serviceName(id), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5)),
                  const SizedBox(height: 6),
                  LinearProgressIndicator(value: n == 0 ? 0 : (n / maxN).clamp(.08, 1).toDouble(), minHeight: 6, borderRadius: BorderRadius.circular(6), color: col, backgroundColor: col.withOpacity(.12)),
                ]),
              ),
              const SizedBox(width: 12),
              Column(children: [
                Text('$n', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: n > 0 ? C.green : C.mute)),
                Text(n > 0 ? 'مكتملة' : 'لم تُسجَّل', style: const TextStyle(fontSize: 11, color: C.mute)),
              ]),
            ]),
          );
        }),
      const SizedBox(height: 10),
      const Text('آخر الأعمال', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
      const SizedBox(height: 8),
      if (history.isEmpty) const Text('لا توجد أعمال بعد', style: TextStyle(color: C.mute)) else _historyGrid(history),
    ]);
  }

  /// تبويب التقييمات: ملخص ثم آخر الآراء
  Widget _reviewsTab(Map p, int? pct, Color col) {
    final reviews = (p['reviews'] as List?) ?? [];
    final ok = (p['ok'] ?? 0) as int, fail = (p['fail'] ?? 0) as int;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(children: [
            _ring(pct, col, size: 62),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(pct != null ? 'رضا العملاء $pct%' : 'لا توجد نسبة بعد', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                const SizedBox(height: 4),
                Text(pct != null ? 'محسوبة من متوسط تقييمات العملاء (من 5 نجوم).' : 'تظهر النسبة بعد 3 تقييمات على الأقل، حتى تكون عادلة.', style: const TextStyle(color: C.mute, fontSize: 12, height: 1.5)),
                const SizedBox(height: 6),
                Text('خدمات نجحت: $ok · لم تنجح: $fail', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
              ]),
            ),
          ]),
        ),
      ),
      const SizedBox(height: 10),
      if (reviews.isEmpty) const Padding(padding: EdgeInsets.all(8), child: Text('لا توجد آراء بعد. التقييم اختياري ويضيفه الزبون بعد الخدمة.', style: TextStyle(color: C.mute, height: 1.6))),
      for (final r in reviews)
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
            Padding(padding: const EdgeInsets.only(top: 6), child: Text(_date(r['ts'] as int), style: const TextStyle(fontSize: 11, color: C.mute))),
          ]),
        ),
      if (reviews.isNotEmpty) const Text('تُعرض آخر 5 آراء.', textAlign: TextAlign.center, style: TextStyle(color: C.mute, fontSize: 11.5)),
    ]);
  }

  Widget _infoTab(Map p) => Card(
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(8, 4, 8, 6), child: Align(alignment: Alignment.centerRight, child: Wrap(spacing: 8, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: [SeenLabel(p: p, size: 12), JoinedChip(p: p)]))),
            _kv('الحالة', p['available'] == true ? 'متاح الآن' : (p['off'] == 'hours' ? 'خارج وقت العمل' : 'غير متاح الآن')),
            _kv('المنطقة', '${Meta.cityName((p['city_id'] ?? '').toString())}'),
            _kv('ساعات العمل', 'من ${t12(p['from'])} إلى ${t12(p['to'])}'),
            _kv('الخبرة', '${p['experience']} سنة'),
            if (p['age'] != null) _kv('العمر', '${p['age']} سنة'),
          ]),
        ),
      );

  Widget _historyGrid(List h) {
    const meta = {
      'done': ['مكتمل', C.green, Icons.check_circle_rounded],
      'open': ['جارٍ', C.blue, Icons.autorenew_rounded],
      'failed': ['لم تتم', C.red, Icons.cancel_rounded],
      'not_agreed': ['لم يُتفق', C.mute, Icons.handshake_outlined],
      'disputed': ['قيد المراجعة', Color(0xFFB45309), Icons.hourglass_bottom_rounded],
    };
    String date(int ts) {
      final d = DateTime.fromMillisecondsSinceEpoch(ts);
      return '${d.year}/${d.month.toString().padLeft(2, '0')}/${d.day.toString().padLeft(2, '0')}';
    }
    return GridView.count(
      crossAxisCount: 3,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 8,
      crossAxisSpacing: 8,
      childAspectRatio: .92,
      children: [
        for (final x in h)
          Builder(builder: (_) {
            final m = meta[x['state']] ?? meta['open']!;
            final col = m[1] as Color;
            return Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: col.withOpacity(.35))),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                Text((x['icon'] ?? '🔧').toString(), style: const TextStyle(fontSize: 22)),
                const SizedBox(height: 2),
                Text((x['service'] ?? '').toString(), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                  decoration: BoxDecoration(color: col.withOpacity(.12), borderRadius: BorderRadius.circular(10)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(m[2] as IconData, size: 12, color: col), const SizedBox(width: 3), Text(m[0] as String, style: TextStyle(fontSize: 10.5, color: col, fontWeight: FontWeight.w700))]),
                ),
                const SizedBox(height: 3),
                Text(date(x['ts'] as int), style: const TextStyle(fontSize: 10, color: C.mute)),
              ]),
            );
          }),
      ],
    );
  }

  Widget _kv(String k, String v) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        child: Row(children: [Text(k, style: const TextStyle(color: C.mute)), const Spacer(), Text(v, style: const TextStyle(fontWeight: FontWeight.w600))]),
      );
}
