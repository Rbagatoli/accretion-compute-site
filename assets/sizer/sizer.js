/* Site model page: the sums (first part) and the picture (second part). The sums are the same as on the sizing sheets. */

(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const fmt = (n, d=0) => n.toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:d});
  const money = n => n >= 1e6 ? "$" + fmt(n/1e6, n >= 1e7 ? 1 : 2) + "M" : "$" + fmt(Math.round(n/1000)) + "k";

  // Source modes. Slider 0-100 maps onto a log scale between lo and hi.
  const MODES = {
    lfg:   {label:"Landfill gas collected", unit:"scfm", lo:100, hi:12000, def:2000, ch4:true, hr:11000, gen:0.4, sizes:[0.4,0.8,1.2,1.56,2.0,3.3,4.5], price:2, // Cat CG132-8, CG132-16, CG170-12, CG170-16, CG170-20, Jenbacher J620, J624
            hint:"Standard cubic feet per minute, as reported to your regulator.",
            chips:[["Small landfill",1200,50],["Mid landfill",2500,48],["Large landfill",7000,46]], src:"flare"},
    gas:   {label:"Gas available", unit:"MMcf/d", lo:0.2, hi:40, def:4, ch4:false, hr:9000, gen:0.4, sizes:[0.4,0.8,1.2,1.56,2.5,4.5,10,18], price:2.5, // Cat CG132-8, CG132-16, CG170-12, CG170-16, Cat G3520H, Jenbacher J624, Wartsila 34SG, 50SG
            hint:"Million cubic feet per day at a tap on your plant or gathering line.",
            chips:[["Plant tap",2],["Curtailed gas",5],["Large field",20]], src:"well"},
    plant: {label:"Gas from the existing line", unit:"MMcf/d", lo:2, hi:60, def:5, ch4:false, hr:9000, gen:0.4, sizes:[0.4,0.8,1.2,1.56,2.5,4.5,10,18], price:3, // same field/pipeline gas units as gas
            hint:"Gas taken from the plant's existing supply, for a site beside a working or retired plant.",
            chips:[["First phase",5],["Second phase",12],["Campus",40]], src:"stack"},
    // Dec 24, 2026: three more sources. Biogas uses the landfill-gas sums (same engines, same heat rate). Hydro and power plant already make electricity:
    // the site power is what they have to offer, and the computers follow from it by the same rule (site power x 0.85 / 1.2). No engines, no gas, no payment range.
    biogas:{label:"Biogas collected", unit:"scfm", lo:50, hi:2000, def:400, ch4:true, lohi:[50,70], ch4def:60, step:10, hr:9700, gen:0.4, sizes:[0.4,0.8,1.2,1.56,2.0,3.3,4.5], price:2,
            hint:"Standard cubic feet per minute from the digesters, before cleaning.",
            chips:[["Small plant",200,60],["Mid plant",400,60],["Large plant",1200,60]], src:"dome"},
    hydro: {label:"Power available", unit:"MW", lo:2, hi:300, def:50, power:true, hint:"What the dam can spare year round, in megawatts.",
            chips:[["Small dam",5],["Mid-size dam",25],["Large dam",100]], src:"dam"},
    power: {label:"Power available", unit:"MW", lo:2, hi:300, def:10, power:true, hint:"What the plant can spare around the clock, in megawatts.",
            chips:[["First phase",10],["Second phase",50],["Campus",150]], src:"tower"}
  };
  // one plain line for each source: what the site uses there
  const SAY = {
    hydro:"The dam already makes electricity. The modules take it straight from the plant.", gas:"Gas that has no pipeline or buyer nearby runs engines beside the modules.",
    plant:"Steady pipeline gas runs engines right beside the plant.", lfg:"Gas collected from the landfill runs engines beside the modules.",
    power:"The plant already makes electricity. The modules take it straight from the plant.", biogas:"Biogas from the digesters is cleaned, then runs engines beside the modules."
  };
  const KINDS = ["hydro", "gas", "plant", "lfg", "power", "biogas"]; // the order on the page
  let mode = "gas";
  const st = {flow:2000, ch4:50};
  // ?rules=2 (Nov 17, 2026): landfill gas at 9,700 Btu per kWh, computers = site x 0.85 / 1.2, compute modules of
  // 1,000 kW, engine classes in kW. A sizing page can pin the site power (kw=1000) and its engines (eng=4x800);
  // the pin holds until the visitor moves a slider. Links without rules=2 keep the old math.
  // Dec 22, 2026: the page opened on its own (no src, flow, eng or kw in the link) uses the rules=2 math too, so
  // Site model, Will it fit and the sizing sheets agree. A link that carries a site but no rules=2 is an older
  // sizing page: it keeps its old math and its old printed assumptions (data-old in site-model.html).
  // An older sizing page (no rules=2) can pin its engines too (eng=5x250): its sheet chooses them the way the
  // sizing generator does, which the old ladder below cannot always draw (2026-11-19).
  const Q0 = new URLSearchParams(location.search), NEWSRC = ["hydro", "power", "biogas"].includes(Q0.get("src")), // the new sources have no older links: they always use today's sums
    OWN = NEWSRC || !["src", "flow", "eng", "kw", "rules"].some(k => Q0.has(k)), // opened on its own: 130 kW racks, and large sites also show building halls
    RACK_KW = OWN ? 130 : 120, // links from sizing pages keep the 120 kW they were sized with
    RULES2 = NEWSRC || Q0.get("rules") === "2" || !["src", "flow", "eng", "kw"].some(k => Q0.has(k));
  if (!OWN) document.querySelectorAll("[data-link]").forEach(el => { el.innerHTML = el.dataset.link; });
  if (!RULES2) document.querySelectorAll("[data-old]").forEach(el => { el.innerHTML = el.dataset.old; });
  const PIN = { kw: RULES2 && +Q0.get("kw") > 0 ? +Q0.get("kw") : null, eng: null };
  { const e = /^(\d+)x(\d+)$/.exec(Q0.get("eng") || ""); if (e) PIN.eng = { run: +e[1], unitKW: +e[2] }; }
  let pinOn = RULES2 || !!PIN.eng;
  const KW_SIZES = { lfg: [0.25, 0.335, 0.4, 0.8, 1.2, 1.56, 2.0, 3.3, 4.5], gas: [0.25, 0.335, 0.4, 0.8, 1.2, 1.56, 2.5, 4.5, 10, 18] }; KW_SIZES.biogas = KW_SIZES.lfg;
  if (RULES2) MODES.lfg.hr = 9700;
  // the main transformer: none while the engines connected stay at 4,000 kWe or less on one 480 V bus
  const NO_XFMR_KWE = 4000;
  // Gas price band for the payment range: $2.00 to $3.00 per MMBtu (owner 2026-11-18; was $0-3.00, raised from $0.75 on 2026-11-11); the real price is set in the gas agreement.
  const BANDS = {lfg:[2,3], gas:[2,3], plant:[2,3], biogas:[2,3]}, LEASE = [1000,2000];
  const range = (lo, hi) => { const u = hi >= 1e6 ? 1e6 : 1e3, d = u === 1e6 && hi < 1e7 ? 1 : 0, s = u === 1e6 ? "M" : "k";
    return "$" + fmt(lo/u, d) + "&ndash;" + fmt(hi/u, d) + s; };

  const toSlider = (v,m) => 100*Math.log(v/m.lo)/Math.log(m.hi/m.lo);
  const fromSlider = (s,m) => m.lo*Math.pow(m.hi/m.lo, s/100);
  const roundFlow = (v,m) => m.power ? (v<10 ? Math.round(v*2)/2 : Math.round(v)) : m.unit==="scfm" ? Math.round(v/(m.step||50))*(m.step||50) : (v<10 ? Math.round(v*4)/4 : Math.round(v));

  function calc(){
    const m = MODES[mode];
    if (m.power) { const mw = st.flow, it = mw * 0.85 / 1.2, racks = Math.floor(it * 1000 / RACK_KW); // the plant's own electricity: nothing to burn, no engines to size
      return {mw, gens:0, run:0, genMW:0, xfmr:true, it, racks, gpus:racks*72, halls:Math.max(1, Math.ceil(it - 1e-9)), acres:5 + 1.2 * mw, mmbtu:0, mwh:mw * 8760 * 0.95, payLo:0, payHi:0, pay:0, own:OWN, power:true}; }
    let btuh; // Btu per hour of fuel
    if (m.unit === "scfm") btuh = st.flow * (st.ch4/100) * 1012 * 60;
    else btuh = st.flow * 1e6 * 1037 / 24; // MMcf/d -> scf/h * Btu/scf
    const mw = pinOn && PIN.kw ? PIN.kw / 1000 : btuh / m.hr / 1000;         // kW -> MW
    // N+1 (owner rule, 2026-11-16): several smaller engines share the load plus ONE spare, never one big
    // engine running plus one big spare. Aim for 4-5 running; ties go to the lowest installed MW, then the
    // larger unit. Same chooser as pick_unit() in the sizing sheets (make_sizings.py).
    const sizes = RULES2 ? KW_SIZES[mode === "lfg" || mode === "biogas" ? "lfg" : "gas"] : m.sizes;
    let genMW = sizes[0], run = 0, bestKey = null;
    for (const u of sizes) {
      const r = Math.max(1, Math.ceil(mw / u)), dist = r < 4 ? 4 - r : r > 5 ? r - 5 : 0, inst = (r + 1) * u;
      if (!bestKey || dist < bestKey[0] || (dist === bestKey[0] && (inst < bestKey[1] || (inst === bestKey[1] && u > genMW)))) { bestKey = [dist, inst]; genMW = u; run = r; }
    }
    if (pinOn && PIN.eng) { run = PIN.eng.run; genMW = PIN.eng.unitKW / 1000; }
    const gens = run + 1;
    const xfmr = gens * genMW * 1000 > NO_XFMR_KWE + 1e-6;
    const it = RULES2 ? mw * 0.85 / 1.2 : mw / 1.2;
    const racks = Math.floor(it * 1000 / RACK_KW);
    const halls = Math.max(1, RULES2 ? Math.ceil(it - 1e-9) : Math.ceil(it / 0.96));
    const acres = 5 + 1.2 * mw;
    const mmbtu = btuh * 8760 * 0.95 * (RULES2 ? 0.85 : 1) / 1e6; // the computers and their cooling use 85% of the site power, so they need 85% of the gas (as on the sizing pages)
    const b = BANDS[mode];
    const payLo = mmbtu * b[0] + acres * LEASE[0], payHi = mmbtu * b[1] + acres * LEASE[1];
    return {mw, gens, run, genMW, xfmr, it, racks, gpus:racks*72, halls, acres, mmbtu, payLo, payHi, pay:(payLo+payHi)/2, own: OWN};
  }

  // Smoothly animated numbers
  const shown = {};
  function tween(id, target, render){
    const el = $(id); if(!el) return;
    const from = shown[id] ?? 0; shown[id] = target;
    const t0 = performance.now(), dur = 520;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function step(t){
      const k = reduce ? 1 : Math.min(1,(t-t0)/dur), e = 1-Math.pow(1-k,3);
      el.innerHTML = render(from + (target-from)*e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  let R = calc();
  function update(){
    const m = MODES[mode];
    R = calc();
    if (tenant) tenantApply(R);
    $("flow-out").textContent = (m.unit==="scfm" ? fmt(st.flow) : fmt(st.flow, m.power ? (st.flow % 1 ? 1 : 0) : st.flow<10?2:0)) + " " + m.unit;
    $("ch4-out").textContent = fmt(st.ch4, st.ch4 % 1 ? 1 : 0) + "%";
    if (!R.power) { const k = R.payHi / R.payLo;
      tween("r-pay", R.payLo, v => range(v, v*k));
      tween("r-ten", R.payLo*10, v => range(v, v*k)); }
    tween("r-mw", R.mw, v => fmt(v,1) + "<small>MW</small>");
    tween("r-gens", R.gens, v => fmt(Math.round(v)));
    $("r-gens-d").textContent = R.power ? "none needed: the plant already makes electricity" : R.run + " running at " + (RULES2 && R.genMW < 1 ? Math.round(R.genMW * 1000) + " kW" : R.genMW + " MW") + ", plus one spare";
    tween("r-it", R.it, v => fmt(v,1) + "<small>MW</small>");
    tween("r-racks", R.racks, v => fmt(Math.round(v)));
    tween("r-gpus", R.gpus, v => fmt(Math.round(v)));
    tween("r-halls", R.halls, v => fmt(Math.round(v)));
    tween("r-acres", R.acres, v => (R.power ? "<small class='up'>up to</small> " : "") + fmt(Math.round(v)) + "<small>acres</small>");
    if (R.power) tween("r-mmbtu", R.mwh/1000, v => fmt(Math.round(v)) + "<small>k MWh/yr</small>"); else tween("r-mmbtu", R.mmbtu/1000, v => fmt(Math.round(v)) + "<small>k MMBtu/yr</small>");
    const p = (el) => el.style.setProperty("--p", ((el.value-el.min)/(el.max-el.min)*100) + "%");
    ["flow","ch4"].forEach(id => p($(id)));
    scene.target = R; scene.kind = mode; scene.src = m.src; if (scene.onchange) scene.onchange();
  }
  // the few words that change with the kind of source: a site that burns gas, or a plant that already makes electricity
  const OFF = {"r-mw-d":"from your own plant, firm", "r-acres-d":"the rule for a gas site; less here, with no gas yard and no engines", "r-mmbtu-k":"Power used", "r-grid":"Your plant’s own", "r-grid-d":"power comes straight from the plant, through its own connection where possible"};
  function plantWords(on){
    if (document.documentElement.classList.contains("plant-mode") === on) return; document.documentElement.classList.toggle("plant-mode", on);
    for (const id in OFF) { const el = $(id); if (el.dataset.gas === undefined) el.dataset.gas = el.innerHTML; el.innerHTML = on ? OFF[id] : el.dataset.gas; if (el.dataset.e !== undefined) el.dataset.e = el.innerHTML; }
    if (!tenant) swapText(false);
  }

  function setMode(k, keepFlow){
    mode = k; const m = MODES[k];
    KINDS.forEach(x => $("src-"+x).setAttribute("aria-pressed", String(x===k)));
    $("flow-label").textContent = m.label; $("src-say").textContent = SAY[k];
    $("flow-hint").textContent = m.hint;
    $("f-ch4").hidden = !m.ch4; const lh = m.lohi || [25,60]; $("ch4").min = lh[0]; $("ch4").max = lh[1];
    if (m.ch4 && (m.ch4def ? st.gasOf !== k : st.gasOf === "biogas")) st.ch4 = m.ch4def || 50; if (m.ch4) { st.gasOf = k; $("ch4").value = st.ch4; } // each gas starts at its own usual methane content
    if(!keepFlow){ st.flow = m.def; }
    $("flow").value = toSlider(st.flow, m);
    const chips = $("chips"); chips.innerHTML = "";
    m.chips.forEach(c => {
      const b = document.createElement("button"); b.type="button"; b.className="chip";
      b.textContent = c[0] + " · " + (m.unit==="scfm" ? fmt(c[1]) : c[1]) + " " + m.unit;
      b.addEventListener("click", () => { pinOn = false; st.flow = c[1]; if(c[2]) { st.ch4 = c[2]; $("ch4").value = c[2]; } $("flow").value = toSlider(st.flow,m); update(); });
      chips.appendChild(b);
    });
    plantWords(!!m.power);
    update();
  }

  $("flow").addEventListener("input", e => { pinOn = false; const m = MODES[mode]; st.flow = roundFlow(fromSlider(+e.target.value, m), m); update(); });
  $("ch4").addEventListener("input", e => { pinOn = false; st.ch4 = +e.target.value; update(); });
  KINDS.forEach(k => $("src-"+k).addEventListener("click", () => { pinOn = false; setMode(k); }));

  /* ---------- the flat drawing: what stands in when this browser cannot show the 3D model ---------- */
  const cv = $("iso"), ctx = cv.getContext("2d");
  const scene = {src:"flare", rackKW:RACK_KW, target:null, shown:{gens:0, halls:0, fence:0}, t:0};
  window.__accScene = scene;
  let W=0, H=0, DPR=1;
  function resize(){
    const r = cv.getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio||1);
    W = r.width; H = r.height; cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
  }
  scene.flat = () => { if (scene.flatOn) return; scene.flatOn = true; new ResizeObserver(resize).observe(cv); resize(); requestAnimationFrame(draw); };
  const css = n => getComputedStyle(document.getElementById("sizer")).getPropertyValue(n).trim();

  const C30 = Math.cos(Math.PI/6), S30 = 0.5;
  let S = 10, OX = 0, OY = 0;
  const P = (x,y,z=0) => [OX + (x - y)*C30*S, OY + (x + y)*S30*S - z*S];

  function poly(pts, fill, stroke, lw=1){
    ctx.beginPath(); pts.forEach((p,i)=> i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath();
    if(fill){ ctx.fillStyle = fill; ctx.fill(); }
    if(stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  // Box with base at (x,y), size (w,d), height h. Faces shaded with alpha of the ink color.
  function box(x,y,w,d,h,c,glow){
    const top=[P(x,y,h),P(x+w,y,h),P(x+w,y+d,h),P(x,y+d,h)];
    const left=[P(x,y+d,0),P(x+w,y+d,0),P(x+w,y+d,h),P(x,y+d,h)];
    const right=[P(x+w,y,0),P(x+w,y+d,0),P(x+w,y+d,h),P(x+w,y,h)];
    const bg = css("--bg") || "#000";
    poly(left, bg, null, 1); poly(right, bg, null, 1); poly(top, bg, null, 1);
    poly(left, c.f1, c.ln, 1); poly(right, c.f2, c.ln, 1); poly(top, c.f3, c.ln, 1);
    if(glow){ ctx.save(); ctx.shadowColor = c.glow; ctx.shadowBlur = 10*DPR; poly(top, null, c.ln, 1); ctx.restore(); }
  }
  function line(a,b,stroke,lw=1,dash){ ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.strokeStyle=stroke; ctx.lineWidth=lw; ctx.setLineDash(dash||[]); ctx.stroke(); ctx.setLineDash([]); }

  function layout(nG, nH, gs, dk=1){
    // World units: 1 = about 10 m. Source and gas yard on the left, generator block, battery, then hall block.
    const gPer = Math.max(3, Math.min(10, Math.ceil(Math.sqrt(nG*1.5))));
    const hPer = Math.max(2, Math.min(8, Math.ceil(Math.sqrt(nH*1.2))));
    const gCols = Math.ceil(nG/gPer), hCols = Math.ceil(nH/hPer);
    const gw = 1.3*gs, gd = 2.2*gs*dk, gGap = 0.5*gs, hw = 2.6, hd = 4.2, hGap = 0.8;
    const gBlockD = Math.min(nG,gPer)*(gd+gGap) - gGap, hBlockD = Math.min(nH,hPer)*(hd+hGap) - hGap;
    const depth = Math.max(gBlockD, hBlockD, 8) + 2;
    const gx0 = 7.5, gy0 = (depth - gBlockD)/2;
    const bx = gx0 + gCols*(gw+gGap) + 1.4;
    const hx0 = bx + 4.2, hy0 = (depth - hBlockD)/2;
    return {gPer,hPer,gCols,hCols,gw,gd,gGap,hw,hd,hGap,gx0,gy0,bx,hx0,hy0,gBlockD,hBlockD,depth, width: hx0 + hCols*(hw+hGap) + 0.5};
  }

  function draw(){
    scene.t += 1/60;
    const R = scene.target; if(!R || !W){ requestAnimationFrame(draw); return; }
    const sh = scene.shown, ease = 0.12;
    sh.gens += (R.gens - sh.gens)*ease; sh.halls += (R.halls - sh.halls)*ease;
    const nG = R.gens ? Math.max(2, Math.round(Math.min(sh.gens, 80))) : 2, nH = Math.max(1, Math.round(Math.min(sh.halls, 64)));
    const L = layout(nG, nH, R.genMW > 2 ? Math.cbrt(R.genMW / 2) : 1, R.genMW < .6 ? .55 : 1); // 400 kW: 20-ft box
    const wx = L.width + 1, wy = L.depth + 1;
    const sx = W / ((wx + wy) * C30 * 0.98), sy = H / ((wx + wy) * S30 * 1.02 + 6.5);
    S += ((Math.min(sx, sy)*DPR) - S) * 0.15;
    OX = (cv.width - (wx - wy)*C30*S)/2;
    OY = (cv.height - (wx + wy)*S30*S)/2 + 2.6*S;
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height);

    const ink = css("--fg-strong") || "#f3f4f6", g = css("--glow") || "243,244,246", none = !R.gens;
    const c = {ln:`rgba(${g},.85)`, f1:`rgba(${g},.10)`, f2:`rgba(${g},.05)`, f3:`rgba(${g},.16)`, glow:`rgba(${g},.9)`};
    const cDim = {ln:`rgba(${g},.5)`, f1:`rgba(${g},.06)`, f2:`rgba(${g},.03)`, f3:`rgba(${g},.08)`, glow:`rgba(${g},.6)`};

    const gx = Math.ceil(wx)+3, gy = Math.ceil(wy)+3;
    for(let i=-2;i<=gx;i++) line(P(i,-2),P(i,gy), `rgba(${g},.06)`, 1);
    for(let j=-2;j<=gy;j++) line(P(-2,j),P(gx,j), `rgba(${g},.06)`, 1);
    poly([P(-0.5,-0.5),P(L.width,-0.5),P(L.width,L.depth),P(-0.5,L.depth)], null, `rgba(${g},.4)`, 1);

    const midY = L.depth/2;
    if(scene.src === "flare"){
      box(1.2,midY-0.7,1.4,1.4,0.5,cDim);
      const b = P(1.9,midY,0.5), tp = P(1.9,midY,5.2);
      line(b,tp,ink,1.4*DPR);
      const fl = 0.6 + 0.25*Math.sin(scene.t*9) + 0.15*Math.sin(scene.t*23);
      ctx.save(); ctx.shadowColor=`rgba(${g},1)`; ctx.shadowBlur=16*DPR;
      ctx.beginPath(); ctx.ellipse(tp[0], tp[1]-fl*S*0.6, S*0.22, S*0.6*fl, 0, 0, Math.PI*2); ctx.fillStyle=`rgba(${g},.85)`; ctx.fill(); ctx.restore();
      for(let i=0;i<9;i++){ const wp = P(0.3 + (i%3)*0.9, 0.8 + Math.floor(i/3)*((L.depth-1.6)/2), 0); ctx.beginPath(); ctx.arc(wp[0],wp[1],1.6*DPR,0,7); ctx.fillStyle=`rgba(${g},.7)`; ctx.fill(); }
    } else if(scene.src === "well"){
      for(let i=0;i<3;i++){ const y = midY-3+i*2.4; box(0.4,y,0.6,0.6,1.6,cDim); line(P(0.7,y+0.3,1.6),P(0.7,y+0.3,2.8),ink,1.2*DPR); }
      box(2,midY-1.8,2,3.6,1.6,c);
    } else if(scene.src === "dam"){ // a dam wall with its powerhouse
      box(0,midY-5,1.2,10,4.2,c); for(let i=0;i<4;i++) line(P(1.2,midY-3.6+i*2.2,4),P(3,midY-3.6+i*2.2,.2),ink,1.2*DPR); box(2.4,midY-2.6,1.6,5.2,1.4,cDim);
    } else if(scene.src === "tower"){ // two cooling towers beside the turbine hall
      [-2.6,2].forEach(d => { const b = P(1.6,midY+d,0), t = P(1.6,midY+d,6); ctx.beginPath(); ctx.moveTo(b[0]-S*1.5,b[1]); ctx.quadraticCurveTo(b[0]-S*.7,(b[1]+t[1])/2,t[0]-S*.95,t[1]); ctx.lineTo(t[0]+S*.95,t[1]); ctx.quadraticCurveTo(b[0]+S*.7,(b[1]+t[1])/2,b[0]+S*1.5,b[1]); ctx.closePath(); ctx.fillStyle = css("--bg"); ctx.fill(); ctx.fillStyle = c.f1; ctx.fill(); ctx.strokeStyle = c.ln; ctx.lineWidth = 1; ctx.stroke(); ctx.beginPath(); ctx.ellipse(t[0],t[1],S*.95,S*.4,0,0,7); ctx.stroke(); });
    } else if(scene.src === "dome"){ // digesters and a gas holder
      [-3,0,3].forEach((d,i) => { const b = P(1.7,midY+d,0); ctx.beginPath(); ctx.ellipse(b[0],b[1]-S*(i===1?.9:1.5),S*(i===1?1.3:1),S*(i===1?1:1.7),0,0,7); ctx.fillStyle = css("--bg"); ctx.fill(); ctx.fillStyle = c.f1; ctx.fill(); ctx.strokeStyle = c.ln; ctx.lineWidth = 1; ctx.stroke(); });
    } else {
      box(0.1,midY-3,3.8,6,2.6,cDim);
      line(P(1.1,midY-1.2,2.6),P(1.1,midY-1.2,11),ink,1.6*DPR); line(P(2.7,midY+1.2,2.6),P(2.7,midY+1.2,10),ink,1.6*DPR);
    }
    if(!none) box(4.6,midY-0.9,1.6,1.8,1.1,c); // gas treatment

    const gens = [], halls = [];
    for(let i=0;i<nG;i++){ const col = Math.floor(i/L.gPer), row = i%L.gPer; gens.push([L.gx0 + col*(L.gw+L.gGap), L.gy0 + row*(L.gd+L.gGap)]); }
    for(let i=0;i<nH;i++){ const col = Math.floor(i/L.hPer), row = i%L.hPer; halls.push([L.hx0 + col*(L.hw+L.hGap), L.hy0 + row*(L.hd+L.hGap)]); }
    const bat = [L.bx, midY-1.5];
    // pipes and cables (animated dashes), drawn under the boxes
    ctx.lineDashOffset = -scene.t*18;
    const pipe = (a,b) => { ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.strokeStyle=`rgba(${g},.9)`; ctx.lineWidth=1.3*DPR; ctx.setLineDash([3*DPR,7*DPR]); ctx.stroke(); };
    pipe(P(2.6,midY,0.2), P(4.6,midY,0.2));
    const hdr = L.gx0 - 0.6, bus = L.hx0 - 0.9;
    pipe(P(6.2,midY,0.2), P(hdr,midY,0.2));
    pipe(P(hdr,L.gy0,0.2), P(hdr, L.gy0 + L.gBlockD, 0.2));
    pipe(P(L.gx0 + L.gCols*(L.gw+L.gGap) - L.gGap, midY, 0.2), P(L.bx, midY, 0.2));
    pipe(P(L.bx+2.4, midY, 0.2), P(bus, midY, 0.2));
    pipe(P(bus, L.hy0, 0.2), P(bus, L.hy0 + L.hBlockD, 0.2));
    ctx.setLineDash([]); ctx.lineDashOffset = 0;

    // draw boxes back to front by (x+y)
    const items = [];
    if(!none) gens.forEach((p,i)=> items.push({x:p[0],y:p[1],w:L.gw,d:L.gd,h:1.1*L.gw/1.3,c: i===nG-1 ? cDim : c, k:"g"}));
    items.push({x:bat[0],y:bat[1],w:2.4,d:3,h:1.6,c,k:"b"});
    halls.forEach(p=> items.push({x:p[0],y:p[1],w:L.hw,d:L.hd,h:1.5,c,k:"h"}));
    items.sort((a,b)=>(a.x+a.y)-(b.x+b.y));
    items.forEach(it => {
      box(it.x,it.y,it.w,it.d,it.h,it.c, it.k==="h");
      if(it.k==="h"){ // dry coolers on the roof
        for(let f=0; f<3; f++){ const cp = P(it.x+it.w/2, it.y+0.8+f*1.3, it.h+0.02); ctx.beginPath(); ctx.ellipse(cp[0],cp[1],S*0.4,S*0.23,0,0,7); ctx.strokeStyle=`rgba(${g},.55)`; ctx.lineWidth=1; ctx.stroke();
          const a = scene.t*6 + f; ctx.beginPath(); ctx.moveTo(cp[0]-Math.cos(a)*S*0.36, cp[1]-Math.sin(a)*S*0.2); ctx.lineTo(cp[0]+Math.cos(a)*S*0.36, cp[1]+Math.sin(a)*S*0.2); ctx.stroke(); }
      }
      if(it.k==="g"){ const ex = P(it.x+0.4, it.y+0.3, it.h); line(ex, P(it.x+0.4,it.y+0.3,it.h+0.7), `rgba(${g},.7)`, 1.2*DPR); }
    });

    // labels
    ctx.font = `${10.5*DPR}px "JetBrains Mono", ui-monospace, monospace`; ctx.fillStyle = `rgba(${g},.75)`; ctx.textAlign="center";
    const lab = (t,x,y,z) => { const p = P(x,y,z); ctx.fillText(t, p[0], p[1]); };
    const fy = L.depth + 1.6;
    lab(none ? "PLANT" : "GAS", 2.4, fy, 0);
    if(!none) lab(R.gens + " GENSETS", L.gx0 + L.gCols*(L.gw+L.gGap)/2, fy, 0);
    lab(R.halls + (R.halls===1?" MODULE":" MODULES"), L.hx0 + L.hCols*(L.hw+L.hGap)/2, fy, 0);
    requestAnimationFrame(draw);
  }

  /* ---------- Tenant mode: "I have servers" ----------
     Same math as /fit: IT load = servers x kW each, plus growth; site power = plan x 1.2 / 0.85;
     compute modules of about 1 MW. The gas flow the engines would need is then sized from site power. */
  const KW = {"8a":10.2, "8b":14.3, rack:130, inf:3.5};
  const T = {type:"8a", n:64, kw:10, dens:40, grow:1};
  let tenant = false, saved = null;
  const kwFmt = kw => kw >= 1000 ? fmt(kw/1000, kw >= 10000 ? 0 : 1) + "<small>MW</small>" : fmt(Math.round(kw)) + "<small>kW</small>";
  const nRange = () => T.type === "rack" ? [1, 48] : [4, 800];
  const nToS = n => { const r = nRange(); return 100*Math.log(Math.max(r[0], Math.min(r[1], n))/r[0])/Math.log(r[1]/r[0]); };
  const sToN = s => { const r = nRange(), v = r[0]*Math.pow(r[1]/r[0], s/100); return v < 40 ? Math.round(v) : Math.round(v/4)*4; };

  function tenantPlan(){
    const rack = T.type === "rack", per = T.type === "own" ? T.kw : KW[T.type];
    let dens = rack ? 130 : T.dens; if (!rack && per > dens) dens = per;
    const it = T.n * per, plan = it * T.grow, site = plan * 1.2 / (RULES2 ? 0.85 : 1);
    const perRack = rack ? 1 : Math.max(1, Math.floor(dens / per));
    return {rack, per, dens, it, plan, site, perRack, racks: rack ? T.n : Math.ceil(T.n / perRack), mods: Math.max(1, Math.ceil(plan / 1000))};
  }
  // Gas the engines would burn for this site power, in MMcf/d at 9,000 Btu/kWh and 1,037 Btu/scf.
  const flowFor = siteKW => siteKW * 9000 * 24 / (1e6 * 1037);

  function tenantApply(R){
    const p = tenantPlan();
    R.racks = p.racks; R.halls = p.mods; R.it = p.plan / 1000; R.gpus = 0;
    $("srv-out").textContent = fmt(T.n);
    $("srv-label").textContent = p.rack ? "How many racks" : "How many servers";
    $("kw-out").textContent = fmt(T.kw, 1).replace(/\.0$/, "") + " kW";
    $("f-dens").hidden = p.rack; $("f-kw").hidden = T.type !== "own";
    tween("t-it", p.it, v => kwFmt(v));
    $("t-it-d").textContent = T.grow > 1 ? "planned at " + kwFmt(p.plan).replace(/<\/?small>/g, " ").trim() + " with room to grow" : "the servers you bring";
    $("t-fit").textContent = p.plan < 300 ? "Under one module" : "Sized to fit";
    $("t-cool").textContent = p.dens >= 80 ? "Liquid" : p.dens > 40 ? "Rear-door or liquid" : "Air";
    const rkw = p.rack ? p.per : Math.round(Math.min(p.dens, p.perRack * p.per)), rpm = Math.ceil(p.racks / p.mods);
    const cool = p.dens >= 80 ? "direct-to-chip liquid" : p.dens > 40 ? "rear-door or liquid" : "air";
    $("r-racks-d").textContent = T.grow > 1 ? "for this deployment, with space to add more" : "for this deployment";
    $("t-spr").textContent = p.rack ? "1" : fmt(p.perRack);
    $("t-spr-d").textContent = p.rack ? "one rack-scale system each" : "at " + fmt(p.per, 1).replace(/\.0$/, "") + " kW a server";
    tween("t-rkw", rkw, v => fmt(Math.round(v)) + "<small>kW</small>");
    $("t-cool-d").textContent = p.dens >= 80 ? "cold plates on every chip, sealed loop" : p.dens > 40 ? "heat removed at the rack" : "with hot and cold aisles";
    $("t-rpm").textContent = fmt(rpm);
    $("t-rpm-d").textContent = p.mods > 1 ? "across " + p.mods + " modules, with room to grow" : "in one module, with room to grow";
    const yb = "<strong>Your build</strong> " + fmt(p.racks) + (p.racks === 1 ? " rack" : " racks") + " at about " + rkw + " kW" +
      (p.rack ? "" : ", " + p.perRack + (p.perRack === 1 ? " server" : " servers") + " each") + ", " + cool + " cooling, in " + p.mods + (p.mods === 1 ? " module." : " modules.");
    document.querySelectorAll(".yb").forEach(el => el.innerHTML = yb);
    // the module's parts list follows the tenant's build: their racks and the cooling their density needs
    const lg = {racks: [fmt(rpm) + (rpm === 1 ? " rack" : " racks") + " for your servers",
      "About " + rkw + " kW each" + (p.rack ? ", one rack-scale system a rack" : ", " + p.perRack + (p.perRack === 1 ? " server" : " servers") + " a rack"),
      "Your servers go in these racks at the density you choose. The model draws a typical layout; the real module is laid out around your rack count, power per rack and cooling." + (p.mods > 1 ? " Your build fills " + p.mods + " modules." : "")]};
    if (p.dens < 80 && p.dens > 40) lg.manifolds = ["Rear-door heat exchangers", "A coolant coil in the back door of each rack",
      "At this density each rack gets a rear door with a coolant coil, or cold plates if your hardware has them. The door takes the heat out of the exhaust air and sends it to the coolant loop and out to the roof."];
    if (p.dens <= 40) { lg.manifolds = ["Hot and cold aisles", "Cool air in at the front, hot air contained at the back",
      "At this density the racks are air-cooled. Cool air reaches the front of each rack and the hot exhaust is contained and returned to the cooling units, so no liquid runs to your servers."];
      lg.cdu = ["Cooling units", "Cool the room air and send the heat to the roof",
      "Cooling units by the racks take the heat out of the exhaust air and hand it to a sealed loop that runs up to the dry coolers on the roof."]; }
    lg.key = JSON.stringify(lg);
    scene.tenant = {racks: p.racks, mods: p.mods, lg, type: T.type, per: p.perRack, kw: rkw, dens: p.dens}; // what the picture puts in the racks
    ["srv","kw"].forEach(id => { const el = $(id); el.style.setProperty("--p", ((el.value-el.min)/(el.max-el.min)*100) + "%"); });
  }
  function tenantRun(){ st.flow = flowFor(tenantPlan().site); update(); }

  function swapText(on){
    const pl = !on && document.documentElement.classList.contains("plant-mode"); // data-t: words for people with servers; data-p: for a plant that already makes electricity
    document.querySelectorAll("[data-t],[data-p]").forEach(el => {
      if (el.dataset.e === undefined) el.dataset.e = el.innerHTML;
      el.innerHTML = on && el.dataset.t !== undefined ? el.dataset.t : pl && el.dataset.p !== undefined ? el.dataset.p : el.dataset.e;
    });
    document.querySelectorAll("[data-t-href]").forEach(el => {
      if (el.dataset.eHref === undefined) el.dataset.eHref = el.getAttribute("href");
      el.setAttribute("href", on ? el.dataset.tHref : el.dataset.eHref);
    });
  }
  function setAud(on){
    if (on === tenant) return;
    if (on) saved = {mode, flow: st.flow};
    tenant = on; if (!on) scene.tenant = null;
    scene.wantOpen = on ? 1 : -1; // servers mode opens straight into the module; energy mode closes it
    document.documentElement.classList.toggle("tenant-mode", on);
    $("aud-e").setAttribute("aria-pressed", String(!on)); $("aud-t").setAttribute("aria-pressed", String(on));
    swapText(on);
    if (on) { mode = "gas"; plantWords(false); swapText(true); tenantRun(); }
    else if (saved) { st.flow = saved.flow; setMode(saved.mode, true); }
  }
  $("aud-e").addEventListener("click", () => setAud(false));
  $("aud-t").addEventListener("click", () => setAud(true));

  const press = (wrap, b) => wrap.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  $("t-type").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; press($("t-type"), b);
    const wasRack = T.type === "rack"; T.type = b.dataset.v;
    if ((T.type === "rack") !== wasRack) T.n = T.type === "rack" ? 4 : 64;
    $("srv").value = nToS(T.n); tenantRun(); });
  [["t-dens","dens"],["t-grow","grow"]].forEach(([id, key]) => $(id).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; press($(id), b); T[key] = +b.dataset.v; tenantRun(); }));
  $("srv").addEventListener("input", e => { T.n = sToN(+e.target.value); tenantRun(); });
  $("kw").addEventListener("input", e => { T.kw = +e.target.value; tenantRun(); });
  $("srv").value = nToS(T.n);

  // A link can open the model at a given site: ?src=lfg&flow=2214&ch4=50, or for tenants ?mode=tenant
  (function(){
    const q = new URLSearchParams(location.search), k = MODES[q.get("src")] ? q.get("src") : "gas", m = MODES[k];
    const f = parseFloat(q.get("flow")), c = parseFloat(q.get("ch4"));
    // methane keeps one decimal on every link, so a sizing page's model opens at the page's own numbers (2026-11-19)
    if (m.ch4 && c >= (m.lohi || [25])[0] && c <= (m.lohi || [25,60])[1]) { st.ch4 = Math.round(c * 10) / 10; st.gasOf = k; $("ch4").value = st.ch4; }
    if (f >= m.lo && f <= m.hi) { st.flow = f; setMode(k, true); } else setMode(k);
    if (q.get("mode") === "tenant") setAud(true);
  })();
})();


