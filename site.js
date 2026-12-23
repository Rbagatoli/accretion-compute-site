// Accretion Compute — small progressive enhancements. The site works without this file.
(function () {
  document.documentElement.classList.add('js');

  document.addEventListener('DOMContentLoaded', function () {
    // Mobile menu
    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.getElementById('nav');
    if (toggle && nav) {
      var setOpen = function (open) {
        toggle.setAttribute('aria-expanded', String(open));
        nav.classList.toggle('open', open);
      };
      toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
      nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setOpen(false); });
    }

    // Colour theme for the whole site (black by default). The page head sets it before paint.
    var root = document.documentElement;
    var modeButtons = [].slice.call(document.querySelectorAll('[data-theme-set]'));
    var pressTheme = function () {
      var t = root.getAttribute('data-theme');
      modeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t)); });
    };
    // A click anywhere on the switch (either dot, the gap or the rim) flips to the other colour.
    [].slice.call(document.querySelectorAll('.mode')).forEach(function (m) {
      m.addEventListener('click', function () {
        var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', t);
        try { localStorage.setItem('ac-theme', t); } catch (e) {}
        var meta = document.querySelector('meta[name=theme-color]');
        if (meta) meta.content = t === 'dark' ? '#050506' : '#ffffff';
        pressTheme();
        document.dispatchEvent(new CustomEvent('ac-theme', { detail: t }));
      });
    });
    pressTheme();

    // Top bar: a hairline and a slimmer height once the page scrolls
    var bar = document.querySelector('[data-bar]');
    if (bar) {
      var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Reveal on scroll
    var items = document.querySelectorAll('.reveal, .draw');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      items.forEach(function (el) { io.observe(el); });
    } else {
      items.forEach(function (el) { el.classList.add('in'); });
    }

    // Remember, for this tab only, the first page of the visit and the site that linked here. The contact form
    // adds it to the email, where the visitor can see it before sending. Cleared when the tab closes.
    var visit = null;
    try {
      visit = JSON.parse(sessionStorage.getItem('ac-visit') || 'null');
      if (!visit) {
        var ref = '';
        try { var r = new URL(document.referrer); if (r.hostname !== location.hostname) ref = r.hostname.replace(/^www\./, ''); } catch (err) {}
        var q = new URLSearchParams(location.search);
        visit = { page: location.pathname, from: ref || (q.get('utm_source') || '') };
        sessionStorage.setItem('ac-visit', JSON.stringify(visit));
      }
    } catch (err) { visit = null; }

    // Contact form: sent to /api/intake (see acSendForm below). If that fails, the visitor can open
    // the same message in their own email app instead.
    var form = document.querySelector('[data-mail-form]');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.reportValidity()) return;
        var data = new FormData(form);
        var g = function (k) { return String(data.get(k) || '').trim(); };
        var about = g('about') || 'General';
        var lines = ['Name: ' + g('name'), 'Company: ' + g('org'), 'Email: ' + g('email'), 'About: ' + about, '', g('message')];
        if (visit) lines.push('', '--', 'How you found us: ' + (visit.from || 'direct') + ', first page ' + visit.page);
        acSendForm(form, 'contact', {
          about: about, name: g('name'), org: g('org'), email: g('email'), message: g('message')
        }, { subject: 'Accretion Compute inquiry: ' + about, body: lines.join('\n') }, visit);
      });
    }
  });
})();

// Can canvas blur("filter") really blur here? Some browsers accept the property but ignore it, which turns the
// soft glow passes into hard white shapes. So blur one pixel and check that it spread; if not, skip those passes.
var acCanBlur = (function () {
  try {
    var c = document.createElement("canvas"); c.width = c.height = 9;
    var x = c.getContext("2d"); if (typeof x.filter !== "string") return false;
    x.filter = "blur(2px)"; x.fillRect(4, 4, 1, 1);
    return x.getImageData(2, 4, 1, 1).data[3] > 0;
  } catch (e) { return false; }
})();
// Safari (every iPhone browser is Safari underneath) can draw a soft canvas shadow as a solid white box,
// so the story's shadow glow is switched off there and the lines stay crisp.
var acNoShadow = (function () {
  var ua = navigator.userAgent || "";
  return /iP(hone|ad|od)/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
    (/Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/.test(ua));
})();

// The brand symbol (same geometry as the logo SVGs), with slowly turning rings. Used by the hero and "Three ways in".
var acSymbol = (function () {
  var uid = 0;
  return function symbol(tone) {
    var id = 'L' + (uid++), lit = tone !== 'light';
    var stops = lit ? ['#FFFFFF', '#B9BDC4', '#F3F4F6', '#8E939B', '#E6E8EB', '#A9ADB4'] : ['#050506', '#5A5E66', '#0B0C0E', '#3A3D42', '#1A1B1E', '#5A5E66'];
    var c = lit ? '#F3F4F6' : '#0B0C0E', core = lit ? '#FFFFFF' : '#050506', glow = lit ? '#D9DCE1' : '#3A3D42';
    var fade = function (d) {
      return '<linearGradient id="' + id + d + '" x1="0" y1="0" x2="' + (d === 'h' ? 1 : 0) + '" y2="' + (d === 'h' ? 0 : 1) + '"><stop offset="0" stop-color="' + c + '" stop-opacity="0"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient>';
    };
    var ring = function (cls, cx, cy, op, dur, rev) {
      return '<g class="' + cls + '"><animateTransform attributeName="transform" type="rotate" from="' + (rev ? 360 : 0) + ' 0 0" to="' + (rev ? 0 : 360) + ' 0 0" dur="' + dur + 's" repeatCount="indefinite"/>' +
        '<circle class="glow" cx="' + cx + '" cy="' + cy + '" r="100" stroke="' + glow + '" stroke-width="32" filter="url(#' + id + 'b)"/>' +
        '<circle class="ring" cx="' + cx + '" cy="' + cy + '" r="100" stroke="url(#' + id + 'p)" stroke-width="2.4" opacity="' + op + '"/></g>';
    };
    return '<svg class="sym" viewBox="-130 -130 260 260" aria-hidden="true"><defs>' + fade('h') + fade('v') +
      '<filter id="' + id + 'b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>' +
      '<filter id="' + id + 's" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<linearGradient id="' + id + 'p" gradientUnits="userSpaceOnUse" x1="-110" y1="-110" x2="110" y2="110">' +
      stops.map(function (s, i) { return '<stop offset="' + (i / 5) + '" stop-color="' + s + '"/>'; }).join('') +
      '<animateTransform attributeName="gradientTransform" type="rotate" from="0 0 0" to="360 0 0" dur="14s" repeatCount="indefinite"/></linearGradient></defs>' +
      '<g fill="none">' + ring('r1', 0, -7, .55, 26) + ring('r2', 6, 4, 1, 34, true) + ring('r3', -6, 4, .55, 30) + '</g>' +
      '<circle r="2.2" fill="' + core + '" opacity=".9"><animateMotion dur="9s" repeatCount="indefinite" path="M106 4a100 100 0 1 0-200 0a100 100 0 1 0 200 0"/></circle>' +
      '<circle r="1.6" fill="' + core + '" opacity=".5"><animateMotion dur="14s" repeatCount="indefinite" path="M-106 4a100 100 0 1 1 200 0a100 100 0 1 1-200 0"/></circle>' +
      '<rect class="fh" x="-70" y="-.8" width="140" height="1.6" fill="url(#' + id + 'h)"/>' +
      '<rect class="fv" x="-.8" y="-30" width="1.6" height="60" fill="url(#' + id + 'v)"/>' +
      '<circle class="halo" r="10" fill="' + core + '" filter="url(#' + id + 's)"/><circle class="core" r="3.5" fill="' + core + '"/></svg>';
  };
})();

// Home hero: a living logo with a glowing horizon bent around it and a few grains of dust. It follows the site colour theme.
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    var hero = document.querySelector('[data-hero]');
    var canvas = hero && hero.querySelector('.hero-canvas');
    var logo = hero && hero.querySelector('.alogo');
    if (!canvas || !canvas.getContext || !logo) return;
    var ctx = canvas.getContext('2d');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    var theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

    // An opposite-colour copy of the hero, laid on top and shown only under a soft curve (the curve is the
    // layer's CSS mask). It shares this canvas's drawing and the logo's pulse, so both copies move as one.
    var alt = null, altCanvas = null, actx = null, altLogo = null, altParts = null;
    if (hero.hasAttribute('data-hero-alt')) {
      alt = document.createElement('div'); alt.className = 'hero-alt'; alt.setAttribute('aria-hidden', 'true'); alt.inert = true;
      altCanvas = document.createElement('canvas'); altCanvas.className = 'hero-canvas'; alt.appendChild(altCanvas);
      var inner = hero.querySelector('.hero-in').cloneNode(true); alt.appendChild(inner);
      [].slice.call(alt.querySelectorAll('a, [id]')).forEach(function (n) { n.removeAttribute('id'); n.setAttribute('tabindex', '-1'); });
      hero.appendChild(alt); actx = altCanvas.getContext('2d'); altLogo = inner.querySelector('.alogo');
    }
    function opposite(t) { return t === 'dark' ? 'light' : 'dark'; }

    // The curve and the fade into the next section. w, d: the curve's size (% of the hero); s: its softness (%);
    // y: its centre (% of the hero, above the top); u: where the fade starts (px above the hero's edge);
    // t: how far it runs into the next section (px).
    var CURVE = { w: 123, d: 211, s: 23, y: -61, u: 190, t: 310 };
    var band = alt && hero.nextElementSibling, heroCue = hero.querySelector(':scope > .hero-cue');
    function ss(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function sss(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
    // Lightness L* (0-100) to a 0-1 screen value, so the fade looks even to the eye.
    function lstar(L) { var Y = L > 8 ? Math.pow((L + 16) / 116, 3) : L / 903.3; return Y <= 0.0031308 ? 12.92 * Y : 1.055 * Math.pow(Y, 1 / 2.4) - 0.055; }
    function bowl(inv, shape) {
      var a = 100 - CURVE.s, st = [];
      for (var i = 0; i <= 12; i++) { var e = ss(i / 12); st.push('rgba(0,0,0,' + (inv ? 1 - e : e).toFixed(4) + ') ' + (a + CURVE.s * i / 12).toFixed(2) + '%'); }
      return 'radial-gradient(' + shape + ', ' + st.join(', ') + ')';
    }
    function curve() {
      // On shorter screens the content sits nearer the edge, so the fade starts lower, just under the content.
      var gap = hero.getBoundingClientRect().bottom - hero.querySelector('.hero-in').getBoundingClientRect().bottom;
      var W = hero.offsetWidth, H = hero.offsetHeight, u = Math.round(Math.min(CURVE.u, Math.max(40, gap - 20))), t = CURVE.t, total = u + t, st = [];
      // The copy shows under the curve, and is solid below u px (the fade layer covers that part).
      hero.style.setProperty('--alt-mask', bowl(false, 'ellipse ' + CURVE.w + '% ' + CURVE.d + '% at 50% ' + CURVE.y + '%') + ', linear-gradient(to top, #000 ' + u + 'px, transparent ' + u + 'px)');
      hero.style.setProperty('--alt-dust', 'linear-gradient(to top, transparent ' + (u + 40) + 'px, #000 ' + (u + 220) + 'px)');
      if (!band) return;
      // The fade layer: one curve, eased in lightness, from the hero's colour at u px above the edge
      // to the next section's colour t px into it. Where the curve already shows the copy, it is cut away.
      for (var i = 0; i <= 60; i++) { var p = total * i / 60; st.push('rgba(0,0,0,' + (1 - lstar(100 * sss(p / total))).toFixed(4) + ') ' + p.toFixed(1) + 'px'); }
      var cy = CURVE.y / 100 * H - (H - u);
      band.style.setProperty('--veil', 'linear-gradient(' + st.join(', ') + '), ' + bowl(true, 'ellipse ' + (CURVE.w / 100 * W).toFixed(1) + 'px ' + (CURVE.d / 100 * H).toFixed(1) + 'px at 50% ' + cy.toFixed(1) + 'px'));
      band.style.setProperty('--veil-up', u + 'px'); band.style.setProperty('--veil-down', t + 'px');
      band.classList.add('hero-veil');
      // The scroll cue sits 30px under the hero content. It moves into the next section's layer so the fade can't cover it.
      if (heroCue) {
        if (heroCue.parentNode !== band) band.appendChild(heroCue);
        heroCue.style.top = -Math.max(gap - 30, heroCue.offsetHeight + 16) + 'px';
      }
    }

    var symbol = acSymbol;

    // Sizes are in symbol widths (S). Every point is pushed outward by a point-mass lens,
    // so the horizon and the dust bend around the logo instead of passing through it.
    var INK = { dark: [243, 244, 246], light: [11, 12, 14] };
    var LINES = [0, -0.1, 0.1], REACH = 2.6, GRAINS = innerWidth < 720 ? 110 : 240;
    // The accretion disk (horizon lines and the grains on them) is kept dim so it sits behind the logo.
    var DISK = 0.5;
    // The orbiting grains and the particles falling in are a little brighter than the lines.
    var SPARK = 2.1;
    var w, h, cx, cy, S, E, ink, on = false, last = 0, energy = 0, halo, core, glows;
    // The visitor's pointer acts as a small second mass; clicks make the core flare.
    var ptr = { x: 0, y: 0, tx: 0, ty: 0, inf: 0, want: 0 }, sym;

    function grain(fresh) {
      var life = 6 + Math.random() * 8;
      return { r: 0.5 + Math.random() * (fresh ? 1.1 : 0.35), a: Math.random() * 6.2832, v: 0.02 + Math.random() * 0.05,
        y: (Math.random() - 0.5) * 0.05, s: 0.3 + Math.random() * 0.4, o: 0.4 + Math.random() * 0.5, life: life, t: fresh ? Math.random() * life : 0 };
    }
    var dust = [];
    for (var i = 0; i < GRAINS; i++) dust.push(grain(true));
    // Background dust drifting across the whole hero, like the story section's, but sparser.
    var motes = [];
    for (i = 0; i < (innerWidth < 720 ? 80 : 175); i++) motes.push({ x: Math.random(), y: Math.random(), ph: Math.random(), o: Math.random(), s: 0.8 + Math.random() * 1.25 });
    var runners = [];
    for (i = 0; i < 8; i++) runners.push({ u: Math.random(), sp: 0.2 + Math.random() * 0.1, o: 0.4 + Math.random() * 0.2 });
    // A few fine particles fall in from around the hero, spiral down and join the orbit as dust.
    function faller(wait) {
      var far = Math.max(w || innerWidth, h || 600) * 0.6 / (S || 200);
      return { r: far * (0.7 + Math.random() * 0.3), rt: 0.5 + Math.random() * 0.35, a: Math.random() * 6.2832,
        s: 0.5 + Math.random() * 0.3, o: 0.7 + Math.random() * 0.3, t: -wait, trail: [] };
    }
    var fallers = [];

    function mount() {
      logo.innerHTML = symbol(theme) + '<div class="wm"></div>';
      var s = logo.querySelector('.sym');
      sym = s; halo = s.querySelector('.halo'); core = s.querySelector('.core'); glows = [].slice.call(s.querySelectorAll('.glow'));
      if (altLogo) {
        altLogo.innerHTML = symbol(opposite(theme)) + '<div class="wm"></div>';
        var a = altLogo.querySelector('.sym');
        altParts = { sym: a, halo: a.querySelector('.halo'), core: a.querySelector('.core'), glows: [].slice.call(a.querySelectorAll('.glow')) };
      }
    }
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), hr = hero.getBoundingClientRect();
      var c = logo.querySelector('.sym .core').getBoundingClientRect(), sym = logo.querySelector('.sym').getBoundingClientRect();
      w = hr.width; h = hr.height; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (altCanvas) { altCanvas.width = canvas.width; altCanvas.height = canvas.height; curve(); }
      cx = c.left - hr.left + c.width / 2; cy = c.top - hr.top + c.height / 2; S = sym.width; E = 0.44 * S; ink = INK[theme];
    }
    function lens(x, y) { var b = Math.hypot(x, y) || 0.001, k = (b + Math.sqrt(b * b + 4 * E * E)) / 2 / b; return [cx + x * k, cy + y * k]; }
    // The horizon and dust follow the pointer, strongest close to it and fading with distance.
    // Over the disk itself everything calms down, and the lines hugging the ring barely move,
    // so the black hole never looks bent out of shape.
    function smooth(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
    function calm() { return 0.6 + 0.4 * smooth((Math.hypot(ptr.x - cx, ptr.y - cy) - 0.45 * S) / (0.5 * S)); }
    function pull(p, most) {
      if (ptr.inf < 0.002) return p;
      // Very wide reach, so the pull is about as strong from across the page as up close.
      var dx = ptr.x - p[0], dy = ptr.y - p[1], d2 = dx * dx + dy * dy, d = Math.sqrt(d2) || 1, s2 = 9 * S * S;
      var m = ptr.inf * calm() * most * S * Math.sqrt(s2 / (d2 + s2));
      m *= 0.4 + 0.6 * smooth((Math.hypot(p[0] - cx, p[1] - cy) - 0.55 * S) / (0.6 * S));
      m = Math.min(m, d * 0.3);
      return [p[0] + dx / d * m, p[1] + dy / d * m];
    }
    function rgba(a) { return 'rgba(' + ink[0] + ',' + ink[1] + ',' + ink[2] + ',' + Math.max(0, a).toFixed(3) + ')'; }
    // A fine particle of radius r (under a pixel). Browsers draw dots this small very differently (newer Chrome
    // draws them up to 4x fainter), so it is drawn as a tiny square with the same light as the older round dot.
    function dot(x, y, r, a) {
      var c = 3.74 * r * r - 0.537 * r + 0.53, z = 1;
      if (c > 1.33) z = Math.sqrt(c / 1.3); else a *= c / 1.33;
      ctx.globalAlpha = Math.min(1, a); ctx.fillRect(x - z / 2, y - z / 2, z, z);
    }
    // Nothing is drawn behind the wordmark and headline.
    function clearAt(y) { return y < cy + 0.45 * S ? 1 : Math.max(0, 1 - (y - cy - 0.45 * S) / (0.35 * S)); }

    function frame(dt, t) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = rgba(1);
      motes.forEach(function (m) {
        var a = (0.27 + 0.48 * m.o * (0.6 + 0.4 * Math.sin(t * 1.3 + m.ph * 40))) * (theme === 'dark' ? 1 : 0.78);
        ctx.globalAlpha = a;
        ctx.fillRect(m.x * w + Math.sin(t * 0.15 + m.ph * 6) * 16, m.y * h + Math.cos(t * 0.12 + m.ph * 5) * 16, m.s, m.s);
      });
      ctx.globalAlpha = 1;
      var ease = 1 - Math.exp(-dt * 6);
      ptr.x += (ptr.tx - ptr.x) * ease; ptr.y += (ptr.ty - ptr.y) * ease;
      ptr.inf += (ptr.want - ptr.inf) * (1 - Math.exp(-dt * 3));
      var breathe = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 5.5);
      var L = Math.min(REACH * S, w * 0.46), glow = 0.75 + 0.25 * breathe;
      var grad = function (a) {
        var g = ctx.createLinearGradient(cx - L, 0, cx + L, 0);
        g.addColorStop(0, rgba(0)); g.addColorStop(0.3, rgba(a * 0.35)); g.addColorStop(0.5, rgba(a)); g.addColorStop(0.7, rgba(a * 0.35)); g.addColorStop(1, rgba(0));
        return g;
      };
      if (!window.AC_NEWBH) LINES.forEach(function (off) {
        var main = off === 0, base = (main ? 0.5 : 1) * glow * (theme === 'dark' ? 1 : 0.85);
        ctx.beginPath();
        for (var x = -L, n = 0; x <= L; x += 1.5, n++) { var p = pull(lens(x, off * S), 0.035); n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
        if (acCanBlur) { ctx.save(); ctx.strokeStyle = grad(Math.min(1, base * 3.6) * DISK); ctx.lineWidth = main ? 1.3 : 1; ctx.filter = 'blur(0.8px)'; ctx.stroke(); ctx.restore(); }
        // The line is drawn soft, about two screen pixels wide and faint, so it never snaps from one pixel row to
        // the next (a hairline does, and shows as steps along the curve). Its strength matches the old hairline.
        var dp = Math.min(window.devicePixelRatio || 1, 2), hw = (main ? 0.32 : 0.23) * dp, a1 = Math.min(1, base * 2.8) * Math.min(1, hw);
        ctx.strokeStyle = grad((1 - Math.pow(1 - a1, 4)) / 1.3 * DISK); ctx.lineWidth = 1.8 / dp; ctx.stroke();
      });
      energy = Math.max(energy, 0.45 * breathe);

      // A few grains circle the logo on flat, lensed orbits, drift outward, fade and are reborn near the ring.
      var dim = (theme === 'dark' ? 1 : 0.8) * DISK;
      ctx.fillStyle = rgba(1);
      if (!window.AC_NEWBH) dust.forEach(function (p, k) {
        p.t += dt; if (p.t > p.life) { p = dust[k] = grain(false); }
        p.a -= dt * 0.8 / Math.pow(p.r, 1.5); p.r += dt * p.v;
        var q = pull(lens(Math.cos(p.a) * p.r * S, Math.sin(p.a) * p.r * S * 0.22 + p.y * S), 0.1);
        var edge = Math.max(0, 1 - Math.abs(q[0] - cx) / L);
        var a = Math.sin(Math.PI * p.t / p.life) * p.o * edge * clearAt(q[1]) * dim * SPARK * (0.8 + 0.2 * breathe);
        if (a < 0.01) return;
        dot(q[0], q[1], p.s, a);
      });
      if (!window.AC_NEWBH) if (!fallers.length) for (i = 0; i < (innerWidth < 720 ? 4 : 7); i++) fallers.push(faller(Math.random() * 4));
      if (!window.AC_NEWBH) fallers.forEach(function (p, k) {
        p.t += dt; if (p.t < 0) return;
        // Round paths far out (so they come from every side), flattening onto the disk as they arrive.
        p.r -= dt * (0.35 + 0.35 * (p.r - p.rt)); p.a -= dt * 0.8 / Math.pow(Math.max(p.r, 0.3), 1.5);
        var f = 0.22 + 0.78 * smooth((p.r - p.rt) / 1.6);
        var q = pull(lens(Math.cos(p.a) * p.r * S, Math.sin(p.a) * p.r * S * f), 0.1);
        p.trail.unshift(q); if (p.trail.length > 12) p.trail.pop();
        if (p.r - p.rt < 0.02) {
          // Arrived: it becomes one of the orbiting grains, replacing whichever grain is faintest right now.
          var j = 0, lo = 2;
          dust.forEach(function (g, n) { var v = Math.sin(Math.PI * g.t / g.life); if (v < lo) { lo = v; j = n; } });
          var g = grain(false); g.r = p.rt; g.a = p.a; g.s = p.s; g.o = p.o; g.t = g.life * 0.5; dust[j] = g;
          fallers[k] = faller(1 + Math.random() * 5); return;
        }
        var a0 = p.o * Math.min(1, p.t / 1.2) * dim * SPARK * (0.8 + 0.2 * breathe);
        for (var m = 0; m < p.trail.length; m += 2) {
          var c = p.trail[m], a = a0 * (1 - m / 12) * clearAt(c[1]);
          if (a < 0.01) continue;
          dot(c[0], c[1], m ? p.s * 0.6 : p.s, a);
        }
      });
      // A few dim runners orbit on the two outer horizon lines, all the same way round (anticlockwise):
      // right to left along the top line, out at the left tip, back in on the bottom line at the
      // same tip and left to right along it, out at the right tip and round again.
      if (!window.AC_NEWBH) runners.forEach(function (p) {
        p.u = (p.u + dt * p.sp) % 1;
        for (var j = 0; j < 4; j++) {
          var u = p.u - j * 0.006; if (u < 0) u += 1;
          var top = u < 0.5, f = top ? u * 2 : (u - 0.5) * 2, x = (top ? 1 - 2 * f : -1 + 2 * f) * L * 0.95;
          var q = pull(lens(x, (top ? -0.1 : 0.1) * S), 0.035);
          var a = (1 - j / 4) * p.o * smooth((1 - Math.abs(x) / (L * 0.95)) / 0.2) * clearAt(q[1]) * dim;
          if (a < 0.01) continue;
          ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(q[0], q[1], j ? 0.8 : 1.1, 0, 6.2832); ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      // The logo answers the breath: its core and glow brighten with it.
      energy *= Math.exp(-dt * 1.4);
      var e = Math.min(1, energy + 0.12 * breathe);
      halo.style.opacity = (0.22 + 0.45 * e).toFixed(3); halo.style.transform = 'scale(' + (1 + 0.6 * e).toFixed(3) + ')';
      core.style.transform = 'scale(' + (1 + 0.25 * e).toFixed(3) + ')';
      glows.forEach(function (g) { g.style.opacity = (0.05 + 0.12 * e).toFixed(3); });
      // The symbol tips gently toward the pointer.
      var nx = Math.max(-1, Math.min(1, (ptr.x - cx) / (w * 0.5))), ny = Math.max(-1, Math.min(1, (ptr.y - cy) / (h * 0.5)));
      sym.style.transform = ptr.inf < 0.002 ? '' : 'perspective(700px) rotateX(' + (-ny * 2 * ptr.inf * calm()).toFixed(2) + 'deg) rotateY(' + (nx * 2 * ptr.inf * calm()).toFixed(2) + 'deg)';
      if (actx && altParts) {
        altParts.halo.style.opacity = halo.style.opacity; altParts.halo.style.transform = halo.style.transform;
        altParts.core.style.transform = core.style.transform; altParts.sym.style.transform = sym.style.transform;
        altParts.glows.forEach(function (g, n) { if (glows[n]) g.style.opacity = glows[n].style.opacity; });
        var o = INK[opposite(theme)];
        actx.setTransform(1, 0, 0, 1, 0, 0); actx.globalCompositeOperation = 'source-over';
        actx.clearRect(0, 0, altCanvas.width, altCanvas.height); actx.drawImage(canvas, 0, 0);
        actx.globalCompositeOperation = 'source-in'; actx.fillStyle = 'rgb(' + o.join(',') + ')';
        actx.fillRect(0, 0, altCanvas.width, altCanvas.height); actx.globalCompositeOperation = 'source-over';
      }
    }
    function loop(t) { if (!on) return; var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; frame(dt, t / 1000); requestAnimationFrame(loop); }

    // Follow the site colour switch
    document.addEventListener('ac-theme', function (ev) { theme = ev.detail === 'dark' ? 'dark' : 'light'; mount(); size(); if (still) frame(0, 0); });

    // Click or tap: the core flares and the dust is pushed out. The mouse itself has no effect.
    // Phones that allow it without asking (most Android): tilting the phone moves the pull.
    if (!still) {
      hero.addEventListener('pointerdown', function (e) {
        if (e.target.closest('a, button')) return;
        energy = 1;
        dust.forEach(function (p) { p.r += 0.15 + Math.random() * 0.2; });
      });
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function' && matchMedia('(pointer: coarse)').matches) {
        window.addEventListener('deviceorientation', function (e) {
          if (e.gamma == null || !w) return;
          ptr.tx = cx + Math.max(-1, Math.min(1, e.gamma / 30)) * w * 0.35;
          ptr.ty = cy + Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * S * 1.2;
          ptr.want = 0.7;
        });
      }
    }

    mount(); size();
    window.addEventListener('resize', function () { size(); if (still) frame(0, 0); });
    // Re-measure when anything in the hero changes height (fonts, text, layout), so the disk stays on the logo.
    var refit = function () { size(); if (still) frame(0, 0); };
    if ('ResizeObserver' in window) new ResizeObserver(refit).observe(hero.querySelector('.hero-in') || hero);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    if (still || !('IntersectionObserver' in window)) { frame(0, 0); return; }
    new IntersectionObserver(function (en) {
      var was = on; on = en[0].isIntersecting;
      if (on && !was) { last = performance.now(); requestAnimationFrame(loop); }
    }).observe(hero);
  });
})();

