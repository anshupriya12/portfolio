/* figures.js — small instrument figures. Each canvas only animates while visible. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  function hash(n) { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }
  function gauss(i) { return Math.sqrt(-2 * Math.log(hash(i * 2 + 1) + 1e-9)) * Math.cos(6.2831853 * hash(i * 2 + 2)); }

  function setup(canvas, init, draw) {
    var ctx = canvas.getContext('2d'), W = 0, H = 0, dpr = 1, st = {}, col = {}, visible = false, raf = 0, last = 0, t0 = performance.now();
    function colors() {
      var cs = getComputedStyle(canvas);
      col.ink = cs.getPropertyValue('--ink').trim(); col.sig = cs.getPropertyValue('--signal').trim();
      col.paper = cs.getPropertyValue('--paper-2').trim(); col.mute = cs.getPropertyValue('--ink-2').trim();
      col.rule = cs.getPropertyValue('--rule').trim(); col.verdi = cs.getPropertyValue('--verdi').trim();
      col.onSig = cs.getPropertyValue('--on-signal').trim() || '#FFFFFF';
    }
    function resize() {
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.5 : 2);
      W = Math.round(r.width); H = Math.round(r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      colors(); init && init(st, W, H);
      frame(performance.now());
    }
    function frame(now) { ctx.clearRect(0, 0, W, H); draw(ctx, W, H, reduce ? 6.5 : (now - t0) / 1000, col, st); }
    function tick(now) { raf = 0; if (!visible) return; raf = requestAnimationFrame(tick); if (now - last < 33) return; last = now; frame(now); }
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible && !reduce && !raf && !document.hidden) raf = requestAnimationFrame(tick);
    }, { threshold: 0.05 }).observe(canvas);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && visible && !reduce && !raf) raf = requestAnimationFrame(tick); });
    var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });
    resize();
  }

  /* ---- Fig 2.1 · embedding-space retrieval (Drip.AI) ---- */
  function embed(canvas) {
    var N = 7, PER = 17, centres = [[.16, .30], [.34, .72], [.5, .28], [.62, .66], [.8, .3], [.88, .74], [.46, .5]];
    setup(canvas, function (s) {
      s.p = [];
      for (var c = 0; c < N; c++) for (var i = 0; i < PER; i++) {
        var k = c * 40 + i;
        s.p.push([centres[c][0] + gauss(k) * .045, centres[c][1] + gauss(k + 1000) * .06]);
      }
    }, function (ctx, W, H, t, col, s) {
      var padX = W * .06, padY = H * .1, w = W - padX * 2, h = H - padY * 2;
      function X(u) { return padX + u * w; } function Y(v) { return padY + v * h; }
      ctx.lineWidth = 1; ctx.strokeStyle = col.rule; ctx.globalAlpha = .5;
      ctx.beginPath(); for (var g = 1; g < 8; g++) { ctx.moveTo(X(g / 8), padY); ctx.lineTo(X(g / 8), padY + h); } for (g = 1; g < 5; g++) { ctx.moveTo(padX, Y(g / 5)); ctx.lineTo(padX + w, Y(g / 5)); } ctx.stroke();
      ctx.globalAlpha = 1;
      var q = [.5 + .38 * Math.sin(t * .33 + .6), .5 + .3 * Math.sin(t * .5 + 1.3)], qx = X(q[0]), qy = Y(q[1]);
      var d = s.p.map(function (p, i) { var dx = (p[0] - q[0]) * w, dy = (p[1] - q[1]) * h; return [dx * dx + dy * dy, i]; }).sort(function (a, b) { return a[0] - b[0]; });
      var near = d.slice(0, 5), rad = Math.sqrt(near[4][0]);
      var isNear = {}; near.forEach(function (n) { isNear[n[1]] = 1; });
      ctx.fillStyle = col.ink;
      s.p.forEach(function (p, i) { if (isNear[i]) return; ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 2.6, 0, 6.2832); ctx.fill(); });
      ctx.globalAlpha = 1;
      // search radius
      ctx.strokeStyle = col.sig; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.globalAlpha = .7;
      ctx.beginPath(); ctx.arc(qx, qy, rad + 8, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      // neighbours
      near.forEach(function (n) {
        var p = s.p[n[1]], x = X(p[0]), y = Y(p[1]);
        ctx.strokeStyle = col.sig; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = col.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.2832); ctx.fill(); ctx.stroke();
      });
      // query
      var pr = (t * 1.2) % 1;
      ctx.strokeStyle = col.sig; ctx.globalAlpha = 1 - pr; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(qx, qy, 8 + pr * 22, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = col.sig; ctx.beginPath(); ctx.arc(qx, qy, 6.5, 0, 6.2832); ctx.fill();
      ctx.font = '500 10px "Geist Mono",monospace'; ctx.fillStyle = col.mute; ctx.textBaseline = 'alphabetic';
      ctx.fillText('QUERY', Math.min(qx + 12, W - 60), qy - 12);
      ctx.textAlign = 'right'; ctx.fillText('TOP-5 NEIGHBOURS', W - padX, H - 10); ctx.textAlign = 'left';
    });
  }

  /* ---- Fig 3.1 · sensor stream → class (Hypertangent) ---- */
  function signal(canvas) {
    var HZ = 20, PXS = 7, SEG = 3.2;                          // 20 Hz samples, 7 px per sample
    var REG = [[.35, .7, .8], [.9, 1.6, .5], [.6, 2.6, 1.1], [1.2, 1.0, .35], [.8, 3.4, .9]]; // amp, freq, jitter
    function val(tr, tau) {
      var idx = Math.floor(tau * HZ), sec = Math.floor(tau / SEG), r = REG[((sec % 5) + 5) % 5], ph = idx / HZ;
      var n = (hash(idx * 3 + tr) - .5) * r[2];
      if (tr === 0) return Math.sin(ph * r[1] * 6.2832) * r[0] + n * .5 + Math.sin(ph * r[1] * 2.1 * 6.2832) * r[0] * .35;
      if (tr === 1) return Math.sin(ph * .8 + sec) * .55 + Math.sin(ph * r[1] * .9) * r[0] * .3 + n * .2;
      return (Math.sin(ph * .22 + sec * 1.7) * .6) + (sec % 5) * .08 + n * .05;
    }
    setup(canvas, null, function (ctx, W, H, t, col) {
      var rows = 3, top = 44, bot = 18, rh = (H - top - bot) / rows, names = ['IMU', 'MAG', 'BARO'];
      var tNow = t + 2 * SEG, w = W - 56, wx = W - 56 - 20 * PXS - 8;
      ctx.font = '500 10px "Geist Mono",monospace'; ctx.textBaseline = 'alphabetic';
      // window
      ctx.fillStyle = col.sig; ctx.globalAlpha = .12; ctx.fillRect(wx, top - 6, 20 * PXS, H - top - bot + 12); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.sig; ctx.lineWidth = 1; ctx.strokeRect(wx + .5, top - 6 + .5, 20 * PXS, H - top - bot + 12);
      var mid = tNow - (W - 56 - (wx + 10 * PXS)) / (PXS * HZ), cls = ((Math.floor(mid / SEG) % 5) + 5) % 5 + 1;
      for (var r = 0; r < rows; r++) {
        var cy = top + rh * (r + .5);
        ctx.strokeStyle = col.rule; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(48, cy); ctx.lineTo(W - 8, cy); ctx.stroke();
        ctx.fillStyle = col.mute; ctx.fillText(names[r], 8, cy + 3);
        ctx.strokeStyle = r === 0 ? col.sig : col.ink; ctx.lineWidth = r === 0 ? 1.8 : 1.3; ctx.beginPath();
        var first = true;
        for (var x = 48; x <= W - 8; x += PXS) {
          var tau = tNow - (W - 56 - (x - 48)) / (PXS * HZ), v = val(r, tau);
          var y = cy - v * rh * .34; if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = col.mute; ctx.fillText('20 Hz', W - 52, 30);
      // class read-out
      ctx.fillStyle = col.ink; ctx.fillText('WINDOW', wx, H - 5);
      ctx.fillStyle = col.sig; ctx.fillRect(wx, 8, 108, 20);
      ctx.fillStyle = col.onSig; ctx.fillText('ACTIVITY ' + cls + ' / 5', wx + 8, 22);
    });
  }

  /* ---- Fig 3.2 · SAR + optical fusion → land cover (NIT Patna) ---- */
  function sar(canvas) {
    var PAL = ['#4169E1', '#B8C4D9', '#252A30', '#8FA3E8', '#DAD6CE', '#666B70', '#2F4AA8', '#CBD5EA', '#A9B0B8']; // cobalt / mist / ink / stone family
    setup(canvas, function (s, W, H) {
      s.cs = Math.max(8, Math.round(W / 56)); s.cols = Math.ceil(W / s.cs); s.rows = Math.ceil(H / s.cs); s.cls = [];
      for (var j = 0; j < s.rows; j++) for (var i = 0; i < s.cols; i++) {
        var u = i / s.cols * 6.2, v = j / s.rows * 4.4;
        var f = Math.sin(u * 1.3 + Math.sin(v * 1.1) * 1.7) + Math.sin(v * 1.9 + u * .7) * .8 + Math.sin(u * 2.6 - v * 1.2) * .45;
        s.cls.push(Math.max(0, Math.min(8, Math.floor((f / 2.25 * .5 + .5) * 9))));
      }
    }, function (ctx, W, H, t, col, s) {
      var cyc = 7, p = (t % cyc) / cyc, ease = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, sx = (p < .88 ? ease / .88 : 1) * W;
      var fr = Math.floor(t * 8);
      for (var j = 0; j < s.rows; j++) for (var i = 0; i < s.cols; i++) {
        var x = i * s.cs, y = j * s.cs, c = s.cls[j * s.cols + i];
        if (x + s.cs <= sx) { ctx.globalAlpha = .92; ctx.fillStyle = PAL[c]; }
        else {
          var n = hash(i * 977 + j * 131 + fr * 7); ctx.globalAlpha = 1;
          ctx.fillStyle = col.ink; ctx.globalAlpha = 0.06 + n * 0.32 + c * 0.012;
        }
        ctx.fillRect(x, y, s.cs - 1, s.cs - 1);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = col.sig; ctx.fillRect(sx - 1, 0, 2, H);
      ctx.font = '500 10px "Geist Mono",monospace'; ctx.textBaseline = 'alphabetic';
      for (var k = 0; k < 9; k++) { ctx.fillStyle = PAL[k]; ctx.fillRect(W - 14 - (8 - k) * 12, H - 18, 9, 9); }
      ctx.fillStyle = col.ink; ctx.fillText('9 CLASSES', W - 14 - 8 * 12 - 74, H - 10);
    });
  }

  /* ---- Heart: schematic dense network (SVG built here to avoid 90 hand-written lines) ---- */
  function heart(svg) {
    var ins = 11, h1 = 6, h2 = 5, X = [28, 96, 148, 208];
    function ys(n) { var a = [], pad = 18, step = (180 - pad * 2) / (n - 1 || 1); for (var i = 0; i < n; i++) a.push(n === 1 ? 90 : pad + i * step); return a; }
    var L = [ys(ins), ys(h1), ys(h2), ys(1)], out = '';
    for (var l = 0; l < 3; l++) for (var a = 0; a < L[l].length; a++) for (var b = 0; b < L[l + 1].length; b++)
      out += '<line class="ln" opacity=".16" x1="' + X[l] + '" y1="' + L[l][a] + '" x2="' + X[l + 1] + '" y2="' + L[l + 1][b] + '"/>';
    for (l = 0; l < 4; l++) for (a = 0; a < L[l].length; a++)
      out += '<circle class="' + (l === 3 ? 'fs' : 'fl') + ' glow" style="--k:' + (a + l * 3) + '" cx="' + X[l] + '" cy="' + L[l][a] + '" r="' + (l === 3 ? 6 : 3.4) + '"/>';
    out += '<text x="8" y="10">11 indicators</text><text x="120" y="176">dense layers</text><text x="170" y="64">output</text>';
    svg.innerHTML = out;
  }

  // roster
  document.querySelectorAll('canvas[data-fig]').forEach(function (c) {
    var f = c.getAttribute('data-fig'); if (f === 'embed') embed(c); else if (f === 'signal') signal(c); else if (f === 'sar') sar(c);
  });
  var hn = document.getElementById('heartNet'); if (hn) heart(hn);
  if (reduce) document.querySelectorAll('.pulse-dot').forEach(function (d) { d.style.display = 'none'; });
})();
