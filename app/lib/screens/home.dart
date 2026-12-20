import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import '../prefs.dart';
import '../guide.dart';
import 'package:flutter/services.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';
import 'list.dart';
import 'provider.dart';
import 'location.dart';
import 'requests.dart';
import 'login.dart';
import 'register.dart';
import 'dashboard.dart';
import 'my_profile.dart';
import 'dart:async';
import 'about.dart';
import 'app_drawer.dart';
import '../parent_bar.dart';
import 'promo_cards.dart';
import 'store_dialog.dart';
import '../home_banner.dart';
import '../active_bar.dart';
import '../home_season.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  Timer? _poll;
  final _q = TextEditingController();
  String _query = '';
  List? _featured;
  String _sort = '';
  bool _more = false, _loadingMore = false;
  int _tab = 0;
  Object? _err;
  Map<String, dynamic>? _loc = Store.loc;
  final _key = GlobalKey<ScaffoldState>();

  @override
  void initState() {
    super.initState();
    Store.tick.addListener(_onTick);
    WidgetsBinding.instance.addObserver(this);
    Store.refreshUnread();
    Store.refreshReqBadge();
    Future.delayed(const Duration(seconds: 3), Store.pingActive);
    Future.delayed(const Duration(milliseconds: 1500), () {
      if (mounted) Promo.checkPopup();
    });
    Future.delayed(const Duration(milliseconds: 4500), () {
      if (mounted) StoreDialog.maybeShow();
    });
    _poll = Timer.periodic(const Duration(seconds: 45), (_) {
      Store.refreshUnread();
      Store.refreshReqBadge();
    });
    if (Store.loggedIn && Store.meName.isEmpty) Store.refreshMe();
    Meta.refresh().then((_) {
      if (mounted) setState(() {});
    });
    _load();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      Store.refreshUnread();
      Store.pingActive();
    }
  }

  void _onTick() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    Store.tick.removeListener(_onTick);
    WidgetsBinding.instance.removeObserver(this);
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _load({bool more = false}) async {
    if (more) {
      if (_loadingMore) return;
      setState(() => _loadingMore = true);
    } else {
      final cached = _sort.isEmpty ? Store.cacheGet('featured', maxAgeMin: 30) : null;
      if (cached != null && _featured == null) setState(() => _featured = cached as List);
    }
    try {
      final off = more ? (_featured?.length ?? 0) : 0;
      final r = await Api.rpc('featured_providers', {'p_lat': _loc?['lat'], 'p_lng': _loc?['lng'], 'p_limit': 12, 'p_offset': off, 'p_sort': _sort.isEmpty ? null : _sort});
      final items = (r['items'] as List);
      if (!more && _sort.isEmpty) await Store.cachePut('featured', items);
      if (mounted) {
        setState(() {
          _featured = more ? [...?_featured, ...items] : items;
          _more = r['more'] == true;
          _err = null;
          _loadingMore = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() { _loadingMore = false; if (_featured == null) _err = e; });
    }
  }

  Future<void> _pickLoc() async {
    final r = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const LocationScreen()));
    if (r == true) {
      setState(() { _loc = Store.loc; _featured = null; });
      _load();
    }
  }

  void _openService(Service s) => Navigator.push(context, MaterialPageRoute(builder: (_) => ListScreen(service: s)));

  @override
  Widget build(BuildContext context) {
    final found = Meta.search(_query);
    return PopScope(
      // على الموقع: زر الرجوع يعمل كما في المتصفح، وسؤال الخروج للتطبيق فقط
      canPop: kIsWeb,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        if (_key.currentState?.isDrawerOpen ?? false) {
          Navigator.pop(context);
          return;
        }
        if (_tab == 1) {
          setState(() => _tab = 0);
          return;
        }
        final exit = await showDialog<bool>(
          context: context,
          builder: (_) => AlertDialog(
            title: const Text('الخروج من التطبيق'),
            content: const Text('هل تريد الخروج من ساهلة؟'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('البقاء')),
              FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('خروج')),
            ],
          ),
        );
        if (exit == true) SystemNavigator.pop();
      },
      child: Scaffold(
      key: _key,
      floatingActionButton: const GuideFab('الرئيسية'), floatingActionButtonLocation: GuideFab.loc,
      drawer: AppDrawer(current: 'home', onLocation: _pickLoc, onRefresh: () async { await _load(); await Meta.refresh(); if (mounted) setState(() {}); }),
      onDrawerChanged: (open) { if (open) setState(() {}); },
      body: Stack(children: [RefreshIndicator(
        onRefresh: () async { await _load(); await Meta.refresh(); setState(() {}); },
        child: CustomScrollView(slivers: [
          SliverToBoxAdapter(child: _hero()),
          const SliverToBoxAdapter(child: ActiveBar()),
          const SliverToBoxAdapter(child: HomeBanner()),
          const SliverToBoxAdapter(child: SeasonCard()),
          SliverToBoxAdapter(child: _tabs()),
          if (_tab == 1) ...[
            SliverToBoxAdapter(child: _providersTab()),
          ] else if (_query.isNotEmpty) ...[
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              sliver: found.isEmpty
                  ? const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.all(24), child: Empty('ما لقينا خدمة بهذا الاسم. جرّب كلمة ثانية')))
                  : SliverList.separated(
                      itemCount: found.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 8),
                      itemBuilder: (_, i) => _serviceTile(found[i]),
                    ),
            ),
          ] else ...[
            ..._featuredSection(),
            for (final c in Meta.cats) ..._catSection(c),
          ],
          const SliverToBoxAdapter(child: ParentPlatformBar()),
          const SliverToBoxAdapter(child: SizedBox(height: 30)),
        ]),
      ),
      // شريط حالة ثابت حتى لا يمر المحتوى أثناء التمرير تحت الساعة والإشارة
      Positioned(top: 0, left: 0, right: 0, height: MediaQueryData.fromView(View.of(context)).padding.top, child: const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [C.navy, C.blue], begin: Alignment.centerRight, end: Alignment.centerLeft)))),
      ]),
    ));
  }

  Widget _tabs() {
    Widget t(int i, String label, IconData ic) {
      final on = _tab == i;
      return Expanded(
        child: GestureDetector(
          onTap: () => setState(() => _tab = i),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            padding: const EdgeInsets.symmetric(vertical: 11),
            decoration: BoxDecoration(color: on ? C.blue : Colors.transparent, borderRadius: BorderRadius.circular(12)),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(ic, size: 18, color: on ? Colors.white : C.mute),
              const SizedBox(width: 6),
              Text(label, style: TextStyle(fontWeight: FontWeight.w700, color: on ? Colors.white : C.mute)),
            ]),
          ),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
        child: Row(children: [t(0, 'الخدمات', Icons.handyman_rounded), t(1, 'مقدمو الخدمات', Icons.groups_rounded)]),
      ),
    );
  }

  Widget _providersTab() {
    final n = Meta.norm(_query);
    var list = _featured;
    if (list != null && n.isNotEmpty) {
      list = list.where((p) => Meta.norm((p['name'] ?? '').toString()).contains(n) || (p['services'] as List).any((s) => Meta.norm(Meta.serviceName(s.toString())).contains(n))).toList();
    }
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (list == null && _err != null) ErrorRetry(_err!, _load)
        else if (list == null) const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator()))
        else if (list.isEmpty) const Empty('لا يوجد مقدمو خدمات بهذا الاسم')
        else ...[
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Text(n.isNotEmpty ? 'نتائج البحث' : 'كل مقدمي الخدمات', style: const TextStyle(color: C.mute, fontSize: 12.5, fontWeight: FontWeight.w600)),
              SortMenu(value: _sort, onChanged: (v) { setState(() { _sort = v; _featured = null; _more = false; }); _load(); }),
            ]),
          ),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: list.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3, mainAxisSpacing: 8, crossAxisSpacing: 8, mainAxisExtent: 158),
            itemBuilder: (_, i) {
              final p = list![i] as Map;
              return ProviderMini(p: p, onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProviderScreen(id: p['id']))));
            },
          ),
          const SizedBox(height: 8),
          if (_more && n.isEmpty) Center(child: OutlinedButton(onPressed: _loadingMore ? null : () => _load(more: true), child: Text(_loadingMore ? 'جارٍ التحميل…' : 'عرض المزيد'))),
        ],
      ]),
    );
  }

  /// اسم المنطقة المعروض؛ «منطقة أخرى» تُعرض باسم الولاية حتى لا تُفهم خطأً
  String _locLabel() {
    final id = (_loc?['city_id'] ?? '').toString();
    final label = (_loc?['label'] ?? '').toString();
    if (id.endsWith('_other')) {
      for (final st in Meta.states) {
        if (st.cities.any((c) => c.id == id)) return 'ولاية ${st.name} (كل المناطق)';
      }
    }
    return label + (_loc?['gps'] == true ? ' (حسب الـ GPS)' : '');
  }

  Widget _hero() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(colors: [C.navy, C.blue], begin: Alignment.topRight, end: Alignment.bottomLeft),
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(28)),
      ),
      padding: EdgeInsets.fromLTRB(16, MediaQueryData.fromView(View.of(context)).padding.top + 10, 16, 20),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
          InkWell(
            onTap: () => _key.currentState?.openDrawer(),
            borderRadius: BorderRadius.circular(12),
            child: Container(
              width: 42, height: 42,
              decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(12)),
              child: const Icon(Icons.menu_rounded, color: Colors.white, size: 24),
            ),
          ),
          const SizedBox(width: 10),
          Container(
            padding: const EdgeInsets.all(2),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
            child: ClipRRect(borderRadius: BorderRadius.circular(10), child: Reinvert(child: Image.asset('assets/icon.png', width: 34, height: 34))),
          ),
          const SizedBox(width: 10),
          const Expanded(child: Text('ساهلة', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w700))),
          if (!Store.loggedIn) _reqBtn(),
          if (Store.loggedIn) const BellBtn(light: true),
          if (Store.loggedIn)
            GestureDetector(
              onTap: () => openPage('MyProfileScreen', () => const MyProfileScreen()).then((_) { if (mounted) setState(() {}); }),
              child: Container(
                padding: const EdgeInsets.all(2),
                decoration: const BoxDecoration(shape: BoxShape.circle, color: Colors.white),
                child: Avatar(photo: Store.mePhoto, name: Store.meName, size: 38),
              ),
            )
          else
            GestureDetector(
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())).then((_) { if (mounted) setState(() {}); }),
              child: Container(
                height: 38,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(19)),
                child: const Row(mainAxisSize: MainAxisSize.min, children: [
                  Icon(Icons.person_rounded, color: C.blue, size: 20),
                  SizedBox(width: 4),
                  Text('دخول', style: TextStyle(color: C.blue, fontSize: 13, fontWeight: FontWeight.w800)),
                ]),
              ),
            ),
        ]),
        const SizedBox(height: 14),
        const Text('اطلب الخدمة من أقرب مقدم خدمة ليك', style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        Container(
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), boxShadow: const [BoxShadow(color: Colors.black12, blurRadius: 8, offset: Offset(0, 3))]),
          child: Row(children: [
            Expanded(
              child: TextField(
                controller: _q,
                onChanged: (v) => setState(() => _query = v),
                decoration: InputDecoration(
                  hintText: _tab == 0 ? 'ابحث: سباك، كهربائي، تكييف…' : 'ابحث باسم مقدم الخدمة أو خدمته',
                  filled: false,
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  prefixIcon: const Icon(Icons.search_rounded),
                  suffixIcon: _query.isEmpty ? null : IconButton(icon: const Icon(Icons.close_rounded), onPressed: () { _q.clear(); setState(() => _query = ''); }),
                ),
              ),
            ),
            Container(width: 1, height: 34, color: C.hair),
            InkWell(
              onTap: _pickLoc,
              borderRadius: const BorderRadius.horizontal(left: Radius.circular(16)),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  Icon(_loc?['gps'] == true ? Icons.my_location_rounded : Icons.place_rounded, color: C.blue, size: 24),
                  const SizedBox(height: 1),
                  const Text('اختيار موقعي', style: TextStyle(fontSize: 9.5, color: C.mute, height: 1.2)),
                ]),
              ),
            ),
          ]),
        ),
      ]),
    );
  }

  /// «طلباتي» للزبون بلا حساب: تظهر بعد أول طلب وعليها عدّاد أحمر عند قبول/اعتذار مقدم خدمة، وتختفي عند تسجيل الدخول
  Widget _reqBtn() => ValueListenableBuilder<List<int>>(
        valueListenable: Store.reqInfo,
        builder: (_, v, __) {
          if (v[0] == 0) return const SizedBox.shrink();
          return Padding(
            padding: const EdgeInsetsDirectional.only(end: 10),
            child: GestureDetector(
              onTap: () => openPage('RequestsScreen', () => const RequestsScreen()).then((_) => Store.refreshReqBadge()),
              child: Tooltip(
                message: 'طلباتي',
                child: Stack(clipBehavior: Clip.none, children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: Colors.white24, shape: BoxShape.circle, border: Border.all(color: Colors.white70)),
                    child: const Icon(Icons.receipt_long_rounded, color: Colors.white, size: 22),
                  ),
                  if (v[1] > 0)
                    Positioned(top: -4, right: -4, child: Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1), decoration: BoxDecoration(color: C.red, borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.white, width: 1.5)), child: Text('${v[1]}', style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800))))
                  else if (v[2] > 0)
                    Positioned(top: 0, right: 0, child: Container(width: 11, height: 11, decoration: BoxDecoration(color: const Color(0xFFFFB020), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 1.5)))),
                ]),
              ),
            ),
          );
        },
      );

  Widget _serviceTile(Service s) {
    final c = Color(Meta.cat(s.cat).color);
    return Card(
      child: ListTile(
        leading: CircleAvatar(backgroundColor: c.withOpacity(.12), child: Text(s.icon, style: const TextStyle(fontSize: 20))),
        title: Text(s.name, style: const TextStyle(fontWeight: FontWeight.w600)),
        trailing: const Icon(Icons.chevron_left_rounded),
        onTap: () => _openService(s),
      ),
    );
  }

  List<Widget> _catSection(Category c) {
    final items = Meta.browsable.where((s) => s.cat == c.id).toList();
    if (items.isEmpty) return [];
    final col = Color(c.color);
    return [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(16, 18, 16, 8),
        sliver: SliverToBoxAdapter(child: Row(children: [
          Text(c.icon, style: const TextStyle(fontSize: 18)),
          const SizedBox(width: 6),
          Text(c.name, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: col)),
        ])),
      ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverGrid.builder(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 4, mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: .8),
          itemCount: items.length,
          itemBuilder: (_, i) {
            return _svcTile(items[i], col);
          },
        ),
      ),
    ];
  }

  Widget _svcTile(Service s, Color col, {bool badge = false}) {
    return InkWell(
      onTap: () => _openService(s),
      borderRadius: BorderRadius.circular(16),
      child: Stack(children: [
        Positioned.fill(child: Container(
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: C.hair)),
          padding: const EdgeInsets.all(4),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Container(
              width: 40, height: 40, alignment: Alignment.center,
              decoration: BoxDecoration(color: col.withOpacity(.12), shape: BoxShape.circle),
              child: Text(s.icon, style: const TextStyle(fontSize: 20)),
            ),
            const SizedBox(height: 6),
            Text(s.name, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
          ]),
        )),
        if (badge && s.tag.isNotEmpty)
          Positioned(top: 4, right: 4, child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(color: const Color(0xFFFF8A00), borderRadius: BorderRadius.circular(8)),
            child: Text(s.tag, style: const TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.w700)),
          )),
      ]),
    );
  }

  List<Widget> _featuredSection() {
    final items = Meta.featured;
    if (items.isEmpty) return [];
    return [
      const SliverPadding(
        padding: EdgeInsets.fromLTRB(16, 18, 16, 8),
        sliver: SliverToBoxAdapter(child: Row(children: [
          Text('⭐', style: TextStyle(fontSize: 18)),
          SizedBox(width: 6),
          Text('الأكثر طلبًا', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: C.navy)),
        ])),
      ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverGrid.builder(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 4, mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: .8),
          itemCount: items.length,
          itemBuilder: (_, i) => _svcTile(items[i], Color(Meta.cats.firstWhere((c) => c.id == items[i].cat, orElse: () => Meta.cats.last).color), badge: true),
        ),
      ),
    ];
  }
}
