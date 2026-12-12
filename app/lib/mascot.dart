import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'prefs.dart';

/// «روبوت زول قريب»: شخصية تفاعلية مرسومة بالكامل بالكود (بدون صور أو مكتبات).
/// تُستخدم في شاشات الدخول واستعادة كلمة السر. التحكم عبر [MascotController].
class MascotController {
  _QMascotState? _s;

  /// إزاحة أفقية (بالبكسل) لحقل كلمة السر عند الخطأ — لف الحقل بـ [MascotShake].
  final ValueNotifier<double> shake = ValueNotifier<double>(0);

  /// إطار تحذير برتقالي حول الحقل بعد الخطأ.
  final ValueNotifier<bool> warn = ValueNotifier<bool>(false);

  void phoneFocus(bool f) => _s?._phoneFocus(f);
  void passFocus(bool f, bool visible) => _s?._passFocus(f, visible);
  void typing(String text) => _s?._typing(text);
  void eyeToggle(bool visible) => _s?._eyeToggle(visible);
  void oops([String? msg]) => _s?._oops(msg);
  void happy() => _s?._happy();
  void say(String t, {bool warnStyle = false}) => _s?._say(t, warnStyle ? 1 : 0, 2600);
}

/// يلفّ حقلًا ليهتز ويُحاط بإطار برتقالي عندما يتفاعل الروبوت مع خطأ.
class MascotShake extends StatelessWidget {
  final MascotController controller;
  final Widget child;
  const MascotShake({super.key, required this.controller, required this.child});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<double>(
      valueListenable: controller.shake,
      builder: (context, dx, ch) => Transform.translate(
        offset: Offset(dx, 0),
        child: ValueListenableBuilder<bool>(
          valueListenable: controller.warn,
          builder: (context, w, c2) => AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              boxShadow: w ? [BoxShadow(color: const Color(0xFFFFB020).withOpacity(.55), blurRadius: 10, spreadRadius: 2)] : const [],
            ),
            child: c2,
          ),
          child: ch,
        ),
      ),
      child: child,
    );
  }
}

class QareebMascot extends StatefulWidget {
  final MascotController controller;
  final double size;
  final List<String>? tips;
  /// وضع الشرح: يعرض الروبوت هذه الخطوات بفقاعته، والضغط عليه يعرض التالية، وبعد الأخيرة يُستدعى [onFinish].
  final List<String>? guide;
  final VoidCallback? onFinish;
  const QareebMascot({super.key, required this.controller, this.size = 168, this.tips, this.guide, this.onFinish});
  @override
  State<QareebMascot> createState() => _QMascotState();
}

bool _rm = false;

class _Sp {
  double x, v = 0, t, k, d;
  _Sp(this.x, [this.k = 190, this.d = 15]) : t = x;
  void set(double n) {
    t = n;
    if (_rm) {
      x = n;
      v = 0;
    }
  }

  void step(double dt) {
    final a = k * (t - x) - d * v;
    v += a * dt;
    x += v * dt;
  }
}

class _Fx {
  final int kind; // 0 قصاصة، 1 قلب، 2 نغمة
  final double t0, dur, rot;
  final Offset p, vel;
  final Color col;
  _Fx(this.kind, this.t0, this.dur, this.p, this.vel, this.col, this.rot);
}

class _Repaint extends ChangeNotifier {
  void ping() => notifyListeners();
}

const Color _cyan = Color(0xFF00BEFF);
const Color _amber = Color(0xFFFFB020);
const List<String> _tips = [
  'أهلًا! أنا «زول قريب» 👋 رفيقك هنا',
  'ابحث عن أي خدمة وشوف مقدّمي الخدمة القريبين منك 📍',
  'شوف التقييمات قبل ما تختار مقدّم الخدمة ⭐',
  'ما تشارك كلمة السر مع أحد، حتى معي 🙈',
  'نسيت كلمة السر؟ اضغط «نسيت كلمة السر» وأنا معاك',
  'تقدر تتواصل مع مقدّم الخدمة بالاتصال أو واتساب 📞',
  'عندك مهنة؟ سجّل كمقدّم خدمة وخلّي الناس تلقاك 💪',
  'جرّب تضغط عليّ كذا مرة... وشوف 😄',
  'جرّب الضغط المطوّل عليّ... 🎵',
  'أنا أتابع إصبعك بعيوني 👀 حرّكه!',
];

class _QMascotState extends State<QareebMascot> with SingleTickerProviderStateMixin {
  final _rp = _Repaint();
  late final Ticker _ticker;
  final math.Random _rnd = math.Random();

  late final _Sp lx = _Sp(0, 150, 16), ly = _Sp(0, 150, 16), tilt = _Sp(0, 120, 12), tx = _Sp(0, 260, 9);
  late final _Sp sy = _Sp(1, 240, 12), jy = _Sp(0, 210, 13), hr = _Sp(0, 90, 9), spin = _Sp(0, 60, 11);
  late final _Sp lidL = _Sp(0, 700, 38), lidR = _Sp(0, 700, 38);
  late final _Sp ar = _Sp(0, 200, 16), ay = _Sp(0, 200, 16), hp = _Sp(0, 220, 16), ps = _Sp(1, 200, 14), ch = _Sp(1, 200, 14);
  late final _Sp mw = _Sp(14, 220, 17), mt = _Sp(10, 220, 17), mb = _Sp(10, 220, 17);
  late final _Sp hLx = _Sp(28, 230, 15), hLy = _Sp(182, 230, 15), hRx = _Sp(192, 230, 15), hRy = _Sp(182, 230, 15), hs = _Sp(1, 230, 15);
  late final _Sp tn = _Sp(0, 160, 18), love = _Sp(0, 200, 16), gr = _Sp(0, 120, 14);
  late final List<_Sp> _all = [lx, ly, tilt, tx, sy, jy, hr, spin, lidL, lidR, ar, ay, hp, ps, ch, mw, mt, mb, hLx, hLy, hRx, hRy, hs, tn, love, gr];

