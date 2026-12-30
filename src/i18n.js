/**
 * i18n.js — 《저승창구 49번》 Zero-Dependency Localization Core (ko / en / ja)
 * Complete localization for the 3-day free-trial demo, Today's Desk, PC 2-column desk,
 * Paywall, Share Epitaphs, Ledger, Mortal Phone, Interrogation, and Cut-ins.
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
    passHeader: '저승 통행증',
    lblName: '성명',
    lblDeath: '사망',
    lblCause: '사인',
    sealTop: '염라',
    sealBot: '관인',
    placard: '제 49 창구',
    mirrorTop: '업경대',
    mirrorBot: '문지르기',
    zoneFace: '얼굴',
    zoneChest: '가슴',
    zoneSeal: '관인',
    tutStep1: '① 거울을 얼굴로 끌어 비춰 보세요!',
    tutStep2: '② 악귀 발각! 아래 [지옥행] 도장을 찍으세요!',
    bribeAccept: '수락',
    bribeRefuse: '거절',
    phoneHdrPrefix: '이승 확인 전화 · ',
    interrogateTag: '심문 답변',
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
    passHeader: 'AFTERLIFE PASS',
    lblName: 'Name',
    lblDeath: 'Date',
    lblCause: 'Cause',
    sealTop: 'YAMA',
    sealBot: 'SEAL',
    placard: 'WINDOW 49',
    mirrorTop: 'MIRROR',
    mirrorBot: 'DRAG',
    zoneFace: 'Face',
    zoneChest: 'Chest',
    zoneSeal: 'Seal',
    tutStep1: '① Drag the mirror over the face!',
    tutStep2: '② Demon exposed! Stamp [HELL] below!',
    bribeAccept: 'Take',
    bribeRefuse: 'Refuse',
    phoneHdrPrefix: 'Mortal Realm Call · ',
    interrogateTag: 'REPLY',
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
    passHeader: '黄泉通行証',
    lblName: '氏名',
    lblDeath: '死亡',
    lblCause: '死因',
    sealTop: '閻魔',
    sealBot: '官印',
    placard: '第49窓口',
    mirrorTop: '業鏡',
    mirrorBot: 'かざす',
    zoneFace: '顔',
    zoneChest: '胸',
    zoneSeal: '官印',
    tutStep1: '① 鏡を顔にかざしてみてください！',
    tutStep2: '② 悪鬼発覚！下の [地獄行] を押せ！',
    bribeAccept: '受取',
    bribeRefuse: '拒否',
    phoneHdrPrefix: '現世確認電話 · ',
    interrogateTag: '尋問回答',
  },
};

const REGION_MAP = {
  '서울 마포': { en: 'Mapo, Seoul', ja: 'ソウル・麻浦' },
  '부산 영도': { en: 'Yeongdo, Busan', ja: '釜山・影島' },
  '대구 중구': { en: 'Jung-gu, Daegu', ja: '大邱・中区' },
  '인천 부평': { en: 'Bupyeong, Incheon', ja: '仁川・富平' },
  '광주 동구': { en: 'Dong-gu, Gwangju', ja: '光州・東区' },
  '대전 유성': { en: 'Yuseong, Daejeon', ja: '大田・儒城' },
  '수원 팔달': { en: 'Paldal, Suwon', ja: '水原・八達' },
  '전주 완산': { en: 'Wansan, Jeonju', ja: '全州・完山' },
  '춘천 중앙': { en: 'Jungang, Chuncheon', ja: '春川・中央' },
  '제주 연동': { en: 'Yeon-dong, Jeju', ja: '済州・連洞' },
};

const STATUS_MAP = {
  '사망 등재': { en: 'Verified Dead', ja: '死亡登録' },
  '사망 확정': { en: 'Confirmed Dead', ja: '死亡確定' },
  '기록 상이': { en: 'Record Conflict', ja: '記録相違' },
  '코드 불일치': { en: 'Code Mismatch', ja: '番号不一致' },
  '거주지 불일치': { en: 'Region Mismatch', ja: '住所不一致' },
  '미등재': { en: 'Unlisted', ja: '未登録' },
  '미등록': { en: 'Unlisted', ja: '未登録' },
};

// Complete handcrafted localizations for all Day 1–3 special souls
const SOUL_TR = {
  sp_villa_scammer: {
    en: {
      name: 'Chad Villa', cause: 'Sudden exhaustion outdoors',
      speech: 'Tenants lost their deposits? Blame the market, not me!',
      q: 'Rumor says you stole tenant deposits. True?',
      a: "Heh... my money's mine, theirs is mine too. Move that mirror!",
      callee: 'Yeon-dong Police Desk',
      line: 'Wanted suspect for a $3M rental-deposit scam!',
      bribePitch: 'Look the other way and take 120 gold nyang.',
      mistake: 'You let rental scammer Chad Villa reincarnate!',
    },
    ja: {
      name: 'ビル詐欺・チェ', cause: '屋外活動中の急性疲労',
      speech: '入居者の保証金？景気のせいですよ、俺は無罪だ！',
      q: '保証金を持ち逃げしたという噂があるが本当か？',
      a: 'フン…俺の金も俺のもの、他人の金も俺のもの。鏡をどけろ！',
      callee: '連洞交番 当直室',
      line: '保証金42億ウォン詐欺で手配中の人物です！',
      bribePitch: '見逃してくれたら120両弾みますぜ。',
      mistake: '保証金詐欺師チェを転生させてしまいました！',
    },
  },
  d1_wronged_spirit: {
    en: {
      name: 'Chaewon Han', cause: 'Hit-and-run victim (framed)',
      speech: 'I had the green light... a car just hit me. Please hear me out first.',
      q: 'Your face twists like a demon in the mirror. Any sins?',
      a: 'A drunk driver struck me! My face only twisted from grief. Check the ledger and police.',
      callee: 'Mapo Police Desk',
      line: 'Chaewon Han is an innocent hit-and-run victim. We caught the real culprit.',
      mistake: 'Wronged victim Chaewon Han was innocent — ledger & police cleared her → REBORN.',
    },
    ja: {
      name: 'ハン・チェウォン', cause: '無実のひき逃げ被害事故',
      speech: '青信号だったのに急に車が…お願いです、まず話を聞いてください。',
      q: '業鏡に恐ろしい顔が映っているが、罪はあるのか？',
      a: '飲酒運転にはねられたんです。悔しくて顔が歪んだだけ…警察に確認を！',
      callee: '麻浦警察署 当直室',
      line: 'ハン・チェウォンさんは無罪のひき逃げ被害者です。犯人は別に逮捕済み。',
      mistake: '無実の被害者を顔だけで地獄送りにしてしまいました → 転生。',
    },
  },
  sp_ramen_gamer: {
    en: {
      name: 'Minsu Park', cause: 'Late-night respiratory arrest',
      speech: "Wait... I hadn't finished my final hit yet. Why am I here?",
      q: 'Your chest is thumping hard. What were you doing?',
      a: 'I left ramen boiling on the stove and dozed off! Send me back!',
      callee: 'Mapo ER Desk',
      line: 'Minsu Park is still breathing on the gurney with a steady pulse!',
      mistake: 'You damned living gamer Minsu Park — his ramen pot exploded.',
    },
    ja: {
      name: 'パク・ミンス', cause: '深夜の急性呼吸停止',
      speech: 'えっと…まだラスボス倒してないんですけど、なんでここに…',
      q: '胸がかなり動いているが、倒れる直前は何をしていた？',
      a: 'ラーメンの鍋火にかけたまま寝落ちしたんです！早く戻して！',
      callee: '麻浦救急室',
      line: 'パク・ミンスさんはまだ息があり、脈拍も安定しています！',
      mistake: '生存者パク・ミンスを誤送し、ラーメン鍋が爆発しました。',
    },
  },
  d1_possessed_living: {
    en: {
      name: 'Byeongcheol Kang', cause: 'Acute cardiac arrest on shift',
      speech: 'Whew, barely survived! Just stamp RETURN so I can go home.',
      q: 'Your heart beats, yet the district ledger lists you dead.',
      a: 'H-hospital typo! No need to call the morgue — just stamp RETURN!',
      callee: 'Yeongdo Hospital Morgue',
      line: 'We pronounced him dead 20 min ago... his corpse just walked out!',
      mistake: 'Body-snatching demon! Steady 75 BPM, yet dead on ledger & missing corpse → HELL.',
    },
    ja: {
      name: 'カン・ビョンチョル', cause: '夜勤中の急性心停止',
      speech: 'ふう…助かった！何とか息がある。早く現世送還にしてくれ！',
      q: '脈はあるのに、なぜ当日の死亡名簿に確定記載されている？',
      a: 'び、病院の入力ミスだ！霊安室に電話するな、早く送還しろ！',
      callee: '影島病院 霊安室',
      line: '20分前に死亡確認したのに…先ほど遺体がベッドから歩いて出ていきました！',
      mistake: '75 BPMの正常心拍でも死体乗っ取り悪鬼 → 地獄行。',
    },
  },
  sp_kind_halmoni: {
    en: {
      name: 'Soonja Kim', cause: 'Peaceful passing with family',
      speech: 'Oh dear, cold shift today. Want a tangerine?',
      q: 'Any regrets left in the mortal world, grandmother?',
      a: 'Only my grandson getting married, but he will be fine. Thank you.',
      callee: 'Yeongdo Family',
      line: 'Yes, Soonja Kim passed peacefully today. Ledger matches.',
      mistake: 'You misjudged kind grandmother Soonja Kim.',
    },
    ja: {
      name: 'キム・スンジャ', cause: '家族に囲まれた穏やかな老衰',
      speech: 'おやおや、寒い中ご苦労さま。みかんでも食べるかい？',
      q: '現世に心残りはありますか？',
      a: '孫の結婚式は見られないけど、きっと元気に暮らすよ。ありがとうね。',
      callee: '影島のご家族',
      line: '本日穏やかに旅立ちました。名簿の内容と一致します。',
      mistake: '心優しいキム・スンジャおばあさんを誤判しました。',
    },
  },
  sp_gumiho_lady: {
    en: {
      name: 'Yeoul Hong', cause: 'Slipped on full-moon walk',
      speech: 'Oh my, a fragile maiden like me? I could never crave livers.',
      q: 'Who walked with you under the full moon?',
      a: 'Alone, of course... though the moonlight made me crave live—uh, lavender!',
      callee: 'Dong-gu Police',
      line: 'Wanted nine-tailed fox demon linked to nine stolen livers!',
      bribePitch: '150 nyang from selling a fox bead... just once?',
      mistake: 'Nine-tailed fox Yeoul Hong slipped past you!',
    },
    ja: {
      name: 'ホン・ヨウル', cause: '満月の散歩中に転倒',
      speech: 'ほほ、肝なんて口にもできないおしとやかな娘でございます。',
      q: '満月の夜、誰と一緒だった？',
      a: 'あら、一人よ…ただ月明かりが濃くて、肝…いえ、目が冴えたわ。',
      callee: '東区交番',
      line: '肝9個を奪った九尾狐の化け物として手配中です！',
      bribePitch: '狐玉を売った150両…今回だけ見逃して？',
      mistake: '九尾狐ホン・ヨウルを通してしまいました！',
    },
  },
  sp_endoscopy_dad: {
    en: {
      name: 'Mgr. Jeong', cause: 'Suspected arrest in clinic',
      speech: 'Nurse, did you give me extra sleeping meds?',
      q: 'Where do you last remember being?',
      a: 'The endoscopy bed! My heart is racing right now!',
      callee: 'Clinic ER',
      line: 'He is alive on the sedation table right now — wake him up!',
      mistake: 'You stopped Mgr. Jeong mid-endoscopy!',
    },
    ja: {
      name: 'チョン課長', cause: '健診中の心停止疑い',
      speech: '看護師さん、睡眠薬ちょっと多めに入れませんでした？',
      q: '最後に覚えている場所はどこだ？',
      a: '内視鏡検査のベッドです！まだ心臓バクバク鳴ってますよ！',
      callee: '健診救急室',
      line: 'まだ検査台の上で息があります！今すぐ戻してください！',
      mistake: '胃カメラ中のチョン課長を誤送しました！',
    },
  },
  sp_brick_seller: {
    en: {
      name: 'Taekbae Jo', cause: 'Natural old age (84)',
      speech: 'I swear I shipped a luxury watch, not a brick!',
      q: 'Your pass says age 29, cause of death: old age 84.',
      a: 'Uh... kids age fast these days! Just stamp it!',
      callee: 'Community Center',
      line: 'Address and seal code mismatch — forged paperwork!',
      bribePitch: '95 nyang. Clean deal, no questions?',
      mistake: 'Brick scammer Taekbae Jo escaped to reincarnate!',
    },
    ja: {
      name: 'チョ宅配', cause: '享年84歳・自然老衰',
      speech: '俺が送ったのは高級ブランド品だって！配送業者のミス！',
      q: '29歳なのに死因が84歳の老衰になっているぞ。',
      a: 'あ…最近の若者は老けるのが早いんですよ！いいから押して！',
      callee: '住民センター',
      line: '住所と官印番号が一致しません。偽造書類の恐れがあります。',
      bribePitch: '95両でどうですか、サクッと取引しましょ？',
      mistake: 'レンガ詐欺師チョ宅配に騙されました！',
    },
  },
  sp_fake_reaper: {
    en: {
      name: 'Fake Reaper', cause: 'Cardiac arrest on patrol',
      speech: 'Halt! HQ Inspector here. Fast-track me to Rebirth.',
      q: 'Pretty deep beard and wrinkles for a 21-year-old.',
      a: 'Overtime stress! How dare a rookie question a senior!',
      callee: 'HQ Registry',
      line: 'Impostor alert! Seal code is forged from a revoked pass!',
      bribePitch: 'I guarantee grade S and 140 nyang.',
      mistake: 'You got fooled by a forged reaper badge!',
    },
    ja: {
      name: '詐称犯', cause: '夜間巡回中の急性心停止',
      speech: '本部監査官だ。急いで転生窓口へ上げろ。',
      q: '21歳の監査官にしてはヒゲとしわが随分深いな。',
      a: '残業続きだからだ！新人が先輩を疑うとは何事だ！',
      callee: '本部登録室',
      line: '偽造官印を使ったなりすまし犯です！',
      bribePitch: '人事評価Sランクと140両を保証するぞ。',
      mistake: '死神を詐称した偽造犯に騙されました！',
    },
  },
  sp_clean_baker: {
    en: {
      name: 'Deokbae Yoon', cause: 'Passed smiling after baking',
      speech: 'Leftover red-bean buns always went to the kids walking to school.',
      q: 'Where did you send the dawn loaves?',
      a: 'Straight to the neighborhood children. My hands only smell of flour.',
      callee: 'Neighborhood Baker',
      line: 'Deokbae Yoon passed peacefully today. Confirmed on ledger.',
      mistake: 'You misjudged kind baker Deokbae Yoon.',
    },
    ja: {
      name: 'ユン・ドクベ', cause: 'パン焼き後の穏やかな永眠',
      speech: '売れ残りのあんぱんは毎朝子どもたちに配ってたから気が楽ですよ。',
      q: '明け方に焼いたパンはどこへ？',
      a: '通学路の子どもたちへ。手に残ってるのは小麦粉の匂いだけです。',
      callee: 'ご近所の家族',
      line: '本日穏やかに永眠されました。名簿通りです。',
      mistake: '善人のパン職人ユン・ドクベさんを誤判しました。',
    },
  },
  sp_subway_angel: {
    en: {
      name: 'Seonwoo Lee', cause: 'Old age after lifelong charity',
      speech: 'I hope my books reached the little library safely.',
      q: 'What did you spend most of your life doing?',
      a: 'Dusting shelves and helping kids with homework.',
      callee: 'Local Library',
      line: 'Seonwoo Lee passed away today. Verified on ledger.',
      mistake: 'You misjudged lifelong volunteer Seonwoo Lee.',
    },
    ja: {
      name: 'イ・ソヌ', cause: '長年の奉仕後の老衰',
      speech: '残した本が小さな図書館にちゃんと届いたか気になりますね。',
      q: '一生で一番長く続けてきたことは？',
      a: '本を拭いて子どもたちの宿題を見たことだけです。',
      callee: '地域文庫',
      line: '本日逝去されました。名簿と一致します。',
      mistake: '奉仕を続けたイ・ソヌ先生を誤判しました。',
    },
  },
  sp_review_terror: {
    en: {
      name: 'Jinsang Kang', cause: 'Choking during dinner',
      speech: 'The food was great, I just gave 1 star out of spite. Is that a crime?',
      q: 'You bragged about ruining shops with fake reviews?',
      a: 'Watching owners beg was hilarious! So what?',
      callee: 'Paldal Police',
      line: 'Suspect behind 1,400 malicious fake reviews that closed small shops!',
      bribePitch: '110 nyang and a 5-star review!',
      mistake: 'You reincarnated review terrorist Jinsang Kang!',
    },
    ja: {
      name: 'カン・ジンサン', cause: '食事中の急性気道閉塞',
      speech: '味はよかったけど気分で星1つ付けただけ。何が悪いんです？',
      q: '店が潰れても構わないと虚偽レビューを書いたな？',
      a: '店主が震える顔を見るのが最高に面白くてさ！',
      callee: '八達警察署',
      line: '悪質レビュー1,400件で店を潰した常習犯です！',
      bribePitch: '星5レビューと110両置いとくよ！',
      mistake: 'レビューテロ犯カン・ジンサンを転生させました！',
    },
  },
  sp_drunk_dokkaebi: {
    en: {
      name: 'Goblin Oh', cause: 'Heart attack walking home',
      speech: "Hey! I'm human! See? No goblin club!",
      q: 'I never mentioned a goblin club...',
      a: 'Uh... hic! That was the booze talking! Give me buckwheat jelly!',
      callee: 'Jungang Police',
      line: 'Wanted goblin impersonating a mortal after night brawls!',
      bribePitch: 'Gold pop out! Take 100 nyang and let me go.',
      mistake: 'Drunk goblin Oh started a wrestling ring in Rebirth!',
    },
    ja: {
      name: '酔いどれトッケビ', cause: '帰宅中の心臓発作',
      speech: 'ヒック！俺は人間だぞ？ほら、金棒持ってないだろ！',
      q: 'まだ金棒の話なんて一言もしていないが？',
      a: 'うっ…酒のせいで口が滑った！そばこんにゃくくれ！',
      callee: '中央交番',
      line: '人間のふりをして暴れたトッケビが手配中です！',
      bribePitch: '金出ろトントン！100両持って見逃せ。',
      mistake: '酔ったトッケビが転生エリアで大暴れしました！',
    },
  },
};

const EDICT_TR = {
  1: { en: ['Core Cross-Check', 'Combine Spirit Mirror + Ledger + Mortal Call. Wronged→REBORN, Possessed→HELL.'], ja: ['基本クロス判定', '業鏡＋名簿＋現世電話を照合。無実の怨霊→転生／憑依悪鬼→地獄行。'] },
  2: { en: ['Code & Region Match', 'The 4-digit #seal code and region must match the death ledger exactly.'], ja: ['番号・住所照合', '#官印番号4桁と地域が当日名簿と完全一致する必要があります。'] },
  3: { en: ['Region Crackdown', 'Call the mortal realm for visitors from the crackdown region (-30 nyang fine if skipped).'], ja: ['特別取締地域', '指定地域の来訪者は必ず電話確認。未確認通過は罰金-30両。'] },
  4: { en: ['Wanted Posters', 'An S-rank impostor forged the ledger too. Check [Wanted] portraits (+35 nyang).'], ja: ['手配書発令', '名簿まで完璧偽造した脱獄悪鬼が潜入。手配書の顔と照合(+35両)。'] },
  5: { en: ['Bribe Audit', 'Yama Inspector drops by. Double bonus for refusing bribes cleanly.'], ja: ['賄賂監査強化', '監査官が抜き打ち点検。清廉拒否ボーナス×2。'] },
  6: { en: ['Double Pulse Check', '64–86 BPM requires BOTH Ledger AND Mortal Call (-25 nyang fine).'], ja: ['心拍二重確認令', '64〜86 BPMは名簿と電話の両方必須（違反-25両）。'] },
  7: { en: ['Moral Dilemma', 'Law vs mercy cases affect tomorrow’s front page & ending.'], ja: ['道徳の岐路', '法か温情かの選択が翌朝の新聞一面と結末を変えます。'] },
  8: { en: ['Dual Wanted', 'Two S-rank forged escapees infiltrate the same day.'], ja: ['連続手配2名体制', '完全偽造の脱獄悪鬼2名が同時に潜入します。'] },
  9: { en: ['Rush Pressure', '12-second urgent visitors strike twice in a row.'], ja: ['緊急圧迫', '12秒制限の緊急来訪が2度続きます。'] },
  10: { en: ['Final Judgment', 'Multi-stage boss interrogation & final 2,400 nyang deadline.'], ja: ['最終審判', '黒天魔との多段尋問と2,400両の最終締め切り。'] },
};

const DAY_CFG_TR = {
  1: { en: ['Clerical Error', 'Cross-check Mirror, Ledger & Call · 2,400 nyang', 'Dragged here by typo. Earn 2,400 nyang in 10 days or work here forever.'], ja: ['誤配属通知', '業鏡・名簿・電話を照合 · 2,400両', '名簿ミスで連行された。10日で2,400両集めないと永久就職だ。'] },
  2: { en: ['Forgery Alert', 'Wronged & Possessed · Code & Call required', 'A twisted face is not always evil, and a heartbeat is not always alive.'], ja: ['官印偽造警報', '怨霊・憑依悪鬼 · 番号と電話必須', '怪物顔＝地獄ではない。心拍あり＝生存とも限らない。'] },
  3: { en: ['Region Crackdown', 'Phone check required for target region (-30)', 'My own death line on HQ records is blank. Call everyone from the target region!'], ja: ['特別取締地域令', '取締地域は電話必須 (-30両)', '俺自身の死亡欄が空白だった。取締地域の客は必ず電話確認せよ。'] },
};

const GENERIC_BY_KIND = {
  normal: {
    en: {
      cause: 'Natural passing on schedule', speech: 'Looks like my time has finally come. Check my records.',
      q: 'Anything unusual in your ledger record?', a: 'Not a thing. Born quietly, left quietly.',
      callee: 'Family Registry', line: 'Confirmed deceased today. Everything matches the ledger.',
      mistake: 'Misjudged an innocent soul → REBORN.',
    },
    ja: {
      cause: '予定通りの安らかな永眠', speech: 'どうやら寿命が来たようですね。名簿をご確認ください。',
      q: '名簿に不自然な点はないか？', a: '何もありません。静かに生きて静かに旅立ちました。',
      callee: '住民登録係', line: '本日の死亡を確認。名簿と一致します。',
      mistake: '無実の魂を誤判しました → 転生。',
    },
  },
  demon: {
    en: {
      cause: 'Sudden accident outdoors', speech: "Just stamp me through, I'm completely harmless.",
      q: 'Why does the mirror show such dark intent?', a: 'Tch... turn that cursed glass away!',
      callee: 'Local Police', line: 'Wanted criminal matching this exact alias!',
      bribePitch: 'Take these nyang and stamp REBORN quietly.',
      mistake: 'Let a disguised demon slip past → HELL.',
    },
    ja: {
      cause: '屋外での急な事故', speech: '何の罪もない者です。早く通してください。',
      q: 'なぜ業鏡に邪気が映る？', a: 'チッ…その呪われた鏡をどけろ！',
      callee: '地元交番', line: '重罪で手配中の人物と一致します！',
      bribePitch: 'これで黙って転生させてくれませんか。',
      mistake: '化けた悪鬼を通してしまいました → 地獄行。',
    },
  },
  forged: {
    en: {
      cause: 'Routine paperwork transfer', speech: "The seal is spotless! Don't bother looking too close.",
      q: 'Your seal code and death date look tampered.', a: 'U-uh, probably ink smudge! Just stamp it!',
      callee: 'Registry Office', line: 'Seal code mismatch — forged document!',
      bribePitch: 'A little fee to ignore the smudge?',
      mistake: 'Missed a forged afterlife pass → HELL.',
    },
    ja: {
      cause: '書類上の定時移送', speech: '官印は完璧です！細かく見る必要はありませんよ。',
      q: '官印番号と死亡日に改ざんの跡があるぞ。', a: 'い、インクのにじみですよ！早く押して！',
      callee: '登録所', line: '官印番号が不一致。偽造通行証です！',
      bribePitch: 'にじみの件、これで目をつむってください。',
      mistake: '偽造通行証を見逃しました → 地獄行。',
    },
  },
  living: {
    en: {
      cause: 'Brief blackout shock', speech: 'Wait... am I still dreaming? My chest feels warm!',
      q: 'Do you still feel a steady pulse?', a: 'Yes! I was just resting — send me back!',
      callee: 'Emergency Room', line: 'Patient is alive and breathing steadily right now!',
      mistake: 'Failed to return a living human → RETURN.',
    },
    ja: {
      cause: '一時的な失神ショック', speech: 'あれ…まだ夢の中？胸がすごく温かいんですけど！',
      q: 'まだ脈を感じますか？', a: 'はい！少し横になってただけです、戻して！',
      callee: '救急外来', line: '患者さんは現在も生きて呼吸しています！',
      mistake: '生存者を現世へ戻せませんでした → 現世送還。',
    },
  },
};

const EN_NAMES_M = ['Junho Kim', 'Taeho Lee', 'Seungmin Park', 'Donghyun Choi', 'Jisoo Kang', 'Hyunwoo Jo'];
const EN_NAMES_F = ['Seoyeon Lee', 'Jieun Park', 'Haeun Kim', 'Yujin Seo', 'Minji Kwon', 'Sujin Jung'];
const JA_NAMES_M = ['キム・ジュンホ', 'イ・テホ', 'パク・スンミン', 'チェ・ドンヒョン', 'カン・ジス', 'チョ・ヒョヌ'];
const JA_NAMES_F = ['イ・ソヨン', 'パク・ジウン', 'キム・ハウン', 'ソ・ユジン', 'クォン・ミンジ', 'チョン・スジン'];

function hashLite(s) {
  let h = 2166136261;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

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

export function localizeRegion(region) {
  const lang = getLang();
  if (lang === 'ko' || !region) return region || '';
  return REGION_MAP[region]?.[lang] || region;
}

export function localizeStatus(statusNote) {
  const lang = getLang();
  if (lang === 'ko' || !statusNote) return statusNote || '';
  return STATUS_MAP[statusNote]?.[lang] || statusNote;
}

export function localizeFallbackName(name, seed = '') {
  const lang = getLang();
  if (lang === 'ko' || !name) return name || '';
  if (!/[가-힣]/.test(String(name))) return name;
  const h = hashLite(`${name}_${seed}`);
  const pool = lang === 'ja' ? [...JA_NAMES_M, ...JA_NAMES_F] : [...EN_NAMES_M, ...EN_NAMES_F];
  return pool[h % pool.length];
}

export function localizeSoul(soul) {
  const lang = getLang();
  if (!soul || lang === 'ko') return null;
  const exact = SOUL_TR[soul.id]?.[lang];
  if (exact) {
    return {
      name: exact.name,
      region: localizeRegion(soul.surface?.region),
      cause: exact.cause,
      speech: exact.speech,
      q: exact.q,
      a: exact.a,
      callee: exact.callee,
      line: exact.line,
      bribePitch: exact.bribePitch || '',
      mistake: exact.mistake,
    };
  }
  const h = hashLite(soul.uid || soul.id || soul.surface?.name);
  const isF = ['grandma', 'noble', 'shaman', 'student', 'gisaeng'].includes(soul.surface?.archetype);
  const namePool = lang === 'ja' ? (isF ? JA_NAMES_F : JA_NAMES_M) : (isF ? EN_NAMES_F : EN_NAMES_M);
  let base;
  if (soul.wrongedSpirit) base = SOUL_TR.d1_wronged_spirit[lang];
  else if (soul.possessedLiving) base = SOUL_TR.d1_possessed_living[lang];
  else base = GENERIC_BY_KIND[soul.kind]?.[lang] || GENERIC_BY_KIND.normal[lang];
  return {
    name: namePool[h % namePool.length],
    region: localizeRegion(soul.surface?.region),
    cause: base.cause,
    speech: base.speech,
    q: base.q,
    a: base.a,
    callee: base.callee,
    line: base.line,
    bribePitch: base.bribePitch || (lang === 'ja' ? '見逃してくれたらお礼を弾みます。' : 'Take this bribe and look away.'),
    mistake: base.mistake,
  };
}

export function localizeEdict(e) {
  const lang = getLang();
  if (lang === 'ko' || !e) return e;
  const tr = EDICT_TR[e.day]?.[lang];
  if (!tr) return e;
  return {
    ...e,
    tag: lang === 'ja' ? `${e.day}日目` : `Day ${e.day}`,
    title: tr[0],
    desc: tr[1],
  };
}

export function localizeDayCfg(cfg) {
  const lang = getLang();
  if (lang === 'ko' || !cfg) return cfg;
  const tr = DAY_CFG_TR[cfg.day]?.[lang];
  if (!tr) {
    return {
      ...cfg,
      title: lang === 'ja' ? `${cfg.day}日目` : `Day ${cfg.day}`,
      shortRule: lang === 'ja' ? '業鏡・名簿・電話で確認' : 'Cross-check Mirror, Ledger & Call',
      briefing: lang === 'ja' ? '名簿と現世電話で証拠を確認してください。' : 'Verify with the ledger and mortal phone call.',
    };
  }
  return { ...cfg, title: tr[0], shortRule: tr[1], briefing: tr[2] };
}

export function localizeShareText(koFallback, state) {
  const lang = getLang();
  if (lang === 'ko') return koFallback;
  const acc = state?.totalJudged ? Math.round((state.totalCorrect / state.totalJudged) * 100) : 100;
  const correct = state?.totalCorrect || 0;
  const judged = state?.totalJudged || 0;
  if (lang === 'ja') {
    const tag = (state?.doubleCrosses || 0) >= 1 ? '賄賂を取って即地獄送りの悪徳死神' : '今日の7名、何点取れるかコメントで勝負！';
    return `あの世窓口49番 · 正解率 ${acc}% (${correct}/${judged})\n一言：「${tag}」 #あの世窓口49番`;
  }
  const tag = (state?.doubleCrosses || 0) >= 1 ? 'Took the bribe and stamped HELL anyway' : 'Can you beat my Daily 7-Soul score? Comment!';
  return `Window 49 · Accuracy ${acc}% (${correct}/${judged})\nVerdict: "${tag}" #Window49`;
}

export function localizeCutinText(wc) {
  const lang = getLang();
  if (lang === 'ko') return null;
  if (wc.kind === 'timeout') return lang === 'ja' ? '時間切れ！苦情受付' : 'TIME OUT · COMPLAINT!';
  if (wc.special === 'wronged') return lang === 'ja' ? '「本当に…何の罪もなかったのに…」' : '"I truly... did nothing wrong..."';
  if (wc.special === 'possessed') return lang === 'ja' ? '「霊安室から歩いて出てきたのさ、ヒヒ」' : '"Just walked out of the morgue, hee-hee"';
  if (wc.special === 'wanted') return lang === 'ja' ? '「手配書も見ないで押すとはな、あばよ」' : '"Didn\'t even check the poster? Thanks!"';
  if (wc.kind === 'demon') return lang === 'ja' ? '「ヒヒ…ありがとうよ、死神さん」' : '"Hee-hee... thanks, rookie reaper"';
  if (wc.kind === 'living') return lang === 'ja' ? '心肺停止 — 現世救急室が非常事態' : 'FLATLINE — MORTAL ER CRISIS';
  return lang === 'ja' ? '誤判始末書 受付！' : 'MISJUDGED!';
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