// Home "Three ways in": gas leaves the three cards and falls into a small, quiet copy of the brand symbol below
// the middle card. Real accretion: each parcel starts with some spin, settles into a tipped disk, loses its spin
// there and spirals in, dimming as it goes; the near side of the disk passes in front of the symbol.
// On every screen size (stacked cards get the hole on top). Follows the site's black/white toggle.
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    var sec = document.querySelector('.fl');
    var cv = sec && sec.querySelector('.fl-cv'), fv = sec && sec.querySelector('.fl-front'), box = sec && sec.querySelector('.fl-sym');
    var grid = sec && sec.querySelector('.grid');
    if (!cv || !cv.getContext || !fv || !box || !grid) return;
    var cards = [].slice.call(grid.querySelectorAll('.card'));
    if (cards.length !== 3) return;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ctx = cv.getContext('2d'), ftx = fv.getContext('2d');
    // Strength of the whole effect: the symbol, its horizon lines and the gas all turn down together.
    var Q = +sec.getAttribute('data-q') || 1;
    var NP = +sec.getAttribute('data-n') || 200;
    function smooth(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }

    var INK, halo, core, glows;
    function tone() {
      // the section takes the page background, which flips with the theme
      var h = getComputedStyle(sec).getPropertyValue('--bg').trim().replace('#', '');
      if (h.length === 3) h = h.replace(/./g, '$&$&');
      var lum = (parseInt(h.slice(0, 2), 16) + parseInt(h.slice(2, 4), 16) + parseInt(h.slice(4, 6), 16)) / 3;
      var T = isNaN(lum) || lum > 128 ? 'light' : 'dark';
      INK = T === 'light' ? [11, 12, 14] : [243, 244, 246];
      box.innerHTML = acSymbol(T);
      box.style.opacity = Q >= 1 || window.AC_NEWBH ? '' : Q >= 0.6 ? 0.55 + 0.45 * Q : 0.82 * Math.pow(Q / 0.6, 0.8);
      halo = box.querySelector('.halo'); core = box.querySelector('.core'); glows = [].slice.call(box.querySelectorAll('.glow'));
    }
    function rgba(al) { return 'rgba(' + INK[0] + ',' + INK[1] + ',' + INK[2] + ',' + Math.max(0, al).toFixed(3) + ')'; }

    var stacked = false, W, H, cx, cy, S, E, L, src = [], on = false, last = 0, energy = 0, seeded = false;
    function size() {
      if (getComputedStyle(cv).display === 'none') return false;
      var r = sec.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
      [cv, fv].forEach(function (c) { c.width = W * dpr; c.height = H * dpr; });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ftx.setTransform(dpr, 0, 0, dpr, 0, 0); measure(); return true;
    }
    // Side by side: the symbol sits centred under the middle card, clear of it by about its own width; cards are
    // taken left to right as they appear on screen (the CSS reorders them), not in source order.
    // Stacked (narrow screens): the symbol sits centred above the first card, in the gap under the heading.
    function measure() {
      var r = sec.getBoundingClientRect();
      src = cards.map(function (c) { var k = c.getBoundingClientRect(); return { l: k.left - r.left, r: k.right - r.left, t: k.top - r.top, b: k.bottom - r.top }; });
      stacked = Math.abs(src[0].l - src[1].l) < 8;
      src.sort(stacked ? function (a, b) { return a.t - b.t; } : function (a, b) { return a.l - b.l; });
      var m = stacked ? src[0] : src[1];
      S = box.querySelector('.sym').getBoundingClientRect().width;
      cx = (m.l + m.r) / 2; cy = stacked ? m.t - Math.max(72, S * 1.2) : m.b + Math.max(100, S * 1.1);
      box.style.left = cx + 'px'; box.style.top = cy + 'px';
      E = 0.44 * S; L = Math.min(2.8 * S, W * 0.46);
    }
    // Point-mass lens: the far side of the disk is bent up and over the hole.
    function lens(x, y, w) { var b = Math.hypot(x, y) || 0.001, k = (b + Math.sqrt(b * b + 4 * E * E)) / 2 / b; k = 1 + (k - 1) * w; return [cx + x * k, cy + y * k]; }

    // Units are symbol widths. X right, Y up out of the disk, Z away from the viewer; the disk is tipped toward us a little.
    var GM = 12, TILT = 0.22, CT = Math.sqrt(1 - TILT * TILT), RIN = 0.36;
    function scr(X, Y, Z) { return [X * S, (-Y * CT - Z * TILT) * S]; }
    // Where gas leaves each card, as [edge, from, to] in fractions along that edge: the left card's lower-right
    // corner, the middle of the middle card's bottom, the right card's lower-left corner.
    var ZONES = [[['b', 0.56, 1], ['r', 0.55, 1]], [['b', 0.13, 0.88]], [['b', 0, 0.44], ['l', 0.55, 1]]];
    // stacked: the top card sheds gas from its top edge and the upper part of its sides; the two below, up both side lanes
    var ZSTACK = [[['t', 0, 1], ['l', 0, 0.7], ['r', 0, 0.7]], [['l', 0, 1], ['r', 0, 1]], [['l', 0, 1], ['r', 0, 1]]];
    function spawn(delay) {
      var ci = Math.floor(Math.random() * 3), k = src[ci], zones = (stacked ? ZSTACK : ZONES)[ci], sx, sy, nx = 0, ny = 0;
      var len = zones.map(function (z) { return (z[2] - z[1]) * (z[0] === 'b' || z[0] === 't' ? k.r - k.l : k.b - k.t); });
      var pick = Math.random() * len.reduce(function (a, b) { return a + b; }, 0), zi = 0;
      while (zi < len.length - 1 && pick >= len[zi]) { pick -= len[zi]; zi++; }
      var z = zones[zi], f = z[1] + Math.random() * (z[2] - z[1]);
      if (z[0] === 'b') { sx = k.l + f * (k.r - k.l); sy = k.b + 4; ny = 1; }
      else if (z[0] === 't') { sx = k.l + f * (k.r - k.l); sy = k.t - 4; ny = -1; }
      else { sx = z[0] === 'r' ? k.r + 4 : k.l - 4; sy = k.t + f * (k.b - k.t); nx = z[0] === 'r' ? 1 : -1; }
      var Z = (0.5 + Math.random() * 1.6) * (Math.random() < 0.5 ? -1 : 1), X = (sx - cx) / S, Y = ((cy - sy) / S - Z * TILT) / CT;
      // each parcel carries some spin, all the same way round; capped below orbital speed so none is flung away
      var rho = Math.hypot(X, Z), rc = 0.7 + Math.random() * 1.3, vt = Math.min(Math.sqrt(GM * rc) / rho, 0.8 * Math.sqrt(GM / Math.hypot(X, Y, Z)));
      var push = 0.25 + Math.random() * 0.3;
      // stacked, the lanes are narrow: little spin, and gas rises straight up them until it nears the hole
      if (stacked) { vt *= 0.3; nx = 0; if (z[0] === 'l' || z[0] === 'r') ny = -0.6; }
      return { X: X, Y: Y, Z: Z, vX: -Z / rho * vt + nx * push, vY: -ny * push / CT, vZ: X / rho * vt,
        r0: Math.hypot(X, Y, Z), delay: delay, t: 0, s: 0.9 + Math.random() * 0.8, o: 0.55 + Math.random() * 0.4, px: null, py: null, pc: null };
    }
    function step(p, dt) {
      var r2 = p.X * p.X + p.Y * p.Y + p.Z * p.Z + 0.02, r = Math.sqrt(r2), g = -GM / (r2 * r);
      var flat = smooth((6 - r) / 3);
      // the gas settles into the disk plane, and rubbing against itself there it slowly loses its spin
      p.vX += g * p.X * dt; p.vZ += g * p.Z * dt;
      p.vY += (g * p.Y - (0.4 + 5 * flat) * p.vY - 8 * flat * p.Y) * dt;
      var drag = Math.exp(-dt * 0.1 * flat * smooth(1 - Math.abs(p.Y) / 0.4));
      p.vX *= drag; p.vZ *= drag;
      p.X += p.vX * dt; p.Y += p.vY * dt; p.Z += p.vZ * dt; p.t += dt;
      return r;
    }
    var parts = [], runners = [];
    function seed() {
      parts = []; for (var n = 0; n < NP; n++) parts.push(spawn(Math.random() * 6));
      runners = []; for (var k = 0; k < 10; k++) runners.push({ u: Math.random(), sp: 0.12 + Math.random() * 0.06, o: 0.3 + Math.random() * 0.2 });
      for (var w = 0; w < 120; w++) advance(0.05);
      seeded = true;
    }
    function advance(dt) {
      // a smaller symbol runs its clock faster, so the gas crosses the screen at the same speed at any size
      var ts = Math.max(1, 128 / S);
      parts.forEach(function (p, k) {
        if (p.delay > 0) { p.delay -= dt; return; }
        var r;
        for (var j = 0; j < 6; j++) r = step(p, dt * ts / 6);
        if (r < RIN || r > (stacked ? 26 : 10) || p.t > (stacked ? 40 : 16)) { if (r < RIN) energy = Math.min(1, energy + 0.015); parts[k] = spawn(0); }
      });
    }
    function draw(p) {
      if (p.delay > 0) return;
      var r = Math.hypot(p.X, p.Y, p.Z), q0 = scr(p.X, p.Y, p.Z), q = lens(q0[0], q0[1], smooth((p.Z + 0.3) / 0.6));
      // bright as it leaves the card, dimmer the closer it gets; quiet once it is part of the disk
      var disk = smooth((2.4 - r) / 1.3) * smooth(1 - Math.abs(p.Y) / 0.6), vh = Math.hypot(p.vX, p.vZ) || 1;
      var dop = Math.max(0.4, 1 + 0.5 * disk * (-p.vZ / vh));
      var al = p.o * smooth(p.t / 0.25) * smooth((r - RIN) / 0.3) * (0.14 + 0.86 * smooth((r - RIN) / Math.max(0.5, p.r0 - RIN))) * dop * Q;
      var c = p.Z < 0 && r < 1.4 ? ftx : ctx, x = q[0], y = q[1], sz = p.s * (1 - 0.4 * disk);
      if (p.px !== null && p.pc === c && Math.hypot(x - p.px, y - p.py) < 40) {
        c.globalAlpha = Math.min(1, al * (0.6 - 0.3 * disk)); c.strokeStyle = rgba(1); c.lineWidth = sz; c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(x, y); c.stroke();
      }
      c.globalAlpha = Math.min(1, al); c.fillStyle = rgba(1); c.beginPath(); c.arc(x, y, sz * 0.8, 0, 6.2832); c.fill();
      p.px = x; p.py = y; p.pc = c;
    }
    function frame(dt, t) {
      measure();
      ctx.clearRect(0, 0, W, H); ftx.clearRect(0, 0, W, H); ctx.lineCap = ftx.lineCap = 'round';
      var breathe = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 5.5);
      // the horizon and its two outer lines, bent around the hole like the hero's
      if (!window.AC_NEWBH) [0, -0.1, 0.1].forEach(function (off) {
        var main = off === 0, base = (main ? 0.8 : 0.35) * (0.75 + 0.25 * breathe) * Q;
        var gr = ctx.createLinearGradient(cx - L, 0, cx + L, 0);
        gr.addColorStop(0, rgba(0)); gr.addColorStop(0.3, rgba(base * 0.35)); gr.addColorStop(0.5, rgba(base)); gr.addColorStop(0.7, rgba(base * 0.35)); gr.addColorStop(1, rgba(0));
        ctx.beginPath();
        for (var x = -L, k = 0; x <= L; x += 3, k++) { var q = lens(x, off * S, 1); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
        ctx.strokeStyle = gr; ctx.lineWidth = main ? 1.1 : 0.7; ctx.stroke();
      });
      // a few grains running round the outer lines, as on the hero
      ctx.fillStyle = rgba(1);
      if (!window.AC_NEWBH) runners.forEach(function (p) {
        p.u = (p.u + dt * p.sp) % 1;
        for (var j = 0; j < 4; j++) {
          var u = p.u - j * 0.006; if (u < 0) u += 1;
          var top = u < 0.5, f = top ? u * 2 : (u - 0.5) * 2, x = (top ? 1 - 2 * f : -1 + 2 * f) * L * 0.95;
          var q = lens(x, (top ? -0.1 : 0.1) * S, 1);
          var al = (1 - j / 4) * p.o * smooth((1 - Math.abs(x) / (L * 0.95)) / 0.2);
          if (al < 0.01) continue;
          ctx.globalAlpha = al * Q; ctx.beginPath(); ctx.arc(q[0], q[1], j ? 0.8 : 1.1, 0, 6.2832); ctx.fill();
        }
      });
      advance(dt);
      parts.forEach(draw);
      ctx.globalAlpha = 1; ftx.globalAlpha = 1;
      // the core flares a little whenever gas falls in
      energy *= Math.exp(-dt * 1.2);
      var e = Math.min(1, 0.3 + energy + 0.15 * breathe);
      halo.style.opacity = (0.3 + 0.55 * e).toFixed(3); halo.style.transform = 'scale(' + (1 + 0.6 * e).toFixed(3) + ')';
      core.style.transform = 'scale(' + (1 + 0.2 * e).toFixed(3) + ')';
      glows.forEach(function (gl) { gl.style.opacity = (0.08 + 0.18 * e).toFixed(3); });
    }
    function loop(tm) { if (!on) return; var dt = Math.min(0.05, (tm - last) / 1000 || 0); last = tm; frame(dt, tm / 1000); requestAnimationFrame(loop); }
    // Wide screens only: nothing is set up until the canvases are shown, and a resize up to desktop starts it then.
    function ready() { if (!size()) return false; if (!seeded) seed(); return true; }
    tone();
    function start() {
      if (!ready()) return;
      if (still || !('IntersectionObserver' in window)) { frame(0, 0); return; }
      new IntersectionObserver(function (en) {
        var was = on; on = en[0].isIntersecting;
        if (on && !was) { last = performance.now(); requestAnimationFrame(loop); }
      }).observe(sec);
    }
    var started = false;
    function boot() { if (!started && ready()) { started = true; start(); } }
    window.addEventListener('resize', function () { if (!started) boot(); else if (size() && still) frame(0, 0); });
    document.addEventListener('ac-theme', function () { tone(); if (started && still && size()) frame(0, 0); });
    if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
  });
})();

// Energy-to-compute story (home): one scroll-driven camera from the map to the stack and the black hole.
/* "Map to stack" (preview): one continuous camera, driven by scroll.
   1. The contour map, with the chosen site glowing.
   2. The camera dives into the marker until the site plan fills the view from straight above.
   3. The camera tilts from straight down to the stack view while the plan lifts apart: the ground stays,
      the generator yard rises off it in the same place it had on the plan; the hall stays on the ground and fades
      to its dashed footprint (nothing rises and vanishes).
   4. Power grows into a full layer, then the full hall drops in from above while the stack turns at a constant rate.
   5. The home hero's black hole forms at the top, facing the viewer.
   The plan and the stack are the same 3D drawing (an orthographic camera whose pitch goes from 90 to 30
   degrees), so the handoff is one camera move, not a swap of pictures. Redraws on scroll, resize and the theme toggle;
   the ambient dust and the black hole animate gently while on screen (never with reduced motion). */
