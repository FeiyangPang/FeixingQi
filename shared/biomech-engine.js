"use strict";

/* ==========================================================================
 *  Shared Biomechanical Engine, Relation Filter, Wheel, Timer & Pause
 *  Exports: window.LaPlume.Biomech
 * ========================================================================== */
(function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

  function weightedPick(items, weightFn) {
    const weights = items.map(weightFn);
    const total = weights.reduce((s, w) => s + w, 0);
    if (total <= 0) return rand(Math.max(1, items.length));
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return items.length - 1;
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function fmtSec(sec) {
    const s = Math.max(1, Math.round(Number(sec) || 0));
    if (s < 60) return s + "秒";
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem === 0 ? m + "分钟" : m + "分" + rem + "秒";
  }

  function fmtMin(min) {
    return fmtSec(Math.round((Number(min) || 0) * 60));
  }

  function hitsForSeconds(sec) {
    return clamp(Math.round((Number(sec) || 30) / 10), 3, 15);
  }

  const css = (name, fallback = "") => {
    if (typeof document === "undefined" || typeof getComputedStyle !== "function") return fallback;
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  };

  /* ---------------- 常量、关系表与人体工学档案 ---------------- */
  const RELATIONS = {
    stranger: "初识",
    friend: "熟人",
    couple: "情侣",
  };
  const VALID_RELATIONS = Object.keys(RELATIONS);

  const BODY_PARTS = [
    "腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走",
  ];

  const PART_REL = {
    "大腿根": ["couple"],
    "全身游走": ["friend", "couple"],
  };

  const TOOL_REL = {
    "打脚心": ["couple"],
  };

  const CRUELTY_NAME = { 1: "轻", 2: "中", 3: "狠" };

  const DEFAULT_TOOLS = [
    { name: "手指", cruelty: 1 },
    { name: "羽毛", cruelty: 1 },
    { name: "毛刷", cruelty: 2 },
    { name: "气垫梳", cruelty: 3 },
    { name: "撸猫手套", cruelty: 3 },
    { name: "电动牙刷", cruelty: 3 },
  ];

  const NAME_BIAS = { "手指": 1.65, "羽毛": 0.6 };

  const MASSAGER_TOOL = { name: "脚心按摩仪", cruelty: 2, massager: true, footOnly: true };
  const SPANK_TOOL = { name: "打脚心", cruelty: 3, spank: true, footOnly: true, rel: ["couple"] };
  const SPANK_HITS_PER_MIN = 6;
  const SPANK_FAIL_ADD_HITS = 3;

  const DEFAULT_POSTURES = [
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
    "靠墙站、双手举高",
    "抱膝坐成一团",
    "大字躺平",
    "蒙眼平躺",
    "跪趴",
    "手腕轻系丝巾平躺",
  ];

  const POSTURE_PROFILES = {
    "平躺":               { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true,  footFocus: false, upright: false, handsFree: true,  eyesFree: true,  faceUp: true },
    "抱头平躺":           { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚心", "脚趾缝", "全身游走"], feet: true,  footFocus: false, upright: false, handsFree: false, eyesFree: true,  faceUp: true },
    "趴着":               { parts: ["脚心", "脚趾缝", "腰侧", "膝盖窝", "脖子和耳后"],                              feet: true,  footFocus: false, upright: false, handsFree: true,  eyesFree: true,  faceUp: false },
    "趴着翘脚":           { parts: ["脚心", "脚趾缝", "腰侧"],                                                      feet: true,  footFocus: true,  upright: false, handsFree: true,  eyesFree: true,  faceUp: false },
    "侧躺抱枕头":         { parts: ["脚心", "脚趾缝", "腰侧", "膝盖窝", "脖子和耳后"],                              feet: true,  footFocus: false, upright: false, handsFree: false, eyesFree: true,  faceUp: false },
    "躺着把脚搭在沙发上": { parts: ["脚心", "脚趾缝", "膝盖窝"],                                                    feet: true,  footFocus: true,  upright: false, handsFree: true,  eyesFree: true,  faceUp: true },
    "坐着把脚搭在对方腿上":{ parts: ["脚心", "脚趾缝"],                                                             feet: true,  footFocus: true,  upright: true,  handsFree: true,  eyesFree: true,  faceUp: true },
    "并脚伸直":           { parts: ["脚心", "脚趾缝"],                                                              feet: true,  footFocus: true,  upright: false, handsFree: true,  eyesFree: true,  faceUp: true },
    "盘腿坐":             { parts: ["脚心", "肚子", "腰侧", "腋窝", "脖子和耳后"],                                  feet: true,  footFocus: false, upright: true,  handsFree: true,  eyesFree: true,  faceUp: true },
    "坐好、双手背后":     { parts: ["肚子", "腰侧", "脖子和耳后"],                                                  feet: false, footFocus: false, upright: true,  handsFree: false, eyesFree: true,  faceUp: true },
    "靠墙站、双手举高":   { parts: ["腋窝", "肚子", "腰侧", "脖子和耳后"],                                          feet: false, footFocus: false, upright: true,  handsFree: false, eyesFree: true,  faceUp: true },
    "抱膝坐成一团":       { parts: ["脚心", "脚趾缝", "腰侧", "脖子和耳后"],                                        feet: true,  footFocus: false, upright: true,  handsFree: false, eyesFree: true,  faceUp: false },
    "大字躺平":           { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true,  footFocus: false, upright: false, handsFree: false, eyesFree: true,  faceUp: true,  rel: ["friend", "couple"] },
    "蒙眼平躺":           { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true,  footFocus: false, upright: false, handsFree: true,  eyesFree: false, faceUp: true,  rel: ["friend", "couple"] },
    "跪趴":               { parts: ["脚心", "脚趾缝", "腰侧", "肚子"],                                              feet: true,  footFocus: false, upright: false, handsFree: false, eyesFree: true,  faceUp: false, rel: ["couple"] },
    "手腕轻系丝巾平躺":   { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true,  footFocus: false, upright: false, handsFree: false, eyesFree: true,  faceUp: true,  rel: ["couple"] },
  };

  const TOOL_PARTS = {
    "手指":       BODY_PARTS.slice(),
    "羽毛":       BODY_PARTS.slice(),
    "毛刷":       BODY_PARTS.slice(),
    "气垫梳":     ["脚心"],
    "撸猫手套":   ["脚心", "腰侧", "肚子", "膝盖窝"],
    "电动牙刷":   ["脚心", "脚趾缝", "腋窝", "腰侧", "膝盖窝"],
    "脚心按摩仪": ["脚心"],
    "打脚心":     ["脚心"],
  };

  const DEFAULT_INTERROGATIONS =
    (window.LaPlume && window.LaPlume.ProfileStore && window.LaPlume.ProfileStore.DEFAULT_INTERROGATIONS) || [
      { text: "你小时候的小名，或者最丢人的外号是什么？" },
      { text: "第一次见到对方时，你心里的第一印象是什么？说实话。" },
      { text: "全身你最怕痒的是哪里？最不怕的又是哪里？" },
      { text: "工具里你最怕哪一样？为什么？" },
      { text: "如果工具只能留一样，你留哪个？" },
      { text: "你第一次发现自己喜欢挠痒痒是什么时候？当时怎么回事？" },
      { text: "你更喜欢挠别人，还是被挠？为什么？" },
      { text: "被挠的时候，你最丢脸的一次反应是什么？" },
      { text: "说一次你嘴上说「我不怕痒」、其实心里慌得要命的时候。" },
      { text: "今天来之前你紧张吗？最担心什么？" },
      { text: "猜猜对方身上哪里最怕痒，说说你的理由。" },
      { text: "你最近一次笑到停不下来，是因为什么？" },
      { text: "坦白一件你干过、但一直假装没事的小坏事。" },
      { text: "说一个别人一般猜不到的爱好或小怪癖。" },
      { text: "你最近一次网购买了什么？为什么买？" },
      { text: "今天对方哪一点让你有点意外？" },
      { text: "我们认识以来，你觉得我最糗的一次是哪次？", rel: ["friend", "couple"] },
      { text: "说一个对方让你又无奈、又觉得可爱的小习惯。", rel: ["friend", "couple"] },
      { text: "说一个你身边朋友都不知道的小秘密。", rel: ["friend", "couple"] },
      { text: "最近对方哪个瞬间让你心动了？说具体点。", rel: ["couple"] },
      { text: "你什么时候第一次觉得对方很可爱？", rel: ["couple"] },
      { text: "吵架之后，你最想听对方说哪句话？", rel: ["couple"] },
      { text: "在一起之后，你偷偷改掉了什么习惯？", rel: ["couple"] },
    ];

  const DEFAULT_ULTIMATE =
    (window.LaPlume && window.LaPlume.ProfileStore && window.LaPlume.ProfileStore.DEFAULT_ULTIMATE) ||
    "认输的人挑一个自己最怕痒的部位，让对方用任意一件工具挠满 1 分钟。随时可以喊停。";

  const SVG_ICONS = {
    start: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><polygon points="12 6.5 14 12 12 17.5 10 12 12 6.5" fill="currentColor" fill-opacity=".28"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>`,
    punish: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 3.8C15.5 4.2 10.6 7.8 8.3 13.5L5.2 20.5"/><path d="M18.6 9.2c-2.6 1.4-5.2 2.2-8.2 2.2"/><path d="M15.4 13.8c-2 .8-4 1.1-6.2 1"/><path d="M19.8 4.2c-.4 4.8-3.8 10.5-10.2 12.1L7.3 17.5"/></svg>`,
    challenge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5L19.5 4.5 19.5 9.5 9.5 19.5 4.5 19.5 4.5 14.5z" fill="currentColor" fill-opacity=".14"/><path d="M4.5 4.5l15 15"/><path d="M14.5 14.5l5 5"/><path d="M5 14l5 5"/></svg>`,
    interrogate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8.5" y1="21" x2="15.5" y2="21"/></svg>`,
    truth: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8.5" y1="21" x2="15.5" y2="21"/></svg>`,
    minigame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 21 12 12 21 3 12 12 3" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="8.5" cy="12" r="1" fill="currentColor"/><circle cx="15.5" cy="12" r="1" fill="currentColor"/></svg>`,
    massager: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".35"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M4.6 4.6a10.5 10.5 0 0 0 0 14.8"/><path d="M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/></svg>`,
    reward: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 19.5 8.5 16.5 20.5 7.5 20.5 4.5 8.5" fill="currentColor" fill-opacity=".18"/><path d="M4.5 8.5h15"/><path d="M12 3l-2.5 5.5L12 20.5l2.5-12L12 3z"/></svg>`,
    reverse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 8 0 0 1 13.7-5.3L20 7"/><polyline points="20 3 20 7 16 7"/><path d="M20 14a8 8 0 0 1-13.7 5.3L4 17"/><polyline points="4 21 4 17 8 17"/></svg>`,
    stairs: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h4v-4h4v-4h4V7h4"/><path d="M6 9l5-5m0 0H7.5M11 4v3.5"/></svg>`,
    goal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 17.5L5.5 7.5l4.5 4L12 5.5l2 6 4.5-4 2 10z" fill="currentColor" fill-opacity=".24"/><line x1="4" y1="20.5" x2="20" y2="20.5"/></svg>`,
    crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 17.5L5.5 7.5l4.5 4L12 5.5l2 6 4.5-4 2 10z" fill="currentColor" fill-opacity=".24"/><line x1="4" y1="20.5" x2="20" y2="20.5"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7.5 3v6c0 4.6-3.2 8-7.5 9.5C7.7 20 4.5 16.6 4.5 12V6L12 3z" fill="currentColor" fill-opacity=".18"/><path d="M9 12l2 2 4-4"/></svg>`,
    scale: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="3" x2="12" y2="20"/><line x1="7" y1="20" x2="17" y2="20"/><line x1="4" y1="7" x2="20" y2="7"/><path d="M4 7l-2 6h4l-2-6zM20 7l-2 6h4l-2-6z"/></svg>`,
    chrono: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><line x1="9" y1="2" x2="15" y2="2"/><line x1="12" y1="2" x2="12" y2="5"/></svg>`,
    spank: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8M9 4.5V11M15 4.5V11M18 7.5v5.5a6 6 0 0 1-12 0v-3.5c0-1 .8-1.5 1.5-1.5S9 8.6 9 9.5V11"/></svg>`,
    chain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2" fill="currentColor" fill-opacity=".18"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1.2" fill="currentColor"/></svg>`,
    posture: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5.5" r="2.2"/><path d="M5 17.5c2.2-3 4.4-4.5 7-4.5s4.8 1.5 7 4.5"/><path d="M8 10.5l4 2.5 4-2.5"/></svg>`,
    dice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" fill-opacity=".15"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/></svg>`,
    dex: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/></svg>`,
    warn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 22 20 2 20" fill="currentColor" fill-opacity=".14"/><line x1="12" y1="10" x2="12" y2="14"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v5a6 6 0 0 1-12 0V4z" fill="currentColor" fill-opacity=".2"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><line x1="12" y1="15" x2="12" y2="19"/><line x1="8" y1="19" x2="16" y2="19"/></svg>`,
  };

  const POINTER_SVG = `<svg viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 29L3 7.5C2.5 4.2 5.2 1 12 1C18.8 1 21.5 4.2 21 7.5L12 29Z" fill="currentColor" stroke="currentColor" stroke-width="1.1"/>
    <circle cx="12" cy="8.5" r="2.6" fill="#15110d" stroke="currentColor" stroke-width="1"/>
  </svg>`;

  const TOOL_WEIGHTS = [
    { 1: 5, 2: 2, 3: 1 },
    { 1: 3, 2: 3, 3: 2 },
    { 1: 1, 2: 3, 3: 5 },
  ];

  const DURATION_WHEELS_SEC = [
    [ { v: 20, w: 3 }, { v: 30, w: 3 }, { v: 45, w: 2 }, { v: 60, w: 1 } ],
    [ { v: 30, w: 2 }, { v: 45, w: 3 }, { v: 60, w: 3 }, { v: 90, w: 2 } ],
    [ { v: 60, w: 2 }, { v: 90, w: 3 }, { v: 120, w: 2 }, { v: 180, w: 1 } ],
  ];

  const CHRONO_CIRC = 2 * Math.PI * 82;

  let _lastPosture = "";
  let _pauseConfig = null;
  let _activeCancellers = new Set();

  function fx() {
    return (window.LaPlume && window.LaPlume.AudioFX) || {
      ensure() {}, tick() {}, step() {}, wheelTick() {}, diceRattle() {}, diceLand() {},
      ding() {}, success() {}, fail() {}, danger() {}, fanfare() {}, magic() {},
    };
  }

  function loadProfile() {
    if (window.LaPlume && window.LaPlume.ProfileStore) {
      return window.LaPlume.ProfileStore.loadShared();
    }
    return {
      victim: "",
      master: "",
      relation: "stranger",
      tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
      postures: DEFAULT_POSTURES.slice(),
      interrogations: DEFAULT_INTERROGATIONS.map((q) => ({ ...q })),
      blockedParts: [],
      weakParts: [],
      massager: true,
      spank: false,
      soundEnabled: true,
      ultimate: DEFAULT_ULTIMATE,
      recentGames: [],
    };
  }

  function displayName(role, profile) {
    if (window.LaPlume && window.LaPlume.ProfileStore && window.LaPlume.ProfileStore.displayName) {
      return window.LaPlume.ProfileStore.displayName(role, profile);
    }
    const p = profile && typeof profile === "object" ? profile : loadProfile();
    if (role === "master") return String(p.master || "").trim() || "玩家2";
    return String(p.victim || "").trim() || "玩家1";
  }

  /* ---------------- 关系过滤 API ---------------- */
  function getRelation(profile) {
    const p = profile && typeof profile === "object" ? profile : loadProfile();
    return VALID_RELATIONS.includes(p.relation) ? p.relation : "stranger";
  }

  function relOf(item) {
    if (item && typeof item === "object") {
      if (Array.isArray(item.rel)) return item.rel;
      if (typeof item.name === "string") {
        if (TOOL_REL[item.name]) return TOOL_REL[item.name];
        if (POSTURE_PROFILES[item.name] && POSTURE_PROFILES[item.name].rel) {
          return POSTURE_PROFILES[item.name].rel;
        }
        if (PART_REL[item.name]) return PART_REL[item.name];
      }
      return undefined;
    }
    if (typeof item === "string") {
      if (POSTURE_PROFILES[item] && POSTURE_PROFILES[item].rel) return POSTURE_PROFILES[item].rel;
      if (PART_REL[item]) return PART_REL[item];
      if (TOOL_REL[item]) return TOOL_REL[item];
    }
    return undefined;
  }

  function filterByRelation(list, relation) {
    if (!Array.isArray(list)) return [];
    const rel = VALID_RELATIONS.includes(relation) ? relation : getRelation();
    return list.filter((it) => {
      const r = relOf(it);
      return !Array.isArray(r) || !r.length || r.includes(rel);
    });
  }

  function allowedParts(relation) {
    const shared = loadProfile();
    const rel = VALID_RELATIONS.includes(relation) ? relation : getRelation(shared);
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];
    const parts = filterByRelation(BODY_PARTS, rel).filter((p) => !blocked.includes(p));
    return parts.length ? parts : ["腰侧"];
  }

  /* ---------------- 自动挂载弹窗与暂停层 ---------------- */
  function ensurePauseFallbackCSS() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("biomech-pause-fallback")) return;
    const style = document.createElement("style");
    style.id = "biomech-pause-fallback";
    style.textContent =
      ".safe-pause-btn{position:fixed;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:2100;min-width:56px;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(205,172,112,.55);background:rgba(21,17,13,.92);color:#efe6d7;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}" +
      ".safe-pause-btn[hidden]{display:none!important;}" +
      ".pause-sheet{position:fixed;inset:0;z-index:2200;background:rgba(10,8,6,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;}" +
      ".pause-sheet[hidden]{display:none!important;}" +
      ".pause-card{width:min(420px,100%);background:#1c1612;border:1px solid rgba(205,172,112,.45);border-radius:18px;padding:28px 24px;text-align:center;color:#efe6d7;}" +
      ".pause-card h2{font-size:22px;margin:0 0 10px;color:#fff8f1;}" +
      ".pause-card p{font-size:15px;line-height:1.65;color:#bdb1a1;margin:0 0 22px;}" +
      ".pause-actions{display:flex;flex-direction:column;gap:10px;}" +
      ".pause-actions .btn{width:100%;min-height:44px;}";
    document.head.insertBefore(style, document.head.firstChild);
  }

  function ensureOverlayDOM() {
    if (typeof document === "undefined" || !document.body) {
      return { overlay: null, modalEl: null, confettiCanvas: null };
    }
    ensurePauseFallbackCSS();
    let overlay = document.getElementById("modal-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "modal-overlay";
      overlay.className = "modal-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      document.body.appendChild(overlay);
    }
    let modalEl = document.getElementById("modal");
    if (!modalEl) {
      modalEl = document.createElement("div");
      modalEl.id = "modal";
      modalEl.className = "modal";
      overlay.appendChild(modalEl);
    }
    let confettiCanvas = document.getElementById("confetti-canvas");
    if (!confettiCanvas) {
      confettiCanvas = document.createElement("canvas");
      confettiCanvas.id = "confetti-canvas";
      document.body.appendChild(confettiCanvas);
    }
    return { overlay, modalEl, confettiCanvas };
  }

  function ensurePauseDOM() {
    if (typeof document === "undefined" || !document.body) {
      return { btn: null, sheet: null };
    }
    ensurePauseFallbackCSS();
    let btn = document.getElementById("safe-pause");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "safe-pause";
      btn.className = "safe-pause-btn";
      btn.type = "button";
      btn.textContent = "暂停";
      btn.setAttribute("aria-label", "暂停");
      btn.hidden = true;
      btn.addEventListener("click", () => {
        fx().tick();
        if (Biomech.paused) resume();
        else pause();
      });
      document.body.appendChild(btn);
    }
    let sheet = document.getElementById("pause-sheet");
    if (!sheet) {
      sheet = document.createElement("div");
      sheet.id = "pause-sheet";
      sheet.className = "pause-sheet";
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      sheet.hidden = true;
      sheet.innerHTML =
        `<div class="pause-card">` +
        `<h2>先停一下</h2>` +
        `<p>喝口水，活动活动手脚，好了再继续。暂停不加时、不罚。</p>` +
        `<div class="pause-actions"></div>` +
        `</div>`;
      document.body.appendChild(sheet);
    }
    return { btn, sheet };
  }

  function renderPauseCard(confirmStep = false) {
    const { sheet } = ensurePauseDOM();
    if (!sheet) return;
    const card = sheet.querySelector(".pause-card");
    if (!card) return;
    card.classList.toggle("is-confirm", confirmStep);

    if (confirmStep) {
      card.innerHTML =
        `<h2>确定结束吗？</h2>` +
        `<p>不会有任何惩罚。</p>` +
        `<div class="pause-actions">` +
        `<button type="button" class="btn btn-danger" data-pause-action="confirm-end">结束</button>` +
        `<button type="button" class="btn btn-quiet" data-pause-action="cancel-end">再想想</button>` +
        `</div>`;
      card.querySelector('[data-pause-action="confirm-end"]').onclick = () => {
        fx().tick();
        forceEndFromPause();
      };
      card.querySelector('[data-pause-action="cancel-end"]').onclick = () => {
        fx().tick();
        renderPauseCard(false);
      };
      return;
    }

    card.innerHTML =
      `<h2>先停一下</h2>` +
      `<p>喝口水，活动活动手脚，好了再继续。暂停不加时、不罚。</p>` +
      `<div class="pause-actions"></div>`;

    const actions = card.querySelector(".pause-actions");

    const resumeBtn = document.createElement("button");
    resumeBtn.type = "button";
    resumeBtn.className = "btn btn-primary";
    resumeBtn.textContent = "继续";
    resumeBtn.onclick = () => {
      fx().tick();
      resume();
    };
    actions.appendChild(resumeBtn);

    const extras = _pauseConfig && Array.isArray(_pauseConfig.extraButtons) ? _pauseConfig.extraButtons : [];
    extras.forEach((item) => {
      if (!item || !item.text) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn " + (item.cls || "btn-outline");
      b.textContent = item.text;
      b.onclick = () => {
        fx().tick();
        const { sheet: s } = ensurePauseDOM();
        if (s) s.hidden = true;
        Biomech.paused = false;
        if (!item.keepModals) {
          cancelActiveFlows();
        }
        if (typeof item.onClick === "function") item.onClick();
      };
      actions.appendChild(b);
    });

    const endBtn = document.createElement("button");
    endBtn.type = "button";
    endBtn.className = "btn btn-quiet";
    endBtn.textContent = "结束这局";
    endBtn.onclick = () => {
      fx().tick();
      renderPauseCard(true);
    };
    actions.appendChild(endBtn);
  }

  function cancelActiveFlows() {
    closeModal();
    const cancellers = Array.from(_activeCancellers);
    _activeCancellers.clear();
    cancellers.forEach((fn) => {
      try { fn(); } catch (e) {}
    });
  }

  function forceEndFromPause() {
    const cfg = _pauseConfig;
    const { btn, sheet } = ensurePauseDOM();
    if (sheet) sheet.hidden = true;
    if (btn) btn.hidden = true;
    Biomech.paused = false;
    cancelActiveFlows();

    if (cfg && typeof cfg.onEnd === "function") {
      cfg.onEnd();
    } else {
      window.location.reload();
    }
  }

  function pause() {
    if (Biomech.paused) return;
    Biomech.paused = true;
    const { sheet } = ensurePauseDOM();
    renderPauseCard(false);
    if (sheet) sheet.hidden = false;
    if (_pauseConfig && typeof _pauseConfig.onPause === "function") {
      _pauseConfig.onPause();
    }
  }

  function resume() {
    if (!Biomech.paused) return;
    Biomech.paused = false;
    const { sheet } = ensurePauseDOM();
    if (sheet) sheet.hidden = true;
    if (_pauseConfig && typeof _pauseConfig.onResume === "function") {
      _pauseConfig.onResume();
    }
  }

  let _visListenerBound = false;
  function bindVisibilityAutoPause() {
    if (_visListenerBound || typeof document === "undefined") return;
    _visListenerBound = true;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && _pauseConfig && _pauseConfig.autoPauseOnHide && !Biomech.paused) {
        const btn = document.getElementById("safe-pause");
        if (btn && !btn.hidden) pause();
      }
    });
  }

  function mountPauseButton(opts = {}) {
    _pauseConfig = opts && typeof opts === "object" ? { ...opts } : {};
    bindVisibilityAutoPause();
    const { btn, sheet } = ensurePauseDOM();
    Biomech.paused = false;
    if (sheet) sheet.hidden = true;
    if (btn) btn.hidden = false;
    return btn;
  }

  function unmountPauseButton() {
    _pauseConfig = null;
    Biomech.paused = false;
    const btn = typeof document !== "undefined" ? document.getElementById("safe-pause") : null;
    const sheet = typeof document !== "undefined" ? document.getElementById("pause-sheet") : null;
    if (btn) btn.hidden = true;
    if (sheet) sheet.hidden = true;
  }

  if (typeof document !== "undefined") {
    if (document.body) {
      ensureOverlayDOM();
    } else {
      document.addEventListener("DOMContentLoaded", ensureOverlayDOM);
    }
  }

  /* ---------------- 氛围微尘背景 ---------------- */
  function initAmbientCanvas(canvasSelector = "#ambient-canvas") {
    if (typeof document === "undefined") return;
    const canvas = typeof canvasSelector === "string"
      ? document.querySelector(canvasSelector)
      : canvasSelector;
    if (!canvas || canvas.dataset.ambientInit === "1") return;
    canvas.dataset.ambientInit = "1";

    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const count = w < 640 ? 18 : 30;
    const motes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.7 + Math.random() * 1.6,
      vy: 0.1 + Math.random() * 0.24,
      vx: (Math.random() - 0.5) * 0.14,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.012,
    }));

    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.phase += m.speed;
        if (!reduced) {
          m.y -= m.vy;
          m.x += m.vx + Math.sin(m.phase) * 0.12;
          if (m.y < -12) { m.y = h + 12; m.x = Math.random() * w; }
          if (m.x < -12) m.x = w + 12;
          if (m.x > w + 12) m.x = -12;
        }
        const alpha = 0.08 + 0.18 * (0.5 + 0.5 * Math.sin(m.phase));
        ctx.fillStyle = `rgba(205, 172, 112, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduced) requestAnimationFrame(draw);
    }
    draw();
  }

  /* ---------------- 人体工学与禁区过滤 ---------------- */
  function getRawPostureProfile(name) {
    if (POSTURE_PROFILES[name]) {
      return {
        ...POSTURE_PROFILES[name],
        parts: POSTURE_PROFILES[name].parts.slice(),
      };
    }
    const s = String(name || "");
    const footLock = /并脚|翘脚|跷脚|搭脚|搭在/.test(s);
    const standing = /站|蹲|立|贴墙|靠墙|双手背后|端坐/.test(s);
    const wallBack = /贴墙|靠墙/.test(s);
    const prone = /趴|俯卧|跪趴/.test(s);
    const supine = /躺|仰卧|侧躺|侧卧/.test(s);
    const blind = /蒙眼|眼罩|闭眼/.test(s);
    const handsBound = /抱头|背后|背手|抱膝|抱枕|举高|举手|丝巾|系|绑|跪趴/.test(s);

    if (footLock) {
      return {
        parts: ["脚心", "脚趾缝"],
        feet: true,
        footFocus: true,
        upright: !prone && !supine,
        handsFree: !handsBound,
        eyesFree: !blind,
        faceUp: !prone,
      };
    }

    let parts = BODY_PARTS.slice();
    if (standing) parts = parts.filter((p) => p !== "脚心" && p !== "脚趾缝" && p !== "全身游走");
    if (wallBack) parts = parts.filter((p) => p !== "膝盖窝" && p !== "大腿根");
    if (prone) parts = parts.filter((p) => p !== "肚子" && p !== "腋窝" && p !== "大腿根" && p !== "全身游走");
    if (supine) parts = parts.filter((p) => p !== "膝盖窝");
    if (!parts.length) parts = ["腰侧", "脖子和耳后", "腋窝"];

    return {
      parts,
      feet: parts.includes("脚心") || parts.includes("脚趾缝"),
      footFocus: false,
      upright: !prone && !supine,
      handsFree: !handsBound,
      eyesFree: !blind,
      faceUp: !prone,
    };
  }

  function getPostureProfile(name, relation) {
    const raw = getRawPostureProfile(name);
    const parts0 = allowedParts(relation);
    const parts = raw.parts.filter((p) => parts0.includes(p));
    const feet = parts.includes("脚心") || parts.includes("脚趾缝");
    const footFocus = Boolean(raw.footFocus && feet);
    return {
      ...raw,
      parts,
      feet,
      footFocus,
    };
  }

  function getToolAllowedParts(tool) {
    if (!tool) return BODY_PARTS.slice();
    if (tool.spank || tool.massager) return ["脚心"];
    const name = typeof tool === "string" ? tool : tool.name;
    if (TOOL_PARTS[name]) return TOOL_PARTS[name].slice();
    const s = String(name || "");
    if (/撸猫|猫爪/.test(s)) return ["脚心", "腰侧", "肚子", "膝盖窝"];
    if (/梳|搓|刮|滚轮|指压板|脚心|足底|脚底/.test(s)) return ["脚心"];
    if (/牙刷|震动|按摩/.test(s)) return ["脚心", "脚趾缝", "腋窝", "腰侧", "膝盖窝"];
    return BODY_PARTS.slice();
  }

  function filterCompatiblePostures(reqs = {}) {
    const shared = loadProfile();
    const rel = VALID_RELATIONS.includes(reqs.relation) ? reqs.relation : getRelation(shared);
    const parts0 = allowedParts(rel);
    const baseList = Array.isArray(reqs.postures) && reqs.postures.length
      ? reqs.postures
      : shared.postures;
    const relList = filterByRelation(baseList, rel);

    return relList.filter((p) => {
      const prof = getPostureProfile(p, rel);
      if (!prof.parts.length) return false;
      if (reqs.requireFeet && !prof.feet) return false;
      if (reqs.requireUpright && !prof.upright) return false;
      if (reqs.requireHandsFree && !prof.handsFree) return false;
      if (reqs.requireEyesFree && !prof.eyesFree) return false;
      if (reqs.requireFaceUp && !prof.faceUp) return false;
      if (reqs.fixedPart && (!parts0.includes(reqs.fixedPart) || !prof.parts.includes(reqs.fixedPart))) {
        return false;
      }
      return true;
    });
  }

  function pickInterrogation(relation) {
    const shared = loadProfile();
    const rel = VALID_RELATIONS.includes(relation) ? relation : getRelation(shared);
    const rawPool = Array.isArray(shared.interrogations) && shared.interrogations.length
      ? shared.interrogations
      : DEFAULT_INTERROGATIONS;
    let pool = filterByRelation(rawPool, rel);
    if (!pool.length) pool = filterByRelation(DEFAULT_INTERROGATIONS, rel);
    const chosen = pick(pool);
    return typeof chosen === "string" ? chosen : (chosen && chosen.text) || "";
  }

  /* ---------------- 通用弹窗 ---------------- */
  function renderEmblem(icon) {
    if (icon && SVG_ICONS[icon]) return `<div class="modal-emblem">${SVG_ICONS[icon]}</div>`;
    return `<div class="modal-emblem">${icon || SVG_ICONS.punish}</div>`;
  }

  function cardHTML({ icon, tag, tagCls = "tag-punish", title = "", desc = "", sub = "" } = {}) {
    return (
      renderEmblem(icon) +
      (tag ? `<span class="modal-tag ${tagCls}">${tag}</span>` : "") +
      `<h2>${title}</h2>` +
      (desc ? `<p class="modal-desc">${desc}</p>` : "") +
      (sub ? `<p class="modal-sub">${sub}</p>` : "")
    );
  }

  function closeModal() {
    const { overlay, modalEl } = ensureOverlayDOM();
    if (!overlay || !modalEl) return;
    overlay.classList.remove("active");
    modalEl.classList.remove("wide", "dex-modal");
  }

  function showAutoModal(html, ms = 1400) {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl) {
        setTimeout(resolve, ms);
        return;
      }
      modalEl.classList.remove("wide", "dex-modal");
      modalEl.innerHTML = html;
      overlay.classList.add("active");
      let settled = false;
      const done = (completed) => {
        if (settled) return;
        settled = true;
        clearTimeout(tid);
        _activeCancellers.delete(cancel);
        closeModal();
        resolve(completed);
      };
      const cancel = () => done(false);
      _activeCancellers.add(cancel);
      const tid = setTimeout(() => done(true), ms);
    });
  }

  function showModal(html, buttons = [{ text: "确定", value: 1 }]) {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl) {
        resolve(buttons[0] ? buttons[0].value : undefined);
        return;
      }
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        _activeCancellers.delete(cancel);
        closeModal();
        resolve(val);
      };
      const cancel = () => finish(null);
      _activeCancellers.add(cancel);

      modalEl.classList.remove("wide", "dex-modal");
      modalEl.innerHTML = html;
      const wrap = document.createElement("div");
      wrap.className = "modal-buttons";
      buttons.forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn " + (b.cls || "btn-primary");
        btn.innerHTML = b.text;
        btn.onclick = () => {
          fx().tick();
          finish(b.value);
        };
        wrap.appendChild(btn);
      });
      modalEl.appendChild(wrap);
      overlay.classList.add("active");
    });
  }

  /* ---------------- 轮盘（平面配色从 CSS 变量读取） ---------------- */
  function setupHiDPICanvas(canvas, cssSize) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = cssSize + "px";
    canvas.style.height = cssSize + "px";
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, size: cssSize };
  }

  function truncateLabel(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 2 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
    return s + "…";
  }

  function buildDisplayWheel(fullItems, preChosenIndex = -1, maxSlots = 10) {
    const winnerIdx = preChosenIndex >= 0 ? preChosenIndex : weightedPick(fullItems, (it) => it.weight || 1);
    const winner = fullItems[winnerIdx] || fullItems[0];
    if (fullItems.length === 1) {
      return { items: [winner, winner, winner, winner], chosen: 0 };
    }
    if (fullItems.length === 2) {
      const alt = [fullItems[0], fullItems[1], fullItems[0], fullItems[1]];
      return { items: alt, chosen: winnerIdx % 2 };
    }
    if (fullItems.length <= maxSlots) {
      return { items: fullItems, chosen: winnerIdx };
    }
    const others = fullItems.filter((_, idx) => idx !== winnerIdx);
    const pickedOthers = shuffle(others).slice(0, maxSlots - 1);
    const display = shuffle([winner, ...pickedOthers]);
    return { items: display, chosen: display.indexOf(winner) };
  }

  function readWheelPalette() {
    const fontFallback = css("--sans", '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif');
    return {
      segA: css("--wheel-seg-a", "#2a211a"),
      segB: css("--wheel-seg-b", "#1f1813"),
      line: css("--wheel-line", "rgba(205,172,112,.35)"),
      text: css("--wheel-text", "#efe6d7"),
      hi: css("--wheel-hi", "#c24e54"),
      hiText: css("--wheel-hi-text", "#fff8f1"),
      hub: css("--wheel-hub", "#15110d"),
      rim: css("--wheel-rim", "#cdac70"),
      font: css("--wheel-font", fontFallback),
    };
  }

  function drawWheel(ctx, size, items, rotation, highlight = -1, palette = null) {
    const pal = palette || readWheelPalette();
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 2.5;
    const seg = (Math.PI * 2) / items.length;
    const hubR = Math.max(11, size * 0.088);

    ctx.clearRect(0, 0, size, size);

    for (let i = 0; i < items.length; i++) {
      const a0 = rotation + i * seg - Math.PI / 2;
      const a1 = a0 + seg;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();

      if (highlight === i) {
        ctx.fillStyle = pal.hi;
      } else {
        ctx.fillStyle = i % 2 === 0 ? pal.segA : pal.segB;
      }
      ctx.fill();

      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + seg / 2);
      ctx.textAlign = "right";
      const textInset = size < 175 ? 6 : 9;
      const maxW = r - hubR - textInset - 4;
      let fontSize = size < 150 ? 10 : size < 180 ? 10.8 : size < 215 ? 12 : 13;
      const rawLabel = String(items[i].label || "");
      ctx.font = `600 ${fontSize}px ${pal.font}`;
      while (fontSize > 8.2 && ctx.measureText(rawLabel).width > maxW) {
        fontSize -= 0.5;
        ctx.font = `600 ${fontSize}px ${pal.font}`;
      }
      if (highlight === i) {
        ctx.fillStyle = pal.hiText;
        ctx.globalAlpha = 1;
      } else if (highlight >= 0) {
        ctx.fillStyle = pal.text;
        ctx.globalAlpha = 0.32;
      } else {
        ctx.fillStyle = pal.text;
        ctx.globalAlpha = 1;
      }
      const label = truncateLabel(ctx, rawLabel, maxW);
      ctx.fillText(label, r - textInset, fontSize * 0.36);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.fillStyle = pal.hub;
    ctx.fill();
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function kickPointer(ptrEl) {
    if (!ptrEl) return;
    ptrEl.classList.add("kick");
    setTimeout(() => ptrEl.classList.remove("kick"), 65);
  }

  function spinWheelsMulti(title, defs, adaptNoteText = "") {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl || !defs.length) {
        resolve(defs.map((d) => d.items[d.preChosenIndex >= 0 ? d.preChosenIndex : 0]));
        return;
      }

      modalEl.classList.remove("dex-modal");
      modalEl.classList.add("wide");

      const count = defs.length;
      const isQuad = count === 4;
      const rowCls = isQuad ? " quad" : count === 2 ? " duo" : count === 1 ? " solo" : "";
      const isMobile = window.innerWidth <= 720;
      const cssSize = isMobile
        ? count === 1
          ? Math.min(210, window.innerWidth - 72)
          : Math.max(122, Math.min(148, Math.floor((window.innerWidth - 64) / 2)))
        : isQuad
          ? Math.min(204, Math.floor((Math.min(980, window.innerWidth - 88) - 54) / 4))
          : Math.min(238, Math.floor((Math.min(920, window.innerWidth - 88) - 60) / Math.max(2, count)));

      let html = `<h2>${esc(title || "转轮盘")}</h2>`;
      html += `<div class="wheels-row${rowCls}">`;
      defs.forEach((d, i) => {
        html +=
          `<div class="wheel-box small">` +
          `<div class="wheel-mini-title">${esc(d.name)}</div>` +
          `<div class="wheel-stage">` +
          `<div class="wheel-pointer" id="wheel-p${i}">${POINTER_SVG}</div>` +
          `<canvas class="wheel-canvas" id="wheel-c${i}"></canvas>` +
          `</div>` +
          `<div class="wheel-mini-result" id="wheel-r${i}"></div>` +
          `</div>`;
      });
      html += `</div><p class="modal-sub" id="wheel-status">转呀转…</p>`;
      html += `<div id="wheel-adapt-wrap"></div>`;
      modalEl.innerHTML = html;
      overlay.classList.add("active");

      const palette = readWheelPalette();
      const wheels = defs.map((d, i) => {
        const canvas = modalEl.querySelector(`#wheel-c${i}`);
        const { ctx, size } = setupHiDPICanvas(canvas, cssSize);
        const { items, chosen } = buildDisplayWheel(d.items, d.preChosenIndex ?? -1, isMobile ? 9 : 10);
        const seg = (Math.PI * 2) / items.length;
        const spins = 4 + rand(2);
        return {
          items, ctx, size, chosen, seg,
          ptr: modalEl.querySelector(`#wheel-p${i}`),
          resEl: modalEl.querySelector(`#wheel-r${i}`),
          finalRot: spins * Math.PI * 2 - (chosen + 0.5) * seg,
          duration: 1850 + i * 400 + rand(180),
          done: false,
          lastSeg: -1,
        };
      });

      wheels.forEach((w) => drawWheel(w.ctx, w.size, w.items, 0, -1, palette));

      let cancelled = false;
      let rafId = 0;
      let finishTimer = 0;
      const cancel = () => {
        cancelled = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (finishTimer) clearTimeout(finishTimer);
        _activeCancellers.delete(cancel);
        closeModal();
        const out = wheels.map((w) => w.items[w.chosen]);
        out.cancelled = true;
        resolve(out);
      };
      _activeCancellers.add(cancel);

      let elapsed = 0;
      let lastNow = 0;

      function frame(now) {
        if (cancelled) return;
        if (!lastNow) lastNow = now;
        const dt = now - lastNow;
        lastNow = now;
        if (!Biomech.paused) elapsed += dt;

        let allDone = true;
        wheels.forEach((w, i) => {
          const t = Math.min(1, elapsed / w.duration);
          const eased = 1 - Math.pow(1 - t, 3.2);
          const rot = w.finalRot * eased;
          if (t < 1) {
            allDone = false;
            drawWheel(w.ctx, w.size, w.items, rot, -1, palette);
            const pointerSeg = Math.floor((((-rot) % (Math.PI * 2)) + Math.PI * 2) / w.seg) % w.items.length;
            if (pointerSeg !== w.lastSeg) {
              if (i === 0 || (wheels[0].done && i === 1)) fx().wheelTick();
              kickPointer(w.ptr);
              w.lastSeg = pointerSeg;
            }
          } else if (!w.done) {
            w.done = true;
            drawWheel(w.ctx, w.size, w.items, w.finalRot, w.chosen, palette);
            fx().ding();
            if (w.resEl) {
              w.resEl.innerHTML = `<span class="mini-banner">${esc(w.items[w.chosen].label)}</span>`;
            }
          }
        });
        if (!allDone) {
          rafId = requestAnimationFrame(frame);
        } else {
          const statusEl = modalEl.querySelector("#wheel-status");
          if (statusEl) statusEl.textContent = "抽好了";
          const adaptEl = modalEl.querySelector("#wheel-adapt-wrap");
          if (adaptEl && adaptNoteText) {
            adaptEl.innerHTML = `<div class="adapt-note">${esc(adaptNoteText)}</div>`;
          }
          finishTimer = setTimeout(() => {
            if (cancelled) return;
            _activeCancellers.delete(cancel);
            closeModal();
            resolve(wheels.map((w) => w.items[w.chosen]));
          }, 1250);
        }
      }
      finishTimer = setTimeout(() => {
        if (!cancelled) rafId = requestAnimationFrame(frame);
      }, 260);
    });
  }

  /* ---------------- 可行组合抽签引擎（秒制 + 零冲突） ---------------- */
  function scaleSeconds(v, mult) {
    const raw = (Number(v) || 30) * (Number(mult) || 1);
    const rounded = Math.round(raw / 5) * 5;
    return clamp(rounded, 20, 180);
  }

  function buildDurationItems(tier, mult = 1, durationPool = null) {
    if (Array.isArray(durationPool) && durationPool.length) {
      const merged = new Map();
      durationPool.forEach((sec) => {
        const s = clamp(Math.round((Number(sec) || 30) / 5) * 5, 20, 180);
        merged.set(s, (merged.get(s) || 0) + 1);
      });
      return [...merged.keys()]
        .sort((a, b) => a - b)
        .map((s) => ({ label: fmtSec(s), value: s, weight: merged.get(s) }));
    }
    const table = DURATION_WHEELS_SEC[tier] || DURATION_WHEELS_SEC[0];
    const merged = new Map();
    table.forEach((d) => {
      const s = scaleSeconds(d.v, mult);
      merged.set(s, (merged.get(s) || 0) + d.w);
    });
    return [...merged.keys()]
      .sort((a, b) => a - b)
      .map((s) => ({ label: fmtSec(s), value: s, weight: merged.get(s) }));
  }

  function buildCandidateTools(shared, rel, reqs) {
    const base = (Array.isArray(shared.tools) && shared.tools.length ? shared.tools : DEFAULT_TOOLS)
      .map((t) => ({ ...t }));
    if (shared.massager && !reqs.noSpecialFootTool) base.push({ ...MASSAGER_TOOL });
    if (shared.spank && !reqs.noSpecialFootTool) base.push({ ...SPANK_TOOL });

    return filterByRelation(base, rel).filter((t) => {
      if (reqs.noElectric && /电动|震动/.test(t.name)) return false;
      return true;
    });
  }

  function feasiblePartsFor(postureName, tool, parts0, fp) {
    let baseParts;
    if (postureName) {
      const raw = getRawPostureProfile(postureName);
      baseParts = raw.parts.filter((p) => parts0.includes(p));
    } else {
      baseParts = parts0.slice();
    }
    if (fp) {
      baseParts = baseParts.filter((p) => p === fp);
    }
    if (!baseParts.length) return [];

    if (tool.spank || tool.massager) {
      return baseParts.includes("脚心") ? ["脚心"] : [];
    }
    const allowed = getToolAllowedParts(tool);
    return baseParts.filter((p) => allowed.includes(p));
  }

  function postureMatchesReqs(postureName, reqs, parts0) {
    const raw = getRawPostureProfile(postureName);
    const reachable = raw.parts.filter((p) => parts0.includes(p));
    if (!reachable.length) return false;
    if (reqs.requireFeet && !(reachable.includes("脚心") || reachable.includes("脚趾缝"))) return false;
    if (reqs.requireUpright && !raw.upright) return false;
    if (reqs.requireHandsFree && !raw.handsFree) return false;
    if (reqs.requireEyesFree && !raw.eyesFree) return false;
    if (reqs.requireFaceUp && !raw.faceUp) return false;
    return true;
  }

  async function drawCombo(tier = 0, opts = {}) {
    const safeTier = clamp(Math.floor(Number(tier) || 0), 0, 2);
    const {
      minCruelty = 1,
      durMult = 1,
      withPosture = true,
      reqs = {},
      title = "",
      silent = false,
      durationPool = null,
    } = opts || {};

    const shared = loadProfile();
    const rel = VALID_RELATIONS.includes(opts && opts.relation) ? opts.relation : getRelation(shared);
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];
    const weak = Array.isArray(shared.weakParts) ? shared.weakParts : [];
    const parts0 = allowedParts(rel);

    const fpRaw = String((opts && opts.fixedPart) || reqs.fixedPart || "").trim();
    const fp = fpRaw && parts0.includes(fpRaw) ? fpRaw : "";

    const allTools = buildCandidateTools(shared, rel, reqs);
    const lockedPosture = String((opts && (opts.fixedPosture || opts.fixedPostureIfLocked)) || "").trim();

    let usePosture = Boolean(withPosture);
    let feasiblePostures = [];

    if (lockedPosture) {
      const hasAny = allTools.some((t) => feasiblePartsFor(lockedPosture, t, parts0, fp).length > 0);
      if (hasAny) {
        feasiblePostures = [lockedPosture];
        usePosture = true;
      } else {
        usePosture = false;
      }
    } else if (usePosture && Array.isArray(shared.postures) && shared.postures.length) {
      const relPostures = filterByRelation(shared.postures, rel);
      feasiblePostures = relPostures.filter((p) =>
        postureMatchesReqs(p, reqs, parts0) &&
        allTools.some((t) => feasiblePartsFor(p, t, parts0, fp).length > 0)
      );
      if (!feasiblePostures.length) {
        usePosture = false;
      }
    } else {
      usePosture = false;
    }

    let chosenPosture = "";
    let postureDefs = null;

    if (usePosture && feasiblePostures.length) {
      if (lockedPosture) {
        chosenPosture = lockedPosture;
      } else {
        const nonRepeat = feasiblePostures.length > 1
          ? feasiblePostures.filter((p) => p !== _lastPosture)
          : feasiblePostures;
        chosenPosture = pick(nonRepeat);
        postureDefs = {
          name: "姿势",
          items: feasiblePostures.map((p) => ({ label: p, value: p, weight: 1 })),
          preChosenIndex: Math.max(0, feasiblePostures.indexOf(chosenPosture)),
        };
      }
    }

    let feasibleTools = allTools.filter((t) => feasiblePartsFor(chosenPosture, t, parts0, fp).length > 0);
    if (!feasibleTools.length && chosenPosture) {
      chosenPosture = "";
      postureDefs = null;
      feasibleTools = allTools.filter((t) => feasiblePartsFor("", t, parts0, fp).length > 0);
    }

    let chosenTool;
    let toolPoolItems;
    let chosenToolIdx = 0;
    let feasibleParts;

    if (feasibleTools.length) {
      let preferred = feasibleTools.filter((t) => (t.cruelty || 1) >= minCruelty);
      if (!preferred.length) preferred = feasibleTools;
      const tw = TOOL_WEIGHTS[safeTier] || TOOL_WEIGHTS[0];
      toolPoolItems = preferred.map((t) => ({
        label: t.name,
        value: t,
        weight: (tw[t.cruelty] || 1) * (NAME_BIAS[t.name] || 1),
      }));
      chosenToolIdx = weightedPick(toolPoolItems, (it) => it.weight || 1);
      chosenTool = toolPoolItems[chosenToolIdx].value;
      feasibleParts = feasiblePartsFor(chosenPosture, chosenTool, parts0, fp);
    } else {
      chosenTool = { name: "手指", cruelty: 1 };
      toolPoolItems = [{ label: "手指", value: chosenTool, weight: 1 }];
      chosenToolIdx = 0;
      feasibleParts = [fp || parts0[0] || "腰侧"];
    }

    const partIdx = weightedPick(feasibleParts, (p) => (weak.includes(p) ? 1.55 : 1));
    const finalPart = (chosenTool.spank || chosenTool.massager)
      ? "脚心"
      : (feasibleParts[partIdx] || feasibleParts[0] || parts0[0] || "腰侧");

    const durs = buildDurationItems(safeTier, durMult, durationPool);
    const chosenDurIdx = weightedPick(durs, (it) => it.weight || 1);

    if (silent || (opts && opts.instant)) {
      if (chosenPosture) _lastPosture = chosenPosture;
      const seconds = durs[chosenDurIdx].value;
      const spank = !!chosenTool.spank;
      const massager = !!chosenTool.massager;
      return {
        posture: chosenPosture,
        tool: chosenTool,
        part: (spank || massager) ? "脚心" : finalPart,
        seconds,
        minutes: seconds / 60,
        spank,
        massager,
        hits: hitsForSeconds(seconds),
      };
    }

    const defs = [];
    let idxPosture = -1, idxTool = -1, idxDur = -1;

    if (postureDefs) {
      idxPosture = defs.length;
      defs.push(postureDefs);
    }
    if (!fp) {
      const displayParts = feasibleParts.includes(finalPart) ? feasibleParts : [finalPart];
      defs.push({
        name: "部位",
        items: displayParts.map((p) => ({ label: p, value: p, weight: 1 })),
        preChosenIndex: Math.max(0, displayParts.indexOf(finalPart)),
      });
    }
    idxTool = defs.length;
    defs.push({ name: "工具", items: toolPoolItems, preChosenIndex: chosenToolIdx });
    idxDur = defs.length;
    defs.push({ name: "时长", items: durs, preChosenIndex: chosenDurIdx });

    const adaptText = blocked.length ? `已避开：${blocked.join("、")}` : "";
    const res = await spinWheelsMulti(title || "转轮盘", defs, adaptText);

    const posture = idxPosture >= 0 ? res[idxPosture].value : chosenPosture;
    const tool = res[idxTool].value;
    const seconds = res[idxDur].value;
    const spank = !!tool.spank;
    const massager = !!tool.massager;
    const part = (spank || massager) ? "脚心" : finalPart;

    if (posture) _lastPosture = posture;

    return {
      posture,
      tool,
      part,
      seconds,
      minutes: seconds / 60,
      spank,
      massager,
      hits: hitsForSeconds(seconds),
      cancelled: Boolean(res && res.cancelled),
    };
  }

  function drawSeconds(draw) {
    if (!draw) return 30;
    if (draw.seconds != null) return Math.max(1, Math.round(Number(draw.seconds)));
    return Math.max(1, Math.round((Number(draw.minutes) || 0.5) * 60));
  }

  function drawSummary(draw) {
    if (!draw) return "";
    const pos = draw.posture ? `【${draw.posture}】` : "";
    const sec = drawSeconds(draw);
    if (draw.spank) return `${pos}拍脚心 ${draw.hits} 下`;
    if (draw.massager) return `${pos}脚心按摩仪 ${fmtSec(sec)}`;
    return `${pos}${draw.tool.name}挠${draw.part} ${fmtSec(sec)}`;
  }

  function verdictSentence(draw, victim, master) {
    const v = esc(victim || displayName("victim"));
    const m = esc(master || displayName("master"));
    const sec = drawSeconds(draw);
    const posPrefix = draw.posture ? `${v} 摆好【<b>${esc(draw.posture)}</b>】，` : "";
    if (draw.spank) {
      return `${posPrefix}${m} 拍 ${v} 的<b>脚心 ${draw.hits} 下</b>。`;
    }
    if (draw.massager) {
      return `${posPrefix}${m} 把<b>按摩仪</b>贴在 ${v} 的<b>脚心</b>，开 <b>${fmtSec(sec)}</b>。`;
    }
    return `${posPrefix}${m} 用 <b>${esc(draw.tool.name)}</b> 挠 ${v} 的 <b>${esc(draw.part)}</b> <b>${fmtSec(sec)}</b>。`;
  }

  function verdictText(draw, opts) {
    if (opts && (opts.victim || opts.master)) {
      return verdictSentence(draw, opts.victim, opts.master);
    }
    const sec = drawSeconds(draw);
    if (draw.spank) return `拍<b>脚心 ${draw.hits} 下</b>。`;
    if (draw.massager) return `把<b>按摩仪</b>贴在<b>脚心</b>，开 <b>${fmtSec(sec)}</b>。`;
    return `用 <b>${esc(draw.tool.name)}</b> 挠 <b>${esc(draw.part)}</b> <b>${fmtSec(sec)}</b>。`;
  }

  /* ---------------- 倒计时圆环 & 计数器 ---------------- */
  function chronoSvgMarkup(id) {
    return (
      `<div class="chrono-wrap">` +
      `<svg class="chrono-svg" viewBox="0 0 184 184" aria-hidden="true">` +
      `<circle class="chrono-track" cx="92" cy="92" r="82"/>` +
      `<circle class="chrono-ticks" cx="92" cy="92" r="71"/>` +
      `<circle class="chrono-arc" id="${id}-arc" cx="92" cy="92" r="82" stroke="currentColor" stroke-dasharray="${CHRONO_CIRC.toFixed(2)}" stroke-dashoffset="0"/>` +
      `</svg>` +
      `<div class="timer-display" id="${id}-display"></div>` +
      `</div>`
    );
  }

  function resolveAddSeconds(failAddsSeconds, failAddsMinutes) {
    if (failAddsMinutes !== null && failAddsMinutes !== undefined) {
      return Math.max(0, Math.round(Number(failAddsMinutes) * 60));
    }
    return Math.max(0, Math.round(Number(failAddsSeconds) || 0));
  }

  function runTimer({
    title = "挠痒中",
    desc = "",
    seconds = null,
    minutes = 1,
    failAddsSeconds = 10,
    failAddsMinutes = null,
    canEarlyFinish = false,
    icon = "chrono",
  } = {}) {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl) {
        resolve({ result: "done", failCount: 0 });
        return;
      }

      const initialSeconds = Math.max(
        1,
        seconds != null ? Math.round(Number(seconds)) : Math.round((Number(minutes) || 1) * 60)
      );
      const addSeconds = resolveAddSeconds(failAddsSeconds, failAddsMinutes);
      let remaining = initialSeconds;
      let total = initialSeconds;
      let localPaused = false;
      let failCount = 0;
      let interval = null;
      let settled = false;
      let display, bar, arc, status;

      function render() {
        const m = Math.floor(remaining / 60);
        const s = remaining % 60;
        if (display) {
          display.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
          const urgent = remaining <= Math.min(10, Math.max(3, Math.floor(initialSeconds * 0.4))) && !localPaused && !Biomech.paused;
          display.classList.toggle("warning", urgent);
          if (arc) arc.classList.toggle("urgent", urgent);
        }
        const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
        if (bar) bar.style.width = ratio * 100 + "%";
        if (arc) arc.style.strokeDashoffset = (CHRONO_CIRC * (1 - ratio)).toFixed(2);
      }

      function stop(result) {
        if (settled) return;
        settled = true;
        clearInterval(interval);
        _activeCancellers.delete(cancel);
        closeModal();
        resolve({ result, failCount });
      }

      const cancel = () => stop("ended");
      _activeCancellers.add(cancel);

      function startTicking() {
        clearInterval(interval);
        interval = setInterval(() => {
          if (localPaused || Biomech.paused) return;
          remaining--;
          if (remaining <= 10 && remaining > 0) fx().tick();
          if (remaining <= 0) {
            render();
            fx().success();
            stop("done");
            return;
          }
          render();
        }, 1000);
      }

      function buildUI() {
        modalEl.classList.remove("wide", "dex-modal");
        modalEl.innerHTML =
          renderEmblem(icon || "chrono") +
          `<h2>${title}</h2>` +
          `<p class="modal-desc">${desc}</p>` +
          chronoSvgMarkup("timer") +
          `<div class="timer-bar-wrap"><div class="timer-bar" id="timer-bar" style="width:100%"></div></div>` +
          `<p class="timer-status" id="timer-status">${localPaused ? "歇口气，准备好点「继续」" : "倒计时中…"}</p>` +
          `<div class="modal-buttons" id="timer-buttons"></div>`;
        overlay.classList.add("active");

        display = modalEl.querySelector("#timer-display");
        bar = modalEl.querySelector("#timer-bar");
        arc = modalEl.querySelector("#timer-arc");
        status = modalEl.querySelector("#timer-status");
        const btns = modalEl.querySelector("#timer-buttons");

        if (canEarlyFinish) {
          const earlyBtn = document.createElement("button");
          earlyBtn.type = "button";
          earlyBtn.className = "btn btn-success";
          earlyBtn.textContent = "完成了";
          earlyBtn.onclick = () => {
            fx().ding();
            stop("early");
          };
          btns.appendChild(earlyBtn);
        }

        if (addSeconds > 0) {
          const failLabel = fmtSec(addSeconds);
          const failBtn = document.createElement("button");
          failBtn.type = "button";
          failBtn.className = "btn btn-warn";
          const normalText = `缓一下（+${failLabel}）`;
          failBtn.textContent = localPaused ? "歇好了，继续" : normalText;
          failBtn.onclick = () => {
            if (localPaused) {
              localPaused = false;
              failBtn.textContent = normalText;
              status.textContent = "倒计时中…";
              fx().tick();
            } else {
              failCount++;
              remaining += addSeconds;
              total += addSeconds;
              localPaused = true;
              failBtn.textContent = "歇好了，继续";
              status.textContent = `已加 ${failLabel}，歇口气再点「继续」`;
              fx().fail();
              render();
            }
          };
          btns.appendChild(failBtn);
        }

        const mini = document.createElement("div");
        mini.className = "timer-mini-row";
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "btn-mini";
        skipBtn.textContent = "提前结束";
        skipBtn.onclick = () => {
          fx().ding();
          stop("done");
        };
        mini.appendChild(skipBtn);
        modalEl.appendChild(mini);
      }

      buildUI();
      render();
      startTicking();
    });
  }

  function runCounter({ title = "拍脚心", desc = "", count = 6, failAddsCount = SPANK_FAIL_ADD_HITS } = {}) {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl) {
        resolve({ result: "done", failCount: 0 });
        return;
      }

      const initialTarget = Math.max(1, Math.round(Number(count) || 6));
      let target = initialTarget;
      let hit = 0;
      let failCount = 0;
      let settled = false;
      let display, bar, arc, status;

      function render(pop = false) {
        if (display) {
          display.textContent = `${hit} / ${target}`;
          display.classList.add("counter-num");
          const near = target - hit <= 2;
          display.classList.toggle("warning", near);
          if (arc) arc.classList.toggle("urgent", near);
          if (pop) {
            display.classList.remove("pop");
            void display.offsetWidth;
            display.classList.add("pop");
          }
        }
        const ratio = target > 0 ? Math.min(1, hit / target) : 0;
        if (bar) bar.style.width = ratio * 100 + "%";
        if (arc) arc.style.strokeDashoffset = (CHRONO_CIRC * (1 - ratio)).toFixed(2);
      }

      function finish(result) {
        if (settled) return;
        settled = true;
        _activeCancellers.delete(cancel);
        closeModal();
        resolve({ result, failCount });
      }

      const cancel = () => finish("ended");
      _activeCancellers.add(cancel);

      function buildUI() {
        modalEl.classList.remove("wide", "dex-modal");
        modalEl.innerHTML =
          renderEmblem("spank") +
          `<h2>${title}</h2>` +
          `<p class="modal-desc">${desc}</p>` +
          chronoSvgMarkup("counter") +
          `<div class="timer-bar-wrap"><div class="timer-bar" id="counter-bar" style="width:0%"></div></div>` +
          `<p class="timer-status" id="counter-status">每拍一下点「记一下」</p>` +
          `<div class="modal-buttons" id="counter-buttons"></div>`;
        overlay.classList.add("active");

        display = modalEl.querySelector("#counter-display");
        bar = modalEl.querySelector("#counter-bar");
        arc = modalEl.querySelector("#counter-arc");
        status = modalEl.querySelector("#counter-status");
        const btns = modalEl.querySelector("#counter-buttons");

        const hitBtn = document.createElement("button");
        hitBtn.type = "button";
        hitBtn.className = "btn btn-primary btn-big";
        hitBtn.textContent = "记一下";
        hitBtn.onclick = () => {
          hit++;
          fx().step();
          if (hit >= target) {
            render(true);
            fx().success();
            finish("done");
            return;
          }
          render(true);
        };
        btns.appendChild(hitBtn);

        if (failAddsCount > 0) {
          const failBtn = document.createElement("button");
          failBtn.type = "button";
          failBtn.className = "btn btn-warn";
          failBtn.textContent = `缩脚了（+${failAddsCount} 下）`;
          failBtn.onclick = () => {
            failCount++;
            target += failAddsCount;
            fx().fail();
            status.textContent = `加 ${failAddsCount} 下，脚伸稳哦`;
            render(false);
          };
          btns.appendChild(failBtn);
        }

        const mini = document.createElement("div");
        mini.className = "timer-mini-row";
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "btn-mini";
        skipBtn.textContent = "提前结束";
        skipBtn.onclick = () => {
          fx().ding();
          finish("done");
        };
        mini.appendChild(skipBtn);
        modalEl.appendChild(mini);
      }

      buildUI();
      render(false);
    });
  }

  /* ---------------- 完整惩罚流程 ---------------- */
  async function executePunishment(opts = {}) {
    const {
      tier = 0,
      minCruelty = 1,
      durMult = 1,
      withPosture = true,
      reqs = {},
      fixedPart = "",
      fixedPosture = "",
      fixedPostureIfLocked = "",
      durationPool = null,
      title = "转轮盘",
      prefix = "",
      canEarlyFinish = false,
      rerollCards = 0,
      failAddsSeconds = 10,
      failAddsMinutes = null,
      relation,
    } = opts || {};

    const shared = loadProfile();
    const victim = opts.victim || displayName("victim", shared);
    const master = opts.master || displayName("master", shared);
    const lockedPos = fixedPosture || fixedPostureIfLocked || "";
    const addSec = resolveAddSeconds(failAddsSeconds, failAddsMinutes);

    if (prefix) {
      const ok = await showAutoModal(
        cardHTML({
          icon: "punish",
          tag: "惩罚",
          tagCls: "tag-punish",
          title: esc(prefix),
          desc: "转轮盘看看挠哪儿",
        }),
        1200
      );
      if (ok === false) {
        return { result: "ended", failCount: 0, draw: null, rerollsUsed: 0 };
      }
    }

    let draw = await drawCombo(tier, {
      minCruelty,
      durMult,
      withPosture,
      reqs,
      fixedPart,
      fixedPosture: lockedPos,
      durationPool,
      title,
      relation,
    });
    if (draw && draw.cancelled) {
      return { result: "ended", failCount: 0, draw, rerollsUsed: 0 };
    }

    let availRerolls = Math.max(0, Math.floor(Number(rerollCards) || 0));
    let rerollsUsed = 0;

    while (true) {
      const verdictHtml = cardHTML({
        icon: draw.spank ? "spank" : draw.massager ? "massager" : "punish",
        tag: "惩罚",
        tagCls: "tag-punish",
        title: esc(prefix || "就这么挠"),
        desc: verdictSentence(draw, victim, master),
        sub: draw.spank
          ? `缩脚了可点「缩脚了（+${SPANK_FAIL_ADD_HITS} 下）」。`
          : addSec > 0
            ? `撑不住可以点「缓一下」，加 ${fmtSec(addSec)} 再继续。`
            : "",
      });

      const buttons = [];
      if (availRerolls > 0) {
        buttons.push({
          text: `用重抽卡（还剩 ${availRerolls} 张）`,
          cls: "btn-warn",
          value: "reroll",
        });
      }
      buttons.push({
        text: draw.spank ? "开始数" : "开始计时",
        cls: "btn-primary",
        value: "go",
      });

      const choice = await showModal(verdictHtml, buttons);
      if (choice === null) {
        return { result: "ended", failCount: 0, draw, rerollsUsed };
      }
      if (choice !== "reroll") break;
      availRerolls--;
      rerollsUsed++;
      fx().magic();
      draw = await drawCombo(tier, {
        minCruelty,
        durMult,
        withPosture,
        reqs,
        fixedPart,
        fixedPosture: lockedPos,
        durationPool,
        title,
        relation,
      });
      if (draw && draw.cancelled) {
        return { result: "ended", failCount: 0, draw, rerollsUsed };
      }
    }

    const posTag = draw.posture ? `【${esc(draw.posture)}】 · ` : "";
    let execRes;
    if (draw.spank) {
      execRes = await runCounter({
        title: "拍脚心",
        desc: `${posTag}${esc(master)} 拍 ${esc(victim)} 的脚心 × <b>${draw.hits}</b> 下`,
        count: draw.hits,
      });
    } else if (draw.massager) {
      execRes = await runTimer({
        icon: "massager",
        title: "挠痒中",
        desc: `${posTag}把<b>按摩仪</b>贴在 ${esc(victim)} 的脚心`,
        seconds: draw.seconds,
        failAddsSeconds: canEarlyFinish ? 0 : addSec,
        canEarlyFinish,
      });
    } else {
      execRes = await runTimer({
        icon: "chrono",
        title: "挠痒中",
        desc: `${posTag}${esc(master)} 用 <b>${esc(draw.tool.name)}</b> 挠 ${esc(victim)} 的 <b>${esc(draw.part)}</b>`,
        seconds: draw.seconds,
        failAddsSeconds: canEarlyFinish ? 0 : addSec,
        canEarlyFinish,
      });
    }

    return {
      result: execRes.result,
      failCount: execRes.failCount,
      draw,
      rerollsUsed,
    };
  }

  /* ---------------- 庆典彩屑与胜利弹窗 ---------------- */
  function readConfettiColors() {
    const raw = css("--confetti", "#d25a5f,#efe6d7,#cdac70").replace(/^["']|["']$/g, "");
    const list = raw.split(",").map((s) => s.trim()).filter(Boolean);
    return list.length ? list : ["#d25a5f", "#efe6d7", "#cdac70"];
  }

  function launchConfetti() {
    const { confettiCanvas: canvas } = ensureOverlayDOM();
    if (!canvas) return;
    canvas.style.display = "block";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = readConfettiColors();
    const parts = Array.from({ length: 120 }, () => ({
      x: Math.random() * W,
      y: -20 - Math.random() * H * 0.5,
      w: 5 + Math.random() * 7,
      h: 7 + Math.random() * 9,
      vy: 1.8 + Math.random() * 3.0,
      vx: -1.2 + Math.random() * 2.4,
      rot: Math.random() * Math.PI * 2,
      vr: -0.12 + Math.random() * 0.24,
      tilt: Math.random() * Math.PI,
      vt: 0.05 + Math.random() * 0.1,
      color: pick(colors),
    }));
    const start = performance.now();
    function frame(now) {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y * 0.018) * 0.7;
        p.rot += p.vr;
        p.tilt += p.vt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(Math.cos(p.tilt), 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (now - start < 5500) requestAnimationFrame(frame);
      else canvas.style.display = "none";
    }
    requestAnimationFrame(frame);
  }

  async function showVictory({
    title = "赢啦！",
    desc = "",
    winReward = "被请客吃饭一次",
    replayText = "再来一局",
    lobbyHref = "../../index.html",
    onReplay = null,
  } = {}) {
    const shared = loadProfile();
    fx().fanfare();
    launchConfetti();

    const rewardText = String(winReward ?? "").trim();
    const bodyDesc = desc || `<b>${esc(displayName("victim", shared))}</b> 赢啦！`;

    const html =
      `<div class="final-screen">` +
      renderEmblem("goal") +
      `<span class="modal-tag tag-reverse">赢了</span>` +
      `<h2>${esc(title)}</h2>` +
      `<p class="modal-desc">${bodyDesc}</p>` +
      (rewardText
        ? `<div class="final-plaque"><b>奖励</b><br>${esc(rewardText).replaceAll("\n", "<br>")}</div>`
        : "") +
      `</div>`;

    const buttons = [{ text: replayText || "再来一局", cls: "btn-primary", value: "replay" }];
    if (lobbyHref) {
      buttons.push({ text: "返回大厅", cls: "btn-quiet", value: "lobby" });
    }

    const choice = await showModal(html, buttons);
    if (choice === "lobby" && lobbyHref) {
      window.location.href = lobbyHref;
    } else if (choice === "replay") {
      if (typeof onReplay === "function") onReplay();
      else window.location.reload();
    }
    return choice;
  }

  async function showSurrender({
    victim,
    ultimate,
    replayText = "再来一局",
    lobbyHref = "../../index.html",
    onReplay = null,
  } = {}) {
    const shared = loadProfile();
    const vName = victim || displayName("victim", shared);
    const ultText = String(ultimate || shared.ultimate || DEFAULT_ULTIMATE);

    fx().danger();

    const html =
      `<div class="final-screen">` +
      renderEmblem("warn") +
      `<span class="modal-tag tag-danger">认输</span>` +
      `<h2>认输惩罚</h2>` +
      `<div class="final-plaque crimson">${esc(ultText).replaceAll("\n", "<br>")}</div>` +
      `<p class="modal-sub" style="margin-top:12px">${esc(vName)} 选择了认输。</p>` +
      `</div>`;

    const buttons = [{ text: replayText || "再来一局", cls: "btn-primary", value: "replay" }];
    if (lobbyHref) {
      buttons.push({ text: "返回大厅", cls: "btn-quiet", value: "lobby" });
    }

    const choice = await showModal(html, buttons);
    if (choice === "lobby" && lobbyHref) {
      window.location.href = lobbyHref;
    } else if (choice === "replay") {
      if (typeof onReplay === "function") onReplay();
      else window.location.reload();
    }
    return choice;
  }

  const Biomech = {
    RELATIONS: { ...RELATIONS },
    PART_REL: { ...PART_REL },
    TOOL_REL: { ...TOOL_REL },
    BODY_PARTS,
    CRUELTY_NAME,
    DEFAULT_TOOLS,
    DEFAULT_POSTURES,
    POSTURE_PROFILES,
    TOOL_PARTS,
    DEFAULT_INTERROGATIONS,
    DEFAULT_ULTIMATE,
    SVG_ICONS,
    MASSAGER_TOOL,
    SPANK_TOOL,
    SPANK_HITS_PER_MIN,
    SPANK_FAIL_ADD_HITS,
    DURATION_WHEELS_SEC,

    paused: false,

    esc,
    fmtSec,
    fmtMin,
    hitsForSeconds,
    shuffle,
    pick,
    rand,
    sleep,
    weightedPick,
    renderEmblem,
    displayName,

    getRelation,
    relOf,
    filterByRelation,
    allowedParts,

    initAmbientCanvas,
    getPostureProfile,
    getToolAllowedParts,
    filterCompatiblePostures,
    pickInterrogation,

    cardHTML,
    showModal,
    showAutoModal,
    closeModal,

    mountPauseButton,
    unmountPauseButton,
    pause,
    resume,

    spinWheelsMulti,
    drawCombo,
    drawSummary,
    verdictSentence,
    verdictText,
    runTimer,
    runCounter,
    executePunishment,

    launchConfetti,
    showVictory,
    showSurrender,
  };

  window.LaPlume = window.LaPlume || {};
  window.LaPlume.Biomech = Biomech;
})();
