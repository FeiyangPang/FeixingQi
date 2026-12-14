"use strict";

/* ==========================================================
 *  金羽秘境 · 挠痒痒惩罚飞行棋 (La Plume d'Or Edition · Rev 5)
 *  全量扩展词库 · 每轮智能防冲突定姿 · 脚心按摩仪惩罚 · 赌徒/密卡/契约格
 * ========================================================== */

/* ---------------- 工具函数 ---------------- */
const $ = (sel) => document.querySelector(sel);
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
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return items.length - 1;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

function fmtMin(min) {
  if (min < 1) return Math.round(min * 60) + "秒";
  if (Number.isInteger(min)) return min + "分钟";
  return Math.floor(min) + "分" + Math.round((min % 1) * 60) + "秒";
}

function haptic(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) {}
}

/* ---------------- 高定精绘矢量徽章库 ---------------- */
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

const TOKEN_SVG = `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="tkGold" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#fff9e6"/>
      <stop offset="48%" stop-color="#e4be73"/>
      <stop offset="100%" stop-color="#876121"/>
    </radialGradient>
    <radialGradient id="tkCore" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#3a192a"/>
      <stop offset="100%" stop-color="#140911"/>
    </radialGradient>
  </defs>
  <circle cx="24" cy="24" r="20" fill="url(#tkGold)" stroke="#fff4d2" stroke-width="1.6"/>
  <circle cx="24" cy="24" r="15.5" fill="url(#tkCore)" stroke="#f2d593" stroke-width="1" stroke-opacity=".75"/>
  <path d="M31.5 14.2C26.5 15 21.8 19.6 20 25.5L17.4 33.2L18.8 33.8L21.4 28.4C23.7 28.8 26.2 28.1 28.1 26.3C26.6 25.9 25.6 24.9 25.6 24.9C25.6 24.9 28.6 24.3 30.4 22.1C29.1 21.7 28.3 21.1 28.3 21.1C28.3 21.1 31.2 18.8 31.5 14.2Z" fill="url(#tkGold)"/>
</svg>`;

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

function renderEmblem(icon) {
  if (icon && SVG_ICONS[icon]) return `<div class="modal-emblem">${SVG_ICONS[icon]}</div>`;
  return `<div class="modal-emblem">${icon || SVG_ICONS.punish}</div>`;
}

/* ---------------- 拟真高定声效引擎 ---------------- */
const AudioFX = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur = 0.14, type = "sine", gain = 0.14, delay = 0, endFreq = null) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.014, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  },
  noise(dur = 0.06, gain = 0.08, delay = 0, freq = 1800, q = 2.2) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t);
  },
  tick() {
    this.tone(760, 0.045, "sine", 0.08, 0, 520);
    this.noise(0.022, 0.05, 0, 2600, 3.2);
  },
  step() {
    const base = 420 + rand(85);
    this.tone(base, 0.095, "triangle", 0.14, 0, base * 0.72);
    this.tone(base * 2.1, 0.05, "sine", 0.045);
    this.noise(0.035, 0.06, 0, 1450, 2.4);
    haptic(12);
  },
  wheelTick() {
    const f = 1480 + rand(220);
    this.noise(0.024, 0.09, 0, f, 4.5);
    this.tone(680 + rand(90), 0.03, "triangle", 0.055);
  },
  diceRattle() {
    const offsets = [0, 0.08, 0.17, 0.25, 0.34, 0.44, 0.56, 0.69, 0.82];
    offsets.forEach((d, idx) => {
      const f = 1200 + rand(700);
      this.noise(0.042, 0.11 - idx * 0.005, d, f, 2.8);
      this.tone(320 + rand(190), 0.045, "triangle", 0.07, d, 210);
    });
    haptic([16, 40, 14, 45, 18]);
  },
  diceLand() {
    this.tone(175, 0.18, "sine", 0.24, 0, 82);
    this.tone(540, 0.07, "triangle", 0.09, 0.015, 360);
    this.noise(0.07, 0.13, 0, 1100, 1.8);
    haptic(28);
  },
  ding() {
    this.tone(880, 0.42, "sine", 0.14);
    this.tone(1318.5, 0.5, "sine", 0.11, 0.06);
    this.tone(1760, 0.55, "sine", 0.06, 0.12);
    haptic(18);
  },
  success() {
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
      this.tone(f, 0.38, "sine", 0.13, i * 0.09);
      this.tone(f * 2, 0.22, "sine", 0.035, i * 0.09 + 0.02);
    });
    haptic([20, 35, 30]);
  },
  fail() {
    this.tone(246.94, 0.34, "triangle", 0.16, 0, 220);
    this.tone(185, 0.52, "triangle", 0.18, 0.18, 155);
    this.tone(123.47, 0.55, "sine", 0.14, 0.18);
    haptic([35, 45, 50]);
  },
  danger() {
    this.tone(98, 0.65, "triangle", 0.24, 0, 68);
    this.tone(146.83, 0.6, "sine", 0.14, 0.06, 138.59);
    this.noise(0.18, 0.1, 0, 420, 1.1);
    haptic([45, 40, 65]);
  },
  fanfare() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    seq.forEach((f, i) => {
      this.tone(f, 0.38, "triangle", 0.14, i * 0.13);
      this.tone(f / 2, 0.42, "sine", 0.1, i * 0.13);
    });
    haptic([25, 35, 25, 35, 60]);
  },
  magic() {
    [783.99, 987.77, 1174.66, 1318.51, 1567.98, 1975.53].forEach((f, i) =>
      this.tone(f, 0.26, "sine", 0.09, i * 0.055)
    );
  },
};

