/* Home page: the desktop in the hero, the scroll tour and the small demos.
   The page reads fine without this file. */
(function () {
  var d = document, w = window;
  var reduce = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var flat = w.matchMedia('(max-width: 760px), (max-height: 560px)');

  var story = d.querySelector('[data-story]');
  var intro = story.querySelector('.intro');
  var photo = story.querySelector('[data-photo]');
  var stage = story.querySelector('.deskstage');
  var desk = story.querySelector('[data-desk]');
  var caps = story.querySelectorAll('.cap');
  var dots = story.querySelectorAll('.dots button');
  var os = new SelvaraOS(desk);

  var STEPS = ['start', 'search', 'pill', 'control', 'noti', 'apps'];
  var LEAD = 0.14;           // share of the scroll spent on the headline
  var step = -1, timers = [];

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function later(ms, fn) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }
  function show(n) {
    if (n === step) return;
    step = n;
    clearTimers();
    os.reset(); os.rearm();
    var name = STEPS[n];
    if (name === 'apps') ['files', 'term', 'calc'].forEach(function (a, i) { later(120 + i * 200, function () { os.open(a); }); });
    else if (name === 'pill') {
      os.start('timer', true);
      later(500, function () { os.start('download', true); });
      later(1000, function () { os.start('music', true); });
      later(1700, function () { if (!os.panel()) os.show('pop'); });
      later(3600, function () { if (os.panel() === 'pop') os.lead('timer'); });
      later(5400, function () { if (os.panel() === 'pop') os.lead('download'); });
    } else if (name === 'search') {
      later(60, function () { os.show('search'); });
      later(1500, function () { if (os.panel() === 'sbar') os.type('ca'); });
      later(1700, function () { if (os.panel() === 'sbar') os.type('cal'); });
      later(3400, function () { if (os.panel() === 'sbar') os.type('128 × 4'); });
    } else if (name) later(60, function () { os.show(name); });
    caps.forEach(function (c) { c.classList.toggle('is-on', c.dataset.cap === name); });
    dots.forEach(function (b, i) { b.classList.toggle('is-on', i === n); });
  }
  // The tour stops moving things as soon as somebody uses the desktop.
  os.onuse = function () { clearTimers(); stopAuto(); };

  // ---- scroll tour
  var startOffset = 0, ticking = false;
  function measure() {
    if (d.fullscreenElement) return;
    if (flat.matches) { stage.style.transform = ''; desk.style.transform = ''; intro.style.transform = ''; intro.style.opacity = ''; intro.style.visibility = ''; photo.style.opacity = ''; return; }
    stage.style.transform = '';
    // The desktop starts under the headline and ends centred above the captions.
    var free = w.innerHeight - 178;
    var finalTop = Math.max(84, (free - desk.offsetHeight) / 2 + 30);
    stage.style.top = finalTop + 'px';
    startOffset = Math.max(0, intro.offsetTop + intro.offsetHeight + 46 - finalTop);
    paint();
  }
  function progress() {
    var r = story.getBoundingClientRect();
    var span = r.height - w.innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }
  function paint() {
    ticking = false;
    if (flat.matches || d.fullscreenElement) return;
    var p = progress();
    var t = Math.min(1, p / LEAD), e = 1 - Math.pow(1 - t, 3);
    photo.style.opacity = String(1 - t);
    intro.style.opacity = String(Math.max(0, 1 - t * 2.2));
    intro.style.transform = 'translateY(' + (-t * 120) + 'px)';
    intro.style.visibility = t > 0.5 ? 'hidden' : '';
    stage.style.transform = 'translateY(' + startOffset * (1 - e) + 'px)';
    desk.style.transform = reduce ? '' : 'rotateX(' + 10 * (1 - e) + 'deg) scale(' + (0.92 + 0.08 * e) + ')';
    story.classList.toggle('is-tour', t > 0.85);
    if (t < 1) { if (step !== -1) show(-1); return; }
    var n = Math.min(STEPS.length - 1, Math.floor((p - LEAD) / (1 - LEAD) * STEPS.length));
    show(n);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  function goTo(n) {
    if (flat.matches) { stopAuto(); show(n); desk.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
    var span = story.offsetHeight - w.innerHeight;
    var p = LEAD + (n + 0.5) / STEPS.length * (1 - LEAD);
    w.scrollTo({ top: story.offsetTop + p * span, behavior: reduce ? 'auto' : 'smooth' });
  }
  d.querySelectorAll('[data-goto]').forEach(function (b) {
    b.addEventListener('click', function () { goTo(Number(b.dataset.goto)); });
  });

  // ---- autoplay on small screens
  var auto = null;
  function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }
  function startAuto() {
    stopAuto();
    if (!flat.matches) return;
    show(0);
    if (!reduce) auto = setInterval(function () { show((step + 1) % STEPS.length); }, 6200);
  }

  // ---- using the desktop
  d.addEventListener('keydown', function (ev) {
    var r = desk.getBoundingClientRect();
    if (r.bottom < 0 || r.top > w.innerHeight) return;
    if (ev.key === 'Escape') { os.onuse(); os.shut(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === '/' && !/input|textarea/i.test(ev.target.tagName)) { ev.preventDefault(); os.onuse(); os.show('search'); os.focusSearch(); }
  });
  var fullBtn = d.querySelector('[data-full]');
  if (desk.requestFullscreen) {
    fullBtn.hidden = false;
    fullBtn.addEventListener('click', function () { os.onuse(); desk.requestFullscreen().catch(function () {}); });
    d.addEventListener('fullscreenchange', function () { setTimeout(function () { os.size(flat.matches && !d.fullscreenElement); measure(); }, 60); });
    w.addEventListener('resize', function () { if (d.fullscreenElement) os.size(false); });
  }
  if ('IntersectionObserver' in w) new IntersectionObserver(function (e) { os.active = e[e.length - 1].isIntersecting; }).observe(desk);

  w.addEventListener('scroll', onScroll, { passive: true });
  w.addEventListener('resize', measure);
  flat.addEventListener('change', function () { step = -1; os.size(flat.matches); measure(); startAuto(); });
  os.size(flat.matches);
  measure();
  startAuto();
  if (d.fonts) d.fonts.ready.then(measure);
  w.addEventListener('load', measure);

  // ---- statement lights up line by line
  var lines = d.querySelectorAll('[data-lit] .big span');
  function light() {
    lines.forEach(function (l) { l.classList.toggle('is-lit', reduce || l.getBoundingClientRect().top < w.innerHeight * 0.68); });
  }
  w.addEventListener('scroll', light, { passive: true });
  light();

  // ---- rings: each saved copy is a ring of the trunk
  var trunk = d.querySelector('[data-rings]'), picks = trunk.querySelectorAll('[data-pick]');
  function ring(b) {
    picks.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
    trunk.querySelectorAll('[data-ring]').forEach(function (r) { r.classList.toggle('is-on', r.dataset.ring === b.dataset.pick); });
  }
  picks.forEach(function (b) {
    ['click', 'mouseenter', 'focus'].forEach(function (e) { b.addEventListener(e, function () { ring(b); }); });
  });
  ring(picks[0]);

  // ---- the recording of the Activity Pill, with its parts as buttons
  var pill = d.querySelector('[data-pill]'), film = pill.querySelector('video'), parts = pill.querySelectorAll('[data-seek]'), hold = pill.querySelector('.film-btn'), wanted = !reduce;
  function play() { var p = film.play(); if (p) p.catch(function () {}); }
  function state() { hold.classList.toggle('is-paused', film.paused); hold.setAttribute('aria-label', film.paused ? 'Play the video' : 'Pause the video'); }
  function part() { var on = parts[0]; parts.forEach(function (b) { if (film.currentTime + .05 >= Number(b.dataset.seek)) on = b; }); parts.forEach(function (b) { b.setAttribute('aria-pressed', String(b === on)); }); }
  film.addEventListener('timeupdate', part); film.addEventListener('seeked', part); film.addEventListener('play', state); film.addEventListener('pause', state);
  hold.addEventListener('click', function () { wanted = film.paused; if (wanted) play(); else film.pause(); });
  parts.forEach(function (b) { b.addEventListener('click', function () { film.currentTime = Number(b.dataset.seek); wanted = true; play(); }); });
  part(); state();
  if ('IntersectionObserver' in w) new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { if (wanted) play(); } else film.pause(); }, { threshold: .25 }).observe(film);

  // ---- make it yours
  var box = d.querySelector('[data-try]'), range = d.querySelector('[data-glass-range]');
  function press(all, b) { all.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); }
  function tint() {
    var v = Number(range.value) / 100;
    box.style.setProperty('--tint', String(0.06 + v * 0.9));
    box.style.setProperty('--blur', (4 + v * 22) + 'px');
  }
  range.addEventListener('input', tint);
  tint();
  var walls = d.querySelectorAll('[data-wall]');
  walls.forEach(function (b) {
    b.addEventListener('click', function () {
      press(walls, b);
      var next = new Image(), old = box.querySelectorAll(':scope > img');
      next.alt = old[0].alt;
      next.onload = function () {
        if (b.getAttribute('aria-pressed') !== 'true') return;
        next.className = 'is-out';
        old[old.length - 1].after(next);
        void next.offsetWidth;
        next.className = '';
        setTimeout(function () { old.forEach(function (o) { o.remove(); }); }, reduce ? 0 : 750);
      };
      next.src = 'assets/wall/' + b.dataset.wall + '.webp';
    });
  });
  var layouts = d.querySelectorAll('[data-pick-layout]');
  layouts.forEach(function (b) {
    b.addEventListener('click', function () { press(layouts, b); box.dataset.layout = b.dataset.pickLayout; });
  });
})();
