import 'dart:async';
import 'package:flutter/material.dart';
import 'core.dart';
import 'theme.dart';
import 'screens/requests.dart';

/// شريط ثابت في رئيسية الزبون: عدد الخدمات الجارية، ولا يختفي إلا بعد انتهاء كل الطلبات.
class ActiveBar extends StatefulWidget {
  const ActiveBar({super.key});
  @override
  State<ActiveBar> createState() => _ActiveBarState();
}

class _ActiveBarState extends State<ActiveBar> {
  Timer? _t;

  @override
  void initState() {
    super.initState();
    Store.refreshReqBadge();
    _t = Timer.periodic(const Duration(seconds: 30), (_) => Store.refreshReqBadge());
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  Future<void> _open() async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => const RequestsScreen()));
    Store.refreshReqBadge();
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<List>(
      valueListenable: Store.reqActive,
      builder: (_, v, __) {
        final acc = v[0] as int, pend = v[1] as int;
        if (acc + pend == 0) return const SizedBox.shrink();
        final hot = acc > 0;
        final col = hot ? C.green : C.blue;
        return Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
          child: Material(
            color: col.withOpacity(.10),
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              borderRadius: BorderRadius.circular(16),
              onTap: _open,
              child: Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: col.withOpacity(.55), width: 1.5)),
                child: Row(children: [
                  Container(
                    width: 42, height: 42,
                    decoration: BoxDecoration(color: col, shape: BoxShape.circle),
                    alignment: Alignment.center,
                    child: Text('${hot ? acc : pend}', style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(hot ? (acc == 1 ? 'لديك خدمة قيد التنفيذ' : 'لديك $acc خدمات قيد التنفيذ') : (pend == 1 ? 'طلب بانتظار رد مقدم الخدمة' : '$pend طلبات بانتظار الرد'), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                      const SizedBox(height: 2),
                      Text(hot ? (pend > 0 ? 'و$pend بانتظار الرد. اضغط للتواصل وإنهاء الطلب' : 'اضغط للتواصل مع مقدم الخدمة وإنهاء الطلب') : 'نبلغك فور قبول طلبك', style: const TextStyle(color: C.mute, fontSize: 12.5)),
                    ]),
                  ),
                  const Icon(Icons.chevron_left_rounded, color: C.mute),
                ]),
              ),
            ),
          ),
        );
      },
    );
  }
}