/* ---------------- 氛围鎏金微尘背景 ---------------- */
function initAmbientCanvas() {
  const canvas = $("#ambient-canvas");
  if (!canvas) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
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

/* ==========================================================
 *  游戏内容数据与「人体工学 / 解剖学可达性防冲突引擎」
 * ========================================================== */
const LS_KEY = "tickle_ludo_settings_v2";
const LS_KEY_V1 = "tickle_ludo_settings_v1";
const SETTINGS_REV = 6;

const DEFAULT_TOOLS = [
  { name: "手指", cruelty: 1 },
  { name: "羽毛", cruelty: 1 },
  { name: "毛刷", cruelty: 2 },
  { name: "气垫梳", cruelty: 3 },
  { name: "撸猫手套", cruelty: 3 },
  { name: "电动牙刷", cruelty: 3 },
];

const NAME_BIAS = { "手指": 1.65, "羽毛": 0.6 };

// 特别惩罚器具：均仅在「露出脚心」的姿势下加入器具轮盘
const MASSAGER_TOOL = { name: "脚心按摩仪", cruelty: 2, massager: true, footOnly: true };
const SPANK_TOOL = { name: "打脚心", cruelty: 3, spank: true, footOnly: true };
const SPANK_HITS_PER_MIN = 2;
const SPANK_FAIL_ADD_HITS = 6;

const BODY_PARTS = [
  "腋窝", "脚心", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后", "脚趾缝", "全身游走",
];

// 26 种精选姿势（原有 8 种 + 新增 18 种趣味平衡/感官仪式姿势）
const DEFAULT_POSTURES = [
  "趴着", "跪坐", "平躺", "站立双手吊起", "驷马束缚", "大字束缚", "足枷", "刑椅",
  "抱头仰躺", "俯卧跷脚", "靠墙半蹲", "盘腿合十", "坐姿悬脚", "反坐椅背",
  "跪趴猫式", "抱膝团球", "双膝夹枕", "仰卧倒挂", "贴墙举手", "翘腿搭脚",
  "蒙眼平躺", "戴耳机失聪", "丝巾轻系腕", "背手端坐", "丝带并踝", "侧卧紧抱枕",
];

/**
 * 每种姿势的精确物理可达性、专攻目的与动作约束画像：
 * - parts:     该姿势下符合人体工学且符合该姿势意义的部位子集
 * - feet:      脚心/脚趾缝是否露出且可操作
 * - footFocus: 是否为足部专攻姿势（如足枷、丝带并踝、翘腿搭脚，固定/架起双脚的意义就是专攻足部）
 * - upright:   是否为坐/跪/站直立姿态（端水、叠硬币、打字、画画、系蝴蝶结等精细操作必须直立）
 * - handsFree: 双手是否自由
 * - eyesFree:  眼睛是否无遮挡
 * - earsFree:  耳朵是否畅通
 * - faceUp:    是否面向对方而非俯卧埋头
 */
const POSTURE_PROFILES = {
  // --- 足部专攻类（固定或架起双脚，意义就是专攻足部） ---
  "足枷":         { parts: ["脚心", "脚趾缝"], feet: true, footFocus: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
  "丝带并踝":     { parts: ["脚心", "脚趾缝"], feet: true, footFocus: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
  "翘腿搭脚":     { parts: ["脚心", "脚趾缝"], feet: true, footFocus: true, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
  "俯卧跷脚":     { parts: ["脚心", "脚趾缝", "膝盖窝"], feet: true, footFocus: true, upright: false, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
  "仰卧倒挂":     { parts: ["脚心", "脚趾缝", "膝盖窝"], feet: true, footFocus: true, upright: false, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },

  // --- 多部位综合类（精准扣除遮挡/折叠盲区） ---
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

  // --- 站姿 / 坐地无露脚类（严禁足部部位及一切足部器具） ---
  "站立双手吊起": { parts: ["腋窝", "肚子", "腰侧", "膝盖窝", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
  "靠墙半蹲":     { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: true, eyesFree: true, earsFree: true, faceUp: true },
  "盘腿合十":     { parts: ["腋窝", "肚子", "腰侧", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
  "反坐椅背":     { parts: ["腋窝", "腰侧", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: false },
  "贴墙举手":     { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
  "背手端坐":     { parts: ["腋窝", "肚子", "腰侧", "大腿根", "脖子和耳后"], feet: false, upright: true, handsFree: false, eyesFree: true, earsFree: true, faceUp: true },
};

/**
 * 器具 → 真实有效部位适配表：
 * 杜绝「气垫梳挠肚子」「撸猫手套挠脖子」「电动牙刷缠头发」等现实不痒或不合理的组合！
 */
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

function getToolAllowedParts(tool) {
  if (!tool) return BODY_PARTS.slice();
  if (tool.spank || tool.massager) return ["脚心"];
  if (TOOL_PARTS[tool.name]) return TOOL_PARTS[tool.name];
  const s = String(tool.name || "");
  if (/梳|撸猫|猫爪|搓|刮|滚轮|指压板|脚心|足底|脚底/.test(s)) return ["脚心"];
  if (/牙刷|震动|按摩/.test(s)) return ["脚心", "脚趾缝", "腋窝", "腰侧", "膝盖窝"];
  return BODY_PARTS.slice();
}

function isFootOnlyTool(tool) {
  if (!tool) return false;
  if (tool.footOnly || tool.spank || tool.massager) return true;
  const allowed = getToolAllowedParts(tool);
  return allowed.every((p) => p === "脚心" || p === "脚趾缝");
}

/** 对玩家自行添加的自定义姿势做智能语义推导，同样防冲突 */
function getPostureProfile(name) {
  if (POSTURE_PROFILES[name]) return POSTURE_PROFILES[name];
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

/** 按事件/挑战/游戏的物理要求筛选所有兼容的姿势 */
function filterCompatiblePostures(reqs = {}) {
  const pool = settings.postures.filter((p) => {
    const prof = getPostureProfile(p);
    if (reqs.requireFeet && !prof.feet) return false;
    if (reqs.requireUpright && !prof.upright) return false;
    if (reqs.requireHandsFree && !prof.handsFree) return false;
    if (reqs.requireEyesFree && !prof.eyesFree) return false;
    if (reqs.requireEarsFree && !prof.earsFree) return false;
    if (reqs.requireFaceUp && !prof.faceUp) return false;
    if (reqs.fixedPart && !prof.parts.includes(reqs.fixedPart)) return false;
    return true;
  });
  return pool.length ? pool : settings.postures.slice();
}

const CRUELTY_NAME = { 1: "温和", 2: "残忍", 3: "极刑" };
const TIER_NAMES = ["温柔层", "残忍层", "地狱层"];
const TIER_ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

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

/**
 * 32 个挑战库（原有 12 个 + 新增 20 个高节目效果挑战）
 * 每个挑战均自带：desc（普通挠痒）、spankDesc（打脚心）、massagerDesc（脚心按摩仪）
 * 以及精准物理约束标签（requireFeet / requireHandsFree / requireEyesFree / requireEarsFree / requireFaceUp / fixedPart）
 */
const DEFAULT_CHALLENGES = [
  { name: "忍笑挑战",
    desc: "被{tool}挠{part}{dur}，全程不许笑出声。可以憋、可以扭，但笑出声即失败！",
    spankDesc: "被{spank}，全程不许笑出声。可以憋、可以扭，但笑出声即失败！",
    massagerDesc: "{massager}，全程不许笑出声。可以憋、可以扭，但笑出声即失败！" },
  { name: "木头人",
    desc: "保持姿势一动不动，被{tool}挠{part}{dur}。明显移动或躲闪即失败！",
    spankDesc: "保持姿势一动不动，被{spank}。明显移动或躲闪即失败！",
    massagerDesc: "保持姿势一动不动，{massager}。明显移动或躲闪即失败！" },
  { name: "静音模式",
    desc: "被{tool}挠{part}{dur}，不许发出任何声音（笑声、叫声、求饶通通算失败）！",
    spankDesc: "被{spank}，不许发出任何声音（惨叫、求饶通通算失败）！",
    massagerDesc: "{massager}，不许发出任何声音（笑声、叫声、求饶通通算失败）！" },
  { name: "高举双手", requireHandsFree: true,
    desc: "双臂高高举起{dur}不许放下，期间{part}随时会被{tool}偷袭。手放下来即失败！",
    spankDesc: "双臂高高举起不许放下，全程被{spank}。手放下来即失败！",
    massagerDesc: "双臂高高举起不许放下，同时{massager}。手放下来即失败！" },
  { name: "脚趾倔强", requireFeet: true, fixedPart: "脚心",
    desc: "被{tool}挠脚心{dur}，脚趾全程不许蜷缩。蜷了即失败！",
    spankDesc: "被{spank}，脚趾全程不许蜷缩。蜷了即失败！",
    massagerDesc: "{massager}，脚趾全程不许蜷缩。蜷了即失败！" },
  { name: "脚趾夹夹乐", requireFeet: true, fixedPart: "脚心",
    desc: "脚趾夹住一支笔（或小物件），被{tool}挠脚心{dur}。物件掉落即失败！",
    spankDesc: "脚趾夹住一支笔（或小物件），被{spank}。物件掉落即失败！",
    massagerDesc: "脚趾夹住一支笔（或小物件），同时{massager}。物件掉落即失败！" },
  { name: "挠痒背诗",
    desc: "在被{tool}挠{part}的同时完整背出一首古诗。背错或卡壳超过5秒即失败（限时{dur}）！",
    spankDesc: "在被{spank}的过程中完整背出一首古诗。背错或卡壳超过5秒即失败！",
    massagerDesc: "在{massager}的同时完整背出一首古诗。背错或卡壳超过5秒即失败！" },
  { name: "口算大师", requireEarsFree: true,
    desc: "被{tool}挠{part}的同时连续答对5道两位数加减法（对方出题）。答错2次即失败（限时{dur}）！",
    spankDesc: "在被{spank}的过程中连续答对5道两位数加减法（对方出题）。答错2次即失败！",
    massagerDesc: "在{massager}的同时连续答对5道两位数加减法（对方出题）。答错2次即失败！" },
  { name: "闻袜子挑战", requireFaceUp: true,
    desc: "鼻子前放上刚脱下来的袜子，同时被{tool}挠{part}{dur}。必须乖乖闻着保持呼吸，憋气或扭头躲开即失败！",
    spankDesc: "鼻子前放上刚脱下来的袜子，同时被{spank}。必须乖乖闻着保持呼吸，憋气或扭头躲开即失败！",
    massagerDesc: "鼻子前放上刚脱下来的袜子，同时{massager}。憋气或扭头躲开即失败！" },
  { name: "憋气大师",
    desc: "深吸一口气憋住，然后被{tool}狂挠{part}。每轮憋气15秒、共3轮，中途笑场漏气即失败（限时{dur}内完成）！",
    spankDesc: "深吸一口气憋住，然后被{spank}。每轮憋气15秒、共3轮，中途笑场漏气即失败！",
    massagerDesc: "深吸一口气憋住并{massager}。每轮憋气15秒、共3轮，中途笑场漏气即失败！" },
  { name: "撒娇模式",
    desc: "被{tool}挠{part}{dur}，全程必须用最嗲的撒娇语气说话，语气不够嗲即失败（对方裁定）！",
    spankDesc: "被{spank}，全程必须用最嗲的撒娇语气说话，语气不够嗲即失败（对方裁定）！",
    massagerDesc: "{massager}，全程必须用最嗲的撒娇语气说话，语气不够嗲即失败（对方裁定）！" },
  { name: "花式求饶",
    desc: "被{tool}挠{part}{dur}，必须不重样地花式求饶不许停嘴，但绝对不许说「停」字，说了即失败！",
    spankDesc: "被{spank}，必须不重样地花式求饶不许停嘴，但绝对不许说「停」字，说了即失败！",
    massagerDesc: "{massager}，必须不重样地花式求饶不许停嘴，但绝对不许说「停」字，说了即失败！" },
  // --- 新增 20 个高节目效果挑战 ---
  { name: "新闻联播", requireEyesFree: true, requireFaceUp: true,
    desc: "用极其严肃的播音腔朗读一段手机新闻或歌词，同时被{tool}挠{part}{dur}。破音、笑场或停顿超3秒即失败！",
    spankDesc: "用极其严肃的播音腔朗读一段手机新闻或歌词，同时被{spank}。破音、笑场或停顿超3秒即失败！",
    massagerDesc: "用极其严肃的播音腔朗读一段手机新闻或歌词，同时{massager}。破音、笑场或停顿超3秒即失败！" },
  { name: "霸总宣言",
    desc: "保持高冷霸总人设，被{tool}挠{part}{dur}期间必须一脸不屑地念「就这？」「你在玩火」，破功笑场即失败！",
    spankDesc: "保持高冷霸总人设，被{spank}期间必须一脸不屑地念「就这？」「你在玩火」，破功笑场即失败！",
    massagerDesc: "保持高冷霸总人设，{massager}期间必须一脸不屑地念「就这？」「你在玩火」，破功笑场即失败！" },
  { name: "深情对视", requireEyesFree: true, requireFaceUp: true,
    desc: "全程直视对方眼睛不许移开或紧闭双眼，同时被{tool}挠{part}{dur}。躲避视线超2秒即失败！",
    spankDesc: "全程直视对方眼睛不许移开或紧闭双眼，同时被{spank}。躲避视线超2秒即失败！",
    massagerDesc: "全程直视对方眼睛不许移开或紧闭双眼，同时{massager}。躲避视线超2秒即失败！" },
  { name: "反话大师",
    desc: "被{tool}挠{part}{dur}，全程只能说反话（「好舒服」「再用力点」「千万别停」），漏出「停/痒/不要/求你」任意一字即失败！",
    spankDesc: "被{spank}，全程只能说反话（「好舒服」「再来几下」），漏出「停/痛/不要/求你」任意一字即失败！",
    massagerDesc: "{massager}，全程只能说反话（「好舒服」「开最大档」），漏出「停/痒/不要/求你」任意一字即失败！" },
  { name: "机器人语音", requireEarsFree: true,
    desc: "被{tool}挠{part}{dur}，全程必须用毫无感情的机械电子音回答对方问的5个问题，带出笑声或颤音即失败！",
    spankDesc: "被{spank}，全程必须用毫无感情的机械电子音回答对方问的5个问题，带出笑声或颤音即失败！",
    massagerDesc: "{massager}，全程必须用毫无感情的机械电子音回答对方问的5个问题，带出笑声或颤音即失败！" },
  { name: "外语方言锁",
    desc: "被{tool}挠{part}{dur}，全程只能用英语或方言说话求饶，蹦出一个普通话字即失败！",
    spankDesc: "被{spank}，全程只能用英语或方言说话求饶，蹦出一个普通话字即失败！",
    massagerDesc: "{massager}，全程只能用英语或方言说话求饶，蹦出一个普通话字即失败！" },
  { name: "动物代笑",
    desc: "被{tool}挠{part}{dur}，每次忍不住想笑时只能用「喵~」或小狗叫代替，发出正常笑声即失败！",
    spankDesc: "被{spank}，每次忍不住想叫或笑时只能用「喵~」或小狗叫代替，发出正常声音即失败！",
    massagerDesc: "{massager}，每次忍不住想笑时只能用「喵~」或小狗叫代替，发出正常笑声即失败！" },
  { name: "手机打字员", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在手机聊天框完整打出对方指定的一句话（禁语音），期间被{tool}挠{part}{dur}。超时或错字超2个即失败！",
    spankDesc: "在手机聊天框完整打出对方指定的一句话（禁语音），期间被{spank}。未完成或错字超2个即失败！",
    massagerDesc: "在手机聊天框完整打出对方指定的一句话（禁语音），同时{massager}。超时或错字超2个即失败！" },
  { name: "灵魂画手", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在纸上或手机备忘录画出对方的肖像（或一只猫），期间被{tool}挠{part}{dur}。画得完全认不出（对方裁定）即失败！",
    spankDesc: "在纸上或手机备忘录画出对方的肖像（或一只猫），期间被{spank}。画得完全认不出即失败！",
    massagerDesc: "在纸上或手机备忘录画出对方的肖像（或一只猫），同时{massager}。画得完全认不出即失败！" },
  { name: "端水大师", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "双手平端一杯半满的水（或手背平放手机）坚持{dur}，期间被{tool}挠{part}。洒水或掉落即失败！",
    spankDesc: "双手平端一杯半满的水（或手背平放手机），期间被{spank}。洒水或掉落即失败！",
    massagerDesc: "双手平端一杯半满的水（或手背平放手机），同时{massager}。洒水或掉落即失败！" },
  { name: "一笔画直线", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在纸上或手机画板上连续画5条尽量笔直的线，期间被{tool}挠{part}{dur}。画成心电图即失败！",
    spankDesc: "在纸上或手机画板上连续画5条尽量笔直的线，期间被{spank}。画成心电图即失败！",
    massagerDesc: "在纸上或手机画板上连续画5条尽量笔直的线，同时{massager}。画成心电图即失败！" },
  { name: "叠硬币危机", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "单手把5枚硬币（或小物件）叠成一座高塔，期间被{tool}挠{part}{dur}。塔倒即失败！",
    spankDesc: "单手把5枚硬币（或小物件）叠成一座高塔，期间被{spank}。塔倒即失败！",
    massagerDesc: "单手把5枚硬币（或小物件）叠成一座高塔，同时{massager}。塔倒即失败！" },
  { name: "蝴蝶结考验", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在{dur}内把一根丝带或耳机线系成标准蝴蝶结，期间被{tool}挠{part}。未完成即失败！",
    spankDesc: "把一根丝带或耳机线系成标准蝴蝶结，期间被{spank}。未完成即失败！",
    massagerDesc: "在{massager}期间把一根丝带或耳机线系成标准蝴蝶结。未完成即失败！" },
  { name: "绕口令地狱",
    desc: "在被{tool}挠{part}的同时流利念完一段经典绕口令（如八百标兵奔北坡），嘴瓢超2次即失败（限时{dur}）！",
    spankDesc: "在被{spank}的同时流利念完一段经典绕口令，嘴瓢超2次即失败！",
    massagerDesc: "在{massager}的同时流利念完一段经典绕口令，嘴瓢超2次即失败！" },
  { name: "K歌不破音",
    desc: "清唱一首情歌副歌，同时被{tool}挠{part}{dur}。笑断气或跑调成鬼畜（对方裁定）即失败！",
    spankDesc: "清唱一首情歌副歌，同时被{spank}。笑断气或跑调成鬼畜即失败！",
    massagerDesc: "清唱一首情歌副歌，同时{massager}。笑断气或跑调成鬼畜即失败！" },
  { name: "彩虹屁永动机",
    desc: "被{tool}挠{part}{dur}，全程不间断夸奖对方优点，内容不许重复、冷场超3秒即失败！",
    spankDesc: "被{spank}，全程不间断夸奖对方优点，内容不许重复、冷场超3秒即失败！",
    massagerDesc: "{massager}，全程不间断夸奖对方优点，内容不许重复、冷场超3秒即失败！" },
  { name: "100减7倒数",
    desc: "被{tool}挠{part}的同时从100每次减7倒数（100、93、86…），连续答对8个才过关，算错或卡壳5秒即失败（限时{dur}）！",
    spankDesc: "被{spank}的同时从100每次减7倒数，连续答对8个才过关，算错或卡壳5秒即失败！",
    massagerDesc: "{massager}的同时从100每次减7倒数，连续答对8个才过关，算错或卡壳5秒即失败！" },
  { name: "慢动作折磨", noElectric: true,
    desc: "被{tool}以极慢、极轻的羽毛级节奏折磨{part}{dur}（比快挠更致命），全程不许扭腰躲闪！",
    spankDesc: "被{spank}（每次落下前慢速停顿制造悬念），全程不许提前缩脚躲闪！",
    massagerDesc: "将按摩仪调至轻柔低频挡，{massager}（越轻越痒），全程不许扭腰躲闪！" },
  { name: "未知心理战",
    desc: "闭眼保持{dur}，对方用{tool}在{part}附近时停时挠打心理战，提前缩身体或惊叫超2次即失败！",
    spankDesc: "闭眼接受{spank}，对方每次落手前故意虚晃停顿，提前缩脚或惊叫超2次即失败！",
    massagerDesc: "闭眼接受{massager}，对方中途随时开关切换挡位，惊叫或乱动超2次即失败！" },
  { name: "脚尖芭蕾", requireFeet: true, fixedPart: "脚心",
    desc: "双脚脚尖绷直像跳芭蕾一样坚持{dur}，同时被{tool}挠脚心。脚尖松懈回勾即失败！",
    spankDesc: "双脚脚尖绷直像跳芭蕾一样坚持，同时被{spank}。脚尖松懈回勾即失败！",
    massagerDesc: "双脚脚尖绷直像跳芭蕾一样坚持，同时{massager}。脚尖松懈回勾即失败！" },
];

// 24 条拷问库（原有 6 条 + 新增 18 条）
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

// 15 个游戏格玩法（原有 3 个 + 新增 12 个）
const DEFAULT_MINIGAMES = [
  { name: "猜数字", requireEarsFree: true, desc: "{master}心里想一个 1~100 的数字，{victim}最多猜 7 次，每次提示「大了/小了」。7 次内猜中即获胜！" },
  { name: "24点", requireEarsFree: true, desc: "{master}随机报出 4 个 1~10 的数字，{victim}在 60 秒内用加减乘除算出 24 即获胜（可心算或口述过程）！" },
  { name: "脚心写字猜字", requireFeet: true, noSpecialFootTool: true, desc: "{master}用手指在{victim}的一只脚心上一笔一画写一个字，同时用轮盘器具干扰另一只脚心或目标部位，{victim}最多猜 3 次，猜中即获胜！" },
  { name: "成语接龙", requireEarsFree: true, desc: "{master}起头说一个四字成语，两人轮流接龙（可谐音），{victim}在干扰下坚持完成 6 轮不卡壳（每轮限时 8 秒）即获胜！" },
  { name: "逛三园·限词轰炸", requireEarsFree: true, desc: "{master}指定主题（如水果/城市/动漫角色/奶茶品牌），{victim}顶着干扰在 45 秒内说出 10 个不重复答案即获胜！" },
  { name: "五秒快问快答", requireEarsFree: true, desc: "{master}连抛 5 道快问（脑筋急转弯或两人回忆），每题 5 秒内作答，{victim}答对 4 题即获胜！" },
  { name: "听前奏猜歌", requireEarsFree: true, desc: "{master}哼唱或播放 5 秒前奏（共 3 首），{victim}在干扰下猜中 2 首即获胜！" },
  { name: "数字倒背大师", requireEarsFree: true, desc: "{master}口头念出一串 7 位随机数字，经 10 秒干扰后，{victim}完整倒背出来即获胜！" },
  { name: "反义词闪电战", requireEarsFree: true, desc: "{master}连续报出 8 个词（高、冷、甜、快…），{victim}顶着干扰每词 2 秒内说出反义词，错不超过 1 个即胜！" },
  { name: "脚心画图形", requireFeet: true, noSpecialFootTool: true, desc: "{master}用手指在{victim}的一只脚心画简单图案（五角星/爱心/猫/房子/太阳），同时用轮盘器具干扰另一只脚心或目标部位，{victim}最多猜 3 次猜中即获胜！" },
  { name: "精准盲估15秒", desc: "{victim}闭眼默数 15 秒并喊「停」（全程受干扰），实际时间误差在 ±2 秒以内即获胜！" },
  { name: "黑白配·反向扭头", requireEyesFree: true, requireFaceUp: true, desc: "{master}指向前后左右四个方向，{victim}的头必须往反方向扭，连续 5 次没被带偏即获胜！" },
  { name: "禁语陷阱聊天", requireEarsFree: true, desc: "{master}暗定一个高频字（如「我」「你」「不」），两人聊天 60 秒，{victim}边受干扰边应答，全程没说出禁字即获胜！" },
  { name: "歌词接龙", requireEarsFree: true, desc: "{master}念或唱一句流行歌前句，{victim}顶着干扰接出下一句，3 题对 2 题即获胜！" },
  { name: "情侣默契二选一", requireEarsFree: true, desc: "{master}出 5 道关于自己的二选一（如「我更爱喝奶茶还是咖啡」），{victim}顶着干扰答对 4 道即获胜！" },
];

const SOCK_EVENTS = [
  "脱掉一只袜子！脚心防御力 -50%…",
  "脱掉两只袜子！从此光脚上阵，自求多福。",
  "幸运！允许穿回一只袜子（如果已经光脚的话）。",
  "由对方亲自帮你脱袜子——动作会很慢，极具仪式感…",
];

const REROLL_REWARD = {
  icon: "🎲",
  text: "获得重抽卡！在任何惩罚/挑战的判决出来后，可以用它把姿势、部位、器具、时长整套重抽一次。",
  reroll: true,
};

const DUEL_REWARD = {
  icon: "🤝",
  text: "甜蜜共生对决！双方互挠 30 秒看谁先笑出声，赢的一方免费获得一张重抽卡（或休息 3 分钟）。",
  reroll: true,
};

const DEFAULT_REWARDS = [
  { icon: "🛋️", text: "休息5分钟！对方还要给你捏捏肩放松一下。" },
  { icon: "🧃", text: "喝饮料时间！对方去给你倒一杯你喜欢的饮料。" },
  { icon: "🦶", text: "顺风顺水！直接前进2格！", move: 2 },
  { icon: "🛡️", text: "获得免罚护体卡！下一个惩罚格自动失效。", shield: true },
  { ...REROLL_REWARD },
  { ...DUEL_REWARD },
];

// 6 种持续 3 回合的「契约格」情侣词条
const COUPLE_PACTS = [
  { id: "taboo",  name: "禁语契约", desc: "接下来 3 回合内禁止说出「痒 / 停 / 不要」，漏说一次由对方免费试挠 15 秒！" },
  { id: "pet",    name: "爱称契约", desc: "接下来 3 回合每次开口说话前必须先叫对方专属称呼，漏叫一次免费加挠 15 秒！" },
  { id: "meow",   name: "喵语契约", desc: "接下来 3 回合每句话结尾都要加上「喵~」，忘说一次免费加挠 15 秒！" },
  { id: "slow",   name: "极慢变奏", desc: "触感变奏！接下来 3 回合遭遇惩罚时，改用极慢、极轻的羽毛级节奏折磨！" },
  { id: "cool",   name: "清凉变奏", desc: "触感变奏！接下来 3 回合遭遇惩罚时，先用冰凉湿巾或护手霜轻抹目标部位再上器具！" },
  { id: "half",   name: "命运减负", desc: "幸运契约！接下来 3 回合遭遇惩罚时，时长轮盘自动减半（最低 30 秒）！", durMult: 0.5 },
];

const DEFAULT_ULTIMATE =
  "认输者将被【彻底拘束】（绑好手脚，完全不能反抗），协助者可以使用工具库里的所有工具，挠任何部位、任意时长，直到TA满意为止。求饶无效，认输无效，这一次没有暂停键。";

/* ---------------- 设置加载与 Rev 5 无损自动迁移 ---------------- */
function defaultSettings() {
  return {
    victim: "宝贝",
    master: "主人",
    tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
    postures: DEFAULT_POSTURES.slice(),
    massager: true,   // 现改为「脚心按摩仪」特别惩罚器具开关
    spank: false,
    rev: SETTINGS_REV,
    layers: 3,
    ultimate: DEFAULT_ULTIMATE,
    chalReward: "",
    chalFail: "",
    winReward: "",
    challenges: DEFAULT_CHALLENGES.map((c) => ({ ...c })),
    minigames: DEFAULT_MINIGAMES.map((g) => ({ ...g })),
    interrogations: DEFAULT_INTERROGATIONS.slice(),
    rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
  };
}

let settings = defaultSettings();

function loadSettings() {
  settings = defaultSettings();
  let savedRev = SETTINGS_REV;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === "object") {
        savedRev = Number(s.rev) || 0;
        Object.assign(settings, s);
      }
    } else {
      const rawV1 = localStorage.getItem(LS_KEY_V1);
      if (rawV1) {
        savedRev = 0;
        const s1 = JSON.parse(rawV1);
        if (s1 && typeof s1 === "object") {
          if (s1.victim) settings.victim = s1.victim;
          if (s1.master) settings.master = s1.master;
          if (s1.ultimate) settings.ultimate = s1.ultimate;
          if (Array.isArray(s1.tools) && s1.tools.length) settings.tools = s1.tools;
        }
      }
    }
  } catch (e) {}

  if (!Array.isArray(settings.tools) || !settings.tools.length) settings.tools = DEFAULT_TOOLS.map((t) => ({ ...t }));
  if (!Array.isArray(settings.postures) || !settings.postures.length) settings.postures = DEFAULT_POSTURES.slice();
  if (!Array.isArray(settings.challenges)) settings.challenges = DEFAULT_CHALLENGES.map((c) => ({ ...c }));
  if (!Array.isArray(settings.minigames)) settings.minigames = DEFAULT_MINIGAMES.map((g) => ({ ...g }));
  if (!Array.isArray(settings.interrogations)) settings.interrogations = DEFAULT_INTERROGATIONS.slice();
  if (!Array.isArray(settings.rewards)) settings.rewards = DEFAULT_REWARDS.map((r) => ({ ...r }));
  if (typeof settings.winReward !== "string") settings.winReward = "";
  if (typeof settings.massager !== "boolean") settings.massager = true;
  settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(settings.layers) || MIN_LAYERS));

  if (savedRev < 3) {
    settings.rewards = settings.rewards.filter((r) => !/投喂|零食|吃点/.test(r.text || ""));
    if (!settings.rewards.some((r) => r.reroll)) settings.rewards.push({ ...REROLL_REWARD });
  }
  // Rev 5~6 升级：合入新增姿势/挑战/游戏/拷问，并同步最新物理防冲突约束（保留玩家自定义项）
  if (savedRev < SETTINGS_REV) {
    DEFAULT_POSTURES.forEach((p) => {
      if (!settings.postures.includes(p)) settings.postures.push(p);
    });
    settings.challenges = settings.challenges.map((c) => {
      const def = DEFAULT_CHALLENGES.find((d) => d.name === c.name);
      return def ? { ...c, ...def } : c;
    });
    DEFAULT_CHALLENGES.forEach((def) => {
      if (!settings.challenges.some((c) => c.name === def.name)) settings.challenges.push({ ...def });
    });
    settings.minigames = settings.minigames.map((g) => {
      const def = DEFAULT_MINIGAMES.find((d) => d.name === g.name);
      return def ? { ...g, ...def } : g;
    });
    DEFAULT_MINIGAMES.forEach((def) => {
      if (!settings.minigames.some((g) => g.name === def.name)) settings.minigames.push({ ...def });
    });
    DEFAULT_INTERROGATIONS.forEach((txt) => {
      if (!settings.interrogations.includes(txt)) settings.interrogations.push(txt);
    });
    if (!settings.rewards.some((r) => /甜蜜共生/.test(r.text || ""))) {
      settings.rewards.push({ ...DUEL_REWARD });
    }
    settings.rev = SETTINGS_REV;
    saveSettings();
  }
}

function saveSettings() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(settings)); } catch (e) {}
}

/* ---------------- 层数与设置厅实时概览 ---------------- */
const MIN_LAYERS = 3;
const MAX_LAYERS = 7;

function renderLayersPreview(layers) {
  const wrap = $("#layers-preview");
  if (!wrap) return;
  wrap.style.gridTemplateColumns = `repeat(${layers}, minmax(0, 1fr))`;
  wrap.innerHTML = "";
  for (let i = 0; i < layers; i++) {
    const t = Math.min(2, Math.floor((i * 3) / layers));
    const el = document.createElement("div");
    el.className = `tier-pill t${t}`;
    el.textContent = `${i + 1}F ${TIER_NAMES[t].slice(0, 2)}`;
    wrap.appendChild(el);
  }
}

function updateSetupSummary() {
  const v = ($("#input-victim")?.value || "").trim() || "宝贝";
  const m = ($("#input-master")?.value || "").trim() || "主人";
  const sv = $("#sum-victim"), sm = $("#sum-master");
  if (sv) sv.textContent = v;
  if (sm) sm.textContent = m;

  const sl = $("#sum-layers");
  if (sl) sl.textContent = `${settings.layers} 层 · ${settings.layers * LAYER_SIZE} 格`;

  const massagerOn = $("#input-massager")?.checked;
  const spankOn = $("#input-spank")?.checked;
  const toolCount = settings.tools.length + (massagerOn ? 1 : 0) + (spankOn ? 1 : 0);
  const st = $("#sum-tools");
  if (st) st.textContent = `${toolCount} 件`;
  const tBadge = $("#tool-count-badge");
  if (tBadge) tBadge.textContent = `${settings.tools.length} 件基础器具`;

  const sp = $("#sum-postures");
  if (sp) sp.textContent = `${settings.postures.length} 种 · 每轮智能适配`;
  const pBadge = $("#posture-count-badge");
  if (pBadge) pBadge.textContent = `${settings.postures.length} 种`;

  const mod = [];
  if (massagerOn) mod.push("脚心按摩仪");
  if (spankOn) mod.push("打脚心");
  const smod = $("#sum-modules");
  if (smod) smod.textContent = mod.length ? mod.join(" / ") : "基础器具模式";
}

function refreshLimits() {
  const slider = $("#input-layers");
  slider.max = MAX_LAYERS;
  settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(slider.value) || MIN_LAYERS));
  slider.value = settings.layers;
  $("#layers-value").textContent = `${settings.layers} 层`;
  renderLayersPreview(settings.layers);

  const layersNote = $("#layers-note");
  layersNote.textContent = `自由选择 ${MIN_LAYERS} ~ ${MAX_LAYERS} 层；层数越多难度爬坡越舒缓，总格数 ${settings.layers * LAYER_SIZE} 格。`;
  layersNote.className = "field-note";

  const postureNote = $("#posture-note");
  postureNote.textContent = `当前收录 ${settings.postures.length} 种姿势（至少保留 1 种）；每轮事件独立抽取并自动规避不可触及部位与动作冲突。`;
  postureNote.className = "field-note";
  updateSetupSummary();
}

function renderToolList() {
  const wrap = $("#tool-list");
  wrap.innerHTML = "";
  settings.tools.forEach((t, i) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.innerHTML =
      `<span class="cruelty-gem lvl-${t.cruelty}" title="${CRUELTY_NAME[t.cruelty]}"></span>` +
      `<span>${esc(t.name)}</span>` +
      `<span class="cruelty-tag">${CRUELTY_NAME[t.cruelty]}</span>`;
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
          cardHTML({ icon: "warn", title: "不可继续删减", desc: "姿态典库至少须保留 1 种姿势。" }),
          [{ text: "知道了", value: 1 }]
        );
        return;
      }
      settings.postures.splice(i, 1);
      saveSettings();
      renderPostureList();
      refreshLimits();
      AudioFX.tick();
    };
    chip.appendChild(del);
    wrap.appendChild(chip);
  });
}

