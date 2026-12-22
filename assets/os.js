/* A small SelvaraOS desktop for the home page. Windows are pictures of the real
   apps; the taskbar, the panels and the Activity Pill are drawn here and move
   with the same springs as the real shell. */
(function () {
  var d = document, w = window, A = 'assets/';
  var reduce = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- springs: response and damping of the real shell
  var S = { micro: [.18, .8], snappy: [.25, .86], morph: [.28, 1], popover: [.3, .8], menu: [.32, .8], window: [.32, .88], glide: [.4, .9] };
  var live = new Set(), looping = false;
  function loop(now) {
    live.forEach(function (s) { s.tick(now); });
    if (live.size) requestAnimationFrame(loop); else looping = false;
  }
  function Spring(kind, value, draw) { this.k = S[kind]; this.x = this.to = value; this.v = 0; this.draw = draw; }
  Spring.prototype.at = function (t) {
    var o = 2 * Math.PI / this.k[0], z = this.k[1], a = this.a, v = this.v0, e, b;
    if (z >= 1) { b = v + o * a; e = Math.exp(-o * t); return [e * (a + b * t), e * (b - o * (a + b * t))]; }
    var dc = z * o, od = o * Math.sqrt(1 - z * z), c = Math.cos(od * t), s = Math.sin(od * t);
    b = (v + dc * a) / od; e = Math.exp(-dc * t);
    return [e * (a * c + b * s), e * ((b * od - dc * a) * c - (a * od + dc * b) * s)];
  };
  Spring.prototype.set = function (to, done, kind) {
    if (kind) this.k = S[kind];
    this.done = done; this.to = to;
    if (reduce) { this.jump(to); return; }
    this.a = this.x - to; this.v0 = this.v; this.t0 = performance.now();
    live.add(this);
    if (!looping) { looping = true; requestAnimationFrame(loop); }
  };
  Spring.prototype.jump = function (to) { live.delete(this); this.x = this.to = to; this.v = 0; this.draw(to); var f = this.done; this.done = null; if (f) f(); };
  Spring.prototype.tick = function (now) {
    var t = Math.max(0, now - this.t0) / 1000, r = this.at(t);
    if (t > .1 && Math.abs(r[0]) < .0012 * Math.max(1, Math.abs(this.a)) && Math.abs(r[1]) < .02 * Math.max(1, Math.abs(this.a))) { this.jump(this.to); return; }
    this.x = this.to + r[0]; this.v = r[1]; this.draw(this.x);
  };

  // ---- helpers
  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; }
  function sy(n) { return '<svg class="sy" aria-hidden="true"><use href="' + A + 'os/symbols.svg#' + n + '"></use></svg>'; }
  function u(n) { return 'calc(var(--u)*' + n.toFixed(2) + ')'; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(s) { s = Math.max(0, Math.round(s)); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function clock(t) { var h = t.getHours(); return (h % 12 || 12) + ':' + two(t.getMinutes()) + ' ' + (h < 12 ? 'AM' : 'PM'); }
  function inMin(m) { return clock(new Date(Date.now() + m * 60000)); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // + - * / and brackets, read by hand: the page allows no eval.
  function sum(text) {
    var s = text.replace(/[\s,]/g, '').replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/−/g, '-'), i = 0;
    function atom() {
      if (s[i] === '-') { i++; return -atom(); }
      if (s[i] === '(') { i++; var v = add(); if (s[i] === ')') i++; return v; }
      var m = /^\d*\.?\d+|^\d+\./.exec(s.slice(i));
      if (!m) throw 0;
      i += m[0].length; return parseFloat(m[0]);
    }
    function mul() { var v = atom(); while (s[i] === '*' || s[i] === '/') { var o = s[i++], r = atom(); v = o === '*' ? v * r : v / r; } return v; }
    function add() { var v = mul(); while (s[i] === '+' || s[i] === '-') { var o = s[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; }
    try { var v = add(); return i === s.length ? v : null; } catch (e) { return null; }
  }
  function num(v) { if (!isFinite(v)) return 'Can\'t divide by 0'; var p = String(Number(v.toPrecision(14))).replace(/^-/, '−').split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ','); return p.join('.'); }
  function roll(box, text) {
    text = String(text);
    if (box.dataset.t === text) return;
    var old = box.dataset.t || ''; box.dataset.t = text;
    while (box.children.length > text.length) box.lastChild.remove();
    for (var i = 0; i < text.length; i++) {
      var c = box.children[i];
      if (!c) { c = el('span'); c.innerHTML = '<i></i>'; c.firstChild.textContent = text[i]; box.append(c); continue; }
      if (old[i] === text[i]) continue;
      c.textContent = '';
      var n = el('i', reduce || !old ? '' : 'new'); n.textContent = text[i]; c.append(n);
      if (!reduce && old[i]) { var o = el('i', 'old'); o.textContent = old[i]; c.append(o); }
    }
  }
  function glyph(a, size) {
    var g = el('span', 'glyph' + (a.ring ? ' ringed' : ''));
    g.style.setProperty('--g', size);
    if (a.tint) g.style.setProperty('--tint', a.tint);
    if (a.art) { g.innerHTML = '<img src="' + a.art + '" alt="">'; return g; }
    var h = '<span class="ground"></span>';
    if (a.ring) h += '<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" stroke-dasharray="283" stroke-dashoffset="283"/></svg>';
    g.innerHTML = h + (a.dot ? '<span class="dot"></span>' : sy(a.icon));
    return g;
  }
  function paintRing(g, a) { var c = a.ring && g.querySelector('.ring circle + circle'); if (c) c.setAttribute('stroke-dashoffset', String(283 * (1 - clamp(a.ring(), 0, 1)))); }
  var WAVES = '<span class="waves"><i></i><i></i><i></i><i></i><i></i></span>';

  var MARK = '<svg viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round"><circle cx="100" cy="100" r="78" stroke-dasharray="420 70" transform="rotate(-30 100 100)"/><circle cx="100" cy="100" r="52" stroke-dasharray="276 51" transform="rotate(60 100 100)"/><circle cx="100" cy="100" r="26" stroke-dasharray="134 30" transform="rotate(150 100 100)"/></svg>';

  // name, icon, window picture, x, y, width, height
  var APPS = {
    files: ['Files', 'files', 'files', 238, 110, 1060, 660], web: ['LibreWolf', 'librewolf'],
    store: ['Store', 'store', 'store', 188, 60, 1160, 780], settings: ['Settings', 'settings', 'settings', 228, 60, 1080, 760],
    term: ['Terminal', 'terminal', 'term', 268, 100, 1000, 700], calendar: ['Calendar', 'calendar', 'calendar', 188, 70, 1160, 760],
    editor: ['Text Editor', 'text-editor', 'editor', 218, 90, 1100, 720], music: ['Elisa', 'elisa'],
    calc: ['Calculator', 'calculator', 'calc', 1150, 80, 330, 547], pictures: ['Pictures', 'preview', 'pictures', 238, 110, 1060, 660],
    shot: ['Screenshot', 'screenshot'], rings: ['Rings', 'rings', 'rings', 228, 60, 1080, 760]
  };
  // On a phone the desktop is a screen of its own, not a piece of the big one:
  // x, y and width of each window there; the picture is scaled to the width.
  var BIG = [1536, 960], PHONE = [500, 660];
  var FITS = { files: [12, 24, 476], term: [36, 190, 452], calc: [236, 150, 252], store: [12, 90, 476], settings: [12, 60, 476], calendar: [12, 90, 476], editor: [12, 70, 476], pictures: [12, 110, 476], rings: [12, 80, 476] };
  var BAR = ['files', 'web', 'store', 'settings', 'term', 'calendar', 'editor', 'music'];

  function SelvaraOS(host) {
    var os = el('div', 'sos'), me = this, touched = false, W = BIG[0], H = BIG[1];
    host.append(os); host.classList.add('is-live');
    os.innerHTML = '<img class="wall" src="' + A + 'os/wall.webp" alt=""><img class="wdg cal" src="' + A + 'desk/cal.webp" alt="">' +
      '<div class="icons"><img src="' + A + 'icons/trash.svg" alt="">Trash</div>';
    os.querySelector('.wall').addEventListener('pointerdown', function () { shut(); });
    function use() { if (!touched) { touched = true; if (me.onuse) me.onuse(); } }
    os.addEventListener('pointerdown', use, true);

    // ---- windows
    var wins = {}, z = 10, front = null, order = [];
    function place(o) {
      var a = APPS[o.id], f = me.small && FITS[o.id];
      o.k = f ? f[2] / a[5] : 1;
      o.x = f ? f[0] : a[3]; o.y = f ? f[1] : a[4]; o.w = a[5] * o.k; o.h = a[6] * o.k;
      // Everything in the window is measured in its own, smaller, unit.
      if (f) o.e.style.setProperty('--os-w', String(W / o.k)); else o.e.style.removeProperty('--os-w');
    }
    function build(id) {
      var a = APPS[id], e = el('div', 'win');
      e.style.width = u(a[5]); e.style.height = u(a[6]);
      e.innerHTML = '<img src="' + A + 'desk/' + a[2] + '.webp" alt="' + a[0] + ' window"><div class="bar"></div>';
      var o = wins[id] = { id: id, e: e, open: false, min: false, mode: 'open' };
      place(o);
      o.p = new Spring('window', 0, function (p) {
        var s, q = clamp(p, 0, 1), x = o.x, y = o.y, blur, op;
        if (o.mode === 'min') {
          var i = slot(id), t = 1 - p, cx = x + o.w / 2, cy = y + o.h / 2;
          s = Math.max(.04, 1 + (40 / o.w - 1) * t); x = cx + (i - cx) * t - o.w / 2; y = cy + (H - 39 - cy) * t - o.h / 2; blur = 16 * (1 - q);
          op = clamp(q / .45, 0, 1); op = op * op * (3 - 2 * op);
        } else { var from = o.mode === 'close' ? .94 : .92; s = from + (1 - from) * p; blur = (o.mode === 'close' ? 12 : 10) * (1 - q); op = o.mode === 'close' ? clamp((q - .15) / .85, 0, 1) : clamp(q / .6, 0, 1); }
        e.style.transform = 'translate(' + u(x / o.k) + ',' + u(y / o.k) + ') scale(' + s.toFixed(4) + ')';
        e.style.opacity = op.toFixed(3);
        e.style.filter = blur > .1 ? 'blur(' + u(blur) + ')' : '';
      });
      function button(cls, label, fn) { var b = el('button', 'wb ' + cls); b.setAttribute('aria-label', label + ' ' + a[0]); b.addEventListener('click', function () { shut(); fn(); }); e.append(b); }
      button('min', 'Minimise', function () { hide(o); });
      button('cls', 'Close', function () { close(id); });
      e.addEventListener('pointerdown', function (ev) {
        shut(); raise(o);
        if (!ev.target.classList.contains('bar')) return;
        var k = os.getBoundingClientRect().width / W, sx = ev.clientX, sy0 = ev.clientY, x0 = o.x, y0 = o.y, bar = ev.target;
        bar.setPointerCapture(ev.pointerId); e.classList.add('is-drag');
        function move(m) { o.x = clamp(x0 + (m.clientX - sx) / k, 60 - o.w, W - 60); o.y = clamp(y0 + (m.clientY - sy0) / k, 0, H - 100); if (!live.has(o.p)) o.p.draw(o.p.x); }
        function up() { e.classList.remove('is-drag'); bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); }
        bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
      });
      if (id === 'calc') calculator(e);
      os.insertBefore(e, tbar);
      return o;
    }
    function calculator(e) {
      var out = el('div', 'calc-out', '0'), inp = el('div', 'calc-in', '&nbsp;'), t = '';
      e.append(out, inp);
      ['AC', '⌫', '(', ')', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '±', '0', '.', '+'].forEach(function (k, i) {
        var b = el('button', 'key'); b.setAttribute('aria-label', k);
        b.style.left = u(13.2 + i % 4 * 74); b.style.top = u(278 + Math.floor(i / 4) * 52.2);
        b.addEventListener('click', function () {
          if (k === 'AC') t = ''; else if (k === '⌫') t = t.slice(0, -1); else if (k === '±') t = t[0] === '−' ? t.slice(1) : '−' + t; else if (t.length < 22) {
            var sign = /[÷×−+]/;
            if (k === '.' && /\.\d*$/.test(t)) return;
            if (sign.test(k)) { if (!t && k !== '−') return; if (sign.test(t.slice(-1))) t = t.slice(0, -1); }
            t += k;
          }
          var v = sum(t);
          inp.textContent = t || '\u00a0';
          if (!t) out.textContent = '0'; else if (v !== null) out.textContent = num(v);
          out.style.fontSize = u(Math.min(62, 500 / Math.max(1, out.textContent.length)));
        });
        e.append(b);
      });
    }
    function slot(id) { var b = tbs[id]; if (!b) return 145; var r = b.getBoundingClientRect(), q = os.getBoundingClientRect(); return (r.left + r.width / 2 - q.left) / q.width * W; }
    function raise(o) { front = o.id; order = order.filter(function (i) { return i !== o.id; }).concat(o.id); order.forEach(function (i, n) { wins[i].e.style.zIndex = 10 + n; }); marks(); }
    function open(id) {
      var a = APPS[id];
      if (!a[2]) { special(id); return; }
      var o = wins[id] || build(id);
      if (o.open && !o.min) { raise(o); return; }
      var again = o.min; o.mode = again ? 'min' : 'open'; o.open = true; o.min = false; o.e.style.visibility = 'visible';
      raise(o); o.p.set(1, null, again ? 'glide' : 'window');
      if (!again) bounce(id);
    }
    function close(id) { var o = wins[id]; if (!o || !o.open) return; if (o.min) { o.open = o.min = false; marks(); return; } o.mode = 'close'; o.open = false; next(o); o.p.set(0, function () { o.e.style.visibility = 'hidden'; place(o); }, 'morph'); }
    function hide(o) { o.mode = 'min'; o.min = true; next(o); o.p.set(0, function () { o.e.style.visibility = 'hidden'; }, 'glide'); }
    function next(o) { order = order.filter(function (i) { return i !== o.id; }); front = null; for (var i = order.length - 1; i >= 0; i--) if (wins[order[i]].open && !wins[order[i]].min) { front = order[i]; break; } marks(); }
    function marks() {
      Object.keys(tbs).forEach(function (id) { var o = wins[id]; tbs[id].classList.toggle('is-run', !!(o && o.open) || id === 'music' && !!find('music')); tbs[id].classList.toggle('is-front', front === id); });
      Object.keys(wins).forEach(function (id) { wins[id].e.classList.toggle('is-back', front !== id); });
    }
    function bounce(id) { var b = tbs[id]; if (!b) return; b.classList.remove('is-bounce'); void b.offsetWidth; b.classList.add('is-bounce'); }
    function special(id) {
      bounce(id);
      if (id === 'web') start('download'); else if (id === 'music') start('music'); else if (id === 'shot') start('record');
    }

    // ---- taskbar
    var tbar = el('div', 'tbar gl'), tbs = {};
    var logo = el('button', 'tb logo', MARK); logo.setAttribute('aria-label', 'Start menu'); logo.setAttribute('aria-expanded', 'false');
    logo.addEventListener('click', function () { toggle('start'); });
    tbar.append(logo, el('span', 'sep'));
    BAR.forEach(function (id) {
      var b = tbs[id] = el('button', 'tb', '<img src="' + A + 'icons/' + APPS[id][1] + '.svg" alt="">');
      b.setAttribute('aria-label', APPS[id][0]); b.title = APPS[id][0];
      b.addEventListener('click', function () { shut(); var o = wins[id]; if (o && o.open && !o.min && front === id) hide(o); else open(id); });
      tbar.append(b);
    });
    var pillBox = el('div', 'pill'), status = el('button', 'st stat', sy('wired') + sy('volume')), clk = el('button', 'st clock');
    status.setAttribute('aria-label', 'Control Center'); clk.setAttribute('aria-label', 'Notifications');
    status.addEventListener('click', function () { toggle('control'); }); clk.addEventListener('click', function () { toggle('noti'); });
    tbar.append(el('span', 'sp'), pillBox, status, clk);
    os.append(tbar);
    function time() { var n = new Date(); clk.textContent = (me.small ? '' : n.toDateString().replace(/^(\w+) (\w+) 0?(\d+).*/, '$1 $3 $2') + '  ') + clock(n); }
    time();

    // ---- panels
    var pans = {}, openPan = null;
    function pan(name, cls, o) {
      var e = el('div', 'pan gl ' + cls); os.append(e);
      if (o.bottom) { e.style.top = 'auto'; e.style.bottom = u(78); }
      var p = pans[name] = { e: e, o: o, x: 0 };
      p.s = new Spring(o.spring || 'menu', 0, function (v) {
        var q = clamp(v, 0, 1), s = o.from + (1 - o.from) * v;
        e.style.transform = 'translate(' + u(p.x) + ',' + u((me.small && o.sy || o.y || 0) + (o.bottom ? 1 : -1) * 14 * (1 - v)) + ') scale(' + s.toFixed(4) + ')';
        e.style.opacity = clamp(q / .4, 0, 1).toFixed(3);
        e.style.filter = q < .985 ? 'blur(' + u(14 * (1 - q)) + ')' : '';
      });
      return p;
    }
    function mid(t) { var r = t.getBoundingClientRect(), q = os.getBoundingClientRect(); return (r.left + r.width / 2 - q.left) / q.width * W; }
    function reveal(name) {
      var p = pans[name]; if (openPan === name) return; shut(name === 'sres' ? 'sbar' : null);
      openPan = name; if (p.o.fill) p.o.fill(p.e);
      var c = p.o.at(); p.x = c[0]; p.e.style.transformOrigin = u(c[1] - c[0]) + ' ' + (p.o.bottom ? '100%' : '0');
      p.e.style.visibility = 'visible'; p.s.set(1);
      if (p.o.mark) p.o.mark.setAttribute('aria-expanded', 'true');
      if (name === 'pop') pillBox.classList.add('is-open');
      if (name === 'sbar') { fillSearch(''); pans.sres.x = me.small ? 12 : 388; pans.sres.e.style.transformOrigin = '50% 0'; pans.sres.e.style.visibility = 'visible'; setTimeout(function () { if (openPan === 'sbar') pans.sres.s.set(1); }, reduce ? 0 : 60); }
    }
    function drop(name) { var p = pans[name]; if (p.o.mark) p.o.mark.setAttribute('aria-expanded', 'false'); p.s.set(0, function () { p.e.style.visibility = 'hidden'; }); }
    function shut() { if (!openPan) return; var n = openPan; openPan = null; drop(n); if (n === 'sbar') drop('sres'); pillBox.classList.remove('is-open'); }
    function toggle(n) { if (openPan === n) shut(); else reveal(n); }
    function appButton(id, i) { var b = el('button', 'app-i row', '<img src="' + A + 'icons/' + APPS[id][1] + '.svg" alt=""><span>' + APPS[id][0] + '</span>'); b.style.animationDelay = i * 18 + 'ms'; b.addEventListener('click', function () { shut(); open(id); }); return b; }
    function field(ph) { var f = el('label', 'field', sy('search') + '<input type="text" autocomplete="off" spellcheck="false" placeholder="' + ph + '" aria-label="' + ph + '">'); return f; }

    pan('start', 'start', { bottom: 1, from: .3, mark: logo, at: function () { return me.small ? [12, 38] : [123, 150]; }, fill: function (e) {
      e.innerHTML = '<h4 class="t1">Pinned</h4><div class="grid"></div><p class="hint">' + (me.small ? 'Tap' : 'Click') + ' an app to open it.</p><div class="foot"><span class="av">E</span>Emma' + sy('power') + '</div>';
      var f = field('Search apps, files and settings'); e.prepend(f);
      f.addEventListener('click', function (ev) { ev.preventDefault(); reveal('sbar'); focusSearch(); });
      e.querySelector('h4').style.top = u(78);
      var g = e.querySelector('.grid'); Object.keys(APPS).forEach(function (id, i) { g.append(appButton(id, i)); });
    } });
    pan('sbar', 'sbar', { from: .9, y: 192, sy: 36, spring: 'popover', at: function () { return me.small ? [12, 250] : [388, 768]; } });
    pan('sres', 'sres', { from: .94, y: 260, sy: 104, spring: 'popover', at: function () { return me.small ? [12, 250] : [388, 768]; } });
    var sf = field('Search anything'), si = sf.querySelector('input'); pans.sbar.e.append(sf);
    function focusSearch() { si.focus({ preventScroll: true }); }
    si.addEventListener('input', function () { fillSearch(si.value); });
    si.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var b = pans.sres.e.querySelector('button'); if (b) b.click(); } });
    var FINDS = [['Night Light', 'night', function () { set('night', true); }], ['Dark Mode', 'moon', function () { set('dark', !st.dark); }], ['Do Not Disturb', 'dnd', function () { set('dnd', true); }],
      ['Start a 15 minute timer', 'timer', function () { start('timer'); }], ['Keep Awake', 'cup', function () { start('awake'); }], ['Record the screen', 'desktop', function () { start('record'); }]];
    function fillSearch(q) {
      if (!q) si.value = '';
      var e = pans.sres.e, t = q.trim().toLowerCase(), v = /[-+*/x×÷]/.test(t) && /\d/.test(t) ? sum(t) : null;
      e.innerHTML = ''; e.classList.toggle('typed', !!t);
      if (v !== null) { e.append(el('div', 'sum row', esc(q) + ' =<b>' + num(v) + '</b>Calculator')); return; }
      var ids = Object.keys(APPS).filter(function (i) { return !t || APPS[i][0].toLowerCase().indexOf(t) >= 0; }).slice(0, 6);
      var rs = FINDS.filter(function (r) { return !t || r[0].toLowerCase().indexOf(t) >= 0; }).slice(0, t ? 5 : 4);
      if (ids.length) { var g = el('div', 'tops'); ids.forEach(function (id, i) { g.append(appButton(id, i)); }); e.append(g); }
      if (rs.length) { e.append(el('h5', '', t ? 'Settings and actions' : 'Suggestions')); rs.forEach(function (r, i) { var b = el('button', 'res row', sy(r[1]) + r[0] + '<small>Action</small>'); b.style.animationDelay = (i + 3) * 18 + 'ms'; b.addEventListener('click', function () { shut(); r[2](); }); e.append(b); }); }
      if (!ids.length && !rs.length) e.append(el('p', 'none', 'Nothing found. Try "files" or 12 × 7.'));
    }

    // ---- control center
    var st = { dark: true, night: false, dnd: false, air: false, vol: 62, light: 88 }, tint = el('div', 'tint warm'), dim = el('div', 'tint dim');
    os.append(tint, dim);
    function set(k, v) {
      st[k] = v;
      os.classList.toggle('is-light', !st.dark); os.classList.toggle('is-warm', st.night);
      dim.style.opacity = String((100 - st.light) / 100 * .72);
      status.innerHTML = sy(st.air ? 'airplane' : 'wired') + sy(st.vol ? 'volume' : 'mute') + (st.dnd ? sy('dnd') : '');
      sync();
    }
    var TILES = [['Dark Mode', 'moon', 'dark'], ['Night Light', 'night', 'night'], ['Do Not Disturb', 'dnd', 'dnd'], ['Airplane Mode', 'airplane', 'air'], ['Keep Awake', 'cup', '#awake'], ['Timer', 'timer', '#timer'], ['Record Screen', 'desktop', '#record'], ['Calculator', 'balance', '@calc']];
    var ctl = pan('control', 'control', { bottom: 1, from: .3, spring: 'popover', mark: status, at: function () { var m = mid(status); return [clamp(m - 170, 12, me.small ? 148 : 1073), m]; } });
    (function () {
      var e = ctl.e;
      e.append(el('div', 'net on', '<span class="disc">' + sy('wired') + '</span><div><b>Network</b><span></span></div>'));
      var g = el('div', 'tiles');
      TILES.forEach(function (t) {
        var b = el('button', 'tile', '<span class="disc">' + sy(t[1]) + '</span>' + t[0]); b.dataset.k = t[2];
        b.addEventListener('click', function () {
          var k = t[2], n = k.slice(1);
          if (k[0] === '@') { shut(); open(n); } else if (k[0] === '#') { if (find(n)) stop(n); else start(n); } else set(k, !st[k]);
        });
        g.append(b);
      });
      e.append(g);
      e.append(el('div', 'mode', 'Power Mode<div class="seg"><button type="button" aria-label="Save power">' + sy('leaf') + '</button><button type="button" aria-label="Balanced">' + sy('balance') + '</button></div>'));
      e.querySelectorAll('.seg button').forEach(function (b, i) { b.addEventListener('click', function () { b.parentNode.classList.toggle('eco', !i); }); });
      [['Brightness', 'light', 'bright', 15], ['Sound', 'vol', 'volume', 0]].forEach(function (r) {
        var lab = el('div', 'lab', r[0] + '<span></span>'), s = el('div', 'sld', '<div class="fill">' + sy(r[2]) + '<span class="knob"></span></div>');
        s.tabIndex = 0; s.setAttribute('role', 'slider'); s.setAttribute('aria-label', r[0]); s.setAttribute('aria-valuemin', r[3]); s.setAttribute('aria-valuemax', 100); s.dataset.s = r[1];
        function to(v) { v = Math.round(clamp(v, r[3], 100)); if (v === st[r[1]]) return; set(r[1], v); osd(r[1]); }
        function at(ev) { var b = s.getBoundingClientRect(); to((ev.clientX - b.left - b.height / 2) / (b.width - b.height) * 100); }
        s.addEventListener('pointerdown', function (ev) { s.setPointerCapture(ev.pointerId); at(ev); s.onpointermove = at; });
        s.addEventListener('pointerup', function () { s.onpointermove = null; }); s.addEventListener('pointercancel', function () { s.onpointermove = null; });
        s.addEventListener('keydown', function (ev) { var k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[ev.key]; if (k) { ev.preventDefault(); to(st[r[1]] + k); } });
        e.append(lab, s);
      });
    })();
    function sync() {
      ctl.e.querySelector('.net').classList.toggle('on', !st.air); ctl.e.querySelector('.net div span').textContent = st.air ? 'Airplane Mode is on' : 'Connected by cable';
      ctl.e.querySelectorAll('.tile').forEach(function (b) { var k = b.dataset.k, on = k[0] === '#' ? !!find(k.slice(1)) : k[0] !== '@' && st[k]; b.classList.toggle('on', on); if (k[0] !== '@') b.setAttribute('aria-pressed', String(on)); });
      ctl.e.querySelectorAll('.sld').forEach(function (s) { var v = st[s.dataset.s]; s.firstChild.style.width = 'calc(var(--u)*28 + (100% - var(--u)*28)*' + v / 100 + ')'; s.setAttribute('aria-valuenow', v); s.previousSibling.lastChild.textContent = v + '%'; });
    }

    // ---- notifications
    var NOTES = [['calendar', 'Calendar', '10 min', 'Lunch with Sofia', 'Today at 1:00 PM'], ['store', 'Store', '1 h', 'GIMP is installed', 'Open it from the Start menu.']], notes = NOTES.slice();
    function note(n) { return '<div class="w"><img src="' + A + 'icons/' + n[0] + '.svg" alt="">' + n[1] + '<time>' + n[2] + '</time></div><b>' + n[3] + '</b><p>' + n[4] + '</p>'; }
    pan('noti', 'noti', { bottom: 1, from: .3, spring: 'popover', mark: clk, at: function () { return [me.small ? 131 : 1056, mid(clk)]; }, fill: function (e) {
      e.innerHTML = '<div class="top"><h4>Notifications</h4></div>';
      if (!notes.length) { e.append(el('p', 'none', 'Nothing new.')); return; }
      var c = el('button', '', 'Clear All'); e.firstChild.append(c); c.addEventListener('click', function () { notes = []; pans.noti.o.fill(e); });
      notes.slice(0, 4).forEach(function (n, i) { var x = el('div', 'note row', note(n)); x.style.animationDelay = i * 30 + 'ms'; e.append(x); });
    } });
    var toast = el('div', 'toast gl'), tt, ts = new Spring('window', 0, function (v) { toast.style.transform = 'translate(' + u(360 * (1 - v)) + ',0)'; toast.style.opacity = clamp(v * 1.6, 0, 1); });
    os.append(toast);
    function notify(n) { notes.unshift(n); if (st.dnd) return; toast.innerHTML = '<div class="note">' + note(n) + '</div>'; toast.style.visibility = 'visible'; ts.set(1); clearTimeout(tt); tt = setTimeout(function () { ts.set(0, function () { toast.style.visibility = 'hidden'; }); }, 4200); }

    // ---- the Activity Pill
    var acts = [], shown = null, event = null, eventT, turnT;
    var MAKE = {
      timer: function () {
        var a = { left: 900, all: 900, icon: 'timer', title: 'Timer', size: 15, tint: '#ffd60a' };
        a.ring = function () { return a.left / a.all; }; a.sub = function () { return a.off ? 'Paused' : 'Ends at ' + inMin(a.left / 60); }; a.fig = function () { return mmss(a.left); };
        a.step = function (t) { if (!a.off) a.left -= t; if (a.left <= 0) { stop('timer'); notify(['calendar', 'Clock', 'now', 'Time is up', 'Your 15 minute timer has ended.']); } };
        a.quick = [[function () { return a.off ? 'play' : 'pause'; }, function () { a.off = !a.off; }, 'Pause or resume']];
        a.btns = [[function () { return a.off ? 'Resume' : 'Pause'; }, function () { a.off = !a.off; }], ['+1 min', function () { a.left += 60; a.all = Math.max(a.all, a.left); }], ['Cancel', function () { stop('timer'); }, 1]];
        a.big = a.fig; return a;
      },
      download: function () {
        var a = { got: 0, all: 310, icon: 'download', title: 'Lisbon photos.zip', size: 12, tint: '#30b088' };
        a.ring = function () { return a.got / a.all; }; a.sub = function () { return a.got >= a.all ? 'Done' : a.off ? 'Paused' : Math.round(a.got) + ' of ' + a.all + ' MB'; }; a.fig = function () { return Math.round(a.got / a.all * 100) + '%'; };
        a.step = function (t) { if (!a.off && a.got < a.all) { a.got = Math.min(a.all, a.got + 11.4 * t); if (a.got >= a.all) { notify(['librewolf', 'LibreWolf', 'now', 'Download finished', 'Lisbon photos.zip is in Downloads.']); setTimeout(function () { if (acts.indexOf(a) >= 0) stop('download'); }, 2500); } } };
        a.quick = [['close', function () { stop('download'); }, 'Cancel']]; a.bar = a.ring;
        a.det = function () { return a.got >= a.all ? 'Saved in Downloads' : a.off ? 'Paused' : '11.4 MB/s, ' + Math.ceil((a.all - a.got) / 11.4) + ' s left'; };
        a.btns = [[function () { return a.off ? 'Resume' : 'Pause'; }, function () { a.off = !a.off; }], ['Show in Files', function () { shut(); open('files'); }], ['Cancel', function () { stop('download'); }, 1]]; return a;
      },
      music: function () {
        var T = [['Clair de lune', 'Claude Debussy', 302, 'radura'], ['Gymnopédie No. 1', 'Erik Satie', 188, 'bruma'], ['Spring', 'Antonio Vivaldi', 212, 'valle']], a = { n: 0, at: 64, media: 1, tint: '#8fd6b4' };
        function load() { a.title = T[a.n][0]; a.art = A + 'wall/' + (T[a.n][3] === 'bruma' ? 'aurora' : T[a.n][3]) + '-s.webp'; a.len = T[a.n][2]; }
        function go(k) { a.n = (a.n + k + 3) % 3; a.at = 0; load(); rebuild(); }
        load(); a.sub = function () { return T[a.n][1]; }; a.bar = function () { return a.at / a.len; };
        a.step = function (t) { if (!a.off) { a.at += t; if (a.at >= a.len) go(1); } };
        a.quick = [['prev', function () { go(-1); }, 'Previous'], [function () { return a.off ? 'play' : 'pause'; }, function () { a.off = !a.off; }, 'Play or pause'], ['next', function () { go(1); }, 'Next']];
        a.btns = [['Volume', function () { reveal('control'); }], ['Stop', function () { stop('music'); }, 1]]; return a;
      },
      record: function () {
        var a = { t: 0, dot: 1, title: 'Recording', size: 15, tint: '#d7373c' };
        function end() { stop('record'); notify(['screenshot', 'Screenshot', 'now', 'Recording saved', 'It is in Videos, Screencasts.']); }
        a.sub = function () { return 'Screen'; }; a.fig = function () { return mmss(Math.floor(a.t)); }; a.big = a.fig; a.step = function (t) { a.t += t; };
        a.quick = [['stop', end, 'Stop recording', 'red']]; a.btns = [['Stop Recording', end, 1]]; return a;
      },
      awake: function () {
        var a = { left: 48 * 60, all: 3600, icon: 'cup', title: 'Keeping awake', size: 12, tint: '#f2f2f2' };
        a.ring = function () { return a.left / a.all; }; a.sub = function () { return 'Ends at ' + inMin(a.left / 60); }; a.fig = function () { return Math.ceil(a.left / 60) + ' min'; }; a.big = a.fig;
        a.step = function (t) { a.left -= t; if (a.left <= 0) stop('awake'); };
        a.quick = [['close', function () { stop('awake'); }, 'Stop']]; a.btns = [['+30 min', function () { a.left += 1800; a.all = Math.max(a.all, a.left); }], ['Stop', function () { stop('awake'); }, 1]]; return a;
      }
    };
    var main = el('div', 'pill-main', '<div class="pill-clip"></div>'), bub = el('button', 'bubble'), clip = main.firstChild, face = null, faceOf = null, faceKey = '', PW = 0, PB = 0;
    main.tabIndex = 0; main.setAttribute('role', 'button'); main.setAttribute('aria-label', 'Activity Pill'); bub.setAttribute('aria-label', 'Next activity');
    pillBox.append(main, bub);
    var pw = new Spring('morph', 0, function (v) { PW = v; lay(); }), pb = new Spring('snappy', 0, function (v) { PB = v; lay(); }), pa = new Spring('snappy', 0, function (v) { pillBox.style.opacity = clamp(v, 0, 1); pillBox.style.transform = 'scale(' + (.8 + .2 * v) + ')'; pillBox.style.visibility = v < .02 ? 'hidden' : 'visible'; });
    pa.draw(0);
    function lay() { pillBox.style.width = u(Math.max(0, PW + 36 * PB)); main.style.width = u(Math.max(0, PW)); bub.style.transform = 'translate(' + u(PW + 4 - 32 * (1 - PB)) + ',0) scale(' + (.4 + .6 * clamp(PB, 0, 1.1)).toFixed(3) + ')'; bub.style.visibility = PB < .05 ? 'hidden' : 'visible'; }
    function find(id) { for (var i = 0; i < acts.length; i++) if (acts[i].id === id) return acts[i]; return null; }
    function start(id, tour) { var a = find(id); if (!a) { a = MAKE[id](); a.id = id; a.tour = tour; acts.unshift(a); } shown = a; event = null; rebuild(); turn(); marks(); sync(); return a; }
    function stop(id) { acts = acts.filter(function (a) { return a.id !== id; }); if (!shown || shown.id === id) shown = acts[0] || null; if (!acts.length && openPan === 'pop') shut(); rebuild(); marks(); sync(); }
    function cycle(k) { if (acts.length < 2) return; shown = acts[(acts.indexOf(shown) + k + acts.length) % acts.length]; rebuild(); turn(); }
    function turn() { clearInterval(turnT); turnT = setInterval(function () { if (acts.length > 2 && openPan !== 'pop' && !main.matches(':hover')) cycle(1); }, 4000); }
    function osd(k) { event = { id: 'osd-' + k, icon: k === 'vol' ? 'volume' : 'bright', level: function () { return st[k]; }, tint: '#f2f2f2' }; if (faceKey !== event.id) rebuild(); else tick(); clearTimeout(eventT); eventT = setTimeout(function () { event = null; rebuild(); }, 2000); }
    function quick(a, box) {
      a.quick.forEach(function (q) { var b = el('button', 'pb ' + (q[3] || '')); b.setAttribute('aria-label', q[2]); b.dataset.i = typeof q[0] === 'string' ? q[0] : q[0](); b.innerHTML = sy(b.dataset.i); b.q = q; b.addEventListener('click', function (ev) { ev.stopPropagation(); q[1](); tick(); }); box.append(b); });
    }
    function words(a) { var s = el('span', 'words', '<b></b><span></span>'); s.firstChild.textContent = a.title; if (a.sub) s.lastChild.textContent = a.sub(); return s; }
    function makeFace(a) {
      var f = el('div', 'face' + (a.media ? ' media' : '')); if (a.tint) f.style.setProperty('--tint', a.tint);
      f.append(glyph(a, 26));
      if (a.level) { f.append(el('span', 'level', '<i></i>')); var n = el('span', 'roll'); f.append(n); return f; }
      var s = words(a); f.append(s);
      if (a.media) { s.append(el('span', 'track', '<i></i>')); f.append(el('span', '', WAVES).firstChild); }
      if (a.fig) { var r = el('span', 'roll'); r.style.setProperty('--f', a.size); f.append(r); }
      if (!a.media) quick(a, f);
      return f;
    }
    function fit() { if (!face) return; var k = os.offsetWidth / W; if (k) pw.set(face.offsetWidth / k + 14); }
    function rebuild() {
      var a = event || shown, key = a ? a.id + (a.title || '') : '';
      tbar.classList.toggle('has-pill', !!a);
      if (!a) { pa.set(0); pw.set(0); pb.set(0); faceKey = ''; faceOf = null; if (face) { face.remove(); face = null; } return; }
      if (key !== faceKey) {
        var old = face; face = makeFace(a); faceOf = a; faceKey = key; clip.append(face); tick();
        if (!reduce) { face.animate([{ transform: 'translateY(' + (old ? 60 : 0) + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.33,1,.68,1)' }); if (old) old.animate([{ opacity: 1 }, { transform: 'translateY(-60%)', opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'forwards' }).onfinish = function () { old.remove(); }; } else if (old) old.remove();
      }
      pa.set(1); fit();
      var rest = acts.filter(function (x) { return x !== a; });
      if (rest.length) { var n = rest[0]; if (bub.dataset.k !== n.id + n.title + rest.length) { bub.dataset.k = n.id + n.title + rest.length; bub.innerHTML = ''; var g = glyph(n, 26); g.classList.add('pop'); bub.append(g); if (rest.length > 1) bub.append(el('span', 'more', '+' + (rest.length - 1))); } bub.a = n; pb.set(1); } else { pb.set(0); bub.dataset.k = ''; }
      if (openPan === 'pop') cards(); tick();
    }
    function paint(box, a) {
      paintRing(box, a);
      var s = box.querySelector('.words'); if (s && a.sub) s.querySelector('b').nextElementSibling.textContent = a.sub();
      var r = box.querySelector('.roll'); if (r) roll(r, a.level ? a.level() + '%' : (box.classList.contains('big') && a.big || a.fig)());
      if (a.level) box.querySelector('.level i').style.width = a.level() + '%';
      var t = box.querySelector('.track i'); if (t) t.style.transform = 'scaleX(' + a.bar() + ')';
      var p = box.querySelector('.prog i'); if (p && a.bar) p.style.width = a.bar() * 100 + '%';
      box.querySelectorAll('.waves').forEach(function (x) { x.classList.toggle('on', !a.off); });
      box.querySelectorAll('.pb').forEach(function (b) { var i = b.q && typeof b.q[0] === 'function' ? b.q[0]() : null; if (i && b.dataset.i !== i) { b.dataset.i = i; b.innerHTML = sy(i); } });
      box.querySelectorAll('.act').forEach(function (b) { if (typeof b.q[0] === 'function') b.textContent = b.q[0](); });
      var dt = box.querySelector('.det'); if (dt) dt.textContent = a.det();
      var tm = box.querySelector('.times'); if (tm) { tm.firstChild.textContent = mmss(a.at); tm.lastChild.textContent = mmss(a.len); }
    }
    function tick() {
      if (face && faceOf) { var n = face.querySelector('.roll'), l = n && (n.dataset.t || '').length; paint(face, faceOf); if (n && n.dataset.t.length !== l && l) fit(); }
      if (bub.a) paintRing(bub, bub.a);
      if (openPan === 'pop') pop.e.querySelectorAll('.card').forEach(function (c) { paint(c, c.a); });
    }
    main.addEventListener('click', function () { if (acts.length) toggle('pop'); });
    main.addEventListener('keydown', function (ev) { if (ev.target === main && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); if (acts.length) toggle('pop'); } });
    pillBox.addEventListener('wheel', function (ev) { if (acts.length > 1 && !me.small) { ev.preventDefault(); if (!pillBox.w) { pillBox.w = 1; cycle(ev.deltaY > 0 ? 1 : -1); setTimeout(function () { pillBox.w = 0; }, 260); } } }, { passive: false });
    bub.addEventListener('click', function () { cycle(1); if (openPan === 'pop') lead(shown); });
    var pop = pan('pop', 'pop', { bottom: 1, from: .45, spring: 'popover', at: function () { var m = mid(pillBox); return [clamp(m - 170, 12, W - 352), m]; }, fill: function (e) { e.innerHTML = '<div class="cards"></div>'; cards(true); } });
    function lead(a) { acts = [a].concat(acts.filter(function (x) { return x !== a; })); shown = a; rebuild(); cards(); }
    function cards(first) {
      var box = pop.e.firstChild, was = {}, big = shown && acts.indexOf(shown) >= 0 ? shown : acts[0];
      if (!box) return;
      box.querySelectorAll('.card').forEach(function (c) { was[c.a.id] = c.offsetTop; });
      var key = big ? big.id + '|' + acts.map(function (a) { return a.id + a.title; }).join() : ''; if (!first && box.dataset.k === key) return; box.dataset.k = key;
      box.innerHTML = '';
      [big].concat(acts.filter(function (a) { return a !== big; })).forEach(function (a) {
        if (!a) return;
        var on = a === big, c = el('div', 'card' + (on ? ' big' : '')), h = el('div', 'hd'); c.a = a; if (a.tint) c.style.setProperty('--tint', a.tint);
        h.append(glyph(a, on ? (a.art ? 72 : 44) : 32), words(a)); c.append(h);
        if (!on) { if (a.fig) { var r = el('span', 'roll'); r.style.setProperty('--f', 15); h.append(r); } if (!a.media) quick(a, h); c.tabIndex = 0; c.setAttribute('role', 'button'); c.addEventListener('click', function () { lead(a); }); c.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target === c) lead(a); }); }
        else {
          var b = el('div', 'body');
          if (a.big) { var t = el('span', 'roll'); t.style.setProperty('--f', 40); b.append(t); }
          if (a.bar) b.append(el('div', 'prog', '<i></i>'));
          if (a.det) b.append(el('div', 'det'));
          if (a.media) { b.append(el('div', 'times', '<span></span>' + WAVES + '<span></span>')); var tr = el('div', 'trans'); quick(a, tr); tr.children[1].classList.add('main'); b.append(tr); }
          var ac = el('div', 'acts'); a.btns.forEach(function (q) { var x = el('button', 'act' + (q[2] ? ' no' : '')); x.q = q; x.textContent = typeof q[0] === 'string' ? q[0] : q[0](); x.addEventListener('click', function () { q[1](); tick(); }); ac.append(x); }); b.append(ac); c.append(b);
        }
        box.append(c); paint(c, a);
      });
      if (!reduce && !first) box.querySelectorAll('.card').forEach(function (c, i) { var y = was[c.a.id]; if (y != null && y !== c.offsetTop) c.animate([{ transform: 'translateY(' + (y - c.offsetTop) + 'px)' }, { transform: 'none' }], { duration: 360, delay: i * 30, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' }); else if (y == null) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); });
    }
    var last = Date.now();
    setInterval(function () { var n = Date.now(), t = Math.min(2, (n - last) / 1000); last = n; if (!me.active) return; acts.slice().forEach(function (a) { a.step(t); }); tick(); }, 250);
    setInterval(time, 10000);
    set('dark', true);

    // ---- the screen: the big one, or the phone's
    me.size = function (small) {
      if (me.small === small) return;
      shut();
      me.small = small; W = (small ? PHONE : BIG)[0]; H = (small ? PHONE : BIG)[1];
      os.classList.toggle('is-small', small);
      Object.keys(wins).forEach(function (id) { place(wins[id]); wins[id].p.draw(wins[id].p.x); });
      time(); fit();
    };

    // ---- used by the tour
    me.active = true; me.small = false;
    me.shut = shut; me.open = open; me.show = function (n) { reveal(n === 'search' ? 'sbar' : n); }; me.focusSearch = focusSearch; me.start = start; me.type = function (t) { si.value = t; fillSearch(t); };
    me.panel = function () { return openPan; };
    me.lead = function (id) { var a = find(id); if (a) lead(a); };
    me.reset = function () { shut(); Object.keys(wins).forEach(close); acts.filter(function (a) { return a.tour; }).forEach(function (a) { stop(a.id); }); };
    me.rearm = function () { touched = false; };
    w.addEventListener('resize', function () { fit(); });
    if (d.fonts) d.fonts.ready.then(fit);
  }
  w.SelvaraOS = SelvaraOS;
})();
