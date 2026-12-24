"use strict";

/* ==========================================================
 *  挠痒痒飞行棋 (FeixingQi · Rev 7)
 *  单棋子多层棋盘 · 6 种事件格 · 走过头往回退 · 共享秒制引擎
 * ========================================================== */

const $ = (sel) => document.querySelector(sel);

const AudioFX = window.LaPlume.AudioFX;
const ProfileStore = window.LaPlume.ProfileStore;
const Biomech = window.LaPlume.Biomech;

const {
  SVG_ICONS,
  CRUELTY_NAME,
  DEFAULT_TOOLS,
  DEFAULT_POSTURES,
  DEFAULT_INTERROGATIONS,
  SPANK_FAIL_ADD_HITS,
  RELATIONS,
  esc,
  fmtSec,
  shuffle,
  pick,
  rand,
  sleep,
  renderEmblem,
  cardHTML,
  showModal,
  showAutoModal,
  closeModal,
  initAmbientCanvas,
  runTimer,
  runCounter,
  showVictory,
} = Biomech;

const TOKEN_SVG = `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="tkTokenRing" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#93e4ff"/>
      <stop offset="100%" stop-color="#b7a3ff"/>
    </linearGradient>
    <radialGradient id="tkTokenCore" cx="50%" cy="38%" r="60%">
      <stop offset="0%" stop-color="#1d2f52"/>
      <stop offset="100%" stop-color="#070b16"/>
    </radialGradient>
  </defs>
  <circle cx="24" cy="24" r="20" fill="url(#tkTokenRing)"/>
  <circle cx="24" cy="24" r="16.5" fill="url(#tkTokenCore)" stroke="#93e4ff" stroke-opacity="0.7" stroke-width="1"/>
  <path d="M31 14.5C26 15.2 21.5 19.6 19.8 25.4L17.4 33L18.8 33.6L21.3 28.3C23.5 28.7 26 28 27.8 26.2C26.4 25.8 25.4 24.8 25.4 24.8C25.4 24.8 28.3 24.2 30 22.1C28.8 21.7 28 21.1 28 21.1C28 21.1 30.8 18.8 31 14.5Z" fill="#eef6ff"/>
</svg>`;

