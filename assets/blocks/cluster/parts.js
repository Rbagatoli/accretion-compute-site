/* Home block 02: the shared equipment, in true metres, each part standing on y = 0 round its own origin (use B.at(x, y, z, turn, () => K.part(B))).
   K = CXE.K. Everything a site needs more than once lives here, so the six scenes share one look and one scale. */
(function () {
  "use strict";
  const CXE = window.CXE, A = CXE.MAT, K = CXE.K = {};
  const PI = Math.PI;
  // the shared surfaces
  const Y = K.Y = {
    conc: { m: A.PLAIN, s: .34, e: .5, p: 0 }, slab: { m: A.GROUND, s: .17, e: .55, p: 5 }, gravel: { m: A.GROUND, s: .11, e: .35, p: 0 }, road: { m: A.GROUND, s: .075, e: 0, p: 0 },
    steel: { m: A.PLAIN, s: .30, e: .8, p: 0 }, dark: { m: A.PLAIN, s: .10, e: .7, p: 0 }, clad: { m: A.CORR, s: .26, e: .8, p: .5 }, clad2: { m: A.CORR, s: .16, e: .85, p: .5 }, louvre: { m: A.LOUVRE, s: .24, e: .8, p: .22 },
    white: { m: A.PLAIN, s: .52, e: .8, p: 0 }, round: { m: A.ROUND, s: .34, e: .6, p: 0 }, roof: { m: A.PLAIN, s: .15, e: .75, p: 3 }, lit: { m: A.GLOW, s: .85, e: .9, p: 1.2 }
  };
  const E = (a, b) => Object.assign({}, a, b);

  // ------------------------------------------------------------------------------------------------- the AI module: about 1 MW of IT, 14 x 3.8 m, cooler on top
  K.module = function (B, o) {
    o = Object.assign({ L: 14, W: 3.8, H: 3.7, lit: 1 }, o); const { L, W, H } = o, y = .45;
    for (let i = -1; i <= 1; i++) B.box(i * L * .4, 0, 0, .7, y, W, Y.dark);
    B.box(0, y, 0, L, H, W, { m: A.PLAIN, s: .13, e: .95, p: 0, t: { s: .12, p: 2 }, f: null, k: null });
    // the long sides: five bays, a lit slot window between louvred doors
    [1, -1].forEach((sd) => B.push().rotY(sd > 0 ? 0 : PI) && (() => {
      const n = 5, w = L / n; for (let i = 0; i < n; i++) {
        const x0 = -L / 2 + i * w, z = W / 2;
        if (i % 2 === 0) { B.quad([x0, y, z], [x0 + w, y, z], [x0 + w, y + H, z], [x0, y + H, z], E(Y.clad2, { p: .35 })); B.quad([x0 + .35, y + .9, z + .03], [x0 + w - .35, y + .9, z + .03], [x0 + w - .35, y + H - .7, z + .03], [x0 + .35, y + H - .7, z + .03], E(Y.lit, { s: .92 * o.lit, p: .55 })); }
        else { B.quad([x0, y, z], [x0 + w, y, z], [x0 + w, y + H, z], [x0, y + H, z], Y.dark); B.quad([x0 + .3, y + .3, z + .04], [x0 + w - .3, y + .3, z + .04], [x0 + w - .3, y + H - .45, z + .04], [x0 + .3, y + H - .45, z + .04], E(Y.louvre, { s: .30, p: .24 })); }
      }
      B.quad([-L / 2, y + H - .22, W / 2 + .06], [L / 2, y + H - .22, W / 2 + .06], [L / 2, y + H - .1, W / 2 + .06], [-L / 2, y + H - .1, W / 2 + .06], { m: A.LED, s: .85 * o.lit, e: 0, p: 0 });
    })() || B.pop());
    // end door with a lit porthole and steps
    B.box(L / 2 + .04, y + .1, -.5, .08, 2.3, 1.1, E(Y.white, { s: .22 })); B.box(L / 2 + .1, y + 1.45, -.5, .04, .5, .5, { m: A.LED, s: .9 * o.lit, e: 0 }); B.box(L / 2 + .7, 0, -.5, 1.2, y, 1.3, Y.steel); B.rail([[L / 2 + .15, y, .15], [L / 2 + 1.25, y, .15]], { every: 1 });
    // dry cooler on legs above the roof
    K.cooler(B.push().move(0, y + H, 0), { L: L * .86, W: W * .92, n: 5, r: 2 }); B.pop();
    B.rod([-L / 2 + .5, y + H - .1, W / 2 - .3], [-L / 2 + .5, y + H + 1.1, W / 2 - .3], .14, Y.round); B.rod([-L / 2 + .5, y + H - .1, W / 2 - .9], [-L / 2 + .5, y + H + 1.1, W / 2 - .9], .14, Y.round);
    return B;
  };
  // a dry cooler: V-coils in a steel frame, turning fans on top. L x W metres, n x r fans
  K.cooler = function (B, o) {
    o = Object.assign({ L: 12, W: 3.4, n: 5, r: 2, leg: .5, h: .95 }, o); const { L, W, n, r, leg, h } = o, x = L / 2, z = W / 2;
    [-1, -.33, .33, 1].forEach((k) => [-1, 1].forEach((j) => B.box(k * (x - .15), 0, j * (z - .15), .14, leg, .14, Y.dark)));
    B.box(0, leg, 0, L, h, W, E(Y.louvre, { s: .20, p: .16, t: { m: A.PLAIN, s: .16, e: .95, p: 0 } }));
    const R = Math.min(L / n, W / r) * .42; for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) B.fan(-x + L * (i + .5) / n, leg + h, -z + W * (j + .5) / r, R);
    return B;
  };
  /* an engine set in its enclosure: 12.4 x 3.3 m, gas in at one end (-x), power out at the other (+x), silencer and stack on the roof.
     o.open: the near side (+z) stands open and shows the running engine */
  K.engine = function (B, o) {
    o = Object.assign({ L: 12.4, W: 3.3, H: 3.5, stack: 9.5, open: 0 }, o); const { L, W, H } = o, y = .3, z = W / 2;
    B.box(0, 0, 0, L + .4, y, W + .4, Y.conc); B.box(0, y, 0, L, H, W, { m: A.CORR, s: .22, e: .95, p: .4, t: { m: A.PLAIN, s: .16, p: 2 }, f: null });
    if (o.open) {
      B.quad([-L / 2, y, z], [-L / 2 + 1, y, z], [-L / 2 + 1, y + H, z], [-L / 2, y + H, z], Y.clad); B.quad([L / 2 - 3, y, z], [L / 2, y, z], [L / 2, y + H, z], [L / 2 - 3, y + H, z], Y.clad);
      B.quad([-L / 2 + 1, y, -z + .1], [L / 2 - 3, y, -z + .1], [L / 2 - 3, y + H, -z + .1], [-L / 2 + 1, y + H, -z + .1], { m: A.PLAIN, s: .55, e: .5, p: 1 }); B.quad([-L / 2 + 1, y + .02, z], [L / 2 - 3, y + .02, z], [L / 2 - 3, y + .02, -z], [-L / 2 + 1, y + .02, -z], { m: A.PLAIN, s: .4, e: .5, p: 1 });
      B.at(-1, y, .1, 0, () => K.motor(B)); for (let i = 0; i < 3; i++) B.light(-L / 2 + 2.6 + i * 2.6, y + H - .3, z - .3, 1.6, .75);
    } else {
      for (let i = 0; i < 4; i++) { const w = L / 4, x0 = -L / 2 + i * w; B.quad([x0, y, z], [x0 + w, y, z], [x0 + w, y + H, z], [x0, y + H, z], Y.clad); B.quad([x0 + .3, y + .3, z + .04], [x0 + w - .3, y + .3, z + .04], [x0 + w - .3, y + H - .6, z + .04], [x0 + .3, y + H - .6, z + .04], i === 1 ? E(Y.lit, { s: .7, p: .7 }) : E(Y.louvre, { p: .26 })); }
    }
    B.quad([-L / 2, y + H - .2, z + .05], [L / 2, y + H - .2, z + .05], [L / 2, y + H - .1, z + .05], [-L / 2, y + H - .1, z + .05], { m: A.LED, s: .7, e: 0 });
    // radiator with fans, silencer, stack with its ladder
    B.at(L / 2 - 2.5, y + H, 0, 0, () => K.cooler(B, { L: 4.4, W: 3.1, n: 2, r: 1, leg: .25, h: 1.25 }));
    B.rod([-L / 2 + 1.2, y + H + 1, 0], [L / 2 - 5.4, y + H + 1, 0], .62, E(Y.round, { s: .42, cap: 1, p: 1.4 })); [-3.8, -1.2].forEach((x) => B.box(x, y + H, 0, .25, .5, 1.1, Y.dark));
    B.rod([-L / 2 + 1, y + H + .4, 0], [-L / 2 + 1, o.stack, 0], .34, E(Y.round, { s: .46 })); B.lathe(-L / 2 + 1, o.stack, 0, [[.34, 0], [.46, .1], [.46, .35]], Y.round); B.light(-L / 2 + 1, o.stack + .5, 0, .8, .35);
    // gas train at the end
    B.pipe([[-L / 2 - 1.6, .7, .7], [-L / 2 - .1, .7, .7]], .13, { s: .5, flange: .5 }); B.box(-L / 2 - .9, .3, .7, .5, 1.1, .5, Y.white); B.rod([-L / 2 - .9, 1.4, .7], [-L / 2 - .9, 1.75, .7], .22, Y.round);
    if (o.plume !== 0) B.emit({ A: [-L / 2 + 1, o.stack + .5, 0], V: [.6, 3.2, 0], J0: .2, J1: 1.4, life: 2.2, size: .11, n: 40, b: .22, turb: .4 });
    return B;
  };
  // the gas engine and generator themselves (V engine, 6 m, on a skid): shaft along x
  K.motor = function (B) {
    B.box(.3, 0, 0, 7.4, .35, 1.7, Y.dark); B.box(-.9, .35, 0, 3.9, .95, 1.15, E(Y.white, { s: .4, p: .5 }));
    [1, -1].forEach((k) => { for (let i = 0; i < 8; i++) { const x = -2.6 + i * .48; B.push().move(x, 1.2, k * .32).rotX(k * .62).box(0, 0, 0, .4, .62, .5, E(Y.white, { s: .5 })).pop(); } B.rod([-2.9, 1.95, k * .62], [1.05, 1.95, k * .62], .13, E(Y.round, { s: .6 })); });
    B.rod([-2.9, 2.05, 0], [1.05, 2.05, 0], .2, E(Y.round, { s: .55, cap: 1 })); B.rod([1.35, 1.75, -.45], [1.35, 1.75, .45], .4, E(Y.round, { s: .6, cap: 1 })); B.rod([1.35, 2, 0], [1.35, 2.9, 0], .22, Y.round);
    B.rod([1.1, 1.05, 0], [1.75, 1.05, 0], .55, E(Y.round, { s: .35 })); B.rod([1.75, 1.15, 0], [3.7, 1.15, 0], .78, E(Y.round, { s: .5, cap: 1, p: .5 })); B.box(2.7, 1.85, 0, 1, .4, .9, Y.white); B.rod([-3.1, .95, 0], [-3.4, .95, 0], .5, E(Y.round, { s: .5, cap: 1 }));
    return B;
  };
  // a power transformer, about 5 x 3 m: tank, cooling fins with fans, three bushings, oil tank on top
  K.transformer = function (B, o) {
    o = Object.assign({ k: 1 }, o); B.push().scale(o.k); B.box(0, 0, 0, 6.2, .35, 4.4, Y.conc); B.box(0, .35, 0, 3.4, 2.7, 2, E(Y.steel, { s: .32, p: .8 }));
    [1, -1].forEach((k) => { for (let i = 0; i < 9; i++) B.box(-1.5 + i * .375, .7, k * 1.5, .1, 2.1, .85, { m: A.PLAIN, s: .3, e: .7, ao: .8 }); });
    B.rod([-1.5, 3.75, -.5], [1.1, 3.75, -.5], .36, E(Y.round, { s: .42, cap: 1 })); [-1.2, .8].forEach((x) => B.box(x, 3.05, -.5, .12, .4, .3, Y.dark));
    [-1, 0, 1].forEach((x) => { B.lathe(x * 1.05, 3.05, .45, [[.2, 0], [.13, .2], [.2, .3], [.12, .42], [.2, .52], [.11, .65], [.18, .75], [.08, .95], [.07, 1.35]], E(Y.white, { m: A.ROUND, seg: 7, s: .6 })); });
    B.box(1.95, .5, .3, .45, 1.6, 1, Y.white); B.pop(); return B;
  };
  // a switchgear or control house, L x 3.6 m, doors and a lit window
  K.house = function (B, o) {
    o = Object.assign({ L: 10, W: 3.6, H: 3.4, lit: .8 }, o); const { L, W, H } = o; B.box(0, 0, 0, L, .4, W, Y.dark); B.box(0, .4, 0, L, H, W, E(Y.clad, { t: E(Y.roof, { p: 2 }) }));
    const n = Math.max(2, Math.round(L / 2.4)); for (let i = 0; i < n; i++) { const x = -L / 2 + L * (i + .5) / n; [1, -1].forEach((k) => B.box(x, .55, k * (W / 2 + .03), L / n * .7, H * .68, .06, i % 3 === 1 ? { m: A.GLOW, s: o.lit, e: .8, p: .5 } : E(Y.louvre, { s: .3 }))); }
    B.box(-L * .3, H + .4, 0, 1.8, .8, 1.6, Y.louvre); B.box(L * .2, H + .4, .3, 1.8, .8, 1.6, Y.louvre); return B;
  };
  // a lattice portal (switchyard gantry): span w along x, height h, three strings of insulators
  K.gantry = function (B, o) {
    o = Object.assign({ w: 12, h: 11 }, o); const { w, h } = o; [-1, 1].forEach((k) => { B.lattice([k * w / 2, 0, 0], [k * w / 2, h, 0], 1.1, .7, 6); B.line([k * w / 2, h, 0], [k * w / 2, h + 2.4, 0], { w: .08 }); }); B.lattice([-w / 2, h - .4, 0], [w / 2, h - .4, 0], .8, .8, 9);
    [-1, 0, 1].forEach((k) => K.insulator(B.push().move(k * w * .3, h - 2, 0), 1.6) && B.pop()); return B;
  };
  K.insulator = function (B, h) { const p = [], n = 5; for (let i = 0; i < n; i++) p.push([.17, h * i / n], [.08, h * (i + .5) / n]); p.push([.06, h]); return B.lathe(0, 0, 0, p, { m: A.ROUND, s: .6, e: 0, seg: 6 }); };
  // one switchyard bay: breakers, posts and bars, 12 m wide along x, 16 m deep along z
  K.bay = function (B) {
    [-1, 0, 1].forEach((k) => {
      const x = k * 3.6; B.box(x, 0, -4, .5, 2.2, .5, Y.steel); K.insulator(B.push().move(x, 2.2, -4), 2.2); B.pop(); B.rod([x, 4.4, -4], [x, 4.4, -2.6], .16, Y.round); B.box(x, 0, -1.6, 1, 1.5, .8, Y.white); K.insulator(B.push().move(x, 1.5, -1.6), 2.2); B.pop(); B.rod([x, 3.7, -1.6], [x, 4.4, .4], .15, Y.round);
      B.box(x, 0, 3.6, .5, 2.4, .5, Y.steel); K.insulator(B.push().move(x, 2.4, 3.6), 2); B.pop(); B.rod([x, 4.45, -7.5], [x, 4.45, 7.5], .07, E(Y.round, { s: .7 }));
    }); return B;
  };
  // overhead wires with sag between two points
  K.wire = function (B, a, b, sag, o) { const n = B.q ? 10 : 6, p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } B.poly(p, Object.assign({ w: .07, b: .6 }, o)); return p; };
  // a lattice transmission tower with three arms; returns the wire points in its own metres
  K.tower = function (B, h) { h = h || 34; B.lattice([0, 0, 0], [0, h * .62, 0], h * .2, h * .07, 6, { w: .14 }); B.lattice([0, h * .62, 0], [0, h, 0], h * .07, .4, 6, { w: .12 }); [.66, .78, .9].forEach((k, i) => { const a = h * (.17 - i * .025); [-1, 1].forEach((s) => { B.line([0, h * k + .6, 0], [s * a, h * k, 0], { w: .14 }); B.line([0, h * k - 1.2, 0], [s * a, h * k, 0], { w: .14 }); B.line([s * a, h * k, 0], [s * a, h * k - 1.6, 0], { w: .16, b: .9 }); }); }); B.light(0, h + .4, 0, 1.6, .8, { k: 1 }); return B; };
  // chain-link fence along points, with posts
  K.fence = function (B, pts, o) {
    o = Object.assign({ h: 2.6, every: 4 }, o); for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / o.every)); B.quad(a, b, [b[0], b[1] + o.h, b[2]], [a[0], a[1] + o.h, a[2]], { m: A.MESH, s: .5, e: .7, p: .3 });
      for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; B.line([x, y, z], [x, y + o.h + .2, z], { w: .08, b: .8 }); }
    } return B;
  };
  K.fenceRect = (B, x0, z0, x1, z1, o) => K.fence(B, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, 0, z0]], o);
  // light pole: a real lamp with a small halo
  K.pole = function (B, h, o) { h = h || 9; o = o || {}; B.line([0, 0, 0], [0, h, 0], { w: .16, b: .8 }); [-1, 1].forEach((k) => { if (o.one && k < 0) return; B.line([0, h, 0], [k * 1.3, h + .15, 0], { w: .1, b: .8 }); B.box(k * 1.4, h + .02, 0, .7, .12, .3, { m: A.PLAIN, s: .6, e: .5 }); B.light(k * 1.4, h, 0, 1.7, .9); }); return B; };
  // a person, 1.8 m: for scale
  K.person = function (B) { B.lathe(0, 0, 0, [[.13, 0], [.16, .5], [.17, .85], [.24, 1.05], [.23, 1.42], [.1, 1.5]], { m: A.ROUND, s: .7, e: 0, seg: 7 }); B.lathe(0, 1.5, 0, [[.03, 0], [.13, .08], [.14, .17], [.1, .27], [.01, .32]], { m: A.ROUND, s: .9, e: 0, seg: 7 }); return B; };
  // road along points [x, y, z], w wide: dark surface, bright edges, dashes in the middle
  K.road = function (B, pts, w, o) {
    o = Object.assign({ s: .07, edge: .5, dash: 1, round: 2 }, o); for (let c = 0; c < o.round && pts.length > 2; c++) { const q = [pts[0]], m = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), t = Math.min(.25, 12 / (c + 1) / l); if (i) q.push(m(a, b, t)); if (i < pts.length - 2) q.push(m(a, b, 1 - t)); } q.push(pts[pts.length - 1]); pts = q; }
    const L = [], R = [], n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, p = pts[i]; L.push([p[0] + nx * w / 2, p[1], p[2] + nz * w / 2]); R.push([p[0] - nx * w / 2, p[1], p[2] - nz * w / 2]); }
    B.strip(L, R, E(Y.road, { s: o.s, su: 0, sv: 0 })); const up = (q) => q.map((p) => [p[0], p[1] + .06, p[2]]); B.poly(up(L), { w: .16, b: o.edge }); B.poly(up(R), { w: .16, b: o.edge });
    if (o.dash) { let c = 0; for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let s = (c % 8 ? 8 - c % 8 : 0); s < l; s += 8) { const t = s / l, t2 = Math.min(1, (s + 3) / l), P = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + .06, a[2] + (b[2] - a[2]) * k]; B.line(P(t), P(t2), { w: .14, b: .42 }); } c += l; } }
    return B;
  };
  // vehicles, nose to +x
  const wheel = (B, x, z, r) => B.rod([x, r, z - .16], [x, r, z + .16], r, { m: A.ROUND, s: .16, e: .7, cap: 1, seg: 9 });
  K.pickup = function (B) { B.box(0, .5, 0, 5.2, .62, 1.9, E(Y.white, { s: .42, b: 1 })); B.box(.35, 1.12, 0, 2.1, .72, 1.7, { m: A.GLASS, s: .5, e: .9 }); B.box(.35, 1.8, 0, 1.7, .05, 1.6, Y.white); B.box(-1.7, 1.1, .88, 1.8, .22, .08, Y.white); B.box(-1.7, 1.1, -.88, 1.8, .22, .08, Y.white); [1.6, -1.6].forEach((x) => [.85, -.85].forEach((z) => wheel(B, x, z, .42))); B.light(2.65, .8, .6, .8, .9); B.light(2.65, .8, -.6, .8, .9); return B; };
  K.truck = function (B, o) {
    o = Object.assign({ box: 1 }, o); B.box(-1.5, .95, 0, 12.6, .3, 1, Y.dark); B.box(6.2, .8, 0, 2.2, 2.5, 2.4, E(Y.white, { s: .45, b: 1 })); B.box(7.33, 1.9, 0, .06, .95, 2, { m: A.GLOW, s: .35, e: .8, p: 2 }); B.box(4.6, .8, 0, 1, 2.1, 2.2, Y.white);
    if (o.box === 1) B.box(-2.2, 1.25, 0, 11.4, 2.75, 2.5, E(Y.clad, { s: .34, b: 1 })); if (o.box === 2) { B.rod([-7.7, 2.3, 0], [3.2, 2.3, 0], 1.15, E(Y.round, { s: .5, cap: 1, p: 2.2 })); B.box(-6.35, .7, 0, 2.9, .62, 1.6, E(Y.steel, { s: .36 })); [1, -1].forEach((k) => { B.box(-6.35, 1.07, k, 3, .1, .5, E(Y.white, { s: .46, b: 1 })); B.box(-1.1, .62, k * 1.02, 6.6, .42, .08, E(Y.steel, { s: .34 })); }); } if (o.box === 3) { B.box(-2.2, 1.25, 0, 11, 2, 2.5, E(Y.clad, { s: .28, b: 1, t: { m: A.GROUND, s: .2, e: .4, p: 0 } })); }
    [-7, -5.7, 3.6, 4.9, 6.9].forEach((x) => [1, -1].forEach((z) => wheel(B, x, z, .52))); B.light(7.4, 1.05, .8, 1, 1); B.light(7.4, 1.05, -.8, 1, 1); return B;
  };
  // upright tank with a rail on top and a spiral stair
  K.tank = function (B, r, h, o) {
    o = o || {}; B.cyl(0, 0, 0, r + .3, .3, Y.conc); B.lathe(0, .3, 0, [[r, 0], [r, h]], E(Y.round, { s: o.s || .34, p: 2.4, e: .7 })); B.lathe(0, .3 + h, 0, [[r, 0], [r * .5, r * .12], [.05, r * .16]], { m: A.ROUND, s: .3, e: .5, ao: 1 });
    const n = Math.max(10, Math.round(r * 4)), p = []; for (let i = 0; i <= n; i++) { const t = i / n * PI * 2; p.push([Math.cos(t) * r, h + .3, Math.sin(t) * r]); } B.rail(p, { every: 1.4 });
    if (o.stair !== 0) { const s = [], m = Math.round(h * 2.2), a0 = o.a || 0, w = 1.3 * h / (r + .5); for (let i = 0; i <= m; i++) { const t = a0 + w * i / m, q = r + .55; s.push([Math.cos(t) * q, .3 + h * i / m, Math.sin(t) * q]); if (i < m && B.q) B.at(Math.cos(t) * q, .3 + h * i / m, Math.sin(t) * q, -t, () => B.box(0, 0, 0, 1, .06, .4, { m: A.PLAIN, s: .5, e: .4 })); } B.rail(s, { every: 1.2 }); B.poly(s, { w: .14, b: .7 }); }
    return B;
  };
  // horizontal pressure vessel on saddles, along x
  K.vessel = function (B, r, l, o) {
    o = Object.assign({ y: r + 1, s: .42 }, o); const n = [[.02, 0], [r * .55, r * .12], [r * .88, r * .34], [r, r * .6]]; B.push().move(-l / 2, o.y, 0).rotZ(-PI / 2); const p = n.map((q) => [q[0], q[1]]); p.push([r, l - r * .6]); n.slice().reverse().forEach((q) => p.push([q[0], l - q[1]])); B.lathe(0, 0, 0, p, { m: A.ROUND, s: o.s, e: .5, p: 0, ao: 1 }); B.pop();
    [-.3, .3].forEach((k) => B.box(k * l, 0, 0, .5, o.y - r * .75, r * 1.5, Y.conc)); B.rod([l * .2, o.y + r * .9, 0], [l * .2, o.y + r + .9, 0], r * .22, Y.round); B.rod([l * .2, o.y + r + .8, 0], [l * .2, o.y + r + .95, 0], r * .36, E(Y.round, { cap: 1 })); return B;
  };
  // tall round stack with rings, ladder and a beacon
  K.stack = function (B, r, h, o) {
    o = Object.assign({ r2: r * .72, rings: 3, beacon: 1 }, o); B.lathe(0, 0, 0, [[r * 1.25, 0], [r * 1.25, 1.2], [r, 1.3], [o.r2, h]], { m: A.ROUND, s: .36, e: .4, p: 0 }); B.lathe(0, h, 0, [[o.r2, 0], [o.r2 * 1.12, .2], [o.r2 * 1.12, 1.2], [o.r2 * .8, 1.2], [o.r2 * .8, .3]], Y.round);
    for (let i = 1; i <= o.rings; i++) { const y = h * i / (o.rings + .25), q = r + (o.r2 - r) * y / h + .9, n = 14, p = []; B.ring(0, y, 0, q - .85, q, { s: .4, e: .7, two: 1 }); for (let k = 0; k <= n; k++) p.push([Math.cos(k / n * PI * 2) * q, y, Math.sin(k / n * PI * 2) * q]); B.rail(p, { every: 2 }); if (o.beacon) B.light(q, y + 1.4, 0, 1.6, .9, { k: 1 }); }
    B.line([r * 1.02, 0, .25], [o.r2 * 1.05, h, .25], { w: .07 }); B.line([r * 1.02, 0, -.25], [o.r2 * 1.05, h, -.25], { w: .07 }); return B;
  };
  // pipe rack along x: steel bents with two levels of pipes
  K.rack = function (B, L, o) {
    o = Object.assign({ h: 5.5, w: 4, n: 5, every: 6 }, o); const n = Math.max(1, Math.round(L / o.every)); for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n; [-1, 1].forEach((k) => B.box(x, 0, k * o.w / 2, .28, o.h + .3, .28, Y.steel)); B.box(x, o.h - .2, 0, .24, .24, o.w, Y.steel); B.box(x, o.h * .66, 0, .24, .24, o.w, Y.steel); }
    [-1, 1].forEach((k) => { B.box(0, o.h, k * o.w / 2, L, .24, .2, Y.steel); }); const r = CXE.rnd(o.seed || 9); for (let i = 0; i < o.n; i++) { const z = -o.w / 2 + .5 + (o.w - 1) * i / Math.max(1, o.n - 1), q = .12 + r() * .2; B.rod([-L / 2 - .6, o.h + .1 + q, z], [L / 2 + .6, o.h + .1 + q, z], q, E(Y.round, { s: .3 + r() * .25, cap: 1 })); if (i % 2 === 0) B.rod([-L / 2 - .6, o.h * .66 + .15 + q, z + .3], [L / 2 + .6, o.h * .66 + .15 + q, z + .3], q * .8, E(Y.round, { s: .35, cap: 1 })); } return B;
  };
  // flare: guyed stack with a live flame
  K.flare = function (B, h, o) { o = Object.assign({ r: .28, k: 1 }, o); B.box(0, 0, 0, 2, .4, 2, Y.conc); B.rod([0, .4, 0], [0, h, 0], o.r, E(Y.round, { s: .5 })); B.lathe(0, h, 0, [[o.r, 0], [o.r * 1.9, .5], [o.r * 1.9, 1.3]], Y.round); [0, 2.1, 4.2].forEach((a) => B.line([0, h * .86, 0], [Math.cos(a) * h * .45, 0, Math.sin(a) * h * .45], { w: .06, b: .55 })); B.emit({ A: [0, h + 1.2, 0], V: [1.4 * o.k, 5.2 * o.k, .4], J0: .25 * o.k, J1: .9 * o.k, G: 1, life: .75, size: .26 * o.k, n: 260, b: 1, turb: .9 * o.k }); B.light(0, h + 2.2 * o.k, 0, 3.6 * o.k, 1); return B; };
  // conifer, for scale and life at the edges
  K.tree = function (B, h, o) { const r = h * .2; B.line([0, 0, 0], [0, h * .2, 0], { w: .3, b: .4 }); B.lathe(0, h * .12, 0, [[r, 0], [r * .42, h * .36]], { m: A.ROUND, s: .13, e: .25, seg: 6, ao: .5 }); B.lathe(0, h * .4, 0, [[r * .72, 0], [.02, h * .6]], { m: A.ROUND, s: .15, e: .25, seg: 6, ao: .5 }); return B; };

  /* the AI hall: a modular building with one 25 MW hall. Long side along x, near side +z. Groups: hall (stays), hall-shell (roof, near wall and
     one end: opens in light), hall-in (rows of racks). S.open 0..1 is driven by the controller through K.hallOpen. */
  K.hall = function (B, o) {
    o = Object.assign({ L: 120, W: 46, H: 10.5, g: "hall" }, o); const { L, W, H } = o, x = L / 2, z = W / 2, g0 = B.g.name;
    B.group(o.g); B.box(0, 0, 0, L + 5, .5, W + 5, E(Y.slab, { s: .2, p: 5 })); B.quad([-x, .53, z], [x, .53, z], [x, .53, -z], [-x, .53, -z], { m: A.PLAIN, s: .30, e: .4, p: .6 });
    // far wall and far end stay: they carry the light
    B.box(0, .5, -z, L, H, .5, E(Y.white, { s: .24, p: 5, t: Y.steel })); B.box(-x, .5, 0, .5, H, W, E(Y.white, { s: .24, p: 5 }));
    // frame: columns, roof trusses, purlins (always there, so the open building still reads as a building)
    const nb = 12; for (let i = 0; i <= nb; i++) { const cx = -x + L * i / nb; [z, 0].forEach((q) => B.box(cx, .5, q, .36, H - .4, .36, { m: A.PLAIN, s: .4, e: .8 })); B.line([cx, H + .4, -z], [cx, H + .4, z], { w: .22, b: .42 }); B.line([cx, H - 1.1, -z], [cx, H - 1.1, z], { w: .14, b: .26 }); if (B.q) for (let k = 0; k < 10; k++) B.line([cx, k % 2 ? H + .4 : H - 1.1, -z + W * k / 10], [cx, k % 2 ? H - 1.1 : H + .4, -z + W * (k + 1) / 10], { w: .1, b: .24 }); }
    [-1, -.5, 0, .5, 1].forEach((k) => B.line([-x, H + .5, k * z], [x, H + .5, k * z], { w: Math.abs(k) === 1 ? .34 : .16, b: Math.abs(k) === 1 ? .95 : .5 })); B.line([x, .6, z], [x, H + .5, z], { w: .34, b: .95 }); B.line([x, .6, -z], [x, H + .5, -z], { w: .34, b: .9 }); B.line([-x, H + .5, -z], [-x, H + .5, z], { w: .34, b: .9 }); B.line([x, H + .5, -z], [x, H + .5, z], { w: .34, b: .95 });
    B.box(0, .5, z, L, .9, .3, E(Y.white, { s: .3 })); B.box(x, .5, 0, .3, .9, W, E(Y.white, { s: .3 }));
    // inside: rows of racks, cold aisles lit, busways and pipes above, cooling units along the far wall, people
    B.group(o.g + "-in"); const rows = 28, pitch = (L - 8) / rows, rl = W * .36; [-1, 1].forEach((s) => { const cz = s * (rl / 2 + 2.3); for (let i = 0; i < rows; i++) { const cx = -x + 4 + pitch * (i + .5); B.quad([cx + .66, .6, cz + rl / 2], [cx + pitch - .66, .6, cz + rl / 2], [cx + pitch - .66, .6, cz - rl / 2], [cx + .66, .6, cz - rl / 2], { m: A.LED, s: i % 2 ? .16 : .5, e: 0 }); B.box(cx, .55, cz, 1.25, 2.5, rl, { m: A.RACK, s: 1, e: .55, p: 0, ao: .9, t: { m: A.PLAIN, s: .16, e: 1, p: 6 }, l: { s: .8 }, f: { m: A.PLAIN, s: .22, e: 1 }, k: { m: A.PLAIN, s: .2, e: .9 } }); B.box(cx, 1, cz + rl / 2 + .04, .5, 1.6, .05, { m: A.LED, s: .55, e: 0 }); if (B.q) { B.rod([cx, 4.1, cz - rl / 2], [cx, 4.1, cz + rl / 2], .14, E(Y.round, { s: .5 })); B.line([cx + pitch / 2, 5.4, cz - rl / 2], [cx + pitch / 2, 5.4, cz + rl / 2], { w: .22, b: .95 }); } } });
    B.box(0, 4.4, 0, L - 6, .3, 1.6, E(Y.steel, { s: .3, b: 1 })); [-.45, .45].forEach((k) => B.rod([-x + 3, 5.1, k], [x - 3, 5.1, k], .3, E(Y.round, { s: .5, cap: 1 })));
    for (let i = 0; i < 20; i++) B.box(-x + 5 + i * (L - 10) / 19, .55, -z + 1.5, 3.4, 3.2, 1.6, E(Y.white, { s: .34, f: { m: A.LOUVRE, s: .34, p: .3 } })); const r = CXE.rnd(5); for (let i = 0; i < 9; i++) B.at(-x + 8 + r() * (L - 16), .55, r() < .5 ? .6 : -.5, 0, () => K.person(B));
    // the shell that opens: roof with its coolers, near wall, near end with the lit entrance
    B.group(o.g + "-shell"); const nt = 24; for (let i = 0; i < nt; i++) { const a = -x + L * i / nt, b = a + L / nt; B.quad([a, H + .75, z + .2], [b, H + .75, z + .2], [b, H + .75, -z - .2], [a, H + .75, -z - .2], { m: A.PLAIN, s: .15, e: .35, p: 5, su: 0 }); B.quad([a, H - .8, z + .22], [b, H - .8, z + .22], [b, H + 1.5, z + .22], [a, H + 1.5, z + .22], { m: A.PLAIN, s: .34, e: .8, su: 0, two: 1 });
      if (i % 4 === 3) B.quad([a, .5, z + .2], [b, .5, z + .2], [b, H - .8, z + .2], [a, H - .8, z + .2], { m: A.LOUVRE, s: .26, e: .9, p: .3 }); else { B.quad([a, .5, z + .2], [b, .5, z + .2], [b, H - .8, z + .2], [a, H - .8, z + .2], { m: A.CORR, s: .20, e: .9, p: .6 }); B.quad([a + .5, 5.6, z + .25], [b - .5, 5.6, z + .25], [b - .5, 7.6, z + .25], [a + .5, 7.6, z + .25], { m: A.GLOW, s: .95, e: .8, p: 1 }); } }
    const mz = 8; for (let i = 0; i < mz; i++) { const a = z - W * i / mz, b = a - W / mz; B.quad([x + .2, .5, a], [x + .2, .5, b], [x + .2, H + 1.5, b], [x + .2, H + 1.5, a], { m: A.CORR, s: .20, e: .9, p: .6 }); if (i > 1 && i < 6) B.quad([x + .26, .7, a - .4], [x + .26, .7, b + .4], [x + .26, 7.2, b + .4], [x + .26, 7.2, a - .4], { m: A.GLOW, s: .9, e: .9, p: 1.4 }); }
    [-1, 1].forEach((s) => { for (let i = 0; i < 10; i++) B.at(-x + L * (i + .5) / 10, H + .75, s * W * .26, 0, () => K.cooler(B, { L: 9.4, W: 7.6, n: 3, r: 2, leg: .9, h: 1.7 })); }); B.rod([-x + 2, H + 1.5, 0], [x - 2, H + 1.5, 0], .45, E(Y.round, { s: .45, cap: 1, p: 4 })); B.rod([-x + 2, H + 1.5, 1.3], [x - 2, H + 1.5, 1.3], .45, E(Y.round, { s: .45, cap: 1, p: 4 }));
    B.group(g0); return B;
  };
  /* how far the hall stands open: k 0 closed .. 1 open (one end stays roofed, so it still reads as a building). moving: brighter cut edge while it runs */
  K.hallOpen = function (S, k, c, o) { o = Object.assign({ L: 120, keep: .3, g: "hall" }, o); const g = S.groups[o.g + "-shell"]; if (!g || !g.vis) return; if (k <= 0) { g.cut = [0, 0, 0, 1]; g.cutG = 0; return; } const x0 = c + o.L / 2 + 1.5, x1 = c - o.L / 2 + o.L * o.keep; g.cut = [1, 0, 0, x0 + (x1 - x0) * k]; g.cutG = k < 1 ? 1 : .16; };
})();
