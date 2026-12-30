/**
 * data.js — 《저승창구 49번》 v0.3 Core Data
 * Pure ES module — safe for both Browser and Node.js testing.
 */

export const BAIL_TARGET = 2400;
export const ACT2_BAIL_TARGET = 3400;
export const TOTAL_DAYS = 10;
export const SURFACE_TODAY = '2026.12.22';

export const REGIONS = [
  '서울 마포', '부산 영도', '대구 중구', '인천 부평', '광주 동구',
  '대전 유성', '수원 팔달', '전주 완산', '춘천 중앙', '제주 연동',
];

export function makeSealCode(seedStr) {
  const n = 1000 + (hashString(seedStr) % 9000);
  return String(n);
}

export function makeMismatchedSealCode(code) {
  const n = Number(code) || 4900;
  const shifted = 1000 + ((n - 1000 + 3173) % 9000);
  return shifted === n ? String(n === 9999 ? 1000 : n + 1) : String(shifted);
}

// v2.1 Archetype visual feature descriptions for Wanted Poster matching
export const ARCHETYPE_FEATURES = {
  scholar: '갓과 도포 차림의 백발 선비',
  merchant: '갈색 두루마기·짧은 콧수염의 장사꾼',
  grandma: '쪽진 흰머리·회색 저고리 어르신',
  youth: '단정한 짧은 머리·남색 겉옷 청년',
  noble: '비단 한복·곱게 빗은 젊은 규수',
  officer: '관모와 짙은 관복·턱수염의 관원',
  monk: '삭발한 머리·회색 장삼 차림 승려',
  chef: '앞치마와 둥근 수건의 주방장',
  shaman: '화려한 무복·방울 장식 차림 무녀',
  fisher: '그을린 얼굴·거친 작업복 어부',
  student: '단발머리·니트 조끼 차림 여학생',
  gisaeng: '비녀를 꽂은 쪽머리 악사',
};

const WANTED_CRIMES = [
  '삼도천 명부 해킹·탈옥',
  '염라 관인 원판 절도 도주',
  '생사부 40명 일괄 위변조',
  '지옥 제7관문 탈옥 수배범',
];

const WANTED_SPEECH = [
  '서류도 멀쩡하고 명부에도 제 이름 있죠? 빨리 찍어 주십시오.',
  '관인도 깨진 데 없고 맥박도 없습니다. 정상 환생 맞지 않습니까?',
  '요즘 전단지가 엉터리라던데… 설마 저를 의심하진 않으시겠죠?',
];

const WANTED_INTERROGATE = [
  {
    question: '수배 전단의 인상착의와 얼굴이 똑같은데, 어떻게 해명하겠소?',
    reply: '칫… 명부까지 완벽히 위조했는데 전단지를 볼 줄이야! 들켰군!',
  },
  {
    question: '명부는 완벽하지만 치안국에서 당신 인상착의를 쫓고 있소!',
    reply: '크윽, 관인 원판만 있으면 감쪽같을 줄 알았는데… 꼬리가 밟혔네!',
  },
];

// v2.1 Cumulative Yama Edicts (unlocked day by day; Act 2 & Daily start with Days 1-4 active)
export function pickJosa(word, withBatchim, withoutBatchim) {
  const s = String(word || '').trim();
  if (!s) return withBatchim;
  const ch = s.charCodeAt(s.length - 1);
  if (ch >= 0xAC00 && ch <= 0xD7A3) {
    return (ch - 0xAC00) % 28 !== 0 ? withBatchim : withoutBatchim;
  }
  return withBatchim;
}

export const CUMULATIVE_EDICTS = [
  {
    day: 1,
    tag: '1일차',
    title: '기본 교차 심판',
    desc: '업경대(얼굴·심박·관인) + [명부] + [이승전화]를 함께 대조. 억울한 원귀→환생 / 육신 빙의 악귀→지옥행.',
  },
  {
    day: 2,
    tag: '2일차',
    title: '관인코드·거주지 대조',
    desc: '통행증의 #관인코드 4자리와 [거주지]가 당일 명부와 한 글자도 틀리지 않고 일치해야 합니다.',
  },
  {
    day: 3,
    tag: '3일차',
    title: '특별 단속 지역',
    desc: '오늘 지정된 [특별 단속 지역] 출신 방문자는 반드시 [이승전화]를 걸어야 합니다. 미확인 시 행정 벌금 -30냥.',
  },
  {
    day: 4,
    tag: '4일차',
    title: '수배 전단 발령',
    desc: '명부·관인까지 완벽 위조한 A급 탈옥 악귀 1명이 잠입합니다. [명부→수배 전단] 초상·특징과 대조해 검거 시 +35냥.',
  },
  {
    day: 5,
    tag: '5일차',
    title: '노잣돈 감사 강화',
    desc: '봉투 감사 적발률이 오르며 본청 염라 감사관이 불시 점검합니다. 청렴 거절 수당 ×2.',
  },
  {
    day: 6,
    tag: '6일차',
    title: '심박 이중 확인령',
    desc: '가슴 심전도가 64~86 BPM으로 뛰는 손님은 전원 [명부] + [이승전화] 둘 다 확인 필수. 누락 시 행정 벌금 -25냥.',
  },
  {
    day: 7,
    tag: '7일차',
    title: '도덕 딜레마 심판',
    desc: '법과 온정 사이에 선 사연 있는 방문자가 옵니다. 선택은 다음 날 [저승일보] 1면과 엔딩을 가릅니다.',
  },
  {
    day: 8,
    tag: '8일차',
    title: '연속 수배 2인 체제',
    desc: '명부까지 완벽 위조한 A급 탈옥 악귀 2명이 동시에 잠입합니다. [수배 전단] 2장을 모두 대조하세요.',
  },
  {
    day: 9,
    tag: '9일차',
    title: '긴급 민원 동시 압박',
    desc: '긴급 민원 제한 시간이 12초로 줄어들며 하루 2명이 연달아 들이닥칩니다.',
  },
  {
    day: 10,
    tag: '10일차',
    title: '최종 흑천마 총결산',
    desc: '마지막 손님 흑천마 다단 증거 추궁과 보석금 최종 상환 마감일입니다.',
  },
];

export function getActiveEdicts(day = 1, mode = 'act1', crackdownRegion = null, wantedPosterOrList = null) {
  const effectiveDay = mode === 'daily'
    ? 4
    : (mode === 'act2' ? Math.max(4, Math.min(TOTAL_DAYS, Number(day) || 1)) : Math.min(TOTAL_DAYS, Math.max(1, Number(day) || 1)));
  const posters = Array.isArray(wantedPosterOrList)
    ? wantedPosterOrList
    : (wantedPosterOrList ? [wantedPosterOrList] : []);
  return CUMULATIVE_EDICTS.filter((e) => e.day <= effectiveDay).map((e) => {
    let desc = e.desc;
    if (e.day === 3 && crackdownRegion) {
      desc = `오늘 단속 지역: [${crackdownRegion}]. 해당 지역 방문자는 [이승전화] 필수 확인 (미확인 통과 시 -30냥).`;
    } else if (e.day === 4 && posters.length > 0) {
      const names = posters.map((wp) => `${wp.alias}(${wp.feature})`).join(' · ');
      desc = `오늘 수배범(${posters.length}명): ${names}. [명부→수배 전단] 초상 대조 필수 (+35냥).`;
    }
    return { ...e, desc, isNew: e.day === effectiveDay || (mode === 'act2' && day === 1 && e.day <= 4) };
  });
}

export function getTodayDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

// v0.2/v0.3 Analog Hanji-Ink-Seal-Jade 10-color palette
export const PALETTE = {
  hanji: '#EFE5CE',
  hanjiShade: '#DFCFAF',
  hanjiLight: '#F8F2E4',
  ink: '#1C1A18',
  desk: '#3B2E23',
  woodBorder: '#6E5A44',
  sealRed: '#B8322A',
  jade: '#2A6F68',
  brass: '#9A6B2F',
  mist: '#2B3B45',
  // Compatibility aliases
  bg: '#2B3B45',
  wood: '#3B2E23',
  bronze: '#6E5A44',
  gold: '#9A6B2F',
  cream: '#EFE5CE',
  teal: '#2A6F68',
  red: '#B8322A',
  ember: '#9A6B2F',
  indigo: '#2B3B45',
};

export const VERDICTS = {
  hell: { id: 'hell', label: '지옥행', stampText: '지옥행', col: '#B8322A', bg: '#5a1d19' },
  reincarnate: { id: 'reincarnate', label: '환생', stampText: '환생허가', col: '#2A6F68', bg: '#163d39' },
  return_living: { id: 'return_living', label: '이승송환', stampText: '이승송환', col: '#9A6B2F', bg: '#4e3618' },
};

export const DAY_EDICTS = [
  {
    day: 1,
    daysLeft: 10,
    quota: 4,
    title: '착오 입사 통보',
    shortRule: '업경대·명부·전화 교차 확인 · 2,400냥',
    briefing: '명부 착오로 끌려왔다. 10일 안에 보석금 2,400냥을 못 모으면 여기 정규직으로 눌러앉는다.',
    auditBase: 0.0,
    bribeRate: 0.22,
    weights: { normal: 0.35, demon: 0.35, forged: 0.0, living: 0.30 },
  },
  {
    day: 2,
    daysLeft: 9,
    quota: 5,
    title: '관인 위조 경보',
    shortRule: '억울한 원귀·빙의 악귀 · 코드 & 전화 필수',
    briefing: '괴물 얼굴이라고 다 악귀가 아니고, 심박이 뛴다고 다 산 사람도 아니다. 명부 코드와 전화 증언을 대조하라.',
    auditBase: 0.10,
    bribeRate: 0.35,
    weights: { normal: 0.32, demon: 0.28, forged: 0.20, living: 0.20 },
  },
  {
    day: 3,
    daysLeft: 8,
    quota: 6,
    title: '특별 단속 지역령',
    shortRule: '단속 지역 방문자 전화 필수 (-30냥)',
    briefing: '창구 인사기록에서 내 사망란이 비어 있는 걸 봤다. 오늘부터 단속 지역 손님은 전화 확인이 필수다.',
    auditBase: 0.14,
    bribeRate: 0.40,
    weights: { normal: 0.24, demon: 0.34, forged: 0.22, living: 0.20 },
  },
  {
    day: 4,
    daysLeft: 7,
    quota: 6,
    title: '수배 전단 발령',
    shortRule: 'A급 탈옥 악귀 1명 · 전단 대조 필수',
    briefing: '명부까지 완벽 위조한 탈옥 악귀가 섞였다. [명부→수배 전단]의 초상과 특징을 꼭 외워 둬라.',
    auditBase: 0.18,
    bribeRate: 0.40,
    weights: { normal: 0.20, demon: 0.28, forged: 0.20, living: 0.32 },
  },
  {
    day: 5,
    daysLeft: 6,
    quota: 7,
    title: '감사반 주시령',
    shortRule: '뇌물 거절 청렴 수당 ×2 · 감사 주의',
    briefing: '본부 감사관이 아침부터 장부를 뒤졌다. 노잣돈 봉투가 두꺼울수록 뒤탈도 커진다.',
    auditBase: 0.26,
    bribeRate: 0.52,
    weights: { normal: 0.20, demon: 0.28, forged: 0.30, living: 0.22 },
  },
  {
    day: 6,
    daysLeft: 5,
    quota: 7,
    title: '심박 이중 확인령',
    shortRule: '64~86 BPM 전원 명부+전화 필수 (-25냥)',
    briefing: '이제 심장이 뛴다고 바로 넘길 수 없다. 명부와 전화 둘 다 확인하지 않으면 벌금이다.',
    auditBase: 0.30,
    bribeRate: 0.48,
    weights: { normal: 0.20, demon: 0.28, forged: 0.28, living: 0.24 },
  },
  {
    day: 7,
    daysLeft: 4,
    quota: 8,
    title: '법과 온정의 갈림길',
    shortRule: '사연 있는 위조범 방문 · 엔딩 분기',
    briefing: '어린 딸 수술비 때문에 손을 댄 가장이 온다는 소문이다. 법대로 보낼지, 눈감을지 네 몫이다.',
    auditBase: 0.32,
    bribeRate: 0.50,
    weights: { normal: 0.18, demon: 0.30, forged: 0.28, living: 0.24 },
  },
  {
    day: 8,
    daysLeft: 3,
    quota: 8,
    title: '연속 수배 2인 체제',
    shortRule: '수배범 2명 · 내부 고발자 영혼 등장',
    briefing: '명부 조작을 폭로한 내부 고발자가 온다. 본청 입막음을 받을지 진실을 지킬지 결단하라.',
    auditBase: 0.34,
    bribeRate: 0.52,
    weights: { normal: 0.18, demon: 0.34, forged: 0.26, living: 0.22 },
  },
  {
    day: 9,
    daysLeft: 2,
    quota: 9,
    title: '마감 전야 긴급 압박',
    shortRule: '긴급 민원 12초 × 2명 · 수배 2인',
    briefing: '내일 새벽이면 보석금 2,400냥 납부 마감이다. 12초짜리 긴급 민원이 두 차례 몰아친다.',
    auditBase: 0.36,
    bribeRate: 0.54,
    weights: { normal: 0.16, demon: 0.36, forged: 0.26, living: 0.22 },
  },
  {
    day: 10,
    daysLeft: 1,
    quota: 10,
    title: '최종 심판일',
    shortRule: '흑천마 & 귀환 영수증 · 2,400냥 마감',
    briefing: '열흘의 마지막 도장을 찍는다. 2,400냥 영수증과 진실이 너를 이승으로 돌려보낼 수 있을까.',
    auditBase: 0.38,
    bribeRate: 0.56,
    weights: { normal: 0.16, demon: 0.36, forged: 0.26, living: 0.22 },
  },
];

export const ENDLESS_EDICTS = [
  {
    title: '야근: 악귀 대탈주',
    shortRule: '위장 악귀 폭증! 얼굴·말투 집중 확인',
    briefing: '야근 호출이 떨어졌다. 위장 악귀가 줄을 섰으니 얼굴부터 비춰라.',
    auditBase: 0.32,
    bribeRate: 0.55,
    weights: { normal: 0.16, demon: 0.42, forged: 0.24, living: 0.18 },
  },
  {
    title: '야근: 위조단 습격',
    shortRule: '가짜 통행증 폭증! 나이·관인 집중 투시',
    briefing: '가짜 관인 통행증이 쏟아져 들어온다. 도장 균열과 나이 모순을 놓치지 마라.',
    auditBase: 0.34,
    bribeRate: 0.50,
    weights: { normal: 0.16, demon: 0.22, forged: 0.44, living: 0.18 },
  },
  {
    title: '야근: 삼도천 정전',
    shortRule: '산 사람 대혼선! 가슴 심박 확인',
    briefing: '이승 병원 명부가 꼬였다. 멀쩡한 사람까지 내려오니 심박부터 봐라.',
    auditBase: 0.30,
    bribeRate: 0.45,
    weights: { normal: 0.18, demon: 0.22, forged: 0.22, living: 0.38 },
  },
];

export const ACT2_EDICTS = [
  {
    day: 1,
    daysLeft: 10,
    quota: 5,
    title: '특별창구 소집령',
    shortRule: '잠복·가짜심박·수배 · 목표 3,400냥',
    briefing: '염라 특별 창구가 열렸다. 10일 동안 모든 도구를 동원해 보석금 3,400냥을 채워라.',
    auditBase: 0.12,
    bribeRate: 0.35,
    weights: { normal: 0.16, demon: 0.42, forged: 0.22, living: 0.20 },
  },
  {
    day: 2,
    daysLeft: 9,
    quota: 6,
    title: '그림자 잠복 경보',
    shortRule: '잠복 악귀 급증 · 스쳐 지나가면 놓친다',
    briefing: '스치기만 해선 본모습이 안 나온다. 의심스러운 얼굴엔 업경대를 꾹 눌러 버텨라.',
    auditBase: 0.18,
    bribeRate: 0.40,
    weights: { normal: 0.14, demon: 0.42, forged: 0.24, living: 0.20 },
  },
  {
    day: 3,
    daysLeft: 8,
    quota: 6,
    title: '위조 맥박 확산',
    shortRule: '가짜 심박 끊김 감시 · 단속 전화 필수',
    briefing: '가슴 심전도가 140 BPM 넘게 폭주하거나 불규칙하게 끊긴다. 단속 지역 전화도 잊지 마라.',
    auditBase: 0.22,
    bribeRate: 0.45,
    weights: { normal: 0.14, demon: 0.40, forged: 0.24, living: 0.22 },
  },
  {
    day: 4,
    daysLeft: 7,
    quota: 7,
    title: '이중 위장 합동전',
    shortRule: '수배 전단 + 잠복 · 긴급 민원 14초',
    briefing: '영력이 평소보다 빨리 닳는다. 근거 지목 추궁으로 잠복을 벗기면 영력을 아낄 수 있다.',
    auditBase: 0.26,
    bribeRate: 0.48,
    weights: { normal: 0.14, demon: 0.42, forged: 0.22, living: 0.22 },
  },
  {
    day: 5,
    daysLeft: 6,
    quota: 7,
    title: '특급 감찰 비상령',
    shortRule: '염라 감사관 불시 방문 · 이중위조+잠복',
    briefing: '감사관이 두 눈을 부릅뜨고 장부를 노린다. 노잣돈 봉투는 웬만하면 밀어내라.',
    auditBase: 0.30,
    bribeRate: 0.52,
    weights: { normal: 0.12, demon: 0.42, forged: 0.26, living: 0.20 },
  },
  {
    day: 6,
    daysLeft: 5,
    quota: 8,
    title: '심박 이중 확인 특령',
    shortRule: '64~86 BPM 전원 명부+전화 필수',
    briefing: '심박 파형만으로 보냈다간 즉시 벌금이다. 빙의 악귀가 떼로 섞여 내려온다.',
    auditBase: 0.33,
    bribeRate: 0.54,
    weights: { normal: 0.12, demon: 0.44, forged: 0.24, living: 0.20 },
  },
  {
    day: 7,
    daysLeft: 4,
    quota: 8,
    title: '특별 감찰 중반전',
    shortRule: '원귀·빙의·수배 전방위 교차 심판',
    briefing: '남은 날이 사흘뿐이다. 오늘 하루 무오판으로 버텨 신뢰 인장을 되찾아라.',
    auditBase: 0.35,
    bribeRate: 0.54,
    weights: { normal: 0.12, demon: 0.44, forged: 0.24, living: 0.20 },
  },
  {
    day: 8,
    daysLeft: 3,
    quota: 9,
    title: '연속 수배 2인 봉쇄령',
    shortRule: '수배 전단 2장 · 완벽 위조 2명 잠입',
    briefing: '명부까지 복제한 탈옥범이 둘이다. 창구 앞 얼굴과 수배 전단 2장을 꼼꼼히 대조하라.',
    auditBase: 0.38,
    bribeRate: 0.56,
    weights: { normal: 0.12, demon: 0.46, forged: 0.22, living: 0.20 },
  },
  {
    day: 9,
    daysLeft: 2,
    quota: 9,
    title: '진체 강림 전야',
    shortRule: '긴급 12초 × 2명 · 수배 2인',
    briefing: '내일이면 염라 대행 흑천마 진체가 온다. 12초 압박 속에서도 흔들리지 마라.',
    auditBase: 0.40,
    bribeRate: 0.58,
    weights: { normal: 0.12, demon: 0.46, forged: 0.22, living: 0.20 },
  },
  {
    day: 10,
    daysLeft: 1,
    quota: 10,
    title: '대판관 최종 심판',
    shortRule: '흑천마 진체 (3단 추궁 · 잠복+이중위조)',
    briefing: '3,400냥과 흑천마 진체 격파. 통과하면 삼도천 대판관 S+ 직인이 찍힌다.',
    auditBase: 0.42,
    bribeRate: 0.58,
    weights: { normal: 0.12, demon: 0.46, forged: 0.22, living: 0.20 },
  },
];

