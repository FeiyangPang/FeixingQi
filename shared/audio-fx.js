"use strict";

/* ==========================================================================
 *  LA PLUME D'OR · 金羽秘境 — Shared WebAudio Foley & Haptic Engine
 *  Exports: window.LaPlume.AudioFX, window.LaPlume.haptic
 * ========================================================================== */
(function () {
  const SOUND_LS_KEY = "laplume_sound_v1";
  const PROFILE_LS_KEY = "laplume_shared_profile_v1";

  const rand = (n) => Math.floor(Math.random() * n);

  function haptic(pattern) {
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch (e) {}
  }

  function readInitialSoundEnabled() {
    try {
      const raw = localStorage.getItem(SOUND_LS_KEY);
      if (raw === "0" || raw === "false") return false;
      if (raw === "1" || raw === "true") return true;
      const profRaw = localStorage.getItem(PROFILE_LS_KEY);
      if (profRaw) {
        const p = JSON.parse(profRaw);
        if (p && typeof p.soundEnabled === "boolean") return p.soundEnabled;
      }
    } catch (e) {}
    return true;
  }

  const AudioFX = {
    ctx: null,
    enabled: readInitialSoundEnabled(),
    _lastScratchAt: 0,

    ensure() {
      if (!this.ctx && typeof window !== "undefined") {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try {
            this.ctx = new AC();
          } catch (e) {}
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        try {
          this.ctx.resume();
        } catch (e) {}
      }
      return this.ctx;
    },

    setEnabled(bool) {
      this.enabled = Boolean(bool);
      try {
        localStorage.setItem(SOUND_LS_KEY, this.enabled ? "1" : "0");
        const profRaw = localStorage.getItem(PROFILE_LS_KEY);
        if (profRaw) {
          const p = JSON.parse(profRaw);
          if (p && typeof p === "object" && p.soundEnabled !== this.enabled) {
            p.soundEnabled = this.enabled;
            localStorage.setItem(PROFILE_LS_KEY, JSON.stringify(p));
          }
        }
      } catch (e) {}
      if (typeof document !== "undefined") {
        document.querySelectorAll("#btn-sound, .btn-sound").forEach((el) => {
          el.dataset.sound = this.enabled ? "on" : "off";
        });
      }
      return this.enabled;
    },

    toggle() {
      const next = this.setEnabled(!this.enabled);
      if (next) this.tick();
      return next;
    },

    tone(freq, dur = 0.14, type = "sine", gain = 0.14, delay = 0, endFreq = null) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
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
      g.gain.setValueAtTime(Math.max(0.0001, gain), t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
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

    /* ---- 5 种特种触感小游戏拟音 ---- */

    // 声呐水晶脉冲（扫雷雷达透视 / 寻宝温感罗盘）
    radarPing() {
      this.tone(1320, 0.56, "sine", 0.13, 0, 1295);
      this.tone(2640, 0.34, "sine", 0.05, 0.035);
      this.tone(1320, 0.42, "sine", 0.045, 0.22);
      haptic(15);
    },

    // 拉丝香槟金箔轻刷（自带 42ms 节流保护，连续拖拽丝滑不爆音）
    foilScratch() {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - this._lastScratchAt < 42) return;
      this._lastScratchAt = now;
      this.noise(0.048, 0.055, 0, 3100 + rand(1100), 2.5);
      this.tone(2200 + rand(600), 0.032, "sine", 0.016);
    },

    // 斜口钳清脆剪断金属线 + 电火花爆裂
    wireSnip() {
      this.noise(0.028, 0.17, 0, 4100, 3.6);
      this.tone(1720, 0.052, "triangle", 0.15, 0, 580);
      this.noise(0.065, 0.12, 0.045, 2350, 1.8);
      this.tone(940, 0.085, "sawtooth", 0.075, 0.045, 240);
      haptic([24, 18, 34]);
    },

    // 桃花心木法槌重击 + 黄铜余韵共鸣（恶魔契约落槌 / 天平定盘）
    gavelSlam() {
      this.tone(138, 0.24, "sine", 0.28, 0, 46);
      this.noise(0.075, 0.18, 0, 760, 1.5);
      this.tone(1188, 0.62, "sine", 0.085, 0.015);
      this.tone(1782, 0.46, "sine", 0.045, 0.025);
      haptic([45, 30, 25]);
    },

    // 憋笑破音 / 警报双频脉冲
    alarmBeep() {
      this.tone(620, 0.13, "sawtooth", 0.1, 0, 590);
      this.tone(880, 0.18, "sawtooth", 0.11, 0.145, 845);
      this.tone(155, 0.32, "triangle", 0.11, 0);
      haptic([30, 35, 40]);
    },
  };

  window.LaPlume = window.LaPlume || {};
  window.LaPlume.haptic = haptic;
  window.LaPlume.AudioFX = AudioFX;
})();