  bool covered = false, peek = false, tracking = false, asleep = false, _dead = false, _focused = false;
  double base = 0, _t0 = -1, _last = -1, tt = 0, _nextBlink = 1.2, _nextSac = 2;
  int tok = 0;
  final List<Timer> _timers = [];
  final List<_Fx> fx = [];
  double _ringT0 = -10, _shakeT0 = -10;

  /// فقاعة الكلام
  String _typed = '', _bRest = '';
  int _bType = 0; // 0 عادية، 1 تحذير، 2 نجاح
  bool _bOn = false;
  Timer? _bt, _bh;

  DateTime _lastAct = DateTime.now(), _busyUntil = DateTime.now(), _lastPtr = DateTime.fromMillisecondsSinceEpoch(0);
  bool _looking = false, _idleWave = false;
  int _fails = 0, _tipI = 0;
  final Map<String, int> _said = {};
  final List<DateTime> _taps = [];
  Timer? _ivl;

  @override
  void initState() {
    super.initState();
    widget.controller._s = this;
    _tipI = _rnd.nextInt((widget.tips ?? _tips).length);
    _pose('smile');
    _loadImg();
    _ticker = createTicker(_tick)..start();
    GestureBinding.instance.pointerRouter.addGlobalRoute(_onPtr);
    _ivl = Timer.periodic(const Duration(seconds: 1), (_) => _life());
    _later(1100, () {
      _busy(2000);
      _wave();
      if (widget.guide != null) { _gShow(); } else { _say(_greet(), 0, 1800); }
    });
  }

  int _gi = 0;
  bool _gForce = false;
  void _gShow() {
    final g = widget.guide!;
    final last = _gi >= g.length - 1;
    _gForce = true;
    _sayHold('${g[_gi]}\n\n${last ? 'اضغط عليّ للإغلاق ✓' : 'اضغط عليّ للتالي 👆'}');
    _gForce = false;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _rm = MediaQuery.of(context).disableAnimations;
  }

  @override
  void dispose() {
    _dead = true;
    widget.controller._s = null;
    GestureBinding.instance.pointerRouter.removeGlobalRoute(_onPtr);
    _ticker.dispose();
    _ivl?.cancel();
    _bt?.cancel();
    _bh?.cancel();
    for (final t in _timers) {
      t.cancel();
    }
    _rp.dispose();
    super.dispose();
  }

  Timer _later(int ms, VoidCallback f) {
    final t = Timer(Duration(milliseconds: ms), () {
      if (!_dead) f();
    });
    _timers.add(t);
    return t;
  }

  void _busy(int ms) => _busyUntil = DateTime.now().add(Duration(milliseconds: ms));
  String _greet() {
    final h = DateTime.now().hour;
    return h >= 5 && h < 12 ? 'صباح الخير ☀️' : h < 17 ? 'نهارك سعيد 🌤️' : h < 21 ? 'مساء الخير 🌇' : 'سهرة سعيدة 🌙';
  }

  // ---------------------------------------------------------------- الوضعيات
  void _lids(double v) {
    base = v;
    if (!covered) {
      lidL.set(v);
      lidR.set(v);
    }
  }

  void _mouth(double w, double t, double b) {
    mw.set(w);
    mt.set(t);
    mb.set(b);
  }

  void _rest() {
    hLx.set(28);
    hLy.set(182);
    hRx.set(192);
    hRy.set(182);
    hs.set(1);
  }

  void _pose(String k) {
    hp.set(0);
    love.set(0);
    tn.set(0);
    switch (k) {
      case 'smile':
        _mouth(14, 10, 10); _lids(0); ar.set(0); ay.set(0); ps.set(1); ch.set(1);
        break;
      case 'flat':
        _mouth(9, 2, 2); _lids(0); ar.set(0); ay.set(2); ps.set(1); ch.set(1);
        break;
      case 'oops':
        _mouth(7, 2, 15); _lids(0); ar.set(0); ay.set(-6); ps.set(1.15); ch.set(.5); tn.set(1);
        break;
      case 'sleep':
        _mouth(6, 1, 1); _lids(.92); ar.set(0); ay.set(3); ps.set(1); ch.set(1);
        break;
      case 'big':
        _mouth(19, 4, 34); _lids(0); ar.set(0); ay.set(2); hp.set(1); ps.set(1); ch.set(1.5);
        break;
      case 'love':
        _mouth(17, 4, 26); _lids(0); ar.set(0); ay.set(-2); ps.set(1); ch.set(1.7); love.set(1);
        break;
    }
  }

  void _cancel() {
    tok++;
    for (final t in _timers) {
      t.cancel();
    }
    _timers.clear();
    sy.set(1);
    jy.set(0);
    hr.set(0);
  }

  void _applyHands() {
    if (!covered) {
      _rest();
      return;
    }
    hs.set(1.5);
    hRx.set(134);
    hRy.set(90);
    if (peek) {
      hLx.set(70);
      hLy.set(62);
    } else {
      hLx.set(86);
      hLy.set(90);
    }
  }

