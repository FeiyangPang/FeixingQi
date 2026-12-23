"use strict";

/* ==========================================================================
 *  LA PLUME D'OR · GRAND SALON — Root Lobby Controller
 *  - Live Stardust & Silk Bokeh Canvas + Astrolabe Atmosphere
 *  - Desktop Cursor Metallic Border Spotlight & 3D Specular Card Tilt
 *  - Category Filter Capsules + Recent Games Badge Sync
 *  - Two-Step Luxury Intro Preview Sheet (选游戏看简介 -> 步入陈设厅 -> 开局)
 *  - Global Profile Concierge Drawer (LaPlume.ProfileStore 9-Game Sync)
 * ========================================================================== */

(function () {
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };

  const FALLBACK_BODY_PARTS = [
    "腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"
  ];

  const FALLBACK_TOOLS = [
    { name: "手指", cruelty: 1 },
    { name: "羽毛", cruelty: 1 },
    { name: "毛刷", cruelty: 2 },
    { name: "气垫梳", cruelty: 3 },
    { name: "撸猫手套", cruelty: 3 },
    { name: "电动牙刷", cruelty: 3 }
  ];

  const FALLBACK_POSTURES = [
    "趴着", "跪坐", "平躺", "站立双手吊起", "驷马束缚", "大字束缚", "足枷", "刑椅",
    "抱头仰躺", "俯卧跷脚", "靠墙半蹲", "盘腿合十", "坐姿悬脚", "反坐椅背",
    "跪趴猫式", "抱膝团球", "双膝夹枕", "仰卧倒挂", "贴墙举手", "翘腿搭脚",
    "蒙眼平躺", "戴耳机失聪", "丝巾轻系腕", "背手端坐", "丝带并踝", "侧卧紧抱枕"
  ];

  const FALLBACK_ULTIMATE = "由司刑者任选最残忍的 2 件器具，在全身最怕痒的部位连续施刑 8 分钟（期间求饶无效）！";
  const CRUELTY_ROMAN = { 1: "I", 2: "II", 3: "III" };

  function esc(str) {
    if (window.LaPlume && window.LaPlume.Biomech && typeof window.LaPlume.Biomech.esc === "function") {
      return window.LaPlume.Biomech.esc(str);
    }
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function getBodyParts() {
    const bm = window.LaPlume && window.LaPlume.Biomech;
    return (bm && Array.isArray(bm.BODY_PARTS) && bm.BODY_PARTS.length)
      ? bm.BODY_PARTS.slice()
      : FALLBACK_BODY_PARTS.slice();
  }

  function getDefaultTools() {
    const bm = window.LaPlume && window.LaPlume.Biomech;
    const src = (bm && Array.isArray(bm.DEFAULT_TOOLS) && bm.DEFAULT_TOOLS.length)
      ? bm.DEFAULT_TOOLS
      : FALLBACK_TOOLS;
    return src.map(function (t) { return { name: t.name, cruelty: Number(t.cruelty) || 1 }; });
  }

  function getDefaultPostures() {
    const bm = window.LaPlume && window.LaPlume.Biomech;
    return (bm && Array.isArray(bm.DEFAULT_POSTURES) && bm.DEFAULT_POSTURES.length)
      ? bm.DEFAULT_POSTURES.slice()
      : FALLBACK_POSTURES.slice();
  }

  /* ---------------- Audio Helper ---------------- */
  function playSfx(method) {
    try {
      const fx = window.LaPlume && window.LaPlume.AudioFX;
      if (fx && typeof fx[method] === "function") {
        fx[method]();
      }
    } catch (e) {}
  }

  /* ---------------- Shared Profile Access ---------------- */
  const LOCAL_FALLBACK_KEY = "laplume_shared_profile_v1";

  function normalizeProfile(raw) {
    const p = raw && typeof raw === "object" ? raw : {};
    const tools = Array.isArray(p.tools) && p.tools.length
      ? p.tools.map(function (t) {
          return {
            name: String(t.name || "").trim() || "手指",
            cruelty: Math.min(3, Math.max(1, Number(t.cruelty) || 1))
          };
        })
      : getDefaultTools();
    const postures = Array.isArray(p.postures) && p.postures.length
      ? p.postures.map(function (s) { return String(s || "").trim(); }).filter(Boolean)
      : getDefaultPostures();
    const validParts = getBodyParts();
    const blockedParts = Array.isArray(p.blockedParts)
      ? p.blockedParts.filter(function (part) { return validParts.indexOf(part) !== -1; })
      : [];
    const recentGames = Array.isArray(p.recentGames)
      ? p.recentGames.filter(function (slug) { return typeof slug === "string" && slug.length > 0; })
      : [];

    return {
      victim: String(p.victim || "").trim() || "宝贝",
      master: String(p.master || "").trim() || "主人",
      tools: tools,
      postures: postures,
      blockedParts: blockedParts,
      massager: typeof p.massager === "boolean" ? p.massager : true,
      spank: typeof p.spank === "boolean" ? p.spank : false,
      soundEnabled: typeof p.soundEnabled === "boolean" ? p.soundEnabled : true,
      ultimate: typeof p.ultimate === "string" && p.ultimate.trim() ? p.ultimate.trim() : FALLBACK_ULTIMATE,
      recentGames: recentGames
    };
  }

  function loadProfile() {
    const store = window.LaPlume && window.LaPlume.ProfileStore;
    if (store && typeof store.loadShared === "function") {
      return normalizeProfile(store.loadShared());
    }
    try {
      const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
      if (raw) return normalizeProfile(JSON.parse(raw));
    } catch (e) {}
    return normalizeProfile({});
  }

  function saveProfile(partial) {
    const store = window.LaPlume && window.LaPlume.ProfileStore;
    if (store && typeof store.saveShared === "function") {
      store.saveShared(partial);
      return loadProfile();
    }
    const merged = Object.assign({}, loadProfile(), partial);
    try {
      localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(merged));
    } catch (e) {}
    return normalizeProfile(merged);
  }

  /* ---------------- Toast Notification ---------------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#salon-toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2400);
  }

  /* ---------------- 1. Grand Salon Stardust & Silk Bokeh Canvas ---------------- */
  function initLobbyCanvas() {
    const canvas = $("#lobby-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetPX = 0;
    let targetPY = 0;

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

    if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("pointermove", function (e) {
        targetPX = (e.clientX / Math.max(1, w) - 0.5) * 18;
        targetPY = (e.clientY / Math.max(1, h) - 0.5) * 14;
      }, { passive: true });
    }

    const moteCount = w < 640 ? 28 : 54;
    const bokehCount = w < 640 ? 5 : 9;

    const bokehPalettes = [
      "212, 175, 106",
      "237, 212, 155",
      "46, 168, 126",
      "196, 54, 86",
      "158, 118, 235"
    ];

    const bokehs = Array.from({ length: bokehCount }, function (_, idx) {
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 70 + Math.random() * 110,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.1,
        phase: Math.random() * Math.PI * 2,
        speed: 0.003 + Math.random() * 0.004,
        rgb: bokehPalettes[idx % bokehPalettes.length]
      };
    });

    const motes = Array.from({ length: moteCount }, function () {
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.65 + Math.random() * 1.85,
        vy: 0.12 + Math.random() * 0.32,
        vx: (Math.random() - 0.5) * 0.18,
        phase: Math.random() * Math.PI * 2,
        speed: 0.009 + Math.random() * 0.016,
        depth: 0.4 + Math.random() * 0.9
      };
    });

    function renderFrame() {
      if (document.hidden) {
        if (!reducedMotion) requestAnimationFrame(renderFrame);
        return;
      }

      pointerX += (targetPX - pointerX) * 0.05;
      pointerY += (targetPY - pointerY) * 0.05;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < bokehs.length; i++) {
        const b = bokehs[i];
        b.phase += b.speed;
        if (!reducedMotion) {
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < -b.r) b.x = w + b.r;
          if (b.x > w + b.r) b.x = -b.r;
          if (b.y < -b.r) b.y = h + b.r;
          if (b.y > h + b.r) b.y = -b.r;
        }
        const bx = b.x + pointerX * 0.45;
        const by = b.y + pointerY * 0.45;
        const alpha = 0.025 + 0.022 * (0.5 + 0.5 * Math.sin(b.phase));
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, b.r);
        g.addColorStop(0, "rgba(" + b.rgb + ", " + alpha.toFixed(4) + ")");
        g.addColorStop(1, "rgba(" + b.rgb + ", 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let j = 0; j < motes.length; j++) {
        const m = motes[j];
        m.phase += m.speed;
        if (!reducedMotion) {
          m.y -= m.vy;
          m.x += m.vx + Math.sin(m.phase) * 0.13;
          if (m.y < -14) {
            m.y = h + 14;
            m.x = Math.random() * w;
          }
          if (m.x < -14) m.x = w + 14;
          if (m.x > w + 14) m.x = -14;
        }
        const mx = m.x + pointerX * m.depth;
        const my = m.y + pointerY * m.depth;
        const alpha = 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(m.phase));
        const glowR = m.r * 3.4;
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, glowR);
        g.addColorStop(0, "rgba(255, 243, 204, " + alpha.toFixed(3) + ")");
        g.addColorStop(0.45, "rgba(212, 175, 106, " + (alpha * 0.42).toFixed(3) + ")");
        g.addColorStop(1, "rgba(212, 175, 106, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) requestAnimationFrame(renderFrame);
    }

    renderFrame();
  }

  /* ---------------- 2. Global Salon Pass Bar & Sound State ---------------- */
  function countActiveTools(profile) {
    return profile.tools.length + (profile.massager ? 1 : 0) + (profile.spank ? 1 : 0);
  }

  function renderSalonPassBar() {
    const profile = loadProfile();
    const sumEl = $("#pass-summary-text");
    if (sumEl) {
      const toolTotal = countActiveTools(profile);
      const postureTotal = profile.postures.length;
      const blockedTotal = profile.blockedParts.length;
      const blockedCls = blockedTotal > 0 ? "pass-ruby" : "pass-hl";
      sumEl.innerHTML =
        "执骰/受试：<span class=\"pass-hl\">" + esc(profile.victim) + "</span>" +
        " × 司刑：<span class=\"pass-hl\">" + esc(profile.master) + "</span>" +
        " <span class=\"pass-sep\">｜</span> 器具 <span class=\"pass-hl\">" + toolTotal + "</span> 件" +
        " <span class=\"pass-sep\">｜</span> 姿态 <span class=\"pass-hl\">" + postureTotal + "</span> 种" +
        " <span class=\"pass-sep\">｜</span> 禁区 <span class=\"" + blockedCls + "\">" + blockedTotal + "</span> 处";
    }

    syncSoundButtonUI(profile);
    updateRecentFilterPill(profile);
  }

  function syncSoundButtonUI(profile) {
    const btn = $("#btn-lobby-sound");
    if (!btn) return;
    const fx = window.LaPlume && window.LaPlume.AudioFX;
    let enabled = profile ? profile.soundEnabled : true;
    if (fx && typeof fx.enabled === "boolean") {
      enabled = fx.enabled;
    }
    btn.setAttribute("data-sound", enabled ? "on" : "off");
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    btn.title = enabled ? "全局音效：已开启（点击静音）" : "全局音效：已静音（点击开启）";
  }

  function initSoundButton() {
    const profile = loadProfile();
    const fx = window.LaPlume && window.LaPlume.AudioFX;
    if (fx) {
      let hasSavedSound = false;
      try {
        hasSavedSound = localStorage.getItem("laplume_sound_v1") !== null;
      } catch (e) {}
      if (!hasSavedSound && typeof fx.setEnabled === "function") {
        fx.setEnabled(profile.soundEnabled);
      }
    }
    syncSoundButtonUI(profile);

    const btn = $("#btn-lobby-sound");
    if (!btn) return;
    btn.addEventListener("click", function () {
      let nextState = btn.getAttribute("data-sound") !== "on";
      if (fx && typeof fx.toggle === "function") {
        const res = fx.toggle();
        nextState = typeof res === "boolean" ? res : Boolean(fx.enabled);
      } else if (fx && typeof fx.setEnabled === "function") {
        fx.setEnabled(nextState);
      }
      saveProfile({ soundEnabled: nextState });
      syncSoundButtonUI({ soundEnabled: nextState });
      if (nextState) playSfx("ding");
      showToast(nextState ? "已开启全馆拟真音效" : "已切换为全馆静音模式");
    });
  }

  /* ---------------- 3. Filter Capsules & 9-Card Gallery ---------------- */
  const GAMES = Array.isArray(window.LAPLUME_GAMES) ? window.LAPLUME_GAMES : [];
  let currentFilter = "all";

  function gameMatchesFilter(game, filterKey, recentSlugs) {
    if (!filterKey || filterKey === "all") return true;
    if (filterKey === "recent") return recentSlugs.indexOf(game.slug) !== -1;
    const inCategories = Array.isArray(game.categories) && game.categories.indexOf(filterKey) !== -1;
    const inTags = Array.isArray(game.tags) && game.tags.indexOf(filterKey) !== -1;
    return inCategories || inTags;
  }

  function getFilteredGames() {
    const recentSlugs = loadProfile().recentGames;
    return GAMES.filter(function (g) {
      return gameMatchesFilter(g, currentFilter, recentSlugs);
    });
  }

  function initFilterCounts() {
    $$("[data-count-for]").forEach(function (badge) {
      const cat = badge.getAttribute("data-count-for");
      const count = GAMES.filter(function (g) { return gameMatchesFilter(g, cat, []); }).length;
      badge.textContent = String(count);
    });
  }

  function updateRecentFilterPill(profile) {
    const pill = $("#filter-recent-pill");
    const countEl = $("#recent-pill-count");
    if (!pill || !countEl) return;
    const validRecent = (profile.recentGames || []).filter(function (slug) {
      return GAMES.some(function (g) { return g.slug === slug; });
    });
    if (validRecent.length > 0) {
      pill.hidden = false;
      countEl.textContent = String(validRecent.length);
    } else {
      pill.hidden = true;
      if (currentFilter === "recent") {
        setActiveFilter("all");
      }
    }
  }

  function setActiveFilter(filterKey) {
    currentFilter = filterKey;
    $$("#filter-capsules .filter-pill").forEach(function (btn) {
      const active = btn.getAttribute("data-filter") === filterKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderGallery();
  }

  function bindCardSpotlightAndTilt(card) {
    const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer) return;

    card.addEventListener("pointermove", function (e) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty("--mx", x.toFixed(1) + "px");
      card.style.setProperty("--my", y.toFixed(1) + "px");

      if (!reduced && rect.width > 0 && rect.height > 0) {
        const nx = (x / rect.width) - 0.5;
        const ny = (y / rect.height) - 0.5;
        const rx = (-ny * 6.4).toFixed(2) + "deg";
        const ry = (nx * 6.8).toFixed(2) + "deg";
        card.classList.add("is-tilting");
        card.style.setProperty("--rx", rx);
        card.style.setProperty("--ry", ry);
      }
    });

    card.addEventListener("pointerleave", function () {
      card.classList.remove("is-tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  }

  function renderGallery() {
    const gallery = $("#games-gallery");
    if (!gallery) return;

    const profile = loadProfile();
    const recentSlugs = profile.recentGames || [];
    const list = getFilteredGames();

    if (!list.length) {
      gallery.innerHTML = "<div class=\"gallery-empty\">当前分类暂无典藏记录，点击「全部典藏 · 9」浏览全馆。</div>";
      return;
    }

    gallery.innerHTML = list.map(function (game, idx) {
      const isRecent = recentSlugs.indexOf(game.slug) !== -1;
      const artSvg = typeof window.renderLaPlumeGameArt === "function"
        ? window.renderLaPlumeGameArt(game, "card")
        : (game.artworkSvg || "");
      const tagsHtml = (game.tags || []).map(function (tag) {
        return "<span class=\"card-tag\">" + esc(tag) + "</span>";
      }).join("");

      return (
        "<article class=\"game-card\" tabindex=\"0\" role=\"button\" " +
          "data-slug=\"" + esc(game.slug) + "\" " +
          "aria-label=\"查看 " + esc(game.title) + " 玩法简介与开局入口\" " +
          "style=\"--card-accent:" + esc(game.accent || "#d4af6a") + ";" +
          "--card-accent-rgb:" + esc(game.accentRgb || "212, 175, 106") + ";" +
          "--card-jewel-rgb:" + esc(game.jewelRgb || "46, 168, 126") + ";" +
          "animation-delay:" + (idx * 42) + "ms\">" +

          "<div class=\"card-art-stage\">" +
            "<div class=\"card-top-badges\">" +
              "<div class=\"card-badge-left\">" +
                "<span class=\"roman-medallion\">NO. " + esc(game.roman) + "</span>" +
                (isRecent ? "<span class=\"recent-ribbon\">★ 最近常玩</span>" : "") +
              "</div>" +
              "<a class=\"card-quick-jump\" href=\"" + esc(game.path) + "\" " +
                "title=\"熟客直达陈设厅开局\" aria-label=\"直达 " + esc(game.shortTitle || game.title) + " 陈设厅\">" +
                "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">" +
                  "<line x1=\"7\" y1=\"17\" x2=\"17\" y2=\"7\"/>" +
                  "<polyline points=\"8 7 17 7 17 16\"/>" +
                "</svg>" +
              "</a>" +
            "</div>" +
            "<div class=\"card-svg-wrap\">" + artSvg + "</div>" +
          "</div>" +

          "<div class=\"card-body\">" +
            "<p class=\"card-en-kicker\">" + esc(game.enTitle || "LA PLUME D'OR") + "</p>" +
            "<h2 class=\"card-title\">" + esc(game.title) + "</h2>" +
            "<div class=\"card-tags\">" + tagsHtml + "</div>" +
            "<p class=\"card-desc\">" + esc(game.summary) + "</p>" +
            "<div class=\"card-footer\">" +
              "<span class=\"card-meta\">" + esc(game.duration || "10–25 分钟") + " · " + esc(game.players || "双人互动") + "</span>" +
              "<span class=\"card-cta-hint\">品鉴简介 →</span>" +
            "</div>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    $$(".game-card", gallery).forEach(function (card) {
      bindCardSpotlightAndTilt(card);

      const quickLink = $(".card-quick-jump", card);
      if (quickLink) {
        quickLink.addEventListener("click", function (e) {
          e.stopPropagation();
          playSfx("tick");
        });
      }

      card.addEventListener("click", function () {
        const slug = card.getAttribute("data-slug");
        openIntroSheet(slug, card);
      });

      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          if (e.target && e.target.classList && e.target.classList.contains("card-quick-jump")) return;
          e.preventDefault();
          openIntroSheet(card.getAttribute("data-slug"), card);
        }
      });
    });
  }

  /* ---------------- 4. Two-Step Luxury Intro Preview Sheet ---------------- */
  let activeIntroSlug = null;
  let lastTriggerEl = null;

  function updateModalBodyLock() {
    const introOpen = !$("#intro-sheet-overlay").hidden;
    const profOpen = !$("#profile-modal-overlay").hidden;
    document.body.classList.toggle("modal-locked", introOpen || profOpen);
  }

  function populateIntroSheet(game) {
    if (!game) return;
    activeIntroSlug = game.slug;

    const sheet = $("#intro-sheet");
    if (sheet) {
      sheet.style.setProperty("--sheet-accent-rgb", game.accentRgb || "212, 175, 106");
      sheet.style.setProperty("--sheet-jewel-rgb", game.jewelRgb || "46, 168, 126");
    }

    $("#intro-roman").textContent = "NO. " + game.roman;
    $("#intro-en-title").textContent = game.enTitle || "LA PLUME D'OR";
    $("#intro-title").textContent = game.title;
    $("#intro-duration").textContent = game.duration || "10–20 分钟";
    $("#intro-players").textContent = game.players || "双人互动";
    $("#intro-intensity").textContent = game.intensity || "层层递进";

    const artStage = $("#intro-art-stage");
    if (artStage) {
      artStage.innerHTML = typeof window.renderLaPlumeGameArt === "function"
        ? window.renderLaPlumeGameArt(game, "modal")
        : (game.artworkSvg || "");
    }

    const tagsEl = $("#intro-tags");
    if (tagsEl) {
      tagsEl.innerHTML = (game.tags || []).map(function (t) {
        return "<span class=\"card-tag\">" + esc(t) + "</span>";
      }).join("");
    }

    const intro = game.intro || {};
    $("#intro-gameplay").textContent = intro.gameplay || game.summary;
    $("#intro-thrill").textContent = intro.thrill || "";
    $("#intro-reward").textContent = intro.audienceAndReward || "";

    const profile = loadProfile();
    const blockedInfo = profile.blockedParts.length
      ? ("已屏蔽禁区：" + profile.blockedParts.join("、"))
      : "当前无禁区屏蔽";
    $("#intro-profile-whisper").textContent =
      "已携全局名帖：" + profile.victim + " × " + profile.master +
      " ｜ 器具 " + countActiveTools(profile) + " 件 ｜ " + blockedInfo;

    const enterBtn = $("#intro-enter-btn");
    if (enterBtn) {
      enterBtn.setAttribute("href", game.path);
    }
  }

  function openIntroSheet(slug, triggerEl) {
    const game = GAMES.find(function (g) { return g.slug === slug; });
    if (!game) return;
    lastTriggerEl = triggerEl || document.activeElement;
    playSfx("tick");
    populateIntroSheet(game);

    const overlay = $("#intro-sheet-overlay");
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    updateModalBodyLock();

    const scrollBody = $(".intro-scroll-body", overlay);
    if (scrollBody) scrollBody.scrollTop = 0;

    const enterBtn = $("#intro-enter-btn");
    if (enterBtn) enterBtn.focus({ preventScroll: true });
  }

  function closeIntroSheet() {
    const overlay = $("#intro-sheet-overlay");
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    activeIntroSlug = null;
    updateModalBodyLock();
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus({ preventScroll: true });
    }
  }

  function stepIntroGame(delta) {
    const list = getFilteredGames();
    const pool = list.length ? list : GAMES;
    if (!pool.length) return;
    const idx = pool.findIndex(function (g) { return g.slug === activeIntroSlug; });
    const nextIdx = (idx + delta + pool.length) % pool.length;
    playSfx("tick");
    populateIntroSheet(pool[nextIdx]);
  }

  function initIntroSheetEvents() {
    const overlay = $("#intro-sheet-overlay");
    if (!overlay) return;

    $("#btn-close-intro").addEventListener("click", closeIntroSheet);
    $("#btn-intro-prev").addEventListener("click", function () { stepIntroGame(-1); });
    $("#btn-intro-next").addEventListener("click", function () { stepIntroGame(1); });

    $("#intro-enter-btn").addEventListener("click", function () {
      playSfx("ding");
    });

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeIntroSheet();
    });
  }

  /* ---------------- 5. Global Profile Concierge Drawer ---------------- */
  let draftProfile = null;
  let profileTriggerEl = null;

  function renderDraftBlockedParts() {
    const grid = $("#prof-blocked-grid");
    const badge = $("#prof-blocked-badge");
    if (!grid || !draftProfile) return;

    const parts = getBodyParts();
    const blocked = draftProfile.blockedParts;
    if (badge) {
      badge.textContent = "禁区 " + blocked.length + " 处";
    }

    grid.innerHTML = parts.map(function (part) {
      const isBlocked = blocked.indexOf(part) !== -1;
      return (
        "<button type=\"button\" class=\"part-zone-pill" + (isBlocked ? " is-blocked" : "") + "\" " +
          "data-part=\"" + esc(part) + "\" aria-pressed=\"" + (isBlocked ? "true" : "false") + "\">" +
          "<span>" + esc(part) + "</span>" +
          "<span class=\"part-zone-status\">" + (isBlocked ? "禁区屏蔽" : "畅行") + "</span>" +
        "</button>"
      );
    }).join("");

    $$(".part-zone-pill", grid).forEach(function (btn) {
      btn.addEventListener("click", function () {
        const part = btn.getAttribute("data-part");
        const idx = draftProfile.blockedParts.indexOf(part);
        if (idx !== -1) {
          draftProfile.blockedParts.splice(idx, 1);
          playSfx("tick");
        } else {
          if (draftProfile.blockedParts.length >= parts.length - 1) {
            showToast("至少需保留 1 处可互动部位");
            return;
          }
          draftProfile.blockedParts.push(part);
          playSfx("tick");
        }
        renderDraftBlockedParts();
      });
    });
  }

  function renderDraftTools() {
    const wrap = $("#prof-tools-list");
    const badge = $("#prof-tools-badge");
    if (!wrap || !draftProfile) return;

    if (badge) {
      badge.textContent = countActiveTools(draftProfile) + " 件";
    }

    wrap.innerHTML = draftProfile.tools.map(function (tool, idx) {
      const lvl = Math.min(3, Math.max(1, Number(tool.cruelty) || 1));
      return (
        "<span class=\"tool-chip\">" +
          "<span class=\"cruelty-gem lvl-" + lvl + "\" aria-hidden=\"true\"></span>" +
          "<span>" + esc(tool.name) + "</span>" +
          "<span class=\"cruelty-tag\">" + (CRUELTY_ROMAN[lvl] || "I") + "</span>" +
          "<button type=\"button\" data-del-tool=\"" + idx + "\" title=\"移除器具\" aria-label=\"移除 " + esc(tool.name) + "\">×</button>" +
        "</span>"
      );
    }).join("");

    $$("[data-del-tool]", wrap).forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (draftProfile.tools.length <= 1) {
          showToast("至少需保留 1 件基础挠痒器具");
          return;
        }
        const i = Number(btn.getAttribute("data-del-tool"));
        draftProfile.tools.splice(i, 1);
        playSfx("tick");
        renderDraftTools();
      });
    });
  }

  function renderDraftPostures() {
    const wrap = $("#prof-postures-list");
    const badge = $("#prof-postures-badge");
    if (!wrap || !draftProfile) return;

    if (badge) {
      badge.textContent = draftProfile.postures.length + " 种";
    }

    wrap.innerHTML = draftProfile.postures.map(function (pos, idx) {
      return (
        "<span class=\"tool-chip\">" +
          "<span class=\"posture-dot\" aria-hidden=\"true\"></span>" +
          "<span>" + esc(pos) + "</span>" +
          "<button type=\"button\" data-del-pos=\"" + idx + "\" title=\"移除姿势\" aria-label=\"移除 " + esc(pos) + "\">×</button>" +
        "</span>"
      );
    }).join("");

    $$("[data-del-pos]", wrap).forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (draftProfile.postures.length <= 1) {
          showToast("至少需保留 1 种受刑姿势");
          return;
        }
        const i = Number(btn.getAttribute("data-del-pos"));
        draftProfile.postures.splice(i, 1);
        playSfx("tick");
        renderDraftPostures();
      });
    });
  }

  function hydrateProfileDrawerFromDraft() {
    if (!draftProfile) return;
    $("#prof-victim").value = draftProfile.victim;
    $("#prof-master").value = draftProfile.master;
    $("#prof-massager").checked = draftProfile.massager;
    $("#prof-spank").checked = draftProfile.spank;
    $("#prof-ultimate").value = draftProfile.ultimate;
    renderDraftBlockedParts();
    renderDraftTools();
    renderDraftPostures();
  }

  function openProfileDrawer(triggerEl) {
    profileTriggerEl = triggerEl || document.activeElement;
    const current = loadProfile();
    draftProfile = {
      victim: current.victim,
      master: current.master,
      tools: current.tools.map(function (t) { return { name: t.name, cruelty: t.cruelty }; }),
      postures: current.postures.slice(),
      blockedParts: current.blockedParts.slice(),
      massager: current.massager,
      spank: current.spank,
      ultimate: current.ultimate
    };

    playSfx("tick");
    hydrateProfileDrawerFromDraft();

    const overlay = $("#profile-modal-overlay");
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    updateModalBodyLock();

    const body = $(".drawer-scroll-body", overlay);
    if (body) body.scrollTop = 0;
    $("#prof-victim").focus({ preventScroll: true });
  }

  function closeProfileDrawer() {
    const overlay = $("#profile-modal-overlay");
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    updateModalBodyLock();
    if (profileTriggerEl && typeof profileTriggerEl.focus === "function") {
      profileTriggerEl.focus({ preventScroll: true });
    }
  }

  function commitProfileDrawer() {
    if (!draftProfile) return;
    const victimVal = String($("#prof-victim").value || "").trim() || "宝贝";
    const masterVal = String($("#prof-master").value || "").trim() || "主人";
    const ultimateVal = String($("#prof-ultimate").value || "").trim() || FALLBACK_ULTIMATE;

    saveProfile({
      victim: victimVal,
      master: masterVal,
      tools: draftProfile.tools,
      postures: draftProfile.postures,
      blockedParts: draftProfile.blockedParts,
      massager: Boolean($("#prof-massager").checked),
      spank: Boolean($("#prof-spank").checked),
      ultimate: ultimateVal
    });

    playSfx("ding");
    renderSalonPassBar();
    closeProfileDrawer();
    showToast("已封存全局名帖 · 全馆 9 款游戏同步生效");
  }

  function initProfileDrawerEvents() {
    const openBtn = $("#btn-open-profile");
    const overlay = $("#profile-modal-overlay");
    if (!openBtn || !overlay) return;

    openBtn.addEventListener("click", function () {
      openProfileDrawer(openBtn);
    });

    $("#btn-close-profile").addEventListener("click", closeProfileDrawer);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeProfileDrawer();
    });

    $("#btn-swap-roles").addEventListener("click", function () {
      const vInput = $("#prof-victim");
      const mInput = $("#prof-master");
      const tmp = vInput.value;
      vInput.value = mInput.value;
      mInput.value = tmp;
      playSfx("tick");
      showToast("已互换执骰/受试与司刑席位");
    });

    $("#btn-clear-blocked").addEventListener("click", function () {
      if (!draftProfile) return;
      draftProfile.blockedParts = [];
      playSfx("tick");
      renderDraftBlockedParts();
    });

    function addToolFromInput() {
      if (!draftProfile) return;
      const input = $("#prof-tool-input");
      const select = $("#prof-tool-cruelty");
      const name = String(input.value || "").trim();
      if (!name) return;
      if (draftProfile.tools.some(function (t) { return t.name === name; })) {
        showToast("该器具已在陈列库中");
        return;
      }
      draftProfile.tools.push({
        name: name,
        cruelty: Math.min(3, Math.max(1, Number(select.value) || 1))
      });
      input.value = "";
      playSfx("tick");
      renderDraftTools();
    }

    $("#btn-prof-add-tool").addEventListener("click", addToolFromInput);
    $("#prof-tool-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        addToolFromInput();
      }
    });

    $("#prof-massager").addEventListener("change", function () {
      if (!draftProfile) return;
      draftProfile.massager = Boolean($("#prof-massager").checked);
      playSfx("tick");
      renderDraftTools();
    });

    $("#prof-spank").addEventListener("change", function () {
      if (!draftProfile) return;
      draftProfile.spank = Boolean($("#prof-spank").checked);
      playSfx("tick");
      renderDraftTools();
    });

    function addPostureFromInput() {
      if (!draftProfile) return;
      const input = $("#prof-posture-input");
      const name = String(input.value || "").trim();
      if (!name) return;
      if (draftProfile.postures.indexOf(name) !== -1) {
        showToast("该姿势已在典库之中");
        return;
      }
      draftProfile.postures.push(name);
      input.value = "";
      playSfx("tick");
      renderDraftPostures();
    }

    $("#btn-prof-add-posture").addEventListener("click", addPostureFromInput);
    $("#prof-posture-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        addPostureFromInput();
      }
    });

    $("#btn-restore-postures").addEventListener("click", function () {
      if (!draftProfile) return;
      draftProfile.postures = getDefaultPostures();
      playSfx("tick");
      renderDraftPostures();
      showToast("已恢复全套 26 种人体工学姿势");
    });

    const maskBtn = $("#btn-prof-secret-mask");
    const ultArea = $("#prof-ultimate");
    if (maskBtn && ultArea) {
      maskBtn.addEventListener("click", function () {
        const masked = !ultArea.classList.contains("secret-masked");
        ultArea.classList.toggle("secret-masked", masked);
        maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
        maskBtn.textContent = masked ? "已遮蔽防偷看" : "遮蔽防偷看";
        playSfx("tick");
      });
    }

    $("#btn-prof-reset").addEventListener("click", function () {
      draftProfile = {
        victim: "宝贝",
        master: "主人",
        tools: getDefaultTools(),
        postures: getDefaultPostures(),
        blockedParts: [],
        massager: true,
        spank: false,
        ultimate: FALLBACK_ULTIMATE
      };
      playSfx("tick");
      hydrateProfileDrawerFromDraft();
      showToast("已重置为沙龙出厂默认陈设（点击封存生效）");
    });

    $("#btn-prof-save").addEventListener("click", commitProfileDrawer);
  }

  /* ---------------- 6. Global Keyboard & Cross-Page Sync ---------------- */
  function initGlobalShortcutsAndSync() {
    $$("#filter-capsules .filter-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-filter") || "all";
        playSfx("tick");
        setActiveFilter(key);
      });
    });

    document.addEventListener("keydown", function (e) {
      const introOpen = !$("#intro-sheet-overlay").hidden;
      const profOpen = !$("#profile-modal-overlay").hidden;
      if (e.key === "Escape") {
        if (introOpen) closeIntroSheet();
        else if (profOpen) closeProfileDrawer();
      } else if (introOpen && e.key === "ArrowLeft") {
        stepIntroGame(-1);
      } else if (introOpen && e.key === "ArrowRight") {
        stepIntroGame(1);
      }
    });

    window.addEventListener("pageshow", function () {
      renderSalonPassBar();
      renderGallery();
    });

    window.addEventListener("storage", function () {
      renderSalonPassBar();
      renderGallery();
    });
  }

  /* ---------------- Boot ---------------- */
  function bootLobby() {
    initLobbyCanvas();
    initFilterCounts();
    initSoundButton();
    renderSalonPassBar();
    renderGallery();
    initIntroSheetEvents();
    initProfileDrawerEvents();
    initGlobalShortcutsAndSync();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootLobby);
  } else {
    bootLobby();
  }
})();
