/**
 * main.js — 《저승창구 49번》 v0.4 Bootstrap & Game Loop
 * Adds: Meta save & codex rewards, Day 3/6 urgent rush timer, Day 5 Inspector event,
 * Day 7 Boss 흑천마 (2-stage interrogation + boss SFX + receipt stamp), 3-cut ending epilogues.
 */

import { ACT2_BAIL_TARGET, BAIL_TARGET, CODEX_REWARDS, ENDING_EPILOGUES, getDayConfig, getTodayDateKey, SPECIAL_SOULS, TOTAL_DAYS, UPGRADES } from './data.js';
import {
  createInitialState, startDay, getCurrentSoul, recordMirrorScan, advanceLurkerFocus, decideBribe,
  submitVerdict, buyUpgrade, enterEndlessMode, getMirrorRadius, getMirrorSpiritStats,
  getAccuracy, getEndingInfo, getBailProgress, interrogateSoul, timeoutRushSoul,
  inspectLedger, callMortalPhone, inspectWantedPoster, getActiveEdicts,
  shouldTriggerInspector, getInspectorEvent, resolveInspectorEvent,
  shouldTriggerDay6Chain, getDay6ChainEvent, resolveDay6ChainEvent,
  loadMeta, saveMeta, syncMetaFromState, getMetaBonuses,
  saveGame, loadGame, buildShareText, clearSavedRun, clearAllProgress, createInitialMeta,
} from './engine.js';
import { DeskAudio } from './audio.js';
import { DeskRenderer } from './renderer.js';
import { generateReportCardDataUrl } from './report_card.js';
import {
  DEMO_MAX_DAY, canAdvanceToDay, isFullUnlocked, setSessionFullUnlock,
  isPreorderChecked, markPreorderChecked, purchaseFullUnlock,
  trackFunnelEvent, getFunnelSnapshot,
} from './monetization.js';
import {
  getLang, setLang, t as i18nT, applyDomTranslations,
  localizeSoul, localizeEdict, localizeDayCfg, localizeRegion, localizeStatus, localizeShareText, localizeFallbackName,
} from './i18n.js';

const audio = new DeskAudio();
const canvas = document.getElementById('deskCanvas');

const SETTINGS_KEY = 'desk49_settings_v1';
const _prefersReduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
  : false;

function defaultSettings() {
  return {
    bgmVol: 0.75,
    sfxVol: 0.85,
    haptics: true,
    reduceShake: _prefersReduced,
  };
}

function loadSettings() {
  const base = defaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    return {
      bgmVol: Number.isFinite(Number(p.bgmVol)) ? Math.max(0, Math.min(1, Number(p.bgmVol))) : base.bgmVol,
      sfxVol: Number.isFinite(Number(p.sfxVol)) ? Math.max(0, Math.min(1, Number(p.sfxVol))) : base.sfxVol,
      haptics: typeof p.haptics === 'boolean' ? p.haptics : base.haptics,
      reduceShake: typeof p.reduceShake === 'boolean' ? p.reduceShake : base.reduceShake,
    };
  } catch {
    return base;
  }
}

function saveSettings(st) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(st));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

function makeEl(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = String(text);
  return node;
}

let SETTINGS = loadSettings();
let META = loadMeta();
let S = loadGame() || createInitialState(undefined, META);
if (!S.metaBonuses) S.metaBonuses = getMetaBonuses(META);

function triggerHaptic(pattern) {
  if (!SETTINGS.haptics) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(pattern); } catch { /* noop */ }
  }
}

function applySettings() {
  audio.setBgmVolume(SETTINGS.bgmVol);
  audio.setSfxVolume(SETTINGS.sfxVol);
  renderer.setReduceShake(SETTINGS.reduceShake);
  const rngBgm = $('rngBgm');
  const rngSfx = $('rngSfx');
  if (rngBgm) rngBgm.value = String(Math.round(SETTINGS.bgmVol * 100));
  if ($('valBgm')) $('valBgm').textContent = `${Math.round(SETTINGS.bgmVol * 100)}%`;
  if (rngSfx) rngSfx.value = String(Math.round(SETTINGS.sfxVol * 100));
  if ($('valSfx')) $('valSfx').textContent = `${Math.round(SETTINGS.sfxVol * 100)}%`;
  if ($('chkHaptics')) $('chkHaptics').checked = !!SETTINGS.haptics;
  if ($('chkReduceShake')) $('chkReduceShake').checked = !!SETTINGS.reduceShake;
}

let _stampBusy = false;
let _verdictTimer = null;
let _phoneTypeTimer = null;
let _phoneFullText = '';
let _rushRemaining = 0;
let _rushUid = null;
let _toastTimer = null;
let _briefTimer = null;
let _lastStreakShown = 0;
let _lastReportUrl = '';
let _midReportMode = false;
let _bgmPausedByVis = false;
let _resetRunArmed = false;
let _resetAllArmed = false;
let _resetRunTimer = null;
let _resetAllTimer = null;

const $ = (id) => document.getElementById(id);

function persistMeta() {
  META = syncMetaFromState(META, S);
  saveMeta(META);
  S.metaBonuses = getMetaBonuses(META);
}

const renderer = new DeskRenderer(canvas, {
  onScanZone: (zone) => {
    const soul = getCurrentSoul(S);
    const res = recordMirrorScan(S, zone);
    if (res.anomalyTriggered) {
      $('toast').classList.remove('show');
      updateHud();
    } else if (res.fakePulseGlitch && soul && !soul._fakePulseWarned) {
      soul._fakePulseWarned = true;
      audio.fakePulseGlitch();
      updateHud();
    }
  },
  onLurkerFocus: (dt) => {
    const r = advanceLurkerFocus(S, dt);
    if (r.holdSec >= 0.25 && !r.revealed) {
      audio.lurkerTension();
    }
    if (r.newlyRevealed) {
      audio.lurkerReveal();
      triggerHaptic([20, 20, 40]);
      updateHud();
    }
  },
  onFakePulseGlitch: () => {
    audio.fakePulseGlitch();
  },
  onMirrorStart: () => {
    audio.mirrorStart();
    hideDayBriefing();
  },
  onMirrorFogged: (exhausted = false) => {
    audio.mirrorFogged();
    triggerHaptic([20, 20, 20]);
    showToast(
      exhausted ? '이 손님의 업경대 영력이 소진되었습니다! 현재 단서로 심판하세요' : '업경대에 김이 서렸습니다! 잠시 손을 떼세요',
      'bad',
    );
  },
  onAnomalyBell: (_kind, bellAllowed) => {
    if (bellAllowed) {
      audio.anomalyPing();
      triggerHaptic([10]);
    }
  },
  onZoneLock: () => {
    audio.zoneLock();
    triggerHaptic([4]);
  },
});

function clearToast() {
  clearTimeout(_toastTimer);
  _toastTimer = null;
  const el = $('toast');
  if (el) el.classList.remove('show');
}

function showToast(msg, tone = '', { belowPlacard = false, durationMs = 2200 } = {}) {
  const el = $('toast');
  el.textContent = msg;
  el.className = `toast show ${tone}${belowPlacard ? ' below-placard' : ''}`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), durationMs);
}

function hideDayBriefing() {
  clearTimeout(_briefTimer);
  $('dayBriefing').classList.remove('show');
}

function showDayBriefing(cfg = getDayConfig(S.day, S.mode || 'act1'), durationMs = 3600) {
  if (!cfg.briefing) return;
  if (S.mode === 'daily') {
    $('briefHdr').textContent = `오늘의 창구 (${S.dateKey || getTodayDateKey()})`;
  } else if (S.mode === 'act2') {
    $('briefHdr').textContent = cfg.isEndless
      ? `2막 야근 ${cfg.day}일 · ${cfg.title}`
      : `2막 D-${cfg.daysLeft} · ${cfg.day}일차 · ${cfg.title}`;
  } else {
    $('briefHdr').textContent = cfg.isEndless
      ? `${cfg.day}일차 야근 · ${cfg.title}`
      : `D-${cfg.daysLeft} · ${cfg.day}일차 · ${cfg.title}`;
  }
  $('briefTxt').textContent = cfg.briefing;
  $('dayBriefing').classList.add('show');
  clearTimeout(_briefTimer);
  _briefTimer = setTimeout(hideDayBriefing, durationMs);
}

function pulseInkpad() {
  const pad = $('inkpad');
  if (!pad) return;
  pad.classList.remove('dab');
  void pad.offsetWidth;
  pad.classList.add('dab');
  setTimeout(() => pad.classList.remove('dab'), 160);
}

function anyOverlayOpen() {
  return ['ovTitle', 'ovSummary', 'ovEnding', 'ovCodex', 'ovInspector', 'ovSettings', 'ovLedger', 'ovEdicts', 'ovNewspaper', 'ovPaywall'].some((id) => $(id).classList.contains('open'));
}

function updateSpiritHud() {
  const fill = $('spiritFill');
  const lbl = $('spiritLabel');
  if (!fill || !lbl) return;
  const r = renderer.getSpiritRatio();
  fill.style.width = `${Math.round(r * 100)}%`;
  const exhausted = !!renderer.spiritExhausted;
  fill.classList.toggle('fogged', renderer.fogged || exhausted);
  fill.classList.toggle('low', !renderer.fogged && !exhausted && r < 0.35);
  lbl.classList.toggle('fogged', renderer.fogged || exhausted);
  if (exhausted) {
    lbl.textContent = getLang() === 'en' ? 'EMPTY' : (getLang() === 'ja' ? '枯渇' : '소진');
  } else if (renderer.fogged) {
    lbl.textContent = getLang() === 'en' ? 'FOG' : (getLang() === 'ja' ? '曇り' : '김서림');
  } else if (renderer.spiritLimited) {
    const resPct = Math.round(renderer.getSpiritReserveRatio() * 100);
    lbl.textContent = resPct > 0 ? `${i18nT('spiritLabel')} ${resPct}%` : (getLang() === 'en' ? 'RES 0' : '예비0');
  } else {
    lbl.textContent = i18nT('spiritLabel');
  }
}

