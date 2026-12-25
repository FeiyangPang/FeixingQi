/* ==========================================================================
 *  TK v2 · shared/tk-fx.js — Risograph Halftone Field & Spot-Ink Burst Helpers
 *  Dependency-free. Preserves window.TKFX = { burst, shake, flash, reduced }.
 *  Renders delicate overprint registration dots & crosshairs on warm cotton
 *  paper (<=30fps, DPR <=2, pauses when hidden, respects prefers-reduced-motion).
 * ========================================================================== */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.TKFX && window.TKFX.__mounted) return;

  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function reduced() { return !!mqReduce.matches; }
  var FRAME = 1000 / 24;
  var TINTS = [
    [[25, 60, 214], [242, 76, 61]],   /* tier 0: cobalt + coral */
    [[25, 60, 214], [156, 184, 24]],  /* tier 1: cobalt + chartreuse */
    [[242, 76, 61], [25, 60, 214]]    /* tier 2: coral + cobalt */
  ];

  /* ---------------- subtle Risograph ambient halftone dots ---------------- */
  var cv = null, ctx = null, W = 0, H = 0, DPR = 1, motes = [];
  var running = false, raf = 0, last = 0, t0 = performance.now();
  var px = 0, py = 0, tx = 0, ty = 0, tierIdx = 0, tierCheck = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function seed() {
    var n = Math.round(Math.min(54, Math.max(22, (W * H) / 28000)));
    motes = [];
    for (var i = 0; i < n; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 2.8,
        ph: rand(0, 6.28),
        sp: rand(0.25, 0.75),
        kind: i % 7 === 0 ? "cross" : "dot",
        cIdx: i % 2
      });
    }
  }
  function readTier() {
    var b = document.body;
    if (!b) return;
    tierIdx = b.classList.contains("tier-ambient-2") ? 2 : b.classList.contains("tier-ambient-1") ? 1 : 0;
  }
  function resize() {
    if (!cv) return;
    W = window.innerWidth || document.documentElement.clientWidth;
    H = window.innerHeight || document.documentElement.clientHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seed();
    draw(performance.now());
  }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")"; }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) / 1000;
    px += (tx - px) * 0.05;
    py += (ty - py) * 0.05;
    ctx.clearRect(0, 0, W, H);

    var pair = TINTS[tierIdx] || TINTS[0];
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var x = m.x * W + Math.sin(t * m.sp + m.ph) * 8 + px * 12;
      var y = m.y * H + Math.cos(t * m.sp * 0.8 + m.ph) * 6 + py * 10;
      var col = pair[m.cIdx];
      if (m.kind === "cross") {
        ctx.strokeStyle = rgba(col, 0.14);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = rgba(col, 0.10);
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (now - last < FRAME) return;
    last = now;
    if (now - tierCheck > 1000) { tierCheck = now; readTier(); }
    draw(now);
  }
  function start() {
    if (reduced()) { readTier(); draw(performance.now()); return; }
    if (running) return;
    running = true;
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function mount() {
    if (document.getElementById("tk-fx-canvas")) return;
    cv = document.createElement("canvas");
    cv.id = "tk-fx-canvas";
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;mix-blend-mode:multiply;";
    document.body.insertBefore(cv, document.body.firstChild);
    ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;
    readTier();
    resize();
    requestAnimationFrame(function () { cv.classList.add("on"); });

    var rt = 0;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 120); }, { passive: true });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || reduced()) return;
      tx = (e.clientX / W - 0.5) * 2;
      ty = (e.clientY / H - 0.5) * 2;
    }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    if (!document.hidden) start();
  }

  /* ---------------- Risograph spot-ink confetti burst ---------------- */
  var bcv = null, bctx = null, parts = [], braf = 0, blast = 0;
  function ensureBurstCanvas() {
    if (bcv && bcv.isConnected) return;
    bcv = document.createElement("canvas");
    bcv.id = "tk-fx-burst";
    bcv.setAttribute("aria-hidden", "true");
    bcv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:450;pointer-events:none;";
    document.body.appendChild(bcv);
    bctx = bcv.getContext("2d");
    sizeBurst();
  }
  function sizeBurst() {
    if (!bcv) return;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    bcv.width = Math.round(window.innerWidth * d);
    bcv.height = Math.round(window.innerHeight * d);
    bctx.setTransform(d, 0, 0, d, 0, 0);
  }
  window.addEventListener("resize", function () { if (bcv) sizeBurst(); }, { passive: true });

  function burstLoop(now) {
    braf = 0;
    var dt = Math.min(0.05, (now - (blast || now)) / 1000) || 0.016;
    blast = now;
    bctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vx *= 0.94; p.vy = p.vy * 0.94 + 280 * dt * p.g;
      p.x += p.vx * dt; p.y += p.vy * dt;
      var a = Math.min(1, p.life / p.max * 1.4);
      bctx.fillStyle = p.c;
      bctx.globalAlpha = a;
      bctx.beginPath();
      bctx.arc(p.x, p.y, p.w, 0, Math.PI * 2);
      bctx.fill();
    }
    bctx.globalAlpha = 1;
    if (parts.length) braf = requestAnimationFrame(burstLoop);
    else { blast = 0; bctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }
  function burst(x, y, color) {
    if (reduced() || !document.body) return;
    ensureBurstCanvas();
    if (x == null) x = window.innerWidth / 2;
    if (y == null) y = window.innerHeight / 2;
    var cols = Array.isArray(color) ? color : ["#193cd6", "#f24c3d", "#c8e832", "#15161c"];
    var n = window.innerWidth < 680 ? 24 : 36;
    for (var i = 0; i < n && parts.length < 360; i++) {
      var ang = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 340, life = 0.42 + Math.random() * 0.45;
      parts.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: life, max: life, c: cols[i % cols.length], w: 2.2 + Math.random() * 3.2, g: 0.7 });
    }
    flashRing(x, y, cols[0]);
    if (!braf) braf = requestAnimationFrame(burstLoop);
  }
  function flashRing(x, y, c) {
    var ring = document.createElement("div");
    ring.setAttribute("aria-hidden", "true");
    ring.style.cssText = "position:fixed;left:" + x + "px;top:" + y + "px;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2px solid " + c + ";z-index:451;pointer-events:none;";
    document.body.appendChild(ring);
    if (!ring.animate) { setTimeout(function () { ring.remove(); }, 380); return; }
    var an = ring.animate([{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(7.5)", opacity: 0 }], { duration: 420, easing: "cubic-bezier(0.16,1,0.3,1)" });
    an.onfinish = function () { ring.remove(); };
  }

  /* ---------------- shake ---------------- */
  function defaultShakeTarget() {
    var m = document.querySelector(".modal-overlay.active .modal");
    if (m) return m;
    var ps = document.getElementById("pause-sheet");
    if (ps && !ps.hidden) return ps.querySelector(".pause-card");
    return document.querySelector(".screen.active") || document.body;
  }
  function shake(el, power) {
    if (reduced()) return;
    el = typeof el === "string" ? document.querySelector(el) : (el || defaultShakeTarget());
    if (!el || !el.animate) return;
    var p = Math.max(1, Math.min(18, Number(power) || 6));
    el.animate([
      { transform: "translate(0,0)" },
      { transform: "translate(" + (-p) + "px," + (p * 0.3) + "px) rotate(-0.4deg)" },
      { transform: "translate(" + (p * 0.8) + "px," + (-p * 0.3) + "px) rotate(0.3deg)" },
      { transform: "translate(" + (-p * 0.5) + "px," + (p * 0.2) + "px)" },
      { transform: "translate(0,0)" }
    ], { duration: 340, easing: "ease-out", composite: "add" });
  }

  /* ---------------- flash ---------------- */
  function flash(color, ms) {
    if (reduced() || !document.body) return;
    var c = color || "rgba(242,76,61,0.16)";
    var d = document.createElement("div");
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:fixed;inset:0;z-index:452;pointer-events:none;background:" + c + ";opacity:0;";
    document.body.appendChild(d);
    var dur = Math.max(120, Math.min(900, Number(ms) || 320));
    if (!d.animate) { setTimeout(function () { d.remove(); }, dur); return; }
    var an = d.animate([{ opacity: 0 }, { opacity: 0.75, offset: 0.15 }, { opacity: 0 }], { duration: dur, easing: "ease-out" });
    an.onfinish = function () { d.remove(); };
  }

  window.TKFX = { __mounted: true, burst: burst, shake: shake, flash: flash, reduced: reduced };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
