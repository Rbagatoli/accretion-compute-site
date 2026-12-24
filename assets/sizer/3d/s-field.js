/* Site model, energy source: Oil and gas field. Beam pumping units at work (true four-bar linkage: crank, pitman, walking beam, bridle, rod), their gas goes
   through separators, scrubber and dehydration to the yard. Behind: tank battery, water pond, flare, a second group of wells and a 43 m drilling mast.
   True metres, y 0 = the ground of the site. The yard itself (engines, batteries, modules) is laid out by yard.js. */
(function () {
  "use strict";
  const S3D = window.S3D, A = S3D.MAT, K = S3D.K, Y = K.Y, E = (a, b) => Object.assign({}, a, b), PI = Math.PI, cos = Math.cos, sin = Math.sin;
  // ---------------------------------------------------------------- the pumping unit, seen along z: beam bearing S, crank shaft O, crank R0, pitman P0, rear arm C0, front arm A0
  const U = { S: [0, 7], O: [-3.9, 2.6], R: 1.1, P: 4.41, C: 3.6, A: 4.6, top: .47, bot: -.40, bar: 3.72 };
  const link = (f) => {
    const qx = U.O[0] + U.R * cos(f), qy = U.O[1] + U.R * sin(f), dx = qx - U.S[0], dy = qy - U.S[1], d = Math.hypot(dx, dy), b = Math.atan2(dy, dx) + 2 * PI, g = Math.acos((U.C * U.C + d * d - U.P * U.P) / (2 * U.C * d)), a = b - g;
    return { q: [qx, qy], th: a - PI, p: Math.atan2(U.S[1] + U.C * sin(a) - qy, U.S[0] + U.C * cos(a) - qx) - PI / 2 };
  };
  // a face that always looks away from the point c
  const out = (B, a, b, c, d, m, o) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) + n[2] * (a[2] - m[2]) >= 0 ? B.quad(a, b, c, d, o) : B.quad(b, a, d, c, o); };
  // a straight steel member between two points, w wide, h deep
  const bar = (B, a, b, w, h, o) => {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(d[0], d[1], d[2]); d = d.map((v) => v / l); let s = Math.hypot(d[0], d[2]) < .05 ? [0, 0, 1] : [-d[2], 0, d[0]]; const q = Math.hypot(s[0], s[1], s[2]); s = s.map((v) => v / q); const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const P = (p, i, j) => p.map((v, k) => v + s[k] * i * w / 2 + t[k] * j * h / 2), m = a.map((v, k) => (v + b[k]) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const u = c[i], v = c[(i + 1) % 4]; out(B, P(a, u[0], u[1]), P(b, u[0], u[1]), P(b, v[0], v[1]), P(a, v[0], v[1]), m, o); }
    return B;
  };
  // a flat convex shape in x,y cut out of plate from z0 to z1
  const plate = (B, p, z0, z1, o) => {
    const n = p.length, c = [0, 0]; p.forEach((q) => { c[0] += q[0] / n; c[1] += q[1] / n; }); const m = [c[0], c[1], (z0 + z1) / 2], f = E(o, { su: 0, sv: 0, e: 0 });
    [z0, z1].forEach((z) => { for (let i = 1; i < n - 1; i += 2) { const k = Math.min(n - 1, i + 2); out(B, [p[0][0], p[0][1], z], [p[i][0], p[i][1], z], [p[i + 1][0], p[i + 1][1], z], [p[k][0], p[k][1], z], m, f); } if (B.q) B.poly(p.map((q) => [q[0], q[1], z]), { w: .035, b: .8, closed: 1 }); });
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; out(B, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], m, E(o, { e: .7, su: 0 })); } return B;
  };
  const wheel = (B, x, y, z, r) => B.lathe(x, y, z, [[r, 0], [r, .05], [r * .7, .05]], { m: A.ROUND, s: .6, e: 0, seg: 8, ao: 1 });
  const valve = (B, x, y, z, r) => { B.rod([x, y, z - r * 2.2], [x, y, z + r * 2.2], r * 1.5, E(Y.round, { s: .5, cap: 1 })); B.rod([x, y, z], [x, y + r * 5, z], r * .5, Y.round); wheel(B, x, y + r * 5, z, r * 2.1); };

  // what stands still at one pumping unit
  const jack = (B) => {
    const st = { m: A.PLAIN, s: .42, e: .85, p: 0 }, dk = E(st, { s: .26 });
    B.box(-2.8, 0, 0, 12.6, .28, 3, E(Y.conc, { s: .22 })); [.62, -.62].forEach((z) => { B.box(-2.9, .28, z, 11.4, .42, .22, st); }); for (let i = 0; i < 7; i++) B.box(-8.2 + i * 1.75, .3, 0, .2, .3, 1.1, dk);
    // samson post: two raking front legs, two back legs, cross ties, bearing cap
    [1, -1].forEach((k) => { bar(B, [1.7, .7, k * 1.15], [.12, 6.55, k * .26], .24, .3, st); bar(B, [-1.75, .7, k * .62], [-.15, 6.5, k * .22], .2, .26, st); B.box(1.7, .28, k * 1.15, .6, .42, .5, st); bar(B, [1.2, 2.5, k * .95], [-1.25, 2.5, k * .53], .1, .14, st); bar(B, [.7, 4.5, k * .6], [-.7, 4.5, k * .4], .1, .14, st); });
    [[1.16, 2.5, .93], [.67, 4.4, .6]].forEach((p) => bar(B, [p[0], p[1], p[2]], [p[0], p[1], -p[2]], .12, .16, st)); bar(B, [1.7, .85, 1.1], [1.16, 2.5, -.93], .08, .1, st); bar(B, [1.7, .85, -1.1], [1.16, 2.5, .93], .08, .1, st);
    B.box(0, 6.5, 0, .9, .16, .9, st); [.34, -.34].forEach((z) => B.box(0, 6.62, z, .44, .5, .16, st)); B.rod([0, 7, -.46], [0, 7, .46], .16, E(Y.round, { s: .55, cap: 1 }));
    // ladder up the front legs, small platform
    const L0 = [1.92, .7], L1 = [.4, 6.4]; [.22, -.22].forEach((z) => B.line([L0[0], L0[1], z], [L1[0], L1[1], z], { w: .05, b: .8 })); if (B.q) for (let i = 1; i < 17; i++) { const t = i / 17, x = L0[0] + (L1[0] - L0[0]) * t, y = L0[1] + (L1[1] - L0[1]) * t; B.line([x, y, -.22], [x, y, .22], { w: .035, b: .7 }); }
    // gear reducer on its tall base, belt guard, electric motor
    bar(B, [-4.65, .7, 0], [-4.35, 1.95, 0], 1, .5, dk); bar(B, [-3.1, .7, 0], [-3.4, 1.95, 0], 1, .5, dk); B.box(-3.9, .7, 0, .9, 1.25, .84, dk); plate(B, [[-4.95, 1.95], [-2.95, 1.95], [-2.95, 2.8], [-3.35, 3.35], [-4.4, 3.35], [-4.95, 2.8]], -.5, .5, E(st, { s: .36 })); B.rod([-3.9, 2.6, -.8], [-3.9, 2.6, .8], .3, E(Y.round, { s: .5 })); B.box(-3.9, 3.35, 0, .5, .16, .4, dk);
    const g = [[-7.6, .95], [-7.1, .62], [-4.5, 1.95], [-4.15, 2.45], [-4.4, 2.95], [-4.9, 3.05], [-7.5, 1.55]]; plate(B, g, .56, .8, E(st, { s: .5 })); B.box(-7.2, .7, 0, 1.5, .14, 1.2, dk); B.rod([-7.2, 1.24, -.62], [-7.2, 1.24, .42], .38, E(Y.round, { s: .48, cap: 1, p: .7 })); B.box(-7.2, 1.55, -.2, .4, .3, .4, dk);
    // guard fence round the moving side, control panel with its lamp
    const f = [[-1.9, .28, 2.15], [-8.9, .28, 2.15], [-8.9, .28, -2.15], [-1.9, .28, -2.15]]; K.fence(B, f, { h: 1.25, every: 1.75 }); for (let i = 0; i < 3; i++) B.line([f[i][0], 1.53, f[i][2]], [f[i + 1][0], 1.53, f[i + 1][2]], { w: .07, b: .8 });
    [-.3, .3].forEach((k) => B.line([-10.1, 0, k], [-10.1, 1.9, k], { w: .1, b: .7 })); B.box(-10.1, .9, 0, .4, 1.2, 1, Y.white); B.light(-9.85, 2.25, 0, 1.2, .8);
    // wellhead: casing head, tubing head, tee, stuffing box; two wing valves, flow line
    const w = U.A; B.cyl(w, 0, 0, 1.1, .16, Y.conc); B.lathe(w, .1, 0, [[.36, 0], [.36, .12], [.25, .12], [.25, .42], [.4, .42], [.4, .56], [.22, .56], [.22, .86], [.34, .86], [.34, .98], [.17, .98], [.17, 1.35], [.24, 1.35], [.24, 1.45], [.12, 1.45], [.12, 1.85], [.04, 1.95]], E(Y.round, { s: .55, seg: B.q ? 10 : 7, flat: 1 }));
    valve(B, w, .45, .8, .1); valve(B, w, .45, -.8, .1); B.rod([w, 1.25, 0], [w + 1, 1.25, 0], .09, E(Y.round, { s: .55 })); B.at(w + 1.1, 0, 0, PI / 2, () => valve(B, 0, 1.25, 0, .1));
    B.pipe([[w + 1.3, 1.25, 0], [w + 2, 1.25, 0], [w + 2, .5, 0], [10.6, .5, 0]], .1, { s: .55, post: .1, every: 2.6 });
  };
  // the four moving parts of a unit
  const jackParts = (B) => {
    const st = { m: A.PLAIN, s: .56, e: .95, p: 0 };
    B.part("beam", () => {
      const x0 = -4.05, x1 = 3.55, m = (x0 + x1) / 2, l = x1 - x0; B.box(m, .16, 0, l, .1, .46, E(st, { b: 1 })); B.box(m, .84, 0, l, .1, .46, E(st, { b: 1 })); B.box(m, .26, 0, l, .58, .12, E(st, { s: .42, t: null, ao: .8 })); for (let i = 0; i < 6; i++) B.box(-3.5 + i * 1.3, .26, 0, .06, .58, .4, E(st, { t: null, ao: .9 }));
      B.box(0, -.12, 0, .9, .28, .5, st); B.box(-U.C, -.14, 0, .6, .3, .42, st);
      // horsehead: the front face is an arc round the beam bearing, so the rod always hangs true
      const n = B.q ? 12 : 8, F = [], G = []; for (let i = 0; i <= n; i++) { const t = i / n, a = U.bot + (U.top - U.bot) * t; F.push([cos(a) * (U.A - .05), sin(a) * (U.A - .05)]); const k = Math.pow(Math.abs(t * 2 - 1.12), 1.6), gx = 3.42 + k * .62; G.push([gx, sin(a) * U.A * (.97) + (t > .9 ? -.03 : 0)]); }
      const W = .3, c = [3.9, .2, 0]; for (let i = 0; i < n; i++) { const a = F[i], b = F[i + 1], p = G[i], q = G[i + 1]; [W, -W].forEach((z) => out(B, [p[0], p[1], z], [a[0], a[1], z], [b[0], b[1], z], [q[0], q[1], z], [3.95, (a[1] + b[1]) / 2, 0], E(st, { su: 0, sv: 0, e: 0, s: .5 }))); out(B, [a[0], a[1], W], [a[0], a[1], -W], [b[0], b[1], -W], [b[0], b[1], W], [0, 0, 0], E(st, { sv: 0, s: .95 })); out(B, [p[0], p[1], W], [p[0], p[1], -W], [q[0], q[1], -W], [q[0], q[1], W], [4.4, (p[1] + q[1]) / 2, 0], E(st, { sv: 0, s: .4 })); }
      [[F[0], G[0]], [F[n], G[n]]].forEach((e) => out(B, [e[0][0], e[0][1], W], [e[0][0], e[0][1], -W], [e[1][0], e[1][1], -W], [e[1][0], e[1][1], W], c, st)); [W, -W].forEach((z) => { const P = (q) => q.map((v) => [v[0], v[1], z]); B.poly(P(F), { w: .05, b: .9 }); B.poly(P(G), { w: .04, b: .8 }); }); [F[0], F[n], G[n]].forEach((q) => B.line([q[0], q[1], W], [q[0], q[1], -W], { w: .05, b: .9 })); B.box(3.7, .1, 0, .5, .9, .7, E(st, { s: .44 }));
    });
    B.part("crank", () => { B.rod([0, 0, -1.3], [0, 0, 1.3], .19, E(Y.round, { s: .6, cap: 1 })); [1, -1].forEach((k) => { const z0 = k * .96, z1 = k * 1.16; plate(B, [[-.42, -.2], [-.2, -.36], [2.25, -.24], [2.25, .24], [-.2, .36], [-.42, .2]], Math.min(z0, z1), Math.max(z0, z1), E(st, { s: .5 })); const a0 = k * .92, a1 = k * 1.3; [1, -1].forEach((j) => plate(B, [[.85, j * .28], [2.2, j * .26], [2.32, j * .5], [2.05, j * .86], [1.5, j * .98], [1, j * .8], [.8, j * .5]], Math.min(a0, a1), Math.max(a0, a1), E(st, { s: .36 }))); B.rod([U.R, 0, k * 1.1], [U.R, 0, k * 1.66], .11, E(Y.round, { s: .7, cap: 1 })); }); });
    B.part("pitman", () => { [1, -1].forEach((k) => { bar(B, [0, .1, k * 1.5], [0, U.P, k * 1.5], .14, .2, st); B.rod([0, 0, k * 1.38], [0, 0, k * 1.62], .24, E(Y.round, { s: .6, cap: 1 })); B.rod([0, U.P, k * 1.36], [0, U.P, k * 1.64], .17, E(Y.round, { s: .6, cap: 1 })); }); B.box(0, U.P - .16, 0, .34, .32, 2.9, E(st, { b: 1 })); B.rod([0, U.P, -.36], [0, U.P, .36], .2, E(Y.round, { s: .6 })); });
    B.part("carrier", () => { B.box(0, 0, 0, .22, .14, .7, E(st, { b: 1, s: .7 })); B.rod([0, .14, 0], [0, .34, 0], .08, Y.round); B.rod([0, -3.4, 0], [0, .75, 0], .04, { s: .95, e: 0, seg: 5 }); });
    B.part("wire", () => { [.2, -.2].forEach((z) => B.line([0, 0, z], [0, 1, z], { w: .075, b: 1 })); });
    B.part("wrap", () => { [.2, -.2].forEach((z) => B.poly([0, 1, 2].map((i) => [cos(i * .07) * U.A, sin(i * .07) * U.A, z]), { w: .075, b: 1 })); });
  };

  // a drilling rig: substructure, floor, 43 m mast, setback pipe, pits, pumps, power houses
  const rig = (B) => {
    const st = { m: A.PLAIN, s: .4, e: .85, p: 0 }, F = 8, T = F + 43;
    [-1, 1].forEach((k) => { [-5, 5].forEach((x) => bar(B, [x, 0, k * 4.2], [x, F, k * 4.2], .4, .4, st)); B.box(0, 0, k * 4.2, 11.4, .8, 1.1, st); bar(B, [-5, .8, k * 4.2], [5, F - .4, k * 4.2], .22, .22, st); bar(B, [5, .8, k * 4.2], [-5, F - .4, k * 4.2], .22, .22, st); }); B.box(0, F - .5, 0, 11.6, .5, 9.6, E(st, { s: .3, b: 1 }));
    B.rail([[-5.8, F, 4.8], [5.8, F, 4.8], [5.8, F, -4.8], [-5.8, F, -4.8], [-5.8, F, 4.8]]); B.lathe(0, 0, 0, [[.7, 0], [.7, .8], [.5, .9], [.8, 1.2], [.8, 2.2], [.5, 2.3], [.7, 2.6], [.7, 3.6], [.4, 3.8], [.4, 7.4]], E(Y.round, { s: .5 }));
    B.box(-4, F, -2.6, 3.2, 2.7, 3.6, E(Y.clad, { s: .34 })); B.box(-4, F + 1, -.76, 2.2, 1.1, .06, Y.lit); B.box(3.6, F, 2.9, 1.8, 2.4, 1.8, { m: A.GLOW, s: .8, e: .9, p: .9 }); B.box(3.4, F, -2.6, 3, 1.7, 2.6, E(st, { s: .3 })); B.rod([3.4, F + 1, -4], [3.4, F + 1, -1.2], .8, E(Y.round, { s: .5, cap: 1 }));
    // mast: four legs of steel, bracing, crown, racking board with standing pipe, guy-free
    const a = 2.6, b = 1.05, P = (t, i) => { const w = a + (b - a) * t, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [q[0] * w, F + (T - F) * t, q[1] * w]; }; for (let i = 0; i < 4; i++) bar(B, P(0, i), P(1, i), .26, .26, E(st, { s: .62 })); const n = 15; for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { const t = k / n, u = (k + 1) / n; if (i === 2 && k < 4) continue; B.line(P(t, i), P(u, i + 1), { w: .15, b: .9 }); if (B.q) B.line(P(t, i + 1), P(u, i), { w: .15, b: .9 }); B.line(P(u, i), P(u, i + 1), { w: .17, b: .95 }); }
    B.box(0, T, 0, 3, .4, 3, E(st, { s: .55, b: 1 })); B.rail([[-1.5, T + .4, 1.5], [1.5, T + .4, 1.5], [1.5, T + .4, -1.5], [-1.5, T + .4, -1.5], [-1.5, T + .4, 1.5]]); [-.4, 0, .4].forEach((x) => B.rod([x - .08, T + .9, 0], [x + .08, T + .9, 0], .6, E(Y.round, { cap: 1, s: .5 }))); B.light(0, T + 3, 0, 2.6, 1, { k: 1 }); B.line([0, T + .4, 0], [0, T + 3, 0], { w: .12, b: .9 });
    B.box(3.5, F + 25, 0, 3.6, .2, 4.4, E(st, { s: .45, b: 1 })); B.rail([[1.8, F + 25.2, 2.2], [5.3, F + 25.2, 2.2], [5.3, F + 25.2, -2.2], [1.8, F + 25.2, -2.2]]); for (let i = 0; i < 9; i++) B.line([2.9 + i % 3 * .5, F, -1.4 + i * .32], [2.4 + i % 3 * .4, F + 27, -1.4 + i * .32], { w: .13, b: .8 });
    for (let k = 1; k < 9; k++) [0, 2].forEach((i) => { const p = P(k / 9, i); B.light(p[0], p[1], p[2], 2.1, .95); }); [-5.6, 5.6].forEach((x) => { B.line([x, F, 4.6], [x, F + 5.5, 4.6], { w: .14, b: .8 }); B.light(x, F + 5.5, 4.6, 2.6, .9); }); [-1.3, 1.3].forEach((x) => { bar(B, [x, F + .1, 5], [x, 1.7, 14], .12, .3, st); B.box(x, 1.3, 22, .12, .35, 16, st); }); [-.5, .5].forEach((z) => B.line([-.9, T, z], [-.9, F + 1, z], { w: .06, b: .6 }));
    // V-door ramp, catwalk, pipe racks
    bar(B, [0, F - .2, 5], [0, 1.4, 14], 2.6, .2, E(st, { s: .5 })); B.box(0, 0, 22, 2.6, 1.3, 16, E(st, { s: .4 })); [-1, 1].forEach((k) => { [16, 22, 28].forEach((z) => B.box(k * 5, 0, z, 6, .9, .4, st)); for (let i = 0; i < (B.q ? 12 : 6); i++) B.rod([k * (2.4 + i * (B.q ? .46 : .9)), 1.05, 15], [k * (2.4 + i * (B.q ? .46 : .9)), 1.05, 29], .15, E(Y.round, { s: .5, seg: 5 })); });
    B.at(6.4, 0, 3.5, 0, () => B.stair(0, 0, 0, F, 8, 1.2));
    // mud tanks with shakers, pumps, power houses, camp
    [0, 1, 2].forEach((i) => B.at(-15 - i * 0, 0, -8 + i * 10, PI / 2, () => { B.box(0, 0, 0, 9.4, 2.4, 3, E(Y.clad, { s: .3 })); B.rail([[-4.7, 2.4, 1.5], [4.7, 2.4, 1.5], [4.7, 2.4, -1.5], [-4.7, 2.4, -1.5]]); [-3, 0, 3].forEach((x) => { B.box(x, 2.4, 0, .7, .3, .7, st); B.rod([x, 2.7, 0], [x, 3.5, 0], .25, E(Y.round, { cap: 1 })); }); B.light(0, 4.4, 0, 1.6, .8); })); [0, 1].forEach((i) => B.at(-22, 0, -4 + i * 8, 0, () => { B.box(0, 0, 0, 7, .5, 3, Y.dark); B.box(-1.5, .5, 0, 3, 1.8, 2, st); B.rod([1.2, 1.4, -.9], [1.2, 1.4, .9], .9, E(Y.round, { s: .5, cap: 1 })); B.pipe([[-3, 1, 0], [-3.6, 1, 0], [-3.6, 3, 0]], .16, { s: .5 }); }));
    [0, 1, 2].forEach((i) => B.at(-6 + i * 5, 0, -16, PI / 2, () => { K.house(B, { L: 9, W: 3, H: 3 }); B.rod([3, 3.4, 0], [3, 5.4, 0], .18, E(Y.round, { s: .5 })); })); B.at(20, 0, -14, 0, () => K.house(B, { L: 13, W: 3.4, H: 3, lit: .95 })); B.at(21, 0, -5, 0, () => K.house(B, { L: 13, W: 3.4, H: 3, lit: .95 })); B.at(18, 0, 12, PI / 2, () => K.pickup(B)); B.at(23, 0, 11.6, PI / 2, () => K.pickup(B));
  };
  // an upright process column on a skirt, with a ladder, a platform and a manway
  const column = (B, r, h, o) => { o = o || {}; B.cyl(0, 0, 0, r + .4, .25, Y.conc); B.lathe(0, .25, 0, [[r * 1.04, 0], [r, .9], [r, h - r * .5], [r * .8, h - r * .16], [r * .4, h], [.02, h + .05]], { m: A.ROUND, s: o.s || .46, e: .5, p: 0 }); [.35, .7].forEach((k) => B.rod([0, h * k, 0], [0, h * k + .09, 0], r * 1.06, E(Y.round, { s: .6, cap: 1 }))); B.rod([0, h, 0], [0, h + .7, 0], r * .2, Y.round); B.ladder([r + .2, .2, 0], h - .4, { axis: "z" }); if (o.deck) { const p = [], n = 10; for (let i = 0; i <= n; i++) p.push([cos(i / n * 2 * PI) * (r + .9), h * .78, sin(i / n * 2 * PI) * (r + .9)]); B.ring(0, h * .78, 0, r, r + .95, { s: .45, e: .7, two: 1 }); B.rail(p, { every: 1.4 }); B.light(r + .9, h * .78 + 1.6, 0, 1.4, .8); } return B; };
  const bush = (B, r) => { const w = .5 + r() * .9; B.lathe(0, -.1, 0, [[w * .7, 0], [w, .35 * w], [w * .62, .85 * w], [.02, 1.05 * w]], { m: A.ROUND, s: .10 + r() * .06, e: 0, seg: 5, ao: .4 }); };
  const oak = (B, r) => { const h = 3.4 + r() * 2.8; B.line([0, -.3, 0], [.15, h * .5, 0], { w: .28, b: .4 }); B.lathe(.1, h * .3, 0, [[h * .16, 0], [h * .36, h * .16], [h * .33, h * .38], [h * .16, h * .58], [.02, h * .66]], { m: A.ROUND, s: .13, e: 0, seg: B.q ? 8 : 6, ao: .45 }); B.lathe(h * .24, h * .34, h * .1, [[h * .08, 0], [h * .22, h * .12], [h * .16, h * .3], [.02, h * .4]], { m: A.ROUND, s: .15, e: 0, seg: 6, ao: .45 }); };
  // dashed outline with corner lamps: a place laid out, not built

  // a low earth bank all round a rectangle
  const berm = (B, x0, x1, z0, z1) => { const q = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], f = (d, y) => q.map((p, i) => [p[0] + (i === 0 || i === 3 ? -d : d), y, p[1] + (i < 2 ? d : -d)]), a = f(1.3, .1), b = f(.45, .9), c = f(-.05, .9), d = f(-.9, .12); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; [[a, b], [b, c], [c, d]].forEach((s) => B.quad(s[0][j], s[0][i], s[1][i], s[1][j], { m: A.GROUND, s: .19, e: .7, p: 0, su: 0, two: 1 })); } };
  // ---------------------------------------------------------------- where things stand. Local metres; `at` puts them beside the yard
  const JACKS = [[-14, 33, 0, .735], [-14, 16, 2.2, .70], [-14, -1, 4.1, .76], [-14, -18, 1.1, .72], [-14, -35, 5.3, .75], [-14, -52, 3.2, .69], [128, -58, .9, .71], [128, -76, 3.7, .74], [128, -94, 2.6, .73], [146, -67, 5.0, .70], [146, -85, 1.7, .75]];
  // the lease road: up from the south along the west side, past the wells to the drilling pad and out over the hills
  const WAY = [[-40, 640], [-40, 300], [-40, 90], [-40, 20], [-40, -58], [-28, -80], [2, -82], [14, -100], [14, -150], [-10, -200], [-60, -270]];
  const track = (() => { let p = WAY; for (let c = 0; c < 3; c++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(.25, 9 / (c + 1) / l); if (i) q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (i < p.length - 2) q.push([b[0] - (b[0] - a[0]) * t, b[1] - (b[1] - a[1]) * t]); } q.push(p[p.length - 1]); p = q; } const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, d, L: d[d.length - 1] }; })();
  const along = (s) => { s = Math.max(0, Math.min(track.L, s)); let i = 1; while (i < track.d.length - 1 && track.d[i] < s) i++; const a = track.p[i - 1], b = track.p[i], t = (s - track.d[i - 1]) / (track.d[i] - track.d[i - 1] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const GF = { px: 2.4, b: 1, sp: 11, per: 24, tail: .5, a: .4 };

  (S3D.sources = S3D.sources || {}).field = {
    at: [-14, -38], seed: [498, -430], flat: [-150, -215, 620, 600],
    keep: [[-62, -120, -12, 14], [-14, -152, 72, -45.2], [96, -160, 156, -78]],   // ground the source itself uses (yard frame): the yard must stay clear of it
    see: [[-44, 9, -8], [-40, 9, -90], [-48, 53, -162, 90]], view: { d: { yaw: -.56, pitch: .23 }, p: { yaw: -.5, pitch: .32 } },     // what the picture must always hold besides the yard
    fields: 1, tag: { at: [-24, 9.5, -56], tall: 24, dx: -40, say: "Gas from the wells" },
    free: (x, z) => !(x > -46 && x < 50 && z > -92 && z < 48) && !(x > -76 && x < 24 && z > -166 && z < -84) && !(Math.abs(x + 40) < 9) && !(x > -44 && x < 14 && Math.abs(z - 63) < 9) && !(x > -102 && x < -74 && z > -124 && z < -92) && !(x > -92 && x < -46 && z > -64 && z < -58) && !(x > 48 && x < 96 && z > -66 && z < -18) && !(x > 106 && x < 160 && z > -112 && z < -44) && !(Math.abs(x) < 40 && z < -140),
    plant: (B, r) => { if (r() < .34) oak(B, r); else bush(B, r); },
    *build(B, G) {   // hands over in small pieces, so the picture on screen never waits for it. G: height of the ground, local metres
      const gv = (x0, x1, z0, z1) => B.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, .1, z1 - z0, E(Y.gravel, { s: .1 }));
      // ---------------------------------------------------------------- the wells
      gv(-28.5, 1.2, -62, 43); jackParts(B); for (const j of JACKS.slice(0, B.q ? 11 : 6)) { B.at(j[0], .1, j[1], 0, () => { B.foot(-9.3, -1.6, 3.6, 1.6, 1.3, .5, .05); jack(B); }); yield; }
      const hx = -3.4; B.pipe([[hx, .6, 35.5], [hx, .6, -58]], .17, { s: .55, flange: 5, post: .1, every: 6 }); JACKS.slice(0, 6).forEach((j) => { valve(B, hx, .6, j[1] - 1.3, .15); });
      yield; [[-26.6, 24.5], [-26.6, -9.5], [-26.6, -43.5]].forEach((p) => B.at(p[0], .1, p[1], PI / 2, () => K.pole(B, 9, { one: 1 })));
      B.at(hx, .1, -26, 0, () => { B.box(0, 0, 0, 2, .2, 5, Y.steel); [-1.5, 0, 1.5].forEach((z) => { B.rod([0, .5, z], [0, 1.7, z], .13, E(Y.round, { s: .5 })); B.at(0, 0, z, PI / 2, () => valve(B, 0, 1.7, 0, .11)); }); });
      // ---------------------------------------------------------------- separation: three horizontal separators, heater treater, scrubber, dehydration
      gv(1.8, 36, -71, -8.4); B.pipe([[hx, .6, -29], [6, .6, -29], [6, .9, -29]], .2, { s: .5 }); B.pipe([[6, .9, -35], [6, .9, -23]], .2, { s: .55 }); [-23.5, -29, -34.5].forEach((z) => B.pipe([[6, .9, z], [8, .9, z], [8, 1.6, z]], .14, { s: .55 }));
      yield; [-23.5, -29, -34.5].forEach((z, i) => B.at(11.4, .1, z, 0, () => { B.box(0, 0, 0, 8.2, .25, 2.9, Y.slab); B.at(0, .25, 0, 0, () => K.vessel(B, .85, 6.4, { s: .5 })); B.box(-3.5, .3, 1.2, .3, 1.5, .5, Y.white); B.rod([-2.2, 2.9, 0], [-2.2, 3.7, 0], .13, Y.round); B.pipe([[-2.2, 3.7, 0], [-6.4, 3.7, 0]], .13, { s: .55 }); valve(B, 3.6, .9, 0, .12); B.rail([[-2.6, 2.8, -.5], [2, 2.8, -.5]], { h: .9 }); B.line([-1.2, 1.2, .86], [-1.2, 2.5, .86], { w: .1, b: 1 }); }));
      B.pipe([[5, 3.8, -35.2], [5, 3.8, -16]], .2, { s: .6, flange: 4 }); [-32, -26, -20].forEach((z) => { B.box(5, 0, z, .2, 3.6, .2, Y.steel); B.box(5, 3.4, z, 1.2, .16, .16, Y.steel); });
      yield; B.at(21.5, .1, -27, 0, () => { column(B, 1.05, 8, { deck: 1 }); B.rod([-1.9, 0, .2], [-1.9, 10.4, .2], .28, E(Y.round, { s: .5 })); B.lathe(-1.9, 10.4, .2, [[.28, 0], [.45, .05], [.45, .3], [.05, .7]], Y.round); B.rod([-1.9, 1.3, .2], [0, 1.3, .2], .34, E(Y.round, { s: .5 })); B.pipe([[-5, .8, -1], [-1, .8, -1]], .15, { s: .5 }); B.box(1.9, .1, 1.4, 1.4, 1.6, 1, Y.white); }); B.at(27.5, .1, -28, 0, () => column(B, .8, 6.2)); B.pipe([[21.5, .7, -28], [21.5, .7, -47]], .16, { s: .5, post: .1, flange: 5 }); B.pipe([[27.5, .7, -28.6], [27.5, .7, -47]], .16, { s: .5, post: .1, flange: 5 });
      B.at(5, .1, -14.6, 0, () => { B.box(0, 0, 0, 2.6, .2, 2.6, Y.slab); column(B, .7, 4.8, { s: .54 }); });                          // inlet scrubber
      yield; B.pipe([[5, 3.8, -16], [5, 3.8, -15.2]], .2, { s: .6 }); B.pipe([[5, 5.4, -14.6], [5, 5.8, -14.6], [9.6, 5.8, -14.6]], .16, { s: .6 });
      B.at(12.5, .1, -14.4, 0, () => { B.box(0, 0, 0, 9.4, .3, 3.6, Y.steel); B.at(-2.5, .3, 0, 0, () => column(B, .5, 7.4, { s: .54, deck: 1 })); B.at(1.6, .3, -.4, 0, () => { K.vessel(B, .55, 4, { y: 1.1, s: .5 }); }); B.at(1.6, .3, .9, 0, () => K.vessel(B, .28, 3, { y: .6, s: .56 })); B.rod([3.2, 1.6, -.4], [3.2, 5.6, -.4], .2, E(Y.round, { s: .5 })); B.box(4.1, .3, .9, .8, 1.8, .9, Y.white); B.rail([[-4.6, .3, 1.75], [4.6, .3, 1.75]], { every: 1.5 }); B.light(4, 2.6, 1.4, 1.4, .8); });
      // the cleaned gas leaves for the yard: the yard's own main takes over at (10, 0) here
      yield; B.pipe([[10, .95, -12.6], [10, 1, 0]], .22, { s: .62, flange: 4, post: .06, every: 4 }); valve(B, 10, 1, -9.6, .16);
      B.flow([[8, 3.9, -29], [5, 3.9, -29], [5, 3.9, -16], [5, 3.9, -15.4]], GF); B.flow([[5, 6.05, -14.6], [9.4, 6.05, -14.6]], GF); B.flow([[10, 1.3, -13.8], [10, 1.3, 0]], GF); B.flow([[hx, .95, 31.7], [hx, .95, -29], [6, .95, -29]], E(GF, { b: .8 }));
      JACKS.slice(0, 6).forEach((j) => B.flow([[j[0] + 5.9, 1.4, j[1]], [j[0] + 6.6, .8, j[1]], [hx, .8, j[1]]], { px: 1.6, b: .8, sp: 5, per: 9, tail: .5, a: .3 }));
      B.at(hx, .1, 37.4, 0, () => { B.box(0, 0, 0, 2.2, .2, 4.4, Y.slab); B.rod([0, .6, -1.8], [0, .6, 1.4], .34, E(Y.round, { s: .55, cap: 1, p: .8 })); B.rod([0, .6, 1.4], [0, .6, 1.55], .46, E(Y.round, { s: .5, cap: 1 })); valve(B, 0, .6, -2.4, .15); B.box(.8, .2, .6, .3, 1.2, .5, Y.white); });   // the end of the line: a cleaning launcher
      yield; [[2.6, -10], [33, -10]].forEach((p) => B.at(p[0], .1, p[1], .6, () => K.pole(B, 9)));
      // ---------------------------------------------------------------- tank battery inside its berm
      const tx = [15.6, 21, 26.4], tz = [-54.6, -60.2]; tz.forEach((z, j) => tx.forEach((x, i) => B.at(x, .1, z, 0, () => { B.foot(-2.2, -2.2, 2.2, 2.2, 1, .5, .04); K.tank(B, 2.3, 6, { stair: 0, s: .4 + (i + j) % 2 * .04 }); B.rod([0, 7.1, 0], [0, 7.6, 0], .16, Y.round); if (!j) { B.rod([-1.2, .8, 1.9], [-1.2, .8, 2.7], .42, E(Y.round, { cap: 1 })); B.line([1.3, .5, 1.95], [1.3, 6.2, 1.95], { w: .1, b: .9 }); } })));
      yield; B.deck(12.6, 29.4, 6.4, -51.7, 1.1); [13, 18.3, 23.7, 29].forEach((x) => bar(B, [x, .1, -51.3], [x, 6.3, -51.3], .16, .16, Y.steel)); B.at(29.4, .1, -51.7, 0, () => B.push().rotY(PI).move(-7.4, 0, 0).stair(0, 0, 0, 6.3, 7.2, 1.1).pop()); B.light(21, 8.4, -51.7, 2, .9); B.light(13, 8.2, -51.7, 1.6, .8);
      berm(B, 10.5, 38.6, -65, -48);
      B.pipe([[14, .5, -57.4], [5, .5, -57.4], [5, .5, -69.6], [5, 2.6, -69.6]], .15, { s: .5, post: .1 }); B.at(5, .1, -70, 0, () => { B.box(0, 0, 0, 5, .2, 1.6, Y.conc); B.box(-1.6, .2, 0, .5, 1.6, .7, Y.white); [-2, 2].forEach((x) => B.line([x, 0, 0], [x, 4.6, 0], { w: .16, b: .8 })); B.box(0, 4.6, -.6, 5.4, .16, 3, E(Y.white, { b: 1 })); B.light(0, 4.4, -.6, 2, .95); });
      yield; B.at(-88, 0, -108, 0, () => { K.flare(B, 13, { r: .2, k: .8 }); K.fenceRect(B, -9, -9, 9, 9, { h: 1.6, every: 4.5 }); }); B.pipe([[7, .9, -36], [7, .5, -36], [7, .5, -43.5], [-30, .5, -43.5], [-30, -.3, -43.5]], .12, { s: .5, post: .1 }); B.pipe([[-46, -.3, -61], [-46, .5, -61], [-88, .5, -61], [-88, .5, -107]], .12, { s: .5, post: 0, every: 8 });
      // ---------------------------------------------------------------- the neighbour pad with the drilling rig
      B.at(-34, 0, -124, 0, () => { B.box(-2, 0, 4, 66, .1, 64, E(Y.gravel, { s: .1 })); B.push().move(0, .1, 0); rig(B); B.pop(); [[-31, 30], [28, 30], [-31, -24], [28, -24]].forEach((p) => B.at(p[0], .1, p[1], .5, () => K.pole(B, 12))); B.pool(0, 0, 44, .42); });
      yield; B.part("block", () => { B.box(0, 0, 0, 1.1, 1.9, .7, E(Y.white, { b: 1 })); B.box(0, -3.4, 0, 1.3, 2.6, 1.1, E(Y.white, { b: 1, s: .42 })); B.line([0, 0, 0], [0, -1, 0], { w: .3, b: .9 }); B.line([0, -3.4, 0], [0, -13, 0], { w: .2, b: .9 }); }); B.part("line", () => { [-.4, -.13, .13, .4].forEach((x) => B.line([x, 0, 0], [x, 1, 0], { w: .06, b: .8 })); });
      // ---------------------------------------------------------------- a second group of wells further out, with its own small battery
      if (B.q) { yield; B.box(133, 0, -78, 48, .1, 66, E(Y.gravel, { s: .1 })); B.pipe([[139, .6, -47], [139, .6, -104]], .17, { s: .55, post: .1, every: 6 }); B.at(116, .1, -52, 0, () => { K.tank(B, 2, 5, { stair: 0 }); }); B.at(121, .1, -52, 0, () => K.tank(B, 2, 5, { stair: 0 })); B.at(116, .1, -60, PI / 2, () => K.vessel(B, .7, 5, { s: .5 })); [[112, -48], [154, -48], [112, -106], [154, -106]].forEach((p) => B.at(p[0], .1, p[1], .5, () => K.pole(B, 9))); B.pool(132, -76, 40, .26); B.pipe([[116, .6, -63], [116, .6, -74], [40, .6, -74], [40, .6, -36], [22, .6, -36]], .14, { s: .5, post: 0, every: 9 }); }
      // ---------------------------------------------------------------- roads, vehicles, people
      const rd = (p, w, o) => K.road(B, p.map((q) => [q[0], G(q[0], q[1]) + .14, q[1]]), w, E({ dash: 0, s: .085, edge: .4, round: 0 }, o));
      yield; { const p = []; for (let s = 0; s < track.L; s += 6) p.push(along(s)); p.push(along(track.L)); rd(p, 7, { dash: 1 }); } rd([[-37, 63], [.6, 63]], 6.6, { edge: 0 }); { const z = [59.7, 66.3]; z.forEach((q) => B.line([-36.4, .2, q], [.4, .2, q], { w: .14, b: .4 })); }
      B.part("tanker", () => K.truck(B, { box: 2 })); B.part("car", () => K.pickup(B)); B.at(-24.6, .1, 6, PI / 2, () => K.pickup(B)); B.at(32.4, .1, -14, PI / 2, () => K.pickup(B)); B.at(32.8, .1, -37.4, -PI / 2, () => K.truck(B, { box: 1 }));
      yield; [[-7.4, 30.4], [-6.6, 31.2], [-6.6, -4], [16.6, -20], [8.4, -52], [3.8, -67.5], [18, -17.6]].forEach((p) => B.at(p[0], .15, p[1], 0, () => K.person(B)));
      B.pool(-18, 5, 40, .30); B.pool(-16, -43, 40, .28); B.pool(18, -38, 38, .30);
      // lined pond for the water that comes up with the oil, with its pump house and line from the treater
      yield; B.box(70, 0, -42, 42, .1, 32, E(Y.gravel, { s: .1 })); berm(B, 54, 86, -52, -31); B.quad([53.4, .55, -30.4], [86.6, .55, -30.4], [86.6, .55, -52.6], [53.4, .55, -52.6], { m: A.WATER, s: .38, e: 0, p: .3, su: 0, sv: 0 }); K.fenceRect(B, 49.6, -57.4, 90.4, -26.6, { h: 2, every: 5 });
      B.at(46.4, 0, -42, PI / 2, () => K.house(B, { L: 6, W: 3, H: 2.8 })); B.pipe([[28.6, .7, -29], [46.4, .7, -29], [46.4, .7, -38.6]], .16, { s: .55, flange: 6, post: .1, every: 6 }); B.pipe([[48, .7, -42], [53, 1.1, -42], [56, 1.1, -42], [56, .4, -42]], .16, { s: .55 }); [[51, -56], [89, -28]].forEach((p) => B.at(p[0], .1, p[1], .5, () => K.pole(B, 8)));
    },
    tick(S, t) {
      const bm = S.part("beam"), cr = S.part("crank"), pt = S.part("pitman"), ca = S.part("carrier"), wi = S.part("wire"), wr = S.part("wrap"), y0 = .1, n = S.q ? 11 : 6;
      for (let i = 0; i < n; i++) {
        const [JX, z, ph, w] = JACKS[i], f = ph - t * w, k = link(f), by = U.bar + U.A * k.th, wrap = U.top + k.th; bm.set(i, JX + U.S[0], y0 + U.S[1], z, 0, 0, k.th, 1); cr.set(i, JX + U.O[0], y0 + U.O[1], z, 0, 0, f, 1); pt.set(i, JX + k.q[0], y0 + k.q[1], z, 0, 0, k.p, 1);
        ca.set(i, JX + U.A, y0 + by, z, 0, 0, 0, 1); wi.m(i, new Float32Array([1, 0, 0, 0, 0, U.S[1] - by - .1, 0, 0, 0, 0, 1, 0, JX + U.A, y0 + by + .1, z, 1])); for (let j = 0; j < 6; j++) wr.set(i * 6 + j, JX, y0 + U.S[1], z, 0, 0, Math.max(0, Math.min(j * .14, wrap - .14)), 1);
      }
      const u = .5 - .5 * cos(t * .16), h = 24 + 20 * u; S.part("block").set(0, -34, h, -124, 0, 0, 0, 1); S.part("line").m(0, new Float32Array([1, 0, 0, 0, 0, 51.1 - h - 1.9, 0, 0, 0, 0, 1, 0, -34, h + 1.9, -124, 1]));
      const G = S.G, T = S.part("tanker"), C = S.part("car"), go = (P, i, s, side, len) => { const a = along(s - len), b = along(s + len), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, X = x - dz / l * side, Z = z + dx / l * side; return [P, i, X, G(X, Z) + .16, Z, Math.atan2(-dz, dx)]; }, put = (v, fl) => v[0].set(v[1], v[2], v[3], v[4], v[5] + (fl ? PI : 0), 0, 0, 1);
      const L = track.L; put(go(T, 0, 420 + (t * 5.2 + 90) % (L - 430), 1.7, 4)); put(go(C, 0, L - (t * 7.4 + 60) % L, -1.7, 2), 1); put(go(C, 1, (t * 7.4 + 480) % L, 1.7, 2));
    }
  };
})();
