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
import { getLang, t as i18nT, localizeSoul, localizeCutinText } from './i18n.js';

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const FONT_SERIF = '"AppleMyungjo", "Batang", "Noto Serif KR", Georgia, serif';

// v1.1 5 Korean folk-horror transformation variants mapped per archetype
const HORROR_VARIANTS = {
  student: 'hollow',
  grandma: 'hollow',
  merchant: 'slit',
  youth: 'slit',
  shaman: 'multieye',
  gisaeng: 'multieye',
  scholar: 'mask',
  officer: 'mask',
  chef: 'dokkaebi',
  fisher: 'dokkaebi',
  monk: 'dokkaebi',
  noble: 'dokkaebi',
};

// Calibrated normalized (0..1) eye coordinates & sampled upper-cheek skin hex on final 512x512 portraits
const PORTRAIT_EYE_MAP = {
  merchant: { lx: 0.4316, ly: 0.3789, rx: 0.5684, ry: 0.3789, w: 0.0547, h: 0.0234, lidCol: '#ddb490' },
  scholar:  { lx: 0.4473, ly: 0.4238, rx: 0.5527, ry: 0.4238, w: 0.0488, h: 0.0234, lidCol: '#d9b390' },
  grandma:  { lx: 0.4336, ly: 0.3867, rx: 0.5625, ry: 0.3867, w: 0.0508, h: 0.0234, lidCol: '#e6c29f' },
  youth:    { lx: 0.4316, ly: 0.4238, rx: 0.5684, ry: 0.4238, w: 0.0566, h: 0.0273, lidCol: '#ddc8b0' },
  noble:    { lx: 0.4336, ly: 0.4023, rx: 0.5664, ry: 0.4023, w: 0.0547, h: 0.0254, lidCol: '#e2bd9b' },
  officer:  { lx: 0.4414, ly: 0.3789, rx: 0.5566, ry: 0.3789, w: 0.0508, h: 0.0234, lidCol: '#daab87' },
  monk:     { lx: 0.4336, ly: 0.3828, rx: 0.5645, ry: 0.3828, w: 0.0527, h: 0.0234, lidCol: '#dbb090' },
  chef:     { lx: 0.4355, ly: 0.3828, rx: 0.5625, ry: 0.3828, w: 0.0508, h: 0.0234, lidCol: '#c79b78' },
  shaman:   { lx: 0.4336, ly: 0.4219, rx: 0.5664, ry: 0.4219, w: 0.0527, h: 0.0254, lidCol: '#d8b395' },
  fisher:   { lx: 0.4375, ly: 0.3887, rx: 0.5605, ry: 0.3887, w: 0.0488, h: 0.0234, lidCol: '#c48d6c' },
  student:  { lx: 0.4277, ly: 0.3926, rx: 0.5723, ry: 0.3926, w: 0.0586, h: 0.0273, lidCol: '#e9c1a4' },
  gisaeng:  { lx: 0.4238, ly: 0.3887, rx: 0.5762, ry: 0.3887, w: 0.0586, h: 0.0234, lidCol: '#dfb694' },
};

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