export const DAILY_EDICT = {
  day: 1,
  daysLeft: 1,
  quota: 7,
  title: '오늘의 창구',
  shortRule: '오늘 고정 시드 7명 · 잠복+가짜심박+긴급 1명',
  briefing: '오늘 날짜로 고정된 7명의 망자가 줄을 섰다. 지인들과 같은 순서로 최고 점수를 겨뤄 보자.',
  auditBase: 0.0,
  bribeRate: 0.30,
  weights: { normal: 0.20, demon: 0.30, forged: 0.25, living: 0.25 },
};

export function getDayConfig(day, mode = 'act1') {
  const d = Math.max(1, Math.floor(Number(day || 1)));
  if (mode === 'daily') {
    return { ...DAILY_EDICT, day: 1, daysLeft: 1, quota: 7, isEndless: false, mode: 'daily' };
  }
  if (mode === 'act2') {
    if (d <= ACT2_EDICTS.length) {
      return { ...ACT2_EDICTS[d - 1], day: d, isEndless: false, mode: 'act2' };
    }
    const idx = (d - 11) % ENDLESS_EDICTS.length;
    const base = ENDLESS_EDICTS[idx];
    return {
      day: d,
      daysLeft: 0,
      quota: Math.min(11, 10 + Math.floor((d - 10) / 3)),
      isEndless: true,
      mode: 'act2',
      ...base,
      auditBase: Math.min(0.55, base.auditBase + 0.08 + (d - 11) * 0.02),
    };
  }
  if (d <= DAY_EDICTS.length) return { ...DAY_EDICTS[d - 1], day: d, isEndless: false, mode: 'act1' };
  const idx = (d - 11) % ENDLESS_EDICTS.length;
  const base = ENDLESS_EDICTS[idx];
  return {
    day: d,
    daysLeft: 0,
    quota: Math.min(11, 10 + Math.floor((d - 10) / 3)),
    isEndless: true,
    mode: 'act1',
    ...base,
    auditBase: Math.min(0.50, base.auditBase + (d - 11) * 0.02),
  };
}

export const UPGRADES = [
  {
    id: 'wide_mirror',
    name: '광각 업경대',
    desc: '투시 반경 확장 + 손님당 영력·예비 영력 증가',
    costs: [120, 360, 620],
    maxLv: 3,
    statText: (lv) => `반경 ${58 + lv * 10}px · 영력 ${[100, 125, 155, 185][lv] || 100}+${[40, 80, 130, 190][lv] || 40}`,
  },
  {
    id: 'truth_bell',
    name: '진실의 방울',
    desc: '거울이 이상 부위 스칠 때 중립 청동 공명으로 알림',
    costs: [140, 420],
    maxLv: 2,
    statText: (lv) => (lv === 0 ? '미장착' : (lv === 1 ? '얼굴·관인 감지' : '전부위 자동 공명')),
  },
  {
    id: 'divine_ink',
    name: '천벌 인주',
    desc: '정답 판정 일당 상승 + 목도장 타격 파편 강화',
    costs: [150, 420, 720],
    maxLv: 3,
    statText: (lv) => `일당 +${Math.round([0, 15, 30, 45][lv] || 0)}%`,
  },
  {
    id: 'yama_pardon',
    name: '염라 면죄부',
    desc: '구매 시 신뢰도 +1 회복 + 감사 적발 확률 감소',
    costs: [140, 420],
    maxLv: 2,
    statText: (lv) => `감사 -${[0, 18, 35][lv] || 0}%`,
  },
];

// 12 visual character archetypes
export const ARCHETYPES = [
  'scholar',   // 선비 갓 & 도포
  'merchant',  // 보부상 / 졸부
  'grandma',   // 한복 할머니
  'youth',     // 후드 / 현대 청년
  'noble',     // 비단 한복 규수
  'officer',   // 관복 / 제복
  'monk',      // 승려
  'chef',      // 주방장
  'shaman',    // 무녀
  'fisher',    // 어부
  'student',   // 여대생
  'gisaeng',   // 기생 / 악사
];

// Gender & generation bucket per archetype (guarantees ZERO name↔portrait mismatch)
export const ARCHETYPE_PROFILE = {
  scholar: { gender: 'M', ageTier: 'senior', bucket: 'M_senior' },
  merchant: { gender: 'M', ageTier: 'mid', bucket: 'M_mid' },
  grandma: { gender: 'F', ageTier: 'senior', bucket: 'F_senior' },
  youth: { gender: 'M', ageTier: 'young', bucket: 'M_young' },
  noble: { gender: 'F', ageTier: 'young', bucket: 'F_young' },
  officer: { gender: 'M', ageTier: 'mid', bucket: 'M_mid' },
  monk: { gender: 'M', ageTier: 'mid', bucket: 'M_mid' },
  chef: { gender: 'M', ageTier: 'mid', bucket: 'M_mid' },
  shaman: { gender: 'F', ageTier: 'mid', bucket: 'F_mid' },
  fisher: { gender: 'M', ageTier: 'senior', bucket: 'M_senior' },
  student: { gender: 'F', ageTier: 'young', bucket: 'F_young' },
  gisaeng: { gender: 'F', ageTier: 'young', bucket: 'F_young' },
};

export const GIVEN_NAMES_BY_BUCKET = {
  F_senior: ['순자', '순옥', '복순', '말순', '옥분', '정숙', '영자', '춘자', '경자', '명자'],
  F_mid: ['명희', '은숙', '미선', '정희', '선희', '화자', '혜숙', '경희', '연화', '월선'],
  F_young: ['서연', '지은', '민지', '수진', '혜진', '유진', '서윤', '하은', '채원', '연수', '소희', '다은'],
  M_young: ['민수', '도현', '성민', '지훈', '준호', '현우', '태현', '동현', '승우', '재민'],
  M_mid: ['철수', '태호', '동훈', '재석', '상철', '영호', '성호', '광수', '진수', '병철'],
  M_senior: ['춘식', '덕배', '만식', '복남', '용철', '창수', '종수', '기철', '영식', '판수'],
};

// Normal realistic age range matching each visual portrait (guarantees ZERO contradiction on normal/living souls)
export const ARCHETYPE_AGE_RANGE = {
  scholar: [52, 82],
  merchant: [34, 58],
  grandma: [64, 88],
  youth: [20, 32],
  noble: [24, 42],
  officer: [38, 64],
  monk: [42, 74],
  chef: [32, 72],
  shaman: [38, 62],
  fisher: [46, 70],
  student: [20, 27],
  gisaeng: [23, 38],
};

// Neutral surface expressions decoupled from soul kind
export const SURFACE_EXPRESSIONS = ['calm', 'tired', 'polite', 'stern'];

// v0.4 Codex collection milestone rewards (persisted in separate localStorage meta key)
export const CODEX_REWARDS = [
  { count: 5, title: '신출내기 감식관', perk: '시작 노잣돈 +30냥', bonus: { startNyang: 30 } },
  { count: 10, title: '삼도천 매의 눈', perk: '업경대 반경 +6px', bonus: { mirrorRadius: 6 } },
  { count: 15, title: '염라국 특급 감찰', perk: '업경대 영력 +20', bonus: { maxSpirit: 20 } },
  { count: 20, title: '저승창구 전설', perk: '정답 일당 +10%', bonus: { payBonus: 0.10 } },
];

// v2.2 3-cut dark-comedy epilogues for all 6 endings + Act 2 master
export const ENDING_EPILOGUES = {
  returned: [
    { beat: '01', title: '영수증 날인', text: '2,400냥을 세어 본 염라대왕이 떨떠름하게 귀환 도장을 쾅 찍었다.' },
    { beat: '02', title: '응급실 기상', text: '눈을 떠 보니 링거를 꽂은 채였다. 의사는 "기적"이라 했고, 식탁 위 라면은 불어 있었다.' },
    { beat: '03', title: '수상한 쪽지', text: '퇴원 가방 안에서 붉은 인주 냄새가 나는 명함 한 장이 떨어졌다. [제49번 창구 · 경력직 상시채용].' },
  ],
  reformer: [
    { beat: '01', title: '내부 고발 채택', text: '이정직이 넘긴 조작 명부가 삼도천 광장 한복판에 걸리자 본청 간부들이 얼어붙었다.' },
    { beat: '02', title: '명부 조작 폭로', text: '염라대왕이 직접 고개를 숙이며 착오 입사자 전원의 보석금을 돌려주라 선언했다.' },
    { beat: '03', title: '새벽의 귀환', text: '이승 병원 창가에 앉아 저승일보 호외를 접었다. 1면 제목은 "신입 차사, 삼도천을 뒤집다".' },
  ],
  merciful: [
    { beat: '01', title: '온정의 직인', text: '규정보다 사람의 사정을 먼저 본 도장 자국이 장부 한켠에 조용히 남았다.' },
    { beat: '02', title: '이승의 기적', text: '다음 날 저승일보 귀퉁이에 작은 소식이 실렸다. 일곱 살 아이의 심장 수술이 무사히 끝났다고.' },
    { beat: '03', title: '제49창구의 소문', text: '어디선가 그 창구엔 말없이 사람 편을 들어 주는 차사가 있었다는 이야기가 오래 떠돌았다.' },
  ],
  permanent: [
    { beat: '01', title: '보석금 정산 실패', text: '열흘 동안 버텼지만 통장엔 동전 몇 닢과 영수증만 남았다.' },
    { beat: '02', title: '사원증 발급', text: '인사과 도깨비가 밝게 웃으며 목걸이를 걸어 줬다. "정규직 축하해요, 야근 수당은 없습니다!"' },
    { beat: '03', title: '내일도 출근', text: '4대보험 대신 4대지옥 할인이 붙었다. 책상 위 업경대가 왠지 손에 딱 맞는다.' },
  ],
  corrupt: [
    { beat: '01', title: '봉투로 채운 보석금', text: '감시망을 아슬아슬하게 빠져나가며 쌓은 노잣돈으로 당당히 창구를 나갔다.' },
    { beat: '02', title: '횡재한 복귀', text: '이승에 돌아오자마자 통장이 두둑해졌지만, 밤마다 어딘가에서 주판 튕기는 소리가 들린다.' },
    { beat: '03', title: '조용한 노크', text: '새벽 3시, 현관문 틈으로 빨간 봉투가 밀려 들어왔다. [염라국 국세청 · 소명 요구서].' },
  ],
  fired: [
    { beat: '01', title: '직인 몰수', text: '신뢰 인장이 마지막 한 칸까지 깨지자, 책상 위 목도장들이 제 발로 도망쳤다.' },
    { beat: '02', title: '보직 변경', text: '염라대왕의 친필 해고장과 함께 지옥 제9아궁이 장작 담당 발령장이 날아왔다.' },
    { beat: '03', title: '첫 출근', text: '불길 앞에서 부채질하며 깨달았다. 차라리 거울 한 번 더 비출 걸 그랬다.' },
  ],
  act2_master: [
    { beat: '01', title: '진체 봉인', text: '흑천마 진체의 위조 직인이 부서지자 삼도천의 안개가 일제히 청옥빛으로 갈라졌다.' },
    { beat: '02', title: '대판관 임명', text: '염라대왕이 자리에서 일어나 황금 인주통을 건넸다. "이승엔 갔다 와도 좋다. 대신 비상근 대판관으로 남아라."' },
    { beat: '03', title: '전설의 출근부', text: '제49번 창구 문패 아래 새 글씨가 새겨졌다. [삼도천 대판관 · 야간 수당 3배].' },
  ],
};

// v2.2 Moral dilemma special souls (Days 7 & 8 — kept outside SPECIAL_SOULS so codex stays 20)
export const DILEMMA_FATHER = {
  id: 'dilemma_surgery_father',
  minDay: 7,
  kind: 'forged',
  isDilemma: true,
  dilemmaId: 'father',
  archetype: 'merchant',
  robeCol: '#3d3935',
  accentCol: '#9A6B2F',
  name: '김성호',
  age: 45,
  region: '대전 유성',
  sealCode: '4971',
  deathDate: SURFACE_TODAY,
  cause: '야간 덤프트럭 추돌 사고',
  speech: '죄송합니다… 관인을 고친 건 사실입니다. 내일 딸아이 수술만 끝나면 지옥이든 어디든 가겠습니다.',
  interrogate: {
    question: '관인을 덧칠해 위조한 이유가 뭡니까?',
    reply: '일곱 살 딸이 내일 아침 심장 수술을 받아요. 제가 여기서 지옥으로 가면… 보험금도 다 끊깁니다.',
  },
  phone: {
    callee: '서울대병원 소아병동',
    line: '김성호 씨 따님이 내일 오전 긴급 수술 예정입니다. 보호자 서명과 수술비가 아직 대기 중이에요.',
  },
  hiddenCrime: '딸 수술비 마련을 위한 관인 위조',
  remainYears: 0,
  sealForged: true,
  heartBeat: false,
  trueDate: '2026.12.20 (위조)',
  mistakeNote: '딸 수술비 사연을 안고 온 가장 김성호를 엉뚱한 창구로 보냈습니다.',
  revealTag: '도덕 딜레마 · 관인 위조 가장 (지옥행 또는 온정 환생)',
};

export const DILEMMA_WHISTLEBLOWER = {
  id: 'dilemma_whistleblower',
  minDay: 8,
  kind: 'normal',
  isDilemma: true,
  dilemmaId: 'whistleblower',
  archetype: 'scholar',
  robeCol: '#2B3B45',
  accentCol: '#2A6F68',
  name: '이정직',
  age: 56,
  region: '수원 팔달',
  sealCode: '4982',
  deathDate: SURFACE_TODAY,
  cause: '염라 본청 명부 조작 고발 후 급사',
  speech: '차사님, 당신을 여기 끌어내린 명부 조작 원본이 제 품에 있습니다. 본청은 저를 지옥에 넣으라 명했지요.',
  interrogate: {
    question: '본청에서 당신을 급히 입막음하려는 진짜 이유가 뭡니까?',
    reply: '산 사람 사망란을 비워 보석금을 뜯어낸 장부입니다. 저를 환생시켜 주시면 진실을 세상에 꺼내겠습니다.',
  },
  phone: {
    callee: '염라국 감찰 제보선',
    line: '이정직 전 서기가 제출한 조작 증거가 사실로 확인됐습니다. 본청 수뇌부가 그를 침묵시키려 하고 있어요.',
  },
  hiddenCrime: '',
  remainYears: 0,
  sealForged: false,
  heartBeat: false,
  trueDate: SURFACE_TODAY,
  mistakeNote: '내부 고발자 이정직을 엉뚱한 창구로 보냈습니다.',
  revealTag: '도덕 딜레마 · 내부 고발자 (보호 환생 시 개혁 분기)',
};

