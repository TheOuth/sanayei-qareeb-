import 'package:flutter/material.dart';
import '../guide.dart';
import '../core.dart';
import '../theme.dart';
import '../widgets.dart';

/// سياسة الخصوصية وقوانين الاستخدام داخل التطبيق (بدون صفحة ويب خارجية)
class LegalScreen extends StatelessWidget {
  final int initial;
  const LegalScreen({super.key, this.initial = 0});

  /// نص المدير: سطر يبدأ بـ ## عنوان، وكل سطر بعده فقرة أو نقطة (- اختيارية). فارغ => النص المضمّن.
  static List<(String, List<String>)>? _parse(dynamic raw) {
    final t = (raw ?? '').toString().trim();
    if (t.isEmpty) return null;
    final out = <(String, List<String>)>[];
    String title = '';
    var items = <String>[];
    void flush() {
      if (title.isNotEmpty || items.isNotEmpty) out.add((title, items));
      title = '';
      items = <String>[];
    }
    for (final l in t.split('\n')) {
      final x = l.trim();
      if (x.isEmpty) continue;
      if (x.startsWith('##')) {
        flush();
        title = x.replaceFirst(RegExp(r'^#+\s*'), '');
      } else {
        items.add(x.replaceFirst(RegExp(r'^-\s*'), ''));
      }
    }
    flush();
    return out.isEmpty ? null : out;
  }

  static List<(String, List<String>)> get _p => _parse(Meta.legal['privacy']) ?? _privacy;
  static List<(String, List<String>)> get _t => _parse(Meta.legal['terms']) ?? _terms;

  static const _privacy = <(String, List<String>)>[
    ('من نحن', ['ساهلة تطبيق يربط طالب الخدمة بأقرب مقدم خدمة في منطقته، ويتم التواصل بينهما بالاتصال أو الواتساب مباشرة. نحترم خصوصيتك، وهذه الصفحة توضح ما نجمعه ولماذا.']),
    ('البيانات التي نجمعها', [
      'من مقدم الخدمة: الاسم، الهاتف والواتساب، تاريخ الميلاد (للتحقق من العمر ومنع تكرار الحسابات المحظورة)، الولاية والمدينة والحي، الموقع التقريبي عند التسجيل، المهارات، سنوات الخبرة، السعر، النبذة، أوقات العمل، والصورة الشخصية.',
      'من طالب الخدمة: معرّف عشوائي مجهول محفوظ في جهازه (بلا اسم ولا هاتف)، وسجل الطلبات والتقييمات التي يرسلها. موقعه يُستخدم لحساب المسافة فقط.',
      'مستندات التوثيق وإيصالات دفع العمولة نستخدمها للتحقق فقط، ويحذف الملف بشكل فوري بعد المراجعة، والهدف منه حماية مستخدمي التطبيق من المحتالين. لا نحتفظ بصور الهويات أو الإيصالات.',
    ]),
    ('لماذا نستخدمها', [
      'عرض أقرب مقدم خدمة وحساب المسافة التقريبية.',
      'تمكين التواصل بين الطرفين وإرسال إشعارات الطلبات.',
      'عرض التقييمات والخدمات المكتملة وحساب الشارات.',
      'مراجعة الحسابات ومعالجة البلاغات ومنع المخالفات.',
    ]),
    ('من يرى بياناتك', [
      'يظهر هاتف مقدم الخدمة وواتسابه لطالب الخدمة بعد أن يقبل مقدم الخدمة الطلب فقط.',
      'الموقع الدقيق لمقدم الخدمة لا يظهر لأحد؛ تظهر المسافة التقريبية.',
      'موقع طالب الخدمة لا يُرسل لمقدم الخدمة.',
      'مدير التطبيق يطّلع على بيانات التسجيل لمراجعتها.',
      'لا نبيع بياناتك ولا نشاركها مع جهات إعلانية.',
    ]),
    ('الموقع والإشعارات', ['نطلب الموقع عند الحاجة فقط ولا نتتبعك في الخلفية، ويمكنك رفض الإذن واختيار موقعك يدويًا. الإشعارات تُستخدم لتنبيهك بالطلبات والرسائل المهمة، ويمكنك إيقافها من إعدادات الهاتف.']),
    ('التخزين والأمان', ['تُحفظ البيانات في قاعدة بيانات مؤمَّنة، وتُحفظ على جهازك إعداداتك فقط (دورك، آخر موقع، معرّفك المجهول). كلمات السر لا تُخزَّن نصًّا.']),
    ('الحظر وحفظ بيانات المخالفين', ['عند حظر حساب لمخالفة القوانين نحتفظ بالحد الأدنى من بياناته (الهاتف/البريد/الاسم وتاريخ الميلاد) لمنع إعادة التسجيل بالمخالفة، حتى لو حُذف الحساب.']),
    ('حذف بياناتك', ['يمكنك حذف حسابك من داخل التطبيق (ملفي ← حذف الحساب)، أو طلب الحذف من الدعم، ويتم الحذف خلال 7 أيام عدا ما يلزم لمنع المخالفات كما ورد أعلاه.']),
    ('الأطفال', ['التطبيق لمن هم 18 سنة فأكثر.']),
  ];

