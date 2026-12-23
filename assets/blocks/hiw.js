/* hiw-D.js (v4 round 2, job 37): How it works, option D "Energy thread", and its home teaser (.hDt). Plain JS, no libraries.
   Page:
   - The thread: one path built over the six scenes. Desktop (1000 px and up): it starts at the meter in scene 1, follows each scene's own
     [data-th] route, swings across to the next scene in a smooth S, and ends at the fiber under the deal. Narrower: it runs down the left edge.
   - The beam: scroll-linked and eased (calm); the lit part of the thread grows behind it, and each scene lights (.lit) as it arrives.
   - Scene 2 runs the engine-out cycle while lit and on screen; everything else in the scenes is CSS.
   - "More" buttons open a <dialog> sheet with tabs (v3.js); the round-1 drawer widgets are ported unchanged (drill, size, wait, map,
     cluster, fit, ACD drawings).
   Teaser: a horizontal thread through six large marks; a slow beam crosses it on a loop and lights each mark as it passes.
   Stills: ?still (and prefers-reduced-motion) = the whole thread drawn, every scene lit, no beam; ?sheet=power opens a sheet,
           ?tab=t-power-example picks its tab; ?n1, ?month, ?hst, ?fit, ?node as in round 1; ?phase=bridge|pickup|carried for scene 2.
   Animations pause off screen. */