(function () {
  "use strict";
  var sec = document.querySelector(".ps-alt");
  if (!sec || sec.hasAttribute("data-own")) return; // the merged story runs from assets/blocks/story.js
  var track = sec.querySelector(".mz-track"), art = sec.querySelector(".mz-art");
  var canvas = art && art.querySelector(".cb-scene");
  if (!track || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  // where canvas blur does not work (see acCanBlur) the soft glow passes are skipped, not drawn hard
  var BLUR = acCanBlur;
  var fx = art.querySelector(".cb-fx"), fctx = fx && fx.getContext && fx.getContext("2d");
  // Phones draw every line of the story finer (map, stack and black hole): a line width set anywhere on these
  // canvases is scaled down while the section is phone-sized.
  var PHONE_LW = 0.6;
  [ctx, fctx].forEach(function (c) {
    if (!c) return;
    var d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "lineWidth");
    if (!d || !d.set) return;
    Object.defineProperty(c, "lineWidth", { configurable: true,
      get: function () { return d.get.call(this) / (phone ? PHONE_LW : 1); },
      set: function (v) { d.set.call(this, v * (phone ? PHONE_LW : 1)); } });
    // a thinner line gives off less light, so each line is drawn that much stronger: finer, not darker
    var stroke = c.stroke;
    c.stroke = function () {
      if (!phone || this.filter && this.filter !== "none") return stroke.apply(this, arguments);
      var a = this.globalAlpha; this.globalAlpha = Math.min(1, a / PHONE_LW);
      stroke.apply(this, arguments); this.globalAlpha = a;
    };
  });
  var holeBox = art.querySelector(".cb-hole");
  var slides = sec.querySelectorAll(".mz-slide");
  var ticks = sec.querySelectorAll(".mz-rail li");
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var dustC = sec.querySelector(".cb-dust"), dctx = dustC && dustC.getContext && dustC.getContext("2d");
  // Theme: the section follows the site's black/white toggle (data-theme on <html>, 'ac-theme' on document).
  var light, BG, BGC, INKC, GLK, LKA;
  function readTheme() {
    light = document.documentElement.getAttribute("data-theme") === "light";
    BG = light ? "#ffffff" : "#050506"; BGC = light ? "255,255,255" : "5,5,6";
    INKC = light ? "11,12,14" : "236,238,241";
    GLK = light ? 0.4 : 1; // glows become a soft dark halo on white
    LKA = light ? 1.3 : 1; // dark lines on white read lighter than light lines on black: lift the faint ones
  }
  readTheme();

  /* ---------- helpers ---------- */
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sstep(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function smooth(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function smoother(t) { t = c01(t); return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function P(x, y) { return { x: x, y: y }; }
  function catmull(pts, per) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      for (var j = 0; j < per; j++) {
        var t = j / per, t2 = t * t, t3 = t2 * t;
        out.push(P(
          0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        ));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function spline(arr, per) { var pts = []; for (var i = 0; i < arr.length; i += 2) pts.push(P(arr[i], arr[i + 1])); return catmull(pts, per || 24); }
  function polyLen(poly) { var L = [0]; for (var i = 1; i < poly.length; i++) L.push(L[i - 1] + Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y)); return L; }
  function pointAt(poly, L, t) {
    var d = clamp(t, 0, 1) * L[L.length - 1], i = 1;
    while (i < L.length - 1 && L[i] < d) i++;
    var seg = L[i] - L[i - 1] || 1, u = (d - L[i - 1]) / seg;
    return P(lerp(poly[i - 1].x, poly[i].x, u), lerp(poly[i - 1].y, poly[i].y, u));
  }
  function dirAt(poly, L, t) { var a = pointAt(poly, L, t - 0.003), b = pointAt(poly, L, t + 0.003), l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return P((b.x - a.x) / l, (b.y - a.y) / l); }
  function feature(poly) { return { p: poly, L: polyLen(poly) }; }
  function mapPoly(poly, A, S) { return poly.map(function (p) { return P(500 + (p.x - A.x) * S, 500 + (p.y - A.y) * S); }); }
  function yAt(poly, x) {
    for (var i = 1; i < poly.length; i++) if ((poly[i].x - x) * (poly[i - 1].x - x) <= 0) {
      var u = (x - poly[i - 1].x) / ((poly[i].x - poly[i - 1].x) || 1);
      return lerp(poly[i - 1].y, poly[i].y, u);
    }
    return poly[poly.length - 1].y;
  }

  /* =====================================================================
     THE MAP (level 0, from the map preview). The site plan sits inside it at A1, 10x closer.
     ===================================================================== */
  var A1 = P(560, 480), S1 = 10;
  var hills = [];
  for (var h0 = 0; h0 < 18; h0++) hills.push({ x: -600 + rnd() * 2200, y: -600 + rnd() * 2200, s: 70 + rnd() * 260, a: (rnd() < 0.35 ? -0.6 : 1) * (0.25 + rnd() * 0.7) });
  function field(x, y) {
    var v = 0.2 * Math.sin(x * 0.0042 + 1.3) * Math.cos(y * 0.0036 - 0.7) + 0.08 * Math.sin((x + y) * 0.0072) + 0.05 * Math.sin(x * 0.013 - y * 0.009);
    for (var i = 0; i < hills.length; i++) { var g = hills[i], dx = x - g.x, dy = y - g.y; v += g.a * Math.exp(-(dx * dx + dy * dy) / (2 * g.s * g.s)); }
    return v;
  }
  // Marching squares over a grid of field values; calls out(a, b, level) for every segment.
  function march(vals, n, m, X, Y, th, out) {
    for (var cj = 0; cj < m; cj++) for (var ci = 0; ci < n; ci++) {
      var a = vals[cj * (n + 1) + ci], b = vals[cj * (n + 1) + ci + 1], c = vals[(cj + 1) * (n + 1) + ci + 1], d = vals[(cj + 1) * (n + 1) + ci];
      var code = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (d > th ? 1 : 0);
      if (code === 0 || code === 15) continue;
      var x0 = X(ci), x1 = X(ci + 1), y0 = Y(cj), y1 = Y(cj + 1);
      var top = P(lerp(x0, x1, (th - a) / (b - a)), y0), right = P(x1, lerp(y0, y1, (th - b) / (c - b)));
      var bottom = P(lerp(x0, x1, (th - d) / (c - d)), y1), left = P(x0, lerp(y0, y1, (th - a) / (d - a)));
      var segs;
      switch (code) {
        case 1: case 14: segs = [left, bottom]; break;
        case 2: case 13: segs = [bottom, right]; break;
        case 3: case 12: segs = [left, right]; break;
        case 4: case 11: segs = [top, right]; break;
        case 5: segs = [left, top, bottom, right]; break;
        case 6: case 9: segs = [top, bottom]; break;
        case 7: case 8: segs = [left, top]; break;
        case 10: segs = [left, bottom, top, right]; break;
      }
      for (var s = 0; s < segs.length; s += 2) out(segs[s], segs[s + 1]);
    }
  }
  var contours = [], fLo = 1e9, fHi = -1e9;
  (function buildContours() {
    var x0 = -900, y0 = -900, step = 14, n = 208, vals = new Float32Array((n + 1) * (n + 1));
    for (var j = 0; j <= n; j++) for (var i = 0; i <= n; i++) {
      var v = field(x0 + i * step, y0 + j * step); vals[j * (n + 1) + i] = v; if (v < fLo) fLo = v; if (v > fHi) fHi = v;
    }
    for (var l = 1; l < 30; l++) {
      var p = new Path2D();
      march(vals, n, n, function (i) { return x0 + i * step; }, function (j) { return y0 + j * step; }, fLo + (fHi - fLo) * l / 30,
        function (a, b) { p.moveTo(a.x, a.y); p.lineTo(b.x, b.y); });
      contours.push({ path: p, major: l % 5 === 0 });
    }
  })();
  var grid = new Path2D(), gridTicks = new Path2D();
  for (var g0 = -1000; g0 <= 2000; g0 += 125) {
    grid.moveTo(g0, -1000); grid.lineTo(g0, 2000); grid.moveTo(-1000, g0); grid.lineTo(2000, g0);
    for (var tk = -1000; tk <= 2000; tk += 25) {
      var big = tk % 125 === 0 ? 7 : 3;
      gridTicks.moveTo(g0 - big, tk); gridTicks.lineTo(g0 + big, tk); gridTicks.moveTo(tk, g0 - big); gridTicks.lineTo(tk, g0 + big);
    }
  }
  var pipeMain = feature(spline([-800, 700, -300, 615, 140, 560, 360, 500, 560, 452, 790, 425, 1020, 330, 1320, 300, 1900, 170], 60));
  var pipeB = feature(spline([-800, 120, -250, 200, 150, 250, 420, 360, 540, 450], 50));
  var pipeC = feature(spline([600, 1900, 760, 1300, 860, 950, 930, 640, 1020, 330], 50));
  var pipes = [pipeMain, pipeB, pipeC];
  var river = feature(spline([-800, 920, -420, 830, -120, 900, 140, 770, 330, 800, 470, 690, 700, 730, 900, 640, 1100, 720, 1400, 610, 1900, 660], 30));
  var creeks = [
    feature(spline([330, 800, 290, 980, 380, 1180, 300, 1500], 24)), feature(spline([700, 730, 770, 900, 700, 1100, 760, 1400], 24)),
    feature(spline([-120, 900, -160, 660, -60, 470, -140, 260], 24)), feature(spline([1100, 720, 1180, 860, 1130, 1050], 24))
  ];
  var roads0 = [
    feature(spline([-800, 400, -250, 470, 200, 520, 520, 545, 820, 570, 1200, 520, 1900, 560], 30)),
    feature(spline([260, -800, 220, -100, 300, 250, 230, 520, 260, 900, 180, 1700], 30)),
    feature(spline([1500, -600, 1250, 0, 1150, 400, 1240, 800, 1200, 1700], 30))
  ];
  var track0 = feature(spline([880, -600, 870, 100, 980, 320, 1010, 520, 1100, 720], 20));
  var rail = feature(spline([-800, -40, -100, 40, 500, 110, 1000, 190, 1900, 260], 40));
  var railTies = new Path2D();
  for (var rt = 0; rt <= 1; rt += 7 / rail.L[rail.L.length - 1]) {
    var rp = pointAt(rail.p, rail.L, rt), rd = dirAt(rail.p, rail.L, rt);
    railTies.moveTo(rp.x - rd.y * 4, rp.y + rd.x * 4); railTies.lineTo(rp.x + rd.y * 4, rp.y - rd.x * 4);
  }
  var valves0 = [];
  pipes.forEach(function (f, fi) {
    [0.18, 0.37, 0.62, 0.83].forEach(function (t) {
      var p = pointAt(f.p, f.L, t + fi * 0.03);
      if (Math.hypot(p.x - A1.x, p.y - A1.y) > 90) valves0.push({ p: p, d: dirAt(f.p, f.L, t + fi * 0.03) });
    });
  });
  var wells = [];
  (function placeWells() {
    var tries = 0;
    while (wells.length < 38 && tries++ < 600) {
      var w = P(-350 + rnd() * 1700, -350 + rnd() * 1700);
      if (Math.hypot(w.x - A1.x, w.y - A1.y) < 80) continue;
      if (wells.some(function (o) { return Math.hypot(o.x - w.x, o.y - w.y) < 40; })) continue;
      var best = null, bd = 1e9;
      pipes.forEach(function (f) { f.p.forEach(function (q) { var d = Math.hypot(q.x - w.x, q.y - w.y); if (d < bd) { bd = d; best = q; } }); });
      w.kind = rnd() < 0.18 ? 2 : rnd() < 0.4 ? 1 : 0;
      if (bd < 140 && w.kind !== 2) { w.lx = best.x; w.ly = best.y; }
      wells.push(w);
    }
  })();

  /* ---------- map drawing (level units, line widths in screen px) ---------- */
  var K = 1, W = 0, H = 0, dpr = 1, phone = false, U = 1;
  function setT(t) { K = t.k; ctx.setTransform(t.k * dpr, 0, 0, t.k * dpr, t.ox * dpr, t.oy * dpr); }
  function lw(px) { ctx.lineWidth = px / K; }
  // Alphas are rounded to 3 places: a tiny value prints as "2e-7", which Safari rejects as a colour and then keeps
  // the last one (often opaque white), so the drawing turns into white blobs after scrolling back up.
  function ink(a) { var s = "rgba(" + INKC + "," + Math.min(1, Math.max(0, a * LKA)).toFixed(3) + ")"; ctx.strokeStyle = s; ctx.fillStyle = s; }
  function glow(b, a) { if (acNoShadow) return; ctx.shadowColor = "rgba(" + INKC + "," + Math.min(1, Math.max(0, (a == null ? 0.8 : a) * GLK)).toFixed(3) + ")"; ctx.shadowBlur = b * dpr; }
  function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = "transparent"; }
  function dash(on, off) { ctx.setLineDash(on ? [on / K, off / K] : []); }
  function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill ? ctx.fill() : ctx.stroke(); }
  function dot(x, y, px) { circle(x, y, px / K, true); }
  function line(pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); }
  function poly2(p, upto) {
    var n = upto == null ? p.length : Math.max(2, Math.floor(upto));
    ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
    for (var i = 1; i < n && i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
    ctx.stroke();
  }
  function bowtie(x, y, dx, dy, s) {
    var nx = -dy, ny = dx;
    ctx.beginPath();
    ctx.moveTo(x - dx * s + nx * s, y - dy * s + ny * s); ctx.lineTo(x + dx * s - nx * s, y + dy * s - ny * s);
    ctx.lineTo(x + dx * s + nx * s, y + dy * s + ny * s); ctx.lineTo(x - dx * s - nx * s, y - dy * s - ny * s); ctx.closePath();
    ctx.fillStyle = BG; ctx.fill(); ctx.stroke();
  }
  function road2(p, unitsWide, a) {
    ink(a); ctx.lineWidth = unitsWide; poly2(p);
    ctx.strokeStyle = BG; ctx.lineWidth = Math.max(unitsWide - 2.2 / K, unitsWide * 0.5); poly2(p);
  }
  function drawMap(al, p) {
    var draw = sstep(0.0, 0.035, p);
    ctx.globalAlpha = al * (0.4 + 0.6 * sstep(0, 0.04, p));
    ink(0.05); lw(0.8); ctx.stroke(grid);
    ink(0.13); lw(0.8); ctx.stroke(gridTicks);
    for (var i = 0; i < contours.length; i++) { ink(contours[i].major ? 0.26 : 0.1); lw(contours[i].major ? 1 : 0.7); ctx.stroke(contours[i].path); }
    ink(0.5); lw(1.6); poly2(river.p);
    ink(0.32); lw(0.9); creeks.forEach(function (c) { poly2(c.p); });
    roads0.forEach(function (r) { road2(r.p, 4.5 / K, 0.42); });
    ink(0.3); lw(0.9); dash(5, 4); poly2(track0.p); dash();
    ink(0.45); lw(1); poly2(rail.p); ink(0.35); lw(0.8); ctx.stroke(railTies);
    ctx.globalAlpha = al;
    ink(0.62); lw(1); dash(10, 3); poly2(pipeB.p, pipeB.p.length * draw); poly2(pipeC.p, pipeC.p.length * draw); dash();
    glow(10, 0.7); ink(0.92); lw(1.5); poly2(pipeMain.p, pipeMain.p.length * draw); noGlow();
    ink(0.8); lw(0.9);
    valves0.forEach(function (v) { bowtie(v.p.x, v.p.y, v.d.x, v.d.y, 4.5); });
    wells.forEach(function (w, i) {
      var a = sstep((i % 10) * 0.002, 0.02 + (i % 10) * 0.002, p);
      if (a <= 0) return;
      ctx.globalAlpha = al * a;
      if (w.lx != null) { ink(0.35); lw(0.7); dash(2, 3); line([w.lx, w.ly, w.x, w.y]); dash(); }
      ink(0.85); lw(1); circle(w.x, w.y, 4);
      if (w.kind === 0) dot(w.x, w.y, 1.3);
      else if (w.kind === 1) line([w.x - 7, w.y, w.x - 4, w.y, w.x + 4, w.y, w.x + 7, w.y, w.x, w.y - 7, w.x, w.y - 4, w.x, w.y + 4, w.x, w.y + 7]);
      else line([w.x - 3, w.y + 3, w.x + 3, w.y - 3]);
    });
    // the chosen site: its parcel (exactly the plan's fence) and a glowing marker
    var m = sstep(0.012, 0.035, p);
    ctx.globalAlpha = al * m;
    ink(0.45); lw(0.9); dash(3, 3); ctx.strokeRect(A1.x - 37, A1.y - 19, 74, 51); dash();
    glow(18, 1); ink(1); lw(1.5); circle(A1.x, A1.y, 7); dot(A1.x, A1.y, 2.6); noGlow();
    var ph = (p * 14) % 1;
    ink(0.55 * (1 - ph)); lw(1); circle(A1.x, A1.y, 7 + ph * 18);
    ctx.globalAlpha = 1;
  }

  /* =====================================================================
     THE SITE IN 3D. World units: x right, z down the plan (south), y up.
     Plan coordinates (the map preview's 0..1000 site plan) map to the ground as
     x = (u - 500) / 400, z = (v - 530) / 400. The ground plate is x in [-1, 1], z in [-0.8, 0.8].
     ===================================================================== */
  var ZP = 0.8, G = 0.72, HOLE_LIFT = 0.12, SYM = 0.62;
  function QX(u) { return (u - 500) / 400; }
  function QZ(v) { return (v - 530) / 400; }
  function Q(u, v, y) { return [QX(u), y || 0, QZ(v)]; }
  function D(n) { return n / 400; }

  var cam = { s: 1, ox: 0, oy: 0, sp: 1, cp: 0, sF: 0, cF: 1, mid: 0 };
  var LT = { k: 1, ax: 0, az: 0, px: 0, pz: 0, Y: 0 };
  function pj(x, y, z) {
    var X = LT.ax + LT.k * (x - LT.px), Z = LT.az + LT.k * (z - LT.pz), Hh = LT.Y + LT.k * y;
    var c = X * cam.cF - Z * cam.sF, d = X * cam.sF + Z * cam.cF;
    return [cam.ox + c * cam.s, cam.oy - (Hh - cam.mid) * cam.s * cam.cp + d * cam.s * cam.sp];
  }
  function pl(pts, close) {
    for (var i = 0; i < pts.length; i++) { var q = pj(pts[i][0], pts[i][1], pts[i][2]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
    if (close) ctx.closePath();
  }

  // ---------- geometry helpers ----------
  function ring(cx, cy, cz, r, n, plane) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2, c = r * Math.cos(a), s = r * Math.sin(a);
      out.push(plane === "xz" ? [cx + c, cy, cz + s] : plane === "zy" ? [cx, cy + s, cz + c] : [cx + c, cy + s, cz]);
    }
    return out;
  }
  function box(b, o) { o = o || {}; o.t = "box"; o.b = b; return o; }
  function lines(ls, o) { o = o || {}; o.t = "lines"; o.lines = ls; return o; }
  // A moving part: path(o) traces it at the current time NOW (seconds); dots(o, a) adds lights.
  var NOW = 0;
  function part(at, path, o) { o = o || {}; o.t = "part"; o.at = at; o.path = path; return o; }
  // Fan blades turning inside a ring on a flat top (x, z centre, height y, radius r).
  function fan(x, y, z, r, sp, o) {
    var ph = Math.random() * 6.2832;
    return part([x, z], function () {
      var a0 = ph + NOW * sp;
      for (var i = 0; i < 4; i++) {
        var a = a0 + i * 1.5708, b = a + 0.5;
        pl([[x, y, z], [x + r * 0.85 * Math.cos(a), y, z + r * 0.85 * Math.sin(a)], [x + r * 0.7 * Math.cos(b), y, z + r * 0.7 * Math.sin(b)], [x, y, z]]);
      }
    }, o);
  }
  function cyl(x, z, r, y0, y1, o) { o = o || {}; o.t = "cyl"; o.c = [x, z]; o.r = r; o.y0 = y0; o.y1 = y1; return o; }
  function offset(pts, w) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
      out.push([pts[i][0] - dz / l * w, pts[i][1], pts[i][2] + dx / l * w]);
    }
    return out;
  }
  function ladder(p0, p1, y, w, post) {
    var ls = [], c = [[p0[0], y, p0[1]], [p1[0], y, p1[1]]];
    var r1 = offset(c, w), r2 = offset(c, -w);
    ls.push(r1, r2);
    var L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(2, Math.round(L / (w * 3.4)));
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = [lerp(r1[0][0], r1[1][0], t), y, lerp(r1[0][2], r1[1][2], t)], b = [lerp(r2[0][0], r2[1][0], t), y, lerp(r2[0][2], r2[1][2], t)];
      ls.push([a, b]);
      if (post && i % post === 0) { var m = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]; ls.push([[m[0], y, m[2]], m]); }
    }
    return ls;
  }
  function rectPts(u, v, w, h, y) { return [Q(u, v, y), Q(u + w, v, y), Q(u + w, v + h, y), Q(u, v + h, y)]; }
  function boxQ(u0, v0, u1, v1, y0, y1, o) { return box([QX(u0), QX(u1), y0, y1, QZ(v0), QZ(v1)], o); }
  // Apply a point map to a list of items (boxes are re-sorted per axis, radii scaled by kr).
  function mapItems(list, f, kr) {
    return list.map(function (o) {
      if (o.b) {
        var a = f([o.b[0], o.b[2], o.b[4]]), c = f([o.b[1], o.b[3], o.b[5]]);
        o.b = [Math.min(a[0], c[0]), Math.max(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[2], c[2])];
      }
      if (o.c) { var q0 = f([o.c[0], o.y0, o.c[1]]), q1 = f([o.c[0], o.y1, o.c[1]]); o.c = [q0[0], q0[2]]; o.y0 = q0[1]; o.y1 = q1[1]; o.r *= kr; }
      if (o.lines) o.lines = o.lines.map(function (l) { return l.map(f); });
      if (o.extra) o.extra = o.extra.map(function (l) { return l.map(f); });
      if (o.at) { var t = f([o.at[0], 0, o.at[1]]); o.at = [t[0], t[2]]; }
      return o;
    });
  }
  function fence(runs, hgt, gap) {
    var ls = [];
    runs.forEach(function (r) {
      var a = Q(r[0], r[1]), b = Q(r[2], r[3]), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / gap));
      ls.push([[a[0], hgt, a[2]], [b[0], hgt, b[2]]], [[a[0], hgt * 0.5, a[2]], [b[0], hgt * 0.5, b[2]]]);
      for (var i = 0; i <= n; i++) { var x = lerp(a[0], b[0], i / n), z = lerp(a[2], b[2], i / n); ls.push([[x, 0, z], [x, hgt, z]]); }
    });
    return ls;
  }
  function bow(u, v, dx, dy, s) { // a flat valve symbol
    var nx = -dy, ny = dx;
    return [[Q(u - dx * s + nx * s, v - dy * s + ny * s), Q(u + dx * s - nx * s, v + dy * s - ny * s), Q(u + dx * s + nx * s, v + dy * s + ny * s), Q(u - dx * s - nx * s, v - dy * s - ny * s), Q(u - dx * s + nx * s, v - dy * s + ny * s)]];
  }
  function clipRuns(pl1) { // keep the parts of a plan polyline that lie on the plate
    var runs = [], cur = [];
    pl1.forEach(function (p) {
      var x = QX(p.x), z = QZ(p.y);
      if (Math.abs(x) <= 1 && Math.abs(z) <= ZP) cur.push([x, 0, z]);
      else { if (cur.length > 1) runs.push(cur); cur = []; }
    });
    if (cur.length > 1) runs.push(cur);
    return runs;
  }

  /* ---------- GROUND: the site plan itself (plan positions, unscaled) ---------- */
  var pipe1 = mapPoly(pipeMain.p, A1, S1), pipeB1 = mapPoly(pipeB.p, A1, S1);
  var salesY = yAt(pipe1, 480);
  var gens = [340, 382, 424, 466, 508];
  var gasPlan = [P(222, 412), P(222, 380), P(420, 380), P(420, 406), P(445, 420), P(470, 420), P(545, 420), P(545, 357), P(560, 357)];
  var gasPath = feature(gasPlan), powerPath = feature([P(690, 357), P(690, 400), P(735, 400), P(755, 470), P(755, 620)]);

  // Local contours: the map's own terrain around the site, four times finer (every fourth line is a map line).
  var cMinor = [], cMid = [], cMajor = [];
  (function localContours() {
    var n = 160, m = 128, st = 2 / n, vals = new Float32Array((n + 1) * (m + 1)), lo = 1e9, hi = -1e9;
    for (var j = 0; j <= m; j++) for (var i = 0; i <= n; i++) {
      var v = field(A1.x + (-1 + i * st) * 40, A1.y + 3 + (-ZP + j * st) * 40); vals[j * (n + 1) + i] = v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    var stepL = (fHi - fLo) / 120;
    for (var l = Math.ceil((lo - fLo) / stepL); l <= Math.floor((hi - fLo) / stepL); l++) {
      var bucket = l % 20 === 0 ? cMajor : l % 4 === 0 ? cMid : cMinor;
      march(vals, n, m, function (i) { return -1 + i * st; }, function (j) { return -ZP + j * st; }, fLo + l * stepL, function (a, b) {
        var mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2, u = 500 + mx * 400, v = 530 + mz * 400;
        if (u > 118 && u < 882 && v > 278 && v < 812) return; // graded inside the fence
        if (Math.abs(u - 475) < 24 && v > 790) return; // access road
        bucket.push([[a.x, 0, a.y], [b.x, 0, b.y]]);
      });
    }
  })();

  function pumpjackOld() { // built along x in the stacked-layers units (wellhead at x 0.77), then mapped onto the plan
    var k = [], zp = 0, z1 = zp - 0.035, z2 = zp + 0.035;
    [z1, z2].forEach(function (z) { k.push([[0.42, 0.025, z], [0.5, 0.24, zp], [0.6, 0.025, z]]); });
    var hh = [], hh2 = [];
    for (var i = 0; i <= 10; i++) { var a = -0.9 + 1.8 * i / 10; hh.push([0.72 + 0.05 * Math.cos(a), 0.25 + 0.1 * Math.sin(a), zp - 0.014]); hh2.push([0.72 + 0.05 * Math.cos(a), 0.25 + 0.1 * Math.sin(a), zp + 0.014]); }
    k.push(ring(0.3, 0.085, z2 + 0.012, 0.05, 24), ring(0.3, 0.085, z1 - 0.012, 0.05, 24));
    return [
      box([0.2, 0.84, 0, 0.025, zp - 0.07, zp + 0.07], { sx: 6, glow: true }),
      box([0.24, 0.36, 0.025, 0.1, zp - 0.03, zp + 0.03], {}),
      lines(k, { at: [0.52, zp + 0.01], glow: true }),
      box([0.74, 0.8, 0.025, 0.07, zp - 0.03, zp + 0.03], {})
    ];
  }
  var PJ = 0.55;
  function pjMap(p) { return [QX(222 + (0.77 - p[0]) * 400 * PJ), p[1] * PJ, QZ(420) + p[2] * PJ]; }
  var pumpjack = mapItems(pumpjackOld(), pjMap, PJ);
  // The walking beam rocks on the samson post (one stroke every 1.8 s), driven by the cranks through the pitman arms.
  pumpjack.push(part([pjMap([0.52, 0, 0.011])[0], pjMap([0.52, 0, 0.011])[2]], function () {
    var w = NOW * 2 * Math.PI / 1.8, th = 0.11 * Math.sin(w), c = Math.cos(th), s = Math.sin(th);
    function r(x, y, z) { return pjMap([0.5 + (x - 0.5) * c - (y - 0.25) * s, 0.25 + (x - 0.5) * s + (y - 0.25) * c, z]); }
    var zs = [-0.014, 0.014], i, a;
    zs.forEach(function (z) {
      pl([r(0.28, 0.235, z), r(0.73, 0.235, z), r(0.73, 0.262, z), r(0.28, 0.262, z)], true);
      var hh = [];
      for (i = 0; i <= 10; i++) { a = -0.9 + 1.8 * i / 10; hh.push(r(0.72 + 0.05 * Math.cos(a), 0.25 + 0.1 * Math.sin(a), z)); }
      pl(hh);
    });
    pl([r(0.28, 0.262, -0.014), r(0.28, 0.262, 0.014)]); pl([r(0.73, 0.262, -0.014), r(0.73, 0.262, 0.014)]);
    var hb = r(0.77, 0.25, 0); pl([hb, pjMap([0.77, 0.07, 0])]);
    var pin = [0.3 + 0.04 * Math.cos(w), 0.085 - 0.04 * Math.sin(w)], tail = r(0.3, 0.235, 0);
    [-0.047, 0.047].forEach(function (z) {
      pl([pjMap([0.3, 0.085, z]), pjMap([pin[0], pin[1], z])]);
      pl([pjMap([pin[0], pin[1], z]), tail]);
    });
  }, { glow: true }));

  var FL = Q(345, 340), FH = 0.3;
  var gnd = [
    lines(cMinor, { flat: true, faint: true, a: 0.32 }),
    lines(cMid, { flat: true, faint: true, a: 0.6 }),
    lines(cMajor, { flat: true, faint: true }),
    lines(clipRuns(pipeB1), { flat: true, dash: true, a: 0.75 }),
    lines(clipRuns(pipe1), { flat: true, glow: true }),
    // access road and the inner road (both edges) with a faint centre line
    lines([offset([Q(475, 850), Q(475, 610), Q(300, 610), Q(300, 575)], D(13)), offset([Q(475, 850), Q(475, 610), Q(300, 610), Q(300, 575)], -D(13)),
      offset([Q(475, 690), Q(615, 690)], D(11)), offset([Q(475, 690), Q(615, 690)], -D(11))], { flat: true, a: 0.6 }),
    lines([[Q(475, 850), Q(475, 610), Q(300, 610), Q(300, 590)]], { flat: true, dash: true, faint: true, a: 0.6 }),
    // well pad, tank berm, transformer-yard fence, parking
    lines([rectPts(160, 320, 220, 250)], { flat: true, closed: true, glow: true, a: 0.7 }),
    lines([rectPts(172, 492, 108, 58)], { flat: true, closed: true, dash: true, faint: true }),
    lines([rectPts(710, 330, 130, 140)], { flat: true, closed: true, dash: true, faint: true, a: 0.8 }),
    lines([rectPts(520, 640, 92, 76)].concat([535, 550, 565, 580, 595].map(function (u) { return [Q(u, 640), Q(u, 664)]; }), [535, 550, 565, 580, 595].map(function (u) { return [Q(u, 692), Q(u, 716)]; })), { flat: true, closed: false, a: 0.55 }),
    lines([[Q(520, 640), Q(612, 640)], [Q(520, 716), Q(612, 716)]], { flat: true, a: 0.55 }),
    // flow lines on the ground: separator drain, flare line, flare radius, gas line, header, sales tie-in, power cable
    lines([[Q(405, 440), Q(405, 521), Q(272, 521)]], { flat: true, dash: true, faint: true }),
    lines([[Q(430, 400), Q(430, 340), Q(352, 340)]], { flat: true, faint: true, a: 0.9 }),
    lines([ring(FL[0], 0, FL[2], D(34), 48, "xz")], { flat: true, dash: true, faint: true }),
    lines([gasPlan.map(function (p) { return Q(p.x, p.y); }), [Q(545, 357), Q(545, 525)]], { flat: true, glow: true, a: 0.95 }),
    lines([[Q(480, 412), Q(480, salesY)]].concat(bow(480, 300, 0, 1, 5), bow(515, 420, 1, 0, 6)), { flat: true, a: 0.8 }),
    lines([[Q(755, 445), Q(755, 620)]], { flat: true, glow: true, a: 0.9 }),
    lines([[Q(900, 700), Q(767, 700)]], { flat: true, dash: true, a: 0.8 }),
    // what is left on the ground once the yard and the hall lift off (appears with the lift)
    lines([rectPts(556, 336, 128, 210), rectPts(633, 620, 134, 100)], { flat: true, closed: true, dash: true, faint: true, vis: "ghost" }),
    lines([[Q(545, 525), Q(545, 560), Q(876, 560), Q(876, 818)]], { flat: true, dash: true, glow: true, vis: "ghost" }),
    // fence with posts and a gate
    lines(fence([[462, 800, 130, 800], [130, 800, 130, 290], [130, 290, 870, 290], [870, 290, 870, 800], [870, 800, 488, 800]], 0.03, 0.09), { faint: true, at: [0, 0.82] }),
    lines([[Q(462, 800), Q(462, 800, 0.045)], [Q(488, 800), Q(488, 800, 0.045)]], { at: [QX(475), QZ(800)] }),
    // tanks, separator, meter, fibre handhole
    cyl(QX(200), QZ(521), D(20), 0, 0.075, { extra: [ring(QX(200), 0.075, QZ(521), D(13), 28, "xz")] }),
    cyl(QX(252), QZ(521), D(20), 0, 0.075, { extra: [ring(QX(252), 0.075, QZ(521), D(13), 28, "xz")] }),
    boxQ(395, 400, 445, 440, 0, 0.012, { sx: 4 }),
    cyl(QX(420), QZ(420), D(13), 0.012, 0.13, { glow: true, extra: [[Q(420, 420, 0.13), Q(420, 420, 0.16)]] }),
    boxQ(470, 412, 490, 428, 0, 0.03, { extra: [[Q(470, 428, 0.03), Q(490, 412, 0.03)]] }),
    boxQ(814, 694, 826, 706, 0, 0.008, {}),
    // the flare stack with guy wires
    cyl(FL[0], FL[2], D(3), 0, FH, { glow: true }),
    cyl(FL[0], FL[2], D(5.5), FH, FH + 0.016, { glow: true }),
    lines([[[FL[0], FH * 0.8, FL[2]], Q(345, 312)], [[FL[0], FH * 0.8, FL[2]], Q(321, 354)], [[FL[0], FH * 0.8, FL[2]], Q(369, 354)]], { faint: true, at: [FL[0], FL[2]] })
  ].concat(pumpjack);

  /* ---------- POWER: the generator yard, built at plan positions; it rises and grows 2.5x into a layer ---------- */
  var KP = 2.5, PV = [0.48, -0.235];
  var GH = 0.06; // generator height at plan scale
  var pow = [];
  gens.forEach(function (y, gi) {
    var ex = [];
    for (var gx = 664; gx <= 677; gx += 3) ex.push([Q(gx, y + 4, GH), Q(gx, y + 30, GH)]);
    ex.push(rectPts(604, y + 5, 22, 24, GH), rectPts(630, y + 5, 22, 24, GH));
    ex.push(ring(QX(615), GH, QZ(y + 17), D(7), 18, "xz"), ring(QX(641), GH, QZ(y + 17), D(7), 18, "xz"));
    pow.push(boxQ(560, y, 680, y + 34, 0, GH, { sx: 6, sh: 2, inset: 0.008, extra: ex, glow: true }));
    // the two radiator fans on top turn (fan() is placed by the box's centre so it draws just after it)
    [615, 641].forEach(function (fxu) {
      var f = fan(QX(fxu), GH, QZ(y + 17), D(7), 5 + gi * 0.4);
      f.at = [QX(620), QZ(y + 17)]; pow.push(f);
    });
    pow.push(cyl(QX(585), QZ(y + 17), D(6), GH, GH + 0.045, { extra: [ring(QX(585), GH + 0.045, QZ(y + 17), D(3.5), 14, "xz")] }));
    pow.push(lines([[Q(545, y + 17), Q(560, y + 17)], [Q(680, y + 17), Q(690, y + 17)]], { flat: true, glow: true }));
    pow.push(boxQ(556, y - 3, 684, y + 37, 0, 0.004, { vis: "lod", bias: -0.2 }));
  });
  [350, 405].forEach(function (ty) {
    pow.push(boxQ(725, ty, 759, ty + 28, 0, 0.05, { sx: 6, sh: 3, glow: true, extra: [rectPts(728, ty + 4, 28, 20, 0.05)] }));
    pow.push(boxQ(728, ty + 28, 756, ty + 35, 0, 0.038, { sx: 8 }));
    pow.push(cyl(QX(734), QZ(ty + 8), D(2.6), 0.05, 0.075, {}));
    pow.push(cyl(QX(750), QZ(ty + 8), D(2.6), 0.05, 0.075, {}));
    pow.push(box([QX(727), QX(757), 0.05, 0.062, QZ(ty + 18), QZ(ty + 24)], { vis: "lod" }));
  });
  pow.push(boxQ(780, 345, 824, 445, 0, 0.055, { sz: 8, sx: 2, sh: 3, inset: 0.006, glow: true, extra: [[Q(790, 350, 0.055), Q(790, 440, 0.055)], [Q(814, 350, 0.055), Q(814, 440, 0.055)]] }));
  pow.push(lines([[Q(690, 357), Q(690, 525)], [Q(690, 400), Q(722, 400)], [Q(759, 364), Q(780, 364)], [Q(759, 419), Q(780, 419)]], { flat: true, glow: true }));
  // power out: a short tray from the switchgear to the riser that feeds the hall
  pow.push(lines(ladder([QX(802), QZ(345)], [QX(802), QZ(311)], 0.04, D(4), 0).concat(ladder([QX(802), QZ(311)], [QX(815), QZ(311)], 0.04, D(4), 0), [[Q(815, 311, 0.04), Q(815, 311, 0)]]), { at: [QX(808), QZ(330)], glow: true }));
  // gas into the yard from its riser, the manifold along the generators, and a conditioning skid (closer detail)
  pow.push(lines([[Q(842.4, 551.2), Q(552, 551.2), Q(552, 352)]], { flat: true, glow: true, vis: "lod" }));
  pow.push(boxQ(712, 486, 830, 530, 0, 0.022, { sx: 7, vis: "lod" }));
  pow.push(cyl(QX(736), QZ(508), D(9), 0.022, 0.08, { vis: "lod" }));
  pow.push(cyl(QX(762), QZ(508), D(9), 0.022, 0.08, { vis: "lod" }));
  pow.push(lines([[Q(712, 508, 0.04), Q(700, 508, 0.04), Q(700, 551, 0.04), Q(700, 551, 0)], [Q(790, 498, 0.022), Q(790, 498, 0.05), Q(820, 498, 0.05), Q(820, 498, 0.022)]], { at: [QX(760), QZ(520)], vis: "lod" }));
  pow.push(lines([[Q(842.4, 551.2), Q(842.4, 551.2, 0.03)]], { at: [QX(842), QZ(551)], vis: "lod" }));

  /* ---------- HALL: the map preview's server hall (its 0..1000 hall plan), built at full size.
     On the site plan it sits shrunk to the hall building's footprint, roof on; it grows into the full layer. ---------- */
  var KH = 0.93 / 400, HPLAN = [0.5, 0.35], HK0 = (1 / 6) / 400 / KH; // 0.179
  function HX(x) { return (x - 500) * KH; }
  function HZ(y) { return (y - 500) * KH; }
  function Hp(x, y, h) { return [HX(x), h || 0, HZ(y)]; }
  function hrect(x, y, w, hh, h) { return [Hp(x, y, h), Hp(x + w, y, h), Hp(x + w, y + hh, h), Hp(x, y + hh, h)]; }
  function hbox(x0, y0, x1, y1, h0, h1, o) { return box([HX(x0), HX(x1), h0, h1, HZ(y0), HZ(y1)], o); }
  var WX0 = HX(100), WX1 = HX(900), WZ0 = HZ(200), WZ1 = HZ(800), WH = 0.27, WT = 0.02, RH = 0.16;
  var pods = [280, 432, 584], RACKS = 22;
  var hall = [];
  // Status lights on the face of a rack row that faces the camera: some steady, some blinking with traffic.
  function rackLights(ry) {
    var L = [], x0 = HX(236), x1 = HX(764), z0 = HZ(ry), z1 = HZ(ry + 30);
    for (var r = 0; r < RACKS; r++) for (var n = 0; n < 3; n++) {
      L.push({ x: lerp(x0, x1, (r + 0.3 + 0.4 * Math.random()) / RACKS), y: RH * (0.12 + 0.76 * (Math.floor(Math.random() * 7) + 0.5) / 7),
        ph: Math.random() * 100, sp: Math.random() < 0.6 ? 2 + Math.random() * 7 : 0, lo: 0.25 + Math.random() * 0.3 });
    }
    return part([(x0 + x1) / 2, (z0 + z1) / 2], null, { vis: "inner", dots: function (o, a) {
      var zf = cam.cF > 0 ? z1 : z0, base = ctx.globalAlpha, sz = Math.max(0.8, Math.min(2.6, cam.s * LT.k * 0.006));
      ctx.fillStyle = "rgb(" + INKC + ")";
      for (var i = 0; i < L.length; i += sz < 1.4 ? 3 : 1) { // a third of them when the hall is drawn small
        var l = L[i], v = l.sp ? (Math.sin(NOW * l.sp + l.ph) > 0.2 ? 1 : l.lo) : 0.8, q = pj(l.x, l.y, zf);
        ctx.globalAlpha = base * Math.min(1, a * 1.6) * v;
        ctx.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
      }
      ctx.globalAlpha = base;
    } });
  }
  (function () {
    var tiles = [];
    for (var gx = 156; gx < 900; gx += 48) tiles.push([Hp(gx, 208), Hp(gx, 792)]);
    for (var gy = 256; gy < 800; gy += 48) tiles.push([Hp(108, gy), Hp(892, gy)]);
    hall.push(lines(tiles, { flat: true, faint: true, a: 0.45, vis: "inner" }));
    hall.push(lines([hrect(108, 208, 784, 584)], { flat: true, closed: true, faint: true }));
    hall.push(lines([[Hp(830, 164), Hp(830, 200)]], { flat: true, glow: true }));
    hall.push(lines([[Hp(930, 680), Hp(900, 680)]], { flat: true, dash: true, a: 0.8 }));
    hall.push({ t: "wall", side: "x0" }, { t: "wall", side: "x1" }, { t: "wall", side: "z0" }, { t: "wall", side: "z1" });
    // cooling units along both long walls
    for (var c = 0; c < 5; c++) {
      var cy = 248 + c * 98;
      [[112, 142]].concat(c < 4 ? [[858, 888]] : []).forEach(function (xx) {
        var fxc = (xx[0] + xx[1]) / 2;
        hall.push(hbox(xx[0], cy, xx[1], cy + 66, 0, 0.15, { sz: 3, vis: "inner", extra: [ring(HX(fxc), 0.15, HZ(cy + 18), 9 * KH, 18, "xz"), ring(HX(fxc), 0.15, HZ(cy + 48), 9 * KH, 18, "xz")] }));
        [18, 48].forEach(function (dz) {
          var f = fan(HX(fxc), 0.15, HZ(cy + dz), 9 * KH, 4, { vis: "inner" });
          f.at = [HX(fxc), HZ(cy + 33)]; hall.push(f);
        });
      });
    }
    // pods: two rows of racks, a contained hot aisle between them, PDUs at the head of each row
    pods.forEach(function (y0, pi) {
      hall.push(lines([hrect(200, y0 - 4, 596, 94)], { flat: true, closed: true, faint: true, vis: "inner" }));
      [y0, y0 + 56].forEach(function (ry) {
        hall.push(hbox(236, ry, 764, ry + 30, 0, RH, { sx: RACKS, sh: 7, inset: 0.012, glow: pi === 1, vis: "inner" }));
        hall.push(rackLights(ry));
        hall.push(hbox(206, ry, 232, ry + 30, 0, RH, { sh: 3, vis: "inner" }));
      });
      hall.push(hbox(236, y0 + 30, 764, y0 + 56, RH, RH + 0.012, { tx: 11, bias: 0.12, vis: "inner" }));
      hall.push(hbox(232, y0 + 30, 236, y0 + 56, 0, RH, { sz: 2, bias: 0.12, vis: "inner" }));
      hall.push(hbox(764, y0 + 30, 768, y0 + 56, 0, RH, { sz: 2, bias: 0.12, vis: "inner" }));
    });
    // overhead: busway from the power entry round to the PDUs, cable ladders, fibre to the meet-me rack
    var bus = [[Hp(830, 164, 0.22), Hp(830, 236, 0.22), Hp(172, 236, 0.22), Hp(172, 700, 0.22)], [Hp(830, 164, 0), Hp(830, 164, 0.22)]];
    pods.forEach(function (y) { bus.push([Hp(172, y + 15, 0.22), Hp(219, y + 15, 0.22), Hp(219, y + 15, RH)], [Hp(172, y + 71, 0.22), Hp(219, y + 71, 0.22), Hp(219, y + 71, RH)]); });
    hall.push(lines(bus, { front: 39, glow: true, vis: "inner" }));
    var lad = [];
    [330, 500, 670].forEach(function (lx) { lad = lad.concat(ladder([HX(lx), HZ(224)], [HX(lx), HZ(700)], 0.23, 4 * KH, 0)); });
    hall.push(lines(lad, { front: 40, faint: true, vis: "inner" }));
    hall.push(lines(ladder([HX(220), HZ(700)], [HX(840), HZ(700)], 0.23, 4 * KH, 0), { front: 41, faint: true, vis: "inner" }));
    hall.push(lines([[Hp(900, 680, 0.1), Hp(854, 680, 0.1), Hp(854, 680, 0.16)]], { front: 38, dash: true, vis: "inner" }));
    hall.push(hbox(838, 666, 854, 694, 0, RH, { sh: 4, vis: "inner" }));
    // loading bay outside the south wall
    hall.push(hbox(560, 806, 680, 832, 0, 0.02, { sx: 4 }));
    // the roof, as the site plan shows it: inner line, ridge, two rows of roof units (fades away as the hall opens)
    var roofEx = [hrect(118, 218, 764, 564, WH + 0.008), [Hp(118, 500, WH + 0.008), Hp(882, 500, WH + 0.008)]];
    hall.push(box([WX0, WX1, WH, WH + 0.008, WZ0, WZ1], { vis: "roof", key: 900, extra: roofEx }));
    for (var ru = 0; ru < 5; ru++) {
      [272, 644].forEach(function (ry) {
        var x0 = 176 + ru * 132;
        hall.push(hbox(x0, ry, x0 + 96, ry + 72, WH + 0.008, WH + 0.04, { vis: "roof", key: 901 + ru * 0.01 + ry * 1e-5, extra: [ring(HX(x0 + 48), WH + 0.04, HZ(ry + 36), 21.6 * KH, 20, "xz")] }));
        hall.push(fan(HX(x0 + 48), WH + 0.04, HZ(ry + 36), 21.6 * KH, 2.5, { vis: "roof", key: 901.005 + ru * 0.01 + ry * 1e-5 }));
      });
    }
  })();
  function wallItem(side) {
    var back = side === "x0" ? cam.sF > 0 : side === "x1" ? cam.sF < 0 : side === "z0" ? cam.cF > 0 : cam.cF < 0;
    var h = back ? WH : 0.05, b;
    if (side === "x0") b = [WX0, WX0 + WT, 0, h, WZ0, WZ1];
    else if (side === "x1") b = [WX1 - WT, WX1, 0, h, WZ0, WZ1];
    else if (side === "z0") b = [WX0, WX1, 0, h, WZ0, WZ0 + WT];
    else b = [WX0, WX1, 0, h, WZ1 - WT, WZ1];
    return { o: box(b, { faint: back }), key: back ? -50 : 60 };
  }

  var LAY = [
    { items: gnd, plate: [-1, 1, -0.03, 0, -ZP, ZP] },
    { items: pow, plate: [PV[0] - 1 / KP, PV[0] + 1 / KP, -0.03 / KP, 0, PV[1] - ZP / KP, PV[1] + ZP / KP] },
    { items: hall, plate: [-1, 1, -0.03, 0, -ZP, ZP] },
    { items: [], plate: null }
  ];
  // Per-layer transforms: x_world = ax + k * (x - px), same for z; y_world = Y + k * y.
  function setLayer(i, w, Y) {
    LT.Y = Y;
    if (i === 1) { LT.k = lerp(1, KP, w); LT.px = PV[0]; LT.pz = PV[1]; LT.ax = lerp(PV[0], 0, w); LT.az = lerp(PV[1], 0, w); }
    else if (i === 2) { LT.k = lerp(HK0, 1, w); LT.px = 0; LT.pz = 0; LT.ax = lerp(HPLAN[0], 0, w); LT.az = lerp(HPLAN[1], 0, w); }
    else { LT.k = 1; LT.px = 0; LT.pz = 0; LT.ax = 0; LT.az = 0; }
  }
  function world(x, y, z) { return [LT.ax + LT.k * (x - LT.px), LT.Y + LT.k * y, LT.az + LT.k * (z - LT.pz)]; }

  // ---------- item drawing on the canvas ----------
  function boxFaces(b) {
    var x0 = b[0], x1 = b[1], y0 = b[2], y1 = b[3], z0 = b[4], z1 = b[5], xf = cam.sF > 0 ? x1 : x0, zf = cam.cF > 0 ? z1 : z0;
    pl([[xf, y0, z0], [xf, y0, z1], [xf, y1, z1], [xf, y1, z0]], true);
    pl([[x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf]], true);
    pl([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], true);
  }
  function boxExtras(o) {
    var b = o.b, x0 = b[0], x1 = b[1], y0 = b[2], y1 = b[3], z0 = b[4], z1 = b[5], xf = cam.sF > 0 ? x1 : x0, zf = cam.cF > 0 ? z1 : z0, i, t, ins = o.inset || 0;
    for (i = 1; i < (o.sx || 0); i++) { t = lerp(x0, x1, i / o.sx); pl([[t, y0 + ins, zf], [t, y1 - ins, zf]]); }
    for (i = 1; i < (o.sz || 0); i++) { t = lerp(z0, z1, i / o.sz); pl([[xf, y0 + ins, t], [xf, y1 - ins, t]]); }
    for (i = 1; i < (o.sh || 0); i++) { t = lerp(y0, y1, i / o.sh); pl([[x0 + ins, t, zf], [x1 - ins, t, zf]]); pl([[xf, t, z0 + ins], [xf, t, z1 - ins]]); }
    for (i = 1; i < (o.tx || 0); i++) { t = lerp(x0, x1, i / o.tx); pl([[t, y1, z0], [t, y1, z1]]); }
    if (o.extra) for (i = 0; i < o.extra.length; i++) pl(o.extra[i]);
  }
  function cylFaces(o) {
    var x = o.c[0], z = o.c[1], r = o.r, n = 22, i, a, pts = [];
    var a0 = Math.atan2(-cam.sF, cam.cF);
    for (i = 0; i <= n; i++) { a = a0 + Math.PI + Math.PI * i / n; pts.push([x + r * Math.cos(a), o.y1, z + r * Math.sin(a)]); }
    for (i = 0; i <= n; i++) { a = a0 + Math.PI * i / n; pts.push([x + r * Math.cos(a), o.y0, z + r * Math.sin(a)]); }
    pl(pts, true);
  }
  function cylExtras(o) {
    var x = o.c[0], z = o.c[1], r = o.r, n = 22, i, a, pts = [], a0 = Math.atan2(-cam.sF, cam.cF);
    for (i = 0; i <= n; i++) { a = a0 + Math.PI * i / n; pts.push([x + r * Math.cos(a), o.y1, z + r * Math.sin(a)]); }
    pl(pts);
    if (o.extra) for (i = 0; i < o.extra.length; i++) pl(o.extra[i]);
  }
  function linesPath(o) { for (var i = 0; i < o.lines.length; i++) pl(o.lines[i], o.closed); }
  function outline(o) { // the whole drawing of an item, for the glow pass
    if (o.t === "part") { if (o.path) o.path(o); }
    else if (o.t === "box") { boxFaces(o.b); boxExtras(o); }
    else if (o.t === "cyl") { cylFaces(o); cylExtras(o); }
    else linesPath(o);
  }
  function stroke(a, faint, dashed) {
    ctx.strokeStyle = "rgba(" + INKC + "," + Math.min(1, Math.max(0, a * (faint ? 0.55 : 1) * LKA)).toFixed(3) + ")";
    ctx.setLineDash(dashed ? [4, 5] : []);
    ctx.stroke();
  }
  function drawItem(o, a) {
    if (o.t === "lines") { ctx.beginPath(); linesPath(o); stroke(a, o.faint, o.dash); return; }
    if (o.t === "part") { if (o.path) { ctx.beginPath(); o.path(o); stroke(a, o.faint, false); } if (o.dots) o.dots(o, a); return; }
    ctx.beginPath();
    if (o.t === "box") boxFaces(o.b); else cylFaces(o);
    ctx.fillStyle = BG; ctx.fill(); stroke(a, o.faint, o.dash);
    ctx.beginPath();
    if (o.t === "box") boxExtras(o); else cylExtras(o);
    stroke(a * 0.85, o.faint, false);
  }
  function itemCenter(o) {
    if (o.t === "box") return [(o.b[0] + o.b[1]) / 2, (o.b[4] + o.b[5]) / 2, o.b[2]];
    if (o.t === "cyl") return [o.c[0], o.c[1], o.y0];
    if (o.at) return [o.at[0], o.at[1], 0];
    var sx = 0, sz = 0, n = 0;
    o.lines.forEach(function (l) { l.forEach(function (p) { sx += p[0]; sz += p[2]; n++; }); });
    return [sx / n, sz / n, 0];
  }
  // Sort keys only change with the camera's yaw quadrant for flat/front items; compute per frame (cheap).
  function sortedItems(items) {
    var list = [];
    for (var j = 0; j < items.length; j++) {
      var o = items[j], key, d = o;
      if (o.t === "wall") { var w = wallItem(o.side); d = w.o; key = w.key; }
      else if (o.flat) key = -100 + j * 0.01;
      else if (o.key != null) key = o.key;
      else if (o.front) key = o.front;
      else { if (!o._c) o._c = itemCenter(o); key = o._c[0] * cam.sF + o._c[1] * cam.cF + (o.bias || 0) + o._c[2] * 0.3 + j * 1e-4; }
      list.push({ k: key, o: d, src: o });
    }
    list.sort(function (x, y) { return x.k - y.k; });
    return list;
  }
  function visOf(o, st) {
    if (!o.vis) return 1;
    if (o.vis === "ghost") return st.lift;
    if (o.vis === "lod") return smooth((st.e - 0.2) / 0.5);
    if (o.vis === "inner") return smooth((st.e - 0.08) / 0.4);
    if (o.vis === "roof") return 1 - smooth((st.e - 0.1) / 0.4);
    return 1;
  }

  function drawLayer(i, st, sceneA) {
    var Ly = LAY[i];
    // plate
    if (Ly.plate && st.plateA > 0.003) {
      var b = Ly.plate;
      ctx.globalAlpha = sceneA;
      ctx.beginPath(); boxFaces(b);
      ctx.fillStyle = "rgba(" + BGC + "," + (0.74 * st.fill).toFixed(3) + ")"; ctx.fill();
      stroke(st.b * 0.9 * st.plateA, false, false);
    } else if (!Ly.plate && st.plateA > 0.003) {
      ctx.globalAlpha = sceneA;
      ctx.beginPath(); pl([[-1, 0, -ZP], [1, 0, -ZP], [1, 0, ZP], [-1, 0, ZP]], true);
      stroke(st.b * 0.55 * st.plateA, false, true);
    }
    if (!Ly.items.length) return;
    var list = sortedItems(Ly.items);
    // glow pass under the lines
    if (st.glow > 0.01) {
      ctx.beginPath();
      for (var g = 0; g < list.length; g++) { var go = list[g].src; if (go.glow && visOf(go, st) > 0.5) outline(list[g].o); }
      if (BLUR) { ctx.save(); ctx.globalAlpha = sceneA * st.glow * GLK; ctx.setLineDash([]); ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.lineWidth = 5; ctx.filter = "blur(4px)"; ctx.stroke(); ctx.restore(); }
    }
    ctx.lineWidth = 1;
    for (var j = 0; j < list.length; j++) {
      var src = list[j].src, v = visOf(src, st);
      if (v < 0.01) continue;
      ctx.globalAlpha = sceneA * v;
      drawItem(list[j].o, st.b * (src.a || 0.9));
    }
    ctx.globalAlpha = 1; ctx.setLineDash([]);
  }

  /* ---------- labels (screen space): the map's, then the plan's (they fade as the camera tilts) ---------- */
  var labels = [
    { lv: 0, x: 880, y: 372, t: "Gas pipeline", m: 1 }, { lv: 0, x: 600, y: 760, t: "River", m: 1 },
    { lv: 0, x: 120, y: 30, t: "Rail" }, { lv: 0, x: -60, y: 430, t: "Road" }, { lv: 0, x: A1.x + 16, y: A1.y + 24, t: "Site", m: 1 },
    { lv: 1, x: 120, y: 0, t: "Gas pipeline", m: 1, pipe: 1 },
    { lv: 1, x: 196, y: 448, t: "Pumpjack", m: 1 }, { lv: 1, x: 176, y: 566, t: "Tanks" },
    { lv: 1, x: 395, y: 458, t: "Separator", m: 1 }, { lv: 1, x: 300, y: 312, t: "Flare", m: 1 },
    { lv: 1, x: 462, y: 398, t: "Meter" }, { lv: 1, x: 560, y: 562, t: "Generators", m: 1 },
    { lv: 1, x: 712, y: 488, t: "Transformers", m: 1 }, { lv: 1, x: 640, y: 738, t: "Server hall", m: 1 },
    { lv: 1, x: 514, y: 732, t: "Parking" }, { lv: 1, x: 800, y: 688, t: "Fiber", m: 1 }, { lv: 1, x: 486, y: 830, t: "Access road" }
  ];
  labels[5].y = yAt(pipe1, 120) - 42;
  function drawLabels(t0, a0, a1) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var fs = phone ? 10 : 11;
    ctx.font = "500 " + fs + "px Jost, Futura, Arial, sans-serif";
    if ("letterSpacing" in ctx) ctx.letterSpacing = phone ? "1.6px" : "2px";
    ctx.textBaseline = "middle";
    var minX = W * (phone ? 0.03 : 0.1);
    setLayer(0, 0, 0);
    labels.forEach(function (lb) {
      if (phone && !lb.m) return;
      var x, y, la;
      if (lb.lv === 0) {
        var zoom = t0.k / U;
        la = a0 * sstep(0.5, 0.9, zoom) * (1 - sstep(1.5, 2.4, zoom));
        x = lb.x * t0.k + t0.ox; y = lb.y * t0.k + t0.oy;
      } else {
        la = a1;
        var q = pj(QX(lb.x), 0, QZ(lb.y)); x = q[0]; y = q[1];
      }
      if (la <= 0.01) return;
      var txt = lb.t.toUpperCase(), tw = ctx.measureText(txt).width;
      x = clamp(x, minX, W - tw - 6); y = clamp(y, 12, H - 12);
      ctx.fillStyle = "rgba(" + INKC + "," + (0.8 * la).toFixed(3) + ")";
      ctx.fillText(txt, x, y);
    });
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  }

  /* ---------- the scroll timeline ---------- */
  var T = {
    dive0: 0.07, dive1: 0.25,      // map -> plan (straight down)
    tilt0: 0.29, tilt1: 0.5,       // straight down -> stack view
    lift0: 0.32, lift1: 0.48,      // the plan separates into tiles
    pow0: 0.46, pow1: 0.62,        // 02: power rises into a full layer
    hall0: 0.62, hall1: 0.79,      // 03: the hall rises and opens
    hole0: 0.79, hole1: 0.91,      // 04: the black hole forms
    yaw0: 0.3, yaw1: 0.42, RATE: 200 // degrees per unit of progress once turning (100 degrees over the stack portion)
  };
  // The track is 300vh (it was 500vh). Scroll progress is mapped onto the timeline above with a short
  // hold on the map and at the end, so every phase keeps about the same share of the (shorter) scroll.
  // The first 15% of the scroll holds the map still under the opening text, so it can be read before step 01.
  var WARP = [[0, 0], [0.15, 0.065], [0.94, 0.93], [1, 1]];
  function warp(q) {
    for (var i = 1; i < WARP.length; i++) if (q <= WARP[i][0]) { var a = WARP[i - 1], b = WARP[i]; return a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); }
    return 1;
  }
  function slideFor(p) { return p < 0.07 ? 0 : p < 0.45 ? 1 : p < 0.62 ? 2 : p < 0.8 ? 3 : 4; }
  function yawAt(p) { // eases in, then constant: C1-continuous
    var p0 = T.yaw0, p1 = T.yaw1;
    if (p <= p0) return 0;
    if (p < p1) return T.RATE * (p - p0) * (p - p0) / (2 * (p1 - p0));
    return T.RATE * (p - (p0 + p1) / 2);
  }

  var lastIdx = null, hole = { x: 0, y: 0, a: 0, vis: false }, spx = 0;
  function render(force) {
    var still = reduce.matches;
    var p = still ? 1 : warp(shownP());
    lastP = p;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // the dive (the map preview's nesting math, depth 0 -> 1 only)
    var f = smoother((p - T.dive0) / (T.dive1 - T.dive0));
    U = (phone ? Math.min(W * 1.15, H) : Math.min(W, H)) / 1000 * artK;
    // phones: the art box starts 9svh higher (styles.css) so the stack can sit higher; the map keeps its old place
    var PD = phone ? window.innerHeight * 0.09 : 0;
    var cx = W / 2, cy = phone ? PD + (H - PD) * 0.47 : H * 0.5;
    var s = Math.pow(S1, f), gq = (1 - 1 / s) / (1 - 1 / S1);
    var cc = P(lerp(500, A1.x, gq), lerp(500, A1.y, gq));
    var t0 = { k: s * U }; t0.ox = cx - cc.x * t0.k; t0.oy = cy - cc.y * t0.k;
    var t1 = { k: t0.k / S1 }; t1.ox = t0.ox + (A1.x - 500 / S1) * t0.k; t1.oy = t0.oy + (A1.y - 500 / S1) * t0.k;
    var a0 = 1 - sstep(0.4, 0.8, f), a1 = sstep(0.2, 0.65, f);
    if (a0 > 0.002) { setT(t0); drawMap(a0, p); noGlow(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
    if (PD > 0 && a0 > 0.002) { // phones: the map keeps clear of the strip the art box gained above it
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "destination-out";
      var eg = ctx.createLinearGradient(0, 0, 0, (PD + 60) * dpr);
      eg.addColorStop(0, "rgba(0,0,0," + a0 + ")"); eg.addColorStop(PD / (PD + 60), "rgba(0,0,0," + a0 + ")"); eg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = eg; ctx.fillRect(0, 0, canvas.width, (PD + 60) * dpr); ctx.restore();
    }

    // phases
    var tilt = smoother((p - T.tilt0) / (T.tilt1 - T.tilt0));
    var lift = smooth((p - T.lift0) / (T.lift1 - T.lift0));
    var e2 = smoother((p - T.pow0) / (T.pow1 - T.pow0)), e3 = smoother((p - T.hall0) / (T.hall1 - T.hall0));
    var a4 = smoother((p - T.hole0) / (T.hole1 - T.hole0));
    var Y1 = G * (0.3 * lift + 0.7 * e2), Y2 = Y1 + G * (0.3 * lift + 0.7 * e3);
    // 03: the full hall drops in from above the stage and settles one gap above the power layer.
    // Its lowest point is always at or above Y1 + G, so it never passes through the generator yard.
    var arr = 1 - Math.pow(1 - c01((p - T.hall0) / (T.hall1 - 0.01 - T.hall0)), 3);
    var Yh = Y1 + G + (1 - arr) * 1.15, Y3 = Yh + G;
    // the hall building on the plan never moves: it stays on the ground, roof on, until the full hall drops in
    // from above, and stays there for the rest of the story (the owner wants the ground hall always in view)
    var tileA = 1;

    // camera: from the plan transform (straight down) to the stack view
    var planS = 400 * t1.k, planOX = t1.ox + 500 * t1.k, planOY = t1.oy + 530 * t1.k;
    // the camera makes room for the black hole while the hall rises, so step 04 never has to jump back
    var topCam = Y2 + 0.27 * (1 - a4) + (G + HOLE_LIFT + 0.2) * smoother((p - 0.68) / 0.2);
    var stS = Math.min(W * 0.36, H * 0.84 / (topCam * 0.866 + 1.34)) * (phone ? 1.35 : 1) * stackK; // the stack is drawn larger on phones
    var pitch = (90 - 60 * tilt) * Math.PI / 180, yaw = yawAt(p) * Math.PI / 180;
    cam.sp = Math.sin(pitch); cam.cp = Math.cos(pitch); cam.sF = Math.sin(yaw); cam.cF = Math.cos(yaw);
    cam.s = lerp(planS, stS, tilt); cam.ox = lerp(planOX, W / 2, tilt); cam.oy = lerp(planOY, H * (phone ? 0.44 : stackY), tilt);
    cam.mid = topCam / 2;

    // brightness: the whole site is lit on the plan, then each layer in its own step
    var gl = [], i;
    var on1 = smooth((p - 0.44) / 0.06), on2 = smooth((p - 0.6) / 0.06), on3 = smooth((p - 0.78) / 0.06);
    gl[0] = 1 - on1; gl[1] = Math.max(on1 * (1 - on2), gl[0]); gl[2] = Math.max(on2 * (1 - on3), gl[0]); gl[3] = on3;
    var fin = smooth((p - 0.86) / 0.14);
    var es = [0, e2, 1, 0], Ys = [0, Y1, Yh, Y3], gate = [0, e2, arr];
    var land = smooth((arr - 0.55) / 0.45);
    gl[2] = land * (1 - on3);
    var stOf = function (k) {
      var b = 0.4 + 0.6 * gl[k]; b = b + (0.8 - b) * fin;
      return {
        b: b, e: es[k], lift: lift, glow: Math.max(gl[k] * 0.5, fin * 0.18) * (k === 0 ? 1 : lift),
        plateA: k === 0 ? 0.45 + 0.55 * tilt : k === 3 ? a4 : lift, fill: k === 0 ? tilt : lift
      };
    };

    // the scene, bottom layer first, each gap drawn just before the layer above it
    for (i = 0; i < 4; i++) {
      var st = stOf(i);
      if (i > 0) drawGap(i - 1, es, Ys, a1, gate);
      if (i === 3 && a4 < 0.003) break;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (i === 0) {
        setLayer(0, 0, 0); drawLayer(0, st, a1);
        if (tileA > 0.003) { // the hall building as the plan shows it, part of the ground: shrunk, roof on
          var stT = stOf(2); stT.e = 0; stT.b = st.b; stT.glow = st.glow; stT.plateA = 0;
          setLayer(2, 0, 0); drawLayer(2, stT, a1 * tileA);
        }
        continue;
      }
      if (i === 2) {
        if (arr > 0.003) { // the full hall, arriving from above, lighting up as it lands
          st.plateA = 1; st.fill = 1; st.glow = Math.max(gl[2] * 0.5, fin * 0.18);
          setLayer(2, 1, Yh); drawLayer(2, st, a1 * smooth(arr * 1.6));
        }
        continue;
      }
      setLayer(i, es[i], Ys[i]);
      drawLayer(i, st, a1 * (i === 3 ? a4 : 1));
    }
    // gas and power pulses on the plan (until it lifts apart)
    var pa = a1 * (1 - lift);
    if (pa > 0.01) {
      setLayer(0, 0, 0);
      var gp = pointAt(gasPath.p, gasPath.L, (p * 9) % 1), ep = pointAt(powerPath.p, powerPath.L, (p * 9 + 0.5) % 1);
      [gp, ep].forEach(function (q) { var s2 = pj(QX(q.x), 0, QZ(q.y)); pulse(s2[0], s2[1], pa); });
    }
    drawSpinePulses(es, Ys, a1, p, gate);
    drawLabels(t0, a0, a1 * (1 - smooth(tilt * 4)));

    // the black hole sits above the top plane
    setLayer(3, 0, Y3);
    var hc = pj(0, HOLE_LIFT, 0);
    hole.x = hc[0]; hole.y = hc[1]; hole.a = a4 * a1; spx = SYM * cam.s;
    placeHole();

    var idx = still ? -1 : slideFor(p);
    if (idx !== lastIdx || force) {
      lastIdx = idx;
      for (var k = 0; k < slides.length; k++) slides[k].classList.toggle("on", idx === -1 || k === idx);
      for (var m = 0; m < ticks.length; m++) ticks[m].classList.toggle("on", idx === -1 || m < idx);
    }
  }
  function pulse(x, y, a) {
    if (BLUR) { ctx.save(); ctx.globalAlpha = a * 0.6 * GLK; ctx.fillStyle = "rgb(" + INKC + ")"; ctx.filter = "blur(5px)"; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fill(); ctx.restore(); }
    ctx.globalAlpha = a; ctx.fillStyle = light ? "rgb(" + INKC + ")" : "#fff"; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  }
  // Risers: gas up from the ground to the generator yard, power up from the yard to the hall.
  var RISERS = [
    { lo: [0, [QX(876), QZ(818)]], hi: [1, [QX(842.4), QZ(551.2)]] },
    { lo: [1, [QX(815), QZ(311)]], hi: [2, [HX(830), HZ(164)]] }
  ];
  function riserEnds(g, es, Ys) {
    var r = RISERS[g];
    setLayer(r.lo[0], es[r.lo[0]], Ys[r.lo[0]]); var a = world(r.lo[1][0], 0, r.lo[1][1]);
    setLayer(r.hi[0], es[r.hi[0]], Ys[r.hi[0]]); var b = world(r.hi[1][0], 0, r.hi[1][1]);
    return [a, b];
  }
  function drawGap(g, es, Ys, sceneA, gate) {
    if (g > 1) return; // nothing rises from the hall but the black hole
    var up = smooth((gate[g + 1] - 0.8) / 0.2);
    if (up < 0.02) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    setLayer(0, 0, 0);
    var e = riserEnds(g, es, Ys);
    setLayer(0, 0, 0);
    // faint corner columns
    ctx.globalAlpha = sceneA * up;
    ctx.beginPath();
    [[-1, -ZP], [1, -ZP], [-1, ZP], [1, ZP]].forEach(function (q) { pl([[q[0], Ys[g], q[1]], [q[0], Ys[g + 1] - 0.03, q[1]]]); });
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(" + INKC + ",.22)"; ctx.setLineDash([2, 6]); ctx.stroke(); ctx.setLineDash([]);
    // the riser itself, with a glow
    ctx.beginPath(); pl([e[0], e[1]]);
    if (BLUR) { ctx.save(); ctx.globalAlpha = sceneA * up * 0.5 * GLK; ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.lineWidth = 6; ctx.filter = "blur(4px)"; ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = sceneA * up; ctx.strokeStyle = "rgb(" + INKC + ")"; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
  function drawSpinePulses(es, Ys, sceneA, p, gate) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (var g = 0; g < 2; g++) {
      var up = smooth((gate[g + 1] - 0.85) / 0.15);
      if (up < 0.02) continue;
      var e = riserEnds(g, es, Ys);
      setLayer(0, 0, 0);
      for (var k = 0; k < 2; k++) {
        var tt = (p * 7 + k / 2 + g * 0.25) % 1, q = pj(lerp(e[0][0], e[1][0], tt), lerp(e[0][1], e[1][1], tt), lerp(e[0][2], e[1][2], tt));
        pulse(q[0], q[1], sceneA * up * Math.sin(Math.PI * tt));
      }
    }
  }

  /* =====================================================================
     THE BLACK HOLE: the home hero's symbol and its lensed horizon (ported from site.js via the layers preview)
     ===================================================================== */
  var symEl, halo, core, glows, symN = 0;
  function symbol() {
    // the hero's own two tones (site.js symbol(tone))
    var id = "CB" + (symN++), c = light ? "#0B0C0E" : "#F3F4F6", coreC = light ? "#050506" : "#FFFFFF", glowC = light ? "#3A3D42" : "#D9DCE1";
    var stops = light ? ["#050506", "#5A5E66", "#0B0C0E", "#3A3D42", "#1A1B1E", "#5A5E66"] : ["#FFFFFF", "#B9BDC4", "#F3F4F6", "#8E939B", "#E6E8EB", "#A9ADB4"];
    var fade = function (d) {
      return '<linearGradient id="' + id + d + '" x1="0" y1="0" x2="' + (d === "h" ? 1 : 0) + '" y2="' + (d === "h" ? 0 : 1) + '"><stop offset="0" stop-color="' + c + '" stop-opacity="0"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient>';
    };
    var rg = function (cls, cx, cy, op, dur, rev) {
      return '<g class="' + cls + '"><animateTransform attributeName="transform" type="rotate" from="' + (rev ? 360 : 0) + ' 0 0" to="' + (rev ? 0 : 360) + ' 0 0" dur="' + dur + 's" repeatCount="indefinite"/>' +
        '<circle class="glow" cx="' + cx + '" cy="' + cy + '" r="100" stroke="' + glowC + '" stroke-width="32" filter="url(#' + id + 'b)"/>' +
        '<circle class="ring" cx="' + cx + '" cy="' + cy + '" r="100" stroke="url(#' + id + 'p)" stroke-width="2.4" opacity="' + op + '"/></g>';
    };
    return '<svg class="sym" viewBox="-130 -130 260 260" aria-hidden="true"><defs>' + fade("h") + fade("v") +
      '<filter id="' + id + 'b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>' +
      '<filter id="' + id + 's" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<linearGradient id="' + id + 'p" gradientUnits="userSpaceOnUse" x1="-110" y1="-110" x2="110" y2="110">' +
      stops.map(function (s, i) { return '<stop offset="' + (i / 5) + '" stop-color="' + s + '"/>'; }).join("") +
      '<animateTransform attributeName="gradientTransform" type="rotate" from="0 0 0" to="360 0 0" dur="14s" repeatCount="indefinite"/></linearGradient></defs>' +
      '<g fill="none">' + rg("r1", 0, -7, .55, 26) + rg("r2", 6, 4, 1, 34, true) + rg("r3", -6, 4, .55, 30) + "</g>" +
      '<circle r="2.2" fill="' + coreC + '" opacity=".9"><animateMotion dur="9s" repeatCount="indefinite" path="M106 4a100 100 0 1 0-200 0a100 100 0 1 0 200 0"/></circle>' +
      '<circle r="1.6" fill="' + coreC + '" opacity=".5"><animateMotion dur="14s" repeatCount="indefinite" path="M-106 4a100 100 0 1 1 200 0a100 100 0 1 1-200 0"/></circle>' +
      '<rect class="fh" x="-70" y="-.8" width="140" height="1.6" fill="url(#' + id + 'h)"/>' +
      '<rect class="fv" x="-.8" y="-30" width="1.6" height="60" fill="url(#' + id + 'v)"/>' +
      '<circle class="halo" r="10" fill="' + coreC + '" filter="url(#' + id + 's)"/><circle class="core" r="3.5" fill="' + coreC + '"/></svg>';
  }
  function mountSymbol() {
    if (!holeBox) return;
    holeBox.innerHTML = symbol();
    symEl = holeBox.querySelector(".sym"); halo = symEl.querySelector(".halo"); core = symEl.querySelector(".core");
    glows = [].slice.call(symEl.querySelectorAll(".glow"));
    if (reduce.matches && symEl.pauseAnimations) { symEl.pauseAnimations(); symEl.setCurrentTime(0); }
  }
  var wasHidden = true;
  function placeHole() {
    if (!holeBox) return;
    holeBox.style.width = spx.toFixed(1) + "px";
    holeBox.style.transform = "translate(" + (hole.x - spx / 2).toFixed(1) + "px," + (hole.y - spx / 2).toFixed(1) + "px)";
    holeBox.style.opacity = hole.a.toFixed(3);
    var vis = hole.a > 0.003;
    holeBox.style.visibility = vis ? "visible" : "hidden";
    if (vis && wasHidden && !reduce.matches) mountSymbol(); // replay the rings drawing in, as on the hero
    wasHidden = !vis;
    hole.vis = vis;
    loopCheck();
    if (!running) drawHole(0, 0);
  }
  var INKS = { dark: [243, 244, 246], light: [11, 12, 14] }, INK = INKS.dark, LINES = [0, -0.1, 0.1], REACH = 2.6, energy = 0;
  function rgba(al) { return "rgba(" + INK[0] + "," + INK[1] + "," + INK[2] + "," + Math.max(0, al).toFixed(3) + ")"; }
  function grain(fresh) {
    var life = 6 + Math.random() * 8;
    return { r: 0.5 + Math.random() * (fresh ? 1.1 : 0.35), a: Math.random() * 6.2832, v: 0.02 + Math.random() * 0.05,
      y: (Math.random() - 0.5) * 0.05, s: 0.7 + Math.random() * 0.8, o: 0.3 + Math.random() * 0.4, life: life, t: fresh ? Math.random() * life : 0 };
  }
  var dust = [], motes = [], runners = [], i0;
  for (i0 = 0; i0 < 5; i0++) dust.push(grain(true));
  for (i0 = 0; i0 < (innerWidth < 720 ? 50 : 110); i0++) motes.push({ x: Math.random(), y: Math.random(), ph: Math.random(), o: Math.random(), s: 0.6 + Math.random() * 1.1 });
  for (i0 = 0; i0 < 4; i0++) runners.push({ u: Math.random(), sp: 0.12 + Math.random() * 0.06, o: 0.25 + Math.random() * 0.15 });

  function drawHole(dt, t) {
    if (!fctx) return;
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, W, H);
    var A = hole.a;
    if (A < 0.003) return;
    INK = light ? INKS.light : INKS.dark;
    var cx = hole.x, cy = hole.y, Ss = spx, E = 0.44 * Ss;
    function lens(x, y) { var b = Math.hypot(x, y) || 0.001, kk = (b + Math.sqrt(b * b + 4 * E * E)) / 2 / b; return [cx + x * kk, cy + y * kk]; }
    var bg = fctx.createRadialGradient(cx, cy, 0, cx, cy, Ss * 1.05);
    bg.addColorStop(0, "rgba(" + BGC + "," + A.toFixed(3) + ")"); bg.addColorStop(0.62, "rgba(" + BGC + "," + A.toFixed(3) + ")"); bg.addColorStop(1, "rgba(" + BGC + ",0)");
    fctx.fillStyle = bg; fctx.fillRect(cx - Ss * 1.1, cy - Ss * 1.1, Ss * 2.2, Ss * 2.2);
    fctx.fillStyle = rgba(1);
    fctx.globalAlpha = A; // (the section-wide dust replaces the hole's own motes)
    var breathe = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 5.5);
    var Lr = Math.min(REACH * Ss, W * 0.48), gw = 0.75 + 0.25 * breathe;
    var grad = function (al) {
      var g = fctx.createLinearGradient(cx - Lr, 0, cx + Lr, 0);
      g.addColorStop(0, rgba(0)); g.addColorStop(0.3, rgba(al * 0.35)); g.addColorStop(0.5, rgba(al)); g.addColorStop(0.7, rgba(al * 0.35)); g.addColorStop(1, rgba(0));
      return g;
    };
    LINES.forEach(function (off) {
      var main = off === 0, base = (main ? 0.9 : 0.4) * gw;
      fctx.beginPath();
      for (var x = -Lr, n = 0; x <= Lr; x += 3, n++) { var q = lens(x, off * Ss); n ? fctx.lineTo(q[0], q[1]) : fctx.moveTo(q[0], q[1]); }
      if (BLUR) { fctx.save(); fctx.strokeStyle = grad(base * 0.35); fctx.lineWidth = main ? 7 : 4; fctx.filter = "blur(4px)"; fctx.stroke(); fctx.restore(); }
      fctx.strokeStyle = grad(base); fctx.lineWidth = main ? 1.2 : 0.8; fctx.stroke();
    });
    energy = Math.max(energy, 0.45 * breathe);
    fctx.fillStyle = rgba(1);
    dust.forEach(function (g, k) {
      g.t += dt; if (g.t > g.life) { g = dust[k] = grain(false); }
      g.a -= dt * 0.42 / Math.pow(g.r, 1.5); g.r += dt * g.v;
      var q = lens(Math.cos(g.a) * g.r * Ss, Math.sin(g.a) * g.r * Ss * 0.22 + g.y * Ss);
      var edge = Math.max(0, 1 - Math.abs(q[0] - cx) / Lr);
      var al = Math.sin(Math.PI * g.t / g.life) * g.o * edge * (0.8 + 0.2 * breathe) * A;
      if (al < 0.01) return;
      fctx.globalAlpha = al; fctx.beginPath(); fctx.arc(q[0], q[1], g.s, 0, 6.2832); fctx.fill();
    });
    runners.forEach(function (g) {
      g.u = (g.u + dt * g.sp) % 1;
      for (var j = 0; j < 4; j++) {
        var u = g.u - j * 0.006; if (u < 0) u += 1;
        var tp = u < 0.5, fr = tp ? u * 2 : (u - 0.5) * 2, x = (tp ? 1 - 2 * fr : -1 + 2 * fr) * Lr * 0.95;
        var q = lens(x, (tp ? -0.1 : 0.1) * Ss);
        var al = (1 - j / 4) * g.o * smooth((1 - Math.abs(x) / (Lr * 0.95)) / 0.2) * A;
        if (al < 0.01) continue;
        fctx.globalAlpha = al; fctx.beginPath(); fctx.arc(q[0], q[1], j ? 0.8 : 1.1, 0, 6.2832); fctx.fill();
      }
    });
    fctx.globalAlpha = 1;
    energy *= Math.exp(-dt * 1.4);
    var e = Math.min(1, energy + 0.12 * breathe);
    if (halo) {
      halo.style.opacity = (0.3 + 0.55 * e).toFixed(3); halo.style.transform = "scale(" + (1 + 0.7 * e).toFixed(3) + ")";
      core.style.transform = "scale(" + (1 + 0.25 * e).toFixed(3) + ")";
      glows.forEach(function (gl) { gl.style.opacity = (0.08 + 0.18 * e).toFixed(3); });
    }
  }
  /* ---------- ambient dust over the whole section (the original particle story's background grains) ---------- */
  var grains = [], DW = 1, DH = 1, ddpr = 1;
  (function () {
    for (var b = 0, nb = innerWidth < 720 ? 700 : 1600; b < nb; b++)
      grains.push({ r3: Math.random(), ph: Math.random(), sx: Math.random(), sy: Math.random(), s: 0.6 + Math.random() * 1.1 });
  })();
  function sizeDust() {
    if (!dustC) return;
    var r = dustC.getBoundingClientRect();
    ddpr = Math.min(window.devicePixelRatio || 1, 2); DW = Math.max(1, r.width); DH = Math.max(1, r.height);
    dustC.width = Math.round(DW * ddpr); dustC.height = Math.round(DH * ddpr);
  }
  function drawDust(t) {
    if (!dctx) return;
    dctx.setTransform(ddpr, 0, 0, ddpr, 0, 0);
    dctx.clearRect(0, 0, DW, DH);
    // black: light specks as on the site; white: dark grey specks, a little stronger so they still show
    dctx.fillStyle = light ? "rgb(58,61,66)" : "rgb(236,238,241)";
    var k = light ? 1 : 0.8;
    for (var i = 0; i < grains.length; i++) {
      var g = grains[i];
      dctx.globalAlpha = (0.2 + 0.5 * g.r3 * (0.6 + 0.4 * Math.sin(t * 1.3 + g.ph * 40))) * k;
      dctx.fillRect(g.sx * DW + Math.sin(t * 0.15 + g.ph * 6) * 16, g.sy * DH + Math.cos(t * 0.12 + g.ph * 5) * 16, g.s, g.s);
    }
    dctx.globalAlpha = 1;
  }

  var inView = false, running = false, last = 0, lastT = 0, lastAnim = 0, lastP = 0;
  function loop(tm) {
    if (!running) return;
    var dt = Math.min(0.05, (tm - last) / 1000 || 0); last = tm; lastT = tm / 1000;
    NOW = lastT;
    // The moving parts need a fresh drawing even when the page is still (about 30 a second on phones).
    if (!glide(dt) && lastP > 0.12 && (!phone || tm - lastAnim > 30)) { lastAnim = tm; render(false); }
    drawDust(lastT);
    drawHole(dt, lastT);
    requestAnimationFrame(loop);
  }
  function loopCheck() {
    var want = inView && !reduce.matches;
    if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    else if (!want) running = false;
  }

  var stackK = 1, stackY = 0.53, artK = 1;
  /* ---------- sizing and scroll wiring ---------- */
  function resize() {
    var r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height); phone = W < 600; stackK = parseFloat(getComputedStyle(sec).getPropertyValue("--stack-k")) || 1; stackY = parseFloat(getComputedStyle(sec).getPropertyValue("--stack-y")) || 0.53; artK = phone ? 1 : parseFloat(getComputedStyle(sec).getPropertyValue("--art-k")) || 1; // optional size-up for the stack (styles.css)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (fx) { fx.style.width = W + "px"; fx.style.height = H + "px"; fx.width = canvas.width; fx.height = canvas.height; }
    sizeDust(); drawDust(lastT);
    render(true);
  }
  // the site's black/white toggle: redraw everything in the new tone at once, on screen or not
  function onTheme() {
    readTheme();
    var shown = holeBox && holeBox.style.visibility === "visible";
    mountSymbol();
    if (!shown) wasHidden = true;
    drawDust(lastT);
    render(true);
    drawHole(0, lastT);
  }
  document.addEventListener("ac-theme", onTheme);
  if (window.MutationObserver) new MutationObserver(function () { if ((document.documentElement.getAttribute("data-theme") === "light") !== light) onTheme(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  function progress() {
    var r = track.getBoundingClientRect(), span = r.height - window.innerHeight;
    return span > 0 ? clamp(-r.top / span, 0, 1) : 0;
  }
  // The drawing glides toward the scroll position (about a fifth of a second to catch up), so a wheel
  // notch becomes a smooth move instead of a jump. Off screen it simply snaps to where the page is.
  var shown = null;
  function shownP() { if (shown === null) shown = progress(); return shown; }
  function glide(dt) {
    var target = progress(), d = target - shownP();
    if (Math.abs(d) < 0.00005) { if (d !== 0) { shown = target; render(false); return true; } return false; }
    shown += d * (1 - Math.exp(-dt * 11));
    render(false);
    return true;
  }
  var queued = false;
  function onScroll() {
    if (running) return; // the running loop eases toward the new position
    shown = null;
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; render(false); });
  }
  sec.classList.add("mz-live");
  mountSymbol();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) { var ro = new ResizeObserver(resize); ro.observe(canvas); if (dustC) ro.observe(dustC); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && !running) shown = null; loopCheck(); if (inView) render(false); }).observe(track);
  } else inView = true;
  if (reduce.addEventListener) reduce.addEventListener("change", function () { mountSymbol(); resize(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { render(true); });
  resize();
})();

