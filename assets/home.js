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
  var wins = desk.querySelectorAll('.dwin');

  var STEPS = ['start', 'search', 'control', 'noti', 'apps'];
  var LEAD = 0.14;           // share of the scroll spent on the headline
  var APPS = ['files', 'calc', 'term'];
  var step = -1, timers = [], front = 20;

  function win(name) { return desk.querySelector('[data-win="' + name + '"]'); }
  function raise(el) { el.style.zIndex = String(++front); if (front > 29) { restack(el); } }
  // Keep window numbers below the panels, without changing their order.
  function restack(top) {
    var list = Array.prototype.slice.call(wins).sort(function (a, b) { return (a.style.zIndex || 0) - (b.style.zIndex || 0); });
    front = 10;
    list.forEach(function (e) { if (e !== top) e.style.zIndex = String(++front); });
    top.style.zIndex = String(++front);
  }
  function closeAll() {
    wins.forEach(function (e) { e.classList.remove('is-open'); e.style.left = ''; e.style.top = ''; });
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function show(n) {
    if (n === step) return;
    step = n;
    clearTimers();
    closeAll();
    var name = STEPS[n];
    desk.dataset.state = name === 'apps' || !name ? 'idle' : name;
    if (name === 'apps') {
      APPS.forEach(function (a, i) {
        timers.push(setTimeout(function () { var e = win(a); e.classList.add('is-open'); raise(e); }, reduce ? 0 : i * 180));
      });
    }
    caps.forEach(function (c) { c.classList.toggle('is-on', c.dataset.cap === name); });
    dots.forEach(function (b, i) { b.classList.toggle('is-on', i === n); });
  }

  // ---- scroll tour
  var startOffset = 0, ticking = false;
  function measure() {
    if (flat.matches) { stage.style.transform = ''; desk.style.transform = ''; intro.style.transform = ''; intro.style.opacity = ''; intro.style.visibility = ''; photo.style.opacity = ''; return; }
    stage.style.transform = '';
    // The desktop starts under the headline and ends centred above the captions.
    var free = w.innerHeight - 142;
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
    if (flat.matches) return;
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
    if (!reduce) auto = setInterval(function () { show((step + 1) % STEPS.length); }, 3200);
  }

  // ---- using the desktop
  desk.querySelectorAll('[data-panel]').forEach(function (b) {
    b.addEventListener('click', function () {
      stopAuto();
      var p = b.dataset.panel;
      desk.dataset.state = desk.dataset.state === p ? 'idle' : p;
    });
  });
  desk.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      stopAuto();
      var e = win(b.dataset.open);
      desk.dataset.state = 'idle';
      var open = !e.classList.contains('is-open') || Number(e.style.zIndex || 0) !== front;
      e.classList.toggle('is-open', open);
      if (open) raise(e);
    });
  });
  desk.querySelector('.desk-base').addEventListener('click', function () { desk.dataset.state = 'idle'; });
  d.addEventListener('keydown', function (ev) {
    var r = desk.getBoundingClientRect();
    if (r.bottom < 0 || r.top > w.innerHeight) return;
    if (ev.key === 'Escape') { desk.dataset.state = 'idle'; }
    if (ev.key === '/' && !/input|textarea/i.test(ev.target.tagName)) { ev.preventDefault(); stopAuto(); desk.dataset.state = 'search'; }
  });

  wins.forEach(function (e) {
    e.querySelector('.x').addEventListener('click', function () { stopAuto(); e.classList.remove('is-open'); });
    e.addEventListener('pointerdown', function (ev) {
      if (ev.target.classList.contains('x') || flat.matches) return;
      stopAuto(); raise(e); e.classList.add('is-drag');
      desk.dataset.state = 'idle';
      var box = desk.getBoundingClientRect();
      var sx = ev.clientX, sy = ev.clientY, x0 = e.offsetLeft, y0 = e.offsetTop;
      e.setPointerCapture(ev.pointerId);
      function move(m) {
        e.style.left = Math.min(92, Math.max(-20, (x0 + m.clientX - sx) / box.width * 100)) + '%';
        e.style.top = Math.min(86, Math.max(0, (y0 + m.clientY - sy) / box.height * 100)) + '%';
      }
      function up() { e.classList.remove('is-drag'); e.removeEventListener('pointermove', move); e.removeEventListener('pointerup', up); e.removeEventListener('pointercancel', up); }
      e.addEventListener('pointermove', move); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    });
  });

  w.addEventListener('scroll', onScroll, { passive: true });
  w.addEventListener('resize', measure);
  flat.addEventListener('change', function () { step = -1; measure(); startAuto(); });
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

  // ---- the activity pill
  var pill = d.querySelector('[data-pill]'), shots = pill.querySelectorAll('.pill-stage img'), tabs = pill.querySelectorAll('[data-show]');
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      tabs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      shots.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    });
  });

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
