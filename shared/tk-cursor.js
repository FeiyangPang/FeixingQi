"use strict";
/* ==========================================================================
   TK v2 · shared/tk-cursor.js — Risograph Halftone Ink-Dot Trail & Stamp VFX
   Pointer-reactive overprint halftone trail (cobalt + coral + chartreuse dots),
   damped spring printer-registration crosshair reticle on fine pointers, and
   tactile overprint ink-ring + registration tick burst on click/tap.
   Zero interference with controls, zero layout impact, respects reduced motion.
   ========================================================================== */
(function () {
  if (window.__TK_CURSOR_MOUNTED__) return;
  window.__TK_CURSOR_MOUNTED__ = true;

  var mqReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (mqReduce && mqReduce.matches) return;

  var isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var INK_COBALT = [25, 60, 214];
  var INK_CORAL  = [242, 76, 61];
  var INK_LIME   = [200, 232, 50];
  var INK_BLACK  = [21, 22, 28];

  var canvas = document.createElement("canvas");
  canvas.id = "tk-cursor-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;mix-blend-mode:multiply;";

  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var dpr = 1, W = 0, H = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function mount() {
    if (!document.body) return;
    document.body.appendChild(canvas);
    resize();
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });
  window.addEventListener("resize", resize, { passive: true });

  var trail = [];
  var droplets = [];
  var rings = [];

  var mx = -999, my = -999;
  var rx = -999, ry = -999, rvx = 0, rvy = 0;
  var hoverInteractive = false;
  var pointerInside = false;
  var lastEmitX = -999, lastEmitY = -999;
  var rafId = 0;

  var INTERACTIVE_SEL = "a, button, input, select, [role='button'], .stamp-card, .tile, .cell, .board-cell";

  function rgba(rgb, a) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
  }

  function kick() {
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function addTrailPoint(x, y) {
    var now = performance.now();
    trail.push({ x: x, y: y, t: now });
    if (trail.length > 20) trail.shift();

    var dx = x - lastEmitX, dy = y - lastEmitY;
    if (dx * dx + dy * dy > 160) {
      lastEmitX = x; lastEmitY = y;
      var col = Math.random() < 0.56 ? INK_COBALT : INK_CORAL;
      droplets.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 1.6 + Math.random() * 2.1,
        life: 0,
        maxLife: 340 + Math.random() * 220,
        rgb: col
      });
    }
    kick();
  }

  function emitBurst(x, y) {
    rings.push({ x: x, y: y, life: 0, maxLife: 420, rgb: INK_CORAL, maxR: 34, offset: 0 });
    rings.push({ x: x + 2.5, y: y - 2, life: 0, maxLife: 480, rgb: INK_COBALT, maxR: 24, offset: 40 });
    var palette = [INK_COBALT, INK_CORAL, INK_LIME, INK_BLACK];
    for (var i = 0; i < 10; i++) {
      var ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.35;
      var spd = 1.6 + Math.random() * 2.4;
      droplets.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.0 + Math.random() * 2.4,
        life: 0,
        maxLife: 380 + Math.random() * 180,
        rgb: palette[i % palette.length]
      });
    }
    kick();
  }

  window.addEventListener("pointermove", function (e) {
    mx = e.clientX; my = e.clientY;
    if (rx < -500) { rx = mx; ry = my; }
    pointerInside = true;
    hoverInteractive = !!(e.target && e.target.closest && e.target.closest(INTERACTIVE_SEL));
    addTrailPoint(mx, my);
  }, { passive: true });

  window.addEventListener("pointerdown", function (e) {
    mx = e.clientX; my = e.clientY;
    if (rx < -500) { rx = mx; ry = my; }
    emitBurst(mx, my);
  }, { passive: true });

  document.addEventListener("pointerleave", function () {
    pointerInside = false;
  }, { passive: true });

  var prevTime = 0;
  function loop(now) {
    rafId = 0;
    var dt = prevTime ? Math.min(34, now - prevTime) : 16;
    prevTime = now;

    ctx.clearRect(0, 0, W, H);

    /* 1. Prune and draw tapered Risograph duotone halftone ribbon */
    while (trail.length && now - trail[0].t > 260) trail.shift();
    if (trail.length > 2) {
      for (var i = 1; i < trail.length; i++) {
        var p0 = trail[i - 1], p1 = trail[i];
        var age = 1 - (now - p1.t) / 260;
        if (age <= 0) continue;
        var w = 1.2 + age * 3.4;
        // Cobalt pass
        ctx.strokeStyle = rgba(INK_COBALT, age * 0.24);
        ctx.lineWidth = w;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        // Slight misregistered coral overprint pass (1.8px offset)
        ctx.strokeStyle = rgba(INK_CORAL, age * 0.16);
        ctx.lineWidth = w * 0.75;
        ctx.beginPath();
        ctx.moveTo(p0.x + 1.8, p0.y - 1.2);
        ctx.lineTo(p1.x + 1.8, p1.y - 1.2);
        ctx.stroke();
      }
    }

    /* 2. Halftone ink droplets */
    for (var j = droplets.length - 1; j >= 0; j--) {
      var d = droplets[j];
      d.life += dt;
      if (d.life >= d.maxLife) { droplets.splice(j, 1); continue; }
      d.x += d.vx;
      d.y += d.vy;
      d.vx *= 0.94;
      d.vy *= 0.94;
      var k = 1 - d.life / d.maxLife;
      ctx.fillStyle = rgba(d.rgb, k * 0.62);
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * (0.45 + 0.55 * k), 0, Math.PI * 2);
      ctx.fill();
    }

    /* 3. Click / tap Risograph registration stamp bursts */
    for (var m = rings.length - 1; m >= 0; m--) {
      var r = rings[m];
      r.life += dt;
      if (r.life < r.offset) continue;
      var u = (r.life - r.offset) / r.maxLife;
      if (u >= 1) { rings.splice(m, 1); continue; }
      var ease = 1 - Math.pow(1 - u, 3);
      var rad = 4 + ease * r.maxR;
      var alpha = (1 - u) * 0.68;
      ctx.strokeStyle = rgba(r.rgb, alpha);
      ctx.lineWidth = 1.6 * (1 - u * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();

      // 4 crisp registration ticks around stamp
      if (m === 0) {
        var tk = rad + 5;
        ctx.beginPath();
        ctx.moveTo(r.x - tk, r.y); ctx.lineTo(r.x - rad + 2, r.y);
        ctx.moveTo(r.x + rad - 2, r.y); ctx.lineTo(r.x + tk, r.y);
        ctx.moveTo(r.x, r.y - tk); ctx.lineTo(r.x, r.y - rad + 2);
        ctx.moveTo(r.x, r.y + rad - 2); ctx.lineTo(r.x, r.y + tk);
        ctx.stroke();
      }
    }

    /* 4. Damped physical spring printer-crosshair reticle (desktop fine pointer only) */
    var reticleActive = false;
    if (!isCoarse && pointerInside && mx > -100) {
      var ax = (mx - rx) * 0.16;
      var ay = (my - ry) * 0.16;
      rvx = (rvx + ax) * 0.68;
      rvy = (rvy + ay) * 0.68;
      rx += rvx;
      ry += rvy;
      if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.25) reticleActive = true;

      var radR = hoverInteractive ? 13 : 8.5;
      var colR = hoverInteractive ? INK_CORAL : INK_COBALT;
      ctx.strokeStyle = rgba(colR, hoverInteractive ? 0.72 : 0.45);
      ctx.lineWidth = hoverInteractive ? 1.5 : 1.1;
      ctx.beginPath();
      ctx.arc(rx, ry, radR, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny crosshair ticks
      var tIn = radR - 3, tOut = radR + 4;
      ctx.beginPath();
      ctx.moveTo(rx - tOut, ry); ctx.lineTo(rx - tIn, ry);
      ctx.moveTo(rx + tIn, ry);  ctx.lineTo(rx + tOut, ry);
      ctx.moveTo(rx, ry - tOut); ctx.lineTo(rx, ry - tIn);
      ctx.moveTo(rx, ry + tIn);  ctx.lineTo(rx, ry + tOut);
      ctx.stroke();
    }

    if (trail.length > 1 || droplets.length > 0 || rings.length > 0 || reticleActive) {
      rafId = requestAnimationFrame(loop);
    } else {
      prevTime = 0;
    }
  }
})();