function refreshTitleButtons() {
  const mb = getMetaBonuses(META);
  const act2Btn = $('btnStartAct2');
  const act2Sub = $('act2SubTxt');
  if (act2Btn && act2Sub) {
    act2Btn.disabled = !mb.act2Unlocked;
    act2Sub.textContent = mb.act2Cleared
      ? 'S+ 제패 · 삼도천 대판관'
      : (mb.act2Unlocked ? '목표 3,400냥 · 하드' : i18nT('act2Locked'));
  }
  const todayKey = getTodayDateKey();
  const dailySub = $('dailyBestTxt');
  if (dailySub) {
    const rec = mb.dailyRecords?.[todayKey];
    dailySub.textContent = rec && rec.bestScore > 0
      ? `최고 ${rec.bestScore.toLocaleString()}점 · ${rec.bestAcc}%`
      : i18nT('dailySub');
  }
}

function syncPcSideDesk() {
  const edList = $('pcEdictList');
  const lgList = $('pcLedgerList');
  if (!edList || !lgList) return;
  const mode = S.mode || 'act1';
  const lang = getLang();
  const cfg = localizeDayCfg(getDayConfig(S.day, mode));
  if ($('pcDayChip')) {
    $('pcDayChip').textContent = mode === 'daily'
      ? (lang === 'en' ? 'TODAY' : (lang === 'ja' ? '今日' : '오늘'))
      : (cfg.isEndless ? `D+${S.day}` : `D-${cfg.daysLeft}`);
  }
  const wpList = Array.isArray(S.wantedPosters) && S.wantedPosters.length
    ? S.wantedPosters
    : (S.wantedPoster ? [S.wantedPoster] : []);
  const edicts = getActiveEdicts(S.day, mode, S.crackdownRegion, wpList).map(localizeEdict);
  edList.replaceChildren();
  for (const e of edicts) {
    const card = makeEl('div', `pc-card${e.isNew ? ' is-new' : ''}`);
    const top = makeEl('div', 'pc-card-top');
    top.appendChild(makeEl('span', '', `[${e.tag}] ${e.title}`));
    card.appendChild(top);
    card.appendChild(makeEl('div', '', e.desc));
    edList.appendChild(card);
  }
  const ledger = Array.isArray(S.dayLedger) ? S.dayLedger : [];
  if ($('pcLedgerCount')) $('pcLedgerCount').textContent = lang === 'en' ? `${ledger.length}` : `${ledger.length}${lang === 'ja' ? '名' : '명'}`;
  lgList.replaceChildren();
  if (!ledger.length) {
    lgList.appendChild(makeEl('div', 'pc-card', i18nT('pcEmptyLedger')));
  } else {
    for (const row of ledger) {
      const card = makeEl('div', 'pc-card');
      const top = makeEl('div', 'pc-card-top');
      const matchSoul = (S.queue || []).find((q) => q.surface?.sealCode === row.sealCode || q.surface?.name === row.name);
      const trRow = matchSoul ? localizeSoul(matchSoul) : null;
      top.appendChild(makeEl('span', '', `${trRow?.name || localizeFallbackName(row.name, row.sealCode)} (${row.age})`));
      top.appendChild(makeEl('span', 'ledger-code', `#${row.sealCode}`));
      card.appendChild(top);
      card.appendChild(makeEl('div', '', `${localizeRegion(row.region)} · ${localizeStatus(row.statusNote)}`));
      lgList.appendChild(card);
    }
  }
  const wSec = $('pcWantedSection');
  const wList = $('pcWantedList');
  if (wSec && wList) {
    if (wpList.length > 0) {
      wSec.style.display = 'flex';
      wList.replaceChildren();
      wpList.forEach((wp) => {
        const wc = makeEl('div', 'wanted-card');
        const body = makeEl('div', 'wanted-body');
        const img = makeEl('img', 'wanted-portrait');
        img.src = `./assets/char_${wp.archetype}_surface.webp`;
        img.alt = wp.alias;
        body.appendChild(img);
        const meta = makeEl('div', 'wanted-meta');
        const r1 = makeEl('div', '');
        r1.appendChild(makeEl('b', '', '가명'));
        r1.appendChild(document.createTextNode(wp.alias));
        const r2 = makeEl('div', '');
        r2.appendChild(makeEl('b', '', '특징'));
        r2.appendChild(document.createTextNode(wp.feature));
        meta.appendChild(r1);
        meta.appendChild(r2);
        body.appendChild(meta);
        wc.appendChild(body);
        wList.appendChild(wc);
      });
    } else {
      wSec.style.display = 'none';
    }
  }
}

function updateHud() {
  const mode = S.mode || 'act1';
  const langNow = getLang();
  const cfg = localizeDayCfg(getDayConfig(S.day, mode));
  const bp = getBailProgress(S);
  const soul = getCurrentSoul(S);
  const idx = Math.min(S.queue.length, S.queueIdx + (soul ? 1 : 0));

  const dayEl = $('hudDay');
  dayEl.classList.toggle('act2', mode === 'act2');
  dayEl.classList.toggle('daily', mode === 'daily');
  if (mode === 'daily') {
    dayEl.textContent = `${langNow === 'en' ? 'TODAY' : (langNow === 'ja' ? '今日' : '오늘')} · ${idx}/${S.queue.length || 7}`;
  } else if (mode === 'act2') {
    dayEl.textContent = cfg.isEndless
      ? `ACT2 ${S.day} · ${idx}/${S.queue.length || cfg.quota}`
      : `2막 D-${cfg.daysLeft} · ${idx}/${S.queue.length || cfg.quota}`;
  } else {
    dayEl.textContent = cfg.isEndless
      ? `D+${S.day} · ${idx}/${S.queue.length || cfg.quota}`
      : `D-${cfg.daysLeft} · ${langNow === 'en' ? `Day ${S.day}` : `${S.day}${langNow === 'ja' ? '日' : '일'}`} ${idx}/${S.queue.length || cfg.quota}`;
  }

  const trustEl = $('hudTrust');
  trustEl.replaceChildren();
  trustEl.setAttribute('aria-label', `신뢰 인장 ${S.trust}/${S.maxTrust}`);
  for (let i = 0; i < S.maxTrust; i++) {
    const pip = document.createElement('span');
    pip.className = `seal-pip${i < S.trust ? ' on' : ''}`;
    trustEl.appendChild(pip);
  }

  const pct = Math.round(bp.ratio * 100);
  const fillEl = $('bailFill');
  const bailLblEl = document.querySelector('.bail-label');
  const nyangEl = $('hudNyang');
  if (mode === 'daily') {
    const estScore = Math.max(0, S.nyang + S.totalCorrect * 50 + S.bestStreak * 15 - S.totalWrong * 60);
    if (bailLblEl) bailLblEl.textContent = `일일 ${S.dateKey || ''}`;
    fillEl.style.width = `${Math.max(4, Math.min(100, Math.round((idx / Math.max(1, S.queue.length || 7)) * 100)))}%`;
    fillEl.classList.remove('met');
    nyangEl.textContent = `${estScore.toLocaleString()}점 (예상)`;
    nyangEl.classList.remove('met');
  } else {
    if (bailLblEl) bailLblEl.textContent = mode === 'act2' ? i18nT('bailLabelAct2') : i18nT('bailLabel');
    fillEl.style.width = `${Math.max(2, pct)}%`;
    fillEl.classList.toggle('met', bp.met);
    nyangEl.textContent = `${S.nyang.toLocaleString()} / ${(bp.target || (mode === 'act2' ? ACT2_BAIL_TARGET : BAIL_TARGET)).toLocaleString()}${langNow === 'en' ? '' : (langNow === 'ja' ? '両' : '냥')}`;
    nyangEl.classList.toggle('met', bp.met);
  }

  const heatPct = Math.round(S.auditHeat * 100);
  const heatEl = $('hudHeat');
  if (heatPct > 0 && mode !== 'daily') {
    heatEl.style.display = 'inline-flex';
    heatEl.textContent = `${langNow === 'en' ? 'Audit' : (langNow === 'ja' ? '監査' : '감사')} ${heatPct}%`;
  } else {
    heatEl.style.display = 'none';
  }

  $('edictTag').textContent = mode === 'daily'
    ? '오늘'
    : (cfg.isEndless ? '야근' : (mode === 'act2' ? '2막' : `D-${cfg.daysLeft}`));
  const wpCount = Array.isArray(S.wantedPosters) ? S.wantedPosters.length : (S.wantedPoster ? 1 : 0);
  const edExtras = [];
  if (S.crackdownRegion) edExtras.push(`${langNow === 'en' ? 'Chk' : (langNow === 'ja' ? '取締' : '단속')}:${localizeRegion(S.crackdownRegion)}`);
  if (wpCount > 0) edExtras.push(wpCount >= 2 ? `${langNow === 'en' ? 'Wanted' : (langNow === 'ja' ? '手配' : '수배전단')} ${wpCount}` : (langNow === 'en' ? 'Wanted' : (langNow === 'ja' ? '手配' : '수배전단')));
  const edSuffix = edExtras.length ? ` · ${edExtras.join(' · ')}` : ` — ${cfg.shortRule}`;
  $('edictTxt').textContent = `${cfg.title}${edSuffix}`;

  const streakEl = $('hudStreak');
  if (streakEl) {
    const st = S.streak || 0;
    const showSt = st >= 2 && S.phase === 'playing' && !$('phoneSlip')?.classList.contains('open');
    streakEl.classList.toggle('show', showSt);
    streakEl.classList.toggle('hot', st >= 3 && st < 6);
    streakEl.classList.toggle('fire', st >= 6);
    streakEl.textContent = `연속 ${st}`;
    if (showSt && st > _lastStreakShown) {
      streakEl.classList.remove('pop');
      void streakEl.offsetWidth;
      streakEl.classList.add('pop');
    }
    _lastStreakShown = st;
  }

  const hideTutBribe = soul?.isTutorial && !soul.scan.face;
  const bribeEl = $('bribeBanner');
  const stageEl = document.querySelector('.stage-wrap');
  if (soul && soul.bribe && soul.bribe.decided === null && !_stampBusy && S.phase === 'playing' && !hideTutBribe) {
    const trBribe = localizeSoul(soul);
    $('bribeTitle').textContent = langNow === 'en'
      ? `Bribe (+${soul.bribe.amount} · Audit +${Math.round(soul.bribe.risk * 100)}%)`
      : (langNow === 'ja'
        ? `賄賂封筒 (+${soul.bribe.amount}両 · 監査 +${Math.round(soul.bribe.risk * 100)}%)`
        : `노잣돈 봉투 (+${soul.bribe.amount}냥 · 감사위험 +${Math.round(soul.bribe.risk * 100)}%)`);
    $('bribePitch').textContent = trBribe?.bribePitch || soul.bribe.pitch;
    $('btnBribeAccept').textContent = i18nT('bribeAccept');
    $('btnBribeRefuse').textContent = i18nT('bribeRefuse');
    bribeEl.classList.add('open');
    if (stageEl) stageEl.classList.add('has-bribe');
  } else {
    bribeEl.classList.remove('open');
    if (stageEl) stageEl.classList.remove('has-bribe');
  }

  const iBtn = $('btnInterrogate');
  const lBtn = $('btnLedger');
  const pBtn = $('btnPhone');
  const maxI = soul?.maxInterrogations || 1;
  const cntI = soul?.interrogateCount || 0;
  const canUseTool = !!soul && !_stampBusy && S.phase === 'playing';
  const canInterrogate = canUseTool && cntI < maxI;
  iBtn.disabled = !canInterrogate;
  if (!soul || cntI >= maxI) iBtn.textContent = langNow === 'en' ? 'Done' : (langNow === 'ja' ? '済' : '추궁끝');
  else if (maxI >= 2) iBtn.textContent = `${i18nT('btnInterrogate')}${cntI + 1}`;
  else iBtn.textContent = i18nT('btnInterrogate');
  if (lBtn) {
    lBtn.disabled = !canUseTool;
    lBtn.classList.toggle('checked', !!soul?.ledgerChecked);
    lBtn.textContent = wpCount > 0
      ? (soul?.wantedChecked ? `${i18nT('btnLedger')}✓` : (wpCount >= 2 ? `${i18nT('btnLedger')}·2` : i18nT('btnLedger')))
      : (soul?.ledgerChecked ? `${i18nT('btnLedger')}✓` : i18nT('btnLedger'));
  }
  if (pBtn) {
    pBtn.disabled = !canUseTool;
    pBtn.classList.toggle('checked', !!soul?.phoneCalled);
    pBtn.textContent = soul?.phoneCalled ? (langNow === 'en' ? 'Log' : (langNow === 'ja' ? '録音' : '녹취')) : i18nT('btnPhone');
  }

  const stampDisabled = _stampBusy || S.phase !== 'playing' || !soul;
  $('btnHell').disabled = stampDisabled;
  $('btnReinc').disabled = stampDisabled;
  $('btnLiving').disabled = stampDisabled;
  $('btnHell').classList.toggle('tutorial-focus', !!soul?.isTutorial && !!soul.scan.face && !stampDisabled);

  $('btnMute').textContent = audio.muted ? (langNow === 'en' ? 'OFF' : (langNow === 'ja' ? '消' : '무')) : (langNow === 'en' ? 'SFX' : (langNow === 'ja' ? '音' : '음'));
  updateSpiritHud();
  syncPcSideDesk();
}

