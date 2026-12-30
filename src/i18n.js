/**
 * i18n.js — 《저승창구 49번》 Zero-Dependency Localization Core (ko / en / ja)
 * Supports URL query ?lang=en|ja|ko and persists in localStorage ('desk49_lang_v1').
 */

export const SUPPORTED_LANGS = ['ko', 'en', 'ja'];
const LANG_KEY = 'desk49_lang_v1';

const DICT = {
  ko: {
    gameTitleMain: '저승창구',
    gameTitleNum: '49번',
    titleKicker: '이승 귀환 채무 고지서 · 제49번 창구 임명장',
    titleSub: '명부 착오로 끌려온 신입 차사.\n10일 안에 귀환 보석금 2,400냥을 모아 이승으로 돌아가라.',
    btnStartNew: '출근 도장 찍기 (D-10)',
    btnContinue: '이전 근무 이어하기',
    act2Title: '2막: 특별 창구',
    act2Locked: '1막 완주 후 해금',
    dailyTitle: '오늘의 창구',
    dailySub: '오늘 시드 7명 · 2분 컷',
    btnCodex: '도감',
    btnSettings: '설정',
    bailLabel: '귀환 보석금',
    bailLabelAct2: '2막 보석금',
    spiritLabel: '영력',
    btnLedger: '명부',
    btnPhone: '전화',
    btnInterrogate: '추궁',
    stampHell: '지옥행',
    stampHellSub: '악귀·위조',
    stampReinc: '환생',
    stampReincSub: '정상 망자',
    stampLiving: '이승송환',
    stampLivingSub: '산 사람',
    ipopHdr: '들이밀 근거 선택',
    iqFace: '① 얼굴',
    iqLedger: '② 명부·코드',
    iqPhone: '③ 심박·전화',
    paywallTitle: '무료 체험 3일차 완주!',
    paywallTag: '정식판 예고',
    paywallNow: '₩3,300',
    paywallReg: '정가 ₩4,900',
    paywallBadge: '72시간 얼리버드',
    paywallPreorder: '출시 얼리버드 ₩3,300 체크',
    paywallShare: '결과 복사 (댓글 도전)',
    paywallDaily: '오늘의 창구 (무료)',
    paywallBuy: '정식판 열기 (출시 후 결제)',
    paywallBack: '처음으로',
    shareBtn: '결과 복사 (댓글 도전)',
    pcEdictsHdr: '누적 염라 칙령',
    pcKeysHdr: '키보드 단축키',
    pcLedgerHdr: '당일 사망 명부',
    pcWantedHdr: '긴급 수배 전단',
    pcEmptyLedger: '출근하면 오늘 명부가 여기에 펼쳐집니다.',
    pcKeyHint: '1 지옥 · 2 환생 · 3 송환 · W 명부 · E 전화 · Q 추궁 · R 거울',
  },
  en: {
    gameTitleMain: 'Window',
    gameTitleNum: '49',
    titleKicker: 'UNDERWORLD IMMIGRATION · TEMPORARY REAPER NOTICE',
    titleSub: 'Dragged to the afterlife by clerical error.\nEarn 2,400 nyang in 10 days to buy your way home.',
    btnStartNew: 'Clock In (D-10)',
    btnContinue: 'Continue Shift',
    act2Title: 'Act II: Special Desk',
    act2Locked: 'Clear Act I to unlock',
    dailyTitle: "Today's Desk",
    dailySub: '7-soul daily seed · 2 min',
    btnCodex: 'Codex',
    btnSettings: 'Opts',
    bailLabel: 'Bail Goal',
    bailLabelAct2: 'Act II Bail',
    spiritLabel: 'Spirit',
    btnLedger: 'Ledger',
    btnPhone: 'Call',
    btnInterrogate: 'Press',
    stampHell: 'HELL',
    stampHellSub: 'Demon/Forge',
    stampReinc: 'REBORN',
    stampReincSub: 'True Dead',
    stampLiving: 'RETURN',
    stampLivingSub: 'Still Alive',
    ipopHdr: 'Pick Evidence to Press',
    iqFace: '① Face',
    iqLedger: '② Ledger',
    iqPhone: '③ Pulse/Call',
    paywallTitle: '3-Day Free Trial Clear!',
    paywallTag: 'Full Ver.',
    paywallNow: '$2.99',
    paywallReg: 'Reg. $4.99',
    paywallBadge: '72h Early-Bird',
    paywallPreorder: 'Bookmark $2.99 Early-Bird',
    paywallShare: 'Copy Score (Challenge)',
    paywallDaily: "Today's Desk (Free)",
    paywallBuy: 'Unlock Full (At Launch)',
    paywallBack: 'Title',
    shareBtn: 'Copy Result (Share)',
    pcEdictsHdr: 'Active Edicts',
    pcKeysHdr: 'Hotkeys',
    pcLedgerHdr: "Today's Death Ledger",
    pcWantedHdr: 'Wanted Posters',
    pcEmptyLedger: "Clock in to pin today's death ledger here.",
    pcKeyHint: '1 Hell · 2 Reborn · 3 Return · W Ledger · E Call · Q Press · R Reset',
  },
  ja: {
    gameTitleMain: 'あの世窓口',
    gameTitleNum: '49番',
    titleKicker: '現世帰還債務通知書 · 第49番窓口 任命状',
    titleSub: '名簿ミスで連行された新人死神。\n10日で保釈金2,400両を集めて現世へ帰還せよ。',
    btnStartNew: '出勤スタンプを押す (D-10)',
    btnContinue: '続きから勤務',
    act2Title: '第2幕：特別窓口',
    act2Locked: '第1幕クリアで解放',
    dailyTitle: '今日の窓口',
    dailySub: '日替わり7名 · 2分勝負',
    btnCodex: '図鑑',
    btnSettings: '設定',
    bailLabel: '帰還保釈金',
    bailLabelAct2: '第2幕目標',
    spiritLabel: '霊力',
    btnLedger: '名簿',
    btnPhone: '電話',
    btnInterrogate: '追及',
    stampHell: '地獄行',
    stampHellSub: '悪鬼・偽造',
    stampReinc: '転生',
    stampReincSub: '正規死者',
    stampLiving: '現世送還',
    stampLivingSub: '生存者',
    ipopHdr: '突きつける証拠を選択',
    iqFace: '① 顔',
    iqLedger: '② 名簿・番号',
    iqPhone: '③ 心拍・電話',
    paywallTitle: '無料体験3日目クリア！',
    paywallTag: '製品版予告',
    paywallNow: '¥400',
    paywallReg: '通常 ¥600',
    paywallBadge: '72時間早期割',
    paywallPreorder: '早期割 ¥400 をチェック',
    paywallShare: '結果をコピー (挑戦)',
    paywallDaily: '今日の窓口 (無料)',
    paywallBuy: '製品版を解放 (発売後)',
    paywallBack: 'タイトルへ',
    shareBtn: '結果をコピー (共有)',
    pcEdictsHdr: '発令中の勅令',
    pcKeysHdr: 'ショートカット',
    pcLedgerHdr: '当日の死亡名簿',
    pcWantedHdr: '緊急手配書',
    pcEmptyLedger: '出勤すると当日の名簿がここに開かれます。',
    pcKeyHint: '1 地獄 · 2 転生 · 3 送還 · W 名簿 · E 電話 · Q 追及 · R 鏡',
  },
};

