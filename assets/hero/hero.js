// Home hero film. The page works without this file: the <video> starts by itself and the picture behind it is the film's first frame.
// Here: the pause button, resting while off screen, the right film after a turn of the phone, and a finished still when the film cannot play.
(function () {
  var box = document.querySelector('[data-vh]'); if (!box) return;
  var film = box.querySelector('.vh-film'), v = film.querySelector('video'), btn = box.querySelector('.vh-pause'), root = document.documentElement;
  var tall = matchMedia('(max-width: 759.98px), (max-aspect-ratio: 1/1)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  var ultra = matchMedia('(min-width: 2560px) and (min-aspect-ratio: 23/10)');   // very wide screens have a film of their own (film-ultra): the same condition as in index.html and hero.css
  var held = false, seen = true, shown = false, filling = false, timer = 0, refused = false, again = 0;
  var save = navigator.connection && navigator.connection.saveData;

  function label() { btn.setAttribute('aria-pressed', String(held)); btn.setAttribute('aria-label', held ? 'Play background video' : 'Pause background video'); }
  function still(on) { film.classList.toggle('still', on); if (on) film.classList.remove('on'); }
  function hold() { held = true; label(); v.pause(); if (!shown) still(true); }
  function go() {
    if (held || !seen || filling) return;
    var p = v.play();
    // iPhone in Low Power Mode refuses to start films by itself: show the still, the first touch anywhere then starts it. A start that was only broken off is tried again
    if (p && p.then) p.then(function () { again = 0; }, function (e) {
      if (e && e.name === 'NotAllowedError') { if (!held) { hold(); refused = true; } }
      else if (e && e.name === 'AbortError' && again++ < 5) setTimeout(go, 400);
    });
  }
  // refused by the browser, not paused by the visitor: ask again inside a touch, or when the page comes back
  function retry(e) {
    if (!refused || !seen || document.hidden || (e && e.target && e.target.nodeType === 1 && btn.contains(e.target))) return;
    refused = false; held = false; label(); if (shown) go(); else start();
  }
  // show the film only once a picture of it has really been drawn
  function live() { shown = true; clearTimeout(timer); still(false); film.classList.add('on'); btn.style.visibility = ''; }
  function drawn() { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(live); else live(); }
  // a browser that says it knows a format and then draws nothing gets the plain H.264 film; if that fails too, the finished still stands
  function late() {
    if (shown || held) return;
    if ((v.currentTime > .5 || ahead() > 1) && lesser()) return;
    still(true);
    if (v.currentTime > .5 && !v.src) { v.src = v.querySelector('source[data-plain="' + (tall.matches ? 'tall' : 'wide') + '"]').src; go(); }
  }
  // very wide screens: when their own film cannot be drawn, the 16:9 film takes its place, and is shown whole
  function lesser() {
    if (shown || v.src || !/film-ultra/.test(v.currentSrc)) return false;
    [].slice.call(v.querySelectorAll('source[data-ultra]')).forEach(function (s) { v.removeChild(s); });
    v.load(); if (!held) start(); return true;
  }
  function fit() { film.classList.toggle('fit', ultra.matches && v.videoWidth < 2 * v.videoHeight); }
  function start() { shown = false; clearTimeout(timer); timer = setTimeout(late, 7000); go(); }

  // a slow line: one short rest until three more seconds have arrived, instead of many small stops
  function ahead() { for (var i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + .1 && v.buffered.end(i) >= v.currentTime) return v.buffered.end(i) >= v.duration - .2 ? 99 : v.buffered.end(i) - v.currentTime; return 0; }
  v.addEventListener('waiting', function () {
    if (held || filling || !shown || ahead() > 1) return;
    filling = true; v.pause(); var n = 0, t = setInterval(function () { if (ahead() < 3 && ++n < 40) return; clearInterval(t); filling = false; go(); }, 150);
  });

  // reduced motion or data saver: no film until asked for
  function rest() { v.removeAttribute('autoplay'); v.preload = 'none'; hold(); }

  v.muted = true;
  v.addEventListener('playing', function () { if (!shown) drawn(); });
  if (!v.paused && v.readyState > 2) drawn();
  // some browsers stop at the loop or after a pause of their own: carry on, unless the visitor paused it
  v.addEventListener('pause', function () { if (!held && seen && !document.hidden) setTimeout(go, 60); });
  function none() { if (shown || calm.matches || save) return; still(true); btn.style.visibility = 'hidden'; }
  // no source could be used, or the download broke before the first picture
  v.addEventListener('error', function (e) { if (!shown && !(e.target === v && lesser())) still(true); }, true);
  v.addEventListener('loadedmetadata', fit); if (v.readyState) fit();
  [].slice.call(v.querySelectorAll('source')).forEach(function (s, i, all) { if (i === all.length - 1) s.addEventListener('error', none); });

  btn.addEventListener('click', function () {
    refused = false; held = !held; label();
    if (held) { v.pause(); return; }
    if (calm.matches || save) { [].slice.call(v.querySelectorAll('source')).forEach(function (s) { s.media = s.media.split(' and (prefers-reduced-motion: no-preference)').join('').replace('(prefers-reduced-motion: no-preference)', 'all'); }); if (!shown) v.load(); }
    go();
  });
  if (calm.matches || save) rest(); else { label(); start(); if (v.networkState === 3) none(); }   // 3: every source had failed before this file ran

  ['touchend', 'click', 'keydown'].forEach(function (n) { document.addEventListener(n, retry, { capture: true, passive: true }); });
  addEventListener('pageshow', retry); document.addEventListener('visibilitychange', retry);

  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; if (seen) go(); else v.pause(); }).observe(film);
  var turn = function () { film.classList.remove('on'); if (v.src) v.removeAttribute('src'); v.load(); if (!held) start(); };
  if (tall.addEventListener) { tall.addEventListener('change', turn); ultra.addEventListener('change', turn); }

  // the film's foot goes to black as the page scrolls
  var q = 0;
  function out() { q = 0; box.style.setProperty('--vh-out', Math.min(1, Math.max(0, scrollY / (innerHeight * .3))).toFixed(3)); }
  addEventListener('scroll', function () { if (!q) q = requestAnimationFrame(out); }, { passive: true }); out();
})();