function openOverlay(id) {
  ['ovTitle', 'ovSummary', 'ovEnding', 'ovCodex', 'ovInspector', 'ovSettings', 'ovLedger', 'ovEdicts', 'ovNewspaper', 'ovPaywall'].forEach((k) => {
    $(k).classList.toggle('open', k === id);
  });
}

function closeOverlays() {
  ['ovTitle', 'ovSummary', 'ovEnding', 'ovCodex', 'ovInspector', 'ovSettings', 'ovLedger', 'ovEdicts', 'ovNewspaper', 'ovPaywall'].forEach((k) => {
    $(k).classList.remove('open');
  });
}

function openPaywallModal() {
  hideDayBriefing();
  hidePhoneSlip();
  hideInterrogatePop();
  trackFunnelEvent('paywall_open');
  const statsEl = $('paywallStats');
  if (statsEl) {
    statsEl.replaceChildren();
    const mk = (k, v) => {
      const box = makeEl('div', 'paywall-stat');
      box.appendChild(makeEl('div', 'paywall-stat-k', k));
      box.appendChild(makeEl('div', 'paywall-stat-v', v));
      return box;
    };
    statsEl.appendChild(mk('판정 정확도', `${getAccuracy(S)}%`));
    statsEl.appendChild(mk('최고 연속', `${S.bestStreak || 0}명`));
    statsEl.appendChild(mk('먹튀 검거', `${S.doubleCrosses || 0}회`));
  }
  const preBtn = $('btnPwPreorder');
  if (preBtn) {
    const done = isPreorderChecked();
    preBtn.textContent = done ? `✓ ${i18nT('paywallNow')} ✓` : i18nT('paywallPreorder');
    preBtn.disabled = false;
  }
  openOverlay('ovPaywall');
}

function openNewspaperModal() {
  const np = S.lastNewspaper;
  if (!np) return false;
  hideDayBriefing();
  hidePhoneSlip();
  hideInterrogatePop();
  audio.unlock();
  audio.newspaperOpen();
  triggerHaptic([14, 20]);
  $('newsMeta').textContent = `제${np.issueNo}호 · ${np.dateLabel}`;
  $('newsBanner').textContent = np.banner;
  $('newsHeadline').textContent = np.headline;
  $('newsLead').textContent = np.lead;
  const subsEl = $('newsSubs');
  subsEl.replaceChildren();
  for (const sTxt of (np.subItems || [])) {
    subsEl.appendChild(makeEl('div', 'news-sub-row', sTxt));
  }
  openOverlay('ovNewspaper');
  return true;
}

function finishPhoneTypewriter() {
  clearInterval(_phoneTypeTimer);
  _phoneTypeTimer = null;
  if (_phoneFullText && $('phoneSlipTxt')) {
    $('phoneSlipTxt').textContent = _phoneFullText;
  }
}

function hidePhoneSlip() {
  clearInterval(_phoneTypeTimer);
  _phoneTypeTimer = null;
  _phoneFullText = '';
  const slip = $('phoneSlip');
  if (slip) slip.classList.remove('open');
  renderer.setPhoneOpen(false);
  updateHud();
}

function hideInterrogatePop() {
  const pop = $('interrogatePop');
  if (pop) pop.classList.remove('open');
}

function openEdictsModal() {
  hideDayBriefing();
  hideInterrogatePop();
  audio.unlock();
  audio.ledgerFlip();
  const mode = S.mode || 'act1';
  const edicts = getActiveEdicts(S.day, mode, S.crackdownRegion, S.wantedPosters?.length ? S.wantedPosters : S.wantedPoster);
  const chipsEl = $('edictSummaryChips');
  chipsEl.replaceChildren();
  if (S.crackdownRegion) {
    chipsEl.appendChild(makeEl('div', 'edict-chip', `특별 단속 지역: [${S.crackdownRegion}] — 이승전화 필수 (미확인 -30냥)`));
  }
  const wpList = Array.isArray(S.wantedPosters) && S.wantedPosters.length ? S.wantedPosters : (S.wantedPoster ? [S.wantedPoster] : []);
  if (wpList.length > 0) {
    const names = wpList.map((wp) => `${wp.alias}(${wp.feature})`).join(' · ');
    chipsEl.appendChild(makeEl('div', 'edict-chip jade', `수배 전단 ${wpList.length}장 발령: ${names} — 검거 +35냥`));
  }
  const listEl = $('edictList');
  listEl.replaceChildren();
  for (const e of edicts) {
    const item = makeEl('div', `edict-item${e.isNew ? ' is-new' : ''}`);
    const top = makeEl('div', 'edict-item-top');
    top.appendChild(makeEl('span', '', `[${e.tag}] ${e.title}`));
    if (e.isNew) top.appendChild(makeEl('span', 'edict-new-badge', '오늘 추가'));
    item.appendChild(top);
    item.appendChild(makeEl('div', '', e.desc));
    listEl.appendChild(item);
  }
  openOverlay('ovEdicts');
}

function renderWantedPane() {
  const pane = $('wantedPane');
  if (!pane) return;
  pane.replaceChildren();
  const posters = Array.isArray(S.wantedPosters) && S.wantedPosters.length
    ? S.wantedPosters
    : (S.wantedPoster ? [S.wantedPoster] : []);
  if (!posters.length) {
    pane.appendChild(makeEl('div', 'setting-desc', '오늘 발령된 A급 수배 전단이 없습니다. (1막 4일차+ · 2막 · 오늘의 창구에서 발령)'));
    return;
  }
  const scrollWrap = makeEl('div', 'wanted-scroll');
  posters.forEach((wp, idx) => {
    const card = makeEl('div', 'wanted-card');
    const hdr = makeEl('div', 'wanted-hdr');
    hdr.appendChild(makeEl('span', 'wanted-stamp', posters.length >= 2 ? `긴급 수배 ${idx + 1}/${posters.length}` : '긴급 수배 전단'));
    hdr.appendChild(makeEl('span', 'wanted-bounty', `검거 +${wp.bounty}냥`));
    card.appendChild(hdr);

    const body = makeEl('div', 'wanted-body');
    const img = makeEl('img', 'wanted-portrait');
    img.src = `./assets/char_${wp.archetype}_surface.webp`;
    img.alt = `수배범 ${wp.alias}`;
    body.appendChild(img);

    const meta = makeEl('div', 'wanted-meta');
    const rowName = makeEl('div', '');
    rowName.appendChild(makeEl('b', '', '가명'));
    rowName.appendChild(document.createTextNode(wp.alias));
    meta.appendChild(rowName);

    const rowFeat = makeEl('div', '');
    rowFeat.appendChild(makeEl('b', '', '특징'));
    rowFeat.appendChild(document.createTextNode(wp.feature));
    meta.appendChild(rowFeat);

    const rowCrime = makeEl('div', '');
    rowCrime.appendChild(makeEl('b', '', '죄목'));
    rowCrime.appendChild(document.createTextNode(wp.crime));
    meta.appendChild(rowCrime);
    body.appendChild(meta);
    card.appendChild(body);

    if (idx === posters.length - 1) {
      card.appendChild(makeEl('div', 'setting-desc', '명부·관인·심박이 모두 완벽해도 위 초상과 특징이 창구 앞 손님과 같으면 지옥행 도장을 찍으세요.'));
    }
    scrollWrap.appendChild(card);
  });
  pane.appendChild(scrollWrap);
}

