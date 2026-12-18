import 'package:flutter/material.dart';
import '../guide.dart';
import '../core.dart';
import '../widgets.dart';
import '../theme.dart';

class LocationScreen extends StatefulWidget {
  const LocationScreen({super.key});
  @override
  State<LocationScreen> createState() => _LocationScreenState();
}

class _LocationScreenState extends State<LocationScreen> {
  StateG? _st;
  bool _busy = false;
  late final TextEditingController _hood = TextEditingController(text: Store.hood);
  late final TextEditingController _lm = TextEditingController(text: Store.landmark);

  void _saveNote() => Store.setPlaceNote(_hood.text, _lm.text);

  @override
  void dispose() {
    _saveNote();
    _hood.dispose();
    _lm.dispose();
    super.dispose();
  }

  Widget _noteCard() => Card(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('وصف أدق لمكانك (اختياري)', style: TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 2),
            const Text('يساعد مقدم الخدمة على الوصول إليك بسرعة. الحي يراه مع طلبك، وأقرب معلم يراه بعد قبوله فقط.', style: TextStyle(color: C.mute, fontSize: 12.5, height: 1.5)),
            const SizedBox(height: 10),
            TextField(controller: _hood, maxLength: 40, onChanged: (_) => _saveNote(), decoration: const InputDecoration(labelText: 'الحي أو المربع', hintText: 'مثال: الصحافة زلط', counterText: '')),
            const SizedBox(height: 8),
            TextField(controller: _lm, maxLength: 60, onChanged: (_) => _saveNote(), decoration: const InputDecoration(labelText: 'أقرب معلم', hintText: 'مثال: بالقرب من مسجد النور', counterText: '')),
          ]),
        ),
      );

  Future<void> _gps() async {
    setState(() => _busy = true);
    final l = await detectLocation(context);
    if (!mounted) return;
    setState(() => _busy = false);
    if (l != null) {
      final st = Meta.stateOf((l['city_id'] ?? '').toString());
      if (st != null && Meta.stateClosed(st.id)) toast(context, 'الخدمة غير متاحة حاليًا في ولاية ${st.name}');
      Navigator.pop(context, true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: const GuideFab('موقعي'), floatingActionButtonLocation: GuideFab.loc, appBar: AppBar(automaticallyImplyLeading: false, title: Text(_st == null ? 'موقعي' : _st!.name), leading: BackButton(onPressed: () { if (_st == null) { Navigator.pop(context); } else { setState(() => _st = null); } })),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        if (_st == null) ...[
          _noteCard(),
          const SizedBox(height: 6),
          FilledButton.icon(
            onPressed: _busy ? null : _gps,
            icon: _busy ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.my_location_rounded),
            label: const Text('حدّد موقعي تلقائيًا (GPS)'),
          ),
          const SizedBox(height: 6),
          const Text('الـ GPS يعطيك الأقرب بدقة. أو اختر ولايتك ثم مدينتك:', style: TextStyle(color: C.mute, fontSize: 13)),
          const SizedBox(height: 10),
          for (final s in Meta.states)
            Card(
              color: Meta.stateClosed(s.id) ? const Color(0xFFF1F3F6) : null,
              child: ListTile(
                enabled: !Meta.stateClosed(s.id),
                title: Text(s.name),
                subtitle: Meta.stateClosed(s.id) ? const Text('غير متاحة حاليًا', style: TextStyle(color: C.red, fontSize: 12.5)) : null,
                trailing: Icon(Meta.stateClosed(s.id) ? Icons.lock_outline_rounded : Icons.chevron_left_rounded),
                onTap: Meta.stateClosed(s.id) ? null : () => setState(() => _st = s),
              ),
            ),
        ] else
          for (final c in _st!.cities)
            Card(
              child: ListTile(
                title: Text(c.name),
                onTap: () async {
                  await Store.setLoc({'lat': c.lat, 'lng': c.lng, 'city_id': c.id, 'label': c.name, 'gps': false});
                  if (mounted) Navigator.pop(context, true);
                },
              ),
            ),
      ]),
    );
  }
}