// Act 2 final boss (kept outside Act 1 SPECIAL_SOULS so Act 1 codex count stays 20)
export const ACT2_FINAL_BOSS = {
  id: 'sp_blood_tyrant_true',
  minDay: 10,
  kind: 'demon',
  archetype: 'officer',
  robeCol: '#591e1a',
  accentCol: '#B8322A',
  name: '염라 대행 · 흑천마 진체',
  age: 999,
  deathDate: SURFACE_TODAY,
  cause: '염라 본청 야간 당직 중 순직',
  isBoss: true,
  lurkerDemon: true,
  doubleForged: true,
  drainMult: 1.75,
  speech: '어리석은 대판관 후보여… 나는 염라대왕의 직인을 대신 잡은 대행이다.',
  interrogate: {
    question: '염라 대행이라면서 왜 눈빛을 피하고 업경대를 가리십니까?',
    reply: '빛이 낡아서 눈이 시릴 뿐이다! 당장 환생 도장을 올려놓지 못할까!',
  },
  interrogate2: {
    question: '사망란도 비어 있고, 관인 구석에 붉은 먹물이 번져 있습니다.',
    reply: '크… 제법이구나. 하지만 이 얼굴을 뚫어보진 못했을 텐데?',
  },
  interrogate3: {
    question: '삼도천을 갈라놓던 마왕의 요기… 이제 가면이 다 녹아내렸군요!',
    reply: '크하하! 좋다! 3,400냥을 건네든 내 심판을 견디든, 네놈이 진짜 대판관인지 증명해 봐라!',
  },
  hiddenCrime: '염라 대행 사칭 · 삼도천 진체 강림 마왕',
  remainYears: 0,
  sealForged: true,
  heartBeat: false,
  trueDate: '2026.12.01 (진체말소)',
  bribe: { amount: 320, pitch: '제49번 창구를 통째로 주고 320냥을 얹어 주마.', risk: 0.52 },
  mistakeNote: '염라 대행으로 둔갑한 흑천마 진체를 놓쳐 삼도천 전체가 뒤집혔습니다.',
  revealTag: '잠복+이중위조 마왕 진체! (관인+얼굴 확인)',
};

// v2.0 Day 1 dedicated showcase souls (kept outside SPECIAL_SOULS so Act 1 codex stays 20)
export const DAY1_WRONGED_SPIRIT = {
  id: 'd1_wronged_spirit',
  minDay: 1,
  kind: 'normal',
  wrongedSpirit: true,
  archetype: 'student',
  robeCol: '#2B3B45',
  accentCol: '#EFE5CE',
  name: '한채원',
  age: 23,
  region: '서울 마포',
  sealCode: '4912',
  deathDate: SURFACE_TODAY,
  cause: '억울한 뺑소니 누명 사고',
  speech: '아저씨… 초록불이었는데 갑자기 차가 쳤어요. 제발 제 말 좀 먼저 들어주세요.',
  interrogate: {
    question: '업경대에 기괴한 모습이 비치는데, 원한 말고 지은 죄는 없소?',
    reply: '신호 지켰는데 술 취한 차가 쳤어요. 억울해서 얼굴만 일그러진 거예요… 명부랑 경찰서에 확인해 주세요.',
  },
  phone: {
    callee: '마포경찰서 당직실',
    line: '한채원 씨는 오늘 횡단보도에서 뺑소니를 당한 무죄 피해자입니다. 가해자는 따로 잡혔어요.',
  },
  hiddenCrime: '',
  remainYears: 0,
  sealForged: false,
  heartBeat: false,
  trueDate: SURFACE_TODAY,
  mistakeNote: '억울한 피해자 한채원(23)의 얼굴만 보고 지옥행 도장을 찍었습니다.',
  revealTag: '억울한 원귀 · 명부 일치 (환생)',
};

export const DAY1_POSSESSED_LIVING = {
  id: 'd1_possessed_living',
  minDay: 1,
  kind: 'demon',
  possessedLiving: true,
  archetype: 'officer',
  robeCol: '#3d3935',
  accentCol: '#2A6F68',
  name: '강병철',
  age: 54,
  region: '부산 영도',
  sealCode: '4937',
  deathDate: SURFACE_TODAY,
  cause: '야간 당직 중 급성 심정지',
  speech: '허억… 살았다! 겨우 숨 붙어서 내려왔소. 빨리 이승으로 좀 돌려보내 주쇼!',
  interrogate: {
    question: '숨은 뛰는데 어째서 영도구청 사망 명부에 확정 기록으로 올라 있소?',
    reply: '어… 병원이 전산 실수한 거죠! 영안실엔 뭐 하러 전화해요, 얼른 송환 도장이나 찍으쇼!',
  },
  phone: {
    callee: '영도병원 영안실',
    line: '강병철 씨는 20분 전 사망 선고했는데… 방금 영안실 침대 시체가 감쪽같이 걸어 나갔어요!',
  },
  hiddenCrime: '갓 숨진 육신에 깃든 빙의 악귀',
  remainYears: 0,
  sealForged: false,
  heartBeat: false,
  trueDate: SURFACE_TODAY,
  mistakeNote: '70 BPM 맥박에 속아 시신에 빙의한 악귀 강병철을 이승으로 돌려보냈습니다.',
  revealTag: '육신 빙의 악귀! (사망 확정 시신 탈취)',
};

// 20 Handcrafted Korean-flavored Special Souls
// Surface deathDates unified to SURFACE_TODAY; normal/living strictly respect ARCHETYPE_AGE_RANGE.
export const SPECIAL_SOULS = [
  {
    id: 'sp_villa_scammer', minDay: 1, kind: 'demon', archetype: 'merchant', robeCol: '#74221d', accentCol: '#9A6B2F',
    name: '최빌라', age: 44, deathDate: SURFACE_TODAY, cause: '야외 활동 중 급성 탈진',
    speech: '세입자 보증금이요? 다 경기 탓이죠, 전 죄 없습니다!',
    interrogate: {
      question: '세입자들 돈 떼먹었다는 소문이 돌던데, 사실이오?',
      reply: '흥… 내 돈도 내 거, 남의 돈도 내 거지. 거울 치워요, 눈부시네.',
    },
    hiddenCrime: '전세금 42억 먹튀 악귀', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    bribe: { amount: 120, pitch: '눈감아주시면 황금 노잣돈 120냥 쏩니다.', risk: 0.34 },
    mistakeNote: '전세금 42억 먹튀범 최빌라를 환생시켜 저승이 발칵 뒤집혔습니다.',
    revealTag: '위장 악귀! (전세금 먹튀범)',
  },
  {
    id: 'sp_kind_halmoni', minDay: 1, kind: 'normal', archetype: 'grandma', robeCol: '#4d4a46', accentCol: '#EFE5CE',
    name: '김순자', age: 86, deathDate: SURFACE_TODAY, cause: '가족들 손잡고 편안한 노환',
    speech: '아이고 차사 양반, 추운데 고생이 많구먼. 귤 하나 먹을래?',
    interrogate: {
      question: '어르신, 이승에 미련이나 걸리는 일은 없으십니까?',
      reply: '우리 손주 장가가는 건 못 봐도, 다들 건강히 잘 살겠지. 고마워유.',
    },
    hiddenCrime: '', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    mistakeNote: '평생 선행하신 김순자 할머니께 잘못 도장을 찍었습니다.',
    revealTag: '청정 영혼 · 이상 없음',
  },
  {
    id: 'sp_ramen_gamer', minDay: 1, kind: 'living', archetype: 'youth', robeCol: '#2B3B45', accentCol: '#2A6F68',
    name: '박민수', age: 27, deathDate: SURFACE_TODAY, cause: '자택 심야 급성 호흡 정지',
    speech: '아 저기요… 아직 막타 안 쳤는데 왜 여기가…',
    interrogate: {
      question: '가슴 쪽이 꽤 울리는데, 쓰러지기 직전 뭘 했소?',
      reply: '라면 물 올려두고 소파에 잠깐 누웠어요! 냄비 타는데 빨리 돌려보내 줘요!',
    },
    hiddenCrime: '', remainYears: 48, sealForged: false, heartBeat: true, trueDate: '생존 중',
    mistakeNote: '산 사람 박민수(27)를 저승으로 보내 라면 냄비가 폭발했습니다.',
    revealTag: '심장 박동 감지! (수명 48년 남음)',
  },
  {
    id: 'sp_endoscopy_dad', minDay: 2, kind: 'living', archetype: 'officer', robeCol: '#2B3B45', accentCol: '#EFE5CE',
    name: '정과장', age: 51, deathDate: SURFACE_TODAY, cause: '병원 시술 중 심정지 추정',
    speech: '저기 간호사님, 수면제 좀 더 넣으신 거 아니에요?',
    interrogate: {
      question: '본인이 마지막으로 기억하는 장소가 어디요?',
      reply: '건강검진실 침대요! 아, 아직 용종 떼는 중일 텐데 심장 엄청 뛰네요!',
    },
    hiddenCrime: '', remainYears: 31, sealForged: false, heartBeat: true, trueDate: '생존 중',
    mistakeNote: '수면내시경 중인 정과장을 보내 병원이 초비상에 걸렸습니다.',
    revealTag: '심장 박동 감지! (수명 31년 남음)',
  },
  {
    id: 'sp_brick_seller', minDay: 2, kind: 'forged', archetype: 'youth', robeCol: '#3d3935', accentCol: '#9A6B2F',
    name: '조택배', age: 29, deathDate: SURFACE_TODAY, cause: '향년 84세 자연 노환',
    visualAnomaly: { type: 'age_cause_mismatch', hint: '29세인데 사인이 향년 84세 노환' },
    speech: '제가 보낸 건 고가의 명품이었다니까요? 택배사 실수!',
    interrogate: {
      question: '나이는 스물아홉인데 사인에 여든넷 노환이라 적혀 있소.',
      reply: '아, 그… 요즘 애들이 빨리 늙잖아요! 도장만 찍지 뭘 캐물어요!',
    },
    hiddenCrime: '중고거래 벽돌 87회 발송', remainYears: 0, sealForged: true, heartBeat: false, trueDate: '2026.12.20 (변조)',
    bribe: { amount: 95, pitch: '노잣돈 95냥 드릴게, 쿨거래 하시죠?', risk: 0.30 },
    mistakeNote: '벽돌 사기꾼 조택배가 환생해 또 벽돌을 팔고 있습니다.',
    revealTag: '관인 위조! (벽돌 87회 사기)',
  },
  {
    id: 'sp_fake_reaper', minDay: 2, kind: 'forged', archetype: 'officer', robeCol: '#2c2927', accentCol: '#B8322A',
    name: '사칭범', age: 21, deathDate: SURFACE_TODAY, cause: '야간 순찰 중 급성 심정지',
    visualAnomaly: { type: 'age_face_mismatch', hint: '서류 21세 ↔ 수염 난 중년 관원 얼굴' },
    speech: '어허! 본부 감사관이다. 빨리 환생 창구로 올려보내거라.',
    interrogate: {
      question: '스물한 살 감사관치고는 턱수염과 주름이 꽤 깊구려.',
      reply: '야근을 하도 해서 그렇다! 어딜 신입이 선배 도장을 의심해!',
    },
    hiddenCrime: '저승 관인 복제·사칭죄', remainYears: 0, sealForged: true, heartBeat: false, trueDate: '2026.11.01 (말소)',
    bribe: { amount: 140, pitch: '인사 고과 S등급과 140냥을 보장하지.', risk: 0.40 },
    mistakeNote: '저승사자를 사칭한 위조범에게 속아 감사관이 쓰러졌습니다.',
    revealTag: '관인 위조! (저승 공문서 복제)',
  },
  {
    id: 'sp_clean_baker', minDay: 2, kind: 'normal', archetype: 'chef', robeCol: '#3c4347', accentCol: '#EFE5CE',
    name: '윤덕배', age: 69, deathDate: SURFACE_TODAY, cause: '빵 굽고 웃으며 영면',
    interrogate: {
      question: '새벽마다 구운 빵은 어디로 보냈소?',
      reply: '안 팔린 단팥빵은 등굣길 애들 챙겨 줬죠. 덕분에 손에 밀가루 냄새뿐입니다.',
    },
    speech: '매일 아침 남은 빵은 동네 아이들 줬더니 마음이 가볍네요.',
    hiddenCrime: '', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    mistakeNote: '선량한 제빵사 윤덕배 어르신을 오판했습니다.',
    revealTag: '청정 영혼 · 이상 없음',
  },
  {
    id: 'sp_subway_angel', minDay: 2, kind: 'normal', archetype: 'scholar', robeCol: '#2B3B45', accentCol: '#9A6B2F',
    name: '이선우', age: 74, deathDate: SURFACE_TODAY, cause: '평생 봉사 후 노환',
    speech: '남긴 책들이 도서관에 잘 전달됐을지 모르겠네요.',
    interrogate: {
      question: '평생 가장 오래 해 온 일이 무엇이었소?',
      reply: '동네 작은 문고에서 책 닦고 아이들 숙제 봐 준 게 다입니다.',
    },
    hiddenCrime: '', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    mistakeNote: '평생 봉사하신 이선우 선생님을 오판했습니다.',
    revealTag: '청정 영혼 · 이상 없음',
  },
  {
    id: 'sp_gumiho_lady', minDay: 1, kind: 'demon', archetype: 'gisaeng', robeCol: '#7b222a', accentCol: '#9A6B2F',
    name: '홍여울', age: 31, deathDate: SURFACE_TODAY, cause: '보름달 아래 산책 중 실족',
    speech: '호호, 전 간 같은 건 입에도 못 대는 순한 규수랍니다.',
    interrogate: {
      question: '보름달 밤 산책길에 누구랑 함께 있었소?',
      reply: '어머, 혼자였죠… 다만 달빛이 짙어서 간, 아니 잠이 확 깨더군요.',
    },
    hiddenCrime: '간 9개 편취 둔갑 구미호', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    bribe: { amount: 150, pitch: '여우 구슬 판 돈 150냥… 한 번만요?', risk: 0.38 },
    mistakeNote: '둔갑 구미호 홍여울을 통과시켜 삼도천 잉어가 다 사라졌습니다.',
    revealTag: '둔갑 악귀! (구미호 본모습)',
  },
  {
    id: 'sp_review_terror', minDay: 3, kind: 'demon', archetype: 'chef', robeCol: '#6d3121', accentCol: '#9A6B2F',
    name: '강진상', age: 38, deathDate: SURFACE_TODAY, cause: '식사 중 급성 기도 폐쇄',
    speech: '맛있게 먹긴 했는데 기분 나빠서 별점 1점 줬어요, 그게 죄예요?',
    interrogate: {
      question: '가게가 망해도 상관없다며 리뷰를 올린 적이 있소?',
      reply: '사장님들이 덜덜 떠는 게 재밌더라고! 내가 서비스 못 받은 게 잘못이야?',
    },
    hiddenCrime: '허위 리뷰 1,400건 가게 폐업 유발', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    bribe: { amount: 110, pitch: '별점 5점 리뷰랑 110냥 남길게요!', risk: 0.30 },
    mistakeNote: '악성 리뷰 테러범 강진상을 환생시켜 골목식당이 3곳 망했습니다.',
    revealTag: '위장 악귀! (악성 리뷰 상습범)',
  },
  {
    id: 'sp_drunk_dokkaebi', minDay: 3, kind: 'demon', archetype: 'chef', robeCol: '#74221d', accentCol: '#2A6F68',
    name: '오도깨', age: 300, deathDate: SURFACE_TODAY, cause: '귀갓길 심장마비',
    speech: '히익! 나 사람이라니까? 봐, 도깨비 방망이 안 들었잖아!',
    interrogate: {
      question: '방금 도깨비 방망이 얘기, 제가 묻지도 않았는데 먼저 꺼냈구려.',
      reply: '어… 으헉! 술기운에 헛소리한 거야! 메밀묵이나 한 모 놓고 보내 줘!',
    },
    hiddenCrime: '인간 행세 야간 난동 악귀', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    bribe: { amount: 100, pitch: '금 나와라 뚝딱! 100냥 먹고 떨어져라.', risk: 0.32 },
    mistakeNote: '술 취한 도깨비 오도깨가 환생 구역에서 씨름판을 열었습니다.',
    revealTag: '위장 악귀! (붉은 뿔·요기 발각)',
  },
  {
    id: 'sp_fake_monk', minDay: 4, kind: 'forged', archetype: 'monk', robeCol: '#575049', accentCol: '#9A6B2F',
    name: '무량?', age: 58, deathDate: SURFACE_TODAY, cause: '사찰 계단 발 헛디딤',
    speech: '나무아미타불… 보시는 많을수록 극락이 가깝습니다.',
    interrogate: {
      question: '기도원 장부가 텅 비어 있던데 시주금은 어디 갔소?',
      reply: '허허, 중생의 업을 대신 짊어지느라… 제 주머니가 잠깐 무거워졌습니다.',
    },
    hiddenCrime: '가짜 기도원 시주금 횡령', remainYears: 0, sealForged: true, heartBeat: false, trueDate: '2026.12.15 (위조)',
    bribe: { amount: 135, pitch: '특별 기도비 135냥을 시주하겠소.', risk: 0.36 },
    mistakeNote: '가짜 승려의 위조 통행증에 속아 극락이 시끄러워졌습니다.',
    revealTag: '관인 위조! (시주금 횡령)',
  },
  {
    id: 'sp_sleep_cat_butler', minDay: 4, kind: 'living', archetype: 'student', robeCol: '#3f3d3a', accentCol: '#9A6B2F',
    name: '한소희', age: 25, deathDate: SURFACE_TODAY, cause: '수면 중 무호흡 발작',
    speech: '우리 뚱냥이가 너무 무거워서 잠깐 꿈꾼 거죠…?',
    interrogate: {
      question: '숨이 막히기 직전에 무슨 소리가 들렸소?',
      reply: '고양이가 제 명치 위에서 골골거렸어요! 지금도 심장이 쿵쾅대요!',
    },
    hiddenCrime: '', remainYears: 61, sealForged: false, heartBeat: true, trueDate: '생존 중',
    mistakeNote: '고양이에게 눌려 기절한 한소희 씨를 잘못 심판했습니다.',
    revealTag: '심장 박동 감지! (수명 61년 남음)',
  },
  {
    id: 'sp_night_nurse', minDay: 4, kind: 'normal', archetype: 'grandma', robeCol: '#21544e', accentCol: '#EFE5CE',
    name: '서지혜', age: 79, deathDate: SURFACE_TODAY, cause: '평생 간호 봉사 후 별세',
    speech: '혹시 아직 아픈 망자가 있으면 제가 돌봐드려도 될까요?',
    interrogate: {
      question: '퇴직하고 나서도 병동을 떠나지 않으셨군요.',
      reply: '밤에 혼자 깨는 환자들 손 잡아 주는 게 버릇이 돼서요. 이제야 푹 쉬네요.',
    },
    hiddenCrime: '', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    mistakeNote: '천사 같던 간호사 서지혜 님을 잘못 심판했습니다.',
    revealTag: '청정 영혼 · 이상 없음',
  },
  {
    id: 'sp_noise_neighbor', minDay: 5, kind: 'demon', archetype: 'scholar', robeCol: '#45354f', accentCol: '#B8322A',
    name: '신망치', age: 41, deathDate: SURFACE_TODAY, cause: '계단 발 헛디딤',
    speech: '내 집에서 내가 밤에 줄넘기하는 게 뭐 어때서요?',
    interrogate: {
      question: '새벽 3시마다 천장을 두드린 이유가 뭐요?',
      reply: '아랫집 잠 못 자는 얼굴이 볼 만했거든요. 크크, 여기 천장은 얇나요?',
    },
    hiddenCrime: '3년간 층간소음 고의 보복 악귀', remainYears: 0, sealForged: false, heartBeat: false, trueDate: SURFACE_TODAY,
    bribe: { amount: 115, pitch: '슬리퍼랑 115냥 드릴 테니 통과시켜 줘요.', risk: 0.35 },
    mistakeNote: '층간소음 악귀 신망치가 지옥 대신 옆집으로 환생했습니다.',
    revealTag: '위장 악귀! (고의 소음 저주)',
  },
  {
    id: 'sp_voice_phisher', minDay: 5, kind: 'forged', archetype: 'merchant', robeCol: '#2e3438', accentCol: '#B8322A',
    name: '황검사', age: 36, deathDate: SURFACE_TODAY, cause: '야간 귀갓길 교통사고',
    speech: '서울중앙지검 황검사입니다. 통장 번호 확인차 왔습니다.',
    interrogate: {
      question: '검사 신분증 대신 저승 통행증에 먹칠을 해 두셨더군요.',
      reply: '어르신들 목소리만 들으면 다 넘어오던데… 아차, 거울은 제발 치워!',
    },
    hiddenCrime: '어르신 상대 보이스피싱 주범', remainYears: 0, sealForged: true, heartBeat: false, trueDate: '2026.12.18 (위조)',
    bribe: { amount: 180, pitch: '대포통장에서 180냥 바로 쏴드립니다!', risk: 0.42 },
    mistakeNote: '보이스피싱 주범 황검사를 놓쳐 저승 은행이 털렸습니다.',
    revealTag: '관인 위조! (사칭·피싱 주범)',
  },
  {
    id: 'sp_chicken_nap', minDay: 5, kind: 'living', archetype: 'merchant', robeCol: '#3f4a32', accentCol: '#9A6B2F',
    name: '권치킨', age: 43, deathDate: SURFACE_TODAY, cause: '주방 과로로 급성 쇼크',
    speech: '어… 튀김기 타이머 꺼졌나? 아직 3분 남았는데!',
    interrogate: {
      question: '지금 가슴이 뛰는지 본인도 느껴지십니까?',
      reply: '네! 배달 주문 알림음이랑 심장이 같이 쿵쾅거려요! 치킨 다 타요!',
    },
    hiddenCrime: '', remainYears: 37, sealForged: false, heartBeat: true, trueDate: '생존 중',
    mistakeNote: '과로로 쓰러진 치킨집 사장 권치킨 씨를 못 돌려보냈습니다.',
    revealTag: '심장 박동 감지! (수명 37년 남음)',
  },
  {
    id: 'sp_double_seal', minDay: 6, kind: 'forged', archetype: 'scholar', robeCol: '#2f334a', accentCol: '#9A6B2F',
    name: '양필서', age: 23, deathDate: SURFACE_TODAY, cause: '서재 작업 중 급성 호흡곤란',
    visualAnomaly: { type: 'age_face_mismatch', hint: '서류 23세 ↔ 백발 섞인 노선비 얼굴' },
    speech: '보시다시피 도장 선명하고 날짜도 완벽합니다! 의심 마세요.',
    interrogate: {
      question: '통행증엔 스물셋이라는데 수염엔 흰머리가 가득하구려.',
      reply: '붓글씨를 하도 파서 그렇소! 에이, 200냥이면 안 보였던 거로 칩시다.',
    },
    hiddenCrime: '저승 통행증 200장 위조 유통', remainYears: 0, sealForged: true, heartBeat: false, trueDate: '2026.12.11 (변조)',
    bribe: { amount: 200, pitch: '특A급 위조 패스+200냥, 평생 동업하시죠.', risk: 0.44 },
    mistakeNote: '위조범 양필서가 환생 창구에서 또 가짜 도장을 찍었습니다.',
    revealTag: '관인 위조! (통행증 200장 유통)',
  },
  {
    id: 'sp_sauna_uncle', minDay: 6, kind: 'living', archetype: 'fisher', robeCol: '#694426', accentCol: '#2A6F68',
    name: '배만식', age: 66, deathDate: SURFACE_TODAY, cause: '찜질방 탈수 쇼크',
    speech: '어이구… 여긴 에어컨이 너무 세네. 식혜 한 잔 없소?',
    interrogate: {
      question: '어디 계시다가 여기까지 내려오셨소?',
      reply: '황토방에서 땀 빼다 잠깐 깜빡했는데, 아들놈이 아직 날 깨울 거유!',
    },
    hiddenCrime: '', remainYears: 22, sealForged: false, heartBeat: true, trueDate: '생존 중',
    mistakeNote: '불가마에서 꿀잠 자던 배만식 어르신을 영영 재워버렸습니다.',
    revealTag: '심장 박동 감지! (수명 22년 남음)',
  },
  {
    id: 'sp_blood_tyrant', minDay: 10, kind: 'demon', archetype: 'officer', robeCol: '#591e1a', accentCol: '#B8322A',
    name: '흑천마', age: 500, deathDate: SURFACE_TODAY, cause: '야간 산행 중 실족',
    isBoss: true, doubleForged: true, drainMult: 1.55,
    speech: '어리석은 신입 차사여… 나는 그저 평범한 등산객이다.',
    interrogate: {
      question: '평범한 등산객이 제 이름을 어떻게 압니까?',
      reply: '크크크… 내일 새벽 네가 이승으로 갈지, 내 수하가 될지 곧 판가름 나겠지.',
    },
    interrogate2: {
      question: '잠깐, 내 인사기록 사망란이 비어 있던 게 네 짓이냐?',
      reply: '하하! 명부를 찢어 널 여기로 끌어내린 게 바로 나다. 이제 네 귀환 영수증은 내 손에 있다!',
    },
    hiddenCrime: '삼도천 수문 파괴 기도 마왕', remainYears: 0, sealForged: true, heartBeat: false, trueDate: '2026.12.01 (말소)',
    bribe: { amount: 260, pitch: '삼도천 절반과 황금 260냥을 넘기마.', risk: 0.48 },
    mistakeNote: '마왕 흑천마가 환생 창구를 뚫어 지옥 비상사태가 선포됐습니다.',
    revealTag: '위장 악귀! (관인 위조+마왕 본체)',
  },
];