/* ===================================================================================================================
   The picture: the live 3D site (assets/sizer/3d). It loads after the page, the energy source first, the inside of a module when it is near.
   Without WebGL2 the flat drawing above stays. */
(function(){
"use strict";
const SC = window.__accScene, $ = id => document.getElementById(id), root = $("sizer"), stage = $("stage"), hero = $("hero"), gl = $("gl"), labels = $("labels"), html = document.documentElement;
const EMBED = html.classList.contains("embed"), files = JSON.parse(root.dataset.files || "{}"), KIND = {lfg: "landfill", gas: "field", plant: "industrial", hydro: "hydro", power: "power", biogas: "biogas"};
const phone = () => matchMedia("(max-width: 1019.98px)").matches, coarse = matchMedia("(pointer: coarse)").matches, calmly = matchMedia("(prefers-reduced-motion: reduce)").matches, fmt = n => n.toLocaleString("en-US");
let V = null, dead = false, panelOn = false;
const loaded = {}, load = n => loaded[n] || (loaded[n] = new Promise((ok, no) => { if (!files[n]) return no(new Error("no file " + n)); const s = document.createElement("script"); s.src = files[n]; s.async = false; s.onload = ok; s.onerror = () => { delete loaded[n]; no(new Error("could not load " + n)); }; document.head.appendChild(s); }));
function flat(msg){ dead = true; SC.mode3d = false; window.__gl3d = false; stage.classList.remove("is-gl"); gl.hidden = true; $("iso").hidden = false; $("ctrls").hidden = true; $("hint").hidden = true; const n = $("glnote"); n.textContent = "3D view unavailable" + (msg ? ": " + msg : "") + ". Showing the flat drawing."; n.hidden = false; labels.innerHTML = ""; if (panelOn) panel(false); if (SC.flat) SC.flat(); }

// ---------- how many of what, in words
const plural = (n, one, many) => fmt(n) + " " + (n === 1 ? one : many);
function words(){
  const R = SC.target; if (!R) return; const hall = R.halls > 40, nHall = Math.ceil(R.halls / 12), nB = Math.max(1, Math.min(12, Math.ceil(R.mw / 4))), inH = hall && !R.own ? " in " + nHall + " halls" : "";
  const sets = R.gens ? plural(R.gens, "genset", "gensets") + " · " : "", tt = SC.tenant ? plural(SC.tenant.racks, "rack", "racks") + " · " + plural(R.halls, "compute module", "compute modules") + " · powered by " + R.gens + " gensets" : sets + plural(nB, "battery unit", "battery units") + " · " + plural(R.halls, "compute module", "compute modules") + inH;
  if ($("counts").textContent !== tt) $("counts").textContent = tt; const bt = "Live model · " + (R.mw < 10 ? R.mw.toFixed(1).replace(/\.0$/, "") : fmt(Math.round(R.mw))) + " MW · " + (R.power ? "up to " : "") + fmt(Math.round(R.acres)) + " acres"; if ($("badge").textContent !== bt) $("badge").textContent = bt;
  const d = document.querySelector("#r-halls + .d"); if (d) { d.dataset.base = d.dataset.base || d.textContent; const base = (SC.tenant ? d.dataset.t : d.dataset.e) || d.dataset.base; d.textContent = R.own ? (R.it >= 50 ? "about 1 MW each, or halls of about 10 to 25 MW" : R.it >= 20 ? "about 1 MW each, or a building" : base) : hall ? "about 1 MW each, in " + nHall + " halls" : base; }
  { const h = $("hint"); h.dataset.base = h.dataset.base || h.textContent; h.textContent = hall ? h.dataset.base.replace("a module to look inside", "a hall to look inside") + (R.own ? "" : " Each hall holds up to 12 modules.") : h.dataset.base; }
  const open = $("openmod"); if (open) open.textContent = hall ? "Hall" : "Module";
  tags.eng.textContent = R.gens ? plural(R.run, "engine", "engines") + " + 1 spare" : "No engines needed"; tags.bat.textContent = plural(nB, "battery", "batteries"); tags.mod.textContent = hall ? plural(nHall, "hall", "halls") + " with " + fmt(R.halls) + " AI modules inside" : plural(R.halls, "AI module", "AI modules");
}
const tags = {}; ["src", "eng", "bat", "mod"].forEach(k => { const b = document.createElement(k === "mod" ? "button" : "div"); if (k === "mod") { b.type = "button"; b.title = "Look inside"; b.addEventListener("click", () => enter(1)); } b.className = "tag"; labels.appendChild(b); tags[k] = b; });

// ---------- inside: the lists beside the picture
const LEGEND = [
  ["power", "Switchboard and busway", "Power from the gas engines, run overhead to every rack",
    "Power from the gas engines enters a switchboard in the electrical room at one end. A busway runs above the racks, and a tap-off box drops a feed into each rack, so a rack can be added or swapped without new wiring."],
  ["racks", "8 AI racks", "Liquid-cooled, about " + SC.rackKW + " kW and 72 GPUs each",
    "Each rack holds compute trays, each with four GPUs and two CPUs under cold plates, plus switch trays in the middle that link all 72 GPUs as one system. Power shelves sit at the top and bottom. Choose Rack to look inside one."],
  ["manifolds", "Cold plates and manifolds", "Coolant flows to a plate on every chip and back",
    "Coolant runs from the distribution unit through headers behind the racks, up a manifold in each rack, and into a metal cold plate on every GPU and CPU. It picks up heat at the chip and returns warm, so the room needs little air cooling."],
  ["cdu", "Coolant distribution unit", "Pumps and a heat exchanger for the rack loop",
    "Pumps move coolant through the racks, and a heat exchanger hands the heat to a second loop that goes up to the roof. The two loops stay separate, so the coolant at the chips stays clean and at a steady temperature."],
  ["coolers", "Dry coolers", "Sealed loop on the roof; no evaporative water use",
    "Fans blow outside air across finned coils to cool the outer loop. It is a sealed loop, like a car radiator: no water is sprayed or evaporated, so the site does not need a water supply for cooling."],
  ["network", "Network and fiber", "Links the racks to each other and to the outside",
    "A network cabinet at the far end connects the racks to each other and, over fiber in the overhead tray, to the outside. Training and inference jobs run across many GPUs at once, so these links carry heavy traffic."],
  ["fire", "Fire suppression", "Clean-agent system, safe for electronics",
    "Cylinders hold a clean agent that is released through a pipe along the ceiling if smoke is detected. It puts out a fire without water or residue, so the equipment is not damaged."]
];
const RACK_INFO = [
  ["compute", "18 compute trays", "Each holds four GPUs and two CPUs with high-bandwidth memory. One tray is pulled out here: two GPUs sit bare on one board, the other board carries its cold plates and hoses."],
  ["switch", "9 switch trays", "Link all 72 GPUs into one system, so a large model can run across the whole rack as if it were one very large GPU."],
  ["power", "Power shelves", "Take power from the busway overhead, about " + SC.rackKW + " kW for the rack, and feed every tray. On-site engines supply it, with a battery to absorb fast swings in load."],
  ["cooling", "Direct-to-chip cooling", "Coolant runs to a cold plate on every GPU and CPU and back, through quick disconnects, so a tray can be pulled for service without draining the rack."]
];
const PLANT = { power: ["Switchboard and busway", "Power from the plant, run overhead to every rack", "Power from the plant enters a switchboard in the electrical room at one end. A busway runs above the racks, and a tap-off box drops a feed into each rack, so a rack can be added or swapped without new wiring."] };
const PLANT_RACK = { power: "Take power from the busway overhead, about " + SC.rackKW + " kW for the rack, and feed every tray. The plant supplies it, with a battery to absorb fast swings in load." };
const inp = $("inpanel"), leg = $("legend"), legK = $("legend-k"), legList = $("legend-list"); let hot = null, lock = null;
const say = document.createElement("p"); say.className = "say"; say.hidden = true; legList.before(say);
const tenantBox = document.createElement("div"); tenantBox.className = "tenant"; tenantBox.hidden = true;
tenantBox.innerHTML = '<div class="sz-k">For AI tenants</div><ul><li>Hardware sourced to your platform: the GPU generation, memory and network you choose</li><li>Power made on site and sized to the racks, with no wait for a grid connection</li><li>Liquid cooling built for dense racks, in a sealed loop with no evaporative water use</li><li>Room to grow about 1 MW at a time, one module after another</li></ul>'; legList.after(tenantBox);
const FOR_OWN = ["Your servers stay yours: standard racks, or your own delivered to the site", null, "Cooling matched to the density you choose: air, rear-door or direct-to-chip liquid, with no evaporative water use"];   // for people who bring their own
const row = (id, i, lv) => { const li = document.createElement("li"); li.tabIndex = 0; li.dataset.part = id; li.innerHTML = "<b></b><div><strong></strong><span></span><div class='more'><p></p></div></div>"; li.querySelector("b").textContent = i + 1; legList.appendChild(li);
  li.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") light(id); }); li.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") light(lock); }); li.addEventListener("click", () => { lock = lock === id ? null : id; light(lock); }); li.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lock = lock === id ? null : id; light(lock); } }); li.addEventListener("focus", () => { if (li.matches(":focus-visible")) light(id); }); li.addEventListener("blur", () => light(lock));
  const pin = document.createElement("button"); pin.type = "button"; pin.className = "pin"; pin.textContent = i + 1; pin.tabIndex = -1; labels.appendChild(pin); pin.addEventListener("click", () => { panel(true); lock = id; light(id); }); pin.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") light(id); }); pin.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") light(lock); }); return {id, lv, li, pin, set(t, d, m){ li.querySelector("strong").textContent = t; li.querySelector("span").textContent = d; li.querySelector("span").hidden = !d; li.querySelector(".more p").textContent = m; pin.setAttribute("aria-label", t); }}; };
