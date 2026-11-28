import 'dart:html' as html;

/// يغيّر الرابط الظاهر في المتصفح دون إعادة تحميل الصفحة.
void setBrowserPath(String path) {
  try {
    html.window.history.replaceState(null, '', path);
  } catch (_) {}
}
