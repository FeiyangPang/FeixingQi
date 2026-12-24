/* ==========================================================================
 *  TK · tk-fx.js — shared ambient background + juicy helpers for game pages.
 *  Dependency-free. Include after shared/biomech-engine.js.
 *
 *  Auto-mounts <canvas id="tk-fx-canvas"> (fixed, behind content, no pointer
 *  events): slow starfield + perspective neon floor with cursor / tilt parallax.
 *  <=30fps, DPR <= 2, paused while the tab is hidden, single still frame under
 *  prefers-reduced-motion. Floor tint follows body.tier-ambient-0/1/2.
 *
 *  window.TKFX = {
 *    burst(x, y, color?)  particle burst at viewport coords (color: css colour or array)
 *    shake(el?, power?)   short shake (default: visible modal, else active .screen)
 *    flash(color?, ms?)   full-screen colour flash
 *    reduced()            true when prefers-reduced-motion
 *  }  — burst/shake/flash are no-ops under reduced motion.
 * ========================================================================== */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.TKFX && window.TKFX.__mounted) return;

  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function reduced() { return !!mqReduce.matches; }
  var FRAME = 1000 / 30;
  var TINTS = [
    [147, 228, 255], /* tier 0: ice */
    [183, 163, 255], /* tier 1: violet */
    [255, 159, 208], /* tier 2: rose */
  ];

  /* ---------------- background field ---------------- */
  var cv = null, ctx = null, W = 0, H = 0, DPR = 1, stars = [];
  var running = false, raf = 0, last = 0, t0 = performance.now();
  var px = 0, py = 0, tx = 0, ty = 0, tint = TINTS[0].slice(), tintTarget = TINTS[0], tierCheck = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function seed() {
    var n = Math.round(Math.min(240, Math.max(80, (W * H) / 7000)));
    stars = [];
    for (var i = 0; i < n; i++) {
      var z = Math.pow(Math.random(), 1.6);
      stars.push({ x: Math.random(), y: Math.random() * 0.8, z: z, r: 0.4 + z * 1.15, ph: rand(0, 6.28), sp: rand(0.4, 1.3), hue: Math.random() < 0.2 ? 1 : (Math.random() < 0.06 ? 2 : 0) });
    }
  }
  function readTier() {
    var b = document.body;
    if (!b) return;
    tintTarget = b.classList.contains("tier-ambient-2") ? TINTS[2] : b.classList.contains("tier-ambient-1") ? TINTS[1] : TINTS[0];
  }
  function resize() {
    if (!cv) return;
    W = window.innerWidth || document.documentElement.clientWidth;
    H = window.innerHeight || document.documentElement.clientHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2, W > 900 ? 1.5 : 2);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seed();
    draw(performance.now());
  }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a.toFixed(3) + ")"; }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) / 1000;
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    for (var k = 0; k < 3; k++) tint[k] += (tintTarget[k] - tint[k]) * 0.05;
    ctx.clearRect(0, 0, W, H);
    var mobile = W < 680;
    var hz = H * (mobile ? 0.72 : 0.66) + py * 10;

    /* stars */
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var x = ((s.x - t * 0.0016 * (0.3 + s.z)) % 1 + 1) % 1 * W + px * 26 * s.z;
      var y = s.y * H + py * 16 * s.z;
      if (y > hz - 2) continue;
      var a = (0.25 + 0.6 * s.z) * (0.62 + 0.38 * Math.sin(t * s.sp + s.ph)) * Math.min(1, (hz - y) / 80);
      ctx.fillStyle = s.hue === 1 ? "rgba(195,180,255," + a.toFixed(3) + ")" : s.hue === 2 ? "rgba(255,180,220," + a.toFixed(3) + ")" : "rgba(214,238,255," + a.toFixed(3) + ")";
      ctx.fillRect(x, y, s.r, s.r);
    }

    /* horizon glow + hairline */
    var glow = ctx.createRadialGradient(W / 2 - px * 60, hz, 0, W / 2 - px * 60, hz, Math.max(W, H) * 0.55);
    glow.addColorStop(0, rgba(tint, 0.12));
    glow.addColorStop(1, rgba(tint, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, hz - H * 0.3, W, H * 0.6);
    var hg = ctx.createLinearGradient(0, 0, W, 0);
    hg.addColorStop(0, rgba(tint, 0));
    hg.addColorStop(0.3, rgba(tint, 0.26));
    hg.addColorStop(0.5, "rgba(210,200,255,0.42)");
    hg.addColorStop(0.7, rgba(tint, 0.26));
    hg.addColorStop(1, rgba(tint, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(0, hz, W, 1);

    /* perspective floor grid */
    var vx = W / 2 - px * 60, floorH = H - hz;
    var g = ctx.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, rgba(tint, 0));
    g.addColorStop(0.35, rgba(tint, 0.1));
    g.addColorStop(1, rgba(tint, 0.24));
    ctx.strokeStyle = g;
    ctx.lineWidth = 1;
    ctx.beginPath();
    var cols = mobile ? 9 : 14, spread = W * (mobile ? 2.4 : 1.7);
    for (var c = -cols; c <= cols; c++) {
      var xb = vx + (c / cols) * spread;
      ctx.moveTo(vx + (xb - vx) * 0.02, hz + 1);
      ctx.lineTo(xb, H);
    }
    var rows = mobile ? 10 : 14, ph = (t * 0.06) % 1;
    for (var r = 0; r < rows; r++) {
      var d = (r + ph) / rows;
      var yy = hz + floorH * Math.pow(d, 2.4);
      ctx.moveTo(0, Math.round(yy) + 0.5);
      ctx.lineTo(W, Math.round(yy) + 0.5);
    }
    ctx.stroke();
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
    if (reduced()) { readTier(); tint = tintTarget.slice(); draw(performance.now()); return; }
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
    /* inline fallback so it works even before theme.css styles it */
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;";
    document.body.insertBefore(cv, document.body.firstChild);
    ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;
    readTier();
    tint = tintTarget.slice();
    resize();
    requestAnimationFrame(function () { cv.classList.add("on"); });

    var rt = 0;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 120); }, { passive: true });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || reduced()) return;
      tx = (e.clientX / W - 0.5) * 2;
      ty = (e.clientY / H - 0.5) * 2;
    }, { passive: true });
    window.addEventListener("deviceorientation", function (e) {
      if (reduced() || e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 30));
      ty = Math.max(-1, Math.min(1, (e.beta - 40) / 30));
    }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    var onMq = function () { if (reduced()) { stop(); tx = ty = px = py = 0; draw(performance.now()); } else start(); };
    if (mqReduce.addEventListener) mqReduce.addEventListener("change", onMq);
    else if (mqReduce.addListener) mqReduce.addListener(onMq);
    if (!document.hidden) start();
  }

  /* ---------------- burst (lazy overlay canvas) ---------------- */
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
    bctx.globalCompositeOperation = "lighter";
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vx *= 0.94; p.vy = p.vy * 0.94 + 260 * dt * p.g;
      var ox = p.x, oy = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      var a = Math.min(1, p.life / p.max * 1.6);
      bctx.strokeStyle = p.c;
      bctx.globalAlpha = a;
      bctx.lineWidth = p.w;
      bctx.lineCap = "round";
      bctx.beginPath();
      bctx.moveTo(ox - p.vx * 0.02, oy - p.vy * 0.02);
      bctx.lineTo(p.x, p.y);
      bctx.stroke();
    }
    bctx.globalAlpha = 1;
    bctx.globalCompositeOperation = "source-over";
    if (parts.length) braf = requestAnimationFrame(burstLoop);
    else { blast = 0; bctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }
  function burst(x, y, color) {
    if (reduced() || !document.body) return;
    ensureBurstCanvas();
    if (x == null) x = window.innerWidth / 2;
    if (y == null) y = window.innerHeight / 2;
    var cols = Array.isArray(color) ? color : color ? [color, "#ffffff"] : ["#93e4ff", "#b7a3ff", "#ff9fd0", "#ffffff"];
    var n = window.innerWidth < 680 ? 28 : 42;
    for (var i = 0; i < n && parts.length < 400; i++) {
      var ang = Math.random() * Math.PI * 2, sp = 180 + Math.random() * 420, life = 0.45 + Math.random() * 0.5;
      parts.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: life, max: life, c: cols[i % cols.length], w: 1 + Math.random() * 2, g: Math.random() < 0.5 ? 1 : 0.3 });
    }
    /* ring shockwave */
    flashRing(x, y, cols[0]);
    if (!braf) braf = requestAnimationFrame(burstLoop);
  }
  function flashRing(x, y, c) {
    var ring = document.createElement("div");
    ring.setAttribute("aria-hidden", "true");
    ring.style.cssText = "position:fixed;left:" + x + "px;top:" + y + "px;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2px solid " + c + ";box-shadow:0 0 18px " + c + ",inset 0 0 12px " + c + ";z-index:451;pointer-events:none;";
    document.body.appendChild(ring);
    if (!ring.animate) { setTimeout(function () { ring.remove(); }, 400); return; }
    var an = ring.animate([{ transform: "scale(1)", opacity: 0.95 }, { transform: "scale(9)", opacity: 0 }], { duration: 520, easing: "cubic-bezier(0.2,0.7,0.1,1)" });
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
    var p = Math.max(1, Math.min(20, Number(power) || 6));
    el.animate([
      { transform: "translate(0,0)" },
      { transform: "translate(" + (-p) + "px," + (p * 0.3) + "px) rotate(-0.4deg)" },
      { transform: "translate(" + (p * 0.8) + "px," + (-p * 0.3) + "px) rotate(0.3deg)" },
      { transform: "translate(" + (-p * 0.5) + "px," + (p * 0.2) + "px)" },
      { transform: "translate(" + (p * 0.3) + "px,0)" },
      { transform: "translate(0,0)" },
    ], { duration: 380, easing: "ease-out", composite: "add" });
  }

  /* ---------------- flash ---------------- */
  function flash(color, ms) {
    if (reduced() || !document.body) return;
    var c = color || "rgba(147,228,255,0.55)";
    var d = document.createElement("div");
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:fixed;inset:0;z-index:452;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(ellipse at 50% 50%," + c + " 0%,transparent 75%);opacity:0;";
    document.body.appendChild(d);
    var dur = Math.max(120, Math.min(1500, Number(ms) || 420));
    if (!d.animate) { setTimeout(function () { d.remove(); }, dur); return; }
    var an = d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: dur, easing: "ease-out" });
    an.onfinish = function () { d.remove(); };
  }

  window.TKFX = {
    __mounted: true,
    burst: burst,
    shake: shake,
    flash: flash,
    reduced: reduced,
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
