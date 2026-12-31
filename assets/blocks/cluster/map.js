/* Home block 01, Where we build: the contour map. It is the site's own live map (same land, same lines, same light) with six separate sites, each a
   glowing point with a thin ring and nothing drawn between them. When the camera comes down to a point, the
   map's look fades over many hundred metres into the site's own ground, which starts out with the map's very shape and lines and then takes its own;
   the same thing runs backwards on the way out. */
(function () {
  "use strict";
  const CXE = window.CXE, R = CXE.region, N0 = 241, S0 = 3600, STEP = 30;
  const CHECK = [[0, 14577], [58080, 19017], [29040, 20000], [12345, 19350], [40000, 23680], [777, 18204]];   // pixel, value: proves the browser read the picture exactly
  /* the land: a small picture whose red and green hold the height in centimetres */
  CXE.heights = function (urls) {
    const one = (u) => new Promise((ok, no) => {
      const im = new Image(); im.decoding = "async"; im.onerror = () => no(new Error("terrain " + u)); im.onload = () => { try {
        const c = document.createElement("canvas"); c.width = c.height = N0; const x = c.getContext("2d", { willReadFrequently: true, colorSpace: "srgb" }); x.drawImage(im, 0, 0); const p = x.getImageData(0, 0, N0, N0).data, h = new Float32Array(N0 * N0);
        if (CHECK.some((k) => ((p[k[0] * 4] << 8) | p[k[0] * 4 + 1]) !== k[1])) throw new Error("terrain read"); for (let i = 0; i < h.length; i++) h[i] = ((p[i * 4] << 8) | p[i * 4 + 1]) * .01 - 200; ok(h);
      } catch (e) { no(e); } }; im.src = u;
    });
    return one(urls[0]).catch(() => one(urls[1]));
  };

  const QUIET = `
uniform vec4 uLab[6]; uniform float uLabK[6];
float quiet(){ float a = 1.; /* uLabK: how much quieter the land is behind a tag; it always shows through */ for (int i = 0; i < 6; i++) { if (uLabK[i] > 0.) { vec2 d = max(abs(gl_FragCoord.xy - uLab[i].xy) - uLab[i].zw, 0.); a *= 1. - uLabK[i] * (1. - smoothstep(0., 5. * uPx, length(d))); } } return a; }
`;
  const TV = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; uniform mat4 uVP; uniform vec3 uCam; uniform float uBias; /* metres nearer to the eye, in depth only: over the site's own ground */ out vec3 vP; out vec3 vN; void main(){ vP = aP; vN = aN.xyz; gl_Position = uVP * vec4(aP, 1.); if (uBias > 0.) { vec4 b = uVP * vec4(aP + normalize(uCam - aP) * uBias, 1.); if (b.w > 1.) gl_Position.z = b.z / b.w * gl_Position.w; } }`;
  const TF = `#version 300 es
precision highp float; precision highp int; in vec3 vP; in vec3 vN; out vec4 oc;
uniform vec3 uBg; uniform vec3 uInk; uniform vec3 uCam; uniform float uPx; uniform float uFar; uniform float uFill; uniform float uLine; uniform float uRelief; uniform float uWa; uniform float uMy; uniform vec2 uEdge; uniform int uMode; uniform vec4 uG[6]; uniform vec4 uOpen[3]; /* one per real site in the picture: x, z, the map is gone up to here, whole from here */ uniform highp sampler2D uHt; uniform float uNear;` + QUIET + `
/* the land's height, smooth between the 30 m points, for lines that stay round when the camera is close */
float hs(vec2 p){ vec2 a = abs(p); a = mix(a, 7200. - a, step(3600., a)); vec2 q = (sign(p) * a + 3600.) / 30., i = floor(q), f = q - i, f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (3. * f3 - 6. * f2 + 4.) / 6., w3 = f3 / 6., g0 = w0 + w1, g1 = 1. - g0, a0 = (i + w1 / g0 - .5) / 241., a1 = (i + w3 / g1 + 1.5) / 241.;
  return g0.y * (g0.x * texture(uHt, a0).r + g1.x * texture(uHt, vec2(a1.x, a0.y)).r) + g1.y * (g0.x * texture(uHt, vec2(a0.x, a1.y)).r + g1.x * texture(uHt, a1).r); }
float ln(float v, float w){ float fw = fwidth(v); float dd = abs(fract(v + .5) - .5) / max(fw, 1e-5); return clamp(w * .5 + .5 - dd, 0., 1.) * (1. - smoothstep(.16, .42, fw)); }
float cl(float v, float w){ return ln(v, w) * smoothstep(.0006, .004, fwidth(v)); }
void main(){
  float h = vP.y - uMy; if (uNear > 0.) h = mix(h, hs(vP.xz), uNear);
  float fine = cl(h / 3., .7 * uPx) * uNear, minor = cl(h / 12., .75 * uPx), major = cl(h / 60., 1.15 * uPx), grid = max(ln(vP.x / 120., .6 * uPx), ln(vP.z / 120., .6 * uPx));
  if (abs(h) < 6.) { float q = mix(smoothstep(450., 650., length(vP.xz)), 1., uNear); minor *= q; major *= q; }   /* hydro stands on dead level ground at height 0: from far up its rim would be a broken, sparkling line */
  float cover = uWa; for (int i = 0; i < 3; i++) cover *= smoothstep(uOpen[i].z, uOpen[i].w, length(vP.xz - uOpen[i].xy));
  if (uMode > 0 && cover < .004) discard; if (uMode == 1) { oc = vec4(0.); return; }
  float pool = 0.; for (int i = 0; i < 6; i++) { vec2 g = vP.xz - uG[i].xy; pool += uG[i].w * exp(-dot(g, g) / (uG[i].z * uG[i].z)); }
  vec3 nn = normalize(vN); float sh = clamp(dot(nn, normalize(vec3(-.55, .78, .30))), 0., 1.);
  float a = (max(minor * .24, fine * .15) + major * .5 + grid * .075) * uLine; a *= .6 + .6 * sh; a = a * (1. + pool * 1.6) + pool * uFill;
  float fog = 1. - smoothstep(uFar * .42, uFar, length(vP - uCam)), edge = 1. - smoothstep(uEdge.x, uEdge.y, length(vP.xz)), tone = (sh - .62) * uRelief;
  float k = clamp(a + tone, 0., 1.) * fog * edge * quiet();
  oc = vec4(mix(uBg, uInk, k), uMode == 0 ? 1. : cover);
}`;
  const SV = `#version 300 es
precision highp float; layout(location=0) in vec2 aC; layout(location=1) in vec4 aP; layout(location=2) in vec4 aK; /* phase, brightness, size x, ring x */ uniform mat4 uVP; uniform vec2 uRes; uniform float uFocal; uniform vec2 uLim; out vec2 vO; flat out vec4 vK;
void main(){ vec4 c = uVP * vec4(aP.xyz, 1.); float px = clamp(aP.w * uFocal / max(c.w, 1.), uLim.x, uLim.y) * aK.z; c.xy += aC * px / (.5 * uRes) * c.w; gl_Position = c.w < 1. ? vec4(0., 0., -2., 1.) : c; vO = aC; vK = aK; }`;
  const SF = `#version 300 es
precision highp float; in vec2 vO; flat in vec4 vK; out vec4 oc; uniform vec3 uInk; uniform float uA; uniform float uHalo; uniform float uTime;
void main(){ float r = length(vO); if (r > 1.) discard; float core = 1. - smoothstep(.07, .15, r * vK.z), halo = exp(-r * r * 6.5) * uHalo, rr = .44 + .05 * sin(uTime * 1.1 + vK.x * 6.283), ring = (1. - smoothstep(0., .035 / vK.z, abs(r - rr))) * .55 * vK.w; oc = vec4(uInk, clamp((core + halo + ring) * uA * vK.y, 0., 1.)); }`;

  /* E: the engine; HT: heights of the live land; o.q: 1 desktop, 0 phone */
  CXE.map = function (E, HT, o) { const j = CXE.mapJob(E, HT, o); let r; do r = j.next(); while (!r.done); return r.value; };
  CXE.mapJob = function* (E, HT, o) { // in pieces, like the engine
    const gl = E.gl, K = E.kit, MY = R.MY, Q = o.q, fold = (i) => { i = i < 0 ? -i : i; return i > N0 - 1 ? 2 * (N0 - 1) - i : i; }, H0 = (i, j) => HT[fold(j) * N0 + fold(i)];
    /* world height of the land at x, z (metres) */
    const h = (x, z) => { const fx = (x + S0) / STEP, fz = (z + S0) / STEP, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; return MY + (H0(i, j) * (1 - u) + H0(i + 1, j) * u) * (1 - v) + (H0(i, j + 1) * (1 - u) + H0(i + 1, j + 1) * u) * v; };
    // the live land is 7.2 km wide; it goes on past that (mirrored) so no edge shows while the camera circles
    const EDGE = Q ? [3500, 4700] : [3300, 4400], M = Math.ceil(EDGE[1] / STEP), n = 2 * M + 1, pos = new ArrayBuffer(n * n * 16), pf = new Float32Array(pos), pb = new Int8Array(pos), ix = new Uint32Array((n - 1) * (n - 1) * 6);
    let k = 0; for (let j = 0; j < n; j++) { if (j % 16 === 15) yield; for (let i = 0; i < n; i++) { const a = i - M + 120, b = j - M + 120, y = H0(a, b), nx = H0(a - 1, b) - H0(a + 1, b), nz = H0(a, b - 1) - H0(a, b + 1), l = Math.hypot(nx, 4 * STEP, nz); pf[k * 4] = (i - M) * STEP; pf[k * 4 + 1] = y + MY; pf[k * 4 + 2] = (j - M) * STEP; pb[k * 16 + 12] = Math.round(nx / l * 127); pb[k * 16 + 13] = Math.round(4 * STEP / l * 127); pb[k * 16 + 14] = Math.round(nz / l * 127); k++; } }
    k = 0; const r2 = (M + 1) * (M + 1); for (let j = 0; j < n - 1; j++) { if (j % 24 === 23) yield; for (let i = 0; i < n - 1; i++) { if ((i - M + .5) ** 2 + (j - M + .5) ** 2 > r2) continue; const a = j * n + i; ix[k++] = a; ix[k++] = a + n; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = a + n; ix[k++] = a + n + 1; } } yield;
    const landN = k, landV = K.vao(() => { K.buf(new Uint8Array(pos)); K.at(0, 3, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, 12); K.buf(ix.subarray(0, k), gl.ELEMENT_ARRAY_BUFFER); });
    yield; const hT = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N0, N0, 0, gl.RED, gl.FLOAT, HT); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k[0], k[1])); gl.activeTexture(gl.TEXTURE0);
    const { T, P } = yield* K.progs({ T: [TV, TF], P: [SV, SF] });

    // ---- the points
    const tops = R.sites.map((s) => [s.x, h(s.x, s.z) + 16, s.z]), pts = new Float32Array(6 * 8), size = R.sites.map((s) => 120 * Math.sqrt(s.mw / 3)), pB = gl.createBuffer(), ptV = K.vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, K.quad); K.at(0, 2, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, pB); gl.bufferData(gl.ARRAY_BUFFER, pts.byteLength, gl.DYNAMIC_DRAW); K.at(1, 4, 32, 0, 1); K.at(2, 4, 32, 16, 1); });
    const G = new Float32Array(24), LB = new Float32Array(24), LK = new Float32Array(6), OP = new Float32Array(12), sm = CXE.smooth, LIM = [22, Q ? 84 : 62];
    /* the radius of a point's ring in CSS px, at distance w from the eye: a tag's line ends right on it */
    const rim = (i, w, focal, dpr) => .47 * Math.min(LIM[1], Math.max(LIM[0], size[i] * focal / Math.max(w, 1) / dpr));

    /* f: {eye, dist, focal, dpr, time, p (0 the map .. 1 the site), fall 0..1, act, wa: strength of the map over the real ground, open: up to three [x, z, r0, r1] (map gone inside r0, whole outside r1), lift: 0..1 while gliding low from site to site (stronger lines and relief), hot, labs: [[x, y, w/2, h/2, strength] in device px, y from below]} */
    function draw(f) {
      const c = E.theme, D = c.dark, W = E.res[0], H = E.res[1], over = f.p > 0, bias = over ? 25 : 0, wa = over ? f.wa : 1, ink = D ? [.95, .96, .97] : [.043, .047, .055], far = f.dist * 2.1 + 2500, calm = 1 - f.fall; if (wa <= .001) return;
      LK.fill(0); f.labs.forEach((q, i) => { LB.set(q.slice(0, 4), i * 4); LK[i] = q[4]; });
      R.sites.forEach((s, i) => G.set([s.x, s.z, Math.min(560, 170 + 45 * s.mw), (.42 + .06 * Math.sin(f.time * .9 + i)) * (i === f.act ? 1 - sm(.04, .42, f.p) : calm)], i * 4));
      const com = (u) => { gl.uniformMatrix4fv(u.uVP, false, E.VP); gl.uniform3fv(u.uInk, ink); if (u.uPx) gl.uniform1f(u.uPx, f.dpr); if (u.uLab) { gl.uniform4fv(u.uLab, LB); gl.uniform1fv(u.uLabK, LK); } if (u.uRes) gl.uniform2f(u.uRes, W, H); };
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      if (!over) { gl.viewport(0, 0, W, H); gl.clearColor(c.bg[0], c.bg[1], c.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
      gl.useProgram(T.p); let u = T.u; com(u); gl.uniform3fv(u.uBg, c.bg); gl.uniform3fv(u.uCam, f.eye); gl.uniform1f(u.uFar, far); gl.uniform1f(u.uFill, D ? .16 : .045); const li = f.lift || 0; /* the overview keeps the land quiet so the six points lead; full strength again on the way into a site */ const q0 = Q ? .42 : .5, quietLand = q0 + (1 - q0) * sm(0, .35, Math.max(f.p, li)); gl.uniform1f(u.uLine, (D ? 1 + 1.5 * li : .88 + .7 * li) * quietLand); gl.uniform1f(u.uRelief, D ? .05 + .17 * li : .035 + .09 * li); gl.uniform1f(u.uWa, wa); gl.uniform1f(u.uMy, MY); gl.uniform2fv(u.uEdge, EDGE); gl.uniform4fv(u.uG, G); OP.set([0, 0, -2, -1, 0, 0, -2, -1, 0, 0, -2, -1]); if (over) f.open.slice(0, 3).forEach((o, i) => OP.set(o, i * 4)); gl.uniform4fv(u.uOpen, OP); gl.uniform1f(u.uBias, bias);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hT); gl.uniform1i(u.uHt, 2); gl.uniform1f(u.uNear, f.near || 0);
      gl.bindVertexArray(landV); const land = (m) => { gl.uniform1i(u.uMode, m); gl.drawElements(gl.TRIANGLES, landN, gl.UNSIGNED_INT, 0); };
      if (!over) land(0); else { gl.colorMask(false, false, false, false); land(1); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); land(2); }
      // the points: always on top, the chosen one melts into the light of its own ground
      R.sites.forEach((s, i) => { const on = i === f.act, hot = f.hot === i; pts.set([tops[i][0], tops[i][1], tops[i][2], size[i], i / 6, on ? 1 - sm(.04, .34, f.p) : (1 - sm(.35, .8, f.fall)) * (hot ? 1.15 : 1), hot ? 1.25 : 1, on ? 1 - sm(0, .1, f.p) : 1], i * 8); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, D ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.p); u = P.u; com(u); gl.uniform1f(u.uFocal, f.focal); gl.uniform1f(u.uTime, f.time); gl.uniform1f(u.uA, D ? .9 : .85); gl.uniform1f(u.uHalo, D ? .5 : .2); gl.uniform2f(u.uLim, LIM[0] * f.dpr, LIM[1] * f.dpr);
      gl.bindBuffer(gl.ARRAY_BUFFER, pB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts); gl.bindVertexArray(ptV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 6);
      gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    return { h, tops, draw, rim, tris: landN / 3 };
  };
})();
