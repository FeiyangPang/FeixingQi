"use strict";

/* ==========================================================================
 *  扫雷 (minesweeper)
 *  经典 9x9 扫雷 · 踩雷不重开挨一轮挠接着扫 · 可选 1 颗按摩仪雷 · 可选轮流扫
 * ========================================================================== */
(function () {
  const SLUG = "minesweeper";
  const DEFAULT_WIN_REWARD = "被请客吃饭一次";
  const LEGACY_REWARDS = ["对方请客大餐一顿"];
  const LONG_PRESS_MS = 380;
  const MASSAGER_SAFE_GOAL = 6;
  const MASSAGER_MAX_SEC = 180;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const DIFFICULTIES = {
    easy: {
      key: "easy",
      name: "轻松",
      rows: 9,
      cols: 9,
      mines: 8,
      tier: 0,
      durMult: 1.0,
      desc: "很少踩雷，适合先热热身。",
    },
    normal: {
      key: "normal",
      name: "普通",
      rows: 9,
      cols: 9,
      mines: 13,
      tier: 0,
      durMult: 1.0,
      desc: "偶尔要猜一把，踩到一两颗很正常。",
    },
    spicy: {
      key: "spicy",
      name: "刺激",
      rows: 9,
      cols: 9,
      mines: 19,
      tier: 1,
      durMult: 1.0,
      desc: "经常得猜，大概会踩好几颗。",
    },
    hell: {
      key: "hell",
      name: "地狱",
      rows: 9,
      cols: 9,
      mines: 26,
      tier: 1,
      durMult: 0.8,
      desc: "几乎每局都要挨好几轮挠。",
    },
  };

  const LEGACY_DIFF_MAP = {
    breeze: "easy",
    standard: "normal",
    abyss: "spicy",
    hell: "hell",
  };

  const CELL_ICONS = {
    flag: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4c4.5-1 8 1.5 13.5 0l-2.6 5.2L18.5 14c-5.5 1.5-9-1-13.5 0" fill="currentColor" fill-opacity=".35"/></svg>`,
    mineCleared: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5.5" fill="currentColor" fill-opacity=".32"/><line x1="12" y1="2.5" x2="12" y2="5.5"/><line x1="12" y1="18.5" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="5.5" y2="12"/><line x1="18.5" y1="12" x2="21.5" y2="12"/><line x1="5.3" y1="5.3" x2="7.5" y2="7.5"/><line x1="16.5" y1="16.5" x2="18.7" y2="18.7"/><line x1="18.7" y1="5.3" x2="16.5" y2="7.5"/><line x1="7.5" y1="16.5" x2="5.3" y2="18.7"/></svg>`,
    massagerMine: `<svg class="cell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".35"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M4.6 4.6a10.5 10.5 0 0 0 0 14.8"/><path d="M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/></svg>`,
  };

  const GAME_DEFAULTS = {
    difficulty: "normal",
    mode: "solo", // "solo" | "turns"
    massagerMine: true,
    winReward: DEFAULT_WIN_REWARD,
  };

  let gameCfg = Object.assign({}, GAME_DEFAULTS);
  let state = null;

  /* ---------------- 共享引擎桥接 ---------------- */
  const LP = () => window.LaPlume || {};
  const Audio = () => (LP().AudioFX || {});
  const Store = () => (LP().ProfileStore || {});
  const Bio = () => (LP().Biomech || {});
  const FX = () => window.TKFX || {};

  function cellCenter(cell) {
    if (!cell || !cell.el) return null;
    const rect = cell.el.getBoundingClientRect();
    if (!rect.width && !rect.height) return null;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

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

  function canEnableMassagerMine(shared) {
    const p = shared || getSharedProfile();
    const blocked = Array.isArray(p.blockedParts) ? p.blockedParts : [];
    return p.massager !== false && !blocked.includes("脚心");
  }

  /* ---------------- 纯布雷算法（同时供脚本验收调用） ---------------- */
  function generateMineLayout(rows, cols, mineCount, r0, c0, withMassager) {
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        row.push({ r, c, isMine: false, mineType: "normal", adjMines: 0 });
      }
      grid.push(row);
    }

    const candidates = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.abs(r - r0) <= 1 && Math.abs(c - c0) <= 1) continue;
        candidates.push(grid[r][c]);
      }
    }

    const chosen = shuffle(candidates).slice(0, Math.min(mineCount, candidates.length));
    chosen.forEach((cell) => {
      cell.isMine = true;
      cell.mineType = "normal";
    });

    if (withMassager && chosen.length > 0) {
      pick(chosen).mineType = "massager";
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].isMine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc].isMine) {
              count++;
            }
          }
        }
        grid[r][c].adjMines = count;
      }
    }

    return grid;
  }

  /* ---------------- 全局暂停按钮管理 ---------------- */
  function showPauseButton() {
    const B = Bio();
    if (typeof B.mountPauseButton === "function") {
      B.mountPauseButton({
        onEnd: () => {
          stopMassagerTimer();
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

  /* ---------------- 设置页初始化与双向同步 ---------------- */
  function syncSoundButtons() {
    const on = Audio().enabled !== false;
    ["#btn-sound", "#btn-setup-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", on ? "on" : "off");
    });
  }

  function normalizeDifficulty(raw) {
    if (DIFFICULTIES[raw]) return raw;
    if (LEGACY_DIFF_MAP[raw]) return LEGACY_DIFF_MAP[raw];
    return GAME_DEFAULTS.difficulty;
  }

  function normalizeReward(saved) {
    if (!saved || typeof saved.winReward !== "string") return DEFAULT_WIN_REWARD;
    const trimmed = saved.winReward.trim();
    if (LEGACY_REWARDS.includes(trimmed)) return DEFAULT_WIN_REWARD;
    return saved.winReward;
  }

  function getRuleLines(useMassager, mode) {
    const line1 = "和普通扫雷一样：点开格子，数字是它周围的雷数，手机长按、电脑右键可以插旗。";
    const line2 = useMassager
      ? "踩到雷不会输，转一次轮盘挨一轮挠，挠完接着扫；踩到按摩仪雷，要开着按摩仪再翻开 6 个格子才能关。"
      : "踩到雷不会输，转一次轮盘挨一轮挠，挠完接着扫。";
    const line3 = mode === "turns"
      ? "把所有没雷的格子都翻开就结束，踩雷少的人赢，兑现奖励。"
      : "把所有没雷的格子都翻开就赢，赢的人兑现奖励。";
    return [line1, line2, line3];
  }

  function updateSetupRules() {
    const shared = getSharedProfile();
    const effectiveMassager = canEnableMassagerMine(shared) && Boolean(gameCfg.massagerMine);
    const [l1, l2, l3] = getRuleLines(effectiveMassager, gameCfg.mode);
    $("#rule-line-1").textContent = l1;
    $("#rule-line-2").textContent = l2;
    $("#rule-line-3").textContent = l3;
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
    refreshSetupSummary();
  }

  function selectDiffCard(diffKey, save = true) {
    const safeKey = normalizeDifficulty(diffKey);
    gameCfg.difficulty = safeKey;
    $$("#diff-grid .diff-card").forEach((btn) => {
      const active = btn.dataset.diff === safeKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
    refreshSetupSummary();
  }

  function selectModeChip(mode, save = true) {
    const safeMode = mode === "turns" ? "turns" : "solo";
    gameCfg.mode = safeMode;
    $$("#mode-grid .mode-chip").forEach((btn) => {
      const active = btn.dataset.mode === safeMode;
      btn.classList.toggle("active", active);
      btn.classList.toggle("btn-gold", active);
      btn.classList.toggle("btn-outline", !active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (save) persistSettings();
    updateSetupRules();
    refreshSetupSummary();
  }

  function loadSettingsToUI() {
    const shared = getSharedProfile();
    const saved = Store().loadGame ? Store().loadGame(SLUG, {}) : {};

    gameCfg = {
      difficulty: normalizeDifficulty(saved.difficulty),
      mode: saved.mode === "turns" ? "turns" : "solo",
      massagerMine: typeof saved.massagerMine === "boolean" ? saved.massagerMine : true,
      winReward: normalizeReward(saved),
    };

    $("#input-victim").value = shared.victim || "";
    $("#input-master").value = shared.master || "";
    $("#input-win-reward").value = gameCfg.winReward;

    const toolCount = Array.isArray(shared.tools) ? shared.tools.length : 6;
    const blockedCount = Array.isArray(shared.blockedParts) ? shared.blockedParts.length : 0;
    $("#shared-arsenal-summary").textContent = `工具 ${toolCount} 件 · 禁区 ${blockedCount} 处`;

    const massagerAllowed = canEnableMassagerMine(shared);
    const massagerInput = $("#input-massager-mine");
    const massagerNote = $("#massager-mine-note");
    const toggleWrap = $("#massager-mine-toggle-wrap");

    massagerInput.disabled = !massagerAllowed;
    massagerInput.checked = massagerAllowed ? Boolean(gameCfg.massagerMine) : false;
    toggleWrap.classList.toggle("is-disabled", !massagerAllowed);
    massagerNote.textContent = massagerAllowed
      ? "本局随机藏 1 颗按摩仪雷，踩到要开着按摩仪再翻开 6 格（最多开 3 分钟）。"
      : "需要先在大厅勾选按摩仪、且脚心没设禁区";

    const currentRel = typeof Store().getRelation === "function"
      ? Store().getRelation(shared)
      : (shared.relation || "stranger");
    selectRelationChip(currentRel, false);
    selectDiffCard(gameCfg.difficulty, false);
    selectModeChip(gameCfg.mode, false);
    updateSetupRules();
    syncSoundButtons();
    refreshSetupSummary();
  }

  function persistSettings() {
    const victim = ($("#input-victim").value || "").trim();
    const master = ($("#input-master").value || "").trim();

    if (Store().saveShared) {
      Store().saveShared({ victim, master });
    }

    const massagerInput = $("#input-massager-mine");
    if (!massagerInput.disabled) {
      gameCfg.massagerMine = massagerInput.checked;
    }
    gameCfg.winReward = ($("#input-win-reward").value || "").trim();

    if (Store().saveGame) {
      Store().saveGame(SLUG, gameCfg);
    }
  }

  function refreshSetupSummary() {
    const shared = getSharedProfile();
    const rawVictim = ($("#input-victim").value || "").trim();
    const rawMaster = ($("#input-master").value || "").trim();
    const victimName = rawVictim || "玩家1";
    const masterName = rawMaster || "玩家2";
    const diff = DIFFICULTIES[gameCfg.difficulty];
    const effectiveMassager = canEnableMassagerMine(shared) && Boolean(gameCfg.massagerMine);
    const reward = ($("#input-win-reward").value || "").trim();

    $("#sum-victim").textContent = victimName;
    $("#sum-master").textContent = masterName;
    $("#sum-grid").textContent = `${diff.name} · ${diff.rows}×${diff.cols}（${diff.mines} 颗雷）`;
    $("#sum-mode").textContent = gameCfg.mode === "turns" ? "两人轮流扫" : "被挠方一个人扫";
    $("#sum-massager").textContent = effectiveMassager ? "开（1 颗）" : "关";
    $("#sum-reward").textContent = reward || "无";
  }

  /* ---------------- 棋局状态与构建 ---------------- */
  function createFreshState() {
    const shared = getSharedProfile();
    const diff = DIFFICULTIES[gameCfg.difficulty];
    const victimName = getDisplayName("victim", shared);
    const masterName = getDisplayName("master", shared);
    const useMassagerMine = canEnableMassagerMine(shared) && Boolean(gameCfg.massagerMine);

    const cells = [];
    for (let r = 0; r < diff.rows; r++) {
      const row = [];
      for (let c = 0; c < diff.cols; c++) {
        row.push({
          r,
          c,
          isMine: false,
          mineType: "normal",
          adjMines: 0,
          revealed: false,
          flagged: false,
          neutralized: false,
          el: null,
        });
      }
      cells.push(row);
    }

    return {
      victim: victimName,
      master: masterName,
      players: [victimName, masterName],
      mode: gameCfg.mode,
      turnIdx: 0,
      hitsByPlayer: [0, 0],
      winReward: gameCfg.winReward,
      diff,
      rows: diff.rows,
      cols: diff.cols,
      totalMines: diff.mines,
      totalSafe: diff.rows * diff.cols - diff.mines,
      useMassagerMine,
      cells,
      initialized: false,
      busy: false,
      finished: false,
      inputMode: "reveal", // "reveal" | "flag"

      revealedSafe: 0,
      flagCount: 0,
      clearedMines: 0,
      minesHitCount: 0,

      // 按摩仪雷状态
      massagerActive: false,
      massagerJustClosed: false,
      massagerTargetIdx: 0,
      massagerSafeLeft: 0,
      massagerSecLeft: 0,
      massagerTimer: null,
      massagerPendingOffModal: false,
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
    const layout = generateMineLayout(
      state.rows,
      state.cols,
      state.totalMines,
      r0,
      c0,
      state.useMassagerMine
    );
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        state.cells[r][c].isMine = layout[r][c].isMine;
        state.cells[r][c].mineType = layout[r][c].mineType;
        state.cells[r][c].adjMines = layout[r][c].adjMines;
      }
    }
    state.initialized = true;
  }

  /* ---------------- 棋盘 DOM 渲染与状态刷新 ---------------- */
  function buildGridDOM() {
    const grid = $("#ms-grid");
    grid.innerHTML = "";
    grid.style.setProperty("--cols", String(state.cols));
    grid.classList.remove("dense-10", "dense-12");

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
    let lastLongPressAt = 0;
    let startX = 0;
    let startY = 0;

    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (state.busy || state.finished) return;
      if (longPressed || (lastLongPressAt > 0 && performance.now() - lastLongPressAt < 650)) return;
      if (!cell.revealed) toggleFlag(cell);
    });

    el.addEventListener("pointerdown", (e) => {
      if (e.button === 2 || state.busy || state.finished) return;
      longPressed = false;
      startX = e.clientX;
      startY = e.clientY;
      clearTimeout(pressTimer);

      if (!cell.revealed) {
        pressTimer = setTimeout(() => {
          longPressed = true;
          lastLongPressAt = performance.now();
          vibrate(24);
          toggleFlag(cell);
        }, LONG_PRESS_MS);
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
    el.removeAttribute("title");
    el.innerHTML = "";

    if (!cell.revealed) {
      el.classList.add("unrevealed");
      if (cell.flagged) {
        el.classList.add("flagged");
        el.innerHTML = CELL_ICONS.flag;
      }
      return;
    }

    el.classList.add("revealed");
    if (cell.isMine) {
      el.classList.add("mine-cleared");
      if (cell.mineType === "massager") {
        el.classList.add("mine-massager");
        el.innerHTML = CELL_ICONS.massagerMine;
        el.title = "按摩仪雷（已踩过）";
      } else {
        el.innerHTML = CELL_ICONS.mineCleared;
        el.title = "踩过的雷";
      }
      return;
    }

    if (cell.adjMines > 0) {
      el.classList.add("has-num");
      el.setAttribute("data-num", String(cell.adjMines));
      el.textContent = String(cell.adjMines);
    }
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, "0")}`;
  }

  function updateHUD() {
    if (!state) return;
    const remMines = Math.max(0, state.totalMines - state.clearedMines - state.flagCount);
    const isTurns = state.mode === "turns";
    const curPlayer = state.players[state.turnIdx];

    $("#header-players").textContent = `${state.victim} · ${state.master}`;

    const badgeTurn = $("#badge-turn");
    badgeTurn.hidden = !isTurns;
    if (isTurns) {
      badgeTurn.textContent = `轮到：${curPlayer}`;
    }

    $("#badge-mines").textContent = `还剩 ${remMines} 颗雷 · 踩过 ${state.clearedMines} 颗`;
    $("#badge-safe").textContent = `已翻开 ${state.revealedSafe} / ${state.totalSafe}`;

    const mobTurn = $("#mob-turn-stat");
    const mobTurnSep = $("#mob-turn-sep");
    mobTurn.hidden = !isTurns;
    mobTurnSep.hidden = !isTurns;
    if (isTurns) {
      mobTurn.textContent = `轮到：${curPlayer}`;
    }
    $("#mob-mines-stat").textContent = `还剩 ${remMines} 颗雷`;
    $("#mob-cleared-stat").textContent = `踩过 ${state.clearedMines} 颗`;
    $("#mob-safe-stat").textContent = `已翻开 ${state.revealedSafe}/${state.totalSafe}`;

    const strip = $("#debuff-strip");
    const boardFrame = $("#board-frame");
    if (boardFrame) {
      boardFrame.classList.toggle("is-massager-active", Boolean(state.massagerActive));
    }
    if (state.massagerActive) {
      const whoPrefix = isTurns ? `（${esc(state.players[state.massagerTargetIdx])}）` : "";
      strip.innerHTML =
        `<span class="debuff-chip massager-on">` +
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/></svg>` +
        `<span>按摩仪开着${whoPrefix}：再翻开 ${state.massagerSafeLeft} 格就能关（剩余上限 ${formatMMSS(state.massagerSecLeft)}）</span>` +
        `</span>`;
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

  /* ---------------- 按摩仪雷 3 分钟安全上限计时 ---------------- */
  function stopMassagerTimer() {
    if (state && state.massagerTimer) {
      clearInterval(state.massagerTimer);
      state.massagerTimer = null;
    }
  }

  function startMassagerTimer() {
    stopMassagerTimer();
    if (!state) return;
    state.massagerTimer = setInterval(() => {
      if (!state || state.finished || !state.massagerActive) {
        stopMassagerTimer();
        return;
      }
      if (Bio().paused) return;
      state.massagerSecLeft = Math.max(0, state.massagerSecLeft - 1);
      updateHUD();
      if (state.massagerSecLeft <= 0) {
        stopMassagerTimer();
        state.massagerActive = false;
        state.massagerSafeLeft = 0;
        updateHUD();
        if (state.busy) {
          state.massagerPendingOffModal = true;
        } else {
          showMassagerOffModal();
        }
      }
    }, 1000);
  }

  async function showMassagerOffModal() {
    if (!state || state.finished) return;
    state.massagerPendingOffModal = false;
    playSfx("success");
    if (Bio().showModal && Bio().cardHTML) {
      await Bio().showModal(
        Bio().cardHTML({
          icon: "massager",
          tag: "按摩仪雷",
          tagCls: "tag-reward",
          title: "可以关掉按摩仪了",
          desc: "可以关掉并取下按摩仪，缓口气再继续扫。",
        }),
        [{ text: "关好了", cls: "btn-gold", value: true }]
      );
    }
  }

  /* ---------------- 交互主逻辑：翻开、插旗、快开 ---------------- */
  async function onCellPrimaryTap(cell) {
    if (cell.revealed) {
      if (!cell.isMine && cell.adjMines > 0) {
        await tryChordCell(cell);
      }
      return;
    }

    if (state.inputMode === "flag") {
      toggleFlag(cell);
      return;
    }

    if (cell.flagged) {
      playSfx("tick");
      setToast("这格插了旗，先长按拔掉再翻", "highlight");
      return;
    }

    await revealCellsSequence([cell], false);
  }

  function toggleFlag(cell) {
    if (cell.revealed || state.finished) return;
    cell.flagged = !cell.flagged;
    state.flagCount += cell.flagged ? 1 : -1;
    playSfx("tick");
    vibrate(14);
    renderCell(cell);
    if (cell.flagged && cell.el) {
      cell.el.classList.add("flag");
    }
    updateHUD();
    setToast(cell.flagged ? "插好旗了" : "拔掉旗了");
  }

  async function tryChordCell(numCell) {
    const adj = neighbors(numCell.r, numCell.c);
    const accountedMines = adj.filter(
      (n) => n.flagged || (n.isMine && n.revealed)
    ).length;
    const hiddenUnflagged = adj.filter((n) => !n.revealed && !n.flagged);

    if (!hiddenUnflagged.length) return;

    if (accountedMines < numCell.adjMines) {
      playSfx("tick");
      setToast(
        `周围要先标出 ${numCell.adjMines} 颗雷才能快开（现在 ${accountedMines} 颗）`,
        "highlight"
      );
      return;
    }

    if (accountedMines > numCell.adjMines) {
      playSfx("alarmBeep", "fail");
      setToast("旗插多了，检查一下", "danger");
      return;
    }

    playSfx("step", "tick");
    await revealCellsSequence(hiddenUnflagged, true);
  }

  async function revealCellsSequence(targetCells, fromChord = false) {
    if (!state || state.busy || state.finished) return;
    const curState = state;
    curState.busy = true;

    let didAction = false;

    try {
      let hitMine = null;
      let safeOpenedBatch = 0;
      let oasisOrigin = null;

      for (const startCell of targetCells) {
        if (startCell.revealed || startCell.flagged) continue;

        if (!curState.initialized) {
          placeMinesAfterFirstClick(startCell.r, startCell.c);
        }

        if (startCell.isMine) {
          // 一次快开最多只引爆 1 颗雷：碰到第一颗雷立即停止，其余格子不翻
          hitMine = startCell;
          didAction = true;
          break;
        }

        if (!oasisOrigin) oasisOrigin = startCell;

        // BFS 展开空白区（只翻安全格）
        const queue = [startCell];
        const visited = new Set([`${startCell.r},${startCell.c}`]);

        while (queue.length > 0) {
          const cur = queue.shift();
          if (cur.revealed || cur.flagged || cur.isMine) continue;

          cur.revealed = true;
          curState.revealedSafe++;
          safeOpenedBatch++;
          didAction = true;
          renderCell(cur);
          if (cur.el) {
            const dist = Math.hypot(cur.r - startCell.r, cur.c - startCell.c);
            cur.el.style.setProperty("--rev-delay", `${Math.min(130, Math.round(dist * 18))}ms`);
            cur.el.classList.add("reveal");
          }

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
        if (safeOpenedBatch >= 5 && oasisOrigin) {
          const pt = cellCenter(oasisOrigin);
          if (pt && typeof FX().burst === "function") {
            FX().burst(pt.x, pt.y, ["#93e4ff", "#c9f3ff", "#b7a3ff"]);
          }
        }
        playSfx(safeOpenedBatch >= 4 ? "ding" : "step");
        await onSafeTilesCleared(safeOpenedBatch);
      }

      if (state !== curState || curState.finished) return;

      if (hitMine) {
        await resolveMineHit(hitMine);
      }

      if (state !== curState || curState.finished) return;

      if (curState.massagerPendingOffModal) {
        await showMassagerOffModal();
      }

      if (state !== curState || curState.finished) return;

      updateHUD();
      const won = checkWinCondition();

      if (!won && state === curState && !curState.finished && didAction && curState.mode === "turns") {
        curState.turnIdx = 1 - curState.turnIdx;
        updateHUD();
        if (!hitMine) {
          setToast(`已翻开 ${curState.revealedSafe} / ${curState.totalSafe} · 轮到 ${curState.players[curState.turnIdx]}`);
        }
      }
    } finally {
      if (state === curState) curState.busy = false;
    }
  }

  async function onSafeTilesCleared(count) {
    let closedMassager = false;
    if (state.massagerActive) {
      const countsForMassager =
        state.mode === "solo" || state.turnIdx === state.massagerTargetIdx;
      if (countsForMassager) {
        state.massagerSafeLeft = Math.max(0, state.massagerSafeLeft - count);
        if (state.massagerSafeLeft === 0) {
          stopMassagerTimer();
          state.massagerActive = false;
          state.massagerJustClosed = true;
          closedMassager = true;
        }
      }
    }

    updateHUD();
    setToast(`已翻开 ${state.revealedSafe} / ${state.totalSafe}`);

    if (closedMassager && state.revealedSafe < state.totalSafe) {
      state.massagerJustClosed = false;
      await showMassagerOffModal();
    }
  }

  /* ---------------- 踩雷结算（普通雷 / 按摩仪雷） ---------------- */
  function triggerBlastFlash() {
    const fl = $("#blast-flash");
    if (!fl) return;
    fl.classList.remove("active");
    void fl.offsetWidth;
    fl.classList.add("active");
  }

  async function resolveMineHit(cell) {
    const B = Bio();
    const curState = state;

    cell.revealed = true;
    cell.flagged = false;
    cell.neutralized = true;
    curState.clearedMines++;
    curState.minesHitCount++;

    const actorIdx = curState.mode === "turns" ? curState.turnIdx : 0;
    const otherIdx = 1 - actorIdx;
    curState.hitsByPlayer[actorIdx]++;

    const victimName = curState.players[actorIdx];
    const masterName = curState.players[otherIdx];

    renderCell(cell);
    if (cell.el) cell.el.classList.add("just-hit");
    triggerBlastFlash();
    const hitPt = cellCenter(cell);
    const fx = FX();
    if (hitPt && typeof fx.burst === "function") {
      fx.burst(
        hitPt.x,
        hitPt.y,
        cell.mineType === "massager"
          ? ["#ff9fd0", "#b7a3ff", "#ff5f8f", "#ffffff"]
          : ["#ff5f8f", "#ff9fd0", "#ffffff"]
      );
    }
    if (typeof fx.shake === "function") {
      fx.shake($("#board-frame"), cell.mineType === "massager" ? 9 : 7);
    }
    if (typeof fx.flash === "function") {
      fx.flash("rgba(255, 95, 143, 0.42)", 420);
    }
    playSfx("danger");
    vibrate([55, 40, 85]);
    updateHUD();

    if (cell.mineType === "massager") {
      setToast("踩到按摩仪雷了！", "danger");
      if (B.showModal && B.cardHTML) {
        await B.showModal(
          B.cardHTML({
            icon: "massager",
            tag: "按摩仪雷",
            tagCls: "tag-danger",
            title: "按摩仪雷！",
            desc: `${esc(masterName)} 把按摩仪贴在 ${esc(victimName)} 的脚心，打开。${esc(victimName)} 再翻开 ${MASSAGER_SAFE_GOAL} 个格子就能关（最多开 3 分钟）。`,
          }),
          [{ text: "开好了，继续扫", cls: "btn-gold", value: true }]
        );
      }

      if (state !== curState || curState.finished) return;
      curState.massagerActive = true;
      curState.massagerTargetIdx = actorIdx;
      curState.massagerSafeLeft = MASSAGER_SAFE_GOAL;
      curState.massagerSecLeft = MASSAGER_MAX_SEC;
      updateHUD();
      startMassagerTimer();
      setToast(`按摩仪开着：再翻开 ${MASSAGER_SAFE_GOAL} 格就能关`, "danger");
      return;
    }

    // 普通雷：调用共享层 executePunishment（不抽姿势，秒制时长；按摩仪常开期间排除足部特殊工具）
    setToast("踩雷了！转轮盘", "danger");
    if (B.executePunishment) {
      await B.executePunishment({
        withPosture: false,
        tier: curState.diff.tier,
        durMult: curState.diff.durMult,
        reqs: curState.massagerActive ? { noSpecialFootTool: true } : {},
        title: "踩雷了",
        prefix: "踩雷了",
        victim: victimName,
        master: masterName,
        autoSurrender: false,
      });
    }
  }

  /* ---------------- 胜利判定 ---------------- */
  function checkWinCondition() {
    if (!state || state.finished) return false;
    if (state.revealedSafe < state.totalSafe) return false;

    const wasMassagerOn = state.massagerActive || state.massagerJustClosed;
    state.finished = true;
    stopMassagerTimer();
    state.massagerActive = false;
    state.massagerJustClosed = false;
    updateHUD();

    // 为剩余暗雷插旗
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[r][c];
        if (cell.isMine && !cell.revealed && !cell.flagged) {
          cell.flagged = true;
          renderCell(cell);
        }
      }
    }

    let desc = "";
    if (state.mode === "turns") {
      const a = state.hitsByPlayer[0];
      const b = state.hitsByPlayer[1];
      const p1 = esc(state.players[0]);
      const p2 = esc(state.players[1]);
      if (a < b) {
        desc = `${p1} 踩了 ${a} 颗，${p2} 踩了 ${b} 颗，<b>${p1}</b> 赢！`;
      } else if (b < a) {
        desc = `${p1} 踩了 ${a} 颗，${p2} 踩了 ${b} 颗，<b>${p2}</b> 赢！`;
      } else {
        desc = `${p1} 踩了 ${a} 颗，${p2} 踩了 ${b} 颗。平手！石头剪刀布决定谁兑现奖励。`;
      }
    } else if (state.minesHitCount === 0) {
      desc = `<b>${esc(state.victim)}</b> 把 ${state.totalSafe} 个安全格全翻开了，一颗雷都没踩！`;
    } else {
      desc = `<b>${esc(state.victim)}</b> 把 ${state.totalSafe} 个安全格全翻开了，一共踩了 <b>${state.minesHitCount}</b> 颗雷。`;
    }

    if (wasMassagerOn) {
      desc += "<br>可以关掉按摩仪啦。";
    }

    playSfx("fanfare", "success");
    const fx = FX();
    const frameEl = $("#board-frame");
    const fRect = frameEl ? frameEl.getBoundingClientRect() : null;
    const cx = fRect && fRect.width ? fRect.left + fRect.width / 2 : window.innerWidth / 2;
    const cy = fRect && fRect.height ? fRect.top + fRect.height / 2 : window.innerHeight / 2;
    if (typeof fx.flash === "function") {
      fx.flash("rgba(147, 228, 255, 0.36)", 520);
    }
    if (typeof fx.burst === "function") {
      const palette = ["#93e4ff", "#b7a3ff", "#ff9fd0", "#ffffff"];
      fx.burst(cx, cy, palette);
      setTimeout(() => fx.burst(cx - 110, cy - 60, palette), 180);
      setTimeout(() => fx.burst(cx + 110, cy - 50, palette), 340);
    }
    const B = Bio();
    if (B.showVictory) {
      B.showVictory({
        title: "扫完啦！",
        desc,
        winReward: state.winReward,
        replayText: "再来一局",
        lobbyHref: "../../index.html",
        onReplay: () => startGame(),
      });
    }
    return true;
  }

  /* ---------------- 页面切换与事件绑定 ---------------- */
  function startGame() {
    persistSettings();
    if (Store().markPlayed) Store().markPlayed(SLUG);

    if (state) state.finished = true;
    stopMassagerTimer();
    if (Bio().closeModal) Bio().closeModal();
    state = createFreshState();
    buildGridDOM();
    setInputMode("reveal");
    updateHUD();
    setToast("第一下随便点，肯定没雷。长按（电脑右键）插旗。");

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    showPauseButton();
    playSfx("ding");
  }

  function returnToSetup() {
    if (state) state.finished = true;
    stopMassagerTimer();
    hidePauseButton();
    if (Bio().closeModal) Bio().closeModal();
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
    const boardFrame = $("#board-frame");
    if (boardFrame) {
      boardFrame.classList.toggle("mode-reveal", mode === "reveal");
      boardFrame.classList.toggle("mode-flag", mode === "flag");
    }
  }

  async function showQuickHelpModal() {
    const B = Bio();
    if (!B.showModal || !B.cardHTML) return;
    const useM = state ? state.useMassagerMine : (canEnableMassagerMine() && gameCfg.massagerMine);
    const mode = state ? state.mode : gameCfg.mode;
    const [l1, l2, l3] = getRuleLines(useM, mode);

    await B.showModal(
      B.cardHTML({
        icon: "dex",
        tag: "扫雷",
        tagCls: "tag-challenge",
        title: "怎么玩",
        desc:
          `${esc(l1)}<br>${esc(l2)}<br>${esc(l3)}<br><br>` +
          `小技巧：点一个已经翻开的数字，如果周围的旗数等于这个数字，会自动翻开其余格子（旗插错了会踩雷）。`,
      }),
      [{ text: "知道了", cls: "btn-gold", value: true }]
    );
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
        refreshSetupSummary();
      });
    });

    $("#input-massager-mine").addEventListener("change", () => {
      playSfx("tick");
      persistSettings();
      updateSetupRules();
      refreshSetupSummary();
    });

    $$("#relation-chips .relation-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectRelationChip(btn.dataset.rel, true);
      });
    });

    $$("#diff-grid .diff-card").forEach((card) => {
      card.addEventListener("click", () => {
        playSfx("tick");
        selectDiffCard(card.dataset.diff, true);
      });
    });

    $$("#mode-grid .mode-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tick");
        selectModeChip(btn.dataset.mode, true);
      });
    });

    $("#btn-start").addEventListener("click", startGame);

    $("#mode-reveal").addEventListener("click", () => {
      playSfx("tick");
      setInputMode("reveal");
    });
    $("#mode-flag").addEventListener("click", () => {
      playSfx("tick");
      setInputMode("flag");
    });

    $("#btn-restart").addEventListener("click", async () => {
      if (!state || state.busy) return;
      if (state.initialized && !state.finished && state.revealedSafe > 0) {
        const ok = await Bio().showModal(
          Bio().cardHTML({
            icon: "portal",
            tag: "扫雷",
            tagCls: "tag-challenge",
            title: "重新开一局？",
            desc: "这局的进度会清空。",
          }),
          [
            { text: "接着玩", cls: "btn-outline", value: false },
            { text: "重开", cls: "btn-gold", value: true },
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
            tag: "扫雷",
            tagCls: "tag-challenge",
            title: "回到设置？",
            desc: "这局的进度会清空。",
          }),
          [
            { text: "接着玩", cls: "btn-outline", value: false },
            { text: "回设置", cls: "btn-gold", value: true },
          ]
        );
        if (!ok) return;
      }
      returnToSetup();
    });

    $("#btn-help").addEventListener("click", showQuickHelpModal);
  }

  function init() {
    if (Bio().initAmbientCanvas) Bio().initAmbientCanvas("#ambient-canvas");
    loadSettingsToUI();
    bindEvents();
  }

  // 导出纯布雷算法与难度表供自动化校验
  window.MinesweeperBoard = {
    DIFFICULTIES,
    generateMineLayout,
    getState: () => state,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