// Capacity and energy pages: a diagram you can step through, source tabs, and spare generation at work.
(function () {
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Runs fn while the element is on screen.
  function whileSeen(el, on, off) {
    if (!('IntersectionObserver' in window)) { on(); return; }
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) on(); else off(); }, { threshold: 0.25 }).observe(el);
  }

  // Tabs (stage buttons or source tabs). A tour also lights its stage in the drawing and moves on by itself until clicked.
  [].forEach.call(document.querySelectorAll('[data-tabs]'), function (box) {
    var btns = [].slice.call(box.querySelectorAll('[role="tab"]')), panels = btns.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
    var groups = [].slice.call(box.querySelectorAll('.t-g')), tour = box.classList.contains('tour');
    var T = 7000, timer = null, auto = tour && !still, seen = false, cur = 0;
    box.style.setProperty('--tour-t', T / 1000 + 's');
    function show(i, focus) {
      cur = i;
      btns.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
      groups.forEach(function (g) { g.classList.toggle('on', +g.getAttribute('data-stage') === i); });
      if (tour) box.setAttribute('data-on', i);
      if (focus) btns[i].focus();
      // restart the fill line on the chosen button
      if (auto) { box.classList.remove('auto'); void box.offsetWidth; box.classList.add('auto'); }
    }
    function tick() { clearTimeout(timer); if (auto && seen) timer = setTimeout(function () { show((cur + 1) % btns.length); tick(); }, T); }
    function stop() { auto = false; clearTimeout(timer); box.classList.remove('auto'); }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { stop(); show(i); });
      b.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { e.preventDefault(); stop(); show((i + k + btns.length) % btns.length, true); }
      });
    });
    groups.forEach(function (g) { g.addEventListener('click', function () { stop(); show(+g.getAttribute('data-stage')); }); });
    show(0);
    if (tour) whileSeen(box, function () { if (!seen) { seen = true; show(cur); } tick(); }, function () { seen = false; clearTimeout(timer); });
  });

  // Spare generation: every few seconds a different unit goes out for service; the load stays fully met.
  [].forEach.call(document.querySelectorAll('[data-np]'), function (box) {
    var units = [].slice.call(box.querySelectorAll('.np-u')), note = box.querySelector('[data-np-note]'), k = -1, timer = null;
    function step() {
      units.forEach(function (u) { u.classList.remove('off'); });
      k = (k + 1 + Math.floor(Math.random() * (units.length - 1))) % units.length;
      units[k].classList.add('off');
      if (note) note.textContent = 'Unit ' + (k + 1) + ' out for service';
    }
    if (still) { units[3].classList.add('off'); if (note) note.textContent = 'Unit 4 out for service'; return; }
    whileSeen(box, function () { if (!timer) { step(); timer = setInterval(step, 3200); } }, function () { clearInterval(timer); timer = null; });
  });
})();

