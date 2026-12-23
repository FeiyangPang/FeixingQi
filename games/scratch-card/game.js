"use strict";

/* ==========================================================================
 *  《鎏金刮刮乐 · 秘境盲盒卡》 (La Plume d'Or · Foil Blind Box III)
 *  拉丝香槟金箔 Canvas 擦除 · 搓牌眯角偷瞄 · 贪婪翻倍押注 · 三冠加冕
 * ========================================================================== */
(function () {
  const SLUG = "scratch-card";
  const FOIL_RES = 200;        // 恒定高精度金箔内部分辨率，免疫窗口缩放丢失进度
  const BRUSH_RADIUS = 23;     // 指尖擦刮半径
  const PEEK_THRESHOLD = 0.16; // 擦开 16% 触发「搓牌眯角 · 揭开此格」
  const SNAP_THRESHOLD = 0.52; // 擦开 52% 自动全开结算

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const SIZE_LABELS = {
    3: "3×3 微醺速战 · 9 格",
    4: "4×4 经典盲盒 · 16 格",
    5: "5×5 恶魔深渊 · 25 格",
  };

  const DENSITY_META = {
    gentle: { name: "温柔福利", tier: 0 },
    balanced: { name: "刺激均衡", tier: 1 },
    deadly: { name: "步步陷阱", tier: 2 },
  };

  // 每档尺寸 × 密度的精确底印配比（每张卡严格保底 >= 3 顶皇冠！）
  const DECK_RECIPES = {
    3: {
      gentle:   { crown: 4, shield: 1, clairvoyance: 1, safe: 1, tickle: 1, truth: 1, burst: 0 },
      balanced: { crown: 3, shield: 1, clairvoyance: 1, safe: 1, tickle: 1, truth: 1, burst: 1 },
      deadly:   { crown: 3, shield: 0, clairvoyance: 1, safe: 0, tickle: 2, truth: 1, burst: 2 },
    },
    4: {
      gentle:   { crown: 5, shield: 2, clairvoyance: 2, safe: 3, tickle: 2, truth: 1, burst: 1 },
      balanced: { crown: 4, shield: 1, clairvoyance: 2, safe: 2, tickle: 3, truth: 2, burst: 2 },
      deadly:   { crown: 3, shield: 1, clairvoyance: 1, safe: 1, tickle: 4, truth: 3, burst: 3 },
    },
    5: {
      gentle:   { crown: 6, shield: 3, clairvoyance: 3, safe: 5, tickle: 4, truth: 2, burst: 2 },
      balanced: { crown: 5, shield: 2, clairvoyance: 2, safe: 3, tickle: 5, truth: 4, burst: 4 },
      deadly:   { crown: 4, shield: 1, clairvoyance: 2, safe: 2, tickle: 7, truth: 4, burst: 5 },
    },
  };

  const SEAL_TYPES = {
    crown: {
      key: "crown",
      name: "金羽皇冠",
      sub: "集满3冠即胜",
      pip: "♛",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 23L7.5 10l6 5.5L16 7l2.5 8.5L24.5 10 27 23H5z" fill="currentColor" fill-opacity=".35"/><line x1="6" y1="26.5" x2="26" y2="26.5" stroke-width="2.2"/><circle cx="16" cy="6" r="1.4" fill="currentColor"/></svg>`,
    },
    tickle: {
      key: "tickle",
      name: "痒刑羽印",
      sub: "速决短罚",
      pip: "✕",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M26 5.5C19.8 6.2 13.8 11 11 18.2L7 27"/><path d="M24.2 12c-3.4 1.8-6.8 2.8-10.6 2.8"/><path d="M20.2 17.8c-2.6 1-5.1 1.4-7.8 1.2"/><path d="M25.5 6c-.6 6.2-4.9 13.6-13.2 15.6L9.5 23" fill="currentColor" fill-opacity=".22"/></svg>`,
    },
    truth: {
      key: "truth",
      name: "真言唇印",
      sub: "私密逼供",
      pip: "◈",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16c3.2-3.8 6.4-4.8 9-2.8 1.2.9 1.8.9 2.5.9s1.3 0 2.5-.9c2.6-2 5.8-1 9 2.8-3.4 4.8-7.2 6.8-11.5 6.8S7.9 20.8 4.5 16z" fill="currentColor" fill-opacity=".28"/><path d="M5 16c4 .8 7.6 1.2 11 1.2S23 16.8 27 16"/></svg>`,
    },
    burst: {
      key: "burst",
      name: "赤金连爆印",
      sub: "连炸邻格",
      pip: "✹",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="16 3.5 19.5 11 27.5 8.5 22.5 15.5 28.5 21.5 20.2 21.2 18 28.5 14 21.5 5.5 23.5 10.5 16.2 4.5 10.5 12.6 11.2 16 3.5" fill="currentColor" fill-opacity=".34"/></svg>`,
    },
    shield: {
      key: "shield",
      name: "免死护盾印",
      sub: "抵消一劫",
      pip: "❖",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4l10 4v7.8c0 6-4.3 10.5-10 12.5-5.7-2-10-6.5-10-12.5V8l10-4z" fill="currentColor" fill-opacity=".26"/><path d="M11.8 16.2l2.8 2.8 5.6-5.6"/></svg>`,
    },
    clairvoyance: {
      key: "clairvoyance",
      name: "透视金瞳印",
      sub: "显影暗格3s",
      pip: "◉",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 16S8.5 8.5 16 8.5 28.5 16 28.5 16 23.5 23.5 16 23.5 3.5 16 3.5 16z" fill="currentColor" fill-opacity=".2"/><circle cx="16" cy="16" r="4.2"/><circle cx="16" cy="16" r="1.6" fill="currentColor"/></svg>`,
    },
    safe: {
      key: "safe",
      name: "平安空羽印",
      sub: "风平浪静",
      pip: "◇",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8c-6.5 1.2-11.5 6.2-13.5 13l-2 5 7-2.5c5.5-2.2 8.8-7.5 8.5-15.5z" fill="currentColor" fill-opacity=".18"/><path d="M9.5 23.5L19 13"/></svg>`,
    },
  };

  const GAME_DEFAULTS = {
    gridSize: 4,
    density: "balanced",
    greedyDefault: false,
    winReward: "对方请喝最贵的奶茶 / 吃大餐",
  };

  let gameCfg = Object.assign({}, GAME_DEFAULTS);
  let state = null;
  let lastScratchSoundAt = 0;

  // 金粉粒子池
  const sparks = [];
  let sparkRaf = null;

  /* ---------------- 桥接 LaPlume 共享核心 ---------------- */
  const LP = () => window.LaPlume || {};
  const Audio = () => (LP().AudioFX || {});
  const Store = () => (LP().ProfileStore || {});
  const Bio = () => (LP().Biomech || {});

  function playSfx(method, fallback = "tick") {
    const a = Audio();
    if (typeof a[method] === "function") a[method]();
    else if (typeof a[fallback] === "function") a[fallback]();
  }

  function vibrate(p) {
    const h = LP().haptic;
    if (typeof h === "function") h(p);
    else if (navigator.vibrate) {
      try { navigator.vibrate(p); } catch (e) {}
    }
  }

  function esc(s) {
    if (Bio().esc) return Bio().esc(s);
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- 设置界面加载与持久化 ---------------- */
  function syncSoundButtons() {
    const on = Audio().enabled !== false;
    ["#btn-sound", "#btn-setup-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", on ? "on" : "off");
    });
  }

  function loadSettingsToUI() {
    const shared = Store().loadShared ? Store().loadShared() : {};
    const saved = Store().loadGame ? Store().loadGame(SLUG, GAME_DEFAULTS) : GAME_DEFAULTS;

    gameCfg = {
      gridSize: [3, 4, 5].includes(Number(saved.gridSize)) ? Number(saved.gridSize) : 4,
      density: DENSITY_META[saved.density] ? saved.density : "balanced",
      greedyDefault: Boolean(saved.greedyDefault),
      winReward: saved.winReward || GAME_DEFAULTS.winReward,
    };

    $("#input-victim").value = shared.victim || "宝贝";
    $("#input-master").value = shared.master || "主人";
    $("#input-massager").checked = shared.massager !== false;
    $("#input-spank").checked = Boolean(shared.spank);
    $("#input-ultimate").value = shared.ultimate || "";

    $("#input-greedy-default").checked = gameCfg.greedyDefault;
    $("#input-win-reward").value = gameCfg.winReward;

    const toolCount = Array.isArray(shared.tools) ? shared.tools.length : 6;
    const postureCount = Array.isArray(shared.postures) ? shared.postures.length : 26;
    $("#shared-arsenal-pill").textContent = `已同步 ${toolCount} 件器具 · ${postureCount} 种姿态`;

    selectSizeCard(gameCfg.gridSize, false);
    selectDensityCard(gameCfg.density, false);
    syncSoundButtons();
    refreshSetupSummary();
  }

  function selectSizeCard(sz, save = true) {
    gameCfg.gridSize = Number(sz);
    $$("#size-grid .opt-card").forEach((btn) => {
      const active = Number(btn.dataset.size) === gameCfg.gridSize;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
    refreshSetupSummary();
  }

  function selectDensityCard(den, save = true) {
    if (!DENSITY_META[den]) return;
    gameCfg.density = den;
    $$("#density-grid .opt-card").forEach((btn) => {
      const active = btn.dataset.density === den;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
    refreshSetupSummary();
  }

  function persistSettings() {
    const victim = ($("#input-victim").value || "").trim() || "宝贝";
    const master = ($("#input-master").value || "").trim() || "主人";
    const massager = $("#input-massager").checked;
    const spank = $("#input-spank").checked;
    const ultimate = ($("#input-ultimate").value || "").trim();

    if (Store().saveShared) {
      Store().saveShared({ victim, master, massager, spank, ultimate });
    }

    gameCfg.greedyDefault = $("#input-greedy-default").checked;
    gameCfg.winReward = ($("#input-win-reward").value || "").trim() || GAME_DEFAULTS.winReward;

    if (Store().saveGame) {
      Store().saveGame(SLUG, gameCfg);
    }
  }

  function refreshSetupSummary() {
    const victim = ($("#input-victim").value || "").trim() || "宝贝";
    const master = ($("#input-master").value || "").trim() || "主人";
    $("#sum-victim").textContent = victim;
    $("#sum-master").textContent = master;
    $("#sum-size").textContent = SIZE_LABELS[gameCfg.gridSize];
    $("#sum-density").textContent = DENSITY_META[gameCfg.density].name;
    $("#sum-greedy").textContent = $("#input-greedy-default").checked
      ? "首格自动加持翻倍印"
      : "局内自由点亮";
    $("#sum-reward").textContent = ($("#input-win-reward").value || "").trim() || GAME_DEFAULTS.winReward;
  }

  /* ---------------- 鎏金拉丝涂层绘制与金粉粒子引擎 ---------------- */
  function paintLuxuryChampagneFoil(canvas, indexNum) {
    canvas.width = FOIL_RES;
    canvas.height = FOIL_RES;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.globalCompositeOperation = "source-over";

    // 1. 多层香槟金属折光渐变
    const grad = ctx.createLinearGradient(0, 0, FOIL_RES, FOIL_RES);
    grad.addColorStop(0.0, "#7f5b1f");
    grad.addColorStop(0.22, "#cea555");
    grad.addColorStop(0.42, "#f7e2a6");
    grad.addColorStop(0.52, "#fff7dc");
    grad.addColorStop(0.68, "#cfa453");
    grad.addColorStop(0.86, "#8c6624");
    grad.addColorStop(1.0, "#d8b469");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FOIL_RES, FOIL_RES);

    // 2. 细腻金属拉丝横纹
    for (let y = 0; y < FOIL_RES; y += 2) {
      ctx.fillStyle =
        y % 4 === 0
          ? "rgba(255, 250, 232, 0.085)"
          : "rgba(58, 36, 8, 0.095)";
      ctx.fillRect(0, y, FOIL_RES, 1);
    }

    // 3. 斜向丝绸高光扫带
    const sheen = ctx.createLinearGradient(0, FOIL_RES * 0.15, FOIL_RES, FOIL_RES * 0.85);
    sheen.addColorStop(0.35, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.5, "rgba(255, 252, 240, 0.24)");
    sheen.addColorStop(0.65, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, FOIL_RES, FOIL_RES);

    // 4. 压印内边框与钢印菱章
    ctx.strokeStyle = "rgba(86, 56, 14, 0.36)";
    ctx.lineWidth = 2;
    ctx.strokeRect(11, 11, FOIL_RES - 22, FOIL_RES - 22);

    ctx.strokeStyle = "rgba(255, 250, 234, 0.42)";
    ctx.lineWidth = 1;
    ctx.strokeRect(13, 13, FOIL_RES - 26, FOIL_RES - 26);

    // 中央浮雕菱形金羽印
    const cx = FOIL_RES / 2;
    const cy = FOIL_RES / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(84, 54, 12, 0.35)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(28, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(-28, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = "rgba(78, 50, 12, 0.34)";
    ctx.font = "600 18px 'Cormorant Garamond', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(indexNum).padStart(2, "0"), 0, 1);
    ctx.restore();
  }

  function scratchStroke(cell, x0, y0, x1, y1) {
    const ctx = cell.ctx;
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = BRUSH_RADIUS * 2;

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // 边缘毛刺柔化质感
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.beginPath();
    ctx.arc(x1, y1, BRUSH_RADIUS * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function measureScratchedRatio(cell) {
    const ctx = cell.ctx;
    if (!ctx) return 0;
    const data = ctx.getImageData(0, 0, FOIL_RES, FOIL_RES).data;
    let cleared = 0;
    let total = 0;
    // 步长 6px 均匀网格采样（约 1156 个点，耗时 < 0.06ms）
    const step = 6;
    for (let y = 8; y < FOIL_RES - 8; y += step) {
      for (let x = 8; x < FOIL_RES - 8; x += step) {
        const alpha = data[(y * FOIL_RES + x) * 4 + 3];
        total++;
        if (alpha < 96) cleared++;
      }
    }
    return total > 0 ? cleared / total : 0;
  }

  function spawnGoldSparks(clientX, clientY, count = 5, palette = "gold") {
    const plaque = $("#sc-card-plaque");
    const spCanvas = $("#spark-canvas");
    if (!plaque || !spCanvas) return;
    const rect = plaque.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (spCanvas.width !== Math.round(rect.width * dpr) || spCanvas.height !== Math.round(rect.height * dpr)) {
      spCanvas.width = Math.round(rect.width * dpr);
      spCanvas.height = Math.round(rect.height * dpr);
    }

    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const colors =
      palette === "ruby"
        ? ["#ff8aa3", "#ffbe78", "#ff5c7c", "#fff0d2"]
        : ["#fff6d6", "#f5d380", "#d4af6a", "#ffe7a8"];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (palette === "ruby" ? 1.5 : 0.8) + Math.random() * 2.8;
      sparks.push({
        x: lx,
        y: ly,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.6,
        r: 1.3 + Math.random() * 2.2,
        life: 1,
        decay: 0.032 + Math.random() * 0.028,
        color: colors[i % colors.length],
      });
    }

    if (!sparkRaf) {
      sparkRaf = requestAnimationFrame(stepSparks);
    }
  }

  function stepSparks() {
    const spCanvas = $("#spark-canvas");
    if (!spCanvas) {
      sparkRaf = null;
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = spCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, spCanvas.width / dpr, spCanvas.height / dpr);

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.09;
      p.vx *= 0.96;
      p.life -= p.decay;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (sparks.length > 0) {
      sparkRaf = requestAnimationFrame(stepSparks);
    } else {
      sparkRaf = null;
    }
  }

  /* ---------------- 盲盒卡面生成与交互 ---------------- */
  function createCardState() {
    const shared = Store().loadShared ? Store().loadShared() : {};
    const size = gameCfg.gridSize;
    const recipe = DECK_RECIPES[size][gameCfg.density];
    const deck = [];
    Object.keys(recipe).forEach((typeKey) => {
      for (let i = 0; i < recipe[typeKey]; i++) deck.push(typeKey);
    });
    const shuffled = shuffle(deck);

    const cells = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const type = shuffled[idx] || "safe";
        cells.push({
          idx,
          r,
          c,
          type,
          scratchedRatio: 0,
          started: false,
          peeking: false,
          revealed: false,
          greedyLocked: false,
          el: null,
          canvas: null,
          ctx: null,
          snapBtn: null,
        });
      }
    }

    return {
      victim: (shared.victim || "宝贝").trim() || "宝贝",
      master: (shared.master || "主人").trim() || "主人",
      winReward: gameCfg.winReward || GAME_DEFAULTS.winReward,
      size,
      density: gameCfg.density,
      tier: DENSITY_META[gameCfg.density].tier,
      cells,
      crowns: 0,
      shields: 0,
      greedyArmed: Boolean(gameCfg.greedyDefault),
      resolveQueue: [],
      resolving: false,
      finished: false,
    };
  }

  function buildCardDOM() {
    const grid = $("#sc-grid");
    grid.innerHTML = "";
    grid.style.setProperty("--cols", String(state.size));
    grid.classList.remove("grid-3", "grid-4", "grid-5");
    grid.classList.add(`grid-${state.size}`);

    document.body.classList.remove("tier-ambient-0", "tier-ambient-1", "tier-ambient-2");
    document.body.classList.add(`tier-ambient-${state.tier}`);

    state.cells.forEach((cell, i) => {
      const meta = SEAL_TYPES[cell.type];
      const cellEl = document.createElement("div");
      cellEl.className = `sc-cell is-${cell.type}`;
      cellEl.setAttribute("role", "gridcell");

      // 底层宝石珐琅印记 + 四角微雕花色（支持搓牌眯角！）
      const underlay = document.createElement("div");
      underlay.className = `sc-underlay type-${cell.type}`;
      underlay.innerHTML =
        `<span class="corner-pip tl">${meta.pip}</span>` +
        `<span class="corner-pip tr">${meta.pip}</span>` +
        `<span class="corner-pip bl">${meta.pip}</span>` +
        `<span class="corner-pip br">${meta.pip}</span>` +
        `<div class="seal-svg-wrap">${meta.svg}</div>` +
        `<strong class="seal-name">${esc(meta.name)}</strong>` +
        `<span class="seal-sub" data-sub>${esc(meta.sub)}</span>`;

      const canvas = document.createElement("canvas");
      canvas.className = "foil-canvas";
      paintLuxuryChampagneFoil(canvas, i + 1);

      cell.el = cellEl;
      cell.canvas = canvas;
      cell.ctx = canvas.getContext("2d", { willReadFrequently: true });
      cell.subEl = underlay.querySelector("[data-sub]");

      cellEl.appendChild(underlay);
      cellEl.appendChild(canvas);
      bindFoilPointerEvents(cell);
      grid.appendChild(cellEl);
    });
  }

  function lockGreedyOnFirstTouch(cell) {
    if (cell.started || cell.revealed) return;
    cell.started = true;
    if (state.greedyArmed) {
      cell.greedyLocked = true;
      state.greedyArmed = false;

      const tag = document.createElement("span");
      tag.className = "cell-greedy-tag";
      tag.textContent = "翻倍 ×2";
      cell.el.appendChild(tag);

      if (cell.type === "crown" && cell.subEl) {
        cell.subEl.textContent = "贪婪双冠 +2！";
      }
      updateHUD();
      setToast("【贪婪翻倍印】已烙入此格！若为皇冠直夺 2 顶，若为陷阱刑期 ×1.8！", "gold");
    }
  }

  function bindFoilPointerEvents(cell) {
    const canvas = cell.canvas;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let strokeDist = 0;

    function toFoilCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * FOIL_RES;
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * FOIL_RES;
      return { x, y };
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (cell.revealed || state.finished || state.resolving) return;
      e.preventDefault();
      dragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

      lockGreedyOnFirstTouch(cell);
      const pt = toFoilCoords(e);
      lastX = pt.x;
      lastY = pt.y;
      strokeDist = 0;

      scratchStroke(cell, pt.x, pt.y, pt.x + 0.5, pt.y + 0.5);
      spawnGoldSparks(e.clientX, e.clientY, 4);
      playFoilSoundThrottled();
      evaluateCellScratchProgress(cell, e.clientX, e.clientY);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!dragging || cell.revealed || state.finished || state.resolving) return;
      e.preventDefault();
      const pt = toFoilCoords(e);
      const d = Math.hypot(pt.x - lastX, pt.y - lastY);
      if (d < 2) return;

      scratchStroke(cell, lastX, lastY, pt.x, pt.y);
      lastX = pt.x;
      lastY = pt.y;
      strokeDist += d;

      spawnGoldSparks(e.clientX, e.clientY, 3);
      playFoilSoundThrottled();

      if (strokeDist >= 18) {
        strokeDist = 0;
        evaluateCellScratchProgress(cell, e.clientX, e.clientY);
      }
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (!cell.revealed && !state.finished) {
        evaluateCellScratchProgress(cell, e.clientX, e.clientY);
      }
    };

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
  }

  function playFoilSoundThrottled() {
    const now = performance.now();
    if (now - lastScratchSoundAt < 72) return;
    lastScratchSoundAt = now;
    playSfx("foilScratch", "tick");
    vibrate(5);
  }

  function evaluateCellScratchProgress(cell, clientX, clientY) {
    if (cell.revealed || state.finished) return;
    const ratio = measureScratchedRatio(cell);
    cell.scratchedRatio = ratio;

    if (ratio >= SNAP_THRESHOLD) {
      snapRevealCell(cell, clientX, clientY);
      return;
    }

    if (ratio >= PEEK_THRESHOLD && !cell.peeking) {
      cell.peeking = true;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-snap-open";
      btn.textContent = "揭开此格";
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (cell.revealed || state.finished || state.resolving) return;
        const r = cell.el.getBoundingClientRect();
        snapRevealCell(cell, r.left + r.width / 2, r.top + r.height / 2);
      });
      cell.snapBtn = btn;
      cell.el.appendChild(btn);
      setToast("搓牌眯角中…可继续擦至 52% 全开，或直接轻点「揭开此格」！");
    }
  }

  function snapRevealCell(cell, clientX, clientY, fromChain = false) {
    if (cell.revealed || state.finished) return;

    if (!cell.started && !fromChain) {
      lockGreedyOnFirstTouch(cell);
    }

    cell.revealed = true;
    if (cell.snapBtn) {
      cell.snapBtn.remove();
      cell.snapBtn = null;
    }
    const xray = cell.el.querySelector(".xray-ghost");
    if (xray) xray.remove();

    cell.el.classList.add("revealed");

    const rect = cell.el.getBoundingClientRect();
    const cx = clientX || rect.left + rect.width / 2;
    const cy = clientY || rect.top + rect.height / 2;
    const palette =
      cell.type === "tickle" || cell.type === "burst" ? "ruby" : "gold";
    spawnGoldSparks(cx, cy, 20, palette);

    enqueueResolution(cell, fromChain);
  }

  /* ---------------- 顺序结算队列（支持赤金连爆链式触发） ---------------- */
  function enqueueResolution(cell, fromChain = false) {
    state.resolveQueue.push({ cell, fromChain });
    if (!state.resolving) {
      drainResolutionQueue();
    }
  }

  async function drainResolutionQueue() {
    if (state.resolving) return;
    state.resolving = true;

    try {
      while (state.resolveQueue.length > 0 && !state.finished) {
        const { cell, fromChain } = state.resolveQueue.shift();
        await resolveSealEffect(cell, fromChain);
        updateHUD();
        if (checkGrandVictory()) break;
        checkCardExhausted();
      }
    } finally {
      state.resolving = false;
    }
  }

  async function triggerCardSurrender() {
    state.finished = true;
    state.resolveQueue.length = 0;
    const shared = Store().loadShared ? Store().loadShared() : {};
    if (Bio().showSurrender) {
      await Bio().showSurrender({
        victim: state.victim,
        ultimate: shared.ultimate || "",
        replayText: "重开新盲盒",
        lobbyHref: "../../index.html",
        onReplay: () => returnToSetup(),
      });
    }
  }

  async function resolveSealEffect(cell, fromChain) {
    const B = Bio();
    const greedy = cell.greedyLocked;
    const mult = greedy ? 1.8 : 1.0;

    // 1. 金羽皇冠
    if (cell.type === "crown") {
      const add = greedy ? 2 : 1;
      state.crowns = Math.min(3, state.crowns + add);
      playSfx(add === 2 ? "fanfare" : "success");
      vibrate([20, 35, 25]);
      updateHUD();
      setToast(
        add === 2
          ? `【贪婪暴击 · 双冠加冕】单格直接斩获 2 顶金羽皇冠！（当前 ${state.crowns}/3）`
          : `刮出【金羽皇冠】+1！（当前 ${state.crowns}/3 顶皇冠）`,
        "gold"
      );
      return;
    }

    // 2. 免死护盾印
    if (cell.type === "shield") {
      state.shields++;
      playSfx("magic", "ding");
      vibrate(18);
      updateHUD();
      setToast(
        `刮出【免死护盾印】！护盾 +1（当前 ${state.shields} 枚，将自动抵消下一次陷阱刑罚）`,
        "gold"
      );
      return;
    }

    // 3. 透视金瞳印
    if (cell.type === "clairvoyance") {
      playSfx("radarPing", "magic");
      vibrate(18);
      triggerClairvoyancePeek();
      return;
    }

    // 4. 平安空羽印
    if (cell.type === "safe") {
      playSfx("ding");
      setToast(
        greedy
          ? "刮出【平安空羽印】· 贪婪翻倍印落于空羽，有惊无险安全过关！"
          : "刮出【平安空羽印】· 风平浪静，逃过一劫！"
      );
      return;
    }

    // 5. 痒刑羽印
    if (cell.type === "tickle") {
      if (state.shields > 0) {
        state.shields--;
        playSfx("magic", "ding");
        updateHUD();
        setToast("免死护盾绽放金光！成功替你抵消了本枚【痒刑羽印】！", "gold");
        return;
      }

      playSfx("fail");
      vibrate([40, 35, 55]);
      setToast(
        greedy
          ? "【贪婪反噬】刮出痒刑羽印！惩罚时长翻至 ×1.8 倍！"
          : "刮出【痒刑羽印】！执行短平快速决挠痒！",
        "danger"
      );

      if (B.executePunishment) {
        const pRes = await B.executePunishment({
          tier: state.tier,
          minCruelty: greedy ? 2 : 1,
          durMult: 0.5 * mult,
          title: greedy ? "贪婪反噬 · 1.8 倍痒刑羽印" : "盲盒开奖 · 痒刑羽印速罚",
          prefix: fromChain
            ? "连锁波及 · 痒刑羽印"
            : greedy
            ? "贪婪反噬 · 1.8 倍痒刑"
            : "刮出【痒刑羽印】",
          victim: state.victim,
          master: state.master,
          autoSurrender: false,
        });
        if (pRes && pRes.result === "surrender") {
          await triggerCardSurrender();
        }
      }
      return;
    }

    // 6. 真言唇印
    if (cell.type === "truth") {
      playSfx("ding");
      vibrate([25, 30, 25]);
      const q = B.pickInterrogation
        ? B.pickInterrogation()
        : "老实交代：刚才搓牌眯角的时候，心里最怕被挠哪个部位？";

      const btns = [
        {
          text: greedy ? "坦诚回答（并受 45 秒轻挠）" : "坦诚回答真心话",
          cls: "btn-gold",
          value: "answer",
        },
        { text: "羞耻拒答 · 改领痒刑速罚", cls: "btn-danger", value: "punish" },
      ];
      if (state.shields > 0) {
        btns.unshift({
          text: `消耗免死护盾跳过（剩 ${state.shields}）`,
          cls: "btn-success",
          value: "shield",
        });
      }

      const choice = await B.showModal(
        B.cardHTML({
          icon: "interrogate",
          tag: greedy ? "真言唇印 · 贪婪反噬" : "真言唇印 · 私密逼供",
          tagCls: "tag-interrogate",
          title: "刮出真言唇印！",
          desc:
            `请 <b>${esc(state.victim)}</b> 直视 <b>${esc(state.master)}</b> 诚实回答以下问题：` +
            `<div class="truth-quote-box">「${esc(q)}」</div>`,
          sub: greedy
            ? "因本枚押注了「贪婪翻倍印」，即便坦诚回答也须边接受 45 秒轻挠边回答！"
            : "诚实回答由兑奖官点头认可即可过关；拒答则执行痒刑速罚！",
        }),
        btns
      );

      if (choice === "shield") {
        state.shields = Math.max(0, state.shields - 1);
        playSfx("magic");
        setToast("已消耗 1 枚免死护盾跳过真言唇印！", "gold");
        return;
      }

      if (choice === "answer") {
        if (greedy && B.runTimer) {
          const tRes = await B.runTimer({
            title: "贪婪真言 · 边挠 45 秒边坦白",
            desc: `请 <b>${esc(state.master)}</b> 轻挠干扰 45 秒，<b>${esc(state.victim)}</b> 须如实回答：<br><b>「${esc(q)}」</b>`,
            minutes: 0.75,
            failAddsMinutes: 0.5,
            icon: "interrogate",
          });
          if (tRes && tRes.result === "surrender") {
            await triggerCardSurrender();
          }
        } else {
          setToast("真言唇印坦诚过关 · 继续揭晓下一格金箔！", "gold");
        }
      } else if (B.executePunishment) {
        const pRes = await B.executePunishment({
          tier: state.tier,
          minCruelty: greedy ? 2 : 1,
          durMult: 0.5 * mult,
          title: "拒答真言 · 痒刑速罚",
          prefix: "拒答真言 · 痒刑速罚",
          victim: state.victim,
          master: state.master,
          autoSurrender: false,
        });
        if (pRes && pRes.result === "surrender") {
          await triggerCardSurrender();
        }
      }
      return;
    }

    // 7. 赤金连爆印
    if (cell.type === "burst") {
      playSfx("danger");
      vibrate([50, 40, 75]);

      // 寻找 1 格未揭开的相邻格（若九宫格全开了则任选盘面 1 格未揭开格）
      const adjHidden = state.cells.filter(
        (other) =>
          !other.revealed &&
          other.idx !== cell.idx &&
          Math.abs(other.r - cell.r) <= 1 &&
          Math.abs(other.c - cell.c) <= 1
      );
      const anyHidden = state.cells.filter(
        (other) => !other.revealed && other.idx !== cell.idx
      );
      const targetPool = adjHidden.length > 0 ? adjHidden : anyHidden;
      const chainTarget = targetPool.length > 0 ? pick(targetPool) : null;

      if (state.shields > 0) {
        state.shields--;
        updateHUD();
        setToast(
          chainTarget
            ? "免死护盾挡下了连爆刑罚，但冲击波仍炸开了相邻一格金箔！"
            : "免死护盾成功挡下赤金连爆印！",
          "gold"
        );
      } else if (B.executePunishment) {
        setToast("刮出【赤金连爆印】！速罚后将随机炸开相邻一格未刮金箔！", "danger");
        const pRes = await B.executePunishment({
          tier: state.tier,
          minCruelty: greedy ? 2 : 1,
          durMult: 0.45 * mult,
          title: greedy ? "贪婪反噬 · 赤金连爆重击" : "赤金连爆印 · 震爆速罚",
          prefix: greedy ? "贪婪反噬 · 赤金连爆" : "刮出【赤金连爆印】",
          victim: state.victim,
          master: state.master,
          autoSurrender: false,
        });
        if (pRes && pRes.result === "surrender") {
          await triggerCardSurrender();
          return;
        }
      }

      if (chainTarget && !chainTarget.revealed && !state.finished) {
        await sleep(280);
        playSfx("alarmBeep", "danger");
        const r = chainTarget.el.getBoundingClientRect();
        snapRevealCell(
          chainTarget,
          r.left + r.width / 2,
          r.top + r.height / 2,
          true
        );
      }
    }
  }

  function triggerClairvoyancePeek() {
    const hidden = state.cells.filter((c) => !c.revealed);
    if (!hidden.length) {
      setToast("刮出【透视金瞳印】· 盘面已无未刮暗格", "gold");
      return;
    }
    // 优先透视皇冠或高危陷阱，让情报极具价值
    const juicy = hidden.filter(
      (c) => c.type === "crown" || c.type === "burst" || c.type === "tickle"
    );
    const target = pick(juicy.length ? juicy : hidden);
    const meta = SEAL_TYPES[target.type];

    const old = target.el.querySelector(".xray-ghost");
    if (old) old.remove();

    const ghost = document.createElement("div");
    ghost.className = "xray-ghost";
    ghost.innerHTML = `${meta.svg}<span>${esc(meta.name)}</span>`;
    target.el.appendChild(ghost);

    setToast(`【透视金瞳印】已显影一处暗格底印：「${meta.name}」（持续 3.2 秒，快记位置！）`, "gold");
    setTimeout(() => {
      if (ghost.parentNode) ghost.remove();
    }, 3200);
  }

  /* ---------------- 胜利、换卡与认输 ---------------- */
  function checkGrandVictory() {
    if (!state || state.finished || state.crowns < 3) return false;
    state.finished = true;
    playSfx("fanfare", "success");

    const scratchedCount = state.cells.filter((c) => c.revealed).length;
    const B = Bio();
    if (B.showVictory) {
      B.showVictory({
        title: "三冠加冕 · 盲盒大奖得主",
        desc: `恭喜 <b>${esc(state.victim)}</b> 仅刮开 <b>${scratchedCount} / ${state.cells.length}</b> 格金箔便集齐 <b>3 顶金羽皇冠</b>，华丽通关！请 <b>${esc(state.master)}</b> 立即兑现盲盒犒赏！`,
        winReward: state.winReward,
        replayText: "再刮一张新卡",
        lobbyHref: "../../index.html",
        onReplay: () => dealFreshCard(),
      });
    }
    return true;
  }

  function checkCardExhausted() {
    if (!state || state.finished) return;
    const allOpen = state.cells.every((c) => c.revealed);
    if (!allOpen || state.crowns >= 3) return;
    // 理论上每张卡至少内置 3 顶皇冠，全刮开必定 >= 3 顶皇冠；此处做安全兜底
    checkGrandVictory();
  }

  function updateHUD() {
    if (!state) return;
    $("#header-players").textContent = `${state.victim} · ${state.master}`;

    // 三冠槽点亮动画
    $$("#crown-track .crown-slot").forEach((slotEl) => {
      const idx = Number(slotEl.dataset.slot);
      slotEl.classList.toggle("lit", state.crowns >= idx);
    });
    $("#crown-count-text").textContent = `${state.crowns} / 3 皇冠`;

    // 护盾胶囊
    const shPill = $("#shield-pill");
    $("#shield-count-text").textContent = `护盾 ${state.shields}`;
    shPill.classList.toggle("has-shield", state.shields > 0);

    // 贪婪翻倍印按钮与卡座光晕
    const gBtn = $("#btn-greedy");
    const armed = state.greedyArmed;
    gBtn.classList.toggle("armed", armed);
    gBtn.setAttribute("aria-pressed", armed ? "true" : "false");
    $("#greedy-title").textContent = armed
      ? "「贪婪翻倍印」已上膛！"
      : "点亮「贪婪翻倍印」";
    $("#greedy-sub").textContent = armed
      ? "下一未刮新格：皇冠直算 2 顶 · 陷阱时长 ×1.8"
      : "押注下一新格：皇冠算 2 顶 · 陷阱时长 ×1.8";
    $("#greedy-badge").textContent = armed ? "已押注 ×2" : "未押注";
    $("#sc-card-plaque").classList.toggle("greedy-aura", armed);
  }

  function setToast(msg, tone = "normal") {
    const box = $("#sc-toast");
    const txt = $("#sc-toast-text");
    if (!box || !txt) return;
    txt.textContent = msg;
    box.classList.remove("gold", "danger");
    if (tone === "gold") box.classList.add("gold");
    if (tone === "danger") box.classList.add("danger");
  }

  function toggleGreedySeal() {
    if (!state || state.finished || state.resolving) return;
    state.greedyArmed = !state.greedyArmed;
    playSfx(state.greedyArmed ? "magic" : "tick");
    vibrate(16);
    updateHUD();

    const hasPeeking = state.cells.some((c) => c.started && !c.revealed);
    if (state.greedyArmed) {
      setToast(
        hasPeeking
          ? "已点亮【贪婪翻倍印】！（注：将作用于下一格尚未触碰的新盲盒格）"
          : "已点亮【贪婪翻倍印】！请触碰任意未刮金箔落印：皇冠 ×2，陷阱时长 ×1.8！",
        "gold"
      );
    } else {
      setToast("已收起贪婪翻倍印，恢复稳健刮卡模式");
    }
  }

  function dealFreshCard() {
    state = createCardState();
    buildCardDOM();
    updateHUD();
    setToast(
      state.greedyArmed
        ? "新卡发牌完毕 · 首枚【贪婪翻倍印】已预装就绪，落指即押注！"
        : "按住金箔轻擦 20% 可「搓牌眯角」偷瞄花色；擦开 52% 自动揭晓！"
    );
    playSfx("ding");
  }

  function startGame() {
    persistSettings();
    if (Store().markPlayed) Store().markPlayed(SLUG);

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    dealFreshCard();
  }

  function returnToSetup() {
    document.body.classList.remove("tier-ambient-1", "tier-ambient-2");
    document.body.classList.add("tier-ambient-0");
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadSettingsToUI();
  }

  async function handleSurrender() {
    if (!state || state.resolving || state.finished) return;
    const B = Bio();
    const ok = await B.showModal(
      B.cardHTML({
        icon: "warn",
        tag: "弃卡认输确认",
        tagCls: "tag-danger",
        title: "不敢再刮 · 确定认输？",
        desc: `当前已收集 <b>${state.crowns} / 3</b> 顶金羽皇冠。一旦弃卡投降，将立即揭晓并执行保密的<b>【认输终极惩罚】</b>！`,
      }),
      [
        { text: "再搏一格！", cls: "btn-outline", value: false },
        { text: "手软认输 · 领终极罚", cls: "btn-danger", value: true },
      ]
    );
    if (!ok) return;
    await triggerCardSurrender();
  }

  function bindEvents() {
    const onToggleSound = () => {
      if (Audio().toggle) Audio().toggle();
      syncSoundButtons();
      playSfx("tick");
    };
    $("#btn-sound").addEventListener("click", onToggleSound);
    $("#btn-setup-sound").addEventListener("click", onToggleSound);

    ["#input-victim", "#input-master", "#input-win-reward", "#input-ultimate"].forEach((sel) => {
      $(sel).addEventListener("input", () => {
        persistSettings();
        refreshSetupSummary();
      });
    });

    ["#input-massager", "#input-spank", "#input-greedy-default"].forEach((sel) => {
      $(sel).addEventListener("change", () => {
        playSfx("tick");
        persistSettings();
        refreshSetupSummary();
      });
    });

    $$("#size-grid .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectSizeCard(btn.dataset.size, true);
      });
    });

    $$("#density-grid .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectDensityCard(btn.dataset.density, true);
      });
    });

    $("#btn-toggle-secret").addEventListener("click", () => {
      const btn = $("#btn-toggle-secret");
      const ta = $("#input-ultimate");
      const masked = ta.classList.toggle("secret-masked");
      btn.setAttribute("aria-pressed", masked ? "true" : "false");
      btn.textContent = masked ? "已遮蔽（点击显形）" : "遮蔽防偷看";
      playSfx("tick");
    });

    $("#btn-start").addEventListener("click", startGame);
    $("#btn-greedy").addEventListener("click", toggleGreedySeal);

    $("#btn-new-card").addEventListener("click", async () => {
      if (!state || state.resolving) return;
      const anyTouched = state.cells.some((c) => c.started || c.revealed);
      if (anyTouched && !state.finished) {
        const ok = await Bio().showModal(
          Bio().cardHTML({
            icon: "mystery",
            tag: "更换新盲盒卡",
            tagCls: "tag-gamble",
            title: "作废当前卡面换新卡？",
            desc: "当前卡面已刮出的皇冠与护盾将随旧卡清零，重新发一张全新鎏金盲盒卡。",
          }),
          [
            { text: "继续刮当前卡", cls: "btn-outline", value: false },
            { text: "换一张新卡", cls: "btn-gold", value: true },
          ]
        );
        if (!ok) return;
      }
      dealFreshCard();
    });

    $("#btn-edit-setup").addEventListener("click", async () => {
      if (state && state.resolving) return;
      const anyTouched = state && state.cells.some((c) => c.started || c.revealed);
      if (anyTouched && !state.finished) {
        const ok = await Bio().showModal(
          Bio().cardHTML({
            icon: "portal",
            tag: "返回陈设厅",
            tagCls: "tag-challenge",
            title: "返回修改卡面尺寸或陷阱密度？",
            desc: "返回设置界面将结束当前正在刮的这张盲盒卡。",
          }),
          [
            { text: "留在卡桌", cls: "btn-outline", value: false },
            { text: "返回设置页", cls: "btn-gold", value: true },
          ]
        );
        if (!ok) return;
      }
      returnToSetup();
    });

    $("#btn-surrender").addEventListener("click", handleSurrender);
  }

  function init() {
    if (Bio().initAmbientCanvas) Bio().initAmbientCanvas("#ambient-canvas");
    loadSettingsToUI();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