const rows = LEGEND.map((l, i) => row(l[0], i, 1)).concat(RACK_INFO.map((l, i) => row(l[0], i, 2)));
function light(id){ if (id === hot) return; hot = id; if (V) V.hot(id); rows.forEach(r => { const on = r.id === id && lvNow() === r.lv; r.li.classList.toggle("active", on); r.pin.classList.toggle("hl", on); }); leg.classList.toggle("focused", !!id); }
const lvNow = () => V ? Math.min(V.level, 2) : 0;
// the visitor's own servers: which rack to draw, and what to say about it
const OWN_RACK = () => { const t = SC.tenant; return !t || t.type === "rack" ? null : t.type === "inf" ? {kind: "inf", n: t.per, count: Math.ceil(t.racks / t.mods)} : {kind: "sxm", n: t.per, count: Math.ceil(t.racks / t.mods)}; };
const SERVER = () => { const t = SC.tenant, o = OWN_RACK(); if (!o) return null; const inf = o.kind === "inf", air = t.dens <= 40, wet = t.dens >= 80, n = plural(t.per, "server", "servers");
  return { rack: {compute: [n + " in each rack", (inf ? "Four GPU cards in each, for serving models. One server is pulled out here with its lid off." : "Eight GPUs in each. One server is pulled out here: some of its GPUs sit bare, the others carry their heat sinks.") + " " + plural(t.per, "server", "servers") + " of this size " + (t.per === 1 ? "fits" : "fit") + " under the " + t.dens + " kW a rack you chose." + (t.type === "own" ? " Drawn as a typical 8-GPU server." : "")],
    switch: ["Network switches", "Link the servers in the rack to each other and, over fiber, to the other racks."], power: ["Power strips", "Take power from the busway overhead, about " + t.kw + " kW for the rack, and feed every server. On-site engines supply it, with a battery to absorb fast swings in load."],
    cooling: wet ? ["Direct-to-chip cooling", "At this density coolant runs to a cold plate on every chip and back, in a sealed loop."] : air ? ["Air cooling", "Cool air reaches the front of each server; the hot air is contained behind the rack and returned to the cooling units."] : ["Rear-door cooling", "A coolant coil in the back door of the rack takes the heat out of the exhaust air."]},
    h: ["", "", "One rack for your servers: about " + t.kw + " kW", inf ? "Four GPU cards in one server" : "Eight GPUs on one board", "One GPU, up close"],
    say: ["", "", "", inf ? "The lid is off: processors and memory in the middle, the GPU cards in their cages behind the drives." : "The board slides out of the chassis. Two GPUs are shown bare; the others carry the heat sinks they run with.", "This is what the site’s power is for. The cooling carries its heat out of the module and up to the roof."] }; };
