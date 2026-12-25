"use strict";

/* ==========================================================================
 *  憋笑挑战 (games/laugh-meter/game.js)
 *  轮流被挠 · 撑过 45/60/90 秒 · 笑一次 +10 秒（封顶 180 秒）· 每 30 秒自动换部位与工具
 * ========================================================================== */

(function () {
  const SLUG = "laugh-meter";
  const DEFAULT_REWARD = "被请客吃饭一次";
  const LEGACY_DEFAULT_REWARDS = new Set(["对方请客大餐一顿", "忍笑通关：对方请客大餐一顿"]);
  const PENALTY_SEC = 10;
  const MAX_TOTAL_SEC = 180;
  const ROTATE_INTERVAL_SEC = 30;
  const BREACH_COOLDOWN_MS = 1500;
  const MIC_THRESHOLD_DB = 58;
  const MIC_SUSTAIN_MS = 200;
  const MC_CIRC = 2 * Math.PI * 86;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const LP = window.LaPlume || {};
  const AudioFX = LP.AudioFX || {
    enabled: true,
    ensure() {},
    tick() {},
    ding() {},
    wheelTick() {},
    success() {},
    fail() {},
    danger() {},
    fanfare() {},
    magic() {},
    alarmBeep() {},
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
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const fx = () => window.TKFX || null;
  function burstOnEl(el, color) {
    const k = fx();
    if (!k || typeof k.burst !== "function") return;
    if (el && typeof el.getBoundingClientRect === "function") {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        k.burst(r.left + r.width / 2, r.top + r.height / 2, color);
        return;
      }
    }
    k.burst(window.innerWidth / 2, window.innerHeight / 2, color);
  }

  function setShown(el, show) {
    if (!el) return;
    el.hidden = !show;
    el.style.display = show ? "" : "none";
  }

  const RELATION_META = {
    stranger: { label: "初识", hint: "当前：初识 — 只抽大家都放心的内容。" },
    friend: { label: "熟人", hint: "当前：熟人 — 多一点熟人之间的问题。" },
    couple: { label: "情侣", hint: "当前：情侣 — 全部内容都会出现。" },
  };

  /* ---------------- 无需任何器材的安全姿势白名单（兼容新旧名称） ---------------- */
  const SAFE_POSTURE_WHITELIST = [
    // 共享层新版（无需器材且 1-3 分钟安全舒适）
    "平躺",
    "抱头平躺",
    "趴着",
    "趴着翘脚",
    "侧躺抱枕头",
    "躺着把脚搭在沙发上",
    "坐着把脚搭在对方腿上",
    "并脚伸直",
    "盘腿坐",
    "坐好、双手背后",
    "抱膝坐成一团",
    "大字躺平",
    "跪趴",
    // 兼容旧版名称（若迁移尚未执行）
    "跪坐",
    "坐姿悬脚",
    "抱头仰躺",
    "侧卧紧抱枕",
    "盘腿合十",
    "背手端坐",
    "双膝夹枕",
    "俯卧跷脚",
    "翘腿搭脚",
    "跪趴猫式",
  ];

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
    return list.slice();
  }

  function getPlayerName(role) {
    if (ProfileStore && typeof ProfileStore.displayName === "function") {
      return ProfileStore.displayName(role);
    }
    return role === "victim" ? "玩家1" : "玩家2";
  }

  function getAllowedParts() {
    if (Biomech && typeof Biomech.allowedParts === "function") {
      return Biomech.allowedParts();
    }
    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];
    const base = (Biomech && Biomech.BODY_PARTS) || ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"];
    const rel = getRelation();
    const filtered = base.filter((p) => {
      if (blocked.includes(p)) return false;
      if (p === "大腿根" && rel !== "couple") return false;
      if (p === "全身游走" && rel === "stranger") return false;
      return true;
    });
    return filtered.length ? filtered : ["腰侧"];
  }

  function getPostureReachableParts(posture) {
    const allowed = getAllowedParts();
    if (Biomech && typeof Biomech.getPostureProfile === "function") {
      const prof = Biomech.getPostureProfile(posture);
      const list = (prof && Array.isArray(prof.parts) ? prof.parts : allowed).filter((p) => allowed.includes(p));
      return list;
    }
    return allowed.slice();
  }

  function getCandidateTools(postureParts) {
    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const baseTools = Array.isArray(shared.tools) && shared.tools.length
      ? shared.tools.slice()
      : [{ name: "手指", cruelty: 1 }, { name: "羽毛", cruelty: 1 }, { name: "毛刷", cruelty: 2 }];
    const filtered = filterByRelation(baseTools).filter((t) => !t.spank && t.name !== "打脚心");
    if (shared.massager && postureParts.includes("脚心") && Biomech && Biomech.MASSAGER_TOOL) {
      filtered.push({ ...Biomech.MASSAGER_TOOL });
    }
    return filtered.length ? filtered : [{ name: "手指", cruelty: 1 }];
  }

  function buildPairsForPosture(posture) {
    const pParts = getPostureReachableParts(posture);
    if (!pParts.length) return [];
    const tools = getCandidateTools(pParts);
    const pairs = [];
    for (const tool of tools) {
      const tAllowed =
        Biomech && typeof Biomech.getToolAllowedParts === "function"
          ? Biomech.getToolAllowedParts(tool)
          : pParts;
      const validParts = pParts.filter((p) => tAllowed.includes(p));
      for (const part of validParts) {
        pairs.push({ part, tool });
      }
    }
    return pairs;
  }

  function getEligiblePostures() {
    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const userPostures = Array.isArray(shared.postures) && shared.postures.length
      ? shared.postures
      : ["平躺", "趴着", "抱头平躺", "盘腿坐"];
    const whitelisted = userPostures.filter((p) => SAFE_POSTURE_WHITELIST.includes(p));
    const relFiltered = filterByRelation(whitelisted);
    const viable = relFiltered.filter((p) => buildPairsForPosture(p).length > 0);
    if (viable.length) return viable;
    if (buildPairsForPosture("平躺").length > 0) return ["平躺"];
    return ["平躺"];
  }

  function pickPosture(avoidPosture = "") {
    const list = getEligiblePostures();
    const pool = list.length > 1 && avoidPosture ? list.filter((p) => p !== avoidPosture) : list;
    return pick(pool.length ? pool : list);
  }

  function pickComboForPosture(posture, prevPart = "", prevToolName = "") {
    const pairs = buildPairsForPosture(posture);
    if (!pairs.length) {
      const fallbackParts = getAllowedParts();
      return { part: fallbackParts[0] || "腰侧", tool: { name: "手指", cruelty: 1 } };
    }
    // 优先换不同部位（§4.3：相邻两组部位不同，交集 >=2 时）
    let diffPart = prevPart ? pairs.filter((x) => x.part !== prevPart) : pairs;
    if (diffPart.length) {
      // 在不同部位里随机选一个部位，再从中选一个工具，避免某些多工具部位过度偏斜
      const uniqueParts = [...new Set(diffPart.map((x) => x.part))];
      const chosenPart = pick(uniqueParts);
      const toolsForPart = diffPart.filter((x) => x.part === chosenPart);
      return pick(toolsForPart);
    }
    // 只有一个可用部位时，尽量换不同工具
    const diffTool = prevToolName ? pairs.filter((x) => x.tool.name !== prevToolName) : pairs;
    return pick(diffTool.length ? diffTool : pairs);
  }

  function fmtMMSS(sec) {
    const total = Math.max(0, Math.ceil(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  /* ---------------- 配置与状态 ---------------- */
  let config = {
    victim: "",
    master: "",
    relation: "stranger",
    gameMode: "turns", // "turns" | "solo"
    soloTarget: "victim",
    durationSec: 60,   // 45 | 60 | 90
    micEnabled: false, // 默认关闭
    winReward: DEFAULT_REWARD,
  };

  const state = {
    active: false,
    sessionId: 0,
    phase: "setup", // "setup" | "prep" | "countdown" | "play" | "over"
    firstVictimIdx: 0, // 双人模式下第 1 轮谁被挠（0=玩家1, 1=玩家2）
    roundIdx: 0,
    rounds: [], // [{ victimRole, masterRole, victimName, masterName, posture, part, tool, laughs, elapsedSec }]

    running: false,
    modalPaused: false,

    baseSec: 60,
    remainingSec: 60,
    elapsedSec: 0,
    comboElapsedSec: 0,
    laughs: 0,
    hitCap: false,
    lastBreachAt: 0,
    lastAutoAddedSec: 0,

    // 倒计时 3-2-1 状态
    countdownToken: 0,

    // 本地麦克风（仅开关打开时使用）
    micConnected: false,
    audioCtx: null,
    mediaStream: null,
    analyser: null,
    timeData: null,
    calibrating: false,
    calibSamples: [],
    noiseFloorRms: 0.014,
    smoothDb: 16,
    overThresholdMs: 0,

    // 动画与定时提示
    rafId: 0,
    lastFrameTs: 0,
    bannerTimer: 0,
    toastTimer: 0,
    undoTimer: 0,
    breachVisualTimer: 0,
  };

  function getCurrentRound() {
    return state.rounds[state.roundIdx] || null;
  }

  function isEffectivelyPaused() {
    return state.modalPaused || Boolean(Biomech && Biomech.paused);
  }

  /* ---------------- 设置读取与持久化 ---------------- */
  function loadSettings() {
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
        soloTarget: "victim",
        durationSec: 60,
        winReward: DEFAULT_REWARD,
        hasRewardPref: false,
      });
      if (saved.gameMode === "turns" || saved.gameMode === "solo") config.gameMode = saved.gameMode;
      if (saved.soloTarget === "victim" || saved.soloTarget === "master") config.soloTarget = saved.soloTarget;
      const d = Number(saved.durationSec);
      if (d === 45 || d === 60 || d === 90) config.durationSec = d;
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
    // 麦克风开关每次打开设置页默认关闭（避免自动弹权限）
    config.micEnabled = state.micConnected;
    syncSetupUI();
    syncSoundButtons();
  }

  function saveShared() {
    config.victim = ($("#input-victim").value || "").trim();
    config.master = ($("#input-master").value || "").trim();
    if (ProfileStore) {
      ProfileStore.saveShared({
        victim: config.victim,
        master: config.master,
        relation: config.relation,
      });
    }
    syncDynamicSetupCopy();
  }

  function saveGameCfg() {
    config.winReward = ($("#input-win-reward").value || "").trim();
    if (ProfileStore) {
      ProfileStore.saveGame(SLUG, {
        gameMode: config.gameMode,
        soloTarget: config.soloTarget,
        durationSec: config.durationSec,
        winReward: config.winReward,
        hasRewardPref: true,
      });
    }
  }

  function syncDynamicSetupCopy() {
    const p1 = getPlayerName("victim");
    const p2 = getPlayerName("master");
    $("#solo-target-p1").textContent = p1;
    $("#solo-target-p2").textContent = p2;

    $("#rule-line-1").textContent = `被挠方要撑过 ${config.durationSec} 秒，被挠的时候不许笑出声。`;
    $("#rule-line-3").textContent =
      config.gameMode === "solo"
        ? "笑不超过 3 次就算被挠方赢。"
        : "两人轮流各来一轮，笑得少的人赢。";

    const relInfo = RELATION_META[config.relation] || RELATION_META.stranger;
    $("#relation-hint").textContent = relInfo.hint;
  }

  function syncSetupUI() {
    $("#input-victim").value = config.victim;
    $("#input-master").value = config.master;
    $("#input-win-reward").value = config.winReward;
    $("#input-mic-enabled").checked = !!config.micEnabled;

    $$("#relation-group .opt-card").forEach((btn) => {
      const on = btn.dataset.rel === config.relation;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#mode-group .opt-card").forEach((btn) => {
      const on = btn.dataset.mode === config.gameMode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    setShown($("#solo-target-block"), config.gameMode === "solo");
    $$("#solo-target-group .opt-card").forEach((btn) => {
      const on = btn.dataset.target === config.soloTarget;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#duration-options .opt-card").forEach((btn) => {
      const on = Number(btn.dataset.value) === Number(config.durationSec);
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    syncDynamicSetupCopy();
  }

  function syncSoundButtons() {
    const on = AudioFX.enabled !== false;
    ["#btn-sound-setup", "#btn-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", on ? "on" : "off");
    });
  }

  /* ---------------- 麦克风管理（仅在设置页主动打开开关时请求权限） ---------------- */
  async function enableMicrophoneOnToggle() {
    const noteEl = $("#mic-status-note");
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      config.micEnabled = false;
      $("#input-mic-enabled").checked = false;
      noteEl.textContent = "没拿到麦克风权限，用「笑了」按钮就好。";
      noteEl.hidden = false;
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
      });
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        stream.getTracks().forEach((t) => t.stop());
        throw new Error("NO_AC");
      }
      const audioCtx = new AC();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => {});
      }
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);

      state.audioCtx = audioCtx;
      state.mediaStream = stream;
      state.analyser = analyser;
      state.timeData = new Float32Array(analyser.fftSize);
      state.micConnected = true;
      config.micEnabled = true;

      noteEl.textContent = "麦克风已连好，开挠前的 3 秒倒计时会自动适应房间声音。";
      noteEl.hidden = false;
      return true;
    } catch (_err) {
      stopMicrophone();
      config.micEnabled = false;
      $("#input-mic-enabled").checked = false;
      noteEl.textContent = "没拿到麦克风权限，用「笑了」按钮就好。";
      noteEl.hidden = false;
      return false;
    }
  }

  function stopMicrophone() {
    if (state.mediaStream) {
      try {
        state.mediaStream.getTracks().forEach((t) => t.stop());
      } catch (_e) {}
      state.mediaStream = null;
    }
    if (state.audioCtx) {
      try {
        state.audioCtx.close();
      } catch (_e) {}
      state.audioCtx = null;
    }
    state.analyser = null;
    state.timeData = null;
    state.micConnected = false;
  }

  /* ---------------- 暂停控制（共享层 #safe-pause + 切后台自动暂停） ---------------- */
  function mountPauseControl() {
    if (Biomech && typeof Biomech.mountPauseButton === "function") {
      Biomech.mountPauseButton({
        onEnd: () => returnToSetup(),
        onPause: () => {
          state.lastFrameTs = 0;
        },
        onResume: () => {
          state.lastFrameTs = 0;
        },
        extraButtons: [
          { text: "重来这一轮", cls: "btn-outline", onClick: () => restartCurrentRound() },
        ],
        autoPauseOnHide: true,
      });
    }
  }

  function unmountPauseControl() {
    if (Biomech && typeof Biomech.unmountPauseButton === "function") {
      Biomech.unmountPauseButton();
    }
  }

  /* ---------------- 轮次准备页 (§4.1) ---------------- */
  function enterPrepPhase() {
    const round = getCurrentRound();
    if (!round) return;

    state.phase = "prep";
    state.running = false;
    state.modalPaused = false;
    state.countdownToken++;
    cancelAnimationFrame(state.rafId);

    round.posture = pickPosture("");
    const firstCombo = pickComboForPosture(round.posture, "", "");
    round.part = firstCombo.part;
    round.tool = firstCombo.tool;
    round.laughs = 0;
    round.elapsedSec = 0;

    updateRoundHeader();
    renderPrepCard();

    setShown($("#phase-prep"), true);
    setShown($("#phase-countdown"), false);
    setShown($("#phase-play"), false);
  }

  function updateRoundHeader() {
    const round = getCurrentRound();
    if (!round) return;
    const prefix = config.gameMode === "turns" ? `第 ${state.roundIdx + 1} 轮 · ` : "";
    $("#round-header-title").textContent = `${prefix}${round.victimName} 被挠`;
  }

  function renderPrepCard() {
    const round = getCurrentRound();
    if (!round) return;
    const prefix = config.gameMode === "turns" ? `第 ${state.roundIdx + 1} 轮：` : "";
    $("#prep-title").textContent = `${prefix}${round.victimName} 被挠，${round.masterName} 来挠`;
    $("#prep-posture-text").textContent = `${round.victimName} 请 ${round.posture}`;
    $("#prep-combo-text").textContent = `先挠 ${round.part}，用 ${round.tool.name}`;
  }

  /* ---------------- 3-2-1 倒计时（开麦时顺便自动校准底噪） ---------------- */
  async function runPreStartCountdown() {
    const round = getCurrentRound();
    if (!round) return;

    const myToken = ++state.countdownToken;
    state.phase = "countdown";
    setShown($("#phase-prep"), false);
    setShown($("#phase-play"), false);
    setShown($("#phase-countdown"), true);

    const numEl = $("#countdown-num");
    const subEl = $("#countdown-sub");

    state.calibrating = config.micEnabled && state.micConnected;
    state.calibSamples = [];
    subEl.textContent = state.calibrating ? "准备一下（顺便适应房间音量）" : `${round.victimName} 准备好了吗`;

    const steps = ["3", "2", "1", "开挠！"];
    for (let i = 0; i < steps.length; i++) {
      if (!state.active || state.countdownToken !== myToken) return;

      // 暂停时等待恢复
      while (isEffectivelyPaused()) {
        await new Promise((r) => setTimeout(r, 120));
        if (!state.active || state.countdownToken !== myToken) return;
      }

      numEl.textContent = steps[i];
      numEl.classList.toggle("is-go", i === 3);
      numEl.classList.remove("is-pop");
      void numEl.offsetWidth;
      numEl.classList.add("is-pop");
      if (i < 3) AudioFX.tick();
      else {
        AudioFX.ding();
        burstOnEl(numEl, ["#193cd6", "#c8e832", "#f24c3d", "#15161c"]);
      }

      const dur = i < 3 ? 750 : 420;
      const tStart = performance.now();
      while (performance.now() - tStart < dur) {
        if (!state.active || state.countdownToken !== myToken) return;
        if (state.calibrating && state.analyser && state.timeData && !isEffectivelyPaused()) {
          state.analyser.getFloatTimeDomainData(state.timeData);
          let sumSq = 0;
          for (let k = 0; k < state.timeData.length; k++) {
            const v = state.timeData[k];
            sumSq += v * v;
          }
          state.calibSamples.push(Math.sqrt(sumSq / state.timeData.length));
        }
        await new Promise((r) => setTimeout(r, 60));
      }
    }

    if (state.calibrating) {
      state.calibrating = false;
      if (state.calibSamples.length) {
        const sorted = state.calibSamples.slice().sort((a, b) => a - b);
        const p75 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.75))];
        state.noiseFloorRms = Math.max(0.003, Math.min(0.18, p75 * 1.25));
      }
    }

    if (!state.active || state.countdownToken !== myToken) return;
    beginPlayPhase();
  }

  /* ---------------- 正式计时阶段 (§4.3 - §4.5) ---------------- */
  function beginPlayPhase() {
    const round = getCurrentRound();
    if (!round) return;

    state.phase = "play";
    state.running = true;
    state.modalPaused = false;
    state.baseSec = config.durationSec;
    state.remainingSec = config.durationSec;
    state.elapsedSec = 0;
    state.comboElapsedSec = 0;
    state.laughs = 0;
    state.hitCap = false;
    state.lastBreachAt = 0;
    state.overThresholdMs = 0;
    state.lastFrameTs = 0;

    setShown($("#phase-prep"), false);
    setShown($("#phase-countdown"), false);
    setShown($("#phase-play"), true);

    setShown($("#switch-banner"), false);
    setShown($("#laugh-toast"), false);
    setShown($("#mic-undo-bar"), false);
    setShown($("#mic-meter-wrap"), Boolean(config.micEnabled && state.micConnected));

    const chronoCard = $("#master-chrono-card");
    if (chronoCard) {
      clearTimeout(state.breachVisualTimer);
      chronoCard.classList.remove("is-breach", "is-urgent", "has-laughs");
    }

    renderPlayTarget();
    renderPlayClock();
    renderMicWave(false);

    cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(playLoop);
  }

  function renderPlayTarget() {
    const round = getCurrentRound();
    if (!round) return;
    $("#cur-part").textContent = round.part;
    $("#cur-tool").textContent = `用 ${round.tool.name}`;
    $("#cur-posture").textContent = `姿势：${round.posture}`;
    const leftRot = Math.max(1, Math.ceil(ROTATE_INTERVAL_SEC - state.comboElapsedSec));
    $("#rotate-countdown").textContent = `${leftRot} 秒后换`;

    const chronoCard = $("#master-chrono-card");
    if (chronoCard) {
      chronoCard.classList.toggle("is-urgent", state.remainingSec > 0 && state.remainingSec <= 10);
      chronoCard.classList.toggle("has-laughs", state.laughs > 0);
    }
    const rotFill = $("#rotate-hud-fill");
    if (rotFill) {
      const rotRatio = Math.max(0, Math.min(1, (ROTATE_INTERVAL_SEC - state.comboElapsedSec) / ROTATE_INTERVAL_SEC));
      rotFill.style.width = `${(rotRatio * 100).toFixed(1)}%`;
      rotFill.classList.toggle("is-soon", ROTATE_INTERVAL_SEC - state.comboElapsedSec <= 5);
    }
  }

  function renderPlayClock() {
    $("#mc-digits").textContent = fmtMMSS(state.remainingSec);
    $("#laugh-count-text").textContent = `笑了 ${state.laughs} 次`;

    const arc = $("#mc-arc");
    if (arc) {
      arc.style.strokeDasharray = MC_CIRC.toFixed(2);
      const totalWindow = Math.max(1, state.elapsedSec + state.remainingSec);
      const ratio = Math.max(0, Math.min(1, state.remainingSec / totalWindow));
      arc.style.strokeDashoffset = (MC_CIRC * (1 - ratio)).toFixed(2);
    }

    const leftRot = Math.max(1, Math.ceil(ROTATE_INTERVAL_SEC - state.comboElapsedSec));
    $("#rotate-countdown").textContent = `${leftRot} 秒后换`;

    const chronoCard = $("#master-chrono-card");
    if (chronoCard) {
      chronoCard.classList.toggle("is-urgent", state.remainingSec > 0 && state.remainingSec <= 10);
      chronoCard.classList.toggle("has-laughs", state.laughs > 0);
    }
    const rotFill = $("#rotate-hud-fill");
    if (rotFill) {
      const rotRatio = Math.max(0, Math.min(1, (ROTATE_INTERVAL_SEC - state.comboElapsedSec) / ROTATE_INTERVAL_SEC));
      rotFill.style.width = `${(rotRatio * 100).toFixed(1)}%`;
      rotFill.classList.toggle("is-soon", ROTATE_INTERVAL_SEC - state.comboElapsedSec <= 5);
    }
  }

  function rotateCombo(showBanner = true) {
    const round = getCurrentRound();
    if (!round) return;
    const next = pickComboForPosture(round.posture, round.part, round.tool ? round.tool.name : "");
    round.part = next.part;
    round.tool = next.tool;
    state.comboElapsedSec = 0;
    renderPlayTarget();

    const targetCard = $(".laugh-target-card");
    if (targetCard) {
      targetCard.classList.remove("is-swapped");
      void targetCard.offsetWidth;
      targetCard.classList.add("is-swapped");
    }
    burstOnEl(targetCard, ["#193cd6", "#c8e832", "#15161c"]);

    if (showBanner) {
      AudioFX.ding();
      haptic(20);
      const banner = $("#switch-banner");
      banner.textContent = `换！→ ${round.part} · ${round.tool.name}`;
      setShown(banner, true);
      clearTimeout(state.bannerTimer);
      state.bannerTimer = setTimeout(() => {
        setShown(banner, false);
      }, 2000);
    }
  }

  function recordLaugh(source = "manual") {
    if (!state.active || state.phase !== "play" || !state.running || isEffectivelyPaused()) return;
    const now = performance.now();
    if (now - state.lastBreachAt < BREACH_COOLDOWN_MS) return;
    state.lastBreachAt = now;

    const round = getCurrentRound();
    if (!round) return;

    // 计算剩余可加整秒数（整轮总时长严格不超过 180 秒，杜绝浮点残留）
    const scheduledTotal = state.elapsedSec + state.remainingSec;
    const maxAdd = Math.max(0, Math.floor(MAX_TOTAL_SEC - scheduledTotal + 1e-6));
    const added = Math.min(PENALTY_SEC, maxAdd);
    if (added < PENALTY_SEC) {
      state.hitCap = true;
    }

    state.remainingSec += added;
    state.laughs++;
    round.laughs = state.laughs;

    if (typeof AudioFX.alarmBeep === "function") AudioFX.alarmBeep();
    else AudioFX.danger();
    haptic([40, 30, 60]);

    // 计时区轻微抖动 + TKFX 玫瑰爆裂与闪屏
    const card = $("#phase-play");
    card.classList.remove("panel-shake");
    void card.offsetWidth;
    card.classList.add("panel-shake");

    const k = fx();
    if (k) {
      k.flash("rgba(242, 76, 61, 0.24)", 420);
      k.shake(card, 7);
    }
    burstOnEl(source === "manual" ? $("#btn-manual-breach") : $("#master-chrono-card"), ["#f24c3d", "#d63a2c", "#15161c", "#c8e832"]);

    const chronoCard = $("#master-chrono-card");
    if (chronoCard) {
      chronoCard.classList.add("is-breach");
      clearTimeout(state.breachVisualTimer);
      state.breachVisualTimer = setTimeout(() => chronoCard.classList.remove("is-breach"), 1500);
    }

    const toast = $("#laugh-toast");
    toast.textContent =
      added > 0
        ? `${round.victimName} 笑了！+${added} 秒（第 ${state.laughs} 次）`
        : `${round.victimName} 笑了！（第 ${state.laughs} 次，已到 3 分钟上限）`;
    setShown(toast, true);
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      setShown(toast, false);
    }, 2000);

    if (source === "mic") {
      state.lastAutoAddedSec = added;
      const undo = $("#mic-undo-bar");
      setShown(undo, true);
      clearTimeout(state.undoTimer);
      state.undoTimer = setTimeout(() => {
        setShown(undo, false);
      }, 3000);
    } else {
      setShown($("#mic-undo-bar"), false);
    }

    renderPlayClock();
  }

  function undoLastMicLaugh() {
    const round = getCurrentRound();
    if (!round || state.laughs <= 0) return;
    state.laughs--;
    round.laughs = state.laughs;
    state.remainingSec = Math.max(1, state.remainingSec - state.lastAutoAddedSec);
    state.lastAutoAddedSec = 0;
    setShown($("#mic-undo-bar"), false);
    setShown($("#laugh-toast"), false);
    AudioFX.tick();
    renderPlayClock();
  }

  function renderMicWave(isHot) {
    const cv = $("#mic-wave-canvas");
    if (!cv || !cv.getContext) return;
    const rect = cv.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (cv.width !== tw || cv.height !== th) {
      cv.width = tw;
      cv.height = th;
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle carbon-ink center rule
    const mid = h / 2;
    ctx.save();
    ctx.strokeStyle = "rgba(21, 22, 28, 0.22)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(0, mid);
    ctx.lineTo(w, mid);
    ctx.stroke();
    ctx.restore();

    const buf = state.timeData;
    if (!buf || !buf.length) return;
    ctx.strokeStyle = isHot ? "#f24c3d" : "#193cd6";
    ctx.lineWidth = isHot ? 2.2 : 1.8;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    const step = Math.max(1, Math.floor(buf.length / Math.max(48, Math.floor(w / 2))));
    const gain = Math.max(1.8, Math.min(5.5, 0.16 / Math.max(0.012, state.noiseFloorRms)));
    let started = false;
    for (let i = 0; i < buf.length; i += step) {
      const x = (i / (buf.length - 1)) * w;
      const amp = Math.max(-1, Math.min(1, buf[i] * gain));
      const y = Math.max(2, Math.min(h - 2, mid + amp * (mid - 2.5)));
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  function sampleMic(dtSec) {
    if (!config.micEnabled || !state.micConnected || !state.analyser || !state.timeData) return;
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
    state.analyser.getFloatTimeDomainData(state.timeData);
    let sumSq = 0;
    for (let i = 0; i < state.timeData.length; i++) {
      const v = state.timeData[i];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / state.timeData.length);
    const ratio = Math.max(1, rms / Math.max(0.0025, state.noiseFloorRms));
    const targetDb = Math.min(96, Math.max(14, 18 + 24 * Math.log10(ratio) * 1.05));
    state.smoothDb += (targetDb - state.smoothDb) * (targetDb > state.smoothDb ? 0.36 : 0.16);
    const isHot = state.smoothDb >= MIC_THRESHOLD_DB;

    const fill = $("#mic-meter-fill");
    if (fill) {
      const pct = Math.max(0, Math.min(100, ((state.smoothDb - 14) / 76) * 100));
      fill.style.width = `${pct.toFixed(1)}%`;
      fill.classList.toggle("is-hot", isHot);
    }
    renderMicWave(isHot);

    if (isHot) {
      state.overThresholdMs += dtSec * 1000;
      if (state.overThresholdMs >= MIC_SUSTAIN_MS) {
        state.overThresholdMs = 0;
        recordLaugh("mic");
      }
    } else {
      state.overThresholdMs = 0;
    }
  }

  function playLoop(ts) {
    if (!state.active || state.phase !== "play") return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dtSec = Math.min(0.1, Math.max(0.001, (ts - state.lastFrameTs) / 1000));
    state.lastFrameTs = ts;

    if (!isEffectivelyPaused() && state.running) {
      sampleMic(dtSec);

      const prevCeil = Math.ceil(state.remainingSec);
      state.remainingSec = Math.max(0, state.remainingSec - dtSec);
      state.elapsedSec = Math.min(MAX_TOTAL_SEC, state.elapsedSec + dtSec);
      state.comboElapsedSec += dtSec;

      const nextCeil = Math.ceil(state.remainingSec);
      if (nextCeil !== prevCeil && nextCeil <= 5 && nextCeil > 0) {
        AudioFX.tick();
      }

      if (state.remainingSec <= 0 || state.elapsedSec >= MAX_TOTAL_SEC) {
        const hitCap = Boolean(state.hitCap || (state.elapsedSec >= MAX_TOTAL_SEC && state.remainingSec > 0.05));
        state.remainingSec = 0;
        renderPlayClock();
        finishCurrentRound(hitCap);
        return;
      }

      if (state.comboElapsedSec >= ROTATE_INTERVAL_SEC) {
        const overflow = state.comboElapsedSec - ROTATE_INTERVAL_SEC;
        rotateCombo(true);
        state.comboElapsedSec = Math.min(ROTATE_INTERVAL_SEC - 1, overflow);
      }

      renderPlayClock();
    }

    state.rafId = requestAnimationFrame(playLoop);
  }

  /* ---------------- 一轮结束与终局结算 (§4.5 - §4.6) ---------------- */
  async function finishCurrentRound(hitCap = false) {
    const sid = state.sessionId;
    state.running = false;
    state.modalPaused = true;
    cancelAnimationFrame(state.rafId);

    const round = getCurrentRound();
    if (!round) return;
    round.laughs = state.laughs;
    round.elapsedSec = Math.min(MAX_TOTAL_SEC, Math.round(state.elapsedSec));

    AudioFX.success();
    const k = fx();
    if (k) k.flash("rgba(25, 60, 214, 0.16)", 480);
    burstOnEl($("#master-chrono-card"), ["#193cd6", "#c8e832", "#f24c3d", "#15161c"]);
    const isDuelRound1 = config.gameMode === "turns" && state.roundIdx === 0;
    const nextRound = isDuelRound1 ? state.rounds[1] : null;
    const capNote = hitCap ? "<br>已经挠满 3 分钟了，这轮到此为止。" : "";

    const choice = await Biomech.showModal(
      Biomech.cardHTML({
        icon: "reward",
        tag: "这一轮结束",
        tagCls: "tag-reward",
        title: `${round.victimName} 撑过来了！`,
        desc: `<b>${esc(round.victimName)}</b> 撑过来了！笑了 <b>${round.laughs}</b> 次，一共挨了 <b>${fmtMMSS(round.elapsedSec)}</b>。${capNote}`,
      }),
      [{ text: esc(isDuelRound1 ? `换人：${nextRound.victimName} 被挠` : "看结果"), cls: "btn-gold btn-primary", value: "next" }]
    );

    if (!state.active || state.sessionId !== sid || choice === null) return;

    if (isDuelRound1) {
      state.roundIdx = 1;
      enterPrepPhase();
    } else {
      await showSettlement(sid);
    }
  }

  async function showSettlement(sid) {
    state.phase = "over";
    AudioFX.fanfare();
    if (Biomech && typeof Biomech.launchConfetti === "function") {
      Biomech.launchConfetti();
    }
    const k = fx();
    if (k) {
      k.burst(window.innerWidth * 0.32, window.innerHeight * 0.36, ["#193cd6", "#c8e832", "#15161c"]);
      k.burst(window.innerWidth * 0.68, window.innerHeight * 0.36, ["#f24c3d", "#193cd6", "#c8e832"]);
    }

    let title = "";
    let desc = "";
    let scoreboardHtml = "";
    let hasWinner = true;

    if (config.gameMode === "solo") {
      const r0 = state.rounds[0];
      const victimWin = r0.laughs <= 3;
      if (victimWin) {
        title = `${r0.victimName} 赢了！`;
        desc = `<b>${esc(r0.victimName)}</b> 只笑了 <b>${r0.laughs}</b> 次（一共撑了 ${fmtMMSS(r0.elapsedSec)}）。`;
      } else {
        title = `${r0.masterName} 赢了！`;
        desc = `<b>${esc(r0.victimName)}</b> 笑了 <b>${r0.laughs}</b> 次（超过 3 次）。`;
      }
      scoreboardHtml =
        `<div class="laugh-scoreboard" aria-label="本轮成绩">` +
          `<div class="score-col${victimWin ? " is-winner" : ""}">` +
            (victimWin ? `<span class="score-badge">达标</span>` : "") +
            `<span class="score-player">${esc(r0.victimName)} 笑声</span>` +
            `<div class="score-laughs">${r0.laughs}<small>/ 3 次</small></div>` +
            `<span class="score-meta">不超过 3 次即胜</span>` +
          `</div>` +
          `<div class="score-col">` +
            `<span class="score-player">本轮总时长</span>` +
            `<div class="score-laughs">${fmtMMSS(r0.elapsedSec)}</div>` +
            `<span class="score-meta">目标 ${fmtMMSS(config.durationSec)}</span>` +
          `</div>` +
        `</div>`;
    } else {
      const r0 = state.rounds[0];
      const r1 = state.rounds[1];
      const p1Name = getPlayerName("victim");
      const p2Name = getPlayerName("master");
      const rP1 = r0.victimRole === "victim" ? r0 : r1;
      const rP2 = r0.victimRole === "master" ? r0 : r1;
      const p1Win = rP1.laughs < rP2.laughs;
      const p2Win = rP2.laughs < rP1.laughs;

      const scoreLine = `${esc(p1Name)} 笑了 ${rP1.laughs} 次 · ${esc(p2Name)} 笑了 ${rP2.laughs} 次`;
      if (p1Win) {
        title = `${p1Name} 赢了！`;
        desc = scoreLine;
      } else if (p2Win) {
        title = `${p2Name} 赢了！`;
        desc = scoreLine;
      } else {
        hasWinner = false;
        title = "平局！";
        desc = `${scoreLine}<br>平局！都太能忍了。`;
      }
      scoreboardHtml =
        `<div class="laugh-scoreboard" aria-label="双方成绩对比">` +
          `<div class="score-col${p1Win ? " is-winner" : ""}">` +
            (p1Win ? `<span class="score-badge">胜出</span>` : "") +
            `<span class="score-player">${esc(p1Name)}</span>` +
            `<div class="score-laughs">${rP1.laughs}<small>次笑</small></div>` +
            `<span class="score-meta">共撑 ${fmtMMSS(rP1.elapsedSec)}</span>` +
          `</div>` +
          `<div class="score-col${p2Win ? " is-winner" : ""}">` +
            (p2Win ? `<span class="score-badge">胜出</span>` : "") +
            `<span class="score-player">${esc(p2Name)}</span>` +
            `<div class="score-laughs">${rP2.laughs}<small>次笑</small></div>` +
            `<span class="score-meta">共撑 ${fmtMMSS(rP2.elapsedSec)}</span>` +
          `</div>` +
        `</div>`;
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
        scoreboardHtml +
        rewardHtml +
        `</div>`,
      [
        { text: "再来一局", cls: "btn-gold btn-primary", value: "replay" },
        { text: "回大厅", cls: "btn-outline", value: "lobby" },
      ]
    );

    if (state.sessionId !== sid) return;
    if (choice === "lobby") {
      stopMicrophone();
      window.location.href = "../../index.html";
    } else if (choice === "replay") {
      if (config.gameMode === "turns") {
        // 下一局由上一局第 2 位先被挠
        state.firstVictimIdx = 1 - state.firstVictimIdx;
      }
      startGame(false);
    }
  }

  /* ---------------- 开始 / 重来这一轮 / 返回设置 ---------------- */
  function startGame(resetFirstVictim = true) {
    saveShared();
    saveGameCfg();
    if (ProfileStore) ProfileStore.markPlayed(SLUG);
    AudioFX.ensure();

    if (resetFirstVictim) state.firstVictimIdx = 0;

    state.sessionId++;
    state.active = true;
    state.roundIdx = 0;
    state.modalPaused = false;

    if (config.gameMode === "solo") {
      const victimRole = config.soloTarget === "master" ? "master" : "victim";
      const masterRole = victimRole === "victim" ? "master" : "victim";
      state.rounds = [
        {
          victimRole,
          masterRole,
          victimName: getPlayerName(victimRole),
          masterName: getPlayerName(masterRole),
          posture: "平躺",
          part: "腰侧",
          tool: { name: "羽毛", cruelty: 1 },
          laughs: 0,
          elapsedSec: 0,
        },
      ];
    } else {
      const firstV = state.firstVictimIdx === 0 ? "victim" : "master";
      const secondV = firstV === "victim" ? "master" : "victim";
      state.rounds = [
        {
          victimRole: firstV,
          masterRole: secondV,
          victimName: getPlayerName(firstV),
          masterName: getPlayerName(secondV),
          posture: "平躺",
          part: "腰侧",
          tool: { name: "羽毛", cruelty: 1 },
          laughs: 0,
          elapsedSec: 0,
        },
        {
          victimRole: secondV,
          masterRole: firstV,
          victimName: getPlayerName(secondV),
          masterName: getPlayerName(firstV),
          posture: "平躺",
          part: "腰侧",
          tool: { name: "羽毛", cruelty: 1 },
          laughs: 0,
          elapsedSec: 0,
        },
      ];
    }

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    mountPauseControl();
    enterPrepPhase();
  }

  function restartCurrentRound() {
    state.sessionId++;
    if (Biomech && typeof Biomech.closeModal === "function") Biomech.closeModal();
    if (!state.active) return;
    enterPrepPhase();
  }

  function returnToSetup() {
    state.sessionId++;
    state.active = false;
    state.phase = "setup";
    state.running = false;
    state.countdownToken++;
    cancelAnimationFrame(state.rafId);
    if (Biomech && typeof Biomech.closeModal === "function") Biomech.closeModal();
    unmountPauseControl();
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadSettings();
  }

  /* ---------------- 事件绑定 ---------------- */
  function init() {
    if (Biomech && typeof Biomech.initAmbientCanvas === "function") {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }

    loadSettings();

    const onToggleSound = () => {
      const enabled = AudioFX.toggle ? AudioFX.toggle() : (AudioFX.enabled = !AudioFX.enabled);
      if (ProfileStore) ProfileStore.saveShared({ soundEnabled: enabled });
      syncSoundButtons();
      if (enabled) AudioFX.ding();
    };
    $("#btn-sound-setup").addEventListener("click", onToggleSound);
    $("#btn-sound").addEventListener("click", onToggleSound);

    $("#input-victim").addEventListener("input", saveShared);
    $("#input-master").addEventListener("input", saveShared);
    $("#input-win-reward").addEventListener("input", saveGameCfg);

    $$("#relation-group .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.relation = btn.dataset.rel;
        AudioFX.tick();
        saveShared();
        syncSetupUI();
      });
    });

    $$("#mode-group .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.gameMode = btn.dataset.mode;
        AudioFX.tick();
        syncSetupUI();
        saveGameCfg();
      });
    });

    $$("#solo-target-group .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.soloTarget = btn.dataset.target;
        AudioFX.tick();
        syncSetupUI();
        saveGameCfg();
      });
    });

    $$("#duration-options .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.durationSec = Number(btn.dataset.value);
        AudioFX.tick();
        syncSetupUI();
        saveGameCfg();
      });
    });

    $("#input-mic-enabled").addEventListener("change", async (e) => {
      const wantOn = !!e.target.checked;
      const noteEl = $("#mic-status-note");
      if (wantOn) {
        await enableMicrophoneOnToggle();
      } else {
        stopMicrophone();
        config.micEnabled = false;
        noteEl.hidden = true;
      }
    });

    $("#btn-start").addEventListener("click", () => startGame(true));

    // 准备页
    $("#btn-reroll-posture").addEventListener("click", () => {
      const round = getCurrentRound();
      if (!round) return;
      AudioFX.tick();
      round.posture = pickPosture(round.posture);
      const combo = pickComboForPosture(round.posture, "", "");
      round.part = combo.part;
      round.tool = combo.tool;
      renderPrepCard();
      const box = $(".prep-info-box");
      if (box) { box.classList.remove("is-swapped"); void box.offsetWidth; box.classList.add("is-swapped"); }
    });

    $("#btn-reroll-first-combo").addEventListener("click", () => {
      const round = getCurrentRound();
      if (!round) return;
      AudioFX.tick();
      const combo = pickComboForPosture(round.posture, round.part, round.tool ? round.tool.name : "");
      round.part = combo.part;
      round.tool = combo.tool;
      renderPrepCard();
      const box = $(".prep-info-box");
      if (box) { box.classList.remove("is-swapped"); void box.offsetWidth; box.classList.add("is-swapped"); }
    });

    $("#btn-prep-start").addEventListener("click", () => {
      AudioFX.ensure();
      runPreStartCountdown();
    });

    // 进行中
    $("#btn-swap-combo").addEventListener("click", () => {
      AudioFX.wheelTick();
      rotateCombo(false);
    });

    $("#btn-manual-breach").addEventListener("click", () => {
      AudioFX.ensure();
      recordLaugh("manual");
    });

    $("#mic-undo-bar").addEventListener("click", undoLastMicLaugh);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
