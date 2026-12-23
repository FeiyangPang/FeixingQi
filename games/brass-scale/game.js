"use strict";

/* ==========================================================================
 *  《礼尚往来 · 双生黄铜天平》 (Twin Brass Scale · La Plume d'Or Chapter V)
 *  「我摆筹码、你先挑盘」物理动态黄铜天平 · 火漆盲盒诈唬 · 双盘攻守交割
 * ========================================================================== */

(function () {
  const SLUG = "brass-scale";
  const LP = window.LaPlume || {};
  const AudioFX = LP.AudioFX || {
    enabled: true,
    ensure() {},
    tick() {},
    ding() {},
    success() {},
    fail() {},
    danger() {},
    fanfare() {},
    magic() {},
    foilScratch() {},
    gavelSlam() {},
    toggle() { this.enabled = !this.enabled; return this.enabled; },
  };
  const ProfileStore = LP.ProfileStore;
  const Biomech = LP.Biomech;
  const haptic = LP.haptic || function () {};

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(s) {
    if (Biomech && Biomech.esc) return Biomech.esc(s);
    return String(s).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  function shuffle(arr) {
    if (Biomech && Biomech.shuffle) return Biomech.shuffle(arr);
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pick(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const FALLBACK_PARTS = [
    "腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走",
  ];

  const FALLBACK_TOOLS = [
    { name: "手指", cruelty: 1 },
    { name: "羽毛", cruelty: 1 },
    { name: "毛刷", cruelty: 2 },
    { name: "气垫梳", cruelty: 3 },
    { name: "撸猫手套", cruelty: 3 },
    { name: "电动牙刷", cruelty: 3 },
  ];

  const FALLBACK_POSTURES = [
    "平躺", "跪坐", "抱头仰躺", "坐姿悬脚", "足枷", "丝带并踝", "趴着", "大字束缚",
  ];

  const CARD_SVGS = {
    crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 18L5.5 7.5l4.5 4L12 5l2 6.5 4.5-4L20.5 18z"/><line x1="4" y1="20.5" x2="20" y2="20.5"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7.5 3v6c0 4.6-3.2 8-7.5 9.5C7.7 20 4.5 16.6 4.5 12V6L12 3z"/><path d="M9 12l2 2 4-4"/></svg>`,
    tickle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 3.8C15.5 4.2 10.6 7.8 8.3 13.5L5.2 20.5"/><path d="M18.6 9.2c-2.6 1.4-5.2 2.2-8.2 2.2"/><path d="M19.8 4.2c-.4 4.8-3.8 10.5-10.2 12.1L7.3 17.5"/></svg>`,
    interrogate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    wax: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.8c0 1.6-2.4 2.1-2.4 3.6"/><circle cx="12" cy="17" r="0.9" fill="currentColor"/></svg>`,
  };

  const DEFAULT_PREFS = {
    totalRounds: 6,     // 4 | 6 | 8
    tier: 1,            // 0 | 1 | 2
    blindWeight: true,
    winReward: "对方请客大餐一顿",
  };

  let prefs = { ...DEFAULT_PREFS };
  let playerA = "宝贝";
  let playerB = "主人";

  const state = {
    round: 1,
    step: "split",       // "split" | "choose" | "execute"
    dividerKey: "A",     // "A" | "B"
    chooserKey: "B",     // "A" | "B"
    chooserPan: null,    // "left" | "right"
    dividerPan: null,    // "left" | "right"
    bluffCardId: null,   // id of card flipped face-down this round
    bluffRevealMsg: "",
    items: [],           // 5 cards of current round, each has location: 'pool'|'left'|'right'
    execQueue: [],       // execution items in step 3
    scores: {
      A: { crowns: 0, shields: 0, endured: 0 },
      B: { crowns: 0, shields: 0, endured: 0 },
    },
  };

  /* ---------------- 设置页与全局档案同步 ---------------- */
  function loadInitialSettings() {
    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const saved = ProfileStore ? ProfileStore.loadGame(SLUG, DEFAULT_PREFS) : DEFAULT_PREFS;

    playerA = (shared.victim || "宝贝").trim() || "宝贝";
    playerB = (shared.master || "主人").trim() || "主人";
    prefs = { ...DEFAULT_PREFS, ...saved };

    if (typeof shared.soundEnabled === "boolean" && AudioFX.setEnabled) {
      AudioFX.setEnabled(shared.soundEnabled);
    }

    $("#input-player-a").value = playerA;
    $("#input-player-b").value = playerB;
    $("#input-blind-weight").checked = !!prefs.blindWeight;
    $("#input-win-reward").value = prefs.winReward;

    setRoundsUI(Number(prefs.totalRounds) || 6);
    setTierUI(Number(prefs.tier));
    syncSoundButtons();
    refreshSetupSummary();
  }

  function persistSetupSettings() {
    playerA = ($("#input-player-a").value || "").trim() || "宝贝";
    playerB = ($("#input-player-b").value || "").trim() || "主人";
    prefs.blindWeight = $("#input-blind-weight").checked;
    prefs.winReward = ($("#input-win-reward").value || "").trim() || DEFAULT_PREFS.winReward;

    if (ProfileStore) {
      ProfileStore.saveShared({ victim: playerA, master: playerB });
      ProfileStore.saveGame(SLUG, prefs);
    }
    refreshSetupSummary();
  }

  function setRoundsUI(r) {
    prefs.totalRounds = [4, 6, 8].includes(r) ? r : 6;
    $$("#rounds-selector .opt-card").forEach((btn) => {
      const active = Number(btn.dataset.rounds) === prefs.totalRounds;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    refreshSetupSummary();
  }

  function setTierUI(t) {
    prefs.tier = [0, 1, 2].includes(t) ? t : 1;
    $$("#tier-selector .opt-card").forEach((btn) => {
      const active = Number(btn.dataset.tier) === prefs.tier;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    document.body.classList.remove("tier-ambient-0", "tier-ambient-1", "tier-ambient-2");
    document.body.classList.add(`tier-ambient-${prefs.tier}`);
    refreshSetupSummary();
  }

  function refreshSetupSummary() {
    const a = ($("#input-player-a").value || "").trim() || "宝贝";
    const b = ($("#input-player-b").value || "").trim() || "主人";
    const reward = ($("#input-win-reward").value || "").trim() || DEFAULT_PREFS.winReward;
    const tierNames = ["温柔破冰", "标准博弈", "残忍升温"];

    $("#sum-player-a").textContent = a;
    $("#sum-player-b").textContent = b;
    $("#sum-rounds").textContent = `${prefs.totalRounds} 轮 · 攻守交替`;
    $("#sum-tier").textContent = tierNames[prefs.tier] || "标准博弈";
    $("#sum-blind").textContent = $("#input-blind-weight").checked ? "每轮可暗扣 1 张" : "全明牌博弈";
    $("#sum-reward").textContent = reward.length > 14 ? reward.slice(0, 14) + "…" : reward;
  }

  function syncSoundButtons() {
    const on = AudioFX.enabled !== false;
    $$(".btn-sound-toggle").forEach((btn) => {
      btn.dataset.sound = on ? "on" : "off";
    });
  }

  function playerName(key) {
    return key === "A" ? playerA : playerB;
  }

  /* ---------------- 人体工学防冲突筹码生成器 ---------------- */
  function generateTickleCard(id, heavy = false) {
    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const postures = (shared.postures && shared.postures.length) ? shared.postures : FALLBACK_POSTURES;
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];
    const baseTools = (shared.tools && shared.tools.length) ? shared.tools.slice() : FALLBACK_TOOLS.slice();

    const posture = pick(postures) || "平躺";
    let prof = Biomech && Biomech.getPostureProfile
      ? Biomech.getPostureProfile(posture)
      : { parts: FALLBACK_PARTS.slice(), feet: true };

    let validParts = (prof.parts || FALLBACK_PARTS).filter((p) => !blocked.includes(p));
    if (!validParts.length) {
      const unblockedAll = FALLBACK_PARTS.filter((p) => !blocked.includes(p));
      validParts = unblockedAll.length ? unblockedAll : FALLBACK_PARTS.slice();
    }

    const allTools = baseTools.slice();
    if (shared.massager && prof.feet && Biomech && Biomech.MASSAGER_TOOL) {
      allTools.push({ ...Biomech.MASSAGER_TOOL });
    }

    // 按当前姿势可达部位过滤物理兼容器具
    let compatTools = allTools.filter((t) => {
      if ((t.massager || t.spank) && !prof.feet) return false;
      const allowed = Biomech && Biomech.getToolAllowedParts
        ? Biomech.getToolAllowedParts(t)
        : FALLBACK_PARTS;
      return validParts.some((p) => allowed.includes(p));
    });
    if (!compatTools.length) compatTools = allTools;

    // 按烈度档位与轻重砝码筛选残忍度
    const targetMinCruelty = heavy ? Math.min(3, prefs.tier + 2) : Math.max(1, prefs.tier);
    const maxCruelty = prefs.tier === 0 && !heavy ? 1 : prefs.tier === 0 ? 2 : 3;
    let tierPool = compatTools.filter((t) => t.cruelty >= targetMinCruelty && t.cruelty <= maxCruelty);
    if (!tierPool.length) tierPool = compatTools.filter((t) => t.cruelty <= maxCruelty);
    if (!tierPool.length) tierPool = compatTools;

    const tool = pick(tierPool) || { name: "羽毛", cruelty: 1 };
    const toolAllowed = Biomech && Biomech.getToolAllowedParts
      ? Biomech.getToolAllowedParts(tool)
      : FALLBACK_PARTS;
    const matchedParts = validParts.filter((p) => toolAllowed.includes(p));
    const part = (tool.massager || tool.spank)
      ? "脚心"
      : (pick(matchedParts.length ? matchedParts : validParts) || "腰侧");

    const secRanges = [
      heavy ? [25, 30, 35] : [15, 20, 25],
      heavy ? [40, 45, 55] : [25, 30, 35],
      heavy ? [55, 65, 75] : [35, 45, 50],
    ];
    const seconds = pick(secRanges[prefs.tier] || secRanges[1]);
    const grams = heavy ? 45 + (tool.cruelty * 5) : 25 + (tool.cruelty * 5);

    const actionText = tool.massager
      ? `【${posture}】将脚心按摩仪固定在脚心震动 ${seconds} 秒`
      : `【${posture}】以 ${tool.name} 挠 ${part} ${seconds} 秒`;

    return {
      id,
      type: "tickle",
      heavy,
      grams,
      seconds,
      posture,
      part,
      toolName: tool.name,
      massager: !!tool.massager,
      title: heavy ? `重磅极刑 · ${part}${seconds}秒` : `轻羽试炼 · ${part}${seconds}秒`,
      desc: actionText,
      location: "pool",
    };
  }

  function buildRoundItems(roundNum) {
    const cards = [];
    let uid = 1;
    const nextId = () => `r${roundNum}_c${uid++}`;

    // 每轮皇冠配置：制造非对称分蛋糕诱惑（如 2张单冠，或 1张双冕皇冠 + 1张单冠）
    const hasDoubleCrown = roundNum >= Math.ceil(prefs.totalRounds / 2);
    if (hasDoubleCrown) {
      cards.push({
        id: nextId(),
        type: "crown",
        crowns: 2,
        grams: 45,
        title: "双冕纯金皇冠（+2 冠）",
        desc: "归入谁的托盘，谁立即斩获 2 枚胜利皇冠！极具诱惑的胜负手。",
        location: "pool",
      });
      cards.push({
        id: nextId(),
        type: "crown",
        crowns: 1,
        grams: 28,
        title: "胜利皇冠（+1 冠）",
        desc: "夺冠积分核心筹码，收入囊中即 +1 胜利皇冠。",
        location: "pool",
      });
    } else {
      cards.push({
        id: nextId(),
        type: "crown",
        crowns: 1,
        grams: 28,
        title: "胜利皇冠（+1 冠）",
        desc: "夺冠积分核心筹码，收入囊中即 +1 胜利皇冠。",
        location: "pool",
      });
      cards.push({
        id: nextId(),
        type: "crown",
        crowns: 1,
        grams: 28,
        title: "胜利皇冠（+1 冠）",
        desc: "夺冠积分核心筹码，收入囊中即 +1 胜利皇冠。",
        location: "pool",
      });
    }

    // 2 张人体工学挠痒刑牌（1 轻 1 重）
    cards.push(generateTickleCard(nextId(), false));
    cards.push(generateTickleCard(nextId(), true));

    // 第 5 张战术变数牌：护盾 / 拷问 / 第三张刑牌轮换
    const roll = roundNum % 3;
    if (roll === 1) {
      cards.push({
        id: nextId(),
        type: "shield",
        shields: 1,
        grams: 22,
        title: "免罚金羽护盾（+1 盾）",
        desc: "存入个人秘宝栏；交割任意挠痒或拷问刑牌时可当场捏碎免除该刑！",
        location: "pool",
      });
    } else if (roll === 2) {
      const q = (Biomech && Biomech.pickInterrogation)
        ? Biomech.pickInterrogation()
        : "说出自己身上最怕痒的部位，并主动递上来让对方轻试 15 秒！";
      cards.push({
        id: nextId(),
        type: "interrogate",
        grams: 36,
        seconds: 20,
        question: q,
        title: "羞耻真言拷问砝码",
        desc: `边受轻柔游走干扰 20 秒，边诚实完成：「${q}」`,
        location: "pool",
      });
    } else {
      cards.push(generateTickleCard(nextId(), true));
    }

    return shuffle(cards);
  }

  /* ---------------- 物理动态黄铜天平运动学渲染 ---------------- */
  function updateBrassScalePhysics(playClink = false) {
    const leftItems = state.items.filter((c) => c.location === "left");
    const rightItems = state.items.filter((c) => c.location === "right");

    const leftGrams = leftItems.reduce((sum, c) => sum + c.grams, 0);
    const rightGrams = rightItems.reduce((sum, c) => sum + c.grams, 0);

    // 在步骤 II（先选者挑盘）若含火漆盲盒牌，标签对先选者隐藏真实克重（显示 ?），但天平依然呈现神秘微倾！
    const hideBluffWeight = state.step === "choose" && !!state.bluffCardId;
    const leftHasBluff = hideBluffWeight && leftItems.some((c) => c.id === state.bluffCardId);
    const rightHasBluff = hideBluffWeight && rightItems.some((c) => c.id === state.bluffCardId);

    $("#left-weight-label").textContent = leftHasBluff
      ? `?? g · ${leftItems.length} 枚`
      : `${leftGrams} g · ${leftItems.length} 枚`;
    $("#right-weight-label").textContent = rightHasBluff
      ? `?? g · ${rightItems.length} 枚`
      : `${rightGrams} g · ${rightItems.length} 枚`;

    // 计算横梁倾角：右盘重则顺时针正角度 (+deg)，左盘重则逆时针负角度 (-deg)
    const diff = rightGrams - leftGrams;
    const maxAngle = 13.5;
    const angleDeg = Math.max(-maxAngle, Math.min(maxAngle, (diff / 135) * maxAngle));
    const rad = (angleDeg * Math.PI) / 180;

    // 臂长 R = 200px，支点 (340, 58)
    // 右挂环 (540, 58) 旋转 rad 后位移: dxR = 200*(cos(rad)-1), dyR = 200*sin(rad)
    const dxR = 200 * (Math.cos(rad) - 1);
    const dyR = 200 * Math.sin(rad);
    const dxL = -dxR;
    const dyL = -dyR;

    const beam = $("#scale-beam-group");
    const panL = $("#scale-pan-left");
    const panR = $("#scale-pan-right");

    if (beam) beam.style.transform = `rotate(${angleDeg.toFixed(2)}deg)`;
    if (panL) panL.style.transform = `translate(${dxL.toFixed(2)}px, ${dyL.toFixed(2)}px)`;
    if (panR) panR.style.transform = `translate(${dxR.toFixed(2)}px, ${dyR.toFixed(2)}px)`;

    renderSvgPanWeights($("#svg-weights-left"), leftItems, 140, hideBluffWeight);
    renderSvgPanWeights($("#svg-weights-right"), rightItems, 540, hideBluffWeight);

    if (playClink) {
      AudioFX.tick();
      haptic(12);
    }
  }

  function renderSvgPanWeights(groupEl, items, centerX, hideBluff) {
    if (!groupEl) return;
    if (!items.length) {
      groupEl.innerHTML = "";
      return;
    }
    const spacing = Math.min(24, 96 / Math.max(1, items.length));
    const startX = centerX - ((items.length - 1) * spacing) / 2;

    groupEl.innerHTML = items.map((c, idx) => {
      const x = startX + idx * spacing;
      const isMystery = hideBluff && c.id === state.bluffCardId;
      if (isMystery) {
        return (
          `<g transform="translate(${x}, 152)">` +
          `<rect x="-9" y="-16" width="18" height="20" rx="3" fill="#8f1b35" stroke="#ffe3a3" stroke-width="1.2"/>` +
          `<text y="-3" text-anchor="middle" fill="#fff4d6" font-size="11" font-weight="700">?</text>` +
          `</g>`
        );
      }
      if (c.type === "crown") {
        return (
          `<g transform="translate(${x}, 154)">` +
          `<path d="M-9 4L-7 -9L-2 -3L0 -11L2 -3L7 -9L9 4Z" fill="#f5d98e" stroke="#fff9e6" stroke-width="0.9"/>` +
          `</g>`
        );
      }
      if (c.type === "shield") {
        return (
          `<g transform="translate(${x}, 153)">` +
          `<path d="M0 -11L8 -8V-2C8 3 4.5 6.5 0 8C-4.5 6.5 -8 3 -8 -2V-8L0 -11Z" fill="#2ea87e" stroke="#c4f9e2" stroke-width="0.9"/>` +
          `</g>`
        );
      }
      const h = Math.min(24, Math.max(13, Math.round(c.grams * 0.36)));
      const fill = c.type === "interrogate" ? "#8b62d9" : "#b83253";
      return (
        `<g transform="translate(${x}, 160)">` +
        `<path d="M-8 0L-6 -${h}H6L8 0Z" fill="${fill}" stroke="#ffd9e2" stroke-width="0.9"/>` +
        `<circle cy="-${h + 2.5}" r="2.3" fill="none" stroke="#edd49b" stroke-width="1"/>` +
        `</g>`
      );
    }).join("");
  }

  /* ---------------- 局内流程控制 ---------------- */
  function startNewGame() {
    persistSetupSettings();
    if (ProfileStore) {
      ProfileStore.markPlayed(SLUG);
    }
    AudioFX.ensure();
    AudioFX.magic();

    state.scores.A = { crowns: 0, shields: 0, endured: 0 };
    state.scores.B = { crowns: 0, shields: 0, endured: 0 };

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });

    startRound(1);
  }

  function startRound(roundNum) {
    state.round = roundNum;
    state.step = "split";
    // 奇数轮：甲调配、乙先选；偶数轮：乙调配、甲先选
    state.dividerKey = roundNum % 2 === 1 ? "A" : "B";
    state.chooserKey = roundNum % 2 === 1 ? "B" : "A";
    state.chooserPan = null;
    state.dividerPan = null;
    state.bluffCardId = null;
    state.bluffRevealMsg = "";
    state.execQueue = [];
    state.items = buildRoundItems(roundNum);

    renderArena();
    updateBrassScalePhysics(false);
  }

  function syncTopHUD() {
    $("#header-round-sub").textContent = `第 ${state.round} / ${prefs.totalRounds} 轮`;
    $("#score-a-badge").textContent = `${playerA} · 冠 ${state.scores.A.crowns} 盾 ${state.scores.A.shields}`;
    $("#score-b-badge").textContent = `${playerB} · 冠 ${state.scores.B.crowns} 盾 ${state.scores.B.shields}`;

    const stepMap = {
      split: "步骤 I · 调配师分盘",
      choose: "步骤 II · 先选者挑盘",
      execute: "步骤 III · 揭印交割",
    };
    $("#step-badge").textContent = stepMap[state.step] || "";
    $("#hud-divider").textContent = playerName(state.dividerKey);
    $("#hud-chooser").textContent = playerName(state.chooserKey);
  }

  function renderCardHTML(card) {
    const isChooserStep = state.step === "choose";
    const isBluff = card.id === state.bluffCardId;

    // 步骤 II 先选者挑盘时，火漆盲盒牌彻底遮蔽内部信息！
    if (isChooserStep && isBluff) {
      return (
        `<div class="weight-card is-sealed-mystery">` +
        `<div class="wc-top">` +
        `<span class="wc-type-badge">${CARD_SVGS.wax}<span>火漆盲盒砝码</span></span>` +
        `<span class="wc-grams">?? g</span>` +
        `</div>` +
        `<div class="wc-title">神秘火漆封印筹码</div>` +
        `<div class="wc-desc">由调配师 ${esc(playerName(state.dividerKey))} 亲手暗扣。底下究竟是纯金皇冠，还是致命重刑？择盘落定即刻揭晓！</div>` +
        `</div>`
      );
    }

    const typeMeta = {
      crown: { label: "胜利皇冠", icon: CARD_SVGS.crown },
      shield: { label: "免罚护盾", icon: CARD_SVGS.shield },
      tickle: { label: card.heavy ? "重磅刑牌" : "轻羽刑牌", icon: CARD_SVGS.tickle },
      interrogate: { label: "真言拷问", icon: CARD_SVGS.interrogate },
    }[card.type] || { label: "秘境砝码", icon: CARD_SVGS.tickle };

    let controlsHtml = "";
    if (state.step === "split") {
      const leftBtn = card.location !== "left"
        ? `<button type="button" class="wc-btn" data-act="to-left" data-id="${card.id}">← 放入左盘 I</button>`
        : `<button type="button" class="wc-btn" data-act="to-pool" data-id="${card.id}">撤回筹码匣</button>`;
      const rightBtn = card.location !== "right"
        ? `<button type="button" class="wc-btn" data-act="to-right" data-id="${card.id}">放入右盘 II →</button>`
        : `<button type="button" class="wc-btn" data-act="to-pool" data-id="${card.id}">撤回筹码匣</button>`;

      let waxBtn = "";
      if (prefs.blindWeight && card.location !== "pool") {
        waxBtn = `<button type="button" class="wc-btn wax-toggle${isBluff ? " active" : ""}" data-act="toggle-wax" data-id="${card.id}">${isBluff ? "已盖火漆暗扣" : "火漆暗扣此牌"}</button>`;
      }

      controlsHtml =
        (isBluff ? `<div class="divider-bluff-note">定盘后此牌将化作「火漆盲盒砝码」向对方隐藏真身</div>` : "") +
        `<div class="wc-actions">${leftBtn}${rightBtn}${waxBtn}</div>`;
    }

    return (
      `<div class="weight-card type-${card.type}">` +
      `<div class="wc-top">` +
      `<span class="wc-type-badge">${typeMeta.icon}<span>${typeMeta.label}</span></span>` +
      `<span class="wc-grams">${card.grams} g</span>` +
      `</div>` +
      `<div class="wc-title">${esc(card.title)}</div>` +
      `<div class="wc-desc">${esc(card.desc)}</div>` +
      controlsHtml +
      `</div>`
    );
  }

  function renderArena() {
    syncTopHUD();

    const divName = playerName(state.dividerKey);
    const choName = playerName(state.chooserKey);

    const poolItems = state.items.filter((c) => c.location === "pool");
    const leftItems = state.items.filter((c) => c.location === "left");
    const rightItems = state.items.filter((c) => c.location === "right");

    // 顶部提示语
    if (state.step === "split") {
      $("#prompt-headline").textContent = `第 ${state.round} 轮 · 请调配师【${divName}】分配左右托盘`;
      $("#prompt-sub").textContent = prefs.blindWeight
        ? `将 5 枚筹码分入盘 I 与盘 II（每盘至少 1 枚），可任选 1 张盖上「火漆暗扣」引诱或吓退【${choName}】！`
        : `将 5 枚筹码分入盘 I 与盘 II（每盘至少 1 枚），随后交由【${choName}】优先挑盘！`;
    } else if (state.step === "choose") {
      $("#prompt-headline").textContent = `请先选者【${choName}】审视双盘 · 优先择取一盘！`;
      $("#prompt-sub").textContent = `你挑走的那一盘归你本人，剩下的另一盘将由调配师【${divName}】照单全收！`;
    } else {
      $("#prompt-headline").textContent = `双盘归属落定 · 皇冠入账与刑罚交割`;
      $("#prompt-sub").textContent = `【${choName}】择走了${state.chooserPan === "left" ? "左托盘（盘 I）" : "右托盘（盘 II）"}，【${divName}】承接${state.dividerPan === "left" ? "左托盘（盘 I）" : "右托盘（盘 II）"}。`;
    }

    // 筹码匣显隐
    const poolSec = $("#pool-tray-section");
    poolSec.hidden = state.step !== "split";
    if (state.step === "split") {
      $("#pool-count-pill").textContent = `待入盘 ${poolItems.length} 枚`;
      const poolEl = $("#unassigned-pool");
      poolEl.innerHTML = poolItems.length
        ? poolItems.map(renderCardHTML).join("")
        : `<div class="pool-empty-whisper">全部 5 枚筹码均已摆上黄铜天平，可微调位置或盖上火漆，确认后点击下方「落槌定盘」。</div>`;
    }

    // 左右托盘列渲染
    $("#left-summary-pill").textContent = `${leftItems.length} 枚`;
    $("#right-summary-pill").textContent = `${rightItems.length} 枚`;

    $("#left-pan-cards").innerHTML = leftItems.length
      ? leftItems.map(renderCardHTML).join("")
      : `<div class="pan-empty-slot">左托盘暂无筹码 · 请放入至少 1 枚</div>`;
    $("#right-pan-cards").innerHTML = rightItems.length
      ? rightItems.map(renderCardHTML).join("")
      : `<div class="pan-empty-slot">右托盘暂无筹码 · 请放入至少 1 枚</div>`;

    // 步骤 II 挑盘按钮与步骤 III 归属铭牌
    const colL = $("#pan-col-left");
    const colR = $("#pan-col-right");
    colL.classList.toggle("choosable", state.step === "choose");
    colR.classList.toggle("choosable", state.step === "choose");
    colL.classList.toggle("claimed-chooser", state.step === "execute" && state.chooserPan === "left");
    colR.classList.toggle("claimed-chooser", state.step === "execute" && state.chooserPan === "right");
    colL.classList.toggle("claimed-divider", state.step === "execute" && state.dividerPan === "left");
    colR.classList.toggle("claimed-divider", state.step === "execute" && state.dividerPan === "right");

    $("#left-pan-footer").hidden = state.step !== "choose";
    $("#right-pan-footer").hidden = state.step !== "choose";
    $("#btn-choose-left").innerHTML = `<span>【${esc(choName)}】挑走左托盘（盘 I）</span>`;
    $("#btn-choose-right").innerHTML = `<span>【${esc(choName)}】挑走右托盘（盘 II）</span>`;

    const leftTag = $("#left-owner-tag");
    const rightTag = $("#right-owner-tag");
    if (state.step === "execute") {
      leftTag.hidden = false;
      rightTag.hidden = false;
      const leftIsChooser = state.chooserPan === "left";
      leftTag.textContent = leftIsChooser ? `归先选者：${choName}` : `归调配师：${divName}`;
      leftTag.classList.toggle("divider-owner", !leftIsChooser);
      rightTag.textContent = !leftIsChooser ? `归先选者：${choName}` : `归调配师：${divName}`;
      rightTag.classList.toggle("divider-owner", leftIsChooser);
    } else {
      leftTag.hidden = true;
      rightTag.hidden = true;
    }

    // 步骤 I 落槌定盘栏
    const lockBar = $("#divider-lock-bar");
    lockBar.hidden = state.step !== "split";
    if (state.step === "split") {
      const canLock = poolItems.length === 0 && leftItems.length >= 1 && rightItems.length >= 1;
      $("#btn-lock-pans").disabled = !canLock;
      if (poolItems.length > 0) {
        $("#lock-hint-text").textContent = `尚有 ${poolItems.length} 枚筹码未入盘（左右每盘须至少放入 1 枚）。`;
      } else if (!leftItems.length || !rightItems.length) {
        $("#lock-hint-text").textContent = "禁止空盘独吞！左右两个托盘均须至少放置 1 枚筹码。";
      } else {
        const bluffCard = state.items.find((c) => c.id === state.bluffCardId);
        $("#lock-hint-text").textContent = bluffCard
          ? `分盘就绪！已将「${bluffCard.title}」设为火漆盲盒暗扣，落槌后将向 ${choName} 隐藏真身。`
          : `分盘就绪（左盘 ${leftItems.length} 枚 / 右盘 ${rightItems.length} 枚），随时可落槌定盘！`;
      }
    }

    // 步骤 III 双盘交割单
    const ledger = $("#execution-ledger");
    ledger.hidden = state.step !== "execute";
    if (state.step === "execute") {
      renderExecutionLedger();
    }

    // 绑定卡片内操作按钮
    $$(".wc-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleCardAction(btn.dataset.act, btn.dataset.id));
    });
  }

  function handleCardAction(act, cardId) {
    if (state.step !== "split") return;
    const card = state.items.find((c) => c.id === cardId);
    if (!card) return;

    if (act === "to-left") {
      card.location = "left";
      renderArena();
      updateBrassScalePhysics(true);
    } else if (act === "to-right") {
      card.location = "right";
      renderArena();
      updateBrassScalePhysics(true);
    } else if (act === "to-pool") {
      card.location = "pool";
      if (state.bluffCardId === card.id) state.bluffCardId = null;
      renderArena();
      updateBrassScalePhysics(true);
    } else if (act === "toggle-wax") {
      state.bluffCardId = state.bluffCardId === card.id ? null : card.id;
      if (AudioFX.foilScratch) AudioFX.foilScratch();
      else AudioFX.tick();
      renderArena();
    }
  }

  function autoSplitItems() {
    if (state.step !== "split") return;
    state.items.forEach((c, idx) => {
      c.location = idx % 2 === 0 ? "left" : "right";
    });
    if (prefs.blindWeight) {
      const candidate = state.items.find((c) => c.type === "tickle" && c.heavy) || state.items[0];
      state.bluffCardId = candidate ? candidate.id : null;
    }
    renderArena();
    updateBrassScalePhysics(true);
  }

  function resetSplitToPool() {
    if (state.step !== "split") return;
    state.items.forEach((c) => { c.location = "pool"; });
    state.bluffCardId = null;
    renderArena();
    updateBrassScalePhysics(true);
  }

  function lockDistribution() {
    const poolCount = state.items.filter((c) => c.location === "pool").length;
    const leftCount = state.items.filter((c) => c.location === "left").length;
    const rightCount = state.items.filter((c) => c.location === "right").length;
    if (poolCount > 0 || leftCount < 1 || rightCount < 1) return;

    if (AudioFX.gavelSlam) AudioFX.gavelSlam();
    else AudioFX.ding();
    haptic([25, 35, 25]);

    state.step = "choose";
    renderArena();
    updateBrassScalePhysics(false);
  }

  /* ---------------- 步骤 II -> 步骤 III：先选者择盘与火漆揭秘 ---------------- */
  function chooserPickPan(chosenPan) {
    if (state.step !== "choose") return;
    state.chooserPan = chosenPan;
    state.dividerPan = chosenPan === "left" ? "right" : "left";
    state.step = "execute";

    const choKey = state.chooserKey;
    const divKey = state.dividerKey;
    const choName = playerName(choKey);
    const divName = playerName(divKey);

    // 揭晓火漆盲盒
    const bluffCard = state.items.find((c) => c.id === state.bluffCardId);
    if (bluffCard) {
      if (AudioFX.foilScratch) AudioFX.foilScratch();
      const wentToChooser = bluffCard.location === chosenPan;
      const takerName = wentToChooser ? choName : divName;
      const isGood = bluffCard.type === "crown" || bluffCard.type === "shield";
      if (isGood) AudioFX.fanfare();
      else AudioFX.danger();

      state.bluffRevealMsg =
        `<strong>火漆盲盒当场炸裂揭晓！</strong> 暗扣在${bluffCard.location === "left" ? "左托盘（盘 I）" : "右托盘（盘 II）"}底下的真身竟是 —— ` +
        `<strong>「${esc(bluffCard.title)}」</strong>！已落入 <strong>${esc(takerName)}</strong> 囊中！`;
    } else {
      AudioFX.ding();
      state.bluffRevealMsg = "";
    }

    // 结算皇冠与护盾，并组建待执行的刑单队列
    state.execQueue = [];
    const processPan = (panSide, ownerKey, ticklerKey) => {
      const panCards = state.items.filter((c) => c.location === panSide);
      panCards.forEach((c) => {
        if (c.type === "crown") {
          state.scores[ownerKey].crowns += c.crowns || 1;
        } else if (c.type === "shield") {
          state.scores[ownerKey].shields += c.shields || 1;
        } else if (c.type === "tickle" || c.type === "interrogate") {
          state.execQueue.push({
            uid: `ex_${c.id}`,
            card: c,
            victimKey: ownerKey,
            ticklerKey,
            panLabel: panSide === "left" ? "盘 I" : "盘 II",
            status: "pending", // "pending" | "done" | "shielded"
          });
        }
      });
    };

    // 先选者盘先交割，调配师盘随后交割
    processPan(state.chooserPan, choKey, divKey);
    processPan(state.dividerPan, divKey, choKey);

    renderArena();
    updateBrassScalePhysics(false);

    const ledgerEl = $("#execution-ledger");
    if (ledgerEl) {
      setTimeout(() => ledgerEl.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
    }
  }

  function renderExecutionLedger() {
    const banner = $("#bluff-reveal-banner");
    if (state.bluffRevealMsg) {
      banner.hidden = false;
      banner.innerHTML = state.bluffRevealMsg;
    } else {
      banner.hidden = true;
    }

    const pendingCount = state.execQueue.filter((it) => it.status === "pending").length;
    $("#ledger-progress-pill").textContent = pendingCount > 0 ? `待交割 ${pendingCount} 项` : "本轮已全数交割";

    const listEl = $("#execution-queue-list");
    if (!state.execQueue.length) {
      listEl.innerHTML = `<div class="ledger-peace-note">本轮所有刑牌均已化为乌有，双方净收皇冠与护盾，可直接进入下一轮！</div>`;
    } else {
      listEl.innerHTML = state.execQueue.map((item) => {
        const vName = playerName(item.victimKey);
        const tName = playerName(item.ticklerKey);
        const vShields = state.scores[item.victimKey].shields;
        const isDone = item.status !== "pending";

        let actionBtns = "";
        if (item.status === "done") {
          actionBtns = `<span class="count-pill">已行刑交割</span>`;
        } else if (item.status === "shielded") {
          actionBtns = `<span class="count-pill">已碎盾免刑</span>`;
        } else {
          actionBtns =
            `<button type="button" class="btn btn-danger btn-small btn-exec-timer" data-uid="${item.uid}">启动圆环计时（${item.card.seconds}秒）</button>` +
            (vShields > 0
              ? `<button type="button" class="btn btn-success btn-small btn-exec-shield" data-uid="${item.uid}">捏碎护盾免刑（剩 ${vShields} 盾）</button>`
              : "") +
            `<button type="button" class="btn btn-outline btn-small btn-exec-quick" data-uid="${item.uid}">线下已执行</button>`;
        }

        return (
          `<div class="exec-row${isDone ? " done" : ""}">` +
          `<div class="exec-info">` +
          `<div class="exec-actors">` +
          `<span>[${item.panLabel}]</span>` +
          `<span>施刑官：${esc(tName)} → 受刑者：${esc(vName)}</span>` +
          `</div>` +
          `<div class="exec-title">${esc(item.card.title)}</div>` +
          `<div class="exec-detail">${esc(item.card.desc)}</div>` +
          `</div>` +
          `<div class="exec-btns">${actionBtns}</div>` +
          `</div>`
        );
      }).join("");
    }

    const isFinalRound = state.round >= prefs.totalRounds;
    const nextBtn = $("#btn-next-round");
    nextBtn.disabled = pendingCount > 0;
    $("#next-round-label").textContent = pendingCount > 0
      ? `请先完成上方 ${pendingCount} 项刑罚交割`
      : isFinalRound
        ? "全部轮次战罢 · 开启皇冠终局裁决 →"
        : `进入第 ${state.round + 1} / ${prefs.totalRounds} 轮（攻守互换）→`;

    // 绑定执行按钮
    $$(".btn-exec-timer", listEl).forEach((btn) => {
      btn.addEventListener("click", () => executeQueueItemWithTimer(btn.dataset.uid));
    });
    $$(".btn-exec-shield", listEl).forEach((btn) => {
      btn.addEventListener("click", () => shieldQueueItem(btn.dataset.uid));
    });
    $$(".btn-exec-quick", listEl).forEach((btn) => {
      btn.addEventListener("click", () => markQueueItemDone(btn.dataset.uid));
    });
  }

  async function executeQueueItemWithTimer(uid) {
    const item = state.execQueue.find((it) => it.uid === uid);
    if (!item || item.status !== "pending") return;

    const vName = playerName(item.victimKey);
    const tName = playerName(item.ticklerKey);
    const sec = item.card.seconds || 30;

    if (Biomech && Biomech.runTimer) {
      const res = await Biomech.runTimer({
        title: `${tName} 施刑 → ${vName}`,
        desc: `${esc(item.card.desc)}`,
        minutes: sec / 60,
        failAddsMinutes: 0.5,
        canEarlyFinish: true,
        icon: item.card.type === "interrogate" ? "interrogate" : "punish",
      });
      if (res && res.result === "surrender") {
        // 若受刑者当场认输，对手直接加赠 3 顶皇冠！
        state.scores[item.ticklerKey].crowns += 3;
      }
    } else {
      AudioFX.success();
    }

    item.status = "done";
    state.scores[item.victimKey].endured += 1;
    syncTopHUD();
    renderExecutionLedger();
  }

  function shieldQueueItem(uid) {
    const item = state.execQueue.find((it) => it.uid === uid);
    if (!item || item.status !== "pending") return;
    if (state.scores[item.victimKey].shields <= 0) return;

    state.scores[item.victimKey].shields -= 1;
    item.status = "shielded";
    AudioFX.magic();
    haptic([20, 30, 20]);
    syncTopHUD();
    renderExecutionLedger();
  }

  function markQueueItemDone(uid) {
    const item = state.execQueue.find((it) => it.uid === uid);
    if (!item || item.status !== "pending") return;
    item.status = "done";
    state.scores[item.victimKey].endured += 1;
    AudioFX.ding();
    renderExecutionLedger();
  }

  /* ---------------- 轮次推进、20秒平局生死决胜与终局加冕 ---------------- */
  async function advanceAfterRound() {
    if (state.round < prefs.totalRounds) {
      AudioFX.tick();
      startRound(state.round + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // 终局皇冠清算
    const cA = state.scores.A.crowns;
    const cB = state.scores.B.crowns;

    if (cA > cB) {
      crownChampion("A", false);
    } else if (cB > cA) {
      crownChampion("B", false);
    } else {
      await runSuddenDeathShowdown();
    }
  }

  async function runSuddenDeathShowdown() {
    AudioFX.danger();
    const duelCard = generateTickleCard("sudden_death", true);
    duelCard.seconds = 20;

    if (Biomech && Biomech.showModal) {
      const startTimer = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "scale",
          tag: "SUDDEN DEATH · 平局生死加赛",
          tagCls: "tag-danger",
          title: `皇冠 ${state.scores.A.crowns} : ${state.scores.B.crowns} 绝平！开启 20 秒生死决胜！`,
          desc: `双方皇冠数分毫不差！现抽取对称生死决胜令：<br><b>【${esc(duelCard.posture)}】以 ${esc(duelCard.toolName)} 狂挠 ${esc(duelCard.part)} 20 秒</b>！<br>两人轮流各受 20 秒（或同时互挠 20 秒），谁先笑出声/缩身破防谁落败！`,
          sub: "点击下方按钮启动 20 秒生死圆环计时器，随后裁定胜出者",
        }),
        [
          { text: "启动 20 秒生死读秒", cls: "btn-gold", value: "timer" },
          { text: "直接裁定加赛赢家", cls: "btn-outline", value: "judge" },
        ]
      );

      if (startTimer === "timer" && Biomech.runTimer) {
        await Biomech.runTimer({
          title: "生死加赛 · 20 秒极限忍笑对决",
          desc: `对决部位：<b>${esc(duelCard.part)}</b>（器具：<b>${esc(duelCard.toolName)}</b>）—— 撑住 20 秒不破防者夺走终极大奖！`,
          minutes: 20 / 60,
          failAddsMinutes: 0,
          canEarlyFinish: true,
          icon: "challenge",
        });
      }

      const winnerKey = await Biomech.showModal(
        Biomech.cardHTML({
          icon: "trophy",
          tag: "FINAL VERDICT · 生死决胜裁定",
          tagCls: "tag-reverse",
          title: "20 秒生死对决 · 谁笑到了最后？",
          desc: "请双方秉公点选在 20 秒加赛中定力更胜一筹的终极赢家：",
        }),
        [
          { text: `${esc(playerA)} 绝杀夺冠`, cls: "btn-gold", value: "A" },
          { text: `${esc(playerB)} 绝杀夺冠`, cls: "btn-gold", value: "B" },
        ]
      );
      state.scores[winnerKey || "A"].crowns += 1;
      crownChampion(winnerKey || "A", true);
    } else {
      state.scores.A.crowns += 1;
      crownChampion("A", true);
    }
  }

  function crownChampion(winnerKey, viaSuddenDeath) {
    const winName = playerName(winnerKey);
    const loseKey = winnerKey === "A" ? "B" : "A";
    const loseName = playerName(loseKey);
    const wScore = state.scores[winnerKey];
    const lScore = state.scores[loseKey];

    const summaryDesc = viaSuddenDeath
      ? `历经 ${prefs.totalRounds} 轮天平博弈绝平后，<b>${esc(winName)}</b> 在 20 秒生死决胜局中一举绝杀 <b>${esc(loseName)}</b>（终局皇冠 ${wScore.crowns} : ${lScore.crowns}），加冕双生天平总冠军！`
      : `历经 ${prefs.totalRounds} 轮人性分盘博弈，<b>${esc(winName)}</b> 以 <b>${wScore.crowns} 枚胜利皇冠</b>（扛刑 ${wScore.endured} 次）力压 <b>${esc(loseName)}</b>（${lScore.crowns} 枚皇冠 · 扛刑 ${lScore.endured} 次），荣登天平主宰！`;

    if (Biomech && Biomech.showVictory) {
      Biomech.showVictory({
        title: `${winName} · 荣膺天平桂冠`,
        desc: summaryDesc,
        winReward: `${loseName} 兑现犒赏：${prefs.winReward}`,
        replayText: "重架天平再来一局",
        lobbyHref: "../../index.html",
        onReplay: returnToSetup,
      });
    } else {
      returnToSetup();
    }
  }

  function returnToSetup() {
    if (Biomech && Biomech.closeModal) Biomech.closeModal();
    $("#modal-overlay").classList.remove("active");
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents() {
    ["#input-player-a", "#input-player-b", "#input-win-reward"].forEach((sel) => {
      $(sel).addEventListener("input", refreshSetupSummary);
      $(sel).addEventListener("change", persistSetupSettings);
    });
    $("#input-blind-weight").addEventListener("change", persistSetupSettings);

    $("#btn-swap-names").addEventListener("click", () => {
      AudioFX.tick();
      const tmp = $("#input-player-a").value;
      $("#input-player-a").value = $("#input-player-b").value;
      $("#input-player-b").value = tmp;
      persistSetupSettings();
    });

    $$("#rounds-selector .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setRoundsUI(Number(btn.dataset.rounds));
        persistSetupSettings();
      });
    });

    $$("#tier-selector .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setTierUI(Number(btn.dataset.tier));
        persistSetupSettings();
      });
    });

    $$(".btn-sound-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const enabled = AudioFX.toggle ? AudioFX.toggle() : (AudioFX.enabled = !AudioFX.enabled);
        if (enabled) AudioFX.tick();
        if (ProfileStore) ProfileStore.saveShared({ soundEnabled: enabled });
        syncSoundButtons();
      });
    });

    $("#btn-start").addEventListener("click", startNewGame);
    $("#btn-back-setup").addEventListener("click", () => {
      AudioFX.tick();
      returnToSetup();
    });

    $("#btn-auto-split").addEventListener("click", autoSplitItems);
    $("#btn-reset-split").addEventListener("click", resetSplitToPool);
    $("#btn-lock-pans").addEventListener("click", lockDistribution);

    $("#btn-choose-left").addEventListener("click", () => chooserPickPan("left"));
    $("#btn-choose-right").addEventListener("click", () => chooserPickPan("right"));

    $("#btn-next-round").addEventListener("click", advanceAfterRound);
  }

  function init() {
    if (Biomech && Biomech.initAmbientCanvas) {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }
    loadInitialSettings();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
