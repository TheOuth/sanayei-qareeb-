import 'package:flutter/material.dart';
import '../prefs.dart';
import '../guide.dart';
import '../core.dart';
import '../push.dart';
import '../theme.dart';
import '../widgets.dart';
import 'app_drawer.dart';
import 'dashboard.dart';
import 'commission.dart';
import 'my_profile.dart';
import 'verify_doc.dart';
import 'notification_detail.dart';
import 'notif_group.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  List? _items;
  Object? _err;
  final Set<String> _sel = {};
  bool _selecting = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _err = null);
    try {
      final r = await Api.rpc('provider_notifications', {'p_id': Store.pid, 'p_token': Store.token});
      Store.refreshUnread();
      if (mounted) setState(() => _items = (r['items'] as List));
    } catch (e) {
      if (mounted) setState(() => _err = e);
    }
  }

  /// تعليم رسالة واحدة كمقروءة عند فتحها
  Future<void> _read(Map n) async {
    if (n['unread'] != true) return;
    setState(() => n['unread'] = false);
    if (Store.unread.value > 0) Store.unread.value = Store.unread.value - 1;
    try {
      await Api.rpc('notif_mark_read', {'p_id': Store.pid, 'p_token': Store.token, 'p_ids': [n['id']]});
    } catch (_) {}
  }

  Future<void> _readAll() async {
    setState(() { for (final n in _items ?? []) { (n as Map)['unread'] = false; } });
    Store.unread.value = 0;
    try {
      await Api.rpc('notif_mark_read', {'p_id': Store.pid, 'p_token': Store.token});
    } catch (_) {}
  }

  void _exitSel() => setState(() { _selecting = false; _sel.clear(); });

  Future<void> _delete() async {
    if (_sel.isEmpty) return;
    final all = _items != null && _sel.length == _items!.length;
    final ok = await showDialog<bool>(
      context: context,
      builder: (dctx) => AlertDialog(
        title: const Text('حذف الرسائل'),
        content: Text(all ? 'سيتم حذف كل الرسائل المعروضة (${_sel.length}). لا يمكن التراجع.' : 'سيتم حذف ${_sel.length} رسالة. لا يمكن التراجع.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dctx, false), child: const Text('إلغاء')),
          FilledButton(style: FilledButton.styleFrom(backgroundColor: C.red), onPressed: () => Navigator.pop(dctx, true), child: const Text('حذف')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.rpc('delete_notifications', {'p_id': Store.pid, 'p_token': Store.token, 'p_ids': _sel.toList()});
      _exitSel();
      await _load();
      Store.refreshUnread();
      if (mounted) toast(context, 'تم الحذف');
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
  }

  PreferredSizeWidget _appBar() {
    if (!_selecting) {
      return bar('الرسائل', bell: false, actions: [
        if (_items != null && _items!.any((e) => (e as Map)['unread'] == true)) IconButton(tooltip: 'تعليم الكل كمقروء', icon: const Icon(Icons.done_all_rounded), onPressed: _readAll),
        if (_items != null && _items!.isNotEmpty) IconButton(tooltip: 'تحديد', icon: const Icon(Icons.checklist_rounded), onPressed: () => setState(() => _selecting = true)),
      ]);
    }
    final total = _items?.length ?? 0;
    final allOn = total > 0 && _sel.length == total;
    return AppBar(
      automaticallyImplyLeading: false,
      leading: IconButton(icon: const Icon(Icons.close_rounded), tooltip: 'إلغاء التحديد', onPressed: _exitSel),
      title: Text(_sel.isEmpty ? 'حدد الرسائل' : 'تم تحديد ${_sel.length}'),
      actions: [
        IconButton(
          tooltip: allOn ? 'إلغاء تحديد الكل' : 'تحديد الكل',
          icon: Icon(allOn ? Icons.deselect_rounded : Icons.select_all_rounded),
          onPressed: () => setState(() {
            if (allOn) {
              _sel.clear();
            } else {
              _sel..clear()..addAll(_items!.map((e) => (e as Map)['id'].toString()));
            }
          }),
        ),
        IconButton(tooltip: 'حذف', icon: const Icon(Icons.delete_outline_rounded), onPressed: _sel.isEmpty ? null : _delete),
      ],
    );
  }

  /// أيقونة الرسالة: صورة الشارة نفسها لإشعارات الشارات
  Widget _leading(String k) {
    final parts = k.split(':');
    final base = parts[0];
    final tier = parts.length > 1 ? parts[1] : '';
    if ((base == 'badge' || base == 'badge_down') && ['gray', 'green', 'blue', 'gold'].contains(tier)) {
      final img = Reinvert(child: Image.asset('assets/badges/badge-$tier.png', width: 32, height: 32));
      if (base == 'badge') return img;
      return SizedBox(width: 44, height: 44, child: Stack(clipBehavior: Clip.none, alignment: Alignment.center, children: [
        img,
        const Positioned(bottom: -3, left: -3, child: CircleAvatar(radius: 10, backgroundColor: C.red, child: Icon(Icons.arrow_downward_rounded, size: 13, color: Colors.white))),
      ]));
    }
    if (base == 'badge_down') return CircleAvatar(backgroundColor: C.red.withOpacity(.12), child: const Icon(Icons.trending_down_rounded, color: C.red));
    return CircleAvatar(backgroundColor: _color(base).withOpacity(.12), child: Icon(_icon(base), color: _color(base)));
  }

  /// الضغط على رسالة مرتبطة بقسم ينقلك إليه؛ التنبيهات العامة لا تنقل إلى مكان
  VoidCallback? _target(String k) {
    final base = k.split(':')[0];
    switch (base) {
      case 'commission':
        return () => openPage('CommissionScreen', () => const CommissionScreen());
      case 'completed':
      case 'request':
      case 'confirm':
      case 'review':
        return () => openPage('DashboardScreen', () => const DashboardScreen());
      case 'badge':
      case 'badge_down':
      case 'account':
      case 'name_ok':
      case 'name_no':
        return () => openPage('MyProfileScreen', () => const MyProfileScreen());
      case 'verify_doc':
        return () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VerifyDocScreen()));
      case 'service':
      case 'verify':
        return () => openEditProfile(context);
      default:
        return null;
    }
  }

  /// رسائل الإدارة والرسائل الطويلة تُفتح في صفحة كاملة؛ ورسائل الأقسام تنقلك مباشرة
  void _open(Map n, String k) {
    final base = k.split(':')[0];
    final grp = NotifGroup.of(k);
    if (grp != null && base != 'commission') {
      Navigator.push(context, MaterialPageRoute(builder: (_) => NotifGroupScreen(group: grp))).then((_) => _load());
      return;
    }
    final t = _target(k);
    final body = (n['body'] ?? '').toString();
    const direct = {'commission', 'request', 'confirm', 'review', 'badge', 'badge_down', 'account', 'service', 'verify', 'verify_doc', 'name_ok', 'name_no'};
    if (t != null && direct.contains(base) && body.length <= 110 && !NotificationDetailScreen.urlRe.hasMatch(body)) return t();
    Navigator.push(context, MaterialPageRoute(builder: (_) => NotificationDetailScreen(n: n, target: t, targetLabel: base == 'verify_doc' ? 'الحصول على شارة التوثيق' : 'فتح القسم')));
  }

  IconData _icon(String k) => switch (k) {
        'request' => Icons.call_received_rounded,
        'confirm' => Icons.task_alt_rounded,
        'review' => Icons.star_rounded,
        'badge' => Icons.workspace_premium_rounded,
        'verify' => Icons.verified_rounded,
        'verify_doc' => Icons.verified_rounded,
        'account' => Icons.manage_accounts_rounded,
        'name_ok' => Icons.check_circle_rounded,
        'name_no' => Icons.cancel_rounded,
        'broadcast' => Icons.campaign_rounded,
        'promo' => Icons.card_giftcard_rounded,
        'service' => Icons.handyman_rounded,
        'commission' => Icons.account_balance_wallet_rounded,
        'commission_thanks' => Icons.favorite_rounded,
        'completed' => Icons.celebration_rounded,
        'update' => Icons.system_update_rounded,
        _ => Icons.mail_rounded,
      };

  Color _color(String k) => switch (k) {
        'request' => C.blue,
        'confirm' => C.green,
        'review' => C.gold,
        'badge' => C.gold,
        'verify' => C.blue,
        'account' => C.navy,
        'name_ok' => C.green,
        'name_no' => C.red,
        'service' => C.blue,
        'commission' => const Color(0xFFE67E22),
        'commission_thanks' => C.green,
        'completed' => C.green,
        'update' => C.blue,
        'promo' => const Color(0xFFE91E63),
        _ => const Color(0xFF6D5BEF),
      };

  String _ago(int ts) {
    final d = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(ts));
    if (d.inMinutes < 1) return 'الآن';
    if (d.inMinutes < 60) return 'قبل ${d.inMinutes} دقيقة';
    if (d.inHours < 24) return 'قبل ${d.inHours} ساعة';
    return 'قبل ${d.inDays} يوم';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: const AppDrawer(current: 'home'),
      floatingActionButton: const GuideFab('الرسائل'), floatingActionButtonLocation: GuideFab.loc, appBar: _appBar(),
      body: Column(children: [
        ValueListenableBuilder<bool>(
          valueListenable: Push.allowed,
          builder: (_, ok, __) => ok
              ? const SizedBox.shrink()
              : Container(
                  margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: const Color(0xFFFFF4DC), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFF3D08A))),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Row(children: [Icon(Icons.notifications_off_rounded, color: Color(0xFFB45309)), SizedBox(width: 8), Expanded(child: Text('الإشعارات متوقفة', style: TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF7A3E00))))]),
                    const SizedBox(height: 6),
                    const Text('فعّل الإشعارات لتصلك طلبات الزبائن ورسائل الإدارة فور وصولها، وإلا قد تفوتك أعمال.', style: TextStyle(height: 1.6, color: Color(0xFF7A3E00))),
                    const SizedBox(height: 10),
                    FilledButton.icon(style: FilledButton.styleFrom(backgroundColor: const Color(0xFFB45309)), onPressed: Push.enable, icon: const Icon(Icons.notifications_active_rounded, size: 18), label: const Text('تفعيل الإشعارات')),
                  ]),
                ),
        ),
        Expanded(child: _content()),
      ]),
    );
  }

  Widget _content() {
    return Builder(builder: (context) {
      return _err != null
          ? ErrorRetry(_err!, _load)
          : _items == null
              ? const Center(child: CircularProgressIndicator())
              : _items!.isEmpty
                  ? const Empty('لا توجد رسائل حتى الآن. ستصلك هنا الطلبات والتقييمات ورسائل الإدارة', icon: Icons.notifications_none_rounded)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: _items!.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 8),
                        itemBuilder: (_, i) {
                          final n = _items![i] as Map;
                          final k = (n['kind'] ?? '').toString();
                          final unread = n['unread'] == true;
                          final down = k.startsWith('badge_down');
                          final id = n['id'].toString();
                          final picked = _sel.contains(id);
                          void toggle() => setState(() { _selecting = true; picked ? _sel.remove(id) : _sel.add(id); });
                          return Container(
                            decoration: BoxDecoration(
                              color: picked ? const Color(0xFFFDE8E8) : (unread ? (down ? const Color(0xFFFFEDED) : const Color(0xFFE3F0FD)) : Colors.white),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: picked ? C.red.withOpacity(.5) : (unread ? (down ? C.red.withOpacity(.35) : C.blue.withOpacity(.4)) : C.hair)),
                            ),
                            child: ListTile(
                              leading: _selecting
                                  ? Checkbox(value: picked, onChanged: (_) => toggle())
                                  : _leading(k),
                              onLongPress: toggle,
                              title: Row(children: [
                                if (unread && !_selecting) Container(width: 9, height: 9, margin: const EdgeInsetsDirectional.only(end: 7), decoration: BoxDecoration(color: down ? C.red : C.blue, shape: BoxShape.circle)),
                                Expanded(child: Text((n['title'] ?? '').toString(), style: TextStyle(fontWeight: unread ? FontWeight.w800 : FontWeight.w600))),
                                if (unread && !_selecting) Container(padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1), decoration: BoxDecoration(color: down ? C.red : C.blue, borderRadius: BorderRadius.circular(8)), child: const Text('جديد', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700))),
                              ]),
                              subtitle: Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                  Text((n['body'] ?? '').toString(), maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(height: 1.45)),
                                  const SizedBox(height: 4),
                                  Text(_ago(n['ts'] as int), style: const TextStyle(fontSize: 11, color: C.mute)),
                                ]),
                              ),
                              onTap: _selecting ? toggle : () { _read(n); _open(n, k); },
                              trailing: !_selecting ? const Icon(Icons.chevron_left_rounded, color: C.mute) : null,
                            ),
                          );
                        },
                      ),
                    );
    });
  }
}