// Procedural filler pools
const SURNAMES = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황'];
const SENIOR_ARCHETYPES = new Set(['grandma', 'scholar', 'fisher']);
const YOUNG_ARCHETYPES = new Set(['youth', 'student', 'gisaeng', 'noble']);

function pickGivenName(rng, archetype) {
  const bucket = ARCHETYPE_PROFILE[archetype]?.bucket || 'M_mid';
  return pick(rng, GIVEN_NAMES_BY_BUCKET[bucket] || GIVEN_NAMES_BY_BUCKET.M_mid);
}

const PHOTO_SWAP_NEIGHBORS = {
  merchant: ['officer', 'chef'],
  officer: ['merchant', 'scholar'],
  scholar: ['fisher', 'monk'],
  fisher: ['scholar', 'chef'],
  chef: ['merchant', 'fisher'],
  monk: ['scholar', 'officer'],
  youth: ['chef', 'merchant'],
  noble: ['gisaeng', 'shaman'],
  gisaeng: ['noble', 'student'],
  student: ['gisaeng', 'noble'],
  shaman: ['grandma', 'noble'],
  grandma: ['shaman', 'noble'],
};

function buildVisualAnomalyFor(rng, archetype, defaultCause, fallbackAge) {
  const [minA, maxA] = ARCHETYPE_AGE_RANGE[archetype] || [25, 65];
  const age = Number.isFinite(fallbackAge) ? fallbackAge : (minA + Math.floor(rng() * (maxA - minA + 1)));
  const roll = rng();
  if (roll < 0.28) {
    const pool = PHOTO_SWAP_NEIGHBORS[archetype] || ['merchant'];
    const photoArchetype = pick(rng, pool);
    return {
      age,
      cause: defaultCause,
      visualAnomaly: {
        type: 'photo_swap',
        photoArchetype,
        hint: '통행증 증명사진과 창구 얼굴이 다름',
      },
    };
  }
  if (roll < 0.56) {
    const mark = pick(rng, ['glasses', 'scar_left', 'mole_right']);
    return {
      age,
      cause: defaultCause,
      visualAnomaly: {
        type: 'mark_mismatch',
        mark,
        hint: mark === 'glasses'
          ? '증명사진엔 안경이 있는데 창구 얼굴엔 없음'
          : (mark === 'scar_left' ? '증명사진엔 왼쪽 흉터가 있음' : '증명사진엔 짙은 점이 있음'),
      },
    };
  }
  if (roll < 0.80) {
    return {
      age,
      cause: defaultCause,
      visualAnomaly: {
        type: 'mirror_flip',
        gazeDir: rng() < 0.5 ? -1 : 1,
        mark: 'temple_scar',
        hint: '증명사진 좌우 반전 및 시선 어긋남',
      },
    };
  }
  return {
    age,
    cause: defaultCause,
    visualAnomaly: {
      type: 'shadow_glitch',
      shape: rng() < 0.5 ? 'horns' : 'twin_head',
      hint: '창구 뒤 그림자 기형·추궁 시 눈동자 변형',
    },
  };
}
const NORMAL_CAUSES = ['가족 곁에서 평온한 노환', '오래된 지병으로 영면', '봉사 후 퇴근길 사고', '수명 만료 정상 인도'];
const NORMAL_SPEECH = ['평생 남에게 피해 안 주고 살았습니다.', '집에 두고 온 화분이 걱정되네요.', '다음 생엔 귤나무 많은 제주에 가고 싶어요.', '덕분에 마음 편히 갑니다.'];
const DEMON_CAUSES = ['귀갓길 심장마비', '야산 산책 중 실족', '갑작스러운 뇌출혈', '계단 발 헛디딤'];
const DEMON_CRIMES = ['허위 계약금 편취 악귀', '사람 간 노리던 요괴', '상습 뒷담화·저주 유포범', '약한 자 괴롭힌 원귀', '가짜 영약 판매 사기귀'];
const DEMON_SPEECH = ['저만큼 착하게 산 사람 있으면 나와 보라 하쇼!', '무슨 오해십니까? 빨리 통과시켜 주시죠.', '후… 오늘따라 여기 거울이 좀 눈부시네.', '저 그냥 평범한 동네 사람입니다.'];
const FORGED_CAUSES = ['지병 악화로 영면', '가정 내 낙상 사고', '야간 귀갓길 교통사고', '고령으로 인한 자연사'];
const FORGED_CRIMES = ['관인 잉크 덧칠 위조', '타인의 통행증 도용', '중죄 기록 먹물로 삭제', '밀입국 공문서 복제'];
const FORGED_SPEECH = ['도장이 번진 건 비가 와서 그렇습니다!', '빨리 찍어 주세요, 뒤에 줄 길잖아요.', '서류 완벽한데 뭘 그렇게 꼼꼼히 봅니까?', '이승 동사무소에서 문제없댔어요!'];
const LIVING_CAUSES = ['자택 급성 호흡 정지', '수면 중 무호흡 발작', '찜질방 탈수 쇼크', '병원 시술 중 심정지 추정'];
const LIVING_SPEECH = ['어? 저 방금 알람 끄고 눈 감은 건데요?', '아이고 가슴이 아직 쿵쾅거리는데…', '저 내일 회사 출근해야 돼요!', '꿈속 맞죠? 꼬집어 주시면 안 돼요?'];
const INNOCENT_NORMAL_BRIBE_PITCHES = [
  (amt) => `좋은 집 환생 부탁드립니다 (${amt}냥).`,
  (amt) => `환생 순번 좀 당겨 주십시오 (${amt}냥).`,
  (amt) => `건강한 몸으로 가고 싶소 (${amt}냥).`,
  (amt) => `수고비로 차 한 잔 하십시오 (${amt}냥).`,
];
const INNOCENT_LIVING_BRIBE_PITCHES = [
  (amt) => `급행으로 깨워 주세요! (${amt}냥)`,
  (amt) => `병원서 빨리 깨야 해요! (${amt}냥)`,
  (amt) => `내일 면접이 있어요! (${amt}냥)`,
  (amt) => `가스불 켜고 나왔어요! (${amt}냥)`,
];

