import 'package:flutter/material.dart';
import 'core.dart';
import 'theme.dart';
import 'screens/list.dart';

/// تذكير موسمي على الرئيسية (صيانة التكييف قبل الصيف، السباكة قبل الخريف، التجهيز لرمضان). يُغلق لكل موسم مرة.
class Season {
  final String key, emoji, title, text, svc;
  const Season(this.key, this.emoji, this.title, this.text, this.svc);
}

Season? currentSeason([DateTime? now]) {
  final d = now ?? DateTime.now();
  const ram = [[2027, 2, 8], [2028, 1, 28], [2029, 1, 17], [2030, 1, 6]];
  for (final r in ram) {
    final st = DateTime(r[0], r[1], r[2]);
    final diff = st.difference(DateTime(d.year, d.month, d.day)).inDays;
    if (diff >= 0 && diff <= 14) return Season('ram${r[0]}', '🌙', 'رمضان قريب', 'جهّز بيتك: نظافة عميقة، دهان، وفحص الأجهزة قبل الزحمة.', 'cleaning');
  }
  final m = d.month, y = d.year;
  if (m >= 3 && m <= 4) return Season('hot$y', '❄️', 'الصيف قادم', 'حان وقت صيانة وتنظيف المكيفات قبل أن تشتد الحرارة.', 'ac');
  if (m >= 5 && m <= 6) return Season('rain$y', '🌧️', 'قبل الخريف', 'افحص الأسطح والتسريبات وتصريف المياه قبل الأمطار.', 'plumbing');
  if (m >= 7 && m <= 9) return Season('wet$y', '⚡', 'موسم الأمطار', 'تأكد من سلامة التوصيلات الكهربائية والأسلاك المكشوفة.', 'electric');
  return null;
}

class SeasonCard extends StatefulWidget {
  const SeasonCard({super.key});
  @override
  State<SeasonCard> createState() => _SeasonCardState();
}

class _SeasonCardState extends State<SeasonCard> {
  @override
  Widget build(BuildContext context) {
    final s = currentSeason();
    if (s == null || Store.p.getString('season_x') == s.key) return const SizedBox.shrink();
    final sv = Meta.service(s.svc);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 6),
      child: Material(
        color: const Color(0xFFFFF6E0),
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: sv == null ? null : () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListScreen(service: sv))),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 6, 10),
            child: Row(children: [
              Text(s.emoji, style: const TextStyle(fontSize: 28)),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(s.title, style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF6B4A00))),
                  const SizedBox(height: 2),
                  Text(s.text, style: const TextStyle(fontSize: 12.5, height: 1.5, color: Color(0xFF6B4A00))),
                  if (sv != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text('اعرض ${sv.name} ›', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: C.blue))),
                ]),
              ),
              IconButton(
                tooltip: 'إخفاء',
                icon: const Icon(Icons.close_rounded, size: 20, color: Color(0xFF6B4A00)),
                onPressed: () async {
                  await Store.p.setString('season_x', s.key);
                  if (mounted) setState(() {});
                },
              ),
            ]),
          ),
        ),
      ),
    );
  }
}
