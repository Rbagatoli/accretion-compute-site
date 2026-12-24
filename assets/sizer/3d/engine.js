/* Site model, the 3D engine. Plain WebGL2, no library. Black and white only: every colour comes from the section's own background and ink,
   so the picture follows the site's black/white switch.
   - S3D.Builder  records things in metres: faces, lines, lights, flowing light lines, particles, moving parts, labels.
   - S3D.createJob(canvas)  makes the renderer. Each recorded group becomes a mesh that can stand in many places, each with its own cut, so a
     yard can grow and shrink piece by piece. Edges and panel lines are drawn per pixel: sharp from the whole site down to one chip.
   World axes: x east, y up, z south. */
(function () {
  "use strict";
  const S3D = window.S3D = window.S3D || {};

  // ------------------------------------------------------------------------------------------------------------------- math
  const M = S3D.M = {
    id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    persp(fovy, asp, n, f, sx, sy) { const k = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = k / asp; o[5] = k; o[8] = -sx; o[9] = -sy; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    ortho(r, n, f) { const o = new Float32Array(16); o[0] = 1 / r; o[5] = 1 / r; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
    look(e, t) {
      let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = zz, xz = -zx, xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl;
      const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
      return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
    },
    // translate * rotY * rotX * rotZ * scale
    trs(x, y, z, ry, rx, rz, s) {
      ry = ry || 0; rx = rx || 0; rz = rz || 0; s = s == null ? 1 : s;
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
      return new Float32Array([(cy * cz + sy * sx * sz) * s, cx * sz * s, (-sy * cz + cy * sx * sz) * s, 0, (-cy * sz + sy * sx * cz) * s, cx * cz * s, (sy * sz + cy * sx * cz) * s, 0, sy * cx * s, -sx * s, cy * cx * s, 0, x, y, z, 1]);
    },
    at(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
  };
  S3D.rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s & 0xfffff) / 0x100000; };
  S3D.smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ------------------------------------------------------------------------------------------------------------------- materials
  // m: material, s: shade 0..1 (how light the surface is), e: edge line strength 0..1, p: parameter (see each)
  const MAT = S3D.MAT = {
    PLAIN: 0,   // flat panel;            p = panel grid in metres (0 = none)
    ROUND: 1,   // curved, rim light;     p = panel grid in metres
    GLOW: 2,    // lit window;            p = mullion spacing in metres
    RACK: 3,    // racks, lit and running (u along the row, v up)
    FAN: 4,     // turning fan (use B.fan)
    LOUVRE: 5,  // horizontal slats;      p = slat pitch in metres
    CORR: 6,    // vertical ribs;         p = rib pitch in metres
    WATER: 7,   // flowing water;         p = speed m/s (v runs downstream)
    FALL: 8,    // white falling water;   p = speed m/s (v runs down)
    MESH: 9,    // see-through wire mesh (fences);  p = mesh size in metres
    GLASS: 10,  // see-through panel
    GROUND: 11, // paving, gravel;        p = panel grid in metres
    DAM: 12,    // cast concrete;         p = lift height in metres (every third line stronger)
    LED: 13,    // plain light, no edges
    FINE: 14,   // like PLAIN for small things; p = panel grid in metres, down to 2 mm
    PERF: 15,   // perforated sheet;      p = hole pitch in metres
    METAL: 16,  // bare metal that mirrors a dark studio; p = 0 mirror .. 1 satin
    PCB: 17,    // circuit board;         p = pattern size in metres
    SHADE: 18,  // see-through dark, for the soft shadow round the foot of things (strength s, fades with ao)
    SPILL: 19,  // see-through light on the ground in front of lit windows (strength s, fades with ao)
    DIE: 20,    // bare silicon;          p = core size in metres
    PORT: 21,   // a row of network ports with lamps; p = pitch in metres
    FIN: 22     // fine fins, braid;      p = pitch in metres (along u)
  };
  const PSCALE = [0.1, 0.1, 0.1, 0.1, 0.1, 0.02, 0.02, 0.2, 0.2, 0.02, 0.1, 0.1, 0.1, 0.1, .002, .0005, .004, .0005, 1, 1, .0002, .001, .0002];

  // ------------------------------------------------------------------------------------------------------------------- growing buffers
  class Grow {
    constructor(words) { this.w = words; this.n = 0; this.cap = 512; this.alloc(); }
    alloc() { const o = this.f, ab = new ArrayBuffer(this.cap * this.w * 4); this.f = new Float32Array(ab); this.b = new Uint8Array(ab); this.i = new Int8Array(ab); if (o) this.f.set(o); }
    next() { if (this.n >= this.cap) { this.cap *= 2; this.alloc(); } return (this.n++) * this.w; }
    data() { return this.f.subarray(0, this.n * this.w); }
  }
  class Group {
    constructor(name) { this.name = name; this.F = new Grow(9); this.I = []; this.T = new Grow(9); this.TI = []; this.L = new Grow(8); this.S = new Grow(8); this.W = new Grow(13); this.y0 = 1e9; this.y1 = -1e9; }
  }

  // ------------------------------------------------------------------------------------------------------------------- the builder
  class Builder {
    /* q: 1 = desktop detail, 0 = phone detail (fewer sides on round things, no hairline extras) */
    constructor(q) {
      this.q = q == null ? 1 : q; this.groups = {}; this.order = []; this.g = null; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.stack = [];
      this.st = { m: 0, s: .34, e: .6, p: 0 }; this.emitters = []; this.pools = []; this.labels = []; this.partList = {}; this.group("base");
    }
    group(name) { if (!this.groups[name]) { this.groups[name] = new Group(name); this.order.push(name); } this.g = this.groups[name]; return this; }
    /* a moving part: geometry in its own metres round its own origin; the scene's tick() places it: S.part(name).set(i, x, y, z, rotY, rotX, rotZ, scale) */
    part(name, fn) { const g = this.g, m = this.m; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.group("part:" + name); this.partList[name] = 1; fn(this); this.g = g; this.m = m; return this; }
    // ---- transform stack
    push() { this.stack.push(this.m.slice()); return this; }
    pop() { this.m = this.stack.pop(); return this; }
    _mul(b) { const a = this.m, o = new Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); } this.m = o; return this; }
    move(x, y, z) { return this._mul([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); }
    rotY(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); }
    rotX(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
    rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
    scale(k) { return this._mul([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0]); }
    at(x, y, z, ry, fn) { this.push().move(x, y, z); if (ry) this.rotY(ry); fn(this); return this.pop(); }
    P(p) { const m = this.m; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; }
    _k() { const m = this.m; return Math.hypot(m[0], m[4], m[8]); }
    // ---- style: the default for everything drawn after it
    style(o) { this.st = Object.assign({ m: 0, s: .34, e: .6, p: 0 }, o); return this; }
    _s(o) { return o ? Object.assign({}, this.st, o) : this.st; }
    _v(G, x, y, z, nx, ny, nz, ao, u, v, su, sv, st) {
      const m = this.m, k = G.next(), f = G.f, X = m[0] * x + m[1] * y + m[2] * z + m[3], Y = m[4] * x + m[5] * y + m[6] * z + m[7], Z = m[8] * x + m[9] * y + m[10] * z + m[11];
      let a = m[0] * nx + m[1] * ny + m[2] * nz, b = m[4] * nx + m[5] * ny + m[6] * nz, c = m[8] * nx + m[9] * ny + m[10] * nz; const l = Math.hypot(a, b, c) || 1;
      f[k] = X; f[k + 1] = Y; f[k + 2] = Z; const i = (k + 3) * 4; G.i[i] = a / l * 127; G.i[i + 1] = b / l * 127; G.i[i + 2] = c / l * 127; G.i[i + 3] = ao * 127;
      f[k + 4] = u; f[k + 5] = v; f[k + 6] = su; f[k + 7] = sv; const j = (k + 8) * 4, B = G.b;
      B[j] = st.m; B[j + 1] = Math.min(255, st.s * 255); B[j + 2] = Math.min(255, st.e * 255); B[j + 3] = Math.min(255, Math.round((st.p || 0) / PSCALE[st.m]));
      if (Y < this.g.y0) this.g.y0 = Y; if (Y > this.g.y1) this.g.y1 = Y; return G.n - 1;
    }
    _buf(st) { return st.m === MAT.MESH || st.m === MAT.GLASS || st.m === MAT.SHADE || st.m === MAT.SPILL ? [this.g.T, this.g.TI] : [this.g.F, this.g.I]; }
    /* four corners, anticlockwise seen from outside; u runs a->b, v runs a->d (in metres).
       o: style + {ao: [a,b,c,d] or number, su/sv: 0 = no edge line on those sides, u0/v0: offset for a continuous pattern, two: both sides} */
    quad(a, b, c, d, o) {
      const st = this._s(o), [G, I] = this._buf(st), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (!nx && !ny && !nz) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; }
      const n = st.n || [nx, ny, nz], L = Math.hypot(ux, uy, uz) || Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]), H = Math.hypot(vx, vy, vz), u0 = st.u0 || 0, v0 = st.v0 || 0, su = st.su == null ? L : st.su, sv = st.sv == null ? H : st.sv;
      const ao = Array.isArray(st.ao) ? st.ao : [st.ao == null ? 1 : st.ao, st.ao == null ? 1 : st.ao, st.ao == null ? 1 : st.ao, st.ao == null ? 1 : st.ao];
      const k = this._v(G, a[0], a[1], a[2], n[0], n[1], n[2], ao[0], u0, v0, su, sv, st);
      this._v(G, b[0], b[1], b[2], n[0], n[1], n[2], ao[1], u0 + L, v0, su, sv, st); this._v(G, c[0], c[1], c[2], n[0], n[1], n[2], ao[2], u0 + L, v0 + H, su, sv, st); this._v(G, d[0], d[1], d[2], n[0], n[1], n[2], ao[3], u0, v0 + H, su, sv, st);
      I.push(k, k + 1, k + 2, k, k + 2, k + 3);
      if (st.two) this.quad(b, a, d, c, Object.assign({}, o, { two: 0, n: null }));
      return this;
    }
    /* a strip of quads between two polylines (a[i] left, b[i] right going along); smooth across the joints; v runs along */
    strip(a, b, o) {
      let v = 0; const st = o || {};
      for (let i = 0; i < a.length - 1; i++) {
        const l = Math.hypot(a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1], a[i + 1][2] - a[i][2]);
        this.quad(a[i], b[i], b[i + 1], a[i + 1], Object.assign({ sv: 0 }, st, { v0: v })); v += l;
      }
      return this;
    }
    /* box: x, z centre, y base; w along x, h up, d along z. o: style; per side styles t (top) f (+z) k (-z) l (-x) r (+x), null = leave out; b: 1 adds the underside */
    box(x, y, z, w, h, d, o) {
      o = o || {}; const X0 = x - w / 2, X1 = x + w / 2, Z0 = z - d / 2, Z1 = z + d / 2, Y = y + h, base = Object.assign({}, o); delete base.t; delete base.f; delete base.k; delete base.l; delete base.r; delete base.b;
      const lo = o.ao == null ? .62 : o.ao, S = (k) => Object.assign({}, base, { ao: [lo, lo, 1, 1] }, o[k]);
      if (o.t !== null) this.quad([X0, Y, Z1], [X1, Y, Z1], [X1, Y, Z0], [X0, Y, Z0], Object.assign({}, base, { ao: 1 }, o.t));
      if (o.f !== null) this.quad([X0, y, Z1], [X1, y, Z1], [X1, Y, Z1], [X0, Y, Z1], S("f"));
      if (o.k !== null) this.quad([X1, y, Z0], [X0, y, Z0], [X0, Y, Z0], [X1, Y, Z0], S("k"));
      if (o.l !== null) this.quad([X0, y, Z0], [X0, y, Z1], [X0, Y, Z1], [X0, Y, Z0], S("l"));
      if (o.r !== null) this.quad([X1, y, Z1], [X1, y, Z0], [X1, Y, Z0], [X1, Y, Z1], S("r"));
      if (o.b) this.quad([X0, y, Z0], [X1, y, Z0], [X1, y, Z1], [X0, y, Z1], Object.assign({}, base, { ao: .5 }));
      return this;
    }
    /* the soft dark foot of anything that stands on the ground: a footprint x0..x1, z0..z1 and a rim of w metres that fades out */
    foot(x0, z0, x1, z1, w, s, y) {
      y = y == null ? .05 : y; const st = { m: MAT.SHADE, s: s == null ? .5 : s, su: 0, sv: 0, e: 0 }, q = (a, b, c, d, ao) => this.quad(a, b, c, d, Object.assign({}, st, { ao })), X0 = x0 - w, X1 = x1 + w, Z0 = z0 - w, Z1 = z1 + w;
      q([x0, y, Z1], [x1, y, Z1], [x1, y, z1], [x0, y, z1], [0, 0, 1, 1]); q([x1, y, Z0], [x0, y, Z0], [x0, y, z0], [x1, y, z0], [0, 0, 1, 1]); q([X0, y, z0], [X0, y, z1], [x0, y, z1], [x0, y, z0], [0, 0, 1, 1]); q([X1, y, z1], [X1, y, z0], [x1, y, z0], [x1, y, z1], [0, 0, 1, 1]);
      [[x0, z1, X0, Z1], [x1, z1, X1, Z1], [x1, z0, X1, Z0], [x0, z0, X0, Z0]].forEach((k) => q([k[0], y, k[1]], [k[2], y, k[1]], [k[0] + (k[2] - k[0]) * .7, y, k[1] + (k[3] - k[1]) * .7], [k[0], y, k[3]], [1, 0, 0, 0])); return this;
    }
    /* a soft round pool of light on the ground, under a lamp */
    glow(x, z, r, s, y) { y = y == null ? .1 : y; const n = this.q ? 14 : 9; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; [[0, .45, 1, .52], [.45, 1, .52, 0]].forEach((k) => { const P = (t, q) => [x + Math.cos(t) * r * q, y, z - Math.sin(t) * r * q]; this.quad(P(a, k[1]), P(b, k[1]), P(b, k[0]), P(a, k[0]), { m: MAT.SPILL, s: s == null ? .12 : s, su: 0, sv: 0, e: 0, ao: [k[3], k[3], k[2], k[2]], n: [0, 1, 0] }); }); } return this; }
    /* a soft dark spot under a tree or a post */
    shade(x, z, r, s, y) { const n = 7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, P = (t) => [x + Math.cos(t) * r, y, z - Math.sin(t) * r]; this.quad(P(a), P(b), [x, y, z], [x, y, z], { m: MAT.SHADE, s, su: 0, sv: 0, e: 0, ao: [0, 0, 1, 1], n: [0, 1, 0] }); } return this; }
    /* light that falls out of windows onto the ground: from the wall line a-b outwards by d (x, z), fading */
    spill(a, b, d, s, y) { y = y == null ? .07 : y; return this.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0] + d[0], y, b[1] + d[1]], [a[0] + d[0], y, a[1] + d[1]], { m: MAT.SPILL, s: s == null ? .16 : s, su: 0, sv: 0, e: 0, ao: [1, 1, 0, 0] }); }
    /* gable roof over a box footprint, ridge along x (or z with o.z) */
    gable(x, y, z, w, d, rise, o) {
      o = o || {}; if (o.z) return this.at(x, y, z, Math.PI / 2, () => this.gable(0, 0, 0, d, w, rise, Object.assign({}, o, { z: 0 })));
      const a = w / 2, b = d / 2; this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y + rise, z], [x - a, y + rise, z], o); this.quad([x + a, y, z - b], [x - a, y, z - b], [x - a, y + rise, z], [x + a, y + rise, z], o);
      this.tri([x + a, y, z + b], [x + a, y, z - b], [x + a, y + rise, z], o); return this.tri([x - a, y, z - b], [x - a, y, z + b], [x - a, y + rise, z], o);
    }
    tri(a, b, c, o) { return this.quad(a, b, c, c, Object.assign({ su: 0 }, o)); }
    _seg(r, o) { return (o && o.seg) || Math.max(6, Math.round((this.q ? 14 : 10) * Math.min(2.6, .6 + Math.sqrt(r) * .42))); }
    /* surface of revolution round a vertical axis: prof = [[radius, height], ...] from bottom to top. o: seg, flat (hard edges between bands), arc: [from, to] */
    lathe(x, y, z, prof, o) {
      const st = this._s(Object.assign({ m: MAT.ROUND }, o)), [G, I] = this._buf(st); let R = 0; prof.forEach((p) => { R = Math.max(R, p[0]); }); const n = this._seg(R, o), arc = (o && o.arc) || [0, Math.PI * 2]; let v = 0;
      for (let k = 0; k < prof.length - 1; k++) {
        const [r0, h0] = prof[k], [r1, h1] = prof[k + 1], sl = Math.hypot(r1 - r0, h1 - h0) || 1e-6, band = [];
        const nn = (i) => { if (st.flat) return [(h1 - h0) / sl, (r0 - r1) / sl]; const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; };
        const n0 = nn(k), n1 = nn(k + 1), last = k === prof.length - 2, first = k === 0, sv = st.flat || (first && last) ? sl : 0;
        for (let i = 0; i <= n; i++) {
          const t = arc[0] + (arc[1] - arc[0]) * i / n, c = Math.cos(t), s = Math.sin(t), u = t * R, ao0 = first ? (st.ao == null ? .7 : st.ao) : 1;
          band.push(this._v(G, x + c * r0, y + h0, z + s * r0, c * n0[0], n0[1], s * n0[0], ao0, u, sv ? 0 : v, 0, sv, st), this._v(G, x + c * r1, y + h1, z + s * r1, c * n1[0], n1[1], s * n1[0], 1, u, sv ? sl : v + sl, 0, sv, st));
        }
        for (let i = 0; i < n; i++) { const a = band[i * 2], b = band[i * 2 + 1], c = band[i * 2 + 2], d = band[i * 2 + 3]; I.push(a, b, c, c, b, d); }
        v += sl;
      }
      return this;
    }
    /* upright cylinder; o: r2 top radius, cap: 0 for none, seg, top: style of the cap */
    cyl(x, y, z, r, h, o) {
      o = o || {}; const r2 = o.r2 == null ? r : o.r2; this.lathe(x, y, z, [[r, 0], [r2, h]], o);
      if (o.cap !== 0 && r2 > .02) this.disc([x, y + h, z], r2, Object.assign({}, o, { m: MAT.PLAIN, ao: 1 }, o.top)); return this;
    }
    /* flat disc facing up (or facing +z / +x with o.axis) */
    disc(c, r, o) {
      const st = this._s(o), [G, I] = this._buf(st), n = this._seg(r, o) + (r > 3 ? 8 : 0), ax = st.axis || "y", ao = st.ao == null ? 1 : st.ao;
      const pos = (a, b) => ax === "y" ? [c[0] + a, c[1], c[2] - b] : ax === "z" ? [c[0] + a, c[1] + b, c[2]] : [c[0], c[1] + b, c[2] - a], N = ax === "y" ? [0, 1, 0] : ax === "z" ? [0, 0, 1] : [1, 0, 0];
      const k = this._v(G, c[0], c[1], c[2], N[0], N[1], N[2], ao, 0, 0, r, -1, st);
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r, p = pos(a, b); this._v(G, p[0], p[1], p[2], N[0], N[1], N[2], ao, a, b, r, -1, st); if (i) I.push(k, k + i, k + i + 1); }
      return this;
    }
    /* flat ring facing up between two radii */
    ring(x, y, z, r0, r1, o) { return this.lathe(x, y, z, [[r1, 0], [r0, 0.001]], Object.assign({ m: MAT.PLAIN, flat: 1, ao: 1 }, o)); }
    /* a turning fan in a cowl, facing up */
    fan(x, y, z, r, o) { this.lathe(x, y, z, [[r * 1.05, 0], [r * 1.05, r * .3]], Object.assign({ s: .4, e: .8, ao: 1, seg: this.q ? 18 : 12 }, o)); return this.disc([x, y + r * .3, z], r * 1.05, Object.assign({ m: MAT.FAN, s: .5, e: .9, seg: this.q ? 18 : 12 }, o && o.fan)); }
    /* a round bar between any two points */
    rod(a, b, r, o) {
      const st = this._s(Object.assign({ m: MAT.ROUND }, o)), [G, I] = this._buf(st), n = (o && o.seg) || Math.max(5, Math.min(this.q ? 16 : 10, Math.round(5 + Math.sqrt(r) * 7))); let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      let ux, uy, uz; if (Math.abs(dy) > .9) { ux = 1; uy = 0; uz = 0; } else { ux = 0; uy = 1; uz = 0; } let px = uy * dz - uz * dy, py = uz * dx - ux * dz, pz = ux * dy - uy * dx; const pl = Math.hypot(px, py, pz); px /= pl; py /= pl; pz /= pl; const qx = dy * pz - dz * py, qy = dz * px - dx * pz, qz = dx * py - dy * px, r2 = o && o.r2 != null ? o.r2 : r; let k0 = 0;
      for (let i = 0; i <= n; i++) {
        const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), nx = px * c + qx * s, ny = py * c + qy * s, nz = pz * c + qz * s;
        const k = this._v(G, a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, 1, t * r, 0, 0, l, st); this._v(G, b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz, 1, t * r, l, 0, l, st); if (!i) k0 = k; else I.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
      if (o && o.cap) { const mk = (p, N, sg) => { const c = this._v(G, p[0], p[1], p[2], N[0], N[1], N[2], 1, 0, 0, r, -1, st); for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, cc = Math.cos(t) * r, ss = Math.sin(t) * r; this._v(G, p[0] + px * cc + qx * ss, p[1] + py * cc + qy * ss, p[2] + pz * cc + qz * ss, N[0], N[1], N[2], 1, cc, ss, r, -1, st); if (i) { if (sg > 0) I.push(c, c + i, c + i + 1); else I.push(c, c + i + 1, c + i); } } }; mk(b, [dx, dy, dz], 1); mk(a, [-dx, -dy, -dz], -1); }
      return this;
    }
    /* a pipe along points; o.flange: a flange ring every so many metres; o.post: supports down to that height */
    pipe(pts, r, o) {
      o = o || {}; for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], e = i ? r * .9 : 0; this.rod([a[0] - d[0] * e, a[1] - d[1] * e, a[2] - d[2] * e], b, r, o);
        if (o.flange && this.q) for (let s = o.flange * .5; s < l; s += o.flange) this.rod([a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s], [a[0] + d[0] * (s + r * .35), a[1] + d[1] * (s + r * .35), a[2] + d[2] * (s + r * .35)], r * 1.45, Object.assign({}, o, { cap: 1 }));
        if (o.post != null && Math.abs(d[1]) < .3) for (let s = Math.min(l / 2, 2); s < l; s += o.every || 6) { const x = a[0] + d[0] * s, y = a[1] + d[1] * s, z = a[2] + d[2] * s; if (y - r - o.post > .15) this.box(x, o.post, z, .18, y - r * .6 - o.post, .18, { s: .3, e: .4 }); }
      }
      return this;
    }
    // ---- lines. w: real thickness in metres (thin things fade out with distance); without w an always one-pixel line. b: brightness 0..1
    line(a, b, o) {
      const G = this.g.L, k = G.next(), f = G.f, p = this.P(a), q = this.P(b); f[k] = p[0]; f[k + 1] = p[1]; f[k + 2] = p[2]; f[k + 3] = q[0]; f[k + 4] = q[1]; f[k + 5] = q[2]; f[k + 6] = ((o && o.w) || 0) * this._k(); f[k + 7] = o && o.b != null ? o.b : .7;
      this.g.y0 = Math.min(this.g.y0, p[1], q[1]); this.g.y1 = Math.max(this.g.y1, p[1], q[1]); return this;
    }
    poly(pts, o) { for (let i = 0; i < pts.length - 1; i++) this.line(pts[i], pts[i + 1], o); if (o && o.closed) this.line(pts[pts.length - 1], pts[0], o); return this; }
    /* handrail along points (walkways, stairs, tank tops) */
    rail(pts, o) {
      o = Object.assign({ h: 1.1, every: 2, w: .05, b: .75 }, o); const up = (p, h) => [p[0], p[1] + h, p[2]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / o.every)); this.line(up(a, o.h), up(b, o.h), o); if (this.q) this.line(up(a, o.h * .52), up(b, o.h * .52), { w: o.w * .7, b: o.b * .8 });
        for (let k = 0; k <= n; k += 1) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; this.line(p, up(p, o.h), { w: o.w, b: o.b }); }
      }
      return this;
    }
    /* square lattice mast or boom from a to b: side w0 at a, w1 at b, n panels */
    lattice(a, b, w0, w1, n, o) {
      o = Object.assign({ w: .09, b: .8 }, o); let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; let u = Math.abs(dy) > .9 ? [1, 0, 0] : [0, 1, 0]; let px = u[1] * dz - u[2] * dy, py = u[2] * dx - u[0] * dz, pz = u[0] * dy - u[1] * dx; const pl = Math.hypot(px, py, pz); px /= pl; py /= pl; pz /= pl; const qx = dy * pz - dz * py, qy = dz * px - dx * pz, qz = dx * py - dy * px;
      const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, c) => { const t = i / n, w = (w0 + (w1 - w0) * t) / 2, k = C[c % 4]; return [a[0] + dx * l * t + (px * k[0] + qx * k[1]) * w, a[1] + dy * l * t + (py * k[0] + qy * k[1]) * w, a[2] + dz * l * t + (pz * k[0] + qz * k[1]) * w]; };
      for (let c = 0; c < 4; c++) { this.line(at(0, c), at(n, c), { w: o.w * 1.5, b: o.b }); for (let i = 0; i < n; i++) { this.line(at(i, c), at(i + 1, c + 1), o); if (this.q) this.line(at(i, c + 1), at(i + 1, c), o); this.line(at(i + 1, c), at(i + 1, c + 1), o); } }
      return this;
    }
    ladder(a, h, o) { const x = a[0], y = a[1], z = a[2], ax = (o && o.axis) === "z", d = .25, p = (s, k) => ax ? [x, y + k, z + s] : [x + s, y + k, z]; this.line(p(-d, 0), p(-d, h), { w: .05, b: .7 }); this.line(p(d, 0), p(d, h), { w: .05, b: .7 }); if (this.q) for (let k = .4; k < h; k += .5) this.line(p(-d, k), p(d, k), { w: .035, b: .6 }); return this; }
    /* straight stair with handrails: from (x,y,z) rising h over a run r in +x (turn it with at()) */
    stair(x, y, z, h, r, w, o) {
      const n = Math.max(3, Math.round(h / (this.q ? .22 : .5))); for (let i = 0; i < n; i++) this.box(x + r * (i + .5) / n, y + h * (i + 1) / n - .06, z, r / n * 1.05, .06, w, { s: .45, e: .5, ao: 1 });
      [-w / 2, w / 2].forEach((k) => { this.line([x, y, z + k], [x + r, y + h, z + k], { w: .16, b: .7 }); this.rail([[x, y, z + k], [x + r, y + h, z + k]], { every: 1.6 }); }); return this;
    }
    /* a walkway deck with rails both sides: along x from x0 to x1 at height y */
    deck(x0, x1, y, z, w, o) { this.box((x0 + x1) / 2, y - .12, z, Math.abs(x1 - x0), .12, w, Object.assign({ s: .4, e: .7, ao: 1, b: 1 }, o)); this.rail([[x0, y, z - w / 2], [x1, y, z - w / 2]]); return this.rail([[x0, y, z + w / 2], [x1, y, z + w / 2]]); }
    // ---- light
    /* a small lamp: r = halo radius in metres, b brightness */
    light(x, y, z, r, b, o) { const G = this.g.S, k = G.next(), f = G.f, p = this.P([x, y, z]); f[k] = p[0]; f[k + 1] = p[1]; f[k + 2] = p[2]; f[k + 3] = r * this._k(); f[k + 4] = b == null ? .8 : b; f[k + 5] = (o && o.k) || 0; f[k + 6] = (o && o.ph) || 0; f[k + 7] = (o && o.min) || 1.2; return this; }
    /* light on the ground and on everything near it (up to 6 per scene) */
    pool(x, z, r, b) { const p = this.P([x, 0, z]); this.pools.push([p[0], p[2], r * this._k(), b]); return this; }
    /* light that travels along a path: gas, power, data. px: line width on screen, sp: metres a second (negative = backwards), per: metres between pulses, tail 0..1, a: brightness of the resting line */
    flow(pts, o) {
      o = Object.assign({ px: 1.6, b: 1, sp: 14, per: 40, tail: .5, a: .25 }, o); const G = this.g.W, P = pts.map((p) => this.P(p)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); const T = L[P.length - 1] || 1;
      for (let i = 0; i < P.length - 1; i++) { const k = G.next(); G.f.set([P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], L[i], L[i + 1], o.b, o.px, o.sp, o.per + Math.min(.99, o.tail), o.a + Math.floor(Math.min(9999, T)) * 10], k); }
      return this;
    }
    /* crisp particles: born between A and B, speed V, gravity G (y), J0 spread at birth, J1 spread at the end, life s, size m, n count, b brightness, turb wobble in metres */
    emit(o) { o = Object.assign({ V: [0, 1, 0], G: 0, J0: .5, J1: 3, life: 3, size: .3, n: 200, b: .5, turb: 0, W: [0, 0, 0] }, o); o.A = this.P(o.A); o.B = this.P(o.B || [0, 0, 0]); if (!arguments[0].B) o.B = o.A; const z = this.P([0, 0, 0]), v = this.P(o.V); o.V = [v[0] - z[0], v[1] - z[1], v[2] - z[2]]; const K = this._k(); o.G *= K; o.J0 *= K; o.J1 *= K; o.size *= K; o.turb *= K; o.W = o.W.map((x) => x * K); o.g = this.g.name; o.n = Math.round(o.n * (this.q ? 1 : .55)); this.emitters.push(o); return this; }
    /* a place on the scene that can carry a label or a card */
    label(key, x, y, z, o) { this.labels.push(Object.assign({ key, p: this.P([x, y, z]), g: this.g.name }, o)); return this; }
  }
  S3D.Builder = Builder;
  // ------------------------------------------------------------------------------------------------------------------- shaders
  const COMMON = `
uniform vec3 uBg; uniform vec3 uInk; uniform float uDark; uniform vec3 uCam; uniform float uTime; uniform vec4 uFocus; uniform vec4 uSky; uniform vec2 uRes; uniform float uDpr;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fogK(vec3 p){ return 1. - smoothstep(uFocus.z, uFocus.w, length(p.xz - uFocus.xy)); }
vec3 sky(){ vec2 q = gl_FragCoord.xy / uRes - uSky.xy; q.x *= uRes.x / uRes.y; float g = exp(-dot(q * vec2(.62, 1.), q * vec2(.62, 1.)) / (uSky.z * uSky.z)) * uSky.w; return uDark > .5 ? uBg + vec3(.62, .66, .72) * g : mix(uBg, vec3(.80, .82, .85), g * 1.4); }
vec3 tone(float l){ return uDark > .5 ? mix(uBg, vec3(.945, .957, .975), 1. - exp(-l * 1.32)) : mix(vec3(.50, .52, .55), vec3(1.), 1. - exp(-l * 3.4)); }
vec3 fin(vec3 c){ return c + (hash(gl_FragCoord.xy + fract(uTime) * 17.) - .5) / 255.; }
`;
  const LIGHT = `
uniform vec3 uKey; uniform vec4 uPool[12]; uniform mat4 uSM0; uniform mat4 uSM1; uniform highp sampler2DShadow uS0; uniform highp sampler2DShadow uS1; uniform vec2 uShOn; uniform vec2 uShPx;
float shadow(vec3 p, float nl){
  vec3 q = (uSM1 * vec4(p, 1.)).xyz * .5 + .5; float s = 1.;
  if (uShOn.y > .5 && q.x > .01 && q.x < .99 && q.y > .01 && q.y < .99 && q.z < .999) {
    float b = .0007 + .0020 * (1. - nl); vec2 t = vec2(.85 * uShPx.y); s = 0.;
    s += texture(uS1, vec3(q.xy, q.z - b)) * .2; s += .1 * (texture(uS1, vec3(q.xy + t * vec2(-1, -.4), q.z - b)) + texture(uS1, vec3(q.xy + t * vec2(1, .4), q.z - b)) + texture(uS1, vec3(q.xy + t * vec2(-.4, 1), q.z - b)) + texture(uS1, vec3(q.xy + t * vec2(.4, -1), q.z - b)));
    s += .1 * (texture(uS1, vec3(q.xy + t * vec2(-1.7, 1.3), q.z - b)) + texture(uS1, vec3(q.xy + t * vec2(1.7, -1.3), q.z - b)) + texture(uS1, vec3(q.xy + t * vec2(1.3, 1.7), q.z - b)) + texture(uS1, vec3(q.xy + t * vec2(-1.3, -1.7), q.z - b)));
  } else if (uShOn.x > .5) { q = (uSM0 * vec4(p, 1.)).xyz * .5 + .5; if (q.x > .01 && q.x < .99 && q.y > .01 && q.y < .99) s = texture(uS0, vec3(q.xy, q.z - .0016 - .003 * (1. - nl))); }
  return s;
}
float pools(vec3 p){ float a = 0.; for (int i = 0; i < 12; i++) { vec2 d = p.xz - uPool[i].xy; float k = max(0., 1. - dot(d, d) / (uPool[i].z * uPool[i].z)); a += uPool[i].w * k * k; } return a; }
`;
  const FV = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec2 aS; layout(location=4) in uvec4 aM;
