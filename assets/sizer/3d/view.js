/* Site model: what is on screen. S3D.view(E, o) keeps the picture: the energy source, the yard that grows and shrinks in light as the sizes change, the camera, and
   the way in: 0 site, 1 module, 2 rack, 3 server tray, 4 GPU, one unbroken camera move each.
   o: {canvas, host, labels, load(kind) -> promise (fetches a source file), theme() -> {bg, ink, dark}, live: false for people who asked for less motion,
       free() -> {x0, x1, y0, y1} the part of the picture nothing covers, onlevel(n), onhover(name), onfail(msg)} */
(function () {
  "use strict";
  const S3D = window.S3D, M = S3D.M, K = S3D.K, PI = Math.PI, DEG = PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, sm = S3D.smooth;
  const q5 = (x) => { x = clamp(x, 0, 1); return x * x * x * (10 - 15 * x + 6 * x * x); };
  const relief = (x, z) => 96 + 20 * Math.sin(x * .0031 + 1.1) * Math.cos(z * .0027 - .5) + 11 * Math.sin(x * .0068 - z * .0049 + 2.1) + 5 * Math.sin(x * .013 + z * .011)
    + 62 * Math.exp(-((x + 400) ** 2 + (z + 30) ** 2) / (2 * 120 ** 2)) + 34 * Math.exp(-((x - 400) ** 2 + (z + 60) ** 2) / (2 * 110 ** 2)) + 46 * Math.exp(-((x + 60) ** 2 + (z + 760) ** 2) / (2 * 170 ** 2)) + 30 * Math.exp(-((x + 180) ** 2 + (z - 860) ** 2) / (2 * 150 ** 2));
  /* the ground of a source, in the yard's frame: level where the yard and the source stand, hills beyond. A source with a valley of its own brings its own ground */
  S3D.groundOf = (D) => { if (D.ground) return D.ground; const c = relief(D.seed[0], D.seed[1]), f = D.flat; return (x, z) => { const d = Math.hypot(Math.max(f[0] - x, 0, x - f[2]), Math.max(f[1] - z, 0, z - f[3])); return d <= 0 ? 0 : (relief(x * .9 + D.seed[0], z * .9 + D.seed[1]) - c) * sm(0, 130, d) + 14 * sm(20, 300, d); }; };

  S3D.view = function (E, o) {
    const cv = o.canvas, q = E.q, live = o.live !== false, protos = {}, cache = new Map(), items = new Map(), queue = []; let W = 2, H = 2, dpr = 1, dprMax = Math.min(window.devicePixelRatio || 1, 2), time = 6, last = 0, raf = 0, on = true, dead = false, dirty = 3, manual = false;
    let src = null, want = null, yard = null, R = null, reveal = 0, tok = 0, boxT = null;
    // ---- meshes: one per recipe, made when first needed
    const rec = (fn) => { const B = new S3D.Builder(q); const g = fn(B); if (g && g.next) while (!g.next().done); return B; };
    const proto = (p) => protos[p] || (protos[p] = E.meshes(rec((B) => { const g = K.P[p] || (() => {}); return g(B); })).base);
    const keep = (id, mesh) => { cache.delete(id); cache.set(id, mesh); if (cache.size > 500) for (const [k, m] of cache) { if (items.has(k)) continue; cache.delete(k); E.free(m); if (cache.size <= 420) break; } };

    // ---- the source: its own recorded groups and moving parts, the land under it
    function* standUp(D) {
      const B = new S3D.Builder(q), G = S3D.groundOf(D), at = D.at || [0, 0], up = at[2] || 0, g = D.build(B, (x, z) => G(x + at[0], z + at[1]) - up); if (g && g.next) while (!g.next().done) yield; yield;
      const S = { D, G: (x, z) => G(x + at[0], z + at[1]) - up, Gw: G, q, m: M.trs(at[0], up, at[1]), inst: {}, t: 0, pools: B.pools.map((p) => [p[0] + at[0], p[1] + at[1], p[2], p[3]]) }; S.o = E.meshes(B); yield;
      S.part = (n) => { const a = S.inst[n] || (S.inst[n] = []); return { n: (k) => { a.length = k; }, set: (i, x, y, z, ry, rx, rz, s) => { a[i] = M.trs(x, y, z, ry, rx, rz, s); }, m: (i, m) => { a[i] = m; } }; };
      let y1 = 10; for (const n in S.o) if (n.indexOf("part:")) y1 = Math.max(y1, S.o[n].y1); S.y1 = y1; S.names = Object.keys(S.o).filter((n) => n.indexOf("part:"));
      // the land, finer near the middle
      const n = q ? 261 : 181, h = (n - 1) / 2, RR = 2300, a = .24, c = D.mid || [120, 60], ax = new Float32Array(n), pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), idx = new Uint32Array((n - 1) * (n - 1) * 6); for (let i = 0; i < n; i++) { const u = (i - h) / h; ax[i] = (u * a + u * u * u * (1 - a)) * RR; }
      let k = 0; for (let j = 0; j < n; j++) { if (j % 24 === 23) yield; for (let i = 0; i < n; i++) { const x = ax[i] + c[0], z = ax[j] + c[1], e = 3, y = G(x, z), nx = G(x - e, z) - G(x + e, z), nz = G(x, z - e) - G(x, z + e), l = Math.hypot(nx, 2 * e, nz); pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; nor[k] = nx / l; nor[k + 1] = 2 * e / l; nor[k + 2] = nz / l; k += 3; } }
      k = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = j * n + i; idx[k++] = p; idx[k++] = p + n; idx[k++] = p + 1; idx[k++] = p + 1; idx[k++] = p + n; idx[k++] = p + n + 1; } S.land = E.land(pos, nor, idx); return S;
    }
    const drop = (S) => { for (const n in S.o) E.free(S.o[n]); S.land.free(); };

    // ---- the yard: what is wanted, what is there, and how it comes and goes
    function sync(now) {
      if (!R || !src) return; yard = S3D.yard(R, { engines: src.D.engines !== false, ground: src.Gw, land: src.D.kind }); const seen = new Set(), fresh = [], add = (id, e) => { seen.add(id); const c = items.get(id); if (c) { if (!c.to) { c.to = 1; c.wait = 0; } return; } const n = Object.assign({ id, t: now ? 1 : 0, to: 1, wait: 0 }, e); items.set(id, n); fresh.push(n); };
      yard.items.forEach((i) => add(i.id, { p: i.p, kind: i.kind, i, m: M.trs(i.x, i.y, i.z, i.ry, 0, 0, i.s), x: i.x, z: i.z })); yard.chunks.forEach((c) => add("c:" + c.id, { build: c.build, kind: "chunk", lay: c.z, x: 0, z: 0 }));
      if (src.D.plant) veg((id, e) => add(id, e)); for (const [id, c] of items) if (!seen.has(id) && c.to) { c.to = 0; c.wait = 0; if (now) c.t = 0; }
      if (!now) { const x0 = Math.min(...fresh.map((f) => f.x + f.z)), n = Math.max(1, fresh.length); fresh.forEach((f) => { f.wait = f.kind === "chunk" ? f.lay * .06 : f.kind === "veg" ? .3 : /slice|hallend|cool/.test(f.kind) ? 0 : .12 + Math.min(.5, .5 * (f.x + f.z - x0) / (60 + n * 4)); }); } fresh.forEach((f) => { if (now) meshOf(f); else queue.push(f); }); dirty = 3; pickPools();
    }
    const meshOf = (c) => { if (c.o) return c.o; if (c.p) return c.o = proto(c.p); const hit = cache.get(c.id); if (hit) { cache.delete(c.id); cache.set(c.id, hit); return c.o = hit; } const ms = E.meshes(rec(c.build)); c.o = ms.base || null; if (!c.o) { c.o = E.mesh(new S3D.Builder(q).g, []); } keep(c.id, c.o); return c.o; };
    /* trees and scrub, in squares of 80 m; a square goes as soon as the yard needs the ground */
    function veg(add) {
      const D = src.D, at = D.at || [0, 0], S = 80, b = yard.box, rad = q ? 330 : 230, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2; for (let i = -6; i < 10; i++) for (let j = -6; j < 10; j++) { const x0 = i * S, z0 = j * S; if (x0 < b[2] + 6 && x0 + S > b[0] - 6 && z0 < b[3] + 6 && z0 + S > b[1] - 6) { sub(x0, z0); continue; } if (Math.hypot(x0 + S / 2 - cx, z0 + S / 2 - cz) > rad + (b[2] - b[0]) * .7) continue; cell(x0, z0, S); }
      function sub(x0, z0) { const s = S / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = x0 + i * s, z = z0 + j * s; if (!(x < b[2] + 7 && x + s > b[0] - 7 && z < b[3] + 7 && z + s > b[1] - 7)) cell(x, z, s); } }
      function cell(x0, z0, s) { add(`v:${D.kind}:${x0},${z0},${s}`, { kind: "veg", x: x0, z: z0, build: (B) => { if (D.fields && s >= 80 && parcel(B, x0, z0, s)) return; const step = 20, G = src.Gw; for (let x = x0; x < x0 + s; x += step) for (let z = z0; z < z0 + s; z += step) { const r = S3D.rnd(((x + 4000) * 7 + (z + 4000) * 131) | 1); r(); r(); const n = q ? 1.15 : .5; if (r() > n * .62) continue; const px = x + r() * step, pz = z + r() * step; if (D.free && !D.free(px - at[0], pz - at[1])) continue; const gy = G(px, pz); B.at(px, gy, pz, r() * 6, () => D.plant(B, r)); B.shade(px, pz, 1.5, .5, gy + .06); } } }); }
    }
    /* open country: some squares are fields, with their furrows and a hedge line, so the land round the yard is a place and not a void */
    function parcel(B, x0, z0, s) {
      const G = src.Gw, r = S3D.rnd(((x0 + 5000) * 13 + (z0 + 5000) * 47) | 1); r(); r(); if (x0 < 0 || z0 < -40 || r() > .74) return false; const m = 7, a = x0 + m, b = x0 + s - m, c = z0 + m, d = z0 + s - m; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = mix(a, b, i / 4), z = mix(c, d, j / 4); if (Math.abs(G(x, z)) > .3) return false; }
      const al = r() < .5, n = 9 + Math.floor(r() * 5), up = .1, sh = .07 + r() * .05; B.quad([a, .04, d], [b, .04, d], [b, .04, c], [a, .04, c], { m: S3D.MAT.GROUND, s: sh, e: 0, p: 0 }); for (let i = 0; i <= n; i++) { const t = i / n; B.line(al ? [a, up, mix(c, d, t)] : [mix(a, b, t), up, c], al ? [b, up, mix(c, d, t)] : [mix(a, b, t), up, d], { w: .22, b: i % n ? .13 : .3 }); } [[a, c, a, d], [b, c, b, d]].forEach((e) => { const k = al ? e : [a, e[0] === a ? c : d, b, e[0] === a ? c : d]; B.line([k[0], up, k[1]], [k[2], up, k[3]], { w: .22, b: .26 }); }); return true;
    }
    let pools = []; function pickPools() { const c = level ? mod() : null, x = c ? c[0] : (yard.box[0] + yard.box[2]) / 2, z = c ? c[2] : (yard.box[1] + yard.box[3]) / 2; const y = yard.poles.map((p) => [p[0], p[1], 15, .20]); y.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); pools = src.pools.slice(0, 5).concat(y).slice(0, 12); }

    // ---- the way in
    const IN = () => S3D.inside; let level = 0, pickI = -1, open = 0, hallN = -1, slide = 0, hot = null, hotM = -1, inside = null, dimT = 1;
    const mod = () => { const i = pickI >= 0 && yard.mods[pickI] ? pickI : best(); const p = yard.mods[i]; return [p[0], yard.hall ? .5 : .16, p[1], i]; };
    /* the module that opens best: one with free ground to the south of it, nearest the viewer */
    function best() { let b = 0, bv = -1e9; yard.mods.forEach((p, i) => { const v = p[1] * 1 + p[0] * .55 + (yard.hall ? 0 : i % 2 ? 0 : 30); if (v > bv && (!yard.hall || i >= (yard.halls.length - 1) * 12 || yard.halls.length === 1)) { bv = v; b = i; } }); return b; }
    function ready() { if (inside || !IN()) return inside; const I = IN(), all = (fn) => E.meshes(rec(fn)); inside = { mod: all((B) => I.module(B)), shell: all((B) => { K.modShell(B); }).base, south: all((B) => { K.modSide(B, { open: 1 }); }).base, roof: all((B) => { K.modRoof(B); }).base };
      inside.block = all((B) => { K.modShell(B); const g = I.module(B); if (g && g.next) while (!g.next().done); B.order.slice().forEach((n) => { if (n !== "base") { const s = B.groups[n], d = B.groups.base; s.I.forEach((i) => d.I.push(i + d.F.n)); copy(s.F, d.F); s.TI.forEach((i) => d.TI.push(i + d.T.n)); copy(s.T, d.T); copy(s.L, d.L); copy(s.S, d.S); s.F.n = s.T.n = s.L.n = s.S.n = s.W.n = 0; s.I.length = s.TI.length = 0; } }); B.group("base"); I.racks.forEach((r) => B.at(r[0], r[1], r[2], 0, () => { B.box(0, 0, 0, .58, 2.25, 1.1, { m: S3D.MAT.PLAIN, s: .12, e: .8, f: null }); B.quad([-.29, 0, .55], [.29, 0, .55], [.29, 2.25, .55], [-.29, 2.25, .55], { m: S3D.MAT.RACK, s: 1, e: .7 }); })); }).base; return inside; }
    /* what stands in the racks: the 72-GPU system, or the visitor's own servers (R.rack = {kind, n}), each recorded once */
    const sets = {}; function racks() { const I = IN(), k = R.rack && I.kinds && I.kinds[R.rack.kind], n = k ? clamp(R.rack.n | 0, 1, k.max) : 0, id = k ? R.rack.kind + n : "std"; if (!sets[id]) { const D = k || I, all = (fn) => E.meshes(rec(fn)); sets[id] = { rack: all((B) => D.rack(B, n)), open: all((B) => D.rackOpen(B, n)), tray: k && sets["t" + R.rack.kind] || all((B) => D.tray(B, n)), out: D.out, pins: k ? D.pins : I.pins.rack, views: D.views }; if (k) sets["t" + R.rack.kind] = sets[id].tray; } return sets[id]; }
    const copy = (a, b) => { while (b.cap < b.n + a.n) { b.cap *= 2; b.alloc(); } b.f.set(a.f.subarray(0, a.n * a.w), b.n * b.w); b.n += a.n; };
    function go(n, i) {
      n = clamp(n, 0, 4); if (n && !IN()) return false; if (n) ready(); if (i != null && i !== pickI) { pickI = i; if (level) open = 0; } if (n && pickI < 0) pickI = best(); if (n && pickI >= yard.mods.length) pickI = best(); const was = level; level = n; hallN = yard.hall && n ? Math.floor(mod()[3] / 12) : hallN; resetOff(); hot = null;
      if (live) { fl = { a: C.slice(), t: 0, T: was && n ? (Math.abs(n - was) > 1 ? 2.2 : 1.7) : 2.4 }; } else C.set(goal()); pickPools(); dirty = 3; if (o.onlevel) o.onlevel(n); wake(); return true;
    }

    // ---- the camera: [tx, ty, tz, yaw, pitch, ln dist, fov, shift x, shift y]
    const N = 9, C = new Float64Array(N); let fl = null, off = { yaw: 0, pitch: 0, zoom: 0, x: 0, z: 0 }, held = 0, idle = 0, F = { x0: 0, x1: 1, y0: 0, y1: 1 }, set = false;
    const resetOff = () => { C[3] += off.yaw + drift(); C[4] += off.pitch; C[5] += off.zoom; C[0] += off.x; C[2] += off.z; off = { yaw: 0, pitch: 0, zoom: 0, x: 0, z: 0 }; driftT = time; }; let driftT = 0;
    const drift = () => live && !level ? Math.sin((time - driftT) * .16) * .05 * Math.min(1, (time - driftT) / 5) : live ? Math.sin((time - driftT) * .2) * .02 * Math.min(1, (time - driftT) / 5) : 0;
    /* the nearest place from which every point lies inside the free part of the picture */
    function fit(pts, yaw, pitch, fov) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = [-sy * cp, -sp, -cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp], k = H / dpr / 2 / Math.tan(fov / 2), hx = (F.x1 - F.x0) / 2 / k, hy = (F.y1 - F.y0) / 2 / k; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], P = pts.map((p) => [dot(p, r), dot(p, u), dot(p, f)]);
      let X = 0, Y = 0, Z = 0, d = 100, fill = 1; P.forEach((p) => { X += p[0] / P.length; Y += p[1] / P.length; Z += p[2] / P.length; }); for (let it = 0; it < 24; it++) { d = 1; P.forEach((p) => { d = Math.max(d, Math.abs(p[0] - X) / hx - (p[2] - Z), Math.abs(p[1] - Y) / hy - (p[2] - Z)); }); let l = 1e9, rr = -1e9, b = 1e9, t = -1e9; P.forEach((p) => { const w = d + p[2] - Z, x = (p[0] - X) / w, y = (p[1] - Y) / w; l = Math.min(l, x); rr = Math.max(rr, x); b = Math.min(b, y); t = Math.max(t, y); }); fill = (t - b) / 2 / hy; X += (l + rr) / 2 * d * .8; Y += (b + t) / 2 * d * .8; if (it === 23) Y += Math.max(0, hy - (t - b) / 2) * d * .34; }   // room left over goes to the sky, not to the ground in front
      const T = [r[0] * X + u[0] * Y + f[0] * Z, u[1] * Y + f[1] * Z, r[2] * X + u[2] * Y + f[2] * Z], s = (T[1] - 3) / f[1]; return { t: [T[0] - f[0] * s, 3, T[2] - f[2] * s], d: d - s, fill };   // slid along the view line to the height of the yard
    }
    const lens = (a) => { a[7] = (F.x0 + F.x1) / (W / dpr) - 1; a[8] = 1 - (F.y0 + F.y1) / (H / dpr); return a; };
    function goal() {
      const a = new Float64Array(N), ph = W / dpr < 560 || W < H * .95, D = src.D;
      if (!level) {
        const v = (D.view || {})[ph ? "p" : "d"] || {}, b = yard.core, big = sm(60, 330, b[2] - b[0]), yaw = v.yaw == null ? .56 : v.yaw, wide = b[2] - b[0], pitch = (v.pitch == null ? mix(.22, .31, sm(24, 70, wide)) + (ph ? .11 : 0) : v.pitch) + big * .13, fov = (v.fov || 32) * DEG, h = yard.hall ? 13 : 7, pts = [[b[0], 0, b[3]], [b[2], 0, b[3]], [b[2], h, b[3]], [b[0], h, b[3]], [b[2], h, b[1]], [b[0], h, b[1]]].concat((D.see || []).filter((q) => !q[3] || wide > q[3])); let p2 = pitch, g = fit(pts, yaw, p2, fov); for (let k = 0; k < 9 && g.fill < .8; k++) { p2 += .02; g = fit(pts, yaw, p2, fov); } if (H / dpr < 380) { const n = fit(pts.slice(0, 6), yaw, p2, fov), k = .55; g = { t: g.t.map((v, i) => mix(v, n.t[i], k)), d: mix(g.d, n.d, k) }; } /* a small window goes closer to the yard */ a.set([g.t[0], g.t[1], g.t[2], yaw, p2, Math.log(g.d), fov]); return lens(a);   // a wide site in a tall picture is seen from a little higher
      }
      const I = IN(), v = (level > 1 ? racks() : I).views[["", "module", "rack", "tray", "gpu"][level]][ph ? "p" : "d"], m = mod(), r = level > 1 ? I.racks[I.hero] : [0, 0, 0], fov = v.fov * DEG, k = H / dpr / 2 / Math.tan(fov / 2), px = Math.min((F.x1 - F.x0) / 2 / v.hw, (F.y1 - F.y0) / 2 / v.hh); a.set([m[0] + r[0] + v.t[0], m[1] + r[1] + v.t[1], m[2] + r[2] + v.t[2], v.yaw, v.pitch, Math.log(k / px), fov]); return lens(a);
    }

    // ---- one step in time
    function step(dt) {
      time += dt; if (src) { src.t = Math.min(1, src.t + dt / (live ? 1.5 : .001)); reveal = Math.min(1, reveal + dt / (live ? 1.1 : .001)); }
      // new pieces of the yard are recorded a few at a time, so the picture never waits
      { const t0 = performance.now(); while (queue.length && performance.now() - t0 < (q ? 7 : 5)) { const c = queue.shift(); if (c.to || c.t > 0) meshOf(c); } }
      let moving = false; for (const [id, c] of items) { if (c.wait > 0) { c.wait -= dt; moving = true; continue; } if (c.t !== c.to) { if (!c.o && c.to) { moving = true; continue; } const T = c.to ? (c.kind === "chunk" ? .55 : .8) : .45; c.t = live ? clamp(c.t + (c.to ? dt : -dt) / T, 0, 1) : c.to; moving = true; if (c.t <= 0 && !c.to) items.delete(id); } }
      if (moving) dirty = 2; const near1 = Math.exp(C[5]), go1 = level || open > 0 && near1 < 34 ? 1 : 0; open = live ? open + clamp(go1 - open, -dt / 1.1, dt / 1.5) : go1; const s1 = level >= 2 || slide > 0 && near1 < 5 ? 1 : 0; slide = live ? slide + clamp(s1 - slide, -dt / .8, open > .9 ? dt / 1.6 : 0) : s1; dimT += ((level ? .42 : 1) - dimT) * (live ? 1 - Math.exp(-dt * 3) : 1);
      if (yard && src) { F = o.free ? o.free() : { x0: 0, x1: W / dpr, y0: 0, y1: H / dpr }; const g = goal(); if (!set) { set = true; C.set(g); } if (fl) { fl.t += dt; const s = Math.min(1, fl.t / fl.T), e = q5(s), la = fl.a[5], lb = g[5]; for (let i = 0; i < N; i++) C[i] = mix(fl.a[i], g[i], e); { /* near and far share one straight road: the point we fly to stays in view while the distance falls */ const d0 = Math.exp(la), d1 = Math.exp(lb), d = Math.exp(C[5]), k = Math.abs(d1 - d0) < 1e-3 ? e : (d - d0) / (d1 - d0); for (let i = 0; i < 3; i++) C[i] = mix(fl.a[i], g[i], k); } if (s >= 1) { fl = null; driftT = time; } } else { const k = live ? 1 - Math.exp(-dt * 3.4) : 1; for (let i = 0; i < N; i++) C[i] += (g[i] - C[i]) * k; } }
      idle += dt; if (!held && idle > 9 && !level && live) { const k = Math.exp(-dt * .5); off.yaw *= k; off.pitch *= k; }
    }
    // ---- one picture
    const entry = (list, mesh, m, x) => { if (mesh) list.push(Object.assign({ o: mesh, m }, x)); }, cutUp = (o, t) => t >= 1 ? null : { cut: [0, 1, 0, o.y0 - .6 + (o.y1 - o.y0 + 1.4) * q5(t)], cutG: Math.min(1, 8 * t, 10 * (1 - t)) }, cutX = (o, t) => t >= 1 ? null : { cut: [1, 0, 0, o.b[0] - .5 + (o.b[3] - o.b[0] + 1) * q5(t)], cutG: Math.min(1, 8 * t, 10 * (1 - t)) };
    function gather() {
      const L = [], dim = dimT, hm = level ? mod() : open > .001 && lastM && yard.mods[lastM[3]] ? lastM : null, hIdx = hm && yard.hall ? Math.floor(hm[3] / 12) : -1, hall = hIdx >= 0 ? yard.halls[hIdx] : null, oy = q5(open);
      if (src) { const g = src.t < 1 ? q5(src.t) : 1, top = src.y1 * g; for (const n of src.names) { const ob = src.o[n]; entry(L, ob, src.m, { dim, cut: g < 1 ? [0, 1, 0, -1 + (top + 1.2)] : null, cutG: g < 1 ? Math.min(1, 10 * (1 - src.t)) : 0, cw: 2.4 }); } if (src.t > .55 && src.D.tick) { src.D.tick(src, time); for (const n in src.inst) { const ob = src.o["part:" + n]; if (ob) src.inst[n].forEach((m) => { if (m) entry(L, ob, M.mul(src.m, m), { dim }); }); } } }
      for (const c of items.values()) {
        if (!c.o || c.t <= 0 || c.kind === "person" && open > .3) continue; let x = c.t < 1 ? (c.kind === "chunk" && c.lay < 2 ? cutX(c.o, c.t) : cutUp(c.o, c.t)) : null; x = x || {}; x.dim = dim; if (c.kind === "veg" || c.kind === "chunk" && c.lay === 0) x.noShadow = c.kind !== "veg";
        if (c.kind === "mod") { const isIt = hm && Math.abs(c.x - hm[0]) < .1 && Math.abs(c.z - hm[2]) < .1; if (isIt && open > .001) continue; if (hotM >= 0 && !level && yard.mods[hotM] && Math.abs(c.x - yard.mods[hotM][0]) < .1 && Math.abs(c.z - yard.mods[hotM][1]) < .1) x.hi = 1; }
        if (hall && open > .001 && (c.kind === "slice" || c.kind === "hallend" || c.kind === "cool") && c.x > hall.x0 - 1 && c.x < hall.x1 + 1 && Math.abs(c.z - hall.z) < 24) { if (oy >= .995) { continue; } const top = c.kind === "cool" ? c.o.y1 : c.o.y1; x.cut = c.kind === "cool" ? [0, 1, 0, c.o.y0 - .2 + (top - c.o.y0 + .4) * clamp(1 - oy * 2.4, 0, 1)] : [0, 1, 0, 1 + (top - 1) * (1 - clamp(oy * 1.5 - .25, 0, 1))]; x.cutG = 1; x.em = 0; }
        entry(L, c.o, c.m, x);
      }
      if (level || open > .001) {   // the opened module, with everything in it
        const I = ready(), A = hm || lastM; if (I && A) {
          lastM = A; const m = M.trs(A[0], A[1], A[2]), lit = .8 * open, deep = level > 1 ? .62 : 1; const p = (ob, mm, x) => entry(L, ob, mm || m, Object.assign({ fill: lit, cw: .25 }, x)); p(I.shell, m, { fill: lit });
          const sill = K.MY + .55, dn = q5(clamp(open * 1.9, 0, 1)), up = q5(clamp((open - .22) / .78, 0, 1)); p(I.south, m, dn > 0 ? { cut: [0, 1, 0, mix(K.MT + .05, sill, dn)], cutG: dn < 1 ? 1 : .22 } : {});
          if (!yard.hall) p(I.roof, M.trs(A[0], A[1] + 3.3 * up, A[2] - 1.6 * up), { dim: level > 1 ? .5 : 1, hi: hot === "coolers" ? 1 : 0 }); for (const n in I.mod) p(I.mod[n], m, { hi: hot && n === "in:" + hot ? 1 : 0, dim: hot && level === 1 && n !== "in:" + hot ? .55 : deep });
          const X = S3D.inside, Z = racks(); const few = R.rack && R.rack.count ? clamp(R.rack.count, 1, 8) : 8, order = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7].map((d) => X.hero + d).filter((k) => k >= 0 && k < 8).slice(0, few); X.racks.forEach((r, i) => { if (few < 8 && !order.includes(i)) return; const mm = M.trs(A[0] + r[0], A[1] + r[1], A[2] + r[2]), hero = i === X.hero && slide > 0; const set2 = hero ? Z.open : Z.rack, pre = hero ? "ro:" : "rk:"; for (const n in set2) { if (n === "base" && !set2[n].tris) continue; const id = n.replace(pre, ""), h = level === 1 ? hot === "racks" && n.indexOf(pre) === 0 || hot === "manifolds" && id === "cooling" : level === 2 && hero && hot === id; p(set2[n], mm, { hi: h ? 1 : 0, dim: level === 1 && hot && !h ? .55 : level > 1 && !hero ? .5 : level === 2 && hot && !h ? .5 : 1 }); } if (hero) { const z = Z.out * q5(slide), mt = M.trs(A[0] + r[0], A[1] + r[1], A[2] + r[2] + z); for (const n in Z.tray) p(Z.tray[n], mt, { hi: level === 2 && (hot === "compute" && n === "tr:boards" || hot === "cooling" && n === "tr:cooling") ? 1 : 0, dim: level === 2 && hot && !(hot === "compute" || hot === "cooling" && n === "tr:cooling") ? .5 : 1, cw: .05 }); } });
          if (hall) { const fr = proto("hall-frame"); for (let s = 0; s < hall.seg; s++) entry(L, fr, M.trs(hall.x0 + 9 + s * 18, 0, hall.z), { dim: .8, fill: .5 * open }); for (let i = 0; i < hall.n; i++) { const k = hIdx * 12 + i; if (k === hm[3]) continue; const b = yard.mods[k]; entry(L, I.block, M.trs(b[0], .5, b[1]), { dim: level > 1 ? .4 : .72, fill: .6 * open }); } }
        }
      }
      return L;
    }
    let lastM = null, f2 = 0, E1 = null;
    function draw() {
      if (!src || !yard) { E.gl.clearColor(E.theme.bg[0], E.theme.bg[1], E.theme.bg[2], 1); E.gl.clear(E.gl.COLOR_BUFFER_BIT); return; }
      const yaw = C[3] + off.yaw + drift(), pitch = clamp(C[4] + off.pitch, .04, 1.45), d = Math.exp(clamp(C[5] + off.zoom, Math.log(.12), Math.log(2600))), at = [C[0] + off.x, C[1], C[2] + off.z], eye = [at[0] + d * Math.sin(yaw) * Math.cos(pitch), at[1] + d * Math.sin(pitch), at[2] + d * Math.cos(yaw) * Math.cos(pitch)]; if (!level && d > 30) eye[1] = Math.max(eye[1], src.Gw(eye[0], eye[2]) + 4 * sm(30, 60, d));
      const L = gather(), near = clamp(d * .05, .008, 14), res = [W, H], cam = { eye, at, fov: C[6], sx: C[7], sy: C[8], near, far: Math.max(d * 16, 900) }, r1 = Math.max(400, d * 2.7), rev = q5(reveal), foc = [at[0], at[2], Math.max(230, d * 1.45) * mix(.02, 1, rev), r1 * mix(.06, 1, rev)];
      // shadows: sharp where the camera looks, coarse for the land. The sharp one follows what moves
      const fr = d * Math.tan(C[6] / 2) * Math.max(1, W / H), rs = level ? clamp(fr * 1.15, .35, 40) : clamp(fr * 1.05 + 20, 40, 420), ck = [at[0].toFixed(0), at[2].toFixed(0), rs.toFixed(0)].join(); f2++;
      if (dirty > 0 || ck !== E1 || q || f2 % 2) { const sc = level && d < 60 ? [at[0], at[1], at[2]] : [at[0], 2, at[2]]; E.shadow(1, L, sc, rs, level ? null : src.land, level ? 8 : 3); } if (dirty > 0 || ck !== E1) { E.shadow(0, L, [at[0], 0, at[2]], Math.max(rs * 2.2, 300), src.land); E1 = ck; } if (dirty > 0) dirty--;
      const hz = [at[0] - Math.sin(yaw) * r1, 40, at[2] - Math.cos(yaw) * r1]; E.view(cam, res); const pz = E.project(hz, dpr), sky = pz ? [pz[0] * dpr / W + .06, 1 - pz[1] * dpr / H, .42, .20 * rev] : [.5, 1.2, .4, .16]; if (level) { sky[3] = .16; }
      let pl = pools; if (level) { const I = IN(), m = mod(); pl = (I.aisle || []).map((a) => [m[0] + a[0], m[2] + a[1], a[2], a[3] * open]).concat(pools).slice(0, 12); }
      E.frame({ cam, res, dpr, time, focus: foc, sky, pools: pl, land: [1, .16 * clamp(200 / d, .45, 1), 1.0, clamp(260 / d, .3, 1)], flowK: level ? 1 : clamp(Math.pow(190 / d, .6), .42, 1.1), ground: src.land, items: L }); cam.d = d; now = cam; labels();
    }
    let now = null;

    // ---- small signs on the picture. Each: {el, p: () => [x, y, z] or null, stem: 1 = stands on a thin line}
    const pins = []; function labels() {
      const ph = W / dpr < 560, put = []; pins.forEach((k) => { const p = k.show && !k.show() ? null : k.p(); let s = p && E.project(p, dpr); if (s && (s[2] < now.near || s[0] < 4 || s[0] > W / dpr - 4 || s[1] < 4 || s[1] > H / dpr - 4)) s = null; if (!s) { if (k.on) { k.el.classList.remove("on"); k.on = false; } return; } if (!k.w || k.txt !== k.el.textContent) { k.w = k.el.offsetWidth; k.h = k.el.offsetHeight; k.txt = k.el.textContent; } put.push([k, s[0], s[1]]); });
      const box = []; put.sort((a, b) => b[2] - a[2]).forEach(([k, x, y]) => { let ty = y; if (k.stem) { ty = y - (ph ? 16 : 26) - (ph ? 0 : typeof k.tall === "function" ? k.tall() : k.tall || 0) - k.h; const lean = Math.max(0, k.w / 2 - 12), bx = clamp(x + (ph ? 0 : clamp((k.dx || 0) + (k.off ? k.off() : 0), -lean, lean)), k.w / 2 + 6, W / dpr - k.w / 2 - 6); for (let n = 0; n < 8; n++) { const hit = box.find((b) => Math.abs(b[0] - bx) < (b[2] + k.w) / 2 + 6 && ty < b[1] + b[3] + 5 && ty + k.h + 5 > b[1]); if (!hit) break; ty = hit[1] - k.h - 7; } ty = Math.max(6, ty); box.push([bx, ty, k.w, k.h]); k.el.style.setProperty("--stem", Math.max(0, y - ty - k.h).toFixed(1) + "px"); k.el.style.setProperty("--dx", (x - bx).toFixed(1) + "px"); x = bx - k.w / 2; } else { x -= k.w / 2; ty = y - k.h / 2; } const t = `translate(${x.toFixed(1)}px,${ty.toFixed(1)}px)`; if (k.t !== t) { k.el.style.transform = t; k.t = t; } if (!k.on) { k.el.classList.add("on"); k.on = true; } });
    }

    // ---- the clock: runs only while the picture can be seen
    let slow = 0, fps = 0, cnt = 0, sum = 0; function tick(t) { raf = 0; if (dead || manual) return; const dt = last ? Math.min(.1, (t - last) / 1000) : .016; if (last) { sum += t - last; if (++cnt >= 40) { fps = 1000 * cnt / sum; if (fps < 34 && dpr > 1.01 && !level) { slow++; if (slow > 1) { dprMax = Math.max(1, dpr * .8); size(); slow = 0; } } else slow = 0; cnt = sum = 0; } } last = t; try { step(Math.min(dt, .05)); draw(); } catch (e) { fail(e); return; } if (on && (live || fl || dirty > 0 || queue.length || busy())) raf = requestAnimationFrame(tick); else last = 0; }
    const busy = () => { if (reveal < 1 || held || src && src.t < 1) return true; for (const c of items.values()) if (c.t !== c.to || c.wait > 0) return true; return false; };
    const wake = () => { if (!raf && !dead && on && !manual) { raf = requestAnimationFrame(tick); } };
    function fail(e) { dead = true; if (o.onfail) o.onfail(e && e.message ? e.message : String(e)); }
    function size() { const r = o.host().getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, dprMax); const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr)); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; } pins.forEach((k) => { k.w = 0; }); dirty = 3; if (!manual && src && yard && !dead) { try { step(0); draw(); } catch (e) { return fail(e); } } wake(); }
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(new Error("the graphics context was lost")); });

    // ---- hands: drag turns, right button or Shift moves, two fingers or Ctrl + wheel zoom; the page keeps its own scroll
    const pts = new Map(); let moved = 0, pinch = 0, mid = null, downT = 0; const basis = () => { const y = C[3] + off.yaw; return [Math.cos(y), -Math.sin(y), -Math.sin(y), -Math.cos(y)]; };
    const zoom = (k) => { const lo = level ? -1.5 : -2.2, hi = level ? .7 : .8; off.zoom = clamp(off.zoom + k, lo, hi); idle = 0; wake(); }, pan = (dx, dy) => { const d = Math.exp(C[5] + off.zoom), k = 2 * d * Math.tan(C[6] / 2) / (H / dpr), b = basis(), s = Math.max(.35, Math.sin(C[4] + off.pitch)), m = level ? d * .6 : 260; off.x = clamp(off.x - dx * k * b[0] + dy * k / s * b[2], -m, m); off.z = clamp(off.z - dx * k * b[1] + dy * k / s * b[3], -m, m); idle = 0; wake(); };
    const turn = (dx, dy) => { off.yaw -= dx * .0045; off.pitch = clamp(off.pitch + dy * .003, .05 - C[4], 1.35 - C[4]); idle = 0; wake(); };
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; mid = null; downT = e.timeStamp; held = 1; if (e.pointerType === "mouse") cv.setPointerCapture(e.pointerId); if (off.yaw || 1) { C[3] += drift(); driftT = time; } });
    cv.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === "mouse" && !hq) { hq = 1; requestAnimationFrame(() => { hq = 0; hover(e.clientX, e.clientY); }); } return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), c = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; if (pinch) { zoom(Math.log(pinch / d)); pan(c[0] - mid[0], c[1] - mid[1]); } pinch = d; mid = c; return; }
      if (e.pointerType === "mouse" && (e.buttons & 6 || e.shiftKey)) pan(dx, dy); else turn(dx, e.pointerType === "touch" ? 0 : dy);
    }); let hq = 0;
    const up = (e) => { if (!pts.delete(e.pointerId)) return; if (pts.size) return; held = 0; if (e.type === "pointerup" && moved < 7 && e.timeStamp - downT < 500 && e.button === 0) tap(e.clientX, e.clientY); }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("pointerleave", () => { if (!held) { hotM = -1; cv.classList.remove("pick"); wake(); } });
    cv.addEventListener("wheel", (e) => { if (!e.ctrlKey) { if (o.onwheel) o.onwheel(); return; } e.preventDefault(); zoom(e.deltaY * .004); }, { passive: false });
    /* what lies under a point: a module on the site, a rack in the open module */
    function boxHit(x, y, b) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, w = 0; for (let i = 0; i < 8; i++) { const p = E.project([b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]], dpr); if (!p) return 0; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); w = Math.max(w, p[2]); } return x > x0 && x < x1 && y > y0 && y < y1 ? w : 0; }
    function under(cx, cy) { const r = cv.getBoundingClientRect(), x = cx - r.left, y = cy - r.top; let b = -1, bw = 1e9; if (!yard) return null; if (!level) { yard.mods.forEach((p, i) => { const y1 = yard.hall ? 13 : 5.6, y0 = yard.hall ? 9 : .2, w = boxHit(x, y, yard.hall ? [p[0] - 8, 0, p[1] - 5, p[0] + 8, y1, p[1] + 5] : [p[0] - 7, y0, p[1] - 1.9, p[0] + 7, y1, p[1] + 1.9]); if (w && w < bw) { bw = w; b = i; } }); return b < 0 ? null : { mod: b }; } if (level === 1 && open > .8) { const m = mod(), I = IN(); I.racks.forEach((k, i) => { const w = boxHit(x, y, [m[0] + k[0] - .3, m[1] + k[1], m[2] + k[2] - .5, m[0] + k[0] + .3, m[1] + k[1] + 2.25, m[2] + k[2] + .6]); if (w && w < bw) { bw = w; b = i; } }); return b < 0 ? null : { rack: b }; } return null; }
    function hover(x, y) { if (held || fl) return; const u = under(x, y), m = u && u.mod != null ? u.mod : -1; cv.classList.toggle("pick", !!u); if (m !== hotM) { hotM = m; wake(); } if (level === 1 && o.onhover) o.onhover(u && u.rack != null ? "racks" : null); }
    function tap(x, y) { const u = under(x, y); if (!u) return; if (u.mod != null) go(1, u.mod); else if (u.rack != null) go(2); }

    const api = {
      /* the source and the sizes. Resolves when the first picture stands */
      show(kind, r) { R = r; if (want === kind) { if (src && src.D.kind === kind) { if (level && yard) { const w = pickI; sync(); if (w >= yard.mods.length) { pickI = -1; if (!yard.mods.length) go(0); } } else { pickI = -1; sync(); } wake(); } return first; } want = kind; const my = ++tok; if (level) go(0); return first = o.load(kind).then(() => new Promise((ok) => { const D = S3D.sources[kind]; D.kind = kind; const j = standUp(D); const bit = () => { if (my !== tok) return ok(false); try { const t0 = performance.now(); let r2; do r2 = j.next(); while (!r2.done && performance.now() - t0 < 14); if (!r2.done) return manual ? bit() : setTimeout(bit, 0); if (src) drop(src); src = r2.value; items.clear(); queue.length = 0; reveal = live ? 0 : 1; if (!live) src.t = 1; pickI = -1; set = false; sync(!live); size(); ok(true); } catch (e) { fail(e); ok(false); } }; bit(); })); },
      go, zoom, pins, wake, size, reset: () => { const y = off; fl = { a: C.slice(), t: 0, T: 1 }; fl.a[3] += y.yaw; fl.a[4] += y.pitch; fl.a[5] += y.zoom; fl.a[0] += y.x; fl.a[2] += y.z; off = { yaw: 0, pitch: 0, zoom: 0, x: 0, z: 0 }; driftT = time; wake(); }, hot: (n) => { if (hot !== n) { hot = n; wake(); } }, visible: (v) => { on = v; if (v) { last = 0; wake(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } }, retheme: () => { E.theme = o.theme(); dirty = 3; wake(); if (!on) draw(); },
      get level() { return level; }, get racks() { return IN() ? racks() : null; }, get yard() { return yard; }, get src() { return src; }, get mod() { return mod(); }, get open() { return open; }, get slide() { return slide; }, get settled() { return !busy() && !queue.length && !fl; }, get offset() { return Math.abs(off.yaw) + Math.abs(off.pitch) + Math.abs(off.zoom) + Math.abs(off.x) + Math.abs(off.z) > .02; },
      // for tests and films only
      test: { E, items, hold(v) { manual = v; last = 0; if (!v) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }, advance(dt) { step(dt); draw(); E.gl.finish(); }, get fps() { return fps; }, get C() { return C; }, get off() { return off; }, get dpr() { return dpr; }, at: (t) => { time = t; }, cam: (a) => { a.forEach((v, i) => { if (v != null) C[i] = v; }); }, finish() { for (let i = 0; i < 400 && (queue.length || busy() || fl || i < 3); i++) step(.05); if (src) src.t = 1; const g = goal(); C.set(g); open = level ? 1 : 0; slide = level > 1 ? 1 : 0; dimT = level ? .42 : 1; dirty = 3; } }
    }; let first = null; E.theme = o.theme(); return api;
  };
})();