function fxTileBurst(pos, color) {
  if (!window.TKFX || !window.TKFX.burst) return;
  const el = document.querySelector(`.cell[data-pos="${pos}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect();
  window.TKFX.burst(r.left + r.width / 2, r.top + r.height / 2, color);
}

/* ==========================================================
 *  常量与题库
 * ========================================================== */
const LS_KEY = "tickle_ludo_settings_v2";
const LS_KEY_V1 = "tickle_ludo_settings_v1";
const SETTINGS_REV = 7;
const MIN_LAYERS = 2;
const MAX_LAYERS = 5;
const LAYER_SIZE = 18;
const DEFAULT_WIN_REWARD = "被请客吃饭一次";
const LEGACY_WIN_REWARD = "对方请客大餐一顿";

const TIER_NAMES = ["热身", "加码", "最狠"];

const RELATION_HINTS = {
  stranger: "初识：只抽大家都放心的内容。",
  friend: "熟人：多一点熟人之间的问题。",
  couple: "情侣：全部内容都会出现。",
};

const DEFAULT_CHALLENGES = [
  { name: "憋笑", desc: "被{tool}挠{part}{dur}，不许笑出声。可以憋、可以扭，笑出声就算输。" },
  { name: "木头人", desc: "摆好姿势一动不动，被{tool}挠{part}{dur}。明显躲开或乱动就算输。" },
  { name: "举手不放", requireHandsFree: true, desc: "双手举过头顶，被{tool}挠{part}{dur}。手放下来就算输。" },
  { name: "脚趾不许动", requireFeet: true, fixedPart: "脚心", desc: "被{tool}挠脚心{dur}，脚趾不许蜷起来。蜷了就算输。" },
  { name: "脚趾夹笔", requireFeet: true, fixedPart: "脚心", desc: "用脚趾夹住一支笔，被{tool}挠脚心{dur}。笔掉了就算输。" },
  { name: "绷脚尖", requireFeet: true, fixedPart: "脚心", desc: "两只脚尖绷直，被{tool}挠脚心{dur}。脚尖勾回来就算输。" },
  { name: "背诗", desc: "被{tool}挠{part}的时候，完整背一首古诗。背错或卡住超过 5 秒就算输（限时{dur}）。" },
  { name: "绕口令", desc: "被{tool}挠{part}的时候，念完「八百标兵奔北坡，炮兵并排北边跑」。嘴瓢超过 2 次就算输（限时{dur}）。" },
  { name: "新闻主播", requireEyesFree: true, requireFaceUp: true, desc: "用新闻联播的腔调念一段手机上的新闻，同时被{tool}挠{part}{dur}。笑场或停顿超过 3 秒就算输。" },
  { name: "霸总上身", desc: "被{tool}挠{part}{dur}，全程板着脸说「就这？」「你在玩火」。笑出来就算输。" },
  { name: "只说反话", desc: "被{tool}挠{part}{dur}，只能说「好舒服」「再来」这种反话。说出「痒」字就算输。" },
  { name: "机器人", desc: "被{tool}挠{part}{dur}，用机器人的声音回答对方 5 个问题。带出笑声就算输。" },
  { name: "方言模式", desc: "被{tool}挠{part}{dur}，只许说方言或英语。冒出一句普通话就算输。" },
  { name: "学猫叫", desc: "被{tool}挠{part}{dur}，想笑的时候只能「喵」。正常笑出声就算输。" },
  { name: "盲打一句话", requireUpright: true, requireHandsFree: true, requireEyesFree: true, desc: "被{tool}挠{part}的时候，在手机上打出对方说的一句话（不许用语音）。限时{dur}，错字超过 2 个就算输。" },
  { name: "灵魂画手", requireUpright: true, requireHandsFree: true, requireEyesFree: true, desc: "被{tool}挠{part}{dur}，在纸上或手机上画出对方的脸。对方认不出是自己就算输。" },
  { name: "端水", requireUpright: true, requireHandsFree: true, requireEyesFree: true, desc: "双手端着半杯水，被{tool}挠{part}{dur}。水洒出来就算输。" },
  { name: "叠硬币", requireUpright: true, requireHandsFree: true, requireEyesFree: true, desc: "用一只手把 5 枚硬币（或瓶盖）叠起来，同时被{tool}挠{part}。限时{dur}，倒了就算输。" },
  { name: "系蝴蝶结", requireUpright: true, requireHandsFree: true, requireEyesFree: true, desc: "被{tool}挠{part}的时候，用鞋带或绳子系一个蝴蝶结。限时{dur}，没系好就算输。" },
  { name: "唱歌不断", desc: "被{tool}挠{part}{dur}，清唱一首歌的副歌。笑断了唱不下去就算输。" },
  { name: "夸夸机", desc: "被{tool}挠{part}{dur}，不停地夸对方，不许重复，停顿超过 3 秒就算输。" },
  { name: "慢慢挠", noElectric: true, desc: "被{tool}用最慢最轻的方式挠{part}{dur}，腰不许扭。扭了就算输。" },
  { name: "闭眼猜", desc: "闭上眼睛{dur}，对方拿{tool}在{part}附近时有时无地挠。吓得缩起来超过 2 次就算输。" },
  { name: "对视不躲", requireEyesFree: true, requireFaceUp: true, rel: ["friend", "couple"], desc: "一直看着对方的眼睛，被{tool}挠{part}{dur}。移开视线超过 2 秒就算输。" },
  { name: "撒娇", rel: ["couple"], desc: "被{tool}挠{part}{dur}，全程用撒娇的语气说话。对方觉得不够嗲就算输。" },
];

const DEFAULT_MINIGAMES = [
  { name: "石头剪刀布", desc: "三局两胜，输的人挨挠。" },
  { name: "互挠对决", requirePart: "腰侧", desc: "两人同时挠对方的腰侧，谁先笑出声谁输。" },
  { name: "对视憋笑", desc: "面对面盯着对方，谁先笑或先移开眼睛谁输。" },
  { name: "抢三十", desc: "从 1 开始轮流报数，每次报 1 个或 2 个数，谁报到 30 谁输。{A}先报。" },
  { name: "猜数字", desc: "{B}心里想一个 1 到 100 的数，{A}来猜，{B}只能说「大了」「小了」。7 次内猜中{A}赢，否则{B}赢。" },
  { name: "词语接龙", desc: "{A}先说一个词，两人轮流接龙（同音字也算），5 秒内接不上的人输。" },
  { name: "说同类", desc: "{B}定一个类别（水果、城市、奶茶牌子都行），两人轮流说，说重复或 5 秒说不出来的人输。" },
  { name: "脚心写字", requirePart: "脚心", desc: "{B}用手指在{A}脚心写一个字，{A}有 3 次机会猜。猜中{A}赢，猜不中{B}赢。" },
  { name: "背上写字", desc: "{B}用手指在{A}背上写一个字，{A}有 3 次机会猜。猜中{A}赢，猜不中{B}赢。" },
  { name: "拇指大战", desc: "两人右手四指扣在一起，用大拇指去压对方的大拇指，压住 3 秒算赢。" },
  { name: "闭眼数 15 秒", desc: "两人一起闭眼在心里数 15 秒，觉得到了就喊「停」，用手机计时。谁更接近 15 秒谁赢。" },
  { name: "别看我指的方向", desc: "{B}喊「这边！」同时手指指向左或右，{A}同时扭头。玩 5 次，{A}有 3 次没扭向手指那边就算{A}赢，否则{B}赢。" },
  { name: "默契考验", rel: ["friend", "couple"], desc: "{B}出 5 道关于自己的二选一（比如「我更爱吃甜还是咸」），{A}答对 4 道算{A}赢，否则{B}赢。" },
];

const DEFAULT_REWARDS = [
  { text: "拿到一张免罚卡：下次踩到惩罚格，直接跳过。", shield: true },
  { text: "拿到一张重抽卡：轮盘结果不满意，可以整套重抽一次。", reroll: true },
  { text: "顺风！再往前走 2 格。", move: 2 },
  { text: "喘口气：歇 1 分钟，{B}给你倒杯水。" },
];

const LEGACY_CHALLENGE_NAMES = new Set([
  "忍笑挑战", "木头人", "静音模式", "高举双手", "脚趾倔强", "脚趾夹夹乐",
  "挠痒背诗", "口算大师", "闻袜子挑战", "憋气大师", "撒娇模式", "花式求饶",
  "新闻联播", "霸总宣言", "深情对视", "反话大师", "机器人语音", "外语方言锁",
  "动物代笑", "手机打字员", "灵魂画手", "端水大师", "一笔画直线", "叠硬币危机",
  "蝴蝶结考验", "绕口令地狱", "K歌不破音", "彩虹屁永动机", "100减7倒数",
  "慢动作折磨", "未知心理战", "脚尖芭蕾",
]);

const LEGACY_MINIGAME_NAMES = new Set([
  "猜数字", "24点", "脚心写字猜字", "成语接龙", "逛三园·限词轰炸", "五秒快问快答",
  "听前奏猜歌", "数字倒背大师", "反义词闪电战", "脚心画图形", "精准盲估15秒",
  "黑白配·反向扭头", "禁语陷阱聊天", "歌词接龙", "情侣默契二选一",
]);

const LEGACY_REWARD_TEXTS = new Set([
  "休息5分钟！对方还要给你捏捏肩放松一下。",
  "喝饮料时间！对方去给你倒一杯你喜欢的饮料。",
  "顺风顺水！直接前进2格！",
  "获得免罚护体卡！下一个惩罚格自动失效。",
  "获得重抽卡！在任何惩罚/挑战的判决出来后，可以用它把姿势、部位、器具、时长整套重抽一次。",
  "甜蜜共生对决！双方互挠 30 秒看谁先笑出声，赢的一方免费获得一张重抽卡（或休息 3 分钟）。",
]);

/* ---------------- 设置加载与迁移（Rev 7） ---------------- */
function cloneChallenge(c) {
  const out = { name: String(c.name || "").trim(), desc: String(c.desc || "").trim() };
  if (Array.isArray(c.rel) && c.rel.length) out.rel = c.rel.slice();
  if (c.requireFeet) out.requireFeet = true;
  if (c.fixedPart) out.fixedPart = String(c.fixedPart);
  if (c.requireHandsFree) out.requireHandsFree = true;
  if (c.requireUpright) out.requireUpright = true;
  if (c.requireEyesFree) out.requireEyesFree = true;
  if (c.requireFaceUp) out.requireFaceUp = true;
  if (c.noElectric) out.noElectric = true;
  return out;
}

function cloneMinigame(g) {
  const out = { name: String(g.name || "").trim(), desc: String(g.desc || "").trim() };
  if (Array.isArray(g.rel) && g.rel.length) out.rel = g.rel.slice();
  if (g.requirePart) out.requirePart = String(g.requirePart);
  return out;
}

function cloneReward(r) {
  const out = { text: String(r.text || "").trim() };
  if (Array.isArray(r.rel) && r.rel.length) out.rel = r.rel.slice();
  if (r.shield) out.shield = true;
  if (r.reroll) out.reroll = true;
  if (r.move) out.move = Number(r.move) || 2;
  return out;
}

function defaultSettings() {
  return {
    victim: "",
    master: "",
    relation: "stranger",
    tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
    postures: DEFAULT_POSTURES.slice(),
    massager: true,
    spank: false,
    rev: SETTINGS_REV,
    layers: 3,
    winReward: DEFAULT_WIN_REWARD,
    challenges: DEFAULT_CHALLENGES.map(cloneChallenge),
    minigames: DEFAULT_MINIGAMES.map(cloneMinigame),
    interrogations: DEFAULT_INTERROGATIONS.map((q) => ({ ...q })),
    rewards: DEFAULT_REWARDS.map(cloneReward),
  };
}

let settings = defaultSettings();

function victimName() {
  return ProfileStore.displayName("victim", settings);
}

function masterName() {
  return ProfileStore.displayName("master", settings);
}

function loadSettings() {
  settings = defaultSettings();

  // 先加载并自动迁移共享档案（含旧名/旧姿势/旧拷问清洗 + 自定义项保留）
  const shared = ProfileStore.loadShared();

  let rawSaved = null;
  let savedRev = SETTINGS_REV;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === "object") {
        rawSaved = s;
        savedRev = Number(s.rev) || 0;
      }
    } else {
      const rawV1 = localStorage.getItem(LS_KEY_V1);
      if (rawV1) {
        savedRev = 0;
        rawSaved = JSON.parse(rawV1);
      }
    }
  } catch (e) {}

  if (rawSaved && typeof rawSaved === "object") {
    if (rawSaved.layers != null) {
      settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(rawSaved.layers) || 3));
    }
    if (typeof rawSaved.winReward === "string") {
      settings.winReward = rawSaved.winReward === LEGACY_WIN_REWARD
        ? DEFAULT_WIN_REWARD
        : rawSaved.winReward;
    }

    if (savedRev < SETTINGS_REV) {
      const defChalNames = new Set(DEFAULT_CHALLENGES.map((c) => c.name));
      const customChals = Array.isArray(rawSaved.challenges)
        ? rawSaved.challenges
            .filter((c) => c && c.name && !LEGACY_CHALLENGE_NAMES.has(c.name) && !defChalNames.has(c.name))
            .map(cloneChallenge)
        : [];
      settings.challenges = [...DEFAULT_CHALLENGES.map(cloneChallenge), ...customChals];

      const defGameNames = new Set(DEFAULT_MINIGAMES.map((g) => g.name));
      const customGames = Array.isArray(rawSaved.minigames)
        ? rawSaved.minigames
            .filter((g) => g && g.name && !LEGACY_MINIGAME_NAMES.has(g.name) && !defGameNames.has(g.name))
            .map(cloneMinigame)
        : [];
      settings.minigames = [...DEFAULT_MINIGAMES.map(cloneMinigame), ...customGames];

      const defRewardTexts = new Set(DEFAULT_REWARDS.map((r) => r.text));
      const customRewards = Array.isArray(rawSaved.rewards)
        ? rawSaved.rewards
            .filter((r) => r && r.text && !LEGACY_REWARD_TEXTS.has(r.text) && !defRewardTexts.has(r.text))
            .map(cloneReward)
        : [];
      settings.rewards = [...DEFAULT_REWARDS.map(cloneReward), ...customRewards];
      settings.rev = SETTINGS_REV;
    } else {
      if (Array.isArray(rawSaved.challenges)) settings.challenges = rawSaved.challenges.map(cloneChallenge);
      if (Array.isArray(rawSaved.minigames)) settings.minigames = rawSaved.minigames.map(cloneMinigame);
      if (Array.isArray(rawSaved.rewards)) settings.rewards = rawSaved.rewards.map(cloneReward);
    }
  }

  // 从共享档案同步玩家、关系、工具、姿势、真心话
  settings.victim = shared.victim || "";
  settings.master = shared.master || "";
  settings.relation = ProfileStore.getRelation(shared);
  settings.tools = shared.tools.map((t) => ({ ...t }));
  settings.postures = shared.postures.slice();
  settings.interrogations = shared.interrogations.map((q) => (typeof q === "string" ? { text: q } : { ...q }));
  settings.massager = !!shared.massager;
  settings.spank = !!shared.spank;

  // 若旧 v2 里仍有未合入共享档案的自定义真心话，合并并清洗旧默认
  if (rawSaved && savedRev < SETTINGS_REV && Array.isArray(rawSaved.interrogations)) {
    const existing = new Set(settings.interrogations.map((q) => q.text));
    let added = false;
    rawSaved.interrogations.forEach((item) => {
      const text = String(typeof item === "string" ? item : item && item.text || "").trim();
      if (!text || ProfileStore.isLegacyInterrogation(text) || existing.has(text)) return;
      existing.add(text);
      settings.interrogations.push({ text });
      added = true;
    });
    if (added) {
      ProfileStore.saveShared({ interrogations: settings.interrogations });
    }
  }

  const gameCfg = ProfileStore.loadGame("feixingqi", {});
  if (gameCfg.layers != null) {
    settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(gameCfg.layers) || settings.layers));
  }
  if (typeof gameCfg.winReward === "string") {
    settings.winReward = gameCfg.winReward === LEGACY_WIN_REWARD
      ? DEFAULT_WIN_REWARD
      : gameCfg.winReward;
  }

  if (rawSaved && savedRev < SETTINGS_REV) {
    saveSettings();
  }
}

function saveSettings() {
  settings.rev = SETTINGS_REV;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      rev: SETTINGS_REV,
      layers: settings.layers,
      winReward: settings.winReward,
      challenges: settings.challenges,
      minigames: settings.minigames,
      rewards: settings.rewards,
      victim: settings.victim,
      master: settings.master,
      relation: settings.relation,
      tools: settings.tools,
      postures: settings.postures,
      interrogations: settings.interrogations.map((q) => q.text),
      massager: settings.massager,
      spank: settings.spank,
    }));
  } catch (e) {}
  ProfileStore.saveShared({
    victim: settings.victim,
    master: settings.master,
    relation: settings.relation,
    tools: settings.tools,
    postures: settings.postures,
    interrogations: settings.interrogations,
    massager: settings.massager,
    spank: settings.spank,
  });
  ProfileStore.saveGame("feixingqi", {
    layers: settings.layers,
    winReward: settings.winReward,
  });
}

/* ---------------- 按关系与禁区筛选可用题库 ---------------- */
function getEligibleChallenges() {
  const allowed = Biomech.allowedParts(settings.relation);
  const hasFoot = allowed.includes("脚心") || allowed.includes("脚趾缝");
  return Biomech.filterByRelation(settings.challenges, settings.relation).filter((c) => {
    if (c.fixedPart && !allowed.includes(c.fixedPart)) return false;
    if (c.requireFeet && !hasFoot) return false;
    return true;
  });
}

function getEligibleTruths() {
  return Biomech.filterByRelation(settings.interrogations, settings.relation);
}

function getEligibleMinigames() {
  const allowed = Biomech.allowedParts(settings.relation);
  return Biomech.filterByRelation(settings.minigames, settings.relation).filter((g) => {
    if (g.requirePart && !allowed.includes(g.requirePart)) return false;
    return true;
  });
}

function getEligibleRewards() {
  return Biomech.filterByRelation(settings.rewards, settings.relation);
}

/* ---------------- 设置页渲染与同步 ---------------- */
function renderLayersPreview(layers) {
  const wrap = $("#layers-preview");
  if (!wrap) return;
  wrap.style.gridTemplateColumns = `repeat(${layers}, minmax(0, 1fr))`;
  wrap.innerHTML = "";
  for (let i = 0; i < layers; i++) {
    const t = Math.min(2, Math.floor((i * 3) / layers));
    const el = document.createElement("div");
    el.className = `tier-pill t${t}`;
    el.textContent = `第 ${i + 1} 层 · ${TIER_NAMES[t]}`;
    wrap.appendChild(el);
  }
}

function syncRelationUI() {
  const rel = settings.relation || "stranger";
  document.querySelectorAll("#relation-chips [data-relation]").forEach((btn) => {
    const active = btn.dataset.relation === rel;
    btn.setAttribute("aria-pressed", String(active));
    btn.classList.toggle("btn-primary", active);
    btn.classList.toggle("btn-outline", !active);
  });
  const hint = $("#relation-hint");
  if (hint) hint.textContent = RELATION_HINTS[rel] || RELATION_HINTS.stranger;

  const spankWrap = $("#spank-toggle-wrap");
  if (spankWrap) {
    spankWrap.hidden = rel !== "couple";
  }
}

function syncLayersUI() {
  document.querySelectorAll("#layers-options [data-layers]").forEach((btn) => {
    const active = Number(btn.dataset.layers) === settings.layers;
    btn.setAttribute("aria-pressed", String(active));
    btn.classList.toggle("btn-primary", active);
    btn.classList.toggle("btn-outline", !active);
  });
  renderLayersPreview(settings.layers);
}

function updateSetupSummary() {
  const sv = $("#sum-victim");
  const sm = $("#sum-master");
  if (sv) sv.textContent = victimName();
  if (sm) sm.textContent = masterName();

  const srel = $("#sum-relation");
  if (srel) srel.textContent = RELATIONS[settings.relation] || "初识";

  const sl = $("#sum-layers");
  if (sl) sl.textContent = `${settings.layers} 层 · ${settings.layers * LAYER_SIZE} 格`;

  const srew = $("#sum-reward");
  if (srew) {
    const rText = String(settings.winReward || "").trim();
    srew.textContent = rText || "无";
  }

  const tBadge = $("#tool-count-badge");
  if (tBadge) tBadge.textContent = `${settings.tools.length} 件`;
  const pBadge = $("#posture-count-badge");
  if (pBadge) pBadge.textContent = `${settings.postures.length} 种`;

  const sub = $("#tools-postures-sub");
  if (sub) {
    const shared = ProfileStore.loadShared();
    const bNote = shared.blockedParts.length ? ` · 禁区 ${shared.blockedParts.length} 处` : "";
    sub.textContent = `工具 ${settings.tools.length} 件 · 姿势 ${settings.postures.length} 种${bNote}`;
  }

  const shared = ProfileStore.loadShared();
  const blockedNote = shared.blockedParts.length ? `（已避开大厅禁区：${shared.blockedParts.join("、")}）` : "";
  const postureNote = $("#posture-note");
  if (postureNote) {
    postureNote.textContent = `当前 ${settings.postures.length} 种姿势（至少保留 1 种）。${blockedNote}`;
  }
}

function renderToolList() {
  const wrap = $("#tool-list");
  if (!wrap) return;
  wrap.innerHTML = "";
  settings.tools.forEach((t, i) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.innerHTML =
      `<span class="cruelty-gem lvl-${t.cruelty}" title="${CRUELTY_NAME[t.cruelty] || "中"}"></span>` +
      `<span>${esc(t.name)}</span>` +
      `<span class="cruelty-tag">${CRUELTY_NAME[t.cruelty] || "中"}</span>`;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "✕";
    del.title = "删除";
    del.onclick = () => {
      settings.tools.splice(i, 1);
      saveSettings();
      renderToolList();
      updateSetupSummary();
      AudioFX.tick();
    };
    chip.appendChild(del);
    wrap.appendChild(chip);
  });
}

function renderPostureList() {
  const wrap = $("#posture-list");
  if (!wrap) return;
  wrap.innerHTML = "";
  settings.postures.forEach((p, i) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.innerHTML = `<span class="posture-dot"></span><span>${esc(p)}</span>`;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "✕";
    del.title = "删除";
    del.onclick = async () => {
      if (settings.postures.length <= 1) {
        AudioFX.fail();
        await showModal(
          cardHTML({ icon: "warn", title: "至少留 1 个姿势", desc: "姿势库不能全部清空哦。" }),
          [{ text: "知道了", value: 1 }]
        );
        return;
      }
      settings.postures.splice(i, 1);
      saveSettings();
      renderPostureList();
      updateSetupSummary();
      AudioFX.tick();
    };
    chip.appendChild(del);
    wrap.appendChild(chip);
  });
}

/* ---------------- 棋盘生成（6 种事件格 + 3 种结构格） ---------------- */
let TOTAL = 54;
let GOAL = 53;

const CELL_META = {
  start:     { icon: "start",     label: "起点",   swatch: "#93e4ff", brief: "本层起点，安全无事件。" },
  punish:    { icon: "punish",    label: "惩罚",   swatch: "#ff5f8f", brief: "转轮盘抽姿势、部位、工具、时长，挠方照着挠，时间到就停。" },
  challenge: { icon: "challenge", label: "挑战",   swatch: "#b7a3ff", brief: "边被挠边完成一件小事（比如不许笑），做到就过；没做到，再挨一轮挠。" },
  truth:     { icon: "truth",     label: "真心话", swatch: "#78d9ff", brief: "老实回答一个问题。不想答也行，那就挨一轮挠。" },
  minigame:  { icon: "minigame",  label: "小游戏", swatch: "#df8bff", brief: "两个人比一局，谁输谁挨挠——挠方输了也一样要被挠。" },
  reward:    { icon: "reward",    label: "奖励",   swatch: "#7af5ce", brief: "可能是免罚卡、重抽卡、多走 2 格，或者歇一会儿。" },
  reverse:   { icon: "reverse",   label: "反杀",   swatch: "#ff9fd0", brief: "第 2 层开始才有，这一轮换被挠方来挠挠方。" },
  stairs:    { icon: "stairs",    label: "楼梯",   swatch: "#93e4ff", brief: "走到中间的楼梯就上一层，越往上时间越长、工具越狠。" },
  goal:      { icon: "goal",      label: "终点",   swatch: "#c9f3ff", brief: "顶层终点要刚好走到，多出来的步数往回退。" },
};

let board = [];

const layerOf = (pos) => Math.floor(pos / LAYER_SIZE);
const tierOf = (layer) => Math.min(2, Math.floor((layer * 3) / state.layers));
const layerName = (layer) => `第 ${layer + 1} 层 · ${TIER_NAMES[tierOf(layer)]}`;

function buildBoard() {
  TOTAL = state.layers * LAYER_SIZE;
  GOAL = TOTAL - 1;
  board = new Array(TOTAL);
  for (let i = 0; i < state.layers; i++) {
    const base = i * LAYER_SIZE;
    board[base] = { type: "start", label: i === 0 ? "起点" : `${i + 1}层` };
    board[base + 17] = i === state.layers - 1 ? { type: "goal" } : { type: "stairs" };
    buildLayerContent(i);
  }
}

function buildLayerContent(layer) {
  const isFirst = layer === 0;
  const isTop = layer === state.layers - 1 && state.layers >= 2;

  const counts = isFirst
    ? { punish: 5, challenge: 4, truth: 3, minigame: 2, reward: 2, reverse: 0 }
    : isTop
      ? { punish: 7, challenge: 4, truth: 1, minigame: 2, reward: 1, reverse: 1 }
      : { punish: 6, challenge: 4, truth: 2, minigame: 2, reward: 1, reverse: 1 };

  const chalPool = getEligibleChallenges();
  const truthPool = getEligibleTruths();
  const gamePool = getEligibleMinigames();
  const rewardPool = getEligibleRewards();

  if (!chalPool.length) { counts.punish += counts.challenge; counts.challenge = 0; }
  if (!truthPool.length) { counts.punish += counts.truth; counts.truth = 0; }
  if (!gamePool.length) { counts.punish += counts.minigame; counts.minigame = 0; }
  if (!rewardPool.length) { counts.punish += counts.reward; counts.reward = 0; }

  const types = [];
  for (const [type, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i++) types.push(type);
  }
  const mixed = shuffle(types);

  const base = layer * LAYER_SIZE;
  for (let local = 1; local <= 16; local++) {
    const type = mixed[local - 1] || "punish";
    const cell = { type };
    if (type === "challenge") cell.tpl = pick(chalPool);
    if (type === "truth") cell.tpl = pick(truthPool);
    if (type === "minigame") cell.tpl = pick(gamePool);
    if (type === "reward") cell.tpl = pick(rewardPool);
    board[base + local] = cell;
  }
}

/* ---------------- 游戏状态 ---------------- */
const state = {
  pos: 0,
  busy: false,
  over: false,
  shield: false,
  rerollCards: 0,
  shownLayer: 0,
  layers: 3,
  visitedLayers: [0],
  dexTab: "challenges",
  unreadLogs: false,
};

/* ---------------- HUD 同步 ---------------- */
function buildRelicsHtml() {
  const pills = [];
  if (state.shield) pills.push(`<span class="relic-pill shield">免罚卡</span>`);
  if (state.rerollCards > 0) pills.push(`<span class="relic-pill reroll">重抽卡 ×${state.rerollCards}</span>`);
  return pills.join("");
}

function syncHUD() {
  const hp = $("#header-players");
  if (hp) hp.textContent = `${victimName()} · ${masterName()}`;

  const relicsHtml = buildRelicsHtml();
  const hr = $("#header-relics");
  if (hr) hr.innerHTML = relicsHtml;
  const sr = $("#side-relics");
  if (sr) sr.innerHTML = relicsHtml;

  const pct = GOAL > 0 ? Math.min(100, Math.round((state.pos / GOAL) * 100)) : 0;
  const pt = $("#side-progress-text");
  if (pt) pt.textContent = `${state.pos} / ${GOAL}`;
  const bar = $("#side-progress-bar");
  if (bar) bar.style.width = `${pct}%`;

  updateRollHint();
}

function updateRollHint() {
  const el = $("#roll-hint");
  if (!el) return;
  const left = GOAL - state.pos;
  if (left <= 0) { el.textContent = "到终点啦！"; return; }
  const extras = [];
  if (state.shield) extras.push("免罚卡");
  if (state.rerollCards > 0) extras.push(`重抽卡 ×${state.rerollCards}`);
  el.textContent = `离终点还有 ${left} 格` + (extras.length ? ` · ${extras.join(" · ")}` : "");
}

/* ---------------- 棋盘渲染 ---------------- */
let tokenEl = null;

const RING_COORDS = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [4, 4], [3, 4], [2, 4], [1, 4], [0, 4],
  [0, 3], [0, 2],
];
const CELL_W = 13.8, CELL_H = 16.8, PAD_X = 2.4, PAD_Y = 2.8;
const STEP_X = (100 - PAD_X * 2 - CELL_W) / 5;
const STEP_Y = (100 - PAD_Y * 2 - CELL_H) / 4;

function cellCenterPct(local) {
  if (local === 17) return [50, 50];
  const [c, r] = RING_COORDS[local];
  return [PAD_X + c * STEP_X + CELL_W / 2, PAD_Y + r * STEP_Y + CELL_H / 2];
}

function buildTrackSvg() {
  const pts = [];
  for (let i = 0; i < 17; i++) pts.push(cellCenterPct(i));
  const [x16, y16] = pts[16];
  const [xc, yc] = cellCenterPct(17);
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  d += ` Q ${(x16 + 14).toFixed(2)} ${y16.toFixed(2)} ${xc.toFixed(2)} ${yc.toFixed(2)}`;
  return (
    `<svg class="board-track-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">` +
    `<path class="track-base" d="${d}"/>` +
    `<path class="track-shimmer" d="${d}"/>` +
    `</svg>`
  );
}

function renderTabs() {
  const tabs = $("#layer-tabs");
  if (!tabs) return;
  tabs.innerHTML = "";
  for (let i = 0; i < state.layers; i++) {
    const tab = document.createElement("div");
    tab.className = "layer-tab";
    tab.dataset.layer = i;
    tab.innerHTML = `<span class="tab-dot"></span><span>第 ${i + 1} 层 · ${TIER_NAMES[tierOf(i)]}</span>`;
    tabs.appendChild(tab);
  }
}

function renderLegend(layer) {
  const wrap = $("#board-legend");
  if (!wrap) return;
  const present = new Set();
  for (let local = 0; local < LAYER_SIZE; local++) {
    const cell = board[layer * LAYER_SIZE + local];
    if (cell) present.add(cell.type);
  }
  const order = ["punish", "challenge", "truth", "minigame", "reward", "reverse", "stairs", "goal"];
  wrap.innerHTML = "";
  order.filter((t) => present.has(t)).forEach((type) => {
    const meta = CELL_META[type];
    const item = document.createElement("button");
    item.type = "button";
    item.className = "legend-item";
    item.dataset.type = type;
    item.innerHTML = `<span class="legend-swatch" style="background:${meta.swatch}"></span><span>${meta.label}</span>`;
    item.addEventListener("mouseenter", () => highlightBoardType(type));
    item.addEventListener("mouseleave", () => highlightBoardType(null));
    item.addEventListener("click", () => {
      const active = item.classList.contains("active");
      wrap.querySelectorAll(".legend-item").forEach((b) => b.classList.remove("active"));
      if (active) {
        highlightBoardType(null);
      } else {
        item.classList.add("active");
        highlightBoardType(type);
        setInspector(`${meta.label}：${meta.brief}`);
      }
    });
    wrap.appendChild(item);
  });
}

function highlightBoardType(type) {
  const boardEl = $("#board");
  if (!boardEl) return;
  boardEl.classList.toggle("filter-active", !!type);
  boardEl.querySelectorAll(".cell").forEach((el) => {
    el.classList.toggle("legend-match", !!type && el.classList.contains(`type-${type}`));
  });
}

function setInspector(text) {
  const el = $("#tile-inspector-text");
  if (el) el.textContent = text;
}

function renderBoard(layer) {
  state.shownLayer = layer;
  const tier = tierOf(layer);
  document.body.className = `tier-ambient-${tier}`;

  const boardEl = $("#board");
  boardEl.innerHTML = buildTrackSvg();
  boardEl.className = "board theme-" + tier;

  const deco = document.createElement("div");
  deco.className = "center-deco";
  deco.innerHTML = `<span class="deco-name">${layerName(layer)}</span>`;
  boardEl.appendChild(deco);

  for (let local = 0; local < LAYER_SIZE; local++) {
    const pos = layer * LAYER_SIZE + local;
    const cell = board[pos];
    const meta = CELL_META[cell.type] || CELL_META.punish;
    const clsType = cell.type === "truth" ? "type-interrogate type-truth" : `type-${cell.type}`;
    const el = document.createElement("div");
    el.className = `cell ${clsType}`;
    el.dataset.pos = pos;
    el.innerHTML =
      (local === 17 ? "" : `<span class="cell-num">${String(local + 1).padStart(2, "0")}</span>`) +
      `<span class="cell-icon">${SVG_ICONS[meta.icon] || ""}</span>` +
      `<span class="cell-label">${cell.label || meta.label}</span>`;

    if (local === 17) {
      el.classList.add("center-cell");
      el.style.left = "40%";
      el.style.top = "37.5%";
      el.style.width = "20%";
      el.style.height = "25%";
    } else {
      const [c, r] = RING_COORDS[local];
      el.style.left = PAD_X + c * STEP_X + "%";
      el.style.top = PAD_Y + r * STEP_Y + "%";
      el.style.width = CELL_W + "%";
      el.style.height = CELL_H + "%";
    }

    const inspectText = `${local === 17 ? "中心" : "#" + String(local + 1).padStart(2, "0")} ${cell.label || meta.label}：${meta.brief}`;
    el.addEventListener("mouseenter", () => setInspector(inspectText));
    el.addEventListener("click", () => {
      setInspector(inspectText);
      AudioFX.tick();
    });
    boardEl.appendChild(el);
  }

  tokenEl = document.createElement("div");
  tokenEl.className = "token";
  tokenEl.innerHTML = `<span class="token-aura"></span><span class="token-body">${TOKEN_SVG}</span>`;
  boardEl.appendChild(tokenEl);

  document.querySelectorAll(".layer-tab").forEach((tab) => {
    const idx = Number(tab.dataset.layer);
    tab.classList.toggle("active", idx === layer);
    tab.classList.toggle("visited", idx < layer || state.visitedLayers.includes(idx));
  });
  const lb = $("#layer-badge");
  if (lb) lb.textContent = layerName(layer);
  renderLegend(layer);

  positionToken(false);
  syncHUD();
}

function positionToken(hop = true) {
  const cellEl = document.querySelector(`.cell[data-pos="${state.pos}"]`);
  document.querySelectorAll(".cell.current").forEach((c) => c.classList.remove("current"));
  if (!cellEl || !tokenEl) { if (tokenEl) tokenEl.style.display = "none"; return; }
  tokenEl.style.display = "";
  cellEl.classList.add("current");
  const prevLeft = tokenEl.style.left;
  const prevTop = tokenEl.style.top;
  if (hop && prevLeft && prevTop && !(window.TKFX && window.TKFX.reduced())) {
    const boardEl = $("#board");
    if (boardEl) {
      const trail = document.createElement("span");
      trail.className = "token-trail";
      trail.style.left = prevLeft;
      trail.style.top = prevTop;
      boardEl.appendChild(trail);
      setTimeout(() => trail.remove(), 500);
    }
  }
  const local = state.pos % LAYER_SIZE;
  const [cx, cy] = cellCenterPct(local);
  tokenEl.style.left = cx + "%";
  tokenEl.style.top = cy + "%";
  if (hop) {
    tokenEl.classList.remove("hop");
    void tokenEl.offsetWidth;
    tokenEl.classList.add("hop");
  }
}

/* ---------------- 记录 & 移动端抽屉 ---------------- */
function addLog(text, important = false) {
  const log = $("#log");
  if (log) {
    const div = document.createElement("div");
    div.className = "log-entry" + (important ? " important" : "");
    div.textContent = text;
    log.prepend(div);
    while (log.children.length > 60) log.lastChild.remove();
  }

  const ticker = $("#ticker-text");
  if (ticker) ticker.textContent = text;

  const panel = $("#log-panel");
  if (panel && !panel.classList.contains("drawer-open")) {
    state.unreadLogs = true;
    const dot = $("#log-dot");
    if (dot) dot.hidden = false;
  }
}

function setLogDrawer(open) {
  const panel = $("#log-panel");
  const backdrop = $("#log-backdrop");
  if (!panel || !backdrop) return;
  panel.classList.toggle("drawer-open", open);
  backdrop.classList.toggle("open", open);
  if (open) {
    state.unreadLogs = false;
    const dot = $("#log-dot");
    if (dot) dot.hidden = true;
  }
}

/* ---------------- 弹窗与惩罚辅助 ---------------- */
const overlay = $("#modal-overlay");
const modalEl = $("#modal");

function fillChallengeDesc(tpl, draw) {
  const desc = typeof tpl === "string" ? tpl : tpl.desc;
  return esc(desc)
    .replaceAll("{tool}", `<b>${esc(draw.tool.name)}</b>`)
    .replaceAll("{part}", `<b>${esc(draw.part)}</b>`)
    .replaceAll("{dur}", `<b>${fmtSec(draw.seconds)}</b>`);
}

async function offerReroll(verdictHtml, goText) {
  const buttons = [];
  if (state.rerollCards > 0) {
    buttons.push({
      text: `用重抽卡（还剩 ${state.rerollCards} 张）`,
      cls: "btn-warn",
      value: "reroll",
    });
  }
  buttons.push({ text: goText, cls: "btn-primary", value: "go" });
  return showModal(verdictHtml, buttons);
}

function runPunishment(draw, { title, victim, master, canEarlyFinish = false }) {
  const posTag = draw.posture ? `【${esc(draw.posture)}】 · ` : "";
  const v = esc(victim || victimName());
  const m = esc(master || masterName());
  if (draw.spank) {
    return runCounter({
      title,
      desc: `${posTag}${m} 拍 ${v} 的脚心 × <b>${draw.hits}</b> 下`,
      count: draw.hits,
      failAddsCount: SPANK_FAIL_ADD_HITS,
    });
  }
  if (draw.massager) {
    return runTimer({
      icon: "massager",
      title,
      desc: `${posTag}把<b>按摩仪</b>贴在 ${v} 的脚心`,
      seconds: draw.seconds,
      failAddsSeconds: 10,
      canEarlyFinish,
    });
  }
  return runTimer({
    icon: "chrono",
    title,
    desc: `${posTag}${m} 用 <b>${esc(draw.tool.name)}</b> 挠 ${v} 的 <b>${esc(draw.part)}</b>`,
    seconds: draw.seconds,
    failAddsSeconds: 10,
    canEarlyFinish,
  });
}

/* ---------------- 6 种事件格处理 ---------------- */
const TAGS = {
  punish:    ["惩罚", "tag-punish"],
  challenge: ["挑战", "tag-challenge"],
  truth:     ["真心话", "tag-interrogate"],
  minigame:  ["小游戏", "tag-challenge"],
  reward:    ["奖励", "tag-reward"],
  reverse:   ["反杀", "tag-reverse"],
};

async function punishFlow({ tier, durMult = 1, prefix = "", victim, master, withPosture = true }) {
  victim = victim || victimName();
  master = master || masterName();

  await showAutoModal(
    cardHTML({
      icon: "punish",
      tag: TAGS.punish[0],
      tagCls: TAGS.punish[1],
      title: esc(prefix || "惩罚！"),
      desc: "转轮盘看看挠哪儿",
    }),
    1200
  );
  if (state.over) return "ended";

  let draw = await Biomech.drawCombo(tier, {
    durMult,
    withPosture,
    title: "转轮盘",
    relation: settings.relation,
  });
  if (state.over) return "ended";

  while (true) {
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "punish",
      tag: TAGS.punish[0],
      tagCls: TAGS.punish[1],
      title: "就这么挠",
      desc: Biomech.verdictSentence(draw, victim, master),
      sub: draw.spank
        ? `缩脚了可点「缩脚了（+${SPANK_FAIL_ADD_HITS} 下）」。`
        : "撑不住可以点「缓一下」，加 10 秒再继续。",
    });
    const choice = await offerReroll(verdict, draw.spank ? "开始数" : "开始计时");
    if (state.over || choice === null) return "ended";
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${victim} 用掉一张重抽卡，重新转轮盘！`, true);
    AudioFX.magic();
    draw = await Biomech.drawCombo(tier, {
      durMult,
      withPosture,
      title: "转轮盘",
      relation: settings.relation,
    });
    if (state.over) return "ended";
  }

  const { result, failCount } = await runPunishment(draw, {
    title: draw.spank ? "拍脚心" : "挠痒中",
    victim,
    master,
  });
  if (state.over || result === "ended") return "ended";

  await showModal(
    cardHTML({
      icon: "trophy",
      title: "挠完了！",
      desc: failCount > 0
        ? `${esc(victim)} 缓了 ${failCount} 次，撑下来了。`
        : `${esc(victim)} 一次都没缓，厉害！`,
    }),
    [{ text: "继续", value: 1 }]
  );
  addLog(
    `${victim} 挨了一轮：${Biomech.drawSummary(draw)}` +
    (failCount ? `（缓了 ${failCount} 次）` : "")
  );
  return "done";
}

