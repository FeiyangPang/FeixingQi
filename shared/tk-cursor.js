/* ==========================================================================
 *  TK · tk-cursor.js — Sci-Fi Interactive Pointer Trail, Reticle & Click FX
 *  Works on homepage and all 5 game pages. Zero dependencies, auto-sleeping rAF.
 *
 *  Effects (disabled cleanly under prefers-reduced-motion):
 *    - Desktop mouse: tapered prismatic plasma ribbon trail + micro-starlight
 *      motes + volumetric soft cursor aura + lagging holographic HUD reticle
 *      that morphs into a 4-corner target lock when hovering interactive controls.
 *    - Click / Touch tap: dual chromatic shockwave rings + rotating 4-point
 *      diamond crosshair glint + directional luminous spark scatter.
 *    - Touch drag (e.g. foil scratching / swiping): silky fingertip plasma trail.
 *    - Press & hold (>160ms): subtle orbital energy charge arc.
 *
 *  Always pointer-events: none and never hides the native OS cursor.
 * ========================================================================== */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.TKCursor && window.TKCursor.__mounted) return;

  var mqReduce = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  var mqFine = window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)")
    : { matches: false };

  function isReduced() {
    return !!(mqReduce && mqReduce.matches);
  }

  /* Color palettes aligned with TK sci-fi design tokens */
  var PALETTES = {
    ice: {
      rgb: [147, 228, 255],
      sec: [183, 163, 255],
      hex: "#93e4ff",
      secHex: "#b7a3ff",
      sparks: ["#ffffff", "#93e4ff", "#b7a3ff", "#c8f2ff"],
    },
    violet: {
      rgb: [183, 163, 255],
      sec: [147, 228, 255],
      hex: "#b7a3ff",
      secHex: "#93e4ff",
      sparks: ["#ffffff", "#b7a3ff", "#93e4ff", "#e2d6ff"],
    },
    rose: {
      rgb: [255, 130, 184],
      sec: [255, 95, 143],
      hex: "#ff9fd0",
      secHex: "#ff5f8f",
      sparks: ["#ffffff", "#ff9fd0", "#ff5f8f", "#ffd1e8"],
    },
    mint: {
      rgb: [110, 231, 200],
      sec: [147, 228, 255],
      hex: "#6ee7c8",
      secHex: "#93e4ff",
      sparks: ["#ffffff", "#6ee7c8", "#93e4ff", "#c7fff0"],
    },
  };

  var INTERACTIVE_SEL =
    'a, button, [role="button"], [role="radio"], summary, input, select, textarea, ' +
    "label.lux-toggle, .card-a, .ms-cell, .sc-cell, .casket, .cell, .preset-card, " +
    ".opt-card, .diff-card, .mode-chip, .relation-chip, .count-chip, .dur-chip, .taunt-chip";

  var ROSE_SEL =
    "#safe-pause, .safe-pause-btn, .btn-danger, #btn-manual-breach, " +
    ".cell.type-punish, .placed-trap, .hit-trap, .mine-hit, .mine-massager";

  var VIOLET_SEL =
    ".btn-outline, .btn-quiet, .cell.type-challenge, .cell.type-minigame, " +
    ".settings-trigger, .mode-flag";

  var MINT_SEL = ".btn-success, .cell.type-reward, .type-shield";

  function rgba(rgb, a) {
    return (
      "rgba(" +
      (rgb[0] | 0) +
      "," +
      (rgb[1] | 0) +
      "," +
      (rgb[2] | 0) +
      "," +
      Math.max(0, Math.min(1, a)).toFixed(3) +
      ")"
    );
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function basePaletteForPage() {
    var b = document.body;
    if (!b) return PALETTES.ice;
    if (b.classList.contains("tier-ambient-2")) return PALETTES.rose;
    if (b.classList.contains("tier-ambient-1")) return PALETTES.violet;
    return PALETTES.ice;
  }

  function classifyTarget(el) {
    if (!el || !el.closest) return { interactive: false, palette: basePaletteForPage() };
    var hit = el.closest(INTERACTIVE_SEL);
    if (!hit) return { interactive: false, palette: basePaletteForPage() };
    if (el.closest(ROSE_SEL)) return { interactive: true, palette: PALETTES.rose };
    if (el.closest(MINT_SEL)) return { interactive: true, palette: PALETTES.mint };
    if (el.closest(VIOLET_SEL)) return { interactive: true, palette: PALETTES.violet };
    return { interactive: true, palette: PALETTES.ice };
  }

  /* ---------------- Canvas & State ---------------- */
  var cv = null;
  var ctx = null;
  var W = 0;
  var H = 0;
  var DPR = 1;
  var raf = 0;
  var lastNow = 0;

  /* Pointer & lagging reticle state (mouse) */
  var mouseInside = false;
  var mx = -200;
  var my = -200;
  var rx = -200;
  var ry = -200;
  var lastMx = -200;
  var lastMy = -200;
  var reticleAlpha = 0;
  var hoverStrength = 0; /* 0 = free, 1 = locked onto interactive */
  var pressStrength = 0; /* 0 = released, 1 = pressed */
  var hovering = false;
  var pressing = false;
  var pressDownAt = 0;
  var reticleAngle = 0;
  var curPalette = PALETTES.ice;
  var smoothRgb = [147, 228, 255];

  /* Trail points: { x, y, life, maxLife, rgb, width } */
  var trail = [];
  var MAX_TRAIL = 28;

  /* Micro dust & click sparks: { x, y, vx, vy, life, maxLife, size, c, kind, rot, vrot } */
  var sparks = [];
  var MAX_SPARKS = 160;

  /* Expanding click/tap rings: { x, y, life, maxLife, r0, r1, c, lw, dash } */
  var rings = [];
  /* 4-point diamond glints: { x, y, life, maxLife, size, c, rot } */
  var glints = [];

  /* Active touch drag trails keyed by pointerId */
  var touchPoints = Object.create(null);

  function resize() {
    if (!cv || !ctx) return;
    W = window.innerWidth || document.documentElement.clientWidth || 1;
    H = window.innerHeight || document.documentElement.clientHeight || 1;
    DPR = Math.min(window.devicePixelRatio || 1, W > 1200 ? 1.5 : 2);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function wake() {
    if (isReduced() || document.hidden || !ctx) return;
    if (!raf) {
      lastNow = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }

  function clearAll() {
    trail.length = 0;
    sparks.length = 0;
    rings.length = 0;
    glints.length = 0;
    mouseInside = false;
    reticleAlpha = 0;
    if (ctx) ctx.clearRect(0, 0, W, H);
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function addTrailPoint(x, y, rgb, widthScale, isBreak) {
    var last = trail.length ? trail[trail.length - 1] : null;
    if (last && !isBreak) {
      var dx = x - last.x;
      var dy = y - last.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 2.2) return dist;
      /* Subdivide fast jumps so curves stay silky */
      if (dist > 26 && dist < 240) {
        var steps = Math.min(4, Math.floor(dist / 18));
        for (var s = 1; s < steps; s++) {
          var f = s / steps;
          trail.push({
            x: last.x + dx * f,
            y: last.y + dy * f,
            life: 0.34,
            maxLife: 0.34,
            rgb: rgb,
            sec: curPalette.sec,
            w: widthScale || 1,
            brk: false,
          });
        }
      }
      trail.push({
        x: x,
        y: y,
        life: 0.36,
        maxLife: 0.36,
        rgb: rgb,
        sec: curPalette.sec,
        w: widthScale || 1,
        brk: false,
      });
      while (trail.length > MAX_TRAIL) trail.shift();
      return dist;
    }
    trail.push({ x: x, y: y, life: 0.36, maxLife: 0.36, rgb: rgb, sec: curPalette.sec, w: widthScale || 1, brk: !!isBreak });
    while (trail.length > MAX_TRAIL) trail.shift();
    return 0;
  }

  function spawnTrailDust(x, y, vx, vy, pal, count) {
    for (var i = 0; i < count && sparks.length < MAX_SPARKS; i++) {
      var ang = Math.random() * Math.PI * 2;
      var drift = 12 + Math.random() * 34;
      var life = 0.28 + Math.random() * 0.36;
      sparks.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: vx * 0.14 + Math.cos(ang) * drift,
        vy: vy * 0.14 + Math.sin(ang) * drift - 8,
        life: life,
        maxLife: life,
        size: 1.1 + Math.random() * 1.9,
        c: pal.sparks[(Math.random() * pal.sparks.length) | 0],
        kind: Math.random() < 0.42 ? "diamond" : "dot",
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 5,
      });
    }
  }

  function spawnClickFX(x, y, pal, isTouch) {
    if (isReduced()) return;
    pal = pal || basePaletteForPage();
    /* Inner crisp core ring */
    rings.push({
      x: x,
      y: y,
      life: 0.42,
      maxLife: 0.42,
      r0: isTouch ? 6 : 4,
      r1: isTouch ? 42 : 34,
      c: pal.hex,
      lw: 1.65,
      dash: false,
    });
    /* Delayed outer chromatic halo ring */
    rings.push({
      x: x,
      y: y,
      life: 0.56,
      maxLife: 0.56,
      r0: isTouch ? 10 : 8,
      r1: isTouch ? 66 : 54,
      c: pal.secHex,
      lw: 1.0,
      dash: true,
    });
    /* Central 4-point star crosshair glint */
    glints.push({
      x: x,
      y: y,
      life: 0.28,
      maxLife: 0.28,
      size: isTouch ? 20 : 16,
      c: pal.hex,
      rot: Math.random() * 0.4,
    });
    /* Directional streak + diamond scatter */
    var n = isTouch ? 12 : 14;
    for (var i = 0; i < n && sparks.length < MAX_SPARKS; i++) {
      var ang = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
      var spd = (isTouch ? 85 : 95) + Math.random() * 145;
      var life = 0.34 + Math.random() * 0.28;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: life,
        maxLife: life,
        size: 1.4 + Math.random() * 2.1,
        c: pal.sparks[i % pal.sparks.length],
        kind: i % 3 === 0 ? "diamond" : "streak",
        rot: ang,
        vrot: (Math.random() - 0.5) * 6,
      });
    }
    wake();
  }

  /* ---------------- Draw Helpers ---------------- */
  function drawDiamond(x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFourPointGlint(g) {
    var p = 1 - g.life / g.maxLife;
    var ease = 1 - Math.pow(1 - p, 3);
    var alpha = Math.max(0, 1 - p * 1.05);
    var arm = g.size * (0.45 + ease * 0.95);
    var rot = g.rot + ease * 0.65;

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;

    /* Bright central core */
    var rad = ctx.createRadialGradient(0, 0, 0, 0, 0, arm * 0.85);
    rad.addColorStop(0, "rgba(255,255,255,0.95)");
    rad.addColorStop(0.35, g.c);
    rad.addColorStop(1, "rgba(147,228,255,0)");
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(0, 0, arm * 0.85, 0, Math.PI * 2);
    ctx.fill();

    /* Razor optical 4-point star flare (slim waist, luxury lens-flare silhouette) */
    var waist = Math.max(1.2, arm * 0.13 * (1 - p * 0.45));
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.lineTo(waist, -waist);
    ctx.lineTo(arm, 0);
    ctx.lineTo(waist, waist);
    ctx.lineTo(0, arm);
    ctx.lineTo(-waist, waist);
    ctx.lineTo(-arm, 0);
    ctx.lineTo(-waist, -waist);
    ctx.closePath();
    ctx.fill();

    /* Subtle secondary 45deg micro-crosshair */
    var subArm = arm * 0.48;
    ctx.strokeStyle = g.c;
    ctx.lineWidth = Math.max(0.7, 1.4 * (1 - p));
    ctx.beginPath();
    ctx.moveTo(-subArm * 0.707, -subArm * 0.707);
    ctx.lineTo(subArm * 0.707, subArm * 0.707);
    ctx.moveTo(subArm * 0.707, -subArm * 0.707);
    ctx.lineTo(-subArm * 0.707, subArm * 0.707);
    ctx.stroke();
    ctx.restore();
  }

  function strokeRibbonPass(seg, maxW, alphaScale, isCore) {
    var n = seg.length;
    if (n < 2) return;
    /* Build continuous tapered polygon left/right edges so zero round-cap beads appear */
    var leftX = new Array(n);
    var leftY = new Array(n);
    var rightX = new Array(n);
    var rightY = new Array(n);
    for (var i = 0; i < n; i++) {
      var prev = seg[i > 0 ? i - 1 : 0];
      var next = seg[i < n - 1 ? i + 1 : n - 1];
      var dx = next.x - prev.x;
      var dy = next.y - prev.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;
      var t = i / (n - 1);
      var fade = seg[i].life / seg[i].maxLife;
      var half = maxW * Math.pow(t, 1.35) * Math.max(0.15, fade) * seg[i].w;
      leftX[i] = seg[i].x + nx * half;
      leftY[i] = seg[i].y + ny * half;
      rightX[i] = seg[i].x - nx * half;
      rightY[i] = seg[i].y - ny * half;
    }
    var head = seg[n - 1];
    var tail = seg[0];
    var headFade = head.life / head.maxLife;
    var grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
    if (isCore) {
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(0.45, "rgba(255,255,255," + (0.28 * headFade * alphaScale).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(255,255,255," + (0.95 * headFade * alphaScale).toFixed(3) + ")");
    } else {
      grad.addColorStop(0, rgba(tail.rgb, 0));
      grad.addColorStop(0.35, rgba(tail.sec || [183, 163, 255], 0.35 * headFade * alphaScale));
      grad.addColorStop(0.75, rgba(head.rgb, 0.72 * headFade * alphaScale));
      grad.addColorStop(1, rgba(head.rgb, 0.92 * headFade * alphaScale));
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(leftX[0], leftY[0]);
    for (var j = 1; j < n - 1; j++) {
      var mxL = (leftX[j] + leftX[j + 1]) * 0.5;
      var myL = (leftY[j] + leftY[j + 1]) * 0.5;
      ctx.quadraticCurveTo(leftX[j], leftY[j], mxL, myL);
    }
    ctx.lineTo(leftX[n - 1], leftY[n - 1]);
    /* Rounded luminous tip */
    ctx.lineTo(head.x, head.y);
    ctx.lineTo(rightX[n - 1], rightY[n - 1]);
    for (var k = n - 2; k >= 1; k--) {
      var mxR = (rightX[k] + rightX[k - 1]) * 0.5;
      var myR = (rightY[k] + rightY[k - 1]) * 0.5;
      ctx.quadraticCurveTo(rightX[k], rightY[k], mxR, myR);
    }
    ctx.lineTo(rightX[0], rightY[0]);
    ctx.closePath();
    ctx.fill();
  }

  function drawTrail() {
    if (trail.length < 2) return;
    /* Split into continuous sub-paths across breaks or large jumps */
    var seg = [trail[0]];
    for (var i = 1; i <= trail.length; i++) {
      var pt = i < trail.length ? trail[i] : null;
      var prev = seg[seg.length - 1];
      var split = !pt || pt.brk || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 140;
      if (split) {
        if (seg.length >= 2) {
          strokeRibbonPass(seg, 5.2, 0.34, false); /* soft outer chromatic aura */
          strokeRibbonPass(seg, 2.0, 0.78, false); /* mid iridescent ribbon */
          strokeRibbonPass(seg, 0.85, 0.95, true); /* razor white-hot core */
        }
        seg = pt ? [pt] : [];
      } else {
        seg.push(pt);
      }
    }
  }

  function drawReticle(now) {
    if (!mqFine.matches || reticleAlpha <= 0.01) return;

    /* 1. Soft ambient volumetric light glow illuminating dark glass */
    var auraR = lerp(74, 112, hoverStrength);
    var aura = ctx.createRadialGradient(rx, ry, 0, rx, ry, auraR);
    aura.addColorStop(0, rgba(smoothRgb, 0.085 * reticleAlpha * (1 + hoverStrength * 0.5)));
    aura.addColorStop(0.55, rgba(smoothRgb, 0.024 * reticleAlpha));
    aura.addColorStop(1, rgba(smoothRgb, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(rx, ry, auraR, 0, Math.PI * 2);
    ctx.fill();

    /* 2. Lagging holographic reticle ring + target-lock brackets */
    var baseR = lerp(13, 21, hoverStrength) * lerp(1, 0.72, pressStrength);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(reticleAngle);

    /* Delicate open-arc outer ring */
    ctx.strokeStyle = rgba(smoothRgb, (0.34 + hoverStrength * 0.44) * reticleAlpha);
    ctx.lineWidth = lerp(1.0, 1.35, hoverStrength);
    var gap = lerp(0.28, 0.56, hoverStrength);
    for (var q = 0; q < 4; q++) {
      var startA = q * (Math.PI / 2) + gap;
      var endA = (q + 1) * (Math.PI / 2) - gap;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, startA, endA);
      ctx.stroke();
    }

    /* 4-corner HUD lock ticks that bloom outward on hover */
    if (hoverStrength > 0.05) {
      var br = baseR + 4.5 * hoverStrength;
      var tick = 4.2 * hoverStrength;
      ctx.strokeStyle = rgba(smoothRgb, 0.85 * hoverStrength * reticleAlpha);
      ctx.lineWidth = 1.25;
      for (var c = 0; c < 4; c++) {
        ctx.save();
        ctx.rotate(c * (Math.PI / 2) + Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(br - tick, -tick * 0.45);
        ctx.lineTo(br, 0);
        ctx.lineTo(br - tick, tick * 0.45);
        ctx.stroke();
        ctx.restore();
      }
    }

    /* Press & hold orbital charge arc (>160ms) */
    if (pressing && now - pressDownAt > 160) {
      var holdP = Math.min(1, (now - pressDownAt - 160) / 480);
      ctx.strokeStyle = "rgba(255,255,255," + (0.75 * reticleAlpha).toFixed(3) + ")";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, baseR + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdP);
      ctx.stroke();
    }

    ctx.restore();

    /* Crisp micro center pin at true cursor (subtle, complements native pointer) */
    ctx.fillStyle = "rgba(255,255,255," + (0.55 * reticleAlpha).toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(mx, my, lerp(1.4, 2.1, hoverStrength), 0, Math.PI * 2);
    ctx.fill();
  }

  /* ---------------- Main Render Loop (Auto-Sleeps When Idle) ---------------- */
  function loop(now) {
    raf = 0;
    if (isReduced() || document.hidden || !ctx) return;

    var dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
    lastNow = now;

    /* Spring reticle toward pointer (snappy & responsive) */
    var follow = 1 - Math.pow(0.00004, dt);
    rx += (mx - rx) * follow;
    ry += (my - ry) * follow;

    var targetAlpha = mouseInside && mqFine.matches ? 1 : 0;
    reticleAlpha += (targetAlpha - reticleAlpha) * Math.min(1, dt * 10);
    hoverStrength += ((hovering ? 1 : 0) - hoverStrength) * Math.min(1, dt * 12);
    pressStrength += ((pressing ? 1 : 0) - pressStrength) * Math.min(1, dt * 18);

    var wantRgb = curPalette.rgb;
    for (var c = 0; c < 3; c++) {
      smoothRgb[c] += (wantRgb[c] - smoothRgb[c]) * Math.min(1, dt * 10);
    }

    /* Gentle reticle rotation (faster when target-locked) */
    reticleAngle += dt * (hovering ? 1.15 : 0.25);

    /* Age trail points */
    for (var i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= dt;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    /* Age rings */
    for (var r = rings.length - 1; r >= 0; r--) {
      rings[r].life -= dt;
      if (rings[r].life <= 0) rings.splice(r, 1);
    }

    /* Age glints */
    for (var g = glints.length - 1; g >= 0; g--) {
      glints[g].life -= dt;
      if (glints[g].life <= 0) glints.splice(g, 1);
    }

    /* Age sparks */
    var drag = Math.pow(0.06, dt);
    for (var s = sparks.length - 1; s >= 0; s--) {
      var sp = sparks[s];
      sp.life -= dt;
      if (sp.life <= 0) {
        sparks.splice(s, 1);
        continue;
      }
      sp.vx *= drag;
      sp.vy *= drag;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.rot += sp.vrot * dt;
    }

    /* Render frame */
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    drawReticle(now);
    drawTrail();

    /* Draw rings */
    for (var ri = 0; ri < rings.length; ri++) {
      var rg = rings[ri];
      var rp = 1 - rg.life / rg.maxLife;
      var ease = 1 - Math.pow(1 - rp, 3);
      var rad = lerp(rg.r0, rg.r1, ease);
      var a = Math.max(0, (1 - rp) * (rg.dash ? 0.62 : 0.92));
      ctx.save();
      ctx.strokeStyle = rg.c;
      ctx.globalAlpha = a;
      ctx.lineWidth = Math.max(0.5, rg.lw * (1 - rp * 0.65));
      if (rg.dash) ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    /* Draw glints */
    for (var gi = 0; gi < glints.length; gi++) {
      drawFourPointGlint(glints[gi]);
    }

    /* Draw sparks */
    for (var si = 0; si < sparks.length; si++) {
      var p = sparks[si];
      var pa = Math.min(1, (p.life / p.maxLife) * 1.4);
      if (p.kind === "diamond") {
        drawDiamond(p.x, p.y, p.size * (0.5 + 0.5 * pa), p.rot, p.c, pa);
      } else if (p.kind === "streak") {
        ctx.save();
        ctx.strokeStyle = p.c;
        ctx.globalAlpha = pa;
        ctx.lineWidth = Math.max(0.8, p.size * 0.65);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = p.c;
        ctx.globalAlpha = pa * 0.9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    /* Decide whether to keep animating or sleep cleanly */
    var reticleSettled =
      Math.abs(mx - rx) < 0.25 &&
      Math.abs(my - ry) < 0.25 &&
      Math.abs(targetAlpha - reticleAlpha) < 0.01 &&
      Math.abs((hovering ? 1 : 0) - hoverStrength) < 0.01 &&
      Math.abs((pressing ? 1 : 0) - pressStrength) < 0.01;

    var needsNext =
      trail.length > 0 ||
      rings.length > 0 ||
      glints.length > 0 ||
      sparks.length > 0 ||
      pressing ||
      (mouseInside && mqFine.matches && (hovering || !reticleSettled)) ||
      (!mouseInside && reticleAlpha > 0.01);

    if (needsNext) {
      raf = requestAnimationFrame(loop);
    }
  }

  /* ---------------- Event Wiring ---------------- */
  function bindEvents() {
    var rt = 0;
    window.addEventListener(
      "resize",
      function () {
        clearTimeout(rt);
        rt = setTimeout(resize, 100);
      },
      { passive: true }
    );

    window.addEventListener(
      "pointermove",
      function (e) {
        if (isReduced()) return;
        var x = e.clientX;
        var y = e.clientY;

        if (e.pointerType === "mouse") {
          if (!mouseInside) {
            mouseInside = true;
            rx = x;
            ry = y;
            lastMx = x;
            lastMy = y;
          }
          var vx = x - lastMx;
          var vy = y - lastMy;
          lastMx = x;
          lastMy = y;
          mx = x;
          my = y;

          var info = classifyTarget(e.target);
          hovering = info.interactive;
          curPalette = info.palette;

          var dist = addTrailPoint(x, y, curPalette.rgb, hovering ? 1.18 : 1);
          if (dist > 11) {
            spawnTrailDust(x, y, vx, vy, curPalette, dist > 32 ? 2 : 1);
          }
          wake();
        } else if (e.pointerType === "touch") {
          var prev = touchPoints[e.pointerId];
          var tvx = prev ? x - prev.x : 0;
          var tvy = prev ? y - prev.y : 0;
          touchPoints[e.pointerId] = { x: x, y: y };
          var pal = basePaletteForPage();
          var tdist = addTrailPoint(x, y, pal.rgb, 1.1);
          if (tdist > 14) {
            spawnTrailDust(x, y, tvx, tvy, pal, 1);
          }
          wake();
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      function (e) {
        if (isReduced()) return;
        var x = e.clientX;
        var y = e.clientY;
        var info = classifyTarget(e.target);
        curPalette = info.palette;
        if (e.pointerType === "mouse") {
          if (!mouseInside) {
            mouseInside = true;
            rx = x;
            ry = y;
          }
          mx = x;
          my = y;
          hovering = info.interactive;
          pressing = true;
          pressDownAt = performance.now();
          spawnClickFX(x, y, curPalette, false);
        } else {
          touchPoints[e.pointerId] = { x: x, y: y };
          addTrailPoint(x, y, curPalette.rgb, 1.05, true);
          spawnClickFX(x, y, curPalette, true);
        }
      },
      { passive: true, capture: true }
    );

    function onPointerEnd(e) {
      if (e.pointerType === "mouse") {
        pressing = false;
        wake();
      } else if (e.pointerId != null) {
        delete touchPoints[e.pointerId];
      }
    }

    window.addEventListener("pointerup", onPointerEnd, { passive: true, capture: true });
    window.addEventListener("pointercancel", onPointerEnd, { passive: true, capture: true });

    document.addEventListener("pointerleave", function () {
      mouseInside = false;
      pressing = false;
      hovering = false;
      wake();
    });
    window.addEventListener("blur", function () {
      mouseInside = false;
      pressing = false;
      hovering = false;
      wake();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearAll();
    });

    var onReduceChange = function () {
      if (isReduced()) clearAll();
    };
    if (mqReduce.addEventListener) mqReduce.addEventListener("change", onReduceChange);
    else if (mqReduce.addListener) mqReduce.addListener(onReduceChange);
  }

  function mount() {
    if (document.getElementById("tk-cursor-canvas")) return;
    cv = document.createElement("canvas");
    cv.id = "tk-cursor-canvas";
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none;";
    document.body.appendChild(cv);
    ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;
    resize();
    bindEvents();
  }

  window.TKCursor = {
    __mounted: true,
    click: function (x, y, tone) {
      spawnClickFX(x, y, PALETTES[tone] || basePaletteForPage(), false);
    },
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