function lists(){ const sv = SERVER(); const lg = SC.tenant ? SC.tenant.lg : null, pl = html.classList.contains("plant-mode") && !SC.tenant; LEGEND.forEach((l, i) => { const o = (lg && lg[l[0]]) || (pl && PLANT[l[0]]) || l.slice(1); rows[i].set(o[0], o[1], o[2]); }); RACK_INFO.forEach((l, i) => { const o = sv && sv.rack[l[0]]; rows[LEGEND.length + i].set(o ? o[0] : l[1], "", o ? o[1] : (pl && PLANT_RACK[l[0]]) || l[2]); }); const tb = $("opentray").querySelector(".lg"); tb.textContent = sv ? "Server" : "Server tray"; $("opentray").querySelector(".sm").textContent = sv ? "Server" : "Tray"; }
function heading(){
  const lv = V ? V.level : 0, hall = V && V.yard && V.yard.hall, h = leg.querySelector(".h"), n = hall ? V.yard.halls[Math.floor(V.mod[3] / 12)].n : 0;
  legK.textContent = lv <= 1 ? (hall ? "Inside a hall: one of its " + plural(n, "module", "modules") : "Inside a compute module") : lv === 2 ? "Inside a rack" : lv === 3 ? "Inside a server tray" : "One GPU";
  h.textContent = lv <= 1 ? (hall ? "About 1 MW of AI computing in each module" : "About 1 MW of AI computing in a factory-built module") : lv === 2 ? "One liquid-cooled AI rack: 72 GPUs, about " + SC.rackKW + " kW" : lv === 3 ? "Four GPUs and two CPUs on two boards" : "Two chips and eight stacks of memory in one package";
  say.hidden = lv < 3; say.textContent = lv === 3 ? "The lid is off. One board shows its bare chips; the other carries its cold plates, hoses and fittings, the way it runs. Eighteen trays like this one fill a rack." : lv === 4 ? "This is what the site’s power is for. 72 of these work as one system in a rack, and coolant takes the heat away at the chip." : "";
  { const sv = lv > 1 && SERVER(); if (sv) { h.textContent = sv.h[lv]; say.textContent = sv.say[lv]; if (lv === 3) legK.textContent = "Inside a server"; } }
  rows.forEach(r => { r.li.hidden = r.lv !== lv; }); tenantBox.hidden = lv < 2; tenantBox.querySelectorAll("li").forEach((l, i) => { l.dataset.base = l.dataset.base || l.textContent; l.textContent = (SC.tenant && FOR_OWN[i]) || l.dataset.base; }); { const few = SC.tenant ? Math.ceil(SC.tenant.racks / SC.tenant.mods) : 0; leg.querySelector(".note").textContent = (few > 8 ? "A typical module with 8 racks is drawn; yours is laid out around " + few + " racks." : "Typical layout, for illustration.") + (lv < 3 ? " Point at a part, or tap it, to learn more." : ""); } $("yb-mod").hidden = !SC.tenant;
}
// the list takes the place of the numbers while you look inside; one tap brings the numbers back
function panel(on){ if (panelOn === on) return; panelOn = on; if (EMBED) { if (inp.parentNode !== stage) stage.appendChild(inp); inp.hidden = !on; return; } $("herocopy").classList.toggle("off", on); inp.hidden = !on; if (on && !phone()) { const y = hero.getBoundingClientRect().top; if (y < -40) hero.scrollIntoView({behavior: calmly ? "auto" : "smooth", block: "start"}); } }
$("in-back").addEventListener("click", () => { panel(false); if (V && V.level && !SC.tenant) V.go(0); });
const tellHost = on => { if (parent !== window) try { parent.postMessage({acc: "mod", open: on}, location.origin); } catch (e) {} };   // embedded on a sizing page: it fades its own title text
function enter(n, i, quiet){ if (!V) return; if (n && !window.S3D.inside) { load("inside").then(() => enter(n, i, quiet)).catch(() => {}); return; } if (V.go(n, i) === false) return; if (!quiet) panel(n > 0); }
function onLevel(n){ stage.dataset.lv = n; document.querySelectorAll("#rail button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.lv === n))); lock = null; hot = undefined; light(null); heading(); lists(); tellHost(n > 0); if (!n) panel(false); else if (!autoOpen) panel(true); autoOpen = false; }
let autoOpen = false;
$("rail").addEventListener("click", e => { const b = e.target.closest("button"); if (b) enter(+b.dataset.lv); });
$("zin").addEventListener("click", () => V && V.zoom(-.32)); $("zout").addEventListener("click", () => V && V.zoom(.32)); $("zreset").addEventListener("click", () => { if (!V) return; if (V.offset) V.reset(); else if (V.level) enter(0); });
addEventListener("keydown", e => { if (e.key === "Escape" && V && V.level) enter(V.level === 1 ? 0 : V.level === 2 ? 1 : V.level - 1); });

// seen from the south-west the open ground lies to the left of the yard: that is where the signs go
const west = () => !!V && !!V.src && ((V.src.D.view || {}).d || {}).yaw < 0;
// ---------- what part of the picture nothing covers
function free(){
  const W = stage.clientWidth, H = stage.clientHeight, ph = phone(); if (html.classList.contains("docked")) return {x0: 6, x1: W - 6, y0: 6, y1: H - 6};
  if (EMBED) { if (ph) return {x0: 6, x1: W - 6, y0: V && V.level && panelOn ? H * .42 : H < 380 ? 34 : 50, y1: H - (H < 380 ? 50 : 64)}; const g = Math.max(16, Math.min(64, innerWidth * .05)), left = Math.max(0, (W - 1200) / 2) + g, x0 = V && V.level && panelOn ? left + Math.min(400, W * .4) + 24 : html.classList.contains("withcopy") ? left + Math.min(560, W * .44) + 24 : W * .04; return {x0, x1: W - 24, y0: V && V.level ? 60 : 26, y1: H - (V && V.level ? 76 : 126)}; }
  return ph ? {x0: 8, x1: W - 8, y0: V && V.level ? 52 : 10, y1: H - 66} : {x0: V && V.level ? 40 : 34, x1: W - 22, y0: V && V.level ? 66 : 26, y1: H - (V && V.level ? 84 : 128)};
}
const theme = () => { const c = getComputedStyle(root).backgroundColor.match(/[\d.]+/g).map(Number), L = (c[0] + c[1] + c[2]) / 765; return {bg: [c[0] / 255, c[1] / 255, c[2] / 255], ink: L < .5 ? [1, 1, 1] : [.047, .047, .05], dark: L < .5}; };

// ---------- start: the engine gets ready in small pieces, so the page never stands still
function begin(){
  const can = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } })(); if (!can) return flat("this browser or viewer has no WebGL2");
  const q = phone() || (navigator.hardwareConcurrency || 8) < 5 ? 0 : 1, kind = () => KIND[SC.kind] || "field";
  Promise.all(["engine", "kit", "yard", "view"].map(load).concat(load("s-" + kind()).catch(() => {}))).then(() => new Promise((ok, no) => {
    const r = stage.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); gl.width = Math.max(2, r.width * d); gl.height = Math.max(2, r.height * d); const j = window.S3D.createJob(gl, {q, keep: false}); const bit = () => { try { const t0 = performance.now(); let s; do s = j.next(); while (!s.done && !s.value && performance.now() - t0 < 14); if (s.done) ok(s.value); else setTimeout(bit, s.value ? 16 : 0); } catch (e) { no(e); } }; bit();
  })).then(E => {
    if (!E) return flat("the graphics card gave no picture");
    V = window.S3D.view(E, {canvas: gl, host: () => stage, live: !calmly, load: k => load("s-" + k), theme, free, onlevel: onLevel, onfail: m => flat(m), onhover: n => { if (n !== hot && lock == null) light(n); }});
    V.pins.push({el: tags.src, stem: 1, p: () => V.src && V.src.D.tag ? V.src.D.tag.at : null, tall: () => V.src && V.src.D.tag ? V.src.D.tag.tall == null ? 30 : V.src.D.tag.tall : 0, off: () => V.src && V.src.D.tag && V.src.D.tag.dx || 0, show: () => !V.level && !!V.src && !!V.src.D.tag}, {el: tags.eng, stem: 1, p: () => { const y = V.yard, s = y.spots.why; return [s[0], y.cls.house ? y.cls.k === "x" ? 12 : 14 : 5.5, -s[1]]; }, tall: 22, show: () => !V.level && V.yard.count.engines > 0}, {el: tags.bat, stem: 1, p: () => { const s = V.yard.spots.bat; return [s[0], 3.2, s[1]]; }, tall: () => west() ? -4 : 4, dx: -52, show: () => !V.level && V.yard.core[2] < 240}, {el: tags.mod, stem: 1, p: () => { const y = V.yard; if (y.hall) { const h = y.halls.filter(k => k.x0 < 40).pop(); return west() ? [h.x0 - 1, 9, h.z + 10] : [h.x0 + 6, 12, h.z]; } const m = y.mods.filter(k => k[0] < 12).reduce((a, b) => b[1] > a[1] ? b : a); return west() ? [m[0] - 7.4, 3.6, m[1]] : [m[0] - 6, 5.8, m[1]]; }, tall: () => west() ? -42 : 34, off: () => west() ? -999 : 0, show: () => !V.level});
    rows.forEach(r => V.pins.push({el: r.pin, p: () => { const I = window.S3D.inside; if (!I) return null; const m = V.mod, k = (r.lv === 1 ? I.pins.module : V.racks.pins)[r.id]; if (!k) return null; const h = r.lv === 1 ? [0, 0, 0] : I.racks[I.hero]; return [m[0] + h[0] + k[0], m[1] + h[1] + k[1], m[2] + h[2] + k[2]]; }, show: () => V.level === r.lv && V.settled && V.open > .95 && !(r.id === "coolers" && V.yard.hall)}));
    window.__sm = V; new IntersectionObserver(es => V.visible(es[es.length - 1].isIntersecting && !document.hidden)).observe(stage); document.addEventListener("visibilitychange", () => V.visible(!document.hidden && stage.getBoundingClientRect().bottom > 0));
    let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => V.size()); }).observe(stage); const re = () => setTimeout(() => V.retheme(), 30); document.addEventListener("ac-theme", re); new MutationObserver(re).observe(html, {attributes: true, attributeFilter: ["data-theme"]});
    SC.onchange = change; change(); return first;
  }).then(() => { if (dead) return; stage.classList.add("is-gl"); $("iso").hidden = true; $("ctrls").hidden = false; const h = $("hint"); if (!coarse) h.hidden = false; { const gone = () => h.classList.add("seen"); gl.addEventListener("pointerdown", () => setTimeout(gone, 1500), {once: true}); setTimeout(gone, 14000); } SC.mode3d = true; window.__gl3d = true; setTimeout(() => load("inside").then(() => { if (pendingOpen) { pendingOpen = false; autoOpen = true; enter(1, null, true); } }).catch(() => { document.querySelectorAll("#rail button:not([data-lv='0'])").forEach(b => { b.disabled = true; }); }), pendingOpen ? 0 : 900); }).catch(e => flat(e && e.message ? e.message : String(e)));
}
let first = null, kindNow = null, pendingOpen = false;
function change(){
  if (V && SC.tenant && OWN_RACK() && !(window.S3D.inside || {}).kinds) load("inside").then(() => load("inside2")).then(() => { if (window.S3D.inside.kinds) change(); }).catch(() => {});   // the racks for the visitor's own servers come when they are asked for
  if (!V || dead) { words(); return; } const k = KIND[SC.kind] || "field", R = SC.target; words(); lists(); if (k !== kindNow) { kindNow = k; tags.src.textContent = ""; }
  first = V.show(k, {mw: R.mw, gens: R.gens, run: R.run, genMW: R.genMW, xfmr: R.xfmr, halls: R.halls, acres: R.acres, rack: (window.S3D.inside && window.S3D.inside.kinds && OWN_RACK()) || (SC.tenant ? {kind: "std", count: Math.ceil(SC.tenant.racks / SC.tenant.mods)} : null)}).then(ok => { if (ok !== false && V.src && V.src.D.tag) tags.src.textContent = V.src.D.tag.say; V.wake(); return ok; }); if (panelOn) heading();
  if (SC.wantOpen > 0 && SC.tenant) { SC.wantOpen = 0; if (window.S3D.inside && SC.mode3d) { autoOpen = true; enter(1, null, true); } else pendingOpen = true; } else if (SC.wantOpen < 0) { SC.wantOpen = 0; pendingOpen = false; if (V.level) enter(0); }
}
// a sizing page that embeds this model docks it in a corner window when its own first screen scrolls away
addEventListener("message", e => { if (e.origin !== location.origin || !e.data || e.data.acc !== "dock") return; if (!html.dataset.wc) html.dataset.wc = html.classList.contains("withcopy") ? "1" : "0"; html.classList.toggle("docked", !!e.data.on); html.classList.toggle("withcopy", !e.data.on && html.dataset.wc === "1"); if (V) V.size(); });
lists(); words(); SC.onchange = change; begin();
})();