function switchLedgerTab(tabName) {
  const isWanted = tabName === 'wanted';
  $('tabLedger').classList.toggle('active', !isWanted);
  $('tabWanted').classList.toggle('active', isWanted);
  $('tabWanted').classList.toggle('has-wanted', !!S.wantedPoster && !isWanted);
  $('ledgerPane').style.display = isWanted ? 'none' : 'flex';
  $('wantedPane').style.display = isWanted ? 'flex' : 'none';
  if (isWanted) {
    inspectWantedPoster(S);
    renderWantedPane();
    saveGame(S);
    updateHud();
  }
}

function openLedgerModal(initialTab = 'ledger') {
  if (_stampBusy || S.phase !== 'playing') return;
  const soul = getCurrentSoul(S);
  if (!soul) return;
  hideDayBriefing();
  hideInterrogatePop();
  audio.unlock();
  audio.ledgerFlip();
  triggerHaptic([8]);
  const res = inspectLedger(S);
  const curEl = $('ledgerCurrentPass');
  curEl.replaceChildren();
  const p = res.currentPass;
  if (p) {
    const trCur = localizeSoul(soul);
    curEl.appendChild(makeEl('b', '', getLang() === 'en' ? 'PASS' : (getLang() === 'ja' ? '通行証' : '현재 통행증')));
    curEl.appendChild(document.createTextNode(`${trCur?.name || p.name} (${p.age}) · [${trCur?.region || p.region}] · #${p.sealCode} · ${trCur?.cause || p.cause}`));
  }
  const listEl = $('ledgerList');
  listEl.replaceChildren();
  if (!res.ledger.length) {
    listEl.appendChild(makeEl('div', 'ledger-row-sub', '오늘 사망 예정 명부가 비어 있습니다.'));
  } else {
    for (const row of res.ledger) {
      const card = makeEl('div', 'ledger-row');
      const top = makeEl('div', 'ledger-row-top');
      const matchS = (S.queue || []).find((q) => q.surface?.sealCode === row.sealCode || q.surface?.name === row.name);
      const trR = matchS ? localizeSoul(matchS) : null;
      top.appendChild(makeEl('span', '', `${trR?.name || localizeFallbackName(row.name, row.sealCode)} (${row.age}) · ${localizeRegion(row.region)}`));
      top.appendChild(makeEl('span', 'ledger-code', `#${row.sealCode}`));
      card.appendChild(top);
      card.appendChild(makeEl('div', 'ledger-row-sub', `${localizeStatus(row.statusNote)} · ${trR?.cause || row.cause}`));
      listEl.appendChild(card);
    }
  }
  renderWantedPane();
  switchLedgerTab(initialTab);
  saveGame(S);
  updateHud();
  openOverlay('ovLedger');
}

function handlePhoneCall() {
  if (_stampBusy || S.phase !== 'playing') return;
  const soul = getCurrentSoul(S);
  if (!soul) return;
  hideDayBriefing();
  hideInterrogatePop();
  $('toast').classList.remove('show');
  audio.unlock();
  const res = callMortalPhone(S);
  if (!res.ok) return;
  const trCall = localizeSoul(soul);
  const calleeDisp = trCall?.callee || res.callee;
  const lineDisp = trCall?.line || res.line;
  const fullLine = `"${lineDisp}"`;
  _phoneFullText = fullLine;
  clearInterval(_phoneTypeTimer);
  $('phoneSlipHdr').textContent = `${i18nT('phoneHdrPrefix')}${calleeDisp}`;
  $('phoneSlip').classList.add('open');
  renderer.setPhoneOpen(true);

  if (!res.alreadyCalled) {
    audio.phoneCall();
    triggerHaptic([14, 24, 14]);
    let pos = 0;
    $('phoneSlipTxt').textContent = '';
    const reduce = !!SETTINGS.reduceShake;
    if (reduce) {
      $('phoneSlipTxt').textContent = fullLine;
    } else {
      _phoneTypeTimer = setInterval(() => {
        pos = Math.min(fullLine.length, pos + 2);
        $('phoneSlipTxt').textContent = fullLine.slice(0, pos);
        if (pos % 4 === 0) audio.phoneTypeTick();
        if (pos >= fullLine.length) {
          clearInterval(_phoneTypeTimer);
          _phoneTypeTimer = null;
        }
      }, 24);
    }
  } else {
    audio.ledgerFlip();
    $('phoneSlipTxt').textContent = fullLine;
  }
  saveGame(S);
  updateHud();
}

function openSettingsModal() {
  applySettings();
  openOverlay('ovSettings');
}

function openInspectorModal(kind = 'day5') {
  const isDay6 = kind === 'day6_chain';
  const ev = isDay6 ? getDay6ChainEvent(S) : getInspectorEvent(S);
  $('insTitle').textContent = ev.title;
  if ($('insTag')) $('insTag').textContent = isDay6 ? '6일차 연작' : '5일차 돌발';
  $('insSpeech').textContent = ev.speech;
  const wrap = $('insChoices');
  wrap.replaceChildren();
  for (const ch of ev.choices) {
    const btn = document.createElement('button');
    const isGood = ch.id === 'reward' || ch.id === 'use_pardon' || ch.id === 'chain3_reward';
    btn.className = isGood ? 'btn-primary' : 'btn-secondary';
    btn.style.fontSize = '12.5px';
    btn.style.padding = '10px 12px';
    btn.textContent = ch.label;
    btn.onclick = () => {
      const res = isDay6 ? resolveDay6ChainEvent(S, ch.id) : resolveInspectorEvent(S, ch.id);
      if (isGood) audio.judgeOk();
      else audio.stampSlam('hell');
      saveGame(S);
      closeOverlays();
      showToast(res.msg, res.trustDelta < 0 ? 'bad' : 'good');
      if (res.ending) {
        persistMeta();
        renderReportCard(false);
      } else {
        loadCurrentSoulToCanvas({ skipInspector: true });
        updateHud();
      }
    };
    wrap.appendChild(btn);
  }
  audio.inspectorFanfare();
  openOverlay('ovInspector');
}

function loadCurrentSoulToCanvas({ skipInspector = false } = {}) {
  hidePhoneSlip();
  hideInterrogatePop();
  if (!skipInspector && shouldTriggerInspector(S)) {
    openInspectorModal('day5');
    return;
  }
  if (!skipInspector && shouldTriggerDay6Chain(S)) {
    openInspectorModal('day6_chain');
    return;
  }
  const soul = getCurrentSoul(S);
  if (!soul) {
    _rushRemaining = 0;
    _rushUid = null;
    renderer.setSoul(null);
    return;
  }
  const bp = getBailProgress(S);
  _rushRemaining = soul.rushTimerSec || 0;
  _rushUid = soul.rushTimerSec > 0 ? soul.uid : null;
  audio.resetRushTick();
  renderer.setSoul(soul, {
    day: S.day,
    mode: S.mode || 'act1',
    bailTarget: bp.target || (S.mode === 'act2' ? ACT2_BAIL_TARGET : BAIL_TARGET),
    mirrorRadius: getMirrorRadius(S),
    truthBellLv: S.upgrades.truth_bell || 0,
    divineInkLv: S.upgrades.divine_ink || 0,
    bailRatio: bp.ratio,
    spiritStats: getMirrorSpiritStats(S),
  });
  renderer.setRushRemaining(_rushRemaining);
  if (soul.id === 'sp_blood_tyrant_true') {
    hideDayBriefing();
    audio.bossEnter();
    showToast('최종 보스 흑천마 진체! 잠복+이중위조 · 3단 추궁 가능', 'bad', { belowPlacard: true });
  } else if (soul.isBoss) {
    hideDayBriefing();
    audio.bossEnter();
    showToast('최종 손님 흑천마! 영력 소모 증가 (2차 추궁 가능)', 'bad', { belowPlacard: true });
  } else {
    audio.bellEnter();
    if (soul.rushTimerSec > 0) {
      hideDayBriefing();
      showToast(`긴급 민원! ${soul.rushTimerSec}초 안에 심판 시 +20냥`, 'bad', { belowPlacard: true });
    }
    if (!META.seenGuides || typeof META.seenGuides !== 'object') {
      META.seenGuides = { lurker: false, fakePulse: false, wrongedSpirit: false, possessedLiving: false, wantedCulprit: false };
    }
    if (soul.wantedCulprit && !META.seenGuides.wantedCulprit) {
      META.seenGuides.wantedCulprit = true;
      saveMeta(META);
      $('briefHdr').textContent = '첫 조우 안내 · A급 수배 전단';
      $('briefTxt').textContent = '4일차부터 명부까지 완벽 위조한 탈옥 악귀가 섞입니다. [명부→수배 전단]의 초상과 특징을 대조해 잡으세요!';
      $('dayBriefing').classList.add('show');
      clearTimeout(_briefTimer);
      _briefTimer = setTimeout(hideDayBriefing, 5600);
    } else if (soul.wrongedSpirit && !META.seenGuides.wrongedSpirit) {
      META.seenGuides.wrongedSpirit = true;
      saveMeta(META);
      $('briefHdr').textContent = '첫 조우 안내 · 억울한 원귀';
      $('briefTxt').textContent = '얼굴이 악귀처럼 변이돼도 죄 없는 피해자일 수 있습니다. [명부]와 [전화]로 무죄 확인 후 [환생] 도장을 찍으세요!';
      $('dayBriefing').classList.add('show');
      clearTimeout(_briefTimer);
      _briefTimer = setTimeout(hideDayBriefing, 5600);
    } else if (soul.possessedLiving && !META.seenGuides.possessedLiving) {
      META.seenGuides.possessedLiving = true;
      saveMeta(META);
      $('briefHdr').textContent = '첫 조우 안내 · 육신 빙의 악귀';
      $('briefTxt').textContent = '심박이 66~84 BPM으로 정상처럼 뛰어도 [명부] 사망 확정 · [전화] 시체 실종이면 빙의 악귀입니다!';
      $('dayBriefing').classList.add('show');
      clearTimeout(_briefTimer);
      _briefTimer = setTimeout(hideDayBriefing, 5600);
    } else if (soul.lurkerDemon && !META.seenGuides.lurker) {
      META.seenGuides.lurker = true;
      saveMeta(META);
      $('briefHdr').textContent = '첫 조우 안내 · 잠복 악귀';
      $('briefTxt').textContent = '잠깐 스치면 정상 얼굴로 숨습니다. 얼굴에 거울을 0.9초 이상 꾹 대거나 [추궁하기]를 누르세요!';
      $('dayBriefing').classList.add('show');
      clearTimeout(_briefTimer);
      _briefTimer = setTimeout(hideDayBriefing, 5500);
    } else if (soul.fakePulse && !META.seenGuides.fakePulse) {
      META.seenGuides.fakePulse = true;
      saveMeta(META);
      $('briefHdr').textContent = '첫 조우 안내 · 가짜 심박';
      $('briefTxt').textContent = '심전도가 140 BPM 이상 폭주하거나 불규칙하게 끊기면 가짜 심박입니다. 얼굴이나 추궁으로 확인하세요!';
      $('dayBriefing').classList.add('show');
      clearTimeout(_briefTimer);
      _briefTimer = setTimeout(hideDayBriefing, 5500);
    }
  }
}

