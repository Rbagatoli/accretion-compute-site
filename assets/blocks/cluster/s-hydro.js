/* Home block 02, scene: Hydro. A 75 m concrete dam with four spillway gates, four penstocks, the powerhouse and its switchyard, and beside the
   river a full AI hall (one 25 MW hall, room for the next) or the same site with modules. True metres, y 0 = river bed level. Sample site. */
(function () {
  "use strict";
  const CXE = window.CXE, A = CXE.MAT, K = CXE.K, Y = K.Y, R = CXE.region, E = (a, b) => Object.assign({}, a, b), PI = Math.PI;
  const HX = 186, HZ = 234, G = 10;   // hall centre, bench level
  (CXE.scenes = CXE.scenes || {}).hydro = {
    /* how the camera sees it: desktop and phone. yaw 0 = looking north from the south; yaw + = from the east side */
    view: { d: { t: [186, 13, 232], yaw: 0.64, pitch: 0.47, hw: 110, hh: 80, fov: 36 }, p: { t: [186, 13, 232], yaw: 0.6, pitch: 0.48, hw: 78, hh: 98, fov: 34 } },
    view_mod: { d: { t: [186, 12, 232], yaw: 0.64, pitch: 0.47, hw: 110, hh: 80, fov: 36 }, p: { t: [186, 12, 232], yaw: 0.6, pitch: 0.48, hw: 78, hh: 98, fov: 34 } },
    fog: [470, 760], glow: [-60, 110, -520, .30, .22],
    *build(B) {   // hands over in small pieces, so the picture on screen never waits for it
      const Hc = 75, slope = .78, yb = 66; const face = (x0, x1, s) => { B.quad([x0, -8, 4 + (yb + 8) * slope], [x1, -8, 4 + (yb + 8) * slope], [x1, yb, 4], [x0, yb, 4], { m: A.DAM, s, e: .75, p: 3, ao: [.75, .75, 1, 1] }); B.quad([x0, yb, 4], [x1, yb, 4], [x1, Hc, 4], [x0, Hc, 4], { m: A.DAM, s: s * 1.05, e: .75, p: 3 }); B.quad([x1, -8, -4], [x0, -8, -4], [x0, Hc, -4], [x1, Hc, -4], { m: A.DAM, s, e: .5, p: 3 }); };
      const r = CXE.rnd(11), mono = (a, b) => { const n = Math.round((b - a) / 15); for (let i = 0; i < n; i++) face(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, .40 + r() * .05); }; mono(-262, -100); mono(-10, 305);
      // crest road, parapets, lamps
      B.box(21.5, Hc, 0, 567, .5, 10.6, { m: A.PLAIN, s: .2, e: .9, p: 0, b: 1 }); [5.1, -5.1].forEach((z) => B.box(21.5, Hc + .5, z, 567, 1.1, .35, E(Y.conc, { s: .5, e: .8 }))); B.line([-262, Hc + .56, 0], [305, Hc + .56, 0], { w: .16, b: .5 }); for (let x = -255; x <= 295; x += 17) B.at(x, Hc + .5, 4.4, PI / 2, () => K.pole(B, 6, { one: 1 }));
      yield; for (let i = 0; i < 37; i++) { const x = -258 + i * 15.6; if (x > -104 && x < -6) continue; B.box(x, Hc - 1.5, 4.6, 1.1, 1.5, 1.3, E(Y.conc, { s: .4 })); }
      // galleries: small doors and catwalks on the downstream face
      [[-10, 305, 46], [-262, -100, 46], [-10, 305, 24]].forEach((g) => { const z = 4 + (yb - g[2]) * slope; B.box((g[0] + g[1]) / 2, g[2] - .3, z + .9, g[1] - g[0], .3, 1.8, { m: A.PLAIN, s: .5, e: .9, b: 1 }); B.rail([[g[0], g[2], z + 1.7], [g[1], g[2], z + 1.7]], { every: 3 }); for (let x = g[0] + 12; x < g[1]; x += 30) { B.box(x, g[2], z + .1, 1.4, 2.4, .9, { m: A.LED, s: .8, e: 0 }); B.light(x, g[2] + 2.9, z + 1.4, 1.4, .8); } });
      // lift tower on the crest
      yield; B.at(4, Hc, 6.5, 0, () => { B.box(0, -14, 2, 9, 34, 8, { m: A.DAM, s: .46, e: .95, p: 3 }); B.box(0, 14, 6.1, 5.4, 4, .2, E(Y.lit, { p: 1.2 })); for (let i = 0; i < 4; i++) B.box(0, -10 + i * 6, 6.1, 1.4, 3, .2, E(Y.lit, { p: 1.2 })); B.box(0, 20, 2, 10.4, .6, 9.4, Y.white); B.rail([[-5, 20.6, 6.5], [5, 20.6, 6.5]]); B.light(0, 24, 2, 2.4, .9, { k: 1 }); });

      // ---------------------------------------------------------------- spillway: five piers, four gates, water on the chutes
      const bay = 17, pier = 4.4, x0 = -100, zs = (y) => 4 + (yb - y) * slope; const ogee = [[58, 0], [57.6, 4], [55, 8], [50, 13.5]]; for (let y = 44; y >= 8; y -= 6) ogee.push([y, zs(y) + 1]); ogee.push([4.4, zs(4.4) + 3], [3.2, zs(3.2) + 9]);
      yield; for (let i = 0; i < 5; i++) {
        const x = x0 + pier / 2 + i * (bay + pier); B.box(x, 38, -1, pier, 44, 17, { m: A.DAM, s: .5, e: .95, p: 3 }); B.quad([x - pier / 2, 48, 7.5], [x + pier / 2, 48, 7.5], [x + pier / 2, 80, 7.5], [x - pier / 2, 80, 7.5], { m: A.DAM, s: .5, e: .95, p: 3 });
        // training wall down the chute
        const w = (y) => zs(y) + 5.6, hh = [[70, 8], [52, 17], [30, 34], [10, 50], [6, 66]]; for (let k = 0; k < hh.length - 1; k++) { const a = hh[k], b = hh[k + 1], za = a[1] + 2, zb = b[1] + 4; [-1, 1].forEach((s) => { const X = x + s * 1; const q = [[X, a[0] - 14, za - 8], [X, b[0] - 10, zb - 8], [X, b[0], zb], [X, a[0], za]]; if (s > 0) B.quad(q[1], q[0], q[3], q[2], { m: A.DAM, s: .42, e: .5, p: 3 }); else B.quad(q[0], q[1], q[2], q[3], { m: A.DAM, s: .42, e: .5, p: 3 }); }); B.quad([x - 1, b[0], zb], [x + 1, b[0], zb], [x + 1, a[0], za], [x - 1, a[0], za], { m: A.PLAIN, s: .55, e: .95, sv: 0 }); }
        B.box(x, 82, 2, pier + 1.6, 5.6, 6, E(Y.clad, { s: .3 })); B.box(x, 84, 5.1, 2.6, 1.8, .2, Y.lit);
      }
      for (let i = 0; i < 4; i++) {
        const a = x0 + pier + i * (bay + pier), b = a + bay, m = (a + b) / 2, lift = i === 3 ? 0 : 1, y0 = lift ? 61.4 : 58; // three gates pass water, one is shut
        for (let k = 0; k < ogee.length - 1; k++) { const p = ogee[k], q = ogee[k + 1]; if (lift) B.quad([b, p[0] + (k < 2 ? 2 : .8), p[1]], [a, p[0] + (k < 2 ? 2 : .8), p[1]], [a, q[0] + (k < 1 ? 2 : .8), q[1]], [b, q[0] + (k < 1 ? 2 : .8), q[1]], { m: A.FALL, s: .95, e: 0, p: 17, v0: k * 7, su: 0, sv: 0 }); else B.quad([b, p[0], p[1]], [a, p[0], p[1]], [a, q[0], q[1]], [b, q[0], q[1]], { m: A.DAM, s: .4, e: .4, p: 3 }); }
        const g = []; for (let k = 0; k <= 7; k++) { const t = k / 7, an = -.42 + .84 * t; g.push([y0 + 14.4 * t, -1.6 + 13 * (1 - Math.cos(an)) * -1 + 1.2]); } for (let k = 0; k < 7; k++) { B.quad([a, g[k][0], g[k][1]], [b, g[k][0], g[k][1]], [b, g[k + 1][0], g[k + 1][1]], [a, g[k + 1][0], g[k + 1][1]], { m: A.PLAIN, s: .62, e: .95, p: 2.4, n: [0, 0, 1] }); }
        [a + 2.4, b - 2.4].forEach((x) => { B.rod([x, y0 + 3, 0], [x, 66, 6.6], .32, E(Y.round, { s: .5 })); B.rod([x, y0 + 11, 0], [x, 66, 6.6], .32, E(Y.round, { s: .5 })); }); B.box(m, 83, 1, bay, 1, 3, E(Y.steel, { s: .4, b: 1 })); B.rail([[a, 84, 2.6], [b, 84, 2.6]]); [a + 3, b - 3].forEach((x) => B.line([x, 83, .5], [x, y0 + 14, .5], { w: .14 })); B.light(m, 81.6, 6, 3, 1);
      }
      // stilling basin: white water, blocks, end sill, side walls
      yield; B.box(-103, -4, 86, 3, 15, 64, { m: A.DAM, s: .42, e: .9, p: 3 }); B.box(-6.5, -4, 74, 3, 15, 36, { m: A.DAM, s: .42, e: .9, p: 3 }); for (let i = 0; i < 4; i++) { const a = x0 + pier + i * (bay + pier); if (i < 3) B.quad([a + bay + 1.6, 3.6, 58], [a - 1.6, 3.6, 58], [a - 1.6, 3.3, 98], [a + bay + 1.6, 3.3, 98], { m: A.FALL, s: .7, e: 0, p: 8, su: 0, sv: 0 }); }
      for (let i = 0; i < 9; i++) B.box(-96 + i * 10.4, 1, 101, 3.4, 4.4, 3, E(Y.conc, { s: .5 }));
      yield; B.emit({ A: [-96, 4, 64], B: [-36, 4, 64], V: [0, 7, 8], G: -4.6, J0: 3, J1: 9, life: 2.6, size: .55, n: 900, b: .55, turb: 1.5 }); B.emit({ A: [-94, 8, 58], B: [-38, 8, 58], V: [1.4, 5, 3], W: [.4, .3, .5], J0: 5, J1: 22, life: 6, size: .42, n: 520, b: .26, turb: 5 }); B.pool(-66, 70, 74, .5);

      // ---------------------------------------------------------------- water: the lake above and the river below
      const L = [], M = []; for (let z = -4; z > -1500; z -= 90) { const c = R.river(z); L.push([c + 560, 66, z]); M.push([c - 420, 66, z]); } B.strip(M, L, { m: A.WATER, s: .8, e: 0, p: .4, su: 0 });
      yield; const a = [], b = []; for (let z = 62; z < 1500; z += z < 400 ? 14 : 40) { const c = R.river(z); a.push([c + 40, 3, z]); b.push([c - 40, 3, z]); } B.strip(a, b, { m: A.WATER, s: 1, e: 0, p: 5 });
      B.strip([[108, 2.9, 84], [108, 2.9, 128]], [[-16, 2.9, 84], [-16, 2.9, 128]], { m: A.WATER, s: 1, e: 0, p: 3, su: 0 });
      yield; B.box(108.6, -4, 106, 2.4, 15, 46, { m: A.DAM, s: .42, e: .9, p: 3 }); B.box(56, -4, 129.4, 106, 15, 2.4, { m: A.DAM, s: .42, e: .9, p: 3 }); B.rail([[108.6, 11, 84], [108.6, 11, 128]]); B.rail([[4, 11, 129.4], [108, 11, 129.4]]);

      // ---------------------------------------------------------------- penstocks and powerhouse
      const px = [18, 41, 64, 87]; px.forEach((x) => { const t = 57, z = zs(t); B.box(x, t - 4, z - 2, 9.4, 10, 7, { m: A.DAM, s: .5, e: .95, p: 3 }); B.rod([x, t + 1, z + 4], [x, 14, zs(14) + 4.4], 2.9, { s: .5, e: .6, p: 4.4, seg: B.q ? 20 : 12 }); for (let k = 0; k < 6; k++) { const y = 50 - k * 7; B.rod([x, y + .5, zs(y + .5) + 4.2], [x, y - .5, zs(y - .5) + 4.2], 3.5, { s: .62, cap: 1, seg: B.q ? 20 : 12 }); B.box(x, y - 5, zs(y) + 1.8, 7.8, 4.4, 3, { m: A.DAM, s: .42, e: .9, p: 3 }); } });
      yield; const P0 = 4, P1 = 103, zf = 86; B.box(53.5, 0, 73, 99, 30, 26, { m: A.DAM, s: .34, e: .95, p: 4.5, f: null, t: { m: A.PLAIN, s: .17, e: .95, p: 5 } });
      B.quad([P0, 0, zf], [P1, 0, zf], [P1, 12, zf], [P0, 12, zf], { m: A.DAM, s: .42, e: .9, p: 3 }); B.quad([P0, 26, zf], [P1, 26, zf], [P1, 30, zf], [P0, 30, zf], { m: A.PLAIN, s: .5, e: .95, p: 0 });
      yield; for (let i = 0; i <= 9; i++) B.box(P0 + 11 * i, 0, zf + .7, 2.6, 26.6, 2.2, { m: A.DAM, s: .52, e: .95, p: 3 }); for (let i = 0; i < 9; i++) { const x = P0 + 11 * i + 1.3; B.quad([x, 12, zf + .1], [x + 8.4, 12, zf + .1], [x + 8.4, 26, zf + .1], [x, 26, zf + .1], { m: A.PLAIN, s: .16, e: .8 }); if (i < 8) B.quad([x + .7, 13.2, zf + .2], [x + 7.7, 13.2, zf + .2], [x + 7.7, 25, zf + .2], [x + .7, 25, zf + .2], { m: A.GLOW, s: .95, e: .9, p: 1.4 }); else B.quad([x + .7, 11, zf + .2], [x + 7.7, 11, zf + .2], [x + 7.7, 23, zf + .2], [x + .7, 23, zf + .2], { m: A.LOUVRE, s: .5, e: .9, p: .9 }); }
      for (let i = 0; i < 6; i++) B.quad([103.05, 13, 83 - i * 3.6], [103.05, 13, 80.4 - i * 3.6], [103.05, 25, 80.4 - i * 3.6], [103.05, 25, 83 - i * 3.6], { m: A.GLOW, s: .85, e: .9, p: 1.3 });
      yield; B.box(53.5, 30, 73, 100.6, 1.3, 27.4, { m: A.PLAIN, s: .45, e: .95, t: null }); B.rail([[4, 31.3, 86.5], [103, 31.3, 86.5]]); B.rail([[103, 31.3, 60], [103, 31.3, 86.5]]); for (let i = 0; i < 8; i++) { B.fan(11 + i * 12, 30.2, 78, 2.1); B.box(11 + i * 12, 30, 68, 5, 2, 5, E(Y.louvre, { t: Y.dark })); }
      // deck over the draft tubes with the four transformers and the gantry crane
      B.box(53.5, 8.8, 91, 99, 1.4, 9, E(Y.slab, { s: .3, e: .9, b: 1 })); B.rail([[4, 10.2, 95.4], [103, 10.2, 95.4]]); for (let i = 0; i < 9; i++) B.box(P0 + 11 * i, -3, 91, 2, 12, 9, { m: A.DAM, s: .4, e: .9, p: 3 }); px.forEach((x) => { B.at(x + 2, 10.2, 91.4, 0, () => K.transformer(B, { k: 1.25 })); B.box(x + 9, 10.2, 91.4, .5, 6, 6.6, E(Y.conc, { s: .42, e: .9 })); });
      yield; B.pool(54, 100, 62, .42);
      // switchyard on the bench, wires from the powerhouse
      B.at(150, G, 100, 0, () => { B.box(0, 0, 0, 60, .25, 46, Y.gravel); [-18, -5, 8].forEach((x) => B.at(x, .25, 3, 0, () => K.bay(B))); [-18, -5, 8].forEach((x) => { B.at(x, .25, -15, 0, () => K.gantry(B, { w: 12.5, h: 12 })); B.at(x, .25, 17, 0, () => K.gantry(B, { w: 12.5, h: 12 })); [-1, 0, 1].forEach((k) => K.wire(B, [x + k * 3.7, 10, -15], [x + k * 3.7, 10, 17], 1.6)); }); B.at(23, .25, 2, PI / 2, () => K.house(B, { L: 14, W: 5 })); K.fenceRect(B, -29.5, -22.5, 29.5, 22.5); [[-27, -20], [27, -20], [-27, 20], [27, 20]].forEach((p) => B.at(p[0], .25, p[1], 0, () => K.pole(B, 11))); B.pool(0, 0, 40, .34); });
      px.forEach((x, i) => { [-1, 0, 1].forEach((k) => K.wire(B, [x + 2 + k * 1.3, 15.8, 92], [121 + k * 2, 32, 88], 3, { b: .5 })); K.wire(B, [121, 32, 88], [132 + i * 6, 22, 86], 1.5, { b: .5 }); }); B.at(121, G, 88, 0, () => { B.lattice([0, 0, 0], [0, 24, 0], 3, 1.2, 8); B.lattice([-5, 22, 0], [5, 22, 0], 1, 1, 6); B.light(0, 24.8, 0, 1.6, .9, { k: 1 }); });

      // ---------------------------------------------------------------- the bench: roads, hall substation, parking, the pad for the next hall
      yield; K.road(B, [[112, G + .1, 96], [112, G + .1, 150], [113, G + .1, 210], [113, G + .1, 262], [120, G + .1, 271], [186, G + .1, 272], [244, G + .1, 272], [259, G + .1, 268], [264, G + .1, 256], [264, G + .1, 214], [262, G + .1, 170], [250, G + .1, 142], [214, G + .1, 134], [112, G + .1, 134]], 8);
      const up = [[264, G + .1, 214], [286, 13, 232], [300, 18, 270]]; K.road(B, up.map((p) => [p[0], Math.max(p[1], R.H(p[0], p[2]) + .5), p[2]]), 7, { dash: 0 });
      yield; B.at(HX, G, 176, 0, () => { B.box(0, 0, 0, 96, .25, 34, Y.gravel); [-34, -22].forEach((x) => B.at(x, .25, -2, 0, () => K.transformer(B, { k: 1.5 }))); B.box(-28, .25, -2, .5, 6, 9, E(Y.conc, { s: .45, e: .9 })); B.at(-28, .25, -12, 0, () => K.gantry(B, { w: 18, h: 11 })); [-4, 14, 32].forEach((x) => B.at(x, .25, -5, 0, () => K.house(B, { L: 15, W: 5, H: 4 }))); for (let i = 0; i < 6; i++) B.at(-8 + i * 9, .25, 8, 0, () => K.transformer(B, { k: .85 })); K.fenceRect(B, -47, -16.5, 47, 16.5); B.pool(0, 0, 46, .26); [[-45, -14], [45, -14], [0, -14]].forEach((p) => B.at(p[0], .25, p[1], 0, () => K.pole(B, 10))); });
      [-1, 0, 1].forEach((k) => K.wire(B, [158 + k * 4, 20, 117], [158 + k * 5.4, 19.5, 164], 2.2)); B.flow([[53, 11.4, 97], [100, 11.4, 97], [120, 11.4, 97], [150, 11.4, 100], [158, 11.4, 124], [158, 11.4, 174], [158, 11.2, 190], [158, 11.2, 208]], { px: 2.4, b: 1, sp: 22, per: 34, tail: .5, a: .4 });
      yield; [[122, 142], [122, 200], [122, 264], [186, 266], [250, 262], [258, 200]].forEach((p) => B.at(p[0], G, p[1], .4, () => K.pole(B, 10)));
      // the next pad: laid out, not built
      B.box(HX, G, 306, 122, .2, 46, { m: A.GROUND, s: .085, e: .5, p: 6 }); const c = [[HX - 60, G + .3, 284], [HX + 60, G + .3, 284], [HX + 60, G + .3, 328], [HX - 60, G + .3, 328]]; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[2] - p[2]); for (let s = 0; s < l; s += 6) { const f = s / l, g = Math.min(1, (s + 3.4) / l); B.line([p[0] + (q[0] - p[0]) * f, p[1], p[2] + (q[2] - p[2]) * f], [p[0] + (q[0] - p[0]) * g, p[1], p[2] + (q[2] - p[2]) * g], { w: .3, b: .85 }); } B.line(p, [p[0], p[1] + 3, p[2]], { w: .3, b: .9 }); B.light(p[0], p[1] + 3.3, p[2], 1.2, .8); }
      yield; for (let i = 0; i < 5; i++) B.at(HX - 40 + i * 6, G, 278, 0, () => { if (i !== 2) B.at(0, 0, 0, PI / 2, () => K.pickup(B)); });
      // the riverside: operations building, its car park, a row of trees and lamps along the bank
      B.at(52, G, 178, 0, () => {
        B.box(0, 0, 0, 50, .3, 22, Y.slab); B.box(0, .3, 0, 46, 8.6, 15, { m: A.CORR, s: .22, e: .95, p: .8, t: { m: A.PLAIN, s: .15, e: .95, p: 5 } }); [[1.2, 2.6], [5.2, 2.6]].forEach((f) => { [1, -1].forEach((k) => B.at(0, 0, 0, k > 0 ? 0 : PI, () => { for (let i = 0; i < 9; i++) B.quad([-22 + i * 4.9, f[0] + .3, 7.6], [-17.9 + i * 4.9, f[0] + .3, 7.6], [-17.9 + i * 4.9, f[0] + .3 + f[1], 7.6], [-22 + i * 4.9, f[0] + .3 + f[1], 7.6], { m: A.GLOW, s: (i * 5 + f[0]) % 4 < 1 ? .3 : .85, e: .8, p: 1.3 }); })); [0, 1].forEach((j) => B.quad([23.1, f[0] + .3, 6 - j * 6.4], [23.1, f[0] + .3, .8 - j * 6.4], [23.1, f[0] + .3 + f[1], .8 - j * 6.4], [23.1, f[0] + .3 + f[1], 6 - j * 6.4], { m: A.GLOW, s: .8, e: .8, p: 1.3 })); });
        B.box(-6, 8.9, 0, 9, 2.2, 5, E(Y.louvre, { t: Y.dark })); B.at(9, 8.9, 0, 0, () => K.cooler(B, { L: 8, W: 3.6, n: 3, r: 1 })); B.rail([[-23, 8.9, 7.5], [23, 8.9, 7.5], [23, 8.9, -7.5]], { every: 3 }); B.box(8, 3.4, 9, 7, .3, 3.4, E(Y.white, { b: 1 }));
      });
      yield; B.box(52, G, 212, 66, .15, 34, E(Y.road, { s: .085, e: .6 })); for (let i = 0; i <= 20; i++) [[198, 204], [220, 226]].forEach((r2) => B.line([22 + i * 3, G + .2, r2[0]], [22 + i * 3, G + .2, r2[1]], { w: .12, b: .4 })); const pk = CXE.rnd(41); for (let i = 0; i < 20; i++) [201, 223].forEach((z) => { if (pk() < .62) B.at(23.5 + i * 3, G + .15, z, PI / 2 * (pk() < .5 ? 1 : -1), () => K.pickup(B)); }); K.road(B, [[85, G + .12, 212], [109, G + .12, 212]], 7, { dash: 0 }); [[20, 212], [52, 212], [84, 199]].forEach((p) => B.at(p[0], G, p[1], .3, () => K.pole(B, 9)));
      const bank = CXE.rnd(77); for (let z = 142; z < 420; z += 7) { const x = R.river(z) + 51; B.at(x + bank() * 5, R.H(x, z) - .4, z, 0, () => K.tree(B, 8 + bank() * 6)); if (z % 28 < 7) { const X = x + 11; B.at(X, R.H(X, z), z, PI / 2, () => K.pole(B, 6, { one: 1 })); } } for (let i = 0; i < 26; i++) { const x = -2 + bank() * 96, z = 244 + bank() * 130; B.at(x, R.H(x, z) - .4, z, 0, () => K.tree(B, 7 + bank() * 8)); }
      // trees on both banks, never on the pads
      yield; const t = CXE.rnd(23), n = B.q ? 300 : 120; let made = 0; for (let i = 0; i < n * 9 && made < n; i++) { const x = -420 + t() * 860, z = -150 + t() * 640, h = R.H(x, z); if (h < 17 || h < 69 && z < 4 || Math.abs(z) < 16 && h < 80) continue; if (x > 100 && x < 300 && z > 60 && z < 345 && h < 22) continue; made++; const th = 9 + t() * 9; if (x > 40 && z > 270) continue; B.at(x, h - .6, z, 0, () => K.tree(B, th)); }   // none between the camera and the hall
      B.part("car", () => K.pickup(B)); B.part("lorry", () => K.truck(B, { box: 1 }));

      // ---------------------------------------------------------------- the two builds on the same pad
      yield; B.at(HX, G, HZ, 0, () => K.hall(B)); B.group("mods"); B.box(HX, G, HZ, 132, .3, 50, E(Y.slab, { s: .13, p: 6 }));
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) B.at(HX + (i - 4) * 14.9 - 1, G + .3, HZ + (j - 1.5) * 11.6, 0, () => K.module(B, { L: 12.4 })); for (let j = 0; j < 3; j++) { K.rack(B.push().move(HX, G, HZ + (j - 1) * 11.6), 128, { h: 2.2, w: 1.6, n: 2, every: 14 }); B.pop(); } B.group("base");
      yield; B.label("source", 53, 34, 73); B.label("hall", HX, 30, HZ); B.label("why", 53, 24, 90);
    },
    groups: { hall: ["hall", "hall-in", "hall-shell"], mod: ["mods"] }, hall: { c: HX, L: 120 }, cast: [[60, 20, 130], 300],
    pools: [], tick(S, t) {
      const C = S.part("car"), T = S.part("lorry"), u = ((t * 7) % 620) / 620, v = ((t * 5.5 + 300) % 620) / 620; C.set(0, -262 + 562 * u, 75.5, 2, 0, 0, 0, 1); C.set(1, 300 - 562 * v, 75.5, -2, PI, 0, 0, 1);
      const k = (t * 5) % 280; if (k < 140) T.set(0, 114, G + .15, 140 + Math.min(k, 118), -PI / 2, 0, 0, 1); else T.set(0, 122 + (k - 140) * .9, G + .15, 274, 0, 0, 0, 1);
    }
  };
})();
