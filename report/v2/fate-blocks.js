/* 2026-11-09 풀이 장 구성 다양화 — 이미 순위·순서 블록만 있던 장에 모양이 다른 블록을 하나씩 더한다.
   ① 최고 vs 최악 두 갈래(시나리오 장) ② 맞는 사람 · 거리 둘 사람 카드(사람 장) ③ 개운 처방전 오늘·이번 주·이번 달(개운 장) ④ 사주가 보내는 편지(최종 사용설명서).
   값은 모두 사주(용신·기신 오행, 가장 큰·작은 십성, 신강약, 지금 대운)에서 규칙으로 고른다. 계산은 바꾸지 않는다.
   연결: reading-feature.js SPEC 의 custom:'fx:*' 조각 → R.FateBlocks.render(part, H, id). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var EL = ['목', '화', '토', '금', '수'], EL_HJ = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var STEM_EL = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
  var STEMS_OF = { 목: '갑·을', 화: '병·정', 토: '무·기', 금: '경·신', 수: '임·계' };
  var GRP_MEAN = { 비겁: '내 힘·고집', 식상: '표현·솜씨', 재성: '돈·현실 감각', 관성: '규칙·책임감', 인성: '배움·보살핌' };
  function jo(w, a, b) { w = String(w || ''); var ch = w.replace(/[^가-힣]+$/, '').slice(-1); if (!ch) return w + a; return w + (((ch.charCodeAt(0) - 0xAC00) % 28) ? a : b); }
  var who = function (H) { return H.name ? H.name + '님' : '당신'; };

  /* ── 사주에서 읽는 공통 값 ── */
  function base(H) {
    var sd = H.sd || {}, u = sd.usefulElements || {}, roles = u.roles || {}, groupEl = sd.groupEl || {}, elGroup = {};
    Object.keys(groupEl).forEach(function (g) { elGroup[groupEl[g]] = g; });
    var pick = function (names) { for (var i = 0; i < names.length; i++) for (var j = 0; j < EL.length; j++) if (roles[EL[j]] === names[i]) return EL[j]; return null; };
    var yong = u.yong || pick(['용신']) || (sd.dayMaster && sd.dayMaster.el) || '토', hee = u.hee || pick(['희신']), gi = pick(['기신', '구신']);
    if (!gi || gi === yong) gi = EL.filter(function (e) { return e !== yong && e !== hee; }).sort(function (a, b) { return ((sd.fiveElements || {})[b] || 0) - ((sd.fiveElements || {})[a] || 0); })[0];
    var cur = sd.currentDaewoon || null, curEl = cur && ({ 자: '수', 축: '토', 인: '목', 묘: '목', 진: '토', 사: '화', 오: '화', 미: '토', 신: '금', 유: '금', 술: '토', 해: '수' })[String(cur.ganzhi || '').charAt(1)];   // 2026-12-16 대운 오행은 지지 기준
    return { sd: sd, yong: yong, hee: hee, gi: gi, yongG: elGroup[yong] || '', giG: elGroup[gi] || '', top: sd.dominantGroup || '', low: sd.weakestGroup || '', band: sd.strength && sd.strength.band || '', cur: cur, curEl: curEl };
  }
  function grpTxt(g) { return g ? g + '(' + (GRP_MEAN[g] || '') + ')' : ''; }

  /* ── 오행별 생활 재료 ── */
  var ACT = { 목: '배우고 새로 시작하는 일', 화: '드러내고 알리는 일', 토: '쌓고 지키는 일', 금: '정리하고 결단하는 일', 수: '흐름을 읽고 옮겨 가는 일' };
  var SIGN = { 목: '새로 배울 거리와 사람이 생길 때', 화: '나를 알릴 자리가 열릴 때', 토: '오래 쌓아 온 것이 인정받을 때', 금: '군더더기를 정리하고 기준을 세웠을 때', 수: '자리를 옮기거나 새 정보가 들어올 때' };
  var TRAP = { 목: '벌여 놓은 일이 너무 많아 하나도 끝나지 않는', 화: '보여 주는 데 힘을 다 써 속이 비는', 토: '익숙한 것만 붙들다 기회를 놓치는', 금: '너무 날카롭게 잘라 내 사람과 기회를 함께 잃는', 수: '이리저리 흘러 다니며 한곳에 쌓이지 않는' };
  var WARN = { 목: '할 일을 자꾸 새로 벌일 때', 화: '남의 시선과 반응에 마음이 쏠릴 때', 토: '변화가 귀찮아 하던 대로만 할 때', 금: '옳고 그름만 따지며 선을 그을 때', 수: '마음이 붕 떠 이곳저곳 옮겨 다닐 때' };
  var REM = {
    목: { color: '초록·청록', dir: '동쪽', time: '아침', place: '숲길·서점·식물이 있는 카페', small: '아침 10분 새 글 한 편 읽기', week: '배우고 싶던 것 하나 등록하기', month: '한 달 동안 매일 조금씩 쌓는 기록 하나 끝내기' },
    화: { color: '빨강·주황', dir: '남쪽', time: '한낮', place: '햇볕 드는 창가·공연장·사람 많은 거리', small: '오늘 한 사람에게 먼저 말 걸기', week: '내가 한 일을 한 번 밖에 보여 주기', month: '한 달에 한 번 사람 앞에 서는 자리 만들기' },
    토: { color: '노랑·베이지', dir: '집 가운데', time: '오후', place: '집·텃밭·오래 다닌 단골집', small: '책상 위 한 칸 정리하기', week: '고정 지출 하나 줄이고 그만큼 따로 모으기', month: '한 달 생활 리듬(잠·식사·지출)을 같은 시간에 맞추기' },
    금: { color: '흰색·은색', dir: '서쪽', time: '저녁', place: '정돈된 공간·운동장·금속 소리가 나는 작업실', small: '안 쓰는 물건 하나 버리기', week: '미뤄 둔 결정 하나를 기한 정해 끝내기', month: '몸을 쓰는 운동 하나를 한 달 동안 기록하기' },
    수: { color: '검정·남색', dir: '북쪽', time: '밤', place: '물가·도서관·조용한 밤 산책길', small: '잠들기 전 10분 오늘을 적어 보기', week: '가 보지 않은 동네 한 곳 걸어 보기', month: '한 달 동안 정보 하나를 깊이 파서 정리하기' }
  };

  /* ① 최고 vs 최악 */
  // 2026-12-05: '내 힘·고집 쪽 기운을 나눌 때'처럼 묶음 이름을 끼워 넣던 둘째 문장을 묶음마다 장면 문장으로(두 사람에게 같은 틀이 반복되던 것)
  var SCN_G = {
    wealth: { best: { 비겁: '내 몫을 먼저 떼어 놓고 움직일 때 돈이 남아요. 착한 사람 노릇을 줄이는 만큼 통장이 불어요.', 식상: '재주에 가격표를 붙여 내놓을 때 돈이 남아요. 공짜로 해 주던 일부터 돈 받는 일로 바꾸세요.', 재성: '들어오고 나가는 숫자를 내 눈으로 직접 볼 때 돈이 남아요. 잔액을 모르는 달엔 꼭 새요.', 관성: '정해 둔 규칙대로 기계처럼 모을 때 돈이 남아요. 기분이 끼어들 틈을 없애는 게 핵심이에요.', 인성: '충분히 알아보고 하루 묵힌 뒤 움직일 때 돈이 남아요. 급하게 산 건 대부분 후회로 남았잖아요.' },
      worst: { 비겁: '남들 따라 같이 쓰는 결정을 서두를 때 손해가 커져요. "다들 하니까"가 제일 비싼 말이에요.', 식상: '기분 따라 바로 결제할 때 손해가 커져요. 장바구니에서 결제까지 10초면 위험 신호예요.', 재성: '큰 기회를 한 번에 잡으려 서두를 때 손해가 커져요. "이번 한 번만 크게"가 반복되면 바닥이 보여요.', 관성: '체면이나 의무 때문에 내는 돈이 늘 때 손해가 커져요. 거절 못 한 값이 생각보다 커요.', 인성: '남의 말만 믿고 결정을 서두를 때 손해가 커져요. 내가 확인 안 한 추천은 결국 내 손해로 돌아와요.' } },
    career: { best: { 비겁: '내 이름을 걸고 맡는 역할에서 평가가 올라가요. 남 뒤에 숨으면 실력이 반만 보여요.', 식상: '만들고 보여 주는 역할에서 평가가 올라가요. 결과물이 눈에 보여야 당신 실력이 인정받아요.', 재성: '결과를 숫자로 챙기는 역할에서 평가가 올라가요. 숫자로 말하면 말이 짧아도 이겨요.', 관성: '기준을 세우고 책임지는 역할에서 평가가 올라가요. 맡기면 끝까지 간다는 평판이 당신 무기예요.', 인성: '배우고 정리해 전하는 역할에서 평가가 올라가요. 복잡한 걸 쉽게 풀어 주는 게 당신 몫이에요.' },
      worst: { 비겁: '동료와 몫을 다투는 일이 겹칠 때 지치기 쉬워요. 누가 공을 가져가는지 신경 쓰는 순간 일이 안 돼요.', 식상: '말이 앞서 윗사람과 엇갈리는 일이 겹칠 때 지치기 쉬워요. 맞는 말도 타이밍이 틀리면 반항으로 들려요.', 재성: '실적 숫자에 쫓기는 일이 겹칠 때 지치기 쉬워요. 숫자만 보다 사람을 놓치면 다음 실적도 없어요.', 관성: '지시와 평가가 한꺼번에 몰릴 때 지치기 쉬워요. 다 해내려는 그 성실함이 번아웃의 지름길이에요.', 인성: '검토만 길어지고 결정이 안 날 때 지치기 쉬워요. 준비만 하는 동안 기회는 남이 가져가요.' } },
    self: { best: { 비겁: '내 뜻대로 밀고 나갈 때 내 장점이 가장 잘 보여요. 눈치 보는 당신은 반쪽짜리예요.', 식상: '느낀 것을 말과 결과물로 꺼낼 때 내 장점이 가장 잘 보여요. 꺼내지 않은 재능은 아무도 몰라요.', 재성: '할 일을 현실적으로 정리해 해낼 때 내 장점이 가장 잘 보여요. 계획을 실제로 끝내는 사람은 생각보다 드물어요.', 관성: '맡은 일을 끝까지 책임질 때 내 장점이 가장 잘 보여요. 그 끈기는 진짜 장점이에요.', 인성: '배우고 생각을 정리할 때 내 장점이 가장 잘 보여요. 깊이 파는 사람이 결국 판을 바꿔요.' },
      worst: { 비겁: '고집끼리 맞서는 일이 겹치면 날카로워져요. 이겨도 남는 게 없는 싸움을 제일 많이 해요.', 식상: '할 말을 삼켜야 하는 일이 겹치면 날카로워져요. 참은 말이 엉뚱한 사람한테 터져요.', 재성: '돈과 결과에 쫓기는 일이 겹치면 날카로워져요. 여유가 없어지면 말부터 거칠어지죠.', 관성: '책임과 기대가 한꺼번에 몰리면 날카로워져요. 괜찮은 척하다 한 번에 무너지는 타입이에요.', 인성: '생각만 많고 움직이지 못하는 날이 겹치면 날카로워져요. 머릿속 시뮬레이션이 길수록 기운이 빠져요.' } },
    love: { best: { 비겁: '서로 대등하게 의견을 나눌 때 관계가 단단해져요. 한쪽이 끌고 가는 연애는 당신한테 안 맞아요.', 식상: '마음을 말로 자주 표현할 때 관계가 단단해져요. "말 안 해도 알지?"는 안 통해요.', 재성: '생활을 함께 현실적으로 챙길 때 관계가 단단해져요. 같이 장 보는 시간이 데이트보다 힘이 세요.', 관성: '작은 약속을 꾸준히 지킬 때 관계가 단단해져요. 큰 이벤트 한 번보다 지킨 약속 열 번이에요.', 인성: '서로 쉬게 해 주고 이야기를 들어 줄 때 관계가 단단해져요. 해결책보다 "그랬구나" 한마디가 먼저예요.' },
      worst: { 비겁: '누가 옳은지 겨루는 다툼이 반복되면 거리가 생겨요. 이긴 싸움 수만큼 마음이 멀어져요.', 식상: '말이 앞서 상처를 주는 일이 반복되면 거리가 생겨요. 농담이었다는 말로는 안 지워져요.', 재성: '돈과 손익을 따지는 다툼이 반복되면 거리가 생겨요. 계산이 맞아도 마음은 틀어져요.', 관성: '지켜야 할 규칙으로 서로를 잴 때 거리가 생겨요. 연인은 채점 대상이 아니에요.', 인성: '서운함을 말하지 않고 쌓아 둘 때 거리가 생겨요. 쌓아 둔 서운함은 이자까지 붙어서 터져요.' } }
  };
  var gLine = function (topic, kind, g) { return g && SCN_G[topic] && SCN_G[topic][kind][g] || ''; };
  var SCN = {
    wealth: { best: '돈이 모이는 그림', worst: '돈이 새는 그림', bestDo: function (b) { return ACT[b.yong] + '에서 수입이 붙어요. ' + gLine('wealth', 'best', b.yongG); }, worstDo: function (b) { return TRAP[b.gi] + ' 쪽으로 돈이 흘러가요. ' + gLine('wealth', 'worst', b.giG); } },
    career: { best: '일이 풀리는 그림', worst: '일이 막히는 그림', bestDo: function (b) { return jo(ACT[b.yong], '을', '를') + ' 맡을 때 실력이 드러나요. ' + gLine('career', 'best', b.yongG); }, worstDo: function (b) { return TRAP[b.gi] + ' 방식으로 일하면 성과가 흩어져요. ' + gLine('career', 'worst', b.giG); } },
    self: { best: '내가 가장 빛나는 그림', worst: '내가 가장 무너지는 그림', bestDo: function (b) { return jo(ACT[b.yong], '을', '를') + ' 할 때 표정부터 달라져요. ' + gLine('self', 'best', b.yongG); }, worstDo: function (b) { return TRAP[b.gi] + ' 모습이 반복될 때 스스로 지쳐 가요. ' + gLine('self', 'worst', b.giG); } },
    love: { best: '관계가 깊어지는 그림', worst: '관계가 식는 그림', bestDo: function (b) { return jo(ACT[b.yong], '을', '를') + ' 함께할 때 마음이 가까워져요. ' + gLine('love', 'best', b.yongG); }, worstDo: function (b) { return TRAP[b.gi] + ' 모습이 관계에서도 드러나요. ' + gLine('love', 'worst', b.giG); } }
  };
  function scenario(H, part) {
    var b = base(H), t = SCN[part.topic] || SCN.wealth, cur = b.cur, curTxt = cur ? '10년 운(' + cur.startYear + '~' + cur.endYear + '년)' : '10년 운';
    var curSide = b.curEl === b.yong || b.curEl === b.hee ? 'best' : b.curEl === b.gi ? 'worst' : '';
    var col = function (kind) {
      var good = kind === 'best', el = good ? b.yong : b.gi;
      return '<div class="fx-side fx-' + kind + (curSide === kind ? ' is-now' : '') + '"><p class="fx-sk">' + (good ? '最上 · 최고' : '最下 · 최악') + '</p><h4>' + esc(good ? t.best : t.worst) + '</h4>' +
        '<dl><div><dd>' + esc(good ? SIGN[el] : WARN[el]) + '</dd></div><div><dd>' + esc(good ? t.bestDo(b) : t.worstDo(b)) + '</dd></div><div><dt>명리 근거</dt><dd>' + esc((good ? '나를 채워 주는 기운(용신)' : '나를 지치게 하는 기운(기신)') + ' · ' + el + '(' + EL_HJ[el] + ')') + '</dd></div></dl>' +
        (curSide === kind ? '<p class="fx-now">지금 ' + esc(curTxt) + '은 이쪽 기운이 들어와 있어요.</p>' : '') + '</div>';
    };
    return '<section class="dp-embed dp fx"><p class="fx-kick">命簿 · 두 갈래 길</p><h3 class="fx-title">같은 사주, 두 갈래 결말</h3><p class="fx-lead">' + esc(who(H) + '의 사주에서 결말을 가르는 건 ' + b.yong + '(' + EL_HJ[b.yong] + ') 기운을 쓰느냐, ' + b.gi + '(' + EL_HJ[b.gi] + ') 기운에 끌려가느냐예요.') + '</p><div class="fx-two">' + col('best') + col('worst') + '</div></section>';
  }

  /* ② 맞는 사람 · 거리 둘 사람 */
  // 2026-12-05: 같은 장 순위('기준이 분명한 사람' 1위·'새 기회만 가져오는 사람' 피하기)와 뒤집혀 읽히지 않게 — 목은 함께 자라는 쪽, 금은 날 선 쪽으로
  var PPL_EL = { 목: '함께 배우고 자라자고 이끌어 주는', 화: '밝고 말이 빠르며 분위기를 띄우는', 토: '말수가 적고 약속을 지키는 듬직한', 금: '원칙을 앞세워 선을 날카롭게 긋는', 수: '눈치가 빠르고 정보에 밝은' };
  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var WITH = {
    wealth: { good: '돈 얘기를 숫자로 차분하게 할 수 있는 사람이에요. 감으로 쓰던 돈이 이 사람 곁에서 정리돼요.', bad: '큰돈이 걸린 결정에서 계산이 자꾸 엇갈려요. 처음엔 잘 맞아 보여도 돈 앞에서 갈려요.', tip: '동업·보증·투자 권유는 서류와 기한부터 정하세요. 친해서 안 쓴 서류가 제일 비싸요.' },
    career: { good: '같이 일하면 내가 약한 부분을 알아서 채워 줘요. 이런 사람 한 명이 팀 하나보다 나아요.', bad: '한 팀이 되면 속도와 방식이 사사건건 부딪혀요. 둘 다 틀린 게 아니라서 더 피곤해요.', tip: '역할과 책임을 처음부터 글로 나눠 두세요. 말로 정한 역할은 일이 터지면 사라져요.' },
    love: { good: '곁에 있으면 마음이 풀리고 내 모습이 자연스러워져요. 꾸미지 않아도 되는 사람이 진짜 짝이에요.', bad: '처음엔 확 끌려도 오래 갈수록 서로 지쳐요. 끌림과 맞음은 다른 얘기예요.', tip: '만나는 횟수를 줄이고, 중요한 결정은 그 사람 없는 자리에서 내리세요.' }
  };
  function people(H, part) {
    var b = base(H), w = WITH[part.topic] || WITH.wealth;
    var card = function (good) {
      var el = good ? b.yong : b.gi;
      return '<div class="fx-person fx-' + (good ? 'best' : 'worst') + '"><p class="fx-sk">' + (good ? '貴人 · 곁에 둘 사람' : '警 · 거리 둘 사람') + '</p><h4>' + esc(PPL_EL[el] + ' 사람') + '</h4>' +
        '<dl><div><dd>' + esc(EL_KO[el] + ' 기운이 강한 사람 · ' + EL_KO[el] + ' 기운의 날(' + STEMS_OF[el] + ')에 태어난 사람') + '</dd></div><div><dd>' + esc(good ? w.good : w.bad) + '</dd></div><div><dd>' + esc(good ? '내 사주가 가장 필요로 하는 기운을 가진 사람이라, ' + ({ wealth: '돈 앞에서 치우치던 선택의', career: '같이 일하면 서로의' }[part.topic] || '곁에 있으면') + ' 균형이 맞아요.' : '내 사주에 이미 많거나 나를 지치게 하는 기운을 가진 사람이라, ' + ({ wealth: '씀씀이가', career: '일하는 방식이' }[part.topic] || '함께 있으면') + ' 한쪽으로 더 기울어요.') + '</dd></div>' + (good ? '' : '<div><dd>' + esc(w.tip) + '</dd></div>') + '</dl></div>';
    };
    return '<section class="dp-embed dp fx"><p class="fx-kick">命簿 · 인연 대장</p><h3 class="fx-title">곁에 둘 사람과 거리 둘 사람</h3><p class="fx-lead">' + esc('사람의 좋고 나쁨이 아니라, ' + who(H) + '의 사주와 기운이 맞물리는 방식이에요.') + '</p><div class="fx-two">' + card(true) + card(false) + '</div></section>';
  }

  /* ③ 개운 처방전 */
  var RX_TOPIC = { wealth: '재물운 처방전', career: '커리어운 처방전', love: '인연운 처방전', self: '개운 처방전' };
  function prescription(H, part) {
    var b = base(H), r = REM[b.yong] || REM.토, h = b.hee && REM[b.hee], topic = RX_TOPIC[part.topic] || '개운 처방전';
    var cells = [['今日 · 오늘', r.small], ['今週 · 이번 주', r.week], ['今月 · 이번 달', r.month]];
    return '<section class="dp-embed dp fx"><p class="fx-kick">命簿 · 처방전</p><h3 class="fx-title">' + esc(topic) + '</h3><div class="fx-rx"><div class="fx-rx-h"><span>처방 받는 사람</span><b>' + esc(who(H)) + '</b><span>처방 근거</span><b>' + esc('나를 채워 주는 기운 ' + b.yong + '(' + EL_HJ[b.yong] + ')' + (b.hee ? ' · 돕는 기운 ' + b.hee + '(' + EL_HJ[b.hee] + ')' : '')) + '</b></div>' +
      '<ol class="fx-steps">' + cells.map(function (c) { return '<li><small>' + esc(c[0]) + '</small><p>' + esc(c[1]) + '</p></li>'; }).join('') + '</ol>' +
      '<dl class="fx-rx-m"><div><dt>곁에 둘 색</dt><dd>' + esc(r.color) + '</dd></div><div><dt>좋은 방향</dt><dd>' + esc(r.dir) + '</dd></div><div><dt>좋은 때</dt><dd>' + esc(r.time) + '</dd></div><div><dt>기운이 차는 곳</dt><dd>' + esc(r.place) + '</dd></div></dl>' +
      '<p class="fx-rx-f">' + esc(b.gi + '(' + EL_HJ[b.gi] + ') 기운이 강해지는 ' + (REM[b.gi] ? REM[b.gi].time : '') + '에는 큰 결정을 미루세요.') + '</p><span class="fx-stamp" aria-hidden="true">처방</span></div></section>';
  }

  /* ④ 미래의 내가 보내는 편지 — 사주 값(가장 큰 십성군·약한 십성군·용신·지금 대운)을 미래의 내가 돌아보며 말해 주는 형식 */
  var ENGINE = { 비겁: '버티는 힘', 식상: '표현하는 힘', 재성: '현실을 다루는 힘', 관성: '책임을 지는 힘', 인성: '배우고 품는 힘' };
  var BRAKE = { 비겁: '네 편을 믿고 기대는 일', 식상: '하고 싶은 말을 밖으로 꺼내는 일', 재성: '내 몫을 챙기고 계산하는 일', 관성: '스스로 정한 규칙을 지키는 일', 인성: '쉬면서 채우는 일' };
  function letter(H) {
    var b = base(H), r = REM[b.yong] || REM.토, cur = b.cur, sh = H.sd && H.sd.daewoonShift, name = H.name ? H.name : '나';
    var paras = [
      '너는 ' + jo(ENGINE[b.top] || '너만의 힘', '을', '를') + ' 가장 크게 가지고 태어났어. 다들 무너질 때 혼자 버틴 날들, 기억나지? 그게 이 힘이었어.',
      b.low ? '그런데 ' + jo(BRAKE[b.low] || '쉬는 일', '은', '는') + ' 늘 서툴렀어. 솔직히 그것 때문에 손해 본 적도 꽤 있잖아. 약점이라기보다 안 써 본 근육이니까, 이제는 조금씩 써.' : '',
      '너를 돕는 기운은 ' + b.yong + '(' + EL_HJ[b.yong] + ')' + (jo(b.yong, '이', '') === b.yong + '이' ? '이야. ' : '야. ') + r.time + '에, ' + r.place.split('·')[0] + ' 같은 곳에서, ' + jo(ACT[b.yong], '을', '를') + ' 해 봐. 답답할 때마다 그게 제일 빨리 통했어.',
      sh && sh.phase === 'ending' && sh.to ? '지금 너는 ' + cur.startYear + '~' + cur.endYear + '년의 10년 운 끝자락에 있어. ' + Number(sh.date.slice(0, 4)) + '년 ' + Number(sh.date.slice(5, 7)) + '월부터는 새 10년 운이 시작돼. 끝내는 10년에서 남길 것 하나, 새 10년에 시작할 것 하나만 정하자. 둘 다 안 정하면 10년이 그냥 바뀌기만 해.'
        : sh && sh.phase === 'starting' && sh.from ? '지금 너는 앞의 10년 운을 막 지나 ' + cur.startYear + '~' + cur.endYear + '년의 새 10년 운에 들어섰어. 바뀐 흐름이 몸에 붙는 데 1년쯤 걸리니 서두르지 마. 대신 이 10년에 남길 것 하나는 지금 정해.'
        : cur ? '지금 너는 ' + cur.startYear + '~' + cur.endYear + '년의 10년 운을 지나고 있어. 이 10년이 끝날 때 "그때 뭐 했지?" 소리 안 나오게, 남길 것 하나만 정하자.' : '',
      '나는 그 길을 먼저 지나왔어. 미룬 건 다 후회로 남았고, 그때 정한 그 하나만 고마움으로 남았어.'
    ].filter(Boolean);
    return '<section class="dp-embed dp fx"><p class="fx-kick">命簿 · 미래의 내가 보낸 편지</p><div class="fx-letter"><p class="fx-to">' + esc(name + '에게') + '</p>' + paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p class="fx-from">— 미래의 네가<span class="fx-stamp" aria-hidden="true">命</span></p></div></section>';
  }

  var RENDER = { 'fx:scenario': scenario, 'fx:people': people, 'fx:rx': prescription, 'fx:letter': letter };
  R.FateBlocks = {
    has: function (k) { return !!RENDER[k]; },
    render: function (part, H) { try { return H && H.sd ? RENDER[part.custom](H, part) : null; } catch (e) { return null; } },
    base: base, esc: esc, jo: jo, who: who, EL_HJ: EL_HJ, STEMS_OF: STEMS_OF, GRP_MEAN: GRP_MEAN, ACT: ACT, REM: REM, WARN: WARN, TRAP: TRAP,
    add: function (k, fn) { RENDER[k] = fn; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.FateBlocks;
})(typeof window !== 'undefined' ? window : globalThis);
