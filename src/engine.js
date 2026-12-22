/**
 * engine.js — 《저승창구 49번》 v0.3 Pure Game State Machine
 * Zero DOM dependencies so Node tests can run thousands of cases cleanly.
 */

import { BAIL_TARGET, TOTAL_DAYS, CODEX_REWARDS, getDayConfig, UPGRADES, VERDICTS, generateDayQueue } from './data.js';

export { BAIL_TARGET, TOTAL_DAYS, CODEX_REWARDS };
export const SAVE_KEY = 'desk49_save_v1';
export const META_KEY = 'desk49_meta_v1';
export const MAX_TRUST = 5;

export function createInitialMeta() {
  return {
    discoveredIds: [],
    endingsSeen: [],
    bestStreak: 0,
    runsCleared: 0,
  };
}

export function getMetaBonuses(meta) {
  const discoveredCount = Array.isArray(meta?.discoveredIds) ? meta.discoveredIds.length : 0;
  const endingsCount = Array.isArray(meta?.endingsSeen) ? meta.endingsSeen.length : 0;
  let title = '수습 차사';
  let startNyang = 0;
  let mirrorRadius = 0;
  let maxSpirit = 0;
  let payBonus = 0;
  const unlockedRewards = [];
  for (const r of CODEX_REWARDS) {
    if (discoveredCount >= r.count) {
      title = r.title;
      unlockedRewards.push(r.count);
      startNyang += r.bonus.startNyang || 0;
      mirrorRadius += r.bonus.mirrorRadius || 0;
      maxSpirit += r.bonus.maxSpirit || 0;
      payBonus += r.bonus.payBonus || 0;
    }
  }
  return { discoveredCount, endingsCount, title, unlockedRewards, startNyang, mirrorRadius, maxSpirit, payBonus };
}

export function syncMetaFromState(meta, state) {
  const m = meta || createInitialMeta();
  if (!Array.isArray(m.discoveredIds)) m.discoveredIds = [];
  if (!Array.isArray(m.endingsSeen)) m.endingsSeen = [];
  for (const id of (state?.discoveredIds || [])) {
    if (!m.discoveredIds.includes(id)) m.discoveredIds.push(id);
  }
  if (state?.ending && !m.endingsSeen.includes(state.ending)) {
    m.endingsSeen.push(state.ending);
  }
  if ((state?.bestStreak || 0) > (m.bestStreak || 0)) {
    m.bestStreak = state.bestStreak;
  }
  if (state?.ending && state.ending !== 'fired' && state.phase === 'ending') {
    m.runsCleared = Math.max(m.runsCleared || 0, 1);
  }
  return m;
}

export function saveMeta(meta) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch { /* ignore */ }
}

export function loadMeta() {
  try {
    if (typeof localStorage === 'undefined') return createInitialMeta();
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return createInitialMeta();
    const parsed = JSON.parse(raw);
    return {
      discoveredIds: Array.isArray(parsed?.discoveredIds) ? parsed.discoveredIds : [],
      endingsSeen: Array.isArray(parsed?.endingsSeen) ? parsed.endingsSeen : [],
      bestStreak: Number(parsed?.bestStreak || 0),
      runsCleared: Number(parsed?.runsCleared || 0),
    };
  } catch {
    return createInitialMeta();
  }
}

