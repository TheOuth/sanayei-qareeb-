import 'package:flutter/material.dart';
import 'core.dart';

/// تفضيلات العرض: الوضع (تلقائي/فاتح/ليلي) وتشغيل الروبوت المساعد العائم.
class AppPrefs {
  static final ValueNotifier<String> theme = ValueNotifier<String>(Store.p.getString('sq_theme') ?? 'auto');
  static final ValueNotifier<bool> guideOn = ValueNotifier<bool>(Store.p.getString('sq_guide') != 'off');
  static void setTheme(String v) { theme.value = v; Store.p.setString('sq_theme', v); }
  static void setGuide(bool on) { guideOn.value = on; Store.p.setString('sq_guide', on ? 'on' : 'off'); }
}

// قلب الألوان مع تدوير الصبغة 180° (نفس أسلوب الموقع): الأبيض يصير داكنًا والأزرق يبقى أزرق.
const List<double> _inv = <double>[
  0.574, -1.430, -0.144, 0, 255,
  -0.426, -0.430, -0.144, 0, 255,
  -0.426, -1.430, 0.856, 0, 255,
  0, 0, 0, 1, 0,
];

class _DarkScope extends InheritedWidget {
  final bool dark;
  const _DarkScope({required this.dark, required super.child});
  @override
  bool updateShouldNotify(_DarkScope o) => o.dark != dark;
}

/// يلفّ التطبيق كله ويطبّق الوضع الليلي عند اختياره.
class DarkMode extends StatefulWidget {
  final Widget child;
  const DarkMode({super.key, required this.child});
  @override
  State<DarkMode> createState() => _DarkModeState();
}

class _DarkModeState extends State<DarkMode> {
  final _k = GlobalKey();
  @override
  Widget build(BuildContext context) {
    final sys = MediaQuery.platformBrightnessOf(context) == Brightness.dark;
    return ValueListenableBuilder<String>(
      valueListenable: AppPrefs.theme,
      builder: (_, t, __) {
        final dark = t == 'dark' || (t == 'auto' && sys);
        final kid = KeyedSubtree(key: _k, child: widget.child);
        return _DarkScope(dark: dark, child: dark ? const _Wrap().withChild(kid) : kid);
      },
    );
  }
}

class _Wrap {
  const _Wrap();
  Widget withChild(Widget c) => ColorFiltered(colorFilter: const ColorFilter.matrix(_inv), child: c);
}

/// يعيد قلب الصور والروبوت ليظهروا بألوانهم الأصلية داخل الوضع الليلي.
class Reinvert extends StatelessWidget {
  final Widget child;
  const Reinvert({super.key, required this.child});
  @override
  Widget build(BuildContext context) {
    final s = context.dependOnInheritedWidgetOfExactType<_DarkScope>();
    if (s == null || !s.dark) return child;
    return ColorFiltered(colorFilter: const ColorFilter.matrix(_inv), child: child);
  }
}
