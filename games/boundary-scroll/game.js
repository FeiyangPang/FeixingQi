"use strict";

/* ==========================================================================
 *  《红黄绿绘卷 · 边界盲盒契约》 (Boundary Scroll · La Plume d'Or Chapter IV)
 *  九大鎏金解剖分区背屏涂抹 · 琥珀火漆盲盒试水 · 全局禁区与弱点一键同步
 * ========================================================================== */

(function () {
  const SLUG = "boundary-scroll";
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
    if (!arr || !arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* ---------------- 九大鎏金解剖分区定义 ---------------- */
  const ZONES = [
    { part: "脖子和耳后", short: "颈侧耳后", hint: "温热呼吸与羽尖轻扫区" },
    { part: "腋窝", short: "双侧腋窝", hint: "抬臂即破防的经典高敏带" },
    { part: "肚子", short: "柔腹脐周", hint: "指尖轻抚与绵密笑意区" },
    { part: "腰侧", short: "双侧软腰", hint: "一触即缩的反射敏感腰线" },
    { part: "大腿根", short: "大腿内侧", hint: "越靠近越屏息的私密高敏带" },
    { part: "膝盖窝", short: "双腿膝窝", hint: "常被忽略却极易失守的暗穴" },
    { part: "脚心", short: "双足脚心", hint: "金羽秘境头号王牌敏感圣地" },
    { part: "脚趾缝", short: "十趾趾缝", hint: "羽毛穿梭最难忍耐的细微处" },
    { part: "全身游走", short: "全身游走", hint: "随心漫游试探未知的气韵环" },
  ];

  /* 零尴尬轻甜破冰提问库（破防时随机弹出） */
  const ICEBREAKER_QUESTIONS = [
    "刚才羽尖落下的第一秒，你脑海里闪过的第一个念头是什么？",
    "如果满分 10 分，刚才这处部位的真实怕痒指数有几分？以前有人发现过吗？",
    "刚才屏住呼吸忍耐的时候，最担心自己漏出什么样的声音或表情？",
    "在今晚所有的轻柔与进阶器具里，你最庆幸刚才用的不是哪一件？",
    "老实招来：涂抹绘卷时把这里设为盲盒，心里是不是偷偷带了一点期待？",
    "对比还没拆开的其它盲盒印记，刚才这一处算是「开胃小菜」还是「头号大关」？",
    "如果下一轮换你执羽反击，你最想先试探对方身上的哪一处？",
    "说出一个对方刚才执羽试水时让你觉得很温柔（或很坏心眼）的小细节！",
  ];

  const DEFAULT_GAME_PREFS = {
    mode: "dual",        // "dual" | "solo"
    trialSec: 5,         // 3 | 5 | 8
    safeWord: "轻拍两下桌面 或 喊出「琥珀暂停」",
    winReward: "赢家由对方请喝最贵奶茶/甜品",
    autoSync: true,
  };

  /* ---------------- 运行状态 ---------------- */
  let prefs = { ...DEFAULT_GAME_PREFS };
  let playerA = "宝贝";
  let playerB = "主人";

  const state = {
    phase: "setup",         // setup | curtain | paint | trial | finale
    activeBrush: "yellow",  // green | yellow | red
    paintingWho: "A",       // "A" | "B"
    mobileViewWho: "A",     // "A" | "B"
    turnTarget: "A",        // whose scroll should be unboxed next in dual mode
    syncedGlobal: false,
    usedQuestions: [],
    scrolls: {
      A: null,
      B: null,
    },
  };

  function createBlankPaintMap(preBlocked = []) {
    const map = {};
    ZONES.forEach((z) => {
      map[z.part] = preBlocked.includes(z.part) ? "red" : "green";
    });
    // 默认点亮 3 处经典试水琥珀区方便初见快速上手（若未被禁区占用）
    ["腰侧", "脚心", "脖子和耳后"].forEach((p) => {
      if (map[p] !== "red") map[p] = "yellow";
    });
    return map;
  }

  function createPlayerScroll(key, name, preBlocked = []) {
    return {
      key,
      name,
      paint: createBlankPaintMap(preBlocked),
      seals: {}, // part -> { status: 'red'|'green'|'mystery'|'weak', disguised: bool }
      feathers: 0,
      shields: 0,
    };
  }

  /* ---------------- 初始化与档案互通 ---------------- */
  function loadInitialSettings() {
    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const savedGame = ProfileStore ? ProfileStore.loadGame(SLUG, DEFAULT_GAME_PREFS) : DEFAULT_GAME_PREFS;

    playerA = (shared.victim || "宝贝").trim() || "宝贝";
    playerB = (shared.master || "主人").trim() || "主人";
    prefs = { ...DEFAULT_GAME_PREFS, ...savedGame };

    if (typeof shared.soundEnabled === "boolean" && AudioFX.setEnabled) {
      AudioFX.setEnabled(shared.soundEnabled);
    }

    $("#input-player-a").value = playerA;
    $("#input-player-b").value = playerB;
    $("#input-safe-word").value = prefs.safeWord;
    $("#input-win-reward").value = prefs.winReward;
    $("#input-auto-sync").checked = !!prefs.autoSync;

    setModeUI(prefs.mode);
    setDurationUI(Number(prefs.trialSec) || 5);
    syncSoundButtons();
    refreshSetupSummary();
  }

  function persistSetupSettings() {
    playerA = ($("#input-player-a").value || "").trim() || "宝贝";
    playerB = ($("#input-player-b").value || "").trim() || "主人";
    prefs.safeWord = ($("#input-safe-word").value || "").trim() || DEFAULT_GAME_PREFS.safeWord;
    prefs.winReward = ($("#input-win-reward").value || "").trim() || DEFAULT_GAME_PREFS.winReward;
    prefs.autoSync = $("#input-auto-sync").checked;

    if (ProfileStore) {
      ProfileStore.saveShared({ victim: playerA, master: playerB });
      ProfileStore.saveGame(SLUG, prefs);
    }
    refreshSetupSummary();
  }

  function setModeUI(mode) {
    prefs.mode = mode === "solo" ? "solo" : "dual";
    $$("#mode-selector .opt-card").forEach((btn) => {
      const active = btn.dataset.mode === prefs.mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    $("#role-note-a").textContent = prefs.mode === "dual" ? "首绘 · 互试破冰" : "受试方 · 执笔绘卷";
    $("#role-note-b").textContent = prefs.mode === "dual" ? "次绘 · 互试破冰" : "执羽方 · 拆盒试水";
    refreshSetupSummary();
  }

  function setDurationUI(sec) {
    prefs.trialSec = [3, 5, 8].includes(sec) ? sec : 5;
    $$("#duration-selector .opt-card").forEach((btn) => {
      const active = Number(btn.dataset.sec) === prefs.trialSec;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    refreshSetupSummary();
  }

  function refreshSetupSummary() {
    const a = ($("#input-player-a").value || "").trim() || "宝贝";
    const b = ($("#input-player-b").value || "").trim() || "主人";
    const reward = ($("#input-win-reward").value || "").trim() || DEFAULT_GAME_PREFS.winReward;
    $("#sum-player-a").textContent = a;
    $("#sum-player-b").textContent = b;
    $("#sum-mode").textContent = prefs.mode === "dual" ? "双人互绘破冰" : "单人受试绘卷";
    const durMap = { 3: "3 秒 · 极柔初探", 5: "5 秒 · 标准试水", 8: "8 秒 · 进阶试炼" };
    $("#sum-duration").textContent = durMap[prefs.trialSec] || "5 秒 · 标准试水";
    $("#sum-reward").textContent = reward.length > 14 ? reward.slice(0, 14) + "…" : reward;
  }

  function syncSoundButtons() {
    const on = AudioFX.enabled !== false;
    $$(".btn-sound-toggle").forEach((btn) => {
      btn.dataset.sound = on ? "on" : "off";
    });
  }

  /* ---------------- Art Deco 9-Zone Golden Silhouette SVG 生成器 ---------------- */
  function buildSilhouetteSVG(zoneStates, interactiveMode = "paint", ownerKey = "A") {
    // zoneStates: part -> 'green' | 'yellow' | 'red' | 'mystery' | 'weak' | 'calm'
    function badgeOverlay(part, x, y) {
      const st = zoneStates[part];
      if (interactiveMode === "trial") {
        if (st === "mystery") {
          return (
            `<g class="svg-seal-mark" transform="translate(${x},${y})" pointer-events="none">` +
            `<circle r="11.5" fill="#e2a447" stroke="#fff5d6" stroke-width="1.3"/>` +
            `<text y="4" text-anchor="middle" fill="#1b1004" font-family="Cormorant Garamond, Georgia, serif" font-weight="700" font-size="13.5">?</text>` +
            `</g>`
          );
        }
        if (st === "red") {
          return (
            `<g class="svg-lock-mark" transform="translate(${x},${y})" pointer-events="none">` +
            `<circle r="10.5" fill="#2a0a14" stroke="#ff88a3" stroke-width="1.2"/>` +
            `<rect x="-4.2" y="-1" width="8.4" height="6.5" rx="1.3" fill="#ff9eb5"/>` +
            `<path d="M-2.6 -1V-3.2a2.6 2.6 0 0 1 5.2 0V-1" fill="none" stroke="#ff9eb5" stroke-width="1.3"/>` +
            `</g>`
          );
        }
        if (st === "weak") {
          return (
            `<g class="svg-weak-mark" transform="translate(${x},${y})" pointer-events="none">` +
            `<circle r="10.5" fill="#321d54" stroke="#ebd9ff" stroke-width="1.2"/>` +
            `<path d="M-5 3.5L-3.8 -3L0 0.5L3.8 -3L5 3.5Z" fill="#f5dfa6"/>` +
            `</g>`
          );
        }
      }
      return "";
    }

    function cls(part) {
      const st = zoneStates[part] || "green";
      const locked = interactiveMode === "trial" && st !== "mystery";
      return `svg-zone state-${st}${locked ? " locked-zone" : ""}`;
    }

    return `
    <svg class="silhouette-svg" viewBox="0 0 420 560" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="人体九大敏感分区鎏金绘卷">
      <defs>
        <linearGradient id="goldStroke-${ownerKey}" x1="60" y1="20" x2="360" y2="540" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fbf1d8" stop-opacity="0.9"/>
          <stop offset="50%" stop-color="#d4af6a" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#9e7835" stop-opacity="0.88"/>
        </linearGradient>
        <radialGradient id="bodyGlow-${ownerKey}" cx="50%" cy="45%" r="52%">
          <stop offset="0%" stop-color="#d4af6a" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#0d0b13" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- Art Deco 几何神圣底纹 -->
      <circle cx="210" cy="276" r="196" fill="url(#bodyGlow-${ownerKey})"/>
      <path d="M24 24H62M24 24V62M396 24H358M396 24V62M24 536H62M24 536V498M396 536H358M396 536V498" stroke="rgba(212,175,106,0.34)" stroke-width="1.2"/>
      <line x1="210" y1="18" x2="210" y2="542" stroke="rgba(212,175,106,0.1)" stroke-dasharray="3 5"/>

      <!-- [9] 全身游走：外环星轨气韵光环 -->
      <g class="${cls("全身游走")}" data-part="全身游走" data-owner="${ownerKey}">
        <circle class="zone-shape" cx="210" cy="278" r="176" stroke-dasharray="8 5" fill-opacity="0.08"/>
        <circle class="zone-shape" cx="210" cy="278" r="164" stroke-opacity="0.55" fill="none"/>
        <polygon class="zone-shape" points="210,88 220,102 210,116 200,102"/>
        <polygon class="zone-shape" points="42,278 56,268 70,278 56,288"/>
        <polygon class="zone-shape" points="378,278 364,268 350,278 364,288"/>
        <text x="210" y="78" text-anchor="middle" fill="#edd49b" font-size="11.5" font-family="Noto Serif SC, serif" letter-spacing="2" pointer-events="none">全身游走 · 星轨环</text>
        ${badgeOverlay("全身游走", 56, 278)}
      </g>

      <!-- 艺术人形鎏金丝线轮廓（对称高级时装画人体比例） -->
      <g pointer-events="none" stroke="url(#goldStroke-${ownerKey})" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
        <!-- 头部与冠冕轮廓 -->
        <ellipse cx="210" cy="64" rx="23" ry="28" fill="rgba(212,175,106,0.05)"/>
        <path d="M196 42L210 31L224 42" stroke-opacity="0.75"/>
        <!-- 颈肩与手臂外廓 -->
        <path d="M197 90C196 105 188 116 164 124C140 132 126 150 118 186L106 258C104 270 112 276 120 270L138 206C143 188 150 176 158 172"/>
        <path d="M223 90C224 105 232 116 256 124C280 132 294 150 302 186L314 258C316 270 308 276 300 270L282 206C277 188 270 176 262 172"/>
        <!-- 躯干、腰臀与双腿外廓 -->
        <path d="M158 172C162 202 167 224 164 248C160 274 150 296 154 332L164 410L166 468"/>
        <path d="M262 172C258 202 253 224 256 248C260 274 270 296 266 332L256 410L254 468"/>
        <!-- 双腿内侧轮廓 -->
        <path d="M210 296C198 314 194 352 192 406L188 468"/>
        <path d="M210 296C222 314 226 352 228 406L232 468"/>
        <!-- 胸线几何装饰 -->
        <path d="M174 164Q210 182 246 164" stroke-opacity="0.45"/>
      </g>

      <!-- [1] 脖子和耳后 -->
      <g class="${cls("脖子和耳后")}" data-part="脖子和耳后" data-owner="${ownerKey}">
        <path class="zone-shape" d="M182 88C188 78 196 92 210 92C224 92 232 78 238 88C242 104 231 122 210 124C189 122 178 104 182 88Z"/>
        <text x="210" y="112" text-anchor="middle" fill="#fbf1d8" font-size="10.5" font-weight="600" pointer-events="none">颈·耳后</text>
        ${badgeOverlay("脖子和耳后", 210, 107)}
      </g>

      <!-- [2] 腋窝（左右对称羽翼龛） -->
      <g class="${cls("腋窝")}" data-part="腋窝" data-owner="${ownerKey}">
        <ellipse class="zone-shape" cx="154" cy="172" rx="16" ry="22" transform="rotate(-14 154 172)"/>
        <ellipse class="zone-shape" cx="266" cy="172" rx="16" ry="22" transform="rotate(14 266 172)"/>
        <text x="154" y="176" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">腋窝</text>
        <text x="266" y="176" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">腋窝</text>
        ${badgeOverlay("腋窝", 154, 172)}
      </g>

      <!-- [3] 肚子（中央菱花徽章） -->
      <g class="${cls("肚子")}" data-part="肚子" data-owner="${ownerKey}">
        <path class="zone-shape" d="M210 194L238 232L210 272L182 232Z"/>
        <circle cx="210" cy="233" r="3" fill="#fbf1d8" fill-opacity="0.7" pointer-events="none"/>
        <text x="210" y="250" text-anchor="middle" fill="#fbf1d8" font-size="11" font-weight="600" pointer-events="none">肚子</text>
        ${badgeOverlay("肚子", 210, 232)}
      </g>

      <!-- [4] 腰侧（双侧弯月软腰） -->
      <g class="${cls("腰侧")}" data-part="腰侧" data-owner="${ownerKey}">
        <path class="zone-shape" d="M159 210C173 216 177 252 161 268C148 256 147 224 159 210Z"/>
        <path class="zone-shape" d="M261 210C247 216 243 252 259 268C272 256 273 224 261 210Z"/>
        <text x="160" y="243" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">腰侧</text>
        <text x="260" y="243" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">腰侧</text>
        ${badgeOverlay("腰侧", 260, 240)}
      </g>

      <!-- [5] 大腿根（双侧内弧拱门） -->
      <g class="${cls("大腿根")}" data-part="大腿根" data-owner="${ownerKey}">
        <path class="zone-shape" d="M166 292L204 298L196 346L162 336Z"/>
        <path class="zone-shape" d="M254 292L216 298L224 346L258 336Z"/>
        <text x="184" y="323" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">大腿根</text>
        <text x="236" y="323" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">大腿根</text>
        ${badgeOverlay("大腿根", 184, 320)}
      </g>

      <!-- [6] 膝盖窝（双膝圆环铭牌） -->
      <g class="${cls("膝盖窝")}" data-part="膝盖窝" data-owner="${ownerKey}">
        <rect class="zone-shape" x="161" y="376" width="34" height="34" rx="14"/>
        <rect class="zone-shape" x="225" y="376" width="34" height="34" rx="14"/>
        <text x="178" y="397" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">膝窝</text>
        <text x="242" y="397" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">膝窝</text>
        ${badgeOverlay("膝盖窝", 242, 393)}
      </g>

      <!-- [7] 脚心（双足金羽足弓） -->
      <g class="${cls("脚心")}" data-part="脚心" data-owner="${ownerKey}">
        <path class="zone-shape" d="M162 462C162 448 192 448 192 462L190 502C190 512 164 512 164 502Z"/>
        <path class="zone-shape" d="M228 462C228 448 258 448 258 462L256 502C256 512 230 512 230 502Z"/>
        <text x="177" y="486" text-anchor="middle" fill="#fbf1d8" font-size="10.5" font-weight="600" pointer-events="none">脚心</text>
        <text x="243" y="486" text-anchor="middle" fill="#fbf1d8" font-size="10.5" font-weight="600" pointer-events="none">脚心</text>
        ${badgeOverlay("脚心", 177, 482)}
      </g>

      <!-- [8] 脚趾缝（十趾珠扇） -->
      <g class="${cls("脚趾缝")}" data-part="脚趾缝" data-owner="${ownerKey}">
        <rect class="zone-shape" x="155" y="514" width="44" height="24" rx="11"/>
        <rect class="zone-shape" x="221" y="514" width="44" height="24" rx="11"/>
        <text x="177" y="530" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">脚趾缝</text>
        <text x="243" y="530" text-anchor="middle" fill="#fbf1d8" font-size="10" font-weight="600" pointer-events="none">脚趾缝</text>
        ${badgeOverlay("脚趾缝", 243, 526)}
      </g>
    </svg>`;
  }

  /* ---------------- 流程控制：开启绘卷 ---------------- */
  function startNewGame() {
    persistSetupSettings();
    if (ProfileStore) {
      ProfileStore.markPlayed(SLUG);
    }
    AudioFX.ensure();
    AudioFX.magic();

    const shared = ProfileStore ? ProfileStore.loadShared() : {};
    const preBlocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];

    state.syncedGlobal = false;
    state.usedQuestions = [];
    state.activeBrush = "yellow";
    state.scrolls.A = createPlayerScroll("A", playerA, preBlocked);
    state.scrolls.B = prefs.mode === "dual" ? createPlayerScroll("B", playerB, []) : null;

    $("#screen-setup").classList.remove("active");
    $("#screen-game").classList.add("active");
    $("#header-players").textContent = `${playerA} · ${playerB}`;
    window.scrollTo({ top: 0, behavior: "smooth" });

    openPrivacyCurtain("A");
  }

  function showStage(stageId) {
    ["stage-curtain", "stage-paint", "stage-trial", "stage-finale"].forEach((id) => {
      const el = $("#" + id);
      if (el) el.hidden = id !== stageId;
    });
  }

  function updateHeaderHUD() {
    const badge = $("#phase-badge");
    const pills = $("#score-pills");
    if (state.phase === "curtain" || state.phase === "paint") {
      const who = state.paintingWho === "A" ? playerA : playerB;
      badge.textContent = `第一幕 · ${who}私密绘卷`;
      pills.innerHTML = "";
    } else if (state.phase === "trial") {
      const rem = countRemainingSeals();
      badge.textContent = `第二幕 · 琥珀试水（余 ${rem} 印）`;
      let html = `<span class="relic-pill reroll">${esc(playerA)} 羽×${state.scrolls.A.feathers} 盾×${state.scrolls.A.shields}</span>`;
      if (state.scrolls.B) {
        html += `<span class="relic-pill shield">${esc(playerB)} 羽×${state.scrolls.B.feathers} 盾×${state.scrolls.B.shields}</span>`;
      }
      pills.innerHTML = html;
    } else if (state.phase === "finale") {
      badge.textContent = "终幕 · 边界契约礼成";
    }
  }

  /* ---------------- 隐私帷幕 & 第一幕涂抹 ---------------- */
  function openPrivacyCurtain(whoKey) {
    state.phase = "curtain";
    state.paintingWho = whoKey;
    const painter = whoKey === "A" ? playerA : playerB;
    const other = whoKey === "A" ? playerB : playerA;

    $("#curtain-step-tag").textContent = prefs.mode === "dual"
      ? `PRIVATE ATELIER · 第 ${whoKey === "A" ? "1 / 2" : "2 / 2"} 卷`
      : "PRIVATE ATELIER · 专属绘卷";
    $("#curtain-painter-name").textContent = painter;
    $("#curtain-btn-name").textContent = painter;
    $("#curtain-desc").textContent = `请 ${other} 暂时移开视线，切勿偷看。${painter} 所涂抹的琥珀试水区与翡翠畅行区，将在封卷后化作真假难辨的琥珀盲盒印记。`;
    $("#curtain-safe-word").textContent = prefs.safeWord;

    updateHeaderHUD();
    showStage("stage-curtain");
  }

  function enterPaintWorkbench() {
    AudioFX.ding();
    state.phase = "paint";
    state.activeBrush = "yellow";
    syncBrushUI();

    const scroll = state.scrolls[state.paintingWho];
    $("#paint-eyebrow").textContent = prefs.mode === "dual"
      ? `SCROLL ${state.paintingWho === "A" ? "I" : "II"} · 背屏私密涂抹`
      : "SOLO SCROLL · 背屏私密涂抹";
    $("#paint-heading").innerHTML = `<span class="gold-text">${esc(scroll.name)}</span> 的九大分区边界绘卷`;
    $("#paint-owner-seal").textContent = `执笔：${scroll.name}`;

    updateHeaderHUD();
    renderPaintWorkbench();
    showStage("stage-paint");
  }

  function syncBrushUI() {
    $$(".brush-pill").forEach((btn) => {
      const active = btn.dataset.brush === state.activeBrush;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function applyPaintToPart(part, cycleIfSame = false) {
    const scroll = state.scrolls[state.paintingWho];
    if (!scroll) return;
    const current = scroll.paint[part];
    const order = ["green", "yellow", "red"];
    if (cycleIfSame && current === state.activeBrush) {
      scroll.paint[part] = order[(order.indexOf(current) + 1) % order.length];
    } else {
      scroll.paint[part] = state.activeBrush;
    }
    AudioFX.tick();
    haptic(12);
    renderPaintWorkbench();
  }

  function renderPaintWorkbench() {
    const scroll = state.scrolls[state.paintingWho];
    if (!scroll) return;

    // 统计数量
    const counts = { green: 0, yellow: 0, red: 0 };
    ZONES.forEach((z) => {
      counts[scroll.paint[z.part]] = (counts[scroll.paint[z.part]] || 0) + 1;
    });
    $("#cnt-green").textContent = counts.green;
    $("#cnt-yellow").textContent = counts.yellow;
    $("#cnt-red").textContent = counts.red;

    const adviceEl = $("#paint-advice");
    if (counts.red >= 8) {
      adviceEl.textContent = "提示：当前猩红禁区较多，建议至少保留 2~3 处非禁区部位以便开启琥珀盲盒试水。";
    } else if (counts.yellow < 2) {
      adviceEl.textContent = `当前已选 ${counts.yellow} 处琥珀黄；封卷时系统将自动把部分翡翠绿伪装为盲盒印记，凑齐 3~4 枚试水印记。`;
    } else {
      adviceEl.textContent = `绝佳配比！已设 ${counts.yellow} 处神秘琥珀试水区与 ${counts.red} 处绝对禁区，悬念感拉满。`;
    }

    // 渲染人形 SVG
    const svgMount = $("#paint-svg-mount");
    svgMount.innerHTML = buildSilhouetteSVG(scroll.paint, "paint", scroll.key);
    $$(".svg-zone", svgMount).forEach((g) => {
      g.addEventListener("click", () => {
        applyPaintToPart(g.dataset.part, true);
      });
    });

    // 渲染右侧 9 张分区珠宝铭牌
    const labelMap = {
      green: "翡翠畅行",
      yellow: "琥珀盲盒",
      red: "猩红禁区",
    };
    const grid = $("#paint-zone-grid");
    grid.innerHTML = ZONES.map((z) => {
      const color = scroll.paint[z.part];
      return (
        `<button type="button" class="zone-paint-tile tile-${color}" data-part="${esc(z.part)}">` +
        `<div class="zone-tile-top">` +
        `<span class="zone-tile-name">${esc(z.part)}</span>` +
        `<span class="zone-lacquer-tag">${labelMap[color]}</span>` +
        `</div>` +
        `<span class="zone-tile-desc">${esc(z.hint)}</span>` +
        `</button>`
      );
    }).join("");

    $$(".zone-paint-tile", grid).forEach((tile) => {
      tile.addEventListener("click", () => {
        applyPaintToPart(tile.dataset.part, true);
      });
    });
  }

  function sealCurrentScroll() {
    const scroll = state.scrolls[state.paintingWho];
    if (!scroll) return;

    const nonRed = ZONES.filter((z) => scroll.paint[z.part] !== "red");
    if (nonRed.length === 0) {
      if (Biomech && Biomech.showModal) {
        Biomech.showModal(
          Biomech.cardHTML({
            icon: "warn",
            tag: "全锁提醒",
            tagCls: "tag-danger",
            title: "请至少留出 1 处非禁区部位",
            desc: "九大分区全部被涂成了「猩红锁」，无法生成任何琥珀试水盲盒哦。请至少将 1~3 处改为翡翠绿或琥珀黄。",
          }),
          [{ text: "返回调整", cls: "btn-gold", value: true }]
        );
      }
      return;
    }

    if (AudioFX.gavelSlam) AudioFX.gavelSlam();
    else AudioFX.ding();

    finalizeScrollSeals(scroll);

    if (prefs.mode === "dual" && state.paintingWho === "A") {
      openPrivacyCurtain("B");
      return;
    }

    enterTrialPhase();
  }

  /**
   * 生成第二幕盲盒印记：
   * - red -> 'red' (黑曜石铁链锁定)
   * - yellow -> 'mystery' (真琥珀试水盲盒)
   * - 若 yellow < 3，自动随机挑选若干 'green' 伪装成 bonus 'mystery' 盲盒，使总盲盒数达到 3~4 枚！
   */
  function finalizeScrollSeals(scroll) {
    const yellows = [];
    const greens = [];
    scroll.seals = {};

    ZONES.forEach((z) => {
      const c = scroll.paint[z.part];
      if (c === "red") {
        scroll.seals[z.part] = { status: "red", disguised: false };
      } else if (c === "yellow") {
        yellows.push(z.part);
        scroll.seals[z.part] = { status: "mystery", disguised: false };
      } else {
        greens.push(z.part);
        scroll.seals[z.part] = { status: "green", disguised: false };
      }
    });

    const targetMinSeals = Math.min(4, yellows.length + greens.length);
    if (yellows.length < 3 && greens.length > 0) {
      const need = Math.max(0, Math.min(greens.length, (targetMinSeals >= 3 ? 3 : targetMinSeals) - yellows.length));
      const bonusGreens = shuffle(greens).slice(0, need);
      bonusGreens.forEach((p) => {
        scroll.seals[p] = { status: "mystery", disguised: true };
      });
    }
  }

  /* ---------------- 第二幕：绘卷叠合与琥珀盲盒试水 ---------------- */
  function enterTrialPhase() {
    state.phase = "trial";
    // 首回合：双人模式下乙先拆甲的绘卷；若甲无盲盒则拆乙
    state.turnTarget = "A";
    if (countScrollSeals("A") === 0 && state.scrolls.B && countScrollSeals("B") > 0) {
      state.turnTarget = "B";
    }
    state.mobileViewWho = state.turnTarget;

    $("#trial-safe-word").textContent = prefs.safeWord;

    if (prefs.autoSync) {
      syncBoundariesToGlobal(true);
    } else {
      updateSyncButtonUI(false);
    }

    const tabs = $("#dual-scroll-tabs");
    const grid = $("#trial-scrolls-grid");
    if (prefs.mode === "dual" && state.scrolls.B) {
      tabs.hidden = false;
      $("#tab-scroll-a").textContent = `${playerA}的绘卷`;
      $("#tab-scroll-b").textContent = `${playerB}的绘卷`;
      grid.classList.remove("single-scroll");
    } else {
      tabs.hidden = true;
      grid.classList.add("single-scroll");
    }

    renderTrialStage();
    updateHeaderHUD();
    showStage("stage-trial");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function countScrollSeals(key) {
    const sc = state.scrolls[key];
    if (!sc) return 0;
    return ZONES.filter((z) => sc.seals[z.part]?.status === "mystery").length;
  }

  function countRemainingSeals() {
    return countScrollSeals("A") + (state.scrolls.B ? countScrollSeals("B") : 0);
  }

  function collectCombinedBlockedParts() {
    const set = new Set();
    ["A", "B"].forEach((k) => {
      const sc = state.scrolls[k];
      if (!sc) return;
      ZONES.forEach((z) => {
        if (sc.paint[z.part] === "red") set.add(z.part);
      });
    });
    return Array.from(set);
  }

  function collectCombinedWeakParts() {
    const set = new Set();
    ["A", "B"].forEach((k) => {
      const sc = state.scrolls[k];
      if (!sc) return;
      ZONES.forEach((z) => {
        if (sc.seals[z.part]?.status === "weak") set.add(z.part);
      });
    });
    return Array.from(set);
  }

  function syncBoundariesToGlobal(silent = false) {
    const blockedParts = collectCombinedBlockedParts();
    const weakParts = collectCombinedWeakParts();
    const payload = { blockedParts };
    if (weakParts.length > 0) payload.weakParts = weakParts;
    if (ProfileStore) {
      ProfileStore.saveShared(payload);
    }
    state.syncedGlobal = true;
    updateSyncButtonUI(true, blockedParts.length, weakParts.length);
    if (!silent) {
      AudioFX.success();
      haptic([18, 30, 24]);
    }
  }

  function updateSyncButtonUI(synced, blockedCount = 0, weakCount = 0) {
    const label = $("#sync-btn-label");
    if (synced) {
      label.textContent = `已同步全馆（禁区 ${blockedCount} 处${weakCount ? ` · 弱点 ${weakCount} 处` : ""}）`;
    } else {
      label.textContent = "一键同步禁区至全馆 9 款游戏";
    }
  }

  function renderTrialStage() {
    const totalRem = countRemainingSeals();
    if (totalRem === 0) {
      enterFinalePhase();
      return;
    }

    // 若当前目标卷已拆完，自动切到另一卷
    if (countScrollSeals(state.turnTarget) === 0 && state.scrolls.B) {
      state.turnTarget = state.turnTarget === "A" ? "B" : "A";
      state.mobileViewWho = state.turnTarget;
    }

    const victimScroll = state.scrolls[state.turnTarget];
    const ticklerName = state.turnTarget === "A" ? playerB : playerA;

    $("#trial-progress-tag").textContent = `AMBER UNBOXING · 尚余 ${totalRem} 枚盲盒印记待拆封`;
    $("#trial-turn-title").innerHTML =
      `轮到 <span class="gold-text">${esc(ticklerName)}</span> 挑选 ` +
      `<span class="gold-text">${esc(victimScroll.name)}</span> 绘卷上的一枚「? 琥珀盲盒印记」`;

    // 移动端双卷 Tab 同步
    $$("#dual-scroll-tabs .scroll-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.target === state.mobileViewWho);
    });

    const keys = prefs.mode === "dual" && state.scrolls.B ? ["A", "B"] : ["A"];
    const grid = $("#trial-scrolls-grid");

    grid.innerHTML = keys.map((k) => {
      const sc = state.scrolls[k];
      const isTurn = state.turnTarget === k;
      const actor = k === "A" ? playerB : playerA;
      const mobileHidden = keys.length === 2 && state.mobileViewWho !== k ? " mobile-hidden" : "";

      // 构建传给 SVG 的状态映射
      const svgMap = {};
      ZONES.forEach((z) => {
        const st = sc.seals[z.part].status;
        svgMap[z.part] = st === "green" ? "calm" : st;
      });

      const cardsHtml = ZONES.map((z) => {
        const seal = sc.seals[z.part];
        if (seal.status === "mystery") {
          return (
            `<button type="button" class="seal-chip is-mystery" data-owner="${k}" data-part="${esc(z.part)}">` +
            `<div class="seal-chip-head">` +
            `<span class="seal-part-name">${esc(z.part)}</span>` +
            `<span class="seal-badge">? 琥珀盲盒</span>` +
            `</div>` +
            `<span class="seal-sub">点击拆封 · ${prefs.trialSec}秒轻羽试水</span>` +
            `</button>`
          );
        }
        if (seal.status === "red") {
          return (
            `<div class="seal-chip is-red">` +
            `<div class="seal-chip-head">` +
            `<span class="seal-part-name">${esc(z.part)}</span>` +
            `<span class="seal-badge">黑曜石禁区</span>` +
            `</div>` +
            `<span class="seal-sub">绝对禁区 · 今晚严禁触碰</span>` +
            `</div>`
          );
        }
        if (seal.status === "weak") {
          return (
            `<div class="seal-chip is-weak">` +
            `<div class="seal-chip-head">` +
            `<span class="seal-part-name">${esc(z.part)}</span>` +
            `<span class="seal-badge">王牌弱点</span>` +
            `</div>` +
            `<span class="seal-sub">试水破防 · 已授免死护盾</span>` +
            `</div>`
          );
        }
        return (
          `<div class="seal-chip is-green">` +
          `<div class="seal-chip-head">` +
          `<span class="seal-part-name">${esc(z.part)}</span>` +
          `<span class="seal-badge">翡翠畅行</span>` +
          `</div>` +
          `<span class="seal-sub">坦然自在 · 畅行无阻</span>` +
          `</div>`
        );
      }).join("");

      return (
        `<article class="player-trial-board${isTurn ? " active-target" : ""}${mobileHidden}" data-board="${k}">` +
        `<div class="trial-board-head">` +
        `<div class="trial-owner-title">` +
        `<h3>${esc(sc.name)} 的边界绘卷</h3>` +
        (isTurn ? `<span class="target-turn-pill">请 ${esc(actor)} 拆印</span>` : "") +
        `</div>` +
        `<div class="owner-stats-row">` +
        `<span class="stat-gem-pill feather">勇气金羽 ×${sc.feathers}</span>` +
        `<span class="stat-gem-pill shield">免死护盾 ×${sc.shields}</span>` +
        `</div>` +
        `</div>` +
        `<div class="trial-board-body">` +
        `<div class="trial-svg-col">${buildSilhouetteSVG(svgMap, "trial", k)}</div>` +
        `<div class="seals-list">${cardsHtml}</div>` +
        `</div>` +
        `</article>`
      );
    }).join("");

    // 绑定点击拆封（无论点卡片还是点 SVG 上的盲盒分区均可拆封！）
    $$(".seal-chip.is-mystery", grid).forEach((btn) => {
      btn.addEventListener("click", () => {
        openAmberTrialCeremony(btn.dataset.owner, btn.dataset.part);
      });
    });
    $$(".svg-zone.state-mystery", grid).forEach((g) => {
      g.addEventListener("click", () => {
        openAmberTrialCeremony(g.dataset.owner, g.dataset.part);
      });
    });

    updateHeaderHUD();
  }

  /* ---------------- 琥珀盲盒试水仪式（5秒圆环轻羽计时 + 诚实裁定） ---------------- */
  function suggestGentlePosture(part) {
    if (Biomech && Biomech.filterCompatiblePostures) {
      const list = Biomech.filterCompatiblePostures({ fixedPart: part });
      const gentle = list.filter((p) => !/驷马|刑椅|吊起|束缚|足枷/.test(p));
      return pick(gentle.length ? gentle : list) || "自然舒适坐躺";
    }
    return part === "脚心" || part === "脚趾缝" ? "坐姿搭脚 / 平躺" : "自然放松坐卧";
  }

  async function openAmberTrialCeremony(ownerKey, part) {
    const scroll = state.scrolls[ownerKey];
    if (!scroll || scroll.seals[part]?.status !== "mystery") return;

    const victimName = scroll.name;
    const ticklerName = ownerKey === "A" ? playerB : playerA;
    const sealInfo = scroll.seals[part];
    const postureHint = suggestGentlePosture(part);

    if (AudioFX.foilScratch) AudioFX.foilScratch();
    AudioFX.ding();
    haptic(20);

    // 第一步：揭印准备弹窗
    const ready = await showLocalOrBiomechModal(
      `<div class="modal-emblem">${Biomech?.SVG_ICONS?.punish || ""}</div>` +
      `<span class="modal-tag tag-gamble">AMBER BLIND-BOX · 琥珀试水令</span>` +
      `<h2>拆封部位：【${esc(part)}】</h2>` +
      `<p class="modal-desc">请 <b>${esc(victimName)}</b> 放松身体，由 <b>${esc(ticklerName)}</b> 以<b>轻羽或指尖</b>在 <b>${esc(part)}</b> 温柔试水 <b>${prefs.trialSec} 秒</b>。</p>` +
      `<div class="trial-dial-box"><span class="trial-posture-tip">推荐自然姿态：${esc(postureHint)}</span></div>` +
      `<p class="modal-sub">安全约定：若喊出「${esc(prefs.safeWord)}」请立即停手</p>`,
      [
        { text: "暂缓拆封", cls: "btn-outline", value: false },
        { text: `触羽启计 · 开始 ${prefs.trialSec} 秒试水`, cls: "btn-gold", value: true },
      ]
    );
    if (!ready) return;

    // 第二步：仪式感圆环读秒倒计时
    await runCeremonialSecondsDial({
      seconds: prefs.trialSec,
      title: `轻羽试水 · 【${part}】`,
      desc: `${esc(ticklerName)} 正在轻柔试探 ${esc(victimName)} 的 <b>${esc(part)}</b>… 感受最真实的身体反应`,
    });

    // 第三步：受试者诚实裁定
    const disguisedNote = sealInfo.disguised
      ? `<p class="modal-sub">（小彩蛋：此印记实为系统随机伪装的翡翠惊喜印记，按真实感受裁定即可！）</p>`
      : `<p class="modal-sub">请将选择权交给刚刚受试的 <b>${esc(victimName)}</b> 诚实点击</p>`;

    const verdict = await showLocalOrBiomechModal(
      `<div class="modal-emblem">${Biomech?.SVG_ICONS?.shield || ""}</div>` +
      `<span class="modal-tag tag-reward">HONEST VERDICT · 体感裁定</span>` +
      `<h2>${esc(victimName)}，刚才的 ${prefs.trialSec} 秒感觉如何？</h2>` +
      `<p class="modal-desc">诚实面对身体的微颤——坦然过关可获<b>勇气金羽</b>，怕痒破防可获<b>免死护盾</b>与趣味破冰互动！</p>` +
      disguisedNote,
      [
        { text: "没那么怕 · 化为翡翠绿（+1 勇气金羽）", cls: "btn-success", value: "green" },
        { text: "太痒破防！· 标为王牌弱点（+1 免死护盾）", cls: "btn-danger", value: "weak" },
      ]
    );

    if (verdict === "weak") {
      scroll.seals[part].status = "weak";
      scroll.shields += 1;
      AudioFX.magic();
      haptic([24, 35, 30]);

      // 抽取一条不重复的轻松破冰提问
      let pool = ICEBREAKER_QUESTIONS.filter((q) => !state.usedQuestions.includes(q));
      if (!pool.length) {
        state.usedQuestions = [];
        pool = ICEBREAKER_QUESTIONS.slice();
      }
      const question = pick(pool);
      state.usedQuestions.push(question);

      const followAction = await showLocalOrBiomechModal(
        `<div class="modal-emblem">${Biomech?.SVG_ICONS?.interrogate || ""}</div>` +
        `<span class="modal-tag tag-mystery">ACE WEAKNESS · 王牌弱点破防</span>` +
        `<h2>【${esc(part)}】已烙印为王牌弱点！</h2>` +
        `<p class="modal-desc"><b>${esc(victimName)}</b> 获得 <b>+1 免死护盾</b>！请先回答下方破冰微醺提问，或自愿挑战 10 秒温柔加试：</p>` +
        `<div class="icebreaker-question-card">` +
        `<span class="iq-tag">ICEBREAKER QUESTION · 破冰真心话</span>` +
        `<p>“${esc(question)}”</p>` +
        `</div>`,
        [
          { text: "已坦诚作答 · 收下护盾过关", cls: "btn-gold", value: "pass" },
          { text: "心跳加码 · 10 秒轻柔加试（额外 +1 金羽）", cls: "btn-warn", value: "tease10" },
        ]
      );

      if (followAction === "tease10") {
        if (Biomech && Biomech.runTimer) {
          const res = await Biomech.runTimer({
            title: `王牌弱点加试 · 【${part}】`,
            desc: `请 ${esc(ticklerName)} 在 ${esc(victimName)} 的 <b>${esc(part)}</b> 轻柔游走 <b>10 秒</b>（撑住额外奖励 1 枚勇气金羽）！`,
            minutes: 10 / 60,
            failAddsMinutes: 0,
            canEarlyFinish: true,
            icon: "punish",
          });
          if (res && res.result !== "surrender") {
            scroll.feathers += 1;
          }
        } else {
          await runCeremonialSecondsDial({
            seconds: 10,
            title: `王牌弱点加试 · 【${part}】`,
            desc: `请 ${esc(ticklerName)} 在 ${esc(victimName)} 的 <b>${esc(part)}</b> 轻柔游走 10 秒！`,
          });
          scroll.feathers += 1;
        }
      }
    } else {
      scroll.seals[part].status = "green";
      scroll.feathers += 1;
      AudioFX.success();
    }

    if (prefs.autoSync || state.syncedGlobal) {
      syncBoundariesToGlobal(true);
    }

    // 轮换回合目标
    if (prefs.mode === "dual" && state.scrolls.B) {
      const nextKey = ownerKey === "A" ? "B" : "A";
      if (countScrollSeals(nextKey) > 0) {
        state.turnTarget = nextKey;
        state.mobileViewWho = nextKey;
      } else {
        state.turnTarget = ownerKey;
        state.mobileViewWho = ownerKey;
      }
    }

    renderTrialStage();
  }

  /* 丝滑 3s/5s/8s 精密圆环试水读秒仪 */
  function runCeremonialSecondsDial({ seconds, title, desc }) {
    return new Promise((resolve) => {
      const overlay = $("#modal-overlay");
      const modal = $("#modal");
      const circ = 2 * Math.PI * 82;

      modal.classList.remove("wide", "dex-modal");
      modal.innerHTML =
        `<div class="modal-emblem">${Biomech?.SVG_ICONS?.chrono || ""}</div>` +
        `<h2>${esc(title)}</h2>` +
        `<p class="modal-desc">${desc}</p>` +
        `<div class="chrono-wrap">` +
        `<svg class="chrono-svg" viewBox="0 0 184 184" aria-hidden="true">` +
        `<defs><linearGradient id="bsChronoGrad" x1="0%" y1="0%" x2="100%" y2="100%">` +
        `<stop offset="0%" stop-color="#faf0d7"/><stop offset="50%" stop-color="#e2a447"/><stop offset="100%" stop-color="#a67c32"/>` +
        `</linearGradient></defs>` +
        `<circle class="chrono-track" cx="92" cy="92" r="82"/>` +
        `<circle class="chrono-ticks" cx="92" cy="92" r="71"/>` +
        `<circle class="chrono-arc" id="bs-trial-arc" cx="92" cy="92" r="82" style="stroke:url(#bsChronoGrad);transition:none" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="0"/>` +
        `</svg>` +
        `<div class="timer-display" id="bs-trial-num">${seconds.toFixed(1)}s</div>` +
        `</div>` +
        `<p class="timer-status" id="bs-trial-status">轻羽试水中… 随时可按安全手势暂停</p>` +
        `<div class="modal-buttons">` +
        `<button type="button" class="btn btn-outline" id="bs-btn-early">提前结束试水</button>` +
        `</div>`;

      overlay.classList.add("active");

      const arcEl = $("#bs-trial-arc", modal);
      const numEl = $("#bs-trial-num", modal);
      const totalMs = seconds * 1000;
      const startTs = performance.now();
      let lastWholeSec = seconds;
      let stopped = false;
      let rafId = 0;

      function finish() {
        if (stopped) return;
        stopped = true;
        cancelAnimationFrame(rafId);
        AudioFX.ding();
        haptic([20, 40, 25]);
        overlay.classList.remove("active");
        resolve();
      }

      $("#bs-btn-early", modal).addEventListener("click", finish);

      function tickFrame(now) {
        if (stopped) return;
        const elapsed = now - startTs;
        const remMs = Math.max(0, totalMs - elapsed);
        const ratio = remMs / totalMs;

        numEl.textContent = (remMs / 1000).toFixed(1) + "s";
        arcEl.style.strokeDashoffset = (circ * (1 - ratio)).toFixed(2);

        const whole = Math.ceil(remMs / 1000);
        if (whole < lastWholeSec && whole > 0) {
          lastWholeSec = whole;
          AudioFX.tick();
        }

        if (remMs <= 0) {
          finish();
          return;
        }
        rafId = requestAnimationFrame(tickFrame);
      }

      rafId = requestAnimationFrame(tickFrame);
    });
  }

  function showLocalOrBiomechModal(html, buttons) {
    if (Biomech && Biomech.showModal) {
      return Biomech.showModal(html, buttons);
    }
    return new Promise((resolve) => {
      const overlay = $("#modal-overlay");
      const modal = $("#modal");
      modal.innerHTML = html;
      const wrap = document.createElement("div");
      wrap.className = "modal-buttons";
      buttons.forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn " + (b.cls || "btn-gold");
        btn.innerHTML = b.text;
        btn.addEventListener("click", () => {
          AudioFX.tick();
          overlay.classList.remove("active");
          resolve(b.value);
        });
        wrap.appendChild(btn);
      });
      modal.appendChild(wrap);
      overlay.classList.add("active");
    });
  }

  /* ---------------- 终幕：《今夜敏感度与边界契约书》 & 加冕 ---------------- */
  function computeWinnerSummary() {
    const scA = state.scrolls.A;
    const scB = state.scrolls.B;

    if (!scB) {
      // 单人受试绘卷模式
      const totalPts = scA.feathers + scA.shields;
      return {
        winnerName: scA.feathers >= scA.shields ? playerA : playerB,
        headline: scA.feathers >= scA.shields
          ? `定力桂冠归属：${playerA}（斩获 ${scA.feathers} 枚勇气金羽 · ${scA.shields} 枚坦诚护盾）`
          : `探秘主宰归属：${playerB}（成功试探出 ${scA.shields} 处王牌敏感弱点！）`,
        desc: `${playerA} 已完成九大敏感分区绘卷拆封（总收获 ${totalPts} 枚秘境徽记）。今夜契约犒赏：「${prefs.winReward}」！`,
      };
    }

    const scoreA = scA.feathers * 2 + scA.shields;
    const scoreB = scB.feathers * 2 + scB.shields;
    if (scoreA > scoreB) {
      return {
        winnerName: playerA,
        headline: `今夜绘卷桂冠赢家：${playerA}`,
        desc: `${playerA} 收获勇气金羽 ×${scA.feathers}、免死护盾 ×${scA.shields}，力压 ${playerB}（金羽 ×${scB.feathers}、护盾 ×${scB.shields}）夺得契约桂冠！`,
      };
    }
    if (scoreB > scoreA) {
      return {
        winnerName: playerB,
        headline: `今夜绘卷桂冠赢家：${playerB}`,
        desc: `${playerB} 收获勇气金羽 ×${scB.feathers}、免死护盾 ×${scB.shields}，力压 ${playerA}（金羽 ×${scA.feathers}、护盾 ×${scA.shields}）夺得契约桂冠！`,
      };
    }
    return {
      winnerName: `${playerA} & ${playerB}`,
      headline: `双生默契平局 · 共同加冕（${playerA} & ${playerB}）`,
      desc: `双方勇气与坦诚分毫不差（${playerA}：羽×${scA.feathers}/盾×${scA.shields} ｜ ${playerB}：羽×${scB.feathers}/盾×${scB.shields}），今夜共同享用契约犒赏！`,
    };
  }

  function enterFinalePhase() {
    state.phase = "finale";
    AudioFX.fanfare();
    if (Biomech && Biomech.launchConfetti) {
      Biomech.launchConfetti();
    }

    if (prefs.autoSync || state.syncedGlobal) {
      syncBoundariesToGlobal(true);
    }

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
    $("#cert-meta-line").textContent = `立约人：${playerA} & ${playerB} ｜ 试水尺度：${prefs.trialSec} 秒 ｜ 契约印鉴：${dateStr}`;

    const keys = prefs.mode === "dual" && state.scrolls.B ? ["A", "B"] : ["A"];
    const pGrid = $("#cert-players-grid");
    pGrid.classList.toggle("single-col", keys.length === 1);

    pGrid.innerHTML = keys.map((k) => {
      const sc = state.scrolls[k];
      const weaks = ZONES.filter((z) => sc.seals[z.part].status === "weak").map((z) => z.part);
      const greens = ZONES.filter((z) => sc.seals[z.part].status === "green").map((z) => z.part);
      const reds = ZONES.filter((z) => sc.seals[z.part].status === "red").map((z) => z.part);

      const renderTags = (arr, clsName, emptyText) => (
        arr.length
          ? arr.map((p) => `<span class="cert-tag ${clsName}">${esc(p)}</span>`).join("")
          : `<span class="cert-tag none">${emptyText}</span>`
      );

      return (
        `<div class="cert-player-card">` +
        `<div class="cert-player-top">` +
        `<h3>${esc(sc.name)} 的身体契约图谱</h3>` +
        `<div class="owner-stats-row">` +
        `<span class="stat-gem-pill feather">金羽 ×${sc.feathers}</span>` +
        `<span class="stat-gem-pill shield">护盾 ×${sc.shields}</span>` +
        `</div>` +
        `</div>` +
        `<div class="cert-tier-row">` +
        `<span class="cert-tier-label">王牌敏感弱点（一触破防）</span>` +
        `<div class="cert-tags">${renderTags(weaks, "weak", "本次未测出破防弱点")}</div>` +
        `</div>` +
        `<div class="cert-tier-row">` +
        `<span class="cert-tier-label">翡翠畅行绿洲（自在安全区）</span>` +
        `<div class="cert-tags">${renderTags(greens, "green", "无")}</div>` +
        `</div>` +
        `<div class="cert-tier-row">` +
        `<span class="cert-tier-label">猩红黑曜石禁区（今夜严禁触碰）</span>` +
        `<div class="cert-tags">${renderTags(reds, "red", "零禁区全开放")}</div>` +
        `</div>` +
        `</div>`
      );
    }).join("");

    const winInfo = computeWinnerSummary();
    $("#cert-winner-box").innerHTML =
      `<h4>${esc(winInfo.headline)}</h4>` +
      `<p>${esc(winInfo.desc)}<br><b>今夜犒赏约定：${esc(prefs.winReward)}</b></p>`;

    refreshFinaleSyncStrip();
    updateHeaderHUD();
    showStage("stage-finale");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refreshFinaleSyncStrip() {
    const blocked = collectCombinedBlockedParts();
    const weak = collectCombinedWeakParts();
    if (state.syncedGlobal) {
      $("#cert-sync-headline").textContent = "已写入沙龙全局档案（全馆 9 款游戏实时生效）";
      $("#cert-sync-detail").textContent = `已同步禁区 ${blocked.length} 处（${blocked.join("、") || "无"}）· 王牌弱点 ${weak.length} 处（${weak.join("、") || "无"}）。`;
      $("#btn-finale-sync").textContent = "重新刷新同步";
    } else {
      $("#cert-sync-headline").textContent = "尚未同步至沙龙全局档案";
      $("#cert-sync-detail").textContent = "点击右侧按钮即可将本局禁区与王牌弱点一键写入全局通行证。";
      $("#btn-finale-sync").textContent = "一键写入全局档案";
    }
  }

  function triggerVictoryModal() {
    const winInfo = computeWinnerSummary();
    if (Biomech && Biomech.showVictory) {
      Biomech.showVictory({
        title: winInfo.headline,
        desc: esc(winInfo.desc),
        winReward: prefs.winReward,
        replayText: "重新绘卷再来一局",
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
    state.phase = "setup";
    $("#screen-game").classList.remove("active");
    $("#screen-setup").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents() {
    ["#input-player-a", "#input-player-b", "#input-safe-word", "#input-win-reward"].forEach((sel) => {
      $(sel).addEventListener("input", refreshSetupSummary);
      $(sel).addEventListener("change", persistSetupSettings);
    });
    $("#input-auto-sync").addEventListener("change", persistSetupSettings);

    $("#btn-swap-names").addEventListener("click", () => {
      AudioFX.tick();
      const a = $("#input-player-a").value;
      $("#input-player-a").value = $("#input-player-b").value;
      $("#input-player-b").value = a;
      persistSetupSettings();
    });

    $$("#mode-selector .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setModeUI(btn.dataset.mode);
        persistSetupSettings();
      });
    });

    $$("#duration-selector .opt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        setDurationUI(Number(btn.dataset.sec));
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

    $("#btn-unlock-curtain").addEventListener("click", enterPaintWorkbench);

    $$(".brush-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioFX.tick();
        state.activeBrush = btn.dataset.brush;
        syncBrushUI();
      });
    });

    $("#btn-paint-inspire").addEventListener("click", () => {
      const scroll = state.scrolls[state.paintingWho];
      if (!scroll) return;
      AudioFX.magic();
      const parts = shuffle(ZONES.map((z) => z.part));
      parts.forEach((p, idx) => {
        if (idx === 0) scroll.paint[p] = "red";
        else if (idx <= 4) scroll.paint[p] = "yellow";
        else scroll.paint[p] = "green";
      });
      renderPaintWorkbench();
    });

    $("#btn-paint-emerald").addEventListener("click", () => {
      const scroll = state.scrolls[state.paintingWho];
      if (!scroll) return;
      AudioFX.tick();
      ZONES.forEach((z) => { scroll.paint[z.part] = "green"; });
      renderPaintWorkbench();
    });

    $("#btn-seal-scroll").addEventListener("click", sealCurrentScroll);

    $("#btn-sync-blocked").addEventListener("click", () => {
      syncBoundariesToGlobal(false);
    });

    $$("#dual-scroll-tabs .scroll-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        AudioFX.tick();
        state.mobileViewWho = tab.dataset.target;
        renderTrialStage();
      });
    });

    $("#btn-finale-sync").addEventListener("click", () => {
      syncBoundariesToGlobal(false);
      refreshFinaleSyncStrip();
    });

    $("#btn-crown-ceremony").addEventListener("click", () => {
      AudioFX.tick();
      triggerVictoryModal();
    });

    $("#btn-replay-scroll").addEventListener("click", () => {
      AudioFX.tick();
      returnToSetup();
    });
  }

  /* ---------------- 启动 ---------------- */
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
