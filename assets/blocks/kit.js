/* Block kit runtime (job 46): tabs, reveals and line-drawing stages for the home blocks and the How it works page. */
/* v2.js: shared runtime for the v2 blocks (job 23). Plain JS, no libraries.
   - Tabs: any [data-v2-tabs] holding role=tab buttons (aria-controls -> role=tabpanel). Arrow keys, sliding bar.
   - Drawings: [data-acd="key"] gets the line drawing from window.ACD (v2/drawings.js).
     data-callouts='[{"a":"engines","t":"Label","s":"sub line","dx":-80,"dy":-40}]'  (dx/dy in drawing units)
     data-flows='["routeName", ...]' draws animated flow along the drawing's named routes.
   - Stills: ?still on the address shows every reveal in its final state; ?tab=id1,id2 opens those tabs.
   window.V2 exposes mount(el), callouts(el, list), focus(el, anchorName|null) for section scripts. */
(function () {
  "use strict";
  var d = document, NS = "http://www.w3.org/2000/svg";
  var q = new URLSearchParams(location.search);
  var STILL = q.has("still");

  function el(tag, attrs, parent) { var n = d.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function json(s, dflt) { if (!s) return dflt; try { return JSON.parse(s); } catch (e) { console.warn("v2 bad json", s); return dflt; } }

  /* ---------- tabs ---------- */
  function initTabs(root) {
    var list = root.querySelector('[role="tablist"]'); if (!list) return;
    var tabs = [].slice.call(list.querySelectorAll('[role="tab"]'));
    var bar = list.querySelector(".v2-tabbar");
    if (!bar && list.classList.contains("v2-tabs")) { bar = d.createElement("i"); bar.className = "v2-tabbar"; list.appendChild(bar); }
    function place(t) { if (!bar || !t) return; bar.style.setProperty("--x", t.offsetLeft + "px"); bar.style.setProperty("--w", t.offsetWidth - (parseFloat(getComputedStyle(t).paddingRight) || 0) + "px"); }
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1;
        var p = d.getElementById(x.getAttribute("aria-controls")); if (p) { p.hidden = !on; if (on) { p.classList.remove("v2-in"); void p.offsetWidth; p.classList.add("v2-in"); } }
      });
      place(t); if (focus) t.focus();
      root.dispatchEvent(new CustomEvent("v2:tab", { detail: { tab: t, id: t.id, index: tabs.indexOf(t) }, bubbles: true }));
      relayout(root);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, j = k === "ArrowRight" || k === "ArrowDown" ? i + 1 : k === "ArrowLeft" || k === "ArrowUp" ? i - 1 : k === "Home" ? 0 : k === "End" ? tabs.length - 1 : null;
        if (j == null) return; e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
    var cur = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
    root._v2select = select; select(cur);
    window.addEventListener("resize", function () { place(tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0]); });
  }

  /* ---------- drawings, callouts, flows ---------- */
  function mount(stage) {
    var key = stage.getAttribute("data-acd"), A = window.ACD;
    if (A && !A[key] && A.load) {
      // load on demand: a closed tab waits until it opens, an open one until it comes near the viewport
      if (stage.__acdWait || stage.closest("[hidden]")) return;
      if (!stage.__acdNear && "IntersectionObserver" in window) {
        if (!stage.__acdIO) {
          stage.__acdIO = new IntersectionObserver(function (es) {
            if (!es.some(function (x) { return x.isIntersecting; })) return;
            stage.__acdIO.disconnect(); stage.__acdIO = null; stage.__acdNear = 1; mount(stage);
          }, { rootMargin: "900px 0px" });
          stage.__acdIO.observe(stage);
        }
        return;
      }
      stage.__acdWait = 1;
      A.load(key).then(function () { stage.__acdWait = 0; mount(stage); stage.dispatchEvent(new CustomEvent("acd:mounted", { bubbles: true })); },
        function () { stage.__acdWait = 0; stage.setAttribute("data-acd-missing", key); stage.dispatchEvent(new CustomEvent("acd:failed", { bubbles: true })); });
      return;
    }
    if (!A || !A[key]) { stage.setAttribute("data-acd-missing", key); return; }
    var D = A[key];
    var cls = "acd" + (stage.getAttribute("data-lod") === "s" ? " lod-s" : "");
    stage.innerHTML = A.svg ? A.svg(key, { cls: cls }) : '<svg class="' + cls + '" viewBox="0 0 ' + D.w + " " + D.h + '"><g>' + D.body + "</g></svg>";
    var svg = stage.querySelector("svg"); svg.setAttribute("role", "img");
    if (stage.getAttribute("aria-label")) svg.setAttribute("aria-label", stage.getAttribute("aria-label"));
    stage._D = D; stage._svg = svg;
    var ov = d.createElement("div"); ov.className = "v2-ov"; stage.appendChild(ov); stage._ov = ov;
    flows(stage, json(stage.getAttribute("data-flows"), []));
    callouts(stage, json(stage.getAttribute("data-callouts"), []));
  }
  function pt(D, a) { if (Array.isArray(a)) return a; return D.anchors && D.anchors[a]; }
  function flows(stage, names) {
    var D = stage._D, svg = stage._svg; if (!D || !svg) return;
    var g = svg.querySelector("g.v2-flows"); if (g) g.remove();
    g = el("g", { "class": "v2-flows" }, svg);
    names.forEach(function (n) {
      var spec = typeof n === "string" ? { r: n } : n, r = D.routes && D.routes[spec.r]; if (!r || r.length < 2) return;
      var pts = r.map(function (p) { return p[0] + "," + p[1]; }).join(" ");
      el("polyline", { points: pts, "class": "v2-path" }, g);
      el("polyline", { points: pts, "class": "v2-flow" + (spec.slow ? " slow" : "") + (spec.rev ? " rev" : ""), "data-route": spec.r }, g);
    });
  }
  function callouts(stage, list) {
    var D = stage._D, svg = stage._svg, ov = stage._ov; if (!D || !svg) return;
    var g = svg.querySelector("g.v2-leads"); if (g) g.remove();
    g = el("g", { "class": "v2-leads" }, svg); ov.innerHTML = "";
    stage._co = [];
    list.forEach(function (c, i) {
      var p = pt(D, c.a); if (!p) { console.warn("v2: no anchor", c.a, "in", stage.getAttribute("data-acd")); return; }
      var dx = c.dx == null ? 0 : c.dx, dy = c.dy == null ? -60 : c.dy, x = p[0] + dx, y = p[1] + dy;
      var mid = Math.abs(dy) > Math.abs(dx) ? [p[0], y] : [x, p[1]];
      var line = el("polyline", { points: p.join(",") + " " + mid.join(",") + " " + x + "," + y, "class": "v2-lead" }, g);
      el("circle", { cx: p[0], cy: p[1], r: 3.2, "class": "v2-dot" }, g);
      if (c.ping) el("circle", { cx: p[0], cy: p[1], r: 6, "class": "v2-ring" }, g);
      var pill = d.createElement(c.href ? "a" : "span"); pill.className = "v2-co"; if (c.href) pill.href = c.href;
      pill.style.left = (x / D.w * 100) + "%"; pill.style.top = (y / D.h * 100) + "%";
      pill.innerHTML = (c.n ? '<b>' + c.n + '</b> ' : "") + c.t + (c.s ? "<small>" + c.s + "</small>" : "");
      pill.setAttribute("data-a", typeof c.a === "string" ? c.a : "pt" + i);
      ov.appendChild(pill); stage._co.push({ pill: pill, line: line, a: c.a });
    });
  }
  function focus(stage, name) {
    (stage._co || []).forEach(function (c) {
      var on = name != null && c.a === name; c.pill.classList.toggle("is-on", on); c.pill.classList.toggle("dim", name != null && !on);
      c.line.style.opacity = name == null ? "" : on ? "1" : ".15";
    });
  }
  function relayout(root) { /* pills are in % so nothing to do; hook kept for sections that need it */ }

  function boot() {
    [].slice.call(d.querySelectorAll("[data-acd]")).forEach(mount);
    [].slice.call(d.querySelectorAll("[data-v2-tabs]")).forEach(initTabs);
    if (STILL) [].slice.call(d.querySelectorAll(".reveal, .draw")).forEach(function (n) { n.classList.add("in"); });
    var want = (q.get("tab") || "").split(",").filter(Boolean);
    want.forEach(function (id) { var t = d.getElementById(id); if (t) t.click(); });
    // sticky table of contents: mark the section in view
    var toc = d.querySelector(".v2-toc");
    if (toc && "IntersectionObserver" in window) {
      var links = [].slice.call(toc.querySelectorAll("a[href^='#']"));
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); }); }); }, { rootMargin: "-45% 0px -50% 0px" });
      links.forEach(function (a) { var s = d.getElementById(a.getAttribute("href").slice(1)); if (s) io.observe(s); });
    }
    d.documentElement.classList.add("v2-ready");
    window.__ready = true;
    d.dispatchEvent(new CustomEvent("v2:ready"));
  }
  window.V2 = { mount: mount, callouts: callouts, flows: flows, focus: focus, json: json, still: STILL };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", boot); else boot();
})();

