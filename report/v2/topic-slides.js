/* 전체 주제 넘겨 보기(2026-12-23 사용자 "상세풀이에서 슬라이드식으로 전체 주제를 쉽게 훑게, 결제 전 본문은 블러, 궁금증이 생기게")
   주제에 들어오면 이 화면이 첫 화면이다(2026-12-23 사용자 "버튼을 눌러야 훑는 게 아니라 진입 화면부터"). 장 한 개 = 한 칸. 제목 + 궁금증 한 줄(구매 창과 같은 문장, paywall.js hookOf) + 읽기·구매 버튼.
   본문 잠금 규칙(2026-12-07): 이 화면은 장 본문을 받지도 싣지도 않는다. 흐린 글은 누구에게나 같은 고정 문장이고 핵심 자리는 ○ 라서 개발자 도구로 걷어도 내용이 없다. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var el = null, O = null, cur = 0, raf = 0;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // 화면에서 만드는 장은 원래 장의 id 를 함께 써서 궁금증 문장이 똑같이 반복된다 → 칸마다 다른 문장(장 id 기준). {님} 은 이름
  var HOOKS = {
    'c-char-more': '남들이 아는 모습 말고, 혼자 있을 때의 {님}은 어떤 사람일까요?',
    c00: '한 줄로 말하면 {님}은 어떤 사람일까요?',
    c01: '태어난 날에 새겨진 {님}의 성격, 어디까지 맞을까요?',
    deep_stages: '{님}에게 어울리는 별명은 뭘까요? 기운이 오르내리는 박자도 함께 봐요.',
    deep_ilju: '끌리는 사람과 잘 맞는 사람, {님}에게도 따로일까요?',
    deep_daewoon: '{님}의 10년들 가운데 힘이 실리는 칸은 어디일까요?',
    c17: '올해, {님}이 밀어붙일 일과 미뤄야 할 일은 뭘까요?',
    deep_seun: '앞으로 몇 해 가운데 {님}에게 유난히 바쁜 해는 언제일까요?',
    c18: '앞으로 열두 달, {님}이 달력에 먼저 표시해야 할 달은 언제일까요?',
    deep_wolun: '같은 해에도 잘 풀리는 달이 따로 있어요. {님}의 달은 언제일까요?',
    life_action: '{님}이 지금 버려야 할 것 하나, 뭘까요?',
    c19: '돈 안 들이고 오늘부터 바꿀 수 있는 것, {님}에게는 뭘까요?',
    deep_remedy: '왜 하필 그 방법일까요? {님}에게 그 처방이 나온 이유가 있어요.',
    deep_places: '이상하게 기운이 나는 곳이 있죠. {님}에게 맞는 곳은 어디일까요?',
    c20: '가전에도 설명서가 있는데, {님} 사용설명서에는 뭐라고 적혀 있을까요?',
    life_money_timing: '{님}의 지갑이 크게 움직이는 때는 언제일까요?',
    deep_wealth: '{님}의 돈그릇은 얼마나 크고, 어떻게 채워질까요?',
    c06: '{님}에게 맞는 일, 지금 하는 그 일이 맞을까요?',
    life_career_timing: '자리가 바뀌거나 일이 크게 움직이는 때, {님}은 언제일까요?',
    c07: '남의 성공법을 따라 하다 지친 적 있나요? {님}의 방식은 따로 있어요.',
    c09: '좋아하는 사람 앞에서 {님}은 어떻게 달라질까요?',
    life_love_timing: '{님}에게 인연이 크게 움직이는 때는 언제일까요?',
    life_marriage_who: '설렘이 지나간 뒤에도 {님} 곁에 남을 사람은 어떤 사람일까요?',
    life_marriage_timing: '결혼 이야기가 갑자기 커지는 때가 있어요. {님}은 언제일까요?',
    deep_spouse: '{님} 옆자리에 올 사람, 어떤 분위기일까요?',
    deep_marriage: '결혼 뒤의 {님}은 어떤 집에서 무엇 때문에 다투고 화해할까요?',
    c11: '유독 {님}을 지치게 하는 사람은 어떤 유형일까요?',
    life_relation_timing: '사람이 떠나고 새로 들어오는 때, {님}은 언제일까요?',
    timeline_love_compat: '{님}과 그 사람, 겉으로 맞는 걸까요 속까지 맞는 걸까요?'
  };
  function hookFor(c, name) {
    if (HOOKS[c.id]) return HOOKS[c.id].split('{님}').join(name ? name + '님' : '당신');
    return (R.Paywall && R.Paywall.hookOf && R.Paywall.hookOf(c, name)) || '「' + String(c.title || '') + '」, ' + (name ? name + '님' : '당신') + '의 답은 뭘까요?';
  }

  // open: 열려 있음 · free: 안 산 주제의 무료 첫 장 · locked: 구매 후 · unknown: 구매 정보를 아직 모름(흐리게 두고, 누르면 읽기 쪽 잠금 규칙이 판단)
  function stateOf(c) {
    var P = R.Paywall; if (!P) return 'open';
    if (P.lockOf(c)) return 'locked';
    var d = P.info(); if (!d || !d.worlds) return 'unknown';
    var w = c.editorialTopicId ? (P.TOPIC_WORLD[c.editorialTopicId] || 'w1') : null, s = w && d.worlds[w];
    return s && s.paid && !s.owned ? 'free' : 'open';
  }

  // 주제 순서대로 [{ world, index, chapter }]. 다른 장에 합쳐진 장은 뺀다
  function rows(o) {
    var out = [];
    (o.worlds || []).forEach(function (w) {
      ((o.by || {})[w.id] || []).forEach(function (i) { var c = o.chapters[i]; if (c && !c.mergedInto) out.push({ world: w, index: i, chapter: c }); });
    });
    return out;
  }

  // 흐린 미리보기: 실제 본문이 아니라 '답이 어떤 모양으로 나오는지'만 보여 주는 고정 문장(2026-12-23 사용자 "블러가 너무 강해, 호기심이 생기게").
  //   첫 줄은 또렷하게, 다음 줄은 살짝 흐리게, 핵심 단어 자리(○)만 진하게 가린다. 본문을 싣지 않으므로 흐림을 걷어도 ○ 만 나온다. [n] = 가린 글자 수
  var PEEK = {
    w1: ['답부터 말하면, {이}는 [5] 쪽에 가까워요.', '그래서 [3] 앞에서는 유독 [4] 하기 쉽고,', '반대로 [5]일 때 타고난 힘이 제대로 나요.', '오늘부터 해 볼 것은 [6] 하나예요.'],
    w2: ['답부터 말하면, {이}의 돈은 [4] 쪽에서 움직여요.', '새기 쉬운 자리는 [5]이고,', '[4]일 때 돈을 붙잡는 힘이 커져요.', '오늘 바로 할 일은 [6] 하나예요.'],
    w7: ['답부터 말하면, {이}의 일은 [4]에서 빛나요.', '자꾸 지치는 까닭은 [5] 때문이고,', '[3] 같은 자리를 만나면 속도가 붙어요.', '먼저 챙길 것은 [6] 하나예요.'],
    w3: ['답부터 말하면, {이}는 마음을 [4] 여는 편이에요.', '자꾸 어긋나는 지점은 [5]이고,', '[4] 같은 사람 앞에서 편안해져요.', '다음 만남에서는 [6] 해 보세요.']
  };
  // 장마다 다른 미리보기(2026-12-23 사용자 "장마다 다르게"). 첫 줄은 또렷하게 보이므로 길지 않게. 목록에 없는 장은 주제 공통 문장(PEEK)
  var PEEKS = {
    "c-char": "답부터 말하면, {이}는 겉은 [4] 속은 [4]이에요.|처음 보는 사람은 [5] 사람으로 알지만,|가까워지면 [6] 면이 드러나요.|이 기질이 빛나는 자리는 [4]이에요.",
    timeline_self_flow: "{이}에게 가장 센 기운은 [3]이고,|그 기운은 [5] 쪽으로 빠져나가요.|중간에 막히는 곳은 [4]이라서,|[5]을 하면 흐름이 다시 돌아요.",
    timeline_self_gyeok: "{이}의 뼈대를 한 마디로 하면 [4]형이에요.|기둥 노릇을 하는 힘은 [3]이고,|흔들리는 순간은 [5]일 때예요.|그래서 [6] 방식이 잘 맞아요.",
    deep_car: "{이}를 차에 비유하면 [5]에 가까워요.|엔진은 [4]인데 브레이크는 [3],|잘 달리는 길은 [5] 같은 곳이고,|정비가 필요한 때는 [4] 신호가 올 때예요.",
    life_prologue: "{이}의 흐름은 크게 [3] 구간으로 나뉘어요.|첫 번째는 [5] 때이고,|판이 바뀌는 지점은 [4] 무렵이며,|지금은 [6] 구간에 있어요.",
    timeline_self_peak: "{이}의 힘이 가장 잘 붙는 때는 [4]이에요.|그 전에는 [5] 시간이 먼저 오고,|신호는 [6] 일로 나타나요.|그때 미리 쥐고 있어야 할 것은 [4]이에요.",
    life_future: "지금의 {이}는 [3] 쪽이 맞는 때예요.|움직여야 할 때는 [5] 무렵이고,|기다려야 할 때 억지로 하면 [4] 돼요.|판단 기준은 [6] 하나예요.",
    timeline_self_18: "최고의 {이}는 [5] 때 나타나요.|최악의 {이}는 [4]을 만났을 때 나오고,|둘을 가르는 스위치는 [3]이에요.|스위치를 켜는 법은 [6]이에요.",
    timeline_self_26: "{이}에게 맞는 업은 [4]을 다루는 일이에요.|같은 일도 [3] 방식이면 오래 가고,|[5] 환경에서는 금방 지쳐요.|먼저 시험해 볼 일은 [6]이에요.",
    timeline_self_talent: "{이}의 손이 먼저 가는 것은 [4] 쪽이에요.|남보다 빨리 느는 일은 [5]이고,|의외로 [3]에도 끌려요.|이번 주에 해 볼 것은 [6]이에요.",
    timeline_self_27: "{이}의 인연은 [4]게 들어오는 편이에요.|붙잡는 힘은 [3]이고,|자주 놓치는 순간은 [5]일 때예요.|인연이 늘어나는 곳은 [4]이에요.",
    timeline_self_28: "{이}와 편한 사람은 [5] 사람이에요.|만날수록 지치는 사람은 [4] 쪽이고,|부딪힐 때 {이}는 먼저 [3] 해요.|거리 두는 법은 [6]이에요.",
    timeline_self_29: "{이}의 배우자 자리에는 [4] 기운이 있어요.|첫인상은 [5] 사람이고,|함께 살면 [3] 면이 보이며,|만나기 쉬운 곳은 [4] 쪽이에요.",
    timeline_self_30: "{이}의 돈은 [4]에서 들어오는 편이에요.|모이는 힘은 [3]이고,|나가는 구멍은 [5]이에요.|가장 먼저 막을 것은 [4]이에요.",
    timeline_self_33: "{이}의 말년은 [4] 모습에 가까워요.|곁에 남는 것은 [3]이고,|아쉬움이 되기 쉬운 것은 [5]이에요.|지금부터 챙길 것은 [4]이에요.",
    timeline_self_34: "{이}와 자식의 인연은 [4] 편이에요.|닮는 점은 [3]이고,|부딪히는 지점은 [5]이며,|통하는 말투는 [6]이에요.",
    deep_health: "{이}가 먼저 지치는 곳은 [3] 쪽이에요.|무리하기 쉬운 버릇은 [5]이고,|조심할 장면은 [4]일 때예요.|바로 챙길 습관은 [6]이에요.",
    timeline_self_h2: "{이}의 배터리는 [5] 때 가장 빨리 닳아요.|본인은 잘 모르지만 [4] 신호가 먼저 오고,|충전이 잘 되는 것은 [3]이에요.|쉬는 법은 [6]이 맞아요.",
    timeline_self_h4: "올해 몸을 챙길 달은 [3]월 무렵이에요.|이번 달은 [4] 쪽을 살펴야 하고,|피할 일정은 [5]이며,|챙기면 좋은 것은 [4]이에요.",
    timeline_self_h5: "{이}가 서두르기 쉬운 장면은 [5]이에요.|손이나 발이 앞서는 때는 [4]이고,|그 직전에 [6] 신호가 나타나요.|멈추는 요령은 [4]이에요.",
    deep_past: "전생의 {이}는 [5] 일을 하던 사람이에요.|그때 끝내지 못한 것은 [4]이고,|지금도 [3] 앞에서 마음이 끌리는 까닭은|[6] 때문이라고 읽혀요.",
    life_actions: "{이}에게 가장 먼저 채울 것은 [3] 기운이에요.|잘 맞는 색과 방향은 [4]이고,|줄여야 할 버릇은 [5]이며,|오늘 시작할 일은 [6]이에요.",
    timeline_self_p1: "{이}의 소원에 맞는 곳은 [4] 같은 자리예요.|방향은 [3]쪽이고,|가기 좋은 때는 [4] 무렵이며,|가서 할 일은 [6]이에요.",
    timeline_self_p2: "{이}에게 편한 동네는 [5] 곳이에요.|방향은 [3]쪽이 맞고,|옮기기 좋은 때는 [4] 무렵이며,|집 고를 때 볼 것은 [6]이에요.",
    life_here: "{이} 사용법 첫 줄은 [6]이에요.|힘이 나는 말은 [4]이고,|절대 하면 안 되는 것은 [5]이며,|막힐 때 누를 버튼은 [3]이에요.",
    life_money_nature: "{이}의 재물 그릇은 [3] 모양에 가까워요.|담을 수 있는 크기는 [4] 편이고,|넘치기 전에 [5] 일이 생기며,|그릇을 키우는 것은 [4]이에요.",
    timeline_wealth_flow: "{이}의 돈은 [3] 기운에서 시작돼요.|그다음 [4] 쪽으로 흐르다가,|[5]에서 자주 막혀요.|뚫어 주는 열쇠는 [4]이에요.",
    c08: "{이}는 [4]으로 벌 때 가장 잘 벌려요.|꾸준히 버는 길은 [5]이고,|크게 버는 길은 [3]인데,|안 맞는 방식은 [6]이에요.",
    timeline_wealth_03: "{이}의 돈이 새는 첫 번째 구멍은 [4]이에요.|특히 [5] 기분일 때 지갑이 열리고,|모르는 새 [3] 값이 쌓여요.|막는 방법은 [6]이에요.",
    timeline_wealth_04: "답은 [3]형에 더 가까워요.|월급만 받으면 [5] 답답해지고,|사업만 하면 [4]이 흔들려요.|{이}에게 맞는 섞는 법은 [6]이에요.",
    timeline_wealth_06: "{이}의 돈이 크게 움직일 때는 [4] 무렵이에요.|그때 들어오는 길은 [3] 쪽이고,|같이 따라오는 위험은 [5]이며,|미리 준비할 것은 [4]이에요.",
    timeline_wealth_07: "{이}가 조심할 선택은 [5]이에요.|누가 [4]라고 말할 때 특히 흔들리고,|손해는 [3]에서 커져요.|결정 전에 물을 것은 [6]이에요.",
    timeline_wealth_08: "{이}의 투자 성향은 [3]형이에요.|잘 맞는 것은 [4] 방식이고,|돈을 잃는 순간은 [5]일 때예요.|지켜야 할 규칙은 [6]이에요.",
    timeline_wealth_09: "답부터 말하면 [3] 편이에요.|돈이 얽히기 쉬운 사람은 [4] 사이이고,|거절을 못 하는 말은 [5]이며,|지켜 주는 선은 [6]이에요.",
    timeline_wealth_11: "{이}의 최고 시나리오는 [5]일 때예요.|최악은 [4]이 겹칠 때 오고,|갈림길의 첫 신호는 [3]이에요.|지금 고를 행동은 [6]이에요.",
    timeline_wealth_12: "{이}의 첫 번째 전략은 [5]이에요.|그다음 [4]을 늘리고,|[3]은 당분간 줄여야 해요.|이번 달에 할 일은 [6]이에요.",
    timeline_wealth_13: "{이}의 돈을 불려 주는 사람은 [5] 사람이에요.|피할 사람은 [4] 말을 자주 하고,|동업은 [3] 조건일 때만,|정산은 [4] 방식이 맞아요.",
    timeline_wealth_15: "{이}의 재물 개운 첫 순서는 [5]이에요.|지갑과 책상은 [3]쪽을 손보고,|몸에 둘 색은 [2]색이며,|끊을 습관은 [4]이에요.",
    timeline_wealth_p1: "{이}의 재물 소원에 맞는 곳은 [4] 자리예요.|방향은 [3]쪽이고,|좋은 날은 [4] 무렵이며,|가져갈 마음은 [6]이에요.",
    life_career_style: "{이}는 [4]을 맡을 때 가장 잘해요.|혼자 하면 [5] 강점이 나오고,|같이 하면 [3] 역할이 맞아요.|피할 업무는 [6]이에요.",
    timeline_career_flow: "{이}의 일 기운은 [3]에서 출발해요.|성과는 [4] 길로 흘러나오고,|막히는 지점은 [5]이에요.|돌파구는 [4]이에요.",
    timeline_career_02: "{이}의 돈 되는 재능은 [4]이에요.|본인은 [5]라고 가볍게 여기지만,|남들은 [3]에서 도움을 받아요.|값을 매기는 첫 방법은 [6]이에요.",
    timeline_career_talent: "{이}의 특기는 일터에서 [4] 무기가 돼요.|가장 잘 먹히는 장면은 [5]이고,|지나치면 [3] 독이 돼요.|갈고닦는 법은 [6]이에요.",
    timeline_career_03: "답은 [3] 쪽에 조금 더 가까워요.|직장에서는 [5]일 때 잘 풀리고,|사업은 [4]이 갖춰져야 해요.|먼저 시험해 볼 것은 [6]이에요.",
    deep_jobs: "{이}에게 맞는 업종 첫 번째는 [5]이에요.|두 번째는 [4] 쪽이고,|피할 업종은 [3]이 많은 곳이며,|고를 때 볼 기준은 [6]이에요.",
    timeline_career_07: "{이}가 조직에서 자주 막히는 것은 [4]이에요.|[3] 상사를 만나면 특히 힘들고,|참다가 [5] 터지기 쉬워요.|대신 쓸 말은 [6]이에요.",
    timeline_career_08: "{이}의 이직 신호는 [4] 무렵에 켜져요.|독립은 [3]이 모인 뒤가 낫고,|서두르면 [5] 일이 생겨요.|움직이기 전 확인할 것은 [6]이에요.",
    timeline_career_recharge: "{이}의 날은 [5]을 할 때 다시 서요.|주말에 [3]만 하면 더 지치고,|어울리는 사이드 일은 [4]이며,|시작은 [6]부터가 좋아요.",
    timeline_career_09: "{이}의 첫 함정은 [5]이에요.|계약할 때 [4]을 놓치기 쉽고,|사람은 [3] 때문에 틀어져요.|안전장치는 [6]이에요.",
    timeline_career_11: "{이}의 커리어가 가장 빛날 때는 [5]일 때예요.|무너지는 흐름은 [4]에서 시작되고,|갈림길에서 볼 것은 [3]이에요.|지금의 선택은 [6]이 좋아요.",
    timeline_career_13: "{이}를 키워 주는 동료는 [5] 사람이에요.|기운을 빼는 상사는 [4] 스타일이고,|손발이 맞는 역할은 [3]이며,|부딪힐 때는 [6]이 통해요.",
    timeline_career_15: "{이}의 일 개운 첫 순서는 [5]이에요.|책상에서는 [3]부터 치우고,|아침에는 [4]을 먼저 하며,|버릴 습관은 [6]이에요.",
    timeline_career_p1: "{이}의 취업·이직 소원에는 [4] 자리가 맞아요.|방향은 [3]쪽이고,|가기 좋은 때는 [4] 무렵이며,|그날 정할 것은 [6]이에요.",
    timeline_love_01: "{이}는 관계에서 먼저 [4] 하는 사람이에요.|마음을 여는 속도는 [3] 편이고,|서운해지는 지점은 [5]이며,|오래 가는 거리는 [4]이에요.",
    timeline_love_flow: "{이}의 인연은 [3] 기운에서 열려요.|마음은 [4] 쪽으로 흘러가고,|[5]에서 자주 끊겨요.|다시 잇는 것은 [4]이에요.",
    life_relation_style: "사람들이 {이}를 좋아하는 건 [4] 때문이에요.|불편해하는 건 [5] 말투이고,|본인만 모르는 버릇은 [3]이에요.|하나만 바꾸면 [6]이에요.",
    timeline_love_03: "{이} 곁에 남는 사람은 [5] 사람이에요.|멀어지는 사람은 [4]을 원했던 쪽이고,|이별 직전에 [3] 신호가 와요.|붙잡는 말은 [6]이에요.",
    life_love_style: "사랑할 때 {이}는 [4]해지는 사람이에요.|좋아하면 [3]부터 챙기고,|불안하면 [5] 행동이 나와요.|사랑받는 느낌은 [4]에서 와요.",
    c12: "{이}가 끌리는 사람은 [4] 사람이에요.|그런데 잘 맞는 사람은 [5] 쪽이고,|헷갈리게 하는 매력은 [3]이에요.|가려내는 질문은 [6]이에요.",
    timeline_love_06: "{이}의 반복 실수 첫 번째는 [5]이에요.|[3]할 때 특히 튀어나오고,|상대는 [4]라고 받아들여요.|멈추는 신호는 [6]이에요.",
    c10: "{이}에게 맞는 배우자는 [4] 사람이에요.|돈 앞에서는 [3] 편이 좋고,|다툰 뒤에 [5] 할 줄 알아야 해요.|놓치면 안 될 장점은 [4]이에요.",
    timeline_love_08: "{이}의 결혼운은 [4] 무렵에 힘을 받아요.|만남의 통로는 [3] 쪽이고,|그때 걸림돌은 [5]이며,|미리 정해 둘 것은 [4]이에요.",
    deep_love: "{이}의 결혼생활 첫 갈등은 [5]에서 시작돼요.|말다툼 때 [3] 버릇이 나오고,|상대는 [4] 마음이 돼요.|푸는 순서는 [6]이에요.",
    c13: "{이}는 집에서 [4] 역할을 맡기 쉬워요.|부모와는 [3] 거리이고,|형제와는 [5] 일로 엇갈려요.|편해지는 방법은 [6]이에요.",
    timeline_love_12: "{이}의 최고의 인연은 [5]일 때 와요.|최악은 [4]을 참고 넘길 때이고,|갈림길의 신호는 [3]이에요.|지금 할 일은 [6]이에요.",
    timeline_love_13: "{이}를 편하게 하는 사람은 [5] 사람이에요.|피할 사람은 처음에 [4] 보이고,|갈수록 [3]해져요.|확인할 행동은 [6]이에요.",
    timeline_love_15: "{이}의 인연 개운 첫 순서는 [5]이에요.|옷은 [2]색 계열이 잘 받고,|자주 갈 곳은 [4] 자리이며,|줄일 버릇은 [6]이에요.",
    timeline_love_p1: "{이}의 인연이 열리는 곳은 [4] 자리예요.|방향은 [3]쪽이고,|좋은 때는 [4] 무렵이며,|거기서 해 볼 것은 [6]이에요.",
    timeline_love_compat: "그 사람과 {이}의 궁합은 [4] 사이에 가까워요.|끌리는 까닭은 [3]이고,|부딪히는 지점은 [5]이며,|오래 가는 열쇠는 [4]이에요."
  };
  function peek(world, name, id) {
    var lines = PEEKS.hasOwnProperty(id) ? PEEKS[id].split('|') : PEEK[world] || PEEK.w1, who = name ? name + '님' : '당신';
    return '<div class="ts-veil" aria-hidden="true">' + lines.map(function (t, i) {
      var h = esc(t.split('{이}').join(who)).replace(/\[(\d)\]/g, function (m, n) { return '<b>' + new Array(+n + 1).join('○') + '</b>'; });
      return '<p' + (i ? ' class="ts-soft"' : '') + '>' + h + '</p>';
    }).join('') + '</div>';
  }

  function slideHtml(r, k, list, name) {
    var c = r.chapter, st = stateOf(c), same = list.filter(function (x) { return x.world.id === r.world.id; });
    var hook = hookFor(c, name);
    var btn = st === 'locked' ? '<button type="button" class="ts-go ts-buy" data-ts-buy="' + k + '">구매하고 이 답 보기</button>'
      : '<button type="button" class="ts-go" data-ts-read="' + k + '">' + (st === 'free' ? '첫 장 무료로 읽기' : '읽기') + '</button>';
    return '<article class="ts-slide" data-ts="' + k + '" data-state="' + st + '" aria-roledescription="슬라이드" aria-label="' + esc(c.title) + '">' +
      '<div class="ts-card"><p class="ts-k">' + esc(r.world.name || '') + ' ' + (same.indexOf(r) + 1) + ' / ' + same.length + '</p>' +
      '<h3>' + esc(c.title) + '</h3><p class="ts-hook">' + esc(hook) + '</p>' +
      (st === 'open' ? '<div class="ts-space"></div>' : '<div class="ts-body">' + peek(r.world.id, name, r.chapter.id) + '<p class="ts-lock">' + (st === 'locked' ? '🔒 풀이는 구매하면 선명하게 열려요' : st === 'free' ? '이 장은 무료로 열어 볼 수 있어요' : '눌러서 풀이를 확인해 보세요') + '</p></div>') +
      btn + '</div></article>';
  }

  function css() {
    var doc = root.document; if (doc.getElementById('ts-style')) return;
    var s = doc.createElement('style'); s.id = 'ts-style';
    s.textContent = '.ts-root{display:flex;flex-direction:column;height:100vh;height:100svh;min-height:500px;box-sizing:border-box;color:#e9e4d8;padding-top:calc(58px + env(safe-area-inset-top,0px));padding-bottom:env(safe-area-inset-bottom,0px)}' +
      '.ts-head{display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 14px 4px}.ts-head h2{margin:0;font-size:1.02rem}' +
      '.ts-tabs{display:flex;gap:8px;padding:4px 14px 8px;overflow-x:auto;scrollbar-width:none}.ts-tabs button{flex:none;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(205,178,122,.3);background:none;color:#b1aca0;font:inherit;font-size:.86rem;cursor:pointer}' +
      '.ts-tabs button[aria-pressed="true"]{border-color:#cdb27a;background:rgba(205,178,122,.16);color:#ebd9aa;font-weight:700}' +
      '.ts-track{flex:1;min-height:0;display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;padding:4px max(7%,calc(50% - 230px));overscroll-behavior-x:contain}.ts-track::-webkit-scrollbar,.ts-tabs::-webkit-scrollbar{display:none}' +
      '.ts-slide{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always;min-height:0;display:flex}' +
      '.ts-card{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;padding:20px 18px;border-radius:18px;border:1px solid rgba(205,178,122,.34);background:#111522}' +
      '.ts-k{margin:0 0 8px;font-size:.8rem;color:#cdb27a}.ts-card h3{margin:0 0 12px;font-size:1.34rem;line-height:1.45}' +
      '.ts-hook{margin:0 0 16px;font-size:1.02rem;line-height:1.7;color:#ff7a62}' +
      '.ts-body{flex:1 1 0;min-height:56px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;overflow:hidden;margin:0 0 14px}.ts-space{flex:1}' +
      '.ts-veil{min-height:0;overflow:hidden;user-select:none;-webkit-mask-image:linear-gradient(#000 82%,transparent);mask-image:linear-gradient(#000 82%,transparent);font-size:.98rem;line-height:1.75}.ts-veil p{margin:0 0 8px}.ts-veil .ts-soft{filter:blur(1.7px);opacity:.85}.ts-veil b{display:inline-block;padding:0 4px;border-radius:5px;background:rgba(205,178,122,.28);letter-spacing:1px;filter:blur(2.5px)}' +
      '.ts-lock{flex:none;align-self:center;margin:0;max-width:100%;padding:7px 14px;border-radius:999px;border:1px solid rgba(205,178,122,.4);color:#ebd9aa;font-size:.84rem;text-align:center}' +
      '.ts-go{flex:none;width:100%;min-height:50px;border-radius:12px;border:1px solid #cdb27a;background:none;color:#ebd9aa;font:inherit;font-size:1rem;font-weight:700;cursor:pointer}.ts-go.ts-buy{border-color:#c8442f;background:#c8442f;color:#fff}' +
      '.ts-nav{display:flex;align-items:center;justify-content:center;gap:16px;padding:10px 14px 12px}.ts-nav button{min-height:44px;min-width:92px;border-radius:999px;border:1px solid rgba(205,178,122,.3);background:none;color:#e9e4d8;font:inherit;cursor:pointer}.ts-nav button:disabled{opacity:.35;cursor:default}.ts-nav span{min-width:6em;text-align:center;font-size:.86rem;color:#b1aca0}' +
      '@media (min-width:700px){.ts-slide{flex-basis:460px}.ts-track{padding-top:10px;padding-bottom:10px}.ts-tabs{justify-content:center}.ts-card{max-height:620px;align-self:center;height:100%}}' +
      '@media (max-height:660px){.ts-head h2{font-size:.92rem}.ts-card{padding:12px 16px}.ts-k{margin-bottom:4px}.ts-card h3{margin-bottom:6px;font-size:1.14rem}.ts-hook{margin-bottom:8px;font-size:.92rem;line-height:1.55}.ts-body{margin-bottom:8px;min-height:40px}.ts-veil{font-size:.88rem;line-height:1.6}.ts-veil p{margin-bottom:4px}.ts-go{min-height:44px}.ts-lock{padding:5px 12px}.ts-nav{padding:6px 14px 8px}}';
    (doc.head || doc.documentElement).appendChild(s);
  }

  var slides = function () { return el ? el.querySelectorAll('.ts-slide') : []; };
  function paintNav() {
    if (!el) return; var list = O.list, r = list[cur]; if (!r) return;
    el.querySelector('[data-ts-prev]').disabled = cur <= 0;
    el.querySelector('[data-ts-next]').disabled = cur >= list.length - 1;
    el.querySelector('.ts-count').textContent = (cur + 1) + ' / ' + list.length;
    [].forEach.call(el.querySelectorAll('[data-ts-tab]'), function (b) {
      var on = b.getAttribute('data-ts-tab') === r.world.id; b.setAttribute('aria-pressed', String(on));
      if (on) b.parentNode.scrollLeft = Math.max(0, b.offsetLeft - 60);
    });
  }
  function go(k, instant) {
    var all = slides(); if (!all.length) return;
    cur = Math.max(0, Math.min(all.length - 1, k));
    var t = el.querySelector('.ts-track'), s = all[cur];
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    O.lockScroll = Date.now() + (instant || reduce ? 60 : 500);   // 움직이는 동안 지나가는 칸이 번호를 덮어쓰지 않게
    t.scrollTo({ left: s.offsetLeft - (t.clientWidth - s.offsetWidth) / 2, behavior: instant || reduce ? 'auto' : 'smooth' });
    paintNav();
  }
  function onScroll() {
    if (raf) return;
    raf = root.requestAnimationFrame(function () {
      raf = 0; if (!el || Date.now() < O.lockScroll) return;
      var t = el.querySelector('.ts-track'), mid = t.scrollLeft + t.clientWidth / 2, best = 0, d = Infinity;
      [].forEach.call(slides(), function (s, i) { var x = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (x < d) { d = x; best = i; } });
      if (best !== cur) { cur = best; paintNav(); }
    });
  }
  function sheetOpen() { var d = root.document; return !!(d.getElementById('pw-sheet') || d.getElementById('pw-buyer-sheet')); }
  function visible() { return !!(el && el.isConnected && el.getClientRects().length); }
  function onKey(e) {
    if (!visible() || sheetOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    if (e.key === 'ArrowRight') go(cur + 1);
    else if (e.key === 'ArrowLeft') go(cur - 1);
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  function onClick(e) {
    if (e.target.closest('[data-ts-prev]')) { go(cur - 1); return; }
    if (e.target.closest('[data-ts-next]')) { go(cur + 1); return; }
    var tab = e.target.closest('[data-ts-tab]');
    if (tab) { for (var i = 0; i < O.list.length; i++) if (O.list[i].world.id === tab.getAttribute('data-ts-tab')) { go(i); break; } return; }
    var buy = e.target.closest('[data-ts-buy]');
    if (buy) { var b = O.list[+buy.getAttribute('data-ts-buy')]; if (b) O.onBuy(b.index); return; }
    var read = e.target.closest('[data-ts-read]');
    if (read) { var r = O.list[+read.getAttribute('data-ts-read')]; if (r) O.onRead(r.index); }
  }

  function track() { return rows(O).map(function (r, k, list) { return slideHtml(r, k, list, O.name); }).join(''); }

  // o: { host, chapters, worlds:[{id,name}], by:{worldId:[index]}, name: 이름, world: 들어온 주제, start: 읽던 장 index,
  //      keep: 보던 칸 id(다시 그릴 때), onRead(index), onBuy(index) }
  function mount(o) {
    var keep = o.keep || null; close(); css();
    O = o; O.list = rows(o); O.lockScroll = 0; if (!O.list.length || !o.host) { O = null; return false; }
    var doc = root.document, worlds = o.worlds.filter(function (w) { return O.list.some(function (r) { return r.world.id === w.id; }); });
    el = doc.createElement('div'); el.className = 'ts-root'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', '전체 주제 넘겨 보기');
    el.innerHTML = '<div class="ts-head"><h2>옆으로 넘겨 전체 주제 보기</h2></div>' +
      '<div class="ts-tabs">' + worlds.map(function (w) { return '<button type="button" data-ts-tab="' + esc(w.id) + '" aria-pressed="false">' + esc(w.name) + '</button>'; }).join('') + '</div>' +
      '<div class="ts-track">' + track() + '</div>' +
      '<div class="ts-nav"><button type="button" data-ts-prev>‹ 이전</button><span class="ts-count" aria-live="polite"></span><button type="button" data-ts-next>다음 ›</button></div>';
    el.addEventListener('click', onClick);
    el.querySelector('.ts-track').addEventListener('scroll', onScroll, { passive: true });
    o.host.appendChild(el);
    root.addEventListener('keydown', onKey, true); root.addEventListener('resize', onResize);
    var at = -1, i;
    for (i = 0; i < O.list.length && at < 0; i++) if (keep && O.list[i].chapter.id === keep) at = i;
    for (i = 0; i < O.list.length && at < 0; i++) if (O.list[i].index === o.start && (!o.world || O.list[i].world.id === o.world)) at = i;
    for (i = 0; i < O.list.length && at < 0; i++) if (O.list[i].world.id === o.world) at = i;
    go(Math.max(0, at), true);
    return true;
  }
  // 지금 보고 있는 칸(같은 화면을 다시 그릴 때 자리를 지킨다). 화면에 없으면 null
  function currentId() { return visible() && O.list[cur] ? O.list[cur].chapter.id : null; }
  function onResize() { if (visible()) go(cur, true); }
  // 구매·로그인 정보가 뒤늦게 오면 잠금 표시만 다시 그린다(보던 칸 유지)
  function refresh() { if (!el) return; el.querySelector('.ts-track').innerHTML = track(); go(cur, true); }
  function close() {
    if (!el) return;
    root.removeEventListener('keydown', onKey, true); root.removeEventListener('resize', onResize);
    if (el.parentNode) el.parentNode.removeChild(el); el = null;
  }

  R.TopicSlides = { mount: mount, close: close, refresh: refresh, currentId: currentId, rows: rows, stateOf: stateOf, slideHtml: slideHtml, hookFor: hookFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.TopicSlides;
})(typeof window !== 'undefined' ? window : globalThis);
