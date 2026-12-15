/* 운세 환경 해석 모듈 — 엔진(engine.js)의 계산 결과만 읽어 "어떤 환경이 부각되는가"를 조건부 문장으로 만든다.
   · 점수·가중치를 새로 만들지 않는다. 원국/운 간지, 십성, 오행, 합충, 용신 역할, 원국 십성 비율만 근거로 쓴다.
   · 모든 문장은 사전 문구(PHRASES)에서 조건을 평가해 고르며, 선택한 규칙 ID·문구 ID·배제된 규칙을 trace로 남긴다.
   · 브라우저·Node 공용. 사용: MantraLuckInterpret.build(Manse, ch, item, level, ctx)
     ctx = { daeun, seun, wolun, prev }  (각각 M.luckItem 형태. 해당 기간의 상위 운과 직전 기간) */
(function (G) {
  'use strict';
  var VERSION = 'luck-env-20261116-1', PHRASE_VERSION = 1, REV = 0;   // REV: 게시 문구가 바뀔 때마다 올라 캐시를 무효화한다

  // ───────────── 사전 문구: 십성별 ─────────────
  // area: work 직업·사회 / wealth 재물·경제 / rel 인간관계·인연 / move 생활·이동 / learn 학습·재정비
  var TGD = {
    비견: { grp: 0, core: '나와 같은 기운(비견)이 들어와 내 기준과 독립성이 중요해지는', mean: '자기 주관, 독립, 같은 처지의 동료와의 관계',
      scene: { work: '내 방식대로 일하고 싶은 마음이 커지고, 독립이나 부업을 따져 보게 될 수 있습니다.', wealth: '수입과 지출을 내가 직접 정하고 관리하려는 흐름이 강해질 수 있습니다.', rel: '비슷한 입장의 동료·친구와의 관계가 가까워지거나, 서로 양보하지 않는 상황이 생길 수 있습니다.', move: '혼자 쓰는 공간이나 내 생활 리듬을 새로 정비하게 될 수 있습니다.', learn: '남의 기준보다 내 기준으로 공부 방향을 정하는 일이 중요해질 수 있습니다.' },
      good: '내 기준이 약해 휘둘리던 구조라면 주관을 세우는 데 도움이 되는 쪽으로 읽습니다.', bad: '이미 내 고집이 강한 구조라면 협업에서 양보가 부족해지기 쉽습니다.', act: '결정은 내가 하되, 같이 하는 사람에게 이유를 한 번 설명하는 습관을 두세요.' },
    겁재: { grp: 0, core: '경쟁과 나눔의 기운(겁재)이 들어와 사람 사이의 몫이 부각되는', mean: '경쟁, 분배, 협업, 주변 사람과의 자원 나눔',
      scene: { work: '동료와 성과를 나누거나 경쟁하는 상황, 팀 단위 프로젝트가 늘어날 수 있습니다.', wealth: '공동 비용, 보증, 빌려주고 빌리는 일처럼 돈이 사람과 얽히는 주제가 커질 수 있습니다.', rel: '인맥이 넓어지는 한편 내 몫을 두고 신경 쓰이는 관계가 생길 수 있습니다.', move: '여럿이 함께 쓰는 공간이나 동행·동거 같은 생활 형태가 주제가 될 수 있습니다.', learn: '혼자보다 스터디나 모임에서 배우는 쪽이 더 잘 맞을 수 있습니다.' },
      good: '혼자 버티던 구조라면 도움을 주고받는 사람이 늘어나는 쪽으로 읽습니다.', bad: '재성(돈)이 약한 구조에서는 지출과 분배 부담이 커질 수 있어 주의가 필요합니다.', act: '돈과 역할은 시작 전에 글로 정해 두세요. 친한 사이일수록 더 그렇습니다.' },
    식신: { grp: 1, core: '꾸준히 만들고 표현하는 기운(식신)이 들어와 결과물이 중요해지는', mean: '생산, 꾸준한 표현, 기술, 먹고 즐기는 여유',
      scene: { work: '맡은 일을 꾸준히 다듬어 눈에 보이는 결과물로 남기는 일이 중요해질 수 있습니다.', wealth: '내가 가진 기술·콘텐츠로 수입을 만드는 흐름이 부각될 수 있습니다.', rel: '부드럽게 말하고 챙기는 방식으로 관계가 편안해질 수 있습니다.', move: '생활 리듬과 건강 습관, 취미 공간을 정돈하는 주제가 떠오를 수 있습니다.', learn: '배운 것을 직접 만들어 보며 익히는 방식이 잘 맞을 수 있습니다.' },
      good: '원국에서 식상이 적어 표현이 막혔던 구조라면 숨통이 트이는 쪽으로 읽습니다.', bad: '식상이 이미 많은 구조라면 벌여 놓은 일이 늘어 에너지가 분산될 수 있습니다.', act: '새로 벌이기보다 이미 하고 있는 일 한두 가지의 품질을 올리는 쪽을 택하세요.' },
    상관: { grp: 1, core: '기존 방식을 고치고 드러내려는 기운(상관)이 들어와 표현과 변화가 부각되는', mean: '표현, 비판, 방식 개선, 기존 규칙과의 마찰',
      scene: { work: '불합리해 보이는 절차를 바꾸자고 말하게 되거나, 창작·기획·말로 하는 일이 늘 수 있습니다.', wealth: '아이디어를 수익 구조로 바꿔 보려는 시도가 늘 수 있고, 기분에 따른 지출도 늘 수 있습니다.', rel: '솔직한 말이 관계를 시원하게 하기도, 상대에게 날카롭게 들리기도 하는 시기일 수 있습니다.', move: '답답한 환경을 벗어나 보려는 생각이 커질 수 있습니다.', learn: '정해진 틀보다 자유로운 방식의 공부·창작이 더 끌릴 수 있습니다.' },
      good: '인성이 받쳐 주거나 표현을 쓸 곳이 분명한 구조라면 창작·기획 성과로 이어지는 쪽으로 읽습니다.', bad: '관성(직장·규칙)이 중요한 구조라면 윗사람·조직과의 마찰이 늘 수 있어 말의 수위를 조절해야 합니다.', act: '불만은 감정이 가라앉은 뒤 문서나 제안 형태로 전달하세요.' },
    편재: { grp: 2, core: '움직이는 재물의 기운(편재)이 들어와 거래와 확장이 부각되는', mean: '유동적 수입, 사업·영업, 넓은 인맥, 활동 범위 확대',
      scene: { work: '영업·제휴·프리랜스처럼 바깥으로 나가 일을 만드는 활동이 늘 수 있습니다.', wealth: '수입 경로가 다양해지는 한편 지출·투자 제안도 함께 늘 수 있습니다.', rel: '새로운 사람과 만날 기회가 늘고, 가볍고 넓은 관계가 많아질 수 있습니다.', move: '이동과 출장, 활동 지역을 넓히는 일이 늘 수 있습니다.', learn: '실전에서 부딪치며 배우는 일이 많아져 정리된 공부는 뒤로 밀리기 쉽습니다.' },
      good: '재성이 적어 기회가 부족했던 구조라면 선택지가 늘어나는 쪽으로 읽습니다.', bad: '재성이 이미 많거나 일간이 약한 구조라면 욕심내다 감당하기 어려운 규모를 맡을 수 있습니다.', act: '새 제안은 작은 규모로 먼저 시험하고, 감당 가능한 한도를 미리 정해 두세요.' },
    정재: { grp: 2, core: '안정적인 재물의 기운(정재)이 들어와 수입과 관리가 부각되는', mean: '꾸준한 수입, 저축, 계약, 성실한 관리',
      scene: { work: '정해진 급여·계약 조건과 맡은 업무의 범위를 정리하는 일이 중요해질 수 있습니다.', wealth: '고정 수입, 저축, 고정비 점검 같은 관리 중심 주제가 부각될 수 있습니다.', rel: '현실적인 조건을 따지며 관계를 정리하거나, 안정적인 인연을 생각하게 될 수 있습니다.', move: '주거비·생활비를 기준으로 거처와 생활 기반을 다시 살펴볼 수 있습니다.', learn: '실용적이고 자격·실무와 연결되는 공부가 우선순위에 오를 수 있습니다.' },
      good: '지출이 헐겁던 구조라면 관리 습관을 잡기 좋은 쪽으로 읽습니다.', bad: '지나치게 안전만 택하면 기회를 놓칠 수 있고, 일간이 약하면 책임질 돈이 부담이 될 수 있습니다.', act: '고정 수입과 고정 지출을 한 번 표로 정리해 보세요.' },
    편관: { grp: 3, core: '책임과 압박의 기운(편관)이 들어와 평가와 규율이 부각되는', mean: '책임, 압박, 경쟁, 평가, 규율',
      scene: { work: '새 업무를 맡거나 능력을 평가받는 일, 책임 범위가 넓어지는 상황이 나타날 수 있습니다.', wealth: '책임질 지출이나 급히 필요한 비용이 생길 수 있어 예비 자금 점검이 중요해질 수 있습니다.', rel: '윗사람·경쟁자와 긴장 관계가 생기거나, 내가 누군가를 책임져야 하는 관계가 부각될 수 있습니다.', move: '직무나 근무지가 바뀌는 등 환경이 갑자기 움직이는 일이 생길 수 있습니다.', learn: '시험·심사처럼 평가받는 형태의 공부가 주제가 될 수 있습니다.' },
      good: '인성이 받쳐 주거나 관성을 쓸 힘(일간의 힘)이 충분한 구조라면 책임 확대를 성장의 계기로 읽을 수 있습니다.', bad: '관성이 이미 많거나 일간이 약한 구조라면 과도한 책임과 압박에 주의하는 쪽으로 읽습니다.', act: '맡을 일과 거절할 일을 먼저 나누고, 몸 상태와 일정 여유를 같이 점검하세요.' },
    정관: { grp: 3, core: '질서와 신뢰의 기운(정관)이 들어와 직책과 약속이 부각되는', mean: '직책, 규율, 신뢰, 사회적 인정, 정해진 절차',
      scene: { work: '직책·평가·승급 같은 공식적인 절차와 역할이 중요해질 수 있습니다.', wealth: '계약·규정·세금 같은 정해진 틀 안에서 돈을 다루는 일이 부각될 수 있습니다.', rel: '약속과 예의를 중시하는 관계, 공식적인 인연(소개·상견례 등)이 주제가 될 수 있습니다.', move: '소속이 바뀌거나 정식 절차를 거쳐 환경이 정리되는 일이 생길 수 있습니다.', learn: '정해진 커리큘럼과 자격 체계를 따라가는 공부가 잘 맞을 수 있습니다.' },
      good: '체계가 없어 흔들리던 구조라면 안정된 역할을 얻는 쪽으로 읽습니다.', bad: '관성이 이미 많은 구조라면 눈치와 체면 때문에 답답함이 커질 수 있습니다.', act: '규정과 기한을 먼저 확인하고, 약속한 것은 문서로 남기세요.' },
    편인: { grp: 4, core: '비주류의 깊은 관심과 재정비의 기운(편인)이 들어와 내적 변화가 부각되는', mean: '독특한 관심사, 직관, 전문 분야, 혼자 생각하는 시간',
      scene: { work: '남들이 잘 안 하는 전문 분야나 새로운 방식을 익히려는 흐름이 생길 수 있습니다.', wealth: '당장 수입보다 준비와 정비에 시간이 쓰여 수입이 늦게 반영될 수 있습니다.', rel: '혼자 있는 시간이 늘고 소수의 사람과 깊게 이야기하는 쪽으로 관계가 정리될 수 있습니다.', move: '이동보다 생활을 단순하게 하고 내 공간을 정비하는 쪽이 주제가 될 수 있습니다.', learn: '전문 분야·연구·상담·심리처럼 깊이 있는 공부가 부각될 수 있습니다.' },
      good: '식상과 균형이 맞는 구조라면 전문성을 쌓는 시간으로 읽습니다.', bad: '식신 기운이 약한데 인성이 강해지면 생각만 길어지고 실행이 늦어질 수 있습니다.', act: '생각이 길어지면 작은 실행 하나를 날짜와 함께 정해 두세요.' },
    정인: { grp: 4, core: '배움과 보호의 기운(정인)이 들어와 준비와 도움이 부각되는', mean: '학습, 자격, 문서, 어른·스승의 도움, 심리적 안정',
      scene: { work: '자격·교육·문서 업무가 늘거나, 윗사람의 도움을 받을 수 있는 상황이 생길 수 있습니다.', wealth: '벌이를 늘리기보다 지키고 준비하는 쪽(문서·계약 검토)이 주제가 될 수 있습니다.', rel: '나를 챙겨 주는 어른이나 멘토와의 관계가 중요해질 수 있습니다.', move: '집·문서와 관련된 일(계약, 정리)이 주제가 될 수 있습니다.', learn: '시험·자격·학업처럼 배우고 인정받는 일이 가장 자연스럽게 풀릴 수 있습니다.' },
      good: '지치고 기반이 약했던 구조라면 회복하고 도움을 받는 시기로 읽습니다.', bad: '인성이 이미 많은 구조라면 준비만 하다 실행이 늦어지거나 의존이 커질 수 있습니다.', act: '배우는 것과 해 보는 것의 비율을 정해 두고, 배운 것은 작게라도 바로 써 보세요.' },
  };
  var AREA = {
    work: { name: '직업·사회 환경', topics: '직장·업무 책임·경쟁·평가·독립과 사업·역할 변화' },
    wealth: { name: '재물·경제활동', topics: '수입 활동·지출 부담·거래와 계약·자산 관리' },
    rel: { name: '인간관계·인연', topics: '협력·경쟁·대인관계·연애와 결혼·가족·관계 재편' },
    move: { name: '생활·이동 환경', topics: '이사·거주 환경·이직·활동 영역·새 생활 기반' },
    learn: { name: '학습·재정비', topics: '공부·자격·전문성·사고방식 변화·장기 계획' },
  };
  var AREA_KEYS = ['work', 'wealth', 'rel', 'move', 'learn'];
  var SCOPE = { daeun: ['10년 동안', '대운'], seun: ['이 해에', '세운'], wolun: ['이 달에', '월운'], ilun: ['이 날에', '일진'] };
  var REL_TEXT = {
    '충': '서로 부딪혀 기존 상태가 움직이기 쉬운 작용입니다',
    '천간충': '주도권이나 가치관이 부딪히기 쉬운 작용입니다',
    '형': '마찰을 거치며 조정이 필요해지기 쉬운 작용입니다',
    '파': '기존 구조에 작은 균열이나 재조정이 생기기 쉬운 작용입니다',
    '해': '관계나 진행 과정에서 어긋남이 생기기 쉬운 작용입니다',
    // 원진·귀문관: 엔진 luckRelations 가 내는 관계(engine.js WONJIN·GWIMUN). 뜻은 풀이 문안(reading-insight-data-2.js)과 맞춘다. 2026-11-06 보충
    '원진': '끌리면서도 불편한 감정이 섞여 가까운 사이에서 미묘한 거리감이 생기기 쉬운 작용입니다',
    '귀문관': '예민함과 직감이 높아져 작은 신호에도 신경이 오래 쓰이기 쉬운 작용입니다',
    '육합': '서로 묶여 결속하거나 성질이 달라지기 쉬운 작용입니다',
    '삼합': '세 글자가 모여 하나의 기운을 만드는 작용입니다',
    '반합': '합의 일부만 이루어져 조짐 수준에 머무는 작용입니다',
    '방합': '같은 방향의 글자가 모여 힘을 키우는 작용입니다',
    '천간합': '두 천간이 묶여 성향이 달라지거나 얽매이기 쉬운 작용입니다',
  };
  var POSN = { year: '년주', month: '월주', day: '일주', hour: '시주' };
  var POS_AREA = { year: '조상·바깥 환경', month: '직업·사회 환경', day: '나와 배우자 자리', hour: '자녀·말년·계획' };

  // 문구 DB(관리자·추적용): 위 표를 레코드로 펼친다. 검수 상태는 모두 draft(검수 후 승인).
  var PHRASES = [];
  Object.keys(TGD).forEach(function (tg) {
    var d = TGD[tg];
    function add(kind, extra, text) { PHRASES.push(Object.assign({ id: 'tg.' + tg + '.' + kind + (extra.area ? '.' + extra.area : ''), type: kind, tenGod: tg, periods: ['daeun', 'seun', 'wolun', 'ilun'], review: 'draft', version: PHRASE_VERSION, text: text }, extra)); }
    add('core', {}, d.core); AREA_KEYS.forEach(function (a) { add('scene', { area: a }, d.scene[a]); });
    add('good', {}, d.good); add('bad', {}, d.bad); add('act', {}, d.act);
  });

  // ───────────── 타임라인 카드 첫머리: 6분류 × 시간 단위(대운·세운·월운) 18칸 (2026-11-06) ─────────────
  // 6분류 이름은 report/v2/luck6.js(Luck6.of)가 엔진 값으로 정한다. 이 표는 그 결과를 말로 옮길 뿐 판정하지 않는다.
  // hook = 카드 큰 제목(첫 문장) · body = 생활 장면 2문장 · do = 할 일 1개 · trap = 빠지기 쉬운 함정 1개.
  // 톤: 해요체, 명리 용어 없이 일상 장면으로, 사건을 단정하지 않는다(…기 쉬워요/…수 있어요). 근거: docs/TIMELINE_COPY_COVERAGE_2026-11-06.md 3-1
  var SIX_LEVELS = ['daeun', 'seun', 'wolun'], SIX_PARTS = ['hook', 'body', 'do', 'trap'];
  var SIX_TYPE = { hook: 'sixHook', body: 'sixBody', do: 'sixDo', trap: 'sixTrap' };
  var SIX = {
    '기회기': {
      daeun: ['이 10년은 새로운 문이 자주 열리는 시기예요.',
        '이직 제안, 새로 알게 된 사람, 해 보고 싶던 공부처럼 "이거 한번 해 볼까?" 싶은 일이 여러 번 찾아와요. 10년은 길어서, 처음 몇 년에 고른 것이 뒤의 몇 년을 좌우하기 쉬워요.',
        '2~3년 단위로 "이번에 시험해 볼 것 하나"를 정하고, 안 맞으면 미련 없이 다음 걸로 넘어가세요.',
        '기회가 많다 보니 다 잡으려다 10년 내내 시작만 하다 끝나기 쉬워요.'],
      seun: ['올해는 "해 볼까?" 싶은 일이 평소보다 자주 들어와요.',
        '새 프로젝트 제안이나 소개, 우연히 본 공고처럼 작은 계기가 여러 번 생기기 쉬워요. 다 큰일로 이어지지는 않지만, 그중 한두 개는 내년의 방향을 바꿀 수 있어요.',
        '올해 들어오는 제안 중 하나는 작게라도 직접 해 보세요. 해 보지 않으면 맞는지 알 수 없어요.',
        '설레는 마음에 기존 일을 한꺼번에 접으면, 새 일이 자리 잡기 전에 버틸 힘이 모자랄 수 있어요.'],
      wolun: ['이번 달은 새 연락이나 제안이 눈에 띄기 쉬워요.',
        '오랜만에 온 연락, 단톡방에 흘러나온 정보, 갑자기 잡힌 미팅처럼 가볍게 지나칠 만한 일이 계기가 될 수 있어요. 한 달은 짧으니 크게 벌이기보다 문만 열어 두는 정도가 좋아요.',
        '이번 달에는 미뤄 둔 답장이나 약속 하나를 먼저 잡아 보세요.',
        '들뜬 김에 이번 달 안에 결론까지 내려고 하면 성급한 결정이 되기 쉬워요.'],
    },
    '확장기': {
      daeun: ['이 10년은 해 온 일을 크게 키워도 버틸 힘이 붙는 시기예요.',
        '맡는 일의 범위, 만나는 사람, 활동하는 지역이 넓어지기 쉬워요. 팀을 맡거나 가게를 하나 더 내는 것처럼 "규모"가 바뀌는 선택이 자연스럽게 따라와요.',
        '지금 잘 되는 것 하나를 골라, 몇 년에 걸쳐 단계별로 키우는 계획을 세워 보세요.',
        '넓히는 속도가 관리하는 속도를 넘으면, 10년 뒤에 남는 것보다 지친 기억이 더 많을 수 있어요.'],
      seun: ['올해는 하던 일을 한 단계 키워 보기 좋은 해예요.',
        '일이 늘거나 같이 일하는 사람이 많아지고, 거래처나 고객층이 넓어지기 쉬워요. 바쁜 만큼 성과도 커질 수 있지만, 그만큼 손이 모자라는 순간도 함께 와요.',
        '늘릴 것 하나와 남에게 넘길 일 하나를 같이 정해 두세요.',
        '"들어오는 건 다 받자"고 하면 연말에 일은 많았는데 남는 게 없을 수 있어요.'],
      wolun: ['이번 달은 일이 불어나기 쉬운 달이에요.',
        '회의나 약속이 늘고, 하던 일에 새 일이 하나씩 붙기 쉬워요. 바빠도 흐름은 나쁘지 않으니 겁먹기보다 순서를 잘 정하는 게 중요해요.',
        '이번 달 일정표에 "안 할 일"을 먼저 한 줄 적어 두세요.',
        '빈 시간 없이 꽉 채우면 월말에 체력이 먼저 떨어질 수 있어요.'],
    },
    '수확기': {
      daeun: ['이 10년은 새로 벌이기보다 쌓아 온 것을 거두는 시기예요.',
        '그동안 해 온 일이 직급, 연봉, 이름값처럼 눈에 보이는 결과로 돌아오기 쉬워요. 대신 새로 시작하는 일은 예전만큼 쉽게 붙지 않을 수 있어요.',
        '성과가 나는 일을 기록으로 남기고, 그 결과에 맞는 대우를 요구하는 걸 미루지 마세요.',
        '잘 풀린다고 판을 크게 다시 벌이면, 거둔 것을 지키기 어려워질 수 있어요.'],
      seun: ['올해는 그동안 한 일이 결과로 돌아오기 쉬운 해예요.',
        '평가, 보너스, 계약 성사처럼 열심히 했던 일의 답이 나오기 쉬워요. 반대로 손대지 않았던 일은 올해도 크게 달라지지 않을 수 있어요.',
        '올해 낸 성과를 숫자로 정리해 두고, 연봉 협상이나 단가 조정 때 꺼내 쓰세요.',
        '성과가 보이자마자 큰돈을 쓰거나 새 일을 크게 벌이면 금방 빠져나가기 쉬워요.'],
      wolun: ['이번 달은 마무리하고 챙기기 좋은 달이에요.',
        '끝내지 못한 일을 닫거나, 받을 돈과 받을 인정을 챙기기 좋은 흐름이에요. 새 일을 벌이기보다 이미 손에 든 것을 정리하는 쪽이 이득이에요.',
        '이번 달 안에 끝낼 일 하나와 받아 낼 것 하나를 정해 두세요.',
        '마무리 직전에 새 일을 끼워 넣으면 둘 다 어정쩡하게 끝날 수 있어요.'],
    },
    '축적기': {
      daeun: ['이 10년은 겉보다 안을 채우는 시기예요.',
        '눈에 띄는 큰 변화는 적어도 실력, 자격, 저축, 믿을 만한 사람처럼 나중에 쓰일 것이 쌓이기 쉬워요. 남들보다 느려 보여도, 이 시기에 쌓은 것이 다음 10년의 밑천이 돼요.',
        '몇 년이 걸려도 괜찮은 목표 하나(자격, 저축액, 전문 분야)를 정하고 꾸준히 채워 가세요.',
        '결과가 안 보인다고 2~3년마다 방향을 바꾸면 쌓던 것이 자꾸 처음으로 돌아가요.'],
      seun: ['올해는 티 나지 않게 실력을 쌓는 해예요.',
        '승진이나 큰 수익처럼 눈에 띄는 일은 적을 수 있지만, 배우고 모으고 다지는 일에는 힘이 잘 붙어요. 올해 쌓은 것은 한두 해 뒤에 쓰임새가 드러나기 쉬워요.',
        '올해 끝까지 할 공부나 저축 하나를 정하고, 매주 시간을 정해 두세요.',
        '남들 소식에 조급해져서 준비 안 된 일에 뛰어들면 올해 쌓을 것을 놓쳐요.'],
      wolun: ['이번 달은 조용히 채우는 달이에요.',
        '큰일 없이 평범하게 흘러가기 쉬운 달이에요. 이럴 때 미뤄 둔 공부, 정리, 운동처럼 혼자 할 수 있는 일을 하면 효과가 잘 남아요.',
        '이번 달에 매일 또는 매주 반복할 작은 습관 하나를 정해 보세요.',
        '아무 일도 없다고 느슨해지면 한 달이 그냥 지나가 버리기 쉬워요.'],
    },
    '변동기': {
      daeun: ['이 10년은 판이 한 번쯤 크게 바뀌기 쉬운 시기예요.',
        '직장, 사는 곳, 가까운 사람처럼 오래 유지하던 자리가 움직이기 쉬워요. 처음엔 흔들려도, 정리할 것을 정리하고 나면 새 자리가 잡히는 경우가 많아요.',
        '몇 년에 한 번씩 "계속할 것, 줄일 것, 끝낼 것"을 나눠 적고, 큰 결정은 하나씩 순서대로 하세요.',
        '바뀌는 게 불안하다고 다 붙잡으면, 결국 원치 않는 때에 한꺼번에 바뀌기 쉬워요.'],
      seun: ['올해는 계획대로 흘러가지 않을 가능성을 열어 두세요.',
        '부서 이동, 이사, 관계 정리처럼 예상하지 못한 변화가 생기기 쉬운 해예요. 나쁜 일이라기보다, 오래 미뤄 둔 정리가 올해 앞당겨지는 쪽에 가까워요.',
        '올해 바꿀 것과 지킬 것을 미리 나눠 두고, 계약이나 이사 같은 큰일은 일정에 여유를 두세요.',
        '변화가 생길 때마다 즉흥적으로 결정하면 연말에 후회할 선택이 남기 쉬워요.'],
      wolun: ['이번 달은 일정이 자주 바뀔 수 있어요.',
        '약속이 미뤄지거나, 갑자기 일이 들어오거나, 생각지 못한 지출이 생기기 쉬운 달이에요. 큰 흐름이 바뀐다기보다 자잘한 변수가 많은 쪽이에요.',
        '이번 달 일정은 꽉 채우지 말고, 중요한 약속은 하루 이틀 여유를 두고 잡으세요.',
        '변수에 짜증 난 김에 큰 결정을 내리면 다음 달에 다시 뒤집고 싶어질 수 있어요.'],
    },
    '방어기': {
      daeun: ['이 10년은 얻는 것보다 지키는 것이 더 큰 힘이 되는 시기예요.',
        '책임이나 지출, 신경 쓸 일이 평소보다 많아지기 쉬워요. 큰 승부를 걸기보다 현금, 건강, 가까운 관계 같은 기본을 단단히 해 두면 다음 시기에 훨씬 가볍게 움직일 수 있어요.',
        '고정 지출, 빚, 건강 검진처럼 "새는 곳"부터 점검하는 습관을 이 시기 내내 유지하세요.',
        '뒤처진 것 같아 만회하려고 한 번에 크게 거는 선택이 이 시기에 가장 부담이 커요.'],
      seun: ['올해는 무리하지 않는 것이 이기는 방법이에요.',
        '예상 밖의 지출, 부담스러운 부탁, 몸의 피로가 평소보다 쌓이기 쉬운 해예요. 새로 늘리기보다 지금 가진 것을 지키는 쪽으로 계획을 세우면 한 해가 훨씬 편해져요.',
        '올해 초에 비상금과 쉬는 날을 먼저 정해 두고, 큰 약속은 한 번 더 생각한 뒤에 하세요.',
        '남의 보증, 큰 투자, 무리한 확장처럼 되돌리기 어려운 결정은 올해 피하는 편이 좋아요.'],
      wolun: ['이번 달은 속도를 줄이는 게 이득이에요.',
        '피곤이 쌓이거나, 사소한 일로 부딪히거나, 돈이 예상보다 더 나가기 쉬운 달이에요. 한 달만 조심하면 지나가는 흐름이니 겁먹을 필요는 없어요.',
        '이번 달은 일정을 하나 줄이고, 카드값과 고정 지출을 한 번 확인해 두세요.',
        '이번 달에 서둘러 만회하려고 하면 오히려 실수가 늘 수 있어요.'],
    },
  };
  Object.keys(SIX).forEach(function (six) {
    SIX_LEVELS.forEach(function (lv) {
      SIX_PARTS.forEach(function (part, i) {
        PHRASES.push({ id: 'six.' + six + '.' + lv + '.' + part, type: SIX_TYPE[part], six: six, periods: [lv], review: 'draft', version: PHRASE_VERSION, text: SIX[six][lv][i] });
      });
    });
  });
  var PH = {}; PHRASES.forEach(function (p) { PH[p.id] = p; });
  // 6분류 이름(Luck6.of(ev).label)과 시간 단위로 카드 첫머리 문안을 꺼낸다. 게시본이 있으면 applyPublished 가 바꾼 본문이 나온다.
  function sixCopy(six, level) {
    if (!SIX[six] || SIX_LEVELS.indexOf(level) < 0) return null;
    var out = { six: six, level: level, ids: [] };
    SIX_PARTS.forEach(function (part) { var id = 'six.' + six + '.' + level + '.' + part; out[part] = PH[id].text; out.ids.push(id); });
    return out;
  }

  // ───────────── 보조 계산 ─────────────
  var grpOf = function (tgIdx) { return (tgIdx / 2) | 0; };
  var LH = function (b) { return ((1 - b) % 12 + 12) % 12; };   // 지지 육합 짝(자축·인해·묘술·진유·사신·오미)
  function pullOf(M, ch, p) {   // 운 글자가 끌어오는 십성 묶음(천간 0.4 + 지장간 0.6)
    var d = ch.pillars.day.s, g = [0, 0, 0, 0, 0];
    if (M.groupPull) return M.groupPull(M.stemEl(d), p).slice();   // 공통 엔진 산식(2026-11-20)
    g[grpOf(M.TG.indexOf(M.tenGod(d, p.s)))] += 0.4;
    M.HIDDEN[p.b].forEach(function (h) { g[grpOf(M.TG.indexOf(M.tenGod(d, h[0])))] += 0.6 * h[1] / 30; });
    return g;
  }
  var lvlOf = function (v) { return v >= 0.55 ? '강조' : v >= 0.3 ? '보통' : '약함'; };
  var josa = function (w, a, b) { var c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c % 28 ? a : b); };

  // ───────────── 십성 비율 문장의 근거 확인 (2026-11-16, docs/LUCK_FLOW_YONG_RECHECK.md) ─────────────
  // "원국에 이 십성이 적다/많다"는 사실만으로 좋고 나쁨을 정하지 않는다. 문장이 말하려는 방향(dir: good = 채워서 도움, bad = 과해서 부담)을
  // 판단 기준별로 확인해 네 갈래로 나눈다. 점수는 읽기만 한다.
  //   unified  통합 용신 역할값이 같은 방향 → 기존 좋음·나쁨 칸
  //   theory   통합과는 다르지만 이 사주에 적용되는 개별 기준(억부·조후·통관·격국·제화, 가종격 가능성)이 같은 방향 → 기준을 밝힌 복합 해석
  //   cond     개별 기준도 아니지만 이 운의 구조(luckStructures)·합·합거·충이 그 방향을 만든다 → 이유를 밝힌 조건부 해석
  //   neutral  어떤 근거도 없다 → 좋고 나쁨 없이 사실만
  var THEORY_LABEL = { eokbu: '강약(억부)', johu: '온도·습도(조후)', tonggwan: '통관', gyeok: '격국', jehwa: '제화', jong: '종격 가능성' };
  var THEORY_KEYS = ['eokbu', 'johu', 'tonggwan', 'gyeok', 'jehwa'];
  var GRP_TGS = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
  var SIGN = function (dir, v) { return dir === 'good' ? v > 1e-9 : v < -1e-9; };
  function ratioJudge(M, ch, x, ev, rels, gi, dir) {
    var u = ch.unified, dEl = M.stemEl(ch.pillars.day.s), e = (dEl + gi) % 5;
    if (!u || !u.roleV) return { type: 'unified', e: e };   // 통합 판단이 없는 옛 결과: 예전 방식 그대로
    if (SIGN(dir, u.roleV[e])) return { type: 'unified', e: e };
    var keys = THEORY_KEYS.filter(function (k) {
      var t = u.theories && u.theories[k]; if (!t || !t.applicable) return false;
      if (k === 'eokbu' && u.mode === 'jong') return false;   // 종격이 성립하면 억부 판단은 쓰지 않는다
      var list = dir === 'good' ? (t.favor || []) : (t.avoid || []).concat(k === 'gyeok' ? (t.harm || []) : []);
      return list.indexOf(e) >= 0;
    });
    if (u.mode !== 'jong' && u.jong && (u.jong.status === 'ga' || u.jong.status === 'hold') && M.jongCore) {
      var Z = M.jongCore(ch), zr = Z && Z.roles && Z.roles[e];
      if (zr && (dir === 'good' ? (zr === '용신' || zr === '희신') : (zr === '기신' || zr === '구신'))) keys.push('jong');
    }
    if (keys.length) return { type: 'theory', e: e, keys: keys };
    var reasons = [], tgs = GRP_TGS[gi];
    (ev.luckStructures || []).forEach(function (s) {
      if (!SIGN(dir, s.v) || !tgs.some(function (t) { return s.label.indexOf(t) >= 0; })) return;
      var why = s.label.split(' — ')[1] || s.name; reasons.push({ kind: 'struct', name: s.name, text: why.replace(/ \(해소 글자가.*$/, '') });
    });
    var viaStem = tgs.indexOf(x.stemTG) >= 0, viaBr = tgs.indexOf(x.branchTG) >= 0, rv = function (el) { return u.roleV[el]; };
    rels.forEach(function (r) {
      var other = r.members.filter(function (m) { return m !== 'luck'; }), via = r.kind === 'stem' ? viaStem : viaBr; if (!via || !other.length) return;
      if (/합/.test(r.type) && r.el != null && SIGN(dir, rv(r.el))) reasons.push({ kind: 'hap', name: r.name, text: r.name + '으로 ' + M.EL_K[r.el] + ' 기운(' + u.roles[r.el] + ')이 생김' });
      else if (r.type === '천간합' && other[0] !== 'day' && ch.pillars[other[0]]) { var ne = M.stemEl(ch.pillars[other[0]].s); if (SIGN(dir, -rv(ne))) reasons.push({ kind: 'hapgeo', name: r.name, text: r.name + '으로 ' + POSN[other[0]] + ' 천간의 ' + u.roles[ne] + ' 글자를 묶음' }); }
      else if (r.type === '충' && other.length === 1 && ch.pillars[other[0]]) { var be2 = M.BR_EL[ch.pillars[other[0]].b]; if (SIGN(dir, -rv(be2))) reasons.push({ kind: 'clash', name: r.name, text: r.name + '으로 ' + POSN[other[0]] + ' 지지의 ' + u.roles[be2] + ' 자리를 흔듦' }); }
    });
    if (reasons.length) return { type: 'cond', e: e, reasons: reasons };
    return { type: 'neutral', e: e };
  }
  // 통합 판단이 역할값을 실제로 누그러뜨린 오행: 어느 기준이 그 오행을 원하는지(기신·구신) 또는 꺼리는지(용신·희신)
  var ROLE_BASE_V = { '용신': 1, '희신': 0.5, '한신': 0, '구신': -0.5, '기신': -1 };
  function softenedBy(ch, e) {
    var u = ch.unified; if (!u || !u.roleV || !u.theories) return null;
    var base = ROLE_BASE_V[u.roles[e]], v = u.roleV[e]; if (base == null || Math.abs(v - base) < 1e-9) return null;
    var up = v > base, keys = THEORY_KEYS.filter(function (k) { var t = u.theories[k]; return t && t.applicable && k !== u.primary && !(k === 'eokbu' && u.mode === 'jong') && t.urgency >= 2 && (up ? (t.favor || []) : (t.avoid || [])).indexOf(e) >= 0; });
    return keys.length ? { up: up, keys: keys } : null;
  }
  var tnames = function (keys) { return keys.map(function (k) { return THEORY_LABEL[k]; }).join('·'); };

  function areaScores(M, ch, x, g, rels, sinsal) {
    var ev = x.ev, volN = (ev.volatilityScore || 0) / 100, yeokma = sinsal.some(function (q) { return q.name.indexOf('역마') >= 0; }) ? 1 : 0;
    var bonds = rels.filter(function (r) { return /합/.test(r.type); }).length;
    var dayHit = rels.some(function (r) { return r.members.indexOf('day') >= 0 && /충|형|합/.test(r.type); }) ? 1 : 0;
    var spouseG = ch.gender === 'M' ? 2 : 3;
    var raw = {
      work: g[3] * 1.0 + g[1] * 0.4 + g[0] * 0.2,
      wealth: g[2] * 1.0 + g[1] * 0.3,
      rel: g[0] * 0.8 + g[spouseG] * 0.3 + Math.min(bonds, 2) * 0.2 + dayHit * 0.3,
      move: volN * 0.8 + yeokma * 0.3 + g[1] * 0.2 + rels.some(function (r) { return r.members.indexOf('month') >= 0 && /충|형/.test(r.type); }) * 0.15,
      learn: g[4] * 1.0 + g[1] * 0.2,
    };
    return raw;
  }

  // 단순 인접 관계(상위 운과의 관계): 지지 충·육합, 천간합. 원국과의 작용과 별개의 "기간 간 연결" 참고용이다.
  function pairRel(a, b) {
    var out = [];
    if ((a.b + 6) % 12 === b.b) out.push('지지 충');
    else if (LH(a.b) === b.b) out.push('지지 육합');
    else if (a.b === b.b) out.push('같은 지지');
    if ((a.s + 5) % 10 === b.s || (b.s + 5) % 10 === a.s) out.push('천간합');
    else if (a.s === b.s) out.push('같은 천간');
    return out;
  }
  var elRel = function (a, b) { var d = ((b - a) % 5 + 5) % 5; return d === 0 ? '같은 오행' : d === 1 ? '생해 주는 관계' : d === 4 ? '생을 받는 관계' : d === 2 ? '극하는 관계' : '극을 받는 관계'; };

  // ───────────── 본체 ─────────────
  function build(M, ch, x, level, ctx) {
    ctx = ctx || {};
    var ev = x.ev, d = ch.pillars.day.s, dEl = M.stemEl(d), se = M.stemEl(x.s), be = M.BR_EL[x.b];
    var sc = SCOPE[level] || SCOPE.ilun, rule = [], excl = [], used = [];
    var R = function (id, why) { rule.push({ id: id, why: why }); };
    var X = function (id, why) { excl.push({ id: id, why: why }); };
    var LR = M.luckRelations(ch, x), rels = LR.rels, sinsal = LR.sinsal;
    var g = pullOf(M, ch, x), G = ch.weights.groups, GN = M.TG_GROUP;
    var roles = (ch.yong && ch.yong.roles) || ch.yongAll.eokbu.roles;
    var stemTG = x.stemTG, branchTG = x.branchTG, pTG = branchTG || stemTG, sTG = stemTG;   // 2026-12-16 지지 기준: 운의 중심 십성 = 지지(정기), 천간은 함께 작용
    var hidden = M.HIDDEN[x.b].map(function (h) { return M.STEM[h[0]] + '(' + M.tenGod(d, h[0]) + ')'; });
    var gzK = M.gzNameK(x), gzN = gzK + '(' + M.gzName(x) + ')';
    var use = function (id) { used.push(id); return PH[id].text; };

    // A. 핵심 기운
    var core = {
      title: gzN + ' — ' + M.EL_K[be] + (se === be ? '' : '·' + M.EL_K[se]) + '의 기운',
      text: sc[1] + ' ' + josa(gzK, '은', '는') + ' 천간 ' + M.STEM_K[x.s] + '(' + M.STEM[x.s] + ', ' + M.EL_K[se] + ')과 지지 ' + M.BR_K[x.b] + '(' + M.BR[x.b] + ', ' + M.EL_K[be] + ')' + ((M.BR_K[x.b].charCodeAt(0) - 44032) % 28 ? '이' : '가') + ' 함께 들어오는 기간입니다. 지지 속에는 ' + hidden.join(' · ') + '이 들어 있습니다.',
    };
    R('CORE-GZ', gzN);

    // B. 원국과의 관계
    var relation = M.STEM_K[d] + '(' + M.STEM[d] + ', ' + M.EL_K[dEl] + ') 일간에게 지지 ' + josa(M.BR_K[x.b] + '(' + M.BR[x.b] + ')', '은', '는') + ' ' + pTG + '에 해당합니다(지지 정기 기준). 전통 명리학에서는 ' + josa(TGD[pTG].mean, '과', '와') + ' 연결해 해석합니다. 천간 ' + M.STEM_K[x.s] + '(' + M.STEM[x.s] + ')의 ' + sTG + '도 함께 작용합니다.';
    R('TG-' + stemTG, '일간 ' + M.STEM[d] + ' 기준 천간 십성'); R('TG-' + branchTG, '일간 기준 지지(정기) 십성');
    var roleS = roles[se], roleB = roles[be];
    relation += se === be ? ' 이 사주에서 ' + josa(M.EL_K[se], '은', '는') + ' ' + roleS + ' 역할입니다.' : ' 이 사주에서 ' + josa(M.EL_K[se], '은', '는') + ' ' + roleS + ', ' + josa(M.EL_K[be], '은', '는') + ' ' + roleB + ' 역할입니다.';
    R('ROLE-' + roleS, M.EL_K[se] + ' 오행 역할(' + (ch.yong && ch.yong.school || 'eokbu') + ')');

    // C. 환경 영역
    var raw = areaScores(M, ch, x, g, rels, sinsal);
    var areasAll = AREA_KEYS.map(function (k) { return { key: k, name: AREA[k].name, value: +raw[k].toFixed(2), level: lvlOf(raw[k]) }; });
    var ranked = areasAll.slice().sort(function (a, b) { return b.value - a.value; });
    var top = ranked.filter(function (a) { return a.level !== '약함'; }).slice(0, 3);
    if (!top.length && ranked[0].value >= 0.2) top = [ranked[0]];
    ranked.forEach(function (a) { if (top.indexOf(a) < 0) X('AREA-' + a.key, AREA[a.key].name + ' 근거 ' + a.value + ' — 상위 영역 아님(기준 0.30 미만이거나 3개 초과)'); });
    top.forEach(function (a) { R('AREA-' + a.key, AREA[a.key].name + ' 근거 ' + a.value + ' (' + a.level + ')'); });

    // 영역별 대표 십성: 그 영역을 이끄는 묶음에 속한 십성을 우선
    var drive = { work: 3, wealth: 2, rel: 0, move: 1, learn: 4 };
    var pickTG = function (area) {
      var want = drive[area];
      if (TGD[pTG].grp === want) return pTG; if (TGD[sTG].grp === want) return sTG;
      return pTG;
    };
    // D. 상황
    var scenes = top.map(function (a) {
      var tg = pickTG(a.key), id = 'tg.' + tg + '.scene.' + a.key, txt = use(id);
      var extra = '';
      if (a.key === 'move' && ev.volatilityScore >= 25 && ev.volatilitySignals.length) { extra = ' 원국과의 ' + ev.volatilitySignals[0].text.replace(/\s+/g, ' ') + ' 작용이 이 흐름을 뒷받침합니다.'; R('REL-MOVE', ev.volatilitySignals[0].text); }
      return { area: a.key, name: a.name, level: a.level, tenGod: tg, phraseId: id, text: txt + extra };
    });
    if (!scenes.length) scenes.push({ area: null, name: '뚜렷한 주제 없음', level: '약함', tenGod: stemTG, phraseId: null, text: '어느 한 영역이 두드러지게 부각되는 근거는 약합니다. 평소의 생활 리듬을 유지하며 지내도 무리가 없는 기간으로 읽습니다.' });

    // E/F. 유리·불리 조건: 실제로 성립한 것만
    var good = [], bad = [], mixed = [], facts = [];
    var elems = se === be ? [[se, M.STEM[x.s] + M.BR[x.b]]] : [[se, M.STEM[x.s]], [be, M.BR[x.b]]];
    elems.forEach(function (e) {
      var r = roles[e[0]], sf = softenedBy(ch, e[0]);
      // 조건부 역할(2026-11-16): 통합 판단이 다른 기준 때문에 세기를 누그러뜨린 오행은 긍정·부정 역할을 함께 적는다
      if (r === '용신' || r === '희신') { good.push({ id: 'ROLE-GOOD-' + e[0], text: josa(M.EL_K[e[0]], '은', '는') + ' 이 사주의 ' + r + ' 오행(' + e[1] + ')이라 균형을 돕는 쪽으로 작용합니다.' + (sf && !sf.up ? ' 다만 ' + tnames(sf.keys) + ' 기준으로는 지나치게 많아지면 부담이 되는 기운이라, 넘치지 않을 때까지만 도움으로 봅니다.' : '') }); }
      else if (r === '기신' || r === '구신') { bad.push({ id: 'ROLE-BAD-' + e[0], text: josa(M.EL_K[e[0]], '은', '는') + ' 이 사주의 ' + r + ' 오행(' + e[1] + ')이라 기존 불균형을 키울 수 있습니다.' + (sf && sf.up ? ' 다만 ' + tnames(sf.keys) + ' 기준으로는 필요한 기운이라, 나쁘게만 보지 않고 조건부로 봅니다.' : '') }); }
      else X('ROLE-' + e[0], M.EL_K[e[0]] + '은 한신이라 유불리 근거에 쓰지 않음');
      if (sf) R('ROLE-COND-' + e[0], M.EL_K[e[0]] + ' 조건부(' + sf.keys.join('·') + ')');
    });
    // 십성 비율(원국에 적다/많다): 비율만으로 길흉을 정하지 않고 ratioJudge 로 근거를 확인한다(2026-11-16)
    [pTG, sTG].filter(function (t, i, a) { return a.map(function (v) { return TGD[v].grp; }).indexOf(TGD[t].grp) === i; }).forEach(function (tg) {
      var gi = TGD[tg].grp, pct = G[gi], pctT = pct.toFixed(0) + '%';
      [['low', pct < 15, 'good'], ['high', pct >= 30, 'bad']].forEach(function (c) {
        var kind = c[0], on = c[1], dir = c[2], ID = 'NATAL-' + (kind === 'low' ? 'LOW-' : 'HIGH-') + GN[gi];
        if (!on) { X(ID, '원국 ' + GN[gi] + ' ' + pctT + ' — ' + (kind === 'low' ? '부족(15% 미만) 아님' : '과다(30% 이상) 아님')); return; }
        var j = ratioJudge(M, ch, x, ev, rels, gi, dir), el = M.EL_K[j.e], role = roles[j.e] || '한신';
        var lead = kind === 'low' ? '원국의 ' + josa(GN[gi], '이', '가') + ' ' + pctT + '로 적은 편' : '원국의 ' + josa(GN[gi], '이', '가') + ' 이미 ' + pctT + '로 많은 편';
        if (j.type === 'unified') {
          if (kind === 'low') good.push({ id: ID, text: lead + '이라 ' + tg + ' 기운이 비어 있던 자리를 채우는 쪽입니다. ' + use('tg.' + tg + '.good') });
          else bad.push({ id: ID, text: lead + '이라 ' + tg + ' 기운이 겹치면 과해질 수 있습니다. ' + use('tg.' + tg + '.bad') });
          R(ID, '통합 역할(' + role + ')과 같은 방향');
        } else if (j.type === 'theory') {
          // 필요도가 '참고'(1)인 기준만 근거가 될 때는 그렇게 밝힌다(가종격 가능성도 참고)
          var weakOnly = j.keys.every(function (k) { var t = ch.unified.theories[k]; return k === 'jong' || !t || t.urgency < 2; });
          var tn = tnames(j.keys) + (weakOnly ? '(참고 수준)' : ''), rest = role === '한신' ? '통합 판단에서는 한신이라 크게 기울지 않습니다.' : '통합 판단(' + (ch.unified.primaryName || '') + ' 우선)에서는 ' + role + '이라';
          mixed.push({ id: ID + '-THEORY', text: kind === 'low'
            ? lead + '입니다. ' + tn + ' 기준으로 보면 ' + tg + ' 기운(' + el + ')이 부족한 자리를 채워 도움이 되는 쪽입니다. ' + rest + (role === '한신' ? '' : ', 이 기운이 들어오면 도움과 부담이 함께 옵니다.')
            : lead + '입니다. ' + tn + ' 기준으로 보면 ' + tg + ' 기운(' + el + ')이 더해질 때 부담이 되는 쪽입니다. ' + rest + (role === '한신' ? '' : ', 쓰임과 부담이 함께 있습니다. 넘치지 않을 때까지만 도움으로 보세요.') });
          R(ID + '-THEORY', '통합 ' + role + ' · ' + j.keys.join('·') + ' 기준은 ' + (dir === 'good' ? '도움' : '부담'));
        } else if (j.type === 'cond') {
          var why = j.reasons.slice(0, 2).map(function (q) { return '‘' + q.text + '’'; }).join(', ');
          mixed.push({ id: ID + '-COND', text: kind === 'low'
            ? lead + '이고 통합 판단에서는 ' + role + '입니다. 다만 이 기간에는 ' + why + ' 작용이 함께 있어, 그 작용이 이어지는 동안에는 쓰임이 살아나 도움이 될 수 있습니다.'
            : lead + '이고 통합 판단에서는 ' + role + '입니다. 다만 이 기간에는 ' + why + ' 작용이 함께 있어, 그 작용이 이어지는 동안에는 과해져 부담이 될 수 있습니다.' });
          R(ID + '-COND', j.reasons.map(function (q) { return q.kind + ':' + q.name; }).join(', '));
        } else {
          facts.push({ id: ID + '-FACT', text: kind === 'low' ? lead + '이라 이 기간에 ' + tg + ' 기운이 상대적으로 새롭게 느껴질 수 있습니다. 이것만으로 좋고 나쁨을 정하지는 않습니다.' : lead + '이라 ' + tg + ' 기운이 익숙한 방식으로 더해집니다. 이것만으로 좋고 나쁨을 정하지는 않습니다.' });
          R(ID + '-FACT', '통합 ' + role + '이고 어떤 기준·구조도 ' + (dir === 'good' ? '도움' : '부담') + '으로 보지 않아 사실만 적음');
        }
      });
    });
    (G.MantraTenGodRoles && G.MantraTenGodRoles.agreePatterns ? G.MantraTenGodRoles.agreePatterns(G.Manse, ch) : (ch.patterns && ch.patterns.list || [])).forEach(function (pt) {   // 십성 작용 판정과 맞춤(2026-11-18)
      if (pt.level === '참고') return;
      var hit = (pt.name === '관살혼잡' && g[3] >= 0.4) || (pt.name === '상관견관' && g[1] >= 0.4) || (pt.name === '군겁쟁재' && g[0] >= 0.4) || (pt.name === '효신탈식(도식)' && g[4] >= 0.4);
      if (hit) bad.push({ id: 'PATTERN-' + pt.name, text: '원국에 ' + pt.name + ' 구조가 있는데 같은 계열의 기운이 들어와 그 부담이 커질 수 있습니다.' });
    });
    if (ev.condition === '순풍') good.push({ id: 'FIT-순풍', text: '통합 판단(용신·원국과의 합충·십성 구조)으로 본 적합도가 양호해 같은 기운이라도 비교적 부드럽게 작용합니다.' });
    if (ev.condition === '부담' || ev.condition === '주의') bad.push({ id: 'FIT-' + ev.condition, text: '통합 판단(용신·원국과의 합충·십성 구조)으로 본 적합도가 ' + ev.condition + ' 단계라, 같은 기운이라도 무리하게 밀어붙이면 부담이 커질 수 있습니다.' });
    good.forEach(function (q) { R(q.id, 'good'); }); bad.forEach(function (q) { R(q.id, 'bad'); });

    // 원국과의 작용(성립한 것만) + 우선순위/충돌
    var relNotes = rels.map(function (r) {
      var other = r.members.filter(function (m) { return m !== 'luck'; }), where = other.map(function (o) { return POSN[o] + '(' + POS_AREA[o] + ')'; }).join('·');
      R('REL-' + r.type, r.name + ' ↔ ' + where);
      return { id: 'REL-' + r.type, name: r.name, type: r.type, members: r.members, text: r.name + ': 들어온 글자가 ' + where + '와 만나는 ' + r.type + ((r.type.charCodeAt(r.type.length - 1) - 44032) % 28 ? '으로' : '로') + ', ' + (REL_TEXT[r.type] || '두 글자 사이의 작용입니다') + '.' };
    });
    var conflict = null;
    var byMember = {};
    rels.forEach(function (r) { r.members.forEach(function (m) { if (m !== 'luck') (byMember[m] = byMember[m] || []).push(r.type); }); });
    Object.keys(byMember).forEach(function (m) { var t = byMember[m]; if (t.some(function (v) { return /합/.test(v); }) && t.some(function (v) { return /충|형/.test(v); })) { conflict = POSN[m] + '의 글자가 합과 충·형을 함께 만나, 묶임과 부딪힘이 서로 영향을 주어 단정하기 어렵습니다(합충 우선순위는 학파마다 다릅니다).'; R('CONFLICT-합충', POSN[m]); } });

    // 기간 간 연결
    var chain = [], parents = level === 'seun' ? [['daeun', ctx.daeun || x.daeun]] : level === 'wolun' ? [['seun', ctx.seun], ['daeun', ctx.daeun]] : level === 'ilun' ? [['wolun', ctx.wolun], ['seun', ctx.seun]] : [];
    parents.forEach(function (pr) {
      var p = pr[1]; if (!p || p.s == null) return;
      var nm = SCOPE[pr[0]][1], pe = M.stemEl(p.s), pr2 = pairRel(x, p), line = nm + ' ' + M.gzName(p) + '(' + (p.branchTG || p.stemTG) + ')의 배경 위에서 ' + SCOPE[level][1] + ' ' + M.gzName(x) + ' 기운이 들어옵니다. 지지 오행은 ' + elRel(M.BR_EL[p.b], be) + '입니다';
      if (pr2.length) line += '. 두 간지 사이에는 ' + josa(pr2.join('·'), '이', '가') + ' 있습니다';
      var pc = p.ev && p.ev.condition;
      if (pc && pc !== ev.condition) line += '. ' + nm + ' 전체는 ' + pc + ' 단계이지만 이 ' + SCOPE[level][1] + ' 자체는 ' + ev.condition + ' 단계여서, 상위 운의 흐름이 그대로 이어진다고 보지 않습니다';
      else if (pc) line += '. ' + josa(nm, '과', '와') + ' 같은 ' + pc + ' 단계로 읽힙니다';
      chain.push({ parent: pr[0], text: line + '.' }); R('CTX-' + pr[0] + '-' + level, line.slice(0, 40));
    });
    var change = null, pv0 = function (q) { return q.branchTG || q.stemTG; };
    if (ctx.prev && ctx.prev.s != null) {
      var pvT = pv0(ctx.prev), pv = ctx.prev, a = TGD[pvT], b = TGD[pTG];
      change = '직전 ' + sc[1] + ' ' + M.gzName(pv) + '(' + pvT + ')에서 ' + M.gzName(x) + '(' + pTG + ')으로 바뀌며 ' + (a.grp === b.grp ? '같은 ' + GN[b.grp] + ' 계열이 이어집니다.' : GN[a.grp] + ' 중심에서 ' + GN[b.grp] + ' 중심으로 초점이 옮겨 갑니다.');
      R('CHANGE-PREV', change.slice(0, 30));
    }

    // 불확실성
    var unc = ['이 해석은 전통 명리학의 상징 체계에 따른 가능한 시나리오이며, 실제 사건의 발생을 뜻하지 않습니다.'];
    if (level === 'ilun') unc.push('하루 단위는 근거가 적어 사건보다 "그날 어떤 태도로 쓰면 좋은가"까지만 읽습니다.');
    if (!ch.input || !ch.hourKnown) unc.push('출생 시간이 불명확하면 시주와 관련된 작용은 반영되지 않거나 부정확할 수 있습니다.');
    if (conflict) unc.push(conflict);
    if (ch.hourKnown === false) R('UNC-HOUR', '시간 미상');

    // G. 대응 전략
    var strat = [use('tg.' + pTG + '.act')];
    if (sTG && sTG !== pTG && TGD[sTG].grp !== TGD[pTG].grp) strat.push(use('tg.' + sTG + '.act'));
    if (ev.condition === '주의' || ev.condition === '부담' || (ev.overlays ? ev.overlays.volatility.active : ev.volatilityScore >= 65)) strat.push('퇴사·투자·이주·결혼 같은 큰 결정은 운의 흐름만으로 정하지 말고 현실 조건을 먼저 확인하세요.');
    else if (level === 'ilun') strat.push('오늘의 해석은 참고용입니다. 중요한 일정은 평소 기준대로 준비하세요.');

    // 환경 요약(한 문장)
    var summary = top.length ? sc[0].replace(/ 동안$/, '') + (level === 'daeun' ? ' 10년 동안은 ' : '는 ') + top.map(function (a) { return AREA[a.key].name; }).join('·') + ' 쪽 주제가 상대적으로 부각됩니다(' + pTG + ' 중심, 적합도 ' + ev.condition + ').' : sc[1] + ' 뚜렷하게 부각되는 영역은 약합니다.';
    var headline = (level === 'daeun' ? '' : '') + TGD[pTG].core;

    return {
      version: VERSION, phraseVersion: PHRASE_VERSION, level: level,
      core: core, relation: relation, headline: headline, summary: summary,
      areas: areasAll, topAreas: top.map(function (a) { return a.key; }), scenes: scenes,
      good: good.map(function (q) { return q.text; }), bad: bad.map(function (q) { return q.text; }),
      mixed: mixed.map(function (q) { return q.text; }), facts: facts.map(function (q) { return q.text; }),   // 기준에 따라 달라지는 점(복합·조건부) / 유불리 없는 사실(2026-11-16)
      relations: relNotes, conflict: conflict, chain: chain, change: change,
      strategy: strat, uncertainty: unc,
      evidence: {
        natal: ['year', 'month', 'day', 'hour'].filter(function (k) { return ch.pillars[k]; }).map(function (k) { return POSN[k] + ' ' + M.gzName(ch.pillars[k]); }),
        luck: M.gzName(x), tenGods: [stemTG, branchTG], hiddenStems: hidden,
        elements: { stem: M.EL_K[se], branch: M.EL_K[be], roles: [roleS, roleB] },
        natalGroupPct: G.map(function (v, i) { return GN[i] + ' ' + v.toFixed(0) + '%'; }),
        rules: rule, phraseIds: used.filter(function (v, i, a) { return a.indexOf(v) === i; }), excluded: excl,
        phraseReview: (function () { var ids = used.filter(function (v, i, a) { return a.indexOf(v) === i; }); return { published: ids.filter(function (i) { return PH[i].review === 'published'; }).length, total: ids.length }; })(),
      },
    };
  }

  // ───────────── 기간 비교: 환경 변화 타임라인 ─────────────
  // prev/cur/next는 build() 결과(없으면 null). 새 판단을 만들지 않고 두 결과의 영역 등급·십성 차이만 말로 옮긴다.
  var RANK = { '약함': 0, '보통': 1, '강조': 2 };
  function compare(prev, cur, next, label) {
    var out = { strengthened: [], weakened: [], steady: [], lines: [] }, nm = function (k) { return AREA[k].name; };
    out.lines.push('새로 들어오는 기운은 ' + cur.evidence.luck + '이며 ' + cur.evidence.tenGods[0] + ' 중심(' + cur.core.title.split(' — ')[1] + ')입니다.');
    if (prev) {
      cur.areas.forEach(function (a, i) { var d = RANK[a.level] - RANK[prev.areas[i].level]; (d > 0 ? out.strengthened : d < 0 ? out.weakened : out.steady).push(a.key); });
      out.lines.push(out.strengthened.length ? '이전보다 강해지는 주제는 ' + out.strengthened.map(nm).join(', ') + '입니다.' : '이전보다 뚜렷하게 강해지는 주제는 없습니다.');
      out.lines.push(out.weakened.length ? '이전보다 약해지거나 달라지는 주제는 ' + out.weakened.map(nm).join(', ') + '입니다.' : '이전보다 뚜렷하게 약해지는 주제는 없습니다.');
      var pt = prev.evidence.tenGods[0], ct = cur.evidence.tenGods[0];
      out.lines.push(pt === ct ? '직전과 같은 ' + ct + ' 기운이 이어집니다.' : '중심 십성이 ' + pt + '에서 ' + ct + '으로 바뀝니다.'.replace('으로 바뀝니다', (ct.charCodeAt(ct.length - 1) - 44032) % 28 ? '으로 바뀝니다' : '로 바뀝니다'));
      if (out.strengthened.indexOf('move') >= 0) out.lines.push('생활·이동 환경이 움직일 수 있다는 신호가 이전보다 커집니다. 실제 이사나 이직을 뜻하지는 않으며, 현실 조건을 먼저 확인하세요.');
    }
    if (next) {
      var nt = next.topAreas.map(nm).join(', ') || '뚜렷한 주제 없음';
      out.lines.push('다음 ' + (label || '기간') + '에는 ' + next.evidence.luck + '(' + next.evidence.tenGods[0] + ') 기운으로 이어지며 ' + nt + ' 쪽이 부각됩니다.');
    }
    return out;
  }

  // 관리자가 승인·게시한 문구만 본문을 교체한다. 알 수 없는 ID나 문자열이 아닌 값은 무시한다(기본 문구 유지).
  function applyPublished(map) {
    var n = 0; if (!map || typeof map !== 'object') return 0;
    Object.keys(map).forEach(function (id) { if (PH[id] && typeof map[id] === 'string' && map[id].trim()) { PH[id].text = map[id].trim(); PH[id].review = 'published'; n++; } });
    if (n) REV++;
    return n;
  }
  var CACHE = new WeakMap(), STATS = { hit: 0, miss: 0 };
  var pk = function (p) { return p ? p.i + ':' + (p.startMs != null ? p.startMs : p.year != null ? p.year : p.date ? p.date.join('-') : '') : ''; };
  function buildCached(M, ch, x, level, ctx) {
    ctx = ctx || {};
    var m = CACHE.get(ch); if (!m) CACHE.set(ch, m = new Map());
    var key = [VERSION, PHRASE_VERSION, REV, level, pk(x), pk(ctx.daeun || (level === 'seun' ? x.daeun : null)), pk(ctx.seun), pk(ctx.wolun), pk(ctx.prev)].join('|');
    if (m.has(key)) { STATS.hit++; return m.get(key); }
    STATS.miss++; var r = build(M, ch, x, level, ctx); m.set(key, r); return r;
  }
  var api = { ratioJudge: ratioJudge, softenedBy: softenedBy, sixCopy: sixCopy, SIX_LEVELS: SIX_LEVELS, buildCached: buildCached, cacheStats: STATS, applyPublished: applyPublished, compare: compare, VERSION: VERSION, PHRASE_VERSION: PHRASE_VERSION, build: build, PHRASES: PHRASES, AREA: AREA, AREA_KEYS: AREA_KEYS };
  G.MantraLuckInterpret = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