function renderSummary() {
  const ds = S.dayStats;
  const bp = getBailProgress(S);
  const isAct2 = S.mode === 'act2';
  const nextDaysLeft = Math.max(0, TOTAL_DAYS - S.day);

  $('sumTitle').textContent = `${isAct2 ? '2막 ' : ''}${S.day}일차 마감 정산`;
  $('sumDaysLeft').textContent = S.day < TOTAL_DAYS ? `귀환 마감 D-${nextDaysLeft}` : '최종 평가';
  $('sumBailText').textContent = bp.met
    ? `${S.nyang.toLocaleString()} / ${bp.target.toLocaleString()}냥 (달성!)`
    : `${S.nyang.toLocaleString()} / ${bp.target.toLocaleString()}냥 (${bp.remaining.toLocaleString()}냥 남음)`;
  const sumFill = $('sumBailFill');
  sumFill.style.width = `${Math.max(2, Math.round(bp.ratio * 100))}%`;
  sumFill.classList.toggle('met', bp.met);

  const net = ds.payEarned + ds.bribeEarned + ds.integrityEarned;
  const sumGrid = $('sumGrid');
  sumGrid.replaceChildren();
  const makeSumBox = (k, v, color = '') => {
    const box = makeEl('div', 'sum-box');
    box.appendChild(makeEl('div', 'sum-k', k));
    const val = makeEl('div', 'sum-v', v);
    if (color) val.style.color = color;
    box.appendChild(val);
    return box;
  };
  sumGrid.appendChild(makeSumBox('정답 / 오판', `${ds.correct} / ${ds.wrong}`));
  sumGrid.appendChild(makeSumBox('오늘 순수입', `${net >= 0 ? '+' : ''}${net}냥`, net >= 0 ? 'var(--jade)' : 'var(--seal-red)'));
  sumGrid.appendChild(makeSumBox('누적 정확도', `${getAccuracy(S)}%`));
  sumGrid.appendChild(makeSumBox('감식 / 추궁', `${S.scanVerifiedCount || 0} / ${S.totalInterrogations || 0}`));

  const audEl = $('sumAudit');
  const dayMistake = ds.wrong > 0
    ? (S.mistakes || []).find((m) => m.day === S.day && m.clue)
    : null;
  const reviewTxt = dayMistake ? `복기: [${dayMistake.name}] ${dayMistake.clue}` : '';
  const parts = [ds.auditMsg, ds.cleanMsg, reviewTxt].filter(Boolean);
  if (parts.length > 0) {
    audEl.style.display = 'block';
    const isWarn = ds.auditCaught || (!!reviewTxt && !ds.auditMsg && !ds.cleanMsg);
    audEl.className = `audit-box${isWarn ? '' : ' ok'}`;
    audEl.textContent = parts.join(' · ');
  } else {
    audEl.style.display = 'none';
  }

  const upList = $('upList');
  upList.replaceChildren();
  for (const up of UPGRADES) {
    const lv = S.upgrades[up.id] || 0;
    const isMax = lv >= up.maxLv;
    const cost = isMax ? 0 : up.costs[lv];
    const row = makeEl('div', 'up-row');
    const info = makeEl('div', 'up-info');
    const nameEl = makeEl('div', 'up-name', `${up.name} `);
    nameEl.appendChild(makeEl('span', '', `Lv.${lv}/${up.maxLv} (${up.statText(lv)})`));
    info.appendChild(nameEl);
    info.appendChild(makeEl('div', 'up-desc', up.desc));
    row.appendChild(info);
    const btn = makeEl('button', 'up-btn', isMax ? 'MAX' : `${cost}냥`);
    btn.disabled = isMax || S.nyang < cost;
    btn.onclick = () => {
      const r = buyUpgrade(S, up.id);
      if (r.ok) {
        audio.bribeClink();
        saveGame(S);
        showToast(`${up.name} Lv.${r.newLv} 장착 완료`, 'good');
        updateHud();
        renderSummary();
      }
    };
    row.appendChild(btn);
    upList.appendChild(row);
  }
  const demoGateNext = (S.mode || 'act1') === 'act1' && !isFullUnlocked() && S.day === DEMO_MAX_DAY;
  $('btnNextDay').textContent = demoGateNext
    ? '정식판 예고 보기 (4~10일차)'
    : (S.day === TOTAL_DAYS ? '최종 평가 확인' : `${S.day + 1}일차 출근`);
  openOverlay('ovSummary');
}

function renderReportCard(isMidPreview = false) {
  _midReportMode = isMidPreview;
  if (!isMidPreview) {
    persistMeta();
    saveGame(S);
  }
  const url = generateReportCardDataUrl(S, isMidPreview);
  _lastReportUrl = url;
  $('reportPreview').src = url;

  const epiEl = $('endingEpilogue');
  const act2EndBtn = $('btnEnterAct2');
  const mb = getMetaBonuses(META);
  if (isMidPreview) {
    $('endTitle').textContent = `${S.mode === 'act2' ? '2막 ' : ''}${S.day}일차 중간 시말서`;
    $('btnCloseReport').style.display = 'inline-flex';
    $('btnEndless').style.display = 'none';
    if (act2EndBtn) act2EndBtn.style.display = 'none';
    epiEl.style.display = 'none';
    epiEl.replaceChildren();
  } else if (S.mode === 'daily') {
    const info = getEndingInfo('daily_done');
    const rec = mb.dailyRecords?.[String(S.dateKey || '')];
    $('endTitle').textContent = `오늘의 창구 (${S.dateKey || ''})`;
    $('btnCloseReport').style.display = 'none';
    $('btnEndless').style.display = 'none';
    if (act2EndBtn) act2EndBtn.style.display = mb.act2Unlocked ? 'block' : 'none';
    epiEl.replaceChildren();
    const row = makeEl('div', 'epi-row');
    row.appendChild(makeEl('span', 'epi-beat', '기록'));
    const body = makeEl('div', 'epi-body');
    body.appendChild(makeEl('b', '', info.title));
    body.appendChild(document.createTextNode(
      `오늘 점수 ${(S.dailyScore || 0).toLocaleString()}점 · 최고 ${(rec?.bestScore || S.dailyScore || 0).toLocaleString()}점 (정확도 ${getAccuracy(S)}%)`,
    ));
    row.appendChild(body);
    epiEl.appendChild(row);
    epiEl.style.display = 'flex';
  } else {
    const endingId = S.ending || 'permanent';
    const info = getEndingInfo(endingId);
    $('endTitle').textContent = info.title;
    $('btnCloseReport').style.display = 'none';
    $('btnEndless').style.display = S.endlessUnlocked ? 'block' : 'none';
    if (act2EndBtn) {
      act2EndBtn.style.display = (S.mode !== 'act2' && mb.act2Unlocked) ? 'block' : 'none';
    }
    const cuts = ENDING_EPILOGUES[endingId] || ENDING_EPILOGUES.permanent;
    epiEl.replaceChildren();
    for (const c of cuts) {
      const row = makeEl('div', 'epi-row');
      row.appendChild(makeEl('span', 'epi-beat', c.beat));
      const body = makeEl('div', 'epi-body');
      body.appendChild(makeEl('b', '', c.title));
      body.appendChild(document.createTextNode(c.text));
      row.appendChild(body);
      epiEl.appendChild(row);
    }
    epiEl.style.display = 'flex';
  }
  refreshTitleButtons();
  openOverlay('ovEnding');
}

function renderCodex() {
  persistMeta();
  const mb = getMetaBonuses(META);
  const metaEl = $('codexMeta');
  metaEl.replaceChildren();
  const hdr = makeEl('div', 'meta-hdr');
  hdr.appendChild(makeEl('span', '', `도감 ${mb.discoveredCount}/20 · 엔딩 ${mb.endingsCount}/6`));
  const titleSpan = makeEl('span', '', `칭호: ${mb.title}`);
  titleSpan.style.color = 'var(--jade)';
  titleSpan.style.fontFamily = 'var(--font-serif)';
  hdr.appendChild(titleSpan);
  metaEl.appendChild(hdr);

  const chips = makeEl('div', 'meta-chips');
  for (const r of CODEX_REWARDS) {
    const chip = makeEl(
      'div',
      `meta-chip${mb.discoveredCount >= r.count ? ' unlocked' : ''}`,
      `${r.count}명 · ${r.title} (${r.perk})`,
    );
    chips.appendChild(chip);
  }
  metaEl.appendChild(chips);

  const list = $('codexList');
  list.replaceChildren();
  for (const sp of SPECIAL_SOULS) {
    const found = META.discoveredIds.includes(sp.id) || S.discoveredIds.includes(sp.id);
    const row = makeEl('div', `codex-row${found ? '' : ' locked'}`);
    if (found) {
      row.appendChild(makeEl('b', '', `${sp.name} (${sp.age}세)`));
      row.appendChild(document.createTextNode(` · ${sp.revealTag}`));
      const causeDiv = makeEl('div', '', sp.cause);
      causeDiv.style.fontSize = '10px';
      causeDiv.style.color = 'var(--wood-border)';
      causeDiv.style.marginTop = '2px';
      row.appendChild(causeDiv);
    } else {
      row.textContent = `??? (출근 ${sp.minDay}일차+ 등장 · 미발견 특수 망자)`;
    }
    list.appendChild(row);
  }
  openOverlay('ovCodex');
}

