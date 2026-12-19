/* 여러 명 궁합(무리 궁합, 2026-11-25) — 3~6명의 사주를 함께 놓고 무리 안의 흐름을 본다. 표시 전용
   · 두 사람 계산은 compat-pair.js(PairCompat.evaluate, 2판 6항목·대칭 총점)를 모든 두 사람 조합에 그대로 돌려 읽기만 한다.
     엔진(engine.js)·두 사람 궁합 계산식은 바꾸지 않는다.
   · ① 관계 지도: 모든 쌍의 총점 → 선 굵기·색, 잘 맞물리는 쌍·맞춰 갈 곳이 많은 쌍
     ② 기운 방향: 두 사람 궁합의 십성 묶음(tenGods: 상대 원국 세력 비율 share × 작용값 value)으로
        인성(받쳐 줌)·식상(표현을 끌어냄)·관성(중심을 잡아 줌 / 압박으로 느껴짐)을 화살표로
     ③ 무리 오행 균형: 각자의 오행 세력(ch.weights.pct)을 평균해 무리에 적은·많은 기운과 그 기운을 채우는 사람
     ④ 중재자: 맞춰 갈 곳이 많은 두 사람 모두와 잘 맞는 사람
     ⑤ 함께 좋은 시기: 각자의 월운 흐름 점수(engine wolun → combined, 엔진 값 그대로)를 겹쳐 함께 움직이기 좋은 달·예민해지기 쉬운 달
        등급은 luck-grade.js(좋음·무난·조심), 달의 오행은 luck-element-theme.js mainEl
   · 문구 원칙: "안 맞는 사람"이라고 단정하지 않는다. 맞물리는 방식과 대하는 요령을 쉬운 말로 쓴다.
   · 스위치: MANTRA_FLAGS.groupCompat(기본 꺼짐, 관리자 /api/luck-flags groupCompat)
   브라우저: window.GroupCompat · Node: module.exports */
