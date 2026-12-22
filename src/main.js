/**
 * main.js — 《저승창구 49번》 v0.4 Bootstrap & Game Loop
 * Adds: Meta save & codex rewards, Day 3/6 urgent rush timer, Day 5 Inspector event,
 * Day 7 Boss 흑천마 (2-stage interrogation + boss SFX + receipt stamp), 3-cut ending epilogues.
 */

import { BAIL_TARGET, CODEX_REWARDS, ENDING_EPILOGUES, getDayConfig, SPECIAL_SOULS, UPGRADES } from './data.js';
import {
  createInitialState, startDay, getCurrentSoul, recordMirrorScan, decideBribe,
  submitVerdict, buyUpgrade, enterEndlessMode, getMirrorRadius, getMirrorSpiritStats,
  getAccuracy, getEndingInfo, getBailProgress, interrogateSoul, timeoutRushSoul,
  shouldTriggerInspector, getInspectorEvent, resolveInspectorEvent,
  loadMeta, saveMeta, syncMetaFromState, getMetaBonuses,
  saveGame, loadGame,
} from './engine.js';
import { DeskAudio } from './audio.js';
import { DeskRenderer } from './renderer.js';
import { generateReportCardDataUrl } from './report_card.js';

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
let _rushRemaining = 0;
let _rushUid = null;
let _toastTimer = null;
let _briefTimer = null;
let _lastReportUrl = '';
let _midReportMode = false;

const $ = (id) => document.getElementById(id);

function persistMeta() {
  META = syncMetaFromState(META, S);
  saveMeta(META);
  S.metaBonuses = getMetaBonuses(META);
}

const renderer = new DeskRenderer(canvas, {
  onScanZone: (zone) => {
    const res = recordMirrorScan(S, zone);
    if (res.anomalyTriggered) {
      $('toast').classList.remove('show');
      updateHud();
    }
  },
  onMirrorStart: () => {
    audio.mirrorStart();
    hideDayBriefing();
  },
  onMirrorFogged: () => {
    audio.mirrorFogged();
    triggerHaptic([20, 20, 20]);
    showToast('업경대에 김이 서렸습니다! 잠시 손을 떼세요', 'bad');
  },
  onAnomalyBell: (kind, bellAllowed) => {
    if (bellAllowed) {
      audio.anomalyPing(kind);
      triggerHaptic([12]);
    } else {
      audio.mirrorStart();
    }
  },
});