function toggleInterrogatePop() {
  if (_stampBusy || S.phase !== 'playing') return;
  const soul = getCurrentSoul(S);
  if (!soul) return;
  const maxI = soul.maxInterrogations || 1;
  if ((soul.interrogateCount || 0) >= maxI) return;
  hideDayBriefing();
  hidePhoneSlip();
  $('interrogatePop').classList.toggle('open');
}

function handleInterrogate(evidenceType = null) {
  if (_stampBusy || S.phase !== 'playing') return;
  hideDayBriefing();
  hideInterrogatePop();
  audio.unlock();
  const r = interrogateSoul(S, evidenceType);
  if (!r.ok) return;
  if (r.lurkerExposed) {
    audio.lurkerReveal();
    triggerHaptic([20, 20, 40]);
  } else if (evidenceType && r.targetedHit) {
    audio.interrogateHit();
    triggerHaptic([16, 18, 16]);
  } else {
    audio.interrogateTap();
    triggerHaptic([10]);
  }
  renderer.triggerInterrogateReaction(r.isGuilty, !!(evidenceType && r.targetedHit));
  const soul = getCurrentSoul(S);
  const lang = getLang();
  const trSoul = localizeSoul(soul);
  if (!soul?.isTutorial) {
    const tag = evidenceType ? (r.targetedHit ? (lang === 'en' ? '[HIT!] ' : (lang === 'ja' ? '[的中!] ' : '[정타!] ')) : (lang === 'en' ? '[MISS] ' : (lang === 'ja' ? '[外れ] ' : '[헛짚음] '))) : '';
    const qDisp = trSoul?.q || r.question;
    showToast(`${tag}(${r.stage}/${r.maxStage}): "${qDisp}"`, r.targetedHit && evidenceType ? 'good' : '', { belowPlacard: true, durationMs: 2800 });
  }
  saveGame(S);
  updateHud();
}

function triggerRushTimeout() {
  if (_stampBusy || S.phase !== 'playing') return;
  const res = timeoutRushSoul(S);
  if (!res.ok) return;
  _stampBusy = true;
  _rushRemaining = 0;
  renderer.setRushRemaining(0);
  renderer.triggerTimeoutCutin();
  audio.judgeWrong();
  triggerHaptic([35, 30, 50]);
  showToast(res.note, 'bad');
  saveGame(S);
  updateHud();
  clearTimeout(_verdictTimer);
  _verdictTimer = setTimeout(() => {
    _verdictTimer = null;
    _stampBusy = false;
    if (res.ending) {
      audio.dayClear();
      renderReportCard(false);
    } else if (res.dayFinished) {
      audio.dayClear();
      renderSummary();
    } else {
      loadCurrentSoulToCanvas();
      updateHud();
    }
  }, 980);
}

function handleVerdict(verdictId, { force = false } = {}) {
  if (_stampBusy || S.phase !== 'playing') return;
  const soul = getCurrentSoul(S);
  if (!soul) return;

  if (!force && !soul.scan.everScanned && !soul._unscannedWarned) {
    soul._unscannedWarned = true;
    audio.mirrorStart();
    renderer.pulseMirrorHint();
    showToast('증거 미확인! 거울로 비추면 감식 수당 ×1.25 (재탭 시 바로 심판)', 'bad');
    return;
  }

  hideDayBriefing();
  hidePhoneSlip();
  hideInterrogatePop();
  pulseInkpad();
  audio.unlock();
  const res = submitVerdict(S, verdictId, { rushRemainingSec: _rushRemaining });
  if (!res.ok) return;

  _stampBusy = true;
  _rushRemaining = 0;
  renderer.setRushRemaining(0);
  persistMeta();
  updateHud();
  audio.stampSlam(verdictId);
  triggerHaptic(res.outcome === 'wrong' ? [35, 30, 50] : [18]);

  let rewardText = '';
  const mPay = String(res.note || '').match(/([+\-]\d+냥)/);
  if (mPay) rewardText = mPay[1];
  if (String(res.note || '').includes('수배')) rewardText = rewardText ? `수배 검거 ${rewardText}` : '수배 검거!';
  else if (String(res.note || '').includes('교차')) rewardText = rewardText ? `교차감식 ${rewardText}` : '교차감식!';

  const langV = getLang();
  const trVer = localizeSoul(res.soul);
  let delayMs = res.isBossDefeated ? 1100 : (res.outcome === 'double_cross' ? 980 : 620);
  if (res.outcome === 'wrong') {
    delayMs = 1280;
    renderer.triggerWrongCutin(res.soul);
    if (res.soul.kind === 'demon' && !res.soul.possessedLiving && !res.soul.wantedCulprit) audio.wrongDemonLaugh();
    else if (res.soul.kind === 'living') audio.wrongFlatline();
    else if (res.soul.possessedLiving || res.soul.wantedCulprit) audio.wrongDemonLaugh();
    else audio.judgeWrong();
    showToast(trVer?.mistake || res.note, 'bad', { durationMs: 3600 });
  } else if (res.outcome === 'double_cross') {
    const dcSub = langV === 'en' ? 'Double-cross +25 (Audit ↓)' : (langV === 'ja' ? '逆転 +25両 (監査↓)' : '뒤통수 +25냥 (감사↓)');
    const dcToast = langV === 'en'
      ? `${trVer?.name || 'Suspect'} stripped of bribe & sent to HELL!`
      : (langV === 'ja' ? `${trVer?.name || '容疑者'}の賄賂を没収し地獄送り！` : res.note);
    renderer.triggerStamp(verdictId, res.note, res.correct, { isDoubleCross: true, rewardText: dcSub, streak: S.streak || 0 });
    audio.doubleCross();
    triggerHaptic([24, 18, 42]);
    showToast(dcToast, 'good', { durationMs: 3200 });
  } else if (res.edictFine > 0) {
    const fTxt = langV === 'en' ? `Fine -${res.edictFine}` : (langV === 'ja' ? `罰金 -${res.edictFine}両` : `벌금 -${res.edictFine}냥`);
    renderer.triggerStamp(verdictId, res.note, res.correct, { isBossDefeated: res.isBossDefeated, rewardText: fTxt, streak: S.streak || 0 });
    audio.edictFine();
    showToast(langV === 'en' ? `Edict violation! ${fTxt}` : (langV === 'ja' ? `勅令違反！ ${fTxt}` : res.note), 'bad', { durationMs: 3400 });
  } else {
    const okToast = langV === 'en' ? 'Verdict stamped!' : (langV === 'ja' ? '判定完了！' : res.note);
    renderer.triggerStamp(verdictId, res.note, res.correct, { isBossDefeated: res.isBossDefeated, rewardText: langV === 'ko' ? rewardText : '', streak: S.streak || 0 });
    audio.judgeOk(S.streak || 1);
    showToast(okToast, res.outcome === 'bribed_pass' ? '' : 'good');
  }

  saveGame(S);

  clearTimeout(_verdictTimer);
  _verdictTimer = setTimeout(() => {
    _verdictTimer = null;
    _stampBusy = false;
    if (res.ending) {
      audio.dayClear();
      updateHud();
      renderReportCard(false);
    } else if (res.dayFinished) {
      audio.dayClear();
      updateHud();
      renderSummary();
    } else {
      loadCurrentSoulToCanvas();
      updateHud();
    }
  }, delayMs);
}

// Button Bindings
$('btnHell').onclick = () => handleVerdict('hell');
$('btnReinc').onclick = () => handleVerdict('reincarnate');
$('btnLiving').onclick = () => handleVerdict('return_living');
$('btnInterrogate').onclick = toggleInterrogatePop;
$('btnCloseIpop').onclick = hideInterrogatePop;
$('btnIqFace').onclick = () => handleInterrogate('face');
$('btnIqLedger').onclick = () => handleInterrogate('ledger');
$('btnIqPhone').onclick = () => handleInterrogate('phone');
$('btnLedger').onclick = () => openLedgerModal('ledger');
$('tabLedger').onclick = () => switchLedgerTab('ledger');
$('tabWanted').onclick = () => switchLedgerTab('wanted');
$('btnCloseLedger').onclick = () => $('ovLedger').classList.remove('open');
$('btnPhone').onclick = handlePhoneCall;
$('btnClosePhone').onclick = (ev) => { ev.stopPropagation(); hidePhoneSlip(); };
$('phoneSlip').onclick = finishPhoneTypewriter;

$('edictBar').onclick = openEdictsModal;
$('btnCloseEdicts').onclick = () => $('ovEdicts').classList.remove('open');
$('dayBriefing').onclick = hideDayBriefing;

$('btnBribeAccept').onclick = () => {
  const r = decideBribe(S, 'accept');
  if (r.ok) {
    audio.bribeClink();
    renderer.triggerBribeReaction('accept');
    triggerHaptic([12, 16]);
    saveGame(S);
    showToast(`노잣돈 +${r.amount}냥 수락 (뒤통수 지옥행도 가능!)`, '');
    updateHud();
  }
};

$('btnBribeRefuse').onclick = () => {
  const r = decideBribe(S, 'refuse');
  if (r.ok) {
    audio.bribeRefuse();
    renderer.triggerBribeReaction('refuse');
    saveGame(S);
    showToast('청탁 거절! 증거대로 심판하면 청렴 수당 지급', 'good');
    updateHud();
  }
};

