/* Line drawings (window.ACD), loaded one at a time when a block needs them (job 46). Generated from the drawing set; do not edit by hand.
   ACD.load(key) -> Promise; ACD.svg(key, {cls}); ACD.ar[key] = width / height (for reserving space before a drawing arrives). */
(function () {
  var A = window.ACD = window.ACD || {}, base = (document.currentScript && document.currentScript.src || "").replace(/acd\.js(\?.*)?$/, "acd/"), wait = {};
  var V = {"oilfield":"","landfill-site":"","hydro":"","windsolar":"","grid":"","site-4":"","campus":"","plant":"","fiberhut":"","tray":""};
  A.ar = {"oilfield":2.9529,"landfill-site":2.2658,"hydro":1.9845,"windsolar":1.3393,"grid":1.0789,"site-4":3.0141,"campus":3.3773,"plant":1.99,"fiberhut":1.2363,"tray":2.7185};
  A.load = function (key) {
    if (A[key] && typeof A[key] === "object" && A[key].body) return Promise.resolve(A[key]);
    if (wait[key]) return wait[key];
    return (wait[key] = new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = base + key + ".js" + (V[key] ? "?v=" + V[key] : ""); s.async = true;
      s.onload = function () { A[key] ? ok(A[key]) : no(new Error("ACD " + key)); }; s.onerror = function () { wait[key] = null; no(new Error("ACD " + key)); };
      document.head.appendChild(s);
    }));
  };
  A.svg = function (key, o) {
    var d = A[key]; if (!d || !d.body) return "";
    o = o || {};
    return '<svg class="acd' + (o.cls ? " " + o.cls : "") + '" viewBox="0 0 ' + d.w + " " + d.h + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g>' + d.body + "</g></svg>";
  };
  A.parts = function (key) { var d = A[key]; return (d && d.parts) || []; };
})();