uniform mat4 uVP; uniform mat4 uM;
out vec3 vP; out vec3 vL; out vec3 vN; out vec2 vU; flat out vec2 vS; flat out uvec4 vM; out float vAo;
void main(){ vec4 w = uM * vec4(aP, 1.); vP = w.xyz; vL = aP; vN = mat3(uM) * aN.xyz; vAo = aN.w; vU = aU; vS = aS; vM = aM; gl_Position = uVP * w; }`;
  const FF = `#version 300 es
precision highp float; precision highp int;
in vec3 vP; in vec3 vL; in vec3 vN; in vec2 vU; flat in vec2 vS; flat in uvec4 vM; in float vAo; out vec4 oc;
uniform vec4 uCut; uniform float uCutG; uniform float uCw; uniform float uBlend; uniform float uHi; uniform float uDim; uniform float uNo; uniform float uIn;` + COMMON + LIGHT + `
float gl1(float u, float fw, float g, float w){ float k = fw / g; float d = abs(fract(u / g + .5) - .5) / max(k, 1e-5); return clamp(w * .5 + .5 - d, 0., 1.) * (1. - smoothstep(.10, .30, k)); }
/* what bare metal mirrors: a dark studio with three soft lights */
float studio(vec3 r){ float up = r.y * .5 + .5, a = smoothstep(.55, .72, dot(r, normalize(vec3(-.55, .75, .38)))) * 1.25, b = smoothstep(.80, .90, dot(r, normalize(vec3(.72, .55, .42)))) * .75, c = smoothstep(.93, .97, r.y) * .5; return .05 + .16 * up * up + a + b + c; }
void main(){
  vec2 dx = dFdx(vU), dy = dFdy(vU); vec2 fw = sqrt(dx * dx + dy * dy) + 1e-7; float rl = length(vU), fr = length(vec2(dFdx(rl), dFdy(rl))) + 1e-7;
  float q = dot(vL, uCut.xyz) - uCut.w; if (q > 0.) discard;
  int m = int(vM.x); float s = float(vM.y) / 255., ed = float(vM.z) / 255., p = float(vM.w);
  float fk = fogK(vP); if (fk <= 0.) discard;
  if (m == 18 || m == 19) { float a = s * vAo * fk; if (m == 19) a *= uDark > .5 ? 1. : 0.; oc = vec4(m == 18 ? vec3(uDark > .5 ? 0. : .10) : uInk, clamp(a, 0., 1.)); return; }
  float lw = 1.15 * uDpr, e = 0., big;
  if (vS.y < 0.) { e = clamp(lw * .5 + .5 - (vS.x - rl) / fr, 0., 1.); big = vS.x / fr; }
  else {
    big = 1e3;
    if (vS.x > 0.) { e = clamp(lw * .5 + .5 - min(vU.x, vS.x - vU.x) / fw.x, 0., 1.); big = vS.x / fw.x; }
    if (vS.y > 0.) { e = max(e, clamp(lw * .5 + .5 - min(vU.y, vS.y - vU.y) / fw.y, 0., 1.)); big = min(big, vS.y / fw.y); }
  }
  e *= smoothstep(2.5 * uDpr, 9. * uDpr, big);
  vec3 N = normalize(vN), V = normalize(uCam - vP); float nl = dot(N, uKey), sh = nl > 0. ? shadow(vP + N * uNo, nl) : 0.;
  float nv = abs(dot(N, V)), pl = pools(vP);
  float amb = .15 + .13 * N.y + .07 * max(dot(N, normalize(vec3(.75, .1, .5))), 0.) + uIn * (.10 + .10 * N.y + .08 * max(dot(N, V), 0.)), key = max(nl, 0.) * sh;
  float l = (amb + key * .98) * mix(1., vAo, .75) + pl * (.55 + .45 * abs(N.y)), E = 0., ln = 0., al = 1.;
  if (m == 0 || m == 1 || m == 11 || m == 14) {
    float g = m == 14 ? p * .002 : p * .1; if (g > 0.) ln = max(gl1(vU.x, fw.x, g, .75 * uDpr), gl1(vU.y, fw.y, g, .75 * uDpr)) * .42;
    if (m == 1) { float rim = pow(1. - nv, 3.); l += rim * .55; vec3 H = normalize(uKey + V); l += pow(max(dot(N, H), 0.), 46.) * 1.1 * sh; }
    if (m == 11) { vec2 w = vP.xz; float fd = length(fwidth(w)); l *= .84 + .20 * vn(w * .35) + .16 * mix(vn(w * 2.3), .5, clamp(fd * 1.2, 0., 1.)) + .10 * mix(vn(w * 9.), .5, smoothstep(.02, .12, fd)); }
  } else if (m == 2) {
    float g = max(p * .1, .3); vec2 id = floor(vU / g); float pane = max(gl1(vU.x, fw.x, g, 1.6 * uDpr), vS.y > 0. ? gl1(vU.y, fw.y, g * 1.6, 1.2 * uDpr) : 0.);
    E = s * (.80 + .20 * hash(id + 3.)) * (1. - pane * .8) * (.82 + .18 * smoothstep(0., 1., vS.y > 0. ? vU.y / vS.y : 1.)); l *= .2; ed *= .8;
  } else if (m == 3) {
    float W = .72, id = floor(vU.x / W), fx = fract(vU.x / W), lod = smoothstep(.10, .30, fw.x), r = hash(vec2(id, floor(vP.z) + .5));
    float slot = floor(vU.y / .115), fy = fract(vU.y / .115), lodv = smoothstep(.03, .085, fw.y);
    float body = smoothstep(.04, .07, fx) * smoothstep(.96, .93, fx);
    float led = step(.32, fy) * step(fy, .62) * step(.12, fx) * step(fx, .52 + .34 * hash(vec2(id, slot)));
    float bl = .55 + .45 * step(.35, fract(hash(vec2(id * 1.7, slot)) + uTime * (.12 + .5 * hash(vec2(slot, id)))));
    float seq = .75 + .5 * pow(.5 + .5 * sin(uTime * 1.1 - vU.x * .10 + vP.z * .6), 6.);
    E = s * seq * body * mix(led * bl * 1.15, .30, lodv); E = mix(E, s * seq * (.46 + .3 * r) * (.55 + .45 * step(.3, fract(vU.y / .62))), lod); l *= .25;
    ln = (1. - body) * (1. - lod) * .25;
  } else if (m == 4) {
    float a = atan(vU.y, vU.x), r = rl / vS.x, lod = smoothstep(.10, .35, fr / vS.x);
    float b = .5 + .5 * sin(a * 5. + r * 2.2 + uTime * (7.5 + 1.5 * hash(floor(vP.xz / 3.)))); b = smoothstep(.35, .62, b) * step(.2, r) * step(r, .93);
    float hub = 1. - smoothstep(.17, .2, r); float ring = max(gl1(r, fr / vS.x, .19, .7 * uDpr), 0.) * .5;
    l = l * mix(.18 + .75 * b + hub * .8, .62, lod); ln = ring * (1. - lod);
  } else if (m == 5 || m == 6) {
    float g = max(p * .02, .04), u = m == 5 ? vU.y : vU.x, k = (m == 5 ? fw.y : fw.x) / g, f = fract(u / g), lod = smoothstep(.22, .6, k);
    l *= mix(m == 5 ? .38 + 1.05 * f : .62 + .7 * smoothstep(.25, .45, f) * smoothstep(.95, .75, f), .9, lod);
  } else if (m == 7) {
    float sp = p * .2, t = uTime * sp; vec2 u = vU; u.x += (vn(vec2(u.x * .12, (u.y - t) * .03)) - .5) * 3.; float n = vn(vec2(u.x * .6, (u.y - t) * .045)) * .6 + vn(vec2(u.x * 1.9, (u.y - t * 1.25) * .11)) * .4;
    float fine = vn(vec2(u.x * 3.1 + n * 2., (u.y - t * 1.1) * .45)); float bank = vS.x > 0. ? 1. - smoothstep(0., 9., min(u.x, vS.x - u.x)) : 0.;
    float k = smoothstep(.58, .64, n + bank * .10) * (1. - smoothstep(.66, .72, n + bank * .1)), fz = 1. - smoothstep(.14, .85, fw.x);
    vec3 nn = normalize(vec3((fine - .5) * .22, 1., (n - .5) * .3)); float fres = pow(1. - max(dot(nn, V), 0.), 4.);
    l = s * .10 + s * k * .55 * fz + s * smoothstep(.76, .80, fine) * .4 * fz + fres * .34 * uSky.w * 2.2 + pl * .22 * (.5 + fine) + key * .015; e = 0.;
  } else if (m == 8) {
    float sp = p * .2, t = uTime * sp; vec2 u = vU; float a = vn(vec2(u.x * 1.1, (u.y - t) * .05)), b = vn(vec2(u.x * 3.3 + 9., (u.y - t * 1.18) * .13)), c = vn(vec2(u.x * 8. + 4., (u.y - t * 1.35) * .32));
    float w = a * .42 + b * .36 + c * .30; float lo = smoothstep(.36, .64, w); l = .16 + s * lo * (.65 + .6 * key) + pl * .3; E = s * smoothstep(.58, .74, w) * .55; e = 0.;
  } else if (m == 9) {
    float g = max(p * .02, .05); vec2 d = vec2(vU.x + vU.y, vU.x - vU.y) / g, f2 = fw / g; float k = max(f2.x, f2.y), a = max(1. - smoothstep(.0, .09 + k, abs(fract(d.x) - .5) * 1.0), 1. - smoothstep(.0, .09 + k, abs(fract(d.y) - .5)));
    al = mix(a * .5, .10, smoothstep(.25, .6, k)) * s; e *= .8; al = max(al, e * ed); l = .8;
  } else if (m == 10) { al = s * .5 + pow(1. - nv, 3.) * .3; al = max(al, e * ed); l = .5 + l; }
  else if (m == 12) {
    float g = max(p * .1, .5); float a = max(gl1(vU.x, fw.x, g * 3., .85 * uDpr) * .6, max(gl1(vU.y, fw.y, g, .7 * uDpr) * .34, gl1(vU.y, fw.y, g * 5., .8 * uDpr) * .5)); ln = a;
    float st = vn(vec2(vU.x * .33, vU.y * .035)) * .6 + vn(vec2(vU.x * 1.4, vU.y * .07)) * .4; l *= .72 + .5 * st; l *= .94 + .12 * hash(floor(vec2(vU.x / (g * 3.), vU.y / g)));
  } else if (m == 13) { E = s; e = 0.; l = 0.; }
  else if (m == 15) {   // perforated sheet: round holes in a staggered grid
    float g = max(p * .0005, .001); vec2 w = vU / g; w.x += .5 * mod(floor(w.y), 2.); vec2 c = fract(w) - .5; float k = max(fw.x, fw.y) / g, h = 1. - smoothstep(.34 - k * .7, .34 + k * .7, length(c)); h = mix(h, .36, smoothstep(.35, .9, k)); l = l * (1. - h * .86) + h * .012;
  } else if (m == 16) { // bare metal, plated or brushed; p = how brushed
    float ro = p * .004; vec3 R = reflect(-V, N); R.x += (vn(vec2(vU.y * 900., vU.x * 9.)) - .5) * ro * .5 * (1. - smoothstep(.0008, .004, fw.y)); float r = studio(normalize(mix(R, N, ro * .45))); l = l * .38 + r * (.55 + .45 * sh) * mix(1., vAo, .8) + pow(1. - nv, 4.) * .35; if (uDark < .5) l = .75 * (1. - exp(-l));   // in the white look bright metal keeps its shape
  } else if (m == 17) { // circuit board: traces, pads and vias
    float g = max(p * .0005, .002); vec2 w = vU / g, id = floor(w), c = fract(w); float k = max(fw.x, fw.y) / g, h = hash(id), lod = 1. - smoothstep(.12, .45, k), u = h < .5 ? c.y : c.x;
    float tr = (1. - smoothstep(.05, .05 + k * 1.2, abs(fract(u * 3.) - .5) / 3.)) * step(.25, hash(id + 7.)), via = 1. - smoothstep(.10, .10 + k, length(c - .5)); l *= 1. + lod * (tr * .75 + via * step(.72, h) * 2.6);
  } else if (m == 20) { // a silicon die: cores in a grid, memory strips between them, a mirror sheen
    float g = max(p * .0002, .0008); vec2 w = vU / g, id = floor(w), c = fract(w); float k = max(fw.x, fw.y) / g, lod = 1. - smoothstep(.10, .5, k), ed2 = max(gl1(vU.x, fw.x, g, .9 * uDpr), gl1(vU.y, fw.y, g, .9 * uDpr)); vec2 w2 = c * vec2(6., 4.);
    float in2 = max(1. - smoothstep(.0, .08 + k * 5., abs(fract(w2.x) - .5)), 1. - smoothstep(.0, .08 + k * 5., abs(fract(w2.y) - .5))), h = hash(id + 1.), h2 = hash(floor(w * vec2(6., 4.)) + 5.), r = studio(reflect(-V, N)), iri = .5 + .5 * sin(dot(w, vec2(1.3, .7)) * .6 + nv * 9.);
    l = l * .5 + r * .42 + iri * .06; l *= .62 + .30 * h + lod * .32 * h2; ln = lod * (ed2 * .5 + in2 * .10 * (1. - smoothstep(.1, .3, k * 4.)));
  } else if (m == 21) { // network ports: dark sockets with a lamp each
    float g = max(p * .001, .008); vec2 w = vec2(vU.x / g, vU.y / (vS.y > 0. ? vS.y : g)), c = fract(w); float k = fw.x / g, b = smoothstep(.10, .10 + k, c.x) * smoothstep(.90, .90 - k, c.x) * smoothstep(.22, .30, c.y) * smoothstep(.80, .72, c.y); l *= 1. - b * .85;
    float id = floor(w.x), bl = .35 + .65 * step(.35, fract(hash(vec2(id, floor(vP.y * 40.))) + uTime * (.4 + 1.6 * hash(vec2(id, 3.))))), la = smoothstep(.30, .34, c.x) * smoothstep(.70, .66, c.x) * smoothstep(.05, .09, c.y) * smoothstep(.20, .15, c.y); E = s * la * bl * (1. - smoothstep(.2, .6, k)) + s * .10 * smoothstep(.2, .6, k);
  } else if (m == 22) { // fins or braid: fine light lines along v
    float g = max(p * .0002, .0006), k = fw.x / g, f = fract(vU.x / g); l *= mix(.35 + 1.1 * smoothstep(.2, .45, f) * smoothstep(.95, .7, f), .82, smoothstep(.22, .6, k));
  }
  l *= m == 7 || m == 8 ? 1. : s * 1.55; float lv = uCutG > 0. ? smoothstep(.86, .99, abs(dot(N, uCut.xyz))) : 0.; if (uDark > .5) l *= 1. - lv * .72 * (1. - smoothstep(0., 3.75 * uCw, -q)); l *= 1. + uHi * .55; l *= uDim; vec3 c = tone(l);   // a new floor comes up with the walls, not as a bright slab
  if (uCutG > 0.) { float cg = exp(q / uCw) * uCutG * (1. - .94 * lv); E += cg; ln = max(ln, cg); }
  E *= mix(1., uDim, .7); ed = min(1., ed + uHi * .5);
  float lum = max(e * ed, ln * min(1., ed * 1.5));
  if (uDark > .5) { c = mix(c, uInk, clamp(lum * mix(1., uDim, .6) * (.55 + .45 * clamp(l * 2. + pl, 0., 1.)), 0., 1.)); c = mix(c, vec3(1.), clamp(E, 0., 1.)); }
  else { c = mix(c, uInk, clamp(lum * .82 * mix(1., uDim, .6), 0., 1.)); c = mix(c, uInk, clamp(E * .92, 0., 1.)); }
  if (uBlend > .5) { oc = vec4(uDark > .5 ? uInk * min(1., l) : uInk, clamp(al, 0., 1.) * fk); return; }
  oc = vec4(fin(mix(sky(), c, fk)), 1.);
}`;
  // depth only, for the sun's shadow
  const DV = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uVP; uniform mat4 uM; out vec3 vL; void main(){ vL = aP; gl_Position = uVP * uM * vec4(aP, 1.); }`;
  const DF = `#version 300 es
precision mediump float; in vec3 vL; uniform vec4 uCut; out vec4 oc; void main(){ if (dot(vL, uCut.xyz) > uCut.w) discard; oc = vec4(1.); }`;
  // the land: contour lines on the hills, a faint survey grid, soft relief
  const TV = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; out vec3 vP; out vec3 vN;
