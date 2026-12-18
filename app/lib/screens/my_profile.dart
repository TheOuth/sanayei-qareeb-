import 'package:flutter/material.dart';
import '../prefs.dart';
import '../guide.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import 'app_drawer.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'dashboard.dart';
import 'banned.dart';
import 'verify_doc.dart';
import 'provider.dart';
import 'share_card.dart';

/// ملفي: الهوية والإعدادات (الحالة، الشارة، تعديل الملف، الرابط). أما الخدمات والطلبات ففي «لوحة الخدمات».
class MyProfileScreen extends StatefulWidget {
  const MyProfileScreen({super.key});
  @override
  State<MyProfileScreen> createState() => _MyProfileScreenState();
}

class _MyProfileScreenState extends State<MyProfileScreen> {
  Map? _me;
  Map? _pub;
  Object? _err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final me = await Api.rpc('provider_self', {'p_id': Store.pid, 'p_token': Store.token});
      Store.setMe((me['name'] ?? '').toString(), (me['photo'] ?? '').toString());
      if (mounted) setState(() { _me = me as Map; _err = null; });
      try {
        final l = Store.loc;
        final pub = await Api.rpc('get_provider', {'p_id': Store.pid, 'p_lat': l?['lat'], 'p_lng': l?['lng']});
        if (mounted && pub is Map) setState(() => _pub = pub);
      } catch (_) {}
    } catch (e) {
      if (e is ApiError && e.code == 'forbidden') {
        await Store.signOut();
        if (mounted) Navigator.pop(context);
        return;
      }
      if (mounted) setState(() => _err = e);
    }
  }

  bool _togBusy = false;
  Future<void> _toggle(bool v) async {
    if (_togBusy) return;
    setState(() => _togBusy = true);
    try {
      await Api.rpc('set_available', {'p_id': Store.pid, 'p_token': Store.token, 'p_value': v});
      await _load();
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _togBusy = false);
  }

  @override
  Widget build(BuildContext context) {
    final me = _me;
    return Scaffold(
      drawer: const AppDrawer(current: 'me'),
      floatingActionButton: const GuideFab('ملفي'), floatingActionButtonLocation: GuideFab.loc, appBar: bar('ملفي'),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : me == null
              ? const Center(child: CircularProgressIndicator())
              : (me['status'] == 'banned' ? const BannedView() : RefreshIndicator(onRefresh: _load, child: _body(me))),
    );
  }

  Widget _tip(IconData i, String t, {Color c = C.mute}) => Padding(
        padding: const EdgeInsets.only(top: 6),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(i, size: 15, color: c),
          const SizedBox(width: 6),
          Expanded(child: Text(t, style: TextStyle(color: c, fontSize: 12.5, height: 1.5))),
        ]),
      );

  Widget _tile(IconData ic, String title, String sub, VoidCallback onTap, {Color color = C.blue, double? bar, bool busy = false}) {
    return Card(
      margin: EdgeInsets.zero,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 9),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            busy ? SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.6, color: color)) : Icon(ic, size: 22, color: color),
            const SizedBox(height: 3),
            Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
            const SizedBox(height: 1),
            Text(sub, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11.5, color: color, fontWeight: FontWeight.w600)),
            if (bar != null) ...[
              const SizedBox(height: 5),
              LinearProgressIndicator(value: bar.clamp(0, 1).toDouble(), minHeight: 4, color: color, borderRadius: BorderRadius.circular(3)),
            ],
          ]),
        ),
      ),
    );
  }

  Widget _body(Map me) {
    final status = (me['status'] ?? '').toString();
    final jobs = (me['jobs'] ?? 0) as int;
    final tier = Meta.tierOfProvider(me);
    final rk = const ['', 'gray', 'green', 'blue', 'gold'].indexOf(tier);
    final next = rk >= 4 ? null : (rk >= 3 ? 100 : (rk >= 2 ? 25 : 5));
    final gs = (me['gray_status'] ?? '').toString();
    final pct = (me['pct'] ?? 0) as int;
    final missing = (me['missing'] as List?) ?? [];
    final user = (me['username'] ?? '').toString();
    final link = Config.profileLink(user);
    return ListView(padding: const EdgeInsets.all(16), children: [
      Card(
        margin: EdgeInsets.zero,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
            Avatar(photo: me['photo'], name: me['name'] ?? '', size: 62),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                NameWithBadge(p: me, own: true, size: 20, maxLines: 1, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800)),
                if (user.isNotEmpty) Text('@$user', textDirection: TextDirection.ltr, style: const TextStyle(color: C.blue, fontWeight: FontWeight.w600, fontSize: 12.5)),
                const SizedBox(height: 3),
                Row(children: [
                  const Icon(Icons.visibility_outlined, size: 14, color: C.mute),
                  const SizedBox(width: 4),
                  Text('${me['views'] ?? 0} مشاهدة · آخر 30 يوم', style: const TextStyle(color: C.mute, fontSize: 12, fontWeight: FontWeight.w700)),
                ]),
                const SizedBox(height: 5),
                Row(children: [
                  Flexible(child: JoinedChip(p: me)),
                  const SizedBox(width: 8),
                  SizedBox(
                    height: 28,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10), minimumSize: const Size(0, 28), textStyle: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700), visualDensity: VisualDensity.compact),
                      onPressed: () async {
                        await openEditProfile(context);
                        _load();
                      },
                      icon: const Icon(Icons.edit_rounded, size: 14),
                      label: const Text('تعديل الملف'),
                    ),
                  ),
                ]),
              ]),
            ),
          ]),
        ),
      ),
      const SizedBox(height: 8),
      if (status == 'approved')
        IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Expanded(child: _tile(Icons.visibility_rounded, 'شاهد ملفك', 'كما يراه الزبون', () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProviderScreen(id: Store.pid.toString()))))),
          const SizedBox(width: 8),
          Expanded(child: _tile(pct >= 100 ? Icons.check_circle_rounded : Icons.donut_large_rounded, 'اكتمال الملف', '$pct%', () {
            toast(context, pct >= 100 ? 'ملفك مكتمل. الملفات المكتملة تظهر أعلى في القوائم.' : 'ينقصك: ${missing.map((k) => const {'photo': 'الصورة', 'bio': 'الوصف (20 حرفًا)', 'hood': 'الحي', 'price': 'أدنى سعر', 'price_max': 'أعلى سعر', 'experience': 'الخبرة'}[k] ?? k).join('، ')}');
          }, color: pct >= 100 ? C.green : C.blue, bar: pct / 100)),
          const SizedBox(width: 8),
          Expanded(child: _tile(me['available'] == true ? Icons.toggle_on_rounded : Icons.toggle_off_rounded, 'أنا متاح الآن', me['available'] == true ? 'ظاهر للزبائن' : (me['flag'] == true ? 'خارج الدوام' : 'مخفي'), () => _toggle(me['flag'] != true), color: me['flag'] == true ? C.green : C.mute, busy: _togBusy)),
        ])),
      if (status == 'pending')
        Card(color: const Color(0xFFE3F0FD), child: const Padding(padding: EdgeInsets.all(14), child: Text('حسابك قيد المراجعة. سنتواصل معك على الواتساب للتحقق ثم يظهر ملفك للزبائن.', style: TextStyle(height: 1.5)))),
      if (status != 'pending' && status != 'approved')
        Card(color: const Color(0xFFFFE3E3), child: Padding(padding: const EdgeInsets.all(14), child: Text('حسابك غير مفعّل حاليًا. تواصل مع الدعم.'))),
      if (me['birth_date'] == null)
        Card(color: const Color(0xFFFFF4D6), child: const Padding(padding: EdgeInsets.all(12), child: Text('أضف تاريخ ميلادك الحقيقي من "تعديل الملف" (مطلوب 18+).'))),
      if (status == 'approved') ...[
        const SizedBox(height: 8),
        Card(
          margin: EdgeInsets.zero,
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => BadgeHowScreen(p: me, own: true))),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  if (tier.isNotEmpty) Reinvert(child: Image.asset('assets/badges/badge-$tier.png', width: 22, height: 22)) else const Icon(Icons.verified_outlined, size: 22, color: C.mute),
                  const SizedBox(width: 8),
                  Expanded(child: Text(tier.isEmpty ? 'لم تحصل على شارة بعد' : (next == null ? 'وصلت لأعلى شارة' : 'باقي ${next - jobs < 0 ? 0 : next - jobs} خدمة للشارة التالية'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
                  Text('$jobs مكتملة', style: const TextStyle(fontSize: 12, color: C.mute)),
                  const SizedBox(width: 2),
                  const Icon(Icons.chevron_left_rounded, size: 20, color: C.blue),
                ]),
                if (next != null) ...[
                  const SizedBox(height: 7),
                  LinearProgressIndicator(value: (jobs / next).clamp(0, 1).toDouble(), minHeight: 5, borderRadius: BorderRadius.circular(4)),
                ],
                if (gs == 'doc_requested') Padding(padding: const EdgeInsets.only(top: 8), child: FilledButton.icon(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VerifyDocScreen())), icon: const Icon(Icons.badge_rounded), label: const Text('أرسل وثيقة التوثيق'))),
                if (gs == 'doc_sent') const Padding(padding: EdgeInsets.only(top: 6), child: Text('وثيقتك وصلت وتنتظر مراجعة الإدارة.', style: TextStyle(color: C.blue, fontSize: 12))),
                if (gs == 'pending') Padding(padding: const EdgeInsets.only(top: 6), child: Text('ملفك مكتمل ✓ وينتظر موافقة الإدارة على الشارة الرمادية.', style: const TextStyle(color: C.blue, fontSize: 12))),
                if (gs == 'none' && pct < 100) Padding(padding: const EdgeInsets.only(top: 6), child: Text('أكمل ملفك 100% لتُراجَع للحصول على الشارة الرمادية.', style: const TextStyle(color: C.mute, fontSize: 12))),
              ]),
            ),
          ),
        ),
      ],
      if (status == 'approved') ...[
        const SizedBox(height: 8),
        JobsByService(svcJobs: _pub?['svc_jobs'] as Map?, services: (_pub?['services'] as List?) ?? (me['services'] as List?) ?? const [], total: jobs),
      ],
      const SizedBox(height: 8),
      Card(
        margin: EdgeInsets.zero,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('رابط ملفك', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
            const SizedBox(height: 6),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: const Color(0xFFF3F8FF), borderRadius: BorderRadius.circular(12)),
              child: Text(link, textDirection: TextDirection.ltr, style: const TextStyle(fontSize: 12.5, color: C.mute)),
            ),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () async {
                    await Clipboard.setData(ClipboardData(text: link));
                    if (mounted) toast(context, 'تم نسخ الرابط');
                  },
                  icon: const Icon(Icons.copy_rounded, size: 18),
                  label: const Text('نسخ'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(child: FilledButton.icon(onPressed: () => showShareCard(context, me), icon: const Icon(Icons.share_rounded, size: 18), label: const Text('مشاركة'))),
            ]),
          ]),
        ),
      ),
      const SizedBox(height: 30),
    ]);
  }
}
