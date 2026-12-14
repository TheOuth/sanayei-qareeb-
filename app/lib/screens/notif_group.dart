import 'package:flutter/material.dart';
import '../prefs.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'app_drawer.dart';

/// صفحة تجمع رسائل نوع واحد (التوثيق، طلبات التغيير، الخدمات، الإدارة) مع تواريخها
class NotifGroup {
  final String title;
  final IconData icon;
  final Color color;
  final Set<String> kinds;
  final String empty;
  const NotifGroup(this.title, this.icon, this.color, this.kinds, this.empty);

  static const badges = NotifGroup('رسائل التوثيق', Icons.workspace_premium_rounded, C.gold, {'badge', 'badge_down'}, 'لا توجد رسائل توثيق بعد');
  static const changes = NotifGroup('طلبات التغيير', Icons.edit_note_rounded, C.blue, {'name_ok', 'name_no'}, 'لا توجد ردود على طلبات التغيير بعد');
  static const services = NotifGroup('الخدمات الخاصة', Icons.handyman_rounded, C.blue, {'service'}, 'لا توجد رسائل عن الخدمات بعد');
  static const admin = NotifGroup('رسائل الإدارة', Icons.support_agent_rounded, C.navy, {'account', 'admin', 'commission', 'commission_thanks'}, 'لا توجد رسائل من الإدارة بعد');

  /// المجموعة التي تنتمي لها رسالة، أو null إن لم تكن لها صفحة مجمّعة
  static NotifGroup? of(String kind) {
    final b = kind.split(':')[0];
    for (final g in [badges, changes, services, admin]) {
      if (g.kinds.contains(b)) return g;
    }
    return null;
  }
}

class NotifGroupScreen extends StatefulWidget {
  final NotifGroup group;
  const NotifGroupScreen({super.key, required this.group});
  @override
  State<NotifGroupScreen> createState() => _NotifGroupScreenState();
}

class _NotifGroupScreenState extends State<NotifGroupScreen> {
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
      final r = await Api.rpc('provider_notifications', {'p_id': Store.pid, 'p_token': Store.token});
      final all = (r['items'] as List);
      final mine = all.where((n) => widget.group.kinds.contains((n['kind'] ?? '').toString().split(':')[0])).toList();
      final ids = mine.where((n) => n['unread'] == true).map((n) => n['id']).toList();
      if (ids.isNotEmpty) {
        try {
          await Api.rpc('notif_mark_read', {'p_id': Store.pid, 'p_token': Store.token, 'p_ids': ids});
          Store.refreshUnread();
        } catch (_) {}
      }
      if (mounted) setState(() => _l = mine);
    } catch (e) {
      if (mounted) setState(() => _err = e);
    }
  }

  String _dt(int ts) {
    final d = DateTime.fromMillisecondsSinceEpoch(ts);
    final h = d.hour % 12 == 0 ? 12 : d.hour % 12;
    return '${d.year}/${d.month.toString().padLeft(2, '0')}/${d.day.toString().padLeft(2, '0')}  $h:${d.minute.toString().padLeft(2, '0')} ${d.hour < 12 ? 'ص' : 'م'}';
  }

  Widget _lead(String k, Color col) {
    if (k.startsWith('badge:') || k.startsWith('badge_down:')) {
      final t = k.split(':')[1];
      return Opacity(opacity: k.startsWith('badge_down') ? .55 : 1, child: Reinvert(child: Image.asset('assets/badges/badge-$t.png', width: 38, height: 38, errorBuilder: (_, __, ___) => Icon(widget.group.icon, color: col))));
    }
    final ok = k == 'name_ok';
    final no = k == 'name_no';
    return Icon(ok ? Icons.check_circle_rounded : (no ? Icons.cancel_rounded : widget.group.icon), color: ok ? C.green : (no ? C.red : col), size: 32);
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.group;
    final l = _l;
    return Scaffold(
      appBar: bar(g.title),
      body: _err != null
          ? ErrorRetry(_err!, _load)
          : l == null
              ? const Center(child: CircularProgressIndicator())
              : l.isEmpty
                  ? Empty(g.empty, icon: g.icon)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        physics: const AlwaysScrollableScrollPhysics(),
                        padding: const EdgeInsets.all(16),
                        itemCount: l.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 8),
                        itemBuilder: (_, i) {
                          final n = l[i] as Map;
                          final k = (n['kind'] ?? '').toString();
                          return Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
                            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              _lead(k, g.color),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                  Text((n['title'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.w800, height: 1.4)),
                                  if ((n['body'] ?? '').toString().isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(n['body'].toString(), style: const TextStyle(height: 1.6, color: Color(0xFF3B4A5A)))),
                                  Padding(padding: const EdgeInsets.only(top: 6), child: Text(_dt(n['ts'] as int), style: const TextStyle(fontSize: 11.5, color: C.mute))),
                                ]),
                              ),
                            ]),
                          );
                        },
                      ),
                    ),
    );
  }
}