void main(){ vP = aP; vN = aN; gl_Position = uVP * vec4(vP, 1.); }`;
  const TF = `#version 300 es
precision highp float; precision highp int; in vec3 vP; in vec3 vN; out vec4 oc; uniform vec4 uLand; /* contour strength, grid strength, relief, near 0..1 */ uniform float uNo;` + COMMON + LIGHT + `
float ln(float v, float w){ float f = fwidth(v); return clamp(w * .5 + .5 - abs(fract(v + .5) - .5) / max(f, 1e-5), 0., 1.) * (1. - smoothstep(.12, .34, f)); }
void main(){
  float h = vP.y, slope = smoothstep(.0004, .004, fwidth(h / 12.));
  float mi = ln(h / 12., .8 * uDpr) * slope, ma = ln(h / 60., 1.2 * uDpr) * slope, nr = ln(h / 4., .7 * uDpr) * slope * uLand.w;
  float gr = max(ln(vP.x / 100., .7 * uDpr), ln(vP.z / 100., .7 * uDpr)) * .8 + max(ln(vP.x / 20., .6 * uDpr), ln(vP.z / 20., .6 * uDpr)) * uLand.w * .7, fd = clamp(length(fwidth(vP.xz)), 0., 1.);
  float fk = fogK(vP); if (fk <= 0.) discard;
  vec3 N = normalize(vN); float nl = dot(N, uKey), sh = nl > 0. ? shadow(vP + N * uNo * 6., nl) : 0.; float pl = pools(vP);
  float gn = .82 + .24 * vn(vP.xz * .05) + .16 * mix(vn(vP.xz * .7), .5, fd) + .14 * mix(vn(vP.xz * 3.1), .5, smoothstep(.05, .35, fd));
  float l = (.030 + .055 * max(N.y, 0.) + max(nl, 0.) * sh * .17) * uLand.z * gn + pl * .34 * (.45 + .55 * N.y) * gn;
  float a = (mi * .24 + ma * .30 + nr * .16) * uLand.x + gr * uLand.y;
  a *= .55 + .6 * max(nl, 0.) * sh + pl * 1.2; vec3 c = uDark > .5 ? mix(uBg, vec3(.93, .95, .98), 1. - exp(-l * 1.25)) : mix(uBg, vec3(.62, .64, .67), clamp((.42 - (max(nl, 0.) * sh) * .42) * uLand.z * .55 * gn, 0., 1.));
  c = mix(c, uInk, clamp(a, 0., .92)); oc = vec4(fin(mix(sky(), c, fk)), 1.);
}`;
  const LV = `#version 300 es