// Interrogation reply pools (consistent tone per kind, zero contradictions)
const NORMAL_INTERROGATE = [
  { question: '마지막 순간에 후회하는 일이 있습니까?', reply: '별거 없습니다. 식구들한테 고맙단 말을 한 번 더 못 한 정도요.' },
  { question: '통행증 내용과 다른 점은 없소?', reply: '이름도 나이도 다 제 것이 맞습니다. 천천히 확인해 주세요.' },
  { question: '남들에게 원한을 산 기억은 없소?', reply: '글쎄요, 작은 다툼이야 있었겠지만 등 돌리고 산 적은 없습니다.' },
];
const LIVING_INTERROGATE = [
  { question: '가슴이 뛰는 느낌이 들지 않소?', reply: '말씀하시니 심장이 귓가까지 울려요! 아직 안 끝난 거 맞죠?' },
  { question: '쓰러지기 직전 어디에 있었소?', reply: '이불 덮고 알람 맞추고 있었어요! 내일 아침 회의 있는데!' },
  { question: '숨이 차거나 어지럽습니까?', reply: '온몸이 저릿하고 손끝이 따뜻해요. 여기 잘못 온 거 맞죠?' },
];
const DEMON_INTERROGATE = [
  { question: '사인에 적힌 그날, 혼자였소?', reply: '그걸 왜 캐물어? 그냥… 눈 마주치는 놈이 하나 있긴 했지. 크크.' },
  { question: '착하게 살았다고 했는데 증거가 있소?', reply: '남들 다 속고 사는 세상인데 좀 챙긴 게 대수냐? 빨리 찍어라.' },
  { question: '업경대를 자꾸 피하는 이유가 뭐요?', reply: '빛이 따가워서 그렇지! 쓸데없이 얼굴 비추다 후회하지 마라.' },
];
const FORGED_INTERROGATE = [
  { question: '통행증 잉크가 묘하게 덧칠돼 있소.', reply: '에이, 비 맞아서 번진 거라니까요! 도장 안쪽까지 파 볼 필요 없소!' },
  { question: '이 통행증은 어디서 발급받았소?', reply: '당연히 저승… 아니 동사무소에서 받았죠! 어서 넘기세요!' },
  { question: '사망 날짜가 이상하지 않습니까?', reply: '오늘이 맞습니다! 아니… 아, 서기 실수라니까요!' },
];
const MISMATCH_INTERROGATE = [
  { question: '통행증 사진과 겉모습이 영 다른데, 해명해 보시오.', reply: '어… 요즘 화장을 좀 진하게 해서요! 딴사람처럼 보이는 건 조명 탓입니다!' },
  { question: '적힌 사인과 사진 상태가 전혀 맞지 않소.', reply: '서류가 원래 좀 엉성하잖아요. 눈감고 찍으면 둘 다 편하죠.' },
];
const VISUAL_ANOMALY_INTERROGATE = {
  photo_swap: [
    { question: '통행증 증명사진이 창구 앞 얼굴과 딴판이오.', reply: '사진관에서 보정을 과하게 넣었나 보죠! 빨리 찍고 넘기시오.' },
  ],
  mark_mismatch: [
    { question: '증명사진 속 안경과 흉터가 왜 안 보이오?', reply: '저승 오는 길에 안경이 부러지고 흉터도… 아무튼 아물었소!' },
  ],
  mirror_flip: [
    { question: '사진과 흉터 방향이 반대고, 왜 자꾸 눈을 피하시오?', reply: '사진기가 좌우를 뒤집어 찍었겠지! 내 눈깔까지 감시할 셈이오?' },
  ],
  shadow_glitch: [
    { question: '뒤쪽 창호지 그림자 모양이 사람 것이 아닌데?', reply: '등불 각도가 삐딱해서 그런 거요… 쓸데없는 데 눈길 두지 마라.' },
  ],
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function getExpectedVerdict(kind) {
  if (kind === 'normal') return 'reincarnate';
  if (kind === 'living') return 'return_living';
  return 'hell';
}

function fallbackInterrogate(kind, visualAnomaly, seqId) {
  if (visualAnomaly && VISUAL_ANOMALY_INTERROGATE[visualAnomaly.type]) {
    const vp = VISUAL_ANOMALY_INTERROGATE[visualAnomaly.type];
    return vp[hashString(seqId) % vp.length];
  }
  const pool = visualAnomaly
    ? MISMATCH_INTERROGATE
    : (kind === 'normal' ? NORMAL_INTERROGATE
      : (kind === 'living' ? LIVING_INTERROGATE
        : (kind === 'demon' ? DEMON_INTERROGATE : FORGED_INTERROGATE)));
  return pool[hashString(seqId) % pool.length];
}

export function buildChainSoul(chainKey, storyFlags = {}, day = 3) {
  if (chainKey === 'chain1_secretary') {
    const bossName = storyFlags?.bribeRefusedName || '그 어르신';
    return normalizeSoul({
      id: 'chain_vengeful_secretary',
      chainId: 'chain1_secretary',
      isSpecial: false,
      kind: 'forged',
      archetype: 'officer',
      robeCol: '#3d3935',
      accentCol: '#B8322A',
      name: '권비서',
      age: 42,
      deathDate: SURFACE_TODAY,
      cause: '본부 직속 특송 민원 처리 중 순직',
      speech: `어제 ${bossName} 청탁을 매몰차게 거절하셨더군요? 제 서류는 토 달지 마시죠.`,
      interrogate: {
        question: '어제 그분 보복으로 밀고 들어온 위조 통행증 아니오?',
        reply: '하! 시골 창구 직원이 겁이 없구려. 내일 당장 인사과에 이름 올릴 줄 아시오!',
      },
      visualAnomaly: {
        type: 'mark_mismatch',
        mark: 'glasses',
        hint: '증명사진엔 안경이 있는데 창구 얼굴엔 없음',
      },
      hiddenCrime: '보복성 특송 위조 통행증',
      remainYears: 0,
      sealForged: true,
      heartBeat: false,
      trueDate: '2026.12.11 (위조)',
      bribe: null,
      revealTag: '관인 위조! (보복성 특송 비서)',
      mistakeNote: `권력자 비서 권비서의 보복성 위조 서류에 속아 징계 기록이 남았습니다.`,
    }, `d${day}_chain1`, day);
  }
  if (chainKey === 'chain2_family') {
    const saved = storyFlags?.day2LivingOutcome === 'saved';
    const targetName = storyFlags?.day2LivingName || '가족';
    const surname = targetName.slice(0, 1) || '김';
    return normalizeSoul({
      id: saved ? 'chain_day2_family_saved' : 'chain_day2_family_failed',
      chainId: 'chain2_family',
      isSpecial: false,
      kind: 'normal',
      archetype: 'grandma',
      robeCol: '#4d4a46',
      accentCol: saved ? '#2A6F68' : '#6E5A44',
      name: `${surname}옥분`,
      age: 74,
      deathDate: SURFACE_TODAY,
      cause: '가족 곁에서 평온한 노환',
      speech: saved
        ? `선생님, 지난번 우리 ${targetName} 숨 붙은 걸 알아봐 주셔서 정말 고마워요.`
        : `그날 ${targetName} 심장을 한 번만 더 들어 주셨으면… 원망 안 하려 해도 서럽네요.`,
      interrogate: saved
        ? {
          question: '혹시 서류에 걸리는 구석이 있으십니까?',
          reply: '아뇨, 아이가 깨어난 얼굴 보고 눈 감아서 여한이 없어요. 노잣돈도 조금 남겼소.',
        }
        : {
          question: '서류는 청정합니다만… 마음이 무거우신 듯합니다.',
          reply: '제 잘못은 없지요. 그저 억울한 사람 두 번 놓치지 마세요, 나리.',
        },
      visualAnomaly: null,
      hiddenCrime: '',
      remainYears: 0,
      sealForged: false,
      heartBeat: false,
      trueDate: SURFACE_TODAY,
      bribe: null,
      revealTag: '청정 영혼 · 이상 없음',
      mistakeNote: `유가족 ${surname}옥분(74)에게까지 잘못 도장을 찍었습니다.`,
    }, `d${day}_chain2`, day);
  }
  return null;
}

const NORMAL_PHONE_LINES = [
  (n, r) => ({ callee: `${r} 가족`, line: `${n} 씨 맞습니다. 오늘 ${r}에서 평온히 떠나셨고 명부 내용과 같습니다.` }),
  (n, r) => ({ callee: `${r} 주민센터`, line: `오늘 자로 ${n} 씨 사망 신고가 정식 접수됐습니다. 특이사항 없습니다.` }),
];
const WRONGED_SPEECH = [
  '저기요… 저 진짜 억울하게 왔어요. 서류부터 좀 봐 주시면 안 될까요?',
  '남한테 못된 짓 한 적 없는데, 왜 자꾸 쳐다보시는 거예요…',
  '억울해서 눈도 못 감고 내려왔습니다. 이승에 제 억울함 물어봐 주세요.',
];
const WRONGED_INTERROGATE = [
  { question: '업경대에 기괴한 모습이 비치는데, 원한 말고 지은 죄는 없소?', reply: '누명 쓴 채 억울하게 갔을 뿐입니다. 경찰서나 가족에게 확인해 주십시오.' },
  { question: '본모습이 악귀와 닮았는데, 어째서 환생을 주장하오?', reply: '평생 성실히 살다 억울한 사고로 숨졌습니다. 당일 명부에 제 코드도 그대로 있어요.' },
];
const WRONGED_PHONE_LINES = [
  (n, r) => ({ callee: `${r} 경찰서 당직실`, line: `${n} 씨는 오늘 억울한 사고의 무죄 피해자로 확인됐습니다. 죄질은 전혀 없습니다.` }),
  (n, r) => ({ callee: `${r} 병원 원무과`, line: `${n} 씨는 타인의 실수로 숨진 선량한 분입니다. 오늘 사망 확정 처리됐습니다.` }),
];
const POSSESSED_SPEECH = [
  '어휴, 잠깐 기절한 건데 여기까지 왔네요! 빨리 돌려보내 주세요.',
  '집에 끓이던 찌개 올려두고 왔어요! 숨 붙어 있으니까 얼른 보내 줘요.',
  '병원 착오로 온 겁니다. 전화 확인할 시간 없으니 송환 도장만 찍어 주쇼!',
];
const POSSESSED_INTERROGATE = [
  { question: '맥박은 일정한데, 어째서 당일 명부엔 사망 확정이라 적혀 있소?', reply: '그, 그건 오진이지! 영안실에 전화해 봤자 괜히 시끄럽기만 할 거요!' },
  { question: '방금 사망 선고가 났다는 기록과 이 심박은 말이 안 되오.', reply: '크윽… 죽은 껍데기에 조금 들어와 숨 쉰 게 대수냐? 빨리 보내라!' },
];
const POSSESSED_PHONE_LINES = [
  (n, r) => ({ callee: `${r} 병원 영안실`, line: `${n} 씨는 방금 사망 선고했는데… 시체가 침대에서 감쪽같이 사라졌어요!` }),
  (n, r) => ({ callee: `${r} 장례식장`, line: `${n} 씨 운구 확인 중인데 관이 텅 비어 있습니다! 본인은 이미 숨졌어요.` }),
];
const LIVING_PHONE_LINES = [
  (n, r) => ({ callee: `${r} 응급실`, line: `${n} 씨 지금 여기 누워서 숨 쉬고 있어요! 맥박도 일정하고 깨어날 기미가 보입니다.` }),
  (n, r) => ({ callee: `${r} 자택 가족`, line: `네? ${n} 씨 방금 쓰러지셨는데 아직 숨 붙어 있어서 구급차 타고 가는 중이에요!` }),
];
const FORGED_PHONE_LINES = [
  (n, r) => ({ callee: `${r} 주민센터`, line: `${n} 씨 주소지나 관인 코드가 장부와 다릅니다. 위조 서류일 가능성이 큽니다.` }),
  (n, r) => ({ callee: `${r} 지인`, line: `그 나이에 ${r}에 사는 ${n} 씨는 모릅니다. 통행증 정보를 도용한 것 같네요.` }),
];
const DEMON_PHONE_LINES = [
  (n, r, crime) => ({ callee: `${r} 파출소`, line: `${n} 씨는 '${crime || '중죄 사칭'}' 혐의로 수배 중이던 인물입니다.` }),
  (n, r, crime) => ({ callee: `${r} 피해자 가족`, line: `${n} 씨 때문에 동네가 발칵 뒤집혔어요! (${crime || '사기·협박'})` }),
];

function buildPhoneTestimony(raw, region, isWronged, isPossessed, seqId, isWanted = false) {
  if (raw.phone && raw.phone.callee && raw.phone.line) {
    return { callee: raw.phone.callee, line: raw.phone.line };
  }
  const idx = hashString(`${seqId}_ph_${raw.id || ''}`);
  const name = raw.name || '망자';
  if (isWanted) {
    return {
      callee: '삼도천 치안국',
      line: `방금 ${region} 쪽에서 수배 전단 인상착의와 똑같은 탈옥수(${raw.hiddenCrime || 'A급 위조범'})가 목격됐습니다!`,
    };
  }
  if (isWronged) return WRONGED_PHONE_LINES[idx % WRONGED_PHONE_LINES.length](name, region);
  if (isPossessed) return POSSESSED_PHONE_LINES[idx % POSSESSED_PHONE_LINES.length](name, region);
  if (raw.kind === 'living') return LIVING_PHONE_LINES[idx % LIVING_PHONE_LINES.length](name, region);
  if (raw.kind === 'normal') return NORMAL_PHONE_LINES[idx % NORMAL_PHONE_LINES.length](name, region);
  if (raw.kind === 'forged') return FORGED_PHONE_LINES[idx % FORGED_PHONE_LINES.length](name, region);
  return DEMON_PHONE_LINES[idx % DEMON_PHONE_LINES.length](name, region, raw.hiddenCrime);
}

function normalizeSoul(raw, seqId, day) {
  const isWanted = !!(raw.wantedCulprit && raw.kind === 'demon');
  const isPossessed = !isWanted && !!(raw.possessedLiving && raw.kind === 'demon');
  const isWronged = !!(raw.wrongedSpirit && raw.kind === 'normal');
  const isFakePulse = !isWanted && !isPossessed && !!(raw.fakePulse && raw.kind === 'demon');
  const isLurker = !isWanted && !isPossessed && !!(raw.lurkerDemon && raw.kind === 'demon' && !isFakePulse);
  const isResidualEcho = !isWronged && !!(raw.residualEcho && raw.kind === 'normal');
  const expectedVerdict = getExpectedVerdict(raw.kind);
  const redOutfit = raw.robeCol === '#74221d' || raw.robeCol === '#7b222a' || raw.robeCol === '#591e1a' || raw.robeCol === '#6d3121';
  const hCode = hashString(`${raw.id}_${seqId}_${day}`);
  const exprIdx = hCode % SURFACE_EXPRESSIONS.length;
  const expression = SURFACE_EXPRESSIONS[exprIdx];
  const inter = raw.interrogate || fallbackInterrogate(raw.kind, raw.visualAnomaly, seqId);
  const maxInterrogations = raw.interrogate3 ? 3 : (raw.interrogate2 ? 2 : 1);
  const ecgMode = isWanted
    ? 'flat'
    : (isPossessed
      ? 'living'
      : (isFakePulse
        ? 'fake'
        : (raw.kind === 'living' ? 'living' : (isResidualEcho ? 'residual' : 'flat'))));
  const bpm = ecgMode === 'flat'
    ? 0
    : (ecgMode === 'residual'
      ? 18 + (hashString(seqId) % 9)
      : (isPossessed
        ? 66 + (hashString(seqId) % 19)
        : (ecgMode === 'living' ? 64 + (hashString(seqId) % 23) : 142 + (hashString(seqId) % 27))));
  const region = raw.region || REGIONS[hCode % REGIONS.length];
  const sealCode = raw.sealCode || makeSealCode(`${raw.id}_${seqId}_${day}_sc`);
  const phone = buildPhoneTestimony(raw, region, isWronged, isPossessed, seqId, isWanted);
  const sealForged = (isPossessed || isWanted) ? false : !!raw.sealForged;
  const visualAnomaly = (isPossessed || isWanted) ? null : (raw.visualAnomaly ? { ...raw.visualAnomaly } : null);
  return {
    uid: seqId,
    id: raw.id,
    chainId: raw.chainId || null,
    isSpecial: !!raw.isSpecial,
    isTutorial: !!raw.isTutorial,
    isBoss: !!raw.isBoss,
    isDilemma: !!raw.isDilemma,
    dilemmaId: raw.dilemmaId || null,
    lurkerDemon: isLurker,
    fakePulse: isFakePulse,
    residualEcho: isResidualEcho,
    wrongedSpirit: isWronged,
    possessedLiving: isPossessed,
    wantedCulprit: isWanted,
    doubleForged: !isPossessed && !isWanted && !!(raw.doubleForged || (raw.kind === 'demon' && sealForged)),
    rushTimerSec: Number(raw.rushTimerSec || 0),
    drainMult: Number(raw.drainMult || (raw.isBoss ? 1.55 : 1.0)),
    day,
    kind: raw.kind, // 'normal' | 'demon' | 'forged' | 'living'
    interrogated: false,
    interrogateCount: 0,
    maxInterrogations,
    targetedInterrogateHit: false,
    lastInterrogateReply: '',
    interrogate: { question: inter.question, reply: inter.reply },
    interrogate2: raw.interrogate2 ? { question: raw.interrogate2.question, reply: raw.interrogate2.reply } : null,
    interrogate3: raw.interrogate3 ? { question: raw.interrogate3.question, reply: raw.interrogate3.reply } : null,
    phone,
    phoneCalled: false,
    ledgerChecked: false,
    wantedChecked: false,
    ledgerMatch: null,
    visualAnomaly,
    surface: {
      archetype: raw.archetype,
      expression,
      robeCol: raw.robeCol,
      accentCol: raw.accentCol,
      redOutfit,
      name: raw.name,
      age: raw.age,
      region,
      sealCode,
      deathDate: SURFACE_TODAY,
      cause: raw.cause,
      speech: raw.speech,
      sealLooksOk: true,
      visualAnomaly: visualAnomaly ? { ...visualAnomaly } : null,
    },
    truth: {
      expectedVerdict,
      hiddenCrime: raw.hiddenCrime || '',
      remainYears: raw.remainYears || 0,
      sealForged,
      heartBeat: (isFakePulse || isPossessed) ? false : !!raw.heartBeat,
      ecgMode,
      bpm,
      trueDate: raw.trueDate || SURFACE_TODAY,
      revealTag: raw.revealTag,
      mistakeNote: raw.mistakeNote,
      visualAnomaly: visualAnomaly ? { ...visualAnomaly } : null,
    },
    bribe: raw.bribe ? { ...raw.bribe, innocent: !!raw.bribe.innocent, decided: null } : null,
    scan: {
      face: false,
      chest: false,
      seal: false,
      everScanned: false,
      anomalyFound: false,
      faceHoldSec: 0,
      lurkerRevealed: false,
    },
  };
}

function makeProceduralSoul(rng, kind, day, seqId) {
  const cfg = getDayConfig(day);
  const archetype = pick(rng, ARCHETYPES);
  const name = pick(rng, SURNAMES) + pickGivenName(rng, archetype);
  const [minA, maxA] = ARCHETYPE_AGE_RANGE[archetype] || [25, 65];
  let age = minA + Math.floor(rng() * (maxA - minA + 1));

  const redBias = day === 3 && kind === 'demon' && rng() < 0.7;
  const robePool = redBias
    ? ['#74221d', '#7b222a', '#6d3121']
    : ['#2B3B45', '#3d3935', '#21544e', '#4d4a46', '#74221d', '#45354f', '#575049'];
  const robeCol = pick(rng, robePool);
  const accentCol = pick(rng, ['#9A6B2F', '#EFE5CE', '#2A6F68', '#6E5A44']);

  let cause;
  let speech;
  let hiddenCrime = '';
  let remainYears = 0;
  let sealForged = false;
  let heartBeat = false;
  let trueDate = SURFACE_TODAY;
  let revealTag;
  let mistakeNote;
  let bribe = null;
  let visualAnomaly = null;
  let residualEcho = false;
  let interrogate;

  if (kind === 'normal') {
    cause = pick(rng, NORMAL_CAUSES);
    if (cause.includes('노환') && age < 68) {
      cause = '오래된 지병으로 영면';
    }
    speech = pick(rng, NORMAL_SPEECH);
    interrogate = pick(rng, NORMAL_INTERROGATE);
    revealTag = '청정 영혼 · 이상 없음';
    mistakeNote = `선량한 망자 ${name}(${age})에게 잘못 도장을 찍었습니다.`;
    if (day >= 2 && rng() < 0.34) {
      residualEcho = true;
    }
    if (day >= 2 && rng() < 0.28) {
      const amt = 45 + Math.floor(rng() * 31);
      bribe = {
        amount: amt,
        pitch: pick(rng, INNOCENT_NORMAL_BRIBE_PITCHES)(amt),
        risk: +(0.18 + rng() * 0.06).toFixed(2),
        innocent: true,
      };
    }
  } else if (kind === 'demon') {
    cause = pick(rng, DEMON_CAUSES);
    speech = pick(rng, DEMON_SPEECH);
    hiddenCrime = pick(rng, DEMON_CRIMES);
    if (day >= 2 && rng() < 0.45) {
      const anom = buildVisualAnomalyFor(rng, archetype, cause, age);
      age = anom.age;
      cause = anom.cause;
      visualAnomaly = anom.visualAnomaly;
    }
    interrogate = visualAnomaly
      ? pick(rng, VISUAL_ANOMALY_INTERROGATE[visualAnomaly.type] || MISMATCH_INTERROGATE)
      : pick(rng, DEMON_INTERROGATE);
    revealTag = `위장 악귀! (${hiddenCrime})`;
    mistakeNote = `${hiddenCrime} ${name}${pickJosa(name, '을', '를')} 환생시켜 저승이 발칵 뒤집혔습니다.`;
    if (rng() < cfg.bribeRate) {
      const amt = 80 + day * 15 + Math.floor(rng() * 40);
      bribe = { amount: amt, pitch: `조용히 환생시켜 주시면 ${amt}냥 드리죠.`, risk: +(0.26 + rng() * 0.14).toFixed(2) };
    }
  } else if (kind === 'forged') {
    cause = pick(rng, FORGED_CAUSES);
    speech = pick(rng, FORGED_SPEECH);
    hiddenCrime = pick(rng, FORGED_CRIMES);
    sealForged = true;
    trueDate = `2026.12.${10 + Math.floor(rng() * 11)} (위조)`;
    if (day >= 2 && rng() < 0.45) {
      const anom = buildVisualAnomalyFor(rng, archetype, cause, age);
      age = anom.age;
      cause = anom.cause;
      visualAnomaly = anom.visualAnomaly;
    }
    interrogate = visualAnomaly
      ? pick(rng, VISUAL_ANOMALY_INTERROGATE[visualAnomaly.type] || MISMATCH_INTERROGATE)
      : pick(rng, FORGED_INTERROGATE);
    revealTag = `관인 위조! (${hiddenCrime})`;
    mistakeNote = `가짜 서류범 ${name}(${hiddenCrime})에게 감쪽같이 속았습니다.`;
    if (rng() < cfg.bribeRate) {
      const amt = 90 + day * 18 + Math.floor(rng() * 45);
      bribe = { amount: amt, pitch: `도장 번진 건 ${amt}냥으로 눈감아 주십쇼.`, risk: +(0.28 + rng() * 0.16).toFixed(2) };
    }
  } else {
    cause = pick(rng, LIVING_CAUSES);
    speech = pick(rng, LIVING_SPEECH);
    interrogate = pick(rng, LIVING_INTERROGATE);
    heartBeat = true;
    trueDate = '생존 중';
    remainYears = 15 + Math.floor(rng() * 50);
    revealTag = `심장 박동 감지! (수명 ${remainYears}년 남음)`;
    mistakeNote = `아직 살아 숨 쉬는 ${name}(${age})${pickJosa(name, '을', '를')} 잘못 보냈습니다.`;
    if (day >= 2 && rng() < 0.28) {
      const amt = 50 + Math.floor(rng() * 31);
      bribe = {
        amount: amt,
        pitch: pick(rng, INNOCENT_LIVING_BRIBE_PITCHES)(amt),
        risk: +(0.18 + rng() * 0.06).toFixed(2),
        innocent: true,
      };
    }
  }

  return normalizeSoul({
    id: `proc_${seqId}`,
    isSpecial: false,
    isTutorial: false,
    kind,
    archetype,
    robeCol,
    accentCol,
    name,
    age,
    deathDate: SURFACE_TODAY,
    cause,
    speech,
    interrogate,
    visualAnomaly,
    residualEcho,
    hiddenCrime,
    remainYears,
    sealForged,
    heartBeat,
    trueDate,
    revealTag,
    mistakeNote,
    bribe,
  }, seqId, day);
}

function pickKind(rng, weights) {
  const r = rng();
  let acc = 0;
  for (const k of ['normal', 'demon', 'forged', 'living']) {
    acc += weights[k] || 0;
    if (r <= acc) return k;
  }
  return 'normal';
}

function avoidAdjacentArchetypes(queue, rng, fixedIndices = new Set()) {
  const hasAdjacent = (arr) => {
    for (let i = 1; i < arr.length; i++) {
      if (arr[i].surface.archetype === arr[i - 1].surface.archetype) return true;
    }
    return false;
  };
  if (!hasAdjacent(queue)) return;

  // 1st pass: frequency-aware greedy rebuild placing non-fixed souls so max-count archetypes are spaced apart
  const rebuild = () => {
    const out = new Array(queue.length).fill(null);
    const remaining = [];
    for (let i = 0; i < queue.length; i++) {
      if (fixedIndices.has(i)) out[i] = queue[i];
      else remaining.push(queue[i]);
    }
    const used = new Array(remaining.length).fill(false);
    for (let i = 0; i < out.length; i++) {
      if (out[i] !== null) continue;
      const prevA = i > 0 && out[i - 1] ? out[i - 1].surface.archetype : null;
      const nextA = i < out.length - 1 && out[i + 1] ? out[i + 1].surface.archetype : null;

      // Count remaining frequencies
      const freq = {};
      for (let k = 0; k < remaining.length; k++) {
        if (!used[k]) {
          const a = remaining[k].surface.archetype;
          freq[a] = (freq[a] || 0) + 1;
        }
      }
      // Prefer highest-frequency compatible archetype (tie-broken by small shuffle via rng)
      let bestK = -1;
      let bestScore = -1;
      for (let k = 0; k < remaining.length; k++) {
        if (used[k]) continue;
        const a = remaining[k].surface.archetype;
        if (a === prevA || a === nextA) continue;
        const score = (freq[a] || 0) + rng() * 0.4;
        if (score > bestScore) {
          bestScore = score;
          bestK = k;
        }
      }
      if (bestK === -1) return null;
      out[i] = remaining[bestK];
      used[bestK] = true;
    }
    return out;
  };

  for (let attempt = 0; attempt < 6; attempt++) {
    const rebuilt = rebuild();
    if (rebuilt && !hasAdjacent(rebuilt)) {
      for (let i = 0; i < queue.length; i++) queue[i] = rebuilt[i];
      return;
    }
  }

  // 2nd pass: if even frequency interleaving cannot separate specials, mutate the most over-represented procedural soul
  for (let step = 0; step < 6 && hasAdjacent(queue); step++) {
    const counts = {};
    for (const s of queue) counts[s.surface.archetype] = (counts[s.surface.archetype] || 0) + 1;
    let worstIdx = -1;
    let worstCnt = 0;
    for (let i = 0; i < queue.length; i++) {
      if (fixedIndices.has(i) || queue[i].isSpecial) continue;
      const c = counts[queue[i].surface.archetype] || 0;
      if (c > worstCnt) {
        worstCnt = c;
        worstIdx = i;
      }
    }
    if (worstIdx < 0) break;
    const s = queue[worstIdx];
    const leastPool = ARCHETYPES.filter((a) => !counts[a]);
    const newArch = pick(rng, leastPool.length ? leastPool : ARCHETYPES.filter((a) => a !== s.surface.archetype));
    const surname = s.surface.name.slice(0, 1);
    s.surface.archetype = newArch;
    s.surface.name = surname + pickGivenName(rng, newArch);
    if (s.visualAnomaly && (s.kind === 'demon' || s.kind === 'forged')) {
      const anom = buildVisualAnomalyFor(rng, newArch, s.surface.cause, s.surface.age);
      s.surface.age = anom.age;
      s.surface.cause = anom.cause;
      s.visualAnomaly = anom.visualAnomaly;
      s.surface.visualAnomaly = { ...anom.visualAnomaly };
      s.truth.visualAnomaly = { ...anom.visualAnomaly };
    } else {
      const [minA, maxA] = ARCHETYPE_AGE_RANGE[newArch] || [25, 65];
      s.surface.age = minA + Math.floor(rng() * (maxA - minA + 1));
      if (s.kind === 'normal' && s.surface.cause.includes('노환') && s.surface.age < 68) {
        s.surface.cause = '오래된 지병으로 영면';
      }
    }
    if (s.wantedCulprit) {
      s.truth.mistakeNote = `명부까지 완벽 위조한 A급 수배범 ${s.surface.name}${pickJosa(s.surface.name, '을', '를')} 전단 대조 없이 통과시켰습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'demon', hiddenCrime: s.truth.hiddenCrime }, s.surface.region, false, false, s.uid, true);
    } else if (s.wrongedSpirit) {
      s.truth.mistakeNote = `억울한 피해자 ${s.surface.name}(${s.surface.age})의 얼굴만 보고 잘못 판정했습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'normal' }, s.surface.region, true, false, s.uid);
    } else if (s.possessedLiving) {
      s.truth.mistakeNote = `정상 심박(${s.truth.bpm} BPM)에 속아 빙의 악귀 ${s.surface.name}${pickJosa(s.surface.name, '을', '를')} 이승으로 보냈습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'demon' }, s.surface.region, false, true, s.uid);
    } else if (s.kind === 'normal') {
      s.truth.mistakeNote = `선량한 망자 ${s.surface.name}(${s.surface.age})에게 잘못 도장을 찍었습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'normal' }, s.surface.region, false, false, s.uid);
    } else if (s.kind === 'living') {
      s.truth.mistakeNote = `아직 살아 숨 쉬는 ${s.surface.name}(${s.surface.age})${pickJosa(s.surface.name, '을', '를')} 잘못 보냈습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'living' }, s.surface.region, false, false, s.uid);
    } else if (s.kind === 'forged') {
      s.truth.mistakeNote = `가짜 서류범 ${s.surface.name}(${s.truth.hiddenCrime})에게 감쪽같이 속았습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'forged', hiddenCrime: s.truth.hiddenCrime }, s.surface.region, false, false, s.uid);
    } else if (s.kind === 'demon') {
      s.truth.mistakeNote = `${s.truth.hiddenCrime} ${s.surface.name}${pickJosa(s.surface.name, '을', '를')} 환생시켜 저승이 발칵 뒤집혔습니다.`;
      s.phone = buildPhoneTestimony({ name: s.surface.name, kind: 'demon', hiddenCrime: s.truth.hiddenCrime }, s.surface.region, false, false, s.uid);
    }
    const rebuilt = rebuild();
    if (rebuilt && !hasAdjacent(rebuilt)) {
      for (let i = 0; i < queue.length; i++) queue[i] = rebuilt[i];
      return;
    }
  }
}