  // ---------------------------------------------------------------- الإطار
  void _tick(Duration el) {
    if (_dead) return;
    final now = el.inMicroseconds / 1e6;
    if (_t0 < 0) _t0 = now;
    var dt = _last < 0 ? 0.016 : now - _last;
    _last = now;
    if (dt > .033) dt = .033;
    tt = now - _t0;
    for (int n = 0; n < 2; n++) {
      for (final s in _all) {
        s.step(dt / 2);
      }
    }
    if (!_rm) {
      if (tt > _nextBlink && !covered && !asleep) {
        _nextBlink = tt + 2.4 + _rnd.nextDouble() * 3.2;
        lidL.set(1);
        lidR.set(1);
        _later(95, () {
          lidL.set(base);
          lidR.set(base);
        });
        if (_rnd.nextDouble() < .25) {
          _later(260, () {
            lidL.set(1);
            lidR.set(1);
            _later(90, () {
              lidL.set(base);
              lidR.set(base);
            });
          });
        }
      }
      if (tt > _nextSac && !tracking && !asleep && !_looking) {
        _nextSac = tt + 1.4 + _rnd.nextDouble() * 2.2;
        lx.set((_rnd.nextDouble() - .5) * .5);
        ly.set((_rnd.nextDouble() - .5) * .35);
      }
    }
    // اهتزاز حقل كلمة السر بعد الخطأ
    final sa = tt - _shakeT0;
    if (sa >= 0 && sa < .9) {
      widget.controller.shake.value = math.sin(sa * 42) * 9 * math.exp(-sa * 5.5);
    } else if (widget.controller.shake.value != 0) {
      widget.controller.shake.value = 0;
    }
    fx.removeWhere((f) => tt - f.t0 > f.dur);
    _rp.ping();
  }

  // ---------------------------------------------------------------- التحكم
  void _look(double x, double y) {
    tracking = true;
    lx.set(x);
    ly.set(y);
    tilt.set(x * 2);
  }

  void _release() {
    tracking = false;
    lx.set(0);
    ly.set(0);
    tilt.set(0);
  }

  void _track(String text) {
    tracking = true;
    final q = (text.length / 14).clamp(0.0, 1.0);
    final x = -.9 + 1.8 * q;
    lx.set(x);
    ly.set(.5);
    tilt.set(x * 3);
    if (!covered) _pose('smile');
  }

  void _idle() {
    tracking = false;
    lx.set(0);
    ly.set(0);
    tilt.set(0);
    if (!covered) _pose('smile');
  }

  void _cover(bool on, bool withPeek) {
    _cancel();
    covered = on;
    peek = withPeek;
    _applyHands();
    if (on) {
      tracking = false;
      tilt.set(0);
      if (withPeek) {
        lx.set(.25);
        ly.set(.4);
        _pose('smile');
        _mouth(10, 7, 12);
        lidL.set(.1);
        lidR.set(.1);
      } else {
        lx.set(0);
        ly.set(0);
        _pose('flat');
        lidL.set(.15);
        lidR.set(.15);
      }
    } else {
      _pose('smile');
      lidL.set(0);
      lidR.set(0);
    }
  }

  void _act() {
    _lastAct = DateTime.now();
    _idleWave = false;
    if (asleep) {
      asleep = false;
      _sleep(false);
      _say('ها؟ صحّيت 😄', 0, 1200);
    }
  }

  void _oops(String? msg) {
    _busy(2200);
    _act();
    _fails++;
    _cancel();
    final me = tok;
    tracking = false;
    asleep = false;
    if (covered) {
      covered = false;
      _applyHands();
    }
    _pose('oops');
    lx.set(0);
    ly.set(0);
    final imp = [9.0, -9.0, 7.0, -5.0, 3.0];
    final at = [0, 170, 330, 480, 620];
    for (int i = 0; i < imp.length; i++) {
      final v = imp[i];
      _later(at[i], () {
        if (me == tok) lx.v = v;
      });
    }
    _later(1900, () {
      if (me != tok) return;
      _pose('smile');
    });
    _ringT0 = tt;
    _shakeT0 = tt;
    widget.controller.warn.value = true;
    _later(1700, () => widget.controller.warn.value = false);
    HapticFeedback.mediumImpact();
    _say(msg ?? 'تحقق من البيانات وجرّب مرة ثانية 🤔', 1, 2600);
    if (_fails >= 3) {
      _fails = 0;
      Timer(const Duration(milliseconds: 3600), () {
        if (!_dead) _say('نسيتها؟ جرّب «نسيت كلمة السر» 💡', 0, 2600);
      });
    }
  }

  void _happy() {
    _busy(1500);
    _act();
    _cancel();
    final me = tok;
    tracking = false;
    if (covered) {
      covered = false;
      _applyHands();
    }
    _pose('big');
    lx.set(0);
    ly.set(-.3);
    sy.set(.84);
    gr.set(1);
    _later(130, () {
      if (me != tok) return;
      sy.set(1.12); jy.set(-30); tilt.set(-4);
    });
    _later(420, () {
      if (me != tok) return;
      jy.set(0); sy.set(.9); tilt.set(3);
    });
    _later(560, () {
      if (me != tok) return;
      sy.set(1); tilt.set(0);
    });
    _later(200, () {
      if (me != tok) return;
      hLx.set(22); hLy.set(120); hRx.set(198); hRy.set(120);
    });
    _later(1100, () {
      if (me == tok) _rest();
    });
    _later(1800, () => gr.set(0));
    _confetti();
    HapticFeedback.mediumImpact();
    _say('أهلًا بك! 🎉', 2, 1000);
  }

  void _nod() {
    if (!covered) ly.v = 5;
  }

  void _wave() {
    if (covered) return;
    _cancel();
    final me = tok;
    asleep = false;
    _pose('smile');
    hRx.set(200);
    hRy.set(118);
    hs.set(1.05);
    for (int i = 0; i < 6; i++) {
      _later(300 + i * 210, () {
        if (me != tok) return;
        hRx.set(i % 2 == 1 ? 204 : 194);
        hRy.set(i % 2 == 1 ? 112 : 122);
      });
    }
    _later(1800, () {
      if (me == tok) _rest();
    });
  }

