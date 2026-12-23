/* Progressive enhancement only: the site works without this file. */
(function () {
  var d = document;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = d.querySelectorAll('.rise');
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(function (e) { e.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.05 });
    els.forEach(function (e) { io.observe(e); });
  }
  // Close the phone menu when a link is chosen.
  d.querySelectorAll('.mnav a').forEach(function (a) { a.addEventListener('click', function () { a.closest('details').open = false; }); });
  d.addEventListener('pointerdown', function (e) { d.querySelectorAll('.mnav[open]').forEach(function (m) { if (!m.contains(e.target)) m.open = false; }); });
  // Gallery filter
  var chips = d.querySelectorAll('.chip');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.getAttribute('data-filter');
      chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
      d.querySelectorAll('.gitem').forEach(function (g) { g.hidden = !(f === 'all' || g.getAttribute('data-group') === f); });
    });
  });
  // Lightbox
  var links = d.querySelectorAll('a[data-full]');
  if (links.length && d.createElement('dialog').showModal) {
    var dlg = d.createElement('dialog');
    dlg.className = 'lb';
    dlg.innerHTML = '<button type="button">Close</button><img alt=""><p></p>';
    d.body.appendChild(dlg);
    var img = dlg.querySelector('img'), cap = dlg.querySelector('p');
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var im = a.querySelector('img');
        // The picture before this one would stay in sight until the new one
        // has arrived: empty the frame first, and show the small picture of
        // the page meanwhile.
        img.removeAttribute('src');
        img.alt = im ? im.alt : '';
        dlg.style.setProperty('--wait', im && im.currentSrc ? 'url("' + im.currentSrc + '")' : 'none');
        dlg.classList.add('is-loading');
        img.src = a.getAttribute('href');
        var fc = a.parentNode.querySelector('figcaption'); cap.textContent = fc ? fc.textContent : '';
        dlg.showModal();
        // On a phone the picture is wider than the screen: start in the middle.
        var centre = function () { dlg.scrollLeft = (dlg.scrollWidth - dlg.clientWidth) / 2; };
        var ready = function () { dlg.classList.remove('is-loading'); centre(); };
        img.onload = img.onerror = ready;
        if (img.complete && img.naturalWidth) ready();
      });
    });
    dlg.addEventListener('click', function (e) { if (e.target !== img) dlg.close(); });
  }
  // Send the page from the phone to the computer
  d.querySelectorAll('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      var link = 'https://selvaraos.org/download.html';
      if (navigator.share) navigator.share({ title: 'Download SelvaraOS', url: link }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { b.textContent = 'Link copied'; });
    });
  });
  // Copy buttons
  d.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = d.querySelector(b.getAttribute('data-copy'));
      if (t && navigator.clipboard) navigator.clipboard.writeText(t.textContent.trim()).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1600); });
    });
  });
})();
