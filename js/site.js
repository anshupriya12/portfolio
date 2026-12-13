/* site.js — navigation, reveals, counters, filters, hero controls. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- header: solid state, dark-section state, progress, active link ---------- */
  var bar = $('#bar'), progress = $('#progress'), links = $$('#nav a'), inv = $$('.inverse'), secs = links.map(function (a) { return $(a.getAttribute('href')); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    bar.classList.toggle('is-solid', y > 40);
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    var mid = 32, dark = false;
    inv.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) dark = true; });
    bar.classList.toggle('on-dark', dark);
    var cur = -1, probe = window.innerHeight * 0.35;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= probe) cur = i; });
    links.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll); onScroll();

  /* ---------- mobile menu ---------- */
  var btn = $('#menuBtn'), nav = $('#nav');
  function setMenu(open) {
    btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('open', open); bar.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
  links.forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });
  window.matchMedia('(min-width: 861px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* ---------- reveals ---------- */
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.rv, .sec-head, .contact h2').forEach(function (el) { io.observe(el); });

  /* ---------- count-up ---------- */
  function fmt(v, dec, sep) { var s = v.toFixed(dec || 0); return sep ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s; }
  var cio = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      var el = e.target, to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, sep = !!el.dataset.sep;
      if (reduce) { el.textContent = fmt(to, dec, sep); return; }
      var t0 = performance.now(), d = 1500;
      (function step(now) { var p = Math.min(1, (now - t0) / d), k = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * k, dec, sep); if (p < 1) requestAnimationFrame(step); })(t0);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(function (el) { cio.observe(el); });

  /* ---------- hero roller ---------- */
  var roller = $('#roller');
  if (roller) {
    var track = roller.firstElementChild, items = $$('span', track).filter(function (s) { return s.parentNode === track; }), i = 0;
    function fit() { roller.style.width = items[i].getBoundingClientRect().width + 'px'; }
    roller.style.transition = 'width .8s cubic-bezier(.2,.7,.1,1)';
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    if (!reduce) setInterval(function () { i = (i + 1) % items.length; track.style.transform = 'translateY(' + (-i * 1.2) + 'em)'; fit(); }, 2600);
  }

  /* ---------- hero artwork controls ---------- */
  var hero = window.Field && $('#field') ? Field.create($('#field'), { seed: 11, cx: 0.64, cy: 0.5, host: $('#top') }) : null;
  if (hero) {
    var brush = $('#brush'), bl = $('#brushLbl'), bd = $('#brushDot');
    brush.addEventListener('click', function () {
      var b = hero.getBrush() === 1 ? -1 : 1; hero.setBrush(b);
      bd.className = b === 1 ? 'dot ring' : 'dot'; bl.textContent = b === 1 ? 'Brush · Class B' : 'Brush · Class A';
      brush.setAttribute('aria-label', 'Brush class: ' + (b === 1 ? 'ring' : 'ink'));
    });
    bd.className = 'dot ring'; bl.textContent = 'Brush · Class B'; hero.setBrush(1);
    $('#fieldReset').addEventListener('click', function () { hero.reset(); });
    var pz = $('#fieldPause');
    if (reduce) { pz.setAttribute('aria-pressed', 'true'); pz.textContent = 'Paused'; hero.setPaused(true); }
    pz.addEventListener('click', function () { var on = pz.getAttribute('aria-pressed') !== 'true'; pz.setAttribute('aria-pressed', on); pz.textContent = on ? 'Paused' : 'Pause'; hero.setPaused(on); });
  }
  var c2 = $('#field2');
  if (window.Field && c2) Field.create(c2, { seed: 5, n: 30, cx: 0.74, cy: 0.42, sx: 1.0, host: $('#contact') });

  /* ---------- portrait plate: contour rings ---------- */
  var pc = $('#plateContours');
  if (pc) {
    var d = '';
    for (var k = 0; k < 10; k++) {
      var r0 = 168 + k * 17, pts = [];
      for (var s = 0; s <= 72; s++) {
        var a = s / 72 * 6.2832, r = r0 * (1 + 0.07 * Math.sin(3 * a + k * 0.6) + 0.045 * Math.sin(5 * a - k * 0.9));
        pts.push((200 + r * Math.cos(a)).toFixed(1) + ' ' + (200 + r * Math.sin(a)).toFixed(1));
      }
      d += '<path vector-effect="non-scaling-stroke" d="M' + pts.join('L') + 'Z" opacity="' + (0.9 - k * 0.07).toFixed(2) + '"/>';
    }
    pc.innerHTML = d;
  }

  var hint = $('#heroHint');
  if (hint && window.matchMedia('(pointer: coarse)').matches) hint.textContent = 'Tap to add a sample';

  /* ---------- expertise filters ---------- */
  var chips = $$('.fchip'), rows = $('#stackRows'), cur = null;
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.dataset.f; cur = cur === f ? null : f;
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.f === cur ? 'true' : 'false'); });
      rows.classList.toggle('is-filtering', !!cur);
      $$('li[data-u]', rows).forEach(function (li) { li.classList.toggle('hit', !!cur && li.dataset.u.split(' ').indexOf(cur) > -1); });
    });
  });

  /* ---------- copy email ---------- */
  var cp = $('#copyMail'), addr = $('#mailAddr');
  if (cp) cp.addEventListener('click', function () {
    var text = addr.textContent.trim();
    function done(ok) { cp.textContent = ok ? 'Copied ✓' : 'Press Ctrl+C'; cp.dataset.state = ok ? 'done' : 'idle'; setTimeout(function () { cp.textContent = 'Copy address'; cp.dataset.state = 'idle'; }, 2200); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else { var r = document.createRange(); r.selectNodeContents(addr); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); try { done(document.execCommand('copy')); } catch (e) { done(false); } }
  });
})();
