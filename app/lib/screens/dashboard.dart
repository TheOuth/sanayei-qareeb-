import 'dart:async';
import 'package:flutter/material.dart';
import '../guide.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import 'app_drawer.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'profile_form.dart';
import 'delete_account.dart';
import 'commission.dart';
import 'banned.dart';
import 'my_profile.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});
  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  Map? _me;
  List _reqs = [];
  Object? _err;

  String get _id => Store.pid!;
  String get _tk => Store.token!;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final me = await Api.rpc('provider_self', {'p_id': _id, 'p_token': _tk});
      List rq = [];
      try {
        if (me['status'] == 'approved') rq = await Api.rpc('provider_requests', {'p_id': _id, 'p_token': _tk}) as List;
      } catch (_) {}
      Store.setMe((me['name'] ?? '').toString(), (me['photo'] ?? '').toString());
      if (mounted) setState(() { _me = me as Map; _reqs = rq; _err = null; });
    } catch (e) {
      if (e is ApiError && e.code == 'forbidden') {
        await Store.signOut();
        if (mounted) Navigator.pop(context);
        return;
      }
      if (mounted) setState(() => _err = e);
    }
  }

  Future<void> _confirm(Map r) async {
    final amount = TextEditingController();
    await showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('هل تمت الخدمة؟'),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          Text('${Meta.serviceName((r['service'] ?? '').toString())} — ${r['channel'] == 'call' ? 'اتصال' : 'واتساب'}'),
          const SizedBox(height: 10),
          TextField(controller: amount, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'المبلغ المتفق عليه (جنيه)')),
        ]),
        actions: [
          TextButton(
            onPressed: () async {
              Navigator.pop(context);
              await _send(r, false, null);
            },
            child: const Text('لم تتم'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.pop(context);
              await _send(r, true, num.tryParse(amount.text.trim()));
            },
            child: const Text('تمت'),
          ),
        ],
      ),
    );
  }

  Future<void> _send(Map r, bool done, num? amt) async {
    try {
      await Api.rpc('provider_confirm_request', {'p_id': _id, 'p_token': _tk, 'p_request': r['id'], 'p_done': done, 'p_amount': amt});
      _load();
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
  }

  Future<void> _dispute(Map r) async {
    final tx = TextEditingController();
    String? err;
    bool busy = false;
    await showDialog(
      context: context,
      builder: (dctx) => StatefulBuilder(builder: (dctx, setS) => AlertDialog(
        title: const Text('اعتراض على الخدمة'),
        content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('اشرح للإدارة ماذا حدث (10 أحرف على الأقل). ستراجع الإدارة الطلب وتبلغك بالنتيجة، وإذا قبلته تُحتسب الخدمة وتُضاف إلى ملفك. يمكنك الاعتراض خلال 14 يومًا، بحد أقصى 5 اعتراضات في الشهر.', style: TextStyle(fontSize: 12.5, color: C.mute, height: 1.6)),
          const SizedBox(height: 10),
          TextField(controller: tx, maxLines: 4, maxLength: 600, decoration: const InputDecoration(hintText: 'مثال: أنجزت الخدمة والزبون لم يؤكد')),
          if (err != null) Text(err!, style: const TextStyle(color: C.red, fontSize: 12.5, fontWeight: FontWeight.w700)),
        ]),
        actions: [
          TextButton(onPressed: busy ? null : () => Navigator.pop(dctx), child: const Text('إلغاء')),
          FilledButton(
            onPressed: busy ? null : () async {
              final t = tx.text.trim();
              if (t.length < 10) { setS(() => err = 'اكتب 10 أحرف على الأقل'); return; }
              setS(() { busy = true; err = null; });
              try {
                final res = (await Api.rpc('provider_open_dispute', {'p_id': _id, 'p_token': _tk, 'p_request': r['id'], 'p_reason': t})).toString();
                if (res == 'ok') {
                  if (dctx.mounted) Navigator.pop(dctx);
                  if (mounted) { toast(context, 'وصل اعتراضك للإدارة'); _load(); }
                  return;
                }
                setS(() { busy = false; err = const {'short': 'اكتب 10 أحرف على الأقل', 'not_eligible': 'لا يمكن الاعتراض على هذا الطلب', 'too_early': 'انتظر 3 أيام من تأكيدك قبل الاعتراض', 'expired': 'انتهت مهلة الاعتراض (14 يومًا)', 'exists': 'سبق أن اعترضت على هذا الطلب', 'limit': 'وصلت الحد الأقصى للاعتراضات هذا الشهر'}[res] ?? 'تعذّر الإرسال'; });
              } catch (e) {
                setS(() { busy = false; err = errMsg(e); });
              }
            },
            child: Text(busy ? 'جارٍ الإرسال…' : 'إرسال الاعتراض'),
          ),
        ],
      )),
    );
  }

  Future<void> _remind(Map r) async {
    try {
      final res = await Api.rpc('provider_remind_client', {'p_id': _id, 'p_token': _tk, 'p_request': r['id']});
      final st = res is Map ? (res['state'] ?? '').toString() : '';
      if (!mounted) return;
      toast(context, res is Map && res['ok'] == true ? 'أرسلنا تذكيرًا للزبون' : (st == 'too_soon' ? 'ذكّرته مؤخرًا. جرّب بعد عدة ساعات' : 'الطلب مغلق'));
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
  }

  void _delete() {
    final me = _me ?? {};
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => DeleteAccountScreen(emailVerified: me['email_verified'] == true && (me['email'] ?? '').toString().isNotEmpty, email: (me['email'] ?? '').toString())));
  }

  @override
  Widget build(BuildContext context) {
    final me = _me;
    return Scaffold(
      drawer: const AppDrawer(current: 'dash'),
      floatingActionButton: const GuideFab('لوحة الخدمات'), floatingActionButtonLocation: GuideFab.loc, appBar: bar('لوحة الخدمات'),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : me == null
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(onRefresh: _load, child: _body(me)),
    );
  }

  bool _finished(Map r) {
    final cl = (r['client'] ?? 'new').toString();
    final pc = r['confirm']?.toString();
    return (cl == 'done' && pc == 'done') || cl == 'failed' || cl == 'not_agreed' || pc == 'not_done';
  }

  Widget _tip(IconData i, String t, {Color c = C.mute}) => Padding(
        padding: const EdgeInsets.only(top: 4, bottom: 8),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(i, size: 15, color: c),
          const SizedBox(width: 6),
          Expanded(child: Text(t, style: TextStyle(color: c, fontSize: 12.5, height: 1.5))),
        ]),
      );

  Widget _stat(IconData i, Color c, String n, String label) => Expanded(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Column(children: [
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(i, color: c, size: 17),
              const SizedBox(width: 5),
              Text(n, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: c)),
            ]),
            const SizedBox(height: 2),
            Text(label, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, color: C.mute)),
          ]),
        ),
      );

  Widget _section(IconData i, Color c, String title, int count) => Padding(
        padding: const EdgeInsets.only(top: 8, bottom: 2),
        child: Row(children: [
          Icon(i, size: 19, color: c),
          const SizedBox(width: 6),
          Text(title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15.5)),
          if (count > 0) ...[
            const SizedBox(width: 6),
            Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1), decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(10)), child: Text('$count', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700))),
          ],
        ]),
      );

  int _tab = -1; // -1 تلقائي: جديدة إن وُجدت وإلا قيد التنفيذ

  Widget _kpi(String n, String label, IconData i, {bool hot = false}) => Expanded(
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 3),
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: BoxDecoration(color: Colors.white.withOpacity(hot ? .26 : .14), borderRadius: BorderRadius.circular(14)),
          child: Column(children: [
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [Icon(i, color: Colors.white, size: 15), const SizedBox(width: 4), Text(n, style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800))]),
            const SizedBox(height: 1),
            Text(label, style: TextStyle(color: Colors.white.withOpacity(.85), fontSize: 11.5)),
          ]),
        ),
      );

  Widget _tabsBar(int t, List<List> items) => Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(color: const Color(0xFFE9F2FD), borderRadius: BorderRadius.circular(16)),
        child: Row(children: [
          for (var i = 0; i < items.length; i++)
            Expanded(
              child: GestureDetector(
                onTap: () => setState(() => _tab = i),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(vertical: 9),
                  decoration: BoxDecoration(color: t == i ? C.blue : Colors.transparent, borderRadius: BorderRadius.circular(12)),
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Text(items[i][0] as String, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: t == i ? Colors.white : C.mute)),
                    if ((items[i][1] as int) > 0) ...[
                      const SizedBox(width: 5),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1),
                        decoration: BoxDecoration(color: t == i ? Colors.white : (items[i][2] as Color), borderRadius: BorderRadius.circular(10)),
                        child: Text('${items[i][1]}', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: t == i ? C.blue : Colors.white)),
                      ),
                    ],
                  ]),
                ),
              ),
            ),
        ]),
      );

  Widget _emptyBox(IconData i, String t) => Container(
        margin: const EdgeInsets.only(top: 12),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 26),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: C.hair)),
        child: Column(children: [Icon(i, size: 34, color: C.mute.withOpacity(.6)), const SizedBox(height: 8), Text(t, textAlign: TextAlign.center, style: const TextStyle(color: C.mute, height: 1.6, fontSize: 13.5))]),
      );

  /// لوحة الخدمات: الطلبات والعمولة فقط. الهوية والشارة والإعدادات في «ملفي».
  Widget _body(Map me) {
    final status = (me['status'] ?? '').toString();
    if (status == 'banned') return const BannedView();
    final jobs = (me['jobs'] ?? 0) as int;
    final fresh = _reqs.where((r) => r['accept'] == 'pending').toList();
    final active = _reqs.where((r) => r['accept'] == 'accepted' && !_finished(r)).toList();
    final history = _reqs.where((r) => r['accept'] != 'pending' && !(r['accept'] == 'accepted' && !_finished(r))).toList();
    final waitingMe = active.where((r) => r['confirm'] == null && r['client'] == 'done').length;
    final visible = me['available'] == true;
    final t = _tab >= 0 ? _tab : (fresh.isNotEmpty ? 0 : (active.isNotEmpty ? 1 : 0));
    final due = ((me['commission_due'] ?? 0) as num);
    return ListView(padding: const EdgeInsets.all(14), children: [
      Container(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 10),
        decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFF3F86E8), Color(0xFF1E4FA8)], begin: Alignment.topRight, end: Alignment.bottomLeft), borderRadius: BorderRadius.circular(22)),
        child: Column(children: [
          Row(children: [
            Container(padding: const EdgeInsets.all(2), decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle), child: Avatar(photo: me['photo'], name: me['name'] ?? '', size: 46)),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text.rich(
                  TextSpan(children: [
                    TextSpan(text: 'أهلًا ${shortName((me['name'] ?? '').toString())}'),
                    if (Meta.tierOfProvider(me).isNotEmpty) ...[
                      const TextSpan(text: ' '),
                      WidgetSpan(alignment: PlaceholderAlignment.middle, child: Container(padding: const EdgeInsets.all(1.5), decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: Colors.white.withOpacity(.6), width: 1)), child: TierBadge(p: me, size: 21))),
                    ] else
                      const TextSpan(text: ' 👋'),
                  ]),
                  style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                if (status == 'approved')
                  InkWell(
                    onTap: () => openPage('MyProfileScreen', () => const MyProfileScreen()).then((_) => _load()),
                    child: Padding(
                      padding: const EdgeInsets.only(top: 3),
                      child: Row(children: [
                        Icon(Icons.circle, size: 9, color: visible ? const Color(0xFF7CF0A8) : const Color(0xFFFFC46B)),
                        const SizedBox(width: 5),
                        Expanded(child: Text(visible ? 'ملفك ظاهر للزبائن' : (me['flag'] == true ? 'خارج ساعات العمل (${t12(me['from'])} - ${t12(me['to'])})' : 'غير ظاهر: حالتك «غير متاح»'), style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w600))),
                        const Icon(Icons.chevron_left_rounded, color: Colors.white70, size: 18),
                      ]),
                    ),
                  ),
              ]),
            ),
          ]),
          if (status == 'approved') ...[
            const SizedBox(height: 12),
            Row(children: [
              _kpi('${fresh.length}', 'جديدة', Icons.notifications_active_rounded, hot: fresh.isNotEmpty),
              _kpi('${active.length}', 'قيد التنفيذ', Icons.handyman_rounded),
              _kpi('$jobs', 'مكتملة', Icons.verified_rounded),
              if (me['reply_pct'] != null) _kpi('${(me['reply_pct'] as num).round()}%', 'سرعة الرد', Icons.bolt_rounded),
            ]),
          ],
        ]),
      ),
      const SizedBox(height: 10),
      if (status == 'pending')
        Card(color: const Color(0xFFE3F0FD), child: const Padding(padding: EdgeInsets.all(14), child: Text('حسابك قيد المراجعة. سنتواصل معك على الواتساب للتحقق ثم يظهر ملفك للزبائن.', style: TextStyle(height: 1.5))))
      else if (status != 'approved')
        Card(color: const Color(0xFFFFE3E3), child: const Padding(padding: EdgeInsets.all(14), child: Text('حسابك غير مفعّل حاليًا. تواصل مع الدعم.'))),
      if (status == 'approved' && due > 0) ...[
        InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: () async {
            await openPage('CommissionScreen', () => const CommissionScreen());
            _load();
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(color: const Color(0xFFFFF1E0), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFF2B36B))),
            child: Row(children: [
              const Icon(Icons.account_balance_wallet_rounded, color: Color(0xFFE67E22), size: 20),
              const SizedBox(width: 8),
              Expanded(child: Text('عمولة مستحقة ${due.round()} جنيه — اضغط لعرض رسالة الإدارة', style: const TextStyle(fontWeight: FontWeight.w700, height: 1.4, fontSize: 13, color: Color(0xFF7A4300)))),
              const Icon(Icons.chevron_left_rounded, color: Color(0xFFE67E22)),
            ]),
          ),
        ),
        const SizedBox(height: 10),
      ],
      if (status == 'approved') ...[
        _tabsBar(t, [
          ['جديدة', fresh.length, const Color(0xFFE67E22)],
          ['قيد التنفيذ', active.length, C.blue],
          ['السجل', 0, C.mute],
        ]),
        if (t == 0) ...[
          if (fresh.isEmpty) _emptyBox(Icons.inbox_rounded, visible ? 'لا توجد طلبات جديدة الآن.\nسنُنبّهك فور وصول طلب.' : 'لا توجد طلبات. فعّل «متاح الآن» من «ملفي» لتظهر للزبائن.') else ...[
            _tip(Icons.timer_outlined, 'اقبل أو اعتذر بسرعة؛ تنتهي مهلة الطلب بعد ساعتين وسرعة ردّك تظهر للزبائن.', c: const Color(0xFFB45309)),
            for (final r in fresh) _reqCard(r),
          ],
        ],
        if (t == 1) ...[
          if (active.isEmpty) _emptyBox(Icons.handyman_outlined, 'لا توجد خدمات قيد التنفيذ.') else ...[
            if (waitingMe > 0) _tip(Icons.lightbulb_outline_rounded, '$waitingMe خدمة أكّد الزبون إنجازها وتنتظر تأكيدك.', c: C.blue),
            for (final r in active) _reqCard(r),
          ],
        ],
        if (t == 2) ...[
          if (history.isEmpty) _emptyBox(Icons.history_rounded, 'لا يوجد سجل بعد.\nتظهر هنا آخر 60 يومًا: المكتملة والمعتذَر عنها والمنتهية.') else ...[
            const Padding(padding: EdgeInsets.only(top: 8, bottom: 8), child: Text('آخر 60 يومًا', style: TextStyle(color: C.mute, fontSize: 12))),
            for (final r in history) _reqCard(r),
          ],
        ],
        const SizedBox(height: 10),
        MyServicesCard(p: me, onEdit: () async {
          await openEditProfile(context);
          _load();
        }),
        const SizedBox(height: 10),
        const SafetyNote(provider: true),
      ],
      const SizedBox(height: 30),
    ]);
  }

  Future<void> _respond(Map r, bool accept) async {
    if (accept && !await showSafetyConfirm(context, provider: true, ok: 'فهمت، قبول الطلب', commission: r['commission'] as num?)) return;
    try {
      final res = await Api.rpc('provider_respond_request', {'p_id': _id, 'p_token': _tk, 'p_request': r['id'], 'p_accept': accept});
      if (mounted && res is Map) {
        if (res['ok'] == true) {
          toast(context, accept ? 'تم القبول. ظهر رقمك للزبون وسيتصل بك' : 'تم الاعتذار');
        } else {
          toast(context, res['state'] == 'expired' ? 'انتهت مهلة هذا الطلب' : 'لم يعد الطلب متاحًا');
        }
      }
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    _load();
  }

  Widget _svcHead(Map r, {String? trailing, Color? tc}) {
    final sid = (r['service'] ?? '').toString();
    final sv = Meta.service(sid);
    final col = Color(Meta.cat(sv?.cat ?? 'other').color);
    return Row(children: [
      CircleAvatar(radius: 19, backgroundColor: col.withOpacity(.14), child: Text(sv?.icon ?? '🔧', style: const TextStyle(fontSize: 19))),
      const SizedBox(width: 10),
      Expanded(child: Text(Meta.serviceName(sid), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5))),
      Text(trailing ?? _ago(r['ts'] as int), style: TextStyle(color: tc ?? C.mute, fontSize: 12, fontWeight: tc != null ? FontWeight.w700 : FontWeight.w500)),
    ]);
  }

  Widget _stepper(bool cl, bool clNo, bool me, bool meNo, bool done) {
    Widget dot(bool ok, bool no, String label) => Expanded(
          child: Column(children: [
            Icon(ok ? Icons.check_circle_rounded : (no ? Icons.cancel_rounded : Icons.radio_button_unchecked_rounded), size: 22, color: ok ? C.green : (no ? C.red : C.hair)),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: ok ? C.green : (no ? C.red : C.mute))),
          ]),
        );
    return Row(children: [dot(cl, clNo, cl ? 'الزبون أكّد' : (clNo ? 'الزبون: لا' : 'الزبون')), dot(me, meNo, me ? 'أنت أكّدت' : (meNo ? 'أنت: لا' : 'أنت')), dot(done, false, 'مكتملة')]);
  }

  Widget _placeLine(Map r) {
    final h = (r['hood'] ?? '').toString().trim();
    final l = (r['landmark'] ?? '').toString().trim();
    if (h.isEmpty && l.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Icon(Icons.place_outlined, size: 15, color: C.blue),
        const SizedBox(width: 4),
        Expanded(child: Text([if (h.isNotEmpty) 'الحي: $h', if (l.isNotEmpty) 'قرب $l'].join(' · '), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, height: 1.5))),
      ]),
    );
  }

  Widget _reqCard(Map r) {
    final acc = (r['accept'] ?? 'accepted').toString();
    Widget body;
    Color? bg;
    if (acc == 'pending') {
      bg = const Color(0xFFFFF8E1);
      final left = 120 - DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(r['ts'] as int)).inMinutes;
      final urgent = left < 30;
      body = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _svcHead(r, trailing: left > 0 ? (left >= 60 ? 'تنتهي بعد ${left ~/ 60} س ${left % 60} د' : 'تنتهي بعد $left د') : 'تنتهي الآن', tc: urgent ? C.red : const Color(0xFFB45309)),
        const SizedBox(height: 6),
        Text('طلب ${_ago(r['ts'] as int)}. اقبل ليظهر للزبون رقمك.', style: const TextStyle(color: C.mute, fontSize: 12.5)),
        _placeLine(r),
        if (r['commission'] != null) Padding(padding: const EdgeInsets.only(top: 4), child: Row(children: [const Icon(Icons.payments_rounded, size: 14, color: C.blue), const SizedBox(width: 4), Expanded(child: Text(commissionLine(r['commission'] as num), style: const TextStyle(color: C.blue, fontSize: 12, fontWeight: FontWeight.w700)))])),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(flex: 3, child: FilledButton.icon(style: FilledButton.styleFrom(backgroundColor: C.green, minimumSize: const Size(0, 44)), onPressed: () => _respond(r, true), icon: const Icon(Icons.check_rounded, size: 20), label: const Text('قبول الطلب'))),
          const SizedBox(width: 8),
          Expanded(flex: 2, child: OutlinedButton(style: OutlinedButton.styleFrom(minimumSize: const Size(0, 44)), onPressed: () => _respond(r, false), child: const Text('اعتذار'))),
        ]),
      ]);
    } else if (acc == 'accepted') {
      final cl = (r['client'] ?? 'new').toString();
      final pc = r['confirm']?.toString();
      final complete = cl == 'done' && pc == 'done';
      final closed = cl == 'failed' || cl == 'not_agreed' || pc == 'not_done';
      String help;
      Color hc = C.mute;
      if (complete) {
        help = 'خدمة مكتملة ✓ أُضيفت إلى ملفك وتُحتسب في شارتك.';
        hc = C.green;
      } else if (closed) {
        help = cl == 'not_agreed' ? 'أغلق الزبون الطلب (لم تتفقا).' : 'لم تُحتسب هذه الخدمة.';
      } else if (pc == null) {
        help = cl == 'done' ? 'الزبون أكّد إنجاز الخدمة. أكّدها أنت الآن لتُضاف إلى ملفك.' : 'أنجزت الخدمة؟ أكّدها الآن. لا تُحتسب لك إلا بتأكيد الطرفين.';
        hc = C.blue;
      } else {
        help = 'بانتظار تأكيد الزبون. الخدمة لا تُضاف إلى ملفك وشارتك حتى يؤكد.';
        hc = const Color(0xFFB45309);
      }
      body = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _svcHead(r),
        _placeLine(r),
        const SizedBox(height: 10),
        _stepper(cl == 'done', cl == 'failed' || cl == 'not_agreed', pc == 'done', pc == 'not_done', complete),
        const SizedBox(height: 8),
        Text(help, style: TextStyle(color: hc, fontSize: 12.5, height: 1.5, fontWeight: FontWeight.w600)),
        if (r['dispute'] != null)
          Padding(padding: const EdgeInsets.only(top: 6), child: Text(
            '${const {'pending': '⏳ اعتراضك قيد المراجعة من الإدارة.', 'accepted': '✓ قُبل اعتراضك واحتُسبت الخدمة.', 'rejected': '✕ رُفض الاعتراض.'}[r['dispute']] ?? ''}${(r['dispute'] == 'rejected' && (r['dispute_note'] ?? '').toString().isNotEmpty) ? ' ${r['dispute_note']}' : ''}',
            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: r['dispute'] == 'accepted' ? C.green : r['dispute'] == 'rejected' ? C.red : C.blue)))
        else if (r['can_dispute'] == true)
          Padding(padding: const EdgeInsets.only(top: 8), child: OutlinedButton.icon(style: OutlinedButton.styleFrom(minimumSize: const Size(0, 40)), onPressed: () => _dispute(r), icon: const Icon(Icons.gavel_rounded, size: 18), label: const Text('اعتراض وطلب مراجعة الإدارة'))),
        if (!complete && !closed) ...[
          const SizedBox(height: 8),
          Row(children: [
            if (pc == null) Expanded(child: FilledButton.icon(style: FilledButton.styleFrom(minimumSize: const Size(0, 42)), onPressed: () => _confirm(r), icon: const Icon(Icons.task_alt_rounded, size: 19), label: const Text('أكّدت إنجاز الخدمة'))),
            if (pc == 'done' && cl == 'new') Expanded(child: OutlinedButton.icon(style: OutlinedButton.styleFrom(minimumSize: const Size(0, 42)), onPressed: () => _remind(r), icon: const Icon(Icons.notifications_active_outlined, size: 18), label: const Text('ذكّر الزبون بالتأكيد'))),
          ]),
        ],
      ]);
    } else {
      final t = const {'declined': 'اعتذرت', 'expired': 'انتهت المهلة دون رد', 'lapsed': 'أُغلق لعدم التأكيد', 'taken': 'بدأ العميل مع مقدم خدمة آخر'}[acc] ?? acc;
      body = _svcHead(r, trailing: '$t · ${_ago(r['ts'] as int)}');
    }
    return Padding(padding: const EdgeInsets.only(bottom: 10), child: Card(margin: EdgeInsets.zero, color: bg, child: Padding(padding: const EdgeInsets.all(13), child: body)));
  }

  String _cs(dynamic s) => const {'new': 'لم يؤكد', 'done': 'تمت الخدمة', 'failed': 'لم تنجح', 'not_agreed': 'لم نتفق'}[s] ?? '$s';
  String _ago(int ts) {
    final m = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(ts)).inMinutes;
    if (m < 60) return 'قبل ${m < 1 ? 1 : m} دقيقة';
    if (m < 1440) return 'قبل ${m ~/ 60} ساعة';
    return 'قبل ${m ~/ 1440} يوم';
  }
}

