/* Home block 02, Standalone or cluster (job 202). Opens on a regional cluster: the contour map with six separate sample sites as points of light,
   linked to each other in a web. Standalone flies down to the hydro site in the middle; only on the way down does the contour land turn into the
   real ground and the site build in light. Then it steps through the six types.
   The 3D lives in cluster/ (engine, region, map, parts, one file per site type) and loads only when the block comes near; a site type loads when
   it is chosen or next in line. No library. Without WebGL2, with Save-Data or without JavaScript the stills show instead.
   Address options: ?type=hydro|field|industrial|landfill|plant|biogas  &build=hall|modules  &still */
(function () {
  "use strict";
  const root = document.querySelector("[data-cx]"); if (!root) return;
  const $ = (s, r) => (r || root).querySelector(s), $$ = (s, r) => Array.from((r || root).querySelectorAll(s));
  const qs = new URLSearchParams(location.search), STILL = qs.has("still"), REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches, SAVE = !!(navigator.connection && navigator.connection.saveData) || qs.has("nogl");
  const stage = $("[data-cx-stage]"), cv = $(".cx-gl"), labBox = $("[data-cx-labels]"), leads = $("[data-cx-leads]"), pop = $("[data-cx-pop]"), resetB = $("[data-cx-reset]"), files = JSON.parse(root.dataset.cxFiles || "{}");
  const phone = () => matchMedia("(max-width: 899.98px)").matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), PI = Math.PI;

  // ------------------------------------------------------------------------------------------------------------------- the words, one entry per site type (same order everywhere)
  const GAS = "The site has gas. Computers need electricity. Engines beside the AI modules turn the gas into power on site.", STEP = "Modules suit smaller sources and sites that grow step by step.";
  const TYPES = [
    { id: "hydro", name: "Hydro", mw: "50", it: "~35", src: "River water behind a dam", say: "The dam already makes electricity. The hall takes it straight from the plant.", say2: "The dam already makes electricity. The modules take it straight from the plant.", open: "hall", hall: "One large source can fill a hall. At this size, about 35&nbsp;MW of IT, either modules or a full hall can work, so we compare both.", mod: "The same site with factory modules of about 1&nbsp;MW of IT each, added step by step.", k3: ["0", "", "engines for everyday power"], why: ["Why no engines here?", "No engines to make the power. The dam already makes electricity, and a direct line brings it to our computers. Backup is designed in.", "Dam|Turbines|Power|Computers"] },
    { id: "field", name: "Oil and gas field", mw: "6", it: "~4", src: "Gas from the wells", say: "Gas that has no pipeline or buyer nearby runs engines beside the modules.", say1: "Gas that has no pipeline or buyer nearby runs engines beside the hall.", open: "mod", mod: STEP, hall: "Shown here: a larger field, about 35&nbsp;MW of site power, enough for one hall.", kh: ["5&thinsp;+&thinsp;1", "", "engines, one spare"], k3: ["4&thinsp;+&thinsp;1", "", "1.6&nbsp;MW engines, one spare"], why: ["Why engines here?", GAS, "Gas in|Engines|Power|Modules", "Some field gas has no pipeline or buyer nearby, so it is flared. Engines put it to work."] },
    { id: "industrial", name: "Industrial site", sub: "pipeline gas", mw: "8", it: "~5.7", src: "Gas from the pipeline next door", say: "Steady pipeline gas runs engines right beside the plant.", open: "mod", mod: STEP, hall: "Shown here: a larger site, about 35&nbsp;MW of site power, enough for one hall.", kh: ["5&thinsp;+&thinsp;1", "", "engines, one spare"], k3: ["4&thinsp;+&thinsp;1", "", "2.5&nbsp;MW engines, one spare"], why: ["Why engines here?", GAS, "Gas in|Engines|Power|Modules", "Pipeline gas is steady on a firm contract, and making power on site means no wait for a bigger grid connection."] },
    { id: "landfill", name: "Landfill", mw: "3", it: "~2", src: "Gas collected from the landfill", say: "Gas collected from the landfill runs engines beside the modules.", open: "mod", mod: STEP, hall: null, no: "Modules only: the gas at a landfill is usually not enough for a hall.", k3: ["4&thinsp;+&thinsp;1", "", "0.8&nbsp;MW engines, one spare"], why: ["Why engines here?", GAS, "Gas in|Engines|Power|Modules", "Many large landfills must already collect their gas. It is only about half methane, so we use engines built for it."] },
    { id: "plant", name: "Power plant", mw: "10", it: "~7", src: "Electricity the plant already makes", say: "The plant already makes electricity. The modules take it straight from the plant.", say1: "The plant already makes electricity. The hall takes it straight from the plant.", open: "mod", mod: STEP, hall: "Shown here: a larger share of the plant, about 35&nbsp;MW of site power, enough for one hall.", kh: ["0", "", "engines for everyday power"], k3: ["0", "", "engines for everyday power"], why: ["Why no engines here?", "No engines to make the power. The plant already makes electricity, and a direct line brings it to our computers. Backup is designed in.", "Plant|Turbines|Power|Computers"] },
    { id: "biogas", name: "Wastewater biogas", mw: "1.5", it: "~1", src: "Biogas from the digesters", say: "Biogas from the digesters is cleaned, then runs engines beside the module.", open: "mod", mod: STEP, hall: null, no: "Modules only: the gas at a wastewater plant is usually not enough for a hall.", k3: ["4&thinsp;+&thinsp;1", "", "0.4&nbsp;MW engines, one spare"], why: ["Why engines here?", GAS, "Gas in|Engines|Power|Module", "Digesters already make biogas. It is cleaned first, then burned in engines."] }
  ];
  const idx = (id) => TYPES.findIndex((t) => t.id === id);
  const st = { view: "cluster", type: 0, build: "hall", roof: 0, roofTo: 0 };

  // ------------------------------------------------------------------------------------------------------------------- the panel
  const el = { name: $("[data-cx-name]"), count: $("[data-cx-count]"), say: $("[data-cx-say]"), bsay: $("[data-cx-bsay]"), stats: $("[data-cx-facts]"), roof: $("[data-cx-roof]"), mod: $('[data-cx-build="mod"]'), hall: $('[data-cx-build="hall"]') };
  const types = $("[data-cx-types]"); types.innerHTML = TYPES.map((t, i) => `<button type="button" data-i="${i}"><b>0${i + 1}</b><span>${t.name}</span></button>`).join(""); const tabs = $$("button", types), segs = $$(".v3-seg");
  segs.forEach((s) => { const i = document.createElement("i"); i.className = "cx-thumb"; i.setAttribute("aria-hidden", "true"); s.prepend(i); new ResizeObserver(() => thumb(s)).observe(s); });
  function thumb(s) { const b = $('[aria-selected="true"],[aria-pressed="true"]', s); if (!b || !b.offsetWidth) return; const first = !s.classList.contains("has-th"); if (first) s.firstChild.style.transition = "none"; s.style.setProperty("--x", b.offsetLeft + "px"); s.style.setProperty("--w", b.offsetWidth + "px"); s.classList.add("has-th"); if (first) { void s.offsetWidth; s.firstChild.style.transition = ""; } }
  function paint() {
    const T = TYPES[st.type]; el.name.innerHTML = T.name + (T.sub ? " <small>" + T.sub + "</small>" : ""); el.count.textContent = st.fromMap ? "One of the six sample sites" : "Sample site" + (T.sub ? ", " + T.sub : ""); el.count.classList.toggle("cx-ph", !st.fromMap); const big = st.build === "hall" && T.open === "mod"; el.say.innerHTML = st.build === "mod" && T.say2 || big && T.say1 || T.say;
    el.bsay.innerHTML = T.hall ? (st.build === "hall" ? T.hall : T.mod) : T.no; el.mod.setAttribute("aria-pressed", st.build === "mod"); el.hall.setAttribute("aria-pressed", st.build === "hall"); el.hall.disabled = !T.hall; el.hall.title = T.hall ? "" : T.no; root.classList.toggle("cx-two", !T.hall || big); types.hidden = st.view !== "solo"; tabs.forEach((b, i) => { b.setAttribute("aria-pressed", i === st.type); }); segs.forEach(thumb);
    el.stats.innerHTML = (big ? [["~35", "MW", "sample site power"], ["25", "MW", "of IT in one hall"], T.kh] : [[T.mw, "MW", "sample site power"], [T.it, "MW", "of IT it can run"], T.k3]).map((k) => `<div><span class="v3-num m">${k[0]}${k[1] ? "<small>" + k[1] + "</small>" : ""}</span><span class="cx-k">${k[2]}</span></div>`).join("");
    el.roof.hidden = !(st.build === "hall"); el.roof.textContent = st.roofTo > .5 ? "Close roof" : "Open roof"; root.dataset.view = st.view; root.dataset.type = T.id;
  }
  function select(view) { const t = $(view === "cluster" ? "#cx-t-cluster" : "#cx-t-solo"); if (t.getAttribute("aria-selected") !== "true") { quiet = true; if (window.V3) window.V3.select(t.id); quiet = false; } }
  let quiet = false;
  function go(view, type, o) {
    o = o || {}; closePop(); const was = st.view, wasT = st.type; if (view === "cluster") { st.view = "cluster"; st.roofTo = 0; } else { st.view = "solo"; st.type = type; st.fromMap = !!o.fromMap; if (was === "cluster" || wasT !== type) st.build = o.build || TYPES[type].open; st.roofTo = 0; }
    select(st.view); paint(); if (G) G.fly(was, wasT, o.now); else showStill();
  }
  function step(d) { if (st.view !== "solo") return; go("solo", (st.type + d + TYPES.length) % TYPES.length); }
  function build(b) { if (st.build === b || (b === "hall" && !TYPES[st.type].hall)) return; st.build = b; st.roofTo = 0; paint(); if (G) G.rebuild(); else showStill(); }
  $("[data-v3-tabs]").addEventListener("v3:tab", (e) => { segs.forEach(thumb); if (quiet || !/^cx-t-/.test(e.detail.id)) return; const v = e.detail.id === "cx-t-cluster" ? "cluster" : "solo"; if (v === st.view) return; go(v, 0); });
  tabs.forEach((b, i) => b.addEventListener("click", () => { if (i !== st.type) go("solo", i); })); $$("[data-cx-step]").forEach((b) => b.addEventListener("click", () => step(+b.dataset.cxStep))); [el.mod, el.hall].forEach((b) => b.addEventListener("click", () => build(b.dataset.cxBuild)));
  el.roof.addEventListener("click", () => { st.roofTo = st.roofTo > .5 ? 0 : 1; paint(); if (G) G.wake(); });
  root.addEventListener("keydown", (e) => { if (e.key === "Escape") return closePop(true); if (st.view !== "solo" || e.target.closest('[role="tablist"],input,select,textarea,.cx-dock')) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } });
  /* nothing chosen on the page: the arrow keys belong to the block while its picture lies across the middle of the window */
  document.addEventListener("keydown", (e) => { if (e.target !== document.body || st.view !== "solo" || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; const r = stage.getBoundingClientRect(), m = innerHeight / 2; if (r.top < m && r.bottom > m) { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } });

  // ------------------------------------------------------------------------------------------------------------------- cards
  let popFor = null, popPin = false, popFrom = null;
  const flowRow = (s) => `<ol class="cx-chain">${s.split("|").map((x) => `<li>${x}</li>`).join("")}</ol>`;
  const CARD = {
    why: () => { const w = TYPES[st.type].why.map((x) => st.build === "hall" ? x.replace("AI modules", "AI hall").replace("|Modules", "|Hall") : x); return `<h3>${w[0]}</h3><p>${w[1]}</p>${w[3] ? `<p>${w[3]}</p>` : ""}${flowRow(w[2])}`; },
    facts: () => `<h3>${TYPES[st.type].name}</h3><div class="v3-stats cx-stats" style="--n:3">${el.stats.innerHTML}</div><p>${el.bsay.innerHTML}</p><p class="cx-small">Sample figures, for illustration.</p>`,
    web: () => `<h3>What the links are</h3><p>The links are what the sites share: one AI tenant’s network, one master lease, one crew with shared spares. They are not power lines. Every site’s energy stays at that site.</p>`,
    site: (i) => { const T = TYPES[i]; return `<h3>${T.name} <small>${T.mw}&nbsp;MW sample</small></h3><dl><dt>Energy</dt><dd>${T.src}</dd><dt>Powers</dt><dd>${i ? "Its own AI modules, right there" : "Its own AI hall, right there"}</dd><dt>Tenant</dt><dd>The same AI tenant as every other site</dd></dl><p class="cx-small">Select to fly in.</p>`; }
  };
  function openPop(kind, arg, at, pin, from) {
    const key = kind + (arg == null ? "" : arg); if (popFor === key && popPin === pin) return; popFor = key; popPin = pin; popFrom = from || null; pop.innerHTML = CARD[kind](arg) + '<button class="cx-pop-x" type="button" aria-label="Close"></button>'; pop.hidden = false; pop.classList.toggle("pinned", pin); const sh = phone(); pop.classList.toggle("sheet", sh); root.classList.toggle("has-sheet", sh);
    const R = root.getBoundingClientRect(), S = stage.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight; let x, y; if (sh) { x = (R.width - w) / 2; y = S.bottom - R.top - h - 12; if (kind === "why") y = Math.max(y, Math.min(S.bottom - R.top - 64, innerHeight - R.top - h - 12)); /* below the engines it explains, as far as the window has room */ } else { x = at[0] + 22; y = at[1] - h / 2; if (x + w > R.width - 20) x = at[0] - w - 22; y = clamp(y, 96, S.height - h - (kind === "web" ? 70 : 20)); }
    pop.style.left = x + "px"; pop.style.top = y + "px"; requestAnimationFrame(() => pop.classList.add("on")); $(".cx-pop-x", pop).addEventListener("click", () => closePop(true)); if (pin) $(".cx-pop-x", pop).focus({ preventScroll: true }); if (G) G.fit();
  }
  function closePop(back) { if (!popFor) return; popFor = null; pop.classList.remove("on", "pinned"); root.classList.remove("has-sheet"); pop.hidden = true; if (back && popPin && popFrom) popFrom.focus({ preventScroll: true }); popPin = false; if (G) G.fit(); }
  $$("[data-cx-card]").forEach((b) => b.addEventListener("click", () => { const r = b.getBoundingClientRect(), R = root.getBoundingClientRect(); openPop(b.dataset.cxCard, null, [Math.max(r.right, $(".cx-panel").getBoundingClientRect().right) - R.left, r.top - R.top + r.height / 2], true, b); }));   // beside the words, never on them

  // ------------------------------------------------------------------------------------------------------------------- stills (fallback)
  let SP = null; const V = (files.pins || "").split("?v=")[1], view = () => st.view === "cluster" ? "cluster" : TYPES[st.type].id + "-" + st.build;
  function showStill() {
    const w = document.documentElement.dataset.theme === "light" ? "w" : "k", n = view(), box = $(".cx-still"), src = (s) => `${files.stills}${n}-${s}-${w}.webp?v=${V}`; root.classList.add("is-still");
    if (box.dataset.n !== n + w) { box.dataset.n = n + w; box.innerHTML = `<picture><source media="(max-width: 899.98px)" srcset="${src("p")}"><img src="${src("d")}" alt="" decoding="async"></picture>`; }
    if (!SP) { SP = { P: null }; fetch(files.pins).then((r) => r.json()).then((P) => { SP.P = P; pins(); }).catch(() => {}); } pins();
  }
  /* the words on a still, at the places the live scene gives them */
  function pins() {
    labBox.innerHTML = ""; if (!SP || !SP.P || !root.classList.contains("is-still")) return; const ph = phone(), q = SP.P[ph ? "p" : "d"], W = stage.clientWidth, H = stage.clientHeight, s = Math.max(W / q.w, H / q.h), all = st.view === "cluster";
    q.at[view()].forEach((f, i) => { const b = document.createElement("button"), x = (W - q.w * s) * (ph ? .5 : .7) + f[0] * q.w * s, y = (H - q.h * s) * .5 + f[1] * q.h * s; b.type = "button"; b.className = "cx-lab " + (all ? "cx-site" : "cx-why-b"); b.innerHTML = all ? tag(TYPES[i]) : TYPES[st.type].why[0]; labBox.appendChild(b); const w = b.offsetWidth, X = clamp(x, w / 2 + 8, W - w / 2 - 8); b.style.transform = `translate(${(X - w / 2).toFixed(1)}px,${(y - b.offsetHeight / 2).toFixed(1)}px)`; b.addEventListener("click", () => all ? go("solo", i, { fromMap: 1 }) : openPop("why", null, [X + w / 2, y], true, b)); });
  }
  const again = () => { if (root.classList.contains("is-still")) showStill(); }; new ResizeObserver(again).observe(stage); new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const tag = (t) => `<span class="cx-n">${t.name}</span> <b>${t.mw}<small>&nbsp;MW</small></b>`;

  // =================================================================================================================== the live scene
  let G = null; const loaded = {};
  const load = (n) => loaded[n] || (loaded[n] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = files[n]; s.async = false; s.onload = ok; s.onerror = () => { delete loaded[n]; no(new Error(n)); }; document.head.appendChild(s); }));

  /* the engine and the map get ready in small pieces between two pictures, so that the story above never stands still while they do (job 215) */
  function ready(HT) {
    const CXE = window.CXE, Q = phone() || (navigator.hardwareConcurrency || 8) < 5 ? 0 : 1;
    { const r = stage.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.max(2, Math.round(r.width * d)); cv.height = Math.max(2, Math.round(r.height * d)); }   // its full size before the first picture, not after
    const j = (function* () { const E = yield* CXE.createJob(cv, { q: Q }); if (!E || (E.soft && !STILL && !qs.has("soft"))) return null; yield; const map = yield* CXE.mapJob(E, HT, { q: Q }); return { Q, E, map }; })();
    /* a piece is 6 ms on a page that runs freely; where each picture takes long anyway, up to a quarter of that, at most 24 ms, or the map would come too late */
    return new Promise((ok, no) => { let end = performance.now(); const bit = () => { try { const t = performance.now(), room = clamp((t - end) / 4, 6, 24); let r; do r = j.next(); while (!r.done && !r.value && performance.now() - t < room); end = performance.now(); if (r.done) setTimeout(ok, 16, r.value); else setTimeout(bit, 16); } catch (e) { no(e); } }; bit(); });
  }
  function start(got) {
    const CXE = window.CXE, M = CXE.M, R = CXE.region, sm = CXE.smooth, Q = got.Q, E = got.E;
    const live = !REDUCED, OMEGA = 2 * PI / 105; let W = 1, H = 1, dpr = 1, dprMax = Math.min(window.devicePixelRatio || 1, 2), time = 12, now = 0, raf = 0, near = false, dead = false, frozen = null;
    // ---- theme
    function theme() { const c = getComputedStyle(root).backgroundColor.match(/[\d.]+/g).map(Number), L = (c[0] + c[1] + c[2]) / 765; E.theme = { bg: [c[0] / 255, c[1] / 255, c[2] / 255], ink: L < .5 ? [1, 1, 1] : [.047, .047, .05], dark: L < .5 }; }
    theme(); const reTheme = () => { theme(); wake(); }; document.addEventListener("ac-theme", reTheme); new MutationObserver(() => setTimeout(reTheme, 30)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    // ---- the world
    const site = (i) => R.sites[i], map = got.map, scenes = []; R.sites.forEach((s, i) => { if (i) s.y = map.h(s.x, s.z); });
    const addPools = (S) => { const p = S.at, c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); S.wp = S.pools.map((q) => [p.x + c * q[0] + s * q[1], p.z - s * q[0] + c * q[1], q[2], q[3]]); };
    /* standing a site up takes a phone a third of a second: done in small pieces between pictures while there is time, or all at once when it is needed now */
    const jobs = []; function make(i) { if (scenes[i] || !CXE.scenes[TYPES[i].id]) return scenes[i]; const j = jobs[i] || (jobs[i] = job(i)); while (!j.next().done); return scenes[i]; }
    const soon = (i) => Promise.all([load("parts"), load(TYPES[i].id)]).then(() => { const bit = () => { if (scenes[i] || dead) return; if (fl || !near) return setTimeout(bit, 250); const j = jobs[i] || (jobs[i] = job(i)); if (j.next().done) wake(); else setTimeout(bit, 34); }; bit(); });
    function* job(i) { const D = CXE.scenes[TYPES[i].id], B = new CXE.Builder(Q); yield* D.build(B); yield; const S = E.scene(B, { x: site(i).x, y: site(i).y, z: site(i).z, rot: site(i).rot }, D.tick); S.D = D; S.i = i; S.moves = S.order.some((g) => g.part); yield; const G0 = yield* R.landJob(Q, i, map.h); yield; S.land = E.land.apply(null, G0); const gs = S.order.filter((g) => !g.part && isFinite(g.y0)); S.y0 = Math.max(-5, Math.min.apply(null, gs.map((g) => g.y0)) - .5); S.y1 = Math.max.apply(null, gs.map((g) => g.y1)) + 1; addPools(S); S.rise = 1; S.rdy = p0 > 0 && live && !STILL && i === st.type && st.view === "solo" && !wait ? 0 : 1; scenes[i] = S; setBuild(S, i === st.type && st.view === "solo" ? st.build : TYPES[i].open, 1); warmI = i; }
    /* fetch a site's file and stand the scene up, out of sight */
    const ensure = (i) => scenes[i] ? Promise.resolve(scenes[i]) : Promise.all([load("parts"), load(TYPES[i].id)]).then(() => make(i));
    // ---- which build stands: groups of the hall and of the modules, with their light-build state 0..1
    function setBuild(S, b, k) { const g = S.D.groups || {}; S.b = S.b || { hall: 0, mod: 0 }; if (k === 1) { S.b.hall = b === "hall" ? 1 : 0; S.b.mod = b === "mod" ? 1 : 0; } S.want = b; ["hall", "mod"].forEach((n) => (g[n] || []).forEach((q) => { if (S.groups[q]) S.build(q, S.b[n], [0, 1, 0], S.groups[q].y0 - .5, S.groups[q].y1 + .5); })); }
    // ---- the camera: [tx, ty, tz, yaw, pitch, ln dist, fov, shift x, shift y, fog0, fog1, glow]
    const N = 12; let C = new Float64Array(N), V = new Float64Array(N), off = { yaw: 0, pitch: 0, zoom: 0, vy: 0, x: 0, z: 0, vx: 0, vz: 0 }, mine = false /* a finger or the + and - buttons set the view: it stays as left */, zt = null /* where the buttons' zoom is heading */, home = false /* on the way back to the plain view */, carry = null, fl = null, orbit = 1, held = false, idle = 0, cur = -1, wait = 0, tok = 0;
    function free() { // the part of the stage nothing covers, in CSS px
      const s = stage.getBoundingClientRect(), pn = $(".cx-panel").getBoundingClientRect(), hd = $(".cx-head").getBoundingClientRect(), br = $(".cx-bar").getBoundingClientRect(), mk = $("[data-cx-mark]").getBoundingClientRect();
      if (phone()) return { x0: 0, x1: s.width, y0: st.view === "cluster" ? 6 + clamp((450 - s.height) * .5, 0, 20) : 6, y1: s.height - (st.view === "solo" ? 66 : mk.height ? mk.height + 18 : 8) };   // close up, the six numbers lie on the foot of the picture
      return { x0: Math.max(pn.right, hd.right) - s.left + 20, x1: s.width - 24, y0: hd.top - s.top - 24, y1: s.height - (st.view === "cluster" ? 68 : 104) };
    }
    let F = { x0: 0, x1: 1, y0: 0, y1: 1 };
    function frameFor(t, yaw, pitch, hw, hh, fov) { const px = Math.min((F.x1 - F.x0) / (2 * hw), (F.y1 - F.y0) / (2 * hh)), a = new Float64Array(N), d = H / dpr / 2 / Math.tan(fov / 2) / px; a.set([t[0], t[1], t[2], yaw, pitch, Math.log(d), fov, (F.x0 + F.x1) / (W / dpr) - 1, 1 - (F.y0 + F.y1) / (H / dpr)]); return a; }
    const DEG = PI / 180, half = (c) => Math.exp(c[5]) * Math.tan(c[6] / 2) * Math.min(1, W / H);   // metres from the middle of the picture to its nearer edge: how far down the camera is
    function goal() {
      const ph = phone(); if (st.view === "cluster") return frameFor([0, R.MY, 0], 0, (ph ? 54 : 32) * DEG, ph ? 2350 : 2400, ph ? 2250 : 1500, (ph ? 36 : 22) * DEG);   // the live map's own camera, centred on hydro
      const S = scenes[st.type], D = S && S.D, s = site(st.type); if (!D) { const a = frameFor([s.x, s.y + 10, s.z], .6, .42, 130, 90, .62); a[9] = 260; a[10] = 420; return a; }
      const v = (st.build === "mod" && D.view_mod || D.view)[ph ? "p" : "d"], a = frameFor([s.x + v.t[0], s.y + v.t[1], s.z + v.t[2]], v.yaw, v.pitch, v.hw, v.hh, v.fov * PI / 180); a[9] = D.fog[0]; a[10] = D.fog[1]; a[11] = 1; a[4] = over(st.type, a, a[3], a[4], Math.exp(a[5])); return a;
    }
    const near2 = (a, b) => a + Math.round((b - a) / (2 * PI)) * 2 * PI;   // the turn of a that lies closest to b
    const drift = () => st.view === "solo" && live && !fl ? Math.sin((time - driftT) * .23) * .022 * Math.min(1, (time - driftT) / 4) : 0, q5 = (x) => { x = clamp(x, 0, 1); return x * x * x * (10 - 15 * x + 6 * x * x); }, mix = (a, b, k) => a + (b - a) * k;
    /* site to site: one low glide over the contour map. The camera lifts a little, moves sideways the way the sites really lie, and settles.
       half: metres from the middle of the picture to its nearer edge while gliding; the camera turns a little so the travel runs across the picture */
    const GL = { half: 265, pitch: [.29, .34], T: 2.8, far: .2 };
    function glide(a, b) {
      const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), y = (a[3] + b[3]) / 2, fw = (y) => -dx * Math.sin(y) - dz * Math.cos(y), rt = (y) => dx * Math.cos(y) - dz * Math.sin(y), f = fw(y), be = Math.atan2(Math.abs(f), Math.abs(rt(y))), sw = clamp(be - (f > 0 ? .75 : .45), 0, .85) * (Math.abs(fw(y + .05)) < Math.abs(f) ? 1 : -1);
      const cap = Math.max(GL.half, 1.25 * half(b)), m = [0, 0, 0, y + sw, GL.pitch[phone() ? 1 : 0], Math.log(cap / Math.tan((a[6] + b[6]) / 4) / Math.min(1, W / H))], n = 400, tb = new Float64Array(n + 1), pr = (i, s) => a[i] + (m[i] - a[i]) * q5(s / .45) + (b[i] - m[i]) * q5((s - .48) / .52);
      for (let k = 1; k <= n; k++) { const s = (k - .5) / n; tb[k] = tb[k - 1] + sm(0, .34, s) * (1 - sm(.6, 1, s)) * Math.exp(pr(5, s)); }   // the lower the camera, the slower over the ground
      return { pr, u: (s) => { const x = s * n, i = Math.min(n - 1, Math.floor(x)); return (tb[i] + (tb[i + 1] - tb[i]) * (x - i)) / tb[n]; }, T: GL.T + GL.far * sm(2200, 3900, len) };
    }
    /* people who asked for less motion: the old picture fades into the new one */
    let gh = null; function ghost() { if (STILL || cur < 0) return; draw(); if (!gh) { gh = document.createElement("canvas"); gh.className = "cx-ghost"; cv.after(gh); } gh.width = W; gh.height = H; gh.getContext("2d").drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H); gh.getAnimations().forEach((x) => x.cancel()); gh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: "ease-in-out", fill: "forwards" }); }
    function fly(was, wasT, instant, late) {
      const my = ++tok, ti = st.type, region = st.view === "cluster"; wait = 0;
      /* a site not here yet: fetch it and stand it up first, so nothing stutters on the way; after 0.9 s go anyway */
      if (!region && !scenes[ti]) { const run = (l) => { if (my === tok) fly(was, wasT, instant, l); }; if (!late) { wait = 1; ensure(ti).then(() => { lows(); run(0); }, () => run(1)); setTimeout(() => run(1), 900); wake(); return; } ensure(ti).then(() => { lows(); if (my !== tok) return; const T = goal(); lowFix(T); T[3] = near2(T[3], C[3]); if (live && fl && fl.g) { iw[ti] = 0; lateI = ti; fl = { a: C.slice(), v: V.slice(), b: T, t: 0, T: Math.max(2, fl.T - fl.t), g: glide(C, T), from: fl.from, L0: L, hop: false, up: 0, end: 0 }; } else if (live) fl = { a: C.slice(), v: V.slice(), b: T, t: 0, T: Math.max(1.6, fl ? fl.T - fl.t : 0), hop: true, up: 0, end: 0 }; else C.set(T); wake(); }).catch(() => {}); }
      if (!live && !instant) ghost(); C[3] += off.yaw + drift(); C[4] += off.pitch + lift; lift = 0; const cz = mine && live && !instant ? { x: off.x, z: off.z, zoom: off.zoom, t: 0 } : null; if (!cz) { C[5] += off.zoom; C[0] += off.x; C[2] += off.z; } F = free(); const T = goal(); lowFix(T);
      if (st.view === "solo" && scenes[st.type]) setBuild(scenes[st.type], st.build, was === "cluster" || wasT !== st.type ? 1 : 0);
      if (region) { T[3] = C[3] + OMEGA * (live ? 1.7 : 0); } else T[3] = near2(T[3], C[3]); off = { yaw: 0, pitch: 0, zoom: cz ? cz.zoom : 0, vy: 0, x: cz ? cz.x : 0, z: cz ? cz.z : 0, vx: 0, vz: 0 }; carry = cz; mine = home = false; zt = null; root.classList.remove("is-near"); resetB.classList.remove("on");
      if (instant || !live || cur < 0) { C.set(T); V.fill(0); fl = null; cur = 1; if (!region) act = st.type; settle(); wake(); return; }
      const g = !region && half(C) < 1000 && (was === "solo" || act !== ti) ? glide(C, T) : null, rest = !fl && hw <= 0 && pr >= .985; let from = act;
      if (g) { if (rest) { hw = 1; L = 0; iw.fill(0); iw[act] = iw[ti] = 1; } else { const d = (i) => Math.hypot(site(i).x - C[0], site(i).z - C[2]); if (hw <= 0) L = 1 - sm(.58, .94, pr); else from = [0, 1, 2, 3, 4, 5].filter((i) => i !== ti && iw[i] > .4).sort((a, b) => d(a) - d(b))[0]; if (from == null) from = act; iw[from] = Math.max(iw[from], hw > 0 ? 0 : 1); } }
      else if (region && hw > 0) { const d = (i) => Math.hypot(site(i).x - C[0], site(i).z - C[2]); act = [0, 1, 2, 3, 4, 5].filter((i) => iw[i] > .4 && scenes[i]).sort((a, b) => d(a) - d(b))[0]; if (act == null) act = ti; }
      fl = { a: C.slice(), v: V.slice(), b: T, t: 0, T: g ? g.T : region ? 3.3 : 3.7, g, from, L0: L, hop: false, up: 0, end: region ? OMEGA : 0 }; orbit = 1; wake(); warm();
    }
    function settle() { warm(); }
    let warmT = 0; function warm() { clearTimeout(warmT); warmT = setTimeout(() => { const i = st.view === "solo" ? (st.type + 1) % 6 : 0; if (fl) return warm(); if (!scenes[i]) soon(i).catch(() => {}); }, st.view === "solo" ? 2600 : 700); }
    function camera(dt) {
      const P = C.slice(); if (fl) {
        fl.t += dt; const f = fl, s = Math.min(1, f.t / f.T), s2 = s * s, s3 = s2 * s, s4 = s3 * s, s5 = s4 * s, e = 10 * s3 - 15 * s4 + 6 * s5, h1 = (s - 6 * s3 + 8 * s4 - 3 * s5) * f.T, h3 = (-4 * s3 + 7 * s4 - 3 * s5) * f.T;
        for (let i = 0; i < N; i++) C[i] = f.a[i] + (f.b[i] - f.a[i]) * e + f.v[i] * h1 + (i === 3 ? f.end * h3 : 0); const bump = 16 * s2 * (1 - s) * (1 - s); C[5] += f.up * bump;
        if (f.g) { /* the speed it had when the tap came runs out: soon for the height, so it never climbs */ const u = f.g.u(s), ease = (T) => { const x = Math.min(1, f.t / T); return (x - 6 * x * x * x + 8 * x * x * x * x - 3 * x * x * x * x * x) * T; }, k1 = ease(1.5), k5 = ease(.7); for (let i = 0; i < 3; i++) C[i] = f.a[i] + (f.b[i] - f.a[i]) * u + f.v[i] * k1; for (let i = 3; i < 6; i++) C[i] = f.g.pr(i, s) + f.v[i] * (i === 5 ? k5 : k1); }
        else if (!f.hop) { const d0 = Math.exp(f.a[5]), d1 = Math.exp(f.b[5]), d = Math.exp(f.a[5] + (f.b[5] - f.a[5]) * e), k = Math.abs(d1 - d0) < 1 ? e : (d - d0) / (d1 - d0); for (let i = 0; i < 3; i++) C[i] = f.a[i] + (f.b[i] - f.a[i]) * k + f.v[i] * h1; for (let i = 9; i < 11; i++) C[i] = f.a[i] + (f.b[i] - f.a[i]) * k; }
        if (s >= 1) { fl = null; settle(); }
      } else if (st.view === "cluster" || wait && pr <= 0) {
        if (frozen != null) C[3] = frozen; else if (!held && live && !STILL && !(mine && off.zoom < -.04)) { idle += dt; orbit = Math.min(1, orbit + dt / 4); C[3] += OMEGA * sm(0, 1, orbit) * dt; }
      }
      if (!held) { const k = Math.exp(-dt * (idle > .2 ? 1.1 : 0)); if (!mine) off.pitch *= k; off.vy *= Math.exp(-dt * 3); if (st.view === "cluster") C[3] += off.vy * dt; else if (mine) off.yaw += off.vy * dt; else off.yaw *= Math.exp(-dt * 1.3); if (off.vx || off.vz) { off.x += off.vx * dt; off.z += off.vz * dt; const v = Math.exp(-dt * 4.5); off.vx *= v; off.vz *= v; if (Math.hypot(off.vx, off.vz) < 1) off.vx = off.vz = 0; } }
      if (zt != null) { off.zoom += (zt - off.zoom) * (live ? 1 - Math.exp(-dt * 8) : 1); if (Math.abs(zt - off.zoom) < .002) { off.zoom = zt; zt = null; } mark(); }
      if (home) { const k = live ? Math.exp(-dt * 6) : 0; ["yaw", "pitch", "zoom", "x", "z"].forEach((n) => { off[n] *= k; }); if (Math.abs(off.yaw) + Math.abs(off.pitch) + Math.abs(off.zoom) < .004 && Math.hypot(off.x, off.z) < 1) { ["yaw", "pitch", "zoom", "x", "z"].forEach((n) => { off[n] = 0; }); home = mine = false; } }
      if (carry) { carry.t += dt; const k = 1 - sm(0, 1.2, carry.t); off.x = carry.x * k; off.z = carry.z * k; off.zoom = carry.zoom * k; if (k <= 0) carry = null; } else if (mine) keepIn();
      if (dt > 0) for (let i = 0; i < N; i++) { const v = (C[i] - P[i]) / dt; V[i] = Math.abs(v) < 1e4 ? v : 0; }
    }
    /* ---- how much of the real site is there: 0 = only the map, 1 = only the site. It follows from how far down the camera is, so it runs the same way
       down and up, and a change of mind half way never jumps. act = the site the picture opens on. */
    const TOP = 1900; let act = 0, p0 = 0, pr = 0, fall = 0, low = [], warmI = -1, hot = -1;
    /* the glide has its own look: the real sites stand on the contour map like islands. hw: how much that look rules (0 zoom, 1 glide), L: how far the
       map has come up between the sites, iw: which sites stand, eff: the same with the far one hidden while the camera is down at the other */
    let lateI = -1;   // a site whose file came in the middle of the glide: its ground grows together with the opening in the map
    let hw = 0, L = 0, swap = 1 /* another site picked while the last one is still in sight: that one goes first */; const iw = [0, 0, 0, 0, 0, 0], eff = [0, 0, 0, 0, 0, 0], RAD = [400, 200, 210, 210, 230, 180];
    const top = () => Math.min(Math.log(TOP), low.map0 - .04);   // nothing of a site may show in the cluster view itself
    /* the way from map to ground, by distance from the site: the map's look goes first, over many hundred metres; where it is gone, the land (until then
       the map's own shape) takes the site's shape; then the site rises on it. No edge anywhere. */
    const blend = (p) => { const e = sm(-.02, .46, p), c0 = -420 + 2020 * e; return { c0, c1: 1 + 1750 * e + 380 * e * (1 - e), m0: c0 - 480, m1: c0 }; };
    const lowFix = (T) => { if (st.view === "solo") low[st.type] = Math.log(half(T) * 1.05); };
    function lows() { const k = [st.view, st.type, st.build]; low = TYPES.map((t, i) => { st.view = "solo"; st.type = i; F = free(); let m = 0; ["mod", "hall"].forEach((b) => { st.build = b; m = Math.max(m, half(goal())); }); return Math.log(m * 1.05); }); st.view = "cluster"; F = free(); low.map0 = Math.log(half(goal())); [st.view, st.type, st.build] = k; F = free(); }
    function presence(dt) {
      const m = Math.log(half(C)), g = fl && fl.g, s = g ? Math.min(1, fl.t / fl.T) : 0; fall = 1 - sm(Math.log(640), low.map0 - .02, m);
      if (g) { L = (fl.L0 + (1 - fl.L0) * sm(0, .24, s)) * (scenes[st.type] ? 1 - sm(.74, 1, s) : 1); hw = Math.min(1, hw + dt / .6); if (hw >= 1 && scenes[st.type]) act = st.type; } else if (hw > 0) {
        if (!fl) { hw = L = 0; act = st.type; iw.fill(0); }
        else if (st.view === "cluster") { L = Math.min(1, L + dt / .4); hw = Math.min(hw, sm(.12, .55, 1 - sm(low[act], top(), m))); if (hw <= 0) iw.fill(0); }   // out to the whole map in the middle of a glide: the map stays up until the camera is high enough for the usual look
        else hw = Math.max(0, hw - dt / .8);
      }
      p0 = 1 - sm(low[act], top(), m); if (!g && st.view === "solo" && !wait && act !== st.type) { const gone = p0 <= .002 || !fl; if (!gone) swap -= dt / .3; if (gone || swap <= 0) { act = st.type; swap = gone ? 1 : 0; p0 = 1 - sm(low[act], top(), m); } } else if (swap < 1) swap = Math.min(1, swap + dt / .9); p0 *= sm(0, 1, swap);
      let busy = false; scenes.forEach((S, i) => {
        if (!S) return; if (hw > 0) { const to = g ? (i === fl.from || i === st.type ? 1 : 0) : st.view === "cluster" && i === act ? 1 : 0; if (iw[i] !== to) iw[i] = clamp(iw[i] + (to ? dt : -dt) / .6, 0, 1); if (i === lateI && (iw[i] <= 0 || iw[i] >= 1)) lateI = -1; eff[i] = iw[i] * (g && i !== (s < .5 ? fl.from : st.type) ? sm(0, .4, L) : 1); } else eff[i] = 0;
        if (i !== act && eff[i] <= 0) return; if (S.rdy < 1) { S.rdy = live ? Math.min(1, S.rdy + dt / 1.5) : 1; busy = true; } const k = sm(0, 1, S.rdy), r = i === act ? mix(sm(.07, .88, p0 * k), sm(0, 1, eff[i]) * k, hw) : sm(0, 1, eff[i]) * k;
        if (S.rise !== r) { S.rise = r; if (r >= 1 || Math.abs(r - (S.shR == null ? 9 : S.shR)) > .22) { const q = slot.indexOf(i); if (q >= 0) sd[q] |= r >= 1 ? 3 : 2; S.shR = r; } S.cutOn = 1; }
      }); const S = scenes[act]; pr = S ? mix(p0, 1, hw) * sm(0, 1, S.rdy) : 0; return busy;
    }
    // ---- the parts that build and open in light
    let shDirty = 3, shN = 0; const K = () => CXE.K;
    function builds(dt) {
      const k = dt / 1.25, inst = !live || STILL; let busy = false; const S = st.view === "solo" ? scenes[st.type] : null;
      scenes.forEach((s) => { if (!s) return; const want = s === S ? s.want : s.want; ["hall", "mod"].forEach((n) => { const to = want === n ? 1 : 0, other = n === "hall" ? "mod" : "hall"; let v = s.b[n]; if (v === to) return; if (to && s.b[other] > .35 && !inst) return; v = inst ? to : clamp(v + (to ? k : -k), 0, 1); s.b[n] = v; busy = true; }); if (busy) setBuild(s, s.want, 0); });
      if (S && st.build === "hall" && !st.roofSeen && !fl) { st.roofTo = 1; st.roofSeen = 1; paint(); } if (S && st.roofWait && st.build === "hall" && !fl && S.b.hall >= 1) { st.roofWait = 0; st.roofTo = 1; paint(); } if (S && st.build === "hall" && fl && fl.t / fl.T > .74 && st.roofTo === 0 && !st.roofShut) { st.roofTo = 1; paint(); }
      const H0 = S && S.D.hall; scenes.forEach((s) => { if (!s || !s.D.hall) return; const to = s === S && st.build === "hall" && s.b.hall >= 1 ? st.roofTo : 0; if (s.open == null) s.open = 0; if (s.open !== to) { s.open = inst ? to : clamp(s.open + (to > s.open ? dt / 2.6 : -dt / 1.5), 0, 1); busy = true; } if (s.b.hall >= 1) K().hallOpen(s, sm(0, 1, s.open), s.D.hall.c, s.D.hall); });
      scenes.forEach((A) => { if (A && A.cutOn) { riseCut(A, A.rise); if (A.rise >= 1) A.cutOn = 0; } });
      if (busy) shDirty |= 2; return busy;
    }
    /* the whole site rises out of the ground behind a line of light */
    function riseCut(s, r) {
      if (r >= 1) { s.order.forEach((g) => { g.vis = 1; g.cut = [0, 0, 0, 1]; g.cutG = 0; }); setBuild(s, s.want, 1); if (s.b.hall >= 1 && s.D.hall) K().hallOpen(s, sm(0, 1, s.open || 0), s.D.hall.c, s.D.hall); return; }
      const off = {}; ["hall", "mod"].forEach((n) => { if (s.b[n] < 1) ((s.D.groups || {})[n] || []).forEach((q) => { off[q] = 1; }); });
      s.order.forEach((g) => { if (g.part) g.vis = r > .8 ? 1 : 0; else if (off[g.name]) g.vis = 0; else if (g.name === "hall-shell" && s.open > 0) g.vis = 1; else s.build(g.name, Math.max(r, .001), [0, 1, 0], s.y0, s.y1); });
    }
    function rebuild() { const S = scenes[st.type]; st.roofShut = 0; if (S) { if (!live) ghost(); S.want = st.build; F = free(); const T = goal(); low[st.type] = Math.max(low[st.type], Math.log(half(T) * 1.05)); T[3] = near2(T[3], C[3]); fl = live ? { a: C.slice(), v: V.slice(), b: T, t: 0, T: 1.9, hop: true, up: .05, end: 0 } : null; if (!live) C.set(T); st.roofWait = 1; } wake(); }
    // ---- shadows; those of moving parts move with them
    const slot = [-1, -1], sd = [3, 3];   // which site each pair of shadow maps holds, and what is out of date in it
    function shadows(i, n) { // n: the how manieth site of this picture
      let k = slot.indexOf(i); if (n > 1 && k < 0) return -1; const S = scenes[i], c = S.D.cast, s = site(i); if (k < 0) { k = slot[0] < 0 || slot[0] !== act && slot[0] !== (fl && fl.from) ? 0 : slot[1] !== act || i === act ? 1 : 0; slot[k] = i; sd[k] = 3; } if (i === act) { sd[k] |= shDirty; shDirty = 0; if (live && !fl && pr >= 1 && S.moves && ++shN % (Q ? 2 : 5) === 0) sd[k] |= 2; }
      if (sd[k] & 1) E.shadow(k * 2, [S], [s.x, s.y + 40, s.z + 30], 900, S.land); if (sd[k] & 2) E.shadow(k * 2 + 1, [S], [s.x + c[0][0], s.y + c[0][1], s.z + c[0][2]], c[1], S.land); sd[k] = 0; return k;
    }
    // ---- one frame
    /* no hill may stand between the camera and the data center: where the ground is in the way, the camera rides up over it */
    let lift = 0; const SPOT = [[0, 0], [66, 84], [-66, 84], [66, -50], [-66, -50]];
    function clear(yaw, p, d) {
      lift = 0; if (st.view !== "solo" || act !== st.type || !scenes[act] || pr < .985 || fl && !fl.hop) return p;
      const b = over(act, [C[0] + off.x, C[1], C[2] + off.z], yaw, p, d); lift = b - p; return b;
    }
    function over(i, at, yaw, p, d) {   // the lowest camera from p up that sees all of the data center's ground
      const s = site(i), G = R.ground(TYPES[i].id), x = at[0] - s.x, y = at[1] - s.y, z = at[2] - s.z, spots = SPOT.map((q) => [x + q[0], Math.max(0, G(x, z)) + 2, z + q[1]]);
      const open = (p) => { const X = x + d * Math.sin(yaw) * Math.cos(p), Y = y + d * Math.sin(p), Z = z + d * Math.cos(yaw) * Math.cos(p); return spots.every((q) => { for (let k = 3; k <= 32; k++) { const u = k / 32, g = G(q[0] + (X - q[0]) * u, q[2] + (Z - q[2]) * u); if (g > q[1] + 3 && q[1] + (Y - q[1]) * u < g + 12 * Math.min(1, u * 3)) return false; } return true; }); };
      if (open(p)) return p; let a = p, b = 1.25; for (let k = 0; k < 11; k++) { const m = (a + b) / 2; if (open(m)) b = m; else a = m; } return b;
    }
    const calm = new Float32Array(24), sky = [.5, .5, 1, 0]; R.sites.forEach((s, i) => calm.set([s.x + (i ? 0 : 60), s.z + (i ? 0 : 120), i ? 185 : 330, .82], i * 4));
    function draw() {
      const yaw = C[3] + off.yaw + (wait ? 0 : drift()), d = Math.exp(C[5] + off.zoom), p = clear(yaw, clamp(C[4] + off.pitch, .12, 1.25), d), tx = C[0] + off.x, tz = C[2] + off.z, eye = [tx + d * Math.sin(yaw) * Math.cos(p), C[1] + d * Math.sin(p), tz + d * Math.cos(yaw) * Math.cos(p)], nearK = clamp((1700 - d) / 1000, 0, 1);
      const cam = { eye, at: [tx, C[1], tz], fov: C[6], sx: C[7], sy: C[8], near: Math.max(2, d * .05), far: d * 3 + 6000 }, res = [W, H], focal = E.view(cam, res), open = [], vt = (i) => { const D = scenes[i].D; return (scenes[i].want === "mod" && D.view_mod || D.view)[phone() ? "p" : "d"].t; };
      /* how a site lies in the map: x, z of its light (fx, fz) and how far that reaches (f0, f1), the opening in the map (ox, oz, c0, c1), where its own land ends (m0, m1, rk), strength of the map over it (w) */
      const zoomLook = (i, p) => { const s = site(i), D = scenes[i].D, v = vt(i), k = sm(.42, 1, p), b = blend(p), x = s.x + v[0] * p, z = s.z + v[2] * p; return { p, fx: x, fz: z, ox: x, oz: z, f0: 1420 + (D.fog[0] - 1420) * k, f1: 1690 + (D.fog[1] - 1690) * k, c0: b.c0, c1: b.c1, m0: b.m0, m1: b.m1, rk: p >= .985 ? 0 : 1, w: 1 - sm(.58, .94, p) }; };
      const isleLook = (i, e) => { const s = site(i), D = scenes[i].D, v = vt(i), r = RAD[i], o = i === lateI ? e : 1; return { p: 1, fx: s.x + v[0] * (1 - L), fz: s.z + v[2] * (1 - L), ox: s.x, oz: s.z, f0: mix(D.fog[0], r + 520, L) * e, f1: mix(D.fog[1], r + 820, L) * e + 1, c0: (r + 62) * e - 2, c1: (r + 422) * e - 1, m0: r * o, m1: (r + 220) * o, rk: L, w: sm(0, .8, L) }; };
      const sees = (i, r) => { const s = site(i), m = E.VP, y = s.y + 20, w = m[3] * s.x + m[7] * y + m[11] * s.z + m[15], x = m[0] * s.x + m[4] * y + m[8] * s.z + m[12], u = m[1] * s.x + m[5] * y + m[9] * s.z + m[13]; return w > -r && Math.abs(x) < Math.max(w, 0) + r * 1.45 * Math.abs(E.pr[0]) && Math.abs(u) < Math.max(w, 0) + r * 1.45 * E.pr[5]; };
      const glowAt = (i) => { const s = site(i), g = scenes[i] && scenes[i].D.glow; if (!g) return null; const q = E.project([s.x + g[0], s.y + g[1], s.z + g[2]], dpr); return [q ? clamp(q[0] * dpr / W, -1.5, 2.5) : .5, q ? clamp(1 - q[1] * dpr / H, -1.5, 2.5) : .8, g[3], g[4]]; };
      const close = (i, k, n) => { // the real site i and its ground
        const S = scenes[i]; if (S.tick) S.tick(S, time); const sh = shadows(i, n), pl = (S.wp || []).slice().sort((a, b) => Math.hypot(a[0] - C[0], a[1] - C[2]) - Math.hypot(b[0] - C[0], b[1] - C[2])).map((q) => [q[0], q[1], q[2], q[3] * S.rise]);
        E.frame({ cam, res, dpr, time, over: n > 0, sh, focus: [k.fx, k.fz, k.f0, k.f1], sky, pools: pl, calm: k.p >= 1 ? calm : calm.map((x, j) => j % 4 === 3 ? x * sm(.3, .95, k.p) : x), land: [1 - .35 * nearK, .10 + .05 * nearK, 1, nearK], rim: [k.ox, k.oz, k.m0, k.m1], rk: k.rk, my: R.MY, ground: S.land, scenes: hw <= 0 || sees(i, RAD[i] + 40) ? [S] : [] });
      };
      if (warmI >= 0) { if (!fl && warmI !== act) { sky[3] = 0; close(warmI, zoomLook(warmI, 1), 0); } warmI = -1; }   // first use happens under the picture, so the flight never stutters
      let wa = 1; if (pr > 0) {
        const z = zoomLook(act, hw > 0 ? p0 : pr), list = []; if (hw <= 0) { list.push([act, z]); wa = z.w; } else { const h = isleLook(act, Math.max(.02, eff[act])), k = {}; Object.keys(h).forEach((n) => { k[n] = mix(z[n], h[n], hw); }); wa = k.w; if (hw < 1 || eff[act] > .02 && sees(act, k.c1)) list.push([act, k]); scenes.forEach((S, i) => { if (S && i !== act && eff[i] > .02) { const q = isleLook(i, eff[i]); if (sees(i, q.c1)) list.push([i, q]); } }); }
        const g0 = glowAt(hw > 0 && fl && fl.g ? fl.from : act), g1 = glowAt(act), u = hw > 0 && fl && fl.g ? q5(fl.t / fl.T) : 1; if (g1) { const g = g0 || g1; for (let j = 0; j < 4; j++) sky[j] = mix(g[j], g1[j], u); sky[3] *= sm(.5, 1, pr) * (1 - .75 * L * hw); } else sky[3] = 0;
        list.forEach(([i, k], n) => { close(i, k, n); open.push([k.ox, k.oz, k.c0, k.c1]); }); if (!list.length) E.frame({ cam, res, dpr, time, sh: -1, focus: [0, 0, 1, 2], sky, pools: [], scenes: [] });
      }
      lay(); map.draw({ eye, near: 1 - sm(Math.log(650), Math.log(1450), Math.log(half(C))), dist: d, focal, dpr, time, p: pr, wa, lift: L * hw, fall, act, open, hot, labs: quietBoxes }); labels();
    }
    let driftT = 0;
    // ---- labels: plain light type, no plates; the map grows quiet behind the words. They never touch each other, a point or the panel
    const labs = TYPES.map((t, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "cx-lab cx-site"; b.dataset.i = i; b.innerHTML = tag(t); labBox.appendChild(b); const ln = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); leads.appendChild(ln); b.addEventListener("click", () => go("solo", i, { fromMap: 1 })); b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && st.view === "cluster" && !fl) { const q = lab[i]; hot = i; openPop("site", i, [q.x + q.w / 2, q.y], false); } }); b.addEventListener("pointerleave", () => { hot = -1; if (!popPin) closePop(); }); return { b, ln, far: 16 }; });
    const whyB = document.createElement("button"); whyB.type = "button"; whyB.className = "cx-lab cx-why-b"; labBox.appendChild(whyB); const whyL = document.createElementNS("http://www.w3.org/2000/svg", "line"); leads.appendChild(whyL); whyB.addEventListener("click", () => openPop("why", null, [lw.x + lw.w / 2, lw.y], true, whyB));
    const lab = labs.map(() => ({ side: 0, v: 1, hop: false, x: 0, y: 0, dx: 0, dy: 0, w: 0, h: 0, a: 0, s: 1 })), lw = { x: 0, y: 0, w: 0, h: 0, a: 0 }; let keep = [], sizeOK = false, markR = null;
    let tool = []; function sizes() { labs.forEach((l, i) => { lab[i].w = l.b.offsetWidth; lab[i].h = l.b.offsetHeight; }); lw.w = whyB.offsetWidth; lw.h = whyB.offsetHeight; const s = stage.getBoundingClientRect(); keep = [".cx-head", ".cx-bar", ".cx-panel", ".cx-types", "[data-cx-mark]", ".cx-reset.on", ".cx-zoom", popPin && st.view === "cluster" && !phone() && ".cx-pop"].map((q) => q && $(q)).filter(Boolean).map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - s.left - 10, r.top - s.top - 8, r.right - s.left + 10, r.bottom - s.top + 8]); const zb = $(".cx-zoom").getBoundingClientRect(); tool = zb.width ? [".cx-zoom", ".cx-reset.on"].map((q) => $(q)).filter(Boolean).map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - s.left - 8, r.bottom - s.top + 8]) : []; const m = $("[data-cx-mark]").getBoundingClientRect(); markR = m.width ? [m.left - s.left + m.width / 2, m.top - s.top + m.height / 2, m.width / 2 - 4, m.height / 2 - 5] : null; sizeOK = true; }
    /* the page is touched only where something changed: every write makes the browser work through the page again, which a phone feels */
    const wr = (n, k, v, f) => { const c = n.__w || (n.__w = {}); if (c[k] !== v) { c[k] = v; f(n, v); } }, wOp = (n, v) => { n.style.opacity = v; }, wVis = (n, v) => { n.style.visibility = v; }, wTr = (n, v) => { n.style.transform = v; }, wPe = (n, v) => { n.style.pointerEvents = v; }, wTab = (n, v) => { n.tabIndex = v; }, wLn = (n, v) => { v.split(" ").forEach((x, i) => n.setAttribute(["x1", "y1", "x2", "y2"][i], x)); }, wPts = (n, v) => n.setAttribute("points", v);
    const put = (l, q, an) => { const seen = q.a >= .02; wr(l.b, "v", seen ? "visible" : "hidden", wVis); wr(l.b, "o", q.a.toFixed(2), wOp); if (!seen) { wr(l.ln, "o", "0", wOp); return; } wr(l.b, "t", `translate(${(q.x - q.w / 2).toFixed(1)}px,${(q.y - q.h / 2).toFixed(1)}px)`, wTr); const up = q.y < an[1], y = up ? q.y + q.h / 2 : q.y - q.h / 2, x = clamp(an[0], q.x - q.w / 2 + 8, q.x + q.w / 2 - 8), o = Math.abs(y - an[1]) > (l.far || 5) ? q.a * (l.far ? .45 : 1) : 0; wr(l.ln, "o", o.toFixed(3), wOp); if (o > 0) wr(l.ln, "p", x.toFixed(1) + " " + y.toFixed(1) + " " + an[0].toFixed(1) + " " + an[1].toFixed(1), wLn); };
    let lastT = time, A = [], dl = 0, show = 0, hush = 1, quietBoxes = [];
    const rad = TYPES.map((t, i) => i ? 14 : phone() ? 30 : 40);   // half size of a point's bright middle, kept clear of other labels
    /* the tags are the callouts of the hero film: a slanted line up from the point, a short level piece, then the words. Each stands on the outer side of its point, on the inner side where there is no room */
    const ring = (i) => i ? 11 : phone() ? 27 : 35, reach = (i) => ring(i) * .7 + (phone() ? 15 : 34), rise = (i) => ring(i) * .7 + (phone() ? 17 : 24);
    const ord = {}, above = (a, b) => { const k = a * 6 + b, d = A[a][1] - A[b][1]; if (!ord[k] || Math.abs(d) > 12) ord[k] = d < 0 ? -1 : 1; return ord[k]; };   // who stands higher; two points at nearly the same height do not keep changing places
    const sideOf = (l, i) => { const x = A[i][0], need = reach(i) + l.w + 8, R = x + need <= F.x1, Lf = x - need >= F.x0, d = x - (F.x0 + F.x1) / 2, far = (F.x1 - F.x0) * .14; let w = l.side || (d < 0 ? -1 : 1); if (d > far) w = 1; else if (d < -far) w = -1; if (w > 0 && !R && Lf) w = -1; else if (w < 0 && !Lf && R) w = 1;
      l.side = w; return l.side; };
    const call = (l, q, an, i) => { const seen = q.a >= .02; wr(l.b, "v", seen ? "visible" : "hidden", wVis); wr(l.b, "o", q.a.toFixed(2), wOp); wr(l.ln, "o", seen ? (q.a * .9).toFixed(2) : "0", wOp); if (!seen) return; wr(l.b, "t", `translate(${(q.x - q.w / 2).toFixed(1)}px,${(q.y - q.h / 2).toFixed(1)}px)`, wTr); const s = q.x >= an[0] ? 1 : -1, ex = q.x - s * q.w / 2, room = s * (ex - an[0]), st = phone() ? 7 : 16; let p; if (room > st) p = [[ex, q.y], [ex - s * st, q.y]]; else { const up = q.y < an[1]; p = [[clamp(an[0], q.x - q.w / 2 + 8, q.x + q.w / 2 - 8), q.y + (up ? 1 : -1) * q.h / 2]]; } const e = p[p.length - 1], dx = e[0] - an[0], dy = e[1] - an[1], D = Math.hypot(dx, dy) || 1, r = Math.min(ring(i), D); p.push([an[0] + dx / D * r, an[1] + dy / D * r]); wr(l.ln, "p", p.map((v) => v[0].toFixed(1) + "," + v[1].toFixed(1)).join(" "), wPts); };
    /* where the words go this frame; the map needs to know before it draws */
    function lay() {
      if (!sizeOK) sizes(); dl = Math.min(.1, time - lastT); lastT = time; hush = clamp(hush + (fl && fl.g ? -4 : 2.5) * dl, 0, 1); if (!live) hush = 1; show = (1 - sm(.015, .16, fall)) * hush;
      A = map.tops.map((p) => E.project(p, dpr) || [-999, -999, 1]); const gap = 8, dt = dl, seen = A.map((q) => q[0] > -6 && q[0] < W / dpr + 6 && q[1] > -6 && q[1] < H / dpr + 6), P = lab.map((l, i) => { l.s = clamp(l.s + (seen[i] ? 1 : -1) * (live ? dt * 5 : 1), 0, 1); return seen[i] ? { x: A[i][0] + sideOf(l, i) * (reach(i) + l.w / 2), y: A[i][1] - rise(i), w: l.w, h: l.h } : { x: -9999 * (i + 1), y: -9999, w: 0, h: 0, out: 1 }; });
      if (show > .01) {
        const m = 8, cl = (p) => { if (p.out) return; p.x = clamp(p.x, F.x0 + p.w / 2 + m, F.x1 - p.w / 2 - m); p.y = clamp(p.y, (phone() ? 6 : F.y0) + p.h / 2 + 2, F.y1 - p.h / 2 - 2); };
        for (let it = 0; it < 40; it++) { let mv = false; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const p = P[a], q = P[b], ox = (p.w + q.w) / 2 + gap - Math.abs(p.x - q.x), oy = (p.h + q.h) / 2 + gap - Math.abs(p.y - q.y); if (ox > 0 && oy > 0) { mv = true; if (oy <= ox) { const s = above(a, b) * oy * .5; p.y += s; q.y -= s; } else { const s = (p.x < q.x ? -1 : 1) * ox * .5; p.x += s; q.x -= s; } } } P.forEach((p) => { cl(p); keep.forEach((k) => { const ix = Math.min(p.x + p.w / 2, k[2]) - Math.max(p.x - p.w / 2, k[0]), iy = Math.min(p.y + p.h / 2, k[3]) - Math.max(p.y - p.h / 2, k[1]); if (ix > 0 && iy > 0) { mv = true; if (ix < iy) p.x += p.x < (k[0] + k[2]) / 2 ? -ix : ix; else p.y += p.y < (k[1] + k[3]) / 2 ? -iy : iy; } }); }); P.forEach((p, i) => A.forEach((q, j) => { if (i === j) return; const ox = p.w / 2 + rad[j] - Math.abs(p.x - q[0]), oy = p.h / 2 + rad[j] - Math.abs(p.y - q[1]); if (ox > 0 && oy > 0) { mv = true; if (oy <= ox) p.y += (p.y < q[1] ? -1 : 1) * oy; else p.x += (p.x < q[0] ? -1 : 1) * ox; } })); if (!mv) break; }
        const k = frozen != null || !live || fl ? 1 : 1 - Math.exp(-dt * 13); /* a name is tied to its point: it moves with it in the same frame, only the distance between the two is eased (when names make room for each other) */
        lab.forEach((l, i) => { if (P[i].out) return; const dx = P[i].x - A[i][0], dy = P[i].y - A[i][1], D = Math.hypot(dx - l.dx, dy - l.dy); /* a long way (the other side of its point, past another name) is not walked: the tag goes out and comes back there */ if (k === 1 || l.a < .05 && l.v >= 1) { l.dx = dx; l.dy = dy; l.v = 1; l.hop = false; } else if (D > (l.hop ? 9 : 20) || l.hop === 2) { l.v -= dt * (l.hop === 2 ? 24 : 10); l.hop = l.hop || true; if (l.v <= 0) { l.v = 0; l.hop = false; l.dx = dx; l.dy = dy; } } else { l.hop = false; l.v = Math.min(1, l.v + dt * 6); l.dx += (dx - l.dx) * k; l.dy += (dy - l.dy) * k; } l.x = clamp(A[i][0] + l.dx, F.x0 + l.w / 2 + 8, F.x1 - l.w / 2 - 8); l.y = clamp(A[i][1] + l.dy, (phone() ? 6 : F.y0) + l.h / 2 + 2, F.y1 - l.h / 2 - 2); });
        /* two tags never stand on each other: the one that has further to go is out at once */
        if (k < 1) for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const p = lab[a], q = lab[b]; if (P[a].out || P[b].out || p.v < .05 || q.v < .05) continue; if ((p.w + q.w) / 2 - Math.abs(p.x - q.x) > 2 && (p.h + q.h) / 2 - Math.abs(p.y - q.y) > 2) { const go = (l, i) => Math.hypot(P[i].x - l.x, P[i].y - l.y); (go(p, a) > go(q, b) ? p : q).hop = 2; } }
      }
      quietBoxes = show > .01 ? lab.map((l) => [l.x * dpr, H - l.y * dpr, (l.w / 2 - 2) * dpr, (l.h / 2 - 2) * dpr, .955 * show * l.s * l.v]) : []; if (markR && show > .01) quietBoxes.push([markR[0] * dpr, H - markR[1] * dpr, markR[2] * dpr, markR[3] * dpr, .9 * show]);
    }
    function labels() {
      const dt = dl; if (labBox.classList.contains("off") !== show < .02) labBox.classList.toggle("off", show < .02); lab.forEach((l, i) => { l.a = show * l.s * l.v; call(labs[i], l, A[i], i); wr(labs[i].b, "e", l.a > .5 ? "" : "none", wPe); wr(labs[i].b, "i", l.a > .5 ? 0 : -1, wTab); });
      // the engine row (or, at a power source, why there are none)
      const S = st.view === "solo" && !fl && pr > .98 ? scenes[st.type] : null, wl = S && (st.build === "hall" && S.labels.find((x) => x.key === "why-hall") || S.labels.find((x) => x.key === "why")), aw = wl ? Math.min(1, lw.a + dt * 2.5 + (live ? 0 : 1)) : Math.max(0, lw.a - dt * 6 - (live ? 0 : 1)); if (wl) { const s = site(st.type), t = TYPES[st.type].why[0]; if (whyB.textContent !== t) { whyB.textContent = t; lw.w = whyB.offsetWidth; lw.h = whyB.offsetHeight; } const q = E.project([s.x + wl.p[0], s.y + wl.p[1], s.z + wl.p[2]], dpr) || [0, 0]; lw.an = q; lw.x = clamp(q[0], F.x0 + lw.w / 2 + 8, F.x1 - lw.w / 2 - 8); lw.y = clamp(q[1] - 46, F.y0 + lw.h / 2 + 4, F.y1 - lw.h / 2 - 4); for (const t of tool) { const dx = lw.x + lw.w / 2 - t[0], dy = t[1] - (lw.y - lw.h / 2); if (dx > 0 && dy > 0) { if (dx < dy && lw.x - dx - lw.w / 2 >= F.x0 + 8) lw.x -= dx; else lw.y += dy; } } /* never under the zoom buttons */ } lw.a = STILL && wl ? 1 : aw; put({ b: whyB, ln: whyL }, lw, lw.an || [0, 0]); wr(whyB, "i", lw.a > .5 ? 0 : -1, wTab); wr(whyB, "e", lw.a > .5 ? "" : "none", wPe);
    }
    // ---- size, loop, speed watch
    function size() { const r = stage.getBoundingClientRect(); dpr = dprMax; const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr)); if (w !== W || h !== H) { W = w; H = h; } { /* less sharp: the canvas keeps its size, the picture is drawn into its lower left part and stretched. A canvas that changes its size goes blank for a moment, in the WebKit test browser for good (job 215) */ const bw = Math.max(2, Math.round(r.width * hi)), bh = Math.max(2, Math.round(r.height * hi)); if (cv.width !== bw) cv.width = bw; if (cv.height !== bh) cv.height = bh; cv.style.transformOrigin = "0 100%"; cv.style.transform = bw === W && bh === H ? "" : `scale(${bw / W}, ${bh / H})`; } leads.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`); F = free(); sizes(); lows(); if (!fl) { const T = goal(); lowFix(T); T[3] = st.view === "cluster" ? C[3] : near2(T[3], C[3]); C.set(T); } wake(); }
    const hi = dprMax; let slow = 0, fr = 0, acc = 0, t0 = 0, a0 = 0, capped = false, again2 = 2, wasFl = false, manual = false;
    function frame(dt) { if (live && !STILL) time += dt; const f0 = fl; camera(dt); if (f0 && !fl) { driftT = time; idle = 0; } const coming = presence(dt), busy = builds(dt) || coming; draw(); root.__n = (root.__n || 0) + 1; return busy; }
    function tick(ts) {
      raf = 0; if (dead || manual) return; const t = ts / 1000, dt = Math.min(.05, t0 ? t - t0 : .016), real = t0 ? t - t0 : .016; t0 = t; const busy = frame(dt); if (wasFl !== !!fl) { wasFl = !!fl; fr = acc = a0 = 0; if (capped && !fl && again2-- > 0) capped = false; }   // a flight and a rest cannot be compared; a new place may be judged anew, twice at most
      if (live && !STILL) { if (real < .25) { acc += real; fr++; } if (fr === 40) { const a = acc / fr; fr = acc = 0; if (a > .0235 && a0 && a > a0 * .9 && !capped) { /* less sharp did not make it faster: something else holds the phone up, or it runs at 30 by itself, as in power saving. Sharp again, and stay so */ capped = true; dprMax = hi; size(); draw(); } else if (a > .0235 && dprMax > .95 && !capped) { a0 = a; dprMax = Math.max(.9, dprMax * .84); size(); draw(); } else if (a > .055 && ++slow > 3 && !qs.has("soft")) { fail(); return; } } }
      if (near && (live && !STILL || fl || busy || shDirty && pr > 0)) wake();   // rests while off the screen (job 215)
    }
    function wake() { if (!raf && !dead) raf = requestAnimationFrame(tick); } function fail() { dead = true; G = null; root.classList.remove("is-gl"); labBox.innerHTML = ""; leads.innerHTML = ""; showStill(); }
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(); });
    new IntersectionObserver((es) => { near = es[0].isIntersecting; if (near) { t0 = 0; wake(); } }, { rootMargin: "60px 0px" }).observe(stage); let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(size); }).observe(stage); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sizeOK = false; size(); });
    // ---- hands. Mouse: drag turns, Ctrl + wheel zooms. Fingers: one finger turns and tilts, and only a swipe close to straight up or down is the page's scroll; two fingers zoom,
    //      move and twist at the place they hold; zoomed in, one finger moves the map (cluster) or turns and tilts the site (standalone). What a finger set stays.
    const pts = new Map(); let moved = 0, movedAt = 0, sx0 = 0, sy0 = 0, g2 = null, own = false /* this touch is ours, not the page's scroll */, side = 1, grab = null, rest = 0 /* a finger that rests on the picture for a moment has taken hold of it */;
    const ZIN = () => phone() || mine ? st.view === "cluster" ? -1.3 : -.95 : -.65, close2 = () => off.zoom < -.04;
    function mark() { root.classList.toggle("is-near", mine && close2()); const on = Math.abs(off.zoom) > .04 || mine && (st.view === "solo" && Math.abs(off.yaw) + Math.abs(off.pitch) > .1 || st.view === "cluster" && Math.abs(off.pitch) > .12 || Math.hypot(off.x, off.z) > (st.view === "solo" ? 4 : 60)); if (resetB.classList.contains("on") !== on) { resetB.classList.toggle("on", on); sizeOK = false; } }
    function keepIn() { const m = st.view === "cluster" ? 2500 * (1 - Math.exp(Math.min(0, off.zoom))) : 60 + 110 * (1 - Math.exp(Math.min(0, off.zoom))), r = Math.hypot(off.x, off.z); if (r <= m) return false; off.x *= m / r; off.z *= m / r; return true; }
    /* the point of the map's plane under a place on the screen */
    function ground(x, y) { const yaw = C[3] + off.yaw, d = Math.exp(C[5] + off.zoom), p = clamp(C[4] + off.pitch, .12, 1.25), t = Math.tan(C[6] / 2), nx = (2 * x * dpr / W - 1 - C[7]) * t * W / H, ny = (1 - 2 * y * dpr / H - C[8]) * t, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(p), cp = Math.cos(p), dy = -sp + cp * ny; if (dy > -.12) return null; const k = d * sp / -dy; return [C[0] + off.x + d * sy * cp + (-sy * cp + cy * nx - sy * sp * ny) * k, C[2] + off.z + d * cy * cp + (-cy * cp - sy * nx - cy * sp * ny) * k]; }
    /* move the picture by a step of the finger: on the map the grabbed point stays under it, close up the site slides along */
    function slide(q, dx, dy, w) { const x0 = off.x, z0 = off.z, g = st.view === "cluster" && w && ground(q[0], q[1]); if (g) { off.x += w[0] - g[0]; off.z += w[1] - g[1]; } else { const yaw = C[3] + off.yaw, m = 2 * Math.exp(C[5] + off.zoom) * Math.tan(C[6] / 2) * dpr / H, f = m * dy / Math.max(.45, Math.sin(clamp(C[4] + off.pitch, .12, 1.25))); off.x += -Math.cos(yaw) * dx * m - Math.sin(yaw) * f; off.z += Math.sin(yaw) * dx * m - Math.cos(yaw) * f; } const cut = keepIn(); off.vx = cut ? 0 : off.vx * .6 + (off.x - x0) * 24; off.vz = cut ? 0 : off.vz * .6 + (off.z - z0) * 24; return cut; }
    const at2 = (x, y) => { const r = stage.getBoundingClientRect(); return [x - r.left, y - r.top]; };
    const pair = () => { const [a, b] = [...pts.values()]; return { q: at2((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), d: Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
    function fresh() { g2 = null; grab = null; off.vx = off.vz = off.vy = 0; if (pts.size === 2) { g2 = pair(); g2.w = ground(g2.q[0], g2.q[1]); own = true; } }
    const down = (e) => {
      const touch = e.pointerType !== "mouse"; if (touch && fl) return; if (pts.size > 1) return; if (!pts.size) { moved = 0; own = touch && mine && close2(); sx0 = e.clientX; sy0 = e.clientY; const r = stage.getBoundingClientRect(); side = st.view === "cluster" && e.clientY - r.top < r.height * .46 ? -1 : 1; } pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (!touch) cv.setPointerCapture(e.pointerId); held = true; orbit = 0; off.vy = 0; if (touch) { zt = null; home = false; fresh(); } root.classList.add("is-drag"); if (!popPin) closePop();
      clearTimeout(rest); if (touch && !own) rest = setTimeout(() => { if (pts.size === 1 && moved < 6 && !fl) own = true; }, 240);
    };
    const move = (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); movedAt = e.timeStamp; if (fl) return;
      if (e.pointerType === "mouse") { if (st.view === "cluster") { C[3] -= dx * .0052; off.vy = off.vy * .6 - dx * .0052 * 24; off.pitch = clamp(off.pitch + dy * .003, -.3, .4); } else { off.yaw = clamp(off.yaw - dx * .0035, mine ? -9 : -.7, mine ? 9 : .7); off.pitch = clamp(off.pitch + dy * .002, -.18, .4); } mark(); wake(); return; }
      if (pts.size === 2 && g2) {
        const n = pair(); let t = n.a - g2.a; t = Math.atan2(Math.sin(t), Math.cos(t)); mine = true; off.zoom = clamp(off.zoom + Math.log(g2.d / n.d), ZIN(), .45); if (st.view === "cluster") C[3] += t; else off.yaw += t;
        const cut = slide(n.q, n.q[0] - g2.q[0], n.q[1] - g2.q[1], g2.w); g2 = { q: n.q, d: n.d, a: n.a, w: cut || !g2.w ? ground(n.q[0], n.q[1]) : g2.w }; off.vx = off.vz = 0; mark(); wake(); return;
      }
      if (!own) { const X = Math.abs(e.clientX - sx0), Y = Math.abs(e.clientY - sy0); if (X < 4 || X < Y * .5) return; own = true; }
      if (st.view === "cluster") { if (mine && close2()) { const q = at2(p[0], p[1]); if (!grab) { grab = ground(q[0] - dx, q[1] - dy); } if (slide(q, dx, dy, grab)) grab = ground(q[0], q[1]); } else { const a = -dx * .0056 * side; C[3] += a; off.vy = off.vy * .6 + a * 24; mine = true; off.pitch = clamp(off.pitch + dy * .0032, -.3, .4); } }
      else { mine = true; const a = -dx * .0062; off.yaw += a; off.vy = off.vy * .6 + a * 24; off.pitch = clamp(off.pitch + dy * .0034, -.3, .7); }
      mark(); wake();
    };
    let dragged = 0;
    const up = (e) => { if (!pts.delete(e.pointerId)) return; clearTimeout(rest); const touch = e.pointerType !== "mouse"; if (moved >= 9) dragged = e.timeStamp; if (pts.size) { moved = 99; if (touch) fresh(); return; } held = false; idle = 0; g2 = grab = null; if (e.timeStamp - movedAt > 90) off.vy = off.vx = off.vz = 0; root.classList.remove("is-drag"); if (e.type === "pointerup" && moved < 9 && e.currentTarget === cv) tap(e); };
    [cv, labBox].forEach((n) => { const t = (f) => n === cv ? f : (e) => { if (e.pointerType !== "mouse") f(e); }; n.addEventListener("pointerdown", t(down)); n.addEventListener("pointermove", t(move)); n.addEventListener("pointerup", t(up)); n.addEventListener("pointercancel", t(up)); });
    labBox.addEventListener("click", (e) => { if (dragged && e.timeStamp - dragged < 400) { e.stopPropagation(); e.preventDefault(); } }, true);   // a drag that began on a name is not a tap on it
    /* two fingers, or a drag that is already ours, never scroll or zoom the page */
    const mineOnly = (e) => { if (e.cancelable && !fl && (e.touches.length > 1 || own && pts.size)) e.preventDefault(); };
    [cv, labBox].forEach((n) => { n.addEventListener("touchstart", (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); n.addEventListener("touchmove", mineOnly, { passive: false }); ["gesturestart", "gesturechange"].forEach((g) => n.addEventListener(g, (e) => e.preventDefault(), { passive: false })); });
    root.querySelectorAll("[data-cx-zoom]").forEach((b) => b.addEventListener("click", () => { if (fl) return; mine = true; home = false; zt = clamp((zt == null ? off.zoom : zt) - +b.dataset.cxZoom * .42, ZIN(), .45); if (Math.abs(zt) < .06) zt = 0; wake(); }));
    function tap(e) { const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (st.view === "cluster" && !fl) { let b = -1, bd = phone() ? 62 : 74; TYPES.forEach((t, i) => { const q = E.project(map.tops[i], dpr); if (!q) return; const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = i; } }); if (b >= 0) go("solo", b, { fromMap: 1 }); } else if (st.view === "solo" && lw.an && Math.hypot(lw.an[0] - x, lw.an[1] - y) < 60) openPop("why", null, [lw.x + lw.w / 2, lw.y], true, whyB); else closePop(); }
    function zoom(k) { zt = null; off.zoom = clamp(off.zoom + k, Math.min(off.zoom, ZIN()), .45); mark(); wake(); }
    cv.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY * .004); }, { passive: false }); resetB.addEventListener("click", () => { if (mine) { off.yaw = Math.atan2(Math.sin(off.yaw), Math.cos(off.yaw)); off.vy = off.vx = off.vz = 0; zt = null; home = true; root.classList.remove("is-near"); resetB.classList.remove("on"); sizeOK = false; wake(); return; } off.zoom = 0; off.yaw = 0; off.pitch = 0; resetB.classList.remove("on"); sizeOK = false; wake(); });

    root.classList.add("is-gl"); size(); C.set(goal()); C[3] = -62 * DEG; cur = 1; near = true; warm();
    const api = { fly, rebuild, wake, ensure, fit: () => { sizeOK = false; wake(); } };
    // for tests and stills only
    window.__cx = { get off() { return off; }, get mine() { return mine; }, ground, hold: (on) => { manual = on; if (!on) { t0 = 0; wake(); } }, advance: (dt) => { frame(dt); E.gl.finish(); }, E, st, TYPES, scenes, map, R, ensure, get pr() { return pr; }, get act() { return act; }, get fall() { return fall; }, get C() { return C; }, get lift() { return lift; }, clear, get fl() { return fl; }, get hw() { return hw; }, get L() { return L; }, eff, GL, RAD, half: () => half(C), get dpr() { return dpr; }, lab, labs, whyB, load, make, freeze: (deg) => { frozen = deg == null ? null : deg * PI / 180; wake(); }, at: (t) => { time = t; wake(); }, go, build, redraw: () => { shDirty = 3; wake(); }, cam: (o) => { const T = goal(); T[3] = near2(T[3], C[3]); if (o) { ["tx", "ty", "tz", "yaw", "pitch", "ld", "fov"].forEach((k, i) => { if (o[k] != null) T[i] = o[k]; }); } fl = null; C.set(T); wake(); }, info: () => ({ tris: scenes.filter(Boolean).map((s) => [s.i, Math.round(s.tris), s.nl]) }) };
    return api;
  }

  // ------------------------------------------------------------------------------------------------------------------- begin when the block comes near
  const want = idx(qs.get("type")); let wantB = qs.get("build"); wantB = wantB === "modules" ? "mod" : wantB;
  paint(); let begun = false;
  function begin() {
    if (begun) return; begun = true; const first = want >= 0 ? { v: "solo", t: want } : null; const can = !SAVE && (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } })();
    if (!can) { if (first) go("solo", first.t, { now: 1, build: wantB && TYPES[first.t].hall ? wantB : null }); else showStill(); root.dataset.ready = "still"; return; }
    Promise.all(["engine", "region", "map"].map(load)).then(() => window.CXE.heights([files.terrain, files.terrain2])).then(ready).then((got) => { const early = !first && st.view === "solo" ? { t: st.type, b: st.build } : null; if (early) st.view = "cluster"; root.classList.remove("is-still"); labBox.innerHTML = ""; G = got && start(got); if (!G) { if (early) st.view = "solo"; showStill(); root.dataset.ready = "still"; return; } if (early) { go("solo", early.t, { build: early.b }); root.dataset.ready = "gl"; return; } if (!first) { root.dataset.ready = "gl"; return; } return G.ensure(first.t).then(() => { go("solo", first.t, { now: 1, build: wantB && (wantB === "mod" || TYPES[first.t].hall) ? wantB : null }); root.dataset.ready = "gl"; }); }).catch((e) => { console.error("cluster scene:", e); G = null; root.classList.remove("is-gl"); showStill(); root.dataset.ready = "error"; });
  }
  if (STILL || want >= 0 || !("IntersectionObserver" in window)) begin(); else { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); begin(); } }, { rootMargin: "1800px 0px" }); io.observe(root); }
})();