(function () {
  "use strict";
  var d = document, q = new URLSearchParams(location.search), STILL = q.has("still");
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var NS = "http://www.w3.org/2000/svg";
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function sv(tag, attrs, parent) { var n = d.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function wide() { return !!(window.matchMedia && matchMedia("(min-width: 1000px)").matches); }
  function r1(x) { return Math.round(x * 10) / 10; }

  /* ---------- pause animations off screen ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle("hD-off", !e.isIntersecting); if (e.target.__onVis) e.target.__onVis(e.isIntersecting); });
  }, { rootMargin: "80px" }) : null;
  function watch(el, fn) { if (fn) el.__onVis = fn; if (io) io.observe(el); }

  /* ---------- a polyline helper: cumulative length, point at a length ---------- */
  function Line(pts) {
    var cum = [0];
    for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return {
      pts: pts, cum: cum, total: cum[cum.length - 1],
      at: function (L) {
        L = Math.max(0, Math.min(cum[cum.length - 1], L));
        var lo = 0, hi = cum.length - 1;
        while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= L) lo = mid; else hi = mid; }
        var seg = cum[hi] - cum[lo] || 1, t = (L - cum[lo]) / seg;
        return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
      },
      d: function () { return "M" + pts.map(function (p) { return r1(p[0]) + " " + r1(p[1]); }).join("L"); }
    };
  }
  /* a smooth S from a to b (vertical tangents at both ends), sampled */
  function sCurve(a, b, n) {
    var out = [], ym = (a[1] + b[1]) / 2;
    for (var i = 1; i <= n; i++) {
      var t = i / n, u = 1 - t;
      out.push([u * u * u * a[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * b[0],
                u * u * u * a[1] + 3 * u * u * t * ym + 3 * u * t * t * ym + t * t * t * b[1]]);
    }
    return out;
  }
  /* the scene route: an M/L path in the scene's viewBox, mapped to the story's box */
  function routeOf(ch, box) {
    var p = $("[data-th]", ch); if (!p) return [];
    var m = p.getScreenCTM(); if (!m) return [];
    var n = (p.getAttribute("d").match(/-?[\d.]+/g) || []).map(Number), out = [];
    for (var i = 0; i + 1 < n.length; i += 2) out.push([m.a * n[i] + m.c * n[i + 1] + m.e - box.left, m.b * n[i] + m.d * n[i + 1] + m.f - box.top]);
    return out;
  }

  /* ---------- the thread ---------- */
  function Thread(story) {
    var svg = $("[data-hd-thread]", story), chs = $$(".hD-ch", story), end = $("[data-hd-end]", story);
    svg.innerHTML = '<defs><radialGradient id="hD-halo"><stop offset="0" class="hs0"/><stop offset="1" class="hs1"/></radialGradient></defs>';
    var base = sv("path", { "class": "t-base" }, svg), glow = sv("path", { "class": "t-glow" }, svg), lit = sv("path", { "class": "t-lit" }, svg),
        tail = sv("path", { "class": "t-tail" }, svg), nodes = sv("g", {}, svg), halo = sv("circle", { "class": "t-halo", r: 26 }, svg), head = sv("circle", { "class": "t-head", r: 3.6 }, svg);
    var line = null, segs = [], chAt = [], endAt = 0, cur = 0, tgt = 0, raf = 0, mode = "", built = false;
    var full = STILL || RM;

    function build() {
      var box = story.getBoundingClientRect(), pts = [], k;
      segs = []; chAt = []; nodes.innerHTML = "";
      svg.setAttribute("viewBox", "0 0 " + r1(box.width) + " " + r1(box.height));
      mode = wide() ? "wide" : "edge";
      if (mode === "wide") {
        var start = 0;
        chs.forEach(function (ch, i) {
          var r = routeOf(ch, box); if (!r.length) return;
          if (pts.length) {
            var a = pts[pts.length - 1], l0 = Line(pts).total;
            pts = pts.concat(sCurve(a, r[0], 48));
            segs.push({ y0: a[1], y1: r[0][1], l0: l0, l1: Line(pts).total });
          } else pts.push(r[0]);
          var s0 = Line(pts).total; chAt[i] = s0;
          pts = pts.concat(r.slice(1));
          segs.push({ y0: r[0][1], y1: r[r.length - 1][1], l0: s0, l1: Line(pts).total });
        });
        if (end) {
          var n = $(".th-node", end), nb = (n || end).getBoundingClientRect(), e = [nb.left + nb.width / 2 - box.left, nb.top + nb.height / 2 - box.top];
          var a2 = pts[pts.length - 1], l2 = Line(pts).total;
          pts = pts.concat(sCurve(a2, e, 48));
          segs.push({ y0: a2[1], y1: e[1], l0: l2, l1: Line(pts).total });
        }
        // scene 1 starts lit: the thread begins at its meter
        chAt[0] = -1;
      } else {
        var x = Math.max(8, Math.min(14, (chs[0].getBoundingClientRect().left - box.left) * .4));
        var y0 = chs[0].getBoundingClientRect().top - box.top;
        var eb = end ? end.getBoundingClientRect() : chs[chs.length - 1].getBoundingClientRect();
        var y1 = (end ? eb.top + 12 : eb.bottom) - box.top;
        pts = [[x, y0], [x, y1]];
        segs.push({ y0: y0, y1: y1, l0: 0, l1: y1 - y0 });
        chs.forEach(function (ch, i) {
          var t = ch.getBoundingClientRect().top - box.top; chAt[i] = i ? t - y0 - 40 : -1;
          sv("circle", { "class": "t-node", cx: r1(x), cy: r1(t + 6), r: 4 }, nodes);
        });
        sv("circle", { "class": "t-end", cx: r1(x), cy: r1(y1), r: 6 }, nodes);
      }
      line = Line(pts); endAt = line.total;
      var dd = line.d();
      [base, glow, lit, tail].forEach(function (p) { p.setAttribute("d", dd); });
      built = true;
      if (full) cur = tgt = line.total; else { tgt = target(); if (!cur) cur = Math.min(tgt, 0); }
      draw();
    }
    function target() {
      if (!line) return 0;
      var box = story.getBoundingClientRect(), vy = innerHeight * 0.62 - box.top;
      if (vy <= segs[0].y0) return 0;
      for (var i = 0; i < segs.length; i++) {
        var s = segs[i];
        if (vy < s.y1) { var t = (vy - s.y0) / Math.max(1, s.y1 - s.y0); return s.l0 + Math.max(0, Math.min(1, t)) * (s.l1 - s.l0); }
      }
      return line.total;
    }
    function draw() {
      if (!line) return;
      var T = line.total + 20, c = Math.max(0, Math.min(line.total, cur));
      lit.style.strokeDasharray = r1(c) + " " + r1(T);
      glow.style.strokeDasharray = r1(c) + " " + r1(T);
      var tl = Math.min(c, 140);
      tail.style.strokeDasharray = r1(tl) + " " + r1(T); tail.style.strokeDashoffset = r1(-(c - tl));
      var p = line.at(c);
      head.setAttribute("cx", r1(p[0])); head.setAttribute("cy", r1(p[1]));
      halo.setAttribute("cx", r1(p[0])); halo.setAttribute("cy", r1(p[1]));
      var hide = c <= 0.5 || c >= line.total - 0.5;
      head.style.opacity = halo.style.opacity = tail.style.opacity = hide ? 0 : 1;
      chs.forEach(function (ch, i) {
        var on = full || c >= chAt[i];
        if (ch.classList.contains("lit") !== on) { ch.classList.toggle("lit", on); ch.dispatchEvent(new CustomEvent("hd:lit", { detail: on })); }
      });
      if (end) end.classList.toggle("lit", full || c >= endAt - 4);
    }
    function tick() {
      raf = 0; if (!line) return;
      var diff = tgt - cur;
      // calm: ease toward the scroll target, never faster than about 900 px a second
      var step = diff * 0.06, max = 15;
      cur += Math.abs(step) > max ? (step > 0 ? max : -max) : step;
      if (Math.abs(diff) < 0.4) cur = tgt;
      draw();
      if (cur !== tgt) raf = requestAnimationFrame(tick);
    }
    function onScroll() { if (full || !line) return; tgt = target(); if (!raf) raf = requestAnimationFrame(tick); }
    addEventListener("scroll", onScroll, { passive: true });
    var rt = 0;
    function rebuild() { clearTimeout(rt); rt = setTimeout(function () { build(); onScroll(); }, 120); }
    addEventListener("resize", rebuild);
    if ("ResizeObserver" in window) new ResizeObserver(rebuild).observe(story);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(rebuild);
    // start settled where the page opens (a reload mid-page, or a link to a chapter), then follow the scroll
    function jump() { if (!line || full) return; tgt = target(); cur = tgt; draw(); }
    build(); jump();
    return { rebuild: rebuild, jump: jump };
  }

  /* ---------- scene 2: engine out, battery bridges, the spare picks up ---------- */
  var PH = {
    normal:  { e: [.88, .88, .88, .88, 0], s: ["run", "run", "run", "run", "spare"], b: 0, t: "Sample 1.4 MW site: four engines carry the load, about 88% each. E5 stands by." },
    bridge:  { e: [.88, 0, .88, .88, 0], s: ["run", "out", "run", "run", "start"], b: 1, t: "E2 trips. The battery takes its load at once while E5 starts." },
    pickup:  { e: [.88, 0, .88, .88, .44], s: ["run", "out", "run", "run", "start"], b: .5, t: "E5 is on the bus and takes the load; the battery hands it over." },
    carried: { e: [.88, 0, .88, .88, .88], s: ["run", "out", "run", "run", "run"], b: 0, t: "Four engines carry the load again; E2 is out for service." },
    back:    { e: [.88, .88, .88, .88, 0], s: ["run", "run", "run", "run", "spare"], b: 0, t: "E2 is back on the bus; E5 returns to standby." }
  };
  var SEQ = [["normal", 4800], ["bridge", 2800], ["pickup", 2800], ["carried", 5200], ["back", 3000]];
  function initPower() {
    var ch = d.getElementById("power"); if (!ch) return;
    var engs = $$(".eng", ch), labs = $$("[data-el]", ch), bat = $(".bx", ch), st = $("[data-hd-status]", ch);
    function show(name) {
      var P = PH[name];
      engs.forEach(function (g, i) {
        g.setAttribute("data-s", P.s[i]);
        $(".bar", g).style.setProperty("--l", P.e[i]);
        var lb = labs[i]; if (!lb) return;
        $("[data-pct]", lb).textContent = P.s[i] === "out" ? "out" : P.s[i] === "start" && !P.e[i] ? "starting" : Math.round(P.e[i] * 100) + "%";
        lb.classList.toggle("out", P.s[i] === "out");
      });
      bat.style.setProperty("--l", P.b);
      st.textContent = P.t;
    }
    var pre = q.get("phase");
    if (STILL || RM) { show(PH[pre] ? pre : "pickup"); return; }
    if (PH[pre]) { show(pre); return; }
    var i = 0, timer = 0, lit = false, vis = false;
    function step() { show(SEQ[i][0]); timer = setTimeout(function () { i = (i + 1) % SEQ.length; step(); }, SEQ[i][1]); }
    function upd() { clearTimeout(timer); if (lit && vis) step(); else { i = 0; show("normal"); } }
    ch.addEventListener("hd:lit", function (e) { lit = e.detail; upd(); });
    watch($(".hD-scene", ch), function (v) { vis = v; upd(); });
    show("normal");
  }

  /* ---------- the "More" sheets ---------- */
  var lastFocus = null;
  function openSheet(id, tabId) {
    var dlg = d.getElementById(id); if (!dlg || !dlg.showModal) return;
    lastFocus = d.activeElement;
    if (!dlg.open) dlg.showModal();
    d.documentElement.classList.add("hD-lock");
    // re-select every tab list in the sheet so the gliding ink is placed now that the sheet has a size
    if (window.V3) $$("[data-v3-tabs]", dlg).forEach(function (r) { var t = $('[role="tab"][aria-selected="true"]', r); if (t) V3.select(t.id); });
    if (tabId && window.V3) V3.select(tabId);
    // fetch this sheet's drawings now, so other tabs open with theirs ready
    var A = window.ACD; if (A && A.load) $$("figure[data-h4-acd]", dlg).forEach(function (f) { A.load(f.getAttribute("data-h4-acd")).catch(function () {}); });
    setTimeout(mountPics, 40);
  }
  function initSheets() {
    $$("[data-hd-open]").forEach(function (b) { b.addEventListener("click", function () { openSheet(b.getAttribute("data-hd-open")); }); });
    $$(".hD-sheet").forEach(function (dlg) {
      $$("[data-hd-close]", dlg).forEach(function (x) { x.addEventListener("click", function () { dlg.close(); }); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });   // the backdrop
      dlg.addEventListener("close", function () { d.documentElement.classList.remove("hD-lock"); if (lastFocus && lastFocus.focus) lastFocus.focus(); });
    });
    var s = q.get("sheet"); if (s) openSheet("sh-" + s, (q.get("tab") || "").split(",")[0] || null);
  }
  var thread = null;
  function openHash() {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var t = d.getElementById(id); if (!t) return;
    var dlg = t.closest(".hD-sheet");
    if (!dlg) { if (thread) setTimeout(thread.jump, 60); return; }
    // a detail in a sheet: put its chapter behind the sheet, then open the sheet on the right tab
    var ch = dlg.closest(".hD-ch");
    if (ch && !dlg.open) { try { ch.scrollIntoView({ block: "start", behavior: "instant" }); } catch (e) { ch.scrollIntoView(true); } if (thread) thread.jump(); }
    var pane = t.closest('[role="tabpanel"]');
    openSheet(dlg.id, pane ? "t-" + pane.id : null);
  }
  /* theme switch: no transitions for two frames, so every colour flips at once */
  function themeSwap() {
    var r = d.documentElement; r.classList.add("hD-swap");
    requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.remove("hD-swap"); }); });
  }

  /* ---------- small ACD drawings in the sheets (round 1) ---------- */
  function lenOf(pts) { var L = 0; for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
  function route(g, pts, opt) {
    opt = opt || {};
    var p = pts.map(function (x) { return r1(x[0]) + "," + r1(x[1]); }).join(" ");
    var base = sv("polyline", { points: p, "class": "h4-rt" }, g), out = [base];
    var L = lenOf(pts), v = opt.v || 42, per = opt.per || 50, dur = Math.max(2.4, (L / v) * (per / 100));
    [["tl", 16], ["md", 6], ["hd", 1.6]].forEach(function (b, i) {
      var e = sv("polyline", { points: p, "class": "h4-bm " + b[0], pathLength: "100" }, g);
      e.style.setProperty("--per", per); e.style.setProperty("--o", i === 2 ? 0 : b[1]);
      e.style.strokeDasharray = b[1] + " " + (per - b[1]);
      e.style.animationDuration = dur.toFixed(2) + "s";
      e.style.animationDelay = (-(opt.phase || 0) * dur).toFixed(2) + "s";
      out.push(e);
    });
    return out;
  }
  function mountPic(fig) {
    var key = fig.getAttribute("data-h4-acd"), A = window.ACD; if (!A || fig.__h4) return;
    var box = fig.querySelector(".h4-pic-box");
    if (!A[key] || !A[key].body) {
      // not loaded yet: hold the space with an empty drawing of the same shape, then load it once
      if (!box) {
        var ar = (A.ar && A.ar[key]) || 1.6;
        box = d.createElement("div"); box.className = "h4-pic-box";
        box.innerHTML = '<svg class="acd h4-acd" viewBox="0 0 ' + Math.round(ar * 1000) + ' 1000" aria-hidden="true" focusable="false"></svg>';
        fig.insertBefore(box, fig.firstChild);
      }
      if (A.load && !fig.__h4w) { fig.__h4w = 1; A.load(key).then(function () { mountPic(fig); }, function () { fig.__h4w = 0; }); }
      return;
    }
    fig.__h4 = 1;
    var D = A[key];
    if (!box) { box = d.createElement("div"); box.className = "h4-pic-box"; fig.insertBefore(box, fig.firstChild); }
    box.innerHTML = A.svg(key, { cls: "acd h4-acd" });
    var svg = box.querySelector("svg"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    var fl = (fig.getAttribute("data-flows") || "").split(",").filter(Boolean);
    if (fl.length) { var g = sv("g", { "class": "h4-flows" }, svg); fl.forEach(function (r, i) { if (D.routes && D.routes[r]) route(g, D.routes[r], { phase: i * .3, v: 50 }).forEach(function (e) { e.classList.add("on"); }); }); }
    svg.style.setProperty("--u", (D.w / Math.max(1, fig.getBoundingClientRect().width || 600)).toFixed(4));
  }
  function mountPics() { $$(".hD-sheet[open] figure[data-h4-acd]").forEach(function (f) { if (f.offsetParent !== null) { mountPic(f); watch(f); } }); }

  /* =========== the sheet widgets, ported unchanged from round 1 (v4r1 hiw-A.js) =========== */
  /* ---------- 02 the N+1 drill ---------- */
  function initDrill() {
    var box = $("[data-hA-n1]"); if (!box) return;
    var gens = {}; $$(".hA-gens li", box).forEach(function (g) { gens[g.getAttribute("data-g")] = g; });
    var btn = $("[data-n1-go]", box), lbl = $("[data-n1-label]", box), log = $("[data-n1-log]", box);
    var runEl = $("[data-n1-run]", box), batEl = $("[data-n1-bat]", box), steps = $$(".hA-n1-steps li", box);
    function g(k, s, label, kw) {
      var e = gens[k]; e.setAttribute("data-s", s); $("[data-gs]", e).textContent = label;
      $(".hA-bar > i", e).style.setProperty("--l", Math.max(0, Math.min(1, kw / 400)).toFixed(3));
      $("[data-gk]", e).textContent = Math.round(kw) + " kW" + (kw > 0 && k !== "b" ? " · " + Math.round(kw / 4) + "%" : "");
    }
    function show(ph) {
      box.setAttribute("data-phase", ph);
      g("1", "run", "Running", 350); g("3", "run", "Running", 350); g("4", "run", "Running", 350);
      if (ph === "normal") { g("2", "run", "Running", 350); g("5", "spare", "Spare", 0); g("b", "idle", "Swings", 0); }
      else if (ph === "bridge") { g("2", "out", "Tripped", 0); g("5", "start", "Starting", 0); g("b", "bridge", "Bridging", 350); }
      else if (ph === "pickup") { g("2", "out", "Tripped", 0); g("5", "start", "Taking load", 175); g("b", "bridge", "Bridging", 175); }
      else { g("2", "out", "Out", 0); g("5", "run", "Running", 350); g("b", "idle", "Swings", 0); }
      runEl.textContent = ph === "bridge" ? "3 × 400 kW" : ph === "pickup" ? "3 + spare" : "4 × 400 kW";
      batEl.textContent = (ph === "bridge" ? 350 : ph === "pickup" ? 175 : 0) + " kW";
      steps.forEach(function (s) { s.classList.toggle("on", s.getAttribute("data-p") === ph); });
      var on = steps.filter(function (s) { return s.classList.contains("on"); })[0];
      if (log && on) log.textContent = on.textContent.replace(/^\d/, "");
    }
    var timers = [];
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function run() {
      clear(); btn.setAttribute("aria-pressed", "true"); lbl.textContent = "Reset: put E2 back";
      if (RM) { show("done"); return; }
      show("bridge"); timers.push(setTimeout(function () { show("pickup"); }, 2200), setTimeout(function () { show("done"); }, 3800));
    }
    function reset() { clear(); btn.setAttribute("aria-pressed", "false"); lbl.textContent = "Take one engine out"; show("normal"); }
    btn.addEventListener("click", function () { if (btn.getAttribute("aria-pressed") === "true") reset(); else run(); });
    var pre = q.get("n1");
    if (pre && /^(bridge|pickup|done)$/.test(pre)) { show(pre); btn.setAttribute("aria-pressed", "true"); lbl.textContent = "Reset: put E2 back"; } else show("normal");
  }

  /* ---------- 03 build type by size (log scale 1-200 MW IT) ---------- */
  function initSize() {
    var box = $("[data-hA-size]"); if (!box) return;
    var r = $("input", box), out = $("[data-sz-out]", box), cur = $("[data-sz-cursor]", box), lanes = {};
    $$(".hA-lane", box).forEach(function (l) { lanes[l.getAttribute("data-z")] = l; });
    function f(sel, v) { var e = $('[data-sz="' + sel + '"]', box); if (e) e.textContent = v; }
    function fmt(x) { return x < 10 ? (Math.round(x * 10) / 10).toString() : Math.round(x).toString(); }
    function upd() {
      var v = +r.value, it = +fmt(Math.pow(200, v / 1000)), site = it * 1.2 / 0.85, mods = Math.ceil(it);
      cur.style.left = (v / 10).toFixed(2) + "%"; out.textContent = fmt(it) + " MW IT";
      r.setAttribute("aria-valuetext", fmt(it) + " MW of IT");
      var route, build;
      if (site <= 10) route = "Stands alone on modules, or joins a regional cluster";
      else if (it < 20) route = "Stands alone on modules, or can join a cluster";
      else if (it < 50) route = "20-50 MW IT: compare modules and a prefab building";
      else route = "A prefab modular building with large halls";
      if (it >= 10) route += "; or convert a powered building, where one fits";
      if (it >= 50) build = "halls of about 10 to 25 MW";
      else if (it >= 20) build = mods + " modules, or a building";
      else build = mods + (mods > 1 ? " modules" : " module");
      f("route", route); f("it", fmt(it) + " MW"); f("build", build);
      f("racks", Math.max(1, Math.floor(it * 1000 / 130)).toLocaleString("en-US"));
      f("land", "about " + Math.round(5 + 1.2 * site) + " acres");
      lanes.cluster.classList.toggle("on", site <= 10); lanes.modules.classList.toggle("on", it < 50);
      lanes.building.classList.toggle("on", it >= 20); lanes.convert.classList.toggle("on", it >= 10);
    }
    r.addEventListener("input", upd); upd();
  }

  /* ---------- 05 the grid wait, month by month ---------- */
  var MAX = 72, ORDER = 4, LAND = 14, RFS = [16, 20], AGREE = 36, OPER = 60;
  var STAGES = [{ t: "Request and queue position", a: 0, b: 9 }, { t: "Feasibility study", a: 9, b: 18 }, { t: "System impact study", a: 18, b: 27 }, { t: "Facilities study", a: 27, b: 36 }];
  var SITEL = [
    { g: "ap", t: "Air permit for the engines", d: "3-8 mo typical; 1-2 to 12+ by state", s: 0, a: 3, b: 8 },
    { g: "ap", t: "Local land use", d: "about 4-6 mo, planning and council hearings", s: 0, a: 4, b: 6 },
    { g: "ap", t: "Sediment and stormwater plan", d: "6-10 wks", s: 0, a: 1.4, b: 2.3 },
    { g: "ap", t: "Battery fire-code review", d: "4-8 wks, NFPA 855", s: 0, a: 0.9, b: 1.8 },
    { g: "ap", t: "Gas lab work", d: "6-10 wks, 3 sample sets", s: 0, a: 1.4, b: 2.3 },
    { g: "ap", t: "Tenant letter of intent", d: "about 2-4 mo, in parallel", s: 0, a: 2, b: 4 },
    { g: "eq", t: "Factory-built modules", d: "7-14 mo; sets the date when switchgear is reused", s: 4, a: 11, b: 18, key: true },
    { g: "eq", t: "Engines, used and inspected", d: "used: weeks; new: 39-44 wks", s: 4, a: 4.5, b: 5.2, ghost: [13, 14.1] },
    { g: "eq", t: "Switchgear, reused + retrofit", d: "8-12 wks; new gear 52-84+ wks", s: 4, a: 5.8, b: 6.8 },
    { g: "eq", t: "Transformer, where needed", d: "12-30 wks", s: 4, a: 6.8, b: 10.9 },
    { g: "eq", t: "Utility battery", d: "ordered about 6 mo before modules land", s: 8, a: 14, b: 14 },
    { g: "eq", t: "Set and commission", d: "8-12 wks once modules land", s: 14, a: 15.8, b: 16.8 }
  ];
  function pc(m) { return (m / MAX * 100).toFixed(3) + "%"; }
  function yrs(m) { var y = Math.floor(m / 12), r = m % 12, s = ""; if (y) s = y + (y > 1 ? " yrs" : " yr"); if (r || !y) s += (s ? " " : "") + r + " mo"; return s; }
  function state(it, m) { var end = Math.max(it.a, it.b); if (m < it.s) return 0; if (m >= end) return 3; if (m >= it.a) return 2; return 1; }
  function apDone(m) { return SITEL.filter(function (it) { return it.g === "ap" && state(it, m) === 3; }).length; }
  function gridSay(m) {
    if (m <= AGREE) return "Request, queue position and studies. At the median, the signed interconnection agreement comes only after more than 3 years: <b>over " + (AGREE - m) + " months still to go</b>.";
    if (m <= OPER) return "Past the 3-year mark: the median project signs its agreement about here. Network upgrades and construction still stand between it and operation, <b>median over 5 years</b> from the request.";
    return "Past the 5-year mark. The median from request to operation is over 5 years, so <b>about half</b> of the projects built in 2025 took longer than 5 years.";
  }
  function siteSay(m) {
    if (m < ORDER) return "Approvals run in parallel from week 0 while the tenant letter of intent is agreed. <b>No equipment is ordered before the tenant lease is signed.</b> Approvals typically done: " + apDone(m) + " of 6.";
    if (m < LAND) return "Lease signed and equipment ordered at month 4 on this sample. <b>Modules in the factory: month " + (m - ORDER) + "</b> of a typical 7-14. Approvals typically done: " + apDone(m) + " of 6.";
    if (m < RFS[0]) return "Modules on site (month 14 on this sample). <b>Setting and commissioning: 8-12 weeks.</b> No interconnection queue to wait in.";
    if (m <= RFS[1]) return "<b>Inside the ready-for-service window</b> for a one-module site: about 16-20 months after the site and its energy are signed. Most sites take about 20-29.";
    return "<b>Ready for service</b> since months 16-20 on this one-module sample; most sites take about 20-29. Power made on the site never entered an interconnection queue.";
  }
  function initWait() {
    var box = $("[data-hA-wait]"); if (!box) return;
    var chart = $("[data-w-chart]", box), range = $("[data-w-range]", box), h = [];
    function row(label, sub, inner, cls) { h.push('<div class="hA-wr ' + (cls || "") + '"><span>' + label + (sub ? "<small>" + sub + "</small>" : "") + '</span><div class="hA-wt">' + (inner || "") + "</div></div>"); }
    row("Grid connection", "", "", "gh");
    STAGES.forEach(function (s) { row(s.t, "order only", '<i class="grid" style="left:' + pc(s.a) + ";width:" + pc(s.b - s.a) + '"></i>'); });
    row("Signed agreement", "median, over 3 yrs", '<i class="mk" style="left:' + pc(AGREE) + '"></i><em style="left:' + pc(AGREE) + '">over 3 yrs</em>');
    row("Upgrades and construction", "", '<i class="grid2" style="left:' + pc(AGREE) + ";width:" + pc(OPER - AGREE) + '"></i>');
    row("Operation", "median, over 5 yrs", '<i class="mk" style="left:' + pc(OPER) + '"></i><em style="left:' + pc(OPER) + '">over 5 yrs</em>');
    row("Power on site · approvals from week 0", "", "", "gh");
    SITEL.forEach(function (it, i) {
      if (i === 6) row("Power on site · ordered at the tenant lease", "", "", "gh");
      var inner = '<i class="' + (it.key ? "key" : "typ") + '" style="left:' + pc(it.s) + ";width:" + pc(Math.max(.35, it.a - it.s)) + '"></i>';
      if (it.b > it.a) inner += '<i class="rng" style="left:' + pc(it.a) + ";width:" + pc(it.b - it.a) + '"></i>';
      if (it.ghost) inner += '<i class="ghost" style="left:' + pc(it.ghost[0]) + ";width:" + pc(it.ghost[1] - it.ghost[0]) + '"></i>';
      inner += '<em style="left:' + pc(Math.max(it.b, it.a, it.ghost ? it.ghost[1] : 0)) + '">' + it.d + "</em>";
      h.push('<div class="hA-wr" data-i="' + i + '"><span>' + it.t + '</span><div class="hA-wt">' + inner + "</div></div>");
    });
    row("Ready for service", "typical, one-module site", '<i class="key" style="left:' + pc(RFS[0]) + ";width:" + pc(RFS[1] - RFS[0]) + '"></i><em style="left:' + pc(RFS[1]) + '">months 16-20; most sites 20-29</em>');
    var ticks = ""; for (var m = 0; m <= MAX; m += 12) ticks += '<span style="left:' + pc(m) + '">' + (m ? (m / 12) + (m === 12 ? " yr" : " yrs") : "Month 0") + "</span>";
    h.push('<div class="hA-wticks">' + ticks + "</div>");
    chart.innerHTML = h.join("") + '<i class="hA-whead" data-w-head></i>';
    var head = $("[data-w-head]", chart), rows = $$(".hA-wr[data-i]", chart), jumps = $$("[data-m]", box);
    function set(m) {
      m = Math.max(0, Math.min(MAX, m)); range.value = m;
      head.style.left = "calc((100% - var(--lab)) * " + (m / MAX).toFixed(4) + ")";
      $("[data-w-out]", box).textContent = "Month " + m; $("[data-w-yr]", box).textContent = yrs(m);
      $$("[data-w-mo]", box).forEach(function (e) { e.textContent = m; });
      $("[data-w-rg]", box).innerHTML = gridSay(m); $("[data-w-rs]", box).innerHTML = siteSay(m);
      rows.forEach(function (r) { r.classList.toggle("done", state(SITEL[+r.getAttribute("data-i")], m) === 3); });
      jumps.forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-m") === m ? "true" : "false"); });
      range.setAttribute("aria-valuetext", "Month " + m + ", " + yrs(m));
    }
    range.addEventListener("input", function () { set(+range.value); });
    jumps.forEach(function (b) { b.addEventListener("click", function () { set(+b.getAttribute("data-m")); }); });
    set(q.has("month") ? +q.get("month") : 18);
  }

  /* ---------- 05 permits tile map (drawer) ---------- */
  var EX = {
    PA: "Every site needs an individual DEP plan approval for 24/7 prime-power engines: about 6-8 months from a complete application at 7 MW. State law gives a building owner supplying its occupants a clear behind-the-meter path.",
    AB: "A plant over 1 MW needs an AUC power plant approval plus an EPEA approval: about 6-9 months in all at 7 MW. Power made and used on the same property by its owner or tenant is exempt from the utility act.",
    TX: "Utility law excludes power furnished to tenants as an incident of tenancy, and counties cannot zone. Noise is designed to about 50-55 dBA at the nearest home at night."
  };
  function initMap() {
    var box = $("[data-hA-map]"); if (!box) return;
    var tiles = $$(".hA-tile", box), chips = $$("[data-ex-go]", box);
    function sel(st) {
      var t = tiles.filter(function (x) { return x.getAttribute("data-st") === st; })[0]; if (!t) return;
      var ca = t.classList.contains("ca"), n = t.getAttribute("data-n");
      tiles.forEach(function (x) { x.setAttribute("aria-pressed", x === t ? "true" : "false"); });
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-ex-go") === st ? "true" : "false"); });
      $("[data-mr-k]", box).textContent = "Selected · " + st + (ca ? " · Canada" : "") + (EX[st] ? " · worked example" : "");
      $("[data-mr-n]", box).textContent = n;
      $("[data-mr-t]", box).textContent = EX[st] || ("File on hand for " + n + ": the air route for gas engines, landfill-gas rules, " + (ca ? "provincial" : "state") + " data center laws passed or pending, utility rules on self-generation, zoning, noise, water and fire. Ranked on speed and ease for a 1-50 MW hall.");
    }
    tiles.forEach(function (t) { t.addEventListener("click", function () { sel(t.getAttribute("data-st")); }); });
    chips.forEach(function (c) { c.addEventListener("click", function () { sel(c.getAttribute("data-ex-go")); }); });
    sel((q.get("hst") || "PA").toUpperCase());
  }

  /* ---------- 06 cluster nodes ---------- */
  function initCluster() {
    var box = $("[data-hA-cmap]"); if (!box) return;
    var nodes = $$(".hA-cn", box), read = $("[data-hA-cread]");
    function sel(n) {
      nodes.forEach(function (x) { x.setAttribute("aria-pressed", x === n ? "true" : "false"); });
      read.innerHTML = "<b>" + n.getAttribute("data-n") + ".</b> " + n.getAttribute("data-t") + " Sample, for illustration.";
    }
    nodes.forEach(function (n) { n.addEventListener("click", function () { sel(n); }); });
    if (q.has("node")) { var k = nodes[(+q.get("node") || 1) - 1]; if (k) sel(k); }
  }

  /* ---------- 06 does your site fit ---------- */
  function initFit() {
    var box = $("[data-hA-fit]"); if (!box) return;
    var items = $$("[data-fit]", box), out = $("[data-fit-out]", box), n = items.length;
    function upd() {
      var k = items.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; }).length;
      out.textContent = k === n ? "All " + n + " ticked. Send us the basics for a free sizing." : k + " of " + n + " ticked. Rough answers are fine.";
    }
    items.forEach(function (b) { b.addEventListener("click", function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); upd(); }); });
    var pre = +(q.get("fit") || 0); items.forEach(function (b, i) { if (i < pre) b.setAttribute("aria-pressed", "true"); });
    upd();
  }


  /* ---------- teaser: six large marks on one thread, a slow beam crossing it ---------- */
  var MK = {
    energy: '<g class="m"><path d="M28 16 C 28 44 100 34 100 58"/><path d="M64 12 C 64 42 100 38 100 58"/><path d="M100 10 V58"/><path d="M136 12 C 136 42 100 38 100 58"/><path class="dsh" d="M172 16 C 172 44 100 34 100 58"/></g>' +
      '<g class="k fb"><circle cx="28" cy="14" r="5"/><circle cx="64" cy="10" r="5"/><circle cx="100" cy="8" r="5"/><circle cx="136" cy="10" r="5"/></g><circle class="m dsh fb" cx="172" cy="14" r="5"/>' +
      '<circle class="k fb big" cx="100" cy="80" r="23"/><circle class="h" cx="100" cy="80" r="16"/><line class="k" x1="100" y1="80" x2="110" y2="65"/><circle class="k fb" cx="100" cy="80" r="3"/>' +
      '<line class="h" x1="64" y1="114" x2="136" y2="114"/><line class="m" x1="100" y1="103" x2="100" y2="114"/>',
    power: '<line class="k" x1="20" y1="32" x2="180" y2="32"/><line class="k bus" x1="20" y1="128" x2="180" y2="128"/>' +
      [26, 56, 86, 116, 148].map(function (x, i) {
        var sp = i === 4;
        return '<line class="m" x1="' + (x + 13) + '" y1="32" x2="' + (x + 13) + '" y2="44"/><rect class="' + (sp ? "m dsh" : "k") + ' fb" x="' + x + '" y="44" width="26" height="72" rx="2"/>' +
          '<rect class="h" x="' + (x + 9) + '" y="52" width="8" height="56"/>' + (sp ? "" : '<rect class="f" x="' + (x + 9) + '" y="59" width="8" height="49"/>') +
          '<line class="m" x1="' + (x + 13) + '" y1="116" x2="' + (x + 13) + '" y2="128"/>';
      }).join(""),
    hall: '<rect class="m lpb" x="20" y="112" width="160" height="28" rx="14"/><rect class="lpf" x="20" y="112" width="160" height="28" rx="14"/>' +
      '<rect class="k fb" x="20" y="38" width="108" height="66" rx="3"/>' + [30, 52, 74, 96].map(function (x) { return '<rect class="k fb" x="' + x + '" y="52" width="16" height="44"/><line class="m" x1="' + (x + 8) + '" y1="96" x2="' + (x + 8) + '" y2="112"/>'; }).join("") +
      '<line class="h" x1="20" y1="46" x2="128" y2="46"/><rect class="k fb" x="138" y="56" width="42" height="46" rx="2"/><polyline class="m" points="141,60 159,98 177,60"/>' +
      '<rect class="k fb" x="141" y="47" width="10" height="9"/><rect class="k fb" x="154" y="47" width="10" height="9"/><rect class="k fb" x="167" y="47" width="10" height="9"/><line class="m" x1="159" y1="102" x2="159" y2="112"/>',
    rack: '<path class="h" d="M108 62 A40 40 0 0 1 188 62"/><path class="k gf" d="M108 62 A40 40 0 0 1 159.4 23.6"/><path class="m dsh" d="M159.4 23.6 A40 40 0 0 1 186.6 51.6"/>' +
      '<line class="k" x1="148" y1="62" x2="158" y2="30"/><circle class="k fb" cx="148" cy="62" r="4"/>' +
      '<path class="m" d="M86 126 C 120 126 140 120 196 120"/><path class="m" d="M86 126 C 120 126 140 140 196 146"/>' +
      '<rect class="k fb" x="40" y="10" width="46" height="140" rx="2"/><rect class="m" x="46" y="16" width="34" height="10"/>' +
      [32, 44, 56, 68, 80, 92, 104, 116, 128].map(function (y) { return '<line class="h" x1="48" y1="' + y + '" x2="78" y2="' + y + '"/>'; }).join("") +
      '<line class="m" x1="44" y1="28" x2="44" y2="144"/><line class="m" x1="82" y1="28" x2="82" y2="144"/>',
    time: '<rect class="h" x="30" y="40" width="160" height="20"/><rect class="g" x="30" y="40" width="134" height="20"/><rect class="h" x="30" y="100" width="160" height="20"/><rect class="f" x="30" y="100" width="30" height="20"/>' +
      '<line class="k" x1="30" y1="24" x2="30" y2="136"/><line class="k" x1="105" y1="34" x2="105" y2="66"/>',
    deal: '<path class="m" d="M54 64 Q 68 36 82 64"/><path class="m" d="M118 64 Q 132 36 146 64"/><path class="m" d="M146 96 Q 132 124 118 96"/><path class="m" d="M82 96 Q 68 124 54 96"/>' +
      '<circle class="m dsh" cx="100" cy="80" r="31"/><circle class="k fb" cx="36" cy="80" r="21"/><circle class="k fb" cx="100" cy="80" r="21"/><circle class="k fb" cx="164" cy="80" r="21"/>' +
      '<circle class="f" cx="36" cy="80" r="4"/><circle class="f" cx="100" cy="80" r="4"/><circle class="f" cx="164" cy="80" r="4"/>'
  };
  function initTeaser() {
    $$("[data-hdt]").forEach(function (sec) {
      var stage = $(".hDt-stage", sec), svg = $("[data-hdt-thread]", sec), items = $$(".hDt-list li", sec), marks = $$(".hDt-mk", sec);
      marks.forEach(function (m) { m.innerHTML = '<svg viewBox="0 0 200 160" focusable="false" aria-hidden="true">' + (MK[m.getAttribute("data-mk")] || "") + "</svg>"; });
      svg.innerHTML = '<defs><radialGradient id="hDt-halo"><stop offset="0" class="hs0"/><stop offset="1" class="hs1"/></radialGradient>' +
        '<pattern id="hDt-hatch" class="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6"/></pattern></defs>';
      var base = sv("path", { "class": "t-base" }, svg), lit = sv("path", { "class": "t-lit" }, svg), tail = sv("path", { "class": "t-tail" }, svg),
          halo = sv("circle", { "class": "t-halo", r: 30 }, svg), head = sv("circle", { "class": "t-head", r: 3.6 }, svg);
      var line = null, at = [], p = 0, last = 0, raf = 0, vis = false, hold = 0, full = STILL || RM;
      function build() {
        var box = stage.getBoundingClientRect(), C = marks.map(function (m) { var r = m.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
        svg.setAttribute("viewBox", "0 0 " + r1(box.width) + " " + r1(box.height));
        var horiz = C.length > 1 && Math.abs(C[1][1] - C[0][1]) < Math.abs(C[1][0] - C[0][0]);
        var pts = [horiz ? [-box.left, C[0][1]] : [C[0][0], C[0][1] - 70]], k, j;
        at = [];
        C.forEach(function (c) {
          var a = pts[pts.length - 1];
          for (j = 1; j <= 36; j++) {
            var t = j / 36, u = 1 - t, b1, b2;
            if (horiz) { var dx = (c[0] - a[0]) / 2; b1 = [a[0] + dx, a[1]]; b2 = [c[0] - dx, c[1]]; } else { var dy = (c[1] - a[1]) / 2; b1 = [a[0], a[1] + dy]; b2 = [c[0], c[1] - dy]; }
            pts.push([u * u * u * a[0] + 3 * u * u * t * b1[0] + 3 * u * t * t * b2[0] + t * t * t * c[0], u * u * u * a[1] + 3 * u * u * t * b1[1] + 3 * u * t * t * b2[1] + t * t * t * c[1]]);
          }
          at.push(Line(pts).total);
        });
        var lc = C[C.length - 1];
        pts.push(horiz ? [d.documentElement.clientWidth - box.left, lc[1]] : [lc[0], lc[1] + 70]);
        line = Line(pts);
        var dd = line.d(); [base, lit, tail].forEach(function (x) { x.setAttribute("d", dd); });
        draw();
      }
      function draw() {
        if (!line) return;
        var T = line.total + 20, c = full ? line.total : Math.min(p, line.total), tl = Math.min(c, 160);
        lit.style.strokeDasharray = r1(c) + " " + r1(T);
        tail.style.strokeDasharray = r1(tl) + " " + r1(T); tail.style.strokeDashoffset = r1(-(c - tl));
        var pt = line.at(c); head.setAttribute("cx", r1(pt[0])); head.setAttribute("cy", r1(pt[1])); halo.setAttribute("cx", r1(pt[0])); halo.setAttribute("cy", r1(pt[1]));
        var hide = full || c <= 0 || c >= line.total;
        head.style.opacity = halo.style.opacity = tail.style.opacity = hide ? 0 : 1;
        items.forEach(function (li, i) { li.classList.toggle("lit", full || c >= at[i] - 6); });
        sec.classList.toggle("hDt-fade", !full && hold > 0);
      }
      function frame(now) {
        raf = 0; if (!vis) return;
        var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
        if (hold > 0) { hold -= dt; if (hold <= 0) { p = 0; sec.classList.remove("hDt-fade"); } }
        else { p += dt * 88; if (p >= line.total) { p = line.total; hold = 3.2; } }
        draw(); raf = requestAnimationFrame(frame);
      }
      watch(stage, function (v) { vis = v; last = 0; if (v && !full && !raf) raf = requestAnimationFrame(frame); });
      var rt = 0; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 150); });
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(build);
      build();
    });
  }

  function boot() {
    d.documentElement.classList.toggle("hD-rm", RM);
    d.documentElement.classList.toggle("hD-still", STILL);
    var story = $("[data-hd-story]");
    [function initThread() { if (story) thread = Thread(story); }, initPower, initSheets, initDrill, initSize, initWait, initMap, initCluster, initFit, initTeaser]
      .forEach(function (f) { try { f(); } catch (e) { console.error("hiw-D", f.name, e); } });
    $$(".hD-scene").forEach(function (s) { watch(s); });
    d.addEventListener("v3:tab", function () { setTimeout(mountPics, 30); });
    openHash(); addEventListener("hashchange", openHash);
    if ("MutationObserver" in window) new MutationObserver(themeSwap).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.__hDready = true;
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", boot); else boot();
})();
