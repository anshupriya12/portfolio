/* field.js — "Fig. 0": a kernel classifier whose decision boundary is drawn live as a contour map.
   Samples of two classes sit on a "two moons" dataset. The field f(x) = Σ yᵢ·k(|x−xᵢ|) / Σ k(|x−xᵢ|)
   is contoured with marching squares; the 0-level is the decision boundary. The kernel width is annealed from
   under-fit to fit on load ("training"); the pointer is a virtual sample, and clicks add real ones. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // contour edge table: segments as pairs of cell edges (0 top, 1 right, 2 bottom, 3 left)
  var SEG = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[0, 3], [2, 1]], [[0, 2]], [[0, 3]],
    [[0, 3]], [[0, 2]], [[0, 1], [2, 3]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], []];

  function rnd(seed) { // small deterministic PRNG so the artwork is the same on every load
    var s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2831853 * r()); }

  function create(canvas, o) {
    o = o || {};
    var ctx = canvas.getContext('2d');
    var dpr = 1, W = 0, H = 0, S = 1, cell = 14, cols = 0, rows = 0, vals = null;
    var running = false, visible = true, paused = false, raf = 0, t0 = performance.now(), last = 0;
    var anneal = reduce ? 1 : 0;       // 0 → 1 over ~3.2 s
    var ptr = { x: 0, y: 0, on: false, w: 0 };
    var brush = 1;                      // +1 signal (class B ring) or −1 ink (class A dot)
    var base = [], added = [];
    var col = {};

    function readColors() {
      var cs = getComputedStyle(canvas);
      col.ink = cs.getPropertyValue('--ink').trim() || '#16150F';
      col.sig = cs.getPropertyValue('--signal').trim() || '#E2391B';
      col.paper = cs.getPropertyValue('--paper').trim() || '#ECE7DB';
    }

    function seedPoints() {
      var r = rnd(o.seed || 11), n = o.n || 38; base = [];
      for (var i = 0; i < n; i++) {
        var a = Math.PI * (i / (n - 1)), nz = 0.13;
        base.push({ u: Math.cos(a) + gauss(r) * nz - 0.5, v: Math.sin(a) + gauss(r) * nz - 0.25, c: -1, ph: r() * 6.28, sp: 0.15 + r() * 0.25 });
        base.push({ u: 1 - Math.cos(a) + gauss(r) * nz - 0.5, v: 0.5 - Math.sin(a) + gauss(r) * nz - 0.25, c: 1, ph: r() * 6.28, sp: 0.15 + r() * 0.25 });
      }
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var cap = (window.innerWidth < 720) ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, cap);
      W = Math.max(1, Math.round(rect.width)); H = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var portrait = H > W * 1.1;
      S = portrait ? Math.min(H / 2.9, W / 1.9) : Math.min(W / 3.2, H / 2.1);
      cell = W < 720 ? 18 : (W > 1600 ? 16 : 14);
      cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2;
      vals = new Float32Array(cols * rows);
      o._portrait = portrait;
      readColors();
      draw(performance.now());
    }

    // world → pixel. The dataset is centred, optionally offset so the type has room.
    function px(p, t) {
      var u = p.u, v = p.v;
      if (!reduce) { u += Math.sin(t * p.sp + p.ph) * 0.035; v += Math.cos(t * p.sp * 0.9 + p.ph) * 0.035; }
      var x, y;
      if (o._portrait) { x = W * 0.5 + v * S; y = H * (o.cy || 0.5) + u * S; }
      else { x = W * (o.cx || 0.5) + u * S * (o.sx || 1.15); y = H * (o.cy || 0.5) + v * S * 1.05; }
      return [x, y];
    }

    var P = []; // projected working set {x,y,c,w}
    function project(t) {
      P.length = 0;
      var i, q;
      for (i = 0; i < base.length; i++) { q = px(base[i], t); P.push({ x: q[0], y: q[1], c: base[i].c, w: 1, base: true }); }
      for (i = 0; i < added.length; i++) { P.push({ x: added[i].x, y: added[i].y, c: added[i].c, w: 1.4, base: false, born: added[i].born }); }
      if (ptr.on && ptr.w > 0.01) P.push({ x: ptr.x, y: ptr.y, c: brush, w: 1.8 * ptr.w, ghost: true });
    }

    function field(t) {
      // kernel width: under-fit (wide) → fit (narrow) as training anneals
      var e = anneal < 1 ? 1 - Math.pow(1 - anneal, 3) : 1;
      var sig = S * (1.15 - 0.73 * e), inv = 1 / (sig * sig), n = P.length, k = 0;
      for (var j = 0; j < rows; j++) {
        var y = (j - 1) * cell;
        for (var i = 0; i < cols; i++) {
          var x = (i - 1) * cell, a = 0, b = 1e-6;
          for (var m = 0; m < n; m++) {
            var p = P[m], dx = x - p.x, dy = y - p.y, d = 1 + (dx * dx + dy * dy) * inv, w = p.w / (d * d * d);
            a += p.c * w; b += w;
          }
          vals[k++] = a / b;
        }
      }
    }

    var LEVELS = [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8];
    function contour(level, path) {
      var half = cell, ox = -cell, oy = -cell;
      for (var j = 0; j < rows - 1; j++) {
        for (var i = 0; i < cols - 1; i++) {
          var a = vals[j * cols + i], b = vals[j * cols + i + 1], c = vals[(j + 1) * cols + i + 1], d = vals[(j + 1) * cols + i];
          var idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          var segs = SEG[idx], x0 = ox + i * cell, y0 = oy + j * cell;
          for (var s = 0; s < segs.length; s++) {
            edge(segs[s][0], x0, y0, a, b, c, d, level, _a); edge(segs[s][1], x0, y0, a, b, c, d, level, _b);
            path.moveTo(_a[0], _a[1]); path.lineTo(_b[0], _b[1]);
          }
        }
      }
    }
    var _a = [0, 0], _b = [0, 0];
    function edge(k, x0, y0, a, b, c, d, L, _e) {
      var t;
      if (k === 0) { t = (L - a) / (b - a); _e[0] = x0 + t * cell; _e[1] = y0; }
      else if (k === 1) { t = (L - b) / (c - b); _e[0] = x0 + cell; _e[1] = y0 + t * cell; }
      else if (k === 2) { t = (L - d) / (c - d); _e[0] = x0 + t * cell; _e[1] = y0 + cell; }
      else { t = (L - a) / (d - a); _e[0] = x0; _e[1] = y0 + t * cell; }
    }

    function draw(now) {
      var t = (now - t0) / 1000;
      project(t); field(t);
      ctx.clearRect(0, 0, W, H);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // iso-lines, class-tinted
      var i, p;
      for (i = 0; i < LEVELS.length; i++) {
        var L = LEVELS[i]; if (L === 0) continue;
        p = new Path2D(); contour(L, p);
        ctx.globalAlpha = 0.16 + 0.22 * (1 - Math.abs(L));
        ctx.lineWidth = 1; ctx.strokeStyle = L > 0 ? col.sig : col.ink; ctx.stroke(p);
      }
      // the decision boundary
      p = new Path2D(); contour(0, p);
      ctx.globalAlpha = 1; ctx.lineWidth = 2.25; ctx.strokeStyle = col.sig; ctx.stroke(p);
      // samples
      for (i = 0; i < P.length; i++) {
        var q = P[i];
        if (q.ghost) {
          ctx.globalAlpha = 0.9 * ptr.w; ctx.lineWidth = 1; ctx.strokeStyle = q.c > 0 ? col.sig : col.ink;
          ctx.beginPath(); ctx.arc(q.x, q.y, 11, 0, 6.2832); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(q.x - 17, q.y); ctx.lineTo(q.x - 7, q.y); ctx.moveTo(q.x + 7, q.y); ctx.lineTo(q.x + 17, q.y);
          ctx.moveTo(q.x, q.y - 17); ctx.lineTo(q.x, q.y - 7); ctx.moveTo(q.x, q.y + 7); ctx.lineTo(q.x, q.y + 17); ctx.stroke();
          continue;
        }
        var grow = q.born ? Math.min(1, (now - q.born) / 500) : 1;
        ctx.globalAlpha = 1;
        if (q.c < 0) { ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(q.x, q.y, (q.base ? 3 : 4.5) * grow, 0, 6.2832); ctx.fill(); }
        else { ctx.fillStyle = col.paper; ctx.strokeStyle = col.sig; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, (q.base ? 4 : 5.5) * grow, 0, 6.2832); ctx.fill(); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      raf = 0;
      if (!running) return;
      raf = requestAnimationFrame(tick);
      if (now - last < 32) return; // ~30 fps is plenty for a slow field and halves the cost
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (anneal < 1) anneal = Math.min(1, anneal + dt / 3.2);
      var target = ptr.on ? 1 : 0; ptr.w += (target - ptr.w) * Math.min(1, dt * 8);
      draw(now);
    }
    function start() { if (running || reduce || paused || !visible || document.hidden) return; running = true; last = 0; raf = requestAnimationFrame(tick); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    function sync() { if (visible && !paused && !document.hidden) start(); else stop(); }

    // pointer
    var host = o.host || canvas;
    function setPtr(e) { var r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true; if (reduce || paused) draw(performance.now()); }
    if (!o.passive) {
      host.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; setPtr(e); });
      host.addEventListener('pointerleave', function () { ptr.on = false; if (reduce || paused) { ptr.w = 0; draw(performance.now()); } });
      host.addEventListener('pointerdown', function (e) {
        if (e.target.closest && e.target.closest('a,button')) return;
        setPtr(e);
        added.push({ x: ptr.x, y: ptr.y, c: brush, born: performance.now() });
        if (added.length > 36) added.shift();
        if (e.pointerType === 'touch') { ptr.on = false; ptr.w = 0; }
        if (reduce || paused) draw(performance.now());
      });
    }

    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; sync(); }, { threshold: 0 });
    io.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });

    seedPoints(); resize(); sync();

    return {
      setBrush: function (b) { brush = b; },
      getBrush: function () { return brush; },
      reset: function () { added.length = 0; anneal = reduce ? 1 : 0; if (reduce || paused) draw(performance.now()); },
      setPaused: function (v) { paused = v; sync(); if (v) draw(performance.now()); },
      recolor: function () { readColors(); draw(performance.now()); }
    };
  }

  window.Field = { create: create };
})();
