/**
 * audio.js — 《저승창구 49번》 v0.3 Audio Mixing Bus Engine
 * - Bus graph: SFX -> sfxGain -> masterGain -> lowpass -> compressor -> destination
 *              BGM -> bgmSource -> bgmGain -> bgmDuckGain -> masterGain
 * - Integrated mute toggle for BGM + SFX + automatic ducking on impacts & wrong cut-ins.
 */

export class DeskAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.bgmGain = null;
    this.bgmDuck = null;
    this.bgmEl = null;
    this.bgmStarted = false;
    this.muted = false;
    this.bgmVol = 0.75;
    this.sfxVol = 0.85;
    this._lastPingAt = 0;
    this._lastFogAt = 0;
    this._lastLurkerTensionAt = 0;
    this._lastFakeGlitchAt = 0;
    this._duckTimer = null;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    if (!this.ctx) {
      this.ctx = new AC();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3400;
      lp.Q.value = 0.7;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.80;

      const sfxBus = this.ctx.createGain();
      sfxBus.gain.value = this._sfxGain();

      const bgmGain = this.ctx.createGain();
      bgmGain.gain.value = this._bgmGain();

      const bgmDuck = this.ctx.createGain();
      bgmDuck.gain.value = 1.0;

      sfxBus.connect(master);
      bgmGain.connect(bgmDuck);
      bgmDuck.connect(master);
      master.connect(lp);
      lp.connect(comp);
      comp.connect(this.ctx.destination);

      this.master = master;
      this.sfxBus = sfxBus;
      this.bgmGain = bgmGain;
      this.bgmDuck = bgmDuck;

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
      src.connect(this.bgmGain);
    } catch {
      // Fallback if Web Audio media routing fails on some restricted environments
      el.volume = Math.min(1, this._bgmGain());
    }
  }

  _sfxGain() {
    const v = Math.max(0, Math.min(1, Number(this.sfxVol)));
    return 1.38 * v * v;
  }

  _bgmGain() {
    const v = Math.max(0, Math.min(1, Number(this.bgmVol)));
    return 0.57 * v * v;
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
    this.bgmDuck.gain.setTargetAtTime(0.26, now, 0.04);
    clearTimeout(this._duckTimer);
    this._duckTimer = setTimeout(() => {
      if (this.bgmDuck && this.ctx) {
        this.bgmDuck.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.20);
      }
    }, Math.max(150, holdSec * 1000));
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.80, this.ctx.currentTime, 0.025);
    }
    if (this.bgmEl) {
      this.bgmEl.muted = this.muted;
      if (!this.muted) this._startBgmIfReady();
    }
  }

  _ready() {
    return !this.muted && this.ctx && this.sfxBus && this.ctx.state === 'running';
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
    this._tone({ type: 'sine', freq: 659, dur: 0.65, gain: 0.10, attack: 0.01 });
    this._tone({ type: 'triangle', freq: 987, dur: 0.45, gain: 0.045, attack: 0.015, delay: 0.04 });
    this._tone({ type: 'sine', freq: 1318, dur: 0.55, gain: 0.035, attack: 0.02, delay: 0.06 });
  }

  mirrorStart() {
    this.unlock();
    this._tone({ type: 'sine', freq: 294, freqEnd: 432, dur: 0.16, gain: 0.07, attack: 0.02 });
    this._tone({ type: 'triangle', freq: 587, dur: 0.20, gain: 0.035, attack: 0.03 });
  }

  mirrorFogged() {
    const now = performance.now();
    if (now - this._lastFogAt < 600) return;
    this._lastFogAt = now;
    this.unlock();
    this._noise({ dur: 0.22, gain: 0.14, bp: 560, q: 0.9 });
    this._tone({ type: 'sine', freq: 220, freqEnd: 140, dur: 0.22, gain: 0.08 });
  }

  interrogateTap() {
    this.unlock();
    const jitter = 0.95 + Math.random() * 0.10;
    this._tone({ type: 'triangle', freq: 290 * jitter, freqEnd: 120, dur: 0.08, gain: 0.20, attack: 0.002 });
    this._noise({ dur: 0.045, gain: 0.15, bp: 920 * jitter, q: 1.4 });
    this.duckBgm(0.5);
  }

  anomalyPing() {
    const now = performance.now();
    if (now - this._lastPingAt < 450) return;
    this._lastPingAt = now;
    this.unlock();
    this.duckBgm(0.35);
    // v1.3 Unified neutral bronze chime — never distinguishes living vs demon/forged by pitch!
    this._tone({ type: 'triangle', freq: 440, dur: 0.22, gain: 0.10, attack: 0.008 });
    this._tone({ type: 'sine', freq: 660, dur: 0.26, gain: 0.06, attack: 0.01, delay: 0.03 });
  }

  stampSlam(verdictId = 'hell') {
    this.unlock();
    const baseFreq = verdictId === 'hell' ? 115 : (verdictId === 'reincarnate' ? 150 : 185);
    this._tone({ type: 'sine', freq: baseFreq * 1.4, freqEnd: 46, dur: 0.17, gain: 0.42, attack: 0.002 });
    this._tone({ type: 'triangle', freq: 240, freqEnd: 85, dur: 0.10, gain: 0.22, attack: 0.002 });
    this._noise({ dur: 0.09, gain: 0.26, bp: verdictId === 'hell' ? 680 : 1150, q: 0.9 });
    this.duckBgm(0.45);
  }

  judgeOk() {
    this.unlock();
    this._tone({ type: 'sine', freq: 392, dur: 0.20, gain: 0.11, delay: 0.07 });
    this._tone({ type: 'sine', freq: 523, dur: 0.26, gain: 0.11, delay: 0.13 });
  }

  judgeWrong() {
    this.unlock();
    this.duckBgm(0.9);
    this._tone({ type: 'sawtooth', freq: 110, freqEnd: 62, dur: 0.36, gain: 0.16, attack: 0.004, delay: 0.06 });
    this._tone({ type: 'sine', freq: 88, freqEnd: 48, dur: 0.42, gain: 0.26, attack: 0.004, delay: 0.10 });
    this._noise({ dur: 0.20, gain: 0.18, bp: 340, q: 1.4, delay: 0.08 });
  }

  wrongDemonLaugh() {
    this.unlock();
    this.duckBgm(1.1);
    // Low taiko thump + eerie 3-beat descending laugh modulation
    this._tone({ type: 'sine', freq: 92, freqEnd: 42, dur: 0.50, gain: 0.32, attack: 0.005 });
    [0.06, 0.24, 0.42].forEach((d, i) => {
      const f = 310 - i * 48;
      this._tone({ type: 'sawtooth', freq: f, freqEnd: f * 0.72, dur: 0.15, gain: 0.10, attack: 0.015, delay: d });
      this._tone({ type: 'triangle', freq: f * 0.5, freqEnd: f * 0.36, dur: 0.16, gain: 0.12, attack: 0.015, delay: d });
    });
    this._noise({ dur: 0.32, gain: 0.14, bp: 420, q: 1.8, delay: 0.06 });
  }

  wrongFlatline() {
    this.unlock();
    this.duckBgm(1.15);
    // Hospital ECG flatline tone (softened via master lowpass, 0.85s)
    this._tone({ type: 'sine', freq: 880, dur: 0.85, gain: 0.14, attack: 0.02, delay: 0.08 });
    this._tone({ type: 'triangle', freq: 880, dur: 0.85, gain: 0.04, attack: 0.02, delay: 0.08 });
    this._tone({ type: 'sine', freq: 110, freqEnd: 58, dur: 0.30, gain: 0.22, attack: 0.005 });
  }

  bribeClink() {
    this.unlock();
    this._tone({ type: 'sine', freq: 1480, dur: 0.12, gain: 0.09 });
    this._tone({ type: 'sine', freq: 1975, dur: 0.18, gain: 0.08, delay: 0.05 });
  }

  dayClear() {
    this.unlock();
    this.duckBgm(0.8);
    [392, 440, 523, 659].forEach((f, i) => {
      this._tone({ type: 'triangle', freq: f, dur: 0.36, gain: 0.12, delay: i * 0.085 });
    });
  }

  inspectorFanfare() {
    this.unlock();
    this.duckBgm(1.0);
    // Solemn brass office gong twice
    this._tone({ type: 'triangle', freq: 196, freqEnd: 185, dur: 0.55, gain: 0.24, attack: 0.008 });
    this._tone({ type: 'sine', freq: 392, dur: 0.52, gain: 0.11, attack: 0.01 });
    this._tone({ type: 'triangle', freq: 147, freqEnd: 138, dur: 0.70, gain: 0.26, attack: 0.008, delay: 0.24 });
  }

  bossEnter() {
    this.unlock();
    this.duckBgm(1.2);
    // Deep taiko pulse + eerie high chime for final boss 흑천마
    this._tone({ type: 'sine', freq: 92, freqEnd: 38, dur: 0.65, gain: 0.34, attack: 0.006 });
    this._tone({ type: 'sine', freq: 92, freqEnd: 38, dur: 0.65, gain: 0.30, attack: 0.006, delay: 0.32 });
    this._tone({ type: 'triangle', freq: 622, freqEnd: 587, dur: 0.80, gain: 0.09, attack: 0.02, delay: 0.14 });
  }

  lurkerTension() {
    const now = performance.now();
    if (now - this._lastLurkerTensionAt < 420) return;
    this._lastLurkerTensionAt = now;
    this.unlock();
    this._tone({ type: 'sine', freq: 72, freqEnd: 42, dur: 0.14, gain: 0.16, attack: 0.008 });
    this._tone({ type: 'triangle', freq: 110, freqEnd: 68, dur: 0.12, gain: 0.07, attack: 0.01, delay: 0.05 });
  }

  lurkerReveal() {
    this.unlock();
    this.duckBgm(0.75);
    this._tone({ type: 'sine', freq: 96, freqEnd: 44, dur: 0.42, gain: 0.34, attack: 0.004 });
    this._tone({ type: 'sawtooth', freq: 523, freqEnd: 294, dur: 0.28, gain: 0.12, attack: 0.006 });
    this._tone({ type: 'triangle', freq: 246, freqEnd: 164, dur: 0.36, gain: 0.18, attack: 0.008, delay: 0.03 });
    this._noise({ dur: 0.18, gain: 0.20, bp: 820, q: 1.5, delay: 0.01 });
  }

  fakePulseGlitch() {
    const now = performance.now();
    if (now - this._lastFakeGlitchAt < 900) return;
    this._lastFakeGlitchAt = now;
    this.unlock();
    // Subtle neutral ECG static tick/dropout (no red siren warning sound!)
    this._tone({ type: 'sine', freq: 640, dur: 0.04, gain: 0.06, attack: 0.004 });
    this._noise({ dur: 0.05, gain: 0.07, bp: 900, q: 1.6, delay: 0.03 });
  }

  ledgerFlip() {
    this.unlock();
    this._noise({ dur: 0.11, gain: 0.14, bp: 1400, q: 0.8 });
    this._tone({ type: 'triangle', freq: 210, freqEnd: 130, dur: 0.055, gain: 0.09, attack: 0.003, delay: 0.04 });
  }

  phoneCall() {
    this.unlock();
    this.duckBgm(0.6);
    // Receiver click + two concise retro Korean dial/ring pulses
    this._noise({ dur: 0.035, gain: 0.16, bp: 1100, q: 1.8 });
    this._tone({ type: 'sine', freq: 440, dur: 0.11, gain: 0.08, attack: 0.005, delay: 0.06 });
    this._tone({ type: 'sine', freq: 480, dur: 0.11, gain: 0.06, attack: 0.005, delay: 0.06 });
    this._tone({ type: 'sine', freq: 440, dur: 0.11, gain: 0.08, attack: 0.005, delay: 0.23 });
    this._tone({ type: 'sine', freq: 480, dur: 0.11, gain: 0.06, attack: 0.005, delay: 0.23 });
  }

  interrogateHit() {
    this.unlock();
    this.duckBgm(0.65);
    // Sharp wooden gavel clack + tense chord stab when evidence hits weak spot
    this._tone({ type: 'triangle', freq: 360, freqEnd: 140, dur: 0.09, gain: 0.28, attack: 0.002 });
    this._noise({ dur: 0.06, gain: 0.22, bp: 1250, q: 1.4 });
    this._tone({ type: 'sine', freq: 523, dur: 0.22, gain: 0.10, attack: 0.01, delay: 0.05 });
    this._tone({ type: 'triangle', freq: 622, dur: 0.24, gain: 0.08, attack: 0.01, delay: 0.06 });
  }

  edictFine() {
    this.unlock();
    this.duckBgm(0.55);
    this._tone({ type: 'sawtooth', freq: 155, freqEnd: 110, dur: 0.18, gain: 0.11, attack: 0.006 });
    this._noise({ dur: 0.08, gain: 0.12, bp: 480, q: 1.2, delay: 0.04 });
  }
}
