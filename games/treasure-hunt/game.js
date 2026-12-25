"use strict";

/* ==========================================================================
 *  寻宝 (games/treasure-hunt/game.js)
 *  1 个宝藏 + 3/4 个陷阱 · 烫/热/凉/冰距离提示 · 两轮比步数
 * ========================================================================== */

(function () {
  const SLUG = "treasure-hunt";
  const DEFAULT_REWARD = "被请客吃饭一次";
  const LEGACY_DEFAULT_REWARDS = new Set(["对方请客大餐一顿", "忍笑通关：对方请客大餐一顿"]);
  const ROW_LETTERS = ["A", "B", "C", "D", "E"];
  const TICKLE_DUR_POOL = [30, 45, 60];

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
    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    },
  };
  const haptic = (p) => {
    try {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      if (typeof LP.haptic === "function") LP.haptic(p);
      else if (navigator.vibrate) navigator.vibrate(p);
    } catch (_e) {}
  };
  const ProfileStore = LP.ProfileStore;
  const Biomech = LP.Biomech;

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function setShown(el, show) {
    if (!el) return;
    el.hidden = !show;
    el.style.display = show ? "" : "none";
  }

  /* ---------------- 关系档位文案与过滤辅助 ---------------- */
  const RELATION_META = {
    stranger: { label: "初识", hint: "当前：初识 — 只抽大家都放心的内容。" },
    friend: { label: "熟人", hint: "当前：熟人 — 多一点熟人之间的问题。" },
    couple: { label: "情侣", hint: "当前：情侣 — 全部内容都会出现。" },
  };

  function getRelation() {
    if (Biomech && typeof Biomech.getRelation === "function") return Biomech.getRelation();
    if (ProfileStore && typeof ProfileStore.getRelation === "function") return ProfileStore.getRelation();
    return "stranger";
  }

  function filterByRelation(list) {
    if (!Array.isArray(list)) return [];
    if (Biomech && typeof Biomech.filterByRelation === "function") {
      return Biomech.filterByRelation(list);
    }
    const rel = getRelation();
    return list.filter((it) => !Array.isArray(it.rel) || !it.rel.length || it.rel.includes(rel));
  }

  function getPlayerName(role) {
    if (ProfileStore && typeof ProfileStore.displayName === "function") {
      return ProfileStore.displayName(role);
    }
    return role === "victim" ? "玩家1" : "玩家2";
  }

  /* ---------------- 真心话清单（§7.1，全部只问不做） ---------------- */
  const TRUTH_QUESTIONS = [
    { id: "Q1", text: "你藏东西的时候，最喜欢藏在哪种地方？" },
    { id: "Q2", text: "你觉得自己最怕痒的地方，我猜得到吗？是哪儿？" },
    { id: "Q3", text: "你第一次被人挠到笑出眼泪是什么时候？" },
    { id: "Q4", text: "被挠的时候你会求饶吗？一般说什么？" },
    { id: "Q5", text: "你最想试但还没试过的工具是什么？" },
    { id: "Q6", text: "刚才翻格子的时候，你心里是怎么猜的？" },
    { id: "Q7", text: "你平时是挠别人多，还是被挠多？" },
    { id: "Q8", text: "有没有哪个部位你嘴上说不怕，其实很怕？" },
    { id: "Q9", text: "今天到现在，哪一刻你最想逃跑？" },
    { id: "Q10", text: "你觉得我挠人的手法打几分？满分十分。" },
    { id: "Q11", text: "你笑得最停不下来的一次，是因为什么？" },
    { id: "Q12", rel: ["friend", "couple"], text: "你觉得我最怕痒的地方是哪？" },
    { id: "Q13", rel: ["friend", "couple"], text: "我们一起玩过的游戏里，你最想再来一次的是哪个？" },
    { id: "Q14", rel: ["friend", "couple"], text: "你有没有故意让着我过？哪一次？" },
    { id: "Q15", rel: ["friend", "couple"], text: "你觉得我刚才那个陷阱是不是故意针对你的？" },
    { id: "Q16", rel: ["couple"], text: "你最喜欢我用什么工具挠你？" },
    { id: "Q17", rel: ["couple"], text: "如果今晚只能挠我一个地方，你选哪？" },
    { id: "Q18", rel: ["couple"], text: "被我挠的时候，你脑子里在想什么？" },
    { id: "Q19", rel: ["couple"], text: "我做过哪件小事，让你觉得特别甜？" },
  ];

  /* ---------------- 陷阱纸条预设（§7.2，纯台词） ---------------- */
  const TAUNT_PRESETS = [
    { id: "N1", text: "哈哈，踩中了吧！" },
    { id: "N2", text: "就猜到你会翻这格。" },
    { id: "N3", text: "宝藏？不在这儿哦。" },
    { id: "N4", text: "这格是我专门给你留的。" },
    { id: "N5", text: "别急着走，先笑一会儿。" },
    { id: "N6", text: "运气不错嘛……才怪。" },
    { id: "N7", text: "欢迎光临，请把脚伸出来。" },
    { id: "N8", text: "差一点点，可惜了～" },
    { id: "N9", rel: ["friend", "couple"], text: "老规矩，不许躲。" },
    { id: "N10", rel: ["friend", "couple"], text: "你每次都先翻角落，没想到吧？" },
    { id: "N11", rel: ["friend", "couple"], text: "这次可别装不怕痒。" },
    { id: "N12", rel: ["friend", "couple"], text: "我太懂你了，认了吧。" },
    { id: "N13", rel: ["couple"], text: "想你了，所以在这儿等你。" },
    { id: "N14", rel: ["couple"], text: "抓到你啦，今天别想跑。" },
    { id: "N15", rel: ["couple"], text: "这格送你，不用谢～" },
    { id: "N16", rel: ["couple"], text: "你笑起来最好看，来吧。" },
  ];

  /* ---------------- 矢量图标（currentColor 适配 Risograph 印墨） ---------------- */
  const ICONS = {
    treasure: `<svg viewBox="0 0 32 32" fill="none"><polygon points="16,4.5 27,13 16,27.5 5,13" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M5 13H27M16 4.5L11.5 13L16 27.5L20.5 13L16 4.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    tickle: `<svg viewBox="0 0 32 32" fill="none"><path d="M24 6C17.5 6.8 12.2 11.4 9.5 18.2L7 25L8.6 25.5L11 20.8C14 21 17.2 20 19.6 17.8C17.8 17.3 16.8 16.2 16.8 16.2C16.8 16.2 20.4 15.4 22.4 12.8C20.8 12.4 20 11.6 20 11.6C20 11.6 23.5 9.4 24 6Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    truth: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 8.5C7 6.8 8.3 5.5 10 5.5H22C23.7 5.5 25 6.8 25 8.5V18.5C25 20.2 23.7 21.5 22 21.5H14L9 26V21.5H10C8.3 21.5 7 20.2 7 18.5V8.5Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 11.5C14 10.3 14.9 9.5 16 9.5C17.1 9.5 18 10.3 18 11.3C18 12.4 16.8 12.8 16.2 13.5C16 13.8 16 14.2 16 14.7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="16" cy="17.6" r="1.25" fill="currentColor"/></svg>`,
    hintHot: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="10" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.9"/><circle cx="16" cy="16" r="5.5" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.88"/><circle cx="16" cy="16" r="2.5" fill="currentColor"/></svg>`,
    hintWarm: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="9.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3.2 2.2"/><circle cx="16" cy="16" r="3.6" fill="currentColor"/></svg>`,
    hintCool: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="9" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.8"/><path d="M16 9V23M9 16H23" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    hintCold: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="9" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.7"/><path d="M16 8.5V23.5M8.5 16H23.5M11 11L21 21M21 11L11 21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  };

  /* ---------------- 配置与对局状态 ---------------- */
  let config = {
    victim: "",
    master: "",
    relation: "stranger",
    gameMode: "turns",   // "turns" (轮流藏，比谁快) | "solo" (只让被挠方找)
    soloSeeker: "victim", // "victim" | "master"
    gridSize: 5,         // 4 | 5
    winReward: DEFAULT_REWARD,
  };

  let state = {
    active: false,
    over: false,
    busy: false,
    sessionId: 0,
    firstHiderIdx: 0,    // 双人模式下本局先藏的人（0=玩家1, 1=玩家2），再来一局自动互换
    roundIdx: 0,         // 0 或 1
    rounds: [],          // [{ trapperRole, seekerRole, trapperName, seekerName, board, steps, trapsHit }]
    selectedTrapCoord: null,
    lastOpenedCoord: null,
    curtainNext: null,
    usedQuestionIds: new Set(),
  };

  function getHuntCellPoint(r, c) {
    const el = $(`#hunt-grid .casket[data-r="${r}"][data-c="${c}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }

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

  function trapQuotaFor(size) {
    return size === 4 ? 3 : 4;
  }

  function soloStepLimitFor(size) {
    return size === 4 ? 5 : 7;
  }

  function getCurrentRound() {
    return state.rounds[state.roundIdx] || null;
  }

  /* ---------------- 设置同步 ---------------- */
  function loadAllSettings() {
    if (ProfileStore) {
      const shared = ProfileStore.loadShared();
      config.victim = String(shared.victim || "").trim();
      config.master = String(shared.master || "").trim();
      config.relation = RELATION_META[shared.relation] ? shared.relation : "stranger";
      if (typeof shared.soundEnabled === "boolean" && AudioFX.setEnabled) {
        AudioFX.setEnabled(shared.soundEnabled);
      }

      const saved = ProfileStore.loadGame(SLUG, {
        gameMode: "turns",
        soloSeeker: "victim",
        gridSize: 5,
        winReward: DEFAULT_REWARD,
        hasRewardPref: false,
      });
      if (saved.gameMode === "turns" || saved.gameMode === "solo") config.gameMode = saved.gameMode;
      if (saved.soloSeeker === "victim" || saved.soloSeeker === "master") config.soloSeeker = saved.soloSeeker;
      if (Number(saved.gridSize) === 4 || Number(saved.gridSize) === 5) config.gridSize = Number(saved.gridSize);
      if (saved.hasRewardPref && typeof saved.winReward === "string") {
        config.winReward = saved.winReward;
      } else if (
        typeof saved.winReward === "string" &&
        saved.winReward.trim() &&
        !LEGACY_DEFAULT_REWARDS.has(saved.winReward.trim())
      ) {
        config.winReward = saved.winReward.trim();
      } else {
        config.winReward = DEFAULT_REWARD;
      }
    }
    syncSetupUI();
    syncSoundButtons();
  }

  function saveSharedFields() {
    config.victim = ($("#input-victim").value || "").trim();
    config.master = ($("#input-master").value || "").trim();
    if (ProfileStore) {
      ProfileStore.saveShared({
        victim: config.victim,
        master: config.master,
        relation: config.relation,
      });
    }
    syncDynamicLabels();
  }

  function saveGameFields() {
    config.winReward = ($("#input-win-reward").value || "").trim();
    if (ProfileStore) {
      ProfileStore.saveGame(SLUG, {
        gameMode: config.gameMode,
        soloSeeker: config.soloSeeker,
        gridSize: config.gridSize,
        winReward: config.winReward,
        hasRewardPref: true,
      });
    }
  }

  function syncDynamicLabels() {
    const p1 = getPlayerName("victim");
    const p2 = getPlayerName("master");
    $("#solo-seeker-p1").textContent = p1;
    $("#solo-seeker-p2").textContent = p2;

    const rule3 = $("#rule-line-3");
    if (config.gameMode === "solo") {
      rule3.textContent = `被挠方 ${soloStepLimitFor(config.gridSize)} 步之内找到宝藏就算赢。`;
    } else {
      rule3.textContent = "找到宝藏就换人藏，两轮下来用的步数少的人赢。";
    }

    const relInfo = RELATION_META[config.relation] || RELATION_META.stranger;
    $("#relation-hint").textContent = relInfo.hint;
  }

  function syncSetupUI() {
    $("#input-victim").value = config.victim;
    $("#input-master").value = config.master;
    $("#input-win-reward").value = config.winReward;

    $$("#relation-group .preset-card").forEach((btn) => {
      const on = btn.dataset.rel === config.relation;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#mode-group .preset-card").forEach((btn) => {
      const on = btn.dataset.mode === config.gameMode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    setShown($("#solo-seeker-block"), config.gameMode === "solo");
    $$("#solo-seeker-group .preset-card").forEach((btn) => {
      const on = btn.dataset.seeker === config.soloSeeker;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#grid-size-group .preset-card").forEach((btn) => {
      const on = Number(btn.dataset.grid) === Number(config.gridSize);
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    syncDynamicLabels();
  }

  function syncSoundButtons() {
    const mode = AudioFX.enabled !== false ? "on" : "off";
    ["#btn-sound-setup", "#btn-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", mode);
    });
  }

  /* ---------------- 全局暂停挂载（共享层 #safe-pause） ---------------- */
  function mountPauseControl() {
    if (Biomech && typeof Biomech.mountPauseButton === "function") {
      Biomech.mountPauseButton({
        onEnd: () => returnToSetup(),
        extraButtons: [
          { text: "重新开始这一局", cls: "btn-outline", onClick: () => restartCurrentMatch() },
        ],
      });
    }
  }

  function unmountPauseControl() {
    if (Biomech && typeof Biomech.unmountPauseButton === "function") {
      Biomech.unmountPauseButton();
    }
  }

  /* ---------------- 棋盘与数据 ---------------- */
  function createEmptyBoard(size) {
    const cells = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        row.push({
          r,
          c,
          coord: coordName(r, c),
          type: "empty",     // "empty" | "treasure" | "trap"
          trapKind: "tickle", // "tickle" | "truth"
          note: "",
          opened: false,
          hint: null,        // 翻开空格时定值，永不重算
        });
      }
      cells.push(row);
    }
    return { size, cells };
  }

  function countItems(board) {
    let treasures = 0;
    let traps = 0;
    let treasurePos = null;
    board.cells.forEach((row) =>
      row.forEach((cell) => {
        if (cell.type === "treasure") {
          treasures++;
          treasurePos = { r: cell.r, c: cell.c };
        } else if (cell.type === "trap") {
          traps++;
        }
      })
    );
    return { treasures, traps, treasurePos };
  }

  function computeHint(board, r, c) {
    const { treasurePos } = countItems(board);
    if (!treasurePos) {
      return { word: "冰", cls: "hint-cold aura-cold", iconKey: "hintCold", msg: `${coordName(r, c)}：冰，离得很远。` };
    }
    const d = Math.max(Math.abs(r - treasurePos.r), Math.abs(c - treasurePos.c));
    const coord = coordName(r, c);
    if (d <= 1) {
      return { word: "烫", cls: "hint-hot aura-warm", iconKey: "hintHot", msg: `${coord}：烫！宝藏就在旁边一圈里。` };
    }
    if (d === 2) {
      return { word: "热", cls: "hint-warm aura-warm", iconKey: "hintWarm", msg: `${coord}：热，再靠近点。` };
    }
    if (d === 3) {
      return { word: "凉", cls: "hint-cool aura-cold", iconKey: "hintCool", msg: `${coord}：凉，有点远。` };
    }
    return { word: "冰", cls: "hint-cold aura-cold", iconKey: "hintCold", msg: `${coord}：冰，离得很远。` };
  }

  function visibleTaunts() {
    const list = filterByRelation(TAUNT_PRESETS);
    return list.length ? list : TAUNT_PRESETS.slice(0, 8);
  }

  function pickDefaultTaunt() {
    return pick(visibleTaunts()).text;
  }

  function pickTruthQuestion() {
    const pool = filterByRelation(TRUTH_QUESTIONS);
    const usable = pool.length ? pool : TRUTH_QUESTIONS.slice(0, 11);
    let unused = usable.filter((q) => !state.usedQuestionIds.has(q.id));
    if (!unused.length) {
      state.usedQuestionIds.clear();
      unused = usable;
    }
    const chosen = pick(unused);
    state.usedQuestionIds.add(chosen.id);
    return chosen;
  }

  function renderTauntPresetChips() {
    const wrap = $("#taunt-presets");
    if (!wrap) return;
    const list = visibleTaunts();
    wrap.innerHTML = list.map((item) => `<button type="button" class="taunt-chip" data-tid="${esc(item.id)}">${esc(item.text)}</button>`).join("");
    wrap.querySelectorAll(".taunt-chip").forEach((chip, idx) => {
      chip.addEventListener("click", () => {
        const text = list[idx].text;
        $("#input-taunt-note").value = text;
        applySelectedTrapNote(text);
        AudioFX.tick();
      });
    });
  }

  /* ---------------- 传手机遮挡页（硬性清空隐私 DOM） ---------------- */
  function clearSensitivePlacementDOM() {
    const pg = $("#placement-grid");
    if (pg) pg.innerHTML = "";
    const noteEl = $("#input-taunt-note");
    if (noteEl) noteEl.value = "";
    setShown($("#trap-editor-panel"), false);
    state.selectedTrapCoord = null;
  }

  function showPrivacyCurtain({ title, desc, btnText, phaseBadge, onProceed }) {
    clearSensitivePlacementDOM();
    setShown($("#phase-placement"), false);
    setShown($("#phase-hunt"), false);
    setShown($("#privacy-curtain"), true);

    $("#phase-badge").textContent = phaseBadge || "传手机";
    $("#curtain-title").textContent = title;
    $("#curtain-desc").textContent = desc;
    $("#btn-curtain-proceed span").textContent = btnText;
    state.curtainNext = onProceed;
  }

  /* ---------------- 藏宝界面 ---------------- */
  function enterPlacementPhase() {
    const round = getCurrentRound();
    if (!round) return;

    state.selectedTrapCoord = null;
    setShown($("#privacy-curtain"), false);
    setShown($("#phase-hunt"), false);
    setShown($("#phase-placement"), true);
    setShown($("#trap-editor-panel"), false);
    $("#input-taunt-note").value = "";

    const roundLabel = config.gameMode === "turns" ? `第 ${state.roundIdx + 1} 轮 · ` : "";
    $("#phase-badge").textContent = `${roundLabel}${round.trapperName} 藏宝`;
    $("#placement-title").textContent = `${round.trapperName} 来藏宝`;

    renderTauntPresetChips();
    renderPlacementGrid();
    AudioFX.ding();
  }

  function renderPlacementGrid() {
    const round = getCurrentRound();
    if (!round) return;
    const board = round.board;
    const quota = trapQuotaFor(board.size);
    const { treasures, traps } = countItems(board);

    // 指引文案（§4.2 两步清晰指引）
    const guideEl = $("#placement-guide");
    if (treasures < 1) {
      guideEl.textContent = "先点一格，把宝藏藏进去。";
    } else if (traps < quota) {
      guideEl.textContent = `再放 ${quota} 个陷阱（还差 ${quota - traps} 个）。点陷阱可以写纸条。`;
    } else {
      guideEl.textContent = "都放好了！点任意陷阱可以写纸条，确认好就点「藏好了」。";
    }

    // 确认按钮状态（未放齐置灰并提示差几个，不再弹窗补齐）
    const sealBtn = $("#btn-seal-board");
    const sealLbl = $("#btn-seal-label");
    const needT = Math.max(0, 1 - treasures);
    const needTrap = Math.max(0, quota - traps);
    if (needT === 0 && needTrap === 0) {
      sealBtn.disabled = false;
      sealLbl.textContent = "藏好了";
    } else {
      sealBtn.disabled = true;
      const parts = [];
      if (needT > 0) parts.push(`${needT} 个宝藏`);
      if (needTrap > 0) parts.push(`${needTrap} 个陷阱`);
      sealLbl.textContent = `还差 ${parts.join("、")}`;
    }

    const gridEl = $("#placement-grid");
    gridEl.className = `lockbox-grid size-${board.size}`;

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
        let ico = "";
        let lbl = "";
        let noteDot = "";

        if (cell.type === "treasure") {
          cls += " placed-key";
          ico = `<span class="casket-ico">${ICONS.treasure}</span>`;
          lbl = `<span class="casket-label">宝藏</span>`;
        } else if (cell.type === "trap") {
          cls += " placed-trap" + (isSel ? " selected-trap" : "");
          const isTruth = cell.trapKind === "truth";
          ico = `<span class="casket-ico">${isTruth ? ICONS.truth : ICONS.tickle}</span>`;
          lbl = `<span class="casket-label">${isTruth ? "真心话" : "挨挠"}</span>`;
          if (cell.note && cell.note.trim()) {
            noteDot = `<span class="casket-note-dot" title="已写纸条"></span>`;
          }
        }

        html +=
          `<button type="button" class="${cls}" data-r="${r}" data-c="${c}" aria-label="格子 ${cell.coord}">` +
          `<span class="casket-coord">${cell.coord}</span>` +
          noteDot +
          ico +
          lbl +
          `</button>`;
      }
    }
    gridEl.innerHTML = html;

    gridEl.querySelectorAll(".casket").forEach((btn) => {
      btn.onclick = () => onPlacementCellClick(Number(btn.dataset.r), Number(btn.dataset.c));
    });

    renderTrapEditor();
  }

  function onPlacementCellClick(r, c) {
    const round = getCurrentRound();
    if (!round) return;
    const board = round.board;
    const cell = board.cells[r][c];
    const quota = trapQuotaFor(board.size);
    const { treasures, traps } = countItems(board);

    if (cell.type === "treasure") {
      cell.type = "empty";
      AudioFX.tick();
      renderPlacementGrid();
      return;
    }

    if (cell.type === "trap") {
      state.selectedTrapCoord = { r, c };
      AudioFX.tick();
      renderPlacementGrid();
      return;
    }

    // 点空格
    if (treasures < 1) {
      cell.type = "treasure";
      state.selectedTrapCoord = null;
      AudioFX.ding();
      haptic(14);
    } else if (traps < quota) {
      cell.type = "trap";
      cell.trapKind = "tickle";
      cell.note = "";
      state.selectedTrapCoord = null;
      AudioFX.tick();
      haptic(14);
    } else {
      AudioFX.fail();
    }
    renderPlacementGrid();
  }

  function renderTrapEditor() {
    const panel = $("#trap-editor-panel");
    const round = getCurrentRound();
    if (!round || !state.selectedTrapCoord) {
      setShown(panel, false);
      return;
    }
    const { r, c } = state.selectedTrapCoord;
    const cell = round.board.cells[r][c];
    if (!cell || cell.type !== "trap") {
      state.selectedTrapCoord = null;
      setShown(panel, false);
      return;
    }

    setShown(panel, true);
    $$("#trap-type-group .flavor-chip").forEach((chip) => {
      const on = chip.dataset.kind === cell.trapKind;
      chip.classList.toggle("active", on);
      chip.setAttribute("aria-checked", String(on));
    });
    $("#input-taunt-note").value = cell.note || "";
  }

  function applySelectedTrapNote(val) {
    const round = getCurrentRound();
    if (!round || !state.selectedTrapCoord) return;
    const cell = round.board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c];
    if (!cell || cell.type !== "trap") return;
    cell.note = String(val || "").slice(0, 30);

    const btn = $(`#placement-grid .casket[data-r="${cell.r}"][data-c="${cell.c}"]`);
    if (btn) {
      const hasDot = !!btn.querySelector(".casket-note-dot");
      const needDot = !!cell.note.trim();
      if (hasDot !== needDot) renderPlacementGrid();
    }
  }

  function randomizePlacement() {
    const round = getCurrentRound();
    if (!round) return;
    const board = round.board;
    const quota = trapQuotaFor(board.size);
    const coords = [];
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const cell = board.cells[r][c];
        cell.type = "empty";
        cell.trapKind = "tickle";
        cell.note = "";
        coords.push([r, c]);
      }
    }

    const picked = shuffle(coords);
    const [tr, tc] = picked[0];
    board.cells[tr][tc].type = "treasure";

    const taunts = shuffle(visibleTaunts());
    // 随机分配 挨挠 与 真心话（保证至少 1 个真心话、多数为挨挠）
    const kinds = [];
    for (let i = 0; i < quota; i++) {
      kinds.push(i === 0 ? "truth" : i === 1 && quota >= 4 && Math.random() < 0.45 ? "truth" : "tickle");
    }
    const shuffledKinds = shuffle(kinds);

    for (let i = 0; i < quota; i++) {
      const [r, c] = picked[i + 1];
      const cell = board.cells[r][c];
      cell.type = "trap";
      cell.trapKind = shuffledKinds[i];
      cell.note = taunts[i % taunts.length].text;
    }

    // §5-4：随机后不自动选中任何陷阱
    state.selectedTrapCoord = null;
    $("#input-taunt-note").value = "";
    AudioFX.magic();
    haptic(18);
    renderPlacementGrid();
  }

  function clearPlacement() {
    const round = getCurrentRound();
    if (!round) return;
    round.board.cells.forEach((row) =>
      row.forEach((cell) => {
        cell.type = "empty";
        cell.trapKind = "tickle";
        cell.note = "";
      })
    );
    state.selectedTrapCoord = null;
    $("#input-taunt-note").value = "";
    AudioFX.tick();
    renderPlacementGrid();
  }

  function handleSealBoard() {
    const round = getCurrentRound();
    if (!round) return;
    const quota = trapQuotaFor(round.board.size);
    const { treasures, traps } = countItems(round.board);
    if (treasures < 1 || traps < quota) return;

    AudioFX.magic();
    showPrivacyCurtain({
      title: `藏好了！把手机给 ${round.seekerName}`,
      desc: `${round.trapperName} 可以在旁边看着 TA 踩坑。`,
      btnText: `我是 ${round.seekerName}，开始找`,
      phaseBadge: "准备找宝",
      onProceed: () => enterHuntPhase(),
    });
  }

  /* ---------------- 找宝界面 ---------------- */
  function enterHuntPhase() {
    const round = getCurrentRound();
    if (!round) return;

    state.lastOpenedCoord = null;
    setShown($("#privacy-curtain"), false);
    setShown($("#phase-placement"), false);
    setShown($("#phase-hunt"), true);

    renderHuntHUD();
    renderHuntGrid(false);
    setHuntStatus("点一格翻开，找找宝藏在哪儿。");
    AudioFX.ding();
  }

  function renderHuntHUD() {
    const round = getCurrentRound();
    if (!round) return;

    const roundTag = config.gameMode === "turns" ? `第 ${state.roundIdx + 1} 轮 · ` : "";
    $("#phase-badge").textContent = `${roundTag}${round.seekerName} 找宝`;

    let extra = "";
    if (config.gameMode === "solo") {
      extra = `<span class="hud-role-tag">${soloStepLimitFor(round.board.size)} 步内找到算赢</span>`;
    } else if (state.roundIdx === 1 && state.rounds[0]) {
      const r0 = state.rounds[0];
      extra = `<span class="hud-role-tag">上一轮：${esc(r0.seekerName)} 用了 ${r0.steps} 步</span>`;
    }

    $("#hunt-hud").innerHTML =
      `<div class="player-hud-card active-turn" style="justify-content:space-between">` +
      `<div class="hud-who">` +
      `<strong>${esc(round.seekerName)} 在找 ${esc(round.trapperName)} 藏的宝藏 · 第 ${round.steps} 步</strong>` +
      extra +
      `</div>` +
      `</div>`;
  }

  function renderHuntGrid(revealTraps = false) {
    const round = getCurrentRound();
    if (!round) return;
    const board = round.board;
    const gridEl = $("#hunt-grid");
    gridEl.className = `lockbox-grid size-${board.size}`;

    let html = "";
    for (let r = 0; r < board.size; r++) {
      for (let c = 0; c < board.size; c++) {
        const cell = board.cells[r][c];
        const showTrapReveal = revealTraps && cell.type === "trap" && !cell.opened;

        if (!cell.opened && !showTrapReveal) {
          // 未翻开格：只显示坐标，不泄露任何隐藏类型
          html +=
            `<button type="button" class="casket unopened" data-r="${r}" data-c="${c}" aria-label="格子 ${cell.coord}">` +
            `<span class="casket-coord">${cell.coord}</span>` +
            `</button>`;
        } else {
          const isJust =
            state.lastOpenedCoord &&
            state.lastOpenedCoord.r === r &&
            state.lastOpenedCoord.c === c;
          let cls = "casket opened" + (isJust ? " just-opened" : "");
          let ico = "";
          let lbl = "";

          if (cell.type === "treasure") {
            cls += " found-key";
            ico = ICONS.treasure;
            lbl = "宝藏";
          } else if (cell.type === "trap") {
            cls += " hit-trap";
            const isTruth = cell.trapKind === "truth";
            ico = isTruth ? ICONS.truth : ICONS.tickle;
            lbl = isTruth ? "真心话" : "挨挠";
          } else {
            const h = cell.hint || computeHint(board, r, c);
            cls += ` ${h.cls}`;
            ico = ICONS[h.iconKey];
            lbl = h.word;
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

    if (!revealTraps) {
      gridEl.querySelectorAll(".casket.unopened").forEach((btn) => {
        btn.onclick = () => onHuntCellClick(Number(btn.dataset.r), Number(btn.dataset.c));
      });
    }
  }

  function setHuntStatus(text) {
    const el = $("#hunt-status-text");
    if (el) el.textContent = text;
  }

  function playHintSound(word) {
    if (!AudioFX.enabled) return;
    if (word === "烫") {
      AudioFX.tone(659.25, 0.22, "triangle", 0.09, 0);
      AudioFX.tone(880.0, 0.28, "sine", 0.08, 0.08);
    } else if (word === "热") {
      AudioFX.tone(523.25, 0.22, "triangle", 0.08, 0);
      AudioFX.tone(659.25, 0.24, "sine", 0.07, 0.08);
    } else if (word === "凉") {
      AudioFX.tone(440.0, 0.2, "sine", 0.06, 0);
    } else {
      AudioFX.tone(329.63, 0.24, "sine", 0.06, 0, 293.66);
    }
  }

  async function onHuntCellClick(r, c) {
    if (state.busy || state.over) return;
    const round = getCurrentRound();
    if (!round) return;
    const cell = round.board.cells[r][c];
    if (!cell || cell.opened) return;

    AudioFX.ensure();
    const sid = state.sessionId;
    const fxPt = getHuntCellPoint(r, c);
    state.busy = true;
    cell.opened = true;
    state.lastOpenedCoord = { r, c };
    round.steps++;

    if (cell.type === "treasure") {
      AudioFX.fanfare();
      haptic([30, 25, 60]);
      renderHuntHUD();
      renderHuntGrid(false);
      if (window.TKFX) {
        window.TKFX.burst(fxPt.x, fxPt.y, ["#193cd6", "#c8e832", "#f24c3d", "#15161c"]);
        window.TKFX.flash("rgba(200, 232, 50, 0.34)", 460);
      }
      setHuntStatus(`找到了！${round.seekerName} 在 ${cell.coord} 找到了宝藏！`);

      const isDuelRound1 = config.gameMode === "turns" && state.roundIdx === 0;
      const nextRound = isDuelRound1 ? state.rounds[1] : null;
      const btnText = isDuelRound1 ? `换人：${nextRound.trapperName} 来藏` : "看结果";

      const choice = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "reward",
          tag: "找到宝藏",
          tagCls: "tag-reward",
          title: "找到了！",
          desc: `<b>${esc(round.seekerName)}</b> 用了 <b>${round.steps}</b> 步（踩了 <b>${round.trapsHit}</b> 个陷阱）。`,
        }),
        [{ text: esc(btnText), cls: "btn-gold btn-primary", value: "next" }]
      );

      if (!state.active || state.sessionId !== sid || choice === null) {
        state.busy = false;
        return;
      }

      if (isDuelRound1) {
        // 轮次结束弹窗之后，把剩余陷阱亮出约 1.8 秒，再进入第 2 轮遮挡页
        renderHuntGrid(true);
        setHuntStatus("亮出剩下的陷阱位置！");
        await new Promise((res) => setTimeout(res, 1800));
        if (!state.active || state.sessionId !== sid) {
          state.busy = false;
          return;
        }
        $("#hunt-grid").innerHTML = "";
        state.roundIdx = 1;
        const r2 = getCurrentRound();
        showPrivacyCurtain({
          title: `换人！把手机给 ${r2.trapperName}`,
          desc: `${r2.seekerName} 转过去，轮到 ${r2.trapperName} 藏了。`,
          btnText: `我是 ${r2.trapperName}，开始藏`,
          phaseBadge: "换人藏宝",
          onProceed: () => enterPlacementPhase(),
        });
      } else {
        renderHuntGrid(true);
        await showFinalSettlement(sid);
      }

      state.busy = false;
      return;
    }

    if (cell.type === "trap") {
      round.trapsHit++;
      AudioFX.danger();
      haptic([45, 30, 70]);
      renderHuntHUD();
      renderHuntGrid(false);
      if (window.TKFX) {
        window.TKFX.burst(fxPt.x, fxPt.y, ["#f24c3d", "#15161c", "#193cd6", "#c8e832"]);
        window.TKFX.flash("rgba(242, 76, 61, 0.34)", 420);
        window.TKFX.shake($("#hunt-grid")?.closest(".hunt-frame") || $("#phase-hunt"), 8);
      }
      setHuntStatus(`踩到 ${cell.coord} 的陷阱了！`);

      await handleTrapTrigger(round, cell, sid);
      state.busy = false;
      return;
    }

    // 空格：翻开时计算一次距离提示并保存，之后绝不再变
    const hint = computeHint(round.board, r, c);
    cell.hint = hint;
    playHintSound(hint.word);
    haptic(12);
    renderHuntHUD();
    renderHuntGrid(false);
    if (hint.word === "烫" && window.TKFX) {
      window.TKFX.flash("rgba(242, 76, 61, 0.2)", 260);
    }
    setHuntStatus(hint.msg);
    state.busy = false;
  }

  /* ---------------- 陷阱触发（§6） ---------------- */
  async function handleTrapTrigger(round, cell, sid) {
    const noteText = (cell.note || "").trim() || pickDefaultTaunt();
    const noteBoxHtml =
      `<div class="taunt-scroll-box">` +
      `<div class="taunt-quote">“${esc(noteText)}”</div>` +
      `<div class="taunt-author">—— ${esc(round.trapperName)}</div>` +
      `</div>`;

    if (cell.trapKind === "truth") {
      const q = pickTruthQuestion();
      const ans = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "interrogate",
          tag: "踩到陷阱！",
          tagCls: "tag-interrogate",
          title: "真心话",
          desc: noteBoxHtml + `<p style="margin-top:12px"><b>${esc(round.seekerName)}</b>，老实回答：<br>「<b>${esc(q.text)}</b>」</p>`,
        }),
        [
          { text: "答完了", cls: "btn-gold btn-primary", value: "done" },
          { text: "不想答，改成挨挠", cls: "btn-danger", value: "refuse" },
        ]
      );
      if (!state.active || state.sessionId !== sid || ans === null) return;
      if (ans === "refuse") {
        await runTicklePunishment(round, [30], sid);
      }
      return;
    }

    // 挨挠陷阱：先展示纸条，再转轮盘并计时
    const go = await Biomech.showModal(
      Biomech.cardHTML({
        icon: "punish",
        tag: "踩到陷阱！",
        tagCls: "tag-punish",
        title: "踩到挨挠陷阱",
        desc: noteBoxHtml,
      }),
      [{ text: "转轮盘", cls: "btn-danger", value: "go" }]
    );
    if (!state.active || state.sessionId !== sid || go === null) return;
    await runTicklePunishment(round, TICKLE_DUR_POOL, sid);
  }

  async function runTicklePunishment(round, durPool, sid) {
    let draw = {
      part: "腰侧",
      tool: { name: "羽毛", cruelty: 1 },
      seconds: pick(durPool),
      spank: false,
      massager: false,
    };

    if (Biomech && typeof Biomech.drawCombo === "function") {
      const res = await Biomech.drawCombo(0, {
        withPosture: false,
        durationPool: durPool,
        silent: durPool.length === 1,
        minCruelty: 1,
        title: "转轮盘",
      });
      if (!state.active || state.sessionId !== sid || (res && res.cancelled)) return;
      if (res && res.tool) {
        draw = res;
      }
    }

    const sec = durPool.includes(draw.seconds) ? draw.seconds : pick(durPool);
    const hits = Math.max(4, Math.round(sec / 5));
    let sentence = "";
    if (draw.spank) {
      sentence = `${round.trapperName} 轻拍 ${round.seekerName} 的脚心 ${hits} 下。`;
    } else if (draw.massager) {
      sentence = `${round.trapperName} 用 ${draw.tool.name} 贴 ${round.seekerName} 的脚心，${sec} 秒。`;
    } else {
      sentence = `${round.trapperName} 用 ${draw.tool.name} 挠 ${round.seekerName} 的 ${draw.part}，${sec} 秒。`;
    }

    const go = await Biomech.showModal(
      Biomech.cardHTML({
        icon: draw.spank ? "spank" : draw.massager ? "massager" : "punish",
        tag: "挨挠",
        tagCls: "tag-punish",
        title: "就这么挠",
        desc: `<b>${esc(sentence)}</b>`,
      }),
      [{ text: draw.spank ? "开始数" : "开始计时", cls: "btn-danger", value: "go" }]
    );
    if (!state.active || state.sessionId !== sid || go === null) return;

    if (draw.spank && Biomech && typeof Biomech.runCounter === "function") {
      await Biomech.runCounter({
        title: "轻拍脚心",
        desc: esc(sentence),
        count: hits,
      });
    } else if (Biomech && typeof Biomech.runTimer === "function") {
      await Biomech.runTimer({
        icon: draw.massager ? "massager" : "chrono",
        title: "挠痒中",
        desc: esc(sentence),
        seconds: sec,
        failAddsSeconds: 0,
        failAddsMinutes: 0,
        canEarlyFinish: true,
      });
    }
  }

  /* ---------------- 结算（§4.4） ---------------- */
  async function showFinalSettlement(sid) {
    state.over = true;
    AudioFX.fanfare();
    if (Biomech && typeof Biomech.launchConfetti === "function") {
      Biomech.launchConfetti();
    }

    let title = "";
    let desc = "";
    let hasWinner = true;

    if (config.gameMode === "solo") {
      const r0 = state.rounds[0];
      const limit = soloStepLimitFor(r0.board.size);
      if (r0.steps <= limit) {
        title = `${r0.seekerName} 赢了！`;
        desc = `<b>${esc(r0.seekerName)}</b> ${r0.steps} 步就找到了（目标 ${limit} 步内，踩了 ${r0.trapsHit} 个陷阱）。`;
      } else {
        title = `${r0.trapperName} 赢了！`;
        desc = `<b>${esc(r0.seekerName)}</b> 用了 ${r0.steps} 步（超过 ${limit} 步，踩了 ${r0.trapsHit} 个陷阱）。`;
      }
    } else {
      const r0 = state.rounds[0];
      const r1 = state.rounds[1];
      const p1Name = getPlayerName("victim");
      const p2Name = getPlayerName("master");
      const rP1 = r0.seekerRole === "victim" ? r0 : r1;
      const rP2 = r0.seekerRole === "master" ? r0 : r1;

      let winnerName = "";
      if (rP1.steps < rP2.steps) winnerName = p1Name;
      else if (rP2.steps < rP1.steps) winnerName = p2Name;
      else if (rP1.trapsHit < rP2.trapsHit) winnerName = p1Name;
      else if (rP2.trapsHit < rP1.trapsHit) winnerName = p2Name;

      const scoreLine = `${esc(p1Name)}：${rP1.steps} 步 · 踩坑 ${rP1.trapsHit} 次｜${esc(p2Name)}：${rP2.steps} 步 · 踩坑 ${rP2.trapsHit} 次`;

      if (winnerName) {
        title = `${winnerName} 赢了！`;
        desc = scoreLine;
      } else {
        hasWinner = false;
        title = "平局！";
        desc = `${scoreLine}<br>平局！石头剪刀布决定谁赢吧。`;
      }
    }

    const reward = (config.winReward || "").trim();
    const rewardHtml =
      hasWinner && reward
        ? `<div class="final-plaque"><b>赢家奖励</b><br>${esc(reward)}</div>`
        : "";

    const choice = await Biomech.showModal(
      `<div class="final-screen">` +
        (Biomech.renderEmblem ? Biomech.renderEmblem("goal") : "") +
        `<span class="modal-tag tag-reverse">本局结果</span>` +
        `<h2>${esc(title)}</h2>` +
        `<p class="modal-desc">${desc}</p>` +
        rewardHtml +
        `</div>`,
      [
        { text: "再来一局", cls: "btn-gold btn-primary", value: "replay" },
        { text: "回大厅", cls: "btn-outline", value: "lobby" },
      ]
    );

    if (state.sessionId !== sid) return;
    if (choice === "lobby") {
      window.location.href = "../../index.html";
    } else if (choice === "replay") {
      if (config.gameMode === "turns") {
        // §4.4：下一局由上一局的第 2 位先藏
        state.firstHiderIdx = 1 - state.firstHiderIdx;
      }
      startGame(false);
    }
  }

  /* ---------------- 开局与重开 ---------------- */
  function startGame(resetFirstHider = true) {
    saveSharedFields();
    saveGameFields();
    if (ProfileStore) ProfileStore.markPlayed(SLUG);
    if (resetFirstHider) state.firstHiderIdx = 0;

    state.sessionId++;
    state.active = true;
    state.over = false;
    state.busy = false;
    state.roundIdx = 0;
    state.selectedTrapCoord = null;
    state.usedQuestionIds.clear();

    const p1 = getPlayerName("victim");
    const p2 = getPlayerName("master");

    if (config.gameMode === "solo") {
      const seekerRole = config.soloSeeker === "master" ? "master" : "victim";
      const trapperRole = seekerRole === "victim" ? "master" : "victim";
      state.rounds = [
        {
          trapperRole,
          seekerRole,
          trapperName: getPlayerName(trapperRole),
          seekerName: getPlayerName(seekerRole),
          board: createEmptyBoard(config.gridSize),
          steps: 0,
          trapsHit: 0,
        },
      ];
    } else {
      const firstRole = state.firstHiderIdx === 0 ? "victim" : "master";
      const secondRole = firstRole === "victim" ? "master" : "victim";
      state.rounds = [
        {
          trapperRole: firstRole,
          seekerRole: secondRole,
          trapperName: getPlayerName(firstRole),
          seekerName: getPlayerName(secondRole),
          board: createEmptyBoard(config.gridSize),
          steps: 0,
          trapsHit: 0,
        },
        {
          trapperRole: secondRole,
          seekerRole: firstRole,
          trapperName: getPlayerName(secondRole),
          seekerName: getPlayerName(firstRole),
          board: createEmptyBoard(config.gridSize),
          steps: 0,
          trapsHit: 0,
        },
      ];
    }

    $("#header-players").textContent = `${p1} · ${p2}`;
    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    mountPauseControl();

    const r0 = state.rounds[0];
    showPrivacyCurtain({
      title: `把手机给 ${r0.trapperName}`,
      desc: `${r0.seekerName} 先转过去，别偷看哦。`,
      btnText: `我是 ${r0.trapperName}，开始藏`,
      phaseBadge: "准备藏宝",
      onProceed: () => enterPlacementPhase(),
    });
    AudioFX.magic();
  }

  function restartCurrentMatch() {
    if (Biomech && typeof Biomech.closeModal === "function") Biomech.closeModal();
    startGame(false);
  }

  function returnToSetup() {
    state.sessionId++;
    state.active = false;
    state.over = false;
    state.busy = false;
    clearSensitivePlacementDOM();
    if ($("#hunt-grid")) $("#hunt-grid").innerHTML = "";
    if (Biomech && typeof Biomech.closeModal === "function") Biomech.closeModal();
    unmountPauseControl();
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadAllSettings();
  }

  /* ---------------- 初始化事件绑定 ---------------- */
  function init() {
    if (Biomech && Biomech.initAmbientCanvas) {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }

    loadAllSettings();

    $("#input-victim").addEventListener("input", saveSharedFields);
    $("#input-master").addEventListener("input", saveSharedFields);
    $("#input-win-reward").addEventListener("input", saveGameFields);

    $$("#relation-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.relation = btn.dataset.rel;
        AudioFX.tick();
        saveSharedFields();
        syncSetupUI();
      });
    });

    $$("#mode-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.gameMode = btn.dataset.mode;
        AudioFX.tick();
        syncSetupUI();
        saveGameFields();
      });
    });

    $$("#solo-seeker-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.soloSeeker = btn.dataset.seeker;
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

    const onToggleSound = () => {
      const enabled = AudioFX.toggle ? AudioFX.toggle() : (AudioFX.enabled = !AudioFX.enabled);
      if (ProfileStore) ProfileStore.saveShared({ soundEnabled: enabled });
      syncSoundButtons();
      if (enabled) AudioFX.ding();
    };
    $("#btn-sound-setup").addEventListener("click", onToggleSound);
    $("#btn-sound").addEventListener("click", onToggleSound);

    $("#btn-start").addEventListener("click", () => startGame(true));

    $("#btn-curtain-proceed").addEventListener("click", () => {
      AudioFX.tick();
      if (typeof state.curtainNext === "function") {
        const fn = state.curtainNext;
        state.curtainNext = null;
        fn();
      }
    });

    $("#btn-random-layout").addEventListener("click", randomizePlacement);
    $("#btn-clear-layout").addEventListener("click", clearPlacement);
    $("#btn-seal-board").addEventListener("click", handleSealBoard);

    $$("#trap-type-group .flavor-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const round = getCurrentRound();
        if (!round || !state.selectedTrapCoord) return;
        const cell = round.board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c];
        if (!cell || cell.type !== "trap") return;
        cell.trapKind = chip.dataset.kind;
        AudioFX.tick();
        renderPlacementGrid();
      });
    });

    $("#input-taunt-note").addEventListener("input", (e) => {
      applySelectedTrapNote(e.target.value);
    });

    $("#btn-remove-trap").addEventListener("click", () => {
      const round = getCurrentRound();
      if (!round || !state.selectedTrapCoord) return;
      const cell = round.board.cells[state.selectedTrapCoord.r][state.selectedTrapCoord.c];
      if (cell && cell.type === "trap") {
        cell.type = "empty";
        cell.note = "";
      }
      state.selectedTrapCoord = null;
      $("#input-taunt-note").value = "";
      AudioFX.tick();
      renderPlacementGrid();
    });

    $("#btn-close-trap-editor").addEventListener("click", () => {
      state.selectedTrapCoord = null;
      AudioFX.tick();
      renderPlacementGrid();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