function startRun({ mode = 'act1', dateKey = null, skipInitialLoad = false } = {}) {
  clearTimeout(_verdictTimer);
  _verdictTimer = null;
  _stampBusy = false;
  _rushRemaining = 0;
  _rushUid = null;
  _lastStreakShown = 0;
  hidePhoneSlip();
  hideInterrogatePop();
  clearToast();
  audio.resetRushTick();
  audio.unlock();
  META = loadMeta();
  const resolvedKey = mode === 'daily' ? String(dateKey || getTodayDateKey()) : null;
  S = createInitialState(undefined, META, { mode, dateKey: resolvedKey });
  startDay(S, 1);
  saveGame(S);
  closeOverlays();
  renderer.resize();
  $('toast').classList.remove('show');
  if (mode === 'act2' || mode === 'daily') {
    showDayBriefing(getDayConfig(S.day, mode), 3600);
  } else {
    hideDayBriefing();
  }
  if (mode === 'daily') trackFunnelEvent('daily_start');
  else if (mode === 'act1') trackFunnelEvent('day1_start');
  if (!skipInitialLoad) {
    loadCurrentSoulToCanvas({ skipInspector: mode === 'daily' });
  }
  updateHud();
}

$('btnStartNew').onclick = () => startRun({ mode: 'act1' });
$('btnRestart').onclick = () => startRun({ mode: 'act1' });
$('btnStartAct2').onclick = () => {
  if (!getMetaBonuses(META).act2Unlocked) {
    showToast('1막 10일 엔딩을 완주하면 해금됩니다', '');
    return;
  }
  startRun({ mode: 'act2' });
};
$('btnEnterAct2').onclick = () => startRun({ mode: 'act2' });
$('btnStartDaily').onclick = () => startRun({ mode: 'daily', dateKey: getTodayDateKey() });

$('btnContinue').onclick = () => {
  audio.unlock();
  closeOverlays();
  renderer.resize();
  if (S.phase === 'day_summary') renderSummary();
  else if (S.phase === 'ending') renderReportCard(false);
  else {
    if (!S.queue.length) startDay(S, S.day);
    if (!(S.day === 1 && S.queueIdx === 0 && (S.mode || 'act1') === 'act1')) {
      showDayBriefing(getDayConfig(S.day, S.mode || 'act1'), 3400);
    }
    loadCurrentSoulToCanvas();
  }
  updateHud();
};

$('btnNextDay').onclick = () => {
  clearToast();
  audio.unlock();
  if (!canAdvanceToDay(S.day + 1, S.mode || 'act1')) {
    trackFunnelEvent('day3_complete');
    audio.newspaperOpen();
    openPaywallModal();
    return;
  }
  startDay(S, S.day + 1);
  saveGame(S);
  updateHud();
  if (S.lastNewspaper && openNewspaperModal()) {
    return;
  }
  closeOverlays();
  showDayBriefing(getDayConfig(S.day, S.mode || 'act1'), 4000);
  loadCurrentSoulToCanvas();
  updateHud();
};

$('btnPwPreorder').onclick = () => {
  markPreorderChecked();
  audio.bribeClink();
  const btn = $('btnPwPreorder');
  if (btn) btn.textContent = '✓ 얼리버드 ₩3,300 체크 완료';
  showToast('이 기기에 얼리버드 ₩3,300 체크를 저장했습니다! (출시 시 스토어에서 만나요)', 'good', { durationMs: 3200 });
};
$('btnPwShare').onclick = handleShareText;
$('btnPwDaily').onclick = () => startRun({ mode: 'daily', dateKey: getTodayDateKey() });
$('btnPwBuyFull').onclick = async () => {
  const res = await purchaseFullUnlock();
  if (res.ok) {
    audio.dayClear();
    showToast('정식판이 열렸습니다! 4일차부터 계속 근무합니다', 'good');
    startDay(S, S.day + 1);
    saveGame(S);
    closeOverlays();
    loadCurrentSoulToCanvas();
    updateHud();
  } else if (res.mode === 'web_upcoming') {
    showToast('정식판은 곧 스토어(Android/iOS/PC)에 출시됩니다! 무료 [오늘의 창구]도 즐겨 보세요', '', { durationMs: 3200 });
  }
};
$('btnPwBackTitle').onclick = () => {
  refreshTitleButtons();
  openOverlay('ovTitle');
};

$('btnCloseNews').onclick = () => {
  closeOverlays();
  showDayBriefing(getDayConfig(S.day, S.mode || 'act1'), 4000);
  loadCurrentSoulToCanvas();
  updateHud();
};

$('btnOpenMidReport').onclick = () => renderReportCard(true);
$('btnCloseReport').onclick = () => {
  if (_midReportMode) renderSummary();
  else closeOverlays();
};

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback below */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function handleSaveReportPng() {
  if (!_lastReportUrl) return;
  const filename = `desk49_${S.mode || 'act1'}_report_day${S.day}.png`;
  const shareText = buildShareText(S);

  // 1) Capacitor Native Share + Filesystem bridge (prevents silent no-op on iOS WKWebView)
  const nativeShare = window.__desk49NativeShare;
  if (nativeShare && typeof nativeShare.sharePngDataUrl === 'function') {
    try {
      await nativeShare.sharePngDataUrl(_lastReportUrl, filename, '저승창구 49번 시말서', shareText);
      showToast('시말서 공유 창을 열었습니다', 'good');
      return;
    } catch {
      showToast('공유가 취소되었거나 실패했습니다', '');
      return;
    }
  }

  // 2) Web Share API (file sharing on supported mobile browsers)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
    try {
      const resp = await fetch(_lastReportUrl);
      const blob = await resp.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ title: '저승창구 49번', files: [file] });
        showToast('시말서 PNG 공유 완료', 'good');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      // Fall through to anchor download
    }
  }

  // 3) Standard desktop browser fallback
  const a = document.createElement('a');
  a.href = _lastReportUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('시말서 PNG 저장 완료', 'good');
}

function flashButtonLabel(btnId, tempLabel, ms = 1800) {
  const btn = $(btnId);
  if (!btn) return;
  if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent || '';
  btn.textContent = tempLabel;
  clearTimeout(btn._lblTimer);
  btn._lblTimer = setTimeout(() => {
    btn.textContent = btn.dataset.origLabel;
  }, ms);
}

async function handleShareText() {
  const text = localizeShareText(buildShareText(S), S);
  const nativeShare = window.__desk49NativeShare;
  if (nativeShare && typeof nativeShare.shareText === 'function') {
    try {
      await nativeShare.shareText('저승창구 49번', text);
      flashButtonLabel('btnShareText', '공유 창 열림!');
      showToast('결과 텍스트 공유 창을 열었습니다', 'good');
      return;
    } catch {
      // Fallback to clipboard
    }
  }
  const isMobileUa = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (isMobileUa && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: '저승창구 49번', text });
      flashButtonLabel('btnShareText', '공유 완료!');
      showToast('결과 공유 완료', 'good');
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      // Fallback to clipboard
    }
  }
  const ok = await copyTextSafe(text);
  if (ok) trackFunnelEvent('share_copy');
  flashButtonLabel('btnShareText', ok ? '복사 완료!' : '복사 실패');
  flashButtonLabel('btnPwShare', ok ? '복사 완료!' : '복사 실패');
  showToast(ok ? '결과 텍스트 복사 완료! 댓글에 붙여 넣어 보세요' : '복사에 실패했습니다', ok ? 'good' : 'bad');
}

function disarmResetButtons() {
  _resetRunArmed = false;
  _resetAllArmed = false;
  clearTimeout(_resetRunTimer);
  clearTimeout(_resetAllTimer);
  const bRun = $('btnResetRun');
  const bAll = $('btnResetAll');
  if (bRun) {
    bRun.classList.remove('armed');
    bRun.textContent = '현재 근무만 초기화';
  }
  if (bAll) {
    bAll.classList.remove('armed');
    bAll.textContent = '전체 초기화 (도감 포함)';
  }
}

function resetRunOnly() {
  clearTimeout(_verdictTimer);
  _verdictTimer = null;
  clearSavedRun();
  hidePhoneSlip();
  hideInterrogatePop();
  clearToast();
  audio.resetRushTick();
  S = createInitialState(undefined, META, { mode: 'act1' });
  _rushRemaining = 0;
  _rushUid = null;
  _stampBusy = false;
  _lastStreakShown = 0;
  renderer.setSoul(null);
  $('btnContinue').style.display = 'none';
  disarmResetButtons();
  refreshTitleButtons();
  updateHud();
  openOverlay('ovTitle');
  showToast('현재 근무 기록을 초기화했습니다', 'good');
}

function resetAllData() {
  clearTimeout(_verdictTimer);
  _verdictTimer = null;
  clearAllProgress();
  hidePhoneSlip();
  hideInterrogatePop();
  clearToast();
  audio.resetRushTick();
  META = createInitialMeta();
  S = createInitialState(undefined, META, { mode: 'act1' });
  _rushRemaining = 0;
  _rushUid = null;
  _stampBusy = false;
  _lastStreakShown = 0;
  renderer.setSoul(null);
  $('btnContinue').style.display = 'none';
  disarmResetButtons();
  refreshTitleButtons();
  updateHud();
  openOverlay('ovTitle');
  showToast('도감 포함 전체 진행을 초기화했습니다', 'good');
}

$('btnDownloadReport').onclick = handleSaveReportPng;
$('btnShareText').onclick = handleShareText;

$('btnResetRun').onclick = () => {
  if (!_resetRunArmed) {
    disarmResetButtons();
    _resetRunArmed = true;
    const b = $('btnResetRun');
    b.classList.add('armed');
    b.textContent = '한 번 더 탭해 근무 초기화';
    _resetRunTimer = setTimeout(disarmResetButtons, 4000);
    return;
  }
  resetRunOnly();
};

$('btnResetAll').onclick = () => {
  if (!_resetAllArmed) {
    disarmResetButtons();
    _resetAllArmed = true;
    const b = $('btnResetAll');
    b.classList.add('armed');
    b.textContent = '한 번 더 탭해 전체 삭제';
    _resetAllTimer = setTimeout(disarmResetButtons, 4000);
    return;
  }
  resetAllData();
};

$('btnEndless').onclick = () => {
  enterEndlessMode(S);
  saveGame(S);
  closeOverlays();
  loadCurrentSoulToCanvas();
  updateHud();
  showDayBriefing(getDayConfig(S.day, S.mode || 'act1'), 3600);
};

$('btnCodex').onclick = () => renderCodex();
$('btnCloseCodex').onclick = () => $('ovCodex').classList.remove('open');

$('btnSettings').onclick = () => { disarmResetButtons(); openSettingsModal(); };
$('btnCloseSettings').onclick = () => { disarmResetButtons(); $('ovSettings').classList.remove('open'); };