  void _laugh() {
    if (covered) return;
    _cancel();
    final me = tok;
    tracking = false;
    asleep = false;
    _pose('big');
    ly.set(-.2);
    for (int i = 0; i < 8; i++) {
      _later(i * 120, () {
        if (me != tok) return;
        sy.set(i % 2 == 1 ? 1.04 : .93);
        tilt.set(i % 2 == 1 ? 3 : -3);
      });
    }
    _later(1300, () {
      if (me != tok) return;
      sy.set(1); tilt.set(0); _pose('smile'); ly.set(0);
    });
  }

  void _spin() {
    if (covered) return;
    _cancel();
    final me = tok;
    asleep = false;
    _pose('big');
    spin.set(math.pi * 2);
    jy.set(-14);
    _later(300, () {
      if (me == tok) jy.set(0);
    });
    _later(1000, () {
      spin.x = 0; spin.t = 0; spin.v = 0;
      if (me == tok) _pose('smile');
    });
  }

  /// حب: عينان على شكل قلب وقلوب تطفو
  void _loveAct() {
    if (covered) return;
    _cancel();
    final me = tok;
    asleep = false;
    tracking = false;
    _pose('love');
    ly.set(-.1);
    sy.set(.92);
    _later(150, () {
      if (me == tok) sy.set(1);
    });
    for (int i = 0; i < 9; i++) {
      fx.add(_Fx(1, tt + i * .09, 1.8, Offset(70 + _rnd.nextDouble() * 80, 78), Offset((_rnd.nextDouble() - .5) * 30, -70 - _rnd.nextDouble() * 40), const Color(0xFFFF5C8A), 0));
    }
    _later(1700, () {
      if (me == tok) _pose('smile');
    });
    HapticFeedback.lightImpact();
  }

  /// رقصة: تمايل وقفز ونغمات
  void _dance() {
    if (covered) return;
    _cancel();
    final me = tok;
    asleep = false;
    tracking = false;
    _pose('big');
    ly.set(-.2);
    for (int i = 0; i < 12; i++) {
      _later(i * 190, () {
        if (me != tok) return;
        final r = i % 2 == 0;
        tilt.set(r ? 7 : -7);
        tx.v = r ? 70 : -70;
        sy.set(r ? .95 : 1.05);
        jy.set(r ? 0 : -8);
        hRx.set(r ? 200 : 188);
        hRy.set(r ? 120 : 108);
        hLx.set(r ? 32 : 20);
        hLy.set(r ? 108 : 120);
        if (i % 2 == 0) {
          fx.add(_Fx(2, tt, 1.6, Offset(r ? 160 : 60, 60), Offset(r ? 20 : -20, -55), const Color(0xFF1269EB), 0));
        }
      });
    }
    _later(2400, () {
      if (me != tok) return;
      tilt.set(0); sy.set(1); jy.set(0); _rest(); _pose('smile');
    });
    HapticFeedback.lightImpact();
  }

  void _sleep(bool on) {
    if (covered) return;
    asleep = on;
    if (on) {
      _cancel();
      tracking = false;
      _pose('sleep');
      ly.set(.7);
      lx.set(0);
    } else {
      _pose('smile');
      ly.set(0);
      lidL.set(0);
      lidR.set(0);
    }
  }

  void _confetti() {
    const cols = [Color(0xFF1269EB), Color(0xFF00BEFF), Color(0xFFFF8B00), Color(0xFF3DDC84), Color(0xFFFFD23F), Color(0xFFFF7CA8)];
    for (int i = 0; i < 28; i++) {
      final a = _rnd.nextDouble() * math.pi * 2, d = 90 + _rnd.nextDouble() * 80;
      fx.add(_Fx(0, tt, 1.2, const Offset(110, 84), Offset(math.cos(a) * d, math.sin(a) * d - 40), cols[i % cols.length], _rnd.nextDouble() * 12 - 6));
    }
  }

  // ---------------------------------------------------------------- فقاعة الكلام
  void _say(String txt, int type, int ms) {
    if (widget.guide != null && !_gForce) return;
    _bt?.cancel();
    _bh?.cancel();
    setState(() {
      _bType = type;
      _bOn = true;
      _typed = '';
      _bRest = txt;
    });
    setState(() {
      _typed = txt;
      _bRest = '';
    });
    _bh = Timer(Duration(milliseconds: ms + txt.length * 35), () {
      if (!_dead) setState(() => _bOn = false);
    });
  }

  void _sayHold(String txt) {
    _say(txt, 0, 0);
    _bh?.cancel();
  }

  // ---------------------------------------------------------------- مدخلات من الشاشة
  void _phoneFocus(bool f) {
    _focused = f;
    _act();
    if (f) {
      _cover(false, false);
      _tracking('');
      if ((_said['ph'] ?? 0) == 0) {
        _said['ph'] = 1;
        _say('اكتب رقم هاتفك أو بريدك 📱', 0, 1800);
      }
    } else {
      Future.delayed(const Duration(milliseconds: 80), () {
        if (!_dead && !_focused) {
          _cover(false, false);
          _idle();
        }
      });
    }
  }

  void _tracking(String t) => _track(t);

  void _passFocus(bool f, bool visible) {
    _focused = f;
    _act();
    if (f) {
      _cover(true, visible);
      if ((_said['pw'] ?? 0) == 0) {
        _said['pw'] = 1;
        _say('ما أشوف شيء! 🙈', 0, 900);
      }
    } else {
      Future.delayed(const Duration(milliseconds: 80), () {
        if (!_dead && !_focused) {
          _cover(false, false);
          _idle();
        }
      });
    }
  }