precision highp float; layout(location=0) in vec2 aC; layout(location=1) in vec3 aA; layout(location=2) in vec3 aB; layout(location=3) in vec2 aL;
uniform mat4 uVP; uniform mat4 uM; uniform vec2 uRes; uniform float uDpr; uniform float uFoc; uniform vec2 uPz; uniform float uNr; out float vD; out float vH; out float vA; out vec3 vP; out vec3 vL;
void main(){
  vec4 wa = uM * vec4(aA, 1.), wb = uM * vec4(aB, 1.), ca = uVP * wa, cb = uVP * wb; float n = uNr;
  vD = 0.; vH = 1.; vA = 0.; vP = wa.xyz; vL = aA;
  if (ca.w < n && cb.w < n) { gl_Position = vec4(0., 0., -3., 1.); return; }
  if (ca.w < n) { float k = (n - ca.w) / (cb.w - ca.w); ca = mix(ca, cb, k); } else if (cb.w < n) { float k = (n - cb.w) / (ca.w - cb.w); cb = mix(cb, ca, k); }
  vec2 a = ca.xy / ca.w * uRes * .5, b = cb.xy / cb.w * uRes * .5, d = b - a; float L = length(d); d = L > 1e-3 ? d / L : vec2(1., 0.);
  vec4 c = aC.x < .5 ? ca : cb; float real = aL.x * uFoc / c.w, mn = 1.1 * uDpr, h = .5 * max(real, mn) + .7;
  vA = aL.y * (aL.x > 0. ? clamp(real / mn, 0., 1.) : 1.); vA *= vA < aL.y * .12 ? 0. : 1.;
  c.xy += (vec2(-d.y, d.x) * aC.y * h + d * (aC.x < .5 ? -.35 : .35)) / (uRes * .5) * c.w; float w2 = c.w * .9992; c.z = (-uPz.x + uPz.y / w2) * c.w;
  gl_Position = c; vD = aC.y * h * c.w; vH = c.w; vP = (aC.x < .5 ? wa : wb).xyz; vL = aC.x < .5 ? aA : aB;
}`;
  const LF = `#version 300 es
