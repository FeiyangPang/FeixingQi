"use strict";

/* ==========================================================================
 *  《秘境扫雷 · 步步惊心》 (La Plume d'Or · Tactical Edition II)
 *  首击必开绿洲 · 踩雷肉身扛雷销雷 · 五大特种诡雷 · 声呐符文与献祭探路
 * ========================================================================== */
(function () {
  const SLUG = "minesweeper";
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const DIFFICULTIES = {
    breeze: {
      key: "breeze",
      name: "微风福利",
      rows: 7,
      cols: 7,
      mines: 5,
      specialRatio: 0.45,
      tier: 0,
      durMult: 0.65,
    },
    standard: {
      key: "standard",
      name: "暧昧标准",
      rows: 9,
      cols: 9,
      mines: 13,
      specialRatio: 0.68,
      tier: 1,
      durMult: 0.85,
    },
    abyss: {
      key: "abyss",
      name: "老手深渊",
      rows: 10,
      cols: 10,
      mines: 22,
      specialRatio: 0.82,
      tier: 1,
      durMult: 1.0,
    },
    hell: {
      key: "hell",
      name: "地狱满雷",
      rows: 12,
      cols: 12,
      mines: 36,
      specialRatio: 0.92,
      tier: 2,
      durMult: 1.15,
    },
  };

  const HIGH_EXPOSURE_POSTURES = [
    "大字束缚",
    "驷马束缚",
    "足枷",
    "站立双手吊起",
    "抱头仰躺",
    "刑椅",
    "丝带并踝",
    "俯卧跷脚",
    "仰卧倒挂",
    "贴墙举手",
    "蒙眼平躺",
  ];

  const CELL_ICONS = {
    flag: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4c4.5-1 8 1.5 13.5 0l-2.6 5.2L18.5 14c-5.5 1.5-9-1-13.5 0" fill="currentColor" fill-opacity=".35"/></svg>`,
    mineCleared: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5.5" fill="currentColor" fill-opacity=".32"/><line x1="12" y1="2.5" x2="12" y2="5.5"/><line x1="12" y1="18.5" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="5.5" y2="12"/><line x1="18.5" y1="12" x2="21.5" y2="12"/><line x1="5.3" y1="5.3" x2="7.5" y2="7.5"/><line x1="16.5" y1="16.5" x2="18.7" y2="18.7"/><line x1="18.7" y1="5.3" x2="16.5" y2="7.5"/><line x1="7.5" y1="16.5" x2="5.3" y2="18.7"/></svg>`,
    shieldCleared: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7.5 3v6c0 4.6-3.2 8-7.5 9.5C7.7 20 4.5 16.6 4.5 12V6L12 3z" fill="currentColor" fill-opacity=".28"/><path d="M9 12l2 2 4-4"/></svg>`,
    sonarGhost: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="5.5" fill="currentColor" fill-opacity=".38"/><circle cx="12" cy="12" r="9" stroke-dasharray="2.5 2"/></svg>`,
    powerOff: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>`,
  };

  const MINE_META = {
    tickle: {
      name: "金羽挠痒雷",
      tag: "金羽挠痒雷 · 肉身销雷",
      tagCls: "tag-punish",
      icon: "punish",
    },
    truth: {
      name: "真言拷问雷",
      tag: "真言拷问雷 · 轻羽逼供",
      tagCls: "tag-interrogate",
      icon: "interrogate",
    },
    shackle: {
      name: "定姿枷锁雷",
      tag: "定姿枷锁雷 · 姿态封锁",
      tagCls: "tag-mystery",
      icon: "chain",
    },
    shock: {
      name: "极刑震荡雷",
      tag: "极刑震荡雷 · 高压处刑",
      tagCls: "tag-danger",
      icon: "massager",
    },
    chain: {
      name: "连锁殉爆雷",
      tag: "连锁殉爆雷 · 双雷震爆",
      tagCls: "tag-danger",
      icon: "warn",
    },
  };

  const GAME_DEFAULTS = {
    difficulty: "standard",
    mineTypes: {
      truth: true,
      shackle: true,
      shock: true,
      chain: true,
    },
    winReward: "对方请客大餐一顿",
  };

  let gameCfg = Object.assign({}, GAME_DEFAULTS);
  let state = null;

  /* ---------------- 快捷桥接 LaPlume 引擎 ---------------- */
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

  /* ---------------- 设置页初始化与双向同步 ---------------- */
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
      difficulty: DIFFICULTIES[saved.difficulty] ? saved.difficulty : "standard",
      mineTypes: Object.assign({}, GAME_DEFAULTS.mineTypes, saved.mineTypes || {}),
      winReward: saved.winReward || GAME_DEFAULTS.winReward,
    };

    $("#input-victim").value = shared.victim || "宝贝";
    $("#input-master").value = shared.master || "主人";
    $("#input-massager").checked = shared.massager !== false;
    $("#input-spank").checked = Boolean(shared.spank);
    $("#input-ultimate").value = shared.ultimate || "";

    $("#mine-truth").checked = Boolean(gameCfg.mineTypes.truth);
    $("#mine-shackle").checked = Boolean(gameCfg.mineTypes.shackle);
    $("#mine-shock").checked = Boolean(gameCfg.mineTypes.shock);
    $("#mine-chain").checked = Boolean(gameCfg.mineTypes.chain);
    $("#input-win-reward").value = gameCfg.winReward;

    const toolCount = Array.isArray(shared.tools) ? shared.tools.length : 6;
    const postureCount = Array.isArray(shared.postures) ? shared.postures.length : 26;
    $("#shared-arsenal-pill").textContent = `已同步 ${toolCount} 件器具 · ${postureCount} 种姿态`;

    selectDiffCard(gameCfg.difficulty, false);
    syncSoundButtons();
    refreshSetupSummary();
  }

  function selectDiffCard(diffKey, save = true) {
    if (!DIFFICULTIES[diffKey]) return;
    gameCfg.difficulty = diffKey;
    $$("#diff-grid .diff-card").forEach((btn) => {
      const active = btn.dataset.diff === diffKey;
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

    gameCfg.mineTypes = {
      truth: $("#mine-truth").checked,
      shackle: $("#mine-shackle").checked,
      shock: $("#mine-shock").checked,
      chain: $("#mine-chain").checked,
    };
    gameCfg.winReward = ($("#input-win-reward").value || "").trim() || GAME_DEFAULTS.winReward;

    if (Store().saveGame) {
      Store().saveGame(SLUG, gameCfg);
    }
  }

  function refreshSetupSummary() {
    const victim = ($("#input-victim").value || "").trim() || "宝贝";
    const master = ($("#input-master").value || "").trim() || "主人";
    const diff = DIFFICULTIES[gameCfg.difficulty];
    const enabledExtras = [
      $("#mine-truth").checked,
      $("#mine-shackle").checked,
      $("#mine-shock").checked,
      $("#mine-chain").checked,
    ].filter(Boolean).length;
    const totalTypes = 1 + enabledExtras;

    $("#mine-type-badge").textContent = `${totalTypes} 种启用`;
    $("#sum-victim").textContent = victim;
    $("#sum-master").textContent = master;
    $("#sum-grid").textContent = `${diff.name} · ${diff.rows}×${diff.cols} (${diff.mines} 雷)`;
    $("#sum-mines").textContent = totalTypes === 5 ? "5 种特种雷全开" : `${totalTypes} 种诡雷启用`;

    const mods = [];
    if ($("#input-massager").checked) mods.push("脚心按摩仪");
    if ($("#input-spank").checked) mods.push("打脚心");
    $("#sum-modules").textContent = mods.length ? mods.join(" + ") : "仅常规器具库";
    $("#sum-reward").textContent = ($("#input-win-reward").value || "").trim() || GAME_DEFAULTS.winReward;
  }

  /* ---------------- 棋局状态与构建 ---------------- */
  function createFreshState() {
    const shared = Store().loadShared ? Store().loadShared() : {};
    const diff = DIFFICULTIES[gameCfg.difficulty];
    const cells = [];
    for (let r = 0; r < diff.rows; r++) {
      const row = [];
      for (let c = 0; c < diff.cols; c++) {
        row.push({
          r,
          c,
          isMine: false,
          mineType: "tickle",
          adjMines: 0,
          revealed: false,
          flagged: false,
          neutralized: false,
          shielded: false,
          rune: null,        // "sonar" | "shield" | "cleanse" | null
          powerOffRune: false,
          sonarState: null,  // "mine" | "safe" | null
          el: null,
        });
      }
      cells.push(row);
    }

    return {
      victim: (shared.victim || "宝贝").trim() || "宝贝",
      master: (shared.master || "主人").trim() || "主人",
      winReward: gameCfg.winReward || GAME_DEFAULTS.winReward,
      diff,
      rows: diff.rows,
      cols: diff.cols,
      totalMines: diff.mines,
      totalSafe: diff.rows * diff.cols - diff.mines,
      cells,
      initialized: false,
      busy: false,
      finished: false,
      inputMode: "reveal", // "reveal" | "flag"
      sonarArmed: false,
      sonarTimer: null,

      revealedSafe: 0,
      flagCount: 0,
      clearedMines: 0,
      minesHitCount: 0,

      runes: {
        sonar: 0,
        shield: 0,
        cleanse: 0,
      },

      // 动态惩罚 Debuff 状态
      lockedPosture: "",
      lockedPostureLeft: 0,
      massagerAlwaysOn: false,
      massagerSafeLeft: 0,
      powerOffPlanted: false,
      minCrueltyBoost: 1,
    };
  }

  function neighbors(r, c) {
    const res = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
          res.push(state.cells[nr][nc]);
        }
      }
    }
    return res;
  }

  function placeMinesAfterFirstClick(r0, c0) {
    const candidates = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (Math.abs(r - r0) <= 1 && Math.abs(c - c0) <= 1) continue;
        candidates.push(state.cells[r][c]);
      }
    }

    const chosen = shuffle(candidates).slice(0, state.totalMines);
    const enabledSpecials = [];
    if (gameCfg.mineTypes.truth) enabledSpecials.push("truth");
    if (gameCfg.mineTypes.shackle) enabledSpecials.push("shackle");
    if (gameCfg.mineTypes.shock) enabledSpecials.push("shock");
    if (gameCfg.mineTypes.chain) enabledSpecials.push("chain");

    chosen.forEach((cell) => {
      cell.isMine = true;
      if (enabledSpecials.length > 0 && Math.random() < state.diff.specialRatio) {
        cell.mineType = pick(enabledSpecials);
      } else {
        cell.mineType = "tickle";
      }
    });

    // 计算邻雷数
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.isMine) continue;
        cell.adjMines = neighbors(r, c).filter((n) => n.isMine).length;
      }
    }

    // 在安全格（避开首击中心格）随机埋藏三大秘境符文
    const runeCandidates = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.isMine || (r === r0 && c === c0)) continue;
        // 优先埋在空白格或低数字安全格
        if (cell.adjMines <= 2) runeCandidates.push(cell);
      }
    }
    const pool = shuffle(runeCandidates);
    const runePlan =
      state.rows >= 10
        ? ["sonar", "shield", "cleanse", "sonar", "shield"]
        : ["sonar", "shield", "cleanse"];
    runePlan.forEach((rType, idx) => {
      if (pool[idx]) pool[idx].rune = rType;
    });

    state.initialized = true;
  }

  /* ---------------- 棋盘 DOM 渲染与状态刷新 ---------------- */
  function buildGridDOM() {
    const grid = $("#ms-grid");
    grid.innerHTML = "";
    grid.style.setProperty("--cols", String(state.cols));
    grid.classList.toggle("dense-10", state.cols === 10);
    grid.classList.toggle("dense-12", state.cols >= 12);

    // 根据难度切换环境色温
    document.body.classList.remove("tier-ambient-0", "tier-ambient-1", "tier-ambient-2");
    document.body.classList.add(`tier-ambient-${state.diff.tier}`);

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ms-cell unrevealed";
        btn.setAttribute("role", "gridcell");
        btn.setAttribute("aria-label", `第${r + 1}行第${c + 1}列`);
        cell.el = btn;
        attachCellEvents(btn, cell);
        grid.appendChild(btn);
      }
    }
  }

  function attachCellEvents(el, cell) {
    let pressTimer = null;
    let longPressed = false;
    let startX = 0;
    let startY = 0;

    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (state.busy || state.finished) return;
      if (state.sonarArmed) {
        triggerSonarAt(cell.r, cell.c);
        return;
      }
      if (!cell.revealed) toggleFlag(cell);
    });

    el.addEventListener("pointerdown", (e) => {
      if (e.button === 2 || state.busy || state.finished) return;
      longPressed = false;
      startX = e.clientX;
      startY = e.clientY;
      clearTimeout(pressTimer);

      if (!cell.revealed && !state.sonarArmed) {
        pressTimer = setTimeout(() => {
          longPressed = true;
          vibrate(24);
          toggleFlag(cell);
        }, 260);
      }
    });

    el.addEventListener("pointermove", (e) => {
      if (!pressTimer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    });

    const cancelPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };
    el.addEventListener("pointerup", cancelPress);
    el.addEventListener("pointercancel", cancelPress);
    el.addEventListener("pointerleave", cancelPress);

    el.addEventListener("click", (e) => {
      e.preventDefault();
      if (longPressed) {
        longPressed = false;
        return;
      }
      if (state.busy || state.finished) return;
      onCellPrimaryTap(cell);
    });
  }

  function renderCell(cell) {
    const el = cell.el;
    if (!el) return;

    el.className = "ms-cell";
    el.removeAttribute("data-num");
    el.innerHTML = "";

    if (!cell.revealed) {
      el.classList.add("unrevealed");
      if (cell.flagged) {
        el.classList.add("flagged");
        el.innerHTML = CELL_ICONS.flag;
      } else if (cell.sonarState === "mine") {
        el.classList.add("sonar-mine");
        el.innerHTML = CELL_ICONS.sonarGhost;
      } else if (cell.sonarState === "safe") {
        el.classList.add("sonar-safe");
      }
      return;
    }

    el.classList.add("revealed");
    if (cell.isMine) {
      el.classList.add("mine-cleared");
      if (cell.shielded) {
        el.classList.add("shielded");
        el.innerHTML = CELL_ICONS.shieldCleared;
        el.title = `已由免死拆弹护盾无伤拆除（${MINE_META[cell.mineType].name}）`;
      } else {
        el.innerHTML = CELL_ICONS.mineCleared;
        el.title = `已肉身销雷（${MINE_META[cell.mineType].name}）`;
      }
      return;
    }

    if (cell.powerOffFound) {
      el.classList.add("power-rune-found");
      if (cell.adjMines === 0) {
        el.innerHTML = CELL_ICONS.powerOff;
      }
    }

    if (cell.adjMines > 0) {
      el.classList.add("has-num");
      el.setAttribute("data-num", String(cell.adjMines));
      el.textContent = String(cell.adjMines);
      if (cell.powerOffFound || cell.hadRune) {
        const mark = document.createElement("span");
        mark.className = "cell-rune-mark";
        el.appendChild(mark);
      }
    } else if (cell.hadRune && !cell.powerOffFound) {
      const mark = document.createElement("span");
      mark.className = "cell-rune-mark";
      el.appendChild(mark);
    }
  }

  function updateHUD() {
    if (!state) return;
    const remMines = Math.max(0, state.totalMines - state.clearedMines - state.flagCount);

    $("#header-players").textContent = `${state.victim} · ${state.master}`;
    $("#badge-diff").textContent = `${state.diff.name} ${state.rows}×${state.cols}`;
    $("#badge-mines").textContent = `余雷 ${remMines} · 已销 ${state.clearedMines}`;
    $("#badge-safe").textContent = `净土 ${state.revealedSafe} / ${state.totalSafe}`;

    $("#mob-mines-stat").textContent = `余雷 ${remMines}`;
    $("#mob-cleared-stat").textContent = `销雷 ${state.clearedMines}`;
    $("#mob-safe-stat").textContent = `净土 ${state.revealedSafe}/${state.totalSafe}`;

    // 符文槽状态
    const sonarBtn = $("#rune-sonar");
    $("#count-sonar").textContent = String(state.runes.sonar);
    sonarBtn.disabled = state.runes.sonar <= 0 && !state.sonarArmed;
    sonarBtn.classList.toggle("has-charge", state.runes.sonar > 0 || state.sonarArmed);
    sonarBtn.classList.toggle("armed", state.sonarArmed);
    $("#board-frame").classList.toggle("sonar-targeting", state.sonarArmed);

    const shieldBox = $("#rune-shield");
    $("#count-shield").textContent = String(state.runes.shield);
    shieldBox.classList.toggle("has-charge", state.runes.shield > 0);

    const hasDebuff = Boolean(
      state.lockedPosture || state.massagerAlwaysOn || state.minCrueltyBoost > 1
    );
    const cleanseBtn = $("#rune-cleanse");
    $("#count-cleanse").textContent = String(state.runes.cleanse);
    cleanseBtn.disabled = state.runes.cleanse <= 0 || !hasDebuff;
    cleanseBtn.classList.toggle("has-charge", state.runes.cleanse > 0);

    // 渲染顶部枷锁/常开按摩仪警报条
    const strip = $("#debuff-strip");
    const chips = [];
    if (state.massagerAlwaysOn) {
      chips.push(
        `<span class="debuff-chip massager-on">` +
          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/></svg>` +
          `<span>脚心按摩仪常开中！挖出「电源关闭符」或再开 ${state.massagerSafeLeft} 格断电</span>` +
        `</span>`
      );
    }
    if (state.lockedPosture && state.lockedPostureLeft > 0) {
      chips.push(
        `<span class="debuff-chip shackle">` +
          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>` +
          `<span>定姿枷锁：${esc(state.lockedPosture)}（还需开 ${state.lockedPostureLeft} 格解锁）</span>` +
        `</span>`
      );
    }
    if (state.minCrueltyBoost > 1) {
      chips.push(
        `<span class="debuff-chip cruelty-up">` +
          `<span>极刑余威：器具残忍度 II+</span>` +
        `</span>`
      );
    }

    if (chips.length) {
      strip.innerHTML = chips.join("");
      strip.hidden = false;
    } else {
      strip.innerHTML = "";
      strip.hidden = true;
    }
  }

  function setToast(msg, tone = "normal") {
    const box = $("#board-toast");
    const txt = $("#board-toast-text");
    if (!box || !txt) return;
    txt.textContent = msg;
    box.classList.remove("highlight", "danger");
    if (tone === "highlight") box.classList.add("highlight");
    if (tone === "danger") box.classList.add("danger");
  }

  /* ---------------- 交互主逻辑：探雷、插旗、九宫格强开 ---------------- */
  async function onCellPrimaryTap(cell) {
    if (state.sonarArmed) {
      triggerSonarAt(cell.r, cell.c);
      return;
    }

    // 已翻开的数字格 -> 尝试九宫格双键强开 (Chord)
    if (cell.revealed) {
      if (!cell.isMine && cell.adjMines > 0) {
        await tryChordCell(cell);
      }
      return;
    }

    // 插旗模式下点击未翻开格 -> 切换金羽旗
    if (state.inputMode === "flag") {
      toggleFlag(cell);
      return;
    }

    // 探雷模式下点击已插旗格 -> 防误触提示
    if (cell.flagged) {
      playSfx("tick");
      setToast("该格已插金羽警戒旗，如需翻开请先拔除旗帜", "highlight");
      return;
    }

    await revealCellsSequence([cell]);
  }

  function toggleFlag(cell) {
    if (cell.revealed || state.finished) return;
    cell.flagged = !cell.flagged;
    state.flagCount += cell.flagged ? 1 : -1;
    playSfx("tick");
    vibrate(14);
    renderCell(cell);
    updateHUD();
    setToast(
      cell.flagged
        ? "已插上「金羽警戒旗」· 点击满足旗数的数字格可九宫格快速强开"
        : "已拔除金羽警戒旗"
    );
  }

  async function tryChordCell(numCell) {
    const adj = neighbors(numCell.r, numCell.c);
    // 已插旗数 + 已肉身销雷/护盾销雷数 均计为已确认雷数！
    const accountedMines = adj.filter(
      (n) => n.flagged || (n.isMine && n.revealed)
    ).length;
    const hiddenUnflagged = adj.filter((n) => !n.revealed && !n.flagged);

    if (!hiddenUnflagged.length) return;

    if (accountedMines < numCell.adjMines) {
      playSfx("tick");
      setToast(
        `周围需标明 ${numCell.adjMines} 颗雷（当前已插旗/销雷 ${accountedMines} 颗）方可九宫格强开`,
        "highlight"
      );
      return;
    }

    if (accountedMines > numCell.adjMines) {
      playSfx("alarmBeep", "fail");
      setToast("周围插旗数超出了数字提示！请核查错误旗帜", "danger");
      return;
    }

    playSfx("step", "tick");
    await revealCellsSequence(hiddenUnflagged, true);
  }

  async function revealCellsSequence(targetCells, fromChord = false) {
    if (state.busy || state.finished) return;
    state.busy = true;

    try {
      const hitMines = [];
      let powerOffTriggered = false;
      const gainedRunes = [];
      let safeOpenedBatch = 0;

      for (const startCell of targetCells) {
        if (startCell.revealed || startCell.flagged) continue;

        if (!state.initialized) {
          placeMinesAfterFirstClick(startCell.r, startCell.c);
        }

        if (startCell.isMine) {
          hitMines.push(startCell);
          continue;
        }

        // BFS 展开空白绿洲（绝不误翻地雷）
        const queue = [startCell];
        const visited = new Set([`${startCell.r},${startCell.c}`]);

        while (queue.length > 0) {
          const cur = queue.shift();
          if (cur.revealed || cur.flagged || cur.isMine) continue;

          cur.revealed = true;
          cur.sonarState = null;
          state.revealedSafe++;
          safeOpenedBatch++;

          // 检查是否挖出隐藏「电源关闭符」
          if (cur.powerOffRune) {
            cur.powerOffRune = false;
            cur.powerOffFound = true;
            powerOffTriggered = true;
          }

          // 检查是否挖出秘境符文
          if (cur.rune) {
            const rType = cur.rune;
            cur.rune = null;
            cur.hadRune = true;
            state.runes[rType]++;
            gainedRunes.push(rType);
          }

          renderCell(cur);

          if (cur.adjMines === 0) {
            for (const nb of neighbors(cur.r, cur.c)) {
              const key = `${nb.r},${nb.c}`;
              if (!nb.revealed && !nb.flagged && !nb.isMine && !visited.has(key)) {
                visited.add(key);
                queue.push(nb);
              }
            }
          }
        }
      }

      if (safeOpenedBatch > 0) {
        playSfx(safeOpenedBatch >= 4 ? "ding" : "step");
        await onSafeTilesCleared(safeOpenedBatch, powerOffTriggered, gainedRunes);
      }

      // 依次结算踩中的地雷（肉身扛雷销雷！）
      if (hitMines.length > 0) {
        if (fromChord && hitMines.length > 1) {
          setToast(`插错旗强开翻车！连环引爆 ${hitMines.length} 颗暗雷！`, "danger");
        }
        for (const mineCell of hitMines) {
          if (state.finished) break;
          if (mineCell.revealed) continue;
          await resolveMineHit(mineCell);
        }
      }

      updateHUD();
      checkWinCondition();
    } finally {
      state.busy = false;
    }
  }

  async function onSafeTilesCleared(count, foundPowerRune, gainedRunes) {
    const notes = [];

    // 1. 递减定姿枷锁剩余格数
    if (state.lockedPosture && state.lockedPostureLeft > 0) {
      state.lockedPostureLeft = Math.max(0, state.lockedPostureLeft - count);
      if (state.lockedPostureLeft === 0) {
        const unlocked = state.lockedPosture;
        state.lockedPosture = "";
        notes.push(`定姿枷锁「${unlocked}」已成功解开`);
      }
    }

    // 2. 电源关闭符或连开 8 格安全区关闭常开按摩仪
    if (state.massagerAlwaysOn) {
      state.massagerSafeLeft = Math.max(0, state.massagerSafeLeft - count);
      if (foundPowerRune || state.massagerSafeLeft === 0) {
        state.massagerAlwaysOn = false;
        state.massagerSafeLeft = 0;
        clearAllPowerRunes();
        updateHUD();
        playSfx("success");
        if (Bio().showModal && Bio().cardHTML) {
          await Bio().showModal(
            Bio().cardHTML({
              icon: "massager",
              tag: foundPowerRune ? "寻获电源关闭符 · 成功断电" : "连开安全区 · 自动断电",
              tagCls: "tag-reward",
              title: "脚心按摩仪电源已切断！",
              desc: foundPowerRune
                ? `恭喜 <b>${esc(state.victim)}</b> 在震动煎熬中精准挖出隐藏的<b>「电源关闭符」</b>！请 <b>${esc(state.master)}</b> 立即关闭并取下脚心按摩仪。`
                : `<b>${esc(state.victim)}</b> 已顶住震动连续排开足额安全区！请 <b>${esc(state.master)}</b> 立即关闭脚心按摩仪电源。`,
            }),
            [{ text: "喘口气 · 继续排雷", cls: "btn-gold", value: true }]
          );
        }
      }
    }

    // 3. 符文拾取与净身自动提示
    if (gainedRunes.length > 0) {
      playSfx("magic", "ding");
      const nameMap = {
        sonar: "声呐透视 3×3",
        shield: "免死拆弹护盾",
        cleanse: "净身解咒符",
      };
      const labels = gainedRunes.map((r) => `【${nameMap[r]}】`).join("、");
      notes.push(`安全格发掘秘境符文 ${labels}`);

      // 若拾取净身符且当前正有 Debuff，贴心自动询问或直接提示可一键净化
      if (
        gainedRunes.includes("cleanse") &&
        (state.lockedPosture || state.massagerAlwaysOn || state.minCrueltyBoost > 1)
      ) {
        notes.push("点击上方「净身解咒」可立即解除当前枷锁/常开状态");
      }
    }

    updateHUD();
    if (notes.length > 0) {
      setToast(notes.join(" · "), "highlight");
    } else {
      setToast(`已排开 ${state.revealedSafe} / ${state.totalSafe} 处安全净土`);
    }
  }

  /* ---------------- 五大特种诡雷结算（肉身扛雷销雷） ---------------- */
  function triggerBlastFlash() {
    const fl = $("#blast-flash");
    if (!fl) return;
    fl.classList.remove("active");
    void fl.offsetWidth;
    fl.classList.add("active");
  }

  function plantPowerOffRune() {
    clearAllPowerRunes();
    const unrevealedSafe = [];
    const frontierSafe = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.isMine || cell.revealed) continue;
        unrevealedSafe.push(cell);
        if (neighbors(r, c).some((n) => n.revealed && !n.isMine)) {
          frontierSafe.push(cell);
        }
      }
    }
    // 优先埋在前沿附近未翻开安全格，保证刺激且可寻获
    const targetPool = frontierSafe.length >= 2 ? frontierSafe : unrevealedSafe;
    if (targetPool.length > 0) {
      const chosen = pick(targetPool);
      chosen.powerOffRune = true;
      state.powerOffPlanted = true;
    }
  }

  function clearAllPowerRunes() {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        state.cells[r][c].powerOffRune = false;
      }
    }
    state.powerOffPlanted = false;
  }

  async function triggerGameSurrender() {
    state.finished = true;
    state.massagerAlwaysOn = false;
    state.lockedPosture = "";
    if (state.sonarTimer) clearTimeout(state.sonarTimer);
    updateHUD();
    const shared = Store().loadShared ? Store().loadShared() : {};
    if (Bio().showSurrender) {
      await Bio().showSurrender({
        victim: state.victim,
        ultimate: shared.ultimate || "",
        replayText: "重新排雷",
        lobbyHref: "../../index.html",
        onReplay: () => returnToSetup(),
      });
    }
  }

  async function runLockedAwarePunishment(opts = {}) {
    const B = Bio();
    if (!B.executePunishment) return null;

    const locked = state.lockedPosture || "";
    const minCruelty = Math.max(opts.minCruelty || 1, state.minCrueltyBoost || 1);
    const tier = typeof opts.tier === "number" ? opts.tier : state.diff.tier;
    const durMult = typeof opts.durMult === "number" ? opts.durMult : state.diff.durMult;

    const res = await B.executePunishment({
      tier,
      minCruelty,
      durMult,
      withPosture: !locked,
      fixedPostureIfLocked: locked || undefined,
      reqs: opts.reqs || {},
      fixedPart: opts.fixedPart || "",
      title: opts.title || "肉身扛雷 · 惩罚裁决",
      prefix: opts.prefix || "",
      victim: state.victim,
      master: state.master,
      autoSurrender: false,
    });

    if (res && res.result === "surrender") {
      await triggerGameSurrender();
    }
    return res;
  }

  async function resolveMineHit(cell) {
    const B = Bio();
    const meta = MINE_META[cell.mineType] || MINE_META.tickle;

    // 0. 免死拆弹护盾优先拦截！
    if (state.runes.shield > 0) {
      state.runes.shield--;
      cell.revealed = true;
      cell.flagged = false;
      cell.neutralized = true;
      cell.shielded = true;
      cell.sonarState = null;
      state.clearedMines++;
      renderCell(cell);
      updateHUD();

      playSfx("magic", "success");
      vibrate([18, 30, 18]);
      setToast(`免死拆弹护盾破碎！成功无伤拆除一颗【${meta.name}】`, "highlight");

      if (B.showAutoModal && B.cardHTML) {
        await B.showAutoModal(
          B.cardHTML({
            icon: "shield",
            tag: "免死护盾 · 无伤拆弹",
            tagCls: "tag-reward",
            title: "护盾替你挡下暗雷！",
            desc: `原本踩中了凶险的<b>【${esc(meta.name)}】</b>，身上的<b>免死拆弹护盾</b>瞬间化作金光将其无伤拆除！棋局继续。`,
          }),
          1550
        );
      }
      return;
    }

    // 真实踩雷碎裂！
    cell.revealed = true;
    cell.flagged = false;
    cell.neutralized = true;
    cell.sonarState = null;
    state.clearedMines++;
    state.minesHitCount++;
    renderCell(cell);
    triggerBlastFlash();
    playSfx("danger");
    vibrate([55, 40, 85]);
    updateHUD();

    const mType = cell.mineType;

    // 1. 金羽挠痒雷
    if (mType === "tickle") {
      setToast("踩中【金羽挠痒雷】！肉身扛雷销雷后继续棋局", "danger");
      await runLockedAwarePunishment({
        title: "金羽挠痒雷 · 肉身销雷",
        prefix: "踩中【金羽挠痒雷】",
      });
      return;
    }

    // 2. 真言拷问雷
    if (mType === "truth") {
      setToast("踩中【真言拷问雷】！边受轻挠 30 秒边诚实回答，或拒答受重刑", "danger");
      const question = B.pickInterrogation
        ? B.pickInterrogation()
        : "全身上下最怕痒、最不敢让人碰的死穴是哪里？如实招来！";

      const choice = await B.showModal(
        B.cardHTML({
          icon: "interrogate",
          tag: meta.tag,
          tagCls: meta.tagCls,
          title: "真言拷问雷 · 开口或受刑",
          desc:
            `<b>${esc(state.victim)}</b> 踩中真言诡雷！请面对 <b>${esc(state.master)}</b> 做出抉择：` +
            `<div class="truth-quote-box">「${esc(question)}」</div>`,
          sub: "选「坦诚作答」将边受 30 秒轻柔挠痒边如实回答；若羞耻拒答则直接升级全额重刑销雷！",
        }),
        [
          { text: "坦诚作答（轻挠 30 秒逼供）", cls: "btn-gold", value: "answer" },
          { text: "羞耻拒答（领受升级重刑）", cls: "btn-danger", value: "refuse" },
        ]
      );

      if (choice === "answer" && B.runTimer) {
        const postureHint = state.lockedPosture
          ? `保持锁定姿势「${state.lockedPosture}」`
          : "任意舒适暴露姿势";
        const tRes = await B.runTimer({
          title: "真言逼供 · 30 秒轻挠作答",
          desc: `请 <b>${esc(state.master)}</b> 在 <b>${esc(postureHint)}</b> 下用手指或羽毛轻挠干扰，<b>${esc(state.victim)}</b> 须在倒计时结束前完整诚实回答：<br><b>「${esc(question)}」</b>`,
          minutes: 0.5,
          failAddsMinutes: 0.5,
          icon: "interrogate",
        });
        if (tRes && tRes.result === "surrender") {
          await triggerGameSurrender();
        }
      } else {
        await runLockedAwarePunishment({
          title: "拒答真言 · 升级重刑销雷",
          prefix: "拒答真言 · 重刑销雷",
          minCruelty: 2,
          durMult: state.diff.durMult * 1.25,
        });
      }
      return;
    }

    // 3. 定姿枷锁雷
    if (mType === "shackle") {
      const shared = Store().loadShared ? Store().loadShared() : {};
      const userPostures = Array.isArray(shared.postures) && shared.postures.length
        ? shared.postures
        : HIGH_EXPOSURE_POSTURES;
      const highPool = userPostures.filter((p) => HIGH_EXPOSURE_POSTURES.includes(p));
      const chosenPosture = pick(highPool.length ? highPool : userPostures);

      state.lockedPosture = chosenPosture;
      state.lockedPostureLeft = 6;
      updateHUD();
      setToast(`踩中【定姿枷锁雷】！已锁定姿势「${chosenPosture}」（持续 6 格安全区）`, "danger");

      await B.showModal(
        B.cardHTML({
          icon: "chain",
          tag: meta.tag,
          tagCls: meta.tagCls,
          title: `定姿枷锁 · 锁定「${esc(chosenPosture)}」`,
          desc:
            `暗雷射出鎏金锁链！<b>${esc(state.victim)}</b> 立即摆出高暴露姿势<b>「${esc(chosenPosture)}」</b>！<br>` +
            `先接受一轮上枷试刑，且<b>接下来连续翻开 6 格安全区期间必须全程保持该姿势</b>方可解锁！`,
          sub: "若途中再踩其他暗雷，也将强制在此锁定姿势下受刑。",
        }),
        [{ text: "领命上枷 · 执行试刑", cls: "btn-gold", value: true }]
      );

      await runLockedAwarePunishment({
        title: `上枷试刑 · 锁定「${chosenPosture}」`,
        durMult: Math.max(0.5, state.diff.durMult * 0.7),
      });
      return;
    }

    // 4. 极刑震荡雷
    if (mType === "shock") {
      state.minCrueltyBoost = Math.max(state.minCrueltyBoost, 2);
      const shared = Store().loadShared ? Store().loadShared() : {};
      const massagerEnabled = shared.massager !== false;

      // 判断当前锁定姿势（或可选姿势库）是否露出双脚
      let postureExposesFeet = false;
      if (state.lockedPosture) {
        const prof = B.getPostureProfile ? B.getPostureProfile(state.lockedPosture) : { feet: true };
        postureExposesFeet = Boolean(prof && prof.feet);
      } else {
        const feetPostures = B.filterCompatiblePostures
          ? B.filterCompatiblePostures({ requireFeet: true })
          : ["足枷"];
        postureExposesFeet = feetPostures.length > 0 && !(Array.isArray(shared.blockedParts) && shared.blockedParts.includes("脚心"));
      }

      const canActivateAlwaysOn = massagerEnabled && postureExposesFeet && state.revealedSafe < state.totalSafe;

      if (canActivateAlwaysOn) {
        state.massagerAlwaysOn = true;
        state.massagerSafeLeft = 8;
        plantPowerOffRune();
        updateHUD();
        playSfx("alarmBeep", "danger");
        setToast("极刑震荡雷触发！【脚心按摩仪常开状态】已激活，快挖出电源关闭符！", "danger");

        await B.showModal(
          B.cardHTML({
            icon: "massager",
            tag: "极刑震荡雷 · 常开处刑",
            tagCls: "tag-danger",
            title: "脚心按摩仪常开状态激活！",
            desc:
              `1. 全场器具残忍度底线提升至 <b>II 级（残忍）</b>以上！<br>` +
              `2. 请 <b>${esc(state.master)}</b> 立即将<b>脚心按摩仪固定在 ${esc(state.victim)} 脚心保持常开震动</b>！<br>` +
              `3. <b>${esc(state.victim)}</b> 必须顶着脚心持续震动继续排雷，直到在棋盘中挖出隐藏的<b>「电源关闭符」</b>（或连续排开 <b>8 格安全区</b>）方可关机断电！`,
            sub: "现在先执行本颗震荡雷的破甲处刑，随后保持按摩仪常开继续排雷！",
          }),
          [{ text: "开启按摩仪 · 承受破甲刑", cls: "btn-danger", value: true }]
        );

        await runLockedAwarePunishment({
          title: "极刑震荡 · 破甲处刑",
          minCruelty: 2,
          reqs: { requireFeet: true },
          durMult: Math.max(0.55, state.diff.durMult * 0.75),
        });
      } else {
        updateHUD();
        setToast("踩中【极刑震荡雷】！残忍度强制提升至 II 级以上！", "danger");
        await runLockedAwarePunishment({
          title: "极刑震荡雷 · 高压重刑",
          prefix: "踩中【极刑震荡雷】",
          minCruelty: 2,
          durMult: state.diff.durMult * 1.15,
        });
      }
      return;
    }

    // 5. 连锁殉爆雷
    if (mType === "chain") {
      const adjHiddenMines = neighbors(cell.r, cell.c).filter(
        (n) => n.isMine && !n.revealed && !n.flagged
      );
      let extraMine = null;
      if (adjHiddenMines.length > 0) {
        extraMine = pick(adjHiddenMines);
        extraMine.revealed = true;
        extraMine.neutralized = true;
        extraMine.sonarState = null;
        state.clearedMines++;
        state.minesHitCount++;
        renderCell(extraMine);
        triggerBlastFlash();
        playSfx("danger");
      }
      updateHUD();

      const extraMsg = extraMine
        ? `剧烈冲击波顺带引爆了相邻的另一颗<b>【${esc(MINE_META[extraMine.mineType].name)}】</b>，双雷齐炸合并处刑！`
        : `冲击波席卷四周（周围无未插旗暗雷可连爆），但震爆核心威力全额倾泻！`;

      setToast(
        extraMine
          ? "【连锁殉爆雷】引爆相邻暗雷双雷同炸！刑期 ×1.5！"
          : "【连锁殉爆雷】剧烈震爆！触发 ×1.5 升级重刑！",
        "danger"
      );

      await B.showModal(
        B.cardHTML({
          icon: "warn",
          tag: meta.tag,
          tagCls: meta.tagCls,
          title: extraMine ? "连锁殉爆 · 双雷齐炸！" : "连锁殉爆 · 重度震爆！",
          desc: `${extraMsg}<br>本轮肉身销雷惩罚时长强制升级为 <b>×1.5 倍</b>！`,
        }),
        [{ text: "硬扛双倍冲击 · 开始销雷", cls: "btn-danger", value: true }]
      );

      await runLockedAwarePunishment({
        title: "连锁殉爆 · 1.5 倍重刑销雷",
        minCruelty: 2,
        durMult: state.diff.durMult * 1.5,
      });
    }
  }

  /* ---------------- 三大秘境符文与「献祭探路」 ---------------- */
  function toggleSonarArm() {
    if (state.busy || state.finished) return;
    if (state.sonarArmed) {
      state.sonarArmed = false;
      updateHUD();
      setToast("已取消声呐透视瞄准");
      return;
    }
    if (state.runes.sonar <= 0) return;
    state.sonarArmed = true;
    playSfx("radarPing", "ding");
    updateHUD();
    setToast("【声呐已就绪】请点击棋盘任意格，透视扫描周围 3×3 暗雷轮廓 4 秒！", "highlight");
  }

  function triggerSonarAt(r, c) {
    if (!state.sonarArmed || state.runes.sonar <= 0) return;
    if (!state.initialized) {
      placeMinesAfterFirstClick(r, c);
    }

    state.sonarArmed = false;
    state.runes.sonar--;
    playSfx("radarPing", "magic");
    vibrate([15, 25, 15]);

    if (state.sonarTimer) {
      clearTimeout(state.sonarTimer);
      clearSonarOverlay();
    }

    const scanned = [];
    let detectedMines = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= state.rows || nc < 0 || nc >= state.cols) continue;
        const cell = state.cells[nr][nc];
        if (cell.revealed || cell.flagged) continue;
        cell.sonarState = cell.isMine ? "mine" : "safe";
        if (cell.isMine) detectedMines++;
        scanned.push(cell);
        renderCell(cell);
      }
    }

    updateHUD();
    setToast(
      detectedMines > 0
        ? `声呐回波：该 3×3 区域探测到 ${detectedMines} 颗未插旗暗雷（红芒显影 4 秒，快插旗！）`
        : "声呐回波：该 3×3 区域未发现隐藏暗雷，皆为安全净土！",
      detectedMines > 0 ? "danger" : "highlight"
    );

    state.sonarTimer = setTimeout(() => {
      clearSonarOverlay();
      state.sonarTimer = null;
    }, 4200);
  }

  function clearSonarOverlay() {
    if (!state) return;
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.sonarState) {
          cell.sonarState = null;
          renderCell(cell);
        }
      }
    }
  }

  async function activateCleanseRune() {
    if (state.busy || state.finished || state.runes.cleanse <= 0) return;
    const hasDebuff = Boolean(
      state.lockedPosture || state.massagerAlwaysOn || state.minCrueltyBoost > 1
    );
    if (!hasDebuff) return;

    state.runes.cleanse--;
    const wasMassager = state.massagerAlwaysOn;
    state.lockedPosture = "";
    state.lockedPostureLeft = 0;
    state.massagerAlwaysOn = false;
    state.massagerSafeLeft = 0;
    state.minCrueltyBoost = 1;
    clearAllPowerRunes();

    playSfx("magic", "success");
    vibrate([20, 30, 20]);
    updateHUD();
    setToast("【净身解咒符】生效！已涤荡全部定姿枷锁、常开按摩仪与极刑余威！", "highlight");

    if (wasMassager && Bio().showAutoModal && Bio().cardHTML) {
      await Bio().showAutoModal(
        Bio().cardHTML({
          icon: "reward",
          tag: "净身解咒 · 万邪退散",
          tagCls: "tag-reward",
          title: "全负面枷锁已净除！",
          desc: `净身符绽放金光，请 <b>${esc(state.master)}</b> 立即关闭常开脚心按摩仪并解除定姿束缚！`,
        }),
        1800
      );
    }
  }

  async function handleSacrificeProbe() {
    if (state.busy || state.finished) return;
    const B = Bio();

    // 若尚未首击，提醒直接点击任意格必为绿洲无需献祭
    if (!state.initialized) {
      playSfx("ding");
      setToast("首击 100% 必开 3×3 无雷绿洲，无需献祭，请直接点击任意格开局！", "highlight");
      return;
    }

    // 寻找一格未翻开的安全格（优先选紧贴已翻开数字格的前沿推理格）
    const frontierSafe = [];
    const anySafe = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.isMine || cell.revealed) continue;
        anySafe.push(cell);
        if (!cell.flagged && neighbors(r, c).some((n) => n.revealed && n.adjMines > 0)) {
          frontierSafe.push(cell);
        }
      }
    }
    const targetPool = frontierSafe.length > 0 ? frontierSafe : anySafe;
    if (!targetPool.length) return;

    const ok = await B.showModal(
      B.cardHTML({
        icon: "chrono",
        tag: "献祭探路 · 肉身换情报",
        tagCls: "tag-gamble",
        title: "甘愿捱痒 30 秒换稳开 1 格？",
        desc:
          `二选一死局不敢盲赌？只要 <b>${esc(state.victim)}</b> 主动献出自己，任由 <b>${esc(state.master)}</b> 自由挠痒 <b>30 秒</b>，秘境罗盘就将为你<b>精准点亮并安全翻开 1 格前沿净土</b>！`,
        sub: state.lockedPosture
          ? `当前处于定姿枷锁中，献祭期间须保持「${esc(state.lockedPosture)}」姿势！`
          : "献祭期间由司刑官任选顺手器具与部位施刑。",
      }),
      [
        { text: "甘愿献祭 · 开始 30 秒计时", cls: "btn-gold", value: true },
        { text: "算了，我自己赌！", cls: "btn-outline", value: false },
      ]
    );

    if (!ok) return;

    state.busy = true;
    let surrendered = false;
    try {
      if (B.runTimer) {
        const tRes = await B.runTimer({
          title: "献祭探路 · 30 秒肉身抵债",
          desc: `请 <b>${esc(state.master)}</b> 尽情施展 30 秒挠痒；倒计时归零后系统立即为你安全破开一处前沿迷雾！`,
          minutes: 0.5,
          failAddsMinutes: 0.5,
          icon: "chrono",
        });
        if (tRes && tRes.result === "surrender") {
          surrendered = true;
          await triggerGameSurrender();
        }
      }
    } finally {
      state.busy = false;
    }
    if (surrendered || state.finished) return;

    const chosen = pick(targetPool);
    if (chosen.flagged) {
      chosen.flagged = false;
      state.flagCount = Math.max(0, state.flagCount - 1);
    }
    playSfx("magic", "success");
    await revealCellsSequence([chosen]);
    if (chosen.el) {
      chosen.el.classList.add("sacrificed-glow");
      setTimeout(() => chosen.el && chosen.el.classList.remove("sacrificed-glow"), 2200);
    }
  }

  /* ---------------- 胜负与认输裁决 ---------------- */
  function checkWinCondition() {
    if (!state || state.finished) return;
    if (state.revealedSafe < state.totalSafe) return;

    state.finished = true;
    state.massagerAlwaysOn = false;
    state.lockedPosture = "";
    if (state.sonarTimer) clearTimeout(state.sonarTimer);
    updateHUD();

    // 自动为所有剩余未揭暗雷插上金羽旗庆祝
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.isMine && !cell.revealed && !cell.flagged) {
          cell.flagged = true;
          renderCell(cell);
        }
      }
    }

    playSfx("fanfare", "success");
    const B = Bio();
    if (B.showVictory) {
      B.showVictory({
        title: "雷区肃清 · 加冕通关",
        desc:
          `恭喜 <b>${esc(state.victim)}</b> 在「${esc(state.diff.name)}（${state.rows}×${state.cols}）」雷区中排空全部 <b>${state.totalSafe}</b> 处安全净土` +
          (state.minesHitCount > 0
            ? `，并以肉身硬扛销雷 <b>${state.minesHitCount}</b> 颗！`
            : `，且全程<b>零踩雷完美无伤通关</b>！`),
        winReward: state.winReward,
        replayText: "再排一局",
        lobbyHref: "../../index.html",
        onReplay: () => returnToSetup(),
      });
    }
  }

  async function handleSurrender() {
    if (!state || state.busy || state.finished) return;
    const B = Bio();
    const ok = await B.showModal(
      B.cardHTML({
        icon: "warn",
        tag: "认输确认 · 终极密令警告",
        tagCls: "tag-danger",
        title: "确定举白旗投降？",
        desc: `当前已排开 <b>${state.revealedSafe} / ${state.totalSafe}</b> 格安全区。一旦认输，将立即揭晓并执行保密的<b>【认输终极惩罚】</b>！`,
      }),
      [
        { text: "咬牙继续排雷", cls: "btn-outline", value: false },
        { text: "扛不住了 · 确认认输", cls: "btn-danger", value: true },
      ]
    );
    if (!ok) return;
    await triggerGameSurrender();
  }

  /* ---------------- 页面切换与事件绑定 ---------------- */
  function startGame() {
    persistSettings();
    if (Store().markPlayed) Store().markPlayed(SLUG);

    state = createFreshState();
    buildGridDOM();
    setInputMode("reveal");
    updateHUD();
    setToast("首击必开 3×3 无雷绿洲 · 左键翻开 / 右键或长按 0.26s 插金羽旗");

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    playSfx("ding");
  }

  function returnToSetup() {
    if (state && state.sonarTimer) clearTimeout(state.sonarTimer);
    document.body.classList.remove("tier-ambient-1", "tier-ambient-2");
    document.body.classList.add("tier-ambient-0");
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadSettingsToUI();
  }

  function setInputMode(mode) {
    if (!state) return;
    state.inputMode = mode;
    const revBtn = $("#mode-reveal");
    const flgBtn = $("#mode-flag");
    revBtn.classList.toggle("active", mode === "reveal");
    revBtn.setAttribute("aria-pressed", mode === "reveal" ? "true" : "false");
    flgBtn.classList.toggle("active", mode === "flag");
    flgBtn.setAttribute("aria-pressed", mode === "flag" ? "true" : "false");
  }

  async function showQuickHelpModal() {
    const B = Bio();
    if (!B.showModal || !B.cardHTML) return;
    await B.showModal(
      B.cardHTML({
        icon: "dex",
        tag: "秘境扫雷 · 战术指南",
        tagCls: "tag-challenge",
        title: "肉身销雷与强开法则",
        desc:
          `1. <b>肉身扛雷不重开</b>：踩雷后承受对应诡雷惩罚，该格即化为「已肉身销雷」，计入周围数字雷数。<br>` +
          `2. <b>九宫格强开</b>：点击已翻开的数字格，当周围「金羽旗 + 已销雷」等于该数字时，自动翻开周围其余暗格（插错旗会连环炸雷！）。<br>` +
          `3. <b>长按插旗</b>：手机端可切底部「插金羽旗」，或在探雷模式下长按方砖 0.26 秒直接插旗。<br>` +
          `4. <b>献祭探路</b>：盲猜卡壳时点击「献祭探路」，受痒 30 秒换系统稳开 1 格前沿净土！`,
      }),
      [{ text: "明了 · 返回雷区", cls: "btn-gold", value: true }]
    );
  }

  function bindEvents() {
    // 音效按钮
    const onToggleSound = () => {
      if (Audio().toggle) Audio().toggle();
      syncSoundButtons();
      playSfx("tick");
    };
    $("#btn-sound").addEventListener("click", onToggleSound);
    $("#btn-setup-sound").addEventListener("click", onToggleSound);

    // 设置表单实时同步摘要
    ["#input-victim", "#input-master", "#input-win-reward", "#input-ultimate"].forEach((sel) => {
      $(sel).addEventListener("input", () => {
        persistSettings();
        refreshSetupSummary();
      });
    });
    ["#input-massager", "#input-spank", "#mine-truth", "#mine-shackle", "#mine-shock", "#mine-chain"].forEach((sel) => {
      $(sel).addEventListener("change", () => {
        playSfx("tick");
        persistSettings();
        refreshSetupSummary();
      });
    });

    $$("#diff-grid .diff-card").forEach((card) => {
      card.addEventListener("click", () => {
        playSfx("tick");
        selectDiffCard(card.dataset.diff, true);
      });
    });

    // 保密终极密令遮蔽开关
    $("#btn-toggle-secret").addEventListener("click", () => {
      const btn = $("#btn-toggle-secret");
      const ta = $("#input-ultimate");
      const masked = ta.classList.toggle("secret-masked");
      btn.setAttribute("aria-pressed", masked ? "true" : "false");
      btn.textContent = masked ? "已遮蔽（点击显形）" : "遮蔽防偷看";
      playSfx("tick");
    });

    $("#btn-start").addEventListener("click", startGame);

    // 局内操作
    $("#mode-reveal").addEventListener("click", () => {
      playSfx("tick");
      setInputMode("reveal");
    });
    $("#mode-flag").addEventListener("click", () => {
      playSfx("tick");
      setInputMode("flag");
    });

    $("#rune-sonar").addEventListener("click", toggleSonarArm);
    $("#rune-cleanse").addEventListener("click", activateCleanseRune);
    $("#btn-sacrifice").addEventListener("click", handleSacrificeProbe);

    $("#btn-restart").addEventListener("click", async () => {
      if (!state || state.busy) return;
      if (state.initialized && !state.finished && state.revealedSafe > 0) {
        const ok = await Bio().showModal(
          Bio().cardHTML({
            icon: "portal",
            tag: "重新布雷",
            tagCls: "tag-challenge",
            title: "重新开启新雷区？",
            desc: "当前雷区进度与枷锁状态将被清空，按当前难度重新生成一片新雷区。",
          }),
          [
            { text: "继续当前局", cls: "btn-outline", value: false },
            { text: "重新布雷", cls: "btn-gold", value: true },
          ]
        );
        if (!ok) return;
      }
      startGame();
    });

    $("#btn-edit-setup").addEventListener("click", async () => {
      if (state && state.busy) return;
      if (state && state.initialized && !state.finished && state.revealedSafe > 0) {
        const ok = await Bio().showModal(
          Bio().cardHTML({
            icon: "portal",
            tag: "返回陈设厅",
            tagCls: "tag-challenge",
            title: "返回调整难度与诡雷配置？",
            desc: "返回设置页将结束当前未完成的雷区进度。",
          }),
          [
            { text: "留在雷区", cls: "btn-outline", value: false },
            { text: "返回设置页", cls: "btn-gold", value: true },
          ]
        );
        if (!ok) return;
      }
      returnToSetup();
    });

    $("#btn-help").addEventListener("click", showQuickHelpModal);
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
