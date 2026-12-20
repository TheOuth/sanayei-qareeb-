import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import '../prefs.dart';
import 'name_change.dart';
import 'delete_account.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker/image_picker.dart';
import '../core.dart';
import 'legal.dart';
import '../theme.dart';
import '../widgets.dart';

class ProfileForm extends StatefulWidget {
  final bool isRegister;
  /// التسجيل من حساب موجود: لا نطلب كلمة سر، ولا الهاتف إن كان موجودًا بالحساب
  final bool fromAccount;
  final Map? initial;
  final Widget? header;
  final Widget? footer;
  final Future<void> Function(Map<String, dynamic>) onSubmit;
  const ProfileForm({super.key, required this.isRegister, this.fromAccount = false, this.initial, this.header, this.footer, required this.onSubmit});
  @override
  State<ProfileForm> createState() => _ProfileFormState();
}

class _ProfileFormState extends State<ProfileForm> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _wa = TextEditingController();
  final _email = TextEditingController();
  final _pw = TextEditingController();
  final _exp = TextEditingController();
  final _price = TextEditingController();
  final _pmax = TextEditingController();
  final _bio = TextEditingController();
  int? _d, _m, _y;
  bool get _bdLocked => !widget.isRegister && widget.initial?['birth_date'] != null && widget.initial!['birth_date'].toString().length >= 10;
  StateG? _st;
  City? _city;
  final Set<String> _services = {};
  String _svQ = '';
  final Set<String> _openCats = {};
  String _radius = '10';
  String _from = '08:00', _to = '20:00';
  String _photo = '';
  bool _busy = false, _ok18 = false, _sending = false;
  String _customName = '', _customNote = '';
  List _customList = [];
  double? _lat, _lng;

  static const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  @override
  void initState() {
    super.initState();
    if (!widget.isRegister) { _loadCustom(); _loadPf(); }
    if (widget.isRegister && widget.fromAccount) _name.text = Store.aName;
    final i = widget.initial;
    if (i != null) {
      _name.text = (i['name'] ?? '').toString();
      _wa.text = phoneBody((i['whatsapp'] ?? '').toString());
      _email.text = (i['email'] ?? '').toString();
      _exp.text = (i['experience'] ?? '').toString();
      _price.text = (i['price'] ?? '').toString();
      _pmax.text = ((i['price_max'] ?? 0) == 0 ? (i['price'] ?? '') : i['price_max']).toString();
      _bio.text = (i['bio'] ?? '').toString();
      _services.addAll((i['services'] as List).map((e) => e.toString()));
      _radius = (i['radius'] ?? '10').toString();
      _from = (i['from'] ?? '08:00').toString();
      _to = (i['to'] ?? '20:00').toString();
      _photo = (i['photo'] ?? '').toString();
      final c = Meta.city((i['city_id'] ?? '').toString());
      if (c != null) {
        _city = c;
        _st = Meta.stateOf(c.id);
      }
      final bd = i['birth_date'];
      if (bd is String && bd.length >= 10) {
        _y = int.tryParse(bd.substring(0, 4));
        _m = int.tryParse(bd.substring(5, 7));
        _d = int.tryParse(bd.substring(8, 10));
      }
    }
  }

  /// معرض الأعمال (حتى 5): صورة + شرح قصير، يُحفظ بزر مستقل
  final List<Map<String, dynamic>> _pf = [];
  bool _pfBusy = false, _pfLoaded = false;

  Future<void> _loadPf() async {
    try {
      final r = await Api.rpc('provider_my_portfolio', {'p_id': Store.pid, 'p_token': Store.token});
      if (!mounted || r is! List) return;
      setState(() {
        _pf.clear();
        for (final x in r) {
          _pf.add({'img': (x['img'] ?? '').toString(), 'cap': TextEditingController(text: (x['cap'] ?? '').toString())});
        }
        _pfLoaded = true;
      });
    } catch (_) {}
  }

  Future<void> _pfAdd() async {
    if (_pf.length >= 5) return;
    try {
      final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1000, imageQuality: 85);
      if (x == null) return;
      final dec = img.decodeImage(await x.readAsBytes());
      if (dec == null) return;
      final small = dec.width > 800 ? img.copyResize(dec, width: 800) : dec;
      final jpg = img.encodeJpg(small, quality: 72);
      if (mounted) setState(() => _pf.add({'img': 'data:image/jpeg;base64,${base64Encode(jpg)}', 'cap': TextEditingController()}));
    } catch (_) {
      if (mounted) toast(context, 'تعذّر اختيار الصورة');
    }
  }

  Future<void> _pfSave() async {
    setState(() => _pfBusy = true);
    try {
      await Api.rpc('set_portfolio', {'p_id': Store.pid, 'p_token': Store.token, 'p_items': [for (final e in _pf) {'img': e['img'], 'cap': (e['cap'] as TextEditingController).text.trim()}]});
      if (mounted) toast(context, 'تم حفظ معرض الأعمال');
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _pfBusy = false);
  }

  Widget _pfSection() => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Text('أضف صور خدمات نفّذتها سابقًا (داخل التطبيق أو خارجه) مع شرح قصير. تظهر للزبائن في صفحة «سنوات الخبرة».', style: TextStyle(color: C.mute, fontSize: 12.5, height: 1.6)),
        const SizedBox(height: 10),
        if (!_pfLoaded) const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator(strokeWidth: 2.5))),
        for (int i = 0; i < _pf.length; i++)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: const Color(0xFFF6FAFF), borderRadius: BorderRadius.circular(14), border: Border.all(color: C.hair)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: SizedBox(height: 150, child: photoBytes(_pf[i]['img']) == null ? const ColoredBox(color: C.hair) : Reinvert(child: Image.memory(photoBytes(_pf[i]['img'])!, fit: BoxFit.cover))),
              ),
              const SizedBox(height: 8),
              TextField(controller: _pf[i]['cap'] as TextEditingController, maxLength: 120, maxLines: 2, decoration: const InputDecoration(labelText: 'شرح مختصر عن العمل')),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: TextButton.icon(style: TextButton.styleFrom(foregroundColor: C.red), onPressed: () => setState(() => _pf.removeAt(i)), icon: const Icon(Icons.delete_outline_rounded, size: 18), label: const Text('حذف هذا العمل')),
              ),
            ]),
          ),
        if (_pf.length < 5) OutlinedButton.icon(onPressed: _pfAdd, icon: const Icon(Icons.add_photo_alternate_rounded), label: Text('إضافة عمل (${_pf.length}/5)')),
        const SizedBox(height: 8),
        FilledButton(onPressed: _pfBusy ? null : _pfSave, child: Text(_pfBusy ? 'جارٍ الحفظ…' : 'حفظ المعرض')),
      ]);

  Future<void> _loadCustom() async {
    try {
      final r = await Api.rpc('my_custom_services', {'p_id': Store.pid, 'p_token': Store.token});
      if (mounted && r is List) setState(() => _customList = r);
    } catch (_) {}
  }

  Future<void> _customDialog() async {
    final n = TextEditingController(text: _customName);
    final d = TextEditingController(text: _customNote);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('اقتراح خدمة خاصة'),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text('إن كانت خدمتك غير موجودة في القائمة اكتبها هنا. تراجعها الإدارة وقد تضيفها للجميع.', style: TextStyle(fontSize: 12.5, height: 1.5)),
          const SizedBox(height: 10),
          TextField(controller: n, maxLength: 40, decoration: const InputDecoration(labelText: 'اسم الخدمة')),
          TextField(controller: d, maxLength: 200, maxLines: 2, decoration: const InputDecoration(labelText: 'وصف قصير (اختياري)')),
        ]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('إرسال للإدارة')),
        ],
      ),
    );
    if (ok != true) return;
    final name = n.text.trim();
    if (name.length < 2) return toast(context, 'اكتب اسم الخدمة');
    if (widget.isRegister) {
      setState(() { _customName = name; _customNote = d.text.trim(); });
      return;
    }
    try {
      await Api.rpc('suggest_service', {'p_id': Store.pid, 'p_token': Store.token, 'p_name': name, 'p_note': d.text.trim()});
      if (mounted) toast(context, 'أرسلنا اقتراحك للإدارة وسنخبرك بالقرار في الرسائل');
      await _loadCustom();
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
  }

  void _toggleSvc(String id, bool v) {
    if (v && !_services.contains(id) && _services.length >= 3) return toast(context, 'يمكنك اختيار 3 خدمات كحد أقصى');
    setState(() => v ? _services.add(id) : _services.remove(id));
  }

  Widget _svcChip(Service s) => FilterChip(
        label: Text('${s.icon} ${s.name}'),
        selected: _services.contains(s.id),
        onSelected: (v) => _toggleSvc(s.id, v),
      );

  /// اختيار الخدمات: شريط المختار أعلى، بحث، وتصنيفات مطوية
  Widget _servicePicker() {
    final q = _svQ.trim();
    final chosen = Meta.services.where((s) => _services.contains(s.id)).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: const Color(0xFFF3F8FF), borderRadius: BorderRadius.circular(12), border: Border.all(color: C.hair)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('اخترت ${_services.length} من 3', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
          if (chosen.isNotEmpty) ...[
            const SizedBox(height: 6),
            Wrap(spacing: 6, runSpacing: 4, children: [
              for (final s in chosen) InputChip(label: Text('${s.icon} ${s.name}'), onDeleted: () => _toggleSvc(s.id, false)),
            ]),
          ] else
            const Padding(padding: EdgeInsets.only(top: 4), child: Text('ابحث أو افتح تصنيفًا واختر خدماتك', style: TextStyle(color: C.mute, fontSize: 12.5))),
        ]),
      ),
      const SizedBox(height: 10),
      TextField(
        onChanged: (v) => setState(() => _svQ = v),
        decoration: InputDecoration(labelText: 'ابحث عن خدمة', prefixIcon: const Icon(Icons.search_rounded), suffixIcon: q.isEmpty ? null : IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => setState(() => _svQ = ''))),
      ),
      if (q.isNotEmpty) ...[
        const SizedBox(height: 8),
        Builder(builder: (_) {
          final hit = Meta.services.where((s) => s.name.contains(q)).toList();
          if (hit.isEmpty) return const Padding(padding: EdgeInsets.all(8), child: Text('لا توجد خدمة بهذا الاسم. يمكنك اقتراح خدمة خاصة بالأسفل.', style: TextStyle(color: C.mute, fontSize: 12.5)));
          return Wrap(spacing: 6, runSpacing: 4, children: [for (final s in hit) _svcChip(s)]);
        }),
      ] else
        for (final c in Meta.cats)
          if (Meta.services.any((s) => s.cat == c.id)) Builder(builder: (_) {
            final list = Meta.services.where((s) => s.cat == c.id).toList();
            final n = list.where((s) => _services.contains(s.id)).length;
            final open = _openCats.contains(c.id);
            return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: () => setState(() => open ? _openCats.remove(c.id) : _openCats.add(c.id)),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
                  child: Row(children: [
                    Expanded(child: Text('${c.icon} ${c.name}', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14, color: Color(c.color)))),
                    if (n > 0) Container(margin: const EdgeInsetsDirectional.only(end: 8), padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2), decoration: BoxDecoration(color: C.blue, borderRadius: BorderRadius.circular(10)), child: Text('$n', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12))),
                    Text('${list.length}', style: const TextStyle(color: C.mute, fontSize: 12)),
                    Icon(open ? Icons.expand_less_rounded : Icons.expand_more_rounded, color: C.mute),
                  ]),
                ),
              ),
              if (open) Padding(padding: const EdgeInsets.only(bottom: 6), child: Wrap(spacing: 6, runSpacing: 4, children: [for (final s in list) _svcChip(s)])),
              const Divider(height: 1),
            ]);
          }),
    ]);
  }


  Widget _customSection() {
    final st = const {'pending': ['بانتظار موافقة الإدارة', Color(0xFFB45309)], 'approved': ['تمت الموافقة', C.green], 'rejected': ['لم تُقبل', C.red]};
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const SizedBox(height: 8),
      OutlinedButton.icon(onPressed: _customDialog, icon: const Icon(Icons.add_circle_outline_rounded, size: 18), label: const Text('خدمتي غير موجودة؟ اقترح خدمة خاصة')),
      if (widget.isRegister && _customName.isNotEmpty)
        Padding(padding: const EdgeInsets.only(top: 6), child: Row(children: [const Icon(Icons.check_circle_rounded, color: C.green, size: 18), const SizedBox(width: 6), Expanded(child: Text('خدمة مقترحة: $_customName (تراجعها الإدارة)')), IconButton(onPressed: () => setState(() { _customName = ''; _customNote = ''; }), icon: const Icon(Icons.close_rounded, size: 18))])),
      for (final c in _customList.where((x) => x['status'] != 'approved').take(5))
        Padding(
          padding: const EdgeInsets.only(top: 6),
          child: Text('• ${c['name']} — ${(st[c['status']] ?? ['', C.mute])[0]}${(c['suggest'] ?? '').toString().isNotEmpty ? ' (اقتراح الإدارة: ${c['suggest']})' : ''}', style: TextStyle(fontSize: 12.5, color: (st[c['status']] ?? ['', C.mute])[1] as Color)),
        ),
    ]);
  }

  Future<void> _pickPhoto() async {
    try {
      final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1000, imageQuality: 90);
      if (x == null) return;
      final dec = img.decodeImage(await x.readAsBytes());
      if (dec == null) return;
      if (!widget.isRegister) {
        // حساب موجود: نرفع الصورة إلى التخزين ونحفظ الرابط فقط
        setState(() => _busy = true);
        try {
          final jpg = img.encodeJpg(img.copyResizeCropSquare(dec, size: 320), quality: 80);
          final r = await callFunction('upload-photo', {'id': Store.pid, 'token': Store.token, 'image': base64Encode(jpg)});
          if (mounted) setState(() => _photo = (r['url'] ?? '').toString());
        } catch (e) {
          if (mounted) toast(context, errMsg(e));
        }
        if (mounted) setState(() => _busy = false);
        return;
      }
      // تسجيل جديد (لا يوجد حساب بعد): صورة مصغّرة صغيرة الحجم
      var size = 128;
      String out = '';
      while (size >= 64) {
        final sq = img.copyResizeCropSquare(dec, size: size);
        for (var q = 70; q >= 40; q -= 10) {
          final s = 'data:image/jpeg;base64,${base64Encode(img.encodeJpg(sq, quality: q))}';
          if (s.length <= 50000) { out = s; break; }
        }
        if (out.isNotEmpty) break;
        size -= 32;
      }
      if (out.isNotEmpty && mounted) setState(() => _photo = out);
    } catch (_) {
      if (mounted) toast(context, 'تعذّر اختيار الصورة');
    }
  }

  bool get _emailSaved => _savedEmail.isNotEmpty && _email.text.trim().toLowerCase() == _savedEmail;
  bool _verified = false;
  late String _savedEmail = (widget.initial?['email'] ?? '').toString();
  bool _savingEmail = false;

  Future<void> _saveEmail() async {
    final em = _email.text.trim().toLowerCase();
    if (em.isNotEmpty && !RegExp(r'^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$').hasMatch(em)) return toast(context, 'البريد الإلكتروني غير صحيح');
    setState(() => _savingEmail = true);
    try {
      await Api.rpc('update_profile', {'p_id': Store.pid, 'p_token': Store.token, 'p': {'email': em}});
      if (mounted) {
        setState(() { _savedEmail = em; _verified = false; _codeOpen = false; });
        toast(context, em.isEmpty ? 'تم حذف البريد' : 'تم حفظ البريد. اضغط "أرسل رمز التأكيد" لتوثيقه');
      }
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _savingEmail = false);
  }

  /// زر واحد: يحفظ البريد ثم يرسل الرمز ويفتح خانة الإدخال
  Future<void> _confirmEmail() async {
    final em = _email.text.trim().toLowerCase();
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$').hasMatch(em)) return toast(context, 'البريد الإلكتروني غير صحيح');
    setState(() => _savingEmail = true);
    try {
      await Api.rpc('update_profile', {'p_id': Store.pid, 'p_token': Store.token, 'p': {'email': em}});
      final chk = await Api.rpc('provider_self', {'p_id': Store.pid, 'p_token': Store.token});
      if (!mounted) return;
      if (chk is! Map || (chk['email'] ?? '').toString().toLowerCase() != em) {
        setState(() => _savingEmail = false);
        return toast(context, 'تعذّر حفظ البريد، حاول مرة أخرى');
      }
      setState(() { _savedEmail = em; _verified = chk['email_verified'] == true; _codeOpen = false; _savingEmail = false; });
      if (_verified) return;
    } catch (e) {
      if (mounted) { setState(() => _savingEmail = false); toast(context, errMsg(e)); }
      return;
    }
    await _sendCode();
  }

  final _code = TextEditingController();
  bool _codeOpen = false, _checking = false;
  int _cool = 0;
  Timer? _coolT;

  @override
  void dispose() {
    _coolT?.cancel();
    super.dispose();
  }

  void _startCool([int s = 60]) {
    _coolT?.cancel();
    setState(() => _cool = s);
    _coolT = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _cool = _cool - 1);
      if (_cool <= 0) t.cancel();
    });
  }

  Future<void> _sendCode() async {
    setState(() => _sending = true);
    try {
      await callFunction('send-email-code', {'id': Store.pid, 'token': Store.token});
      if (!mounted) return;
      _code.clear();
      setState(() => _codeOpen = true);
      _startCool();
      toast(context, 'أرسلنا رمزًا من 4 أرقام إلى بريدك (تفقد الرسائل غير المرغوبة أيضًا)');
    } catch (e) {
      if (mounted) {
        // إن كان هناك رمز أُرسل قبل قليل نُبقي خانة الإدخال ظاهرة
        if (e is ApiError && e.code == 'wait') setState(() => _codeOpen = true);
        toast(context, errMsg(e));
      }
    }
    if (mounted) setState(() => _sending = false);
  }

  Future<void> _checkCode() async {
    final c = _code.text.trim();
    if (c.length != 4) return toast(context, 'اكتب الرمز المكوّن من 4 أرقام');
    setState(() => _checking = true);
    try {
      final r = await Api.rpc('verify_email_code', {'p_id': Store.pid, 'p_token': Store.token, 'p_code': c});
      if (!mounted) return;
      if (r['ok'] == true) {
        setState(() { _verified = true; _codeOpen = false; });
        toast(context, 'تم توثيق بريدك ✓');
      } else {
        final e = r['error'];
        _code.clear();
        if (e == 'wrong') {
          toast(context, 'الرمز غير صحيح (متبقي ${r['left']} محاولات). أعد الكتابة');
        } else {
          toast(context, e == 'expired' ? 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا' : e == 'too_many' ? 'محاولات كثيرة. اطلب رمزًا جديدًا' : 'اطلب رمزًا جديدًا');
        }
      }
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _checking = false);
  }

  Widget _codeBox() {
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: const Color(0xFFF3F8FF), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFDCE8F5))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Text('اكتب الرمز الذي وصل إلى بريدك', style: TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        TextField(
          controller: _code,
          keyboardType: TextInputType.number,
          maxLength: 4,
          textAlign: TextAlign.center,
          textDirection: TextDirection.ltr,
          style: const TextStyle(fontSize: 28, letterSpacing: 12),
          decoration: const InputDecoration(counterText: '', hintText: '••••'),
        ),
        const SizedBox(height: 8),
        Row(children: [
          Expanded(child: FilledButton(onPressed: _checking ? null : _checkCode, child: Text(_checking ? 'جارٍ التحقق…' : 'تأكيد الرمز'))),
          const SizedBox(width: 8),
          OutlinedButton(onPressed: (_sending || _cool > 0) ? null : _sendCode, child: Text(_cool > 0 ? 'إعادة الإرسال ($_cool)' : 'إرسال رمز جديد')),
        ]),
        const SpamTip(),
      ]),
    );
  }

  /// البريد مؤكَّد ومقفل (يُغيَّر بطلب للإدارة فقط)
  bool get _emailVerified => _savedEmail.isNotEmpty && (_verified || widget.initial?['email_verified'] == true) && _email.text.trim().toLowerCase() == _savedEmail;

  Widget _emailStatus() {
    final typed = _email.text.trim().toLowerCase();
    final ok = RegExp(r'^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$').hasMatch(typed);
    final busy = _savingEmail || _sending;
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (!_codeOpen || typed != _savedEmail)
          Row(children: [
            FilledButton.icon(
              style: FilledButton.styleFrom(minimumSize: const Size(0, 44)),
              onPressed: (busy || !ok) ? null : _confirmEmail,
              icon: const Icon(Icons.check_rounded, size: 18),
              label: Text(busy ? 'جارٍ الإرسال…' : 'موافق'),
            ),
            if (_savedEmail.isNotEmpty && typed == _savedEmail && !_codeOpen) TextButton(onPressed: () => setState(() => _codeOpen = true), child: const Text('لدي رمز')),
          ]),
        if (_codeOpen && typed == _savedEmail) _codeBox(),
      ]),
    );
  }

  Future<void> _gpsPoint() async {
    final l = await detectLocation(context);
    if (l != null && mounted) {
      setState(() { _lat = l['lat']; _lng = l['lng']; });
      toast(context, 'تم حفظ موقعك الدقيق');
    }
  }

  /// سبب نقص الملف يظهر أسفل الحقل الناقص (في وضع التعديل فقط)
  Widget _need(bool cond, String msg) => (widget.isRegister || !cond)
      ? const SizedBox.shrink()
      : Padding(padding: const EdgeInsets.only(top: 4), child: Row(children: [const Icon(Icons.error_outline_rounded, size: 15, color: Color(0xFFB45309)), const SizedBox(width: 4), Expanded(child: Text(msg, style: const TextStyle(color: Color(0xFFB45309), fontSize: 12)))]));

  Future<void> _time(bool from) async {
    final cur = (from ? _from : _to).split(':');
    final t = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: int.tryParse(cur[0]) ?? 8, minute: int.tryParse(cur[1]) ?? 0),
      builder: (c, w) => MediaQuery(data: MediaQuery.of(c).copyWith(alwaysUse24HourFormat: false), child: w!),
    );
    if (t == null) return;
    final s = '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
    setState(() => from ? _from = s : _to = s);
  }

  Future<void> _submit() async {
    final reg = widget.isRegister;
    if (reg && !isFullName(_name.text)) return toast(context, 'اكتب اسمك الرباعي كاملًا (أربع كلمات)');
    String ph = '';
    final askPhone = reg && (!widget.fromAccount || Store.accountNeedsPhone);
    if (reg) {
      if (askPhone) {
        ph = normalizePhone('0${_phone.text}');
        if (ph.isEmpty) return toast(context, 'رقم الهاتف غير صحيح. اكتب 9 أرقام تبدأ بـ 9 أو 1');
      }
      if (!widget.fromAccount && _pw.text.length < 6) return toast(context, 'كلمة السر 6 أحرف على الأقل');
      if (!_ok18) return toast(context, 'أقرّ بأن عمرك 18 سنة فأكثر ووافق على الشروط والأحكام');
    }
    if (!_bdLocked && (_d == null || _m == null || _y == null)) return toast(context, 'اختر تاريخ ميلادك الحقيقي');
    if (_city == null) return toast(context, 'اختر مدينتك');
    if (_services.isEmpty && _customName.isEmpty) return toast(context, 'اختر خدمة واحدة على الأقل أو اقترح خدمة خاصة');
    final exp = int.tryParse(_exp.text.trim());
    if (exp == null) return toast(context, 'اكتب سنوات الخبرة');
    final wa = _wa.text.trim().isEmpty ? '' : normalizePhone('0${_wa.text}');
    if (_wa.text.trim().isNotEmpty && wa.isEmpty) return toast(context, 'رقم الواتساب غير صحيح');
    final body = <String, dynamic>{
      'name': _name.text.trim(),
      'whatsapp': wa,
      'state_id': _st!.id,
      'city_id': _city!.id,
      'lat': _lat ?? _city!.lat,
      'lng': _lng ?? _city!.lng,
      'radius': _radius,
      'services': _services.toList(),
      'experience': exp,
      'price': int.tryParse(_price.text.trim()) ?? 0,
      'price_max': int.tryParse(_pmax.text.trim()) ?? 0,
      'bio': _bio.text.trim(),
      'from': _from,
      'to': _to,
      'photo': _photo,
      if (!_bdLocked) 'birth_date': '${_y!.toString().padLeft(4, '0')}-${_m!.toString().padLeft(2, '0')}-${_d!.toString().padLeft(2, '0')}',
    };
    if (reg) {
      if (ph.isNotEmpty) body['phone'] = ph;
      if (!widget.fromAccount) body['password'] = _pw.text;
      if (_customName.isNotEmpty) { body['custom_service'] = _customName; body['custom_note'] = _customNote; }
    } else {
      body.remove('whatsapp');
      if (_lat == null) { body.remove('lat'); body.remove('lng'); }
    }
    final pmn = int.tryParse(_price.text.trim()) ?? 0, pmx = int.tryParse(_pmax.text.trim()) ?? 0;
    if (pmn > 0 && pmx > 0 && pmx < pmn) return toast(context, 'أعلى سعر يجب ألا يقل عن أدنى سعر');
    if (pmn > 0 && (pmn < priceFloor || pmn > priceCap)) return toast(context, priceRangeMsg());
    if (pmx > 0 && (pmx < priceFloor || pmx > priceCap)) return toast(context, priceRangeMsg());
    setState(() => _busy = true);
    try {
      await widget.onSubmit(body);
      if (widget.isRegister && ph.isNotEmpty) await Store.setLastPhone(localPhone(ph));
    } catch (e) {
      if (mounted) toast(context, errMsg(e));
    }
    if (mounted) setState(() => _busy = false);
  }

  final Set<String> _openGrp = {};

  Widget _pwField(TextEditingController c, String label, bool shown, VoidCallback toggle, {String? err}) => TextField(
        controller: c,
        obscureText: !shown,
        decoration: InputDecoration(
          labelText: label,
          errorText: err,
          errorMaxLines: 2,
          suffixIcon: IconButton(icon: Icon(shown ? Icons.visibility_off_rounded : Icons.visibility_rounded, size: 20), onPressed: toggle),
        ),
      );

  Future<void> _passwordDialog() async {
    bool sh = false;
    final hasPw = widget.initial?['has_password'] == true;
    final o = TextEditingController(), n = TextEditingController(), c = TextEditingController();
    String? err;
    bool busy = false;
    await showDialog(
      context: context,
      builder: (dctx) => StatefulBuilder(
        builder: (dctx, setS) => AlertDialog(
          title: Text(hasPw ? 'تغيير كلمة السر' : 'إنشاء كلمة سر'),
          content: Column(mainAxisSize: MainAxisSize.min, children: [
            if (hasPw) _pwField(o, 'كلمة السر الحالية', sh, () => setS(() => sh = !sh)),
            _pwField(n, 'كلمة السر الجديدة (6 أحرف على الأقل)', sh, () => setS(() => sh = !sh)),
            _pwField(c, 'أعد كتابة كلمة السر الجديدة', sh, () => setS(() => sh = !sh), err: err),
          ]),
          actions: [
            TextButton(onPressed: busy ? null : () => Navigator.pop(dctx), child: const Text('إلغاء')),
            FilledButton(
              onPressed: busy
                  ? null
                  : () async {
                      if (hasPw && o.text.isEmpty) return setS(() => err = 'اكتب كلمة السر الحالية');
                      if (n.text.length < 6) return setS(() => err = 'كلمة السر 6 أحرف على الأقل');
                      if (n.text != c.text) return setS(() => err = 'كلمتا السر غير متطابقتين');
                      setS(() { busy = true; err = null; });
                      try {
                        final r = await Api.rpc('set_password', {'p_id': Store.pid, 'p_token': Store.token, 'p_new': n.text, 'p_old': hasPw ? o.text : null});
                        if (r is Map && r['token'] != null) await Store.signIn(Store.pid!, r['token'].toString());
                        if (dctx.mounted) Navigator.pop(dctx);
                        if (mounted) toast(context, 'تم تغيير كلمة السر');
                      } catch (e) {
                        setS(() { busy = false; err = errMsg(e); });
                      }
                    },
              child: Text(busy ? 'جارٍ الحفظ…' : 'حفظ'),
            ),
          ],
        ),
      ),
    );
  }

  /// قسم مطوي في وضع التعديل (يفتح بالضغط)، وفي التسجيل يظهر مفتوحًا كما هو.
  Widget _grp(String title, IconData icon, List<Widget> kids, {bool warn = false}) {
    if (widget.isRegister) {
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Padding(padding: const EdgeInsets.only(top: 18, bottom: 8), child: Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: C.navy))), ...kids]);
    }
    final open = _openGrp.contains(title);
    return Card(
      margin: const EdgeInsets.only(top: 10),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        InkWell(
          onTap: () => setState(() { open ? _openGrp.remove(title) : _openGrp.add(title); }),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(children: [
              Icon(icon, color: C.blue),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5)),
                if (warn) const Text('ناقص بعض البيانات', style: TextStyle(color: Color(0xFFB45309), fontSize: 12)),
              ])),
              Text(open ? 'إغلاق' : 'تعديل', style: const TextStyle(color: C.blue, fontWeight: FontWeight.w700, fontSize: 13)),
              Icon(open ? Icons.keyboard_arrow_up_rounded : Icons.keyboard_arrow_down_rounded, color: C.blue, size: 22),
            ]),
          ),
        ),
        if (open) Padding(padding: const EdgeInsets.fromLTRB(14, 8, 14, 16), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: kids)),
      ]),
    );
  }

  Widget _lockedField(String label, String value, VoidCallback onRequest, {String? sub}) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        TextField(
          controller: TextEditingController(text: value),
          readOnly: true,
          textDirection: TextDirection.ltr,
          decoration: InputDecoration(labelText: label, suffixIcon: const Icon(Icons.lock_outline_rounded, size: 18), helperText: sub),
        ),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: TextButton.icon(
            style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 4), minimumSize: const Size(0, 30), tapTargetSize: MaterialTapTargetSize.shrinkWrap, textStyle: const TextStyle(fontSize: 12)),
            onPressed: onRequest,
            icon: const Icon(Icons.edit_note_rounded, size: 16),
            label: const Text('طلب تغيير'),
          ),
        ),
      ]);

  @override
  Widget build(BuildContext context) {
    final reg = widget.isRegister;
    final nowY = DateTime.now().year;
    Widget sec(String t) => Padding(padding: const EdgeInsets.only(top: 18, bottom: 8), child: Text(t, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: C.navy)));
    return AutofillGroup(child: ListView(padding: const EdgeInsets.all(16), children: [
      if (widget.header != null) widget.header!,
      Center(
        child: GestureDetector(
          onTap: _pickPhoto,
          child: Stack(children: [
            Avatar(photo: _photo, name: _name.text, size: 96),
            Positioned(bottom: 0, left: 0, child: CircleAvatar(radius: 16, backgroundColor: C.blue, child: const Icon(Icons.camera_alt_rounded, size: 16, color: Colors.white))),
          ]),
        ),
      ),
      const SizedBox(height: 4),
      const Center(child: Text('صورة شخصية واضحة (تزيد ثقة الزبائن)', style: TextStyle(color: C.mute, fontSize: 12))),
      Center(child: _need(_photo.isEmpty, 'ناقص: أضف صورة شخصية (30% من اكتمال الملف)')),
      _grp('البيانات الشخصية والأمان', Icons.person_rounded, [
        TextField(
          controller: _name,
          readOnly: !reg || widget.fromAccount,
          textInputAction: TextInputAction.next,
          decoration: InputDecoration(labelText: 'الاسم الرباعي', helperText: reg && !widget.fromAccount ? 'اسمك الحقيقي كما في الهوية. لا يمكن تغييره بعد التسجيل' : null, suffixIcon: (!reg || widget.fromAccount) ? const Icon(Icons.lock_outline_rounded, size: 18) : null),
        ),
        if (!reg || widget.fromAccount)
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: TextButton.icon(
              style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 4), minimumSize: const Size(0, 30), tapTargetSize: MaterialTapTargetSize.shrinkWrap, textStyle: const TextStyle(fontSize: 12)),
              onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => NameChangeScreen(currentName: _name.text))),
              icon: const Icon(Icons.edit_note_rounded, size: 16),
              label: const Text('طلب تغيير الاسم'),
            ),
          ),
        if (reg && (!widget.fromAccount || Store.accountNeedsPhone)) ...[
          const SizedBox(height: 10),
          PhoneField(controller: _phone, label: 'رقم الهاتف', autofill: const [AutofillHints.username]),
        ],
        const SizedBox(height: 10),
        if (reg)
          PhoneField(controller: _wa, label: 'رقم الواتساب', note: 'اتركه فارغًا لو هو نفس رقم الهاتف')
        else
          _lockedField('رقم الواتساب', _wa.text.isEmpty ? '' : '0${_wa.text}', () => Navigator.push(context, MaterialPageRoute(builder: (_) => ContactChangeScreen(kind: 'whatsapp', current: _wa.text.isEmpty ? '' : '0${_wa.text}'))), sub: 'يتغير بطلب وموافقة الإدارة'),
        if (!reg) ...[
          const SizedBox(height: 6),
          if (_emailVerified) ...[
            _lockedField('البريد الإلكتروني', _savedEmail, () => Navigator.push(context, MaterialPageRoute(builder: (_) => ContactChangeScreen(kind: 'email', current: _savedEmail))), sub: 'يتغير بطلب وموافقة الإدارة'),
            const Padding(padding: EdgeInsets.only(top: 6), child: Row(children: [Text('✅', style: TextStyle(fontSize: 15)), SizedBox(width: 6), Text('تم التحقق من البريد', style: TextStyle(color: C.green, fontWeight: FontWeight.w600))])),
          ] else ...[
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              textDirection: TextDirection.ltr,
              autocorrect: false,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(labelText: 'البريد الإلكتروني'),
            ),
            _emailStatus(),
          ],
          const SizedBox(height: 6),
          OutlinedButton.icon(onPressed: _passwordDialog, icon: const Icon(Icons.lock_reset_rounded, size: 18), label: Text(widget.initial?['has_password'] == true ? 'تغيير كلمة السر' : 'إنشاء كلمة سر')),
        ],
        if (reg && !widget.fromAccount) ...[
          const SizedBox(height: 10),
          TextField(controller: _pw, obscureText: true, autofillHints: const [AutofillHints.newPassword], decoration: const InputDecoration(labelText: 'كلمة السر (6 أحرف على الأقل)')),
        ],
        if (reg) const SizedBox(height: 4),
        if (_bdLocked)
          Padding(padding: const EdgeInsets.only(top: 10), child: _lockedField('تاريخ الميلاد', '${_y ?? ''}-${(_m ?? 0).toString().padLeft(2, '0')}-${(_d ?? 0).toString().padLeft(2, '0')}', () => Navigator.push(context, MaterialPageRoute(builder: (_) => ContactChangeScreen(kind: 'birth', current: '${_y ?? ''}-${(_m ?? 0).toString().padLeft(2, '0')}-${(_d ?? 0).toString().padLeft(2, '0')}'))), sub: 'يتغير بطلب وموافقة الإدارة'))
        else ...[
        Padding(padding: const EdgeInsets.only(top: 14, bottom: 8), child: Text('تاريخ الميلاد (18 سنة فأكثر) — اكتب عمرك الحقيقي', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5, color: C.navy))),
        Row(children: [
          Expanded(child: _dd<int>('اليوم', _d, List.generate(31, (i) => i + 1), (v) => '$v', (v) => setState(() => _d = v))),
          const SizedBox(width: 8),
          Expanded(flex: 2, child: _dd<int>('الشهر', _m, List.generate(12, (i) => i + 1), (v) => months[v - 1], (v) => setState(() => _m = v))),
          const SizedBox(width: 8),
          Expanded(flex: 2, child: _dd<int>('السنة', _y, List.generate(nowY - 1950 + 1, (i) => nowY - i), (v) => '$v', (v) => setState(() => _y = v))),
        ]),
        ],
        if (!reg) ...[
          const SizedBox(height: 18),
          const Divider(height: 1),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(foregroundColor: C.red, side: BorderSide(color: C.red.withOpacity(.5))),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => DeleteAccountScreen(emailVerified: widget.initial?['email_verified'] == true && _savedEmail.isNotEmpty, email: _savedEmail))),
            icon: const Icon(Icons.delete_forever_rounded, size: 20),
            label: const Text('حذف حسابي'),
          ),
        ],
      ], warn: !_bdLocked && (_d == null || _m == null || _y == null)),
      _grp('الموقع', Icons.place_rounded, [
        _dd<StateG>('الولاية', _st, Meta.states, (v) => v.name, (v) => setState(() { _st = v; _city = null; })),
        const SizedBox(height: 10),
        _dd<City>('المدينة / المنطقة', _city, _st?.cities ?? [], (v) => v.name, (v) => setState(() => _city = v)),
        if (!reg) Container(
          margin: const EdgeInsets.only(top: 8),
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: const Color(0xFFFFF4D6), borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFF0C95A))),
          child: const Row(children: [
            Icon(Icons.info_outline_rounded, size: 18, color: Color(0xFF9A6B00)),
            SizedBox(width: 8),
            Expanded(child: Text('إذا انتقلت لمدينة أخرى قم بتحديث موقعك الحالي', style: TextStyle(fontSize: 12.5, color: Color(0xFF6B4A00)))),
          ]),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(onPressed: _gpsPoint, icon: Icon(_lat == null ? Icons.my_location_rounded : Icons.check_circle_rounded), label: Text(_lat == null ? 'حدّد موقعي الدقيق بالـ GPS (موصى به)' : 'تم حفظ موقعك الدقيق')),
      ], warn: _city == null),
      _grp('الخدمات والتغطية', Icons.handyman_rounded, [
        if (reg) const SizedBox(height: 0),
        _servicePicker(),
        _customSection(),
        const Padding(padding: EdgeInsets.only(top: 14, bottom: 8), child: Text('نطاق التغطية', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5, color: C.navy))),
        Wrap(spacing: 6, children: [
          for (final r in const [['5', '5 كم'], ['10', '10 كم'], ['20', '20 كم'], ['all', 'كل المدينة']])
            ChoiceChip(label: Text(r[1]), selected: _radius == r[0], onSelected: (_) => setState(() => _radius = r[0])),
        ]),
      ], warn: _services.isEmpty),
      _grp('العمل والأسعار', Icons.payments_rounded, [
        TextField(controller: _exp, onChanged: (_) => setState(() {}), keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'سنوات الخبرة')),
        _need((int.tryParse(_exp.text.trim()) ?? 0) <= 0, 'ناقص: اكتب سنوات خبرتك (سنة على الأقل) (10%)'),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: TextField(controller: _price, onChanged: (_) => setState(() {}), keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'أدنى سعر (جنيه)'))),
          const SizedBox(width: 8),
          Expanded(child: TextField(controller: _pmax, onChanged: (_) => setState(() {}), keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'أعلى سعر (جنيه)'))),
        ]),
        const Padding(padding: EdgeInsets.only(top: 6), child: Text('السعر النهائي يُحدَّد بالاتفاق مع الزبون بعد أن تعرف حجم الخدمة، ويقع بين الأدنى والأعلى. يظهر هذا للزبون في ملفك.', style: TextStyle(color: C.mute, fontSize: 12, height: 1.5))),
        _need((int.tryParse(_price.text.trim()) ?? 0) <= 0, 'ناقص: اكتب أدنى سعر لخدمتك (10%). ${priceRangeMsg()}'),
        _need((int.tryParse(_price.text.trim()) ?? 0) > 0 && (int.tryParse(_pmax.text.trim()) ?? 0) < (int.tryParse(_price.text.trim()) ?? 0), 'اكتب أعلى سعر (لا يقل عن الأدنى)'),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: OutlinedButton(onPressed: () => _time(true), child: Text('من ${t12(_from)}'))),
          const SizedBox(width: 8),
          Expanded(child: OutlinedButton(onPressed: () => _time(false), child: Text('إلى ${t12(_to)}'))),
        ]),
      ], warn: (int.tryParse(_exp.text.trim()) ?? 0) <= 0 || (int.tryParse(_price.text.trim()) ?? 0) <= 0),
      _grp('النبذة', Icons.notes_rounded, [
        TextField(controller: _bio, onChanged: (_) => setState(() {}), maxLength: 200, maxLines: 3, decoration: const InputDecoration(labelText: 'نبذة عنك وعن شغلك')),
        _need(_bio.text.trim().length < 20, 'ناقص: اكتب وصفًا لا يقل عن 20 حرفًا (25% من اكتمال الملف)، متبقي ${20 - _bio.text.trim().length} حرفًا'),
      ], warn: _bio.text.trim().length < 20),
      if (!reg) _grp('معرض الأعمال', Icons.photo_library_rounded, [_pfSection()]),
      if (reg) ...[
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Checkbox(value: _ok18, onChanged: (v) => setState(() => _ok18 = v ?? false)),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(top: 10),
              child: Text.rich(
                TextSpan(style: const TextStyle(fontSize: 13, height: 1.6, color: C.ink), children: [
                  const TextSpan(text: 'أقرّ أن عمري 18 سنة فأكثر وأن بياناتي صحيحة، وأوافق على '),
                  WidgetSpan(
                    alignment: PlaceholderAlignment.baseline,
                    baseline: TextBaseline.alphabetic,
                    child: GestureDetector(
                      onTap: () => LegalScreen.showSheet(context),
                      child: const Text('الشروط والأحكام', style: TextStyle(fontSize: 13, height: 1.6, color: C.blue, fontWeight: FontWeight.w800, decoration: TextDecoration.underline)),
                    ),
                  ),
                  const TextSpan(text: '، والتواصل معي للتحقق من هويتي.'),
                ]),
              ),
            ),
          ),
        ]),
      ],
      if (widget.footer != null) ...[const SizedBox(height: 16), widget.footer!],
      const SizedBox(height: 10),
      FilledButton(onPressed: _busy ? null : _submit, child: Text(_busy ? 'جارٍ الحفظ…' : (reg ? 'إنشاء الحساب' : 'حفظ التعديلات'))),
      const SizedBox(height: 30),
    ]));
  }

  Widget _dd<T>(String label, T? v, List<T> items, String Function(T) text, void Function(T?) on) {
    return DropdownButtonFormField<T>(
      value: items.contains(v) ? v : null,
      isExpanded: true,
      decoration: InputDecoration(labelText: label, contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10)),
      items: [for (final i in items) DropdownMenuItem<T>(value: i, child: Text(text(i), overflow: TextOverflow.ellipsis))],
      onChanged: on,
    );
  }
}
