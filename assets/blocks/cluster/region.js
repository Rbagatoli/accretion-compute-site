/* Home block 01, Where we build: the region. The ONE list of six sites both views use, where they lie on the contour map (metres, x east, z south),
   and the ground each close-up stands on. Sample sites, for illustration. */
(function () {
  "use strict";
  const CXE = window.CXE, S = CXE.smooth, PI = Math.PI;
  const R = CXE.region = {};
  /* hydro lies at the centre of the map. mw: sample site power. y: height of the site's own ground in the world, set from the map (map.js) */
  R.sites = [
    { id: "hydro", name: "Hydro", mw: 50, x: 0, z: 0, y: 0, rot: 0 },
    { id: "field", name: "Oil and gas field", mw: 6, x: -1350, z: -1250, y: 0, rot: 0, seed: [498, -430] },
    { id: "industrial", name: "Industrial site", mw: 8, x: -1750, z: 850, y: 0, rot: 0, seed: [640, 196] },
    { id: "landfill", name: "Landfill", mw: 3, x: 1500, z: -1300, y: 0, rot: 0, seed: [236, 650] },
    { id: "plant", name: "Power plant", mw: 10, x: 1850, z: 650, y: 0, rot: 0, seed: [-548, 376] },
    { id: "biogas", name: "Wastewater biogas", mw: 1.5, x: 450, z: 1850, y: 0, rot: 0, seed: [-560, -352] }
  ];
  R.MY = 10;   // the map's own zero lies this high in the world, so the hydro bench and the map meet

  // ------------------------------------------------------------------------------------------------- the ground of the close-ups, in metres
  const relief = (x, z) => 96 + 20 * Math.sin(x * .0031 + 1.1) * Math.cos(z * .0027 - .5) + 11 * Math.sin(x * .0068 - z * .0049 + 2.1) + 5 * Math.sin(x * .013 + z * .011)
    + 62 * Math.exp(-((x + 400) ** 2 + (z + 30) ** 2) / (2 * 120 ** 2)) + 34 * Math.exp(-((x - 400) ** 2 + (z + 60) ** 2) / (2 * 110 ** 2)) + 46 * Math.exp(-((x + 60) ** 2 + (z + 760) ** 2) / (2 * 170 ** 2)) - 26 * Math.exp(-((x - 390) ** 2 + (z - 420) ** 2) / (2 * 130 ** 2))
    + 40 * Math.exp(-((x - 830) ** 2 + (z + 130) ** 2) / (2 * 140 ** 2)) + 38 * Math.exp(-((x + 860) ** 2 + (z - 60) ** 2) / (2 * 150 ** 2)) + 30 * Math.exp(-((x + 180) ** 2 + (z - 860) ** 2) / (2 * 150 ** 2));
  // hydro: a river running south from the dam, the lake north of it
  const river = R.river = (z) => z >= 0 ? -50 - 105 * S(150, 760, z) + 60 * S(500, 1500, z) * Math.sin(z * .004) : -50 + 60 * S(120, 700, -z) * Math.sin(-z * .006 + .6) + 70 * S(60, 500, -z);
  const box = (x, z, x0, x1, z0, z1) => { const dx = Math.max(x0 - x, x - x1, 0), dz = Math.max(z0 - z, z - z1, 0); return Math.hypot(dx, dz) || Math.max(x0 - x, x - x1, z0 - z, z - z1); };
  R.H = function (x, z) {
    const h = relief(x, z), c = river(z), d = x - c, up = z < 0 ? S(0, 160, -z) : 0, wl = 47 + 66 * up, wr = 47 + 98 * (1 - S(400, 620, z)) * (1 - .6 * S(200, 700, -z)) + (62 * S(-60, -6, z) + 128 * S(46, 150, z)) * (1 - S(352, 500, z)), W = d < 0 ? 150 : 165, o = d < 0 ? (-d - wl) / W : (d - wr) / W, t = S(0, 1, o);
    const ad = Math.abs(d), bank = z >= 0 ? S(31, 45, ad) : 1, fl = -4 + (d < 0 ? 9 : 14) * bank; let y = fl + (h - fl) * t;
    if (z > 70 && z < 150 && x > -30 && x < 125) y += (-4 - y) * (1 - S(0, 9, box(x, z, -20, 106, 84, 128)));   // tailrace
    return y;
  };
  /* the ground of any site, in the site's own metres: G(x, z) -> height, 0 on the pad (flat out to 188 m, then hills) */
  const grounds = {};
  R.ground = function (id) {
    if (grounds[id]) return grounds[id]; const s = R.sites.find((q) => q.id === id); if (!s.seed) return grounds[id] = R.H; const c = relief(s.seed[0], s.seed[1]);
    return grounds[id] = (x, z) => (relief(x + s.seed[0], z + s.seed[1]) - c) * S(188, 276, Math.hypot(x, z));
  };
  /* mh: height of the contour map under each point, so the land can grow out of the map */
  R.land = function (q, i, map) { const j = R.landJob(q, i, map); let r; while (!(r = j.next()).done); return r.value; };
  R.landJob = function* (q, i, map) {   // the same in small pieces
    const s = R.sites[i], G = R.ground(s.id), n = q ? 281 : 201, h = (n - 1) / 2, RR = 1750, a = .32, ax = new Float32Array(n), pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), mh = new Float32Array(n * n), idx = new Uint32Array((n - 1) * (n - 1) * 6);
    for (let i = 0; i < n; i++) { const u = (i - h) / h; ax[i] = (u * a + u * u * u * (1 - a)) * RR; }
    let k = 0; for (let j = 0; j < n; j++) { if (j % 20 === 19) yield; for (let i = 0; i < n; i++) { const x = ax[i], z = ax[j], e = 3, y = G(x, z), nx = G(x - e, z) - G(x + e, z), nz = G(x, z - e) - G(x, z + e), l = Math.hypot(nx, 2 * e, nz); pos[k] = x + s.x; pos[k + 1] = y + s.y; pos[k + 2] = z + s.z; mh[k / 3] = map(x + s.x, z + s.z); nor[k] = nx / l; nor[k + 1] = 2 * e / l; nor[k + 2] = nz / l; k += 3; } }
    k = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = j * n + i; idx[k++] = p; idx[k++] = p + n; idx[k++] = p + 1; idx[k++] = p + 1; idx[k++] = p + n; idx[k++] = p + n + 1; }
    return [pos, nor, idx, mh];
  };
})();
