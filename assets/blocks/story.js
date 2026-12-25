// Energy-to-compute story (home): one scroll-driven camera from the map to the stack and the black hole.
/* "Map to stack" (preview): one continuous camera, driven by scroll.
   1. The contour map, with the chosen site glowing.
   2. The camera dives into the marker until the site plan fills the view from straight above.
   3. The camera tilts from straight down to the stack view while the plan lifts apart: the ground stays,
      the generator yard rises off it in the same place it had on the plan; the hall stays on the ground and fades
      to its dashed footprint (nothing rises and vanishes).
   4. One layer per piece of scroll: power rises into a full layer, then the AI hall, the racks and cooling, and the tenant's servers
      drop in from above, one after the other. Each lands, lights up, and then its name draws in. The black hole forms on top.
   5. THE LAST STEP (merged with "What we deliver", job 203): a line of light slides in between what the visitor brings and what
      we deliver, and the four answers move it. Then the step holds still.
   The plan and the stack are the same 3D drawing (an orthographic camera whose pitch goes from 90 to about 20
   degrees), so the handoff is one camera move, not a swap of pictures. Redraws on scroll, resize and the theme toggle;
   the ambient dust and the black hole animate gently while on screen (never with reduced motion). */
(function () {
  "use strict";
  var sec = document.querySelector(".ps-alt[data-own]");
  if (!sec) return;
  var track = sec.querySelector(".mz-track"), art = sec.querySelector(".mz-art");
  var canvas = art && art.querySelector(".cb-scene");
  if (!track || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  // where canvas blur does not work (see acCanBlur) the soft glow passes are skipped, not drawn hard
  var BLUR = acCanBlur;
  var fx = art.querySelector(".cb-fx"), fctx = fx && fx.getContext && fx.getContext("2d");
  // Phones draw every line of the story finer (map and stack): a line width set anywhere on this
  // canvas is scaled down while the section is phone-sized. (The black hole sets its own widths.)
  var PHONE_LW = 0.6;
  function finer(c) {
    var d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "lineWidth");
    if (!d || !d.set) return;
    Object.defineProperty(c, "lineWidth", { configurable: true,
      get: function () { return d.get.call(this) / (phone ? PHONE_LW : 1); },
      set: function (v) { d.set.call(this, v * (phone ? PHONE_LW : 1)); } });
    // a thinner line gives off less light, so each line is drawn that much stronger: finer, not darker
    var stroke = c.stroke;
    c.stroke = function () {
      if (!phone || this.filter && this.filter !== "none") return stroke.apply(this, arguments);
      var a = this.globalAlpha; this.globalAlpha = Math.min(1, a / PHONE_LW);
      stroke.apply(this, arguments); this.globalAlpha = a;
    };
    return c;
  }
  finer(ctx);
  var ctx2 = ctx; // the canvas itself; on phones ctx is the pen (makePen)
  // A second canvas, made only once a layer is tapped: a layer above the tapped one is drawn on it, whole, and then laid over the picture nearly clear.
  var gctx = null;
  function clearSheet(y0, y1) {
    if (!gctx) gctx = finer(document.createElement("canvas").getContext("2d"));
    var g = gctx.canvas; if (g.width !== canvas.width || g.height !== canvas.height) { g.width = canvas.width; g.height = canvas.height; }
    gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.clearRect(0, y0, g.width, y1 - y0); gctx.lineCap = gctx.lineJoin = "round";
    return gctx;
  }
  var slides = sec.querySelectorAll(".mz-slide");
  var ticks = sec.querySelectorAll(".mz-rail li");
  var lastS = sec.querySelector(".st-last"), textBox = sec.querySelector(".mz-text"), names = sec.querySelector(".st-names"), split = sec.querySelector(".st-split");
  var picks = [].slice.call(sec.querySelectorAll(".st-pick input")), holdEl = sec.querySelector(".st-hold"), anchor = document.getElementById("deliver");
  var nameEls = []; [].forEach.call(names.children, function (li) { nameEls[+li.getAttribute("data-k")] = li; });
  // each name is a button in the last step: it opens its layer (openLayer). Without the script it stays a plain list.
  var hint = art.querySelector(".st-hint"), stage = sec.querySelector(".mz-stage"), nameBtns = nameEls.map(function (li, k) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false"); if (hint) b.setAttribute("aria-describedby", hint.id);
    while (li.firstChild) b.appendChild(li.firstChild);
    li.appendChild(b); b.addEventListener("click", function () { openLayer(k); });
    return b;
  });
  // Nothing moves and nothing is pinned with reduced motion, and in windows too low for the stack beside or under its text (a phone on its side): there the
  // section gets .st-flat (story.css), the same plain layout.
  var LOW = "(max-height: 519.98px), (min-width: 600px) and (max-width: 899.98px) and (max-height: 639.98px)", mq = window.matchMedia ? function (q) { return window.matchMedia(q); } : function () { return { matches: false }; };
  var low = mq(LOW), calm = mq("(prefers-reduced-motion: reduce)"), touch = mq("(hover: none)"), reduce = { matches: false }, isLow = false, lowW = 0, turnT = 0;
  // true when the layout has changed. A phone's address bar changes the height while scrolling, so on a touch screen only a new width (a turn) switches it
  // (within a second of it: Safari's media queries still give the old answer in the resize event, their own change event comes just after).
  function flatten() {
    var was = reduce.matches, flat0 = isLow, w = window.innerWidth;
    if (w !== lowW) { lowW = w; turnT = Date.now(); }
    if (!touch.matches || Date.now() - turnT < 1000) isLow = low.matches;
    reduce.matches = calm.matches || isLow; sec.classList.toggle("st-flat", isLow);
    return was !== reduce.matches || flat0 !== isLow;
  }
  flatten();
  var dustC = sec.querySelector(".cb-dust"), dctx = dustC && dustC.getContext && dustC.getContext("2d");
  // Theme: the section follows the site's black/white toggle (data-theme on <html>, 'ac-theme' on document).
  var light, BG, BGC, INKC, GLK, LKA;
  function readTheme() {
    light = document.documentElement.getAttribute("data-theme") === "light";
    BG = light ? "#ffffff" : "#050506"; BGC = light ? "255,255,255" : "5,5,6";
    INKC = light ? "11,12,14" : "236,238,241";
    GLK = light ? 0.4 : 1; // glows become a soft dark halo on white
    LKA = light ? 1.3 : 1; // dark lines on white read lighter than light lines on black: lift the faint ones
  }
  readTheme();

  /* ---------- helpers ---------- */
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sstep(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function smooth(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function smoother(t) { t = c01(t); return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function P(x, y) { return { x: x, y: y }; }
  function catmull(pts, per) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      for (var j = 0; j < per; j++) {
        var t = j / per, t2 = t * t, t3 = t2 * t;
        out.push(P(
          0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        ));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function spline(arr, per) { var pts = []; for (var i = 0; i < arr.length; i += 2) pts.push(P(arr[i], arr[i + 1])); return catmull(pts, per || 24); }
  function polyLen(poly) { var L = [0]; for (var i = 1; i < poly.length; i++) L.push(L[i - 1] + Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y)); return L; }
  function pointAt(poly, L, t) {
    var d = clamp(t, 0, 1) * L[L.length - 1], i = 1;
    while (i < L.length - 1 && L[i] < d) i++;
    var seg = L[i] - L[i - 1] || 1, u = (d - L[i - 1]) / seg;
    return P(lerp(poly[i - 1].x, poly[i].x, u), lerp(poly[i - 1].y, poly[i].y, u));
  }
  function dirAt(poly, L, t) { var a = pointAt(poly, L, t - 0.003), b = pointAt(poly, L, t + 0.003), l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return P((b.x - a.x) / l, (b.y - a.y) / l); }
  function feature(poly) { return { p: poly, L: polyLen(poly) }; }
  function mapPoly(poly, A, S) { return poly.map(function (p) { return P(500 + (p.x - A.x) * S, 500 + (p.y - A.y) * S); }); }
  function yAt(poly, x) {
    for (var i = 1; i < poly.length; i++) if ((poly[i].x - x) * (poly[i - 1].x - x) <= 0) {
      var u = (x - poly[i - 1].x) / ((poly[i].x - poly[i - 1].x) || 1);
      return lerp(poly[i - 1].y, poly[i].y, u);
    }
    return poly[poly.length - 1].y;
  }

  /* =====================================================================
     THE MAP (level 0, from the map preview). The site plan sits inside it at A1, 10x closer.
     ===================================================================== */
  var A1 = P(560, 480), S1 = 10;
  var hills = [];
  for (var h0 = 0; h0 < 18; h0++) hills.push({ x: -600 + rnd() * 2200, y: -600 + rnd() * 2200, s: 70 + rnd() * 260, a: (rnd() < 0.35 ? -0.6 : 1) * (0.25 + rnd() * 0.7) });
  var spanOf = null, spanIs = null;
  function spans(vals, n, m) { // the lowest and highest value in each row of cells
    if (spanOf === vals) return spanIs; spanOf = vals; spanIs = new Float64Array(2 * m);
    for (var j = 0; j < m; j++) { var lo = 1e9, hi = -1e9; for (var i = j * (n + 1); i < (j + 2) * (n + 1); i++) { if (vals[i] < lo) lo = vals[i]; if (vals[i] > hi) hi = vals[i]; } spanIs[2 * j] = lo; spanIs[2 * j + 1] = hi; }
    return spanIs;
  }
  // Marching squares over a grid of field values; calls out(a, b, level) for every segment.
  function march(vals, n, m, X, Y, th, out) {
    for (var cj = 0, rows = spans(vals, n, m); cj < m; cj++) if (rows[2 * cj] <= th && rows[2 * cj + 1] > th) for (var ci = 0; ci < n; ci++) { // (a row that lies wholly above or below has no line)
      var a = vals[cj * (n + 1) + ci], b = vals[cj * (n + 1) + ci + 1], c = vals[(cj + 1) * (n + 1) + ci + 1], d = vals[(cj + 1) * (n + 1) + ci];
      var code = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (d > th ? 1 : 0);
      if (code === 0 || code === 15) continue;
      var x0 = X(ci), x1 = X(ci + 1), y0 = Y(cj), y1 = Y(cj + 1);
      var top = P(lerp(x0, x1, (th - a) / (b - a)), y0), right = P(x1, lerp(y0, y1, (th - b) / (c - b)));
      var bottom = P(lerp(x0, x1, (th - d) / (c - d)), y1), left = P(x0, lerp(y0, y1, (th - a) / (d - a)));
      var segs;
      switch (code) {
        case 1: case 14: segs = [left, bottom]; break;
        case 2: case 13: segs = [bottom, right]; break;
        case 3: case 12: segs = [left, right]; break;
        case 4: case 11: segs = [top, right]; break;
        case 5: segs = [left, top, bottom, right]; break;
        case 6: case 9: segs = [top, bottom]; break;
        case 7: case 8: segs = [left, top]; break;
        case 10: segs = [left, bottom, top, right]; break;
      }
      for (var s = 0; s < segs.length; s += 2) out(segs[s], segs[s + 1]);
    }
  }
  // the land's height at every crossing of a grid (what belongs to a column or a row is worked out once); also keeps the lowest and highest value
  var lowest, highest;
  function fieldGrid(x0, y0, step, n, m) {
    var vals = new Float32Array((n + 1) * (m + 1)), ex = [], i, j, h, x, y; lowest = 1e9; highest = -1e9;
    var each = function (n, o, f) { var a = new Float64Array(n + 1); for (var i = 0; i <= n; i++) a[i] = f(o + i * step); return a; };
    hills.forEach(function (g) { ex.push(each(n, x0, function (x) { return Math.exp(-(x - g.x) * (x - g.x) / (2 * g.s * g.s)); })); });
    var s1 = each(n, x0, function (x) { return 0.2 * Math.sin(x * 0.0042 + 1.3); });
    for (j = 0; j <= m; j++) {
      y = y0 + j * step; var c1 = Math.cos(y * 0.0036 - 0.7), ey = hills.map(function (g) { return g.a * Math.exp(-(y - g.y) * (y - g.y) / (2 * g.s * g.s)); });
      for (i = 0; i <= n; i++) {
        x = x0 + i * step; var v = s1[i] * c1 + 0.08 * Math.sin((x + y) * 0.0072) + 0.05 * Math.sin(x * 0.013 - y * 0.009);
        for (h = 0; h < 18; h++) v += ex[h][i] * ey[h];
        vals[j * (n + 1) + i] = v; if (v < lowest) lowest = v; if (v > highest) highest = v;
      }
    }
    return vals;
  }
  var contours = [], fLo = 0, fHi = 0, cVals = null, CX = -900, CS = 14, CN = 208;
  function buildField() { cVals = fieldGrid(CX, CX, CS, CN, CN); fLo = lowest; fHi = highest; for (var l = 1; l < 30; l++) contours.push({ major: l % 5 === 0, th: fLo + (fHi - fLo) * l / 30 }); }
  function buildContours() {
    contours.forEach(function (c) {
      var p = c.path = new Path2D(), at = function (i) { return CX + i * CS; };
      march(cVals, CN, CN, at, at, c.th, function (a, b) { p.moveTo(a.x, a.y); p.lineTo(b.x, b.y); });
    });
  }
  // the same lines for the pen, each traced from end to end (every line crosses the grid's edges one after the other)
  function traceContours(from, to) {
    var n = CN, N = n + 1, Q = N * N, link = new Int32Array(4 * Q).fill(-1), V = cVals, l, i, j, k, e;
    var rows = spans(V, n, n), cell = function (v, up) { return Math.max(0, Math.min(n, Math.floor((v - CX) / CS) + up)); }, i0 = cell(mapPart[0], 0), i1 = cell(mapPart[2], 1), j0 = cell(mapPart[1], 0), j1 = cell(mapPart[3], 1);
    for (l = from; l < to; l++) {
      var th = contours[l].th, met = [], lines = contours[l].pen = new PenPath(), tie = function (a, b) { link[2 * a] < 0 ? (link[2 * a] = b, met.push(a)) : link[2 * a + 1] = b; link[2 * b] < 0 ? (link[2 * b] = a, met.push(b)) : link[2 * b + 1] = a; };
      for (j = j0; j < j1; j++) if (rows[2 * j] <= th && rows[2 * j + 1] > th) for (i = i0; i < i1; i++) {
        k = j * N + i; var code = (V[k] > th ? 8 : 0) | (V[k + 1] > th ? 4 : 0) | (V[k + N + 1] > th ? 2 : 0) | (V[k + N] > th ? 1 : 0); if (code === 0 || code === 15) continue;
        var top = k, bottom = k + N, left = Q + k, right = Q + k + 1; // an edge of the grid: along a row, or (from Q on) down a column
        if (code > 7) code = 15 - code; // the mirrored cases; the two crossed ones (5, 10) are told apart below
        if (code === 1) tie(left, bottom); else if (code === 2) tie(bottom, right); else if (code === 3) tie(left, right); else if (code === 4) tie(top, right); else if (code === 6) tie(top, bottom); else if (code === 7) tie(left, top);
        else if (V[k] > th) { tie(left, bottom); tie(top, right); } else { tie(left, top); tie(bottom, right); }
      }
      var spot = function (e, out) { var a = e % Q, i = a % N, j = (a - i) / N, x = CX + i * CS, y = CX + j * CS, b = a + (e < Q ? 1 : N), u = (th - V[a]) / (V[b] - V[a]); if (e < Q) out.push(lerp(x, x + CS, u), y); else out.push(x, lerp(y, y + CS, u)); };
      var walk = function (e0) {
        var out = [], e = e0, was = -1, next; for (;;) { spot(e, out); next = link[2 * e] === was ? link[2 * e + 1] : link[2 * e]; was = e; link[2 * e] = -2; if (next < 0) return lines.run(out); if (next === e0) return lines.run(out, true); e = next; }
      };
      [1, 0].forEach(function (ends) { for (k = 0; k < met.length; k++) { e = met[k]; if (link[2 * e] >= 0 && (!ends || link[2 * e + 1] < 0)) walk(e); } });
      for (k = 0; k < met.length; k++) link[2 * met[k]] = link[2 * met[k] + 1] = -1;
      lines.packed();
    }
  }
  var grid = {}, gridTicks = {};
  function drawGrid(grid, gridTicks) {
    for (var g0 = -1000; g0 <= 2000; g0 += 125) {
      grid.moveTo(g0, -1000); grid.lineTo(g0, 2000); grid.moveTo(-1000, g0); grid.lineTo(2000, g0);
      for (var tk = -1000; tk <= 2000; tk += 25) {
        var big = tk % 125 === 0 ? 7 : 3;
        gridTicks.moveTo(g0 - big, tk); gridTicks.lineTo(g0 + big, tk); gridTicks.moveTo(tk, g0 - big); gridTicks.lineTo(tk, g0 + big);
      }
    }
  }
  var pipeMain = feature(spline([-800, 700, -300, 615, 140, 560, 360, 500, 560, 452, 790, 425, 1020, 330, 1320, 300, 1900, 170], 60));
  var pipeB = feature(spline([-800, 120, -250, 200, 150, 250, 420, 360, 540, 450], 50));
  var pipeC = feature(spline([600, 1900, 760, 1300, 860, 950, 930, 640, 1020, 330], 50));
  var pipes = [pipeMain, pipeB, pipeC];
  var river = feature(spline([-800, 920, -420, 830, -120, 900, 140, 770, 330, 800, 470, 690, 700, 730, 900, 640, 1100, 720, 1400, 610, 1900, 660], 30));
  var creeks = [
    feature(spline([330, 800, 290, 980, 380, 1180, 300, 1500], 24)), feature(spline([700, 730, 770, 900, 700, 1100, 760, 1400], 24)),
    feature(spline([-120, 900, -160, 660, -60, 470, -140, 260], 24)), feature(spline([1100, 720, 1180, 860, 1130, 1050], 24))
  ];
  var roads0 = [
    feature(spline([-800, 400, -250, 470, 200, 520, 520, 545, 820, 570, 1200, 520, 1900, 560], 30)),
    feature(spline([260, -800, 220, -100, 300, 250, 230, 520, 260, 900, 180, 1700], 30)),
    feature(spline([1500, -600, 1250, 0, 1150, 400, 1240, 800, 1200, 1700], 30))
  ];
  var track0 = feature(spline([880, -600, 870, 100, 980, 320, 1010, 520, 1100, 720], 20));
  var rail = feature(spline([-800, -40, -100, 40, 500, 110, 1000, 190, 1900, 260], 40));
  var railTies = {};
  function drawTies(railTies) {
    for (var rt = 0; rt <= 1; rt += 7 / rail.L[rail.L.length - 1]) {
      var rp = pointAt(rail.p, rail.L, rt), rd = dirAt(rail.p, rail.L, rt);
      railTies.moveTo(rp.x - rd.y * 4, rp.y + rd.x * 4); railTies.lineTo(rp.x + rd.y * 4, rp.y - rd.x * 4);
    }
  }
  var valves0 = [];
  pipes.forEach(function (f, fi) {
    [0.18, 0.37, 0.62, 0.83].forEach(function (t) {
      var p = pointAt(f.p, f.L, t + fi * 0.03);
      if (Math.hypot(p.x - A1.x, p.y - A1.y) > 90) valves0.push({ p: p, d: dirAt(f.p, f.L, t + fi * 0.03) });
    });
  });
  var wells = [];
  (function placeWells() {
    var tries = 0;
    while (wells.length < 38 && tries++ < 600) {
      var w = P(-350 + rnd() * 1700, -350 + rnd() * 1700);
      if (Math.hypot(w.x - A1.x, w.y - A1.y) < 80) continue;
      if (wells.some(function (o) { return Math.hypot(o.x - w.x, o.y - w.y) < 40; })) continue;
      var best = null, bd = 1e9;
      pipes.forEach(function (f) { f.p.forEach(function (q) { var d = Math.hypot(q.x - w.x, q.y - w.y); if (d < bd) { bd = d; best = q; } }); });
      w.kind = rnd() < 0.18 ? 2 : rnd() < 0.4 ? 1 : 0;
      if (bd < 140 && w.kind !== 2) { w.lx = best.x; w.ly = best.y; }
      wells.push(w);
    }
  })();

  /* ---------- map drawing (level units, line widths in screen px) ---------- */
  var K = 1, W = 0, H = 0, CW = 1, CH = 1, dpr = 1, phone = false, U = 1, awake = !("IntersectionObserver" in window); // CW, CH: the picture in the screen's own points; awake: the section has come near (phones)
  function setT(t) { K = t.k; ctx.setTransform(t.k * dpr, 0, 0, t.k * dpr, t.ox * dpr, t.oy * dpr); }
  function lw(px) { ctx.lineWidth = px / K; }
  // Alphas are rounded to 3 places: a tiny value prints as "2e-7", which Safari rejects as a colour and then keeps
  // the last one (often opaque white), so the drawing turns into white blobs after scrolling back up.
  function ink(a) { var s = "rgba(" + INKC + "," + Math.min(1, Math.max(0, a * LKA)).toFixed(3) + ")"; ctx.strokeStyle = s; ctx.fillStyle = s; }
  function glow(b, a) { if (acNoShadow) return; ctx.shadowColor = "rgba(" + INKC + "," + Math.min(1, Math.max(0, (a == null ? 0.8 : a) * GLK)).toFixed(3) + ")"; ctx.shadowBlur = b * dpr; }
  function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = "transparent"; }
  function dash(on, off) { ctx.setLineDash(on ? [on / K, off / K] : []); }
  function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill ? ctx.fill() : ctx.stroke(); }
  function dot(x, y, px) { circle(x, y, px / K, true); }
  function line(pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); }
  function poly2(p, upto) {
    if (pen) { ctx.stroke(p.pen, upto == null ? 0 : Math.max(2, Math.floor(upto))); return; } // (the first point is there twice: as many pieces as points)
    var n = upto == null ? p.length : Math.max(2, Math.floor(upto));
    ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
    for (var i = 1; i < n && i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
    ctx.stroke();
  }
  function bowtie(x, y, dx, dy, s) {
    var nx = -dy, ny = dx;
    ctx.beginPath();
    ctx.moveTo(x - dx * s + nx * s, y - dy * s + ny * s); ctx.lineTo(x + dx * s - nx * s, y + dy * s - ny * s);
    ctx.lineTo(x + dx * s + nx * s, y + dy * s + ny * s); ctx.lineTo(x - dx * s - nx * s, y - dy * s - ny * s); ctx.closePath();
    ctx.fillStyle = BG;
    if (pen) { ctx.beginPath(); [1, -1].forEach(function (e) { ctx.moveTo(x, y); ctx.lineTo(x + e * (dx * s - nx * s), y + e * (dy * s - ny * s)); ctx.lineTo(x + e * (dx * s + nx * s), y + e * (dy * s + ny * s)); ctx.closePath(); }); } // its two halves
    ctx.fill(); ctx.stroke();
  }
  function road2(p, unitsWide, a) {
    ink(a); ctx.lineWidth = unitsWide; poly2(p);
    ctx.strokeStyle = BG; ctx.lineWidth = Math.max(unitsWide - 2.2 / K, unitsWide * 0.5); poly2(p);
  }
  function ours(o) { return pen ? o.pen : o.path; }
  function drawMap(al, p) {
    var draw = sstep(0.0, 0.035, p);
    ctx.globalAlpha = al * (0.4 + 0.6 * sstep(0, 0.04, p));
    ink(0.05); lw(0.8); ctx.stroke(ours(grid));
    ink(0.13); lw(0.8); ctx.stroke(ours(gridTicks));
    for (var i = 0; i < contours.length; i++) { ink(contours[i].major ? 0.26 : 0.1); lw(contours[i].major ? 1 : 0.7); ctx.stroke(ours(contours[i])); }
    ink(0.5); lw(1.6); poly2(river.p);
    ink(0.32); lw(0.9); creeks.forEach(function (c) { poly2(c.p); });
    roads0.forEach(function (r) { road2(r.p, 4.5 / K, 0.42); });
    ink(0.3); lw(0.9); dash(5, 4); poly2(track0.p); dash();
    ink(0.45); lw(1); poly2(rail.p); ink(0.35); lw(0.8); ctx.stroke(ours(railTies));
    ctx.globalAlpha = al;
    ink(0.62); lw(1); dash(10, 3); poly2(pipeB.p, pipeB.p.length * draw); poly2(pipeC.p, pipeC.p.length * draw); dash();
    glow(10, 0.7); ink(0.92); lw(1.5); poly2(pipeMain.p, pipeMain.p.length * draw); noGlow();
    ink(0.8); lw(0.9);
    valves0.forEach(function (v) { bowtie(v.p.x, v.p.y, v.d.x, v.d.y, 4.5); });
    wells.forEach(function (w, i) {
      var a = sstep((i % 10) * 0.002, 0.02 + (i % 10) * 0.002, p);
      if (a <= 0) return;
      ctx.globalAlpha = al * a;
      if (w.lx != null) { ink(0.35); lw(0.7); dash(2, 3); line([w.lx, w.ly, w.x, w.y]); dash(); }
      ink(0.85); lw(1); circle(w.x, w.y, 4);
      if (w.kind === 0) dot(w.x, w.y, 1.3);
      else if (w.kind === 1) line([w.x - 7, w.y, w.x - 4, w.y, w.x + 4, w.y, w.x + 7, w.y, w.x, w.y - 7, w.x, w.y - 4, w.x, w.y + 4, w.x, w.y + 7]);
      else line([w.x - 3, w.y + 3, w.x + 3, w.y - 3]);
    });
    // the chosen site: its parcel (exactly the plan's fence) and a glowing marker
    var m = sstep(0.012, 0.035, p);
    ctx.globalAlpha = al * m;
    ink(0.45); lw(0.9); dash(3, 3); ctx.strokeRect(A1.x - 37, A1.y - 19, 74, 51); dash();
    glow(18, 1); ink(1); lw(1.5); circle(A1.x, A1.y, 7); dot(A1.x, A1.y, 2.6); noGlow();
    var ph = (p * 14) % 1;
    ink(0.55 * (1 - ph)); lw(1); circle(A1.x, A1.y, 7 + ph * 18);
    ctx.globalAlpha = 1;
  }

  /* =====================================================================
     THE SITE IN 3D. World units: x right, z down the plan (south), y up.
     Plan coordinates (the map preview's 0..1000 site plan) map to the ground as
     x = (u - 500) / 400, z = (v - 530) / 400. The ground plate is x in [-1, 1], z in [-0.8, 0.8].
     ===================================================================== */
  var ZP = 0.8, G = 0.72, HOLE_LIFT = 0.12, SYM = 0.62;
  function QX(u) { return (u - 500) / 400; }
  function QZ(v) { return (v - 530) / 400; }
  function Q(u, v, y) { return [QX(u), y || 0, QZ(v)]; }
  function D(n) { return n / 400; }

  var cam = { s: 1, ox: 0, oy: 0, sp: 1, cp: 0, sF: 0, cF: 1, mid: 0 };
  var LT = { k: 1, ax: 0, az: 0, px: 0, pz: 0, Y: 0 };
  function pj(x, y, z) {
    var X = LT.ax + LT.k * (x - LT.px), Z = LT.az + LT.k * (z - LT.pz), Hh = LT.Y + LT.k * y;
    var c = X * cam.cF - Z * cam.sF, d = X * cam.sF + Z * cam.cF;
    return [cam.ox + c * cam.s, cam.oy - (Hh - cam.mid) * cam.s * cam.cp + d * cam.s * cam.sp];
  }
  function pl(pts, close) {
    if (pen) { pen.pl(pts, close); return; }
    for (var i = 0; i < pts.length; i++) { var q = pj(pts[i][0], pts[i][1], pts[i][2]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
    if (close) ctx.closePath();
  }

  // ---------- geometry helpers ----------
  function ring(cx, cy, cz, r, n, plane) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2, c = r * Math.cos(a), s = r * Math.sin(a);
      out.push(plane === "xz" ? [cx + c, cy, cz + s] : plane === "zy" ? [cx, cy + s, cz + c] : [cx + c, cy + s, cz]);
    }
    return out;
  }
  function box(b, o) { o = o || {}; o.t = "box"; o.b = b; return o; }
  function lines(ls, o) { o = o || {}; o.t = "lines"; o.lines = ls; return o; }
  // A moving part: path(o) traces it at the current time NOW (seconds); dots(o, a) adds lights.
  var NOW = 0, CK = 0; // CK: the floor being drawn
  function part(at, path, o) { o = o || {}; o.t = "part"; o.at = at; o.path = path; return o; }
  // Fan blades turning inside a ring on a flat top (x, z centre, height y, radius r).
  function fan(x, y, z, r, sp, o) {
    var ph = Math.random() * 6.2832;
    o = part([x, z], function () {
      var a0 = ph + (CK > 1 ? CLK[CK] : NOW) * sp; // (a layer's fans start when the light reaches it)
      if (pen) { pen.blades(x, y, z, r, ph, sp); return; }
      for (var i = 0; i < 4; i++) {
        var a = a0 + i * 1.5708, b = a + 0.5;
        pl([[x, y, z], [x + r * 0.85 * Math.cos(a), y, z + r * 0.85 * Math.sin(a)], [x + r * 0.7 * Math.cos(b), y, z + r * 0.7 * Math.sin(b)], [x, y, z]]);
      }
    }, o); o.fan = true; return o;
  }
  function cyl(x, z, r, y0, y1, o) { o = o || {}; o.t = "cyl"; o.c = [x, z]; o.r = r; o.y0 = y0; o.y1 = y1; return o; }
  function offset(pts, w) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
      out.push([pts[i][0] - dz / l * w, pts[i][1], pts[i][2] + dx / l * w]);
    }
    return out;
  }
  function ladder(p0, p1, y, w, post) {
    var ls = [], c = [[p0[0], y, p0[1]], [p1[0], y, p1[1]]];
    var r1 = offset(c, w), r2 = offset(c, -w);
    ls.push(r1, r2);
    var L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(2, Math.round(L / (w * 3.4)));
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = [lerp(r1[0][0], r1[1][0], t), y, lerp(r1[0][2], r1[1][2], t)], b = [lerp(r2[0][0], r2[1][0], t), y, lerp(r2[0][2], r2[1][2], t)];
      ls.push([a, b]);
      if (post && i % post === 0) { var m = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]; ls.push([[m[0], y, m[2]], m]); }
    }
    return ls;
  }
  function rectPts(u, v, w, h, y) { return [Q(u, v, y), Q(u + w, v, y), Q(u + w, v + h, y), Q(u, v + h, y)]; }
  function boxQ(u0, v0, u1, v1, y0, y1, o) { return box([QX(u0), QX(u1), y0, y1, QZ(v0), QZ(v1)], o); }
  // Apply a point map to a list of items (boxes are re-sorted per axis, radii scaled by kr).
  function mapItems(list, f, kr) {
    return list.map(function (o) {
      if (o.b) {
        var a = f([o.b[0], o.b[2], o.b[4]]), c = f([o.b[1], o.b[3], o.b[5]]);
        o.b = [Math.min(a[0], c[0]), Math.max(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[2], c[2])];
      }
      if (o.c) { var q0 = f([o.c[0], o.y0, o.c[1]]), q1 = f([o.c[0], o.y1, o.c[1]]); o.c = [q0[0], q0[2]]; o.y0 = q0[1]; o.y1 = q1[1]; o.r *= kr; }
      if (o.lines) o.lines = o.lines.map(function (l) { return l.map(f); });
      if (o.extra) o.extra = o.extra.map(function (l) { return l.map(f); });
      if (o.at) { var t = f([o.at[0], 0, o.at[1]]); o.at = [t[0], t[2]]; }
      return o;
    });
  }
  function fence(runs, hgt, gap) {
    var ls = [];
    runs.forEach(function (r, run) {
      var a = Q(r[0], r[1]), b = Q(r[2], r[3]), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / gap));
      ls.push([[a[0], hgt, a[2]], [b[0], hgt, b[2]]], [[a[0], hgt * 0.5, a[2]], [b[0], hgt * 0.5, b[2]]]); ls[ls.length - 1].low = hgt * 0.5; // (low: for the pen)
      for (var i = 0; i <= n; i++) { var x = lerp(a[0], b[0], i / n), z = lerp(a[2], b[2], i / n); ls.push([[x, 0, z], [x, hgt, z]]); ls[ls.length - 1].low = hgt; if (run && !i) ls[ls.length - 1].twice = true; } // (the post at the corner stands there already)
    });
    return ls;
  }
  function bow(u, v, dx, dy, s) { // a flat valve symbol
    var nx = -dy, ny = dx;
    return [[Q(u - dx * s + nx * s, v - dy * s + ny * s), Q(u + dx * s - nx * s, v + dy * s - ny * s), Q(u + dx * s + nx * s, v + dy * s + ny * s), Q(u - dx * s - nx * s, v - dy * s - ny * s), Q(u - dx * s + nx * s, v - dy * s + ny * s)]];
  }
  function clipRuns(pl1) { // keep the parts of a plan polyline that lie on the plate
    var runs = [], cur = [];
    pl1.forEach(function (p) {
      var x = QX(p.x), z = QZ(p.y);
      if (Math.abs(x) <= 1 && Math.abs(z) <= ZP) cur.push([x, 0, z]);
      else { if (cur.length > 1) runs.push(cur); cur = []; }
    });
    if (cur.length > 1) runs.push(cur);
    return runs;
  }

  /* ---------- GROUND: the site plan itself (plan positions, unscaled) ---------- */
  var pipe1 = mapPoly(pipeMain.p, A1, S1), pipeB1 = mapPoly(pipeB.p, A1, S1);
  var salesY = yAt(pipe1, 480);
  var gens = [340, 382, 424, 466, 508];
  var gasPlan = [P(222, 412), P(222, 380), P(420, 380), P(420, 406), P(445, 420), P(470, 420), P(545, 420), P(545, 357), P(560, 357)];
  var gasPath = feature(gasPlan), powerPath = feature([P(690, 357), P(690, 400), P(735, 400), P(755, 470), P(755, 620)]);

  // Local contours: the map's own terrain around the site, four times finer (every fourth line is a map line).
  var cMinor = [], cMid = [], cMajor = [];
  function localContours() {
    var n = 160, m = 128, st = 2 / n, vals = fieldGrid(A1.x - 40, A1.y + 3 - ZP * 40, st * 40, n, m), stepL = (fHi - fLo) / 120, l0 = Math.ceil((lowest - fLo) / stepL), l1 = Math.floor((highest - fLo) / stepL), half = (l0 + l1) >> 1;
    parts.unshift(function () { some(l0, half); }, function () { some(half + 1, l1); }); // the lines themselves in two parts
    function some(from, to) { for (var l = from; l <= to; l++) {
      var bucket = l % 20 === 0 ? cMajor : l % 4 === 0 ? cMid : cMinor;
      march(vals, n, m, function (i) { return -1 + i * st; }, function (j) { return -ZP + j * st; }, fLo + l * stepL, function (a, b) {
        var mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2, u = 500 + mx * 400, v = 530 + mz * 400;
        if (u > 118 && u < 882 && v > 278 && v < 812) return; // graded inside the fence
        if (Math.abs(u - 475) < 24 && v > 790) return; // access road
        bucket.push([[a.x, 0, a.y], [b.x, 0, b.y]]);
      });
    } }
  }
  // These lines take a phone a tenth of a second and are not seen while the page opens: there they wait for a quiet moment, one part at a time.
  var parts = [buildField, localContours], penHas = 0; // penHas: how many of its six parts of the map the pen has
  // The part of the map a phone's picture can show (in the map's units, with room for the camera's way to the site): only its lines are worked out for the pen.
  var mapPart = null;
  function mapSeen() {
    var PD = window.innerHeight * 0.09, Ho = H - EX, u = Math.min(W * 1.15, Ho) / 1000, cy = EX + PD + (Ho - PD) * 0.47, a = [500 - W / 2 / u - 90, 500 - (cy - EX - PD) / u - 90, 500 + W / 2 / u + 90, 500 + (H - cy) / u + 90], b = mapPart;
    if (!b || a[0] < b[0] || a[1] < b[1] || a[2] > b[2] || a[3] > b[3]) { mapPart = [a[0] - 40, a[1] - 40, a[2] + 40, a[3] + 40]; penHas = 0; }
  }
  function mapForPen() {
    if (penHas < 5) traceContours(6 * penHas, Math.min(29, 6 * penHas + 6));
    else {
      [grid, gridTicks, railTies].forEach(function (o) { o.pen = new PenPath(); o.pen.box = mapPart; }); drawGrid(grid.pen, gridTicks.pen); drawTies(railTies.pen); [grid, gridTicks, railTies].forEach(function (o) { o.pen.packed(); });
      pipes.concat(creeks, roads0, river, track0, rail).forEach(function (f) { var a = []; f.p.forEach(function (o) { a.push(o.x, o.y); }); (f.p.pen = new PenPath()).run(a); f.p.pen.packed(); });
    }
    penHas++;
  }
  function mapForCanvas() { if (contours[0].path) return; buildContours(); drawGrid(grid.path = new Path2D(), gridTicks.path = new Path2D()); drawTies(railTies.path = new Path2D()); }
  function prepare(all) { // the next part, or all of them; false when nothing is left
    do {
      if (parts.length) parts.shift()(); else if (pen && penHas < 6) mapForPen(); else { if (!pen) mapForCanvas(); return false; }
    } while (all);
    return true;
  }

  function pumpjackOld() { // built along x in the stacked-layers units (wellhead at x 0.77), then mapped onto the plan
    var k = [], zp = 0, z1 = zp - 0.035, z2 = zp + 0.035;
    [z1, z2].forEach(function (z) { k.push([[0.42, 0.025, z], [0.5, 0.24, zp], [0.6, 0.025, z]]); });
    var hh = [], hh2 = [];
    for (var i = 0; i <= 10; i++) { var a = -0.9 + 1.8 * i / 10; hh.push([0.72 + 0.05 * Math.cos(a), 0.25 + 0.1 * Math.sin(a), zp - 0.014]); hh2.push([0.72 + 0.05 * Math.cos(a), 0.25 + 0.1 * Math.sin(a), zp + 0.014]); }
    k.push(ring(0.3, 0.085, z2 + 0.012, 0.05, 24), ring(0.3, 0.085, z1 - 0.012, 0.05, 24));
    return [
      box([0.2, 0.84, 0, 0.025, zp - 0.07, zp + 0.07], { sx: 6, glow: true }),
      box([0.24, 0.36, 0.025, 0.1, zp - 0.03, zp + 0.03], {}),
      lines(k, { at: [0.52, zp + 0.01], glow: true }),
      box([0.74, 0.8, 0.025, 0.07, zp - 0.03, zp + 0.03], {})
    ];
  }
  var PJ = 0.55;
  function pjMap(p) { return [QX(222 + (0.77 - p[0]) * 400 * PJ), p[1] * PJ, QZ(420) + p[2] * PJ]; }
  var pumpjack = mapItems(pumpjackOld(), pjMap, PJ);
  // The walking beam rocks on the samson post (one stroke every 1.8 s), driven by the cranks through the pitman arms.
  pumpjack.push(part([pjMap([0.52, 0, 0.011])[0], pjMap([0.52, 0, 0.011])[2]], function () {
    var w = NOW * 2 * Math.PI / 1.8, th = 0.11 * Math.sin(w), c = Math.cos(th), s = Math.sin(th);
    function r(x, y, z) { return pjMap([0.5 + (x - 0.5) * c - (y - 0.25) * s, 0.25 + (x - 0.5) * s + (y - 0.25) * c, z]); }
    var zs = [-0.014, 0.014], i, a;
    zs.forEach(function (z) {
      var beam = [r(0.28, 0.235, z), r(0.73, 0.235, z), r(0.73, 0.262, z), r(0.28, 0.262, z)];
      if (pen) { pl([beam[3], beam[2]]); beam = [beam[3], beam[0], beam[1], beam[2]]; beam.low = 0.027 * PJ; if (z > 0) pl(beam); } else pl(beam, true);
      var hh = [];
      for (i = 0; i <= 10; i++) { a = -0.9 + 1.8 * i / 10; hh.push(r(0.72 + 0.05 * Math.cos(a), 0.25 + 0.1 * Math.sin(a), z)); }
      pl(hh);
    });
    pl([r(0.28, 0.262, -0.014), r(0.28, 0.262, 0.014)]); pl([r(0.73, 0.262, -0.014), r(0.73, 0.262, 0.014)]);
    var hb = r(0.77, 0.25, 0); pl([hb, pjMap([0.77, 0.07, 0])]);
    var pin = [0.3 + 0.04 * Math.cos(w), 0.085 - 0.04 * Math.sin(w)], tail = r(0.3, 0.235, 0);
    [-0.047, 0.047].forEach(function (z) {
      pl([pjMap([0.3, 0.085, z]), pjMap([pin[0], pin[1], z])]);
      pl([pjMap([pin[0], pin[1], z]), tail]);
    });
  }, { glow: true }));

  var FL = Q(345, 340), FH = 0.3;
  var gnd = [
    lines(cMinor, { flat: true, faint: true, a: 0.32 }),
    lines(cMid, { flat: true, faint: true, a: 0.6 }),
    lines(cMajor, { flat: true, faint: true }),
    lines(clipRuns(pipeB1), { flat: true, dash: true, a: 0.75, on: "e", stay: 1 }),
    lines(clipRuns(pipe1), { flat: true, glow: true, on: "e", stay: 1 }),
    // access road and the inner road (both edges) with a faint centre line
    lines([offset([Q(475, 850), Q(475, 610), Q(300, 610), Q(300, 575)], D(13)), offset([Q(475, 850), Q(475, 610), Q(300, 610), Q(300, 575)], -D(13)),
      offset([Q(475, 690), Q(615, 690)], D(11)), offset([Q(475, 690), Q(615, 690)], -D(11))], { flat: true, a: 0.6 }),
    lines([[Q(475, 850), Q(475, 610), Q(300, 610), Q(300, 590)]], { flat: true, dash: true, faint: true, a: 0.6 }),
    // well pad, tank berm, transformer-yard fence, parking
    lines([rectPts(160, 320, 220, 250)], { flat: true, closed: true, glow: true, a: 0.7, on: "e" }),
    lines([rectPts(172, 492, 108, 58)], { flat: true, closed: true, dash: true, faint: true, on: "e" }),
    lines([rectPts(710, 330, 130, 140)], { flat: true, closed: true, dash: true, faint: true, a: 0.8, on: "x" }),
    lines([rectPts(520, 640, 92, 76)].concat([535, 550, 565, 580, 595].map(function (u) { return [Q(u, 640), Q(u, 664)]; }), [535, 550, 565, 580, 595].map(function (u) { return [Q(u, 692), Q(u, 716)]; })), { flat: true, closed: false, a: 0.55 }),
    lines([[Q(520, 640), Q(612, 640)], [Q(520, 716), Q(612, 716)]], { flat: true, a: 0.55 }),
    // flow lines on the ground: separator drain, flare line, flare radius, gas line, header, sales tie-in, power cable
    lines([[Q(405, 440), Q(405, 521), Q(272, 521)]], { flat: true, dash: true, faint: true, on: "e" }),
    lines([[Q(430, 400), Q(430, 340), Q(352, 340)]], { flat: true, faint: true, a: 0.9, on: "e" }),
    lines([ring(FL[0], 0, FL[2], D(34), 48, "xz")], { flat: true, dash: true, faint: true, on: "e" }),
    lines([gasPlan.map(function (p) { return Q(p.x, p.y); }), [Q(545, 357), Q(545, 525)]], { alone: [gasPlan.map(function (p) { return Q(p.x, p.y); }), [Q(545, 420), Q(545, 525)]], flat: true, glow: true, a: 0.95, on: "e" }),
    lines([[Q(480, 412), Q(480, salesY)]].concat(bow(480, 300, 0, 1, 5), bow(515, 420, 1, 0, 6)), { flat: true, a: 0.8, on: "e" }),
    lines([[Q(755, 445), Q(755, 620)]], { flat: true, glow: true, a: 0.9, on: "x" }),
    lines([[Q(900, 700), Q(767, 700)]], { flat: true, dash: true, a: 0.8 }),
    // what is left on the ground once the yard and the hall lift off (appears with the lift)
    lines([rectPts(556, 336, 128, 210), rectPts(633, 620, 134, 100)], { flat: true, closed: true, dash: true, faint: true, vis: "ghost" }),
    lines([[Q(545, 525), Q(545, 560), Q(876, 560), Q(876, 818)]], { flat: true, dash: true, glow: true, vis: "ghost", on: "e", stay: 1 }),
    // fence with posts and a gate
    lines(fence([[462, 800, 130, 800], [130, 800, 130, 290], [130, 290, 870, 290], [870, 290, 870, 800], [870, 800, 488, 800]], 0.03, 0.09), { faint: true, at: [0, 0.82] }),
    lines([[Q(462, 800), Q(462, 800, 0.045)], [Q(488, 800), Q(488, 800, 0.045)]], { at: [QX(475), QZ(800)] }),
    // tanks, separator, meter, fibre handhole
    cyl(QX(200), QZ(521), D(20), 0, 0.075, { on: "e", extra: [ring(QX(200), 0.075, QZ(521), D(13), 28, "xz")] }),
    cyl(QX(252), QZ(521), D(20), 0, 0.075, { on: "e", extra: [ring(QX(252), 0.075, QZ(521), D(13), 28, "xz")] }),
    boxQ(395, 400, 445, 440, 0, 0.012, { sx: 4, on: "e" }),
    cyl(QX(420), QZ(420), D(13), 0.012, 0.13, { on: "e", glow: true, extra: [[Q(420, 420, 0.13), Q(420, 420, 0.16)]] }),
    boxQ(470, 412, 490, 428, 0, 0.03, { on: "e", extra: [[Q(470, 428, 0.03), Q(490, 412, 0.03)]] }),
    boxQ(814, 694, 826, 706, 0, 0.008, {}),
    // the flare stack with guy wires
    cyl(FL[0], FL[2], D(3), 0, FH, { glow: true, on: "e" }),
    cyl(FL[0], FL[2], D(5.5), FH, FH + 0.016, { glow: true, on: "e" }),
    lines([[[FL[0], FH * 0.8, FL[2]], Q(345, 312)], [[FL[0], FH * 0.8, FL[2]], Q(321, 354)], [[FL[0], FH * 0.8, FL[2]], Q(369, 354)]], { faint: true, at: [FL[0], FL[2]], on: "e" })
  ].concat(pumpjack.map(function (o) { o.on = "e"; return o; }));

  /* ---------- POWER: the generator yard, built at plan positions; it rises and grows 2.5x into a layer ---------- */
  var KP = 2.5, PV = [0.48, -0.235];
  var GH = 0.06; // generator height at plan scale
  var pow = [];
  gens.forEach(function (y, gi) {
    var ex = [];
    for (var gx = 664; gx <= 677; gx += 3) ex.push([Q(gx, y + 4, GH), Q(gx, y + 30, GH)]);
    ex.push(rectPts(604, y + 5, 22, 24, GH), rectPts(630, y + 5, 22, 24, GH));
    ex.push(ring(QX(615), GH, QZ(y + 17), D(7), 18, "xz"), ring(QX(641), GH, QZ(y + 17), D(7), 18, "xz"));
    pow.push(boxQ(560, y, 680, y + 34, 0, GH, { sx: 6, sh: 2, inset: 0.008, extra: ex, glow: true, main: true }));
    // the two radiator fans on top turn (fan() is placed by the box's centre so it draws just after it)
    [615, 641].forEach(function (fxu) {
      var f = fan(QX(fxu), GH, QZ(y + 17), D(7), 5 + gi * 0.4);
      f.at = [QX(620), QZ(y + 17)]; pow.push(f);
    });
    pow.push(cyl(QX(585), QZ(y + 17), D(6), GH, GH + 0.045, { extra: [ring(QX(585), GH + 0.045, QZ(y + 17), D(3.5), 14, "xz")] }));
    pow.push(lines([[Q(545, y + 17), Q(560, y + 17)], [Q(680, y + 17), Q(690, y + 17)]], { flat: true, glow: true }));
    pow.push(boxQ(556, y - 3, 684, y + 37, 0, 0.004, { vis: "lod", bias: -0.2 }));
  });
  [350, 405].forEach(function (ty) {
    pow.push(boxQ(725, ty, 759, ty + 28, 0, 0.05, { sx: 6, sh: 3, glow: true, extra: [rectPts(728, ty + 4, 28, 20, 0.05)] }));
    pow.push(boxQ(728, ty + 28, 756, ty + 35, 0, 0.038, { sx: 8 }));
    pow.push(cyl(QX(734), QZ(ty + 8), D(2.6), 0.05, 0.075, {}));
    pow.push(cyl(QX(750), QZ(ty + 8), D(2.6), 0.05, 0.075, {}));
    pow.push(box([QX(727), QX(757), 0.05, 0.062, QZ(ty + 18), QZ(ty + 24)], { vis: "lod" }));
  });
  pow.push(boxQ(780, 345, 824, 445, 0, 0.055, { sz: 8, sx: 2, sh: 3, inset: 0.006, glow: true, extra: [[Q(790, 350, 0.055), Q(790, 440, 0.055)], [Q(814, 350, 0.055), Q(814, 440, 0.055)]] }));
  pow.push(lines([[Q(690, 357), Q(690, 525)], [Q(690, 400), Q(722, 400)], [Q(759, 364), Q(780, 364)], [Q(759, 419), Q(780, 419)]], { flat: true, glow: true }));
  // power out: a short tray from the switchgear to the riser that feeds the hall
  pow.push(lines(ladder([QX(802), QZ(345)], [QX(802), QZ(311)], 0.04, D(4), 0).concat(ladder([QX(802), QZ(311)], [QX(815), QZ(311)], 0.04, D(4), 0), [[Q(815, 311, 0.04), Q(815, 311, 0)]]), { at: [QX(808), QZ(330)], glow: true }));
  // gas into the yard from its riser, the manifold along the generators, and a conditioning skid (closer detail)
  pow.push(lines([[Q(842.4, 551.2), Q(552, 551.2), Q(552, 352)]], { flat: true, glow: true, vis: "lod" }));
  pow.push(boxQ(712, 486, 830, 530, 0, 0.022, { sx: 7, vis: "lod" }));
  pow.push(cyl(QX(736), QZ(508), D(9), 0.022, 0.08, { vis: "lod" }));
  pow.push(cyl(QX(762), QZ(508), D(9), 0.022, 0.08, { vis: "lod" }));
  pow.push(lines([[Q(712, 508, 0.04), Q(700, 508, 0.04), Q(700, 551, 0.04), Q(700, 551, 0)], [Q(790, 498, 0.022), Q(790, 498, 0.05), Q(820, 498, 0.05), Q(820, 498, 0.022)]], { at: [QX(760), QZ(520)], vis: "lod" }));
  pow.push(lines([[Q(842.4, 551.2), Q(842.4, 551.2, 0.03)]], { at: [QX(842), QZ(551)], vis: "lod" }));

  /* ---------- HALL: the map preview's server hall (its 0..1000 hall plan), built at full size.
     On the site plan it sits shrunk to the hall building's footprint, roof on; it grows into the full layer. ---------- */
  var KH = 0.93 / 400, HPLAN = [0.5, 0.35], HK0 = (1 / 6) / 400 / KH; // 0.179
  function HX(x) { return (x - 500) * KH; }
  function HZ(y) { return (y - 500) * KH; }
  function Hp(x, y, h) { return [HX(x), h || 0, HZ(y)]; }
  function hrect(x, y, w, hh, h) { return [Hp(x, y, h), Hp(x + w, y, h), Hp(x + w, y + hh, h), Hp(x, y + hh, h)]; }
  function hbox(x0, y0, x1, y1, h0, h1, o) { return box([HX(x0), HX(x1), h0, h1, HZ(y0), HZ(y1)], o); }
  var WX0 = HX(100), WX1 = HX(900), WZ0 = HZ(200), WZ1 = HZ(800), WH = 0.27, WT = 0.02, RH = 0.16;
  var pods = [280, 432, 584], RACKS = 22;
  var hall = [];
  // Status lights on the face of a rack row that faces the camera: some steady, some blinking with traffic.
  function rackLights(ry) {
    var L = [], x0 = HX(236), x1 = HX(764), z0 = HZ(ry), z1 = HZ(ry + 30);
    for (var r = 0; r < RACKS; r++) for (var n = 0; n < 3; n++) {
      L.push({ x: lerp(x0, x1, (r + 0.3 + 0.4 * Math.random()) / RACKS), y: RH * (0.12 + 0.76 * (Math.floor(Math.random() * 7) + 0.5) / 7),
        ph: Math.random() * 100, sp: Math.random() < 0.6 ? 2 + Math.random() * 7 : 0, lo: 0.25 + Math.random() * 0.3 });
    }
    return part([(x0 + x1) / 2, (z0 + z1) / 2], null, { vis: "inner", dots: function (o, a) {
      var zf = cam.cF > 0 ? z1 : z0, base = ctx.globalAlpha, sz = Math.max(0.8, Math.min(2.6, cam.s * LT.k * 0.006));
      ctx.fillStyle = "rgb(" + INKC + ")";
      for (var i = 0; i < L.length; i += sz < 1.4 ? 3 : 1) { // a third of them when the hall is drawn small
        var l = L[i], v = l.sp ? (Math.sin(NOW * l.sp + l.ph) > 0.2 ? 1 : l.lo) : 0.8, q = pj(l.x, l.y, zf);
        if (pen) { pen.spot(l.x, l.y, zf, sz / 2 * dpr, base * Math.min(1, a * BK * 1.6) * v); continue; }
        ctx.globalAlpha = base * Math.min(1, a * 1.6) * v;
        ctx.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
      }
      ctx.globalAlpha = base;
    } });
  }
  (function () {
    var tiles = [];
    for (var gx = 156; gx < 900; gx += 48) tiles.push([Hp(gx, 208), Hp(gx, 792)]);
    for (var gy = 256; gy < 800; gy += 48) tiles.push([Hp(108, gy), Hp(892, gy)]);
    hall.push(lines(tiles, { flat: true, faint: true, a: 0.45, vis: "inner" }));
    hall.push(lines([hrect(108, 208, 784, 584)], { flat: true, closed: true, faint: true }));
    hall.push(lines([[Hp(830, 164), Hp(830, 200)]], { flat: true, glow: true }));
    hall.push(lines([[Hp(930, 680), Hp(900, 680)]], { flat: true, dash: true, a: 0.8 }));
    hall.push({ t: "wall", side: "x0" }, { t: "wall", side: "x1" }, { t: "wall", side: "z0" }, { t: "wall", side: "z1" });
    // cooling units along both long walls
    for (var c = 0; c < 5; c++) {
      var cy = 248 + c * 98;
      [[112, 142]].concat(c < 4 ? [[858, 888]] : []).forEach(function (xx) {
        var fxc = (xx[0] + xx[1]) / 2;
        hall.push(hbox(xx[0], cy, xx[1], cy + 66, 0, 0.15, { sz: 3, vis: "inner", extra: [ring(HX(fxc), 0.15, HZ(cy + 18), 9 * KH, 18, "xz"), ring(HX(fxc), 0.15, HZ(cy + 48), 9 * KH, 18, "xz")] }));
        [18, 48].forEach(function (dz) {
          var f = fan(HX(fxc), 0.15, HZ(cy + dz), 9 * KH, 4, { vis: "inner" });
          f.at = [HX(fxc), HZ(cy + 33)]; hall.push(f);
        });
      });
    }
    // pods: two rows of racks, a contained hot aisle between them, PDUs at the head of each row
    pods.forEach(function (y0, pi) {
      hall.push(lines([hrect(200, y0 - 4, 596, 94)], { flat: true, closed: true, faint: true, vis: "inner" }));
      [y0, y0 + 56].forEach(function (ry) {
        hall.push(hbox(236, ry, 764, ry + 30, 0, RH, { sx: RACKS, sh: 7, inset: 0.012, glow: pi === 1, vis: "inner" }));
        hall.push(rackLights(ry));
        hall.push(hbox(206, ry, 232, ry + 30, 0, RH, { sh: 3, vis: "inner" }));
      });
      hall.push(hbox(236, y0 + 30, 764, y0 + 56, RH, RH + 0.012, { tx: 11, bias: 0.12, vis: "inner" }));
      hall.push(hbox(232, y0 + 30, 236, y0 + 56, 0, RH, { sz: 2, bias: 0.12, vis: "inner" }));
      hall.push(hbox(764, y0 + 30, 768, y0 + 56, 0, RH, { sz: 2, bias: 0.12, vis: "inner" }));
    });
    // overhead: busway from the power entry round to the PDUs, cable ladders, fibre to the meet-me rack
    var bus = [[Hp(830, 164, 0.22), Hp(830, 236, 0.22), Hp(172, 236, 0.22), Hp(172, 700, 0.22)], [Hp(830, 164, 0), Hp(830, 164, 0.22)]];
    pods.forEach(function (y) { bus.push([Hp(172, y + 15, 0.22), Hp(219, y + 15, 0.22), Hp(219, y + 15, RH)], [Hp(172, y + 71, 0.22), Hp(219, y + 71, 0.22), Hp(219, y + 71, RH)]); });
    hall.push(lines(bus, { front: 39, glow: true, vis: "inner" }));
    var lad = [];
    [330, 500, 670].forEach(function (lx) { lad = lad.concat(ladder([HX(lx), HZ(224)], [HX(lx), HZ(700)], 0.23, 4 * KH, 0)); });
    hall.push(lines(lad, { front: 40, faint: true, vis: "inner" }));
    hall.push(lines(ladder([HX(220), HZ(700)], [HX(840), HZ(700)], 0.23, 4 * KH, 0), { front: 41, faint: true, vis: "inner" }));
    hall.push(lines([[Hp(900, 680, 0.1), Hp(854, 680, 0.1), Hp(854, 680, 0.16)]], { front: 38, dash: true, vis: "inner" }));
    hall.push(hbox(838, 666, 854, 694, 0, RH, { sh: 4, vis: "inner" }));
    // loading bay outside the south wall
    hall.push(hbox(560, 806, 680, 832, 0, 0.02, { sx: 4 }));
    // the roof, as the site plan shows it: inner line, ridge, two rows of roof units (fades away as the hall opens)
    var roofEx = [hrect(118, 218, 764, 564, WH + 0.008), [Hp(118, 500, WH + 0.008), Hp(882, 500, WH + 0.008)]];
    hall.push(box([WX0, WX1, WH, WH + 0.008, WZ0, WZ1], { vis: "roof", key: 900, extra: roofEx }));
    for (var ru = 0; ru < 5; ru++) {
      [272, 644].forEach(function (ry) {
        var x0 = 176 + ru * 132;
        hall.push(hbox(x0, ry, x0 + 96, ry + 72, WH + 0.008, WH + 0.04, { vis: "roof", key: 901 + ru * 0.01 + ry * 1e-5, extra: [ring(HX(x0 + 48), WH + 0.04, HZ(ry + 36), 21.6 * KH, 20, "xz")] }));
        hall.push(fan(HX(x0 + 48), WH + 0.04, HZ(ry + 36), 21.6 * KH, 2.5, { vis: "roof", key: 901.005 + ru * 0.01 + ry * 1e-5 }));
      });
    }
  })();
  function wallItem(side) {
    var back = side === "x0" ? cam.sF > 0 : side === "x1" ? cam.sF < 0 : side === "z0" ? cam.cF > 0 : cam.cF < 0;
    var h = back ? WH : lerp(0.05, WH, SHUT), b;
    if (side === "x0") b = [WX0, WX0 + WT, 0, h, WZ0, WZ1];
    else if (side === "x1") b = [WX1 - WT, WX1, 0, h, WZ0, WZ1];
    else if (side === "z0") b = [WX0, WX1, 0, h, WZ0, WZ0 + WT];
    else b = [WX0, WX1, 0, h, WZ1 - WT, WZ1];
    return { o: box(b, { faint: back, sx: back || side[0] === "x" ? 0 : HALLS * (SHUT > 0.5 ? 1 : 0), sz: 0 }), key: back ? -50 : 60 };
  }

  /* ---------- GPU SERVERS: ONE open server fills the layer, laid out as real eight-GPU boards are: a low metal tray, two rows of four large
     square packages (bright chip in the middle, memory stacks on both sides), the coolant pipe pair between the rows, connectors at the back
     edge. Nothing else, so it reads at phone size. key = drawing order (the camera always sees it from the +x +z corner);
     f = its own faces' tone (top, x side, z side); die = which GPU (version B lights them one by one). ---------- */
  var srv = [], DIE = [1, 1, 1, 1, 1, 1, 1, 1], FINE = 1;
  (function () {
    var h = 0.05, S = 0.212, i, j, m; // tray height, half a package
    var inner = [[-0.915, h, -0.715], [0.915, h, -0.715], [0.915, h, 0.715], [-0.915, h, 0.715], [-0.915, h, -0.715]];
    srv.push(box([-0.94, 0.94, 0, h, -0.74, 0.74], { key: -20, glow: true, extra: [inner] }));
    for (i = 0; i < 6; i++) { var cx = -0.72 + i * 0.288; srv.push(box([cx - 0.105, cx + 0.105, h, h + 0.05, -0.7, -0.635], { key: -10 + i * 0.1, vis: "fine", f: [0.2, 0.12, 0.08] })); }
    for (j = 0; j < 2; j++) for (i = 0; i < 4; i++) {
      var x = -0.681 + i * 0.454, z = j ? 0.37 : -0.37, k0 = (j ? 10 : 1) + i, p = h + 0.034, die = j * 4 + i;
      srv.push(box([x - S, x + S, h, p, z - S, z + S], { key: k0, f: [0.1, 0.06, 0.04] }));
      for (m = 0; m < 6; m++) { var mx = x + (m < 3 ? -0.15 : 0.15), mz = z + (m % 3 - 1) * 0.115; srv.push(box([mx - 0.035, mx + 0.035, p, p + 0.012, mz - 0.046, mz + 0.046], { key: k0 + 0.1 + m * 0.01, vis: "fine", a: 0.6, f: [0.36, 0.2, 0.14] })); }
      srv.push(box([x - 0.092, x + 0.092, p, p + 0.016, z - 0.14, z + 0.14], { key: k0 + 0.3, glow: true, die: die, f: [0.95, 0.5, 0.36] }));
    }
    [-0.05, 0.05].forEach(function (z, n) { srv.push(box([-0.87, 0.87, h, h + 0.04, z - 0.02, z + 0.02], { key: 6 + n, vis: "fine", f: [0.26, 0.14, 0.1] })); });
  })();

  var LAY = [
    { items: gnd, plate: [-1, 1, -0.03, 0, -ZP, ZP] },
    { items: pow, plate: [PV[0] - 1 / KP, PV[0] + 1 / KP, -0.03 / KP, 0, PV[1] - ZP / KP, PV[1] + ZP / KP] },
    { items: hall, plate: [-1, 1, -0.03, 0, -ZP, ZP] },
    { items: [], plate: null },
    { items: srv, plate: [-1, 1, -0.03, 0, -ZP, ZP] },
    { items: hall.filter(function (o) { return o.vis === "inner"; }), plate: [-1, 1, -0.03, 0, -ZP, ZP] }, // racks + cooling, lifted out of the hall
    { items: gnd.filter(function (o) { return o.on === "e"; }), plate: [-1, 1, -0.03, 0, -ZP, ZP] }        // the energy, lifted off the land
  ];
  // On its own floor the well pad stands at the front edge, where the floor above does not cover it (EN: how far it moves there).
  var EN = [0.42, 0.66], enStay = LAY[6].items.filter(function (o) { return o.stay; }), enPad = LAY[6].items.filter(function (o) { return !o.stay; });
  enPad.push(lines([[Q(545, 525), [QX(876) - EN[0], 0, QZ(525)], [QX(876) - EN[0], 0, QZ(818) - EN[1]]]], { flat: true, dash: true, glow: true, vis: "ghost" }));
  var landItems = gnd.filter(function (o) { return o.on !== "e"; }), hallShell = hall.filter(function (o) { return o.vis !== "inner"; });
  var FLOOR = [0, 6, 1, 2, 5, 4]; // the last step's floors from the ground up: land, energy, power, hall, racks, servers (as LAY numbers)
  var HALLS = 8, SHUT = 0; // the hall shows as eight modules side by side once it is shut (SHUT 0..1)
  // Per-layer transforms: x_world = ax + k * (x - px), same for z; y_world = Y + k * y.
  function setLayer(i, w, Y) {
    LT.Y = Y;
    if (i === 1) { LT.k = lerp(1, KP, w); LT.px = PV[0]; LT.pz = PV[1]; LT.ax = lerp(PV[0], 0, w); LT.az = lerp(PV[1], 0, w); }
    else if (i === 2) { LT.k = lerp(HK0, 1, w); LT.px = 0; LT.pz = 0; LT.ax = lerp(HPLAN[0], 0, w); LT.az = lerp(HPLAN[1], 0, w); }
    else { LT.k = 1; LT.px = 0; LT.pz = 0; LT.ax = 0; LT.az = 0; }
  }
  function world(x, y, z) { return [LT.ax + LT.k * (x - LT.px), LT.Y + LT.k * y, LT.az + LT.k * (z - LT.pz)]; }

  // ---------- item drawing on the canvas ----------
  function boxFaces(b) {
    if (pen) { pen.box(b[0], b[1], b[2], b[3], b[4], b[5], 1); return; }
    var x0 = b[0], x1 = b[1], y0 = b[2], y1 = b[3], z0 = b[4], z1 = b[5], xf = cam.sF > 0 ? x1 : x0, zf = cam.cF > 0 ? z1 : z0;
    pl([[xf, y0, z0], [xf, y0, z1], [xf, y1, z1], [xf, y1, z0]], true);
    pl([[x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf]], true);
    pl([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], true);
  }
  function boxExtras(o) {
    var b = o.b, x0 = b[0], x1 = b[1], y0 = b[2], y1 = b[3], z0 = b[4], z1 = b[5], xf = cam.sF > 0 ? x1 : x0, zf = cam.cF > 0 ? z1 : z0, i, t, ins = o.inset || 0;
    for (i = 1; i < (o.sx || 0); i++) { t = lerp(x0, x1, i / o.sx); pl([[t, y0 + ins, zf], [t, y1 - ins, zf]]); }
    for (i = 1; i < (o.sz || 0); i++) { t = lerp(z0, z1, i / o.sz); pl([[xf, y0 + ins, t], [xf, y1 - ins, t]]); }
    for (i = 1; i < (o.sh || 0); i++) { t = lerp(y0, y1, i / o.sh); pl([[x0 + ins, t, zf], [x1 - ins, t, zf]]); pl([[xf, t, z0 + ins], [xf, t, z1 - ins]]); }
    for (i = 1; i < (o.tx || 0); i++) { t = lerp(x0, x1, i / o.tx); pl([[t, y1, z0], [t, y1, z1]]); }
    if (o.extra) for (i = 0; i < o.extra.length; i++) pl(o.extra[i]);
  }
  function cylFaces(o) {
    var x = o.c[0], z = o.c[1], r = o.r, n = 22, i, a, pts = [];
    var a0 = Math.atan2(-cam.sF, cam.cF);
    for (i = 0; i <= n; i++) { a = a0 + Math.PI + Math.PI * i / n; pts.push([x + r * Math.cos(a), o.y1, z + r * Math.sin(a)]); }
    for (i = 0; i <= n; i++) { a = a0 + Math.PI * i / n; pts.push([x + r * Math.cos(a), o.y0, z + r * Math.sin(a)]); }
    pl(pts, true);
  }
  function cylExtras(o) {
    var x = o.c[0], z = o.c[1], r = o.r, n = 22, i, a, pts = [], a0 = Math.atan2(-cam.sF, cam.cF);
    for (i = 0; i <= n; i++) { a = a0 + Math.PI * i / n; pts.push([x + r * Math.cos(a), o.y1, z + r * Math.sin(a)]); }
    pl(pts);
    if (o.extra) for (i = 0; i < o.extra.length; i++) pl(o.extra[i]);
  }
  function linesPath(o) { for (var i = 0, l = pen && o.alone || o.lines; i < l.length; i++) if (!pen || !l[i].twice) pl(l[i], o.closed); } // alone (for the pen): without the piece that lies in the same place twice
  function outline(o) { // the whole drawing of an item, for the glow pass
    if (o.t === "part") { if (o.path) o.path(o); }
    else if (o.t === "box") { boxFaces(o.b); boxExtras(o); }
    else if (o.t === "cyl") { cylFaces(o); cylExtras(o); }
    else linesPath(o);
  }
  var DASHED = [4, 5], WHOLE = [];
  function stroke(a, faint, dashed) {
    if (pen) { pen.setLineDash(dashed ? DASHED : WHOLE); pen.line(200, a * (faint ? 0.55 : 1) * LKA); return; }
    ctx.strokeStyle = "rgba(" + INKC + "," + Math.min(1, Math.max(0, a * (faint ? 0.55 : 1) * LKA)).toFixed(3) + ")";
    ctx.setLineDash(dashed ? [4, 5] : []);
    ctx.stroke();
  }
  /* The last step's two looks: LIT = ours, solid shaded faces; OUT = theirs, an empty outline. Both 0 while the story runs. */
  var LIT = 0, OUT = 0, toneC = {};
  function tone(t) {
    var k = Math.round(c01(t) * 100) + (light ? 1000 : 0);
    if (!toneC[k]) { var u = (k % 1000) / 100, a = light ? [255, 255, 255] : [5, 5, 6], b = light ? [11, 12, 14] : [236, 238, 241]; toneC[k] = "rgb(" + Math.round(lerp(a[0], b[0], u)) + "," + Math.round(lerp(a[1], b[1], u)) + "," + Math.round(lerp(a[2], b[2], u)) + ")"; }
    return toneC[k];
  }
  var FT = 0.46, FX = 0.27, FZ = 0.17, WK = 0; // top, x side, z side; WK: how far the layer being drawn is at work
  function litBox(b, FT, FX, FZ, L) {
    var x0 = b[0], x1 = b[1], y0 = b[2], y1 = b[3], z0 = b[4], z1 = b[5], xf = cam.sF > 0 ? x1 : x0, zf = cam.cF > 0 ? z1 : z0;
    ctx.fillStyle = tone(FX * L); ctx.beginPath(); pl([[xf, y0, z0], [xf, y0, z1], [xf, y1, z1], [xf, y1, z0]], true); ctx.fill();
    ctx.fillStyle = tone(FZ * L); ctx.beginPath(); pl([[x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf]], true); ctx.fill();
    ctx.fillStyle = tone(FT * L); ctx.beginPath(); pl([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], true); ctx.fill();
  }
  function drawItem(o, a) {
    if (OUT > 0.01) { if (o.faint || o.dash || o.t === "part") a *= 1 - 0.4 * OUT; }
    if (o.t === "lines") { ctx.beginPath(); linesPath(o); stroke(a, o.faint, o.dash); return; }
    if (o.t === "part") { if (o.path) { ctx.beginPath(); o.path(o); stroke(a, o.faint, false); } if (o.dots) o.dots(o, a); return; }
    if (o.f) { // the GPU server's parts keep their own tones, also when the servers are the visitor's
      litBox(o.b, o.f[0], o.f[1], o.f[2], a * 1.1 * BK * (o.die == null ? 1 : DIE[o.die]) * (1 - 0.42 * OUT));
      ctx.beginPath(); boxFaces(o.b); stroke(a, false, false); return;
    }
    ctx.beginPath();
    if (o.t === "box") boxFaces(o.b); else cylFaces(o);
    var L = o.main ? Math.max(LIT, 0.5 * WK * (1 - OUT)) : LIT;
    if (L > 0.01 && o.t === "box") { litBox(o.b, FT, FX, FZ, L); ctx.beginPath(); boxFaces(o.b); }
    else { ctx.fillStyle = LIT > 0.01 ? tone(FX * LIT) : BG; ctx.fill(); }
    stroke(a, o.faint && LIT < 0.5, o.dash);
    if (OUT > 0.99) return;
    a *= 1 - OUT;
    ctx.beginPath();
    if (o.t === "box") boxExtras(o); else cylExtras(o);
    stroke(a * 0.85, o.faint, false);
  }
  function itemCenter(o) {
    if (o.t === "box") return [(o.b[0] + o.b[1]) / 2, (o.b[4] + o.b[5]) / 2, o.b[2]];
    if (o.t === "cyl") return [o.c[0], o.c[1], o.y0];
    if (o.at) return [o.at[0], o.at[1], 0];
    var sx = 0, sz = 0, n = 0;
    o.lines.forEach(function (l) { l.forEach(function (p) { sx += p[0]; sz += p[2]; n++; }); });
    return [sx / n, sz / n, 0];
  }
  // Sort keys only change with the camera's yaw quadrant for flat/front items; compute per frame (cheap).
  function sortedItems(items) {
    var list = [];
    for (var j = 0; j < items.length; j++) {
      var o = items[j], key, d = o;
      if (o.t === "wall") { var w = wallItem(o.side); d = w.o; key = w.key; }
      else if (o.flat) key = -100 + j * 0.01;
      else if (o.key != null) key = o.key;
      else if (o.front) key = o.front;
      else { if (!o._c) o._c = itemCenter(o); key = o._c[0] * cam.sF + o._c[1] * cam.cF + (o.bias || 0) + o._c[2] * 0.3 + j * 1e-4; }
      list.push({ k: key, o: d, src: o });
    }
    list.sort(function (x, y) { return x.k - y.k; });
    return list;
  }
  function visOf(o, st) {
    if (o.on === "x" && st.x != null) return st.x;
    if (!o.vis) return 1;
    if (o.vis === "ghost") return st.lift;
    if (o.vis === "fine") return FINE; // small parts of the server: not while it is still tiny
    if (o.vis === "lod") return smooth((st.e - 0.2) / 0.5);
    if (o.vis === "inner") return smooth((st.e - 0.08) / 0.4);
    if (o.vis === "roof") return st.shut != null ? st.shut : 1 - smooth((st.e - 0.1) / 0.4);
    return 1;
  }

  function drawLayer(i, st, sceneA) {
    var Ly = LAY[i];
    LIT = st.lit || 0; OUT = st.out || 0; WK = st.wk || 0;
    // plate
    if (Ly.plate && st.plateA > 0.003) {
      var b = Ly.plate;
      ctx.globalAlpha = sceneA;
      ctx.beginPath(); boxFaces(b);
      ctx.fillStyle = "rgba(" + BGC + "," + (lerp(0.74, 0.94, Math.max(LIT, OUT, st.dim || 0)) * st.fill).toFixed(3) + ")"; ctx.fill();
      if (LIT > 0.01) { ctx.globalAlpha = sceneA * LIT; litBox(b, 0.13, 0.75, 0.5, LIT); ctx.globalAlpha = sceneA; ctx.beginPath(); boxFaces(b); }
      if (OUT > 0.5) { ctx.beginPath(); pl([[b[0], 0, b[4]], [b[1], 0, b[4]], [b[1], 0, b[5]], [b[0], 0, b[5]]], true); }
      stroke(st.b * 0.9 * st.plateA, false, OUT > 0.5);
    } else if (!Ly.plate && st.plateA > 0.003) {
      ctx.globalAlpha = sceneA;
      ctx.beginPath(); pl([[-1, 0, -ZP], [1, 0, -ZP], [1, 0, ZP], [-1, 0, ZP]], true);
      stroke(st.b * 0.55 * st.plateA, false, true);
    }
    if (!Ly.items.length) return;
    if (pen) { keptLayer(CK + "/" + i + (st.items === enPad ? "p" : ""), st, st.items || Ly.items, sceneA); return; }
    var list = sortedItems(st.items || Ly.items);
    // glow pass under the lines
    if (st.glow > 0.01) {
      ctx.beginPath();
      for (var g = 0; g < list.length; g++) { var go = list[g].src; if (go.glow && visOf(go, st) > 0.5) outline(list[g].o); }
      if (BLUR) { ctx.save(); ctx.globalAlpha = sceneA * st.glow * GLK; ctx.setLineDash([]); ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.lineWidth = 5; ctx.filter = "blur(4px)"; ctx.stroke(); ctx.restore(); }
    }
    ctx.lineWidth = 1;
    for (var j = 0; j < list.length; j++) {
      var src = list[j].src, v = visOf(src, st);
      if (v < 0.01) continue;
      ctx.globalAlpha = sceneA * v;
      drawItem(list[j].o, st.b * (src.a || 0.9));
    }
    ctx.globalAlpha = 1; ctx.setLineDash([]);
  }

  // the same layer with the pen: each part is written down once and kept (pen.item); what moves, blinks or changes is written again.
  // What is asked of each part in every picture is put side by side once (partOf): on phones looking it up again and again was the dearest thing here.
  var KINDS = { x: 1, ghost: 2, fine: 3, lod: 4, inner: 5, roof: 6 }, SHOW = [1, 1, 1, 1, 1, 1, 1], IS = [];
  function partOf(o, j) {
    var wall = o.t === "wall", fixed = !!(o.flat || o.key != null || o.front), c = wall || fixed ? null : o._c || (o._c = itemCenter(o));
    return { k: o.flat ? -100 + j * 0.01 : o.key != null ? o.key : o.front || 0, j: j, o: o, wall: wall, fixed: fixed, x: c ? c[0] : 0, z: c ? c[1] : 0, y: c ? (o.bias || 0) + c[2] * 0.3 + j * 1e-4 : 0,
      kind: o.on === "x" ? 1 : KINDS[o.vis] || 0, a: o.a || 0.9, glow: !!o.glow, main: !!o.main, die: o.die == null ? -1 : o.die, live: o.t === "part" && !o.fan || o.t === "cyl" || !!o.dash || !!o.f, side: o.side || "", as: "" };
  }
  function keptLayer(id, st, items, sceneA) {
    if (!items.order) { items.order = items.map(partOf); items.order.main = items.some(function (o) { return o.main; }); }
    var list = items.order, n = list.length, i, j, e, w, v, parts, yaw = Math.atan2(cam.sF, cam.cF), moved = list.shut !== SHUT || list.side !== cam.sF > 0 || Math.abs(list.yaw - yaw) > (yaw === list.was ? 0 : 0.02) || list.yaw == null, same = !moved, place = CK ? 1 : 0;
    list.was = yaw;
    if (moved) { // the drawing order of sortedItems(); looked at again for every degree of the turn, and when it stops
      list.yaw = yaw; list.side = cam.sF > 0; list.shut = SHUT; same = true;
      for (i = 0; i < n; i++) {
        e = list[i];
        if (e.wall) { w = wallItem(e.side); v = w.o.b.join() + w.o.faint + w.o.sx; if (e.as !== v) { e.as = v; e.o = w.o; same = false; } e.k = w.key; }
        else if (!e.fixed) e.k = e.x * cam.sF + e.z * cam.cF + e.y;
        for (j = i; j > 0 && (list[j - 1].k > e.k || list[j - 1].k === e.k && list[j - 1].j > e.j); j--) list[j] = list[j - 1];
        if (j !== i) { list[j] = e; same = false; }
      }
    }
    for (i = 1; i < 7; i++) SHOW[i] = i === 1 && st.x == null ? 1 : visOf(IS[i], st);
    pen.layer(id, st.b, CK > 1 ? CLK[CK] : NOW);
    if (BLUR && st.glow > 0.01) {
      parts = []; for (i = 0; i < n; i++) if (list[i].glow && SHOW[list[i].kind] > 0.5) parts.push(list[i].o);
      pen.glow(4, sceneA * st.glow * GLK, 2.5 * PHONE_LW * dpr, parts, outline);
    }
    ctx.lineWidth = 1;
    // nothing about the layer has changed but the camera: only its moving parts are looked at
    var look = LIT * 7 + OUT * 131, faint = false; if (!list.kinds) { list.kinds = []; list.forEach(function (e) { list.kinds[e.kind] = true; }); }
    for (i = 0; i < 7; i++) if (list.kinds[i] && SHOW[i] >= 0.01 && sceneA * SHOW[i] < PHONE_LW) faint = true; // (their light is written into the parts themselves)
    var only = pen.still(same, faint, [look, list.main ? WK : 0, sceneA, SHOW[1], SHOW[2], SHOW[3], SHOW[4], SHOW[5], SHOW[6], place, items]); // (items: the ground is drawn with or without its energy)
    for (i = 0; i < n; i++) {
      e = list[i]; if (only && !e.live) continue;
      v = SHOW[e.kind]; if (v < 0.01) continue;
      pen.item(e.o, place, sceneA * v, e.a, look + (e.main ? WK * 1777 : 0) + (e.die < 0 ? 0 : DIE[e.die] * 20011), drawItem, only);
    }
    pen.layerEnd(); ctx.globalAlpha = 1; ctx.setLineDash(WHOLE);
  }
  IS = [null, { on: "x" }, { vis: "ghost" }, { vis: "fine" }, { vis: "lod" }, { vis: "inner" }, { vis: "roof" }];

  /* ---------- labels (screen space): the map's, then the plan's (they fade as the camera tilts) ---------- */
  var labels = [
    { lv: 0, x: 880, y: 372, t: "Gas pipeline", m: 1 }, { lv: 0, x: 600, y: 760, t: "River", m: 1 },
    { lv: 0, x: 120, y: 30, t: "Rail" }, { lv: 0, x: -60, y: 430, t: "Road" }, { lv: 0, x: A1.x + 16, y: A1.y + 24, t: "Site", m: 1 },
    { lv: 1, x: 120, y: 0, t: "Gas pipeline", m: 1, pipe: 1 },
    { lv: 1, x: 196, y: 448, t: "Pumpjack", m: 1 }, { lv: 1, x: 176, y: 566, t: "Tanks" },
    { lv: 1, x: 395, y: 458, t: "Separator", m: 1 }, { lv: 1, x: 300, y: 312, t: "Flare", m: 1 },
    { lv: 1, x: 462, y: 398, t: "Meter" }, { lv: 1, x: 560, y: 562, t: "Generators", m: 1 },
    { lv: 1, x: 712, y: 488, t: "Transformers", m: 1 }, { lv: 1, x: 640, y: 738, t: "Server hall", m: 1 },
    { lv: 1, x: 514, y: 732, t: "Parking" }, { lv: 1, x: 800, y: 688, t: "Fiber", m: 1 }, { lv: 1, x: 486, y: 830, t: "Access road" }
  ];
  labels[5].y = yAt(pipe1, 120) - 42;
  var named = true; // phones: something is written on the canvas
  function drawLabels(t0, a0, a1) {
    var none = a0 < 0.01 && a1 < 0.01;
    if (pen) { // the map's names are type: they stay on the canvas, which lies over the pen's
      if (named === none) { named = !none; canvas.style.visibility = none ? "hidden" : ""; }
      if (none) { if (lastP > 0.45 && canvas.width > 1) canvas.width = canvas.height = 1; }
      else if (canvas.width !== CW || canvas.height !== CH) { canvas.width = CW; canvas.height = CH; }
      else { ctx2.setTransform(1, 0, 0, 1, 0, 0); ctx2.clearRect(0, 0, CW, CH); }
    }
    if (none) return;
    ctx = ctx2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var fs = phone ? 15 : 16, used = [], lh = fs + 6;
    ctx.font = "500 " + fs + "px Jost, Futura, Arial, sans-serif";
    ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.setLineDash([]);
    var minX = phone ? 12 : W * 0.1;
    setLayer(0, 0, 0);
    labels.forEach(function (lb) {
      if (phone && !lb.m) return;
      var x, y, la;
      if (lb.lv === 0) {
        var zoom = t0.k / U;
        la = a0 * sstep(0.5, 0.9, zoom) * (1 - sstep(1.5, 2.4, zoom));
        x = lb.x * t0.k + t0.ox; y = lb.y * t0.k + t0.oy;
        la *= c01((y - clear.map) / 24); // never on the title
      } else {
        la = a1;
        var q = pj(QX(lb.x), 0, QZ(lb.y)); x = q[0]; y = q[1];
      }
      if (la <= 0.01) return;
      var tw = ctx.measureText(lb.t).width, y0, n;
      x = clamp(x, minX, W - tw - 10); y = y0 = clamp(y, EX + lh, H - lh);
      for (n = 1; n < 9 && used.some(function (u) { return x < u[0] + u[2] + 8 && x + tw + 8 > u[0] && Math.abs(y - u[1]) < lh; }); n++) y = y0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 8;
      used.push([x, y, tw]);
      ctx.lineWidth = phone ? 10 : 6; ctx.strokeStyle = "rgba(" + BGC + "," + (0.85 * la).toFixed(3) + ")"; ctx.strokeText(lb.t, x, y);
      ctx.fillStyle = "rgba(" + INKC + "," + la.toFixed(3) + ")"; ctx.fillText(lb.t, x, y);
    });
    ctx.lineWidth = 1; if (pen) ctx = pen;
  }

  /* ---------- the scroll timeline ---------- */
  // Up to .62 (steps 01 and 02) every number is the story's own, at the story's own scroll. From there on ONE LAYER PER PIECE OF SCROLL:
  // each layer gets the same length the full hall always had (DROP), lands, lights up, and only then its name draws in (NAME).
  // Nothing here runs on a clock: every part is a function of the scroll, down and back up.
  var T = {
    dive0: 0.07, dive1: 0.25,      // map -> plan (straight down)
    tilt0: 0.29, tilt1: 0.5,       // straight down -> stack view
    lift0: 0.32, lift1: 0.48,      // the plan separates into tiles
    pow0: 0.46, pow1: 0.62,        // 02: power rises into a full layer
    hall: 0.65, racks: 0.85, srv: 1.07, DROP: 0.17, // 03 and 04: the hall and the racks drop in from above; one GPU server slides out of a rack and grows into its layer
    hole0: 1.32, hole1: 1.45,      // the black hole, in its place and moving, comes up in brightness right on the servers, over today's length of scroll; the text above goes under its first part
    shut0: 1.48, shut1: 1.58,      // 05: the stack settles, once, into the last step's spacing, with the gap for the line already in it
    line0: 1.58, line1: 1.64,      // the line slides in
    tag0: 1.64, tag1: 1.655, lit0: 1.64, lit1: 1.665, // its two words; ours light up, theirs become outlines
    end: 1.69,
    yaw0: 0.3, yaw1: 0.42, RATE: 200 // degrees per unit of progress once turning
  };
  var NAME = [[0.6, 0.615], [0.6, 0.615], [0.62, 0.64], [0.82, 0.84], [1.02, 1.04], [1.24, 1.26]]; // when each floor's name draws in
  // each text: fades in from..to, fades out from..to. The old one is gone before the new one starts; step 04's goes while the black hole comes up. (SIDE: beside the stack, step 04's text can stay longer.)
  var TEXT = [[-2, -1, 0.055, 0.07], [0.07, 0.085, 0.435, 0.45], [0.45, 0.465, 0.605, 0.62], [0.625, 0.645, 1.04, 1.055], [1.055, 1.07, 1.325, 1.365], [1.665, 1.69, 8, 9]], SIDE = [1.055, 1.07, 1.54, 1.565];
  // The energy can be followed. The light climbs into a layer once it stands (CLIMB), then the layer works (WAKE); the GPUs light one by one.
  var CLIMB = [null, null, [0.595, 0.625], [0.775, 0.815], [0.975, 1.015], [1.195, 1.235]], WAKE = [null, null, [0.625, 0.65], [0.815, 0.85], [1.015, 1.05], [1.235, 1.25]];
  // The same scroll per unit as today's story. The track only gets longer at its end (--more and --hold, story.css).
  var WARP = [[0, 0], [0.15, 0.065], [0.94, 0.93], [1.6342, 1.69]];
  function warp(q) {
    for (var i = 1; i < WARP.length; i++) if (q <= WARP[i][0]) { var a = WARP[i - 1], b = WARP[i]; return a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); }
    return T.end;
  }
  function slideFor(p) { return p < 0.07 ? 0 : p < 0.45 ? 1 : p < 0.62 ? 2 : p < 1.055 ? 3 : p < T.lit1 ? 4 : 5; }
  // The turn, in degrees: eases in and runs at the story's own rate; once the layers come in it eases to a slow, even turn that
  // comes to rest as the black hole forms, at SQUARE: the one angle where a floor's back and front corners stand right under the black hole, as on the
  // live page (owner, Dec 23: "it's not centered like it was in the original"). It is within 3% of the stack's widest view.
  var SQUARE = Math.atan(1 / ZP) * 180 / Math.PI;
  function yawAt(p, wide) {
    var p0 = T.yaw0, p1 = T.yaw1, a = wide ? 0.5 : p1, b = a + (wide ? 0.12 : 0.13), R = T.RATE, e = T.hole0 + 0.04, d = 0.34, r, y;
    if (p <= p0) return 0;
    if (p < p1) return R * (p - p0) * (p - p0) / (2 * (p1 - p0));
    y = R * (Math.min(p, a) - (p0 + p1) / 2);
    if (p <= a) return y;
    r = (SQUARE - R * (a - (p0 + p1) / 2) - R * (b - a) / 2) / ((b - a) / 2 + e - b - d / 2); // the rate that ends there
    if (p >= e) return SQUARE;
    if (p > e - d) return SQUARE - r * (e - p) * (e - p) / (2 * d);
    var u = Math.min(p, b) - a;
    y += R * u + (r - R) * u * u / (2 * (b - a));
    return p > b ? y + r * (p - b) : y;
  }

  /* ---------- THE STACK: six floors, the line between them, and the answer that moves it ----------
     An answer is a number c: how many floors, from the ground up, lie under the line. c < 4 = an energy owner (they bring what is
     under the line, the servers are the AI tenant's); c >= 4 = an AI company (they bring what is above it). Land and energy are one
     floor, the site plan, until the answer is "Land": then the energy lifts off it. The stack is equally tall at every answer. */
  function hw(F) { return Math.abs(Math.cos(F)) + ZP * Math.abs(Math.sin(F)); }      // half the plate's width on screen, per unit of scale
  function hd(F) { return Math.abs(Math.sin(F)) + ZP * Math.abs(Math.cos(F)); }      // half its depth (before the pitch)
  function sideOf(F) { var s = Math.abs(Math.sin(F)), c = Math.abs(Math.cos(F)); return ZP * c <= s ? ZP / s : 1 / c; } // its edge, level with its middle
  // One scale all the way (nothing shrinks), two poses: land = as the layers land, y[c] = the last step at answer c.
  var EC = { s: 100, hw: 1.27, hd: 1.27, ox: 0, y1: 0, pitch: 24, hole: 0.8, lead: 10, nx: 0, x0: 0, x1: 0, y: {}, L: {}, up: {}, nh: [], land: [0, 0, 0.8, 1.6, 2.4, 3.2] };
  var clear = { map: 0, e3: 0, e4: 0 }; // where the map's labels, and the layers of steps 03 and 04, may start (under their texts)
  function stateFor(c) {
    var s = { y: (EC.y[c] || [0, 0, 1, 1.5, 2, 2.5]).slice(), L: EC.L[c] || 0.5, e: c === 1 ? 1 : 0, up: EC.up[c] || 0, lit: [] }, own = c < 4;
    for (var k = 0; k < 6; k++) s.lit[k] = own ? (k >= c && k < 5 ? 1 : 0) : (k < c ? 1 : 0);
    return s;
  }
  var cut = 2, now = stateFor(2), from = now, to = now, moveT = 1;
  function blend() {
    var w = smoother((moveT - 0.13) / 0.7), s = { y: [], lit: [], L: lerp(from.L, to.L, w), e: lerp(from.e, to.e, w), up: lerp(from.up, to.up, w) };
    for (var k = 0; k < 6; k++) { s.y[k] = lerp(from.y[k], to.y[k], w); s.lit[k] = lerp(from.lit[k], to.lit[k], w); }
    now = s;
  }
  /* A TAPPED LAYER (last step only): nothing moves. It lights up where it is; the floors above it fade until it shows through them, those below step back.
     Its own half second; the page does not move. op = the state on screen: v = how far (the line withdraws), clear = how far each floor has faded, dim = how far it is dimmed. */
  var opened = -1, CLEAR = 0.13, op = openState(-1), opFrom = op, opTo = op, opT = 1; // CLEAR: what is left of a faded floor
  function openState(k) {
    var o = { v: k < 0 ? 0 : 1, clear: [], dim: [] };
    for (var j = 0; j < 6; j++) { o.clear[j] = k >= 0 && j > k ? 1 : 0; o.dim[j] = j < k ? 1 : 0; }
    return o;
  }
  function openBlend() {
    var w = smoother(opT), o = { v: lerp(opFrom.v, opTo.v, w), clear: [], dim: [] };
    for (var k = 0; k < 6; k++) { o.clear[k] = lerp(opFrom.clear[k], opTo.clear[k], w); o.dim[k] = lerp(opFrom.dim[k], opTo.dim[k], w); }
    op = o;
  }
  function openLayer(k) { // the same layer again closes it
    if (k === 1 && cut !== 1) k = 0;
    k = k === opened ? -1 : k;
    if (k < 0 && opened < 0) return;
    opened = k; opFrom = op; opTo = openState(k); opT = 0;
    nameBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", i === k); });
    if (k >= 0) names.classList.add("used");
    if (!running) { opT = 1; openBlend(); render(false); }
  }
  // which layer is under a point of the picture: the topmost plate (or what stands on it) that holds it
  function layerAt(x, y) {
    if (lastP < T.lit1 || !geo) return -1;
    var H0 = [0.06, 0.06, 0.15, 0.28, 0.17, 0.08], c = (x - cam.ox) / cam.s, k, on = function (k) {
      for (var h = 0; h < 3; h++) {
        var d = (y - cam.oy + (geo[k] + H0[k] * h / 2) * cam.cp * cam.s) / (cam.s * cam.sp), X = c * cam.cF + d * cam.sF, Z = d * cam.cF - c * cam.sF;
        if (Math.abs(X) <= 1 && Math.abs(Z) <= ZP) return true;
      }
      return false;
    };
    if (opened >= 0 && on(opened)) return opened; // it shows through the ones above it
    for (k = 5; k >= 0; k--) if ((k !== 1 || cut === 1) && on(k)) return k;
    return -1;
  }
  // the line's arm and its two words: back while the line travels, out again when it stands (1 = out). The words change sides while they are away.
  function arm() { return moveT >= 1 ? 1 : smooth(Math.max(1 - moveT / 0.13, (moveT - 0.83) / 0.17)); }
  function sides() { var own = cut < 4; names.classList.toggle("own", own); split.children[0].classList.toggle("up", own); split.children[1].classList.toggle("up", !own); }
  function tick(dt) { // an answer's own second: arm back, move, arm out, and a tapped layer's half second (the scroll does everything else); true = something moved
    var m = false;
    if (opT < 1) { opT = Math.min(1, opT + dt / 0.55); openBlend(); m = true; }
    if (moveT < 1) { moveT = Math.min(1, moveT + dt / 0.95); if (moveT > 0.13) sides(); blend(); m = true; }
    return m;
  }
  function choose(el) {
    openLayer(-1);
    var c = +el.getAttribute("data-cut"), own = c < 4;
    var gone = 1 - arm(); cut = c; from = now; to = stateFor(c); moveT = 0.13 * gone;
    lastS.querySelector("[data-st-we]").textContent = el.getAttribute("data-we");
    nameEls.forEach(function (li, k) { li.querySelector("em").textContent = to.lit[k] ? ": we deliver" : k === 5 && own ? "" : ": you bring"; });
    var one = c !== 1; // land and energy: one floor, or two
    nameEls[1].setAttribute("aria-hidden", one); nameBtns[1].tabIndex = one ? -1 : 0; nameBtns[1].style.pointerEvents = one ? "none" : ""; nameEls[0].querySelector(".la").setAttribute("aria-hidden", one); nameEls[0].querySelector(".le").setAttribute("aria-hidden", !one);
    if (!running) { moveT = 1; sides(); blend(); render(false); }
  }
  // Where the stack stands: under the text on phones, beside it on wide screens, the whole picture when nothing moves (reduced motion).
  // One scale for the whole story (EC.s). The ground takes its place at the bottom during step 01 or 02; after that only the camera's height and the gaps change.
  function measure() {
    var a = art.getBoundingClientRect(), L = lastS.getBoundingClientRect(), tb = textBox.getBoundingClientRect(), R, E = EC, still = reduce.matches, wide = window.innerWidth >= 900, Ho = H - EX;
    var under = function (el) { return tb.top - a.top + el.offsetTop + el.offsetHeight; }, tan30 = Math.tan(Math.PI / 6), cos30 = Math.cos(Math.PI / 6);
    clear.map = under(slides[0]) + 14; clear.e3 = Math.max(0, under(slides[3]) + 4); clear.e4 = Math.max(0, under(slides[4]) + 4);
    // R: the free box of the last step; topR: how high the stack may reach with the mark on top; both share the bottom edge
    if (still) R = { x: 4, y: 8, w: W - 10, h: H - 20 };
    else if (wide) { var x = L.right - a.left + clamp(W * 0.045, 40, 72); R = { x: x, y: 8, w: Math.min(W * 0.96, tb.right - a.left + 260) - x, h: H - 22 }; }
    else { var y = Math.max(phone ? 6 : 16, under(lastS) + (phone ? 6 : 24)); R = phone ? { x: 3, y: y, w: W - 9, h: H - y - 5 } : { x: tb.left - a.left, y: y, w: tb.width, h: H - y - 28 }; }
    var bot = R.y + R.h, topR = still ? R.y : wide ? 8 : phone ? 4 : 10;
    names.classList.add("own"); // measured with the servers' second line, whatever the answer is (sides() below puts it back)
    var nw = 0, nh = nameEls.map(function (li) { nw = Math.max(nw, li.offsetWidth); return li.offsetHeight; }), full = nh[5], alone = nameEls[0].querySelector(".la").offsetHeight;
    nh[5] = nameEls[5].querySelector("span").offsetHeight; E.nh = nh; E.nf = full; // the servers' second line moves up instead (up)
    var tagW = Math.max(split.children[0].offsetWidth, split.children[1].offsetWidth), tagH = split.children[0].offsetHeight;
    var least = phone ? (W < 350 ? 4 : 6) : wide ? 34 : 24, F = yawAt(T.end, wide) * Math.PI / 180, fs = Math.abs(Math.sin(F)), fc = Math.abs(Math.cos(F)), HW = E.hw = hw(F), HD = E.hd = hd(F); // HW: half the stack's width, per unit of scale; HD: half a floor's depth
    var leadAt = function (s) { return phone ? Math.max(least, (R.w - nw - 2 * HW * s) * 0.5) : least; };
    var STAND = [0, 0, 0.03, 0.3, 0.31, 0.2]; // [c]: how high the floor right under the line stands
    // the mark: spx = mark * s; its lower line rests on the back corner of the top floor, so it needs this much room above that corner
    var tall = function (mark) { return MARK * 2 * mark; };
    // The last step at one scale and pitch; null when it does not fit. one = only our own word at the line (short phones).
    var fit = function (s, deg, mark, one) {
      var sp = Math.sin(deg * Math.PI / 180), cp = Math.cos(deg * Math.PI / 180), u = s * cp, plate = 2 * HD * sp * s;
      var d = Math.max(0, tagW + 4 - (leadAt(s) + nw)), tan = fs / fc * sp, cot = fc / fs * sp, off = (Math.cos(F) > 0 ? 1 : -1) * (fs - ZP * fc) * sp * s; // off: the line's end lies this much lower than its middle
      var ta = Math.max(wide ? 7 : 5, d * tan + 4), tb = Math.max(wide ? 7 : 5, d * cot + 5), P = { s: s, deg: deg, mark: mark, one: one, ta: ta, tb: tb, y: {}, L: {}, up: {}, spare: 0, share: 9 }, need = {}, most6 = 0;
      [1, 2, 4, 5].forEach(function (c) {
        var ours = c < 4, h = function (k) { return c === 1 ? (k ? nh[k] : alone) : nh[k === 1 ? 0 : k]; }, m = [], sum = 0, k;
        var above = Math.max(0.03 * u + 10, one && !ours ? h(c) / 2 + 3 - off : ta + tagH + Math.max(0.03 * u + d * cot + 3, h(c) / 2 + 3 - off));
        var low = Math.max(STAND[c] * u + 12, one && ours ? off + h(c - 1) / 2 + 5 : tb + tagH + Math.max(d ? STAND[c] * u + d * tan + 2 : 0, off + h(c - 1) / 2 + 4));
        for (k = 2; k < 6; k++) if (k !== c) { m[k] = Math.max([0, 0, c === 1 ? 0.22 : 0.3, 0.29, 0.335, 0.25][k] * u, (h(k === 2 && c !== 1 ? 0 : k - 1) + h(k)) / 2 + 1); sum += m[k]; }
        need[c] = { above: above, low: low, m: m, sum: sum }; most6 = Math.max(most6, above + low + sum);
      });
      var room = R.h - plate - 0.03 * u - tall(mark) * s;
      if (room < most6) return null;
      var gap0 = plate + 0.06 * u, top = Math.min(room, Math.max(most6, need[2].low + need[2].above + 3 * gap0)); P.spare = room - top; // a gap as high as the plate is fully open: more is not needed
      [1, 2, 4, 5].forEach(function (c) { // the free height goes to the narrowest gaps first, so they end up equal
        var g = need[c], left = top - g.low - g.above, S = [], sum = 0, y = [0, 0], at = 0, k, a = 0, b = gap0, i, v;
        var fill = function (v) { sum = 0; for (k = 2; k < 6; k++) if (k !== c) { S[k] = Math.max(g.m[k], v); sum += S[k]; } return sum; };
        for (i = 0; i < 18; i++) { v = (a + b) / 2; if (fill(v) <= left) a = v; else b = v; }
        fill(a);
        var gap = top - sum;
        for (k = 1; k < 6; k++) { if (k === 1 && c !== 1) continue; at += k === c ? gap : S[k]; y[k] = at / u; if (k !== c && c === 2) P.share = Math.min(P.share, (S[k] - 0.03 * u) / plate); }
        P.y[c] = y; P.L[c] = y[c - 1] + (g.low + (gap - g.low - g.above) / 2) / u;
        P.up[c] = c < 4 ? Math.max(0, (full + nh[4]) / 2 + 1 - S[5]) : 0;
      });
      return P;
    };
    // the scale: D3's width times .85 (phones) or .78 (wide), smaller only where the height asks for it
    var most = still ? Math.min((R.w - nw - least) / (2 * HW), wide ? 230 : phone ? 400 : 215) : phone ? Math.min(0.693 * W, R.w - nw - least) / (2 * HW) : Math.min((R.w - nw - least) / (2 * HW), wide ? Math.max(230, Ho * 0.27) : 215) * (wide ? 0.745 : 0.81);
    var M0 = phone ? 0.38 : wide ? 0.36 : 0.36, plate30 = HD, scale = most, best = null;
    if (!still) { // every layer nearly fully open as it lands under its text (phones), and with the mark on top (all)
      var g30 = phone ? 0.68 : 0.56, all = function (g, m) { return plate30 + 0.026 + 4 * (g * plate30 + 0.026) + m; };
      scale = Math.min(most, (bot - topR) / all(g30, tall(M0)), wide ? 1e4 : (bot - clear.e4 - 4) / all(phone ? 0.66 : 0.5, 0.05)); scale = Math.max(scale, most * (wide ? 0.7 : 0.88));
    }
    // the last step: as high a view as fits. First the wish (17 to 20 degrees on phones, 22 to 26 on wide screens: a flatter view shows the floors further apart), then what there is room for.
    var lo = wide ? 22 : phone ? 17 : 20, hi = wide ? 26 : phone ? 20 : 24, small = M0 * 0.85;
    [[0.52, lo, 0, M0], [0.45, lo, 0, M0], [0.4, lo - 4, 0, M0], [0.4, lo - 4, 0, small], [0.3, 16, 0, small], [0.3, 16, 1, small], [0, 10, 0, small], [0, 10, 1, small]].some(function (q) {
      return (still ? [1, 0.92, 0.85, 0.78, 0.7] : [1]).some(function (r) {
        for (var deg = hi; deg >= q[1]; deg--) { var P = fit(scale * r, deg, q[3], q[2]); if (P && P.share >= q[0]) { best = P; return true; } }
        return false;
      });
    });
    for (var r = 0.92; !best && r > 0.3; r -= 0.08) best = fit(scale * r, 14, small, 1);
    if (!best) best = { s: 30, deg: 14, mark: 0.4, one: 1, ta: 5, tb: 5, y: { 1: [0, 1, 1.4, 1.8, 2.2, 2.6], 2: [0, 0, 1, 1.5, 2, 2.6], 4: [0, 0, 0.5, 1, 2, 2.6], 5: [0, 0, 0.5, 1, 1.6, 2.6] }, L: { 1: 0.5, 2: 0.5, 4: 1.5, 5: 2.1 }, up: {}, spare: 0 };
    split.classList.toggle("one", !!best.one);
    var lead = leadAt(best.s), s = best.s, wd = 2 * HW * s + lead + nw, u30 = s * cos30, base = plate30 * s + 0.03 * u30;
    var more = Math.min(best.mark * 1.2, best.mark + Math.max(0, best.spare - 0.06 * best.mark * s) / (2 * MARK * s)); // height that is left over goes to the mark, up to a fifth; nothing under it moves
    E.s = s; E.pitch = best.deg; E.hole = more; E.y = best.y; E.L = best.L; E.up = best.up; E.lead = lead;
    E.x0 = R.x + Math.max(0, (R.w - wd) * (wide && !still ? 0.35 : 0.5)); E.ox = E.x0 + HW * s; E.nx = E.ox + HW * s + lead; E.x1 = E.nx + nw;
    E.y1 = bot - (still ? best.spare * 0.45 : 0);
    // As the layers land: four equal gaps. On phones as open as the room under the text allows; on wide screens together as high as in the last step, so the top
    // layer and the mark stand still from there on. gR: what the room allows with the mark on top.
    var gR = (E.y1 - topR - base - tall(best.mark) * s) / 4, last = best.y[2][5] * s * Math.cos(best.deg * Math.PI / 180);
    var gL = wide ? Math.min(gR, last / 4) : Math.min(gR * 0.92, (E.y1 - clear.e4 - 6 - base - 0.05 * u30) / 4);
    E.land = [0, 0, 1, 2, 3, 4].map(function (n) { return n * gL / u30; });
    split.style.setProperty("--ta", best.ta.toFixed(1) + "px"); split.style.setProperty("--tb", best.tb.toFixed(1) + "px");
    now = from = to = stateFor(cut); moveT = 1; sides();
    opTo = opFrom = op = openState(opened); opT = 1;
  }
  function drawSplit(Yc, w, sceneA) {
    if (w < 0.003) return;
    // in from the picture's edge on phones; on larger screens that would be a long flight across the text, so it starts close by and comes up in brightness on the way
    var far = cam.ox + EC.hw * cam.s + 60, way = phone ? far : Math.min(far, 1.1 * EC.hw * cam.s);
    if (way < far) sceneA *= smooth(w / 0.7);
    ctx.setTransform(dpr, 0, 0, dpr, -(1 - w) * way * dpr, 0);
    setLayer(0, 0, Yc);
    var c = [[-1, 0, -ZP], [1, 0, -ZP], [1, 0, ZP], [-1, 0, ZP]], q = c.map(function (v) { return pj(v[0], v[1], v[2]); }), l = q[0], r = q[0];
    q.forEach(function (v) { if (v[0] < l[0]) l = v; if (v[0] > r[0]) r = v; });
    ctx.globalAlpha = sceneA;
    ctx.beginPath(); pl(c, true); ctx.fillStyle = "rgba(" + INKC + "," + (light ? 0.1 : 0.15) + ")"; ctx.fill();
    ctx.setLineDash([]); ctx.strokeStyle = "rgb(" + INKC + ")";
    ctx.beginPath(); pl(c, true); ctx.moveTo(l[0], l[1]); ctx.lineTo(EC.x0 - (phone ? 60 : 24), l[1]); ctx.moveTo(r[0], r[1]); ctx.lineTo(lerp(r[0], EC.x1 + (phone ? 20 : 0), arm()), r[1]);
    if (BLUR) { ctx.save(); ctx.globalAlpha = sceneA * 0.7 * GLK; ctx.lineWidth = phone ? 10 : 7; ctx.filter = "blur(5px)"; ctx.stroke(); ctx.restore(); }
    ctx.lineWidth = phone ? 3.4 : 2.4; ctx.stroke(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return r[1];
  }

  var lastIdx = null, hole = { x: 0, y: 0, a: 0, f: 0, vis: false }, spx = 0, geo = null, EX = 0; // geo: the floors' heights as last drawn; EX: the strip the picture box has on top of the old one (story.css)
  var CLK = [0, 0, 0, 0, 0, 0], WKS = [0, 0, 0, 0, 0, 0], CL = 0, CROSS = 0, MARK = 0.493; // how long each layer has been working, the climbing lights' own slow time, the hall's crossing light. MARK: from the mark's centre to the line above or below it, per unit of its box
  var ease = function (v, n) { return 1 - Math.pow(1 - c01(v), n); };
  /* THE SERVERS' ENTRANCE: one GPU server slides out of a rack in the layer below, lifts and grows into its own layer, as wide as the others.
     t 0..1 is its piece of scroll. Returns where it stands and how large it is; g = how far it has grown. */
  var SLOT = { x: HX(236 + 24 * 11.5), y: RH * 0.62, z: HZ(670), k: 0.034 };
  function rackOut(t, y4, y5) {
    var out = smooth(t / 0.26), g = ease((t - 0.14) / 0.86, 2.7);
    return { g: g, k: Math.exp(lerp(Math.log(SLOT.k), 0, g)), x: lerp(SLOT.x, 0, g), y: lerp(y4 + SLOT.y, y5, g), z: lerp(SLOT.z - 0.03 + 0.2 * out, 0, g) };
  }
  // the slot it came from stays lit, and thin lines tie the server to it while it grows
  function drawSlot(t, r, y4, yaw, a) {
    var on = smooth(t / 0.06) * a; if (on < 0.01) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); setLayer(0, 0, y4); ctx.setLineDash([]);
    var w = 0.027, h = 0.012, z = SLOT.z, x = SLOT.x, y = SLOT.y, c = [[x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]];
    ctx.globalAlpha = on; ctx.fillStyle = light ? "rgb(" + INKC + ")" : "#fff"; ctx.beginPath(); pl(c, true); ctx.fill();
    if (BLUR) { ctx.save(); ctx.globalAlpha = on * 0.8 * GLK; ctx.filter = "blur(4px)"; ctx.lineWidth = 4; ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.beginPath(); pl(c, true); ctx.stroke(); ctx.restore(); }
    var tie = smooth((t - 0.12) / 0.14) * (1 - smooth((t - 0.6) / 0.36)) * a;
    if (tie > 0.01) {
      var p0 = pj(x - w, y, z), p1 = pj(x + w, y, z), q = [];
      LT.k = r.k; LT.ax = r.x; LT.az = r.z; LT.Y = r.y;
      [[-0.94, 0, -0.74], [0.94, 0, -0.74], [0.94, 0, 0.74], [-0.94, 0, 0.74]].forEach(function (v) { q.push(pj(v[0], v[1], v[2])); });
      var l = q[0], m = q[0]; q.forEach(function (v) { if (v[0] < l[0]) l = v; if (v[0] > m[0]) m = v; });
      ctx.globalAlpha = tie * 0.5; ctx.lineWidth = 1; ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(l[0], l[1]); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(m[0], m[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function render(force) {
    if (pen && !pen.on) return; // phones: not ready yet (getReady)
    var still = reduce.matches, p = still ? T.end : warp(shownP()), k, i;
    if (!running && moveT < 1) { moveT = 1; sides(); blend(); }
    if (!running && opT < 1) { opT = 1; openBlend(); }
    if (opened >= 0 && p < T.tag0) openLayer(-1); // scrolled away: the tapped layer closes
    lastP = p;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // the dive (the map preview's nesting math, depth 0 -> 1 only)
    var f = smoother((p - T.dive0) / (T.dive1 - T.dive0));
    // the picture box starts higher than steps 01 and 02 need (story.css), so the stack has room for the mark on top: they keep to the box they always had (Ho high, EX further down)
    var wide = !still && window.innerWidth >= 900, Ho = H - EX, PD = phone ? window.innerHeight * 0.09 : wide ? window.innerHeight * 0.13 : 0, Hs = wide ? Ho - PD : Ho;
    U = (phone ? Math.min(W * 1.15, Ho) : Math.min(W, Hs)) / 1000 * artK;
    var cx = W / 2, cy = EX + PD + (Ho - PD) * (phone ? 0.47 : 0.5);
    var s = Math.pow(S1, f), gq = (1 - 1 / s) / (1 - 1 / S1);
    var cc = P(lerp(500, A1.x, gq), lerp(500, A1.y, gq));
    var t0 = { k: s * U }; t0.ox = cx - cc.x * t0.k; t0.oy = cy - cc.y * t0.k;
    var t1 = { k: t0.k / S1 }; t1.ox = t0.ox + (A1.x - 500 / S1) * t0.k; t1.oy = t0.oy + (A1.y - 500 / S1) * t0.k;
    var a0 = 1 - sstep(0.4, 0.8, f), a1 = sstep(0.2, 0.65, f);
    if (a0 > 0.002) { setT(t0); drawMap(a0, p); noGlow(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
    if (phone && a0 > 0.002) { // the map keeps clear of the strip under the text
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "destination-out";
      var pd = EX + PD, eg = ctx.createLinearGradient(0, 0, 0, (pd + 60) * dpr);
      eg.addColorStop(0, "rgba(0,0,0," + a0 + ")"); eg.addColorStop(pd / (pd + 60), "rgba(0,0,0," + a0 + ")"); eg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = eg; ctx.fillRect(0, 0, CW, (pd + 60) * dpr); ctx.restore();
    }

    // phases
    var tilt = smoother((p - T.tilt0) / (T.tilt1 - T.tilt0));
    var lift = smooth((p - T.lift0) / (T.lift1 - T.lift0));
    var e2 = smoother((p - T.pow0) / (T.pow1 - T.pow0));
    // the story's own drop: fast at first, then settling
    var drop = function (t) { return 1 - Math.pow(1 - c01((p - t) / (T.DROP - 0.01)), 3); };
    var arr = drop(T.hall), ts = c01((p - T.srv) / (T.DROP - 0.01)), arrs = [1, 1, 1, arr, drop(T.racks), ts > 0 ? Math.max(0.004, ease((ts - 0.14) / 0.86, 2.7)) : 0];
    var a4 = still ? 1 : smoother((p - T.hole0) / (T.hole1 - T.hole0)), dim = smooth((p - T.hole0) / 0.06), back = smooth((p - T.hole0 - 0.07) / 0.09), shut = smoother((p - T.shut0) / (T.shut1 - T.shut0)); // a4: the black hole comes up; dim, back: the layers dim a little for it, then come back up (today's order); shut: the stack settles into the last step
    var line = smoother((p - T.line0) / (T.line1 - T.line0)), fin = smooth((p - T.lit0) / (T.lit1 - T.lit0)), ea = now.e * shut;

    // camera: from the plan transform (straight down) to the story's stack view ...
    var planS = 400 * t1.k, planOX = t1.ox + 500 * t1.k, planOY = t1.oy + 530 * t1.k;
    var topCam = G * (0.6 * lift + 0.7 * e2) + 0.27;
    var stS = Math.min(W * 0.36, Hs * 0.84 / (topCam * 0.866 + 1.34)) * (phone ? 1.35 : 1) * stackK; // the stack is drawn larger on phones
    var yaw = yawAt(p, wide) * Math.PI / 180, pitch = (90 - 60 * tilt - (30 - EC.pitch) * shut) * Math.PI / 180; // 30 degrees through every landing; lower only as the last step settles
    cam.sp = Math.sin(pitch); cam.cp = Math.cos(pitch); cam.sF = Math.sin(yaw); cam.cF = Math.cos(yaw);
    cam.s = lerp(planS, stS, tilt); cam.ox = lerp(planOX, W / 2, tilt); cam.oy = lerp(planOY, phone ? EX + Ho * 0.44 : H - Hs + Hs * stackY, tilt);
    cam.mid = topCam / 2;
    // ... and from there, in the same move, to where the whole stack will stand: the ground at the bottom, room above it for every layer still to come
    var floorY = cam.oy + cam.mid * cam.s * cam.cp, kc = still ? 1 : wide ? smoother((p - 0.44) / 0.21) : smoother((p - 0.3) / 0.24);
    cam.s = lerp(cam.s, EC.s * (still ? 1 : EC.hw / hw(yaw)), kc); cam.ox = lerp(cam.ox, EC.ox, kc); cam.mid = 0;
    // the first two layers stand in the middle of the free space; the picture then sinks, slowly and evenly, as the stack grows to its full height
    var u = cam.s * cam.cp, half = hd(yaw) * cam.sp * cam.s, free = EC.y1 - (wide ? EX + PD : clear.e3) - (EC.land[2] + 0.2) * u - 2 * half;
    var rise = still ? 0 : Math.max(0, free) * 0.47 * (1 - smooth((p - 0.58) / 0.62));
    cam.oy = lerp(floorY, EC.y1 - rise - EC.hd * cam.sp * EC.s - 0.03 * EC.s * cam.cp, kc); // (measured as it stands at the end, so the slow turn does not lift it)

    // heights: every layer has its place from the start; the ones still to come wait outside the picture, above its top edge
    var edge = wide || still ? 0 : lerp(clear.e3, clear.e4, sstep(1.055, 1.065, p)) * (1 - back), Y = [];
    var even = still ? 1 : lerp(1, hw(yaw) / EC.hw, kc); // the slow turn changes the scale a little (same width on screen): the gaps do not follow it, so a landed layer stands still
    for (k = 0; k < 6; k++) Y[k] = lerp(EC.land[k], now.y[k], shut) * even;
    Y[2] *= p < T.pow1 ? 0.3 * lift + 0.7 * e2 : 1;
    for (k = 3; k < 5; k++) if (arrs[k] < 1) Y[k] += (1 - arrs[k]) * Math.max(1.15, (cam.oy - Y[k] * u + half + 0.03 * u - edge) / u);
    var out = rackOut(ts, Y[4], Y[5]);
    if (ts < 1) Y[5] = out.y;
    var topY = Y[5], YL = now.L * even, lineW = line * (1 - smooth(op.v / 0.4));
    geo = Y;

    // brightness: the whole site is lit on the plan, then each layer in its own step; the earlier ones dim a little; all dim a little more as the black hole comes up, and come back once it stands
    var on1 = smooth((p - 0.44) / 0.06), past = function (t) { return smooth((p - t) / 0.06); }, land = function (a) { return smooth((a - 0.88) / 0.12); };
    var gl = [1 - on1, 1 - on1, Math.max(on1 * (1 - past(T.hall)), 1 - on1), 1 - past(T.racks), 1 - past(T.srv + 0.07), 1 - 0.6 * dim];
    var low = [0.5, 0.5, 0.62, 0.62, 0.62, 0.62];
    var wk = [0, 0, 0, 0, 0, 0], climb = [1, 1, 1, 1, 1, 1];
    for (k = 2; k < 6; k++) { wk[k] = smooth((p - WAKE[k][0]) / (WAKE[k][1] - WAKE[k][0])); climb[k] = smooth((p - CLIMB[k][0]) / (CLIMB[k][1] - CLIMB[k][0])); }
    WKS = wk;
    for (i = 0; i < 8; i++) DIE[i] = lerp(0.14, 1, smooth((p - 1.235 - i * 0.0085) / 0.014)) * (1 - 0.1 * (0.5 + 0.5 * Math.sin(CLK[5] * 1.3 + i * 0.8)));
    var lookOf = function (k) {
      var L = now.lit[k], base = lerp(low[k] - 0.1 * dim, 0.82, back), me = opened === k || opened === 0 && k === 1 && cut !== 1 ? op.v : 0, d = op.dim[k]; // d: a layer above it is open, this one steps back (only its light, it stays solid)
      return { k: k, dim: d, b: lerp(lerp(base + (1 - base) * gl[k], lerp(0.9, 1, L), fin), 1, me) * (1 - 0.68 * d), e: 1, lift: lift, glow: Math.max(gl[k] * 0.5 * (1 - fin) * (k > 2 ? land(arrs[k]) : k === 2 ? lift : 1), me * 0.5),
        lit: L * fin * (1 - 0.72 * d), out: (1 - L) * fin * (1 - me), plateA: 1, fill: 1, x: 1 - fin, wk: wk[k] };
    };

    // the scene, bottom layer first, each gap drawn just before the layer above it
    var lined = false, tagY = null, posts = (1 - fin) * (1 - 0.7 * back);
    for (k = 0; k < 6; k++) {
      if (k === 1 && ea < 0.001 || arrs[k] < 0.003 || k === 2 && a1 * (0.001 + lift) <= 0) continue;
      if (!lined && Y[k] > YL) { tagY = drawSplit(YL, lineW, a1); lined = true; }
      var gone = op.clear[k], g0 = Math.max(0, Math.floor((cam.oy - (Y[k] + 0.4) * u - half) * dpr)), g1 = Math.min(CH, Math.ceil((cam.oy - (k ? Y[k - 1] : 0) * u + half + 12) * dpr));
      var apart = gone > 0.001 && g1 > g0; if (apart) { if (pen) pen.apart(); else ctx = clearSheet(g0, g1); } // above the tapped layer: drawn apart, laid over nearly clear
      if (k > 1) {
        var lo = k === 2 ? Y[1] * (ea > 0.001 ? 1 : 0) : Y[k - 1], gate = k === 2 ? e2 : arrs[k];
        drawGap(k - 2, e2, lo, Y[k], a1 * (1 - 0.6 * op.v), gate, posts, climb[k]);
        drawPulses(k - 2, e2, lo, Y[k], a1 * (1 - op.v), smooth((gate - 0.85) / 0.15) * wk[k], p * 7 + CL * 0.13);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineWidth = 1;
      var st = lookOf(k), sa = a1;
      if (k === 0) { st.e = 0; st.plateA = 0.45 + 0.55 * tilt; st.fill = tilt; if (ea > 0.001) st.items = landItems; }
      if (k === 1) { st.plateA = ea; st.fill = ea; st.items = enStay; st.lift = lift * (1 - ea); }
      if (k === 2) { st.e = e2; st.plateA = st.fill = lift; }
      if (k === 3) { st.items = hallShell; st.shut = SHUT = 1; }
      FINE = 1; CK = k;
      setLayer(FLOOR[k], k === 2 ? e2 : 1, Y[k]);
      if (k === 5 && ts < 1) {
        drawSlot(ts, out, Y[4], yaw, a1);
        LT.k = out.k; LT.ax = out.x; LT.az = out.z; LT.Y = out.y; FINE = smooth((out.k - 0.2) / 0.3); st.plateA = st.fill = smooth((out.k - 0.35) / 0.45); st.glow *= FINE;
      } else if (k === 5 && p < T.hole0) { drawSlot(1, out, Y[4], yaw, a1 * (1 - smooth((p - T.srv - T.DROP) / 0.04))); setLayer(4, 1, Y[5]); }
      ctx.lineWidth = 1;
      drawLayer(FLOOR[k], st, sa);
      if (wk[k] > 0.01) works(k, st, sa * wk[k] * (1 - 0.45 * st.out));
      SHUT = 0; CK = 0;
      if (k === 1) { LT.ax = EN[0] * ea; LT.az = EN[1] * ea; st.items = enPad; st.plateA = 0; st.lift = ea; drawLayer(FLOOR[1], st, sa); }
      if (k === 0) { // the hall building of the site plan, part of the ground, stays there all the way
        var t = lookOf(0); t.e = 0; t.plateA = 0; t.fill = lift;
        setLayer(2, 0, 0); drawLayer(2, t, sa);
      }
      if (apart && pen) pen.together(lerp(1, CLEAR, gone));
      else if (apart) { ctx = ctx2; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = lerp(1, CLEAR, gone); ctx.drawImage(gctx.canvas, 0, g0, CW, g1 - g0, 0, g0, CW, g1 - g0); ctx.globalAlpha = 1; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    }
    if (!lined) tagY = drawSplit(YL, lineW, a1);
    LIT = OUT = WK = 0;
    // gas and power pulses on the plan (until it lifts apart)
    var pa = a1 * (1 - lift);
    if (pa > 0.01) {
      setLayer(0, 0, 0);
      var gp = pointAt(gasPath.p, gasPath.L, (p * 9) % 1), ep = pointAt(powerPath.p, powerPath.L, (p * 9 + 0.5) % 1);
      [gp, ep].forEach(function (q) { var s2 = pj(QX(q.x), 0, QZ(q.y)); pulse(s2[0], s2[1], pa); });
    }
    if (!still) { // the picture's soft edges
      var ke = wide ? smooth((p - 0.605) / 0.03) : p > 0.6 ? 1 : 0, open0 = 1 - smooth((p - 0.3) / 0.2), e0 = wide ? lerp(EX + PD, 0, ke) : ke ? edge : EX, e9 = e0 + (wide ? lerp(Hs * 0.1, 30, ke) : ke ? 22 : Math.max(1, 0.14 * Ho * open0)), ew;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "destination-out";
      ew = ctx.createLinearGradient(0, 0, 0, e9 * dpr); ew.addColorStop(0, "#000"); ew.addColorStop(c01(e0 / e9), "#000"); ew.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = ew; ctx.fillRect(0, 0, CW, e9 * dpr);
      if (!wide && open0 > 0.002) { // the map's soft bottom edge opens as the plan tilts
        var bh = 0.08 * Ho * open0; ew = ctx.createLinearGradient(0, (H - bh) * dpr, 0, H * dpr); ew.addColorStop(0, "rgba(0,0,0,0)"); ew.addColorStop(1, "#000");
        ctx.fillStyle = ew; ctx.fillRect(0, (H - bh) * dpr, CW, bh * dpr + 1);
      }
      ctx.restore();
    }
    drawLabels(t0, a0, a1 * (1 - smooth(tilt * 4)) * sstep(0.84, 0.97, f));
    drawNames(p, Y, u, yaw, gl, fin, ea, wide, a1, back, shut);
    var tg = smooth((p - T.tag0) / (T.tag1 - T.tag0)); put(split, "opacity", (tg * arm() * (1 - smooth(op.v / 0.25))).toFixed(3));
    if (tg > 0 && tagY != null) { put(split, "left", EC.x1.toFixed(1) + "px"); put(split, "top", tagY.toFixed(1) + "px"); } // the two words end where the line ends
    names.classList.toggle("tap", p >= T.end - 0.012);

    // the black hole overlaps the back of the servers, as on the live page: 0.42 of its size below where its lower line would rest on their back corner
    spx = EC.hole * EC.s; hole.x = cam.ox; hole.y = cam.oy - topY * u - half + 3 - MARK * spx + 0.42 * spx;
    hole.f = a4; hole.a = a1 * (1 - 0.6 * op.v);
    placeHole();

    var idx = still ? -1 : slideFor(p);
    if (idx !== lastIdx || force) {
      lastIdx = idx;
      for (k = 0; k < slides.length; k++) slides[k].classList.toggle("on", idx === -1 || k === idx);
      for (i = 0; i < ticks.length; i++) ticks[i].classList.toggle("on", idx === -1 || i < idx);
    }
    for (k = 0; k < slides.length; k++) {
      var tx = wide && k === 4 ? SIDE : TEXT[k], v = still ? 1 : c01((p - tx[0]) / (tx[1] - tx[0])) * (1 - c01((p - tx[2]) / (tx[3] - tx[2])));
      if (slides[k]._v === v) continue;
      slides[k]._v = v; slides[k].style.setProperty("--in", v.toFixed(3)); slides[k].style.visibility = v > 0 || slides[k] === lastS ? "visible" : "hidden";
    }
    if (pen && !pen.flush()) { penTries = 9; choosePen(); render(false); } // no graphics chip after all: the canvas, as before
  }
  // A thin line from each floor's edge to its name, then the name. Both draw in with the scroll once the floor has landed.
  function put(el, what, v) { var k = "_" + what; if (el[k] !== v) { el[k] = v; el.style[what] = v; } }
  function drawNames(p, Y, u, yaw, gl, fin, ea, wide, sceneA, back, shut) {
    var x0 = cam.ox + sideOf(yaw) * cam.s + 3, nx = wide ? cam.ox + hw(yaw) * cam.s + EC.lead : EC.nx, up = now.up * shut, k; // up: the longest name moves up a little where floors are close
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.setLineDash([]); ctx.lineWidth = 1;
    for (k = 0; k < 6; k++) {
      var t = c01((p - NAME[k][0]) / (NAME[k][1] - NAME[k][0])), li = nameEls[k], y = cam.oy - Y[k] * u;
      var a = lerp(lerp(0.7, 1, lerp(k > 1 ? Math.max(gl[k], back * 0.8) : 0, now.lit[k], fin)), 0.6, Math.max(op.dim[k], op.clear[k]));
      if (opened === k) a = lerp(a, 1, op.v);
      a *= k === 1 ? ea : 1;
      put(li, "opacity", (smooth((t - 0.35) / 0.65) * a).toFixed(3));
      if (t <= 0 || a <= 0) continue;
      put(li, "transform", "translate(" + nx.toFixed(1) + "px," + (y - (k === 5 ? up : 0)).toFixed(1) + "px) translateY(-50%)");
      ctx.globalAlpha = sceneA * a; ctx.strokeStyle = "rgba(" + INKC + ",.7)";
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, nx - (phone ? 3 : 7), smooth(t / 0.6)), y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (p >= T.end - 0.012 && moveT >= 1) touchZones(function (k) { return cam.oy - Y[k] * u - (k === 5 ? up : 0); });
    if (names._e !== ea.toFixed(3)) names.style.setProperty("--e", names._e = ea.toFixed(3)); // the ground's name: "Land + energy", or "Land" once the energy has its own floor
    if (hint) { put(hint, "opacity", smooth((p - T.lit1) / (T.end - T.lit1)).toFixed(3)); if (p > T.lit1) put(hint, "transform", "translate(" + nx.toFixed(1) + "px," + (cam.oy + (EC.nh[0] || 36) / 2 + (phone ? 7 : 12)).toFixed(1) + "px)"); }
  }
  // What a finger reaches around each name: 44 px; where names stand closer, two of them meet in the middle of the space between their letters.
  var zoned = "";
  function touchZones(yOf) {
    var ks = [5, 4, 3, 2, 1, 0].filter(function (k) { return k !== 1 || cut === 1; }), ys = ks.map(function (k) { return Math.round(yOf(k)); }), key = cut + "/" + ys.join();
    if (key === zoned) return;
    zoned = key;
    var hs = ks.map(function (k) { return nameBtns[k].offsetHeight; }), half = function (i, j) { return (Math.abs(ys[i] - ys[j]) + (hs[i] - hs[j]) / 2) / 2; };
    ks.forEach(function (k, i) {
      var a = i ? half(i, i - 1) : 99, b = i < ks.length - 1 ? half(i, i + 1) : 99, zb = Math.min(b, 22), zt = Math.min(a, 44 - zb); zb = Math.min(b, 44 - zt);
      nameBtns[k].style.setProperty("--zt", zt.toFixed(1) + "px"); nameBtns[k].style.setProperty("--zb", zb.toFixed(1) + "px");
    });
  }
  function pulse(x, y, a) {
    if (a < 0.01) return;
    if (BLUR) { ctx.save(); ctx.globalAlpha = a * 0.6 * GLK; ctx.fillStyle = "rgb(" + INKC + ")"; ctx.filter = "blur(5px)"; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fill(); ctx.restore(); }
    ctx.globalAlpha = a; ctx.fillStyle = light ? "rgb(" + INKC + ")" : "#fff"; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  }
  // Risers: gas up from the ground to the generator yard, power up from the yard to the hall, and on up to the racks and the servers.
  var RISERS = [
    { lo: [0, [QX(876), QZ(818)]], hi: [1, [QX(842.4), QZ(551.2)]] },
    { lo: [1, [QX(815), QZ(311)]], hi: [2, [HX(830), HZ(164)]] }
  ];
  function riserEnds(g, e2, lo, hi) {
    if (g > 1) { var q = [HX(830), HZ(164)]; return [[q[0], lo, q[1]], [q[0], hi, q[1]]]; }
    var r = RISERS[g];
    setLayer(r.lo[0], r.lo[0] === 1 ? e2 : 1, lo); var a = world(r.lo[1][0], 0, r.lo[1][1]);
    setLayer(r.hi[0], r.hi[0] === 1 ? e2 : 1, hi); var b = world(r.hi[1][0], 0, r.hi[1][1]);
    return [a, b];
  }
  // climb: how far the light has come up this riser (1 = all the way)
  function drawGap(g, e2, lo, hi, sceneA, gate, posts, climb) {
    var up = smooth((gate - 0.8) / 0.2);
    if (up < 0.02) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var e = riserEnds(g, e2, lo, hi), tip = [lerp(e[0][0], e[1][0], climb), lerp(e[0][1], e[1][1], climb), lerp(e[0][2], e[1][2], climb)];
    setLayer(0, 0, 0);
    // faint corner columns
    ctx.globalAlpha = sceneA * up;
    ctx.beginPath();
    [[-1, -ZP], [1, -ZP], [-1, ZP], [1, ZP]].forEach(function (q) { pl([[q[0], lo, q[1]], [q[0], hi - 0.03, q[1]]]); });
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(" + INKC + "," + (0.22 * posts).toFixed(3) + ")"; ctx.setLineDash([2, 6]); ctx.stroke(); ctx.setLineDash([]);
    if (climb < 1) { ctx.beginPath(); pl([e[0], e[1]]); ctx.strokeStyle = "rgba(" + INKC + ",.3)"; ctx.stroke(); }
    // the riser itself, with a glow
    if (climb > 0) {
      ctx.beginPath(); pl([e[0], tip]);
      if (BLUR) { ctx.save(); ctx.globalAlpha = sceneA * up * 0.5 * GLK; ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.lineWidth = 6; ctx.filter = "blur(4px)"; ctx.stroke(); ctx.restore(); }
      ctx.globalAlpha = sceneA * up; ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.lineWidth = 1.3; ctx.stroke();
      if (climb < 1) { var q = pj(tip[0], tip[1], tip[2]); pulse(q[0], q[1], sceneA * up * smooth(climb / 0.1)); }
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
  function drawPulses(g, e2, lo, hi, sceneA, up, ph) {
    if (up < 0.02) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var e = riserEnds(g, e2, lo, hi);
    setLayer(0, 0, 0);
    for (var k = 0; k < 2; k++) {
      var tt = (ph + k / 2 + g * 0.25) % 1, q = pj(lerp(e[0][0], e[1][0], tt), lerp(e[0][1], e[1][1], tt), lerp(e[0][2], e[1][2], tt));
      pulse(q[0], q[1], sceneA * up * Math.sin(Math.PI * tt));
    }
  }
  /* What a layer does once the light has reached it. Called right after the layer is drawn, on its own transform. a = how strongly. */
  function works(k, st, a) {
    var i, ink = "rgb(" + INKC + ")";
    ctx.setLineDash([]);
    if (k === 2) { // power runs from the generators to the switchgear and out to the riser
      ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.globalAlpha = a * 0.9;
      ctx.setLineDash([5, 13]); ctx.lineDashOffset = -CLK[2] * 13;
      ctx.beginPath(); pl([Q(690, 525, 0.002), Q(690, 400, 0.002), Q(722, 400, 0.002)]); pl([Q(759, 364, 0.002), Q(780, 364, 0.002)]); pl([Q(759, 419, 0.002), Q(780, 419, 0.002)]); ctx.stroke();
    } else if (k === 3) { // a soft light crosses the eight modules, from the riser's side to the far end
      var run = wkCross(), y1 = WH;
      if (run > 0 && run < 1) for (i = 0; i < HALLS; i++) {
        var c = 1 - Math.abs((HALLS - 0.5 - i) - lerp(-1.6, HALLS + 1.6, run)) / 1.6; if (c <= 0) continue;
        var xa = lerp(WX0, WX1, i / HALLS), xb = lerp(WX0, WX1, (i + 1) / HALLS);
        ctx.globalAlpha = a * smooth(c) * 0.34; ctx.fillStyle = ink;
        ctx.beginPath(); pl([[xa, 0, WZ1], [xb, 0, WZ1], [xb, y1, WZ1], [xa, y1, WZ1]], true); ctx.fill();
        ctx.globalAlpha *= 0.45; ctx.beginPath(); pl([[xa, y1 + 0.008, WZ0], [xb, y1 + 0.008, WZ0], [xb, y1 + 0.008, WZ1], [xa, y1 + 0.008, WZ1]], true); ctx.fill();
      }
    } else if (k === 4) { // coolant moves along the racks, over each aisle and back
      ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.globalAlpha = a * 0.9; ctx.setLineDash([6, 12]);
      pods.forEach(function (y0) {
        ctx.lineDashOffset = CLK[4] * 12; ctx.beginPath(); pl([Hp(236, y0 + 38, RH + 0.014), Hp(764, y0 + 38, RH + 0.014)]); ctx.stroke();
        ctx.lineDashOffset = -CLK[4] * 12; ctx.beginPath(); pl([Hp(236, y0 + 49, RH + 0.014), Hp(764, y0 + 49, RH + 0.014)]); ctx.stroke();
      });
    } else if (k === 5) { // and through the server's own pipe pair
      ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.globalAlpha = a * 0.8 * smooth((lastP - 1.3) / 0.03); ctx.setLineDash([7, 14]);
      ctx.lineDashOffset = -CLK[5] * 12; ctx.beginPath(); pl([[-0.87, 0.092, -0.05], [0.87, 0.092, -0.05]]); ctx.stroke();
      ctx.lineDashOffset = CLK[5] * 12; ctx.beginPath(); pl([[-0.87, 0.092, 0.05], [0.87, 0.092, 0.05]]); ctx.stroke();
    }
    ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
  // the hall's light: its first crossing follows the scroll, then one crossing every 8 seconds
  function wkCross() { return WKS[3] < 1 ? WKS[3] : c01((CROSS % 8 - 3) / 3); }

  /* =====================================================================
     THE PEN (phones). On a phone the scene is not drawn with the browser's canvas. The same calls (path, stroke, fill, dash, soft light) are only written down
     here, and the finished picture goes to the graphics chip in a handful of draws. Every line keeps its place, width and brightness, so the story's own code
     does not know the difference. Computers, tablets, the layout without motion and phones without a graphics chip use the canvas itself, as before.
     One piece of a line, or one four-cornered face = 16 numbers: the point before, its start, its end, the point after (x, y, z each) | tone and light, half its
     width, its length so far (or its blur), its dash (or what else it is: FACE, FLAT, HAZE, BALL, SPOT, FAN, EDGE). On the flat picture a point is x, 0, y; the parts of a
     layer (pen.item) are kept in the layer's own units, as long as they look the same, and the graphics chip works out where they stand as the camera moves.
     ===================================================================== */
  var pen = null, penTries = 0, BK = 1; // pen: the pen while it is in use (ctx is then the pen); BK: the brightness of the layer being drawn
  // what a piece is: a face with smooth edges; a blurred line; a blurred dot; a face without smooth edges (its outline covers them); a small square facing the reader;
  // a side of a turning blade; the lower edge of a box, or a post (its length so far = how high it is: seen from above it fades into the edge over it)
  var FACE = -1, HAZE = -2, BALL = -3, FLAT = -4, SPOT = -5, FAN = -6, EDGE = -7;
  var PENV = "precision highp float;attribute vec2 c;attribute vec3 p,a,b,n;attribute vec4 l;uniform vec4 X,Y,Z;uniform vec3 R;uniform vec2 K;varying vec4 v,w;varying vec3 k;" +
    "vec2 at(vec3 q){return vec2(X.x+dot(X.yzw,q),Y.x+dot(Y.yzw,q))*R.z;}" +
    "vec2 un(vec2 d){float l=length(d);return l<1e-3?vec2(0.):d/l;}" +
    "vec2 fan(float j){j=mod(j,3.);float e=a.y+a.z*K.y+b.x+(j>1.5?.5:0.),r=j<.5?0.:a.x*(j>1.5?.7:.85);return at(p+vec3(r*cos(e),0.,r*sin(e)));}" +
    "vec4 eg(vec2 x,vec2 y,float g){vec2 d=un(y-x);return vec4(vec2(-d.y,d.x)*g,x);}" +
    "float ds(vec4 e,vec2 x){return dot(e.xy,e.xy)<.5?99.:dot(x-e.zw,e.xy);}" +
    "void main(){vec4 s=Z.y>0.?vec4(Z.xy,l.x*Z.z,Z.w):l;vec2 P=at(p),A=at(a),B=at(b),N=at(n),x;float q=abs(s.x),t=floor(q*.5),h=s.y*R.z;q-=2.*t;k=vec3(t/200.,s.x<0.?q:min(1.,q*2.*K.x),0.);if(s.w==-6.){A=fan(b.y);B=fan(b.y+1.);P=N=fan(b.y+2.);if(b.y>.5&&k.y<.9&&a.x*length(X.yw)*R.z<4.)k.y*=.5;s.w=0.;}if(s.w==-7.){k.y*=min(1.,abs(Y.z*s.z)*.5/s.y);s.w=0.;}w=vec4(1.,1.,s.zw);" +
    "if(s.w==-1.||s.w==-4.){vec2 d=B-P,f=N-A;float g=d.x*f.y-d.y*f.x<0.?-1.:1.;vec4 e0=eg(P,A,g),e1=eg(A,B,g),e2=eg(B,N,g),e3=eg(N,P,g),i,j;" +
    "if(c.y<0.){if(c.x<.5){x=P;i=e3;j=e0;}else{x=A;i=e0;j=e1;}}else{if(c.x>.5){x=B;i=e1;j=e2;}else{x=N;i=e2;j=e3;}}" +
    "k.z=2.;if(s.w>-2.){k.z=1.;d=i.xy+j.xy;float z=dot(i.xy,i.xy)<.5||dot(j.xy,j.xy)<.5?1.:max(dot(d,d)*.5,.3);x-=d*.75/z;}v=vec4(ds(e0,x),ds(e1,x),ds(e2,x),ds(e3,x));}" +
    "else if(s.w==-5.){vec2 o=vec2(c.x*2.-1.,c.y)*(h+1.);x=A+o;k.z=1.;v=vec4(h+o.y,h-o.x,h-o.y,h+o.x);}" +
    "else{vec2 d=B-A;float L=length(d),e=h+1.;vec2 u=L<1e-3?vec2(1.,0.):d/L,m=vec2(-u.y,u.x);if(s.w<-.5){k.z=s.w<-2.5?4.:3.;w.z=s.z*R.z;w.x=s.w<-2.1?0.:h;w.y=s.w<-2.25?h:w.x;e=h+3.*w.z;}" +
    "x=A+u*(c.x*L+(c.x*2.-1.)*e)+m*(c.y*e);v=vec4(dot(x-A,u),dot(x-A,m),L,h);" +
    "if(k.z<.5){d=un(A-P);if(dot(d,d)>.5)w.x=dot(x-A,un(d+u));d=un(N-B);if(dot(d,d)>.5){d=un(u+d);if(dot(d,d)>.5)w.y=-dot(x-B,d);}}}" +
    "gl_Position=a.y>9e5?vec4(2.,2.,0.,1.):vec4(x.x*R.x-1.,1.-x.y*R.y,0.,1.);}";
  var PENF = "precision highp float;uniform vec3 G,I;uniform float D;varying vec4 v,w;varying vec3 k;" +
    "float E(float x){float y=abs(x),t=1./(1.+.47047*y);y=1.-t*(.3480242+t*(-.0958798+t*.7478556))*exp(-y*y);return x<0.?-y:y;}" +
    "void main(){float g=1.;if(k.z<.5){if(w.x<-.01&&v.x<0.||w.y<=0.&&v.x>v.z)discard;float o=max(max(-v.x,v.x-v.z),0.);" +
    "if(w.w>0.){float n=floor(w.w/64.)*D,T=n+mod(w.w,64.)*D,t=mod(w.z+clamp(v.x,0.,v.z),T);o=max(o,t<n?0.:min(t-n,T-t));}" +
    "g=clamp(max(v.w,.5)+(v.z<.01&&v.w>1.5?.62:.5)-length(vec2(o>0.?o+.3:0.,v.y)),0.,1.)*min(1.,v.w*2.);}" +
    "else if(k.z<1.5){vec4 q=clamp(v+.5,0.,1.);g=max(0.,q.x+q.z-1.)*max(0.,q.y+q.w-1.);}" +
    "else if(k.z>3.5){float r=v.w/w.z;g=(1.-exp(-r*r*.5))*exp(-pow(length(v.xy)/(w.z*(1.4+r*(.21*r-.0137))),2.3314+r*(.2832*r-.5801)));}" +
    "else if(k.z>2.5){float q=1.4142*w.z;g=.25*(E((v.y+v.w)/q)-E((v.y-v.w)/q))*(E((v.x+w.x)/q)-E((v.x-v.z-w.y)/q));}" +
    "g*=k.y;gl_FragColor=vec4((k.x>1.07?vec3(1.):mix(G,I,k.x))*g,g);}";
  // whole surfaces: a soft edge (J.x 0: straight, 1: round, with up to 8 stops), a sheet laid over (2: as light in the ink's tone, 3: as it is), one pass of a blur (4)
  var SHV = "precision highp float;attribute vec2 c;uniform vec4 Q;uniform vec2 R;varying vec2 x;void main(){x=vec2(mix(Q.x,Q.z,c.x),mix(Q.y,Q.w,c.y*.5+.5));gl_Position=vec4(x.x*R.x-1.,1.-x.y*R.y,0.,1.);}";
  var SHF = "precision highp float;uniform sampler2D S;uniform vec2 R;uniform vec4 J,L;uniform vec3 G;uniform float O[8],A[8];varying vec2 x;" +
    "void main(){vec2 u=vec2(x.x*R.x*.5,1.-x.y*R.y*.5);if(J.x<1.5){float t=J.x<.5?(x.y-L.y)/L.z:length(x-L.xy)/L.z,a=A[0];for(int i=1;i<8;i++)a=mix(a,A[i],clamp((t-O[i-1])/max(O[i]-O[i-1],1e-5),0.,1.));gl_FragColor=vec4(G*a,a);}" +
    "else if(J.x<2.5)gl_FragColor=vec4(G,1.)*texture2D(S,u).a*J.y;else if(J.x<3.5)gl_FragColor=texture2D(S,u)*J.y;" +
    "else{float s=0.,z=0.,q;for(int i=-7;i<8;i++){q=float(i);q=exp(-q*q/(2.*J.y*J.y));s+=q;z+=q*texture2D(S,u+L.xy*float(i)).a;}gl_FragColor=vec4(z/s);}}";
  function makePen() {
    var M = 1, E = 0, F = 0, PX = new Float32Array(12288), np = 0, SS = [], CL = [], KS = [], HS = [], ns = 0, disc = null;
    var D = new Float32Array(16 * 12288), n = 0, top = [], cur = top, over = [], saved = [], inks = {}, inksOf = null, IDENT = [0, 1, 0, 0, 0, 0, 0, 1];
    var T = new Float32Array(0), el = null, g = null, P = null, SH = null, buf = null, quad = null, made = false, sheets = [], full = [], tmp = [], used = null;
    var deep = false, ax, bx, bz, by, ay, cy, bw, how = 0; // deep: writing in the layer's own units; then where one of its points stands on the picture (proj); how: which sides are seen, the tone and the density
    var q = { on: false, globalAlpha: 1, lineWidth: 1, strokeStyle: "#000", fillStyle: "#000", filter: "none", shadowBlur: 0, shadowColor: "transparent", lineDashOffset: 0, globalCompositeOperation: "source-over", dash: null };
    var KEEP = ["globalAlpha", "lineWidth", "strokeStyle", "fillStyle", "filter", "shadowBlur", "shadowColor", "lineDashOffset", "globalCompositeOperation", "dash"];
    q.save = function () { var o = { M: M, E: E, F: F }; KEEP.forEach(function (k) { o[k] = q[k]; }); saved.push(o); };
    q.restore = function () { var o = saved.pop(); M = o.M; E = o.E; F = o.F; KEEP.forEach(function (k) { q[k] = o[k]; }); };
    q.setTransform = function (a, b, c, d, e, f) { M = a; E = e; F = f; };
    q.setLineDash = function (d) { q.dash = d.length ? d : null; };
    // ---- the path ----
    q.beginPath = function () { np = ns = 0; disc = fan = null; };
    function start(kind) { SS[ns] = np; CL[ns] = 0; HS[ns] = 0; KS[ns++] = kind; }
    function add(x, y, z) { var i = 3 * np++; if (i + 3 > PX.length) { var o = PX; PX = new Float32Array(2 * o.length); PX.set(o); } PX[i] = x; PX[i + 1] = y; PX[i + 2] = z; }
    function on(x, y, z) { var i = 3 * np - 3, u = x - PX[i], v = y - PX[i + 1], w = z - PX[i + 2]; if (u * u + v * v + w * w > (deep ? 1e-10 : 1e-4)) add(x, y, z); }
    q.moveTo = function (x, y) { start(0); add(x * M + E, 0, y * M + F); };
    q.lineTo = function (x, y) { on(x * M + E, 0, y * M + F); };
    q.closePath = function () { if (ns) CL[ns - 1] = 1; };
    q.arc = function (x, y, r) { disc = [x * M + E, y * M + F, r * M]; }; // always a whole circle here
    // ---- the site in 3D: pj() for many points at once ----
    function proj() {
      var k = LT.k, s = cam.s * M, u = LT.ax - k * LT.px, w = LT.az - k * LT.pz;
      ax = E + M * cam.ox + s * (u * cam.cF - w * cam.sF); bx = s * k * cam.cF; bz = -s * k * cam.sF;
      ay = F + M * cam.oy - s * cam.cp * (LT.Y - cam.mid) + s * cam.sp * (u * cam.sF + w * cam.cF); by = -s * k * cam.cp; cy = s * cam.sp * k * cam.sF; bw = s * cam.sp * k * cam.cF;
    }
    function put(x, y, z, first) { if (!deep) { var u = ax + bx * x + bz * z; z = ay + cy * x + by * y + bw * z; x = u; y = 0; } if (first) add(x, y, z); else on(x, y, z); }
    q.pl = function (pts, close) {
      if (!deep) proj(); start(close ? 0 : 2); HS[ns - 1] = pts.low || 0; // (low: how far under the line it belongs to)
      for (var i = 0; i < pts.length; i++) put(pts[i][0], pts[i][1], pts[i][2], !i);
      if (close) CL[ns - 1] = 1;
    };
    var fan = null;
    q.blades = function () { fan = arguments; }; // the four blades of a fan on a flat top: x, y, z, radius, where they start, how fast they turn. The graphics chip turns them
    function blades(code, h) {
      for (var i = 0, j, k; i < 4; i++) for (j = 0; j < 3; j++) { room(1); k = 16 * n++; D[k] = fan[0]; D[k + 1] = fan[1]; D[k + 2] = fan[2]; D[k + 3] = fan[3]; D[k + 4] = fan[4]; D[k + 5] = fan[5]; D[k + 6] = i * 1.5708; D[k + 7] = j; D[k + 8] = D[k + 9] = D[k + 10] = D[k + 11] = 0; D[k + 12] = code; D[k + 13] = h; D[k + 14] = 0; D[k + 15] = FAN; }
    }
    // the three faces of a box that show: filled as faces, drawn as the top and the edges below it (so no edge is drawn twice)
    q.box = function (x0, x1, y0, y1, z0, z1) {
      if (!deep) proj(); var xf = cam.sF > 0 ? x1 : x0, xo = cam.sF > 0 ? x0 : x1, zf = cam.cF > 0 ? z1 : z0, zo = cam.cF > 0 ? z0 : z1;
      start(1); put(xf, y0, zo, 1); put(xf, y0, zf); put(xf, y1, zf); put(xf, y1, zo);
      start(1); put(xo, y0, zf, 1); put(xf, y0, zf); put(xf, y1, zf); put(xo, y1, zf);
      start(1); put(xo, y1, zo, 1); put(xf, y1, zo); put(xf, y1, zf); put(xo, y1, zf);
      start(2); CL[ns - 1] = 1; put(xo, y1, zo, 1); put(xf, y1, zo); put(xf, y1, zf); put(xo, y1, zf);
      start(2); HS[ns - 1] = y1 - y0; put(xf, y1, zo, 1); put(xf, y0, zo); put(xf, y0, zf); put(xo, y0, zf); put(xo, y1, zf);
      start(2); HS[ns - 1] = y1 - y0; put(xf, y1, zf, 1); put(xf, y0, zf);
    };
    // ---- writing pieces down ----
    function open() { var c = cur[cur.length - 1]; if (!c || c.k || c.b !== n) cur.push(c = { k: 0, a: n, b: n, U: IDENT, K: 1 }); return c; }
    function room(m) { if (16 * (n + m) > D.length) { var o = D; D = new Float32Array(Math.max(2 * o.length, 16 * (n + m))); D.set(o); } }
    function piece(p, a, b, c, code, h, s, kind) { // p, a, b, c: which points of the path
      room(1); var i = 16 * n++; p *= 3; a *= 3; b *= 3; c *= 3;
      D[i] = PX[p]; D[i + 1] = PX[p + 1]; D[i + 2] = PX[p + 2]; D[i + 3] = PX[a]; D[i + 4] = PX[a + 1]; D[i + 5] = PX[a + 2]; D[i + 6] = PX[b]; D[i + 7] = PX[b + 1]; D[i + 8] = PX[b + 2]; D[i + 9] = PX[c]; D[i + 10] = PX[c + 1]; D[i + 11] = PX[c + 2];
      D[i + 12] = code; D[i + 13] = h; D[i + 14] = s; D[i + 15] = kind;
    }
    function spot(x, y, z, code, h, s, kind) { room(1); var i = 16 * n++, j; for (j = 0; j < 12; j += 3) { D[i + j] = x; D[i + j + 1] = y; D[i + j + 2] = z; } D[i + 12] = code; D[i + 13] = h; D[i + 14] = s; D[i + 15] = kind; }
    function same(i, j) { i *= 3; j *= 3; var u = PX[i] - PX[j], v = PX[i + 1] - PX[j + 1], w = PX[i + 2] - PX[j + 2]; return u * u + v * v + w * w < (deep ? 1e-10 : 1e-4); }
    function segs(code, h, blur) {
      var d = q.dash, kind = blur ? ns > 1 || CL[0] ? HAZE - 0.2 : HAZE : dashes(), arms = blur && ns > 1, z = h + 2 + 3 * (blur || 0), k, j, s, u, v;
      for (k = 0; k < ns; k++) {
        if (KS[k] === 1) continue;
        var i0 = SS[k], m = (k + 1 < ns ? SS[k + 1] : np) - i0, shut = CL[k]; if (m < 2) continue;
        if (m > 2 && same(i0, i0 + m - 1)) { shut = 1; m--; } if (m === 2) shut = 0;
        var low = HS[k] && !blur && !kind, look = low && !deep ? -(2 * Math.floor(-code / 2) + (-code % 2) * Math.min(1, Math.abs(by * HS[k]) / (2 * h))) : code; // (code is written as minus the look here)
        for (j = 0, s = kind > 0 ? q.lineDashOffset * M : low ? HS[k] : blur || 0; j < (shut ? m : m - 1); j++) {
          var ia = i0 + j, ib = j + 1 < m ? ia + 1 : i0, a = 3 * ia, b = 3 * ib;
          if (deep || !(PX[a + 2] < -z && PX[b + 2] < -z || PX[a + 2] > CH + z && PX[b + 2] > CH + z || PX[a] < -z && PX[b] < -z || PX[a] > CW + z && PX[b] > CW + z))
            piece(j ? ia - 1 : shut ? i0 + m - 1 : ia, ia, ib, j + 2 < m ? ia + 2 : shut ? i0 + (j + 2) % m : ib, look, h, s, low && deep ? EDGE : arms && m === 2 ? HAZE - 0.3 : kind);
          if (kind > 0) { u = PX[b] - PX[a]; v = PX[b + 2] - PX[a + 2]; if (deep) { d = PX[b + 1] - PX[a + 1]; a = bx * u + bz * v; v = cy * u + by * d + bw * v; u = a; } s += Math.sqrt(u * u + v * v); }
        }
      }
    }
    // a colour as [how far from the page's tone to the ink's, light, its numbers]
    function ink(s) {
      if (inksOf !== light) { inks = {}; inksOf = light; }
      var o = inks[s]; if (o) return o;
      var v = s === "transparent" ? [0, 0, 0, 0] : s.charAt(0) === "#" ? (s.length < 5 ? [1, 2, 3].map(function (i) { return parseInt(s.charAt(i), 16) * 17; }) : [1, 3, 5].map(function (i) { return parseInt(s.substr(i, 2), 16); })) : s.slice(s.indexOf("(") + 1).split(",").map(parseFloat);
      return (inks[s] = [Math.round(Math.max(0, light ? (255 - v[0]) / 244 : (v[0] - 5) / 231) * 200), v.length > 3 ? v[3] : 1, v]);
    }
    function code(t, a) { return -(2 * t + Math.min(1, a)); }
    function blurred() { return q.filter === "none" ? 0 : parseFloat(q.filter.slice(5)); }
    // soft light of a whole drawing: drawn on a small sheet, blurred there, laid under what comes next
    function hazy(blur, t, a, draw) { var c = { k: 1, list: [], s: blur, t: t, a: a }; cur.push(c); over.push(cur); cur = c.list; draw(); cur = over.pop(); }
    function write(draw) { var r = open(); draw(); r.b = n; }
    function ring(code, h, blur) { // the outline of a circle
      var m = Math.max(12, Math.min(64, Math.ceil(disc[2] * 1.5))), i, was = [np, ns]; ns = 0; start(2); SS[0] = np; CL[0] = 1;
      for (i = 0; i < m; i++) add(disc[0] + disc[2] * Math.cos(i / m * 6.283185), 0, disc[1] + disc[2] * Math.sin(i / m * 6.283185)); segs(code, h, blur); np = was[0]; ns = was[1];
    }
    q.stroke = function (path, upto) { var c = ink(q.strokeStyle); q.line(c[0], c[1], path, upto); };
    function dashes() { return q.dash ? 64 * Math.round(q.dash[0] * M / dpr) + Math.round(q.dash[1] * M / dpr) : 0; }
    q.line = function (t, a, path, upto) { // finer lines on phones, that much stronger: see finer()
      var blur = blurred(), ga = blur ? q.globalAlpha : Math.min(1, q.globalAlpha / PHONE_LW), h = q.lineWidth * PHONE_LW * M / 2, al, sh;
      if (deep) { al = ga < 1 ? code(t, c01(a * BK) * ga) : 2 * t + a / 2; if (fan) blades(al, h); else segs(al, h, 0); return; }
      al = c01(a) * ga; if (al < 0.002) return;
      var fixed = path && { k: 3, p: path, c: code(t, al), h: h, U: [E, M, 0, 0, F, 0, 0, M], d: dashes(), upto: upto || 1e9 };
      if (q.shadowBlur && path) { sh = ink(q.shadowColor); if (sh[1] > 0.002) hazy(q.shadowBlur / 2, sh[0], al * sh[1], function () { cur.push({ k: 3, p: path, c: code(200, 1), h: h, U: fixed.U, d: 0, upto: fixed.upto }); }); }
      if (path) { cur.push(fixed); return; }
      if (q.shadowBlur) { sh = ink(q.shadowColor); if (sh[1] > 0.002) hazy(q.shadowBlur / 2, sh[0], al * sh[1], function () { write(function () { if (disc) ring(code(200, 1), h, 0); else segs(code(200, 1), h, 0); }); }); }
      if (blur && (np > 12 || np === 4)) hazy(blur, t, al, function () { write(function () { segs(code(200, 1), h, 0); }); });
      else write(function () { if (disc) ring(code(t, al), h, blur); else segs(code(t, al), h, blur); });
    };
    q.fill = function () {
      var c = ink(q.fillStyle), al = c[1] * q.globalAlpha, blur = blurred(); if (al < 0.002) return;
      if (deep) { faces(code(c[0], al)); return; }
      if (disc && q.shadowBlur) { var sh = ink(q.shadowColor); hazy(q.shadowBlur / 2, sh[0], al * sh[1], function () { write(function () { spot(disc[0], 0, disc[1], code(200, 1), disc[2], 0, 0); }); }); }
      write(function () { if (disc) spot(disc[0], 0, disc[1], code(c[0], al), disc[2], blur, blur ? BALL : 0); else faces(code(c[0], al)); });
    };
    function faces(w) {
      for (var k = 0; k < ns; k++) {
        if (KS[k] === 2) continue; var i0 = SS[k], m = (k + 1 < ns ? SS[k + 1] : np) - i0, t; if (m > 3 && same(i0, i0 + m - 1)) m--; if (m < 3) continue;
        if (m < 5) piece(i0, i0 + 1, i0 + 2, m > 3 ? i0 + 3 : i0 + 2, w, 0, 0, FACE);
        else for (t = 0; t + 1 < m - 1 - t; t++) piece(i0 + t, i0 + t + 1, i0 + m - 2 - t, i0 + m - 1 - t, w, 0, 0, FLAT);
      }
    }
    q.fillRect = function (x, y, w, h) {
      var s = q.fillStyle;
      if (s.stops) { cur.push({ k: 4, r: [x * M + E, y * M + F, (x + w) * M + E, (y + h) * M + F], g: s, m: M, e: E, f: F, a: q.globalAlpha, how: q.globalCompositeOperation }); return; }
      q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y); q.lineTo(x + w, y + h); q.lineTo(x, y + h); q.closePath(); q.fill();
    };
    q.strokeRect = function (x, y, w, h) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y); q.lineTo(x + w, y + h); q.lineTo(x, y + h); q.closePath(); q.stroke(); };
    function stops(o) { o.stops = []; o.addColorStop = function (at, c) { o.stops.push([at, ink(c)]); }; return o; }
    q.createLinearGradient = function (x0, y0, x1, y1) { return stops({ y: y0, h: y1 - y0 }); }; // only up and down here
    q.createRadialGradient = function (x, y, r0, x1, y1, r) { return stops({ x: x, y: y, r: r }); };
    // a layer that is drawn apart and then laid over the picture nearly clear
    q.apart = function () { var c = { k: 2, list: [], a: 1 }; cur.push(c); over.push(cur); cur = c.list; };
    q.together = function (a) { cur = over.pop(); cur[cur.length - 1].a = a; };
    q.clearRect = function () { n = 0; top = []; cur = top; over = []; };

    // ---- a layer: its parts are written once, stay in the graphics chip in the order they are drawn, and only what looks different is sent again ----
    var time = 0, U = null, yaw = 0, turn = 0, L = null, kept = {}; // turn: how far the camera may turn before a round tank gets its new outline (nothing once it stands still)
    function shelf(id) { L = kept[id] || (kept[id] = { of: null, at: null, had: [], ver: [], cnt: [], now: [], n: 0, m: 0, all: 0, like: null, how: -1, K: 0, yaw: 9 }); L.m = 0; }
    function place(c) { L.now[L.m++] = c; }
    function shelved(K) { cur.push({ k: 0, L: L, U: U, K: K, m: L.m, t: time }); }
    q.still = function (same, faint, like) { // true: the layer looks as in its last picture and its parts are drawn in the same order
      var was = L.like, i; if (!was || L.how !== how || faint && L.K !== BK) same = false;
      for (i = 0; same && i < like.length; i++) if (like[i] !== was[i]) same = false;
      L.like = like; L.how = how; L.K = BK; if (same) L.m = L.all; return same;
    };
    function send(L, m) { // before the picture is drawn: the parts that changed, or all of them when their order did
      var i, c, now = L.now, n = 0, whole = L.of !== g || L.had.length !== m, late = 0;
      for (i = 0; i < m; i++) { c = now[i]; if (L.had[i] !== c || L.cnt[i] !== c.n) whole = true; else if (L.ver[i] !== c.v) late += c.n; n += c.n; }
      L.n = n; if (!n) return;
      if (L.of !== g) { L.of = g; L.at = g.createBuffer(); }
      g.bindBuffer(g.ARRAY_BUFFER, L.at);
      if (whole || late > n / 2) { if (16 * n > T.length) T = new Float32Array(32 * n); for (i = n = 0; i < m; i++) { c = now[i]; T.set(c.n * 16 === c.d.length ? c.d : c.d.subarray(0, 16 * c.n), n); n += 16 * c.n; L.cnt[i] = c.n; L.ver[i] = c.v; L.had[i] = c; } L.had.length = m; g.bufferData(g.ARRAY_BUFFER, T.subarray(0, n), g.DYNAMIC_DRAW); }
      else for (i = n = 0; i < m; i++) { c = now[i]; if (L.ver[i] !== c.v) { L.ver[i] = c.v; g.bufferSubData(g.ARRAY_BUFFER, 64 * n, c.n * 16 === c.d.length ? c.d : c.d.subarray(0, 16 * c.n)); } n += c.n; }
    }
    // writes a part down (again): c keeps it
    function record(c, draw) {
      var from = n; deep = true; draw(); deep = false; var m = n - from; n = from; c = c || { v: 0, n: 0, d: new Float32Array(16 * m), how: 0, yaw: 0, ga: 0, what: 0, K: 0, bx: 0, bz: 0, bw: 0, h: 0 };
      if (c.d.length < 16 * m) c.d = new Float32Array(16 * m); c.d.set(D.subarray(16 * from, 16 * (from + m))); c.n = m; c.v++; c.how = how; c.yaw = yaw; return c;
    }
    q.layer = function (id, b, now) { time = now % 62.831853; proj(); // (every fan turns a whole number of times in 62.8 seconds)
       U = [ax, bx, 0, bz, ay, cy, by, bw]; BK = b; how = (cam.sF > 0 ? 1 : 0) + (cam.cF > 0 ? 2 : 0) + (light ? 4 : 0) + 8 * dpr; yaw = Math.atan2(cam.sF, cam.cF); q.id = id; shelf(id); turn = yaw === L.yaw ? 0 : 0.06; L.yaw = yaw; };
    q.layerEnd = function () { L.all = L.m; shelved(BK); BK = 1; };
    // on: 0 or 1 (the hall also stands, small, on the ground); draw(o, a): the story's own drawItem; what: what else its look hangs on
    q.item = function (o, on, ga, a, what, draw, only) {
      var K = o.kept || (o.kept = [null, null, null]), c = K[on];
      if (!c || o.t === "part" && !o.fan || c.how !== how || c.ga !== ga || c.what !== what || (ga < PHONE_LW || o.f) && c.K !== BK || o.t === "cyl" && Math.abs(c.yaw - yaw) > turn || o.dash && (c.bx !== bx || c.bz !== bz || c.bw !== bw)) {
        q.globalAlpha = ga; c = K[on] = record(c, function () { draw(o, a); }); c.ga = ga; c.what = what; c.K = BK; c.bx = bx; c.bz = bz; c.bw = bw;
      }
      if (!only) place(c);
    };
    // the soft light under a layer: the same parts, only as light
    q.glow = function (blur, a, h, parts, trace) {
      var was = L; hazy(blur, 200, a, function () {
        shelf(q.id + "g"); q.setLineDash([]);
        parts.forEach(function (o) {
          var K = o.kept || (o.kept = [null, null, null]), c = K[2];
          if (!c || o.t === "part" || c.how !== how || c.h !== h || o.t === "cyl" && Math.abs(c.yaw - yaw) > turn) { c = K[2] = record(c, function () { q.beginPath(); trace(o); segs(code(200, 1), h, 0); }); c.h = h; }
          place(c);
        });
        shelved(1);
      }); L = was;
    };
    q.spot = function (x, y, z, h, a) { spot(x, y, z, code(200, a), h, 0, SPOT); };

    // ---- the graphics chip ----
    q.wake = function () { // makes the canvas and hands the small programs over; false when there is no graphics chip for it
      if (g) return true;
      el = document.createElement("canvas"); el.className = "cb-fx"; el.setAttribute("aria-hidden", "true"); el.style.willChange = "transform";
      try { g = el.getContext("webgl", { antialias: false, depth: false, stencil: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true }); } catch (e) { g = null; }
      q.ext = g && g.getExtension("ANGLE_instanced_arrays"); var hp = g && g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT);
      if (!q.ext || !hp || !hp.precision) { g = el = null; return false; }
      el.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (e.target === el) penLost(); });
      var prog = function (v, f, names, at) { var p = g.createProgram(); [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(function (o) { var s = g.createShader(o[0]); g.shaderSource(s, o[1]); g.compileShader(s); g.attachShader(p, s); }); at.forEach(function (a, i) { g.bindAttribLocation(p, i, a); }); g.linkProgram(p); return { p: p, names: names }; };
      P = prog(PENV, PENF, "X Y Z R K G I D", ["c", "p", "a", "b", "n", "l"]); SH = prog(SHV, SHF, "Q R S J L G O A", ["c"]);
      quad = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, quad); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), g.STATIC_DRAW); buf = g.createBuffer();
      return true;
    };
    var since = 0;
    q.compiled = function () { // the programs are handed over and the phone has had time to prepare them (true also when there is no graphics chip: then the canvas takes over)
      if (!g) { since = Date.now(); if (!q.wake()) return true; q.par = g.getExtension("KHR_parallel_shader_compile"); return false; }
      return q.par ? [P, SH].every(function (o) { return g.getProgramParameter(o.p, q.par.COMPLETION_STATUS_KHR); }) || Date.now() - since > 3000 : Date.now() - since > 250;
    };
    function ready() { // asked for only when the first picture is drawn: until then the programs are prepared without holding anything up
      if (made) return true;
      made = [P, SH].every(function (o) { if (!g.getProgramParameter(o.p, g.LINK_STATUS)) return false; o.u = {}; o.names.split(" ").forEach(function (k) { o.u[k] = g.getUniformLocation(o.p, k); }); return true; });
      if (!made) return false;
      g.bindBuffer(g.ARRAY_BUFFER, quad); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.enable(g.BLEND);
      for (var i = 1; i < 6; i++) { g.enableVertexAttribArray(i); q.ext.vertexAttribDivisorANGLE(i, 1); }
      canvas.parentNode.insertBefore(el, canvas); canvas.style.position = "absolute"; canvas.style.left = canvas.style.top = "0"; // the labels' canvas lies over it
      return true;
    }
    function sheet(list, i, w, h) { // a surface of its own size, kept for the next picture
      var o = list[i]; if (o && o.w === w && o.h === h) return o; if (o) { g.deleteTexture(o.t); g.deleteFramebuffer(o.f); }
      o = list[i] = { w: w, h: h, t: g.createTexture(), f: g.createFramebuffer() }; g.bindTexture(g.TEXTURE_2D, o.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (p) { g.texParameteri(g.TEXTURE_2D, p[0], p[1]); });
      g.bindFramebuffer(g.FRAMEBUFFER, o.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o.t, 0); return o;
    }
    function onto(o, clear) { g.bindFramebuffer(g.FRAMEBUFFER, o ? o.f : null); g.viewport(0, 0, o ? o.w : CW, o ? o.h : CH); if (clear) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } }
    function use(o) { if (used !== o) { used = o; g.useProgram(o.p); } return o.u; }
    function whole(kind, x, w, h) { var u = use(SH); g.uniform1i(u.S, 0); g.uniform4f(u.Q, 0, 0, w, h); g.uniform2f(u.R, 2 / w, 2 / h); g.uniform4f(u.J, kind, x, 0, 0); return u; }
    var PAPER = [5, 5, 6, 236, 238, 241], WHITE = [255, 255, 255, 11, 12, 14];
    function paint(list, k) { // k: how large the surface is against the picture (a quarter for soft light)
      var i, c, u, b, j, w = CW, h = CH, C = light ? WHITE : PAPER, bound = null;
      for (i = 0; i < list.length; i++) {
        c = list[i];
        if (!c.k && (c.L ? !c.L.n : c.a === c.b) || c.k === 3 && !c.p.packed().length) continue;
        if (!c.k || c.k === 3) {
          u = use(P);
          if (!bound) { g.uniform3f(u.R, 2 / (w * k), 2 / (h * k), k); g.uniform3f(u.G, C[0] / 255, C[1] / 255, C[2] / 255); g.uniform3f(u.I, C[3] / 255, C[4] / 255, C[5] / 255); g.uniform1f(u.D, dpr * k); bound = 1; }
          g.uniform4f(u.X, c.U[0], c.U[1], c.U[2], c.U[3]); g.uniform4f(u.Y, c.U[4], c.U[5], c.U[6], c.U[7]);
          if (!c.k) {
            g.uniform4f(u.Z, 0, 0, 0, 0); g.uniform2f(u.K, c.K, c.t || 0); g.bindBuffer(g.ARRAY_BUFFER, c.L ? c.L.at : buf);
            for (j = 0; j < 5; j++) g.vertexAttribPointer(j + 1, j < 4 ? 3 : 4, g.FLOAT, false, 64, 64 * (c.a || 0) + 12 * j);
            q.ext.drawArraysInstancedANGLE(g.TRIANGLE_STRIP, 0, 4, c.L ? c.L.n : c.b - c.a);
          } else {
            b = c.p; if (b.of !== g) { b.of = g; b.at = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b.at); g.bufferData(g.ARRAY_BUFFER, b.packed(), g.STATIC_DRAW); } else g.bindBuffer(g.ARRAY_BUFFER, b.at);
            g.uniform4f(u.Z, c.c, c.h, c.U[1], c.d); // one look for the whole drawing
            for (j = 0; j < 5; j++) g.vertexAttribPointer(j + 1, j < 4 ? 3 : 1, g.FLOAT, false, 16, j < 4 ? 16 * j : 28);
            q.ext.drawArraysInstancedANGLE(g.TRIANGLE_STRIP, 0, 4, Math.min(b.n, c.upto));
          }
        } else if (c.k < 3) { g.bindTexture(g.TEXTURE_2D, c.on.t); u = whole(c.k + 1, c.a, w, h); if (c.k === 1) { b = c.t / 200; g.uniform3f(u.G, lerp(C[0], C[3], b) / 255, lerp(C[1], C[4], b) / 255, lerp(C[2], C[5], b) / 255); } g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
        else {
          var o = [], a = [], s = c.g.stops, e; for (j = 0; j < 8; j++) { e = s[Math.min(j, s.length - 1)]; o.push(j < s.length ? e[0] : 2 + j); a.push(e[1][1] * c.a); }
          u = whole(c.g.r ? 1 : 0, 0, w, h); g.uniform4f(u.Q, Math.max(0, c.r[0]), Math.max(0, c.r[1]), Math.min(w, c.r[2]), Math.min(h, c.r[3]));
          g.uniform4f(u.L, (c.g.x || 0) * c.m + c.e, c.g.y * c.m + c.f, (c.g.r || c.g.h) * c.m, 0); g.uniform1fv(u.O, o); g.uniform1fv(u.A, a); e = s[0][1][2]; g.uniform3f(u.G, e[0] / 255, e[1] / 255, e[2] / 255);
          if (c.how === "destination-out") g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_ALPHA); else g.blendFunc(g.ONE_MINUS_DST_ALPHA, g.ONE);
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        }
      }
    }
    function sendAll(list) { list.forEach(function (c) { if (c.L) send(c.L, c.m); else if (c.list) sendAll(c.list); }); }
    function before(list, at) { // the soft lights and the layers drawn apart come first, each on its own surface
      list.forEach(function (c) {
        if (c.k === 1) {
          var w = Math.ceil(CW / 4), h = Math.ceil(CH / 4), o = c.on = sheet(sheets, at[0]++, w, h), t = sheet(tmp, 0, w, h), u;
          onto(o, true); paint(c.list, 0.25); g.disable(g.BLEND);
          onto(t); g.bindTexture(g.TEXTURE_2D, o.t); u = whole(4, Math.sqrt(Math.max(0.1, c.s * c.s / 16 - 0.25)), CW, CH); g.uniform4f(u.L, 4 / CW, 0, 0, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
          onto(o); g.bindTexture(g.TEXTURE_2D, t.t); g.uniform4f(u.L, 0, 4 / CH, 0, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.enable(g.BLEND);
        } else if (c.k === 2) { before(c.list, at); c.on = sheet(full, at[1]++, CW, CH); onto(c.on, true); paint(c.list, 1); }
      });
    }
    q.flush = function () { // false: it does not work here after all
      if (!q.on || document.hidden || g && g.isContextLost()) return true;
      if (!g && !q.wake() || !ready()) return false;
      if (el.width !== CW || el.height !== CH) { el.width = CW; el.height = CH; }
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, D.subarray(0, 16 * n), g.DYNAMIC_DRAW);
      sendAll(top); before(top, [0, 0]); onto(null, true); paint(top, 1); return true;
    };
    q.gone = function () { // gives the graphics chip back at once: phones only have a few places there
      var was = g && !g.isContextLost() && g.getExtension("WEBGL_lose_context"); if (el && el.parentNode) el.remove(); g = el = used = null; made = false; sheets = []; full = []; tmp = []; canvas.style.position = canvas.style.left = canvas.style.top = ""; if (was) was.loseContext(); };
    q.count = function () { return n; };
    return q;
  }
  // a drawing that never changes (the map's contour lines and grid), for the pen: its points lie in the graphics chip, only the zoom is new in each picture
  function PenPath() { this.v = []; this.n = 0; }
  PenPath.prototype.run = function (pts, shut) { // pts: x, y, x, y ... One point = x, 1e6 when no line starts here, y, the length so far
    var v = this.v, m = pts.length, i, s = 0; v.push(pts[shut ? m - 2 : 0], 1e6, pts[shut ? m - 1 : 1], 0);
    for (i = 0; i < m; i += 2) { v.push(pts[i], shut || i + 2 < m ? 0 : 1e6, pts[i + 1], s); if (i + 2 < m) s += Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]); }
    if (shut) v.push(pts[0], 1e6, pts[1], s, pts[2], 1e6, pts[3], s); else v.push(pts[m - 2], 1e6, pts[m - 1], s);
  };
  PenPath.prototype.moveTo = function (x, y) { this.x = x; this.y = y; };
  PenPath.prototype.lineTo = function (x, y) { var b = this.box, u = this.x, v = this.y; if (!b || !(x < b[0] && u < b[0] || x > b[2] && u > b[2] || y < b[1] && v < b[1] || y > b[3] && v > b[3])) this.run([u, v, x, y]); this.x = x; this.y = y; };
  PenPath.prototype.packed = function () { if (!this.done) { this.done = true; this.v = new Float32Array(this.v); this.n = Math.max(0, this.v.length / 4 - 3); } return this.v; }; // (n 0: a height that is nowhere on this part of the map)
  // the phone took the graphics chip away (it may while the page is out of sight): a new one when the page is seen again, twice; after that the canvas
  function penLost() { if (!pen) return; penTries++; pen.gone(); choosePen(); if (!document.hidden) render(false); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && pen) render(false); });
  function choosePen() { // the pen on phones, else the canvas
    var want = phone && !reduce.matches && penTries < 3;
    if (want !== !!pen) { if (pen) pen.gone(); pen = want ? makePen() : null; ctx = pen || ctx2; if (pen) pen.on = awake; canvas.style.visibility = ""; named = true; }
    if (pen) { mapSeen(); if (awake) prepare(true); canvas.width = canvas.height = 1; } else { prepare(true); canvas.width = CW; canvas.height = CH; }
  }
  // On phones nothing is worked out or drawn while the page opens: nobody would see it. Once the page is in and quiet this gets ready, one part at a time;
  // when the section comes near it hurries (hurry), and when it is on screen before that, the rest is done at once.
  function wake() { if (!awake) { awake = true; if (pen) pen.on = true; resize(); } else if (pen && !pen.on) { pen.on = true; render(true); } }
  var hurry = false, readying = false, near = false;
  function quiet(f) { if (hurry) setTimeout(f, 12); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 150 }); else setTimeout(f, 80); }
  function getReady() { readying = true; if (!pen || pen.on) { readying = false; return; } if (prepare()); else if (!pen.compiled()) return setTimeout(getReady, 60); else if (awake) return wake(); else { awake = true; resize(); } quiet(getReady); }

  /* =====================================================================
     THE BLACK HOLE of the finished outro and the hero. The grains carry its shape: they stream round the hole between the two lines, make up the lines
     themselves, scatter a little outside them, run in a thin band under the rings and cross the lower half of the hole as a faint veil. Every grain is one
     point of light on its own orbit (the same disk and the same bending as the outro), placed by the graphics chip, on a canvas of its own (glc) at the
     screen's full density. The rings and the star are drawn over them (fx). Measured in the logo's own units (a 260 box: rings r 100 at (0,-7), (6,4),
     (-6,4)). It is always in its place and moving; it comes up in brightness as one piece with the scroll (hole.f, 0..1), as today's does,
     and its rings draw themselves in while it does (ringClock).
     ===================================================================== */
  var INKS = { dark: [243, 244, 246], light: [11, 12, 14] }, INK = INKS.dark;
  var RINGS = [[0, -7], [6, 4], [-6, 4]]; // x, y (the logo's). They turn slowly together, so the logo's proportions hold
  var STEEL = { dark: ["#EDEDF0", "#A2A2AA", "#D2D2D8", "#8A8A93", "#E4E4E8", "#A6A6AE"], light: ["#08090A", "#4E5158", "#17181B", "#5C6068", "#0B0C0E", "#44474D"] };
  function rgba(al) { return "rgba(" + INK[0] + "," + INK[1] + "," + INK[2] + "," + c01(al).toFixed(3) + ")"; }

  var REACH = 2.7, RISE = 0.7, MD = 1, bw = 0, bh = 0, sizedFor = "", glc = null, gl = null, gu = null, noGL = false, still2 = "", nDisk = 0, nLane = 0, gT = 0, seed = 11; // the mark's own box: REACH and RISE to each side of its centre, per unit of S (spx)
  function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  function bell() { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }
  // one grain = 8 numbers: orbit, start angle, height, its node | radius, light, spread along the arc, how flat its orbit is seen far out
  function makeGrains(disk, lane, a, from, to) {
    a = a || new Float32Array((disk + lane) * 8); var i, r, h, fine, mist;
    for (i = from || 0; i < (to || disk + lane); i++) {
      fine = rnd() < 0.62; mist = i % 7 === 0; // mist: a few wide, very faint ones, the glow the grains have in the film
      if (i < disk) {
        r = 0.74 * Math.pow(3.05 / 0.74, Math.pow(rnd(), 1.6)); h = r < 1.2 ? 0.2 * r / 1.2 : 0.2 * Math.pow(Math.max(0, 1 - (r - 1.2) / 2.2), 1.6);
        a.set([r, rnd() * 6.2832, bell() * h, rnd() * 6.2832, mist ? 0.02 : 0.0021 * Math.exp(bell() * 0.75) * (fine ? 0.55 : 1),
          (0.35 + 0.65 * rnd()) * Math.pow(Math.min(1, 1.3 / r), 0.75) * c01((3.15 - r) / 0.95) * smooth((r - 0.72) / 0.2) * (mist ? 0.03 : Math.exp(bell() * 0.7) * (fine ? 0.6 : 1)), (0.8 + 0.9 * rnd()) / 143, smooth((r - 1.15) / 1.45) * 0.05], i * 8);
      } else {
        r = 0.62 + Math.pow(rnd(), 1.9) * 2; h = rnd();
        a.set([r, rnd() * 6.2832, bell() * (h < 0.6 || mist ? 0.003 : h < 0.85 ? 0.012 : 0.04), 0, mist ? 0.014 : 0.002 * Math.exp(bell() * 0.6) * (fine ? 0.6 : 1), (mist ? 0.02 : 1) * (0.45 + 0.55 * rnd()) * Math.min(1, (2.75 - r) / 0.6) * Math.min(1, (r - 0.6) / 0.15) * (h < 0.62 ? 1 : 0.8), 0, 0], i * 8);
      }
    }
    return a;
  }
  // M: 0 the disk, 1 its second image under the hole, 2 the upper line, 3 the lower line, 4 the lines' near side (in front of the hole)
  var VERT = "precision highp float;attribute vec4 a,b;uniform vec4 B,R;uniform vec3 G;uniform float T,M,I,Q;varying vec3 v;" +
    "float s1(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}" +
    "void main(){float r=a.x,n=a.y+.42/(pow(r,1.5)+.35)*T,c=cos(n),s=sin(n),z,L=b.y*(.55+.45*(.5+.5*c));vec2 p;" +
    "if(M<1.5){float y=a.z*sin(n-a.w)-r*s*b.w;z=r*s;p=vec2(r*c,y*.9968+z*.0799);z=z*.9968-y*.0799;p*=10./(10.+z);" +
    "float f=step(0.,z),q=max(length(p),1e-4),N=(q+sqrt(q*q+.8836*f*s1(abs(z)/.3)))*.5,m=N/q,h=atan(p.y,p.x),e=N;" +
    "if(M<.5){L*=b.x>.01?clamp(3.-2.*m,0.,1.):1.+.8*s1(m-1.3);if(I>.5)L*=s1((m/1.4-I-.25)*2.);}else{L*=(2.6-2.*s1(abs(p.x)*1.6))*f*clamp((N-q-.04)*5.,0.,1.);h=-h;e=max(.47,min(N*.94,.5+max(0.,N-.5)*.35));}" +
    "h+=Q*b.z*min(m,16.)*1.6/e;p=e*vec2(cos(h),sin(h));}" +
    "else{z=r*s;float w=s1(abs(s)/.35);p=vec2(r*c,(.1+a.z)*w);" +
    "if(M>3.5){p.y=a.z*2.+z*.045;L*=.8*step(z,0.);}else{if(M>2.5){p.y=-p.y;L*=.85*s1(w*4.);}float q=max(length(p),1e-4);p*=(q+sqrt(q*q+.7744*w*w))*.5/q;L*=step(0.,z)*(2.-1.5*s1(abs(p.x)));}}" +
    "float o=length(p),k=o/.47;if(z>0.)L*=smoothstep(.365,.385,o);else{k=k<.8?1.-.25*k:clamp((1.-k)*5.,0.,1.)*.8;L*=1.-G.z*k;}" +
    "L*=s1((p.x<0.?R.x+p.x:R.y-p.x)/R.z)*G.x;" +
    "float d=b.x*G.y,w=max(d,.55);L*=d*d/(w*w)*R.w;v=vec3(L,b.x>.01?-1.:w,2.*w+1.5);gl_PointSize=v.z;" +
    "gl_Position=L<.006?vec4(2.,2.,0.,1.):vec4(B.x+p.x*B.z,B.y+p.y*B.w,0.,1.);}";
  var FRAG = "precision mediump float;varying vec3 v;uniform vec3 C;void main(){float o=length(gl_PointCoord-.5),l=min(v.x,1.)*(v.y<0.?pow(max(0.,1.-4.*o*o),2.):clamp(v.y+.5-o*v.z,0.,1.));gl_FragColor=vec4(C*l,l);}";
  var made = null, madeTo = 0; // phones: the grains worked out so far
  function someGrains() {
    if (glc) return; if (!made) { made = new Float32Array(30000 * 8); madeTo = 0; }
    makeGrains(16000, 14000, made, madeTo, madeTo += 2500); if (madeTo < 30000) setTimeout(someGrains, 30); else startGrains();
  }
  function startGrains() {
    if (glc) return;
    glc = document.createElement("canvas"); glc.className = "cb-fx"; glc.setAttribute("aria-hidden", "true"); glc.style.visibility = "hidden"; glc.style.willChange = "transform"; /* or Safari may never show it when nothing moves */ fx.parentNode.insertBefore(glc, fx); if (phone) fx.style.willChange = "transform";
    nDisk = phone ? 16000 : 20000; nLane = phone ? 14000 : 18000;
    try { gl = noGL ? null : glc.getContext("webgl", { antialias: false, depth: false, premultipliedAlpha: true }); } catch (e) { gl = null; }
    if (!gl) return;
    glc.addEventListener("webglcontextlost", function () { glc.remove(); glc = gl = null; noGL = true; sizedFor = ""; holeOn = null; placeHole(); });
    var pr = gl.createProgram(); [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(pr, s); });
    gl.bindAttribLocation(pr, 0, "a"); gl.bindAttribLocation(pr, 1, "b"); gl.linkProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, !phone || !made ? makeGrains(nDisk, nLane) : madeTo < 30000 ? makeGrains(nDisk, nLane, made, madeTo) : made, gl.STATIC_DRAW); madeTo = 30000; made = null;
    [0, 1].forEach(function (n) { gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, 4, gl.FLOAT, false, 32, n * 16); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gu = null; glc.pr = pr;
  }
  // no graphics chip to draw them: the same grains, fewer, as one still picture (made once per size and theme)
  function stillGrains(ox, oy, S, far) {
    var g = glc.getContext("2d"), n = 13000, m = 11000, d = makeGrains(n, m), i, k, o, q, e; g.setTransform(MD, 0, 0, MD, 0, 0); g.clearRect(0, 0, bw + 1, bh + 1); g.fillStyle = rgba(1);
    var put = function (x, y, z, al, s) {
      o = Math.sqrt(x * x + y * y); if (z > 0) { if (o < 0.375) return; } else { k = o / 0.47; al *= 1 - 0.8 * (k < 0.8 ? 1 - 0.25 * k : c01((1 - k) * 5) * 0.8); }
      al *= 2.2 * smooth((far - Math.abs(x)) / (far * 0.42)); if (al < 0.02 || s > 0.01) return;
      s = Math.max(1.1 / MD, 2 * s * S); g.globalAlpha = Math.min(1, al); g.fillRect(ox + x * S - s / 2, oy - y * S - s / 2, s, s);
    }, bend = function (x, y, E, f) { q = Math.sqrt(x * x + y * y) || 1e-4; e = (q + Math.sqrt(q * q + 4 * E * E * f)) / 2; return e / q; };
    for (i = 0; i < (n + m) * 8; i += 8) {
      var r = d[i], a = d[i + 1], c = Math.cos(a), s = Math.sin(a), z = r * s, al = d[i + 5] * (0.775 + 0.225 * c), w, x = r * c, y, b, t;
      if (i < n * 8) {
        y = d[i + 2] * Math.sin(a - d[i + 3]) - z * d[i + 7] + z * 0.08; t = 10 / (10 + z); x *= t; y *= t; b = bend(x, y, 0.47, z > 0 ? smooth(z / 0.3) : 0); put(x * b, y * b, z, al * (1 + 0.8 * smooth(b - 1.3)), d[i + 4]);
        if (z > 0 && e - q > 0.04) { t = Math.max(0.47, Math.min(e * 0.94, 0.5 + Math.max(0, e - 0.5) * 0.35)) / q; put(x * t, -y * t, z, al * c01((e - q - 0.04) * 5) * (1.9 - 1.3 * smooth(Math.abs(x) * 1.7)), d[i + 4]); }
      } else if (z < 0) put(x, d[i + 2] * 2 + z * 0.045, z, al * 0.8, d[i + 4]);
      else { w = smooth(s / 0.35); y = (0.1 + d[i + 2]) * w; b = bend(x, y, 0.44, w * w); al *= 2 - 1.5 * smooth(Math.abs(x * b)); put(x * b, y * b, z, al, d[i + 4]); put(x * b, -y * b, z, al * 0.85 * smooth(w * 4), d[i + 4]); }
    }
    g.globalAlpha = 1;
  }
  function drawGrains(ox, oy, S, A) {
    if (!gl) {
      i = [sizedFor, light].join(); if (still2 !== i) { still2 = i; stillGrains(ox, oy, S, Math.min(REACH, phone || innerWidth < 900 ? 9 : (EC.ox - EC.x0 + 56) / S)); }
      put(glc, "opacity", (A * hole.f).toFixed(3)); return;
    }
    var far = Math.min(REACH, (phone || innerWidth < 900 ? 9 : (EC.ox - EC.x0 + 56) / S)), i, w = glc.width, h = glc.height;
    if (!gu) { gl.useProgram(glc.pr); gu = {}; "B R G T M I Q C".split(" ").forEach(function (n) { gu[n] = gl.getUniformLocation(glc.pr, n); }); }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(gu.B, 2 * ox / bw - 1, 1 - 2 * oy / bh, 2 * S / bw, 2 * S / bh); gl.uniform4f(gu.R, Math.min(far, hole.x / S + 0.35), Math.min(far, (W - hole.x) / S + 0.35), far * 0.42, light ? 2.6 : 2.7);
    gl.uniform3f(gu.G, A, S * MD, 0.8); gl.uniform1f(gu.T, gT); gl.uniform3f(gu.C, INK[0] / 255, INK[1] / 255, INK[2] / 255);
    var pass = function (m, first, n, dots) { gl.uniform1f(gu.M, m); for (i = 0; i < dots; i++) { gl.uniform1f(gu.I, i); gl.uniform1f(gu.Q, [0, -0.5, 0.5, -0.25, 0.25][i]); gl.drawArrays(gl.POINTS, first, n); } };
    pass(0, 0, nDisk, 3); pass(1, 0, nDisk, 1); pass(2, nDisk, nLane, 1); pass(3, nDisk, nLane, 1); pass(4, nDisk, nLane, 1);
  }

  function placeHole() {
    hole.vis = hole.a * hole.f > 0.003;
    if (hole.vis && fctx) {
      startGrains();
      var key = spx.toFixed(2) + "/" + MD;
      if (key !== sizedFor) { sizedFor = key; bw = Math.ceil(2 * REACH * spx); bh = Math.ceil(2 * RISE * spx); [fx, glc].forEach(function (c) { c.width = Math.round(bw * MD); c.height = Math.round(bh * MD); c.style.width = bw + "px"; c.style.height = bh + "px"; }); holeAt = -1; }
      // the servers melt into the background behind and around it: solid just past the rings, then down to nothing in one long soft curve, no edge
      // (taken away, not painted over, so the section's own soft light shows through and there is no halo); behind the rings the hole has the page's own black or white
      var on = hole.a * hole.f, soft = function (r, rgb, stops) { var g = ctx.createRadialGradient(hole.x, hole.y, 0, hole.x, hole.y, r); stops.forEach(function (q) { g.addColorStop(q[0], "rgba(" + rgb + "," + (q[1] * on).toFixed(3) + ")"); }); ctx.fillStyle = g; ctx.fillRect(hole.x - r, hole.y - r, 2 * r, 2 * r); };
      ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = "destination-out"; soft(spx * 0.85, "0,0,0", [[0, 1], [0.541, 1], [0.6, 0.94], [0.68, 0.76], [0.77, 0.5], [0.86, 0.24], [0.94, 0.06], [1, 0]]);
      ctx.globalCompositeOperation = "destination-over"; soft(spx * 0.52, BGC, [[0, 1], [0.72, 1], [0.8, 0.8], [0.88, 0.4], [0.95, 0.1], [1, 0]]); ctx.restore();
    }
    loopCheck();
    if (!running) drawHole(0, 0);
  }
  var holeOn = null, holeAt = -1, since = 0, drawnAt = 0, drawnAs = "", ringOn = false, ring0 = 0; // ringOn: the black hole is in view; ring0: since when
  // THE OUTRO'S RINGS (owner, Dec 23: "the same rings in the hero, the same rings in the outro"). These are the outro's own pictures, one per 1/30 second: three
  // steel hoops that turn like a gyroscope and settle flat into the logo, then hand over to the logo's own rings, at the outro's own times (HAND).
  // They start as the black hole comes up (SEEN), and again each time it comes back into view. Until the file is in, or without it, the flat rings draw themselves in.
  var SRC = (document.currentScript || {}).src || "", PACK = { n: 0, at: null, buf: null, bm: {}, state: 0, asked: 0 }, HAND = [6.25, 6.8], LOOK = 6;
  var DRAW = 2.4, LATE = 0.4, SEEN = 0.25, flat = false;
  function sweep(x) { x = c01(x); return 0.45 * x + 0.55 * x * x * (3 - 2 * x); }
  function loadRings() {
    if (PACK.state || reduce.matches) return; // nothing moves now; asked for later if that changes (ringClock)
    if (!window.createImageBitmap || !window.fetch) { PACK.state = 3; return; }
    PACK.state = 1; PACK.asked = performance.now();
    PACK.per = phone && 280 / 260 * EC.hole * EC.s * MD < 230 ? 16 : 1; // phones: the same pictures at the size they show them, 16 to a sheet (tools: see the notes of this job)
    fetch(SRC.replace(/story\.js/, PACK.per > 1 ? "story/rings-s.bin" : "story/rings.bin")).then(function (q) { if (!q.ok) throw 0; return q.arrayBuffer(); }).then(function (b) {
      var d = new DataView(b), n = d.getUint32(0, true), o = 4 + 4 * n, at = [], k; if (o > b.byteLength) throw 0; for (k = 0; k < n; k++) { at.push(o); o += d.getUint32(4 + 4 * k, true); } at.push(o);
      if (!n || o !== b.byteLength) throw 0; // cut short on the way, or not this file: the drawn rings
      PACK.n = PACK.per > 1 ? 206 : n; PACK.units = n; PACK.at = at; PACK.buf = b; PACK.state = 2; wantRings(0);
    }).catch(function () { PACK.state = 3; });
  }
  // only the pictures about to be shown are unpacked
  function wantRings(f) {
    var k, e, ahead = LOOK; if (PACK.per > 1) { f = Math.floor(f / PACK.per); ahead = 1; } // sheets: this one and the next
    for (k in PACK.bm) if (+k < f - 1 || +k > f + ahead) { e = PACK.bm[k]; delete PACK.bm[k]; if (e && e.close && !(PACK.last && PACK.last.b === e)) e.close(); }
    for (k = f; k <= Math.min(PACK.units - 1, f + ahead); k++) if (!(k in PACK.bm)) (function (k) {
      PACK.bm[k] = null; createImageBitmap(new Blob([new Uint8Array(PACK.buf, PACK.at[k], PACK.at[k + 1] - PACK.at[k])], { type: "image/webp" })).then(function (b) { if (k in PACK.bm) PACK.bm[k] = b; else b.close(); }, function () { PACK.state = 3; });
    })(k);
  }
  function ringEnd() { return flat ? DRAW + 2 * LATE : HAND[1]; }
  function ringClock(t) {
    var on = !!(hole.vis && t && hole.f > (ringOn ? 0.02 : SEEN) && hole.y + away > (ringOn ? -0.5 * spx : 0));
    if (on && !ringOn && !reduce.matches) { if (!PACK.state) loadRings(); if (PACK.state === 1 && performance.now() - PACK.asked < 4000) on = false; else if (PACK.state === 2 && !PACK.bm[0]) { wantRings(0); on = false; } else flat = PACK.state !== 2; }
    if (on !== ringOn) { ringOn = on; ring0 = t; if (!on && PACK.state === 2) wantRings(0); }
    return reduce.matches ? 1e3 : on ? t - ring0 : 0;
  }
  var ringInk = null; // on the white page the same pictures, dark for light
  function ringPicture(f) {
    var u = PACK.per, b = u > 1 ? PACK.bm[Math.floor(f / u)] : PACK.bm[f] || PACK.bm[f - 1], z, x = 0, y = 0; if (!b) return PACK.last || null;
    z = u > 1 ? b.width / 4 : b.width; if (u > 1) { x = f % 4 * z; y = (f % u >> 2) * z; }
    if (u > 1 && !light) return (PACK.last = { b: b, x: x, y: y, z: z }); // on black the picture is laid down straight from its sheet
    if (!ringInk) { ringInk = document.createElement("canvas"); ringInk.width = z; ringInk.height = u > 1 ? z : b.height; }
    var c = ringInk.getContext("2d"), w = ringInk.width, h = ringInk.height; c.globalCompositeOperation = "copy"; c.drawImage(b, x, y, z, h, 0, 0, w, h);
    if (light) { c.globalCompositeOperation = "difference"; c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "multiply"; c.drawImage(ringInk, 0, 0); c.globalCompositeOperation = "destination-in"; c.drawImage(b, x, y, z, h, 0, 0, w, h); }
    return (PACK.last = { b: ringInk, x: 0, y: 0, z: w });
  }
  function drawHole(dt, t) {
    if (!fctx) return;
    if (holeOn !== hole.vis) { holeOn = hole.vis; fx.style.visibility = holeOn ? "" : "hidden"; if (glc) glc.style.visibility = fx.style.visibility; }
    var rt = ringClock(t), closed = rt >= ringEnd();
    if (!hole.vis) return;
    INK = light ? INKS.light : INKS.dark; since += dt;
    var A = hole.a, S = spx, un = S / 260, j, g, x0 = Math.round((hole.x - bw / 2) * MD) / MD, y0 = Math.round((hole.y - bh / 2) * MD) / MD, cx = hole.x - x0, cy = hole.y - y0;
    j = "translate(" + x0 + "px," + y0 + "px)"; put(fx, "transform", j); put(glc, "transform", j);
    j = hole.f.toFixed(3); put(fx, "opacity", j); put(glc, "opacity", gl ? j : (A * hole.f).toFixed(3)); // rings, star, line of light and grains come up together, as one picture
    if (phone && t && t - holeAt < 0.028 && t >= holeAt) return; // in place already; on phones its picture changes 30 times a second, as the rings' own pictures do
    holeAt = t; gT += since; since = 0;
    drawGrains(cx, cy, S, A);
    j = [A, S, cx, cy, light, MD].join(); if (t && closed && j === drawnAs && t - drawnAt < 0.03) return; // the grains move in every picture; for the light on the rings 30 a second is enough
    drawnAs = j; drawnAt = t;
    fctx.setTransform(MD, 0, 0, MD, 0, 0); fctx.clearRect(0, 0, bw + 1, bh + 1);
    var drawn = RINGS.map(function (o, n) { return flat || reduce.matches ? Math.min(1, sweep((rt - n * LATE) / DRAW)) : ringOn ? smooth(rt / 0.6) : 0; }), hand = flat || reduce.matches ? 1 : smooth((rt - HAND[0]) / (HAND[1] - HAND[0]));
    // the soft light the rings stand in comes with them
    var breathe = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 5.5), glowA = (light ? 0.1 : 0.15) * (0.85 + 0.15 * breathe) * A * (drawn[0] + drawn[1] + drawn[2]) / 3;
    g = fctx.createRadialGradient(cx, cy, S * 0.24, cx, cy, S * 0.5);
    g.addColorStop(0, rgba(0)); g.addColorStop(0.5, rgba(glowA)); g.addColorStop(0.75, rgba(glowA * 0.8)); g.addColorStop(1, rgba(0));
    fctx.globalAlpha = 1; fctx.fillStyle = g; fctx.fillRect(cx - S * 0.5, cy - S * 0.5, S, S);
    // the long thin line of light through the middle, and the short upright one
    var bar = function (w, h, al, up) {
      var l = up ? fctx.createLinearGradient(0, cy - h, 0, cy + h) : fctx.createLinearGradient(cx - w, 0, cx + w, 0); [[0, 0], [0.2, 0.16], [0.36, 0.5], [0.46, 0.85], [0.5, 1], [0.54, 0.85], [0.64, 0.5], [0.8, 0.16], [1, 0]].forEach(function (s) { l.addColorStop(s[0], rgba(s[1] * al)); });
      fctx.fillStyle = l; fctx.fillRect(cx - w, cy - h, 2 * w, 2 * h);
    }, hair = Math.max(0.6 / MD, 0.0023 * S);
    fctx.globalAlpha = A; bar(S * 1.35, hair, 1); bar(hair, S * 0.29, 0.75, 1);
    // the rings: brushed platinum, each with its own thickness (a dark edge, the metal, a lighter crown) and light that wanders along it
    var tr = reduce.matches ? 0 : Math.max(0, rt - ringEnd()), turn = tr * 2 * Math.PI / 14 + 0.785, metal = function (a) { var sx = Math.cos(a) * 110 * un, sy = Math.sin(a) * 110 * un, m = fctx.createLinearGradient(cx - sx, cy - sy, cx + sx, cy + sy); STEEL[light ? "light" : "dark"].forEach(function (c, n) { m.addColorStop(n / 5, c); }); return m; };
    var rw = Math.max(1.1, 3.5 * un), sp = tr * 2 * Math.PI / 30, sc = Math.cos(sp), ss = Math.sin(sp); // one slow turn in 30 seconds, as on the hero, from the logo's own position
    if (hand < 1 && ringOn) { // the outro's hoops: 280 of the logo's units across
      var fi = Math.min(PACK.n - 1, Math.floor(rt * 30)), pic; wantRings(fi); pic = ringPicture(fi);
      if (pic) { fctx.save(); fctx.globalAlpha = A * smooth(rt / 0.26) * (1 - hand); fctx.shadowColor = rgba(0.45); fctx.shadowBlur = 5 * un * MD; fctx.imageSmoothingQuality = "high"; fctx.drawImage(pic.b, pic.x, pic.y, pic.z, pic.z, cx - 140 * un, cy - 140 * un, 280 * un, 280 * un); fctx.restore(); }
    }
    RINGS.forEach(function (o, n) {
      var part = flat || reduce.matches ? drawn[n] : 1; if (part <= 0 || hand <= 0) return;
      fctx.beginPath(); fctx.arc(cx + (o[0] * sc - o[1] * ss) * un, cy + (o[0] * ss + o[1] * sc) * un, 100 * un, part < 1 ? sp : 0, part < 1 ? sp + 6.2832 * part : 6.2832);
      fctx.globalAlpha = 0.86 * A * hand; fctx.strokeStyle = metal(turn + n * 2.1); fctx.lineWidth = rw; fctx.stroke();
      fctx.globalAlpha = 0.344 * A * hand; fctx.strokeStyle = rgba(light ? 0.6 : 0.9); fctx.lineWidth = rw * 0.32; fctx.stroke();
    });
    // the star
    var r1 = (23 + 5 * breathe) * un;
    g = fctx.createRadialGradient(cx, cy, 0, cx, cy, r1); g.addColorStop(0, rgba(0.9)); g.addColorStop(0.3, rgba(0.36)); g.addColorStop(1, rgba(0));
    fctx.globalAlpha = A; fctx.fillStyle = g; fctx.beginPath(); fctx.arc(cx, cy, r1, 0, 6.2832); fctx.fill();
    fctx.fillStyle = rgba(1); fctx.beginPath(); fctx.arc(cx, cy, Math.max(1.2, 3.8 * un), 0, 6.2832); fctx.fill();
    // the logo's two small lights on their way around the rings, once the rings are closed
    var lamp = smooth((rt - ringEnd()) / 0.6);
    if (t && lamp > 0) [[9, 2.2, 0.9, 1], [14, 1.6, 0.5, -1]].forEach(function (b) { var a = t / b[0] * 6.2832 * b[3]; fctx.globalAlpha = A * b[2] * lamp; fctx.beginPath(); fctx.arc(cx + (6 * b[3] + 100 * Math.cos(a)) * un, cy + (4 + 100 * Math.sin(a)) * un, Math.max(0.7, b[1] * un), 0, 6.2832); fctx.fill(); });
    fctx.globalAlpha = 1;
  }
  /* ---------- ambient dust over the whole section (the original particle story's background grains) ---------- */
  var grains = [], DW = 1, DH = 1, ddpr = 1;
  (function () {
    for (var b = 0, nb = innerWidth < 720 ? 700 : 1600; b < nb; b++)
      grains.push({ r3: Math.random(), ph: Math.random(), sx: Math.random(), sy: Math.random(), s: 0.6 + Math.random() * 1.1 });
  })();
  function sizeDust() {
    if (!dustC) return;
    var r = dustC.getBoundingClientRect();
    ddpr = Math.min(window.devicePixelRatio || 1, 2); DW = Math.max(1, r.width); DH = Math.max(1, r.height);
    dustC.width = Math.round(DW * ddpr); dustC.height = Math.round(DH * ddpr);
  }
  var dustT = 0, dustAt = 0;
  function drawDust(t) {
    if (!dctx) return;
    dctx.setTransform(ddpr, 0, 0, ddpr, 0, 0);
    dctx.clearRect(0, 0, DW, DH);
    // black: light specks as on the site; white: dark grey specks, a little stronger so they still show
    dctx.fillStyle = light ? "rgb(58,61,66)" : "rgb(236,238,241)";
    var k = light ? 1 : 0.8;
    for (var i = 0; i < grains.length; i++) {
      var g = grains[i];
      dctx.globalAlpha = (0.2 + 0.5 * g.r3 * (0.6 + 0.4 * Math.sin(t * 1.3 + g.ph * 40))) * k;
      dctx.fillRect(g.sx * DW + Math.sin(t * 0.15 + g.ph * 6) * 16, g.sy * DH + Math.cos(t * 0.12 + g.ph * 5) * 16, g.s, g.s);
    }
    dctx.globalAlpha = 1;
  }

  var inView = false, running = false, next = 0, last = 0, lastT = 0, lastAnim = 0, lastP = 0;
  function loop(tm) {
    if (!running) return;
    next = requestAnimationFrame(loop); // asked for first, so one failed drawing cannot stop the story
    var gone = Math.max(0, (tm - last) / 1000 || 0), dt = Math.min(0.05, gone); last = tm; lastT = tm / 1000;
    NOW = lastT;
    CL += dt; CROSS = WKS[3] >= 1 ? CROSS + dt : 0; for (var k = 2; k < 6; k++) CLK[k] = WKS[k] > 0 ? CLK[k] + dt * WKS[k] : 0;
    // The moving parts need a fresh drawing even when the page is still (about 30 a second on phones).
    var moved = tick(Math.min(0.3, gone)), slid = glide(dt, tm, moved); // an answer takes three quarters of a second on a slow computer too
    if (moved && !slid) { lastAnim = tm; render(false); }
    else if (!slid && lastP > 0.12 && (!phone || tm - lastAnim > 30)) { lastAnim = tm; render(false); }
    if (!phone) drawDust(lastT);
    else if (!slid) { dustT += dt; if (tm - dustAt > 45) { dustAt = tm; drawDust(dustT); } } // specks drift 2 px a second: 20 pictures a second show the same, and they rest while the page moves
    drawHole(dt, lastT);
  }
  function loopCheck() {
    var want = inView && !reduce.matches;
    if (want && !running) { running = true; last = performance.now(); cancelAnimationFrame(next); next = requestAnimationFrame(loop); }
    else if (!want) running = false;
  }

  function sameSize() { var a = canvas.getBoundingClientRect(), b = dustC ? dustC.getBoundingClientRect() : a; return awake && a.width === W && a.height === H && (!dustC || Math.max(1, b.width) === DW && Math.max(1, b.height) === DH); } // (the watcher also calls once at the start)
  var stackK = 1, stackY = 0.53, artK = 1;
  /* ---------- sizing and scroll wiring ---------- */
  function resize() {
    var r = canvas.getBoundingClientRect(), cs = getComputedStyle(sec);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height); phone = W < 600; stackK = parseFloat(cs.getPropertyValue("--stack-k")) || 1; stackY = parseFloat(cs.getPropertyValue("--stack-y")) || 0.53; artK = phone ? 1 : parseFloat(cs.getPropertyValue("--art-k")) || 1; // optional size-up for the stack (styles.css)
    holdH = holdEl ? holdEl.offsetHeight : 0;
    EX = reduce.matches ? 0 : parseFloat(getComputedStyle(art).scrollMarginTop) || 0; // how much higher the picture box starts than steps 01 and 02 use (story.css)
    CW = Math.round(W * dpr); CH = Math.round(H * dpr);
    if (near && !awake && phone && !reduce.matches) { awake = true; if (pen) pen.on = true; } // (a window made narrow while the section is there)
    choosePen();
    if (pen && !awake) { if (!readying && document.readyState === "complete") quiet(getReady); return; } // see wake()
    MD = Math.min(window.devicePixelRatio || 1, 3); // the mark is drawn at the phone's full density
    measure(); if (near) loadRings(); // (how large they are shown is known now)
    sizeDust(); drawDust(phone ? dustT : lastT);
    render(true);
  }
  // the site's black/white toggle: redraw everything in the new tone at once, on screen or not
  function onTheme() {
    readTheme();
    drawDust(phone ? dustT : lastT);
    render(true);
    holeAt = -1; drawHole(0, lastT);
  }
  document.addEventListener("ac-theme", onTheme);
  if (window.MutationObserver) new MutationObserver(function () { if ((document.documentElement.getAttribute("data-theme") === "light") !== light) onTheme(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  var away = 0; // how far the pinned picture has gone up with the page (0 while pinned)
  var holdH = 0, seen = null; // the hold's height; where the section stood when last looked at
  function progress() {
    var r = seen = track.getBoundingClientRect(); away = Math.min(0, r.bottom - window.innerHeight);
    var span = r.height - holdH - window.innerHeight; // 1 = the end of today's scroll; the added layers and the hold come after it
    return span > 0 ? clamp(-r.top / span, 0, WARP[WARP.length - 1][0]) : 0;
  }
  // The drawing glides toward the scroll position (about a fifth of a second to catch up), so a wheel
  // notch becomes a smooth move instead of a jump. Off screen it simply snaps to where the page is.
  var shown = null;
  function shownP() { if (shown === null) shown = progress(); return shown; }
  function glide(dt, tm, busy) {
    var target = progress(), d = target - shownP(); mark5(seen, target);
    if (Math.abs(d) < 0.00005) { if (d !== 0) { shown = target; render(false); return true; } return false; }
    shown += d * (1 - Math.exp(-dt * 11));
    if (phone && !busy && Math.abs(d) < 0.003 && tm - lastAnim < 30) return true; // phones: the last three pixels of the glide, 30 pictures a second like the picture at rest
    lastAnim = tm; render(false);
    return true;
  }
  var queued = false, close = !("IntersectionObserver" in window); // close: the section is on screen or less than a screen away
  function onScroll() {
    if (running || !close || reduce.matches || pen && !awake) return; // the running loop eases toward the new position; without motion the picture never changes
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; if (running) return; var q = progress(); if (q === shown) return; shown = q; render(false); }); // above and below the section it stays the same: nothing is drawn there
  }
  if (window.CSS && CSS.registerProperty) try { CSS.registerProperty({ name: "--in", syntax: "<number>", inherits: false, initialValue: "0" }); } catch (e) {} // --in is for the text block itself: what is inside need not be worked out again when it changes
  sec.classList.add("mz-live");
  // Turning the phone, another window size or the other layout changes the height of the whole page: who stood at the last step stays at the last step.
  // (at5: 1 = it holds still, 0.9 = still coming in or just begun to move on, 0 = elsewhere)
  var at5 = 0, keep = 0, wasW = window.innerWidth, wasH = window.innerHeight;
  function atStep(part, r, q) {
    r = r || (reduce.matches ? lastS : track).getBoundingClientRect(); var h = window.innerHeight;
    return reduce.matches ? r.top < h * 0.6 && Math.max(r.bottom, art.getBoundingClientRect().bottom) > h * 0.2 : r.top < 0 && r.bottom > h * part - 1 && warp(q == null ? progress() : q) >= (part < 1 ? T.line0 : T.end - 0.005);
  }
  function mark5(r, q) { if (!keep && window.innerWidth === wasW && window.innerHeight === wasH) at5 = atStep(1, r, q) ? 1 : atStep(0.9, r, q) ? 0.9 : 0; }
  function onResize() {
    var other = flatten(), turned = window.innerWidth !== wasW;
    if (other) placeAnchor();
    resize(); wasW = window.innerWidth; wasH = window.innerHeight;
    if (at5 && (other || turned || !touch.matches)) { clearTimeout(keep); keep = -1; requestAnimationFrame(function () { stay(2, other || touch.matches); }); } // on a touch screen a new height alone is the address bar
  }
  // puts the page at the last step (all: also when it still shows), and looks again n times: the sections above settle for a moment after a turn
  function stay(n, all) {
    if (!keep) return; clearTimeout(keep);
    if (all || !atStep(at5)) anchor.scrollIntoView({ block: "start", behavior: "instant" });
    keep = n ? setTimeout(function () { stay(n - 1, all); }, 220) : 0;
  }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (e) { window.addEventListener(e, function () { clearTimeout(keep); keep = 0; }, { passive: true }); });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("scroll", function () { if (!running && (inView || at5)) mark5(); }, { passive: true }); // (while it runs, glide() does it)
  window.addEventListener("resize", onResize);
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (!pen || !sameSize()) resize(); }); ro.observe(canvas); if (dustC) ro.observe(dustC); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { close = en[en.length - 1].isIntersecting; if (close) onScroll(); }, { rootMargin: "60% 0px" }).observe(track);
    new IntersectionObserver(function (en, io) { if (en[en.length - 1].isIntersecting) { io.disconnect(); near = hurry = true; if (!readying) getReady(); if (!pen || awake) loadRings(); if (fctx && !reduce.matches) setTimeout(phone ? someGrains : startGrains, 60); } }, { rootMargin: "60% 0px" }).observe(track); // the grains too, before anything here moves: made as the black hole appears they cost a visible pause
    new IntersectionObserver(function (en) { inView = en[en.length - 1].isIntersecting; /* (the newest: after a turn two reports can come at once) */ if (inView && !running) shown = null; if (inView) wake(); else if (!keep) at5 = 0; loopCheck(); if (inView) render(false); }).observe(track);
  } else inView = true;
  [calm, low].forEach(function (m) { if (m.addEventListener) m.addEventListener("change", onResize); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resize(); });
  // #deliver lands where the last step holds still; without motion it stays inside the step itself
  function placeAnchor() { var on = !reduce.matches; anchor.classList.toggle("on", on); if (on) track.insertBefore(anchor, track.firstChild); else lastS.insertBefore(anchor, lastS.firstChild); }
  placeAnchor(); // opened at #deliver the browser goes there by itself, also when this file comes late; a scroll from here would only pull back who has already moved on
  // Tab from anywhere above reaches the answers and the layers' names: the page then goes to the step
  // (and once more a moment later: Safari follows a focus with a scroll of its own, which stopped at the top of the section)
  function toStep() { if (!reduce.matches && lastP < T.end - 0.005) anchor.scrollIntoView({ block: "start" }); }
  [lastS, names].forEach(function (el) { el.addEventListener("focusin", function () { toStep(); setTimeout(toStep, 50); }); });
  resize();
  if (pen && !awake) { if (document.readyState === "complete") quiet(getReady); else window.addEventListener("load", function () { setTimeout(function () { quiet(getReady); }, 300); }); }
  // tap a layer: its plate (its name is a button). A second tap, another layer, Escape or an answer closes it.
  var stageXY = function (e) { var r = art.getBoundingClientRect(); return layerAt(e.clientX - r.left, e.clientY - r.top); }, busy = "a, button, label, input, .st-last.on";
  stage.addEventListener("click", function (e) { if (e.target.closest(busy)) return; var k = stageXY(e); if (k >= 0) openLayer(k); });
  stage.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") stage.style.cursor = !e.target.closest(busy) && stageXY(e) >= 0 ? "pointer" : ""; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") openLayer(-1); });
  // the answers
  picks.forEach(function (el) { el.addEventListener("change", function () { if (el.checked) choose(el); }); if (el.checked) choose(el); });
  // coming back with the Back button, the browser puts the chosen answer back after this script has run
  window.addEventListener("pageshow", function () { picks.forEach(function (el) { if (el.checked && +el.getAttribute("data-cut") !== cut) choose(el); }); });
})();