  static const _terms = <(String, List<String>)>[
    ('الاستخدام العام', [
      'التطبيق وسيط للتعارف بين طالب الخدمة ومقدم الخدمة، وليس طرفًا في الاتفاق بينهما ولا يضمن جودة العمل. الخدمة مجانية للزبائن.',
      'يجب أن تكون المعلومات المسجّلة صحيحة وخاصة بك، ويُمنع انتحال الشخصية أو تكرار الحسابات.',
    ]),
    ('السلامة والدفع', [
      'لا تحوّل أي مبلغ ولا تدفع قبل انتهاء الخدمة وتسلّمها؛ الدفع يكون وجهًا لوجه.',
      'تجنّب مشاركة بياناتك البنكية أو أي رموز تحقق مع أي شخص.',
      'أبلغ عن أي سلوك مريب من زر البلاغ في صفحة مقدم الخدمة.',
    ]),
    ('الطلبات وإتمام الخدمة', [
      'يقبل مقدم الخدمة الطلب أو يعتذر عنه، ولا يُحتسب الطلب خدمة مكتملة إلا بتأكيد الطرفين.',
      'إنهاء الخدمة بالاتفاق خارج التطبيق دون إعلامه، أو التحايل على تأكيد الإكمال، مخالفة قد تعرّض الحساب للإيقاف أو الحظر.',
      'التقييم اختياري ويجب أن يكون صادقًا ولائقًا. تُحذف التقييمات المسيئة أو المزوّرة.',
    ]),
    ('عمولة مقدم الخدمة', [
      'يدفع مقدم الخدمة للإدارة عمولة ثابتة عن كل خدمة مكتملة بتأكيد الطرفين، وقيمتها تحددها الإدارة وتظهر له داخل التطبيق. لا تؤخذ أي عمولة من الزبون.',
      'عند استحقاق العمولة تظهر رسالة بطريقة السداد، ويرسل مقدم الخدمة إشعار الدفع للإدارة، وتبقى الرسالة حتى تؤكد الإدارة الاستلام.',
      'التأخر المتكرر في سداد العمولة قد يؤدي إلى تنبيهات ثم تقييد الظهور أو الإيقاف.',
    ]),
    ('الشارات والترتيب', ['تُمنح الشارات حسب عدد الخدمات المكتملة وسلوك الحساب، ويتأثر ترتيب الظهور بالخدمات المكتملة والتقييم وسرعة الرد. قد تُسحب الشارة عند المخالفة.']),
    ('الحظر والطعن', [
      'يجوز للإدارة إيقاف أو حظر أي حساب يخالف هذه القوانين. المحظور لا يستطيع التسجيل مجددًا برقمه أو بريده أو ببياناته.',
      'يستطيع صاحب الحساب المحظور تقديم طعن من صفحة الحظر، وتراجعه الإدارة، وقد يُستعاد الحساب إذا لم تكن المخالفة جسيمة.',
    ]),
    ('الحسابات غير النشطة', [
      'يُحذف الحساب الذي لا يُسجَّل الدخول إليه لمدة 6 أشهر متواصلة (180 يومًا).',
      'قبل الحذف بـ 10 أيام نرسل تذكيرًا إلى بريدك المسجّل (إن وُجد) وإشعارًا داخل التطبيق؛ يكفي أن تفتح التطبيق وتسجّل الدخول ليبقى حسابك.',
    ]),
    ('تعديل القوانين', ['قد نحدّث هذه القوانين عند الحاجة، واستمرارك في استخدام التطبيق يعني موافقتك على النسخة المحدّثة.']),
  ];

  static Widget _sections(List<(String, List<String>)> items) => ListView(padding: const EdgeInsets.fromLTRB(16, 14, 16, 30), children: [
        for (final s in items)
          Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(s.$1, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15.5, color: C.blue)),
                const SizedBox(height: 8),
                for (final l in s.$2)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      const Padding(padding: EdgeInsets.only(top: 8, left: 8), child: Icon(Icons.circle, size: 6, color: C.mute)),
                      Expanded(child: Text(l, style: const TextStyle(height: 1.7))),
                    ]),
                  ),
              ]),
            ),
          ),
        Builder(builder: (c) {
          final wa = (Meta.cfg['support_whatsapp'] ?? '').toString().replaceAll(RegExp(r'\D'), '');
          if (wa.isEmpty) return const SizedBox.shrink();
          return OutlinedButton.icon(onPressed: () => openUrl('https://wa.me/$wa'), icon: const Icon(Icons.chat_rounded, color: C.green), label: const Text('تواصل مع الدعم'));
        }),
      ]);

  /// يعرض الشروط والأحكام في لوحة طويلة فوق الصفحة الحالية دون مغادرتها (فلا تضيع البيانات المكتوبة)
  static Future<void> showSheet(BuildContext context, {int initial = 1}) => showModalBottomSheet(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
        builder: (ctx) => FractionallySizedBox(
          heightFactor: 0.92,
          child: DefaultTabController(
            length: 2,
            initialIndex: initial,
            child: Column(children: [
              const SizedBox(height: 8),
              Container(width: 44, height: 4, decoration: BoxDecoration(color: C.hair, borderRadius: BorderRadius.circular(4))),
              Padding(
                padding: const EdgeInsets.fromLTRB(8, 6, 8, 0),
                child: Row(children: [
                  const SizedBox(width: 8),
                  const Expanded(child: Text('الشروط والأحكام', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800))),
                  IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                ]),
              ),
              const TabBar(tabs: [Tab(text: 'سياسة الخصوصية'), Tab(text: 'قوانين التطبيق')]),
              Expanded(child: TabBarView(children: [_sections(_p), _sections(_t)])),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
                child: SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(ctx), child: const Text('تم، رجوع'))),
              ),
            ]),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 2,
        initialIndex: initial,
        child: Scaffold(
          floatingActionButton: const GuideFab('الخصوصية والقوانين'), floatingActionButtonLocation: GuideFab.loc, appBar: AppBar(
            title: const Text('الخصوصية والقوانين'),
            bottom: const TabBar(tabs: [Tab(text: 'سياسة الخصوصية'), Tab(text: 'قوانين التطبيق')]),
          ),
          body: TabBarView(children: [_sections(_p), _sections(_t)]),
        ),
      );
}
