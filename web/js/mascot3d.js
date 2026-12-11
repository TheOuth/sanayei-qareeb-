/* عارض ثلاثي الأبعاد خفيف (WebGL2 بلا مكتبات) لشخصية «روبوت زول قريب».
   يقرأ data/mascot.json + data/mascot.bin (محوَّلان من موديل GLB الأصلي) ويحرّك أجزاءه بنوابض فيزيائية.
   SQ.mascot3d(box) → Promise<impl|null> ؛ impl له نفس واجهة النسخة SVG + show(cb) + stop(). */
(function () {
  var SQ = window.SQ, Sp = SQ._Sp, RM = SQ._RM;

  /* ---------- رياضيات 4×4 (عمودية الترتيب) ---------- */
  function I() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function T(x, y, z) { var m = I(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function Sc(x, y, z) { var m = I(); m[0] = x; m[5] = y; m[10] = z; return m; }
  function RX(a) { var c = Math.cos(a), s = Math.sin(a), m = I(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function RY(a) { var c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function RZ(a) { var c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function chain() { var m = I(); for (var i = 0; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  function persp(fov, asp, n, f) {
    var t = 1 / Math.tan(fov / 2), m = new Array(16).fill(0);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  /* مصفوفة تدوير تُحوّل الاتجاه a إلى b (Rodrigues) */
  function fromTo(a, b) {
    var la = len(a), lb = len(b); a = [a[0] / la, a[1] / la, a[2] / la]; b = [b[0] / lb, b[1] / lb, b[2] / lb];
    var v = cross(a, b), c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], k = 1 / (1 + c + 1e-9), m = I();
    m[0] = c + v[0] * v[0] * k; m[4] = v[0] * v[1] * k - v[2]; m[8] = v[0] * v[2] * k + v[1];
    m[1] = v[0] * v[1] * k + v[2]; m[5] = c + v[1] * v[1] * k; m[9] = v[1] * v[2] * k - v[0];
    m[2] = v[0] * v[2] * k - v[1]; m[6] = v[1] * v[2] * k + v[0]; m[10] = c + v[2] * v[2] * k;
    return m;
  }
  function apply(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }

  var VS = '#version 300 es\nprecision highp float;\nin vec4 aP;in vec3 aN;in vec4 aC;\nuniform mat4 uM,uVP;uniform vec3 uMin,uSc;\nout vec3 vN,vW;out vec4 vC;\n' +
    'void main(){vec3 p=(aP.xyz+32767.0)*uSc+uMin;vec4 w=uM*vec4(p,1.0);vW=w.xyz;vN=transpose(inverse(mat3(uM)))*aN;vC=aC;gl_Position=uVP*w;}';
  var FS = '#version 300 es\nprecision highp float;\nin vec3 vN,vW;in vec4 vC;uniform vec3 uCam;uniform float uGlow,uTint;out vec4 o;\n' +
    'void main(){vec3 N=normalize(vN),V=normalize(uCam-vW);if(!gl_FrontFacing)N=-N;\n' +
    'vec3 al=pow(vC.rgb,vec3(2.2));\n' +
    'if(vC.a>.5){vec3 e=mix(al*(1.5+uGlow),vec3(1.0,.42,.02)*(1.7+uGlow),uTint);o=vec4(pow(e/(1.0+e*.18),vec3(1.0/2.2)),1.0);return;}\n' +
    'float hm=N.y*.5+.5;vec3 amb=mix(vec3(.22,.27,.38),vec3(1.0,1.0,1.02),hm)*.5;\n' +
    'vec3 L1=normalize(vec3(-.55,.75,.95));float d1=max(dot(N,L1),0.0);\n' +
    'vec3 L2=normalize(vec3(.9,.15,.55));float d2=max(dot(N,L2),0.0);\n' +
    'vec3 H=normalize(L1+V);float sp=pow(max(dot(N,H),0.0),70.0)*.55;\n' +
    'vec3 H2=normalize(L2+V);float sp2=pow(max(dot(N,H2),0.0),40.0)*.18;\n' +
    'float fr=pow(1.0-max(dot(N,V),0.0),3.0);\n' +
    'vec3 c=al*(amb+vec3(1.0,.96,.9)*d1*.95+vec3(.45,.65,1.0)*d2*.35)+vec3(1.0)*(sp+sp2)+vec3(.35,.65,1.0)*fr*.35;\n' +
    'o=vec4(pow(c/(1.0+c*.12),vec3(1.0/2.2)),1.0);}';

  function sh(gl, t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }

  SQ.mascot3d = function (box) {
    var base = 'data/mascot', v = SQ.ver || '1';
    return Promise.all([fetch(base + '.json?v=' + v).then(function (r) { return r.json(); }), fetch(base + '.bin?v=' + v).then(function (r) { return r.arrayBuffer(); })]).then(function (rs) {
      var M = rs[0], buf = rs[1], G = M.g;
      var cv = document.createElement('canvas'), W = 240, H = 200, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = '170px'; cv.style.width = (170 * W / H) + 'px';
      var gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false });
      if (!gl) return null;
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl, gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      var n = M.n, vb = gl.createBuffer(), ib = gl.createBuffer(), vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      /* تخطيط الملف: مواضع Int16×4 ثم أعمدة Int8×4 ثم ألوان Uint8×4 (كل قسم متصل) */
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, n * 16), gl.STATIC_DRAW);
      function at(name, size, type, norm, off) { var l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, 0, off); }
      at('aP', 4, gl.SHORT, false, 0); at('aN', 3, gl.BYTE, true, n * 8); at('aC', 4, gl.UNSIGNED_BYTE, true, n * 12);
      /* مشكلة: stride=0 يعني متراصّة بحجم size، والمواضع/الأعمدة/الألوان بحجم 4 → نضبط stride صراحة */
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'aP'), 4, gl.SHORT, false, 8, 0);
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'aN'), 3, gl.BYTE, true, 4, n * 8);
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'aC'), 4, gl.UNSIGNED_BYTE, true, 4, n * 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, n * 16, M.ni * 2), gl.STATIC_DRAW);
      var U = {}; ['uM', 'uVP', 'uMin', 'uSc', 'uCam', 'uGlow', 'uTint'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      gl.uniform3fv(U.uMin, M.min); gl.uniform3fv(U.uSc, M.sc);
      var fov = 22 * Math.PI / 180, dist = 1.45 / Math.tan(fov / 2), tgt = [0, 3.2, 0], cam = [0, 3.2, dist];
      var VP = mul(persp(fov, W / H, 1, 30), T(-tgt[0], -tgt[1], -dist));
      gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uCam, cam);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.clearColor(0, 0, 0, 0);

      /* ---------- الحالة والنوابض ---------- */
      var S = {
        lx: new Sp(0, 150, 16), ly: new Sp(0, 150, 16), tilt: new Sp(0, 120, 12), tx: new Sp(0, 260, 9),
        sy: new Sp(1, 240, 12), jy: new Sp(0, 210, 13), hr: new Sp(0, 90, 9), as: new Sp(1, 200, 16), spin: new Sp(0, 60, 11), tn: new Sp(0, 160, 18), ay: new Sp(0, 200, 16),
        lidL: new Sp(0, 700, 38), lidR: new Sp(0, 700, 38),
        ar: new Sp(0, 200, 16), hp: new Sp(0, 220, 16), ps: new Sp(1, 200, 14), mo: new Sp(1, 220, 17), mw: new Sp(1, 220, 17), glow: new Sp(0, 120, 14)
      };
      var hdP = G.armP.hd, shP = G.armP.sh, shN = G.armN.sh, hdN = G.armN.hd;
      var restN = [-hdP[0], hdP[1], hdP[2]], restP = hdP.slice();
      function hs(t) { return { x: new Sp(t[0], 200, 16), y: new Sp(t[1], 200, 16), z: new Sp(t[2], 200, 16) }; }
      var HN = hs(restN), HP = hs(restP);
      function setH(h, t) { h.x.set(t[0]); h.y.set(t[1]); h.z.set(t[2]); }
      function rest() { setH(HN, restN); setH(HP, restP); }
      var attached = false, covered = false, peek = false, base_ = 0, tok = 0, timers = [], nextBlink = 1.2, nextSac = 2, last = 0, t0 = 0, raf, tracking = false, stopped = false, asleep = false;
      function later(f, ms) { var id = setTimeout(f, ms); timers.push(id); return id; }
      function lids(x) { base_ = x; if (!covered) { S.lidL.set(x); S.lidR.set(x); } }
      function pose(k) {
        S.hp.set(0); S.glow.set(0); S.ay.set(0);
        if (k === 'smile') { S.mo.set(1); S.mw.set(1); lids(0); S.ar.set(0); S.ps.set(1); }
        if (k === 'flat') { S.mo.set(.12); S.mw.set(.8); lids(0); S.ar.set(0); S.ps.set(1); }
        if (k === 'oops') { S.mo.set(.1); S.mw.set(.55); lids(0); S.ar.set(0); S.ps.set(1.15); S.ay.set(1); }
        if (k === 'sleep') { S.mo.set(.12); S.mw.set(.55); lids(.92); S.ar.set(0); S.ps.set(1); }
        if (k === 'big') { S.mo.set(2.1); S.mw.set(1.35); lids(0); S.ar.set(0); S.hp.set(1); S.glow.set(.6); }
      }
      pose('smile');

      function m4(m) { gl.uniformMatrix4fv(U.uM, false, new Float32Array(m)); }
      function draw(name, m) { var g = G[name]; m4(m); gl.drawElements(gl.TRIANGLES, g.in, gl.UNSIGNED_SHORT, g.i0 * 2); }
      function armM(sh_, h0, H, root) {
        var tgt = [H.x.x, H.y.x, H.z.x], v0 = sub(h0, sh_), v1 = sub(tgt, sh_);
        var Rq = fromTo(v0, v1), nh = apply(chain(T(sh_[0], sh_[1], sh_[2]), Rq, T(-sh_[0], -sh_[1], -sh_[2])), h0);
        var d = sub(tgt, nh);
        var a = S.as.x;
        return mul(root, chain(T(tgt[0], tgt[1], tgt[2]), Sc(a, a, a), T(-tgt[0], -tgt[1], -tgt[2]), T(d[0], d[1], d[2]), T(sh_[0], sh_[1], sh_[2]), Rq, T(-sh_[0], -sh_[1], -sh_[2])));
      }
      function frame(ts) {
        if (stopped || (attached && !cv.isConnected)) return;
        var now = ts / 1000; if (!t0) t0 = now;
        var dt = Math.min(.033, now - (last || now)); last = now; var tt = now - t0;
        for (var k = 0; k < 2; k++) { for (var s in S) S[s].step(dt / 2); [HN, HP].forEach(function (h) { h.x.step(dt / 2); h.y.step(dt / 2); h.z.step(dt / 2); }); }
        if (!RM) {
          if (tt > nextBlink && !covered) {
            nextBlink = tt + 2.4 + Math.random() * 3.2;
            S.lidL.set(1); S.lidR.set(1); later(function () { S.lidL.set(base_); S.lidR.set(base_); }, 95);
            if (Math.random() < .25) later(function () { S.lidL.set(1); S.lidR.set(1); later(function () { S.lidL.set(base_); S.lidR.set(base_); }, 90); }, 260);
          }
          if (tt > nextSac && !tracking && !asleep) { nextSac = tt + 1.4 + Math.random() * 2.2; S.lx.set((Math.random() - .5) * .5); S.ly.set((Math.random() - .5) * .35); }
        }
        var br = RM ? 0 : Math.sin(tt * 2.1), bob = RM ? 0 : Math.sin(tt * 1.3);
        var sy = S.sy.x + br * .008, sx = 1 + (1 - sy) * .5, jy = S.jy.x * .045 + bob * .012;
        var root = chain(T(S.tx.x * .012, jy, 0), T(0, 1.65, 0), RZ(-S.tilt.x * .012), RY(S.spin.x), Sc(sx, sy, sx), T(0, -1.65, 0));
        var lag = -S.jy.v * .0018 - S.tx.v * .0003;
        var Hm = chain(root, T(0, 2.85, 0), RY(S.lx.x * .42), RX(S.ly.x * .2 + lag), RZ(-(S.tilt.x + S.hr.x) * .011 - S.tx.v * .0008), T(0, -2.85, 0));
        gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(U.uTint, Math.max(0, S.tn.x)); gl.uniform1f(U.uGlow, S.glow.x + (RM ? 0 : .08 * Math.sin(tt * 3)));
        draw('body', root); draw('head', Hm);
        var lc = Math.max(0, Math.min(1, S.lidL.x)), rc = Math.max(0, Math.min(1, S.lidR.x)), hp = Math.max(0, Math.min(1.1, S.hp.x));
        var fx = S.lx.x * .07, fy = -S.ly.x * .045;
        function face(name, sx_, sy_, dy, rot) {
          var c = G[name].c;
          return chain(Hm, T(fx, fy + dy, 0), T(c[0], c[1], c[2]), RZ(rot || 0), Sc(sx_, sy_, 1), T(-c[0], -c[1], -c[2]));
        }
        function dotS(c) { return Math.max(.07, 1 - c * .92) * (1 - hp * .93) * S.ps.x; }
        draw('dotN', face('dotN', S.ps.x, dotS(lc), 0)); draw('dotP', face('dotP', S.ps.x, dotS(rc), 0));
        draw('arcN', face('arcN', 1, 1, -.005 - hp * .17 - lc * .06 + S.ay.x * .06, S.ar.x)); draw('arcP', face('arcP', 1, 1, -.005 - hp * .17 - rc * .06 + S.ay.x * .06, -S.ar.x));
        draw('mouth', face('mouth', S.mw.x, S.mo.x, S.mo.x < 0 ? -.05 : 0));
        var sw = RM ? 0 : Math.sin(tt * 1.7) * .02, cal = covered ? 0 : 1;
        draw('armN', armM(shN, hdN, { x: HN.x, y: { x: HN.y.x + sw * cal }, z: HN.z }, root));
        draw('armP', armM(shP, hdP, { x: HP.x, y: { x: HP.y.x - sw * cal }, z: HP.z }, root));
        raf = requestAnimationFrame(frame);
      }

      function cancelAct() { tok++; timers.forEach(clearTimeout); timers = []; S.sy.set(1); S.jy.set(0); S.hr.set(0); }
      function applyHands() {
        if (!covered) { rest(); S.as.set(1); return; }
        S.as.set(1.45);
        setH(HP, [.44, 3.74, 1.1]);
        setH(HN, peek ? [-.6, 3.98, 1.05] : [-.44, 3.74, 1.1]);
      }
      var api = {
        track: function (input) {
          tracking = true;
          var q = Math.max(0, Math.min(1, input.value.length / 14)), x = -.9 + 1.8 * q;
          S.lx.set(x); S.ly.set(.5); S.tilt.set(x * 3);
          if (!covered) pose('smile');
        },
        idle: function () { tracking = false; S.lx.set(0); S.ly.set(0); S.tilt.set(0); if (!covered) pose('smile'); },
        cover: function (on, withPeek) {
          cancelAct(); covered = !!on; peek = !!withPeek; applyHands();
          if (on) {
            tracking = false; S.tilt.set(0);
            if (peek) { S.lx.set(.25); S.ly.set(.4); pose('smile'); S.lidL.set(.1); S.lidR.set(.1); }
            else { S.lx.set(0); S.ly.set(0); pose('flat'); S.lidL.set(.15); S.lidR.set(.15); }
          } else { pose('smile'); S.lidL.set(0); S.lidR.set(0); }
        },
        sad: function () {
          cancelAct(); var me = tok; tracking = false; if (covered) { covered = false; applyHands(); }
          pose('sad'); S.lx.set(0); S.ly.set(.9); S.sy.set(.96);
          S.tx.v = 420; S.hr.v = -80;
          later(function () { if (me === tok) { S.tx.v = -330; S.hr.v = 70; } }, 170);
          later(function () { if (me === tok) { S.tx.v = 240; S.hr.v = -40; } }, 330);
          later(function () { if (me !== tok) return; S.sy.set(1); pose('smile'); S.ly.set(0); }, 1900);
        },
        happy: function () {
          cancelAct(); var me = tok; tracking = false; if (covered) { covered = false; applyHands(); }
          pose('big'); S.lx.set(0); S.ly.set(-.3);
          S.sy.set(.86);
          later(function () { if (me !== tok) return; S.sy.set(1.1); S.jy.set(-30); S.tilt.set(-4); }, 130);
          later(function () { if (me !== tok) return; S.jy.set(0); S.sy.set(.92); S.tilt.set(3); }, 420);
          later(function () { if (me !== tok) return; S.sy.set(1); S.tilt.set(0); }, 560);
          later(function () { if (me !== tok) return; setH(HN, [-1.35, 3.55, .5]); setH(HP, [1.35, 3.55, .5]); }, 200);
          later(function () { if (me === tok) rest(); }, 1100);
        },
        look: function (x, y) { tracking = true; S.lx.set(x); S.ly.set(y); S.tilt.set(x * 2); },
        release: function () { tracking = false; S.lx.set(0); S.ly.set(0); S.tilt.set(0); },
        tint: function (on) { S.tn.set(on ? 1 : 0); },
        oops: function () {
          cancelAct(); var me = tok; tracking = false; asleep = false; if (covered) { covered = false; applyHands(); }
          pose('oops'); api.tint(true); S.lx.set(0); S.ly.set(0);
          [[0, 9], [170, -9], [330, 7], [480, -5], [620, 3]].forEach(function (a) { later(function () { if (me === tok) S.lx.v = a[1]; }, a[0]); });
          later(function () { if (me !== tok) return; api.tint(false); pose('smile'); }, 1900);
        },
        nod: function () { if (!covered) S.ly.v = 5; },
        wave: function () {
          if (covered) return; cancelAct(); var me = tok; asleep = false; pose('smile'); S.as.set(1); setH(HP, [1.3, 3.55, .75]);
          for (var i = 0; i < 6; i++) (function (i) { later(function () { if (me !== tok) return; setH(HP, [i % 2 ? 1.45 : 1.15, i % 2 ? 3.4 : 3.7, .75]); }, 350 + i * 210); })(i);
          later(function () { if (me === tok) rest(); }, 1900);
        },
        laugh: function () {
          if (covered) return; cancelAct(); var me = tok; tracking = false; asleep = false; pose('big'); S.ly.set(-.2);
          for (var i = 0; i < 8; i++) (function (i) { later(function () { if (me !== tok) return; S.sy.set(i % 2 ? 1.04 : .93); S.tilt.set(i % 2 ? 3 : -3); }, i * 120); })(i);
          later(function () { if (me !== tok) return; S.sy.set(1); S.tilt.set(0); pose('smile'); S.ly.set(0); }, 1300);
        },
        spin: function () {
          if (covered) return; cancelAct(); var me = tok; asleep = false; pose('big'); S.spin.set(Math.PI * 2); S.jy.set(-14);
          later(function () { if (me === tok) S.jy.set(0); }, 300);
          later(function () { S.spin.x = 0; S.spin.t = 0; S.spin.v = 0; if (me === tok) pose('smile'); }, 1000);
        },
        sleep: function (on) {
          if (covered) return; asleep = !!on;
          if (on) { cancelAct(); tracking = false; pose('sleep'); S.ly.set(.7); S.lx.set(0); }
          else { pose('smile'); S.ly.set(0); S.lidL.set(0); S.lidR.set(0); }
        },
        mood: function (l) {
          if (!covered) return;
          if (l < 0) pose('flat'); else if (l <= 1) { S.mo.set(-.3); S.mw.set(.8); } else if (l === 2) { S.mo.set(.6); S.mw.set(.9); } else if (l === 3) { S.mo.set(1); S.mw.set(1); } else { S.mo.set(1.8); S.mw.set(1.2); }
        },
        stop: function () { stopped = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); },
        show: function (cb) { attached = true; box.appendChild(cv); requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(cb, 30); }); }); },
        _gl: gl
      };
      api.sad = api.oops;
      raf = requestAnimationFrame(frame);
      return api;
    });
  };
})();
