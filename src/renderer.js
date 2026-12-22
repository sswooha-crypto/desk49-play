/**
 * renderer.js — 《저승창구 49번》 v0.3 Analog Hanji Desk & Dual-Layer WebP Upgyeongdae Renderer
 * Adds:
 * - Upgyeongdae Spirit / Fogging mechanic (drains while dragging, regenerates on release)
 * - 2-step interactive tutorial overlay for Day 1 Soul #1 (demon 최빌라)
 * - Interrogation twitch & `[심문 답변]` reply note state
 * - 1.05s dramatic wrong-verdict cut-ins (demon grinning reveal / living ECG flatline / forged stamp)
 */

import { ARCHETYPES, PALETTE, VERDICTS, BAIL_TARGET, TOTAL_DAYS } from './data.js';
import { isSoulScanVerified } from './engine.js';

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const FONT_SERIF = '"AppleMyungjo", "Batang", "Noto Serif KR", Georgia, serif';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapText(ctx, text, maxW, maxLines = 2) {
  const words = String(text || '').split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function computeCoverCrop(imgW, imgH, dstW, dstH) {
  const srcRatio = imgW / imgH;
  const dstRatio = dstW / dstH;
  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;
  if (srcRatio > dstRatio) {
    sw = imgH * dstRatio;
    sx = (imgW - sw) * 0.5;
  } else if (srcRatio < dstRatio) {
    sh = imgW / dstRatio;
    sy = (imgH - sh) * 0.5;
  }
  return { sx, sy, sw, sh };
}

export class DeskRenderer {
  constructor(canvas, {
    onScanZone = null,
    onMirrorStart = null,
    onAnomalyBell = null,
    onMirrorFogged = null,
    onLurkerFocus = null,
    onLurkerReveal = null,
    onFakePulseGlitch = null,
  } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onScanZone = onScanZone;
    this.onMirrorStart = onMirrorStart;
    this.onAnomalyBell = onAnomalyBell;
    this.onMirrorFogged = onMirrorFogged;
    this.onLurkerFocus = onLurkerFocus;
    this.onLurkerReveal = onLurkerReveal;
    this.onFakePulseGlitch = onFakePulseGlitch;

    this.w = 360;
    this.h = 540;
    this.dpr = 1;

    this.soul = null;
    this.mirrorRadius = 58;
    this.truthBellLv = 0;
    this.divineInkLv = 0;
    this.dayNum = 1;
    this.mode = 'act1';
    this.bailTarget = BAIL_TARGET;
    this.bailRatio = 0;

    // Mirror & Spirit (fogging) state
    this.mirrorActive = false;
    this.mirrorX = 56;
    this.mirrorY = 180;
    this.dragging = false;
    this.pointerId = null;
    this.hintPulseT = 0;
    this.maxSpirit = 100;
    this.spirit = 100;
    this.drainPerSec = 34;
    this.regenPerSec = 28;
    this.fogged = false;

    // Animation / game-feel state
    this.time = 0;
    this.entryT = 0;
    this.trauma = 0;
    this.shakeT = 0;
    this.hitstop = 0;
    this.stampAnim = null;
    this.wrongCutin = null;
    this.rushRemaining = 0;
    this.interrogateTwitchT = 0;
    this.interrogateGuilty = false;
    this.particles = [];
    this.sonarRings = [];
    this.floatingNotes = [];
    this._lastBellKey = null;
    this.reduceShake = false;

    this._motes = Array.from({ length: 12 }, (_, i) => ({
      x: (i * 0.083 + 0.08) % 1,
      y: (i * 0.14 + 0.12) % 0.72,
      r: 1.3 + (i % 3) * 0.85,
      spd: 0.012 + (i % 4) * 0.006,
      ph: i * 1.5,
    }));

    this._fibers = Array.from({ length: 28 }, (_, i) => ({
      fx: (i * 37 % 100) / 100,
      fy: (i * 53 % 100) / 100,
      len: 10 + (i % 5) * 6,
      ang: ((i * 71) % 180) * (Math.PI / 180),
      alpha: 0.05 + (i % 3) * 0.025,
    }));

    this.assets = {
      boothBg: null,
      hanjiDesk: null,
      chars: {},
    };
    this.assetsLoaded = false;
    this.assetsReadyPromise = this._preloadAssets();

    this.layout = this._computeLayout();
    this._bindEvents();
    this.resize();
  }

  async _preloadAssets() {
    const tasks = [
      loadImg('./assets/booth_bg.webp').then((img) => { this.assets.boothBg = img; }),
      loadImg('./assets/hanji_desk.webp').then((img) => { this.assets.hanjiDesk = img; }),
    ];
    for (const arch of ARCHETYPES) {
      this.assets.chars[arch] = { surface: null, truth: null };
      tasks.push(
        loadImg(`./assets/char_${arch}_surface.webp`).then((img) => { this.assets.chars[arch].surface = img; }),
        loadImg(`./assets/char_${arch}_truth.webp`).then((img) => { this.assets.chars[arch].truth = img; }),
      );
    }
    await Promise.all(tasks);
    this.assetsLoaded = true;
    return true;
  }

  whenAssetsReady() {
    return this.assetsReadyPromise;
  }

  getSpiritRatio() {
    return this.maxSpirit > 0 ? Math.max(0, Math.min(1, this.spirit / this.maxSpirit)) : 1;
  }

  _computeLayout() {
    const W = this.w;
    const H = this.h;
    const compact = H < 420;
    const boothBottom = Math.round(H * (compact ? 0.51 : 0.54));
    const sillY = Math.round(boothBottom * 0.795);

    const maxCharH = (sillY - (compact ? 14 : 34)) / 0.85;
    const charSize = Math.round(Math.max(140, Math.min(W * 0.76, maxCharH)));
    const charX = Math.round((W - charSize) / 2);
    const charBottom = sillY + Math.round(charSize * 0.105);
    const charY = charBottom - charSize;

    const cardMargin = compact ? 8 : 12;
    const cardX = cardMargin;
    const cardY = boothBottom + (compact ? 5 : 9);
    const cardW = W - cardMargin * 2;
    const cardH = Math.max(126, H - cardY - (compact ? 6 : 10));

    const sealR = Math.max(22, Math.min(34, Math.round(cardH * 0.24)));
    const sealX = cardX + cardW - sealR - (compact ? 11 : 15);
    const sealY = cardY + Math.round(cardH * 0.54);

    const faceZone = {
      x: charX + charSize * 0.50,
      y: charY + charSize * 0.39,
      r: charSize * 0.22,
    };
    const chestZone = {
      x: charX + charSize * 0.50,
      y: charY + charSize * 0.73,
      r: charSize * 0.19,
    };

    return {
      W, H, compact, boothBottom, sillY,
      charX, charY, charSize, charBottom,
      cardX, cardY, cardW, cardH,
      sealX, sealY, sealR,
      faceZone, chestZone,
    };
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const nw = Math.round(rect.width * dpr);
    const nh = Math.round(rect.height * dpr);
    if (this.canvas.width !== nw || this.canvas.height !== nh) {
      this.canvas.width = nw;
      this.canvas.height = nh;
    }
    this.w = rect.width;
    this.h = rect.height;
    this.dpr = dpr;
    this.layout = this._computeLayout();
    if (!this.mirrorActive && !this.dragging) {
      this._parkMirror();
    }
  }

  _parkMirror() {
    const L = this.layout;
    this.mirrorX = Math.max(38, Math.round(L.W * 0.14));
    this.mirrorY = Math.round(L.sillY - (L.compact ? 25 : 34));
  }

  setSoul(soul, { day = 1, mode = 'act1', bailTarget = BAIL_TARGET, mirrorRadius = 58, truthBellLv = 0, divineInkLv = 0, bailRatio = 0, spiritStats = null } = {}) {
    this.soul = soul;
    this.dayNum = day;
    this.mode = mode;
    this.bailTarget = bailTarget;
    this.mirrorRadius = mirrorRadius;
    this.truthBellLv = truthBellLv;
    this.divineInkLv = divineInkLv;
    this.bailRatio = bailRatio;
    if (spiritStats) {
      this.maxSpirit = spiritStats.maxSpirit;
      this.drainPerSec = spiritStats.drainPerSec * (soul?.drainMult || 1.0);
      this.regenPerSec = spiritStats.regenPerSec;
    }
    this.spirit = this.maxSpirit;
    this.fogged = false;
    this.rushRemaining = soul?.rushTimerSec || 0;
    this.entryT = 0;
    this.stampAnim = null;
    this.wrongCutin = null;
    this.interrogateTwitchT = 0;
    this._lastBellKey = null;
    this.sonarRings = [];
    this.floatingNotes = [];
    if (!this.dragging) {
      this.mirrorActive = false;
      this._parkMirror();
    }
  }

  pulseMirrorHint() {
    this.hintPulseT = 0.95;
  }

  triggerInterrogateReaction(isGuilty) {
    this.interrogateTwitchT = 0.50;
    this.interrogateGuilty = !!isGuilty;
    if (isGuilty) this.addTrauma(0.24);
  }

  setRushRemaining(sec) {
    this.rushRemaining = Math.max(0, Number(sec || 0));
  }

  triggerTimeoutCutin() {
    this.wrongCutin = {
      kind: 'timeout',
      arch: null,
      t: 0,
      dur: 0.92,
    };
    this.mirrorActive = false;
    this.dragging = false;
    this.addTrauma(0.65);
  }

  triggerWrongCutin(soul) {
    if (!soul) return;
    this.wrongCutin = {
      kind: soul.kind,
      arch: soul.surface.archetype,
      t: 0,
      dur: 1.05,
    };
    this.mirrorActive = false;
    this.dragging = false;
    this.addTrauma(0.75);
  }

  setMirrorPosition(x, y, active = true) {
    this.mirrorActive = active;
    this.mirrorX = Math.max(18, Math.min(this.w - 18, x));
    this.mirrorY = Math.max(18, Math.min(this.h - 18, y));
    this._checkZones();
  }

  triggerStamp(verdictId, noteText, isCorrect, { isBossDefeated = false } = {}) {
    const v = VERDICTS[verdictId] || VERDICTS.hell;
    const L = this.layout;
    const sx = L.cardX + Math.round(L.cardW * 0.46);
    const sy = L.cardY + Math.round(L.cardH * 0.56);
    this.stampAnim = {
      verdictId,
      text: isBossDefeated ? '영수증 확정' : v.stampText,
      col: isBossDefeated ? PALETTE.jade : v.col,
      t: 0,
      dur: 0.62,
      hitDone: false,
      x: sx,
      y: sy,
      isCorrect,
    };
    if (noteText && isCorrect) {
      this.floatingNotes.push({
        text: isBossDefeated ? '마왕 처단 · 귀환 승인!' : '심판 확정',
        sub: noteText,
        col: isBossDefeated ? PALETTE.jade : v.col,
        y: L.sillY + 12,
        t: 0,
        dur: 1.25,
      });
    }
  }

  addTrauma(amt) {
    if (this.reduceShake) return;
    this.trauma = Math.min(1, this.trauma + amt);
  }

  setReduceShake(flag) {
    this.reduceShake = !!flag;
    if (this.reduceShake) this.trauma = 0;
  }

  resetMirror() {
    this.dragging = false;
    this.pointerId = null;
    this.mirrorActive = false;
    this._parkMirror();
  }

  _bindEvents() {
    const getLocalPos = (ev) => {
      const r = this.canvas.getBoundingClientRect();
      const touchOffsetY = ev.pointerType === 'touch' ? -24 : 0;
      return {
        x: Math.max(16, Math.min(r.width - 16, ev.clientX - r.left)),
        y: Math.max(16, Math.min(r.height - 16, ev.clientY - r.top + touchOffsetY)),
      };
    };

    this.canvas.addEventListener('pointerdown', (ev) => {
      if (!this.soul || this.stampAnim || this.wrongCutin) return;
      if (this.fogged) {
        if (this.onMirrorFogged) this.onMirrorFogged();
        return;
      }
      this.canvas.setPointerCapture?.(ev.pointerId);
      this.pointerId = ev.pointerId;
      this.dragging = true;
      this.mirrorActive = true;
      this.hintPulseT = 0;
      const p = getLocalPos(ev);
      this.mirrorX = p.x;
      this.mirrorY = p.y;
      if (this.onMirrorStart) this.onMirrorStart();
      this._checkZones();
    });

    this.canvas.addEventListener('pointermove', (ev) => {
      if (!this.dragging || this.fogged || (this.pointerId !== null && ev.pointerId !== this.pointerId)) return;
      const p = getLocalPos(ev);
      this.mirrorX = p.x;
      this.mirrorY = p.y;
      this._checkZones();
    });

    const stopDrag = (ev) => {
      if (this.pointerId !== null && ev.pointerId !== undefined && ev.pointerId !== this.pointerId) return;
      this.dragging = false;
      this.pointerId = null;
    };
    this.canvas.addEventListener('pointerup', stopDrag);
    this.canvas.addEventListener('pointercancel', stopDrag);
  }

  _getMirrorZones() {
    const L = this.layout;
    const mx = this.mirrorX;
    const my = this.mirrorY;
    const mr = this.mirrorRadius;
    const hit = (cx, cy, cr) => Math.hypot(mx - cx, my - cy) <= mr + cr * 0.65;
    return {
      inFace: hit(L.faceZone.x, L.faceZone.y, L.faceZone.r),
      inChest: hit(L.chestZone.x, L.chestZone.y, L.chestZone.r),
      inSeal: hit(L.sealX, L.sealY, L.sealR + 12),
    };
  }

  _checkZones() {
    if (!this.soul || !this.mirrorActive || this.fogged) return;
    const { inFace, inChest, inSeal } = this._getMirrorZones();

    if (inFace && this.onScanZone) this.onScanZone('face');
    if (inChest && this.onScanZone) this.onScanZone('chest');
    if (inSeal && this.onScanZone) this.onScanZone('seal');

    const demonRevealed = this.soul.kind === 'demon' && (!this.soul.lurkerDemon || !!this.soul.scan.lurkerRevealed);
    const anomalyHit =
      (inFace && demonRevealed ? 'demon' : null) ||
      (inChest && this.soul.kind === 'living' ? 'living' : null) ||
      (inSeal && this.soul.truth.sealForged ? 'forged' : null);

    if (inChest && this.soul.fakePulse && this.onFakePulseGlitch) {
      this.onFakePulseGlitch();
    }

    if (anomalyHit) {
      const bellAllowed = this.truthBellLv >= 2 || (this.truthBellLv === 1 && (anomalyHit === 'demon' || anomalyHit === 'forged'));
      const key = `${this.soul.uid}_${anomalyHit}`;
      if (this._lastBellKey !== key && (bellAllowed || this.truthBellLv === 0)) {
        this._lastBellKey = key;
        this.sonarRings.push({
          x: this.mirrorX,
          y: this.mirrorY,
          r: this.mirrorRadius + 2,
          maxR: this.mirrorRadius + 52,
          col: anomalyHit === 'living' ? PALETTE.jade : PALETTE.sealRed,
          t: 0,
          dur: 0.56,
        });
        if (this.onAnomalyBell) this.onAnomalyBell(anomalyHit, bellAllowed);
      }
    }
  }

  _spawnInkSplatter(x, y, col) {
    const count = 18 + this.divineInkLv * 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 85 + Math.random() * 195;
      this.particles.push({
        x: x + Math.cos(ang) * 42,
        y: y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: 2.0 + Math.random() * 4.2,
        col: i % 4 === 0 ? PALETTE.hanjiLight : col,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.28,
      });
    }
  }

  updateAndRender(realDt) {
    const dt = Math.min(0.05, Math.max(0.001, realDt));
    this.time += dt;

    if (this.hintPulseT > 0) this.hintPulseT = Math.max(0, this.hintPulseT - dt);
    if (this.interrogateTwitchT > 0) this.interrogateTwitchT = Math.max(0, this.interrogateTwitchT - dt);

    // Spirit / Fogging simulation (disabled during Day 1 Soul #1 tutorial so beginners aren't rushed!)
    if (this.soul && !this.stampAnim && !this.wrongCutin) {
      if (this.dragging && this.mirrorActive && !this.fogged && !this.soul.isTutorial) {
        this.spirit = Math.max(0, this.spirit - this.drainPerSec * dt);
        if (this.spirit <= 0) {
          this.fogged = true;
          this.dragging = false;
          this.mirrorActive = false;
          this._parkMirror();
          if (this.onMirrorFogged) this.onMirrorFogged();
        }
      } else if (!this.dragging) {
        this.spirit = Math.min(this.maxSpirit, this.spirit + this.regenPerSec * dt);
        if (this.fogged && this.spirit >= this.maxSpirit * 0.28) {
          this.fogged = false;
        }
      }

      // v0.7 Lurker demon sustained focus & fakePulse glitch sound cue
      if (this.mirrorActive && !this.fogged) {
        const { inFace, inChest } = this._getMirrorZones();
        if (inFace && this.soul.lurkerDemon && !this.soul.scan.lurkerRevealed && this.onLurkerFocus) {
          this.onLurkerFocus(dt);
          if (this.soul.scan.lurkerRevealed) {
            this.sonarRings.push({
              x: this.mirrorX,
              y: this.mirrorY,
              r: this.mirrorRadius + 2,
              maxR: this.mirrorRadius + 52,
              col: PALETTE.sealRed,
              t: 0,
              dur: 0.62,
            });
            if (this.onLurkerReveal) this.onLurkerReveal();
          }
        }
        if (inChest && this.soul.fakePulse && (this.time % 0.8) > 0.50 && this.onFakePulseGlitch) {
          this.onFakePulseGlitch();
        }
      }
    }

    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 2.35 * dt);
      this.shakeT += dt * 36;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      this._renderFrame();
      return;
    }

    this.entryT = Math.min(1, this.entryT + dt * 3.6);

    if (this.stampAnim) {
      this.stampAnim.t += dt;
      if (!this.stampAnim.hitDone && this.stampAnim.t >= 0.11) {
        this.stampAnim.hitDone = true;
        this.hitstop = 0.065;
        this.addTrauma(this.stampAnim.isCorrect ? 0.58 : 0.86);
        this._spawnInkSplatter(this.stampAnim.x, this.stampAnim.y, this.stampAnim.col);
      }
    }

    if (this.wrongCutin) {
      this.wrongCutin.t += dt;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 450 * dt;
      p.vx *= 0.94;
    }

    for (let i = this.sonarRings.length - 1; i >= 0; i--) {
      const sr = this.sonarRings[i];
      sr.t += dt;
      if (sr.t >= sr.dur) this.sonarRings.splice(i, 1);
    }

    for (let i = this.floatingNotes.length - 1; i >= 0; i--) {
      const fn = this.floatingNotes[i];
      fn.t += dt;
      if (fn.t >= fn.dur) this.floatingNotes.splice(i, 1);
    }

    this._renderFrame();
  }

  _renderFrame() {
    const ctx = this.ctx;
    const L = this.layout;
    const { W } = L;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.trauma > 0 && !this.reduceShake) {
      const s = this.trauma * this.trauma;
      ctx.translate(
        Math.sin(this.shakeT * 1.7) * 8 * s,
        Math.sin(this.shakeT * 2.3) * 6 * s,
      );
      ctx.rotate(Math.sin(this.shakeT * 1.1) * 0.013 * s);
    }

    // 1. Base surface scene
    this._drawBoothLayers(ctx, L, false);
    this._drawDeskAndPass(ctx, L, false);

    // 2. Real-time Circular Upgyeongdae Mirror Clipping Layer
    if (this.soul && this.mirrorActive && !this.wrongCutin) {
      this._drawUpgyeongdaeMirror(ctx, L);
    } else if (this.soul && !this.stampAnim && !this.wrongCutin) {
      this._drawParkedMirrorHint(ctx, L);
    }

    // 3. Day 1 Soul #1 2-Step Interactive Tutorial Guide
    if (this.soul?.isTutorial && !this.stampAnim && !this.wrongCutin) {
      this._drawTutorialGuide(ctx, L);
    }

    // 4. Truth-bell sonar rings
    for (const sr of this.sonarRings) {
      const u = sr.t / sr.dur;
      ctx.save();
      ctx.strokeStyle = sr.col;
      ctx.globalAlpha = 1 - u;
      ctx.lineWidth = 3.5 * (1 - u) + 1;
      ctx.beginPath();
      ctx.arc(sr.x, sr.y, sr.r + (sr.maxR - sr.r) * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Ink splatter particles
    for (const p of this.particles) {
      const u = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - u;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 - u * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Stamp seal slam
    if (this.stampAnim) {
      this._drawStampSlam(ctx, this.stampAnim);
    }

    // 7. Dramatic 1-second wrong-verdict cut-in (replaces bland error toast!)
    if (this.wrongCutin) {
      this._drawWrongCutin(ctx, L, this.wrongCutin);
    }

    // 8. Floating confirmation note
    for (const fn of this.floatingNotes) {
      const u = fn.t / fn.dur;
      const y = fn.y - u * 24;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.55) / 0.45);
      ctx.font = `900 18px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = PALETTE.hanjiLight;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(fn.text, W / 2, y);
      ctx.fillStyle = fn.col;
      ctx.fillText(fn.text, W / 2, y);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawBoothSlice(ctx, L, yStartRatio, yEndRatio) {
    const bg = this.assets.boothBg;
    if (!bg) {
      const grad = ctx.createLinearGradient(0, 0, 0, L.boothBottom);
      grad.addColorStop(0, PALETTE.mist);
      grad.addColorStop(1, PALETTE.desk);
      ctx.fillStyle = grad;
      const dy = L.boothBottom * yStartRatio;
      const dh = L.boothBottom * (yEndRatio - yStartRatio);
      ctx.fillRect(0, dy, L.W, dh);
      return;
    }
    const crop = computeCoverCrop(bg.naturalWidth, bg.naturalHeight, L.W, L.boothBottom);
    const sy = crop.sy + crop.sh * yStartRatio;
    const sh = crop.sh * (yEndRatio - yStartRatio);
    const dy = L.boothBottom * yStartRatio;
    const dh = L.boothBottom * (yEndRatio - yStartRatio);
    ctx.drawImage(bg, crop.sx, sy, crop.sw, sh, 0, dy, L.W, dh);
  }

  _drawBoothLayers(ctx, L, truthMode) {
    const { W, boothBottom, sillY } = L;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, boothBottom);
    ctx.clip();

    this._drawBoothSlice(ctx, L, 0, 0.795);

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.1);
    const lGlowAlpha = 0.14 + pulse * 0.08;
    const isAct2 = this.mode === 'act2';
    for (const lx of [W * 0.14, W * 0.86]) {
      const g = ctx.createRadialGradient(lx, boothBottom * 0.31, 4, lx, boothBottom * 0.31, 46);
      if (isAct2) {
        g.addColorStop(0, `rgba(220, 118, 92, ${lGlowAlpha + 0.05})`);
        g.addColorStop(1, 'rgba(184, 50, 42, 0)');
      } else {
        g.addColorStop(0, `rgba(170, 224, 212, ${lGlowAlpha})`);
        g.addColorStop(1, 'rgba(42, 111, 104, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, boothBottom * 0.31, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const m of this._motes) {
      const my = (((m.y - this.time * m.spd) % 0.72) + 0.72) % 0.72 * boothBottom + 10;
      const mx = m.x * W + Math.sin(this.time * 1.2 + m.ph) * 6;
      ctx.save();
      ctx.globalAlpha = 0.18 + 0.14 * Math.sin(this.time * 2.4 + m.ph);
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Boss eerie ambient aura pulse behind window
    if (!truthMode && this.soul?.isBoss) {
      const bp = 0.5 + 0.5 * Math.sin(this.time * 3.1);
      const bg = ctx.createRadialGradient(W / 2, boothBottom * 0.45, 20, W / 2, boothBottom * 0.45, W * 0.62);
      bg.addColorStop(0, `rgba(184, 50, 42, ${0.14 + bp * 0.12})`);
      bg.addColorStop(1, 'rgba(28, 26, 24, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, boothBottom);
    }

    if (this.soul) {
      this._drawSoulPortrait(ctx, L, truthMode);
    }

    this._drawBoothSlice(ctx, L, 0.795, 1.0);

    ctx.fillStyle = PALETTE.ink;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(0, sillY, W, 2);
    ctx.globalAlpha = 1;

    // Hanging placard (Boss / Act 2 / Daily accents)
    const isBoss = !!this.soul?.isBoss;
    const isTrueBoss = this.soul?.id === 'sp_blood_tyrant_true';
    const placardTxt = isTrueBoss
      ? '최종 심판 · 흑천마 진체'
      : (isBoss
        ? '최종 심판 · 흑천마'
        : (this.mode === 'act2'
          ? '특별 창구 · 2막'
          : (this.mode === 'daily' ? '오늘의 창구' : '제 49 창구')));
    const pw = isTrueBoss ? 156 : (isBoss ? 128 : (this.mode === 'act2' ? 108 : (this.mode === 'daily' ? 96 : 88)));
    const ph = L.compact ? 17 : 20;
    const px = Math.round((W - pw) / 2);
    const py = 5;
    roundRectPath(ctx, px, py, pw, ph, 4);
    ctx.fillStyle = isBoss ? PALETTE.sealRed : (this.mode === 'act2' ? PALETTE.ink : (this.mode === 'daily' ? PALETTE.jade : PALETTE.desk));
    ctx.fill();
    ctx.strokeStyle = isBoss ? PALETTE.ink : (this.mode === 'act2' ? PALETTE.sealRed : PALETTE.woodBorder);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = `900 ${L.compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.hanjiLight;
    ctx.fillText(placardTxt, W / 2, py + ph / 2 + 0.5);

    // Urgent Rush Timer chip (top-right inside booth)
    if (!truthMode && this.soul?.rushTimerSec > 0 && !this.wrongCutin) {
      const urg = this.rushRemaining <= 5.0;
      const pulseR = urg ? (0.5 + 0.5 * Math.sin(this.time * 12)) : 0;
      const label = `긴급 ${this.rushRemaining.toFixed(1)}s`;
      ctx.font = `900 ${L.compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      const tw = ctx.measureText(label).width + 14;
      const tx = W - tw - 10;
      const ty = L.compact ? 6 : 7;
      roundRectPath(ctx, tx, ty, tw, 19, 3);
      ctx.fillStyle = urg ? PALETTE.sealRed : PALETTE.hanjiLight;
      ctx.fill();
      ctx.strokeStyle = urg ? PALETTE.hanjiLight : PALETTE.sealRed;
      ctx.lineWidth = 1.8 + pulseR * 0.8;
      ctx.stroke();
      ctx.fillStyle = urg ? PALETTE.hanjiLight : PALETTE.sealRed;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx + tw / 2, ty + 10);
    }

    // Surface quote or latest interrogation stage reply note
    if (!truthMode && this.soul && !this.wrongCutin) {
      const cntI = this.soul.interrogateCount || 0;
      const isReply = cntI > 0;
      const displayTxt = isReply
        ? (cntI >= 3 && this.soul.interrogate3
          ? this.soul.interrogate3.reply
          : (cntI >= 2 && this.soul.interrogate2 ? this.soul.interrogate2.reply : this.soul.interrogate.reply))
        : this.soul.surface.speech;
      if (displayTxt) {
        this._drawSpeechNote(ctx, L, displayTxt, isReply);
      }
    }

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, boothBottom - 2, W, 2);
    ctx.restore();
  }

  _drawSoulPortrait(ctx, L, truthMode) {
    const s = this.soul;
    const easeOut = 1 - Math.pow(1 - this.entryT, 3);
    const slideX = (1 - easeOut) * 42;
    const twitchX = (!this.reduceShake && this.interrogateTwitchT > 0 && this.interrogateGuilty)
      ? Math.sin(this.time * 52) * 4 * (this.interrogateTwitchT / 0.5)
      : 0;
    const bob = Math.sin(this.time * 2.2) * 1.4;
    const dx = Math.round(L.charX + slideX + twitchX);
    const dy = Math.round(L.charY + bob);
    const size = L.charSize;

    // Interrogation guilty red-ink tension halo (subtle, non-spoiling beyond reaction!)
    if (!truthMode && this.interrogateTwitchT > 0 && this.interrogateGuilty) {
      const alpha = (this.interrogateTwitchT / 0.5) * 0.34;
      const g = ctx.createRadialGradient(L.faceZone.x, L.faceZone.y, 12, L.faceZone.x, L.faceZone.y, size * 0.45);
      g.addColorStop(0, `rgba(184, 50, 42, ${alpha})`);
      g.addColorStop(1, 'rgba(184, 50, 42, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, L.W, L.boothBottom);
    }

    const isLurker = !!s.lurkerDemon;
    const lurkerHold = s.scan?.faceHoldSec || 0;
    const lurkerRevealed = !!s.scan?.lurkerRevealed;
    const lurkerAlpha = !isLurker ? 1 : (lurkerRevealed ? 1 : (lurkerHold < 0.72 ? 0 : Math.min(1, (lurkerHold - 0.72) / 0.18)));
    const isFakePulse = !!s.fakePulse;
    const fakeGlitchOn = isFakePulse && ((this.time % 0.8) > 0.50);

    if (truthMode) {
      if (s.kind === 'demon' && (!isLurker || lurkerAlpha > 0)) {
        const g = ctx.createRadialGradient(
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          10,
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          size * 0.48,
        );
        g.addColorStop(0, `rgba(184, 50, 42, ${(0.46 * lurkerAlpha).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(28, 26, 24, ${(0.34 * lurkerAlpha).toFixed(3)})`);
        g.addColorStop(1, 'rgba(28, 26, 24, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, L.W, L.boothBottom);
      } else if (isLurker && lurkerAlpha === 0) {
        const g = ctx.createRadialGradient(
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          12,
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          size * 0.46,
        );
        g.addColorStop(0, 'rgba(248, 242, 228, 0.36)');
        g.addColorStop(0.55, 'rgba(42, 111, 104, 0.14)');
        g.addColorStop(1, 'rgba(42, 111, 104, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, L.W, L.boothBottom);
      } else if (s.kind === 'forged') {
        const g = ctx.createRadialGradient(
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          10,
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          size * 0.44,
        );
        g.addColorStop(0, 'rgba(28, 26, 24, 0.34)');
        g.addColorStop(0.65, 'rgba(184, 50, 42, 0.16)');
        g.addColorStop(1, 'rgba(28, 26, 24, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, L.W, L.boothBottom);
      } else if (s.kind === 'living') {
        const beat = 0.5 + 0.5 * Math.sin(this.time * 8.4);
        const g = ctx.createRadialGradient(
          L.chestZone.x + slideX,
          L.chestZone.y + bob,
          8,
          L.chestZone.x + slideX,
          L.chestZone.y + bob,
          size * (0.34 + beat * 0.04),
        );
        g.addColorStop(0, 'rgba(42, 111, 104, 0.52)');
        g.addColorStop(1, 'rgba(42, 111, 104, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, L.W, L.boothBottom);
      } else if (s.kind === 'normal') {
        const g = ctx.createRadialGradient(
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          12,
          L.faceZone.x + slideX,
          L.faceZone.y + bob,
          size * 0.46,
        );
        g.addColorStop(0, 'rgba(248, 242, 228, 0.44)');
        g.addColorStop(0.55, 'rgba(42, 111, 104, 0.18)');
        g.addColorStop(1, 'rgba(42, 111, 104, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, L.W, L.boothBottom);
      }
    }

    const entry = this.assets.chars[s.surface.archetype] || this.assets.chars.merchant;
    const baseImg = (truthMode && s.kind === 'demon' && !isLurker && entry?.truth) ? entry.truth : entry?.surface;

    if (baseImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, L.W, L.sillY + 34);
      ctx.clip();
      ctx.drawImage(baseImg, dx, dy, size, size);
      // v0.7 Lurker progressive truth alpha fade over disguised surface
      if (truthMode && isLurker && lurkerAlpha > 0 && entry?.truth) {
        ctx.globalAlpha = lurkerAlpha;
        ctx.drawImage(entry.truth, dx, dy, size, size);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = PALETTE.mist;
      roundRectPath(ctx, dx + size * 0.3, dy + size * 0.25, size * 0.4, size * 0.7, 36);
      ctx.fill();
      ctx.restore();
    }

    // v0.7 Trembling crimson cracks on lurker demon while holding mirror (0.25s..0.90s)
    if (truthMode && isLurker && !lurkerRevealed && lurkerHold >= 0.25) {
      const fx = L.faceZone.x + slideX;
      const fy = L.faceZone.y + bob;
      const prog = Math.min(1, (lurkerHold - 0.25) / 0.65);
      const jitter = this.reduceShake ? 0 : Math.sin(this.time * 48) * 1.6 * prog;
      ctx.save();
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.globalAlpha = 0.45 + prog * 0.50;
      ctx.lineWidth = 1.8 + prog * 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Crack 1 (upper left brow)
      ctx.moveTo(fx - 26 + jitter, fy - 24);
      ctx.lineTo(fx - 12, fy - 10 + jitter * 0.5);
      ctx.lineTo(fx - 18, fy + 2);
      // Crack 2 (right cheek)
      ctx.moveTo(fx + 22 - jitter, fy - 16);
      ctx.lineTo(fx + 10, fy + 2 - jitter * 0.5);
      ctx.lineTo(fx + 19, fy + 18);
      // Crack 3 (forehead center)
      ctx.moveTo(fx + jitter * 0.7, fy - 34);
      ctx.lineTo(fx - 5, fy - 18);
      ctx.lineTo(fx + 4, fy - 5);
      ctx.stroke();
      ctx.restore();
    }

    // v0.7 Fake Pulse ECG deception on demon chest (celadon mimic -> crimson broken spike every 0.8s!)
    if (truthMode && isFakePulse) {
      const cx = L.chestZone.x + slideX;
      const cy = L.chestZone.y + bob - 8;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 8.4);
      const activeCol = fakeGlitchOn ? PALETTE.sealRed : PALETTE.jade;
      const waveCol = fakeGlitchOn ? '#ff6f61' : '#7de0d2';

      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = fakeGlitchOn ? 3.6 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + pulse * (fakeGlitchOn ? 8 : 5), 0, Math.PI * 2);
      ctx.stroke();

      const ew = L.compact ? 88 : 106;
      const eh = L.compact ? 30 : 36;
      roundRectPath(ctx, -ew / 2, -eh / 2, ew, eh, 5);
      ctx.fillStyle = fakeGlitchOn ? 'rgba(66, 16, 14, 0.92)' : 'rgba(28, 26, 24, 0.88)';
      ctx.fill();
      ctx.strokeStyle = fakeGlitchOn ? PALETTE.sealRed : PALETTE.hanjiLight;
      ctx.lineWidth = fakeGlitchOn ? 2.2 : 1.6;
      ctx.stroke();

      ctx.strokeStyle = waveCol;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const half = ew / 2 - 6;
      const span = half * 2;
      const shift = (this.time * 58) % span;
      for (let i = -half; i <= half; i += 2) {
        const px = (((i + shift + half) % span) + span) % span - half;
        let py = 0;
        if (fakeGlitchOn) {
          if (Math.abs(px + 12) < 3) py = -eh * 0.42;
          else if (Math.abs(px + 4) < 3) py = eh * 0.36;
          else if (Math.abs(px - 8) < 4) py = -eh * 0.38;
          else py = (i % 4 === 0 ? 4 : -4);
        } else {
          if (Math.abs(px) < 2.8) py = -eh * 0.34;
          else if (Math.abs(px - 4) < 2.1) py = eh * 0.28;
          else if (Math.abs(px + 4) < 2.1) py = eh * 0.14;
          else if (Math.abs(px - 10) < 2.4) py = -eh * 0.12;
        }
        if (i === -half) ctx.moveTo(i, py);
        else ctx.lineTo(i, py);
      }
      ctx.stroke();

      ctx.font = `900 10px ${FONT_SANS}`;
      const lbl = fakeGlitchOn ? '위조 심박! (악귀)' : '심박 감지…?';
      const lw = ctx.measureText(lbl).width + 14;
      roundRectPath(ctx, -lw / 2, eh / 2 + 4, lw, 17, 4);
      ctx.fillStyle = fakeGlitchOn ? PALETTE.sealRed : PALETTE.brass;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, eh / 2 + 13);
      ctx.restore();
    }

    if (truthMode && s.kind === 'forged') {
      // Visual clues on forged culprits inside mirror: ink-smudge wisps, temple cold sweat, collar red stain
      const fx = L.faceZone.x + slideX;
      const fy = L.faceZone.y + bob;
      const wobble = Math.sin(this.time * 5.2) * 1.8;
      ctx.save();
      // Faint dark ink smudge arc over brow
      ctx.strokeStyle = 'rgba(28, 26, 24, 0.52)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(fx - size * 0.11, fy - size * 0.11 + wobble * 0.5, size * 0.055, 0.2, 2.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(184, 50, 42, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx + size * 0.12, fy + size * 0.13 - wobble * 0.4, size * 0.06, 0.4, 2.7);
      ctx.stroke();

      // Two pale-jade cold sweat drops near temple
      const drawDrop = (dxp, dyp, r) => {
        ctx.beginPath();
        ctx.moveTo(dxp, dyp - r * 1.6);
        ctx.quadraticCurveTo(dxp + r * 1.2, dyp, dxp, dyp + r * 0.9);
        ctx.quadraticCurveTo(dxp - r * 1.2, dyp, dxp, dyp - r * 1.6);
        ctx.closePath();
        ctx.fillStyle = 'rgba(170, 224, 212, 0.92)';
        ctx.fill();
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      };
      drawDrop(fx + size * 0.13, fy - size * 0.04 + wobble, 4.2);
      drawDrop(fx + size * 0.165, fy + size * 0.025 + wobble * 1.2, 3.0);

      // Subtle red ink smear near collar prompting player to check seal below!
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = PALETTE.sealRed;
      ctx.beginPath();
      ctx.ellipse(fx - size * 0.09, fy + size * 0.20, 12, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (truthMode && s.kind === 'normal') {
      // Pure jade-white tranquil motes confirming mirror passes clean
      const fx = L.faceZone.x + slideX;
      const fy = L.faceZone.y + bob;
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const ang = this.time * 1.1 + i * (Math.PI * 0.5);
        const rx = fx + Math.cos(ang) * (size * 0.24);
        const ry = fy + Math.sin(ang * 1.3) * (size * 0.16) - 6;
        const a = 0.45 + 0.35 * Math.sin(this.time * 3.0 + i * 1.7);
        ctx.globalAlpha = a;
        ctx.fillStyle = PALETTE.hanjiLight;
        ctx.beginPath();
        ctx.arc(rx, ry, 2.8 + (i % 2) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (truthMode && s.kind === 'living') {
      const fx = L.faceZone.x + slideX;
      const fy = L.faceZone.y + bob + size * 0.16;
      const rp = (this.time * 1.2) % 1;
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 224, 210, 0.72)';
      ctx.globalAlpha = 1 - rp;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(fx, fy, 12 + rp * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const cx = L.chestZone.x + slideX;
      const cy = L.chestZone.y + bob;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 8.4);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = PALETTE.jade;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      const ew = L.compact ? 84 : 102;
      const eh = L.compact ? 28 : 34;
      roundRectPath(ctx, -ew / 2, -eh / 2, ew, eh, 5);
      ctx.fillStyle = 'rgba(28, 26, 24, 0.88)';
      ctx.fill();
      ctx.strokeStyle = PALETTE.hanjiLight;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.strokeStyle = '#7de0d2';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const half = ew / 2 - 6;
      const span = half * 2;
      const shift = (this.time * 58) % span;
      for (let i = -half; i <= half; i += 2) {
        const px = (((i + shift + half) % span) + span) % span - half;
        let py = 0;
        if (Math.abs(px) < 2.8) py = -eh * 0.34;
        else if (Math.abs(px - 4) < 2.1) py = eh * 0.28;
        else if (Math.abs(px + 4) < 2.1) py = eh * 0.14;
        else if (Math.abs(px - 10) < 2.4) py = -eh * 0.12;
        if (i === -half) ctx.moveTo(i, py);
        else ctx.lineTo(i, py);
      }
      ctx.stroke();

      ctx.font = `800 10px ${FONT_SANS}`;
      const lbl = `생존 · 수명 +${s.truth.remainYears}년`;
      const lw = ctx.measureText(lbl).width + 12;
      roundRectPath(ctx, -lw / 2, eh / 2 + 4, lw, 16, 4);
      ctx.fillStyle = PALETTE.jade;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, eh / 2 + 12.5);
      ctx.restore();
    }
  }

  _drawSpeechNote(ctx, L, text, isReply = false) {
    const { W, sillY, boothBottom, compact } = L;
    ctx.save();
    if (compact) {
      const bw = W - 20;
      const bx = 10;
      const bh = Math.max(22, boothBottom - sillY - 7);
      const by = sillY + Math.round((boothBottom - sillY - bh) / 2);
      roundRectPath(ctx, bx, by, bw, bh, 4);
      ctx.fillStyle = isReply ? PALETTE.hanji : 'rgba(248, 242, 228, 0.95)';
      ctx.fill();
      ctx.strokeStyle = isReply ? PALETTE.sealRed : PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = `700 10px ${FONT_SANS}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const prefix = isReply ? '[심문] ' : '';
      let quote = `${prefix}"${text}"`;
      if (ctx.measureText(quote).width > bw - 12) {
        while (quote.length > 8 && ctx.measureText(`${quote}…"`).width > bw - 12) {
          quote = quote.slice(0, -1);
        }
        quote = `${quote}…"`;
      }
      ctx.fillText(quote, W / 2, by + bh / 2 + 0.5);
      ctx.restore();
      return;
    }

    const bw = Math.min(W - 20, 340);
    const bx = Math.round((W - bw) / 2);
    ctx.font = `700 11px ${FONT_SANS}`;
    const fullText = isReply ? `"${text}"` : `"${text}"`;
    const lines = wrapText(ctx, fullText, bw - (isReply ? 66 : 22), 2);
    const bh = lines.length * 14 + 12;
    const by = Math.max(sillY + 2, boothBottom - bh - 5);

    ctx.fillStyle = 'rgba(28, 26, 24, 0.28)';
    roundRectPath(ctx, bx + 2, by + 3, bw, bh, 4);
    ctx.fill();

    roundRectPath(ctx, bx, by, bw, bh, 4);
    ctx.fillStyle = isReply ? PALETTE.hanji : PALETTE.hanjiLight;
    ctx.fill();
    ctx.strokeStyle = isReply ? PALETTE.sealRed : PALETTE.ink;
    ctx.lineWidth = isReply ? 2 : 1.7;
    ctx.stroke();

    ctx.fillStyle = isReply ? PALETTE.sealRed : PALETTE.woodBorder;
    ctx.fillRect(bx + 1, by + 5, 3, bh - 10);

    let textX = bx + 11;
    if (isReply) {
      roundRectPath(ctx, bx + 8, by + bh / 2 - 8, 42, 16, 2);
      ctx.fillStyle = PALETTE.sealRed;
      ctx.fill();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.font = `900 9px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('심문 답변', bx + 29, by + bh / 2 + 0.5);
      textX = bx + 55;
    }

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.ink;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, textX, by + 13 + idx * 14);
    });
    ctx.restore();
  }

  _drawDeskAndPass(ctx, L, truthMode) {
    const { W, H, boothBottom, cardX, cardY, cardW, cardH, sealX, sealY, sealR, compact } = L;
    const deskH = H - boothBottom;

    const desk = this.assets.hanjiDesk;
    if (desk) {
      const crop = computeCoverCrop(desk.naturalWidth, desk.naturalHeight, W, deskH);
      ctx.drawImage(desk, crop.sx, crop.sy, crop.sw, crop.sh, 0, boothBottom, W, deskH);
    } else {
      ctx.fillStyle = PALETTE.desk;
      ctx.fillRect(0, boothBottom, W, deskH);
    }

    if (!this.soul) return;
    const s = this.soul;

    ctx.save();
    ctx.fillStyle = 'rgba(28, 26, 24, 0.42)';
    roundRectPath(ctx, cardX + 3, cardY + 5, cardW, cardH, 5);
    ctx.fill();

    const paperGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    paperGrad.addColorStop(0, truthMode ? PALETTE.hanjiShade : PALETTE.hanjiLight);
    paperGrad.addColorStop(0.35, truthMode ? '#d9c6a2' : PALETTE.hanji);
    paperGrad.addColorStop(1, truthMode ? '#cfba94' : PALETTE.hanjiShade);
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 4);
    ctx.fillStyle = paperGrad;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 4);
    ctx.clip();
    ctx.strokeStyle = PALETTE.woodBorder;
    ctx.lineWidth = 1;
    for (const f of this._fibers) {
      ctx.globalAlpha = f.alpha;
      const fx = cardX + f.fx * cardW;
      const fy = cardY + f.fy * cardH;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(f.ang) * f.len, fy + Math.sin(f.ang) * f.len);
      ctx.stroke();
    }
    ctx.restore();

    roundRectPath(ctx, cardX, cardY, cardW, cardH, 4);
    ctx.strokeStyle = truthMode && (s.kind === 'demon' || s.truth.sealForged) ? PALETTE.sealRed : PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    roundRectPath(ctx, cardX + 6, cardY + 6, cardW - 12, cardH - 12, 2);
    ctx.strokeStyle = PALETTE.woodBorder;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const hdrH = compact ? 20 : 26;
    const hdrBottom = cardY + 6 + hdrH;
    ctx.fillStyle = 'rgba(110, 90, 68, 0.10)';
    ctx.fillRect(cardX + 7, cardY + 7, cardW - 14, hdrH - 1);

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cardX + 10, hdrBottom);
    ctx.lineTo(cardX + cardW - 10, hdrBottom);
    ctx.stroke();
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(cardX + 10, hdrBottom + 2.5);
    ctx.lineTo(cardX + cardW - 10, hdrBottom + 2.5);
    ctx.stroke();

    ctx.font = `900 ${compact ? 11 : 13}px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('저승 통행증', cardX + 14, cardY + 6 + hdrH / 2 + 0.5);

    const daysLeft = Math.max(0, TOTAL_DAYS - this.dayNum + 1);
    ctx.textAlign = 'right';
    ctx.font = `800 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = PALETTE.sealRed;
    const hdrRight = s.rushTimerSec > 0
      ? '제49창구 · 긴급 민원'
      : (this.mode === 'daily'
        ? '오늘의 창구 · 7명'
        : (this.mode === 'act2'
          ? (daysLeft > 0 ? `2막 특별 · D-${daysLeft}` : `2막 야근 ${this.dayNum}일`)
          : (daysLeft > 0 ? `제49창구 · D-${daysLeft}` : `제49창구 · 야근 ${this.dayNum}일`)));
    ctx.fillText(hdrRight, cardX + cardW - 14, cardY + 6 + hdrH / 2 + 0.5);

    const tx = cardX + 14;
    const textMaxW = cardW - sealR * 2 - (compact ? 42 : 48);
    const bodyTop = hdrBottom + (compact ? 9 : 16);
    const rowGap = compact ? 23 : 33;

    const drawFieldRule = (ry) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 90, 68, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(tx, ry);
      ctx.lineTo(tx + textMaxW + 6, ry);
      ctx.stroke();
      ctx.restore();
    };

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.woodBorder;
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.fillText('성명', tx, bodyTop + 2);
    ctx.fillStyle = PALETTE.ink;
    const nameTxt = `${s.surface.name} (${s.surface.age}세)`;
    const nameMaxW = cardW - 60;
    let nameFs = compact ? 14.5 : 18.5;
    while (nameFs > 11.5) {
      ctx.font = `900 ${nameFs}px ${FONT_SERIF}`;
      if (ctx.measureText(nameTxt).width <= nameMaxW) break;
      nameFs -= 0.5;
    }
    ctx.fillText(nameTxt, tx + 34, bodyTop - 2);
    drawFieldRule(bodyTop + (compact ? 18 : 24));

    const yDate = bodyTop + rowGap;
    ctx.fillStyle = PALETTE.woodBorder;
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.fillText('사망', tx, yDate + 2);
    ctx.font = `800 ${compact ? 12.5 : 14.5}px ${FONT_SANS}`;

    if (truthMode && s.kind === 'living') {
      ctx.fillStyle = PALETTE.jade;
      ctx.fillText('생존 중! (명부 오발송)', tx + 34, yDate);
    } else if (truthMode && s.truth.sealForged) {
      ctx.fillStyle = PALETTE.woodBorder;
      ctx.fillText(s.surface.deathDate, tx + 34, yDate);
      const dw = ctx.measureText(s.surface.deathDate).width;
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tx + 32, yDate + 7);
      ctx.lineTo(tx + 36 + dw, yDate + 7);
      ctx.stroke();
      ctx.fillStyle = PALETTE.sealRed;
      ctx.font = `900 ${compact ? 9 : 11}px ${FONT_SANS}`;
      ctx.fillText(`변조! ${s.truth.trueDate}`, tx + 34, yDate + (compact ? 13 : 16));
    } else {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(s.surface.deathDate, tx + 34, yDate);
    }
    drawFieldRule(yDate + (truthMode && s.truth.sealForged ? (compact ? 24 : 31) : (compact ? 17 : 23)));

    const yCause = yDate + rowGap + (truthMode && s.truth.sealForged ? (compact ? 7 : 10) : 0);
    const showCrime = truthMode && !!s.truth.hiddenCrime;
    ctx.fillStyle = showCrime ? PALETTE.sealRed : PALETTE.woodBorder;
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.fillText(showCrime ? '죄목' : '사인', tx, yCause + 2);
    ctx.fillStyle = showCrime ? PALETTE.sealRed : PALETTE.ink;
    ctx.font = `800 ${compact ? 11 : 13}px ${FONT_SANS}`;
    const bodyTxt = showCrime ? s.truth.hiddenCrime : s.surface.cause;
    const cLines = wrapText(ctx, bodyTxt, textMaxW - 32, 2);
    cLines.forEach((ln, idx) => {
      ctx.fillText(ln, tx + 34, yCause + idx * (compact ? 13 : 16));
    });

    // Bottom miniature scan-evidence ledger strip
    const dotY = cardY + cardH - (compact ? 14 : 18);
    const verified = isSoulScanVerified(s);
    const zones = [
      { key: 'face', label: '얼굴' },
      { key: 'chest', label: '가슴' },
      { key: 'seal', label: '관인' },
    ];
    let zx = cardX + 14;
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${compact ? 9 : 10}px ${FONT_SANS}`;
    for (const z of zones) {
      const done = !!s.scan[z.key];
      const isLurkerPending = z.key === 'face' && !!s.lurkerDemon && !s.scan.lurkerRevealed;
      const isAnom = (z.key === 'face' && s.kind === 'demon' && !isLurkerPending)
        || (z.key === 'chest' && (s.kind === 'living' || !!s.fakePulse))
        || (z.key === 'seal' && s.truth.sealForged);
      const fillCol = done ? (isLurkerPending ? PALETTE.brass : (isAnom ? PALETTE.sealRed : PALETTE.jade)) : 'transparent';
      ctx.beginPath();
      ctx.arc(zx + 4, dotY, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.strokeStyle = done ? fillCol : PALETTE.woodBorder;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = done ? fillCol : PALETTE.woodBorder;
      ctx.textAlign = 'left';
      ctx.fillText(isLurkerPending && done ? '얼굴…' : z.label, zx + 10, dotY + 0.5);
      zx += compact ? 40 : 46;
    }

    if (verified) {
      const tag = '감식 ×1.25';
      ctx.font = `900 ${compact ? 9 : 10}px ${FONT_SANS}`;
      const tw = ctx.measureText(tag).width + 12;
      const bx = cardX + cardW - tw - 12;
      roundRectPath(ctx, bx, dotY - 9, tw, 18, 3);
      ctx.fillStyle = PALETTE.jade;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.textAlign = 'center';
      ctx.fillText(tag, bx + tw / 2, dotY + 0.5);
    } else if (!compact) {
      const scannedCount = [s.scan.face, s.scan.chest, s.scan.seal].filter(Boolean).length;
      ctx.textAlign = 'right';
      ctx.font = `700 9.5px ${FONT_SANS}`;
      ctx.fillStyle = scannedCount === 1 ? PALETTE.jade : PALETTE.woodBorder;
      const hintTxt = s.lurkerDemon && s.scan.face && !s.scan.lurkerRevealed
        ? '얼굴에 0.9초 집중 응시!'
        : (scannedCount === 1
          ? '1곳 더 확인 시 감식 ×1.25'
          : (this.mode === 'daily'
            ? '오늘의 고정 시드 · 거울로 확인'
            : `목표 ${(this.bailTarget || BAIL_TARGET).toLocaleString()}냥 · 거울로 확인`));
      ctx.fillText(hintTxt, cardX + cardW - 14, dotY + 0.5);
    }

    // Official crimson Yama Seal
    ctx.save();
    ctx.translate(sealX, sealY);
    ctx.rotate(-0.12);
    const isForgedTruth = truthMode && s.truth.sealForged;
    ctx.strokeStyle = isForgedTruth ? '#751c16' : PALETTE.sealRed;
    ctx.fillStyle = isForgedTruth ? 'rgba(184, 50, 42, 0.14)' : 'rgba(184, 50, 42, 0.10)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, sealR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, sealR - 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isForgedTruth ? '#751c16' : PALETTE.sealRed;
    ctx.font = `900 ${Math.round(sealR * 0.42)}px ${FONT_SERIF}`;
    ctx.fillText('염라', 0, -sealR * 0.21);
    ctx.fillText('관인', 0, sealR * 0.24);

    if (isForgedTruth) {
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-sealR * 0.85, -sealR * 0.6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(10, -14);
      ctx.lineTo(sealR * 0.85, sealR * 0.72);
      ctx.moveTo(sealR * 0.74, -sealR * 0.74);
      ctx.lineTo(-sealR * 0.74, sealR * 0.74);
      ctx.stroke();

      ctx.rotate(0.12);
      ctx.fillStyle = PALETTE.sealRed;
      roundRectPath(ctx, -34, sealR - 5, 68, 18, 3);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.font = `900 10px ${FONT_SANS}`;
      ctx.fillText('위조 균열!', 0, sealR + 4.5);
    } else if (truthMode && s.kind === 'normal') {
      ctx.rotate(0.12);
      ctx.fillStyle = PALETTE.jade;
      roundRectPath(ctx, -30, sealR - 5, 60, 18, 3);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.font = `900 10px ${FONT_SANS}`;
      ctx.fillText('정상 확인', 0, sealR + 4.5);
    }
    ctx.restore();

    ctx.restore();
  }

  _drawUpgyeongdaeMirror(ctx, L) {
    const mx = this.mirrorX;
    const my = this.mirrorY;
    const mr = this.mirrorRadius;
    const sr = this.getSpiritRatio();

    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();

    this._drawBoothLayers(ctx, L, true);
    this._drawDeskAndPass(ctx, L, true);

    const isLurker = !!this.soul.lurkerDemon;
    const lurkerHold = this.soul.scan?.faceHoldSec || 0;
    const lurkerRevealed = !!this.soul.scan?.lurkerRevealed;
    const isFakePulse = !!this.soul.fakePulse;
    const fakeGlitchOn = isFakePulse && ((this.time % 0.8) > 0.50);
    const hiddenDemon = isLurker && !lurkerRevealed && lurkerHold < 0.72;
    const tint = (this.soul.kind === 'demon' && !hiddenDemon && (!isFakePulse || fakeGlitchOn || my <= this.layout.boothBottom * 0.65)) || this.soul.truth.sealForged
      ? 'rgba(184, 50, 42, 0.10)'
      : (this.soul.kind === 'living' || (isFakePulse && !fakeGlitchOn) ? 'rgba(42, 111, 104, 0.12)' : 'rgba(248, 242, 228, 0.08)');
    ctx.fillStyle = tint;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);

    // Subtle mist condensation creeping inward when mirror spirit drops below 45%
    if (sr < 0.45) {
      const fogAlpha = ((0.45 - sr) / 0.45) * 0.65;
      const fg = ctx.createRadialGradient(mx, my, mr * 0.25, mx, my, mr);
      fg.addColorStop(0, `rgba(239, 229, 206, ${fogAlpha * 0.25})`);
      fg.addColorStop(1, `rgba(239, 229, 206, ${fogAlpha})`);
      ctx.fillStyle = fg;
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    ctx.strokeStyle = 'rgba(248, 242, 228, 0.44)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(mx, my, mr - 9, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(mx, my);

    ctx.save();
    ctx.rotate(Math.PI * 0.25);
    roundRectPath(ctx, mr + 2, -9, 34, 18, 5);
    ctx.fillStyle = PALETTE.desk;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(mr + 5, -6, 6, 12);
    ctx.restore();

    ctx.strokeStyle = 'rgba(28, 26, 24, 0.45)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(0, 2, mr + 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, mr + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = sr < 0.25 ? PALETTE.sealRed : PALETTE.brass;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, mr + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.hanjiLight;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, mr - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // v0.7 Lurker focus progress arc around mirror rim
    if (isLurker && !lurkerRevealed && lurkerHold > 0.02) {
      const fp = Math.min(1, lurkerHold / 0.9);
      ctx.strokeStyle = fp >= 0.7 ? PALETTE.sealRed : PALETTE.jade;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, mr + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * fp);
      ctx.stroke();
    }

    let chipTag = null;
    let chipCol = PALETTE.sealRed;
    if (isLurker && !lurkerRevealed && lurkerHold > 0.05) {
      chipTag = '집중 응시 중…';
      chipCol = lurkerHold >= 0.65 ? PALETTE.sealRed : PALETTE.brass;
    } else if (isFakePulse && this.soul.scan.chest && !this.soul.scan.face) {
      chipTag = '위조 심박! (얼굴 확인)';
      chipCol = PALETTE.sealRed;
    } else if (this.soul.scan.anomalyFound) {
      if (this.soul.kind === 'living') {
        chipTag = `심박 감지! +${this.soul.truth.remainYears}년`;
        chipCol = PALETTE.jade;
      } else if (this.soul.id === 'sp_blood_tyrant_true') {
        if (this.soul.scan.face && this.soul.scan.seal) {
          chipTag = '진체 이중 적발!';
        } else if (my > this.layout.boothBottom) {
          chipTag = '위조 관인! (얼굴 집중)';
        } else {
          chipTag = '마왕 진체 발각! (관인도 확인)';
        }
      } else if (this.soul.doubleForged) {
        if (this.soul.scan.face && this.soul.scan.seal) {
          chipTag = '이중 위조 적발!';
        } else if (my > this.layout.boothBottom) {
          chipTag = '위조 관인! (얼굴도 확인)';
        } else {
          chipTag = '위장 악귀! (관인도 확인)';
        }
      } else if (isLurker) {
        chipTag = '잠복 악귀 발각!';
      } else if (isFakePulse) {
        chipTag = '가짜 심박 악귀!';
      } else {
        chipTag = this.soul.kind === 'demon' ? '위장 악귀!' : '위조 관인!';
      }
    }

    if (chipTag) {
      ctx.font = `900 10.5px ${FONT_SANS}`;
      const tw = ctx.measureText(chipTag).width + 16;
      const chipY = my < 150 ? (mr + 12) : (-mr - 28);
      roundRectPath(ctx, -tw / 2, chipY, tw, 20, 4);
      ctx.fillStyle = chipCol;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chipTag, 0, chipY + 10.5);
    }
    ctx.restore();
  }

  _drawParkedMirrorHint(ctx, L) {
    const mx = this.mirrorX;
    const my = this.mirrorY;
    const urgency = this.hintPulseT > 0 ? 1 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * (urgency ? 14 : 4.2));
    const r = (L.compact ? 25 : 29) + pulse * (urgency ? 7 : 3);

    ctx.save();
    ctx.translate(mx, my);

    if (urgency) {
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 3;
      ctx.globalAlpha = Math.min(1, this.hintPulseT);
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = this.fogged ? 'rgba(223, 207, 175, 0.96)' : 'rgba(239, 229, 206, 0.94)';
    ctx.strokeStyle = this.fogged ? PALETTE.sealRed : PALETTE.brass;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 ${L.compact ? 9.5 : 10.5}px ${FONT_SERIF}`;
    ctx.fillText(this.fogged ? '김 서림' : '업경대', 0, -5);
    ctx.fillStyle = this.fogged ? PALETTE.sealRed : (urgency ? PALETTE.sealRed : PALETTE.jade);
    ctx.font = `800 ${L.compact ? 8 : 8.5}px ${FONT_SANS}`;
    ctx.fillText(this.fogged ? '회복 중' : '문지르기', 0, 7);

    if (!this.fogged && !this.soul?.isTutorial) {
      ctx.globalAlpha = 0.5 + 0.45 * pulse;
      ctx.strokeStyle = urgency ? PALETTE.sealRed : PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r + 6, -4);
      ctx.lineTo(r + 22 + pulse * 6, -12);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawTutorialGuide(ctx, L) {
    const faceDone = !!this.soul.scan.face;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 5.6);

    ctx.save();
    if (!faceDone) {
      // Dashed pulsing ring over the demon's face
      ctx.strokeStyle = PALETTE.hanjiLight;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -this.time * 18;
      ctx.beginPath();
      ctx.arc(L.faceZone.x, L.faceZone.y, L.faceZone.r + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Curved arrow from parked mirror to face
      if (!this.mirrorActive) {
        const sx = this.mirrorX + 26;
        const sy = this.mirrorY - 12;
        const ex = L.faceZone.x - L.faceZone.r - 4;
        const ey = L.faceZone.y + 6;
        const cpx = (sx + ex) * 0.5;
        const cpy = sy - 38;
        ctx.strokeStyle = PALETTE.hanjiLight;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, ex, ey);
        ctx.stroke();
        ctx.fillStyle = PALETTE.sealRed;
        ctx.beginPath();
        ctx.arc(ex, ey, 5.5 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.hanjiLight;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Crisp floating step ribbon at top of booth
    const txt = faceDone
      ? '② 악귀 발각! 아래 [지옥행] 도장을 찍으세요!'
      : '① 거울을 얼굴로 끌어 비춰 보세요!';
    ctx.font = `900 ${L.compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    const bw = Math.min(L.W - 20, ctx.measureText(txt).width + 24);
    const bx = Math.round((L.W - bw) / 2);
    const by = L.compact ? 25 : 29;
    roundRectPath(ctx, bx, by, bw, 24, 4);
    ctx.fillStyle = faceDone ? PALETTE.sealRed : PALETTE.hanjiLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = faceDone ? PALETTE.hanjiLight : PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, L.W / 2, by + 12.5);
    ctx.restore();
  }

  _drawWrongCutin(ctx, L, wc) {
    const u = Math.min(1, wc.t / wc.dur);
    const fade = u < 0.78 ? 1 : (1 - (u - 0.78) / 0.22);
    const { W, boothBottom } = L;

    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);

    if (wc.kind === 'timeout') {
      ctx.fillStyle = 'rgba(28, 26, 24, 0.80)';
      ctx.fillRect(0, 0, W, boothBottom);
      ctx.save();
      ctx.translate(W / 2, boothBottom * 0.48);
      ctx.rotate(-0.08);
      roundRectPath(ctx, -112, -28, 224, 56, 5);
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fill();
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.font = `900 20px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.sealRed;
      ctx.fillText('민원 접수 · 시간 초과!', 0, 1);
      ctx.restore();
    } else if (wc.kind === 'demon') {
      // Zoomed demon truth reveal + eerie chuckle line (soft fade, WCAG-safe!)
      ctx.fillStyle = 'rgba(28, 26, 24, 0.86)';
      ctx.fillRect(0, 0, W, boothBottom);

      const entry = this.assets.chars[wc.arch] || this.assets.chars.merchant;
      const img = entry?.truth || entry?.surface;
      const zoom = 1.04 + u * 0.14;
      const sz = Math.round(L.charSize * zoom);
      const cx = Math.round((W - sz) / 2);
      const cy = Math.round((boothBottom - sz) * 0.5) + (this.reduceShake ? 0 : Math.round(Math.sin(u * 22) * 3));
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, boothBottom);
        ctx.clip();
        ctx.drawImage(img, cx, cy, sz, sz);
        ctx.restore();
      }

      const vg = ctx.createRadialGradient(W / 2, boothBottom * 0.45, 30, W / 2, boothBottom * 0.45, W * 0.72);
      vg.addColorStop(0, 'rgba(184, 50, 42, 0.08)');
      vg.addColorStop(1, 'rgba(184, 50, 42, 0.62)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, boothBottom);

      const bw = Math.min(W - 28, 290);
      roundRectPath(ctx, (W - bw) / 2, boothBottom - 44, bw, 32, 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.fill();
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.font = `900 13.5px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fillText('"히히… 감사하오, 차사 나리"', W / 2, boothBottom - 27.5);
    } else if (wc.kind === 'living') {
      // Flatline ECG across the booth window!
      ctx.fillStyle = 'rgba(43, 59, 69, 0.90)';
      ctx.fillRect(0, 0, W, boothBottom);

      const ly = Math.round(boothBottom * 0.46);
      ctx.strokeStyle = 'rgba(125, 224, 210, 0.25)';
      ctx.lineWidth = 1;
      for (let gx = 24; gx < W; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, boothBottom);
        ctx.stroke();
      }
      ctx.strokeStyle = '#7de0d2';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const progressX = Math.min(W, W * (u * 1.45));
      ctx.moveTo(0, ly);
      if (progressX > 36) {
        ctx.lineTo(26, ly);
        ctx.lineTo(36, ly - 32);
        ctx.lineTo(48, ly + 22);
        ctx.lineTo(60, ly - 8);
        ctx.lineTo(72, ly);
      }
      ctx.lineTo(progressX, ly);
      ctx.stroke();

      ctx.font = `900 15px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fillText('심박 정지 — 이승 응급실 초비상', W / 2, ly + 36);
    } else {
      ctx.fillStyle = 'rgba(28, 26, 24, 0.72)';
      ctx.fillRect(0, 0, W, boothBottom);
      ctx.save();
      ctx.translate(W / 2, boothBottom * 0.48);
      ctx.rotate(-0.12);
      roundRectPath(ctx, -104, -28, 208, 56, 5);
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fill();
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.font = `900 22px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.sealRed;
      ctx.fillText('오판 시말서 접수!', 0, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawStampSlam(ctx, st) {
    const p = Math.min(1, st.t / 0.14);
    let sc;
    if (p < 0.78) {
      const k = p / 0.78;
      sc = 1.9 - 0.96 * (k * k);
    } else {
      const k = (p - 0.78) / 0.22;
      sc = 0.94 + 0.06 * Math.sin(k * Math.PI * 0.5);
    }
    const alpha = Math.min(1, p * 2.6);
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(-0.16);
    ctx.scale(sc, sc);
    ctx.globalAlpha = alpha;

    roundRectPath(ctx, -74, -29, 148, 58, 6);
    ctx.fillStyle = 'rgba(239, 229, 206, 0.92)';
    ctx.fill();
    ctx.strokeStyle = st.col;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    roundRectPath(ctx, -66, -21, 132, 42, 3);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = st.col;
    ctx.font = `900 28px ${FONT_SERIF}`;
    ctx.fillText(st.text, 0, 1);
    ctx.restore();
  }
}
