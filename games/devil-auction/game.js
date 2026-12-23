"use strict";

/* ==========================================================================
 *  金羽秘境 · IX — 《恶魔契约 · 请君入瓮》 (games/devil-auction/game.js)
 *  六阶机械黄铜棘轮吹牛叫板 + 时间戳火漆禁语密函猎杀
 * ========================================================================== */
(function () {
  const SLUG = "devil-auction";
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const LP = window.LaPlume || {};
  const AudioFX = LP.AudioFX || {
    enabled: true,
    ensure() {},
    tick() {},
    ding() {},
    wheelTick() {},
    gavelSlam() {},
    alarmBeep() {},
    success() {},
    fail() {},
    danger() {},
    fanfare() {},
    magic() {},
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
      interrogations: ["坦白交代：今天全身最怕被攻破的弱点是哪里？"],
      blockedParts: [],
      massager: true,
      spank: false,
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
  const shuffle = Biomech.shuffle || ((arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  });

  /* ---------------- 六阶机械黄铜棘轮定义 ---------------- */
  const RATCHET_NOTCHES = [
    {
      notch: 1,
      roman: "I",
      durationSec: 30,
      crowns: 1,
      minCruelty: 1,
      maxCruelty: 1,
      label: "30秒 · 温和轻羽",
      ruleTag: "轻柔试水 · 稳拿 1 冠",
    },
    {
      notch: 2,
      roman: "II",
      durationSec: 45,
      crowns: 1,
      minCruelty: 1,
      maxCruelty: 2,
      label: "45秒 · 标准器具",
      ruleTag: "常规火力 · 试探虚实",
    },
    {
      notch: 3,
      roman: "III",
      durationSec: 60,
      crowns: 1,
      minCruelty: 2,
      maxCruelty: 2,
      forbidLaugh: true,
      label: "60秒 · 禁笑忍耐",
      ruleTag: "严禁出声漏笑，破功即换快攻节奏",
    },
    {
      notch: 4,
      roman: "IV",
      durationSec: 90,
      crowns: 2,
      minCruelty: 2,
      maxCruelty: 3,
      withInterrogation: true,
      label: "90秒 · 残忍器具 + 拷问",
      ruleTag: "赌注跃升 2 冠 · 边受刑边答羞耻拷问",
    },
    {
      notch: 5,
      roman: "V",
      durationSec: 120,
      crowns: 2,
      minCruelty: 3,
      maxCruelty: 3,
      label: "120秒 · 极刑器具专攻",
      ruleTag: "赌注 2 冠 · 高危极刑器具全程锁死",
    },
    {
      notch: 6,
      roman: "VI",
      durationSec: 150,
      crowns: 3,
      minCruelty: 3,
      maxCruelty: 3,
      devilFootBonus: true,
      label: "150秒 · 恶魔满档 + 脚心追加",
      ruleTag: "豪赌 3 冠封顶 · 尾段强制 30秒 脚心/死穴追加！",
    },
  ];

  /* ---------------- 24 条熟人高频火漆禁语词库 ---------------- */
  const TABOO_PRESETS = [
    // 嘴硬逞强 (6)
    { cat: "brag", text: "嘴硬说「我不痒 / 还好吧」" },
    { cat: "brag", text: "挑衅说「就这？ / 没感觉」" },
    { cat: "brag", text: "逞强喊「再来重一点啊」" },
    { cat: "brag", text: "嘴角上扬却死不承认说「没笑」" },
    { cat: "brag", text: "假装镇定点评对方「手法一般」" },
    { cat: "brag", text: "故意生硬转移话题假装无事发生" },
    // 求饶口癖 (6)
    { cat: "beg", text: "求饶喊「等一下 / 停停停」" },
    { cat: "beg", text: "破防脱口喊出「错了 / 我错了」" },
    { cat: "beg", text: "连声喊对方昵称或喊「饶命」" },
    { cat: "beg", text: "讨价还价说「慢一点 / 轻一点」" },
    { cat: "beg", text: "焦急追问「还有多久 / 剩几秒了」" },
    { cat: "beg", text: "倒吸凉气或发出求饶哼唧声" },
    // 肢体本能 (6)
    { cat: "body", text: "本能夹腿、蜷缩脚趾或缩脚躲闪" },
    { cat: "body", text: "下意识伸手去抓执刑官的手腕" },
    { cat: "body", text: "身体扭成麻花或企图翻身逃跑" },
    { cat: "body", text: "憋不住破音大笑持续超过 2 秒" },
    { cat: "body", text: "把脸埋进枕头或抬手捂脸" },
    { cat: "body", text: "腰腹突然绷紧弹起或双肩狂抖" },
    // 话术诱导 (6)
    { cat: "trap", text: "聊天被套话说出诱导词「羽毛 / 脚心」" },
    { cat: "trap", text: "对话中不小心说出「痒」字" },
    { cat: "trap", text: "顺着话头说出「请客 / 大餐 / 皇冠」" },
    { cat: "trap", text: "被搭话后沉默装死超过 5 秒不接话" },
    { cat: "trap", text: "回答提问时用「不知道 / 忘了」敷衍" },
    { cat: "trap", text: "脱口说出「不要 / 别碰」禁词" },
  ];

  const CROWN_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.5 18.5L5.5 7.8l4.5 4.2L12 5.2l2 6.8 4.5-4.2 2 10.7H3.5z"/></svg>`;

  const INTACT_SEAL_SVG = `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="wxCrimson" cx="36%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#e34d6f"/>
        <stop offset="55%" stop-color="#a11e3c"/>
        <stop offset="100%" stop-color="#580c1f"/>
      </radialGradient>
    </defs>
    <path d="M32 4C40 3 47 7 53 13C59 19 61 27 59 35C58 43 55 51 48 56C40 60 31 61 23 58C14 55 7 49 5 40C3 31 5 21 11 14C17 7 24 5 32 4Z" fill="url(#wxCrimson)" stroke="#f0cc88" stroke-width="1.4"/>
    <circle cx="32" cy="32" r="19" stroke="#f6dfa4" stroke-width="1.1" stroke-dasharray="2.5 2"/>
    <path d="M22 39L24.8 25L32 31L39.2 25L42 39H22Z" fill="#f5dca0" stroke="#fff7e0" stroke-width="0.9" stroke-linejoin="round"/>
  </svg>`;

  const SHATTERED_SEAL_SVG = `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 18L27 29L19 49L8 38L12 18Z" fill="#7c152e" stroke="#f29cb0" stroke-width="1.2"/>
    <path d="M34 7L53 15L46 31L31 25L34 7Z" fill="#981b39" stroke="#f5c98b" stroke-width="1.2"/>
    <path d="M33 34L56 38L47 56L28 53L33 34Z" fill="#6b1026" stroke="#f29cb0" stroke-width="1.2"/>
    <path d="M26 11L31 28L22 35L35 34L27 52" stroke="#fff0c4" stroke-width="2" stroke-linecap="round"/>
  </svg>`;

  const DEFAULT_CFG = {
    targetCrowns: 3,
    waxTabooEnabled: true,
    winReward: "对方请客大餐一顿",
  };

  /* ---------------- 游戏运行状态 ---------------- */
  let shared = ProfileStore.loadShared();
  let cfg = ProfileStore.loadGame(SLUG, DEFAULT_CFG);

  const match = {
    playerA: "宝贝",
    playerB: "主人",
    crownsA: 0,
    crownsB: 0,
    targetCrowns: 3,
    round: 1,
    openerIdx: 0, // 0 => A, 1 => B

    // 第一幕棘轮竞拍状态
    notch: 1,
    boasterIdx: 0,  // 刚刚夸口推到当前档位的人
    deciderIdx: 1,  // 当前执槌抉择的人
    basePosture: "坐姿悬脚",
    basePart: "脚心",
    baseFeetExposed: true,
    notchTools: {}, // notch(1..6) -> matched tool object

    // 第二幕行刑与火漆密函状态
    endurerIdx: 0,
    ticklerIdx: 1,
    activeTool: { name: "羽毛", cruelty: 1 },
    interrogationText: "",
    footBonusText: "",

    activeDraftSlot: 0,
    presetFilterCat: "all",
    draftPhrases: [
      "嘴硬说「我不痒 / 还好吧」",
      "本能夹腿、蜷缩脚趾或缩脚躲闪",
    ],
    envelopes: [], // [{ phrase, timestamp, shattered, peeking, penaltyNote }]

    execTotalSec: 60,
    execRemainSec: 60,
    execPaused: false,
    execTimerId: 0,
    roundResolved: false,
  };

  /* ---------------- 辅助工具 ---------------- */
  function playerName(idx) {
    return idx === 0 ? match.playerA : match.playerB;
  }

  function formatClockStamp(d = new Date()) {
    return [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }

  function toRoman(num) {
    const map = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    return map[num] || String(num);
  }

  function syncSoundButtons() {
    const on = AudioFX.enabled !== false;
    ["#btn-sound-setup", "#btn-sound"].forEach((sel) => {
      const btn = $(sel);
      if (btn) btn.setAttribute("data-sound", on ? "on" : "off");
    });
  }

  function toggleSound() {
    if (typeof AudioFX.toggle === "function") AudioFX.toggle();
    else AudioFX.enabled = !AudioFX.enabled;
    if (AudioFX.enabled) AudioFX.tick();
    syncSoundButtons();
  }

  /* ---------------- 设置页表单与持久化 ---------------- */
  function setActiveCrownCard(val) {
    $$("#crowns-options .opt-card").forEach((btn) => {
      const on = btn.dataset.value === String(val);
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", on ? "true" : "false");
    });
  }

  function getSelectedCrowns() {
    const active = $("#crowns-options .opt-card.active");
    return active ? Number(active.dataset.value) || 3 : 3;
  }

  function loadSetupForm() {
    shared = ProfileStore.loadShared();
    cfg = ProfileStore.loadGame(SLUG, DEFAULT_CFG);

    $("#input-player-a").value = shared.victim || "宝贝";
    $("#input-player-b").value = shared.master || "主人";
    setActiveCrownCard(cfg.targetCrowns || 3);
    $("#input-wax-taboo").checked = cfg.waxTabooEnabled !== false;
    $("#input-win-reward").value = cfg.winReward || DEFAULT_CFG.winReward;
    updateSetupSummary();
  }

  function persistSetup() {
    const playerA = ($("#input-player-a").value || "").trim() || "宝贝";
    const playerB = ($("#input-player-b").value || "").trim() || "主人";
    const targetCrowns = getSelectedCrowns();
    const waxTabooEnabled = !!$("#input-wax-taboo").checked;
    const winReward = ($("#input-win-reward").value || "").trim() || DEFAULT_CFG.winReward;

    ProfileStore.saveShared({ victim: playerA, master: playerB });
    shared = ProfileStore.loadShared();

    cfg = { targetCrowns, waxTabooEnabled, winReward };
    ProfileStore.saveGame(SLUG, cfg);
    updateSetupSummary();
  }

  function updateSetupSummary() {
    const a = ($("#input-player-a").value || "").trim() || "宝贝";
    const b = ($("#input-player-b").value || "").trim() || "主人";
    const c = getSelectedCrowns();
    const wax = !!$("#input-wax-taboo").checked;
    const rew = ($("#input-win-reward").value || "").trim() || DEFAULT_CFG.winReward;

    const crownNames = {
      2: "2 顶皇冠（速战）",
      3: "3 顶皇冠（标准）",
      5: "5 顶皇冠（鏖战）",
    };
    $("#sum-player-a").textContent = a;
    $("#sum-player-b").textContent = b;
    $("#sum-crowns").textContent = crownNames[c] || `${c} 顶皇冠`;
    $("#sum-wax").textContent = wax ? "已开启 · 每轮 2 封" : "已关闭";
    $("#sum-reward").textContent = rew;
  }

  /* ---------------- 本轮三元兼容底牌 & 六档器具映射 ---------------- */
  function generateRoundBaseContract(avoidPosture) {
    shared = ProfileStore.loadShared();
    const postures = (shared.postures && shared.postures.length)
      ? shared.postures
      : (Biomech.DEFAULT_POSTURES || ["平躺", "跪坐", "足枷", "坐姿悬脚", "大字束缚"]);
    const eligible = typeof Biomech.filterCompatiblePostures === "function"
      ? Biomech.filterCompatiblePostures({})
      : postures;
    const pool = eligible.length > 1 && avoidPosture
      ? eligible.filter((p) => p !== avoidPosture)
      : (eligible.length ? eligible : postures);
    const posture = pick(pool);

    const prof = typeof Biomech.getPostureProfile === "function"
      ? Biomech.getPostureProfile(posture)
      : { parts: ["脚心", "腰侧", "腋窝", "肚子"], feet: true };

    const part = pick(prof.parts);

    // 收集与当前姿态 & 部位物理兼容的器具池
    const allTools = (shared.tools && shared.tools.length)
      ? shared.tools.slice()
      : [
          { name: "羽毛", cruelty: 1 },
          { name: "手指", cruelty: 1 },
          { name: "毛刷", cruelty: 2 },
          { name: "电动牙刷", cruelty: 3 },
        ];
    if (shared.massager && prof.feet && part === "脚心" && Biomech.MASSAGER_TOOL) {
      allTools.push({ ...Biomech.MASSAGER_TOOL });
    }

    let compatTools = allTools.filter((t) => {
      if ((t.spank || t.massager) && (!prof.feet || part !== "脚心")) return false;
      const allowed = typeof Biomech.getToolAllowedParts === "function"
        ? Biomech.getToolAllowedParts(t)
        : prof.parts;
      return allowed.includes(part);
    });
    if (!compatTools.length) {
      compatTools = [{ name: "手指", cruelty: 1 }, { name: "羽毛", cruelty: 1 }];
    }

    const pickForCruelty = (minC, maxC) => {
      let exact = compatTools.filter((t) => t.cruelty >= minC && t.cruelty <= maxC);
      if (!exact.length) exact = compatTools.filter((t) => t.cruelty >= minC);
      if (!exact.length) {
        const sorted = compatTools.slice().sort((a, b) => (b.cruelty || 1) - (a.cruelty || 1));
        return minC >= 2 ? sorted[0] : sorted[sorted.length - 1];
      }
      return pick(exact);
    };

    const notchTools = {};
    RATCHET_NOTCHES.forEach((n) => {
      notchTools[n.notch] = pickForCruelty(n.minCruelty, n.maxCruelty);
    });

    match.basePosture = posture;
    match.basePart = part;
    match.baseFeetExposed = !!prof.feet;
    match.notchTools = notchTools;
  }

  /* ---------------- 顶部皇冠计分长廊渲染 ---------------- */
  function renderScoreboard(highlightIdx = -1) {
    $("#score-name-a").textContent = match.playerA;
    $("#score-name-b").textContent = match.playerB;
    $("#round-label").textContent = `ROUND ${toRoman(match.round)}`;
    $("#target-crowns-note").textContent = `集满 ${match.targetCrowns} 冠加冕`;
    $("#header-round-sub").textContent = `第 ${match.round} 轮 · ${match.playerA} (${match.crownsA}冠) vs ${match.playerB} (${match.crownsB}冠)`;

    const renderGems = (containerSel, count) => {
      const box = $(containerSel);
      let html = "";
      const slots = Math.max(match.targetCrowns, count);
      for (let i = 0; i < slots; i++) {
        html += `<span class="crown-slot${i < count ? " earned" : ""}">${CROWN_SVG}</span>`;
      }
      box.innerHTML = html;
    };
    renderGems("#crown-gems-a", match.crownsA);
    renderGems("#crown-gems-b", match.crownsB);

    $("#contender-a").classList.toggle("turn-highlight", highlightIdx === 0);
    $("#contender-b").classList.toggle("turn-highlight", highlightIdx === 1);
  }

  /* ---------------- 第一幕：六阶机械黄铜棘轮渲染与交互 ---------------- */
  function beginRoundRatchet() {
    clearInterval(match.execTimerId);
    match.roundResolved = false;
    match.notch = 1;
    match.boasterIdx = match.openerIdx;
    match.deciderIdx = 1 - match.openerIdx;

    generateRoundBaseContract(match.basePosture);

    $("#phase-badge").textContent = "第一幕 · 黄铜棘轮叫板";
    $("#stage-ratchet").hidden = false;
    $("#stage-wax-prep").hidden = true;
    $("#stage-execution").hidden = true;

    renderRatchetStage();
  }

  function renderRatchetStage() {
    renderScoreboard(match.deciderIdx);

    $("#base-posture").textContent = match.basePosture;
    $("#base-part").textContent = match.basePart;
    $("#btn-reroll-base").disabled = match.notch > 1;
    $("#btn-reroll-base").title = match.notch > 1 ? "已开始推杆加码，底牌已锁定" : "重新抽取本轮姿态与部位";

    const curDef = RATCHET_NOTCHES[match.notch - 1];
    const curTool = match.notchTools[match.notch] || { name: "羽毛", cruelty: 1 };

    $("#anp-tier").textContent = `当前档位 · 第 ${match.notch} 档 (${curDef.roman})`;
    $("#anp-stakes").textContent = `赌注 ${curDef.crowns} 顶皇冠`;
    $("#anp-detail").textContent = `${curDef.label}（配器：${curTool.name}）— ${curDef.ruleTag}`;

    const boaster = playerName(match.boasterIdx);
    const decider = playerName(match.deciderIdx);
    $("#boaster-name").textContent = boaster;
    $("#boaster-claim").textContent = `「第 ${match.notch} 档（${curDef.durationSec}秒 · 赌 ${curDef.crowns} 冠）我敢接！」`;
    $("#decider-name").textContent = decider;

    const pushBtn = $("#btn-push-ratchet");
    const pushTxt = $("#push-btn-text");
    if (match.notch >= 6) {
      pushBtn.disabled = true;
      pushTxt.textContent = "已达恶魔满档 VI · 请直接落槌！";
      $("#decider-sub").innerHTML =
        `<strong>${esc(boaster)}</strong> 竟敢把棘轮推上第 6 档恶魔满档！现在一槌拍下，让 TA 亲自躺上刑台承受 150 秒极刑！`;
    } else {
      const nextDef = RATCHET_NOTCHES[match.notch];
      pushBtn.disabled = false;
      pushTxt.textContent = `上推棘轮 · 加码至第 ${nextDef.notch} 档 (${nextDef.durationSec}秒/${nextDef.crowns}冠) ▲`;
      $("#decider-sub").innerHTML =
        `若落槌定音，<strong>${esc(boaster)}</strong> 必须躺上刑台兑现第 ${match.notch} 档；若你上推棘轮，则换你叫板第 ${nextDef.notch} 档逼对方表态！`;
    }

    // 机械推杆高度与余烬热力条 (1..6 => 8.3% .. 91.6%)
    const leverPct = ((match.notch - 0.5) / 6) * 100;
    const fillPct = (match.notch / 6) * 100;
    $("#brass-lever-knob").style.setProperty("--lever-bottom", `${leverPct.toFixed(2)}%`);
    $("#brass-ember-fill").style.height = `${fillPct.toFixed(1)}%`;
    $("#ember-level-badge").textContent = `NOTCH ${curDef.roman} / VI`;

    // 自上而下渲染 VI -> I 六块铭牌
    const listEl = $("#ratchet-notches-list");
    const reversed = RATCHET_NOTCHES.slice().reverse();
    listEl.innerHTML = reversed
      .map((n) => {
        const isCur = n.notch === match.notch;
        const isPassed = n.notch < match.notch;
        const isNext = n.notch === match.notch + 1;
        const t = match.notchTools[n.notch] || { name: "羽毛" };
        const cls = [
          "notch-plate",
          isCur ? "active" : "",
          isCur && n.notch === 6 ? "devil-max" : "",
          isPassed ? "passed" : "",
          isNext ? "next-clickable" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const crownsIcons = Array.from({ length: n.crowns }, () => CROWN_SVG).join("");
        return (
          `<div class="${cls}" data-notch="${n.notch}">` +
          `<div class="notch-left">` +
          `<span class="notch-roman">${n.roman}</span>` +
          `<div class="notch-copy">` +
          `<span class="notch-title">${esc(n.label)}</span>` +
          `<span class="notch-sub">配器：${esc(t.name)} · ${esc(n.ruleTag)}</span>` +
          `</div></div>` +
          `<span class="notch-crowns-badge" title="赌注 ${n.crowns} 顶皇冠">${crownsIcons}<span>×${n.crowns}</span></span>` +
          `</div>`
        );
      })
      .join("");

    const nextCard = listEl.querySelector(".notch-plate.next-clickable");
    if (nextCard) {
      nextCard.addEventListener("click", handlePushRatchet);
    }
  }

  function handlePushRatchet() {
    if (match.notch >= 6) return;
    AudioFX.ensure();
    AudioFX.wheelTick();
    if (LP.haptic) LP.haptic(22);

    match.notch++;
    // 当前抉择者上推了棘轮，因此成为新的夸口者，抉择权移交给对方！
    match.boasterIdx = match.deciderIdx;
    match.deciderIdx = 1 - match.deciderIdx;

    renderRatchetStage();
  }

  function handleSlamGavel() {
    AudioFX.ensure();
    if (typeof AudioFX.gavelSlam === "function") AudioFX.gavelSlam();
    else AudioFX.danger();
    if (LP.haptic) LP.haptic([50, 30, 75]);

    const gavelBtn = $("#btn-slam-gavel");
    gavelBtn.classList.add("slamming");
    setTimeout(() => gavelBtn.classList.remove("slamming"), 380);

    // 落槌定音！刚刚夸口当前档位的 boaster 入瓮受刑，拍槌的 decider 执羽行刑！
    match.endurerIdx = match.boasterIdx;
    match.ticklerIdx = match.deciderIdx;

    const def = RATCHET_NOTCHES[match.notch - 1];
    match.activeTool = { ...(match.notchTools[match.notch] || { name: "毛刷", cruelty: 2 }) };
    match.execTotalSec = def.durationSec;
    match.execRemainSec = def.durationSec;

    match.interrogationText = def.withInterrogation
      ? (typeof Biomech.pickInterrogation === "function"
          ? Biomech.pickInterrogation()
          : pick(shared.interrogations || ["老实招供：刚才往上推棘轮的时候是不是在虚张声势？"]))
      : "";

    if (def.devilFootBonus) {
      const blocked = (shared.blockedParts || []);
      const canFoot = match.baseFeetExposed && !blocked.includes("脚心");
      match.footBonusText = canFoot
        ? "最后 30 秒强制锁定【脚心 / 脚趾缝】极刑狂攻追加！"
        : `最后 30 秒强制对【${match.basePart}】开启无间歇双倍快攻追加！`;
    } else {
      match.footBonusText = "";
    }

    setTimeout(() => {
      if (cfg.waxTabooEnabled) {
        openWaxSealPrepStage();
      } else {
        match.envelopes = [];
        openExecutionArena();
      }
    }, 240);
  }

  /* ---------------- 第二幕 A：24 预设 + 手写火漆禁语暗封台 ---------------- */
  function randomizeTwoTaboos() {
    const pair = shuffle(TABOO_PRESETS).slice(0, 2);
    match.draftPhrases = [pair[0].text, pair[1].text];
  }

  function openWaxSealPrepStage() {
    $("#phase-badge").textContent = "第二幕 · 火漆禁语暗封";
    $("#stage-ratchet").hidden = true;
    $("#stage-wax-prep").hidden = false;
    $("#stage-execution").hidden = true;

    const endurer = playerName(match.endurerIdx);
    const tickler = playerName(match.ticklerIdx);
    renderScoreboard(match.ticklerIdx);

    $("#wax-prep-headline").textContent = `落槌成立！请执刑官【${tickler}】暗封 2 道火漆禁语`;
    $("#wax-prep-sub").textContent =
      `请入瓮受刑者【${endurer}】先背过视线摆好【${match.basePosture}】姿态，严禁偷瞄屏幕！`;

    randomizeTwoTaboos();
    match.activeDraftSlot = 0;
    match.presetFilterCat = "all";
    renderWaxPrepUI();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderWaxPrepUI() {
    [0, 1].forEach((idx) => {
      const slot = $(`#seal-slot-${idx}`);
      slot.classList.toggle("active", match.activeDraftSlot === idx);
      $(`#slot-phrase-${idx}`).textContent = match.draftPhrases[idx];
    });

    $$("#preset-cat-tabs .cat-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cat === match.presetFilterCat);
    });

    const filtered = match.presetFilterCat === "all"
      ? TABOO_PRESETS
      : TABOO_PRESETS.filter((p) => p.cat === match.presetFilterCat);

    const grid = $("#taboo-presets-grid");
    grid.innerHTML = filtered
      .map((item) => {
        const picked = match.draftPhrases.includes(item.text);
        return (
          `<button type="button" class="taboo-preset-btn${picked ? " picked" : ""}" data-phrase="${esc(item.text)}">` +
          `${esc(item.text)}</button>`
        );
      })
      .join("");

    grid.querySelectorAll(".taboo-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        const phrase = btn.getAttribute("data-phrase");
        match.draftPhrases[match.activeDraftSlot] = phrase;
        // 自动跳至另一封槽位，点两下即可选满两封
        match.activeDraftSlot = 1 - match.activeDraftSlot;
        renderWaxPrepUI();
      });
    });
  }

  function lockWaxSealsAndStart() {
    AudioFX.ensure();
    AudioFX.magic();
    const stamp = `${formatClockStamp(new Date())} 已火漆封印`;
    match.envelopes = match.draftPhrases.map((phrase, idx) => ({
      idx,
      roman: idx === 0 ? "壹" : "贰",
      phrase,
      timestamp: stamp,
      shattered: false,
      peeking: false,
      penaltyNote: "",
    }));
    openExecutionArena();
  }

  /* ---------------- 第二幕 B：倒计时行刑与火漆击碎 ---------------- */
  const EX_CIRC = 2 * Math.PI * 86;

  function openExecutionArena() {
    $("#phase-badge").textContent = "第二幕 · 请君入瓮行刑中";
    $("#stage-ratchet").hidden = true;
    $("#stage-wax-prep").hidden = true;
    const execStage = $("#stage-execution");
    execStage.hidden = false;

    const hasWax = cfg.waxTabooEnabled && match.envelopes.length > 0;
    execStage.classList.toggle("no-wax-layout", !hasWax);
    $("#exec-envelopes-panel").style.display = hasWax ? "" : "none";

    const def = RATCHET_NOTCHES[match.notch - 1];
    const endurer = playerName(match.endurerIdx);
    const tickler = playerName(match.ticklerIdx);
    renderScoreboard(match.endurerIdx);

    $("#exec-notch-tag").textContent = `第 ${def.notch} 档契约 (${def.roman})`;
    $("#exec-stake-tag").textContent = `赌注 ${def.crowns} 顶皇冠`;
    $("#exec-roles-title").textContent = `${endurer} 入瓮受刑 · ${tickler} 执羽行刑`;
    $("#bankrupt-btn-text").textContent = `撑不住求饶破产！（${tickler} 夺走 ${def.crowns} 冠）`;

    renderExecPrescription();
    renderWaxEnvelopesArena();

    match.execPaused = false;
    $("#btn-pause-exec").textContent = "暂停整备";
    $("#exec-status-note").textContent = "契约倒数进行中 · 熬到归零即夺冠";
    updateExecTimerUI();
    startExecCountdown();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderExecPrescription() {
    const def = RATCHET_NOTCHES[match.notch - 1];
    $("#exec-rx-main").textContent =
      `姿态【${match.basePosture}】 · 执【${match.activeTool.name}】专攻【${match.basePart}】`;

    const notes = [];
    if (def.forbidLaugh) notes.push("禁笑令：严禁漏出笑声，否则执刑官可立即变速猛攻！");
    if (match.interrogationText) notes.push(`羞耻拷问：「${match.interrogationText}」`);
    if (match.footBonusText) notes.push(match.footBonusText);
    if (!notes.length) notes.push(def.ruleTag);
    $("#exec-rx-extra").textContent = notes.join(" ｜ ");
  }

  function renderWaxEnvelopesArena() {
    const grid = $("#wax-envelopes-grid");
    if (!grid) return;
    grid.innerHTML = match.envelopes
      .map((env, i) => {
        if (env.shattered) {
          return (
            `<article class="wax-envelope-card shattered" data-env="${i}">` +
            `<div class="env-top-bar">` +
            `<span class="env-title">火漆禁语密函 · ${env.roman}（火漆已碎裂）</span>` +
            `<span class="env-timestamp">${esc(env.timestamp)}</span>` +
            `</div>` +
            `<div class="env-center-stage">` +
            `<div class="wax-medallion">${SHATTERED_SEAL_SVG}</div>` +
            `<div class="env-secret-box">` +
            `<div class="env-revealed-sin">踩中禁语：「${esc(env.phrase)}」！</div>` +
            `<div class="env-penalty-stamp">${esc(env.penaltyNote)}</div>` +
            `</div></div>` +
            `</article>`
          );
        }
        return (
          `<article class="wax-envelope-card" data-env="${i}">` +
          `<div class="env-top-bar">` +
          `<span class="env-title">火漆禁语密函 · ${env.roman}</span>` +
          `<span class="env-timestamp">${esc(env.timestamp)}</span>` +
          `</div>` +
          `<div class="env-center-stage">` +
          `<div class="wax-medallion">${INTACT_SEAL_SVG}</div>` +
          `<div class="env-secret-box">` +
          `<div class="env-masked-hint" id="env-mask-${i}">火漆完好封存中 · 执刑官边挠边聊诱导受刑者踩坑</div>` +
          `<div class="env-peek-whisper" id="env-peek-${i}" hidden>暗令内容：「${esc(env.phrase)}」</div>` +
          `</div></div>` +
          `<div class="env-action-row">` +
          `<button type="button" class="btn btn-outline btn-small btn-peek-seal" data-peek="${i}">长按指纹偷瞄</button>` +
          `<button type="button" class="btn btn-danger btn-small btn-shatter-seal" data-shatter="${i}">踩中禁语 · 击碎火漆！(+20s)</button>` +
          `</div>` +
          `</article>`
        );
      })
      .join("");

    // 绑定长按指纹偷瞄
    grid.querySelectorAll("[data-peek]").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-peek"));
      const show = (e) => {
        if (e.cancelable) e.preventDefault();
        const mask = $(`#env-mask-${idx}`);
        const peek = $(`#env-peek-${idx}`);
        if (mask && peek) {
          mask.hidden = true;
          peek.hidden = false;
        }
      };
      const hide = () => {
        const mask = $(`#env-mask-${idx}`);
        const peek = $(`#env-peek-${idx}`);
        if (mask && peek) {
          mask.hidden = false;
          peek.hidden = true;
        }
      };
      btn.addEventListener("pointerdown", show);
      btn.addEventListener("pointerup", hide);
      btn.addEventListener("pointercancel", hide);
      btn.addEventListener("pointerleave", hide);
    });

    // 绑定击碎火漆印
    grid.querySelectorAll("[data-shatter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-shatter"));
        shatterWaxEnvelope(idx);
      });
    });
  }

  function upgradeActiveToolOnBreach() {
    shared = ProfileStore.loadShared();
    const prof = typeof Biomech.getPostureProfile === "function"
      ? Biomech.getPostureProfile(match.basePosture)
      : { parts: [match.basePart], feet: match.baseFeetExposed };

    const all = (shared.tools || []).slice();
    if (shared.massager && prof.feet && match.basePart === "脚心" && Biomech.MASSAGER_TOOL) {
      all.push({ ...Biomech.MASSAGER_TOOL });
    }
    const curC = match.activeTool ? (match.activeTool.cruelty || 1) : 1;
    const harder = all.filter((t) => {
      if ((t.spank || t.massager) && (!prof.feet || match.basePart !== "脚心")) return false;
      const allowed = typeof Biomech.getToolAllowedParts === "function"
        ? Biomech.getToolAllowedParts(t)
        : [match.basePart];
      return (t.cruelty || 1) > curC && allowed.includes(match.basePart);
    });
    if (harder.length) {
      match.activeTool = { ...pick(harder) };
      return `刑期 +20秒 & 器具当场升级为【${match.activeTool.name}】！`;
    }
    return `刑期 +20秒 & 当前极刑器具【${match.activeTool.name}】火力全开！`;
  }

  function shatterWaxEnvelope(idx) {
    const env = match.envelopes[idx];
    if (!env || env.shattered || match.roundResolved) return;

    if (typeof AudioFX.gavelSlam === "function") AudioFX.gavelSlam();
    if (typeof AudioFX.alarmBeep === "function") setTimeout(() => AudioFX.alarmBeep(), 120);
    if (LP.haptic) LP.haptic([55, 35, 75]);

    env.shattered = true;
    match.execRemainSec += 20;
    match.execTotalSec = Math.max(match.execTotalSec, match.execRemainSec);
    env.penaltyNote = `${formatClockStamp(new Date())} 触发破戒 · ${upgradeActiveToolOnBreach()}`;

    const chronoPanel = $(".exec-chrono-panel");
    if (chronoPanel) {
      chronoPanel.classList.remove("panel-shake");
      void chronoPanel.offsetWidth;
      chronoPanel.classList.add("panel-shake");
      setTimeout(() => chronoPanel.classList.remove("panel-shake"), 440);
    }

    renderExecPrescription();
    renderWaxEnvelopesArena();
    updateExecTimerUI();
    $("#exec-status-note").textContent = "火漆禁语炸裂！已加罚 +20 秒！";
  }

  function updateExecTimerUI() {
    const sec = Math.max(0, Math.ceil(match.execRemainSec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    $("#exec-digits").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

    const arc = $("#exec-arc");
    if (arc) {
      arc.style.strokeDasharray = EX_CIRC.toFixed(2);
      const ratio = match.execTotalSec > 0 ? Math.max(0, Math.min(1, match.execRemainSec / match.execTotalSec)) : 0;
      arc.style.strokeDashoffset = (EX_CIRC * (1 - ratio)).toFixed(2);
    }
  }

  function startExecCountdown() {
    clearInterval(match.execTimerId);
    match.execTimerId = setInterval(() => {
      if (match.execPaused || match.roundResolved) return;
      match.execRemainSec = Math.max(0, match.execRemainSec - 1);
      if (match.execRemainSec <= 10 && match.execRemainSec > 0) {
        AudioFX.tick();
      }
      updateExecTimerUI();
      if (match.execRemainSec <= 0) {
        clearInterval(match.execTimerId);
        resolveRoundOutcome("survived");
      }
    }, 1000);
  }

  /* ---------------- 单轮皇冠结算与终局夺冠判定 ---------------- */
  async function resolveRoundOutcome(mode) {
    if (match.roundResolved) return;
    match.roundResolved = true;
    clearInterval(match.execTimerId);

    const def = RATCHET_NOTCHES[match.notch - 1];
    const endurer = playerName(match.endurerIdx);
    const tickler = playerName(match.ticklerIdx);

    const winnerIdx = mode === "survived" ? match.endurerIdx : match.ticklerIdx;
    const winner = playerName(winnerIdx);

    if (winnerIdx === 0) match.crownsA += def.crowns;
    else match.crownsB += def.crowns;

    renderScoreboard(winnerIdx);

    if (mode === "survived") AudioFX.success();
    else AudioFX.danger();

    // 检查是否已集满目标皇冠触发整场胜利！
    if (match.crownsA >= match.targetCrowns || match.crownsB >= match.targetCrowns) {
      AudioFX.fanfare();
      if (typeof Biomech.launchConfetti === "function") {
        Biomech.launchConfetti();
      }
      const champion = match.crownsA >= match.targetCrowns ? match.playerA : match.playerB;
      const finalScore = `${esc(match.playerA)} ${match.crownsA} 冠 vs ${esc(match.playerB)} ${match.crownsB} 冠`;
      const descText =
        mode === "survived"
          ? `<b>${esc(endurer)}</b> 硬生生熬过第 ${def.notch} 档契约，一举夺下 <b>${def.crowns} 顶皇冠</b>！<br>最终比分【<b>${finalScore}</b>】，<b>${esc(champion)}</b> 正式加冕恶魔契约之王！`
          : `<b>${esc(endurer)}</b> 在第 ${def.notch} 档刑台上求饶破产，<b>${esc(tickler)}</b> 兵不血刃笑纳 <b>${def.crowns} 顶皇冠</b>！<br>最终比分【<b>${finalScore}</b>】，<b>${esc(champion)}</b> 正式加冕恶魔契约之王！`;

      if (typeof Biomech.showVictory === "function") {
        await Biomech.showVictory({
          title: `${champion} · 恶魔契约加冕夺冠！`,
          desc: descText,
          winReward: cfg.winReward || DEFAULT_CFG.winReward,
          replayText: "再签一局新契约",
          lobbyHref: "../../index.html",
          onReplay: () => returnToSetup(),
        });
      }
      return;
    }

    // 单轮结算弹窗（公开未拆封的火漆禁语真相，拉满喜剧复盘效果！）
    const unshattered = match.envelopes.filter((e) => !e.shattered);
    const revealNote = unshattered.length
      ? `本轮未触发的火漆暗令揭秘：${unshattered.map((e) => `【${e.phrase}】`).join("、")}`
      : match.envelopes.length
        ? "本轮两封火漆禁语密函竟被全数踩爆！"
        : `当前比分：${match.playerA} ${match.crownsA} 冠 · ${match.playerB} ${match.crownsB} 冠`;

    if (typeof Biomech.showModal === "function" && typeof Biomech.cardHTML === "function") {
      await Biomech.showModal(
        Biomech.cardHTML({
          icon: mode === "survived" ? "trophy" : "warn",
          tag: mode === "survived" ? "硬扛兑现成功" : "求饶破产易主",
          tagCls: mode === "survived" ? "tag-reward" : "tag-punish",
          title: `${winner} 夺得 ${def.crowns} 顶皇冠！`,
          desc:
            mode === "survived"
              ? `<b>${esc(endurer)}</b> 说到做到，成功扛满第 ${def.notch} 档刑期，赢走 <b>${def.crowns} 顶皇冠</b>！`
              : `<b>${esc(endurer)}</b> 中途防线崩溃求饶破产！执刑官 <b>${esc(tickler)}</b> 当场截胡夺走 <b>${def.crowns} 顶皇冠</b>！`,
          sub: esc(revealNote),
        }),
        [{ text: `进入第 ${match.round + 1} 轮棘轮叫板 →`, cls: "btn-gold", value: 1 }]
      );
    }

    match.round++;
    match.openerIdx = 1 - match.openerIdx; // 每轮交替先手起拍，绝对公平
    beginRoundRatchet();
  }

  /* ---------------- 赛局启动与返回 ---------------- */
  function startNewMatch() {
    persistSetup();
    ProfileStore.markPlayed(SLUG);
    AudioFX.ensure();
    AudioFX.ding();

    match.playerA = shared.victim || "宝贝";
    match.playerB = shared.master || "主人";
    match.targetCrowns = cfg.targetCrowns || 3;
    match.crownsA = 0;
    match.crownsB = 0;
    match.round = 1;
    match.openerIdx = 0;

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });

    beginRoundRatchet();
  }

  function returnToSetup() {
    clearInterval(match.execTimerId);
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    loadSetupForm();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- 初始化事件绑定 ---------------- */
  function initEvents() {
    if (typeof Biomech.initAmbientCanvas === "function") {
      Biomech.initAmbientCanvas("#ambient-canvas");
    }
    syncSoundButtons();
    loadSetupForm();

    $("#btn-sound-setup").addEventListener("click", toggleSound);
    $("#btn-sound").addEventListener("click", toggleSound);

    $("#btn-swap-players").addEventListener("click", () => {
      AudioFX.tick();
      const tmp = $("#input-player-a").value;
      $("#input-player-a").value = $("#input-player-b").value;
      $("#input-player-b").value = tmp;
      persistSetup();
    });

    ["#input-player-a", "#input-player-b", "#input-win-reward"].forEach((sel) => {
      $(sel).addEventListener("input", persistSetup);
    });
    $("#input-wax-taboo").addEventListener("change", persistSetup);

    $$("#crowns-options .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setActiveCrownCard(btn.dataset.value);
        persistSetup();
      });
    });

    $("#btn-start").addEventListener("click", startNewMatch);
    $("#btn-back-setup").addEventListener("click", () => {
      AudioFX.tick();
      returnToSetup();
    });

    // 第一幕棘轮交互
    $("#btn-reroll-base").addEventListener("click", () => {
      if (match.notch > 1) return;
      AudioFX.wheelTick();
      generateRoundBaseContract(match.basePosture);
      renderRatchetStage();
    });
    $("#btn-push-ratchet").addEventListener("click", handlePushRatchet);
    $("#btn-slam-gavel").addEventListener("click", handleSlamGavel);

    // 第二幕 A：火漆暗封交互
    [0, 1].forEach((idx) => {
      $(`#seal-slot-${idx}`).addEventListener("click", () => {
        AudioFX.tick();
        match.activeDraftSlot = idx;
        renderWaxPrepUI();
      });
    });

    $("#btn-random-seals").addEventListener("click", () => {
      AudioFX.wheelTick();
      randomizeTwoTaboos();
      renderWaxPrepUI();
    });

    $("#btn-apply-custom-taboo").addEventListener("click", () => {
      const input = $("#input-custom-taboo");
      const val = (input.value || "").trim();
      if (!val) return;
      AudioFX.ding();
      match.draftPhrases[match.activeDraftSlot] = val;
      input.value = "";
      match.activeDraftSlot = 1 - match.activeDraftSlot;
      renderWaxPrepUI();
    });
    $("#input-custom-taboo").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        $("#btn-apply-custom-taboo").click();
      }
    });

    $$("#preset-cat-tabs .cat-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        match.presetFilterCat = btn.dataset.cat;
        renderWaxPrepUI();
      });
    });

    $("#btn-lock-seals").addEventListener("click", lockWaxSealsAndStart);

    // 第二幕 B：入瓮行刑交互
    $("#btn-pause-exec").addEventListener("click", () => {
      AudioFX.tick();
      match.execPaused = !match.execPaused;
      $("#btn-pause-exec").textContent = match.execPaused ? "继续行刑计时" : "暂停整备";
      $("#exec-status-note").textContent = match.execPaused ? "已暂停整备" : "契约倒数进行中 · 熬到归零即夺冠";
    });

    $("#btn-bankrupt").addEventListener("click", () => {
      resolveRoundOutcome("bankrupt");
    });

    $("#btn-instant-survive").addEventListener("click", () => {
      resolveRoundOutcome("survived");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEvents);
  } else {
    initEvents();
  }
})();
