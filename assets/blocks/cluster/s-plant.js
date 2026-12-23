/* Home block 02, scene: Power plant. Two 115 m cooling towers with drifting vapour, the turbine hall, the boiler block, two stacks and the big switchyard.
   In front of them our part: a small substation takes power straight from the switchyard to seven AI modules (or one AI hall). There are no gas engines here.
   True metres, x east, y up, z south, y 0 = site ground. Sample site. */
(function () {
  "use strict";
  const CXE = window.CXE, A = CXE.MAT, K = CXE.K, Y = K.Y, R = CXE.region, E = (a, b) => Object.assign({}, a, b), PI = Math.PI, cos = Math.cos, sin = Math.sin;
  const PX = -8, PZ = 97;                               // middle of our pad
  const T1 = [-112, -96], T2 = [2, -92], TOP = 115;     // the two cooling towers
  // the tower's true shape: a hyperbola with its waist at 88 m
  const shell = (y) => { const d = (y - 88) / (y < 88 ? 60 : 65); return 24.5 * Math.sqrt(1 + d * d); };
  // the road round our pad, corners rounded; cars and the truck follow the same points
  const LOOP = (() => { const x0 = -84, x1 = 108, z0 = 58, z1 = 139, r = 13, p = [[10, z0]], c = (x, z, a) => { for (let i = 0; i <= 6; i++) { const t = a + i / 6 * PI / 2; p.push([x + cos(t) * r, z + sin(t) * r]); } }; c(x1 - r, z0 + r, -PI / 2); c(x1 - r, z1 - r, 0); c(x0 + r, z1 - r, PI / 2); c(x0 + r, z0 + r, PI); p.push([10, z0]); return p; })();
  const along = (pts, s) => { let n = pts.length, tot = 0; for (let i = 1; i < n; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); s = ((s % tot) + tot) % tot; for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l) return [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; s -= l; } return [pts[0][0], pts[0][1], 1, 0]; };
  const LAYERS = 6, PUFFS = 14;

  // dashed outline with corner lamps: room for later
  function dashed(B, x0, z0, x1, z1, y, st, on, w) { const c = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.round(l / st), at = (t) => [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]; for (let k = 0; k < n; k++) B.line(at(k / n), at((k + on) / n), { w, b: .85 }); B.line(p, [p[0], y + 1.6, p[2]], { w: .16, b: .9 }); B.light(p[0], y + 1.8, p[2], .9, .8); } }

  // ------------------------------------------------------------------------------------------------- one cooling tower
  function tower(B, am) {
    const seg = B.q ? 72 : 44, a0 = -PI / 2, full = [a0, a0 + PI * 2], back = [a0 + PI * 2, a0];
    B.lathe(0, 0, 0, [[48.4, 0], [48.4, 1.9], [47.6, 1.9], [47.6, .9]], E(Y.conc, { m: A.PLAIN, s: .42, seg, flat: 1 })); B.ring(0, 1.15, 0, 30, 47.6, { m: A.WATER, s: 1, e: 0, p: 2, seg });
    // rain under the fill, seen between the legs
    B.lathe(0, 0, 0, [[38.4, 8.6], [38.4, 1.1]], { m: A.FALL, s: .52, e: 0, p: 9, seg, arc: back, ao: 1 });
    const n = B.q ? 40 : 28; for (let i = 0; i < n; i++) { const p = (r, y, k) => { const t = (i + k) / n * PI * 2; return [cos(t) * r, y, sin(t) * r]; }; [-.5, .5].forEach((k) => B.rod(p(45.2, .9, 0), p(41.4, 8.4, k), .48, { s: .62, e: 0, seg: B.q ? 6 : 5 })); B.at(cos(i / n * PI * 2) * 45.2, .9, sin(i / n * PI * 2) * 45.2, -i / n * PI * 2, () => B.box(0, 0, 0, 1.9, .8, 1.9, E(Y.conc, { s: .5 }))); }
    B.lathe(0, 0, 0, [[41.9, 7.7], [42, 9.6], [40.6, 9.8]], { m: A.PLAIN, s: .6, e: .9, seg, flat: 1 });
    const ys = [9.6, 16, 25, 36, 47, 58, 69, 79, 88, 97, 106, TOP]; B.lathe(0, 0, 0, ys.map((y) => [shell(y), y]), { m: A.DAM, s: .44, e: .8, p: 1.9, seg, arc: full, ao: .8 });
    B.lathe(0, 0, 0, [TOP, 104, 92, 80].map((y) => [shell(y) - .8, y]), { m: A.PLAIN, s: .16, e: .2, p: 0, seg, arc: back, ao: 1 });
    // crown: stiffening ring, walkway, rail, beacons
    const rt = shell(TOP); B.lathe(0, 0, 0, [[rt, TOP - 1.4], [rt + 1.7, TOP - .5], [rt + 1.7, TOP]], { m: A.PLAIN, s: .62, e: .95, seg, flat: 1 }); B.ring(0, TOP, 0, rt - .9, rt + 1.7, { s: .55, e: .9, seg }); const rl = []; for (let i = 0; i <= 40; i++) rl.push([cos(i / 40 * PI * 2) * (rt + 1.6), TOP, sin(i / 40 * PI * 2) * (rt + 1.6)]); B.rail(rl, { every: 4 });
    for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2 + .3; B.light(cos(t) * (rt + 1.6), TOP + 1.9, sin(t) * (rt + 1.6), 2.2, .95, { k: i % 2 }); B.light(cos(t) * (shell(60) + .6), 60, sin(t) * (shell(60) + .6), 1.5, .75); }
    // the ladder up the shell with its rest platforms, and the stair to the door above the basin
    const L = (y, o) => [cos(am) * (shell(y) + .5) - sin(am) * o, y, sin(am) * (shell(y) + .5) + cos(am) * o]; [-.45, .45].forEach((o) => B.poly(ys.map((y) => L(y, o)), { w: .13, b: .8 })); if (B.q) for (let y = 10; y < TOP; y += 1.2) B.line(L(y, -.45), L(y, .45), { w: .08, b: .6 });
    [30, 52, 74, 96].forEach((y) => B.at(cos(am) * (shell(y) + 1), y, sin(am) * (shell(y) + 1), -am, () => { B.box(0, -.2, 0, 2.6, .2, 4, { s: .5, e: .9, b: 1 }); B.rail([[-1, 0, -2], [1.3, 0, -2], [1.3, 0, 2], [-1, 0, 2]], { every: 2 }); B.light(1.2, 1.5, 2, 1.3, .8); }));
    B.at(cos(am) * 42, 0, sin(am) * 42, -am, () => { B.box(.4, 9.6, 0, 1.4, 3, 2.4, { m: A.PLAIN, s: .3, e: .9, r: E(Y.lit, { s: .7, p: .8 }) }); B.box(3, 9.4, 0, 5, .25, 4, { s: .5, e: .9, b: 1 }); B.rail([[5.5, 9.65, -2], [5.5, 9.65, 2]]); [-1.8, 1.8].forEach((z) => B.box(5.2, 0, z, .3, 9.4, .3, Y.steel)); B.at(4.4, 0, 14.6, PI / 2, () => B.stair(0, 0, 0, 9.6, 12.6, 1.4)); });
  }
  /* one billow of vapour, 1 m in size: points on a cloud of balls, drawn only where sun falls or an edge turns. Split in layers, so a billow thins out point by
     point and never blinks off. */
  function billow(B, name, ink) { // ink: on the white theme the dots are dark, so they draw the billow's shaded side and its outline instead; else it would look like smoke
    const r = CXE.rnd(913), b = [[0, 0, 0, .60]], S = [-.60, .62, .50], pts = [], N = (B.q ? 1800 : 900); for (let i = 0; i < 26; i++) { const t = r() * PI * 2, u = r() * 1.6 - .7, k = Math.sqrt(1 - Math.min(1, u * u)), d = .46 + r() * .24; b.push([cos(t) * k * d, u * d, sin(t) * k * d, .14 + r() * .18]); }
    const sum = b.reduce((q, p) => q + p[3] * p[3], 0);
    for (let g = 0; g < 60000 && pts.length < N; g++) {
      let w = r() * sum, i = 0; while (i < b.length - 1 && (w -= b[i][3] * b[i][3]) > 0) i++; const u = r() * 2 - 1, t = r() * PI * 2, k = Math.sqrt(1 - u * u), n = [cos(t) * k, u, sin(t) * k], c = b[i], h = c[3] * (.9 + r() * r() * .34), p = [c[0] + n[0] * h, c[1] + n[1] * h, c[2] + n[2] * h];
      if (n[2] * .9 + n[0] * .35 < -.15) continue; let inside = 0; for (let j = 0; j < b.length; j++) if (j !== i && Math.hypot(p[0] - b[j][0], p[1] - b[j][1], p[2] - b[j][2]) < b[j][3] * .98) { inside = 1; break; } if (inside) continue;
      const l = Math.max(0, n[0] * S[0] + n[1] * S[1] + n[2] * S[2]), e = Math.pow(1 - Math.abs(n[2] * .93 + n[0] * .35), 3); const d = Math.pow(1 - l, 5); if (r() > (ink ? .6 * d + .4 * e : .12 + .88 * Math.max(l * l, e * .16))) continue; pts.push([p, ink ? .05 + .13 * d + .05 * e : .10 + .48 * l * l]);
    }
    for (let q = 0; q < LAYERS; q++) B.part(name + q, () => { for (let i = q; i < pts.length; i += LAYERS) B.light(pts[i][0][0], pts[i][0][1], pts[i][0][2], .012, pts[i][1], { min: B.q ? .78 : .55 }); });
  }

  // ------------------------------------------------------------------------------------------------- turbine hall, 110 x 40 x 28 m
  function turbineHall(B) {
    const x = 55, z = 20, H = 28, n = 11, w = 110 / n; B.box(0, 0, 0, 113, .4, 43, Y.slab); B.box(0, 0, 0, 110, H, 40, { m: A.CORR, s: .2, e: .95, p: 1, f: null, r: null, t: { m: A.PLAIN, s: .15, e: .95, p: 5 } });
    const wall = (W, m, big) => { // one long or short wall in its own x, facing +z at z 0
      const c = W / m; B.quad([-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, 5, 0], [-W / 2, 5, 0], { m: A.DAM, s: .4, e: .9, p: 2.5 }); B.quad([-W / 2, 5, 0], [W / 2, 5, 0], [W / 2, H, 0], [-W / 2, H, 0], { m: A.CORR, s: .2, e: .95, p: 1 });
      for (let i = 0; i <= m; i++) B.box(-W / 2 + c * i, 0, .5, 1.3, H - 1, 1.1, { m: A.PLAIN, s: .42, e: .95 });
      for (let i = 0; i < m; i++) { const a = -W / 2 + c * i + 1.5, b = a + c - 3; if (big && i === 1) { B.quad([a - .5, .4, .12], [b + .5, .4, .12], [b + .5, 13, .12], [a - .5, 13, .12], E(Y.lit, { s: .75, p: 2.2 })); B.quad([a, 15.5, .12], [b, 15.5, .12], [b, 21.5, .12], [a, 21.5, .12], E(Y.lit, { p: 1.5 })); } else B.quad([a, 7, .12], [b, 7, .12], [b, 21.5, .12], [a, 21.5, .12], E(Y.lit, { s: .95, p: 1.5 })); B.quad([a, 23, .12], [b, 23, .12], [b, 26.2, .12], [a, 26.2, .12], E(Y.louvre, { p: .5 })); if (!big && i % 3 === 0) { B.box(a + 1.2, .4, .2, 1.6, 2.6, .2, { m: A.LED, s: .8, e: 0 }); B.light(a + 1.2, 3.6, .8, 1.4, .9); } }
    };
    B.at(0, 0, z, 0, () => wall(110, n, 0)); B.at(x, 0, 0, PI / 2, () => wall(40, 4, 1));
    B.box(0, H, 0, 111.6, 1.2, 41.6, { m: A.PLAIN, s: .46, e: .95, t: { s: .13, p: 5.5 } }); B.rail([[-55, H + 1.2, 20], [55, H + 1.2, 20], [55, H + 1.2, -20]], { every: 3 });
    // the long roof light over the machines, vents and fans beside it
    B.box(0, H + 1.2, 3, 98, 3.4, 9, { m: A.GLOW, s: .8, e: .95, p: 2, t: { m: A.PLAIN, s: .4, e: .95, p: 7 } }); B.box(0, H + 4.6, 3, 99, .4, 10.4, Y.white);
    for (let i = 0; i < 9; i++) { B.box(-48 + i * 12, H + 1.2, 13.4, 5, 1.5, 4.6, E(Y.louvre, { t: Y.dark })); B.fan(-48 + i * 12, H + 2.7, 13.4, 1.9); if (B.q) B.rod([-42 + i * 12, H + 1.2, 13.4], [-42 + i * 12, H + 3.4, 13.4], .4, E(Y.round, { cap: 1 })); }
    // the higher bay behind: feed-water tanks on top
    B.box(0, H, -15, 104, 9, 10, { m: A.CORR, s: .24, e: .95, p: 1, t: { m: A.PLAIN, s: .16, e: .95, p: 5 } }); for (let i = 0; i < 9; i++) B.quad([-49 + i * 11.4, H + 3.4, -9.9], [-42.6 + i * 11.4, H + 3.4, -9.9], [-42.6 + i * 11.4, H + 6.8, -9.9], [-49 + i * 11.4, H + 6.8, -9.9], E(Y.lit, { s: .6, p: 1.6 })); B.rail([[-52, H + 9, -10], [52, H + 9, -10]], { every: 3 }); [-24, 18].forEach((q) => B.at(q, H + 9, -15, 0, () => K.vessel(B, 2.1, 26))); [-54, 0, 54].forEach((q) => B.light(q, H + 2.6, 20, 1.6, .9));
  }
  // ------------------------------------------------------------------------------------------------- boiler block, 58 m, with its open steel floors
  function boiler(B) {
    B.box(3, 0, 3.5, 50, .3, 44, Y.slab); B.box(0, 0, 0, 38, 50, 32, { m: A.CORR, s: .22, e: .95, p: 1.4, t: { m: A.PLAIN, s: .16, e: .95, p: 4 } }); B.box(-3, 50, -2, 28, 8, 24, { m: A.CORR, s: .27, e: .95, p: 1, t: { m: A.PLAIN, s: .18, e: .95, p: 4 } }); B.box(-3, 58, -2, 29, .6, 25, Y.white);
    [8, 17, 26, 35, 44].forEach((y, i) => { B.box(0, y, 16.15, 38, .5, .3, { s: .5, e: .6 }); for (let k = 0; k < 5; k++) if ((k * 3 + i) % 4) B.quad([-17 + k * 7, y + 2, 16.1], [-13 + k * 7, y + 2, 16.1], [-13 + k * 7, y + 5, 16.1], [-17 + k * 7, y + 5, 16.1], E(Y.lit, { s: .7, p: 1.4 })); });
    // open floors on the south and east side: columns, bracing, decks, lamps
    const fl = [9, 18, 27, 36, 45]; [-19, -9.5, 0, 9.5, 19, 26].forEach((x) => { if (x < 26) B.box(x, 0, 23, .7, 50, .7, Y.steel); [-16, -3, 10, 23].forEach((z) => { if (x === 26) B.box(x, 0, z, .7, 50, .7, Y.steel); }); });
    fl.concat([50]).forEach((y, i) => { B.box(0, y - .3, 19.6, 39, .3, 7, { s: .34, e: .9, b: 1 }); B.box(22.6, y - .3, 3.5, 7, .3, 39.6, { s: .34, e: .9, b: 1 }); B.rail([[-19, y, 23], [26, y, 23], [26, y, -16]], { every: 3 }); [[-10, 22.6], [10, 22.6], [25.6, 10], [25.6, -8]].forEach((p) => { B.line([p[0], y, p[1]], [p[0], y + 3, p[1]], { w: .12, b: .7 }); B.light(p[0], y + 3, p[1], 1.3, .8); }); const y0 = i ? fl[i - 1] : 0; [[-19, -9.5], [9.5, 19]].forEach((q) => { B.line([q[0], y0, 23.4], [q[1], y - .3, 23.4], { w: .28, b: .6 }); B.line([q[1], y0, 23.4], [q[0], y - .3, 23.4], { w: .28, b: .6 }); }); [[-16, -3], [10, 23]].forEach((q) => { B.line([26.4, y0, q[0]], [26.4, y - .3, q[1]], { w: .28, b: .6 }); B.line([26.4, y0, q[1]], [26.4, y - .3, q[0]], { w: .28, b: .6 }); }); });
    [-12, -4, 5, 13].forEach((x, i) => B.rod([x, i % 2 ? 9 : 18, 19.4], [x, 49, 19.4], i % 2 ? 1 : .6, { s: .5 })); B.rail([[-19, 50, 16], [-19, 50, -16]], { every: 3 }); B.rail([[-17.5, 58.6, 10.4], [11.5, 58.6, 10.4], [11.5, 58.6, -14.4]], { every: 3 }); [-10, 4].forEach((x) => { B.box(x, 58.6, 2, 5, 2.4, 5, E(Y.louvre, { t: Y.dark })); B.fan(x, 61, 2, 2); }); B.light(-17, 60.4, 10, 1.8, .9, { k: 1 }); B.light(11, 60.4, 10, 1.8, .9, { k: 1 });
    // stair tower
    B.box(-22.4, 0, 12, 6, 53, 7, { m: A.DAM, s: .42, e: .95, p: 3 }); for (let i = 0; i < 9; i++) B.box(-22.4, 4 + i * 5.4, 15.55, 1.6, 2.6, .2, E(Y.lit, { p: 1.6 }));
  }

  (CXE.scenes = CXE.scenes || {}).plant = {
    view: { d: { t: [-8, 8, 96], yaw: 0.33, pitch: 0.23, hw: 100, hh: 75, fov: 48 }, p: { t: [-8, 8, 96], yaw: 0.33, pitch: 0.29, hw: 80, hh: 94, fov: 44 } },
    fog: [330, 600], glow: [-60, 90, -400, .34, .24],
    *build(B) {   // hands over in small pieces, so the picture on screen never waits for it
      const q = B.q, G = R.ground("plant"), lamp = (x, z, h, a) => B.at(x, 0, z, a || 0, () => K.pole(B, h || 10)), rnd = CXE.rnd(31);
      B.at(T1[0], 0, T1[1], 0, () => tower(B, .62)); B.at(T2[0], 0, T2[1], 0, () => tower(B, 1.9)); billow(B, "vapour", 0); billow(B, "drawn", 1);
      [T1, T2].forEach((t) => B.emit({ A: [t[0] - 12, 112, t[1]], B: [t[0] + 12, 112, t[1]], V: [1.2, 3.4, .2], W: [.22, -.05, .03], J0: 12, J1: 26, life: 17, size: .34, n: 900, b: .26, turb: 5 }));

      yield; B.at(58, 0, -22, 0, () => turbineHall(B)); B.at(82, 0, -74, 0, () => boiler(B));
      [[70, -106], [98, -106]].forEach((p) => { B.at(p[0], 0, p[1], 0, () => K.stack(B, 4.2, 128, { rings: 5, r2: 2.9 })); B.box(p[0], 30, -96.4, 6, 7, 13.2, { m: A.PLAIN, s: .4, e: .95, p: 3, b: 1 }); [-93, -99].forEach((z) => B.box(p[0], 0, z, 4, 30, .8, Y.steel)); });

      // ---------------------------------------------------------------- cooling water: pump house, two big pipes to the hall, water treatment
      yield; B.at(-44, 0, -28, 0, () => { B.box(0, 0, 0, 24, .3, 15, Y.slab); B.box(0, .3, 0, 20, 8, 11, { m: A.CORR, s: .24, e: .95, p: .8, t: { m: A.PLAIN, s: .16, e: .95, p: 5 } }); for (let i = 0; i < 5; i++) B.quad([-9 + i * 3.7, 3, 5.6], [-6.2 + i * 3.7, 3, 5.6], [-6.2 + i * 3.7, 6.6, 5.6], [-9 + i * 3.7, 6.6, 5.6], E(Y.lit, { p: 1.4 })); B.box(9.9, .3, 0, .4, 4.6, 4, E(Y.lit, { s: .6, p: 2 })); B.box(0, 8.3, 0, 20.8, .5, 11.8, Y.white); [-5, 5].forEach((x) => B.fan(x, 8.8, 0, 1.4)); });
      [-32.5, -27.5].forEach((z) => { B.pipe([[-34, 2.6, z], [2.6, 2.6, z]], 1.35, { s: .5, e: .5, p: 0, flange: 9, post: 0, every: 7 }); B.pipe([[-54, 2.6, z], [-62, 2.6, z - 1], [-81, 2.6, z - 29]], 1.35, { s: .5, flange: 9, post: 0, every: 8 }); }); B.pipe([[-20, 2.6, -32.5], [-20, 5.8, -32.5], [-13, 5.8, -46], [-10, 5.8, -52]], 1.1, { s: .46, flange: 8 });
      yield; [[-40, -53, 5.4, 8], [-54, -62, 5.4, 8]].forEach((t) => B.at(t[0], 0, t[1], 0, () => K.tank(B, t[2], t[3], { a: .4 }))); B.at(-14, 0, -14, 0, () => K.house(B, { L: 12, W: 5 }));

      // ---------------------------------------------------------------- transformers at the wall of the hall, between fire walls, then the switchyard
      B.at(58, 0, 5.4, 0, () => { B.box(0, 0, 0, 84, .25, 14, Y.gravel); [-24, 0, 24].forEach((x) => { B.at(x, .25, .4, PI, () => K.transformer(B, { k: 1.95 })); [-1, 1].forEach((k) => B.box(x + k * 8.4, .25, 0, .6, 8.4, 12, E(Y.conc, { s: .44, e: .95 }))); [-1.5, 0, 1.5].forEach((k) => B.pipe([[x + k * 1.2, 7.4, -7.4], [x + k * 1.2, 7.4, -2.8], [x + k * 1.2, 5.6, -2.2]], .42, { s: .55 })); [-1, 0, 1].forEach((k) => K.wire(B, [x + k * 2.05, 8.7, -.5], [x + k * 3.7, 11.8, 10.6], .8, { w: .09, b: .75 })); }); });
      yield; B.at(58, 0, 31, 0, () => {
        B.box(0, 0, 0, 74, .25, 37, Y.gravel); [-24, 0, 24].forEach((x) => { B.at(x, .25, 0, 0, () => K.bay(B)); [-15, 15].forEach((z) => B.at(x, .25, z, 0, () => K.gantry(B, { w: 13, h: 13.4 }))); [-1, 0, 1].forEach((k) => K.wire(B, [x + k * 3.8, 11.6, -15], [x + k * 3.8, 11.6, 15], 1.4)); });
        // two busbars across the bays on posts
        [-11.5, 11.5].forEach((z) => [0, 1.8].forEach((d) => { B.rod([-31, 6.4, z + d], [31, 6.4, z + d], .12, { s: .8, seg: 6 }); for (let x = -30; x <= 30; x += 12) { B.box(x, .25, z + d, .3, 3.9, .3, Y.steel); K.insulator(B.push().move(x, 4.1, z + d), 2.3); B.pop(); } }));
        [-34, 12].forEach((x) => B.at(x, .25, 3, PI / 2, () => K.house(B, { L: 13, W: 4 }))); K.fenceRect(B, -36.6, -18.2, 36.6, 18.2); [-12, 12].forEach((x) => B.at(x, .25, -6, 0, () => K.pole(B, 12)));
      });
      // lines out over the hills
      const pyl = [[132, 2, 36], [172, -100, 40], [150, -222, 42], [92, -330, 44], [40, -440, 44]], arm = pyl.map((p, i) => { const a = pyl[Math.max(0, i - 1)], b = pyl[Math.min(pyl.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), px = -dz / l, pz = dx / l, y = G(p[0], p[1]) - .3, h = p[2]; B.at(p[0], y, p[1], Math.atan2(-pz, px), () => K.tower(B, h)); const o = []; [.66, .78, .9].forEach((k, j) => [-1, 1].forEach((s) => { const w = s * h * (.17 - j * .025); o.push([p[0] + px * w, y + h * k - 1.6, p[1] + pz * w]); })); return o; });
      yield; for (let i = 0; i < arm.length - 1; i++) arm[i].forEach((a, j) => K.wire(B, a, arm[i + 1][j], 5, { w: .12, b: .6 })); [0, 1, 2].forEach((k) => K.wire(B, [78 + k * 3.8, 11.8, 16], arm[0][k * 2], 1.5, { w: .09 }));

      // ---------------------------------------------------------------- our substation, fed straight from the switchyard
      B.at(80, 0, 87, 0, () => { B.box(0, 0, 0, 34, .25, 30, Y.gravel); B.at(-2, .25, -11, 0, () => K.gantry(B, { w: 13, h: 11 })); [-7, 3].forEach((x) => B.at(x, .25, -2.5, PI, () => K.transformer(B, { k: 1.35 }))); B.box(-2, .25, -2.5, .5, 5.4, 8, E(Y.conc, { s: .46, e: .95 })); B.at(-3, .25, 9, 0, () => K.house(B, { L: 20, W: 5, H: 3.8 })); B.at(12.6, .25, 0, PI / 2, () => K.house(B, { L: 9, W: 3.4 })); K.fenceRect(B, -16.6, -14.6, 16.6, 14.6); }); [-1, 0, 1].forEach((k) => K.wire(B, [58 + k * 3.8, 11.8, 46], [78 + k * 3.9, 9.6, 76], 1.8, { w: .09, b: .75 }));
      yield; B.flow([[58, 7.4, -2], [58, 7.6, 3], [58, 11.9, 16], [58, 10.4, 31], [58, 11.9, 46], [68, 9.3, 61], [78, 10, 76], [78, 6, 83], [78, 1, PZ], [66, .9, PZ], [54, .9, PZ]], { px: 2.4, b: 1, sp: 20, per: 32, tail: .5, a: .4 });

      // ---------------------------------------------------------------- roads, the staff building, cars, people
      const trail = (p) => { for (let c = 0; c < 3; c++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(p[p.length - 1]); p = o; } return p.map((v) => { const y = G(v[0], v[1]); return [v[0], y + (Math.abs(y) < .02 ? .11 : .55), v[1]]; }); };
      yield; K.road(B, LOOP.map((p) => [p[0], .16, p[1]]), 8, { round: 0 }); K.road(B, trail([[-70, 58], [-150, 58], [-196, 30], [-222, -40], [-236, -120], [-200, -190], [-190, -290], [-230, -380]]), 7, { round: 0 }); K.road(B, trail([[112, 100], [150, 102], [190, 112], [230, 134], [290, 120], [350, 60]]), 7, { round: 0 });
      // the plant's own road, past the staff building to the pump house and the turbine hall
      K.road(B, [[4, .055, 53.6], [4, .055, 0], [-140, .055, 0], [-172, .055, 42]], 6.4); B.at(-52, .14, 1.7, 0, () => K.truck(B, { box: 1 })); [[-20, 5], [-56, 5], [9.4, 24], [-134, 6]].forEach((p) => lamp(p[0], p[1], 9, 1.4));
      yield; B.at(-96, 0, 15, 0, () => { B.box(0, 0, 0, 52, .3, 20, Y.slab); B.box(0, .3, 0, 46, 11.4, 14, { m: A.CORR, s: .22, e: .95, p: .8, t: { m: A.PLAIN, s: .15, e: .95, p: 5 } }); [1.2, 4.9, 8.6].forEach((y) => { for (let i = 0; i < 10; i++) B.quad([-22.4 + i * 4.5, y, 7.1], [-18.6 + i * 4.5, y, 7.1], [-18.6 + i * 4.5, y + 2.3, 7.1], [-22.4 + i * 4.5, y + 2.3, 7.1], { m: A.GLOW, s: (i * 7 + y * 3) % 5 < 1.4 ? .25 : .85, e: .8, p: 1.3 }); [0, 1].forEach((j) => B.quad([23.1, y, 6 - j * 6.4], [23.1, y, .8 - j * 6.4], [23.1, y + 2.3, .8 - j * 6.4], [23.1, y + 2.3, 6 - j * 6.4], { m: A.GLOW, s: .8, e: .8, p: 1.3 })); }); B.box(0, 11.7, 0, 46.6, .6, 14.6, Y.white); B.at(8, 12.3, 0, 0, () => K.cooler(B, { L: 8, W: 3.6, n: 3, r: 1 })); B.box(-8, 12.3, 0, 8, 2.2, 5, E(Y.louvre, { t: Y.dark })); B.box(4, 3.9, 8.6, 7, .3, 3.4, E(Y.white, { b: 1 })); });
      B.box(-100, 0, 42.2, 56, .16, 24.4, E(Y.road, { s: .085, e: .6 })); for (let i = 0; i <= 17; i++) B.line([-126 + i * 3, .22, 32], [-126 + i * 3, .22, 37], { w: .12, b: .4 }); for (let i = 0; i < 17; i++) if (rnd() < .62) B.at(-124.5 + i * 3, .18, 34.6, PI / 2 * (rnd() < .5 ? 1 : -1), () => K.pickup(B));
      yield; [[-60, 52], [-20, 52], [14, 52], [102, 74], [102, 116], [40, 144.5], [-10, 144.5], [-56, 144.5], [-90, 88], [-90, 122], [-122, 47], [-78, 47], [118, -4], [-28, -20]].forEach((p, i) => lamp(p[0], p[1], 10, i % 2 ? .3 : 1.2)); [[-30, 46], [-27.6, 45.4], [10, 49], [100, 52], [-70, 28], [-4, -8]].forEach((p) => B.at(p[0], 0, p[1], 0, () => K.person(B)));
      const ok = (x, z) => !(x > -146 && x < 138 && z > -152 && z < 148) && !(x > 100 && z > 88 && z < 156) && !(x < -130 && z > -50 && z < 72 && x > -230) && !(x < -182 && x > -246 && z < -40) && !(x > 180 && z > 60 && z < 146); let made = 0; for (let i = 0; i < 4000 && made < (q ? 260 : 110); i++) { const a = rnd() * PI * 2, d = 150 + rnd() * 260, x = cos(a) * d, z = sin(a) * d; if (!ok(x, z) || z > 170 && x > -40) continue; made++; B.at(x, G(x, z) - .5, z, 0, () => K.tree(B, 8 + rnd() * 9)); }
      yield; for (let i = 0; i < 9; i++) if (Math.abs(i - 2) > 1 && i !== 7) B.at(-52 + i * 8, 0, 48 + rnd(), 0, () => K.tree(B, 6 + rnd() * 3));
      B.pool(T1[0], T1[1], 78, .16); B.pool(T2[0], T2[1], 78, .14); B.pool(58, 18, 62, .32); B.pool(80, 86, 32, .3); B.pool(PX + 16, PZ, 60, .46); B.pool(-98, 30, 44, .2);
      yield; B.part("car", () => K.pickup(B)); B.part("lorry", () => K.truck(B, { box: 1 }));

      // ---------------------------------------------------------------- the two builds on the same pad
      B.at(PX, 0, PZ, 0, () => K.hall(B));
      yield; B.group("mods"); B.at(PX, 0, PZ, 0, () => {
        B.box(0, 0, 0, 126, .3, 50, E(Y.slab, { s: .19, p: 6 })); const X = (i) => -52 + i * 20.4, Z = (j) => (j ? 11.5 : -11.5);
        for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const on = i > 1 && !(j === 1 && i === 2) || 0; if (on) { B.at(X(i), .3, Z(j), 0, () => K.module(B)); B.at(X(i) + 4.6, .3, Z(j) + (j ? -5 : 5), 0, () => { B.box(0, 0, 0, 2.6, 2.1, 1.6, E(Y.louvre, { s: .34, t: Y.steel })); B.box(-2.4, 0, 0, 1.2, 2.3, 1.4, Y.white); }); } else dashed(B, X(i) - 7.4, Z(j) - 2.4, X(i) + 7.4, Z(j) + 2.4, .42, 1.6, .62, .16); }
        B.at(8, .3, 0, 0, () => K.rack(B, 104, { h: 3.4, w: 2.6, n: 4, every: 7 })); B.flow([[60, .9, 2.4], [-14, .9, 2.4]], { px: 1.8, b: 1, sp: 20, per: 32, tail: .5, a: .34 }); [2, 3, 4, 5].forEach((i) => [0, 1].forEach((j) => { if (j && i === 2) return; B.flow([[X(i) + 4.6, .9, 2.4], [X(i) + 4.6, .9, j ? 5.6 : -5.6]], { px: 1.6, b: 1, sp: 8, per: 12, tail: .5, a: .34 }); }));
        K.fenceRect(B, -62.6, -24.6, 62.6, 24.6); [[-60, -23], [-20, -23], [22, -23], [60, -23], [-60, 23], [-20, 23], [22, 23], [60, 23]].forEach((p) => B.at(p[0], .3, p[1], 0, () => K.pole(B, 8))); [[14, 4.6], [16, 5.2], [40, 17], [-24, 3], [31, -5]].forEach((p) => B.at(p[0], .3, p[1], 0, () => K.person(B))); B.at(-30, .3, 18.6, 0, () => K.pickup(B));
      }); B.group("base");
      B.label("why", 46, 35, -18); B.label("hall", PX, 20, PZ);
    },
    groups: { hall: ["hall", "hall-in", "hall-shell"], mod: ["mods"] }, hall: { c: PX, L: 120 }, cast: [[-4, 20, -20], 180],
    pools: [], tick(S, t) {
      // billows rise out of the towers, grow, lean over with the wind and thin out
      const V = [], white = document.documentElement.getAttribute("data-theme") === "light"; for (let q = 0; q < LAYERS; q++) { V.push([S.part((white ? "drawn" : "vapour") + q), 0]); S.part((white ? "vapour" : "drawn") + q).n(0); }
      [T1, T2].forEach((c, j) => { for (let i = 0; i < PUFFS; i++) {
        const u = ((t / 40 + (i + j * .37) / PUFFS) % 1 + 1) % 1, w = Math.pow(u, 1.8), k = i * 2.4 + j * 1.3, s = 14.6 + 27 * u, x = c[0] + 126 * w + 5 * sin(k) * (1 + 3 * u), y = 99.5 + 53 * Math.pow(u, .48) + 9 * u * sin(k * 2.9), z = c[1] + 20 * w + 5 * cos(k) * (1 + 3 * u), n = Math.ceil(LAYERS * Math.min(1, (1 - u) * 1.9));
        for (let q = 0; q < n; q++) { const v = V[(q + i) % LAYERS]; v[0].set(v[1]++, x, y, z, .55 * sin(k) + t * .012, .3 * sin(k * 1.3), .5 * cos(k * 1.9), s); }
      } }); V.forEach((v) => v[0].n(v[1]));
      const L = S.part("lorry"), C = S.part("car"), go = (P, i, s, y) => { const a = along(LOOP, s), o = along(LOOP, s + 3); const h = Math.atan2(-(a[3] + o[3]), a[2] + o[2]); P.set(i, a[0] - a[3] * 2, y, a[1] + a[2] * 2, h, 0, 0, 1); }; go(L, 0, t * 6 + 330, .2); go(C, 0, t * 7 + 90, .2); go(C, 1, t * 7 + 230, .2);
    }
  };
})();