/// يفتح شاشة تعديل الملف مباشرة (تُستخدم من الإشعارات)
bool _editOpening = false;
Future<void> openEditProfile(BuildContext context) async {
  if (_editOpening) return;
  _editOpening = true;
  var spin = false;
  try {
    spin = true;
    showDialog(context: context, barrierDismissible: false, barrierColor: Colors.black26, useRootNavigator: true, builder: (_) => const PopScope(canPop: false, child: Center(child: CircularProgressIndicator())));
    final me = await Api.rpc('provider_self', {'p_id': Store.pid, 'p_token': Store.token});
    if (context.mounted) {
      Navigator.of(context, rootNavigator: true).pop();
      spin = false;
      await Navigator.push(context, MaterialPageRoute(builder: (_) => _EditScreen(me: Map<String, dynamic>.from(me as Map))));
    }
  } catch (e) {
    if (spin && context.mounted) Navigator.of(context, rootNavigator: true).pop();
    if (context.mounted) toast(context, errMsg(e));
  } finally {
    _editOpening = false;
  }
}

class _EditScreen extends StatefulWidget {
  final Map me;
  const _EditScreen({required this.me});
  @override
  State<_EditScreen> createState() => _EditScreenState();
}

class _EditScreenState extends State<_EditScreen> {
  late String _user = (widget.me['username'] ?? '').toString();
  late bool _changed = widget.me['username_changed'] == true;

