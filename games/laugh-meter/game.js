"use strict";

/* ==========================================================================
 *  金羽秘境 · VIII — 《寂静审判 · 憋笑声控处刑室》 (games/laugh-meter/game.js)
 *  实时 Web Audio 频谱地震仪 · 微喘冰封读秒 · 破音倒退加码 · 25秒冷场无能反噬
 * ========================================================================== */
(function () {
  const SLUG = "laugh-meter";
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
    toggle() { this.enabled = !this.enabled; return this.enabled; },
  };
  const ProfileStore = LP.ProfileStore || {
    loadShared: () => ({
      victim: "宝贝",
      master: "主人",
      tools: [
        { name: "手指", cruelty: 1 },
        { name: "羽毛", cruelty: 1 },
        { name: "毛刷", cruelty: 2 },
        { name: "气垫梳", cruelty: 3 },
        { name: "撸猫手套", cruelty: 3 },
        { name: "电动牙刷", cruelty: 3 },
      ],
      postures: ["平躺", "跪坐", "足枷", "大字束缚", "抱头仰躺", "坐姿悬脚"],
      interrogations: ["坦白说：全身上下你最怕被挠的死穴是哪里？"],
      blockedParts: [],
      massager: true,
      spank: false,
      ultimate: "由司刑官指定任意姿势与器具执行 3 分钟终极惩罚。",
    }),
    saveShared() {},
    loadGame: (_s, d) => ({ ...d }),
    saveGame() {},
    markPlayed() {},
  };
  const Biomech = LP.Biomech || {};

  const esc = Biomech.esc || ((s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    )
  );
  const pick = Biomech.pick || ((arr) => arr[Math.floor(Math.random() * arr.length)]);

  /* ---------------- 灵敏度配置表（dB 映射在 0~100 标尺） ---------------- */
  const SENS_PRESETS = {
    lenient: {
      label: "宽容·仅抓大笑",
      amberDb: 48,
      crimsonDb: 68,
      gainBoost: 0.88,
    },
    standard: {
      label: "标准·抓笑声与惊叫",
      amberDb: 40,
      crimsonDb: 58,
      gainBoost: 1.05,
    },
    strict: {
      label: "严苛·连急促喘气都抓",
      amberDb: 31,
      crimsonDb: 48,
      gainBoost: 1.26,
    },
  };

  const DURATION_LABELS = {
    90: "90秒速战 (01:30)",
    180: "180秒标准 (03:00)",
    300: "300秒炼狱 (05:00)",
  };

  const DEFAULT_GAME_CFG = {
    durationSec: 180,
    sensitivity: "standard",
    penaltySec: 15,
    backfireEnabled: true,
    winReward: "忍笑通关：对方请客大餐一顿",
  };

  /* ---------------- 状态管理 ---------------- */
  let shared = ProfileStore.loadShared();
  let cfg = ProfileStore.loadGame(SLUG, DEFAULT_GAME_CFG);

  const trial = {
    activeScreen: "setup",
    running: false,
    over: false,
    modalPaused: false,

    totalSec: 180,
    remainingSec: 180,
    penaltySec: 15,

    // 当前三元兼容处方
    prescription: {
      posture: "平躺",
      part: "腰侧",
      tool: { name: "羽毛", cruelty: 1 },
    },

    // 音频采样状态
    micConnected: false,
    micDenied: false,
    audioCtx: null,
    mediaStream: null,
    analyser: null,
    timeData: null,
    freqData: null,

    calibrating: false,
    calibSamples: [],
    noiseFloorRms: 0.012,
    calibrated: false,

    rawDb: 16,
    smoothDb: 16,
    needleDb: 16,
    manualSpikeDb: 0,
    manualAmberHeld: false,
    exemptHeld: false,

    zone: "green", // "green" | "amber" | "crimson" | "exempt"
    lastBreachAt: 0,
    crimsonHoldMs: 0,

    // 25秒冷场无能反噬
    coldStreakSec: 0,
    backfireCount: 0,

    // 统计数据
    peakDb: 18,
    breachCount: 0,
    currentPokerSec: 0,
    longestPokerSec: 0,

    // 地震仪历史轨迹
    envelopeHistory: new Array(160).fill(0.14),
    wavePhase: 0,
    rafId: 0,
    lastFrameTs: 0,
  };

  /* ---------------- 音效按钮同步 ---------------- */
  function syncSoundButtons() {
    const on = AudioFX.enabled !== false;
    ["#btn-sound-setup", "#btn-sound"].forEach((sel) => {
      const btn = $(sel);
      if (btn) btn.setAttribute("data-sound", on ? "on" : "off");
    });
  }

  function handleSoundToggle() {
    if (typeof AudioFX.toggle === "function") {
      AudioFX.toggle();
    } else {
      AudioFX.enabled = !AudioFX.enabled;
    }
    if (AudioFX.enabled) AudioFX.tick();
    syncSoundButtons();
  }

  /* ---------------- 三元人体工学防冲突快速抽取 ---------------- */
  function drawInstantCompatibleCombo(avoidPosture) {
    shared = ProfileStore.loadShared();
    const postures = (shared.postures && shared.postures.length)
      ? shared.postures
      : (Biomech.DEFAULT_POSTURES || ["平躺", "跪坐", "足枷", "大字束缚"]);
    const eligiblePostures = typeof Biomech.filterCompatiblePostures === "function"
      ? Biomech.filterCompatiblePostures({})
      : postures;
    const poolP = eligiblePostures.length > 1 && avoidPosture
      ? eligiblePostures.filter((p) => p !== avoidPosture)
      : (eligiblePostures.length ? eligiblePostures : postures);
    const posture = pick(poolP);

    const prof = typeof Biomech.getPostureProfile === "function"
      ? Biomech.getPostureProfile(posture)
      : { parts: ["腋窝", "脚心", "腰侧", "肚子"], feet: true };

    const baseTools = (shared.tools && shared.tools.length)
      ? shared.tools.slice()
      : [{ name: "羽毛", cruelty: 1 }, { name: "手指", cruelty: 1 }, { name: "毛刷", cruelty: 2 }];
    if (shared.massager && prof.feet && Biomech.MASSAGER_TOOL) {
      baseTools.push({ ...Biomech.MASSAGER_TOOL });
    }
    if (shared.spank && prof.feet && Biomech.SPANK_TOOL) {
      baseTools.push({ ...Biomech.SPANK_TOOL });
    }

    let compatTools = baseTools.filter((t) => {
      if ((t.spank || t.massager) && !prof.feet) return false;
      const allowed = typeof Biomech.getToolAllowedParts === "function"
        ? Biomech.getToolAllowedParts(t)
        : prof.parts;
      return prof.parts.some((p) => allowed.includes(p));
    });
    if (!compatTools.length) compatTools = baseTools;

    const tool = pick(compatTools);
    const allowedParts = typeof Biomech.getToolAllowedParts === "function"
      ? Biomech.getToolAllowedParts(tool)
      : prof.parts;
    const validParts = prof.parts.filter((p) => allowedParts.includes(p));
    const part = (tool.spank || tool.massager)
      ? "脚心"
      : (validParts.length ? pick(validParts) : pick(prof.parts));

    return { posture, part, tool };
  }

  function formatToolLabel(tool) {
    if (!tool) return "羽毛";
    const cMap = Biomech.CRUELTY_NAME || { 1: "温和", 2: "残忍", 3: "极刑" };
    const lvl = cMap[tool.cruelty] || "";
    return lvl ? `${tool.name} · ${lvl}` : tool.name;
  }

  function renderPrescriptionUI(noteText) {
    const rx = trial.prescription;
    $("#rx-posture").textContent = rx.posture || "自由姿态";
    $("#rx-part").textContent = rx.part || "腰侧";
    $("#rx-tool").textContent = formatToolLabel(rx.tool);
    if (noteText) {
      $("#rx-note").textContent = noteText;
    }
  }

  /* ---------------- 设置页交互与摘要同步 ---------------- */
  function loadSetupForm() {
    shared = ProfileStore.loadShared();
    cfg = ProfileStore.loadGame(SLUG, DEFAULT_GAME_CFG);

    $("#input-victim").value = shared.victim || "宝贝";
    $("#input-master").value = shared.master || "主人";
    $("#select-penalty").value = String(cfg.penaltySec || 15);
    $("#input-backfire").checked = cfg.backfireEnabled !== false;
    $("#input-win-reward").value = cfg.winReward || DEFAULT_GAME_CFG.winReward;

    setActiveOptionCard("#duration-options", String(cfg.durationSec || 180));
    setActiveOptionCard("#sens-options", cfg.sensitivity || "standard");
    updateSetupSummary();
  }

  function setActiveOptionCard(groupSel, val) {
    $$(`${groupSel} .opt-card`).forEach((btn) => {
      const match = btn.dataset.value === String(val);
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-checked", match ? "true" : "false");
    });
  }

  function getActiveOptionValue(groupSel, fallback) {
    const active = $(`${groupSel} .opt-card.active`);
    return active ? active.dataset.value : fallback;
  }

  function persistSetup() {
    const victim = ($("#input-victim").value || "").trim() || "宝贝";
    const master = ($("#input-master").value || "").trim() || "主人";
    const durationSec = Number(getActiveOptionValue("#duration-options", "180")) || 180;
    const sensitivity = getActiveOptionValue("#sens-options", "standard");
    const penaltySec = Number($("#select-penalty").value) || 15;
    const backfireEnabled = !!$("#input-backfire").checked;
    const winReward = ($("#input-win-reward").value || "").trim() || DEFAULT_GAME_CFG.winReward;

    shared = ProfileStore.loadShared();
    ProfileStore.saveShared({ victim, master });
    shared.victim = victim;
    shared.master = master;

    cfg = { durationSec, sensitivity, penaltySec, backfireEnabled, winReward };
    ProfileStore.saveGame(SLUG, cfg);
    updateSetupSummary();
  }

  function updateSetupSummary() {
    const victim = ($("#input-victim").value || "").trim() || "宝贝";
    const master = ($("#input-master").value || "").trim() || "主人";
    const durationSec = Number(getActiveOptionValue("#duration-options", "180")) || 180;
    const sensitivity = getActiveOptionValue("#sens-options", "standard");
    const penaltySec = Number($("#select-penalty").value) || 15;
    const backfireEnabled = !!$("#input-backfire").checked;
    const s = ProfileStore.loadShared();

    $("#sum-victim").textContent = victim;
    $("#sum-master").textContent = master;
    $("#sum-duration").textContent = DURATION_LABELS[durationSec] || `${durationSec}秒`;
    $("#sum-sens").textContent = (SENS_PRESETS[sensitivity] || SENS_PRESETS.standard).label;
    $("#sum-penalty").textContent = `破功每次倒退 +${penaltySec}秒`;
    $("#sum-backfire").textContent = backfireEnabled ? "已开启 · 25秒反噬" : "已关闭";
    const toolCount = (s.tools ? s.tools.length : 6) + (s.massager ? 1 : 0) + (s.spank ? 1 : 0);
    const posCount = s.postures ? s.postures.length : 26;
    $("#sum-arsenal").textContent = `器具 ${toolCount} 件 · 姿态 ${posCount} 种`;
  }

  /* ---------------- 日志记录 ---------------- */
  function addTrialLog(text, kind = "") {
    const wrap = $("#trial-log");
    if (!wrap) return;
    const now = new Date();
    const ts = `${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
    const el = document.createElement("div");
    el.className = `trial-log-item${kind ? " " + kind : ""}`;
    el.innerHTML = `<span style="opacity:.58;margin-right:6px">[${ts}]</span>${text}`;
    wrap.prepend(el);
    while (wrap.children.length > 40) {
      wrap.removeChild(wrap.lastChild);
    }
  }

  /* ---------------- 本地 Web Audio 麦克风引擎（带优雅超时与零报错降级） ---------------- */
  async function connectMicrophone({ userInitiated = false } = {}) {
    if (trial.micConnected && trial.analyser) return true;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      activateManualFallback("当前浏览器环境未提供麦克风接口，已启用免麦手动抓笑模式");
      return false;
    }

    $("#mic-mode-badge").textContent = "正在请求本地拾音…";

    try {
      // 使用超时竞速，防止无头浏览器或未响应权限框无限挂起
      const mediaPromise = navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      const timeoutMs = userInitiated ? 9000 : 2400;
      const stream = await Promise.race([
        mediaPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error("MIC_TIMEOUT")), timeoutMs)),
      ]);

      // 若用户在超时降级后才点允许，若已离开游戏界面则立即释放
      if (trial.activeScreen !== "game") {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        stream.getTracks().forEach((t) => t.stop());
        activateManualFallback("设备不支持 Web Audio 频谱分析，已切换免麦手动抓笑模式");
        return false;
      }

      const audioCtx = new AC();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => {});
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;
      // 仅连接 AnalyserNode，绝不连接 destination，杜绝啸叫且零录音上传
      source.connect(analyser);

      trial.audioCtx = audioCtx;
      trial.mediaStream = stream;
      trial.analyser = analyser;
      trial.timeData = new Float32Array(analyser.fftSize);
      trial.freqData = new Uint8Array(analyser.frequencyBinCount);
      trial.micConnected = true;
      trial.micDenied = false;

      $("#mic-mode-badge").textContent = "实时声控监听中";
      $("#mic-retry-text").textContent = "声控已就绪";
      $("#mic-fallback-tip").hidden = true;
      addTrialLog("本地声波地震仪已接入麦克风（100% 端侧实时频谱，零录音零上传）。", "gold");
      return true;
    } catch (_err) {
      activateManualFallback("未检测到麦克风授权，已无缝启用「免麦手动抓笑双模」");
      return false;
    }
  }

  function activateManualFallback(msg) {
    trial.micConnected = false;
    trial.micDenied = true;
    $("#mic-mode-badge").textContent = "手动裁定双模";
    $("#mic-retry-text").textContent = "重连麦克风";
    $("#mic-fallback-tip").hidden = false;
    if (msg) addTrialLog(esc(msg));
  }

  function stopMicrophone() {
    if (trial.mediaStream) {
      try {
        trial.mediaStream.getTracks().forEach((t) => t.stop());
      } catch (_e) {}
      trial.mediaStream = null;
    }
    if (trial.audioCtx) {
      try {
        trial.audioCtx.close();
      } catch (_e) {}
      trial.audioCtx = null;
    }
    trial.analyser = null;
    trial.micConnected = false;
  }

  /* ---------------- 2秒一键环境底噪校准 ---------------- */
  async function runNoiseCalibration() {
    if (trial.calibrating) return;
    AudioFX.tick();

    if (!trial.micConnected) {
      const ok = await connectMicrophone({ userInitiated: true });
      if (!ok) {
        $("#calib-status-tag").textContent = "免麦基准已就绪";
        addTrialLog("当前无麦克风输入，可使用「抓到破音笑场！」与「按住记微喘」精准操控。");
        return;
      }
    }

    trial.calibrating = true;
    trial.calibSamples = [];
    const btn = $("#btn-calibrate");
    const txt = $("#calibrate-btn-text");
    btn.disabled = true;
    $("#calib-status-tag").textContent = "采集中 2.0s…";
    addTrialLog("请保持安静 2 秒，正在采集房间环境底噪…");

    const start = performance.now();
    const timer = setInterval(() => {
      const left = Math.max(0, (2000 - (performance.now() - start)) / 1000);
      txt.textContent = `底噪采样中 (${left.toFixed(1)}s)…`;
    }, 100);

    await new Promise((r) => setTimeout(r, 2000));
    clearInterval(timer);

    trial.calibrating = false;
    btn.disabled = false;
    txt.textContent = "一键环境底噪校准 (2s)";

    if (trial.calibSamples.length > 0) {
      const sorted = trial.calibSamples.slice().sort((a, b) => a - b);
      // 取 75% 分位稳健底噪，过滤偶发极小杂音
      const p75 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.75))];
      trial.noiseFloorRms = Math.max(0.003, Math.min(0.18, p75 * 1.22));
      trial.calibrated = true;
      const floorDb = Math.round(20 * Math.log10(trial.noiseFloorRms));
      $("#calib-status-tag").textContent = `已校准 (${floorDb} dBFS)`;
      AudioFX.ding();
      addTrialLog(`环境底噪校准完成（基准 ${floorDb} dBFS），绿/黄/红阈值已自适应对齐！`, "gold");
    } else {
      $("#calib-status-tag").textContent = "默认静音基准";
    }
  }

  /* ---------------- 分贝采样与三区状态机 ---------------- */
  function sampleAcousticLevel(dtSec) {
    const preset = SENS_PRESETS[cfg.sensitivity] || SENS_PRESETS.standard;
    let targetDb = 15 + Math.sin(trial.wavePhase * 0.7) * 1.8;

    if (trial.micConnected && trial.analyser && trial.timeData) {
      if (trial.audioCtx && trial.audioCtx.state === "suspended") {
        trial.audioCtx.resume().catch(() => {});
      }
      trial.analyser.getFloatTimeDomainData(trial.timeData);
      trial.analyser.getByteFrequencyData(trial.freqData);

      let sumSq = 0;
      for (let i = 0; i < trial.timeData.length; i++) {
        const v = trial.timeData[i];
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / trial.timeData.length);

      if (trial.calibrating) {
        trial.calibSamples.push(rms);
      }

      // 相对环境底噪的对数声压映射 (14 ~ 98 dB 观感标尺)
      const ratio = Math.max(1, rms / Math.max(0.0025, trial.noiseFloorRms));
      const relDb = 24 * Math.log10(ratio) * preset.gainBoost;
      targetDb = Math.min(98, Math.max(14, 18 + relDb));
    }

    // 手动微喘按住模拟琥珀区声压
    if (trial.manualAmberHeld) {
      const midAmber = (preset.amberDb + preset.crimsonDb) * 0.5;
      targetDb = Math.max(targetDb, midAmber + Math.sin(trial.wavePhase * 3.5) * 3.2);
    }

    // 手动抓笑脉冲衰减
    if (trial.manualSpikeDb > 0) {
      targetDb = Math.max(targetDb, trial.manualSpikeDb);
      trial.manualSpikeDb = Math.max(0, trial.manualSpikeDb - dtSec * 62);
    }

    trial.rawDb = targetDb;
    // 上升快、回落柔滑的阻尼指针
    const alpha = targetDb > trial.smoothDb ? 0.36 : 0.14;
    trial.smoothDb += (targetDb - trial.smoothDb) * alpha;
    trial.needleDb += (trial.smoothDb - trial.needleDb) * 0.24;

    const rounded = Math.round(trial.smoothDb);
    if (trial.running && !trial.exemptHeld && rounded > trial.peakDb) {
      trial.peakDb = rounded;
      $("#tele-peak").textContent = `${trial.peakDb} dB`;
    }

    // 推入地震仪包络轨迹
    const normEnv = Math.max(0.05, Math.min(1, trial.smoothDb / 95));
    trial.envelopeHistory.push(normEnv);
    if (trial.envelopeHistory.length > 160) trial.envelopeHistory.shift();

    // 判定当前颜色区间
    if (trial.exemptHeld) {
      trial.zone = "exempt";
      trial.crimsonHoldMs = 0;
    } else if (trial.smoothDb >= preset.crimsonDb) {
      trial.zone = "crimson";
      trial.crimsonHoldMs += dtSec * 1000;
      // 声控模式下连续超红线 130ms 即判定破音（防单帧静电杂音误判）
      if (trial.running && !trial.modalPaused && trial.crimsonHoldMs >= 130) {
        triggerLaughBreach("acoustic");
        trial.crimsonHoldMs = 0;
      }
    } else if (trial.smoothDb >= preset.amberDb) {
      trial.zone = "amber";
      trial.crimsonHoldMs = 0;
    } else {
      trial.zone = "green";
      trial.crimsonHoldMs = 0;
    }

    syncZoneBadges();
  }

  function syncZoneBadges() {
    const stage = $("#seismo-stage-card");
    const chronoCard = $("#master-chrono-card");
    const pill = $("#zone-pill-badge");
    const led = $("#seismo-led");
    const stateTag = $("#mc-state-tag");

    stage.classList.toggle("state-amber", trial.zone === "amber");
    stage.classList.toggle("state-crimson", trial.zone === "crimson");

    chronoCard.classList.toggle("running", trial.running && trial.zone === "green");
    chronoCard.classList.toggle("frozen", trial.zone === "amber");
    chronoCard.classList.toggle("breached", trial.zone === "crimson");

    led.className = "pulse-led" + (trial.zone === "amber" ? " amber" : trial.zone === "crimson" ? " crimson" : "");

    if (trial.zone === "exempt") {
      pill.className = "lux-badge badge-zone-exempt";
      pill.textContent = "豁免护盾 · 开口免抓";
      stateTag.textContent = trial.running ? "豁免对话中" : "豁免待命";
    } else if (trial.zone === "crimson") {
      pill.className = "lux-badge badge-zone-crimson";
      pill.textContent = "红区 · 破音爆表！";
      stateTag.textContent = `破功倒退 +${trial.penaltySec}s`;
    } else if (trial.zone === "amber") {
      pill.className = "lux-badge badge-zone-amber";
      pill.textContent = "琥珀 · 微喘冰封";
      stateTag.textContent = "微喘冰封 · 沙漏冻结";
    } else {
      pill.className = "lux-badge badge-zone-green";
      pill.textContent = "绿区 · 静默安全";
      stateTag.textContent = trial.running ? "静默倒数中" : "就位待命";
    }
  }

  /* ---------------- 红区破音笑场处刑与「破音追加令」 ---------------- */
  function buildBreachAppendDecree() {
    shared = ProfileStore.loadShared();
    const victim = esc(shared.victim || "宝贝");
    const master = esc(shared.master || "主人");
    const rx = trial.prescription;
    const prof = typeof Biomech.getPostureProfile === "function"
      ? Biomech.getPostureProfile(rx.posture)
      : { parts: ["脚心", "腋窝", "腰侧", "肚子"], feet: true };

    const roll = Math.floor(Math.random() * 4);

    // 1) 器具残忍度升级令
    if (roll === 0) {
      const curCruelty = rx.tool ? (rx.tool.cruelty || 1) : 1;
      const allTools = (shared.tools || []).slice();
      if (shared.massager && prof.feet && Biomech.MASSAGER_TOOL) allTools.push({ ...Biomech.MASSAGER_TOOL });
      const harder = allTools.filter((t) => {
        if ((t.spank || t.massager) && !prof.feet) return false;
        const allowed = typeof Biomech.getToolAllowedParts === "function" ? Biomech.getToolAllowedParts(t) : prof.parts;
        return t.cruelty > curCruelty && prof.parts.some((p) => allowed.includes(p));
      });
      if (harder.length) {
        const nextTool = pick(harder);
        const allowed = typeof Biomech.getToolAllowedParts === "function" ? Biomech.getToolAllowedParts(nextTool) : prof.parts;
        const validP = prof.parts.filter((p) => allowed.includes(p));
        rx.tool = nextTool;
        if (nextTool.massager || nextTool.spank) rx.part = "脚心";
        else if (validP.length && !validP.includes(rx.part)) rx.part = pick(validP);
        renderPrescriptionUI(`破音升级：已自动换上更高危器具【${nextTool.name}】！`);
        return {
          title: "器具残忍升级令",
          html: `破防漏笑！请 <b>${master}</b> 立即撤下旧道具，换上 <b>【${esc(nextTool.name)}】</b> 主攻 <b>【${esc(rx.part)}】</b>！`,
          needsExempt: false,
        };
      }
    }

    // 2) 羞耻拷问逼供令（联动长按说话豁免键！）
    if (roll === 1 || roll === 0) {
      const q = typeof Biomech.pickInterrogation === "function"
        ? Biomech.pickInterrogation()
        : pick(shared.interrogations || ["老实交代：现在全身最怕失守的部位是哪里？"]);
      return {
        title: "开口逼供追加令",
        html: `边用 <b>${esc(rx.tool.name)}</b> 轻挠 <b>${esc(rx.part)}</b> 边逼供：<br>「<b>${esc(q)}</b>」`,
        needsExempt: true,
      };
    }

    // 3) 死穴弱点狂攻 20 秒令
    if (roll === 2) {
      const allowed = typeof Biomech.getToolAllowedParts === "function" ? Biomech.getToolAllowedParts(rx.tool) : prof.parts;
      const candidates = prof.parts.filter((p) => allowed.includes(p));
      const newPart = candidates.length > 1
        ? pick(candidates.filter((p) => p !== rx.part))
        : (candidates[0] || rx.part);
      rx.part = newPart;
      renderPrescriptionUI(`破音锁穴：主攻部位已切至【${newPart}】！`);
      return {
        title: "弱点死穴猛攻 20 秒",
        html: `笑声暴露弱点！请 <b>${master}</b> 集中火力锁死 <b>${victim}</b> 的 <b>【${esc(newPart)}】</b> 连续快攻 <b>20 秒</b> 不许停手！`,
        needsExempt: false,
      };
    }

    // 4) 高危暴露姿态收紧令
    const highExposure = ["足枷", "大字束缚", "抱头仰躺", "坐姿悬脚", "丝带并踝", "驷马束缚"];
    const sharedPos = shared.postures || [];
    const availHigh = highExposure.filter((p) => sharedPos.includes(p) && p !== rx.posture);
    if (availHigh.length) {
      const nextPos = pick(availHigh);
      const nextProf = typeof Biomech.getPostureProfile === "function" ? Biomech.getPostureProfile(nextPos) : prof;
      const allowed = typeof Biomech.getToolAllowedParts === "function" ? Biomech.getToolAllowedParts(rx.tool) : nextProf.parts;
      let validP = nextProf.parts.filter((p) => allowed.includes(p));
      if (!validP.length) {
        const fresh = drawInstantCompatibleCombo(rx.posture);
        trial.prescription = fresh;
      } else {
        rx.posture = nextPos;
        rx.part = pick(validP);
      }
      renderPrescriptionUI(`破音改姿：强制切入高危姿态【${trial.prescription.posture}】！`);
      return {
        title: "定姿收紧加码令",
        html: `防线崩溃！<b>${victim}</b> 须立即切换为 <b>【${esc(trial.prescription.posture)}】</b> 姿态，由 <b>${master}</b> 专攻 <b>【${esc(trial.prescription.part)}】</b>！`,
        needsExempt: false,
      };
    }

    return {
      title: "双倍变频折磨令",
      html: `请 <b>${master}</b> 接下来 25 秒采用「忽快忽慢 + 悬停一寸假动作」心理战术攻击 <b>【${esc(rx.part)}】</b>！`,
      needsExempt: false,
    };
  }

  function triggerLaughBreach(source = "manual") {
    const now = performance.now();
    // 1.35 秒防连发保护，避免一次大笑连扣五次
    if (now - trial.lastBreachAt < 1350 || trial.over) return;
    if (source === "acoustic" && trial.exemptHeld) return;
    trial.lastBreachAt = now;

    // 若尚未点开始计时就拍了手动抓笑键，贴心自动开启审判计时
    if (!trial.running) {
      setTrialRunning(true);
    }

    const preset = SENS_PRESETS[cfg.sensitivity] || SENS_PRESETS.standard;
    if (source === "manual") {
      trial.manualSpikeDb = Math.max(84, preset.crimsonDb + 20);
      trial.peakDb = Math.max(trial.peakDb, Math.round(trial.manualSpikeDb));
      $("#tele-peak").textContent = `${trial.peakDb} dB`;
    }

    if (typeof AudioFX.alarmBeep === "function") AudioFX.alarmBeep();
    else AudioFX.danger();
    if (LP.haptic) LP.haptic([45, 35, 65]);

    trial.breachCount++;
    trial.remainingSec += trial.penaltySec;
    if (trial.remainingSec > trial.totalSec) {
      trial.totalSec = trial.remainingSec;
    }
    trial.coldStreakSec = 0;
    trial.currentPokerSec = 0;

    // 局部舱体微震（绝不平移 body，确保视口零水平溢出）与红光横幅提示
    const stageCard = $("#seismo-stage-card");
    if (stageCard) {
      stageCard.classList.remove("panel-shake");
      void stageCard.offsetWidth;
      stageCard.classList.add("panel-shake");
      setTimeout(() => stageCard.classList.remove("panel-shake"), 440);
    }

    const shockBanner = $("#breach-shock-banner");
    $("#breach-shock-title").textContent = `破音爆表！沙漏倒退 +${trial.penaltySec}秒`;
    shockBanner.hidden = false;
    clearTimeout(triggerLaughBreach._bannerTimer);
    triggerLaughBreach._bannerTimer = setTimeout(() => {
      shockBanner.hidden = true;
    }, 2200);

    // 签发破音追加令
    const decree = buildBreachAppendDecree();
    const panel = $("#decree-panel");
    panel.classList.add("active-decree");
    $("#decree-count-pill").textContent = `累计破功 ${trial.breachCount} 次`;
    $("#decree-body").innerHTML =
      `<div class="decree-live-title"><span>第 ${trial.breachCount} 道 · ${esc(decree.title)}</span></div>` +
      `<div class="decree-live-desc">${decree.html}</div>` +
      (decree.needsExempt
        ? `<div class="decree-exempt-tip">提示：受审者开口回答前，请按住左下方<strong>「长按说话豁免键」</strong>以免回答声再次触发红线！</div>`
        : "");

    updateChronoDisplay();
    $("#mc-breach-num").textContent = String(trial.breachCount);
    $("#tele-breaches").textContent = `${trial.breachCount} 次`;
    updateBackfireUI();

    addTrialLog(
      `<strong>破音笑场 #${trial.breachCount}</strong>（${source === "manual" ? "司刑官抓获" : `声压 ${Math.round(trial.smoothDb)} dB`}）！沙漏回退 <strong>+${trial.penaltySec}秒</strong>，签发【${esc(decree.title)}】！`,
      "alert"
    );
  }

  /* ---------------- 25秒冷场无能反噬弹窗裁决 ---------------- */
  async function triggerColdBackfireModal() {
    if (trial.modalPaused || trial.over) return;
    trial.modalPaused = true;
    trial.coldStreakSec = 0;
    trial.backfireCount++;
    $("#tele-backfires").textContent = `${trial.backfireCount} 次`;
    updateBackfireUI();

    AudioFX.fanfare();
    const victim = shared.victim || "宝贝";
    const master = shared.master || "主人";

    addTrialLog(
      `<strong>25秒冷场无能反噬触发！</strong>${esc(victim)} 稳如泰山，司刑官 ${esc(master)} 面临反噬裁决！`,
      "gold"
    );

    if (typeof Biomech.showModal !== "function") {
      trial.remainingSec = Math.max(0, trial.remainingSec - 45);
      trial.modalPaused = false;
      updateChronoDisplay();
      if (trial.remainingSec <= 0) finishTrialVictory();
      return;
    }

    const html = Biomech.cardHTML({
      icon: "reverse",
      tag: "25秒冷场反噬",
      tagCls: "tag-reverse",
      title: "手法退步 · 攻守反噬！",
      desc: `<b>${esc(victim)}</b> 连续 <b>25 秒</b> 声波稳居安全绿区、一声未漏！<br>系统判定司刑官 <b>${esc(master)}</b> 手法退步，请 <b>${esc(victim)}</b> 钦点反噬方案：`,
      sub: "二选一立即生效：要么让司刑官躺上来挨挠 60 秒，要么直接斩掉自身 45 秒剩余刑期！",
    });

    const choice = await Biomech.showModal(html, [
      { text: `反客为主 · 反挠 ${master} 60 秒！`, cls: "btn-danger", value: "swap" },
      { text: "定力暴击 · 直斩 45 秒剩余刑期", cls: "btn-gold", value: "slash" },
    ]);

    if (choice === "swap") {
      const counterCombo = drawInstantCompatibleCombo("");
      addTrialLog(
        `攻守互换！由 ${esc(victim)} 使用【${esc(counterCombo.tool.name)}】反击 ${esc(master)} 的【${esc(counterCombo.part)}】60 秒！`,
        "gold"
      );
      if (typeof Biomech.runTimer === "function") {
        await Biomech.runTimer({
          icon: "reverse",
          title: `反噬行刑 · 制裁 ${esc(master)}`,
          desc: `姿态建议【<b>${esc(counterCombo.posture)}</b>】 · 由 <b>${esc(victim)}</b> 以 <b>${esc(counterCombo.tool.name)}</b> 反挠 <b>${esc(counterCombo.part)}</b> 60 秒！`,
          minutes: 1,
          failAddsMinutes: 0,
          canEarlyFinish: true,
        });
      }
      addTrialLog(`60 秒反噬行刑结束，恢复对 ${esc(victim)} 的剩余审判倒数。`);
      trial.modalPaused = false;
    } else {
      AudioFX.magic();
      trial.remainingSec = Math.max(0, trial.remainingSec - 45);
      addTrialLog(`${esc(victim)} 发动定力暴击，直接斩掉 45 秒剩余刑期！`, "gold");
      trial.modalPaused = false;
      updateChronoDisplay();
      if (trial.remainingSec <= 0) {
        finishTrialVictory();
      }
    }
  }

  /* ---------------- 倒计时与反噬推进 ---------------- */
  const MC_CIRC = 2 * Math.PI * 86;

  function updateChronoDisplay() {
    const sec = Math.max(0, Math.ceil(trial.remainingSec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    $("#mc-digits").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

    const arc = $("#mc-arc");
    if (arc) {
      arc.style.strokeDasharray = MC_CIRC.toFixed(2);
      const ratio = trial.totalSec > 0 ? Math.max(0, Math.min(1, trial.remainingSec / trial.totalSec)) : 0;
      arc.style.strokeDashoffset = (MC_CIRC * (1 - ratio)).toFixed(2);
    }

    $("#mc-cur-streak").textContent = `${Math.floor(trial.currentPokerSec)}s`;
    $("#tele-longest").textContent = `${Math.floor(trial.longestPokerSec)} 秒`;
  }

  function updateBackfireUI() {
    const box = $("#cold-backfire-card");
    const fill = $("#backfire-fill");
    const val = $("#backfire-timer-val");
    const badge = $("#backfire-sub-badge");

    if (!cfg.backfireEnabled) {
      box.classList.add("disabled-mode");
      fill.style.width = "0%";
      val.textContent = "已关闭";
      badge.textContent = "未启用";
      return;
    }

    box.classList.remove("disabled-mode");
    const pct = Math.min(100, (trial.coldStreakSec / 25) * 100);
    fill.style.width = `${pct.toFixed(1)}%`;
    val.textContent = `${trial.coldStreakSec.toFixed(1)} / 25.0 秒`;

    if (trial.zone === "amber") {
      badge.textContent = "微喘清零";
    } else if (trial.zone === "exempt") {
      badge.textContent = "豁免暂停蓄力";
    } else if (!trial.running) {
      badge.textContent = "待命蓄力";
    } else if (trial.coldStreakSec >= 18) {
      badge.textContent = "即将反噬！";
    } else {
      badge.textContent = "绿区蓄力中";
    }
  }

  function setTrialRunning(run) {
    trial.running = !!run;
    const label = $("#toggle-trial-label");
    const ico = $("#ico-play-pause");
    if (trial.running) {
      label.textContent = "暂停审判读秒";
      ico.innerHTML = `<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>`;
    } else {
      label.textContent = trial.remainingSec < trial.totalSec ? "继续审判读秒" : "开始审判读秒";
      ico.innerHTML = `<polygon points="6 4 20 12 6 20 6 4"/>`;
    }
    syncZoneBadges();
    updateBackfireUI();
  }

  function advanceTrialTimers(dtSec) {
    if (!trial.running || trial.modalPaused || trial.over || trial.calibrating) return;

    // 扑克脸无破音连续时长（只要未爆红区均累积扑克脸定力）
    if (trial.zone !== "crimson" && !trial.exemptHeld) {
      trial.currentPokerSec += dtSec;
      if (trial.currentPokerSec > trial.longestPokerSec) {
        trial.longestPokerSec = trial.currentPokerSec;
      }
    }

    // 琥珀微喘区：沙漏冰封冻结，且 25 秒冷场反噬条清零！
    if (trial.zone === "amber") {
      if (trial.coldStreakSec > 0.4) {
        trial.coldStreakSec = 0;
      }
      updateChronoDisplay();
      updateBackfireUI();
      return;
    }

    // 说话豁免键按住期间：沙漏与反噬条同时悬停，防止按住豁免偷混时间
    if (trial.exemptHeld) {
      updateChronoDisplay();
      updateBackfireUI();
      return;
    }

    // 绿区正常推进沙漏倒数
    if (trial.zone === "green") {
      const prevCeil = Math.ceil(trial.remainingSec);
      trial.remainingSec = Math.max(0, trial.remainingSec - dtSec);
      const nextCeil = Math.ceil(trial.remainingSec);
      if (nextCeil !== prevCeil && nextCeil <= 10 && nextCeil > 0) {
        AudioFX.tick();
      }

      if (cfg.backfireEnabled) {
        trial.coldStreakSec += dtSec;
        if (trial.coldStreakSec >= 25) {
          updateChronoDisplay();
          triggerColdBackfireModal();
          return;
        }
      }

      updateChronoDisplay();
      updateBackfireUI();

      if (trial.remainingSec <= 0) {
        finishTrialVictory();
      }
    }
  }

  /* ---------------- 高帧率 Canvas 渲染：黄铜分贝环 + 香槟金丝带地震仪 ---------------- */
  function drawDecibelRingCanvas() {
    const canvas = $("#db-ring-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width * dpr);
    const h = Math.floor(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cw = rect.width;
    const ch = rect.height;
    ctx.clearRect(0, 0, cw, ch);

    const cx = cw * 0.5;
    const cy = ch * 0.54;
    const radius = Math.min(cw * 0.39, ch * 0.45);
    const startAng = Math.PI * 0.84;
    const sweep = Math.PI * 1.32;

    const preset = SENS_PRESETS[cfg.sensitivity] || SENS_PRESETS.standard;
    const mapAngle = (db) => startAng + (Math.max(0, Math.min(100, db)) / 100) * sweep;

    const angAmber = mapAngle(preset.amberDb);
    const angCrimson = mapAngle(preset.crimsonDb);
    const angEnd = startAng + sweep;

    // 底轨
    ctx.lineCap = "round";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAng, angEnd);
    ctx.stroke();

    // 三色珐琅弧段：绿 / 琥珀 / 绯红
    const drawBand = (a0, a1, color, alpha) => {
      ctx.save();
      ctx.lineWidth = 9;
      ctx.lineCap = "butt";
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, a0, a1);
      ctx.stroke();
      ctx.restore();
    };
    drawBand(startAng, angAmber, "#2ea87e", trial.zone === "green" ? 0.92 : 0.38);
    drawBand(angAmber, angCrimson, "#e2a447", trial.zone === "amber" ? 0.96 : 0.42);
    drawBand(angCrimson, angEnd, "#ef5979", trial.zone === "crimson" ? 0.98 : 0.45);

    // 精密黄铜刻度线
    for (let i = 0; i <= 20; i++) {
      const a = startAng + (i / 20) * sweep;
      const major = i % 5 === 0;
      const rIn = radius - (major ? 14 : 11);
      const rOut = radius - 7;
      ctx.strokeStyle = major ? "rgba(237, 212, 155, 0.65)" : "rgba(212, 175, 106, 0.25)";
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      ctx.stroke();
    }

    // 阻尼鎏金指针
    const needleAng = mapAngle(trial.needleDb);
    const tipR = radius - 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleAng);
    const grad = ctx.createLinearGradient(-10, 0, tipR, 0);
    grad.addColorStop(0, "#8c6828");
    grad.addColorStop(0.6, "#f3d899");
    grad.addColorStop(1, "#fff9e8");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = trial.zone === "crimson" ? "rgba(239,89,121,0.85)" : "rgba(212,175,106,0.65)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(tipR, 0);
    ctx.stroke();
    ctx.restore();

    // 中心黄铜铆钉
    ctx.fillStyle = "#d4af6a";
    ctx.beginPath();
    ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#16111f";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // 数字分贝读数（置于圆弧内腔，底部阈值说明移至圆弧两端正下方留足净空）
    ctx.textAlign = "center";
    ctx.font = `700 24px "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = trial.zone === "crimson"
      ? "#ff9cb2"
      : trial.zone === "amber"
        ? "#ffe0a3"
        : "#fbf1d8";
    ctx.fillText(`${Math.round(trial.smoothDb)} dB`, cx, cy + 25);

    ctx.font = `500 10.5px "Noto Sans SC", sans-serif`;
    ctx.fillStyle = "rgba(180, 169, 152, 0.86)";
    const subTxt = trial.exemptHeld
      ? "豁免静音护盾中"
      : `冰封 ${preset.amberDb}dB · 破音 ${preset.crimsonDb}dB`;
    const arcBottomY = cy + Math.sin(Math.PI * 0.16) * (radius + 6);
    ctx.fillText(subTxt, cx, Math.min(ch - 5, Math.max(cy + 58, arcBottomY + 15)));
  }

  function drawSeismographCanvas() {
    const canvas = $("#seismo-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width * dpr);
    const h = Math.floor(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cw = rect.width;
    const ch = rect.height;
    ctx.clearRect(0, 0, cw, ch);

    const preset = SENS_PRESETS[cfg.sensitivity] || SENS_PRESETS.standard;

    // 细密金色经纬暗格线
    ctx.strokeStyle = "rgba(212, 175, 106, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < cw; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
    for (let y = 0; y < ch; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }

    // 阈值警戒虚线（上半幅对称包络参考线）
    const yFromDb = (db) => ch - (Math.max(0, Math.min(96, db)) / 96) * (ch - 18) - 9;
    const yAmber = yFromDb(preset.amberDb);
    const yCrimson = yFromDb(preset.crimsonDb);

    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.1;

    ctx.strokeStyle = "rgba(226, 164, 71, 0.42)";
    ctx.beginPath();
    ctx.moveTo(0, yAmber);
    ctx.lineTo(cw, yAmber);
    ctx.stroke();

    ctx.strokeStyle = "rgba(239, 89, 121, 0.56)";
    ctx.beginPath();
    ctx.moveTo(0, yCrimson);
    ctx.lineTo(cw, yCrimson);
    ctx.stroke();
    ctx.restore();

    // 层一：底部滚动声压地震轨迹（历史波峰一目了然）
    const hist = trial.envelopeHistory;
    if (hist.length > 1) {
      ctx.save();
      const fillGrad = ctx.createLinearGradient(0, 0, 0, ch);
      if (trial.zone === "crimson") {
        fillGrad.addColorStop(0, "rgba(239, 89, 121, 0.34)");
        fillGrad.addColorStop(1, "rgba(239, 89, 121, 0.01)");
      } else if (trial.zone === "amber") {
        fillGrad.addColorStop(0, "rgba(226, 164, 71, 0.28)");
        fillGrad.addColorStop(1, "rgba(226, 164, 71, 0.01)");
      } else {
        fillGrad.addColorStop(0, "rgba(212, 175, 106, 0.22)");
        fillGrad.addColorStop(1, "rgba(46, 168, 126, 0.01)");
      }

      ctx.beginPath();
      hist.forEach((v, idx) => {
        const x = (idx / (hist.length - 1)) * cw;
        const y = ch - v * (ch - 18) - 9;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = trial.zone === "crimson"
        ? "rgba(255, 134, 160, 0.85)"
        : trial.zone === "amber"
          ? "rgba(246, 196, 108, 0.78)"
          : "rgba(212, 175, 106, 0.52)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.lineTo(cw, ch);
      ctx.lineTo(0, ch);
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();
      ctx.restore();
    }

    // 层二：中央三股交织香槟金丝带实时谐波 (Silk Ribbon Oscilloscope)
    const midY = ch * 0.54;
    const energy = Math.max(0.05, Math.min(1, (trial.smoothDb - 14) / 72));
    const ribbons = [
      { freq: 2.2, speed: 1.0, amp: 0.42, width: 2.2, alpha: 0.92 },
      { freq: 3.5, speed: -1.35, amp: 0.29, width: 1.5, alpha: 0.58 },
      { freq: 5.1, speed: 1.75, amp: 0.19, width: 1.1, alpha: 0.38 },
    ];

    const ribbonStroke = trial.zone === "crimson"
      ? ["#ff9bb2", "#ef5979", "#ffb8c9"]
      : trial.zone === "amber"
        ? ["#ffe6b0", "#e2a447", "#f5c878"]
        : trial.zone === "exempt"
          ? ["#fff6dc", "#d4af6a", "#a6803d"]
          : ["#fbf1d8", "#d4af6a", "#58d5a8"];

    ribbons.forEach((rb, rIdx) => {
      ctx.save();
      ctx.beginPath();
      const steps = 84;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * cw;
        // 两端收束的纺锤丝带包络窗
        const windowEnv = Math.sin(u * Math.PI);
        let micSample = 0;
        if (trial.micConnected && trial.timeData) {
          const tIdx = Math.min(trial.timeData.length - 1, Math.floor(u * trial.timeData.length));
          micSample = trial.timeData[tIdx] * ch * 0.72 * (rIdx === 0 ? 1 : 0.55);
        }
        const synth =
          Math.sin(u * Math.PI * 2 * rb.freq + trial.wavePhase * rb.speed) *
          (6 + energy * ch * rb.amp);
        const y = midY + (synth + micSample) * windowEnv;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ribbonStroke[rIdx];
      ctx.globalAlpha = rb.alpha;
      ctx.lineWidth = rb.width;
      ctx.shadowColor = ribbonStroke[0];
      ctx.shadowBlur = rIdx === 0 ? 12 : 0;
      ctx.stroke();
      ctx.restore();
    });
  }

  function animationLoop(ts) {
    if (trial.activeScreen !== "game") return;
    if (!trial.lastFrameTs) trial.lastFrameTs = ts;
    const dtSec = Math.min(0.1, Math.max(0.001, (ts - trial.lastFrameTs) / 1000));
    trial.lastFrameTs = ts;
    trial.wavePhase += dtSec * 4.2;

    sampleAcousticLevel(dtSec);
    advanceTrialTimers(dtSec);
    drawDecibelRingCanvas();
    drawSeismographCanvas();

    trial.rafId = requestAnimationFrame(animationLoop);
  }

  /* ---------------- 终局通关与认输结算 ---------------- */
  async function finishTrialVictory() {
    if (trial.over) return;
    trial.over = true;
    setTrialRunning(false);
    stopMicrophone();

    AudioFX.fanfare();
    if (typeof Biomech.launchConfetti === "function") {
      Biomech.launchConfetti();
    }

    const victim = esc(shared.victim || "宝贝");
    const longest = Math.max(Math.floor(trial.longestPokerSec), Math.floor(trial.currentPokerSec));
    const plainSummary =
      `${shared.victim || "宝贝"} 成功熬过寂静声控审判！` +
      `【峰值声压 ${trial.peakDb} dB ｜ 破音笑场 ${trial.breachCount} 次 ｜ 最长扑克脸 ${longest} 秒 ｜ 触发反噬 ${trial.backfireCount} 次】`;
    const victoryHtmlDesc =
      `<b>${victim}</b> 在声波地震仪铁面监听下守住防线，熬至沙漏归零！` +
      `<span class="victory-stats-grid">` +
      `<span class="v-stat-cell"><span>峰值声压</span><strong>${trial.peakDb} dB</strong></span>` +
      `<span class="v-stat-cell"><span>破音笑场</span><strong>${trial.breachCount} 次</strong></span>` +
      `<span class="v-stat-cell"><span>最长扑克脸</span><strong>${longest} 秒</strong></span>` +
      `</span>`;

    addTrialLog(`<strong>审判通关！</strong>${esc(plainSummary)}`, "gold");

    if (typeof Biomech.showVictory === "function") {
      await Biomech.showVictory({
        title: "寂静审判 · 忍笑加冕！",
        desc: victoryHtmlDesc,
        winReward: cfg.winReward || DEFAULT_GAME_CFG.winReward,
        replayText: "再审一局",
        lobbyHref: "../../index.html",
        onReplay: () => returnToSetup(),
      });
    }
  }

  async function handleSurrenderClick() {
    if (trial.over) return;
    const wasRunning = trial.running;
    setTrialRunning(false);

    shared = ProfileStore.loadShared();
    const victim = shared.victim || "宝贝";

    if (typeof Biomech.showModal === "function" && typeof Biomech.cardHTML === "function") {
      const sure = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "warn",
          tag: "认输确认",
          tagCls: "tag-danger",
          title: "放弃忍笑防线？",
          desc: `确定代表 <b>${esc(victim)}</b> 按下认输之印？认输后将直接启封全局保密的终极惩罚密令。`,
        }),
        [
          { text: "咬牙继续忍", cls: "btn-gold", value: false },
          { text: "防线彻底失守（认输）", cls: "btn-danger", value: true },
        ]
      );
      if (!sure) {
        if (wasRunning) setTrialRunning(true);
        return;
      }
    }

    trial.over = true;
    stopMicrophone();

    if (typeof Biomech.showSurrender === "function") {
      await Biomech.showSurrender({
        victim,
        ultimate: shared.ultimate,
        replayText: "返回陈设厅重开",
        lobbyHref: "../../index.html",
        onReplay: () => returnToSetup(),
      });
    } else {
      returnToSetup();
    }
  }

  /* ---------------- 进出场切换 ---------------- */
  function startTrialSession() {
    persistSetup();
    ProfileStore.markPlayed(SLUG);
    AudioFX.ensure();
    AudioFX.ding();

    trial.activeScreen = "game";
    trial.over = false;
    trial.modalPaused = false;
    trial.totalSec = cfg.durationSec;
    trial.remainingSec = cfg.durationSec;
    trial.penaltySec = cfg.penaltySec;

    trial.coldStreakSec = 0;
    trial.backfireCount = 0;
    trial.peakDb = 18;
    trial.breachCount = 0;
    trial.currentPokerSec = 0;
    trial.longestPokerSec = 0;
    trial.exemptHeld = false;
    trial.manualAmberHeld = false;
    trial.manualSpikeDb = 0;
    trial.envelopeHistory = new Array(160).fill(0.16);
    trial.lastFrameTs = 0;

    // 开局即调用 Biomech.drawCombo(1, { withPosture: true, silent: true }) 配好物理自洽的「姿势 × 部位 × 器具」
    trial.prescription = drawInstantCompatibleCombo("");
    if (typeof Biomech.drawCombo === "function") {
      Biomech.drawCombo(1, { withPosture: true, silent: true }).then((drawn) => {
        if (drawn && drawn.tool && trial.activeScreen === "game" && trial.breachCount === 0) {
          trial.prescription = {
            posture: drawn.posture || trial.prescription.posture,
            part: drawn.part || trial.prescription.part,
            tool: drawn.tool,
          };
          renderPrescriptionUI("开局已由 Biomech 三元引擎裁定；可随时点击右上「四连轮盘」重抽。");
        }
      }).catch(() => {});
    }
    renderPrescriptionUI("开局已按三元人体工学自动匹配；可点击右上「四连轮盘」重抽。");

    $("#header-players").textContent = `${shared.victim} (受审) · ${shared.master} (司刑)`;
    $("#manual-breach-label").textContent = `抓到破音笑场！(+${trial.penaltySec}秒)`;
    $("#decree-panel").classList.remove("active-decree");
    $("#decree-count-pill").textContent = "尚无破功";
    $("#decree-body").innerHTML =
      `<p class="decree-placeholder">一旦声波冲破红线（或点击「抓到破音笑场！」），此处将当场签发<strong>器具升级 / 弱点专攻 20 秒 / 按住豁免键羞耻拷问</strong>等随机追加处刑令！</p>`;
    $("#tele-peak").textContent = "18 dB";
    $("#tele-breaches").textContent = "0 次";
    $("#tele-longest").textContent = "0 秒";
    $("#tele-backfires").textContent = "0 次";
    $("#mc-breach-num").textContent = "0";
    $("#trial-log").innerHTML = "";

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });

    setTrialRunning(false);
    updateChronoDisplay();
    updateBackfireUI();

    addTrialLog(
      `审判庭就绪！开局裁定：<strong>${esc(shared.victim)}</strong> 采取【<strong>${esc(trial.prescription.posture)}</strong>】姿态，由 <strong>${esc(shared.master)}</strong> 执【<strong>${esc(trial.prescription.tool.name)}</strong>】主攻【<strong>${esc(trial.prescription.part)}</strong>】。`,
      "gold"
    );

    cancelAnimationFrame(trial.rafId);
    trial.rafId = requestAnimationFrame(animationLoop);

    // 异步尝试本地麦克风（不阻塞画面，无权限自动优雅降级为手动抓笑键）
    connectMicrophone({ userInitiated: false });
  }

  function returnToSetup() {
    trial.activeScreen = "setup";
    setTrialRunning(false);
    cancelAnimationFrame(trial.rafId);
    stopMicrophone();
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadSetupForm();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- 四连轮盘重裁（调用 Biomech.drawCombo） ---------------- */
  async function handleWheelRedraw() {
    const wasRunning = trial.running;
    setTrialRunning(false);
    trial.modalPaused = true;

    try {
      if (typeof Biomech.drawCombo === "function") {
        const res = await Biomech.drawCombo(1, {
          withPosture: true,
          title: "寂静审判 · 刑具定姿重裁",
        });
        if (res && res.tool) {
          trial.prescription = {
            posture: res.posture || trial.prescription.posture,
            part: res.part || "脚心",
            tool: res.tool,
          };
          renderPrescriptionUI("命运四连轮盘裁决已生效！");
          addTrialLog(
            `四连轮盘新裁定：【<strong>${esc(trial.prescription.posture)}</strong>】 × 【<strong>${esc(trial.prescription.part)}</strong>】 × 【<strong>${esc(trial.prescription.tool.name)}</strong>】！`,
            "gold"
          );
        }
      } else {
        trial.prescription = drawInstantCompatibleCombo(trial.prescription.posture);
        renderPrescriptionUI("已重新抽取兼容处刑组合。");
      }
    } finally {
      trial.modalPaused = false;
      if (wasRunning) setTrialRunning(true);
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindHoldButton(el, onStateChange) {
    if (!el) return;
    const engage = (e) => {
      if (e.cancelable) e.preventDefault();
      el.classList.add("holding");
      onStateChange(true);
    };
    const release = () => {
      if (!el.classList.contains("holding")) return;
      el.classList.remove("holding");
      onStateChange(false);
    };
    el.addEventListener("pointerdown", engage);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
  }

  function initEvents() {
    if (typeof Biomech.initAmbientCanvas === "function") {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }
    syncSoundButtons();
    loadSetupForm();

    $("#btn-sound-setup").addEventListener("click", handleSoundToggle);
    $("#btn-sound").addEventListener("click", handleSoundToggle);

    $("#btn-swap-roles").addEventListener("click", () => {
      AudioFX.tick();
      const v = $("#input-victim").value;
      $("#input-victim").value = $("#input-master").value;
      $("#input-master").value = v;
      persistSetup();
    });

    ["#input-victim", "#input-master", "#input-win-reward"].forEach((sel) => {
      $(sel).addEventListener("input", persistSetup);
    });
    $("#select-penalty").addEventListener("change", persistSetup);
    $("#input-backfire").addEventListener("change", persistSetup);

    $$("#duration-options .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setActiveOptionCard("#duration-options", btn.dataset.value);
        persistSetup();
      });
    });

    $$("#sens-options .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setActiveOptionCard("#sens-options", btn.dataset.value);
        persistSetup();
      });
    });

    $("#btn-start").addEventListener("click", startTrialSession);
    $("#btn-back-setup").addEventListener("click", () => {
      AudioFX.tick();
      returnToSetup();
    });
    $("#btn-surrender").addEventListener("click", handleSurrenderClick);

    $("#btn-toggle-trial").addEventListener("click", () => {
      AudioFX.ensure();
      AudioFX.ding();
      setTrialRunning(!trial.running);
      addTrialLog(trial.running ? "审判沙漏开始倒数！严禁漏笑！" : "审判沙漏已暂停整备。");
    });

    $("#btn-manual-breach").addEventListener("click", () => {
      AudioFX.ensure();
      triggerLaughBreach("manual");
    });

    bindHoldButton($("#btn-hold-exempt"), (holding) => {
      trial.exemptHeld = holding;
      $("#exempt-shield-banner").hidden = !holding;
      if (holding) AudioFX.tick();
      syncZoneBadges();
      updateBackfireUI();
    });

    bindHoldButton($("#btn-hold-amber"), (holding) => {
      trial.manualAmberHeld = holding;
      if (holding && !trial.running) setTrialRunning(true);
    });

    $("#btn-calibrate").addEventListener("click", runNoiseCalibration);
    $("#btn-mic-retry").addEventListener("click", () => {
      AudioFX.tick();
      connectMicrophone({ userInitiated: true });
    });

    $("#btn-quick-swap").addEventListener("click", () => {
      AudioFX.wheelTick();
      trial.prescription = drawInstantCompatibleCombo(trial.prescription.posture);
      renderPrescriptionUI("已闪电切换新一组物理兼容配置！");
      addTrialLog(
        `闪电换组：【${esc(trial.prescription.posture)}】 × 【${esc(trial.prescription.part)}】 × 【${esc(trial.prescription.tool.name)}】。`
      );
    });

    $("#btn-wheel-draw").addEventListener("click", handleWheelRedraw);

    $("#btn-restart-trial").addEventListener("click", () => {
      AudioFX.tick();
      setTrialRunning(false);
      trial.totalSec = cfg.durationSec;
      trial.remainingSec = cfg.durationSec;
      trial.coldStreakSec = 0;
      trial.currentPokerSec = 0;
      updateChronoDisplay();
      updateBackfireUI();
      addTrialLog("本轮审判沙漏已重置至初始时长。");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEvents);
  } else {
    initEvents();
  }
})();
