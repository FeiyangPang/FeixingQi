"use strict";
/* ==========================================================================
 *  TK lobby — game list, intro sheet, shared player settings,
 *  living background (canvas starfield + perspective floor) and card tilt.
 *  Depends on: shared/profile-store.js (LaPlume.ProfileStore),
 *              shared/audio-fx.js (optional), games-manifest.js
 * ========================================================================== */
(function () {
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var LP = window.LaPlume || {};
  var PS = LP.ProfileStore;
  var GAMES = Array.isArray(window.LAPLUME_GAMES) ? window.LAPLUME_GAMES : [];
  var ART = window.LAPLUME_ART || {};

  var RELATIONS = (PS && PS.RELATIONS) || { stranger: "初识", friend: "熟人", couple: "情侣" };
  var REL_HINT = {
    stranger: "刚认识，内容会温和一些。",
    friend: "彼此熟悉，可以大胆一点。",
    couple: "自己人，所有内容都会出现。",
  };
  var PART_REL = { "大腿根": ["couple"], "全身游走": ["friend", "couple"] };
  var LEVEL = { 1: "轻", 2: "中", 3: "狠" };
  var FALLBACK_PARTS = ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"];
  var FALLBACK_TOOLS = [
    { name: "手指", cruelty: 1 }, { name: "羽毛", cruelty: 1 }, { name: "毛刷", cruelty: 2 },
    { name: "气垫梳", cruelty: 3 }, { name: "撸猫手套", cruelty: 3 }, { name: "电动牙刷", cruelty: 3 },
  ];
  var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8h11M9 3.5L13.5 8 9 12.5"/></svg>';
  var X_ICON = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg>';

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sfx(name) {
    try { var fx = LP.AudioFX; if (fx && typeof fx[name] === "function") fx[name](); } catch (e) {}
  }

  /* ---------------- profile ---------------- */
  var LOCAL_KEY = "laplume_shared_profile_v1";
  function bodyParts() { return (PS && Array.isArray(PS.BODY_PARTS) && PS.BODY_PARTS.length) ? PS.BODY_PARTS.slice() : FALLBACK_PARTS.slice(); }
  function defaultTools() {
    var src = (PS && Array.isArray(PS.DEFAULT_TOOLS) && PS.DEFAULT_TOOLS.length) ? PS.DEFAULT_TOOLS : FALLBACK_TOOLS;
    return src.map(function (t) { return { name: t.name, cruelty: Number(t.cruelty) || 1 }; });
  }
  function loadProfile() {
    var p = null;
    try { if (PS) p = PS.loadShared(); } catch (e) {}
    if (!p) { try { p = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null"); } catch (e) {} }
    p = p && typeof p === "object" ? p : {};
    return {
      victim: String(p.victim || ""),
      master: String(p.master || ""),
      relation: RELATIONS[p.relation] ? p.relation : "stranger",
      tools: Array.isArray(p.tools) && p.tools.length ? p.tools.map(function (t) { return { name: String(t.name || t), cruelty: Number(t.cruelty) || 2 }; }) : defaultTools(),
      blockedParts: Array.isArray(p.blockedParts) ? p.blockedParts.slice() : [],
      massager: typeof p.massager === "boolean" ? p.massager : true,
      spank: !!p.spank,
      soundEnabled: typeof p.soundEnabled === "boolean" ? p.soundEnabled : true,
    };
  }
  function saveProfile(partial) {
    try {
      if (PS) return PS.saveShared(partial);
    } catch (e) {}
    try {
      var cur = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
      var next = Object.assign({}, cur, partial);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      return next;
    } catch (e) {}
    return partial;
  }
  function nameOf(role, p) {
    var v = String((p && p[role]) || "").trim();
    return v || (role === "victim" ? "玩家1" : "玩家2");
  }
  /* header chip = HUD readout: names + relation, LED colour follows relation, blinks on change */
  var lastSummary = null;
  function renderSummary(p) {
    var el = $("#profile-summary");
    if (!el) return;
    var a = nameOf("victim", p), b = nameOf("master", p);
    var relKey = RELATIONS[p.relation] ? p.relation : "stranger";
    var rel = RELATIONS[relKey] || "初识";
    var key = a + "|" + b + "|" + relKey;
    if (key === lastSummary) return;
    el.innerHTML = '<span class="nm">' + esc(a) + '</span><span class="x" aria-hidden="true"></span><span class="nm">' + esc(b) + '</span><span class="rel">' + esc(rel) + "</span>";
    var btn = $("#btn-open-profile");
    if (btn) {
      btn.setAttribute("data-rel", relKey);
      btn.setAttribute("aria-label", "玩家设置：" + a + " 和 " + b + "，" + rel);
      if (lastSummary !== null) {
        btn.classList.remove("is-update");
        void btn.offsetWidth;
        btn.classList.add("is-update");
      }
    }
    lastSummary = key;
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#lobby-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  /* ---------------- sound ---------------- */
  function syncSound(enabled) {
    var btn = $("#btn-lobby-sound");
    if (btn) {
      btn.dataset.sound = enabled ? "on" : "off";
      btn.setAttribute("aria-pressed", String(enabled));
      btn.setAttribute("aria-label", enabled ? "关闭音效" : "打开音效");
    }
    var cb = $("#prof-sound");
    if (cb) cb.checked = !!enabled;
  }
  function setSound(enabled) {
    try { if (LP.AudioFX && LP.AudioFX.setEnabled) LP.AudioFX.setEnabled(enabled); } catch (e) {}
    saveProfile({ soundEnabled: !!enabled });
    syncSound(enabled);
    if (enabled) sfx("ding");
  }

  /* ---------------- list ---------------- */
  function renderList() {
    var list = $("#games-list");
    if (!list) return;
    var total = ("0" + GAMES.length).slice(-2);
    list.innerHTML = GAMES.map(function (g, i) {
      return '<li class="card' + (i === 0 ? " is-wide" : "") + '" data-in style="--d:' + (i + 7) + '">' +
        '<a class="card-a" href="' + esc(g.path) + '" data-slug="' + esc(g.slug) + '" aria-label="' + esc(g.title + "：" + g.line) + '">' +
          '<span class="card-glow" aria-hidden="true"></span><span class="card-edge" aria-hidden="true"></span>' +
          '<span class="card-scan" aria-hidden="true"></span><span class="card-sel" aria-hidden="true"></span>' +
          '<div class="card-hud" aria-hidden="true"><span class="num">' + esc(g.n) + "<em> / " + total + '</em></span><span class="bar"></span><span class="meta">' + esc(g.meta) + "</span></div>" +
          '<div class="card-art" aria-hidden="true">' + (window.renderLaPlumeGameArt ? window.renderLaPlumeGameArt(g, "l") : g.art) + "</div>" +
          '<div class="card-t"><h3>' + esc(g.title) + '</h3><p class="line">' + esc(g.line) + '</p><span class="card-go" aria-hidden="true">' + ARROW + "</span></div>" +
        "</a></li>";
    }).join("");
    bindTilt(list);
    indexArt(list);
    $$("a[data-slug]", list).forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        Select.set(i, "tap");
        openIntro(a.getAttribute("data-slug"), a);
      });
      a.addEventListener("focus", function () { Select.set(i, "focus"); });
    });
  }

  /* give animated svg parts a stagger index (--i) so the level-select loops can ripple through them */
  function indexArt(root) {
    $$(".holo", root).forEach(function (svg) {
      var groups = [".h-gl", ".h-top", ".h-hatch", ".h-cell"];
      groups.forEach(function (sel) {
        var n = $$(sel, svg);
        n.forEach(function (el, i) {
          var k = sel === ".h-top" ? (i * 7) % n.length : i; /* scatter minesweeper tiles */
          try { el.style.setProperty("--i", String(k)); } catch (e) {}
        });
      });
    });
  }

  /* ---------------- motion helpers ---------------- */
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var mqFine = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : { matches: false };

  var mqCoarse = window.matchMedia ? window.matchMedia("(hover: none), (pointer: coarse)") : { matches: false };
  /* audio only after a real gesture, so hover ticks never trip the autoplay policy */
  var userActive = false;
  function markActive() { userActive = true; }
  window.addEventListener("pointerdown", markActive, { capture: true, passive: true });
  window.addEventListener("keydown", markActive, { capture: true });
  var lastTick = 0;
  function uiTick() {
    if (!userActive) return;
    var now = Date.now();
    if (now - lastTick < 70) return;
    lastTick = now;
    sfx("tick");
  }

  /* card tilt + cursor light (desktop pointers only) */
  function bindTilt(root) {
    $$(".card-a", root).forEach(function (a, idx) {
      var raf = 0, ev = null;
      function apply() {
        raf = 0;
        if (!ev) return;
        var r = a.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        a.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        a.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        if (!mqReduce.matches) {
          var k = a.parentNode.classList.contains("is-wide") ? 5 : 8;
          a.style.setProperty("--rx", ((0.5 - y) * k).toFixed(2) + "deg");
          a.style.setProperty("--ry", ((x - 0.5) * k * 1.2).toFixed(2) + "deg");
        }
      }
      a.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse" || !mqFine.matches) return;
        a.classList.add("is-tilting");
        Select.set(idx, "pointer");
      });
      a.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || !mqFine.matches) return;
        ev = e;
        if (!raf) raf = requestAnimationFrame(apply);
      });
      a.addEventListener("pointerleave", function (e) {
        ev = null;
        a.classList.remove("is-tilting");
        a.style.setProperty("--rx", "0deg");
        a.style.setProperty("--ry", "0deg");
        if (e.pointerType === "mouse") Select.release(idx);
      });
    });
  }

  /* ---------------- level select ---------------- */
  var Select = (function () {
    var cur = -1, mode = "";
    function cards() { return $$("#games-list .card-a"); }
    function set(i, how) {
      var list = cards();
      if (!list[i]) return;
      var changed = i !== cur;
      list.forEach(function (a, k) { a.classList.toggle("is-sel", k === i); });
      cur = i;
      mode = how;
      if (!changed) return;
      var a = list[i];
      a.classList.remove("is-fresh");
      void a.offsetWidth;
      a.classList.add("is-fresh");
      if (how === "pointer" || how === "key") { uiTick(); Field.boost(0.5, 420); }
      else if (how === "scroll") Field.boost(0.25, 300);
    }
    function release(i) {
      if (i !== cur || mode !== "pointer") return;
      var a = cards()[i];
      if (a && document.activeElement === a) return;
      if (a) a.classList.remove("is-sel");
      cur = -1;
    }
    function move(dir) {
      var list = cards();
      if (!list.length) return;
      if (cur < 0 || !list[cur]) { focusCard(list, 0); return; }
      var next = cur;
      if (dir === "left") next = (cur - 1 + list.length) % list.length;
      else if (dir === "right") next = (cur + 1) % list.length;
      else {
        var r0 = list[cur].getBoundingClientRect();
        var cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2, best = Infinity;
        list.forEach(function (a, k) {
          if (k === cur) return;
          var r = a.getBoundingClientRect();
          var dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
          if (dir === "up" ? dy > -10 : dy < 10) return;
          var score = Math.abs(dy) + Math.abs(dx) * 0.6;
          if (score < best) { best = score; next = k; }
        });
      }
      focusCard(list, next);
    }
    function focusCard(list, i) {
      set(i, "key");
      var a = list[i];
      try { a.focus({ preventScroll: true }); } catch (e) { a.focus(); }
      var r = a.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 20) {
        a.scrollIntoView({ block: "center", behavior: mqReduce.matches ? "auto" : "smooth" });
      }
    }
    function current() { return cards()[cur] || null; }
    /* phones: the card nearest the middle of the screen is the "selected" one */
    function watchScroll() {
      var pending = 0;
      function pick() {
        pending = 0;
        if (!mqCoarse.matches || mqFine.matches || document.body.classList.contains("is-locked")) return;
        var list = cards(), mid = window.innerHeight * 0.52, best = -1, bd = Infinity;
        list.forEach(function (a, k) {
          var r = a.getBoundingClientRect();
          if (r.bottom < 0 || r.top > window.innerHeight) return;
          var d = Math.abs(r.top + r.height / 2 - mid);
          if (d < bd) { bd = d; best = k; }
        });
        if (best >= 0 && bd < window.innerHeight * 0.32) set(best, "scroll");
        else if (cur >= 0 && mode === "scroll") { list.forEach(function (a) { a.classList.remove("is-sel"); }); cur = -1; }
      }
      window.addEventListener("scroll", function () { if (!pending) pending = requestAnimationFrame(pick); }, { passive: true });
      setTimeout(pick, 1400);
    }
    return { set: set, release: release, move: move, current: current, watchScroll: watchScroll };
  })();

  /* living background: a 3D starfield drifting toward you over a perspective floor.
     Idle = slow drift; Field.boost() spins it up into warp streaks (hover, select, launch).
     <=30fps, capped DPR, paused when hidden or while a sheet is open; one still frame under reduced motion. */
  var Field = (function () {
    var cv = null, ctx = null, W = 0, H = 0, DPR = 1, stars = [], running = false, paused = false;
    var last = 0, raf = 0, px = 0, py = 0, tx = 0, ty = 0, mobile = false;
    var warp = 0, warpTarget = 0, warpUntil = 0, floorPh = 0, tPrev = 0, clock = 0;
    var aurora = null;
    var FRAME = 1000 / 30;
    function rand(a, b) { return a + Math.random() * (b - a); }
    function mk(fresh) {
      return { x: rand(-1.25, 1.25), y: rand(-1.15, 0.25), z: fresh ? rand(0.85, 1) : rand(0.06, 1), pz: 0, tw: rand(0, 6.28), sp: rand(0.5, 1.4), hue: Math.random() < 0.18 ? 1 : 0 };
    }
    function seed() {
      var n = mobile ? 90 : Math.round(Math.min(230, Math.max(120, (W * H) / 7000)));
      stars = [];
      for (var i = 0; i < n; i++) { var s = mk(false); s.pz = s.z; stars.push(s); }
    }
    function resize() {
      if (!cv) return;
      W = window.innerWidth; H = window.innerHeight;
      mobile = W < 680;
      DPR = Math.min(window.devicePixelRatio || 1, W > 900 ? 1.5 : 1.25, 2);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      seed();
      draw(performance.now(), 0);
    }
    function draw(now, dt) {
      clock += dt;
      var t = clock;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      var target = now < warpUntil ? warpTarget : 0;
      warp += (target - warp) * (target > warp ? 0.22 : 0.07);
      if (warp < 0.002) warp = 0;
      ctx.clearRect(0, 0, W, H);
      var hz = H * (mobile ? 0.7 : 0.64) + py * 10;
      var fade = Math.max(0.35, 1 - (window.scrollY || 0) / (H * 1.2));
      var cx = W / 2 - px * 40, cy = hz - H * 0.2 + py * 12;
      var fx = W * 0.5, fy = H * 0.55;

      /* stars */
      var speed = 0.014 + warp * 1.25;
      var streak = warp > 0.04;
      ctx.lineCap = "round";
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.pz = s.z;
        s.z -= speed * dt * (0.6 + s.sp * 0.4);
        if (s.z <= 0.04) { stars[i] = s = mk(true); s.pz = s.z; continue; }
        var k = 1 / s.z;
        var x = cx + s.x * fx * k + px * 18 * (1 - s.z);
        var y = cy + s.y * fy * k + py * 10 * (1 - s.z);
        if (x < -20 || x > W + 20 || y < -20) { if (s.z < 0.5) { stars[i] = mk(true); stars[i].pz = stars[i].z; } continue; }
        if (y > hz - 2) continue;
        var near = 1 - s.z;
        var a = (0.18 + 0.7 * near) * (0.7 + 0.3 * Math.sin(t * s.sp * 1.6 + s.tw)) * Math.min(1, (hz - y) / 70);
        if (s.z > 0.92) a *= (1 - s.z) / 0.08; /* fade in from the deep */
        var col = s.hue ? "190,175,255," : "214,238,255,";
        var r = 0.45 + near * 1.5;
        if (streak) {
          var tail = Math.min(1, s.z + speed * (0.09 + warp * 0.12));
          var kp = 1 / tail;
          var x0 = cx + s.x * fx * kp, y0 = cy + s.y * fy * kp;
          ctx.strokeStyle = "rgba(" + col + Math.min(1, a * (1 + warp)).toFixed(3) + ")";
          ctx.lineWidth = r;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
        } else {
          ctx.fillStyle = "rgba(" + col + a.toFixed(3) + ")";
          ctx.fillRect(x, y, r, r);
        }
      }

      /* horizon hairline (brightens with warp) */
      var hb = fade * (1 + warp * 1.6);
      var hg = ctx.createLinearGradient(0, 0, W, 0);
      hg.addColorStop(0, "rgba(147,228,255,0)");
      hg.addColorStop(0.3, "rgba(147,228,255," + Math.min(1, 0.22 * hb).toFixed(3) + ")");
      hg.addColorStop(0.5, "rgba(200,190,255," + Math.min(1, 0.34 * hb).toFixed(3) + ")");
      hg.addColorStop(0.7, "rgba(147,228,255," + Math.min(1, 0.22 * hb).toFixed(3) + ")");
      hg.addColorStop(1, "rgba(147,228,255,0)");
      ctx.fillStyle = hg;
      ctx.fillRect(0, hz, W, 1);

      /* floor grid (rolls toward you, faster in warp) */
      floorPh = (floorPh + dt * (0.06 + warp * 1.5)) % 1;
      var vx = W / 2 - px * 60, floorH = H - hz;
      var g = ctx.createLinearGradient(0, hz, 0, H);
      g.addColorStop(0, "rgba(170,215,255,0)");
      g.addColorStop(0.35, "rgba(170,215,255," + (0.09 * fade * (1 + warp)).toFixed(3) + ")");
      g.addColorStop(1, "rgba(170,215,255," + Math.min(0.5, 0.2 * fade * (1 + warp)).toFixed(3) + ")");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1;
      ctx.beginPath();
      var cols = mobile ? 9 : 14, spread = W * (mobile ? 2.4 : 1.7);
      for (var c = -cols; c <= cols; c++) {
        var xb = vx + (c / cols) * spread;
        ctx.moveTo(vx + (xb - vx) * 0.02, hz + 1);
        ctx.lineTo(xb, H);
      }
      var rows = mobile ? 10 : 14;
      for (var rr = 0; rr < rows; rr++) {
        var d = (rr + floorPh) / rows;
        var yy = hz + floorH * Math.pow(d, 2.4);
        ctx.moveTo(0, Math.round(yy) + 0.5);
        ctx.lineTo(W, Math.round(yy) + 0.5);
      }
      ctx.stroke();

      /* parallax for the aurora layer (compositor-only transform) */
      if (aurora && !mobile) aurora.style.transform = "translate3d(" + (px * -16).toFixed(1) + "px," + (py * -10).toFixed(1) + "px,0)";
    }
    function loop(now) {
      raf = 0;
      if (!running || paused) return;
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME) return;
      var dt = Math.min(0.1, (now - (tPrev || now)) / 1000);
      tPrev = now; last = now;
      draw(now, dt);
    }
    function start() {
      if (running || mqReduce.matches || !ctx) return;
      running = true;
      tPrev = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    function init() {
      cv = $("#bg-field");
      aurora = $("#bg-aurora");
      if (!cv || !cv.getContext) return;
      ctx = cv.getContext("2d", { alpha: true });
      if (!ctx) return;
      resize();
      var rt = 0;
      window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 120); });
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        tx = (e.clientX / W) * 2 - 1; ty = (e.clientY / H) * 2 - 1;
      }, { passive: true });
      window.addEventListener("scroll", function () { if (!running) draw(performance.now(), 0); }, { passive: true });
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
      var onMq = function () { if (mqReduce.matches) { stop(); draw(performance.now(), 0); } else start(); };
      if (mqReduce.addEventListener) mqReduce.addEventListener("change", onMq);
      requestAnimationFrame(function () { cv.classList.add("on"); });
      start();
    }
    function pause(on) {
      paused = !!on;
      if (!paused && running && !raf) { tPrev = 0; raf = requestAnimationFrame(loop); }
    }
    function boost(level, ms) {
      if (mqReduce.matches || !ctx) return;
      var now = performance.now();
      if (now >= warpUntil) warpTarget = level; else warpTarget = Math.max(warpTarget, level);
      warpUntil = Math.max(warpUntil, now + ms);
    }
    return { init: init, pause: pause, boost: boost };
  })();

  /* ---------------- boot: title-screen intro ---------------- */
  var Boot = (function () {
    var el = null, done = false, timer = 0;
    function finish() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.classList.add("is-out");
      document.documentElement.classList.remove("tk-boot");
      Field.boost(1, 520);
      if (userActive) sfx("ding");
      setTimeout(function () { el.classList.add("is-gone"); }, 700);
      window.removeEventListener("keydown", onKey, true);
    }
    function onKey(e) {
      if (done) return;
      if (e.key === "Tab" || e.key === "Shift") return;
      e.preventDefault();
      finish();
    }
    function run() {
      el = $("#boot");
      if (!el) return;
      if (!document.documentElement.classList.contains("tk-boot")) { el.classList.add("is-gone"); done = true; return; }
      try { sessionStorage.setItem("tk_boot_v1", "1"); } catch (e) {}
      el.classList.add("is-run");
      el.addEventListener("pointerdown", function (e) { e.preventDefault(); finish(); });
      window.addEventListener("keydown", onKey, true);
      timer = setTimeout(finish, 1750);
    }
    function active() { return !done; }
    return { run: run, active: active };
  })();

  /* ---------------- launch: warp into the game ---------------- */
  var launching = false;
  function launch(href) {
    if (launching) return;
    launching = true;
    if (userActive) sfx("magic");
    var go = function () { location.href = href; };
    if (mqReduce.matches) {
      document.body.classList.add("is-launch-fade");
      setTimeout(go, 180);
      return;
    }
    document.body.classList.add("is-launching");
    Field.pause(false);
    Field.boost(1.6, 4000);
    setTimeout(go, 560);
  }
  window.addEventListener("pageshow", function (e) {
    if (!launching && !e.persisted) return;
    launching = false;
    document.body.classList.remove("is-launching", "is-launch-fade");
    if (!$(".sheet-wrap.open")) Field.pause(false);
  });

  /* ---------------- juice: tap ripples + magnetic settings button ---------------- */
  function bindJuice() {
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" || mqReduce.matches) return;
      var host = e.target.closest && e.target.closest(".card-a, .btn, .settings-trigger, .btn-icon, .part-btn, .seg > button");
      if (!host) return;
      var r = host.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 1.2;
      var dot = document.createElement("span");
      dot.className = "tap-ripple";
      dot.style.width = dot.style.height = size + "px";
      dot.style.left = (e.clientX - r.left - size / 2) + "px";
      dot.style.top = (e.clientY - r.top - size / 2) + "px";
      host.appendChild(dot);
      setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 650);
    }, { passive: true });

    var mag = $("#btn-open-profile");
    if (!mag) return;
    var raf = 0, ev = null;
    function apply() {
      raf = 0;
      if (!ev) return;
      var r = mag.getBoundingClientRect();
      var dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
      mag.style.setProperty("--mgx", Math.max(-7, Math.min(7, dx * 0.14)).toFixed(1) + "px");
      mag.style.setProperty("--mgy", Math.max(-5, Math.min(5, dy * 0.3)).toFixed(1) + "px");
    }
    mag.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !mqFine.matches || mqReduce.matches) return;
      ev = e;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    mag.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") uiTick(); });
    mag.addEventListener("pointerleave", function () {
      ev = null;
      mag.style.setProperty("--mgx", "0px");
      mag.style.setProperty("--mgy", "0px");
    });
  }

  /* ---------------- keyboard: arrows pick a game, Enter opens it ---------------- */
  function bindKeys() {
    var DIRS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
    document.addEventListener("keydown", function (e) {
      if (Boot.active() || launching || e.altKey || e.ctrlKey || e.metaKey) return;
      if ($(".sheet-wrap.open")) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (DIRS[e.key]) {
        e.preventDefault();
        Select.move(DIRS[e.key]);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        var inCard = t && t.classList && t.classList.contains("card-a");
        if (!inCard && t && t !== document.body && t.closest && t.closest("a, button")) return;
        var cur = Select.current();
        if (!cur) return;
        e.preventDefault();
        cur.click();
      }
    });
  }

  /* ---------------- sheets ---------------- */
  var lastFocus = null;
  function lock(on) { document.body.classList.toggle("is-locked", on); Field.pause(on); }
  function openSheet(el, focusSel) {
    lastFocus = document.activeElement;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    lock(true);
    setTimeout(function () {
      var f = focusSel ? $(focusSel, el) : null;
      (f || $(".sheet-close", el)).focus({ preventScroll: true });
    }, 60);
  }
  function closeSheet(el) {
    if (!el.classList.contains("open")) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
    if (!$(".sheet-wrap.open")) lock(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function trapTab(e, el) {
    if (e.key !== "Tab") return;
    var items = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', el)
      .filter(function (n) { return n.offsetParent !== null; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* intro */
  function openIntro(slug) {
    var g = GAMES.filter(function (x) { return x.slug === slug; })[0];
    if (!g) return;
    $("#intro-sheet").setAttribute("data-slug", g.slug);
    $("#intro-art").innerHTML = window.renderLaPlumeGameArt ? window.renderLaPlumeGameArt(g, "i") : g.art;
    $("#intro-num").textContent = g.n;
    $("#intro-title").textContent = g.title;
    $("#intro-meta").textContent = g.meta;
    $("#intro-rules").innerHTML = (g.rules || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("");
    $("#intro-start").setAttribute("href", g.path);
    sfx("tick");
    openSheet($("#intro-sheet"), "#intro-start");
  }

  /* settings */
  var draft = null;
  function renderParts() {
    var grid = $("#part-grid");
    var blocked = draft.blockedParts;
    grid.innerHTML = bodyParts().map(function (part) {
      var on = blocked.indexOf(part) !== -1;
      var rel = PART_REL[part];
      var hidden = rel && rel.indexOf(draft.relation) === -1;
      return '<button type="button" class="part-btn' + (hidden ? " is-rel-hidden" : "") + '" data-part="' + esc(part) + '" aria-pressed="' + on + '"' +
        (hidden ? ' title="当前关系下本来就不会出现"' : "") + ">" + esc(part) + "</button>";
    }).join("");
    $("#blocked-count").textContent = blocked.length ? blocked.length + " 处" : "没有";
    $$(".part-btn", grid).forEach(function (b) {
      b.addEventListener("click", function () {
        var part = b.getAttribute("data-part");
        var i = draft.blockedParts.indexOf(part);
        if (i === -1) {
          if (draft.blockedParts.length >= bodyParts().length - 1) { toast("至少留一个能挠的地方"); return; }
          draft.blockedParts.push(part);
        } else {
          draft.blockedParts.splice(i, 1);
        }
        sfx("tick");
        renderParts();
        persist();
      });
    });
  }
  function renderTools() {
    var ul = $("#tool-list");
    ul.innerHTML = draft.tools.map(function (t, idx) {
      var lv = [1, 2, 3].map(function (l) {
        return '<button type="button" role="radio" data-lv="' + l + '" aria-checked="' + (t.cruelty === l) + '">' + LEVEL[l] + "</button>";
      }).join("");
      return '<li class="tool-row" data-idx="' + idx + '"><span class="name">' + esc(t.name) + "</span>" +
        '<div class="seg" role="radiogroup" aria-label="' + esc(t.name) + ' 的档位">' + lv + "</div>" +
        '<button type="button" class="del" aria-label="删掉 ' + esc(t.name) + '">' + X_ICON + "</button></li>";
    }).join("");
    $("#tool-count").textContent = draft.tools.length + " 件";
    $$(".tool-row", ul).forEach(function (row) {
      var idx = Number(row.getAttribute("data-idx"));
      $$("[data-lv]", row).forEach(function (b) {
        b.addEventListener("click", function () {
          draft.tools[idx].cruelty = Number(b.getAttribute("data-lv"));
          sfx("tick");
          renderTools();
          persist();
        });
      });
      $(".del", row).addEventListener("click", function () {
        if (draft.tools.length <= 1) { toast("至少留一件工具"); return; }
        draft.tools.splice(idx, 1);
        renderTools();
        persist();
      });
    });
  }
  function addTool() {
    var input = $("#prof-tool-input");
    var name = input.value.trim();
    if (!name) { input.focus(); return; }
    if (draft.tools.some(function (t) { return t.name === name; })) { toast("已经有「" + name + "」了"); return; }
    draft.tools.push({ name: name, cruelty: Number($("#prof-tool-level").value) || 2 });
    input.value = "";
    sfx("ding");
    renderTools();
    persist();
  }
  function renderRelation() {
    $$(".rel-seg [data-rel]").forEach(function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-rel") === draft.relation));
    });
    $("#rel-hint").textContent = REL_HINT[draft.relation];
    $("#row-spank").hidden = draft.relation !== "couple";
  }
  function hydrateProfile() {
    $("#prof-victim").value = draft.victim;
    $("#prof-master").value = draft.master;
    $("#prof-massager").checked = draft.massager;
    $("#prof-spank").checked = draft.spank;
    $("#prof-sound").checked = draft.soundEnabled;
    renderRelation();
    renderParts();
    renderTools();
  }
  function persist() {
    if (!draft) return;
    draft.victim = $("#prof-victim").value.trim();
    draft.master = $("#prof-master").value.trim();
    var saved = saveProfile({
      victim: draft.victim,
      master: draft.master,
      relation: draft.relation,
      tools: draft.tools.map(function (t) { return { name: t.name, cruelty: t.cruelty }; }),
      blockedParts: draft.blockedParts.slice(),
      massager: draft.massager,
      spank: draft.spank,
    });
    try { if (PS && typeof PS.setRelation === "function") PS.setRelation(draft.relation); } catch (e) {}
    renderSummary(saved && saved.relation ? saved : draft);
  }
  function openProfile() {
    draft = loadProfile();
    hydrateProfile();
    openSheet($("#profile-sheet"), "#prof-victim");
  }
  function closeProfile() {
    persist();
    closeSheet($("#profile-sheet"));
  }

  function bindSheets() {
    var intro = $("#intro-sheet");
    var prof = $("#profile-sheet");
    $$("[data-close-intro]", intro).forEach(function (b) { b.addEventListener("click", function () { closeSheet(intro); }); });
    $$("[data-close-profile]", prof).forEach(function (b) { b.addEventListener("click", closeProfile); });
    $("#intro-start").addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      launch($("#intro-start").getAttribute("href"));
    });
    intro.addEventListener("keydown", function (e) { trapTab(e, intro); });
    prof.addEventListener("keydown", function (e) { trapTab(e, prof); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || launching) return;
      if (prof.classList.contains("open")) closeProfile();
      else if (intro.classList.contains("open")) closeSheet(intro);
    });

    $("#btn-open-profile").addEventListener("click", openProfile);
    $("#btn-lobby-sound").addEventListener("click", function () {
      var on = $("#btn-lobby-sound").dataset.sound !== "on";
      setSound(on);
    });
    ["#prof-victim", "#prof-master"].forEach(function (sel) {
      $(sel).addEventListener("change", persist);
      $(sel).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } });
    });
    $("#btn-swap-roles").addEventListener("click", function () {
      var a = $("#prof-victim").value, b = $("#prof-master").value;
      $("#prof-victim").value = b;
      $("#prof-master").value = a;
      sfx("tick");
      persist();
      toast("已互换：" + (b.trim() || "玩家1") + " 是被挠方");
    });
    $$(".rel-seg [data-rel]").forEach(function (b) {
      b.addEventListener("click", function () {
        draft.relation = b.getAttribute("data-rel");
        sfx("tick");
        renderRelation();
        renderParts();
        persist();
      });
    });
    $("#btn-add-tool").addEventListener("click", addTool);
    $("#prof-tool-input").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addTool(); } });
    $("#prof-massager").addEventListener("change", function (e) { draft.massager = e.target.checked; persist(); });
    $("#prof-spank").addEventListener("change", function (e) { draft.spank = e.target.checked; persist(); });
    $("#prof-sound").addEventListener("change", function (e) { draft.soundEnabled = e.target.checked; setSound(e.target.checked); });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    try { Field.init(); } catch (e) {}
    renderList();
    bindSheets();
    bindKeys();
    bindJuice();
    Select.watchScroll();
    var p = loadProfile();
    renderSummary(p);
    syncSound(p.soundEnabled);
    Boot.run();

    var h = location.hash;
    if (h === "#settings") openProfile();
    else if (h.indexOf("#intro-") === 0) openIntro(h.slice(7));

    window.addEventListener("pageshow", function () { var q = loadProfile(); renderSummary(q); syncSound(q.soundEnabled); });
    window.addEventListener("storage", function () { renderSummary(loadProfile()); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