let _currentLang = null;

function readQueryLang() {
  try {
    if (typeof window === 'undefined' || !window.location?.search) return null;
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q && SUPPORTED_LANGS.includes(q)) return q;
  } catch { /* ignore */ }
  return null;
}

export function getLang() {
  if (_currentLang) return _currentLang;
  const q = readQueryLang();
  if (q) {
    _currentLang = q;
    return q;
  }
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
    if (saved && SUPPORTED_LANGS.includes(saved)) {
      _currentLang = saved;
      return saved;
    }
  } catch { /* ignore */ }
  _currentLang = 'ko';
  return 'ko';
}

export function setLang(lang) {
  const next = SUPPORTED_LANGS.includes(lang) ? lang : 'ko';
  _currentLang = next;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, next);
  } catch { /* ignore */ }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
  return next;
}

export function t(key) {
  const lang = getLang();
  return DICT[lang]?.[key] ?? DICT.ko[key] ?? key;
}

export function applyDomTranslations() {
  if (typeof document === 'undefined') return;
  const lang = getLang();
  document.documentElement.lang = lang;
  const byId = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  byId('titleKickerTxt', t('titleKicker'));
  byId('btnStartNew', t('btnStartNew'));
  byId('btnContinue', t('btnContinue'));
  byId('act2TitleTxt', t('act2Title'));
  byId('dailyTitleTxt', t('dailyTitle'));
  byId('btnCodex', t('btnCodex'));
  byId('btnSettings', t('btnSettings'));
  byId('ipopHdrTxt', t('ipopHdr'));
  byId('btnIqFace', t('iqFace'));
  byId('btnIqLedger', t('iqLedger'));
  byId('btnIqPhone', t('iqPhone'));
  byId('paywallTitle', t('paywallTitle'));
  byId('paywallTagTxt', t('paywallTag'));
  byId('paywallNowTxt', t('paywallNow'));
  byId('paywallRegTxt', t('paywallReg'));
  byId('paywallBadgeTxt', t('paywallBadge'));
  byId('btnPwShare', t('paywallShare'));
  byId('btnPwDaily', t('paywallDaily'));
  byId('btnPwBuyFull', t('paywallBuy'));
  byId('btnPwBackTitle', t('paywallBack'));
  byId('btnShareText', t('shareBtn'));
  byId('pcEdictsHdr', t('pcEdictsHdr'));
  byId('pcKeysHdr', t('pcKeysHdr'));
  byId('pcLedgerHdr', t('pcLedgerHdr'));
  byId('pcWantedHdr', t('pcWantedHdr'));
  byId('pcKeyHintTxt', t('pcKeyHint'));

  const subEl = document.getElementById('titleSubTxt');
  if (subEl) {
    subEl.replaceChildren();
    const lines = t('titleSub').split('\n');
    lines.forEach((ln, i) => {
      subEl.appendChild(document.createTextNode(ln));
      if (i < lines.length - 1) subEl.appendChild(document.createElement('br'));
    });
  }
  const titleEl = document.getElementById('gameTitleTxt');
  if (titleEl) {
    titleEl.replaceChildren(document.createTextNode(`${t('gameTitleMain')} `));
    const sp = document.createElement('span');
    sp.textContent = t('gameTitleNum');
    titleEl.appendChild(sp);
  }
  const setStamp = (btnId, label, sub) => {
    const b = document.getElementById(btnId);
    if (!b) return;
    const lbl = b.querySelector('.stamp-label');
    const sb = b.querySelector('.stamp-sub');
    if (lbl) lbl.textContent = label;
    if (sb) sb.textContent = sub;
  };
  setStamp('btnHell', t('stampHell'), t('stampHellSub'));
  setStamp('btnReinc', t('stampReinc'), t('stampReincSub'));
  setStamp('btnLiving', t('stampLiving'), t('stampLivingSub'));

  document.querySelectorAll('.lang-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
}
