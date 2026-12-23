"use strict";
/* ==========================================================================
 *  金羽 lobby — game list, intro sheet, shared player settings.
 *  Depends on: shared/profile-store.js (LaPlume.ProfileStore),
 *              shared/audio-fx.js (optional), games-manifest.js
 * ========================================================================== */
(function () {
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var LP = window.LaPlume || {};
  var PS = LP.ProfileStore;
  var GAMES = Array.isArray(window.LAPLUME_GAMES) ? window.LAPLUME_GAMES : [];
  var ART = window.LAPLUME_ART || {};

  var RELATIONS = (PS && PS.RELATIONS) || { stranger: "初识", friend: "熟人", couple: "情侣" };
  var REL_HINT = {
    stranger: "刚认识，内容会温和一些。",
    friend: "彼此熟悉，可以大胆一点。",
    couple: "自己人，所有内容都会出现。",
  };
  var PART_REL = { "大腿根": ["couple"], "全身游走": ["friend", "couple"] };
  var LEVEL = { 1: "轻", 2: "中", 3: "狠" };
  var FALLBACK_PARTS = ["腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走"];
  var FALLBACK_TOOLS = [
    { name: "手指", cruelty: 1 }, { name: "羽毛", cruelty: 1 }, { name: "毛刷", cruelty: 2 },
    { name: "气垫梳", cruelty: 3 }, { name: "撸猫手套", cruelty: 3 }, { name: "电动牙刷", cruelty: 3 },
  ];
  var ARROW = '<svg viewBox="0 0 28 12" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="M0 6h26M21 1l5 5-5 5"/></svg>';
  var X_ICON = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg>';

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sfx(name) {
    try { var fx = LP.AudioFX; if (fx && typeof fx[name] === "function") fx[name](); } catch (e) {}
  }

  /* ---------------- profile ---------------- */
  var LOCAL_KEY = "laplume_shared_profile_v1";
  function bodyParts() { return (PS && Array.isArray(PS.BODY_PARTS) && PS.BODY_PARTS.length) ? PS.BODY_PARTS.slice() : FALLBACK_PARTS.slice(); }
  function defaultTools() {
    var src = (PS && Array.isArray(PS.DEFAULT_TOOLS) && PS.DEFAULT_TOOLS.length) ? PS.DEFAULT_TOOLS : FALLBACK_TOOLS;
    return src.map(function (t) { return { name: t.name, cruelty: Number(t.cruelty) || 1 }; });
  }
  function loadProfile() {
    var p = null;
    try { if (PS) p = PS.loadShared(); } catch (e) {}
    if (!p) { try { p = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null"); } catch (e) {} }
    p = p && typeof p === "object" ? p : {};
    return {
      victim: String(p.victim || ""),
      master: String(p.master || ""),
      relation: RELATIONS[p.relation] ? p.relation : "stranger",
      tools: Array.isArray(p.tools) && p.tools.length ? p.tools.map(function (t) { return { name: String(t.name || t), cruelty: Number(t.cruelty) || 2 }; }) : defaultTools(),
      blockedParts: Array.isArray(p.blockedParts) ? p.blockedParts.slice() : [],
      massager: typeof p.massager === "boolean" ? p.massager : true,
      spank: !!p.spank,
      soundEnabled: typeof p.soundEnabled === "boolean" ? p.soundEnabled : true,
    };
  }
  function saveProfile(partial) {
    try {
      if (PS) return PS.saveShared(partial);
    } catch (e) {}
    try {
      var cur = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
      var next = Object.assign({}, cur, partial);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      return next;
    } catch (e) {}
    return partial;
  }
  function nameOf(role, p) {
    var v = String((p && p[role]) || "").trim();
    return v || (role === "victim" ? "玩家1" : "玩家2");
  }
  function renderSummary(p) {
    var el = $("#profile-summary");
    if (el) el.textContent = nameOf("victim", p) + " · " + nameOf("master", p) + " · " + (RELATIONS[p.relation] || "初识");
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#lobby-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  /* ---------------- sound ---------------- */
  function syncSound(enabled) {
    var btn = $("#btn-lobby-sound");
    if (btn) {
      btn.dataset.sound = enabled ? "on" : "off";
      btn.setAttribute("aria-pressed", String(enabled));
      btn.setAttribute("aria-label", enabled ? "关闭音效" : "打开音效");
    }
    var cb = $("#prof-sound");
    if (cb) cb.checked = !!enabled;
  }
  function setSound(enabled) {
    try { if (LP.AudioFX && LP.AudioFX.setEnabled) LP.AudioFX.setEnabled(enabled); } catch (e) {}
    saveProfile({ soundEnabled: !!enabled });
    syncSound(enabled);
    if (enabled) sfx("ding");
  }

  /* ---------------- list ---------------- */
  function renderList() {
    var list = $("#games-list");
    if (!list) return;
    list.innerHTML = GAMES.map(function (g, i) {
      return '<li class="row-g" data-in style="--d:' + (i + 6) + '">' +
        '<a href="' + esc(g.path) + '" data-slug="' + esc(g.slug) + '" aria-label="' + esc(g.title + "：" + g.line) + '">' +
          '<span class="num" aria-hidden="true">' + esc(g.n) + "</span>" +
          '<div class="t"><h3>' + esc(g.title) + '</h3><p class="line">' + esc(g.line) + '</p><p class="meta">' + esc(g.meta) + "</p></div>" +
          '<div class="thumb">' + (window.renderLaPlumeGameArt ? window.renderLaPlumeGameArt(g, "l") : g.art) + "</div>" +
          '<span class="go" aria-hidden="true">' + ARROW + "</span>" +
        "</a></li>";
    }).join("");
    $$("a[data-slug]", list).forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        openIntro(a.getAttribute("data-slug"), a);
      });
    });
  }

  /* ---------------- sheets ---------------- */
  var lastFocus = null;
  function lock(on) { document.body.classList.toggle("is-locked", on); }
  function openSheet(el, focusSel) {
    lastFocus = document.activeElement;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    lock(true);
    setTimeout(function () {
      var f = focusSel ? $(focusSel, el) : null;
      (f || $(".sheet-close", el)).focus({ preventScroll: true });
    }, 60);
  }
  function closeSheet(el) {
    if (!el.classList.contains("open")) return;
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

  /* intro */
  function openIntro(slug) {
    var g = GAMES.filter(function (x) { return x.slug === slug; })[0];
    if (!g) return;
    $("#intro-art").innerHTML = window.renderLaPlumeGameArt ? window.renderLaPlumeGameArt(g, "i") : g.art;
    $("#intro-num").textContent = g.n;
    $("#intro-title").textContent = g.title;
    $("#intro-meta").textContent = g.meta;
    $("#intro-rules").innerHTML = (g.rules || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("");
    $("#intro-start").setAttribute("href", g.path);
    sfx("tick");
    openSheet($("#intro-sheet"), "#intro-start");
  }

  /* settings */
  var draft = null;
  function renderParts() {
    var grid = $("#part-grid");
    var blocked = draft.blockedParts;
    grid.innerHTML = bodyParts().map(function (part) {
      var on = blocked.indexOf(part) !== -1;
      var rel = PART_REL[part];
      var hidden = rel && rel.indexOf(draft.relation) === -1;
      return '<button type="button" class="part-btn' + (hidden ? " is-rel-hidden" : "") + '" data-part="' + esc(part) + '" aria-pressed="' + on + '"' +
        (hidden ? ' title="当前关系下本来就不会出现"' : "") + ">" + esc(part) + "</button>";
    }).join("");
    $("#blocked-count").textContent = blocked.length ? blocked.length + " 处" : "没有";
    $$(".part-btn", grid).forEach(function (b) {
      b.addEventListener("click", function () {
        var part = b.getAttribute("data-part");
        var i = draft.blockedParts.indexOf(part);
        if (i === -1) {
          if (draft.blockedParts.length >= bodyParts().length - 1) { toast("至少留一个能挠的地方"); return; }
          draft.blockedParts.push(part);
        } else {
          draft.blockedParts.splice(i, 1);
        }
        sfx("tick");
        renderParts();
        persist();
      });
    });
  }
  function renderTools() {
    var ul = $("#tool-list");
    ul.innerHTML = draft.tools.map(function (t, idx) {
      var lv = [1, 2, 3].map(function (l) {
        return '<button type="button" role="radio" data-lv="' + l + '" aria-checked="' + (t.cruelty === l) + '">' + LEVEL[l] + "</button>";
      }).join("");
      return '<li class="tool-row" data-idx="' + idx + '"><span class="name">' + esc(t.name) + "</span>" +
        '<div class="seg" role="radiogroup" aria-label="' + esc(t.name) + ' 的档位">' + lv + "</div>" +
        '<button type="button" class="del" aria-label="删掉 ' + esc(t.name) + '">' + X_ICON + "</button></li>";
    }).join("");
    $("#tool-count").textContent = draft.tools.length + " 件";
    $$(".tool-row", ul).forEach(function (row) {
      var idx = Number(row.getAttribute("data-idx"));
      $$("[data-lv]", row).forEach(function (b) {
        b.addEventListener("click", function () {
          draft.tools[idx].cruelty = Number(b.getAttribute("data-lv"));
          sfx("tick");
          renderTools();
          persist();
        });
      });
      $(".del", row).addEventListener("click", function () {
        if (draft.tools.length <= 1) { toast("至少留一件工具"); return; }
        draft.tools.splice(idx, 1);
        renderTools();
        persist();
      });
    });
  }
  function addTool() {
    var input = $("#prof-tool-input");
    var name = input.value.trim();
    if (!name) { input.focus(); return; }
    if (draft.tools.some(function (t) { return t.name === name; })) { toast("已经有「" + name + "」了"); return; }
    draft.tools.push({ name: name, cruelty: Number($("#prof-tool-level").value) || 2 });
    input.value = "";
    sfx("ding");
    renderTools();
    persist();
  }
  function renderRelation() {
    $$(".rel-seg [data-rel]").forEach(function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-rel") === draft.relation));
    });
    $("#rel-hint").textContent = REL_HINT[draft.relation];
    $("#row-spank").hidden = draft.relation !== "couple";
  }
  function hydrateProfile() {
    $("#prof-victim").value = draft.victim;
    $("#prof-master").value = draft.master;
    $("#prof-massager").checked = draft.massager;
    $("#prof-spank").checked = draft.spank;
    $("#prof-sound").checked = draft.soundEnabled;
    renderRelation();
    renderParts();
    renderTools();
  }
  function persist() {
    if (!draft) return;
    draft.victim = $("#prof-victim").value.trim();
    draft.master = $("#prof-master").value.trim();
    var saved = saveProfile({
      victim: draft.victim,
      master: draft.master,
      relation: draft.relation,
      tools: draft.tools.map(function (t) { return { name: t.name, cruelty: t.cruelty }; }),
      blockedParts: draft.blockedParts.slice(),
      massager: draft.massager,
      spank: draft.spank,
    });
    try { if (PS && typeof PS.setRelation === "function") PS.setRelation(draft.relation); } catch (e) {}
    renderSummary(saved && saved.relation ? saved : draft);
  }
  function openProfile() {
    draft = loadProfile();
    hydrateProfile();
    openSheet($("#profile-sheet"), "#prof-victim");
  }
  function closeProfile() {
    persist();
    closeSheet($("#profile-sheet"));
  }

  function bindSheets() {
    var intro = $("#intro-sheet");
    var prof = $("#profile-sheet");
    $$("[data-close-intro]", intro).forEach(function (b) { b.addEventListener("click", function () { closeSheet(intro); }); });
    $$("[data-close-profile]", prof).forEach(function (b) { b.addEventListener("click", closeProfile); });
    $("#intro-start").addEventListener("click", function () { sfx("ding"); });
    intro.addEventListener("keydown", function (e) { trapTab(e, intro); });
    prof.addEventListener("keydown", function (e) { trapTab(e, prof); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (prof.classList.contains("open")) closeProfile();
      else if (intro.classList.contains("open")) closeSheet(intro);
    });

    $("#btn-open-profile").addEventListener("click", openProfile);
    $("#btn-lobby-sound").addEventListener("click", function () {
      var on = $("#btn-lobby-sound").dataset.sound !== "on";
      setSound(on);
    });
    ["#prof-victim", "#prof-master"].forEach(function (sel) {
      $(sel).addEventListener("change", persist);
      $(sel).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } });
    });
    $("#btn-swap-roles").addEventListener("click", function () {
      var a = $("#prof-victim").value, b = $("#prof-master").value;
      $("#prof-victim").value = b;
      $("#prof-master").value = a;
      sfx("tick");
      persist();
      toast("已互换：" + (b.trim() || "玩家1") + " 是被挠方");
    });
    $$(".rel-seg [data-rel]").forEach(function (b) {
      b.addEventListener("click", function () {
        draft.relation = b.getAttribute("data-rel");
        sfx("tick");
        renderRelation();
        renderParts();
        persist();
      });
    });
    $("#btn-add-tool").addEventListener("click", addTool);
    $("#prof-tool-input").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addTool(); } });
    $("#prof-massager").addEventListener("change", function (e) { draft.massager = e.target.checked; persist(); });
    $("#prof-spank").addEventListener("change", function (e) { draft.spank = e.target.checked; persist(); });
    $("#prof-sound").addEventListener("change", function (e) { draft.soundEnabled = e.target.checked; setSound(e.target.checked); });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var mark = $("#brand-mark");
    if (mark && ART.mark) mark.innerHTML = ART.mark;
    var hero = $("#hero-feather");
    if (hero && ART.hero) hero.innerHTML = ART.hero;
    renderList();
    bindSheets();
    var p = loadProfile();
    renderSummary(p);
    syncSound(p.soundEnabled);

    var h = location.hash;
    if (h === "#settings") openProfile();
    else if (h.indexOf("#intro-") === 0) openIntro(h.slice(7));

    window.addEventListener("pageshow", function () { var q = loadProfile(); renderSummary(q); syncSound(q.soundEnabled); });
    window.addEventListener("storage", function () { renderSummary(loadProfile()); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
