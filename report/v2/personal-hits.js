/* 지나온 해로 맞춰 보기 — 개인 맞춤 '적중 장면' 상자 (2026-12-09)
 *   사용자: "내용을 사용자 사주에 맞게 더 디테일하면서 '와 진짜 내 얘기네'라는 느낌이 들도록 고도화"
 *          "책임감은 42프로니 이런 표현은 와닿지 않아" → 숫자 대신 연도·나이와 생활 장면으로 말한다.
 *   하는 일: 그 사람이 지나온 해(최근 15년, 주제별 최소 나이 이상)를 엔진의 분야 점수(evaluateDomainLuck)와
 *           공용 등급(luck-grade.js: 좋음·무난·조심)으로 보고, 가장 센 '조심' 해와 '좋음' 해를 연도·나이로 짚는다.
 *           원인 문장은 그해 들어온 천간의 십성 묶음(비겁·식상·재성·관성·인성)으로 고른다. 지난 일은 "~했을 가능성이 커요/수 있어요/했을지도 몰라요"로 말한다(사용자 결정 2026-12-20: 단정했다 안 맞으면 이탈이 크다).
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
        bi: '{w} 유난히 사람한테 치이고 비교당하던 해였을 가능성이 커요. 내 것 안 뺏기려고 하루 종일 신경이 곤두서 있었을지도 몰라요.',
        sik: '{w} 말 한마디, 충동 한 번에 일이 꼬인 해였을 수 있어요. 저지른 건 많은데 수습이 안 됐을지도 몰라요.',
        jae: '{w} 돈과 현실 문제에 끌려다니느라 정작 나는 지친 해였을 가능성이 커요. 챙길 게 너무 많아 숨 돌릴 틈도 없었을지도 몰라요.',
        gwan: '{w} 위에서 누르고 옆에서 치이던 해였을 가능성이 커요. 잘해도 본전인 일만 한꺼번에 몰려왔을지도 몰라요.',
        in: '{w} 생각만 많고 몸이 안 움직이던 해였을 수 있어요. 결정할 일을 자꾸 뒤로 미뤘을지도 몰라요.'
      },
      good: {
        bi: '{w}는 내 편이 많았던 해였을 가능성이 커요. 혼자였으면 못 했을 일을 사람 덕에 해낸 기억, 있지 않나요?',
        sik: '{w} 하고 싶은 말이나 일을 꺼내는 족족 결과가 따라온 해였을 수 있어요. 그래서 그해를 떠올리면 지금도 기분이 좋을 거예요.',
        jae: '{w}는 손대는 일마다 결과가 나오던 해였을 수 있어요. "어, 이게 되네" 싶었던 순간이 있지 않았나요?',
        gwan: '{w} 자리가 생기고 이름이 불리던 해였을 가능성이 커요. 맡은 일이 무겁기보다 뿌듯했을 수 있어요.',
        in: '{w} 그동안 배운 걸 제대로 인정받은 해였을 가능성이 커요. 뒤에서 밀어 주는 사람도 있었을지도 몰라요.'
      }
    },
    wealth: {
      care: {
        bi: '{w} 돈이 유난히 새던 해였을 가능성이 커요. 밥값에 경조사에 "잠깐만 빌려줘"까지 겹쳐서, 내 돈이 남의 사정을 봐주느라 다 나갔을지도 몰라요.',
        sik: '{w} 뭔가 해 보겠다고 돈부터 쓴 해였을 수 있어요. 장비 사고 강의 듣고, 들어간 돈만큼은 안 돌아왔을지도 몰라요.',
        jae: '{w} 돈 욕심이 앞서서 무리한 선택을 한 해 있지 않나요? 눈앞의 돈은 커 보였는데 손에 남은 건 별로 없었을지도 몰라요.',
        gwan: '{w} 나갈 돈이 줄줄이 정해져 있던 해였을 가능성이 커요. 세금이며 대출이며, 피할 수 없는 돈이 한꺼번에 몰려왔을 수 있어요.',
        in: '{w} 벌이보다 고민과 준비가 길었던 해였을 가능성이 커요. 공부하고 계획 세우느라 통장은 조용했을 수 있어요.'
      },
      good: {
        bi: '{w}는 사람 덕에 돈을 번 해였을 가능성이 커요. 같이 하자는 일, 소개받은 일이 진짜 돈이 됐을지도 몰라요.',
        sik: '{w} 내 손으로 만든 게 돈이 된 경험, 있지 않나요? 움직인 만큼 들어와서 일할 맛이 났을지도 몰라요.',
        jae: '{w}는 돈이 어디서 나오는지 눈에 보이던 해였을 수 있어요. 그해에 잘됐던 일, 그게 당신이 돈 버는 방식이에요.',
        gwan: '{w} 자리나 평가가 오르면서 수입도 같이 오른 해였을 수 있어요. 일 잘한다는 말이 그대로 돈이 됐을지도 몰라요.',
        in: '{w} 자격·서류·도와주는 사람 덕에 돈 문제가 풀린 해였을 수 있어요. 미리 준비해 둔 게 그때 빛을 봤을지도 몰라요.'
      }
    },
    career: {
      care: {
        bi: '{w} 경쟁자 때문에 속 끓인 해였을 가능성이 커요. 같은 자리를 노리는 사람이 유난히 많았을 수 있어요.',
        sik: '{w} 윗사람한테 한마디 했다가 분위기가 싸해진 해였을 수 있어요. 말은 맞았는데 때가 안 좋아서 손해를 봤을지도 몰라요.',
        jae: '{w} 조건부터 따지다 일이 꼬인 해였을 수 있어요. 이리저리 재는 사이 실력 쌓을 시간이 지나갔을지도 몰라요.',
        gwan: '{w} 일은 늘고 인정은 안 늘던 해였을 가능성이 커요. 맡은 건 늘었는데 고맙다는 말은 못 들었을 수 있어요.',
        in: '{w} 준비만 하다 한 해가 간 느낌, 있지 않나요? 고민은 잔뜩 했는데 실제로 해 본 건 몇 개 없었을지도 몰라요.'
      },
      good: {
        bi: '{w} 내 판단으로 밀어붙인 게 통한 해였을 가능성이 커요. 내 일을 해 보고 싶다는 마음이 처음 진지해진 것도 그 무렵 아닌가요?',
        sik: '{w} 내 아이디어, 내 결과물로 이름이 알려진 해였을 가능성이 커요. 일에서 당신 색깔이 처음 제대로 보였을지도 몰라요.',
        jae: '{w}는 일이 돈으로 바로 이어지던 해였을 가능성이 커요. 실적이든 좋은 조건이든, 그해에 뭔가 하나는 챙겼을 수 있어요.',
        gwan: '{w} 자리를 얻거나 한 단계 올라선 해였을 가능성이 커요. 맡은 만큼 인정도 받았을지도 몰라요.',
        in: '{w} 배운 게 경력이 되던 해였을 가능성이 커요. 자격증이나 추천, 끌어 주는 사람 덕에 한 계단 올라섰을 수 있어요.'
      }
    },
    love: {
      care: {
        bi: '{w} 연애보다 친구와 내 일이 먼저라 관계가 식어 간 해였을 가능성이 커요. 상대는 말없이 서운해하고 있었을지도 몰라요.',
        sik: '{w} 말 한마디로 크게 싸운 해였을 가능성이 커요. 별뜻 없이 한 말도 가시처럼 박혔을지도 몰라요.',
        jae: '{w} 마음보다 조건을 먼저 따지다 놓친 인연, 있지 않나요? 머리로 재느라 마음이 하는 말을 못 들었을지도 몰라요.',
        gwan: '{w} 연애가 설렘보다 숙제처럼 느껴지던 해였을 가능성이 커요. 잘해야 한다는 부담에 만나도 편하지 않았을지도 몰라요.',
        in: '{w} 마음은 있는데 끝내 먼저 다가가지 못한 해였을 가능성이 커요. 혼자 생각만 하다 기회가 지나갔을지도 몰라요.'
      },
      good: {
        bi: '{w} 친구처럼 편한 사람과 가까워진 해였을 가능성이 커요. 모임이나 아는 사람 소개로 만난 인연이 있었을 수 있어요.',
        sik: '{w} 유난히 인기 있던 해였을 수 있어요. 무슨 말을 해도 다들 웃어 줬을지도 몰라요.',
        jae: '{w} 설레는 만남이 있었던 해였을 가능성이 커요. 한눈에 마음이 간 사람이 있지 않았나요?',
        gwan: '{w} 관계가 진지해지고 앞날 얘기가 오가던 해였을 수 있어요. 좋아한다는 말로 끝나지 않고, 다음에 무엇을 할지 같이 정하기 시작했을지도 몰라요.',
        in: '{w} 나를 아껴 주는 사람 곁에서 마음이 놓이던 해였을 수 있어요. 밥은 먹었냐는 말 한마디에도 마음이 풀렸을지도 몰라요.'
      }
    },
    health: {
      care: {
        bi: '{w} 괜찮다고 버티다 한 번에 몸이 꺾인 해였을 수 있어요. 그동안 참은 피로가 한꺼번에 몰려왔을지도 몰라요.',
        sik: '{w} 일 벌이고 노느라 잠을 줄인 해였을 가능성이 커요. 신나서 달릴 때는 몰랐는데, 끝나고 보니 체력이 바닥나 있었을지도 몰라요.',
        jae: '{w} 먹고사는 일에 쫓겨 끼니와 잠이 엉망이던 해였을 가능성이 커요. 자는 시간, 먹는 시간이 다 제멋대로였을지도 몰라요.',
        gwan: '{w} 스트레스가 몸으로 먼저 온 해였을 가능성이 커요. 어깨는 돌덩이 같고 자도 잔 것 같지 않았을지도 몰라요.',
        in: '{w} 눕는 시간은 긴데 피곤은 안 풀리던 해였을 수 있어요. 주말 내내 쉬어도 월요일이면 다시 몸이 무거웠을지도 몰라요.'
      },
      good: {}
    }
  };
  var TB = {"flow":{"care":{"bi":"{w}는 남과 나를 자꾸 비교하게 되던 해였을 수 있어요. 잘나가는 사람 소식에 괜히 마음이 쪼그라들었을지도 몰라요.","sik":"{w} 참았어야 할 말을 기어이 해 버린 해였을 가능성이 커요. 속은 시원했는데 뒷감당이 길었을 수 있어요.","jae":"{w} 해야 할 일이 하고 싶은 일을 다 잡아먹은 해였을 가능성이 커요. 먹고사는 일에 하루가 통째로 끌려다녔을지도 몰라요.","gwan":"{w}는 남의 기대에 맞추느라 숨이 막히던 해였을 수 있어요. 안 하면 혼나고 해도 티 안 나는 일만 많았을지도 몰라요.","in":"{w} 누가 정해 주길 기다리다 한 해가 흘러간 느낌, 있지 않나요? 머리는 바쁜데 발은 제자리였을지도 몰라요."},"good":{"bi":"{w} 혼자 결정하고 혼자 밀어붙인 게 통한 해였을 가능성이 커요. 내 힘으로 해내는 맛을 처음 제대로 봤을 수 있어요.","sik":"{w}는 이것저것 벌인 게 다 재미있던 해였을 가능성이 커요. 숨겨 둔 끼까지 밖으로 나와서 주변에서도 알아봤을지도 몰라요.","jae":"{w} 계산이 딱딱 맞아떨어지던 해였을 가능성이 커요. 노력한 만큼 손에 쥐는 것도 분명했을 수 있어요.","gwan":"{w}는 \"역시 너다\" 소리를 들은 해였을 가능성이 커요. 당신이 빠지면 일이 안 돌아가서 여기저기서 찾았을지도 몰라요.","in":"{w} 든든한 사람 덕에 마음이 편하던 해였을 가능성이 커요. 배운 것도 바로 써먹을 데가 생겨서 일이 수월했을 수 있어요."}},"wealth":{"care":{"bi":"{w}는 남 좋은 일에 돈을 쓴 해였을 가능성이 커요. 거절 못 한 부탁 하나에 모아 둔 돈이 나갔을 수 있어요.","sik":"{w} 기분 따라 쓴 돈이 유난히 많던 해였을 가능성이 커요. 연말에 보니 어디 썼는지도 몰랐을지도 몰라요.","jae":"{w}는 돈이 들어오는 만큼 바로 나가던 해였을 가능성이 커요. 큰돈이 통장을 스쳐 지나가기만 했을지도 몰라요.","gwan":"{w} 버는 족족 꼭 내야 할 돈으로 빠져나가던 해였을 가능성이 커요. 내 돈인데 내 마음대로 못 썼을지도 몰라요.","in":"{w}는 버는 것보다 배우고 준비하는 데 돈이 더 들던 해였을 가능성이 커요. 그때는 쓰기만 하는 것 같아 불안했을 수 있어요."},"good":{"bi":"{w} 같이 일한 사람 덕에 수입이 늘어난 해였을 수 있어요. 혼자 벌 때보다 같이 벌 때 훨씬 컸을지도 몰라요.","sik":"{w}는 부업이든 손재주든, 내가 움직인 만큼 돈이 붙던 해였을 가능성이 커요.","jae":"{w} 돈 냄새를 제대로 맡았던 해였을 가능성이 커요. 될 만한 일이 눈에 들어오면 바로 잡을 수 있었을지도 몰라요.","gwan":"{w}는 직함이나 계약이 돈이 되던 해였을 수 있어요. 이름 앞에 뭐가 붙으니 받는 돈도 달라졌을지도 몰라요.","in":"{w} 미뤄 둔 서류나 자격이 돈으로 바뀐 해였을 가능성이 커요. 그동안 공부한 값을 제대로 받았을 수 있어요."}},"career":{"care":{"bi":"{w}는 내 공이 남의 이름으로 올라간 해였을 가능성이 커요. 일은 같이 했는데 칭찬은 한 사람만 받았을 수 있어요.","sik":"{w} 회의에서 바른말 하다 미운털 박힌 해였을 가능성이 커요. 맞는 말을 하고도 손해는 당신이 봤을 수 있어요.","jae":"{w}는 조건 좋은 쪽만 보다 방향이 흔들린 해였을 가능성이 커요. 돈은 보이는데 내가 뭘 하고 싶은지는 안 보였을 수 있어요.","gwan":"{w} 잘해도 티 안 나고 못하면 바로 티 나던 해였을 가능성이 커요. 그러니 윗사람 눈치를 제일 많이 볼 수밖에 없었을 수 있어요.","in":"{w}는 \"조금만 더 준비하고\"를 입에 달고 산 해였을 가능성이 커요. 준비하는 사이 남이 먼저 가져갔을 수 있어요."},"good":{"bi":"{w} 내 사람들과 판을 키운 해였을 수 있어요. 혼자 하던 일이 팀이 됐을지도 몰라요.","sik":"{w}는 당신 방식대로 해도 통하던 해였을 수 있어요. 일 잘한다는 소리를 제일 많이 들었을지도 몰라요.","jae":"{w} 성과가 숫자로 딱 찍힌 해였을 가능성이 커요. 굳이 설명하지 않아도 실적이 대신 말해 줬을지도 몰라요.","gwan":"{w}는 큰 일을 믿고 맡겨 준 해였을 가능성이 커요. 부담은 컸지만 그만큼 이름도 알려졌을 수 있어요.","in":"{w} 좋은 윗사람이나 선생을 만난 해였을 가능성이 커요. 누가 길을 열어 줬을 수 있어요."}},"love":{"care":{"bi":"{w}는 내 고집 때문에 관계가 삐걱이던 해였을 수 있어요. 져 주면 될 일을 끝까지 이기려 들었을지도 몰라요.","sik":"{w} 서운한 걸 비꼬는 말로 돌려 말한 해였을 가능성이 커요. 농담처럼 한 말에 상대는 진짜로 다쳤을지도 몰라요.","jae":"{w}는 마음이 여러 갈래로 흔들리던 해였을 가능성이 커요. 이 사람 저 사람 재다가 한 사람도 못 붙잡았을지도 몰라요.","gwan":"{w} 상대 눈치만 보다 내 마음은 뒷전이던 해였을 가능성이 커요. 맞춰 주다 내가 먼저 지쳐 버렸을 수 있어요.","in":"{w}는 받는 사랑에만 익숙해 표현이 줄던 해였을 수 있어요. 상대는 곁에 있어도 외로웠을지도 몰라요."},"good":{"bi":"{w} 오래 알던 사람이 갑자기 다르게 보인 해였을 수 있어요. 편한 줄만 알았는데 자꾸 생각났을지도 몰라요.","sik":"{w}는 연락이 끊이지 않던 해였을 수 있어요. 당신이 먼저 다가가면 다 받아 줬을지도 몰라요.","jae":"{w} 끌리는 사람한테 망설임 없이 다가간 해였을 가능성이 커요. 마음 가는 대로 움직였는데 상대도 싫어하지 않았을 수 있어요.","gwan":"{w}는 믿을 만한 사람이 곁에 생긴 해였을 가능성이 커요. 불안하던 마음이 그제야 가라앉았을지도 몰라요.","in":"{w} 기대도 되는 사람을 만난 해였을 수 있어요. 마음이 오래 편안했을지도 몰라요."}},"health":{"care":{"bi":"{w}는 남들 다 하는 건 나도 해야 한다며 무리한 해였을 수 있어요. 쉬라는 말을 듣고도 하루만 더 버텼을지도 몰라요.","sik":"{w} 노는 것도 일처럼 몰아서 한 해였을 가능성이 커요. 즐거웠는데 며칠씩 앓아누웠을지도 몰라요.","jae":"{w}는 바빠서 끼니를 대충 때운 날이 더 많았던 해였을 가능성이 커요. 내 몸 챙기는 건 늘 맨 나중이었을지도 몰라요.","gwan":"{w} 긴장이 풀리지 않아 잠을 설치던 해였을 가능성이 커요. 괜찮다고 말하고 다녔지만 몸은 계속 피곤했을 수 있어요.","in":"{w}는 움직이기 싫어 미뤄 둔 운동이 계속 밀린 해였을 수 있어요. 계단 몇 칸에도 숨이 찼을지도 몰라요."},"good":{}}};
  var T40 = {"care":{"bi":"{w} 집보다 밖의 일과 사람에 마음이 쏠려 가까운 사람이 서운해한 해였을 수 있어요. 말 안 해도 알겠지 하다 사이가 멀어졌을지도 몰라요.","sik":"{w} 가까운 사람한테 툭 던진 말이 오래 남은 해였을 가능성이 커요. 편한 사이라 더 거칠게 말했을 수 있어요.","jae":"{w}는 마음보다 돈과 형편 얘기가 앞서던 해였을 가능성이 커요. 가까운 사람끼리 돈 얘기로 얼굴 붉혔을지도 몰라요.","gwan":"{w} 가족 일과 책임에 치여 둘만의 시간이 사라진 해였을 가능성이 커요. 둘이 마주 앉아도 할 일 얘기만 했을 수 있어요.","in":"{w}는 서운한 걸 말 안 하고 혼자 삭인 해였을 가능성이 커요. 곁에 있어도 말이 없는 날이 많았을지도 몰라요."},"good":{"bi":"{w} 오랜 친구나 가까운 사람 덕에 마음이 든든하던 해였을 가능성이 커요. 곁에 사람도 많았을 수 있어요.","sik":"{w}는 가까운 사람과 웃을 일이 많던 해였을 수 있어요. 말도 잘 통했을지도 몰라요.","jae":"{w} 새로운 인연이나 반가운 만남이 이어진 해였을 가능성이 커요. 좋은 사람이 자꾸 찾아왔을 수 있어요.","gwan":"{w}는 가까운 사이가 더 단단해진 해였을 가능성이 커요. 서로 믿고 기댔을 수 있어요.","in":"{w} 누군가 나를 챙겨 주는 게 고맙던 해였을 수 있어요. 아프다는 말 한마디에 달려와 준 사람이 있었을지도 몰라요."}};   // 40세 이상 인연: 연애 장면 대신 가까운 관계 장면
  // 앞날 한 줄: 같은 사람에게 같은 해 예고는 한 번만, 말투는 돌려 쓴다(2026-12-09 반복 검사)
  var NEXT = {
    care: { again: ['비슷한 해가 {y}년에 다시 와요. 이번에는 미리 알고 있으니, 그해에는 일을 조금 덜 벌여 두세요.', '{y}년에 이런 해가 한 번 더 와요. 그땐 같은 데서 넘어지지 마세요.', '{y}년이 이 해와 닮았어요. 그해엔 큰 결정을 한 박자 늦추세요.'],
      none: ['다행히 앞으로 5년 안에는 이만큼 센 해가 없어요.', '앞으로 5년 안에는 이 정도로 센 해는 안 보여요. 그때도 버텼으니 이제 한숨 돌려도 돼요.'] },
    good: { again: ['이런 해가 {y}년에 또 와요. 그때는 망설이지 마세요.', '{y}년에 좋은 기회가 다시 와요. 이번엔 미리 준비해 두세요.', '{y}년이 이 해와 닮았어요. 그해엔 한 걸음 더 크게 내디뎌도 돼요.'], none: [''] }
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
    self: { s: { 비겁: '자립심', 식상: '표현력', 재성: '돈 감각', 관성: '책임감', 인성: '생각하는 힘' },
      w: { 비겁: '내 것을 챙기는 마음', 식상: '속마음을 말하는 힘', 재성: '돈 감각', 관성: '내가 정한 약속을 지키는 힘', 인성: '멈춰서 돌아보는 힘' },
      so: { 비겁: '그래서 남 기대에 맞추다 정작 내 몫은 자주 양보해요.', 식상: '그래서 속으로 삭인 말이 쌓였다가 엉뚱한 때 터지기 쉬워요.', 재성: '그래서 마음 가는 대로 움직였다가, 돈이나 시간이 얼마나 들었는지는 나중에야 알게 돼요.', 관성: '그래서 시작은 잘하는데 끝까지 같은 속도로 가는 게 어려워요.', 인성: '그래서 같은 실수를 한 번 더 하고 나서야 알아채는 편이에요.' } },
    wealth: { s: { 비겁: '벌겠다는 배짱', 식상: '만들어 내는 재주', 재성: '돈 냄새를 맡는 감각', 관성: '꾸준히 일하는 책임감', 인성: '배우려는 마음' },
      w: { 비겁: '내 몫을 지키는 힘', 식상: '내 솜씨에 값을 매기는 힘', 재성: '돈으로 바꾸는 감각', 관성: '안 쓰고 참는 힘', 인성: '미리 따져 보는 힘' },
      so: { 비겁: '그래서 벌어 놓고도 남 사정에 먼저 풀어 버리기 쉬워요.', 식상: '그래서 일은 잘하는데 값을 부르는 순간 작아지기 쉬워요.', 재성: '그래서 일은 많이 하는데 통장에 남는 건 생각보다 적어요.', 관성: '그래서 돈이 들어오면 쓸 일부터 떠올라서, 들어온 만큼 쉽게 나가요.', 인성: '그래서 좋아 보이면 덜컥 들어갔다가 뒤늦게 계산하기 쉬워요.' } },
    career: { s: { 비겁: '혼자 밀어붙이는 추진력', 식상: '아이디어와 실행력', 재성: '성과를 내는 감각', 관성: '책임감', 인성: '깊이 파고드는 힘' },
      w: { 비겁: '내 공을 챙기는 힘', 식상: '내 실력을 알리는 힘', 재성: '내 몸값을 부르는 힘', 관성: '조직의 규칙에 맞추는 힘', 인성: '한 번 더 검토하는 꼼꼼함' },
      so: { 비겁: '그래서 일은 내가 했는데 칭찬은 남이 받는 장면이 자주 생겨요.', 식상: '그래서 실력에 비해 덜 알려진 사람이 되기 쉬워요.', 재성: '그래서 고생한 만큼 연봉이나 몫으로 돌아오지 않는 일이 많아요.', 관성: '그래서 실력은 인정받는데 윗사람과 부딪히는 일이 잦아요.', 인성: '그래서 속도는 빠른데 작은 실수 하나로 점수를 깎이기 쉬워요.' } },
    love: { s: { 비겁: '내 기준을 지키는 힘', 식상: '마음을 표현하는 힘', 재성: '상대를 챙기는 마음', 관성: '관계를 책임지려는 마음', 인성: '상대를 이해하려는 마음' },
      w: { 비겁: '내 마음을 지키는 힘', 식상: '서운한 걸 바로 말하는 힘', 재성: '상대를 챙기는 눈치', 관성: '처음 마음을 이어 가는 힘', 인성: '상대 입장을 헤아리는 마음' },
      so: { 비겁: '그래서 맞춰 주다 지쳐서 어느 날 갑자기 마음이 식기 쉬워요.', 식상: '그래서 참다 참다 한 번에 터져서 상대를 놀라게 하기 쉬워요.', 재성: '그래서 마음은 큰데 상대는 "나한테 관심 없지?"라고 느끼기 쉬워요.', 관성: '그래서 설렘은 빨리 오는데, 익숙해지고 나면 처음처럼 정성을 들이기가 어려워요.', 인성: '그래서 내 말이 맞아도 상대는 서운해하는 일이 생겨요.' } }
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
        out = { text: sp + (/[가-힣]$/.test(sp) && (sp.charCodeAt(sp.length - 1) - 0xAC00) % 28 ? '은' : '는') + ' 강한데 ' + wp + (((wp.charCodeAt(wp.length - 1) - 0xAC00) % 28) ? '은' : '는') + ' 약한 편이에요. ' + T2.so[W], strong: S, weak: W };
      }
      st.ct['@' + key] = 1;
    }
    st.ct[id] = out; return out;
  }
  function contrastHtml(c, F) { var x = contrast(c, F); if (!x) return ''; ensureStyle(); return '<aside class="ph-hit ph-ct"><p class="ph-k">당신의 센 힘과 빈 곳</p><p class="ph-q">' + esc(x.text) + '</p></aside>'; }
  R.PersonalHits = { contrast: contrast, contrastHtml: contrastHtml, html: html, forChapter: forChapter, ageKo: ageKo, TOPIC: TOPIC, T: T };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.PersonalHits;
})(typeof window !== 'undefined' ? window : globalThis);
