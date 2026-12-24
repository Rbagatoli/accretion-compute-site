/* Site model, the inside views: the open module, one rack closed and open, the server tray that slides out, and the GPU on its board. True metres.
   MODULE frame: as K.modShell (x along the 14 m side, +z south, floor frame at K.MY). RACK frame: middle of the rack's foot, front to +z. */
(function () {
  "use strict";
  const S3D = window.S3D, A = S3D.MAT, K = S3D.K, PI = Math.PI, E = (a, b) => Object.assign({}, a, b), S = (m, s, e, p) => ({ m, s, e: e || 0, p: p || 0 });
  // ------------------------------------------------------------------------------------------------------------------- surfaces
  const DK = S(A.PLAIN, .07, .7), BLK = S(A.PLAIN, .025), STL = S(A.PLAIN, .24, .8), LT = S(A.PLAIN, .5, .8), PLT = S(A.PLAIN, .2, .75), SM = S(A.PLAIN, .3), CHIP = S(A.PLAIN, .06, .35),
    MET = S(A.METAL, .62, .5, .3), MTS = S(A.METAL, .7, 0, .25), SAT = S(A.METAL, .5, .5, .6), RND = S(A.ROUND, .4, .5), RUB = S(A.ROUND, .13), PIPE = S(A.METAL, .72, .4, .3), GLS = S(A.GLASS, .15, .5), LED = (s) => S(A.LED, s), PF = (s, p) => S(A.PERF, s, .4, p), FN = (s, p) => S(A.FIN, s, .5, p);
  // ------------------------------------------------------------------------------------------------------------------- shapes
  // box with bevelled top edges (c); v: style of the bevel
  const bb = (B, x, y, z, w, h, d, c, o) => {
    o = o || {}; const a = w / 2, b = d / 2, T = y + h, g = E(o); ["t", "f", "k", "l", "r", "b", "v"].forEach((k) => delete g[k]); B.box(x, y, z, w, h - c, d, E(o, { t: null }));
    const s = E(g, E({ s: Math.min(1, (g.s == null ? .34 : g.s) * 1.3), ao: 1, su: 0, sv: 0, e: 0 }, o.v)), X0 = x - a, X1 = x + a, Z0 = z - b, Z1 = z + b, y1 = T - c, p = [X0 + c, T, Z1 - c], q = [X1 - c, T, Z1 - c], r = [X1 - c, T, Z0 + c], t = [X0 + c, T, Z0 + c];
    B.quad([X0, y1, Z1], [X1, y1, Z1], q, p, s); B.quad([X1, y1, Z1], [X1, y1, Z0], r, q, s); B.quad([X1, y1, Z0], [X0, y1, Z0], t, r, s); B.quad([X0, y1, Z0], [X0, y1, Z1], p, t, s); if (o.t !== null) B.quad(p, q, r, t, E(g, E({ ao: 1 }, o.t))); return B;
  };
  // the same with the bevel on the face towards +z: x and y of the middle, z of the back, d deep
  const fb = (B, x, y, z, w, h, d, c, o) => { B.push().move(x, y, z).rotX(PI / 2); bb(B, 0, 0, 0, w, d, h, c, o); return B.pop(); };
  // flat piece facing +z; flat piece facing up
  const fz = (B, x0, y0, x1, y1, z, o) => B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const up = (B, x0, z0, x1, z1, y, o) => B.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], o);
  // soft dark under a part
  const sh = (B, x, y, z, w, d, m, s) => B.foot(x - w / 2, z - d / 2, x + w / 2, z + d / 2, m, s, y);
  // outline with round corners, anticlockwise from above, starting at the front right
  const rr = (w, d, r, n) => { const o = []; [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([i, j], k) => { for (let q = 0; q <= n; q++) { const a = PI / 2 - (k + q / n) * PI / 2; o.push([i * (w / 2 - r) + Math.cos(a) * r, j * (d / 2 - r) + Math.sin(a) * r]); } }); return o; };
  // slab with round corners and a bevel
  const slab = (B, x, y, z, w, h, d, r, c, o) => {
    const n = B.q ? 4 : 2, P = rr(w, d, r, n), Q = rr(w - 2 * c, d - 2 * c, Math.max(r - c, .0001), n), N = P.length, g = E(o), a = (p, k) => [x + p[0], y + k, z + p[1]]; delete g.t;
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; B.quad(a(P[i], 0), a(P[j], 0), a(P[j], h - c), a(P[i], h - c), E(g, { su: 0, ao: [.6, .6, 1, 1] })); B.quad(a(P[i], h - c), a(P[j], h - c), a(Q[j], h), a(Q[i], h), E(g, { su: 0, sv: 0, e: 0, s: Math.min(1, g.s * 1.3) })); }
    const T = E(E(g, { su: 0, sv: 0 }), o.t); for (let i = 0; i < N / 2 - 1; i++) { const p = [Q[N - 1 - i], Q[i], Q[i + 1], Q[N - 2 - i]], v = p.map((k) => a(k, h)); if (o.n2) qn(B, v, p.map((k) => nf(k[0], k[1], w, d, o.n2)), T); else B.quad(...v, T); } return B;
  };
  // a flat ring frame: outer and inner outline with round corners
  const ringf = (B, x, y, z, w, d, r, w2, d2, r2, h, c, o) => {
    const n = B.q ? 5 : 2, P = rr(w, d, r, n), P1 = rr(w - 2 * c, d - 2 * c, Math.max(.0002, r - c), n), I = rr(w2, d2, r2, n), I1 = rr(w2 + 2 * c, d2 + 2 * c, r2 + c, n), N = P.length, a = (p, k) => [x + p[0], y + k, z + p[1]], W = E(o, { su: 0, ao: [.5, .5, 1, 1] }), V = E(o, { su: 0, sv: 0, e: 0, s: Math.min(1, o.s * 1.3) });
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; B.quad(a(P[i], 0), a(P[j], 0), a(P[j], h - c), a(P[i], h - c), W); B.quad(a(P[i], h - c), a(P[j], h - c), a(P1[j], h), a(P1[i], h), V); B.quad(a(P1[i], h), a(P1[j], h), a(I1[j], h), a(I1[i], h), E(o, { su: 0 })); B.quad(a(I1[i], h), a(I1[j], h), a(I[j], h - c), a(I[i], h - c), V); B.quad(a(I[j], 0), a(I[i], 0), a(I[i], h - c), a(I[j], h - c), W); } return B;
  };
  // a quad with its own normal at each corner: lets one flat piece mirror the lights softly, like polished silicon
  const qn = (B, p, N, o) => { const s = B._s(o), [G, I] = B._buf(s), L = Math.hypot(p[1][0] - p[0][0], p[1][2] - p[0][2]), H = Math.hypot(p[3][0] - p[0][0], p[3][2] - p[0][2]), k = [[0, 0], [L, 0], [L, H], [0, H]].map(([u, v], i) => B._v(G, p[i][0], p[i][1], p[i][2], N[i][0], N[i][1], N[i][2], 1, u, v, s.su == null ? L : s.su, s.sv == null ? H : s.sv, s)); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); return B; };
  // flat top whose mirror image runs over a whole field of W x D round the origin
  const nf = (x, z, W, D, a) => [-.16 * x / W, 1, (a == null ? .2 : a) + .30 * z / D - .12 * x / W];
  const sheen = (B, x, z, w, d, y, W, D, o, a) => { const p = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [x + i * w / 2, y, z + j * d / 2]); return qn(B, p, p.map((q) => nf(q[0], q[2], W, D, a)), o); };
  // light running along a line: as B.flow, for short lines too. per: metres between pulses
  const run = (B, pts, per, sp, o) => {
    o = E({ px: 1.4, b: .9, tail: .45, a: .1 }, o); const G = B.g.W, P = pts.map((p) => B.P(p)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]) / per);
    const T = Math.max(1, Math.floor(L[L.length - 1])); for (let i = 0; i < P.length - 1; i++) { const k = G.next(); G.f.set([...P[i], ...P[i + 1], L[i], L[i + 1], o.b, o.px, sp / per, 1 + o.tail, o.a + T * 10], k); } return B;
  };
  // a line with its corners rounded
  const bend = (P, r, n) => { const o = [P[0]], L = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (let i = 1; i < P.length - 1; i++) { const p = P[i], a = L(p, P[i - 1], Math.min(.5, r / D(p, P[i - 1]))), b = L(p, P[i + 1], Math.min(.5, r / D(p, P[i + 1]))); for (let k = 0; k <= n; k++) { const t = k / n; o.push(L(L(a, p, t), L(p, b, t), t)); } } o.push(P[P.length - 1]); return o; };
  // a round tube along points
  const sweep = (B, P, r, o) => {
    const s = B._s(E({ m: A.ROUND }, o)), [G, I] = B._buf(s), n = (o && o.seg) || (B.q ? 8 : 6), N = P.length, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let v = 0, u = null;
    for (let i = 0; i < N; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = D(a, b) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; if (!u) u = Math.abs(t[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; const k = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - t[0] * k, u[1] - t[1] * k, u[2] - t[2] * k]; const ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map((q) => q / ul);
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; if (i) v += D(P[i], P[i - 1]);
      for (let j = 0; j <= n; j++) { const q = j / n * PI * 2, c = Math.cos(q), d = Math.sin(q), x = u[0] * c + w[0] * d, y = u[1] * c + w[1] * d, z = u[2] * c + w[2] * d, e = B._v(G, P[i][0] + x * r, P[i][1] + y * r, P[i][2] + z * r, x, y, z, 1, q * r, v, 0, 0, s); if (i && j) I.push(e - n - 2, e - n - 1, e - 1, e - 1, e - n - 1, e); }
    }
    return B;
  };
  const hose = (B, P, r, R, o, n) => sweep(B, bend(P, R, B.q ? n || 5 : 2), r, o);
  // stepped round fitting along an axis: list of [length, radius, style]
  const steps = (B, p, d, L, o) => { let q = p; L.forEach(([l, r, s]) => { const n = [q[0] + d[0] * l, q[1] + d[1] * l, q[2] + d[2] * l]; B.rod(q, n, r, E(E(E(MTS, { cap: 1, seg: B.q ? 10 : 6 }), o), s)); q = n; }); return q; };
  // screw with a hex socket, on a spring if h > 0
  const screw = (B, x, y, z, r, h, o) => {
    const g = B.q ? 8 : 5, m = E(MTS, E({ seg: g }, o)); if (h) { if (B.q) { const p = []; for (let i = 0; i < 5; i++) p.push([r * .62, h * i / 5], [r * .95, h * (i + .5) / 5]); p.push([r * .62, h]); B.lathe(x, y, z, p, E(m, { seg: 7, s: .4 })); } else B.lathe(x, y, z, [[r * .8, 0], [r * .8, h]], m); }
    B.lathe(x, y + h, z, [[r, 0], [r, r * .55], [r * .8, r * .8]], m); B.disc([x, y + h + r * .8, z], r * .8, E(m, { s: .8 })); if (B.q) B.disc([x, y + h + r * .8 + .0002, z], r * .42, E(BLK, { seg: 6 })); return B;
  };

  // =================================================================================================================== the rack: sizes
  const U = .04445, Y0 = .095, ZF = .55, ZB = -.55, FACE = .512, TW = .438, TH = .0415, HX = 2.24;
  const uy = (k) => Y0 + k * U, POWER = [1, 2, 3, 4, 36, 37, 38, 39], COMP = [6, 7, 8, 9, 10, 11, 12, 13, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34], SWIT = [15, 16, 17, 18, 19, 20, 21, 22, 23], SLOT = 9, SY = uy(COMP[SLOT]);

  /* fronts of the trays. Origin: middle of the tray's bottom edge, front plate at z = FACE. d: 0 far, 1 close */
  const cage = (B, x, y, w, h) => { B.box(x, y, FACE + .003, w, h, .006, E(SAT, { s: .62, e: .6, f: null })); fz(B, x - w / 2, y, x + w / 2, y + h, FACE + .006, S(A.PLAIN, .5, .8)); fz(B, x - w / 2 + .0018, y + .0018, x + w / 2 - .0018, y + h - .0018, FACE + .0066, BLK); B.box(x, y + h * .12, FACE + .0075, w * .5, .0012, .008, E(LT, { s: .7, e: 0 })); };
  const handle = (B, x, y, h, out, r, o) => hose(B, [[x, y, FACE], [x, y, FACE + out], [x, y + h, FACE + out], [x, y + h, FACE]], r, out * .5, E(MTS, E({ seg: 5 }, o)), 2);
  const compute = (B, d, r) => {
    const m = TH / 2;
    if (!d) {
      B.box(0, 0, FACE - .02, TW, TH, .04, E(PLT, { s: .13, k: null })); const z = FACE + .0025;
      [-1, 1].forEach((k) => { fz(B, k > 0 ? .078 : -.19, .004, k > 0 ? .19 : -.078, .022, z, S(A.PORT, .3, .2, .028)); fz(B, k > 0 ? .078 : -.19, .025, k > 0 ? .19 : -.078, .038, z, PF(.15, .005)); B.box(k * .207, .005, FACE + .012, .012, TH - .01, .024, E(LT, { s: .44, e: .5, k: null })); if (B.q || k > 0) B.light(k * .194, .031, FACE + .008, .007, k > 0 ? .8 : .4, { k: r() < .3 ? 1 : 0, ph: r() * .9, min: .75 }); });
      for (let i = 0; i < 8; i++) { const x = -.0535 + i * .0153; fz(B, x - .0062, .004, x + .0062, .038, z, S(A.PLAIN, .07, .5)); if (B.q) fz(B, x - .003, .028, x + .003, .034, z + .002, S(A.PLAIN, .5)); } if (B.q) for (let i = 0; i < 2; i++) B.light(-.0535 + Math.floor(r() * 8) * .0153, .009, FACE + .008, .004, .3 + r() * .4, { k: r() < .4 ? 1 : 0, ph: r() * .9, min: .7 }); return;
    }
    fb(B, 0, m, FACE - .012, TW, TH, .012, .0012, E(PLT, { s: .13 })); [[.183, .019, .9], [-.0555, .0075, .7], [.0515, .0075, .7], [-.0095, .0075, .5]].forEach(([x, y, b], i) => B.light(x, y, FACE + .009, .0035, b, { k: i === 3 ? 1 : 0, ph: x * 9 + 1, min: .8 }));
    [-1, 1].forEach((k) => {
      fb(B, k * .2075, m, FACE, .021, TH - .003, .005, .001, E(LT, { s: .4, e: .5 })); handle(B, k * .2075, .009, TH - .018, .026, .0026); B.rod([k * .194, .0075, FACE], [k * .194, .0075, FACE + .006], .0032, E(MTS, { cap: 1, seg: 6 }));
      fb(B, k * .163, .0042, FACE + .004, .058, .0035, .004, .0008, E(LT, { s: .62 })); B.rod([k * .189, .0042, FACE], [k * .189, .0042, FACE + .010], .0022, E(MTS, { seg: 6 })); // ejector lever and its pivot
      fz(B, k > 0 ? .075 : -.187, .0245, k > 0 ? .187 : -.075, .039, FACE + .0008, PF(.24, .0036));
    });
    for (let i = 0; i < 4; i++) cage(B, -.172 + i * .0275, .0085, .0225, .0135); cage(B, .090, .0085, .0225, .0135); cage(B, .1175, .0085, .0225, .0135);
    cage(B, .144, .0085, .0145, .0125); cage(B, .1605, .0085, .0085, .005); cage(B, .1605, .0155, .0085, .005); B.rod([.174, .0150, FACE], [.174, .0150, FACE + .003], .0042, E(MTS, { cap: 1, seg: 8 })); B.disc([.174, .0150, FACE + .0035], .0018, E(LED(.9), { axis: "z", seg: 8 }));
    for (let i = 0; i < 8; i++) { const x = -.0535 + i * .0153; fb(B, x, m, FACE, .0136, .0355, .0045, .001, E(DK, { s: .15, e: .55 })); fz(B, x - .0042, .012, x + .0042, .026, FACE + .0052, PF(.3, .0024)); B.box(x, .0287, FACE + .0075, .0074, .0062, .007, E(LT, { s: .55, e: .3, k: null })); fz(B, x - .0012, .0062, x + .0012, .0086, FACE + .0052, LED(i === 5 ? .35 : .95)); }
    for (let i = 0; i < 3; i++) fz(B, .1815, .0105 + i * .0042, .1835, .0125 + i * .0042, FACE + .0009, LED([.95, .5, .8][i]));
  };
  const swit = (B, d, r) => {
    if (!d) { B.box(0, 0, FACE - .02, TW, TH, .04, E(PLT, { s: .06, k: null })); fz(B, -.165, .0215, .165, .037, FACE + .0025, S(A.PORT, .2, .2, .0165)); fz(B, -.165, .005, .165, .0195, FACE + .0025, S(A.PORT, .16, .2, .0165)); for (let i = 0; i < (B.q ? 4 : 1); i++) B.light(-.157 + Math.floor(r() * 20) * .0165, r() < .5 ? .0225 : .006, FACE + .006, .0045, .3 + r() * .6, { k: r() < .5 ? 1 : 0, ph: r() * .9, min: .75 }); [-1, 1].forEach((k) => B.box(k * .2, .008, FACE + .010, .016, TH - .016, .02, E(LT, { s: .32, e: .5, k: null }))); B.light(.178, .02, FACE + .006, .006, .8, { min: .8 }); return; }
    fb(B, 0, TH / 2, FACE - .012, TW, TH, .012, .0012, E(PLT, { s: .07 })); for (let i = 0; i < 4; i++) B.light(-.145 + Math.floor(r() * 18) * .0166, .0063 + (i % 2) * .0175, FACE + .008, .0035, .4 + r() * .5, { k: i > 2 ? 1 : 0, ph: r(), min: .75 });
    [-1, 1].forEach((k) => { fb(B, k * .2075, TH / 2, FACE, .021, TH - .003, .005, .001, E(LT, { s: .3, e: .5 })); handle(B, k * .2075, .009, TH - .018, .024, .0026); fz(B, k > 0 ? .155 : -.193, .006, k > 0 ? .193 : -.155, .036, FACE + .0008, PF(.3, .0036)); });
    [0, 1].forEach((j) => { fb(B, 0, .0125 + j * .0175, FACE, .304, .0155, .004, .0008, E(LT, { s: .2, e: .5 })); for (let i = 0; i < 18; i++) { const x = -.1411 + i * .0166; fz(B, x - .0066, .0075 + j * .0175, x + .0066, .0165 + j * .0175, FACE + .0046, S(A.PLAIN, .03, .35)); fz(B, x - .005, .0058 + j * .0175, x - .0028, .0068 + j * .0175, FACE + .0046, LED((i * 7 + j * 3) % 5 ? .85 : .2)); if ((i * 5 + j) % 3) B.box(x, .0088 + j * .0175, FACE + .008, .0100, .0062, .010, E(LT, { s: .46, e: .3, k: null })); } });
  };
  const psu = (B, d) => {
    B.box(0, 0, FACE - .02, TW, TH, .036, E(DK, { s: .06, k: null })); for (let i = 0; i < 6; i++) {
      const x = -.1825 + i * .073; if (!d) { fz(B, x - .0345, .002, x + .0345, .0395, FACE - .0005, S(A.PLAIN, .09, .5)); if (B.q) B.disc([x - .012, .021, FACE + .0015], .0165, { m: A.FAN, s: .3, e: .4, axis: "z", seg: 10 }); B.box(x + .021, .008, FACE + .008, .006, .026, .018, E(LT, { s: .4, e: 0, k: null })); B.light(x + .03, .032, FACE + .006, .005, .5, { min: .7 }); continue; }
      fb(B, x, TH / 2, FACE - .006, .0705, TH - .002, .007, .001, E(PLT, { s: .13, e: .6 })); fz(B, x - .032, .0035, x + .008, .038, FACE + .0015, PF(.2, .003)); B.disc([x - .012, .0208, FACE + .0021], .0162, { m: A.FAN, s: .36, e: .6, axis: "z", seg: 12 }); if (B.q) [.0055, .0105, .0162].forEach((r) => { const p = []; for (let j = 0; j <= 16; j++) p.push([x - .012 + Math.cos(j * PI / 8) * r, .0208 + Math.sin(j * PI / 8) * r, FACE + .003]); B.poly(p, { w: .0006, b: .7 }); });
      handle(B, x + .0185, .0075, .026, .022, .0024); B.box(x + .0275, .005, FACE + .003, .0095, .009, .004, E(LT, { s: .5, k: null })); fz(B, x + .026, .031, x + .0285, .0335, FACE + .0014, LED(.95)); fz(B, x + .026, .026, x + .0285, .0285, FACE + .0014, LED(.45));
    }
  };
  // ------------------------------------------------------------------------------------------------------------------- the rack: frame and back
  function* rackBody(B, g, d) {
    const r = S3D.rnd(41); B.group(g + "frame"); sh(B, 0, .004, 0, .6, 1.1, .16, .75);
    // feet, base with vents, posts, side walls, roof
    [-1, 1].forEach((k) => [-1, 1].forEach((j) => { B.cyl(k * .25, 0, j * .48, .022, .05, E(RND, { s: .3, seg: 8 })); })); B.box(0, .045, 0, .6, .05, 1.1, E(DK, { s: .12, e: .8 })); fz(B, -.24, .05, .24, .09, ZF + .0025, PF(.3, .008));
    [-1, 1].forEach((k) => {
      B.box(k * .2875, .095, ZF - .03, .025, HX - .125, .06, E(DK, { s: .085, e: .9 })); if (d) fz(B, k * .270 - .0045, uy(0), k * .270 + .0045, uy(48), ZF - .012, LED(.95)); B.box(k * .2875, .095, ZB + .03, .025, HX - .125, .06, E(DK, { s: .14, e: .9 }));
      if (k > 0) B.quad([.2995, .095, ZF - .06], [.2995, .095, ZB + .06], [.2995, HX - .03, ZB + .06], [.2995, HX - .03, ZF - .06], S(A.PLAIN, .10, .6, .5)); else B.quad([-.2995, .095, ZB + .06], [-.2995, .095, ZF - .06], [-.2995, HX - .03, ZF - .06], [-.2995, HX - .03, ZB + .06], S(A.PLAIN, .10, .6, .5));
      fz(B, k * .2345 - .0125, uy(0), k * .2345 + .0125, uy(48), FACE - .001, S(A.PERF, .15, .7, .0148)); // mounting rail with its holes
      fz(B, Math.min(k * .247, k * .275), uy(0), Math.max(k * .247, k * .275), uy(48), FACE - .05, BLK);
    });
    B.box(0, HX - .03, 0, .6, .03, 1.1, E(DK, { s: .09, e: .95, b: 1 })); yield;
    // the roof: cable opening with brush, two coolant couplings, power inlet, lifting eyes
    up(B, -.2, .3, .2, .42, HX + .005, S(A.FIN, .22, .6, .004)); [-1, 1].forEach((k) => { up(B, k * .14 - .06, -.52, k * .14 + .06, -.40, HX + .005, S(A.PLAIN, .24, .7)); [-1, 1].forEach((j) => { if (d) hose(B, [[k * .255 - .018, HX, j * .47], [k * .255 - .018, HX + .045, j * .47], [k * .255 + .018, HX + .045, j * .47], [k * .255 + .018, HX, j * .47]], .005, .02, E(MTS, { seg: 6 }), 3); else B.box(k * .255, HX, j * .47, .03, .035, .01, E(LT, { e: .3 })); }); });
    [-1, 1].forEach((k) => B.box(k * .12, HX, -.18, .15, .05, .12, STL)); yield;
    // blank panels and the two management switches at the top
    const blank = (a, n) => { const h = n * U - .003; fb(B, 0, uy(a) + h / 2, FACE - .012, TW, h, .012, .0012, E(DK, { s: .06, e: .6 })); if (n > 1) fz(B, -.2, uy(a) + .012, .2, uy(a) + h - .012, FACE + .002, PF(.12, .0075)); }; [[0, 1], [5, 1], [14, 1], [24, 1], [35, 1], [42, 3], [46, 2]].forEach((k) => blank(k[0], k[1]));
    [40, 41].forEach((k) => B.at(0, uy(k), 0, 0, () => { B.box(0, 0, FACE - .02, TW, TH, .04, E(PLT, { s: .16, k: null })); fz(B, -.2, .006, .13, .036, FACE + .0025, S(A.PORT, .45, .4, .0138)); fz(B, .145, .006, .2, .036, FACE + .0025, S(A.PORT, .4, .4, .0183)); })); B.at(0, uy(45), 0, 0, () => { B.box(0, 0, FACE - .02, TW, TH, .04, E(PLT, { s: .24, k: null })); fz(B, -.2, .008, .2, .034, FACE + .0025, S(A.PORT, .35, .4, .0125)); }); yield;
    B.group(g + "compute"); for (let i = 0; i < 18; i++) { if (d && i === SLOT) continue; B.at(0, uy(COMP[i]), 0, 0, () => compute(B, d && (B.q || Math.abs(i - SLOT) < 4), r)); if (i % 6 === 5) yield; }
    B.group(g + "switch"); SWIT.forEach((k) => B.at(0, uy(k), 0, 0, () => swit(B, d && (B.q || k > 20), r))); yield;
    B.group(g + "power"); POWER.forEach((k) => B.at(0, uy(k), 0, 0, () => psu(B, d && B.q))); yield;
    // the trays' bodies and their backs
    const zr = -.29, body = (y, h) => B.box(0, y, (zr + FACE - .02) / 2, .444, h, FACE - .02 - zr, E(S(A.PLAIN, .04, .3), { b: 1 })); B.group(g + "frame"); if (d) { body(Y0, SY - Y0 - .004); body(SY + U + .001, uy(48) - SY - U - .001); } else body(Y0, 48 * U);
    [...COMP, ...SWIT, ...POWER].forEach((u, i) => { if (d && i === SLOT) return; const y = uy(u), z = zr - .004; B.quad([.216, y + .002, z], [-.216, y + .002, z], [-.216, y + TH, z], [.216, y + TH, z], S(A.PLAIN, .13, .6)); if (d) B.quad([.075, y + .008, z - .003], [-.075, y + .008, z - .003], [-.075, y + .034, z - .003], [.075, y + .034, z - .003], FN(.3, .004)); });
    // the back: bus bar, two coolant manifolds with a coupling and hose for every tray
    B.box(0, .12, ZB + .10, .05, 2, .02, E(SAT, { s: .5 })); B.box(0, .12, ZB + .125, .02, 2, .03, E(SAT, { s: .5 }));
    B.group(g + "cooling"); [-1, 1].forEach((k) => {
      B.box(k * .2, .14, ZB + .09, .036, 1.96, .036, E(MET, { s: .55 })); steps(B, [k * .2, 2.1, ZB + .09], [0, 1, 0], [[.04, .014], [.012, .02]]); hose(B, [[k * .2, 2.14, ZB + .09], [k * .2, 2.2, ZB + .09], [k * .14, 2.2, ZB + .09], [k * .14, HX + .02, ZB + .09]], .015, .04, E(RUB, { s: .2 }));
      steps(B, [k * .14, HX, ZB + .09], [0, 1, 0], [[.012, .034, { s: .55 }], [.05, .021], [.016, .029], [.035, .019]]);
      [...COMP, ...SWIT].forEach((u, i) => { const y = uy(u) + .02; if (!d && !(i % 3 === 0 && B.q)) return; steps(B, [k * .2, y, ZB + .072], [0, 0, -1], d ? [[.012, .009, { cap: 0 }], [.014, .012, { s: .4 }]] : [[.026, .011]], { seg: 7 }); if (d) sweep(B, [[k * .182, y, ZB + .09], [k * .165, y, ZB + .11], [k * .15, y, zr]], .006, E(RUB, { seg: 6 })); });
      run(B, [[k * .2, k > 0 ? .14 : 2.1, ZB + .068], [k * .2, k > 0 ? 2.1 : .14, ZB + .068]], .3, .25);
    }); yield;
  }
  function* rack(B) {
    yield* rackBody(B, "rk:", 0); B.group("rk:frame"); const z = ZF + .004; // the glass door
    [-1, 1].forEach((k) => B.box(k * .286, .1, z + .011, .022, HX - .108, .022, E(STL, { s: .11, e: .9 }))); [.1, HX - .03].forEach((y) => B.box(0, y, z + .011, .55, .022, .022, E(STL, { s: .11, e: .8 }))); fz(B, -.275, .122, .275, HX - .03, z + .012, S(A.GLASS, .035, 0)); B.box(-.284, 1.02, z + .03, .01, .22, .018, E(LT, { s: .7, e: 0 })); fz(B, .283, .3, .289, HX - .16, z + .0265, LED(.95)); fz(B, -.24, HX - .024, .24, HX - .016, z + .0265, LED(.6));
  }
  function* rackOpen(B) {
    yield* rackBody(B, "ro:", 1); B.group("ro:frame");
    // the empty slot: rails, the two neighbours' sheet metal, light in the depth, the blind-mate connectors at the back
    const y = SY, z0 = ZB + .16, g = E(SAT, { s: .5 }); up(B, -.222, z0, .222, FACE - .012, y - .0025, S(A.PLAIN, .22, .5)); B.quad([-.222, y + U, z0], [.222, y + U, z0], [.222, y + U, FACE - .012], [-.222, y + U, FACE - .012], S(A.PLAIN, .12, .3)); B.quad([-.222, y, FACE - .002], [-.222, y, z0], [-.222, y + U, z0], [-.222, y + U, FACE - .002], S(A.PLAIN, .2, .5)); B.quad([.222, y, z0], [.222, y, FACE - .002], [.222, y + U, FACE - .002], [.222, y + U, z0], S(A.PLAIN, .2, .5));
    [-1, 1].forEach((k) => { B.box(k * .2165, y + .001, .06, .009, .0025, .86, g); B.box(k * .2205, y + .001, .06, .002, .03, .86, g); }); fz(B, -.222, y, .222, y + U, z0, S(A.PLAIN, .2, .4)); fz(B, -.2, y + .037, .2, y + .040, z0 + .002, LED(.7)); [-.055, 0, .055].forEach((x) => B.box(x, y + .008, z0 + .015, .046, .024, .03, E(STL, { s: .4 }))); [-1, 1].forEach((k) => steps(B, [k * .15, y + .02, z0], [0, 0, 1], [[.02, .010], [.012, .007]]));
    // fibre from the trays into the side channels and up
    const n = B.q ? 3 : 1; COMP.forEach((u, i) => { if (i === SLOT) return; [-1, 1].forEach((k) => { for (let c = 0; c < n; c++) { const Y1 = uy(u) + .014, x = k * (.16 - c * .0275 + (k > 0 ? -.045 : 0)), a = k * (.254 + (i % 6) * .0035), z = FACE - .012 - (i % 3) * .006; B.poly(bend([[x, Y1, FACE + .012], [x, Y1 - .002, FACE + .034 + c * .003], [k * .236, Y1 + .004 + c * .004, FACE + .030], [a, Y1 + .03, z + .004], [a, Math.min(2.2, Y1 + .3), z]], .02, B.q ? 4 : 2), { w: .0016, b: .2 }); } }); }); yield;
    [-1, 1].forEach((k) => { for (let i = 0; i < 6; i++) sweep(B, [[k * (.2535 + i * .0036), .4 + i * .05, FACE - .02 - (i % 3) * .006], [k * (.2535 + i * .0036), 2.2, FACE - .02 - (i % 3) * .006]], .0021, E(RUB, { s: .34, seg: 5 })); for (let q = 0; q < 9; q++) B.box(k * .262, .45 + q * .2, FACE - .02, .026, .008, .022, E(DK, { s: .2, e: 0 })); });
  }

  // =================================================================================================================== the tray
  const BY = .0085, BZ = .03, BXA = .108; // top of the boards above the tray's foot, middle of the boards, board A to the east, B to the west
  // small capacitor: dark body, bright ends. along x, or z with zz
  const cap = (B, x, y, z, l, w, h, zz) => { const a = l * .24, b = S(A.PLAIN, .2), e = S(A.PLAIN, .6), k = (l - a) / 2; if (zz) { B.box(x, y, z, w, h, l - 2 * a, b); B.box(x, y, z + k, w, h * 1.06, a, e); B.box(x, y, z - k, w, h * 1.06, a, e); } else { B.box(x, y, z, l - 2 * a, h, w, b); B.box(x + k, y, z, a, h * 1.06, w, e); B.box(x - k, y, z, a, h * 1.06, w, e); } };
  const SUBS = E(S(A.PCB, .08, .5, .002), { t: S(A.PCB, .085, 0, .002) }), RINGM = E(MET, { s: .74, e: .45, p: .45 });
  // one GPU package. Foot at y = 0
  const gpu = (B, hero) => {
    const W = .078, D = .080, y = .0018; sh(B, 0, .0004, 0, W, D, .006, .7); B.box(0, 0, 0, W, y, D, SUBS); ringf(B, 0, y, 0, W - .0012, D - .0012, .0025, W - .0125, D - .0125, .003, .0022, .00035, RINGM);
    // interposer, two dies, eight memory stacks
    const h = y + .0005, dw = .0325, dl = .0258, mw = .0108, ml = .0122, L = .0535, IW = dw + 2 * (mw + .0014) + .0018; B.box(0, y, 0, IW, .0005, L + .0012, S(A.PLAIN, .17, .5)); sh(B, 0, y + .0002, 0, IW, L + .0012, .0018, .6);
    [-1, 1].forEach((k) => bb(B, 0, h, k * (dl / 2 + .0003), dw, .0009, dl, .00012, E(S(A.PLAIN, .22, .6), { t: null, v: { s: .5 } })) && sheen(B, 0, k * (dl / 2 + .0003), dw - .00024, dl - .00024, h + .0009, .03, .03, S(A.DIE, .3, .7, .0048)));
    [-1, 1].forEach((k) => { for (let i = 0; i < 4; i++) bb(B, k * (dw / 2 + .0009 + mw / 2), h, (i - 1.5) * (ml + .0011), mw, .00092, ml, .00014, E(S(A.PLAIN, .2, .5), { t: null, v: { s: .6 } })) && sheen(B, k * (dw / 2 + .0009 + mw / 2), (i - 1.5) * (ml + .0011), mw - .00028, ml - .00028, h + .00092, .03, .03, E(MET, { s: .3, e: .8, p: .1 })); });
    // capacitors on the substrate round the interposer
    if (hero && B.q) { const r = S3D.rnd(7); for (let i = 0; i < 26; i++) [-1, 1].forEach((k) => { if (r() < .9) cap(B, -.0305 + i * .00244, y, k * .0302, .0016, .0009, .0007, 1); }); for (let i = 0; i < 24; i++) [-1, 1].forEach((k) => { if (r() < .9) cap(B, k * .0311, y, -.0273 + i * .00237, .0014, .0009, .0007, 0); }); }
    else for (let i = 0; i < 12; i++) [-1, 1].forEach((k) => { B.box(-.028 + i * .0051, y, k * .0305, .0025, .0007, .0012, SM); B.box(k * .0311, y, -.0245 + i * .0045, .0012, .0007, .0022, SM); });
  };
  // one coherent sheen over dies and stacks of a package
  const cpu = (B) => { const y = .0018; sh(B, 0, .0004, 0, .062, .058, .006, .7); B.box(0, 0, 0, .062, y, .058, SUBS); ringf(B, 0, y, 0, .061, .057, .0025, .049, .045, .003, .002, .00035, RINGM); sh(B, 0, y + .0003, 0, .029, .030, .003, .6); bb(B, 0, y, 0, .029, .0013, .030, .00014, E(S(A.PLAIN, .22, .6), { t: null, v: { s: .5 } })); sheen(B, 0, 0, .0287, .0297, y + .0013, .03, .03, S(A.DIE, .3, .7, .0036)); for (let i = 0; i < 9; i++) [-1, 1].forEach((k) => { B.box(-.019 + i * .00475, y, k * .0195, .0026, .0008, .0013, SM); B.box(k * .0205, y, -.016 + i * .004, .0013, .0008, .0026, SM); }); };
  // power stage: choke with bevels, driver, two capacitors; along x, driver towards +z (k = 1) or -z; zz: turned
  const stage = (B, x, z, k, zz) => { if (B.q) [-1, 1].forEach((i) => B.box(x + (zz ? 0 : i * .0042), 0, z + (zz ? i * .0042 : 0), zz ? .0046 : .0006, .0026, zz ? .0006 : .0046, S(A.PLAIN, .55))); const a = (dx, dz) => zz ? [x + dz * k, z + dx] : [x + dx, z + dz * k]; bb(B, x, 0, z, .0082, .0048, .0082, .0009, E(S(A.PLAIN, .075, .35), { v: { s: .26 } })); let p = a(0, .0092); B.box(p[0], 0, p[1], .0056, .0009, .0062, E(CHIP, { t: S(A.PLAIN, .07, .6) })); if (B.q) { p = a(-.0022, .0146); cap(B, p[0], 0, p[1], .0022, .0013, .0011, !zz); p = a(.0022, .0146); cap(B, p[0], 0, p[1], .0022, .0013, .0011, !zz); } };
  const board = (B, bare) => {
    const q = B.q, r = S3D.rnd(bare ? 17 : 23); B.box(0, -.002, 0, .205, .002, .51, E(S(A.PLAIN, .2, .5), { t: S(A.PCB, .05, .8, .0022) }));
    [-1, 1].forEach((k) => { B.at(k * .0505, 0, -.135, 0, () => { if (bare) gpu(B, 1); else B.box(0, 0, 0, .078, .0018, .080, SUBS); });
      for (let i = 0; i < 7; i++) { const x = k * .0505 + (i - 3) * .0112; stage(B, x, -.1865, -1); stage(B, x, -.0835, 1); } });
    for (let i = 0; i < 7; i++) stage(B, -.0035, -.135 + (i - 3) * .0112, 1, 1);
    B.at(0, 0, .002, 0, () => { if (bare) cpu(B); else B.box(0, 0, 0, .062, .0018, .058, SUBS); });
    // memory modules either side of the CPU
    [-1, 1].forEach((k) => [.0495, .0815].forEach((x) => { sh(B, k * x, .0005, .002, .0285, .066, .003, .6); bb(B, k * x, .0012, .002, .0285, .0012, .066, .0002, E(S(A.PLAIN, .16, .5), { t: S(A.PCB, .08, .6, .002) })); for (let i = 0; i < 4; i++) bb(B, k * x, .0024, .002 + (i - 1.5) * .0153, .0225, .0011, .0128, .0002, E(CHIP, { s: .055, e: .5 })); if (q) [-1, 1].forEach((j) => screw(B, k * x, .0024, .002 + j * .0315, .0014, 0)); }));
    for (let i = 0; i < 9; i++) stage(B, (i - 4) * .0112, .046, 1);
    // front half: converters with fins, tall capacitors, controllers, connectors
    for (let i = 0; i < 5; i++) { const x = (i - 2) * .038; sh(B, x, .0005, .092, .031, .024, .003, .5); bb(B, x, 0, .092, .031, .0085, .024, .0007, E(S(A.PLAIN, .17, .5), { t: FN(.24, .0031) })); } for (let i = 0; i < 14; i++) { const x = (i - 6.5) * .0138; B.cyl(x, 0, .1165, .0043, .009, { m: A.ROUND, s: .3, e: .3, seg: q ? 10 : 6, cap: 0 }); B.disc([x, .009, .1165], .0043, E(SAT, { s: .66, e: .5, seg: q ? 10 : 6 })); }
    const C = [[-.055, .155, .026], [.02, .152, .021], [.066, .158, .017]]; C.forEach(([x, z, w]) => { sh(B, x, .0005, z, w, w, .003, .6); B.box(x, 0, z, w, .001, w, S(A.PLAIN, .15, .4)); bb(B, x, .001, z, w * .7, .0014, w * .7, .0002, E(MET, { s: .4, p: .7 })); });
    for (let i = 0; i < (q ? 90 : 30); i++) { const x = -.096 + r() * .192, z = .13 + r() * .05; if (C.some((c) => Math.abs(c[0] - x) < .0165 && Math.abs(c[1] - z) < .0165)) continue; if (r() < .25) B.box(x, 0, z, .004, .0012, .0034, CHIP); else cap(B, x, 0, z, .002, .0011, .0009, r() < .5); }
    // drivers in rows, copper planes under the skin of the board
    [[-.094, -.03, .064, .083], [.03, .094, .064, .083], [-.094, .094, .1035, .1115], [-.094, -.026, .172, .19], [.036, .094, .172, .19]].forEach(([a, b, c, d]) => up(B, a, c, b, d, .0004, S(A.PCB, .1, .35, .002))); [[.136, 9], [.1815, 11]].forEach(([z, n]) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .186 / n; if (C.some((c) => Math.abs(c[0] - x) < .02 && Math.abs(c[1] - z) < .018)) continue; [-1, 1].forEach((k) => B.box(x, 0, z + k * .0042, .0072, .0006, .0012, S(A.PLAIN, .5))); B.box(x, 0, z, .0086, .0016, .0074, E(CHIP, { e: .6 })); } });
    [-.06, 0, .06].forEach((x) => { bb(B, x, 0, .2, .044, .0075, .0085, .0006, E(S(A.PLAIN, .1, .6), { t: FN(.32, .0014) })); }); [-.06, 0, .06].forEach((x) => bb(B, x, 0, .234, .05, .006, .02, .0008, E(MET, { s: .5 })));
    // connectors to the rack at the back
    [-.062, 0, .062].forEach((x) => { sh(B, x, .0004, -.2385, .05, .022, .004, .7); B.box(x, 0, -.2385, .05, .0085, .022, S(A.PLAIN, .06, .5)); [0, 1, 2].forEach((j) => bb(B, x, .0085, -.2455 + j * .007, .048, .003, .0052, .0005, E(S(A.PLAIN, .04, .5), { t: S(A.FIN, .4, .4, .0011) }))); [-1, 1].forEach((k) => bb(B, x + k * .0265, 0, -.2385, .004, .0135, .024, .0006, E(MET, { s: .5, e: .3 }))); });
    // bundles of traces from the packages to the connectors and to the processor, light running along a few
    if (bare && q) [-1, 1].forEach((k) => { for (let i = 0; i < 22; i++) { const x = k * .0505 + (i - 10.5) * .0011, X = k * .062 + (i - 10.5) * .0019, y = .00045, p = [[x, y, -.1762], [x, y, -.1975 - Math.abs(i - 10.5) * .0004], [X, y, -.2085 - Math.abs(i - 10.5) * .0004], [X, y, -.227]]; B.poly(p, { w: .0002, b: .55 }); const u = k * .0505 + (i - 10.5) * .0011, v = k * (.0025 + (k > 0 ? i : 21 - i) * .0011), c = -.0755 + (k > 0 ? i : 21 - i) * .00046, g = [[u, y, -.0945], [u, y, c], [v, y, c + .0365], [v, y, -.0272]]; B.poly(g, { w: .0002, b: .55 }); if (i % 5 === 2) { run(B, p, .05, .03, { px: 1, a: 0, tail: .3, b: .6 }); run(B, g, .06, .03, { px: 1, a: 0, tail: .3, b: .6 }); } } });
    // fixings
    [[-.097, -.215], [.097, -.215], [-.097, -.0605], [.097, -.0605], [-.097, .07], [.097, .07], [-.097, .245], [.097, .245]].forEach(([x, z]) => { B.disc([x, .0004, z], .0042, E(SAT, { s: .5, e: 0, seg: 10 })); screw(B, x, .0005, z, .0026, 0); });
    if (bare) [-1, 1].forEach((k) => [-1, 1].forEach((i) => [-1, 1].forEach((j) => screw(B, k * .0505 + i * .0425, 0, -.135 + j * .0435, .0021, .0045))));
  };
  // a cold plate: nickel block, raised lid, two fittings, four sprung screws
  const plate = (B, x, z, w, d, h) => {
    sh(B, x, .0006, z, w, d, .008, .8); slab(B, x, .0025, z, w, h * .45, d, .003, .0006, E(MET, { s: .42, p: .5, n2: .1 })); slab(B, x, .0025 + h * .45, z, w * .84, h * .55, d * .84, .004, .0012, E(MET, { s: .62, p: .3, n2: .16 })); [-1, 1].forEach((k) => up(B, x - w * .3, z + k * d * .3 - .0003, x + w * .3, z + k * d * .3 + .0003, .003 + h, S(A.PLAIN, .12)));
    [-1, 1].forEach((i) => [-1, 1].forEach((j) => screw(B, x + i * (w / 2 - .004), .0025 + h * .45, z + j * (d / 2 - .004), .0028, .0055)));
  };
  function* tray(B) {
    B.push().move(0, SY + .001, 0); const w = TW / 2, zb = -.285, L = FACE - .012 - zb, zm = (FACE - .012 + zb) / 2, q = B.q;
    // ---- chassis
    B.group("tr:base"); compute(B, 1); up(B, -w, zb, w, FACE - .012, .0015, E(SAT, { s: .14, p: .8, e: .4 })); B.quad([-w, 0, zb], [w, 0, zb], [w, 0, FACE - .012], [-w, 0, FACE - .012], S(A.PLAIN, .2, .5));
    [-1, 1].forEach((k) => { B.box(k * (w - .0008), 0, zm, .0016, .038, L, E(SAT, { s: .55, e: .7 })); B.box(k * (w - .0035), .038, zm, .007, .0012, L, E(SAT, { s: .66, e: .7, b: 1 })); for (let i = 0; i < 9; i++) screw(B, k * (w - .0035), .0392, zb + .04 + i * .09, .0018, 0); });
    B.box(0, 0, zb, TW, .012, .0016, E(SAT, { s: .5 })); yield;
    // drives: eight slim finned modules in a cage
    const z1 = FACE - .014, Z = z1 - .064; for (let i = 0; i < 8; i++) { const x = -.0535 + i * .0153; bb(B, x, .003, Z, .0118, .031, .122, .0008, E(S(A.PLAIN, .2, .5), { t: FN(.42, .0024) })); } [-1, 1].forEach((k) => B.box(k * .0645, .0015, Z, .0014, .036, .128, E(SAT, { s: .5 }))); B.box(0, .0015, Z - .068, .13, .03, .007, E(S(A.PLAIN, .16, .5), { t: FN(.4, .0024) })); [.038, -.03].forEach((k) => B.box(0, .0355, Z + k, .1304, .0014, .012, E(SAT, { s: .34, b: 1 }))); yield;
    // network cards: cages, heat sinks, memory
    const card = (x, n) => { sh(B, x, .0018, Z - .01, .122, .15, .006, .5); B.box(x, .005, Z - .01, .122, .0016, .148, E(S(A.PLAIN, .2, .4), { t: S(A.PCB, .07, .6, .002) })); const y = .0066; for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * .0275; bb(B, a, y, z1 - .029, .0235, .0125, .058, .0006, E(SAT, { s: .3, e: .55 })); for (let j = 0; j < 4 && q; j++) up(B, a - .008, z1 - .016 - j * .010, a + .008, z1 - .012 - j * .010, y + .0129, S(A.PLAIN, .03)); }
      [-1, 1].forEach((k) => { const a = x + k * .029; sh(B, a, y + .0004, z1 - .096, .046, .046, .003, .6); bb(B, a, y, z1 - .096, .046, .003, .046, .0004, E(MET, { s: .5 })); for (let i = 0; i < (q ? 13 : 7); i++) B.box(a + (i - (q ? 6 : 3)) * (q ? .0034 : .0065), y + .003, z1 - .096, .0011, .017, .044, E(MET, { s: .5, e: .3 })); [-1, 1].forEach((j) => screw(B, a + j * .0195, y, z1 - .096 + j * .0262, .0022, .004)); }); for (let i = 0; i < 9; i++) bb(B, x + (i - 4) * .0125, y, z1 - .134, .0095, .0012, .011, .0002, CHIP); };
    card(-.137, 4); card(.137, 3); yield;
    // baffle between the front and the boards, cables over it
    const z3 = .292; B.box(0, .0015, z3, TW - .004, .034, .0014, E(SAT, { s: .5, f: PF(.4, .006) })); B.box(0, .0355, z3 - .004, TW - .004, .0012, .010, E(SAT, { s: .62, b: 1 }));
    [-1, 1].forEach((k) => [.048, .108, .168].forEach((x, c) => { if (c) bb(B, k * x, .0066, .357, .019, .007, .010, .0006, E(S(A.PLAIN, .06, .6), { t: FN(.3, .0014) })); for (let j = 0; j < (q ? 7 : 3); j++) { const X = k * x + (j - 3) * .0022, y = .0379 + .0006 * (j % 2); hose(B, [[X, c ? .012 : .024, c ? .353 : .364], [X, y, .318], [X, y, .282], [X, .0165, .262]], .001, .015, E(RUB, { s: .3, seg: 5 })); } })); yield;
    // ---- boards
    B.group("tr:boards"); [1, -1].forEach((k) => { B.push().move(k * BXA, BY, BZ); board(B, k > 0); B.pop(); }); [-1, 0, 1].forEach((i) => hose(B, [[i * .0034, .0145, .283], [i * .0034, .0085, .27], [i * .0034, .0085, -.19], [i * .0034, .0125, -.224]], .0015, .01, E(RUB, { s: i ? .13 : .07, seg: 6 }), 2)); for (let i = 0; i < 6; i++) B.box(0, .007, -.17 + i * .082, .0115, .0036, .003, E(STL, { s: .3, e: 0 })); yield;
    // ---- cooling: plates on board B, hoses, manifold across the back, two quick disconnects
    B.group("tr:cooling"); B.push().move(-BXA, BY, BZ); [-1, 1].forEach((k) => plate(B, k * .0505, -.135, .086, .088, .015)); plate(B, 0, .002, .068, .064, .013); B.pop();
    const mz = [-.236, -.258], H = E(RUB, { s: .16, seg: q ? 10 : 6 }), bx = -BXA, fit = (x, y, z) => { steps(B, [x, y, z], [0, 1, 0], [[.0025, .0068, { s: .5 }], [.006, .0050], [.0015, .0062]]); return [x, y + .008, z]; };
    mz.forEach((z) => B.box(0, .0135, z, .40, .016, .016, E(MET, { s: .62, b: 1 })));
    [-1, 1].forEach((k) => [0, 1].forEach((i) => { const a = fit(bx + k * .0505 + (i ? .016 : -.016), BY + .0175, BZ - .135), z = mz[i]; hose(B, [a, [a[0], .0385, a[2]], [a[0], .0385, z], [a[0], .029, z]], .0044, .014, H); steps(B, [a[0], .0295, z], [0, 1, 0], [[.004, .0062]]); }));
    [0, 1].forEach((i) => { const k = i ? .009 : -.009, a = fit(bx + k * 1.6, BY + .0155, BZ + .002), z = mz[i]; hose(B, [a, [a[0], .0385, a[2]], [bx + k, .0385, a[2] - .05], [bx + k, .0385, z], [bx + k, .029, z]], .0042, .014, H); steps(B, [bx + k, .0295, z], [0, 1, 0], [[.004, .006]]); });
    [-1, 1].forEach((k) => steps(B, [k * .15, .0215, -.266], [0, 0, -1], [[.012, .0095], [.004, .0112], [.018, .0075]]));
    // coolant on its way: in through one hose of a plate, out through the other
    const flow = (x, yp, z, i, x0) => { const t = [[x0, .0305, mz[i]], [x0, .0432, mz[i] + .004], [x, .0432, z - .006], [x, yp, z]]; run(B, i ? t.reverse() : t, .09, .05, { px: 1.3, a: .06 }); }; [-1, 1].forEach((k) => [0, 1].forEach((i) => { const x = bx + k * .0505 + (i ? .016 : -.016); flow(x, .034, BZ - .131, i, x); })); [0, 1].forEach((i) => { const k = i ? .009 : -.009; flow(bx + k * 1.6, .031, BZ + .006, i, bx + k); });
    if (q) for (let i = 0; i < 8; i++) screw(B, -.19 + i * .0543, .0295, i % 2 ? mz[0] : mz[1], .0022, 0);
    B.pop(); yield;
  }

  // =================================================================================================================== the module
  const F = K.MY + .05, MT = K.MY + K.MH, RKX = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => -1.72 + i * .62), ZN = -1.39, XE = 6.88, PX = -3.5;
  // a technician with a hard hat and a lit tablet, 1.8 m
  const person = (B) => {
    const c = S(A.ROUND, .34), k = (o) => E(c, o), g = { seg: B.q ? 10 : 6 }; [-1, 1].forEach((i) => { bb(B, i * .095, 0, .04, .09, .07, .27, .025, S(A.PLAIN, .1)); hose(B, [[i * .095, .06, 0], [i * .1, .5, .015], [i * .085, .95, 0]], .078, .2, k({ s: .22, seg: 8 })); hose(B, [[i * .19, 1.43, 0], [i * .26, 1.12, .0], [i * .12, 1.12, .27]], .047, .09, k({ seg: 8 })); B.lathe(i * .1, 1.08, .28, [[.02, 0], [.045, .03], [.045, .07], [.01, .1]], k({ s: .6, seg: 6 })); });
    slab(B, 0, .88, 0, .34, .62, .23, .1, .07, S(A.PLAIN, .32)); up(B, -.12, -.118, .12, -.117, 1.2, c); B.rod([0, 1.48, 0], [0, 1.6, 0], .055, k({ s: .5 })); B.lathe(0, 1.54, .01, [[.04, 0], [.085, .06], [.1, .14], [.095, .2], [.06, .26]], k(E({ s: .6 }, g))); B.lathe(0, 1.7, 0, [[.135, 0], [.12, .02], [.115, .07], [.08, .13], [.001, .155]], k(E({ s: .85 }, g))); B.push().move(0, 1.13, .31).rotX(.7); B.box(0, 0, 0, .27, .014, .19, E(DK, { t: LED(.9) })); B.pop();
  };
  function* module(B) {
    const q = B.q, top = MT - .006; B.group("in:base");
    // floor of tiles, vented tiles along the cold aisle, soft dark under the row
    up(B, -XE, ZN, XE, 1.86, F, S(A.PLAIN, .17, .5, .6)); B.quad([-XE, K.MY, 1.86], [XE, K.MY, 1.86], [XE, F, 1.86], [-XE, F, 1.86], S(A.PLAIN, .3, .8)); for (let i = 0; i < 13; i++) up(B, -3 + i * .6 + .03, .66, -3 + i * .6 + .57, 1.17, F + .006, PF(.2, .03));
    B.foot(-3.36, -.55, 3.8, .55, .25, .7, F + .012); B.box(.45, F, .60, 5, .018, .016, LED(.9)); B.spill([-2.05, .61], [2.95, .61], [0, .8], .16, F + .016);
    // far wall: panels, light cove, a service gap behind it with two insulated pipes; both ends
    B.quad([-XE, F, ZN], [XE, F, ZN], [XE, top, ZN], [-XE, top, ZN], E(S(A.PLAIN, .17, .6, 1.2), { ao: [.35, .35, 1, 1] })); B.quad([-XE, 2.5, ZN + .008], [XE, 2.5, ZN + .008], [XE, 3.93, ZN + .008], [-XE, 3.93, ZN + .008], { m: A.SPILL, s: .3, ao: [0, 0, 1, 1] }); up(B, -XE, -1.45, XE, ZN, top, S(A.PLAIN, .5, .9)); up(B, -XE, -1.82, XE, -1.45, 3.62, S(A.PLAIN, .06)); fz(B, -XE, 3.62, XE, top, -1.82, S(A.PLAIN, .2, .5, 1.2)); up(B, -7, -1.9, 7, -1.82, top, S(A.PLAIN, .42, .9)); [-1.71, -1.56].forEach((z) => B.rod([-XE, 3.8, z], [XE, 3.8, z], .055, E(PIPE, { s: .5, seg: 8 })));
    fz(B, -XE, 3.93, XE, 3.965, ZN + .012, LED(.8)); fz(B, -XE, F, XE, F + .1, ZN + .012, S(A.PLAIN, .14, .7));
    B.quad([-XE, F, 1.86], [-XE, F, ZN], [-XE, top, ZN], [-XE, top, 1.86], E(S(A.PLAIN, .15, .6, 1.2), { ao: [.4, .4, 1, 1] })); B.quad([XE, F, ZN], [XE, F, 1.86], [XE, top, 1.86], [XE, top, ZN], S(A.PLAIN, .26, .7, 1.2)); [-1, 1].forEach((k) => up(B, k > 0 ? XE : -7, -1.82, k > 0 ? 7 : -XE, 1.88, top, S(A.PLAIN, .42, .9)));
    B.box(XE - .02, F, .55, .04, 2.3, 1.05, E(STL, { s: .4 })); B.box(XE - .05, F + 1, .55, .04, .05, .7, LT); yield;
    // glass partition of the electrical room with its doorway
    const post = (z) => B.box(PX, F, z, .035, 3.2, .035, E(DK, { e: .9 })), pane = (a, b) => { B.box(PX, F, (a + b) / 2, .035, .05, b - a, DK); B.quad([PX, F + .12, b], [PX, F + .12, a], [PX, F + 3.2, a], [PX, F + 3.2, b], GLS); };
    [ZN + .03, -.5, .38, 1.42, 1.83].forEach(post); pane(ZN, -.5); pane(-.5, .38); pane(1.42, 1.83); B.box(PX, F + 3.2, .235, .04, .04, 3.25, E(DK, { e: .95 })); B.box(PX, F + 2.17, .9, .035, .035, 1, DK); B.quad([PX, F + 2.21, 1.42], [PX, F + 2.21, .38], [PX, F + 3.2, .38], [PX, F + 3.2, 1.42], GLS);
    B.push().move(PX - .02, F, .41).rotY(-1.15); [.02, .94].forEach((z) => B.box(0, .02, z, .03, 2.1, .03, E(DK, { e: .9 }))); [.02, 2.08].forEach((y) => B.box(0, y, .48, .03, .03, .92, E(DK, { e: .9 }))); B.quad([0, .06, .94], [0, .06, .02], [0, 2.1, .02], [0, 2.1, .94], GLS); B.box(.05, .95, .86, .03, .3, .03, LT); B.pop(); yield;
    // supports of the overhead services: posts behind the row with arms
    [-2.03, -.79, .45, 1.69, 2.93].forEach((x) => { B.box(x, F, -.66, .05, 3.1, .05, E(STL, { s: .16 })); B.box(x, F + 3.06, -.13, .04, .04, 1.12, E(STL, { s: .2 })); [-.05, .30].forEach((z) => B.rod([x, F + (z > 0 ? 2.5 : 2.86), z], [x, F + 3.06, z], .008, E(MTS, { seg: 5 }))); B.box(x, F + 2.62, -.95, .04, .04, .6, E(STL, { s: .32 })); B.box(x, F + 2.86, -1.02, .04, .04, .74, E(STL, { s: .32 })); }); yield;
    B.at(4.35, F, .98, 2.5, () => person(B));
    yield* mPower(B); yield* mCool(B); yield* mCdu(B); yield* mNet(B); yield* mFire(B);
  }
  function* mPower(B) {
    B.group("in:power"); const r = S3D.rnd(3), zf = -.62; B.foot(-6.72, -1.36, -3.86, zf, .2, .7, F + .012);
    for (let i = 0; i < 4; i++) {
      const w = .7, x = -6.35 + i * .715, z = zf; B.box(x, F, (zf + ZN) / 2 + .01, w, 2.2, zf - ZN - .02, E(STL, { s: .27, e: .9, t: S(A.PLAIN, .22, .9) })); fz(B, x - .33, F + .03, x + .33, F + .13, z + .006, PF(.3, .02));
      const door = (y0, y1, s) => fb(B, x, F + (y0 + y1) / 2, z, w - .05, y1 - y0, .022, .006, E(STL, { s: s || .33, e: .8 }));
      if (i === 0 || i === 3) { door(.16, 1.0); fz(B, x - .24, F + .24, x + .24, F + .62, z + .03, E(K.Y.louvre, { p: .05, s: .3 })); door(1.03, 1.62, .4); fb(B, x, F + 1.32, z + .022, .3, .42, .05, .012, E(DK, { s: .16, e: .9 })); fb(B, x, F + 1.3, z + .07, .07, .2, .05, .01, E(LT, { s: .62 })); fz(B, x - .1, F + 1.46, x + .1, F + 1.5, z + .078, LED(.8)); door(1.65, 2.14); fz(B, x - .16, F + 1.8, x + .16, F + 2.02, z + .03, S(A.GLOW, .7, .9, .5)); }
      else { door(1.75, 2.14); for (let k = 0; k < 3; k++) { B.disc([x - .2 + k * .2, F + 1.95, z + .032], .065, { m: A.PLAIN, s: .8, e: .8, axis: "z", seg: 14 }); B.line([x - .2 + k * .2, F + 1.93, z + .04], [x - .2 + k * .2 + .035, F + 1.985, z + .04], { w: .008, b: .9 }); } for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) { const X = x - .163 + b * .326, Y = F + .3 + a * .31; fb(B, X, Y, z, .31, .29, .02, .005, E(STL, { s: .31, e: .75 })); fb(B, X - .03, Y, z + .02, .12, .17, .03, .006, E(DK, { s: .13, e: .8 })); fb(B, X - .03, Y + (a % 4 ? .03 : -.03), z + .05, .035, .06, .025, .004, E(LT, { s: .7, e: 0 })); fz(B, X + .09, Y + .07, X + .108, Y + .088, z + .024, LED(r() < .85 ? .95 : .3)); } }
    } yield;
    // battery cabinets along the west end
    for (let i = 0; i < 2; i++) { const z = .32 + i * .82; B.box(-6.52, F, z, .66, 2.05, .78, E(STL, { s: .22, e: .9 })); B.push().move(-6.19, F, z).rotY(PI / 2); fb(B, 0, 1.02, 0, .72, 1.96, .02, .006, E(STL, { s: .28, e: .8 })); for (let k = 0; k < 7; k++) { fb(B, 0, .3 + k * .22, .02, .6, .19, .014, .005, E(DK, { s: .15, e: .7 })); fz(B, .2, .3 + k * .22, .24, .31 + k * .22, .040, LED(.8)); fz(B, -.26, .24 + k * .22, .12, .36 + k * .22, .040, PF(.3, .02)); } fz(B, -.12, 1.84, .12, 1.93, .026, S(A.GLOW, .7, .8, .4)); B.pop(); }
    // busway from the board along the row, a tap-off box and a feed for every rack
    const y = F + 2.72, z = -.05, x1 = RKX[7] + .36; B.box(-5.2, F + 2.2, -1, .34, .1, .34, STL); B.box(-5.2, F + 2.3, -1, .13, .57, .2, E(STL, { s: .42 })); B.box(-5.2, y, -.5, .13, .15, 1.05, E(STL, { s: .42 })); B.box((x1 - 5.27) / 2, y, z, x1 + 5.27, .15, .11, E(S(A.PLAIN, .46, .95), { b: 1 })); [.035, .1].forEach((k) => fz(B, -5.27, y + k, x1, y + k + .012, z + .061, S(A.PLAIN, .16)));
    for (let k = 0; k < 7; k++) B.box(-4.6 + k * 1.24, y - .012, z, .09, .174, .135, E(S(A.PLAIN, .3, .8), { b: 1 })); B.flow([[-5.2, F + 2.3, -.88], [-5.2, y + .165, -.88], [-5.2, y + .165, z], [x1, y + .165, z]], { px: 1.6, b: .9, sp: 1.1, per: 1, tail: .4, a: .25 });
    RKX.forEach((x) => { fb(B, x, y - .02, z + .055, .22, .24, .15, .012, E(STL, { s: .3, e: .9 })); fz(B, x + .06, y + .05, x + .078, y + .068, z + .21, LED(.95)); fb(B, x - .04, y - .04, z + .205, .05, .09, .02, .005, E(LT, { s: .6, e: 0 })); hose(B, [[x, y - .14, z + .13], [x, y - .3, z + .13], [x + .12, F + 2.42, -.18], [x + .12, F + 2.27, -.18]], .02, .12, RUB, 3); }); yield;
  }
  function* mCool(B) {
    B.group("in:manifolds"); const H = [[F + 2.7, -.82, -.14], [F + 2.94, -1.08, .14]], xa = -2.7, xb = RKX[7] + .42, q = B.q, rad = .068;
    H.forEach(([y, z, dx], i) => {
      B.rod([xa, y, z], [xb, y, z], rad, E(PIPE, { seg: q ? 16 : 8 })); steps(B, [xb, y, z], [1, 0, 0], [[.03, rad * 1.5], [.05, rad * .8], [.02, rad * 1.2]]); for (let k = 0; k < 5; k++) { const x = -2.1 + k * 1.24; B.rod([x, y, z], [x + .035, y, z], rad * 1.42, E(PIPE, { s: .56, cap: 1, seg: q ? 14 : 8 })); if (q) B.rod([x + .045, y, z], [x + .08, y, z], rad * 1.42, E(PIPE, { s: .56, cap: 1, seg: 14 })); }
      run(B, i ? [[xb, y + rad, z + .03], [xa, y + rad, z + .03]] : [[xa, y + rad, z + .03], [xb, y + rad, z + .03]], .6, .25, { px: 1.6 });
      RKX.forEach((x) => { // a drop to every rack: tee, ball valve with its lever, hose to the rack's coupling
        const X = x + dx, yb = F + HX + .11; steps(B, [X, y - rad * .6, z], [0, -1, 0], [[.07, .03], [.02, .042], [.07, .034, { s: .5 }], [.02, .042]], { seg: 7 }); B.box(X + (i ? .06 : -.06), y - .15, z + .035, .13, .014, .03, E(LT, { s: .75, e: 0, b: 1 })); hose(B, [[X, y - .2, z], [X, y - .32, z], [X, yb + .05, -.46], [X, yb - .02, -.46]], .021, .12, E(RUB, { s: .22, seg: q ? 8 : 6 }), 3); });
    }); yield;
  }
  function* mCdu(B) {
    B.group("in:cdu"); const q = B.q, x = -2.72, w = 1.2, h = 2.24; B.push().move(x, F, 0);
    // cabinet frame, open at the front
    B.box(0, 0, 0, w, .1, 1.1, E(DK, { s: .14 })); B.box(0, h - .06, 0, w, .06, 1.1, E(STL, { s: .24, b: 1 })); [-1, 1].forEach((k) => { B.box(k * (w / 2 - .02), .1, .525, .04, h - .16, .05, STL); B.box(k * (w / 2 - .008), .1, -.02, .016, h - .16, 1.04, E(STL, { s: .2 })); }); fz(B, -w / 2, .1, w / 2, h - .06, -.3, S(A.PLAIN, .5, .3, .4)); B.quad([-.58, .3, -.29], [.58, .3, -.29], [.58, h - .1, -.29], [-.58, h - .1, -.29], { m: A.SPILL, s: .4, ao: [0, 0, 1, 1] }); fz(B, -.55, h - .085, .55, h - .07, .45, LED(.9));
    // upper door with screen, gauges, lamps
    fb(B, 0, h - .3, .53, w - .1, .42, .025, .008, E(STL, { s: .32, e: .9 })); fz(B, -.48, h - .44, -.14, h - .17, .5605, BLK); fz(B, -.465, h - .425, -.155, h - .185, .565, S(A.LED, .16)); for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 14; i++) p.push([-.45 + i * .02, h - .38 + k * .055 + .016 * Math.sin(i * 1.3 + k * 2), .568]); B.poly(p, { w: .005, b: .95 }); }
    for (let i = 0; i < 3; i++) { const X = .02 + i * .17; B.disc([X, h - .27, .5605], .062, { m: A.PLAIN, s: .16, e: .9, axis: "z", seg: 18 }); B.disc([X, h - .27, .565], .05, { m: A.PLAIN, s: .8, e: .6, axis: "z", seg: 18 }); B.quad([X - .004, h - .275, .57], [X + .004, h - .275, .57], [X + .026 - i * .02, h - .235, .57], [X + .018 - i * .02, h - .235, .57], BLK); } for (let i = 0; i < 4; i++) fz(B, .04 + i * .1, h - .41, .055 + i * .1, h - .395, .5605, LED(i === 2 ? .4 : .95)); yield;
    // two pumps, left
    const pp = E(PIPE, { seg: q ? 12 : 8 }), g18 = { seg: q ? 18 : 10 };
    [-.42, -.14].forEach((X) => { B.box(X, .1, .22, .2, .1, .3, DK); steps(B, [X, .2, .22], [0, 1, 0], [[.17, .1, { s: .5 }], [.03, .115], [.06, .06], [.02, .1]], g18); B.lathe(X, .48, .22, [[.085, 0], [.085, .34], [.07, .37]], E(FN(.42, .012), g18)); B.lathe(X, .85, .22, [[.09, 0], [.09, .05], [.03, .07]], E(RND, E({ s: .5 }, g18))); B.box(X, .62, .32, .1, .11, .05, E(STL, { s: .5 })); hose(B, [[X, .29, .3], [X, .29, .42], [X, 1.15, .42], [X, 1.3, .3], [X, 1.62, .3]], .036, .08, pp); B.rod([X, 1.02, .42], [X, 1.08, .42], .055, E(PIPE, { cap: 1, seg: 12 })); B.box(X, 1.05, .48, .13, .016, .03, E(LT, { s: .75, e: 0 })); }); B.rod([-.55, 1.62, .3], [.46, 1.62, .3], .05, E(PIPE, g18));
    // plate heat exchanger, right
    B.box(.3, .1, .16, .32, .06, .42, DK); B.box(.3, .16, .36, .3, 1.05, .04, E(STL, { s: .42, e: .9 })); [.5, .84].forEach((y) => fb(B, .3, y, .38, .3, .05, .022, .006, E(STL, { s: .5 }))); B.box(.3, .16, .14, .27, 1.02, .4, FN(.5, .012)); [-1, 1].forEach((i) => { [.3, .7, 1.1].forEach((y) => B.rod([.3 + i * .165, y, -.1], [.3 + i * .165, y, .41], .012, E(MTS, { cap: 1, seg: 8 }))); [.32, 1.02].forEach((y, j) => { const X = .3 + i * .08; steps(B, [X, y, .38], [0, 0, 1], [[.02, .055], [.04, .036]]); hose(B, j ? [[X, y, .44], [X, y, .48], [X, 1.45, .48], [X, 1.62, .3]] : [[X, y, .44], [X, y, .48], [.3 + i * .22, y, .48], [.3 + i * .22, .12, .48]], .032, .06, pp); }); }); B.lathe(.47, 1.3, .2, [[.06, 0], [.07, .04], [.07, .26], [.02, .3]], E(RND, { s: .5, seg: 14 })); yield;
    // pipes: to the headers, and up to the roof
    B.pop(); [[-3.0, F + 2.7, -.82], [-2.6, F + 2.94, -1.08]].forEach(([X, y, Z]) => { hose(B, [[X, F + h, -.35], [X, y, -.35], [X, y, Z], [-2.45, y, Z]], .066, .16, E(PIPE, { seg: q ? 14 : 8 })); B.rod([X, F + h, -.35], [X, F + h + .04, -.35], .1, E(PIPE, { cap: 1 })); });
    [-3.05, -2.62].forEach((X, i) => { const g = E(PIPE, { seg: q ? 16 : 8 }); B.rod([X, F + h, .2], [X, MT - .03, .2], .075, g); [F + h, F + h + .55, MT - .07].forEach((y) => B.rod([X, y, .2], [X, y + .04, .2], .115, E(g, { cap: 1, s: .56 }))); B.box(X, F + h + .42, .32, .2, .02, .035, E(LT, { s: .75, e: 0 })); run(B, i ? [[X, MT, .278], [X, F + h, .278]] : [[X, F + h, .278], [X, MT, .278]], .4, .25); }); yield;
  }
  function* mNet(B) {
    B.group("in:network"); const q = B.q, x = 3.42, w = .8; B.push().move(x, F, 0); B.box(0, 0, 0, w, .1, 1.1, DK); B.box(0, .1, -.05, w, HX - .1, 1, E(DK, { s: .13, e: .95, f: null })); [-1, 1].forEach((k) => B.box(k * (w / 2 - .02), .1, .5, .04, HX - .1, .1, E(STL, { s: .22, e: .9 }))); B.box(0, HX - .04, .5, w, .04, .1, STL); fz(B, -.36, .1, .36, HX - .04, .4, S(A.PLAIN, .05));
    for (let i = 0; i < 20; i++) { const y = .16 + i * .1, k = i % 4; if (k === 3) { fz(B, -.3, y, .3, y + .07, .432, PF(.2, .01)); continue; } B.box(0, y, .42, .6, .08, .04, E(PLT, { s: k ? .15 : .24, k: null })); fz(B, -.27, y + .042, .2, y + .072, .445, S(A.PORT, .42, .3, .02)); fz(B, -.27, y + .008, .2, y + .038, .445, S(A.PORT, .36, .3, .02)); fz(B, .24, y + .03, .255, y + .045, .445, LED(.9)); }
    const r = S3D.rnd(12); if (q) for (let i = 0; i < 46; i++) { const k = i % 2 ? 1 : -1, y = .2 + r() * 1.7, X = -.25 + r() * .43, a = k * (.325 + r() * .025); B.poly(bend([[X, y, .445], [X, y - .02, .49], [a, y - .05, .5], [a, y + .15, .47], [a, 2.1, .46]], .05, 3), { w: .005, b: .34 }); }
    fz(B, -.38, .1, .38, HX - .04, .56, S(A.GLASS, .04, .6)); B.box(-.365, .95, .575, .012, .3, .02, LT); B.pop(); yield;
    // fibre tray over the row: ladder, bundles, a waterfall into every rack
    const y = F + 2.46, z = .30, a = -2.05, b = 3.75; [-1, 1].forEach((k) => B.box((a + b) / 2, y, z + k * .15, b - a, .07, .012, E(S(A.PLAIN, .44, .9), { b: 1 }))); for (let X = a + .1; X < b; X += q ? .2 : .4) B.box(X, y + .008, z, .03, .014, .29, E(S(A.PLAIN, .3, .4), { b: 1 }));
    for (let i = 0; i < (q ? 7 : 4); i++) { const p = []; for (let k = 0; k <= 18; k++) p.push([a + .08 + (b - a - .3) * k / 18, y + .036 + (i % 2) * .018, z - .105 + i * .034 + .006 * Math.sin(k * 1.1 + i * 2)]); sweep(B, p, .0145, E(RUB, { s: i % 3 ? .3 : .5, seg: 6 })); if (i === 3 || i === 1) B.flow(p.map((v) => [v[0], v[1] + .016, v[2]]), { px: 1.2, b: 1, sp: 1.8, per: 1, tail: .25, a: .06 }); }
    [...RKX, 3.42].forEach((X) => { for (let i = 0; i < (q ? 4 : 2); i++) hose(B, [[X - .28 + i * .05, y + .06, z - .02], [X - .16 + i * .05, y + .075, z + .05], [X - .06 + i * .04, y + .02, z + .1], [X - .06 + i * .04, F + HX, z + .06]], .008, .06, E(RUB, { s: .42, seg: 5 }), 2); }); yield;
  }
  function* mFire(B) {
    B.group("in:fire"); const q = B.q, z = ZN + .22, P = E(PIPE, { s: .62, seg: q ? 10 : 6 }), g = { seg: q ? 22 : 12 }, X3 = [4.86, 5.24, 5.62]; B.foot(4.7, z - .15, 5.8, z + .15, .14, .7, F + .012);
    X3.forEach((x) => { B.lathe(x, F, z, [[.12, 0], [.145, .03], [.145, 1.36], [.13, 1.46], [.09, 1.53], [.045, 1.56]], E(S(A.ROUND, .52, .4), g)); B.lathe(x, F + .95, z, [[.1465, 0], [.1465, .16]], E(S(A.ROUND, .2, .8), g)); steps(B, [x, F + 1.55, z], [0, 1, 0], [[.05, .035], [.07, .05, { s: .5 }], [.03, .03]]); B.disc([x, F + 1.64, z + .075], .03, { m: A.PLAIN, s: .85, e: .8, axis: "z", seg: 12 }); B.rod([x, F + 1.64, z + .03], [x, F + 1.64, z + .074], .03, E(MTS, { seg: 10 })); hose(B, [[x + .04, F + 1.64, z], [x + .13, F + 1.64, z], [x + .13, F + 1.95, z], [x + .13, F + 2.02, z]], .018, .07, E(RUB, { s: .24 })); });
    [.45, 1.2].forEach((y) => { B.box(5.24, F + y, z - .17, 1.2, .05, .03, STL); if (q) X3.forEach((x) => { const p = []; for (let i = 0; i <= 10; i++) p.push([x + Math.cos(i * PI / 10) * .149, F + y + .025, z + Math.sin(i * PI / 10) * .149]); B.poly(p, { w: .02, b: .6 }); }); });
    const y = 3.8, Z = ZN + .13; B.rod([4.86, F + 2.04, z], [5.85, F + 2.04, z], .032, E(P, { cap: 1 })); hose(B, [[5.5, F + 2.04, z], [5.5, y, z], [5.5, y, Z], [-6.3, y, Z]], .027, .1, P); [5, 3.1, 1.2, -.7, -2.6, -4.5, -6.1].forEach((x) => { steps(B, [x, y, Z], [0, -1, 0], [[.09, .014], [.03, .03], [.035, .042, { s: .7 }]]); B.box(x + .3, y - .03, Z - .07, .03, .06, .13, STL); });
    [4.1, 2.1, .2, -1.7, -3.9, -5.4].forEach((x) => { B.box(x, y - .02, Z + .02, .02, .02, .28, E(STL, { e: 0 })); steps(B, [x, y - .02, Z + .17], [0, -1, 0], [[.02, .055, { s: .6, m: A.ROUND }], [.03, .035, { s: .4, m: A.ROUND }]]); B.light(x, y - .075, Z + .17, .03, .9, { k: 1, ph: (x + 9) % 1 }); });
    B.box(6.35, F + 1.3, ZN + .07, .4, .5, .12, E(STL, { s: .4 })); fz(B, 6.22, F + 1.58, 6.48, F + 1.72, ZN + .136, S(A.GLOW, .7, .8, .3)); for (let i = 0; i < 4; i++) fz(B, 6.22 + i * .07, F + 1.42, 6.245 + i * .07, F + 1.445, ZN + .136, LED(i ? .5 : .95)); yield;
  }

  const HERO = 4, TZ = .72, GX = BXA - .0505;
  S3D.inside = {
    // the tools and shared parts, for other rack types
    h: { E, S, DK, BLK, STL, LT, PLT, SM, CHIP, MET, MTS, SAT, RND, RUB, PIPE, GLS, LED, PF, FN, SUBS, RINGM, bb, fb, fz, up, sh, rr, slab, ringf, qn, nf, sheen, run, bend, sweep, hose, steps, screw, cage, handle, cap, gpu, cpu, stage, plate, U, Y0, ZF, ZB, FACE, TW, TH, HX, uy },
    module, rack, rackOpen, tray, hero: HERO, slot: SLOT, out: TZ, racks: RKX.map((x) => [x, F, 0]),
    pins: {
      module: { power: [-5.3, F + 1.6, -.58], racks: [RKX[2], F + 1.3, .6], manifolds: [1.2, F + 2.9, -.95], cdu: [-2.72, F + 1.2, .56], coolers: [2, MT + 4.6, 0], network: [3.42, F + 1.5, .58], fire: [5.24, F + 1.2, -1] },
      rack: { compute: [.1, uy(31.5), .55], switch: [.1, uy(17.5), .55], power: [-.1, uy(38), .55], cooling: [-.14, HX + .05, -.46] }
    },
    views: {
      module: { d: { t: [.45, 3.75, 0], yaw: .40, pitch: .50, hw: 8.2, hh: 6.4, fov: 26 }, p: { t: [.45, 3.75, 0], yaw: .40, pitch: .5, hw: 8.1, hh: 6, fov: 28 } },
      rack: { d: { t: [-.03, 1.55, .5], yaw: .42, pitch: .28, hw: .7, hh: .95, fov: 28 }, p: { t: [-.03, 1.55, .5], yaw: .42, pitch: .28, hw: .6, hh: .97, fov: 30 } },
      tray: { d: { t: [-.005, SY + .01, .855], yaw: .55, pitch: .78, hw: .47, hh: .415, fov: 28 }, p: { t: [0, SY + .01, .85], yaw: .5, pitch: .8, hw: .42, hh: .42, fov: 30 } },
      gpu: { d: { t: [GX + .008, SY + BY + .004, BZ - .135 + TZ - .002], yaw: .56, pitch: .70, hw: .074, hh: .064, fov: 26 }, p: { t: [GX, SY + BY + .004, BZ - .135 + TZ], yaw: .5, pitch: .85, hw: .06, hh: .064, fov: 28 } }
    },
    aisle: [[-5.2, .4, 2.1, .7], [-1.8, .9, 1.8, .7], [.7, .9, 1.8, .7], [3.2, .9, 1.8, .7], [5.6, .2, 2, .6], [0, -1.1, 4, .35]]
  };
})();
