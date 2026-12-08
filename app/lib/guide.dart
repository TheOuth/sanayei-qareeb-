import 'package:flutter/material.dart';
import 'mascot.dart';
import 'prefs.dart';

/// شرح الصفحات: الروبوت يتحدث بفقاعات متتابعة عند الضغط على أيقونته في الشريط العلوي.
/// المفتاح هو عنوان الشريط. كل فقاعة نص قصير.
const Map<String, List<String>> _g = {
  'حذف الحساب': ['انتبه، الحذف نهائي ولا يمكن استرجاعه.', 'اكتب كلمة السر، وإن وثّقت بريدك سيصلك رمز أدخله.', 'تريد فقط إيقاف الظهور؟ عدّل ملفك بدل الحذف.'],
  'لوحة الخدمات': ['هنا نشاطك وطلباتك وتقييماتك.', 'اكتمال الملف يرفع ظهورك في البحث.', 'ردّ بسرعة على الزبائن، فالسرعة تكسب الثقة، واطلب من زبائنك السابقين تقييمك.', 'تفقد الرسائل والعمولة بين وقت وآخر.'],
  'ملفي': ['هذا ما يراه الزبائن عنك.', 'من «تعديل الملف» غيّر بياناتك. كل حقل تملؤه يرفع اكتمال الملف ويظهرك أعلى.', 'صورة واضحة، ونبذة محددة (ماذا تعمل ومنذ متى)، وسعر واضح وأوقات دقيقة تكسبك عملاء أكثر.', 'حدّث موقعك بالـ GPS ووثّق بريدك لتستعيد حسابك بنفسك.', 'الاسم يتغيّر بطلب تراجعه الإدارة.'],
  'تعديل الملف': ['الصورة 30% والنبذة 25% والحي 15% من اكتمال الملف.', 'اكتب الخبرة والسعر الأدنى والأعلى وأوقات عملك ثم احفظ.', 'انظر لرسائل «ناقص» تحت الحقول فهي ما ينقصك.'],
  'رسالة من الإدارة': ['العمولة على مقدّم الخدمة فقط، والزبون لا يدفع شيئًا.', 'اختر طريقة الدفع ليظهر لك رقم الحساب، حوّل المبلغ ثم أرسل إشعارًا بالواتساب.', 'تبقى الرسالة حتى تؤكد الإدارة الاستلام، فسدّد في وقتها.'],
  'الرسائل': ['هنا رسائل الإدارة وتنبيهات حسابك.', 'اضغط أي رسالة لقراءتها، واقرأها أولًا بأول.'],
  'الرسالة': ['اقرأ التفاصيل وافعل ما فيها إن طُلب منك. لأي استفسار تواصل مع الدعم.'],
  'طلب تغيير الاسم': ['الاسم لا يتغيّر مباشرة بل بطلب تراجعه الإدارة.', 'اكتب اسمك الحقيقي الرباعي لتكسب ثقة الزبائن، ثم أرسل وانتظر الموافقة.'],
  'الرئيسية': ['هنا تجد أقرب مقدم خدمة لك مجانًا.', 'اضغط على الخدمة التي تحتاجها: كهرباء، سباكة، نجارة وغيرها.', 'اسمح بالموقع ليرتب لك المقدّمين من الأقرب إلى الأبعد.', 'تواصل مع المقدّم بالاتصال أو الواتساب مباشرة، ولا تدفع شيئًا للتطبيق.', 'اقرأ التقييمات واتفق على السعر قبل بدء العمل.'],
  'الخدمة': _list,
  'موقعي': ['اختر ولايتك ومدينتك ليظهر لك الأقرب أولًا.', 'موقعك يُستخدم لحساب المسافة فقط ولا يُنشر.'],
  'الخصوصية والقوانين': ['هنا ما نجمعه من بيانات ولماذا، وقوانين الاستخدام.', 'نحترم خصوصيتك ولا نحتفظ بصور الهويات.'],
  'طلباتي': ['هنا الخدمات التي طلبتها وحالتها.', 'بعد اكتمال الخدمة ضع تقييمك الصادق ليستفيد غيرك.'],
  'مقدم الخدمة': ['هنا كل ما تحتاجه لتقرر: الخبرة والأسعار والتقييمات.', 'اتصل أو راسل على الواتساب، واشرح له المشكلة بوضوح ليعطيك سعرًا أدق.', 'اتفق على السعر قبل بدء العمل، وقيّمه بعد الانتهاء.'],
  'عن التطبيق': ['اقرأ الخصوصية والقوانين من هنا.', 'تواصل مع الدعم على الواتساب، ووجدت مشكلة؟ استخدم «الإبلاغ عن مشكلة».'],
  'الإبلاغ عن مشكلة': ['اختر نوع المشكلة واكتب التفاصيل، وكلما كان الوصف أدق كان حلّها أسرع.'],
};
const List<String> _list = ['هؤلاء مقدّمو هذه الخدمة مرتّبون حسب القرب والتقييم.', 'اضغط على أي مقدّم لترى ملفه، وقارن بين اثنين أو ثلاثة قبل القرار.', 'الاتصال والواتساب يوصلانك له مباشرة، ولا تدفع شيئًا للتطبيق.'];

