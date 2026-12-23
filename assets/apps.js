/* The apps of the small desktop on the home page. Each one is a light copy of
   the real app: same layout, same colours, and it answers when it is used.
   Nothing here talks to the network or is kept after the page is closed. */
(function () {
  var d = document;
  window.SelvaraApps = function (c) {
    var el = c.el, sy = c.sy, esc = c.esc, A = c.A, K = {}, st = c.st;
    function btn(cls, html, fn, label) { var b = el('button', cls, html); if (label) b.setAttribute('aria-label', label); if (fn) b.addEventListener('click', fn); return b; }
    function hold(ms, fn) { return setTimeout(fn, ms); }

    // ---- what is on this computer
    var WALLS = [['sentiero', 'Path of Light'], ['valle', 'Valley'], ['radura', 'Clearing'], ['torrente', 'Stream'], ['bruma', 'Mist'], ['aurora', 'Aurora'], ['orizzonte', 'Horizon'], ['dendro', 'Dendro']];
    var ACCENTS = [['#4fa07c', 'Green'], ['#6c98d4', 'Blue'], ['#9d85cf', 'Purple'], ['#d17f9f', 'Pink'], ['#db6350', 'Red'], ['#df8c48', 'Orange'], ['#e2b64f', 'Yellow'], ['#a39782', 'Sand']];
    var TRACKS = [['Clair de lune', 'Claude Debussy', 302, 'radura', 'Suite bergamasque'], ['Gymnopédie No. 1', 'Erik Satie', 188, 'aurora', 'Trois Gymnopédies'], ['Spring', 'Antonio Vivaldi', 212, 'valle', 'The Four Seasons'], ['Nocturne No. 2', 'Frédéric Chopin', 271, 'bruma', 'Nocturnes, Op. 9'], ['The Swan', 'Camille Saint-Saëns', 184, 'torrente', 'The Carnival of the Animals']];
    var PHOTOS = [['IMG_2041.jpg', 'sentiero'], ['IMG_2044.jpg', 'bruma'], ['IMG_2047.jpg', 'valle'], ['IMG_2050.jpg', 'torrente'], ['IMG_2053.jpg', 'radura']];
    var SAUCE = '# Nonna\'s tomato sauce\n\nServes four. About forty minutes, mostly waiting.\n\n## You need\n- 800 g of ripe tomatoes (or one large tin)\n- 1 small onion\n- 2 cloves of garlic\n- olive oil, salt, a few basil leaves\n\n## Method\n1. Warm the oil and soften the onion slowly. No colour.\n2. Add the garlic for one minute, then the tomatoes.\n3. Leave it on a low flame for thirty minutes, lid half on.\n4. Salt at the end. Tear the basil in last.\n\n> "If it splashes, the flame is too high."\n';
    var PACK = '# Lisbon\n\nFour days, one bag.\n\n- Passport\n- Walking shoes, **not** the new ones\n- Charger and the *small* camera\n- Raincoat, just in case\n\n## Book before leaving\n1. Train to Sintra\n2. Table for two on Friday\n';
    function node(name, o) { o.name = name; if (o.kids) o.kids.forEach(function (k) { k.up = o; }); return o; }
    function dir(name, icon, kids) { return node(name, { kids: kids || [], icon: icon }); }
    function photos() { return PHOTOS.map(function (p) { return node(p[0], { img: p[1] }); }); }
    var home = dir('Home', 'folder', [
      dir('Desktop', 'user-desktop'),
      dir('Documents', 'folder-documents', [node('Nonna\'s tomato sauce.md', { text: SAUCE }), node('Lisbon.md', { text: PACK }), node('Shopping.md', { text: '# Shopping\n\n- Coffee\n- Bread\n- Basil\n' })]),
      dir('Downloads', 'folder-download'),
      dir('Music', 'folder-music', TRACKS.map(function (t, i) { return node(t[0] + '.flac', { track: i }); })),
      dir('Pictures', 'folder-pictures', [dir('Lisbon', 'folder', photos())]),
      dir('Projects', 'folder', [node('Ideas.md', { text: '# Ideas\n\n- A shelf for the hallway\n- Learn to bake bread\n- Print the photos from Lisbon\n' })]),
      dir('Public', 'folder-publicshare'), dir('Templates', 'folder-templates'), dir('Videos', 'folder-videos')
    ]), bin = dir('Trash', 'folder');
    function kid(dirNode, name) { return dirNode.kids.filter(function (k) { return k.name.toLowerCase() === name.toLowerCase(); })[0]; }
    function put(dirNode, n) { var name = n.name, i = 2, dot = name.lastIndexOf('.'), a = dot > 0 ? name.slice(0, dot) : name, z = dot > 0 ? name.slice(dot) : ''; while (kid(dirNode, n.name)) n.name = a + ' ' + i++ + z; n.up = dirNode; dirNode.kids.push(n); c.changed('files'); return n; }
    function take(n) { n.up.kids = n.up.kids.filter(function (k) { return k !== n; }); }
    function toBin(n) { n.was = n.up; take(n); put(bin, n); }
    function openNode(n) {
      if (n.kids) c.open('files', n);
      else if (n.text != null) c.open('editor', n);
      else if (n.img) c.open('pictures', n);
      else if (n.track != null) c.play(n.track);
      else if (n.zip) { var f = put(n.up, dir(n.name.replace(/\.zip$/, ''), 'folder', photos())); c.open('files', f); }
      else if (n.app) c.open(n.app);
    }
    function picture(n) {
      if (n.img) return '<img class="ph" src="' + A + 'wall/' + n.img + '-m.webp" alt="">';
      if (n.kids) return '<img src="' + A + 'os/dir/' + n.icon + '.svg" alt="">';
      if (n.track != null) return '<span class="doc">' + sy('p-music') + '</span>';
      if (n.zip) return '<span class="doc">' + sy('zip') + '</span>';
      return '<span class="doc">' + sy('p-doc') + '</span>';
    }
    // Every file and folder below one, for the search and the terminal.
    function walk(n, fn) { n.kids.forEach(function (k) { fn(k); if (k.kids) walk(k, fn); }); }

    // ---- Files
    K.files = function (b, w) {
      var here = home, past = [], next = [], sel = null, list = false;
      var top = el('div', 'f-top'), nav = el('div', 'pillbar'), path = el('div', 'pillbar path'), more = el('div', 'pillbar');
      var back = btn('ib', sy('a-left'), function () { if (past.length) { next.push(here); here = past.pop(); draw(); } }, 'Back');
      var fwd = btn('ib', sy('a-right'), function () { if (next.length) { past.push(here); here = next.pop(); draw(); } }, 'Forward');
      var view = btn('ib', sy('rows'), function () { list = !list; draw(); }, 'Change view');
      var plus = btn('ib', sy('plus'), function () { if (here !== bin) { var n = put(here, dir('New Folder', 'folder')); sel = n; draw(); } }, 'New folder');
      nav.append(back, fwd); more.append(plus, view); top.append(nav, path, more);
      var side = el('div', 'side f-side'), main = el('div', 'f-main'), foot = el('div', 'f-foot', '<span></span><span class="free">22.6 GB free</span>');
      side.append(el('h6', '', 'Favorites'));
      var places = [[home, 'p-home'], [home.kids[0], 'p-desk'], [home.kids[1], 'p-doc'], [home.kids[2], 'p-down'], [home.kids[3], 'p-music'], [home.kids[4], 'p-pic'], [home.kids[8], 'p-vid'], [bin, 'p-trash']].map(function (p) {
        var x = btn('navi', sy(p[1]) + '<span>' + p[0].name + '</span>', function () { go(p[0]); }); side.append(x); return [p[0], x];
      });
      side.append(el('div', 'disk', '<i></i>'));
      b.append(top, side, main, foot);
      function go(n) { if (n === here) return; past.push(here); next = []; here = n; sel = null; draw(); }
      function act(n) { if (n.kids) go(n); else openNode(n); }
      function draw() {
        var line = [], n = here, holds = here.kids;
        while (n) { line.unshift(n); n = n.up; }
        w.title(here === home ? 'Home' : here.name);
        path.innerHTML = '';
        line.forEach(function (p, i) { if (i) path.append(el('span', 'gt', '›')); path.append(btn(p === here ? 'crumb on' : 'crumb', esc(p.name), function () { go(p); })); });
        back.disabled = !past.length; fwd.disabled = !next.length; plus.disabled = here === bin;
        view.innerHTML = sy(list ? 'grid' : 'rows');
        places.forEach(function (p) { p[1].classList.toggle('on', p[0] === here); });
        main.innerHTML = ''; main.classList.toggle('as-list', list);
        holds.forEach(function (k, i) {
          var x = btn('item', picture(k) + '<span>' + esc(k.name) + '</span>');
          x.style.animationDelay = Math.min(i, 12) * 14 + 'ms';
          if (k === sel) x.classList.add('on');
          x.addEventListener('click', function (ev) { if (c.small() || ev.detail === 0) { act(k); return; } sel = k; main.querySelectorAll('.item').forEach(function (o) { o.classList.toggle('on', o === x); }); count(); });
          x.addEventListener('dblclick', function () { act(k); });
          x.addEventListener('keydown', function (ev) { if (ev.key === 'Delete' && here !== bin) { toBin(k); draw(); } });
          x.addEventListener('contextmenu', function (ev) {
            c.menu(ev, here === bin ? [['Put Back', function () { take(k); put(k.was || home, k); draw(); }]] : [['Open', function () { act(k); }], k.img && ['Set as Wallpaper', function () { c.set('wall', k.img); }], ['Move to Trash', function () { toBin(k); draw(); }]]);
          });
          main.append(x);
        });
        if (!holds.length) main.append(el('p', 'empty', here === bin ? 'The Trash is empty.' : 'This folder is empty.'));
        if (here === bin && holds.length) main.append(btn('b flat', 'Empty Trash', function () { bin.kids = []; draw(); }));
        count();
      }
      function count() {
        var dirs = here.kids.filter(function (k) { return k.kids; }).length, files = here.kids.length - dirs, t = [];
        if (dirs) t.push(dirs + (dirs === 1 ? ' folder' : ' folders')); if (files) t.push(files + (files === 1 ? ' file' : ' files'));
        foot.firstChild.textContent = sel && here.kids.indexOf(sel) >= 0 ? sel.name : t.join(', ') || 'Empty';
      }
      draw();
      return { go: function (n) { if (n) go(n); }, files: draw };
    };

    // ---- Text Editor
    function inline(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`(.+?)`/g, '<code>$1</code>'); }
    function markdown(text) {
      var out = '', open = '';
      function to(tag) { if (open !== tag) { if (open) out += '</' + open + '>'; if (tag) out += '<' + tag + '>'; open = tag; } }
      text.split('\n').forEach(function (l) {
        var m;
        if ((m = /^(#{1,3}) (.*)/.exec(l))) { to(''); out += '<h' + (m[1].length + 1) + '>' + inline(m[2]) + '</h' + (m[1].length + 1) + '>'; }
        else if ((m = /^[-*] (.*)/.exec(l))) { to('ul'); out += '<li>' + inline(m[1]) + '</li>'; }
        else if ((m = /^\d+\. (.*)/.exec(l))) { to('ol'); out += '<li>' + inline(m[1]) + '</li>'; }
        else if ((m = /^> ?(.*)/.exec(l))) { to(''); out += '<blockquote>' + inline(m[1]) + '</blockquote>'; }
        else { to(''); if (l.trim()) out += '<p>' + inline(l) + '</p>'; }
      });
      to(''); return out;
    }
    function paintCode(t) {
      return esc(t).split('\n').map(function (l) { return /^#{1,3} /.test(l) ? '<b>' + l + '</b>' : /^&gt;/.test(l) ? '<i>' + l + '</i>' : l.replace(/^(-|\d+\.) /, '<u>$1</u> '); }).join('\n') + '\n';
    }
    K.editor = function (b, w) {
      var file = null, bar = el('div', 'e-bar'), src = el('div', 'e-src', '<pre aria-hidden="true"></pre>'), ta = el('textarea'), pre = src.firstChild, out = el('div', 'e-out'), foot = el('div', 'e-foot', '<span></span><span></span>');
      ta.spellcheck = false; ta.setAttribute('aria-label', 'Text'); src.append(ta);
      function wrap(mark) { var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value; ta.value = v.slice(0, s) + mark + v.slice(s, e) + mark + v.slice(e); ta.focus({ preventScroll: true }); ta.setSelectionRange(s + mark.length, e + mark.length); typed(); }
      function begin(mark) { var s = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1, p = ta.selectionStart; ta.value = ta.value.slice(0, s) + mark + ta.value.slice(s); ta.focus({ preventScroll: true }); ta.setSelectionRange(p + mark.length, p + mark.length); typed(); }
      bar.append(btn('b flat', 'New', function () { load(put(kid(home, 'Documents') || home, node('Untitled.md', { text: '' }))); ta.focus({ preventScroll: true }); }), btn('b flat', '<b>Bold</b>', function () { wrap('**'); }), btn('b flat', '<em>Italic</em>', function () { wrap('*'); }), btn('b flat', 'Heading', function () { begin('## '); }), btn('b flat', 'List', function () { begin('- '); }));
      b.append(bar, src, out, foot);
      function typed() {
        file.text = ta.value; pre.innerHTML = paintCode(ta.value); out.innerHTML = markdown(ta.value) || '<p class="empty">Write something on the left.</p>';
        var words = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; foot.lastChild.textContent = words + ' words, ' + ta.value.length + ' characters'; where();
      }
      function where() { var v = ta.value.slice(0, ta.selectionStart).split('\n'); foot.firstChild.textContent = 'Line ' + v.length + ', Column ' + (v[v.length - 1].length + 1); }
      function load(n) { file = n; w.title(n.name); ta.value = n.text; ta.setSelectionRange(0, 0); typed(); src.scrollTop = out.scrollTop = 0; }
      ta.addEventListener('input', typed); ta.addEventListener('keyup', where); ta.addEventListener('click', where);
      load(home.kids[1].kids[0] || put(home, node('Untitled.md', { text: '' })));
      return { go: function (n) { if (n && n.text != null) load(n); } };
    };

    // ---- Pictures
    K.pictures = function (b, w) {
      var set = photos(), i = 0, img = el('div', 'v-pic'), strip = el('div', 'v-strip'), bar = el('div', 'v-bar');
      function show(n) {
        i = (n + set.length) % set.length; var p = set[i], x = new Image(), old = img.querySelectorAll('img');
        w.title(p.name); x.alt = p.name; x.src = A + (p.img === 'sentiero' ? 'os/wall' : 'wall/' + p.img) + '.webp'; img.append(x);
        old.forEach(function (o) { hold(260, function () { o.remove(); }); });
        strip.querySelectorAll('button').forEach(function (o, k) { o.classList.toggle('on', k === i); });
      }
      function fill() { strip.innerHTML = ''; set.forEach(function (p, k) { strip.append(btn('', '<img src="' + A + 'wall/' + p.img + '-m.webp" alt="">', function () { show(k); }, p.name)); }); }
      bar.append(btn('ib', sy('a-left'), function () { show(i - 1); }, 'Previous picture'), btn('ib', sy('a-right'), function () { show(i + 1); }, 'Next picture'), el('span', 'sp'), btn('b', 'Set as Wallpaper', function () { c.set('wall', set[i].img); }));
      b.append(img, bar, strip); fill(); show(0);
      b.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') show(i - 1); else if (ev.key === 'ArrowRight') show(i + 1); });
      return { go: function (n) { if (!n) return; set = n.up ? n.up.kids.filter(function (k) { return k.img; }) : [n]; fill(); show(set.indexOf(n)); } };
    };

    // ---- Terminal
    function rings() {
      // The mark in square dots, as the real terminal greets with it.
      var N = 27, h = '', x, y;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var dx = x - 13, dy = y - 13, r = Math.sqrt(dx * dx + dy * dy), a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        if (r < 2.4 || r > 4.4 && r < 6.6 && !(a > 95 && a < 150) || r > 8 && r < 10 && !(a > 290 && a < 335) || r > 11.4 && r < 13.4 && !(a > 285 && a < 325)) h += 'M' + x + ' ' + y + 'h1.04v1.04h-1.04z';
      }
      return '<svg class="t-mark" viewBox="0 0 27 27" aria-hidden="true"><path fill="currentColor" d="' + h + '"/></svg>';
    }
    var born = Date.now();
    K.term = function (b, w) {
      var here = home, log = [], at = 0, out = el('div', 't-out'), line = el('div', 't-line', '<span class="t-ps"></span>'), inp = el('input'), ps = line.firstChild;
      inp.type = 'text'; inp.spellcheck = false; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('aria-label', 'Command'); line.append(inp); b.append(out, line);
      function where() { var p = [], n = here; while (n && n !== home) { p.unshift(n.name); n = n.up; } return '~' + (p.length ? '/' + p.join('/') : ''); }
      function prompt() { ps.innerHTML = '<b>emma@selvara</b>:<i>' + esc(where()) + '</i>$ '; w.title(where()); }
      function say(html, cls) { out.append(el('div', cls || '', html)); }
      function find(p) {
        var n = here; if (!p || p === '~') return home;
        if (p.indexOf('~/') === 0) { n = home; p = p.slice(2); }
        p.split('/').forEach(function (s) { if (!n || !s || s === '.') return; n = s === '..' ? n.up || n : n.kids ? kid(n, s) : null; });
        return n;
      }
      function hello() {
        var m = Math.max(1, Math.round((Date.now() - born) / 60000)), o = c.os.getBoundingClientRect();
        var rows = [['Computer', 'This web page'], ['Processor', (navigator.hardwareConcurrency || 'A few') + ' threads'], ['Display', Math.round(o.width) + '×' + Math.round(o.height)], 0, ['System', 'SelvaraOS Canopy Beta 2'], ['Base', 'Debian 13'], ['Desktop', 'Selvara Shell'], ['Shell', 'bash'], ['Terminal', 'kitty'], ['Uptime', m + (m === 1 ? ' min' : ' mins')]];
        var x = el('div', 't-hello', rings()), t = el('div', 't-info', '<p><b>emma@selvara</b></p>');
        rows.forEach(function (r) { t.append(r ? el('p', '', '<b>' + r[0] + '</b><span>' + r[1] + '</span>') : el('hr')); });
        t.append(el('p', 't-dots', '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>')); x.append(t); out.append(x);
      }
      var CMD = {
        help: function () { say('Try: <b>ls</b>, <b>cd</b> Documents, <b>cat</b> Lisbon.md, <b>open</b> settings, <b>theme</b> light, <b>accent</b> blue, <b>timer</b>, <b>fastfetch</b>, <b>date</b>, <b>clear</b>'); },
        ls: function (a) { var n = find(a || '.'); if (!n) say('ls: no such folder: ' + esc(a)); else if (!n.kids) say(esc(n.name)); else say(n.kids.map(function (k) { return '<span class="' + (k.kids ? 't-dir' : '') + '">' + esc(k.name) + '</span>'; }).join(''), 't-ls'); },
        cd: function (a) { var n = find(a); if (n && n.kids) here = n; else say('cd: no such folder: ' + esc(a)); },
        cat: function (a) { var n = a && find(a); if (n && n.text != null) say(esc(n.text), 't-pre'); else say(a ? 'cat: cannot read ' + esc(a) : 'cat: which file?'); },
        pwd: function () { say('/home/emma' + esc(where().slice(1))); },
        echo: function (a) { say(esc(a || '')); }, whoami: function () { say('emma'); }, date: function () { say(esc(new Date().toString().replace(/ \(.*/, ''))); },
        uname: function () { say('Linux selvara 7.3.4+deb13-amd64 x86_64 GNU/Linux'); }, clear: function () { out.innerHTML = ''; },
        mkdir: function (a) { if (a) put(here, dir(a, 'folder')); else say('mkdir: which name?'); },
        rm: function (a) { var n = a && here.kids && kid(here, a.replace(/^-\w+ /, '')); if (n) { toBin(n); say('Moved to the Trash.'); } else say('rm: no such file'); },
        open: function (a) { var id = c.byName(a || 'files'), n = a && find(a); if (id) c.open(id); else if (n) openNode(n); else say('open: nothing called ' + esc(a)); },
        theme: function (a) { if (a === 'light' || a === 'dark') c.set('dark', a === 'dark'); else say('theme light, or theme dark'); },
        accent: function (a) { var k = ACCENTS.map(function (x) { return x[1].toLowerCase(); }).indexOf((a || '').toLowerCase()); if (k < 0) say('Colours: ' + ACCENTS.map(function (x) { return x[1].toLowerCase(); }).join(', ')); else c.set('accent', k); },
        timer: function () { c.start('timer'); say('15 minutes, in the Activity Pill.'); }, exit: function () { c.close('term'); },
        fastfetch: hello, sudo: function () { say('Not needed. This desktop is a demo, and you already run it.'); }
      };
      CMD.neofetch = CMD.fastfetch; CMD.dir = CMD.ls;
      function run(t) {
        say(ps.innerHTML + esc(t)); t = t.trim(); if (!t) return;
        log.push(t); at = log.length;
        var s = t.indexOf(' '), n = s < 0 ? t : t.slice(0, s), a = s < 0 ? '' : t.slice(s + 1).trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\ /g, ' ');
        if (Object.prototype.hasOwnProperty.call(CMD, n)) CMD[n](a); else { var v = c.sum(t); say(v !== null && /\d/.test(t) ? c.num(v) : esc(n) + ': command not found. Type <b>help</b>.'); }
        prompt();
      }
      inp.addEventListener('keydown', function (ev) {
        ev.stopPropagation();
        if (ev.key === 'Enter') { var t = inp.value; inp.value = ''; run(t); }
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); at = c.clamp(at + (ev.key === 'ArrowUp' ? -1 : 1), 0, log.length); inp.value = log[at] || ''; }
        else if (ev.key === 'Tab' && inp.value.indexOf(' ') > 0) { var p = inp.value.lastIndexOf(' ') + 1, q = inp.value.slice(p).toLowerCase(), k = here.kids.filter(function (x) { return x.name.toLowerCase().indexOf(q) === 0; })[0]; if (q && k) { ev.preventDefault(); inp.value = inp.value.slice(0, p) + k.name; } }
        else if (ev.key === 'l' && ev.ctrlKey) { ev.preventDefault(); out.innerHTML = ''; }
        b.scrollTop = b.scrollHeight;
      });
      b.addEventListener('click', function () { if (!String(getSelection())) inp.focus({ preventScroll: true }); });
      hello(); say('Type <b>help</b> to see what works here.'); prompt();
      return { run: run };
    };

    // ---- Calculator
    K.calc = function (b) {
      var t = '', done = false, shows = el('div', 'c-show', '<div class="c-in"></div><div class="c-out">0</div>'), keys = el('div', 'c-keys'), inp = shows.firstChild, out = shows.lastChild;
      function draw() {
        var v = t ? c.sum(t.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')) : 0;
        inp.textContent = t || 'Type an expression'; inp.classList.toggle('is-blank', !t);
        if (v !== null) out.textContent = c.num(v);
        out.style.fontSize = 'calc(var(--u)*' + Math.min(44, 420 / Math.max(1, out.textContent.length)).toFixed(1) + ')';
      }
      function press(k) {
        var sign = /[÷×−+]/;
        if (k === 'AC') t = ''; else if (k === '⌫') t = t.slice(0, -1);
        else if (k === '±') t = t[0] === '−' ? t.slice(1) : '−' + t;
        else if (k === '=') { if (c.sum(t) !== null) { t = out.textContent.replace(/,/g, ''); if (!/^−?[\d.]+$/.test(t)) t = ''; done = true; draw(); return; } }
        else if (t.length < 24) {
          if (done && /[\d.(]/.test(k)) t = '';
          if (k === '.' && /\.\d*$/.test(t)) return;
          if (sign.test(k)) { if (!t && k !== '−') return; if (sign.test(t.slice(-1))) t = t.slice(0, -1); }
          t += k;
        }
        done = false; draw();
      }
      ['AC', '⌫', '(', ')', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '±', '0', '.', '+', '%', '='].forEach(function (k) { keys.append(btn('key' + (k === '=' ? ' eq' : /[\d.]/.test(k) ? ' n' : ''), k, function () { press(k); }, k)); });
      b.append(shows, keys); b.tabIndex = 0; draw();
      b.addEventListener('keydown', function (ev) {
        var k = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Delete: 'AC' }[ev.key] || ev.key;
        if (/^[\d.()+×÷−=%⌫]$|^AC$/.test(k) && !(ev.key === 'Enter' && ev.target !== b)) { ev.preventDefault(); ev.stopPropagation(); press(k); }
      });
      return {};
    };

    // ---- Settings
    var sheet = [];
    function row(label, sub, ctl) { var r = el('div', 'set-row', '<div><b>' + label + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>'); if (ctl) r.append(ctl); return r; }
    function sync(fn) { sheet.push(fn); fn(); }
    function sw(key, label) { var x = btn('sw', '<i></i>', function () { c.set(key, !st[key]); }, label || key); x.setAttribute('role', 'switch'); sync(function () { x.classList.toggle('on', !!st[key]); x.setAttribute('aria-checked', String(!!st[key])); }); return x; }
    function pick(key, all) { var g = el('div', 'pick'); all.forEach(function (o) { var x = btn('', o[1], function () { c.set(key, o[0]); }); g.append(x); sync(function () { x.classList.toggle('on', st[key] === o[0]); x.setAttribute('aria-pressed', String(st[key] === o[0])); }); }); return g; }
    function range(key, min, max, a, z) { var g = el('div', 'rng', '<span>' + a + '</span><input type="range"><span>' + z + '</span>'), i = g.children[1]; i.min = min; i.max = max; i.step = 'any'; i.setAttribute('aria-label', key); i.addEventListener('input', function () { c.set(key, Number(i.value)); }); sync(function () { i.value = st[key]; i.style.setProperty('--at', (st[key] - min) / (max - min) * 100 + '%'); }); return g; }
    function val(t) { return el('span', 'val', t); }
    var S = [
      ['home', 'Home', 'home', [['', function (p, go) {
        p.append(el('div', 'hi', c.MARK + '<div><h3>Emma\'s laptop</h3><p>SelvaraOS Canopy Beta 2. Everything is up to date.</p></div>'));
        var g = el('div', 'cards2'); [['appearance', 0, 'Appearance', 'Light, dark and your colour'], ['appearance', 1, 'Wallpaper', 'Pick a new view'], ['desktop', 0, 'Taskbar', 'Size, place, magnification'], ['updates', 1, 'Rings', 'Go back to an earlier day']].forEach(function (t) { g.append(btn('card2', '<b>' + t[2] + '</b><span>' + t[3] + '</span>', function () { go(t[0], t[1]); })); }); p.append(g);
      }]]],
      ['network', 'Network', 'network', [['', function (p) { p.append(row('Cable', 'Connected', val('1 Gb/s')), row('Airplane Mode', 'Turns every radio off.', sw('air', 'Airplane Mode')), row('Firewall', 'Refuses connections nobody asked for.', sw('wallOn', 'Firewall')), row('Network Guard', 'Shows which app talks to whom, and lets you stop it.', sw('guard', 'Network Guard'))); }]]],
      ['appearance', 'Appearance', 'appearance', [['Style', function (p) {
        p.append(el('h4', '', 'Color'), row('Light or dark', '', pick('dark', [[false, 'Light'], [true, 'Dark']])));
        var g = el('div', 'dots8'); ACCENTS.forEach(function (a, i) { var x = btn('', '', function () { c.set('accent', i); }, a[1]); x.style.background = a[0]; g.append(x); sync(function () { x.classList.toggle('on', st.accent === i); }); });
        p.append(row('Accent color', '', g), el('h4', '', 'Windows'), row('Window buttons', 'Where close, minimize and zoom sit in every window.', pick('left', [[true, 'Left'], [false, 'Right']])), row('Window button style', 'How close, minimize and zoom look in every window.', pick('look', [['selvara', 'Selvara'], ['circles', 'Circles'], ['classic', 'Classic']])),
          el('h4', '', 'Glass'), row('Reduce transparency', 'Solid panels instead of glass.', sw('solid', 'Reduce transparency')), row('Reduce motion', 'Panels and windows appear without moving.', sw('still', 'Reduce motion')));
      }], ['Wallpaper', function (p) {
        var g = el('div', 'papers'); WALLS.forEach(function (x) { var y = btn('paper-b', '<img src="' + A + 'wall/' + x[0] + '-m.webp" alt=""><span>' + x[1] + '</span>', function () { c.set('wall', x[0]); }); g.append(y); sync(function () { y.classList.toggle('on', st.wall === x[0]); }); }); p.append(g);
      }]]],
      ['desktop', 'Desktop', 'desktop', [['Taskbar', function (p) { p.append(el('h4', '', 'Look and behavior'), row('Snap to screen edges', 'Attach the taskbar to the screen edges instead of floating.', sw('edge', 'Snap to screen edges')), row('Icons', '', pick('center', [[true, 'Center'], [false, 'Start']])), row('Size', '', range('barSize', .8, 1.3, 'Small', 'Large')), row('Magnification', 'Icons grow under the pointer. All the way to the left turns it off.', range('mag', 0, 1, 'Off', 'Large')), row('Show widgets', 'Calendar and System Monitor on the desktop.', sw('widgets', 'Show widgets'))); }]]],
      ['displays', 'Display & sound', 'displays', [['', function (p) { p.append(el('h4', '', 'Display'), row('Brightness', '', range('light', 15, 100, '', '')), row('Night Light', 'Warmer colours in the evening. The sunset is worked out on this computer.', sw('night', 'Night Light')), el('h4', '', 'Sound'), row('Volume', '', range('vol', 0, 100, '', '')), row('Interface sounds', 'Short sounds for a plugged USB stick, the charger, a full Trash.', sw('snd', 'Interface sounds'))); }]]],
      ['keyboard', 'Keyboard & mouse', 'keyboard', [['', function (p) { p.append(row('Shortcuts', 'The key you use for copy, paste and the rest.', pick('keys', [['super', 'Super'], ['ctrl', 'Ctrl']])), row('On-Screen Keyboard', 'Appears when you tap a text field.', sw('osk', 'On-Screen Keyboard')), row('Natural scrolling', 'The page follows your fingers.', sw('nat', 'Natural scrolling')), row('Pointer speed', '', range('ptr', 0, 1, 'Slow', 'Fast'))); }]]],
      ['apps', 'Apps & search', 'apps', [['', function (p) { p.append(row('Default browser', '', val('LibreWolf')), row('Default mail app', '', val('Mail')), row('Search file contents', 'Off by default. The index stays on this computer.', sw('idx', 'Search file contents')), row('Store', 'Add and remove apps.', btn('b', 'Open', function () { c.open('store'); }))); }]]],
      ['privacy', 'Privacy & users', 'privacy', [['', function (p) { p.append(el('p', 'note2', 'SelvaraOS collects nothing. There is no switch for telemetry, because there is no telemetry.'), row('Camera', 'No app has asked for it.', val('Nobody')), row('Microphone', 'No app has asked for it.', val('Nobody')), row('Offer crash reports', 'You read the whole report before anything leaves this computer.', sw('crash', 'Offer crash reports')), row('Lock screen', '', btn('b', 'Lock Now', function () { c.lock(); }))); }]]],
      ['updates', 'Updates', 'updates', [['Software Update', function (p) {
        var b = btn('b', 'Check Now', function () { b.disabled = true; r.querySelector('b').textContent = 'Looking for updates…'; hold(1500, function () { r.querySelector('b').textContent = 'Everything is up to date.'; r.querySelector('span').textContent = 'Checked just now.'; b.disabled = false; }); }), r = row('Everything is up to date.', 'Based on the last check. Check Now looks for new updates.', b);
        var more = el('ul', 'news'); more.hidden = true; ['On-screen keyboard', 'A new Settings app', 'New icons, drawn by hand', 'Firefox downloads in the Activity Pill', 'Battery health and a low battery notice'].forEach(function (t) { more.append(el('li', '', t)); });
        var s = btn('b', 'Show', function () { more.hidden = !more.hidden; s.textContent = more.hidden ? 'Show' : 'Hide'; });
        p.append(el('h4', '', 'System'), r, row('Install security updates automatically', 'Fixes for security problems are downloaded and installed in the background.', sw('sec', 'Install security updates automatically')), row('Check for updates once a day', 'Downloads only the list, then tells you quietly. You choose what to install.', sw('daily', 'Check for updates once a day')), row('What\'s new in this version', 'The new features and fixes that came with the latest update.', s), more);
      }], ['Rings', function (p) { p.append(row('Rings', 'A copy of the system is kept before every change. If something goes wrong, go back.', btn('b', 'Open Rings', function () { c.open('rings'); }))); }]]],
      ['power', 'Energy', 'power', [['', function (p) { p.append(row('Battery', 'Full charge holds 94% of what it did when new.', val('82%')), row('Power Mode', '', pick('power', [['eco', 'Saver'], ['bal', 'Balanced']])), row('Stop charging at 80%', 'The battery ages more slowly.', sw('cap', 'Stop charging at 80%')), row('Low battery notice', 'A notification and a soft sound at 20% and 10%.', sw('low', 'Low battery notice'))); }]]],
      ['system', 'System', 'system', [['About', function (p) { p.append(el('div', 'about', c.MARK + '<h3>SelvaraOS</h3><p>Canopy Beta 2</p><dl><dt>Computer</dt><dd>This web page</dd><dt>Base</dt><dd>Debian 13</dd><dt>Environment</dt><dd>Wayland on Selvara Shell</dd><dt>Licence</dt><dd>GPL-3.0</dd></dl>')); }], ['Storage', function (p) { p.append(row('This disk', '22.6 GB free of 31.5 GB', val('28% used')), row('Trash', '', btn('b', 'Show in Files', function () { c.open('files', bin); }))); }]]],
      ['accessibility', 'Accessibility', 'accessibility', [['', function (p) { p.append(row('Reduce motion', 'Panels and windows appear without moving.', sw('still', 'Reduce motion')), row('Reduce transparency', 'Solid panels instead of glass.', sw('solid', 'Reduce transparency')), row('Screen reader', 'Reads what is under the focus aloud.', sw('orca', 'Screen reader')), row('On-Screen Keyboard', 'Appears when you tap a text field.', sw('osk', 'On-Screen Keyboard'))); }]]]
    ];
    K.settings = function (b, w) {
      var side = el('div', 'side s-side'), page = el('div', 's-page'), box = el('label', 'find', sy('search') + '<input type="text" placeholder="Search" aria-label="Search settings" autocomplete="off" spellcheck="false">'), q = box.querySelector('input'), list = el('div', 's-list'), now = ['appearance', 0];
      side.append(box, list); b.append(side, page);
      function menu() {
        var t = q.value.trim().toLowerCase(); list.innerHTML = '';
        S.forEach(function (s) { var hay = (s[1] + ' ' + s[3].map(function (x) { return x[0] + ' ' + x[1]; }).join(' ')).toLowerCase(); if (t && hay.indexOf(t) < 0) return; var x = btn('navi', '<img src="' + A + 'os/set/' + s[2] + '.svg" alt=""><span>' + s[1] + '</span>', function () { go(s[0], 0); }); x.classList.toggle('on', s[0] === now[0]); list.append(x); });
        if (!list.children.length) list.append(el('p', 'empty', 'Nothing found.'));
      }
      function go(id, tab) {
        var s = S.filter(function (x) { return x[0] === id; })[0], tabs = s[3], t = tabs[tab] || tabs[0]; now = [id, tab]; sheet = [];
        page.innerHTML = '<h2>' + s[1] + '</h2>'; page.scrollTop = 0;
        if (tabs.length > 1) { var g = el('div', 'tabs'); tabs.forEach(function (x, i) { g.append(btn(x === t ? 'on' : '', x[0], function () { go(id, i); })); }); page.append(g); }
        var p = el('div', 'sheet'); page.append(p); t[1](p, go); w.title((t[0] || s[1]) + ' — Settings'); menu();
      }
      q.addEventListener('input', menu); go('appearance', 0);
      return { go: function (a) { if (a) go(a[0], a[1] || 0); }, look: function () { sheet.forEach(function (f) { f(); }); } };
    };

    // ---- Store
    var SHOP = [['vlc', 'VLC', 'Plays almost any video or song', 'Music & Video'], ['gimp', 'GIMP', 'High-end image creation and editing', 'Graphics & Photos'], ['libreoffice', 'LibreOffice', 'Documents, spreadsheets, slides', 'Productivity'], ['krita', 'Krita', 'Digital painting, creative freedom', 'Graphics & Photos'], ['blender', 'Blender', 'Free and open 3D creation suite', 'Graphics & Photos'], ['studio', 'OBS Studio', 'Live stream and record videos', 'Music & Video'], ['inkscape', 'Inkscape', 'Vector graphics editor', 'Graphics & Photos'], ['desktop', 'Telegram', 'Fast messages on every device', 'Internet'], ['supertuxkart', 'SuperTuxKart', 'A 3D kart racing game', 'Games'], ['stellarium', 'Stellarium', 'The night sky, from your chair', 'Learning & Science'], ['codium', 'VSCodium', 'Code editor without telemetry', 'Developer Tools'], ['audacity', 'Audacity', 'Record and edit sound', 'Music & Video'], ['gcompris', 'GCompris', 'Games to learn, ages 2 to 10', 'Learning & Science'], ['thunderbird', 'Thunderbird', 'Mail, calendar and contacts', 'Internet']];
    var has = {}, busy = {};
    K.store = function (b) {
      var side = el('div', 'side s-side'), page = el('div', 's-page shop'), box = el('label', 'find', sy('search') + '<input type="text" placeholder="Search apps" aria-label="Search apps" autocomplete="off" spellcheck="false">'), q = box.querySelector('input'), list = el('div', 's-list'), at = 'Home';
      side.append(box, list); b.append(side, page);
      [['Home', 'p-home'], ['Installed', 'p-down'], 0, ['Productivity', 'pen'], ['Graphics & Photos', 'p-pic'], ['Music & Video', 'p-music'], ['Games', 'pad'], ['Internet', 'cloud'], ['Learning & Science', 'cap'], ['Developer Tools', 'tool']].forEach(function (x) { if (!x) { list.append(el('h6', '', 'Categories')); return; } var n = btn('navi', sy(x[1]) + '<span>' + x[0] + '</span>', function () { q.value = ''; at = x[0]; draw(); }); n.dataset.n = x[0]; list.append(n); });
      function draw() {
        var t = q.value.trim().toLowerCase();
        list.querySelectorAll('.navi').forEach(function (n) { n.classList.toggle('on', !t && n.dataset.n === at); });
        var show = SHOP.filter(function (a) { return t ? (a[1] + a[2] + a[3]).toLowerCase().indexOf(t) >= 0 : at === 'Home' || (at === 'Installed' ? has[a[0]] : a[3] === at); });
        page.innerHTML = '<h2>' + (t ? 'Results' : at) + '</h2>' + (at === 'Home' && !t ? '<p class="lead2">Apps from Flathub, Debian and SelvaraOS, all in one place.</p>' : '');
        if (at === 'Home' && !t) { var h = el('div', 'hero2', '<div><small>Picked by us</small><b>Krita</b><span>Paint, sketch, colour. Free, and good enough for a job.</span></div><img src="' + A + 'os/app/krita.webp" alt="">'); h.firstChild.append(get(SHOP[3])); page.append(h); }
        var g = el('div', 'goods'); show.forEach(function (a, i) { var x = el('div', 'good row', '<img src="' + A + 'os/app/' + a[0] + '.webp" alt=""><div><b>' + a[1] + '</b><span>' + a[2] + '</span><small>Flathub</small></div>'); x.style.animationDelay = i * 20 + 'ms'; x.append(get(a)); g.append(x); }); page.append(g);
        if (!show.length) g.append(el('p', 'empty', at === 'Installed' && !t ? 'Nothing installed from here yet. Go on, take one.' : 'No app with that name in this small demo.'));
      }
      function get(a) {
        var x = btn('b get', '', function () {
          if (has[a[0]]) { c.open('x-' + a[0]); return; } if (busy[a[0]]) return;
          busy[a[0]] = true; ring('Before installing ' + a[1]); c.install(a, function () { delete busy[a[0]]; has[a[0]] = true; c.changed('store'); }); face();
        });
        function face() { x.textContent = has[a[0]] ? 'Open' : busy[a[0]] ? 'Installing…' : 'Install'; x.classList.toggle('is-busy', !!busy[a[0]]); }
        face(); return x;
      }
      q.addEventListener('input', draw); draw();
      return { store: draw };
    };
    // An app from the Store: its window only says where the demo ends.
    K.stub = function (b, w) { var a = w.app; b.append(el('div', 'stub', '<img src="' + A + 'os/app/' + a[0] + '.webp" alt=""><h3>' + a[1] + '</h3><p>On the real SelvaraOS, ' + a[1] + ' opens here. A web page can only go so far.</p><a class="b go" href="download.html">Download SelvaraOS</a>')); return {}; };

    // ---- Calendar
    var DAY = 864e5, EV = [];
    function key(t) { return t.getFullYear() + '-' + t.getMonth() + '-' + t.getDate(); }
    [[-19, '9:30 AM', 'Dentist'], [-15, '6:00 PM', 'Yoga'], [-12, '7:30 PM', 'Cinema with Leo'], [-9, '9:00 AM', 'Renew library card'], [-6, '3:00 PM', 'Call with Sam'], [-4, '8:00 PM', 'Dinner at Marco\'s'], [-1, '5:30 PM', 'Pick up the cake'], [-1, '8:00 PM', 'Board games'], [0, '1:00 PM', 'Lunch with Sofia'], [1, '6:00 PM', 'Yoga'], [3, '9:30 AM', 'Pack for Lisbon'], [4, '7:45 AM', 'Flight to Lisbon'], [8, '11:00 AM', 'Flat viewing'], [13, '7:30 PM', 'Book club']].forEach(function (e) { var t = new Date(); t.setHours(12, 0, 0, 0); EV.push({ t: new Date(t.getTime() + e[0] * DAY), h: e[1], n: e[2] }); });
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    function days(y, m) { var a = new Date(y, m, 1, 12), out = []; a.setDate(1 - a.getDay()); for (var i = 0; i < 42; i++) out.push(new Date(a.getFullYear(), a.getMonth(), a.getDate() + i, 12)); return out; }
    K.calendar = function (b) {
      var now = new Date(), y = now.getFullYear(), m = now.getMonth(), top = el('div', 'k-top'), name = el('b', 'k-name'), grid = el('div', 'k-grid');
      function step(n) { var t = new Date(y, m + n, 1); y = t.getFullYear(); m = t.getMonth(); draw(); }
      top.append(btn('ib', sy('a-left'), function () { step(-1); }, 'Previous month'), btn('b flat', 'Today', function () { y = now.getFullYear(); m = now.getMonth(); draw(); }), btn('ib', sy('a-right'), function () { step(1); }, 'Next month'), name, el('span', 'sp'), btn('b', 'New Event', function () { y = now.getFullYear(); m = now.getMonth(); draw(); write(grid.querySelector('.today')); }));
      b.append(top, grid);
      function draw() {
        name.textContent = MONTHS[m] + ' ' + y; grid.innerHTML = '';
        ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (n) { grid.append(el('span', 'k-dn', n)); });
        days(y, m).forEach(function (t) {
          var x = el('div', 'k-day' + (t.getMonth() !== m ? ' off' : '') + (key(t) === key(now) ? ' today' : ''), '<i>' + t.getDate() + '</i>'); x.t = t;
          EV.filter(function (e) { return key(e.t) === key(t); }).forEach(function (e) { var v = btn('k-ev', '<small>' + e.h + '</small> ' + esc(e.n), function (ev) { ev.stopPropagation(); c.menu(ev, [['Delete “' + e.n + '”', function () { EV.splice(EV.indexOf(e), 1); draw(); c.changed('cal'); }]]); }); v.title = e.h + ' ' + e.n; x.append(v); });
          x.addEventListener('click', function () { write(x); }); grid.append(x);
        });
      }
      function write(x) {
        if (x.querySelector('input')) return;
        var i = el('input'), over = false; i.placeholder = 'New event'; i.setAttribute('aria-label', 'New event'); x.append(i); i.focus({ preventScroll: true });
        function end(ok) { if (over) return; over = true; var n = i.value.trim(); if (ok && n) { EV.push({ t: x.t, h: '10:00 AM', n: n }); c.changed('cal'); } draw(); }
        i.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') end(true); else if (ev.key === 'Escape') end(false); }); i.addEventListener('blur', function () { end(true); }); i.addEventListener('click', function (ev) { ev.stopPropagation(); });
      }
      draw(); return {};
    };
    // The calendar on the desktop shows the same days.
    var shownMonth = 0;
    function miniCalendar(e) {
      var now = new Date(), f = new Date(now.getFullYear(), now.getMonth() + shownMonth, 1), h = '<div class="m-top"><b>' + MONTHS[f.getMonth()] + ' ' + f.getFullYear() + '</b></div><div class="m-grid">' + 'SMTWTFS'.split('').map(function (x) { return '<small>' + x + '</small>'; }).join('');
      days(f.getFullYear(), f.getMonth()).forEach(function (t) { h += '<span class="' + (t.getMonth() !== f.getMonth() ? 'off' : key(t) === key(now) ? 'today' : '') + '">' + t.getDate() + '</span>'; });
      h += '</div><ul>'; var a = new Date(); a.setHours(0, 0, 0, 0);
      EV.filter(function (x) { return x.t >= a; }).sort(function (x, z) { return x.t - z.t; }).slice(0, 3).forEach(function (x) { var n = Math.round((x.t - a) / DAY - .5); h += '<li><b>' + esc(x.n) + '</b><span>' + (n < 1 ? 'Today' : n < 2 ? 'Tomorrow' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][x.t.getDay()]) + '</span><time>' + x.h + '</time></li>'; });
      e.innerHTML = h + '</ul>';
      [['a-left', -1, 'Previous month'], ['a-right', 1, 'Next month']].forEach(function (x) { e.firstChild.append(btn('ib', sy(x[0]), function () { shownMonth += x[1]; miniCalendar(e); }, x[2])); });
    }

    // ---- Mail
    var MAILS = [['Sofia', 'Photos from Lisbon', '10:42 AM', 'Finally sorted them!\n\nThe light on the last morning was unreal. All five are in the file below, take the one with the road for your desktop.\n\nSee you at lunch,\nSofia', 1], ['Library', 'Your card is ready', 'Yesterday', 'Hello Emma,\n\nyour new card is waiting at the front desk. We are open until seven.\n\nThe library'], ['Marco', 'Friday dinner', 'Monday', 'Eight at mine? I will do the sauce, you bring bread.\n\nM.']];
    K.mail = function (b, w) {
      var list = el('div', 'side m-list'), page = el('div', 'm-page'), on = 0, read = {};
      function draw() {
        list.innerHTML = ''; read[on] = 1;
        MAILS.forEach(function (x, i) { var y = btn('m-item' + (i === on ? ' on' : '') + (read[i] ? '' : ' new'), '<b>' + x[0] + '</b><time>' + x[2] + '</time><span>' + x[1] + '</span>', function () { on = i; draw(); }); list.append(y); });
        var x = MAILS[on]; w.title('Mail'); page.innerHTML = '<h2>' + x[1] + '</h2><p class="who"><span class="av">' + x[0][0] + '</span><b>' + x[0] + '</b> to Emma</p><div class="txt"></div>'; page.querySelector('.txt').textContent = x[3];
        if (x[4]) { var f = el('div', 'att', '<span class="doc">' + sy('zip') + '</span><div><b>Lisbon photos.zip</b><span>310 MB</span></div>'); f.append(btn('b', 'Download', function () { c.start('download'); })); page.append(f); }
        var r = el('div', 'reply', '<input type="text" placeholder="Reply to ' + x[0] + '" aria-label="Reply">'), i = r.firstChild; function send() { if (!i.value.trim()) return; i.value = ''; i.placeholder = 'Sent. Well, not really: this is a demo.'; } r.append(btn('b', 'Send', send)); i.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') send(); }); page.append(r);
      }
      b.append(list, page); draw(); return {};
    };

    // ---- LibreWolf
    K.web = function (b, w) {
      w.title('SelvaraOS — LibreWolf');
      var bar = el('div', 'w-bar', '<span class="w-tab">' + c.MARK + 'SelvaraOS</span><label class="w-url">' + sy('lock') + '<input type="text" value="selvaraos.org" aria-label="Address" spellcheck="false"></label>'), page = el('div', 'w-page'), i = bar.querySelector('input');
      page.innerHTML = c.MARK + '<h2>Where to?</h2><div class="w-tiles"></div><p>Pages open in a new tab of your own browser.</p>';
      [['features.html', 'Features', 'What it does'], ['screenshots.html', 'Screenshots', 'The real thing'], ['privacy.html', 'Privacy', 'What goes online'], ['documentation/index.html', 'Docs', 'How to do things'], ['news.html', 'News', 'What changed'], ['download.html', 'Download', 'Try it for real']].forEach(function (x) { var a = el('a', 'card2', '<b>' + x[1] + '</b><span>' + x[2] + '</span>'); a.href = x[0]; a.target = '_blank'; a.rel = 'noopener'; page.children[2].append(a); });
      i.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') { page.lastChild.textContent = 'This small copy has no internet. The real one opens any page.'; i.blur(); } });
      b.append(bar, page); return {};
    };

    // ---- Elisa, the music player
    K.music = function (b, w) {
      w.title('Elisa'); var hero = el('div', 'u-hero', '<img alt=""><div><h2></h2><p></p></div>'), list = el('div', 'u-list'), go = btn('b go', '', function () { var a = c.find('music'); if (!a) c.play(0); else { a.off = !a.off; c.tick(); } }); hero.lastChild.append(go);
      TRACKS.forEach(function (t, i) { list.append(btn('u-row', '<img src="' + A + 'wall/' + t[3] + '-m.webp" alt=""><div><b>' + t[0] + '</b><span>' + t[1] + '</span></div><em>' + t[4] + '</em><time>' + c.mmss(t[2]) + '</time>', function () { c.play(i); })); });
      b.append(hero, list); var was = -1;
      function draw() {
        var a = c.find('music'), n = a ? a.n : 0; go.innerHTML = sy(a && !a.off ? 'pause' : 'play') + (a && !a.off ? 'Pause' : 'Play');
        if (n !== was) { was = n; hero.firstChild.src = A + 'wall/' + TRACKS[n][3] + '-m.webp'; hero.querySelector('h2').textContent = TRACKS[n][0]; hero.querySelector('p').textContent = TRACKS[n][1]; }
        list.querySelectorAll('.u-row').forEach(function (r, i) { r.classList.toggle('on', !!a && i === n); });
      }
      draw(); return { music: draw };
    };

    // ---- Rings
    var RINGS = [{ n: 'Before the update to Beta 2', t: 'Today at 9:12 AM' }, { n: 'Before installing or removing apps', t: 'Yesterday at 4:39 PM' }, { n: 'Weekly ring', t: 'Last Sunday' }, { n: 'Before the update to Beta 1', t: 'Last week' }, { n: 'The day SelvaraOS was installed', t: 'Last month' }];
    function ring(name) { RINGS.unshift({ n: name, t: 'Today at ' + c.clock(new Date()), look: c.look() }); if (RINGS.length > 9) RINGS.splice(8, 1); c.changed('rings'); }
    K.rings = function (b) {
      var left = el('div', 'r-left'), card = el('div', 'r-card'), on = 0;
      b.append(left, card);
      function draw() {
        var n = RINGS.length, h = '';
        RINGS.forEach(function (r, i) {
          var R = 24 + (n - i) * (170 / n), p = '', a;
          for (a = 0; a < 360; a += 6) { var q = a * Math.PI / 180, z = R * (1 + .018 * Math.sin(q * 3 + i * .9) + .012 * Math.cos(q * 2 + i)); p += (a ? 'L' : 'M') + (200 + z * Math.cos(q)).toFixed(1) + ' ' + (200 + z * Math.sin(q)).toFixed(1); }
          h += '<path data-i="' + i + '" class="' + (i === on ? 'on' : '') + '" d="' + p + 'Z"/>';
        });
        left.innerHTML = '<h2>Rings</h2><p class="lead2">' + n + ' rings of the system, the newest outside</p><svg viewBox="0 0 400 400" aria-hidden="true">' + h + '<circle cx="200" cy="200" r="9"/></svg>';
        left.querySelectorAll('path').forEach(function (p) { p.addEventListener('click', function () { on = Number(p.dataset.i); draw(); }); });
        var r = RINGS[on]; card.innerHTML = '<h3>' + esc(r.n) + '</h3><p>' + r.t + '</p>';
        var nav = el('div', 'r-nav'); nav.append(btn('b', 'Newer', function () { on = Math.max(0, on - 1); draw(); }), btn('b', 'Older', function () { on = Math.min(n - 1, on + 1); draw(); })); card.append(nav);
        card.append(el('p', 'say2', 'Your files stay as they are. The system, its settings and its apps go back to that moment.'));
        card.append(btn('b go', 'Go Back to This Ring', function () { c.back(r.look, r.n); }), btn('b', 'New Ring', function () { ring('My ring'); on = 0; draw(); }));
      }
      draw(); return { rings: function () { on = Math.min(on, RINGS.length - 1); draw(); } };
    };

    return { kit: K, home: home, bin: bin, put: put, node: node, walk: walk, openNode: openNode, tracks: TRACKS, accents: ACCENTS, shop: SHOP, ring: ring, mini: miniCalendar, installed: has,
      pages: S.reduce(function (a, s) { s[3].forEach(function (t, i) { a.push([t[0] || s[1], s[0], i, s[2]]); }); return a; }, []) };
  };
})();