function showToast(msg, tone = '', { belowPlacard = false } = {}) {
  const el = $('toast');
  el.textContent = msg;
  el.className = `toast show ${tone}${belowPlacard ? ' below-placard' : ''}`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function hideDayBriefing() {
  clearTimeout(_briefTimer);
  $('dayBriefing').classList.remove('show');
}

function showDayBriefing(cfg = getDayConfig(S.day), durationMs = 3600) {
  if (!cfg.briefing) return;
  $('briefHdr').textContent = cfg.isEndless
    ? `${cfg.day}일차 야근 · ${cfg.title}`
    : `D-${cfg.daysLeft} · ${cfg.day}일차 · ${cfg.title}`;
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
  return ['ovTitle', 'ovSummary', 'ovEnding', 'ovCodex', 'ovInspector', 'ovSettings'].some((id) => $(id).classList.contains('open'));
}

function updateSpiritHud() {
  const fill = $('spiritFill');
  const lbl = $('spiritLabel');
  if (!fill || !lbl) return;
  const r = renderer.getSpiritRatio();
  fill.style.width = `${Math.round(r * 100)}%`;
  fill.classList.toggle('fogged', renderer.fogged);
  fill.classList.toggle('low', !renderer.fogged && r < 0.35);
  lbl.classList.toggle('fogged', renderer.fogged);
  lbl.textContent = renderer.fogged ? '김 서림!' : '업경대 영력';
}

function updateHud() {
  const cfg = getDayConfig(S.day);
  const bp = getBailProgress(S);
  const soul = getCurrentSoul(S);
  const idx = Math.min(S.queue.length, S.queueIdx + (soul ? 1 : 0));

  $('hudDay').textContent = cfg.isEndless
    ? `야근 ${S.day}일 · ${idx}/${S.queue.length || cfg.quota}`
    : `D-${cfg.daysLeft} · ${S.day}일 ${idx}/${S.queue.length || cfg.quota}`;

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
  fillEl.style.width = `${Math.max(2, pct)}%`;
  fillEl.classList.toggle('met', bp.met);

  const nyangEl = $('hudNyang');
  nyangEl.textContent = `${S.nyang.toLocaleString()} / ${(bp.target || BAIL_TARGET).toLocaleString()}냥`;
  nyangEl.classList.toggle('met', bp.met);

  const heatPct = Math.round(S.auditHeat * 100);
  const heatEl = $('hudHeat');
  if (heatPct > 0) {
    heatEl.style.display = 'inline-flex';
    heatEl.textContent = `감사 ${heatPct}%`;
  } else {
    heatEl.style.display = 'none';
  }

  $('edictTag').textContent = cfg.isEndless ? '야근' : `D-${cfg.daysLeft}`;
  $('edictTxt').textContent = `${cfg.title} — ${cfg.shortRule}`;

  const hideTutBribe = soul?.isTutorial && !soul.scan.face;
  const bribeEl = $('bribeBanner');
  if (soul && soul.bribe && soul.bribe.decided === null && !_stampBusy && S.phase === 'playing' && !hideTutBribe) {
    $('bribeTitle').textContent = `노잣돈 봉투 (+${soul.bribe.amount}냥 · 감사위험 +${Math.round(soul.bribe.risk * 100)}%)`;
    $('bribePitch').textContent = soul.bribe.pitch;
    bribeEl.classList.add('open');
  } else {
    bribeEl.classList.remove('open');
  }

  const iBtn = $('btnInterrogate');
  const maxI = soul?.maxInterrogations || 1;
  const cntI = soul?.interrogateCount || 0;
  const canInterrogate = !!soul && cntI < maxI && !_stampBusy && S.phase === 'playing';
  iBtn.disabled = !canInterrogate;
  if (!soul || cntI >= maxI) iBtn.textContent = '추궁 완료';
  else if (maxI >= 2) iBtn.textContent = `${cntI + 1}차 추궁`;
  else iBtn.textContent = '추궁하기';

  const stampDisabled = _stampBusy || S.phase !== 'playing' || !soul;
  $('btnHell').disabled = stampDisabled;
  $('btnReinc').disabled = stampDisabled;
  $('btnLiving').disabled = stampDisabled;
  $('btnHell').classList.toggle('tutorial-focus', !!soul?.isTutorial && !!soul.scan.face && !stampDisabled);

  $('btnMute').textContent = audio.muted ? '무' : '음';
  updateSpiritHud();
}

function openOverlay(id) {
  ['ovTitle', 'ovSummary', 'ovEnding', 'ovCodex', 'ovInspector', 'ovSettings'].forEach((k) => {
    $(k).classList.toggle('open', k === id);
  });
}

function closeOverlays() {
  ['ovTitle', 'ovSummary', 'ovEnding', 'ovCodex', 'ovInspector', 'ovSettings'].forEach((k) => {
    $(k).classList.remove('open');
  });
}

function openSettingsModal() {
  applySettings();
  openOverlay('ovSettings');
}

function openInspectorModal() {
  const ev = getInspectorEvent(S);
  $('insTitle').textContent = ev.title;
  $('insSpeech').textContent = ev.speech;
  const wrap = $('insChoices');
  wrap.replaceChildren();
  for (const ch of ev.choices) {
    const btn = document.createElement('button');
    btn.className = ch.id === 'reward' || ch.id === 'use_pardon' ? 'btn-primary' : 'btn-secondary';
    btn.style.fontSize = '12.5px';
    btn.style.padding = '10px 12px';
    btn.textContent = ch.label;
    btn.onclick = () => {
      const res = resolveInspectorEvent(S, ch.id);
      if (ch.id === 'reward' || ch.id === 'use_pardon') audio.judgeOk();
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
  if (!skipInspector && shouldTriggerInspector(S)) {
    openInspectorModal();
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
  renderer.setSoul(soul, {
    day: S.day,
    mirrorRadius: getMirrorRadius(S),
    truthBellLv: S.upgrades.truth_bell || 0,
    divineInkLv: S.upgrades.divine_ink || 0,
    bailRatio: bp.ratio,
    spiritStats: getMirrorSpiritStats(S),
  });
  renderer.setRushRemaining(_rushRemaining);
  if (soul.isBoss) {
    hideDayBriefing();
    audio.bossEnter();
    showToast('최종 손님 흑천마! 영력 소모 증가 (2차 추궁 가능)', 'bad', { belowPlacard: true });
  } else {
    audio.bellEnter();
    if (soul.rushTimerSec > 0) {
      hideDayBriefing();
      showToast(`긴급 민원! ${soul.rushTimerSec}초 안에 심판 시 +20냥`, 'bad', { belowPlacard: true });
    }
  }
}

function renderSummary() {
  const ds = S.dayStats;
  const bp = getBailProgress(S);
  const nextDaysLeft = Math.max(0, 7 - S.day);

  $('sumTitle').textContent = `${S.day}일차 마감 정산`;
  $('sumDaysLeft').textContent = S.day < 7 ? `귀환 마감 D-${nextDaysLeft}` : '최종 평가';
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
  if (ds.auditMsg && ds.cleanMsg) {
    audEl.style.display = 'block';
    audEl.className = `audit-box${ds.auditCaught ? '' : ' ok'}`;
    audEl.textContent = `${ds.auditMsg} · ${ds.cleanMsg}`;
  } else if (ds.auditMsg) {
    audEl.style.display = 'block';
    audEl.className = `audit-box${ds.auditCaught ? '' : ' ok'}`;
    audEl.textContent = ds.auditMsg;
  } else if (ds.cleanMsg) {
    audEl.style.display = 'block';
    audEl.className = 'audit-box ok';
    audEl.textContent = ds.cleanMsg;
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
  $('btnNextDay').textContent = S.day === 7 ? '최종 평가 확인' : `${S.day + 1}일차 출근`;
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
  if (isMidPreview) {
    $('endTitle').textContent = `${S.day}일차 중간 시말서`;
    $('btnCloseReport').style.display = 'inline-flex';
    $('btnEndless').style.display = 'none';
    epiEl.style.display = 'none';
    epiEl.replaceChildren();
  } else {
    const endingId = S.ending || 'permanent';
    const info = getEndingInfo(endingId);
    $('endTitle').textContent = info.title;
    $('btnCloseReport').style.display = 'none';
    $('btnEndless').style.display = S.endlessUnlocked ? 'block' : 'none';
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
  openOverlay('ovEnding');
}

function renderCodex() {
  persistMeta();
  const mb = getMetaBonuses(META);
  const metaEl = $('codexMeta');
  metaEl.replaceChildren();
  const hdr = makeEl('div', 'meta-hdr');
  hdr.appendChild(makeEl('span', '', `도감 ${mb.discoveredCount}/20 · 엔딩 ${mb.endingsCount}/4`));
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

function handleInterrogate() {
  if (_stampBusy || S.phase !== 'playing') return;
  hideDayBriefing();
  audio.unlock();
  const r = interrogateSoul(S);
  if (!r.ok) return;
  audio.interrogateTap();
  triggerHaptic([10]);
  renderer.triggerInterrogateReaction(r.isGuilty);
  const soul = getCurrentSoul(S);
  if (!soul?.isTutorial) {
    showToast(`심문(${r.stage}/${r.maxStage}): "${r.question}"`, '');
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
  setTimeout(() => {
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

  let delayMs = res.isBossDefeated ? 1050 : 620;
  if (res.outcome === 'wrong') {
    delayMs = 1150;
    renderer.triggerWrongCutin(res.soul);
    if (res.soul.kind === 'demon') audio.wrongDemonLaugh();
    else if (res.soul.kind === 'living') audio.wrongFlatline();
    else audio.judgeWrong();
    showToast(res.note, 'bad');
  } else {
    renderer.triggerStamp(verdictId, res.note, res.correct, { isBossDefeated: res.isBossDefeated });
    audio.judgeOk();
    showToast(res.note, res.outcome === 'bribed_pass' ? '' : 'good');
  }

  saveGame(S);

  setTimeout(() => {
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
$('btnInterrogate').onclick = handleInterrogate;

$('edictBar').onclick = () => showDayBriefing(getDayConfig(S.day), 4500);
$('dayBriefing').onclick = hideDayBriefing;

$('btnBribeAccept').onclick = () => {
  const r = decideBribe(S, 'accept');
  if (r.ok) {
    audio.bribeClink();
    saveGame(S);
    showToast(`노잣돈 +${r.amount}냥 수락! 환생 찍으면 통과 (감사 위험 ↑)`, '');
    updateHud();
  }
};

$('btnBribeRefuse').onclick = () => {
  const r = decideBribe(S, 'refuse');
  if (r.ok) {
    saveGame(S);
    showToast('뇌물 거절! 감식 후 지옥행 찍으면 청렴 수당 지급', 'good');
    updateHud();
  }
};

function startFreshRun() {
  audio.unlock();
  META = loadMeta();
  S = createInitialState(undefined, META);
  startDay(S, 1);
  saveGame(S);
  closeOverlays();
  renderer.resize();
  loadCurrentSoulToCanvas();
  updateHud();
  $('toast').classList.remove('show');
  hideDayBriefing();
}

$('btnStartNew').onclick = startFreshRun;
$('btnRestart').onclick = startFreshRun;

$('btnContinue').onclick = () => {
  audio.unlock();
  closeOverlays();
  renderer.resize();
  if (S.phase === 'day_summary') renderSummary();
  else if (S.phase === 'ending') renderReportCard(false);
  else {
    if (!S.queue.length) startDay(S, S.day);
    loadCurrentSoulToCanvas();
    if (!(S.day === 1 && S.queueIdx === 0)) showDayBriefing(getDayConfig(S.day), 3400);
  }
  updateHud();
};

$('btnNextDay').onclick = () => {
  audio.unlock();
  startDay(S, S.day + 1);
  saveGame(S);
  closeOverlays();
  loadCurrentSoulToCanvas();
  updateHud();
  showDayBriefing(getDayConfig(S.day), 4000);
};

$('btnOpenMidReport').onclick = () => renderReportCard(true);
$('btnCloseReport').onclick = () => {
  if (_midReportMode) renderSummary();
  else closeOverlays();
};

$('btnDownloadReport').onclick = () => {
  if (!_lastReportUrl) return;
  const a = document.createElement('a');
  a.href = _lastReportUrl;
  a.download = `desk49_report_day${S.day}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('시말서 PNG 저장 완료', 'good');
};

$('btnEndless').onclick = () => {
  enterEndlessMode(S);
  saveGame(S);
  closeOverlays();
  loadCurrentSoulToCanvas();
  updateHud();
  showDayBriefing(getDayConfig(S.day), 3600);
};

$('btnCodex').onclick = () => renderCodex();
$('btnCloseCodex').onclick = () => $('ovCodex').classList.remove('open');

$('btnSettings').onclick = () => openSettingsModal();
$('btnCloseSettings').onclick = () => $('ovSettings').classList.remove('open');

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
    if ($('ovSettings').classList.contains('open')) {
      $('ovSettings').classList.remove('open');
      ev.preventDefault();
    } else if ($('ovCodex').classList.contains('open')) {
      $('ovCodex').classList.remove('open');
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
  } else if (k === 'q') {
    ev.preventDefault();
    handleInterrogate();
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

window.addEventListener('resize', () => renderer.resize());

// QA Inspection Hooks
window.__desk49 = {
  getState: () => S,
  getMeta: () => META,
  getSettings: () => ({ ...SETTINGS }),
  openSettings: () => openSettingsModal(),
  renderer,
  audio,
  whenAssetsReady: () => renderer.whenAssetsReady(),
  getBailProgress: () => getBailProgress(S),
  getSpirit: () => ({ spirit: renderer.spirit, maxSpirit: renderer.maxSpirit, fogged: renderer.fogged }),
  getRushRemaining: () => _rushRemaining,
  interrogate: handleInterrogate,
  triggerInspector: () => { S.day = 5; S.inspectorDone = false; S.queueIdx = 2; S.phase = 'playing'; openInspectorModal(); },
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
    startDay(S, 7);
    S.queueIdx = S.queue.length - 1;
    closeOverlays();
    renderer.resize();
    loadCurrentSoulToCanvas({ skipInspector: true });
    updateHud();
  },
  showDayBriefing: () => showDayBriefing(getDayConfig(S.day), 6000),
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
    if (_rushRemaining <= 0) triggerRushTimeout();
  }

  renderer.updateAndRender(dt);
  updateSpiritHud();
  requestAnimationFrame(loop);
}
applySettings();
updateHud();
requestAnimationFrame(loop);