async function handlePunish(tier) {
  if (state.shield) {
    state.shield = false;
    syncHUD();
    AudioFX.magic();
    await showModal(
      cardHTML({
        icon: "shield",
        tag: TAGS.reward[0],
        tagCls: TAGS.reward[1],
        title: "用掉免罚卡",
        desc: "这次惩罚跳过！",
      }),
      [{ text: "继续", value: 1 }]
    );
    addLog("用掉免罚卡，跳过了一次惩罚！", true);
    return;
  }
  AudioFX.danger();
  document.body.classList.add("shake");
  setTimeout(() => document.body.classList.remove("shake"), 480);
  if (window.TKFX) {
    window.TKFX.flash("rgba(255,95,143,0.34)", 380);
    window.TKFX.shake(document.querySelector(".board-frame"), 7);
  }
  await punishFlow({ tier });
}

async function handleChallenge(cell, tier) {
  let tpl = cell.tpl;
  const eligible = getEligibleChallenges();
  if (!tpl || !eligible.some((c) => c.name === tpl.name)) {
    tpl = eligible.length ? pick(eligible) : null;
  }
  if (!tpl) {
    await handlePunish(tier);
    return;
  }

  const reqs = {
    requireFeet: !!tpl.requireFeet,
    requireUpright: !!tpl.requireUpright,
    requireHandsFree: !!tpl.requireHandsFree,
    requireEyesFree: !!tpl.requireEyesFree,
    requireFaceUp: !!tpl.requireFaceUp,
    noElectric: !!tpl.noElectric,
    noSpecialFootTool: true,
    fixedPart: tpl.fixedPart || "",
  };

  await showAutoModal(
    cardHTML({
      icon: "challenge",
      tag: TAGS.challenge[0],
      tagCls: TAGS.challenge[1],
      title: esc(tpl.name),
      desc: "转轮盘看看怎么挑战",
      sub: "做到就过，没做到再挨一轮挠",
    }),
    1200
  );
  if (state.over) return;

  let draw = await Biomech.drawCombo(tier, {
    durMult: 0.6,
    withPosture: true,
    reqs,
    fixedPart: reqs.fixedPart,
    title: "转轮盘",
    relation: settings.relation,
  });
  if (state.over) return;

  while (true) {
    const verdict = cardHTML({
      icon: "challenge",
      tag: TAGS.challenge[0],
      tagCls: TAGS.challenge[1],
      title: esc(tpl.name),
      desc: (draw.posture ? `姿势：【<b>${esc(draw.posture)}</b>】<br>` : "") + fillChallengeDesc(tpl, draw),
    });
    const choice = await offerReroll(verdict, "开始");
    if (state.over || choice === null) return;
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${victimName()} 用掉一张重抽卡，重抽挑战！`, true);
    AudioFX.magic();
    draw = await Biomech.drawCombo(tier, {
      durMult: 0.6,
      withPosture: true,
      reqs,
      fixedPart: reqs.fixedPart,
      title: "转轮盘",
      relation: settings.relation,
    });
    if (state.over) return;
  }

  const { result } = await runPunishment(draw, {
    title: `挑战：${esc(tpl.name)}`,
    victim: victimName(),
    master: masterName(),
    canEarlyFinish: true,
  });
  if (state.over || result === "ended") return;

  const success = await showModal(
    cardHTML({
      icon: "scale",
      tag: TAGS.challenge[0],
      tagCls: TAGS.challenge[1],
      title: `${esc(victimName())} 做到了吗？`,
    }),
    [
      { text: "做到了", cls: "btn-success", value: true },
      { text: "没做到", cls: "btn-danger", value: false },
    ]
  );
  if (state.over || success === null) return;

  if (success) {
    AudioFX.success();
    addLog(`${victimName()} 完成了挑战「${tpl.name}」！`, true);
    await showModal(
      cardHTML({
        icon: "trophy",
        tag: TAGS.challenge[0],
        tagCls: TAGS.challenge[1],
        title: "过关！",
        desc: "稳得很，继续走。",
      }),
      [{ text: "继续", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`${victimName()} 没完成「${tpl.name}」，再挨一轮挠。`, true);
    const go = await showModal(
      cardHTML({
        icon: "warn",
        tag: TAGS.punish[0],
        tagCls: TAGS.punish[1],
        title: "没做到～",
        desc: "再挨一轮挠。",
      }),
      [{ text: "转轮盘", cls: "btn-primary", value: 1 }]
    );
    if (state.over || go === null) return;
    await punishFlow({ tier, durMult: 1, prefix: "挑战没过" });
  }
}

async function handleTruth(cell, tier) {
  let item = cell.tpl;
  const eligible = getEligibleTruths();
  if (!item || !eligible.some((q) => q.text === (typeof item === "string" ? item : item.text))) {
    item = eligible.length ? pick(eligible) : null;
  }
  if (!item) {
    await handlePunish(tier);
    return;
  }
  const qText = typeof item === "string" ? item : item.text;

  const refuse = await showModal(
    cardHTML({
      icon: "truth",
      tag: TAGS.truth[0],
      tagCls: TAGS.truth[1],
      title: "老实回答",
      desc: esc(qText),
    }),
    [
      { text: "答完了", cls: "btn-success", value: false },
      { text: "不想答，挨一轮挠", cls: "btn-danger", value: true },
    ]
  );
  if (state.over || refuse === null) return;

  if (!refuse) {
    addLog(`${victimName()} 回答了一道真心话。`);
    return;
  }

  addLog(`${victimName()} 不想答真心话，改成挨一轮挠！`, true);
  await punishFlow({ tier, prefix: "不想答，挨一轮挠" });
}

async function handleMinigame(cell, tier) {
  let tpl = cell.tpl;
  const eligible = getEligibleMinigames();
  if (!tpl || !eligible.some((g) => g.name === tpl.name)) {
    tpl = eligible.length ? pick(eligible) : null;
  }
  if (!tpl) {
    await handlePunish(tier);
    return;
  }

  const A = victimName();
  const B = masterName();
  const desc = esc(tpl.desc)
    .replaceAll("{A}", `<b>${esc(A)}</b>`)
    .replaceAll("{B}", `<b>${esc(B)}</b>`);

  const step1 = await showModal(
    cardHTML({
      icon: "minigame",
      tag: TAGS.minigame[0],
      tagCls: TAGS.minigame[1],
      title: esc(tpl.name),
      desc,
    }),
    [{ text: "比完了，谁输了？", cls: "btn-primary", value: 1 }]
  );
  if (state.over || step1 === null) return;

  const loser = await showModal(
    cardHTML({
      icon: "scale",
      tag: TAGS.minigame[0],
      tagCls: TAGS.minigame[1],
      title: "谁输了？",
    }),
    [
      { text: `${esc(A)} 输了`, cls: "btn-danger", value: "A" },
      { text: `${esc(B)} 输了`, cls: "btn-primary", value: "B" },
    ]
  );
  if (state.over || loser === null) return;

  if (loser === "A") {
    AudioFX.fail();
    addLog(`小游戏「${tpl.name}」：${A} 输了，挨一轮挠！`, true);
    await punishFlow({ tier, prefix: `${A} 输了`, victim: A, master: B });
  } else {
    AudioFX.success();
    addLog(`小游戏「${tpl.name}」：${B} 输了，换 ${A} 来挠 ${B}！`, true);
    await punishFlow({ tier, prefix: `${B} 输了`, victim: B, master: A });
  }
}

async function handleReward(cell) {
  let tpl = cell.tpl;
  const eligible = getEligibleRewards();
  if (!tpl || !eligible.length) {
    tpl = eligible.length ? pick(eligible) : DEFAULT_REWARDS[0];
  }
  const text = String(tpl.text || "").replaceAll("{B}", masterName());
  AudioFX.magic();
  const ack = await showModal(
    cardHTML({
      icon: tpl.shield ? "shield" : tpl.reroll ? "dice" : "reward",
      tag: TAGS.reward[0],
      tagCls: TAGS.reward[1],
      title: "好运！",
      desc: esc(text),
    }),
    [{ text: "收下", cls: "btn-success", value: 1 }]
  );
  if (state.over || ack === null) return;

  if (tpl.shield) {
    state.shield = true;
    addLog("拿到免罚卡！", true);
  } else if (tpl.reroll) {
    state.rerollCards++;
    addLog("拿到重抽卡！", true);
  } else {
    addLog(`奖励：${text}`, true);
  }
  syncHUD();

  if (tpl.move) {
    const startPos = state.pos;
    const entered = await moveSteps(tpl.move);
    if (!entered && !state.over && state.pos !== startPos) await dispatchCell();
  }
}

async function handleReverse(tier) {
  const A = victimName();
  const B = masterName();
  AudioFX.fanfare();
  if (window.TKFX) window.TKFX.flash("rgba(255,159,208,0.4)", 460);
  const go = await showModal(
    cardHTML({
      icon: "reverse",
      tag: TAGS.reverse[0],
      tagCls: TAGS.reverse[1],
      title: "反杀！",
      desc: `这一轮换 <b>${esc(A)}</b> 来挠 <b>${esc(B)}</b>。`,
    }),
    [{ text: "转轮盘", cls: "btn-primary", value: 1 }]
  );
  if (state.over || go === null) return;

  addLog(`反杀！这一轮换 ${A} 来挠 ${B}！`, true);
  const r = await punishFlow({
    tier,
    prefix: "反杀！",
    victim: B,
    master: A,
    withPosture: true,
  });
  if (state.over || r === "ended") return;

  await showModal(
    cardHTML({ icon: "trophy", title: "扯平了，继续走。" }),
    [{ text: "继续", value: 1 }]
  );
}

async function doWin() {
  state.over = true;
  if (window.TKFX) {
    fxTileBurst(state.pos, ["#93e4ff", "#b7a3ff", "#ff9fd0", "#ffffff"]);
    window.TKFX.flash("rgba(183,163,255,0.56)", 680);
  }
  Biomech.unmountPauseButton();
  const rewardText = String(settings.winReward || "").trim();
  await showVictory({
    title: "到终点啦！",
    desc: `<b>${esc(victimName())}</b> 赢了！`,
    winReward: rewardText,
    replayText: "再来一局",
    lobbyHref: "../../index.html",
    onReplay: () => startGame(),
  });
}

/* ---------------- 题库（4 个分页：挑战 / 真心话 / 小游戏 / 奖励） ---------------- */
function dexReplace(s) {
  return esc(s)
    .replaceAll("{tool}", "〔工具〕")
    .replaceAll("{part}", "〔部位〕")
    .replaceAll("{dur}", "〔时长〕")
    .replaceAll("{A}", "被挠方")
    .replaceAll("{B}", "挠方");
}

function dexEditableItem(kind, i, innerHtml) {
  return (
    `<div class="dex-item editable">` +
    `<span class="dex-body">${innerHtml}</span>` +
    `<button type="button" class="dex-del" data-del="${kind}" data-i="${i}" title="删除">✕</button>` +
    `</div>`
  );
}

function buildDexHtml() {
  const validTabs = ["challenges", "interrogations", "minigames", "rewards"];
  if (!validTabs.includes(state.dexTab)) state.dexTab = "challenges";
  const cur = state.dexTab;

  const tabDefs = [
    ["challenges", `挑战 (${settings.challenges.length})`],
    ["interrogations", `真心话 (${settings.interrogations.length})`],
    ["minigames", `小游戏 (${settings.minigames.length})`],
    ["rewards", `奖励 (${settings.rewards.length})`],
  ];

  const tabsHtml =
    `<div class="dex-tabs">` +
    tabDefs.map(([k, label]) =>
      `<button type="button" class="dex-tab${cur === k ? " active" : ""}" data-dex-tab="${k}">${label}</button>`
    ).join("") +
    `</div>`;

  const chalRows = settings.challenges.length
    ? settings.challenges.map((c, i) => dexEditableItem("challenges", i, `<b>${esc(c.name)}</b>：${dexReplace(c.desc)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现挑战格）</div>`;

  const interRows = settings.interrogations.length
    ? settings.interrogations.map((q, i) => dexEditableItem("interrogations", i, esc(q.text))).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现真心话格）</div>`;

  const gameRows = settings.minigames.length
    ? settings.minigames.map((g, i) => dexEditableItem("minigames", i, `<b>${esc(g.name)}</b>：${dexReplace(g.desc)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现小游戏格）</div>`;

  const rewardRows = settings.rewards.length
    ? settings.rewards.map((r, i) => dexEditableItem("rewards", i, dexReplace(r.text))).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现奖励格）</div>`;

  return (
    renderEmblem("dex") +
    `<h2>题库</h2>` +
    `<p class="modal-sub">点 ✕ 删掉，底下可以加自己的</p>` +
    tabsHtml +
    `<div class="dex">` +

    `<div class="dex-section"${cur === "challenges" ? "" : " hidden"}>` +
    `<h3>挑战 <span class="dex-hint">可用 {tool} {part} {dur}</span></h3>` +
    `${chalRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-chal-name" placeholder="挑战名字" maxlength="16">` +
    `<input id="dex-chal-desc" placeholder="规则，比如：被{tool}挠{part}{dur}不许笑，笑就算输。" maxlength="120">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="challenges">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${cur === "interrogations" ? "" : " hidden"}>` +
    `<h3>真心话</h3>` +
    `${interRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-inter-text" placeholder="写一个想问的问题" maxlength="80">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="interrogations">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${cur === "minigames" ? "" : " hidden"}>` +
    `<h3>小游戏 <span class="dex-hint">可用 {A}（被挠方）{B}（挠方）</span></h3>` +
    `${gameRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-game-name" placeholder="小游戏名字" maxlength="16">` +
    `<input id="dex-game-desc" placeholder="玩法，谁输谁挨挠" maxlength="120">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="minigames">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${cur === "rewards" ? "" : " hidden"}>` +
    `<h3>奖励</h3>` +
    `${rewardRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-reward-text" placeholder="写一个新奖励" maxlength="80">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="rewards">添加</button>` +
    `</div></div>` +
    `</div>`
  );
}

function bindDexEditors() {
  modalEl.querySelectorAll("[data-dex-tab]").forEach((btn) => {
    btn.onclick = () => {
      state.dexTab = btn.dataset.dexTab;
      AudioFX.tick();
      fillDex();
    };
  });
  modalEl.querySelectorAll("[data-del]").forEach((btn) => {
    btn.onclick = () => {
      const kind = btn.dataset.del;
      const i = Number(btn.dataset.i);
      if (!Array.isArray(settings[kind])) return;
      settings[kind].splice(i, 1);
      saveSettings();
      AudioFX.tick();
      fillDex();
    };
  });
  modalEl.querySelectorAll("[data-add]").forEach((btn) => {
    btn.onclick = () => {
      const kind = btn.dataset.add;
      if (kind === "challenges") {
        const name = ($("#dex-chal-name")?.value || "").trim();
        const desc = ($("#dex-chal-desc")?.value || "").trim();
        if (!name || !desc) return;
        settings.challenges.push({ name, desc });
      } else if (kind === "minigames") {
        const name = ($("#dex-game-name")?.value || "").trim();
        const desc = ($("#dex-game-desc")?.value || "").trim();
        if (!name || !desc) return;
        settings.minigames.push({ name, desc });
      } else if (kind === "interrogations") {
        const text = ($("#dex-inter-text")?.value || "").trim();
        if (!text) return;
        settings.interrogations.push({ text });
      } else if (kind === "rewards") {
        const text = ($("#dex-reward-text")?.value || "").trim();
        if (!text) return;
        settings.rewards.push({ text });
      } else return;
      saveSettings();
      AudioFX.ding();
      fillDex();
    };
  });
  modalEl.querySelectorAll(".dex-add-row input").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") inp.parentElement.querySelector("[data-add]")?.click();
    });
  });
}