  String get _link => Config.profileLink(_user);

  static String _unMsg(String st) {
    switch (st) {
      case 'short': return 'قصير جدًا، الحد الأدنى 3 أحرف';
      case 'long': return 'طويل جدًا، الحد الأقصى 20 حرفًا';
      case 'start': return 'يجب أن يبدأ بحرف إنجليزي';
      case 'chars': return 'حروف غير مسموحة: استخدم حروفًا إنجليزية وأرقامًا و _ فقط';
      case 'taken': return 'اسم المستخدم هذا غير متاح';
      case 'reserved': return 'هذا الاسم محجوز';
      case 'same': return 'هذا هو اسمك الحالي';
      case 'already': return 'سبق أن غيّرت اسم المستخدم';
      default: return 'تعذّر التحقق، حاول مرة أخرى';
    }
  }

  Future<void> _rename() async {
    final c = TextEditingController(text: _user);
    String st = 'same';
    bool checking = false, saving = false;
    String? serverErr;
    int seq = 0;
    Timer? deb;
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dctx) => StatefulBuilder(builder: (dctx, setS) {
        void check(String v) {
          deb?.cancel();
          final t = v.trim().toLowerCase();
          serverErr = null;
          // فحوص فورية محلية ثم فحص التوفر من الخادم بعد توقف الكتابة
          if (t == _user.toLowerCase()) { setS(() { st = 'same'; checking = false; }); return; }
          if (t.length < 3) { setS(() { st = 'short'; checking = false; }); return; }
          if (t.length > 20) { setS(() { st = 'long'; checking = false; }); return; }
          if (!RegExp(r'^[a-z]').hasMatch(t)) { setS(() { st = 'start'; checking = false; }); return; }
          if (!RegExp(r'^[a-z0-9_]+$').hasMatch(t)) { setS(() { st = 'chars'; checking = false; }); return; }
          setS(() { st = 'wait'; checking = true; });
          final my = ++seq;
          deb = Timer(const Duration(milliseconds: 450), () async {
            try {
              final r = await Api.rpc('username_status', {'p_id': Store.pid, 'p_token': Store.token, 'p_username': t});
              if (my != seq) return;
              setS(() { st = r.toString(); checking = false; });
            } catch (_) {
              if (my != seq) return;
              setS(() { st = 'error'; checking = false; });
            }
          });
        }

        final ok = st == 'ok';
        final msg = serverErr ?? (st == 'ok' ? '✓ متاح' : st == 'wait' ? 'جارٍ التحقق…' : _unMsg(st));
        final col = serverErr != null ? C.red : st == 'ok' ? C.green : st == 'wait' ? C.mute : C.red;
        return AlertDialog(
          title: const Text('تغيير اسم المستخدم'),
          content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('يمكن تغييره مرة واحدة فقط، فاختره بعناية. حروف إنجليزية وأرقام و _ (3 إلى 20) ويبدأ بحرف. الحروف الكبيرة تتحول تلقائيًا إلى صغيرة.', style: TextStyle(fontSize: 12.5, color: C.mute, height: 1.6)),
            const SizedBox(height: 10),
            TextField(
              controller: c,
              autofocus: true,
              textDirection: TextDirection.ltr,
              autocorrect: false,
              enableSuggestions: false,
              keyboardType: TextInputType.visiblePassword,
              inputFormatters: [UsernameFormatter()],
              onChanged: check,
              decoration: InputDecoration(prefixText: '@', counterText: '', errorText: null, enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: st == 'same' || st == 'wait' ? C.hair : col)), focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: st == 'same' || st == 'wait' ? C.blue : col, width: 2))),
            ),
            const SizedBox(height: 6),
            if (st != 'same' || serverErr != null)
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (checking) const Padding(padding: EdgeInsets.only(top: 2, left: 6), child: SizedBox(width: 12, height: 12, child: CircularProgressIndicator(strokeWidth: 2))),
                Expanded(child: Text(msg, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: col, height: 1.5))),
              ]),
          ]),
          actions: [
            TextButton(onPressed: saving ? null : () { deb?.cancel(); Navigator.pop(dctx); }, child: const Text('إلغاء')),
            FilledButton(
              onPressed: (!ok || saving)
                  ? null
                  : () async {
                      setS(() => saving = true);
                      try {
                        final r = await Api.rpc('set_username', {'p_id': Store.pid, 'p_token': Store.token, 'p_username': c.text.trim()});
                        deb?.cancel();
                        if (mounted) setState(() { _user = r.toString(); _changed = true; });
                        if (dctx.mounted) Navigator.pop(dctx);
                      } catch (e) {
                        setS(() { saving = false; serverErr = errMsg(e); });
                      }
                    },
              child: Text(saving ? 'جارٍ الحفظ…' : 'حفظ'),
            ),
          ],
        );
      }),
    );
    deb?.cancel();
  }

  /// صف مختصر لاسم المستخدم (المشاركة والنسخ في «ملفي» فقط حتى لا يُدفع زر الحفظ للأسفل)
  Widget _box() {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: BoxDecoration(color: const Color(0xFFE3F0FD), borderRadius: BorderRadius.circular(16), border: Border.all(color: C.blue.withOpacity(.3))),
      child: Row(children: [
        const Icon(Icons.alternate_email_rounded, size: 18, color: C.blue),
        const SizedBox(width: 6),
        Expanded(child: Text(_user, textDirection: TextDirection.ltr, textAlign: TextAlign.start, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: C.blue))),
        _changed
            ? const Text('تم استخدام التغيير', style: TextStyle(fontSize: 12, color: C.mute))
            : TextButton.icon(onPressed: _rename, icon: const Icon(Icons.edit_rounded, size: 16), label: const Text('تغيير (مرة واحدة)')),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: const GuideFab('تعديل الملف'), floatingActionButtonLocation: GuideFab.loc, appBar: bar('تعديل الملف', menu: false),
      body: ProfileForm(
        isRegister: false,
        initial: widget.me,
        footer: _box(),
        onSubmit: (body) async {
          await Api.rpc('update_profile', {'p_id': Store.pid, 'p_token': Store.token, 'p': body});
          if (context.mounted) Navigator.pop(context);
        },
      ),
    );
  }
}
