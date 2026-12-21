import 'package:flutter/material.dart';
import '../guide.dart';
import 'app_drawer.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'location.dart';
import 'provider.dart';
import '../push.dart';
import 'requests.dart';

class ListScreen extends StatefulWidget {
  final Service service;
  const ListScreen({super.key, required this.service});
  @override
  State<ListScreen> createState() => _ListScreenState();
}

class _ListScreenState extends State<ListScreen> {
  Map<String, dynamic>? _loc = Store.loc;
  Map? _res;
  Object? _err;
  bool _loading = true;
  String _sort = '';
  bool _multi = false;
  bool _sending = false;
  final List<String> _sel = [];
  static const int _maxMulti = 3;

  void _toggle(Map p) {
    final id = p['id'].toString();
    setState(() {
      if (_sel.contains(id)) {
        _sel.remove(id);
      } else if (_sel.length >= _maxMulti) {
        toast(context, 'الحد الأقصى $_maxMulti مقدمي خدمة في المرة الواحدة');
      } else {
        _sel.add(id);
      }
    });
  }

  Future<void> _sendMulti(List items) async {
    if (_sending || _sel.isEmpty) return;
    if (!await showSafetyConfirm(context, provider: false, ok: 'فهمت، أرسل الطلبات') || !mounted) return;
    setState(() => _sending = true);
    int ok = 0, old = 0, fail = 0;
    final l = Store.loc;
    for (final id in List<String>.from(_sel)) {
      Map? it;
      for (final x in items) {
        if (x is Map && x['id'].toString() == id) it = x;
      }
      try {
        final r = await Api.rpc('create_request', {'p': {'provider_id': id, 'anon_id': Store.anon, 'client_pid': Store.pid, 'account_id': Store.aid, 'account_token': Store.atoken, 'service': widget.service.id, 'hood': Store.hood, 'landmark': Store.landmark, 'city_id': l?['city_id'] ?? it?['city_id']}});
        if (r is Map && r['existing'] == true) { old++; } else { ok++; }
      } catch (_) {
        fail++;
      }
    }
    Push.syncClient();
    Store.refreshReqBadge();
    if (!mounted) return;
    setState(() { _sending = false; _multi = false; _sel.clear(); });
    final msg = [
      if (ok > 0) 'أُرسل طلبك إلى $ok ${ok == 1 ? 'مقدم خدمة' : 'من مقدمي الخدمة'}.',
      if (old > 0) 'لديك طلب قائم سابقًا عند $old.',
      if (fail > 0) 'تعذّر الإرسال إلى $fail، حاول لاحقًا.',
    ].join('\n');
    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(ok > 0 ? 'تم إرسال طلبك' : 'لم يُرسل طلب جديد'),
        content: Text(msg, style: const TextStyle(height: 1.7)),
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
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (_loc == null) {
      setState(() => _loading = false);
      return;
    }
    setState(() { _loading = true; _err = null; });
    try {
      final r = await Api.rpc('nearby_providers', {'p_lat': _loc!['lat'], 'p_lng': _loc!['lng'], 'p_service': widget.service.id, 'p_city': _loc!['city_id']});
      if (mounted) setState(() { _res = r as Map; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _err = e; _loading = false; });
    }
  }