function fillDex() {
  modalEl.innerHTML = buildDexHtml() +
    `<div class="modal-buttons"><button type="button" class="btn btn-primary" id="btn-dex-close">关掉</button></div>`;
  bindDexEditors();
  $("#btn-dex-close").onclick = () => { AudioFX.tick(); closeModal(); };
}

function showDex() {
  modalEl.classList.remove("wide");
  modalEl.classList.add("dex-modal");
  overlay.classList.add("active");
  fillDex();
}

/* ---------------- 3D 骰子 & 步进（含终点走过头往回退） ---------------- */
let diceSpinCount = 0;

function setDiceFace(n, instant = false) {
  const rotations = {
    1: [0, 0], 2: [90, 0], 3: [0, -90],
    4: [0, 90], 5: [-90, 0], 6: [0, 180],
  };
  const [x, y] = rotations[n];
  const dice = $("#dice");
  const tiltX = x - 14;
  const tiltY = y + 18;
  if (instant) {
    dice.style.transition = "none";
    dice.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    void dice.offsetWidth;
    dice.style.transition = "";
  } else {
    diceSpinCount++;
    const mult = 720 * diceSpinCount;
    dice.style.transform = `rotateX(${tiltX + mult}deg) rotateY(${tiltY + mult}deg)`;
  }
}