/* v3.js: shared runtime for the v3 blocks (job 30). Plain JS, no libraries.
   Tabs:   any [data-v3-tabs] root holding one [role=tablist] of [role=tab] buttons (aria-controls -> [role=tabpanel]).
           Arrow keys, Home/End, a gliding underline (.v3-ink is added to .v3-tabs lists).
   Pager:  if the root also holds a [data-v3-pager] strip, the panels are its .v3-page children: a tab click scrolls the strip,
           swiping/scrolling the strip moves the selected tab, and [data-v3-prev]/[data-v3-next] buttons step through it.
   Stills: ?still shows every reveal settled; ?tab=id1,id2 selects those tabs (by tab button id).
   Events: the root dispatches "v3:tab" {detail:{id,index,tab}} on every change.
   Reveal: .v3-rise gets .in when it scrolls into view. */
(function () {
  "use strict";
  var d = document, q = new URLSearchParams(location.search), STILL = q.has("still");
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initTabs(root) {
    var list = root.querySelector('[role="tablist"]'); if (!list || list.__v3) return; list.__v3 = 1;
    var tabs = [].slice.call(list.querySelectorAll('[role="tab"]'));
    var pager = root.querySelector("[data-v3-pager]");
    var prev = root.querySelector("[data-v3-prev]"), next = root.querySelector("[data-v3-next]");
    var ink = null;
    if (list.classList.contains("v3-tabs")) { ink = d.createElement("i"); ink.className = "v3-ink"; ink.setAttribute("aria-hidden", "true"); list.appendChild(ink); }
    var cur = 0, lock = 0;
    function place(t) {
      if (!ink || !t) return;
      var pr = parseFloat(getComputedStyle(t).paddingRight) || 0;
      ink.style.setProperty("--x", t.offsetLeft + "px"); ink.style.setProperty("--w", (t.offsetWidth - pr) + "px");
    }
    function panelOf(t) { return d.getElementById(t.getAttribute("aria-controls")); }
    function select(i, opts) {
      opts = opts || {}; i = Math.max(0, Math.min(tabs.length - 1, i)); cur = i;
      tabs.forEach(function (x, j) {
        var on = j === i; x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1;
        var p = panelOf(x);
        if (p && !pager) { p.hidden = !on; if (on && !opts.quiet) { p.classList.remove("v3-in"); void p.offsetWidth; p.classList.add("v3-in"); } }
        if (p && pager) { p.setAttribute("aria-hidden", on ? "false" : "true"); if ("inert" in p) p.inert = !on; }
      });
      var t = tabs[i]; place(t);
      if (t.scrollIntoView && list.scrollWidth > list.clientWidth) { var l = t.offsetLeft - 24; list.scrollTo({ left: l, behavior: opts.instant ? "auto" : "smooth" }); }
      if (pager && !opts.fromScroll) {
        var p = panelOf(t); if (p) { lock = Date.now(); pager.scrollTo({ left: p.offsetLeft - pager.offsetLeft, behavior: (opts.instant || REDUCED || STILL) ? "auto" : "smooth" }); }
      }
      if (prev) prev.disabled = i === 0; if (next) next.disabled = i === tabs.length - 1;
      if (opts.focus) t.focus();
      root.dispatchEvent(new CustomEvent("v3:tab", { detail: { tab: t, id: t.id, index: i }, bubbles: true }));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, j = k === "ArrowRight" ? i + 1 : k === "ArrowLeft" ? i - 1 : k === "Home" ? 0 : k === "End" ? tabs.length - 1 : null;
        if (j == null) return; e.preventDefault(); select((j + tabs.length) % tabs.length, { focus: true });
      });
    });
    if (prev) prev.addEventListener("click", function () { select(cur - 1); });
    if (next) next.addEventListener("click", function () { select(cur + 1); });
    if (pager) {
      var raf = 0;
      pager.addEventListener("scroll", function () {
        if (Date.now() - lock < 700) return;
        cancelAnimationFrame(raf); raf = requestAnimationFrame(function () {
          var i = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth));
          if (i !== cur) select(i, { fromScroll: true });
        });
      }, { passive: true });
      window.addEventListener("resize", function () { var p = panelOf(tabs[cur]); if (p) pager.scrollLeft = p.offsetLeft - pager.offsetLeft; });
    }
    var start = tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; });
    select(start < 0 ? 0 : start, { quiet: true, instant: true });
    window.addEventListener("resize", function () { place(tabs[cur]); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { place(tabs[cur]); });
    root.__v3select = function (id) { var j = tabs.findIndex(function (t) { return t.id === id; }); if (j >= 0) select(j, { instant: true }); };
  }

  function initReveal() {
    var els = [].slice.call(d.querySelectorAll(".v3 .v3-rise"));
    if (STILL || REDUCED || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e, i) { e.style.transitionDelay = (Math.min(i % 4, 3) * 0.08) + "s"; io.observe(e); });
  }

  function boot() {
    [].slice.call(d.querySelectorAll("[data-v3-tabs]")).forEach(initTabs);
    var want = (q.get("tab") || "").split(",").filter(Boolean);
    want.forEach(function (id) {
      var t = d.getElementById(id); if (!t) return;
      var root = t.closest("[data-v3-tabs]"); if (root && root.__v3select) root.__v3select(id);
    });
    initReveal();
    if (STILL) d.querySelectorAll("details[data-still-open]").forEach(function (x) { x.open = true; });
  }
  window.V3 = { initTabs: initTabs, select: function (id) { var t = d.getElementById(id); var r = t && t.closest("[data-v3-tabs]"); if (r && r.__v3select) r.__v3select(id); } };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", boot); else boot();
})();
