"use strict";

/* ==========================================================================
 *  暗棋寻宝 · 双人秘境布阵 (La Plume d'Or · Edition VII)
 *  双幕丝绒珠宝暗匣：背屏埋钥设套写挑衅密笺 × 零算术冷暖色温罗盘寻宝
 * ========================================================================== */

(function () {
  const SLUG = "treasure-hunt";
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const LP = window.LaPlume || {};
  const AudioFX = LP.AudioFX || {
    enabled: true,
    ensure: () => null,
    tick: () => {},
    ding: () => {},
    success: () => {},
    fail: () => {},
    danger: () => {},
    fanfare: () => {},
    magic: () => {},
    tone: () => {},
    toggle() { this.enabled = !this.enabled; return this.enabled; },
  };
  const haptic = LP.haptic || ((p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} });
  const ProfileStore = LP.ProfileStore;
  const Biomech = LP.Biomech;

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- 精绘高定矢量图标（零廉价 Emoji） ---------------- */
  const ICONS = {
    casketClosed: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="6" width="22" height="20" rx="4" stroke="#d4af6a" stroke-width="1.3" stroke-opacity="0.72"/><path d="M5 13H27" stroke="#d4af6a" stroke-width="1.1" stroke-opacity="0.5"/><circle cx="16" cy="17.5" r="2.3" fill="#edd49b"/><path d="M15 19L14.3 22.5H17.7L17 19" fill="#edd49b"/></svg>`,
    flagPin: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="10" fill="rgba(158,118,235,0.22)" stroke="#d3b8ff" stroke-width="1.5"/><path d="M16 10.5V17.5" stroke="#efe3ff" stroke-width="2.1" stroke-linecap="round"/><circle cx="16" cy="21" r="1.3" fill="#efe3ff"/></svg>`,
    goldenKey: `<svg viewBox="0 0 32 32" fill="none"><defs><linearGradient id="gkG" x1="6" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse"><stop stop-color="#fff8df"/><stop offset="0.5" stop-color="#f0c76e"/><stop offset="1" stop-color="#9e7328"/></linearGradient></defs><circle cx="11.5" cy="11.5" r="5.8" stroke="url(#gkG)" stroke-width="2.4" fill="rgba(255,216,120,0.16)"/><circle cx="11.5" cy="11.5" r="2" fill="#fff4cf"/><path d="M15.8 15.8L25.5 25.5M21 21L24 18M23.8 23.8L26.8 20.8" stroke="url(#gkG)" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    trapFeather: `<svg viewBox="0 0 32 32" fill="none"><path d="M24 6C17.5 6.8 12.2 11.4 9.5 18.2L7 25L8.6 25.5L11 20.8C14 21 17.2 20 19.6 17.8C17.8 17.3 16.8 16.2 16.8 16.2C16.8 16.2 20.4 15.4 22.4 12.8C20.8 12.4 20 11.6 20 11.6C20 11.6 23.5 9.4 24 6Z" fill="#ff8da6" stroke="#ffd5df" stroke-width="1.1"/></svg>`,
    trapHeavy: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="17" r="7.5" fill="rgba(239,89,121,0.28)" stroke="#ff6d8d" stroke-width="1.8"/><path d="M16 5V9.5M16 24.5V28M5 17H8.5M23.5 17H27M8.5 9.5L11 12M21 22L23.5 24.5M23.5 9.5L21 12M11 22L8.5 24.5" stroke="#ffb3c3" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    trapInterrogate: `<svg viewBox="0 0 32 32" fill="none"><rect x="12" y="6" width="8" height="12" rx="4" fill="rgba(226,164,71,0.25)" stroke="#ffd285" stroke-width="1.7"/><path d="M8.5 14.5A7.5 7.5 0 0 0 23.5 14.5" stroke="#ffd285" stroke-width="1.7" stroke-linecap="round"/><line x1="16" y1="22" x2="16" y2="26.5" stroke="#ffd285" stroke-width="1.7" stroke-linecap="round"/><line x1="12" y1="26.5" x2="20" y2="26.5" stroke="#ffd285" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    trapFoot: `<svg viewBox="0 0 32 32" fill="none"><rect x="7" y="14" width="18" height="11" rx="2.5" fill="rgba(198,142,255,0.24)" stroke="#debfff" stroke-width="1.7"/><path d="M11 14V10.5A5 5 0 0 1 21 10.5V14" stroke="#debfff" stroke-width="1.7"/><circle cx="16" cy="19.5" r="1.8" fill="#fff"/></svg>`,
    warmCompass: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="10.5" stroke="#ffca68" stroke-width="1.2" stroke-opacity="0.55" stroke-dasharray="3 2.5"/><path d="M16 5.5L18.6 13.4L26.5 16L18.6 18.6L16 26.5L13.4 18.6L5.5 16L13.4 13.4Z" fill="rgba(255,196,86,0.34)" stroke="#ffe29e" stroke-width="1.4" stroke-linejoin="round"/><circle cx="16" cy="16" r="2.3" fill="#fff5d4"/></svg>`,
    coldCompass: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="9.5" stroke="#6aa9f5" stroke-width="1.1" stroke-opacity="0.45"/><path d="M16 7V25M7 16H25M10 10L22 22M22 10L10 22" stroke="#9ec9ff" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.8"/><circle cx="16" cy="16" r="2.4" fill="#101a2e" stroke="#b9d9ff" stroke-width="1.3"/></svg>`,
    rubyHeart: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 20.5C12 20.5 3.5 15 3.5 8.8C3.5 5.9 5.8 3.8 8.5 3.8C10.2 3.8 11.4 4.7 12 5.8C12.6 4.7 13.8 3.8 15.5 3.8C18.2 3.8 20.5 5.9 20.5 8.8C20.5 15 12 20.5 12 20.5Z" fill="#e64567" stroke="#ffb6c6" stroke-width="1.3" stroke-linejoin="round"/></svg>`,
  };

  /* ---------------- 4 类陷阱风味配置 ---------------- */
  const TRAP_FLAVORS = {
    feather: {
      id: "feather",
      name: "轻羽陷阱",
      short: "轻羽",
      tagCls: "tag-punish",
      iconKey: "trapFeather",
      desc: "温柔试探 · 短时轻柔挠痒",
    },
    heavy: {
      id: "heavy",
      name: "极刑重雷",
      short: "重雷",
      tagCls: "tag-danger",
      iconKey: "trapHeavy",
      desc: "高危杀招 · 高残忍器具加码行刑",
    },
    interrogate: {
      id: "interrogate",
      name: "羞耻拷问匣",
      short: "拷问",
      tagCls: "tag-interrogate",
      iconKey: "trapInterrogate",
      desc: "心跳问答 · 边受 30 秒轻挠边答秘密",
    },
    foot: {
      id: "foot",
      name: "足底专攻匣",
      short: "锁足",
      tagCls: "tag-mystery",
      iconKey: "trapFoot",
      desc: "露脚定姿 · 精准锁定脚心敏感区",
    },
  };

  /* ---------------- 8 条坏心眼快捷挑衅密笺 ---------------- */
  const TAUNT_PRESETS = [
    "就知道你爱先翻四个角，乖乖伸脚受罚吧~",
    "钥匙就在旁边哦，可惜你一脚踩空啦！",
    "猜猜我是故意放中心钓你的，还是反套路？",
    "别躲！这一匣是我专门为你挑的重料~",
    "直觉真准——准准地踩进我埋的坑里了！",
    "想要金钥匙？先老老实实答完拷问再说~",
    "忍住别笑太大声，后面还有惊喜等着你哦！",
    "翻这么急干嘛，先把这顿痒刑乖乖受完！",
  ];

  const ROW_LETTERS = ["A", "B", "C", "D", "E"];
  const KEYS_QUOTA = 3;
  const DEFAULT_ULTIMATE =
    "认输者将被【彻底拘束】，由赢家任选器具库中的所有道具，不限部位与时长自由行刑，直到满意为止。";

  /* ---------------- 全局设置与双幕对局状态 ---------------- */
  let config = {
    victim: "宝贝",
    master: "主人",
    gameMode: "solo", // "solo" | "duel"
    gridSize: 5,      // 4 | 5
    maxHearts: 4,     // 4 | 6
    winReward: "对方请客大餐一顿",
    ultimate: DEFAULT_ULTIMATE,
  };

  let state = {
    active: false,
    over: false,
    busy: false,
    trapQuota: 7,
    boards: [],          // solo: [board0], duel: [board0, board1]
    placingBoardIdx: 0,
    activeBrush: "key",  // "key" | "trap"
    defaultFlavor: "feather",
    defaultNote: TAUNT_PRESETS[0],
    selectedTrapCoord: null, // { r, c } or null
    curtainNext: null,
    turnIdx: 0,          // 当前执铲寻宝方对应的 board index
    digMode: "dig",      // "dig" | "mark"
  };

  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function coordName(r, c) {
    return `${ROW_LETTERS[r] || "X"}${c + 1}`;
  }

  /* ---------------- ProfileStore 双向同步 ---------------- */
  function loadAllSettings() {
    if (ProfileStore) {
      const shared = ProfileStore.loadShared();
      if (shared.victim) config.victim = shared.victim;
      if (shared.master) config.master = shared.master;
      if (shared.ultimate) config.ultimate = shared.ultimate;
      if (typeof shared.soundEnabled === "boolean" && AudioFX.setEnabled) {
        AudioFX.setEnabled(shared.soundEnabled);
      }

      const saved = ProfileStore.loadGame(SLUG, {
        gameMode: "solo",
        gridSize: 5,
        maxHearts: 4,
        winReward: "对方请客大餐一顿",
      });
      if (saved.gameMode === "solo" || saved.gameMode === "duel") config.gameMode = saved.gameMode;
      if (Number(saved.gridSize) === 4 || Number(saved.gridSize) === 5) config.gridSize = Number(saved.gridSize);
      if (Number(saved.maxHearts) === 4 || Number(saved.maxHearts) === 6) config.maxHearts = Number(saved.maxHearts);
      if (typeof saved.winReward === "string" && saved.winReward.trim()) config.winReward = saved.winReward;
    }
    syncSetupUI();
    syncSoundButtons();
  }

  function saveSharedFields() {
    config.victim = ($("#input-victim").value || "").trim() || "宝贝";
    config.master = ($("#input-master").value || "").trim() || "主人";
    config.ultimate = ($("#input-ultimate").value || "").trim() || DEFAULT_ULTIMATE;
    if (ProfileStore) {
      ProfileStore.saveShared({
        victim: config.victim,
        master: config.master,
        ultimate: config.ultimate,
      });
    }
    updateSetupSummary();
  }

  function saveGameFields() {
    config.winReward = ($("#input-win-reward").value || "").trim() || "对方请客大餐一顿";
    if (ProfileStore) {
      ProfileStore.saveGame(SLUG, {
        gameMode: config.gameMode,
        gridSize: config.gridSize,
        maxHearts: config.maxHearts,
        winReward: config.winReward,
      });
    }
    updateSetupSummary();
  }

  function syncSetupUI() {
    $("#input-victim").value = config.victim;
    $("#input-master").value = config.master;
    $("#input-win-reward").value = config.winReward;
    $("#input-ultimate").value = config.ultimate;

    $$("#mode-group .preset-card").forEach((btn) => {
      const on = btn.dataset.mode === config.gameMode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#grid-size-group .preset-card").forEach((btn) => {
      const on = Number(btn.dataset.grid) === Number(config.gridSize);
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#hearts-group .preset-card").forEach((btn) => {
      const on = Number(btn.dataset.hearts) === Number(config.maxHearts);
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    updateSetupSummary();
  }

  function updateSetupSummary() {
    const v = ($("#input-victim").value || "").trim() || "宝贝";
    const m = ($("#input-master").value || "").trim() || "主人";
    $("#sum-victim").textContent = v;
    $("#sum-master").textContent = m;

    const isDuel = config.gameMode === "duel";
    $("#sum-role-v").textContent = isDuel ? "对弈甲" : "寻宝者";
    $("#sum-role-m").textContent = isDuel ? "对弈乙" : "设阵者";
    $("#sum-mode").textContent = isDuel ? "双人互藏对决" : "单向闯关寻宝";

    const tq = config.gridSize === 4 ? 5 : 7;
    $("#sum-grid").textContent = `${config.gridSize}×${config.gridSize} · 3钥 ${tq}陷阱`;
    $("#sum-hearts").textContent = `${config.maxHearts} 颗耐受红心`;

    const rw = ($("#input-win-reward").value || "").trim() || "对方请客大餐一顿";
    $("#sum-reward").textContent = rw.length > 14 ? rw.slice(0, 14) + "…" : rw;
  }

  function syncSoundButtons() {
    const mode = AudioFX.enabled ? "on" : "off";
    ["#btn-sound-setup", "#btn-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", mode);
    });
  }

  /* ---------------- 棋盘数据结构构建 ---------------- */
  function createBoard(trapperName, seekerName) {
    const N = config.gridSize;
    const cells = [];
    for (let r = 0; r < N; r++) {
      const row = [];
      for (let c = 0; c < N; c++) {
        row.push({
          r,
          c,
          coord: coordName(r, c),
          type: "empty",       // "empty" | "key" | "trap"
          flavor: "feather",   // "feather" | "heavy" | "interrogate" | "foot"
          note: "",
          opened: false,
          flagged: false,
        });
      }
      cells.push(row);
    }
    return {
      trapperName,
      seekerName,
      size: N,
      cells,
      keysFound: 0,
      hearts: config.maxHearts,
      maxHearts: config.maxHearts,
    };
  }

  function countBoardItems(board) {
    let keys = 0;
    let traps = 0;
    board.cells.forEach((row) =>
      row.forEach((cell) => {
        if (cell.type === "key") keys++;
        else if (cell.type === "trap") traps++;
      })
    );
    return { keys, traps };
  }

  function smartTauntForCell(board, r, c, flavor) {
    const N = board.size;
    const isCorner = (r === 0 || r === N - 1) && (c === 0 || c === N - 1);
    if (isCorner) return "就知道你爱先翻四个角，乖乖伸脚受罚吧~";
    if (hasAnyKeyAdjacent(board, r, c, false)) return "钥匙就在旁边哦，可惜你一脚踩空啦！";
    if (flavor === "interrogate") return "想要金钥匙？先老老实实答完拷问再说~";
    if (flavor === "heavy") return "别躲！这一匣是我专门为你挑的重料~";
    if (flavor === "foot") return "这一格专攻脚心，袜子准备好脱掉了吗~";
    const mid = Math.floor(N / 2);
    if (Math.abs(r - mid) <= 1 && Math.abs(c - mid) <= 1) {
      return "猜猜我是故意放中心钓你的，还是反套路？";
    }
    return pick(TAUNT_PRESETS);
  }

  function randomizeBoardLayout(board) {
    const N = board.size;
    const allCoords = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        board.cells[r][c].type = "empty";
        board.cells[r][c].flavor = "feather";
        board.cells[r][c].note = "";
        allCoords.push([r, c]);
      }
    }

    const shuffled = shuffle(allCoords);
    const keyCoords = shuffled.slice(0, KEYS_QUOTA);
    const trapCoords = shuffled.slice(KEYS_QUOTA, KEYS_QUOTA + state.trapQuota);

    keyCoords.forEach(([r, c]) => {
      board.cells[r][c].type = "key";
    });

    const flavorCycle = shuffle(["feather", "heavy", "interrogate", "foot", "feather", "heavy", "foot"]);
    trapCoords.forEach(([r, c], idx) => {
      const flv = flavorCycle[idx % flavorCycle.length];
      board.cells[r][c].type = "trap";
      board.cells[r][c].flavor = flv;
      board.cells[r][c].note = smartTauntForCell(board, r, c, flv);
    });
  }

  function autoFillRemainingOnBoard(board) {
    const { keys, traps } = countBoardItems(board);
    const empties = [];
    board.cells.forEach((row) =>
      row.forEach((cell) => {
        if (cell.type === "empty") empties.push(cell);
      })
    );
    const pool = shuffle(empties);
    let cursor = 0;

    const needKeys = Math.max(0, KEYS_QUOTA - keys);
    for (let i = 0; i < needKeys && cursor < pool.length; i++, cursor++) {
      pool[cursor].type = "key";
    }

    const needTraps = Math.max(0, state.trapQuota - traps);
    const flvs = ["feather", "heavy", "interrogate", "foot"];
    for (let i = 0; i < needTraps && cursor < pool.length; i++, cursor++) {
      const cell = pool[cursor];
      const flv = flvs[i % flvs.length];
      cell.type = "trap";
      cell.flavor = flv;
      cell.note = smartTauntForCell(board, cell.r, cell.c, flv);
    }
  }

  function hasAnyKeyAdjacent(board, r, c, onlyUnfound = true) {
    const N = board.size;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
        const neighbor = board.cells[nr][nc];
        if (neighbor.type === "key" && (!onlyUnfound || !neighbor.opened)) {
          return true;
        }
      }
    }
    return false;
  }

  /* ---------------- 防偷看交接幕布 ---------------- */
  function showPrivacyCurtain({ eyebrow, title, descHtml, btnText, phaseBadge, onProceed }) {
    $("#phase-placement").hidden = true;
    $("#phase-hunt").hidden = true;
    $("#privacy-curtain").hidden = false;

    $("#phase-badge").textContent = phaseBadge || "秘密交接";
    $("#curtain-eyebrow").textContent = eyebrow;
    $("#curtain-title").textContent = title;
    $("#curtain-desc").innerHTML = descHtml;
    $("#btn-curtain-proceed span").textContent = btnText;
    state.curtainNext = onProceed;
  }

  /* ---------------- 第一幕：奇门秘密布阵渲染与交互 ---------------- */
  function enterPlacementPhase(boardIdx) {
    state.placingBoardIdx = boardIdx;
    state.selectedTrapCoord = null;
    state.activeBrush = "key";

    const board = state.boards[boardIdx];
    $("#privacy-curtain").hidden = true;
    $("#phase-hunt").hidden = true;
    $("#phase-placement").hidden = false;

    const isDuel = config.gameMode === "duel";
    $("#phase-badge").textContent = isDuel
      ? `第一幕 (${boardIdx + 1}/2) · ${board.trapperName} 秘密布阵`
      : `第一幕 · ${board.trapperName} 秘密布阵`;

    $("#placement-eyebrow").textContent = isDuel
      ? `SECRET MATRIX ${boardIdx + 1} OF 2 · 背屏设局`
      : `SECRET MATRIX · 背屏设局`;
    $("#placement-title").textContent = `${board.trapperName} 正在为 ${board.seekerName} 布设暗匣`;

    $("#btn-seal-label").textContent =
      isDuel && boardIdx === 0
        ? `封印此阵 · 移交 ${board.seekerName} 布设第二阵`
        : "落锁封印暗匣 · 开启冷暖寻宝";

    const gridEl = $("#placement-grid");
    gridEl.className = `lockbox-grid size-${board.size}`;

    renderPlacementWorkspace();
    AudioFX.magic();
  }

  function renderPlacementWorkspace() {
    const board = state.boards[state.placingBoardIdx];
    if (!board) return;

    const { keys, traps } = countBoardItems(board);
    $("#quota-keys").textContent = `${keys} / ${KEYS_QUOTA}`;
    $("#quota-traps").textContent = `${traps} / ${state.trapQuota}`;

    $$(".brush-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.brush === state.activeBrush);
    });

    const gridEl = $("#placement-grid");
    let html = "";
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const cell = board.cells[r][c];
        const isSel =
          state.selectedTrapCoord &&
          state.selectedTrapCoord.r === r &&
          state.selectedTrapCoord.c === c &&
          cell.type === "trap";

        let cls = "casket";
        let ico = ICONS.casketClosed;
        let lbl = "空暗匣";
        let noteDot = "";

        if (cell.type === "key") {
          cls += " placed-key";
          ico = ICONS.goldenKey;
          lbl = "金钥匙";
        } else if (cell.type === "trap") {
          cls += " placed-trap";
          if (isSel) cls += " selected-trap";
          const fMeta = TRAP_FLAVORS[cell.flavor] || TRAP_FLAVORS.feather;
          ico = ICONS[fMeta.iconKey];
          lbl = fMeta.short;
          if (cell.note && cell.note.trim()) {
            noteDot = `<span class="casket-note-dot" title="已附挑衅密笺"></span>`;
          }
        }

        html +=
          `<button type="button" class="${cls}" data-r="${r}" data-c="${c}" aria-label="暗匣 ${cell.coord} ${lbl}">` +
          `<span class="casket-coord">${cell.coord}</span>` +
          noteDot +
          `<span class="casket-ico">${ico}</span>` +
          `<span class="casket-label">${esc(lbl)}</span>` +
          `</button>`;
      }
    }
    gridEl.innerHTML = html;

    gridEl.querySelectorAll(".casket").forEach((btn) => {
      btn.onclick = () => {
        const r = Number(btn.dataset.r);
        const c = Number(btn.dataset.c);
        onPlacementCellClick(r, c);
      };
    });

    renderTrapInspector();
  }

  function onPlacementCellClick(r, c) {
    const board = state.boards[state.placingBoardIdx];
    const cell = board.cells[r][c];
    const { keys, traps } = countBoardItems(board);

    if (cell.type === "key") {
      // 点击已有金钥匙 → 取回重放
      cell.type = "empty";
      state.activeBrush = "key";
      AudioFX.tick();
      renderPlacementWorkspace();
      return;
    }

    if (cell.type === "trap") {
      // 初次点击已放陷阱 → 选中编辑风味与纸条；再次点击同一选中陷阱 → 移除
      if (
        state.selectedTrapCoord &&
        state.selectedTrapCoord.r === r &&
        state.selectedTrapCoord.c === c
      ) {
        cell.type = "empty";
        cell.note = "";
        state.selectedTrapCoord = null;
        state.activeBrush = "trap";
        AudioFX.tick();
      } else {
        state.selectedTrapCoord = { r, c };
        state.activeBrush = "trap";
        AudioFX.tick();
      }
      renderPlacementWorkspace();
      return;
    }

    // 点击空暗匣
    if (state.activeBrush === "key") {
      if (keys < KEYS_QUOTA) {
        cell.type = "key";
        AudioFX.ding();
        haptic(14);
        // 摆满 3 把金钥匙后自动贴心切到陷阱画笔！
        if (keys + 1 >= KEYS_QUOTA && traps < state.trapQuota) {
          state.activeBrush = "trap";
        }
      } else if (traps < state.trapQuota) {
        state.activeBrush = "trap";
        placeTrapAt(board, cell);
      } else {
        AudioFX.fail();
      }
    } else {
      if (traps < state.trapQuota) {
        placeTrapAt(board, cell);
      } else if (keys < KEYS_QUOTA) {
        state.activeBrush = "key";
        cell.type = "key";
        AudioFX.ding();
      } else {
        AudioFX.fail();
      }
    }
    renderPlacementWorkspace();
  }

  function placeTrapAt(board, cell) {
    cell.type = "trap";
    cell.flavor = state.defaultFlavor;
    cell.note = smartTauntForCell(board, cell.r, cell.c, cell.flavor);
    state.selectedTrapCoord = { r: cell.r, c: cell.c };
    AudioFX.tick();
    haptic(18);
  }

  function renderTrapInspector() {
    const board = state.boards[state.placingBoardIdx];
    const sel =
      state.selectedTrapCoord &&
      board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c].type === "trap"
        ? board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c]
        : null;

    const titleEl = $("#inspector-target-title");
    const subEl = $("#inspector-target-sub");
    const noteInput = $("#input-taunt-note");
    const actionsRow = $("#inspector-trap-actions");

    const currentFlavor = sel ? sel.flavor : state.defaultFlavor;
    $$("#flavor-grid .flavor-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.flavor === currentFlavor);
    });

    if (sel) {
      const fMeta = TRAP_FLAVORS[sel.flavor];
      titleEl.textContent = `定制暗匣【${sel.coord}】· ${fMeta.name}`;
      subEl.textContent = "修改下方风味或挑衅留书即时生效（再次点击该格可移除）";
      noteInput.value = sel.note || "";
      actionsRow.hidden = false;
    } else {
      titleEl.textContent = "默认新陷阱风味与留书模板";
      subEl.textContent = "点击棋盘放置陷阱，或点选已有陷阱匣单独改写坏心眼密笺";
      noteInput.value = state.defaultNote || "";
      actionsRow.hidden = true;
    }
  }

  async function handleSealBoard() {
    const board = state.boards[state.placingBoardIdx];
    const { keys, traps } = countBoardItems(board);

    if (keys < KEYS_QUOTA || traps < state.trapQuota) {
      const autoFill = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "mystery",
          tag: "暗匣尚未装满",
          tagCls: "tag-gamble",
          title: `尚缺 ${KEYS_QUOTA - keys} 把金钥匙 · ${state.trapQuota - traps} 座陷阱`,
          desc: "是否由系统为你随机补齐剩余的金钥匙与秘境陷阱（含挑衅密笺）并立即落锁封印？",
        }),
        [
          { text: "返回亲手摆满", cls: "btn-outline", value: false },
          { text: "一键补齐并封印", cls: "btn-gold", value: true },
        ]
      );
      if (!autoFill) return;
      autoFillRemainingOnBoard(board);
    }

    AudioFX.magic();

    if (config.gameMode === "duel" && state.placingBoardIdx === 0) {
      const nextBoard = state.boards[1];
      showPrivacyCurtain({
        eyebrow: "SECOND MATRIX HANDOFF · 轮换设阵",
        title: `请将屏幕交给【${nextBoard.trapperName}】`,
        descHtml: `<b>${esc(board.trapperName)}</b> 的暗匣已彻底落锁封印！<br>现在请 <b>${esc(board.trapperName)}</b> 转身回避，由 <b>${esc(nextBoard.trapperName)}</b> 亲手为对方埋设 3 把金钥匙与挑衅陷阱！`,
        btnText: `我是 ${nextBoard.trapperName} · 开始布设反击阵`,
        phaseBadge: "秘密交接 · 第二阵",
        onProceed: () => enterPlacementPhase(1),
      });
    } else {
      const firstSeeker = state.boards[0].seekerName;
      showPrivacyCurtain({
        eyebrow: "ALL CASKETS SEALED · 奇门落锁",
        title: config.gameMode === "duel" ? "双阵封印完毕 · 准备同台对决！" : `请将屏幕交给寻宝者【${firstSeeker}】`,
        descHtml:
          config.gameMode === "duel"
            ? `双方布下的金钥匙与挑衅密笺均已隐入黑曜丝绒暗匣！<br>由 <b>${esc(firstSeeker)}</b> 率先开匣，双方轮流挖掘，先集齐 <b>3 把金钥匙</b>或炸空对方红心者获胜！`
            : `全部丝绒暗匣已落锁封印！<br>请 <b>${esc(firstSeeker)}</b> 接过屏幕，凭<b>暖金/冷蓝微光罗盘</b>在红心耗尽前寻齐 3 把金钥匙！`,
        btnText: "揭幕 · 开启冷暖罗盘寻宝",
        phaseBadge: "第二幕 · 秘境寻宝",
        onProceed: () => enterHuntPhase(),
      });
    }
  }

  /* ---------------- 第二幕：冷暖罗盘寻宝舞台 ---------------- */
  function enterHuntPhase() {
    state.turnIdx = 0;
    state.digMode = "dig";
    $("#btn-mode-dig").classList.add("active");
    $("#btn-mode-mark").classList.remove("active");

    $("#privacy-curtain").hidden = true;
    $("#phase-placement").hidden = true;
    $("#phase-hunt").hidden = false;

    renderHuntHUD();
    renderHuntGrid();

    const cur = state.boards[state.turnIdx];
    setHuntStatus(
      config.gameMode === "duel"
        ? `轮到【${cur.seekerName}】开匣！正在挖掘【${cur.trapperName}】布下的丝绒暗阵…`
        : `【${cur.seekerName}】请轻触暗匣开启寻宝；暖金微光代表八邻藏有金钥匙！`
    );
    AudioFX.ding();
  }

  function renderHuntHUD() {
    const hud = $("#hunt-hud");
    const isDuel = config.gameMode === "duel";
    hud.className = `hunt-hud ${isDuel ? "duel-hud" : "solo-hud"}`;

    $("#phase-badge").textContent = isDuel
      ? `第二幕 · 轮到 ${state.boards[state.turnIdx].seekerName} 开匣`
      : `第二幕 · ${state.boards[0].seekerName} 寻宝闯关`;

    hud.innerHTML = state.boards
      .map((b, idx) => {
        const isTurn = idx === state.turnIdx;
        let keyIcons = "";
        for (let k = 0; k < KEYS_QUOTA; k++) {
          const lit = k < b.keysFound;
          keyIcons += `<span class="slot-icon ${lit ? "lit" : "dim"}" title="金钥匙">${ICONS.goldenKey}</span>`;
        }
        let heartIcons = "";
        for (let h = 0; h < b.maxHearts; h++) {
          const lit = h < b.hearts;
          heartIcons += `<span class="slot-icon ${lit ? "heart-lit" : "dim"}" title="耐受红心">${ICONS.rubyHeart}</span>`;
        }

        const roleLabel = isDuel
          ? isTurn
            ? `当前执铲 · 挖 ${esc(b.trapperName)} 的阵`
            : `候场 · 挖 ${esc(b.trapperName)} 的阵`
          : `寻宝受试者（破解 ${esc(b.trapperName)} 的奇门暗阵）`;

        return (
          `<div class="player-hud-card ${isTurn ? "active-turn" : ""}">` +
          `<div class="hud-who">` +
          `<span class="hud-role-tag">${roleLabel}</span>` +
          `<strong>${esc(b.seekerName)}</strong>` +
          `</div>` +
          `<div class="hud-meters">` +
          `<div class="key-slots" aria-label="已寻获金钥匙 ${b.keysFound}/${KEYS_QUOTA}">${keyIcons}</div>` +
          `<div class="heart-slots" aria-label="剩余红心 ${b.hearts}/${b.maxHearts}">${heartIcons}</div>` +
          `</div>` +
          `</div>`
        );
      })
      .join("");
  }

  function renderHuntGrid(revealAll = false) {
    const board = state.boards[state.turnIdx];
    const gridEl = $("#hunt-grid");
    gridEl.className = `lockbox-grid size-${board.size}`;

    let html = "";
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const cell = board.cells[r][c];
        const showOpen = cell.opened || revealAll;

        if (!showOpen) {
          const flagged = cell.flagged;
          html +=
            `<button type="button" class="casket unopened ${flagged ? "flagged" : ""}" data-r="${r}" data-c="${c}" aria-label="未开暗匣 ${cell.coord}">` +
            `<span class="casket-coord">${cell.coord}</span>` +
            `<span class="casket-ico">${flagged ? ICONS.flagPin : ICONS.casketClosed}</span>` +
            `<span class="casket-label">${flagged ? "疑为陷阱" : "未启封"}</span>` +
            `</button>`;
        } else {
          let cls = "casket opened";
          let ico = "";
          let lbl = "";

          if (cell.type === "key") {
            cls += " found-key";
            ico = ICONS.goldenKey;
            lbl = cell.opened ? "金钥匙" : "未寻金钥";
          } else if (cell.type === "trap") {
            cls += " hit-trap";
            const fMeta = TRAP_FLAVORS[cell.flavor] || TRAP_FLAVORS.feather;
            ico = ICONS[fMeta.iconKey];
            lbl = fMeta.short;
          } else {
            const warm = hasAnyKeyAdjacent(board, r, c, true);
            cls += warm ? " aura-warm" : " aura-cold";
            ico = warm ? ICONS.warmCompass : ICONS.coldCompass;
            lbl = warm ? "暖金有钥" : "冷蓝无钥";
          }

          html +=
            `<button type="button" class="${cls}" data-r="${r}" data-c="${c}" disabled>` +
            `<span class="casket-coord">${cell.coord}</span>` +
            `<span class="casket-ico">${ico}</span>` +
            `<span class="casket-label">${esc(lbl)}</span>` +
            `</button>`;
        }
      }
    }
    gridEl.innerHTML = html;

    gridEl.querySelectorAll(".casket.unopened").forEach((btn) => {
      const r = Number(btn.dataset.r);
      const c = Number(btn.dataset.c);
      btn.onclick = () => onHuntCellClick(r, c, false);
      btn.oncontextmenu = (e) => {
        e.preventDefault();
        onHuntCellClick(r, c, true);
      };
    });
  }

  function setHuntStatus(text) {
    const el = $("#hunt-status-text");
    if (el) el.textContent = text;
  }

  /* ---- 冷暖色温专属竖琴和弦与冰晶声效 ---- */
  function playWarmHarpChime() {
    if (!AudioFX.enabled) return;
    AudioFX.tone(523.25, 0.28, "triangle", 0.09, 0);
    AudioFX.tone(659.25, 0.3, "triangle", 0.085, 0.07);
    AudioFX.tone(783.99, 0.34, "sine", 0.08, 0.14);
    AudioFX.tone(987.77, 0.4, "sine", 0.065, 0.21);
  }

  function playColdCrystalChime() {
    if (!AudioFX.enabled) return;
    AudioFX.tone(698.46, 0.2, "sine", 0.065, 0, 660);
    AudioFX.tone(466.16, 0.28, "sine", 0.055, 0.09, 440);
  }

  async function onHuntCellClick(r, c, rightClickFlag = false) {
    if (state.busy || state.over) return;
    AudioFX.ensure();

    const board = state.boards[state.turnIdx];
    const cell = board.cells[r][c];
    if (cell.opened) return;

    // 标疑插旗模式或右键标疑
    if (rightClickFlag || state.digMode === "mark") {
      cell.flagged = !cell.flagged;
      AudioFX.tick();
      haptic(12);
      renderHuntGrid();
      return;
    }

    // 若该格已插疑点旗，先保护防误点（轻触移除旗标提示）
    if (cell.flagged) {
      cell.flagged = false;
      AudioFX.tick();
      setHuntStatus(`已解除暗匣【${cell.coord}】的疑点标记，再次点击即可开匣。`);
      renderHuntGrid();
      return;
    }

    state.busy = true;
    cell.opened = true;

    if (cell.type === "key") {
      // 1. 挖出金钥匙！
      board.keysFound++;
      AudioFX.fanfare();
      haptic([30, 25, 60]);
      renderHuntHUD();
      renderHuntGrid();
      setHuntStatus(`璀璨金光！【${board.seekerName}】在【${cell.coord}】寻获第 ${board.keysFound} / ${KEYS_QUOTA} 把金钥匙！`);

      if (board.keysFound >= KEYS_QUOTA) {
        state.over = true;
        await Biomech.showVictory({
          title: `${board.seekerName} 集齐三钥 · 秘境夺魁`,
          desc: `<b>${esc(board.seekerName)}</b> 识破了 <b>${esc(board.trapperName)}</b> 的重重暗匣迷阵，集齐全部 <b>3 把金钥匙</b>华丽通关！`,
          winReward: config.winReward,
          replayText: "再战一局",
          lobbyHref: "../../index.html",
          onReplay: () => startGame(),
        });
        state.busy = false;
        return;
      }

      await Biomech.showAutoModal(
        Biomech.cardHTML({
          icon: "reward",
          tag: `金钥匙 ${board.keysFound} / ${KEYS_QUOTA}`,
          tagCls: "tag-reward",
          title: `寻获【${cell.coord}】璀璨金钥匙！`,
          desc: `已成功收入第 <b>${board.keysFound}</b> 把金钥匙！注意观察周围已开空匣的余温变化，继续锁定剩余钥匙！`,
        }),
        1450
      );
    } else if (cell.type === "trap") {
      // 2. 踩中伴侣亲手埋设的挑衅陷阱！
      board.hearts = Math.max(0, board.hearts - 1);
      AudioFX.danger();
      haptic([55, 35, 95]);
      renderHuntHUD();
      renderHuntGrid();

      const fMeta = TRAP_FLAVORS[cell.flavor] || TRAP_FLAVORS.feather;
      const tauntText = (cell.note || "").trim() || "直觉真准——准准地踩进我埋的坑里了！";
      setHuntStatus(`中计了！【${board.seekerName}】踩爆【${cell.coord}】${fMeta.name}，红心 -1！`);

      const aborted = await executeTrapWithTaunt(board, cell, fMeta, tauntText);
      if (aborted) {
        state.busy = false;
        return;
      }

      // 检查耐受红心是否归零
      if (board.hearts <= 0) {
        state.over = true;
        renderHuntGrid(true);
        if (config.gameMode === "duel") {
          AudioFX.fanfare();
          await Biomech.showVictory({
            title: `${board.trapperName} 奇门反杀 · 完胜夺魁`,
            desc: `<b>${esc(board.seekerName)}</b> 连续踩中陷阱致耐受红心耗尽！设阵大师 <b>${esc(board.trapperName)}</b> 凭绝妙心理预判赢得本局大奖！`,
            winReward: config.winReward,
            replayText: "互换再战",
            lobbyHref: "../../index.html",
            onReplay: () => startGame(),
          });
        } else {
          await handleSoloHeartDepleted(board);
        }
        state.busy = false;
        return;
      }
    } else {
      // 3. 平安空匣 —— 散发冷暖色温微光罗盘！
      const warm = hasAnyKeyAdjacent(board, r, c, true);
      if (warm) playWarmHarpChime();
      else playColdCrystalChime();
      haptic(14);
      renderHuntGrid();

      setHuntStatus(
        warm
          ? `【${cell.coord}】泛起暖金琥珀微光 —— 周围八邻暗匣中藏有未寻获的金钥匙！`
          : `【${cell.coord}】散出冷蓝星雾 —— 周围八邻空无一钥，钥匙在更远处。`
      );
    }

    // 双人互藏对决模式下，若未分胜负则平滑轮换至对方挖掘！
    if (config.gameMode === "duel" && !state.over) {
      await new Promise((res) => setTimeout(res, 850));
      state.turnIdx = state.turnIdx === 0 ? 1 : 0;
      renderHuntHUD();
      renderHuntGrid();
      const nextB = state.boards[state.turnIdx];
      setHuntStatus(`攻守轮换！现在轮到【${nextB.seekerName}】开匣挖掘【${nextB.trapperName}】的暗阵！`);
    }

    state.busy = false;
  }

  /* ---- 弹出伴侣挑衅纸条并执行对应风味刑罚 ---- */
  async function executeTrapWithTaunt(board, cell, fMeta, tauntText) {
    const scrollHtml =
      `<div class="taunt-scroll-box">` +
      `<div class="taunt-quote">“${esc(tauntText)}”</div>` +
      `<div class="taunt-author">—— 来自 ${esc(board.trapperName)} 藏于【${cell.coord}】的挑衅密笺</div>` +
      `</div>`;

    await Biomech.showModal(
      Biomech.cardHTML({
        icon: "punish",
        tag: `踩中暗匣 · ${fMeta.name}`,
        tagCls: fMeta.tagCls,
        title: `红心 -1 · 拆阅伴侣密笺！`,
        desc:
          `<b>${esc(board.seekerName)}</b> 掀开了 <b>${esc(board.trapperName)}</b> 精心伪装的【${cell.coord}】陷阱匣！` +
          scrollHtml,
        sub: `剩余耐受红心：${board.hearts} / ${board.maxHearts} 颗 · 即将执行【${fMeta.name}】裁决`,
      }),
      [{ text: `领受【${fMeta.name}】裁决`, cls: "btn-danger", value: "go" }]
    );

    if (cell.flavor === "feather") {
      const res = await Biomech.executePunishment({
        tier: 0,
        minCruelty: 1,
        durMult: 0.55,
        title: "轻羽陷阱 · 温柔试探",
        prefix: `轻羽陷阱（暗匣 ${cell.coord}）`,
        victim: board.seekerName,
        master: board.trapperName,
        autoSurrender: false,
      });
      if (res && res.result === "surrender") {
        await triggerSurrender(board.seekerName);
        return true;
      }
    } else if (cell.flavor === "heavy") {
      const res = await Biomech.executePunishment({
        tier: 2,
        minCruelty: 2,
        durMult: 1.3,
        title: "极刑重雷 · 暗匣爆破",
        prefix: `极刑重雷（暗匣 ${cell.coord}）`,
        victim: board.seekerName,
        master: board.trapperName,
        autoSurrender: false,
      });
      if (res && res.result === "surrender") {
        await triggerSurrender(board.seekerName);
        return true;
      }
    } else if (cell.flavor === "interrogate") {
      const q = Biomech.pickInterrogation
        ? Biomech.pickInterrogation()
        : "老实交代：今晚哪一秒你最怕自己憋不住笑出声？";

      const ans = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "interrogate",
          tag: "羞耻拷问匣",
          tagCls: "tag-interrogate",
          title: "30秒挠痒干扰 · 真言拷问",
          desc: `请 <b>${esc(board.seekerName)}</b> 一边承受 <b>${esc(board.trapperName)}</b> 30 秒轻挠干扰，一边老实回答：<br><br>「<b>${esc(q)}</b>」`,
          sub: "拒绝回答将改判为完整四连抽重罚！",
        }),
        [
          { text: "老实回答 + 30秒计时", cls: "btn-gold", value: "yes" },
          { text: "拒绝回答 · 改受重罚", cls: "btn-danger", value: "no" },
        ]
      );

      if (ans === "yes") {
        const tRes = await Biomech.runTimer({
          icon: "interrogate",
          title: "羞耻拷问匣 · 30秒行刑",
          desc: `由 <b>${esc(board.trapperName)}</b> 边挠边审问：<br>「<b>${esc(q)}</b>」`,
          minutes: 0.5,
          failAddsMinutes: 0.5,
          canEarlyFinish: true,
        });
        if (tRes && tRes.result === "surrender") {
          await triggerSurrender(board.seekerName);
          return true;
        }
      } else {
        const pRes = await Biomech.executePunishment({
          tier: 1,
          minCruelty: 2,
          durMult: 1.15,
          title: "拒答密令 · 升级裁决",
          prefix: "拒答拷问 · 升级重罚",
          victim: board.seekerName,
          master: board.trapperName,
          autoSurrender: false,
        });
        if (pRes && pRes.result === "surrender") {
          await triggerSurrender(board.seekerName);
          return true;
        }
      }
    } else if (cell.flavor === "foot") {
      const blocked = ProfileStore ? ProfileStore.loadShared().blockedParts || [] : [];
      const footBlocked = blocked.includes("脚心");
      const res = await Biomech.executePunishment({
        tier: 1,
        minCruelty: 1,
        durMult: 1.0,
        reqs: footBlocked ? {} : { requireFeet: true, fixedPart: "脚心" },
        fixedPart: footBlocked ? "" : "脚心",
        title: "足底专攻匣 · 锁足裁决",
        prefix: footBlocked ? "足底专攻匣（禁区保护改判）" : `足底专攻匣（暗匣 ${cell.coord}）`,
        victim: board.seekerName,
        master: board.trapperName,
        autoSurrender: false,
      });
      if (res && res.result === "surrender") {
        await triggerSurrender(board.seekerName);
        return true;
      }
    }
    return false;
  }

  async function handleSoloHeartDepleted(board) {
    const choice = await Biomech.showModal(
      Biomech.cardHTML({
        icon: "warn",
        tag: "耐受红心耗尽",
        tagCls: "tag-danger",
        title: `${board.seekerName} 寻宝折戟 · 奇门守擂成功！`,
        desc: `<b>${esc(board.seekerName)}</b> 连踩 ${board.maxHearts} 座暗匣陷阱，未能寻齐全部 3 把金钥匙（棋盘已揭晓全部剩余钥匙位置）！<br>设阵师 <b>${esc(board.trapperName)}</b> 守擂大捷，可对闯关失败者执行一轮败北终局加罚！`,
      }),
      [
        { text: "执行败北终局加罚", cls: "btn-danger", value: "punish" },
        { text: "再来一局", cls: "btn-gold", value: "replay" },
        { text: "返回沙龙总厅", cls: "btn-outline", value: "lobby" },
      ]
    );

    if (choice === "punish") {
      const pRes = await Biomech.executePunishment({
        tier: 2,
        minCruelty: 2,
        durMult: 1.4,
        title: "寻宝败北 · 守擂者终局大刑",
        prefix: "寻宝败北 · 守擂终局加罚",
        victim: board.seekerName,
        master: board.trapperName,
        autoSurrender: false,
      });
      if (pRes && pRes.result === "surrender") {
        await triggerSurrender(board.seekerName);
        return;
      }
      const after = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "trophy",
          tag: "本局圆满落幕",
          tagCls: "tag-reverse",
          title: `${board.trapperName} 守擂完胜！`,
          desc: `恭喜 <b>${esc(board.trapperName)}</b> 赢得本局博弈约定：<b>${esc(config.winReward)}</b>`,
        }),
        [
          { text: "返回沙龙总厅", cls: "btn-outline", value: "lobby" },
          { text: "再设一局", cls: "btn-gold", value: "replay" },
        ]
      );
      if (after === "lobby") window.location.href = "../../index.html";
      else startGame();
    } else if (choice === "lobby") {
      window.location.href = "../../index.html";
    } else {
      startGame();
    }
  }

  async function triggerSurrender(whoName) {
    state.over = true;
    const loser = whoName || (state.boards[state.turnIdx] ? state.boards[state.turnIdx].seekerName : config.victim);
    if (Biomech && Biomech.showSurrender) {
      await Biomech.showSurrender({
        victim: loser,
        ultimate: config.ultimate,
        replayText: "重新布阵",
        lobbyHref: "../../index.html",
        onReplay: () => startGame(),
      });
    }
  }

  /* ---------------- 开局与事件绑定 ---------------- */
  function startGame() {
    saveSharedFields();
    saveGameFields();
    if (ProfileStore) ProfileStore.markPlayed(SLUG);

    state.active = true;
    state.over = false;
    state.busy = false;
    state.trapQuota = config.gridSize === 4 ? 5 : 7;

    if (config.gameMode === "duel") {
      state.boards = [
        createBoard(config.master, config.victim),
        createBoard(config.victim, config.master),
      ];
    } else {
      state.boards = [createBoard(config.master, config.victim)];
    }

    $("#header-players").textContent = `${config.victim} · ${config.master}`;
    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");

    const b0 = state.boards[0];
    showPrivacyCurtain({
      eyebrow: config.gameMode === "duel" ? "FIRST MATRIX HANDOFF · 双人互藏" : "SECRET HANDOFF · 背屏设套",
      title: `请将屏幕交给设阵者【${b0.trapperName}】`,
      descHtml: `请 <b>${esc(b0.seekerName)}</b> 暂时移开视线勿偷看！<br>由 <b>${esc(b0.trapperName)}</b> 在 ${b0.size}×${b0.size} 丝绒暗匣中秘密埋下 <b>3 把金钥匙</b>与 <b>${state.trapQuota} 座挑衅纸条陷阱</b>！`,
      btnText: `我是 ${b0.trapperName} · 开启奇门布阵`,
      phaseBadge: "第一幕 · 准备布阵",
      onProceed: () => enterPlacementPhase(0),
    });

    AudioFX.magic();
  }

  function returnToSetup() {
    state.active = false;
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    syncSetupUI();
  }

  function init() {
    if (Biomech && Biomech.initAmbientCanvas) {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }

    // 渲染挑衅预设词条筹码
    const presetsWrap = $("#taunt-presets");
    presetsWrap.innerHTML = TAUNT_PRESETS.map(
      (t) => `<button type="button" class="taunt-chip">${esc(t)}</button>`
    ).join("");
    presetsWrap.querySelectorAll(".taunt-chip").forEach((chip, idx) => {
      chip.addEventListener("click", () => {
        const txt = TAUNT_PRESETS[idx];
        $("#input-taunt-note").value = txt;
        applyInspectorNoteChange(txt);
        AudioFX.tick();
      });
    });

    loadAllSettings();

    // 设置页监听
    $("#input-victim").addEventListener("input", saveSharedFields);
    $("#input-master").addEventListener("input", saveSharedFields);
    $("#input-ultimate").addEventListener("input", saveSharedFields);
    $("#input-win-reward").addEventListener("input", saveGameFields);

    $$("#mode-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.gameMode = btn.dataset.mode;
        AudioFX.tick();
        syncSetupUI();
        saveGameFields();
      });
    });

    $$("#grid-size-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.gridSize = Number(btn.dataset.grid);
        AudioFX.tick();
        syncSetupUI();
        saveGameFields();
      });
    });

    $$("#hearts-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.maxHearts = Number(btn.dataset.hearts);
        AudioFX.tick();
        syncSetupUI();
        saveGameFields();
      });
    });

    const secretBtn = $("#btn-toggle-secret");
    const ultArea = $("#input-ultimate");
    secretBtn.addEventListener("click", () => {
      const masked = ultArea.classList.toggle("secret-masked");
      secretBtn.setAttribute("aria-pressed", String(masked));
      secretBtn.textContent = masked ? "已遮蔽防偷看" : "遮蔽防偷看";
      AudioFX.tick();
    });

    const onToggleSound = () => {
      const enabled = AudioFX.toggle ? AudioFX.toggle() : (AudioFX.enabled = !AudioFX.enabled);
      if (ProfileStore) ProfileStore.saveShared({ soundEnabled: enabled });
      syncSoundButtons();
      if (enabled) AudioFX.ding();
    };
    $("#btn-sound-setup").addEventListener("click", onToggleSound);
    $("#btn-sound").addEventListener("click", onToggleSound);

    $("#btn-start").addEventListener("click", startGame);
    $("#btn-back-setup").addEventListener("click", () => {
      AudioFX.tick();
      returnToSetup();
    });

    // 幕布确认按钮
    $("#btn-curtain-proceed").addEventListener("click", () => {
      AudioFX.tick();
      if (typeof state.curtainNext === "function") {
        const fn = state.curtainNext;
        state.curtainNext = null;
        fn();
      }
    });

    // 布阵工坊交互
    $$(".brush-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeBrush = btn.dataset.brush;
        AudioFX.tick();
        renderPlacementWorkspace();
      });
    });

    $("#btn-random-layout").addEventListener("click", () => {
      const board = state.boards[state.placingBoardIdx];
      if (!board) return;
      randomizeBoardLayout(board);
      // 自动选中第一座陷阱方便玩家一眼看到可改纸条
      let firstTrap = null;
      board.cells.forEach((row) =>
        row.forEach((cell) => {
          if (!firstTrap && cell.type === "trap") firstTrap = { r: cell.r, c: cell.c };
        })
      );
      state.selectedTrapCoord = firstTrap;
      AudioFX.magic();
      haptic(20);
      renderPlacementWorkspace();
    });

    $("#btn-clear-layout").addEventListener("click", () => {
      const board = state.boards[state.placingBoardIdx];
      if (!board) return;
      board.cells.forEach((row) =>
        row.forEach((cell) => {
          cell.type = "empty";
          cell.note = "";
        })
      );
      state.selectedTrapCoord = null;
      state.activeBrush = "key";
      AudioFX.tick();
      renderPlacementWorkspace();
    });

    $$("#flavor-grid .flavor-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const flv = chip.dataset.flavor;
        state.defaultFlavor = flv;
        const board = state.boards[state.placingBoardIdx];
        if (
          board &&
          state.selectedTrapCoord &&
          board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c].type === "trap"
        ) {
          board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c].flavor = flv;
        }
        AudioFX.tick();
        renderPlacementWorkspace();
      });
    });

    $("#input-taunt-note").addEventListener("input", (e) => {
      applyInspectorNoteChange(e.target.value);
    });

    $("#btn-remove-selected-trap").addEventListener("click", () => {
      const board = state.boards[state.placingBoardIdx];
      if (!board || !state.selectedTrapCoord) return;
      const cell = board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c];
      if (cell.type === "trap") {
        cell.type = "empty";
        cell.note = "";
      }
      state.selectedTrapCoord = null;
      AudioFX.tick();
      renderPlacementWorkspace();
    });

    $("#btn-seal-board").addEventListener("click", handleSealBoard);

    // 第二幕开匣/标疑切换
    $("#btn-mode-dig").addEventListener("click", () => {
      state.digMode = "dig";
      $("#btn-mode-dig").classList.add("active");
      $("#btn-mode-mark").classList.remove("active");
      AudioFX.tick();
    });
    $("#btn-mode-mark").addEventListener("click", () => {
      state.digMode = "mark";
      $("#btn-mode-mark").classList.add("active");
      $("#btn-mode-dig").classList.remove("active");
      AudioFX.tick();
    });

    // 认输按钮
    $("#btn-surrender").addEventListener("click", async () => {
      if (state.over || state.busy) return;
      state.busy = true;
      const curWho =
        !$("#phase-hunt").hidden && state.boards[state.turnIdx]
          ? state.boards[state.turnIdx].seekerName
          : config.victim;
      const sure = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "warn",
          tag: "认输裁定",
          tagCls: "tag-danger",
          title: `确定由【${curWho}】认输？`,
          desc: "一旦认输将立即终止本局寻宝，并揭晓保密的【认输终极惩罚】。",
        }),
        [
          { text: "继续对局", cls: "btn-outline", value: false },
          { text: "确认认输", cls: "btn-danger", value: true },
        ]
      );
      state.busy = false;
      if (sure) await triggerSurrender(curWho);
    });
  }

  function applyInspectorNoteChange(val) {
    state.defaultNote = val;
    const board = state.boards[state.placingBoardIdx];
    if (
      board &&
      state.selectedTrapCoord &&
      board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c].type === "trap"
    ) {
      board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c].note = val;
      // 同步更新暗匣右上角纸条指示点
      const dotBtn = $(`#placement-grid .casket[data-r="${state.selectedTrapCoord.r}"][data-c="${state.selectedTrapCoord.c}"]`);
      if (dotBtn) {
        const hasDot = !!dotBtn.querySelector(".casket-note-dot");
        const shouldDot = !!(val && val.trim());
        if (hasDot !== shouldDot) renderPlacementWorkspace();
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