async function rollDice(forcedRoll = null) {
  const dice = $("#dice");
  const shadow = $("#dice-shadow");
  dice.classList.add("shaking");
  if (shadow) shadow.classList.add("airborne");
  AudioFX.diceRattle();
  await sleep(620);
  dice.classList.remove("shaking");
  const n = (forcedRoll >= 1 && forcedRoll <= 6) ? forcedRoll : (1 + rand(6));
  setDiceFace(n, false);
  await sleep(1050);
  if (shadow) shadow.classList.remove("airborne");
  AudioFX.diceLand();
  const zone = document.querySelector(".dice-zone");
  if (zone) {
    zone.classList.add("dice-landed");
    setTimeout(() => zone.classList.remove("dice-landed"), 480);
  }
  if (window.TKFX && window.TKFX.burst && dice) {
    const r = dice.getBoundingClientRect();
    window.TKFX.burst(r.left + r.width / 2, r.top + r.height / 2, ["#93e4ff", "#b7a3ff", "#ffffff"]);
  }
  return n;
}

async function moveSteps(steps) {
  const onTopLayer = layerOf(state.pos) === state.layers - 1;
  const remaining = GOAL - state.pos;

  if (onTopLayer && steps > remaining) {
    const excess = steps - remaining;
    for (let i = 0; i < remaining; i++) {
      if (state.over) return true;
      state.pos++;
      AudioFX.step();
      positionToken(true);
      syncHUD();
      await sleep(280);
    }
    const hint = $("#roll-hint");
    if (hint) hint.textContent = `多了 ${excess} 步，往回退 ${excess} 格`;
    addLog(`多了 ${excess} 步，往回退 ${excess} 格`, true);
    AudioFX.fail();
    await sleep(260);
    for (let i = 0; i < excess; i++) {
      if (state.over) return true;
      state.pos--;
      AudioFX.step();
      positionToken(true);
      syncHUD();
      await sleep(280);
    }
  } else {
    for (let i = 0; i < steps; i++) {
      if (state.over) return true;
      state.pos++;
      AudioFX.step();
      positionToken(true);
      syncHUD();
      await sleep(280);

      if (state.pos % LAYER_SIZE === 17 && state.pos !== GOAL) {
        await enterNextLayer();
        return true;
      }
    }
  }

  const cellEl = document.querySelector(`.cell[data-pos="${state.pos}"]`);
  if (cellEl) {
    cellEl.classList.add("land-flash");
    setTimeout(() => cellEl.classList.remove("land-flash"), 700);
  }
  const landed = board[state.pos];
  const sw = landed && CELL_META[landed.type] ? CELL_META[landed.type].swatch : "#93e4ff";
  fxTileBurst(state.pos, [sw, "#93e4ff", "#ffffff"]);
  await sleep(260);
  return false;
}