  void _typing(String text) {
    _act();
    if (covered) return;
    _track(text);
    final digits = text.replaceAll(RegExp(r'[^0-9]'), '');
    if ((_said['done'] ?? 0) == 0 && RegExp(r'^[\d+\s]+$').hasMatch(text) && digits.length >= 9) {
      _said['done'] = 1;
      _nod();
      HapticFeedback.selectionClick();
      _say('تمام ✓', 2, 700);
    }
  }

  void _eyeToggle(bool visible) {
    _act();
    _cover(true, visible);
    if (visible) {
      _said['eye'] = (_said['eye'] ?? 0) + 1;
      if (_said['eye']! <= 2) _say('أها.. لمحتها 👀', 0, 1200);
    }
  }

  // ---------------------------------------------------------------- لمس وتتبّع وحياة
  void _onTap() {
    if (widget.guide != null) {
      HapticFeedback.selectionClick();
      _act();
      if (_gi >= widget.guide!.length - 1) { widget.onFinish?.call(); return; }
      _gi++;
      _busy(1500);
      if (_gi.isEven) { _wave(); } else { _nod(); }
      _gShow();
      return;
    }
    final n = DateTime.now();
    _taps.removeWhere((t) => n.difference(t).inMilliseconds > 1400);
    _taps.add(n);
    _act();
    HapticFeedback.selectionClick();
    if (_taps.length >= 7) {
      _taps.clear();
      _busy(1400);
      _spin();
      _say('دوّختني! 😵‍💫', 0, 1400);
    } else if (_taps.length >= 4) {
      _busy(1500);
      _laugh();
      _say('هههه كفاية دغدغة 😂', 0, 1200);
    } else {
      _busy(1500);
      final r = _rnd.nextDouble();
      if (r < .25) {
        _loveAct();
        _say('أحبك يا صاحبي ❤️', 0, 1800);
      } else {
        if (r < .6) {
          _wave();
        } else {
          _nod();
        }
        final tl = widget.tips ?? _tips;
        _tipI = (_tipI + 1) % tl.length;
        _say(tl[_tipI], 0, 2200);
      }
    }
  }

  void _onLong() {
    _act();
    _busy(2600);
    _dance();
    _say('🎵 لا لا لا لا...', 0, 2000);
  }

  void _onPtr(PointerEvent e) {
    if (_dead || !mounted) return;
    if (e is! PointerMoveEvent && e is! PointerDownEvent) return;
    final now = DateTime.now();
    _lastAct = now;
    _lastPtr = now;
    if (covered || _focused || now.isBefore(_busyUntil) || asleep) return;
    final ro = context.findRenderObject();
    if (ro is! RenderBox || !ro.attached) return;
    final box = ro;
    final center = box.localToGlobal(Offset(box.size.width / 2, box.size.height * .66));
    final w = widget.size;
    final x = ((e.position.dx - center.dx) / (w * .9)).clamp(-1.0, 1.0);
    final y = ((e.position.dy - center.dy) / (w * 1.4)).clamp(-1.0, 1.0);
    _looking = true;
    _look(x, y * .8);
  }

  void _life() {
    if (_dead) return;
    final n = DateTime.now();
    final idle = n.difference(_lastAct).inMilliseconds;
    if (_looking && n.difference(_lastPtr).inMilliseconds > 2500 && !_focused && !covered) {
      _looking = false;
      _release();
    }
    if (widget.guide != null) return;
    if (idle > 10000 && !_idleWave && !covered && !_focused && !asleep) {
      _idleWave = true;
      _busy(2000);
      _wave();
      _say('أهلًا! سجّل دخولك لنبدأ 👋', 0, 2200);
    }
    if (idle > 28000 && !asleep && !covered && !_focused) {
      asleep = true;
      _sleep(true);
      _sayHold('Zzz… 😴');
    }
  }

  // ---------------------------------------------------------------- الرسم
  Paint _fill(Color c) => Paint()..color = c;
  void _ell(Canvas c, double cx, double cy, double rx, double ry, Paint p) => c.drawOval(Rect.fromCenter(center: Offset(cx, cy), width: rx * 2, height: ry * 2), p);

  Paint _rad(double cx, double cy, double r, List<Color> cols, List<double> stops) => Paint()..shader = ui.Gradient.radial(Offset(cx, cy), r, cols, stops);

  Path _heart(double s) {
    final p = Path();
    p.moveTo(0, s * .9);
    p.cubicTo(-s * 1.5, -s * .1, -s * .8, -s * 1.2, 0, -s * .45);
    p.cubicTo(s * .8, -s * 1.2, s * 1.5, -s * .1, 0, s * .9);
    p.close();
    return p;
  }