precision highp float; in float vD; in float vH; in float vA; in vec3 vP; in vec3 vL; out vec4 oc; uniform vec4 uCut; uniform float uCutG; uniform float uCw; uniform float uA;` + COMMON + `
void main(){ float q = dot(vL, uCut.xyz) - uCut.w; if (q > 0.) discard; float d = abs(vD / vH), a = clamp((1.25 * uDpr * .5 + .7) - d, 0., 1.);
  float g = uCutG > 0. ? exp(q / uCw) * uCutG : 0.; oc = vec4(uInk, clamp(a * (vA + g) * uA * (uDark > .5 ? .92 : .8), 0., 1.) * fogK(vP)); }`;
  const SV = `#version 300 es
precision highp float; layout(location=0) in vec2 aC; layout(location=1) in vec3 aP; layout(location=2) in vec4 aK; layout(location=3) in float aMn; uniform mat4 uVP; uniform mat4 uM; uniform vec2 uRes; uniform float uDpr; uniform float uFoc; uniform float uNr; uniform vec4 uCut; out vec2 vO; out float vB; out float vK; out vec3 vP; out float vPx;
void main(){ vec4 w = uM * vec4(aP, 1.); vP = w.xyz; vec4 c = uVP * w; float real = aK.x * uFoc / max(c.w, uNr), px = max(real, aMn * uDpr); vPx = px; vB = aK.y * mix(.30, 1., clamp(real / (3.2 * uDpr), 0., 1.)) * (dot(aP, uCut.xyz) > uCut.w ? 0. : 1.); vK = aK.z + aK.w; vO = aC; c.xy += aC * px / (uRes * .5) * c.w; c.z -= .0006 * c.w; gl_Position = c.w < uNr ? vec4(0., 0., -3., 1.) : c; }`;
  const SF = `#version 300 es
