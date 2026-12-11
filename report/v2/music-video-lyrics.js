/* 내 사주 뮤직비디오 — 랩 가사 조합기 (표시 전용, 엔진 점수 산식은 건드리지 않는다)
   · 미리 써 둔 가사 조각을 사주 값으로 골라 3분(180초) 한 곡을 만든다. AI 즉석 생성 없음. 같은 사주 값이면 언제나 같은 곡.
   · 곡 흐름(고정 순서라 어떤 조각이 와도 이야기가 이어진다):
       인트로  4줄  "나는 이런 결의 사람"            일간(10) · 일지(12)
       벌스 1 12줄  "내 기질과 습관"                 가장 센 십성(10×2) · 일주 12운성(12) · 신강약 7단계(×2) · 가장 센 오행(5) · 훅으로 넘어가는 두 줄(용신 5)
       훅      4줄  "내 쪽으로 부는 바람"            용신(5) · 희신(5)
       벌스 2 12줄  "근데 힘들었던 것, 그래도 지금"  약한 십성(5) · 빈 오행(5)/약한 십성 해법 · 구조 패턴(15) · 지금 대운 계절(6)·천간 십성(10)·상태(4) · 다시 일어서는 두 줄(일간 오행 5)
       훅      4줄  (반복)
       브리지  6줄  "올해"                           세운 계절(6) · 세운 천간 십성(10) · 대표 신살·귀인(17)
       아웃트로 4줄 "앞으로"                         조후(3) · 합충(4) · 일주 60갑자 마무리 2줄(DAY_OUTRO)
   · 브라우저(window.ReportV2.MusicVideoLyrics)와 서버(functions/api/music-video.js 가 import)가 같은 파일을 쓴다.
   · 이름·생일은 가사에 넣지 않는다(외부 음악 API 로 개인정보를 보내지 않는다). 연도는 올해 숫자만 쓴다.
   · 검사: node tests/music-video-lyrics-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'mv-lyrics-9';   // 9: 2026-12-11 매운맛 팩폭 톤(찔리지만 웃기고, 아웃트로 '팩폭은 여기까지'에서 응원으로 반전)

  /* 영어 힙합 추임새(ad-lib, 사용자 요청 2026-11-18): 줄 끝에 괄호로 붙인다 — 일레븐랩스는 괄호 안을 뒤에서 받쳐 주는 추임새로 부른다.
     일간 오행의 비트 색깔에 맞춘 묶음(목 저지 클럽·화 레이지·토 아프로비츠·금 록 랩·수 멜로딕 랩). 욕설·약물·폭력 표현은 쓰지 않는다.
     자막 시각을 맞출 때는 stripAdlibs 로 빼고 가사만 비교한다. */
  var ADLIB = {
    목: { items: ['ayy', 'bounce', 'on my way', 'uh'], hype: "let's go" },
    화: { items: ['skrrt', 'woo', 'too hot', 'uh'], hype: "let's go!" },
    토: { items: ['oh-oh', 'steady', 'uh-huh', 'ayy'], hype: 'feel good' },
    금: { items: ['uh!', 'come on', 'cut clean', 'hey'], hype: 'turn it up' },
    수: { items: ['ooh', 'yeah, yeah', 'smooth', 'ayy'], hype: 'let it flow' }
  };
  /* 훅 마지막 줄의 영어 태그(2026-11-20 "더 트렌디하게"): 용신 오행의 한 줄 영어 구호 — 후렴이 귀에 박히게 한국어 가사 끝에 영어로 받친다 */
  var HOOK_TAG = { 목: 'new leaf, new me', 화: 'light it up', 토: 'stand my ground', 금: 'sharp and clean', 수: 'go with the flow' };
  /* 성별(사용자 요청 2026-11-19): 여자 사주는 여성 래퍼, 남자 사주는 남성 래퍼 — 보컬 지시·추임새·패널 칸(주인공 성별)·캐시가 모두 갈린다 */
  var GENDERS = ['F', 'M'], GENDER_KO = { F: '여자', M: '남자' }, GR = { F: 'f', M: 'm' };
  var VOCAL = { F: ['female rapper', 'confident female rap vocals', 'smooth laid-back flow', 'soulful female sung hook', 'korean rap with natural english phrases'], M: ['male rapper', 'confident male rap vocals', 'smooth laid-back flow', 'soulful male sung hook', 'korean rap with natural english phrases'] };
  var NEG_VOCAL = { F: ['male vocals'], M: ['female vocals'] };
  var ADLIB_G = { F: { intro: 'yeah, girl', outro: 'queen, peace out' }, M: { intro: 'yeah, boy', outro: 'king, peace out' } };
  function genderOf(sd) { var g = sd && sd.gender; return g === 'F' || g === 'female' || g === '여' ? 'F' : 'M'; }
  function addAdlibs(lines, sec, el, seed, g, yong) {
    var ag = ADLIB_G[g] || ADLIB_G.M;
    var a = ADLIB[el] || ADLIB.토, last = lines.length - 1, k = 0, pick = function () { return a.items[(seed + sec.length + k++) % a.items.length]; };   // 한 벌스 안에서 차례로 돌려 같은 말이 이어지지 않게
    return lines.map(function (line, i) {
      var tag = null;
      if (sec === 'intro') tag = i === 1 ? ag.intro : i === last ? a.hype : null;
      else if (sec === 'verse1' || sec === 'verse2') tag = (i === 1 || i % 4 === 3) ? pick() : null;
      else if (sec === 'hook') tag = i === 0 ? 'yeah, yeah' : i === last ? (HOOK_TAG[yong] || a.hype) : null;
      else if (sec === 'bridge') tag = i === 0 ? 'hold up' : null;
      else if (sec === 'outro') tag = i === last ? ag.outro : null;
      return tag ? line + ' (' + tag + ')' : line;
    });
  }
  function stripAdlibs(t) { return String(t || '').replace(/\s*\([^)]*\)/g, ''); }
  var BANNED = ['반드시', '무조건', '확정', '대박', '100%', '틀림없', '절대', '저주', '파멸', '재앙', '망한다', '망해', '죽는다', '죽어', '불행해진다', '액운', '흉하다'];
  var ELK = ['목', '화', '토', '금', '수'], ELR = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
  var MAKES = { 수: '목', 목: '화', 화: '토', 토: '금', 금: '수' };   // 생해 주는 쪽 → 받는 쪽
  var SECTIONS = ['intro', 'verse1', 'hook', 'verse2', 'bridge', 'outro'];
  var SECTION_KO = { intro: '인트로', verse1: '벌스 1', hook: '훅', verse2: '벌스 2', bridge: '브리지', outro: '아웃트로' };
  var TAG = { intro: 'Intro', verse1: 'Verse 1', hook: 'Hook', verse2: 'Verse 2', bridge: 'Bridge', outro: 'Outro' };
  /* 구간 길이(ms) — 합계 180초(3분). 랩 한 줄 약 3.6초, 훅은 노래라 한 줄 5초 */
  var DUR = { intro: 14000, verse1: 44000, hook: 20000, verse2: 44000, hook2: 20000, bridge: 22000, outro: 16000 };

  /* ── 인트로 앞 2줄: 일간 10개 */
  var INTRO_STEM = {
    갑: ['Yeah, 큰소리는 쳐 놓고 알람은 다섯 번째에 깨', '그래도 일어서면 누구보다 높이 크는 나무'],
    을: ['Yeah, 괜찮다고 웃고 집에 와서 밤새 곱씹어', '근데 그 질긴 덩굴이 결국 담장을 넘어'],
    병: ['Yeah, 리액션은 백 점, 뒷정리는 남한테 패스', '그래도 내가 오면 방 안이 대낮처럼 밝아'],
    정: ['Yeah, 서운한 건 일기장에만 세 장씩 쓰는 사람', '작은 불인 척해도 끝까지 안 꺼지는 촛불'],
    무: ['Yeah, "알겠어" 해 놓고 속으론 꿈쩍도 안 하는 산', '근데 다들 흔들릴 때 기대는 건 결국 나야'],
    기: ['Yeah, 남의 고민 상담은 프로, 내 고민은 다음 주로', '뭐든 품어 키우는 밭, 이제 나부터 키워'],
    경: ['Yeah, 돌려 말하기 기능은 기본 탑재가 안 됐어', '두들겨 맞을수록 날이 서는 쇠, 그게 나'],
    신: ['Yeah, 남의 맞춤법은 보이는데 내 일정은 안 보여', '깎일수록 빛나는 보석, 좀 예민해도 괜찮아'],
    임: ['Yeah, 머릿속 탭은 스무 개, 정작 끝낸 건 하나', '근데 그 큰 강은 어디로든 길을 내'],
    계: ['Yeah, 눈치는 백 단인데 내 속은 아무도 몰라', '소리 없이 스며들어 결국 다 적시는 비']
  };
  /* ── 인트로 뒤 2줄: 일지 12개 */
  var INTRO_BRANCH = {
    자: ['낮엔 좀비, 자정 넘으면 천재 모드가 켜져', '아침의 나한테 미안한 계획을 또 세워'],
    축: ['느리다는 말 백 번 들어도 내 속도는 내 거', '한번 모은 건 꽉 쥐고 쉽게 안 풀어'],
    인: ['가만있으면 몸이 근질, 일단 나가고 봐', '방향은 나중에 정해도 발은 벌써 출발'],
    묘: ['사진 한 장 고르는 데 삼십 분은 기본', '디테일 하나 때문에 밤을 새워도 행복해'],
    진: ['겉은 평온한 척, 속은 계획 열 개가 회의 중', '언제 터뜨릴지 나만 아는 큰 그림이 있어'],
    사: ['눈치는 레이더급인데 말은 아끼는 편', '한번 꽂히면 검색창이 새벽까지 안 닫혀'],
    오: ['표정 관리 실패, 감정이 얼굴에 생중계', '한번 달리면 브레이크 위치를 까먹어'],
    미: ['순한 얼굴 뒤에 고집은 마른 흙처럼 단단해', '내 사람이다 싶으면 끝까지 그늘이 돼 줘'],
    신: ['생각보다 손이 먼저, 일단 해 보고 고민해', '엉킨 일 푸는 데는 누구보다 빨라'],
    유: ['책상 정리 안 하면 일이 손에 안 잡혀', '말 한마디도 세 번 걸러서 꺼내'],
    술: ['내 사람 건드리면 순하던 나도 으르렁', '문은 늦게 열어도 한번 열면 안 닫아'],
    해: ['상상 속에선 벌써 건물주, 현실은 침대 위', '근데 그 상상력이 진짜 배를 띄우기도 해']
  };

  /* ── 벌스 1 ①: 가장 센 십성 10개 × 2가지 (4줄) */
  var V1_TG = {
    비견: [['남이 하라면 안 하고 내가 하면 밤새 해', '조언은 다 듣고 결국 내 맘대로 가', '도와줄까 물으면 "괜찮아, 혼자 할게"', '그 고집 덕에 여기까지 온 것도 맞아'], ['팀플 단톡방에서 결국 내가 다 했지', '"내가 할게"가 입버릇, 어깨는 늘 뻐근', '비교는 질색인데 순위표는 몰래 봐', '내 이름 건 일에선 누구보다 진심이야']],
    겁재: [['지는 거 싫어서 보드게임도 판을 다시 깔아', '친구 일엔 내가 먼저 열 받아 출동해', '밥값은 내가 낸다며 카드부터 꺼내', '월말 잔고 보고 그제야 정신 차려'], ['"한 판만 더"로 시작한 게 새벽 세 시', '승부욕 켜지면 브레이크는 트렁크에', '의리 지키다 내 통장은 셀프 기부', '그 뜨거움이 내 사람들을 지켜 온 거야']],
    식신: [['인생 목표? 맛있는 거 먹고 푹 자기', '배달 앱 단골 등급은 벌써 VIP', '좋아하는 일엔 시간 가는 줄 몰라', '그 손맛이 진짜 밥벌이가 될 수도 있어'], ['급할수록 느긋, 보는 사람만 속 터져', '마감 전날에도 간식부터 챙겨', '스트레스는 먹고 자면 반은 풀려', '즐기면서 하는 게 결국 오래 가더라']],
    상관: [['틀린 건 틀렸다, 회의실 공기가 얼어붙어', '말이 칼보다 빨라 나중에 수습해', '아이디어는 넘치고 마무리는 남이 해', '근데 그 입담이 판을 바꾼 적도 많아'], ['정해진 틀 보면 일단 삐딱하게 봐', '새벽 메모장엔 사업 아이템만 열 개', '"그건 좀 아닌데" 하는 순간 찍혀 봤지', '그래도 결국 다들 내 말이 맞았다고 와']],
    편재: [['돈 냄새는 귀신같이 맡는데 지갑은 구멍', '이것저것 벌이다 손이 열 개라도 모자라', '약속은 많고 몸은 하나, 스케줄은 테트리스', '판 크게 벌리는 배짱은 아무나 못 가져'], ['사람 만나면 충전, 집에 오면 방전', '쇼핑은 "투자"라고 부르는 편', '감으로 고른 게 의외로 잘 맞아', '현실 감각 하나는 누구보다 빠르지']],
    정재: [['장바구니 가격 비교만 벌써 세 번째', '천 원 아끼려다 한 시간을 썼지', '가계부는 쓰는데 결론은 늘 "왜 없지"', '그래도 그 꼼꼼함이 나를 지켜 온 금고야'], ['계획에 없던 일정이면 표정부터 굳어', '정해진 루틴 깨지면 하루가 꼬여', '확실한 거 아니면 손도 안 대', '느려도 쌓은 건 쉽게 안 무너져']],
    편관: [['힘든 일은 왜 늘 내 책상에 와 있지', '괜찮냐고 물으면 "괜찮아"가 자동 응답', '스트레스는 쌓아 두고 운동으로 터뜨려', '버틴 만큼 단단해진 건 인정해 줄게'], ['내 안의 감독관이 나한테 제일 엄해', '쉬는 날에도 머리는 출근 중', '센 척하는 말투 뒤에 책임감이 산더미', '그 무게 견딘 어깨가 이젠 누군가의 벽']],
    정관: [['약속 시간 십 분 전, 혼자 먼저 와 있어', '새치기하는 사람 보면 속으로 메모해', '칭찬 한마디면 일주일은 버텨', '반듯하게 쌓은 신용이 결국 내 명함'], ['"원래 이렇게 하는 거야"가 입버릇 일 순위', '남 눈치에 하고 싶은 말을 접어 둬', '체면 때문에 손해 본 날도 꽤 돼', '근데 믿을 사람 찾을 땐 다들 나를 봐']],
    편인: [['관심사는 매주 바뀌고 장비는 쌓여 가', '혼자 파고든 덕질이 전문가 수준', '설명은 못 하는데 촉은 소름 돋게 맞아', '남다르단 말, 나한텐 칭찬으로 들려'], ['답장은 느린데 생각은 누구보다 많아', '사람 많은 데선 배터리가 빨리 닳아', '시작한 책은 많고 끝낸 책은 몇 권', '그 엉뚱한 눈이 새 길을 먼저 찾아']],
    정인: [['식당 하나 고르는 데 후기만 한 시간', '결정은 늘 "조금만 더 생각해 볼게"', '배우는 건 좋은데 써먹는 건 미뤄', '근데 한번 이해하면 누구보다 깊이 알아'], ['남의 말 한마디를 밤새 곱씹는 타입', '챙김 받는 건 익숙, 부탁은 어색해', '준비는 완벽한데 출발이 늦어', '천천히 쌓은 생각이 결국 날 지켜 줘']]
  };
  /* ── 벌스 1 ②: 일주 12운성 (2줄) */
  var V1_STAGE = {
    장생: ['첫날의 나는 언제나 의욕 만렙', '그 설렘 끝까지 들고 가는 게 이번 숙제'],
    목욕: ['거울 앞 두 시간, 나가기 전부터 지쳐', '그래도 꾸밀 줄 아는 감각은 진짜야'],
    관대: ['인정받고 싶은 마음, 티 안 내는 척 다 티 나', '근데 그 욕심이 나를 계속 키워 왔어'],
    건록: ['남 밑에선 숨 막혀, 내 자리가 필요해', '내 손으로 번 밥이 제일 맛있어'],
    제왕: ['들어가면 자연스럽게 센터 자리', '리더 기질은 좋은데 가끔 혼자 다 해 버려'],
    쇠: ['한 발 물러서서 보는 게 내 특기', '나서진 않아도 판은 누구보다 잘 읽어'],
    병: ['남 걱정은 오지랖, 내 걱정은 뒷전', '그 다정함, 이제 나한테도 좀 써'],
    사: ['한번 빠지면 바닥까지 파고드는 집중력', '끝난 줄 안 일에서도 답을 찾아내'],
    묘: ['소중한 건 서랍 맨 아래 꼭꼭 숨겨', '묵혀 둔 게 나중에 제일 빛나더라'],
    절: ['아니다 싶으면 미련 없이 리셋 버튼', '끊고 다시 시작하는 용기는 진짜야'],
    태: ['머릿속에선 계획이 벌써 시즌 삼', '이제 첫 화를 방송할 때가 됐어'],
    양: ['누가 챙겨 주면 쑥쑥 크는 타입', '천천히 익은 만큼 끝맛이 달아']
  };
  /* ── 벌스 1 ③: 신강약 7단계 × 2가지 (2줄) */
  var V1_ZONE = {
    극왕: [['내 엔진은 늘 풀가동, 쉬는 법을 몰라', '그 힘 어디에 쓸지만 정하면 끝이야'], ['고집 하나는 국가대표급', '그 고집 방향만 잘 틀면 무서울 게 없어']],
    태강: [['하고 싶은 건 많고 참을성은 짧아', '속도는 충분해, 이제 핸들만 잡아'], ['내가 맞다는 확신이 가끔 과속해', '브레이크 밟는 것도 운전 실력이야']],
    신강: [['혼자서도 잘해서 도와 달란 말을 못 해', '나눠 들면 더 멀리 간다는 거 알지'], ['에너지가 남아돌아 일을 또 벌려', '벌인 일 하나씩 끝내는 게 진짜 힘']],
    중화: [['이쪽 말도 맞고 저쪽 말도 맞아', '애매한 게 아니라 균형 잡는 재능이야'], ['튀진 않아도 어디서든 잘 섞여', '그 무난함이 사실 제일 귀한 무기']],
    신약: [['부탁 거절 못 해서 주말이 사라졌지', '"아니"라고 말하는 연습, 오늘부터 해'], ['남 기분은 귀신같이 읽고 내 기분은 몰라', '내 편 들어 주는 것도 연습이 필요해']],
    태약: [['착하단 소리 듣다가 녹초가 됐어', '쉬는 건 게으른 게 아니라 충전이야'], ['배터리 빨리 닳는 거 알면서 또 무리해', '내 속도대로 가도 늦는 거 아니야']],
    극약: [['센 사람 옆에선 일단 맞춰 주고 봐', '그 맞추는 감각이 사실 생존 천재'], ['큰 물살엔 맞서지 않고 올라타', '기댈 줄 아는 것도 똑똑한 거야']]
  };
  /* ── 벌스 1 ④: 가장 센 오행의 생활 장면 (2줄) */
  var V1_DOMEL = {
    목: ['화분은 늘리는데 물 주는 건 까먹어', '그래도 뭔가 키우고 싶은 마음은 진심'],
    화: ['조용한 방보단 시끌벅적한 데가 좋아', '내가 웃으면 주변까지 같이 데워져'],
    토: ['단골집, 같은 메뉴, 늘 앉는 그 자리', '안 바뀌는 게 나한텐 안전벨트야'],
    금: ['줄 안 맞은 거 보면 손이 먼저 가', '정리된 책상이 곧 내 마음 상태야'],
    수: ['샤워할 때 인생 고민 다 해결해', '근데 나오면 까먹는 게 문제야']
  };
  /* ── 벌스 1 ⑤: 훅으로 넘어가는 두 줄(용신) */
  var V1_PRE = {
    목: ['그러니까 이제 미루기는 그만', '새싹 돋는 쪽으로 몸을 틀어'],
    화: ['그러니까 이제 숨는 건 그만', '불 켜진 무대 쪽으로 걸어가'],
    토: ['그러니까 이제 흔들리는 건 그만', '발밑부터 단단히 다지고 가'],
    금: ['그러니까 이제 미련은 그만', '아닌 건 깔끔하게 잘라 내고 가'],
    수: ['그러니까 이제 꽉 쥐는 건 그만', '힘 빼고 흐름에 몸을 맡겨']
  };

  /* ── 훅 앞 2줄: 용신 / 뒤 2줄: 희신 */
  var HOOK_YONG = {
    목: ['시작 버튼만 백 번, 초록빛 바람이 불어와', '싹 틔워, 싹 틔워, 내일 말고 오늘 틔워'],
    화: ['숨지 마 이제, 붉은빛 바람이 불어와', '켜 버려, 켜 버려, 내 볼륨 끝까지 켜'],
    토: ['흔들리지 마, 노란빛 바람이 불어와', '버텨 봐, 버텨 봐, 끝까지 간 쪽이 이겨'],
    금: ['미련은 컷, 하얀빛 바람이 불어와', '잘라 내, 잘라 내, 아닌 건 잘라 내'],
    수: ['힘 좀 빼, 푸른빛 바람이 불어와', '흘려보내, 흘려보내, 꽉 쥔 손 풀어']
  };
  var HOOK_HEE = {
    목: ['계획은 세 개, 실행은 늘 내일', '그 내일이 오늘이야, 일단 한 줄 써'],
    화: ['단톡방에선 사자, 현실에선 고양이', '그 목소리 이제 밖에서도 내 봐'],
    토: ['작심삼일 세 번이면 벌써 구 일째', '느려도 쌓은 건 아무도 못 뺏어'],
    금: ['장바구니엔 담아 두고 결제는 못 해', '고민은 짧게, 결정은 내가 해'],
    수: ['새벽 두 시 걱정은 아침에 다시 봐', '쉬는 것도 실력, 충전 끝나면 다시 가']
  };

  /* ── 벌스 2 ①: 약한 십성 무리 (앞 2줄: 힘들었던 것 / 뒤 2줄: 해법 — 빈 오행이 있으면 뒤 2줄은 빈 오행 문구) */
  var V2_WEAK = {
    비겁: [['근데 남 맞춰 주다 내 의견은 실종', '"아무거나"가 내 단골 대답이었지'], ['메뉴 하나라도 오늘은 내가 골라', '내 목소리, 생각보다 꽤 괜찮아']],
    식상: [['근데 할 말은 삼키고 집에 와서 혼잣말', '샤워하면서 말싸움은 다 이겼지'], ['한 줄이라도 그 자리에서 꺼내 봐', '말한다고 세상 안 무너져']],
    재성: [['근데 월급은 통장을 스쳐 지나가', '"이번 달만"이 열두 달째 계속돼'], ['안 쓰는 구독 하나 끊는 것부터', '작은 구멍 막으면 숨통이 트여']],
    관성: [['근데 마감은 늘 전날 밤의 나한테 떠넘겨', '규칙은 아는데 지키는 건 다음 기회에'], ['작은 약속 하나만 지켜 보자', '그게 쌓이면 나도 믿을 만한 사람']],
    인성: [['근데 쉬는 법을 몰라 방전될 때까지 달려', '도와 달란 말은 늘 목에서 걸려'], ['쉬는 날엔 진짜로 아무것도 하지 마', '기대도 돼, 그게 지는 거 아니야']]
  };
  var V2_LACK = {
    목: ['내 사주엔 나무가 한 그루도 없대', '시작이 귀찮은 날엔 산책부터 나가'],
    화: ['내 사주엔 불씨가 하나도 없대', '의욕 없는 날엔 햇볕부터 쬐러 나가'],
    토: ['내 사주엔 흙 한 줌이 없대', '붕 뜬 날엔 아침 루틴부터 붙잡아'],
    금: ['내 사주엔 쇠붙이 하나가 없대', '결정 못 하는 날엔 목록에 줄부터 그어'],
    수: ['내 사주엔 물 한 방울이 없대', '머리가 끓는 날엔 찬물부터 한 잔 마셔']
  };
  /* ── 벌스 2 ②: 원국 구조 패턴 (우선순위 순, 2줄) */
  var PATTERN_ORDER = ['재다신약', '군겁쟁재', '관살혼잡', '상관견관', '효신탈식(도식)', '관살과다', '식상과다(설기)', '인성과다', '상관패인', '식신제살', '살인상생', '무재', '무관', '무식상', '무인성'];
  var V2_PATTERN = {
    재다신약: ['하고 싶은 건 뷔페인데 위장은 하나', '다 집지 말고 한 접시만 제대로 먹어'],
    군겁쟁재: ['내 몫 챙기려다 다들 경쟁자로 보여', '나눌 건 나누고 내 거는 먼저 덜어 둬'],
    관살혼잡: ['상사도 열 명, 기준도 열 개', '다 맞추지 말고 내 기준 하나만 붙잡아'],
    상관견관: ['윗사람 앞에서 입이 먼저 나가', '할 말은 하되 타이밍은 한 박자 늦게'],
    '효신탈식(도식)': ['생각은 백 번, 실행은 영 번', '고민은 컵라면 삼 분, 일단 시작해'],
    관살과다: ['남의 짐까지 다 짊어진 퇴근길', '내려놓는 것도 능력이야, 진짜로'],
    '식상과다(설기)': ['말하고 만들고 퍼 주다 배터리 빨간불', '쏟은 만큼 충전도 일정에 넣어'],
    인성과다: ['준비만 하다가 소풍날이 지나갔지', '완벽한 계획보다 일단 신발부터 신어'],
    상관패인: ['튀는 생각에 배움이 붙으면 무기가 돼', '그 반짝임, 이제 실력으로 증명해'],
    식신제살: ['압박이 와도 손이 먼저 해결해', '말 대신 결과물로 조용히 이겨'],
    살인상생: ['힘든 숙제가 올수록 이상하게 커', '버틴 밤들이 결국 내 졸업장이야'],
    무재: ['돈 얘기만 나오면 갑자기 졸려', '작은 저금 하나부터 재미 붙여 봐'],
    무관: ['남이 정한 규칙은 몸에 안 맞아', '내 규칙 하나 만들어서 지키면 돼'],
    무식상: ['속마음은 임시저장함에서 묵는 중', '짧은 메모 한 줄로 일단 꺼내'],
    무인성: ['기댈 데 없이 혼자 다 해 왔지', '이제는 도와 달라는 말도 해 봐'],
    _: ['계획표는 첫 주부터 비가 샜지만', '그 덕에 즉흥 대처는 만렙이 됐어']
  };
  /* ── 벌스 2 ③: 지금 대운 계절 (2줄) + 천간 십성 (1줄) + 상태 (1줄) */
  var V2_DW = {
    opportunity: ['지금 내 십 년은 새 문이 열리는 타이밍', '삐걱대도 일단 손잡이는 돌려 봐'],
    expansion: ['지금 내 십 년은 판이 커지는 구간', '일정표가 꽉 차도 웃는 날이 늘어'],
    harvest: ['지금 내 십 년은 심은 거 거두는 시즌', '그동안 버틴 거, 이제 이자로 돌아와'],
    accumulation: ['지금 내 십 년은 티 안 나게 쌓는 시기', '지루해도 그 벽돌이 나중에 집이 돼'],
    transition: ['지금 내 십 년은 이삿짐 싸는 중', '흔들리는 건 끝이 아니라 새 주소야'],
    defense: ['지금 내 십 년은 지키는 게 이기는 때', '새 판 벌이기 전에 가진 거부터 챙겨']
  };
  var V2_DW_TG = {
    비견: '이번 십 년엔 같이 뛸 사람이 옆에 붙어',
    겁재: '이번 십 년엔 경쟁자도 친구도 같이 늘어',
    식신: '이번 십 년엔 좋아하는 게 밥이 돼',
    상관: '이번 십 년엔 삼킨 말이 무대를 만나',
    편재: '이번 십 년엔 큰 판 돈 냄새가 짙어져',
    정재: '이번 십 년엔 모으는 재미에 눈을 떠',
    편관: '이번 십 년엔 무거운 숙제가 날 단련해',
    정관: '이번 십 년엔 내 이름 걸린 자리가 생겨',
    편인: '이번 십 년엔 엉뚱한 공부가 길을 열어',
    정인: '이번 십 년엔 도와줄 어른이 눈에 띄어'
  };
  var V2_DW_COND = {
    순풍: '바람이 등 뒤에서 밀어 줄 때, 이럴 때 달려',
    보통: '오르막 내리막, 내 보폭이면 충분해',
    주의: '속도는 한 칸 낮추고 안전벨트 꽉 매',
    부담: '무리한 약속 말고 쉬는 날부터 동그라미'
  };
  /* ── 벌스 2 ④: 다시 일어서는 두 줄(일간 오행) — 두 번째 훅으로 넘어간다 */
  var V2_PRE = {
    목: ['잘려도 다시 나는 게 나무의 고집', '한 번 더 고개 들어 해 쪽으로 뻗어'],
    화: ['다 꺼진 줄 알았지? 불씨는 아직 살아 있어', '장작 하나 더 넣고 다시 타올라'],
    토: ['무너진 자리에 다시 흙을 다져', '다시 쌓은 그 자리가 내 대답이야'],
    금: ['두들겨 맞은 쇠일수록 날이 맑아', '한 번 더 갈아서 앞으로 가'],
    수: ['바위에 막히면 물은 돌아갈 뿐', '한 번 더 굽이쳐, 내 길대로 흘러']
  };

  /* ── 브리지 ①: 올해 세운 계절 (2줄, {year} 자리에 올해 연도) */
  var BR_YEAR = {
    opportunity: ['{year}년엔 낯선 연락이 자꾸 와', '귀찮아도 한 번은 답장해 봐, 그게 기회야'],
    expansion: ['{year}년엔 달력이 빽빽해져', '바쁘다고 투덜대면서 웃는 날이 늘어'],
    harvest: ['{year}년엔 묵혀 둔 게 고개를 내밀어', '고생한 나한테 맛있는 저녁 한 끼 사 줘'],
    accumulation: ['{year}년엔 티 안 나게 잔고가 무거워져', '지루한 하루가 사실 제일 남는 장사'],
    transition: ['{year}년엔 익숙한 게 하나둘 바뀌어', '헤맬 땐 잠깐 멈춰서 숨부터 쉬어'],
    defense: ['{year}년엔 지키는 게 버는 거야', '지갑도 마음도 자물쇠 한 번 더 확인해']
  };
  /* ── 브리지 ②: 올해 세운 천간 십성 (2줄) */
  var BR_TG = {
    비견: ['나랑 비슷한 사람이 옆 트랙에 서', '비교 말고 내 호흡대로 뛰어'],
    겁재: ['지갑이 자꾸 혼자 열리는 해', '"기분이다" 하기 전에 계산기부터 켜'],
    식신: ['좋아하는 일로 하루가 꽉 차', '잘 먹고 잘 자는 게 올해 최고의 전략'],
    상관: ['참았던 말이 목구멍을 두드려', '솔직하게, 근데 다정함 한 스푼 넣어서'],
    편재: ['뜻밖의 돈 얘기가 귀에 들어와', '혹하는 제안은 하룻밤 재우고 답해'],
    정재: ['성실한 만큼 통장에 찍히는 해', '자동이체 목록 한 번 정리하면 남아'],
    편관: ['예고 없는 숙제가 툭 떨어져', '몸이 경고등 켜면 그날은 쉬어 가'],
    정관: ['내 이름 불릴 일이 늘어나는 해', '지킨 약속 하나가 평판이 돼'],
    편인: ['혼자 파는 공부가 갑자기 재밌어져', '엉뚱한 호기심이 숨은 문을 찾아'],
    정인: ['기댈 어른, 배울 사람이 눈에 띄어', '도장 찍기 전엔 눈부터 두 번 찍어']
  };
  /* ── 브리지 ③: 대표 신살·귀인 (드문 것부터, 2줄) */
  var STAR_ORDER = ['삼기귀인', '도화살', '고란살', '금신살', '양인살', '천의성', '문창귀인', '학당귀인', '천을귀인', '괴강살', '홍염살', '화개살', '금여록', '암록', '건록', '백호대살', '천문성'];
  var BR_STAR = {
    삼기귀인: ['숨겨 둔 재능 카드가 세 장이나 있대', '아끼지 말고 하나씩 꺼내 써'],
    도화살: ['어딜 가도 시선이 나한테 한 번 더 와', '그 관심, 내 무대 키우는 데 써'],
    고란살: ['혼밥 혼영 혼여행, 혼자가 편한 고수', '그래도 옆자리 하나쯤은 비워 둬'],
    금신살: ['결단력 하나는 칼같이 날카로워', '칼은 칼집에, 필요할 때만 꺼내'],
    양인살: ['한번 쥐면 안 놓는 강철 손아귀', '그 힘으로 내 사람을 지켜 줘'],
    천의성: ['아픈 사람 보면 몸이 먼저 움직여', '그 돌봄, 나한테도 한 번 해 줘'],
    문창귀인: ['말도 글도 내 손에선 착착 정리돼', '그 한 줄이 누군가의 길이 돼'],
    학당귀인: ['배우는 자리에서 눈이 반짝 켜져', '공부한 만큼 정직하게 돌아와'],
    천을귀인: ['막히면 이상하게 누가 꼭 도와줘', '받은 만큼 나도 또 건네 줘'],
    괴강살: ['미지근한 건 못 참는 끓는점', '센 불도 잘 다루면 큰 솥을 끓여'],
    홍염살: ['가만있어도 분위기가 물들어', '그 감성, 밥벌이로도 충분해'],
    화개살: ['혼자 있을 때 영감이 쏟아져', '그 고독이 내 작업실 조명이야'],
    금여록: ['좋은 사람이 좋은 자리를 데려와', '받은 복은 나눌수록 굴러와'],
    암록: ['티 안 나게 숨은 복이 주머니에', '힘들 땐 뒷문이 살짝 열려 있어'],
    건록: ['내 땀으로 번 돈이 제일 든든해', '성실한 두 손이 결국 내 밥줄이야'],
    백호대살: ['한번 터지면 아무도 못 말리는 에너지', '그 힘은 땀이랑 일에 다 쏟아부어'],
    천문성: ['보이지 않는 흐름에 안테나가 먼저 서', '그 느낌, 메모해 두면 나중에 맞아'],
    _: ['아직 이름 안 붙은 재능이 서랍 속에', '하나씩 꺼내 보며 내 색 칠해 가']
  };

  /* ── 아웃트로: 조후 1줄 + 합충 1줄 + 일간 오행 2줄 */
  var OUT_CLIMATE = {
    hot: '팩폭은 여기까지, 뜨거운 나한테 찬물 한 잔',
    cold: '팩폭은 여기까지, 언 손에 핫팩 하나 쥐여 줘',
    mild: '팩폭은 여기까지, 이제 진짜 하고 싶은 말'
  };
  var OUT_REL = {
    clash: '부딪힌 날들이 날 깨운 알람이었어',
    combo: '곁에 있는 사람들이 내 후렴을 같이 불러',
    both: '밀고 당기면서 결국 균형을 찾았어',
    none: '큰 파도 없이도 나는 내 길을 가'
  };
  /* ── 아웃트로 끝 2줄: 60갑자 일주마다 그 일주의 기질을 담은 마무리(사용자 요청 2026-11-19). 표에 없으면 일간 오행(OUT_EL)으로 */
  var DAY_OUTRO = {
    갑자: ['자정의 겨울 강가, 얼음 위에 선 큰 나무', '뿌리는 찬물을 마시고 키를 한 뼘 더 키워'],
    을축: ['언 밭고랑 틈으로 덩굴이 손을 내밀어', '더디게 감은 매듭마다 내 봄이 묶여 있어'],
    병인: ['새벽 숲 꼭대기를 처음 물들이는 해', '내가 깬 아침이 남의 창문까지 번져'],
    정묘: ['봄밤 토끼풀 사이 흔들리는 작은 등불', '남의 어두운 골목에 내 불을 덜어 줘'],
    무진: ['봄비 젖은 큰 산, 안개 속에 용이 뒤척여', '오래 접어 둔 날개를 이제 펼 차례야'],
    기사: ['늦봄 한낮, 햇볕이 고루 스미는 텃밭', '내 손 닿은 이랑마다 내일이 여물어'],
    경오: ['한낮 땡볕 아래 달리는 말의 쇠 등자', '열기에 달궈져도 내 날은 휘지 않지'],
    신미: ['여름 오후 마른 흙 속에 반짝이는 은반지', '흙먼지 털어 낸 자리에서 내 빛이 드러나'],
    임신: ['초가을 바위 협곡을 휘감는 큰 강', '막힌 데를 만나면 물길부터 새로 그려'],
    계유: ['가을 새벽 거미줄에 맺힌 이슬 한 방울', '가장 작은 렌즈로 세상을 또렷이 비춰'],
    갑술: ['노을 진 마른 언덕에 홀로 선 늙은 소나무', '쓰러질 듯 버틴 가지가 이정표가 됐지'],
    을해: ['초겨울 밤 호수 위를 떠도는 연잎 하나', '물결에 몸을 맡겨도 줄기는 놓지 않아'],
    병자: ['한겨울 자정 바다 위로 떠오른 해', '얼음 같은 밤일수록 내 온도가 증명돼'],
    정축: ['눈 덮인 외양간 구석 꺼지지 않는 화로', '식은 손들이 결국 내 곁으로 모여들어'],
    무인: ['새벽 안개 속 호랑이가 사는 큰 산', '한번 디딘 발자국은 되돌아가지 않아'],
    기묘: ['봄 아침 토끼가 뛰노는 갓 갈아엎은 밭', '내 흙에선 남의 꿈도 뿌리를 내려'],
    경진: ['봄 늪에서 용의 비늘처럼 번뜩이는 쇠', '판이 클수록 내 울림은 더 멀리 가'],
    신사: ['초여름 화덕 속에서 빛을 벼리는 보석', '뜨거운 순간마다 진짜 내 결이 떠올라'],
    임오: ['한여름 정오, 햇빛을 싣고 흐르는 큰 강', '끓는 날에도 나는 식은 머리로 흘러가'],
    계미: ['여름 오후 마른 들판에 쏟아지는 소나기', '갈라진 마음마다 스며들어 금을 메워'],
    갑신: ['초가을 바위 절벽에 뿌리박은 큰 나무', '돌을 쪼개며 자란 뿌리라 쉽게 안 뽑혀'],
    을유: ['가을 저녁 서리 내린 담장 위 담쟁이', '여린 잎끝에 칼날 같은 감이 서 있어'],
    병술: ['늦가을 해 질 녘, 언덕을 붉게 태우는 노을', '마지막 빛까지 내 사람 쪽으로 기울여'],
    정해: ['초겨울 밤바다를 비추는 등대 불빛', '헤매던 배들이 나를 보고 항구로 와'],
    무자: ['자정의 겨울 산, 품속에 언 호수 하나', '겉은 고요한 능선, 속은 깊게 출렁여'],
    기축: ['눈 아래 잠든 겨울 밭, 소가 쉬는 새벽', '숨죽인 흙이 봄을 제일 먼저 기억해'],
    경인: ['새벽 숲길을 가르는 호랑이 발톱 같은 도끼', '망설임 대신 길을 쪼개며 앞서가'],
    신묘: ['봄 아침 이슬 맺힌 풀잎 끝의 은바늘', '가는 눈썰미 하나로 판의 실밥을 풀어'],
    임진: ['늦봄 안개 낀 호수에서 몸을 트는 용', '잠잠한 수면 밑에 큰 물굽이를 감췄지'],
    계사: ['초여름 달궈진 돌담 위로 떨어지는 단비', '뜨거운 걸 식힐 줄 아는 손이 나야'],
    갑오: ['한여름 정오 들판을 그늘로 덮은 큰 나무', '말보다 마음이 먼저 달려 나가 있어'],
    을미: ['늦여름 메마른 언덕에 질기게 감긴 칡넝쿨', '가문 날에도 웃음 한 줄은 꼭 남겨 둬'],
    병신: ['초가을 오후 쇠 지붕마다 튕기는 햇살', '재치 한 마디에 굳은 공기가 반짝 깨져'],
    정유: ['가을 저녁 보석함 위에 켜 둔 촛불', '작은 모서리 하나로 큰 마음을 움직여'],
    무술: ['늦가을 노을 아래 산문을 지키는 개 한 마리', '내 사람 앞에선 나는 닫히지 않는 문'],
    기해: ['초겨울 밤 빗물 머금고 쉬는 넓은 밭', '누구든 내 곁에선 신발을 벗고 앉아'],
    경자: ['한겨울 자정 얼음물에 씻긴 칼날', '똑 떨어진 한마디가 엉킨 길을 끊어 내'],
    신축: ['언 흙 속에서 새벽을 기다린 원석', '참아 낸 시간만큼 단면이 맑아져'],
    임인: ['새벽 숲을 적시며 내려가는 큰 강', '내가 지나간 자리마다 숲이 한 뼘 자라'],
    계묘: ['봄 아침 토끼풀 위에 보슬보슬 내리는 비', '부드러운 말 한 방울에 닫힌 문이 열려'],
    갑진: ['봄 안개 낀 큰 산 위로 솟은 푸른 나무', '포부만큼 가지를 하늘 끝까지 뻗어'],
    을사: ['초여름 햇살 아래 담장을 타는 장미 넝쿨', '센스 한 줄기로 회색 벽을 물들여'],
    병오: ['한여름 정오 하늘에 뜬 또 하나의 태양', '내가 들어서면 무대 조명이 필요 없어'],
    정미: ['여름밤 마당 한가운데 타닥이는 모닥불', '곁에 앉은 사람마다 손끝이 데워져'],
    무신: ['초가을 오후 바위산을 깎아 낸 큰 길', '말 대신 결과로 정상을 찍어 보여'],
    기유: ['가을 저녁 황금빛으로 익은 들녘', '챙겨 둔 작은 것들이 곳간을 가득 채워'],
    경술: ['늦가을 노을 속 우뚝 선 돌 성벽', '한번 건 약속은 성문보다 무겁게 지켜'],
    신해: ['초겨울 밤 맑은 샘물에 잠긴 진주', '투명한 속을 보여 줘서 사람이 머물러'],
    임자: ['자정의 겨울 밤바다, 끝이 안 보이는 수평선', '물밑 흐름을 읽는 눈이 누구보다 빨라'],
    계축: ['언 들판 밑으로 소리 없이 흐르는 지하수', '티 안 나게 버틴 물이 우물을 채워'],
    갑인: ['새벽 숲 한가운데 호랑이가 기대 선 거목', '내가 앞서 걸으면 수풀이 길이 돼'],
    을묘: ['봄 아침 들판 가득 번지는 연둣빛 풀', '어느 틈에 섞여도 금세 풍경이 돼'],
    병진: ['봄 안개 구름을 뚫고 오르는 아침 해', '큰 꿈일수록 내 빛이 먼저 가 닿아'],
    정사: ['초여름 한낮, 불꽃 속에서 또 피는 불꽃', '한번 몰입하면 시계도 나를 못 말려'],
    무오: ['한여름 정오, 속불을 품은 화산', '고요하던 능선이 한순간 하늘을 밝혀'],
    기미: ['늦여름 오후 뿌리 깊은 고구마 밭', '남의 속도 말고 내 걸음으로 이랑을 끝내'],
    경신: ['초가을 대장간 모루 위에 겹친 두 칼날', '망설임 없는 한 획으로 판을 정리해'],
    신유: ['가을 저녁 별빛을 깎아 넣은 보석', '실밥 하나 그냥 넘기지 않는 손끝이야'],
    임술: ['늦가을 마른 언덕을 적시며 도는 큰 강', '거친 땅일수록 내 물길은 더 멀리 뻗어'],
    계해: ['초겨울 밤 바다로 이어지는 빗물 한 줄기', '작은 물방울로 시작해 끝내 바다가 돼']
  };
  var OUT_EL = {
    목: ['다 자란 숲도 처음엔 한 뼘 그늘이었지', '내 이야기는 아직 나이테를 늘리는 중'],
    화: ['꺼질 듯 흔들려도 심지는 아직 곧아', '내 불빛은 오늘 밤도 창가에 켜져 있어'],
    토: ['장대비가 쏟아져도 땅은 그 자리에 있지', '내 이야기는 오늘도 한 겹 더 단단해져'],
    금: ['두드린 만큼 더 맑은 종소리가 나지', '내 이야기는 아직 빛을 내는 중이야'],
    수: ['막혀도 물은 끝내 바다를 찾아가지', '내 이야기는 오늘도 굽이굽이 흘러가']
  };

  /* ── 음악 스타일(영어 권장): 일간 오행별 */
  /* 기본은 요즘 유행하는 신나는 K-힙합 비트(사용자 요청 2026-11-18). 오행은 장르 색깔만 바꾼다 — 모두 빠르고 통통 튀는 쪽.
     2026-11-20 "더 트렌디하고 힙하게": 라디오에 바로 걸 수 있는 깔끔한 믹스, 808·트랩 하이햇, 리듬감 있는 플로우(트리플렛·카덴스 바꾸기), 귀에 박히는 구호형 훅,
     한국어 랩에 영어 구절을 자연스럽게 섞는다. 금은 록 랩 → 멜로딕 드릴(금속성 신스), 화는 레이지, 목은 저지 클럽, 토는 아프로스윙·아마피아노, 수는 멜로딕 트랩·플러그앤비.
     가수·곡 이름은 넣지 않는다(일레븐랩스 음악 약관: 실제 아티스트·곡 이름 금지) */
  /* 2026-11-20 2차 "더 그루비하고 느낌 있게": 빠르고 몰아붙이는 비트(레이지 150·저지 클럽 145)를 걷고, 몸이 저절로 까딱이는 그루브 쪽으로.
     템포는 94~108bpm 의 여유 있는 바운스, 스윙 걸린 하이햇, 따뜻한 베이스 라인, 펑크·소울·R&B 화성. 보컬은 박자 뒤에 살짝 기대는 레이드백 플로우. */
  var STYLE_BASE = ['trendy modern k-hip hop', 'upbeat', 'groovy', 'catchy', 'head-nodding bounce', 'swung hi-hats', 'deep warm bass groove', 'polished radio-ready mix'];
  /* 오행별 그루브 색깔 — 목 펑키 바운스, 화 웨스트코스트 그루브, 토 아프로스윙·아마피아노, 금 재지 슬랩 베이스, 수 R&B·네오소울. 어둡고 공격적인 폰크·트랩 메탈은 쓰지 않는다 */
  var STYLE = {
    목: STYLE_BASE.concat(['funky bounce', 'rubbery synth bass', 'talkbox-style synth lead', 'crisp handclaps', '100 bpm']),
    화: STYLE_BASE.concat(['west coast groove', 'bouncy funk bassline', 'warm analog synth stabs', 'punchy claps', '102 bpm']),
    토: STYLE_BASE.concat(['afroswing', 'amapiano log drums', 'smooth rolling bassline', 'sunny summer vibe', '108 bpm']),
    금: STYLE_BASE.concat(['jazzy hip hop groove', 'live slap bass', 'smooth rhodes chords', 'tight swung snares', '96 bpm']),
    수: STYLE_BASE.concat(['r&b-infused melodic rap', 'neo-soul chords', 'silky layered vocals', 'smooth bass groove', '94 bpm'])
  };
  var NEG_STYLE = ['explicit lyrics', 'screaming', 'harsh noise', 'phonk', 'trap metal', 'rage', 'slow ballad', 'sad mood', 'lo-fi', 'acoustic ballad', 'dark gloomy', 'comedic novelty song', 'dated 2000s sound', 'stiff robotic rhythm'];
  var COLOR = { 목: '초록빛', 화: '붉은빛', 토: '노란빛', 금: '하얀빛', 수: '푸른빛' };
  /* 사용자 선택 옵션(2026-11-20): 노래를 만들기 전에 장르·분위기·보컬을 고른다. 'auto' 는 지금까지와 똑같은 곡(같은 캐시)을 만든다.
     장르 auto = 일간 오행 추천(목 펑키·화 웨스트코스트·토 아프로스윙·금 재지·수 R&B). 옵션이 다르면 다른 곡(캐시 열쇠에 스타일이 들어간다).
     보컬을 바꿔도 패널 주인공은 사주 성별 그대로다. */
  var EL_GENRE = { 목: 'funk', 화: 'westcoast', 토: 'afro', 금: 'jazzy', 수: 'rnb' };
  var GENRE = {
    funk: { ko: '펑키 바운스', base: STYLE.목 }, westcoast: { ko: '웨스트코스트', base: STYLE.화 }, afro: { ko: '아프로스윙', base: STYLE.토 },
    jazzy: { ko: '재지 힙합', base: STYLE.금 }, rnb: { ko: 'R&B·소울', base: STYLE.수 },
    boombap: { ko: '붐뱁', base: ['classic korean hip hop', 'boom bap', 'dusty sampled drums', 'hard snare on two and four', 'jazzy vinyl sample chops', 'turntable scratches', 'head-nodding groove', '90 bpm'], unNeg: ['boom bap', 'dated 2000s sound'] },
    trap: { ko: '멜로딕 트랩', base: ['trendy modern k-hip hop', 'upbeat', 'catchy', 'melodic trap', 'pluggnb', 'dreamy bell synths', 'rolling hi-hats', 'hard-hitting 808 bass', 'polished radio-ready mix', '140 bpm'] },
    hardtrap: { ko: '하드 트랩', base: ['trendy modern k-hip hop', 'hard trap', 'booming distorted 808s', 'rapid hi-hat rolls', 'menacing synth bells', 'stadium energy', 'polished radio-ready mix', '145 bpm'] },
    gangsta: { ko: '갱스터 힙합', base: ['west coast gangsta rap groove', 'g-funk', 'whiny g-funk synth lead', 'lowrider bounce', 'deep funk bassline', 'laid-back cool swagger', '92 bpm'], unNeg: ['dated 2000s sound'] },
    drill: { ko: '드릴', base: ['trendy modern k-hip hop', 'drill', 'sliding 808 glides', 'syncopated drill hi-hats', 'tense piano riff', 'cold confident delivery', '142 bpm'] },
    oldschool: { ko: '올드스쿨', base: ['old school hip hop', 'classic breakbeat drums', 'turntable scratching', 'funky horn stabs', 'party block energy', '98 bpm'], unNeg: ['dated 2000s sound'] },
    party: { ko: '신나는 파티', base: ['trendy modern k-hip hop', 'upbeat', 'catchy', 'jersey club bounce', 'sliding 808s', 'bright plucked synths', 'chopped vocal samples', 'festival party energy', 'polished radio-ready mix', '140 bpm'] },
    kpop: { ko: '케이팝 힙합', base: ['k-pop hip hop', 'idol group hip hop energy', 'punchy synth bass', 'big chant chorus', 'dance break', 'glossy pop production', '120 bpm'] },
    lofi: { ko: '로파이 칠합', base: ['lo-fi chill hop', 'dusty rhodes keys', 'soft vinyl crackle', 'lazy swung drums', 'warm tape saturation', '85 bpm'], unNeg: ['lo-fi'] },
    rockrap: { ko: '록 랩', base: ['rock rap crossover', 'distorted electric guitar riffs', 'live band drums', 'arena energy', 'polished mix', '128 bpm'] },
    emo: { ko: '이모 랩', base: ['emo rap', 'melancholic acoustic guitar loop', 'melodic sung rap', 'heavy 808 bass', 'heartfelt emotional delivery', '140 bpm'], unNeg: ['sad mood'] }
  };
  var MOOD = {
    auto: { ko: '기본', styles: [] },
    hype: { ko: '신나게', styles: ['high energy', 'hype crowd ad-libs', 'bigger punchier drums'] },
    chill: { ko: '감성 있게', styles: ['mellow late-night vibe', 'warm atmospheric pads', 'emotional melodic hook'] },
    swag: { ko: '자신만만 스웩', styles: ['cocky confident swagger', 'boastful flex energy', 'punchy ad-libs'] },
    sad: { ko: '아련하고 슬프게', styles: ['melancholic bittersweet', 'nostalgic emotional chords', 'heartfelt delivery'], unNeg: ['sad mood'] },
    dark: { ko: '어둡고 묵직하게', styles: ['dark moody atmosphere', 'heavy brooding bass', 'cinematic tension'], unNeg: ['dark gloomy'] },
    romantic: { ko: '설레고 로맨틱하게', styles: ['romantic warm vibe', 'sweet tender melody', 'smooth seductive groove'] },
    dreamy: { ko: '몽환적으로', styles: ['dreamy ethereal atmosphere', 'lush reverb pads', 'floating vocal layers'] },
    epic: { ko: '웅장하게', styles: ['epic cinematic build', 'orchestral hits', 'triumphant anthem energy'] },
    playful: { ko: '유쾌하고 장난스럽게', styles: ['playful fun bounce', 'quirky catchy melody', 'light cheerful energy'] },
    fierce: { ko: '불타오르게', styles: ['fierce determined energy', 'intense driving drums', 'fired-up delivery'] }
  };
  var VOCAL_KO = { auto: '사주대로', F: '여성 보컬', M: '남성 보컬' };
  /* 목소리 톤(성별과 따로 고른다) */
  var TONE = {
    auto: { ko: '기본', styles: [] },
    deep: { ko: '묵직한 중저음', styles: ['deep low-pitched voice', 'rich baritone rap tone'] },
    husky: { ko: '허스키', styles: ['husky raspy voice', 'gritty textured tone'] },
    smooth: { ko: '부드러운 미성', styles: ['smooth silky voice', 'soft gentle tone'] },
    high: { ko: '하이톤', styles: ['high-pitched bright voice', 'crisp clear tone'] },
    cute: { ko: '아이톤', styles: ['cute youthful bright tone', 'playful sweet high voice'] },
    breathy: { ko: '속삭이듯', styles: ['breathy whisper-like delivery', 'intimate close-mic tone'] },
    power: { ko: '파워풀', styles: ['powerful strong voice', 'belting energetic chorus'] }
  };
  var OPTIONS = {
    genre: ['auto'].concat(Object.keys(GENRE)).map(function (k) { return { id: k, ko: k === 'auto' ? '내 사주 추천' : GENRE[k].ko }; }),
    mood: Object.keys(MOOD).map(function (k) { return { id: k, ko: MOOD[k].ko }; }),
    vocal: Object.keys(VOCAL_KO).map(function (k) { return { id: k, ko: VOCAL_KO[k] }; }),
    tone: Object.keys(TONE).map(function (k) { return { id: k, ko: TONE[k].ko }; })
  };
  function optsOf(o) {
    o = o && typeof o === 'object' ? o : {};
    return { genre: GENRE[o.genre] ? o.genre : 'auto', mood: MOOD[o.mood] ? o.mood : 'auto', vocal: o.vocal === 'F' || o.vocal === 'M' ? o.vocal : 'auto', tone: TONE[o.tone] ? o.tone : 'auto' };
  }
  function negOf(op) { var un = ((op.genre !== 'auto' && GENRE[op.genre].unNeg) || []).concat(MOOD[op.mood].unNeg || []); return NEG_STYLE.filter(function (w) { return un.indexOf(w) < 0; }); }
  function optsKo(op, el) {
    var g = op.genre === 'auto' ? '내 사주 추천(' + GENRE[EL_GENRE[el] || 'afro'].ko + ')' : GENRE[op.genre].ko;
    return [g, MOOD[op.mood].ko, VOCAL_KO[op.vocal]].concat(op.tone && op.tone !== 'auto' ? [TONE[op.tone].ko] : []).join(' · ');
  }

  function hash(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; }
  function elOk(e) { return ELK.indexOf(e) >= 0 ? e : null; }
  function zoneOf(sd) { var z = (sd.strength && sd.strength.zone) || ''; if (V1_ZONE[z]) return z; return /강|왕/.test(z) ? '신강' : /약/.test(z) ? '신약' : '중화'; }
  function seasonOk(s) { return V2_DW[s] ? s : 'accumulation'; }
  function relOf(sd) { var c = (sd.clashes || []).length > 0, m = (sd.combinations || []).length > 0; return c && m ? 'both' : c ? 'clash' : m ? 'combo' : 'none'; }
  function topTG(sd) { var t = sd.tenGods || {}, best = null; Object.keys(V1_TG).forEach(function (k) { var v = +t[k] || 0; if (best === null || v > (+t[best] || 0)) best = k; }); return best && (+t[best] || 0) > 0 ? best : null; }
  var GROUP_TG = { 비겁: '비견', 식상: '식신', 재성: '정재', 관성: '정관', 인성: '정인' };
  function firstIn(order, names) { for (var i = 0; i < order.length; i++) if (names.indexOf(order[i]) >= 0) return order[i]; return '_'; }

  /* 주제: 종합풀이(self, 이 파일) · 연애운·재물운·커리어운·토정비결 신년운세(music-video-lyrics-topics.js) */
  var TOPICS = ['self', 'love', 'wealth', 'career', 'newyear'];
  var TOPIC_KO = { self: '종합풀이', love: '연애운 심화', wealth: '재물운 심화', career: '커리어운 심화', newyear: '토정비결 신년운세' };
  var TOPIC_WORLD = { self: 'w1', love: 'w3', wealth: 'w2', career: 'w7' };
  function TP(t) { return (R.MusicVideoTopics || {})[t] || null; }
  var BANDS = ['매우 높음', '높음', '무난', '다소 낮음', '낮음'], TONES = ['good', 'neutral', 'caution', 'burden'];
  function bandOk(b) { return BANDS.indexOf(b) >= 0 ? b : '무난'; }
  function toneOk(t) { return TONES.indexOf(t) >= 0 ? t : 'neutral'; }
  /* 토정 현대어 풀이 한 괘(TojeongModern[gua]) → 노래에 쓰는 값. 없으면 null */
  function nyOf(extra) {
    if (!extra || !Number.isInteger(extra.year) || !Number.isInteger(extra.gua)) return null;
    var e = extra.entry || ((root.TojeongModern || {})[extra.gua]); if (!e || typeof e.theme !== 'string') return null;
    var tone = toneOk(e.tone), hasMonths = !!(e.months && typeof e.months === 'object');   // 보충본 괘(663·711 등)는 월별 구가 없다 → 한 해 어조만 쓴다
    var months = []; for (var m = 1; m <= 12; m++) months.push(hasMonths ? toneOk(e.months[m] && e.months[m].tone) : tone);
    return { year: extra.year, gua: extra.gua, theme: e.theme.replace(/["“”]/g, '').slice(0, 120), tone: tone, months: months, hasMonths: hasMonths };
  }
  function seasonTone(ms) {   // 석 달 중 가장 많은 어조(같으면 neutral → good → caution → burden 순)
    var c = {}; ms.forEach(function (t) { c[t] = (c[t] || 0) + 1; });
    return ['neutral', 'good', 'caution', 'burden'].reduce(function (best, t) { return (c[t] || 0) > (c[best] || 0) ? t : best; }, 'neutral');
  }
  function toneScore(ms) { var v = { good: 2, neutral: 1, caution: 0, burden: -1 }; return ms.reduce(function (a, t) { return a + v[t]; }, 0); }

  /* 조합에 쓰는 사주 값만 뽑는다(서버 캐시 열쇠·검사용). 꼭 필요한 값이 없으면 null.
     topic: self(기본)·love·wealth·career·newyear, extra: 신년운세일 때 { year, gua[, entry] } */
  function inputsOf(sd, topic, extra) {
    topic = TOPICS.indexOf(topic) >= 0 ? topic : 'self';
    if (topic !== 'self' && !TP(topic)) return null;
    var x = baseInputs(sd); if (!x) return null;
    x.topic = topic;
    if (topic === 'love') x.band = bandOk(sd.sewoon && sd.sewoon.love && sd.sewoon.love.band);
    if (topic === 'wealth') x.band = bandOk(sd.sewoon && sd.sewoon.wealth && sd.sewoon.wealth.band);
    if (topic === 'career') { var top = sd.career && sd.career.top && sd.career.top[0]; x.cat = top && TP('career').bridge[top.category] ? top.category : 'planning'; }
    if (topic === 'newyear') {
      var ny = nyOf(extra); if (!ny) return null; x.ny = ny;
      var al = (sd.annualLuck || []).filter(function (a) { return a && a.year === ny.year; })[0] || {};
      x.sw = seasonOk(al.season); x.swTG = BR_TG[al.stemTG] ? al.stemTG : null; x.year = ny.year;
    }
    return x;
  }
  function baseInputs(sd) {
    if (!sd || !sd.dayMaster || !INTRO_STEM[sd.dayMaster.stem]) return null;
    var el = elOk(sd.dayMaster.el); if (!el) return null;
    var day = (sd.dayPillar && (sd.dayPillar.ko || sd.dayPillar.key)) || '', branch = day.charAt(1);
    var yong = elOk(sd.usefulElements && sd.usefulElements.yong) || el;
    var hee = elOk(sd.usefulElements && sd.usefulElements.hee); if (!hee || hee === yong) hee = Object.keys(MAKES).filter(function (k) { return MAKES[k] === yong; })[0];
    var weak = V2_WEAK[sd.weakestGroup] ? sd.weakestGroup : '인성';
    var tg = topTG(sd) || GROUP_TG[sd.dominantGroup] || '비견';
    var stage = sd.twelveStages && V1_STAGE[sd.twelveStages.day] ? sd.twelveStages.day : '태';
    var temp = sd.climate && Number.isFinite(+sd.climate.temp) ? +sd.climate.temp : 0;
    var dw = sd.currentDaewoon || {}, sw = sd.sewoon || {};
    return {
      stem: sd.dayMaster.stem, el: el, day: day, branch: INTRO_BRANCH[branch] ? branch : '자',
      tg: tg, stage: stage, zone: zoneOf(sd), domEl: elOk(sd.dominantEl) || el, yong: yong, hee: hee,
      weak: weak, lack: elOk(sd.lackEl), weakEl: elOk(sd.weakestEl) || yong,
      pattern: firstIn(PATTERN_ORDER, (sd.patterns || []).map(function (p) { return p && p.name; })),
      dw: seasonOk(dw.season), dwTG: V2_DW_TG[dw.stemTG] ? dw.stemTG : null, dwCond: V2_DW_COND[dw.condition] ? dw.condition : '보통',
      sw: seasonOk(sw.season), swTG: BR_TG[sw.stemTG] ? sw.stemTG : null, year: Number.isInteger(sw.year) ? sw.year : (Number.isInteger(sd.nowYear) ? sd.nowYear : null),
      star: firstIn(STAR_ORDER, (sd.specialStars || []).map(function (s) { return s && s.name; })),
      climate: temp >= 0.5 ? 'hot' : temp <= -0.5 ? 'cold' : 'mild', rel: relOf(sd), g: genderOf(sd)
    };
  }

  /* 입력값(inputsOf 결과)으로 곡을 만든다. 서버는 이 함수만 쓴다(브라우저가 보낸 가사는 믿지 않는다) */
  function fromInputs(x) {
    var topic = x.topic || 'self', tp = topic === 'self' ? null : TP(topic);
    var seed = hash(x.day + '|' + x.tg + '|' + x.zone + '|' + x.stage);
    var bridgeYear = BR_YEAR[x.sw].map(function (l) { return l.replace('{year}년엔', x.year ? x.year + '년엔' : '올해는'); });
    var weakPair = (tp && tp.weak) ? tp.weak[x.weak] : V2_WEAK[x.weak];
    var dwLines = V2_DW[x.dw].slice(); dwLines.push(x.dwTG ? V2_DW_TG[x.dwTG] : '이번 대운엔 내 속도를 찾는 연습을 해'); dwLines.push(V2_DW_COND[x.dwCond]);
    var hook = ((tp && tp.hook) ? tp.hook[x.yong] : HOOK_YONG[x.yong]).concat(HOOK_HEE[x.hee]);
    var intro = INTRO_STEM[x.stem].concat(INTRO_BRANCH[x.branch]), v1, v2, br;
    var tgLines = (tp && tp.tg) ? tp.tg[x.tg] : V1_TG[x.tg][seed % 2], zone = V1_ZONE[x.zone][(seed >>> 4) % 2];
    var weakTail = x.lack ? V2_LACK[x.lack] : weakPair[1];
    if (topic === 'newyear') {
      var ny = x.ny, ms = ny.months, good = ms.filter(function (t) { return t === 'good'; }).length;
      var pickM = function (tone) { var i = ms.indexOf(tone); return i >= 0 ? i + 1 : 0; };
      var best = pickM('good') ? tp.bestMonth.good.replace('{m}', pickM('good')) : pickM('neutral') ? tp.bestMonth.neutral.replace('{m}', pickM('neutral')) : tp.restMonth.none;
      var restTone = pickM('burden') ? 'burden' : pickM('caution') ? 'caution' : null, rest = restTone ? tp.restMonth[restTone].replace('{m}', pickM(restTone)) : tp.restMonth.none;
      if (rest === best) rest = tp.restMonth.rest;
      if (!ny.hasMonths) { best = tp.noMonths[2]; rest = tp.noMonths[3]; }
      var h1 = toneScore(ms.slice(0, 6)), h2 = toneScore(ms.slice(6));
      intro = INTRO_STEM[x.stem].concat([tp.intro[0].replace('{year}', ny.year), '“' + ny.theme + '”']);
      v1 = tp.tone[ny.tone].concat(!ny.hasMonths ? tp.noMonths.slice(0, 2) : tp.goodCount[good >= 7 ? 'many' : good >= 4 ? 'some' : 'few'], [tp.season.spring[seasonTone(ms.slice(0, 3))], tp.season.summer[seasonTone(ms.slice(3, 6))]], zone, V1_PRE[x.yong]);
      v2 = weakPair[0].concat([tp.season.autumn[seasonTone(ms.slice(6, 9))], tp.season.winter[seasonTone(ms.slice(9))], best, rest], tp.halves[h2 > h1 + 1 ? 'up' : h1 > h2 + 1 ? 'down' : 'flat'], V2_PATTERN[x.pattern], V2_PRE[x.el]);
      br = bridgeYear.concat(x.swTG ? BR_TG[x.swTG] : [], BR_STAR[x.star]);
    } else {
      v1 = tgLines.concat(V1_STAGE[x.stage], zone, V1_DOMEL[x.domEl], V1_PRE[x.yong]);
      v2 = weakPair[0].concat(weakTail, V2_PATTERN[x.pattern], dwLines, V2_PRE[x.el]);
      var topicBridge = topic === 'love' || topic === 'wealth' ? tp.bridge[x.band] : topic === 'career' ? tp.bridge[x.cat] : (x.swTG ? BR_TG[x.swTG] : []);
      br = bridgeYear.concat(topicBridge, BR_STAR[x.star]);
    }
    var parts = [
      { id: 'intro', lines: intro, el: x.el },
      { id: 'verse1', lines: v1, el: x.domEl },
      { id: 'hook', lines: hook, el: x.yong },
      { id: 'verse2', lines: v2, el: x.lack || x.weakEl },
      { id: 'hook2', lines: hook.slice(), el: x.yong, repeatOf: 'hook' },
      { id: 'bridge', lines: br, el: x.hee },
      { id: 'outro', lines: [OUT_CLIMATE[x.climate], OUT_REL[x.rel]].concat(DAY_OUTRO[x.day] || OUT_EL[x.el]), el: x.el }
    ];
    var op = optsOf(x.opt), vg = op.vocal === 'auto' ? x.g : op.vocal;   // 보컬 성별(추임새 girl/boy 도 따라감)
    parts.forEach(function (p) { p.lines = p.repeatOf ? parts[2].lines.slice() : addAdlibs(p.lines, p.id, x.el, seed, vg, x.yong); });   // 훅 반복은 첫 훅과 똑같이
    var sections = parts.map(function (p) {
      var base = p.repeatOf || p.id;
      return { id: p.id, name: SECTION_KO[base] + (p.repeatOf ? ' (반복)' : ''), tag: '[' + TAG[base] + ']', lines: p.lines, durationMs: DUR[p.id], panel: panelId(base, topic, x.g, x.day), panelFallback: panelId(base, 'self', x.g, x.day), el: p.el };
    });
    var t = 0; sections.forEach(function (s) { s.startMs = t; t += s.durationMs; });
    var word = tp ? tp.titleWord : '';
    return {
      version: VERSION, topic: topic, topicKo: TOPIC_KO[topic], inputs: x,
      title: (topic === 'newyear' ? x.ny.year + ' ' : '') + x.day + ' 일주, ' + (word ? word + '에 부는 ' : '') + COLOR[x.yong] + ' 바람',
      gender: x.g, hero: heroOf(x.day, x.g), opt: op, optKo: optsKo(op, x.el),
      style: (op.genre === 'auto' ? STYLE[x.el] : GENRE[op.genre].base).concat(MOOD[op.mood].styles, VOCAL[vg] || VOCAL.M, TONE[op.tone].styles), negativeStyle: negOf(op).concat(NEG_VOCAL[vg] || NEG_VOCAL.M),
      sections: sections, totalMs: t,
      lyrics: sections.map(function (s) { return s.tag + '\n' + s.lines.join('\n'); }).join('\n\n')
    };
  }
  function compose(sd, topic, extra) { var x = inputsOf(sd, topic, extra); return x ? fromInputs(x) : null; }

  /* 일레븐랩스 음악 API(music_v2 / music_v2_5) composition_plan(chunks) 모양 — 구간마다 길이(duration_ms)를 지정해 패널·자막 시점이 정확히 맞는다 */
  var LOCAL = { intro: ['groovy intro with bass and keys', 'filtered groove opening up', 'ad-libs'], verse1: ['confident rap verse', 'clear korean rap vocals', 'riding the groove', 'syncopated in-the-pocket flow', 'full groove'],
    hook: ['big catchy chorus', 'groovy sing-along hook', 'repeated chant phrase', 'call-and-response backing vocals', 'soulful vocal harmonies', 'english tag line', 'full groove with bass'], verse2: ['rap verse with rising energy', 'clear korean rap vocals', 'bouncy flow', 'cadence switch-ups', 'groove building'],
    hook2: ['big catchy chorus', 'groovy sing-along hook', 'repeated chant phrase', 'call-and-response backing vocals', 'soulful vocal harmonies', 'english tag line', 'full groove with bass', 'extra energy'], bridge: ['stripped-down groove', 'bass and keys breakdown', 'soulful melodic rap', 'drums back in'], outro: ['groove ride-out', 'smooth fade of the band', 'ad-libs', 'clean ending'] };
  function toElevenPlan(song) {
    return { chunks: song.sections.map(function (s) {
      return { text: s.tag + '\n' + s.lines.join('\n'), duration_ms: s.durationMs, positive_styles: song.style.concat(LOCAL[s.id] || []), negative_styles: song.negativeStyle.slice() };
    }) };
  }

  /* 일레븐랩스 music_v1 composition_plan(MusicPrompt) 모양 — v2_5 가 막힐 때(요금제·형식 오류) 다시 시도하는 예비 형식 */
  function toElevenV1Plan(song) {
    return { positive_global_styles: song.style.slice(), negative_global_styles: song.negativeStyle.slice(),
      sections: song.sections.map(function (s) { return { section_name: s.name, positive_local_styles: (LOCAL[s.id] || []).slice(), negative_local_styles: [], duration_ms: s.durationMs, lines: s.lines.slice() }; }) };
  }

  /* 자막 시각 맞추기: 만든 노래를 음성 인식(일레븐랩스 Scribe)으로 받아 쓴 단어별 시각 [{text, start, end, type}] 으로
     가사 줄마다 실제로 부르는 시작 시각을 찾는다. 랩·노래는 받아쓰기가 조금씩 틀리므로 글자 두 개씩 묶은 조각(바이그램)이 얼마나 겹치는지로 찾고,
     못 찾은 줄은 앞뒤로 찾은 줄 사이를 고르게 나눈다. 찾은 줄이 40% 미만이면 null(화면은 구간 길이 비율로 나눈다).
     결과: [{ s: 구간 번호, l: 줄 번호, t: 시작 ms, e: 끝 ms }] — 부르는 순서대로. 계산량이 작아 서버(Workers)에서 바로 돌린다. */
  function normT(t) { return String(t || '').replace(/[^0-9A-Za-zㄱ-ㆎ가-힣]/g, ''); }
  function bigrams(s) { var o = {}; for (var i = 0; i < s.length - 1; i++) o[s.substr(i, 2)] = 1; return o; }
  function alignToTranscript(song, words) {
    if (!song || !Array.isArray(words)) return null;
    var T = '', at = [], endAt = [];
    words.forEach(function (w) {
      if (!w || (w.type && w.type !== 'word')) return;
      var n = normT(w.text), s = +w.start, e = +w.end; if (!n || !isFinite(s)) return; if (!isFinite(e) || e < s) e = s;
      for (var i = 0; i < n.length; i++) { T += n.charAt(i); at.push(Math.round((s + (e - s) * i / n.length) * 1000)); endAt.push(Math.round(e * 1000)); }
    });
    if (T.length < 20) return null;
    var lines = []; song.sections.forEach(function (s, si) { s.lines.forEach(function (line, li) { lines.push({ s: si, l: li, key: normT(stripAdlibs(line)) }); }); });   // 추임새(괄호)는 빼고 가사만 비교
    var cur = 0, found = 0;
    lines.forEach(function (x) {
      var k = x.key; if (k.length < 3) return;
      var kb = bigrams(k), kn = Object.keys(kb).length, best = -1, bestScore = 0, win = Math.min(T.length, cur + Math.max(160, k.length * 6));
      for (var p = cur; p < win; p++) {
        var seg = T.substr(p, k.length), hit = 0, seen = {};
        for (var q = 0; q < seg.length - 1; q++) { var b = seg.substr(q, 2); if (kb[b] && !seen[b]) { seen[b] = 1; hit++; } }
        // 줄의 첫 글자·첫 두 글자·셋째 글자가 맞으면 가산(조금 앞에서 시작해도 겹침이 비슷하게 나오는 것을 막는다), 가까운 쪽을 조금 더 믿는다
        var sc = hit / kn + (T.charAt(p) === k.charAt(0) ? 0.12 : 0) + (T.substr(p, 2) === k.substr(0, 2) ? 0.12 : 0) + (T.charAt(p + 2) === k.charAt(2) ? 0.06 : 0) - (p - cur) * 0.0004;
        if (sc > bestScore) { bestScore = sc; best = p; }
      }
      if (best >= 0 && bestScore >= 0.34) { x.t = at[best]; x.e = endAt[Math.min(T.length - 1, best + k.length - 1)]; cur = best + Math.max(2, Math.floor(k.length * 0.7)); found++; }
    });
    if (found < lines.length * 0.4) return null;
    // 못 찾은 줄: 앞뒤로 찾은 줄 사이를 고르게 나눈다(처음·끝은 구간 길이 비율로 추정)
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].t != null) continue;
      var a = i - 1; while (a >= 0 && lines[a].t == null) a--;
      var b = i + 1; while (b < lines.length && lines[b].t == null) b++;
      var ta = a >= 0 ? lines[a].t : 0, tb = b < lines.length ? lines[b].t : (ta + 4000 * (b - a));
      lines[i].t = Math.round(ta + (tb - ta) * (i - a) / (b - a));
    }
    for (var j = 1; j < lines.length; j++) if (lines[j].t < lines[j - 1].t) lines[j].t = lines[j - 1].t;   // 순서 뒤집힘 방지
    return lines.map(function (x, j) { var nx = lines[j + 1]; return { s: x.s, l: x.l, t: x.t, e: x.e != null ? x.e : (nx ? nx.t : x.t + 3500) }; });
  }

  /* 주인공(2026-11-20 개편): 사주에 어울리는 사람 래퍼(사주 성별) + 일지의 상징 동물(수호 동물, 일간 오행 색 빛) — 그림 지시문은 functions/api/music-video.js. (2026-11-19 1판은 일주 의인화 동물 래퍼)
     크루는 일지의 삼합 동물 둘, 연애운의 짝은 일지의 육합 동물. 예) 경오 일주 여자 → 여성 래퍼 + 흰 빛의 말, 크루 상징 호랑이·개, 짝 상징 양.
     패널 칸 = 주제 × 성별 × 일주(60) × 구간(6) → 칸 이름 mv-[주제-]<구간>-<일간>-<일지>-<f|m> (예: mv-love-hook-gyeong-o-f).
     조합이 3,600가지라 미리 다 만들지 않고, 사용자가 뮤직비디오를 열 때 빈 칸을 서버가 한 장씩 만들어 채운다(같은 칸은 모두가 같이 쓴다). */
  var STEMS = '갑을병정무기경신임계', BRANCHES = '자축인묘진사오미신유술해';
  var STEM_RO = ['gap', 'eul', 'byeong', 'jeong', 'mu', 'gi', 'gyeong', 'sin', 'im', 'gye'];
  var BRANCH_RO = ['ja', 'chuk', 'in', 'myo', 'jin', 'sa', 'o', 'mi', 'sin', 'yu', 'sul', 'hae'];
  var ANIMAL_KO = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var ANIMAL_EN = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
  var STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  var COLOR_KO = { 목: '푸른', 화: '붉은', 토: '황금빛', 금: '흰', 수: '검은' }, COLOR_EN = { 목: 'blue-green', 화: 'red', 토: 'golden', 금: 'white', 수: 'black' };
  var SAMHAP = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];   // 신자진·인오술·사유축·해묘미
  var YUKHAP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };   // 자축·인해·묘술·진유·사신·오미
  function heroOf(day, g) {
    var si = STEMS.indexOf(String(day || '').charAt(0)), bi = BRANCHES.indexOf(String(day || '').charAt(1)); if (si < 0 || bi < 0) return null;
    var el = STEM_EL[si], grp = SAMHAP.filter(function (x) { return x.indexOf(bi) >= 0; })[0] || [], crew = grp.filter(function (x) { return x !== bi; }), pt = YUKHAP[bi];
    g = g === 'F' ? 'F' : 'M';
    return { day: day, id: STEM_RO[si] + '-' + BRANCH_RO[bi], el: el, gender: g, colorKo: COLOR_KO[el], animalKo: ANIMAL_KO[bi], colorEn: COLOR_EN[el], animalEn: ANIMAL_EN[bi],
      nameKo: COLOR_KO[el] + ' ' + ANIMAL_KO[bi], motifKo: (DAY_OUTRO[day] || [])[0] || '', crewKo: crew.map(function (x) { return ANIMAL_KO[x]; }), crewEn: crew.map(function (x) { return ANIMAL_EN[x]; }), partnerKo: ANIMAL_KO[pt], partnerEn: ANIMAL_EN[pt] };
  }
  function panelId(section, topic, g, day) { var h = heroOf(day, g); return 'mv-' + (topic && topic !== 'self' ? topic + '-' : '') + section + '-' + (h ? h.id : 'gap-ja') + '-' + (GR[g] || 'm'); }
  /* 칸 이름 → { id, topic, section, gender, day, hero } (형식이 틀리면 null) — 서버가 요청을 검사할 때 쓴다 */
  function parsePanelId(id) {
    var m = /^mv-(?:(love|wealth|career|newyear)-)?(intro|verse1|hook|verse2|bridge|outro)-([a-z]+)-([a-z]+)-([fm])$/.exec(String(id || ''));
    if (!m) return null; var si = STEM_RO.indexOf(m[3]), bi = BRANCH_RO.indexOf(m[4]); if (si < 0 || bi < 0 || si % 2 !== bi % 2) return null;   // 60갑자가 아닌 조합(예: 갑축)은 거른다(양간은 양지, 음간은 음지)
    var g = m[5] === 'f' ? 'F' : 'M', day = STEMS.charAt(si) + BRANCHES.charAt(bi), topic = m[1] || 'self';
    return { id: id, topic: topic, topicKo: TOPIC_KO[topic], section: m[2], sectionKo: SECTION_KO[m[2]], gender: g, genderKo: GENDER_KO[g], day: day, hero: heroOf(day, g) };
  }
  /* 60갑자 일주 목록(관리자 화면 선택용) */
  var DAYS = []; for (var di = 0; di < 60; di++) DAYS.push(STEMS.charAt(di % 10) + BRANCHES.charAt(di % 12));
  function panelSlots(topic, g, day) { return SECTIONS.map(function (s) { return parsePanelId(panelId(s, topic, g, day)); }); }

  function bannedIn(text) { return BANNED.filter(function (w) { return String(text).indexOf(w) >= 0; }); }
  function allFragments() {
    var out = [];
    function add(v) { if (Array.isArray(v)) v.forEach(add); else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { add(v[k]); }); else if (typeof v === 'string') out.push(v); }
    [INTRO_STEM, INTRO_BRANCH, V1_TG, V1_STAGE, V1_ZONE, V1_DOMEL, V1_PRE, HOOK_YONG, HOOK_HEE, V2_WEAK, V2_LACK, V2_PATTERN, V2_DW, V2_DW_TG, V2_DW_COND, V2_PRE, BR_YEAR, BR_TG, BR_STAR, OUT_CLIMATE, OUT_REL, OUT_EL, DAY_OUTRO].forEach(add);
    ['love', 'wealth', 'career', 'newyear'].forEach(function (t) { var tp = TP(t); if (tp) Object.keys(tp).forEach(function (k) { if (k !== 'label' && k !== 'world' && k !== 'titleWord') add(tp[k]); }); });
    return out;
  }

  /* 재생 시각(ms) → 지금 구간·줄. song.timing(음성 인식으로 맞춘 줄 시각)이 있으면 그것을 쓰고, 없으면 구간 안에서 줄 수로 고르게 나눈다.
     timing 이 있을 때: 첫 줄 전(전주)·줄 사이 긴 쉼에서는 line 을 빈 문자열로 돌려 자막을 숨긴다(sung=false) */
  function cueAt(song, ms) {
    var secs = song.sections, s = secs[secs.length - 1];
    if (song.timing && song.timing.length) {
      var tm = song.timing, hit = null;
      for (var j = 0; j < tm.length; j++) { if (tm[j].t <= ms) hit = tm[j]; else break; }
      if (!hit) { var f = secs[tm[0].s] || secs[0]; return { section: f, line: '', lineIndex: -1, next: f.lines[tm[0].l] || '', sung: false }; }
      var sec = secs[hit.s] || s, idx = tm.indexOf(hit), nx = tm[idx + 1], nsec = nx && (secs[nx.s] || s);
      var sung = ms <= hit.e + 1200 || (nx && nx.t - hit.e < 2500);
      return { section: sec, line: sung ? sec.lines[hit.l] : '', lineIndex: hit.l, next: nx ? nsec.lines[nx.l] : '', sung: sung };
    }
    for (var i = 0; i < secs.length; i++) if (ms < secs[i].startMs + secs[i].durationMs) { s = secs[i]; break; }
    var n = s.lines.length, k = Math.max(0, Math.min(n - 1, Math.floor((ms - s.startMs) / (s.durationMs / n))));
    return { section: s, line: s.lines[k], lineIndex: k };
  }

  R.MusicVideoLyrics = { OPTIONS: OPTIONS, optsOf: optsOf, optsKo: optsKo, EL_GENRE: EL_GENRE, VERSION: VERSION, BANNED: BANNED, SECTIONS: SECTIONS, SECTION_KO: SECTION_KO, ELK: ELK, ELR: ELR, DAYS: DAYS, GENDERS: GENDERS, GENDER_KO: GENDER_KO, DUR: DUR, TOPICS: TOPICS, TOPIC_KO: TOPIC_KO, TOPIC_WORLD: TOPIC_WORLD,
    inputsOf: inputsOf, fromInputs: fromInputs, compose: compose, toElevenPlan: toElevenPlan, toElevenV1Plan: toElevenV1Plan, alignToTranscript: alignToTranscript, stripAdlibs: stripAdlibs, ADLIB: ADLIB, HOOK_TAG: HOOK_TAG, panelId: panelId, parsePanelId: parsePanelId, panelSlots: panelSlots, heroOf: heroOf, bannedIn: bannedIn, allFragments: allFragments, DAY_OUTRO: DAY_OUTRO, cueAt: cueAt, hash: hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.MusicVideoLyrics;
})(typeof window !== 'undefined' ? window : globalThis);
