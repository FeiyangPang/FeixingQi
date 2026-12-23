"use strict";

/* ==========================================================================
 *  LA PLUME D'OR · 金羽秘境 — Shared Biomechanical Anti-Conflict & Ceremony Engine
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

  function fmtMin(min) {
    if (min < 1) return Math.max(1, Math.round(min * 60)) + "秒";
    if (Number.isInteger(min)) return min + "分钟";
    return Math.floor(min) + "分" + Math.round((min % 1) * 60) + "秒";
  }

  /* ---------------- 常量与人体工学防冲突画像库 ---------------- */
  const BODY_PARTS = [
    "腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走",
  ];

  const CRUELTY_NAME = { 1: "温和", 2: "残忍", 3: "极刑" };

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
  const SPANK_TOOL = { name: "打脚心", cruelty: 3, spank: true, footOnly: true };
  const SPANK_HITS_PER_MIN = 2;
  const SPANK_FAIL_ADD_HITS = 6;

  const DEFAULT_POSTURES = [
    "趴着", "跪坐", "平躺", "站立双手吊起", "驷马束缚", "大字束缚", "足枷", "刑椅",
    "抱头仰躺", "俯卧跷脚", "靠墙半蹲", "盘腿合十", "坐姿悬脚", "反坐椅背",
    "跪趴猫式", "抱膝团球", "双膝夹枕", "仰卧倒挂", "贴墙举手", "翘腿搭脚",
    "蒙眼平躺", "戴耳机失聪", "丝巾轻系腕", "背手端坐", "丝带并踝", "侧卧紧抱枕",
  ];

  const POSTURE_PROFILES = {
    // --- 足部专攻类 ---
    "足枷":         { parts: ["脚心", "脚趾缝"], feet: true, footFocus: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "丝带并踝":     { parts: ["脚心", "脚趾缝"], feet: true, footFocus: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "翘腿搭脚":     { parts: ["脚心", "脚趾缝"], feet: true, footFocus: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "俯卧跷脚":     { parts: ["脚心", "脚趾缝", "膝盖窝"], feet: true, footFocus: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
    "仰卧倒挂":     { parts: ["脚心", "脚趾缝", "膝盖窝"], feet: true, footFocus: true, upright: false, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },

    // --- 多部位综合类 ---
    "趴着":         { parts: ["脚心", "脚趾缝", "腰侧", "膝盖窝", "脖子和耳后"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
    "跪坐":         { parts: ["腋窝", "脚心", "肚子", "腰侧", "脖子和耳后", "脚趾缝"], feet: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "平躺":         { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "驷马束缚":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "大字束缚":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "刑椅":         { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "抱头仰躺":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "坐姿悬脚":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "跪趴猫式":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "脖子和耳后", "脚趾缝"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
    "抱膝团球":     { parts: ["脚心", "脚趾缝", "腰侧", "脖子和耳后"], feet: true, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
    "双膝夹枕":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "脖子和耳后", "脚趾缝"], feet: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "蒙眼平躺":     { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: true, eyesFree: false, earsFree: true, faceUp: true },
    "戴耳机失聪":   { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: true, eyesFree: true, earsFree: false, faceUp: true },
    "丝巾轻系腕":   { parts: ["腋窝", "脚心", "肚子", "腰侧", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "侧卧紧抱枕":   { parts: ["脚心", "脚趾缝", "腰侧", "膝盖窝", "脖子和耳后"], feet: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },

    // --- 站姿 / 坐地无露脚类 ---
    "站立双手吊起": { parts: ["腋窝", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "靠墙半蹲":     { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
    "盘腿合十":     { parts: ["腋窝", "肚子", "腰侧", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "反坐椅背":     { parts: ["腋窝", "腰侧", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
    "贴墙举手":     { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
    "背手端坐":     { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
  };

  const TOOL_PARTS = {
    "手指":       BODY_PARTS.slice(),
    "羽毛":       BODY_PARTS.slice(),
    "毛刷":       BODY_PARTS.slice(),
    "气垫梳":     ["脚心"],
    "撸猫手套":   ["脚心"],
    "电动牙刷":   ["脚心", "脚趾缝", "腋窝", "腰侧", "膝盖窝"],
    "脚心按摩仪": ["脚心"],
    "打脚心":     ["脚心"],
  };

  const DEFAULT_INTERROGATIONS = (window.LaPlume && window.LaPlume.ProfileStore && window.LaPlume.ProfileStore.DEFAULT_INTERROGATIONS) || [
    "如实说出自己的小名或最羞耻的外号，并让对方连叫3遍！",
    "交出手机，让对方随意翻看相册1分钟（或自选3张照片展示并讲解）！",
    "看着对方的眼睛，大声叫3声「主人」！",
    "用最嗲的声音撒娇说：「我最怕痒了，求你轻一点嘛~」并配合可怜表情！",
    "坦白一件从没告诉过对方的小秘密！",
    "说出自己身上最怕痒的部位，并主动送上来让对方免费试挠10秒！",
    "看着对方眼睛，认真说出对方最近让你最心动的3个瞬间（不许敷衍）！",
    "主动亲吻对方指定的一个部位3秒钟，并附赠一句走心情话！",
    "说出第一次见到对方时，心里最真实的第一印象（连吐槽也要说）！",
    "现场给对方起一个肉麻专属昵称，本层剩余回合开口前都必须这样叫！",
    "模仿对方平时生气或撒娇时的经典表情和语气，认真演满10秒！",
    "打开手机最近搜索记录或购物记录，念出最新3条并一本正经解释原因！",
    "用极其深情的诗歌朗诵腔，大声念出你们聊天记录往前翻20条的任意一句话！",
    "现场做一个最丑鬼脸自拍，让对方收藏保存（或设为临时壁纸到本局结束）！",
    "面不改色对着对方深情念完一条土味情话，笑场重来！",
    "让对方用口红、水彩笔或小贴纸，在你手背或脚背上留一个专属印记直到本局结束！",
    "用播音腔录一段10秒语音「我是全宇宙最怕痒的小笨蛋，甘愿认罚」发给对方珍藏！",
    "单脚原地转2圈后，摆出一个自认最帅/最美的杂志封面Pose定格5秒给对方拍照！",
    "坦白一件你悄悄做过、但一直装作若无其事的小坏事（比如偷吃对方零食）！",
    "说出你最害怕工具库里的哪一样器具 + 身上最不能碰的「绝对禁区」，并说明原因！",
    "承认一次你嘴硬说「我才不怕痒」，其实心里慌得要命的瞬间！",
    "说出对方一个让你又无奈、又觉得特别可爱的小习惯！",
    "主动把双脚（或最怕痒部位）乖乖递到对方手边，闭眼任由对方任选一件工具轻试15秒！",
    "接下来2个回合里，每句话结尾必须加上「喵~」，忘说一次免费加挠15秒！",
  ];

  const DEFAULT_ULTIMATE =
    "认输者将被【彻底拘束】（绑好手脚，完全不能反抗），协助者可以使用工具库里的所有工具，挠任何部位、任意时长，直到TA满意为止。求饶无效，认输无效，这一次没有暂停键。";

  const SVG_ICONS = {
    start: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><polygon points="12 6.5 14 12 12 17.5 10 12 12 6.5" fill="currentColor" fill-opacity=".28"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>`,
    punish: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 3.8C15.5 4.2 10.6 7.8 8.3 13.5L5.2 20.5"/><path d="M18.6 9.2c-2.6 1.4-5.2 2.2-8.2 2.2"/><path d="M15.4 13.8c-2 .8-4 1.1-6.2 1"/><path d="M19.8 4.2c-.4 4.8-3.8 10.5-10.2 12.1L7.3 17.5"/></svg>`,
    challenge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5L19.5 4.5 19.5 9.5 9.5 19.5 4.5 19.5 4.5 14.5z" fill="currentColor" fill-opacity=".14"/><path d="M4.5 4.5l15 15"/><path d="M14.5 14.5l5 5"/><path d="M5 14l5 5"/></svg>`,
    interrogate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8.5" y1="21" x2="15.5" y2="21"/></svg>`,
    minigame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 21 12 12 21 3 12 12 3" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="8.5" cy="12" r="1" fill="currentColor"/><circle cx="15.5" cy="12" r="1" fill="currentColor"/></svg>`,
    sock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3h6v8.2c0 1.4-.6 2.7-1.6 3.6l-3.8 3.3a3.2 3.2 0 0 1-4.5-.3 3.2 3.2 0 0 1 .4-4.5L10 10.5V3z" fill="currentColor" fill-opacity=".16"/><line x1="10" y1="6.5" x2="16" y2="6.5"/></svg>`,
    massager: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".35"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M4.6 4.6a10.5 10.5 0 0 0 0 14.8"/><path d="M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/></svg>`,
    gamble: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="5.2" stroke-dasharray="2.5 2"/><path d="M12 8.5l1.2 2.3 2.5.4-1.8 1.8.4 2.5L12 14.3l-2.3 1.2.4-2.5-1.8-1.8 2.5-.4z" fill="currentColor" fill-opacity=".4"/></svg>`,
    mystery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2.5" fill="currentColor" fill-opacity=".14"/><path d="M12 7.5l1.3 3.2 3.2 1.3-3.2 1.3L12 16.5l-1.3-3.2-3.2-1.3 3.2-1.3z" fill="currentColor" fill-opacity=".5"/></svg>`,
    curse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12"/><path d="M7 3v3.5c0 2.5 5 4.2 5 5.5s-5 3-5 5.5V21M17 3v3.5c0 2.5-5 4.2-5 5.5s5 3 5 5.5V21" fill="currentColor" fill-opacity=".14"/></svg>`,
    reward: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 19.5 8.5 16.5 20.5 7.5 20.5 4.5 8.5" fill="currentColor" fill-opacity=".18"/><path d="M4.5 8.5h15"/><path d="M12 3l-2.5 5.5L12 20.5l2.5-12L12 3z"/></svg>`,
    reverse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 8 0 0 1 13.7-5.3L20 7"/><polyline points="20 3 20 7 16 7"/><path d="M20 14a8 8 0 0 1-13.7 5.3L4 17"/><polyline points="4 21 4 17 8 17"/></svg>`,
    portal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" stroke-dasharray="3 2.5"/><path d="M12 5a7 7 0 0 1 5.5 11.3"/><path d="M12 19a7 7 0 0 1-5.5-11.3"/><circle cx="12" cy="12" r="2.6" fill="currentColor" fill-opacity=".4"/></svg>`,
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
    <defs>
      <linearGradient id="ptrG" x1="12" y1="0" x2="12" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fff4d2"/>
        <stop offset="55%" stop-color="#d4af6a"/>
        <stop offset="100%" stop-color="#866122"/>
      </linearGradient>
    </defs>
    <path d="M12 29L3 7.5C2.5 4.2 5.2 1 12 1C18.8 1 21.5 4.2 21 7.5L12 29Z" fill="url(#ptrG)" stroke="#fff7e2" stroke-width="1.1"/>
    <circle cx="12" cy="8.5" r="2.6" fill="#18121f" stroke="#f5dfa6" stroke-width="1"/>
  </svg>`;

  const TOOL_WEIGHTS = [
    { 1: 5, 2: 2, 3: 1 },
    { 1: 3, 2: 3, 3: 2 },
    { 1: 1, 2: 3, 3: 5 },
  ];

  const DURATION_WHEELS = [
    [ { v: 1, w: 3 }, { v: 2, w: 3 }, { v: 3, w: 2 }, { v: 4, w: 1 }, { v: 5, w: 1 } ],
    [ { v: 3, w: 3 }, { v: 5, w: 3 }, { v: 8, w: 2 }, { v: 10, w: 2 }, { v: 12, w: 1 } ],
    [ { v: 5, w: 2 }, { v: 8, w: 3 }, { v: 10, w: 3 }, { v: 15, w: 2 }, { v: 20, w: 2 }, { v: 25, w: 1 }, { v: 30, w: 1 } ],
  ];

  const WHEEL_ENAMEL = [
    ["#59182e", "#350d1b"],
    ["#153d31", "#0b221b"],
    ["#1a3154", "#0e1b30"],
    ["#3b1e52", "#211030"],
    ["#543819", "#2e1e0c"],
    ["#133f43", "#092326"],
    ["#4a1d39", "#280e1f"],
    ["#293b26", "#152114"],
  ];

  const CHRONO_CIRC = 2 * Math.PI * 82;

  let _lastPosture = "";
  let _surrenderHandled = false;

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
      victim: "宝贝",
      master: "主人",
      tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
      postures: DEFAULT_POSTURES.slice(),
      interrogations: DEFAULT_INTERROGATIONS.slice(),
      blockedParts: [],
      weakParts: [],
      massager: true,
      spank: false,
      soundEnabled: true,
      ultimate: DEFAULT_ULTIMATE,
      recentGames: [],
    };
  }

  /* ---------------- 自动挂载 #modal-overlay / #modal / #confetti-canvas ---------------- */
  function ensureOverlayDOM() {
    if (typeof document === "undefined" || !document.body) {
      return { overlay: null, modalEl: null, confettiCanvas: null };
    }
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

  if (typeof document !== "undefined") {
    if (document.body) {
      ensureOverlayDOM();
    } else {
      document.addEventListener("DOMContentLoaded", ensureOverlayDOM);
    }
  }

  /* ---------------- 氛围鎏金微尘背景 ---------------- */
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

    const count = w < 640 ? 22 : 38;
    const motes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.7 + Math.random() * 1.9,
      vy: 0.12 + Math.random() * 0.28,
      vx: (Math.random() - 0.5) * 0.16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.014,
    }));

    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.phase += m.speed;
        if (!reduced) {
          m.y -= m.vy;
          m.x += m.vx + Math.sin(m.phase) * 0.14;
          if (m.y < -12) { m.y = h + 12; m.x = Math.random() * w; }
          if (m.x < -12) m.x = w + 12;
          if (m.x > w + 12) m.x = -12;
        }
        const alpha = 0.14 + 0.34 * (0.5 + 0.5 * Math.sin(m.phase));
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.2);
        g.addColorStop(0, `rgba(246, 224, 166, ${alpha})`);
        g.addColorStop(0.5, `rgba(212, 175, 106, ${alpha * 0.4})`);
        g.addColorStop(1, "rgba(212, 175, 106, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduced) requestAnimationFrame(draw);
    }
    draw();
  }

  /* ---------------- 人体工学与禁区自动过滤 ---------------- */
  function getRawPostureProfile(name) {
    if (POSTURE_PROFILES[name]) {
      return {
        ...POSTURE_PROFILES[name],
        parts: POSTURE_PROFILES[name].parts.slice(),
      };
    }
    const s = String(name || "");
    const footLock = /足枷|并踝|翘脚|跷脚|搭脚|脚枷/.test(s);
    const standing = /站|蹲|立|贴墙|马步|盘腿|端坐|反坐/.test(s);
    const wallBack = /贴墙|靠墙/.test(s);
    const prone = /趴|俯卧/.test(s);
    const supine = /躺|仰卧|侧卧/.test(s);
    const blind = /蒙眼|眼罩|闭眼/.test(s);
    const deaf = /耳机|耳塞|失聪/.test(s);
    const handsBound = /吊|绑|束|捆|腕|刑椅|抱头|背手|合十|抱膝|抱枕|举手|猫式/.test(s) && !/足枷|并踝/.test(s);

    if (footLock) {
      return {
        parts: ["脚心", "脚趾缝"],
        feet: true, footFocus: true, upright: !prone && !supine,
        handsFree: !handsBound, eyesFree: !blind, earsFree: !deaf, faceUp: !prone,
      };
    }

    let parts = BODY_PARTS.slice();
    if (standing) parts = parts.filter((p) => p !== "脚心" && p !== "脚趾缝" && p !== "全身游走");
    if (wallBack) parts = parts.filter((p) => p !== "膝盖窝");
    if (prone) parts = parts.filter((p) => p !== "肚子" && p !== "腋窝" && p !== "大腿根" && p !== "全身游走");
    if (supine) parts = parts.filter((p) => p !== "膝盖窝");
    if (!parts.length) parts = ["腰侧", "脖子和耳后", "腋窝"];

    return {
      parts,
      feet: !standing,
      footFocus: false,
      upright: !prone && !supine,
      handsFree: !handsBound,
      eyesFree: !blind,
      earsFree: !deaf,
      faceUp: !prone,
    };
  }

  function getPostureProfile(name) {
    const base = getRawPostureProfile(name);
    const shared = loadProfile();
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];

    if (!blocked.length) return base;

    let parts = base.parts.filter((p) => !blocked.includes(p));
    if (!parts.length) {
      const anyUnblocked = BODY_PARTS.filter((p) => !blocked.includes(p));
      parts = anyUnblocked.length ? anyUnblocked : base.parts.slice();
    }
    const feet = parts.includes("脚心") || parts.includes("脚趾缝");
    const footFocus = Boolean(base.footFocus && feet);

    return {
      ...base,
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
    if (/梳|撸猫|猫爪|搓|刮|滚轮|指压板|脚心|足底|脚底/.test(s)) return ["脚心"];
    if (/牙刷|震动|按摩/.test(s)) return ["脚心", "脚趾缝", "腋窝", "腰侧", "膝盖窝"];
    return BODY_PARTS.slice();
  }

  function filterCompatiblePostures(reqs = {}) {
    const shared = loadProfile();
    const postures = Array.isArray(reqs.postures) && reqs.postures.length
      ? reqs.postures
      : shared.postures;
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];

    const checkReqs = (p, avoidFullyBlocked) => {
      const raw = getRawPostureProfile(p);
      if (avoidFullyBlocked && blocked.length && raw.parts.every((pt) => blocked.includes(pt))) {
        return false;
      }
      const prof = getPostureProfile(p);
      if (reqs.requireFeet && !prof.feet) return false;
      if (reqs.requireUpright && !prof.upright) return false;
      if (reqs.requireHandsFree && !prof.handsFree) return false;
      if (reqs.requireEyesFree && !prof.eyesFree) return false;
      if (reqs.requireEarsFree && !prof.earsFree) return false;
      if (reqs.requireFaceUp && !prof.faceUp) return false;
      if (reqs.fixedPart && !prof.parts.includes(reqs.fixedPart)) return false;
      return true;
    };

    let pool = postures.filter((p) => checkReqs(p, true));
    if (!pool.length) pool = postures.filter((p) => checkReqs(p, false));
    return pool.length ? pool : postures.slice();
  }

  function pickInterrogation() {
    const shared = loadProfile();
    const pool = Array.isArray(shared.interrogations) && shared.interrogations.length
      ? shared.interrogations
      : DEFAULT_INTERROGATIONS;
    return pick(pool);
  }

  /* ---------------- 典藏弹窗辅助 ---------------- */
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

  function showAutoModal(html, ms = 1800) {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl) {
        setTimeout(resolve, ms);
        return;
      }
      modalEl.classList.remove("wide", "dex-modal");
      modalEl.innerHTML = html;
      overlay.classList.add("active");
      setTimeout(() => {
        closeModal();
        resolve();
      }, ms);
    });
  }

  function showModal(html, buttons = [{ text: "确定", value: 1 }]) {
    return new Promise((resolve) => {
      const { overlay, modalEl } = ensureOverlayDOM();
      if (!overlay || !modalEl) {
        resolve(buttons[0]?.value);
        return;
      }
      modalEl.classList.remove("wide", "dex-modal");
      modalEl.innerHTML = html;
      const wrap = document.createElement("div");
      wrap.className = "modal-buttons";
      buttons.forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn " + (b.cls || "btn-gold");
        btn.innerHTML = b.text;
        btn.onclick = () => {
          fx().tick();
          closeModal();
          resolve(b.value);
        };
        wrap.appendChild(btn);
      });
      modalEl.appendChild(wrap);
      overlay.classList.add("active");
    });
  }

  /* ---------------- 蒙特卡洛高定轮盘 ---------------- */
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

  function drawWheel(ctx, size, items, rotation, highlight = -1) {
    const cx = size / 2;
    const cy = size / 2;
    const bezelW = Math.max(6, size * 0.04);
    const outerR = size / 2 - 2;
    const r = outerR - bezelW;
    const seg = (Math.PI * 2) / items.length;
    const hubR = Math.max(12, size * 0.092);

    ctx.clearRect(0, 0, size, size);

    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, "#f5dfa6");
    rimGrad.addColorStop(0.35, "#b98f44");
    rimGrad.addColorStop(0.7, "#6e4f1e");
    rimGrad.addColorStop(1, "#e8c882");
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    for (let i = 0; i < items.length; i++) {
      const a0 = rotation + i * seg - Math.PI / 2;
      const a1 = a0 + seg;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();

      if (highlight >= 0 && i !== highlight) {
        ctx.fillStyle = "#16131f";
      } else if (highlight === i) {
        const wg = ctx.createRadialGradient(cx, cy, hubR * 0.6, cx, cy, r);
        wg.addColorStop(0, "#fae5a8");
        wg.addColorStop(0.6, "#c99b49");
        wg.addColorStop(1, "#8c6120");
        ctx.fillStyle = wg;
      } else {
        const [c1, c2] = WHEEL_ENAMEL[i % WHEEL_ENAMEL.length];
        const sg = ctx.createRadialGradient(cx, cy, hubR, cx, cy, r);
        sg.addColorStop(0, c1);
        sg.addColorStop(1, c2);
        ctx.fillStyle = sg;
      }
      ctx.fill();

      ctx.strokeStyle = highlight === i ? "rgba(255, 246, 214, 0.9)" : "rgba(212, 175, 106, 0.36)";
      ctx.lineWidth = highlight === i ? 1.8 : 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + seg / 2);
      ctx.textAlign = "right";
      const textInset = size < 175 ? 6 : 9;
      const maxW = r - hubR - textInset - 4;
      let fontSize = size < 150 ? 10 : size < 180 ? 10.8 : size < 215 ? 12 : 13.2;
      const rawLabel = String(items[i].label || "");
      ctx.font = `600 ${fontSize}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;
      while (fontSize > 8.2 && ctx.measureText(rawLabel).width > maxW) {
        fontSize -= 0.5;
        ctx.font = `600 ${fontSize}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;
      }
      ctx.fillStyle = highlight === i
        ? "#191106"
        : highlight >= 0
          ? "rgba(245, 238, 226, 0.25)"
          : "#f6efe2";
      const label = truncateLabel(ctx, rawLabel, maxW);
      ctx.fillText(label, r - textInset, fontSize * 0.36);
      ctx.restore();
    }

    const studs = 24;
    const studR = outerR - bezelW * 0.5;
    for (let k = 0; k < studs; k++) {
      const ang = rotation + (k * Math.PI * 2) / studs;
      const sx = cx + Math.cos(ang) * studR;
      const sy = cy + Math.sin(ang) * studR;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.2, size * 0.0085), 0, Math.PI * 2);
      ctx.fillStyle = "#fff4d2";
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(245, 222, 168, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const hubGrad = ctx.createRadialGradient(cx - hubR * 0.3, cy - hubR * 0.3, 1, cx, cy, hubR);
    hubGrad.addColorStop(0, "#2f253c");
    hubGrad.addColorStop(1, "#0d0a14");
    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = "#e6c57f";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const d = hubR * 0.36;
    ctx.beginPath();
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx + d, cy);
    ctx.lineTo(cx, cy + d);
    ctx.lineTo(cx - d, cy);
    ctx.closePath();
    ctx.fillStyle = "#f2d896";
    ctx.fill();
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

      const eyebrow = isQuad
        ? "QUADRUPLE ROULETTE · 智能适配"
        : count === 3
          ? "TRIPLE ROULETTE · 智能适配"
          : "DESTINY ROULETTE · 智能适配";

      let html = `<div class="wheel-modal-eyebrow">${eyebrow}</div><h2>${esc(title)}</h2>`;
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
      html += `</div><p class="modal-sub" id="wheel-status">${count} 座轮盘同步转动…</p>`;
      html += `<div id="wheel-adapt-wrap"></div>`;
      modalEl.innerHTML = html;
      overlay.classList.add("active");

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
          duration: 1950 + i * 440 + rand(200),
          done: false,
          lastSeg: -1,
        };
      });

      wheels.forEach((w) => drawWheel(w.ctx, w.size, w.items, 0));
      const start = performance.now();

      function frame(now) {
        let allDone = true;
        wheels.forEach((w, i) => {
          const t = Math.min(1, (now - start) / w.duration);
          const eased = 1 - Math.pow(1 - t, 3.2);
          const rot = w.finalRot * eased;
          if (t < 1) {
            allDone = false;
            drawWheel(w.ctx, w.size, w.items, rot);
            const pointerSeg = Math.floor((((-rot) % (Math.PI * 2)) + Math.PI * 2) / w.seg) % w.items.length;
            if (pointerSeg !== w.lastSeg) {
              if (i === 0 || (wheels[0].done && i === 1)) fx().wheelTick();
              kickPointer(w.ptr);
              w.lastSeg = pointerSeg;
            }
          } else if (!w.done) {
            w.done = true;
            drawWheel(w.ctx, w.size, w.items, w.finalRot, w.chosen);
            fx().ding();
            if (w.resEl) {
              w.resEl.innerHTML = `<span class="mini-banner">${esc(w.items[w.chosen].label)}</span>`;
            }
          }
        });
        if (!allDone) {
          requestAnimationFrame(frame);
        } else {
          const statusEl = modalEl.querySelector("#wheel-status");
          if (statusEl) statusEl.textContent = "命运已裁决";
          const adaptEl = modalEl.querySelector("#wheel-adapt-wrap");
          if (adaptEl && adaptNoteText) {
            adaptEl.innerHTML = `<div class="adapt-note">${esc(adaptNoteText)}</div>`;
          }
          setTimeout(() => {
            closeModal();
            resolve(wheels.map((w) => w.items[w.chosen]));
          }, 1450);
        }
      }
      setTimeout(() => requestAnimationFrame(frame), 300);
    });
  }

  /* ---------------- 三元联合防冲突抽签引擎 ---------------- */
  function buildToolItems(shared, tier, minCruelty, prof, { fixedPart = "", noSpecialFootTool = false, noElectric = false } = {}) {
    const all = (Array.isArray(shared.tools) && shared.tools.length ? shared.tools : DEFAULT_TOOLS).map((t) => ({ ...t }));
    if (shared.massager && prof.feet && !noSpecialFootTool) all.push({ ...MASSAGER_TOOL });
    if (shared.spank && prof.feet && !noSpecialFootTool) all.push({ ...SPANK_TOOL });

    const candidateParts = fixedPart ? [fixedPart] : prof.parts;

    let compatible = all.filter((t) => {
      if ((t.spank || t.massager) && !prof.feet) return false;
      if (noElectric && /电动|震动/.test(t.name)) return false;
      const allowed = getToolAllowedParts(t);
      return candidateParts.some((p) => allowed.includes(p));
    });
    if (!compatible.length) compatible = all.slice();

    let pool = compatible.filter((t) => (t.cruelty || 1) >= minCruelty);
    if (!pool.length) pool = compatible;

    const tw = TOOL_WEIGHTS[tier] || TOOL_WEIGHTS[0];
    return pool.map((t) => ({
      label: t.name,
      value: t,
      weight: (tw[t.cruelty] || 1) * (NAME_BIAS[t.name] || 1),
    }));
  }

  function scaleMinutes(v, mult) {
    const raw = Math.min(30, v * mult);
    if (raw >= 3) return Math.round(raw);
    return Math.max(0.5, Math.round(raw * 2) / 2);
  }

  function buildDurationItems(tier, mult = 1) {
    const table = DURATION_WHEELS[tier] || DURATION_WHEELS[0];
    const merged = new Map();
    table.forEach((d) => {
      const v = scaleMinutes(d.v, mult);
      merged.set(v, (merged.get(v) || 0) + d.w);
    });
    return [...merged.keys()]
      .sort((a, b) => a - b)
      .map((v) => ({ label: fmtMin(v), value: v, weight: merged.get(v) }));
  }

  async function drawCombo(tier = 0, opts = {}) {
    const safeTier = Math.max(0, Math.min(2, Math.floor(Number(tier) || 0)));
    const {
      minCruelty = 1,
      durMult = 1,
      withPosture = true,
      reqs = {},
      title = "",
      silent = false,
    } = opts || {};

    const shared = loadProfile();
    const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];
    const weak = Array.isArray(shared.weakParts) ? shared.weakParts : [];

    let fixedPart = opts && opts.fixedPart ? String(opts.fixedPart) : (reqs.fixedPart || "");
    if (fixedPart && blocked.includes(fixedPart) && !(opts && opts.allowBlocked)) {
      fixedPart = "";
    }

    const lockedPosture = String((opts && (opts.fixedPosture || opts.fixedPostureIfLocked)) || "").trim();
    let chosenPosture = "";
    let postureDefs = null;
    let profile = { parts: BODY_PARTS.filter((p) => !blocked.includes(p)), feet: true, footFocus: false };
    if (!profile.parts.length) profile.parts = BODY_PARTS.slice();
    profile.feet = profile.parts.includes("脚心") || profile.parts.includes("脚趾缝");

    const adaptHints = [];

    if (lockedPosture) {
      chosenPosture = lockedPosture;
      profile = getPostureProfile(chosenPosture);
      adaptHints.push(`定姿锁定：${chosenPosture}`);
    } else if (withPosture && shared.postures.length) {
      const eligible = filterCompatiblePostures({ ...reqs, fixedPart });
      const nonRepeat = eligible.length > 1 ? eligible.filter((p) => p !== _lastPosture) : eligible;
      chosenPosture = pick(nonRepeat);
      profile = getPostureProfile(chosenPosture);

      const postureItems = eligible.map((p) => ({ label: p, value: p, weight: 1 }));
      postureDefs = {
        name: "姿势",
        items: postureItems,
        preChosenIndex: Math.max(0, eligible.indexOf(chosenPosture)),
      };
    }

    const tools = buildToolItems(shared, safeTier, minCruelty, profile, {
      fixedPart,
      noSpecialFootTool: !!reqs.noSpecialFootTool,
      noElectric: !!reqs.noElectric,
    });
    const chosenToolIdx = weightedPick(tools, (it) => it.weight || 1);
    const chosenTool = tools[chosenToolIdx].value;

    const toolAllowed = getToolAllowedParts(chosenTool);
    const validPartsForTool = profile.parts.filter((p) => toolAllowed.includes(p));

    let finalPart = "";
    if (fixedPart) {
      finalPart = fixedPart;
    } else if (chosenTool.spank || chosenTool.massager) {
      finalPart = "脚心";
    } else {
      const partPool = validPartsForTool.length ? validPartsForTool : profile.parts;
      const pickedIdx = weightedPick(partPool, (p) => (weak.includes(p) ? 1.55 : 1));
      finalPart = partPool[pickedIdx] || partPool[0] || "腰侧";
    }

    if (blocked.length) {
      adaptHints.push(`已避开禁区 ${blocked.length} 处`);
    }
    if (chosenPosture && !lockedPosture) {
      if (profile.footFocus) adaptHints.push(`${chosenPosture}专攻足部`);
      else if (!profile.feet) adaptHints.push("已屏蔽足部及足部器具");
    }
    if (!fixedPart && !chosenTool.spank && !chosenTool.massager && toolAllowed.length < BODY_PARTS.length) {
      adaptHints.push(`${chosenTool.name}匹配敏感区（${finalPart}）`);
    }

    const durs = buildDurationItems(safeTier, durMult);
    const chosenDurIdx = weightedPick(durs, (it) => it.weight || 1);

    if (silent || (opts && opts.instant)) {
      if (chosenPosture) _lastPosture = chosenPosture;
      const minutes = durs[chosenDurIdx].value;
      const spank = !!chosenTool.spank;
      const massager = !!chosenTool.massager;
      return {
        posture: chosenPosture,
        tool: chosenTool,
        part: (spank || massager) ? "脚心" : finalPart,
        minutes,
        spank,
        massager,
        hits: Math.max(2, Math.round(minutes * SPANK_HITS_PER_MIN)),
      };
    }

    const defs = [];
    let idxPosture = -1, idxTool = -1, idxDur = -1;

    if (postureDefs) {
      idxPosture = defs.length;
      defs.push(postureDefs);
    }
    if (!fixedPart) {
      const displayParts = profile.parts.includes(finalPart) ? profile.parts : [finalPart, ...profile.parts];
      defs.push({
        name: "部位",
        items: displayParts.map((p) => ({ label: p, value: p, weight: 1 })),
        preChosenIndex: Math.max(0, displayParts.indexOf(finalPart)),
      });
    }
    idxTool = defs.length;
    defs.push({ name: "器具", items: tools, preChosenIndex: chosenToolIdx });
    idxDur = defs.length;
    defs.push({ name: "时长", items: durs, preChosenIndex: chosenDurIdx });

    const adaptText = adaptHints.length ? `智能防冲突：${adaptHints.join(" · ")}` : "";
    const wheelTitle = title || (defs.length === 4 ? "命运四连抽" : "命运三连抽");

    const res = await spinWheelsMulti(wheelTitle, defs, adaptText);

    const posture = idxPosture >= 0 ? res[idxPosture].value : chosenPosture;
    const tool = res[idxTool].value;
    const minutes = res[idxDur].value;
    const spank = !!tool.spank;
    const massager = !!tool.massager;
    const part = (spank || massager) ? "脚心" : finalPart;

    if (posture) _lastPosture = posture;

    return {
      posture,
      tool,
      part,
      minutes,
      spank,
      massager,
      hits: Math.max(2, Math.round(minutes * SPANK_HITS_PER_MIN)),
    };
  }

  function drawSummary(draw) {
    if (!draw) return "";
    const pos = draw.posture ? `【${draw.posture}】` : "";
    if (draw.spank) return `${pos}打脚心 ${draw.hits} 下`;
    if (draw.massager) return `${pos}脚心固定按摩仪 ${fmtMin(draw.minutes)}`;
    return `${pos}${draw.tool.name} 挠 ${draw.part} ${fmtMin(draw.minutes)}`;
  }

  function verdictText(draw) {
    if (draw.spank) {
      return `受 <b>打脚心 ${draw.hits} 下</b>！<br>` +
        `<span style="font-size:12.5px;color:var(--ivory-dim)">（时长轮盘 ${fmtMin(draw.minutes)} × 2，已自动锁定脚心部位）</span>`;
    }
    if (draw.massager) {
      return `<b>将按摩仪固定在脚心</b>开启震动，<br>持续忍耐 <b>${fmtMin(draw.minutes)}</b>！<br>` +
        `<span style="font-size:12.5px;color:var(--ivory-dim)">（脚心按摩仪惩罚已自动锁定脚心部位）</span>`;
    }
    const cLabel = CRUELTY_NAME[draw.tool.cruelty] || "特制";
    return `以 <b>${esc(draw.tool.name)}</b>（${cLabel}）挠 <b>${esc(draw.part)}</b><br>共计 <b>${fmtMin(draw.minutes)}</b>！`;
  }

  /* ---------------- 精密圆环计时器 & 计数器 ---------------- */
  function chronoSvgMarkup(id) {
    return (
      `<div class="chrono-wrap">` +
      `<svg class="chrono-svg" viewBox="0 0 184 184" aria-hidden="true">` +
      `<defs><linearGradient id="chronoGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">` +
      `<stop offset="0%" stop-color="#faf0d7"/><stop offset="50%" stop-color="#d4af6a"/><stop offset="100%" stop-color="#a67c32"/>` +
      `</linearGradient></defs>` +
      `<circle class="chrono-track" cx="92" cy="92" r="82"/>` +
      `<circle class="chrono-ticks" cx="92" cy="92" r="71"/>` +
      `<circle class="chrono-arc" id="${id}-arc" cx="92" cy="92" r="82" stroke-dasharray="${CHRONO_CIRC.toFixed(2)}" stroke-dashoffset="0"/>` +
      `</svg>` +
      `<div class="timer-display" id="${id}-display"></div>` +
      `</div>`
    );
  }

  function runTimer({
    title = "行刑计时",
    desc = "",
    minutes = 1,
    seconds = null,
    failAddsMinutes = 1,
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
      const addSeconds = Math.max(0, Math.round((Number(failAddsMinutes) || 0) * 60));
      let remaining = initialSeconds;
      let total = initialSeconds;
      let paused = false;
      let failCount = 0;
      let interval = null;
      let display, bar, arc, status;

      function render() {
        const m = Math.floor(remaining / 60);
        const s = remaining % 60;
        if (display) {
          display.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
          const urgent = remaining <= Math.min(10, Math.max(3, Math.floor(initialSeconds * 0.4))) && !paused;
          display.classList.toggle("warning", urgent);
          if (arc) arc.classList.toggle("urgent", urgent);
        }
        const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
        if (bar) bar.style.width = ratio * 100 + "%";
        if (arc) arc.style.strokeDashoffset = (CHRONO_CIRC * (1 - ratio)).toFixed(2);
      }

      function stop(result) {
        clearInterval(interval);
        closeModal();
        resolve({ result, failCount });
      }

      function startTicking() {
        clearInterval(interval);
        interval = setInterval(() => {
          if (paused) return;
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
          `<p class="timer-status" id="timer-status">${paused ? "休整中… 准备好后点击「继续」" : "计时进行中… 保持姿态坚持住"}</p>` +
          `<div class="modal-buttons" id="timer-buttons"></div>`;
        overlay.classList.add("active");

        display = modalEl.querySelector("#timer-display");
        bar = modalEl.querySelector("#timer-bar");
        arc = modalEl.querySelector("#timer-arc");
        status = modalEl.querySelector("#timer-status");
        const btns = modalEl.querySelector("#timer-buttons");

        if (addSeconds > 0) {
          const failLabel = fmtMin(addSeconds / 60);
          const failBtn = document.createElement("button");
          failBtn.type = "button";
          failBtn.className = "btn btn-warn";
          const normalText = `撑不住了（+${failLabel}并休整）`;
          failBtn.textContent = paused ? "休整完毕，继续" : normalText;
          failBtn.onclick = () => {
            if (paused) {
              paused = false;
              failBtn.textContent = normalText;
              status.textContent = "继续行刑！保持姿态坚持住";
              fx().tick();
            } else {
              failCount++;
              remaining += addSeconds;
              total += addSeconds;
              paused = true;
              failBtn.textContent = "休整完毕，继续";
              status.textContent = `已加时 ${failLabel}；稍作喘息，准备好后点击「继续」`;
              fx().fail();
              render();
            }
          };
          btns.appendChild(failBtn);
        }

        if (canEarlyFinish) {
          const earlyBtn = document.createElement("button");
          earlyBtn.type = "button";
          earlyBtn.className = "btn btn-success";
          earlyBtn.textContent = "提前完成";
          earlyBtn.onclick = () => {
            fx().ding();
            stop("early");
          };
          btns.appendChild(earlyBtn);
        }

        const giveUpBtn = document.createElement("button");
        giveUpBtn.type = "button";
        giveUpBtn.className = "btn btn-danger";
        giveUpBtn.textContent = "认输";
        giveUpBtn.onclick = async () => {
          clearInterval(interval);
          const sure = await showModal(
            cardHTML({
              icon: "warn",
              title: "确定认输？",
              desc: "认输将直接触发保密的终极惩罚，没有回头路。",
              sub: "终极惩罚内容严格保密，确认认输后方可揭晓…",
            }),
            [
              { text: "再坚持一下", cls: "btn-success", value: false },
              { text: "我选择认输", cls: "btn-danger", value: true },
            ]
          );
          if (sure) {
            resolve({ result: "surrender", failCount });
            return;
          }
          buildUI();
          render();
          startTicking();
        };
        btns.appendChild(giveUpBtn);

        const mini = document.createElement("div");
        mini.className = "timer-mini-row";
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "btn-mini";
        skipBtn.textContent = "跳过读秒";
        skipBtn.onclick = () => {
          fx().ding();
          stop("done");
        };
        mini.appendChild(skipBtn);

        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "btn-mini";
        resetBtn.textContent = "重新计时";
        resetBtn.onclick = () => {
          remaining = initialSeconds;
          total = initialSeconds;
          paused = false;
          fx().tick();
          buildUI();
          render();
          status.textContent = "已重置时长，重新开始计时";
        };
        mini.appendChild(resetBtn);
        modalEl.appendChild(mini);
      }

      buildUI();
      render();
      startTicking();
    });
  }

  function runCounter({ title = "行刑计数", desc = "", count = 6, failAddsCount = SPANK_FAIL_ADD_HITS } = {}) {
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
      let display, bar, arc, status;

      function render(pop = false) {
        if (display) {
          display.textContent = `${hit} / ${target}`;
          display.classList.add("counter-num");
          const near = target - hit <= 3;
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
        closeModal();
        resolve({ result, failCount });
      }

      function buildUI() {
        modalEl.classList.remove("wide", "dex-modal");
        modalEl.innerHTML =
          renderEmblem("spank") +
          `<h2>${title}</h2>` +
          `<p class="modal-desc">${desc}</p>` +
          chronoSvgMarkup("counter") +
          `<div class="timer-bar-wrap"><div class="timer-bar" id="counter-bar" style="width:0%"></div></div>` +
          `<p class="timer-status" id="counter-status">每落一下轻触「记一下」</p>` +
          `<div class="modal-buttons" id="counter-buttons"></div>`;
        overlay.classList.add("active");

        display = modalEl.querySelector("#counter-display");
        bar = modalEl.querySelector("#counter-bar");
        arc = modalEl.querySelector("#counter-arc");
        status = modalEl.querySelector("#counter-status");
        const btns = modalEl.querySelector("#counter-buttons");

        const hitBtn = document.createElement("button");
        hitBtn.type = "button";
        hitBtn.className = "btn btn-gold btn-big";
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

        const failBtn = document.createElement("button");
        failBtn.type = "button";
        failBtn.className = "btn btn-warn";
        failBtn.textContent = `躲闪 / 缩脚（+${failAddsCount} 下）`;
        failBtn.onclick = () => {
          failCount++;
          target += failAddsCount;
          fx().fail();
          status.textContent = `已加罚 ${failAddsCount} 下！请乖乖伸稳脚心。`;
          render(false);
        };
        btns.appendChild(failBtn);

        const giveUpBtn = document.createElement("button");
        giveUpBtn.type = "button";
        giveUpBtn.className = "btn btn-danger";
        giveUpBtn.textContent = "认输";
        giveUpBtn.onclick = async () => {
          const sure = await showModal(
            cardHTML({
              icon: "warn",
              title: "确定认输？",
              desc: "认输将直接触发保密的终极惩罚，没有回头路。",
              sub: "终极惩罚内容严格保密，确认认输后方可揭晓…",
            }),
            [
              { text: "再坚持一下", cls: "btn-success", value: false },
              { text: "我选择认输", cls: "btn-danger", value: true },
            ]
          );
          if (sure) {
            resolve({ result: "surrender", failCount });
            return;
          }
          buildUI();
          render(false);
        };
        btns.appendChild(giveUpBtn);

        const mini = document.createElement("div");
        mini.className = "timer-mini-row";
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "btn-mini";
        skipBtn.textContent = "跳过计数";
        skipBtn.onclick = () => {
          fx().ding();
          finish("done");
        };
        mini.appendChild(skipBtn);

        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "btn-mini";
        resetBtn.textContent = "重新计数";
        resetBtn.onclick = () => {
          hit = 0;
          target = initialTarget;
          fx().tick();
          buildUI();
          render(false);
          status.textContent = "已清零，重新开始计数";
        };
        mini.appendChild(resetBtn);
        modalEl.appendChild(mini);
      }

      buildUI();
      render(false);
    });
  }

  /* ---------------- 完整惩罚行刑仪式 ---------------- */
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
      title = "惩罚裁决",
      prefix = "",
      canEarlyFinish = false,
      rerollCards = 0,
      failAddsMinutes = 2,
    } = opts || {};

    const shared = loadProfile();
    const victim = opts.victim || shared.victim || "宝贝";
    const master = opts.master || shared.master || "主人";
    const lockedPos = fixedPosture || fixedPostureIfLocked || "";

    if (prefix) {
      await showAutoModal(
        cardHTML({
          icon: "punish",
          tag: "惩罚裁决",
          tagCls: "tag-punish",
          title: esc(prefix),
          desc: lockedPos
            ? `${esc(victim)}（定姿：<b>${esc(lockedPos)}</b>）即将抽取部位、器具与时长…`
            : withPosture
              ? `${esc(victim)}：姿势、部位、器具、时长轮盘即将启幕…`
              : `${esc(victim)}：部位、器具、时长轮盘即将启幕…`,
          sub: "系统已开启三元人体工学防冲突与禁区保护。",
        }),
        1400
      );
    }

    let draw = await drawCombo(tier, {
      minCruelty,
      durMult,
      withPosture,
      reqs,
      fixedPart,
      fixedPosture: lockedPos,
      title,
    });

    let availRerolls = Math.max(0, Math.floor(Number(rerollCards) || 0));
    let rerollsUsed = 0;

    while (true) {
      const verdictHtml = cardHTML({
        icon: draw.spank ? "spank" : draw.massager ? "massager" : "punish",
        tag: "最终裁决",
        tagCls: "tag-punish",
        title: esc(prefix || title || "惩罚裁决"),
        desc:
          (draw.posture ? `${esc(victim)} 采用【<b>${esc(draw.posture)}</b>】姿态，<br>` : `${esc(victim)} `) +
          `由 ${esc(master)} 执刑：` +
          verdictText(draw),
        sub: draw.spank
          ? `中途躲脚可加罚 ${SPANK_FAIL_ADD_HITS} 下。`
          : `中途撑不住可喊停休整，但须加时 ${fmtMin(failAddsMinutes)} 后继续。`,
      });

      const buttons = [];
      if (availRerolls > 0) {
        buttons.push({
          text: `使用重抽卡（剩 ${availRerolls} 张）`,
          cls: "btn-warn",
          value: "reroll",
        });
      }
      buttons.push({
        text: draw.spank ? "开始计数行刑" : "开始倒计时行刑",
        cls: "btn-danger",
        value: "go",
      });

      const choice = await showModal(verdictHtml, buttons);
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
        title,
      });
    }

    const posTag = draw.posture ? `【${esc(draw.posture)}】 · ` : "";
    let execRes;
    if (draw.spank) {
      execRes = await runCounter({
        title: "行刑进行中",
        desc: `${posTag}打脚心 × <b>${draw.hits}</b> 下`,
        count: draw.hits,
      });
    } else if (draw.massager) {
      execRes = await runTimer({
        icon: "massager",
        title: "行刑进行中",
        desc: `${posTag}<b>脚心固定按摩仪</b>持续震动`,
        minutes: draw.minutes,
        failAddsMinutes: canEarlyFinish ? 0 : failAddsMinutes,
        canEarlyFinish,
      });
    } else {
      execRes = await runTimer({
        icon: "chrono",
        title: "行刑进行中",
        desc: `${posTag}<b>${esc(draw.tool.name)}</b> × <b>${esc(draw.part)}</b>`,
        minutes: draw.minutes,
        failAddsMinutes: canEarlyFinish ? 0 : failAddsMinutes,
        canEarlyFinish,
      });
    }

    if (execRes.result === "surrender" && opts.autoSurrender !== false) {
      _surrenderHandled = false;
      setTimeout(() => {
        const { overlay } = ensureOverlayDOM();
        if (!_surrenderHandled && (!overlay || !overlay.classList.contains("active"))) {
          showSurrender({ victim, ultimate: shared.ultimate });
        }
      }, 35);
    }

    return {
      result: execRes.result,
      failCount: execRes.failCount,
      draw,
      rerollsUsed,
    };
  }

  /* ---------------- 鎏金庆典与通关 / 认输终局 ---------------- */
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

    const colors = ["#fae6ad", "#d4af6a", "#f5eee2", "#c93b5b", "#e9c47c", "#9c742e"];
    const parts = Array.from({ length: 160 }, () => ({
      x: Math.random() * W,
      y: -20 - Math.random() * H * 0.5,
      w: 5 + Math.random() * 8,
      h: 7 + Math.random() * 10,
      vy: 1.8 + Math.random() * 3.2,
      vx: -1.3 + Math.random() * 2.6,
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
      if (now - start < 6500) requestAnimationFrame(frame);
      else canvas.style.display = "none";
    }
    requestAnimationFrame(frame);
  }

  async function showVictory({
    title = "加冕通关",
    desc = "",
    winReward = "对方请客大餐一顿",
    replayText = "再来一局",
    lobbyHref = "../../index.html",
    onReplay = null,
  } = {}) {
    const shared = loadProfile();
    fx().fanfare();
    launchConfetti();

    const rewardText = String(winReward ?? "").trim();
    const bodyDesc = desc || `<b>${esc(shared.victim)}</b> 成功闯过秘境考验，加冕今夜桂冠！`;

    const html =
      `<div class="final-screen">` +
      renderEmblem("goal") +
      `<span class="modal-tag tag-reverse">加冕通关</span>` +
      `<h2>${esc(title)}</h2>` +
      `<p class="modal-desc">${bodyDesc}</p>` +
      (rewardText
        ? `<div class="final-plaque"><b>通关终极犒赏</b><br>${esc(rewardText).replaceAll("\n", "<br>")}</div>`
        : `<p class="modal-sub">恭喜通关！尽情享受胜利时刻吧。</p>`) +
      `</div>`;

    const buttons = [{ text: replayText || "再来一局", cls: "btn-gold", value: "replay" }];
    if (lobbyHref) {
      buttons.push({ text: "← 返回沙龙总厅", cls: "btn-outline", value: "lobby" });
    }

    const choice = await showModal(html, buttons);
    if (choice === "lobby" && lobbyHref) {
      window.location.href = lobbyHref;
    } else if (typeof onReplay === "function") {
      onReplay();
    } else {
      window.location.reload();
    }
    return choice;
  }

  async function showSurrender({
    victim,
    ultimate,
    replayText = "重新开始",
    lobbyHref = "../../index.html",
    onReplay = null,
  } = {}) {
    _surrenderHandled = true;
    const shared = loadProfile();
    const vName = victim || shared.victim || "宝贝";
    const ultText = String(ultimate || shared.ultimate || DEFAULT_ULTIMATE);

    fx().danger();

    const html =
      `<div class="final-screen">` +
      renderEmblem("chain") +
      `<span class="modal-tag tag-danger">认输 · 密令启封</span>` +
      `<h2>终 极 惩 罚</h2>` +
      `<div class="final-plaque crimson">${esc(ultText).replaceAll("\n", "<br>")}</div>` +
      `<p class="modal-sub" style="margin-top:12px">${esc(vName)}，你曾一路披荆斩棘，直至按下认输之印…</p>` +
      `</div>`;

    const buttons = [{ text: replayText || "重新开始", cls: "btn-gold", value: "replay" }];
    if (lobbyHref) {
      buttons.push({ text: "← 返回沙龙总厅", cls: "btn-outline", value: "lobby" });
    }

    const choice = await showModal(html, buttons);
    if (choice === "lobby" && lobbyHref) {
      window.location.href = lobbyHref;
    } else if (typeof onReplay === "function") {
      onReplay();
    } else {
      window.location.reload();
    }
    return choice;
  }

  const Biomech = {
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

    esc,
    fmtMin,
    shuffle,
    pick,
    rand,
    sleep,
    weightedPick,
    renderEmblem,

    initAmbientCanvas,
    getPostureProfile,
    getToolAllowedParts,
    filterCompatiblePostures,
    pickInterrogation,

    cardHTML,
    showModal,
    showAutoModal,
    closeModal,

    spinWheelsMulti,
    drawCombo,
    drawSummary,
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