export function createInitialState(seed = Date.now() & 0xfffffff, meta = null) {
  const metaBonuses = getMetaBonuses(meta);
  return {
    phase: 'title', // 'title' | 'playing' | 'day_summary' | 'ending'
    seed,
    day: 1,
    trust: 4,
    maxTrust: MAX_TRUST,
    nyang: 60 + metaBonuses.startNyang,
    bailTarget: BAIL_TARGET,
    auditHeat: 0,
    streak: 0,
    bestStreak: 0,
    totalJudged: 0,
    totalCorrect: 0,
    totalWrong: 0,
    totalInterrogations: 0,
    scanVerifiedCount: 0,
    unscannedStamps: 0,
    bribesAccepted: 0,
    bribesRefused: 0,
    bribesCaught: 0,
    doubleCrosses: 0,
    inspectorDone: false,
    metaBonuses,
    endlessUnlocked: false,
    endlessMode: false,
    ending: null, // null | 'fired' | 'returned' | 'corrupt' | 'permanent'
    upgrades: {
      wide_mirror: 0,
      truth_bell: 0,
      divine_ink: 0,
      yama_pardon: 0,
    },
    usedSpecialIds: [],
    discoveredIds: [],
    mistakes: [],
    caughtHighlights: [],
    queue: [],
    queueIdx: 0,
    dayStats: {
      judged: 0,
      correct: 0,
      wrong: 0,
      payEarned: 0,
      bribeEarned: 0,
      integrityEarned: 0,
      auditCaught: false,
      auditMsg: '',
      auditTrustLost: 0,
    },
    history: [],
  };
}

export function getCurrentSoul(state) {
  if (!state || state.phase !== 'playing') return null;
  return state.queue[state.queueIdx] || null;
}

export function getMirrorRadius(state) {
  const lv = state?.upgrades?.wide_mirror || 0;
  return 58 + lv * 10 + (state?.metaBonuses?.mirrorRadius || 0);
}

export function getMirrorSpiritStats(state) {
  const lv = state?.upgrades?.wide_mirror || 0;
  return {
    maxSpirit: ([100, 125, 155, 185][lv] || 100) + (state?.metaBonuses?.maxSpirit || 0),
    drainPerSec: 34,
    regenPerSec: [28, 35, 44, 54][lv] || 28,
  };
}

export function getPayMultiplier(state) {
  const lv = state?.upgrades?.divine_ink || 0;
  const base = [1.0, 1.2, 1.45, 1.7][lv] || 1.0;
  return +(base + (state?.metaBonuses?.payBonus || 0)).toFixed(3);
}

export function getAuditDiscount(state) {
  const lv = state?.upgrades?.yama_pardon || 0;
  return [0, 0.18, 0.35][lv] || 0;
}

export function getBailProgress(state) {
  const current = state?.nyang || 0;
  const target = state?.bailTarget || BAIL_TARGET;
  const day = Math.max(1, state?.day || 1);
  return {
    current,
    target,
    ratio: target > 0 ? Math.min(1, Math.max(0, current / target)) : 1,
    remaining: Math.max(0, target - current),
    daysLeft: Math.max(0, TOTAL_DAYS - day + 1),
    met: current >= target,
  };
}

export function isSoulScanVerified(soul) {
  if (!soul || !soul.scan) return false;
  if (soul.kind === 'demon') return !!soul.scan.face;
  if (soul.kind === 'living') return !!soul.scan.chest;
  if (soul.kind === 'forged') return !!soul.scan.seal;
  return [soul.scan.face, soul.scan.chest, soul.scan.seal].filter(Boolean).length >= 2;
}

export function interrogateSoul(state) {
  const soul = getCurrentSoul(state);
  if (!soul) return { ok: false, reason: 'no_soul' };
  const count = soul.interrogateCount || 0;
  const max = soul.maxInterrogations || (soul.interrogate2 ? 2 : 1);
  if (count >= max) return { ok: false, reason: 'already_interrogated' };

  const nextStage = count + 1;
  soul.interrogateCount = nextStage;
  soul.interrogated = nextStage >= max;
  state.totalInterrogations = (state.totalInterrogations || 0) + 1;
  const pack = (nextStage === 2 && soul.interrogate2) ? soul.interrogate2 : soul.interrogate;
  return {
    ok: true,
    stage: nextStage,
    maxStage: max,
    question: pack?.question || '통행증 내용에 거짓은 없소?',
    reply: pack?.reply || '글쎄요, 이상 없을 텐데요.',
    isGuilty: soul.kind === 'demon' || soul.kind === 'forged',
    visualAnomaly: soul.visualAnomaly || null,
  };
}