async function enterNextLayer() {
  const nextLayer = layerOf(state.pos) + 1;
  const isFinal = nextLayer === state.layers - 1;
  AudioFX.magic();
  if (window.TKFX) {
    fxTileBurst(state.pos, ["#93e4ff", "#b7a3ff", "#ffffff"]);
    window.TKFX.flash(isFinal ? "rgba(255,159,208,0.48)" : "rgba(147,228,255,0.48)", 560);
  }
  await sleep(320);
  await showAutoModal(
    cardHTML({
      icon: "stairs",
      tag: `第 ${nextLayer + 1} 层`,
      tagCls: "tag-reverse",
      title: `上到第 ${nextLayer + 1} 层！`,
      desc: isFinal ? "最后一层了，加油。" : "接下来会更狠一点。",
    }),
    1700
  );
  if (state.over) return;
  if (!state.visitedLayers.includes(nextLayer)) state.visitedLayers.push(nextLayer);
  buildLayerContent(nextLayer);
  state.pos++;
  addLog(`上到第 ${nextLayer + 1} 层！`, true);
  renderBoard(nextLayer);
  AudioFX.ding();
  await sleep(240);
}

async function dispatchCell() {
  if (state.over) return;
  const cell = board[state.pos];
  if (!cell) return;
  const tier = tierOf(layerOf(state.pos));

  if (cell.type === "goal") await doWin();
  else if (cell.type === "punish") await handlePunish(tier);
  else if (cell.type === "challenge") await handleChallenge(cell, tier);
  else if (cell.type === "truth") await handleTruth(cell, tier);
  else if (cell.type === "minigame") await handleMinigame(cell, tier);
  else if (cell.type === "reward") await handleReward(cell);
  else if (cell.type === "reverse") await handleReverse(tier);
}