$('rngBgm').addEventListener('input', (ev) => {
  const pct = Math.max(0, Math.min(100, Number(ev.target.value) || 0));
  SETTINGS.bgmVol = pct / 100;
  audio.unlock();
  audio.setBgmVolume(SETTINGS.bgmVol);
  $('valBgm').textContent = `${pct}%`;
  saveSettings(SETTINGS);
});

$('rngSfx').addEventListener('input', (ev) => {
  const pct = Math.max(0, Math.min(100, Number(ev.target.value) || 0));
  SETTINGS.sfxVol = pct / 100;
  audio.unlock();
  audio.setSfxVolume(SETTINGS.sfxVol);
  $('valSfx').textContent = `${pct}%`;
  saveSettings(SETTINGS);
});

$('chkHaptics').addEventListener('change', (ev) => {
  SETTINGS.haptics = !!ev.target.checked;
  saveSettings(SETTINGS);
  if (SETTINGS.haptics) triggerHaptic([12]);
});

$('chkReduceShake').addEventListener('change', (ev) => {
  SETTINGS.reduceShake = !!ev.target.checked;
  renderer.setReduceShake(SETTINGS.reduceShake);
  saveSettings(SETTINGS);
});

$('btnMute').onclick = () => {
  audio.setMuted(!audio.muted);
  updateHud();
};

// Keyboard accessibility shortcuts (repeat-guarded!)
window.addEventListener('keydown', (ev) => {
  if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const tag = ev.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (ev.key === 'Escape') {
    if ($('ovNewspaper').classList.contains('open')) {
      $('btnCloseNews').click();
      ev.preventDefault();
    } else if ($('ovEdicts').classList.contains('open')) {
      $('ovEdicts').classList.remove('open');
      ev.preventDefault();
    } else if ($('ovLedger').classList.contains('open')) {
      $('ovLedger').classList.remove('open');
      ev.preventDefault();
    } else if ($('ovSettings').classList.contains('open')) {
      $('ovSettings').classList.remove('open');
      ev.preventDefault();
    } else if ($('ovCodex').classList.contains('open')) {
      $('ovCodex').classList.remove('open');
      ev.preventDefault();
    } else if ($('interrogatePop').classList.contains('open')) {
      hideInterrogatePop();
      ev.preventDefault();
    } else if ($('phoneSlip').classList.contains('open')) {
      hidePhoneSlip();
      ev.preventDefault();
    } else if ($('ovEnding').classList.contains('open') && _midReportMode) {
      renderSummary();
      ev.preventDefault();
    }
    return;
  }

  if (anyOverlayOpen() || S.phase !== 'playing') return;
  const k = ev.key.toLowerCase();
  if (ev.key === '1') {
    ev.preventDefault();
    handleVerdict('hell');
  } else if (ev.key === '2') {
    ev.preventDefault();
    handleVerdict('reincarnate');
  } else if (ev.key === '3') {
    ev.preventDefault();
    handleVerdict('return_living');
  } else if (k === 'w') {
    ev.preventDefault();
    openLedgerModal('ledger');
  } else if (k === 'e') {
    ev.preventDefault();
    handlePhoneCall();
  } else if (k === 'q') {
    ev.preventDefault();
    toggleInterrogatePop();
  } else if (k === 'r') {
    ev.preventDefault();
    renderer.resetMirror();
    showToast('업경대 위치 초기화', '');
  }
});

// Register offline-first Service Worker on supported origins
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  const host = window.location.hostname;
  if (window.location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

if (S && S.totalJudged > 0 && S.phase !== 'title') {
  $('btnContinue').style.display = 'block';
  $('btnContinue').textContent = `이어하기 (${S.day}일차 · ${S.nyang.toLocaleString()}냥)`;
}

// Web/PWA background BGM lifecycle pause & resume (respects mute state)
function handleAppHidden() {
  const el = audio.bgmEl;
  if (!el || el.paused) return;
  _bgmPausedByVis = true;
  try { el.pause(); } catch { /* noop */ }
}

function handleAppVisible() {
  const el = audio.bgmEl;
  if (!el || !_bgmPausedByVis || audio.muted) return;
  _bgmPausedByVis = false;
  try {
    const p = el.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch { /* noop */ }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) handleAppHidden();
    else handleAppVisible();
  });
}
window.addEventListener('pagehide', handleAppHidden);
window.addEventListener('pageshow', handleAppVisible);

window.addEventListener('resize', () => renderer.resize());

// QA Inspection Hooks
window.__desk49 = {
  getState: () => S,
  getMeta: () => META,
  getSettings: () => ({ ...SETTINGS }),
  openSettings: () => openSettingsModal(),
  refreshTitleButtons,
  buildShareText: () => buildShareText(S),
  shareText: handleShareText,
  isBgmPausedByVis: () => _bgmPausedByVis,
  resetRunOnly,
  resetAllData,
  renderer,
  audio,
  whenAssetsReady: () => renderer.whenAssetsReady(),
  getBailProgress: () => getBailProgress(S),
  getSpirit: () => ({
    spirit: renderer.spirit,
    maxSpirit: renderer.maxSpirit,
    reserve: renderer.spiritReserve,
    limited: renderer.spiritLimited,
    fogged: renderer.fogged,
    exhausted: renderer.spiritExhausted,
  }),
  getRushRemaining: () => _rushRemaining,
  interrogate: toggleInterrogatePop,
  interrogateWith: (evType) => handleInterrogate(evType),
  openEdicts: openEdictsModal,
  openNewspaper: openNewspaperModal,
  jumpToDilemma: (which = 'father') => {
    const targetDay = which === 'whistleblower' ? 8 : 7;
    startRun({ mode: 'act1', skipInitialLoad: true });
    startDay(S, targetDay);
    const idx = S.queue.findIndex((x) => x.dilemmaId === which);
    S.queueIdx = idx >= 0 ? idx : 0;
    hideDayBriefing();
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  openWanted: () => openLedgerModal('wanted'),
  getActiveEdicts: () => getActiveEdicts(S.day, S.mode || 'act1', S.crackdownRegion, S.wantedPosters?.length ? S.wantedPosters : S.wantedPoster),
  openLedger: () => openLedgerModal('ledger'),
  closeLedger: () => $('ovLedger').classList.remove('open'),
  callPhone: handlePhoneCall,
  getLedger: () => S.dayLedger,
  startAct2: () => startRun({ mode: 'act2' }),
  startDaily: (dateKey = getTodayDateKey()) => startRun({ mode: 'daily', dateKey }),
  advanceLurker: (sec = 0.95) => {
    const r = advanceLurkerFocus(S, sec);
    if (r.newlyRevealed) audio.lurkerReveal();
    updateHud();
    return r;
  },
  jumpToLurker: () => {
    startRun({ mode: 'act2', skipInitialLoad: true });
    const idx = S.queue.findIndex((x) => x.lurkerDemon);
    S.queueIdx = idx >= 0 ? idx : 0;
    hideDayBriefing();
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  jumpToFakePulse: () => {
    startRun({ mode: 'act2', skipInitialLoad: true });
    const idx = S.queue.findIndex((x) => x.fakePulse);
    S.queueIdx = idx >= 0 ? idx : 0;
    hideDayBriefing();
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  jumpToAct2Boss: () => {
    startRun({ mode: 'act2', skipInitialLoad: true });
    startDay(S, TOTAL_DAYS);
    S.queueIdx = S.queue.length - 1;
    hideDayBriefing();
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  triggerInspector: () => { S.day = 5; S.inspectorDone = false; S.queueIdx = 2; S.phase = 'playing'; openInspectorModal('day5'); },
  triggerDay6Chain: (outcome = 'caught', name = '박위조') => {
    S.mode = 'act1';
    S.day = 6;
    S.queueIdx = 1;
    S.phase = 'playing';
    S.storyFlags = { ...(S.storyFlags || {}), day4ForgerOutcome: outcome, day4ForgerName: name, chain3Done: false };
    openInspectorModal('day6_chain');
  },
  forceRushTimeout: triggerRushTimeout,
  jumpToRush: () => {
    startDay(S, 3);
    const rIdx = S.queue.findIndex((x) => x.rushTimerSec > 0);
    S.queueIdx = rIdx >= 0 ? rIdx : 0;
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  jumpToBoss: () => {
    startDay(S, TOTAL_DAYS);
    S.queueIdx = S.queue.length - 1;
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  showDayBriefing: () => showDayBriefing(getDayConfig(S.day, S.mode || 'act1'), 6000),
  startDay: (d = 1) => {
    startDay(S, d);
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  getLayout: () => renderer.layout,
  setMirror: (x, y, active = true) => renderer.setMirrorPosition(x, y, active),
  handleVerdict,
  openReport: (mid = false) => renderReportCard(mid),
  openSummary: () => renderSummary(),
  openPaywall: openPaywallModal,
  unlockFullForTest: () => { setSessionFullUnlock(true); return isFullUnlocked(); },
  isFullUnlocked,
  getFunnel: getFunnelSnapshot,
};

let _prevTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - _prevTs) / 1000));
  _prevTs = ts;

  const soul = getCurrentSoul(S);
  const briefingOpen = $('dayBriefing')?.classList.contains('show');
  if (soul && soul.rushTimerSec > 0 && _rushUid === soul.uid && !_stampBusy && S.phase === 'playing' && !anyOverlayOpen() && !briefingOpen && !renderer.wrongCutin) {
    _rushRemaining = Math.max(0, _rushRemaining - dt);
    renderer.setRushRemaining(_rushRemaining);
    if (_rushRemaining > 0 && _rushRemaining <= 5.0) {
      audio.rushTick(Math.ceil(_rushRemaining));
    }
    if (_rushRemaining <= 0) triggerRushTimeout();
  }

  renderer.updateAndRender(dt);
  updateSpiritHud();
  requestAnimationFrame(loop);
}
document.querySelectorAll('.lang-pill').forEach((btn) => {
  btn.onclick = () => {
    setLang(btn.dataset.lang);
    applyDomTranslations();
    refreshTitleButtons();
    syncPcSideDesk();
    renderer.resize();
  };
});

applyDomTranslations();
applySettings();
refreshTitleButtons();
updateHud();
requestAnimationFrame(loop);