export function timeoutRushSoul(state) {
  const soul = getCurrentSoul(state);
  if (!soul) return { ok: false, reason: 'no_soul' };
  state.streak = 0;
  state.trust = Math.max(0, state.trust - 1);
  state.totalJudged += 1;
  state.totalWrong += 1;
  state.dayStats.judged += 1;
  state.dayStats.wrong += 1;
  state.mistakes.unshift({
    day: state.day,
    name: soul.surface.name,
    note: `[긴급 민원] ${soul.surface.name} 처리 시간 초과로 신뢰도 -1`,
    verdict: 'timeout',
    expected: soul.truth.expectedVerdict,
    isBribeAudit: false,
  });
  if (state.mistakes.length > 16) state.mistakes.length = 16;

  state.queueIdx += 1;
  let dayFinished = false;
  let ending = null;
  if (state.trust <= 0) {
    state.phase = 'ending';
    state.ending = 'fired';
    ending = 'fired';
    dayFinished = true;
  } else if (state.queueIdx >= state.queue.length) {
    dayFinished = true;
    const auditRes = finishDay(state);
    ending = auditRes.ending;
  }
  return {
    ok: true,
    soul,
    note: `시간 초과! 긴급 민원 누락 (신뢰도 -1)`,
    dayFinished,
    ending,
  };
}

export function shouldTriggerInspector(state) {
  return !!(state && state.day === 5 && !state.inspectorDone && state.queueIdx === 2 && state.phase === 'playing');
}

export function getInspectorEvent(state) {
  const pardonLv = state?.upgrades?.yama_pardon || 0;
  if ((state?.bribesAccepted || 0) === 0) {
    return {
      tier: 'clean',
      title: '염라 감사관 불시 방문',
      speech: '제49번 창구 장부를 살펴봤소. 뇌물 한 푼 없는 청렴한 기록이구려. 포상을 내리겠소!',
      choices: [
        { id: 'reward', label: '청렴 포상 수령 (+80냥 · 신뢰도 +1)' },
      ],
    };
  }
  if ((state?.auditHeat || 0) < 0.45) {
    return {
      tier: 'minor',
      title: '염라 감사관 불시 방문',
      speech: '장부 끝자리가 살짝 어긋난 게 보이오. 소액 과태료로 정리할지, 소명할지 택하시오.',
      choices: [
        { id: 'fine_minor', label: '과태료 60냥 납부 (감사 위험 0%)' },
        { id: 'bluff_minor', label: '잡아떼기 (50% 무사통과 / 실패 시 신뢰도 -1)' },
      ],
    };
  }
  const choices = [];
  if (pardonLv >= 1) {
    choices.push({ id: 'use_pardon', label: '염라 면죄부 제시 (무사통과 · 감사 -25%)' });
  }
  choices.push({ id: 'fine_major', label: '중대 벌금 140냥 납부 (신뢰도 방어 · 감사 0%)' });
  choices.push({ id: 'stall_major', label: '버티기 (신뢰도 -1 · 감사 위험 절반)' });
  return {
    tier: 'major',
    title: '염라 감사관 긴급 감찰',
    speech: '노잣돈 흔적이 너무 짙소! 오늘 이 자리에서 바로 처분하겠소.',
    choices,
  };
}