// Site check (partners page): five questions, one at a time, then a verdict with the reasons.
(function () {
  var form = document.querySelector(".fit-form"), out = document.querySelector(".fit-out");
  if (!form || !out) return;
  var qs = [].slice.call(form.querySelectorAll(".fit-q")), back = form.querySelector(".fit-back");
  var count = form.querySelector(".fit-count"), bar = form.querySelector(".fit-bar i");
  var at = 0, A = {};
  function live() { return qs.filter(function (q) { return !(q.dataset.skip && A.src === q.dataset.skip); }); }
  function show() {
    var L = live(), n = L.indexOf(qs[at]);
    qs.forEach(function (q, i) { q.classList.toggle("now", i === at); });
    count.textContent = (n + 1) + " of " + L.length;
    bar.style.width = ((n + 1) / L.length * 100) + "%";
    back.disabled = n === 0;
  }
  function step(d) {
    var L = live(), n = L.indexOf(qs[at]) + d;
    if (n >= L.length) return finish();
    at = qs.indexOf(L[Math.max(0, n)]); show();
  }
  form.addEventListener("change", function (e) {
    A[e.target.name] = e.target.value;
    setTimeout(function () { step(1); }, 260);
  });
  back.addEventListener("click", function () { step(-1); });

  // Reads the answers. A gap that would end a project wins; open questions come next; otherwise it fits.
  function judge() {
    var no = [], ask = [], good = [];
    if (A.src === "flare") no.push("Flare and stranded gas tend to fall off over time, and AI tenants need power for the full length of a lease. Sites like this are often a better match for Bitcoin mining, which our partner <a href=\"https://protonminingco.com/\">Proton Mining</a> runs.");
    else if (A.src === "none") ask.push("There is no energy on the site yet. Land alone can still work if firm energy of any kind is close by, and that is something we would look into together.");
    else if (A.src === "renewable") ask.push("Wind and solar need storage or a backup supply to run around the clock. We would look at how to firm it.");
    else good.push({ hydro: "Hydro runs around the clock and can supply a site for decades.", nuclear: "Nuclear plants run around the clock, which is what AI needs.", geothermal: "Geothermal runs around the clock with little variation.", pipe: "Pipeline gas is the kind of firm supply we build on.", gather: "Gathering-system gas can work well, especially with a backup supply path.", landfill: "Landfill gas is steady methane that can be turned into power on site.", grid: "A substation or utility with firm power to spare can supply the whole site.", industrial: "Industrial sites and powered buildings often already have power, permits and infrastructure." }[A.src]);
    if (A.steady === "varies" && A.src === "grid") ask.push("Grid power that can be interrupted needs backup on site. We would look at what that takes.");
    else if (A.steady === "unsure" && A.src === "grid") ask.push("We would check with the utility how much power is firm, and from when.");
    else if (A.steady === "varies") no.push("A supply that varies or declines is hard to plan a multi-year AI lease around.");
    else if (A.steady === "unsure") ask.push("We would need to confirm how steady the supply is, usually from production or delivery records.");
    else if (A.steady === "steady") good.push("The supply is steady. A long-term agreement would be the next thing to put in place.");
    else if (A.steady === "firm") good.push("A steady supply that can be contracted for years is the most important thing we look for.");
    if (A.fiber === "near") good.push("Fiber close by means the site can be connected without years of construction.");
    else ask.push(A.fiber === "far" ? "Fiber further away can sometimes be reached. We would map the routes and what it takes to connect." : "We can map the nearest fiber routes for you.");
    if (A.land === "none") ask.push("The land would need an owner willing to lease or sell. We can help find out who that is.");
    else if (A.land === "tight") ask.push("A tight site can limit how far it grows. We would check whether there is room for a first phase.");
    else good.push(A.land === "room" ? "Room to grow means a second phase would not need a second site." : "Leased land works, as long as the lease can run at least as long as a tenant's.");
    if (A.access === "season") ask.push("Seasonal roads make building and running a site harder. We would look at what it would take to reach it all year.");
    else if (A.access === "unsure") ask.push("We would check road access for construction, deliveries and staff.");
    else good.push("Year-round access keeps construction and operations on schedule.");
    var tag, verdict;
    if (no.length) { tag = "Probably not yet"; verdict = "Probably not a fit for AI capacity yet."; }
    else if (ask.length) { tag = "Worth a closer look"; verdict = "Worth a conversation. A few things to check first."; }
    else { tag = "Looks like a good fit"; verdict = "This looks like a good fit. Let's talk."; }
    return { tag: tag, verdict: verdict, why: no.concat(ask, good) };
  }
  function finish() {
    var r = judge();
    out.querySelector(".fit-tag").textContent = r.tag;
    out.querySelector(".fit-verdict").textContent = r.verdict;
    out.querySelector(".fit-why").innerHTML = r.why.map(function (t) { return "<li>" + t + "</li>"; }).join("");
    form.hidden = true; out.hidden = false;
    out.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  out.querySelector(".fit-again").addEventListener("click", function () {
    form.reset(); A = {}; at = 0; show(); out.hidden = true; form.hidden = false;
  });
  show();
})();

// What we do (Circuit): the four things we bring are wired into the tenant's hardware. A dot of energy runs
// down each wire in turn, each card lights as its dot runs, and the hardware lights when all four arrive.
// Hovering a card speeds its icon up. Wires are measured from the layout, so they redraw on resize.
(function () {
  if (!document.querySelector('[data-circ]')) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function speed(el, r) { el.querySelectorAll('.picon').forEach(function (s) { if (s.getAnimations) s.getAnimations({ subtree: true }).forEach(function (a) { a.playbackRate = r; }); }); }
  function hit(el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); speed(el, 2.6); setTimeout(function () { speed(el, 1); }, 1600); }
  // ---- B. Circuit: wires from each card into the hardware; a dot of energy runs down each in turn ----
  var circ = document.querySelector('[data-circ]');
  if (circ) {
    var svg = circ.querySelector('.circ-wires'), cards = [].slice.call(circ.querySelectorAll('.circ-card')), hwB = circ.querySelector('.circ-hw');
    var NS = 'http://www.w3.org/2000/svg', paths = [], dots = [];
    function layout() {
      svg.innerHTML = ''; paths = []; dots = [];
      var c = circ.getBoundingClientRect(), chip = hwB.querySelector('.picon').getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + c.width + ' ' + c.height);
      var narrow = innerWidth < 1000, hr = hwB.getBoundingClientRect();
      cards.forEach(function (card, k) {
        var r = card.getBoundingClientRect(), ic = card.querySelector('.picon').getBoundingClientRect();
        if (narrow) {
          // Phone: two cards above the hardware, two below; a short wire drops from each card straight into it.
          var wx = r.left + r.width / 2 - c.left, top = k < 2;
          var q = document.createElementNS(NS, 'path');
          q.setAttribute('d', 'M' + wx + ' ' + ((top ? r.bottom : r.top) - c.top) + 'V' + ((top ? hr.top : hr.bottom) - c.top));
          svg.appendChild(q); paths.push(q); return;
        }
        var left = k === 0 || k === 2, y0 = ic.top + ic.height / 2 - c.top;
        var x0 = (left ? r.right + 6 : r.left - 6) - c.left;
        var x1 = (left ? chip.left - 6 : chip.right + 6) - c.left, y1 = chip.top + chip.height / 2 - c.top + (k < 2 ? -14 : 14);
        var mx = (x0 + x1) / 2;
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M' + x0 + ' ' + y0 + 'H' + mx + 'V' + y1 + 'H' + x1);
        svg.appendChild(p); paths.push(p);
      });
      paths.forEach(function () {
        var g = document.createElementNS(NS, 'g'), h = document.createElementNS(NS, 'circle'), d = document.createElementNS(NS, 'circle');
        h.setAttribute('r', 9); h.setAttribute('class', 'halo'); d.setAttribute('r', 2.6); d.setAttribute('class', 'dot');
        g.appendChild(h); g.appendChild(d); g.style.opacity = 0; svg.appendChild(g); dots.push(g);
      });
    }
    var TB = 7, lastB = -1, hitB = false, seenB = false, runB = 0;
    function tickB(now) {
      var s = now / 1000, cyc = Math.floor(s / TB), t = s - cyc * TB, wide = innerWidth >= 1000;
      if (cyc !== lastB) { lastB = cyc; hitB = false; cards.forEach(function (c) { c.classList.remove('lit', 'kept'); }); paths.forEach(function (p) { p.classList.remove('on'); }); }
      cards.forEach(function (card, k) {
        var a = k * 0.9, f = (t - a) / 1.2, on = f >= 0 && f < 1;
        if (on !== card.classList.contains('lit')) { card.classList.toggle('lit', on); speed(card, on ? 2.6 : 1); if (on) card.classList.add('kept'); }
        if (paths[k]) {
          var g = dots[k];
          if (on) { var L = paths[k].getTotalLength(), pt = paths[k].getPointAtLength(L * (f * f * (3 - 2 * f))); g.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')'); g.style.opacity = Math.min(1, f * 8, (1 - f) * 8); }
          else g.style.opacity = 0;
          if (f >= 1) paths[k].classList.add('on');
        }
      });
      if (!hitB && t > 3 * 0.9 + 1.2) { hitB = true; hit(hwB); }
      runB = seenB ? requestAnimationFrame(tickB) : 0;
    }
    layout(); addEventListener('resize', layout); addEventListener('load', layout); setTimeout(layout, 600);
    cards.concat(hwB).forEach(function (el) {
      el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') speed(el, 3); });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') speed(el, 1); });
    });
    if (!still) { if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seenB = e[e.length - 1].isIntersecting; if (seenB && !runB) runB = requestAnimationFrame(tickB); }, { rootMargin: '200px 0px' }).observe(circ); else { seenB = true; tickB(performance.now()); } }
  }

})();