function loadImg(src, retries = 1) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (retries > 0) {
        setTimeout(() => loadImg(src, retries - 1).then(resolve), 180);
      } else {
        resolve(null);
      }
    };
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
    onZoneLock = null,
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
    this.onZoneLock = onZoneLock;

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
    this.spiritReserve = Infinity;
    this.spiritReserveMax = Infinity;
    this.spiritLimited = false;
    this.spiritExhausted = false;
    this.drainPerSec = 34;
    this.regenPerSec = 18;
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
    this.interrogateEyeFlashT = 0;
    this.shockFlashT = 0;
    this.sweatPersistent = false;
    this._idPhotoCache = {};
    this.blinkTimer = 1.9;
    this.blinkDur = 0.14;
    this.blinkT = -1;
    this.particles = [];
    this.sonarRings = [];
    this.floatingNotes = [];
    this._lastBellKey = null;
    this._lastZoneKey = null;
    this.phoneOpen = false;
    this.reduceShake = false;

    // Pre-allocated rising ink-bleed wisps for revealed demons inside Upgyeongdae mirror (neutral ink only)
    this._inkWisps = Array.from({ length: 6 }, (_, i) => ({
      ox: (i % 2 === 0 ? -1 : 1) * (0.14 + (i % 3) * 0.065),
      phase: i * 0.17,
      spd: 0.24 + (i % 3) * 0.06,
      r: 3.4 + (i % 2) * 1.8,
    }));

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

    this._rain = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 0.057 + 0.03) % 1,
      y: (i * 0.13) % 1,
      len: 14 + (i % 3) * 7,
      spd: 1.05 + (i % 4) * 0.22,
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

  getSpiritReserveRatio() {
    if (!this.spiritLimited || !Number.isFinite(this.spiritReserveMax) || this.spiritReserveMax <= 0) return 1;
    return Math.max(0, Math.min(1, this.spiritReserve / this.spiritReserveMax));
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

    const sealR = compact ? 19 : 24;
    const photoW = compact ? 42 : 54;
    const photoH = compact ? 46 : 62;
    const photoRect = {
      x: cardX + cardW - photoW - (compact ? 10 : 12),
      y: cardY + 6 + (compact ? 20 : 26) + (compact ? 4 : 6),
      w: photoW,
      h: photoH,
    };
    const sealX = photoRect.x + Math.round(photoRect.w * 0.48);
    const sealY = Math.min(
      cardY + cardH - sealR - (compact ? 18 : 22),
      photoRect.y + photoRect.h + sealR + (compact ? 2 : 6),
    );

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
      photoRect, sealX, sealY, sealR,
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
      const useLimited = !!spiritStats.limited && !soul?.isTutorial && Number.isFinite(spiritStats.reserve);
      this.spiritLimited = useLimited;
      this.spiritReserveMax = useLimited ? spiritStats.reserve : Infinity;
      this.spiritReserve = useLimited ? spiritStats.reserve : Infinity;
    } else {
      this.spiritLimited = false;
      this.spiritReserveMax = Infinity;
      this.spiritReserve = Infinity;
    }
    this.spirit = this.maxSpirit;
    this.fogged = false;
    this.spiritExhausted = false;
    this.rushRemaining = soul?.rushTimerSec || 0;
    this.entryT = 0;
    this.stampAnim = null;
    this.wrongCutin = null;
    this.interrogateTwitchT = 0;
    this.interrogateEyeFlashT = 0;
    this.shockFlashT = 0;
    this.sweatPersistent = false;
    this.blinkTimer = 1.55 + Math.random() * 1.8;
    this.blinkT = -1;
    this._lastBellKey = null;
    this._lastZoneKey = null;
    this.phoneOpen = false;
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

  triggerInterrogateReaction(_isGuilty = false, targetedHit = false) {
    this.interrogateTwitchT = targetedHit ? 0.65 : 0.45;
    if (this.soul?.visualAnomaly?.type === 'shadow_glitch') {
      this.interrogateEyeFlashT = 0.65;
    }
    if (targetedHit) {
      this.shockFlashT = 0.34;
      this.sweatPersistent = true;
      this.hitstop = 0.045;
      this.addTrauma(0.32);
      const L = this.layout;
      this.pushFloatingNote(
        getLang() === 'en' ? 'BUSTED!' : (getLang() === 'ja' ? '矛盾発覚!' : '모순 적발!'),
        getLang() === 'en' ? '+15 · Confession' : (getLang() === 'ja' ? '+15両 · 自白獲得' : '+15냥 · 자백 확보'),
        PALETTE.sealRed,
        -12,
        1.25,
      );
      this._spawnCoinSparks(L.faceZone.x, L.faceZone.y - L.faceZone.r * 0.85, PALETTE.brass, 10);
    } else {
      // Neutral defensive twitch for ANY soul — zero guilt spoiler halo or trauma disparity!
      this.addTrauma(0.10);
    }
  }

  triggerBribeReaction(action = 'accept') {
    const L = this.layout;
    if (action === 'accept') {
      this._spawnCoinSparks(L.W * 0.5, L.sillY + 4, PALETTE.brass, 14);
      this.addTrauma(0.12);
    } else {
      this.interrogateTwitchT = 0.36;
      this.sweatPersistent = true;
      this.addTrauma(0.08);
    }
  }

  _spawnCoinSparks(x, y, col = PALETTE.brass, count = 18) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 120 + Math.random() * 210;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 2.6 + Math.random() * 3.4,
        col: i % 3 === 0 ? PALETTE.hanjiLight : col,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.34,
      });
    }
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
    let special = null;
    if (soul.wrongedSpirit) special = 'wronged';
    else if (soul.possessedLiving) special = 'possessed';
    else if (soul.wantedCulprit) special = 'wanted';
    this.wrongCutin = {
      kind: soul.kind,
      special,
      arch: soul.surface.archetype,
      t: 0,
      dur: 1.25,
    };
    this.mirrorActive = false;
    this.dragging = false;
    this.addTrauma(special === 'wronged' ? 0.48 : 0.78);
  }

  setMirrorPosition(x, y, active = true) {
    this.mirrorActive = active;
    this.mirrorX = Math.max(18, Math.min(this.w - 18, x));
    this.mirrorY = Math.max(18, Math.min(this.h - 18, y));
    this._checkZones();
  }

  setPhoneOpen(flag) {
    this.phoneOpen = !!flag;
  }

  pushFloatingNote(text, sub = '', col = PALETTE.jade, yOffset = 0, dur = 1.15) {
    const L = this.layout;
    this.floatingNotes.push({
      text,
      sub,
      col,
      y: L.sillY + 12 + yOffset,
      t: 0,
      dur,
    });
  }

  triggerStamp(verdictId, noteText, isCorrect, { isBossDefeated = false, isDoubleCross = false, rewardText = '', streak = 0 } = {}) {
    const v = VERDICTS[verdictId] || VERDICTS.hell;
    const lang = getLang();
    const stampLabel = lang === 'en'
      ? (verdictId === 'hell' ? 'HELL' : (verdictId === 'reincarnate' ? 'REBORN' : 'RETURN'))
      : (lang === 'ja'
        ? (verdictId === 'hell' ? '地獄行' : (verdictId === 'reincarnate' ? '転生許可' : '現世送還'))
        : v.stampText);
    const L = this.layout;
    const sx = L.cardX + Math.round(L.cardW * 0.46);
    const sy = L.cardY + Math.round(L.cardH * 0.56);
    this.stampAnim = {
      verdictId,
      text: isDoubleCross
        ? (lang === 'en' ? 'BUSTED!' : (lang === 'ja' ? '逆転検挙!' : '먹튀 검거!'))
        : (isBossDefeated ? (lang === 'en' ? 'RECEIPT OK' : '영수증 확정') : stampLabel),
      col: isDoubleCross ? PALETTE.brass : (isBossDefeated ? PALETTE.jade : v.col),
      t: 0,
      dur: isDoubleCross ? 0.92 : 0.68,
      hitDone: false,
      isDoubleCross,
      x: sx,
      y: sy,
      isCorrect,
    };
    if (isDoubleCross) {
      this._spawnCoinSparks(sx, sy - 10, PALETTE.brass, 26);
      this.floatingNotes.push({
        text: lang === 'en' ? 'Bribe Taken → HELL!' : (lang === 'ja' ? '賄賂奪取・地獄行!' : '뇌물 뺏고 지옥행!'),
        sub: rewardText || (lang === 'en' ? 'Double-cross +25' : (lang === 'ja' ? '逆転 +25両' : '뒤통수 +25냥 (감사↓)')),
        col: PALETTE.brass,
        y: L.sillY + 6,
        t: 0,
        dur: 1.55,
      });
    } else if (isCorrect) {
      const headline = isBossDefeated
        ? (lang === 'en' ? 'BOSS CLEARED!' : '마왕 처단 · 귀환 승인!')
        : (streak >= 3
          ? (lang === 'en' ? `${streak}x STREAK!` : (lang === 'ja' ? `${streak}連続的中!` : `연속 ${streak}명 적중!`))
          : (rewardText || (lang === 'en' ? 'CONFIRMED' : (lang === 'ja' ? '判定確定' : '심판 확정'))));
      const subLine = (isBossDefeated || streak >= 3) ? rewardText : '';
      this.floatingNotes.push({
        text: headline,
        sub: subLine,
        col: isBossDefeated ? PALETTE.jade : (streak >= 3 ? PALETTE.brass : v.col),
        y: L.sillY + 10,
        t: 0,
        dur: 1.30,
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
      if (this.fogged || this.spiritExhausted) {
        if (this.onMirrorFogged) this.onMirrorFogged(this.spiritExhausted);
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
      inFace: hit(L.faceZone.x, L.faceZone.y, L.faceZone.r) && my < L.chestZone.y - (L.compact ? 14 : 18),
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

    // Neutral tactile wood-brass lock cue when entering a new inspection zone (0% answer leak!)
    const activeZoneKey = inFace ? 'face' : (inChest ? 'chest' : (inSeal ? 'seal' : null));
    if (activeZoneKey && activeZoneKey !== this._lastZoneKey) {
      this._lastZoneKey = activeZoneKey;
      if (this.onZoneLock) this.onZoneLock(activeZoneKey);
    } else if (!activeZoneKey) {
      this._lastZoneKey = null;
    }

    const demonRevealed = this.soul.kind === 'demon' && !this.soul.possessedLiving && !this.soul.wantedCulprit && (!this.soul.lurkerDemon || !!this.soul.scan.lurkerRevealed);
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
      if (this.soul.isTutorial) {
        if (this._lastBellKey !== key) {
          this._lastBellKey = key;
          this.sonarRings.push({
            x: this.mirrorX,
            y: this.mirrorY,
            r: this.mirrorRadius + 2,
            maxR: this.mirrorRadius + 52,
            col: PALETTE.sealRed,
            t: 0,
            dur: 0.56,
          });
          if (this.onAnomalyBell) this.onAnomalyBell('neutral', true);
        }
      } else if (bellAllowed && this._lastBellKey !== key) {
        // v1.3 Neutral bronze resonance ONLY when '진실의 방울' upgrade is owned — ZERO color/tone answer leak!
        this._lastBellKey = key;
        this.sonarRings.push({
          x: this.mirrorX,
          y: this.mirrorY,
          r: this.mirrorRadius + 2,
          maxR: this.mirrorRadius + 46,
          col: PALETTE.brass,
          t: 0,
          dur: 0.52,
        });
        if (this.onAnomalyBell) this.onAnomalyBell('neutral', true);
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
    if (this.interrogateEyeFlashT > 0) this.interrogateEyeFlashT = Math.max(0, this.interrogateEyeFlashT - dt);
    if (this.shockFlashT > 0) this.shockFlashT = Math.max(0, this.shockFlashT - dt);

    // v1.1 Living portrait natural eye-blink cadence (low-cost scalar state)
    if (this.soul && !this.stampAnim && !this.wrongCutin) {
      if (this.blinkT >= 0) {
        this.blinkT += dt;
        if (this.blinkT >= this.blinkDur) {
          this.blinkT = -1;
          this.blinkTimer = 2.0 + Math.random() * 2.5;
        }
      } else {
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0) this.blinkT = 0;
      }
    }

    // Spirit / Fogging simulation (Day 1 tutorial unlimited; Day 2+ finite reserve per soul!)
    if (this.soul && !this.stampAnim && !this.wrongCutin) {
      if (this.dragging && this.mirrorActive && !this.fogged && !this.spiritExhausted && !this.soul.isTutorial) {
        this.spirit = Math.max(0, this.spirit - this.drainPerSec * dt);
        if (this.spirit <= 0) {
          this.fogged = true;
          this.dragging = false;
          this.mirrorActive = false;
          this._parkMirror();
          if (this.spiritLimited && this.spiritReserve <= 0.1) {
            this.spiritExhausted = true;
          }
          if (this.onMirrorFogged) this.onMirrorFogged(this.spiritExhausted);
        }
      } else if (!this.dragging && !this.spiritExhausted) {
        if (this.spirit < this.maxSpirit && this.spiritReserve > 0) {
          const need = this.maxSpirit - this.spirit;
          const step = Math.min(need, this.regenPerSec * dt, this.spiritReserve);
          this.spirit += step;
          if (this.spiritLimited && Number.isFinite(this.spiritReserve)) {
            this.spiritReserve = Math.max(0, this.spiritReserve - step);
          }
        }
        if (this.fogged && this.spirit >= Math.min(this.maxSpirit * 0.28, 22)) {
          this.fogged = false;
        }
      }

      // v0.7 Lurker demon sustained focus & fakePulse glitch sound cue
      if (this.mirrorActive && !this.fogged && !this.spiritExhausted) {
        const { inFace, inChest } = this._getMirrorZones();
        if (inFace && this.soul.lurkerDemon && !this.soul.scan.lurkerRevealed && this.onLurkerFocus) {
          this.onLurkerFocus(dt);
          if (this.soul.scan.lurkerRevealed) {
            this.sonarRings.push({
              x: this.mirrorX,
              y: this.mirrorY,
              r: this.mirrorRadius + 2,
              maxR: this.mirrorRadius + 46,
              col: PALETTE.brass,
              t: 0,
              dur: 0.56,
            });
            if (this.onLurkerReveal) this.onLurkerReveal();
          }
        }
        if (inChest && this.soul.fakePulse && (this.time % 0.9) > 0.68 && this.onFakePulseGlitch) {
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

    // 8. Floating reward & combo confirmation note
    for (const fn of this.floatingNotes) {
      const u = fn.t / fn.dur;
      const easeRise = 1 - Math.pow(1 - Math.min(1, u * 1.4), 3);
      const y = fn.y - easeRise * 28;
      const popSc = u < 0.14 ? (0.76 + (u / 0.14) * 0.30) : (u < 0.24 ? (1.06 - ((u - 0.14) / 0.10) * 0.06) : 1);
      ctx.save();
      ctx.translate(W / 2, y);
      ctx.scale(popSc, popSc);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.58) / 0.42);
      ctx.font = `900 18.5px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = PALETTE.hanjiLight;
      ctx.lineWidth = 5.5;
      ctx.lineJoin = 'round';
      ctx.strokeText(fn.text, 0, 0);
      ctx.fillStyle = fn.col;
      ctx.fillText(fn.text, 0, 0);
      if (fn.sub) {
        ctx.font = `900 12.5px ${FONT_SANS}`;
        ctx.lineWidth = 4;
        ctx.strokeText(fn.sub, 0, 20);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(fn.sub, 0, 20);
      }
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
    const sway = this.reduceShake ? 0 : Math.sin(this.time * 1.15) * 3;
    for (const lx of [W * 0.14, W * 0.86]) {
      const g = ctx.createRadialGradient(lx + sway, boothBottom * 0.31, 4, lx + sway, boothBottom * 0.31, 48);
      if (isAct2) {
        g.addColorStop(0, `rgba(220, 118, 92, ${lGlowAlpha + 0.06})`);
        g.addColorStop(1, 'rgba(184, 50, 42, 0)');
      } else {
        g.addColorStop(0, `rgba(170, 224, 212, ${lGlowAlpha + 0.02})`);
        g.addColorStop(1, 'rgba(42, 111, 104, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx + sway, boothBottom * 0.31, 48, 0, Math.PI * 2);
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

    // Subtle noir ink rain outside window on tense late days, Act 2, Boss, or wrongedSpirit
    const rainActive = !this.reduceShake && (this.dayNum >= 6 || this.mode === 'act2' || !!this.soul?.isBoss || !!this.soul?.wrongedSpirit);
    if (rainActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 229, 206, 0.22)';
      ctx.lineWidth = 1.1;
      for (const rn of this._rain) {
        const ry = ((rn.y + this.time * rn.spd) % 1) * boothBottom;
        const rx = (((rn.x - this.time * rn.spd * 0.16) % 1) + 1) % 1 * W;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - rn.len * 0.22, ry + rn.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // v1.2 Visual Anomaly ④: abnormal silhouette shadow behind booth visitor (visible even before scanning!)
    if (this.soul?.visualAnomaly?.type === 'shadow_glitch' && !truthMode && !this.wrongCutin) {
      const shType = this.soul.visualAnomaly.shape || 'horns';
      const shX = L.faceZone.x + 28;
      const shY = L.faceZone.y + 8;
      const shS = L.charSize;
      ctx.save();
      ctx.fillStyle = 'rgba(28, 26, 24, 0.30)';
      ctx.translate(shX, shY);
      // Slight shadow head + torso blob
      ctx.beginPath();
      ctx.ellipse(0, 0, shS * 0.145, shS * 0.18, 0.08, 0, Math.PI * 2);
      ctx.fill();
      if (shType === 'horns') {
        ctx.beginPath();
        ctx.moveTo(-shS * 0.10, -shS * 0.11);
        ctx.quadraticCurveTo(-shS * 0.19, -shS * 0.25, -shS * 0.12, -shS * 0.31);
        ctx.quadraticCurveTo(-shS * 0.08, -shS * 0.21, -shS * 0.03, -shS * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(shS * 0.10, -shS * 0.11);
        ctx.quadraticCurveTo(shS * 0.21, -shS * 0.24, shS * 0.15, -shS * 0.32);
        ctx.quadraticCurveTo(shS * 0.08, -shS * 0.21, shS * 0.04, -shS * 0.15);
        ctx.closePath();
        ctx.fill();
      } else {
        // Crooked second-head silhouette peeking from shoulder shadow
        ctx.beginPath();
        ctx.ellipse(shS * 0.16, -shS * 0.06, shS * 0.095, shS * 0.12, 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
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
    const langNow = getLang();
    const placardTxt = isTrueBoss
      ? (langNow === 'en' ? 'FINAL · TRUE DEMON' : '최종 심판 · 흑천마 진체')
      : (isBoss
        ? (langNow === 'en' ? 'FINAL BOSS' : '최종 심판 · 흑천마')
        : (this.mode === 'act2'
          ? (langNow === 'en' ? 'ACT II · SPECIAL' : '특별 창구 · 2막')
          : (this.mode === 'daily'
            ? (langNow === 'en' ? "TODAY'S DESK" : (langNow === 'ja' ? '今日の窓口' : '오늘의 창구'))
            : i18nT('placard'))));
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

    // Comic shock flash + nervous sweat bead after targeted interrogation hit or bribe refusal
    if (!truthMode && this.shockFlashT > 0) {
      const sa = Math.min(1, this.shockFlashT / 0.34);
      ctx.save();
      ctx.fillStyle = `rgba(248, 242, 228, ${sa * 0.42})`;
      ctx.fillRect(0, 0, L.W, L.boothBottom);
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = sa;
      const fx = L.faceZone.x;
      const fy = L.faceZone.y;
      for (let k = 0; k < 6; k++) {
        const a = -0.75 + k * 0.28 + Math.PI * 0.5 * (k >= 3 ? 2 : 0);
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(a) * (L.faceZone.r + 12), fy + Math.sin(a) * (L.faceZone.r + 10));
        ctx.lineTo(fx + Math.cos(a) * (L.faceZone.r + 28), fy + Math.sin(a) * (L.faceZone.r + 22));
        ctx.stroke();
      }
      ctx.restore();
    }
    if (!truthMode && this.sweatPersistent && !this.wrongCutin) {
      const easeOut = 1 - Math.pow(1 - this.entryT, 3);
      const sX = (1 - easeOut) * 42;
      const tX = (!this.reduceShake && this.interrogateTwitchT > 0)
        ? Math.sin(this.time * 42) * 2.2 * (this.interrogateTwitchT / 0.5)
        : 0;
      const sx = L.faceZone.x + L.faceZone.r * 0.72 + sX + tX;
      const sy = L.faceZone.y - L.faceZone.r * 0.22 + ((this.time * 10) % 9);
      ctx.save();
      ctx.fillStyle = '#dceef2';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.quadraticCurveTo(sx + 5.5, sy + 1, sx, sy + 6);
      ctx.quadraticCurveTo(sx - 5.5, sy + 1, sx, sy - 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Surface quote or latest interrogation stage reply note
    if (!truthMode && this.soul && !this.wrongCutin) {
      const trS = localizeSoul(this.soul);
      const cntI = this.soul.interrogateCount || 0;
      const isReply = cntI > 0;
      const displayTxt = isReply
        ? (trS?.a || this.soul.lastInterrogateReply
          || (cntI >= 3 && this.soul.interrogate3
            ? this.soul.interrogate3.reply
            : (cntI >= 2 && this.soul.interrogate2 ? this.soul.interrogate2.reply : this.soul.interrogate.reply)))
        : (trS?.speech || this.soul.surface.speech);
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
    const twitchX = (!this.reduceShake && this.interrogateTwitchT > 0)
      ? Math.sin(this.time * 42) * 2.2 * (this.interrogateTwitchT / 0.5)
      : 0;
    // v1.1 Living breathing (0.9px Y-sine + subtle chest expansion), identical across surface/truth for 0px mirror seam
    const breathPhase = this.time * 2.1;
    const breathY = this.reduceShake ? 0 : Math.sin(breathPhase) * 0.9;
    const breathScaleY = this.reduceShake ? 1 : (1 + Math.sin(breathPhase) * 0.0045);
    const breathScaleX = this.reduceShake ? 1 : (1 - Math.sin(breathPhase) * 0.0022);
    const bob = breathY;
    const dx = Math.round(L.charX + slideX + twitchX);
    const dy = Math.round(L.charY + breathY);
    const size = L.charSize;

    const isLurker = !!s.lurkerDemon;
    const lurkerHold = s.scan?.faceHoldSec || 0;
    const lurkerRevealed = !!s.scan?.lurkerRevealed;
    const lurkerAlpha = !isLurker ? 1 : (lurkerRevealed ? 1 : (lurkerHold < 0.72 ? 0 : Math.min(1, (lurkerHold - 0.72) / 0.18)));
    // v1.3.1/v2.0 Prevent fakePulse/possessedLiving monster peek when inspecting chest ECG!
    const hideMonsterFaceOnChest = (!!s.fakePulse || !!s.possessedLiving) && this.mirrorY >= L.faceZone.y + (L.compact ? 26 : 36);
    const showTruthFace = truthMode && !hideMonsterFaceOnChest && (
      (s.kind === 'demon' && !s.possessedLiving && !s.wantedCulprit) || !!s.wrongedSpirit
    );
    const demonFullyRevealed = showTruthFace && (!isLurker || lurkerAlpha > 0.5);

    // Subtle periodic micro-spasm strictly for revealed distorted faces inside mirror (disabled when reduceShake=true)
    let spasmX = 0;
    let spasmY = 0;
    if (demonFullyRevealed && !this.reduceShake) {
      const spPhase = this.time % 1.75;
      if (spPhase > 1.62) {
        const spEnv = Math.sin(((spPhase - 1.62) / 0.13) * Math.PI);
        spasmX = (Math.sin(this.time * 67) * 0.95 + Math.sin(this.time * 43) * 0.35) * spEnv;
        spasmY = Math.cos(this.time * 59) * 0.55 * spEnv;
      }
    }

    // v1.3 All colored radial portrait auras (demon red / forged dark-red / living jade / normal white) removed!

    const archKey = s.surface.archetype;
    const entry = this.assets.chars[archKey] || this.assets.chars.merchant;
    const baseImg = (showTruthFace && !isLurker && entry?.truth) ? entry.truth : entry?.surface;

    if (baseImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, L.W, L.sillY + 34);
      ctx.clip();

      // Anchor breathing scale at bottom-center so shoulders stay grounded and mirror seam stays 0px
      const pivX = dx + size * 0.5;
      const pivY = dy + size;
      ctx.translate(pivX + spasmX, pivY + spasmY);
      ctx.scale(breathScaleX, breathScaleY);
      ctx.translate(-pivX, -pivY);

      ctx.drawImage(baseImg, dx, dy, size, size);
      // v0.7 Lurker progressive truth alpha fade over disguised surface
      if (truthMode && isLurker && lurkerAlpha > 0 && entry?.truth) {
        ctx.globalAlpha = lurkerAlpha;
        ctx.drawImage(entry.truth, dx, dy, size, size);
        ctx.globalAlpha = 1;
      }

      // v1.1 Natural eye blink (suppressed on revealed demons inside mirror for uncanny unblinking stare!)
      const eyeSpec = PORTRAIT_EYE_MAP[archKey];
      if (eyeSpec && this.blinkT >= 0 && !demonFullyRevealed) {
        const u = Math.min(1, this.blinkT / this.blinkDur);
        const closeAmt = Math.sin(u * Math.PI);
        if (closeAmt > 0.08) {
          const ew = eyeSpec.w * size;
          const eh = eyeSpec.h * size;
          const drawLid = (nx, ny) => {
            const ex = dx + nx * size;
            const ey = dy + ny * size;
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(ex, ey, ew * 0.54, eh * 0.58, 0, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = eyeSpec.lidCol;
            ctx.globalAlpha = Math.min(0.98, 0.45 + closeAmt * 0.58);
            ctx.fillRect(ex - ew * 0.6, ey - eh * 0.65, ew * 1.2, eh * 1.25 * closeAmt);
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = PALETTE.ink;
            ctx.lineWidth = Math.max(1.2, size * 0.0068);
            ctx.lineCap = 'round';
            ctx.globalAlpha = Math.min(0.95, closeAmt * 1.15);
            const lashY = ey - eh * 0.34 + eh * 0.52 * closeAmt;
            ctx.beginPath();
            ctx.moveTo(ex - ew * 0.48, ey - eh * 0.04);
            ctx.quadraticCurveTo(ex, lashY + eh * 0.24 * closeAmt, ex + ew * 0.48, ey - eh * 0.02);
            ctx.stroke();
            ctx.restore();
          };
          drawLid(eyeSpec.lx, eyeSpec.ly);
          drawLid(eyeSpec.rx, eyeSpec.ry);
        }
      }

      // v1.2 Visual Anomaly ③ subtle averted gaze cue & ④ brief uncanny eye flash during interrogation
      if (!truthMode && eyeSpec && !demonFullyRevealed) {
        const va = s.visualAnomaly;
        if (va?.type === 'shadow_glitch' && this.interrogateEyeFlashT > 0) {
          const fa = Math.min(1, this.interrogateEyeFlashT / 0.25);
          for (const [nx, ny] of [[eyeSpec.lx, eyeSpec.ly], [eyeSpec.rx, eyeSpec.ry]]) {
            const ex = dx + nx * size;
            const ey = dy + ny * size;
            ctx.save();
            ctx.globalAlpha = fa * 0.92;
            ctx.fillStyle = PALETTE.ink;
            ctx.beginPath();
            ctx.ellipse(ex, ey, eyeSpec.w * size * 0.26, eyeSpec.h * size * 0.34, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = PALETTE.sealRed;
            ctx.beginPath();
            ctx.arc(ex, ey, Math.max(1.5, size * 0.008), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else if (va?.type === 'mirror_flip') {
          const dir = va.gazeDir || 1;
          const shiftPx = Math.max(1.8, size * 0.011) * dir;
          for (const [nx, ny] of [[eyeSpec.lx, eyeSpec.ly], [eyeSpec.rx, eyeSpec.ry]]) {
            const ex = dx + nx * size;
            const ey = dy + ny * size;
            ctx.save();
            ctx.fillStyle = 'rgba(248, 242, 228, 0.72)';
            ctx.beginPath();
            ctx.arc(ex - shiftPx * 0.5, ey, Math.max(1.6, size * 0.009), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = PALETTE.ink;
            ctx.beginPath();
            ctx.arc(ex + shiftPx, ey, Math.max(2.0, size * 0.011), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      ctx.restore();

      // v1.1/v1.3 Rising neutral sumi-e ink wisps around revealed demons (no crimson aura leak)
      if (demonFullyRevealed) {
        const fx = L.faceZone.x + slideX;
        const fy = L.faceZone.y + bob;
        const motionT = this.reduceShake ? 0.35 : this.time;
        ctx.save();
        for (let i = 0; i < this._inkWisps.length; i++) {
          const wp = this._inkWisps[i];
          const p = (wp.phase + motionT * wp.spd) % 1;
          const wx = fx + wp.ox * size + Math.sin(motionT * 2.4 + i * 1.7) * (this.reduceShake ? 0 : 4);
          const wy = fy + size * 0.08 - p * (size * 0.36);
          const alpha = Math.sin(p * Math.PI) * 0.36 * lurkerAlpha;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = PALETTE.ink;
          ctx.beginPath();
          ctx.ellipse(wx, wy, wp.r * (0.7 + p * 0.5), wp.r * (1.25 + p * 0.7), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.fillStyle = PALETTE.mist;
      roundRectPath(ctx, dx + size * 0.3, dy + size * 0.25, size * 0.4, size * 0.7, 36);
      ctx.fill();
      ctx.restore();
    }

    // v0.7/v1.3 Trembling dark-ink cracks on lurker demon while holding mirror (0.25s..0.90s, zero red leak)
    if (truthMode && isLurker && !lurkerRevealed && lurkerHold >= 0.25) {
      const fx = L.faceZone.x + slideX;
      const fy = L.faceZone.y + bob;
      const prog = Math.min(1, (lurkerHold - 0.25) / 0.65);
      const jitter = this.reduceShake ? 0 : Math.sin(this.time * 48) * 1.6 * prog;
      ctx.save();
      ctx.strokeStyle = PALETTE.ink;
      ctx.globalAlpha = 0.45 + prog * 0.48;
      ctx.lineWidth = 1.8 + prog * 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - 26 + jitter, fy - 24);
      ctx.lineTo(fx - 12, fy - 10 + jitter * 0.5);
      ctx.lineTo(fx - 18, fy + 2);
      ctx.moveTo(fx + 22 - jitter, fy - 16);
      ctx.lineTo(fx + 10, fy + 2 - jitter * 0.5);
      ctx.lineTo(fx + 19, fy + 18);
      ctx.moveTo(fx + jitter * 0.7, fy - 34);
      ctx.lineTo(fx - 5, fy - 18);
      ctx.lineTo(fx + 4, fy - 5);
      ctx.stroke();
      ctx.restore();
    }

    // v1.3 Unified neutral Hanji-ink ECG monitor rendered on chest scan for ALL souls (zero color cheat!)
    if (truthMode) {
      this._drawUnifiedEcgMonitor(ctx, L, s, slideX, bob);
    }
  }

  _drawUnifiedEcgMonitor(ctx, L, s, slideX, bob) {
    if (s.isTutorial) return;
    const ecgMode = s.truth?.ecgMode || (s.fakePulse ? 'fake' : (s.kind === 'living' ? 'living' : (s.residualEcho ? 'residual' : 'flat')));
    const baseBpm = Number(s.truth?.bpm || 0);
    const cx = L.chestZone.x + slideX;
    const cy = Math.min(L.sillY - (L.compact ? 28 : 34), L.chestZone.y + (L.compact ? 8 : 4) + bob);
    // Keep ECG monitor strictly on chest scans — never pop up over mouth/face during face scans!
    if (!this.mirrorActive || this.mirrorY < L.faceZone.y + (L.compact ? 28 : 40)) return;
    if (Math.hypot(this.mirrorX - cx, this.mirrorY - cy) > this.mirrorRadius + 24) return;
    const ew = L.compact ? 78 : 98;
    const eh = L.compact ? 24 : 30;
    const traceCol = PALETTE.hanji;

    ctx.save();
    ctx.translate(cx, cy);

    // Identical dark-ink Hanji monitor card for all 4 ECG modes (flat / residual / living / fake)
    roundRectPath(ctx, -ew / 2, -eh / 2, ew, eh, 4);
    ctx.fillStyle = 'rgba(28, 26, 24, 0.88)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.hanjiLight;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle neutral paper gridlines
    ctx.strokeStyle = 'rgba(239, 229, 206, 0.14)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-ew / 2 + 4, 0);
    ctx.lineTo(ew / 2 - 4, 0);
    ctx.moveTo(-ew * 0.2, -eh / 2 + 3);
    ctx.lineTo(-ew * 0.2, eh / 2 - 3);
    ctx.moveTo(ew * 0.2, -eh / 2 + 3);
    ctx.lineTo(ew * 0.2, eh / 2 - 3);
    ctx.stroke();

    // Waveform strictly distinguished by rhythm & amplitude — identical neutral color
    ctx.strokeStyle = traceCol;
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();

    const half = ew / 2 - 6;
    const span = half * 2;
    const speed = ecgMode === 'fake' ? 88 : 48;
    const shift = (this.time * speed) % span;
    const fakeDropoutWindow = ecgMode === 'fake' && ((this.time % 0.90) > 0.68);
    let penDown = false;

    for (let i = -half; i <= half; i += 2) {
      let py = 0;
      let liftPen = false;

      if (ecgMode === 'flat') {
        py = 0;
      } else if (ecgMode === 'residual') {
        // Weak single faint blip once per ~2.8s decaying flat (18~26 BPM trap)
        const cycle = 2.8;
        const tLocal = (this.time + (half - i) / speed) % cycle;
        if (tLocal >= 0 && tLocal < 0.09) py = -eh * 0.19 * Math.sin((tLocal / 0.09) * Math.PI);
        else if (tLocal >= 0.09 && tLocal < 0.17) py = eh * 0.10 * Math.sin(((tLocal - 0.09) / 0.08) * Math.PI);
        else if (tLocal >= 0.20 && tLocal < 0.30) py = -eh * 0.05 * Math.sin(((tLocal - 0.20) / 0.10) * Math.PI);
      } else if (ecgMode === 'living') {
        // Steady regular sinus waveform (64~86 BPM)
        const px = (((i + shift + half) % span) + span) % span - half;
        if (Math.abs(px) < 2.8) py = -eh * 0.36;
        else if (Math.abs(px - 4) < 2.2) py = eh * 0.26;
        else if (Math.abs(px + 4) < 2.0) py = eh * 0.13;
        else if (Math.abs(px - 10) < 2.4) py = -eh * 0.11;
      } else if (ecgMode === 'fake') {
        // Racing erratic double-spike (142~168 BPM) with periodic dropout gaps
        const cycle = (this.time * 2.55 + i * 0.055) % 1;
        if (fakeDropoutWindow && i > 0) {
          liftPen = true;
        } else if (cycle < 0.11) {
          py = -eh * 0.42 * Math.sin((cycle / 0.11) * Math.PI);
        } else if (cycle >= 0.14 && cycle < 0.24) {
          py = eh * 0.30 * Math.sin(((cycle - 0.14) / 0.10) * Math.PI);
        } else if (cycle >= 0.28 && cycle < 0.39) {
          py = -eh * 0.39 * Math.sin(((cycle - 0.28) / 0.11) * Math.PI);
        } else if (cycle >= 0.46 && cycle < 0.56) {
          py = ((Math.round(i) % 4 === 0) ? 2.5 : -2.5);
        }
      }

      if (liftPen) {
        penDown = false;
      } else if (!penDown) {
        ctx.moveTo(i, py);
        penDown = true;
      } else {
        ctx.lineTo(i, py);
      }
    }
    ctx.stroke();

    // Neutral BPM badge (identical border/fill/text colors for all 4 modes!)
    let bpmLabel = '0 BPM';
    if (ecgMode === 'residual') {
      bpmLabel = `${baseBpm || 22} BPM`;
    } else if (ecgMode === 'living') {
      bpmLabel = `${baseBpm || 72} BPM`;
    } else if (ecgMode === 'fake') {
      bpmLabel = fakeDropoutWindow
        ? '--- BPM'
        : `${(baseBpm || 154) + Math.round(Math.sin(this.time * 7.5) * 6)} BPM`;
    }
    ctx.font = `800 ${L.compact ? 8.5 : 9.5}px ${FONT_SANS}`;
    const lw = ctx.measureText(bpmLabel).width + 12;
    const by = eh / 2 + (L.compact ? 2 : 4);
    roundRectPath(ctx, -lw / 2, by, lw, L.compact ? 14 : 16, 3);
    ctx.fillStyle = 'rgba(28, 26, 24, 0.88)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.hanjiShade;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = PALETTE.hanji;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bpmLabel, 0, by + (L.compact ? 7.5 : 8.5));
    ctx.restore();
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
      ctx.fillText(i18nT('interrogateTag'), bx + 29, by + bh / 2 + 0.5);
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

  _getIdPhotoCanvas(arch) {
    if (this._idPhotoCache[arch]) return this._idPhotoCache[arch];
    // Strict guard: never poison cache with merchant fallback if arch portrait is not loaded yet!
    const img = this.assets.chars[arch]?.surface;
    if (!img) return null;
    const oc = document.createElement('canvas');
    oc.width = 96;
    oc.height = 112;
    const octx = oc.getContext('2d');
    octx.fillStyle = PALETTE.hanjiShade;
    octx.fillRect(0, 0, 96, 112);
    // Upper-bust crop centered on face
    octx.drawImage(img, 112, 52, 288, 336, 0, 0, 96, 112);
    const id = octx.getImageData(0, 0, 96, 112);
    const d = id.data;
    // Map luminance to warm Hanji-ink woodblock monochrome (#1C1A18 -> #EFE5CE)
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 24) {
        d[i] = 223; d[i + 1] = 207; d[i + 2] = 175; d[i + 3] = 255;
        continue;
      }
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      const c = Math.max(0, Math.min(1, (lum - 0.5) * 1.18 + 0.5));
      d[i] = Math.round(28 + c * (239 - 28));
      d[i + 1] = Math.round(26 + c * (229 - 26));
      d[i + 2] = Math.round(24 + c * (206 - 24));
      d[i + 3] = 255;
    }
    octx.putImageData(id, 0, 0);
    this._idPhotoCache[arch] = oc;
    return oc;
  }

  _drawPassIdPhoto(ctx, L, s) {
    const pr = L.photoRect;
    if (!pr) return;
    const va = s.visualAnomaly;
    const photoArch = (va?.type === 'photo_swap' && va.photoArchetype) ? va.photoArchetype : s.surface.archetype;
    const photoCanvas = this._getIdPhotoCanvas(photoArch);

    ctx.save();
    // Subtle aged paper mount & corner clips
    ctx.fillStyle = PALETTE.hanjiLight;
    roundRectPath(ctx, pr.x - 2, pr.y - 2, pr.w + 4, pr.h + 4, 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (photoCanvas) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pr.x, pr.y, pr.w, pr.h);
      ctx.clip();
      if (va?.type === 'mirror_flip') {
        ctx.translate(pr.x + pr.w, pr.y);
        ctx.scale(-1, 1);
        ctx.drawImage(photoCanvas, 0, 0, pr.w, pr.h);
      } else {
        ctx.drawImage(photoCanvas, pr.x, pr.y, pr.w, pr.h);
      }

      // v1.2 Visual Anomaly ② (glasses / scar_left / mole_right) & ③ (temple_scar) drawn on photo only
      if (va?.type === 'mark_mismatch') {
        const es = PORTRAIT_EYE_MAP[photoArch];
        const mapX = (nx) => pr.x + ((nx * 512 - 112) / 288) * pr.w;
        const mapY = (ny) => pr.y + ((ny * 512 - 52) / 336) * pr.h;
        ctx.strokeStyle = PALETTE.ink;
        ctx.fillStyle = PALETTE.ink;
        if (va.mark === 'glasses') {
          const lx = es ? mapX(es.lx) : pr.x + pr.w * 0.36;
          const ly = es ? mapY(es.ly) : pr.y + pr.h * 0.455;
          const rx = es ? mapX(es.rx) : pr.x + pr.w * 0.64;
          const ry = es ? mapY(es.ry) : ly;
          const r = pr.w * 0.132;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(rx, ry, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(lx + r, ly);
          ctx.lineTo(rx - r, ry);
          ctx.stroke();
        } else if (va.mark === 'scar_left') {
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pr.x + pr.w * 0.25, pr.y + pr.h * 0.48);
          ctx.lineTo(pr.x + pr.w * 0.38, pr.y + pr.h * 0.66);
          ctx.stroke();
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(pr.x + pr.w * 0.28, pr.y + pr.h * 0.56);
          ctx.lineTo(pr.x + pr.w * 0.35, pr.y + pr.h * 0.54);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pr.x + pr.w * 0.67, pr.y + pr.h * 0.57, Math.max(2.1, pr.w * 0.044), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (va?.type === 'mirror_flip') {
        // Distinct right-temple dark scar on flipped ID photo (absent on visitor)
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pr.x + pr.w * 0.68, pr.y + pr.h * 0.36);
        ctx.lineTo(pr.x + pr.w * 0.78, pr.y + pr.h * 0.52);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Corner mount ticks
    ctx.strokeStyle = PALETTE.woodBorder;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pr.x - 1, pr.y + 6); ctx.lineTo(pr.x - 1, pr.y - 1); ctx.lineTo(pr.x + 6, pr.y - 1);
    ctx.moveTo(pr.x + pr.w - 6, pr.y - 1); ctx.lineTo(pr.x + pr.w + 1, pr.y - 1); ctx.lineTo(pr.x + pr.w + 1, pr.y + 6);
    ctx.stroke();

    // Small muted stamp corner indicating official pass photo
    ctx.strokeStyle = 'rgba(184, 50, 42, 0.52)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(pr.x + pr.w - 5, pr.y + pr.h - 5, 7, 0, Math.PI * 2);
    ctx.stroke();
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
    ctx.strokeStyle = PALETTE.ink;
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

    const trSoul = localizeSoul(s);
    const curLang = getLang();

    ctx.font = `900 ${compact ? 11 : 13}px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(i18nT('passHeader'), cardX + 14, cardY + 6 + hdrH / 2 + 0.5);

    const daysLeft = Math.max(0, TOTAL_DAYS - this.dayNum + 1);
    ctx.textAlign = 'right';
    ctx.font = `800 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = PALETTE.sealRed;
    const hdrRight = s.rushTimerSec > 0
      ? (curLang === 'en' ? 'URGENT' : (curLang === 'ja' ? '緊急' : '제49창구 · 긴급 민원'))
      : (this.mode === 'daily'
        ? (curLang === 'en' ? 'DAILY · 7' : (curLang === 'ja' ? '今日 · 7名' : '오늘의 창구 · 7명'))
        : (this.mode === 'act2'
          ? (daysLeft > 0 ? `ACT II · D-${daysLeft}` : `ACT II · ${this.dayNum}`)
          : (daysLeft > 0 ? (curLang === 'en' ? `D-${daysLeft}` : (curLang === 'ja' ? `第49窓口 · D-${daysLeft}` : `제49창구 · D-${daysLeft}`)) : `D+${this.dayNum}`)));
    ctx.fillText(hdrRight, cardX + cardW - 14, cardY + 6 + hdrH / 2 + 0.5);

    const tx = cardX + 14;
    const textMaxW = (L.photoRect ? L.photoRect.x : (cardX + cardW - sealR * 2 - 28)) - tx - 8;
    const bodyTop = hdrBottom + (compact ? 9 : 16);
    const rowGap = compact ? 23 : 33;

    // Draw offscreen Hanji-ink monochrome pass ID photo (zero extra image bytes!)
    this._drawPassIdPhoto(ctx, L, s);

    const drawFieldRule = (ry) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 90, 68, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(tx, ry);
      ctx.lineTo(tx + textMaxW + 4, ry);
      ctx.stroke();
      ctx.restore();
    };

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.woodBorder;
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.fillText(i18nT('lblName'), tx, bodyTop + 2);
    ctx.fillStyle = PALETTE.ink;
    const dispName = trSoul?.name || s.surface.name;
    const nameTxt = curLang === 'en' ? `${dispName} (${s.surface.age})` : `${dispName} (${s.surface.age}${curLang === 'ja' ? '歳' : '세'})`;
    const nameMaxW = Math.max(88, textMaxW - 34);
    let nameFs = compact ? 14 : 17.5;
    while (nameFs > 11) {
      ctx.font = `900 ${nameFs}px ${FONT_SERIF}`;
      if (ctx.measureText(nameTxt).width <= nameMaxW) break;
      nameFs -= 0.5;
    }
    ctx.fillText(nameTxt, tx + 34, bodyTop - 1);
    drawFieldRule(bodyTop + (compact ? 18 : 24));

    const yDate = bodyTop + rowGap;
    const codeSuffix = s.surface.sealCode ? ` · #${s.surface.sealCode}` : '';
    ctx.fillStyle = PALETTE.woodBorder;
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.fillText(i18nT('lblDeath'), tx, yDate + 2);
    ctx.font = `800 ${compact ? 11.5 : 13.5}px ${FONT_SANS}`;

    if (truthMode && s.truth.sealForged) {
      ctx.fillStyle = PALETTE.woodBorder;
      ctx.fillText(s.surface.deathDate, tx + 34, yDate);
      const dw = ctx.measureText(s.surface.deathDate).width;
      ctx.strokeStyle = PALETTE.woodBorder;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx + 32, yDate + 7);
      ctx.lineTo(tx + 36 + dw, yDate + 7);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `800 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      const rawDate = String(s.truth.trueDate || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
      ctx.fillText(`${rawDate}${codeSuffix}`, tx + 34, yDate + (compact ? 13 : 16));
    } else {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(`${s.surface.deathDate}${codeSuffix}`, tx + 34, yDate);
    }
    drawFieldRule(yDate + (truthMode && s.truth.sealForged ? (compact ? 24 : 31) : (compact ? 17 : 23)));

    const yCause = yDate + rowGap + (truthMode && s.truth.sealForged ? (compact ? 7 : 10) : 0);
    ctx.fillStyle = PALETTE.woodBorder;
    ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SERIF}`;
    ctx.fillText(i18nT('lblCause'), tx, yCause + 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `800 ${compact ? 10.5 : 12}px ${FONT_SANS}`;
    const dispReg = trSoul?.region || s.surface.region;
    const dispCause = trSoul?.cause || s.surface.cause;
    const regionCause = dispReg ? `[${dispReg}] ${dispCause}` : dispCause;
    const cLines = wrapText(ctx, regionCause, textMaxW - 32, 2);
    cLines.forEach((ln, idx) => {
      ctx.fillText(ln, tx + 34, yCause + idx * (compact ? 12 : 15));
    });

    // Bottom miniature scan-evidence ledger strip
    const dotY = cardY + cardH - (compact ? 14 : 18);
    const verified = isSoulScanVerified(s);
    const zones = [
      { key: 'face', label: i18nT('zoneFace') },
      { key: 'chest', label: i18nT('zoneChest') },
      { key: 'seal', label: i18nT('zoneSeal') },
    ];
    let zx = cardX + 14;
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${compact ? 9 : 10}px ${FONT_SANS}`;
    for (const z of zones) {
      const done = !!s.scan[z.key];
      let fillCol = 'transparent';
      if (done) {
        if (s.isTutorial) {
          const isAnom = z.key === 'face' && s.kind === 'demon';
          fillCol = isAnom ? PALETTE.sealRed : PALETTE.jade;
        } else {
          // Neutral bronze/ink check indicator — zero spoiler color leak!
          fillCol = PALETTE.brass;
        }
      }
      ctx.beginPath();
      ctx.arc(zx + 4, dotY, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.strokeStyle = done ? fillCol : PALETTE.woodBorder;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = done ? PALETTE.ink : PALETTE.woodBorder;
      ctx.textAlign = 'left';
      ctx.fillText(z.label, zx + 10, dotY + 0.5);
      zx += compact ? 40 : 46;
    }

    const scannedCount = [s.scan.face, s.scan.chest, s.scan.seal].filter(Boolean).length;
    if (s.isTutorial && verified) {
      const tag = curLang === 'en' ? 'Scan ×1.25' : (curLang === 'ja' ? '確認 ×1.25' : '감식 ×1.25');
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
    } else {
      // Compact neutral cross-check progress strip (0% answer color leak!)
      const checks = [];
      if (s.ledgerChecked) checks.push(i18nT('btnLedger'));
      if (s.phoneCalled) checks.push(i18nT('btnPhone'));
      if ((s.interrogateCount || 0) > 0) checks.push(i18nT('btnInterrogate'));
      ctx.textAlign = 'right';
      ctx.font = `800 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
      if (checks.length > 0) {
        ctx.fillStyle = PALETTE.jade;
        ctx.fillText(`${checks.join('·')}✓`, cardX + cardW - 14, dotY + 0.5);
      } else if (!compact) {
        ctx.fillStyle = PALETTE.woodBorder;
        const hintTxt = scannedCount > 0
          ? (curLang === 'en' ? `Scan ${scannedCount}/3` : (curLang === 'ja' ? `確認 ${scannedCount}/3` : `감식 ${scannedCount}/3`))
          : (curLang === 'en' ? 'Ledger · Call · Mirror' : (curLang === 'ja' ? '写真・名簿・電話照合' : (this.mode === 'daily' ? '오늘의 시드 · 교차대조' : '사진·명부·전화 대조')));
        ctx.fillText(hintTxt, cardX + cardW - 14, dotY + 0.5);
      }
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
    ctx.fillText(i18nT('sealTop'), 0, -sealR * 0.21);
    ctx.fillText(i18nT('sealBot'), 0, sealR * 0.24);

    if (isForgedTruth) {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-sealR * 0.85, -sealR * 0.6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(10, -14);
      ctx.lineTo(sealR * 0.85, sealR * 0.72);
      ctx.moveTo(sealR * 0.74, -sealR * 0.74);
      ctx.lineTo(-sealR * 0.74, sealR * 0.74);
      ctx.stroke();
      ctx.fillStyle = 'rgba(28, 26, 24, 0.34)';
      ctx.beginPath();
      ctx.arc(-sealR * 0.35, sealR * 0.25, 3.6, 0, Math.PI * 2);
      ctx.fill();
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

    // v1.3 Neutral warm glass tint (no red/jade color spoiler inside mirror)
    ctx.fillStyle = 'rgba(239, 229, 206, 0.06)';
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

    // Subtle warm bronze zone-lock shimmer when hovering over face/chest/seal (zero answer color leak!)
    if (this._lastZoneKey && !this.soul.isTutorial) {
      ctx.save();
      ctx.strokeStyle = PALETTE.hanjiLight;
      ctx.globalAlpha = 0.28 + 0.14 * Math.sin(this.time * 7);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, mr + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // v1.2 Lurker focus neutral bronze resonance ring (NO red spoiler shift, NO text chip!)
    const isLurker = !!this.soul.lurkerDemon;
    const lurkerHold = this.soul.scan?.faceHoldSec || 0;
    const lurkerRevealed = !!this.soul.scan?.lurkerRevealed;
    if (isLurker && !lurkerRevealed && lurkerHold > 0.02) {
      const fp = Math.min(1, lurkerHold / 0.9);
      ctx.save();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, mr + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * fp);
      ctx.stroke();
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(this.time * 9);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, mr + 13, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * fp);
      ctx.stroke();
      ctx.restore();
    }

    // v1.2 Spoiler answer chips removed for ALL souls except Day 1 Soul #1 tutorial!
    if (this.soul.isTutorial && this.soul.scan.anomalyFound) {
      const chipTag = '악귀 발각!';
      ctx.font = `900 10.5px ${FONT_SANS}`;
      const tw = ctx.measureText(chipTag).width + 16;
      const chipY = my < 150 ? (mr + 12) : (-mr - 28);
      roundRectPath(ctx, -tw / 2, chipY, tw, 20, 4);
      ctx.fillStyle = PALETTE.sealRed;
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

    ctx.fillStyle = (this.fogged || this.spiritExhausted) ? 'rgba(223, 207, 175, 0.96)' : 'rgba(239, 229, 206, 0.94)';
    ctx.strokeStyle = (this.fogged || this.spiritExhausted) ? PALETTE.sealRed : PALETTE.brass;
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
    ctx.fillText(this.spiritExhausted ? (getLang() === 'en' ? 'EMPTY' : '영력 소진') : (this.fogged ? (getLang() === 'en' ? 'FOGGED' : '김 서림') : i18nT('mirrorTop')), 0, -5);
    ctx.fillStyle = (this.fogged || this.spiritExhausted) ? PALETTE.sealRed : (urgency ? PALETTE.sealRed : PALETTE.jade);
    ctx.font = `800 ${L.compact ? 8 : 8.5}px ${FONT_SANS}`;
    ctx.fillText(this.spiritExhausted ? (getLang() === 'en' ? 'STAMP' : '판정 필요') : (this.fogged ? (getLang() === 'en' ? 'WAIT' : '회복 중') : i18nT('mirrorBot')), 0, 7);

    if (!this.fogged && !this.spiritExhausted && !this.soul?.isTutorial) {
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

    // Crisp floating step ribbon at top of booth (yields cleanly while mortal phone slip is open)
    if (this.phoneOpen) {
      ctx.restore();
      return;
    }
    const txt = faceDone
      ? i18nT('tutStep2')
      : i18nT('tutStep1');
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
    } else if (wc.special === 'wronged') {
      // Somber cold-slate rain tint for wrongly damning an innocent wronged spirit
      ctx.fillStyle = 'rgba(43, 59, 69, 0.90)';
      ctx.fillRect(0, 0, W, boothBottom);
      const entry = this.assets.chars[wc.arch] || this.assets.chars.student;
      const img = entry?.surface;
      if (img) {
        ctx.save();
        ctx.globalAlpha = 0.55 * fade;
        const sz = Math.round(L.charSize * 1.04);
        ctx.drawImage(img, Math.round((W - sz) / 2), Math.round((boothBottom - sz) * 0.52), sz, sz);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(239, 229, 206, 0.35)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 16; i++) {
        const rx = (i * 37 + u * 24) % W;
        const ry = (i * 53 + u * 260) % boothBottom;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 18);
        ctx.stroke();
      }
      const bw = Math.min(W - 24, 300);
      roundRectPath(ctx, (W - bw) / 2, boothBottom - 44, bw, 32, 4);
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.font = `900 13.5px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(localizeCutinText(wc) || '"전 정말… 아무 죄도 없었는데…"', W / 2, boothBottom - 27.5);
    } else if (wc.special === 'possessed') {
      // Cold morgue reveal for trusting 75 BPM on a body-snatching demon!
      ctx.fillStyle = 'rgba(28, 34, 36, 0.90)';
      ctx.fillRect(0, 0, W, boothBottom);
      const entry = this.assets.chars[wc.arch] || this.assets.chars.officer;
      const img = entry?.truth || entry?.surface;
      const zoom = 1.06 + u * 0.14;
      const sz = Math.round(L.charSize * zoom);
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, boothBottom);
        ctx.clip();
        ctx.drawImage(img, Math.round((W - sz) / 2), Math.round((boothBottom - sz) * 0.5), sz, sz);
        ctx.restore();
      }
      const bw = Math.min(W - 24, 310);
      roundRectPath(ctx, (W - bw) / 2, boothBottom - 44, bw, 32, 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.fill();
      ctx.strokeStyle = '#7de0d2';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.font = `900 12.5px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fillText(localizeCutinText(wc) || '"영안실 침대에서 방금 걸어 나왔지, 히히"', W / 2, boothBottom - 27.5);
    } else if (wc.special === 'wanted') {
      ctx.fillStyle = 'rgba(28, 26, 24, 0.88)';
      ctx.fillRect(0, 0, W, boothBottom);
      const entry = this.assets.chars[wc.arch] || this.assets.chars.merchant;
      const img = entry?.truth || entry?.surface;
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, boothBottom);
        ctx.clip();
        const sz = Math.round(L.charSize * (1.03 + u * 0.1));
        ctx.drawImage(img, Math.round((W - sz) / 2), Math.round((boothBottom - sz) * 0.5), sz, sz);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(W / 2, boothBottom * 0.42);
      ctx.rotate(-0.10);
      roundRectPath(ctx, -96, -24, 192, 48, 4);
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fill();
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.font = `900 19px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.sealRed;
      ctx.fillText('수배범 도주!', 0, 1);
      ctx.restore();
      const bw = Math.min(W - 24, 300);
      roundRectPath(ctx, (W - bw) / 2, boothBottom - 44, bw, 32, 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.fill();
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.font = `900 12.5px ${FONT_SERIF}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.hanjiLight;
      ctx.fillText(localizeCutinText(wc) || '"전단지도 안 보고 도장 찍네? 고맙다"', W / 2, boothBottom - 27.5);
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
      ctx.fillText(localizeCutinText(wc) || '"히히… 감사하오, 차사 나리"', W / 2, boothBottom - 27.5);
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
      ctx.fillText(localizeCutinText(wc) || '심박 정지 — 이승 응급실 초비상', W / 2, ly + 36);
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
    const p = Math.min(1, st.t / 0.145);
    let sc;
    let rot;
    if (p < 0.74) {
      const k = p / 0.74;
      sc = 1.98 - 1.08 * (k * k);
      rot = -0.25 + 0.11 * k;
    } else {
      const k = (p - 0.74) / 0.26;
      sc = 0.90 + 0.10 * Math.sin(k * Math.PI * 0.5);
      rot = -0.14 - 0.02 * Math.sin(k * Math.PI);
    }
    const alpha = Math.min(1, p * 2.8);
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.globalAlpha = alpha;

    // Subtle crisp ink imprint shadow on impact
    if (st.hitDone) {
      ctx.fillStyle = 'rgba(28, 26, 24, 0.14)';
      roundRectPath(ctx, -72, -26, 148, 58, 6);
      ctx.fill();
    }

    roundRectPath(ctx, -74, -29, 148, 58, 6);
    ctx.fillStyle = 'rgba(239, 229, 206, 0.94)';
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