precision highp float; in vec2 vO; in float vB; in float vK; in vec3 vP; in float vPx; out vec4 oc; uniform float uA;` + COMMON + `
void main(){ float r = length(vO); if (r > 1.) discard; float c = 1. - smoothstep(.0, 1., (r * vPx - max(.10 * vPx, .8 * uDpr)) / 1.2), h = exp(-r * r * 7.) * (uDark > .5 ? .34 : .12) * (1. - smoothstep(.75, 1., r)); float bl = vK >= 1. && vK < 2. ? step(.5, fract(uTime * .55 + vK)) : 1.;
  oc = vec4(uInk, clamp((c + h) * vB * uA * bl, 0., 1.) * fogK(vP)); }`;
  // light that travels: gas, power, coolant
  const WV = `#version 300 es
precision highp float; layout(location=0) in vec2 aC; layout(location=1) in vec3 aA; layout(location=2) in vec3 aB; layout(location=3) in vec2 aT; layout(location=4) in vec4 aK; layout(location=5) in float aX;
uniform mat4 uVP; uniform mat4 uM; uniform vec2 uRes; uniform float uDpr; uniform vec2 uPz; uniform float uWide; uniform float uPk; uniform float uNr; out float vD; out float vH; out float vT; flat out vec4 vK; flat out vec2 vX; out vec3 vP; out vec3 vL;
void main(){
  float T = floor(aX / 10.); vX = vec2(aX - T * 10., max(T, 1.)); vK = aK; vec4 wa = uM * vec4(aA, 1.), wb = uM * vec4(aB, 1.), ca = uVP * wa, cb = uVP * wb; vT = aC.x < .5 ? aT.x : aT.y; vP = (aC.x < .5 ? wa : wb).xyz; vL = aC.x < .5 ? aA : aB; vD = 0.; vH = 1.;
  if (ca.w < uNr || cb.w < uNr) { gl_Position = vec4(0., 0., -3., 1.); return; }
  vec2 a = ca.xy / ca.w * uRes * .5, b = cb.xy / cb.w * uRes * .5, d = b - a; float L = length(d); d = L > 1e-3 ? d / L : vec2(1., 0.); vec4 c = aC.x < .5 ? ca : cb; float h = .5 * aK.y * uDpr * uWide * uPk + .7;
  c.xy += (vec2(-d.y, d.x) * aC.y * h + d * (aC.x < .5 ? -.3 : .3)) / (uRes * .5) * c.w; float w2 = c.w * .9985; c.z = (-uPz.x + uPz.y / w2) * c.w; gl_Position = c; vD = aC.y * h * c.w; vH = c.w;
}`;
  const WF = `#version 300 es