export function resolveInspectorEvent(state, choiceId, rollOverride = null) {
  state.inspectorDone = true;
  let msg = '';
  let trustDelta = 0;
  let nyangDelta = 0;

  if (choiceId === 'reward') {
    nyangDelta = 80;
    state.nyang += nyangDelta;
    state.dayStats.integrityEarned += nyangDelta;
    if (state.trust < state.maxTrust) {
      state.trust += 1;
      trustDelta = 1;
    }
    msg = '감사관 포상: +80냥 & 신뢰도 회복!';
  } else if (choiceId === 'fine_minor') {
    const pay = Math.min(state.nyang, 60);
    state.nyang -= pay;
    nyangDelta = -pay;
    state.dayStats.integrityEarned -= pay;
    state.auditHeat = 0;
    msg = `과태료 ${pay}냥 납부 완료 (감사 위험 0%)`;
  } else if (choiceId === 'bluff_minor') {
    const roll = rollOverride !== null ? rollOverride : (Math.sin(state.seed + state.day * 31.7) * 0.5 + 0.5);
    if (roll >= 0.5) {
      state.auditHeat = Math.max(0, +(state.auditHeat - 0.15).toFixed(3));
      msg = '운 좋게 감사관의 눈을 피했습니다!';
    } else {
      trustDelta = -1;
      state.trust = Math.max(0, state.trust - 1);
      state.bribesCaught += 1;
      state.mistakes.unshift({ day: state.day, name: '염라 감사관', note: '불시 감찰 거짓 소명 적발 (신뢰도 -1)', verdict: 'audit', expected: 'clean', isBribeAudit: true });
      msg = '거짓 소명 적발! 신뢰도 -1';
    }
  } else if (choiceId === 'use_pardon') {
    state.auditHeat = Math.max(0, +(state.auditHeat - 0.25).toFixed(3));
    msg = '염라 면죄부 제시로 무사 통과!';
  } else if (choiceId === 'fine_major') {
    const pay = Math.min(state.nyang, 140);
    state.nyang -= pay;
    nyangDelta = -pay;
    state.dayStats.integrityEarned -= pay;
    state.auditHeat = 0;
    msg = `벌금 ${pay}냥 납부로 징계 모면 (감사 위험 0%)`;
  } else {
    trustDelta = -1;
    state.trust = Math.max(0, state.trust - 1);
    state.auditHeat = +(state.auditHeat * 0.5).toFixed(3);
    state.bribesCaught += 1;
    state.mistakes.unshift({ day: state.day, name: '염라 감사관', note: '불시 감찰 징계 (신뢰도 -1)', verdict: 'audit', expected: 'clean', isBribeAudit: true });
    msg = '감사 징계! 신뢰도 -1 (위험도 절반 감소)';
  }

  let ending = null;
  if (state.trust <= 0) {
    state.phase = 'ending';
    state.ending = 'fired';
    ending = 'fired';
  }
  return { ok: true, msg, trustDelta, nyangDelta, ending };
}

export function startDay(state, dayNum = state.day) {
  state.day = Math.max(1, Math.floor(dayNum));
  state.phase = 'playing';
  state.ending = null;
  const q = generateDayQueue(state.day, state.seed, state.usedSpecialIds);
  state.queue = q;
  state.queueIdx = 0;
  for (const s of q) {
    if (s.isSpecial && !state.usedSpecialIds.includes(s.id)) {
      state.usedSpecialIds.push(s.id);
    }
  }
  state.dayStats = {
    judged: 0,
    correct: 0,
    wrong: 0,
    payEarned: 0,
    bribeEarned: 0,
    integrityEarned: 0,
    auditCaught: false,
    auditMsg: '',
    auditTrustLost: 0,
    cleanDayBonus: 0,
    cleanTrustRecovered: 0,
    cleanMsg: '',
  };
  return getCurrentSoul(state);
}

export function recordMirrorScan(state, zone) {
  const soul = getCurrentSoul(state);
  if (!soul) return { anomalyTriggered: false };
  soul.scan.everScanned = true;
  let newlyFound = false;
  if (zone === 'face') {
    soul.scan.face = true;
    if (soul.kind === 'demon' && !soul.scan.anomalyFound) {
      soul.scan.anomalyFound = true;
      newlyFound = true;
    }
  } else if (zone === 'chest') {
    soul.scan.chest = true;
    if (soul.kind === 'living' && !soul.scan.anomalyFound) {
      soul.scan.anomalyFound = true;
      newlyFound = true;
    }
  } else if (zone === 'seal') {
    soul.scan.seal = true;
    if (soul.truth.sealForged && !soul.scan.anomalyFound) {
      soul.scan.anomalyFound = true;
      newlyFound = true;
    }
  }
  return { anomalyTriggered: newlyFound, kind: soul.kind, revealTag: soul.truth.revealTag };
}

