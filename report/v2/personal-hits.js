/* 지나온 해로 맞춰 보기 — 개인 맞춤 '적중 장면' 상자 (2026-12-09)
 *   사용자: "내용을 사용자 사주에 맞게 더 디테일하면서 '와 진짜 내 얘기네'라는 느낌이 들도록 고도화"
 *          "책임감은 42프로니 이런 표현은 와닿지 않아" → 숫자 대신 연도·나이와 생활 장면으로 말한다.
 *   하는 일: 그 사람이 지나온 해(최근 15년, 주제별 최소 나이 이상)를 엔진의 분야 점수(evaluateDomainLuck)와
 *           공용 등급(luck-grade.js: 좋음·무난·조심)으로 보고, 가장 센 '조심' 해와 '좋음' 해를 연도·나이로 짚는다.
 *           원인 문장은 그해 들어온 천간의 십성 묶음(비겁·식상·재성·관성·인성)으로 고른다. 과거 단정 허용(사용자 결정 2026-11-17).
 *           앞으로 5년 안에 같은 등급·같은 묶음의 해가 다시 오면 그 해를 알려 준다.
 *   규칙: 등급·점수 계산식은 건드리지 않는다(표시 전용). 주제당 상자 최대 3개(나 2·건강 1), 한 해는 두 번까지만 쓴다.
 *   브라우저: ReportV2.PersonalHits · Node: module.exports
 */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var GRP = { 비견: 'bi', 겁재: 'bi', 식신: 'sik', 상관: 'sik', 편재: 'jae', 정재: 'jae', 편관: 'gwan', 정관: 'gwan', 편인: 'in', 정인: 'in' };
  // 장 주제 → 분야 열쇠·최소 나이·상자 수
  var TOPIC = {
    self: { key: 'flow', min: 18, max: 2 }, timing: { key: 'flow', min: 18, max: 2 },
    wealth: { key: 'wealth', min: 20, max: 3 }, career: { key: 'career', min: 20, max: 3 },
    love: { key: 'love', min: 19, max: 3 }, relationships: { key: 'love', min: 19, max: 3 },
    health: { key: 'health', min: 18, max: 1 }
  };
  // {w} = "2018년, 서른세 살 때"
  var T = {
    flow: {
      care: {
        bi: '{w} 유난히 사람한테 치이고 비교당하던 해 기억나요? 내 몫을 지키느라 신경이 곤두서 있기 쉬운 해였어요.',
        sik: '{w} 말 한마디, 충동 한 번에 일이 꼬인 해 있었죠? 하고 싶은 건 많은데 수습이 따라가지 못하기 쉬운 해였어요.',
        jae: '{w} 돈과 현실 문제에 끌려다니느라 정작 나는 지친 해였을 거예요. 챙길 게 너무 많아 숨 돌릴 틈이 없기 쉬운 해였어요.',
        gwan: '{w} 위에서 누르고 옆에서 치이던 해 기억나요? 책임과 압박이 한꺼번에 몰리기 쉬운 해였어요.',
        in: '{w} 생각만 많고 몸이 안 움직이던 해 있었죠? 기댈 곳을 찾느라 결정을 자꾸 미루기 쉬운 해였어요.'
      },
      good: {
        bi: '{w}는 내 편이 많았던 해였을 거예요. 혼자였으면 못 했을 일을 사람 덕에 해낸 기억, 있죠?',
        sik: '{w} 하고 싶은 말, 하고 싶은 일을 꺼내는 족족 결과가 따라온 해였어요. 그때의 당신이 제일 당신다웠어요.',
        jae: '{w}는 손대는 일마다 현실적인 성과가 붙던 해였을 거예요. 그해에 "어, 이게 되네" 싶었던 순간이 있었을 거예요.',
        gwan: '{w} 자리가 생기고 이름이 불리던 해 기억나요? 책임이 짐이 아니라 무기가 되던 해였어요.',
        in: '{w} 배우고 쌓은 게 제대로 인정받은 해였을 거예요. 누군가 끌어 주는 손이 있던 해예요.'
      }
    },
    wealth: {
      care: {
        bi: '{w} 돈이 유난히 새던 해 기억나요? 밥값·경조사·"잠깐만 빌려줘"까지, 내 돈이 남 사정으로 흩어지기 쉬운 해였어요.',
        sik: '{w} 뭔가 해 보겠다고 돈부터 쓴 해 있었죠? 장비·강의·새 일에 들어간 돈이 생각만큼 돌아오지 않기 쉬운 해였어요.',
        jae: '{w} 돈 욕심이 앞서서 무리한 선택을 한 해 있지 않나요? 눈앞의 돈은 커 보이는데 손에 남기기는 어려운 해였어요.',
        gwan: '{w} 나갈 돈이 줄줄이 정해져 있던 해였죠? 세금·대출·책임 비용처럼 피할 수 없는 지출이 몰리기 쉬운 해였어요.',
        in: '{w} 벌이보다 고민과 준비가 길었던 해 기억나요? 공부·서류·계획에 시간을 쓰느라 통장은 조용하기 쉬운 해였어요.'
      },
      good: {
        bi: '{w}는 사람 덕에 돈이 돈 해였을 거예요. 같이 하자는 일, 소개받은 일이 실제 벌이로 이어지기 쉬운 해였어요.',
        sik: '{w} 내 손으로 만든 게 돈이 된 경험 있죠? 하는 만큼 벌리는 감각이 가장 살아 있던 해예요.',
        jae: '{w}는 돈 흐름이 눈에 보이던 해였어요. 그해에 "어, 이게 되네" 싶었던 일이 있다면 그게 당신 돈길이에요.',
        gwan: '{w} 자리나 평가가 오르면서 수입도 같이 오른 해였을 거예요. 인정이 곧 돈이 되던 해예요.',
        in: '{w} 자격·서류·도와주는 사람 덕에 돈 문제가 풀린 해 있었죠? 준비해 둔 게 값을 받던 해예요.'
      }
    },
    career: {
      care: {
        bi: '{w} 경쟁자 때문에 속 끓인 해 기억나요? 같은 자리를 노리는 사람이 늘어 내 몫이 줄기 쉬운 해였어요.',
        sik: '{w} 윗사람한테 한마디 했다가 분위기가 싸해진 해 있었죠? 말은 맞았는데 타이밍이 비싸게 먹히기 쉬운 해였어요.',
        jae: '{w} 일보다 조건 계산이 앞서서 일이 꼬인 해였을 거예요. 조건 따지다 정작 실력 쌓을 시간을 놓치기 쉬운 해였어요.',
        gwan: '{w} 일은 늘고 인정은 안 늘던 해 기억나요? 책임만 무거워지고 평가는 박하기 쉬운 해였어요.',
        in: '{w} 준비만 하다 한 해가 간 느낌, 있었죠? 공부와 고민은 쌓였는데 실제 움직임은 적기 쉬운 해였어요.'
      },
      good: {
        bi: '{w} 내 판단으로 밀어붙인 게 통한 해였을 거예요. 내 일을 해 보고 싶다는 마음이 처음 진지해진 것도 그 무렵 아닌가요?',
        sik: '{w} 내 아이디어, 내 결과물로 이름이 알려진 해 있었죠? 일에서 당신 색깔이 처음 제대로 보이던 해예요.',
        jae: '{w}는 일이 돈으로 바로 이어지던 해였어요. 실적이든 좋은 조건이든, 그해에 뭔가 하나는 챙겼을 거예요.',
        gwan: '{w} 자리를 얻거나 한 단계 올라선 해 기억나요? 맡은 만큼 인정받던 해였어요.',
        in: '{w} 배운 게 경력이 되던 해였을 거예요. 자격, 추천, 끌어 주는 사람 덕에 한 계단 오른 해예요.'
      }
    },
    love: {
      care: {
        bi: '{w} 연애보다 친구와 내 일이 먼저라 관계가 식어 간 해 기억나요? 상대가 서운함을 조용히 쌓기 쉬운 해였어요.',
        sik: '{w} 말 한마디로 크게 싸운 해 있었죠? 표현이 날카로워져서 사소한 말이 상처가 되기 쉬운 해였어요.',
        jae: '{w} 마음보다 조건을 먼저 따지다 놓친 인연, 있지 않나요? 현실 계산이 마음을 앞서기 쉬운 해였어요.',
        gwan: '{w} 연애가 설렘보다 숙제처럼 느껴지던 해였을 거예요. 책임과 눈치가 관계를 무겁게 만들기 쉬운 해였어요.',
        in: '{w} 마음은 있는데 끝내 먼저 다가가지 못한 해 기억나요? 생각만 하다 타이밍을 흘려보내기 쉬운 해였어요.'
      },
      good: {
        bi: '{w} 친구처럼 편한 사람과 가까워진 해였을 거예요. 모임이나 아는 사람을 통해 인연이 닿기 쉬운 해였어요.',
        sik: '{w} 유난히 인기 있던 해 기억나요? 말이 잘 통하고 매력이 밖으로 드러나던 해였어요.',
        jae: '{w} 설레는 만남이 있었던 해였을 거예요. 끌리는 사람이 눈앞에 나타나기 쉬운 해였어요.',
        gwan: '{w} 관계가 진지해지고 앞날 얘기가 오가던 해 있었죠? 마음이 약속으로 이어지기 쉬운 해였어요.',
        in: '{w} 나를 아껴 주는 사람 곁에서 마음이 놓이던 해였을 거예요. 보살핌을 주고받는 관계가 생기기 쉬운 해였어요.'
      }
    },
    health: {
      care: {
        bi: '{w} 괜찮다고 버티다 한 번에 몸이 꺾인 해 기억나요? 버틴 대가가 몰아서 오기 쉬운 해였어요.',
        sik: '{w} 일 벌이고 노느라 잠을 줄인 해였을 거예요. 몸보다 하고 싶은 게 앞서 체력이 바닥나기 쉬운 해였어요.',
        jae: '{w} 먹고사는 일에 쫓겨 끼니와 잠이 엉망이던 해 있었죠? 생활 리듬이 통째로 무너지기 쉬운 해였어요.',
        gwan: '{w} 스트레스가 몸으로 먼저 온 해 기억나요? 어깨가 굳고 잠이 얕아지기 쉬운 해였어요.',
        in: '{w} 눕는 시간은 긴데 피곤은 안 풀리던 해였을 거예요. 기운이 처져서 회복이 더디기 쉬운 해였어요.'
      },
      good: {}
    }
  };
  var TB = {"flow":{"care":{"bi":"{w}는 남과 나를 자꾸 비교하게 되던 해였을 거예요. 잘나가는 사람 소식에 괜히 마음이 쪼그라들기 쉬운 해였어요.","sik":"{w} 참았어야 할 말을 기어이 해 버린 해 기억나요? 속은 시원했는데 뒷감당이 길기 쉬운 해였어요.","jae":"{w} 해야 할 일이 하고 싶은 일을 다 잡아먹은 해였죠? 먹고사는 문제가 하루를 통째로 끌고 가기 쉬운 해였어요.","gwan":"{w}는 남의 기대에 맞추느라 숨이 막히던 해였을 거예요. 잘해야 본전인 일이 줄줄이 생기기 쉬운 해였어요.","in":"{w} 누가 정해 주길 기다리다 한 해가 흘러간 느낌, 있었죠? 머리는 바쁜데 발은 제자리이기 쉬운 해였어요."},"good":{"bi":"{w} 혼자 결정하고 혼자 밀어붙인 게 통한 해 기억나요? 내 힘으로 서는 맛을 처음 제대로 본 해예요.","sik":"{w}는 이것저것 벌인 게 다 재미있던 해였을 거예요. 당신 끼가 밖으로 제일 잘 나오던 해예요.","jae":"{w} 계산이 딱딱 맞아떨어지던 해 있었죠? 노력한 만큼 손에 쥐는 게 분명하던 해예요.","gwan":"{w}는 \"역시 너다\" 소리를 들은 해였을 거예요. 맡은 자리에서 존재감이 확실하던 해예요.","in":"{w} 든든한 사람 덕에 마음이 편하던 해 기억나요? 배운 게 바로 써먹히던 해예요."}},"wealth":{"care":{"bi":"{w}는 남 좋은 일에 돈을 쓴 해였을 거예요. 거절 못 한 부탁 하나가 한 해 저축을 다 가져가기 쉬운 해였어요.","sik":"{w} 기분 따라 쓴 돈이 유난히 많던 해 기억나요? 써 놓고 남는 게 없기 쉬운 해였어요.","jae":"{w}는 돈이 들어오는 만큼 바로 나가던 해였을 거예요. 큰돈이 스쳐 가기만 하고 머물지 않기 쉬운 해였어요.","gwan":"{w} 버는 족족 의무 지출로 빠져나가던 해 있었죠? 내 돈인데 내 마음대로 못 쓰기 쉬운 해였어요.","in":"{w}는 버는 것보다 배우고 준비하는 데 돈이 더 들던 해였을 거예요. 당장 남는 건 없기 쉬운 해였어요."},"good":{"bi":"{w} 같이 일한 사람 덕에 수입이 늘어난 해 기억나요? 혼자보다 둘이 버는 게 컸던 해예요.","sik":"{w}는 부업이든 손재주든, 내가 움직인 만큼 돈이 붙던 해였을 거예요.","jae":"{w} 돈 냄새를 제대로 맡았던 해 있었죠? 기회가 왔을 때 손을 뻗으면 잡히던 해예요.","gwan":"{w}는 직함이나 계약이 돈이 되던 해였을 거예요. 정해진 자리에서 수입이 확실하게 늘던 해예요.","in":"{w} 미뤄 둔 서류나 자격이 돈으로 바뀐 해 기억나요? 공부한 값을 제대로 받던 해예요."}},"career":{"care":{"bi":"{w}는 내 공이 남의 이름으로 올라간 해였을 거예요. 같이 뛰는 사람과 몫을 나누느라 속 쓰리기 쉬운 해였어요.","sik":"{w} 회의에서 바른말 하다 미운털 박힌 해 기억나요? 맞는 말이 독이 되기 쉬운 해였어요.","jae":"{w}는 조건 좋은 쪽만 보다 방향이 흔들린 해였을 거예요. 돈은 보이는데 내 일은 안 보이기 쉬운 해였어요.","gwan":"{w} 잘해도 티 안 나고 못하면 바로 티 나던 해 있었죠? 위에서 오는 압박이 제일 셌던 해예요.","in":"{w}는 \"조금만 더 준비하고\"를 입에 달고 산 해였을 거예요. 기회가 와도 손이 늦기 쉬운 해였어요."},"good":{"bi":"{w} 내 사람들과 판을 키운 해 기억나요? 혼자 하던 일이 팀이 되던 해예요.","sik":"{w}는 당신 방식대로 해도 통하던 해였을 거예요. 일 잘한다는 소리를 제일 많이 들은 해예요.","jae":"{w} 성과가 숫자로 딱 찍힌 해 있었죠? 실적이 말해 주던 해예요.","gwan":"{w}는 큰 일을 믿고 맡겨 준 해였을 거예요. 책임이 커진 만큼 이름도 커지던 해예요.","in":"{w} 좋은 윗사람이나 선생을 만난 해 기억나요? 누가 길을 열어 주던 해예요."}},"love":{"care":{"bi":"{w}는 내 고집 때문에 관계가 삐걱이던 해였을 거예요. 져 주면 될 일을 끝까지 이기려 들기 쉬운 해였어요.","sik":"{w} 서운한 걸 비꼬는 말로 돌려 말한 해 기억나요? 농담이 칼이 되기 쉬운 해였어요.","jae":"{w}는 마음이 여러 갈래로 흔들리던 해였을 거예요. 이 사람 저 사람 재다가 정작 한 사람도 못 붙잡기 쉬운 해였어요.","gwan":"{w} 상대 눈치만 보다 내 마음은 뒷전이던 해 있었죠? 맞춰 주다 지치기 쉬운 해였어요.","in":"{w}는 받는 사랑에만 익숙해 표현이 줄던 해였을 거예요. 상대가 외로움을 느끼기 쉬운 해였어요."},"good":{"bi":"{w} 오래 알던 사람이 갑자기 다르게 보인 해 기억나요? 편한 관계가 마음으로 이어지기 쉬운 해였어요.","sik":"{w}는 연락이 끊이지 않던 해였을 거예요. 당신이 먼저 다가가면 다 받아 주던 해예요.","jae":"{w} 끌리는 사람한테 망설임 없이 다가간 해 있었죠? 마음 가는 대로 움직여도 되던 해예요.","gwan":"{w}는 믿을 만한 사람이 곁에 생긴 해였을 거예요. 관계가 한 단계 단단해지던 해예요.","in":"{w} 기대도 되는 사람을 만난 해 기억나요? 마음이 오래 편안하던 해예요."}},"health":{"care":{"bi":"{w}는 남들 다 하는 건 나도 해야 한다며 무리한 해였을 거예요. 쉬어야 할 때를 놓치기 쉬운 해였어요.","sik":"{w} 노는 것도 일처럼 몰아서 한 해 기억나요? 즐거웠는데 몸은 계산서를 받기 쉬운 해였어요.","jae":"{w}는 바빠서 끼니를 대충 때운 날이 더 많았던 해였을 거예요. 몸이 뒤로 밀리기 쉬운 해였어요.","gwan":"{w} 긴장이 풀리지 않아 잠을 설치던 해 있었죠? 몸이 마음 대신 비명을 지르기 쉬운 해였어요.","in":"{w}는 움직이기 싫어 미뤄 둔 운동이 계속 밀린 해였을 거예요. 몸이 굳어 가기 쉬운 해였어요."},"good":{}}};
  var T40 = {"care":{"bi":"{w} 집보다 밖의 일과 사람에 마음이 쏠려 가까운 사람이 서운해한 해 기억나요? 말 안 해도 알겠지 하다 거리가 생기기 쉬운 해였어요.","sik":"{w} 가까운 사람한테 툭 던진 말이 오래 남은 해 있었죠? 편한 사이라서 말이 거칠어지기 쉬운 해였어요.","jae":"{w}는 마음보다 돈과 형편 얘기가 앞서던 해였을 거예요. 가까운 사이에도 계산이 끼기 쉬운 해였어요.","gwan":"{w} 가족 일과 책임에 치여 둘만의 시간이 사라진 해 기억나요? 관계가 의무처럼 굳기 쉬운 해였어요.","in":"{w}는 서운한 걸 말 안 하고 혼자 삭인 해였을 거예요. 침묵이 길어지기 쉬운 해였어요."},"good":{"bi":"{w} 오랜 친구나 가까운 사람 덕에 마음이 든든하던 해 기억나요? 곁에 사람이 많던 해예요.","sik":"{w}는 가까운 사람과 웃을 일이 많던 해였을 거예요. 말이 잘 통하던 해예요.","jae":"{w} 새로운 인연이나 반가운 만남이 이어진 해 있었죠? 사람 복이 들어오던 해예요.","gwan":"{w}는 가까운 사이가 더 단단해진 해였을 거예요. 서로 믿고 기대던 해예요.","in":"{w} 누군가 나를 챙겨 주는 게 고맙던 해 기억나요? 보살핌을 주고받던 해예요."}};   // 40세 이상 인연: 연애 장면 대신 가까운 관계 장면
  // 앞날 한 줄: 같은 사람에게 같은 해 예고는 한 번만, 말투는 돌려 쓴다(2026-12-09 반복 검사)
  var NEXT = {
    care: { again: ['비슷한 해가 {y}년에 다시 와요. 이번엔 미리 알고 맞는 거예요.', '{y}년에 이 흐름이 한 번 더 와요. 그땐 같은 자리에서 넘어지지 마세요.', '{y}년이 이 해와 닮았어요. 그해엔 큰 결정을 한 박자 늦추세요.'],
      none: ['다행히 앞으로 5년 안에는 이만큼 센 해가 없어요.', '앞으로 5년 안에는 이 정도로 센 해는 안 보여요. 그때 버틴 걸로 충분해요.'] },
    good: { again: ['이런 해가 {y}년에 또 와요. 그때는 망설이지 마세요.', '{y}년에 이 바람이 다시 불어요. 이번엔 준비된 상태로 맞으세요.', '{y}년이 이 해와 닮았어요. 그해엔 한 걸음 더 크게 내디뎌도 돼요.'], none: [''] }
  };
  var KO1 = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], KO10 = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  function ageKo(a) { a = Math.floor(a); if (!(a > 0 && a < 100)) return a + '살'; var t = Math.floor(a / 10), o = a % 10; if (a === 20) return '스무 살'; return (KO10[t] + KO1[o]) + ' 살'; }
  function grade() { return root.MantraLuckGrade || (typeof require === 'function' ? (function () { try { return require('../../luck-grade.js'); } catch (e) { return null; } })() : null); }
  // 한 해 → { year, score, dir:'care'|'good'|null, depth, grp }
  function yearRow(M, ch, y, key) {
    var G = grade(), dir = null, depth = 0, score;
    if (key === 'flow') {
      score = y.ev && typeof y.ev.fitScore === 'number' ? y.ev.fitScore : null; if (score === null || !G) return null;
      var g = G.flow(score, M); dir = g.k === 'care' ? 'care' : g.k === 'good' ? 'good' : null;
      var C = (M && M.LUCK_CFG && M.LUCK_CFG.condition) || G.FLOW; depth = dir === 'care' ? C.caution - score : dir === 'good' ? score - C.tailwind : 0;
    } else {
      var d; try { d = M.evaluateDomainLuck(ch, y, 'seun'); } catch (e) { return null; }
      var o = d && d[key]; if (!o || typeof o.score !== 'number' || !G) return null;
      score = o.score; var gm = G.metric(key, score), q = G.SIG_CUTS[key]; if (!q) return null;
      dir = gm.k === 'care' ? 'care' : gm.k === 'good' ? 'good' : null;
      depth = dir === 'care' ? q[1] - score : dir === 'good' ? score - q[2] : 0;
    }
    return { year: y.year, score: score, dir: dir, depth: depth, grp: GRP[y.stemTG] || null };
  }
  // 사람 하나의 주제별 후보(캐시) — sd 에 붙여 둔다(화면 한 번 그릴 때 같은 계산을 되풀이하지 않게)
  function candidates(F, topicKey, min) {
    var sd = F.sd, M = F.M, ch = F.ch; if (!sd || !M || !ch || !M.seunRange) return null;
    var cache = sd.__phCache || (Object.defineProperty(sd, '__phCache', { value: {}, enumerable: false }), sd.__phCache);
    if (cache[topicKey]) return cache[topicKey];
    var now = sd.nowYear || new Date().getFullYear(), by = sd.birth && sd.birth.solarY; if (!by) return null;
    var from = Math.max(now - 15, by + min), past = [], future = [];
    try { if (from <= now - 1) M.seunRange(ch, from, now - 1).forEach(function (y) { var r = yearRow(M, ch, y, topicKey); if (r) past.push(r); }); } catch (e) { }
    try { M.seunRange(ch, now + 1, now + 5).forEach(function (y) { var r = yearRow(M, ch, y, topicKey); if (r) future.push(r); }); } catch (e) { }
    var care = past.filter(function (r) { return r.dir === 'care' && r.grp; }).sort(function (a, b) { return b.depth - a.depth || b.year - a.year; });
    var good = past.filter(function (r) { return r.dir === 'good' && r.grp; }).sort(function (a, b) { return b.depth - a.depth || b.year - a.year; });
    var order = [], i = 0; while (i < 3 && (care[i] || good[i])) { if (care[i]) order.push(care[i]); if (good[i]) order.push(good[i]); i++; }
    return (cache[topicKey] = { order: order, future: future, birthY: by });
  }
  function textOf(key, r, fut, by, usedTpl, nu) {
    var age = r.year - by, src = key === 'love' && age >= 40 ? [T40, null] : [T, TB], t = null, tk = '';
    for (var v = 0; v < src.length && !t; v++) { var S = src[v], s = S && S[r.dir] && S[r.dir][r.grp]; if (S === T || S === TB) s = S[key] && S[key][r.dir] && S[key][r.dir][r.grp]; var kk = key + '.' + r.dir + '.' + r.grp + '.' + v + (S === T40 ? '.40' : ''); if (s && !usedTpl[kk]) { t = s; tk = kk; } }
    if (!t) return null;
    var when = r.year + '년, ' + ageKo(r.year - by) + ' 때';
    var head = t.replace('{w}', when), again = fut.filter(function (f) { return f.dir === r.dir && (r.dir === 'care' ? f.grp === r.grp || f.depth >= r.depth * 0.6 : true); })[0];
    var nk = again ? r.dir + again.year : r.dir + '-none', next = '';
    if (!nu[nk]) { var L = again ? NEXT[r.dir].again : NEXT[r.dir].none, i = nu['#' + r.dir + (again ? 'a' : 'n')] || 0; next = (i < L.length ? L[i] : '').replace('{y}', again ? again.year : ''); nu['#' + r.dir + (again ? 'a' : 'n')] = i + 1; nu[nk] = 1; }
    return { year: r.year, dir: r.dir, when: when, head: head, next: next, tk: tk };
  }
  // 장 하나에 넣을 적중 문장(없으면 null). F: { M, ch, sd } (c.readingFeature), c: 장 객체
  function forChapter(c, F) {
    if (!c || !F || !F.sd) return null;
    var tp = TOPIC[c.editorialTopicId]; if (!tp) return null;
    var id = c.editorialContractId || c.id, sd = F.sd;
    var st = sd.__phState || (Object.defineProperty(sd, '__phState', { value: { byCh: {}, used: {}, yearUse: {}, tpl: {} }, enumerable: false }), sd.__phState);
    // 같은 문안 장이 다른 화면 장(심화 등)에 한 번 더 그려지면 두 번째는 비운다
    var own = st.own || (st.own = {}), cid = c.id || id; if (own[id] && own[id] !== cid) return null; own[id] = cid;
    if (Object.prototype.hasOwnProperty.call(st.byCh, id)) return st.byCh[id];
    var cd = candidates(F, tp.key, tp.min), out = null;
    if (cd) {
      var n = st.used[tp.key] || 0;
      if (n < tp.max) {
        for (var k = n; k < cd.order.length; k++) {
          var r = cd.order[k]; if ((st.yearUse[r.year] || 0) >= 2) continue;
          var x = textOf(tp.key, r, cd.future, cd.birthY, st.tpl, st.next || (st.next = {})); if (!x) continue; st.tpl[x.tk] = 1;
          out = x; st.used[tp.key] = k + 1; st.yearUse[r.year] = (st.yearUse[r.year] || 0) + 1; break;
        }
        if (!out) st.used[tp.key] = tp.max;
      }
    }
    st.byCh[id] = out; return out;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  var STYLE = '.ph-hit{margin:22px 0;padding:16px 18px;border-left:3px solid #c0392b;border-radius:0 12px 12px 0;background:rgba(192,57,43,.06)}' +
    '.ph-hit.ph-ct{border-left-color:#8a6d3b;background:rgba(138,109,59,.07)}' +
    '.ph-hit.ph-good{border-left-color:#2DB36B;background:rgba(45,179,107,.07)}' +
    '.ph-hit .ph-k{margin:0 0 6px;font-size:.76rem;letter-spacing:.06em;opacity:.7}' +
    '.ph-hit .ph-q{margin:0;font-size:1.02rem;line-height:1.65}' +
    '.ph-hit .ph-n{margin:8px 0 0;font-size:.92rem;line-height:1.6;font-weight:600}';
  function ensureStyle() { var d = root.document; if (!d || !d.getElementById || !d.createElement || d.getElementById('ph-style')) return; try { var s = d.createElement('style'); s.id = 'ph-style'; s.textContent = STYLE; (d.head || d.documentElement).appendChild(s); } catch (e) { } }
  function html(c, F) {
    var x = forChapter(c, F); if (!x) return '';
    ensureStyle();
    var q = esc(x.head).replace(esc(x.when), '<b>' + esc(x.when) + '</b>');
    return '<aside class="ph-hit ' + (x.dir === 'good' ? 'ph-good' : 'ph-care') + '"><p class="ph-k">지나온 해로 맞춰 보기</p><p class="ph-q">' + q + '</p>' + (x.next ? '<p class="ph-n">' + esc(x.next) + '</p>' : '') + '</aside>';
  }

  // ── 강한 힘 × 약한 힘 대비 한 줄 (사용자 2026-12-09: "책임감은 높은데 수익화하는 현실 감각은 부족한 편이에요") ──
  //   sd.groups(엔진 비율)에서 가장 센 묶음과 가장 약한 묶음을 말로만 비교한다. 숫자(%)는 쓰지 않는다. 차이가 작으면 쓰지 않는다.
  var CT = {
    self: { s: { 비겁: '내 뜻대로 버티는 힘', 식상: '하고 싶은 걸 밖으로 꺼내는 힘', 재성: '현실을 따지는 감각', 관성: '책임감', 인성: '생각하고 배우는 힘' },
      w: { 비겁: '내 편을 들어 주는 힘', 식상: '속마음을 말로 꺼내는 힘', 재성: '손익을 따지는 현실 감각', 관성: '스스로 정한 규칙을 지키는 힘', 인성: '멈춰서 돌아보는 힘' },
      so: { 비겁: '그래서 남 기대에 맞추다 정작 내 몫은 자주 양보해요.', 식상: '그래서 속으로 삭인 말이 쌓였다가 엉뚱한 때 터지기 쉬워요.', 재성: '그래서 마음 가는 대로 움직였다가 나중에 계산서를 받기 쉬워요.', 관성: '그래서 시작은 잘하는데 끝까지 같은 속도로 가는 게 어려워요.', 인성: '그래서 같은 실수를 한 번 더 하고 나서야 알아채는 편이에요.' } },
    wealth: { s: { 비겁: '벌겠다는 배짱', 식상: '손으로 만들어 내는 힘', 재성: '돈 냄새를 맡는 감각', 관성: '정해진 자리에서 꾸준히 버티는 힘', 인성: '공부해서 몸값을 올리는 힘' },
      w: { 비겁: '내 몫을 지키는 힘', 식상: '내 솜씨를 돈으로 바꾸는 힘', 재성: '수익화하는 현실 감각', 관성: '돈을 묶어 두는 절제력', 인성: '준비하고 따져 보는 힘' },
      so: { 비겁: '그래서 벌어 놓고도 남 사정에 먼저 풀어 버리기 쉬워요.', 식상: '그래서 일은 잘하는데 값을 부르는 순간 작아지기 쉬워요.', 재성: '그래서 일은 많이 하는데 통장에 남는 건 생각보다 적어요.', 관성: '그래서 들어온 만큼 쉽게 나가요. 새는 구멍이 하나 있는 통장이에요.', 인성: '그래서 좋아 보이면 덜컥 들어갔다가 뒤늦게 계산하기 쉬워요.' } },
    career: { s: { 비겁: '혼자 밀어붙이는 추진력', 식상: '아이디어와 실행력', 재성: '성과를 숫자로 만드는 감각', 관성: '책임감', 인성: '배우고 깊이 파는 힘' },
      w: { 비겁: '내 공을 내 이름으로 챙기는 힘', 식상: '내 생각을 밖으로 보여 주는 힘', 재성: '내 일을 몸값으로 바꾸는 협상 감각', 관성: '조직의 규칙에 맞추는 힘', 인성: '한 번 더 검토하는 꼼꼼함' },
      so: { 비겁: '그래서 일은 내가 했는데 칭찬은 남이 받는 장면이 자주 생겨요.', 식상: '그래서 실력에 비해 덜 알려진 사람이 되기 쉬워요.', 재성: '그래서 고생한 만큼 연봉이나 몫으로 돌아오지 않는 일이 많아요.', 관성: '그래서 실력은 인정받는데 윗사람과 부딪히는 일이 잦아요.', 인성: '그래서 속도는 빠른데 작은 실수 하나로 점수를 깎이기 쉬워요.' } },
    love: { s: { 비겁: '내 기준을 지키는 힘', 식상: '마음을 표현하는 힘', 재성: '상대를 챙기는 현실 감각', 관성: '관계를 책임지는 마음', 인성: '상대를 이해하려는 마음' },
      w: { 비겁: '내 마음을 지키는 힘', 식상: '서운한 걸 바로 말하는 힘', 재성: '상대를 실제로 챙기는 손길', 관성: '약속을 지키는 꾸준함', 인성: '상대 입장에서 생각해 보는 여유' },
      so: { 비겁: '그래서 맞춰 주다 지쳐서 어느 날 갑자기 마음이 식기 쉬워요.', 식상: '그래서 참다 참다 한 번에 터져서 상대를 놀라게 하기 쉬워요.', 재성: '그래서 마음은 큰데 상대는 "나한테 관심 없지?"라고 느끼기 쉬워요.', 관성: '그래서 설렘은 빨리 오는데 오래 가는 게 숙제예요.', 인성: '그래서 내 말이 맞아도 상대는 서운해하는 일이 생겨요.' } }
  };
  CT.relationships = CT.love; CT.timing = CT.self;
  function contrast(c, F) {
    if (!c || !F || !F.sd || !F.sd.groups) return null;
    var tp = c.editorialTopicId, T2 = CT[tp]; if (!T2) return null;
    var st = F.sd.__phState || (Object.defineProperty(F.sd, '__phState', { value: { byCh: {}, used: {}, yearUse: {}, tpl: {} }, enumerable: false }), F.sd.__phState);
    st.ct = st.ct || {}; var id = c.editorialContractId || c.id;
    var own = st.ctOwn || (st.ctOwn = {}), cid = c.id || id; if (own[id] && own[id] !== cid) return null; own[id] = cid;
    if (Object.prototype.hasOwnProperty.call(st.ct, id)) return st.ct[id];
    var key = CT[tp] === CT.love ? 'love' : CT[tp] === CT.self ? 'self' : tp, out = null;
    if (!st.ct['@' + key]) {
      var g = F.sd.groups, ks = Object.keys(g).filter(function (k) { return typeof g[k] === 'number'; }).sort(function (a, b) { return g[b] - g[a]; });
      var S = ks[0], W = ks[ks.length - 1];
      if (S && W && S !== W && g[S] - g[W] >= 12 && T2.s[S] && T2.w[W]) {
        var sp = T2.s[S], wp = T2.w[W];
        out = { text: sp + (/[가-힣]$/.test(sp) && (sp.charCodeAt(sp.length - 1) - 0xAC00) % 28 ? '은' : '는') + ' 높은데 ' + wp + (((wp.charCodeAt(wp.length - 1) - 0xAC00) % 28) ? '은' : '는') + ' 부족한 편이에요. ' + T2.so[W], strong: S, weak: W };
      }
      st.ct['@' + key] = 1;
    }
    st.ct[id] = out; return out;
  }
  function contrastHtml(c, F) { var x = contrast(c, F); if (!x) return ''; ensureStyle(); return '<aside class="ph-hit ph-ct"><p class="ph-k">당신의 센 힘과 빈 곳</p><p class="ph-q">' + esc(x.text) + '</p></aside>'; }
  R.PersonalHits = { contrast: contrast, contrastHtml: contrastHtml, html: html, forChapter: forChapter, ageKo: ageKo, TOPIC: TOPIC, T: T };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.PersonalHits;
})(typeof window !== 'undefined' ? window : globalThis);