  void _glowStroke(Canvas c, Path p, Color col, double w) {
    c.drawPath(p, Paint()
      ..color = col.withOpacity(.55)
      ..style = PaintingStyle.stroke
      ..strokeWidth = w + 3.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5));
    c.drawPath(p, Paint()
      ..color = col
      ..style = PaintingStyle.stroke
      ..strokeWidth = w
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round);
  }

  void _star(Canvas c, double x, double y, double s, double a) {
    if (a <= .02) return;
    final p = Path()
      ..moveTo(x, y - s)
      ..quadraticBezierTo(x, y, x + s, y)
      ..quadraticBezierTo(x, y, x, y + s)
      ..quadraticBezierTo(x, y, x - s, y)
      ..quadraticBezierTo(x, y, x, y - s)
      ..close();
    c.drawPath(p, Paint()
      ..color = Colors.white.withOpacity(a.clamp(0.0, 1.0))
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 1.2));
  }

  void _eye(Canvas c, double cx, double lid, bool left) {
    final h = hp.x.clamp(0.0, 1.1);
    final tint = tn.x.clamp(0.0, 1.0);
    final col = Color.lerp(_cyan, _amber, tint)!;
    c.save();
    c.translate(0, ay.x + h * 9 + lid * 6);
    c.translate(cx, 74);
    c.rotate(ar.x * (left ? 1 : -1) * math.pi / 180);
    c.translate(-cx, -74);
    final arc = Path()
      ..moveTo(cx - 13, 74)
      ..quadraticBezierTo(cx, 58, cx + 13, 74);
    _glowStroke(c, arc, col, 5.5);
    c.restore();
    final lv = love.x.clamp(0.0, 1.0);
    c.save();
    c.translate(cx + lx.x * 2.2, 88 + ly.x * 2.5);
    if (lv > .05) {
      c.scale(lv * 1.15, lv * 1.15);
      c.drawPath(_heart(11), Paint()
        ..color = const Color(0xFFFF5C8A).withOpacity(.6)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5));
      c.drawPath(_heart(11), _fill(const Color(0xFFFF5C8A)));
      c.drawCircle(const Offset(-4, -3), 2.2, _fill(Colors.white.withOpacity(.85)));
    } else {
      final sc = math.max(.08, 1 - lid * .92) * (1 - h * .95);
      c.scale(ps.x * (1 + h * .1), ps.x * sc);
      final c1 = Color.lerp(const Color(0xFF6FD8FF), const Color(0xFFFFE08A), tint)!;
      final c2 = Color.lerp(const Color(0xFF0098E0), const Color(0xFFFF9A00), tint)!;
      _ell(c, 0, 0, 10, 10.5, Paint()
        ..color = col.withOpacity(.5)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5));
      _ell(c, 0, 0, 9, 9.5, _rad(-2.5, -3, 12, [c1, c2], [0, 1]));
      c.drawCircle(const Offset(-3, -3.5), 2.8, _fill(Colors.white.withOpacity(.9)));
    }
    c.restore();
  }

  void _hand(Canvas c, double x, double y, double s, bool left) {
    final th = left ? 1.0 : -1.0;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    final g = _rad(-5, -6, 20, const [Colors.white, Color(0xFFC3D3E8)], const [0, 1]);
    final st = Paint()
      ..color = const Color(0xFFA9BCD8)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6;
    _ell(c, 0, 0, 17, 14.5, g);
    _ell(c, 0, 0, 17, 14.5, st);
    c.save();
    c.translate(13 * th, -7);
    c.rotate(28 * th * math.pi / 180);
    _ell(c, 0, 0, 6.5, 8.5, g);
    _ell(c, 0, 0, 6.5, 8.5, st);
    c.restore();
    c.restore();
  }

  Path _hex(double x, double y) {
    return Path()
      ..moveTo(x, y)
      ..relativeLineTo(5, -8.5)
      ..relativeLineTo(10, 0)
      ..relativeLineTo(5, 8.5)
      ..relativeLineTo(-5, 8.5)
      ..relativeLineTo(-10, 0)
      ..close();
  }


  ui.Image? _img;

  Future<void> _loadImg() async {
    try {
      final d = await rootBundle.load('assets/mascot/robot.png');
      final codec = await ui.instantiateImageCodec(d.buffer.asUint8List());
      final f = await codec.getNextFrame();
      if (_dead) return;
      _img = f.image;
      _rp.ping();
    } catch (_) {}
  }

  /// الروبوت الجديد (صورة من الموديل ثلاثي الأبعاد) بنفس نوابض الحركة: ميل، قفزة، ضغط، تتبّع الإصبع.
  void _drawSprite(Canvas c, double sX, double sY, double jY, double air) {
    _ell(c, 110, 201, 52 - air * .4, 5, _fill(const Color(0xFF0B2A5A).withOpacity(math.max(.03, .16 - air * .002))));
    final ra = tt - _ringT0;
    if (ra >= 0 && ra < 1.8) {
      for (int k = 0; k < 2; k++) {
        final p = ((ra - k * .45) / .9);
        if (p > 0 && p < 1) {
          c.drawCircle(const Offset(110, 100), 45 + 80 * p, Paint()
            ..color = _amber.withOpacity((1 - p) * .85)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 3);
        }
      }
    }
    final img = _img!;
    const hh = 192.0;
    final ww = hh * img.width / img.height;
    c.save();
    c.translate(tx.x, jY);
    c.translate(110, 198);
    c.scale(sX, sY);
    c.rotate((tilt.x + hr.x + tx.v * .01) * math.pi / 180 * .8);
    c.translate(lx.x * 2.5, ly.x * 1.2);
    c.drawImageRect(img, Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble()), Rect.fromLTWH(-ww / 2, -hh, ww, hh), Paint()..filterQuality = FilterQuality.high);
    c.restore();
  }

  void draw(Canvas c) {
    final whiteG = _rad(86, 42, 150, const [Colors.white, Color(0xFFE6EEF8), Color(0xFFA3B7D4)], const [0, .5, 1]);
    final blueG = _rad(80, 60, 150, const [Color(0xFF4B9AFF), Color(0xFF1269EB), Color(0xFF0A3A94)], const [0, .45, 1]);
    final br = _rm ? 0.0 : math.sin(tt * 2.1), bob = _rm ? 0.0 : math.sin(tt * 1.3);
    final sY = sy.x + br * .01;
    final sX = (1 + (1 - sY) * .55) * math.cos(spin.x);
    final jY = jy.x + bob * 1.5;
    final air = math.max(0.0, -jy.x);
    if (_img != null) {
      _drawSprite(c, sX, sY, jY, air);
      return;
    }

    // ظل
    _ell(c, 110, 200, 62 - air * .5, 6, _fill(const Color(0xFF0B2A5A).withOpacity(math.max(.03, .16 - air * .002))));

    // حلقة التنبيه (خطأ)
    final ra = tt - _ringT0;
    if (ra >= 0 && ra < 1.8) {
      for (int k = 0; k < 2; k++) {
        final p = ((ra - k * .45) / .9);
        if (p > 0 && p < 1) {
          c.drawCircle(Offset(110, 100), 45 + 80 * p, Paint()
            ..color = _amber.withOpacity((1 - p) * .85)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 3);
        }
      }
    }

    // ---- الجسم
    c.save();
    c.clipRect(const Rect.fromLTWH(-40, 0, 300, 200));
    c.translate(tx.x * 1.0, jY);
    c.translate(110, 200);
    c.scale(sX, sY);
    c.translate(-110, -200);

    _ell(c, 110, 196, 52, 40, whiteG);
    _ell(c, 110, 190, 38, 31, blueG);
    final hexP = Paint()
      ..color = const Color(0xFFF2F6FC)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.6
      ..strokeJoin = StrokeJoin.round;
    c.drawPath(_hex(88, 170), hexP);
    c.drawPath(_hex(108, 170), hexP);
    c.drawCircle(const Offset(110, 170), 3.4, _fill(const Color(0xFFFF8B00)));

    for (final side in [-1, 1]) {
      final sx = side < 0 ? 54.0 : 166.0;
      c.drawCircle(Offset(sx, 158), 17, blueG);
      c.save();
      c.translate(sx, 157);
      c.rotate(side * 18 * math.pi / 180);
      c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(-16, -3, 32, 6), const Radius.circular(3)), _fill(const Color(0xFFFF8B00)));
      c.restore();
    }
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(98, 136, 24, 16), const Radius.circular(6)), _fill(const Color(0xFF0F2341)));
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(95, 141, 30, 6), const Radius.circular(3)), blueG);

    // ---- الرأس
    c.save();
    final lag = -jy.v * .02 - tx.v * .004;
    c.translate(lx.x * 4, ly.x * 2 + lag);
    c.translate(110, 140);
    c.rotate((tilt.x + hr.x + tx.v * .01) * math.pi / 180);
    c.translate(-110, -140);
    _ell(c, 38, 86, 14, 25, blueG);
    _ell(c, 38, 86, 7, 14, _fill(const Color(0xFFFF8B00).withOpacity(.9)));
    _ell(c, 182, 86, 14, 25, blueG);
    _ell(c, 182, 86, 7, 14, _fill(const Color(0xFFFF8B00).withOpacity(.9)));
    _ell(c, 110, 84, 74, 62, whiteG);
    _ell(c, 110, 24, 30, 7.5, blueG);
    final indCol = Color.lerp(const Color(0xFFFF8B00), const Color(0xFF3DDC84), gr.x.clamp(0.0, 1.0))!;
    final indA = _rm ? 1.0 : .65 + .35 * math.sin(tt * 3.2);
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(118, 18, 14, 5), const Radius.circular(2.5)), _fill(indCol.withOpacity(indA)));
    c.save();
    c.translate(70, 40);
    c.rotate(-30 * math.pi / 180);
    _ell(c, 0, 0, 30, 12, _fill(Colors.white.withOpacity(.5)));
    c.restore();

    // الشاشة
    c.save();
    c.translate(lx.x * 3, ly.x * 2);
    _ell(c, 110, 88, 59, 43, blueG);
    _ell(c, 110, 88, 55, 39.5, _rad(96, 70, 80, const [Color(0xFF10213F), Color(0xFF050A16)], const [0, 1]));
    c.save();
    c.clipPath(Path()..addOval(Rect.fromCenter(center: const Offset(110, 88), width: 108, height: 76)));
    c.translate(lx.x * 7, ly.x * 4);
    // خدّان
    for (final cx in [68.0, 152.0]) {
      c.save();
      c.translate(cx, 102);
      c.scale(1, 8 / 12);
      c.drawCircle(Offset.zero, 12 * ch.x, _rad(0, 0, 12 * ch.x, [const Color(0xFFFF7CA8).withOpacity(.55), const Color(0xFFFF7CA8).withOpacity(0)], const [0, 1]));
      c.restore();
    }
    final lc = lidL.x.clamp(0.0, 1.0), rc = lidR.x.clamp(0.0, 1.0);
    _eye(c, 86, lc, true);
    _eye(c, 134, rc, false);
    // الفم
    final tint = tn.x.clamp(0.0, 1.0);
    final mcol = Color.lerp(_cyan, _amber, tint)!;
    final w = mw.x;
    final mp = Path()
      ..moveTo(110 - w, 108)
      ..quadraticBezierTo(110, 108 + mt.x, 110 + w, 108)
      ..quadraticBezierTo(110, 108 + mb.x, 110 - w, 108)
      ..close();
    c.drawPath(mp, _fill(mcol.withOpacity(.28)));
    _glowStroke(c, mp, mcol, 5.5);
    c.restore(); // clip + face
    // انعكاس الزجاج
    c.save();
    c.translate(86, 64);
    c.rotate(-18 * math.pi / 180);
    _ell(c, 0, 0, 34, 10, _fill(Colors.white.withOpacity(.07)));
    c.restore();
    c.restore(); // screen
    c.restore(); // head

    // ---- الأذرع
    final sw = _rm ? 0.0 : math.sin(tt * 2.4) * 1.5;
    final cal = covered ? 0.0 : 1.0;
    final lY = hLy.x + sw * cal, rY = hRy.x - sw * cal;
    for (final side in [0, 1]) {
      final from = side == 0 ? const Offset(50, 160) : const Offset(170, 160);
      final to = side == 0 ? Offset(hLx.x, lY) : Offset(hRx.x, rY);
      c.drawLine(from, to, Paint()
        ..color = const Color(0xFF9FB3D1)
        ..strokeWidth = 18
        ..strokeCap = StrokeCap.round);
      c.drawLine(from, to, Paint()
        ..color = const Color(0xFFF2F6FC)
        ..strokeWidth = 14
        ..strokeCap = StrokeCap.round);
    }
    c.restore(); // body clip

    _hand(c, hLx.x, lY, hs.x, true);
    _hand(c, hRx.x, rY, hs.x, false);

    // ---- لمعات متلألئة
    if (!_rm) {
      _star(c, 24, 30, 6, .5 + .5 * math.sin(tt * 2.3));
      _star(c, 196, 44, 5, .5 + .5 * math.sin(tt * 1.9 + 2));
      _star(c, 178, 12, 4, .5 + .5 * math.sin(tt * 2.7 + 4));
    }

    _drawTail(c);
  }

  void _drawTail(Canvas c) {
    // ---- Zzz
    if (asleep) {
      for (int i = 0; i < 3; i++) {
        final p = ((tt * .5 + i / 3) % 1.0);
        final zx = 160 + p * 24, zy = 40 - p * 40, s = 5 + p * 6;
        final zp = Path()
          ..moveTo(zx - s, zy - s)
          ..lineTo(zx + s, zy - s)
          ..lineTo(zx - s, zy + s)
          ..lineTo(zx + s, zy + s);
        c.drawPath(zp, Paint()
          ..color = const Color(0xFF1269EB).withOpacity(1 - p)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.4
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round);
      }
    }

    // ---- جسيمات: قصاصات / قلوب / نغمات
    for (final f in fx) {
      final a = tt - f.t0;
      if (a < 0) continue;
      final k = a / f.dur;
      final pos = f.p + f.vel * a + Offset(0, f.kind == 0 ? 90 * a * a : 0);
      final op = (1 - k).clamp(0.0, 1.0);
      c.save();
      c.translate(pos.dx, pos.dy);
      if (f.kind == 0) {
        c.rotate(f.rot * a);
        c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(-3, -5, 6, 10), const Radius.circular(2)), _fill(f.col.withOpacity(op)));
      } else if (f.kind == 1) {
        final sc = .5 + .3 * math.sin(a * 6).abs();
        c.scale(sc, sc);
        c.drawPath(_heart(8), _fill(f.col.withOpacity(op)));
      } else {
        final np = Paint()..color = f.col.withOpacity(op);
        _ell(c, 0, 0, 4.2, 3.2, np);
        c.drawLine(const Offset(3.6, 0), const Offset(3.6, -11), Paint()
          ..color = f.col.withOpacity(op)
          ..strokeWidth = 1.8);
        c.drawLine(const Offset(3.6, -11), const Offset(8, -8), Paint()
          ..color = f.col.withOpacity(op)
          ..strokeWidth = 1.8
          ..strokeCap = StrokeCap.round);
      }
      c.restore();
    }
  }

  // ---------------------------------------------------------------- واجهة
  Widget _bubble() {
    Color bg = Colors.white, bd = const Color(0xFFCFE0F7), fg = const Color(0xFF0F2341);
    if (_bType == 1) {
      bg = const Color(0xFFFFF4E1);
      bd = const Color(0xFFFFB547);
      fg = const Color(0xFF7A4300);
    } else if (_bType == 2) {
      bg = const Color(0xFFE8F8EE);
      bd = const Color(0xFF58C781);
      fg = const Color(0xFF116333);
    }
    final gm = widget.guide != null;
    final style = TextStyle(fontSize: gm ? 17 : 12.5, fontWeight: FontWeight.w700, height: gm ? 1.6 : 1.5, color: fg);
    return SizedBox(
      height: gm ? 230 : 50,
      child: Align(
        alignment: Alignment.bottomCenter,
        child: IgnorePointer(
          ignoring: !gm,
          child: GestureDetector(
            onTap: gm ? _onTap : null,
            child: AnimatedScale(
            scale: _bOn ? 1 : .6,
            duration: const Duration(milliseconds: 260),
            curve: Curves.easeOutBack,
            child: AnimatedOpacity(
              opacity: _bOn ? 1 : 0,
              duration: const Duration(milliseconds: 180),
              child: Stack(
                alignment: Alignment.bottomCenter,
                clipBehavior: Clip.none,
                children: [
                  Positioned(
                    bottom: 2,
                    child: Transform.rotate(
                      angle: math.pi / 4,
                      child: Container(
                        width: 11,
                        height: 11,
                        decoration: BoxDecoration(color: bg, border: Border(right: BorderSide(color: bd, width: 1.5), bottom: BorderSide(color: bd, width: 1.5))),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 7),
                    child: Container(
                      constraints: BoxConstraints(maxWidth: math.max(160.0, MediaQuery.of(context).size.width - 60)),
                      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 6),
                      decoration: BoxDecoration(
                        color: bg,
                        border: Border.all(color: bd, width: 1.5),
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: [BoxShadow(color: const Color(0xFF1269EB).withOpacity(.14), blurRadius: 14, offset: const Offset(0, 4))],
                      ),
                      child: Text.rich(
                        TextSpan(children: [
                          TextSpan(text: _typed, style: style),
                          TextSpan(text: _bRest, style: style.copyWith(color: Colors.transparent)),
                        ]),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final h = widget.size;
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _bubble(),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: _onTap,
          onLongPress: _onLong,
          child: SizedBox(
            width: h * 220 / 206,
            height: h,
            child: Reinvert(child: CustomPaint(painter: _MascotPainter(this))),
          ),
        ),
      ],
    );
  }
}

class _MascotPainter extends CustomPainter {
  final _QMascotState s;
  _MascotPainter(this.s) : super(repaint: s._rp);

  @override
  void paint(Canvas canvas, Size size) {
    final k = size.height / 206.0;
    canvas.save();
    canvas.translate((size.width - 220 * k) / 2, 0);
    canvas.scale(k, k);
    s.draw(canvas);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _MascotPainter old) => true;
}