precision highp float; in float vD; in float vH; in float vT; flat in vec4 vK; flat in vec2 vX; in vec3 vP; in vec3 vL; out vec4 oc; uniform float uWide; uniform float uPk; uniform float uA; uniform float uKnit; uniform vec4 uCut;` + COMMON + `
void main(){ if (dot(vL, uCut.xyz) > uCut.w) discard; float h = .5 * vK.y * uDpr * uWide * uPk, d = abs(vD / vH), a = uWide > 1.5 ? exp(-pow(d / max(h, .5), 2.) * 3.) * .30 : clamp(h + .35 - d, 0., 1.);
  float per = floor(vK.w), tail = vK.w - per, f = fract(vT / per - uTime * vK.z / per); f = vK.z < 0. ? 1. - f : f; float k = f > 1. - tail ? pow((f - 1. + tail) / tail, 3.) : 0.;
  float vis = 1. - smoothstep(uKnit - .04, uKnit, vT / vX.y) * step(uKnit, .999);
  oc = vec4(uInk, clamp(a * vK.x * (vX.x + k) * vis * uA, 0., 1.) * fogK(vP)); }`;
  // crisp particles
  const PV = `#version 300 es
precision highp float; layout(location=0) in vec4 aR; uniform mat4 uVP; uniform mat4 uM; uniform float uFoc; uniform float uNr; uniform float uDpr; uniform float uTime; uniform vec3 uPA; uniform vec3 uPB; uniform vec3 uPV; uniform vec3 uPW; uniform vec4 uPJ; /* gravity, J0, J1, turb */ uniform vec3 uPL; /* life, size, bright */ out float vB; out vec3 vP;
void main(){ float life = uPL.x * (.7 + .6 * aR.w), t = fract(aR.x * 7.13 + aR.y * 3.7 + uTime / life), T = t * life; vec3 r = vec3(aR.x, aR.y, aR.w) * 2. - 1.; r *= inversesqrt(max(1., dot(r, r)));
  vec3 p = mix(uPA, uPB, aR.z) + uPV * T * (.8 + .4 * aR.y) + uPW * T * T * .5 + r * mix(uPJ.y, uPJ.z, sqrt(t)); p.y += .5 * uPJ.x * T * T; p += uPJ.w * t * vec3(sin(aR.x * 40. + uTime * .9 + p.y * .13), .4 * sin(aR.y * 30. + uTime * .7), cos(aR.w * 40. + uTime * .8 + p.y * .11));
  vec4 w = uM * vec4(p, 1.); vP = w.xyz; vec4 c = uVP * w; gl_Position = c; float px = uPL.y * (.6 + .8 * aR.x) * uFoc / max(c.w, uNr), mn = 1.05 * uDpr; vB = uPL.z * smoothstep(0., .08, t) * (1. - smoothstep(.55, 1., t)) * (px < mn ? max(.35, px / mn) : 1.); gl_PointSize = clamp(px, mn, 7. * uDpr); }`;
  const PF = `#version 300 es
precision highp float; in float vB; in vec3 vP; out vec4 oc; uniform float uA;` + COMMON + `
void main(){ float r = length(gl_PointCoord - .5) * 2.; oc = vec4(uDark > .5 ? uInk : vec3(.60, .62, .65), vB * uA * (1. - smoothstep(.55, 1., r)) * fogK(vP)); }`;   // steam stays pale in the white look
  const BV = `#version 300 es
layout(location=0) in vec2 aC; void main(){ gl_Position = vec4(aC, .99999, 1.); }`;
  const BF = `#version 300 es