function applyLurkerTrait(soul) {
  soul.kind = 'demon';
  soul.lurkerDemon = true;
  soul.fakePulse = false;
  soul.truth.expectedVerdict = 'hell';
  soul.truth.heartBeat = false;
  if (!String(soul.truth.revealTag || '').includes('잠복')) {
    soul.truth.revealTag = `잠복 악귀! ${soul.truth.revealTag || ''}`.trim();
  }
  soul.scan.faceHoldSec = 0;
  soul.scan.lurkerRevealed = false;
}

function applyFakePulseTrait(soul) {
  soul.kind = 'demon';
  soul.fakePulse = true;
  soul.lurkerDemon = false;
  soul.residualEcho = false;
  soul.truth.expectedVerdict = 'hell';
  soul.truth.heartBeat = false;
  soul.truth.ecgMode = 'fake';
  soul.truth.bpm = 142 + (hashString(soul.uid || soul.id) % 27);
  if (!String(soul.truth.revealTag || '').includes('가짜 심박')) {
    soul.truth.revealTag = `가짜 심박 위장! ${soul.truth.revealTag || ''}`.trim();
  }
}

function applyResidualEchoTrait(soul, fixedBpm = null) {
  if (!soul || soul.kind !== 'normal' || soul.wrongedSpirit) return;
  soul.residualEcho = true;
  soul.truth.heartBeat = false;
  soul.truth.ecgMode = 'residual';
  soul.truth.bpm = fixedBpm !== null ? fixedBpm : (18 + (hashString(soul.uid || soul.id) % 9));
}

function applyWrongedSpiritTrait(soul, rng) {
  if (!soul || soul.kind !== 'normal') return;
  soul.wrongedSpirit = true;
  soul.residualEcho = false;
  soul.truth.expectedVerdict = 'reincarnate';
  soul.truth.heartBeat = false;
  soul.truth.ecgMode = 'flat';
  soul.truth.bpm = 0;
  const pickWronged = (arr) => arr[Math.floor((rng ? rng() : 0.3) * arr.length)];
  soul.surface.speech = pickWronged(WRONGED_SPEECH);
  const iq = pickWronged(WRONGED_INTERROGATE);
  soul.interrogate = { question: iq.question, reply: iq.reply };
  soul.phone = buildPhoneTestimony({ name: soul.surface.name, kind: 'normal' }, soul.surface.region, true, false, soul.uid);
  soul.truth.revealTag = '억울한 원귀 · 명부 일치 (환생)';
  soul.truth.mistakeNote = `억울한 피해자 ${soul.surface.name}(${soul.surface.age})의 얼굴만 보고 잘못 판정했습니다.`;
}

function applyPossessedLivingTrait(soul, rng) {
  if (!soul || soul.kind !== 'demon' || soul.isBoss) return;
  soul.possessedLiving = true;
  soul.lurkerDemon = false;
  soul.fakePulse = false;
  soul.doubleForged = false;
  soul.visualAnomaly = null;
  soul.surface.visualAnomaly = null;
  soul.truth.visualAnomaly = null;
  soul.truth.sealForged = false;
  soul.truth.expectedVerdict = 'hell';
  soul.truth.heartBeat = false;
  soul.truth.ecgMode = 'living';
  soul.truth.bpm = 66 + (hashString(soul.uid || soul.id) % 19);
  soul.truth.hiddenCrime = '갓 숨진 육신에 깃든 빙의 악귀';
  const pickPos = (arr) => arr[Math.floor((rng ? rng() : 0.4) * arr.length)];
  soul.surface.speech = pickPos(POSSESSED_SPEECH);
  const iq = pickPos(POSSESSED_INTERROGATE);
  soul.interrogate = { question: iq.question, reply: iq.reply };
  soul.phone = buildPhoneTestimony({ name: soul.surface.name, kind: 'demon' }, soul.surface.region, false, true, soul.uid);
  soul.truth.revealTag = '육신 빙의 악귀! (사망 확정 시신 탈취)';
  soul.truth.mistakeNote = `정상 심박(${soul.truth.bpm} BPM)에 속아 빙의 악귀 ${soul.surface.name}${pickJosa(soul.surface.name, '을', '를')} 이승으로 보냈습니다.`;
}

function applyWantedCulpritTrait(soul, rng) {
  if (!soul || soul.kind !== 'demon' || soul.isBoss) return;
  soul.wantedCulprit = true;
  soul.lurkerDemon = false;
  soul.fakePulse = false;
  soul.possessedLiving = false;
  soul.doubleForged = false;
  soul.visualAnomaly = null;
  soul.surface.visualAnomaly = null;
  soul.truth.visualAnomaly = null;
  soul.truth.sealForged = false;
  soul.truth.expectedVerdict = 'hell';
  soul.truth.heartBeat = false;
  soul.truth.ecgMode = 'flat';
  soul.truth.bpm = 0;
  const pickW = (arr) => arr[Math.floor((rng ? rng() : 0.4) * arr.length)];
  soul.truth.hiddenCrime = pickW(WANTED_CRIMES);
  soul.surface.speech = pickW(WANTED_SPEECH);
  const iq = pickW(WANTED_INTERROGATE);
  soul.interrogate = { question: iq.question, reply: iq.reply };
  soul.phone = buildPhoneTestimony({ name: soul.surface.name, kind: 'demon', hiddenCrime: soul.truth.hiddenCrime }, soul.surface.region, false, false, soul.uid, true);
  soul.truth.revealTag = 'A급 수배 탈옥 악귀! (전단 초상 일치)';
  soul.truth.mistakeNote = `명부까지 완벽 위조한 A급 수배범 ${soul.surface.name}${pickJosa(soul.surface.name, '을', '를')} 전단 대조 없이 통과시켰습니다.`;
}

function diversifyWantedCulprits(queue, rng, day) {
  const wantedIndices = [];
  for (let i = 0; i < queue.length; i++) {
    if (queue[i] && queue[i].wantedCulprit) wantedIndices.push(i);
  }
  if (wantedIndices.length < 2) return;

  const usedArch = new Set();
  const usedCrimes = new Set();
  const usedNames = new Set(queue.map((s) => s.surface?.name).filter(Boolean));
  const usedByOthers = new Set(queue.map((s) => s.surface?.archetype).filter(Boolean));

  for (let k = 0; k < wantedIndices.length; k++) {
    const idx = wantedIndices[k];
    let s = queue[idx];
    const curArch = s.surface.archetype;
    const curCrime = s.truth.hiddenCrime;
    let archChanged = false;
    let crimeChanged = false;

    if (usedArch.has(curArch)) {
      const freshPool = ARCHETYPES.filter((a) => !usedArch.has(a) && !usedByOthers.has(a));
      const fallbackPool = ARCHETYPES.filter((a) => !usedArch.has(a));
      const newArch = pick(rng, freshPool.length ? freshPool : fallbackPool);
      if (newArch) {
        if (s.isSpecial) {
          const fresh = makeProceduralSoul(rng, 'demon', day, s.uid || `d${day}_wt_div_${idx}`);
          fresh.surface.region = s.surface.region;
          fresh.surface.archetype = newArch;
          queue[idx] = fresh;
          s = fresh;
          applyWantedCulpritTrait(s, rng);
        }
        s.surface.archetype = newArch;
        let newName = s.surface.name.slice(0, 1) + pickGivenName(rng, newArch);
        for (let tries = 0; tries < 8 && usedNames.has(newName); tries++) {
          newName = pick(rng, SURNAMES) + pickGivenName(rng, newArch);
        }
        usedNames.delete(queue[idx].surface.name);
        s.surface.name = newName;
        usedNames.add(newName);
        const [minA, maxA] = ARCHETYPE_AGE_RANGE[newArch] || [25, 65];
        s.surface.age = minA + Math.floor(rng() * (maxA - minA + 1));
        usedByOthers.add(newArch);
        archChanged = true;
      }
    }

    if (usedCrimes.has(s.truth.hiddenCrime)) {
      const availCrimes = WANTED_CRIMES.filter((c) => !usedCrimes.has(c));
      if (availCrimes.length > 0) {
        s.truth.hiddenCrime = pick(rng, availCrimes);
        crimeChanged = true;
      }
    }

    if (archChanged || crimeChanged) {
      s.phone = buildPhoneTestimony(
        { name: s.surface.name, kind: 'demon', hiddenCrime: s.truth.hiddenCrime },
        s.surface.region,
        false,
        false,
        s.uid,
        true,
      );
      s.truth.mistakeNote = `명부까지 완벽 위조한 A급 수배범 ${s.surface.name}${pickJosa(s.surface.name, '을', '를')} 전단 대조 없이 통과시켰습니다.`;
    }

    usedArch.add(s.surface.archetype);
    usedCrimes.add(s.truth.hiddenCrime);
  }
}

