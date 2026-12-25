"use strict";

/* ==========================================================================
 *  刮刮乐 (scratch-card)
 *  两人轮流刮同一张卡，先刮出 3 个皇冠的人赢（可选单人被挠方模式）
 * ========================================================================== */
(function () {
  const SLUG = "scratch-card";
  const FOIL_RES = 200;
  const BRUSH_RADIUS = 23;
  const PEEK_THRESHOLD = 0.16;
  const SNAP_THRESHOLD = 0.52;
  const DEFAULT_WIN_REWARD = "被请客吃饭一次";
  const LEGACY_REWARDS = ["对方请喝最贵的奶茶 / 吃大餐", "对方请客大餐一顿"];

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // 固定配比（保底 5 个皇冠，双人必有人先到 3 冠）
  const CARD_RECIPES = {
    9: { cols: 3, rows: 3, counts: { crown: 5, tickle: 2, truth: 1, pass: 1, blank: 0 } },
    12: { cols: 3, rows: 4, counts: { crown: 5, tickle: 3, truth: 2, pass: 1, blank: 1 } },
  };

  // 挨挠时长池（秒）
  const DUR_POOLS = {
    short: [20, 30, 45],
    medium: [30, 45, 60, 90],
  };

  // 本地真心话列表（只开口回答，不含任何身体动作与时长）
  const TRUTH_QUESTIONS = [
    { id: "T1", text: "你身上最怕痒的三个地方，按怕的程度排一下？" },
    { id: "T2", text: "小时候谁最爱挠你？你那时候什么反应？" },
    { id: "T3", text: "你是什么时候发现自己喜欢挠痒这件事的？" },
    { id: "T4", text: "你更喜欢挠别人还是被挠？大概几比几？" },
    { id: "T5", text: "今天来之前，你心里最担心的是什么？" },
    { id: "T6", text: "工具里你最受不了哪一样？为什么？" },
    { id: "T7", text: "被挠的时候你最常喊的一句话是什么？" },
    { id: "T8", text: "如果只能选一个地方被挠一会儿，你选哪里？" },
    { id: "T9", text: "你有没有假装过不怕痒？后来露馅了吗？" },
    { id: "T10", text: "见面之前你想象中的我，和现在一样吗？" },
    { id: "T11", text: "你见过最怕痒的人，怕到什么程度？" },
    { id: "T12", text: "被挠时你最怕别人看到你哪种样子？" },
    { id: "T13", text: "我身上哪个地方你最想挠？", rel: ["friend", "couple"] },
    { id: "T14", text: "你觉得我们俩谁更怕痒？凭什么这么说？", rel: ["friend", "couple"] },
    { id: "T15", text: "跟我玩的哪一次你笑得最惨？", rel: ["friend", "couple"] },
    { id: "T16", text: "你有没有偷偷想挠我但忍住了？是什么时候？", rel: ["friend", "couple"] },
    { id: "T17", text: "我有什么小习惯让你一直想笑？", rel: ["friend", "couple"] },
    { id: "T18", text: "你最喜欢我挠你哪里？", rel: ["couple"] },
    { id: "T19", text: "你还记得我们第一次互相挠是什么时候吗？", rel: ["couple"] },
    { id: "T20", text: "我被挠的时候，哪个样子你觉得最可爱？", rel: ["couple"] },
    { id: "T21", text: "有没有哪次你本来很认真，结果被我挠笑破功了？", rel: ["couple"] },
    { id: "T22", text: "有什么跟挠痒有关的小心思，你一直没告诉我？", rel: ["couple"] },
  ];

  // 5 种格子卡面定义
  const SEAL_TYPES = {
    crown: {
      key: "crown",
      styleKey: "crown",
      name: "皇冠",
      sub: "+1",
      pip: "♛",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 23L7.5 10l6 5.5L16 7l2.5 8.5L24.5 10 27 23H5z" fill="currentColor" fill-opacity=".35"/><line x1="6" y1="26.5" x2="26" y2="26.5" stroke-width="2.2"/><circle cx="16" cy="6" r="1.4" fill="currentColor"/></svg>`,
    },
    tickle: {
      key: "tickle",
      styleKey: "tickle",
      name: "挨挠",
      sub: "被挠一下",
      pip: "✕",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M26 5.5C19.8 6.2 13.8 11 11 18.2L7 27"/><path d="M24.2 12c-3.4 1.8-6.8 2.8-10.6 2.8"/><path d="M20.2 17.8c-2.6 1-5.1 1.4-7.8 1.2"/><path d="M25.5 6c-.6 6.2-4.9 13.6-13.2 15.6L9.5 23" fill="currentColor" fill-opacity=".22"/></svg>`,
    },
    truth: {
      key: "truth",
      styleKey: "truth",
      name: "真心话",
      sub: "老实回答",
      pip: "?",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="11" fill="currentColor" fill-opacity=".18"/><path d="M12.5 12.2a3.6 3.6 0 0 1 6.8 1.3c0 2.2-3.3 2.8-3.3 5"/><circle cx="16" cy="22.5" r="1.2" fill="currentColor"/></svg>`,
    },
    pass: {
      key: "pass",
      styleKey: "shield",
      name: "免罚卡",
      sub: "留着用",
      pip: "◇",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4l10 4v7.8c0 6-4.3 10.5-10 12.5-5.7-2-10-6.5-10-12.5V8l10-4z" fill="currentColor" fill-opacity=".26"/><path d="M11.8 16.2l2.8 2.8 5.6-5.6"/></svg>`,
    },
    blank: {
      key: "blank",
      styleKey: "safe",
      name: "谢谢惠顾",
      sub: "什么也没有",
      pip: "·",
      svg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="9.5" stroke-dasharray="3 3" fill="currentColor" fill-opacity=".1"/><path d="M12.5 16h7"/></svg>`,
    },
  };

  const GAME_DEFAULTS = {
    mode: "turns", // "turns" | "solo"
    soloVictimIdx: 0,
    cellCount: 12, // 9 | 12
    durMode: "short", // "short" | "medium"
    winReward: DEFAULT_WIN_REWARD,
  };

  let gameCfg = Object.assign({}, GAME_DEFAULTS);
  let state = null;
  let lastScratchSoundAt = 0;
  const usedTruthIds = new Set();

  // 粒子池
  const sparks = [];
  let sparkRaf = null;

  /* ---------------- 桥接共享核心 ---------------- */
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
    return String(s ?? "").replace(/[&<>"']/g, (c) =>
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

  function getSharedProfile() {
    return Store().loadShared ? Store().loadShared() : {};
  }

  function getDisplayName(role, profile) {
    const p = profile || getSharedProfile();
    if (typeof Store().displayName === "function") {
      return Store().displayName(role, p);
    }
    const raw = String((p && p[role]) || "").trim();
    if (raw) return raw;
    return role === "victim" ? "玩家1" : "玩家2";
  }

  function filterByRelationSafe(list) {
    const B = Bio();
    if (typeof B.filterByRelation === "function") {
      return B.filterByRelation(list);
    }
    const rel = getSharedProfile().relation || "stranger";
    return list.filter((it) => {
      const r = it && it.rel;
      return !Array.isArray(r) || !r.length || r.includes(rel);
    });
  }

  /* ---------------- 全局暂停按钮管理 ---------------- */
  function showPauseButton() {
    const B = Bio();
    if (typeof B.mountPauseButton === "function") {
      B.mountPauseButton({
        extraButtons: [
          {
            text: "重新发一张卡",
            cls: "btn-outline",
            onClick: () => {
              if (state) state.finished = true;
              dealFreshCard();
            },
          },
        ],
        onEnd: () => {
          if (state) state.finished = true;
          returnToSetup();
        },
      });
    }
  }

  function hidePauseButton() {
    const B = Bio();
    if (typeof B.unmountPauseButton === "function") {
      B.unmountPauseButton();
      return;
    }
    const btn = document.getElementById("safe-pause");
    if (btn) btn.hidden = true;
    const sheet = document.getElementById("pause-sheet");
    if (sheet) sheet.hidden = true;
  }

  /* ---------------- 设置界面加载与持久化 ---------------- */
  function syncSoundButtons() {
    const on = Audio().enabled !== false;
    ["#btn-sound", "#btn-setup-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", on ? "on" : "off");
    });
  }

  function normalizeReward(saved) {
    if (!saved || typeof saved.winReward !== "string") return DEFAULT_WIN_REWARD;
    const trimmed = saved.winReward.trim();
    if (LEGACY_REWARDS.includes(trimmed)) return DEFAULT_WIN_REWARD;
    return saved.winReward;
  }

  function updateSetupRules() {
    const l1 = gameCfg.mode === "solo"
      ? "被挠方一个人刮，刮出 3 个皇冠就赢。"
      : "两人轮流刮一格，先刮出 3 个皇冠的人赢。";
    $("#rule-line-1").textContent = l1;
    $("#rule-line-2").textContent = "刮到「挨挠」就被对方挠一会儿；刮到「真心话」就老实回答，不想答就改成挨挠。";
    $("#rule-line-3").textContent = "刮到「免罚卡」先留着，下次倒霉时可以抵掉一次。";
  }

  function refreshSoloVictimLabels() {
    const n1 = ($("#input-victim").value || "").trim() || "玩家1";
    const n2 = ($("#input-master").value || "").trim() || "玩家2";
    const chips = $$("#solo-victim-grid .solo-victim-chip");
    if (chips[0]) chips[0].textContent = n1;
    if (chips[1]) chips[1].textContent = n2;
  }

  function selectRelationChip(rel, save = true) {
    const safeRel = ["stranger", "friend", "couple"].includes(rel) ? rel : "stranger";
    $$("#relation-chips .relation-chip").forEach((btn) => {
      const active = btn.dataset.rel === safeRel;
      btn.classList.toggle("active", active);
      btn.classList.toggle("btn-gold", active);
      btn.classList.toggle("btn-outline", !active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) {
      if (typeof Store().setRelation === "function") Store().setRelation(safeRel);
      else if (Store().saveShared) Store().saveShared({ relation: safeRel });
    }
  }

  function selectModeChip(mode, save = true) {
    gameCfg.mode = mode === "solo" ? "solo" : "turns";
    $$("#mode-grid .mode-chip").forEach((btn) => {
      const active = btn.dataset.mode === gameCfg.mode;
      btn.classList.toggle("active", active);
      btn.classList.toggle("btn-gold", active);
      btn.classList.toggle("btn-outline", !active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    $("#solo-victim-row").hidden = gameCfg.mode !== "solo";
    updateSetupRules();
    if (save) persistSettings();
  }

  function selectSoloVictim(idx, save = true) {
    gameCfg.soloVictimIdx = Number(idx) === 1 ? 1 : 0;
    $$("#solo-victim-grid .solo-victim-chip").forEach((btn) => {
      const active = Number(btn.dataset.idx) === gameCfg.soloVictimIdx;
      btn.classList.toggle("active", active);
      btn.classList.toggle("btn-gold", active);
      btn.classList.toggle("btn-outline", !active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
  }

  function selectCountChip(cnt, save = true) {
    gameCfg.cellCount = Number(cnt) === 9 ? 9 : 12;
    $$("#count-grid .count-chip").forEach((btn) => {
      const active = Number(btn.dataset.count) === gameCfg.cellCount;
      btn.classList.toggle("active", active);
      btn.classList.toggle("btn-gold", active);
      btn.classList.toggle("btn-outline", !active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
  }

  function selectDurChip(dur, save = true) {
    gameCfg.durMode = dur === "medium" ? "medium" : "short";
    $$("#dur-grid .dur-chip").forEach((btn) => {
      const active = btn.dataset.dur === gameCfg.durMode;
      btn.classList.toggle("active", active);
      btn.classList.toggle("btn-gold", active);
      btn.classList.toggle("btn-outline", !active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
  }

  function loadSettingsToUI() {
    const shared = getSharedProfile();
    const saved = Store().loadGame ? Store().loadGame(SLUG, {}) : {};

    gameCfg = {
      mode: saved.mode === "solo" ? "solo" : "turns",
      soloVictimIdx: Number(saved.soloVictimIdx) === 1 ? 1 : 0,
      cellCount: Number(saved.cellCount) === 9 ? 9 : 12,
      durMode: saved.durMode === "medium" ? "medium" : "short",
      winReward: normalizeReward(saved),
    };

    $("#input-victim").value = shared.victim || "";
    $("#input-master").value = shared.master || "";
    $("#input-win-reward").value = gameCfg.winReward;

    refreshSoloVictimLabels();
    const currentRel = typeof Store().getRelation === "function"
      ? Store().getRelation(shared)
      : (shared.relation || "stranger");
    selectRelationChip(currentRel, false);
    selectModeChip(gameCfg.mode, false);
    selectSoloVictim(gameCfg.soloVictimIdx, false);
    selectCountChip(gameCfg.cellCount, false);
    selectDurChip(gameCfg.durMode, false);
    syncSoundButtons();
  }

  function persistSettings() {
    const victim = ($("#input-victim").value || "").trim();
    const master = ($("#input-master").value || "").trim();

    if (Store().saveShared) {
      Store().saveShared({ victim, master });
    }

    gameCfg.winReward = ($("#input-win-reward").value || "").trim();

    if (Store().saveGame) {
      Store().saveGame(SLUG, gameCfg);
    }
  }

  /* ---------------- Risograph 银霜钴蓝刮箔绘制与粒子引擎 ---------------- */
  function paintChampagneFoil(canvas, indexNum) {
    canvas.width = FOIL_RES;
    canvas.height = FOIL_RES;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.globalCompositeOperation = "source-over";

    // 每格轻微光泽相位偏移，整张卡呈现实物银霜油墨印刷质感
    const phase = (((indexNum - 1) % 3) * 0.06 + Math.floor((indexNum - 1) / 3) * 0.04) % 0.2;

    // 1. 实体暖银霜纸基渐变（100% 不透明，确保刮擦擦除占比检测精准）
    const grad = ctx.createLinearGradient(0, 0, FOIL_RES, FOIL_RES);
    grad.addColorStop(0.0, "#dcd3c7");
    grad.addColorStop(0.24 + phase * 0.3, "#ebe3d8");
    grad.addColorStop(0.48 + phase * 0.25, "#f7f1e8");
    grad.addColorStop(0.72 + phase * 0.2, "#ded5c8");
    grad.addColorStop(1.0, "#cfc5b7");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FOIL_RES, FOIL_RES);

    // 2. Risograph 钴蓝 + 珊瑚红双色斜纹叠印带
    ctx.save();
    for (let d = -FOIL_RES; d < FOIL_RES * 2; d += 20) {
      ctx.fillStyle = "rgba(25, 60, 214, 0.11)";
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 7, 0);
      ctx.lineTo(d + 7 - FOIL_RES, FOIL_RES);
      ctx.lineTo(d - FOIL_RES, FOIL_RES);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(242, 76, 61, 0.095)";
      ctx.beginPath();
      ctx.moveTo(d + 9, 0);
      ctx.lineTo(d + 13, 0);
      ctx.lineTo(d + 13 - FOIL_RES, FOIL_RES);
      ctx.lineTo(d + 9 - FOIL_RES, FOIL_RES);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. 细腻半色调油墨网点 + 柔和银白斜光
    ctx.fillStyle = "rgba(21, 22, 28, 0.055)";
    for (let y = 6; y < FOIL_RES; y += 10) {
      const offsetX = (y / 10) % 2 === 0 ? 0 : 5;
      for (let x = 6 + offsetX; x < FOIL_RES; x += 10) {
        ctx.fillRect(x, y, 1.4, 1.4);
      }
    }

    const sheen = ctx.createLinearGradient(0, FOIL_RES * 0.1, FOIL_RES, FOIL_RES * 0.9);
    sheen.addColorStop(0.28, "rgba(255, 253, 248, 0)");
    sheen.addColorStop(0.48, "rgba(255, 253, 248, 0.36)");
    sheen.addColorStop(0.68, "rgba(255, 253, 248, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, FOIL_RES, FOIL_RES);

    // 4. 印刷套准内框（炭黑细线 + 钴蓝虚线 + 四角套准裁切线）
    ctx.strokeStyle = "rgba(21, 22, 28, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 8, FOIL_RES - 16, FOIL_RES - 16);

    ctx.save();
    ctx.strokeStyle = "rgba(25, 60, 214, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(13, 13, FOIL_RES - 26, FOIL_RES - 26);
    ctx.restore();

    const m = 16;
    const arm = 10;
    ctx.strokeStyle = "#15161c";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(m, m + arm); ctx.lineTo(m, m); ctx.lineTo(m + arm, m);
    ctx.moveTo(FOIL_RES - m - arm, m); ctx.lineTo(FOIL_RES - m, m); ctx.lineTo(FOIL_RES - m, m + arm);
    ctx.moveTo(m, FOIL_RES - m - arm); ctx.lineTo(m, FOIL_RES - m); ctx.lineTo(m + arm, FOIL_RES - m);
    ctx.moveTo(FOIL_RES - m - arm, FOIL_RES - m); ctx.lineTo(FOIL_RES - m, FOIL_RES - m); ctx.lineTo(FOIL_RES - m, FOIL_RES - m - arm);
    ctx.stroke();

    // 5. 中心 Risograph 钴蓝菱形票印 + 珊瑚红轻微错版叠影 + 编号
    const cx = FOIL_RES / 2;
    const cy = FOIL_RES / 2;
    ctx.save();
    ctx.translate(cx, cy);

    // 外圈钴蓝套准细菱形
    ctx.strokeStyle = "rgba(25, 60, 214, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -37);
    ctx.lineTo(37, 0);
    ctx.lineTo(0, 37);
    ctx.lineTo(-37, 0);
    ctx.closePath();
    ctx.stroke();

    // 珊瑚红套印错版阴影菱形
    ctx.fillStyle = "rgba(242, 76, 61, 0.34)";
    ctx.beginPath();
    ctx.moveTo(3, -25);
    ctx.lineTo(31, 3);
    ctx.lineTo(3, 31);
    ctx.lineTo(-25, 3);
    ctx.closePath();
    ctx.fill();

    // 实体钴蓝主菱形 + 炭黑描边
    ctx.fillStyle = "#193cd6";
    ctx.strokeStyle = "#15161c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(28, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(-28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 四向套准刻度线（炭黑 + 珊瑚红）
    ctx.strokeStyle = "#15161c";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -45); ctx.lineTo(0, -38);
    ctx.moveTo(0, 38); ctx.lineTo(0, 45);
    ctx.moveTo(-45, 0); ctx.lineTo(-38, 0);
    ctx.moveTo(38, 0); ctx.lineTo(45, 0);
    ctx.stroke();

    // 实体钴蓝底上的纯白等宽编号
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 20px 'Victor Mono', ui-monospace, Consolas, monospace";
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
    if (window.TKFX && typeof window.TKFX.reduced === "function" && window.TKFX.reduced()) return;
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
        ? ["#f24c3d", "#d63a2c", "#15161c", "#193cd6"]
        : palette === "violet"
          ? ["#193cd6", "#132fa8", "#c8e832", "#15161c"]
          : palette === "shield"
            ? ["#178459", "#c8e832", "#193cd6", "#15161c"]
            : ["#193cd6", "#f24c3d", "#c8e832", "#15161c", "#d6cab9"];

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

  /* ---------------- 卡面生成与单格锁 ---------------- */
  function createCardState() {
    const shared = getSharedProfile();
    const p1Name = getDisplayName("victim", shared);
    const p2Name = getDisplayName("master", shared);
    const recipe = CARD_RECIPES[gameCfg.cellCount] || CARD_RECIPES[12];

    const deck = [];
    Object.keys(recipe.counts).forEach((typeKey) => {
      for (let i = 0; i < recipe.counts[typeKey]; i++) deck.push(typeKey);
    });
    const shuffled = shuffle(deck);

    const cells = [];
    for (let idx = 0; idx < shuffled.length; idx++) {
      const r = Math.floor(idx / recipe.cols);
      const c = idx % recipe.cols;
      cells.push({
        idx,
        r,
        c,
        type: shuffled[idx] || "blank",
        scratchedRatio: 0,
        started: false,
        peeking: false,
        revealed: false,
        el: null,
        canvas: null,
        ctx: null,
        snapBtn: null,
      });
    }

    return {
      mode: gameCfg.mode,
      soloVictimIdx: gameCfg.soloVictimIdx,
      durMode: gameCfg.durMode,
      winReward: gameCfg.winReward,
      cols: recipe.cols,
      rows: recipe.rows,
      players: [
        { name: p1Name, crowns: 0, passes: 0 },
        { name: p2Name, crowns: 0, passes: 0 },
      ],
      turnIdx: gameCfg.mode === "solo" ? gameCfg.soloVictimIdx : 0,
      cells,
      activeScratchCell: null,
      resolving: false,
      finished: false,
    };
  }

  function setOtherCellsLocked(activeCell) {
    if (!state) return;
    state.activeScratchCell = activeCell;
    state.cells.forEach((cell) => {
      if (!cell.canvas || cell.revealed) return;
      if (activeCell && cell.idx !== activeCell.idx) {
        cell.canvas.style.pointerEvents = "none";
      } else {
        cell.canvas.style.pointerEvents = "";
      }
    });
  }

  function buildCardDOM() {
    const grid = $("#sc-grid");
    grid.innerHTML = "";
    grid.style.setProperty("--cols", String(state.cols));
    grid.style.setProperty("--rows", String(state.rows));
    grid.style.gridTemplateColumns = `repeat(${state.cols}, minmax(0, 1fr))`;
    grid.style.gridTemplateRows = `repeat(${state.rows}, minmax(0, 1fr))`;
    grid.setAttribute("data-cols", String(state.cols));
    grid.setAttribute("data-rows", String(state.rows));
    grid.classList.remove("grid-3", "grid-4", "grid-5");
    grid.classList.add(state.rows === 3 ? "grid-3" : "grid-4");

    document.body.classList.remove("tier-ambient-0", "tier-ambient-1", "tier-ambient-2");
    document.body.classList.add("tier-ambient-0");

    state.cells.forEach((cell, i) => {
      const meta = SEAL_TYPES[cell.type];
      const cellEl = document.createElement("div");
      cellEl.className = `sc-cell is-${meta.styleKey}`;
      cellEl.setAttribute("role", "gridcell");
      cellEl.dataset.idx = String(i);

      const underlay = document.createElement("div");
      underlay.className = `sc-underlay type-${meta.styleKey}`;
      underlay.innerHTML =
        `<span class="corner-pip tl">${meta.pip}</span>` +
        `<span class="corner-pip tr">${meta.pip}</span>` +
        `<span class="corner-pip bl">${meta.pip}</span>` +
        `<span class="corner-pip br">${meta.pip}</span>` +
        `<div class="seal-svg-wrap">${meta.svg}</div>` +
        `<strong class="seal-name">${esc(meta.name)}</strong>` +
        `<span class="seal-sub">${esc(meta.sub)}</span>`;

      const canvas = document.createElement("canvas");
      canvas.className = "foil-canvas";
      paintChampagneFoil(canvas, i + 1);

      cell.el = cellEl;
      cell.canvas = canvas;
      cell.ctx = canvas.getContext("2d", { willReadFrequently: true });

      cellEl.appendChild(underlay);
      cellEl.appendChild(canvas);
      bindFoilPointerEvents(cell);
      grid.appendChild(cellEl);
    });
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
      if (state.activeScratchCell && state.activeScratchCell.idx !== cell.idx) return;
      e.preventDefault();
      dragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

      if (!cell.started) {
        cell.started = true;
        setOtherCellsLocked(cell);
      }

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
      btn.textContent = "直接翻开";
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (cell.revealed || state.finished || state.resolving) return;
        const r = cell.el.getBoundingClientRect();
        snapRevealCell(cell, r.left + r.width / 2, r.top + r.height / 2);
      });
      cell.snapBtn = btn;
      cell.el.appendChild(btn);
      setToast("再刮几下，或点「直接翻开」");
    }
  }

  async function snapRevealCell(cell, clientX, clientY) {
    if (!state || cell.revealed || state.finished || state.resolving) return;
    const curState = state;

    cell.started = true;
    cell.revealed = true;
    curState.resolving = true;

    if (cell.snapBtn) {
      cell.snapBtn.remove();
      cell.snapBtn = null;
    }
    cell.el.classList.add("revealed");

    const rect = cell.el.getBoundingClientRect();
    const cellCx = rect.left + rect.width / 2;
    const cellCy = rect.top + rect.height / 2;
    const cx = clientX || cellCx;
    const cy = clientY || cellCy;
    const sparkPalette =
      cell.type === "tickle" ? "ruby" : cell.type === "truth" ? "violet" : cell.type === "pass" ? "shield" : "gold";
    spawnGoldSparks(cx, cy, cell.type === "blank" ? 12 : 24, sparkPalette);

    if (window.TKFX) {
      if (cell.type === "crown") {
        window.TKFX.burst(cellCx, cellCy, ["#c8e832", "#193cd6", "#f24c3d", "#15161c"]);
        window.TKFX.flash("rgba(200, 232, 50, 0.28)", 320);
      } else if (cell.type === "pass") {
        window.TKFX.burst(cellCx, cellCy, ["#178459", "#c8e832", "#193cd6", "#15161c"]);
      } else if (cell.type === "tickle") {
        window.TKFX.flash("rgba(242, 76, 61, 0.24)", 400);
        window.TKFX.shake($("#sc-card-plaque"), 8);
        window.TKFX.burst(cellCx, cellCy, ["#f24c3d", "#d63a2c", "#15161c", "#c8e832"]);
      } else if (cell.type === "truth") {
        window.TKFX.burst(cellCx, cellCy, ["#193cd6", "#132fa8", "#c8e832", "#15161c"]);
      }
    }

    try {
      const outcome = await resolveSealEffect(cell, curState);
      if (state !== curState || curState.finished) return;
      updateHUD();
      const won = checkGrandVictory();
      if (!won && state === curState && !curState.finished) {
        if (curState.mode === "turns") {
          curState.turnIdx = 1 - curState.turnIdx;
          updateHUD();
          const nextName = curState.players[curState.turnIdx].name;
          if (cell.type === "blank") {
            setToast(`谢谢惠顾～ 换 ${nextName} 刮`);
          } else if (outcome && outcome.text) {
            setToast(`${outcome.text} · 换 ${nextName} 刮`, outcome.tone || "normal");
          } else {
            setToast(`换 ${nextName} 刮`);
          }
        }
      }
    } finally {
      if (state === curState) {
        curState.resolving = false;
        setOtherCellsLocked(null);
      }
    }
  }

  /* ---------------- 挨挠惩罚（只抽部位×工具×秒数，绝不抽姿势） ---------------- */
  async function runScratchPunishment({ victim, master, durMode, curState }) {
    const B = Bio();
    const durPool = DUR_POOLS[durMode === "medium" ? "medium" : "short"] || DUR_POOLS.short;

    // 经共享引擎转 3 座轮盘（部位 / 工具 / 秒数），按关系与禁区过滤，绝不抽姿势
    let draw = null;
    if (typeof B.drawCombo === "function") {
      draw = await B.drawCombo(0, {
        withPosture: false,
        minCruelty: 1,
        durationPool: durPool,
        title: "转轮盘",
      });
    }
    if (!draw || draw.cancelled || state !== curState || curState.finished) return;
    if (!draw.tool || !draw.part) {
      draw = {
        tool: { name: "手指", cruelty: 1 },
        part: "腰侧",
        seconds: pick(durPool),
        spank: false,
        massager: false,
      };
    }

    const sec = Math.max(20, Math.min(90, Math.round(Number(draw.seconds) || pick(durPool))));

    // 结果卡与计时/计数（不加时）
    if (draw.spank) {
      const hits = Math.max(4, Math.round(sec / 5));
      const desc = `${esc(master)} 轻拍 ${esc(victim)} 的脚心 ${hits} 下。`;
      const go = await B.showModal(
        B.cardHTML({
          icon: "spank",
          tag: "挨挠",
          tagCls: "tag-punish",
          title: "就这么来",
          desc,
        }),
        [{ text: "开始数", cls: "btn-danger", value: true }]
      );
      if (!go || state !== curState || curState.finished) return;
      if (typeof B.runCounter === "function") {
        await B.runCounter({
          title: "轻拍计数",
          desc,
          count: hits,
          failAddsCount: 0,
        });
      }
      return;
    }

    const desc = draw.massager
      ? `把按摩仪贴在 ${esc(victim)} 的脚心，${sec} 秒。`
      : `${esc(master)} 用 ${esc(draw.tool.name)} 挠 ${esc(victim)} 的 ${esc(draw.part)}，${sec} 秒。`;

    const go = await B.showModal(
      B.cardHTML({
        icon: draw.massager ? "massager" : "punish",
        tag: "挨挠",
        tagCls: "tag-punish",
        title: "就这么挠",
        desc,
      }),
      [{ text: "开始计时", cls: "btn-danger", value: true }]
    );

    if (!go || state !== curState || curState.finished) return;
    if (typeof B.runTimer === "function") {
      await B.runTimer({
        title: "挠痒中",
        desc,
        seconds: sec,
        failAddsSeconds: 0,
        failAddsMinutes: 0,
        icon: draw.massager ? "massager" : "chrono",
      });
    }
  }

  function pickTruthQuestion() {
    const pool = filterByRelationSafe(TRUTH_QUESTIONS);
    const list = pool.length ? pool : TRUTH_QUESTIONS.slice(0, 12);
    let unused = list.filter((q) => !usedTruthIds.has(q.id));
    if (!unused.length) {
      list.forEach((q) => usedTruthIds.delete(q.id));
      unused = list;
    }
    const chosen = pick(unused);
    usedTruthIds.add(chosen.id);
    return chosen;
  }

  /* ---------------- 五种底印结算 ---------------- */
  async function resolveSealEffect(cell, curState) {
    const B = Bio();
    const actorIdx = curState.mode === "solo" ? curState.soloVictimIdx : curState.turnIdx;
    const otherIdx = 1 - actorIdx;
    const actor = curState.players[actorIdx];
    const other = curState.players[otherIdx];

    // 1. 皇冠
    if (cell.type === "crown") {
      actor.crowns = Math.min(3, actor.crowns + 1);
      playSfx("success");
      vibrate([20, 35, 25]);
      updateHUD();
      const text = `${actor.name} 拿到一个皇冠！（${actor.crowns}/3）`;
      setToast(text, "gold");
      return { text, tone: "gold" };
    }

    // 2. 免罚卡
    if (cell.type === "pass") {
      actor.passes = Math.min(2, actor.passes + 1);
      playSfx("magic", "ding");
      vibrate(18);
      updateHUD();
      const text = `${actor.name} 拿到一张免罚卡，倒霉时可以用`;
      setToast(`${text}。`, "gold");
      return { text, tone: "gold" };
    }

    // 3. 谢谢惠顾
    if (cell.type === "blank") {
      playSfx("ding");
      setToast(curState.mode === "turns" ? "谢谢惠顾～ 换人。" : "谢谢惠顾～ 再挑一格吧。");
      return { text: "谢谢惠顾～", tone: "normal" };
    }

    // 4. 挨挠
    if (cell.type === "tickle") {
      if (actor.passes > 0 && B.showModal && B.cardHTML) {
        playSfx("ding");
        const usePass = await B.showModal(
          B.cardHTML({
            icon: "shield",
            tag: "免罚卡",
            tagCls: "tag-reward",
            title: "要用免罚卡吗？",
            desc: "用了就不用挨这一下，卡也没了。",
          }),
          [
            { text: "用免罚卡躲过去", cls: "btn-success", value: true },
            { text: "不用，认了", cls: "btn-outline", value: false },
          ]
        );
        if (state !== curState || curState.finished) return null;
        if (usePass) {
          actor.passes--;
          playSfx("magic", "ding");
          updateHUD();
          const text = `${actor.name} 用免罚卡躲过了一轮！`;
          setToast(text, "gold");
          return { text, tone: "gold" };
        }
      }

      playSfx("fail");
      vibrate([40, 35, 55]);
      setToast(`${actor.name} 刮到了「挨挠」！`, "danger");

      if (B.showAutoModal && B.cardHTML) {
        const autoOk = await B.showAutoModal(
          B.cardHTML({
            icon: "punish",
            tag: "挨挠",
            tagCls: "tag-punish",
            title: `${esc(actor.name)} 刮到了「挨挠」！`,
          }),
          1200
        );
        if (autoOk === false) return null;
      }

      if (state === curState && !curState.finished) {
        await runScratchPunishment({
          victim: actor.name,
          master: other.name,
          durMode: curState.durMode,
          curState,
        });
      }
      return { text: `${actor.name} 挠完了`, tone: "normal" };
    }

    // 5. 真心话
    if (cell.type === "truth") {
      playSfx("ding");
      vibrate([25, 30, 25]);
      const q = pickTruthQuestion();

      const btns = [
        { text: "答完了", cls: "btn-gold", value: "answer" },
        { text: "不想答，改成挨挠", cls: "btn-danger", value: "tickle" },
      ];
      if (actor.passes > 0) {
        btns.unshift({
          text: `用免罚卡跳过（剩 ${actor.passes}）`,
          cls: "btn-success",
          value: "pass",
        });
      }

      const choice = await B.showModal(
        B.cardHTML({
          icon: "interrogate",
          tag: "真心话",
          tagCls: "tag-interrogate",
          title: "真心话",
          desc:
            `${esc(actor.name)}，老实回答：` +
            `<div class="truth-quote-box">${esc(q.text)}</div>`,
        }),
        btns
      );

      if (state !== curState || curState.finished) return null;

      if (choice === "pass") {
        actor.passes = Math.max(0, actor.passes - 1);
        playSfx("magic", "ding");
        updateHUD();
        const text = `${actor.name} 用免罚卡跳过了真心话！`;
        setToast(text, "gold");
        return { text, tone: "gold" };
      }

      if (choice === "tickle") {
        // 不想答 → 挨挠（时长取短档）
        await runScratchPunishment({
          victim: actor.name,
          master: other.name,
          durMode: "short",
          curState,
        });
        return { text: `${actor.name} 挠完了`, tone: "normal" };
      }
      const text = `${actor.name} 答完了！`;
      setToast(text, "gold");
      return { text, tone: "gold" };
    }
    return null;
  }

  /* ---------------- 胜利结算 ---------------- */
  function checkGrandVictory() {
    if (!state || state.finished) return false;
    const winnerIdx = state.players.findIndex((p) => p.crowns >= 3);
    if (winnerIdx < 0) return false;

    state.finished = true;
    playSfx("fanfare", "success");

    const winner = state.players[winnerIdx];
    const loser = state.players[1 - winnerIdx];
    const desc =
      state.mode === "turns"
        ? `${esc(winner.name)} ${winner.crowns} 个皇冠，${esc(loser.name)} ${loser.crowns} 个。`
        : `${esc(winner.name)} 集齐了 3 个皇冠！`;

    const B = Bio();
    if (B.showVictory) {
      B.showVictory({
        title: `${winner.name} 赢了！`,
        desc,
        winReward: state.winReward,
        replayText: "再来一张",
        lobbyHref: "../../index.html",
        onReplay: () => dealFreshCard(),
      });
    }
    return true;
  }

  /* ---------------- HUD 渲染 ---------------- */
  function renderPlayerRowHTML(player, isActive) {
    let pipsHTML = "";
    for (let i = 0; i < 3; i++) {
      pipsHTML += i < player.crowns
        ? `<span class="crown-pip is-lit">♛</span>`
        : `<span class="crown-pip">♡</span>`;
    }
    const passHTML = player.passes > 0
      ? `<span class="crown-pass"> · 免罚卡 ${player.passes}</span>`
      : "";
    return (
      `<span class="crown-track player-pill${isActive ? " is-active active-turn" : ""}">` +
      `<strong class="crown-text"><span class="crown-name">${esc(player.name)}</span> <span class="crown-pips">${pipsHTML}</span>${passHTML}</strong>` +
      `</span>`
    );
  }

  function updateHUD() {
    if (!state) return;
    const hud = $("#sc-players-hud");
    hud.classList.toggle("solo-hud", state.mode === "solo");
    if (state.mode === "turns") {
      hud.innerHTML =
        renderPlayerRowHTML(state.players[0], state.turnIdx === 0) +
        renderPlayerRowHTML(state.players[1], state.turnIdx === 1);
      $("#sc-turn-text").textContent = `轮到 ${state.players[state.turnIdx].name} 刮`;
    } else {
      const soloPlayer = state.players[state.soloVictimIdx];
      hud.innerHTML = renderPlayerRowHTML(soloPlayer, true);
      $("#sc-turn-text").textContent = `${soloPlayer.name} 刮卡中`;
    }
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

  /* ---------------- 开局与页面切换 ---------------- */
  function dealFreshCard() {
    if (state) state.finished = true;
    if (Bio().closeModal) Bio().closeModal();
    state = createCardState();
    buildCardDOM();
    updateHUD();
    const curName = state.players[state.mode === "solo" ? state.soloVictimIdx : state.turnIdx].name;
    setToast(`轮到 ${curName}，挑一格刮开吧`);
    playSfx("ding");
  }

  function startGame() {
    persistSettings();
    if (Store().markPlayed) Store().markPlayed(SLUG);

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    showPauseButton();
    dealFreshCard();
  }

  function returnToSetup() {
    if (state) state.finished = true;
    hidePauseButton();
    if (Bio().closeModal) Bio().closeModal();
    document.body.classList.remove("tier-ambient-1", "tier-ambient-2");
    document.body.classList.add("tier-ambient-0");
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadSettingsToUI();
  }

  function bindEvents() {
    const onToggleSound = () => {
      if (Audio().toggle) Audio().toggle();
      syncSoundButtons();
      playSfx("tick");
    };
    $("#btn-sound").addEventListener("click", onToggleSound);
    $("#btn-setup-sound").addEventListener("click", onToggleSound);

    ["#input-victim", "#input-master", "#input-win-reward"].forEach((sel) => {
      $(sel).addEventListener("input", () => {
        persistSettings();
        refreshSoloVictimLabels();
      });
    });

    $$("#relation-chips .relation-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectRelationChip(btn.dataset.rel, true);
      });
    });

    $$("#mode-grid .mode-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectModeChip(btn.dataset.mode, true);
      });
    });

    $$("#solo-victim-grid .solo-victim-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectSoloVictim(btn.dataset.idx, true);
      });
    });

    $$("#count-grid .count-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectCountChip(btn.dataset.count, true);
      });
    });

    $$("#dur-grid .dur-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectDurChip(btn.dataset.dur, true);
      });
    });

    $("#btn-start").addEventListener("click", startGame);

    $("#btn-edit-setup").addEventListener("click", async () => {
      if (state && state.resolving) return;
      const anyTouched = state && state.cells.some((c) => c.started || c.revealed);
      if (anyTouched && !state.finished) {
        const ok = await Bio().showModal(
          Bio().cardHTML({
            icon: "portal",
            tag: "刮刮乐",
            tagCls: "tag-challenge",
            title: "回到设置？",
            desc: "这张卡的进度会清空。",
          }),
          [
            { text: "接着刮", cls: "btn-outline", value: false },
            { text: "回设置", cls: "btn-gold", value: true },
          ]
        );
        if (!ok) return;
      }
      returnToSetup();
    });
  }

  function init() {
    if (Bio().initAmbientCanvas) Bio().initAmbientCanvas("#ambient-canvas");
    loadSettingsToUI();
    bindEvents();
  }

  // 导出题库与状态接口供自动化验收
  window.ScratchCardGame = {
    TRUTH_QUESTIONS,
    CARD_RECIPES,
    DUR_POOLS,
    getState: () => state,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