precision highp float; out vec4 oc;` + COMMON + `void main(){ oc = vec4(fin(sky()), 1.); }`;

  // ------------------------------------------------------------------------------------------------------------------- the renderer
  /* Getting ready takes a phone a third of a second, so it comes in pieces: createJob is run piece by piece between two pictures. yield 1 = wait for the next picture */
  S3D.createJob = function* (cv, opt) {
    opt = opt || {}; const gl = cv.getContext("webgl2", { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opt.keep, powerPreference: "high-performance" }); if (!gl) return null;
    let soft = false; try { const i = gl.getExtension("WEBGL_debug_renderer_info"); soft = /swiftshader|llvmpipe|software|basic render/i.test(i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : ""); } catch (e) {}
    const E = { gl, soft, q: opt.q == null ? 1 : opt.q, draws: 0 }, par = gl.getExtension("KHR_parallel_shader_compile");
    const hand = (v, f) => { const p = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }, a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.linkProgram(p); return { p, a, b }; };
    const take = ({ p, a, b }) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader: " + (gl.getShaderInfoLog(a) || "") + (gl.getShaderInfoLog(b) || "") + (gl.getProgramInfoLog(p) || "")); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, nm); } return { p, u }; };
    const list = { face: [FV, FF], depth: [DV, DF], land: [TV, TF], line: [LV, LF], spr: [SV, SF], flow: [WV, WF], part: [PV, PF], sky: [BV, BF] }, h = {}, P = {};
    for (const k in list) { h[k] = hand(list[k][0], list[k][1]); yield; }
    for (const k in list) { for (let n = 0; par && n < 250 && !gl.getProgramParameter(h[k].p, par.COMPLETION_STATUS_KHR); n++) yield 1; P[k] = take(h[k]); yield; }
    const buf = (d, t) => { const b = gl.createBuffer(); t = t || gl.ARRAY_BUFFER; gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    const corner = buf(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1])), quadB = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), tri = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const rr = S3D.rnd(77), seeds = new Float32Array(4 * 4096); for (let i = 0; i < seeds.length; i++) seeds[i] = rr();
    const vao = (fn) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fn(); gl.bindVertexArray(null); return v; };
    const at = (i, n, st, off, div) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, off); if (div) gl.vertexAttribDivisor(i, 1); };
    const seedV = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, buf(seeds)); at(0, 4, 16, 0); }), skyV = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, tri); at(0, 2, 8, 0); });
    function faces(G, I) {
      if (!I.length) return null; const n = I.length, vb = [], v = vao(() => {
        const b = buf(G.data()); vb.push(b); at(0, 3, 36, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 36, 12); at(2, 2, 36, 16); at(3, 2, 36, 24); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 36, 32);
        vb.push(buf(new Uint32Array(I), gl.ELEMENT_ARRAY_BUFFER));
      }); return { v, n, vb };
    }
    const inst = (G, fn) => { if (!G.n) return null; const n = G.n, vb = [], v = vao(() => { fn(vb); }); return { v, n, vb }; };
    /* one recorded group -> something that can be drawn any number of times, each with its own place and its own cut */
    E.mesh = function (g, em) {
      const o = { name: g.name, y0: g.y0 < 1e8 ? g.y0 : 0, y1: g.y1 > -1e8 ? g.y1 : 1, F: faces(g.F, g.I), T: faces(g.T, g.TI), em: em || [], tris: (g.I.length + g.TI.length) / 3, nl: g.L.n };
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const sc = (G, w, k) => { const f = G.f; for (let i = 0; i < G.n * w; i += w) { const x = f[i + k], z = f[i + k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } };
      sc(g.F, 9, 0); sc(g.T, 9, 0); sc(g.L, 8, 0); sc(g.L, 8, 3); sc(g.S, 8, 0); sc(g.W, 13, 0); sc(g.W, 13, 3); if (x0 > x1) x0 = x1 = z0 = z1 = 0;
      o.b = [x0, o.y0, z0, x1, o.y1, z1]; o.c = [(x0 + x1) / 2, (o.y0 + o.y1) / 2, (z0 + z1) / 2]; o.r = Math.hypot(x1 - x0, o.y1 - o.y0, z1 - z0) / 2 + (o.em.length ? 14 : 1);
      o.L = inst(g.L, (vb) => { gl.bindBuffer(gl.ARRAY_BUFFER, corner); at(0, 2, 8, 0); vb.push(buf(g.L.data())); at(1, 3, 32, 0, 1); at(2, 3, 32, 12, 1); at(3, 2, 32, 24, 1); });
      o.S = inst(g.S, (vb) => { gl.bindBuffer(gl.ARRAY_BUFFER, quadB); at(0, 2, 8, 0); vb.push(buf(g.S.data())); at(1, 3, 32, 0, 1); at(2, 4, 32, 12, 1); at(3, 1, 32, 28, 1); });
      o.W = inst(g.W, (vb) => { gl.bindBuffer(gl.ARRAY_BUFFER, corner); at(0, 2, 8, 0); vb.push(buf(g.W.data())); at(1, 3, 52, 0, 1); at(2, 3, 52, 12, 1); at(3, 2, 52, 24, 1); at(4, 4, 52, 32, 1); at(5, 1, 52, 48, 1); });
      return o;
    };
    /* every group of a builder: {name: mesh}. Moving parts are the groups called part:<name> */
    E.meshes = function (B) { const o = {}; B.order.forEach((n) => { const g = B.groups[n], em = B.emitters.filter((e) => e.g === n); if (g.I.length || g.TI.length || g.L.n || g.S.n || g.W.n || em.length) o[n] = E.mesh(g, em); }); return o; };
    E.free = (o) => { [o.F, o.T, o.L, o.S, o.W].forEach((x) => { if (x) { gl.deleteVertexArray(x.v); x.vb.forEach((b) => gl.deleteBuffer(b)); } }); };
    E.land = function (pos, nor, idx) { const vb = [], v = vao(() => { vb.push(buf(pos)); at(0, 3, 12, 0); vb.push(buf(nor)); at(1, 3, 12, 0); vb.push(buf(idx, gl.ELEMENT_ARRAY_BUFFER)); }); return { v, vb, n: idx.length, free() { gl.deleteVertexArray(v); vb.forEach((b) => gl.deleteBuffer(b)); } }; };

    // ---- two shadow maps: 0 = the land and everything on it, coarse; 1 = what the camera looks at, sharp
    const mkSh = (n) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]));
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, n, m: M.id(), on: 0, r: 100 };
    };
    const SH = [mkSh(2048), mkSh(E.q ? 4096 : 2048)], ID = M.id(), NOCUT = [0, 0, 0, 1];
    const KEY = E.key = (() => { const k = [-.60, .62, .50], l = Math.hypot(k[0], k[1], k[2]); return k.map((x) => x / l); })();
    E.shadow = function (i, items, c, r, ground, back) {
      const s = SH[i], u = P.depth.u; back = back || 3; const e = [c[0] + KEY[0] * r * back, c[1] + KEY[1] * r * back, c[2] + KEY[2] * r * back]; s.m = M.mul(M.ortho(r, r * .02, r * (back + 2.2)), M.look(e, c)); s.on = 1; s.r = r;
      { const tx = 2 / s.n; s.m[12] = Math.round(s.m[12] / tx) * tx; s.m[13] = Math.round(s.m[13] / tx) * tx; }   // moves in whole points, so edges do not crawl
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, s.n, s.n); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      gl.useProgram(P.depth.p); gl.uniformMatrix4fv(u.uVP, false, s.m); gl.uniformMatrix4fv(u.uM, false, ID); gl.uniform4f(u.uCut, 0, 0, 0, 1);
      if (ground) { gl.bindVertexArray(ground.v); gl.drawElements(gl.TRIANGLES, ground.n, gl.UNSIGNED_INT, 0); }
      let last = null; items.forEach((g) => { const F = g.o.F; if (!F || g.noShadow) return; const m = g.m || ID, k = g.o.c, X = m[0] * k[0] + m[4] * k[1] + m[8] * k[2] + m[12] - c[0], Z = m[2] * k[0] + m[6] * k[1] + m[10] * k[2] + m[14] - c[2]; if (Math.hypot(X, Z) > r * 1.6 + g.o.r) return; if (last !== F) { gl.bindVertexArray(F.v); last = F; } gl.uniform4fv(u.uCut, g.cut || NOCUT); gl.uniformMatrix4fv(u.uM, false, m); gl.drawElements(gl.TRIANGLES, F.n, gl.UNSIGNED_INT, 0); });
      gl.bindVertexArray(null); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    E.shadowOff = (i) => { SH[i].on = 0; };

    /* one picture. f: {cam: {eye, at, fov, sx, sy, near, far}, res: [w, h], dpr, time, focus: [x, z, r0, r1], sky: [x, y, r, b], pools: [[x, z, r, b]...], land, ground, items}
       an item: {o: mesh, m: place, cut: [x, y, z, w], cutG, cw: width of the bright cut edge, hi: lit up 0..1, dim: 1 = normal, fill: extra light inside, em: 0 = no particles, knit: how far its light lines have run} */
    E.view = function (c, res) { E.pr = M.persp(c.fov, res[0] / res[1], c.near, c.far, c.sx, c.sy); E.VP = M.mul(E.pr, M.look(c.eye, c.at)); E.res = res; return .5 * res[1] / Math.tan(c.fov / 2); };
    E.frame = function (f) {
      const c = f.cam, w = f.res[0], h = f.res[1], foc = E.view(c, f.res), pr = E.pr, VP = E.VP, pools = new Float32Array(48), T = E.theme, nr = c.near * 1.02; let n = 0;
      (f.pools || []).slice(0, 12).forEach((p, i) => pools.set(p, i * 4)); for (let i = (f.pools || []).length; i < 12; i++) pools[i * 4 + 2] = 1;
      gl.viewport(0, 0, w, h); gl.clearColor(T.bg[0], T.bg[1], T.bg[2], 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      SH.forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.t); });
      const use = (p) => {
        const u = p.u; gl.useProgram(p.p); gl.uniform3fv(u.uBg, T.bg); gl.uniform3fv(u.uInk, T.ink); gl.uniform1f(u.uDark, T.dark ? 1 : 0); gl.uniform3fv(u.uCam || null, c.eye); gl.uniform1f(u.uTime || null, f.time); gl.uniform4fv(u.uFocus || null, f.focus); gl.uniform4fv(u.uSky || null, f.sky); gl.uniform2f(u.uRes || null, w, h); gl.uniform1f(u.uDpr || null, f.dpr); gl.uniform1f(u.uNr || null, nr);
        if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uFoc) gl.uniform1f(u.uFoc, foc); if (u.uPz) gl.uniform2f(u.uPz, pr[10], pr[14]);
        if (u.uKey) { gl.uniform3fv(u.uKey, KEY); gl.uniform4fv(u.uPool, pools); gl.uniformMatrix4fv(u.uSM0, false, SH[0].m); gl.uniformMatrix4fv(u.uSM1, false, SH[1].m); gl.uniform1i(u.uS0, 0); gl.uniform1i(u.uS1, 1); gl.uniform2f(u.uShOn, SH[0].on, SH[1].on); gl.uniform2f(u.uShPx, 1 / SH[0].n, 1 / SH[1].n); gl.uniform1f(u.uNo, Math.min(.12, SH[1].r * .0011)); } return u;
      };
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false); use(P.sky); gl.bindVertexArray(skyV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      if (f.ground) { const u = use(P.land); gl.uniform4fv(u.uLand, f.land); gl.bindVertexArray(f.ground.v); gl.drawElements(gl.TRIANGLES, f.ground.n, gl.UNSIGNED_INT, 0); n++; }
      // what lies outside the picture is not drawn at all
      const row = (i) => [VP[i], VP[4 + i], VP[8 + i], VP[12 + i]], R3 = row(3), pl = [[1, row(0)], [-1, row(0)], [1, row(1)], [-1, row(1)]].map(([s, r]) => { const q = r.map((v, i) => R3[i] + s * v), l = Math.hypot(q[0], q[1], q[2]); return q.map((v) => v / l); });
      const list = f.items.filter((g) => { const o = g.o, m = g.m || ID, x = m[0] * o.c[0] + m[4] * o.c[1] + m[8] * o.c[2] + m[12], y = m[1] * o.c[0] + m[5] * o.c[1] + m[9] * o.c[2] + m[13], z = m[2] * o.c[0] + m[6] * o.c[1] + m[10] * o.c[2] + m[14], r = o.r * Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6])); for (let i = 0; i < 4; i++) if (pl[i][0] * x + pl[i][1] * y + pl[i][2] * z + pl[i][3] < -r) return false; return true; });
      const each = (key, u, draw) => {
        let last = null; for (let i = 0; i < list.length; i++) {
          const g = list[i], b = g.o[key]; if (!b) continue; if (last !== b) { gl.bindVertexArray(b.v); last = b; } gl.uniform4fv(u.uCut, g.cut || NOCUT); if (u.uCutG) { gl.uniform1f(u.uCutG, g.cutG || 0); gl.uniform1f(u.uCw, g.cw || 1.6); }
          if (u.uHi) gl.uniform1f(u.uHi, g.hi || 0); if (u.uDim) gl.uniform1f(u.uDim, g.dim == null ? 1 : g.dim); if (u.uIn) gl.uniform1f(u.uIn, g.fill || 0); if (u.uKnit) gl.uniform1f(u.uKnit, g.knit == null ? 1 : g.knit); if (u.uA) gl.uniform1f(u.uA, (g.a == null ? 1 : g.a) * (g.dim == null ? 1 : .25 + .75 * g.dim)); gl.uniformMatrix4fv(u.uM, false, g.m || ID); draw(b); n++;
        }
      }, tris = (b) => gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0), strip = (b) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      let u = use(P.face); gl.uniform1f(u.uBlend, 0); each("F", u, tris);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
      gl.uniform1f(u.uBlend, 1); each("T", u, tris);
      u = use(P.line); each("L", u, strip);
      if (T.dark) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      u = use(P.flow); gl.uniform1f(u.uPk, f.flowK || 1); [6, 1].forEach((wide) => { gl.uniform1f(u.uWide, wide); each("W", u, strip); });
      u = use(P.part); gl.bindVertexArray(seedV); list.forEach((g) => { if (!g.o.em.length || g.em === 0 || g.cutG > 0) return; gl.uniformMatrix4fv(u.uM, false, g.m || ID); gl.uniform1f(u.uA, (g.em == null ? 1 : g.em) * (T.dark ? 1 : .8)); g.o.em.forEach((e) => { gl.uniform3fv(u.uPA, e.A); gl.uniform3fv(u.uPB, e.B); gl.uniform3fv(u.uPV, e.V); gl.uniform3fv(u.uPW, e.W); gl.uniform4f(u.uPJ, e.G, e.J0, e.J1, e.turb); gl.uniform3f(u.uPL, e.life, e.size, e.b); gl.drawArrays(gl.POINTS, 0, Math.min(4096, e.n)); n++; }); });
      u = use(P.spr); each("S", u, strip);
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); E.draws = n; E.shown = list.length;
    };
    /* world point -> CSS pixels in the canvas */
    E.project = function (p, dpr) { const m = E.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0) return null; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * E.res[0] / dpr, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * E.res[1] / dpr, w]; };
    return E;
  };
})();
