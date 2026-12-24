// 무료 콘텐츠 코어(타로 합성기 · 오늘의 운세 결과 객체). 생성형 AI 를 쓰지 않는다. 브라우저·Node 겸용, 외부 의존 없음.
//  · 타로: 카드 DB(MantraCore.Tarot, 정/역방향·점수 구간) + 질문 분야 + 문장 조각(fragment) → 8개 구간(핵심 메시지·요약·상세·현재 흐름·좋은 방향·조심할 것·행동·한마디)
//          조각은 기본 문구(이 파일) 위에 관리자가 카드별로 덮어쓴다(/api/free-content). seed 를 저장하면 같은 결과를 다시 열어도 문장이 바뀌지 않는다.
//  · 오늘의 운세: 엔진 값(Manse.ilun / evaluateDomainLuck / careerLuckActivation)을 todayData 로 읽고 → DailyFortuneResult(점수·단계·분야별 상세·행동·근거·다음 콘텐츠)로 만든다.
//          점수는 엔진 값 그대로이며 이 파일은 점수를 새로 만들지 않는다. 문장은 엔진이 낸 단계·등급(높음/무난/낮음)에 맞는 조각을 고를 뿐이다.
(function (root) {
  'use strict';
  var FC = {};

  /* ───────── 결정적 난수 (seed → 같은 선택) ───────── */
  function hash(s) { s = String(s); var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0; } return h >>> 0; }
  function rng(seed) { var a = hash(seed); return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(arr, seed) { return arr && arr.length ? arr[Math.floor(rng(seed)() * arr.length)] : ''; }
  function pickN(arr, n, seed) { var a = (arr || []).slice(), r = rng(seed), out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; }
  FC.hash = hash; FC.pick = pick;
  var fill = function (s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); };
  var arr = function (x) { return Array.isArray(x) ? x.filter(function (s) { return typeof s === 'string' && s.trim(); }) : []; };

  /* ═══════════════════════ 타로 ═══════════════════════ */
  var CATS = { today: 'TODAY', love: 'LOVE', money: 'MONEY', work: 'WORK', yesno: 'YES_NO' };
  var SLOTS = ['headline', 'summary', 'detail', 'currentFlow', 'opportunity', 'caution', 'action', 'closingMessage'];
  var SLOT_KO = { headline: '핵심 메시지', summary: '요약', detail: '상세 해석', currentFlow: '지금의 흐름', opportunity: '좋은 방향', caution: '조심할 것', action: '오늘 해볼 것', closingMessage: '오늘의 한마디' };
  var DOM = { today: '오늘 하루', love: '관계의 흐름', money: '돈의 흐름', work: '일의 흐름', yesno: '지금의 질문' };
  var toneOf = function (bi) { return bi <= 1 ? 'up' : bi === 2 ? 'mix' : 'care'; };

  // 분야와 상관없이 톤(밝음·조율·신중)마다 공유하는 조각. {kw}=카드 키워드 {dom}=분야 표현 {nm}=카드 이름
  var T_SHARED = {
    summary: {
      up: ["{nm} 카드는 {dom}에 '{kw}'의 기운이 열려 있다고 말합니다.", "지금 {dom}은 '{kw}' 쪽으로 바람이 불고 있습니다.", "{dom}에서 '{kw}'이(가) 힘을 받는 흐름의 카드입니다."],
      mix: ["{nm} 카드는 {dom}에 '{kw}'의 기운이 있지만 한쪽으로 기울지 않았다고 말합니다.", "지금 {dom}은 '{kw}'이(가) 중심이면서 조율이 필요한 상태입니다.", "{dom}에서 '{kw}'을(를) 어떻게 다루느냐에 따라 결이 달라지는 카드입니다."],
      care: ["{nm} 카드는 {dom}에서 '{kw}' 쪽을 먼저 돌아보라고 말합니다.", "지금 {dom}은 속도를 내기보다 '{kw}'을(를) 점검해야 하는 흐름입니다.", "{dom}에서 '{kw}'이(가) 신호로 올라온 카드입니다. 서두르지 않는 편이 낫습니다."]
    },
    detailA: {
      up: ["이 카드는 흐름이 막혀 있기보다 열려 있다는 신호로 읽습니다. 다만 열려 있다는 것과 저절로 된다는 것은 다릅니다. 방향을 정하고 움직일 때 비로소 힘이 실립니다.", "좋은 기운이 들어와 있는 카드입니다. 이럴 때는 완벽한 준비를 기다리기보다 지금 할 수 있는 한 걸음을 떼는 쪽이 흐름을 살립니다.", "분위기가 나에게 우호적인 편입니다. 이 흐름을 알아차리고 한 가지에 힘을 모으면 체감하는 변화가 커질 수 있습니다."],
      mix: ["이 카드는 좋고 나쁨을 가르기보다 조율을 요구합니다. 한쪽으로 쏠리지 않게 속도와 방향을 맞춰 가면 무난하게 풀립니다.", "기회와 부담이 함께 있는 카드입니다. 무엇을 남기고 무엇을 내려놓을지 정하는 순간 흐름이 정리되기 시작합니다.", "지금은 결과를 서두르기보다 균형을 보는 때입니다. 작은 조정 하나가 전체 분위기를 바꿀 수 있습니다."],
      care: ["이 카드는 지금 밀어붙이기보다 점검하고 정리하라는 쪽에 가깝습니다. 어려움을 예고한다기보다 속도를 낮추면 얻는 것이 많다는 뜻으로 읽어 주세요.", "서두를수록 놓치는 것이 생기기 쉬운 카드입니다. 이미 가진 것을 확인하고 불필요한 것을 덜어내면 흐름이 가벼워집니다.", "신호가 안쪽에 쌓여 있는 상태입니다. 바깥으로 무언가를 더 벌이기 전에 안을 먼저 정돈하면 다음 선택이 쉬워집니다."]
    },
    flow: {
      up: ["지금은 '{kw}'의 에너지를 마음껏 써도 괜찮은 때입니다.", "흐름이 앞에서 끌어 주는 때라, 망설임이 가장 큰 걸림돌입니다.", "주변 여건이 나를 돕는 쪽으로 기울어 있습니다."],
      mix: ["지금은 '{kw}'과(와) 그 반대편 사이에서 균형을 잡는 시기입니다.", "큰 결정보다 작은 조정이 어울리는 때입니다.", "흐름이 완전히 열리지도 닫히지도 않은, 지켜보며 맞춰 가는 구간입니다."],
      care: ["지금은 '{kw}'이(가) 과해지거나 막혀 있지 않은지 살펴볼 때입니다.", "속도보다 정확도가 중요한 구간입니다.", "에너지를 아끼며 안을 채우는 쪽이 이 흐름과 잘 맞습니다."]
    },
    closing: {
      up: ["좋은 흐름은 알아본 사람의 것입니다. 오늘 한 걸음 내디뎌 보세요.", "지금의 기세를 믿되, 한 번에 하나씩 해 나가세요.", "문이 열려 있을 때 가볍게 걸어 들어가면 됩니다."],
      mix: ["균형을 잡는 일은 느려 보여도 가장 멀리 갑니다.", "정하지 못한 것은 오늘 하나만 정해 보세요.", "조율은 약함이 아니라 감각입니다."],
      care: ["멈추는 것도 하나의 선택입니다. 오늘은 안을 먼저 채우세요.", "서두르지 않은 만큼 선택은 더 선명해집니다.", "내려놓은 자리에 다음 기회가 들어옵니다."]
    }
  };
  // 분야 × 톤마다 다른 조각. 같은 카드라도 질문 분야에 따라 읽는 장면이 달라진다.
  var T_CAT = {
    today: {
      up: { headline: ["오늘은 기운을 믿고 움직여도 좋은 날.", "하루의 중심이 나에게 있는 날.", "미뤄 둔 한 가지를 오늘 꺼내 보세요."], detailB: ["일정 중 가장 마음이 가는 것부터 시작해 보세요. 오늘은 의욕이 곧 방향이 되기 쉽습니다.", "사람을 만나거나 연락을 하는 일에서도 흐름이 부드럽습니다. 먼저 손을 내밀어 보세요."], opportunity: ["하고 싶었던 일의 첫 단계를 오늘 시작하면 이후가 쉬워집니다.", "작게라도 결과를 눈에 보이게 만들면 자신감이 붙는 날입니다."], caution: ["기세에 취해 일정을 과하게 채우지 마세요.", "들뜬 상태에서 한 약속은 나중에 부담이 될 수 있습니다.", "남과 비교하며 속도를 높이면 흐름이 흐트러집니다."], action: ["가장 하고 싶은 일 하나를 30분만 먼저 해 보기", "미뤄 둔 연락 한 통 보내기", "오늘 할 일을 세 가지로 줄여 적기", "잠깐 걸으며 기분 좋은 생각 하나 떠올리기"] },
      mix: { headline: ["오늘은 속도보다 균형을 맞추는 날.", "정하기 전에 한 번 더 살피면 좋은 날.", "가볍게 조율하면 풀리는 날."], detailB: ["할 일과 쉬는 시간의 비율을 의식해서 나눠 보세요. 한쪽으로 몰리면 저녁에 지치기 쉽습니다.", "오전에는 정리, 오후에는 실행처럼 구분해 보면 하루가 한결 매끄럽습니다."], opportunity: ["우선순위를 하나 정하는 것만으로 하루가 정돈됩니다.", "도움을 요청하면 생각보다 쉽게 풀리는 일이 있습니다."], caution: ["이것저것 손대다 아무것도 끝내지 못하는 상황을 조심하세요.", "결정을 미루기만 하면 같은 고민이 반복됩니다."], action: ["해야 할 일 중 하나만 오늘 끝내기", "일정 사이에 10분 쉬는 틈 넣기", "고민 중인 것을 한 줄로 적어 보기", "저녁에 하루를 두 줄로 돌아보기"] },
      care: { headline: ["오늘은 더 하기보다 덜어내기 좋은 날.", "안을 정돈하면 밖이 편해지는 날.", "속도를 낮추면 보이는 것이 있는 날."], detailB: ["새로운 약속이나 결정을 늘리기보다 이미 있는 일을 정리하는 쪽이 어울립니다.", "몸과 마음의 리듬을 먼저 살피세요. 쉬는 것도 오늘의 중요한 일정입니다."], opportunity: ["밀린 정리를 하나 끝내면 마음이 가벼워집니다.", "혼자 있는 시간을 확보하면 생각이 선명해집니다."], caution: ["급한 마음에 결론을 내리지 마세요.", "피곤할 때 하는 말과 약속은 후회로 남기 쉽습니다.", "해야 한다는 압박으로 일정을 억지로 채우지 마세요."], action: ["오늘 하지 않아도 되는 일 하나 지우기", "휴대폰 없이 10분 쉬기", "책상이나 가방 한 곳 정리하기", "일찍 잠자리에 들 준비하기"] }
    },
    love: {
      up: { headline: ["마음을 표현하면 닿는 날.", "관계에 온기가 도는 흐름.", "먼저 다가가도 괜찮은 때."], detailB: ["상대를 향한 마음이 분명할수록 말과 행동도 자연스러워집니다. 솔직함이 가장 좋은 매력이 되는 시기입니다.", "기존 관계에서는 고마움을, 새로운 만남에서는 관심을 가볍게 표현해 보세요."], opportunity: ["짧은 안부나 작은 선물처럼 부담 없는 표현이 관계를 한 단계 가깝게 합니다.", "상대의 이야기를 끝까지 들어 주면 신뢰가 쌓입니다."], caution: ["기대가 앞서 상대의 속도를 놓치지 마세요.", "분위기에 들떠 마음에 없는 약속을 하지 마세요.", "감정이 커질수록 상대의 입장을 한 번 더 헤아리세요."], action: ["고마웠던 점 한 가지를 말로 전하기", "상대의 근황을 묻는 메시지 보내기", "대화할 때 휴대폰 내려놓기", "내가 원하는 관계의 모습 한 줄 적어 보기"] },
      mix: { headline: ["가까워지는 중에도 거리 조절이 필요한 때.", "마음과 속도를 맞춰 가는 흐름.", "대화의 온도를 맞추면 풀리는 관계."], detailB: ["서로 원하는 속도가 조금 다를 수 있습니다. 확인하는 질문 하나가 오해를 줄여 줍니다.", "감정이 오르내리는 시기라 같은 말도 다르게 들릴 수 있습니다. 표현을 부드럽게 다듬어 보세요."], opportunity: ["서로의 기대를 말로 꺼내 놓으면 관계가 편안해집니다.", "상대의 사정을 묻는 질문이 거리를 좁혀 줍니다."], caution: ["속마음을 돌려 말해 오해를 키우지 마세요.", "상대의 반응을 혼자 해석해 결론 내리지 마세요."], action: ["궁금한 점 한 가지를 솔직하게 물어보기", "서운했던 것을 비난 없이 한 문장으로 말해 보기", "혼자 곱씹는 대신 직접 확인하기", "상대와의 공통 관심사 떠올려 보기"] },
      care: { headline: ["관계는 지금 거리부터 살필 때.", "서두르지 않을수록 마음이 선명해지는 때.", "나의 마음을 먼저 돌보는 흐름."], detailB: ["상대를 향한 기대와 현실의 거리를 차분히 살펴볼 시기입니다. 답을 재촉하기보다 여유를 두는 편이 좋습니다.", "마음이 복잡할 때는 관계보다 나의 감정부터 정리해 보세요. 그러면 하고 싶은 말이 분명해집니다."], opportunity: ["잠시 거리를 두면 서로의 소중함을 다시 보게 되기도 합니다.", "내 감정을 글로 정리하면 대화가 한결 쉬워집니다."], caution: ["감정이 격한 상태에서 중요한 이야기를 꺼내지 마세요.", "상대의 연락 빈도로 마음을 단정하지 마세요.", "외로움 때문에 관계를 서둘러 정하지 마세요."], action: ["연락을 기다리는 시간에 나를 위한 일 하나 하기", "지금 느끼는 감정을 세 단어로 적어 보기", "중요한 대화는 내일로 미뤄 보기", "친구나 가까운 사람과 편하게 이야기하기"] }
    },
    money: {
      up: { headline: ["돈의 길이 열려 있으니 계획을 세울 때.", "들어오는 흐름을 잘 받아 둘 때.", "준비한 것을 실행에 옮겨도 좋은 때."], detailB: ["수입이 늘어날 여지가 있는 흐름입니다. 들어오는 돈의 쓰임을 미리 정해 두면 남는 돈이 달라집니다.", "기회가 보인다면 규모를 작게 시작해 확인하며 키우는 방식이 안전합니다."], opportunity: ["준비해 온 제안이나 거래는 지금 꺼내 보기 좋습니다.", "들어온 수입의 일부를 먼저 저축으로 옮겨 두면 흐름이 단단해집니다."], caution: ["기분이 좋을 때의 지출이 가장 크게 새어 나갑니다.", "한 번에 크게 거는 결정은 피하고 나눠서 진행하세요.", "남의 말만 듣고 움직이지 말고 직접 확인하세요."], action: ["이번 달 들어올 돈과 쓸 돈을 한 장에 적기", "수입의 일부를 먼저 저축 계좌로 옮기기", "제안서나 견적 하나 정리해 보내기", "구독·자동결제 목록 한 번 훑어보기"] },
      mix: { headline: ["벌이기와 지키기의 균형을 볼 때.", "큰 결정보다 숫자 확인이 먼저인 때.", "들어오는 만큼 나가는 흐름을 점검할 때."], detailB: ["수입과 지출이 함께 움직이는 시기입니다. 어디에 얼마가 나가는지 눈으로 확인하면 판단이 쉬워집니다.", "새 지출을 늘리기 전에 이미 쓰고 있는 항목의 효율부터 따져 보세요."], opportunity: ["고정비 하나를 줄이면 체감 여유가 생깁니다.", "대금이나 정산이 밀린 것이 있다면 오늘 확인해 보세요."], caution: ["필요와 욕구를 구분하지 않은 지출을 조심하세요.", "조급하게 수익을 기대하며 움직이지 마세요."], action: ["최근 지출 내역에서 반복되는 항목 찾기", "미수금이나 정산 대기 건 확인하기", "사고 싶은 것은 하루 뒤에 다시 판단하기", "예산을 항목별로 나눠 보기"] },
      care: { headline: ["지금은 더 벌기보다 새는 곳을 먼저 볼 때.", "돈을 움직이기 전에 흐름을 살필 때.", "확장보다 점검이 어울리는 때."], detailB: ["새로운 소비나 투자를 결정하기보다 이미 나가고 있는 돈과 반복 지출을 살펴보는 쪽이 좋습니다.", "수입을 늘리는 일보다 지출 구조를 정돈하는 일이 체감 효과가 큰 시기입니다."], opportunity: ["이미 진행 중인 일에서 결과를 회수하는 데 집중해 보세요.", "작은 고정지출 하나만 정리해도 마음의 부담이 줄어듭니다."], caution: ["충동구매와 조급한 투자 판단을 조심하세요.", "주변 사람의 말만 듣고 움직이지 마세요.", "손실을 만회하려고 한 번에 크게 거는 일은 피하세요."], action: ["자동결제나 고정지출 하나 확인하기", "이번 주 꼭 필요한 지출만 적어 보기", "큰 금액의 결정은 사흘 뒤로 미루기", "남은 현금과 곧 나갈 돈 비교하기"] }
    },
    work: {
      up: { headline: ["추진하면 성과가 보이는 때.", "맡은 일에 힘이 실리는 흐름.", "제안과 시도가 받아들여지기 쉬운 때."], detailB: ["일의 방향이 분명해지고 협업도 매끄럽습니다. 미뤄 둔 핵심 업무를 앞쪽으로 당겨 보세요.", "사업이나 프로젝트에서는 한 가지에 집중해 눈에 보이는 결과를 만드는 쪽이 유리합니다."], opportunity: ["중요한 제안이나 발표는 지금 꺼내 볼 만합니다.", "맡은 일의 결과를 정리해 공유하면 인정받기 쉽습니다."], caution: ["욕심으로 일을 한꺼번에 벌이지 마세요.", "속도를 내다 확인 단계를 건너뛰지 마세요.", "혼자 끌고 가기보다 필요한 사람에게 공유하세요."], action: ["가장 중요한 업무 하나를 오전에 끝내기", "미뤄 둔 제안이나 보고 정리해 보내기", "협업 상대에게 진행 상황 공유하기", "이번 주 목표를 세 줄로 적기"] },
      mix: { headline: ["속도보다 우선순위를 정할 때.", "집중과 협업의 균형이 필요한 때.", "일의 방향을 한 번 더 확인할 때."], detailB: ["할 일은 많은데 기준이 흐릿하면 에너지가 흩어집니다. 오늘 꼭 끝낼 일과 미룰 일을 나눠 보세요.", "회의나 소통에서 서로 다르게 이해한 부분이 없는지 확인하면 재작업을 줄일 수 있습니다."], opportunity: ["일의 순서를 다시 정리하면 막혀 있던 부분이 풀립니다.", "동료나 파트너의 의견을 듣는 것이 방향을 잡는 데 도움이 됩니다."], caution: ["확인 없이 진행해 다시 해야 하는 일을 만들지 마세요.", "결정을 계속 미루면 일정이 밀립니다."], action: ["오늘 할 일에 우선순위 번호 붙이기", "애매한 요청은 짧게 되물어 확인하기", "끝낼 일 하나와 미룰 일 하나 정하기", "진행 상황을 한 줄로 기록해 두기"] },
      care: { headline: ["확장보다 정리와 마무리가 어울리는 때.", "한 번 더 확인하면 빈틈이 줄어드는 때.", "새로 벌이기 전에 하던 일을 다질 때."], detailB: ["새 프로젝트를 늘리기보다 진행 중인 일의 문서와 기록, 점검을 챙기는 쪽이 성과로 이어집니다.", "무리한 일정은 오히려 품질을 떨어뜨리기 쉽습니다. 범위를 줄이고 완성도를 높이는 것이 좋습니다."], opportunity: ["미뤄 둔 문서·정산·점검을 정리하면 다음 단계가 편해집니다.", "일의 범위를 줄여 기한 안에 끝내는 경험이 신뢰를 쌓습니다."], caution: ["중요한 계약이나 결정은 서두르지 말고 한 번 더 검토하세요.", "과로로 실수가 늘어나지 않게 쉬는 시간을 지키세요.", "감정이 섞인 소통은 잠시 미루세요."], action: ["진행 중인 일의 체크리스트 점검하기", "중요 문서 한 번 더 읽어 보기", "새 요청은 내일 답하겠다고 말해 두기", "마감이 가까운 일부터 마무리하기"] }
    },
    yesno: {
      up: { headline: ["답은 YES에 가깝습니다.", "흐름은 그 방향을 지지합니다.", "움직여도 좋다는 신호입니다."], detailB: ["지금의 흐름은 질문에 긍정적으로 열려 있습니다. 다만 YES는 준비 없이 해도 된다는 뜻이 아니라 방향이 맞다는 뜻입니다.", "결정할 수 있는 상태라면 작은 단위로 먼저 시도해 보는 방식이 안전합니다."], opportunity: ["첫 걸음을 작게 시작하면 확신이 따라옵니다.", "미루던 결정을 오늘 정리해 볼 만합니다."], caution: ["긍정적인 신호에 기대 확인할 것을 건너뛰지 마세요.", "한 번에 모든 것을 거는 방식은 피하세요."], action: ["결정 후 첫 행동 하나를 정해 오늘 시작하기", "필요한 조건 두세 가지를 확인하기", "주변에 의견을 구할 사람 한 명 정하기", "시작 날짜를 달력에 적어 두기"] },
      mix: { headline: ["답은 조건부입니다.", "지금은 YES도 NO도 아닌 확인이 먼저.", "한 가지가 정리되면 YES에 가까워집니다."], detailB: ["흐름이 한쪽으로 기울지 않았습니다. 질문에 숨은 조건이 무엇인지 찾으면 답이 선명해집니다.", "무엇이 해결되면 괜찮을지 스스로에게 물어보세요. 그 조건이 곧 답의 열쇠입니다."], opportunity: ["부족한 정보 하나를 채우면 판단이 쉬워집니다.", "시기를 조금 조정하면 결과가 달라질 수 있습니다."], caution: ["조건을 확인하지 않고 결론부터 내리지 마세요.", "마음이 흔들린다고 급히 정하지 마세요."], action: ["이 결정의 조건을 세 가지로 적어 보기", "부족한 정보 하나를 오늘 알아보기", "결정 기한을 정해 두기", "최악과 최선의 경우를 한 줄씩 적어 보기"] },
      care: { headline: ["답은 NO에 가깝습니다. 지금은 아닌 때.", "서두르지 않는 쪽이 낫다는 신호.", "지금 말고 정비한 뒤에."], detailB: ["흐름은 지금 그 선택을 지지하지 않습니다. 영원한 NO가 아니라 준비와 시기를 다시 보라는 신호로 읽어 주세요.", "마음이 급할수록 한 박자 쉬는 것이 결과를 지킵니다. 보완할 부분이 무엇인지 확인해 보세요."], opportunity: ["부족한 부분을 보완한 뒤 다시 물어보면 답이 달라질 수 있습니다.", "지금 쉬어 가는 시간이 다음 선택을 단단하게 합니다."], caution: ["안 된다는 신호를 무시하고 밀어붙이지 마세요.", "결과에 집착해 다른 가능성을 닫지 마세요."], action: ["지금 결정하지 않고 일주일 뒤로 미루기", "보완해야 할 점 한 가지 적기", "대안이 될 방법 하나 생각해 보기", "마음을 가라앉히는 산책하기"] }
    }
  };
  var T_YN = { up: ['YES', 'YES · 그렇습니다'], mix: ['MAYBE', '조건부 · 조율이 필요합니다'], care: ['NO', 'NO · 지금은 아닙니다'] };

  FC.TAROT_SLOTS = SLOTS; FC.TAROT_SLOT_KO = SLOT_KO; FC.TAROT_CATS = CATS;
  FC.tarotDefaults = function (mode, tone) {
    var c = T_CAT[mode][tone], s = T_SHARED;
    return { headline: c.headline, summary: s.summary[tone], detail: s.detailA[tone].concat(c.detailB), currentFlow: s.flow[tone], opportunity: c.opportunity, caution: c.caution, action: c.action, closingMessage: s.closing[tone] };
  };
  // 관리자 override: ov.cards[카드id][up|rev][분야] = { 슬롯: [문장…] }  — 슬롯에 문장이 1개 이상 있으면 그 카드의 그 슬롯은 기본 문구 대신 이 문장들에서 고른다.
  FC.tarotAuthored = function (ov, id, rev, mode) { var o = ov && ov.tarot && ov.tarot.cards && ov.tarot.cards[id]; o = o && o[rev ? 'rev' : 'up']; return (o && o[mode]) || null; };
  // 카드 + 방향 + 분야 + seed → 결과. read() 는 기존 점수 구간·키워드를 그대로 쓴다(MantraCore.Tarot).
  FC.composeTarot = function (Tarot, id, rev, mode, seed, ov) {
    var base = Tarot.read(id, rev, mode); if (!base) return null;
    var card = base.card, tone = toneOf(base.bandIndex), def = FC.tarotDefaults(Tarot.modes[mode] ? mode : 'today', tone), au = FC.tarotAuthored(ov, id, rev, mode) || {}, src = {};
    var kw = String(base.keyword || ''), vars = { kw: kw, k1: kw.split('·')[0], nm: card.nameKo, dom: DOM[mode] || DOM.today };
    var sd = [seed, id, rev ? 'r' : 'u', mode].join('|'), P = function (slot) { var a = arr(au[slot]); src[slot] = a.length ? 'card' : 'default'; return a.length ? a : def[slot]; };
    var one = function (slot) { return fill(pick(P(slot), sd + slot), vars); };
    var dp = P('detail'), det = pickN(dp, 2, sd + 'detail').sort(function (a, b) { return dp.indexOf(a) - dp.indexOf(b); }).map(function (t) { return fill(t, vars); }); // 원래 순서(일반 해석 → 분야별 해석)를 유지
    var out = { card: card, rev: !!rev, mode: mode, category: CATS[mode] || 'TODAY', tone: tone, score: base.score, band: base.band, keyword: kw, seed: seed,
      headline: one('headline'), summary: one('summary'), detail: det, currentFlow: one('currentFlow'), opportunity: one('opportunity'), caution: one('caution'),
      actions: pickN(P('action'), 3, sd + 'action').map(function (t) { return fill(t, vars); }), closing: one('closingMessage'), source: src };
    var TS = root.TarotSymbols; out.art = TS && TS.read ? TS.read(id, rev, mode, tone) : null; // 카드 그림 상징(장면·상징·방향·주제 연결) — /report/hub/tarot-symbols.js, 없으면 null
    if (mode === 'yesno') { var yn = arr([au.yesNoResult]); out.verdict = base.verdict; out.verdictLabel = base.verdictLabel; out.yes = T_YN[tone]; void yn; }
    return out;
  };
  // 카드 하나의 분야별 작성 완성도(0~100): 8개 슬롯 중 채운 비율. 방향별·분야별.
  FC.tarotCompleteness = function (ov, id) {
    var res = { up: {}, rev: {}, total: 0 }, sum = 0, n = 0;
    ['up', 'rev'].forEach(function (o) { Object.keys(CATS).forEach(function (m) { var a = FC.tarotAuthored(ov, id, o === 'rev', m) || {}, k = SLOTS.filter(function (s) { return arr(a[s]).length; }).length; res[o][m] = Math.round(k / SLOTS.length * 100); sum += res[o][m]; n++; }); });
    res.total = Math.round(sum / n); return res;
  };

  /* ═══════════════════════ 오늘의 운세 ═══════════════════════ */
  var clamp = function (v) { return Math.max(0, Math.min(100, Math.round(v))); };
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var FLOW_LINE = { opportunity: '오늘은 기회를 발견하고 움직일 수 있는 날이에요.', expansion: '이미 하고 있는 일을 키우기 좋은 날이에요.', harvest: '쌓아 온 결과를 거두기 좋은 날이에요.', accumulation: '밖으로 나서기보다 안을 채우기 좋은 날이에요.' };

  // 엔진 값 읽기(기존 hub-saju.js todayData 와 같은 계산을 옮겨 왔다 — 점수·단계 산식은 그대로, ev 는 근거 표시용 추가 값). M: Manse
  // 2026-11-20: 오늘 한 줄(line)은 십신 한 줄(ten-god-luck.js DAY)을 쓰고, 모듈이 없으면 옛 문장(FLOW_LINE)
  FC.todayData = function (M, ch, nowMs, DAYMODE) {
    var now = nowMs || Date.now(), k = new Date(now + 9 * 3600e3), y = k.getUTCFullYear(), mo = k.getUTCMonth() + 1, d = k.getUTCDate();
    var il = M.ilun(ch, y, mo)[d - 1], ev = il.ev, f = ev.flow, key = f.primaryFlow, cond = f.condition.name;
    var dm = M.evaluateDomainLuck(ch, il, 'ilun', { ms: Date.UTC(y, mo - 1, d, 3) }), career = null;
    try { var top = (M.careerProfile(ch).top || []).slice(0, 3).map(function (c) { return c.category; }), a = M.careerLuckActivation(ch, il); if (top.length) career = clamp(top.reduce(function (s, c) { return s + (a[c] || 0); }, 0) / top.length); } catch (e) { }
    var note = [];
    if (cond === '주의' || cond === '부담') note.push('다만 무리한 확장은 피하세요.');
    if (f.overlays.volatility.active) note.push('변화 신호가 있어 일정에 여유를 두세요.');
    if (f.overlays.defense.active) note.push('부담이 커질 수 있어 컨디션을 먼저 챙기세요.');
    var mode = (DAYMODE || {})[ev.phase] || [];
    // 화면에 보이는 등급(2026-11-20): 만세력과 같은 좋음·무난·조심(/luck-grade.js). cond(엔진 상태 순풍·보통·주의·부담)는 문장 고르기용으로만 남긴다.
    var LG = root.MantraLuckGrade, gr = LG ? LG.flow(ev.fitScore, M) : null;
    return {
      y: y, mo: mo, d: d, dow: DOW[k.getUTCDay()], gz: M.gzName(il), score: clamp((ev.fitScore + 100) / 2), flowKey: key, phase: ev.phase, flowLabel: M.flowLabel(ev, { overlay: 'top' }), tg: il.stemTG || '', tgBranch: il.branchTG || '', cond: cond, grade: gr ? gr.n : cond, gradeDay: gr ? { good: '좋은 날', ok: '무난한 날', care: '조심할 날' }[gr.k] : cond + '의 날',
      line: (root.MantraTenGodLuck && root.MantraTenGodLuck.DAY[il.stemTG] ? '오늘은 ' + root.MantraTenGodLuck.DAY[il.stemTG] + '이에요.' : FLOW_LINE[key] || ''), notes: note, todo: mode[2] || '', meaning: mode[1] || '',
      fields: (function () {
        // 2026-11-25 분야 지표 풀이: 등급 g(좋음·무난·조심 — 이 사주의 평소 수준과 견준 값, /luck-grade.js 지표 기준)와 그날 오행을 그 분야 말로(th, /luck-element-theme.js). 점수·단계(b)는 엔진 값 그대로
        var LT = root.MantraLuckTheme, DK = { money: 'wealth', work: 'career', love: 'love', health: 'health' };
        var gOf = function (dk, sc) { if (!LG || dk === 'career') return null; try { var g = LG.metric(dk, sc); return { k: g.k, n: g.n }; } catch (e) { return null; } };
        var thOf = function (dk, sc, g) { if (!LT || !LT.readDomain) return null; try { var r = LT.readDomain(M, ch, il, 'ilun', dk, { score: sc, grade: g ? g.k : null }); return r ? { hanja: r.hanja, el: r.elName, area: r.area, words: r.words, rec: String(r.recommend[0] || '').replace(/이 시기에?/g, '이날'), care: String((r.caution || [])[0] || '').replace(/이 시기에?/g, '이날') } : null; } catch (e) { return null; } };
        var mk = function (k, sc, b) { var dk = DK[k], g = gOf(dk, sc); return { s: sc, b: b, g: g, hook: g && LT && LT.gradeLine ? LT.gradeLine(dk, g.k) : '', th: thOf(dk, sc, g) }; };
        return { money: mk('money', dm.wealth.score, dm.wealth.band), work: career == null ? null : mk('work', career, M.domainBand('careerActivation', career)), love: mk('love', dm.love.score, dm.love.band), health: mk('health', dm.health.score, dm.health.band) };
      })(),
      // 근거 표시용(엔진이 이미 계산한 값을 옮겨 담기만 함)
      ev: { gz: M.gzNameK ? M.gzNameK(il) : '', stemTG: il.stemTG, branchTG: il.branchTG, flows: f.flows || {}, secondary: f.secondaryFlow, reasons: (f.reasons || []).slice(0, 6), relations: (ev.relations || []).slice(0, 8),
        volatile: !!f.overlays.volatility.active, defense: !!f.overlays.defense.active, domain: { money: { summary: dm.wealth.summary, reasons: (dm.wealth.reasons || []).slice(0, 4) }, love: { summary: dm.love.summary, reasons: (dm.love.reasons || []).slice(0, 4) }, health: { summary: dm.health.summary, reasons: (dm.health.reasons || []).slice(0, 4) } } },
    };
  };

  var PH = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];   // 문장 조각 키 = 일진 천간 십신(2026-11-20)
  var dTone = function (cond) { return cond === '순풍' ? 'go' : cond === '보통' ? 'steady' : 'care'; };
  var lvOf = function (band) { return /높음$/.test(band) && !/부담/.test(band) ? 'high' : band === '무난' ? 'mid' : 'low'; };
  var LV_KO = { high: '높음', mid: '무난', low: '낮음' };

  // 문장 조각 기본값. 관리자가 같은 경로(예: fields.money.low.detail)를 덮어쓸 수 있다.
  var D = {
    // 2026-11-20: 오늘의 운세 문장은 그날 일진 천간의 십신(엔진 stemTG) 기준. 옛 6분류 키(기회기 등)는 쓰지 않는다
    head: {비견: {go: ['내 방식대로 밀고 가면 풀리는 날.', '혼자 결정해도 힘이 실리는 날.'],steady: ['내 페이스를 지키면 되는 날.', '남의 속도에 맞추지 않아도 되는 날.'],care: ['고집과 소신 사이를 살피는 날.', '혼자 다 떠안지 않는 날.']},겁재: {go: ['승부욕이 힘이 되는 날.', '경쟁 속에서 치고 나가기 좋은 날.'],steady: ['내 몫을 챙기면 되는 날.', '비교보다 내 기준이 필요한 날.'],care: ['지출과 경쟁을 조심하는 날.', '빌려주고 보증 서는 일은 미루는 날.']},식신: {go: ['손이 가는 대로 결과가 나오는 날.', '잘하는 걸 마음껏 해도 되는 날.'],steady: ['하던 일을 하나 끝내는 날.', '여유 속에서 만들어 가는 날.'],care: ['편안함에 늘어지지 않는 날.', '먹고 쉬는 것도 적당히 하는 날.']},상관: {go: ['말과 아이디어가 통하는 날.', '나를 드러내기 좋은 날.'],steady: ['고칠 점이 잘 보이는 날.', '표현을 다듬어 내놓는 날.'],care: ['말 한마디를 고르는 날.', '감정 실린 메시지는 묵혀 두는 날.']},편재: {go: ['돈과 사람이 크게 움직이는 날.', '판을 넓혀 보기 좋은 날.'],steady: ['돈 이야기에 귀 기울이는 날.', '밖으로 다니며 기회를 살피는 날.'],care: ['충동 결제를 조심하는 날.', '큰돈은 하루 자고 정하는 날.']},정재: {go: ['꼼꼼함이 그대로 이득이 되는 날.', '정리한 만큼 돌아오는 날.'],steady: ['숫자를 맞추는 날.', '살림과 일정을 챙기는 날.'],care: ['아끼되 인색하지 않은 날.', '작은 돈에 시간을 너무 쓰지 않는 날.']},편관: {go: ['압박을 실력으로 바꾸는 날.', '어려운 일을 해내는 날.'],steady: ['급한 일부터 처리하는 날.', '긴장 속에서 집중하는 날.'],care: ['무리하지 않고 버티는 날.', '피곤할 때 큰 결정은 미루는 날.']},정관: {go: ['성실함이 인정받는 날.', '규칙대로 할수록 빛나는 날.'],steady: ['정해진 절차를 따르는 날.', '약속을 지키는 날.'],care: ['체면보다 속마음을 챙기는 날.', '틀에 갇히지 않는 날.']},편인: {go: ['직감이 잘 맞는 날.', '혼자 파고들수록 깊어지는 날.'],steady: ['조용히 공부하기 좋은 날.', '생각을 정리하는 날.'],care: ['걱정을 키우지 않는 날.', '혼자 결론 내리지 않는 날.']},정인: {go: ['도움이 들어오는 날.', '배운 것이 힘이 되는 날.'],steady: ['배우고 정리하는 날.', '서류를 챙기는 날.'],care: ['기대기만 하지 않는 날.', '준비만 하다 멈추지 않는 날.']}},
    core: {비견: {go: ['내 판단에 힘이 실리는 흐름이에요. 미뤄 둔 결정이 있다면 오늘 스스로 정해 보세요.', '비슷한 처지의 사람과 말이 잘 통하는 날이에요. 같이 할 일이 있다면 이야기를 꺼내 보세요.'],steady: ['남에게 맞추기보다 내 계획대로 하나씩 해 나가면 되는 날이에요.', '내 일에 집중하기 좋은 날이에요. 오늘 끝낼 일 하나를 먼저 정하세요.'],care: ['사소한 의견 차이가 자존심 싸움으로 번지기 쉬운 날이에요. 한 번은 양보해 보세요.', '혼자 다 하려다 지치기 쉬운 날이에요. 도움을 청하는 것도 실력이에요.']},겁재: {go: ['지고 싶지 않은 마음이 추진력이 되는 날이에요. 겨뤄 볼 일이 있다면 준비해서 나서 보세요.', '사람이 모이고 판이 커지기 쉬운 날이에요. 내 몫과 역할을 분명히 해 두면 좋아요.'],steady: ['남과 비교하기보다 내가 챙길 것을 챙기면 되는 날이에요.', '나눠 내야 할 비용이나 약속이 생기기 쉬운 날이에요. 기준을 미리 정해 두세요.'],care: ['돈과 사람이 함께 새기 쉬운 날이에요. 큰 지출과 빌려주는 일은 하루 미뤄 보세요.', '경쟁심에 감정이 실리기 쉬운 날이에요. 말 한마디를 아끼면 손해가 줄어들어요.']},식신: {go: ['손에 익은 일이 결과물로 이어지기 쉬운 날이에요. 만들고 싶던 것을 꺼내 보세요.', '표정과 몸이 편안해지는 흐름이에요. 즐기면서 한 일이 좋은 결과로 남아요.'],steady: ['익숙한 일을 하나씩 끝내는 재미가 있는 날이에요. 마무리할 작업 하나를 고르세요.', '여유를 가지고 꾸준히 하면 되는 날이에요. 서두를 필요는 없어요.'],care: ['편안함이 길어지면 마감이 밀리기 쉬운 날이에요. 해야 할 일 하나만은 끝내 두세요.', '과식·과음으로 컨디션이 흐트러지기 쉬운 날이에요. 쉬는 것도 적당히 하세요.']},상관: {go: ['아이디어와 말솜씨가 빛나기 쉬운 날이에요. 발표·글·제안처럼 나를 드러내는 일에 나서 보세요.', '답답하던 방식을 바꿀 힘이 생기는 날이에요. 개선안을 정리해서 내놓아 보세요.'],steady: ['고치고 싶은 것이 눈에 잘 띄는 날이에요. 메모해 두었다가 정리된 안으로 내세요.', '표현하고 싶은 마음이 커지는 날이에요. 한 번 다듬고 내놓으면 반응이 좋아요.'],care: ['바른말도 날카롭게 들리기 쉬운 날이에요. 중요한 말은 한 번 써 보고 하세요.', '규칙이나 윗사람과 부딪히기 쉬운 날이에요. 감정이 실린 메시지는 하루 묵혀 두세요.']},편재: {go: ['활동 반경이 넓어지고 돈 이야기가 오가기 쉬운 날이에요. 거래나 제안을 적극적으로 살펴보세요.', '사람을 만나면서 기회가 생기기 쉬운 날이에요. 약속과 모임을 가볍게 넘기지 마세요.'],steady: ['부수입이나 할인처럼 돈과 관련된 정보가 눈에 띄는 날이에요. 필요한 것만 챙기세요.', '바깥 활동이 늘기 쉬운 날이에요. 일정 사이에 여유를 두면 좋아요.'],care: ['크게 벌고 싶은 마음에 무리하기 쉬운 날이에요. 검증 안 된 투자와 충동 결제는 쉬어 가세요.', '돈이 들어온 만큼 나가기도 쉬운 날이에요. 오늘 쓴 돈을 한 번 정리해 보세요.']},정재: {go: ['정산·청구·계약처럼 숫자를 맞추는 일이 잘 풀리는 날이에요. 미뤄 둔 돈 정리를 해 보세요.', '꾸준히 해 온 일이 안정된 결과로 돌아오기 쉬운 날이에요. 기록을 남겨 두세요.'],steady: ['꼼꼼하게 챙길수록 손해가 줄어드는 날이에요. 고정 지출을 한 번 점검해 보세요.', '살림과 일정을 정리하기 좋은 날이에요. 작은 정돈이 마음을 편하게 해요.'],care: ['아끼는 데만 집중하다 꼭 필요한 데까지 막기 쉬운 날이에요. 쓸 곳은 쓰세요.', '작은 손익을 따지느라 시간을 많이 쓰기 쉬운 날이에요. 큰 것부터 보세요.']},편관: {go: ['까다로운 일이 들어와도 해낼 힘이 있는 날이에요. 잘 넘기면 믿음이 따라와요.', '책임이 큰 일을 맡기 쉬운 날이에요. 피하지 말고 정면으로 다뤄 보세요.'],steady: ['마감과 급한 지시가 몰리기 쉬운 날이에요. 가장 급한 일 하나에 힘을 모으세요.', '긴장감이 집중력을 높여 주는 날이에요. 짧게 끊어 쉬면서 하세요.'],care: ['압박이 커서 몸과 마음이 지치기 쉬운 날이에요. 오늘은 버티는 것만으로 충분해요.', '피곤할 때 운전·운동·다툼을 조심하세요. 큰 결정은 컨디션이 돌아온 뒤에 하세요.']},정관: {go: ['맡은 일을 약속대로 해내는 모습이 신뢰로 이어지는 날이에요. 공식적인 일을 챙겨 보세요.', '평가·보고·서류처럼 기록으로 남는 일이 잘 풀리기 쉬운 날이에요.'],steady: ['정해진 절차와 일정을 지키면 일이 매끄러운 날이에요. 마감 날짜를 한 번 정리하세요.', '보고와 약속처럼 형식이 중요한 일이 많은 날이에요. 하나씩 챙기면 돼요.'],care: ['체면 때문에 할 말을 삼키기 쉬운 날이에요. 꼭 필요한 말은 정중하게 하세요.', '틀에 맞추느라 융통성을 잃기 쉬운 날이에요. 한 가지는 내 방식으로 해 보세요.']},편인: {go: ['남다른 아이디어와 직감이 잘 맞기 쉬운 날이에요. 꽂힌 주제를 깊이 파고들어 보세요.', '전문 기술이나 특이한 관심사가 힘이 되는 날이에요. 남이 안 하는 쪽을 살펴보세요.'],steady: ['조용히 공부하거나 정리하는 일이 잘 되는 날이에요. 혼자만의 시간을 확보하세요.', '생각이 많아지는 날이에요. 떠오른 것을 적어 두면 정리가 쉬워져요.'],care: ['의심과 걱정이 커지기 쉬운 날이에요. 혼자 결론 내리지 말고 한 사람에게 물어보세요.', '계획이 자주 바뀌기 쉬운 날이에요. 오늘 할 일은 하나만 정해 두세요.']},정인: {go: ['막힐 때 손 내밀어 주는 사람이 나타나기 쉬운 날이에요. 도움을 청해 보세요.', '공부·시험·문서처럼 나를 받쳐 주는 일이 잘 풀리기 쉬운 날이에요.'],steady: ['책·강의·조언이 잘 들어오는 날이에요. 배운 것을 한 줄로 정리해 두세요.', '서류와 계약을 차분히 챙기기 좋은 날이에요. 빠진 것이 없는지 확인하세요.'],care: ['남의 결정에 기대기 쉬운 날이에요. 마지막 판단은 내가 하세요.', '준비만 하다 실행을 미루기 쉬운 날이에요. 작게라도 오늘 하나는 시작하세요.']}},
    summary2: { go: ['컨디션과 흐름이 모두 도와주는 편이니 하고 싶은 일을 미루지 마세요.', '흐름이 받쳐 주는 날이니 과하지 않은 선에서 적극적으로 움직여도 좋아요.'], steady: ['특별히 앞서가지도 처지지도 않는 무난한 흐름이에요. 하루의 우선순위만 분명히 하면 충분해요.', '큰 변동 없이 흘러가는 날이에요. 작은 일을 차곡차곡 끝내는 것이 이득이에요.'], care: ['오늘은 흐름이 조심스러운 편이에요. 일정에 여유를 두고, 중요한 결정은 한 번 더 확인하세요.', '무리하면 피로가 쌓이기 쉬운 날이에요. 속도를 낮추고 필요한 일만 챙기세요.'] },
    fields: {
      money: {
        high: { detail: ['재물 흐름이 비교적 좋은 날이에요. 들어올 돈과 받을 돈을 확인하기 좋아요.', '수입과 관련된 소식이나 기회가 눈에 띌 수 있어요. 규모는 작게 시작해 확인하며 키우세요.', '돈과 관련한 판단이 평소보다 선명한 날이에요.'], good: ['정산이나 청구 확인', '수입 계획 정리', '저축 계좌로 일부 옮기기', '견적·제안 정리'], caution: ['기분 좋을 때의 충동 지출', '한 번에 크게 거는 결정', '남의 말만 듣고 움직이기'] },
        mid: { detail: ['재물 흐름은 무난해요. 크게 늘거나 줄기보다 지금 구조를 유지하기 좋은 날이에요.', '돈의 움직임이 평범한 날이에요. 계획한 지출만 하고 불필요한 지출은 한 번 더 생각해 보세요.', '큰 기회보다 꾸준한 관리가 이득이 되는 흐름이에요.'], good: ['가계부나 지출 내역 확인', '고정비 점검', '필요한 지출 우선순위 정하기', '작은 저축 이어 가기'], caution: ['필요 없는 구독·결제 방치', '충동구매', '무계획한 지출'] },
        low: { detail: ['재정 활동은 잠잠하지만 안정적으로 지키기 좋은 시기예요. 벌이기보다 새는 곳을 살피는 쪽이 이득이에요.', '새로운 지출이나 투자를 늘리기보다 이미 나가고 있는 돈을 점검하기 좋은 날이에요.', '수입을 키우려 애쓰기보다 정산·예산·저축 같은 정리가 잘 맞는 흐름이에요.'], good: ['정산', '예산 정리', '저축', '고정비 확인'], caution: ['충동구매', '무계획한 지출', '조급한 투자 판단'] }
      },
      work: {
        high: { detail: ['일의 흐름이 좋은 날이에요. 중요한 업무를 앞쪽에 두면 성과가 눈에 보이기 쉬워요.', '제안, 발표, 협의처럼 사람 앞에 서는 일이 비교적 잘 풀리는 날이에요.', '맡은 일에 힘이 실려 집중하기 좋은 날이에요.'], good: ['핵심 업무 먼저 처리', '제안·발표 진행', '협업 상대와 일정 맞추기', '성과 정리해 공유'], caution: ['한꺼번에 일을 벌이기', '확인 없이 진행하기'] },
        mid: { detail: ['일의 흐름은 무난해요. 새로 벌이기보다 하던 일을 차분히 이어 가면 좋아요.', '큰 변화 없이 업무가 흘러가는 날이에요. 우선순위를 정하면 하루가 정돈돼요.', '꾸준히 처리한 일이 쌓이는 날이에요.'], good: ['진행 중인 일 이어 가기', '회의·소통 정리', '기록·문서 정리', '내일 일정 미리 보기'], caution: ['우선순위 없는 멀티태스킹', '결정을 계속 미루기'] },
        low: { detail: ['일에서는 확장보다 정리와 점검이 어울리는 날이에요. 새로 벌이면 부담이 커질 수 있어요.', '무리한 일정은 품질을 떨어뜨리기 쉬워요. 범위를 줄이고 완성도를 높여 보세요.', '중요한 결정은 서두르지 말고 한 번 더 검토하는 것이 좋아요.'], good: ['문서·체크리스트 점검', '마감 가까운 일 마무리', '범위 줄이기', '혼자 집중하는 시간 확보'], caution: ['무리한 일정 확장', '감정이 섞인 소통', '중요한 계약을 서두르기'] }
      },
      love: {
        high: { detail: ['관계에 온기가 도는 날이에요. 마음을 표현하면 상대에게 잘 닿을 수 있어요.', '새로운 만남이든 기존 관계든 자연스러운 대화가 이어지기 쉬워요.', '호감을 표현하기 좋은 흐름이에요. 부담 없는 안부로 시작해 보세요.'], good: ['고마운 마음 표현', '가벼운 안부 연락', '상대 이야기 끝까지 듣기'], caution: ['기대가 앞서 속도 놓치기', '분위기에 들떠 약속하기'] },
        mid: { detail: ['연애·관계 흐름은 무난해요. 큰 변화보다 일상의 대화가 관계를 지켜 줘요.', '관계에 뚜렷한 쏠림이 없는 날이에요. 작은 관심과 배려가 쌓이면 좋아요.', '새로운 인연보다는 기존 관계를 살피기 좋은 날이에요.'], good: ['일상 안부 나누기', '함께할 시간 정하기', '서운한 점 부드럽게 말하기'], caution: ['혼자 해석해 결론 내기', '대화를 미루기'] },
        low: { detail: ['관계에서는 감정 표현의 온도를 한 번 낮춰 보는 날이에요. 말하기 전에 한 번 더 생각하면 오해가 줄어들어요.', '관계 환경이 움직이기 쉬운 날이라 서로의 말이 다르게 들릴 수 있어요. 확인하며 대화하세요.', '중요한 이야기는 서두르지 않는 편이 좋아요. 나의 마음을 먼저 정리해 보세요.'], good: ['나의 감정 먼저 정리', '짧고 부드러운 표현', '중요한 대화는 다른 날로 미루기'], caution: ['감정이 격할 때 결론 내기', '연락 빈도로 마음 단정하기'] }
      },
      health: {
        high: { detail: ['활동 리듬이 안정적인 날이에요. 평소 미뤄 둔 운동이나 산책을 해 보기 좋아요.', '몸과 마음의 균형이 비교적 좋은 날이에요. 컨디션이 좋다고 무리하지는 마세요.', '집중하기 좋은 상태예요. 중요한 일을 오전에 배치해 보세요.'], good: ['가벼운 운동·산책', '집중이 필요한 일 오전에 하기', '규칙적인 식사'], caution: ['컨디션을 믿고 과하게 일정 잡기', '늦은 밤까지 이어지는 활동'] },
        mid: { detail: ['컨디션은 무난한 날이에요. 평소 생활 리듬을 지키면 충분해요.', '큰 무리가 없는 날이지만 쌓이는 피로는 의식해서 풀어 주세요.', '일과 휴식의 균형만 맞추면 안정적으로 보낼 수 있어요.'], good: ['물 자주 마시기', '쉬는 시간 확보', '일정한 시간에 잠자리 들기'], caution: ['커피·야식을 몰아서 먹기', '휴식 없이 몰아서 일하기'] },
        low: { detail: ['오늘은 활동 리듬을 낮추고 쉬는 시간을 일정에 넣어 주세요. 몸이 보내는 신호를 가볍게 넘기지 않는 것이 좋아요.', '피로가 쌓이기 쉬운 날이에요. 일정을 줄이고 회복 시간을 먼저 챙겨 보세요.', '무리한 일정보다 생활 리듬을 안정시키는 쪽이 어울리는 날이에요.'], good: ['충분히 쉬기', '스트레칭·가벼운 걷기', '일정 줄이기', '일찍 자기'], caution: ['과로', '수면 부족', '식사 거르기'] }
      }
    },
    workMode: {비견: ['독립 작업·내 기획 밀고 가기·동료와 협업', '내 판단으로 일을 끌고 가기 좋은 업무 흐름이에요.'],겁재: ['경쟁 입찰·협상·영업 승부', '경쟁 속에서 내 몫을 챙기기 좋은 업무 흐름이에요.'],식신: ['제작·요리·콘텐츠·손으로 만드는 일', '잘하는 일을 결과물로 만들기 좋은 업무 흐름이에요.'],상관: ['발표·글쓰기·기획·개선 제안', '아이디어를 표현하고 고쳐 나가기 좋은 업무 흐름이에요.'],편재: ['영업·거래·투자 검토·외부 미팅', '돈과 사람을 넓게 굴리기 좋은 업무 흐름이에요.'],정재: ['정산·청구·문서·재무 관리', '숫자를 맞추고 차곡차곡 쌓기 좋은 업무 흐름이에요.'],편관: ['위기 대응·마감·책임 업무', '어려운 일을 맡아 해내기 좋은 업무 흐름이에요.'],정관: ['보고·평가·공식 문서·관리 업무', '규칙과 절차대로 해서 인정받기 좋은 업무 흐름이에요.'],편인: ['연구·분석·전문 기술·혼자 하는 작업', '혼자 깊이 파고들기 좋은 업무 흐름이에요.'],정인: ['공부·자격·문서·교육 업무', '배우고 도움받으며 기반을 다지기 좋은 업무 흐름이에요.']},
    act: {비견: ['오늘 끝낼 내 일 하나 정하기', '미뤄 둔 결정 하나 내리기', '마음 맞는 동료에게 연락하기', '혼자 집중할 시간 한 시간 확보하기', '내 기준을 한 줄로 적어 보기'],겁재: ['오늘 지출 한도 정하기', '나눠 맡을 일의 역할 정리하기', '경쟁할 일의 준비물 점검하기', '돈 빌려 달라는 부탁은 하루 미루기', '비교하던 것 하나 내려놓기'],식신: ['만들던 결과물 하나 마무리하기', '좋아하는 음식 챙겨 먹기', '잘하는 일로 누군가 돕기', '작업물을 사진·글로 남기기', '여유 시간에 산책하기'],상관: ['떠오른 아이디어 메모하기', '개선안 하나 정리해 두기', '보낼 메시지 한 번 다시 읽기', '나를 소개하는 글 다듬기', '하고 싶은 말을 정중한 문장으로 바꿔 보기'],편재: ['들어온 돈과 나간 돈 정리하기', '미뤄 둔 거래 연락 하나 하기', '오늘 만날 사람 한 명 챙기기', '충동 결제는 장바구니에 하루 두기', '부수입 아이디어 적어 보기'],정재: ['미뤄 둔 정산·환급 처리하기', '고정 지출 한 번 점검하기', '이번 달 저축액 확인하기', '영수증·서류 정리하기', '가족과 생활비 이야기 나누기'],편관: ['가장 급한 일 하나 먼저 끝내기', '할 일 목록에서 하나 덜어 내기', '쉬는 시간을 일정에 넣기', '어려운 연락은 오전에 하기', '오늘 밤은 일찍 자기'],정관: ['마감과 약속 날짜 정리하기', '보고할 일 하나 깔끔하게 끝내기', '공식 서류 한 번 더 확인하기', '고마운 윗사람에게 인사하기', '오늘 지킨 약속 하나 기록하기'],편인: ['배우고 싶던 것 하나 시작하기', '떠오른 생각을 노트에 적기', '혼자 집중할 시간 만들기', '걱정 하나를 누군가에게 말해 보기', '자료 하나 깊이 읽기'],정인: ['도움받을 사람에게 먼저 연락하기', '배운 것 한 줄로 정리하기', '서류·계약서 한 번 더 확인하기', '책 몇 쪽 읽기', '고마운 사람에게 감사 인사하기']},
    avoid: { go: ['과한 일정 채우기', '들뜬 상태에서의 약속'], steady: ['충동적인 결정', '이것저것 손대기'], care: ['충동적인 결정', '무리한 확장', '감정적인 대화', '중요한 계약 서두르기'] },
    close: {비견: ['내가 정한 길이 오늘의 힘이 돼요.', '내 속도를 지키는 것도 실력이에요.', '혼자 서는 힘이 함께하는 힘을 만들어요.'],겁재: ['지키는 것도 이기는 방법이에요.', '내 몫을 챙기는 것이 관계를 지켜요.', '경쟁은 나를 키우는 만큼만 쓰세요.'],식신: ['즐기며 만든 것이 오래 남아요.', '오늘의 여유가 내일의 힘이 돼요.', '꾸준히 만드는 손이 길을 내요.'],상관: ['좋은 말은 좋은 때를 만나야 빛나요.', '다듬은 표현이 사람을 움직여요.', '바꾸고 싶은 마음이 바꾸는 힘이 돼요.'],편재: ['굴리는 돈과 지키는 돈을 나누면 흔들리지 않아요.', '넓게 움직인 만큼 길이 생겨요.', '큰 판일수록 기준이 먼저예요.'],정재: ['차곡차곡 쌓은 것이 가장 단단해요.', '꼼꼼함은 오늘도 손해를 막아 줘요.', '작은 정돈이 큰 여유를 만들어요.'],편관: ['버틴 하루가 단단한 나를 만들어요.', '압박을 넘긴 경험이 다음의 힘이 돼요.', '쉬는 것도 책임의 일부예요.'],정관: ['지킨 약속이 쌓여 이름이 돼요.', '성실함은 늦더라도 결국 눈에 띄어요.', '틀을 지키되 나를 잃지 마세요.'],편인: ['깊이 판 만큼 나만의 길이 돼요.', '혼자 있는 시간이 나를 채워요.', '걱정은 말로 꺼내면 작아져요.'],정인: ['받은 도움이 다음 걸음을 받쳐 줘요.', '배운 만큼 단단해져요.', '기대는 것과 서는 것 사이에서 균형을 잡으세요.']},
    cta: { work: { q: "저는 언제 크게 움직일 수 있을까요?", btn: '심층 무빙툰 보기', to: '#/go?to=deep', track: 'from_today_deep' }, money: { q: '내 돈의 흐름은 앞으로 어떻게 될까?', btn: '10년 재물 흐름 보기', to: '#/go?to=money', track: 'from_today_money' }, love: { q: "제 인연은 언제 움직일까요?", btn: '연애·인연 흐름 보기', to: '#/go?to=love', track: 'from_today_love' }, life: { q: "지금 저는 인생의 어디쯤에 와 있을까요?", btn: '내 인생 흐름 보기', to: '#/go?to=life', track: 'from_today_life' } }
  };
  FC.DAILY_DEFAULTS = D;
  // 관리자 덮어쓰기: 같은 경로의 비어 있지 않은 문자열 배열이 있으면 기본값 대신 쓴다. cta 는 객체(q·btn·to)를 필드 단위로 덮어쓴다.
  function getPath(o, p) { for (var i = 0; i < p.length && o != null; i++) o = o[p[i]]; return o; }
  function frag(ov, path) { var a = arr(getPath(ov && ov.daily, path)); return a.length ? a : getPath(D, path); }
  FC.dailyFrag = frag;
  var ENGINE_SAY = {
    '관계 활동이 활발하지만 변동도 큰 시기입니다.': '연락과 만남이 많은 만큼 마음도 오르내리기 쉬운 날이에요.',
    '관계 활동은 활발하지만 안정성은 낮은 시기입니다.': '연락과 만남은 많은데 마음이 자리 잡기는 어려운 날이에요.',
    '관계 활동이 활발하고 안정성도 받쳐 주는 시기입니다.': '사람과 가까워지기 좋고 마음도 편안한 날이에요.',
    '관계 활동은 조용하고 안정적으로 다지는 시기입니다.': '조용히 관계를 다지기 좋은 날이에요.',
    '관계 환경의 변동 신호가 큰 시기입니다.': '관계에서 예상 밖의 일이 생기기 쉬운 날이에요.',
    '관계 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.': '관계는 평소처럼 무난하게 흘러가요.',
    '재정 활동은 매우 활발하지만 변동과 부담도 큰 시기입니다.': '돈이 많이 오가는 만큼 부담도 따라오기 쉬운 날이에요.',
    '돈의 움직임은 활발하지만 재정적으로 유리한 구조는 아닙니다.': '돈은 많이 오가는데 남는 건 적기 쉬운 날이에요.',
    '재정 활동이 활발하고 재정적으로도 유리한 시기입니다.': '돈이 활발히 오가고 챙길 것도 있는 날이에요.',
    '돈의 움직임이 활발한 시기입니다. 유리한지는 적합도와 안정성을 함께 보세요.': '돈이 활발히 오가는 날이에요. 들어온 만큼 남는지 확인해 보세요.',
    '재정 활동은 잠잠하지만 안정적으로 지키기 좋은 시기입니다.': '돈은 잠잠한 편이라 있는 것을 지키기 좋은 날이에요.',
    '재정 환경의 변동 신호가 큰 시기입니다.': '돈에서 예상 밖의 일이 생기기 쉬운 날이에요.',
    '재정 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.': '돈 흐름은 평소처럼 무난해요.',
    '균형·부담 면에서 관리가 필요한 시기입니다.': '몸을 아껴 써야 하는 날이에요.',
    '오행 균형과 조후 균형이 대체로 안정적인 시기입니다.': '몸과 마음이 대체로 안정적인 날이에요.',
    '회복·보호 신호가 받쳐 주는 시기입니다.': '쉬면 회복이 잘 되는 날이에요.',
    '균형·부담 면에서 무난한 시기입니다.': '컨디션은 평소처럼 무난해요.'
  };
  var BAND_FIELDS = [['money', '재물운'], ['work', '일·사업운'], ['love', '연애운'], ['health', '컨디션']];

  var TG_PLAIN = { 비견: '나를 지키고 버티는 힘', 겁재: '경쟁하고 나누는 힘', 식신: '표현하고 만들어내는 힘', 상관: '말과 아이디어로 드러내는 힘', 편재: '기회와 돈을 움직이는 힘', 정재: '꾸준히 모으고 관리하는 힘', 편관: '압박과 책임을 감당하는 힘', 정관: '규칙과 신뢰를 지키는 힘', 편인: '새로운 것을 받아들이는 힘', 정인: '배우고 보호받는 힘' };
  var REL_TYPE = [['원진', '괜히 거슬리'], ['귀문', '생각이 많아지'], ['충', '흔들리고 바뀌'], ['형', '마찰이 생기'], ['파', '하던 일이 어긋나'], ['해', '사이가 틀어지'], ['합', '새로 이어지']];
  var REL_POS = { 년지: '윗사람·바깥 관계', 월지: '일터·집안', 일지: '가까운 사람·몸', 시지: '자녀·앞날 계획' };
  // 같은 자리(년·월·일·시)와 맺는 작용을 한 문장으로 묶는다
  function relGroups(list) {
    var by = {}, order = [];
    (list || []).forEach(function (s) { var m = /^(년지|월지|일지|시지)s*(.+)$/.exec(s); if (!m) return; var t = null; for (var i = 0; i < REL_TYPE.length; i++) if (m[2].indexOf(REL_TYPE[i][0]) >= 0) { t = REL_TYPE[i][1]; break; } if (!t) return; if (!by[m[1]]) { by[m[1]] = []; order.push(m[1]); } if (by[m[1]].indexOf(t) < 0) by[m[1]].push(t); });
    return order.map(function (p) { return REL_POS[p] + ' 쪽은 ' + by[p].slice(0, 2).join('거나 ') + '기 쉬워요.'; });
  }
  var PHASE_KO = { opportunity: '기회', expansion: '확장', harvest: '수확', accumulation: '축적' };

  // td(todayData) → DailyFortuneResult. seed 는 날짜+프로필이므로 같은 사람·같은 날이면 문장이 같다.
  FC.buildDaily = function (td, o) {
    o = o || {}; var ov = o.overrides || null, seed = (o.seed || '') + '|' + td.y + '-' + td.mo + '-' + td.d, tone = dTone(td.cond), ph = PH.indexOf(td.tg) >= 0 ? td.tg : '비견';
    var S = function (path, n) { return n ? pickN(frag(ov, path), n, seed + path.join('.')) : pick(frag(ov, path), seed + path.join('.')); };
    var res = { date: td.y + '-' + ('0' + td.mo).slice(-2) + '-' + ('0' + td.d).slice(-2), dow: td.dow, gz: td.gz, overallScore: td.score, phase: td.phase, tg: td.tg || '', cond: td.cond, grade: td.grade || td.cond, flow: td.flowLabel, flowKey: td.flowKey, tone: tone,
      headline: S(['head', ph, tone]), summary: S(['core', ph, tone]), summary2: S(['summary2', tone]), notes: td.notes, name: o.name || '', fields: {} };
    var order = [];
    BAND_FIELDS.forEach(function (f) {
      var k = f[0], v = td.fields[k]; if (!v) return; var lv = v.g ? { good: 'high', ok: 'mid', care: 'low' }[v.g.k] : lvOf(v.b), engineSummary = td.ev && td.ev.domain && td.ev.domain[k] ? td.ev.domain[k].summary : '';
      if (v.g && v.hook && (!engineSummary || (/무난|뚜렷한 쏠림이 없/.test(engineSummary) && v.g.k !== 'ok'))) engineSummary = v.hook;
      engineSummary = ENGINE_SAY[engineSummary] || (/니다/.test(engineSummary) ? '' : engineSummary);
      var det = S(['fields', k, lv, 'detail'], 2); if (k === 'work') det = [frag(ov, ['workMode', ph])[1] || D.workMode[ph][1]].concat(det.slice(0, 1));
      res.fields[k] = { label: f[1], score: clamp(v.s), band: v.b, grade: v.g ? v.g.n : '', gradeKey: v.g ? v.g.k : '', hook: v.hook || '', theme: v.th || null, level: lv, levelKo: LV_KO[lv], summary: engineSummary || det[0], detail: det, goodActions: S(['fields', k, lv, 'good'], 3), cautions: S(['fields', k, lv, 'caution'], 2), examples: k === 'work' ? String(frag(ov, ['workMode', ph])[0] || D.workMode[ph][0]).split('·') : null };
      order.push(k);
    });
    res.todayActions = S(['act', ph], 3); res.avoidActions = S(['avoid', tone], 2); res.closingMessage = S(['close', ph]);
    res.evidence = FC.dailyEvidence(td);
    res.next = FC.dailyCTA(td, res, ov); res.order = order;
    return res;
  };

  FC.dailyEvidence = function (td) {
    var e = td.ev || {}, f = e.flows || {}, parts = [], plain = [], pro = [];
    var flowTxt = Object.keys(PHASE_KO).filter(function (k) { return f[k] != null; }).sort(function (a, b) { return f[b] - f[a]; }).map(function (k) { return PHASE_KO[k] + ' ' + Math.round(f[k]); }).join(' · ');
    var josa = function (w, a, b) { var c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c % 28 ? a : b); };
    var s1 = TG_PLAIN[e.stemTG], s2 = TG_PLAIN[e.branchTG];
    var main = { title: '이날 움직이는 힘', body: td.gz + '日, ' + (!s1 ? '들어오는 기운이 내 사주와 만나는 모습을 살펴봤어요.' : s2 && s2 !== s1 ? '겉으로는 ' + josa(s1, '이', '가') + ', 속으로는 ' + josa(s2, '이', '가') + ' 움직이는 날이에요.' : '겉과 속 모두 ' + josa(s1, '이', '가') + ' 움직이는 날이에요.') };
    var say = { 순풍: '이날 기운은 나에게 잘 맞는 편이에요.', 보통: '이날 기운은 나에게 크게 유리하지도 불리하지도 않아요.', 주의: '이날 기운은 나에게 조금 부담이 될 수 있어요.', 부담: '이날 기운은 나에게 부담이 되는 편이에요.' };
    var flow = { title: '나와 잘 맞는 정도', body: (e.stemTG && e.branchTG ? '명리로는 천간이 ' + e.stemTG + ', 지지가 ' + e.branchTG + '인 날이에요. ' : '') + (say[td.cond] || say.보통) + (e.volatile ? ' 일정이 바뀌기 쉬운 신호도 있어요.' : '') + (e.defense ? ' 무리하지 않게 살피라는 신호도 있어요.' : '') };
    var rels = relGroups(e.relations), relat = { title: '타고난 사주와 만나는 곳', body: rels.length ? rels.slice(0, 3).join(' ') : '타고난 사주와 크게 부딪치거나 묶이는 곳은 없어요.' };
    plain.push(main, flow, relat);
    pro.push('일진 ' + td.gz + ' · 천간 십성 ' + (e.stemTG || '-') + ' · 지지 십성 ' + (e.branchTG || '-')); (e.reasons || []).forEach(function (r) { pro.push(r); }); (e.relations || []).forEach(function (r) { pro.push(r); });
    return { plain: plain, pro: pro, intro: '타고난 사주와 이날 들어오는 기운을 함께 본 결과예요.' };
  };

  // 오늘 가장 두드러진 분야 → 다음 콘텐츠. 무료 콘텐츠(#/go)로만 이어진다(결제창 직행 없음). 두드러진 분야가 없으면 인생 흐름.
  FC.dailyCTA = function (td, res, ov) {
    var cands = ['work', 'money', 'love'].filter(function (k) { return res.fields[k]; }).map(function (k) { return [k, res.fields[k].score - 50]; });
    cands.sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); });
    var key = cands.length && Math.abs(cands[0][1]) >= 12 ? cands[0][0] : 'life', base = D.cta[key], over = ov && ov.daily && ov.daily.cta && ov.daily.cta[key] || {};
    return { key: key, q: over.q || base.q, btn: over.btn || base.btn, to: over.to || base.to, track: base.track };
  };

  root.FreeCore = FC;
  if (typeof module !== 'undefined' && module.exports) module.exports = FC;
})(typeof window !== 'undefined' ? window : globalThis);
