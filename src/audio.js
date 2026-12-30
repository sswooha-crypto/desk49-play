/**
 * audio.js — 《저승창구 49번》 v2.4 Audio Mixing Bus Engine
 * - Bus graph: SFX -> sfxGain -> masterGain -> ceilingLP(11.5kHz) -> compressor -> destination
 *              BGM -> bgmSource -> bgmLP(6.8kHz warm bed) -> bgmGain -> bgmDuckGain -> masterGain
 * - Crisp physical wood/brass/hanji SFX with subtle pitch/gain variation, streak harmonics,
 *   rush woodblock tick, paper unfold, visitor entry, and neutral zone-lock cue.
 */

export class DeskAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.bgmGain = null;
    this.bgmDuck = null;
    this.bgmLp = null;
    this.bgmEl = null;
    this.bgmStarted = false;
    this.muted = false;
    this.bgmVol = 0.75;
    this.sfxVol = 0.85;
    this._lastPingAt = 0;
    this._lastFogAt = 0;
    this._lastLurkerTensionAt = 0;
    this._lastFakeGlitchAt = 0;
    this._lastZoneLockAt = 0;
    this._lastTypeTickAt = 0;
    this._lastRushTickSec = null;
    this._duckTimer = null;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    if (!this.ctx) {
      this.ctx = new AC();
      // Keep SFX sparkling and crisp — only tame ultrasonic harshness above 11.5kHz
      const masterLp = this.ctx.createBiquadFilter();
      masterLp.type = 'lowpass';
      masterLp.frequency.value = 11500;
      masterLp.Q.value = 0.55;

      // Warm analog roll-off strictly on BGM so wood/brass/paper SFX cut cleanly through
      const bgmLp = this.ctx.createBiquadFilter();
      bgmLp.type = 'lowpass';
      bgmLp.frequency.value = 6800;
      bgmLp.Q.value = 0.5;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 16;
      comp.ratio.value = 5;
      comp.attack.value = 0.003;
      comp.release.value = 0.13;

      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.84;

      const sfxBus = this.ctx.createGain();
      sfxBus.gain.value = this._sfxGain();

      const bgmGain = this.ctx.createGain();
      bgmGain.gain.value = this._bgmGain();

      const bgmDuck = this.ctx.createGain();
      bgmDuck.gain.value = 1.0;

      sfxBus.connect(master);
      bgmLp.connect(bgmGain);
      bgmGain.connect(bgmDuck);
      bgmDuck.connect(master);
      master.connect(masterLp);
      masterLp.connect(comp);
      comp.connect(this.ctx.destination);

      this.master = master;
      this.sfxBus = sfxBus;
      this.bgmGain = bgmGain;
      this.bgmDuck = bgmDuck;
      this.bgmLp = bgmLp;

      this._initBgm();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._startBgmIfReady();
  }

  _initBgm() {
    if (this.bgmEl || typeof Audio === 'undefined') return;
    const el = new Audio('./assets/bgm_desk49.mp3');
    el.loop = true;
    el.preload = 'auto';
    el.muted = this.muted;
    this.bgmEl = el;

    try {
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.bgmLp || this.bgmGain);
    } catch {
      // Fallback if Web Audio media routing fails on some restricted environments
      el.volume = Math.min(1, this._bgmGain());
    }
  }

  _sfxGain() {
    const v = Math.max(0, Math.min(1, Number(this.sfxVol)));
    return 1.32 * v * v;
  }

  _bgmGain() {
    const v = Math.max(0, Math.min(1, Number(this.bgmVol)));
    return 0.56 * v * v;
  }

  setBgmVolume(v01) {
    this.bgmVol = Math.max(0, Math.min(1, Number(v01)));
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this._bgmGain(), this.ctx.currentTime, 0.025);
    } else if (this.bgmEl) {
      this.bgmEl.volume = Math.min(1, this._bgmGain());
    }
  }

  setSfxVolume(v01) {
    this.sfxVol = Math.max(0, Math.min(1, Number(v01)));
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this._sfxGain(), this.ctx.currentTime, 0.025);
    }
  }

  _startBgmIfReady() {
    if (!this.bgmEl || this.bgmStarted || this.muted) return;
    this.bgmStarted = true;
    const p = this.bgmEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.bgmStarted = false;
      });
    }
  }

  duckBgm(holdSec = 0.65) {
    if (!this.bgmDuck || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.bgmDuck.gain.cancelScheduledValues(now);
    this.bgmDuck.gain.setTargetAtTime(0.28, now, 0.035);
    clearTimeout(this._duckTimer);
    this._duckTimer = setTimeout(() => {
      if (this.bgmDuck && this.ctx) {
        this.bgmDuck.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.18);
      }
    }, Math.max(150, holdSec * 1000));
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.84, this.ctx.currentTime, 0.025);
    }
    if (this.bgmEl) {
      this.bgmEl.muted = this.muted;
      if (!this.muted) this._startBgmIfReady();
    }
  }

  _ready() {
    return !this.muted && this.ctx && this.sfxBus && this.ctx.state === 'running';
  }

  _jitter(spread = 0.04) {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  _tone({ type = 'sine', freq = 440, freqEnd = null, dur = 0.25, gain = 0.2, attack = 0.006, delay = 0 }) {
    if (!this._ready()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  _noise({ dur = 0.12, gain = 0.18, bp = 900, q = 1.1, delay = 0 }) {
    if (!this._ready()) return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = bp;
    filt.Q.value = q;
    const g = this.ctx.createGain();
    const t0 = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxBus);
    src.start(t0);
  }

  bellEnter() {
    this.unlock();
    const j = this._jitter(0.025);
    // Crisp bronze counter bell + soft hanji pass slide onto wooden desk
    this._noise({ dur: 0.09, gain: 0.08, bp: 1750 * j, q: 0.9, delay: 0.0 });
    this._tone({ type: 'sine', freq: 659 * j, dur: 0.62, gain: 0.095, attack: 0.008, delay: 0.03 });
    this._tone({ type: 'triangle', freq: 987 * j, dur: 0.44, gain: 0.042, attack: 0.012, delay: 0.06 });
    this._tone({ type: 'sine', freq: 1318 * j, dur: 0.52, gain: 0.036, attack: 0.016, delay: 0.08 });
  }

  mirrorStart() {
    this.unlock();
    const j = this._jitter(0.03);
    this._tone({ type: 'sine', freq: 294 * j, freqEnd: 432 * j, dur: 0.14, gain: 0.068, attack: 0.015 });
    this._tone({ type: 'triangle', freq: 587 * j, dur: 0.18, gain: 0.032, attack: 0.022 });
    this._noise({ dur: 0.045, gain: 0.04, bp: 2600, q: 1.6 });
  }

  zoneLock() {
    const now = performance.now();
    if (now - this._lastZoneLockAt < 260) return;
    this._lastZoneLockAt = now;
    this.unlock();
    // Ultra-subtle neutral wood-brass detent (zero answer/color leak!)
    const j = this._jitter(0.035);
    this._tone({ type: 'sine', freq: 520 * j, freqEnd: 420 * j, dur: 0.035, gain: 0.035, attack: 0.003 });
  }

  mirrorFogged() {
    const now = performance.now();
    if (now - this._lastFogAt < 600) return;
    this._lastFogAt = now;
    this.unlock();
    this._noise({ dur: 0.24, gain: 0.14, bp: 620, q: 0.85 });
    this._tone({ type: 'sine', freq: 220, freqEnd: 138, dur: 0.22, gain: 0.085 });
  }

  interrogateTap() {
    this.unlock();
    const j = this._jitter(0.05);
    this._tone({ type: 'triangle', freq: 310 * j, freqEnd: 122, dur: 0.075, gain: 0.20, attack: 0.002 });
    this._noise({ dur: 0.042, gain: 0.16, bp: 1080 * j, q: 1.4 });
    this.duckBgm(0.48);
  }

  anomalyPing() {
    const now = performance.now();
    if (now - this._lastPingAt < 450) return;
    this._lastPingAt = now;
    this.unlock();
    this.duckBgm(0.32);
    const j = this._jitter(0.02);
    // Unified neutral bronze chime — never distinguishes living vs demon/forged by pitch!
    this._tone({ type: 'triangle', freq: 440 * j, dur: 0.22, gain: 0.095, attack: 0.006 });
    this._tone({ type: 'sine', freq: 660 * j, dur: 0.26, gain: 0.062, attack: 0.01, delay: 0.028 });
  }

  stampSlam(verdictId = 'hell') {
    this.unlock();
    const j = this._jitter(0.045);
    const baseFreq = (verdictId === 'hell' ? 112 : (verdictId === 'reincarnate' ? 146 : 182)) * j;
    // Physical heavy wooden stamp thump + crisp ink-pad snap
    this._noise({ dur: 0.032, gain: 0.15, bp: 2200 * j, q: 1.1 });
    this._tone({ type: 'sine', freq: baseFreq * 1.48, freqEnd: 42, dur: 0.19, gain: 0.44, attack: 0.002 });
    this._tone({ type: 'triangle', freq: 265 * j, freqEnd: 82, dur: 0.11, gain: 0.24, attack: 0.002 });
    this._noise({ dur: 0.085, gain: 0.28, bp: (verdictId === 'hell' ? 760 : 1280) * j, q: 0.95, delay: 0.01 });
    this.duckBgm(0.45);
  }

  judgeOk(streak = 1) {
    this.unlock();
    // Subtle pentatonic harmonic ascent rewarding consecutive clean verdicts (capped cleanly)
    const penta = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];
    const sIdx = Math.max(0, Math.min(penta.length - 2, (Math.max(1, Number(streak) || 1) - 1) % penta.length));
    const root = penta[sIdx];
    const fifth = penta[Math.min(penta.length - 1, sIdx + 1)];
    this._tone({ type: 'sine', freq: root, dur: 0.20, gain: 0.105, delay: 0.065 });
    this._tone({ type: 'triangle', freq: fifth, dur: 0.26, gain: 0.095, delay: 0.125 });
    if (streak >= 3 && streak % 3 === 0) {
      // Extra brass sparkle on 3/6/9+ combo milestones
      this._tone({ type: 'sine', freq: fifth * 1.5, dur: 0.34, gain: 0.075, delay: 0.175 });
    }
  }

  judgeWrong() {
    this.unlock();
    this.duckBgm(0.9);
    this._tone({ type: 'sawtooth', freq: 112, freqEnd: 60, dur: 0.36, gain: 0.16, attack: 0.004, delay: 0.06 });
    this._tone({ type: 'sine', freq: 88, freqEnd: 46, dur: 0.42, gain: 0.27, attack: 0.004, delay: 0.10 });
    this._noise({ dur: 0.20, gain: 0.18, bp: 380, q: 1.4, delay: 0.08 });
  }

  wrongDemonLaugh() {
    this.unlock();
    this.duckBgm(1.1);
    this._tone({ type: 'sine', freq: 92, freqEnd: 40, dur: 0.50, gain: 0.33, attack: 0.005 });
    [0.06, 0.24, 0.42].forEach((d, i) => {
      const f = 310 - i * 48;
      this._tone({ type: 'sawtooth', freq: f, freqEnd: f * 0.72, dur: 0.15, gain: 0.10, attack: 0.015, delay: d });
      this._tone({ type: 'triangle', freq: f * 0.5, freqEnd: f * 0.36, dur: 0.16, gain: 0.12, attack: 0.015, delay: d });
    });
    this._noise({ dur: 0.32, gain: 0.14, bp: 460, q: 1.7, delay: 0.06 });
  }

  wrongFlatline() {
    this.unlock();
    this.duckBgm(1.15);
    this._tone({ type: 'sine', freq: 880, dur: 0.85, gain: 0.14, attack: 0.02, delay: 0.08 });
    this._tone({ type: 'triangle', freq: 880, dur: 0.85, gain: 0.04, attack: 0.02, delay: 0.08 });
    this._tone({ type: 'sine', freq: 110, freqEnd: 56, dur: 0.30, gain: 0.22, attack: 0.005 });
  }

  bribeClink() {
    this.unlock();
    const j = this._jitter(0.03);
    this._tone({ type: 'sine', freq: 1480 * j, dur: 0.12, gain: 0.095 });
    this._tone({ type: 'sine', freq: 1975 * j, dur: 0.20, gain: 0.09, delay: 0.048 });
    this._tone({ type: 'triangle', freq: 2960 * j, dur: 0.11, gain: 0.032, delay: 0.065 });
  }

  dayClear() {
    this.unlock();
    this.duckBgm(0.8);
    [392, 440, 523.25, 659.25].forEach((f, i) => {
      this._tone({ type: 'triangle', freq: f, dur: 0.38, gain: 0.12, delay: i * 0.08 });
    });
  }

  inspectorFanfare() {
    this.unlock();
    this.duckBgm(1.0);
    this._tone({ type: 'triangle', freq: 196, freqEnd: 185, dur: 0.55, gain: 0.24, attack: 0.008 });
    this._tone({ type: 'sine', freq: 392, dur: 0.52, gain: 0.11, attack: 0.01 });
    this._tone({ type: 'triangle', freq: 147, freqEnd: 138, dur: 0.70, gain: 0.26, attack: 0.008, delay: 0.24 });
  }

  bossEnter() {
    this.unlock();
    this.duckBgm(1.2);
    this._tone({ type: 'sine', freq: 92, freqEnd: 38, dur: 0.65, gain: 0.34, attack: 0.006 });
    this._tone({ type: 'sine', freq: 92, freqEnd: 38, dur: 0.65, gain: 0.30, attack: 0.006, delay: 0.32 });
    this._tone({ type: 'triangle', freq: 622, freqEnd: 587, dur: 0.80, gain: 0.095, attack: 0.02, delay: 0.14 });
  }

  lurkerTension() {
    const now = performance.now();
    if (now - this._lastLurkerTensionAt < 420) return;
    this._lastLurkerTensionAt = now;
    this.unlock();
    this._tone({ type: 'sine', freq: 72, freqEnd: 42, dur: 0.14, gain: 0.16, attack: 0.008 });
    this._tone({ type: 'triangle', freq: 110, freqEnd: 68, dur: 0.12, gain: 0.075, attack: 0.01, delay: 0.05 });
  }

  lurkerReveal() {
    this.unlock();
    this.duckBgm(0.75);
    this._tone({ type: 'sine', freq: 96, freqEnd: 44, dur: 0.42, gain: 0.35, attack: 0.004 });
    this._tone({ type: 'sawtooth', freq: 523, freqEnd: 294, dur: 0.28, gain: 0.12, attack: 0.006 });
    this._tone({ type: 'triangle', freq: 246, freqEnd: 164, dur: 0.36, gain: 0.18, attack: 0.008, delay: 0.03 });
    this._noise({ dur: 0.18, gain: 0.21, bp: 920, q: 1.5, delay: 0.01 });
  }

  fakePulseGlitch() {
    const now = performance.now();
    if (now - this._lastFakeGlitchAt < 900) return;
    this._lastFakeGlitchAt = now;
    this.unlock();
    // Subtle neutral ECG static tick/dropout (zero red siren warning sound!)
    this._tone({ type: 'sine', freq: 640, dur: 0.04, gain: 0.06, attack: 0.004 });
    this._noise({ dur: 0.05, gain: 0.075, bp: 950, q: 1.6, delay: 0.03 });
  }

  ledgerFlip() {
    this.unlock();
    const j = this._jitter(0.06);
    this._noise({ dur: 0.11, gain: 0.15, bp: 1750 * j, q: 0.75 });
    this._tone({ type: 'triangle', freq: 225 * j, freqEnd: 132, dur: 0.052, gain: 0.085, attack: 0.003, delay: 0.035 });
  }

  newspaperOpen() {
    this.unlock();
    this.duckBgm(0.5);
    // Crisp broadsheet snap + gentle dawn bronze note
    this._noise({ dur: 0.16, gain: 0.18, bp: 1450, q: 0.65 });
    this._noise({ dur: 0.09, gain: 0.11, bp: 2600, q: 0.9, delay: 0.07 });
    this._tone({ type: 'sine', freq: 523.25, dur: 0.45, gain: 0.075, attack: 0.012, delay: 0.08 });
    this._tone({ type: 'triangle', freq: 783.99, dur: 0.38, gain: 0.042, attack: 0.014, delay: 0.12 });
  }

  phoneCall() {
    this.unlock();
    this.duckBgm(0.6);
    // Bakelite receiver click + two concise retro Korean dial/ring pulses
    this._noise({ dur: 0.035, gain: 0.18, bp: 1450, q: 1.7 });
    this._tone({ type: 'sine', freq: 440, dur: 0.11, gain: 0.08, attack: 0.005, delay: 0.06 });
    this._tone({ type: 'sine', freq: 480, dur: 0.11, gain: 0.06, attack: 0.005, delay: 0.06 });
    this._tone({ type: 'sine', freq: 440, dur: 0.11, gain: 0.08, attack: 0.005, delay: 0.23 });
    this._tone({ type: 'sine', freq: 480, dur: 0.11, gain: 0.06, attack: 0.005, delay: 0.23 });
  }

  phoneTypeTick() {
    const now = performance.now();
    if (now - this._lastTypeTickAt < 48) return;
    this._lastTypeTickAt = now;
    if (!this._ready()) return;
    const j = this._jitter(0.10);
    this._noise({ dur: 0.014, gain: 0.028, bp: 2400 * j, q: 2.2 });
  }

  rushTick(secInt) {
    if (this._lastRushTickSec === secInt) return;
    this._lastRushTickSec = secInt;
    this.unlock();
    const urg = secInt <= 2;
    this._tone({ type: 'triangle', freq: urg ? 760 : 620, freqEnd: 380, dur: 0.042, gain: urg ? 0.10 : 0.065, attack: 0.002 });
  }

  resetRushTick() {
    this._lastRushTickSec = null;
  }

  interrogateHit() {
    this.unlock();
    this.duckBgm(0.65);
    // Sharp wooden gavel clack + tense chord stab when evidence hits weak spot
    this._tone({ type: 'triangle', freq: 380, freqEnd: 140, dur: 0.09, gain: 0.30, attack: 0.002 });
    this._noise({ dur: 0.06, gain: 0.24, bp: 1480, q: 1.4 });
    this._tone({ type: 'sine', freq: 523.25, dur: 0.24, gain: 0.105, attack: 0.009, delay: 0.048 });
    this._tone({ type: 'triangle', freq: 622.25, dur: 0.26, gain: 0.088, attack: 0.01, delay: 0.062 });
  }

  doubleCross() {
    this.unlock();
    this.duckBgm(0.85);
    // Cheeky gold coin clatter + heavy trapdoor slam!
    this._tone({ type: 'sine', freq: 1174.66, dur: 0.11, gain: 0.10, delay: 0.0 });
    this._tone({ type: 'sine', freq: 1567.98, dur: 0.13, gain: 0.10, delay: 0.05 });
    this._tone({ type: 'triangle', freq: 2093.00, dur: 0.16, gain: 0.08, delay: 0.10 });
    this._tone({ type: 'sine', freq: 132, freqEnd: 38, dur: 0.34, gain: 0.42, attack: 0.004, delay: 0.13 });
    this._noise({ dur: 0.14, gain: 0.24, bp: 860, q: 1.0, delay: 0.13 });
  }

  bribeRefuse() {
    this.unlock();
    this._noise({ dur: 0.07, gain: 0.12, bp: 1500, q: 1.4 });
    this._tone({ type: 'triangle', freq: 280, freqEnd: 190, dur: 0.08, gain: 0.11, attack: 0.004 });
  }

  edictFine() {
    this.unlock();
    this.duckBgm(0.55);
    this._tone({ type: 'sawtooth', freq: 155, freqEnd: 108, dur: 0.18, gain: 0.115, attack: 0.006 });
    this._noise({ dur: 0.08, gain: 0.13, bp: 560, q: 1.2, delay: 0.04 });
  }
}