async function onRoll(forcedRoll = null) {
  if (state.busy || state.over || overlay.classList.contains("active") || Biomech.paused) return;
  state.busy = true;
  const rollBtn = $("#btn-roll");
  if (rollBtn) rollBtn.disabled = true;
  const hint = $("#roll-hint");
  if (hint) hint.textContent = "骰子转起来…";

  const n = await rollDice(typeof forcedRoll === "number" ? forcedRoll : null);
  if (state.over) {
    state.busy = false;
    return;
  }
  addLog(`${victimName()} 掷出了 ${n} 点`);

  const entered = await moveSteps(n);
  if (!entered && !state.over) {
    await dispatchCell();
  }

  if (!state.over) {
    syncHUD();
  }
  state.busy = false;
  if (rollBtn) rollBtn.disabled = state.over;
}

/* ---------------- 开局、回到设置 & 初始化 ---------------- */
function pullFormIntoSettings() {
  settings.victim = ($("#input-victim")?.value || "").trim();
  settings.master = ($("#input-master")?.value || "").trim();
  settings.massager = !!$("#input-massager")?.checked;
  settings.spank = !!$("#input-spank")?.checked;
  settings.winReward = ($("#input-win-reward")?.value || "").trim();
}

function endToSetup() {
  state.over = true;
  state.busy = false;
  Biomech.unmountPauseButton();
  setLogDrawer(false);
  closeModal();
  $("#screen-game").classList.remove("active");
  $("#screen-setup").classList.add("active");
  document.body.className = "tier-ambient-0";
  loadSettings();
  hydrateSetupForm();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function hydrateSetupForm() {
  $("#input-victim").value = settings.victim || "";
  $("#input-master").value = settings.master || "";
  $("#input-win-reward").value = settings.winReward;
  $("#input-massager").checked = settings.massager;
  $("#input-spank").checked = !!settings.spank;
  syncRelationUI();
  syncLayersUI();
  renderToolList();
  renderPostureList();
  updateSetupSummary();
}

async function startGame() {
  pullFormIntoSettings();

  if (!settings.tools.length) {
    settings.tools = DEFAULT_TOOLS.map((t) => ({ ...t }));
    renderToolList();
  }
  if (!settings.postures.length) {
    settings.postures = DEFAULT_POSTURES.slice();
    renderPostureList();
  }
  saveSettings();
  ProfileStore.markPlayed("feixingqi");

  state.layers = settings.layers;
  state.pos = 0;
  state.busy = false;
  state.over = false;
  state.shield = false;
  state.rerollCards = 0;
  state.visitedLayers = [0];

  buildBoard();
  renderTabs();

  const logEl = $("#log");
  if (logEl) logEl.innerHTML = "";

  $("#screen-setup").classList.remove("active");
  $("#screen-game").classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });

  Biomech.mountPauseButton({ onEnd: endToSetup });

  renderBoard(0);
  setDiceFace(1, true);
  $("#btn-roll").disabled = false;
  addLog(`开始！${victimName()} 先掷骰子。`, true);
  syncHUD();

  AudioFX.ensure();
  AudioFX.magic();
}

