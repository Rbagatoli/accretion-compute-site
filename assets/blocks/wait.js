/* Home block 03 "The grid wait vs power on site" (section id "wait"), round 3.
   Both options run one shared month clock m (0 to 72) so the grid and on-site visuals grow at the same speed:
   the on-site side finishes at month 29 and shows "ready for service" while the grid side keeps going to 60
   (median over 5 years), then fades on into the half that takes longer.
   A (.wt): bar widths follow the CSS variable --m. B (.wq): one square per month lights as m passes it.
   ?still and prefers-reduced-motion show the end state. ?wm=N freezes the clock at month N (for checks). */
(function () {
  "use strict";
  if (window.__secWait) return; window.__secWait = true;
  var d = document, Q = new URLSearchParams(location.search), STILL = Q.has("still");
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var MAX = 72, SITE_FROM = 20, SITE_END = 29, GRID_END = 60, MS_PER_MONTH = 72; // about 5 s for the full 6 years
  var FREEZE = Q.has("wm") ? Math.max(0, Math.min(MAX, +Q.get("wm") || 0)) : null;

  function onReveal(node, fn) {
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: 0.35 });
    io.observe(node);
  }
  // one linear clock: equal months take equal time on both sides
  function run(root, set) {
    if (FREEZE != null) { set(FREEZE); return; }
    if (STILL || RM) { set(MAX); return; }
    set(0);
    onReveal(root, function () {
      var t0 = null; root.classList.add("run");
      function f(t) {
        if (t0 == null) t0 = t;
        var m = Math.min(MAX, (t - t0) / MS_PER_MONTH);
        set(m);
        if (m < MAX) requestAnimationFrame(f); else root.classList.remove("run");
      }
      setTimeout(function () { requestAnimationFrame(f); }, 350);
    });
  }
  function flags(root, m) {
    root.classList.toggle("s-done", m >= SITE_END);
    root.classList.toggle("g-done", m >= GRID_END);
  }

  /* ---------- A: two bars ---------- */
  function initA(sec) {
    var chart = sec.querySelector("[data-wt]"); if (!chart) return;
    var ph = d.createElement("span"); ph.className = "wt-ph"; chart.appendChild(ph);
    run(chart, function (m) { chart.style.setProperty("--m", m.toFixed(2)); flags(chart, m); });
  }

  /* ---------- B: months as squares ---------- */
  function initB(sec) {
    var root = sec.querySelector("[data-wq]"); if (!root) return;
    var cells = [];
    [].forEach.call(root.querySelectorAll(".wq-sq"), function (box) {
      var grid = box.dataset.kind === "grid", frag = d.createDocumentFragment();
      for (var k = 1; k <= MAX; k++) {
        var i = d.createElement("i"), cls, f = 0;
        if (grid) { if (k <= GRID_END) cls = "g"; else { cls = "gt"; f = k - GRID_END; } }
        else if (k <= SITE_FROM) cls = "s";
        else if (k <= SITE_END) { cls = "r"; f = k - SITE_FROM; }
        else cls = "e";
        i.className = cls; if (f) i.style.setProperty("--f", f);
        frag.appendChild(i);
        if (cls !== "e") cells.push({ n: i, k: k });
      }
      box.insertBefore(frag, box.firstChild);
    });
    var last = -1;
    run(root, function (m) {
      var mm = Math.floor(m + 1e-6); if (mm === last) return; last = mm;
      cells.forEach(function (c) { c.n.classList.toggle("on", c.k <= mm); });
      flags(root, mm);
    });
  }

  // theme flip: drop transitions for two frames so every colour changes at once
  function watchTheme(sec) {
    if (!window.MutationObserver) return;
    new MutationObserver(function () {
      sec.classList.add("wt-theming");
      requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.remove("wt-theming"); }); });
    }).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function boot() {
    [].forEach.call(d.querySelectorAll("section.wait"), watchTheme);
    [].forEach.call(d.querySelectorAll('section.wait[data-wait="A"]'), initA);
    [].forEach.call(d.querySelectorAll('section.wait[data-wait="B"]'), initB);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", boot); else boot();
})();
