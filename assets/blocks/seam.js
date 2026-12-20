/* The site's curved fade between a black and a white section, for the boundaries site.js does not join itself (job 58).
   site.js joins the hero to the band under it (its veil) and a white .band to a black section marked data-seam. Every other pair of
   neighbouring sections in <main> whose colours differ is joined here: a black section above a white one (the hero's way round), and
   blocks whose ::before / ::after already draw something of their own.
   The math is site.js's seam, copied unchanged: the same curve sized off the hero, the same even-to-the-eye lightness easing, the same
   colours (.sb-* / .sa-* in styles.css). Only the two pieces differ: real elements (.sx-b at the foot of the upper section, .sx-a at the
   top of the lower one) instead of ::after / ::before, so the blocks keep their own drawings. Styles: seam.css. */
(function () {
  var CURVE = { w: 123, d: 211, s: 23, y: -61, u: 190, t: 310 }, EXTRA = 110;
  function ss(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function sss(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  function lstar(L) { var Y = L > 8 ? Math.pow((L + 16) / 116, 3) : L / 903.3; return Y <= 0.0031308 ? 12.92 * Y : 1.055 * Math.pow(Y, 1 / 2.4) - 0.055; }
  function bowl(inside, shape) {
    var a = 100 - CURVE.s, st = [];
    for (var i = 0; i <= 12; i++) { var e = ss(i / 12); st.push('rgba(0,0,0,' + (inside ? 1 - e : e).toFixed(4) + ') ' + (a + CURVE.s * i / 12).toFixed(2) + '%'); }
    return 'radial-gradient(' + shape + ', ' + st.join(', ') + ')';
  }
  function dark(el) { return el.classList.contains('dark'); }
  function piece(cls) { var p = document.createElement('div'); p.className = cls; p.setAttribute('aria-hidden', 'true'); return p; }

  function join(up, low) {
    var hero = document.querySelector('[data-hero]');
    // down: a black section above a white one, the hero's way round (black to white)
    var down = dark(up) && !dark(low);
    low.__sx = 1; up.__sxUp = 1;
    up.classList.add('sx-top', down ? 'sb-lt' : 'sb-dk'); low.classList.add('sx-low', down ? 'sa-dk' : 'sa-lt');
    up.appendChild(piece('sx-b')); low.insertBefore(piece('sx-a'), low.firstChild);
    function set() {
      var small = innerWidth < 720, W = up.offsetWidth;
      var H = hero ? hero.offsetHeight : innerHeight;
      up.style.setProperty('--seam-extra', (small ? 60 : EXTRA) + 'px');
      up.classList.add('sx-on'); low.classList.add('sx-on');
      // the fade starts just under the last of the upper section's content, at most u px above the seam
      var wrap = up.querySelector(':scope > .wrap, :scope > .mz-track'), gap = up.getBoundingClientRect().bottom - (wrap ? wrap.getBoundingClientRect().bottom : 0);
      var u = Math.round(Math.min(CURVE.u, Math.max(40, gap - 24))), t = small ? 200 : CURVE.t, total = u + t;
      // upper colour over lower: lightness runs evenly from the upper colour to the lower one
      var lightUp = (document.documentElement.getAttribute('data-theme') !== 'light') !== down; // is the upper colour the light one
      var sa = lightUp ? 1 : 0, sb = lightUp ? 0 : 1, a = [], b = [];
      for (var i = 0; i <= 60; i++) {
        var p = total * i / 60, L = 100 * (lightUp ? 1 - sss(p / total) : sss(p / total)), s = lstar(L);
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
    // blocks that change height after load (drawings arriving, drawers opening) move the content edge the fade starts under
    if (window.ResizeObserver) new ResizeObserver(ask).observe(up);
  }

  function run() {
    var secs = [].slice.call(document.querySelectorAll('main > section'));
    for (var i = 1; i < secs.length; i++) {
      var up = secs[i - 1], low = secs[i];
      if (dark(up) === dark(low)) continue;
      // already joined by site.js: the hero's veil, or its data-seam fade
      if (up.hasAttribute('data-hero') || low.classList.contains('hero-veil') || low.__seam) continue;
      if (low.__sx || up.__sxUp) continue;
      join(up, low);
    }
  }
  window.acSeamX = join;
  // after site.js has joined its own pairs (its DOMContentLoaded handler was added first, so it runs first)
  if (document.readyState === 'complete') run(); else document.addEventListener('DOMContentLoaded', run);
})();