function init() {
  loadSettings();
  initAmbientCanvas();

  $("#btn-sound").dataset.sound = AudioFX.enabled ? "on" : "off";
  hydrateSetupForm();

  ["#input-victim", "#input-master"].forEach((sel) => {
    $(sel).addEventListener("input", () => {
      pullFormIntoSettings();
      updateSetupSummary();
      saveSettings();
    });
  });

  $("#input-win-reward").addEventListener("input", () => {
    pullFormIntoSettings();
    updateSetupSummary();
    saveSettings();
  });

  document.querySelectorAll("#relation-chips [data-relation]").forEach((btn) => {
    btn.addEventListener("click", () => {
      settings.relation = ProfileStore.setRelation(btn.dataset.relation);
      syncRelationUI();
      updateSetupSummary();
      saveSettings();
      AudioFX.tick();
    });
  });

  document.querySelectorAll("#layers-options [data-layers]").forEach((btn) => {
    btn.addEventListener("click", () => {
      settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(btn.dataset.layers) || 3));
      syncLayersUI();
      updateSetupSummary();
      saveSettings();
      AudioFX.tick();
    });
  });

  ["#input-massager", "#input-spank"].forEach((sel) => {
    $(sel).addEventListener("change", () => {
      settings.massager = $("#input-massager").checked;
      settings.spank = $("#input-spank").checked;
      saveSettings();
      updateSetupSummary();
      AudioFX.tick();
    });
  });

  $("#btn-add-tool").onclick = () => {
    const name = $("#input-tool-name").value.trim();
    const cruelty = Number($("#input-tool-cruelty").value);
    if (!name) return;
    if (settings.tools.some((t) => t.name === name)) return;
    settings.tools.push({ name, cruelty });
    $("#input-tool-name").value = "";
    saveSettings();
    renderToolList();
    updateSetupSummary();
    AudioFX.tick();
  };
  $("#input-tool-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("#btn-add-tool").click();
  });

  $("#btn-add-posture").onclick = () => {
    const name = $("#input-posture-name").value.trim();
    if (!name) return;
    if (settings.postures.includes(name)) return;
    settings.postures.push(name);
    $("#input-posture-name").value = "";
    saveSettings();
    renderPostureList();
    updateSetupSummary();
    AudioFX.tick();
  };
  $("#input-posture-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("#btn-add-posture").click();
  });

  $("#btn-dex").onclick = () => { AudioFX.tick(); showDex(); };
  $("#btn-dex-game").onclick = () => {
    if (state.busy || overlay.classList.contains("active")) return;
    AudioFX.tick();
    showDex();
  };

  $("#btn-start").onclick = startGame;
  $("#btn-roll").onclick = () => onRoll();

  $("#btn-sound").onclick = () => {
    AudioFX.toggle();
  };

  $("#btn-log-drawer").onclick = () => { AudioFX.tick(); setLogDrawer(true); };
  $("#mobile-log-ticker").onclick = () => { AudioFX.tick(); setLogDrawer(true); };
  $("#btn-close-log").onclick = () => { AudioFX.tick(); setLogDrawer(false); };
  $("#log-backdrop").onclick = () => setLogDrawer(false);

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space" && $("#screen-game").classList.contains("active")) {
      if (!overlay.classList.contains("active") && !$("#log-panel").classList.contains("drawer-open") && !Biomech.paused) {
        e.preventDefault();
        onRoll();
      }
    } else if (e.key === "Escape") {
      if ($("#log-panel").classList.contains("drawer-open")) {
        setLogDrawer(false);
      } else if (overlay.classList.contains("active") && modalEl.classList.contains("dex-modal")) {
        AudioFX.tick();
        closeModal();
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", init);
