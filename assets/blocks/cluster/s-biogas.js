/* Home block 02, scene: Wastewater biogas. A sewage works by a river: three egg-shaped digesters 30 m high with a bridge and lift tower, a gas holder,
   four round clarifiers with turning bridges and two bubbling aeration basins. The gas is cleaned and runs a small engine row (4 + 1 spare), and the
   engines feed one AI module beside them, with laid-out pads for more. True metres, y 0 = site ground. Sample site. */
(function () {
  "use strict";
  const CXE = window.CXE, A = CXE.MAT, K = CXE.K, Y = K.Y, R = CXE.region, E = (a, b) => Object.assign({}, a, b), PI = Math.PI, TAU = PI * 2;
  // ---- where things stand
  const EZ = -34, EX = [-6, 22, 50], ER = 10.7, TX = -21.5, TOP = 29;               // eggs, lift tower, bridge height
  const CL = [[-47, 15, .6], [-47, -27, 2.5], [-87, 15, 4.1], [-87, -27, 5.3]], CR = 17;   // clarifiers: x, z, start turn
  const HX = -23, HZ = -9, EN = [35.5, 29.9, 24.3, 18.7, 13.1], NX = 15, MX = 45, MZ = 33.6;         // gas holder, engine row, module
  // the egg: radius at a height, and its outline
  const eggR = (y) => { const s = (y - 12.4) / (y < 12.4 ? 16.2 : 18.2), c = Math.sqrt(Math.max(0, 1 - s * s)); return ER * Math.pow(c, y < 12.4 ? .95 : 1.34); };
  const circ = (x, y, z, r, n, a0, a1) => { const p = []; a0 = a0 || 0; a1 = a1 == null ? TAU : a1; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([x + Math.cos(t) * r, y, z + Math.sin(t) * r]); } return p; };
  // the site road: a loop with round corners. s metres along it, o metres to the outside -> [x, z, turn]
  const LP = { x0: -20, x1: 84, z0: 3, z1: 44.5, r: 9 }, LL = 2 * (LP.x1 - LP.x0 + LP.z1 - LP.z0) - 8 * LP.r + TAU * LP.r;
  const loop = (s, o) => {
    const L = LP, r = L.r, w = L.x1 - L.x0 - 2 * r, h = L.z1 - L.z0 - 2 * r, q = PI * r / 2; s = ((s % LL) + LL) % LL; const arc = (cx, cz, a, k) => { const t = a + k / r; return [cx + Math.cos(t) * (r + o), cz + Math.sin(t) * (r + o), -(t + PI / 2)]; };
    if (s < w) return [L.x0 + r + s, L.z0 - o, 0]; s -= w; if (s < q) return arc(L.x1 - r, L.z0 + r, -PI / 2, s); s -= q; if (s < h) return [L.x1 + o, L.z0 + r + s, -PI / 2]; s -= h; if (s < q) return arc(L.x1 - r, L.z1 - r, 0, s); s -= q;
    if (s < w) return [L.x1 - r - s, L.z1 + o, -PI]; s -= w; if (s < q) return arc(L.x0 + r, L.z1 - r, PI / 2, s); s -= q; if (s < h) return [L.x0 - o, L.z1 - r - s, -PI * 1.5]; s -= h; return arc(L.x0 + r, L.z0 + r, PI, s);
  };

  // ------------------------------------------------------------------------------------------------- equipment only this site has
  // one digester: skirt with doors, clad egg, ring bands, top deck with gas dome and mixer
  function egg(B, o) {
    const n = B.q ? 34 : 18, seg = B.q ? 64 : 36, y1 = 29.4, p = []; for (let i = 0; i <= n; i++) { const y = .6 + (y1 - .6) * i / n; p.push([eggR(y), y]); }
    B.lathe(0, 0, 0, p, { m: A.ROUND, s: .54, e: .44, p: TAU * ER / 24, seg, ao: .5 });
    [[6, .3], [12.4, .8], [18.5, .3], [24, .3]].forEach((y) => B.poly(circ(0, y[0], 0, eggR(y[0]) + .07, seg), { w: .18, b: y[1] }));
    // foot: concrete skirt, doors, lit openings, buttresses, a kerb
    B.lathe(0, 0, 0, [[9.6, 0], [9.6, 3.3]], { m: A.DAM, s: .42, e: .9, p: 1.1, seg }); B.ring(0, 3.3, 0, 8.4, 9.6, { s: .5, e: .9, seg }); B.ring(0, .06, 0, 9.5, 11.6, { m: A.GROUND, s: .2, e: .7, seg });
    const m = B.q ? 12 : 8; for (let i = 0; i < m; i++) { const a = i / m * TAU + .2; B.push().rotY(a).move(9.62, 0, 0); if (i % 3 === 1) { B.box(0, 0, 0, .14, 2.4, 1.3, E(Y.white, { s: .24 })); B.box(.08, 1.4, 0, .04, .5, .6, { m: A.LED, s: .85, e: 0 }); B.light(.5, 2.9, 0, 1.3, .8); } else B.box(0, 1.1, 0, .1, 1.2, 1.9, E(Y.lit, { s: .8, p: .7 })); B.box(.02, 0, TAU * 9.6 / m / 2, .4, 3.3, .5, E(Y.conc, { s: .46, e: .9 })); B.pop(); }
    // top: round deck on brackets with a rail, gas dome, mixer motor, valves
    const dr = 4.5; B.lathe(0, 0, 0, [[dr, TOP - .3], [dr, TOP]], { m: A.PLAIN, s: .6, e: .9, seg: 28, ao: 1 }); B.lathe(0, 0, 0, [[2.2, TOP - .32], [dr, TOP - .3]], { m: A.PLAIN, s: .24, e: .5, flat: 1, seg: 28, ao: 1 }); B.ring(0, TOP, 0, 1.6, dr, { m: A.PLAIN, s: .4, e: .9, seg: 28 }); B.rail(circ(0, TOP, 0, dr - .1, B.q ? 20 : 12), { every: 1.6 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a), q = eggR(27.4); B.line([c * q, 27.4, s * q], [c * (dr - .2), TOP - .3, s * (dr - .2)], { w: .14, b: .7 }); }
    B.lathe(0, TOP, 0, [[1.9, 0], [1.9, 1.1], [1.6, 1.6], [.85, 1.95], [.5, 2], [.5, 2.5], [.02, 2.55]], { s: .6, e: .6, seg: 18 }); B.cyl(0, TOP + 2.5, 0, .4, 1, { s: .5, e: .7, seg: 10 }); B.fan(0, TOP + 3.45, 0, .42);
    B.box(-2.8, TOP, 1.6, .9, 1.5, .6, Y.white); B.rod([1.4, TOP + 1.7, -1], [1.4, TOP + 2.8, -1], .16, Y.round); B.light(0, TOP + 4.3, 0, 1.4, .85); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .7; B.light(Math.cos(a) * dr, TOP + 1.2, Math.sin(a) * dr, 1, .75); }
    // pipes up the shell and a caged ladder, following the curve
    const mer = (a, y0, y1, k, off) => { const q = []; for (let i = 0; i <= k; i++) { const y = y0 + (y1 - y0) * i / k, r = eggR(y) + off; q.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return q; };
    if (o.ladder != null) { const a = o.ladder, k = B.q ? 44 : 14, d = .032, l = mer(a - d, 3.3, 27.6, k, .32), r = mer(a + d, 3.3, 27.6, k, .32), c = mer(a, 5.6, 27.6, k, 1.05); B.poly(l, { w: .08, b: .9 }); B.poly(r, { w: .08, b: .9 }); if (B.q) for (let i = 0; i <= k; i++) { B.line(l[i], r[i], { w: .05, b: .7 }); if (i % 2 === 0) { B.line(l[i], c[i], { w: .05, b: .6 }); B.line(r[i], c[i], { w: .05, b: .6 }); } } B.poly(c, { w: .05, b: .6 }); }
    const s = mer(o.pipe, 1, 28.8, B.q ? 18 : 9, .34); for (let i = 0; i < s.length - 1; i++) B.rod(s[i], s[i + 1], .24, { s: .42, e: .3, seg: 7 }); for (let i = 1; i < s.length - 1; i += 3) B.rod(s[i], [s[i][0], s[i][1] + .3, s[i][2]], .36, { s: .6, seg: 7, cap: 1 });
  }
  // stair and lift tower with a steel stair climbing round the front
  function tower(B) {
    const h = 33.4, w = 4.4; B.box(0, 0, 0, w, h, w, { m: A.DAM, s: .44, e: .95, p: 1.8 }); B.box(0, h, 0, w + .8, .5, w + .8, E(Y.white, { b: 1 })); B.box(.6, h + .5, -.4, 2, 1.3, 1.8, Y.louvre); B.rail([[-2.4, h + .5, 2.4], [2.4, h + .5, 2.4], [2.4, h + .5, -2.4], [-2.4, h + .5, -2.4], [-2.4, h + .5, 2.4]], { every: 1.6 });
    for (let i = 0; i < 9; i++) { const y = 1.4 + i * 3.5; B.box(w / 2 + .04, y, -.9, .08, 2.3, 1.2, E(Y.lit, { p: .6 })); } B.box(w / 2 + .05, 0, 1.1, .1, 2.4, 1.3, E(Y.white, { s: .25 })); B.light(w / 2 + .6, 2.9, 1.1, 1.4, .85); B.light(0, h + 3, 0, 2, .95, { k: 1 }); B.line([0, h + .5, 0], [0, h + 3, 0], { w: .1, b: .8 });
    // the stair: two flights a storey, on four steel posts
    const z0 = w / 2 + .3, z1 = z0 + 3, st = 3.4, fl = 8; [[-2.6, z0], [2.6, z0], [-2.6, z1], [2.6, z1]].forEach((p) => B.box(p[0], 0, p[1], .22, fl * st + 1.6, .22, E(Y.steel, { s: .42 }))); B.box(0, fl * st + 1.6, (z0 + z1) / 2, 5.6, .16, 3.4, E(Y.white, { b: 1 }));
    for (let i = 0; i < fl; i++) { const y = i * st, zi = z0 + .75, zo = z1 - .75; B.at(-1.5, y, zo, 0, () => B.stair(0, 0, 0, st / 2, 3, 1.2)); B.box(2.05, y + st / 2 - .1, (z0 + z1) / 2, 1.1, .1, 3, { s: .45, e: .8, b: 1 }); B.at(1.5, y + st / 2, zi, PI, () => B.stair(0, 0, 0, st / 2, 3, 1.2)); B.box(-2.05, y + st - .1, (z0 + z1) / 2, 1.1, .1, 3, { s: .45, e: .8, b: 1 }); B.rail([[2.6, y + st / 2, z0], [2.6, y + st / 2, z1]]); B.light(2.4, y + st / 2 + 2, z1, .9, .7); }
  }
  // the high bridge between two points on the same height, along x
  function bridge(B, x0, x1, z) {
    B.deck(x0, x1, TOP, z, 2.2); const n = Math.max(2, Math.round((x1 - x0) / 2.6)), yb = TOP - 1.7; [-1, 1].forEach((k) => { const Z = z + k; B.line([x0, yb, Z], [x1, yb, Z], { w: .2, b: .85 }); B.line([x0, TOP - .1, Z], [x1, TOP - .1, Z], { w: .2, b: .9 }); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; B.line([a, yb, Z], [a, TOP - .1, Z], { w: .12, b: .7 }); B.line([a, i % 2 ? yb : TOP - .1, Z], [b, i % 2 ? TOP - .1 : yb, Z], { w: .12, b: .7 }); } }); for (let i = 0; i <= n; i++) B.line([x0 + (x1 - x0) * i / n, yb, z - 1], [x0 + (x1 - x0) * i / n, yb, z + 1], { w: .1, b: .5 });
  }
  // a round clarifier: concrete ring, effluent channel, weir teeth, water, centre pier (the bridge is a moving part)
  function clarifier(B) {
    const r = CR, sg = B.q ? 56 : 32; B.lathe(0, 0, 0, [[r + .3, 0], [r + .3, 1.5], [r - .1, 1.5], [r - .1, .7]], { m: A.PLAIN, flat: 1, s: .44, e: .95, p: 0, seg: sg, ao: .5 }); B.ring(0, .5, 0, r - 1.2, r - .1, { m: A.WATER, s: .8, e: 0, p: .6, seg: sg });
    B.lathe(0, 0, 0, [[r - 1.2, .5], [r - 1.2, 1.3], [r - 1.45, 1.3], [r - 1.45, .8]], { m: A.PLAIN, flat: 1, s: .55, e: .95, seg: sg, ao: 1 }); B.disc([0, 1.02, 0], r - 1.4, { m: A.WATER, s: .62, e: 0, p: .2, seg: sg });
    const n = B.q ? 150 : 60, q = []; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU; q.push([Math.cos(a) * (r - 1.5), i % 2 ? 1.62 : 1.24, Math.sin(a) * (r - 1.5)]); } B.poly(q, { w: .07, b: .8 }); for (let i = 1; i < 6; i++) B.poly(circ(0, 1.05, 0, r * i / 6.2 + 1, sg), { w: .06, b: .2 });
    B.lathe(0, 0, 0, [[4, 1.03], [4, 2], [3.75, 2], [3.75, 1.03]], { m: A.PLAIN, flat: 1, s: .5, e: .95, seg: B.q ? 28 : 18 }); B.cyl(0, .5, 0, 1.5, 2.1, { s: .46, e: .8, seg: 18 }); B.ring(0, .05, 0, r + .2, r + 2.2, { m: A.GROUND, s: .17, e: .7, seg: sg });
    B.rail(circ(0, 1.5, 0, r + .1, B.q ? 48 : 24), { every: 2.3, b: .6 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; B.light(Math.cos(a) * (r + .1), 2.7, Math.sin(a) * (r + .1), 1, .65); }
  }
  // the turning bridge of a clarifier: from the pier out to the rim on a driven carriage, scum skimmer and scraper arms below
  function scraper(B) {
    const r = CR, y = 2.7; B.deck(-3.2, r + .3, y, 0, 1.5, { s: .55 }); [-.72, .72].forEach((z) => { const n = 9; B.line([-3, y - .75, z], [r, y - .75, z], { w: .16, b: .85 }); for (let i = 0; i < n; i++) { const a = -3 + (r + 3) * i / n, b = -3 + (r + 3) * (i + 1) / n; B.line([a, i % 2 ? y - .1 : y - .75, z], [b, i % 2 ? y - .75 : y - .1, z], { w: .09, b: .7 }); } });
    B.cyl(0, y, 0, .9, 1, { s: .5, e: .8, seg: 14 }); B.cyl(0, y + 1, 0, .35, .7, { s: .6, e: .7, seg: 10 }); B.box(-1.9, y, 0, .7, 1.6, .5, Y.white); B.box(r + .1, 1.72, 0, 1.3, .8, 2.7, E(Y.white, { s: .5, b: 1 })); [-1, 1].forEach((k) => B.rod([r - .1, 1.8, k], [r + .35, 1.8, k], .32, { s: .2, e: .9, cap: 1, seg: 12 })); B.box(r - .6, y, .2, .8, .9, .6, E(Y.white, { s: .6 })); B.light(r - .2, y + 1.7, 0, 1.8, 1); B.light(5, y + 1.3, .7, 1, .7); B.light(-2.6, y + 1.7, 0, 1, .7);
    B.box(10, .98, -.5, 11, .5, .08, E(Y.steel, { s: .5, b: 1 })); [6, 10, 14].forEach((x) => { B.line([x, y - .1, -.6], [x, 1, -.5], { w: .12, b: .8 }); B.line([x, y - .7, .6], [x - 1, .9, .3], { w: .1, b: .6 }); }); B.rod([r - 2.6, 1.15, -1.2], [r - .4, 1.15, -.4], .16, { s: .5, cap: 1 });
  }
  // an aeration basin L x W: walls, cross walls, rolling water, bubbles, air pipes with drops
  function basin(B, L, W) {
    const h = 1.3; [-1, 1].forEach((k) => { B.box(0, 0, k * (W / 2 + .25), L + 1, h, .5, E(Y.conc, { s: .42, e: .95 })); B.box(k * (L / 2 + .25), 0, 0, .5, h, W, E(Y.conc, { s: .42, e: .95 })); }); [-.25, 0, .25].forEach((k) => B.box(k * L, 0, 0, .4, h, W, E(Y.conc, { s: .42, e: .95 })));
    B.quad([-L / 2, .95, W / 2], [L / 2, .95, W / 2], [L / 2, .95, -W / 2], [-L / 2, .95, -W / 2], { m: A.WATER, s: 1, e: 0, p: 1.2, su: 0 });
    for (let i = 0; i < 4; i++) { const x = -L / 2 + L * (i + .5) / 4; [-1, 1].forEach((k) => B.emit({ A: [x - L / 9, 1, k * W * .22], B: [x + L / 9, 1, k * W * .22], V: [0, .9, 0], G: -1.4, J0: 1.5, J1: 2.6, life: 1.5 + k * .05, size: .24, n: 240, b: .62 })); }
    B.rod([-L / 2, h + .55, -W / 2 - .2], [L / 2, h + .55, -W / 2 - .2], .32, { s: .52, cap: 1 }); for (let i = 0; i < 12; i++) { const x = -L / 2 + L * (i + .5) / 12; B.rod([x, h + .5, -W / 2 - .2], [x, h + .5, -W / 2 + .9], .12, { s: .5 }); B.rod([x, h + .5, -W / 2 + .9], [x, .9, -W / 2 + .9], .12, { s: .5 }); if (i % 3 === 0) B.box(x, h, -W / 2 - .2, .2, .3, .5, Y.dark); }
  }
  // upright gas-cleaning vessel on a skirt, with manway, nozzles, rings
  function filter(B, r, h) {
    B.lathe(0, 0, 0, [[r * 1.12, 0], [r * 1.12, .25], [r * .9, .3], [r * .9, 1]], { s: .3, e: .8, flat: 1 }); B.lathe(0, .9, 0, [[r * .5, 0], [r * .9, .18], [r, .5], [r, h - 1.5], [r * .9, h - 1.18], [r * .5, h - 1], [.02, h - .92]], { s: .56, e: .5, p: 0, ao: 1 }); [1.6, h * .5 + .3, h - .9].forEach((y) => B.poly(circ(0, y, 0, r + .03, 20), { w: .09, b: .7 }));
    B.rod([0, h - .1, 0], [0, h + .55, 0], .16, Y.round); B.rod([0, 2.3, r * .9], [0, 2.3, r + .35], .34, { s: .55, cap: 1 }); B.rod([0, 2.3, r + .35], [0, 2.3, r + .45], .44, { s: .6, cap: 1 });
  }
  // a small round shrub
  const bush = (B, r) => B.lathe(0, 0, 0, [[r * .8, 0], [r, r * .5], [r * .7, r * 1.05], [.02, r * 1.35]], { m: A.ROUND, s: .15, e: .2, seg: 7, ao: .4 });

  (CXE.scenes = CXE.scenes || {}).biogas = {
    view: { d: { t: [46, 3.5, 33], yaw: 0.42, pitch: 0.32, hw: 32, hh: 26, fov: 48 }, p: { t: [46, 3.5, 33], yaw: 0.46, pitch: 0.38, hw: 27, hh: 33, fov: 46 } },
    fog: [240, 430], glow: [-120, 60, -300, .30, .24],
    *build(B) {   // hands over in small pieces, so the picture on screen never waits for it
      const G = R.ground("biogas");
      // ---------------------------------------------------------------- the digesters
      EX.forEach((x, i) => B.at(x, 0, EZ, 0, () => egg(B, { ladder: [null, 1.45, null][i], pipe: [2.3, 2.5, 2.4][i] }))); B.at(TX, 0, EZ - .6, 0, () => tower(B));
      bridge(B, TX + 2.2, EX[0] - 4.5, EZ); bridge(B, EX[0] + 4.5, EX[1] - 4.5, EZ); bridge(B, EX[1] + 4.5, EX[2] - 4.5, EZ);
      const gy = TOP + 1.5, GX = TX + 3.2; B.rod([GX, gy, EZ - 1.35], [EX[2], gy, EZ - 1.35], .28, { s: .58, cap: 1 });   // gas main on the bridge
      // pump houses between the eggs
      yield; [36, 8].forEach((x) => B.at(x, 0, EZ + 9, 0, () => { B.box(0, 0, 0, 8.4, 4.6, 8, { m: A.CORR, s: .24, e: .95, p: .5, t: E(Y.roof, { p: 2 }) }); for (let k = 0; k < 3; k++) B.box(-2.7 + k * 2.7, k === 1 ? 0 : 1.2, 4.04, 1.9, k === 1 ? 3 : 1.9, .1, k === 1 ? E(Y.white, { s: .26 }) : E(Y.lit, { p: .65 })); B.box(4.24, 1.2, 0, .1, 1.9, 5, E(Y.lit, { p: .8 })); B.box(0, 4.6, 0, 8.8, .35, 8.4, E(Y.white, { t: null, s: .4 })); B.fan(-2, 4.7, 0, .9); B.box(2, 4.6, -.6, 2.2, 1.2, 1.8, Y.louvre); B.light(0, 3.5, 4.5, 1.6, .9); }));

      // ---------------------------------------------------------------- gas holder: a white double-skin dome on a concrete ring
      B.at(HX, 0, HZ, 0, () => {
        const sg = B.q ? 48 : 30; B.cyl(0, 0, 0, 9.2, 1.1, { m: A.DAM, s: .42, e: .95, p: .8, seg: sg, top: { s: .4, e: .9, seg: sg } }); const p = [], n = B.q ? 16 : 10; for (let i = 0; i <= n; i++) { const a = -.62 + (PI / 2 + .62) * i / n; p.push([Math.max(.02, Math.cos(a) * 10.2), 6.9 + Math.sin(a) * 9.6]); } B.lathe(0, 0, 0, p, { s: .74, e: .4, seg: sg, ao: .6 });
        for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; B.poly(p.slice(0, n).map((q) => [Math.cos(a) * (q[0] + .04), q[1], Math.sin(a) * (q[0] + .04)]), { w: .06, b: .34 }); } B.poly(circ(0, 6.9, 0, 10.25, 48), { w: .08, b: .4 }); B.lathe(0, 1.1, 0, [[8.6, 0], [8.6, .35], [8.2, .4]], { s: .4, e: .9, flat: 1, seg: 40 });
        B.cyl(0, 16.4, 0, .55, .6, { s: .5, e: .8, seg: 12 }); B.light(0, 17.6, 0, 1.6, .9); B.at(8.6, 0, 7.6, -.8, () => { B.box(0, 0, 0, 2, 1.5, 1.4, E(Y.white, { s: .4 })); B.rod([0, 1.5, 0], [-2.4, 3, 0], .25, { s: .5 }); }); B.rail(circ(0, 0, 0, 11, 30, 2.1, 6.9), { every: 2.4, b: .5 });
      });

      // ---------------------------------------------------------------- water line: clarifiers with their splitter chamber, basins, blower house, flare
      CL.forEach((c) => B.at(c[0], 0, c[1], c[2], () => clarifier(B))); B.part("bridge", () => scraper(B));
      yield; B.at(-67, 0, -6, 0, () => { B.lathe(0, 0, 0, [[3.4, 0], [3.4, 3.2], [3, 3.2], [3, 2.4]], { m: A.PLAIN, flat: 1, s: .46, e: .95, seg: 24, ao: .5 }); B.disc([0, 2.6, 0], 3, { m: A.WATER, s: .8, e: 0, p: .4, seg: 24 }); B.cyl(0, 1, 0, .7, 2.6, { s: .5 }); B.rail(circ(0, 3.2, 0, 3.2, 16), { every: 1.3 }); B.at(3.4, 0, 0, 0, () => B.stair(3.4, 0, 0, 3.2, -3.4, 1)); });
      const ax = -36; [-66, -82.5].forEach((z) => B.at(ax, 0, z, 0, () => basin(B, 62, 13))); B.box(ax, 1.05, -74.25, 63, .3, 2.6, E(Y.conc, { s: .4, e: .95 })); [-72.95, -75.55, -59.2].forEach((z) => B.rail([[-67, 1.35, z], [-5, 1.35, z]], { every: 2.4 })); for (let i = 0; i < 5; i++) B.at(-64 + i * 14, 1.3, -74.25, 0, () => K.pole(B, 5.5));
      yield; B.at(-60, 0, -50, 0, () => { K.house(B, { L: 18, W: 7, H: 5 }); [-6, -2, 2, 6].forEach((x) => B.pipe([[x, 3, -3.6], [x, 3, -5.4], [x, 1.9, -5.4], [x, 1.9, -8.6]], .3, { s: .5 })); }); B.at(-30, 0, -50, 0, () => K.flare(B, 10, { k: .55, r: .2 }));

      // ---------------------------------------------------------------- pipe gallery in front of the eggs, heat pipes from the engines over the road
      B.at(32, 0, -19, 0, () => K.rack(B, 60, { h: 4.4, w: 2.6, n: 4, every: 7.5 })); EX.slice(1).forEach((x) => { [[-1.2, 4.7], [1.2, 3.2]].forEach((q) => B.pipe([[x + q[0], q[1], -20], [x + q[0], q[1], EZ + 9.7]], .26, { s: .55, flange: 2 })); }); B.pipe([[2, 4.7, -19], [-6, 4.7, -19], [-6, 4.7, EZ + 9.7]], .26, { s: .55, flange: 2 });
      yield; B.at(21.6, 0, -5, PI / 2, () => K.rack(B, 30, { h: 5.8, w: 2, n: 2, every: 15, seed: 21 })); [-.5, .5].forEach((k) => B.pipe([[21.6 + k, 6, 10], [21.6 + k, 1.6, 10], [21.6 + k, 1.6, 36.6]], .2, { s: .55, flange: 3, post: .2 })); EN.forEach((z) => B.pipe([[18.1, 1.6, z + .7], [21.1, 1.6, z + .7]], .12, { s: .55, flange: 1.5 }));

      // ---------------------------------------------------------------- gas cleaning: two pairs of filters, chiller, blower
      B.box(-6, 0, 18, 17, .25, 18, E(Y.slab, { p: 3 }));
      yield; B.at(-6, .25, 18, 0, () => {
        [[-5.4, -4.5], [-5.4, -1], [-1.6, -4.5], [-1.6, -1]].forEach((p, i) => B.at(p[0], 0, p[1], 0, () => filter(B, 1.15, i < 2 ? 6.4 : 5.6))); [-5.4, -1.6].forEach((x, i) => { const y = i ? 6.1 : 6.9; B.pipe([[x, y, -4.5], [x, y, -1]], .16, { s: .55 }); }); B.box(-3.5, 4.6, -2.75, 1.2, .1, 5.2, { s: .42, e: .9, b: 1 }); B.rail([[-4.1, 4.7, -.2], [-4.1, 4.7, -5.3]]); B.rail([[-2.9, 4.7, -.2], [-2.9, 4.7, -5.3]]); [[-4, -.3], [-3, -.3], [-4, -5.2], [-3, -5.2]].forEach((p) => B.box(p[0], 0, p[1], .14, 4.6, .14, Y.steel)); B.ladder([-3.5, 0, -.1], 5.6);
        B.at(4, 0, -3, PI / 2, () => K.cooler(B, { L: 6, W: 3, n: 3, r: 1, leg: .6, h: 1.8 })); B.at(-2.5, 0, 5, 0, () => { B.box(0, 0, 0, 5.4, .4, 2.2, Y.dark); B.rod([-2, 1.3, 0], [-.4, 1.3, 0], .85, { s: .52, cap: 1 }); B.rod([-1.2, 1.3, 0], [-1.2, 2.9, 0], .28, { s: .55 }); B.rod([-.4, 1.2, 0], [.3, 1.2, 0], .3, { s: .4 }); B.rod([.3, 1.2, 0], [2.2, 1.2, 0], .62, { s: .45, cap: 1, p: .4 }); }); B.at(4.4, 0, 5.4, 0, () => { B.box(0, 0, 0, 2.2, 2.3, 1, E(Y.white, { s: .36 })); B.box(0, 1.2, .53, 1.3, .7, .05, { m: A.LED, s: .7, e: 0 }); });
      });

      // ---------------------------------------------------------------- the engine row: two running, one spare; low-voltage switchgear
      B.box(14.8, 0, 24.5, 13.4, .2, 28, E(Y.slab, { s: .2, p: 3 })); EN.forEach((z, i) => B.at(NX, .2, z, 0, () => K.engine(B.scale(.6), E({ L: 10.4, W: 4, H: 4, stack: 10 }, i === 0 ? { open: 1 } : i === 4 ? { plume: 0 } : {}))));
      yield; B.pipe([[9.6, 1, 12.4], [9.6, 1, 37]], .26, { s: .58, flange: 2.8, post: .2, every: 5.6 }); EN.forEach((z) => B.pipe([[9.6, 1, z + .42], [10.4, 1, z + .42], [10.4, .62, z + .42], [11, .62, z + .42]], .1, { s: .55 }));
      B.at(31, .1, 15, 0, () => K.house(B, { L: 10, W: 3.8 })); B.box(31, 0, 15, 12, .1, 6, Y.slab);

      // ---------------------------------------------------------------- the AI module and the pads laid out for more
      yield; B.box(54, 0, 28.5, 36, .2, 21, E(Y.slab, { s: .16, p: 3 })); B.box(45, 0, 40.3, 11, .1, 2.8, E(Y.road, { s: .1, e: .7 })); const pad = (x, z) => { const c = [[x - 7.6, .3, z - 2.6], [x + 7.6, .3, z - 2.6], [x + 7.6, .3, z + 2.6], [x - 7.6, .3, z + 2.6]]; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.round(l / 1.7); for (let k = 0; k < n; k++) { const f = k / n, g = (k + .58) / n; B.line([p[0] + (q[0] - p[0]) * f, .3, p[2] + (q[2] - p[2]) * f], [p[0] + (q[0] - p[0]) * g, .3, p[2] + (q[2] - p[2]) * g], { w: .14, b: .85 }); } B.line(p, [p[0], 1.2, p[2]], { w: .12, b: .9 }); B.light(p[0], 1.35, p[2], .8, .8); } };
      K.fence(B, [[35, 0, 28.4], [35, 0, 17.4], [73, 0, 17.4], [73, 0, 39.7], [57, 0, 39.7]], { h: 2.2 }); [[35.2, 36], [35.2, 38], [36, 39.7], [38, 39.7], [51, 39.7], [53, 39.7], [55, 39.7]].forEach((p) => { B.cyl(p[0], 0, p[1], .12, 1, { s: .8, e: .8, seg: 6 }); });
      yield; B.group("mods"); B.at(MX, .2, MZ, 0, () => K.module(B)); pad(MX, 23.6); pad(62.8, 23.6); pad(62.8, 33.6); B.group("base");

      // ---------------------------------------------------------------- the one chain: gas from the eggs -> holder -> cleaning -> engines -> power -> module
      const fo = { px: 2.4, b: 1, sp: 13, per: 30, tail: .5, a: .4 };
      yield; B.pipe([[GX, gy, EZ - 1.35], [GX, 5, EZ - 1.35]], .28, { s: .58, flange: 5 }); B.pipe([[GX, 5, EZ - 1.35], [GX, 5, -24.5], [HX, 5, -24.5], [HX, 2, -24.5], [HX, 2, -17.6]], .28, { s: .58, flange: 4 });
      B.flow([[EX[2], gy + .5, EZ - 1.35], [GX, gy + .5, EZ - 1.35], [GX + .4, 5.4, EZ - 1], [GX, 5.4, -24.5], [HX, 5.4, -24.5], [HX, 2.4, -24.2], [HX, 2.4, -18]], fo);
      yield; const hp = [[-14, 1.4, -8], [-10, 1.4, -8], [-10, 5.6, -8], [-10, 5.6, 7.8], [-10, 1.4, 7.8], [-10, 1.4, 10.6]]; B.pipe(hp, .28, { s: .58, flange: 3 }); [-1.8, 7.4].forEach((z) => { [-10.6, -9.4].forEach((x) => B.box(x, 0, z, .2, 5.3, .2, Y.steel)); B.box(-10, 5.1, z, 1.4, .2, .2, Y.steel); });
      const cp = [[-10, 1.4, 10.6], [-5.3, 1.4, 10.6], [-5.3, 1.4, 21.4], [-3.5, 1.4, 21.4], [-3.5, 1.4, 27.1], [9.6, 1.4, 27.1]]; B.pipe(cp, .28, { s: .58, flange: 3, post: .2 }); [13.5, 17].forEach((z) => B.pipe([[-6.5, 1.75, z], [-5.3, 1.6, z]], .2, { s: .55 })); B.pipe([[-6.4, 1.5, 23], [-3.5, 1.5, 23]], .24, { s: .55, flange: 1 });
      yield; B.flow(hp.concat(cp.slice(1)).map((p) => [p[0], p[1] + .45, p[2] + .05]).concat([[9.6, 1.45, 35.92], [11.4, 1.1, 35.92]]), fo); B.flow([[9.6, 1.45, 27.1], [9.6, 1.45, 13.5], [11.4, 1.1, 13.5]], fo); EN.slice(1, 4).forEach((z) => B.flow([[9.6, 1.45, z + .42], [11.4, 1.1, z + .42]], fo));
      // power: cable trays
      const tray = (p) => { for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; B.box((a[0] + b[0]) / 2, .45, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + .7, .28, Math.abs(b[1] - a[1]) + .7, { s: .4, e: .95, b: 1 }); } }; tray([[23.8, 35.5], [23.8, 13.1]]); EN.forEach((z) => tray([[18.2, z], [23.8, z]])); tray([[23.8, 18.7], [33, 18.7], [33, 33.6], [37.8, 33.6]]); tray([[28, 17], [28, 18.7]]);
      EN.slice(1, 4).forEach((z) => B.flow([[18.1, .95, z], [23.8, .95, z]], fo)); B.flow([[18.1, .95, 35.5], [23.8, .95, 35.5], [23.8, .95, 18.7], [33, 1.1, 18.7], [33, 1.1, 33.6], [38, 1.1, 33.6]], E(fo, { sp: 20 }));
      yield; B.q ? B.label("why", 18, 6, 13.1) : B.label("why", 22.6, .9, 19.4);

      // ---------------------------------------------------------------- control building
      B.at(49, 0, -10, 0, () => {
        const L = 26, W = 10, H = 7.8; B.box(0, 0, 0, L + 4, .2, W + 5, Y.slab); B.box(0, .2, 0, L, H, W, { m: A.CORR, s: .22, e: .95, p: .7, t: { m: A.PLAIN, s: .15, e: .95, p: 3 } });
        [1.2, 4.9].forEach((y, f) => { for (let i = 0; i < 6; i++) { const x = -L / 2 + .8 + i * 4.15; if (f === 0 && i === 4) { B.box(x + 1.8, .2, W / 2 + .06, 3.4, 3, .12, E(Y.lit, { s: .95, p: .85 })); B.box(x + 1.8, 3.4, W / 2 + 1.1, 4.4, .25, 2.4, E(Y.white, { b: 1 })); [-2, 2].forEach((k) => B.box(x + 1.8 + k, .2, W / 2 + 2, .2, 3.2, .2, Y.steel)); B.light(x + 1.8, 3.1, W / 2 + 1.4, 1.8, .9); } else B.quad([x, y, W / 2 + .05], [x + 3.6, y, W / 2 + .05], [x + 3.6, y + 2.1, W / 2 + .05], [x, y + 2.1, W / 2 + .05], { m: A.GLOW, s: (i * 5 + f * 3) % 7 < 2 ? .3 : .88, e: .9, p: 1.2 }); } for (let j = 0; j < 2; j++) B.quad([L / 2 + .05, y, 4.3 - j * 4.6], [L / 2 + .05, y, .8 - j * 4.6], [L / 2 + .05, y + 2.1, .8 - j * 4.6], [L / 2 + .05, y + 2.1, 4.3 - j * 4.6], { m: A.GLOW, s: .85, e: .9, p: 1.2 }); });
        B.box(0, H + .2, 0, L + .5, .7, W + .5, E(Y.white, { t: null, s: .4 })); B.at(-6, H + .2, 0, 0, () => K.cooler(B, { L: 7, W: 3.2, n: 3, r: 1 })); B.box(5, H + .2, -1, 3.6, 1.9, 3, E(Y.louvre, { t: Y.dark })); B.line([11, H + .2, -3], [11, H + 6, -3], { w: .1, b: .8 }); B.light(11, H + 6.1, -3, 1.2, .8, { k: 1 });
      });

      // ---------------------------------------------------------------- roads, lamps, fence, vehicles, people
      yield; const rp = []; for (let s = 0; s < LL - .5; s += 1.5) { const p = loop(s, 0), l = rp[rp.length - 1]; if (!l || Math.abs(p[2] - l[3]) > .1 || s % 15 === 0) rp.push([p[0], .1, p[1], p[2]]); } rp.push(rp[0]); K.road(B, rp.map((p) => p.slice(0, 3)), 6.4, { round: 0 });
      K.road(B, [[87.2, .1, 24], [130, .1, 24], [184, .1, 40]], 6.4); K.road(B, [[-23.2, .1, 30], [-31, .1, 33.5], [-39, .1, 38], [-50, .1, 40], [-130, .1, 40]], 5, { dash: 0 });
      yield; B.part("lorry", () => K.truck(B, { box: 2 })); B.part("car", () => K.pickup(B));
      [[2, -1.8], [30, -1.8], [66, -1.8], [-24.6, 14], [-15, 39.6], [5, 39.6], [76, 40]].forEach((p) => B.at(p[0], 0, p[1], .3, () => K.pole(B, 8)));
      yield; B.box(70, 0, -10.5, 11, .08, 14, E(Y.road, { s: .09, e: .7 })); for (let i = 0; i < 5; i++) { B.line([65, .16, -17 + i * 3], [70.6, .16, -17 + i * 3], { w: .12, b: .5 }); if (i !== 1 && i < 4) B.at(68, .08, -15.5 + i * 3, i % 2 ? PI : 0, () => K.pickup(B)); }
      [[41.4, 38.2, .2], [43, 38.5, 2], [50.6, 37.4, 1], [29, 20.6, 1], [12.6, 38, 0], [14.4, 37.7, 2], [-1, 26, 0], [52, -3.6, 0], [57, -3.2, 1], [10, -14, 0], [36.4, 30.4, 0]].forEach((p) => B.at(p[0], .15, p[1], p[2], () => K.person(B))); B.at(28.6, .05, 35.4, .12, () => K.pickup(B));
      // ---------------------------------------------------------------- trees, shrubs, the river
      yield; const r = CXE.rnd(31), n = B.q ? 260 : 120; let made = 0; for (let i = 0; i < n * 9 && made < n; i++) { const x = -260 + r() * 560, z = -300 + r() * 400; if (x > -112 && x < 100 && z > -97 || z < -99 && z > -153 && x < 200) continue; if (z > 14 && x > 80 && z < 60) continue; made++; B.at(x, G(x, z) - .3, z, 0, () => K.tree(B, 7 + r() * 8)); }
      [[-16, 53], [-4, 57], [16, 53], [22, 60], [40, 53], [56, 54], [72, 52], [93, 12], [92, -4], [80, -26], [70, -30], [-67, 9], [-67, -24], [-67, 32], [-27, 27], [-34, -48]].forEach((c) => { for (let i = 0; i < (B.q ? 6 : 3); i++) B.at(c[0] + (r() - .5) * 7, 0, c[1] + (r() - .5) * 6, r() * 3, () => i % 3 ? K.tree(B, 2.6 + r() * 3.4) : bush(B, .35 + r() * .35)); });
      yield; const a = [], b = [], c1 = [], c2 = []; for (let x = 210; x >= -300; x -= 15) { const c = -126 + 9 * Math.sin(x * .02), w = 17, y = Math.min(G(x, c - w), G(x, c), G(x, c + w)) + .2; a.push([x, y, c + w]); b.push([x, y, c - w]); c1.push([x, y + 1.3, c + w + 3]); c2.push([x, y + 1.3, c - w - 3]); } B.strip(a, b, { m: A.WATER, s: 1, e: 0, p: 1.6 }); B.strip(a, c1, { m: A.GROUND, s: .75, e: .5, su: 0, sv: 0, two: 1 }); B.strip(b, c2, { m: A.GROUND, s: .3, e: .5, su: 0, sv: 0, two: 1 }); B.poly(c1, { w: .3, b: .5 }); B.poly(c2, { w: .3, b: .5 });
      B.pool(NX, 24, 25, .42); B.pool(MX + 4, 26, 25, .48); B.pool(20, -14, 34, .22); B.pool(-42, 0, 46, .2); B.pool(50, -2, 24, .26); B.pool(-36, -74, 46, .24);
    },
    groups: { hall: [], mod: ["mods"] }, cast: [[4, 8, -14], 104],
    pools: [], tick(S, t) {
      const b = S.part("bridge"); CL.forEach((c, i) => b.set(i, c[0], 0, c[1], c[2] - t * .05 * (i % 2 ? .9 : 1), 0, 0, 1));
      const p = loop(t * 5 + 120, 1.6), q = loop(-t * 7 + 30, -1.6), T = S.part("lorry"), C = S.part("car"); T.set(0, p[0], .16, p[1], p[2], 0, 0, 1); C.set(0, q[0], .16, q[1], q[2] + PI, 0, 0, 1);
    }
  };
})();