// Sends a form to /api/intake on this site, which keeps the message and replies with a reference.
// On success the form is cleared and the reference shown. If it fails (offline, blocked, server down),
// the note offers the same message in the visitor's own email app, so nothing is lost.
var acFormShown = Date.now();
function acSendForm(form, name, fields, mail, visit) {
  var note = form.querySelector('[data-form-note]');
  var btn = form.querySelector('button[type=submit]');
  var to = form.getAttribute('data-mail-to');
  function say(html) { note.textContent = ''; note.insertAdjacentHTML('beforeend', html); note.hidden = false; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fallback() {
    btn.disabled = false;
    var href = 'mailto:' + to + '?subject=' + encodeURIComponent(mail.subject) + '&body=' + encodeURIComponent(mail.body);
    say('That did not go through. You can <a href="' + esc(href) + '">open the same message in your email app</a> instead, or write to <a href="mailto:' + to + '">' + to + '</a>.');
  }
  var trap = form.querySelector('[name=website]');
  var payload = {
    form: name, fields: fields, website: trap ? trap.value : '', elapsed: Date.now() - acFormShown,
    page: location.pathname, visit: visit || null
  };
  btn.disabled = true;
  say('Sending…');
  fetch('/api/intake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }, function () { return { status: r.status, j: {} }; }); })
    .then(function (res) {
      if (res.status === 200 && res.j.received) {
        form.reset(); btn.disabled = false; acFormShown = Date.now();
        say('Thank you, it reached us. Your reference is <strong>' + esc(res.j.ref) + '</strong>. We reply by email, usually within a few business days.');
      } else if (res.status === 400 && res.j.error === 'email') {
        btn.disabled = false; say('Please check the email address.');
      } else if (res.status === 429) {
        btn.disabled = false; say('We have several messages from you this hour. Please write to <a href="mailto:' + to + '">' + to + '</a> instead.');
      } else fallback();
    })
    .catch(fallback);
}

// Submit a site: sent to /api/intake with acSendForm above; the email fallback carries the same details.
(function () {
  var form = document.querySelector('[data-site-form]');
  if (!form) return;
  var LABEL = { pipeline: 'Pipeline gas', gathering: 'Gathering-system gas', landfill: 'Landfill gas', flare: 'Flare or stranded gas', hydro: 'Hydro', nuclear: 'Nuclear', geothermal: 'Geothermal', renewable: 'Wind or solar', plant: 'Another power plant', grid: 'Substation or firm grid power', building: 'A building with power', industrial: 'An industrial site', other: 'Something else' };
  var CONTRACT = { none: 'not sold today', short: 'sold, ending within 3 years', long: 'sold, for longer than 3 years', unsure: 'not sure' };
  // Another country: the state box asks for the region and the country instead (sent in the same field)
  var st = form.querySelector('[name=state]'), stLabel = form.querySelector('label[for=' + st.id + ']');
  function abroad() {
    var on = form.querySelector('[name=country]:checked').value === 'XX';
    stLabel.textContent = on ? 'Region and country' : 'State or province';
    st.placeholder = on ? 'e.g. Tuscany, Italy' : 'e.g. TX';
  }
  form.addEventListener('change', abroad);
  form.addEventListener('reset', function () { setTimeout(abroad, 0); });
  abroad();
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var d = new FormData(form);
    var g = function (k) { return String(d.get(k) || '').trim(); };
    var size = g('size'), unit = g('unit'), src = g('source');
    var where = g('place') + ', ' + g('state') + (g('country') === 'CA' ? ', Canada' : '');
    var body = ['Name: ' + g('name'), 'Company: ' + g('org'), 'Email: ' + g('email'), 'Phone: ' + g('phone'), 'Where: ' + where,
      'Energy: ' + LABEL[src] + (size ? ', about ' + size + ' ' + unit : ''), 'Sold today: ' + CONTRACT[g('contract')],
      'Gas pipeline: ' + g('pipe'), 'Fiber: ' + g('fiber'), 'Land: ' + (g('acres') ? g('acres') + ' acres' : 'not given'),
      'Coordinates: ' + (g('coords') || 'not given'), 'Role: ' + g('role'), 'Authority: ' + g('authority'), '', g('notes')];
    var fields = {};
    ['country', 'place', 'state', 'coords', 'acres', 'source', 'size', 'unit', 'contract', 'pipe', 'fiber', 'role', 'authority', 'name', 'org', 'email', 'phone', 'notes', 'consent']
      .forEach(function (k) { fields[k] = g(k); });
    var visit = null;
    try { visit = JSON.parse(sessionStorage.getItem('ac-visit') || 'null'); } catch (err) {}
    acSendForm(form, 'site', fields, { subject: 'Site submission: ' + where, body: body.join('\n') }, visit);
  });
})();

