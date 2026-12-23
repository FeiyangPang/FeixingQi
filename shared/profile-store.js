"use strict";

/* ==========================================================================
 *  Shared Player Profile & Per-Game Settings Store
 *  Exports: window.LaPlume.ProfileStore
 * ========================================================================== */
(function () {
  const SHARED_KEY = "laplume_shared_profile_v1";
  const GAME_PREFIX = "laplume_game_";
  const GAME_SUFFIX = "_v1";
  const LEGACY_LUDO_V2 = "tickle_ludo_settings_v2";
  const LEGACY_LUDO_V1 = "tickle_ludo_settings_v1";
  const SOUND_LS_KEY = "laplume_sound_v1";
  const PROFILE_REV = 2;

  const RELATIONS = {
    stranger: "初识",
    friend: "熟人",
    couple: "情侣",
  };
  const VALID_RELATIONS = Object.keys(RELATIONS);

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

  const LEGACY_POSTURES_REMOVE = new Set([
    "驷马束缚",
    "站立双手吊起",
    "足枷",
    "刑椅",
    "跪坐",
    "靠墙半蹲",
    "反坐椅背",
    "双膝夹枕",
    "戴耳机失聪",
  ]);

  const LEGACY_POSTURES_RENAME = {
    "抱头仰躺": "抱头平躺",
    "俯卧跷脚": "趴着翘脚",
    "侧卧紧抱枕": "侧躺抱枕头",
    "仰卧倒挂": "躺着把脚搭在沙发上",
    "翘腿搭脚": "坐着把脚搭在对方腿上",
    "坐姿悬脚": "坐着把脚搭在对方腿上",
    "丝带并踝": "并脚伸直",
    "盘腿合十": "盘腿坐",
    "背手端坐": "坐好、双手背后",
    "贴墙举手": "靠墙站、双手举高",
    "抱膝团球": "抱膝坐成一团",
    "大字束缚": "大字躺平",
    "跪趴猫式": "跪趴",
    "丝巾轻系腕": "手腕轻系丝巾平躺",
  };

  const DEFAULT_INTERROGATIONS = [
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

  const LEGACY_INTERROGATIONS_EXACT = new Set([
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
  ]);

  const DEFAULT_ULTIMATE =
    "认输的人挑一个自己最怕痒的部位，让对方用任意一件工具挠满 1 分钟。随时可以喊停。";

  const LEGACY_DEFAULT_ULTIMATE =
    "认输者将被【彻底拘束】（绑好手脚，完全不能反抗），协助者可以使用工具库里的所有工具，挠任何部位、任意时长，直到TA满意为止。求饶无效，认输无效，这一次没有暂停键。";

  const LEGACY_DEFAULT_VICTIM = "宝贝";
  const LEGACY_DEFAULT_MASTER = "主人";

  function normalizeRelation(rel) {
    return VALID_RELATIONS.includes(rel) ? rel : "stranger";
  }

  function cleanRelArray(rel) {
    if (!Array.isArray(rel)) return undefined;
    const out = [];
    for (const r of rel) {
      if (VALID_RELATIONS.includes(r) && !out.includes(r)) out.push(r);
    }
    return out.length ? out : undefined;
  }

  function cloneInterrogations(list) {
    return list.map((item) => {
      if (typeof item === "string") return { text: item };
      const out = { text: String(item.text || "").trim() };
      const rel = cleanRelArray(item.rel);
      if (rel) out.rel = rel;
      return out;
    });
  }

  function cleanInterrogations(list, fallback) {
    if (!Array.isArray(list)) return cloneInterrogations(fallback);
    const out = [];
    const seen = new Set();
    for (const raw of list) {
      if (!raw) continue;
      const text = String(typeof raw === "string" ? raw : raw.text || "").trim();
      if (!text || seen.has(text)) continue;
      seen.add(text);
      const item = { text };
      if (typeof raw === "object") {
        const rel = cleanRelArray(raw.rel);
        if (rel) item.rel = rel;
      }
      out.push(item);
    }
    return out;
  }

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

  function migratePostureList(list) {
    const out = [];
    const seen = new Set();
    const pushUnique = (name) => {
      const s = String(name || "").trim();
      if (!s || seen.has(s)) return;
      seen.add(s);
      out.push(s);
    };

    if (Array.isArray(list)) {
      for (const raw of list) {
        const s = String(raw || "").trim();
        if (!s || LEGACY_POSTURES_REMOVE.has(s)) continue;
        pushUnique(LEGACY_POSTURES_RENAME[s] || s);
      }
    }
    for (const def of DEFAULT_POSTURES) {
      pushUnique(def);
    }
    return out;
  }

  function migrateInterrogationList(list, extraLegacyList) {
    const defaultMap = new Map(DEFAULT_INTERROGATIONS.map((q) => [q.text, q]));
    const custom = [];
    const seenCustom = new Set();

    const collectCustom = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const raw of arr) {
        if (!raw) continue;
        const text = String(typeof raw === "string" ? raw : raw.text || "").trim();
        if (!text || LEGACY_INTERROGATIONS_EXACT.has(text) || defaultMap.has(text) || seenCustom.has(text)) {
          continue;
        }
        seenCustom.add(text);
        const item = { text };
        if (typeof raw === "object") {
          const rel = cleanRelArray(raw.rel);
          if (rel) item.rel = rel;
        }
        custom.push(item);
      }
    };

    collectCustom(list);
    collectCustom(extraLegacyList);

    return [...cloneInterrogations(DEFAULT_INTERROGATIONS), ...custom];
  }

  function readLegacyLudoRaw() {
    try {
      const rawV2 = localStorage.getItem(LEGACY_LUDO_V2);
      if (rawV2) {
        const s2 = JSON.parse(rawV2);
        if (s2 && typeof s2 === "object") return s2;
      }
    } catch (e) {}
    return null;
  }

  function getDefaults() {
    return {
      victim: "",
      master: "",
      relation: "stranger",
      tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
      postures: DEFAULT_POSTURES.slice(),
      interrogations: cloneInterrogations(DEFAULT_INTERROGATIONS),
      blockedParts: [],
      weakParts: [],
      massager: true,
      spank: false,
      soundEnabled: true,
      ultimate: DEFAULT_ULTIMATE,
      recentGames: [],
      profileRev: PROFILE_REV,
    };
  }

  function sanitizeProfile(raw) {
    const base = getDefaults();
    const src = raw && typeof raw === "object" ? raw : {};

    const victim = String(src.victim ?? "").trim();
    const master = String(src.master ?? "").trim();
    const relation = normalizeRelation(src.relation);
    const tools = cloneTools(src.tools);
    const postures = cleanStringArray(src.postures, DEFAULT_POSTURES, false);
    const interrogations = src.interrogations === undefined
      ? cloneInterrogations(DEFAULT_INTERROGATIONS)
      : cleanInterrogations(src.interrogations, DEFAULT_INTERROGATIONS);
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
    const profileRev = Number(src.profileRev) || 0;

    return {
      victim,
      master,
      relation,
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
      profileRev,
    };
  }

  function migrateToRev2(raw) {
    const src = raw && typeof raw === "object" ? { ...raw } : {};
    const legacyLudo = readLegacyLudoRaw();

    const vStr = String(src.victim ?? "").trim();
    const mStr = String(src.master ?? "").trim();
    src.victim = vStr === LEGACY_DEFAULT_VICTIM ? "" : vStr;
    src.master = mStr === LEGACY_DEFAULT_MASTER ? "" : mStr;

    src.relation = normalizeRelation(src.relation);

    const combinedPostures = Array.isArray(src.postures) ? src.postures.slice() : [];
    if (legacyLudo && Array.isArray(legacyLudo.postures)) {
      legacyLudo.postures.forEach((p) => {
        if (!combinedPostures.includes(p)) combinedPostures.push(p);
      });
    }
    src.postures = migratePostureList(combinedPostures);

    const extraInterrogations = legacyLudo && Array.isArray(legacyLudo.interrogations)
      ? legacyLudo.interrogations
      : [];
    src.interrogations = migrateInterrogationList(src.interrogations, extraInterrogations);

    const ultStr = String(src.ultimate ?? "").trim();
    if (!ultStr || ultStr === LEGACY_DEFAULT_ULTIMATE) {
      src.ultimate = DEFAULT_ULTIMATE;
    }

    src.profileRev = PROFILE_REV;
    return sanitizeProfile(src);
  }

  function bootstrapFromLegacyLudo() {
    const base = getDefaults();
    base.profileRev = 0;
    try {
      const rawV2 = localStorage.getItem(LEGACY_LUDO_V2);
      if (rawV2) {
        const s2 = JSON.parse(rawV2);
        if (s2 && typeof s2 === "object") {
          if (s2.victim !== undefined) base.victim = String(s2.victim).trim();
          if (s2.master !== undefined) base.master = String(s2.master).trim();
          if (s2.relation !== undefined) base.relation = normalizeRelation(s2.relation);
          if (Array.isArray(s2.tools) && s2.tools.length) base.tools = cloneTools(s2.tools);
          if (Array.isArray(s2.postures) && s2.postures.length) base.postures = s2.postures.slice();
          if (Array.isArray(s2.interrogations) && s2.interrogations.length) {
            base.interrogations = s2.interrogations.slice();
          }
          if (typeof s2.massager === "boolean") base.massager = s2.massager;
          if (typeof s2.spank === "boolean") base.spank = s2.spank;
          if (s2.ultimate) base.ultimate = String(s2.ultimate).trim();
          return migrateToRev2(base);
        }
      }

      const rawV1 = localStorage.getItem(LEGACY_LUDO_V1);
      if (rawV1) {
        const s1 = JSON.parse(rawV1);
        if (s1 && typeof s1 === "object") {
          if (s1.victim !== undefined) base.victim = String(s1.victim).trim();
          if (s1.master !== undefined) base.master = String(s1.master).trim();
          if (s1.ultimate) base.ultimate = String(s1.ultimate).trim();
          if (Array.isArray(s1.tools) && s1.tools.length) base.tools = cloneTools(s1.tools);
          return migrateToRev2(base);
        }
      }
    } catch (e) {}
    base.profileRev = PROFILE_REV;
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
      s2.relation = profile.relation;
      s2.tools = profile.tools.map((t) => ({ ...t }));
      s2.postures = profile.postures.slice();
      s2.interrogations = profile.interrogations.map((q) => (typeof q === "string" ? q : q.text));
      s2.massager = profile.massager;
      s2.spank = profile.spank;
      s2.ultimate = profile.ultimate;
      localStorage.setItem(LEGACY_LUDO_V2, JSON.stringify(s2));
    } catch (e) {}
  }

  const ProfileStore = {
    SHARED_KEY,
    PROFILE_REV,
    RELATIONS: { ...RELATIONS },
    BODY_PARTS: BODY_PARTS.slice(),
    DEFAULT_TOOLS: DEFAULT_TOOLS.map((t) => ({ ...t })),
    DEFAULT_POSTURES: DEFAULT_POSTURES.slice(),
    DEFAULT_INTERROGATIONS: cloneInterrogations(DEFAULT_INTERROGATIONS),
    DEFAULT_ULTIMATE,

    getDefaults,

    isLegacyInterrogation(text) {
      return LEGACY_INTERROGATIONS_EXACT.has(String(text || "").trim());
    },

    displayName(role, profile) {
      const p = profile && typeof profile === "object" ? profile : this.loadShared();
      if (role === "master") {
        return String(p.master || "").trim() || "玩家2";
      }
      return String(p.victim || "").trim() || "玩家1";
    },

    getRelation(profile) {
      const p = profile && typeof profile === "object" ? profile : this.loadShared();
      return normalizeRelation(p.relation);
    },

    setRelation(relation) {
      const valid = normalizeRelation(relation);
      this.saveShared({ relation: valid });
      return valid;
    },

    loadShared() {
      try {
        const raw = localStorage.getItem(SHARED_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            if ((Number(parsed.profileRev) || 0) < PROFILE_REV) {
              const migrated = migrateToRev2(parsed);
              try {
                localStorage.setItem(SHARED_KEY, JSON.stringify(migrated));
              } catch (e) {}
              mirrorToLegacyLudo(migrated);
              return sanitizeProfile(migrated);
            }
            return sanitizeProfile(parsed);
          }
        }
      } catch (e) {}

      const bootstrapped = bootstrapFromLegacyLudo();
      try {
        localStorage.setItem(SHARED_KEY, JSON.stringify(bootstrapped));
      } catch (e) {}
      mirrorToLegacyLudo(bootstrapped);
      return sanitizeProfile(bootstrapped);
    },

    saveShared(partial = {}) {
      const current = this.loadShared();
      const merged = {
        ...current,
        ...(partial && typeof partial === "object" ? partial : {}),
        profileRev: PROFILE_REV,
      };

      if (partial && typeof partial.soundEnabled === "boolean") {
        try {
          localStorage.setItem(SOUND_LS_KEY, partial.soundEnabled ? "1" : "0");
        } catch (e) {}
        if (window.LaPlume && window.LaPlume.AudioFX) {
          window.LaPlume.AudioFX.enabled = partial.soundEnabled;
        }
      }

      const clean = sanitizeProfile(merged);
      clean.profileRev = PROFILE_REV;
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