  Future<void> _pick() async {
    final r = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const LocationScreen()));
    if (r == true) {
      _loc = Store.loc;
      _load();
    }
  }

  Widget _pickBox(String title, String sub, String btn) => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.place_rounded, size: 84, color: C.blue),
            const SizedBox(height: 16),
            Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, height: 1.4)),
            const SizedBox(height: 8),
            Text(sub, textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, color: C.mute)),
            const SizedBox(height: 22),
            SizedBox(width: double.infinity, child: FilledButton.icon(
              style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
              onPressed: _pick, icon: const Icon(Icons.my_location_rounded), label: Text(btn))),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final s = widget.service;
    return Scaffold(
      drawer: const AppDrawer(current: 'home'),
      floatingActionButton: const GuideFab('الخدمة'), floatingActionButtonLocation: GuideFab.loc, appBar: bar('${s.icon} ${s.name}'),
      body: Builder(builder: (_) {
        if (_loc == null) {
          return _pickBox('قم باختيار موقعك ليظهر لك مقدمو الخدمات', 'نعرض لك الأقرب إليك أولًا', 'اختيار الموقع');
        }
        if (_loading) return const Center(child: CircularProgressIndicator());
        if (_err != null) return ErrorRetry(_err!, _load);
        final tier = _res?['tier'] ?? 'none';
        final items = (_res?['items'] as List?) ?? [];
        final shown = sortProviders(items, _sort);
        String note = '';
        if (tier == 'nearest_city') note = 'لا يوجد مقدم خدمة ضمن نطاقك الآن، هذه أقرب النتائج في مدينتك.';
        if (tier == 'other_city') note = 'لا يوجد في مدينتك الآن، هؤلاء أقرب مقدمي الخدمة في مدن أخرى.';
        return Column(children: [
          Expanded(child: RefreshIndicator(
          onRefresh: _load,
          child: ListView(padding: const EdgeInsets.all(16), children: [
            if (items.isNotEmpty) Row(children: [
              Expanded(
                child: InkWell(
                  onTap: _pick,
                  child: Row(children: [
                    const Icon(Icons.place_rounded, size: 18, color: C.blue),
                    const SizedBox(width: 4),
                    Flexible(child: Text(_loc!['label'] ?? '', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: C.blue, fontWeight: FontWeight.w600))),
                    const SizedBox(width: 6),
                    const Text('تغيير', style: TextStyle(color: C.mute, fontSize: 12)),
                  ]),
                ),
              ),
              if (items.length > 1) SortMenu(value: _sort, onChanged: (v) => setState(() => _sort = v)),
            ]),
            const SizedBox(height: 6),
            if (items.length > 1)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(children: [
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact, textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                    onPressed: () => setState(() { _multi = !_multi; _sel.clear(); }),
                    icon: Icon(_multi ? Icons.close_rounded : Icons.checklist_rounded, size: 18),
                    label: Text(_multi ? 'إلغاء الاختيار' : 'أرسل الطلب لأكثر من مقدم خدمة'),
                  ),
                ]),
              ),
            if (_multi) const Padding(padding: EdgeInsets.only(bottom: 8), child: Text('اختر حتى $_maxMulti من مقدمي الخدمة وأرسل لهم دفعة واحدة، وأول من يقبل يتواصل معك.', style: TextStyle(color: C.mute, fontSize: 12.5))),
            if (items.isEmpty)
              SizedBox(height: 460, child: Meta.stateClosed((Meta.stateOf((_loc?['city_id'] ?? '').toString())?.id) ?? '') ? _pickBox('الخدمة غير متاحة حاليًا في ولايتك', 'قم باختيار موقع آخر ليظهر لك مقدمو الخدمات', 'اختيار موقع آخر') : _pickBox('لا يوجد مقدمو خدمة في «${_loc?['label'] ?? ''}» حاليًا', 'قم باختيار موقع آخر ليظهر لك مقدمو الخدمات', 'اختيار موقع آخر'))
            else ...[
              if (note.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(note, style: const TextStyle(color: C.mute, fontSize: 13))),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: shown.length,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3, mainAxisSpacing: 8, crossAxisSpacing: 8, mainAxisExtent: 158),
                itemBuilder: (_, i) {
                  final p = shown[i] as Map;
                  if (_multi) {
                    final on = _sel.contains(p['id'].toString());
                    return Stack(children: [
                      Positioned.fill(child: Container(decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: on ? C.blue : Colors.transparent, width: 2), color: on ? C.blue.withOpacity(.07) : null), child: ProviderMini(p: p, onTap: () => _toggle(p)))),
                      PositionedDirectional(top: 6, start: 6, child: IgnorePointer(child: Icon(on ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded, color: on ? C.blue : C.mute, size: 22))),
                    ]);
                  }
                  return ProviderMini(p: p, onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProviderScreen(id: p['id'], service: s.id))));
                },
              ),
            ],
          ]),
        )),
          if (_multi && _sel.isNotEmpty)
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 6, 16, 10),
                child: SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _sending ? null : () => _sendMulti(items),
                    child: Text(_sending ? 'جارٍ الإرسال...' : 'أرسل الطلب إلى ${_sel.length} ${_sel.length == 1 ? 'مقدم خدمة' : 'من مقدمي الخدمة'}'),
                  ),
                ),
              ),
            ),
        ]);
      }),
    );
  }
}
