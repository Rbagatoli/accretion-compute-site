/* Home block 02, Standalone or cluster (job 46). The film's contour map as a live 3D scene, built in plain WebGL (no library) from the
   film's own terrain (assets/blocks/cluster/terrain.webp: 241 x 241 heights, 30 m cells, a 7.2 km square) and its
   terrain-following routes (scene.json).
   - Look: contour lines every 12 m (every fifth brighter) and the faint 120 m survey grid, drawn per pixel by the terrain shader; sites as lit
     clusters; routes that follow the valleys, each with one slow comet (bright head, long fading tail) from the site to the crew base.
   - Standalone / Regional cluster: the camera flies between one fenced site and the five linked sites; the routes grow out of the crew base.
   - Controls: drag to rotate (tilt held between 12 and 75 degrees, never under the land), right-drag or shift-drag to pan, double-click to
     reset. The wheel zooms only after a click on the map, or with Ctrl/Cmd held (so the page scroll is never taken). Touch: one finger
     scrolls the page and taps; two fingers rotate, tilt and pinch-zoom. Keyboard on the map: arrows, + and -, 0 to reset.
   - Hover (mouse) or tap (touch) a site, a route, the crew base or the lease ring for its card.
   - Black and white: the scene reads the section's own background, so it follows the site's black/white toggle live.
   - Fallbacks: no WebGL, a software renderer, Save-Data or a phone that cannot hold the frame rate -> the Blender still with the same
     hotspots. prefers-reduced-motion (or ?still): no motion at all; the comets rest mid-route. Lazy: starts near the viewport, pauses off it. */