// Home: the 3D black hole round the hero's logo, and the same black hole under the middle card of "Three ways in".
// A disk of grains on real orbits, bent over and under the hole by a point-mass lens, with the hero's three live lines.
// It replaces the hero's flat lines, dust and fallers, and the section's flat lines and runners (see AC_NEWBH above).
(function () {
  var INK = { dark: [243, 244, 246], light: [11, 12, 14] };
  var gapOn = true, theme = 'dark', small = innerWidth < 720, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2, rnd = Math.random;
  function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }

  // 3D: the disk lies in the X-Z plane, Y is up, Z points away from the viewer.
  // The camera sits a little above the disk (inc) and can roll; far points are pushed
  // outward by a point-mass lens, so the back of the disk arcs over and under the logo.
  function P(st, x, y, z, lens) {
    var y1 = y * st.ci + z * st.si, z1 = -y * st.si + z * st.ci;
    var X = x * st.cr - y1 * st.sr, Y = x * st.sr + y1 * st.cr;
    var k = st.D / (st.D + z1), m = 1; X *= k; Y *= k;
    if ((z1 > 0 || st.o.both) && lens) {
      var b = Math.sqrt(X * X + Y * Y) || 1e-6, q = Math.min(1, Math.abs(z1) / 0.3), w = q * q * (3 - 2 * q) * lens;
      var root = Math.sqrt(b * b + 4 * st.E * st.E * w), bn = (b + root) / 2, sx, sy, sa = 0, a2 = 0, R2 = 0; m = bn / b;
      if (st.o.sec) {
        // The far side's light also comes round under the hole: drawn as the mirror of the arc over
        // the top, so over and under match. It fades where the lens barely moves a point (out at
        // the sides), so it never doubles the near side.
        // Placed from the resting view (so at rest it sits on the bottom live line exactly as before),
        // then moved the same way the point itself moves when the pointer tips the view, so the arc
        // under the ring travels with the rest of the ring instead of drifting apart from it.
        var i0 = st.o.inc, c0 = Math.cos(i0), s0 = Math.sin(i0);
        var y1r = y * c0 + z * s0, z1r = -y * s0 + z * c0, kr = st.D / (st.D + z1r);
        var Xr = (x * st.cr - y1r * st.sr) * kr, Yr = (x * st.sr + y1r * st.cr) * kr;
        var br = Math.sqrt(Xr * Xr + Yr * Yr) || 1e-6, qr = Math.min(1, Math.abs(z1r) / 0.3), wr = qr * qr * (3 - 2 * qr) * lens;
        var bnr = (br + Math.sqrt(br * br + 4 * st.E * st.E * wr)) / 2;
        // sits on the bottom live line (radius about 0.5 below the core), hugging it like the arc on top
        var rs = gapOn ? Math.max(0.47, Math.min(bnr * 0.94, 0.5 + Math.max(0, bnr - 0.5) * 0.35)) : 0.42 + Math.max(0, bnr - 0.42) * 0.6;
        var FOL = 0.55, dX = (X - Xr) * FOL, dY = (Y - Yr) * FOL;
        // mirror across the ring's own (rolled) line, not the screen's horizontal, so rolling the view
        // turns the arc under the ring the same way as the arc on top (identical when there is no roll)
        var ux = Xr / br, uy = Yr / br, ud = 2 * (ux * st.cr + uy * st.sr);
        var mx = (ud * st.cr - ux) * rs + dX, my = -((ud * st.sr - uy) * rs + dY);
        sx = st.cx + mx * st.S; sy = st.cy + my * st.S; R2 = Math.sqrt(mx * mx + my * my) * st.S; a2 = Math.atan2(my, mx); sa = Math.min(1, Math.max(0, (bn - b - 0.04) / 0.2));
      }
      X *= bn / b; Y *= bn / b;
    }
    return { x: st.cx + X * st.S, y: st.cy - Y * st.S, z: z1, k: k, X: X, sx: sx, sy: sy, sa: sa,
      m: m, R1: Math.sqrt(X * X + Y * Y) * st.S, a1: Math.atan2(-Y, X), R2: R2, a2: a2 };
  }

  // Real light bending round a black hole (Schwarzschild). Rays are traced once from the viewer
  // (u'' = 3Mu^2 - u, with u = 1/r) and tabled: for a grain at distance r whose direction is an angle
  // phi from the line of sight, the radius b at which its light reaches the viewer. phi in [0, pi] is
  // the direct image; 2pi - phi is the second image, whose light goes round the other side of the hole.
  // Units: the logo's symbol width is 1. Nothing shows inside the shadow, radius 3*sqrt(3)*M.
  var BH = (function () {
    var M = 0.1, NR = 64, NP = 512, RMIN = 0.5, RMAX = 12, lr0 = Math.log(RMIN), dl = (Math.log(RMAX) - lr0) / (NR - 1);
    var bc = 3 * Math.sqrt(3) * M, uMax = 1 / (2 * M), rows = [], j, k;
    for (j = 0; j < NR; j++) rows.push([[0, 0]]);
    function f(u) { return 3 * M * u * u - u; }
    function trace(b) {
      var u = 0, v = 1 / b, phi = 0;
      while (phi < TAU + 0.2) {
        var h = Math.min(0.01, 0.01 / (Math.abs(v) + 1e-9));
        var k1u = v, k1v = f(u), k2u = v + h / 2 * k1v, k2v = f(u + h / 2 * k1u),
          k3u = v + h / 2 * k2v, k3v = f(u + h / 2 * k2u), k4u = v + h * k3v, k4v = f(u + h * k3u);
        var nu = u + h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u), nv = v + h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
        // note where the ray crosses each tabled radius
        var ja = u > 0 ? (-Math.log(u) - lr0) / dl : 1e9, jb = nu > 0 ? (-Math.log(nu) - lr0) / dl : 1e9;
        var lo = Math.max(0, Math.ceil(Math.min(ja, jb))), hi = Math.min(NR - 1, Math.floor(Math.max(ja, jb)));
        for (var q = lo; q <= hi; q++) {
          var uq = Math.exp(-(lr0 + q * dl)), t = (uq - u) / (nu - u);
          if (t >= 0 && t <= 1) rows[q].push([phi + t * h, b]);
        }
        u = nu; v = nv; phi += h;
        if (u > uMax || u < 0) break;
      }
    }
    var bs = [];
    for (k = 1; k <= 90; k++) bs.push(bc * k / 90.5);
    for (k = 0; k <= 70; k++) bs.push(bc * (1 + Math.pow(10, -7 + k * 6.5 / 70)));
    for (k = 1; k <= 260; k++) bs.push(bc * 1.4 + (RMAX * 1.05 - bc * 1.4) * Math.pow(k / 260, 1.6));
    bs.forEach(trace);
    var T = new Float32Array(NR * NP);
    for (j = 0; j < NR; j++) {
      var row = rows[j].sort(function (a, c) { return a[0] - c[0]; }), m = 0;
      for (k = 0; k < NP; k++) {
        var ph = k / (NP - 1) * TAU;
        while (m < row.length - 2 && row[m + 1][0] < ph) m++;
        var A = row[m], B = row[m + 1];
        T[j * NP + k] = (!B || ph > B[0] || ph < A[0]) ? -1 : A[1] + (B[1] - A[1]) * (ph - A[0]) / ((B[0] - A[0]) || 1);
      }
    }
    return {
      M: M, bc: bc,
      b: function (r, phi) {
        if (r >= RMAX) return -2;
        var fr = Math.max(0, (Math.log(r) - lr0) / dl), fp = phi / TAU * (NP - 1);
        var j0 = Math.min(NR - 2, fr | 0), k0 = Math.min(NP - 2, Math.max(0, fp | 0)), tr = Math.min(1, fr - j0), tp = fp - k0;
        var a = T[j0 * NP + k0], b = T[j0 * NP + k0 + 1], c = T[(j0 + 1) * NP + k0], d = T[(j0 + 1) * NP + k0 + 1];
        if (a < 0 || b < 0 || c < 0 || d < 0) return -1;
        return (a * (1 - tp) + b * tp) * (1 - tr) + (c * (1 - tp) + d * tp) * tr;
      }
    };
  })();

  // Where a point in the disk's space shows on screen once the hole bends its light. The viewer is far
  // off along -Z after inclination and roll. Gives the direct image and the second image, which sits
  // on the opposite side of the hole, close round the shadow.
  function LR(st, x, y, z) {
    var y1 = y * st.ci + z * st.si, z1 = -y * st.si + z * st.ci;
    var X = x * st.cr - y1 * st.sr, Y = x * st.sr + y1 * st.cr;
    var r = Math.sqrt(x * x + y * y + z * z), rho = Math.sqrt(X * X + Y * Y) || 1e-6, phi = Math.atan2(rho, -z1);
    var b1 = BH.b(r, phi), b2 = BH.b(r, TAU - phi), ux = X / rho, uy = Y / rho;
    if (b1 === -2) b1 = rho;
    // A lensed point is stretched along the ring by b/rho (and its flux grows with it), so a grain
    // behind the hole shows as a short arclet; the second image is also squeezed toward the shadow.
    return { x: st.cx + ux * b1 * st.S, y: st.cy - uy * b1 * st.S, z: z1, ok: b1 > 0, X: X,
      r1: b1 * st.S, a1: Math.atan2(-uy, ux), m1: Math.min(60, b1 / rho),
      sa: b2 > 0, r2: b2 * st.S, a2: Math.atan2(uy, -ux), m2: Math.min(60, b2 / rho) };
  }
  function arclet(c, st, R, ang, len, w, a) {
    c.globalAlpha = Math.min(1, a); c.lineWidth = w;
    c.beginPath(); c.arc(st.cx, st.cy, R, ang - len / (2 * R), ang + len / (2 * R)); c.stroke();
  }
  function ldotR(st, p, s, a, a2) {
    if (p.ok && a > 0.004) {
      var c = p.z > 0 ? st.b : st.f;
      if (p.m1 < 1.6) { c.globalAlpha = Math.min(1, a); c.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
      else arclet(c, st, p.r1, p.a1, s * Math.min(p.m1, 9), s, a * Math.min(2.2, Math.sqrt(Math.max(1, p.m1 / 9))));
    }
    if (p.sa && a2 > 0.004) arclet(st.b, st, p.r2, p.a2, s * Math.max(1, Math.min(p.m2, 9)), s * 0.7, a2 * 0.6 * Math.min(2.2, Math.sqrt(Math.max(1, p.m2 / 9))));
  }

  // Draw a closed 3D curve; far parts go behind the logo, near parts in front.
  function curve(st, n, at, lens, alpha, width) {
    var prev = null;
    for (var i = 0; i <= n; i++) {
      var p = at(i / n); p = P(st, p[0], p[1], p[2], lens);
      if (prev) {
        var c = (p.z + prev.z) > 0 ? st.b : st.f, a = alpha(p, i / n);
        if (a > 0.004) { c.globalAlpha = a; c.lineWidth = width; c.beginPath(); c.moveTo(prev.x, prev.y); c.lineTo(p.x, p.y); c.stroke(); }
        var sa = Math.min(p.sa || 0, prev.sa || 0) * a;
        if (sa > 0.004) { st.b.globalAlpha = sa; st.b.lineWidth = width; st.b.beginPath(); st.b.moveTo(prev.sx, prev.sy); st.b.lineTo(p.sx, p.sy); st.b.stroke(); }
      }
      prev = p;
    }
  }
  // Light bending stretches a grain behind the hole along the arc by m = bent / straight distance.
  // A single dot would leave the arcs over and under the ring nearly empty when the disk is seen
  // flat, so a stretched grain is drawn as a few dots spread along its arc.
  var SPREAD = [0, -0.5, 0.5, -0.25, 0.25, -0.75, 0.75];
  function along(c, cx, cy, R, ang, n, len, s, a) {
    c.globalAlpha = Math.min(1, a);
    for (var i = 0; i < n; i++) {
      var t = ang + SPREAD[i] * len / R;
      c.fillRect(cx + R * Math.cos(t) - s / 2, cy + R * Math.sin(t) - s / 2, s, s);
    }
  }
  // phones draw the grains finer: the hole is small there, so full-size grains read as coarse
  var FINE = small ? 0.55 : 1;
  function dot(st, p, s, a) {
    s *= FINE;
    var c = p.z > 0 ? st.b : st.f, n = p.m > 1.6 ? Math.min(7, Math.round(p.m / 1.4)) : 1, len = s * Math.min(p.m, 16) * 1.6;
    if (n === 1) { c.globalAlpha = Math.min(1, a); c.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
    else along(c, st.cx, st.cy, p.R1, p.a1, n, len, s, a);
    if (p.sa > 0.02) {
      if (n === 1) { st.b.globalAlpha = Math.min(1, a * p.sa); st.b.fillRect(p.sx - s / 2, p.sy - s / 2, s, s); }
      else along(st.b, st.cx, st.cy, p.R2, p.a2, n, len * 0.8, s, a * p.sa);
    }
  }

  // The live hero's three horizon lines (site.js): straight lines bent round the logo by a point-mass lens,
  // fading out toward their ends, softly breathing.
  var canBlur = 'filter' in document.createElement('canvas').getContext('2d');
  function liveLines(st, t) {
    var c = st.b, ink = INK[theme], S = st.S, E = 0.44 * S, DISK = 0.5;
    var rgba = function (a) { return 'rgba(' + ink.join(',') + ',' + Math.max(0, a).toFixed(3) + ')'; };
    var lens = function (x, y) { var b = Math.hypot(x, y) || 0.001, k = (b + Math.sqrt(b * b + 4 * E * E)) / 2 / b; return [st.cx + x * k, st.cy + y * k]; };
    var breathe = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 5.5), glow = 0.75 + 0.25 * breathe, L = Math.min(2.6 * S, st.w * 0.46);
    var grad = function (a, cc) {
      var g = (cc || c).createLinearGradient(st.cx - L, 0, st.cx + L, 0);
      g.addColorStop(0, rgba(0)); g.addColorStop(0.3, rgba(a * 0.35)); g.addColorStop(0.5, rgba(a)); g.addColorStop(0.7, rgba(a * 0.35)); g.addColorStop(1, rgba(0));
      return g;
    };
    c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    [0, -0.1, 0.1].forEach(function (off) {
      var main = off === 0, base = (main ? 0.5 : 1) * glow * (theme === 'dark' ? 1 : 0.85);
      c.beginPath();
      for (var x = -L, n = 0; x <= L; x += 1.5, n++) { var p = lens(x, off * S); n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
      if (canBlur) { c.save(); c.strokeStyle = grad(Math.min(1, base * 3.6) * DISK); c.lineWidth = main ? 1.3 : 1; c.filter = 'blur(0.8px)'; c.stroke(); c.restore(); }
      var dp = Math.min(window.devicePixelRatio || 1, 2), hw = (main ? 0.32 : 0.23) * dp, a1 = Math.min(1, base * 2.8) * Math.min(1, hw);
      c.strokeStyle = grad((1 - Math.pow(1 - a1, 4)) / 1.3 * DISK); c.lineWidth = 1.8 / dp; c.stroke();
      if (main) {
        // On the live site the middle line's straight piece across the ring (where it jumps from one side of the
        // lens to the other) shows through the centre point. Here the logo sits over this canvas, so that one
        // piece is drawn again on the front canvas, with exactly the same strokes.
        var f = st.f, xa = -L + Math.floor(L / 1.5) * 1.5, pa = lens(xa, 0), pb = lens(xa + 1.5, 0);
        f.save(); f.globalCompositeOperation = 'source-over'; f.globalAlpha = 1;
        f.beginPath(); f.moveTo(pa[0], pa[1]); f.lineTo(pb[0], pb[1]);
        if (canBlur) { f.save(); f.strokeStyle = grad(Math.min(1, base * 3.6) * DISK, f); f.lineWidth = 1.3; f.filter = 'blur(0.8px)'; f.stroke(); f.restore(); }
        f.strokeStyle = grad((1 - Math.pow(1 - a1, 4)) / 1.3 * DISK, f); f.lineWidth = 1.8 / dp; f.stroke();
        f.restore();
      }
    });
    c.restore();
  }

  var OPTS = {
    // A: dense Keplerian grain disk with lensing and brighter approaching side.
    // A, refined: flat, crisp rings bent over and under the logo, sparse grains, particles falling in.
    refined: {
      inc: 0.08, D: 10, E: 0.47, lens: 1, sec: true, tilt: 0.35, roll: 0.16,
      RINGS: [[1.15, 0.5], [1.8, 0.62], [2.6, 0.42]], // paths the grains ride
      LINES: [],                                      // no fine lines: the disk is grains only
      init: function (st) {
        st.g = []; st.fall = []; st.next = 0.4;
        // most grains ride on the horizon rings, so they trace the bending lines like the live hero
        // a full disk of grains, like option A: dense near the centre, thinning outward
        for (var i = 0, n = small ? 1600 : 4000; i < n; i++) st.g.push(this.grain(this.inDisk()));
      },
      inDisk: function () { var e = this.edge(); return e * Math.pow(3.05 / e, Math.pow(rnd(), 1.6)); },
      edge: function () { return gapOn ? 0.74 : 0.62; }, // inner edge of the disk
      // how far grains rise above and below the disk at each distance: most near the ring,
      // tapering to a point far out, so the two sides form long sharp cones
      height: function (r) { return r < 1.2 ? 0.16 * r / 1.2 : 0.16 * Math.pow(Math.max(0, 1 - (r - 1.2) / 2.2), 1.6); },
      onRing: function () { var L = this.RINGS[(rnd() * this.RINGS.length) | 0]; return L[0] + gauss() * 0.05;
      },
      // Each grain has its own slightly tilted orbit, so it rises above the disk and dips below it
      // as it goes round. No loose haze: every grain stays close to the disk.
      grain: function (r) {
        var haze = false;
        return { r: r, a: rnd() * TAU, hz: gauss() * (haze ? 2.4 : 1), node: rnd() * TAU, s: 0.8 + rnd() * 0.9,
          o: (0.35 + rnd() * 0.65) * Math.pow(Math.min(1, 1.3 / r), 0.75) * (haze ? 0.7 : 1), age: 9 };
      },
      // orbital speed, softened near the hole so the inner grains don't whip round the bend
      speed: function (r) { return 0.42 / (Math.pow(r, 1.5) + 0.35); },
      draw: function (st, t, dt) {
        var self = this;
        // crisp horizon rings, brighter on the side turning toward you, fading out at their far ends like today's lines
        this.LINES.forEach(function (L) {
          var R = L[0];
          curve(st, 420, function (u) { var a = u * TAU; return [R * Math.cos(a), 0, R * Math.sin(a)]; }, 1,
            function (p) { var e = Math.abs(p.X) / (R * 1.04); return L[1] * Math.max(0, 1 - e * e * e * e) * (0.7 + 0.3 * Math.max(0, p.X / R)); }, 1);
        });
        for (var i = 0; i < st.g.length; i++) {
          var g = st.g[i];
          g.a += self.speed(g.r) * dt; g.age += dt;
          // grains slowly spiral in; at the inner edge they fade into the hole and a new one appears further out
          g.r -= dt * 0.018 / g.r;
          if (g.r < self.edge() - 0.02) { g = st.g[i] = self.grain(1.4 + rnd() * 1.6); g.age = 0; }
          var ca = Math.cos(g.a), sa = Math.sin(g.a), lift = g.hz * self.height(g.r) * Math.sin(g.a - g.node);
          // the outer disk warps toward edge-on, so far out the two sides close into sharp cones
          var wq = Math.min(1, Math.max(0, (g.r - 1.15) / 1.45)), warp = wq * wq * (3 - 2 * wq) * 0.9 * Math.tan(st.inc);
          var p = P(st, g.r * ca, lift - g.r * sa * warp, g.r * sa, 1);
          var inner = Math.min(1, Math.max(0, (g.r - self.edge() + 0.02) / 0.2)); inner = inner * inner * (3 - 2 * inner);
          dot(st, p, g.s, g.o * (0.55 + 0.45 * (0.5 + 0.5 * ca)) * Math.min(1, Math.max(0, (3.15 - g.r) / 0.95)) * inner * Math.min(1, g.age / 1.5));
        }
        // fine particles drift in from around the hero, spiral down and become part of the disk
        var dt0 = dt;
        st.next -= dt * (st.fallK || 1);
        if (st.next <= 0 && st.fall.length < (small ? 5 : 9)) {
          st.next = 0.5 + rnd() * 0.9;
          var far = Math.max(st.w, st.h) * 0.62 / st.S;
          var nf = { r: far * (0.75 + rnd() * 0.3), a: rnd() * TAU, y: (rnd() - 0.5) * 1.6, rt: this.inDisk(), s: 0.9 + rnd() * 0.5, o: 0.7 + rnd() * 0.3, trail: [], age: 0 };
          if (rnd() < 0.35) {
            // some start high above or below the disk (straight over, or off on a diagonal) and settle onto it
            // as they come in, so they arrive flat like the rest
            var vt = st.h * 0.5 / st.S;
            nf.r = far * (0.15 + rnd() * 0.6); nf.y = (rnd() < 0.5 ? -1 : 1) * vt * (0.9 + rnd() * 0.3);
            nf.y0 = nf.y; nf.r0 = nf.r;
          }
          st.fall.push(nf);
        }
        st.fall = st.fall.filter(function (f) {
          var dt = dt0 * (st.fallK || 1); // particles coming in from outside keep their original speed in every version
          f.age += dt;
          f.a += 0.42 * Math.pow(f.r, -1.5) * dt * 1.6;
          f.r -= dt * (0.32 + 0.9 / f.r) * (f.r - f.rt + 0.15) / (f.r + 0.5);
          if (f.y0 !== undefined) { var u = Math.max(0, (f.r - f.rt) / (f.r0 - f.rt)); f.y = f.y0 * u * u * (3 - 2 * u); }
          else f.y *= Math.exp(-dt * 0.9);
          var p = P(st, f.r * Math.cos(f.a), f.y, f.r * Math.sin(f.a), 1);
          f.trail.push(p); if (f.trail.length > 18) f.trail.shift();
          var fade = Math.min(1, f.age / 1.2);
          for (var k = 1; k < f.trail.length; k++) {
            var q = f.trail[k], q0 = f.trail[k - 1], c = q.z > 0 ? st.b : st.f;
            c.globalAlpha = f.o * fade * (k / f.trail.length) * 0.5; c.lineWidth = FINE;
            c.beginPath(); c.moveTo(q0.x, q0.y); c.lineTo(q.x, q.y); c.stroke();
          }
          dot(st, p, f.s + 0.4, f.o * fade);
          if (f.r - f.rt < 0.04) { // joined the orbit: hand over to the disk
            var g = self.grain(f.rt); g.a = f.a; g.node = f.a; // joins level with the disk, then starts its own tilt g.o = Math.min(1, g.o * 1.5); st.g[(rnd() * st.g.length) | 0] = g;
            return false;
          }
          return true;
        });
        // no mask: the gap round the ring comes from the bending (E), so nothing gets erased
      }
    },
    // Physics accurate: a thin disk of grains on real orbits round a ray-traced black hole.
    physics: {
      inc: 0.15, tilt: 0.45, roll: 0.18, D: 10,
      RIN: 0.7, ROUT: 2.2,
      init: function (st) {
        st.g = []; st.fall = []; st.next = 0.4;
        for (var i = 0, n = small ? 3000 : 8000; i < n; i++) st.g.push(this.grain(this.inDisk()));
      },
      // dense near the inner edge, thinning outward
      inDisk: function () { return this.RIN * Math.pow(this.ROUT / this.RIN, Math.pow(rnd(), 3)); },
      // Each grain is on its own circular orbit, tilted a touch out of the disk plane, so the disk has
      // some thickness: most near the inner edge, thinning to a sharp edge further out.
      grain: function (r) {
        return { r: r, a: rnd() * TAU, i: gauss() * 0.014 * Math.max(0.35, 1.3 - r / 2.4), node: rnd() * TAU,
          s: 0.7 + rnd() * 0.7, o: (0.35 + rnd() * 0.5) * Math.pow(Math.min(1, 1.1 / r), 0.9), age: 9 };
      },
      // Kepler: angular speed falls off as r^-1.5
      w: function (r) { return 0.42 * Math.pow(r, -1.5); },
      // Doppler beaming: the side coming toward you is brighter, the side going away dimmer.
      // At angle a the orbit moves along (-sin a, 0, cos a), so its speed away from you goes as cos a.
      beam: function (r, ca) {
        var beta = Math.sqrt(BH.M / r) * 0.8, g = Math.sqrt(1 - beta * beta) / (1 + beta * ca * Math.cos(0));
        return Math.pow(g, 1.6);
      },
      // a circle of radius r in a plane tilted by inc about the line at angle node
      pos: function (r, a, inc, node) {
        return [r * Math.cos(a), r * Math.sin(a - node) * Math.sin(inc), r * Math.sin(a) * Math.cos(inc)];
      },
      draw: function (st, t, dt) {
        var self = this;
        for (var i = 0; i < st.g.length; i++) {
          var g = st.g[i];
          g.a += self.w(g.r) * dt; g.age += dt;
          // slow inward drift; at the inner edge a grain fades out and a new one starts further out
          g.r -= dt * 0.012 / g.r;
          if (g.r < self.RIN - 0.03) { g = st.g[i] = self.grain(self.inDisk() + 0.5); g.age = 0; }
          var q = self.pos(g.r, g.a, g.i, g.node), p = LR(st, q[0], q[1], q[2]);
          var inner = Math.min(1, Math.max(0, (g.r - self.RIN + 0.03) / 0.12)), outer = Math.min(1, Math.max(0, (self.ROUT + 0.2 - g.r) / 1.1));
          var A = g.o * self.beam(g.r, Math.cos(g.a)) * inner * inner * outer * Math.min(1, g.age / 1.5) * 0.85;
          ldotR(st, p, g.s, A, A);
        }
        // fine particles drift in from around the hero, spiral down and join the disk
        st.next -= dt;
        if (st.next <= 0 && st.fall.length < (small ? 3 : 5)) {
          st.next = 0.6 + rnd() * 0.9;
          var far = Math.min(Math.max(st.w, st.h) * 0.6 / st.S, 10);
          st.fall.push({ r: far * (0.75 + rnd() * 0.3), a: rnd() * TAU, y: (rnd() - 0.5) * 1.2, rt: this.inDisk(), s: 1 + rnd() * 0.5, o: 0.7 + rnd() * 0.3, trail: [], age: 0 });
        }
        st.fall = st.fall.filter(function (f) {
          f.age += dt;
          f.a += self.w(f.r) * 1.3 * dt;
          f.r -= dt * (0.3 + 0.8 / f.r) * (f.r - f.rt + 0.12) / (f.r + 0.5);
          f.y *= Math.exp(-dt * 0.9);
          var p = LR(st, f.r * Math.cos(f.a), f.y, f.r * Math.sin(f.a));
          if (p.ok) { f.trail.push(p); if (f.trail.length > 16) f.trail.shift(); }
          var fade = Math.min(1, f.age / 1.2);
          for (var k = 1; k < f.trail.length; k++) {
            var q = f.trail[k], q0 = f.trail[k - 1], c = q.z > 0 ? st.b : st.f;
            if (Math.abs(q.x - q0.x) + Math.abs(q.y - q0.y) > st.S) continue;
            c.globalAlpha = f.o * fade * (k / f.trail.length) * 0.45; c.lineWidth = 1;
            c.beginPath(); c.moveTo(q0.x, q0.y); c.lineTo(q.x, q.y); c.stroke();
          }
          ldotR(st, p, f.s, f.o * fade, f.o * fade);
          if (f.r - f.rt < 0.04) { // joined the orbit: hand over to the disk
            var g = self.grain(f.rt); g.a = f.a; g.node = f.a; st.g[(rnd() * st.g.length) | 0] = g;
            return false;
          }
          return true;
        });
      }
    },
    lensed: {
      inc: 0.17, D: 9, lens: 1,
      init: function (st) {
        var n = small ? 1300 : 3200; st.g = [];
        for (var i = 0; i < n; i++) {
          var r = 0.62 * Math.pow(5, Math.pow(rnd(), 1.4));
          st.g.push({ r: r, a: rnd() * TAU, w: 0.42 * Math.pow(r, -1.5), y: gauss() * 0.012 * r, s: 0.8 + rnd() * 0.9, o: (0.35 + rnd() * 0.65) * Math.min(1, 1.15 / r) });
        }
      },
      draw: function (st, t, dt) {
        for (var i = 0; i < st.g.length; i++) {
          var g = st.g[i]; g.a += g.w * dt;
          var ca = Math.cos(g.a), sa = Math.sin(g.a), p = P(st, g.r * ca, g.y, g.r * sa, 1);
          var beam = 0.45 + 0.55 * (0.5 + 0.5 * ca); // the side moving toward the viewer is brighter
          var edge = Math.min(1, (3.1 - g.r) / 0.8);
          dot(st, p, g.s * p.k, g.o * beam * edge * 0.9);
        }
        // three faint orbit lines, the hero's horizon, now as rings in the disk
        [0.95, 1.55, 2.4].forEach(function (R, j) {
          curve(st, 260, function (u) { var a = u * TAU; return [R * Math.cos(a), 0, R * Math.sin(a)]; }, 1,
            function (p) { return (0.18 - j * 0.04) * (0.55 + 0.45 * Math.max(0, p.X / R)); }, 1);
        });
      }
    },
    // B: the current hero's three horizon lines and dust, as rings that slowly rock open.
    today: {
      inc: 0.03, D: 10, lens: 1,
      rock: function (t) { return 0.03 + 0.2 * (0.5 - 0.5 * Math.cos(t * TAU / 18)); },
      init: function (st) {
        st.g = [];
        for (var i = 0; i < (small ? 110 : 240); i++) st.g.push({ r: 0.55 + Math.pow(rnd(), 1.6) * 1.6, a: rnd() * TAU, y: gauss() * 0.03, s: 0.9 + rnd() * 0.9, o: 0.35 + rnd() * 0.55 });
        st.g.forEach(function (g) { g.w = 0.35 * Math.pow(g.r, -1.5); });
      },
      draw: function (st, t, dt) {
        [[0, 1], [-0.1, 0.55], [0.1, 0.55]].forEach(function (L) {
          curve(st, 320, function (u) { var a = u * TAU; return [2.6 * Math.cos(a), L[0], 2.6 * Math.sin(a)]; }, 1,
            function (p) { var e = Math.abs(p.X) / 2.7; return 0.5 * L[1] * Math.max(0, 1 - e * e * e); }, 1);
        });
        for (var i = 0; i < st.g.length; i++) {
          var g = st.g[i]; g.a += g.w * dt;
          dot(st, P(st, g.r * Math.cos(g.a), g.y, g.r * Math.sin(g.a), 1), g.s, g.o * 0.9);
        }
      }
    },
    // C: tilted rings precessing around the logo, each with a bead of light.
    rings: {
      inc: 0.2, D: 8, lens: 0.55,
      init: function (st) {
        st.r = [];
        var n = 6;
        for (var i = 0; i < n; i++) st.r.push({ R: 0.7 + i * 0.2, tilt: 0.15 + (i % 3) * 0.42 + rnd() * 0.12, ph: i * TAU / n + rnd(), pw: (i % 2 ? 1 : -1) * (0.05 + rnd() * 0.04), b: rnd(), bw: 0.12 + rnd() * 0.08 });
      },
      draw: function (st, t, dt) {
        st.r.forEach(function (o) {
          o.ph += o.pw * dt; o.b += o.bw * dt / o.R;
          var ct = Math.cos(o.tilt), stt = Math.sin(o.tilt), cp = Math.cos(o.ph), sp = Math.sin(o.ph);
          // basis of the ring's plane: u along the node line, v tilted up by "tilt"
          var u = [cp, 0, sp], v = [-sp * ct, stt, cp * ct];
          var at = function (q) { var a = q * TAU, c = Math.cos(a) * o.R, s = Math.sin(a) * o.R; return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; };
          curve(st, 220, at, 0.55, function (p) { return p.z > 0 ? 0.16 : 0.42; }, 1);
          var b = at(o.b % 1), p = P(st, b[0], b[1], b[2], 0.55);
          dot(st, p, 2.6, p.z > 0 ? 0.6 : 1);
        });
      }
    },
    // D: a funnel grid under the logo with dust spiralling down.
    well: {
      inc: 0.42, D: 9, lens: 0, below: true,
      init: function (st) {
        st.g = [];
        for (var i = 0; i < (small ? 140 : 320); i++) st.g.push(this.grain(true));
      },
      grain: function (fresh) { return { r: fresh ? 0.6 + rnd() * 3.2 : 3.4 + rnd() * 0.6, a: rnd() * TAU, s: 0.9 + rnd() * 0.8, o: 0.45 + rnd() * 0.5 }; },
      h: function (r) { return -0.55 * Math.pow(0.58 / r, 1.25); },
      draw: function (st, t, dt) {
        var self = this, h = this.h;
        for (var i = 0; i < 11; i++) {
          var R = 0.58 * Math.pow(1.22, i);
          if (R > 3.9) break;
          curve(st, 180, function (u) { var a = u * TAU; return [R * Math.cos(a), h(R), R * Math.sin(a)]; }, 0,
            function () { return 0.22 * Math.min(1, (3.9 - R) / 1.2); }, 1);
        }
        for (var k = 0; k < 32; k++) {
          var A = k * TAU / 32 + t * 0.02;
          curve(st, 40, function (u) { var r = 0.58 + u * 3.3; return [r * Math.cos(A), h(r), r * Math.sin(A)]; }, 0,
            function (p, u) { return 0.16 * Math.min(1, (1 - u) / 0.35); }, 1);
        }
        for (i = 0; i < st.g.length; i++) {
          var g = st.g[i];
          g.a += 0.5 * Math.pow(g.r, -1.5) * dt; g.r -= 0.09 * dt / Math.sqrt(g.r);
          if (g.r < 0.6) { st.g[i] = self.grain(false); continue; }
          var p = P(st, g.r * Math.cos(g.a), h(g.r) + 0.01, g.r * Math.sin(g.a), 0);
          var fade = Math.min(1, (g.r - 0.6) / 0.35) * Math.min(1, (4 - g.r) / 0.5);
          // all of the well sits below the logo, so it is drawn behind it
          p.z = 1; dot(st, p, g.s, g.o * fade);
        }
      }
    }
  };

  // A, refined, plus the live hero's lines
  OPTS.combo = Object.assign({}, OPTS.refined, {
    draw: function (st, t, dt) { OPTS.refined.draw.call(this, st, t, dt); liveLines(st, t); }
  });

  // A separate layer of particles that orbit along the live hero's three lines, on top of the disk.
  // Each grain orbits the hole. On the far side its light is bent round the ring the same way the
  // lines are: it rides the line over the top, and its second image rides the line underneath. On the
  // near side it runs along the middle line, straight across in front of the ring. Tilting the
  // hero moves the lanes the way a tilted orbit would. It never changes the disk.
  var LANE = 0.1, LENS_E = 0.44; // the live lines: offset 0.1 S above and below, bent with E = 0.44 S
  function haloInit(st, c) {
    st.h = [];
    for (var i = 0, n = small ? Math.round(c.n * 0.45) : c.n; i < n; i++)
      st.h.push({ r: 0.62 + Math.pow(rnd(), 1.4) * 2.0, a: rnd() * TAU, dy: gauss() * c.spread,
        s: 0.7 + rnd() * 0.8, o: c.o * (0.45 + rnd() * 0.55) });
  }
  function laneDot(st, ctx, x, y, lensW, s, a) {
    // roll, then bend round the hole exactly like the live lines
    var X = x * st.cr - y * st.sr, Y = x * st.sr + y * st.cr, b = Math.sqrt(X * X + Y * Y) || 1e-6;
    var E = LENS_E * lensW, k = (b + Math.sqrt(b * b + 4 * E * E)) / 2 / b;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillRect(st.cx + X * k * st.S - s / 2, st.cy - Y * k * st.S - s / 2, s, s);
  }
  function haloDraw(st, dt, c) {
    var tilt = st.inc - st.o.inc; // how far the pointer has tipped the view from the resting angle
    for (var i = 0; i < st.h.length; i++) {
      var g = st.h[i];
      g.a += 0.42 / (Math.pow(g.r, 1.5) + 0.35) * dt;
      var ca = Math.cos(g.a), sa = Math.sin(g.a), x = g.r * ca;
      var q = Math.min(1, Math.abs(sa) / 0.35), w = q * q * (3 - 2 * q);           // 0 at the sides, 1 behind / in front
      var off = (LANE + g.dy) * w + g.r * sa * tilt * 0.3;                               // lane height, plus the tilt
      var fade = Math.min(1, (2.75 - g.r) / 0.6) * Math.min(1, (g.r - 0.6) / 0.15);
      var A = g.o * (0.55 + 0.45 * (0.5 + 0.5 * ca)) * fade;
      if (sa > 0) {
        laneDot(st, st.b, x, off, w, g.s, A);                                      // over the top
        laneDot(st, st.b, x, -(LANE + g.dy) * w + g.r * sa * tilt * 0.55, w, g.s, A * 0.85); // and its image underneath
      } else {
        laneDot(st, st.f, x, g.dy * 0.5 + g.r * sa * st.inc * 0.3, 0, g.s, A);          // near side, in front
      }
    }
  }
  function withHalo(c) {
    return Object.assign({}, OPTS.refined, {
      init: function (st) { OPTS.refined.init.call(this, st); var d = c.d || 1; st.g.length = Math.round(st.g.length * d); haloInit(st, Object.assign({}, c, { n: Math.round(c.n * d) })); },
      // sp: orbit speed (1 = as now); it speeds up the particles only, not the lines' breathing
      draw: function (st, t, dt) { var v = dt * (c.sp || 1); st.fallK = 1 / (c.sp || 1); haloDraw(st, v, c); OPTS.refined.draw.call(this, st, t, v); liveLines(st, t); }
    });
  }
  OPTS.pick = withHalo({ n: 1500, spread: 0.012, o: 1, d: 0.5 });
  // the mouse tilt is kept very subtle: about an eighth of what it first was
  OPTS.pick.tilt = 0.045; OPTS.pick.roll = 0.02;

  // ---- Home hero: the black hole drawn round the hero's logo ----
  function clearLogo(st) {
    var f = st.f, b = st.b, R = 0.47 * st.S;
    f.globalCompositeOperation = 'destination-out'; f.globalAlpha = 1;
    var g = f.createRadialGradient(st.cx, st.cy, 0, st.cx, st.cy, R);
    var fe = st.fe; // how much the particles in front of the hole are faded (0 = full brightness)
    g.addColorStop(0, 'rgba(0,0,0,' + fe + ')'); g.addColorStop(0.8, 'rgba(0,0,0,' + fe * 0.8 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    f.fillStyle = g; f.beginPath(); f.arc(st.cx, st.cy, R, 0, TAU); f.fill();
    for (var i = 0; i < 4; i++) { f.globalAlpha = 0.4; f.fillRect(st.wm[0] + i * 4, st.wm[1] + i * 2, st.wm[2] - i * 8, st.wm[3] - i * 4); }
    b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1; b.fillStyle = '#000';
    b.beginPath(); b.arc(st.cx, st.cy, 0.37 * st.S, 0, TAU); b.fill();
    for (i = 0; i < 4; i++) { b.globalAlpha = 0.3; b.fillRect(st.wm[0] + i * 4, st.wm[1] + i * 2, st.wm[2] - i * 8, st.wm[3] - i * 4); }
    f.globalCompositeOperation = b.globalCompositeOperation = 'source-over'; f.globalAlpha = b.globalAlpha = 1;
  }
  window.AC_NEWBH = true;
  document.addEventListener('DOMContentLoaded', function () {
    var hero = document.querySelector('[data-hero]'); if (!hero) return;
    var inner = hero.querySelector(':scope > .hero-in'), logo = inner.querySelector('.alogo');
    theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var back = document.createElement('canvas'), front = document.createElement('canvas');
    var css = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    back.style.cssText = css + 'z-index:-1'; front.style.cssText = css + 'z-index:3';
    back.setAttribute('aria-hidden', 'true'); front.setAttribute('aria-hidden', 'true');
    hero.insertBefore(back, inner); hero.insertBefore(front, inner.nextSibling);
    var o = OPTS.pick;
    var st = { el: hero, o: o, back: back, front: front, logo: logo, inc: o.inc, tinc: o.inc, roll: 0, troll: 0, D: o.D, E: o.E || 0.44, on: true, ptr: false };
    st.b = back.getContext('2d'); st.f = front.getContext('2d');
    st.fe = 0.5; // particles passing in front of the hole are faded by half over the symbol
    // the hero symbol is 5% bigger than the stylesheet sets it, on every screen size
    function grow() {
      var sy = logo.querySelector('.sym'); if (!sy) return;
      sy.style.width = ''; var w = sy.getBoundingClientRect().width, pw = logo.getBoundingClientRect().width;
      if (w && pw) sy.style.width = (w / pw * 105) + '%';
    }
    function size() {
      grow();
      var dpr = Math.min(window.devicePixelRatio || 1, 2), r = hero.getBoundingClientRect();
      var core = logo.querySelector('.sym .core'), sym = logo.querySelector('.sym'), wm = logo.querySelector('.wm');
      if (!core || !sym || !wm) return false;
      core = core.getBoundingClientRect(); sym = sym.getBoundingClientRect(); wm = wm.getBoundingClientRect();
      st.w = r.width; st.h = r.height;
      [back, front].forEach(function (c) { c.width = st.w * dpr; c.height = st.h * dpr; });
      st.b.setTransform(dpr, 0, 0, dpr, 0, 0); st.f.setTransform(dpr, 0, 0, dpr, 0, 0);
      st.cx = core.left - r.left + core.width / 2; st.cy = core.top - r.top + core.height / 2; st.S = sym.width;
      st.wm = [wm.left - r.left - 10, wm.top - r.top - 6, wm.width + 20, wm.height + 12];
      return true;
    }
    size(); o.init(st);
    window.addEventListener('resize', size);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(inner);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    document.addEventListener('ac-theme', function (e) { theme = e.detail === 'dark' ? 'dark' : 'light'; setTimeout(size, 0); });
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      st.ptr = true; st.tinc = Math.max(0.02, o.inc + ny * (o.tilt || 0.7)); st.troll = -nx * (o.roll || 0.35);
    });
    hero.addEventListener('pointerleave', function () { st.ptr = false; st.tinc = o.inc; st.troll = 0; });
    new IntersectionObserver(function (en) { st.on = en[0].isIntersecting; }).observe(hero);
    var last = 0;
    function frame(now) {
      var t = now / 1000, dt = last ? Math.min(0.05, t - last) : 0.016; last = t;
      if (still) dt = 0;
      if (st.on && st.S) {
        var ink = INK[theme], col = 'rgb(' + ink.join(',') + ')';
        st.inc += (st.tinc - st.inc) * 0.06; st.roll += (st.troll - st.roll) * 0.06;
        st.ci = Math.cos(st.inc); st.si = Math.sin(st.inc); st.cr = Math.cos(st.roll); st.sr = Math.sin(st.roll);
        [st.b, st.f].forEach(function (c) {
          c.clearRect(0, 0, st.w, st.h);
          c.globalCompositeOperation = theme === 'dark' ? 'lighter' : 'source-over';
          c.fillStyle = c.strokeStyle = col;
        });
        o.draw(st, t, dt);
        clearLogo(st);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // "Three ways in": the same black hole as the hero, round the section's small symbol. The gas from the
  // cards (site.js) is its infall, so this copy brings in no particles of its own.
  document.addEventListener('DOMContentLoaded', function () {
    var sec = document.querySelector('.fl'); if (!sec) return;
    var box = sec.querySelector('.fl-sym'), fcv = sec.querySelector('.fl-cv'), ffr = sec.querySelector('.fl-front');
    if (!box || !fcv || !ffr) return;
    var back = document.createElement('canvas'), front = document.createElement('canvas');
    var css = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    var flo = 0.3; // much lighter than the hero: it sits on white
    back.style.cssText = css + 'z-index:-1;opacity:' + flo; front.style.cssText = css + 'z-index:1;opacity:' + flo;
    back.setAttribute('aria-hidden', 'true'); front.setAttribute('aria-hidden', 'true');
    sec.insertBefore(back, fcv.nextSibling); sec.insertBefore(front, ffr.nextSibling);
    // the symbol's rings sit lighter here too, so the hole reads as soft as its disk on the white
    var flr = 0.35;
    var rs = document.createElement('style'); rs.textContent = '.fl-sym .r1, .fl-sym .r2, .fl-sym .r3 { opacity: ' + flr + '; }'; document.head.appendChild(rs);
    var o = OPTS.pick;
    var st = { el: sec, o: o, back: back, front: front, inc: o.inc, tinc: o.inc, roll: 0, troll: 0, D: o.D, E: o.E || 0.44, on: false, ptr: false, fe: 0.5,
      wm: [-1000, -1000, 0, 0] };
    st.b = back.getContext('2d'); st.f = front.getContext('2d');
    var dpr = 1, ready = false;
    function secTheme() {
      var h = getComputedStyle(sec).getPropertyValue('--bg').trim().replace('#', '');
      if (h.length === 3) h = h.replace(/./g, '$&$&');
      var lum = (parseInt(h.slice(0, 2), 16) + parseInt(h.slice(2, 4), 16) + parseInt(h.slice(4, 6), 16)) / 3;
      return isNaN(lum) || lum > 128 ? 'light' : 'dark';
    }
    function place() {
      var core = box.querySelector('.core'), sym = box.querySelector('.sym'); if (!core || !sym) return false;
      var r = sec.getBoundingClientRect(), c = core.getBoundingClientRect();
      st.cx = c.left - r.left + c.width / 2; st.cy = c.top - r.top + c.height / 2; st.S = sym.getBoundingClientRect().width;
      return st.S > 0;
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); var r = sec.getBoundingClientRect();
      st.w = r.width; st.h = r.height;
      [back, front].forEach(function (c) { c.width = st.w * dpr; c.height = st.h * dpr; });
      st.b.setTransform(dpr, 0, 0, dpr, 0, 0); st.f.setTransform(dpr, 0, 0, dpr, 0, 0);
      return place();
    }
    window.addEventListener('resize', size);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(sec);
    sec.addEventListener('pointermove', function (e) {
      var r = sec.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      st.ptr = true; st.tinc = Math.max(0.02, o.inc + ny * (o.tilt || 0.7)); st.troll = -nx * (o.roll || 0.35);
    });
    sec.addEventListener('pointerleave', function () { st.ptr = false; st.tinc = o.inc; st.troll = 0; });
    new IntersectionObserver(function (en) { st.on = en[0].isIntersecting; }, { rootMargin: '80px' }).observe(sec);
    var last = 0;
    function frame(now) {
      var t = now / 1000, dt = last ? Math.min(0.05, t - last) : 0.016; last = t;
      if (still) dt = 0;
      if (!ready && size()) { o.init(st); ready = true; size(); }
      if (ready && st.on && place()) {
        var keep = theme; theme = secTheme(); // the section keeps its own background, so it has its own ink
        var ink = INK[theme], col = 'rgb(' + ink.join(',') + ')';
        st.inc += (st.tinc - st.inc) * 0.06; st.roll += (st.troll - st.roll) * 0.06;
        st.ci = Math.cos(st.inc); st.si = Math.sin(st.inc); st.cr = Math.cos(st.roll); st.sr = Math.sin(st.roll);
        [st.b, st.f].forEach(function (c) {
          c.clearRect(0, 0, st.w, st.h);
          c.globalCompositeOperation = theme === 'dark' ? 'lighter' : 'source-over';
          c.fillStyle = c.strokeStyle = col;
        });
        st.next = 1e9; // no infall of its own: the card gas is its infall
        o.draw(st, t, dt);
        clearLogo(st);
        theme = keep;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
})();

/* Edge light: the stretch of a card's platinum ring nearest the pointer brightens (styles.css, "Platinum ring"). */
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var SEL = '.card, .circ-card, .circ-hw, .seo-guide .quick-answer, .seo-guide .product-fit', REACH = 90, MAX = 6;
  var x = -1e4, y = -1e4, raf = 0, lit = [];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function paint() {
    raf = 0;
    var els = document.querySelectorAll(SEL), H = innerHeight, hits = [];
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (!r.width || r.bottom < -REACH || r.top > H + REACH) continue;
      var px = clamp(x, r.left, r.right), py = clamp(y, r.top, r.bottom);
      if (px === x && py === y) {
        var dl = x - r.left, dr = r.right - x, dt = y - r.top, db = r.bottom - y, m = Math.min(dl, dr, dt, db);
        if (m === dl) px = r.left; else if (m === dr) px = r.right; else if (m === dt) py = r.top; else py = r.bottom;
      }
      var d = Math.hypot(x - px, y - py);
      if (d < REACH) hits.push({ el: els[i], d: d, ex: px - r.left + 1, ey: py - r.top + 1 });
    }
    hits.sort(function (a, b) { return a.d - b.d; }); hits = hits.slice(0, MAX);
    var now = hits.map(function (h) {
      var a = 1 - h.d / REACH; a = a * a * (3 - 2 * a);
      h.el.style.setProperty('--ex', h.ex.toFixed(1) + 'px');
      h.el.style.setProperty('--ey', h.ey.toFixed(1) + 'px');
      h.el.style.setProperty('--ea', a.toFixed(3));
      return h.el;
    });
    lit.forEach(function (el) { if (now.indexOf(el) < 0) el.style.setProperty('--ea', '0'); });
    lit = now;
  }
  function ask() { if (!raf) raf = requestAnimationFrame(paint); }
  addEventListener('pointermove', function (e) { x = e.clientX; y = e.clientY; ask(); }, { passive: true });
  addEventListener('scroll', ask, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { x = y = -1e4; ask(); });
})();

/* Home: the hero's curved fade, the other way round, from the "Why" section into the black "Who we work with".
   Same curve and the same even-to-the-eye easing as the hero (see CURVE there), sized off the hero. */
(function () {
  // any section marked data-seam gets the fade from the white band above it
  function init(low) {
    var up = low && low.previousElementSibling, hero = document.querySelector('[data-hero]');
    if (!low || !up || low.__seam) return;
    // down: a black section above a white band, the hero's way round (black to white)
    var down = up.classList.contains('dark') && !low.classList.contains('dark');
    if (!down && !up.classList.contains('band')) return;
    low.__seam = 1; low.setAttribute('data-seam', ''); up.classList.add(down ? 'sb-lt' : 'sb-dk'); low.classList.add(down ? 'sa-dk' : 'sa-lt');
    var CURVE = { w: 123, d: 211, s: 23, y: -61, u: 190, t: 310 }, EXTRA = 110;
    function ss(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function sss(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
    function lstar(L) { var Y = L > 8 ? Math.pow((L + 16) / 116, 3) : L / 903.3; return Y <= 0.0031308 ? 12.92 * Y : 1.055 * Math.pow(Y, 1 / 2.4) - 0.055; }
    function bowl(inside, shape) {
      var a = 100 - CURVE.s, st = [];
      for (var i = 0; i <= 12; i++) { var e = ss(i / 12); st.push('rgba(0,0,0,' + (inside ? 1 - e : e).toFixed(4) + ') ' + (a + CURVE.s * i / 12).toFixed(2) + '%'); }
      return 'radial-gradient(' + shape + ', ' + st.join(', ') + ')';
    }
    up.classList.add('seam-top');
    function set() {
      var small = innerWidth < 720, W = up.offsetWidth;
      var H = hero ? hero.offsetHeight : innerHeight;
      up.style.setProperty('--seam-extra', (small ? 60 : EXTRA) + 'px');
      up.classList.add('seam-on'); low.classList.add('seam-on');
      // the fade starts just under the last of the "Why" content, at most u px above the seam
      var wrap = up.querySelector('.wrap'), gap = up.getBoundingClientRect().bottom - (wrap ? wrap.getBoundingClientRect().bottom : 0);
      var u = Math.round(Math.min(CURVE.u, Math.max(40, gap - 24))), t = small ? 200 : CURVE.t, total = u + t;
      // upper colour over lower: lightness runs evenly from the upper colour to the lower one
      var dark = (document.documentElement.getAttribute('data-theme') !== 'light') !== down; // is the upper colour the light one
      var sa = dark ? 1 : 0, sb = dark ? 0 : 1, a = [], b = [];
      for (var i = 0; i <= 60; i++) {
        var p = total * i / 60, L = 100 * (dark ? 1 - sss(p / total) : sss(p / total)), s = lstar(L);
        var al = Math.max(0, Math.min(1, (s - sb) / (sa - sb)));
        a.push('rgba(0,0,0,' + al.toFixed(4) + ') ' + p.toFixed(1) + 'px'); b.push('rgba(0,0,0,' + (1 - al).toFixed(4) + ') ' + p.toFixed(1) + 'px');
      }
      var cy = CURVE.y / 100 * H - (H - u), shape = 'ellipse ' + (CURVE.w / 100 * W).toFixed(1) + 'px ' + (CURVE.d / 100 * H).toFixed(1) + 'px at 50% ' + cy.toFixed(1) + 'px';
      // upper colour: the eased fade, only inside the curve; lower colour: everything else
      var ma = 'linear-gradient(' + a.join(', ') + '), ' + bowl(true, shape);
      // the curve's outer edge eases in from the top of the piece, so it never starts on a hard line
      var ramp = [], R = Math.round(u * 0.85);
      for (var j = 0; j <= 12; j++) ramp.push('rgba(0,0,0,' + ss(j / 12).toFixed(4) + ') ' + (R * j / 12).toFixed(1) + 'px');
      var mb = 'linear-gradient(' + b.join(', ') + '), ' + bowl(false, shape) + ', linear-gradient(' + ramp.join(', ') + ')';
      up.style.setProperty('--sb-up', u + 'px'); up.style.setProperty('--sb-total', total + 'px'); up.style.setProperty('--sb-mask', mb);
      low.style.setProperty('--sa-up', u + 'px'); low.style.setProperty('--sa-down', t + 'px'); low.style.setProperty('--sa-total', total + 'px'); low.style.setProperty('--sa-mask', ma);
    }
    var rq = 0; function ask() { cancelAnimationFrame(rq); rq = requestAnimationFrame(set); }
    set(); addEventListener('resize', ask); addEventListener('load', ask); document.addEventListener('ac-theme', ask);
  }
  window.acSeam = init;
  document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('[data-seam]').forEach(init); });
})();

/* Sizing pages: the live model sits in a frame under the page title. When a module is opened in it, fade the title text out of the way. */
(function () {
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || e.data.acc !== 'mod') return;
    document.querySelectorAll('.sz-hero').forEach(function (h) {
      var f = h.querySelector('iframe'); if (f && f.contentWindow === e.source) h.classList.toggle('open', !!e.data.open);
    });
  });
})();

(function () { if (!('IntersectionObserver' in window)) return; var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('off-screen', !e.isIntersecting); }); }, { rootMargin: '300px 0px' }); document.querySelectorAll('main > *, footer').forEach(function (s) { io.observe(s); }); })();