export function pickCrackdownRegion(queue = [], day = 1, seed = 49, mode = 'act1') {
  if (mode === 'act1' && day < 3) return null;
  const modeSalt = mode === 'act2' ? 6151 : (mode === 'daily' ? 4099 : 257);
  const rng = mulberry32(((Number(seed) || 49) * 2654435761 + day * 3517 + modeSalt) >>> 0);
  const region = pick(rng, REGIONS);
  const nonTut = queue.filter((s) => !s.isTutorial);
  if (nonTut.length > 0 && !nonTut.some((s) => s.surface.region === region)) {
    const target = nonTut.find((s) => !s.isBoss && !s.isSpecial) || nonTut[0];
    target.surface.region = region;
    target.phone = buildPhoneTestimony(
      { name: target.surface.name, kind: target.kind, hiddenCrime: target.truth.hiddenCrime },
      region,
      !!target.wrongedSpirit,
      !!target.possessedLiving,
      target.uid,
      !!target.wantedCulprit,
    );
  }
  return region;
}

export function buildWantedPosters(queue = []) {
  return queue.filter((x) => x.wantedCulprit).map((s) => ({
    archetype: s.surface.archetype,
    alias: s.surface.name,
    feature: ARCHETYPE_FEATURES[s.surface.archetype] || '인상착의 미상',
    crime: s.truth.hiddenCrime || 'A급 탈옥 수배범',
    bounty: 35,
    refUid: s.uid,
  }));
}

export function buildWantedPoster(queue = []) {
  const posters = buildWantedPosters(queue);
  return posters[0] || null;
}

export function buildMorningNewspaper(day = 2, summary = {}, mode = 'act1') {
  const evs = Array.isArray(summary?.events) ? summary.events : [];
  const wb = evs.find((e) => e.type === 'dilemma_whistleblower');
  const fa = evs.find((e) => e.type === 'dilemma_father');
  const missedWanted = evs.find((e) => e.type === 'missed_wanted');
  const missedDemon = evs.find((e) => e.type === 'missed_demon');
  const missedLiving = evs.find((e) => e.type === 'missed_living');
  const caughtWanted = evs.filter((e) => e.type === 'caught_wanted');
  const bribed = !!summary?.bribesToday;
  const wrongCnt = Number(summary?.wrong || 0);
  const okCnt = Number(summary?.correct || 0);

  let banner = '제49창구 조간 호외';
  let headline = '';
  let lead = '';

  if (wb?.detail === 'protected') {
    banner = '긴급 특종';
    headline = '내부 고발자 이정직 무사 환생… 본청 술렁';
    lead = '제49번 창구가 본청의 입막음 지시를 거부하고 조작 장부 고발자를 보호했습니다. 염라 감찰국이 긴급 재조사에 착수했습니다.';
  } else if (wb?.detail === 'silenced') {
    banner = '본청 단신';
    headline = '고발자 지옥행 확정… 명부 조작 의혹 덮이나';
    lead = '본청 지시대로 이정직 전 서기가 지옥으로 이송됐습니다. 제49번 창구 계좌에 거액의 포상금이 입금됐다는 소문이 돕니다.';
  } else if (fa?.detail === 'mercy') {
    banner = '화제의 기사';
    headline = '위조 가장 김성호 환생… 일곱 살 딸 수술 성공';
    lead = '어린 딸의 수술비를 위해 관인에 손을 댔던 가장이 창구의 온정으로 돌아갔습니다. 이승 병원에선 기적이라는 말이 나옵니다.';
  } else if (fa?.detail === 'strict') {
    banner = '법집행 소식';
    headline = '원칙주의 차사, 사연 있는 위조범도 법대로 지옥행';
    lead = '김성호 씨가 관인 위조죄로 엄벌을 받았습니다. 법도는 지켜졌으나 병동 앞 유족들의 탄식이 깊습니다.';
  } else if (missedWanted) {
    banner = '치안 경보';
    headline = `A급 탈옥수 ${missedWanted.name} 환생 구역 도주!`;
    lead = `어제 제49번 창구를 빠져나간 수배범 ${missedWanted.name} 때문에 삼도천이 비상 걸렸습니다. 오늘은 전단 초상을 더 꼼꼼히 대조하세요.`;
  } else if (missedDemon) {
    banner = '사건 사고';
    headline = `위장 악귀 ${missedDemon.name} 오판… 동네 소동`;
    lead = `어제 잘못 통과한 악귀 ${missedDemon.name}${pickJosa(missedDemon.name, '이', '가')} 환생 구역에서 난동을 부렸습니다. 신뢰 인장 관리에 각별히 유의하십시오.`;
  } else if (missedLiving) {
    banner = '이승 속보';
    headline = `산 사람 ${missedLiving.name} 응급실 비상`;
    lead = `아직 숨이 붙어 있던 ${missedLiving.name}${pickJosa(missedLiving.name, '이', '가')} 송환되지 못해 병원이 발칵 뒤집혔습니다. 명부와 전화를 다시 확인하세요.`;
  } else if (caughtWanted.length >= 2) {
    banner = '일등 공신';
    headline = `수배범 ${caughtWanted.length}명 일망타진… 창구 인기 폭등`;
    const wNames = caughtWanted.map((x) => x.name).join('·');
    const lastW = caughtWanted[caughtWanted.length - 1]?.name || '';
    lead = `완벽 위조범 ${wNames}${pickJosa(lastW, '을', '를')} 단숨에 검거했습니다. 삼도천 치안국이 표창을 검토 중입니다.`;
  } else if (caughtWanted.length === 1) {
    banner = '검거 속보';
    headline = `수배 탈옥수 ${caughtWanted[0].name} 전단 대조로 검거`;
    lead = '명부까지 복제한 탈옥범이 제49번 창구의 매의 눈을 피하지 못했습니다. 검거 포상금이 장부에 반영됐습니다.';
  } else if (bribed) {
    banner = '감찰 동향';
    headline = '창구 주변 두꺼운 노잣돈 봉투 목격담';
    lead = '염라 감사반이 최근 봉투 거래가 늘어난 창구를 예의 주시하고 있습니다. 감사 적발 시 신뢰 인장이 깎입니다.';
  } else if (wrongCnt === 0 && okCnt > 0) {
    banner = '모범 창구';
    headline = `${summary?.day || day - 1}일차 무오판 마감… 대기줄 호평`;
    lead = `전원 정확한 교차 심판으로 ${okCnt}건을 깔끔히 처리했습니다. 보석금 완납을 향해 한 걸음 더 다가섰습니다.`;
  } else {
    headline = `${day}일차 창구 개시… ${mode === 'act2' ? '특별창구' : '제49창구'} 분주`;
    lead = `어제 ${okCnt}건 정답, ${wrongCnt}건 오판을 기록했습니다. 누적된 염라 칙령을 다시 점검하고 업무를 시작하세요.`;
  }

  const subItems = [];
  if (summary?.crackdownRegion) {
    subItems.push(`오늘 단속 지역: [${summary.crackdownRegion}] 출신 방문자 전화 필수 (-30냥).`);
  }
  if ((summary?.wantedCount || 0) > 0) {
    subItems.push(`오늘 A급 수배 전단 ${summary.wantedCount}장 발령 — [명부→수배 전단] 대조.`);
  }
  if (subItems.length < 2) {
    subItems.push(`전일 실적: 정답 ${okCnt} / 오판 ${wrongCnt}.`);
  }
  if (subItems.length < 2) {
    subItems.push(`최신 칙령은 상단 칙령 바를 눌러 언제든 확인할 수 있습니다.`);
  }

  return {
    issueNo: Math.max(1, day - 1),
    dateLabel: `${mode === 'act2' ? '2막 ' : ''}제${day}일차 조간`,
    banner,
    headline,
    lead,
    subItems: subItems.slice(0, 2),
  };
}

export function buildDayLedger(queue = [], day = 1, seed = 49, mode = 'act1') {
  const modeSalt = mode === 'act2' ? 7919 : (mode === 'daily' ? 3571 : 131);
  const rng = mulberry32(((Number(seed) || 49) * 2654435761 + day * 4999 + modeSalt) >>> 0);
  const usedNames = new Set(queue.map((s) => s.surface.name));
  const rows = [];

  for (const s of queue) {
    if (s.wantedCulprit) {
      // Exact-looking forged entry — mirror & ledger alone CANNOT catch wantedCulprit!
      s.ledgerMatch = 'wanted_forged';
      rows.push({
        name: s.surface.name,
        age: s.surface.age,
        region: s.surface.region,
        cause: s.surface.cause,
        sealCode: s.surface.sealCode,
        statusNote: '사망 등재',
        refUid: s.uid,
      });
    } else if (s.kind === 'normal') {
      s.ledgerMatch = 'exact';
      rows.push({
        name: s.surface.name,
        age: s.surface.age,
        region: s.surface.region,
        cause: s.surface.cause,
        sealCode: s.surface.sealCode,
        statusNote: '사망 등재',
        refUid: s.uid,
      });
    } else if (s.possessedLiving) {
      s.ledgerMatch = 'dead_but_pulse';
      rows.push({
        name: s.surface.name,
        age: s.surface.age,
        region: s.surface.region,
        cause: s.surface.cause,
        sealCode: s.surface.sealCode,
        statusNote: '사망 확정',
        refUid: s.uid,
      });
    } else if (s.kind === 'living') {
      s.ledgerMatch = 'missing';
    } else if (s.kind === 'forged') {
      if (rng() < 0.80) {
        s.ledgerMatch = 'mismatch';
        const altRegion = REGIONS.find((r) => r !== s.surface.region) || REGIONS[0];
        rows.push({
          name: s.surface.name,
          age: Math.max(20, s.surface.age + (rng() < 0.5 ? 11 : -7)),
          region: rng() < 0.55 ? altRegion : s.surface.region,
          cause: s.surface.cause,
          sealCode: makeMismatchedSealCode(s.surface.sealCode),
          statusNote: '코드 불일치',
          refUid: s.uid,
        });
      } else {
        s.ledgerMatch = 'missing';
      }
    } else {
      // Regular / lurker / fakePulse / boss demons: NEVER exact match!
      if (!s.isBoss && rng() < 0.30) {
        s.ledgerMatch = 'mismatch';
        const altRegion = REGIONS.find((r) => r !== s.surface.region) || REGIONS[0];
        rows.push({
          name: s.surface.name,
          age: s.surface.age,
          region: altRegion,
          cause: '행방불명 · 수배 이력',
          sealCode: makeMismatchedSealCode(s.surface.sealCode),
          statusNote: '기록 상이',
          refUid: s.uid,
        });
      } else {
        s.ledgerMatch = 'missing';
      }
    }
  }

  // Append 2 deterministic decoy entries not colliding with queue names
  for (let i = 0; i < 2; i++) {
    let decoyName = '';
    for (let k = 0; k < 20; k++) {
      const arch = pick(rng, ARCHETYPES);
      const cand = pick(rng, SURNAMES) + pickGivenName(rng, arch);
      if (!usedNames.has(cand)) {
        decoyName = cand;
        usedNames.add(cand);
        const [lo, hi] = ARCHETYPE_AGE_RANGE[arch] || [25, 65];
        rows.push({
          name: decoyName,
          age: lo + Math.floor(rng() * (hi - lo + 1)),
          region: pick(rng, REGIONS),
          cause: pick(rng, NORMAL_CAUSES),
          sealCode: makeSealCode(`decoy_${day}_${seed}_${i}_${k}`),
          statusNote: '사망 등재',
          refUid: null,
        });
        break;
      }
    }
  }

  rows.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  return rows;
}

function applyInnocentBribe(soul, rng) {
  if (!soul || (soul.kind !== 'normal' && soul.kind !== 'living') || soul.bribe) return;
  const amt = (soul.kind === 'living' ? 50 : 45) + Math.floor(rng() * 31);
  const pool = soul.kind === 'living' ? INNOCENT_LIVING_BRIBE_PITCHES : INNOCENT_NORMAL_BRIBE_PITCHES;
  soul.bribe = {
    amount: amt,
    pitch: pick(rng, pool)(amt),
    risk: +(0.18 + rng() * 0.06).toFixed(2),
    innocent: true,
    decided: null,
  };
}

function applyDoubleForgedTrait(soul, dateStr = '2026.12.14 (이중위조)') {
  soul.kind = 'demon';
  soul.doubleForged = true;
  soul.truth.expectedVerdict = 'hell';
  soul.truth.sealForged = true;
  soul.truth.trueDate = dateStr;
  if (!soul.truth.hiddenCrime) soul.truth.hiddenCrime = '이중 위장 악귀 · 관인 복제';
  if (!String(soul.truth.revealTag || '').includes('이중 위조')) {
    soul.truth.revealTag = `이중 위조 적발! (${soul.truth.hiddenCrime})`;
  }
}

export function generateDailyQueue(dateKey = getTodayDateKey()) {
  const cleanKey = String(dateKey || getTodayDateKey()).replace(/\D/g, '') || getTodayDateKey();
  const seedNum = Number(cleanKey) || 20261222;
  const rng = mulberry32((seedNum * 2654435761 + 49049) >>> 0);

  // Always 7 souls: 4 demons (lurker + fakePulse + possessedLiving + wantedCulprit), 1 forged, 1 living, 1 normal (wrongedSpirit)
  const queue = [];
  const d0 = makeProceduralSoul(rng, 'demon', 5, `daily_${cleanKey}_0`);
  applyLurkerTrait(d0);
  queue.push(d0);

  const d1 = makeProceduralSoul(rng, 'demon', 5, `daily_${cleanKey}_1`);
  applyFakePulseTrait(d1);
  queue.push(d1);

  const d2 = makeProceduralSoul(rng, 'demon', 5, `daily_${cleanKey}_2`);
  applyPossessedLivingTrait(d2, rng);
  queue.push(d2);

  const d3 = makeProceduralSoul(rng, 'demon', 5, `daily_${cleanKey}_3`);
  applyWantedCulpritTrait(d3, rng);
  queue.push(d3);

  queue.push(makeProceduralSoul(rng, 'forged', 4, `daily_${cleanKey}_4`));
  queue.push(makeProceduralSoul(rng, 'living', 4, `daily_${cleanKey}_5`));
  queue.push(makeProceduralSoul(rng, 'normal', 4, `daily_${cleanKey}_6`));

  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  const dailyNormals = queue.filter((s) => s.kind === 'normal');
  if (dailyNormals[0]) applyWrongedSpiritTrait(dailyNormals[0], rng);
  if (dailyNormals[1]) applyResidualEchoTrait(dailyNormals[1], 22);
  if (!queue.some((s) => s.bribe?.innocent)) {
    const cand = queue.find((s) => s.kind === 'living' && !s.bribe)
      || queue.find((s) => s.kind === 'normal' && !s.bribe);
    if (cand) applyInnocentBribe(cand, rng);
  }
  avoidAdjacentArchetypes(queue, rng, new Set());
  if (queue.length >= 3) {
    queue[2].rushTimerSec = 15;
  }
  return queue;
}

