/* Partner a site (#partner, option A "Scene tabs"). One line drawing per energy type, loaded on its own (ACD.load via kit.js).
   - Space for each drawing is reserved from ACD.ar[key] before it arrives, so nothing shifts when it lands.
   - When a drawing lands (acd:mounted), its callouts are set: phone shows only the ones marked for phone.
   - Opening a tab whose drawing is not in yet mounts it; a drawing that fails to load hides its figure. */
(function () {
  "use strict";
  if (window.__spInit) return; window.__spInit = true;
  var d = document;
  var phoneMq = window.matchMedia("(max-width: 640px)");

  function json(s) { try { return JSON.parse(s || "[]"); } catch (e) { return []; } }
  function stages() { return [].slice.call(d.querySelectorAll(".sp-a .sp-stage")); }
  function figOf(st) { return st.closest(".sp-fig"); }

  function shape(st, ar) {
    if (!ar) return;
    st.style.setProperty("--ar", ar.toFixed(4));
    var fig = figOf(st); if (fig) fig.classList.toggle("is-wide", ar > 1.6);
  }
  function setCallouts(st) {
    if (!st._D || !window.V2) return;
    window.V2.callouts(st, json(st.getAttribute(phoneMq.matches ? "data-callouts-phone" : "data-callouts")));
  }
  function ready(st) {
    var fig = figOf(st); if (fig) fig.classList.remove("is-missing");
    if (st._D) shape(st, st._D.w / st._D.h);
    setCallouts(st);
  }
  function missing(st) { var fig = figOf(st); if (fig) fig.classList.add("is-missing"); }

  // load (or retry) one stage's drawing; kit.js mounts it and fires acd:mounted
  function want(st) {
    if (st._D) return;
    var A = window.ACD, key = st.getAttribute("data-acd");
    if (!A || !A.load || !key || !(key in (A.ar || {}))) { missing(st); return; }
    if (st.hasAttribute("data-acd-missing")) { st.removeAttribute("data-acd-missing"); st.__acdWait = 0; }
    if (!st.__acdWait && window.V2) { window.V2.mount(st); if (st._D) ready(st); }   // kit.js loads it once the tab is open and near the viewport
  }
  d.addEventListener("acd:failed", function (e) { var st = e.target; if (st && st.matches && st.matches(".sp-a .sp-stage") && !st._D) missing(st); });

  function init() {
    var A = window.ACD || {};
    stages().forEach(function (st) {
      shape(st, A.ar && A.ar[st.getAttribute("data-acd")]);
      if (st._D) ready(st); else want(st);
    });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { window.dispatchEvent(new Event("resize")); }); // re-place the tab underline
    var onMq = function () { stages().forEach(setCallouts); };
    if (phoneMq.addEventListener) phoneMq.addEventListener("change", onMq); else if (phoneMq.addListener) phoneMq.addListener(onMq);
  }

  d.addEventListener("acd:mounted", function (e) {
    var st = e.target; if (st && st.matches && st.matches(".sp-a .sp-stage")) ready(st);
  });
  d.addEventListener("v2:tab", function (e) {
    var root = e.target.closest && e.target.closest(".sp-a"), t = e.detail && e.detail.tab; if (!root || !t) return;
    var panel = d.getElementById(t.getAttribute("aria-controls")), st = panel && panel.querySelector(".sp-stage");
    if (st) want(st); // a figure that failed stays hidden unless this retry lands
  });

  // theme flip: drop transitions for two frames so every colour changes at once
  var sec = d.getElementById("partner");
  if (sec && window.MutationObserver) new MutationObserver(function () {
    sec.classList.add("sp-theming");
    requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.remove("sp-theming"); }); });
  }).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // kit.js usually boots before this file runs, so v2:ready may already have fired
  if (d.documentElement.classList.contains("v2-ready")) init(); else d.addEventListener("v2:ready", init);
})();
