/**
 * engine.js — 《저승창구 49번》 v0.3 Pure Game State Machine
 * Zero DOM dependencies so Node tests can run thousands of cases cleanly.
 */

import { BAIL_TARGET, ACT2_BAIL_TARGET, TOTAL_DAYS, CODEX_REWARDS, getDayConfig, getTodayDateKey, UPGRADES, VERDICTS, generateDayQueue, buildDayLedger, pickCrackdownRegion, buildWantedPoster, buildWantedPosters, buildMorningNewspaper, getActiveEdicts, pickJosa } from './data.js';

export { BAIL_TARGET, ACT2_BAIL_TARGET, TOTAL_DAYS, CODEX_REWARDS, getTodayDateKey, getActiveEdicts, buildMorningNewspaper };
export const SAVE_KEY = 'desk49_save_v1';
export const META_KEY = 'desk49_meta_v1';
export const MAX_TRUST = 5;

export function createInitialMeta() {
  return {
    discoveredIds: [],
    endingsSeen: [],
    bestStreak: 0,
    runsCleared: 0,
    act2Unlocked: false,
    act2Cleared: false,
    dailyRecords: {},
    seenGuides: { lurker: false, fakePulse: false, wrongedSpirit: false, possessedLiving: false, wantedCulprit: false },
  };
}

export function getMetaBonuses(meta) {
  const discoveredCount = Array.isArray(meta?.discoveredIds) ? meta.discoveredIds.length : 0;
  const endingsCount = Array.isArray(meta?.endingsSeen) ? meta.endingsSeen.length : 0;
  const endingsSeen = Array.isArray(meta?.endingsSeen) ? meta.endingsSeen : [];
  const act2Unlocked = !!(meta?.act2Unlocked || (meta?.runsCleared || 0) >= 1
    || endingsSeen.some((e) => e === 'returned' || e === 'reformer' || e === 'merciful' || e === 'permanent' || e === 'corrupt'));
  const act2Cleared = !!meta?.act2Cleared;
  const dailyRecords = (meta?.dailyRecords && typeof meta.dailyRecords === 'object' && !Array.isArray(meta.dailyRecords))
    ? meta.dailyRecords
    : {};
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
  if (act2Cleared) {
    title = '삼도천 대판관';
  }
  return {
    discoveredCount,
    endingsCount,
    title,
    unlockedRewards,
    startNyang,
    mirrorRadius,
    maxSpirit,
    payBonus,
    act2Unlocked,
    act2Cleared,
    dailyRecords,
  };
}