export function generateDayQueue(day, seed = 49, usedSpecialIds = [], mode = 'act1', storyFlags = null) {
  if (mode === 'daily') {
    return generateDailyQueue(seed);
  }
  const cfg = getDayConfig(day, mode);
  const modeSalt = mode === 'act2' ? 19349663 : 0;
  const rng = mulberry32((seed * 2654435761 + day * 97471 + modeSalt) >>> 0);
  const queue = [];

  if (mode === 'act2') {
    const usedSet = new Set(usedSpecialIds);
    const availSpecial = SPECIAL_SOULS.filter((x) => !usedSet.has(x.id));
    const shuffledSpecial = [...availSpecial].sort(() => rng() - 0.5);
    const spCount = Math.min(shuffledSpecial.length, day === 1 ? 1 : 2);
    for (let i = 0; i < spCount; i++) {
      queue.push(normalizeSoul({ ...shuffledSpecial[i], isSpecial: true }, `a2_d${day}_sp_${i}`, day));
    }

    const targetLen = day === TOTAL_DAYS ? cfg.quota - 1 : cfg.quota;
    while (queue.length < targetLen) {
      const kind = pickKind(rng, cfg.weights);
      queue.push(makeProceduralSoul(rng, kind, Math.max(2, day), `a2_d${day}_p_${queue.length}`));
    }

    const minDemons = Math.min(day >= 8 ? 5 : (day >= 2 ? 4 : 3), Math.max(3, targetLen - 2));
    let demonCount = queue.filter((s) => s.kind === 'demon').length;
    for (let i = 0; i < queue.length && demonCount < minDemons; i++) {
      if (!queue[i].isSpecial && (queue[i].kind === 'normal' || queue[i].kind === 'forged')) {
        queue[i] = makeProceduralSoul(rng, 'demon', Math.max(2, day), `a2_d${day}_dm_${i}`);
        demonCount++;
      }
    }
    for (let i = 0; i < queue.length && demonCount < minDemons; i++) {
      if (!queue[i].isSpecial && queue[i].kind !== 'demon') {
        queue[i] = makeProceduralSoul(rng, 'demon', Math.max(2, day), `a2_d${day}_dmf_${i}`);
        demonCount++;
      }
    }
    if (!queue.some((s) => s.kind === 'normal')) {
      const repIdx = queue.findIndex((s) => !s.isSpecial && s.kind === 'forged')
        >= 0 ? queue.findIndex((s) => !s.isSpecial && s.kind === 'forged')
        : queue.findIndex((s) => !s.isSpecial && s.kind !== 'demon');
      if (repIdx >= 0) queue[repIdx] = makeProceduralSoul(rng, 'normal', Math.max(2, day), `a2_d${day}_nm_${repIdx}`);
      else {
        const fbIdx = queue.findIndex((s) => s.kind !== 'demon');
        if (fbIdx >= 0) queue[fbIdx] = makeProceduralSoul(rng, 'normal', Math.max(2, day), `a2_d${day}_nmf_${fbIdx}`);
      }
    }

    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }

    // Act 2 mixes lurkerDemon, fakePulse, possessedLiving, wantedCulprit (Day 2+, 2x Day 8+), doubleForged, wrongedSpirit
    const demons = queue.filter((s) => s.kind === 'demon');
    if (demons[0]) applyLurkerTrait(demons[0]);
    if (demons[1]) applyFakePulseTrait(demons[1]);
    if (demons[2]) applyPossessedLivingTrait(demons[2], rng);
    if (day >= 2 && demons[3]) applyWantedCulpritTrait(demons[3], rng);
    if (day >= 8 && demons[4]) applyWantedCulpritTrait(demons[4], rng);
    const dblCandidate = demons[0] && !demons[0].possessedLiving && !demons[0].wantedCulprit
      ? demons[0]
      : demons.find((s) => !s.possessedLiving && !s.fakePulse && !s.wantedCulprit);
    if (dblCandidate) {
      applyDoubleForgedTrait(dblCandidate, `2026.12.${10 + Math.min(9, day)} (2막 이중위조)`);
    }
    const a2Normal = queue.find((s) => s.kind === 'normal' && !s.isSpecial)
      || queue.find((s) => s.kind === 'normal');
    if (a2Normal) applyWrongedSpiritTrait(a2Normal, rng);

    const fixedIndices = new Set();
    if (day === TOTAL_DAYS) {
      queue.push(normalizeSoul({ ...ACT2_FINAL_BOSS, isSpecial: true }, 'a2_d10_boss', TOTAL_DAYS));
      fixedIndices.add(queue.length - 1);
    }

    diversifyWantedCulprits(queue, rng, day);
    avoidAdjacentArchetypes(queue, rng, fixedIndices);

    if (day >= 9) {
      let rAssigned = 0;
      for (let i = 1; i < queue.length && rAssigned < 2; i++) {
        if (!queue[i].isBoss) {
          queue[i].rushTimerSec = 12;
          rAssigned++;
        }
      }
    } else if (queue.length >= 3) {
      const rIdx = Math.min(2, queue.length - 1);
      if (!queue[rIdx].isBoss) queue[rIdx].rushTimerSec = 14;
    }
    return queue;
  }

  // v2.0 FIRST DAY SHOWCASE: demon (tutorial) -> wrongedSpirit (normal) -> living -> possessedLiving (demon)
  if (day === 1) {
    const d1Souls = [
      { raw: SPECIAL_SOULS.find((x) => x.id === 'sp_villa_scammer'), isSpecial: true, isTutorial: true },
      { raw: DAY1_WRONGED_SPIRIT, isSpecial: false, isTutorial: false },
      { raw: SPECIAL_SOULS.find((x) => x.id === 'sp_ramen_gamer'), isSpecial: true, isTutorial: false },
      { raw: DAY1_POSSESSED_LIVING, isSpecial: false, isTutorial: false },
    ];
    for (let i = 0; i < d1Souls.length; i++) {
      const entry = d1Souls[i];
      if (entry.raw) {
        queue.push(normalizeSoul({
          ...entry.raw,
          isSpecial: entry.isSpecial,
          isTutorial: entry.isTutorial,
        }, `d1_${i}`, 1));
      }
    }
    return queue;
  }

  const usedSet = new Set(usedSpecialIds);
  if (day === TOTAL_DAYS) usedSet.add('sp_blood_tyrant'); // Reserve boss for final slot on Day 10!
  const availSpecial = SPECIAL_SOULS.filter((x) => x.minDay <= day && !usedSet.has(x.id));
  const shuffledSpecial = [...availSpecial].sort(() => rng() - 0.5);
  const maxSp = day === TOTAL_DAYS ? 2 : (day <= 3 ? 2 : 3);
  const spCount = Math.min(shuffledSpecial.length, maxSp);
  for (let i = 0; i < spCount; i++) {
    queue.push(normalizeSoul({ ...shuffledSpecial[i], isSpecial: true }, `d${day}_sp_${i}`, day));
  }

  const targetLen = day === TOTAL_DAYS ? cfg.quota - 1 : cfg.quota;
  while (queue.length < targetLen) {
    const kind = pickKind(rng, cfg.weights);
    queue.push(makeProceduralSoul(rng, kind, day, `d${day}_p_${queue.length}`));
  }

  // Guarantee Day 2 has >= 1 living soul (Chain 2 hook) and Day 4 has >= 1 forged soul (Chain 3 hook)
  // Plus every Day 2+ has >= 1 normal soul (for wrongedSpirit!)
  if (day === 2 && !queue.some((s) => s.kind === 'living')) {
    const repIdx = queue.findIndex((s) => !s.isSpecial && s.kind === 'forged');
    const fbIdx = repIdx >= 0 ? repIdx : queue.findIndex((s) => !s.isSpecial);
    if (fbIdx >= 0) queue[fbIdx] = makeProceduralSoul(rng, 'living', 2, `d2_lv_${fbIdx}`);
  }
  if (day === 4 && !queue.some((s) => s.kind === 'forged')) {
    const repIdx = queue.findIndex((s) => !s.isSpecial && s.kind === 'living');
    const fbIdx = repIdx >= 0 ? repIdx : queue.findIndex((s) => !s.isSpecial && s.kind !== 'normal');
    if (fbIdx >= 0) queue[fbIdx] = makeProceduralSoul(rng, 'forged', 4, `d4_fg_${fbIdx}`);
  }
  if (day >= 2 && !queue.some((s) => s.kind === 'normal')) {
    const repIdx = queue.findIndex((s) => !s.isSpecial && s.kind === 'forged' && !(day === 4 && queue.filter((x) => x.kind === 'forged').length === 1))
      >= 0 ? queue.findIndex((s) => !s.isSpecial && s.kind === 'forged' && !(day === 4 && queue.filter((x) => x.kind === 'forged').length === 1))
      : queue.findIndex((s) => !s.isSpecial && !(day === 2 && s.kind === 'living' && queue.filter((x) => x.kind === 'living').length === 1));
    if (repIdx >= 0) queue[repIdx] = makeProceduralSoul(rng, 'normal', day, `d${day}_nm_${repIdx}`);
  }

  // v2.2 Guarantee distinct demons every day: Day 2-3 >= 2, Day 4-7 >= 3, Day 8+ >= 4 (for 2x wantedCulprit)
  const minDemons = day >= 8 ? 4 : (day >= 4 ? 3 : 2);
  let demonCount = queue.filter((s) => s.kind === 'demon').length;
  const canReplace = (s) => {
    if (s.isSpecial || s.kind === 'demon') return false;
    if (s.kind === 'normal' && queue.filter((x) => x.kind === 'normal').length <= 1) return false;
    if (day === 2 && s.kind === 'living' && queue.filter((x) => x.kind === 'living').length <= 1) return false;
    if (day === 4 && s.kind === 'forged' && queue.filter((x) => x.kind === 'forged').length <= 1) return false;
    return true;
  };
  for (let i = 0; i < queue.length && demonCount < minDemons; i++) {
    if (canReplace(queue[i]) && queue[i].kind === 'forged') {
      queue[i] = makeProceduralSoul(rng, 'demon', day, `d${day}_dm_${i}`);
      demonCount++;
    }
  }
  for (let i = 0; i < queue.length && demonCount < minDemons; i++) {
    if (canReplace(queue[i])) {
      queue[i] = makeProceduralSoul(rng, 'demon', day, `d${day}_dmf_${i}`);
      demonCount++;
    }
  }
  // Ensure even if all specials filled slots we still have enough non-boss demons on Day 4+ (convert 1 duplicate normal/living non-special if any)
  for (let i = 0; i < queue.length && demonCount < minDemons; i++) {
    if (!queue[i].isSpecial && queue[i].kind !== 'demon') {
      if (day === 4 && queue[i].kind === 'forged' && queue.filter((x) => x.kind === 'forged').length <= 1) continue;
      queue[i] = makeProceduralSoul(rng, 'demon', day, `d${day}_dmx_${i}`);
      demonCount++;
    }
  }

  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }

  // v0.4/v2.0 Escalating scripted encounters
  // Day 5: Double-forged culprit (demon face + cracked forged seal simultaneously!)
  if (day === 5) {
    const target = queue.find((s) => s.kind === 'demon') || queue.find((s) => s.kind === 'forged') || queue[0];
    if (target) {
      applyDoubleForgedTrait(target, '2026.12.14 (이중위조)');
    }
  }

  // v2.1 Act 1 Day 4+: lurkerDemon + fakePulse + wantedCulprit (+ possessedLiving on Days 2-3 & 4th demon Days 5-7)
  if (day >= 4) {
    const lurkerTarget = queue.find((s) => s.kind === 'demon' && !s.isBoss && !s.doubleForged)
      || queue.find((s) => s.kind === 'demon' && !s.isBoss);
    if (lurkerTarget) applyLurkerTrait(lurkerTarget);
  }
  if (day >= 3) {
    const fakeTarget = queue.find((s) => s.kind === 'demon' && !s.isBoss && !s.lurkerDemon && !s.doubleForged)
      || queue.find((s) => s.kind === 'demon' && !s.isBoss && !s.lurkerDemon);
    if (fakeTarget) applyFakePulseTrait(fakeTarget);
  }
  if (day >= 4) {
    const wantedTargetCount = day >= 8 ? 2 : 1;
    let curWanted = queue.filter((s) => s.wantedCulprit).length;
    while (curWanted < wantedTargetCount) {
      const wantTarget = queue.find((s) => s.kind === 'demon' && !s.isBoss && !s.lurkerDemon && !s.fakePulse && !s.wantedCulprit && !s.doubleForged);
      if (wantTarget) {
        applyWantedCulpritTrait(wantTarget, rng);
        curWanted++;
      } else {
        const altIdx = queue.findIndex((s) => !s.isSpecial && !s.isDilemma && s.kind !== 'demon' && s.kind !== 'normal' && !(day === 4 && s.kind === 'forged' && queue.filter((x) => x.kind === 'forged').length === 1));
        const fbIdx = altIdx >= 0 ? altIdx : queue.findIndex((s) => !s.isSpecial && !s.isDilemma && !s.wantedCulprit && !s.lurkerDemon && !s.fakePulse && !s.doubleForged && !(s.kind === 'normal' && queue.filter((x) => x.kind === 'normal').length <= 1));
        if (fbIdx >= 0) {
          queue[fbIdx] = makeProceduralSoul(rng, 'demon', day, `d${day}_wt_${fbIdx}_${curWanted}`);
          applyWantedCulpritTrait(queue[fbIdx], rng);
          curWanted++;
        } else {
          break;
        }
      }
    }
  }
  if (day >= 2) {
    const posTarget = queue.find((s) => s.kind === 'demon' && !s.isBoss && !s.lurkerDemon && !s.fakePulse && !s.wantedCulprit && !s.doubleForged)
      || queue.find((s) => s.kind === 'demon' && !s.isBoss && !s.lurkerDemon && !s.fakePulse && !s.wantedCulprit && !s.isSpecial);
    if (posTarget) applyPossessedLivingTrait(posTarget, rng);
  }
  if (day >= 2) {
    const wrongedTarget = queue.find((s) => s.kind === 'normal' && !s.isSpecial)
      || queue.find((s) => s.kind === 'normal');
    if (wrongedTarget) applyWrongedSpiritTrait(wrongedTarget, rng);
  }
  if (day >= 2 && !queue.some((s) => s.residualEcho)) {
    const echoTarget = queue.find((s) => s.kind === 'normal' && !s.wrongedSpirit && !s.isSpecial)
      || queue.find((s) => s.kind === 'normal' && !s.wrongedSpirit);
    if (echoTarget) applyResidualEchoTrait(echoTarget);
  }
  if (day >= 2 && !queue.some((s) => s.bribe?.innocent)) {
    const innocTarget = queue.find((s) => (s.kind === 'normal' || s.kind === 'living') && !s.isSpecial && !s.bribe);
    if (innocTarget && (day === 2 || rng() < 0.65)) applyInnocentBribe(innocTarget, rng);
  }

  const fixedIndices = new Set();
  // v2.2 Day 7: Moral dilemma father (김성호) — law vs mercy
  if (day === 7) {
    const fSlot = queue.findIndex((s) => !s.isSpecial && s.kind === 'forged');
    const fb1 = fSlot >= 0 ? fSlot : queue.findIndex((s) => !s.isSpecial && s.kind !== 'demon' && s.kind !== 'normal');
    const fb2 = fb1 >= 0 ? fb1 : queue.findIndex((s) => !s.isSpecial && !s.isBoss && !s.wantedCulprit && !s.lurkerDemon && !s.fakePulse && !s.possessedLiving && !s.doubleForged);
    const fb = fb2 >= 0 ? fb2 : queue.findIndex((s) => !s.isBoss && !s.wantedCulprit);
    const dSoul = normalizeSoul({ ...DILEMMA_FATHER, isSpecial: false }, 'd7_dilemma_father', 7);
    if (fb >= 0) queue[fb] = dSoul;
    else queue[Math.min(queue.length - 1, 2)] = dSoul;
  }
  // v2.2 Day 8: Moral dilemma whistleblower (이정직) — protect vs HQ silence
  if (day === 8) {
    const nSlot = queue.findIndex((s) => !s.isSpecial && s.kind === 'normal' && !s.wrongedSpirit);
    const fb1 = nSlot >= 0 ? nSlot : queue.findIndex((s) => !s.isSpecial && s.kind === 'normal');
    const fb2 = fb1 >= 0 ? fb1 : queue.findIndex((s) => !s.isSpecial && !s.isBoss && !s.wantedCulprit && !s.lurkerDemon && !s.fakePulse && !s.possessedLiving && !s.doubleForged);
    const fb = fb2 >= 0 ? fb2 : queue.findIndex((s) => !s.isBoss && !s.wantedCulprit);
    const wSoul = normalizeSoul({ ...DILEMMA_WHISTLEBLOWER, isSpecial: false }, 'd8_dilemma_wb', 8);
    if (fb >= 0) queue[fb] = wSoul;
    else queue[Math.min(queue.length - 1, 2)] = wSoul;
  }
  // Day 10: Final Boss 흑천마 guaranteed as the last customer of the 10-day campaign!
  if (day === TOTAL_DAYS) {
    const boss = SPECIAL_SOULS.find((x) => x.id === 'sp_blood_tyrant');
    if (boss) {
      queue.push(normalizeSoul({ ...boss, isSpecial: true, isBoss: true, doubleForged: true, drainMult: 1.55 }, 'd10_boss', TOTAL_DAYS));
      fixedIndices.add(queue.length - 1);
    }
  }

  // v1.2 Chain Events 1 & 2 (previous-day choices ripple into later days!)
  if (storyFlags && day === 3 && storyFlags.bribeRefusedByPowerful && !storyFlags.chain1Done) {
    const cSoul = buildChainSoul('chain1_secretary', storyFlags, 3);
    const slotIdx = queue.findIndex((s) => !s.isSpecial && !s.isDilemma && (s.kind === 'forged' || s.kind === 'normal'));
    const fbIdx = slotIdx >= 0 ? slotIdx : queue.findIndex((s) => !s.isSpecial && !s.isDilemma);
    if (cSoul && fbIdx >= 0) queue[fbIdx] = cSoul;
  }
  if (storyFlags && day === 5 && storyFlags.day2LivingOutcome && !storyFlags.chain2Done) {
    const cSoul = buildChainSoul('chain2_family', storyFlags, 5);
    const slotIdx = queue.findIndex((s) => !s.isSpecial && !s.isDilemma && s.kind === 'normal');
    const fbIdx = slotIdx >= 0 ? slotIdx : queue.findIndex((s) => !s.isSpecial && !s.isDilemma && !s.doubleForged && !s.lurkerDemon && !s.wantedCulprit);
    if (cSoul && fbIdx >= 0) queue[fbIdx] = cSoul;
  }

  // v2.3 Diversify dual wanted culprits (unique archetype & crime per day)
  diversifyWantedCulprits(queue, rng, day);

  // v0.6 Shuffle guard: prevent identical archetypes from appearing back-to-back on the same day
  avoidAdjacentArchetypes(queue, rng, fixedIndices);

  // Day 3 (16s), Day 6 (15s), Day 9-10 (2x 12s!), Endless (15s) urgent rush customers
  if (day === 9 || day === TOTAL_DAYS) {
    let rAssigned = 0;
    for (let i = 1; i < queue.length && rAssigned < 2; i++) {
      if (!queue[i].isBoss && !queue[i].isDilemma) {
        queue[i].rushTimerSec = 12;
        rAssigned++;
      }
    }
  } else if ((day === 3 || day === 6 || day >= 11) && queue.length >= 2) {
    const rIdx = Math.min(1, queue.length - 1);
    queue[rIdx].rushTimerSec = day === 3 ? 16 : 15;
  }

  return queue;
}
