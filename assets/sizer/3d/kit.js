/* Site model: the shared equipment, in true metres, each part standing on y = 0 round its own origin (use B.at(x, y, z, turn, () => K.part(B))).
   K = S3D.K. K.P holds the recipes for everything that comes and goes with the size of the site. */
(function () {
  "use strict";
  const S3D = window.S3D, A = S3D.MAT, K = S3D.K = {};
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
    o = Object.assign({ w: 12, h: 11 }, o); const { w, h } = o; [-1, 1].forEach((k) => { B.lattice([k * w / 2, 0, 0], [k * w / 2, h, 0], 1.1, .7, 6, { w: .07, b: .5 }); B.line([k * w / 2, h, 0], [k * w / 2, h + 2.4, 0], { w: .08 }); }); B.lattice([-w / 2, h - .4, 0], [w / 2, h - .4, 0], .8, .8, 9, { w: .07, b: .5 });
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
    if (o.box === 1) { B.box(-2.2, 1.25, 0, 11.4, 2.75, 2.5, E(Y.clad, { s: .3, b: 1, p: .22, t: { m: A.PLAIN, s: .3, p: 1.2 } })); [1, -1].forEach((k) => B.box(-2.2, 1.25, k * 1.26, 11.4, .14, .04, E(Y.white, { s: .6 }))); B.box(-7.95, 1.4, 0, .06, 2.4, 2.2, E(Y.white, { s: .4, p: 1.1 })); } if (o.box === 2) { B.rod([-7.7, 2.3, 0], [3.2, 2.3, 0], 1.15, E(Y.round, { s: .5, cap: 1, p: 2.2 })); B.box(-6.35, .7, 0, 2.9, .62, 1.6, E(Y.steel, { s: .36 })); [1, -1].forEach((k) => { B.box(-6.35, 1.07, k, 3, .1, .5, E(Y.white, { s: .46, b: 1 })); B.box(-1.1, .62, k * 1.02, 6.6, .42, .08, E(Y.steel, { s: .34 })); }); } if (o.box === 3) { B.box(-2.2, 1.25, 0, 11, 2, 2.5, E(Y.clad, { s: .28, b: 1, t: { m: A.GROUND, s: .2, e: .4, p: 0 } })); }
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
    [-1, 1].forEach((k) => { B.box(0, o.h, k * o.w / 2, L, .24, .2, Y.steel); }); const r = S3D.rnd(o.seed || 9); for (let i = 0; i < o.n; i++) { const z = -o.w / 2 + .5 + (o.w - 1) * i / Math.max(1, o.n - 1), q = .12 + r() * .2; B.rod([-L / 2 - .6, o.h + .1 + q, z], [L / 2 + .6, o.h + .1 + q, z], q, E(Y.round, { s: .3 + r() * .25, cap: 1 })); if (i % 2 === 0) B.rod([-L / 2 - .6, o.h * .66 + .15 + q, z + .3], [L / 2 + .6, o.h * .66 + .15 + q, z + .3], q * .8, E(Y.round, { s: .35, cap: 1 })); } return B;
  };
  // flare: guyed stack with a live flame
  K.flare = function (B, h, o) { o = Object.assign({ r: .28, k: 1 }, o); B.box(0, 0, 0, 2, .4, 2, Y.conc); B.rod([0, .4, 0], [0, h, 0], o.r, E(Y.round, { s: .5 })); B.lathe(0, h, 0, [[o.r, 0], [o.r * 1.9, .5], [o.r * 1.9, 1.3]], Y.round); [0, 2.1, 4.2].forEach((a) => B.line([0, h * .86, 0], [Math.cos(a) * h * .45, 0, Math.sin(a) * h * .45], { w: .06, b: .55 })); B.emit({ A: [0, h + 1.2, 0], V: [1.4 * o.k, 5.2 * o.k, .4], J0: .25 * o.k, J1: .9 * o.k, G: 1, life: .75, size: .26 * o.k, n: 260, b: 1, turb: .9 * o.k }); B.light(0, h + 2.2 * o.k, 0, 3.6 * o.k, 1); return B; };
  // conifer, for scale and life at the edges
  K.tree = function (B, h, o) { const r = h * .2; B.rod([0, -.2, 0], [0, h * .2, 0], h * .022, { m: A.ROUND, s: .16, e: 0, seg: 5 }); B.lathe(0, h * .12, 0, [[r, 0], [r * .42, h * .36]], { m: A.ROUND, s: .13, e: .25, seg: 6, ao: .5 }); B.lathe(0, h * .4, 0, [[r * .72, 0], [.02, h * .6]], { m: A.ROUND, s: .15, e: .25, seg: 6, ao: .5 }); return B; };


  // =================================================================================================================== the yard: everything that comes and goes with the size of the site
  /* K.P: one recipe per thing that can stand many times. Each stands on y = 0 round its own middle. Engines: long side along z, gas in at the north end (-z), power out at
     the south end (+z). Modules and halls: long side along x. */
  const P = K.P = {};
  const lamp = (B, x, y, z, r, b) => B.light(x, y, z, r || 1.2, b || .8);
  const person = (B, x, z) => B.at(x, .1, z, 0, () => K.person(B));

  /* ---- a factory-built module with its dry cooler: about 1 MW of IT, 14 x 3.8 m, floor frame at .45 m. It comes in three pieces, so it can open:
     the shell that stays, the south wall that sinks to its sill, the roof with the cooler that lifts off. inside.js puts the equipment in. */
  const ML = K.ML = 14, MW = K.MW = 3.8, MH = K.MH = 3.7, MY = K.MY = .45, MT = K.MT = MY + MH;
  // one long side, facing +z, of five bays: real window openings with a lit room behind them, louvred service doors between
  K.modSide = (B, o) => {
    o = o || {}; const w = ML / 5, z = MW / 2, fr = E(Y.clad2, { p: .35, s: .19 }), y0 = MY + .85, y1 = MT - .72;
    for (let i = 0; i < 5; i++) {
      const a = -ML / 2 + i * w, b = a + w; if (i % 2 === 0) {
        const p = a + .32, q = b - .32; B.quad([a, MY, z], [b, MY, z], [b, y0, z], [a, y0, z], fr); B.quad([a, y1, z], [b, y1, z], [b, MT, z], [a, MT, z], fr); B.quad([a, y0, z], [p, y0, z], [p, y1, z], [a, y1, z], E(fr, { sv: 0 })); B.quad([q, y0, z], [b, y0, z], [b, y1, z], [q, y1, z], E(fr, { sv: 0 }));
        [[p, y0, q, y0 + .001], [p, y1, q, y1 + .001]].forEach((k, j) => B.box((p + q) / 2, j ? y1 - .05 : y0 - .03, z + .03, q - p + .14, .08, .1, E(Y.white, { s: .5 }))); [p, q].forEach((x) => B.box(x, y0, z + .03, .07, y1 - y0, .1, E(Y.white, { s: .5 }))); [1, 2].forEach((k) => B.box(p + (q - p) * k / 3, y0, z + .015, .045, y1 - y0, .05, E(Y.white, { s: .42, e: .5 }))); B.box((p + q) / 2, y0 + (y1 - y0) * .62, z + .015, q - p, .045, .05, E(Y.white, { s: .42, e: .5 }));
        if (!o.open) { const d = o.back ? .5 : 1.25, h = z - d, wall = { m: A.LED, s: .85, e: 0 }; // the room behind the glass
          if (o.back || i === 0) B.quad([p, y0, h], [q, y0, h], [q, y1, h], [p, y1, h], { m: A.GLOW, s: o.back ? .85 : .7, e: .5, p: o.back ? .5 : .8 }); else B.quad([p, y0, h], [q, y0, h], [q, y1 - .35, h], [p, y1 - .35, h], { m: A.RACK, s: 1, e: .5 }), B.quad([p, y0, h + .02], [q, y0, h + .02], [q, y0 + .16, h + .02], [p, y0 + .16, h + .02], { m: A.LED, s: .7, e: 0 }), B.quad([p, y1 - .35, h], [q, y1 - .35, h], [q, y1, h], [p, y1, h], { m: A.LED, s: .62, e: 0 });
          B.quad([p, y0, z], [q, y0, z], [q, y0, h], [p, y0, h], { m: A.LED, s: .66, e: 0 }); B.quad([p, y1, h], [q, y1, h], [q, y1, z], [p, y1, z], { m: A.LED, s: .92, e: 0 }); B.quad([p, y0, z], [p, y0, h], [p, y1, h], [p, y1, z], wall); B.quad([q, y0, h], [q, y0, z], [q, y1, z], [q, y1, h], wall); }
        B.quad([p, y0, z + .01], [q, y0, z + .01], [q, y1, z + .01], [p, y1, z + .01], { m: A.GLASS, s: .10, e: .4 });
      } else { B.quad([a, MY, z], [b, MY, z], [b, MT, z], [a, MT, z], Y.dark); [0, 1].forEach((k) => { const c = a + .26 + k * (w - .52) / 2, d = c + (w - .52) / 2 - .06; B.quad([c, MY + .3, z + .04], [d, MY + .3, z + .04], [d, MT - .45, z + .04], [c, MT - .45, z + .04], E(Y.louvre, { s: .30, p: .16 })); B.box(k ? c + .09 : d - .09, MY + 1.35, z + .07, .05, .42, .06, E(Y.white, { s: .7, e: 0 })); }); }
    }
    B.quad([-ML / 2, MT - .22, z + .06], [ML / 2, MT - .22, z + .06], [ML / 2, MT - .1, z + .06], [-ML / 2, MT - .1, z + .06], { m: A.LED, s: .85, e: 0 }); return B;
  };
  K.modShell = (B) => {
    for (let i = -2; i <= 2; i++) B.box(i * ML * .23, 0, 0, .6, MY - .12, MW - .1, Y.dark); B.box(0, MY - .16, 0, ML, .16, MW, E(Y.steel, { s: .26 })); [-1, 1].forEach((k) => [-1, 1].forEach((j) => { [MY, MT - .18].forEach((y) => B.box(k * (ML / 2 - .09), y, j * (MW / 2 - .07), .2, .18, .16, E(Y.white, { s: .46 }))); B.line([k * ML / 2, MY, j * MW / 2], [k * ML / 2, MT, j * MW / 2], { w: .07, b: .95 }); }));
    B.push().rotY(PI); K.modSide(B, { back: 1 }); B.pop();
    // the two ends: power and gas-tight cable entry in the west, the door with its lit window, steps and rail in the east
    const x = ML / 2, z = MW / 2, end = E(Y.clad2, { p: .35, s: .17, e: .95 }); B.quad([x, MY, z], [x, MY, -z], [x, MT, -z], [x, MT, z], end); B.quad([-x, MY, -z], [-x, MY, z], [-x, MT, z], [-x, MT, -z], end);
    B.box(x + .04, MY + .06, .55, .08, 2.35, 1.12, E(Y.white, { s: .3 })); B.box(x + .09, MY + 1.35, .55, .04, .62, .5, { m: A.LED, s: .95, e: 0 }); B.box(x + .1, MY + 1.02, .12, .05, .06, .2, E(Y.white, { s: .7, e: 0 })); B.box(x + .3, MY + 2.6, .55, .7, .07, 1.4, E(Y.white, { s: .5, b: 1 })); B.light(x + .35, MY + 2.52, .55, 1, .85);
    B.box(x + .75, MY - .1, .55, 1.4, .08, 1.35, E(Y.steel, { s: .4, b: 1 })); B.rail([[x + .1, MY - .02, 1.2], [x + 1.4, MY - .02, 1.2]], { every: 1.3 }); B.rail([[x + .1, MY - .02, -.1], [x + 1.4, MY - .02, -.1]], { every: 1.3 }); [.12, .3].forEach((h, i) => B.box(x + 1.75 - i * .22, h - .06, .55, .26, .06, 1.2, E(Y.steel, { s: .42 }))); B.quad([x + .03, MY + .5, -.5], [x + .03, MY + .5, -1.5], [x + .03, MY + 2.6, -1.5], [x + .03, MY + 2.6, -.5], E(Y.louvre, { s: .28, p: .14 }));
    B.box(-x - .2, MY + .3, .4, .4, 2, 1.7, E(Y.white, { s: .34 })); B.box(-x - .42, MY + 1.6, .4, .03, .3, .5, { m: A.LED, s: .8, e: 0 }); B.box(-x - .05, MY + 2.4, -1.1, .1, .7, .9, E(Y.louvre, { s: .3, p: .12 })); B.box(-x - .2, MY + 2.32, .4, .22, 1.3, .5, E(Y.steel, { s: .36 })); return B;
  };
  K.modRoof = (B) => {
    B.box(0, MT, 0, ML, .06, MW, { m: A.PLAIN, s: .13, e: .95, p: 2, b: 1 }); K.cooler(B.push().move(0, MT + .06, 0), { L: ML * .86, W: MW * .92, n: 5, r: 2, leg: .46 }); B.pop();
    [.5, 1.05].forEach((k) => { B.pipe([[-ML / 2 + .45, MT, z0(k)], [-ML / 2 + .45, MT + .95, z0(k)], [-ML / 2 + 1.1, MT + .95, z0(k)]], .11, { s: .55 }); }); B.box(ML / 2 - .5, MT + .06, 0, .5, .5, 1.4, E(Y.white, { s: .36 })); return B;
  };
  const z0 = (k) => MW / 2 - k;
  P.module = (B) => { B.foot(-7, -1.9, 7, 1.9, 1.7, .55, .03); [1, -1].forEach((k) => { for (let i = 0; i < 5; i += 2) { const a = -7 + i * 2.8 + .3; B.spill(k > 0 ? [a, 2] : [a + 2.2, -2], k > 0 ? [a + 2.2, 2] : [a, -2], [0, k * 3.2], .13, .05); } }); K.modShell(B); K.modSide(B); K.modRoof(B); };

  // ---- engine sets, three sizes of container. The unit decides which (see S3D.yard)
  const cont = (B, o) => {   // drawn with the long side along x (gas end -x), then turned
    const { L, W, H, spare, open, rad, stack } = o, y = .3, z = W / 2, n = Math.max(2, Math.round(L / 3.1)), w = L / n, x0 = -L / 2;
    B.foot(-L / 2, -z, L / 2, z, 1.3, .55, .11); B.box(0, 0, 0, L + .5, y, W + .5, Y.conc);
    B.box(0, y, 0, L, H, W, { m: A.CORR, s: spare ? .17 : .23, e: .95, p: .36, t: { m: A.PLAIN, s: .17, p: 2.4 }, f: null, k: null });
    const side = (k, op) => { B.push(); if (k < 0) B.rotY(PI); for (let i = 0; i < n; i++) {
      const a = x0 + i * w; if (op && i > 0) continue; B.quad([a, y, z], [a + w, y, z], [a + w, y + H, z], [a, y + H, z], E(Y.clad, { s: spare ? .19 : .25, p: .36 }));
      if (i % 2) { B.box(a + w / 2, y + .18, z + .03, w * .74, H * .74, .07, E(Y.white, { s: .25 })); B.box(a + w * .74, y + 1.05, z + .08, .1, .34, .06, E(Y.white, { s: .6 })); B.quad([a + w * .24, y + H * .46, z + .075], [a + w * .56, y + H * .46, z + .075], [a + w * .56, y + H * .66, z + .075], [a + w * .24, y + H * .66, z + .075], { m: A.GLOW, s: spare ? .16 : .8, e: .9, p: .5 }); }
      else B.quad([a + .25, y + .3, z + .03], [a + w - .25, y + .3, z + .03], [a + w - .25, y + H - .55, z + .03], [a + .25, y + H - .55, z + .03], E(Y.louvre, { s: spare ? .2 : .3, p: .22 })); } B.pop(); };
    side(1, 0); side(-1, open);
    if (open) { const a = x0, b = x0 + (n - 1) * w; B.quad([a, y + .03, z - .1], [b, y + .03, z - .1], [b, y + .03, -z], [a, y + .03, -z], { m: A.PLAIN, s: .42, e: .5, p: 1 }); B.quad([b, y, z - .1], [a, y, z - .1], [a, y + H, z - .1], [b, y + H, z - .1], { m: A.PLAIN, s: .62, e: .4, p: 1 }); B.box(b, y, 0, .08, H, W - .1, { m: A.PLAIN, s: .5, e: .5 }); B.at((a + b) / 2 - .2, y, .05, 0, () => B.push().scale(Math.min(1.25, (b - a) / 8.4)) && K.motor(B) && B.pop()); for (let i = 0; i < n - 1; i++) { lamp(B, a + w * (i + .5), y + H - .25, -z + .35, 1.3, .8); } [a, b].forEach((q) => B.line([q, y, -z], [q, y + H, -z], { w: .12, b: .95 })); B.line([a, y + H, -z], [b, y + H, -z], { w: .12, b: .95 }); B.spill([a, -z - .3], [b, -z - .3], [0, -4], .16, .13); }
    if (!spare && !open) B.quad([L / 2, y + H - .17, -z - .05], [-L / 2, y + H - .17, -z - .05], [-L / 2, y + H - .08, -z - .05], [L / 2, y + H - .08, -z - .05], { m: A.LED, s: .8, e: 0 }); if (!spare) B.quad([-L / 2, y + H - .17, z + .05], [L / 2, y + H - .17, z + .05], [L / 2, y + H - .08, z + .05], [-L / 2, y + H - .08, z + .05], { m: A.LED, s: .8, e: 0 });
    // roof: radiator bank at the power end, silencer, stack with ladder and rain cap, rail
    B.at(L / 2 - rad.L / 2 - .35, y + H, 0, 0, () => K.cooler(B, { L: rad.L, W: W * .94, n: rad.n, r: rad.r, leg: .22, h: rad.h }));
    const q = L - rad.L - 1.6, r = W * .19, sx = -L / 2 + .9; B.rod([sx + .2, y + H + r + .35, 0], [sx + q, y + H + r + .35, 0], r, E(Y.round, { s: spare ? .34 : .46, cap: 1, p: 1.2 })); [.2, .75].forEach((k) => B.box(sx + q * k, y + H, 0, .2, .5, r * 1.8, Y.dark));
    B.rod([sx, y + H + .3, 0], [sx, stack, 0], r * .55, E(Y.round, { s: .5 })); B.lathe(sx, stack, 0, [[r * .55, 0], [r * .8, .08], [r * .8, .32]], Y.round); B.line([sx + r * .7, y + H, .16], [sx + r * .7, stack - .2, .16], { w: .05, b: .7 }); B.line([sx + r * .7, y + H, -.16], [sx + r * .7, stack - .2, -.16], { w: .05, b: .7 }); if (!spare) lamp(B, sx, stack + .5, 0, .8, .4);
    // gas train at the gas end, breaker cabinet and cable drop at the other, access step
    B.pipe([[-L / 2 - 1.9, .75, z * .45], [-L / 2 - .05, .75, z * .45]], .12, { s: .55, flange: .5 }); B.box(-L / 2 - .85, .1, z * .45, .45, 1.2, .45, E(Y.white, { s: .5 })); B.rod([-L / 2 - .85, 1.3, z * .45], [-L / 2 - .85, 1.7, z * .45], .2, E(Y.round, { cap: 1 }));
    B.box(L / 2 + .45, .1, 0, .7, 1.9, W * .5, E(Y.white, { s: .42 })); B.box(L / 2 + .82, 1.15, 0, .04, .25, .3, { m: A.LED, s: spare ? .25 : .9, e: 0 }); B.box(x0 + w * 1.5, 0, z + .5, 1.2, .28, .8, Y.steel);
    if (!spare) B.emit({ A: [sx, stack + .4, 0], V: [.5, 3, .1], J0: .15, J1: 1.3, life: 2.3, size: .1, n: 46, b: .2, turb: .45 });
  };
  const turned = (fn) => (B) => { B.push().rotY(-PI / 2); fn(B); B.pop(); };
  const SIZES = { s: { L: 6.1, W: 2.5, H: 2.75, stack: 5.6, rad: { L: 2.1, n: 1, r: 1, h: .75 } }, m: { L: 12.4, W: 3.2, H: 3.4, stack: 9, rad: { L: 4.6, n: 2, r: 1, h: 1.15 } }, l: { L: 16, W: 4.4, H: 4.6, stack: 12.5, rad: { L: 6.6, n: 3, r: 2, h: 1.5 } } };
  Object.keys(SIZES).forEach((k) => { const S = SIZES[k]; P["eng-" + k] = turned((B) => cont(B, S)); P["eng-" + k + "-open"] = turned((B) => cont(B, E(S, { open: 1 }))); P["eng-" + k + "-spare"] = turned((B) => cont(B, E(S, { spare: 1 }))); });

  // ---- one bay of an engine house for the large engines, w wide (x), D deep (z, front at +z), with its own roof units and stack. Bays stand side by side; ends close the row
  const bay = (B, w, D, H, o) => {
    const x = w / 2, z = D / 2, sp = o.spare; B.quad([-x, .3, z], [x, .3, z], [x, H, z], [-x, H, z], { m: A.CORR, s: .21, e: .5, p: .6 }); B.quad([x, .3, -z], [-x, .3, -z], [-x, H, -z], [x, H, -z], { m: A.CORR, s: .2, e: .5, p: .6 }); B.box(0, 0, 0, w, .3, D + 2, E(Y.slab, { s: .2, p: 5, l: null, r: null })); B.quad([-x, H, z + .15], [x, H, z + .15], [x, H, -z - .15], [-x, H, -z - .15], { m: A.PLAIN, s: .16, e: .4, p: 3, su: 0 }); B.box(0, H - .1, z + .1, w, .75, .3, E(Y.white, { s: .42, l: null, r: null })); B.box(0, H - .1, -z - .1, w, .75, .3, E(Y.white, { s: .36, l: null, r: null })); B.box(-x, .3, z + .14, .42, H, .4, E(Y.white, { s: .38 }));
    // front: a tall lit bay window over a service door, louvred intake, lamp
    B.box(0, .4, z + .06, w * .62, 4.4, .1, sp ? E(Y.louvre, { s: .3, p: .3 }) : E(Y.steel, { s: .34 })); if (!sp) B.quad([-w * .28, .6, z + .13], [w * .28, .6, z + .13], [w * .28, 4.6, z + .13], [-w * .28, 4.6, z + .13], { m: A.GLOW, s: .95, e: .95, p: 1.05 }); B.box(0, 4.9, z + .7, w * .7, .14, 1.4, E(Y.white, { s: .45, b: 1 })); lamp(B, 0, 5.4, z + .5, 1.7, sp ? .4 : .95);
    B.quad([-w * .36, H - 3.1, z + .06], [w * .36, H - 3.1, z + .06], [w * .36, H - .9, z + .06], [-w * .36, H - .9, z + .06], sp ? E(Y.louvre, { s: .24, p: .3 }) : { m: A.GLOW, s: .75, e: .9, p: 1.2 }); if (!sp) B.spill([-w * .3, z + 1], [w * .3, z + 1], [0, 7.5], .16, .16);
    // roof: intake housing, radiator field, silencer and stack behind the house
    B.box(0, H, z - 3, w * .74, 2.2, 3, E(Y.louvre, { s: .3, p: .26, t: Y.dark })); B.at(0, H, -2.2, PI / 2, () => K.cooler(B, { L: D * .46, W: w * .82, n: 3, r: 2, leg: .7, h: 1.25 }));
    const r = w * .15, bz = -z - r - 1.4; B.rod([0, H - 1.6, -z], [0, H - 1.6, bz], r * .55, E(Y.round, { s: .5 })); B.cyl(0, 0, bz, r + .5, .6, Y.conc); B.rod([0, 1, bz], [0, H - .4, bz], r, E(Y.round, { s: .44, cap: 1, p: 1.6 })); B.lathe(0, H - .4, bz, [[r, 0], [r * .5, 1.1], [r * .46, 13], [r * .62, 13.1], [r * .62, 13.8]], E(Y.round, { s: .52 })); B.ladder([r * .56, H + 1, bz], 12, { axis: "z" }); { const q = [], n = 10; for (let i = 0; i <= n; i++) q.push([cos(i / n * 2 * PI) * (r + .5), H + 9, bz + sin(i / n * 2 * PI) * (r + .5)]); B.ring(0, H + 9, bz, r * .5, r + .6, { s: .45, e: .7, two: 1 }); B.rail(q, { every: 1.3, h: 1 }); }
    if (!sp) { lamp(B, 0, H + 14.6, bz, 1.6, .9); B.emit({ A: [-.2, H + 13.8, bz], B: [.2, H + 13.8, bz], V: [.7, 2.6, .2], W: [.5, .1, .2], J0: .4, J1: 3.2, life: 4.6, size: .15, n: 110, b: .2, turb: 1.4 }); }
  };
  const cos = Math.cos, sin = Math.sin;
  const HOUSES = { x: { w: 8.6, D: 24, H: 10 }, y: { w: 10.4, D: 28, H: 12 } };   // x: 10 MW units, y: 18 MW units
  Object.keys(HOUSES).forEach((k) => {
    const S = HOUSES[k], c = -S.D / 2; P["bay-" + k] = (B) => B.at(0, 0, c, 0, () => bay(B, S.w, S.D, S.H, {})); P["bay-" + k + "-spare"] = (B) => B.at(0, 0, c, 0, () => bay(B, S.w, S.D, S.H, { spare: 1 }));
    // the two ends; the east one has the big lit door the engines come in through
    const end = (B, s) => { const z = S.D / 2, H = S.H; B.push(); if (s < 0) B.rotY(PI); B.quad([0, .3, z], [0, .3, -z], [0, H, -z], [0, H, z], { m: A.CORR, s: .22, e: .9, p: .6 }); B.box(.05, H - .1, 0, .3, .75, S.D + .5, E(Y.white, { s: .42 })); [z, -z].forEach((q) => B.box(.08, .3, q, .42, H, .42, E(Y.white, { s: .4 })));
      if (s > 0) { B.box(.1, .3, 0, .2, 6.8, 7, E(Y.steel, { s: .4 })); B.quad([.24, .5, 3.1], [.24, .5, -3.1], [.24, 6.8, -3.1], [.24, 6.8, 3.1], { m: A.GLOW, s: .9, e: .95, p: 1.5 }); lamp(B, .8, 8, 0, 2, .95); B.spill([1, 3.1], [1, -3.1], [7, 0], .16, .16); } [z * .62, -z * .62].forEach((q) => B.quad([.06, 1.6, q + 1.8], [.06, 1.6, q - 1.8], [.06, 5.6, q - 1.8], [.06, 5.6, q + 1.8], { m: A.GLOW, s: .75, e: .95, p: .9 })); B.foot(0, -z, .1, z, 2.4, .5, .12); B.pop(); };
    P["end-" + k + "-e"] = (B) => B.at(0, 0, c, 0, () => end(B, 1)); P["end-" + k + "-w"] = (B) => B.at(0, 0, c, 0, () => end(B, -1));
  });

  // ---- battery: one long cabinet block with its own cooling fans, 8.8 x 1.7 x 2.8 m, long side along z
  P.battery = (B) => {
    const L = 8.8, W = 1.7, H = 2.55, y = .3; B.foot(-W / 2, -L / 2, W / 2, L / 2, 1.1, .5, .11); B.box(0, 0, 0, W + .5, y, L + .5, Y.conc); B.box(0, y, 0, W, H, L, { m: A.PLAIN, s: .5, e: .95, p: 0, t: { s: .42, p: 1.1 } });
    [1, -1].forEach((k) => { for (let i = 0; i < 8; i++) { const z = -L / 2 + 1.1 * i + .55; B.push().move(k * (W / 2), 0, z).rotY(k > 0 ? PI / 2 : -PI / 2); B.quad([-.5, y + .12, .02], [.5, y + .12, .02], [.5, y + H - .5, .02], [-.5, y + H - .5, .02], { m: A.PLAIN, s: .56, e: .9 }); B.quad([-.42, y + .22, .03], [.42, y + .22, .03], [.42, y + .75, .03], [-.42, y + .75, .03], E(Y.louvre, { s: .32, p: .1 })); B.box(.36, y + 1.25, .05, .05, .3, .05, { m: A.PLAIN, s: .8, e: 0 }); B.box(0, y + H - .32, .03, .5, .07, .02, { m: A.LED, s: i % 3 ? .55 : .95, e: 0 }); B.pop(); } });
    for (let i = 0; i < 8; i++) B.fan(0, y + H, -L / 2 + 1.1 * i + .55, .4); B.box(0, y, L / 2 + .16, 1.2, 1.9, .3, E(Y.white, { s: .4 })); lamp(B, 0, 2.5, L / 2 + .4, .9, .8);
  };
  P.xfmr = (B) => { B.foot(-3.1, -2.2, 3.1, 2.2, 1.4, .5, .11); K.transformer(B); [-3.6, 3.6].forEach((x) => B.box(x, 0, 0, .32, 4.4, 5, E(Y.conc, { s: .4, e: .9 }))); B.box(0, 0, 2.6, 7.4, .5, .25, Y.conc); lamp(B, -3.6, 4.8, 2.3, 1.1, .8); };
  P.swgr = (B) => { B.foot(-5, -1.8, 5, 1.8, 1.4, .5, .11); K.house(B, { L: 10, W: 3.6, lit: .9 }); B.at(5.3, 0, .6, 0, () => B.box(.5, 0, 0, 1, .4, 1.2, Y.steel)); lamp(B, 5.3, 3.2, .6, 1.2, .9); B.spill([-1, 1.9], [1, 1.9], [0, 4], .14, .12); };
  P.crew = (B) => { B.foot(-9, -3, 9, 3, 1.6, .5, .11); B.box(0, 0, 0, 18.6, .35, 6.6, Y.conc); B.box(0, .35, 0, 18, 3.6, 6, E(Y.clad, { s: .26, t: E(Y.roof, { p: 3 }) })); [1, -1].forEach((k) => { B.push(); if (k < 0) B.rotY(PI); for (let i = 0; i < 6; i++) { const x = -7.5 + i * 3; if (i === 2 && k > 0) { B.box(x, .35, 3.03, 1.7, 2.5, .08, { m: A.GLOW, s: .95, e: .95, p: .85 }); B.box(x, 3, 3.7, 2.8, .12, 1.5, E(Y.white, { s: .5, b: 1 })); lamp(B, x, 3.4, 3.4, 1.3, .9); } else B.box(x, 1.35, 3.03, 2.2, 1.5, .08, { m: A.GLOW, s: .88, e: .9, p: .75 }); } B.spill([-8.4, 3.2], [8.4, 3.2], [0, 5], .13, .13); B.pop(); }); B.box(0, 3.95, 0, 18.4, .3, 6.4, E(Y.white, { s: .4, t: null })); [-5, 3].forEach((x) => B.at(x, 3.95, -.6, 0, () => K.cooler(B, { L: 2.6, W: 1.6, n: 1, r: 1, leg: .25, h: .8 }))); B.line([7.6, 3.95, -1.6], [7.6, 9.4, -1.6], { w: .12, b: .85 }); lamp(B, 7.6, 9.5, -1.6, 1.2, .9); };
  P.gantry = (B) => K.gantry(B, { w: 13, h: 11 });
  P.bay = (B) => { K.bay(B); };
  P.pole = (B) => { K.pole(B, 9); B.glow(0, 0, 9, .13, .12); };
  P.pole1 = (B) => K.pole(B, 8, { one: 1 });
  P.person = (B) => K.person(B);
  P.pickup = (B) => { B.foot(-2.6, -.95, 2.6, .95, .6, .5, .04); K.pickup(B); };
  P.truck = (B) => { B.foot(-8, -1.2, 7.4, 1.2, .8, .5, .04); K.truck(B, { box: 1 }); };

  // ---- a data hall is made of slices 18 m long (x) and 46 m deep (z): each holds up to four blocks of about 1 MW, two rows of two. Coolers stand on the roof, one per block
  const HW = K.HW = 46, HL = K.HL = 18, HH = K.HH = 10.5;
  P.hall = (B) => {
    const x = HL / 2, z = HW / 2, n = 6, w = HL / n; B.box(0, 0, 0, HL, .5, HW + 5, E(Y.slab, { s: .2, p: 5, l: null, r: null })); [1, -1].forEach((k) => B.foot(-x, k > 0 ? z : -z - .1, x, k > 0 ? z + .1 : -z, 2.2, .45, .54));
    B.quad([-x, HH + .55, z + .2], [x, HH + .55, z + .2], [x, HH + .55, -z - .2], [-x, HH + .55, -z - .2], { m: A.PLAIN, s: .16, e: .35, p: 6, su: 0 });
    [1, -1].forEach((k) => { B.push(); if (k < 0) B.rotY(PI); for (let i = 0; i < n; i++) { const a = -x + i * w, b = a + w; B.quad([a, HH - .9, z + .22], [b, HH - .9, z + .22], [b, HH + 1.3, z + .22], [a, HH + 1.3, z + .22], { m: A.PLAIN, s: .36, e: .8, su: 0, two: 1 });
      if (i === 5) { B.quad([a, .5, z + .2], [b, .5, z + .2], [b, HH - .9, z + .2], [a, HH - .9, z + .2], { m: A.LOUVRE, s: .27, e: .9, p: .3 }); } else { B.quad([a, .5, z + .2], [b, .5, z + .2], [b, HH - .9, z + .2], [a, HH - .9, z + .2], { m: A.CORR, s: .20, e: .85, p: .5 }); B.quad([a + .4, 5.4, z + .25], [b - .4, 5.4, z + .25], [b - .4, 7.6, z + .25], [a + .4, 7.6, z + .25], { m: A.GLOW, s: .95, e: .8, p: .9 }); }
      if (i === 2) { B.box(a + w / 2, .5, z + .26, 1.3, 2.5, .1, E(Y.white, { s: .3 })); B.box(a + w / 2, 3.2, z + .7, 1.9, .1, 1, E(Y.white, { s: .5, b: 1 })); lamp(B, a + w / 2, 3.6, z + .6, 1.3, .9); } } B.quad([-x, HH + 1.02, z + .3], [x, HH + 1.02, z + .3], [x, HH + 1.14, z + .3], [-x, HH + 1.14, z + .3], { m: A.LED, s: .8, e: 0 }); B.spill([-x + .5, z + 2.6], [x - 3.4, z + 2.6], [0, 9], .13, .12); B.pop(); });
    [-.6, .7].forEach((q) => B.rod([-x, HH + 1.35, q], [x, HH + 1.35, q], .42, E(Y.round, { s: .45, p: 4 }))); for (let i = 0; i < 3; i++) B.box(-x + 3 + i * 6, HH + .55, .05, .3, .5, 2.4, Y.dark);
  };
  P["hall-e"] = (B) => { const z = HW / 2, m = 8; B.box(1.1, 0, 0, 2.2, .5, HW + 5, E(Y.slab, { s: .2, p: 5, l: null })); for (let i = 0; i < m; i++) { const a = z - HW * i / m, b = a - HW / m; B.quad([.2, .5, a], [.2, .5, b], [.2, HH + 1.3, b], [.2, HH + 1.3, a], { m: A.CORR, s: .21, e: .9, p: .5 }); if (i > 1 && i < 6) B.quad([.26, .7, a - .4], [.26, .7, b + .4], [.26, 7.2, b + .4], [.26, 7.2, a - .4], { m: A.GLOW, s: .9, e: .9, p: 1.4 }); } B.box(1.6, 7.6, 0, 3, .3, HW * .52, E(Y.white, { s: .5, b: 1 })); [-9, 0, 9].forEach((q) => lamp(B, 2.6, 7.4, q, 1.6, .9)); B.foot(.1, -z, .2, z, 2.4, .5, .54); B.spill([2.4, 11], [2.4, -11], [9, 0], .15, .12); };
  P["hall-w"] = (B) => { const z = HW / 2, m = 8; B.box(-1.1, 0, 0, 2.2, .5, HW + 5, E(Y.slab, { s: .2, p: 5, r: null })); for (let i = 0; i < m; i++) { const a = -z + HW * i / m, b = a + HW / m; B.quad([-.2, .5, a], [-.2, .5, b], [-.2, HH + 1.3, b], [-.2, HH + 1.3, a], { m: A.CORR, s: .2, e: .9, p: .5 }); if (i === 2 || i === 5) B.quad([-.26, 1, a + .7], [-.26, 1, b - .7], [-.26, 6, b - .7], [-.26, 6, a + .7], E(Y.louvre, { s: .3 })); } B.foot(-.2, -z, -.1, z, 2.4, .5, .54); };
  P["hall-cool"] = (B) => K.cooler(B, { L: 13.6, W: 8.2, n: 4, r: 2, leg: .9, h: 1.7 });

  // ---- the frame that stays when a hall is opened, and the open-top block of racks inside it
  P["hall-frame"] = (B) => { const x = HL / 2, z = HW / 2; B.box(0, 0, 0, HL, .5, HW + 5, E(Y.slab, { s: .2, p: 5, l: null, r: null })); B.quad([-x, .52, z], [x, .52, z], [x, .52, -z], [-x, .52, -z], { m: A.PLAIN, s: .24, e: .3, p: .6 }); [-x, 0].forEach((q) => { B.box(q, .5, -z + .3, .34, HH - .4, .34, { m: A.PLAIN, s: .42, e: .8 }); B.line([q, .5, z], [q, HH, z], { w: .06, b: .32 }); }); [-x, 0].forEach((q) => { B.line([q, HH, -z], [q, HH, z], { w: .2, b: .5 }); B.line([q, HH - 1.4, -z], [q, HH - 1.4, z], { w: .13, b: .3 }); if (B.q) for (let k = 0; k < 10; k++) B.line([q, k % 2 ? HH : HH - 1.4, -z + HW * k / 10], [q, k % 2 ? HH - 1.4 : HH, -z + HW * (k + 1) / 10], { w: .09, b: .28 }); }); [-1, -.5, 0, .5, 1].forEach((k) => B.line([-x, HH, k * z], [x, HH, k * z], { w: Math.abs(k) === 1 ? .32 : .15, b: Math.abs(k) === 1 ? .95 : .5 })); B.box(0, .5, z, HL, 1, .3, E(Y.white, { s: .3, l: null, r: null })); B.box(0, .5, -z, HL, HH, .4, E(Y.white, { s: .22, p: 6, l: null, r: null })); };
})();