export function decideBribe(state, decision) {
  const soul = getCurrentSoul(state);
  if (!soul || !soul.bribe || soul.bribe.decided !== null) {
    return { ok: false, reason: 'no_bribe' };
  }
  if (decision === 'accept') {
    soul.bribe.decided = 'accept';
    state.nyang += soul.bribe.amount;
    state.dayStats.bribeEarned += soul.bribe.amount;
    state.bribesAccepted += 1;
    state.auditHeat = Math.min(1.0, +(state.auditHeat + soul.bribe.risk).toFixed(3));
    return { ok: true, decision: 'accept', amount: soul.bribe.amount, auditHeat: state.auditHeat };
  }
  soul.bribe.decided = 'refuse';
  state.bribesRefused += 1;
  return { ok: true, decision: 'refuse', amount: 0, auditHeat: state.auditHeat };
}

export function submitVerdict(state, verdictId, { rushRemainingSec = 0 } = {}) {
  const soul = getCurrentSoul(state);
  if (!soul || !VERDICTS[verdictId]) {
    return { ok: false, reason: 'invalid_state' };
  }
  const expected = soul.truth.expectedVerdict;
  const isBribeAccepted = soul.bribe?.decided === 'accept';
  const scanVerified = isSoulScanVerified(soul);
  const unscanned = !soul.scan.everScanned;

  if (unscanned) state.unscannedStamps = (state.unscannedStamps || 0) + 1;
  if (scanVerified) state.scanVerifiedCount = (state.scanVerifiedCount || 0) + 1;

  let correct = verdictId === expected;
  let outcome = correct ? 'correct' : 'wrong';
  let payDelta = 0;
  let scanBonus = 0;
  let rushBonus = 0;
  let doubleBonus = 0;
  let isBossDefeated = false;
  let trustDelta = 0;
  let integrityBonus = 0;
  let note = '';

  const mult = getPayMultiplier(state);
  const cfg = getDayConfig(state.day);

  if (isBribeAccepted && verdictId === 'reincarnate' && expected === 'hell') {
    outcome = 'bribed_pass';
    correct = true;
    note = `노잣돈 ${soul.bribe.amount}냥 받고 눈감아 줌 (염라 감사 위험 ↑)`;
    state.streak = 0;
    state.mistakes.unshift({
      day: state.day,
      name: soul.surface.name,
      note: `뇌물 받고 ${soul.surface.name} 통과시킴 (+${soul.bribe.amount}냥)`,
      verdict: verdictId,
      expected,
      isBribeAudit: true,
    });
  } else if (isBribeAccepted && verdictId === 'hell') {
    const clawback = Math.min(state.nyang, soul.bribe.amount);
    state.nyang -= clawback;
    state.dayStats.bribeEarned -= clawback;
    state.auditHeat = Math.max(0, +(state.auditHeat - soul.bribe.risk * 0.5).toFixed(3));
    state.doubleCrosses += 1;
    outcome = 'double_cross';
    correct = true;
    payDelta = Math.round(25 * mult);
    state.nyang += payDelta;
    state.dayStats.payEarned += payDelta;
    note = `${soul.surface.name}이 노잣돈을 되뺏고 지옥으로 끌려감!`;
    state.streak += 1;
  } else if (correct) {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const streakBonus = Math.min(8, (state.streak - 1) * 2);
    const baseRaw = 26 + streakBonus;
    const scanMult = scanVerified ? 1.25 : 1.0;
    payDelta = Math.round(baseRaw * scanMult * mult);
    scanBonus = scanVerified ? Math.max(1, payDelta - Math.round(baseRaw * mult)) : 0;

    // Integrity bonus applies only when culprit is verified via Upgyeongdae scan
    if (soul.bribe && soul.bribe.decided !== 'accept' && verdictId === 'hell') {
      if (soul.bribe.decided === null) {
        soul.bribe.decided = 'refuse';
        state.bribesRefused += 1;
      }
      if (scanVerified) {
        integrityBonus = state.day === 5 ? 40 : 20;
        state.dayStats.integrityEarned += integrityBonus;
      }
    }

    // Bonus for beating urgent timer or uncovering double-forged culprit (face + seal scanned!)
    if (soul.rushTimerSec > 0 && rushRemainingSec > 0) {
      rushBonus = 20;
      state.dayStats.integrityEarned += rushBonus;
    }
    if (soul.doubleForged && soul.scan.face && soul.scan.seal) {
      doubleBonus = soul.isBoss ? 60 : 35;
      state.dayStats.integrityEarned += doubleBonus;
    }
    if (soul.isBoss && verdictId === 'hell') {
      isBossDefeated = true;
    }

    state.nyang += payDelta + integrityBonus + rushBonus + doubleBonus;
    state.dayStats.payEarned += payDelta;

    const totalGain = payDelta + integrityBonus + rushBonus + doubleBonus;
    const extras = [];
    if (scanVerified) extras.push('감식 ×1.25');
    if (rushBonus > 0) extras.push(`신속 +${rushBonus}`);
    if (doubleBonus > 0) extras.push(soul.isBoss ? `마왕 이중적발 +${doubleBonus}` : `이중적발 +${doubleBonus}`);
    const extraTag = extras.length ? ` (${extras.join(' · ')})` : '';
    note = soul.kind === 'living'
      ? `정답! 산 사람 무사 송환 (+${totalGain}냥)${extraTag}`
      : (soul.kind === 'normal'
        ? `정답! 정상 환생 처리 (+${totalGain}냥)${extraTag}`
        : `적발! ${soul.truth.revealTag} (+${totalGain}냥)${extraTag}`);

    if (soul.kind !== 'normal') {
      state.caughtHighlights.unshift({ day: state.day, name: soul.surface.name, tag: soul.truth.revealTag });
      if (state.caughtHighlights.length > 10) state.caughtHighlights.length = 10;
    }
  } else {
    state.streak = 0;
    trustDelta = -1;
    state.trust = Math.max(0, state.trust + trustDelta);
    state.mistakes.unshift({
      day: state.day,
      name: soul.surface.name,
      note: soul.truth.mistakeNote,
      verdict: verdictId,
      expected,
      isBribeAudit: false,
    });
    if (state.mistakes.length > 16) state.mistakes.length = 16;
    note = `오판! ${soul.truth.mistakeNote}`;
  }

  if (soul.isSpecial && !state.discoveredIds.includes(soul.id)) {
    state.discoveredIds.push(soul.id);
  }

  state.totalJudged += 1;
  state.dayStats.judged += 1;
  if (outcome === 'wrong') {
    state.totalWrong += 1;
    state.dayStats.wrong += 1;
  } else {
    state.totalCorrect += 1;
    state.dayStats.correct += 1;
  }

  state.queueIdx += 1;
  let dayFinished = false;
  let ending = null;

  if (state.trust <= 0) {
    state.phase = 'ending';
    state.ending = 'fired';
    ending = 'fired';
    dayFinished = true;
  } else if (state.queueIdx >= state.queue.length) {
    dayFinished = true;
    const auditRes = finishDay(state);
    ending = auditRes.ending;
  }

  return {
    ok: true,
    soul,
    verdictId,
    expected,
    outcome,
    correct: outcome !== 'wrong',
    scanVerified,
    scanBonus,
    unscanned,
    payDelta,
    integrityBonus,
    rushBonus,
    doubleBonus,
    isBossDefeated,
    trustDelta,
    note,
    dayFinished,
    ending,
    stampCol: VERDICTS[verdictId].col,
    stampText: VERDICTS[verdictId].stampText,
    dayCfg: cfg,
  };
}