export function syncMetaFromState(meta, state) {
  const m = meta || createInitialMeta();
  if (!Array.isArray(m.discoveredIds)) m.discoveredIds = [];
  if (!Array.isArray(m.endingsSeen)) m.endingsSeen = [];
  if (!m.dailyRecords || typeof m.dailyRecords !== 'object' || Array.isArray(m.dailyRecords)) {
    m.dailyRecords = {};
  }
  if (!m.seenGuides || typeof m.seenGuides !== 'object' || Array.isArray(m.seenGuides)) {
    m.seenGuides = { lurker: false, fakePulse: false, wrongedSpirit: false, possessedLiving: false, wantedCulprit: false };
  }
  for (const id of (state?.discoveredIds || [])) {
    if (!m.discoveredIds.includes(id)) m.discoveredIds.push(id);
  }
  if (state?.ending && state.ending !== 'daily_done' && !m.endingsSeen.includes(state.ending)) {
    m.endingsSeen.push(state.ending);
  }
  if ((state?.bestStreak || 0) > (m.bestStreak || 0)) {
    m.bestStreak = state.bestStreak;
  }
  const runMode = state?.mode || 'act1';
  if (runMode === 'act1' && state?.ending && state.ending !== 'fired' && state.phase === 'ending') {
    m.runsCleared = Math.max(m.runsCleared || 0, 1);
    m.act2Unlocked = true;
  }
  if (m.endingsSeen.some((e) => e === 'returned' || e === 'reformer' || e === 'merciful' || e === 'permanent' || e === 'corrupt')) {
    m.act2Unlocked = true;
  }
  if (runMode === 'act2' && state?.ending === 'act2_master' && state?.phase === 'ending') {
    m.act2Cleared = true;
    m.act2Unlocked = true;
  }
  if (runMode === 'daily' && state?.ending === 'daily_done' && state?.dateKey && !state?.dailyRecorded) {
    const k = String(state.dateKey);
    const prev = m.dailyRecords[k] || { bestScore: 0, bestAcc: 0, bestStreak: 0, plays: 0, lastScore: 0 };
    const score = Number(state.dailyScore || 0);
    const acc = getAccuracy(state);
    m.dailyRecords[k] = {
      bestScore: Math.max(prev.bestScore || 0, score),
      bestAcc: Math.max(prev.bestAcc || 0, acc),
      bestStreak: Math.max(prev.bestStreak || 0, state.bestStreak || 0),
      plays: (prev.plays || 0) + 1,
      lastScore: score,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    state.dailyRecorded = true;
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
    const endingsSeen = Array.isArray(parsed?.endingsSeen) ? parsed.endingsSeen : [];
    const runsCleared = Number(parsed?.runsCleared || 0);
    const act2Unlocked = !!(parsed?.act2Unlocked || runsCleared >= 1
      || endingsSeen.some((e) => e === 'returned' || e === 'reformer' || e === 'merciful' || e === 'permanent' || e === 'corrupt'));
    return {
      discoveredIds: Array.isArray(parsed?.discoveredIds) ? parsed.discoveredIds : [],
      endingsSeen,
      bestStreak: Number(parsed?.bestStreak || 0),
      runsCleared,
      act2Unlocked,
      act2Cleared: !!parsed?.act2Cleared,
      dailyRecords: (parsed?.dailyRecords && typeof parsed.dailyRecords === 'object' && !Array.isArray(parsed.dailyRecords))
        ? parsed.dailyRecords
        : {},
      seenGuides: {
        lurker: !!parsed?.seenGuides?.lurker,
        fakePulse: !!parsed?.seenGuides?.fakePulse,
        wrongedSpirit: !!parsed?.seenGuides?.wrongedSpirit,
        possessedLiving: !!parsed?.seenGuides?.possessedLiving,
        wantedCulprit: !!parsed?.seenGuides?.wantedCulprit,
      },
    };
  } catch {
    return createInitialMeta();
  }
}

export function createInitialState(seed = Date.now() & 0xfffffff, meta = null, options = {}) {
  const mode = (options?.mode === 'act2' || options?.mode === 'daily') ? options.mode : 'act1';
  const dateKey = mode === 'daily' ? String(options?.dateKey || getTodayDateKey()) : null;
  const metaBonuses = getMetaBonuses(meta);
  const bailTarget = mode === 'act2' ? ACT2_BAIL_TARGET : (mode === 'daily' ? 0 : BAIL_TARGET);
  const maxTrust = mode === 'act1' ? MAX_TRUST : 4;
  const trust = mode === 'act1' ? 4 : 3;
  const nyang = mode === 'act2' ? (80 + metaBonuses.startNyang) : (mode === 'daily' ? 0 : (60 + metaBonuses.startNyang));
  return {
    phase: 'title', // 'title' | 'playing' | 'day_summary' | 'ending'
    mode,
    dateKey,
    dailyScore: 0,
    dailyRecorded: false,
    dailyLog: [],
    act2BossDefeated: false,
    seed,
    day: 1,
    trust,
    maxTrust,
    nyang,
    bailTarget,
    auditHeat: 0,
    streak: 0,
    bestStreak: 0,
    totalJudged: 0,
    totalCorrect: 0,
    totalWrong: 0,
    totalInterrogations: 0,
    totalPhoneCalls: 0,
    totalLedgerChecks: 0,
    scanVerifiedCount: 0,
    unscannedStamps: 0,
    bribesAccepted: 0,
    bribesRefused: 0,
    bribesCaught: 0,
    doubleCrosses: 0,
    inspectorDone: false,
    dayLedger: [],
    crackdownRegion: null,
    wantedPoster: null,
    wantedPosters: [],
    wantedChecked: false,
    lastNewspaper: null,
    dayEvents: [],
    edictPenalties: 0,
    storyFlags: {
      bribeRefusedByPowerful: false,
      bribeRefusedName: '',
      chain1Done: false,
      day2LivingOutcome: null,
      day2LivingName: '',
      chain2Done: false,
      day4ForgerOutcome: null,
      day4ForgerName: '',
      chain3Done: false,
      dilemmaFather: null,
      dilemmaWhistleblower: null,
    },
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
  const drainPerSec = state?.mode === 'act2' ? Math.round(34 * 1.30) : 34;
  const limited = state?.mode === 'act2' || state?.mode === 'daily' || (state?.day || 1) >= 2;
  return {
    maxSpirit: ([100, 125, 155, 185][lv] || 100) + (state?.metaBonuses?.maxSpirit || 0),
    drainPerSec,
    regenPerSec: [18, 24, 32, 42][lv] || 18,
    reserve: limited ? ([40, 80, 130, 190][lv] || 40) : Infinity,
    limited,
  };
}

export function getPayMultiplier(state) {
  const lv = state?.upgrades?.divine_ink || 0;
  const base = [1.0, 1.15, 1.30, 1.45][lv] || 1.0;
  return +(base + (state?.metaBonuses?.payBonus || 0)).toFixed(3);
}

export function getAuditDiscount(state) {
  const lv = state?.upgrades?.yama_pardon || 0;
  return [0, 0.18, 0.35][lv] || 0;
}

export function getBailProgress(state) {
  const current = state?.nyang || 0;
  if (state?.mode === 'daily') {
    return { current, target: 0, ratio: 1, remaining: 0, daysLeft: 1, met: false };
  }
  const target = state?.bailTarget || (state?.mode === 'act2' ? ACT2_BAIL_TARGET : BAIL_TARGET);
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
  if (soul.wantedCulprit) return !!(soul.wantedChecked || soul.phoneCalled || soul.targetedInterrogateHit);
  if (soul.wrongedSpirit) return !!(soul.scan.face && (soul.ledgerChecked || soul.phoneCalled));
  if (soul.possessedLiving) return !!(soul.scan.chest && (soul.ledgerChecked || soul.phoneCalled));
  if (soul.lurkerDemon) return !!soul.scan.lurkerRevealed;
  if (soul.kind === 'demon') return !!soul.scan.face;
  if (soul.kind === 'living') return !!soul.scan.chest;
  if (soul.kind === 'forged') return !!soul.scan.seal;
  const checks = [soul.scan.face, soul.scan.chest, soul.scan.seal, !!(soul.ledgerChecked || soul.phoneCalled)].filter(Boolean).length;
  return checks >= 2;
}

export function inspectLedger(state) {
  const soul = getCurrentSoul(state);
  if (soul) {
    if (!soul.ledgerChecked) {
      state.totalLedgerChecks = (state.totalLedgerChecks || 0) + 1;
    }
    soul.ledgerChecked = true;
    soul.scan.everScanned = true;
  }
  return {
    ok: true,
    ledger: Array.isArray(state?.dayLedger) ? state.dayLedger : [],
    currentPass: soul ? {
      name: soul.surface.name,
      age: soul.surface.age,
      region: soul.surface.region,
      cause: soul.surface.cause,
      sealCode: soul.surface.sealCode,
    } : null,
  };
}

export function callMortalPhone(state) {
  const soul = getCurrentSoul(state);
  if (!soul) return { ok: false, reason: 'no_soul' };
  const alreadyCalled = !!soul.phoneCalled;
  if (!alreadyCalled) {
    soul.phoneCalled = true;
    soul.scan.everScanned = true;
    state.totalPhoneCalls = (state.totalPhoneCalls || 0) + 1;
  }
  return {
    ok: true,
    alreadyCalled,
    callee: soul.phone?.callee || '이승 당직실',
    line: soul.phone?.line || '신호만 길게 울립니다.',
  };
}

export function inspectWantedPoster(state) {
  const soul = getCurrentSoul(state);
  if (soul) {
    soul.wantedChecked = true;
    soul.scan.everScanned = true;
  }
  state.wantedChecked = true;
  return { ok: true, poster: state?.wantedPoster || null };
}

export function getSoulWeakEvidence(soul) {
  if (!soul) return [];
  if (soul.isBoss) return ['face', 'ledger', 'phone'];
  if (soul.wantedCulprit) return ['face', 'phone'];
  if (soul.possessedLiving) return ['ledger', 'phone'];
  if (soul.wrongedSpirit) return ['ledger', 'phone'];
  if (soul.kind === 'living') return ['phone'];
  if (soul.kind === 'forged') return soul.visualAnomaly ? ['ledger', 'face'] : ['ledger'];
  if (soul.kind === 'demon') {
    const out = ['face'];
    if (soul.fakePulse) out.push('phone');
    if (soul.doubleForged || soul.ledgerMatch === 'mismatch') out.push('ledger');
    return out;
  }
  return [];
}

const DEFLECT_BY_EVIDENCE = {
  face: {
    question: '얼굴이나 인상착의에 이상한 구석이 있소?',
    reply: '얼굴에 트집 잡을 게 뭐가 있소? 멀쩡한 사람 붙잡지 마시오.',
  },
  ledger: {
    question: '당일 명부랑 관인코드가 안 맞는 것 같은데?',
    reply: '명부랑 코드에 흠 잡을 데 없소. 엉뚱한 소리 마시오.',
  },
  phone: {
    question: '이승에 전화해 보면 거짓이 다 드러날 텐데?',
    reply: '전화 걸어 봤자 달라질 게 없소. 헛짚었구려.',
  },
};

export function interrogateSoul(state, evidenceType = null) {
  const soul = getCurrentSoul(state);
  if (!soul) return { ok: false, reason: 'no_soul' };
  const count = soul.interrogateCount || 0;
  const max = soul.maxInterrogations || (soul.interrogate3 ? 3 : (soul.interrogate2 ? 2 : 1));
  if (count >= max) return { ok: false, reason: 'already_interrogated' };

  const nextStage = count + 1;
  soul.interrogateCount = nextStage;
  soul.interrogated = nextStage >= max;
  state.totalInterrogations = (state.totalInterrogations || 0) + 1;
  const pack = (nextStage === 3 && soul.interrogate3)
    ? soul.interrogate3
    : ((nextStage === 2 && soul.interrogate2) ? soul.interrogate2 : soul.interrogate);

  const weak = getSoulWeakEvidence(soul);
  const targeted = evidenceType === 'face' || evidenceType === 'ledger' || evidenceType === 'phone';
  const targetedHit = targeted ? weak.includes(evidenceType) : (soul.kind === 'demon' || soul.kind === 'forged' || !!soul.wrongedSpirit);

  let lurkerExposed = false;
  if (targetedHit && soul.lurkerDemon && !soul.scan.lurkerRevealed) {
    soul.scan.lurkerRevealed = true;
    soul.scan.anomalyFound = true;
    soul.scan.face = true;
    soul.scan.everScanned = true;
    soul.scan.faceHoldSec = Math.max(soul.scan.faceHoldSec || 0, 0.9);
    lurkerExposed = true;
  }

  let question = pack?.question || '통행증 내용에 거짓은 없소?';
  let reply = pack?.reply || '글쎄요, 이상 없을 텐데요.';
  if (targeted && targetedHit) {
    soul.targetedInterrogateHit = true;
    soul.scan.everScanned = true;
  } else if (targeted && !targetedHit) {
    const def = DEFLECT_BY_EVIDENCE[evidenceType] || DEFLECT_BY_EVIDENCE.face;
    question = def.question;
    reply = def.reply;
  }
  soul.lastInterrogateReply = reply;

  return {
    ok: true,
    stage: nextStage,
    maxStage: max,
    evidenceType: targeted ? evidenceType : null,
    targetedHit,
    question,
    reply,
    isGuilty: soul.kind === 'demon' || soul.kind === 'forged',
    visualAnomaly: soul.visualAnomaly || null,
    lurkerExposed,
    fakePulseExposed: !!(targetedHit && soul.fakePulse),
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
  if (!Array.isArray(state.dailyLog)) state.dailyLog = [];
  state.dailyLog.push({ outcome: 'timeout', scanned: false });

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
  if (state.mode === 'daily') {
    return { ok: true, soul, note: `시간 초과! 긴급 민원 누락 (신뢰도 -1)`, dayFinished, ending };
  }
  if (!state.storyFlags) {
    state.storyFlags = {
      bribeRefusedByPowerful: false, bribeRefusedName: '', chain1Done: false,
      day2LivingOutcome: null, day2LivingName: '', chain2Done: false,
      day4ForgerOutcome: null, day4ForgerName: '', chain3Done: false,
    };
  }
  if (state.day === 2 && soul.kind === 'living' && !state.storyFlags.day2LivingOutcome) {
    state.storyFlags.day2LivingOutcome = 'failed';
    state.storyFlags.day2LivingName = soul.surface.name;
  }
  if (state.day === 4 && soul.kind === 'forged' && !state.storyFlags.day4ForgerOutcome) {
    state.storyFlags.day4ForgerOutcome = 'missed';
    state.storyFlags.day4ForgerName = soul.surface.name;
  }
  if (soul.chainId === 'chain1_secretary') state.storyFlags.chain1Done = true;
  if (soul.chainId === 'chain2_family') state.storyFlags.chain2Done = true;
  return {
    ok: true,
    soul,
    note: `시간 초과! 긴급 민원 누락 (신뢰도 -1)`,
    dayFinished,
    ending,
  };
}

export function shouldTriggerDay6Chain(state) {
  return !!(
    state
    && state.mode === 'act1'
    && state.day === 6
    && state.queueIdx === 1
    && state.phase === 'playing'
    && state.storyFlags
    && !state.storyFlags.chain3Done
    && state.storyFlags.day4ForgerOutcome !== null
  );
}

export function getDay6ChainEvent(state) {
  const caught = state?.storyFlags?.day4ForgerOutcome === 'caught';
  const name = state?.storyFlags?.day4ForgerName || '위조범';
  if (caught) {
    return {
      tier: 'caught',
      title: '감사관 특별 포상 통지',
      speech: `4일차에 ${name}의 위조 관인을 잡아낸 덕분에 본청 문서 유출을 막았소. 특별 수당을 지급하겠소!`,
      choices: [
        { id: 'chain3_reward', label: '특수 검거 수당 수령 (+70냥 · 감사 위험 -10%)' },
      ],
    };
  }
  return {
    tier: 'missed',
    title: '감사관 문서 누출 추궁',
    speech: `4일차에 놓친 ${name}의 가짜 통행증이 환생 구역에서 뒤늦게 적발됐소! 창구 책임을 묻겠소.`,
    choices: [
      { id: 'chain3_fine', label: '행정 벌금 50냥 납부 (신뢰도 유지)' },
      { id: 'chain3_warn', label: '경고 처분 수용 (신뢰 인장 -1 · 보석금 보존)' },
    ],
  };
}

export function resolveDay6ChainEvent(state, choiceId) {
  if (!state.storyFlags) {
    state.storyFlags = {
      bribeRefusedByPowerful: false, bribeRefusedName: '', chain1Done: false,
      day2LivingOutcome: null, day2LivingName: '', chain2Done: false,
      day4ForgerOutcome: null, day4ForgerName: '', chain3Done: false,
    };
  }
  state.storyFlags.chain3Done = true;
  let msg = '';
  let trustDelta = 0;
  let nyangDelta = 0;

  if (choiceId === 'chain3_reward') {
    nyangDelta = 70;
    state.nyang += 70;
    state.dayStats.integrityEarned += 70;
    state.auditHeat = Math.max(0, +(state.auditHeat - 0.10).toFixed(3));
    msg = '특수 검거 포상: +70냥 (감사 위험 -10%)';
  } else if (choiceId === 'chain3_fine') {
    const pay = Math.min(state.nyang, 50);
    state.nyang -= pay;
    nyangDelta = -pay;
    state.dayStats.integrityEarned -= pay;
    msg = `행정 벌금 ${pay}냥 납부 (신뢰 인장 유지)`;
  } else {
    trustDelta = -1;
    state.trust = Math.max(0, state.trust - 1);
    state.mistakes.unshift({
      day: state.day,
      name: '염라 감사관',
      note: `4일차 위조범(${state.storyFlags.day4ForgerName || '미상'}) 누락 경고 (신뢰도 -1)`,
      verdict: 'audit',
      expected: 'hell',
      isBribeAudit: true,
    });
    msg = '감사관 경고 처분! 신뢰 인장 -1';
  }
  let ending = null;
  if (state.trust <= 0) {
    state.phase = 'ending';
    state.ending = 'fired';
    ending = 'fired';
  }
  return { ok: true, msg, trustDelta, nyangDelta, ending };
}

export function shouldTriggerInspector(state) {
  return !!(state && state.mode !== 'daily' && state.day === 5 && !state.inspectorDone && state.queueIdx === 2 && state.phase === 'playing');
}

export function getInspectorEvent(state) {
  const pardonLv = state?.upgrades?.yama_pardon || 0;
  const isAct2 = state?.mode === 'act2';
  const rewardAmt = isAct2 ? 110 : 80;
  const minorFine = isAct2 ? 80 : 60;
  const majorFine = isAct2 ? 180 : 140;
  if ((state?.bribesAccepted || 0) === 0) {
    return {
      tier: 'clean',
      title: isAct2 ? '염라 특별 감찰관 방문' : '염라 감사관 불시 방문',
      speech: '제49번 창구 장부를 살펴봤소. 뇌물 한 푼 없는 청렴한 기록이구려. 포상을 내리겠소!',
      choices: [
        { id: 'reward', label: `청렴 포상 수령 (+${rewardAmt}냥 · 신뢰도 +1)` },
      ],
    };
  }
  if ((state?.auditHeat || 0) < 0.45) {
    return {
      tier: 'minor',
      title: isAct2 ? '염라 특별 감찰관 방문' : '염라 감사관 불시 방문',
      speech: '장부 끝자리가 살짝 어긋난 게 보이오. 소액 과태료로 정리할지, 소명할지 택하시오.',
      choices: [
        { id: 'fine_minor', label: `과태료 ${minorFine}냥 납부 (감사 위험 0%)` },
        { id: 'bluff_minor', label: '잡아떼기 (50% 무사통과 / 실패 시 신뢰도 -1)' },
      ],
    };
  }
  const choices = [];
  if (pardonLv >= 1) {
    choices.push({ id: 'use_pardon', label: '염라 면죄부 제시 (무사통과 · 감사 -25%)' });
  }
  choices.push({ id: 'fine_major', label: `중대 벌금 ${majorFine}냥 납부 (신뢰도 방어 · 감사 0%)` });
  choices.push({ id: 'stall_major', label: '버티기 (신뢰도 -1 · 감사 위험 절반)' });
  return {
    tier: 'major',
    title: isAct2 ? '염라 특별 긴급 감찰' : '염라 감사관 긴급 감찰',
    speech: '노잣돈 흔적이 너무 짙소! 오늘 이 자리에서 바로 처분하겠소.',
    choices,
  };
}

export function resolveInspectorEvent(state, choiceId, rollOverride = null) {
  state.inspectorDone = true;
  const isAct2 = state?.mode === 'act2';
  const rewardAmt = isAct2 ? 110 : 80;
  const minorFine = isAct2 ? 80 : 60;
  const majorFine = isAct2 ? 180 : 140;
  let msg = '';
  let trustDelta = 0;
  let nyangDelta = 0;

  if (choiceId === 'reward') {
    nyangDelta = rewardAmt;
    state.nyang += nyangDelta;
    state.dayStats.integrityEarned += nyangDelta;
    if (state.trust < state.maxTrust) {
      state.trust += 1;
      trustDelta = 1;
    }
    msg = `감사관 포상: +${rewardAmt}냥 & 신뢰도 회복!`;
  } else if (choiceId === 'fine_minor') {
    const pay = Math.min(state.nyang, minorFine);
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
    const pay = Math.min(state.nyang, majorFine);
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
  const seedOrKey = state.mode === 'daily' ? Number(state.dateKey || getTodayDateKey()) : state.seed;
  const q = generateDayQueue(state.day, seedOrKey, state.usedSpecialIds, state.mode || 'act1', state.storyFlags || null);
  state.crackdownRegion = pickCrackdownRegion(q, state.day, seedOrKey, state.mode || 'act1');
  state.dayLedger = buildDayLedger(q, state.day, seedOrKey, state.mode || 'act1');
  state.wantedPosters = buildWantedPosters(q);
  state.wantedPoster = state.wantedPosters[0] || null;
  state.wantedChecked = false;
  state.dayEvents = [];
  if (state.lastNewspaper && state.day >= 2) {
    state.lastNewspaper = {
      ...state.lastNewspaper,
      subItems: [
        ...(state.crackdownRegion ? [`오늘 단속 지역: [${state.crackdownRegion}] 전화 필수 (-30냥).`] : []),
        ...(state.wantedPosters.length > 0 ? [`오늘 A급 수배 전단 ${state.wantedPosters.length}장 발령 — [명부→수배 전단] 대조.`] : []),
        ...(state.lastNewspaper.subItems || []),
      ].slice(0, 2),
    };
  }
  state.queue = q;
  state.queueIdx = 0;
  if (state.mode === 'daily') state.dailyLog = [];
  for (const s of q) {
    if (s.isSpecial && !state.usedSpecialIds.includes(s.id)) {
      state.usedSpecialIds.push(s.id);
    }
  }
  // Reset per-day penalty tracker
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
    edictPenaltiesToday: 0,
  };
  return getCurrentSoul(state);
}

export function advanceLurkerFocus(state, dtSec) {
  const soul = getCurrentSoul(state);
  if (!soul || !soul.lurkerDemon) return { revealed: false, newlyRevealed: false, holdSec: 0 };
  if (soul.scan.lurkerRevealed) {
    return { revealed: true, newlyRevealed: false, holdSec: soul.scan.faceHoldSec || 0.9 };
  }
  soul.scan.everScanned = true;
  soul.scan.face = true;
  soul.scan.faceHoldSec = +((soul.scan.faceHoldSec || 0) + Math.max(0, Number(dtSec) || 0)).toFixed(4);
  if (soul.scan.faceHoldSec >= 0.9) {
    soul.scan.lurkerRevealed = true;
    soul.scan.anomalyFound = true;
    return { revealed: true, newlyRevealed: true, holdSec: soul.scan.faceHoldSec, revealTag: soul.truth.revealTag };
  }
  return { revealed: false, newlyRevealed: false, holdSec: soul.scan.faceHoldSec };
}

export function recordMirrorScan(state, zone) {
  const soul = getCurrentSoul(state);
  if (!soul) return { anomalyTriggered: false };
  soul.scan.everScanned = true;
  let newlyFound = false;
  let lurkerPending = false;
  let fakePulseGlitch = false;
  if (zone === 'face') {
    soul.scan.face = true;
    if (soul.lurkerDemon && !soul.scan.lurkerRevealed) {
      lurkerPending = true;
    } else if (soul.kind === 'demon' && !soul.scan.anomalyFound) {
      soul.scan.anomalyFound = true;
      newlyFound = true;
    }
  } else if (zone === 'chest') {
    soul.scan.chest = true;
    if (soul.fakePulse) {
      fakePulseGlitch = true;
    } else if (soul.kind === 'living' && !soul.scan.anomalyFound) {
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
  return {
    anomalyTriggered: newlyFound,
    lurkerPending,
    fakePulseGlitch,
    ecgMode: zone === 'chest' ? (soul.truth.ecgMode || 'flat') : null,
    bpm: zone === 'chest' ? (soul.truth.bpm || 0) : null,
    residualEcho: zone === 'chest' ? !!soul.residualEcho : false,
    kind: soul.kind,
    revealTag: soul.truth.revealTag,
  };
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
  if (!soul.bribe.innocent && (state.mode || 'act1') === 'act1' && state.day <= 2) {
    if (!state.storyFlags) {
      state.storyFlags = {
        bribeRefusedByPowerful: false, bribeRefusedName: '', chain1Done: false,
        day2LivingOutcome: null, day2LivingName: '', chain2Done: false,
        day4ForgerOutcome: null, day4ForgerName: '', chain3Done: false,
      };
    }
    if (!state.storyFlags.bribeRefusedByPowerful) {
      state.storyFlags.bribeRefusedByPowerful = true;
      state.storyFlags.bribeRefusedName = soul.surface.name;
    }
  }
  return { ok: true, decision: 'refuse', amount: 0, auditHeat: state.auditHeat };
}

export function buildMistakeClue(soul, verdictId) {
  if (!soul) return '증거 재확인이 필요합니다.';
  if (soul.wantedCulprit && verdictId !== 'hell') {
    return 'A급 수배 탈옥 악귀는 명부까지 위조하므로 [수배 전단] 초상·전화 대조 필수 → 지옥행';
  }
  if (soul.wrongedSpirit && verdictId !== 'reincarnate') {
    return '억울한 원귀는 얼굴이 변이돼도 명부 일치·이승 무죄 확인 대상 → 환생';
  }
  if (soul.possessedLiving && verdictId !== 'hell') {
    return `육신 빙의 악귀(심박 ${soul.truth.bpm || 74} BPM이지만 명부 사망 확정·시체 실종) → 지옥행`;
  }
  if (soul.residualEcho && verdictId === 'return_living') {
    return `급사 잔향(${soul.truth.bpm || 22} BPM)은 잠시 뛰다 멈추는 정상 망자 → 환생`;
  }
  if (soul.fakePulse && verdictId === 'return_living') {
    return `가짜 심박(${soul.truth.bpm || 156} BPM 폭주·끊김)은 위장 악귀 → 지옥행`;
  }
  if (soul.bribe?.innocent && verdictId === 'hell') {
    return `청탁 봉투를 낸 ${soul.kind === 'living' ? '산 사람 → 이승송환' : '정상 망자 → 환생'}`;
  }
  if (soul.lurkerDemon && !soul.scan?.lurkerRevealed) {
    return '잠복 악귀는 얼굴 0.9초 집중 응시·추궁으로 적발 → 지옥행';
  }
  if (soul.kind === 'forged') {
    const anom = soul.visualAnomaly?.hint ? `${soul.visualAnomaly.hint} · ` : '';
    return `${anom}관인 균열·변조 날짜 위조범 → 지옥행`;
  }
  if (soul.kind === 'demon') {
    const anom = soul.visualAnomaly?.hint ? `${soul.visualAnomaly.hint} · ` : '';
    return `${anom}얼굴 투시 본모습 위장 악귀 → 지옥행`;
  }
  if (soul.kind === 'living') {
    return `규칙 심박(${soul.truth.bpm || 74} BPM)이 뛰는 산 사람 → 이승송환`;
  }
  return '얼굴·심박·관인 이상 없는 정상 망자 → 환생';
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
  let lurkerBonus = 0;
  let fakePulseBonus = 0;
  let crossCheckBonus = 0;
  let wantedBonus = 0;
  let interrogateBonus = 0;
  let chainBonus = 0;
  let edictFine = 0;
  const edictFineReasons = [];
  let isBossDefeated = false;
  let trustDelta = 0;
  let integrityBonus = 0;
  let note = '';
  let mistakeClue = '';

  const mult = getPayMultiplier(state);
  const cfg = getDayConfig(state.day, state.mode || 'act1');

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
  } else if (soul.dilemmaId === 'father' && verdictId === 'reincarnate') {
    outcome = 'mercy';
    correct = true;
    payDelta = 15;
    state.nyang += payDelta;
    state.dayStats.payEarned += payDelta;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    if (!state.storyFlags) state.storyFlags = {};
    state.storyFlags.dilemmaFather = 'mercy';
    if (!Array.isArray(state.dayEvents)) state.dayEvents = [];
    state.dayEvents.push({ type: 'dilemma_father', name: soul.surface.name, detail: 'mercy' });
    note = '온정 판결! 가장을 환생시켜 어린 딸 수술비 기적이 이어집니다 (+15냥)';
  } else if (soul.dilemmaId === 'whistleblower' && verdictId === 'hell') {
    outcome = 'hq_obey';
    correct = true;
    payDelta = 120;
    state.nyang += payDelta;
    state.dayStats.payEarned += payDelta;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    if (!state.storyFlags) state.storyFlags = {};
    state.storyFlags.dilemmaWhistleblower = 'silenced';
    if (!Array.isArray(state.dayEvents)) state.dayEvents = [];
    state.dayEvents.push({ type: 'dilemma_whistleblower', name: soul.surface.name, detail: 'silenced' });
    note = '본청 지시 수용! 입막음 포상 +120냥 (개혁 엔딩 봉쇄)';
  } else if (isBribeAccepted && verdictId === 'hell' && expected === 'hell') {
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
    note = `${soul.surface.name}${pickJosa(soul.surface.name, '이', '가')} 노잣돈을 되뺏고 지옥으로 끌려감!`;
    state.streak += 1;
  } else if (correct) {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const streakBonus = Math.min(6, Math.floor((state.streak - 1) * 1.5));
    const baseRaw = (state.mode === 'act2' ? 22 : 18) + streakBonus;
    const scanMult = scanVerified ? 1.25 : 1.0;
    payDelta = Math.round(baseRaw * scanMult * mult);
    scanBonus = scanVerified ? Math.max(1, payDelta - Math.round(baseRaw * mult)) : 0;

    // Integrity bonus applies when refusing ANY bribe (culprit or innocent) and stamping the true verdict
    if (soul.bribe && soul.bribe.decided !== 'accept' && verdictId === expected) {
      if (soul.bribe.decided === null) {
        soul.bribe.decided = 'refuse';
        state.bribesRefused += 1;
        if (!soul.bribe.innocent && (state.mode || 'act1') === 'act1' && state.day <= 2) {
          if (!state.storyFlags) {
            state.storyFlags = {
              bribeRefusedByPowerful: false, bribeRefusedName: '', chain1Done: false,
              day2LivingOutcome: null, day2LivingName: '', chain2Done: false,
              day4ForgerOutcome: null, day4ForgerName: '', chain3Done: false,
            };
          }
          if (!state.storyFlags.bribeRefusedByPowerful) {
            state.storyFlags.bribeRefusedByPowerful = true;
            state.storyFlags.bribeRefusedName = soul.surface.name;
          }
        }
      }
      if (scanVerified) {
        integrityBonus = state.day === 5 ? 40 : 20;
        state.dayStats.integrityEarned += integrityBonus;
      }
    }

    // Bonus for beating urgent timer or uncovering double-forged/lurker/fakePulse culprits
    if (soul.rushTimerSec > 0 && rushRemainingSec > 0) {
      rushBonus = 20;
      state.dayStats.integrityEarned += rushBonus;
    }
    if (soul.lurkerDemon && soul.scan.lurkerRevealed) {
      lurkerBonus = 25;
      state.dayStats.integrityEarned += lurkerBonus;
    }
    if (soul.fakePulse && soul.scan.chest && soul.scan.face) {
      fakePulseBonus = 25;
      state.dayStats.integrityEarned += fakePulseBonus;
    }
    if ((soul.wrongedSpirit && verdictId === 'reincarnate' && (soul.ledgerChecked || soul.phoneCalled))
      || (soul.possessedLiving && verdictId === 'hell' && (soul.ledgerChecked || soul.phoneCalled))) {
      crossCheckBonus = 25;
      state.dayStats.integrityEarned += crossCheckBonus;
    }
    if (soul.wantedCulprit && verdictId === 'hell' && (soul.wantedChecked || soul.phoneCalled || soul.targetedInterrogateHit)) {
      wantedBonus = 35;
      state.dayStats.integrityEarned += wantedBonus;
    }
    if (soul.targetedInterrogateHit) {
      interrogateBonus = 15;
      state.dayStats.integrityEarned += interrogateBonus;
    }
    if (soul.doubleForged && soul.scan.face && soul.scan.seal) {
      doubleBonus = soul.id === 'sp_blood_tyrant_true' ? 100 : (soul.isBoss ? 60 : 35);
      state.dayStats.integrityEarned += doubleBonus;
    }
    if (soul.chainId === 'chain1_secretary' && verdictId === 'hell') {
      chainBonus = 30;
      state.dayStats.integrityEarned += chainBonus;
    } else if (soul.chainId === 'chain2_family' && state.storyFlags?.day2LivingOutcome === 'saved' && verdictId === 'reincarnate') {
      chainBonus = 35;
      state.dayStats.integrityEarned += chainBonus;
    } else if (soul.dilemmaId === 'whistleblower' && verdictId === 'reincarnate') {
      chainBonus = 40;
      state.dayStats.integrityEarned += chainBonus;
      if (!state.storyFlags) state.storyFlags = {};
      state.storyFlags.dilemmaWhistleblower = 'protected';
      if (!Array.isArray(state.dayEvents)) state.dayEvents = [];
      state.dayEvents.push({ type: 'dilemma_whistleblower', name: soul.surface.name, detail: 'protected' });
    } else if (soul.dilemmaId === 'father' && verdictId === 'hell') {
      if (!state.storyFlags) state.storyFlags = {};
      state.storyFlags.dilemmaFather = 'strict';
      if (!Array.isArray(state.dayEvents)) state.dayEvents = [];
      state.dayEvents.push({ type: 'dilemma_father', name: soul.surface.name, detail: 'strict' });
    }
    if (soul.wantedCulprit && verdictId === 'hell') {
      if (!Array.isArray(state.dayEvents)) state.dayEvents = [];
      state.dayEvents.push({ type: 'caught_wanted', name: soul.surface.name, detail: 'caught' });
    }
    if (soul.isBoss && verdictId === 'hell') {
      isBossDefeated = true;
      if (soul.id === 'sp_blood_tyrant_true') {
        state.act2BossDefeated = true;
      }
    }

    const extraEarned = integrityBonus + rushBonus + doubleBonus + lurkerBonus + fakePulseBonus + crossCheckBonus + wantedBonus + interrogateBonus + chainBonus;
    state.nyang += payDelta + extraEarned;
    state.dayStats.payEarned += payDelta;

    const totalGain = payDelta + extraEarned;
    const extras = [];
    if (scanVerified) extras.push('감식 ×1.25');
    if (rushBonus > 0) extras.push(`신속 +${rushBonus}`);
    if (lurkerBonus > 0) extras.push(`잠복적발 +${lurkerBonus}`);
    if (fakePulseBonus > 0) extras.push(`가짜심박 +${fakePulseBonus}`);
    if (crossCheckBonus > 0) extras.push(`교차감식 +${crossCheckBonus}`);
    if (wantedBonus > 0) extras.push(`수배검거 +${wantedBonus}`);
    if (interrogateBonus > 0) extras.push(`정타추궁 +${interrogateBonus}`);
    if (doubleBonus > 0) extras.push(soul.isBoss ? `마왕 이중적발 +${doubleBonus}` : `이중적발 +${doubleBonus}`);
    if (chainBonus > 0) extras.push(soul.dilemmaId === 'whistleblower' ? `내부고발 보호 +${chainBonus}` : (soul.chainId === 'chain2_family' ? `유가족 사례 +${chainBonus}` : `보복 저지 +${chainBonus}`));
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
    mistakeClue = buildMistakeClue(soul, verdictId);
    state.mistakes.unshift({
      day: state.day,
      name: soul.surface.name,
      note: soul.truth.mistakeNote,
      clue: mistakeClue,
      verdict: verdictId,
      expected,
      isBribeAudit: false,
    });
    if (state.mistakes.length > 16) state.mistakes.length = 16;
    if (!Array.isArray(state.dayEvents)) state.dayEvents = [];
    if (soul.wantedCulprit) state.dayEvents.push({ type: 'missed_wanted', name: soul.surface.name, detail: 'missed' });
    else if (soul.kind === 'demon') state.dayEvents.push({ type: 'missed_demon', name: soul.surface.name, detail: 'missed' });
    else if (soul.kind === 'living') state.dayEvents.push({ type: 'missed_living', name: soul.surface.name, detail: 'missed' });
    note = `오판! ${mistakeClue}`;
  }

  // v2.1 Cumulative Edict Fines (enforced even on correct verdicts!)
  if (!soul.isTutorial) {
    if (state.crackdownRegion && soul.surface.region === state.crackdownRegion && !soul.phoneCalled) {
      edictFine += 30;
      edictFineReasons.push('단속 지역 전화 미확인 -30냥');
    }
    if (state.mode !== 'daily' && state.day >= 6 && soul.truth.ecgMode === 'living' && (!soul.ledgerChecked || !soul.phoneCalled)) {
      edictFine += 25;
      edictFineReasons.push('심박 이중확인 누락 -25냥');
    }
    if (edictFine > 0) {
      const applied = Math.min(state.nyang, edictFine);
      state.nyang -= applied;
      state.dayStats.integrityEarned -= applied;
      state.dayStats.edictPenaltiesToday = (state.dayStats.edictPenaltiesToday || 0) + 1;
      state.edictPenalties = (state.edictPenalties || 0) + 1;
      note = `${note} · [칙령 벌금: ${edictFineReasons.join(', ')}]`;
    }
  }

  // Passing an A-grade wanted fugitive triggers double trust breach (escaped fugitive!)
  if (outcome === 'wrong' && soul.wantedCulprit && verdictId !== 'hell') {
    const extraTrust = Math.min(state.trust, 1);
    if (extraTrust > 0) {
      state.trust -= extraTrust;
      trustDelta -= extraTrust;
      note = `${note} · [수배범 도주: 신뢰도 추가 -1]`;
    }
  }

  if (soul.isSpecial && !state.discoveredIds.includes(soul.id)) {
    state.discoveredIds.push(soul.id);
  }

  // Record v1.2 branching storyFlags for Chains 1-3 (Act 1)
  if ((state.mode || 'act1') === 'act1') {
    if (!state.storyFlags) {
      state.storyFlags = {
        bribeRefusedByPowerful: false, bribeRefusedName: '', chain1Done: false,
        day2LivingOutcome: null, day2LivingName: '', chain2Done: false,
        day4ForgerOutcome: null, day4ForgerName: '', chain3Done: false,
      };
    }
    if (state.day === 2 && soul.kind === 'living' && !state.storyFlags.day2LivingOutcome) {
      state.storyFlags.day2LivingOutcome = verdictId === 'return_living' ? 'saved' : 'failed';
      state.storyFlags.day2LivingName = soul.surface.name;
    }
    if (state.day === 4 && soul.kind === 'forged' && !state.storyFlags.day4ForgerOutcome) {
      state.storyFlags.day4ForgerOutcome = verdictId === 'hell' ? 'caught' : 'missed';
      state.storyFlags.day4ForgerName = soul.surface.name;
    }
    if (soul.chainId === 'chain1_secretary') state.storyFlags.chain1Done = true;
    if (soul.chainId === 'chain2_family') state.storyFlags.chain2Done = true;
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
  if (!Array.isArray(state.dailyLog)) state.dailyLog = [];
  state.dailyLog.push({ outcome, scanned: !!scanVerified });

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
    lurkerBonus,
    fakePulseBonus,
    crossCheckBonus,
    wantedBonus,
    interrogateBonus,
    edictFine,
    edictFineReasons,
    chainBonus,
    isBossDefeated,
    trustDelta,
    note,
    mistakeClue,
    dayFinished,
    ending,
    stampCol: VERDICTS[verdictId].col,
    stampText: VERDICTS[verdictId].stampText,
    dayCfg: cfg,
  };
}

export function finishDay(state, rollOverride = null) {
  if (state.mode === 'daily') {
    const dailyScore = Math.max(0, state.nyang + state.totalCorrect * 50 + state.bestStreak * 15 - state.totalWrong * 60);
    state.dailyScore = dailyScore;
    state.phase = 'ending';
    state.ending = 'daily_done';
    state.history.push({
      day: 1,
      correct: state.dayStats.correct,
      wrong: state.dayStats.wrong,
      netNyang: state.dayStats.payEarned + state.dayStats.bribeEarned + state.dayStats.integrityEarned,
      auditCaught: false,
    });
    return {
      auditCaught: false,
      auditTrustLost: 0,
      auditMsg: '',
      cleanDayBonus: 0,
      cleanTrustRecovered: 0,
      cleanMsg: '',
      dailyScore,
      ending: 'daily_done',
    };
  }
  const cfg = getDayConfig(state.day, state.mode || 'act1');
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
  const hasDayPenalty = (state.dayStats.edictPenaltiesToday || 0) > 0;
  if (state.dayStats.wrong === 0 && !auditCaught && !hasDayPenalty && state.dayStats.judged > 0 && state.trust > 0) {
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

  state.lastNewspaper = buildMorningNewspaper(
    state.day + 1,
    {
      day: state.day,
      correct: state.dayStats.correct,
      wrong: state.dayStats.wrong,
      events: state.dayEvents || [],
      bribesToday: state.dayStats.bribeEarned > 0,
    },
    state.mode || 'act1',
  );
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
  if (state.mode === 'daily') return 'daily_done';
  const target = state.bailTarget || (state.mode === 'act2' ? ACT2_BAIL_TARGET : BAIL_TARGET);
  const acc = state.totalJudged > 0 ? state.totalCorrect / state.totalJudged : 1;
  if (state.mode === 'act2') {
    if (state.nyang >= target && acc >= 0.82 && state.bribesAccepted <= 1) return 'act2_master';
    if (state.bribesAccepted >= 4 || (state.bribesAccepted >= 3 && state.nyang >= target)) return 'corrupt';
    return 'permanent';
  }
  if (state.bribesAccepted >= 4 || (state.bribesAccepted >= 3 && state.nyang >= target)) return 'corrupt';
  if (state.storyFlags?.dilemmaWhistleblower === 'protected' && state.bribesAccepted === 0 && state.nyang >= target && acc >= 0.80) {
    return 'reformer';
  }
  if (state.storyFlags?.dilemmaFather === 'mercy' && state.bribesAccepted <= 1) {
    return 'merciful';
  }
  if (state.nyang >= target && acc >= 0.80 && state.bribesAccepted <= 1) return 'returned';
  return 'permanent';
}

export function getEndingInfo(endingId) {
  const map = {
    act2_master: {
      id: 'act2_master',
      grade: 'S+',
      badge: '2막 제패 · 삼도천 대판관',
      title: '염라 특별 창구 제패',
      desc: '10일간의 염라 특별 창구와 흑천마 진체를 완파했습니다! 삼도천 대판관 칭호와 S+ 직인이 영구 기록됩니다.',
      col: '#B8322A',
    },
    reformer: {
      id: 'reformer',
      grade: 'S+',
      badge: '명부 개혁 · 진엔딩',
      title: '염라국 명부 대개혁',
      desc: '내부 고발자 이정직을 지켜내고 청렴하게 2,400냥을 모아 조작된 저승 명부 시스템을 통째로 뒤집었습니다!',
      col: '#2A6F68',
    },
    merciful: {
      id: 'merciful',
      grade: 'A+',
      badge: '온정의 차사 · 특별 엔딩',
      title: '인정 많은 저승차사',
      desc: '법도보다 사람의 사정을 먼저 본 선택 끝에도 끝까지 파면되지 않고 열흘 근무를 마쳤습니다.',
      col: '#9A6B2F',
    },
    daily_done: {
      id: 'daily_done',
      grade: 'D',
      badge: '오늘의 창구 완주',
      title: '일일 근무 기록 완료',
      desc: '오늘의 고정 시드 손님 7명을 모두 심판했습니다. 지인들과 점수와 정확도를 비교해 보세요!',
      col: '#2A6F68',
    },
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
      desc: '10일차 새벽이 밝기 전 2,400냥을 모두 모아 청렴한 심판으로 귀환 영수증에 도장을 받았습니다! 이제 무한 야근도 열립니다.',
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
      desc: '10일 근무는 무사히 마쳤지만 귀환 보석금을 채우지 못했거나 기준에 모자랐습니다. 내일부터 제49번 창구 정규직으로 정식 출근합니다.',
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
  startDay(state, Math.max(TOTAL_DAYS + 1, state.day + 1));
}

export function getRunGrade(state) {
  const endingId = state?.ending || ((state?.trust || 0) <= 0 ? 'fired' : 'permanent');
  if (endingId === 'act2_master' || endingId === 'reformer') return 'S+';
  if (endingId === 'merciful') return 'A+';
  if (endingId === 'daily_done') return 'D';
  if (endingId === 'fired') return 'F';
  if (endingId === 'corrupt') return 'B';
  if (endingId === 'returned' || endingId === 'promoted') {
    const acc = getAccuracy(state);
    if (acc >= 92 && (state?.bribesAccepted || 0) === 0 && (state?.totalWrong || 0) <= 3) {
      return 'S';
    }
    return 'A+';
  }
  return 'A';
}

export function getAccuracy(state) {
  if (!state.totalJudged) return 100;
  return Math.round((state.totalCorrect / state.totalJudged) * 100);
}

export function getShareEpitaph(state) {
  const mistakes = Array.isArray(state?.mistakes) ? state.mistakes : [];
  const hasWrongedMistake = mistakes.some((m) => String(m?.clue || m?.note || '').includes('억울한') || String(m?.clue || m?.note || '').includes('무죄'));
  const hasPossessedMistake = mistakes.some((m) => String(m?.clue || m?.note || '').includes('빙의') || String(m?.clue || m?.note || '').includes('BPM'));
  const hasWantedMistake = mistakes.some((m) => String(m?.clue || m?.note || '').includes('수배'));

  if ((state?.doubleCrosses || 0) >= 1) {
    return '뇌물 받아 챙기고 바로 지옥행 찍은 악덕 차사';
  }
  if (state?.ending === 'reformer') {
    return '염라국 명부 뒤집고 전설이 된 내부고발 수호자';
  }
  if (state?.ending === 'act2_master') {
    return '흑천마 진체까지 영수증 처리한 삼도천 대판관';
  }
  if (hasWantedMistake) {
    return '수배 전단 안 보고 A급 탈옥수 놓친 신입';
  }
  if (hasPossessedMistake) {
    return '정상 심박에 속아 시체 탈취 악귀 살려 보낸 호구';
  }
  if (hasWrongedMistake) {
    return '얼굴만 보고 억울한 피해자 지옥 보낸 성급이';
  }
  if ((state?.bribesAccepted || 0) >= 2) {
    return '노잣돈 맛 들여서 감사반에 찍힌 부패 차사';
  }
  if (state?.ending === 'fired' && (state?.totalJudged || 0) <= 5) {
    return '출근 첫날부터 파면당한 저승 역대 최단 기록';
  }
  if (state?.mode === 'daily' && (state?.totalWrong || 0) === 0 && (state?.totalJudged || 0) >= 7) {
    return '오늘의 창구 무결점 컷! 이 점수 깨 볼 사람?';
  }
  if (state?.ending === 'merciful') {
    return '법보다 사람을 먼저 본 인정 많은 차사';
  }
  return '당신도 오늘 시드로 몇 명 맞히나 댓글 도전!';
}

export function buildShareText(state) {
  const mode = state?.mode || 'act1';
  const title = state?.ending === 'act2_master'
    ? '삼도천 대판관'
    : (state?.metaBonuses?.title || '수습 차사');
  const acc = getAccuracy(state);
  const judged = state?.totalJudged || 0;
  const correct = state?.totalCorrect || 0;
  const epitaph = getShareEpitaph(state);

  if (mode === 'daily') {
    const dk = state?.dateKey || getTodayDateKey();
    const log = Array.isArray(state?.dailyLog) ? state.dailyLog : [];
    const emojis = log.map((entry) => {
      if (entry?.outcome === 'bribed_pass') return '🟧';
      if (entry?.outcome === 'double_cross') return '🟦';
      if (entry?.outcome === 'wrong' || entry?.outcome === 'timeout') return '🟥';
      return entry?.scanned ? '🟩' : '🟨';
    }).join('');
    const row = emojis || '⬜';
    const score = Number(state?.dailyScore || 0).toLocaleString();
    return [
      `저승창구 49번 · 오늘의 창구 (${dk})`,
      row,
      `점수 ${score}점 · 정확도 ${acc}% (${correct}/${judged}) · [${title}]`,
      `한줄평: "${epitaph}" #저승창구49번`,
    ].join('\n');
  }

  const endInfo = state?.ending
    ? { ...getEndingInfo(state.ending), grade: getRunGrade(state) }
    : {
      grade: acc >= 92 ? 'S' : (acc >= 75 ? 'A' : (acc >= 60 ? 'B' : 'C')),
      title: `${state?.day || 1}일차 근무 중`,
    };
  const modeLabel = mode === 'act2' ? '2막 염라 특별 창구' : '1막 제49번 창구';
  const nyang = Number(state?.nyang || 0).toLocaleString();
  const target = Number(state?.bailTarget || (mode === 'act2' ? ACT2_BAIL_TARGET : BAIL_TARGET)).toLocaleString();
  const streak = state?.bestStreak || 0;
  return [
    `저승창구 49번 · ${modeLabel}`,
    `[${endInfo.grade}] ${endInfo.title} · 보석금 ${nyang}/${target}냥`,
    `정확도 ${acc}% (${correct}/${judged}) · 최고 ${streak}연속 · [${title}]`,
    `한줄평: "${epitaph}" #저승창구49번`,
  ].join('\n');
}

export function clearSavedRun() {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearAllProgress() {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(META_KEY);
    return true;
  } catch {
    return false;
  }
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
    if (typeof parsed.bailTarget !== 'number') parsed.bailTarget = parsed.mode === 'act2' ? ACT2_BAIL_TARGET : BAIL_TARGET;
    if (typeof parsed.mode !== 'string') parsed.mode = 'act1';
    if (parsed.dateKey === undefined) parsed.dateKey = null;
    if (typeof parsed.dailyScore !== 'number') parsed.dailyScore = 0;
    if (typeof parsed.dailyRecorded !== 'boolean') parsed.dailyRecorded = false;
    if (!Array.isArray(parsed.dailyLog)) parsed.dailyLog = [];
    if (typeof parsed.act2BossDefeated !== 'boolean') parsed.act2BossDefeated = false;
    if (typeof parsed.scanVerifiedCount !== 'number') parsed.scanVerifiedCount = 0;
    if (typeof parsed.unscannedStamps !== 'number') parsed.unscannedStamps = 0;
    if (typeof parsed.totalInterrogations !== 'number') parsed.totalInterrogations = 0;
    if (typeof parsed.totalPhoneCalls !== 'number') parsed.totalPhoneCalls = 0;
    if (typeof parsed.totalLedgerChecks !== 'number') parsed.totalLedgerChecks = 0;
    if (!Array.isArray(parsed.dayLedger)) parsed.dayLedger = [];
    if (parsed.crackdownRegion === undefined) parsed.crackdownRegion = null;
    if (parsed.wantedPoster === undefined) parsed.wantedPoster = null;
    if (!Array.isArray(parsed.wantedPosters)) parsed.wantedPosters = parsed.wantedPoster ? [parsed.wantedPoster] : [];
    if (parsed.lastNewspaper === undefined) parsed.lastNewspaper = null;
    if (!Array.isArray(parsed.dayEvents)) parsed.dayEvents = [];
    if (typeof parsed.wantedChecked !== 'boolean') parsed.wantedChecked = false;
    if (typeof parsed.edictPenalties !== 'number') parsed.edictPenalties = 0;
    if (typeof parsed.inspectorDone !== 'boolean') parsed.inspectorDone = false;
    if (!parsed.storyFlags || typeof parsed.storyFlags !== 'object') {
      parsed.storyFlags = {
        bribeRefusedByPowerful: false, bribeRefusedName: '', chain1Done: false,
        day2LivingOutcome: null, day2LivingName: '', chain2Done: false,
        day4ForgerOutcome: null, day4ForgerName: '', chain3Done: false,
      };
    }
    if (!parsed.metaBonuses) parsed.metaBonuses = getMetaBonuses(null);
    return parsed;
  } catch {
    return null;
  }
}