(function () {
  "use strict";
  var d = document, W = window;
  var root = d.getElementById("cluster"); if (!root || !root.hasAttribute("data-cx")) return;
  var stage = root.querySelector("[data-cx-stage]"), cv = root.querySelector(".cx-gl"), labs = root.querySelector("[data-cx-labels]");
  var pop = root.querySelector("[data-cx-pop]"), tools = root.querySelector("[data-cx-tools]"), hintEl = root.querySelector("[data-cx-hint]");
  var resetBtn = root.querySelector("[data-cx-reset]"), stillHost = root.querySelector(".cx-still");
  var Q = new URLSearchParams(location.search);
  var mqRM = W.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var REDUCED = mqRM.matches || Q.has("still");
  var BASE = ((d.currentScript && d.currentScript.src) || "assets/blocks/cluster.js").replace(/cluster\.js(\?.*)?$/, "cluster/");
  var finePointer = W.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  // ---------- the five sample sites (all 1-5 MW); drive times are samples in proportion to each route's length ----------
  var SITES = [
    { id: "lf", name: "Landfill gas", mw: 2, energy: "Gas from the landfill’s own wells, metered at the fence." },
    { id: "fg", name: "Field gas", mw: 3, energy: "Gas from nearby wells, metered at the fence." },
    { id: "hy", name: "Hydro", mw: 4, energy: "Power from the hydro plant beside it, metered at the fence." },
    { id: "bg", name: "Biogas", mw: 1.5, energy: "Biogas from a digester or wastewater plant, metered at the fence." },
    { id: "pg", name: "Pipeline gas", mw: 5, energy: "Gas from a pipeline tap, metered at the fence." }
  ];
  function fmtMin(m) { m = Math.round(m / 5) * 5; var h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + r + " min" : "") : r + " min"; }
  function mwTxt(v) { return String(v).replace(".", "."); }

  var SC = null, mode = 1, modeT = 1, popKey = null, pinned = false, started = false, failed = false;
  var tabsRoot = root.querySelector("[data-v3-tabs]");

  // ---------- popup cards ----------
  function card(key) {
    var s, i;
    if (key.indexOf("site:") === 0 || key.indexOf("link:") === 0) {
      i = SITES.findIndex(function (x) { return x.id === key.slice(5); }); s = SITES[i]; if (!s) return null;
      if (key[0] === "s") return { k: "Sample site · regional cluster", h: s.name + "<small>sample " + mwTxt(s.mw) + " MW</small>", rows: [
        ["Energy", s.energy], ["Sample size", mwTxt(s.mw) + " MW, sized on its own"], ["Sample drive", "About " + s.drive + " to the crew base"],
        ["In the cluster", "Joins the master lease as a schedule when it is ready. Rent starts at its handover."], ["Fiber", "Its own fiber route"]] };
      return { k: "Route · " + s.name, h: "To the crew base", rows: [
        ["Follows", "The valleys, crossing the ridges at their gaps, the way a road or a pipeline would"], ["Sample drive", "About " + s.drive],
        ["Why it matters", "One crew reaches every site from one base, with shared spares and insurance."]] };
    }
    if (key === "hub") return { k: "Crew base", h: "Crew base · shared spares", rows: [
      ["Crew", "One crew runs every site in the region, all within about a 2-hour drive."], ["Spares", "Shared spares and insurance. One spare engine can serve nearby sites."],
      ["Grows by", "Adding sites under the master lease"]] };
    if (key === "ring") return { k: "The lease", h: "One master lease · one tenant", rows: [
      ["How", "Each site joins as a schedule under the master lease when it is ready. Rent starts at its handover."],
      ["Workloads", "Distributed inference, which runs well across spread-out sites"], ["Energy", "Mixed firm sources: landfill gas, field gas, hydro, biogas and more"]] };
    if (key === "fence") return { k: "Standalone", h: "One source · one fence", rows: [
      ["When", "One source big enough to fill a hall, over about 5 MW, up to campus scale"], ["Inside", "Energy, power, AI modules and fiber, with room to grow"],
      ["Lease", "One lease for the site, multi-year, priced per kW of IT"]] };
    if (key === "wells") return { k: "Standalone · energy", h: "Energy source", rows: [
      ["What", "The site’s own energy, metered at the fence"], ["Kinds", "Gas, hydro, nuclear, geothermal, wind and solar with storage, and more"]] };
    if (key === "yard") return { k: "Standalone · power", h: "Power made on site", rows: [
      ["Engines", "4 + 1: four share the load, one spare is designed in"], ["Path", "Engines N+1, switchgear, then the hall"]] };
    if (key === "hall") return { k: "Standalone · the hall", h: "AI modules", rows: [
      ["Size", "About 1 MW of IT per factory-built, liquid-cooled module"], ["Grows by", "Adding modules as the site grows"]] };
    if (key === "fiber") return { k: "Standalone · fiber", h: "Fiber out", rows: [["Route", "The site’s own fiber leaves along the land"]] };
    return null;
  }
  function showPop(key, x, y, pin) {
    var c = card(key); if (!c) { hidePop(); return; }
    if (popKey !== key) {
      pop.innerHTML = '<button class="cx-pop-x" type="button" aria-label="Close"></button><p class="cx-pop-k">' + c.k + "</p><h3>" + c.h + "</h3><dl>" +
        c.rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; }).join("") + "</dl>";
      pop.querySelector(".cx-pop-x").addEventListener("click", function (e) { e.stopPropagation(); hidePop(true); });
    }
    popKey = key; pinned = !!pin;
    var sheet = !finePointer || stage.clientWidth < 900;
    pop.classList.toggle("sheet", sheet); pop.classList.toggle("pinned", pinned || sheet);
    pop.hidden = false;
    // the card lives on the section (above the map and the glass widgets); place it in stage coordinates
    var ox = stage.offsetLeft, oy = stage.offsetTop, sw = stage.clientWidth, sh = stage.clientHeight;
    if (!sheet) {
      pop.style.width = "";
      var pw = pop.offsetWidth, ph = pop.offsetHeight, px = x + 22, py = y - ph - 14;
      if (px + pw > sw - 16) px = x - pw - 22;
      if (py < 80) py = Math.min(y + 22, sh - ph - 16);
      px = Math.max(16, Math.min(sw - pw - 16, px)); py = Math.max(16, Math.min(sh - ph - 16, py));
      pop.style.left = (ox + px) + "px"; pop.style.top = (oy + py) + "px";
    } else {
      pop.style.width = (sw - 24) + "px";
      pop.style.left = (ox + 12) + "px"; pop.style.top = (oy + sh - pop.offsetHeight - 12) + "px";
    }
    root.classList.toggle("has-sheet", sheet);
    requestAnimationFrame(function () { pop.classList.add("on"); });
    hot = key; ask();
  }
  function hidePop(force) {
    if (pinned && !force) return;
    pinned = false; popKey = null; hot = null; pop.classList.remove("on"); pop.hidden = true; root.classList.remove("has-sheet"); ask();
  }

  // ---------- hint ----------
  var hintTimer = 0, armed = false;
  function hint(txt, flash) {
    if (!hintEl) return;
    var base = finePointer ? (armed ? "Scroll to zoom · double-click to reset" : "Drag to rotate · click, then scroll to zoom") : "Two fingers to rotate and zoom · tap a site";
    hintEl.textContent = txt || base; hintEl.classList.toggle("flash", !!flash);
    clearTimeout(hintTimer); hintEl.style.opacity = "";
    if (txt) hintTimer = setTimeout(function () { hint(); }, 2400);
    else if (!finePointer) hintTimer = setTimeout(function () { hintEl.style.opacity = "0"; }, 5000);
  }

  // =====================================================================================================================
  // shared: the switch
  // =====================================================================================================================
  var onMode = function () {};
  if (tabsRoot) tabsRoot.addEventListener("v3:tab", function (e) {
    var id = e.detail && e.detail.id; if (id !== "cx-t-solo" && id !== "cx-t-cluster") return;
    var m = id === "cx-t-solo" ? 0 : 1; if (m === mode) return; mode = m; hidePop(true); onMode(m);
  });

  // =====================================================================================================================
  // start when the block comes near the viewport
  // =====================================================================================================================
  function start() {
    if (started) return; started = true;
    var want = Q.get("cx");
    fetch(BASE + "scene.json").then(function (r) { if (!r.ok) throw new Error("scene"); return r.json(); }).then(function (s) {
      SC = s;
      var maxM = Math.max.apply(null, SITES.map(function (x) { return s.routes[x.id].m; }));
      SITES.forEach(function (x) { x.m = s.routes[x.id].m; x.drive = fmtMin(x.m / maxM * 95); });
      if (want === "still" || (navigator.connection && navigator.connection.saveData)) return still("asked");
      var G = getGL(); if (!G) return still("no webgl");
      if (want !== "gl" && G.soft) return still("software renderer");
      loadTerrain(function (H) { if (!H) return still("terrain"); try { gl3d(G, H); } catch (e) { console.warn("cluster 3D:", e); still("init"); } });
    }).catch(function (e) { console.warn("cluster:", e); still("data"); });
  }
  if ("IntersectionObserver" in W) {
    var io0 = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io0.disconnect(); start(); } }, { rootMargin: "700px 0px" });
    io0.observe(root);
  } else start();

  function getGL() {
    var o = { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" };
    var g = null, v2 = false;
    try { g = cv.getContext("webgl2", o); v2 = !!g; if (!g) g = cv.getContext("webgl", o) || cv.getContext("experimental-webgl", o); } catch (e) { g = null; }
    if (!g) return null;
    if (!v2 && !g.getExtension("OES_standard_derivatives")) return null;
    var soft = false;
    try { var ri = g.getExtension("WEBGL_debug_renderer_info"); var rn = ri ? g.getParameter(ri.UNMASKED_RENDERER_WEBGL) : ""; soft = /swiftshader|llvmpipe|software|basic render/i.test(rn || ""); } catch (e) {}
    return { g: g, v2: v2, soft: soft };
  }

  function loadTerrain(cb) {
    var n = SC.grid.n, tries = ["terrain.webp", "terrain.png"];
    (function next() {
      var f = tries.shift(); if (!f) return cb(null);
      var img = new Image(); img.decoding = "async";
      img.onload = function () {
        try {
          var c = d.createElement("canvas"); c.width = n; c.height = n;
          var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
          var px = x.getImageData(0, 0, n, n).data, H = new Float32Array(n * n), ok = true;
          for (var i = 0; i < n * n; i++) H[i] = ((px[i * 4] << 8) | px[i * 4 + 1]) * SC.grid.scale + SC.grid.base;
          SC.grid.check.forEach(function (k) { if (((px[k[0] * 4] << 8) | px[k[0] * 4 + 1]) !== k[1]) ok = false; });
          if (!ok) return next();
          cb(H);
        } catch (e) { next(); }
      };
      img.onerror = next; img.src = BASE + f;
    })();
  }

  // =====================================================================================================================
  // the 2D still with hotspots (no WebGL, a software renderer, Save-Data, or a phone that cannot keep up)
  // =====================================================================================================================
  function still(why) {
    if (failed) return; failed = true;
    root.classList.remove("is-gl"); root.classList.add("is-still"); root.setAttribute("data-cx-mode", "still:" + why);
    try { var lc = cv.getContext && (cv.__gl); if (lc && lc.getExtension("WEBGL_lose_context")) lc.getExtension("WEBGL_lose_context").loseContext(); } catch (e) {}
    cv.style.display = "none"; labs.innerHTML = "";
    var PH = function () { return stage.clientWidth < 900; };
    var pics = {};
    function pic(kind) {
      var p = d.createElement("picture"); p.className = "cx-pic cx-pic-" + kind;
      var nm = kind === "solo" ? "solo-b1" : "cluster-b1";
      p.innerHTML = '<source media="(max-width: 899.98px)" type="image/webp" srcset="' + BASE + nm + '-phone-s.webp">' +
        '<source media="(max-width: 899.98px)" srcset="' + BASE + nm + '-phone-s.jpg">' +
        '<source type="image/webp" srcset="' + BASE + nm + "-desktop-s.webp 1600w" + (kind === "cluster" ? ", " + BASE + nm + "-desktop.webp 2880w" : "") + '" sizes="100vw">' +
        '<img src="' + BASE + nm + '-desktop-s.jpg" alt="" decoding="async">';
      p.style.cssText = "position:absolute;inset:0;transition:opacity .6s ease";
      stillHost.appendChild(p); return p;
    }
    stillHost.innerHTML = ""; pics.cluster = pic("cluster"); pics.solo = pic("solo");
    var spots = [];
    function box() {   // where the image actually sits (object-fit: cover)
      var sw = stage.clientWidth, sh = stage.clientHeight, ph = PH(), iw = ph ? 400 : 1600, ih = ph ? 640 : 800;
      var k = Math.max(sw / iw, sh / ih); return { k: k, ox: (sw - iw * k) / 2, oy: (sh - ih * k) / 2 };
    }
    function build() {
      labs.innerHTML = ""; spots = [];
      var ph = PH(), C = SC.still[(mode ? "cluster-" : "solo-") + (ph ? "phone" : "desktop")], b = box();
      function at(p) { return [b.ox + p[0] * b.k, b.oy + p[1] * b.k]; }
      function add(key, p, html, cls) {
        var q = at(p), e = d.createElement("button"); e.type = "button"; e.className = "cx-lab cx-site " + (cls || "");
        e.innerHTML = html; e.style.transform = "translate(" + q[0] + "px," + q[1] + "px) translate(-50%, -50%)"; labs.appendChild(e);
        e.setAttribute("aria-describedby", "cx-pop");
        e.addEventListener("click", function (ev) { ev.stopPropagation(); if (popKey === key && pinned) hidePop(true); else showPop(key, q[0], q[1], true); });
        e.addEventListener("pointerenter", function (ev) { if (ev.pointerType === "mouse" && !pinned) showPop(key, q[0], q[1]); });
        e.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse") hidePop(); });
        e.addEventListener("focus", function () { showPop(key, q[0], q[1]); });
        e.addEventListener("blur", function () { hidePop(); });
        spots.push(e);
      }
      if (mode) {
        SITES.forEach(function (s) { add("site:" + s.id, C.sites[s.id], "<b>" + s.name + "</b><span>" + mwTxt(s.mw) + "<small>MW</small></span>"); });
        add("hub", C.hub, "<b class=\"cx-chip\">" + (ph ? "Crew base" : "Crew base · shared spares") + "</b>");
      } else {
        var cp = C.campus;
        add("wells", cp.wells, "<b>Energy source</b>"); add("yard", cp.yard, "<b>4 + 1 engines</b>"); add("hall", cp.hall, "<b>AI modules</b>");
        var f = C.fiber[Math.min(C.fiber.length - 1, ph ? 6 : 10)]; add("fiber", f, "<b>Fiber out</b>");
      }
      pics.cluster.style.opacity = mode ? 1 : 0; pics.solo.style.opacity = mode ? 0 : 1;
    }
    onMode = function () { build(); };
    build();
    var rq = 0; W.addEventListener("resize", function () { cancelAnimationFrame(rq); rq = requestAnimationFrame(build); });
    stage.addEventListener("click", function () { hidePop(true); });
    tools.hidden = true;
  }

  // =====================================================================================================================
  // the 3D scene
  // =====================================================================================================================
  var hot = null, ask = function () {};
  function gl3d(G, HT) {
    var gl = G.g, V2 = G.v2; cv.__gl = gl;
    var n = SC.grid.n, S = SC.grid.S, step = 2 * S / (n - 1);
    function hAt(x, z) {
      var fx = Math.min(Math.max((x + S) / step, 0), n - 1.001), fz = Math.min(Math.max((z + S) / step, 0), n - 1.001);
      var i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * n + i;
      return (HT[k] * (1 - u) + HT[k + 1] * u) * (1 - v) + (HT[k + n] * (1 - u) + HT[k + n + 1] * u) * v;
    }

    // ---------- shaders ----------
    function src(kind, body) {
      if (V2) return "#version 300 es\nprecision highp float;\n" + (kind === "v" ? "#define attribute in\n#define varying out\n" : "#define varying in\nout vec4 oc_;\n#define gl_FragColor oc_\n") + body;
      return (kind === "f" ? "#extension GL_OES_standard_derivatives : enable\n" : "") + "precision highp float;\n" + body;
    }
    function prog(vs, fs, attrs) {
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, src("v", vs))); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src("f", fs)));
      attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < nu; i++) { var inf = gl.getActiveUniform(p, i), nm = inf.name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, nm); }
      return { p: p, u: u, n: attrs.length };
    }
    var TERRAIN = prog(
      "attribute vec3 aP; attribute vec3 aN; uniform mat4 uVP; varying vec3 vP; varying vec3 vN;\n" +
      "void main(){ vP = aP; vN = aN; gl_Position = uVP * vec4(aP, 1.0); }",
      "varying vec3 vP; varying vec3 vN;\n" +
      "uniform vec3 uBg; uniform vec3 uInk; uniform vec3 uCam; uniform float uPx; uniform float uFar; uniform float uEdge; uniform float uFill; uniform float uLine; uniform float uRelief;\n" +
      "uniform vec4 uG[8];\n" +
      "float ln(float v, float w){ float fw = fwidth(v); float dd = abs(fract(v + 0.5) - 0.5) / max(fw, 1e-5); return clamp(w * 0.5 + 0.5 - dd, 0.0, 1.0) * (1.0 - smoothstep(0.16, 0.42, fw)); }\n" +
      "float cl(float v, float w){ return ln(v, w) * smoothstep(0.0006, 0.004, fwidth(v)); }\n" +
      "void main(){\n" +
      "  float h = vP.y;\n" +
      "  float minor = cl(h / 12.0, 0.75 * uPx);\n" +
      "  float major = cl(h / 60.0, 1.15 * uPx);\n" +
      "  float grid = max(ln(vP.x / 120.0, 0.6 * uPx), ln(vP.z / 120.0, 0.6 * uPx));\n" +
      "  float pool = 0.0;\n" +
      "  for (int i = 0; i < 8; i++) { vec2 q = vP.xz - uG[i].xy; pool += uG[i].w * exp(-dot(q, q) / (uG[i].z * uG[i].z)); }\n" +
      "  vec3 nn = normalize(vN); float sh = clamp(dot(nn, normalize(vec3(-0.55, 0.78, 0.30))), 0.0, 1.0);\n" +
      "  float a = (minor * 0.24 + major * 0.5 + grid * 0.075) * uLine;\n" +
      "  a *= 0.6 + 0.6 * sh;\n" +
      "  a = a * (1.0 + pool * 1.6) + pool * uFill;\n" +
      "  float dist = length(vP - uCam);\n" +
      "  float fog = 1.0 - smoothstep(uFar * 0.42, uFar, dist);\n" +
      "  float edge = 1.0 - smoothstep(uEdge - 900.0, uEdge, max(abs(vP.x), abs(vP.z)));\n" +
      "  float tone = (sh - 0.62) * uRelief;\n" +
      "  float k = clamp(a + tone, 0.0, 1.0) * fog * edge;\n" +
      "  gl_FragColor = vec4(mix(uBg, uInk, k), 1.0);\n" +
      "}", ["aP", "aN"]);
    // screen-space ribbons: routes, rings, fences, pads, box edges
    var LINE = prog(
      "attribute vec3 aP; attribute vec3 aQ; attribute vec3 aR; attribute float aS; attribute float aT;\n" +
      "uniform mat4 uVP; uniform vec2 uRes; uniform float uW; varying float vT; varying float vS;\n" +
      "vec2 scr(vec4 c){ return c.xy / max(c.w, 1e-3) * 0.5 * uRes; }\n" +
      "void main(){\n" +
      "  vec4 c = uVP * vec4(aP, 1.0); vec4 cq = uVP * vec4(aQ, 1.0); vec4 cr = uVP * vec4(aR, 1.0);\n" +
      "  vec2 p = scr(c), q = scr(cq), r = scr(cr);\n" +
      "  vec2 d1 = p - q, d2 = r - p; d1 = length(d1) > 1e-4 ? normalize(d1) : normalize(d2 + vec2(1e-5)); d2 = length(d2) > 1e-4 ? normalize(d2) : d1;\n" +
      "  vec2 dir = d1 + d2; dir = length(dir) > 1e-4 ? normalize(dir) : d1;\n" +
      "  vec2 nm = vec2(-dir.y, dir.x); float m = 1.0 / max(dot(nm, vec2(-d1.y, d1.x)), 0.6);\n" +
      "  c.xy += nm * aS * uW * 0.5 * m / (0.5 * uRes) * c.w;\n" +
      "  if (c.w < 1e-3) c = vec4(0.0, 0.0, -2.0, 1.0);\n" +
      "  gl_Position = c; vT = aT; vS = aS;\n" +
      "}",
      "varying float vT; varying float vS;\n" +
      "uniform vec3 uInk; uniform float uA; uniform float uHead; uniform float uTail; uniform float uComet; uniform float uGrow; uniform float uSoft; uniform float uDash;\n" +
      "void main(){\n" +
      "  if (vT < 1.0 - uGrow) discard;\n" +
      "  float e = uSoft > 0.5 ? exp(-vS * vS * 3.2) : 1.0 - smoothstep(0.45, 1.0, abs(vS));\n" +
      "  float dt = uHead - vT; float k = (dt >= 0.0 && dt < uTail) ? pow(1.0 - dt / uTail, 2.4) : 0.0;\n" +
      "  float hd = exp(-pow((vT - uHead) / max(uTail * 0.06, 0.002), 2.0));\n" +
      "  float a = uA + uComet * (k * 0.85 + hd * 1.4);\n" +
      "  if (uDash > 0.0 && fract(vT * uDash) > 0.55) a *= 0.25;\n" +
      "  gl_FragColor = vec4(uInk, clamp(a, 0.0, 1.0) * e);\n" +
      "}", ["aP", "aQ", "aR", "aS", "aT"]);
    // glows, lights and cores: camera-facing quads sized in metres, held between a min and a max size on screen
    var SPRITE = prog(
      "attribute vec3 aC; attribute vec2 aO; attribute float aR; attribute float aK;\n" +
      "uniform mat4 uVP; uniform vec2 uRes; uniform float uFocal; uniform float uMin; uniform float uMax; uniform float uScale; varying vec2 vO; varying float vK;\n" +
      "void main(){ vec4 c = uVP * vec4(aC, 1.0); float px = clamp(aR * uFocal / max(c.w, 1.0), uMin, uMax) * uScale;\n" +
      "  c.xy += aO * px / (0.5 * uRes) * c.w; gl_Position = c; vO = aO; vK = aK; }",
      "varying vec2 vO; varying float vK; uniform vec3 uInk; uniform float uA; uniform float uHalo; uniform float uTime; uniform float uRing;\n" +
      "void main(){ float r = length(vO); if (r > 1.0) discard;\n" +
      "  float core = 1.0 - smoothstep(0.07, 0.15, r);\n" +
      "  float halo = exp(-r * r * 6.5) * uHalo;\n" +
      "  float rr = 0.44 + 0.05 * sin(uTime * 1.1 + vK * 6.283);\n" +
      "  float ring = (1.0 - smoothstep(0.0, 0.035, abs(r - rr))) * uRing;\n" +
      "  gl_FragColor = vec4(uInk, clamp((core + halo + ring) * uA, 0.0, 1.0)); }", ["aC", "aO", "aR", "aK"]);
    // solid faces of the campus boxes (they hide the lines behind them)
    var SOLID = prog(
      "attribute vec3 aP; attribute vec3 aN; uniform mat4 uVP; varying vec3 vN; void main(){ vN = aN; gl_Position = uVP * vec4(aP, 1.0); }",
      "varying vec3 vN; uniform vec3 uBg; uniform vec3 uInk; uniform float uA;\n" +
      "void main(){ float l = 0.5 + 0.5 * dot(normalize(vN), normalize(vec3(-0.5, 0.8, 0.3))); gl_FragColor = vec4(mix(uBg, uInk, uA * (0.35 + 0.65 * l)), 1.0); }", ["aP", "aN"]);

    // ---------- geometry ----------
    function buf(data, target) { var b = gl.createBuffer(); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    // terrain
    var P = new Float32Array(n * n * 3), N3 = new Float32Array(n * n * 3);
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var k = j * n + i; P[k * 3] = -S + i * step; P[k * 3 + 1] = HT[k]; P[k * 3 + 2] = -S + j * step;
      var hl = HT[j * n + Math.max(0, i - 1)], hr = HT[j * n + Math.min(n - 1, i + 1)], hd = HT[Math.max(0, j - 1) * n + i], hu = HT[Math.min(n - 1, j + 1) * n + i];
      var nx = hl - hr, ny = 4 * step, nz = hd - hu, nl = Math.hypot(nx, ny, nz); N3[k * 3] = nx / nl; N3[k * 3 + 1] = ny / nl; N3[k * 3 + 2] = nz / nl;
    }
    var idx = new Uint16Array((n - 1) * (n - 1) * 6), q = 0;
    for (j = 0; j < n - 1; j++) for (i = 0; i < n - 1; i++) { var a0 = j * n + i; idx[q++] = a0; idx[q++] = a0 + n; idx[q++] = a0 + 1; idx[q++] = a0 + 1; idx[q++] = a0 + n; idx[q++] = a0 + n + 1; }
    var T = { p: buf(P), n: buf(N3), i: buf(idx, gl.ELEMENT_ARRAY_BUFFER), c: idx.length };

    // ribbons: a polyline -> two vertices per point (this, prev, next, side, t)
    function ribbon(pts, closed) {
      var m = pts.length, L = [0];
      for (var a = 1; a < m; a++) L.push(L[a - 1] + Math.hypot(pts[a][0] - pts[a - 1][0], pts[a][1] - pts[a - 1][1], pts[a][2] - pts[a - 1][2]));
      var tot = L[m - 1] || 1, cnt = closed ? m + 1 : m, f = new Float32Array(cnt * 2 * 11), o = 0;
      for (var b = 0; b < cnt; b++) {
        var ii = b % m, p = pts[ii];
        var pv = b > 0 ? pts[(b - 1) % m] : (closed ? pts[m - 1] : [2 * p[0] - pts[1][0], 2 * p[1] - pts[1][1], 2 * p[2] - pts[1][2]]);
        var nx2 = b < cnt - 1 ? pts[(b + 1) % m] : (closed ? pts[1 % m] : [2 * p[0] - pts[m - 2][0], 2 * p[1] - pts[m - 2][1], 2 * p[2] - pts[m - 2][2]]);
        var t = closed ? b / m : L[ii] / tot;
        for (var s = -1; s <= 1; s += 2) { f.set([p[0], p[1], p[2], pv[0], pv[1], pv[2], nx2[0], nx2[1], nx2[2], s, t], o); o += 11; }
      }
      return { b: buf(f), c: cnt * 2, len: tot };
    }
    // segments (many short lines in one buffer): each segment its own little strip, joined by degenerate triangles
    function segs(list) {
      var f = [];
      list.forEach(function (sg, z) {
        var A = sg[0], B = sg[1], pa = [2 * A[0] - B[0], 2 * A[1] - B[1], 2 * A[2] - B[2]], pb = [2 * B[0] - A[0], 2 * B[1] - A[1], 2 * B[2] - A[2]];
        var v = [[A, pa, B, -1], [A, pa, B, 1], [B, A, pb, -1], [B, A, pb, 1]];
        if (z > 0) f.push(v[0]);
        v.forEach(function (x) { f.push(x); });
        f.push(v[3]);
      });
      var o = new Float32Array(f.length * 11);
      f.forEach(function (x, i2) { o.set([x[0][0], x[0][1], x[0][2], x[1][0], x[1][1], x[1][2], x[2][0], x[2][1], x[2][2], x[3], 0.5], i2 * 11); });
      return { b: buf(o), c: f.length, len: 1 };
    }
    function drape(xz, lift, every) {
      var out = [], e = every || 15;
      for (var a = 0; a < xz.length - 1; a++) {
        var x0 = xz[a][0], z0 = xz[a][1], x1 = xz[a + 1][0], z1 = xz[a + 1][1], L2 = Math.hypot(x1 - x0, z1 - z0), m2 = Math.max(1, Math.ceil(L2 / e));
        for (var b = 0; b < m2; b++) { var t2 = b / m2, x = x0 + (x1 - x0) * t2, z = z0 + (z1 - z0) * t2; out.push([x, hAt(x, z) + lift, z]); }
      }
      var l = xz[xz.length - 1]; out.push([l[0], hAt(l[0], l[1]) + lift, l[1]]);
      return out;
    }
    function loop(cx, cz, rx, rz, nseg, lift) { var o = []; for (var a = 0; a < nseg; a++) { var u = a / nseg * Math.PI * 2; o.push([cx + Math.cos(u) * rx, cz + Math.sin(u) * rz]); } o.push(o[0]); return drape(o, lift, 25); }
    function rect(cx, cz, rot, a, b) {   // the well-pad rectangles (rotation in its Blender frame)
      var c = Math.cos(rot), s = Math.sin(rot), o = [];
      [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]].forEach(function (p) { var dx = p[0] * c - p[1] * s, dy = p[0] * s + p[1] * c; o.push([cx + dx, cz - dy]); });
      return o;
    }

    var C = SC.campus, HUB = [C.hub[0], C.hub[1]], HY = hAt(HUB[0], HUB[1]);
    // routes (site -> crew base)
    var R = SITES.map(function (s) {
      var pts = SC.routes[s.id].pts.slice(); pts.push(HUB);
      var pp = drape(pts, 7, 12), rb = ribbon(pp, false), L3 = rb.len;
      return { s: s, pts: pp, rb: rb, len: L3, per: 6.2 + (s.m % 7) * 0.45, ph: (s.m % 11) / 11 };
    });
    var site3 = {}; SITES.forEach(function (s) { var p = SC.sites[s.id]; site3[s.id] = [p[0], hAt(p[0], p[1]) + 16, p[1]]; });
    // the lease ring, the crew-base rings
    function ringR() { return stage.clientWidth < 900 ? 2200 : 2500; }
    var RING = {}; [2200, 2500].forEach(function (r) { RING[r] = ribbon(loop(HUB[0], HUB[1], r, r * 0.95, 220, 5), true); });
    var CREW = [260, 520, 880].map(function (r) { return ribbon(loop(HUB[0], HUB[1], r, r * 0.95, 120, 3), true); });
    var ringPts = {}; [2200, 2500].forEach(function (r) { ringPts[r] = loop(HUB[0], HUB[1], r, r * 0.95, 96, 5); });
    // standalone: wells -> engines -> hall -> fiber out
    var fib = SC.fiber.pts.slice(0, 90);
    var flowXZ = [C.wells, [C.yard[0] - 30, 0], C.yard, [60, 0], C.hall].concat(fib);
    var FLOW = drape(flowXZ, 4, 10), flowRb = ribbon(FLOW, false);
    // ground drawings: the campus fence, the pads, the industrial platform and the landfill toe
    var F = C.fence, ground = [], fenceXZ = [[F[0], F[2]], [F[1], F[2]], [F[1], F[3]], [F[0], F[3]], [F[0], F[2]]];
    var FENCE = ribbon(drape(fenceXZ, 1.5, 10), false);
    SC.pads.forEach(function (p) { ground.push(ribbon(drape(rect(p[0], p[1], p[2], p[3], p[4]), 1.2, 8), false)); });
    var I2 = SC.industry; ground.push(ribbon(drape([[I2[0] - I2[2], I2[1] - I2[3]], [I2[0] + I2[2], I2[1] - I2[3]], [I2[0] + I2[2], I2[1] + I2[3]], [I2[0] - I2[2], I2[1] + I2[3]], [I2[0] - I2[2], I2[1] - I2[3]]], 1.5, 20), false));
    var LF = SC.landfill; ground.push(ribbon(loop(LF[0], LF[1], LF[2] + 40, (LF[2] + 40) * 0.8, 90, 2), true));
    // campus boxes: AI modules and dry coolers round the hall, 4 + 1 engines in the yard, switchgear, wells
    var boxes = [];
    // drawn larger than life so they read at this distance (a schematic): two rows of AI modules with dry coolers outside them,
    // 4 + 1 engines in the yard, the switchgear between them and the hall, and the wells at the west end
    for (var bi = 0; bi < 5; bi++) { var hx0 = C.hall[0] - 64 + bi * 32; boxes.push([hx0, -17, 24, 8, 7, 1]); boxes.push([hx0, 17, 24, 8, 7, 1]); boxes.push([hx0, 44, 18, 6, 4, 0]); boxes.push([hx0, -44, 18, 6, 4, 0]); }
    for (bi = 0; bi < 5; bi++) boxes.push([C.yard[0], -56 + bi * 28, 20, 7, 7, 2]);
    boxes.push([66, 0, 14, 8, 5, 3]);
    [[-182, -38], [-150, 26], [-204, 16], [-134, -14]].forEach(function (w) { boxes.push([w[0], w[1], 8, 8, 11, 4]); });
    var faceF = [], faceN = [], edgeL = [];
    boxes.forEach(function (bx) {
      var x = bx[0], z = bx[1], hx = bx[2] / 2, hz = bx[3] / 2, y0 = hAt(x, z) + 0.2, y1 = y0 + bx[4];
      var v = [[x - hx, y0, z - hz], [x + hx, y0, z - hz], [x + hx, y0, z + hz], [x - hx, y0, z + hz], [x - hx, y1, z - hz], [x + hx, y1, z - hz], [x + hx, y1, z + hz], [x - hx, y1, z + hz]];
      [[4, 5, 6, 7, [0, 1, 0]], [0, 1, 5, 4, [0, 0, -1]], [1, 2, 6, 5, [1, 0, 0]], [2, 3, 7, 6, [0, 0, 1]], [3, 0, 4, 7, [-1, 0, 0]]].forEach(function (f2) {
        [f2[0], f2[1], f2[2], f2[0], f2[2], f2[3]].forEach(function (vi) { faceF.push(v[vi][0], v[vi][1], v[vi][2]); faceN.push(f2[4][0], f2[4][1], f2[4][2]); });
      });
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e2) { edgeL.push([v[e2[0]], v[e2[1]]]); });
      if (bx[5] === 1) for (var r2 = 1; r2 < 4; r2++) { var xx = x - hx + r2 * bx[2] / 4; edgeL.push([[xx, y1, z - hz], [xx, y1, z + hz]]); }
    });
    var BOX = { p: buf(new Float32Array(faceF)), n: buf(new Float32Array(faceN)), c: faceF.length / 3 }, EDGES = segs(edgeL);
    // sprites: the five sites, the crew base, and the small lights of each cluster (well pads, the landfill, the platform, the campus)
    var spr = [], rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(7);
    function sp(p, r, kk, grp) { [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (o) { spr.push(p[0], p[1], p[2], o[0], o[1], r, kk, grp); }); }
    var GROUPS = { big: [], small: [], hub: [], solo: [] };
    SITES.forEach(function (s, i3) { GROUPS.big.push(spr.length / 8); sp(site3[s.id], 120 * Math.sqrt(s.mw / 3), i3 / 5, 0); });
    var bigEnd = spr.length / 8;
    SC.pads.forEach(function (p) { sp([p[0], hAt(p[0], p[1]) + 8, p[1]], 16, rnd(), 1); });
    for (var li = 0; li < 14; li++) { var aa = rnd() * 6.283, rr2 = 60 + rnd() * 240; sp([LF[0] + Math.cos(aa) * rr2, hAt(LF[0] + Math.cos(aa) * rr2, LF[1] + Math.sin(aa) * rr2 * 0.8) + 8, LF[1] + Math.sin(aa) * rr2 * 0.8], 14, rnd(), 1); }
    for (li = 0; li < 14; li++) { var ix = I2[0] + (rnd() - 0.5) * I2[2] * 1.6, iz = I2[1] + (rnd() - 0.5) * I2[3] * 1.6; sp([ix, hAt(ix, iz) + 8, iz], 14, rnd(), 1); }
    var smallEnd = spr.length / 8;
    sp([HUB[0], HY + 20, HUB[1]], 170, 0.3, 2);
    var hubEnd = spr.length / 8;
    sp([C.wells[0], hAt(C.wells[0], C.wells[1]) + 10, C.wells[1]], 40, 0.1, 3); sp([C.hall[0], HY + 10, C.hall[1]], 50, 0.6, 3); sp([C.yard[0], hAt(C.yard[0], 0) + 10, 0], 38, 0.8, 3);
    var SPR = { b: buf(new Float32Array(spr)), big: [0, bigEnd], small: [bigEnd, smallEnd - bigEnd], hub: [smallEnd, hubEnd - smallEnd], solo: [hubEnd, spr.length / 8 - hubEnd] };

    // ---------- camera ----------
    function mat4() { return new Float32Array(16); }
    function mul(a, b) { var o = mat4(); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s2 = 0; for (var k2 = 0; k2 < 4; k2++) s2 += a[k2 * 4 + r] * b[c * 4 + k2]; o[c * 4 + r] = s2; } return o; }
    function persp(fovy, asp, nr, fr, sx, sy) { var f = 1 / Math.tan(fovy / 2), o = mat4(); o[0] = f / asp; o[5] = f; o[8] = -sx; o[9] = -sy; o[10] = (fr + nr) / (nr - fr); o[11] = -1; o[14] = 2 * fr * nr / (nr - fr); return o; }
    function lookAt(e, t) {
      var zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl;
      var xx = zz, xy = 0, xz = -zx, xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl;      // x = up(0,1,0) cross z
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      var o = mat4(); o[0] = xx; o[4] = xy; o[8] = xz; o[1] = yx; o[5] = yy; o[9] = yz; o[2] = zx; o[6] = zy; o[10] = zz;
      o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1; return o;
    }
    var DEG = Math.PI / 180, PMIN = 12 * DEG, PMAX = 75 * DEG;
    function views() {
      var ph = stage.clientWidth < 900, wide = stage.clientWidth / Math.max(1, stage.clientHeight);
      if (ph) return {
        cluster: { tx: HUB[0] - 120, tz: 60, yaw: 70 * DEG, pitch: 54 * DEG, dist: 10400 / Math.min(1, wide * 1.35), fov: 36 * DEG, sx: 0, sy: 0.13 },
        solo: { tx: 30, tz: 0, yaw: 90 * DEG, pitch: 46 * DEG, dist: 1150, fov: 36 * DEG, sx: 0, sy: 0.14 } };
      return {
        cluster: { tx: HUB[0] + 60, tz: -40, yaw: 62 * DEG, pitch: 32 * DEG, dist: 10500 * Math.max(1, 1.9 / wide), fov: 22 * DEG, sx: 0.4, sy: 0.1 },
        solo: { tx: 60, tz: 30, yaw: 8 * DEG, pitch: 34 * DEG, dist: 1500 * Math.max(1, 1.9 / wide), fov: 22 * DEG, sx: 0.36, sy: 0.1 } };
    }
    var VW = views(), cam = {}, goal = {};
    function copy(a) { var o = {}; for (var k3 in a) o[k3] = a[k3]; return o; }
    function setView(m, now) { var v = VW[m ? "cluster" : "solo"]; goal = copy(v); if (now) cam = copy(v); }
    setView(mode, true);
    var DIST = { min: 600, max: 16000 }, BOUND = 2700;
    var drift = 0, lastUser = -1e9;
    function eye(c) { var y = c.yaw + drift, p = c.pitch, ty = hAt(c.tx, c.tz); return [c.tx - Math.sin(y) * Math.cos(p) * c.dist, ty + Math.sin(p) * c.dist, c.tz + Math.cos(y) * Math.cos(p) * c.dist]; }
    var VP = mat4(), E3 = [0, 0, 0], RES = [1, 1], DPR = 1, focal = 1;
    function camUpdate() {
      var e = eye(cam), ty = hAt(cam.tx, cam.tz);
      var g2 = hAt(e[0], e[2]) + 60; if (e[1] < g2) { cam.pitch = Math.min(PMAX, cam.pitch + 0.02); e = eye(cam); }
      var nr = Math.max(8, cam.dist * 0.03), fr = cam.dist * 3 + 9000;
      VP = mul(persp(cam.fov, RES[0] / RES[1], nr, fr, cam.sx, cam.sy), lookAt(e, [cam.tx, ty, cam.tz])); E3 = e;
      focal = 0.5 * RES[1] / Math.tan(cam.fov / 2);
    }
    function project(p) {
      var x = p[0], y = p[1], z = p[2], m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 1) return null;
      var cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, cy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
      return [(cx * 0.5 + 0.5) * RES[0] / DPR, (0.5 - cy * 0.5) * RES[1] / DPR, w];
    }

    // ---------- colours from the section's own band ----------
    var COL = {};
    function readTheme() {
      var bg = getComputedStyle(root).backgroundColor.match(/[\d.]+/g) || [5, 5, 6];
      var b = [bg[0] / 255, bg[1] / 255, bg[2] / 255], lum = 0.2126 * b[0] + 0.7152 * b[1] + 0.0722 * b[2], dark = lum < 0.5;
      COL = dark
        ? { dark: true, bg: b, ink: [0.95, 0.96, 0.97], line: 1.0, fill: 0.16, relief: 0.05, glowA: 0.9, halo: 0.5, route: 0.62, comet: 1.0, ring: 0.3, crew: 0.10, ground: 0.34, edge: 0.85, solid: 0.05, small: 0.8 }
        : { dark: false, bg: b, ink: [0.043, 0.047, 0.055], line: 0.88, fill: 0.045, relief: 0.035, glowA: 0.85, halo: 0.2, route: 0.7, comet: 0.95, ring: 0.34, crew: 0.12, ground: 0.4, edge: 0.9, solid: 0.03, small: 0.75 };
      gl.clearColor(b[0], b[1], b[2], 1);
    }
    readTheme();

    // ---------- labels and hotspots ----------
    var LAB = [];
    function lab(key, p3, html, cls, btn, extra) {
      var e = d.createElement(btn ? "button" : "span"); e.className = "cx-lab " + (cls || ""); e.innerHTML = html;
      if (btn) {
        e.type = "button"; e.setAttribute("aria-describedby", "cx-pop");
        e.addEventListener("focus", function () { var L = LAB.filter(function (x) { return x.e === e; })[0]; if (L && L.s) showPop(key, L.s[0], L.s[1]); });
        e.addEventListener("blur", function () { if (!pinned) hidePop(); });
        e.addEventListener("click", function (ev) { ev.stopPropagation(); if (dragMoved) return; var L = LAB.filter(function (x) { return x.e === e; })[0]; if (popKey === key && pinned) hidePop(true); else if (L && L.s) showPop(key, L.s[0], L.s[1], true); });
        e.addEventListener("pointerenter", function (ev) { if (ev.pointerType === "mouse" && !drag) { var L = LAB.filter(function (x) { return x.e === e; })[0]; if (L && L.s && !pinned) showPop(key, L.s[0], L.s[1]); } });
        e.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse" && !pinned) hidePop(); });
      }
      labs.appendChild(e); var L = { key: key, p: p3, e: e, s: null, m: extra && extra.m, dy: (extra && extra.dy) || 0, dx: (extra && extra.dx) || 0, k: (extra && extra.k) || 0 };
      LAB.push(L); return L;
    }
    var ringLab = null;
    function buildLabels() {
      labs.innerHTML = ""; LAB = [];
      var ph = stage.clientWidth < 900;
      SITES.forEach(function (s) {
        var L = lab("site:" + s.id, site3[s.id], "<b>" + s.name + "</b><span>" + mwTxt(s.mw) + "<small>MW</small></span>", "cx-site up", true, { m: 1, dy: -12 });
        L.e.setAttribute("aria-label", s.name + ", sample site, " + mwTxt(s.mw) + " MW, about " + s.drive + " drive from the crew base. Joins the master lease when it is ready.");
      });
      var hl = lab("hub", [HUB[0], HY + 10, HUB[1]], "<b class=\"cx-chip\">" + (ph ? "Crew base" : "Crew base · shared spares") + "</b>", "cx-site", true, { m: 1, dy: 34 });
      hl.e.setAttribute("aria-label", "Crew base with shared spares: one crew for every site in the region.");
      if (!ph) R.forEach(function (r) { var p = r.pts[Math.floor(r.pts.length * 0.42)]; lab("link:" + r.s.id, [p[0], p[1] + 6, p[2]], r.s.drive + " drive", "cx-pill", false, { m: 1 }); });
      ringLab = lab("ring", ringPts[ringR()][0], "One master lease · one tenant", "cx-tag cx-site", true, { m: 1, k: 1 });
      ringLab.e.setAttribute("aria-label", "One master lease, one tenant: each site joins as a schedule when it is ready.");
      var ty0 = hAt(0, 0);
      if (!ph) lab("fence", [0, ty0 + 6, C.fence[2]], "<b>One source · one fence</b>", "cx-site cx-tag", true, { m: 0, dy: -26 });
      lab("wells", [C.wells[0], hAt(C.wells[0], 0) + 12, C.wells[1]], "<b>Energy source</b>", "cx-site cx-tag dim", true, { m: 0, dy: -26 });
      lab("yard", [C.yard[0], hAt(C.yard[0], 0) + 12, C.yard[1]], "<b>4 + 1 engines</b>", "cx-site cx-tag dim", true, { m: 0, dy: 30 });
      lab("hall", [C.hall[0], HY + 12, C.hall[1]], "<b>AI modules</b>", "cx-site cx-tag dim", true, { m: 0, dy: -30 });
      var fp = FLOW[Math.min(FLOW.length - 1, 70)];
      lab("fiber", [fp[0], fp[1] + 8, fp[2]], "<b>Fiber out</b>", "cx-site cx-tag dim", true, { m: 0, dy: -22 });
    }
    buildLabels();
    function placeLabels() {
      var sw = RES[0] / DPR, sh = RES[1] / DPR;
      // the lease tag sits on the ring's visible stretch on the right, clear of the widgets (the panel bottom left, the drawers bottom right)
      if (ringLab) {
        var best = null, ph2 = sw < 900, x0 = ph2 ? 90 : sw * 0.45, x1 = sw - (ph2 ? 90 : 170), y0 = ph2 ? 110 : sh * 0.16, y1 = ph2 ? sh - 200 : sh * 0.66;
        var keep = SITES.map(function (s) { return project(site3[s.id]); }).concat([project([HUB[0], HY, HUB[1]])]).filter(Boolean);
        ringPts[ringR()].forEach(function (p) {
          var s2 = project(p); if (!s2 || s2[0] < x0 || s2[0] > x1 || s2[1] < y0 || s2[1] > y1) return;
          if (keep.some(function (k) { return Math.abs(k[0] - s2[0]) < 170 && s2[1] - k[1] > -125 && s2[1] - k[1] < 40; })) return;   // clear of the site labels
          if (!best || s2[0] - s2[1] * 0.4 > best[0] - best[1] * 0.4) best = s2;
        });
        ringLab.fixed = best && !ph2 ? [best[0] - 10, best[1] - 14] : null;
      }
      LAB.forEach(function (L) {
        var vis = L.m === undefined ? 1 : (L.m ? smooth(modeT, 0.55, 1) : 1 - smooth(modeT, 0, 0.45));
        var s3 = L.fixed !== undefined ? L.fixed : project(L.p);
        if (!s3 || vis < 0.02 || s3[0] < -60 || s3[0] > sw + 60 || s3[1] < -40 || s3[1] > sh + 40) { L.e.style.opacity = 0; L.e.style.visibility = "hidden"; L.s = null; return; }
        L.s = [s3[0] + L.dx, s3[1] + L.dy];
        var under = UI.some(function (r) { return s3[0] > r[0] && s3[0] < r[2] && s3[1] > r[1] && s3[1] < r[3]; });   // behind the type or a glass widget
        L.e.style.visibility = ""; L.e.style.opacity = (hot && hot !== L.key && L.key.indexOf("link:") < 0 ? 0.42 : 1) * (under ? 0.12 : 1) * vis;
        L.e.style.transform = "translate(" + L.s[0].toFixed(1) + "px," + L.s[1].toFixed(1) + "px) translate(-50%, " + (L.e.classList.contains("up") ? "-100%" : "-50%") + ")";
        L.e.tabIndex = vis > 0.5 ? 0 : -1;
      });
    }
    function smooth(x, a, b) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    // the boxes of the type and the widgets over the map, in stage pixels (labels that slide under them fade)
    var UI = [];
    function uiRects() {
      var sr = stage.getBoundingClientRect();
      UI = [".cx-head .v3-title", ".cx-head .v3-lede", ".cx-seg", ".cx-panel", ".cx-dock .cx-drawer", ".cx-hint", ".cx-reset.on"].reduce(function (a, s4) { return a.concat([].slice.call(root.querySelectorAll(s4))); }, []).map(function (e) {
        var r = e.getBoundingClientRect(); return [r.left - sr.left - 12, r.top - sr.top - 12, r.right - sr.left + 12, r.bottom - sr.top + 12];
      }).filter(function (r) { return r[2] - r[0] > 30 && r[3] > 0 && r[1] < sr.height; });
    }

    // ---------- hit testing on screen ----------
    function distSeg(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); }
    function hit(x, y) {
      var best = null, bd = 1e9;
      if (modeT > 0.5) {
        SITES.forEach(function (s) { var p = project(site3[s.id]); if (p) { var dd = Math.hypot(p[0] - x, p[1] - y); if (dd < 30 && dd < bd) { bd = dd; best = { k: "site:" + s.id, x: p[0], y: p[1] }; } } });
        var hp = project([HUB[0], HY, HUB[1]]); if (hp) { var dh = Math.hypot(hp[0] - x, hp[1] - y); if (dh < 34 && dh < bd) { bd = dh; best = { k: "hub", x: hp[0], y: hp[1] }; } }
        if (best) return best;
        R.forEach(function (r) {
          var prev = null; for (var a = 0; a < r.pts.length; a += 3) { var p = project(r.pts[a]); if (p && prev) { var dd = distSeg(x, y, prev, p); if (dd < 10 && dd < bd) { bd = dd; best = { k: "link:" + r.s.id, x: x, y: y }; } } prev = p; }
        });
        if (best) return best;
        var prv = null; ringPts[ringR()].forEach(function (p3) { var p = project(p3); if (p && prv) { var dd = distSeg(x, y, prv, p); if (dd < 9 && dd < bd) { bd = dd; best = { k: "ring", x: x, y: y }; } } prv = p; });
        return best;
      }
      [["wells", [C.wells[0], hAt(C.wells[0], 0) + 6, 0], 44], ["yard", [C.yard[0], hAt(C.yard[0], 0) + 5, 0], 46], ["hall", [C.hall[0], HY + 5, 0], 56]].forEach(function (h3) {
        var p = project(h3[1]); if (p) { var dd = Math.hypot(p[0] - x, p[1] - y); if (dd < h3[2] && dd < bd) { bd = dd; best = { k: h3[0], x: p[0], y: p[1] }; } }
      });
      if (best) return best;
      var pf = null; for (var a2 = 0; a2 < FLOW.length; a2 += 2) { var p4 = project(FLOW[a2]); if (p4 && pf && FLOW[a2][0] > C.fence[1]) { var d4 = distSeg(x, y, pf, p4); if (d4 < 10 && d4 < bd) { bd = d4; best = { k: "fiber", x: x, y: y }; } } pf = p4; }
      if (best) return best;
      var corners = [[C.fence[0], C.fence[2]], [C.fence[1], C.fence[2]], [C.fence[1], C.fence[3]], [C.fence[0], C.fence[3]]].map(function (c2) { return project([c2[0], hAt(c2[0], c2[1]), c2[1]]); });
      if (corners.every(Boolean)) { var inside = false; for (var i4 = 0, j4 = 3; i4 < 4; j4 = i4++) { var A = corners[i4], B = corners[j4]; if ((A[1] > y) !== (B[1] > y) && x < (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]) + A[0]) inside = !inside; } if (inside) return { k: "fence", x: x, y: y }; }
      return null;
    }

    // ---------- input ----------
    var drag = null, moved = 0, touchG = null, dragMoved = false;
    cv.tabIndex = 0; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Interactive 3D map of a sample cluster. Use the arrow keys to rotate, plus and minus to zoom, 0 to reset."); cv.removeAttribute("aria-hidden");
    cv.setAttribute("aria-describedby", "cx-desc");
    function user() { lastUser = now(); resetBtn.classList.add("on"); }
    // the whole map takes the pointer (labels included); the popup card and the hint keep their own clicks
    function onMap(e) { return !(e.target && e.target.closest && e.target.closest(".cx-pop, .cx-tools")); }
    function onLabel(e) { return !!(e.target && e.target.closest && e.target.closest(".cx-lab")); }
    stage.addEventListener("pointerdown", function (e) {
      if (!onMap(e)) return;
      dragMoved = false;
      if (e.pointerType === "touch") { drag = { tap: true, x: e.clientX, y: e.clientY, t: now(), lab: onLabel(e) }; moved = 0; return; }
      if (e.button !== 0 && e.button !== 2) return;
      armed = true; hint();
      drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey, t: now(), lab: onLabel(e) }; moved = 0;
      try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      root.classList.add("is-drag");
    });
    stage.addEventListener("contextmenu", function (e) { if (onMap(e)) e.preventDefault(); });
    stage.addEventListener("pointermove", function (e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (drag && !drag.tap) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        if (drag.pan) { var kp = goal.dist * 0.0011, cy = Math.cos(goal.yaw), sy = Math.sin(goal.yaw); goal.tx -= (dx * cy + dy * sy) * kp; goal.tz -= (dx * sy - dy * cy) * kp;
          goal.tx = Math.max(-BOUND, Math.min(BOUND, goal.tx)); goal.tz = Math.max(-BOUND, Math.min(BOUND, goal.tz)); }
        else { goal.yaw -= dx * 0.0055; goal.pitch = Math.max(PMIN, Math.min(PMAX, goal.pitch + dy * 0.0042)); }
        if (moved > 4) { dragMoved = true; user(); if (!pinned) hidePop(); }
        ask(); return;
      }
      if (drag && drag.tap) { moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); return; }
      if (e.pointerType !== "mouse" || pinned || e.target !== cv) return;
      var h2 = hit(x, y); cv.style.cursor = h2 ? "pointer" : "";
      if (h2) { if (h2.k !== popKey) showPop(h2.k, h2.x, h2.y); } else if (popKey) hidePop();
    });
    function endDrag(e) {
      if (!drag) return;
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, wasTap = moved < 8 && now() - drag.t < 600, lab2 = drag.lab;
      root.classList.remove("is-drag"); drag = null;
      if (wasTap && !lab2 && e.type === "pointerup") {        // a label pins its own card on click
        var h2 = hit(x, y);
        if (h2) { if (popKey === h2.k && pinned) hidePop(true); else showPop(h2.k, h2.x, h2.y, true); } else hidePop(true);
      }
    }
    stage.addEventListener("pointerup", endDrag); stage.addEventListener("pointercancel", endDrag);
    stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { armed = false; hint(); if (!pinned) hidePop(); } });
    stage.addEventListener("dblclick", function (e) { if (!onMap(e)) return; e.preventDefault(); resetView(); });
    stage.addEventListener("wheel", function (e) {
      if (!onMap(e)) return;
      if (!armed && !e.ctrlKey && !e.metaKey) { hint(MAC ? "Click the map first, or hold \u2318, to zoom" : "Click the map first, or hold Ctrl, to zoom", true); return; }
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      goal.dist = Math.max(DIST.min, Math.min(DIST.max, goal.dist * Math.exp(dy * (e.ctrlKey ? 0.006 : 0.0012))));
      user(); ask();
    }, { passive: false });
    cv.addEventListener("keydown", function (e) {
      var k4 = e.key, used = true;
      if (k4 === "ArrowLeft") goal.yaw += 0.12; else if (k4 === "ArrowRight") goal.yaw -= 0.12;
      else if (k4 === "ArrowUp") goal.pitch = Math.min(PMAX, goal.pitch + 0.08); else if (k4 === "ArrowDown") goal.pitch = Math.max(PMIN, goal.pitch - 0.08);
      else if (k4 === "+" || k4 === "=") goal.dist = Math.max(DIST.min, goal.dist / 1.25); else if (k4 === "-" || k4 === "_") goal.dist = Math.min(DIST.max, goal.dist * 1.25);
      else if (k4 === "0") resetView(); else if (k4 === "Escape") hidePop(true); else used = false;
      if (used) { e.preventDefault(); user(); ask(); }
    });
    // touch: one finger scrolls the page (touch-action: pan-y) and taps; two fingers rotate, tilt and pinch-zoom
    function tinfo(ts) { var a = ts[0], b = ts[1]; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), an: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) }; }
    stage.addEventListener("touchstart", function (e) { if (e.touches.length >= 2) { touchG = tinfo(e.touches); drag = null; e.preventDefault(); } }, { passive: false });
    stage.addEventListener("touchmove", function (e) {
      if (e.touches.length < 2 || !touchG) return;
      e.preventDefault();
      var t2 = tinfo(e.touches), da = t2.an - touchG.an; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
      goal.dist = Math.max(DIST.min, Math.min(DIST.max, goal.dist * touchG.d / Math.max(20, t2.d)));
      goal.yaw += da - (t2.x - touchG.x) * 0.006; goal.pitch = Math.max(PMIN, Math.min(PMAX, goal.pitch + (t2.y - touchG.y) * 0.005));
      touchG = t2; user(); if (!pinned) hidePop(); ask();
    }, { passive: false });
    stage.addEventListener("touchend", function (e) { if (e.touches.length < 2) touchG = null; });
    stage.addEventListener("click", function (e) { if (e.target === stage) hidePop(true); });
    function resetView() { VW = views(); setView(mode, REDUCED); drift = 0; lastUser = -1e9; resetBtn.classList.remove("on"); ask(); }
    resetBtn.addEventListener("click", function () { resetView(); cv.focus({ preventScroll: true }); });

    // ---------- the switch ----------
    onMode = function (m) { VW = views(); setView(m, REDUCED); if (REDUCED) modeT = m; buildLabels(); setTimeout(uiRects, 60); resetBtn.classList.remove("on"); ask(); };

    // ---------- size ----------
    var ADPR = Math.min(W.devicePixelRatio || 1, 2), slow = 0;
    function size() {
      var w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight); DPR = ADPR;
      var cw = Math.round(w * DPR), ch = Math.round(h * DPR);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      RES = [cw, ch]; gl.viewport(0, 0, cw, ch);
    }
    var lastW = 0, roq = 0;
    function onResize() { var w = stage.clientWidth; size(); uiRects(); if (Math.abs(w - lastW) > 40 || (w < 900) !== (lastW < 900)) { var keep = resetBtn.classList.contains("on"); VW = views(); if (!keep) setView(mode, true); buildLabels(); } lastW = w; ask(); }
    size(); lastW = stage.clientWidth;
    if ("ResizeObserver" in W) new ResizeObserver(function () { cancelAnimationFrame(roq); roq = requestAnimationFrame(onResize); }).observe(stage); else W.addEventListener("resize", onResize);

    // ---------- draw ----------
    function bindAttrs(pg, b, layout) { gl.bindBuffer(gl.ARRAY_BUFFER, b); var stride = layout.reduce(function (s, x) { return s + x; }, 0) * 4, off = 0; layout.forEach(function (sz, i5) { gl.enableVertexAttribArray(i5); gl.vertexAttribPointer(i5, sz, gl.FLOAT, false, stride, off); off += sz * 4; }); for (var z = layout.length; z < 6; z++) gl.disableVertexAttribArray(z); }
    function blend() { if (COL.dark) gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    function line(rb, o) {
      var u = LINE.u;
      gl.uniform1f(u.uW, (o.w || 1.4) * DPR); gl.uniform1f(u.uA, o.a || 0); gl.uniform1f(u.uHead, o.head == null ? -9 : o.head);
      gl.uniform1f(u.uTail, o.tail || 0.2); gl.uniform1f(u.uComet, o.comet || 0); gl.uniform1f(u.uGrow, o.grow == null ? 1 : o.grow);
      gl.uniform1f(u.uSoft, o.soft ? 1 : 0); gl.uniform1f(u.uDash, o.dash || 0);
      bindAttrs(LINE, rb.b, [3, 3, 3, 1, 1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, rb.c);
    }
    var t0 = now(), tNow = 0, raf = 0, visible = false, frames = [], lastF = 0;
    function now() { return (W.performance && performance.now()) || Date.now(); }
    function frame() {
      raf = 0;
      var tm = now(), dt = Math.min(0.1, (tm - (lastF || tm)) / 1000); lastF = tm;
      if (!REDUCED) tNow = (tm - t0) / 1000; else tNow = 3.4;
      // ease the camera and the switch
      var moving = false, kk = REDUCED ? 1 : 1 - Math.exp(-dt * 5.5);
      ["tx", "tz", "pitch", "dist", "fov", "sx", "sy"].forEach(function (key) { var dv = goal[key] - cam[key]; if (Math.abs(dv) > 1e-4 * (key === "dist" ? goal.dist : 1)) { cam[key] += dv * kk; moving = true; } else cam[key] = goal[key]; });
      var dyaw = goal.yaw - cam.yaw; if (Math.abs(dyaw) > 1e-4) { cam.yaw += dyaw * kk; moving = true; } else cam.yaw = goal.yaw;
      var mt = REDUCED ? mode : modeT + (mode - modeT) * Math.min(1, dt * 1.6 + (Math.abs(mode - modeT) < 0.01 ? 1 : 0)); if (Math.abs(mt - modeT) > 1e-4) moving = true; modeT = mt;
      if (!REDUCED && tm - lastUser > 7000 && !drag && !touchG) { drift = 0.045 * Math.sin(tNow * 2 * Math.PI / 70); }
      camUpdate();

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
      // terrain
      var u = TERRAIN.u; gl.useProgram(TERRAIN.p);
      gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uBg, COL.bg); gl.uniform3fv(u.uInk, COL.ink); gl.uniform3fv(u.uCam, E3);
      gl.uniform1f(u.uPx, DPR); gl.uniform1f(u.uFar, cam.dist * 2.1 + 2500); gl.uniform1f(u.uEdge, S - 100); gl.uniform1f(u.uFill, COL.fill); gl.uniform1f(u.uLine, COL.line); gl.uniform1f(u.uRelief, COL.relief);
      var cl = smooth(modeT, 0.35, 1), so = 1 - smooth(modeT, 0, 0.5), pools = new Float32Array(32);
      SITES.forEach(function (s, i6) { var p = SC.sites[s.id]; pools.set([p[0], p[1], 170 + 45 * s.mw, (0.42 + 0.06 * Math.sin(tNow * 0.9 + i6)) * cl], i6 * 4); });
      pools.set([HUB[0], HUB[1], 300, 0.28 * cl + 0.45 * so], 20); pools.set([C.wells[0], C.wells[1], 90, 0.4 * so], 24); pools.set([C.hall[0], C.hall[1], 120, 0.0], 28);
      gl.uniform4fv(u.uG, pools);
      bindAttrs(TERRAIN, T.p, [3]); gl.bindBuffer(gl.ARRAY_BUFFER, T.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, T.i); gl.drawElements(gl.TRIANGLES, T.c, gl.UNSIGNED_SHORT, 0);
      // campus solids
      var near = 1 - smooth(cam.dist, 2600, 5200);
      if (near > 0.01) {
        gl.useProgram(SOLID.p); gl.uniformMatrix4fv(SOLID.u.uVP, false, VP); gl.uniform3fv(SOLID.u.uBg, COL.bg); gl.uniform3fv(SOLID.u.uInk, COL.ink); gl.uniform1f(SOLID.u.uA, COL.solid + (COL.dark ? 0.06 : 0.02));
        bindAttrs(SOLID, BOX.p, [3]); gl.bindBuffer(gl.ARRAY_BUFFER, BOX.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, BOX.c);
      }
      // lines
      gl.enable(gl.BLEND); blend(); gl.depthMask(false);
      gl.useProgram(LINE.p); gl.uniformMatrix4fv(LINE.u.uVP, false, VP); gl.uniform2f(LINE.u.uRes, RES[0], RES[1]); gl.uniform3fv(LINE.u.uInk, COL.ink);
      ground.forEach(function (g3) { line(g3, { w: 1.0, a: COL.ground * 0.7 }); });
      line(FENCE, { w: 1.4, a: COL.ground + 0.25 * so });
      if (near > 0.01) line(EDGES, { w: 1.0, a: COL.edge * near });
      CREW.forEach(function (c4, i7) { line(c4, { w: 1.0, a: COL.crew * cl * (1 - i7 * 0.22) }); });
      var rr3 = RING[ringR()];
      line(rr3, { w: 1.3, a: COL.ring * cl * (hot === "ring" ? 2.4 : 1) });
      line(rr3, { w: 1.6, a: 0, comet: 0.55 * cl, head: (tNow / 46) % 1, tail: 0.12 });
      // routes: glow pass + core pass, each with its comet (site -> crew base)
      R.forEach(function (r) {
        var key = "link:" + r.s.id, hs = hot === key || hot === "site:" + r.s.id, grow = smooth(modeT, 0.25, 0.95);
        var head = REDUCED ? 0.62 : ((tNow / r.per + r.ph) % 1) * 1.3, tail = Math.min(0.6, 760 / r.len);
        if (grow <= 0.001) return;
        line(r.rb, { w: hs ? 16 : 11, a: (hs ? 0.2 : 0.09) * grow, comet: 0.7 * grow * COL.comet, head: head, tail: tail, grow: grow, soft: 1 });
        line(r.rb, { w: hs ? 2.6 : 1.9, a: (COL.route + (hs ? 0.3 : 0)) * grow, comet: COL.comet * grow, head: head, tail: tail, grow: grow });
      });
      // standalone: energy from the wells through the engines to the hall, then the fiber out
      if (so > 0.01) {
        var fh = REDUCED ? 0.4 : (tNow / 7.5) % 1 * 1.25, ft = 260 / flowRb.len;
        line(flowRb, { w: 9, a: 0.05 * so, comet: 0.6 * so * COL.comet, head: fh, tail: ft * 3, soft: 1 });
        line(flowRb, { w: 1.6, a: (COL.route + (hot === "fiber" ? 0.4 : 0)) * so, comet: COL.comet * so, head: fh, tail: ft * 3 });
      }
      // glows
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(SPRITE.p); var su = SPRITE.u;
      gl.uniformMatrix4fv(su.uVP, false, VP); gl.uniform2f(su.uRes, RES[0], RES[1]); gl.uniform1f(su.uFocal, focal); gl.uniform3fv(su.uInk, COL.ink); gl.uniform1f(su.uTime, REDUCED ? 0 : tNow);
      bindAttrs(SPRITE, SPR.b, [3, 2, 1, 1, 1]);
      function sprites(rng, a, halo, ring, mn, mx, sc) { if (a <= 0.005) return; gl.uniform1f(su.uA, a); gl.uniform1f(su.uHalo, halo); gl.uniform1f(su.uRing, ring); gl.uniform1f(su.uMin, mn * DPR); gl.uniform1f(su.uMax, mx * DPR); gl.uniform1f(su.uScale, sc || 1); gl.drawArrays(gl.TRIANGLES, rng[0], rng[1]); }
      sprites(SPR.small, COL.small * (0.35 + 0.65 * cl), COL.dark ? 0.5 : 0.18, 0, 1.6, 7, 1);
      sprites(SPR.hub, COL.glowA * (0.5 * cl + 0.45 * so), COL.halo * 0.9, COL.dark ? 0.0 : 0.0, 18, 120, 1);
      SITES.forEach(function (s, i8) { var h4 = hot === "site:" + s.id || hot === "link:" + s.id; sprites([SPR.big[0] + i8 * 6, 6], COL.glowA * cl * (h4 ? 1.15 : 1), COL.halo, 0.55, 22, 96, h4 ? 1.25 : 1); });
      sprites(SPR.solo, COL.glowA * so * 0.75, COL.halo * 0.6, 0.45, 8, 34, 1);
      placeLabels();
      // keep going while anything moves; the comets and breathing keep the scene alive unless motion is reduced
      if (visible && (!REDUCED || moving)) raf = requestAnimationFrame(frame);
      watch(tm, dt);
    }
    // frame-rate watch: step the pixel ratio down, then fall back to the still if a phone cannot keep up
    var wStart = 0, wN = 0, wSum = 0;
    function watch(tm, dt) {
      if (REDUCED || !visible || dt <= 0) return;
      if (!wStart) { wStart = tm; return; }
      if (tm - wStart < 600) return;
      wN++; wSum += dt;
      if (wN >= 90) {
        var avg = wSum / wN; wN = 0; wSum = 0; wStart = tm;
        if (avg > 0.045 && ADPR > 1.01) { ADPR = Math.max(1, ADPR - 0.5); size(); slow++; }
        else if (avg > 0.06 && ADPR <= 1.01 && !finePointer) { slow = 99; visible = false; still("slow"); }
      }
    }
    ask = function () { if (!raf && !failed) raf = requestAnimationFrame(frame); };
    var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; if (visible) { lastF = 0; ask(); } }); }, { rootMargin: "120px 0px" });
    vio.observe(stage);
    d.addEventListener("visibilitychange", function () { if (d.hidden) visible = false; else { visible = true; lastF = 0; ask(); } });
    function themeChanged() { readTheme(); if (raf) cancelAnimationFrame(raf); raf = 0; frame(); }
    d.addEventListener("ac-theme", function () { requestAnimationFrame(themeChanged); });
    new MutationObserver(function () { requestAnimationFrame(themeChanged); }).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (mqRM.addEventListener) mqRM.addEventListener("change", function (e) { REDUCED = e.matches || Q.has("still"); ask(); });
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); still("context lost"); });

    root.classList.add("is-gl"); root.setAttribute("data-cx-mode", "gl" + (V2 ? "2" : "1"));
    tools.hidden = false; hint();
    W.__cx = { get cam() { return cam; }, get goal() { return goal; }, set: function (o) { for (var k5 in o) { goal[k5] = o[k5]; cam[k5] = o[k5]; } user(); ask(); }, hit: hit, show: function (k6) { var L = LAB.filter(function (x) { return x.key === k6; })[0]; if (L && L.s) showPop(k6, L.s[0], L.s[1], true); }, project: project, labels: function () { return LAB; } };
    uiRects(); setTimeout(uiRects, 1200);
    [].forEach.call(root.querySelectorAll(".cx-dock details"), function (dt) { dt.addEventListener("toggle", function () { uiRects(); ask(); }); });
    visible = true; frame();
  }
})();