/// زر روبوت عائم على يسار الشاشة؛ يشرح الصفحة الحالية فقط (المفتاح = اسم الصفحة)
class GuideFab extends StatelessWidget {
  final String page;
  const GuideFab(this.page, {super.key});
  static const loc = FloatingActionButtonLocation.endFloat; // في الواجهة العربية (RTL) = يسار الشاشة
  @override
  Widget build(BuildContext context) {
    final steps = _g[page];
    if (steps == null) return const SizedBox.shrink();
    return ValueListenableBuilder<bool>(valueListenable: AppPrefs.guideOn, builder: (ctx, on, _) => !on ? const SizedBox.shrink() : FloatingActionButton.small(
      heroTag: null,
      tooltip: 'مساعدة',
      backgroundColor: Colors.white,
      elevation: 5,
      onPressed: () => showGeneralDialog(
        context: context,
        barrierDismissible: true,
        barrierLabel: 'إغلاق',
        barrierColor: Colors.black54,
        transitionDuration: const Duration(milliseconds: 280),
        transitionBuilder: (c, a, _, child) => ScaleTransition(scale: CurvedAnimation(parent: a, curve: Curves.easeOutBack), alignment: Alignment.bottomLeft, child: FadeTransition(opacity: a, child: child)),
        pageBuilder: (c, _, __) => _GuideDialog(steps),
      ),
      child: const Reinvert(child: Icon(Icons.smart_toy_rounded, color: Color(0xFF2B8CF0), size: 24)),
    ));
  }
}

class _GuideDialog extends StatefulWidget {
  final List<String> steps;
  const _GuideDialog(this.steps);
  @override
  State<_GuideDialog> createState() => _GuideDialogState();
}

class _GuideDialogState extends State<_GuideDialog> {
  final _mc = MascotController();
  int _i = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _mc.happy());
  }

  void _next() {
    if (_i >= widget.steps.length - 1) { Navigator.pop(context); return; }
    setState(() => _i++);
    _mc.happy();
  }

  @override
  Widget build(BuildContext context) {
    final last = _i == widget.steps.length - 1;
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Material(
        type: MaterialType.transparency,
        child: Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              GestureDetector(
                onTap: _next,
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.fromLTRB(18, 16, 18, 12),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: const [BoxShadow(color: Color(0x55000000), blurRadius: 24)]),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                    AnimatedSwitcher(
                      duration: const Duration(milliseconds: 220),
                      transitionBuilder: (w, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: const Offset(0, .15), end: Offset.zero).animate(a), child: w)),
                      child: Text(widget.steps[_i], key: ValueKey(_i), style: const TextStyle(fontSize: 16, height: 1.7, fontWeight: FontWeight.w600, color: Color(0xFF10233A))),
                    ),
                    const SizedBox(height: 10),
                    Row(children: [
                      for (var k = 0; k < widget.steps.length; k++)
                        AnimatedContainer(duration: const Duration(milliseconds: 200), margin: const EdgeInsetsDirectional.only(end: 5), width: k == _i ? 18 : 7, height: 7, decoration: BoxDecoration(color: k == _i ? const Color(0xFF2B8CF0) : const Color(0xFFDCE8F5), borderRadius: BorderRadius.circular(4))),
                      const Spacer(),
                      TextButton(onPressed: _next, child: Text(last ? 'تمام' : 'التالي')),
                    ]),
                  ]),
                ),
              ),
              const SizedBox(height: 6),
              QareebMascot(controller: _mc, size: 150, tips: widget.steps),
            ]),
          ),
        ),
      ),
    );
  }
}
