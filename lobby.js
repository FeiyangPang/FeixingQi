"use strict";
/* TK v2 — Risograph Game Folio Lobby Controller
 * Preserves full ProfileStore sync, intro briefing modal, keyboard navigation,
 * sound toggle, and relationship-tier atmosphere shift. */
(function () {
  var GAMES = window.LAPLUME_GAMES || [];
  var LP = window.LaPlume || {};
  var PS = LP.ProfileStore || null;
  var REL_LABEL = { stranger: "初识", friend: "熟人", couple: "情侣" };
  var REL_HINT = {
    stranger: "刚认识，内容会温和一些。",
    friend: "熟人局，花样更多，也更放得开。",
    couple: "情侣模式，全题库开放，还可以打开「打脚心」。"
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sfx(name) {
    var a = window.LaPlume && window.LaPlume.AudioFX;
    if (a && typeof a[name] === "function") {
      try { a[name](); } catch (e) {}
    }
  }
  function profile() {
    if (PS && typeof PS.loadShared === "function") {
      return PS.loadShared();
    }
    return {
      victim: "", master: "", relation: "stranger",
      blockedParts: [],
      tools: [
        { name: "手指", cruelty: 1 },
        { name: "羽毛", cruelty: 1 },
        { name: "毛刷", cruelty: 2 },
        { name: "气垫梳", cruelty: 3 },
        { name: "撸猫手套", cruelty: 3 },
        { name: "电动牙刷", cruelty: 3 }
      ],
      massager: true, spank: false, soundEnabled: true
    };
  }
  function bodyParts() {
    return (PS && PS.BODY_PARTS) || ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"];
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $("#lobby-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  /* ---------- player kit summary + sound button ---------- */
  function syncHeader(p) {
    var sum = $("#profile-summary");
    if (sum) {
      var v = (PS && typeof PS.displayName === "function") ? PS.displayName("victim", p) : (String(p.victim || "").trim() || "玩家1");
      var m = (PS && typeof PS.displayName === "function") ? PS.displayName("master", p) : (String(p.master || "").trim() || "玩家2");
      var r = REL_LABEL[p.relation] || "初识";
      sum.innerHTML =
        '<span class="kit-seg">' + esc(v) + "</span>" +
        '<span class="kit-dot" aria-hidden="true">·</span>' +
        '<span class="kit-seg">' + esc(m) + "</span>" +
        '<span class="kit-dot" aria-hidden="true">·</span>' +
        '<span class="kit-seg">' + esc(r) + "</span>";
    }
    document.body.setAttribute("data-rel", p.relation || "stranger");

    var snd = $("#btn-lobby-sound");
    if (snd) {
      var on = p.soundEnabled !== false;
      snd.setAttribute("data-sound", on ? "on" : "off");
      snd.setAttribute("aria-pressed", on ? "true" : "false");
    }
    var a = window.LaPlume && window.LaPlume.AudioFX;
    if (a && typeof a.setEnabled === "function") {
      a.setEnabled(p.soundEnabled !== false);
    }
  }

  /* ---------- modal helpers ---------- */
  var lastFocus = null;
  function lock(on) { document.body.classList.toggle("is-locked", !!on); }
  function openSheet(el, focusSel) {
    if (!el) return;
    lastFocus = document.activeElement;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    lock(true);
    setTimeout(function () {
      var f = focusSel && $(focusSel, el);
      (f || $(".sheet-close", el)).focus({ preventScroll: true });
    }, 50);
  }
  function closeSheet(el) {
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
    if (!$(".sheet-wrap.open")) lock(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function trapTab(e, el) {
    if (e.key !== "Tab") return;
    var items = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', el)
      .filter(function (n) { return n.offsetParent !== null; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- intro briefing sheet ---------- */
  function openIntro(slug) {
    var g = GAMES.filter(function (x) { return x.slug === slug; })[0];
    if (!g) return;
    document.body.setAttribute("data-active-game", g.slug);
    $("#intro-art").innerHTML = window.renderLaPlumeGameArt ? window.renderLaPlumeGameArt(g) : "";
    $("#intro-num").textContent = g.n;
    $("#intro-title").textContent = g.title;
    $("#intro-meta").textContent = g.meta;
    $("#intro-rules").innerHTML = (g.rules || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("");
    $("#intro-start").setAttribute("href", g.path);
    sfx("tick");
    openSheet($("#intro-sheet"), "#intro-start");
  }

  /* ---------- card selection & keyboard nav ---------- */
  var cards = $$(".stamp-card[data-slug]");
  var selIdx = 0;
  function selectCard(idx) {
    if (!cards.length) return;
    selIdx = (idx + cards.length) % cards.length;
    cards.forEach(function (c, i) { c.classList.toggle("is-sel", i === selIdx); });
    var slug = cards[selIdx].getAttribute("data-slug");
    if (slug) document.body.setAttribute("data-active-game", slug);
  }

  cards.forEach(function (card, idx) {
    card.addEventListener("mouseenter", function () { selectCard(idx); });
    card.addEventListener("focus", function () { selectCard(idx); });
    card.addEventListener("click", function (e) {
      if (e.target.closest("#btn-featured-start")) return;
      selectCard(idx);
      openIntro(card.getAttribute("data-slug"));
    });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest("#btn-featured-start")) return;
        e.preventDefault();
        openIntro(card.getAttribute("data-slug"));
      }
    });
  });

  /* ---------- player settings drawer ---------- */
  var draft = null;
  function saveDraft() {
    if (!PS || !draft) return;
    draft = PS.saveShared({
      victim: draft.victim,
      master: draft.master,
      relation: draft.relation,
      blockedParts: draft.blockedParts,
      tools: draft.tools,
      massager: draft.massager,
      spank: draft.spank,
      soundEnabled: draft.soundEnabled
    });
    syncHeader(draft);
  }
  function renderParts() {
    var grid = $("#part-grid");
    var blocked = draft.blockedParts || [];
    grid.innerHTML = bodyParts().map(function (part) {
      var on = blocked.indexOf(part) !== -1;
      var hideInRel = draft.relation === "stranger" && (part === "大腿根" || part === "全身游走");
      return '<button type="button" class="part-btn' + (hideInRel ? " is-rel-hidden" : "") + '" data-part="' + esc(part) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(part) + "</button>";
    }).join("");
    $("#blocked-count").textContent = blocked.length ? ("已禁 " + blocked.length + " 处") : "没有";
  }
  function renderTools() {
    var list = $("#tool-list");
    var tools = draft.tools || [];
    list.innerHTML = tools.map(function (t, i) {
      var lv = Number(t.cruelty) || 2;
      return '<li class="tool-row" data-idx="' + i + '">' +
        '<span class="name">' + esc(t.name) + "</span>" +
        '<div class="seg" role="radiogroup" aria-label="' + esc(t.name) + '档位">' +
          '<button type="button" role="radio" data-lv="1" aria-checked="' + (lv === 1 ? "true" : "false") + '">轻</button>' +
          '<button type="button" role="radio" data-lv="2" aria-checked="' + (lv === 2 ? "true" : "false") + '">中</button>' +
          '<button type="button" role="radio" data-lv="3" aria-checked="' + (lv === 3 ? "true" : "false") + '">狠</button>' +
        "</div>" +
        '<button type="button" class="del" aria-label="删除 ' + esc(t.name) + '">' +
          '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l8 8M10 2L2 10"/></svg>' +
        "</button>" +
      "</li>";
    }).join("");
    $("#tool-count").textContent = tools.length + " 件";
  }
  function syncProfileUI() {
    $("#prof-victim").value = draft.victim || "";
    $("#prof-master").value = draft.master || "";
    $$(".rel-seg button").forEach(function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-rel") === draft.relation ? "true" : "false");
    });
    $("#rel-hint").textContent = REL_HINT[draft.relation] || REL_HINT.stranger;
    $("#prof-massager").checked = !!draft.massager;
    $("#prof-spank").checked = !!draft.spank;
    $("#row-spank").hidden = draft.relation !== "couple";
    $("#prof-sound").checked = draft.soundEnabled !== false;
    renderParts();
    renderTools();
  }
  function openProfile() {
    draft = profile();
    syncProfileUI();
    sfx("tick");
    openSheet($("#profile-sheet"), "#prof-victim");
  }

  /* ---------- wire up events ---------- */
  $("#btn-open-profile").addEventListener("click", openProfile);
  $("#btn-lobby-sound").addEventListener("click", function () {
    var p = profile();
    var nextSound = p.soundEnabled === false;
    if (PS && typeof PS.saveShared === "function") {
      p = PS.saveShared({ soundEnabled: nextSound });
    } else {
      p.soundEnabled = nextSound;
    }
    syncHeader(p);
    if (p.soundEnabled) sfx("tick");
    toast(p.soundEnabled ? "音效已开启" : "音效已静音");
  });

  var featuredStart = $("#btn-featured-start");
  if (featuredStart) {
    featuredStart.addEventListener("click", function () {
      if (PS && typeof PS.markPlayed === "function") PS.markPlayed("feixingqi");
    });
  }
  var introStart = $("#intro-start");
  if (introStart) {
    introStart.addEventListener("click", function () {
      var activeSlug = document.body.getAttribute("data-active-game");
      if (PS && typeof PS.markPlayed === "function" && activeSlug) PS.markPlayed(activeSlug);
    });
  }

  $$("[data-close-intro]").forEach(function (el) {
    el.addEventListener("click", function () { closeSheet($("#intro-sheet")); });
  });
  $$("[data-close-profile]").forEach(function (el) {
    el.addEventListener("click", function () { closeSheet($("#profile-sheet")); });
  });

  $("#prof-victim").addEventListener("input", function (e) {
    draft.victim = e.target.value.trim();
    saveDraft();
  });
  $("#prof-master").addEventListener("input", function (e) {
    draft.master = e.target.value.trim();
    saveDraft();
  });
  $("#btn-swap-roles").addEventListener("click", function () {
    var tmp = draft.victim;
    draft.victim = draft.master;
    draft.master = tmp;
    saveDraft();
    syncProfileUI();
    sfx("tick");
    toast("已互换双方角色");
  });

  $$(".rel-seg button").forEach(function (b) {
    b.addEventListener("click", function () {
      draft.relation = b.getAttribute("data-rel");
      if (draft.relation !== "couple") draft.spank = false;
      saveDraft();
      syncProfileUI();
      sfx("tick");
    });
  });

  $("#part-grid").addEventListener("click", function (e) {
    var btn = e.target.closest(".part-btn");
    if (!btn) return;
    var part = btn.getAttribute("data-part");
    var idx = draft.blockedParts.indexOf(part);
    if (idx !== -1) {
      draft.blockedParts.splice(idx, 1);
    } else {
      if (draft.blockedParts.length >= bodyParts().length - 1) {
        toast("至少要保留一个可挠部位");
        return;
      }
      draft.blockedParts.push(part);
    }
    saveDraft();
    renderParts();
    sfx("tick");
  });

  $("#tool-list").addEventListener("click", function (e) {
    var row = e.target.closest(".tool-row");
    if (!row) return;
    var i = Number(row.getAttribute("data-idx"));
    if (e.target.closest(".del")) {
      if (draft.tools.length <= 1) { toast("至少要保留一件工具"); return; }
      draft.tools.splice(i, 1);
      saveDraft();
      renderTools();
      sfx("tick");
      return;
    }
    var segBtn = e.target.closest("[data-lv]");
    if (segBtn) {
      draft.tools[i].cruelty = Number(segBtn.getAttribute("data-lv"));
      saveDraft();
      renderTools();
      sfx("tick");
    }
  });

  function addTool() {
    var inp = $("#prof-tool-input");
    var name = inp.value.trim();
    if (!name) { toast("先写一下工具名字"); inp.focus(); return; }
    if (draft.tools.some(function (t) { return t.name === name; })) { toast("这件工具已经在列表里了"); return; }
    draft.tools.push({ name: name, cruelty: Number($("#prof-tool-level").value) || 2 });
    inp.value = "";
    saveDraft();
    renderTools();
    sfx("tick");
    toast("已添加「" + name + "」");
  }
  $("#btn-add-tool").addEventListener("click", addTool);
  $("#prof-tool-input").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addTool(); }
  });

  $("#prof-massager").addEventListener("change", function (e) { draft.massager = e.target.checked; saveDraft(); sfx("tick"); });
  $("#prof-spank").addEventListener("change", function (e) { draft.spank = e.target.checked; saveDraft(); sfx("tick"); });
  $("#prof-sound").addEventListener("change", function (e) { draft.soundEnabled = e.target.checked; saveDraft(); if (draft.soundEnabled) sfx("tick"); });

  /* ---------- keyboard shortcuts ---------- */
  document.addEventListener("keydown", function (e) {
    var open = $(".sheet-wrap.open");
    if (open) {
      if (e.key === "Escape") { e.preventDefault(); closeSheet(open); }
      else trapTab(e, open);
      return;
    }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); selectCard(selIdx + 1); cards[selIdx].focus(); sfx("tick"); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); selectCard(selIdx - 1); cards[selIdx].focus(); sfx("tick"); }
    else if (e.key === "Enter" && document.activeElement === document.body) {
      e.preventDefault();
      openIntro(cards[selIdx].getAttribute("data-slug"));
    }
  });

  /* initial sync */
  syncHeader(profile());
})();
