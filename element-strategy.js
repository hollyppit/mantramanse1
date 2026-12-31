/* 오행별 실전 전략 — 용신·희신·기신·구신을 직업·수익·시기 전략 문장으로 '번역'만 한다. 2026-11-20
   · 계산 재구현 없음: 오행 세력(ch.weights)·통합 용신 역할(ch.unified.roles)·학파별 판단(ch.yongAll·ch.unified.theories/conflicts)·
     운 흐름 점수(x.ev)·간지 관계(Manse.relationsAmong)를 읽기만 한다. 용신을 다시 판정하거나 점수·순위를 바꾸지 않는다.
   · 용신 = 핵심 전략, 희신 = 확장 전략, 기신·구신 = 주의 전략(금지 아님). 부족·과다 오행은 분포 참고 정보로만(용신과 따로).
   · 오행의 전통 상징을 현대 경제활동에 옮긴 분류이며, 특정 오행이 특정 직업을 뜻한다고 단정하지 않는다.
   · 사용: MantraElementStrategy.natal(M, ch) · .job(M, ch, job) · .luck(M, ch, x, kind, key) */
(function (G) {
  'use strict';
  var VERSION = 'element-strategy-20261231-yongwork';
  var EL_K = ['목', '화', '토', '금', '수'], EL_H = ['木', '火', '土', '金', '水'];
  var ELS = [
    { name: '성장·기획·육성형', keys: ['성장', '기획', '교육', '창의성', '확장', '개발', '육성'],
      modes: ['교육·강의', '콘텐츠 제작', '기획·컨설팅', '브랜딩', '신규 서비스 개발', '창작·지식 기반 사업'],
      core: '내가 아는 것과 겪은 것을 강의나 글, 서비스로 만들어 보세요. 당장 큰돈은 안 돼도 오래가는 수입이 돼요.',
      expand: '새 프로젝트를 맡거나 누군가를 가르쳐 보면, 잘하는 일을 더 오래 할 수 있어요.',
      caution: '계획만 세우다 돈 버는 일을 뒤로 미루기 쉬워요. 시작하는 날과 돈 받는 날을 먼저 정해 두는 편이 좋아요.',
      jobUse: '가르치고 기획하고 새로운 걸 만들어 내는 쪽', focus: '기획력과 성장 가능성', env: '배우며 성장할 수 있는 조직',
      prep: '새 분야에서 배울 것과 이어 갈 것을 나눠 적어 두세요', biz: '신규 상품·서비스 기획', noble: '배움을 주는 선배·교육자', verify: '그 기회가 꾸준히 키울 수 있는 일인지 먼저 따져 보세요' },
    { name: '노출·표현·확산형', keys: ['표현', '홍보', '대중성', '주목', '전달', '확산', '브랜드'],
      modes: ['SNS·온라인 마케팅', '퍼스널 브랜딩', '강의·발표', '미디어 콘텐츠', '광고·홍보', '대중 대상 서비스'],
      core: '좋은 걸 만들어 놓고 알리지 않으면 아무도 몰라요. 글이나 영상으로 내 일을 꾸준히 보여 주면 찾는 사람이 늘어요.',
      expand: '이미 잘하는 일을 발표나 글로 알려 보세요. 보는 사람이 늘면 일거리도 늘어요.',
      caution: '알리는 데 돈과 시간을 쏟다가 정작 남는 게 없기 쉬워요. 일을 키우기 전에 실제로 남는 돈부터 확인하는 편이 좋아요.',
      jobUse: '내 실력을 알리고 사람들 앞에 나서는 쪽', focus: '나를 알리는 힘', env: '대외 활동과 발표가 많은 직무',
      prep: '지금까지의 성과를 한눈에 보이는 자료로 정리해 두세요', biz: '브랜딩과 홍보 채널 확대', noble: '나를 알려 줄 매체·대외 파트너', verify: '노출이 실제 매출로 이어지는지 숫자로 확인해 보세요' },
    { name: '안정·운영·축적형', keys: ['안정', '관리', '운영', '축적', '시스템', '조직', '지속성'],
      modes: ['조직 운영', '프로젝트 관리', '사업 운영', '자산·재무 관리', '반복 매출 구조', '운영 시스템·프로세스'],
      core: '매달 다시 들어오는 돈부터 만들어 보세요. 한 번 크게 버는 것보다, 같은 일을 꾸준히 해서 버는 게 잘 맞아요.',
      expand: '일하는 순서를 정해 두고 돈 나가는 곳을 달마다 확인해 보세요. 번 돈이 흩어지지 않고 쌓여요.',
      caution: '안전한 것만 고르다 새 기회를 놓치기 쉬워요. 잃어도 괜찮은 만큼만 작게 시험해 보는 편이 좋아요.',
      jobUse: '일의 순서를 잡고 꾸준히 관리하는 쪽', focus: '꾸준히 꾸려 가는 능력', env: '체계가 잘 갖춰진 조직',
      prep: '지금 자리에서 쌓은 운영 성과를 기록으로 남겨 두세요', biz: '운영 체계와 반복 매출 구조', noble: '오래 함께할 운영 파트너', verify: '그 수익이 반복될 수 있는 구조인지 먼저 따져 보세요' },
    { name: '전문성·분석·정밀형', keys: ['전문성', '분석', '기술', '정확성', '판단', '품질', '체계화'],
      modes: ['전문 기술 서비스', '데이터 분석', '재무·회계', '기술 개발', '품질 관리', '전문 자문·컨설팅'],
      core: '남보다 정확하게, 제대로 하는 걸로 승부하는 게 잘 맞아요. 자격증이나 해 온 일을 모아 두고, 그걸 보여 주며 제값을 받아 보세요.',
      expand: '결과물을 한 번 더 다듬어 두면 믿고 맡기는 사람이 늘어요.',
      caution: '완벽하게 하려다 시작이 늦어지기 쉬워요. 끝내는 날과 내놓는 날을 먼저 정해 두는 편이 좋아요.',
      jobUse: '기술을 갈고닦아 정확하게 해내는 쪽', focus: '전문성과 꼼꼼함', env: '전문성을 객관적으로 평가하는 직무',
      prep: '자격·경력·결과물처럼 증명할 수 있는 근거를 정리해 두세요', biz: '전문 서비스의 품질 차별화', noble: '기준을 잡아 주는 전문가', verify: '조건과 위험을 숫자로 따져 본 뒤에 움직여 보세요' },
    { name: '연결·유통·정보형', keys: ['연결', '정보', '유통', '네트워크', '이동', '소통', '플랫폼'],
      modes: ['온라인 플랫폼', 'IT·디지털 서비스', '유통·중개', '네트워크 기반 사업', '해외 시장', '정보·데이터 서비스'],
      core: '사람과 사람을 이어 주거나 필요한 정보를 전해 주는 일에서 돈이 붙어요. 온라인으로 팔거나 다른 사람과 손잡는 방법부터 찾아보세요.',
      expand: '다른 사람과 손잡거나 온라인에도 내놓아 보세요. 내 일을 찾는 사람이 더 많아져요.',
      caution: '아는 사람 말만 듣고 일을 벌이기 쉬워요. 함께하기 전에 누가 무엇을 맡고 어떻게 나눌지 분명히 하는 편이 좋아요.',
      jobUse: '사람과 정보를 이어 주는 쪽', focus: '정보력과 인맥', env: '협업·네트워크가 넓은 직무',
      prep: '함께 일했던 사람과 연결 고리를 정리해 두세요', biz: '온라인 판매·제휴 채널', noble: '사람을 이어 주는 연결자', verify: '연결해 준 사람과 조건을 확인한 뒤에 움직여 보세요' },
  ];
  var GROUP_N = ['비겁', '식상', '재성', '관성', '인성'];
  var HOW = ['가르치고 새로 만드는 일에', '나를 알리고 보여 주는 일에', '꾸준히 관리하고 쌓는 일에', '꼼꼼하게 다듬는 일에', '사람과 정보를 이어 주는 일에'];
  var GROUP_SKILL = ['자립심', '표현력', '돈 감각', '책임감', '생각하는 힘'];
  var mod5 = function (x) { return ((x % 5) + 5) % 5; };
  var elN = function (e) { return EL_K[e] + '(' + EL_H[e] + ')'; };
  // 받침: 끝의 한자 괄호(예: 목(木))는 떼고 앞 한글로 본다. 그 밖의 괄호(예: 화(편재))는 괄호 안 마지막 글자로 본다
  var jong = function (w) { var s = String(w).replace(/\s+$/, ''); if (/\([一-鿿]+\)$/.test(s)) s = s.replace(/\([一-鿿]+\)$/, ''); var c = s.replace(/\)+$/, '').slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
  var J = function (w, a, b) { return w + (jong(w) ? a : b); };

  function rolesOf(ch) { var r = (ch.unified && ch.unified.roles) || {}, o = {}; [0, 1, 2, 3, 4].forEach(function (e) { o[e] = r[e] || ''; }); return o; }
  function byRole(roles, name) { return [0, 1, 2, 3, 4].filter(function (e) { return roles[e] === name; }); }

  // 원국: 장기 수익 전략
  function natal(M, ch) {
    if (!M || !ch || !ch.unified) return null;
    var roles = rolesOf(ch), dEl = M.stemEl(ch.pillars.day.s), pct = ch.weights.pct;
    var yong = byRole(roles, '용신')[0], hee = byRole(roles, '희신'), gi = byRole(roles, '기신'), gu = byRole(roles, '구신');
    var grp = function (e) { return mod5(e - dEl); };
    var core = yong == null ? null : { el: yong, elName: elN(yong), type: ELS[yong].name, group: GROUP_N[grp(yong)],
      text: ELS[yong].core, combo: J(elN(yong), '은', '는') + ' 나에게 ' + J(GROUP_SKILL[grp(yong)], '을', '를') + ' 주는 기운이에요. ' + HOW[yong] + ' 쓸 때 가장 빛나요.', // 2026-12-06 본문 줄에 십성 이름 대신 뜻(group 필드는 그대로)
      modes: ELS[yong].modes.slice(0, 4) };
    var expand = hee.map(function (e) { return { el: e, elName: elN(e), type: ELS[e].name, group: GROUP_N[grp(e)], text: ELS[e].expand, modes: ELS[e].modes.slice(0, 3) }; });
    var caution = gi.map(function (e) { return { el: e, elName: elN(e), role: '기신', text: ELS[e].caution }; }).concat(gu.map(function (e) { return { el: e, elName: elN(e), role: '구신', text: ELS[e].caution }; }));
    // 부족·과다(분포 참고) — 용희기구 판단과 따로
    var lack = [0, 1, 2, 3, 4].filter(function (e) { return pct[e] < 10; }), over = [0, 1, 2, 3, 4].filter(function (e) { return pct[e] >= 30; });
    var ref = { lack: lack.map(function (e) { return { el: e, elName: elN(e), pct: Math.round(pct[e] * 10) / 10, role: roles[e] }; }), over: over.map(function (e) { return { el: e, elName: elN(e), pct: Math.round(pct[e] * 10) / 10, role: roles[e] }; }) };
    ref.note = '부족·과다는 원국 오행 분포(계절·월령 반영 최종 세력)를 보여 주는 참고 정보예요. 부족하다고 무조건 채울 필요는 없고, 많다고 무조건 나쁜 것도 아니에요. 전략의 기준은 위의 용신·희신 판단이에요.' +
      (ref.lack.some(function (x) { return x.role !== '용신' && x.role !== '희신'; }) ? ' 이 사주에서는 적은 오행 중 일부가 용신·희신이 아니에요.' : '') + (ref.over.some(function (x) { return x.role !== '기신' && x.role !== '구신'; }) ? ' 많은 오행이 곧 기신인 것도 아니에요.' : '');
    // 판단 근거(엔진 결과 그대로)
    var Y = ch.yongAll || {}, u = ch.unified, basis = [];
    if (Y.eokbu && Y.eokbu.applicable && Y.eokbu.yong != null) basis.push('억부(강약 균형) 기준 용신: ' + elN(Y.eokbu.yong));
    if (Y.johu && Y.johu.applicable && Y.johu.yong != null) basis.push('조후(한난조습) 기준 용신: ' + elN(Y.johu.yong));
    var agree = Y.eokbu && Y.johu && Y.eokbu.applicable && Y.johu.applicable && Y.eokbu.yong === Y.johu.yong;
    basis.push('최종 판단: ' + (u.primaryName || '') + ' 기준' + (u.secondaryName ? '(+' + u.secondaryName + ')' : '') + (agree ? ' — 억부와 조후가 같은 오행을 가리켜 이 방향의 비중이 커요' : ''));
    (u.conflicts || []).slice(0, 2).forEach(function (c) { if (c && c.text) basis.push(c.text); });
    return { version: VERSION, core: core, expand: expand, caution: caution, ref: ref, basis: basis, agree: !!agree,
      note: '오행별 전략은 오행의 전통 상징을 현대 경제활동에 옮긴 분류예요. 특정 직업을 정하는 기준이 아니라, 강점을 어떤 방식으로 수익화할지 고르는 참고예요.' };
  }

  // ── 용신·희신 → 십성 → 활동 구조 → 살아나는 때 → 수익 구조(2026-12-31) ──
  //  구조는 wealth-career.js 판정(성립·부분)을 읽기만 한다. 그 모듈이 없으면 structKnown=false 로 '없다'고 말하지 않는다. 쉬운 말만(용어는 tg·names 에).
  var BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var TGN = ['비겁', '식상', '재성', '관성', '인성'];
  var STRUCT = {
    sikshin_jae: { g: [1, 2], act: '꾸준히 만들거나 해 준 것이 그대로 돈이 되는 짜임', money: '작업비·상품 판매처럼 만든 만큼 들어오고, 단골이 쌓일수록 안정돼요' },
    sanggwan_jae: { g: [1, 2], act: '아이디어와 말솜씨가 거래로 이어지는 짜임', money: '기획료·성과급·콘텐츠 수익처럼 새 시도가 맞을 때 크게 들어와요' },
    jae_gwan: { g: [2, 3], act: '돈과 성과를 다뤄 자리와 책임이 커지는 짜임', money: '성과를 인정받아 직책 보수·관리 수당이 오르는 길이에요' },
    gwanin: { g: [3, 4], act: '조직의 자리를 자격과 배움이 받쳐 주는 짜임', money: '월급·직급·자격 수당처럼 오래 다닐수록 오르는 수입이에요' },
    salin: { g: [3, 4], act: '어려운 책임을 지식으로 풀어내는 짜임', money: '전문직 보수·자문료처럼 어려운 일일수록 값이 붙어요' },
    sikshin_sal: { g: [1, 3], act: '기술과 해법으로 골치 아픈 문제를 잡는 짜임', money: '해결 건당 보수·기술 용역처럼 문제가 있는 곳에서 벌어요' },
    sanggwan_pain: { g: [1, 4], act: '튀는 표현을 배움으로 다듬어 내보내는 짜임', money: '강의·저작·기획처럼 이름이 알려질수록 단가가 올라요' },
  };
  var PART = [1, 2, 3, 4, 0];   // 짜임이 없을 때 짝이 되는 다음 갈래(비겁→식상→재성→관성→인성→비겁)
  var G_SKILL = ['사람과 힘을 모으고 내 몫을 지키는 힘', '만들고 표현하는 힘', '돈과 일을 굴리는 힘', '책임지고 맡아 내는 힘', '배우고 정리하는 힘'];
  var G_MONEY = ['함께 따낸 일의 몫', '만든 결과물·작업비', '거래·판매에서 남는 이익', '직책·계약에 붙는 보수', '자격·지식에 붙는 강의·자문료'];
  var G_LEAK = ['나눌 몫을 미리 정하지 않으면 사람에게 새요', '만드는 데만 몰두하면 값을 못 받아요', '벌이는 판이 커지면 남는 돈이 줄어요', '책임만 지고 보수를 못 올리기 쉬워요', '배우는 데 돈이 나가고 내놓는 일이 늦어져요'];
  // 용신 오행이 '하는 일'과 예시 직업(2026-12-31, 만세력 특기·적성 첫 카드). 직업 이름은 예시이고 판정에는 쓰지 않는다.
  var YONG_WORK = [
    { line: '키우고, 새로 시작하게 하는 일', why: '나무는 싹이 터서 위로 자라요. 그래서 새로 시작하고, 키우고, 뼈대를 세우는 일이 나무의 일이에요.', kinds: [['사람을 가르쳐 키우기', '교사 · 강사 · 코치 · 사내교육 담당', '나무를 기르듯 사람의 실력을 자라게 해요'], ['새 일을 기획해 시작하기', '상품 기획 · 창업 · 서비스 기획', '싹을 틔우듯 없던 것을 처음 꺼내요'], ['글과 배움을 만들기', '작가 · 출판 편집 · 교재 개발', '생각이 가지를 뻗어 배울 거리가 돼요'], ['설계하고 뼈대 세우기', '건축 설계 · 인테리어 · 가구 · 목공', '줄기가 서듯 틀과 구조를 먼저 잡아요'], ['자라는 것을 돌보기', '조경 · 원예 · 산림 · 보육', '살아 자라는 것에 손이 가요']] },
    { line: '알리고, 밝게 드러내는 일', why: '불은 빛과 열이에요. 빛은 안 보이던 것을 보이게 하고 널리 퍼져서, 드러내고 알리는 일이 불의 일이에요.', kinds: [['사람 앞에서 전하기', '아나운서 · 진행자 · 발표 강사 · 홍보 담당', '밝은 불처럼 내가 앞에 서서 알려요'], ['화면으로 보여 주기', '영상 제작 · 방송 · 크리에이터 · 사진', '빛이 비춰야 보이듯 장면으로 눈에 띄게 해요'], ['눈길을 끌어 팔리게 하기', '광고 기획 · SNS 마케팅 · 브랜드 담당', '불빛에 사람이 모이듯 관심을 끌어요'], ['꾸미고 연출하기', '미용 · 패션 · 공연 · 전시 기획', '빛깔을 입혀 더 돋보이게 해요'], ['빛과 열을 다루기', '전기 · 조명 · 에너지 · 조리', '불 그 자체인 빛·열·전기를 써요']] },
    { line: '모으고, 이어 주고, 지키는 일', why: '흙은 가운데에서 모든 것을 받아 주고 품어요. 그래서 사이를 이어 주고, 맡아 지키는 일이 흙의 일이에요.', kinds: [['중간에서 조율하고 연결하기', '부동산 중개 · 컨설팅 · 노무 · 인사 조정', '가운데 땅처럼 양쪽 사이에 서요'], ['살림을 맡아 굴리기', '총무 · 점포 운영 · 프로젝트 관리', '밭을 가꾸듯 살림이 돌아가게 챙겨요'], ['땅 · 건물 · 공간 다루기', '건설 · 토목 · 시설 관리 · 농업', '흙은 곧 땅이라 터와 건물을 다뤄요'], ['맡아 두고 불리기', '창고 · 자산 관리 · 보험', '땅에 묻어 두듯 안전하게 간직하고 키워요'], ['곁에서 받쳐 주기', '상담 · 사회복지 · 고객 관리', '기대는 사람을 받쳐 줘요']] },
    { line: '재고, 가르고, 정확하게 하는 일', why: '쇠는 단단하고 날이 서 있어요. 자르고 재고 가려내는 힘이라, 정확함과 판단이 필요한 일이 쇠의 일이에요.', kinds: [['숫자와 돈 맞추기', '회계 · 세무 · 금융 · 심사', '1원까지 가려내는 정확함을 써요'], ['기계와 금속 다루기', '기계 · 정비 · 제조 · 반도체', '쇠 그 자체를 깎고 조립해요'], ['규칙으로 판단하기', '법무 · 감사 · 품질 검사 · 군 · 경찰', '칼로 자르듯 옳고 그름을 갈라요'], ['손끝의 정밀 기술', '의료 · 치과기공 · 세공 · 측정', '날이 서듯 손끝이 정밀해야 해요'], ['군더더기 덜어 내기', '업무 개선 · 데이터 정리 · 교정 편집', '쳐낼 것을 쳐내 깔끔하게 만들어요']] },
    { line: '흐르게 하고, 옮기고, 전하는 일', why: '물은 낮은 곳으로 흐르며 어디든 닿아요. 그래서 옮기고, 전하고, 깊이 스며드는 일이 물의 일이에요.', kinds: [['자원과 물건 옮기기', '물류 · 무역 · 운송 · 유통', '물길이 나르듯 있는 곳에서 필요한 곳으로 보내요'], ['정보를 전달하기', '통신 · 언론 · 번역 · 통역', '흐름이 이어지듯 말과 소식을 건네요'], ['파고들어 알아내기', '연구 · 데이터 분석 · IT 개발', '깊은 물처럼 속까지 파고들어요'], ['나라와 지역 잇기', '해외 영업 · 여행 · 항공 · 해운', '강과 바다처럼 경계를 넘나들어요'], ['물과 액체 다루기', '수산 · 음료 · 위생 · 세정', '물 그 자체를 다뤄요']] }
  ];

  function chain(M, ch, opt) {
    opt = opt || {};
    var n = natal(M, ch); if (!n || !n.core) return null;
    var dEl = M.stemEl(ch.pillars.day.s), now = opt.now || Date.now(), year = new Date(now).getFullYear(), sts = null;
    try { var W = G.MantraWealthCareer; sts = W ? W.build(M, ch, {}).structures : null; } catch (e) { sts = null; }
    var seun = []; try { seun = M.seunRange(ch, year, year + 9) || []; } catch (e) { seun = []; }
    var has = function (x, el) { return M.stemEl(x.s) === el || BR_EL[x.b] === el; };
    var list = [n.core].concat(n.expand.slice(0, 1)).map(function (c, i) {
      var g = mod5(c.el - dEl);
      var mine = (sts || []).filter(function (s) { return STRUCT[s.id] && STRUCT[s.id].g.indexOf(g) >= 0 && (s.state === 'full' || s.state === 'part'); })
        .sort(function (a, b) { return (a.state === 'full' ? 0 : 1) - (b.state === 'full' ? 0 : 1); }).slice(0, 2);
      var dy = (ch.daeun && ch.daeun.list || []).filter(function (x, k, l) { var end = l[k + 1] ? l[k + 1].startMs : Infinity; return end > now && x.startAge < 75 && has(x, c.el); })
        .slice(0, 2).map(function (x) { return { startAge: x.startAge, endAge: x.startAge + 9, current: x.startMs <= now }; });
      var yrs = seun.map(function (x, k) { return { x: x, y: x.year || year + k }; }).filter(function (o) { return has(o.x, c.el) && !(o.x.ev && o.x.ev.condition === '부담'); }).slice(0, 3).map(function (o) { return o.y; });
      var pg = PART[g], pel = (dEl + pg) % 5, top = mine[0] ? STRUCT[mine[0].id] : null;
      var act = top ? top.act + (mine[0].state === 'part' ? '이 절반쯤 갖춰져 있어요' : '이 타고나 있어요')
        : sts ? G_SKILL[g] + '은 있는데 다른 힘과 이어지는 짜임은 아직 약해요. ' + G_SKILL[pg] + '을 일부러 붙이면 일이 굴러가요' : '';
      var money = top ? top.money : J(G_MONEY[g], '이', '가') + ' 기본 수입길이에요';
      return { role: i ? '희신' : '용신', el: c.el, elName: c.elName, group: g, tg: TGN[g], skill: G_SKILL[g], names: mine.map(function (s) { return s.name + (s.state === 'part' ? '(부분)' : ''); }),
        partner: TGN[pg], partnerEl: elN(pel), field: ELS[c.el].name.replace(/형$/, ''), fields: ELS[c.el].modes.slice(0, 3), act: act, money: money, leak: G_LEAK[g], daeun: dy, years: yrs };
    });
    var when = function (p) {
      var a = p.daeun.map(function (d) { return d.current ? '지금 10년(' + d.startAge + '~' + d.endAge + '세)' : d.startAge + '~' + d.endAge + '세'; });
      return (a.length ? a.join(', ') : '10년 흐름에서는 뚜렷하게 들어오는 때가 적어 해마다 오는 기회를 잡아야 해요') + (p.years.length ? ' · 가까운 해로는 ' + p.years.join('·') + '년' : '');
    };
    list.forEach(function (p) { p.when = when(p); });
    return { structKnown: !!sts, list: list };
  }

  // 직업 한 항목(wealth-career.js s3.jobs 의 j): 순위·추천 근거는 그대로, 용신·희신 활용과 주의만 덧붙인다
  function job(M, ch, j) {
    if (!M || !ch || !ch.unified || !j) return null;
    var roles = rolesOf(ch), yong = byRole(roles, '용신')[0], hee = byRole(roles, '희신'), bad = byRole(roles, '기신').concat(byRole(roles, '구신'));
    var elIdx = (j.els || []).map(function (k) { var i = EL_K.indexOf(k); if (i < 0) i = EL_H.indexOf(k); return i; }).filter(function (i) { return i >= 0; });
    var out = { yongUse: yong == null ? '' : '이 직업에서는 ' + ELS[yong].jobUse + '으로 성장과 수익화를 설계해 볼 수 있어요(용신 ' + elN(yong) + ').',
      heeUse: hee.length ? hee.map(function (e) { return ELS[e].expand.replace(/\.$/, '') + '(희신 ' + elN(e) + ').'; }).join(' ') : '',
      caution: '', basis: [] };
    var badIn = elIdx.filter(function (e) { return bad.indexOf(e) >= 0; });
    if (badIn.length) out.caution = '이 일에 쓰이는 ' + badIn.map(elN).join('·') + ' 기운은 나에게 ' + badIn.map(function (e) { return roles[e]; }).join('·') + ' 쪽이라, ' + ELS[badIn[0]].caution;
    out.basis.push('직업 순위는 십성 구조·수익 유형·업무 환경·활동 분야로 정한 기존 계산 그대로예요(용신이 들어 있다고 순위를 올리지 않아요).');
    if (elIdx.length) out.basis.push('쓰이는 기운: ' + elIdx.map(function (e) { return elN(e) + (roles[e] ? '=' + roles[e] : ''); }).join(' · '));
    return out;
  }

  // 운세 흐름: 이 운에서 들어오는 오행을 시기 전략으로. key = job|move|career|business|noble|social|windfall
  var LUCK_KEYS = ['job', 'move', 'career', 'business', 'noble', 'social', 'windfall'];
  var GOOD = { 용신: 1, 희신: 1 }, BAD = { 기신: 1, 구신: 1 };
  function luck(M, ch, x, kind, key) {
    if (!M || !ch || !ch.unified || !x || x.s == null || LUCK_KEYS.indexOf(key) < 0) return null;
    var roles = rolesOf(ch), se = M.stemEl(x.s), be = M.stemEl(M.mainHidden(x.b)), fit = x.ev && typeof x.ev.fitScore === 'number' ? x.ev.fitScore : 0;
    var P = ch.pillars, POSK = { year: '연지', month: '월지', day: '일지', hour: '시지' };
    var rels = []; try { rels = M.relationsAmong(['year', 'month', 'day', 'hour'].filter(function (k) { return P[k]; }).map(function (k) { return { id: k, s: P[k].s, b: P[k].b }; }).concat([{ id: 'luck', s: x.s, b: x.b }])).filter(function (r) { return r.members.indexOf('luck') >= 0; }); } catch (e) { }
    var clash = rels.filter(function (r) { return r.kind === 'branch' && /^(충|형|파|해)$/.test(r.type); }), clashTxt = clash.map(function (r) { return r.name + '(' + r.members.filter(function (m) { return m !== 'luck'; }).map(function (m) { return POSK[m]; }).join('·') + ')'; });
    var inflow = [{ part: '천간', el: se }, { part: '지지', el: be }].filter(function (v, i, a) { return i === 0 || v.el !== a[0].el; });
    // 판정: 엔진 흐름 점수(계절 왕쇠·통근·생극·합충·희기 반영)와 원국 충돌을 함께 본다 — 역할만으로 길흉을 정하지 않는다
    inflow.forEach(function (f) { var r = roles[f.el]; f.role = r || '한신'; f.state = GOOD[r] ? (fit < -10 || clash.length ? 'mixed' : 'use') : BAD[r] ? 'careful' : 'neutral'; });
    var use = inflow.filter(function (f) { return f.state === 'use'; })[0], mixed = inflow.filter(function (f) { return f.state === 'mixed'; })[0], careful = inflow.filter(function (f) { return f.state === 'careful'; })[0];
    var main = use || mixed || inflow.filter(function (f) { return f.state === 'neutral'; })[0] || careful;
    var E = ELS[main.el], actions = [], cautions = [];
    var A = {
      job: function (e) { return '이력서·포트폴리오에서 ' + J(ELS[e].focus, '을', '를') + ' 앞세우고, ' + J(ELS[e].env, '을', '를') + ' 중심으로 지원처를 살펴보세요.'; },
      move: function (e) { return '지금 경력 가운데 ' + J(ELS[e].focus, '을', '를') + ' 더 높은 가치로 쓸 수 있는 직무인지 따져 보세요. 옮기기 전에 ' + ELS[e].prep + '.'; },
      career: function (e) { return '긴 흐름에서는 ' + ELS[e].modes.slice(0, 2).join('·') + ' 같은 분야를 넓혀 두는 게 남아요. 하나를 작게 시작해 보세요.'; },
      business: function (e) { return J(ELS[e].biz, '을', '를') + ' 먼저 검토해 보고, 확장 전에 현금 흐름을 따로 점검해 두세요.'; },
      noble: function (e) { return ELS[e].noble + ' 같은 관계를 눈여겨보세요. 도움을 받을 때는 내가 줄 수 있는 것도 함께 정리해 두면 관계가 오래가요.'; },
      social: function (e) { return '말과 글로 오가는 내용은 기록으로 남기고, 협의한 조건은 서로 확인해 두세요.' + (e === 1 ? ' 특히 온라인 발언과 대외 노출에서 표현이 앞서가지 않게 해요.' : ''); },
      windfall: function (e) { return '예상 밖의 수익 기회가 보이면 ' + ELS[e].verify + '. 이 흐름은 당첨이나 투기 수익을 기대하는 신호로 보지 않아요.'; }
    };
    if (use) actions.push(A[key](use.el));
    else if (mixed) { actions.push(A[key](mixed.el)); cautions.push(J(elN(mixed.el), '은', '는') + ' 나에게 ' + mixed.role + '이지만, 이 시기에는 ' + (clash.length ? clashTxt.join('·') + ' 같은 부딪힘' : '전체 흐름 점수가 낮은 조건') + '이 함께 있어 서두르지 말고 단계를 나눠 진행하는 편이 좋아요.'); }
    else { var ny = byRole(roles, '용신')[0]; actions.push('이 시기에 들어오는 기운은 나에게 직접 도움이 되는 쪽(용신·희신)은 아니에요. 장기 강점을 지키는 방향으로: ' + A[key](ny != null ? ny : main.el)); }
    if (careful) cautions.push('이 시기 들어오는 ' + J(elN(careful.el), '은', '는') + ' 나에게 ' + careful.role + ' 쪽이라, ' + ELS[careful.el].caution);
    if (key === 'social' && clash.length) cautions.push('원국과 ' + clashTxt.join('·') + '이(가) 생기는 시기라, 계약·업무 협의는 조건을 문서로 확인하고 감정이 앞선 대화는 하루 미뤄 보세요.');
    if (key === 'windfall') cautions.push('투자·지출은 미리 정한 한도 안에서만 움직이세요.');
    var natalCore = natal(M, ch), basis = [];
    basis.push('이 운의 천간 ' + M.STEM[x.s] + '=' + elN(se) + '(' + (roles[se] || '한신') + ') · 지지 ' + M.BR[x.b] + '(본기 ' + elN(be) + '=' + (roles[be] || '한신') + ')');
    basis.push('흐름 점수 ' + Math.round(fit) + ' — 계절 왕쇠·통근·생극·합충·희기를 반영한 엔진 값' + (clash.length ? ' · 원국과 ' + clashTxt.join('·') : ''));
    var longTerm = natalCore && natalCore.core ? '장기 전략(오행·강약 탭)은 용신 ' + natalCore.core.elName + ' 중심이고, 이 시기 전략은 지금 들어오는 기운의 작용을 기준으로 해요. 둘이 다를 수 있어요.' : '';
    return { version: VERSION, key: key, kind: kind, inflow: inflow, actions: actions.filter(Boolean), cautions: cautions, basis: basis, longTerm: longTerm };
  }

  // 상세풀이(서사) 본문용 쉬운 문장: 전문 용어(용신·희신·기신·오행·십성 등) 없이, 재물·커리어 렌즈에서만 한 문장
  function plainNote(M, ch, lens) {
    if (lens !== 'wealth' && lens !== 'career') return null;
    var n = natal(M, ch); if (!n || !n.core) return null;
    var e = n.core.el, hx = n.expand[0];
    var t = lens === 'wealth'
      ? '오래 남는 돈벌이는 따로 있어요. ' + ELS[e].core + (hx ? ' 여기에 ' + ELS[hx.el].modes.slice(0, 2).join('·') + '까지 곁들이면 돈 들어올 데가 늘어요.' : '')
      : '오래 할 일을 고른다면 ' + ELS[e].jobUse + '이 잘 맞아요.';   // 주의 문장은 상세풀이 블록(reading-feature esBlock)이 맡는다 — 장 사이 같은 문장 반복 방지
    return { key: lens + '|' + e, text: t };
  }
  var api = { version: VERSION, ELS: ELS, EL_K: EL_K, LUCK_KEYS: LUCK_KEYS, natal: natal, YONG_WORK: YONG_WORK, chain: chain, job: job, luck: luck, plainNote: plainNote };
  G.MantraElementStrategy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