/* ---------------- 棋盘生成（含赌徒 / 密卡 / 契约新格） ---------------- */
const LAYER_SIZE = 18;
let TOTAL = 54;
let GOAL = 53;

const CELL_META = {
  start:       { icon: "start",       label: "起点", swatch: "#8996ab", brief: "本层出发点，安全休整无事件" },
  punish:      { icon: "punish",      label: "惩罚", swatch: "#d9456b", brief: "姿势、部位、器具、时长四连抽裁决" },
  challenge:   { icon: "challenge",   label: "挑战", swatch: "#4f8de3", brief: "智能匹配姿势与干扰，成则过关、败则加倍" },
  interrogate: { icon: "interrogate", label: "拷问", swatch: "#e0a548", brief: "如实照做即过关，硬挺则上刑拷问" },
  minigame:    { icon: "minigame",    label: "游戏", swatch: "#e57a44", brief: "15种互动博弈，顶着干扰迎战，胜过关、败受罚" },
  sock:        { icon: "sock",        label: "袜子", swatch: "#9e76eb", brief: "穿脱袜子事件，改变足底防线" },
  gamble:      { icon: "gamble",      label: "赌徒", swatch: "#f0c05a", brief: "保守小罚或掷骰赌命：4~6赢重抽卡，1~3加倍惩罚" },
  mystery:     { icon: "mystery",     label: "密卡", swatch: "#b88cff", brief: "3张鎏金密卡现场翻牌，惊喜或加码未知揭晓" },
  curse:       { icon: "curse",       label: "契约", swatch: "#42c7c2", brief: "签订持续3回合的情侣趣味契约或触感变奏" },
  reward:      { icon: "reward",      label: "奖励", swatch: "#35b889", brief: "休息、前进、护体卡、重抽卡或甜蜜共生对决" },
  reverse:     { icon: "reverse",     label: "反杀", swatch: "#f5d073", brief: "极稀有！反客为主，掷骰反击协助者" },
  portal:      { icon: "portal",      label: "传送", swatch: "#7782ff", brief: "末层陷阱，坠回上一层同位" },
  stairs:      { icon: "stairs",      label: "入口", swatch: "#e7c888", brief: "中心圣门，触达自动登上下一层" },
  goal:        { icon: "goal",        label: "终点", swatch: "#fae29f", brief: "最终王冠，须恰好踩中方算通关" },
};

let board = [];

const layerOf = (pos) => Math.floor(pos / LAYER_SIZE);
const tierOf = (layer) => Math.min(2, Math.floor((layer * 3) / state.layers));
const layerName = (layer) => `${layer + 1}F ${TIER_NAMES[tierOf(layer)]}`;

function buildBoard() {
  TOTAL = state.layers * LAYER_SIZE;
  GOAL = TOTAL - 1;
  board = new Array(TOTAL);
  for (let i = 0; i < state.layers; i++) {
    const base = i * LAYER_SIZE;
    board[base] = { type: "start", label: i === 0 ? "起点" : `${i + 1}层` };
    board[base + 17] = i === state.layers - 1 ? { type: "goal" } : { type: "stairs" };
  }
  buildLayerContent(0);
}