(function (G) {
  'use strict';
  const VERSION = 'group-compat-2026-12-16b';
  const MIN = 3, MAX = 6;
  const EL_K = ['목', '화', '토', '금', '수'], EL_H = ['木', '火', '土', '金', '水'];
  const elN = e => `${EL_K[e]}(${EL_H[e]})`;
  // 쌍 총점 구간(두 사람 궁합 총점 0~100). 이름은 단정하지 않는 말로만 쓴다
  const BAND = { good: 72, care: 58 };
  const bandOf = s => s >= BAND.good ? 'good' : s < BAND.care ? 'care' : 'mid';
  const BAND_NAME = { good: '잘 맞물리는 사이', mid: '무난하게 맞춰 가는 사이', care: '서로 맞춰 갈 곳이 많은 사이' };
  // 기운 방향 기준: 기여(share × value) 크기. tests/compat-group-sim.cjs 가 무작위 무리에서 화살표 수가 지나치게 많거나 적지 않은지 본다
  // 무작위 두 사람 쌍에서 종류별로 위쪽 약 10~13%만 화살표가 되도록 맞춘 기준(2026-11-25)
  const ARROW = { support: 0.15, spark: 0.09, anchor: 0.07, pressure: 0.09, pressureShare: 0.18, cap: 2 };   // cap: 지도에는 사람 수 + cap 개까지만(나머지는 목록에서 펼쳐 보기)
  const ARROW_KIND = {
    support: { g: 4, label: '받쳐 줌', line: (x, y) => `${x}${pick(x, '은', '는')} ${y}의 마음을 받쳐 주는 쪽이에요. 힘들 때 기대기 좋은 사람이에요.`, tip: (x, y) => `${y}${pick(y, '이', '가')} 기대는 만큼 스스로 할 일도 정해 두면, 받는 도움이 성장으로 이어져요.` },
    spark: { g: 1, label: '표현을 끌어냄', line: (x, y) => `${x}${pick(x, '은', '는')} ${y}의 말과 행동을 끌어내는 쪽이에요. 같이 있으면 ${y}${pick(y, '이', '가')} 더 활발해져요.`, tip: (x, y) => `아이디어는 함께 내되, 끝맺는 일정은 한 사람이 챙기세요.` },
    anchor: { g: 3, label: '중심을 잡아 줌', line: (x, y) => `${x}${pick(x, '은', '는')} ${y}에게 기준과 방향을 잡아 주는 쪽이에요.`, tip: (x, y) => `${x}의 기준은 짧고 분명하게 전할수록 ${y}에게 힘이 돼요.` },
    pressure: { g: 3, label: '압박으로 느껴지기 쉬움', line: (x, y) => `${x}의 기준과 말이 ${y}에게는 압박으로 느껴지기 쉬워요. 뜻은 좋아도 받아들이는 쪽이 무겁게 느낄 수 있어요.`, tip: (x, y) => `${x}${pick(x, '은', '는')} 지적을 짧게 하고, 기대하는 것을 미리 말로 정해 두면 ${y}${pick(y, '이', '가')} 훨씬 편해져요.` },
  };
  // 무리 오행 균형: 다섯 기운 평균 20% 기준
  const BAL = { lack: 12, over: 30, fill: 22 };
  const EL_FILL = [
    '새 계획을 세우고 앞으로 나아가게 하는 힘',
    '분위기를 띄우고 마음을 표현하게 하는 힘',
    '흩어진 것을 모으고 안정시키는 힘',
    '결정하고 마무리 짓는 힘',
    '한발 물러서 생각하고 정보를 모으는 힘',
  ];
  const EL_OVER = [
    '일을 자꾸 벌이고 서로 앞서가려는 흐름',
    '말과 감정이 빨리 달아오르는 흐름',
    '변화를 미루고 하던 대로만 하려는 흐름',
    '서로 옳고 그름을 따지며 날이 서는 흐름',
    '생각만 많고 결정이 늦어지는 흐름',
  ];
  const EL_LACK_TIP = [
    '새로 시작하는 일은 누가 먼저 꺼낼지 정해 두세요.',
    '서로 칭찬하고 마음을 말로 표현하는 시간을 일부러 만들어 보세요.',
    '일정과 돈 관리 같은 기본 규칙을 함께 정해 두면 흔들림이 줄어요.',
    '결정할 날짜를 미리 정해 두고, 마감은 한 사람이 챙기세요.',
    '중요한 일은 하루 묵혔다가 정보를 모은 뒤 결정해 보세요.',
  ];
  const REL_TIP = {
    lover: '두 사람만의 시간과 무리 전체의 시간을 따로 정해 두면 서운함이 줄어요.',
    work: '역할과 결정 순서를 문서로 정해 두면, 맞물리는 쌍의 장점은 살고 부딪침은 줄어요.',
    friend: '모일 때마다 같은 사람이 맞춰 주지 않도록, 약속 정하는 사람을 돌아가며 맡아 보세요.',
    family: '가까운 만큼 말투를 조심하고, 돌봄과 간섭의 선을 가족끼리 한 번 이야기해 두세요.',
  };
  const ROLES = { '': '', parent: '부모', child: '자녀', spouse: '배우자', sibling: '형제·자매', grand: '조부모', grandchild: '손주', relative: '친척' };

  function jong(w) { const s = String(w), c = s.charCodeAt(s.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; }
  function pick(w, a, b) { return jong(w) ? a : b; }
  const r1 = v => Math.round(v * 10) / 10;
  // 이름이 '나'일 때 '나가'는 '내가'로(문장을 만든 뒤 한 번에 고친다)
  const fixMe = t => typeof t === 'string' ? t.replace(/(^|[\s·(])나가 /g, '$1내가 ') : t;
  const fixAll = a => a.map(fixMe);
  // 2026-12-16 나이 거르기: 19세 미만이 낀 두 사람은 돈·일·살림 같은 어른 문장 대신 아이에 맞는 문장(십성 판단은 그대로)
  const MINOR_AGE = 19;
  const tp = n => n + pick(n, '은', '는'), sj = n => n + pick(n, '이', '가'), ob = n => n + pick(n, '을', '를'), wa = n => n + pick(n, '과', '와');
  const KID = {
    // 아이가 주는 쪽(아이 → 어른)
    fromKid: {
      good: [(y, m) => `${tp(y)} ${m}에게 든든한 같은 편이 되어 주는 아이예요. 함께 있으면 서로 편을 들어 줘요.`,
        (y, m) => `${tp(y)} ${m}에게서 웃음과 대화를 끌어내는 아이예요. 같이 있으면 집 안에 활기가 돌아요.`,
        (y, m) => `${tp(y)} ${m}에게 생활을 차근차근 챙기게 만드는 아이예요. 아이를 위해 계획을 세우면서 생활이 단단해져요.`,
        (y, m) => `${tp(y)} ${m}에게 책임감을 일깨우는 아이예요. 아이를 보며 생활의 중심을 다잡게 돼요.`,
        (y, m) => `${tp(y)} ${m}의 마음을 편하게 해 주는 아이예요. 같이 있으면 마음이 쉬어 가요.`],
      bad: [(y, m) => `가끔은 ${y}의 고집이 ${m}에게 버겁게 느껴질 수 있어요.`,
        (y, m) => `가끔은 ${y}의 말대꾸나 산만함이 ${m}의 기운을 빼기 쉬워요.`,
        (y, m) => `가끔은 ${y}에게 드는 손과 비용이 ${m}에게 부담으로 느껴질 수 있어요.`,
        (y, m) => `가끔은 ${y} 걱정이 ${m}에게 마음의 짐이 되기 쉬워요.`,
        (y, m) => `가끔은 ${sj(m)} ${y}에게 마음으로 너무 기대게 될 수 있어요.`] },
    // 아이가 받는 쪽(어른 → 아이, 또는 아이끼리)
    toKid: {
      good: [(y, m) => `${tp(y)} ${m}에게 친구처럼 편하게 어울려 주는 사람이에요.`,
        (y, m) => `${tp(y)} ${m}의 생각과 재능을 끌어내 주는 사람이에요. 같이 있으면 ${sj(m)} 더 표현하게 돼요.`,
        (y, m) => `${tp(y)} ${m}에게 생활 습관과 용돈 관리 같은 현실 감각을 가르쳐 주는 사람이에요.`,
        (y, m) => `${tp(y)} ${m}에게 규칙과 바른 습관을 잡아 주는 사람이에요.`,
        (y, m) => `${tp(y)} ${ob(m)} 감싸 주고 배우게 해 주는 사람이에요.`],
      bad: [(y, m) => `가끔은 ${wa(y)} ${sj(m)} 서로 고집을 꺾지 않아 부딪치기 쉬워요.`,
        (y, m) => `가끔은 ${y}의 말이 많아 ${sj(m)} 지치거나 흘려듣기 쉬워요.`,
        (y, m) => `가끔은 ${sj(y)} 성적·결과를 따지는 모습이 ${m}에게 부담으로 느껴질 수 있어요.`,
        (y, m) => `가끔은 ${y}의 잔소리와 통제가 ${m}에게 압박으로 느껴질 수 있어요.`,
        (y, m) => `가끔은 ${sj(y)} 너무 챙겨 주어 ${sj(m)} 스스로 해 볼 기회를 놓치기 쉬워요.`] },
    tip: ['역할을 나눠 맡기고, 아이가 이겨 보는 경험도 갖게 해 주세요.', '아이 이야기를 끝까지 들어 준 뒤, 하고 싶은 말은 한 가지씩만 해 주세요.',
      '성적·돈 이야기는 짧게 하고, 칭찬은 결과보다 과정에 해 주세요.', '규칙은 몇 가지만 정하고, 지적은 짧게 해 주세요.', '아이가 혼자 해 볼 일을 정해 두고 기다려 주세요.'],
  };
  function ageOf(ch, Y) { const y = (ch && ch.solar && ch.solar.year) || (ch && ch.input && ch.input.year); return y ? Y - y : 99; }
  // d: compat-pair directionText 결과(from=주는 쪽 이름, to=받는 쪽 이름), kidFrom/kidTo: 각 쪽이 아이인지
  function kidLines(d, kidFrom, kidTo) {
    if (!d) return { help: [], burden: [], advice: [] };
    const T = kidFrom && !kidTo ? KID.fromKid : KID.toKid, y = d.from, m = d.to;
    return { help: d.best ? [fixMe(T.good[d.best.g](y, m))] : [], burden: d.worst ? [fixMe(T.bad[d.worst.g](y, m))] : [], advice: d.worst ? [KID.tip[d.worst.g]] : d.best ? [KID.tip[d.best.g]] : [] };
  }

  // ── 2026-12-16 자세히 보기(사용자 "여러 명 궁합 풀이가 빈약하다 — 더 디테일하게, 글만 주르륵 말고 가독성 있게") ──
  //   계산은 위 결과(쌍 점수·방향 문장·기운 방향·오행 균형)를 다시 읽기만 한다. 새 판정 없음.
  //   ① 무리 성격(가장 많은 기운 → 빛나는 장면·부딪치는 장면, 관계별)
  //   ② 사람별 역할 카드(받는·주는 기운 방향 → 무리 안 역할, 가장 잘 맞는 사람·맞춰 갈 사람과 그 이유, 내가 채우는 기운, 요령)
  //   ③ 두 사람 깊이 보기(양쪽 방향 문장·강점/맞춰 갈 점 칩)
  //   ④ 이럴 땐 이 사람(오행별 상황 → 그 기운이 가장 많은 사람)
  const GROUP_CHAR = [
    { t: '뻗어 가는 무리', v: '새 일을 벌이고 함께 앞으로 나가려는 힘이 센 무리예요.' },
    { t: '달아오르는 무리', v: '모이면 금방 분위기가 뜨거워지고 말과 감정이 많아지는 무리예요.' },
    { t: '버티는 무리', v: '쉽게 흩어지지 않고 하던 것을 지켜 내는 힘이 센 무리예요.' },
    { t: '따지는 무리', v: '기준이 분명하고 옳고 그름을 또렷하게 가리는 무리예요.' },
    { t: '생각 많은 무리', v: '말보다 속으로 재고, 정보를 모은 뒤 움직이는 무리예요.' },
  ];
  // [빛나는 장면, 부딪치는 장면] — 관계 × 무리에 가장 많은 기운
  const SCENE = {
    work: [
      ['새 프로젝트를 띄울 때 아이디어가 쏟아지고 추진력이 붙어요.', '일을 벌이기만 하고 마무리할 사람이 없어 일이 쌓이기 쉬워요.'],
      ['발표·홍보·영업처럼 사람 앞에 나서는 일에서 확 살아나요.', '회의가 감정싸움으로 번지거나, 말만 많고 결론이 늦어지기 쉬워요.'],
      ['마감과 숫자를 지키는 꾸준한 일에서 믿음직해요.', '바꿔야 할 때도 하던 방식을 고집해 변화가 늦어지기 쉬워요.'],
      ['규칙을 세우고 품질을 따지는 일에서 실수가 적어요.', '서로 지적이 날카로워져 분위기가 딱딱해지기 쉬워요.'],
      ['조사·기획·전략처럼 머리를 쓰는 일에서 빛나요.', '고민만 길어지고 결정을 서로 미루기 쉬워요.'],
    ],
    friend: [
      ['같이 새로운 걸 배우거나 여행 계획을 세울 때 제일 신나요.', '서로 자기 계획을 밀다가 약속이 엇갈리기 쉬워요.'],
      ['모이면 웃음이 끊이지 않고, 축하 자리를 잘 만들어요.', '말 한마디에 서운함이 확 번지고 단톡방이 시끄러워지기 쉬워요.'],
      ['오래 가는 모임이에요. 연락이 뜸해도 다시 모이면 그대로예요.', '늘 같은 곳, 같은 얘기만 반복해 지루해지기 쉬워요.'],
      ['약속과 의리를 지키고, 뒤에서 말이 새지 않는 모임이에요.', '돈 계산이나 약속 시간 같은 작은 일로 날이 서기 쉬워요.'],
      ['깊은 고민을 털어놓기 좋은, 속 얘기 하는 모임이에요.', '서로 눈치만 보다 아무도 먼저 연락하지 않아 멀어지기 쉬워요.'],
    ],
    family: [
      ['이사·입학처럼 변화를 함께 헤쳐 갈 때 힘이 모여요.', '저마다 자기 일만 챙겨 집안일이 뒤로 밀리기 쉬워요.'],
      ['명절·생일처럼 모이는 날 집이 환해지고 정이 넘쳐요.', '작은 말투 하나로 언성이 높아지고 감정이 오래 남기 쉬워요.'],
      ['어려운 일이 생겨도 흩어지지 않고 서로를 지켜요.', '서운한 걸 말하지 않고 쌓아 두다 한 번에 터지기 쉬워요.'],
      ['집안 규칙과 역할이 분명해 살림이 반듯해요.', '잘잘못을 따지다 서로 상처 주는 말을 하기 쉬워요.'],
      ['말없이도 서로를 챙기는 조용한 정이 있어요.', '속마음을 말하지 않아 오해가 오래 풀리지 않기 쉬워요.'],
    ],
    lover: [
      ['함께 미래 계획을 세우고 꿈을 키울 때 가장 가까워져요.', '각자 하고 싶은 게 많아 함께하는 시간이 줄기 쉬워요.'],
      ['설렘과 표현이 많아 같이 있으면 즐거워요.', '질투와 서운함이 쉽게 달아올라 다툼이 잦기 쉬워요.'],
      ['편하고 안정적인 사이예요. 오래 갈수록 단단해져요.', '익숙함에 기대 표현이 줄고 무뎌지기 쉬워요.'],
      ['서로 선을 지키고 약속을 소중히 여겨요.', '바라는 기준이 높아 서로를 평가하는 말이 늘기 쉬워요.'],
      ['말하지 않아도 마음을 알아채는 깊은 사이예요.', '혼자 생각하고 혼자 결론 내려 거리가 생기기 쉬워요.'],
    ],
  };
  const ROLE_TAG = {
    support: { t: '버팀목', d: '힘들 때 다른 사람이 기대는 사람', tip: '받쳐 주는 만큼 내 쉬는 시간도 챙기세요. 다 들어주다 혼자 지치기 쉬워요.' },
    spark: { t: '분위기 메이커', d: '다른 사람의 말과 행동을 끌어내는 사람', tip: '분위기를 띄우되, 조용한 사람에게도 말할 틈을 남겨 주세요.' },
    anchor: { t: '중심 잡는 사람', d: '방향과 기준을 세워 주는 사람', tip: '기준은 짧게 한 번만 말하고, 고르는 건 상대에게 맡겨 보세요.' },
    pressure: { t: '기준이 센 사람', d: '뜻은 좋은데 말이 무겁게 닿기 쉬운 사람', tip: '조언하기 전에 "도와줄까?"를 먼저 물어보면 말이 훨씬 가볍게 닿아요.' },
    receive: { t: '응원받는 사람', d: '여러 사람에게서 힘을 받는 사람', tip: '받은 도움에 고맙다는 말을 자주 해 주세요. 그 한마디가 무리를 단단하게 해요.' },
    solo: { t: '자기 속도형', d: '무리에 휩쓸리지 않고 제 속도로 가는 사람', tip: '내 속도를 지키되, 큰 결정은 무리에 먼저 알려 주세요.' },
  };
  const EL_ROLE = ['새 길을 여는 사람', '분위기를 띄우는 사람', '모으고 다지는 사람', '결정하고 마무리하는 사람', '생각하고 정보를 모으는 사람'];
  const SIT = [
    { k: '새로 시작할 일·계획 짜기', why: '앞으로 나아가게 하는 나무 기운이 가장 많아요.' },
    { k: '분위기 띄우기·축하·연락 돌리기', why: '마음을 표현하게 하는 불 기운이 가장 많아요.' },
    { k: '돈·일정·살림 챙기기', why: '모으고 안정시키는 흙 기운이 가장 많아요.' },
    { k: '결정 내리기·마감 챙기기', why: '결정하고 마무리하는 쇠 기운이 가장 많아요.' },
    { k: '정보 찾기·고민 들어주기', why: '한발 물러서 생각하는 물 기운이 가장 많아요.' },
  ];
  // 첫 문장만. 앞 문장에 기대는 '다만 같은 이유로'는 따로 떼어 보이면 어색해 '가끔은'으로
  // 따로 떼면 누가 누구에게 그러는지 알 수 없는 문장은 통째로 다시 쓴다(2026-12-20)
  const ALONE = [
    [/^이미 힘이 넘치는데/, '너무 잘 챙겨 주다 보니, 받는 쪽이 게을러지거나 기대기만 하기 쉬워요.'],
    [/^표현·활동 기운을 눌러/, '챙겨 주는 마음이 커서, 받는 쪽은 하고 싶은 말을 삼키게 될 수 있어요.'],
    [/^그런 기운이 이미 많아서/, '챙겨 주는 말도 받는 쪽에게는 간섭이나 잔소리로 들리기 쉬워요.'],
    [/^비슷한 기운이 이미 많아서/, '둘이 비슷해서, 서로 고집만 세지고 다른 길을 못 볼 수 있어요.'],
    [/^힘이 모자란데 자꾸 쓰게/, '함께 벌이는 일이 많아서, 한쪽이 먼저 지치기 쉬워요.'],
  ];
  const firstSent = t => {
    const s = String(t || '').split(/(?<=[요다]\.)\s+/)[0];
    if (!/^다만 같은 이유로/.test(s)) return s;
    const b = s.replace(/^다만 같은 이유로\s*/, ''), hit = ALONE.find(x => x[0].test(b));
    return hit ? hit[1] : '가끔은 ' + b;
  };
  function buildDetail(P, S, pairs, arrows, balance, rel) {
    const n = P.length;
    const nmOf = i => P[i].name;
    // 쌍에서 '상대 → 나' 방향 문장
    const toMe = (pr, me) => (pr.a === me ? pr.dir.toA : pr.dir.toB) || { help: [], burden: [], advice: [] };
    const fromMe = (pr, me) => (pr.a === me ? pr.dir.toB : pr.dir.toA) || { help: [], burden: [], advice: [] };
    const domE = balance.group.indexOf(Math.max(...balance.group));
    const weakE = balance.group.indexOf(Math.min(...balance.group));
    const sc = (SCENE[rel] || SCENE.friend)[domE];
    const character = { e: domE, weakE, title: GROUP_CHAR[domE].t, vibe: GROUP_CHAR[domE].v, shine: sc[0], clash: sc[1] };
    const lackBy = {}; balance.lack.forEach(l => l.by.forEach(x => { (lackBy[x.i] = lackBy[x.i] || []).push(l.e); }));
    const people = P.map(p => {
      const i = p.i, others = P.filter(q => q.i !== i).map(q => S[i][q.i]);
      const avg = Math.round(others.reduce((s, pr) => s + pr.score, 0) / others.length);
      const out = arrows.filter(a => a.from === i), inn = arrows.filter(a => a.to === i);
      const cnt = k => out.filter(a => a.kind === k).reduce((s, a) => s + 1 + a.strength, 0);
      // 받쳐 줌·표현·중심 중 가장 센 것. 압박만 주는 사람만 '기준이 센 사람'(같은 사람이 받쳐 주기도 하면 좋은 쪽 역할로 읽는다)
      const kinds = ['support', 'spark', 'anchor'].map(k => ({ k, v: cnt(k) })).sort((x, y) => y.v - x.v || ['support', 'spark', 'anchor'].indexOf(x.k) - ['support', 'spark', 'anchor'].indexOf(y.k));
      const role = kinds[0].v > 0 ? kinds[0].k : cnt('pressure') > 0 ? 'pressure' : inn.length >= 2 ? 'receive' : 'solo';
      const each = balance.each[i], topE = each.indexOf(Math.max(...each));
      const other0 = pr => pr.a === i ? pr.b : pr.a;
      const sorted = others.slice().sort((x, y) => y.score - x.score || (P[other0(x)].name < P[other0(y)].name ? -1 : 1));
      const best = sorted[0], worst = others.slice().sort((x, y) => x.score - y.score || (P[other0(x)].name < P[other0(y)].name ? -1 : 1))[0];
      const other = pr => pr.a === i ? pr.b : pr.a;
      const bestLine = firstSent(toMe(best, i).help[0] || fromMe(best, i).help[0]);
      const hasCare = worst !== best && worst.score < BAND.good;
      const careLine = hasCare ? firstSent(toMe(worst, i).burden[0] || fromMe(worst, i).burden[0]) : '';
      const tip = (hasCare && (toMe(worst, i).advice[0] || fromMe(worst, i).advice[0])) || ROLE_TAG[role].tip;
      return { i, avg, band: bandOf(avg), role, roleT: ROLE_TAG[role].t, roleD: ROLE_TAG[role].d, elRole: EL_ROLE[topE], topE,
        fills: (lackBy[i] || []).map(e => elN(e)),
        best: { with: other(best), score: best.score, line: fixMe(bestLine) },
        care: hasCare ? { with: other(worst), score: worst.score, line: fixMe(careLine) } : null,
        gives: out.length, gets: inn.length, tip: fixMe(tip) };
    });
    const sit = SIT.map((s, e) => {
      let bi = -1, bv = -1; P.forEach(p => { const v = balance.each[p.i][e]; if (v > bv || (v === bv && P[bi] && p.name < P[bi].name)) { bv = v; bi = p.i; } });
      return { e, k: s.k, by: bv >= BAL.fill ? bi : -1, pct: bv, why: s.why };
    });
    return { character, people, sit };
  }

  // 화면(상세풀이·만세력 공용). esc 는 부르는 쪽 것을 쓴다. months: 같은 무리의 달 흐름(있으면 사람별 좋은 달 칩)
  const EL_DOT = ['#3FAE6E', '#E0604F', '#D6A532', '#9AA3B2', '#4F7FD6'];
  function detailHtml(V, opt) {
    opt = opt || {};
    const D = V && V.detail; if (!D) return '';
    const esc = opt.esc || (s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const P = V.people, nm = i => esc(P[i].name), MO = opt.months;
    const C = D.character;
    const charCard = `<div class="gd-card gd-char"><div class="gd-h"><span class="gd-k">무리 성격</span><b class="gd-t" style="color:${EL_DOT[C.e]}">${esc(C.title)}</b></div>
      <p class="gd-lead">${esc(C.vibe)}</p>
      <div class="gd-chips"><span class="gd-chip" style="border-color:${EL_DOT[C.e]}">가장 많은 기운 <b>${elN(C.e)}</b></span><span class="gd-chip" style="border-color:${EL_DOT[C.weakE]}">가장 적은 기운 <b>${elN(C.weakE)}</b></span></div>
      <div class="gd-two"><div class="gd-row good"><span class="gd-lab">이럴 때 빛나요</span><p>${esc(C.shine)}</p></div><div class="gd-row care"><span class="gd-lab">이럴 때 부딪쳐요</span><p>${esc(C.clash)}</p></div></div></div>`;
    const goodMonths = i => MO && MO.rows ? MO.rows.filter(r => r.vals.some(v => v.i === i && v.g === 'good')).slice(0, 3).map(r => r.label) : [];
    const pcards = D.people.map(x => {
      const gm = goodMonths(x.i);
      return `<article class="gd-p">
        <div class="gd-ph"><b style="border-left-color:${EL_DOT[x.topE]}">${nm(x.i)}</b><span class="gd-tag">${esc(x.roleT)}</span><span class="gd-avg ${x.band}">무리 안 평균 ${x.avg}점</span></div>
        <p class="gd-role">${esc(x.roleD)} · ${esc(x.elRole)}</p>
        <ul class="gd-l">
          <li class="good"><span class="gd-lab">잘 맞는 사람</span><b>${nm(x.best.with)}</b> <span class="gd-sc">${x.best.score}점</span>${x.best.line ? `<p>${esc(x.best.line)}</p>` : ''}</li>
          ${x.care ? `<li class="care"><span class="gd-lab">맞춰 갈 사람</span><b>${nm(x.care.with)}</b> <span class="gd-sc">${x.care.score}점</span>${x.care.line ? `<p>${esc(x.care.line)}</p>` : ''}</li>` : ''}
          ${x.fills.length ? `<li class="fill"><span class="gd-lab">내가 채우는 기운</span>무리에 적은 <b>${x.fills.join('·')}</b> 기운을 가장 많이 가졌어요.</li>` : ''}
          ${gm.length ? `<li class="mon"><span class="gd-lab">내 흐름이 좋은 달</span>${gm.map(m => `<span class="gd-mc">${esc(m)}</span>`).join('')}</li>` : ''}
        </ul>
        <p class="gd-tip"><b>이렇게 해 보세요</b> ${esc(x.tip)}</p></article>`;
    }).join('');
    const peopleCard = `<div class="gd-card"><div class="gd-h"><span class="gd-k">사람별 역할</span><b class="gd-t">이 무리에서 각자 맡는 자리</b></div><div class="gd-ps">${pcards}</div></div>`;
    const sitCard = `<div class="gd-card"><div class="gd-h"><span class="gd-k">이럴 땐 이 사람</span><b class="gd-t">상황별로 맡기면 좋은 사람</b></div><ul class="gd-sit">${D.sit.map(s => `<li><span class="gd-dot" style="background:${EL_DOT[s.e]}"></span><span class="gd-sk">${esc(s.k)}</span>${s.by >= 0 ? `<b>${nm(s.by)}</b><span class="gd-why">${esc(s.why)}</span>` : `<b class="gd-none">돌아가며</b><span class="gd-why">이 기운이 두드러진 사람이 없어요. 한 사람에게 몰리지 않게 번갈아 맡아 보세요.</span>`}</li>`).join('')}</ul></div>`;
    return charCard + peopleCard + sitCard;
  }
  // 두 사람 깊이 보기 카드(양쪽 방향). side: 'good' | 'care'
  function pairHtml(V, p, side, opt) {
    opt = opt || {};
    const esc = opt.esc || (s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    // 강점·맞춰 갈 점 칩은 쉬운 말(상세풀이 화면엔 PairCompat 이 없어 같은 표를 여기 둔다)
    const PL = Object.assign({ yong: '서로 부족한 기운을 채워 주는 점', dayStem: '타고난 성향', dayBranch: '속마음과 생활 리듬', harmony: '두 사람 사주 전체의 어울림', tenGod: '서로 맡아 주는 역할', relation: '이 관계에서 기대하는 역할' }, (G.PairCompat && G.PairCompat.PART_PLAIN) || {});
    const P = V.people, A = esc(P[p.a].name), B = esc(P[p.b].name), d = p.dir || {};
    const pickL = x => firstSent(side === 'good' ? (x && x.help[0]) : (x && (x.burden[0] || x.help[0])));
    const ba = pickL(d.toA), ab = pickL(d.toB), adv = side === 'good' ? '' : ((d.toA && d.toA.advice[0]) || (d.toB && d.toB.advice[0]) || '');   // 요령은 맞춰 갈 쌍에만(잘 맞는 쌍마다 같은 요령이 되풀이되던 것)
    const lab = k => PL[k] || '';
    return `<article class="gd-pair ${p.band === 'good' ? 'good' : p.band === 'care' ? 'care' : 'mid'}">
      <div class="gd-ph"><b>${A} · ${B}</b><span class="gd-sc big">${p.score}점</span><span class="gd-avg ${p.band}">${esc(p.bandName)}</span></div>
      <div class="gd-chips">${p.best && lab(p.best.key) ? `<span class="gd-chip good">강점 · ${esc(lab(p.best.key))}</span>` : ''}${p.worst && lab(p.worst.key) && (!p.best || p.worst.key !== p.best.key) ? `<span class="gd-chip care">맞춰 갈 점 · ${esc(lab(p.worst.key))}</span>` : ''}</div>
      <ul class="gd-dir">${ab ? `<li><span class="gd-arr">${A} → ${B}</span><p>${esc(fixMe(ab))}</p></li>` : ''}${ba ? `<li><span class="gd-arr">${B} → ${A}</span><p>${esc(fixMe(ba))}</p></li>` : ''}</ul>
      ${adv ? `<p class="gd-tip"><b>이렇게 해 보세요</b> ${esc(adv)}</p>` : ''}</article>`;
  }
  const DETAIL_CSS = '.gd-card{border:1px solid rgba(127,127,127,.28);border-radius:14px;padding:14px 14px 12px;margin:12px 0;background:rgba(127,127,127,.05)}'
    + '.gd-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 8px}.gd-k{font-size:.74rem;font-weight:800;letter-spacing:.06em;opacity:.65}.gd-t{font-size:1.06rem;font-weight:800}'
    + '.gd-lead{margin:0 0 8px;font-weight:700;line-height:1.6;word-break:keep-all}'
    + '.gd-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.gd-chip{display:inline-block;border:1px solid rgba(127,127,127,.4);border-radius:99px;padding:2px 10px;font-size:.8rem;white-space:nowrap}.gd-chip.good{border-color:#2fa866;color:#2fa866}.gd-chip.care{border-color:#e0703a;color:#e0703a}'
    + '.gd-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}.gd-row{border-left:4px solid;border-radius:8px;padding:8px 10px;background:rgba(127,127,127,.07)}.gd-row p{margin:4px 0 0;line-height:1.55;word-break:keep-all}.gd-row.good{border-color:#2fa866}.gd-row.care{border-color:#e0703a}'
    + '.gd-lab{display:inline-block;font-size:.74rem;font-weight:800;opacity:.75;margin-right:6px}.gd-row.good .gd-lab,.gd-l li.good .gd-lab{color:#2fa866;opacity:1}.gd-row.care .gd-lab,.gd-l li.care .gd-lab{color:#e0703a;opacity:1}'
    + '.gd-ps{display:grid;gap:10px}.gd-p,.gd-pair{border:1px solid rgba(127,127,127,.25);border-radius:12px;padding:10px 12px;background:rgba(127,127,127,.04)}'
    + '.gd-ph{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.gd-ph>b{font-size:1rem;border-left:4px solid transparent;padding-left:7px}.gd-pair .gd-ph>b{border:0;padding:0}.gd-tag{font-size:.78rem;font-weight:800;padding:2px 9px;border-radius:99px;background:rgba(213,160,60,.18);color:#c08a1e;white-space:nowrap}'
    + '.gd-avg{font-size:.76rem;opacity:.75;white-space:nowrap}.gd-avg.good{color:#2fa866;opacity:1}.gd-avg.care{color:#e0703a;opacity:1}.gd-sc{font-size:.8rem;font-weight:800;opacity:.8}.gd-sc.big{font-size:.95rem;opacity:1}'
    + '.gd-role{margin:4px 0 6px;font-size:.86rem;opacity:.8;word-break:keep-all}'
    + '.gd-l{list-style:none;margin:0;padding:0;display:grid;gap:6px}.gd-l li{border-left:3px solid rgba(127,127,127,.35);padding:2px 0 2px 9px;line-height:1.5;word-break:keep-all}.gd-l li.good{border-color:#2fa866}.gd-l li.care{border-color:#e0703a}.gd-l li.fill{border-color:#c08a1e}.gd-l li p{margin:3px 0 0;font-size:.9rem}'
    + '.gd-mc{display:inline-block;font-size:.78rem;font-weight:700;border-radius:99px;padding:1px 8px;margin:0 4px 0 0;background:rgba(47,168,102,.15);color:#2fa866}'
    + '.gd-tip{margin:8px 0 0;padding:7px 10px;border-radius:8px;background:rgba(127,127,127,.09);font-size:.9rem;line-height:1.55;word-break:keep-all}.gd-tip b{margin-right:4px}'
    + '.gd-dir{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px}.gd-dir li{line-height:1.5;word-break:keep-all}.gd-dir p{margin:2px 0 0}.gd-arr{display:inline-block;font-size:.78rem;font-weight:800;padding:1px 8px;border-radius:6px;background:rgba(127,127,127,.14)}'
    + '.gd-pair.good{border-left:4px solid #2fa866}.gd-pair.care{border-left:4px solid #e0703a}.gd-pairs{display:grid;gap:10px;margin:6px 0}'
    + '.gd-sit{list-style:none;margin:0;padding:0;display:grid;gap:2px}.gd-sit li{display:grid;grid-template-columns:10px minmax(0,1fr) auto;align-items:center;gap:4px 8px;padding:7px 0;border-top:1px dashed rgba(127,127,127,.3)}.gd-sit li:first-child{border-top:0}.gd-dot{width:10px;height:10px;border-radius:50%}.gd-sk{font-weight:700;word-break:keep-all}.gd-sit b{white-space:nowrap}.gd-none{opacity:.6}.gd-why{grid-column:2/4;font-size:.8rem;opacity:.7;word-break:keep-all}'
    + '@media(max-width:520px){.gd-two{grid-template-columns:1fr}.gd-card{padding:12px 11px 10px}}';

  // 이름이 비었거나 겹치면 구분되는 이름으로 바꾼다
  function uniqNames(members) {
    const seen = {};
    return members.map((m, i) => {
      let n = String(m.name || '').trim() || `${i + 1}번째 사람`;
      if (seen[n]) { let k = 2; while (seen[n + k]) k++; n = n + k; }
      seen[n] = true; return n;
    });
  }

  function evaluate(M, members, rel, opts) {
    opts = opts || {};
    const PC = opts.pair || G.PairCompat;
    if (!M || !PC || !Array.isArray(members)) return { ok: false, error: '계산 모듈이 준비되지 않았어요.' };
    const list = members.filter(m => m && m.ch && m.ch.pillars);
    if (list.length < MIN) return { ok: false, error: `${MIN}명 이상 골라 주세요.` };
    if (list.length > MAX) return { ok: false, error: `한 번에 ${MAX}명까지 볼 수 있어요.` };
    rel = PC.REL_TYPES && PC.REL_TYPES[rel] ? rel : 'lover';
    const names = uniqNames(list);
    const NOWY = new Date(opts.now != null ? +opts.now : Date.now()).getUTCFullYear();
    const P = list.map((m, i) => ({ i, id: m.id != null ? String(m.id) : String(i), name: names[i], role: ROLES[m.role] != null ? m.role : '', roleLabel: ROLES[m.role] || '', me: !!m.me, ch: m.ch,
      dayGz: M.STEM[m.ch.pillars.day.s] + M.BR[m.ch.pillars.day.b], dayEl: M.stemEl(m.ch.pillars.day.s) }));
    const n = P.length;

    // ── ① 모든 두 사람 조합 ──
    const pairs = [], S = [...Array(n)].map(() => Array(n).fill(null));
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const R = PC.evaluate(M, P[a].ch, P[b].ch, rel, { a: P[a].name, b: P[b].name });
      const sorted = (R.parts || []).slice().sort((x, y) => y.score - x.score);
      const D = R.directions || {};
      const kidA = ageOf(P[a].ch, NOWY) < MINOR_AGE, kidB = ageOf(P[b].ch, NOWY) < MINOR_AGE;
      // ab = B → A(주는 쪽 B), ba = A → B
      const one = x => ({ help: ((x && x.help) || []).slice(0, 1), burden: ((x && x.burden) || []).slice(0, 1), advice: ((x && x.advice) || []).slice(0, 1) });
      const pl = d => (d && (d === D.ab ? (kidA || kidB) && kidLines(d, kidB, kidA) : d === D.ba ? (kidA || kidB) && kidLines(d, kidA, kidB) : null)) || (d && d.plain) || { help: d ? d.help : [], burden: d ? d.burden : [], advice: d ? d.advice : [] };
      const pr = { a, b, score: R.score, band: bandOf(R.score), bandName: BAND_NAME[bandOf(R.score)],
        best: sorted[0] ? { key: sorted[0].key, label: sorted[0].label, score: sorted[0].score } : null,
        worst: sorted.length ? { key: sorted[sorted.length - 1].key, label: sorted[sorted.length - 1].label, score: sorted[sorted.length - 1].score } : null,
        help: [...(pl(D.ab).help || []).slice(0, 1), ...(pl(D.ba).help || []).slice(0, 1)],
        burden: [...(pl(D.ab).burden || []).slice(0, 1), ...(pl(D.ba).burden || []).slice(0, 1)],
        advice: [...(pl(D.ab).advice || []).slice(0, 1), ...(pl(D.ba).advice || []).slice(0, 1)],
        dir: { toA: one(pl(D.ab)), toB: one(pl(D.ba)) },   // toA = B → A(A가 받는 것), toB = A → B
        _r: R };
      pairs.push(pr); S[a][b] = S[b][a] = pr;
    }
    const pk = pr => [P[pr.a].name, P[pr.b].name].sort().join('|');
    const byScore = pairs.slice().sort((x, y) => y.score - x.score || (pk(x) < pk(y) ? -1 : pk(x) > pk(y) ? 1 : 0));
    const avg = Math.round(pairs.reduce((s, p) => s + p.score, 0) / pairs.length);
    const top = byScore.filter(p => p.band === 'good').slice(0, 3);
    if (!top.length) top.push(byScore[0]);
    const low = pairs.filter(p => p.band === 'care').sort((x, y) => x.score - y.score || (pk(x) < pk(y) ? -1 : pk(x) > pk(y) ? 1 : 0)).slice(0, 3);
    // 모두 무난 이상이면 가장 낮은 쌍 하나만 '조금 더 신경 쓸 쌍'으로(단, 가장 잘 맞는 쌍과 같지 않을 때)
    const lowest = pairs.slice().sort((x, y) => x.score - y.score || (pk(x) < pk(y) ? -1 : pk(x) > pk(y) ? 1 : 0))[0];
    const softLow = !low.length && pairs.length > 1 && lowest.score < byScore[0].score ? [lowest] : [];

    // ── ② 기운 방향(X → Y) ──
    const arrows = [];
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
      if (x === y) continue;
      const pr = S[x][y], R = pr._r; if (!R.tenGods) continue;
      // Y가 A이면 aGets(= B의 원국을 A의 십성으로 본 것)가 X → Y
      const gs = pr.a === y ? R.tenGods.aGets : R.tenGods.bGets;
      const at = g => gs.find(t => t.name === ['비겁', '식상', '재성', '관성', '인성'][g]) || { share: 0, value: 0 };
      const c4 = at(4).share * at(4).value, c1 = at(1).share * at(1).value, g3 = at(3), c3 = g3.share * g3.value;
      const cands = [
        { kind: 'support', v: c4 },
        { kind: 'spark', v: c1 },
        { kind: 'anchor', v: c3 },
        { kind: 'pressure', v: g3.share >= ARROW.pressureShare ? -c3 : 0 },
      ].map(c => Object.assign(c, { r: c.v / ARROW[c.kind] })).filter(c => c.r >= 1).sort((p, q) => q.r - p.r || ['support', 'pressure', 'anchor', 'spark'].indexOf(p.kind) - ['support', 'pressure', 'anchor', 'spark'].indexOf(q.kind));
      if (!cands.length) continue;
      const c = cands[0], K = ARROW_KIND[c.kind];
      arrows.push({ from: x, to: y, kind: c.kind, label: K.label, strength: +c.v.toFixed(3), line: K.line(P[x].name, P[y].name), tip: K.tip(P[x].name, P[y].name) });
    }
    arrows.sort((p, q) => q.strength - p.strength || (P[p.from].name + P[p.to].name < P[q.from].name + P[q.to].name ? -1 : 1));
    // 사람별 요약: 가장 많이 받쳐 주는 사람, 기준을 세우는 사람
    const giveCount = P.map(p => arrows.filter(a => a.from === p.i && (a.kind === 'support' || a.kind === 'spark')).length);
    const gMax = Math.max(...giveCount), gTop = P.filter(p => giveCount[p.i] === gMax).sort((a, b) => a.name < b.name ? -1 : 1);
    const giver = gMax >= 2 ? gTop[0].i : -1;

    // ── ③ 무리 오행 균형 ──
    const pctOf = p => [0, 1, 2, 3, 4].map(e => +(((p.ch.weights && p.ch.weights.pct) || [])[e] || 0));
    const each = P.map(p => pctOf(p));
    const group = [0, 1, 2, 3, 4].map(e => r1(each.reduce((s, v) => s + v[e], 0) / n));
    const order = [0, 1, 2, 3, 4].sort((a, b) => group[a] - group[b] || a - b);
    const lack = order.filter(e => group[e] < BAL.lack);
    const over = order.slice().reverse().filter(e => group[e] > BAL.over);
    const fillers = e => P.map(p => ({ i: p.i, pct: r1(each[p.i][e]) })).filter(x => x.pct >= BAL.fill).sort((a, b) => b.pct - a.pct || (P[a.i].name < P[b.i].name ? -1 : 1));
    const balance = { group, each: each.map(v => v.map(r1)),
      lack: lack.map(e => ({ e, pct: group[e], fill: EL_FILL[e], tip: EL_LACK_TIP[e], by: fillers(e).slice(0, 2) })),
      over: over.map(e => ({ e, pct: group[e], flow: EL_OVER[e], by: fillers(e).slice(0, 2) })),
      lines: [] };
    balance.lack.forEach(l => {
      const who = l.by.map(x => P[x.i].name);
      balance.lines.push(`무리 전체에 ${elN(l.e)} 기운이 적어요. ${l.fill}이 부족해지기 쉬워요. ${who.length ? `${who.join('·')}${pick(who[who.length - 1], '이', '가')} 이 기운을 가장 많이 가지고 있어, 그 역할을 맡기면 무리가 한결 편해져요.` : l.tip}`);
    });
    balance.over.forEach(o => {
      const who = o.by.map(x => P[x.i].name);
      balance.lines.push(`${elN(o.e)} 기운이 많아요. 모이면 ${o.flow}이 생기기 쉬워요.${who.length ? ` 특히 ${who.join('·')}${pick(who[who.length - 1], '이', '가')} 함께 있을 때 두드러져요.` : ''}`);
    });
    if (!balance.lines.length) balance.lines.push('다섯 기운이 무리 안에 고르게 퍼져 있어요. 한쪽으로 쏠리지 않아 서로의 빈자리를 자연스럽게 채우는 무리예요.');

    // ── ④ 중재자 ──
    const mediators = [];
    (low.length ? low : softLow).forEach(pr => {
      let best = null;
      for (let c = 0; c < n; c++) {
        if (c === pr.a || c === pr.b) continue;
        const sa = S[c][pr.a].score, sb = S[c][pr.b].score, m = Math.min(sa, sb);
        if (m >= Math.max(pr.score + 6, 62) && (!best || m > best.min || (m === best.min && (sa + sb > best.sum || (sa + sb === best.sum && P[c].name < P[best.c].name))))) best = { c, min: m, sum: sa + sb, sa, sb };
      }
      const A = P[pr.a].name, B = P[pr.b].name;
      if (best) {
        const C = P[best.c].name;
        mediators.push({ pair: [pr.a, pr.b], by: best.c, scores: [best.sa, best.sb], line: `${A}${pick(A, '과', '와')} ${B} 사이에서는 ${C}${pick(C, '이', '가')} 다리 역할을 하기 좋아요. ${C}${pick(C, '은', '는')} 두 사람 모두와 잘 맞물려, 의견이 갈릴 때 한 번 정리해 주면 대화가 부드러워져요.` });
      } else mediators.push({ pair: [pr.a, pr.b], by: -1, scores: [], line: `${A}${pick(A, '과', '와')} ${B} 사이를 이어 줄 사람이 무리 안에 뚜렷하지 않아요. 두 사람이 직접 이야기할 때는 짧게, 한 가지 주제씩 나누는 편이 좋아요.` });
    });

    // ── ⑤ 함께 좋은 시기(월운) ──
    const months = togetherMonths(M, P, opts);

    // ── ⑥ 자세히 보기(무리 성격·사람별 역할·이럴 땐 이 사람) ──
    const detail = buildDetail(P, S, pairs, arrows, balance, rel);

    // ── 요약 ──
    const nm = pr => `${P[pr.a].name}${pick(P[pr.a].name, '과', '와')} ${P[pr.b].name}`, last = pr => P[pr.b].name;
    const summary = [];
    summary.push(`${n}명이 함께 있을 때 두 사람씩 맞물리는 정도는 평균 ${avg}점이에요. ${avg >= BAND.good ? '대체로 서로 힘이 되는 무리예요.' : avg >= BAND.care ? '맞물리는 쌍과 맞춰 갈 쌍이 섞여 있는 무리예요.' : '서로 맞춰 가야 할 곳이 많은 무리라, 역할과 규칙을 정해 두면 훨씬 편해져요.'}`);
    if (top[0]) summary.push(`가장 잘 맞물리는 두 사람은 ${nm(top[0])}${pick(last(top[0]), '이에요', '예요')}(${top[0].score}점).`);
    if (low[0]) summary.push(`${nm(low[0])}${pick(last(low[0]), '은', '는')} 서로 맞춰 갈 곳이 많아요(${low[0].score}점).${mediators[0] && mediators[0].by >= 0 ? ` 이럴 때 ${P[mediators[0].by].name}${pick(P[mediators[0].by].name, '이', '가')} 이어 주기 좋아요.` : ''}`);
    else if (softLow[0]) summary.push(`크게 부딪치는 쌍은 없고, ${nm(softLow[0])}만 조금 더 신경 쓰면 돼요(${softLow[0].score}점).`);
    if (giver >= 0) summary.push(`${P[giver].name}${pick(P[giver].name, '은', '는')} 무리 안에서 여러 사람을 받쳐 주는 쪽이에요.`);
    const tips = [REL_TIP[rel], ...(low[0] ? low[0].advice.slice(0, 1) : []), ...(balance.lack[0] ? [balance.lack[0].tip] : [])].filter(Boolean);

    arrows.forEach(a => { a.line = fixMe(a.line); a.tip = fixMe(a.tip); });
    mediators.forEach(m => { m.line = fixMe(m.line); });
    balance.lines = fixAll(balance.lines);
    if (months) { months.lines.good = fixAll(months.lines.good); months.lines.care = fixAll(months.lines.care); }
    const strip = pr => { const o = Object.assign({}, pr); delete o._r; return o; };
    return { ok: true, version: VERSION, rel, relLabel: (PC.REL_TYPES[rel] || {}).label || '', n, avg,
      people: P.map(p => ({ i: p.i, id: p.id, name: p.name, role: p.role, roleLabel: p.roleLabel, me: p.me, dayGz: p.dayGz, dayEl: p.dayEl })),
      pairs: pairs.map(strip), top: top.map(strip), low: low.map(strip), softLow: softLow.map(strip),
      arrows, giver, balance, mediators, months, summary: fixAll(summary), tips, detail,
      pairResult: (a, b) => (S[a] && S[a][b] ? S[a][b]._r : null) };
  }

  // 지금 달부터 12달: 사람마다 엔진 월운 흐름 점수(combined) → 등급. 달 기둥은 모두에게 같으므로 오행 색은 하나
  function togetherMonths(M, P, opts) {
    const LG = opts.grade || G.MantraLuckGrade, LT = opts.theme || G.MantraLuckTheme;
    if (!M.wolun || !M.monthsOfYear) return null;
    const now = opts.now != null ? +opts.now : Date.now();
    const Y0 = M.yearPillarAt ? M.yearPillarAt(now).sajuYear : new Date(now).getUTCFullYear();
    const span = [];
    [Y0, Y0 + 1].forEach(Y => { if (Y >= M.MIN_Y && Y <= M.MAX_Y - 1) M.monthsOfYear(Y).forEach((m, k) => span.push({ Y, k, m })); });
    let start = 0; span.forEach((x, i) => { if (x.m.startMs <= now) start = i; });
    const pick12 = span.slice(start, start + 12);
    if (!pick12.length) return null;
    const cache = {};
    const wol = (p, Y) => { const key = p.i + ':' + Y; if (!cache[key]) { try { cache[key] = M.wolun(p.ch, Y); } catch (e) { cache[key] = []; } } return cache[key]; };
    const gradeK = v => { if (LG && LG.flow) return LG.flow(v, M).k; return v >= 18 ? 'good' : v > -12 ? 'ok' : 'care'; };
    const rows = pick12.map(({ Y, k, m }) => {
      const d = new Date(m.startMs + 9 * 3600e3);
      const vals = P.map(p => { const it = wol(p, Y)[k]; const v = it && Number.isFinite(it.combined) ? it.combined : null; return { i: p.i, v, g: v == null ? null : gradeK(v) }; });
      const ok = vals.filter(x => x.v != null);
      const mean = ok.length ? Math.round(ok.reduce((s, x) => s + x.v, 0) / ok.length) : 0;
      const good = ok.filter(x => x.g === 'good').length, care = ok.filter(x => x.g === 'care').length;
      const me = LT && LT.mainEl ? LT.mainEl(M, m) : null;
      return { Y, k, startMs: m.startMs, label: `${d.getUTCMonth() + 1}월`, year: d.getUTCFullYear(), gz: M.STEM[m.s] + M.BR[m.b], el: me ? me.el : M.stemEl(m.s),
        mean, good, care, vals, score: mean + 8 * good - 10 * care };
    });
    const n = P.length, idx = rows.map((r, i) => i);
    const goodM = idx.filter(i => rows[i].care <= Math.floor(n / 4) && (rows[i].good >= Math.ceil(n / 2) || rows[i].mean >= 12))
      .sort((a, b) => rows[b].score - rows[a].score || a - b).slice(0, 3);
    const careM = idx.filter(i => rows[i].care >= Math.max(2, Math.ceil(n / 3)))
      .sort((a, b) => rows[a].score - rows[b].score || a - b).slice(0, 3);
    const when = r => `${r.year}년 ${r.label}`;
    const nm = r => r.vals.filter(x => x.g === 'care').map(x => P[x.i].name);
    const gm = r => r.vals.filter(x => x.g === 'good').map(x => P[x.i].name);
    const lines = { good: [], care: [] };
    goodM.forEach(i => { const r = rows[i], w = gm(r); lines.good.push(`${when(r)}(${r.gz})에는 ${w.length ? `${w.join('·')}의 흐름이 함께 좋아` : '모두의 흐름이 고르게 무난해'} 함께 일을 벌이거나 모이기 좋아요. 이 달에 두드러지는 기운은 ${elN(r.el)}${'목금'.includes(EL_K[r.el]) ? '이에요' : '예요'}.`); });
    careM.forEach(i => { const r = rows[i], w = nm(r); lines.care.push(`${when(r)}(${r.gz})에는 ${w.join('·')}의 흐름이 예민해지기 쉬워요. 큰 결정이나 무리한 일정은 피하고, 서로 말투를 한 번 더 살피세요.`); });
    if (!lines.good.length) lines.good.push('앞으로 12달 안에 모두의 흐름이 함께 크게 오르는 달은 뚜렷하지 않아요. 각자 흐름이 좋은 달에 그 사람이 앞장서는 방식이 잘 맞아요.');
    if (!lines.care.length) lines.care.push('여러 사람이 동시에 예민해지는 달은 뚜렷하지 않아요.');
    return { rows, good: goodM, care: careM, lines };
  }

  const api = { VERSION, MIN, MAX, BAND, BAND_NAME, ARROW, BAL, ROLES, evaluate, togetherMonths, bandOf, detailHtml, pairHtml, DETAIL_CSS, SCENE, GROUP_CHAR };
  G.GroupCompat = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
