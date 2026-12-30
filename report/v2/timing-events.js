/* 사건별 타이밍 표(2026-11-26) — 커리어·인연·재물 타이밍 장(timeline_*_14) 끝에 "언제 무엇을" 한눈에.
   · 왜: 전수 검토(scratchpad timing-audit) 결과 취업 타이밍 0건, 새 인연·연애 시작 시기 거의 없음, 이직 장 안에서
     '자리 이동 신호가 오는 해'(서사)와 '흐름이 받쳐 주는 해'(그래프)가 서로 다른 해를 짚어 엇갈려 보였다.
   · 무엇: 사건마다 두 값을 함께 본다 — ① 계기(그해 들어오는 십성 묶음·일터 자리(월지)/배우자 자리(일지)의 합·충·도화(연살))
     ② 흐름(같은 장 그래프와 같은 순위 ReadingFeature.rank). 둘이 겹치면 '움직이기 좋은 해', 계기만 있으면 '알아보고 준비할 해',
     흐름이 무거우면(fitScore ≤ -12) '조건 확인 후 천천히'. 가까운 12개월은 그래프와 같은 달 순위.
   · 이직 계기는 life-narrative 'spec.move'(career_08), 결혼은 'spec.marriage'(love_08)와 같은 식 — 장 사이 해가 엇갈리지 않게.
   · 적성 연결: 취업·이직은 직업 적성(careerProfile) 상위 분야, 독립은 특기 결(aptitude-chapters WORK_TYPE)·부업 세부 분야,
     새 인연은 활동으로 넓히는 만남 자리(aptitude MEET_IDS), 수입은 돈이 되는 세부 분야(MONEY).
   · 표시 전용·결정적. 엔진 계산을 바꾸지 않는다. 20세 미만: 커리어는 진로 말, 인연·재물 블록은 넣지 않는다. 65세 이상: 취업·창업 대신 새 활동.
   · 사용: R.TimingEvents.build(M, ch, now, topic) · R.TimingEvents.block(H, topic) (reading-feature custom:'tev') */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'timing-events-20261206-easy';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var bat = function (w) { var t = String(w).replace(/[^가-힣0-9]+$/, ''), ch = t.charCodeAt(t.length - 1); if (/[0-9]$/.test(t)) return /[013678]$/.test(t); var c = ch - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var josa = function (w, a, b) { return w + (bat(w) ? a : b); };

  // ── 문안 ──
  var T = {
    head: { career: '언제 무엇을 — 커리어 사건별 타이밍', love: '언제 무엇을 — 인연 사건별 타이밍', wealth: '언제 무엇을 — 재물 사건별 타이밍' },
    sub: '그해 들어오는 기운이 만드는 계기와, 위 그래프의 흐름 점수를 함께 봤어요. 둘이 겹치는 해가 실제로 움직이기 좋은 해예요. 계기는 그해 글자 속까지 모두 따져 본 것이라, 위 순위에 적은 이유와 말이 다를 수 있어요.',
    tag: { go: '움직이기 좋은 해', mixed: '흐름은 좋고 결정은 천천히', prep: '알아보고 준비할 해', slow: '조건 확인 후 천천히', care: '조심할 해' },
    mixedAgain: ['여기도 기회는 좋은데 다른 일까지 겹쳐 버거운 해예요. 좋아 보인다고 덥석 잡으면 뒷감당이 더 커요.', '같은 해, 같은 경고예요. 기회는 보되 도장은 한 박자 늦게 찍으세요.'],
    mixed: { career: '일만 보면 좋은 해예요. 그런데 다른 일까지 겹쳐 버거운 해라, 들뜬 김에 사표부터 내면 후회하기 쉬워요. 제안은 받아 보고, 결정은 조건을 다 확인한 뒤에 하세요.', love: '인연만 보면 좋은 해인데, 다른 일로 지치기 쉬워요. 만남은 열어 두세요. 다만 설렌다고 관계를 서둘러 못 박으면 피곤해지기 쉬워요.', wealth: '돈만 보면 좋은 해지만, 다른 일까지 겹쳐 버거워요. 기회는 보되 큰돈이 걸린 결정은 조건을 끝까지 확인한 뒤에 하세요. 급하게 넣은 돈이 제일 늦게 나와요.' },
    none: { career: '앞으로 10년 안에 이 일이 저절로 풀리는 해는 뚜렷하지 않아요. 좋은 날만 기다리다 10년 보내지 말고, 준비가 끝난 날을 내가 정하세요.',
      love: '앞으로 10년 안에 인연을 저절로 데려다줄 해는 뚜렷하지 않아요. 집과 회사만 오가며 좋은 해를 기다리는 건 계획이 못 돼요. 생활 반경을 넓히는 쪽이 훨씬 큰 차이를 만들어요.',
      wealth: '앞으로 10년 안에 돈이 한꺼번에 몰려오는 해는 뚜렷하지 않아요. 한 방을 기다리는 사이 새는 돈이 더 커요. 정해 둔 기준대로 꾸준히 모으는 쪽이 이겨요.' },
    monthsKid: '가까운 12개월 중 원서·대회·발표처럼 도전하기 좋은 달', monthsSenior: '가까운 12개월 중 새 활동을 시작하기 좋은 달',
    months: { career: '가까운 12개월 중 지원·면접·제안처럼 일을 실제로 움직이기 좋은 달', love: '가까운 12개월 중 약속을 잡고 사람을 만나기 좋은 달', wealth: '가까운 12개월 중 돈의 결정을 내리기 좋은 달' },
    note: '좋은 해와 달을 서로 견줘 본 참고예요. 일이 일어난다는 예고가 아니고, 실제 결정은 내 상황과 조건을 먼저 보고 내리세요.',
  };
  // 사건 정의: id · 이름 · 계기 판정(row) → 이유 문자열 · 연령 조건 · 실천 문장(움직이기 좋은 해 / 준비할 해)
  var EV = {
    career: [
      { id: 'job', name: '취업·입사', kidName: '진학·진로 결정', seniorSkip: true, sig: function (r) { return r.top === 3 ? '직장·자리 운이 들어오는 해' : r.top === 4 ? '합격·문서 운이 들어오는 해' : r.mhap ? '일터와 마음이 맞는 해' : ''; },
        go: '지원서를 아끼지 마세요. 붙을 자리를 고르는 해라, 다섯 군데 넣을 걸 두 군데만 넣으면 그게 제일 아까운 손해예요.', prep: '아직 원서를 몰아 넣을 해는 아니에요. 자격·포트폴리오 빈칸부터 채우고 가고 싶은 곳의 채용 시기를 알아 두세요. 준비 없이 맞은 좋은 해는 그냥 지나가요.',
        kidGo: '가고 싶은 학교·전공을 정하고 원서를 준비하기 좋은 해예요. 고민만 하다 마감을 넘기면 이 좋은 해가 아까워요.', kidPrep: '아직 정할 때는 아니에요. 관심 분야를 직접 해 보면서 좋아 보이는 것과 진짜 좋은 것을 가려 두세요.' },
      { id: 'move', name: '이직·자리 이동', kidSkip: true, seniorName: '일의 형태 바꾸기', sig: function (r) { return r.mclash ? '일터에 변화가 생기는 해' : r.top === 3 ? '새 자리 운이 들어오는 해' : r.mhap ? '일터와 마음이 맞는 해' : ''; },
        rank: function (r) { return (r.mclash ? 2 : 0) + (r.top === 3 ? 1.5 : 0) + (r.mhap ? 1 : 0) + r.fit / 100; }, n: 3,   // life-narrative spec.move(career_08)와 같은 식·같은 3개
        go: '제안이 오면 조건을 따져 실제로 옮겨 볼 만한 해예요. 이력서가 3년 전 그대로라면 그것부터 고치세요.', prep: '흔들림이나 제안이 오는 해예요. 다만 홧김에 옮기면 같은 문제를 새 자리에서 또 만나요. 시장부터 알아보고 조건을 모아 두세요.',
        seniorGo: '하던 일을 줄이거나 넘기는 방식을 실제로 바꿔 볼 만한 해예요. 다 붙들고 있는 게 책임감은 아니에요.', seniorPrep: '일의 형태가 흔들리는 해예요. 바로 바꾸기보다 넘길 일과 끝까지 쥘 일을 먼저 가려 두세요.' },
      { id: 'up', name: '승진·인정', kidName: '대회·수상·인정', sig: function (r) { return r.top === 3 && r.fit > 0 ? '자리가 올라가기 쉬운 해' : r.top === 4 && r.fit > 0 ? '윗사람이 도와주는 해' : ''; },
        go: '가만히 있으면 아무도 몰라줘요. 맡은 성과를 숫자로 정리해서 먼저 이야기를 꺼내세요. 이 해엔 그게 통해요.', prep: '아직 평가가 확 오를 해는 아니에요. 평가표에 남을 일 하나를 정해 결과를 쌓아 두세요. 다음 기회에 꺼낼 근거가 돼요.',
        kidGo: '대회·공모전·발표에 나가 보기 좋은 해예요. 떨어질까 봐 안 나가면 연습한 시간만 아까워요.', kidPrep: '작품과 기록을 한곳에 모아 두세요. 도전할 자리가 왔을 때 보여 줄 게 있어야 나갈 수 있어요.' },
      { id: 'indep', name: '독립·창업', kidSkip: true, seniorName: '새 활동 시작', sig: function (r) { return r.top === 1 && r.fit >= 0 ? '내 재능을 밖에 내보이기 좋은 해' : r.top === 0 && r.fit >= 0 ? '혼자 서는 힘이 커지는 해' : r.top === 2 && r.fit >= 0 ? '내 일로 돈을 벌기 좋은 해' : ''; },
        go: '회사 밖에서 작게라도 먼저 팔아 보기 좋은 해예요. 머릿속 사업 계획은 첫 손님 한 명보다 약해요.', prep: '아직 사표를 낼 해는 아니에요. 부업이나 사이드 프로젝트로 돈을 내는 사람이 실제로 있는지부터 확인하세요.',
        seniorGo: '배움·모임·작은 일거리처럼 새 활동을 시작하기 좋은 해예요. 망설이는 사이 1년이 그냥 가요.', seniorPrep: '큰돈 넣기 전에 체험부터 해 보세요. 해 보고 고른 활동이 돈도 덜 들고 오래가요.' },
    ],
    love: [
      { id: 'meet', name: '새 인연·만남', sig: function (r) { return r.sp ? '이성 인연이 들어오는 해' : r.dohwa ? '사람을 끄는 매력이 커지는 해' : r.dhap ? '가까워지는 사람이 생기는 해' : ''; },
        go: '사람이 들어오는 해예요. 소개·모임·새 활동 자리를 일부러 늘리세요. 집에만 있으면 이 좋은 해도 그냥 지나가요.', prep: '만날 자리는 생기는데 다 좋은 만남은 아니에요. 첫 만남에 다 걸지 말고, 가볍게 만나며 사람을 알아보는 해로 쓰세요.' },
      { id: 'start', name: '연애 시작·관계 정하기', sig: function (r) { return r.dhap && r.sp ? '인연이 들어오고 마음도 가까워지는 해' : r.dhap ? '서로 마음이 가까워지는 해' : r.sp && r.fit > 0 ? '인연 운이 받쳐 주는 해' : ''; },
        go: '마음 있는 사람에게 먼저 다가가거나 관계에 이름을 붙이기 좋은 해예요. 애매한 사이로 1년을 끌면 상대도 지쳐요.', prep: '마음은 커지는데 속도는 맞춰야 하는 해예요. 혼자 앞서가면 상대는 설렘보다 부담부터 느껴요.' },
      { id: 'wed', name: '결혼 이야기', sig: function (r) { return r.sp && r.dhap ? '결혼 인연이 들어오고 마음도 맞는 해' : r.sp ? '결혼 인연이 들어오는 해' : r.dhap ? '함께 살 마음이 커지는 해' : ''; },
        rank: function (r) { return (r.sp ? 2 : 0) + (r.dhap ? 1.5 : 0) + r.fit / 100; }, rankBonus: 1.2, n: 4,   // life-narrative spec.marriage(love_08)와 같은 식(인연 순위 1~3위 +1.2)·같은 4개
        go: '미뤄 온 결혼 이야기를 꺼내기 좋은 해예요. 집안 인사까지 진행해 볼 만해요. 자세한 이야기는 ‘결혼운은 언제 강해질까?’ 장에 있어요.', prep: '이야기는 오가는데 일이 술술 풀리지는 않아요. 날짜부터 박기보다 돈·집·일 문제를 먼저 맞춰 두세요. 거기서 안 맞으면 날짜는 의미가 없어요.' },
    ],
    wealth: [
      { id: 'big', name: '큰돈·기회', sig: function (r) { return r.top === 2 ? '돈 운이 들어오는 해' : r.top === 1 && r.fit > 0 ? '재능이 돈으로 이어지는 해' : ''; },
        go: '미뤄 둔 거래·계약을 진행해 볼 만한 해예요. 좋은 조건일수록 말로 끝내지 말고 문서로 남기세요.', prep: '돈이 들어오기도 하지만 나가기도 쉬운 해예요. 남들 번다는 소리에 판을 키우면 이 해엔 손부터 데기 쉬워요. 조건부터 모아 두세요.' },
      { id: 'earn', name: '수입 늘리기', sig: function (r) { return r.top === 3 && r.fit > 0 ? '맡은 자리가 수입으로 이어지는 해' : r.top === 4 && r.fit > 0 ? '자격·평판이 수입으로 이어지는 해' : r.mhap && r.fit > 0 ? '일터와 손발이 맞는 해' : ''; },
        go: '연봉 협상·단가 조정·부업 확장을 걸어 볼 해예요. 말 안 하면 아무도 안 올려 줘요.', prep: '아직 협상 카드를 꺼낼 해는 아니에요. 자격·포트폴리오·단가표처럼 올려 달라는 말의 근거부터 만들어 두세요.' },
    ],
  };
  // 주의 사건(움직이기 좋은 해가 아니라 '조심할 해'로만 보여 준다)
  var CARE = {
    career: { id: 'rest', name: '쉬어 갈 해', kidName: '쉬어 갈 해', pick: function (r) { return r.fit < -15; }, why: '흐름이 가장 무거운 해', text: '이 해엔 큰 이동이나 홧김 퇴사는 피하세요. 힘든 해에 내린 결정은 도망이 되기 쉬워요. 실력과 이력을 쌓는 데 쓰세요.', kidText: '무리한 목표보다 기본기를 다지는 해예요. 이 해에 쌓은 기초가 다음 도전의 바닥이 돼요.', seniorText: '일을 늘리거나 목돈을 넣는 결정은 피하세요. 이 해엔 생활 리듬을 지키는 게 제일 남는 장사예요.' },
    love: { id: 'clash', name: '갈등·이별 주의', pick: function (r) { return r.dclash; }, why: '둘 사이가 흔들리기 쉬운 해', text: '솔직히 말다툼이 커지기 쉬운 해예요. 홧김에 그만하자는 말이 튀어나오기 쉬우니, 이별·동거 같은 큰 결정은 한 계절 더 지켜본 뒤에 내리세요.' },
    wealth: { id: 'loss', name: '지출·손실 주의', pick: function (r) { return r.top === 0 || r.fit <= -15; }, why: '돈이 흩어지기 쉬운 해', text: '돈이 새기 쉬운 해예요. 보증·동업·큰 투자 권유는 좋은 기회처럼 보일수록 한 번 더 따지고, 고정 지출부터 줄여 두세요.' },
  };
  // 적성 연결 문장
  var FIT = {
    job: '이 시기에 지원할 곳은 {cats} 쪽이 잘 맞기 쉬워요.',
    move: '옮길 곳을 고를 때는 {cats} 쪽을 먼저 보세요. 일하는 방식({pole})이 맞는지도 확인하세요.',
    up: '인정받기 쉬운 무기는 {weapon}이에요.',
    indep: '내 일로 시작한다면 {subs} 쪽부터 작게 시험해 볼 만해요.',
    meet: '만남은 {subs}처럼 몸을 움직이는 자리에서 열리기 쉬워요. 화면만 넘기는 것보다 훨씬 빨라요.',
    earn: '부업으로 수입을 넓힌다면 {subs} 같은 분야를 작게 시험해 볼 만해요.',
  };

  // ── 계산 ──
  function pullTop(M, ch, x) {
    var dEl = M.stemEl(ch.pillars.day.s), g = M.groupPull ? M.groupPull(dEl, x).slice() : [0, 0, 0, 0, 0], top = 0;
    g.forEach(function (v, i) { if (v > g[top]) top = i; }); return top;
  }
  function rows(M, ch, now) {
    var Y = new Date(now).getUTCFullYear(), sgL = ch.gender === 'F' ? 3 : 2;
    return M.seunRange(ch, Y, Y + 9).map(function (x) {
      var rels = M.luckRelations(ch, x).rels, has = function (type, pos) { return rels.some(function (r) { return (type === '합' ? r.kind === 'branch' && /합/.test(r.type) : r.type === type) && r.members.indexOf(pos) >= 0; }); };
      var top = pullTop(M, ch, x);
      return { y: x.year, gz: M.gzNameK(x), top: top, fit: x.ev.fitScore, sp: top === sgL, mclash: has('충', 'month'), mhap: has('합', 'month'), dclash: has('충', 'day'), dhap: has('합', 'day'), dohwa: x.sinsal12 === '연살' };
    });
  }
  function ageOf(ch, now) { var by = ch.input && ch.input.year ? +ch.input.year : null; return by ? new Date(now).getUTCFullYear() - by : 30; }
  function build(M, ch, now, topic) {
    if (!M || !ch || !EV[topic]) return null;
    now = now || Date.now();
    var age = ageOf(ch, now), kid = age < 20, senior = age >= 65;
    if (kid && topic !== 'career') return null;
    var rs = rows(M, ch, now), RF = R.ReadingFeature, rk = null;
    try { rk = RF && RF.rank ? RF.rank(M, ch, now, topic, 'year') : null; } catch (e) { rk = null; }
    var flowRank = {}, flowV = {}; (rk || []).forEach(function (r, i) { flowRank[r.y] = i; flowV[r.y] = r.v; });
    // 2026-12-06 등급은 그래프와 같은 함수(ReadingText.gradeOf): 순위 상위(1~4위)라도 그래프 등급이 '조심'이면 움직이기 좋은 해로 꼽지 않는다
    var RT = R.ReadingText, gk = function (y) { var v = flowV[y]; return v == null ? null : RT && RT.gradeOf ? RT.gradeOf(topic, v).k : v >= 65 ? 'good' : v >= 45 ? 'ok' : 'care'; };
    var topFlow = function (y) { return flowRank[y] != null && flowRank[y] < 4 && gk(y) !== 'care'; };
    var goodFlow = function (r) { return flowRank[r.y] != null ? topFlow(r.y) && r.fit > -12 : r.fit >= 10; };
    // 이 주제 흐름은 상위인데 그해 전체 흐름이 무거우면 '좋음'과 '무거움'을 따로 말하지 않고 한 칸(mixed)으로 합친다
    var clsOf = function (r) { return goodFlow(r) ? 'go' : topFlow(r.y) && r.fit <= -12 ? 'mixed' : r.fit <= -12 ? 'slow' : 'prep'; };
    // 2026-12-30 '결혼 이야기' 해 = 결혼 판정의 '결혼하기 좋은 해'(상세풀이 배우자 장·만세력과 같은 해). 판정을 못 쓰면 예전 계산
    var wy = null, MV = root.MantraMarriage;
    if (topic === 'love' && MV && MV.weddingYears && R.SajuData) { try { wy = MV.weddingYears(M, ch, R.SajuData.build(ch, { now: now }), now); } catch (e) { wy = null; } }
    var events = EV[topic].filter(function (e) { return !(kid && e.kidSkip) && !(senior && e.seniorSkip); }).map(function (e) {
      var hits = rs.map(function (r) { var w = e.sig(r); return w ? { y: r.y, gz: r.gz, why: w, fit: r.fit, cls: clsOf(r) } : null; }).filter(Boolean);
      // 재물 '큰돈·기회'는 계기가 없어도 재물 순위 1·2위(조심 아님)인 해를 함께 올린다(순위 1위 해가 사건표에서 빠지지 않게)
      if (e.id === 'big' && rk) rk.slice(0, 2).forEach(function (r) { if (topFlow(r.y) && !hits.some(function (h) { return h.y === r.y; })) { var row = rs.filter(function (q) { return q.y === r.y; })[0]; if (row) hits.push({ y: r.y, gz: row.gz, why: '재물 흐름 순위 ' + (flowRank[r.y] + 1) + '위', fit: row.fit, cls: clsOf(row), byRank: true }); } });
      // 움직이기 좋은 해 먼저, 같은 등급이면 흐름 순위·이른 해 순 — 최대 4개를 해 순서로
      var ord = { go: 0, mixed: 1, prep: 2, slow: 3 }, fr = function (y) { return flowRank[y] != null ? flowRank[y] : 99; };
      var pick = e.rank ? hits.map(function (h) { var row = rs.filter(function (r) { return r.y === h.y; })[0]; return { h: h, s: e.rank(row) + (e.rankBonus ? (fr(h.y) < 3 ? e.rankBonus : 0) : 0) }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, e.n).map(function (x) { return x.h; }).sort(function (a, b) { return a.y - b.y; })
        : hits.slice().sort(function (a, b) { return (ord[a.cls] - ord[b.cls]) || (fr(a.y) - fr(b.y)) || (a.y - b.y); }).slice(0, 4).sort(function (a, b) { return a.y - b.y; });
      if (e.id === 'wed' && wy) pick = wy.map(function (w) { var row = rs.filter(function (r) { return r.y === w.y; })[0]; return row ? { y: row.y, gz: row.gz, why: (e.sig(row) || '결혼 인연이 들어오는 해') + (w.care ? ' · 골라 만나야 하는 해' : ''), fit: row.fit, cls: clsOf(row), verdict: true } : null; }).filter(Boolean);
      var name = kid && e.kidName ? e.kidName : senior && e.seniorName ? e.seniorName : e.name;
      return { id: e.id, name: name, years: pick, go: kid && e.kidGo ? e.kidGo : senior && e.seniorGo ? e.seniorGo : e.go, prep: kid && e.kidPrep ? e.kidPrep : senior && e.seniorPrep ? e.seniorPrep : e.prep };
    });
    var goY = {}; events.forEach(function (e) { e.years.forEach(function (x) { if (x.cls === 'go' || x.cls === 'mixed' || x.verdict) goY[x.y] = 1; }); });
    // 조심할 해: 이 주제 순위 상위(1~4위)인 해는 빼고(다른 장의 '움직일 해'와 같은 해를 '조심할 해'로 부르지 않게), 순위가 있으면 그래프 등급이 '좋음'인 해도 뺀다
    var c = CARE[topic], careYears = rs.filter(function (r) { return c.pick(r) && !goY[r.y] && !(flowRank[r.y] != null && flowRank[r.y] < 4) && gk(r.y) !== 'good'; }).sort(function (a, b) { return a.fit - b.fit; }).slice(0, 2).sort(function (a, b) { return a.y - b.y; }).map(function (r) { return { y: r.y, gz: r.gz, why: c.why }; });
    /* 2026-12-07 커리어 ④: 일은 08·12장 '가장 무거운 해'와 같은 계산 — 일 흐름 순위 5위 밖 '조심' 해를 순위 낮은 순으로, '가장'은 맨 아래 한 해에만 */
    if (topic === 'career' && rk && rk.length) { var cy = rk.slice().reverse().filter(function (r) { return flowRank[r.y] >= 4 && gk(r.y) === 'care' && !goY[r.y]; }).slice(0, 2).map(function (r, i) { var row = rs.filter(function (q) { return q.y === r.y; })[0]; return row ? { y: r.y, gz: row.gz, why: i ? '잘 안 풀리는 해' : c.why } : null; }).filter(Boolean); careYears = cy.sort(function (a, b) { return a.y - b.y; }); }
    var months = [];
    try { months = (RF && RF.rank ? RF.rank(M, ch, now, topic, 'month') : []).slice(0, 3).map(function (r) { return { y: r.y, m: r.m, label: r.y + '년 ' + r.m + '월' + (r.d ? ' ' + r.d + '일부터' : '') }; }).sort(function (a, b) { return a.y * 12 + a.m - (b.y * 12 + b.m); }); } catch (e) { months = []; }
    return { version: VERSION, topic: topic, kid: kid, senior: senior, events: events, care: { name: kid && c.kidName ? c.kidName : c.name, years: careYears, text: kid && c.kidText ? c.kidText : senior && c.seniorText ? c.seniorText : c.text }, months: months, fit: fitLines(M, ch, topic, events, kid) };
  }
  // 적성 연결(특기·적성 모듈이 있을 때만)
  function fitLines(M, ch, topic, events, kid) {
    var out = {}, AC = R.AptChapters, AD = R.AptChaptersData, A = root.MantraAptitude, r = null, P = null;
    try { r = A ? A.build(M, ch) : null; } catch (e) { r = null; }
    try { P = M.careerProfile ? M.careerProfile(ch) : null; } catch (e) { P = null; }
    var subsBy = function (ids, n) { if (!r || !r.ok) return []; var all = []; Object.keys(r.details).forEach(function (f) { r.details[f].subs.forEach(function (s) { if (s.ok && ids.indexOf(s.id) >= 0) all.push(s); }); }); return all.sort(function (a, b) { return (b.score - a.score) || (a.id < b.id ? -1 : 1); }).slice(0, n); };
    var top1 = r && r.ok ? r.talents.filter(function (t) { return t.ok; }).sort(function (a, b) { return (b.score - a.score) || (a.id < b.id ? -1 : 1); })[0] : null;
    var cats = P && P.top && P.top.length ? (P.top[1] ? josa(P.top[0].name, '과', '와') + ' ' + P.top[1].name : P.top[0].name) : '';
    // 2026-12-07 커리어 판정 단일 출처: 지원할 곳·옮길 곳·내 일로 시작할 곳은 직업 추천(/job-weapon.js) TOP 직업으로(01장과 같은 판정)
    var JW = root.MantraJobWeapon, JF = null; try { JF = JW && JW.careerFrame ? JW.careerFrame(M, ch) : null; } catch (e) { JF = null; }
    if (JF && JF.top.length >= 2) cats = josa(JF.top[0], '과', '와') + ' ' + JF.top[1];
    var indJobs = JF ? JF.r.jobs.filter(function (x) { return x.job && x.job.env && x.job.env.org !== 'org'; }).map(function (x) { return x.name; }).slice(0, 2) : [];
    var pole = ''; try { if (P && P.workStyle) { var ks = M.CAREER_AXIS_KEYS || Object.keys(P.workStyle), best = null; ks.forEach(function (k) { var x = P.workStyle[k]; if (!x) return; var lean = Math.abs(x.value - 50); if (!best || lean > best.lean) best = { lean: lean, name: x.value >= 50 ? x.left : x.right }; }); pole = best ? best.name : ''; } } catch (e) { pole = ''; }
    events.forEach(function (e) {
      if (e.id === 'job' && cats && !kid) out.job = FIT.job.replace('{cats}', cats);
      if (e.id === 'job' && kid && cats) out.job = '진로를 고를 때는 직업 적성에서 앞선 ' + cats + ' 쪽을 먼저 체험해 보세요.';
      if (e.id === 'move' && cats && pole) out.move = FIT.move.replace('{cats}', cats).replace('{pole}', pole);
      if (e.id === 'up' && top1 && AD && AD.WORK && AD.WORK[top1.id]) out.up = FIT.up.replace('{weapon}', AD.WORK[top1.id].weapon);
      if (e.id === 'indep' && indJobs.length) { out.indep = FIT.indep.replace('{subs}', indJobs[1] ? josa(indJobs[0], '과', '와') + ' ' + indJobs[1] : indJobs[0]); return; }
      if (e.id === 'indep' && top1 && top1.types && AD && AD.SIDE) { var ty = top1.types.list.filter(function (x) { return x.id === top1.types.top; })[0], ss = subsBy(Object.keys(AD.SIDE), 2); if (ty && ss.length) out.indep = FIT.indep.replace('{type}', ty.name).replace('{subs}', (ss[1] ? josa(ss[0].name, '과', '와') + ' ' + ss[1].name : ss[0].name)); }
      if (e.id === 'meet' && AD && AD.MEET_IDS) { var ms = subsBy(AD.MEET_IDS, 2); if (ms.length) out.meet = FIT.meet.replace('{subs}', (ms[1] ? josa(ms[0].name, '과', '와') + ' ' + ms[1].name : ms[0].name)); }
      if (e.id === 'earn' && AD && AD.MONEY) { var es = subsBy(Object.keys(AD.MONEY), 2); if (es.length) out.earn = FIT.earn.replace('{subs}', (es[1] ? josa(es[0].name, '과', '와') + ' ' + es[1].name : es[0].name)); }
    });
    return out;
  }

  // ── 화면 ── 2026-12-06 읽기 쉽게: 사건마다 카드 한 장, 안에서 '움직이기 좋은 해(초록) → 결정은 천천히(노랑) → 준비할 해(회색)' 줄로 나눠
  //   해 숫자를 크게, 할 일을 바로 옆에. 조심할 해는 빨간 카드, 좋은 달은 날짜 칩.
  var G = '#5cc98f', RD = '#ea6b5f';
  var CSS = '.dp-tev .tev-ev{border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:12px 14px;margin:10px 0;background:rgba(255,255,255,.02)}.dp-tev .tev-ev h4{margin:0 0 8px;font-size:1.02rem}' +
    '.tev-g{border-left:4px solid #6b7690;border-radius:6px;padding:8px 10px;margin:6px 0;background:rgba(255,255,255,.03)}.tev-g.is-go{border-left-color:' + G + ';background:rgba(92,201,143,.08)}.tev-g.is-mixed{border-left-color:#e3b74f;background:rgba(227,183,79,.07)}.tev-g.is-care,.tev-g.is-slow{border-left-color:' + RD + ';background:rgba(234,107,95,.08)}' +
    '.tev-gh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-bottom:4px}.tev-tag{padding:2px 10px;border-radius:999px;font-size:.78rem;font-weight:800;background:rgba(255,255,255,.1);color:#cfd8e8}' +
    '.tev-g.is-go .tev-tag{background:' + G + ';color:#0b1a12}.tev-g.is-mixed .tev-tag{background:rgba(227,183,79,.22);color:#e3b74f}.tev-g.is-slow .tev-tag{background:rgba(234,107,95,.2);color:#ff8f84}.tev-g.is-care .tev-tag{background:' + RD + ';color:#1a0f0d}' +
    '.tev-yrs{font-size:1.08rem;font-weight:800;color:#f2f4f8}.tev-g.is-go .tev-yrs{color:#7fe0ab}.tev-g.is-care .tev-yrs{color:#ff8f84}' +
    '.tev-g p{margin:0;font-size:.95rem;line-height:1.65}.tev-why{display:block;margin-top:3px;font-size:.8rem;opacity:.7}.tev-fit{margin:8px 0 0;font-size:.88rem;line-height:1.6;opacity:.9}.tev-fit b{color:#7fe0ab}' +
    '.tev-mon{margin:12px 0 6px;padding:10px 12px;border:1px solid rgba(92,201,143,.35);border-radius:10px;background:rgba(92,201,143,.05)}.tev-mon h4{margin:0 0 6px;font-size:.95rem}.tev-mon ul{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}.tev-mon li{padding:4px 10px;border-radius:999px;background:rgba(92,201,143,.16);color:#bdf0d3;font-weight:700;font-size:.88rem}';
  function css() { return '<style>' + CSS + '</style>'; }   // 장마다 다시 그려지므로 블록에 함께 넣는다
  var TAGP = { go: '움직이기 좋은 해', mixed: '기회는 있고, 결정은 천천히', prep: '알아보고 준비할 해', slow: '조건 확인 후 천천히', care: '조심할 해' };
  function html(o) {
    if (!o) return '';
    var ys = function (l) { return l.map(function (x) { return x.y + '년'; }).join(' · '); };
    var whys = function (l) { var u = []; l.forEach(function (x) { if (u.indexOf(x.why) < 0) u.push(x.why); }); return u.join(' · '); };
    var grp = function (cls, l, txt) { return l.length ? '<div class="tev-g is-' + cls + '"><div class="tev-gh"><span class="tev-tag">' + esc(TAGP[cls]) + '</span><span class="tev-yrs">' + esc(ys(l)) + '</span></div><p>' + esc(txt) + '<span class="tev-why">왜 이 해일까: ' + esc(whys(l)) + '</span></p></div>' : ''; };
    var mixN = 0, evs = o.events.map(function (e) {
      var gos = e.years.filter(function (x) { return x.cls === 'go'; }), mixs = e.years.filter(function (x) { return x.cls === 'mixed'; }), preps = e.years.filter(function (x) { return x.cls === 'prep'; }), slows = e.years.filter(function (x) { return x.cls === 'slow'; });
      var mixTxt = mixs.length ? (mixN++ ? T.mixedAgain[(mixN - 2) % T.mixedAgain.length] : T.mixed[o.topic]) : '';   // 같은 장 안에서 같은 문장이 되풀이되지 않게 두 번째부터 짧게
      var body = !e.years.length ? '<p class="tev-do">' + esc(T.none[o.topic]) + '</p>' : grp('go', gos, e.go) + grp('mixed', mixs, mixTxt) + grp('prep', preps, e.prep) + grp('slow', slows, '기회는 오는데 여러 일이 겹쳐 힘든 해예요. 좋아 보여도 조건을 확인한 뒤 천천히 정하세요.');
      return '<div class="tev-ev"><h4>' + esc(e.name) + '</h4>' + body + (o.fit[e.id] ? '<p class="tev-fit"><b>나에게 맞는 쪽</b> — ' + esc(o.fit[e.id]) + '</p>' : '') + '</div>';
    }).join('');
    var care = o.care.years.length ? '<div class="tev-ev"><h4>' + esc(o.care.name) + '</h4>' + grp('care', o.care.years, o.care.text) + '</div>' : '';
    var mon = o.months.length ? '<div class="tev-mon"><h4>' + esc(o.topic === 'career' && o.kid ? T.monthsKid : o.topic === 'career' && o.senior ? T.monthsSenior : T.months[o.topic]) + '</h4><ul>' + o.months.map(function (m) { return '<li>' + esc(m.label) + '</li>'; }).join('') + '</ul></div>' : '';
    return css() + '<section class="dp-embed dp dp-tev"><div class="cap">' + esc(T.head[o.topic]) + '</div><p class="lead">' + esc('일마다 언제 움직이면 좋은지 해로 나눠 봤어요. 초록은 움직이기 좋은 해, 빨강은 조심할 해예요.') + '</p>' + evs + care + mon + '<p class="dp-mi">' + esc(T.note) + '</p></section>';
  }

  function block(H, topic) {
    if (!H || !H.M || !H.ch) return null;
    var o = null; try { o = build(H.M, H.ch, H.now || Date.now(), topic); } catch (e) { o = null; }
    return o ? html(o) : null;
  }
  var API = { VERSION: VERSION, build: build, block: block, html: html, rows: rows, EV: EV, CARE: CARE, T: T, FIT: FIT };
  R.TimingEvents = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
