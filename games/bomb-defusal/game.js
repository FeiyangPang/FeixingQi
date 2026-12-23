"use strict";

/* ==========================================================================
 *  红蓝生死线 · 秘境拆弹箱 (La Plume d'Or · Edition VI)
 *  零算术三维感官排爆：方位色泽线索 × 紫外紫光荧光探照 × 电流声学听诊
 * ========================================================================== */

(function () {
  const SLUG = "bomb-defusal";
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
    wireSnip: () => {},
    alarmBeep: () => {},
    tone: () => {},
    noise: () => {},
    toggle() { this.enabled = !this.enabled; return this.enabled; },
  };
  const haptic = LP.haptic || ((p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} });
  const ProfileStore = LP.ProfileStore;
  const Biomech = LP.Biomech;

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- 8 色高定编织导线库 ---------------- */
  const WIRE_PALETTE = [
    { id: "crimson",  name: "绯红导线", main: "#e54668", dark: "#7d142c", sheen: "#ffb8c7" },
    { id: "sapphire", name: "宝蓝导线", main: "#4e90ea", dark: "#193f7a", sheen: "#bad8ff" },
    { id: "gold",     name: "香槟金线", main: "#e2be72", dark: "#7c5b1d", sheen: "#fff3d1" },
    { id: "amethyst", name: "紫罗兰线", main: "#a67bf4", dark: "#4b278c", sheen: "#e5d6ff" },
    { id: "emerald",  name: "翡翠绿线", main: "#33ba8b", dark: "#11593f", sheen: "#aef8dd" },
    { id: "rose",     name: "蔷薇粉线", main: "#eb7ba7", dark: "#7f284b", sheen: "#ffd6e6" },
    { id: "silver",   name: "秘银导线", main: "#cad4e3", dark: "#586475", sheen: "#ffffff" },
    { id: "copper",   name: "赤铜导线", main: "#dd8550", dark: "#743714", sheen: "#ffd5ba" },
  ];

  /* ---------------- 4 类紫外隐形荧光暗记 ---------------- */
  const UV_MARKS = {
    crown: {
      name: "皇冠荧光暗记",
      short: "皇冠暗记",
      svg: `<path d="M-11 7 L-8 -5 L-3 1 L0 -8 L3 1 L8 -5 L11 7 Z" fill="rgba(167,252,238,0.25)" stroke="#8ef9f3" stroke-width="1.8" stroke-linejoin="round"/><line x1="-10" y1="10" x2="10" y2="10" stroke="#d8b4ff" stroke-width="1.8" stroke-linecap="round"/>`,
    },
    feather: {
      name: "金羽荧光暗记",
      short: "金羽暗记",
      svg: `<path d="M9 -9 C2 -8 -4 -2 -7 6 L-10 11 M9 -9 C8 -1 3 5 -5 7" fill="none" stroke="#8ef9f3" stroke-width="1.9" stroke-linecap="round"/><path d="M4 -3 L-2 -1 M1 2 L-4 3" stroke="#d8b4ff" stroke-width="1.5" stroke-linecap="round"/>`,
    },
    lock: {
      name: "枷锁荧光暗记",
      short: "枷锁暗记",
      svg: `<rect x="-8" y="-1" width="16" height="12" rx="2.5" fill="rgba(216,180,255,0.2)" stroke="#8ef9f3" stroke-width="1.8"/><path d="M-4.5 -1 V-5 A4.5 4.5 0 0 1 4.5 -5 V-1" fill="none" stroke="#d8b4ff" stroke-width="1.8"/><circle cx="0" cy="5" r="1.6" fill="#8ef9f3"/>`,
    },
    decoy: {
      name: "诱饵星芒暗记",
      short: "诱饵暗记",
      svg: `<circle cx="0" cy="0" r="8.5" fill="rgba(216,180,255,0.16)" stroke="#d8b4ff" stroke-width="1.6" stroke-dasharray="3 2"/><path d="M-5 -5 L5 5 M5 -5 L-5 5" stroke="#8ef9f3" stroke-width="1.9" stroke-linecap="round"/>`,
    },
  };

  /* ---------------- 3 类电流听诊声学特征 ---------------- */
  const CURRENT_TYPES = {
    harmonic: { name: "谐波平稳", short: "平稳", baseAngle: 0, color: "#5ee3a8", desc: "谐波平稳微鸣（45 μA 稳态安全谐振）" },
    surge:    { name: "高频躁动", short: "躁动", baseAngle: 56, color: "#ff6b8b", desc: "高频躁动爆裂（91 μA 危险电弧杂音）" },
    pulse:    { name: "断续脉冲", short: "脉冲", baseAngle: -52, color: "#e6aa4c", desc: "断续跳变脉冲（间歇诱饵触发电流）" },
  };

  /* ---------------- 4 类机关陷阱效果 ---------------- */
  const TRAP_FLAVORS = {
    crimson_cruel: {
      name: "绯红重刑引信",
      tag: "极刑重雷",
      desc: "触发高残忍度重刑机关！器具残忍度提升且时长上浮。",
    },
    violet_interrogate: {
      name: "紫罗兰真言引信",
      tag: "羞耻拷问",
      desc: "触发真言神经毒雾！须边承受 30 秒挠痒干扰边如实回答拷问。",
    },
    gold_posture: {
      name: "暗金定姿锁线",
      tag: "定姿枷锁",
      desc: "触发暗金拘束锁链！强制锁定高暴露受刑姿态并当场领罚。",
    },
    rapid_clock: {
      name: "急促夺秒引信",
      tag: "起爆加速",
      desc: "触发短路夺秒机关！辉光管起爆倒计时骤减 25 秒！",
    },
  };

  /* ---------------- 全局设置与运行态 ---------------- */
  const DEFAULT_ULTIMATE =
    "认输者将被【彻底拘束】，由司刑指挥官任选器具库中的所有道具，不限部位与时长自由行刑，直到指挥官满意为止。";

  let config = {
    victim: "宝贝",
    master: "主人",
    wireMode: "5-1", // "5-1" | "6-2" | "8-2"
    timeMode: 120,   // 180 | 120 | 0
    winReward: "拆弹成功：对方请客大餐一顿",
    ultimate: DEFAULT_ULTIMATE,
  };

  let state = {
    active: false,
    over: false,
    busy: false,
    wireCount: 5,
    fuseTotal: 1,
    fusesCut: 0,
    wires: [],
    clues: [],
    activeTool: "uv", // "uv" | "stetho" | "cutter"
    uvPos: { x: 380, y: 200, active: true },
    probedWireId: null,
    lockedPosture: "",
    timeLeft: 120,
    timed: true,
    timerId: null,
    oscRaf: null,
    oscPhase: 0,
    snipHold: null, // { wireId, startTs, rafId, x, y }
    sparks: [],
    sparkRaf: null,
  };

  /* ---------------- 工具函数 ---------------- */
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

  function isModalOpen() {
    const ov = $("#modal-overlay");
    return !!(ov && ov.classList.contains("active"));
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
      const savedGame = ProfileStore.loadGame(SLUG, {
        wireMode: "5-1",
        timeMode: 120,
        winReward: "拆弹成功：对方请客大餐一顿",
      });
      if (savedGame.wireMode) config.wireMode = savedGame.wireMode;
      if (savedGame.timeMode !== undefined) config.timeMode = Number(savedGame.timeMode);
      if (typeof savedGame.winReward === "string" && savedGame.winReward.trim()) {
        config.winReward = savedGame.winReward;
      }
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
    const rw = ($("#input-win-reward").value || "").trim() || "拆弹成功：对方请客大餐一顿";
    config.winReward = rw;
    if (ProfileStore) {
      ProfileStore.saveGame(SLUG, {
        wireMode: config.wireMode,
        timeMode: config.timeMode,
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

    $$("#wire-mode-group .preset-card").forEach((btn) => {
      const on = btn.dataset.wireMode === config.wireMode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", String(on));
    });

    $$("#time-mode-group .preset-card").forEach((btn) => {
      const on = Number(btn.dataset.timeMode) === Number(config.timeMode);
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

    const [wc, fc] = config.wireMode.split("-").map(Number);
    $("#sum-wires").textContent = `${wc} 根导线 · ${fc} 根真引信`;
    $("#sum-timer").textContent =
      config.timeMode === 0 ? "无倒计时 · 纯推理" : `${config.timeMode} 秒倒数`;

    if (ProfileStore) {
      const sh = ProfileStore.loadShared();
      const tCount = (sh.tools ? sh.tools.length : 6) + (sh.massager ? 1 : 0) + (sh.spank ? 1 : 0);
      $("#sum-tools").textContent = `${tCount} 件器具 · ${sh.postures ? sh.postures.length : 26} 姿态`;
    }
    const rw = ($("#input-win-reward").value || "").trim() || "拆弹成功：对方请客大餐一顿";
    $("#sum-reward").textContent = rw.length > 14 ? rw.slice(0, 14) + "…" : rw;
  }

  function syncSoundButtons() {
    const mode = AudioFX.enabled ? "on" : "off";
    ["#btn-sound-setup", "#btn-sound"].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute("data-sound", mode);
    });
  }

  /* ---------------- 零算术唯一解线索与导线生成引擎 ---------------- */
  function buildBriefcaseRound() {
    const [wireCount, fuseTotal] = config.wireMode.split("-").map(Number);
    state.wireCount = wireCount;
    state.fuseTotal = fuseTotal;
    state.fusesCut = 0;
    state.lockedPosture = "";
    state.probedWireId = null;

    // 1. 抽取本局导线色系（确保红、蓝、香槟金、紫罗兰经典四色在列）
    const coreFour = WIRE_PALETTE.slice(0, 4);
    const extras = shuffle(WIRE_PALETTE.slice(4)).slice(0, Math.max(0, wireCount - 4));
    const chosenColors = shuffle([...coreFour, ...extras]).slice(0, wireCount);

    // SVG 几何参数（viewBox 760 x 400）
    const padTop = wireCount >= 8 ? 38 : wireCount === 6 ? 50 : 58;
    const padBot = 400 - padTop;
    const stepY = (padBot - padTop) / (wireCount - 1);

    const wires = chosenColors.map((col, idx) => {
      const yL = Math.round(padTop + idx * stepY);
      // 右侧端子轻微错位制造真实精密密码箱弧线感，但不交叉混乱以保证手机触控绝对精准
      const yOffset = ((idx % 2 === 0 ? 1 : -1) * (6 + (idx % 3) * 4));
      const yR = Math.max(32, Math.min(368, yL + yOffset));
      const c1y = yL + (idx % 2 === 0 ? -18 : 18);
      const c2y = yR + (idx % 2 === 0 ? 16 : -16);
      const uvT = 0.28 + ((idx * 0.17) % 0.44); // 隐形荧光暗记散布在导线不同横向区段，需拖动紫光灯搜寻！
      const pt = evalCubicBezier(86, yL, 270, c1y, 490, c2y, 674, yR, uvT);

      return {
        id: idx,
        slotLabel: `0${idx + 1}`,
        color: col,
        yL,
        yR,
        c1y,
        c2y,
        uvX: Math.round(pt.x),
        uvY: Math.round(pt.y),
        isFuse: false,
        passPos: false,
        uvMark: "decoy",
        current: "surge",
        trapFlavor: "crimson_cruel",
        cut: false,
        cutX: 380,
        cutY: yL,
        disabledTrap: false,
        uvSeen: false,
        ampSeen: false,
        userMark: 0, // 0: 无, 1: 疑为真引信, 2: 疑为陷阱
      };
    });

    // 2. 构造第 1 条线索（方位 / 邻接色泽铁律 —— 零数学！）
    const posVariant = rand(2);
    let cluePosHtml = "";
    if (posVariant === 0) {
      // 内侧线槽铁律：首尾两端绝非真引信
      wires.forEach((w, i) => {
        w.passPos = i > 0 && i < wireCount - 1;
      });
      cluePosHtml = `方位铁律：真引信<b>绝不位于最顶与最底两端外侧</b>（首尾两槽必为诱饵机关）。`;
    } else {
      // 排除最顶槽 + 排除某两种特定颜色
      const nonTopIndices = wires.filter((_, i) => i > 0).map((w) => w.id);
      const preFuses = shuffle(nonTopIndices).slice(0, fuseTotal);
      const nonFusePool = wires.filter((w) => !preFuses.includes(w.id) && w.id > 0);
      const bannedColors = shuffle(nonFusePool).slice(0, 2).map((w) => w.color);
      const bannedIds = new Set(bannedColors.map((c) => c.id));
      wires.forEach((w, i) => {
        w.passPos = i > 0 && !bannedIds.has(w.color.id);
      });
      cluePosHtml = `表观铁律：真引信<b>不在最顶端第一槽</b>，且绝缘编织层<b>绝非【${esc(bannedColors[0].name)}】或【${esc(bannedColors[1].name)}】</b>。`;
    }

    const posCandidates = wires.filter((w) => w.passPos);
    const chosenFuses = shuffle(posCandidates).slice(0, fuseTotal);
    const fuseSet = new Set(chosenFuses.map((w) => w.id));
    wires.forEach((w) => {
      w.isFuse = fuseSet.has(w.id);
    });

    // 3. 构造第 2 条线索（紫外紫光荧光暗记）
    const targetUV = rand(2) === 0 ? "crown" : "feather";
    const otherUVs = Object.keys(UV_MARKS).filter((k) => k !== targetUV);

    // 真引信全部赋予 targetUV
    wires.forEach((w) => {
      if (w.isFuse) w.uvMark = targetUV;
    });

    // 在同样满足方位铁律的非真引信中，故意安排 1~2 根也带有 targetUV（迫使玩家必须用电流听诊器做最终甄别！）
    const posDecoys = shuffle(wires.filter((w) => w.passPos && !w.isFuse));
    const uvDecoyCount = Math.min(posDecoys.length, wireCount >= 6 ? 2 : 1);
    posDecoys.forEach((w, idx) => {
      w.uvMark = idx < uvDecoyCount ? targetUV : pick(otherUVs);
    });

    // 在不满足方位铁律的外侧导线中，也随机给 1 根赋予 targetUV（防止仅靠紫光灯盲剪而不看方位铭牌）
    const outDecoys = shuffle(wires.filter((w) => !w.passPos));
    outDecoys.forEach((w, idx) => {
      w.uvMark = idx === 0 ? targetUV : pick(otherUVs);
    });

    const clueUvHtml = `紫光铁律：用<b>紫外紫光灯</b>扫掠线束时，真引信表面必浮现隐形<b>【${UV_MARKS[targetUV].name}】</b>。`;

    // 4. 构造第 3 条线索（电流听诊声学特征）
    wires.forEach((w) => {
      if (w.isFuse) {
        w.current = "harmonic";
      } else if (w.passPos && w.uvMark === targetUV) {
        // 关键唯一解锁：同时满足前两条线索的伪装诱饵，电流必为躁动或脉冲！
        w.current = rand(2) === 0 ? "surge" : "pulse";
      } else {
        // 其余已由方位或紫光排除的导线中，随机混入谐波平稳以防只听电流盲剪
        w.current = rand(3) === 0 ? "harmonic" : rand(2) === 0 ? "surge" : "pulse";
      }
    });

    const clueAmpHtml = `听诊铁律：接入<b>电流听诊器</b>时，真引信指针稳居绿金区呈<b>【谐波平稳】</b>低鸣；躁动或脉冲皆为炸雷！`;

    // 5. 为所有非真引信分配丰富刺激的陷阱类型
    const trapPool = shuffle([
      "crimson_cruel",
      "violet_interrogate",
      "gold_posture",
      "rapid_clock",
      "crimson_cruel",
      "violet_interrogate",
      "rapid_clock",
    ]);
    let tCursor = 0;
    wires.forEach((w) => {
      if (w.isFuse) return;
      // 若导线颜色恰好吻合经典陷阱色则优先贴合直觉风味
      if (w.color.id === "crimson") w.trapFlavor = "crimson_cruel";
      else if (w.color.id === "amethyst") w.trapFlavor = "violet_interrogate";
      else if (w.color.id === "gold") w.trapFlavor = "gold_posture";
      else {
        w.trapFlavor = trapPool[tCursor % trapPool.length];
        tCursor++;
      }
    });

    // 6. 唯一解自检断言
    const solved = wires.filter(
      (w) => w.passPos && w.uvMark === targetUV && w.current === "harmonic"
    );
    if (solved.length !== fuseTotal || solved.some((w) => !w.isFuse)) {
      // 万一异常兜底修正
      wires.forEach((w) => {
        if (!w.isFuse && w.passPos && w.uvMark === targetUV) w.current = "surge";
      });
    }

    state.wires = wires;
    state.clues = [
      { badge: "I", cls: "pos", html: cluePosHtml },
      { badge: "II", cls: "uv", html: clueUvHtml },
      { badge: "III", cls: "amp", html: clueAmpHtml },
    ];
  }

  function evalCubicBezier(x0, y0, x1, y1, x2, y2, x3, y3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * x0 + 3 * uu * t * x1 + 3 * u * tt * x2 + ttt * x3,
      y: uuu * y0 + 3 * uu * t * y1 + 3 * u * tt * y2 + ttt * y3,
    };
  }

  /* ---------------- 渲染情报铭牌、导线舱与勘验手札 ---------------- */
  function renderClues() {
    const ul = $("#clue-list");
    ul.innerHTML = state.clues
      .map(
        (c) =>
          `<li class="clue-item">` +
          `<span class="clue-badge ${c.cls}">${c.badge}</span>` +
          `<span>${c.html}</span>` +
          `</li>`
      )
      .join("");
    $("#intel-count-badge").textContent =
      state.fuseTotal === 1
        ? "满足全部 3 条铁律即为唯一真引信"
        : `满足全部 3 条铁律的 ${state.fuseTotal} 根导线皆为真引信`;
  }

  function renderWiresSVG() {
    const svg = $("#wires-svg");
    const uvActive = state.activeTool === "uv";
    const ux = state.uvPos.x;
    const uy = state.uvPos.y;

    let defsHtml = `
      <defs>
        <linearGradient id="brassRailGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#5d441b"/>
          <stop offset="45%" stop-color="#d8b36a"/>
          <stop offset="75%" stop-color="#fff0c7"/>
          <stop offset="100%" stop-color="#6d5020"/>
        </linearGradient>
        <radialGradient id="uvMaskGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
          <stop offset="68%" stop-color="#ffffff" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="uvHaloGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#c39bff" stop-opacity="0.34"/>
          <stop offset="55%" stop-color="#7c3aed" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#4c1d95" stop-opacity="0"/>
        </radialGradient>
        <mask id="uvSpotlightMask">
          <rect x="0" y="0" width="760" height="400" fill="#000000"/>
          <circle id="uv-mask-circle" cx="${ux}" cy="${uy}" r="${uvActive ? 74 : 0}" fill="url(#uvMaskGrad)"/>
        </mask>
      </defs>
    `;

    // 背景丝绒格纹与左右黄铜汇流排
    let bgHtml = `
      <g class="bay-chassis">
        <rect x="14" y="12" width="732" height="376" rx="14" fill="none" stroke="rgba(212,175,106,0.16)" stroke-width="1"/>
        <!-- 左黄铜端子排 -->
        <rect x="34" y="20" width="46" height="360" rx="8" fill="url(#brassRailGrad)" opacity="0.92"/>
        <rect x="38" y="24" width="38" height="352" rx="6" fill="#171221" stroke="rgba(237,212,155,0.45)" stroke-width="1"/>
        <!-- 右黄铜端子排 -->
        <rect x="680" y="20" width="46" height="360" rx="8" fill="url(#brassRailGrad)" opacity="0.92"/>
        <rect x="684" y="24" width="38" height="352" rx="6" fill="#171221" stroke="rgba(237,212,155,0.45)" stroke-width="1"/>
      </g>
    `;

    let wiresHtml = "";
    let uvSecretsHtml = "";

    state.wires.forEach((w) => {
      const isSelected = state.probedWireId === w.id;
      const cls = [
        "wire-group",
        isSelected ? "selected" : "",
        w.disabledTrap ? "locked-safe" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const ledColor = w.cut
        ? w.isFuse
          ? "#36d698"
          : "#ff4d73"
        : w.disabledTrap
        ? "#e5b85c"
        : "#6e657a";

      // 左右接线柱与编号
      const terminals = `
        <g class="wire-terminals">
          <text x="51" y="${w.yL + 4}" fill="#edd49b" font-size="11" font-weight="700" text-anchor="middle" font-family="Cormorant Garamond, serif">${w.slotLabel}</text>
          <circle cx="82" cy="${w.yL}" r="7.5" fill="#231b30" stroke="#e5c176" stroke-width="2"/>
          <circle cx="82" cy="${w.yL}" r="3" fill="${ledColor}"/>
          <circle cx="678" cy="${w.yR}" r="7.5" fill="#231b30" stroke="#e5c176" stroke-width="2"/>
          <circle cx="703" cy="${w.yR}" r="4.2" fill="${ledColor}"/>
        </g>
      `;

      let cableBody = "";
      if (!w.cut) {
        const d = `M 84 ${w.yL} C 270 ${w.c1y}, 490 ${w.c2y}, 676 ${w.yR}`;
        cableBody = `
          <path d="${d}" fill="none" stroke="rgba(0,0,0,0.65)" stroke-width="15" stroke-linecap="round" transform="translate(0, 5)"/>
          <path d="${d}" fill="none" stroke="${w.color.dark}" stroke-width="12.5" stroke-linecap="round"/>
          <path class="wire-main-stroke" d="${d}" fill="none" stroke="${w.color.main}" stroke-width="9.5" stroke-linecap="round"/>
          <path d="${d}" fill="none" stroke="${w.color.sheen}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="14 10" opacity="0.62" transform="translate(0, -2)"/>
          <path class="wire-hit-path" data-wire-id="${w.id}" d="${d}" fill="none" stroke="transparent" stroke-width="32" stroke-linecap="round"/>
        `;
      } else {
        // 已剪断：左右两截弹开回缩并露出铜芯火花痕迹
        const cx = Math.max(175, Math.min(585, w.cutX));
        const cy = w.cutY;
        const gap = 22;
        const leftEndX = cx - gap;
        const leftEndY = cy - 11;
        const rightStartX = cx + gap;
        const rightStartY = cy + 11;
        const dLeft = `M 84 ${w.yL} Q ${(84 + leftEndX) / 2} ${w.c1y - 8}, ${leftEndX} ${leftEndY}`;
        const dRight = `M ${rightStartX} ${rightStartY} Q ${(rightStartX + 676) / 2} ${w.c2y + 8}, 676 ${w.yR}`;
        const statusTag = w.isFuse ? "真引信已断" : "已爆陷阱";
        const tagStroke = w.isFuse ? "#47d99e" : "#ff5f82";

        cableBody = `
          <path d="${dLeft}" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="13" stroke-linecap="round" transform="translate(0, 4)"/>
          <path d="${dLeft}" fill="none" stroke="${w.color.dark}" stroke-width="11" stroke-linecap="round"/>
          <path d="${dLeft}" fill="none" stroke="${w.color.main}" stroke-width="8.2" stroke-linecap="round"/>
          <!-- 左裸露铜芯 -->
          <path d="M ${leftEndX} ${leftEndY} l 7 -3 M ${leftEndX} ${leftEndY} l 8 1 M ${leftEndX} ${leftEndY} l 6 4" stroke="#ffd28a" stroke-width="1.6" stroke-linecap="round"/>

          <path d="${dRight}" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="13" stroke-linecap="round" transform="translate(0, 4)"/>
          <path d="${dRight}" fill="none" stroke="${w.color.dark}" stroke-width="11" stroke-linecap="round"/>
          <path d="${dRight}" fill="none" stroke="${w.color.main}" stroke-width="8.2" stroke-linecap="round"/>
          <!-- 右裸露铜芯 -->
          <path d="M ${rightStartX} ${rightStartY} l -7 -4 M ${rightStartX} ${rightStartY} l -8 0 M ${rightStartX} ${rightStartY} l -6 4" stroke="#ffd28a" stroke-width="1.6" stroke-linecap="round"/>

          <g transform="translate(${cx}, ${cy})">
            <rect x="-38" y="-11" width="76" height="22" rx="11" fill="rgba(12,9,18,0.92)" stroke="${tagStroke}" stroke-width="1.2"/>
            <text x="0" y="4" fill="${tagStroke}" font-size="10.5" font-weight="700" text-anchor="middle" font-family="Noto Sans SC, sans-serif">${statusTag}</text>
          </g>
        `;
      }

      // 肉偿换情报封锁卡扣
      let clampBadge = "";
      if (w.disabledTrap && !w.cut) {
        clampBadge = `
          <g transform="translate(380, ${Math.round((w.yL + w.yR) / 2)})">
            <rect x="-54" y="-12" width="108" height="24" rx="12" fill="#14101e" stroke="#e5c176" stroke-width="1.4"/>
            <text x="0" y="4" fill="#ffe3a3" font-size="10.8" font-weight="700" text-anchor="middle" font-family="Noto Sans SC, sans-serif">司刑封锁 · 陷阱排除</text>
          </g>
        `;
      }

      // 听诊探针环
      let stethoRing = "";
      if (state.activeTool === "stetho" && isSelected && !w.cut) {
        const mid = evalCubicBezier(84, w.yL, 270, w.c1y, 490, w.c2y, 676, w.yR, 0.5);
        stethoRing = `
          <g transform="translate(${mid.x.toFixed(1)}, ${mid.y.toFixed(1)})" pointer-events="none">
            <circle cx="0" cy="0" r="17" fill="rgba(14,24,20,0.78)" stroke="#5ee3a8" stroke-width="2"/>
            <circle cx="0" cy="0" r="23" fill="none" stroke="rgba(94,227,168,0.4)" stroke-width="1.2" stroke-dasharray="4 3"/>
            <circle cx="0" cy="0" r="4.5" fill="#9ef7d4"/>
          </g>
        `;
      }

      wiresHtml += `<g class="${cls}" data-wire-group="${w.id}">${terminals}${cableBody}${clampBadge}${stethoRing}</g>`;

      // 紫外隐形荧光图层（仅在 mask 光斑内显影！）
      if (!w.cut) {
        const d = `M 84 ${w.yL} C 270 ${w.c1y}, 490 ${w.c2y}, 676 ${w.yR}`;
        const mark = UV_MARKS[w.uvMark];
        uvSecretsHtml += `
          <g pointer-events="none">
            <path d="${d}" fill="none" stroke="#a855f7" stroke-width="3" stroke-dasharray="5 9" opacity="0.7"/>
            <g transform="translate(${w.uvX}, ${w.uvY})">
              <circle cx="0" cy="0" r="19" fill="rgba(22, 10, 42, 0.88)" stroke="#c084fc" stroke-width="1.5"/>
              ${mark.svg}
              <text x="0" y="29" fill="#e9d5ff" font-size="10.5" font-weight="700" text-anchor="middle" font-family="Noto Sans SC, sans-serif">${mark.short}</text>
            </g>
          </g>
        `;
      }
    });

    // 紫光灯束外圈光晕 + 剪线钳长按蓄力环图层
    const uvOverlayHtml = `
      <g id="uv-beam-visual" pointer-events="none" style="display:${uvActive ? "block" : "none"}">
        <circle id="uv-halo-circle" cx="${ux}" cy="${uy}" r="84" fill="url(#uvHaloGrad)"/>
        <circle id="uv-ring-circle" cx="${ux}" cy="${uy}" r="73" fill="none" stroke="rgba(198,162,255,0.68)" stroke-width="1.6" stroke-dasharray="6 4"/>
      </g>
      <g id="uv-masked-layer" mask="url(#uvSpotlightMask)" pointer-events="none">
        ${uvSecretsHtml}
      </g>
      <g id="cutter-progress-layer" pointer-events="none"></g>
    `;

    svg.innerHTML = defsHtml + bgHtml + wiresHtml + uvOverlayHtml;
  }

  function renderWireNotes() {
    const list = $("#wire-notes-list");
    list.innerHTML = state.wires
      .map((w) => {
        const tags = [];
        if (w.cut) {
          tags.push(
            w.isFuse
              ? `<span class="mini-tag ok">真引信已断</span>`
              : `<span class="mini-tag bad">已爆陷阱</span>`
          );
        } else if (w.disabledTrap) {
          tags.push(`<span class="mini-tag ok">已封锁排除</span>`);
        } else {
          if (w.uvSeen) {
            tags.push(`<span class="mini-tag uv">${UV_MARKS[w.uvMark].short}</span>`);
          }
          if (w.ampSeen) {
            const c = CURRENT_TYPES[w.current];
            const cls = w.current === "harmonic" ? "ok" : "bad";
            tags.push(`<span class="mini-tag ${cls}">电流${c.short}</span>`);
          }
          const markLabel =
            w.userMark === 1 ? "拟剪" : w.userMark === 2 ? "避雷" : "标疑";
          const markCls =
            w.userMark === 1
              ? "marked-fuse"
              : w.userMark === 2
              ? "marked-trap"
              : "";
          tags.push(
            `<button type="button" class="btn-mark-suspect ${markCls}" data-mark-wire="${w.id}">${markLabel}</button>`
          );
        }

        return (
          `<div class="wire-note-row">` +
          `<div class="wire-note-left">` +
          `<span class="wire-swatch" style="background:${w.color.main}"></span>` +
          `<span class="wire-note-name">#${w.slotLabel} ${esc(w.color.name)}</span>` +
          `</div>` +
          `<div class="wire-note-tags">${tags.join("")}</div>` +
          `</div>`
        );
      })
      .join("");

    list.querySelectorAll("[data-mark-wire]").forEach((btn) => {
      btn.onclick = () => {
        const id = Number(btn.dataset.markWire);
        const w = state.wires[id];
        if (!w || w.cut || w.disabledTrap) return;
        w.userMark = (w.userMark + 1) % 3;
        AudioFX.tick();
        renderWireNotes();
      };
    });

    // 更新肉偿换情报按钮可用状态
    const remainingTraps = state.wires.filter((w) => !w.isFuse && !w.cut && !w.disabledTrap);
    const sacBtn = $("#btn-sacrifice-intel");
    if (sacBtn) {
      sacBtn.disabled = state.over || remainingTraps.length === 0;
      sacBtn.querySelector("span").textContent =
        remainingTraps.length === 0
          ? "全部陷阱线均已排除"
          : `肉偿换情报（30秒试炼 → 排除1陷阱）`;
    }
  }

  function syncHUD() {
    $("#header-players").textContent = `${config.victim} · ${config.master}`;
    $("#fuse-progress-badge").textContent = `真引信 ${state.fusesCut} / ${state.fuseTotal}`;
    const pBadge = $("#posture-lock-badge");
    if (state.lockedPosture) {
      pBadge.hidden = false;
      pBadge.textContent = `定姿枷锁 · ${state.lockedPosture}`;
    } else {
      pBadge.hidden = true;
    }
  }

  /* ---------------- 辉光管起爆钟控制 ---------------- */
  function renderNixieClock() {
    const housing = $("#nixie-housing");
    const pill = $("#nixie-state-pill");

    if (!state.timed) {
      $("#nx-m1").textContent = "-";
      $("#nx-m2").textContent = "-";
      $("#nx-s1").textContent = "-";
      $("#nx-s2").textContent = "-";
      housing.classList.remove("urgent");
      pill.textContent = "PURE LOGIC";
      pill.className = "nixie-state-pill untimed";
      $("#nixie-sub").textContent = "无倒计时模式 · 从容勘验每一根导线";
      return;
    }

    const sec = Math.max(0, state.timeLeft);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    const ms = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    $("#nx-m1").textContent = ms[0];
    $("#nx-m2").textContent = ms[1];
    $("#nx-s1").textContent = ss[0];
    $("#nx-s2").textContent = ss[1];

    if (state.over && state.fusesCut >= state.fuseTotal) {
      housing.classList.remove("urgent");
      housing.classList.add("disarmed");
      pill.textContent = "DISARMED";
      pill.className = "nixie-state-pill safe";
      $("#nixie-sub").textContent = "引信已彻底切断 · 拆弹成功";
    } else {
      housing.classList.remove("disarmed");
      const urgent = sec <= 30;
      housing.classList.toggle("urgent", urgent);
      pill.textContent = urgent ? "CRITICAL" : "ARMED";
      pill.className = "nixie-state-pill armed";
      $("#nixie-sub").textContent = isModalOpen()
        ? "现实行刑中 · 起爆钟已自动挂起"
        : urgent
        ? "警报！剩余不足 30 秒，速做决断！"
        : "弹窗行刑期间起爆钟自动挂起";
    }
  }

  function startCountdown() {
    stopCountdown();
    renderNixieClock();
    if (!state.timed) return;

    state.timerId = setInterval(() => {
      if (!state.active || state.over) return;
      if (state.busy || isModalOpen()) {
        renderNixieClock();
        return;
      }
      state.timeLeft--;
      renderNixieClock();

      if (state.timeLeft <= 10 && state.timeLeft > 0) {
        AudioFX.alarmBeep ? AudioFX.alarmBeep() : AudioFX.tick();
      } else if (state.timeLeft <= 30 && state.timeLeft > 10) {
        AudioFX.tick();
      }

      if (state.timeLeft <= 0) {
        stopCountdown();
        handleFullDetonation();
      }
    }, 1000);
  }

  function stopCountdown() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  /* ---------------- 三大排爆工具交互引擎 ---------------- */
  function setActiveTool(tool) {
    cancelSnipHold();
    state.activeTool = tool;
    $("#velvet-bay-wrap").setAttribute("data-tool", tool);

    $$(".brass-tool-tab").forEach((btn) => {
      const on = btn.dataset.tool === tool;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", String(on));
    });

    const dot = $("#active-tool-banner .tool-dot");
    dot.className = `tool-dot ${tool}`;

    const bannerText = $("#tool-instruction-text");
    if (tool === "uv") {
      bannerText.textContent = "紫外紫光灯已开启：在导线上滑动手指或光标，探照绝缘皮隐形荧光暗记";
      $("#readout-value").textContent = "拖动紫光灯束扫过导线，搜寻荧光暗记…";
      checkUvDiscovery(state.uvPos.x, state.uvPos.y, false);
    } else if (tool === "stetho") {
      bannerText.textContent = "电流听诊器已就绪：点选任意未剪断导线，观测指针谐波并聆听电流声";
      $("#readout-value").textContent = "请点选一根导线接入听诊探针…";
    } else {
      bannerText.textContent = "斜口剪线钳已上膛：对准目标导线【按住 0.6 秒】剪断（中途松手可取消）";
      $("#readout-value").textContent = "高危操作：长按目标导线 0.6 秒执行剪切！";
    }

    AudioFX.tick();
    renderWiresSVG();
  }

  function clientToSvgCoords(clientX, clientY) {
    const svg = $("#wires-svg");
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 380, y: 200 };
    const x = ((clientX - rect.left) / rect.width) * 760;
    const y = ((clientY - rect.top) / rect.height) * 400;
    return {
      x: Math.max(20, Math.min(740, x)),
      y: Math.max(16, Math.min(384, y)),
    };
  }

  function updateUvBeamPosition(svgX, svgY, playSound = true) {
    state.uvPos.x = svgX;
    state.uvPos.y = svgY;
    const maskCircle = $("#uv-mask-circle");
    const haloCircle = $("#uv-halo-circle");
    const ringCircle = $("#uv-ring-circle");
    if (maskCircle) {
      maskCircle.setAttribute("cx", svgX.toFixed(1));
      maskCircle.setAttribute("cy", svgY.toFixed(1));
    }
    if (haloCircle) {
      haloCircle.setAttribute("cx", svgX.toFixed(1));
      haloCircle.setAttribute("cy", svgY.toFixed(1));
    }
    if (ringCircle) {
      ringCircle.setAttribute("cx", svgX.toFixed(1));
      ringCircle.setAttribute("cy", svgY.toFixed(1));
    }
    checkUvDiscovery(svgX, svgY, playSound);
  }

  function checkUvDiscovery(svgX, svgY, playSound) {
    let nearest = null;
    let bestDist = 66;
    state.wires.forEach((w) => {
      if (w.cut) return;
      const dx = w.uvX - svgX;
      const dy = w.uvY - svgY;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        nearest = w;
      }
    });

    if (nearest) {
      const mark = UV_MARKS[nearest.uvMark];
      $("#readout-value").textContent = `紫光显影：#${nearest.slotLabel}【${nearest.color.name}】浮现「${mark.name}」`;
      if (!nearest.uvSeen) {
        nearest.uvSeen = true;
        if (playSound) {
          AudioFX.tone(880, 0.09, "sine", 0.06, 0, 1320);
          haptic(12);
        }
        renderWireNotes();
      }
    }
  }

  /* ---- 电流听诊声学合成与表盘动画 ---- */
  function probeWireWithStetho(wire) {
    if (!wire || wire.cut) return;
    state.probedWireId = wire.id;
    const newlySeen = !wire.ampSeen;
    wire.ampSeen = true;

    const info = CURRENT_TYPES[wire.current];
    $("#gauge-wire-tag").textContent = `#${wire.slotLabel} ${wire.color.name}`;
    $("#gauge-wire-tag").style.borderColor = info.color;
    $("#gauge-wire-tag").style.color = info.color;
    $("#readout-value").textContent = `#${wire.slotLabel}【${wire.color.name}】→ ${info.desc}`;

    playStethoAcoustic(wire.current);
    haptic(wire.current === "harmonic" ? 15 : [20, 25, 35]);

    renderWiresSVG();
    if (newlySeen) renderWireNotes();
  }

  function playStethoAcoustic(currentKind) {
    if (!AudioFX.enabled) return;
    if (currentKind === "harmonic") {
      // 纯净温和双频谐振嗡鸣
      AudioFX.tone(220, 0.42, "sine", 0.09, 0, 222);
      AudioFX.tone(330, 0.42, "sine", 0.06, 0.02, 332);
      AudioFX.tone(440, 0.32, "triangle", 0.035, 0.05, 440);
    } else if (currentKind === "surge") {
      // 躁动电火花爆裂杂音
      AudioFX.noise(0.28, 0.11, 0, 1800);
      AudioFX.tone(145, 0.14, "sawtooth", 0.08, 0, 92);
      AudioFX.tone(190, 0.14, "sawtooth", 0.08, 0.13, 76);
    } else {
      // 断续跳变脉冲音
      AudioFX.tone(520, 0.07, "square", 0.055, 0, 480);
      AudioFX.tone(520, 0.07, "square", 0.055, 0.13, 480);
      AudioFX.tone(310, 0.09, "triangle", 0.065, 0.27, 260);
    }
  }

  function startOscilloscopeLoop() {
    if (state.oscRaf) cancelAnimationFrame(state.oscRaf);
    const needle = $("#gauge-needle");
    const oscPath = $("#osc-path");

    function frame() {
      state.oscPhase += 0.16;
      const w = state.probedWireId !== null ? state.wires[state.probedWireId] : null;

      if (!w || w.cut) {
        if (needle) needle.setAttribute("transform", `rotate(-72 120 116)`);
        if (oscPath) {
          oscPath.setAttribute("d", "M 0 19 L 220 19");
          oscPath.setAttribute("stroke", "rgba(212,175,106,0.45)");
        }
      } else {
        const info = CURRENT_TYPES[w.current];
        let angle = info.baseAngle;
        if (w.current === "harmonic") {
          angle += Math.sin(state.oscPhase * 0.6) * 2.2;
        } else if (w.current === "surge") {
          angle += (Math.random() - 0.5) * 22 + Math.sin(state.oscPhase * 2.6) * 7;
        } else {
          const gate = Math.sin(state.oscPhase * 0.85) > 0.15 ? 18 : -10;
          angle += gate;
        }
        angle = Math.max(-74, Math.min(74, angle));
        if (needle) needle.setAttribute("transform", `rotate(${angle.toFixed(1)} 120 116)`);

        // 绘制声波轨迹
        if (oscPath) {
          oscPath.setAttribute("stroke", info.color);
          const pts = [];
          for (let x = 0; x <= 220; x += 6) {
            let y = 19;
            if (w.current === "harmonic") {
              y = 19 + Math.sin(x * 0.08 + state.oscPhase) * 8.5;
            } else if (w.current === "surge") {
              y = 19 + Math.sin(x * 0.22 + state.oscPhase * 2.2) * 9 + (Math.random() - 0.5) * 13;
            } else {
              const pulseOn = Math.sin(x * 0.07 - state.oscPhase * 1.1) > 0.35;
              y = pulseOn ? 19 + Math.sin(x * 0.45) * 11 : 19 + (Math.random() - 0.5) * 1.5;
            }
            pts.push(`${x === 0 ? "M" : "L"} ${x} ${Math.max(3, Math.min(35, y)).toFixed(1)}`);
          }
          oscPath.setAttribute("d", pts.join(" "));
        }
      }
      state.oscRaf = requestAnimationFrame(frame);
    }
    state.oscRaf = requestAnimationFrame(frame);
  }

  /* ---- 斜口剪线钳 0.6s 张力蓄力剪切 ---- */
  const HOLD_DURATION_MS = 600;

  function beginSnipHold(wire, svgX, svgY, clientX, clientY) {
    if (!wire || wire.cut || wire.disabledTrap || state.busy || state.over) return;
    cancelSnipHold();

    const cutX = Math.max(175, Math.min(585, svgX));
    const tApprox = (cutX - 84) / (676 - 84);
    const pt = evalCubicBezier(84, wire.yL, 270, wire.c1y, 490, wire.c2y, 676, wire.yR, Math.max(0.15, Math.min(0.85, tApprox)));

    const layer = $("#cutter-progress-layer");
    const circ = 2 * Math.PI * 24;
    layer.innerHTML = `
      <g transform="translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})">
        <circle cx="0" cy="0" r="28" fill="rgba(14, 9, 18, 0.82)" stroke="rgba(255,255,255,0.14)" stroke-width="1.2"/>
        <circle cx="0" cy="0" r="24" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="4" transform="rotate(-90)"/>
        <circle id="snip-ring-arc" cx="0" cy="0" r="24" fill="none" stroke="#ff6484" stroke-width="4.2" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}" transform="rotate(-90)"/>
        <path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="#fff2cf" stroke-width="2.1" stroke-linecap="round"/>
      </g>
    `;

    AudioFX.tick();
    haptic(18);
    $("#readout-value").textContent = `正在钳紧 #${wire.slotLabel}【${wire.color.name}】… 稳住指尖！`;

    const startTs = performance.now();
    let tickStep = 0;

    function step(now) {
      if (!state.snipHold || state.snipHold.wireId !== wire.id) return;
      const elapsed = now - startTs;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      const arc = $("#snip-ring-arc");
      if (arc) {
        arc.setAttribute("stroke-dashoffset", (circ * (1 - ratio)).toFixed(2));
      }

      if (ratio > 0.36 && tickStep === 0) {
        tickStep = 1;
        AudioFX.tick();
        haptic(22);
      } else if (ratio > 0.72 && tickStep === 1) {
        tickStep = 2;
        AudioFX.tick();
        haptic(28);
      }

      if (ratio >= 1) {
        cancelSnipHold();
        executeWireSnip(wire, pt.x, pt.y, clientX, clientY);
        return;
      }
      state.snipHold.rafId = requestAnimationFrame(step);
    }

    state.snipHold = {
      wireId: wire.id,
      startTs,
      rafId: requestAnimationFrame(step),
    };
  }

  function cancelSnipHold() {
    if (state.snipHold && state.snipHold.rafId) {
      cancelAnimationFrame(state.snipHold.rafId);
    }
    state.snipHold = null;
    const layer = $("#cutter-progress-layer");
    if (layer) layer.innerHTML = "";
  }

  /* ---- 火花粒子特效 ---- */
  function spawnSparkBurst(svgX, svgY, mainColor) {
    const canvas = $("#spark-canvas");
    const wrap = $("#velvet-bay-wrap");
    if (!canvas || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const px = (svgX / 760) * rect.width;
    const py = (svgY / 400) * rect.height;

    for (let i = 0; i < 34; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.4;
      state.sparks.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.4,
        life: 1,
        decay: 0.028 + Math.random() * 0.026,
        color: i % 2 === 0 ? "#fff2c6" : mainColor,
        r: 1.5 + Math.random() * 2.4,
      });
    }

    if (state.sparkRaf) return;
    function anim() {
      ctx.clearRect(0, 0, rect.width, rect.height);
      state.sparks = state.sparks.filter((p) => p.life > 0);
      state.sparks.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.life -= p.decay;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (state.sparks.length > 0) {
        state.sparkRaf = requestAnimationFrame(anim);
      } else {
        state.sparkRaf = null;
      }
    }
    state.sparkRaf = requestAnimationFrame(anim);
  }

  /* ---------------- 剪断裁决：真引信 vs 四大殉爆陷阱 ---------------- */
  async function executeWireSnip(wire, cutX, cutY) {
    if (state.busy || state.over || wire.cut) return;
    state.busy = true;

    wire.cut = true;
    wire.cutX = cutX;
    wire.cutY = cutY;
    if (AudioFX.wireSnip) AudioFX.wireSnip();
    else AudioFX.tick();
    haptic([40, 30, 80]);

    spawnSparkBurst(cutX, cutY, wire.isFuse ? "#64f5bd" : "#ff5c7c");
    renderWiresSVG();
    renderWireNotes();

    if (wire.isFuse) {
      state.fusesCut++;
      syncHUD();
      if (state.fusesCut >= state.fuseTotal) {
        // 全部真引信已切断 —— 拆弹大捷！
        state.over = true;
        stopCountdown();
        renderNixieClock();
        AudioFX.fanfare();
        $("#readout-value").textContent = "全部真引信成功切断！起爆器已安全停表！";

        if (Biomech && Biomech.showVictory) {
          await Biomech.showVictory({
            title: "生死排爆 · 完美停表",
            desc: `<b>${esc(config.victim)}</b> 凭借紫光暗记与声学听诊精准剪断全部 <b>${state.fuseTotal}</b> 根真引信，成功化解黄铜密码箱危机！`,
            winReward: config.winReward,
            replayText: "再拆一箱",
            lobbyHref: "../../index.html",
            onReplay: () => startGame(),
          });
        }
        state.busy = false;
        return;
      } else {
        AudioFX.success();
        $("#readout-value").textContent = `漂亮！#${wire.slotLabel}【${wire.color.name}】确为真引信！还剩 ${state.fuseTotal - state.fusesCut} 根真引信待剪断！`;
        if (Biomech && Biomech.showAutoModal) {
          await Biomech.showAutoModal(
            Biomech.cardHTML({
              icon: "reward",
              tag: `真引信 ${state.fusesCut} / ${state.fuseTotal}`,
              tagCls: "tag-reward",
              title: "首根真引信已切断！",
              desc: `#${wire.slotLabel} <b>${esc(wire.color.name)}</b> 火花熄灭！箱内尚余最后 <b>${state.fuseTotal - state.fusesCut}</b> 根真引信，继续保持冷静完成排爆！`,
            }),
            1700
          );
        }
        state.busy = false;
        return;
      }
    }

    // 剪错诱饵/机关陷阱线！
    const caseEl = $("#wiring-case");
    caseEl.classList.remove("briefcase-alarm");
    void caseEl.offsetWidth;
    caseEl.classList.add("briefcase-alarm");
    AudioFX.danger();
    if (AudioFX.alarmBeep) AudioFX.alarmBeep();

    const flavor = wire.trapFlavor;
    const trapMeta = TRAP_FLAVORS[flavor] || TRAP_FLAVORS.crimson_cruel;
    $("#readout-value").textContent = `误剪陷阱！#${wire.slotLabel}【${wire.color.name}】触发「${trapMeta.name}」！`;

    if (flavor === "crimson_cruel") {
      if (Biomech && Biomech.executePunishment) {
        const res = await Biomech.executePunishment({
          tier: 2,
          minCruelty: 2,
          durMult: 1.25,
          fixedPostureIfLocked: state.lockedPosture,
          title: "绯红重刑陷阱 · 殉爆裁决",
          prefix: `绯红重刑引信（#${wire.slotLabel} ${wire.color.name}）`,
          victim: config.victim,
          master: config.master,
          autoSurrender: false,
        });
        if (res && res.result === "surrender") {
          await triggerSurrender();
          state.busy = false;
          return;
        }
      }
    } else if (flavor === "violet_interrogate") {
      const question = (Biomech && Biomech.pickInterrogation)
        ? Biomech.pickInterrogation()
        : "老实交代：全身上下最怕被怎么挠？现场演示最怕的姿势 10 秒！";

      const choice = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "interrogate",
          tag: "紫罗兰真言引信",
          tagCls: "tag-mystery",
          title: "羞耻拷问 + 30秒轻挠干扰",
          desc: `误剪 #${wire.slotLabel} <b>${esc(wire.color.name)}</b>！<b>${esc(config.victim)}</b> 须一边接受 <b>30 秒</b>挠痒干扰，一边如实回答：<br><br>「<b>${esc(question)}</b>」`,
          sub: "若拒绝开口作答，将直接升级为完整四连抽重罚！",
        }),
        [
          { text: "如实开口 + 30秒挠痒计时", cls: "btn-gold", value: "answer" },
          { text: "拒绝回答 · 改受轮盘重罚", cls: "btn-danger", value: "punish" },
        ]
      );

      if (choice === "answer") {
        const tRes = await Biomech.runTimer({
          icon: "interrogate",
          title: "紫罗兰真言行刑 · 30秒",
          desc: `请 <b>${esc(config.master)}</b> 一边轻挠干扰，一边听取 <b>${esc(config.victim)}</b> 回答：<br>「<b>${esc(question)}</b>」`,
          minutes: 0.5,
          failAddsMinutes: 0.5,
          canEarlyFinish: true,
        });
        if (tRes && tRes.result === "surrender") {
          await triggerSurrender();
          state.busy = false;
          return;
        }
      } else {
        const pRes = await Biomech.executePunishment({
          tier: 1,
          minCruelty: 2,
          durMult: 1.15,
          fixedPostureIfLocked: state.lockedPosture,
          title: "抗拒真言 · 升级裁决",
          prefix: "拒答真言 · 升级重罚",
          victim: config.victim,
          master: config.master,
          autoSurrender: false,
        });
        if (pRes && pRes.result === "surrender") {
          await triggerSurrender();
          state.busy = false;
          return;
        }
      }
    } else if (flavor === "gold_posture") {
      const pRes = await Biomech.executePunishment({
        tier: 1,
        minCruelty: 1,
        durMult: 1.0,
        title: "暗金锁线 · 定姿加刑",
        prefix: `暗金定姿锁线（#${wire.slotLabel} ${wire.color.name}）`,
        victim: config.victim,
        master: config.master,
        autoSurrender: false,
      });
      if (pRes && pRes.result === "surrender") {
        await triggerSurrender();
        state.busy = false;
        return;
      }
      if (pRes && pRes.draw && pRes.draw.posture) {
        state.lockedPosture = pRes.draw.posture;
        syncHUD();
      }
    } else if (flavor === "rapid_clock") {
      if (state.timed) {
        state.timeLeft = Math.max(0, state.timeLeft - 25);
        renderNixieClock();
        showPenaltyFlare("-25s");

        if (state.timeLeft <= 0) {
          stopCountdown();
          state.busy = false;
          await handleFullDetonation();
          return;
        }

        await Biomech.showModal(
          Biomech.cardHTML({
            icon: "chrono",
            tag: "急促夺秒引信",
            tagCls: "tag-danger",
            title: "短路加速 · 倒数骤减 25 秒！",
            desc: `#${wire.slotLabel} <b>${esc(wire.color.name)}</b> 连通了起爆器加速回路！辉光管倒计时瞬间扣除 <b>25 秒</b>，当前仅剩 <b>${state.timeLeft} 秒</b>！`,
            sub: "抓紧用紫光灯与听诊器锁定真正的谐波引信！",
          }),
          [{ text: "稳住心态 · 继续拆弹", cls: "btn-danger", value: "ok" }]
        );
      } else {
        // 无倒计时模式下转为 30 秒急促快攻试炼
        const tRes = await Biomech.runTimer({
          icon: "punish",
          title: "急促电击陷阱 · 30秒快攻",
          desc: `无倒计时模式下触发急促陷阱！由 <b>${esc(config.master)}</b> 对 <b>${esc(config.victim)}</b> 实施 <b>30 秒</b>高频快节奏挠痒突袭！`,
          minutes: 0.5,
          failAddsMinutes: 0.5,
          canEarlyFinish: true,
        });
        if (tRes && tRes.result === "surrender") {
          await triggerSurrender();
          state.busy = false;
          return;
        }
      }
    }

    state.busy = false;
  }

  function showPenaltyFlare(text) {
    const el = $("#time-penalty-flare");
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    setTimeout(() => {
      el.hidden = true;
    }, 1350);
  }

  /* ---------------- 肉偿换情报：30秒试炼换司刑官封锁1根陷阱 ---------------- */
  async function handleSacrificeIntel() {
    if (state.busy || state.over) return;
    const trapCandidates = state.wires.filter((w) => !w.isFuse && !w.cut && !w.disabledTrap);
    if (!trapCandidates.length) return;

    state.busy = true;
    AudioFX.tick();

    const confirmGo = await Biomech.showModal(
      Biomech.cardHTML({
        icon: "punish",
        tag: "绝密交易 · 肉偿换情报",
        tagCls: "tag-gamble",
        title: "承受 30 秒挠痒 · 封锁 1 根陷阱线",
        desc: `<b>${esc(config.victim)}</b> 自愿躺平接受 <b>${esc(config.master)}</b> 任意器具与部位的 <b>30 秒</b>挠痒试炼（期间起爆钟暂停），完成后系统将直接封锁并排除 1 根未剪断的机关陷阱线！`,
        sub: "当两根导线拿捏不准时，用肉身换取绝对安全是最明智的筹码。",
      }),
      [
        { text: "暂不交易", cls: "btn-outline", value: false },
        { text: "我愿肉偿 30 秒！", cls: "btn-gold", value: true },
      ]
    );

    if (!confirmGo) {
      state.busy = false;
      return;
    }

    const tRes = await Biomech.runTimer({
      icon: "punish",
      title: "肉偿换情报 · 30秒试炼",
      desc: `请 <b>${esc(config.master)}</b> 任选顺手器具，对 <b>${esc(config.victim)}</b> 执行 <b>30 秒</b>挠痒试炼！撑过即可排雷！`,
      minutes: 0.5,
      failAddsMinutes: 0.5,
      canEarlyFinish: true,
    });

    if (tRes && tRes.result === "surrender") {
      await triggerSurrender();
      state.busy = false;
      return;
    }

    const eliminated = pick(trapCandidates);
    eliminated.disabledTrap = true;
    AudioFX.magic();
    renderWiresSVG();
    renderWireNotes();
    $("#readout-value").textContent = `情报兑现：#${eliminated.slotLabel}【${eliminated.color.name}】已被确认并封锁排除！`;

    await Biomech.showAutoModal(
      Biomech.cardHTML({
        icon: "shield",
        tag: "陷阱已排除",
        tagCls: "tag-reward",
        title: `#${eliminated.slotLabel} ${eliminated.color.name} 已安全封锁`,
        desc: `司刑指挥官已为 #${eliminated.slotLabel} <b>${esc(eliminated.color.name)}</b> 扣上安全锁扣，该陷阱线无法再被误剪！`,
      }),
      1850
    );

    state.busy = false;
  }

  /* ---------------- 起爆钟归零：1.6 倍全面引爆大刑 ---------------- */
  async function handleFullDetonation() {
    if (state.over) return;
    state.over = true;
    state.busy = true;

    const caseEl = $("#wiring-case");
    caseEl.classList.add("briefcase-alarm");
    AudioFX.danger();
    if (AudioFX.alarmBeep) AudioFX.alarmBeep();
    haptic([120, 60, 180, 60, 240]);

    if (Biomech && Biomech.executePunishment) {
      const pRes = await Biomech.executePunishment({
        tier: 2,
        minCruelty: 2,
        durMult: 1.6,
        fixedPostureIfLocked: state.lockedPosture,
        title: "起爆钟归零 · 秘境全面引爆",
        prefix: "00:00 起爆钟归零 · 1.6倍殉爆大刑",
        victim: config.victim,
        master: config.master,
        autoSurrender: false,
      });
      if (pRes && pRes.result === "surrender") {
        await triggerSurrender();
        state.busy = false;
        return;
      }
    }

    const nextAct = await Biomech.showModal(
      Biomech.cardHTML({
        icon: "warn",
        tag: "排爆行动终结",
        tagCls: "tag-danger",
        title: "密码箱已引爆 · 是否重整旗鼓？",
        desc: "殉爆大刑已执行完毕。你可以立即重新装填全新密码箱再战一局，或返回陈设厅调整时限。",
      }),
      [
        { text: "返回沙龙总厅", cls: "btn-outline", value: "lobby" },
        { text: "调整设置", cls: "btn-outline", value: "setup" },
        { text: "重新装填再战", cls: "btn-gold", value: "replay" },
      ]
    );

    state.busy = false;
    if (nextAct === "lobby") {
      window.location.href = "../../index.html";
    } else if (nextAct === "setup") {
      returnToSetup();
    } else {
      startGame();
    }
  }

  async function triggerSurrender() {
    state.over = true;
    stopCountdown();
    if (Biomech && Biomech.showSurrender) {
      await Biomech.showSurrender({
        victim: config.victim,
        ultimate: config.ultimate,
        replayText: "重新拆弹",
        lobbyHref: "../../index.html",
        onReplay: () => startGame(),
      });
    }
  }

  /* ---------------- 画面切换与事件绑定 ---------------- */
  function startGame() {
    saveSharedFields();
    saveGameFields();
    if (ProfileStore) ProfileStore.markPlayed(SLUG);

    state.active = true;
    state.over = false;
    state.busy = false;
    state.timed = Number(config.timeMode) > 0;
    state.timeLeft = Number(config.timeMode) || 0;
    state.uvPos = { x: 380, y: 200, active: true };

    buildBriefcaseRound();
    $("#wiring-case").classList.remove("briefcase-alarm");
    $("#nixie-housing").classList.remove("disarmed", "urgent");
    $("#gauge-wire-tag").textContent = "未接入导线";
    $("#gauge-wire-tag").style.borderColor = "";
    $("#gauge-wire-tag").style.color = "";

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");

    renderClues();
    syncHUD();
    setActiveTool("uv");
    renderWireNotes();
    startCountdown();
    startOscilloscopeLoop();
    AudioFX.magic();
  }

  function returnToSetup() {
    stopCountdown();
    cancelSnipHold();
    state.active = false;
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    syncSetupUI();
  }

  function bindWireBayInteractions() {
    const bay = $("#velvet-bay-wrap");

    function findWireFromEventTarget(target) {
      if (!target || !target.closest) return null;
      const hit = target.closest("[data-wire-id]");
      if (!hit) return null;
      const id = Number(hit.getAttribute("data-wire-id"));
      return state.wires[id] || null;
    }

    bay.addEventListener("pointerdown", (e) => {
      if (!state.active || state.over || state.busy) return;
      AudioFX.ensure();
      const coords = clientToSvgCoords(e.clientX, e.clientY);

      if (state.activeTool === "uv") {
        try { bay.setPointerCapture(e.pointerId); } catch (err) {}
        updateUvBeamPosition(coords.x, coords.y, true);
      } else if (state.activeTool === "stetho") {
        const wire = findWireFromEventTarget(e.target) || findNearestUncutWire(coords.x, coords.y, 26);
        if (wire) probeWireWithStetho(wire);
      } else if (state.activeTool === "cutter") {
        const wire = findWireFromEventTarget(e.target) || findNearestUncutWire(coords.x, coords.y, 24);
        if (wire && !wire.cut && !wire.disabledTrap) {
          try { bay.setPointerCapture(e.pointerId); } catch (err) {}
          beginSnipHold(wire, coords.x, coords.y, e.clientX, e.clientY);
        } else if (wire && wire.disabledTrap) {
          AudioFX.tick();
          $("#readout-value").textContent = `#${wire.slotLabel}【${wire.color.name}】已由司刑官封锁排除，无需剪断！`;
        }
      }
    });

    bay.addEventListener("pointermove", (e) => {
      if (!state.active || state.over || state.busy) return;
      const coords = clientToSvgCoords(e.clientX, e.clientY);
      if (state.activeTool === "uv") {
        updateUvBeamPosition(coords.x, coords.y, true);
      } else if (state.activeTool === "stetho" && e.pointerType === "mouse") {
        // 桌面端鼠标悬停导线也可顺滑预览指针反馈（点击或悬停皆自然）
        const wire = findWireFromEventTarget(e.target);
        if (wire && !wire.cut && state.probedWireId !== wire.id) {
          probeWireWithStetho(wire);
        }
      }
    });

    const endHold = () => {
      if (state.snipHold) {
        cancelSnipHold();
        $("#readout-value").textContent = "已松手收钳 · 剪切取消";
      }
    };
    bay.addEventListener("pointerup", endHold);
    bay.addEventListener("pointercancel", endHold);
  }

  function findNearestUncutWire(svgX, svgY, threshold = 26) {
    if (svgX < 70 || svgX > 690) return null;
    const t = Math.max(0, Math.min(1, (svgX - 84) / (676 - 84)));
    let best = null;
    let minDist = threshold;
    state.wires.forEach((w) => {
      if (w.cut) return;
      const pt = evalCubicBezier(84, w.yL, 270, w.c1y, 490, w.c2y, 676, w.yR, t);
      const dist = Math.abs(pt.y - svgY);
      if (dist < minDist) {
        minDist = dist;
        best = w;
      }
    });
    return best;
  }

  function init() {
    if (Biomech && Biomech.initAmbientCanvas) {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }
    loadAllSettings();

    // 设置页绑定
    $("#input-victim").addEventListener("input", saveSharedFields);
    $("#input-master").addEventListener("input", saveSharedFields);
    $("#input-ultimate").addEventListener("input", saveSharedFields);
    $("#input-win-reward").addEventListener("input", saveGameFields);

    $$("#wire-mode-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.wireMode = btn.dataset.wireMode;
        AudioFX.tick();
        syncSetupUI();
        saveGameFields();
      });
    });

    $$("#time-mode-group .preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.timeMode = Number(btn.dataset.timeMode);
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

    $$(".brass-tool-tab").forEach((btn) => {
      btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
    });

    $("#btn-sacrifice-intel").addEventListener("click", handleSacrificeIntel);

    $("#btn-surrender").addEventListener("click", async () => {
      if (state.over || state.busy) return;
      state.busy = true;
      const sure = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "warn",
          tag: "放弃排爆",
          tagCls: "tag-danger",
          title: "确定放弃拆弹并认输？",
          desc: "一旦认输将立即终止排爆，并揭晓保密的【认输终极惩罚】。",
        }),
        [
          { text: "继续排爆", cls: "btn-outline", value: false },
          { text: "确认认输", cls: "btn-danger", value: true },
        ]
      );
      state.busy = false;
      if (sure) await triggerSurrender();
    });

    // 桌面快捷键 1 / 2 / 3 快速切工具
    window.addEventListener("keydown", (e) => {
      if (!state.active || state.over || isModalOpen()) return;
      if (e.key === "1") setActiveTool("uv");
      else if (e.key === "2") setActiveTool("stetho");
      else if (e.key === "3") setActiveTool("cutter");
    });

    bindWireBayInteractions();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
