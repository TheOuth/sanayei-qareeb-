/* الخطوط العربية: تحميل عند الحاجة */
(function () {
  'use strict';
  var SQS = window.SQS = window.SQS || {};
  // ---------------------------------------------------------------- الخطوط
  var FONTS = [
    { id: 'baloo', n: 'Baloo Bhaijaan', f: 'SQ Baloo', faces: [['baloo.ttf', '400 800']] },
    { id: 'mada', n: 'Mada', f: 'SQ Mada', faces: [['mada.ttf', '200 900']] },
    { id: 'lalezar', n: 'Lalezar', f: 'SQ Lalezar', faces: [['lalezar.ttf', '400']] },
    { id: 'cairo', n: 'Cairo', f: 'SQ Cairo', faces: [['cairo.ttf', '200 1000']] },
    { id: 'tajawal', n: 'Tajawal', f: 'SQ Tajawal', faces: [['tajawal-reg.ttf', '400'], ['tajawal-bold.ttf', '700'], ['tajawal-black.ttf', '900']] },
    { id: 'readex', n: 'Readex Pro', f: 'SQ Readex', faces: [['readex.ttf', '160 700']] },
    { id: 'kufi', n: 'Noto Kufi', f: 'SQ Kufi', faces: [['kufi.ttf', '100 900']] },
    { id: 'changa', n: 'Changa', f: 'SQ Changa', faces: [['changa.ttf', '200 800']] },
    { id: 'almarai', n: 'Almarai', f: 'SQ Almarai', faces: [['almarai.ttf', '400'], ['almarai-xb.ttf', '800']] },
    { id: 'vazir', n: 'Vazirmatn', f: 'SQ Vazir', faces: [['vazir.ttf', '100 900']] },
    { id: 'plex', n: 'IBM Plex Arabic', f: 'SQ Plex', faces: [['plex.ttf', '400'], ['plex-b.ttf', '700']] },
    { id: 'elmessiri', n: 'El Messiri', f: 'SQ ElMessiri', faces: [['elmessiri.ttf', '400 700']] },
    { id: 'ruqaa', n: 'Aref Ruqaa (خط رقعة)', f: 'SQ Ruqaa', faces: [['ruqaa.ttf', '700']] }
  ];
  var fontMap = {}; FONTS.forEach(function (f) { fontMap[f.id] = f; });
  var loaded = {};
  function loadFont(id) {
    var f = fontMap[id] || fontMap.baloo;
    if (loaded[f.id]) return loaded[f.id];
    loaded[f.id] = Promise.all(f.faces.map(function (x) {
      var ff = new FontFace(f.f, 'url(fonts/' + x[0] + ')', { weight: x[1] });
      return ff.load().then(function (r) { document.fonts.add(r); });
    })).catch(function () { });
    return loaded[f.id];
  }
  SQS.FONTS = FONTS; SQS.loadFont = loadFont;
})();
