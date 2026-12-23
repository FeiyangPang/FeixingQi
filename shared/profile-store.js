"use strict";

/* ==========================================================================
 *  LA PLUME D'OR · 金羽秘境 — Shared Salon Profile & Per-Game Settings Store
 *  Exports: window.LaPlume.ProfileStore
 * ========================================================================== */
(function () {
  const SHARED_KEY = "laplume_shared_profile_v1";
  const GAME_PREFIX = "laplume_game_";
  const GAME_SUFFIX = "_v1";
  const LEGACY_LUDO_V2 = "tickle_ludo_settings_v2";
  const LEGACY_LUDO_V1 = "tickle_ludo_settings_v1";
  const SOUND_LS_KEY = "laplume_sound_v1";

  const BODY_PARTS = [
    "腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走",
  ];

  const DEFAULT_TOOLS = [
    { name: "手指", cruelty: 1 },
    { name: "羽毛", cruelty: 1 },
    { name: "毛刷", cruelty: 2 },
    { name: "气垫梳", cruelty: 3 },
    { name: "撸猫手套", cruelty: 3 },
    { name: "电动牙刷", cruelty: 3 },
  ];

  const DEFAULT_POSTURES = [
    "趴着", "跪坐", "平躺", "站立双手吊起", "驷马束缚", "大字束缚", "足枷", "刑椅",
    "抱头仰躺", "俯卧跷脚", "靠墙半蹲", "盘腿合十", "坐姿悬脚", "反坐椅背",
    "跪趴猫式", "抱膝团球", "双膝夹枕", "仰卧倒挂", "贴墙举手", "翘腿搭脚",
    "蒙眼平躺", "戴耳机失聪", "丝巾轻系腕", "背手端坐", "丝带并踝", "侧卧紧抱枕",
  ];

  const DEFAULT_INTERROGATIONS = [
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

  function cloneTools(list) {
    if (!Array.isArray(list) || !list.length) {
      return DEFAULT_TOOLS.map((t) => ({ name: t.name, cruelty: t.cruelty }));
    }
    const cleaned = [];
    const seen = new Set();
    for (const item of list) {
      if (!item) continue;
      const name = String(typeof item === "string" ? item : item.name || "").trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const c = Number(item.cruelty);
      const cruelty = c === 1 || c === 2 || c === 3 ? c : 2;
      cleaned.push({ name, cruelty });
    }
    return cleaned.length ? cleaned : DEFAULT_TOOLS.map((t) => ({ name: t.name, cruelty: t.cruelty }));
  }

  function cleanStringArray(list, fallback, allowEmpty = false) {
    if (!Array.isArray(list)) return fallback.slice();
    const out = [];
    const seen = new Set();
    for (const raw of list) {
      const s = String(raw || "").trim();
      if (!s || seen.has(s)) continue;
      seen.add(s);
      out.push(s);
    }
    if (!out.length && !allowEmpty) return fallback.slice();
    return out;
  }

  function getDefaults() {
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

  function sanitizeProfile(raw) {
    const base = getDefaults();
    const src = raw && typeof raw === "object" ? raw : {};

    const victim = String(src.victim ?? "").trim() || base.victim;
    const master = String(src.master ?? "").trim() || base.master;
    const tools = cloneTools(src.tools);
    const postures = cleanStringArray(src.postures, DEFAULT_POSTURES, false);
    const interrogations = cleanStringArray(src.interrogations, DEFAULT_INTERROGATIONS, false);
    const blockedParts = cleanStringArray(src.blockedParts, [], true).filter((p) => BODY_PARTS.includes(p));
    const weakParts = cleanStringArray(src.weakParts, [], true).filter(
      (p) => BODY_PARTS.includes(p) && !blockedParts.includes(p)
    );
    const massager = typeof src.massager === "boolean" ? src.massager : base.massager;
    const spank = typeof src.spank === "boolean" ? src.spank : base.spank;

    let soundEnabled = typeof src.soundEnabled === "boolean" ? src.soundEnabled : base.soundEnabled;
    try {
      const snd = localStorage.getItem(SOUND_LS_KEY);
      if (snd === "0" || snd === "false") soundEnabled = false;
      else if (snd === "1" || snd === "true") soundEnabled = true;
    } catch (e) {}

    const ultimate = String(src.ultimate ?? "").trim() || DEFAULT_ULTIMATE;
    const recentGames = cleanStringArray(src.recentGames, [], true).slice(0, 9);

    return {
      victim,
      master,
      tools,
      postures,
      interrogations,
      blockedParts,
      weakParts,
      massager,
      spank,
      soundEnabled,
      ultimate,
      recentGames,
    };
  }

  function bootstrapFromLegacyLudo() {
    const base = getDefaults();
    try {
      const rawV2 = localStorage.getItem(LEGACY_LUDO_V2);
      if (rawV2) {
        const s2 = JSON.parse(rawV2);
        if (s2 && typeof s2 === "object") {
          const rev = Number(s2.rev) || 0;
          if (s2.victim) base.victim = String(s2.victim).trim() || base.victim;
          if (s2.master) base.master = String(s2.master).trim() || base.master;
          if (Array.isArray(s2.tools) && s2.tools.length) base.tools = cloneTools(s2.tools);
          if (Array.isArray(s2.postures) && s2.postures.length) {
            base.postures = cleanStringArray(s2.postures, DEFAULT_POSTURES, false);
            if (rev < 6) {
              DEFAULT_POSTURES.forEach((p) => {
                if (!base.postures.includes(p)) base.postures.push(p);
              });
            }
          }
          if (Array.isArray(s2.interrogations) && s2.interrogations.length) {
            base.interrogations = cleanStringArray(s2.interrogations, DEFAULT_INTERROGATIONS, false);
            if (rev < 6) {
              DEFAULT_INTERROGATIONS.forEach((q) => {
                if (!base.interrogations.includes(q)) base.interrogations.push(q);
              });
            }
          }
          if (typeof s2.massager === "boolean") base.massager = s2.massager;
          if (typeof s2.spank === "boolean") base.spank = s2.spank;
          if (s2.ultimate) base.ultimate = String(s2.ultimate).trim() || DEFAULT_ULTIMATE;
          return sanitizeProfile(base);
        }
      }

      const rawV1 = localStorage.getItem(LEGACY_LUDO_V1);
      if (rawV1) {
        const s1 = JSON.parse(rawV1);
        if (s1 && typeof s1 === "object") {
          if (s1.victim) base.victim = String(s1.victim).trim() || base.victim;
          if (s1.master) base.master = String(s1.master).trim() || base.master;
          if (s1.ultimate) base.ultimate = String(s1.ultimate).trim() || DEFAULT_ULTIMATE;
          if (Array.isArray(s1.tools) && s1.tools.length) base.tools = cloneTools(s1.tools);
        }
      }
    } catch (e) {}
    return sanitizeProfile(base);
  }

  function mirrorToLegacyLudo(profile) {
    try {
      const rawV2 = localStorage.getItem(LEGACY_LUDO_V2);
      if (!rawV2) return;
      const s2 = JSON.parse(rawV2);
      if (!s2 || typeof s2 !== "object") return;
      s2.victim = profile.victim;
      s2.master = profile.master;
      s2.tools = profile.tools.map((t) => ({ ...t }));
      s2.postures = profile.postures.slice();
      s2.interrogations = profile.interrogations.slice();
      s2.massager = profile.massager;
      s2.spank = profile.spank;
      s2.ultimate = profile.ultimate;
      localStorage.setItem(LEGACY_LUDO_V2, JSON.stringify(s2));
    } catch (e) {}
  }

  const ProfileStore = {
    SHARED_KEY,
    BODY_PARTS: BODY_PARTS.slice(),
    DEFAULT_TOOLS: DEFAULT_TOOLS.map((t) => ({ ...t })),
    DEFAULT_POSTURES: DEFAULT_POSTURES.slice(),
    DEFAULT_INTERROGATIONS: DEFAULT_INTERROGATIONS.slice(),
    DEFAULT_ULTIMATE,

    getDefaults,

    loadShared() {
      try {
        const raw = localStorage.getItem(SHARED_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            return sanitizeProfile(parsed);
          }
        }
      } catch (e) {}

      const bootstrapped = bootstrapFromLegacyLudo();
      try {
        localStorage.setItem(SHARED_KEY, JSON.stringify(bootstrapped));
      } catch (e) {}
      return sanitizeProfile(bootstrapped);
    },

    saveShared(partial = {}) {
      const current = this.loadShared();
      const merged = { ...current, ...(partial && typeof partial === "object" ? partial : {}) };

      if (partial && typeof partial.soundEnabled === "boolean") {
        try {
          localStorage.setItem(SOUND_LS_KEY, partial.soundEnabled ? "1" : "0");
        } catch (e) {}
        if (window.LaPlume && window.LaPlume.AudioFX) {
          window.LaPlume.AudioFX.enabled = partial.soundEnabled;
        }
      }

      const clean = sanitizeProfile(merged);
      try {
        localStorage.setItem(SHARED_KEY, JSON.stringify(clean));
      } catch (e) {}
      mirrorToLegacyLudo(clean);
      return sanitizeProfile(clean);
    },

    loadGame(slug, defaults = {}) {
      const base = defaults && typeof defaults === "object" ? { ...defaults } : {};
      if (!slug) return base;
      try {
        const raw = localStorage.getItem(GAME_PREFIX + slug + GAME_SUFFIX);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            return { ...base, ...parsed };
          }
        }
      } catch (e) {}
      return base;
    },

    saveGame(slug, partial = {}) {
      if (!slug) return partial || {};
      const existing = this.loadGame(slug, {});
      const next = { ...existing, ...(partial && typeof partial === "object" ? partial : {}) };
      try {
        localStorage.setItem(GAME_PREFIX + slug + GAME_SUFFIX, JSON.stringify(next));
      } catch (e) {}
      return next;
    },

    markPlayed(slug) {
      const s = String(slug || "").trim();
      if (!s) return this.loadShared().recentGames;
      const current = this.loadShared();
      const list = [s, ...current.recentGames.filter((id) => id !== s)].slice(0, 9);
      const saved = this.saveShared({ recentGames: list });
      return saved.recentGames;
    },
  };

  window.LaPlume = window.LaPlume || {};
  window.LaPlume.ProfileStore = ProfileStore;
})();