export function finishDay(state, rollOverride = null) {
  const cfg = getDayConfig(state.day);
  let auditCaught = false;
  let auditTrustLost = 0;
  let auditMsg = '';

  if (state.auditHeat >= 0.15) {
    const chance = Math.max(0.05, Math.min(0.95, state.auditHeat + cfg.auditBase * 0.4 - getAuditDiscount(state)));
    const roll = rollOverride !== null
      ? rollOverride
      : (Math.sin(state.seed + state.day * 73.1 + state.bribesAccepted * 17.3) * 0.5 + 0.5);
    if (roll < chance) {
      auditCaught = true;
      auditTrustLost = state.auditHeat >= 0.85 ? 2 : 1;
      state.trust = Math.max(0, state.trust - auditTrustLost);
      state.bribesCaught += 1;
      auditMsg = `염라 불시감사 적발! 뇌물 비리로 신뢰도 -${auditTrustLost}`;
      state.mistakes.unshift({
        day: state.day,
        name: '염라 감사반',
        note: `불시감사에서 노잣돈 비리 적발 (신뢰도 -${auditTrustLost})`,
        verdict: 'audit',
        expected: 'clean',
        isBribeAudit: true,
      });
      state.auditHeat = +(state.auditHeat * 0.35).toFixed(3);
    } else {
      auditMsg = '불시감사를 아슬아슬하게 피했습니다.';
      state.auditHeat = Math.max(0, +(state.auditHeat - 0.12).toFixed(3));
    }
  } else {
    state.auditHeat = Math.max(0, +(state.auditHeat - 0.10).toFixed(3));
  }

  let cleanDayBonus = 0;
  let cleanTrustRecovered = 0;
  let cleanMsg = '';
  if (state.dayStats.wrong === 0 && !auditCaught && state.dayStats.judged > 0 && state.trust > 0) {
    cleanDayBonus = 20;
    state.nyang += cleanDayBonus;
    state.dayStats.integrityEarned += cleanDayBonus;
    if (state.trust < state.maxTrust) {
      state.trust += 1;
      cleanTrustRecovered = 1;
    }
    cleanMsg = `무오판 마감 보너스! +${cleanDayBonus}냥${cleanTrustRecovered ? ' · 신뢰 인장 +1' : ''}`;
  }

  state.dayStats.auditCaught = auditCaught;
  state.dayStats.auditMsg = auditMsg;
  state.dayStats.auditTrustLost = auditTrustLost;
  state.dayStats.cleanDayBonus = cleanDayBonus;
  state.dayStats.cleanTrustRecovered = cleanTrustRecovered;
  state.dayStats.cleanMsg = cleanMsg;

  state.history.push({
    day: state.day,
    correct: state.dayStats.correct,
    wrong: state.dayStats.wrong,
    netNyang: state.dayStats.payEarned + state.dayStats.bribeEarned + state.dayStats.integrityEarned,
    auditCaught,
  });

  if (state.trust <= 0) {
    state.phase = 'ending';
    state.ending = 'fired';
    return { auditCaught, auditTrustLost, auditMsg, ending: 'fired' };
  }

  if (state.day === TOTAL_DAYS && !state.endlessMode) {
    state.endlessUnlocked = true;
    state.phase = 'ending';
    state.ending = computeEnding(state);
    return { auditCaught, auditTrustLost, auditMsg, ending: state.ending };
  }

  state.phase = 'day_summary';
  if (typeof state.dayStats?.cleanDayBonus !== 'number') {
    state.dayStats.cleanDayBonus = 0;
    state.dayStats.cleanTrustRecovered = 0;
    state.dayStats.cleanMsg = '';
  }
  return { auditCaught, auditTrustLost, auditMsg, cleanDayBonus, cleanTrustRecovered, cleanMsg, ending: null };
}