function buildLayerContent(layer) {
  const tier = tierOf(layer);
  const isFinal = layer === state.layers - 1;

  const counts = {
    punish: isFinal ? 3 : 4,
    challenge: 3,
    interrogate: isFinal ? 1 : 2,
    minigame: 1,
    sock: 1,
    reward: tier === 0 ? 2 : 1,
    gamble: 1,
    mystery: 1,
    curse: 1,
  };
  if (layer >= 1) counts.reverse = 1;
  if (isFinal) counts.portal = 2;

  if (!settings.challenges.length) delete counts.challenge;
  if (!settings.minigames.length) delete counts.minigame;
  if (!settings.interrogations.length) delete counts.interrogate;
  if (!settings.rewards.length) delete counts.reward;

  let total = Object.values(counts).reduce((s, n) => s + n, 0);
  const fillPool = ["punish"];
  if (counts.challenge) fillPool.push("challenge");
  if (counts.minigame) fillPool.push("minigame");
  while (total < 16) { counts[pick(fillPool)]++; total++; }
  while (total > 16) {
    if (counts.punish > 2) counts.punish--;
    else if (counts.challenge > 2) counts.challenge--;
    else if (counts.interrogate > 1) counts.interrogate--;
    else if (counts.reward > 1) counts.reward--;
    else break;
    total--;
  }
  if (counts.challenge && Math.random() < 0.45 && counts.punish > 2) {
    counts.punish--; counts.challenge++;
  }

  const types = [];
  for (const [type, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i++) types.push(type);
  }
  const mixed = shuffle(types);

  const base = layer * LAYER_SIZE;
  for (let local = 1; local <= 16; local++) {
    const type = mixed[local - 1];
    const cell = { type };
    if (type === "challenge") cell.tpl = pick(settings.challenges);
    if (type === "interrogate") cell.tpl = pick(settings.interrogations);
    if (type === "sock") cell.tpl = pick(SOCK_EVENTS);
    if (type === "reward") cell.tpl = pick(settings.rewards);
    if (type === "minigame") cell.tpl = pick(settings.minigames);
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
  posture: "",
  lastPosture: "",
  visitedLayers: [0],
  pact: null, // { id, name, desc, turnsLeft, durMult? }
  dexTab: "all",
  unreadLogs: false,
};

/* ---------------- HUD 统一同步 ---------------- */
function buildRelicsHtml() {
  const pills = [];
  if (state.shield) pills.push(`<span class="relic-pill shield">护体免罚</span>`);
  if (state.rerollCards > 0) pills.push(`<span class="relic-pill reroll">重抽卡 ×${state.rerollCards}</span>`);
  if (state.pact) pills.push(`<span class="relic-pill pact" title="${esc(state.pact.desc)}">${esc(state.pact.name)} · ${state.pact.turnsLeft}回合</span>`);
  return pills.join("");
}

function syncHUD() {
  const postureText = state.posture || "每轮随机";
  const pb = $("#posture-badge");
  if (pb) pb.textContent = state.posture ? `上轮 · ${state.posture}` : "姿态 · 每轮随机";
  const sp = $("#side-posture");
  if (sp) sp.textContent = postureText;
  const mp = $("#mobile-posture-val");
  if (mp) mp.textContent = postureText;

  const hp = $("#header-players");
  if (hp) hp.textContent = `${settings.victim} · ${settings.master}`;

  const relicsHtml = buildRelicsHtml();
  const hr = $("#header-relics");
  if (hr) hr.innerHTML = relicsHtml;
  const sr = $("#side-relics");
  if (sr) sr.innerHTML = relicsHtml;
  const mr = $("#mobile-relics");
  if (mr) mr.innerHTML = relicsHtml;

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
  if (left <= 0) { el.textContent = "已抵终点圣殿"; return; }
  const extras = [];
  if (state.shield) extras.push("护体中");
  if (state.rerollCards > 0) extras.push(`重抽卡×${state.rerollCards}`);
  if (state.pact) extras.push(`${state.pact.name}(${state.pact.turnsLeft})`);
  el.textContent = `距终点还剩 ${left} 格` + (extras.length ? ` · ${extras.join(" · ")}` : "");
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
  tabs.innerHTML = "";
  for (let i = 0; i < state.layers; i++) {
    const tab = document.createElement("div");
    tab.className = "layer-tab";
    tab.dataset.layer = i;
    tab.innerHTML = `<span class="tab-dot"></span><span>${i + 1}F ${TIER_NAMES[tierOf(i)].slice(0, 2)}</span>`;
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
  const order = ["punish", "challenge", "interrogate", "minigame", "gamble", "mystery", "curse", "sock", "reward", "reverse", "portal", "stairs", "goal"];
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
        setInspector(`${meta.label}格 · ${meta.brief}`);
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
  deco.innerHTML =
    `<span class="deco-chapter">CHAPITRE ${TIER_ROMAN[layer] || layer + 1}</span>` +
    `<span class="deco-name">${layerName(layer)}</span>`;
  boardEl.appendChild(deco);

  for (let local = 0; local < LAYER_SIZE; local++) {
    const pos = layer * LAYER_SIZE + local;
    const cell = board[pos];
    const meta = CELL_META[cell.type];
    const el = document.createElement("div");
    el.className = `cell type-${cell.type}`;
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

    const inspectText = `${local === 17 ? "中心" : "#" + String(local + 1).padStart(2, "0")} ${cell.label || meta.label}格 · ${meta.brief}`;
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
  $("#layer-badge").textContent = layerName(layer);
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

/* ---------------- 日志 & 移动端抽屉 ---------------- */
function addLog(text, important = false) {
  const log = $("#log");
  const div = document.createElement("div");
  div.className = "log-entry" + (important ? " important" : "");
  div.textContent = text;
  log.prepend(div);
  while (log.children.length > 60) log.lastChild.remove();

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

/* ---------------- 弹窗系统 ---------------- */
const overlay = $("#modal-overlay");
const modalEl = $("#modal");

function closeModal() {
  overlay.classList.remove("active");
  modalEl.classList.remove("wide", "dex-modal");
}

function showAutoModal(html, ms = 2000) {
  return new Promise((resolve) => {
    modalEl.classList.remove("wide", "dex-modal");
    modalEl.innerHTML = html;
    overlay.classList.add("active");
    setTimeout(() => { closeModal(); resolve(); }, ms);
  });
}

function showModal(html, buttons) {
  return new Promise((resolve) => {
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
        AudioFX.tick();
        closeModal();
        resolve(b.value);
      };
      wrap.appendChild(btn);
    });
    modalEl.appendChild(wrap);
    overlay.classList.add("active");
  });
}

function cardHTML({ icon, tag, tagCls, title, desc, sub }) {
  return (
    renderEmblem(icon) +
    (tag ? `<span class="modal-tag ${tagCls}">${tag}</span>` : "") +
    `<h2>${title}</h2>` +
    (desc ? `<p class="modal-desc">${desc}</p>` : "") +
    (sub ? `<p class="modal-sub">${sub}</p>` : "")
  );
}

/* ---------------- 蒙特卡洛高定轮盘（HiDPI + 智能切片防拥挤） ---------------- */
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

/**
 * 轮盘扇区美化与防拥挤：
 * - 若条目过少（1~2项，如足枷专攻脚心/脚趾缝），自动交替扩展为 4 扇区保证转盘视觉与拨片节奏
 * - 若条目过多（> maxSlots，如 26 种姿势），先按真实权重定出中奖者，再拼出清晰可读的扇区盘面
 */
function buildDisplayWheel(fullItems, preChosenIndex = -1, maxSlots = 10) {
  const winnerIdx = preChosenIndex >= 0 ? preChosenIndex : weightedPick(fullItems, (it) => it.weight || 1);
  const winner = fullItems[winnerIdx];
  if (fullItems.length === 1) {
    return { items: [winner, winner, winner, winner], chosen: 0 };
  }
  if (fullItems.length === 2) {
    const alt = [fullItems[0], fullItems[1], fullItems[0], fullItems[1]];
    return { items: alt, chosen: winnerIdx };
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
    const rawLabel = items[i].label;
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

/**
 * 多座轮盘同步旋转（支持 3 盘或 4 盘；电脑一字排开，手机 2x2 / 2+1 同屏免滚动）
 * defs: [{ name, items, preChosenIndex? }]
 */
function spinWheelsMulti(title, defs, adaptNoteText = "") {
  return new Promise((resolve) => {
    modalEl.classList.remove("dex-modal");
    modalEl.classList.add("wide");
    const isQuad = defs.length === 4;
    const isMobile = window.innerWidth <= 720;
    const cssSize = isMobile
      ? Math.max(122, Math.min(148, Math.floor((window.innerWidth - 64) / 2)))
      : isQuad
        ? Math.min(204, Math.floor((Math.min(980, window.innerWidth - 88) - 54) / 4))
        : Math.min(238, Math.floor((Math.min(920, window.innerWidth - 88) - 60) / 3));

    const eyebrow = isQuad ? "QUADRUPLE ROULETTE · 智能适配" : "TRIPLE ROULETTE · 智能适配";
    let html = `<div class="wheel-modal-eyebrow">${eyebrow}</div><h2>${title}</h2>`;
    html += `<div class="wheels-row${isQuad ? " quad" : ""}">`;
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
    html += `</div><p class="modal-sub" id="wheel-status">${defs.length} 座轮盘同步转动…</p>`;
    html += `<div id="wheel-adapt-wrap"></div>`;
    modalEl.innerHTML = html;
    overlay.classList.add("active");

    const wheels = defs.map((d, i) => {
      const { ctx, size } = setupHiDPICanvas($(`#wheel-c${i}`), cssSize);
      const { items, chosen } = buildDisplayWheel(d.items, d.preChosenIndex ?? -1, isMobile ? 9 : 10);
      const seg = (Math.PI * 2) / items.length;
      const spins = 4 + rand(2);
      return {
        items, ctx, size, chosen, seg,
        ptr: $(`#wheel-p${i}`),
        finalRot: spins * Math.PI * 2 - (chosen + 0.5) * seg,
        duration: 2100 + i * 480 + rand(220),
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
            if (i === 0 || (wheels[0].done && i === 1)) AudioFX.wheelTick();
            kickPointer(w.ptr);
            w.lastSeg = pointerSeg;
          }
        } else if (!w.done) {
          w.done = true;
          drawWheel(w.ctx, w.size, w.items, w.finalRot, w.chosen);
          AudioFX.ding();
          $(`#wheel-r${i}`).innerHTML = `<span class="mini-banner">${esc(w.items[w.chosen].label)}</span>`;
        }
      });
      if (!allDone) {
        requestAnimationFrame(frame);
      } else {
        $("#wheel-status").textContent = "命运已裁决";
        if (adaptNoteText) {
          $("#wheel-adapt-wrap").innerHTML = `<div class="adapt-note">${esc(adaptNoteText)}</div>`;
        }
        setTimeout(() => { closeModal(); resolve(wheels.map((w) => w.items[w.chosen])); }, 1650);
      }
    }
    setTimeout(() => requestAnimationFrame(frame), 360);
  });
}

/* ---------------- 三元联合防冲突抽签引擎（姿势 × 部位 × 器具） ---------------- */
function toolItems(tier, minCruelty = 1, prof = { parts: BODY_PARTS, feet: true }, { fixedPart = "", noSpecialFootTool = false, noElectric = false } = {}) {
  const all = settings.tools.slice();
  if (settings.massager && prof.feet && !noSpecialFootTool) all.push({ ...MASSAGER_TOOL });
  if (settings.spank && prof.feet && !noSpecialFootTool) all.push({ ...SPANK_TOOL });

  const candidateParts = fixedPart ? [fixedPart] : prof.parts;

  // 第一优先级：物理与体感兼容（器具至少能有效作用于当前姿势的某个可达部位）
  let compatible = all.filter((t) => {
    if ((t.spank || t.massager) && !prof.feet) return false;
    if (noElectric && /电动|震动/.test(t.name)) return false;
    const allowed = getToolAllowedParts(t);
    return candidateParts.some((p) => allowed.includes(p));
  });
  if (!compatible.length) {
    // 极端情况（如用户把通用器具删光只剩脚部器具）兜底：保留全池避免报错
    compatible = all.slice();
  }

  // 第二优先级：在已物理兼容的器具中满足残忍度下限（绝不为了残忍度牺牲物理合理性）
  let pool = compatible.filter((t) => t.cruelty >= minCruelty);
  if (!pool.length) pool = compatible;

  return pool.map((t) => ({
    label: t.name,
    value: t,
    weight: (TOOL_WEIGHTS[tier][t.cruelty] || 1) * (NAME_BIAS[t.name] || 1),
  }));
}

function scaleMinutes(v, mult) {
  const raw = Math.min(30, v * mult);
  if (raw >= 3) return Math.round(raw);
  return Math.max(0.5, Math.round(raw * 2) / 2);
}

function durationItems(tier, mult = 1) {
  const merged = new Map();
  DURATION_WHEELS[tier].forEach((d) => {
    const v = scaleMinutes(d.v, mult);
    merged.set(v, (merged.get(v) || 0) + d.w);
  });
  return [...merged.keys()]
    .sort((a, b) => a - b)
    .map((v) => ({ label: fmtMin(v), value: v, weight: merged.get(v) }));
}

/**
 * 三元联合智能四连抽 / 三连抽：
 * 1) 按挑战/游戏物理要求筛选并抽取本轮姿势（避免连续两轮重样）
 * 2) 在该姿势物理可达的器具中按权重预抽本轮器具（例如贴墙举手绝不出现气垫梳/撸猫手套/按摩仪/打脚心）
 * 3) 求「姿势可达部位 ∩ 器具适用部位」交集来确定本轮最终部位（例如足枷只抽脚心/脚趾缝；抽中气垫梳/撸猫手套必锁定脚心；抽中电动牙刷自动避开颈耳与全身）
 * 4) 所有轮盘同步旋转，最终落点 100% 物理自洽、零违和感！
 */
async function spinSmartCombo(tier, { minCruelty = 1, durMult = 1, withPosture = true, reqs = {}, fixedPart = "" } = {}) {
  const effectiveMult = state.pact?.durMult ? durMult * state.pact.durMult : durMult;

  let chosenPosture = "";
  let postureDefs = null;
  let profile = { parts: BODY_PARTS.slice(), feet: true, footFocus: false };
  const adaptHints = [];

  if (withPosture && settings.postures.length) {
    const eligible = filterCompatiblePostures(reqs);
    const nonRepeat = eligible.length > 1 ? eligible.filter((p) => p !== state.lastPosture) : eligible;
    chosenPosture = pick(nonRepeat);
    profile = getPostureProfile(chosenPosture);

    const postureItems = eligible.map((p) => ({ label: p, value: p, weight: 1 }));
    postureDefs = {
      name: "姿势",
      items: postureItems,
      preChosenIndex: eligible.indexOf(chosenPosture),
    };
  }

  // 1) 构建当前姿势兼容的器具池，并按权重预抽中奖器具
  const tools = toolItems(tier, minCruelty, profile, {
    fixedPart,
    noSpecialFootTool: !!reqs.noSpecialFootTool,
    noElectric: !!reqs.noElectric,
  });
  const chosenToolIdx = weightedPick(tools, (it) => it.weight || 1);
  const chosenTool = tools[chosenToolIdx].value;

  // 2) 按「姿势可达部位 ∩ 器具适用部位」精确确定中奖部位
  const toolAllowed = getToolAllowedParts(chosenTool);
  const validPartsForTool = profile.parts.filter((p) => toolAllowed.includes(p));
  const finalPart = fixedPart
    ? fixedPart
    : (chosenTool.spank || chosenTool.massager)
      ? "脚心"
      : validPartsForTool.length
        ? pick(validPartsForTool)
        : pick(profile.parts);

  // 组装友好智能适配说明（揭示给玩家看系统到底有多贴心）
  if (chosenPosture) {
    if (profile.footFocus) adaptHints.push(`${chosenPosture}专攻足部`);
    else if (!profile.feet) adaptHints.push("已屏蔽足部及足部器具");
  }
  if (!fixedPart && !chosenTool.spank && !chosenTool.massager && toolAllowed.length < BODY_PARTS.length) {
    adaptHints.push(`${chosenTool.name}仅匹配有效敏感区（${finalPart}）`);
  }

  const durs = durationItems(tier, effectiveMult);
  const defs = [];
  let idxPosture = -1, idxPart = -1, idxTool = -1, idxDur = -1;

  if (postureDefs) { idxPosture = defs.length; defs.push(postureDefs); }
  if (!fixedPart) {
    const displayParts = profile.parts.includes(finalPart) ? profile.parts : [finalPart, ...profile.parts];
    const partItemsList = displayParts.map((p) => ({ label: p, value: p, weight: 1 }));
    idxPart = defs.length;
    defs.push({
      name: "部位",
      items: partItemsList,
      preChosenIndex: displayParts.indexOf(finalPart),
    });
  }
  idxTool = defs.length;
  defs.push({ name: "器具", items: tools, preChosenIndex: chosenToolIdx });
  idxDur = defs.length;
  defs.push({ name: "时长", items: durs });

  const adaptText = adaptHints.length
    ? `智能防冲突：${adaptHints.join(" · ")}`
    : "";

  const res = await spinWheelsMulti(
    defs.length === 4 ? "命运四连抽" : "命运三连抽",
    defs,
    adaptText
  );

  const posture = idxPosture >= 0 ? res[idxPosture].value : "";
  const tool = res[idxTool].value;
  const minutes = res[idxDur].value;
  const spank = !!tool.spank;
  const massager = !!tool.massager;
  const part = (spank || massager) ? "脚心" : finalPart;

  if (posture) {
    state.posture = posture;
    state.lastPosture = posture;
    syncHUD();
  }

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
  return `以 <b>${esc(draw.tool.name)}</b>（${CRUELTY_NAME[draw.tool.cruelty]}）挠 <b>${esc(draw.part)}</b><br>共计 <b>${fmtMin(draw.minutes)}</b>！`;
}

function fillChallengeDesc(tpl, draw) {
  const desc = typeof tpl === "string" ? tpl : tpl.desc;
  const spankDesc = typeof tpl === "string" ? "" : tpl.spankDesc;
  const massagerDesc = typeof tpl === "string" ? "" : tpl.massagerDesc;
  const spankPhrase = `<b>打脚心 ${draw.hits} 下</b>`;
  const massagerPhrase = `<b>脚心固定开启按摩仪 ${fmtMin(draw.minutes)}</b>`;

  if (draw.spank) {
    if (spankDesc) {
      return spankDesc
        .replaceAll("{spank}", spankPhrase)
        .replaceAll("{hits}", `<b>${draw.hits}</b>`)
        .replaceAll("{dur}", `<b>${draw.hits} 下</b>`);
    }
    return desc
      .replace(/\{tool\}(狂?挠)(\{part\}|脚心|腋窝|肚子)/g, "<b>打脚心</b>")
      .replaceAll("{spank}", spankPhrase)
      .replaceAll("{tool}", "<b>巴掌</b>")
      .replaceAll("{part}", "<b>脚心</b>")
      .replaceAll("{hits}", `<b>${draw.hits}</b>`)
      .replaceAll("{dur}", `<b>${draw.hits} 下</b>`);
  }
  if (draw.massager) {
    if (massagerDesc) {
      return massagerDesc
        .replaceAll("{massager}", massagerPhrase)
        .replaceAll("{dur}", `<b>${fmtMin(draw.minutes)}</b>`);
    }
    return desc
      .replace(/被\{tool\}(狂?挠)(\{part\}|脚心|腋窝|肚子)\{dur\}/g, massagerPhrase)
      .replace(/\{tool\}(狂?挠)(\{part\}|脚心|腋窝|肚子)/g, "<b>脚心固定按摩仪震动</b>")
      .replaceAll("{tool}", "<b>脚心按摩仪</b>")
      .replaceAll("{part}", "<b>脚心</b>")
      .replaceAll("{dur}", `<b>${fmtMin(draw.minutes)}</b>`);
  }
  return desc
    .replaceAll("{tool}", `<b>${esc(draw.tool.name)}</b>`)
    .replaceAll("{part}", `<b>${esc(draw.part)}</b>`)
    .replaceAll("{dur}", `<b>${fmtMin(draw.minutes)}</b>`)
    .replaceAll("{spank}", `<b>${esc(draw.tool.name)}</b> 挠 <b>${esc(draw.part)}</b> ${fmtMin(draw.minutes)}`)
    .replaceAll("{massager}", massagerPhrase)
    .replaceAll("{hits}", `<b>${fmtMin(draw.minutes)}</b>`);
}

function pactVerdictNote() {
  if (!state.pact) return "";
  return `<br>⏳ 契约生效中【${esc(state.pact.name)}】：${esc(state.pact.desc)}`;
}

async function offerReroll(verdictHtml, goText) {
  const buttons = [];
  if (state.rerollCards > 0) {
    buttons.push({
      text: `使用重抽卡（剩 ${state.rerollCards} 张）`,
      cls: "btn-warn", value: "reroll",
    });
  }
  buttons.push({ text: goText, cls: "btn-danger", value: "go" });
  return showModal(verdictHtml, buttons);
}

/* ---------------- 精密圆环计时器 & 计数面板 ---------------- */
const CHRONO_CIRC = 2 * Math.PI * 82;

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

function runTimer(opts) {
  return new Promise((resolve) => {
    const initialSeconds = Math.round(opts.minutes * 60);
    let remaining = initialSeconds;
    let total = initialSeconds;
    let paused = false;
    let failCount = 0;
    let interval = null;
    let display, bar, arc, status;

    function render() {
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      display.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      const urgent = remaining <= 10 && !paused;
      display.classList.toggle("warning", urgent);
      const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
      bar.style.width = ratio * 100 + "%";
      if (arc) {
        arc.style.strokeDashoffset = (CHRONO_CIRC * (1 - ratio)).toFixed(2);
        arc.classList.toggle("urgent", urgent);
      }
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
        if (remaining <= 10 && remaining > 0) AudioFX.tick();
        if (remaining <= 0) {
          render();
          AudioFX.success();
          stop("done");
          return;
        }
        render();
      }, 1000);
    }

    function buildUI() {
      modalEl.classList.remove("wide", "dex-modal");
      modalEl.innerHTML =
        renderEmblem(opts.icon || "chrono") +
        `<h2>${opts.title}</h2>` +
        `<p class="modal-desc">${opts.desc}</p>` +
        chronoSvgMarkup("timer") +
        `<div class="timer-bar-wrap"><div class="timer-bar" id="timer-bar" style="width:100%"></div></div>` +
        `<p class="timer-status" id="timer-status">${paused ? "休整中… 准备好后点击「继续」" : "计时进行中… 保持姿态坚持住"}</p>` +
        `<div class="modal-buttons" id="timer-buttons"></div>`;
      overlay.classList.add("active");

      display = $("#timer-display");
      bar = $("#timer-bar");
      arc = $("#timer-arc");
      status = $("#timer-status");
      const btns = $("#timer-buttons");

      if (opts.failAddsMinutes) {
        const failBtn = document.createElement("button");
        failBtn.type = "button";
        failBtn.className = "btn btn-warn";
        const normalText = `撑不住了（+${opts.failAddsMinutes} 分钟并休整）`;
        failBtn.textContent = paused ? "休整完毕，继续" : normalText;
        failBtn.onclick = () => {
          if (paused) {
            paused = false;
            failBtn.textContent = normalText;
            status.textContent = "继续行刑！保持姿态坚持住";
            AudioFX.tick();
          } else {
            failCount++;
            remaining += opts.failAddsMinutes * 60;
            total += opts.failAddsMinutes * 60;
            paused = true;
            failBtn.textContent = "休整完毕，继续";
            status.textContent = `已加时 ${opts.failAddsMinutes} 分钟；稍作喘息，准备好后点击「继续」`;
            AudioFX.fail();
            render();
          }
        };
        btns.appendChild(failBtn);
      }

      if (opts.canEarlyFinish) {
        const earlyBtn = document.createElement("button");
        earlyBtn.type = "button";
        earlyBtn.className = "btn btn-success";
        earlyBtn.textContent = "提前完成";
        earlyBtn.onclick = () => { AudioFX.ding(); stop("early"); };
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
            icon: "warn", title: "确定认输？",
            desc: "认输将直接触发保密的终极惩罚，没有回头路。",
            sub: "终极惩罚内容严格保密，确认认输后方可揭晓…",
          }),
          [
            { text: "再坚持一下", cls: "btn-success", value: false },
            { text: "我选择认输", cls: "btn-danger", value: true },
          ]
        );
        if (sure) { resolve({ result: "surrender", failCount }); return; }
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
      skipBtn.onclick = () => { AudioFX.ding(); stop("done"); };
      mini.appendChild(skipBtn);

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn-mini";
      resetBtn.textContent = "重新计时";
      resetBtn.onclick = () => {
        remaining = initialSeconds;
        total = initialSeconds;
        paused = false;
        AudioFX.tick();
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

function runCounter(opts) {
  return new Promise((resolve) => {
    const initialTarget = opts.count;
    let target = initialTarget;
    let hit = 0;
    let failCount = 0;
    let display, bar, arc, status;

    function render(pop = false) {
      display.textContent = `${hit} / ${target}`;
      display.classList.add("counter-num");
      const near = target - hit <= 3;
      display.classList.toggle("warning", near);
      if (pop) {
        display.classList.remove("pop");
        void display.offsetWidth;
        display.classList.add("pop");
      }
      const ratio = target > 0 ? Math.min(1, hit / target) : 0;
      bar.style.width = ratio * 100 + "%";
      if (arc) {
        arc.style.strokeDashoffset = (CHRONO_CIRC * (1 - ratio)).toFixed(2);
        arc.classList.toggle("urgent", near);
      }
    }

    function finish(result) {
      closeModal();
      resolve({ result, failCount });
    }

    function buildUI() {
      modalEl.classList.remove("wide", "dex-modal");
      modalEl.innerHTML =
        renderEmblem("spank") +
        `<h2>${opts.title}</h2>` +
        `<p class="modal-desc">${opts.desc}</p>` +
        chronoSvgMarkup("counter") +
        `<div class="timer-bar-wrap"><div class="timer-bar" id="counter-bar" style="width:0%"></div></div>` +
        `<p class="timer-status" id="counter-status">每落一下轻触「记一下」</p>` +
        `<div class="modal-buttons" id="counter-buttons"></div>`;
      overlay.classList.add("active");

      display = $("#counter-display");
      bar = $("#counter-bar");
      arc = $("#counter-arc");
      status = $("#counter-status");
      const btns = $("#counter-buttons");

      const hitBtn = document.createElement("button");
      hitBtn.type = "button";
      hitBtn.className = "btn btn-gold btn-big";
      hitBtn.textContent = "记一下";
      hitBtn.onclick = () => {
        hit++;
        AudioFX.step();
        if (hit >= target) {
          render(true);
          AudioFX.success();
          finish("done");
          return;
        }
        render(true);
      };
      btns.appendChild(hitBtn);

      const failBtn = document.createElement("button");
      failBtn.type = "button";
      failBtn.className = "btn btn-warn";
      failBtn.textContent = `躲闪 / 缩脚（+${SPANK_FAIL_ADD_HITS} 下）`;
      failBtn.onclick = () => {
        failCount++;
        target += SPANK_FAIL_ADD_HITS;
        AudioFX.fail();
        status.textContent = `已加罚 ${SPANK_FAIL_ADD_HITS} 下！请乖乖伸稳脚心。`;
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
            icon: "warn", title: "确定认输？",
            desc: "认输将直接触发保密的终极惩罚，没有回头路。",
            sub: "终极惩罚内容严格保密，确认认输后方可揭晓…",
          }),
          [
            { text: "再坚持一下", cls: "btn-success", value: false },
            { text: "我选择认输", cls: "btn-danger", value: true },
          ]
        );
        if (sure) { resolve({ result: "surrender", failCount }); return; }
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
      skipBtn.onclick = () => { AudioFX.ding(); finish("done"); };
      mini.appendChild(skipBtn);

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn-mini";
      resetBtn.textContent = "重新计数";
      resetBtn.onclick = () => {
        hit = 0;
        target = initialTarget;
        AudioFX.tick();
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

function runPunishment(draw, { title, canEarlyFinish = false }) {
  const posTag = draw.posture ? `【${esc(draw.posture)}】 · ` : "";
  if (draw.spank) {
    return runCounter({
      title,
      desc: `${posTag}打脚心 × <b>${draw.hits}</b> 下`,
      count: draw.hits,
    });
  }
  if (draw.massager) {
    return runTimer({
      icon: "massager",
      title,
      desc: `${posTag}<b>脚心固定按摩仪</b>持续震动`,
      minutes: draw.minutes,
      failAddsMinutes: canEarlyFinish ? 0 : 3,
      canEarlyFinish,
    });
  }
  return runTimer({
    icon: "chrono",
    title,
    desc: `${posTag}<b>${esc(draw.tool.name)}</b> × <b>${esc(draw.part)}</b>`,
    minutes: draw.minutes,
    failAddsMinutes: canEarlyFinish ? 0 : 3,
    canEarlyFinish,
  });
}

/* ---------------- 各类格子事件流 ---------------- */
const TAGS = {
  punish: ["惩罚格", "tag-punish"],
  challenge: ["挑战格", "tag-challenge"],
  interrogate: ["拷问格", "tag-interrogate"],
  reward: ["奖励格", "tag-reward"],
  reverse: ["反杀格", "tag-reverse"],
  minigame: ["游戏格", "tag-challenge"],
  gamble: ["赌徒格", "tag-gamble"],
  mystery: ["密卡格", "tag-mystery"],
  curse: ["契约格", "tag-curse"],
};

async function punishFlow({ tier, minCruelty = 1, durMult = 1, prefix = "", victim, master, withPosture = true }) {
  victim = victim || settings.victim;
  master = master || settings.master;

  await showAutoModal(
    cardHTML({
      icon: "punish", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
      title: prefix || "惩罚降临",
      desc: withPosture
        ? `${esc(victim)}：姿势、部位、器具、时长四连抽即将启幕…`
        : `${esc(victim)}：部位、器具、时长三连抽即将启幕…`,
      sub: withPosture ? "系统将按抽中姿势自动屏蔽物理不可触及部位。" : "",
    }),
    1700
  );

  let draw = await spinSmartCombo(tier, { minCruelty, durMult, withPosture });

  while (true) {
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "punish",
      tag: TAGS.punish[0], tagCls: TAGS.punish[1],
      title: "最终裁决",
      desc: (draw.posture ? `${esc(victim)} 采用【<b>${esc(draw.posture)}</b>】姿态，<br>` : `${esc(victim)} `) +
        `由 ${esc(master)} 执刑：` + verdictText(draw),
      sub: (draw.spank
        ? `中途躲脚可加罚 ${SPANK_FAIL_ADD_HITS} 下。`
        : "中途撑不住可喊停休整，但须加时 3 分钟后继续。") + pactVerdictNote(),
    });
    const choice = await offerReroll(verdict, draw.spank ? "开始计数行刑" : "开始倒计时行刑");
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${victim} 消耗一张重抽卡，重新裁决！`, true);
    AudioFX.magic();
    draw = await spinSmartCombo(tier, { minCruelty, durMult, withPosture });
  }

  const { result, failCount } = await runPunishment(draw, { title: "行刑进行中" });
  if (result === "surrender") { await doSurrender(); return "surrender"; }

  const extraNote = draw.spank
    ? `（累计加罚 ${failCount * SPANK_FAIL_ADD_HITS} 下）`
    : `（累计加时 ${failCount * 3} 分钟）`;
  await showModal(
    cardHTML({
      icon: "trophy", title: "刑满释怀",
      desc: failCount > 0
        ? `虽中途暂歇了 ${failCount} 次${extraNote}，但 ${esc(victim)} 终究坚持了下来。`
        : `${esc(victim)} 全程未曾喊停，意志惊人！`,
    }),
    [{ text: "继续征途", value: 1 }]
  );
  addLog(
    `${victim} 完成惩罚：${drawSummary(draw)}` +
    (failCount ? `（${draw.spank ? "加罚" : "喊停"}${failCount}次）` : "")
  );
  return "done";
}

async function handlePunish(cell, tier) {
  if (state.shield) {
    state.shield = false;
    syncHUD();
    AudioFX.magic();
    await showModal(
      cardHTML({
        icon: "shield", tag: TAGS.reward[0], tagCls: TAGS.reward[1],
        title: "免罚护体生效",
        desc: "本次惩罚已被护体卡完美化解，安然通行。",
      }),
      [{ text: "从容前行", value: 1 }]
    );
    addLog("免罚护体卡抵消了一次惩罚！", true);
    return;
  }
  AudioFX.danger();
  document.body.classList.add("shake");
  setTimeout(() => document.body.classList.remove("shake"), 480);
  await punishFlow({ tier });
}

async function handleChallenge(cell, tier) {
  const tpl = cell.tpl;
  const reqs = {
    requireFeet: !!tpl.requireFeet,
    requireUpright: !!tpl.requireUpright,
    requireHandsFree: !!tpl.requireHandsFree,
    requireEyesFree: !!tpl.requireEyesFree,
    requireEarsFree: !!tpl.requireEarsFree,
    requireFaceUp: !!tpl.requireFaceUp,
    noElectric: !!tpl.noElectric,
    fixedPart: tpl.fixedPart || "",
  };

  await showAutoModal(
    cardHTML({
      icon: "challenge", tag: TAGS.challenge[0], tagCls: TAGS.challenge[1],
      title: tpl.name,
      desc: "即将随机匹配兼容姿态、部位、器具与时长…",
      sub: "挑战成功安全通行；失败将触发升级惩罚。",
    }),
    1700
  );

  let draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs, fixedPart: reqs.fixedPart });

  while (true) {
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "challenge",
      tag: TAGS.challenge[0], tagCls: TAGS.challenge[1],
      title: tpl.name,
      desc: (draw.posture ? `姿态要求：【<b>${esc(draw.posture)}</b>】<br>` : "") + fillChallengeDesc(tpl, draw),
      sub: "结束后由双方共同裁定挑战是否成功。" + pactVerdictNote(),
    });
    const choice = await offerReroll(verdict, "开始挑战");
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${settings.victim} 消耗一张重抽卡，重抽挑战组合！`, true);
    AudioFX.magic();
    draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs, fixedPart: reqs.fixedPart });
  }

  const { result } = await runPunishment(draw, {
    title: `挑战中：${esc(tpl.name)}`,
    canEarlyFinish: true,
  });
  if (result === "surrender") { await doSurrender(); return; }

  const success = await showModal(
    cardHTML({
      icon: "scale", title: "裁决时刻",
      desc: `请 ${esc(settings.master)} 裁定：${esc(settings.victim)} 是否完成了「${esc(tpl.name)}」？`,
    }),
    [
      { text: "挑战成功", cls: "btn-success", value: true },
      { text: "挑战失败", cls: "btn-danger", value: false },
    ]
  );

  if (success) {
    AudioFX.success();
    addLog(`${settings.victim} 在【${draw.posture || "自由"}】下挑战「${tpl.name}」成功！`, true);
    await showModal(
      cardHTML({
        icon: "trophy", tag: TAGS.reward[0], tagCls: TAGS.reward[1],
        title: "挑战告捷",
        desc: settings.chalReward ? esc(settings.chalReward) : "定力过人，安全通过本格。",
      }),
      [{ text: "继续前行", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`${settings.victim} 挑战「${tpl.name}」落败！`, true);
    if (settings.chalFail) {
      await showModal(
        cardHTML({
          icon: "warn", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
          title: "挑战落败",
          desc: esc(settings.chalFail),
          sub: "执行完毕后继续征途。",
        }),
        [{ text: "领受惩罚", cls: "btn-danger", value: 1 }]
      );
    } else {
      await showModal(
        cardHTML({
          icon: "warn", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
          title: "挑战落败",
          desc: "失利的代价：即刻触发<b>升级惩罚</b>（器具至少「残忍」级，时长 × 1.5）！",
        }),
        [{ text: "接受升级惩罚", cls: "btn-danger", value: 1 }]
      );
      await punishFlow({ tier, minCruelty: 2, durMult: 1.5, prefix: "挑战失败 · 加倍惩罚" });
    }
  }
}

async function handleInterrogate(cell, tier) {
  const resist = await showModal(
    cardHTML({
      icon: "interrogate", tag: TAGS.interrogate[0], tagCls: TAGS.interrogate[1],
      title: "密室拷问",
      desc: esc(cell.tpl),
      sub: "如实照做即可安然过关；若选择硬挺到底，将接受四连抽上刑拷问，扛过全程同样算赢。",
    }),
    [
      { text: "如实照做（过关）", cls: "btn-success", value: false },
      { text: "硬挺到底（受刑）", cls: "btn-danger", value: true },
    ]
  );

  if (!resist) {
    addLog(`${settings.victim} 在拷问面前选择了如实照做。`);
    await showModal(
      cardHTML({ icon: "interrogate", title: "如实招来", desc: "甚是坦诚，照做完毕即可安全通行。" }),
      [{ text: "继续前行", value: 1 }]
    );
    return;
  }

  addLog(`${settings.victim} 选择硬挺到底，接受上刑拷问！`, true);
  await showModal(
    cardHTML({
      icon: "punish", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
      title: "硬骨头考验",
      desc: "那就用器具撬开你的防线。扛过整段刑罚即算过关，中途亦可招供休战。",
    }),
    [{ text: "上刑开始", cls: "btn-danger", value: 1 }]
  );
  const r = await punishFlow({ tier, prefix: "拷问上刑" });
  if (r !== "surrender") {
    await showModal(
      cardHTML({ icon: "trophy", title: "守口如瓶", desc: "居然硬生生扛过了整段拷问，令人钦佩。" }),
      [{ text: "继续前行", value: 1 }]
    );
  }
}

async function handleMinigame(cell, tier) {
  const tpl = cell.tpl;
  const desc = tpl.desc
    .replaceAll("{master}", `<b>${esc(settings.master)}</b>`)
    .replaceAll("{victim}", `<b>${esc(settings.victim)}</b>`);
  const reqs = {
    requireFeet: !!tpl.requireFeet,
    requireEyesFree: !!tpl.requireEyesFree,
    requireEarsFree: !!tpl.requireEarsFree,
    requireFaceUp: !!tpl.requireFaceUp,
    noSpecialFootTool: !!tpl.noSpecialFootTool,
  };

  await showAutoModal(
    cardHTML({
      icon: "minigame", tag: TAGS.minigame[0], tagCls: TAGS.minigame[1],
      title: tpl.name,
      desc: "即将智能匹配兼容姿态与全程「干扰」组合…",
      sub: "边承干扰边作答，胜则过关！",
    }),
    1700
  );

  let draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs });

  while (true) {
    const interference = draw.spank
      ? `全程干扰：<b>打脚心 ${draw.hits} 下</b>，边受罚边作答！`
      : draw.massager
        ? `全程干扰：<b>脚心固定开启按摩仪 ${fmtMin(draw.minutes)}</b>，边震动边博弈！`
        : `全程干扰：以 <b>${esc(draw.tool.name)}</b> 挠 <b>${esc(draw.part)}</b>（共 <b>${fmtMin(draw.minutes)}</b>），边被挠边博弈！`;
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "minigame",
      tag: TAGS.minigame[0], tagCls: TAGS.minigame[1],
      title: tpl.name,
      desc: `${desc}<br><br>` + (draw.posture ? `姿态：【<b>${esc(draw.posture)}</b>】<br>` : "") + interference,
      sub: "获胜即安全通过；落败则须接受一次完整的四连抽惩罚。" + pactVerdictNote(),
    });
    const choice = await offerReroll(verdict, "开始博弈");
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${settings.victim} 消耗一张重抽卡，重抽游戏干扰！`, true);
    AudioFX.magic();
    draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs });
  }

  const { result } = await runPunishment(draw, {
    title: `博弈中：${esc(tpl.name)}`,
    canEarlyFinish: true,
  });
  if (result === "surrender") { await doSurrender(); return; }

  const win = await showModal(
    cardHTML({
      icon: "scale", title: "胜负裁定",
      desc: `请 ${esc(settings.master)} 裁定：${esc(settings.victim)} 在「${esc(tpl.name)}」中是否获胜？`,
    }),
    [
      { text: "获胜过关", cls: "btn-success", value: true },
      { text: "遗憾落败", cls: "btn-danger", value: false },
    ]
  );

  if (win) {
    AudioFX.success();
    addLog(`${settings.victim} 顶着「${drawSummary(draw)}」干扰赢下了「${tpl.name}」！`, true);
    await showModal(
      cardHTML({ icon: "trophy", tag: TAGS.reward[0], tagCls: TAGS.reward[1], title: "旗开得胜", desc: "博弈获胜，从容通过本格。" }),
      [{ text: "继续前行", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`${settings.victim} 在「${tpl.name}」中落败，触发惩罚！`, true);
    await punishFlow({ tier, prefix: "博弈落败惩罚" });
  }
}

/** 🎰 新增：赌徒翻倍格（Double or Nothing） */
async function handleGamble(tier) {
  const gamble = await showModal(
    cardHTML({
      icon: "gamble", tag: TAGS.gamble[0], tagCls: TAGS.gamble[1],
      title: "赌徒博弈 · 敢不敢赌？",
      desc: `你有两种选择：<br><b>稳妥派</b>：直接接受一次轻量温和惩罚（时长 × 0.6）。<br><b>豪赌派</b>：掷一枚幸运骰——<b>4~6 点</b>直接免罚并白嫖一张<b>重抽卡</b>；<b>1~3 点</b>触发残忍加倍惩罚（时长 × 1.5）！`,
    }),
    [
      { text: "掷骰豪赌一把", cls: "btn-gold", value: true },
      { text: "稳妥接受小罚", cls: "btn-outline", value: false },
    ]
  );

  if (!gamble) {
    addLog(`${settings.victim} 在赌徒格选择了稳妥小罚。`);
    await punishFlow({ tier, durMult: 0.6, prefix: "赌徒格 · 稳妥轻刑" });
    return;
  }

  AudioFX.diceRattle();
  await sleep(550);
  const roll = 1 + rand(6);
  AudioFX.diceLand();

  if (roll >= 4) {
    state.rerollCards++;
    syncHUD();
    AudioFX.success();
    addLog(`豪赌大胜！掷出 ${roll} 点，免罚并赢得 1 张重抽卡！`, true);
    await showModal(
      cardHTML({
        icon: "trophy", tag: TAGS.reward[0], tagCls: TAGS.reward[1],
        title: `掷出 ${roll} 点 · 豪赌大胜！`,
        desc: `运势如虹！不仅免受任何惩罚，还额外收获 <b>重抽卡 ×1</b>！`,
      }),
      [{ text: "收下筹码", cls: "btn-success", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`豪赌失手！仅掷出 ${roll} 点，触发加倍惩罚！`, true);
    await showModal(
      cardHTML({
        icon: "warn", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
        title: `掷出 ${roll} 点 · 愿赌服输`,
        desc: "运气差了一点点… 即刻触发<b>加倍升级惩罚</b>（残忍器具起、时长 × 1.5）！",
      }),
      [{ text: "愿赌服输", cls: "btn-danger", value: 1 }]
    );
    await punishFlow({ tier, minCruelty: 2, durMult: 1.5, prefix: "豪赌落败 · 加倍惩罚" });
  }
}

/** 🃏 新增：命运密卡格（3 张鎏金塔罗盲盒现场翻牌） */
async function handleMystery(tier) {
  const outcomes = shuffle([
    { kind: "move",   good: true,  ico: "stairs", title: "顺风跃进", sub: "直接前进 3 格" },
    { kind: "shield", good: true,  ico: "shield", title: "免罚金盾", sub: "获得护体卡 ×1" },
    { kind: "reroll", good: true,  ico: "dice",   title: "重抽密令", sub: "获得重抽卡 ×1" },
    { kind: "light",  good: false, ico: "punish", title: "轻羽微刑", sub: "轻量惩罚 (×0.5)" },
    { kind: "heavy",  good: false, ico: "warn",   title: "加码裁决", sub: "残忍惩罚 (×1.25)" },
    { kind: "pact",   good: true,  ico: "curse",  title: "秘境契约", sub: "签订随机3回合契约" },
  ]).slice(0, 3);

  const chosenOutcome = await new Promise((resolve) => {
    modalEl.classList.remove("wide", "dex-modal");
    const romans = ["I", "II", "III"];
    modalEl.innerHTML =
      renderEmblem("mystery") +
      `<span class="modal-tag ${TAGS.mystery[1]}">${TAGS.mystery[0]}</span>` +
      `<h2>命运三选一</h2>` +
      `<p class="modal-sub">轻触任意一张鎏金密卡，揭晓本轮未知命运…</p>` +
      `<div class="tarot-grid">` +
      outcomes.map((o, idx) =>
        `<button type="button" class="tarot-card" data-card="${idx}">` +
        `<div class="tarot-inner">` +
        `<div class="tarot-face tarot-back"><span class="tarot-roman">${romans[idx]}</span><span class="tarot-hint">轻触启封</span></div>` +
        `<div class="tarot-face tarot-front ${o.good ? "good" : "bad"}">` +
        `<span class="tarot-front-ico">${SVG_ICONS[o.ico] || ""}</span>` +
        `<span class="tarot-front-title">${o.title}</span>` +
        `<span class="tarot-front-sub">${o.sub}</span>` +
        `</div></div></button>`
      ).join("") +
      `</div>`;
    overlay.classList.add("active");

    let picked = false;
    const cards = modalEl.querySelectorAll(".tarot-card");
    cards.forEach((btn, idx) => {
      btn.onclick = () => {
        if (picked) return;
        picked = true;
        AudioFX.magic();
        btn.classList.add("flipped");
        cards.forEach((c, j) => {
          c.disabled = true;
          if (j !== idx) c.classList.add("dimmed");
        });
        setTimeout(() => {
          cards.forEach((c, j) => { if (j !== idx) c.classList.add("flipped"); });
        }, 550);
        setTimeout(() => {
          closeModal();
          resolve(outcomes[idx]);
        }, 1650);
      };
    });
  });

  if (chosenOutcome.kind === "shield") {
    state.shield = true;
    syncHUD();
    addLog("密卡翻出「免罚金盾」，获得护体卡！", true);
  } else if (chosenOutcome.kind === "reroll") {
    state.rerollCards++;
    syncHUD();
    addLog("密卡翻出「重抽密令」，获得重抽卡 ×1！", true);
  } else if (chosenOutcome.kind === "move") {
    addLog("密卡翻出「顺风跃进」，前进 3 格！", true);
    if (layerOf(state.pos) === state.layers - 1 && state.pos + 3 > GOAL) {
      addLog("额外前进会越过终点，原地不动。");
    } else {
      const entered = await moveSteps(3);
      if (!entered) await dispatchCell();
    }
  } else if (chosenOutcome.kind === "pact") {
    await handleCurse();
  } else if (chosenOutcome.kind === "light") {
    addLog("密卡翻出「轻羽微刑」，触发轻量惩罚！", true);
    await punishFlow({ tier, durMult: 0.5, prefix: "密卡 · 轻羽微刑" });
  } else if (chosenOutcome.kind === "heavy") {
    addLog("密卡翻出「加码裁决」，触发残忍惩罚！", true);
    await punishFlow({ tier, minCruelty: 2, durMult: 1.25, prefix: "密卡 · 加码裁决" });
  }
}

/** ⏳ 新增：契约格（持续 3 回合的趣味词条 / 触感变奏） */
async function handleCurse() {
  const pool = state.pact ? COUPLE_PACTS.filter((p) => p.id !== state.pact.id) : COUPLE_PACTS;
  const pact = { ...pick(pool), turnsLeft: 3 };
  state.pact = pact;
  syncHUD();
  AudioFX.magic();
  await showModal(
    cardHTML({
      icon: "curse", tag: TAGS.curse[0], tagCls: TAGS.curse[1],
      title: `契约成立 · ${pact.name}`,
      desc: esc(pact.desc),
      sub: "本契约将持续生效 3 个回合，右上状态栏可随时查看剩余回合。",
    }),
    [{ text: "签下契约", cls: "btn-gold", value: 1 }]
  );
  addLog(`签订 3 回合契约【${pact.name}】：${pact.desc}`, true);
}

async function handleSock(cell) {
  await showModal(
    cardHTML({ icon: "sock", title: "足底事件", desc: esc(cell.tpl) }),
    [{ text: "照做继续", value: 1 }]
  );
  addLog(`袜子事件：${cell.tpl.replace(/^🧦\s*/, "")}`);
}

async function handleReward(cell) {
  AudioFX.magic();
  await showModal(
    cardHTML({
      icon: cell.tpl.shield ? "shield" : cell.tpl.reroll ? "dice" : "reward",
      tag: TAGS.reward[0], tagCls: TAGS.reward[1],
      title: "秘境馈赠",
      desc: esc(cell.tpl.text),
    }),
    [{ text: "欣然收下", cls: "btn-success", value: 1 }]
  );
  addLog(`秘境馈赠：${cell.tpl.text}`, true);
  if (cell.tpl.shield) state.shield = true;
  if (cell.tpl.reroll) state.rerollCards++;
  syncHUD();
  if (cell.tpl.move) {
    if (layerOf(state.pos) === state.layers - 1 && state.pos + cell.tpl.move > GOAL) {
      addLog("额外前进会越过终点，原地不动。");
    } else {
      const entered = await moveSteps(cell.tpl.move);
      if (!entered) await dispatchCell();
    }
  }
}

async function handleReverse(cell, tier) {
  AudioFX.fanfare();
  await showModal(
    cardHTML({
      icon: "reverse", tag: TAGS.reverse[0], tagCls: TAGS.reverse[1],
      title: "攻守逆转",
      desc: `极为罕见的反杀格！<b>${esc(settings.victim)}</b> 反客为主，<br>现在轮到 <b>${esc(settings.master)}</b> 接受制裁。`,
      sub: "先掷骰决定反杀轮次…",
    }),
    [{ text: "掷骰定次", value: 1 }]
  );

  const roll = 1 + rand(6);
  const times = roll <= 2 ? 1 : roll <= 4 ? 2 : 3;
  AudioFX.diceLand();
  await showModal(
    cardHTML({
      icon: "dice", tag: TAGS.reverse[0], tagCls: TAGS.reverse[1],
      title: `掷出 ${roll} 点`,
      desc: `反杀 <b>${times}</b> 轮！${esc(settings.master)}，请就位受刑。`,
    }),
    [{ text: "开始反杀", cls: "btn-danger", value: 1 }]
  );
  addLog(`反杀发动！${settings.master} 将接受 ${times} 轮制裁！`, true);

  for (let i = 0; i < times; i++) {
    const r = await punishFlow({
      tier,
      prefix: `反杀 · 第 ${i + 1}/${times} 轮`,
      victim: settings.master,
      master: settings.victim,
      withPosture: true,
    });
    if (r === "surrender") return;
  }
  await showModal(
    cardHTML({ icon: "trophy", title: "大仇得报", desc: "反杀回合圆满落幕，继续接下来的征途。" }),
    [{ text: "继续", value: 1 }]
  );
}

async function handlePortal() {
  AudioFX.danger();
  document.body.classList.add("shake");
  setTimeout(() => document.body.classList.remove("shake"), 480);
  await showModal(
    cardHTML({
      icon: "portal", tag: "传送门", tagCls: "tag-danger",
      title: "星盘坠落",
      desc: "脚下石砖骤然坍陷，你坠回了<b>上一层</b>的同一坐标…",
      sub: "重新整装再攀巅峰吧！",
    }),
    [{ text: "重新攀登", cls: "btn-danger", value: 1 }]
  );
  state.pos -= LAYER_SIZE;
  const backLayer = layerOf(state.pos);
  addLog(`踩中传送门，坠回第 ${backLayer + 1} 层`, true);
  renderBoard(backLayer);
  await sleep(300);
}

async function doSurrender() {
  state.over = true;
  AudioFX.danger();
  await showModal(
    `<div class="final-screen">` +
    renderEmblem("chain") +
    `<span class="modal-tag tag-danger">认输 · 密令启封</span>` +
    `<h2>终 极 惩 罚</h2>` +
    `<div class="final-plaque crimson">${esc(settings.ultimate).replaceAll("\n", "<br>")}</div>` +
    `<p class="modal-sub" style="margin-top:12px">${esc(settings.victim)}，你曾一路披荆斩棘，直至按下认输之印…</p>` +
    `</div>`,
    [{ text: "开启新的一局", value: 1 }]
  );
  location.reload();
}

async function doWin() {
  state.over = true;
  AudioFX.fanfare();
  launchConfetti();
  const rewardText = (settings.winReward || "").trim();
  await showModal(
    `<div class="final-screen">` +
    renderEmblem("goal") +
    `<span class="modal-tag tag-reverse">加冕通关</span>` +
    `<h2>登顶秘境之巅</h2>` +
    `<p class="modal-desc"><b>${esc(settings.victim)}</b> 穿越全部 ${state.layers} 重秘境，精准落临终点王冠！</p>` +
    (rewardText
      ? `<div class="final-plaque"><b>通关终极犒赏</b><br>${esc(rewardText).replaceAll("\n", "<br>")}</div>`
      : `<p class="modal-sub">恭喜通关！（本局未设置额外通关奖励）</p>`) +
    `</div>`,
    [{ text: "再赴一局", value: 1 }]
  );
  location.reload();
}

/* ---------------- 典藏图鉴（分类筛选 + 实时增删） ---------------- */
const DEX_CELLS = [
  ["start", "起点 / 层起点", "每层的出发格，安全无事件。"],
  ["punish", "惩罚格", "姿势、部位、器具、时长四座轮盘同步裁决，系统自动过滤姿势下不可触及的部位与足部器具。中途喊停 = 加时 3 分钟。"],
  ["challenge", "挑战格", "32 种趣味挑战，自动筛选动作兼容的姿势与干扰。成则安全通过；败则默认触发升级惩罚（器具至少残忍级、时长 × 1.5）。"],
  ["interrogate", "拷问格", "24 条甜虐拷问。如实照做即可过关；硬挺到底则接受四连抽上刑拷问，扛过全程算赢。"],
  ["minigame", "游戏格", "15 种双人互动博弈，智能适配兼容姿态后在干扰下迎战。胜则过关，败则接受完整四连抽惩罚。"],
  ["gamble", "赌徒格", "可稳妥接受轻量小罚，或掷骰赌命：掷出 4~6 免罚并赢取 1 张重抽卡；掷出 1~3 触发加倍升级惩罚。"],
  ["mystery", "密卡格", "三张鎏金盲盒密卡现场 3 选 1 翻牌，藏有前进 3 格、免罚金盾、重抽卡、轻刑、加码裁决或契约。"],
  ["curse", "契约格", "签订持续 3 回合的情侣趣味契约（禁语 / 爱称 / 喵语 / 极慢变奏 / 清凉变奏 / 命运减负）。"],
  ["sock", "袜子格", "穿脱袜子小事件，左右接下来足底的防御力。"],
  ["reward", "奖励格", "休息、饮品、前进 2 格、免罚护体卡、重抽卡与甜蜜共生对决。"],
  ["reverse", "反杀格", "自第二层起现身！被惩罚者反客为主，掷骰决定 1~3 轮反击协助者。"],
  ["portal", "传送门", "仅末层出现。踩中坠回上一层同位。"],
  ["stairs", "层间入口", "位于棋盘中心圣殿。触达即自动登上下一层（不会走过头）。"],
  ["goal", "终点", "仅末层出现，必须恰好踩中；走过头原地不动。"],
];

function dexReplace(s) {
  return esc(s)
    .replaceAll("{tool}", "〔轮盘器具〕")
    .replaceAll("{part}", "〔轮盘部位〕")
    .replaceAll("{dur}", "〔轮盘时长〕")
    .replaceAll("{master}", "协助者")
    .replaceAll("{victim}", "被惩罚者");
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
  const cur = state.dexTab || "all";
  const show = (sec) => cur === "all" || cur === sec;

  const tabDefs = [
    ["all", "全部"],
    ["cells", "棋格与姿态"],
    ["challenges", `挑战库 (${settings.challenges.length})`],
    ["minigames", `游戏格 (${settings.minigames.length})`],
    ["interrogations", `拷问库 (${settings.interrogations.length})`],
    ["rewards", `奖励库 (${settings.rewards.length})`],
    ["rules", "防冲突与机制"],
  ];

  const tabsHtml =
    `<div class="dex-tabs">` +
    tabDefs.map(([k, label]) =>
      `<button type="button" class="dex-tab${cur === k ? " active" : ""}" data-dex-tab="${k}">${label}</button>`
    ).join("") +
    `</div>`;

  const cellRows = DEX_CELLS.map(([type, name, desc]) =>
    `<div class="dex-item dex-cell"><span class="dex-ico">${SVG_ICONS[CELL_META[type].icon] || ""}</span><span><b>${name}</b>：${desc}</span></div>`
  ).join("");

  const postureRows = `<div class="dex-item">${settings.postures.map(esc).join(" ｜ ") || "（空）"}</div>`;
  const partRows = `<div class="dex-item">${BODY_PARTS.map(esc).join(" ｜ ")}</div>`;
  const pactRows = COUPLE_PACTS.map((p) => `<div class="dex-item"><b>${esc(p.name)}</b>：${esc(p.desc)}</div>`).join("");

  const chalRows = settings.challenges.length
    ? settings.challenges.map((c, i) => dexEditableItem("challenges", i, `<b>${esc(c.name)}</b>：${dexReplace(c.desc)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现挑战格）</div>`;

  const gameRows = settings.minigames.length
    ? settings.minigames.map((g, i) => dexEditableItem("minigames", i, `<b>${esc(g.name)}</b>：${dexReplace(g.desc)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现游戏格）</div>`;

  const interRows = settings.interrogations.length
    ? settings.interrogations.map((t, i) => dexEditableItem("interrogations", i, esc(t))).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现拷问格）</div>`;

  const rewardRows = settings.rewards.length
    ? settings.rewards.map((r, i) => dexEditableItem("rewards", i, `${r.icon || "🎁"} ${esc(r.text)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现奖励格）</div>`;

  const sockRows = SOCK_EVENTS.map((t) => `<div class="dex-item">${esc(t)}</div>`).join("");

  return (
    renderEmblem("dex") +
    `<h2>典藏图鉴</h2>` +
    `<p class="modal-sub">带 ✕ 的条目可即时删除，也可在对应分类底部新增专属玩法，所有修改自动保存。</p>` +
    tabsHtml +
    `<div class="dex">` +

    `<div class="dex-section"${show("cells") ? "" : " hidden"}>` +
    `<h3>棋格总览</h3>${cellRows}` +
    `<h3>姿态典库 <span class="dex-hint">共 ${settings.postures.length} 种，每轮随机抽取并自动防冲突</span></h3>${postureRows}` +
    `<h3>部位典库 <span class="dex-hint">按当前姿势自动筛选可达部位</span></h3>${partRows}` +
    `<h3>契约词条库 <span class="dex-hint">踩中契约格抽取，持续 3 回合</span></h3>${pactRows}` +
    `<h3>袜子事件</h3>${sockRows}` +
    `</div>` +

    `<div class="dex-section"${show("challenges") ? "" : " hidden"}>` +
    `<h3>挑战库 <span class="dex-hint">支持 {tool} {part} {dur}，抽中打脚心/按摩仪自动改写</span></h3>` +
    `${chalRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-chal-name" placeholder="挑战名称" maxlength="16">` +
    `<input id="dex-chal-desc" placeholder="规则说明，例：被{tool}挠{part}{dur}不许笑" maxlength="120">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="challenges">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("minigames") ? "" : " hidden"}>` +
    `<h3>游戏格玩法 <span class="dex-hint">支持 {master} {victim}，全程附带干扰</span></h3>` +
    `${gameRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-game-name" placeholder="游戏名称" maxlength="16">` +
    `<input id="dex-game-desc" placeholder="玩法说明，赢过关、输受罚" maxlength="120">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="minigames">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("interrogations") ? "" : " hidden"}>` +
    `<h3>拷问库</h3>` +
    `${interRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-inter-text" placeholder="新的拷问内容" maxlength="80">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="interrogations">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("rewards") ? "" : " hidden"}>` +
    `<h3>奖励库</h3>` +
    `${rewardRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-reward-text" placeholder="新的奖励内容" maxlength="80">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="rewards">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("rules") ? "" : " hidden"}>` +
    `<h3>三元防冲突与难度规则</h3>` +
    `<div class="dex-item"><b>姿势专攻与盲区过滤</b>：足枷 / 丝带并踝 / 翘腿搭脚专攻脚心与脚趾缝；俯卧跷脚 / 仰卧倒挂专攻足部与膝盖窝；贴墙举手 / 靠墙半蹲 / 站立双手吊起 / 盘腿合十 / 反坐椅背 / 背手端坐绝不抽足部与足部器具；趴卧绝不抽肚子；平躺/贴墙/跪坐/反坐绝不抽膝盖窝。</div>` +
    `<div class="dex-item"><b>器具 × 部位体感适配</b>：气垫梳、撸猫手套、脚心按摩仪、打脚心仅在露脚姿势下出现并精准锁定「脚心」；电动牙刷自动避开易缠发不适的「脖子和耳后」及「全身游走」；手指、羽毛、毛刷全部位通用。</div>` +
    `<div class="dex-item"><b>动作姿态联动</b>：端水大师、叠硬币、手机打字、灵魂画手、一笔画直线、蝴蝶结等精细操作自动匹配直立且双手自由的姿势（绝不会出现平躺端水或绑手打字）；蒙眼屏蔽读屏与对视；戴耳机屏蔽听题问答。</div>` +
    `<div class="dex-item"><b>脚心按摩仪 / 打脚心</b>：抽中「脚心按摩仪」固定在脚心持续震动轮盘时长；抽中「打脚心」改为计数行刑（下数 = 分钟 × 2，躲脚加罚 ${SPANK_FAIL_ADD_HITS} 下）。</div>` +
    `<div class="dex-item"><b>难度梯度</b>：3~7 层自由可选，分温柔（1~5分）、残忍（3~12分）、地狱（5~30分）三档递进。</div>` +
    `</div></div>`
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
        settings.interrogations.push(text);
      } else if (kind === "rewards") {
        const text = ($("#dex-reward-text")?.value || "").trim();
        if (!text) return;
        settings.rewards.push({ icon: "🎁", text });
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
    `<div class="modal-buttons"><button type="button" class="btn btn-gold" id="btn-dex-close">收起图鉴</button></div>`;
  bindDexEditors();
  $("#btn-dex-close").onclick = () => { AudioFX.tick(); closeModal(); };
}

function showDex() {
  modalEl.classList.remove("wide");
  modalEl.classList.add("dex-modal");
  overlay.classList.add("active");
  fillDex();
}

/* ---------------- 3D 象牙骰子 & 步进动画 ---------------- */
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

async function rollDice() {
  const dice = $("#dice");
  const shadow = $("#dice-shadow");
  dice.classList.add("shaking");
  if (shadow) shadow.classList.add("airborne");
  AudioFX.diceRattle();
  await sleep(760);
  dice.classList.remove("shaking");
  const n = 1 + rand(6);
  setDiceFace(n, false);
  await sleep(1220);
  if (shadow) shadow.classList.remove("airborne");
  AudioFX.diceLand();
  return n;
}

async function moveSteps(steps) {
  for (let i = 0; i < steps; i++) {
    state.pos++;
    AudioFX.step();
    positionToken(true);
    syncHUD();
    await sleep(320);

    if (state.pos % LAYER_SIZE === 17 && state.pos !== GOAL) {
      await enterNextLayer();
      return true;
    }
  }
  const cellEl = document.querySelector(`.cell[data-pos="${state.pos}"]`);
  if (cellEl) {
    cellEl.classList.add("land-flash");
    setTimeout(() => cellEl.classList.remove("land-flash"), 700);
  }
  await sleep(320);
  return false;
}

async function enterNextLayer() {
  const nextLayer = layerOf(state.pos) + 1;
  AudioFX.magic();
  await sleep(420);
  await showAutoModal(
    cardHTML({
      icon: "stairs", tag: `第 ${nextLayer + 1} 层`, tagCls: "tag-reverse",
      title: `步入 ${layerName(nextLayer)}`,
      desc: "穿越中心圣门，自动登临下一层秘境。<br>馈赠：原地休整 2 分钟后再继续征途。",
      sub: tierOf(nextLayer) === 2
        ? "已踏入地狱档：器具更严苛、时长更漫长，请做好觉悟…"
        : "接下来的考验将层层递进。",
    }),
    2400
  );
  if (!state.visitedLayers.includes(nextLayer)) state.visitedLayers.push(nextLayer);
  buildLayerContent(nextLayer);
  state.pos++;
  addLog(`穿过中心入口，步入 ${layerName(nextLayer)}！`, true);
  renderBoard(nextLayer);
  AudioFX.ding();
  await sleep(300);
}

async function dispatchCell() {
  const cell = board[state.pos];
  const tier = tierOf(layerOf(state.pos));

  if (cell.type === "goal") await doWin();
  else if (cell.type === "punish") await handlePunish(cell, tier);
  else if (cell.type === "challenge") await handleChallenge(cell, tier);
  else if (cell.type === "interrogate") await handleInterrogate(cell, tier);
  else if (cell.type === "minigame") await handleMinigame(cell, tier);
  else if (cell.type === "gamble") await handleGamble(tier);
  else if (cell.type === "mystery") await handleMystery(tier);
  else if (cell.type === "curse") await handleCurse();
  else if (cell.type === "sock") await handleSock(cell);
  else if (cell.type === "reward") await handleReward(cell);
  else if (cell.type === "reverse") await handleReverse(cell, tier);
  else if (cell.type === "portal") await handlePortal();
}

function tickPactAfterTurn(pactBefore) {
  if (!pactBefore || state.pact !== pactBefore) return;
  state.pact.turnsLeft--;
  if (state.pact.turnsLeft <= 0) {
    addLog(`契约【${state.pact.name}】已期满解除。`);
    state.pact = null;
  }
}

async function onRoll() {
  if (state.busy || state.over || overlay.classList.contains("active")) return;
  state.busy = true;
  const rollBtn = $("#btn-roll");
  rollBtn.disabled = true;
  $("#roll-hint").textContent = "象牙骰翻滚中…";

  const pactBefore = state.pact;
  const n = await rollDice();
  addLog(`掷出了 ${n} 点`);

  const remaining = GOAL - state.pos;
  if (layerOf(state.pos) === state.layers - 1 && n > remaining) {
    AudioFX.fail();
    $("#roll-hint").textContent = `走过头了！距终点仅剩 ${remaining} 格，原地不动`;
    addLog(`掷出 ${n} 点但仅差 ${remaining} 格，未能恰好落终！`, true);
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 480);
    await sleep(900);
  } else {
    const entered = await moveSteps(n);
    if (!entered) await dispatchCell();
  }

  if (!state.over) {
    tickPactAfterTurn(pactBefore);
    syncHUD();
  }
  state.busy = false;
  rollBtn.disabled = state.over;
}

/* ---------------- 鎏金花瓣庆典动画 ---------------- */
function launchConfetti() {
  const canvas = $("#confetti-canvas");
  canvas.style.display = "block";
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ["#fae6ad", "#d4af6a", "#f5eee2", "#c93b5b", "#e9c47c", "#9c742e"];
  const parts = Array.from({ length: 160 }, () => ({
    x: Math.random() * innerWidth,
    y: -20 - Math.random() * innerHeight * 0.5,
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
    ctx.clearRect(0, 0, innerWidth, innerHeight);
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

/* ---------------- 开局启动 & 事件初始化 ---------------- */
async function startGame() {
  const victim = $("#input-victim").value.trim();
  const master = $("#input-master").value.trim();
  settings.victim = victim || "宝贝";
  settings.master = master || "主人";

  const ultimate = $("#input-ultimate").value.trim();
  settings.ultimate = ultimate || DEFAULT_ULTIMATE;
  settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number($("#input-layers").value) || MIN_LAYERS));
  settings.massager = $("#input-massager").checked;
  settings.spank = $("#input-spank").checked;
  settings.chalReward = $("#input-chal-reward").value.trim();
  settings.chalFail = $("#input-chal-fail").value.trim();
  settings.winReward = $("#input-win-reward").value.trim();

  if (!settings.tools.length) {
    settings.tools = DEFAULT_TOOLS.map((t) => ({ ...t }));
    renderToolList();
  }
  if (!settings.postures.length) {
    settings.postures = DEFAULT_POSTURES.slice();
    renderPostureList();
  }
  saveSettings();

  state.layers = settings.layers;
  state.pos = 0;
  state.busy = false;
  state.over = false;
  state.shield = false;
  state.rerollCards = 0;
  state.posture = "";
  state.lastPosture = "";
  state.visitedLayers = [0];
  state.pact = null;

  buildBoard();
  renderTabs();

  $("#screen-setup").classList.remove("active");
  $("#screen-game").classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });

  renderBoard(0);
  setDiceFace(1, true);
  $("#btn-roll").disabled = false;
  addLog(`棋局启幕！${settings.victim} 踏入 ${state.layers} 重金羽秘境，每轮智能随机定姿，祝好运。`, true);
  syncHUD();

  AudioFX.ensure();
  AudioFX.magic();
}

function init() {
  loadSettings();
  initAmbientCanvas();

  $("#input-victim").value = settings.victim === "宝贝" ? "" : settings.victim;
  $("#input-master").value = settings.master === "主人" ? "" : settings.master;
  $("#input-ultimate").value = settings.ultimate;
  $("#input-layers").value = settings.layers;
  $("#layers-value").textContent = `${settings.layers} 层`;
  $("#input-massager").checked = settings.massager;
  $("#input-spank").checked = !!settings.spank;
  $("#input-chal-reward").value = settings.chalReward || "";
  $("#input-chal-fail").value = settings.chalFail || "";
  $("#input-win-reward").value = settings.winReward || "";

  renderToolList();
  renderPostureList();
  refreshLimits();

  ["#input-victim", "#input-master"].forEach((sel) => {
    $(sel).addEventListener("input", updateSetupSummary);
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

  $("#btn-toggle-secret").onclick = () => {
    const ta = $("#input-ultimate");
    const btn = $("#btn-toggle-secret");
    const masked = ta.classList.toggle("secret-masked");
    btn.setAttribute("aria-pressed", String(masked));
    btn.textContent = masked ? "取消遮蔽" : "遮蔽防偷看";
    AudioFX.tick();
  };

  $("#input-layers").addEventListener("input", () => {
    settings.layers = Number($("#input-layers").value) || MIN_LAYERS;
    $("#layers-value").textContent = `${settings.layers} 层`;
    refreshLimits();
    saveSettings();
    AudioFX.tick();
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
    renderPostureList();
    refreshLimits();
    saveSettings();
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
  $("#btn-roll").onclick = onRoll;

  $("#btn-sound").onclick = () => {
    AudioFX.enabled = !AudioFX.enabled;
    $("#btn-sound").dataset.sound = AudioFX.enabled ? "on" : "off";
    if (AudioFX.enabled) AudioFX.tick();
  };

  $("#btn-log-drawer").onclick = () => { AudioFX.tick(); setLogDrawer(true); };
  $("#mobile-log-ticker").onclick = () => { AudioFX.tick(); setLogDrawer(true); };
  $("#btn-close-log").onclick = () => { AudioFX.tick(); setLogDrawer(false); };
  $("#log-backdrop").onclick = () => setLogDrawer(false);

  $("#btn-surrender").onclick = async () => {
    if (state.over || overlay.classList.contains("active")) return;
    const sure = await showModal(
      cardHTML({
        icon: "warn", title: "确定认输？",
        desc: "认输将直接触发保密的终极惩罚，没有回头路。",
        sub: "终极惩罚内容严格保密，确认认输后方可揭晓…",
      }),
      [
        { text: "再坚持一下", cls: "btn-success", value: false },
        { text: "我选择认输", cls: "btn-danger", value: true },
      ]
    );
    if (sure) await doSurrender();
  };

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space" && $("#screen-game").classList.contains("active")) {
      if (!overlay.classList.contains("active") && !$("#log-panel").classList.contains("drawer-open")) {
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
