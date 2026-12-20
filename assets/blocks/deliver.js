/* What we deliver, option A "Exploded section" (v4 round 2, job 37). Plain JS, no libraries, no renders, no ACD drawings.
   Draws one flat front elevation (an architect's section) pulled apart into six wide horizontal bands, bottom to top:
   land, energy at the meter, power made on site, the hall, racks and the liquid loop, servers.
   Each band is drawn twice (lit and quiet) and cross-faded: the visitor's side reads "You bring" (hairline, dashed),
   ours reads "We deliver" (bold platinum, soft glow). A bright split line opens the stack at the cut and glides (~1.1 s)
   when the audience or level changes. The stack breathes apart and together very slowly, and energy rises up one central
   riser as a slow beam. Layouts: "wide" (desktop; long elevations, labels left, brackets right) and "tall" (phone; end
   elevations for engines and modules, labels in the gaps, chips on the split).
   ?still and prefers-reduced-motion show a settled exploded state; the loop pauses off screen. */
(function () {
  "use strict";
  var sec = document.getElementById("deliver");
  if (!sec || !sec.classList.contains("xa")) return;
  var d = document, NS = "http://www.w3.org/2000/svg";
  var Q = new URLSearchParams(location.search), STILL = Q.has("still");
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var art = sec.querySelector("[data-xa-art]"), live = sec.querySelector("[data-xa-live]");
  var PHONE = window.matchMedia("(max-width: 599.98px)");

  var LAYERS = [
    { n: "01", name: "Land and pad", sub: "Terrain and a level pad" },
    { n: "02", name: "Energy at the meter", sub: "Metered at the fence" },
    { n: "03", name: "Power made on site", sub: "4 + 1 engines and switchgear" },
    { n: "04", name: "The hall", sub: "AI modules and dry coolers" },
    { n: "05", name: "Racks and the liquid loop", short: "Racks and liquid loop", sub: "Rack row, CDU and the loop" },
    { n: "06", name: "Servers", sub: "Compute trays" }
  ];

  /* H = band heights (bottom to top), G = gap, A = breathing amplitude, E = extra opening at the split */
  var MODES = {
    wide: { VW: 1280, X0: 236, X1: 1066, CX: 640, H: [74, 98, 62, 46, 118, 54], G: 38, A: 7, E: 76, top: 20, bot: 14, BX: 1098, phone: false },
    tall: { VW: 358, X0: 8, X1: 350, CX: 179, H: [52, 82, 62, 48, 74, 60], G: 54, A: 4, E: 96, top: 44, bot: 8, phone: true }
  };

  function el(tag, attrs, parent) { var n = d.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function f(x) { return Math.round(x * 10) / 10; }
  function R(x, y, w, h) { return "M" + f(x) + " " + f(y) + "h" + f(w) + "v" + f(h) + "h" + f(-w) + "Z"; }
  function Ln(pts) { return "M" + pts.map(function (p) { return f(p[0]) + " " + f(p[1]); }).join("L"); }
  function Pg(pts) { return Ln(pts) + "Z"; }
  function p(g, cls, dd) { return el("path", { "class": cls, d: dd }, g); }

  var M, svg, labs, bands = [], riser, beams = [], split, node, brackets, tags, andMore, ghost, built = false;

  /* ---------------- band drawings (local coords: y = 0 is the band floor, up is negative) ---------------- */

  function slab(g) {
    p(g, "k", Ln([[M.X0, 0], [M.X1, 0]]));
    p(g, "h", Ln([[M.X0, 4], [M.X1, 4]]) + Ln([[M.X0, 0], [M.X0, 4]]) + Ln([[M.X1, 0], [M.X1, 4]]));
  }

  /* 01 land: a terrain profile with a level pad cut in the middle */
  var PADY = 0;
  function land(g) {
    var H = M.H[0], X0 = M.X0, X1 = M.X1, CX = M.CX;
    var Pw = M.phone ? 92 : 252, Sw = M.phone ? 22 : 48, py = -0.5 * H;
    PADY = py;
    function t(x) {
      var u = (x - X0) / (X1 - X0);
      return -0.6 * H - (M.phone ? 5 : 9) * (1 - u) + (M.phone ? 3 : 6) * Math.sin(u * 9.1 + 0.4) + (M.phone ? 1.5 : 2.6) * Math.sin(u * 23 + 1.3);
    }
    function y(x) {
      var dd = Math.abs(x - CX);
      if (dd <= Pw) return py;
      if (dd < Pw + Sw) { var k = (dd - Pw) / Sw; return py + (t(x) - py) * k; }
      return t(x);
    }
    var pts = [], st = M.phone ? 3 : 4;
    for (var x = X0; x <= X1 + 0.1; x += st) pts.push([x, y(x)]);
    [CX - Pw, CX + Pw, CX - Pw - Sw, CX + Pw + Sw].forEach(function (x) { pts.push([x, y(x)]); });
    pts.sort(function (a, b) { return a[0] - b[0]; });
    // ground under the surface: a soft fill, then strata
    p(g, "fl-g", Ln(pts) + "L" + X1 + " 0L" + X0 + " 0Z");
    p(g, "h dsh", Ln(pts.map(function (q) { return [q[0], q[1] + (M.phone ? 12 : 16)]; })));
    p(g, "h dsh", Ln(pts.map(function (q) { return [q[0], q[1] + (M.phone ? 24 : 32)]; })));
    p(g, "k", Ln(pts));
    // pad: gravel course and the riser footing
    p(g, "m", Ln([[CX - Pw, py + 4], [CX + Pw, py + 4]]));
    p(g, "fl k", R(CX - (M.phone ? 9 : 14), py - 4, M.phone ? 18 : 28, 4));
    // fence posts at the pad edge
    var fx = [CX - Pw + 6, CX + Pw - 6], fh = M.phone ? 10 : 14;
    fx.forEach(function (x) { p(g, "m", Ln([[x, py], [x, py - fh]]) + Ln([[x - 5, py - fh], [x + 5, py - fh]])); });
  }
  function ghosts(g) {
    // across a region: two more sites on the same terrain, each a faint stack of six lines
    var xs = M.phone ? [36, 322] : [M.X0 + 64, M.X1 - 64], w = M.phone ? 22 : 34, sp = M.phone ? 4 : 6;
    xs.forEach(function (x) {
      var base = -0.62 * M.H[0] - 4;
      var dd = "";
      for (var i = 0; i < 6; i++) dd += Ln([[x - w / 2, base - i * sp], [x + w / 2, base - i * sp]]);
      p(g, "m", dd);
      p(g, "h dsh", Ln([[x, base], [x, base - 5 * sp - 10]]));
    });
    p(g, "h dsh", Ln([[xs[0] + w / 2 + 6, -0.62 * M.H[0] + 10], [xs[1] - w / 2 - 6, -0.62 * M.H[0] + 10]]));
  }

  /* 02 energy: source silhouettes in elevation, lines into one meter at the fence, then up the riser */
  function pumpjack(g, x, k) {
    var s = function (v) { return v * k; };
    p(g, "m", R(x, -s(4), s(100), s(4)));
    p(g, "fl k", Pg([[x + s(66), -s(4)], [x + s(92), -s(4)], [x + s(92), -s(14)], [x + s(66), -s(14)]]));
    p(g, "k", Ln([[x + s(44), -s(4)], [x + s(54), -s(44)], [x + s(64), -s(4)]]) + Ln([[x + s(48), -s(22)], [x + s(60), -s(22)]]));
    p(g, "k thick", Ln([[x + s(10), -s(48)], [x + s(92), -s(40)]]));
    p(g, "fl k", "M" + f(x + s(16)) + " " + f(-s(55)) + "L" + f(x + s(6)) + " " + f(-s(56)) + "Q" + f(x - s(4)) + " " + f(-s(46)) + " " + f(x + s(6)) + " " + f(-s(35)) + "L" + f(x + s(16)) + " " + f(-s(38)) + "Z");
    p(g, "m", Ln([[x + s(1), -s(42)], [x + s(1), -s(12)]]));
    p(g, "fl m", R(x - s(4), -s(12), s(10), s(8)));
    p(g, "m", Ln([[x + s(90), -s(40)], [x + s(84), -s(24)]]));
    p(g, "fl k", "M" + f(x + s(84) + s(9)) + " " + f(-s(18)) + "a" + f(s(9)) + " " + f(s(9)) + " 0 1 1 " + f(-s(18)) + " 0a" + f(s(9)) + " " + f(s(9)) + " 0 1 1 " + f(s(18)) + " 0Z");
    p(g, "m", Ln([[x + s(84), -s(18)], [x + s(84), -s(24)]]));
    return x + s(1);
  }
  function mound(g, a, b, h) {
    var w = b - a;
    var top = "M" + f(a) + " 0Q" + f(a + w * 0.14) + " " + f(-h * 0.96) + " " + f(a + w * 0.3) + " " + f(-h) + "L" + f(a + w * 0.7) + " " + f(-h) + "Q" + f(a + w * 0.86) + " " + f(-h * 0.96) + " " + f(b) + " 0";
    p(g, "fl", top + "Z");
    p(g, "k", top);
    // liner and cover
    var i = h * 0.22;
    p(g, "h dsh", "M" + f(a + w * 0.08) + " 0Q" + f(a + w * 0.18) + " " + f(-h * 0.7) + " " + f(a + w * 0.32) + " " + f(-h + i) + "L" + f(a + w * 0.68) + " " + f(-h + i) + "Q" + f(a + w * 0.82) + " " + f(-h * 0.7) + " " + f(b - w * 0.08) + " 0");
    // gas wells and their header
    var wx = [0.36, 0.5, 0.64].map(function (u) { return a + w * u; }), up = M.phone ? 7 : 10;
    wx.forEach(function (x) {
      p(g, "h dsh", Ln([[x, -h + 2], [x, -h * 0.25]]));
      p(g, "m", Ln([[x, -h], [x, -h - up]]) + Ln([[x - 3, -h - up], [x + 3, -h - up]]));
    });
    p(g, "m", Ln([[wx[0], -h - up * 0.5], [wx[2], -h - up * 0.5], [a + w * 0.78, -h - up * 0.5], [b - w * 0.04, -3]]));
  }
  function dam(g, x, hd, k) {
    // reservoir to the right; downstream face sloping to the left, powerhouse at the toe
    var s = function (v) { return v * k; };
    var cw = s(14), bw = s(58), res = M.phone ? 76 : 58;
    p(g, "fl k", Pg([[x, 0], [x + bw - cw, -hd], [x + bw, -hd], [x + bw, 0]]));
    p(g, "h", Ln([[x + bw - cw + 2, -hd + 5], [x + bw - 2, -hd + 5]]));
    // water and the far bank
    var wl = -hd + s(8), we = x + bw + s(res);
    p(g, "fl-w", Pg([[x + bw, wl], [we, wl], [we - s(26), 0], [x + bw, 0]]));
    p(g, "m", Ln([[x + bw, wl], [we, wl]]));
    p(g, "h", Ln([[x + bw + s(10), wl + 5], [x + bw + s(26), wl + 5]]) + Ln([[x + bw + s(38), wl + 9], [x + bw + s(58), wl + 9]]) + Ln([[x + bw + s(20), wl + 14], [x + bw + s(34), wl + 14]]));
    p(g, "k", Ln([[we - s(26), 0], [we + s(4), wl - s(4)], [we + s(22), wl - s(4)]]));
    // penstock and powerhouse
    p(g, "h", Ln([[x + bw, -s(20)], [x + s(10), -s(9)]]));
    p(g, "fl k", R(x - s(26), -s(18), s(26), s(18)));
    p(g, "m", Ln([[x - s(28), -s(18)], [x + s(2), -s(18)]]) + R(x - s(20), -s(10), s(6), s(10)));
    return x - s(26);
  }
  function wind(g, x, th, bl) {
    p(g, "fl k", Pg([[x - 3.2, 0], [x + 3.2, 0], [x + 1.5, -th], [x - 1.5, -th]]));
    p(g, "m", Ln([[x - 9, 0], [x + 9, 0]]));
    var hy = -th;
    [-90, 30, 150].forEach(function (a) {
      var r = a * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r), nx = -sn, ny = c;
      var b0 = [x + c * 3.5, hy + sn * 3.5], tip = [x + c * bl, hy + sn * bl];
      var mid = [x + c * bl * 0.3, hy + sn * bl * 0.3];
      p(g, "fl k", Pg([[b0[0] + nx * 1.2, b0[1] + ny * 1.2], [mid[0] + nx * 2.6, mid[1] + ny * 2.6], tip, [mid[0] - nx * 0.9, mid[1] - ny * 0.9], [b0[0] - nx * 1.2, b0[1] - ny * 1.2]]));
    });
    p(g, "fl k", "M" + f(x + 3.6) + " " + f(hy) + "a3.6 3.6 0 1 1 -7.2 0a3.6 3.6 0 1 1 7.2 0Z");
  }
  function meter(g, cx, k) {
    var s = function (v) { return v * k; };
    p(g, "m", R(cx - s(32), -s(4), s(64), s(4)));
    p(g, "fl k", R(cx - s(20), -s(26), s(40), s(22)));
    p(g, "m", "M" + f(cx - s(6) + s(7)) + " " + f(-s(15)) + "a" + f(s(7)) + " " + f(s(7)) + " 0 1 1 " + f(-s(14)) + " 0a" + f(s(7)) + " " + f(s(7)) + " 0 1 1 " + f(s(14)) + " 0Z");
    p(g, "m", Ln([[cx - s(6), -s(15)], [cx - s(2), -s(19)]]));
    p(g, "h", Ln([[cx + s(6), -s(22)], [cx + s(16), -s(22)]]) + Ln([[cx + s(6), -s(17)], [cx + s(16), -s(17)]]) + Ln([[cx + s(6), -s(12)], [cx + s(16), -s(12)]]));
    // flanges
    p(g, "m", Ln([[cx - s(24), -s(13)], [cx - s(24), -s(5)]]) + Ln([[cx + s(24), -s(13)], [cx + s(24), -s(5)]]));
    // the fence the meter sits at
    var fh = s(30);
    [cx - s(44), cx + s(44)].forEach(function (x) {
      p(g, "m", Ln([[x, 0], [x, -fh]]) + Ln([[x - s(6), -fh + 2], [x + s(6), -fh + 2]]));
      p(g, "h", Ln([[x - s(8), -fh * 0.45], [x + s(8), -fh * 0.45]]) + Ln([[x - s(8), -fh * 0.8], [x + s(8), -fh * 0.8]]));
    });
  }
  function energy(g, kind) {
    var X0 = M.X0, X1 = M.X1, CX = M.CX, ph = M.phone;
    p(g, "k", Ln([[X0, 0], [X1, 0]]));
    var tk = ""; for (var x = X0 + 6; x < X1; x += ph ? 12 : 14) tk += Ln([[x, 1], [x - 5, 7]]);
    p(g, "h", tk);
    var py = ph ? -6 : -8, k = ph ? 0.6 : 1;
    var pjx = ph ? X0 + 2 : X0 + 14, mx0 = ph ? X0 + 86 : X0 + 154, mx1 = ph ? X0 + 140 : X0 + 334;
    mound(g, mx0, mx1, ph ? 22 : 36);
    var pk = ph ? 0.72 : 1.22, wellX = pumpjack(g, pjx, pk);
    var wx = ph ? CX + 44 : CX + 112, dx = ph ? CX + 84 : CX + 196;
    wind(g, wx, ph ? 40 : 64, ph ? 20 : 30);
    var phx = dam(g, dx, ph ? 40 : 66, ph ? 0.5 : 1);
    // the lines in: gas from the left, power from the right, both to the meter
    var mw = 24 * k;
    p(g, "pipe", Ln([[wellX + 6 * pk, -8 * pk], [wellX + 6 * pk, py], [CX - mw - 8 * k, py]]));
    p(g, "pipe", Ln([[phx, py], [CX + mw + 8 * k, py]]));
    if (kind === "lit") {
      p(g, "fw", Ln([[wellX + 6 * pk, py], [CX - mw - 8 * k, py]]));
      p(g, "fw r", Ln([[phx, py], [CX + mw + 8 * k, py]]));
    }
    meter(g, CX, k);
  }

  /* 03 power: 4 + 1 engines (the spare hollow) and switchgear on the riser */
  function genset(g, x, s, spare) {
    var L = 12.2 * s, H = 2.9 * s;
    if (spare) {
      p(g, "hol", R(x, -H, L, H) + R(x + 3.6 * s, -H - 2.3 * s, 0.6 * s, 2.3 * s) + R(x + 2.4 * s, -H - 0.7 * s, 3.4 * s, 0.7 * s));
      return x + L * 0.72;
    }
    p(g, "fl k", R(x, -H, L, H));
    p(g, "h", Ln([[x, -0.35 * s], [x + L, -0.35 * s]]));
    var rx = x + L - 1.8 * s, lv = "";
    p(g, "m", R(rx, -H + 0.35 * s, 1.5 * s, H - 0.7 * s));
    for (var y = -H + 0.7 * s; y < -0.5 * s; y += 0.42 * s) lv += Ln([[rx + 0.2 * s, y], [rx + 1.3 * s, y]]);
    p(g, "h", lv);
    var dr = "";
    for (var i = 0; i < 3; i++) dr += R(x + (1.1 + i * 2.7) * s, -H + 0.5 * s, 1.7 * s, H - 0.85 * s);
    p(g, "h", dr);
    p(g, "fl m", R(x + 2.4 * s, -H - 0.7 * s, 3.4 * s, 0.7 * s));
    p(g, "fl k", R(x + 3.6 * s, -H - 2.3 * s, 0.6 * s, 1.6 * s));
    return x + L * 0.72;
  }
  function gensetEnd(g, x, s, spare) {
    var W = 2.44 * s, H = 2.9 * s;
    if (spare) { p(g, "hol", R(x, -H, W, H) + R(x + 0.55 * W, -H - 2.0 * s, 0.5 * s, 2.0 * s)); return x + 0.3 * W; }
    p(g, "fl k", R(x, -H, W, H));
    var lv = ""; for (var y = -H + 0.5 * s; y < -0.6 * s; y += 0.38 * s) lv += Ln([[x + 0.3 * s, y], [x + W - 0.3 * s, y]]);
    p(g, "h", lv);
    p(g, "fl k", R(x + 0.55 * W, -H - 2.0 * s, 0.5 * s, 2.0 * s));
    return x + 0.3 * W;
  }
  function switchgear(g, cx, s, end) {
    var w = end ? 1.5 * s : 4.4 * s, h = 2.5 * s, x = cx - w / 2, dd = "";
    p(g, "fl k", R(x, -h, w, h));
    var n = end ? 1 : 4;
    for (var i = 1; i < n; i++) dd += Ln([[x + w * i / n, -h], [x + w * i / n, 0]]);
    for (i = 0; i < n; i++) dd += Ln([[x + w * (i + 0.5) / n - 0.15 * s, -h * 0.55], [x + w * (i + 0.5) / n + 0.15 * s, -h * 0.55]]);
    p(g, "h", dd);
    p(g, "fl m", R(x + 0.2 * s, -h - 0.5 * s, w - 0.4 * s, 0.5 * s));
    return -h - 0.5 * s;
  }
  function power(g, kind) {
    slab(g);
    var CX = M.CX, ph = M.phone, s = ph ? 11 : 9.5;
    var unit = ph ? 2.44 * s : 12.2 * s, gap = ph ? 9 : 14, sw = ph ? 1.5 * s : 4.4 * s;
    var xs = [CX - sw / 2 - gap - unit * 2 - gap, CX - sw / 2 - gap - unit, CX + sw / 2 + gap, CX + sw / 2 + gap + unit + gap];
    var spareX = xs[3] + unit + (ph ? 18 : 30);
    var H = 2.9 * s, by = -H - (ph ? 2.9 : 1.4) * s;
    var draw = ph ? gensetEnd : genset;
    // bus over the engines, drops to each and to the switchgear
    var drops = xs.map(function (x) { return x + (ph ? 0.3 : 0.72) * unit; });
    var spareDrop = spareX + (ph ? 0.3 : 0.72) * unit;
    p(g, "m", Ln([[drops[0], by], [drops[3], by]]) + drops.map(function (x) { return Ln([[x, by], [x, -H]]); }).join(""));
    p(g, "h dsh", Ln([[drops[3], by], [spareDrop, by], [spareDrop, -H]]));
    if (kind === "lit") { p(g, "fw r", Ln([[drops[0], by], [CX, by]])); p(g, "fw", Ln([[CX, by], [drops[3], by]])); }
    xs.forEach(function (x) { draw(g, x, s, false); });
    draw(g, spareX, s, true);
    var top = switchgear(g, CX, s, ph);
    p(g, "m", Ln([[CX, top], [CX, by]]));
  }

  /* 04 the hall: AI modules on the riser, dry coolers either side, the coolant pipes between */
  function module(g, x, s, end) {
    var L = end ? 2.44 * s : 12.2 * s, H = 3.0 * s, dd = "";
    p(g, "fl k", R(x, -H, L, H));
    if (end) {
      dd += Ln([[x + L / 2, -H + 0.3 * s], [x + L / 2, -0.15 * s]]) + R(x + 0.25 * s, -H + 0.3 * s, L - 0.5 * s, H - 0.45 * s);
      dd += Ln([[x + L / 2 - 0.35 * s, -H * 0.5], [x + L / 2 - 0.35 * s, -H * 0.3]]) + Ln([[x + L / 2 + 0.35 * s, -H * 0.5], [x + L / 2 + 0.35 * s, -H * 0.3]]);
    } else {
      for (var u = 1.22; u < 12.1; u += 1.22) dd += Ln([[x + u * s, -H + 0.3 * s], [x + u * s, -0.2 * s]]);
      dd += Ln([[x, -H + 0.3 * s], [x + L, -H + 0.3 * s]]);
    }
    p(g, "h", dd);
    if (!end) p(g, "m", R(x + 0.5 * s, -H + 0.6 * s, 0.95 * s, H - 0.6 * s));
  }
  function cooler(g, x, s, end) {
    var L = end ? 2.3 * s : 6 * s, legs = 1.3 * s, cb = 0.8 * s, dd = "";
    var lx = end ? [x + 0.15 * s, x + L - 0.15 * s] : [x + 0.2 * s, x + L / 3, x + 2 * L / 3, x + L - 0.2 * s];
    lx.forEach(function (q) { dd += Ln([[q, 0], [q, -legs]]); });
    p(g, "m", dd + Ln([[lx[0], -legs * 0.4], [lx[lx.length - 1], -legs * 0.4]]));
    p(g, "fl k", R(x, -legs - cb, L, cb));
    var z = "", n = end ? 1 : 6;
    for (var i = 0; i < n; i++) { var a = x + L * i / n, b = x + L * (i + 1) / n; z += Ln([[a + 1, -legs - cb + 1.5], [(a + b) / 2, -legs - 1.5], [b - 1, -legs - cb + 1.5]]); }
    p(g, "h", z);
    var nf = end ? 1 : 3, fw = end ? 1.5 * s : 1.4 * s;
    var fd = "";
    for (i = 0; i < nf; i++) { var fx = end ? x + (L - fw) / 2 : x + (0.45 + i * 1.95) * s; fd += R(fx, -legs - cb - 0.45 * s, fw, 0.45 * s); }
    p(g, "fl m", fd);
    return L;
  }
  function hall(g, kind) {
    slab(g);
    var CX = M.CX, ph = M.phone, s = ph ? 11 : 9.5;
    var mL = ph ? 2.44 * s : 12.2 * s, mg = ph ? 7 : 14, cL = ph ? 2.3 * s : 6 * s, cg = ph ? 8 : 12, toC = ph ? 10 : 22;
    var mx = [CX - mL / 2 - mg - mL, CX - mL / 2, CX + mL / 2 + mg];
    var nc = ph ? 2 : 2;
    var cl = [], cr = [];
    for (var i = 0; i < nc; i++) { cl.push(mx[0] - toC - cL - i * (cL + cg)); cr.push(mx[2] + mL + toC + i * (cL + cg)); }
    var xa = cl[nc - 1] + cL * 0.5, xb = cr[nc - 1] + cL * 0.5, y1 = -0.35 * s, y2 = -0.75 * s;
    p(g, "pipe", Ln([[xa, y1], [xb, y1]]) + Ln([[xa, y2], [xb, y2]]));
    if (kind === "lit") { p(g, "fw", Ln([[CX, y1], [xb, y1]])); p(g, "fw r", Ln([[xa, y1], [CX, y1]])); }
    cl.concat(cr).forEach(function (x) { cooler(g, x, s, ph); });
    mx.forEach(function (x) { module(g, x, s, ph); });
  }

  /* 05 racks and the liquid loop: a rack row with the CDU on the riser, the facility loop around it */
  function racks(g, kind) {
    slab(g);
    var CX = M.CX, ph = M.phone, s = ph ? 20 : 34, H = M.H[4];
    var rw = 0.6 * s, rh = 2.3 * s, cw = 0.8 * s, n = 7;
    // the facility loop: a supply and a return line around the row, out toward the dry coolers
    var a = M.X0 + (ph ? 6 : 24), b = M.X1 - (ph ? 6 : 24), t = -H + (ph ? 6 : 8), bt = ph ? -5 : -8, r = ph ? 10 : 16, o = ph ? 5 : 6;
    function loop(i) {
      var A = a + i, B = b - i, T = t + i, Bt = bt - i, rr = Math.max(4, r - i);
      return "M" + f(CX) + " " + f(T) + "L" + f(B - rr) + " " + f(T) + "Q" + f(B) + " " + f(T) + " " + f(B) + " " + f(T + rr) + "L" + f(B) + " " + f(Bt - rr) + "Q" + f(B) + " " + f(Bt) + " " + f(B - rr) + " " + f(Bt) +
        "L" + f(A + rr) + " " + f(Bt) + "Q" + f(A) + " " + f(Bt) + " " + f(A) + " " + f(Bt - rr) + "L" + f(A) + " " + f(T + rr) + "Q" + f(A) + " " + f(T) + " " + f(A + rr) + " " + f(T) + "Z";
    }
    p(g, "pipe", loop(0));
    p(g, "pipe2", loop(o));
    if (kind === "lit") { p(g, "fw slow", loop(0)); p(g, "fw slow r", loop(o)); }
    // the row: n racks, the CDU, n racks
    var left = CX - cw / 2 - n * rw, dd = "", step = ph ? 0.2 : 0.13;
    var xs = [];
    for (var i = 0; i < n; i++) xs.push(left + i * rw);
    for (i = 0; i < n; i++) xs.push(CX + cw / 2 + i * rw);
    // manifold over the row with drops
    var my = -rh - (ph ? 4 : 7);
    p(g, "m", Ln([[xs[0] + rw / 2, my], [xs[xs.length - 1] + rw / 2, my]]) + xs.map(function (x) { return Ln([[x + rw / 2, my], [x + rw / 2, -rh]]); }).join(""));
    if (kind === "lit") p(g, "fw", Ln([[CX, my], [xs[xs.length - 1] + rw / 2, my]]) + Ln([[CX, my], [xs[0] + rw / 2, my]]));
    xs.forEach(function (x) {
      p(g, "fl k", R(x, -rh, rw, rh));
      for (var y = -rh + 0.12 * s; y < -0.12 * s; y += step * s) dd += Ln([[x + 0.08 * s, y], [x + rw - 0.08 * s, y]]);
    });
    p(g, "h", dd);
    p(g, "fl k", R(CX - cw / 2, -rh, cw, rh));
    var pr = 0.17 * s, pc = -rh * 0.38;
    p(g, "m", "M" + f(CX + pr) + " " + f(pc) + "a" + f(pr) + " " + f(pr) + " 0 1 1 " + f(-2 * pr) + " 0a" + f(pr) + " " + f(pr) + " 0 1 1 " + f(2 * pr) + " 0Z" + R(CX - cw / 2 + 0.1 * s, -rh + 0.15 * s, cw - 0.2 * s, 0.5 * s));
    p(g, "m", Ln([[CX - 0.15 * s, -rh], [CX - 0.15 * s, t + o]]) + Ln([[CX + 0.15 * s, -rh], [CX + 0.15 * s, t]]));
  }

  /* 06 servers: compute trays in side elevation (cold plates, the manifold at the back) */
  function trays(g, x, s, n) {
    var L = 0.82 * s, h = 0.044 * s, gp = 0.014 * s;
    for (var k = 0; k < n; k++) {
      var yb = -k * (h + gp), yt = yb - h;
      p(g, "fl k", R(x, yt, L, h));
      var dd = Ln([[x + 0.08 * s, yb - h * 0.22], [x + L - 0.05 * s, yb - h * 0.22]]);
      for (var v = 0; v < 5; v++) dd += Ln([[x + (0.012 + v * 0.011) * s, yt + h * 0.2], [x + (0.012 + v * 0.011) * s, yb - h * 0.2]]);
      p(g, "h", dd);
      var cp = "";
      for (var j = 0; j < 4; j++) cp += R(x + (0.3 + j * 0.11) * s, yb - h * 0.22 - h * 0.42, 0.075 * s, h * 0.42);
      cp += R(x + 0.13 * s, yb - h * 0.22 - h * 0.3, 0.06 * s, h * 0.3) + R(x + 0.2 * s, yb - h * 0.22 - h * 0.3, 0.06 * s, h * 0.3);
      p(g, "fl m", cp);
      p(g, "h", Ln([[x + 0.13 * s, yt + h * 0.2], [x + L - 0.02 * s, yt + h * 0.2]]));
      var qy = yt + h * 0.5;
      p(g, "m", Ln([[x + L, qy], [x + L + 0.03 * s, qy]]));
    }
    var mx = x + L + 0.03 * s;
    p(g, "m", Ln([[mx, 2], [mx, -n * (h + gp) - 2]]));
  }
  function servers(g) {
    slab(g);
    var CX = M.CX, ph = M.phone;
    if (ph) { var s = 360; trays(g, CX - 0.425 * s, s, 3); return; }
    s = 300;
    var L = 0.85 * s, gap = 24;
    [CX - L / 2 - gap - L, CX - L / 2, CX + L / 2 + gap].forEach(function (x) { trays(g, x, s, 3); });
  }

  var ART = [land, energy, power, hall, racks, servers];

  /* ---------------- build ---------------- */
  function defs(root) {
    var df = el("defs", {}, root);
    var gb = el("linearGradient", { id: "xa-beam", x1: "0", y1: "1", x2: "0", y2: "0" }, df);
    el("stop", { offset: "0", "stop-color": "currentColor", "stop-opacity": "0" }, gb);
    el("stop", { offset: "0.75", "stop-color": "currentColor", "stop-opacity": ".55" }, gb);
    el("stop", { offset: "1", "stop-color": "currentColor", "stop-opacity": "1" }, gb);
    var gs = el("linearGradient", { id: "xa-split", gradientUnits: "userSpaceOnUse", x1: "0", y1: "0", x2: String(M.phone ? M.VW : M.BX - 8), y2: "0" }, df);
    el("stop", { offset: "0", "stop-color": "currentColor", "stop-opacity": "0" }, gs);
    el("stop", { offset: "0.14", "stop-color": "currentColor", "stop-opacity": ".85" }, gs);
    el("stop", { offset: "0.5", "stop-color": "currentColor", "stop-opacity": "1" }, gs);
    el("stop", { offset: "1", "stop-color": "currentColor", "stop-opacity": "1" }, gs);
    var gz = el("linearGradient", { id: "xa-haze", x1: "0", y1: "0", x2: "0", y2: "1" }, df);
    el("stop", { offset: "0", "stop-color": "currentColor", "stop-opacity": "0" }, gz);
    el("stop", { offset: "0.5", "stop-color": "currentColor", "stop-opacity": ".07" }, gz);
    el("stop", { offset: "1", "stop-color": "currentColor", "stop-opacity": "0" }, gz);
    var gg = el("linearGradient", { id: "xa-ground", x1: "0", y1: "0", x2: "0", y2: "1" }, df);
    el("stop", { offset: "0", "stop-color": "currentColor", "stop-opacity": ".07" }, gg);
    el("stop", { offset: "1", "stop-color": "currentColor", "stop-opacity": "0" }, gg);
    var gh = el("radialGradient", { id: "xa-halo" }, df);
    el("stop", { offset: "0", "stop-color": "currentColor", "stop-opacity": ".55" }, gh);
    el("stop", { offset: "1", "stop-color": "currentColor", "stop-opacity": "0" }, gh);
  }

  function buildBand(i) {
    var g = el("g", { "class": "xa-band", "data-i": i + 1 }, svg);
    ["quiet", "lit"].forEach(function (kind) {
      var k = el("g", { "class": "xa-v xa-" + kind }, g);
      ART[i](k, kind);
    });
    if (i === 0) { ghost = el("g", { "class": "xa-ghost" }, g); ghosts(ghost); }
    var Lr = LAYERS[i], lab = d.createElement("div"); lab.className = "xa-lab";
    lab.innerHTML = '<span class="xa-ln">' + Lr.n + '</span><span class="xa-lt"><span class="xa-long">' + Lr.name + '</span><span class="xa-short">' + (Lr.short || Lr.name) + '</span></span><span class="xa-ls"></span>';
    labs.appendChild(lab);
    return { g: g, lab: lab, sub: lab.querySelector(".xa-ls") };
  }

  function build() {
    M = PHONE.matches ? MODES.tall : MODES.wide;
    art.innerHTML = "";
    svg = el("svg", { "class": "xa-svg", "aria-hidden": "true", focusable: "false" }, art);
    labs = d.createElement("div"); labs.className = "xa-labs"; art.appendChild(labs);
    defs(svg);
    // the riser sits behind the bands (equipment on it hides it, the gaps show it)
    riser = { you: el("line", { "class": "xa-riser you" }, svg), we: el("line", { "class": "xa-riser we" }, svg) };
    bands = [];
    for (var i = 0; i < 6; i++) bands.push(buildBand(i));
    // slow energy beams on the riser, over the bands
    beams = [];
    for (var b = 0; b < 2; b++) {
      var bg = el("g", { "class": "xa-beam" }, svg);
      el("rect", { x: -2.2, y: 0, width: 4.4, height: 1, fill: "url(#xa-beam)", "class": "xa-beam-tail" }, bg);
      el("circle", { r: 18, fill: "url(#xa-halo)", "class": "xa-beam-halo" }, bg);
      el("circle", { r: 3.4, "class": "xa-beam-head" }, bg);
      beams.push(bg);
    }
    // the split: one bright line across, a node where the riser crosses it, brackets at the right
    split = el("g", { "class": "xa-split" }, svg);
    el("rect", { "class": "xa-split-haze", x: 0, y: -26, width: M.phone ? M.VW : M.BX - 8, height: 52, fill: "url(#xa-haze)" }, split);
    el("line", { "class": "xa-split-line", x1: 0, y1: 0, x2: M.phone ? M.VW : M.BX - 8, y2: 0, stroke: "url(#xa-split)" }, split);
    node = el("path", { "class": "xa-node", d: Pg([[-5, 0], [0, -5], [5, 0], [0, 5]]) }, split);
    brackets = M.phone ? null : { up: el("path", { "class": "xa-bracket" }, svg), dn: el("path", { "class": "xa-bracket" }, svg) };
    tags = d.createElement("div"); tags.className = "xa-tags";
    tags.innerHTML = '<div class="xa-tag up"><span class="xa-tt"><i aria-hidden="true"></i><b></b></span><span class="xa-ts"></span></div><div class="xa-tag down"><span class="xa-tt"><i aria-hidden="true"></i><b></b></span><span class="xa-ts"></span></div>';
    art.appendChild(tags);
    andMore = d.createElement("div"); andMore.className = "xa-more"; andMore.textContent = "and more"; art.appendChild(andMore);
    // geometry
    var sumH = M.H.reduce(function (a, b) { return a + b; }, 0);
    M.VH = Math.round(M.top + sumH + 5 * (M.G + M.A) + M.E + M.bot);
    svg.setAttribute("viewBox", "0 0 " + M.VW + " " + M.VH);
    art.style.setProperty("--xa-ar", M.VW + " / " + M.VH);
    built = true; cur = null;
  }

  /* ---------------- state ---------------- */
  var cur = null, st = null, anim = 0;
  function readState() {
    var aud = d.getElementById("xa-aud-t").getAttribute("aria-selected") === "true" ? "t" : "o";
    var pa = d.getElementById("xa-pa-" + aud);
    var tab = pa.querySelector('.xa-levels [role="tab"][aria-selected="true"]') || pa.querySelector('.xa-levels [role="tab"]');
    var lv = d.getElementById(tab.getAttribute("aria-controls"));
    return { owner: aud === "o", cut: +lv.dataset.cut, crown: !!lv.dataset.crown, region: !!lv.dataset.region, you: lv.dataset.you, we: lv.dataset.we };
  }
  function ours(s, i) { return s.owner ? i + 1 > s.cut : i + 1 <= s.cut; }
  function target(s) { var ex = []; for (var j = 0; j < 5; j++) ex.push(j + 1 === s.cut ? M.E : 0); return { ex: ex, rg: s.region ? 1 : 0 }; }

  function apply(s) {
    bands.forEach(function (b, i) {
      var we = ours(s, i), ten = s.owner && i === 5 && !s.crown;
      ["is-we", "is-you", "is-ten"].forEach(function (c) { b.g.classList.remove(c); b.lab.classList.remove(c); });
      var c = ten ? "is-ten" : we ? "is-we" : "is-you";
      b.g.classList.add(c); b.lab.classList.add(c);
      var sub = LAYERS[i].sub, state = false;
      if (i === 5 && s.owner) { sub = s.crown ? "Leased to an AI tenant" : "The AI tenant's"; state = true; }
      if (i === 0 && s.region) { sub = "Several sites in one region"; state = true; }
      b.sub.textContent = sub; b.sub.classList.toggle("xa-state", state);
    });
    var up = tags.querySelector(".up"), dn = tags.querySelector(".down");
    up.className = "xa-tag up " + (s.owner ? "we" : "you"); dn.className = "xa-tag down " + (s.owner ? "you" : "we");
    up.querySelector("b").textContent = s.owner ? "We deliver" : "You bring";
    dn.querySelector("b").textContent = s.owner ? "You bring" : "We deliver";
    up.querySelector(".xa-ts").textContent = s.owner ? s.we : s.you;
    dn.querySelector(".xa-ts").textContent = s.owner ? s.you : s.we;
    if (brackets) { brackets.up.setAttribute("class", "xa-bracket " + (s.owner ? "we" : "you")); brackets.dn.setAttribute("class", "xa-bracket " + (s.owner ? "you" : "we")); }
    riser.we.setAttribute("data-side", s.owner ? "up" : "dn");
    sec.classList.toggle("xa-region", s.region);
    if (live) live.textContent = "You bring: " + s.you + ". We deliver: " + s.we + ".";
  }

  /* ---------------- per-frame geometry ---------------- */
  var G = null; // last computed geometry
  function geom(lo, breath) {
    var y = [], acc = M.VH - M.bot, gaps = [];
    for (var i = 0; i < 6; i++) {
      y.push(acc);
      if (i < 5) { var gp = M.G + M.A * breath + lo.ex[i]; gaps.push(gp); acc -= M.H[i] + gp; }
    }
    // the split: the middle of the opened gap (weighted by how open each gap is)
    var ys = 0, w = 0;
    for (var j = 0; j < 5; j++) { var mid = y[j] - M.H[j] - gaps[j] / 2 + 2; ys += mid * lo.ex[j]; w += lo.ex[j]; }
    ys = w ? ys / w : y[1] - M.H[1] - gaps[1] / 2;
    return { y: y, ys: ys, rg: lo.rg };
  }
  function draw(Gm) {
    G = Gm;
    var VW = M.VW, VH = M.VH;
    bands.forEach(function (b, i) {
      b.g.setAttribute("transform", "translate(0 " + f(Gm.y[i]) + ")");
      if (M.phone) { b.lab.style.top = ((Gm.y[i] - M.H[i] - 6) / VH * 100) + "%"; }
      else { b.lab.style.top = ((Gm.y[i] - M.H[i] / 2 + (i === 0 ? 6 : 0)) / VH * 100) + "%"; }
    });
    // riser: from the pad up to the servers' floor
    var yb = Gm.y[0] + PADY - 4, yt = Gm.y[5];
    var up = riser.we.getAttribute("data-side") === "up";
    riser.we.setAttribute("x1", M.CX); riser.we.setAttribute("x2", M.CX); riser.you.setAttribute("x1", M.CX); riser.you.setAttribute("x2", M.CX);
    riser.we.setAttribute("y1", f(up ? Gm.ys : yb)); riser.we.setAttribute("y2", f(up ? yt : Gm.ys));
    riser.you.setAttribute("y1", f(up ? yb : Gm.ys)); riser.you.setAttribute("y2", f(up ? Gm.ys : yt));
    riser.yb = yb; riser.yt = yt; riser.up = up;
    split.setAttribute("transform", "translate(0 " + f(Gm.ys) + ")");
    node.setAttribute("transform", "translate(" + M.CX + " 0)");
    // brackets (desktop): one for each side of the split
    var topY = Gm.y[5] - M.H[5] + 4, botY = Gm.y[0] - 6;
    if (brackets) {
      var bx = M.BX, t = 8;
      brackets.up.setAttribute("d", Ln([[bx - t, topY], [bx, topY], [bx, Gm.ys - 16]]));
      brackets.dn.setAttribute("d", Ln([[bx, Gm.ys + 16], [bx, botY], [bx - t, botY]]));
      tags.style.left = ((bx + 14) / VW * 100) + "%";
    }
    tags.style.top = (Gm.ys / VH * 100) + "%";
    // "and more", at the end of the energy band
    if (M.phone) { andMore.style.top = ((Gm.y[1] - M.H[1] + 28) / VH * 100) + "%"; }
    else { andMore.style.top = ((Gm.y[1] - 20) / VH * 100) + "%"; andMore.style.left = (M.X1 / VW * 100) + "%"; }
    if (ghost) ghost.style.opacity = Gm.rg;
  }

  /* ---------------- motion ---------------- */
  var BREATH_T = 15, BEAM_T = 9.5;
  var tNow = 0;
  function breathAt(t) { return 0.5 + 0.5 * Math.sin(t / BREATH_T * Math.PI * 2 - Math.PI / 2); }
  function beamsAt(t, fixed) {
    if (!G) return;
    var len = riser.yb - riser.yt, bl = M.phone ? 70 : 120;
    beams.forEach(function (bg, k) {
      var u = fixed != null ? fixed[k] : ((t / BEAM_T + k * 0.5) % 1);
      var y = riser.yb - u * len;
      // brighter on our side of the split
      var weSide = riser.up ? y < G.ys : y > G.ys;
      var dd = Math.abs(y - G.ys), mixv = Math.min(1, dd / 40);
      var a = weSide ? 0.35 + 0.65 * mixv : 0.35;
      var fade = Math.min(1, u / 0.08, (1 - u) / 0.08);
      bg.setAttribute("transform", "translate(" + M.CX + " " + f(y) + ")");
      bg.style.opacity = Math.max(0, a * fade).toFixed(3);
      var tail = bg.firstChild, tl = Math.min(bl, y < riser.yb ? riser.yb - y : 0);
      tail.setAttribute("y", 0); tail.setAttribute("height", f(Math.max(0.1, tl)));
    });
  }

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mix(a, b, t) { return { ex: a.ex.map(function (v, i) { return v + (b.ex[i] - v) * t; }), rg: a.rg + (b.rg - a.rg) * t }; }

  var lo = null, from = null, to = null, t0 = 0, dur = 1100, run = false, raf = 0, tBase = 0, settled = false;
  function frame(now) {
    if (to) {
      var k = Math.min(1, (now - t0) / dur);
      lo = mix(from, to, ease(k));
      if (k >= 1) to = null;
    }
    tNow = (now - tBase) / 1000;
    draw(geom(lo, breathAt(tNow)));
    beamsAt(tNow);
  }
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  function startLoop() { if (run || settled) return; run = true; sec.classList.remove("xa-paused"); tBase = tBase || performance.now() - 2600; raf = requestAnimationFrame(loop); }
  function stopLoop() { run = false; cancelAnimationFrame(raf); sec.classList.add("xa-paused"); }

  function settle() {
    // the settled exploded state: fully apart, beams resting on our side
    draw(geom(lo, 1));
    var we = st.owner ? [0.62, 0.86] : [0.12, 0.34];
    beamsAt(0, we);
  }

  function render() {
    if (!built) return;
    st = readState(); apply(st);
    var tg = target(st);
    if (!lo || settled) { lo = tg; if (settled) { settle(); return; } draw(geom(lo, breathAt(tNow))); beamsAt(tNow); return; }
    from = lo; to = tg; t0 = performance.now();
    if (!run) { // off screen: run the glide on its own
      cancelAnimationFrame(anim);
      (function step(now) { frame(now); if (to && !run) anim = requestAnimationFrame(step); })(t0);
    }
  }

  // theme flip: drop transitions for two frames so every colour changes at once (the drawing is all CSS colour, nothing to redraw)
  function onTheme() {
    sec.classList.add("xa-theming");
    requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.remove("xa-theming"); }); });
  }

  function boot() {
    if (window.MutationObserver) new MutationObserver(onTheme).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    settled = STILL || REDUCED;
    build(); render();
    sec.addEventListener("v3:tab", render);
    var onMode = function () { build(); lo = null; render(); };
    if (PHONE.addEventListener) PHONE.addEventListener("change", onMode); else PHONE.addListener(onMode);
    if (settled) { sec.classList.add("xa-settled"); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) startLoop(); else stopLoop(); }); }, { rootMargin: "80px" }).observe(art);
    } else startLoop();
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", boot); else boot();
})();