export function computeEnding(state) {
  if (state.trust <= 0) return 'fired';
  const target = state.bailTarget || BAIL_TARGET;
  const acc = state.totalJudged > 0 ? state.totalCorrect / state.totalJudged : 1;
  if (state.bribesAccepted >= 4 || (state.bribesAccepted >= 3 && state.nyang >= target)) return 'corrupt';
  if (state.nyang >= target && acc >= 0.80 && state.bribesAccepted <= 1) return 'returned';
  return 'permanent';
}

export function getEndingInfo(endingId) {
  const map = {
    fired: {
      id: 'fired',
      grade: 'F',
      badge: '파면 · 보석금 몰수',
      title: '제49번 창구 파면',
      desc: '신뢰도가 바닥나 염라대왕의 직인이 찍힌 파면장이 내려왔습니다. 모아 둔 보석금은 몰수되고 지옥 아궁이로 전보됩니다.',
      col: '#B8322A',
    },
    returned: {
      id: 'returned',
      grade: 'S',
      badge: '보석금 완납 · 진엔딩',
      title: '이승 귀환 성공',
      desc: '7일차 새벽이 밝기 전 1,500냥을 모두 모아 청렴한 심판으로 귀환 영수증에 도장을 받았습니다! 이제 무한 야근도 열립니다.',
      col: '#2A6F68',
    },
    corrupt: {
      id: 'corrupt',
      grade: 'B',
      badge: '탐관오리 · 편법 탈출',
      title: '탐관오리 이승 탈출',
      desc: '염라 감사를 아슬아슬하게 피하며 두둑한 노잣돈으로 보석금을 채워 빠져나갔습니다. 뒤가 구리지만 일단 숨은 붙었습니다.',
      col: '#9A6B2F',
    },
    permanent: {
      id: 'permanent',
      grade: 'A',
      badge: '만근 달성 · 정규직 귀속',
      title: '염라국 영구 정규직',
      desc: '7일 근무는 무사히 마쳤지만 귀환 보석금을 채우지 못했거나 기준에 모자랐습니다. 내일부터 제49번 창구 정규직으로 정식 출근합니다.',
      col: '#6E5A44',
    },
  };
  if (endingId === 'promoted') return map.returned;
  if (endingId === 'veteran') return map.permanent;
  return map[endingId] || map.permanent;
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, reason: 'unknown' };
  const lv = state.upgrades[upgradeId] || 0;
  if (lv >= up.maxLv) return { ok: false, reason: 'maxed' };
  const cost = up.costs[lv];
  if (state.nyang < cost) return { ok: false, reason: 'poor', cost };
  state.nyang -= cost;
  state.upgrades[upgradeId] = lv + 1;
  if (upgradeId === 'yama_pardon') {
    state.trust = Math.min(state.maxTrust, state.trust + 1);
  }
  return { ok: true, id: upgradeId, newLv: lv + 1, cost };
}

export function enterEndlessMode(state) {
  state.endlessUnlocked = true;
  state.endlessMode = true;
  state.ending = null;
  if (state.trust <= 0) state.trust = 3;
  startDay(state, Math.max(8, state.day + 1));
}

export function getAccuracy(state) {
  if (!state.totalJudged) return 100;
  return Math.round((state.totalCorrect / state.totalJudged) * 100);
}

export function saveGame(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    const slim = { ...state };
    localStorage.setItem(SAVE_KEY, JSON.stringify(slim));
  } catch { /* ignore */ }
}

export function loadGame() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.day !== 'number') return null;
    if (typeof parsed.bailTarget !== 'number') parsed.bailTarget = BAIL_TARGET;
    if (typeof parsed.scanVerifiedCount !== 'number') parsed.scanVerifiedCount = 0;
    if (typeof parsed.unscannedStamps !== 'number') parsed.unscannedStamps = 0;
    if (typeof parsed.totalInterrogations !== 'number') parsed.totalInterrogations = 0;
    if (typeof parsed.inspectorDone !== 'boolean') parsed.inspectorDone = false;
    if (!parsed.metaBonuses) parsed.metaBonuses = getMetaBonuses(null);
    return parsed;
  } catch {
    return null;
  }
}
