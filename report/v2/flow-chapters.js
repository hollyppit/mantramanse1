/* 오행 흐름·격국 상세 풀이 챕터(2026-11-15) — 운명의 타임라인에 엔진 계산값만으로 만든 장 5개를 끼워 넣는다.
   · 종합풀이: '내 사주의 기운은 어떻게 흐를까?'(timeline_self_flow) · '내 사주의 뼈대, 격국과 주요 구조'(timeline_self_gyeok) — '나의 타고난 기질' 바로 뒤
   · 재물운·커리어운·인연운 심화: 그 주제에 맞춘 오행 흐름 장(timeline_wealth_flow · timeline_career_flow · timeline_love_flow) — 각 주제 첫 장 바로 뒤
   · 표시 전용: engine.js(M.natalFlow · M.elementFlow · ch.weights · ch.unified · ch.strength · ch.patterns)와 /gyeok-structure.js 결과만 읽는다.
     AI 호출·DB 문안·새 점수 없음. 운세 점수·용신·강약 산식은 건드리지 않는다(tests/flow-chapters-sim.cjs 가 검사).
   · 격국·구조만으로 직업·재물·성격·길흉을 단정하지 않는다(금지 표현 검사).
   · 공개 스위치: /api/luck-flags flowChapters(기본 꺼짐). 로컬·미리보기 주소에서는 ?mantraFlags=flowChapters 로 켠다.
   · 같은 방식의 앞선 장: reading-peak.js(내 인생의 전성기는 언제?) */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'flow-chapters-20261115-1';
  var EK = ['목', '화', '토', '금', '수'], EH = ['木', '火', '土', '金', '水'];
  var GW = ['자립심', '표현력', '돈 감각', '책임감', '생각하는 힘'], GT = ['비겁', '식상', '재성', '관성', '인성'];
  var IDS = { selfFlow: 'timeline_self_flow', selfGyeok: 'timeline_self_gyeok', wealth: 'timeline_wealth_flow', career: 'timeline_career_flow', love: 'timeline_love_flow' };
  var TITLES = { timeline_self_flow: '내 사주의 기운은 어떻게 흐를까?', timeline_self_gyeok: '내 사주의 뼈대, 격국과 주요 구조', timeline_wealth_flow: '돈의 기운은 어떻게 흐를까?', timeline_career_flow: '일의 기운은 어떻게 흐를까?', timeline_love_flow: '인연의 기운은 어떻게 흐를까?' };
  var TOPIC = { timeline_self_flow: 'self', timeline_self_gyeok: 'self', timeline_wealth_flow: 'wealth', timeline_career_flow: 'career', timeline_love_flow: 'love' };
  var BANNED = /반드시|무조건|성공합니다|실패합니다|망합니다|부자가 됩니다|대박|대길|대흉|운명입니다|확정|틀림없|이혼합니다|파산|사망|죽음/;

  // ───────── 공통 도구 ─────────
  // 조사는 괄호 앞 낱말을 기준으로 고른다: '돈·성과(목·木)' → '과' → '가'
  var bare = function (w) { var t = String(w).replace(/['"]+$/, ''); while (/\)\s*$/.test(t)) { var k = t.lastIndexOf('('); if (k < 0) break; t = t.slice(0, k); } return t; };
  var bat = function (w) { var t = bare(w).replace(/[^가-힣]+$/, ''), c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var rieul = function (w) { var t = bare(w).replace(/[^가-힣]+$/, ''), c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c % 28 === 8; };
  var J = {
    은: function (w) { return w + (bat(w) ? '은' : '는'); }, 이: function (w) { return w + (bat(w) ? '이' : '가'); }, 을: function (w) { return w + (bat(w) ? '을' : '를'); },
    과: function (w) { return w + (bat(w) ? '과' : '와'); }, 로: function (w) { return w + (bat(w) && !rieul(w) ? '으로' : '로'); }, 이라: function (w) { return w + (bat(w) ? '이라' : '라'); }, 예요: function (w) { return w + (bat(w) ? '이에요' : '예요'); },
  };
  function ctx(M, ch, name) {
    var dEl = M.stemEl(ch.pillars.day.s), pct = ch.weights.pct, G = ch.weights.groups, U = ch.unified || {}, roles = U.roles || {}, roleV = U.roleV || {};
    var elOf = function (g) { return (dEl + g) % 5; };
    var help = ch.strength && typeof ch.strength.help === 'number' ? ch.strength.help : G[0] + G[4];
    var now = Date.now(), cur = M.daeunAt(ch, now), nowY = new Date(now).getFullYear();
    var flows = ch.daeun.list.map(function (x) { var f = null; try { f = M.elementFlow(ch, x, 'daeun'); } catch (e) { } return { x: x, f: f, cur: x === cur, past: x.startYear + 9 < nowY }; });
    return {
      M: M, ch: ch, dEl: dEl, pct: pct, G: G, roles: roles, roleV: roleV, help: help, cur: cur, flows: flows, nowY: nowY, female: ch.gender === 'F',
      nm: String(name || '').trim().replace(/님$/, ''), elOf: elOf,
      gl: function (g) { var e = elOf(g); return GW[g] + '(' + EK[e] + '·' + EH[e] + ')'; },          // '돈·성과(목·木)'
      gp: function (g) { return Math.round(G[g]) + '%'; },
      ep: function (g) { var e = elOf(g); return EK[e] + '·' + EH[e]; },   // 본문용: 비율 숫자 없이(2026-12-09 규칙)
      glp: function (g) { var e = elOf(g); return GW[g] + '(' + EK[e] + '·' + EH[e] + ')'; },
      role: function (g) { return roles[elOf(g)] || ''; },
      need: function (g) { return (roleV[elOf(g)] || 0) > 0; }, heavy: function (g) { return (roleV[elOf(g)] || 0) < 0; },
    };
  }
  function who(C) { return C.nm ? C.nm + '님' : '당신'; }
  function age(x) { var a = Math.floor(x.startAge); return a + '~' + (a + 10) + '세'; }   // 전성기 장(reading-peak.js)과 같은 나이 표기
  function span(x) { return x.startYear + '~' + (x.startYear + 10) + '년'; }   // 2026-12-07 1장·순위 그래프 '(2045~2055년)'와 같은 표기
  // 대운 가운데 어떤 오행 묶음이 들어오는지(천간·지지 오행)
  function luckEls(M, x) { return [M.stemEl(x.s), M.BR_EL[x.b]]; }
  function brings(C, x, g) { return luckEls(C.M, x).indexOf(C.elOf(g)) >= 0; }
  // 아직 오지 않았거나 지금 지나는 대운(80세 미만)
  function ahead(C) { return C.flows.filter(function (r) { return !r.past && r.x.startAge < 80; }); }
  var VERDICT_PLAIN = { 순생: '하는 일이 술술 이어지는 시기', 통관: '막혔던 일이 풀리는 시기', 제압: '지나치던 것이 가라앉아 편해지는 시기', 보통: '큰 변화 없이 무난한 시기', 설기: '힘이 빠져 쉽게 지치는 시기', 막힘: '애써도 일이 제자리인 시기', 극: '하고 싶은 일이 자꾸 눌리는 시기', 엇갈림: '도움과 부담이 함께 오는 시기' };
  var ROLE_PLAIN = { 용신: '가장 필요한 것', 희신: '있으면 도움이 되는 것', 한신: '있어도 없어도 괜찮은 것', 기신: '많아지면 부담이 되는 것', 구신: '은근히 짐이 되는 것' };
  function roleName(r) { return ROLE_PLAIN[r] || r; }
  var GOOD_V = { 순생: 1, 통관: 1, 제압: 1 }, BAD_V = { 설기: 1, 막힘: 1, 극: 1 };
  function curLine(C) {
    var r = C.flows.filter(function (r) { return r.cur; })[0];
    if (!r || !r.f) return '';
    return '지금 지나는 ' + C.M.gzName(r.x) + ' 대운(' + span(r.x) + ')은 ' + (VERDICT_PLAIN[r.f.verdict] || r.f.verdict) + '예요.';
  }
  // 다음에 그 묶음(g)이 들어오는 대운 하나
  function nextWith(C, g) { return ahead(C).filter(function (r) { return !r.cur && brings(C, r.x, g); })[0] || null; }
  // 앞으로 12년 안에 그해 운(세운)이 그 묶음(g) 오행을 천간·지지로 실어 오는 해, 가까운 순으로 최대 k개
  function yearsWith(C, g, from, k) { var out = []; try { (C.M.seunRange(C.ch, from, from + 11) || []).forEach(function (y) { if (out.length < k && luckEls(C.M, y).indexOf(C.elOf(g)) >= 0) out.push(y); }); } catch (e) { } return out; }
  function curWith(C, g) { return C.flows.filter(function (r) { return r.cur && brings(C, r.x, g); })[0] || null; }
  function whenLine(C, g, what, label) {
    // 같은 기운의 시기가 여러 장에 나와도 문장이 같아지지 않게, 문장마다 이 장의 주제(what)를 넣는다
    var c = curWith(C, g), n = nextWith(C, g), L = label || C.gl(g), w = String(what).replace(/[이가]$/, '').replace(/ 쪽 [^ ]+$/, '');   // '돈·성과 쪽 결과' → '돈·성과' (뒤에 ' 쪽을'을 또 붙이므로 '쪽 … 쪽' 겹침 방지)
    // 2026-12-07 사용자 요청 "사용자 기준으로 너무 멀게 느껴지잖아. 대운보다 세운으로": 가까운 해(세운)를 먼저, 대운은 15년 안에 올 때만 덧붙인다
    var ys = yearsWith(C, g, C.nowY, 3).filter(function (y) { return !c || y.year <= (c.x.endYear || c.x.startYear + 9); }), yt = ys.length ? ys.map(function (y) { return y.year === C.nowY ? '올해 ' + y.year + '년(' + C.M.gzName(y) + ')' : y.year + '년(' + C.M.gzName(y) + ')'; }).join(' · ') : '', near = n && n.x.startYear - C.nowY <= 15;
    if (c && C._cur === c.x.startYear) return '이 시기에는 ' + J.을(L) + ' 쓸 일도 함께 들어와서, ' + what + ' 전보다 늘어요.' + (yt ? ' 가까이는 ' + J.이(yt) + ' 그런 해예요.' : '');
    if (c) C._cur = c.x.startYear;
    if (c) return '지금 대운(' + span(c.x) + ')이 바로 ' + J.을(L) + ' 실어 오는 때예요. ' + what + ' 전보다 눈에 띄게 늘어요.' + (yt ? ' 그중에서도 ' + J.이(yt) + ' 제일 크게 느껴질 해예요.' : '');
    if (yt) return w + ' 쪽이 한결 수월해지는 가까운 해는 ' + J.이(L) + ' 그해 운으로 들어오는 ' + J.예요(yt) + '.' + (near ? ' 10년 단위로는 ' + span(n.x) + '(' + age(n.x) + ')에 이 기운이 길게 들어와요.' : '');
    if (n) return w + ' 쪽이 한결 수월해지는 다음 시기는 ' + J.이(L) + ' 운에서 들어오는 ' + J.예요(span(n.x) + '(' + age(n.x) + ', ' + C.M.gzName(n.x) + ' 대운)') + '.';
    return w + ' 쪽은 앞으로 운이 크게 도와주는 때가 드물어요. 때를 기다리지 말고, 매일 하는 습관과 곁에 있는 사람으로 채우는 게 빨라요.';
  }
  // 화면의 존댓말 변환(polite-text.js)이 '모입니다'를 '모예요'로 바꾸는 일이 있어, 동사 '-이다'형은 미리 해요체로 넘긴다
  var VERB_YO = { 모입니다: '모여요', 트입니다: '트여요', 움직입니다: '움직여요', 쓰입니다: '쓰여요', 보입니다: '보여요' };
  // 격국 카드(gyeok-structure.js)는 만세력과 같이 쓰는 파일이라 '~습니다' 그대로 두고, 이 장에 옮길 때만 해요체로 바꾼다(2026-12-20)
  var END_YO = { 있습니다: '있어요', 없습니다: '없어요', 않습니다: '않아요', 좋습니다: '좋아요', 남습니다: '남아요', 했습니다: '했어요', 쉽습니다: '쉬워요', 어렵습니다: '어려워요', 자연스럽습니다: '자연스러워요', 합니다: '해요', 됩니다: '돼요', 봅니다: '봐요', 줍니다: '줘요', 큽니다: '커요', 씁니다: '써요', 바뀝니다: '바뀌어요', 바꿉니다: '바꿔요', 이룹니다: '이뤄요', 앞세웁니다: '앞세워요', 집니다: '져요', 납니다: '나요', 깁니다: '겨요', 힙니다: '혀요', 립니다: '려요' };
  var END_RE = new RegExp(Object.keys(END_YO).sort(function (a, b) { return b.length - a.length; }).join('|'), 'g');
  function yo(t) {
    // '월령의 식신이 중심이라 …'는 바로 앞 제목과 같은 말이고 쉬운 말 변환을 거치면 문장이 꼬여, 앞머리를 빼고 본론부터 말한다
    t = String(t).replace(/월령의 [가-힣]+(?:\([^()]*\))?[이가] 중심이라 /g, '').replace(/월령이 일간과 같은 기운이라/g, '태어난 달이 나와 같은 기운이라').replace(/월령이 일간의 가장 강한 자리\(양인\)라/g, '태어난 달이 내 힘을 가장 세게 밀어 주는 자리라').replace(/월령이 일간과 같은 오행의 다른 음양\(겁재\)이라/g, '태어난 달이 나와 닮은 경쟁자 같은 기운이라');
    return String(t).replace(/(모|트|움직|쓰|보)입니다/g, function (m) { return VERB_YO[m] || m; })
      .replace(/([가-힣]+(?:\([^()]*\))?)입니다/g, function (m, w) { return J.예요(w); }).replace(END_RE, function (m) { return END_YO[m]; });
  }
  function rows(core) { return Object.keys(core).filter(function (k) { return core[k]; }).map(function (k) { return { role: k, text: core[k] }; }); }
  function chapter(id, core, vd, M, ch) {
    if (core.why) { var wp = String(core.why).split('\n\n'); wp[0] = '이 사주: ' + wp[0]; core.why = wp.join('\n\n'); }   // reading-text basisGroup 이 '이 사주: ' 줄은 숫자가 있어도 남긴다
    Object.keys(core).forEach(function (k) { if (core[k]) core[k] = yo(core[k]); });
    return {
      id: id, base: id, title: TITLES[id], kind: 'life', editorialTopicId: TOPIC[id], editorialContractId: id, aiEnabled: false, readingSupplementary: true, readingDeferred: false,
      readingProvider: 'local-engine-luck', flowChapter: true, readingCore: core, readingParagraphs: rows(core), readingVisualData: vd,
      scenes: R.ReadingFlow ? R.ReadingFlow.scenes(core, id) : [],
    };
  }
  function clean(t) { return String(t || '').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim(); }
  function join(a) { return a.filter(Boolean).map(clean).join('\n\n'); }

  // ───────── 1. 종합풀이 · 오행 흐름 ─────────
  var BREAK_ADV = [
    '자립심을 적게 타고나서, 남의 기대에 맞추다 정작 내가 뭘 원하는지 놓쳐요. "다들 그렇게 하니까" 하고 정했다가 나중에 후회한 일도 꽤 있을 가능성이 커요.',
    '표현력을 적게 타고나서, 생각은 많은데 밖으로 꺼내는 건 늘 늦어요. 머릿속에서는 다 완성된 계획도 남들은 있는 줄을 모르니 도와줄 수가 없어요.',
    '돈 감각을 적게 타고나서, 애쓴 만큼 손에 남는 게 없어요. 일은 다 해 주고 돈 얘기는 "나중에" 하고 넘기다 보니, 받을 돈이 조금씩 새어 나가요.',
    '책임감을 적게 타고나서, 정해진 규칙이 없으면 시간과 돈을 그때그때 써 버려요. 마감이 있는 일은 해내는데, 마감이 없는 일은 몇 달째 그대로 남아 있어요.',
    '생각하는 힘을 적게 타고나서, 쉬거나 배울 틈도 없이 달리기만 해요. 그렇게 몇 달을 보내고 나면 몸은 지쳤는데 새로 배운 건 없어서 허탈해져요.',
  ];
  var GAP_DO = [
    '이번 주엔 남의 부탁 하나를 정중히 미루고, 그 시간에 내가 정한 일 하나를 끝까지 해 보세요.',
    '머릿속에만 있던 생각 하나를 오늘 세 줄로 적어 누군가에게 보여 주세요. 덜 다듬어졌어도 괜찮아요. 상대가 되묻는 걸 들어야 다음에 뭘 보탤지 알 수 있어요.',
    '이번 달에 끝낸 일 세 가지를 적고, 각각 받은 대가(돈·평가·기회)를 옆에 적어 보세요. 빈칸이 있으면 그 일부터 정산 얘기를 꺼내면 돼요.',
    '다음 주 일정에 마감 날짜 두 개부터 정해 적고, 나머지 일은 그 사이에 끼워 넣으세요.',
    '이번 주 일정에 쉬는 시간 하나, 배우는 시간 하나를 먼저 넣으세요. "시간 나면" 하려고 하면 다른 일이 먼저 들어와 버려요.',
  ];
  // 크게 막힌 곳이 없는 사주: 가장 많이 쓰는 기운을 지나치게 쓸 때의 그늘
  var TOP_RISK = [
    '크게 막힌 곳은 없는데, 자립심이 너무 세서 내 방식만 내세우다 도와줄 사람을 스스로 밀어내요.',
    '크게 막힌 곳은 없는데, 하고 싶은 게 많다 보니 벌여 놓은 일에 비해 끝낸 일이 적어요.',
    '크게 막힌 곳은 없는데, 돈과 결과를 쫓느라 밥 먹고 쉬는 걸 늘 뒤로 미뤄요.',
    '크게 막힌 곳은 없는데, 책임감이 너무 커서 거절을 못 하고 남의 일까지 떠안다 지쳐요.',
    '크게 막힌 곳은 없는데, 생각이 너무 많아서 준비만 길어지고 실행은 늘 다음 달로 밀려요.',
  ];
  var STRONG_USE = [
    '내 기준이 있고 버틸 줄 아는 건 진짜 강점이에요. 그 뚝심으로 눈에 보이는 걸 하나 만들어 내면 남들도 당신 실력을 바로 알아봐요.',
    '말하고 만들고 보여 주는 힘은 남들이 부러워하는 강점이에요. 거기에 값까지 매겨서 받기 시작하면, 좋아서 하던 일이 돈이 되는 일로 바뀌어요.',
    '결과를 끝까지 챙기는 현실 감각은 진짜 강점이에요. 거기에 번 돈을 지킬 규칙과 체력까지 챙기면 오래 벌 수 있어요.',
    '책임을 맡고 끝까지 버티는 힘은 아무나 가진 게 아니에요. 힘들 때 혼자 참지 않고 물어보고 도움을 청하면, 그 고생이 실력으로 남고 더 좋은 자리로 이어져요.',
    '뭐든 깊이 배우는 건 확실한 강점이에요. 배운 걸 작게라도 바로 써 보면 머리에만 있던 지식이 내 실력이 돼요.',
  ];
  function selfFlow(M, ch, name) {
    var C = ctx(M, ch, name), nf = M.natalFlow(ch), me = who(C);
    var order = [0, 1, 2, 3, 4].slice().sort(function (a, b) { return C.G[b] - C.G[a]; }), top = order[0], low = order[4];
    var dist = '내가 많이 타고난 것부터 적으면 ' + order.map(function (g) { return C.gl(g); }).join(', ') + ' 순서예요.';
    var title = me + '의 사주를 한마디로 하면, ' + nf.headline + '.';
    var items = nf.items.map(function (x) { return String(x.plain || '').replace(/, \d+(\.\d+)?%\)/g, ')').replace(/\s?\d+(\.\d+)?%로 /g, ' ').replace(/내 힘(?=\()/g, '자립심').replace(/표현·재능(?=\()/g, '표현력').replace(/일·책임(?=\()/g, '책임감').replace(/배움·도움(?=\()/g, '생각하는 힘').replace(/돈·성과(\([^)]*\))(가|는|를|와|로)?(?=[ ,.]|$)/g, function (_, p, j) { return '돈 감각' + p + ({ 가: '이', 는: '은', 를: '을', 와: '과', 로: '으로' }[j] || ''); }); }).slice(0, 3);   // 엔진 문장의 옛 힘 이름 → 다섯 힘 이름(같은 카드 안에서 한 이름으로)   // 본문엔 비율 숫자 없이(2026-12-09 규칙)
    var luckRows = ahead(C).filter(function (r) { return r.f; });
    var goodN = luckRows.filter(function (r) { return GOOD_V[r.f.verdict]; }), badN = luckRows.filter(function (r) { return BAD_V[r.f.verdict]; });
    var lifeLine = luckRows.length ? '지금부터 10년씩 ' + luckRows.length + '번을 놓고 보면, 일이 술술 풀리는 시기가 ' + goodN.length + '번, 지치거나 제자리걸음인 시기가 ' + badN.length + '번이에요.' + (!goodN.length && !badN.length ? ' 크게 튀는 때 없이 고르게 가요.' : '') + (goodN.length ? ' 잘 풀리는 시기는 ' + goodN.map(function (r) { return span(r.x) + '(' + age(r.x) + ')'; }).join(', ') + '이에요.' : '') : '';
    var goodChips = nf.chips.filter(function (c) { return c.good && c.plain; }), badChips = nf.chips.filter(function (c) { return !c.good && c.plain; });
    var brk = nf.items.filter(function (x) { return x.kind === 'break'; })[0], lowG = brk ? null : low;
    var missingG = [0, 1, 2, 3, 4].filter(function (g) { return C.G[g] < 5 && g !== 0; })[0];
    var fixG = missingG != null ? missingG : (brk ? null : null);
    var core = {
      title: title,
      reality: join([dist, items[0], items[1], items[2]]),
      strength: join([STRONG_USE[top], goodChips.length ? '힘든 일을 내 실력으로 바꾸는 재주도 있어요. ' + goodChips.map(function (c) { return c.plain + '.'; }).join(' ') + ' 그래서 힘든 일이 와도 그냥 당하고만 있지 않아요.' : (nf.verdict === '한 바퀴 순환' ? '다섯 기운을 빠짐없이 타고난 것도 진짜 복이에요. 한 가지 방법이 안 통해도 다른 방법을 금방 찾아내요.' : '')]),
      risk: join([badChips.length ? '솔직히 걸리는 점도 있어요. ' + badChips.map(function (c) { return c.plain + '.'; }).join(' ') + ' 늘 그런 건 아니지만, 운까지 겹치는 때엔 유난히 피곤하고 예민해질 거예요.' : '', missingG != null ? BREAK_ADV[missingG] : C.G[low] < 12 ? BREAK_ADV[low] : '']) || TOP_RISK[top],
      reinforce: join([lifeLine, curLine(C), fixG != null ? whenLine(C, fixG, '비어 있던 ' + GW[fixG] + ' 쪽 일이') : '']),
      practice: missingG != null ? GAP_DO[missingG] : C.G[low] < 12 ? GAP_DO[low] : '이번 주 제일 많이 쓴 힘(' + GW[top] + ')으로 해낸 일이 뭐가 있는지 적어 보세요. 떠오르는 게 없다면 다음 주에 끝낼 일 하나만 정하면 돼요.',
      why: join(['오행 비율(월령 가중): ' + C.pct.map(function (v, e) { return EK[e] + ' ' + Math.round(v) + '%'; }).join(' · ') + '. 일간 ' + EK[C.dEl] + '(' + EH[C.dEl] + ') 기준으로 다섯 기운을 비겁·식상·재성·관성·인성으로 바꿔 읽었어요.',
        '원국 흐름 판정: ' + nf.verdict + ' — ' + nf.items.map(function (x) { return x.text; }).join(' / ').replace(/([^.!?])$/, '$1.'),
        nf.chips.length ? '사주 패턴: ' + nf.chips.map(function (c) { return c.name + '(' + c.basis + ')'; }).join(' / ') : '',
        '대운별 오행 흐름은 운세 점수와는 따로 보는 참고값이에요.']),
    };
    return chapter(IDS.selfFlow, core, { name: C.nm, flowVerdict: nf.verdict, flowTop: top }, M, ch);
  }

  // ───────── 2. 종합풀이 · 격국과 주요 구조 ─────────
  var EST_PLAIN = { firm: '조건도 뚜렷하게 갖췄어요', weak: '조건은 조금 약한 편이에요', multi: '후보가 둘 이상이라 대표 하나를 골랐어요', hold: '근거가 부족해 판정을 미뤄 둬요' };
  var STAB_PLAIN = { seong: '받쳐 주는 기운이 함께 있어서 타고난 장점을 꾸준히 쓰는 편이에요', rescued: '흔들리는 일이 생겨도 막아 주는 기운이 있어서 결국 버텨 내요', plain: '특별히 돕는 것도 흔드는 것도 없어서 무난해요', pa: '흔들릴 때 막아 줄 기운이 약해서, 잘하다가도 한 번씩 크게 휘청여요', hold: '얼마나 안정적인지는 판단을 미뤄 둬요' };
  var PRACTICE_STAB = {
    seong: '타고난 장점을 꾸준히 쓸 수 있는 사주이니, 나를 알아주는 곳을 하나 골라 오래 있으세요. 자주 옮기면 그때마다 처음부터 다시 보여 줘야 해서 장점이 쌓이지 않아요.',
    rescued: '말다툼이든 과로든, 내가 자주 무너지는 순간을 하나만 적어 보세요. 미리 알고 있으면 그때가 왔을 때 참지 않고 바로 쉬거나 도와 달라고 할 수 있어요.',
    plain: '좋은 때가 오면 장점이 더 잘 드러나지만, 그때까지 기다리기만 하면 보여 줄 게 없어요. 지금 할 수 있는 작은 일부터 하나씩 해 두세요.',
    pa: '비슷한 일로 자꾸 무너지는지 한 달만 적어 보세요. 같은 장면이 세 번 나오면 그 일을 하기 전에 쉬는 시간을 하나 넣으세요. 지친 채로 시작하지만 않아도 휘청이는 일이 줄어요.',
    hold: '격국 이름이 안 정해졌다고 아쉬워할 필요 없어요. 내가 자꾸 되풀이하는 행동 하나를 적어 보면, 어떤 이름보다 나를 정확하게 알 수 있어요.',
  };
  function selfGyeok(M, ch, name) {
    var GS = root.MantraGyeokStructure; if (!GS) return null;
    var C = ctx(M, ch, name), g = GS.analyze(M, ch), rep = g.rep, j = g.jeong, sum = g.summary, me = who(C), nf = M.natalFlow(ch);
    var title = rep.type === 'special' ? me + ' 사주의 뼈대는 \'' + rep.name + '\'' + (bat(rep.name) ? '이에요' : '예요') + '. 기운이 한쪽으로 크게 몰려 있어서, 이것저것 하기보다 하나를 밀고 갈 때 잘돼요.'
      : rep.type === 'hold' ? me + ' 사주는 격국을 하나로 정하기 어려워요. 억지로 이름을 붙이지 않고 판정을 미뤄 뒀어요.'
        : me + ' 사주의 뼈대는 \'' + rep.name + '\'' + (bat(rep.name) ? '이에요' : '예요') + '. ' + rep.easy.replace(/구조입니다\.$/, '구조예요.');
    var est = rep.type === 'jeong' ? '태어난 달에서 ' + J.이(j.name) + ' 잡히고, ' + (EST_PLAIN[rep.establish] || '') + '. ' + (STAB_PLAIN[rep.stability] || '') + '.' : rep.type === 'special' ? rep.relation : (j.reasons[0] || '');
    var majors = g.major.map(function (o) { return o.name + ' — ' + o.txt.easy + ' ' + o.txt.act; });
    var said = g.major.map(function (o) { return o.name; }).concat([rep.name]);
    var pat = nf.chips.filter(function (c) { return c.plain && said.indexOf(c.name) < 0 && !sum.body.some(function (t) { return t.indexOf(c.name) >= 0; }); });
    var core = {
      title: title,
      reality: join([est, rep.txt && rep.txt.act ? rep.txt.act : '', sum.body.slice(1).join(' ')]),
      strength: join(sum.good.map(function (t) { return t; })),
      risk: join(sum.care.concat(['격국은 사주를 보는 여러 방법 가운데 하나예요. 이것만으로 직업이나 돈, 인생의 좋고 나쁨을 정하지 않아요.'])),
      reinforce: join([majors.length ? '격국 말고도 이 사주에서 눈에 띄는 것이 ' + g.major.length + '가지예요.' : '격국 말고 따로 눈에 띄는 건 없어요. 위의 내용만 알아 두면 충분해요.']
        .concat(majors).concat(pat.length ? ['그 밖에 이런 것도 있어요: ' + pat.map(function (c) { return c.name + '(' + c.plain + ')'; }).join(', ') + '.'] : [])),
      practice: PRACTICE_STAB[rep.type === 'special' ? 'seong' : rep.type === 'hold' ? 'hold' : (rep.stability || 'plain')] || PRACTICE_STAB.plain,
      why: join(['대표 격국 ' + rep.name + (rep.establishLabel ? '(' + rep.establishLabel + (rep.stabilityLabel ? ' · ' + rep.stabilityLabel : '') + ')' : '') + ' · 나를 돕는 힘 ' + Math.round(C.help) + '% — ' + (rep.why || []).join(' / '), rep.type === 'special' ? '특수격 우선: ' + rep.relation : '', g.special.possible ? g.special.possible.name + '은 조건이 다 갖춰지지 않아(' + g.special.possible.statusLabel + ') 특수격으로 정하지 않았어요.' : '',
        g.major.length ? '주요 구조 성립 근거: ' + g.major.map(function (o) { return o.name + ' [' + o.why.filter(function (w) { return /^충족/.test(w); }).join(', ') + ']'; }).join(' / ') : '', (g.caveats || []).join(' '), g.disclaimer]),
    };
    return chapter(IDS.selfGyeok, core, { name: C.nm, gyeok: rep.name, gyeokType: rep.type, gyeokMajor: g.major.map(function (o) { return o.name; }) }, M, ch);
  }

  // ───────── 3. 재물운 심화 · 돈의 기운 흐름 ─────────
  function wealthFlow(M, ch, name) {
    var C = ctx(M, ch, name), me = who(C), s = C.G[1], w = C.G[2], o = C.G[3], b = C.G[0], weak = C.help < 40, on = function (v) { return v >= 8; };
    var chain, title;
    if (on(s) && on(w)) { chain = '표현력과 돈 감각을 둘 다 타고나서, 내가 만든 것이나 할 줄 아는 일을 남이 돈 주고 사 가요. 명리에서는 이것을 식상생재(食傷生財)라고 불러요.'; title = me + '은 내가 만든 것을 돈으로 바꿀 줄 아는 복을 타고났어요.'; }
    else if (on(s) && !on(w)) { chain = '표현력은 있는데 돈 감각이 약해서, 일은 잘해 놓고 돈 얘기를 꺼낼 때 번번이 손해를 봐요.'; title = me + '은 재주는 있는데 값을 못 받는 사람이에요. 공짜로 해 준 일, 올해만 몇 번이에요?'; }
    else if (!on(s) && on(w)) { chain = '돈 감각은 있는데 표현력이 약해서, 돈 될 일은 눈에 잘 보여도 내 손으로 꾸준히 만들어 내는 건 힘들어요.'; title = me + '은 돈 냄새는 잘 맡는데, 그 돈을 직접 만들어 내는 손이 느려요.'; }
    else { chain = '표현력과 돈 감각이 둘 다 적은 편이라, 재주를 팔아서 벌기보다 직장이나 자격증, 아는 사람을 통해 돈이 들어와요.'; title = me + '의 돈은 재능보다 자리와 사람을 거쳐 들어와요. 혼자 애쓰는 것보다 어디에서 누구와 일하느냐가 더 중요해요.'; }
    var keep = on(w) ? (on(o) ? '들어온 돈은 책임감이 지켜 줘요. 번 돈이 신용과 자리로 이어지는 사주라(재생관·財生官), 규칙을 정해 둘수록 돈이 덜 새요.' : '그런데 들어온 돈을 지키는 건 서툴러서, 그냥 통장에 두면 어디에 썼는지도 모르게 없어져요.') : '';
    var compete = on(w) && b >= 30 ? '내 돈을 나눠 달라는 사람이 자꾸 생겨요(군겁쟁재·群劫爭財). 동업이나 공동 투자를 하거나 돈을 빌려줄 땐 누가 얼마인지 먼저 글로 적어 두세요.' : '';
    var heavy = w >= 35 && weak ? '돈 될 일은 많은데 그걸 다 감당할 체력이 모자라요(재다신약·財多身弱). 들어오는 대로 다 받으면 몸이 먼저 지치니, 감당할 만큼만 잡아야 오래 벌어요.' : '';
    var role = C.role(2), roleLine = role ? '이 사주에서 돈은 ' + roleName(role) + '이에요. ' + (C.need(2) ? '그래서 돈 버는 일로 바쁠 때 오히려 몸도 마음도 편해져요.' : C.heavy(2) ? '그래서 돈을 더 벌 때일수록 잠자는 시간부터 지켜야 해요.' : '그래서 얼마나 버느냐보다 어떻게 쓰느냐가 더 중요해요.') : '';
    var core = {
      title: title,
      reality: join([chain, keep]),
      strength: join([on(s) && on(w) ? '만든 것에 바로 값을 붙일 줄 아는 게 진짜 장점이에요. 글이든 물건이든 손에 잡히는 걸 많이 내놓을수록 돈이 들어올 곳도 늘어요.' : on(s) ? '남들이 돈 내고 배울 만한 재주가 이미 있으니, 지금부터 값만 매기면 돼요.' : on(w) ? '어디서 돈이 되는지 알아보는 현실 감각은 큰 장점이에요. 거기에 꾸준히 만드는 습관만 붙이면 돈 들어올 데가 늘어요.' : '사람들이 믿고 일을 맡긴다는 게 당신의 밑천이에요. 약속을 잘 지킬수록 "그 사람한테 맡겨 봐"라는 소개가 늘고, 그게 돈으로 이어져요.', roleLine]),
      risk: join([compete, heavy, !on(o) && on(w) ? '저축 규칙이 없으면 많이 번 달에도 번 만큼 그대로 써 버려요. 월급날 다음 주에 잔고 보고 놀란 적 있지 않나요?' : '', !on(w) && on(s) ? '일을 해 주고 "좋은 일 했다"로 끝내면서 청구를 미루는 습관 때문에, 받을 수 있던 돈을 제일 많이 놓쳐요.' : '']) || '돈이 크게 막히는 사주는 아니니, 힘든 시기에만 쓰는 돈을 먼저 줄이면 돼요.',
      reinforce: join([whenLine(C, 2, '돈 버는 쪽 결과가'), !on(1) ? whenLine(C, 1, '내 재주를 꺼내 돈으로 바꾸는 일이') : '']),
      practice: on(s) && !on(w) ? '최근 공짜로 해 준 일 하나를 떠올리고, 다음에 같은 부탁이 오면 얼마를 받을지 지금 정해 두세요.' : !on(s) && on(w) ? '돈이 되는 일 하나를 골라, 매주 같은 요일에 조금씩 해 보세요.' : on(w) && !on(o) ? '월급날 바로 빠져나가는 저축 자동이체부터 하나 걸어 두세요. "남으면 저축"하려던 달에는 한 번도 남은 적이 없잖아요.' : '지난달 들어온 돈이 어디서 왔는지(재능·자리·사람) 세 칸으로 나눠 적고, 가장 큰 칸부터 시간을 더 써 보세요.',
      why: join(['십성 묶음 비율: ' + [0, 1, 2, 3, 4].map(function (g) { return GT[g] + ' ' + C.gp(g); }).join(' · ') + ', 나를 돕는 힘 ' + Math.round(C.help) + '%.', '돈의 흐름은 식상(재능) → 재성(돈) → 관성(지키는 울타리)의 생(生) 사슬과, 비겁이 재성을 누르는 극(剋) 관계로 읽었어요. 8% 이상을 \'있음\'으로 봤어요.', '대운 시기는 그 대운의 천간·지지 오행에 재성 오행(' + EK[C.elOf(2)] + ')이 들어오는지로 골랐어요. 운세 점수와는 따로 보는 참고값이에요.']),
    };
    return chapter(IDS.wealth, core, { name: C.nm }, M, ch);
  }

  // ───────── 4. 커리어운 심화 · 일의 기운 흐름 ─────────
  function careerFlow(M, ch, name) {
    var C = ctx(M, ch, name), me = who(C), s = C.G[1], w = C.G[2], o = C.G[3], i = C.G[4], b = C.G[0], on = function (v) { return v >= 8; }, pats = (root.MantraTenGodRoles && root.MantraTenGodRoles.agreePatterns ? root.MantraTenGodRoles.agreePatterns(root.Manse, ch) : (ch.patterns && ch.patterns.list || [])).map(function (x) { return x.name; });   /* 십성 작용 판정과 맞춤 */
    var type, title, scene;
    if (on(o) && on(i)) { type = 'org'; title = me + '은 책임을 맡을수록 실력이 느는 사람이에요.'; scene = '책임감과 생각하는 힘을 둘 다 타고나서, 힘든 일을 맡아도 배우면서 해내요. 특히 회사처럼 할 일이 정해진 곳에서는 그 고생이 그대로 실력과 경력이 돼요.'; }
    else if (on(s) && on(w) && s + w >= o + i) { type = 'make'; title = me + '은 말보다 결과물로 증명하는 사람이에요.'; scene = '표현력과 돈 감각이 좋아서, 자리만 지키는 일보다 내가 만든 것으로 평가받는 일이 맞아요. 전문직이나 프리랜서, 내 사업, 성과급이 있는 일이 여기에 들어가요.'; }
    else if (on(o) && !on(i)) { type = 'press'; title = me + '은 다 떠안고 혼자 버티다 지치는 타입이에요.'; scene = '책임감은 큰데 배우고 기댈 틈이 없어요. 맡은 일은 다 해내지만, 힘들다는 말을 안 해서 아무도 당신이 지친 걸 몰라요.'; }
    else if (on(s) && !on(o)) { type = 'free'; title = me + '은 남이 정한 틀 안에선 숨이 막히는 사람이에요.'; scene = '표현력은 뚜렷한데 시키는 대로 하는 건 힘들어해서, 방법을 내가 정할 수 있는 일에서 집중이 잘돼요.'; }
    else if (b >= 30) { type = 'self'; title = me + '은 시키는 일보다 내가 정한 일에서 힘이 나는 사람이에요.'; scene = '자립심이 커서 내 기준이 뚜렷하다 보니, 혼자 맡거나 팀을 이끌 때 일을 잘해요. 그렇게 정한 일을 눈에 보이는 결과로 만들어 내면 인정도 빨리 받아요.'; }
    else { type = 'learn'; title = me + '은 배운 걸 쌓아서 밥값을 만드는 사람이에요.'; scene = '한 가지가 튀기보다 여러 면을 고르게 타고나서, 새로 배운 것을 하나씩 일에 붙이면서 할 수 있는 일을 넓혀 가요.'; }
    var sub = [];
    if (pats.indexOf('식신제살') >= 0) sub.push('어려운 일이 떨어지면 겁먹기보다 방법을 찾아내요(식신제살·食神制殺). 남들이 못 하겠다는 일에서 실력이 드러나요.');
    if (pats.indexOf('상관견관') >= 0) sub.push('할 말은 하는 성격이라 윗사람과 부딪히기 쉬워요(상관견관·傷官見官). 맞는 말을 하고도 말투 때문에 점수를 깎여요.');
    if (pats.indexOf('관살혼잡') >= 0) sub.push('대신 여기저기서 일을 시켜서(관살혼잡·官殺混雜), 상사가 둘인 것처럼 이 말 저 말에 맞추다 지치기 쉬워요.');
    var role = C.role(3), roleLine = role ? '이 사주에서 일과 책임은 ' + roleName(role) + '이에요. ' + (C.need(3) ? '그래서 책임질 일이 있을 때 오히려 덜 흔들려요.' : C.heavy(3) ? '그래서 일을 어디까지 맡을지 스스로 정해야 해요.' : '그래서 얼마나 많이 맡느냐보다 어떻게 해내느냐가 더 중요해요.') : '';
    var STR = { org: '규칙을 잘 지켜서 믿음을 얻는 게 진짜 장점이에요. 그래서 시험·자격·승진처럼 단계가 분명한 길에서 꾸준함이 빛나요.', make: '만들어 놓은 것과 실적이 남으니 나를 길게 설명할 필요가 없어요. 일을 구할 때도 그걸 보여 주는 게 이력서보다 빨라요.', press: '부담이 큰 자리에서도 끝까지 맡아 하는 책임감은 아무나 못 가져요.', free: '내 방식으로 문제를 푸는 창의성과 표현력은 진짜 무기예요.', self: '스스로 판단하고 밀고 가는 추진력은 확실한 장점이에요.', learn: '배운 걸 차곡차곡 쌓아 두는 사람이라, 시간이 갈수록 몸값이 올라요.' };
    var RISK = { org: '정해진 틀이 없는 곳에 가면 뭘 해야 할지 막막해져요. 이직하거나 독립할 때 할 일과 순서부터 정해 두지 않으면 몇 달을 헤매요.', make: '결과가 안 보이는 준비 기간을 못 견뎌서, 거의 다 해 놓고 중간에 그만두기도 해요. 그럴 땐 덜 된 것이라도 자주 꺼내 보이면 끝까지 가기가 쉬워요.', press: '배우지도 쉬지도 않고 버티면 같은 일을 해도 두 배로 피곤해요. 지친 채로 일하다 보면 실수가 늘어서, 그동안 잘해 온 일까지 제대로 인정받지 못해요.', free: '규칙이 촘촘한 조직에선 답답함이 결국 반발로 터져요. 회의 중에 표정 관리 안 된 적 있지 않나요?', self: '혼자 다 하려고 하면 동료는 자기를 못 믿는다고 느껴요. 그러면 정작 도움이 필요할 때 나서 주는 사람이 없어요.', learn: '배우기만 하고 안 써 보면 준비 기간만 길어져요. 수료증은 늘었는데 막상 일을 맡으면 자신이 없는 상태가 돼요.' };
    var PR = { org: '지금 하는 일에서 다음에 올라갈 자리를 하나 적고, 거기 가려면 필요한 것 세 가지를 써 보세요.', make: '최근 3개월 동안 만든 결과물 하나를 골라, 남에게 보여 줄 수 있는 한 장짜리로 정리해 보세요.', press: '이번 주 맡은 일 가운데 물어보면 빨라질 일 하나를 골라 실제로 물어보세요. 한 번 물어보면 당신이 바쁘다는 것도 자연스럽게 알릴 수 있어요.', free: '내가 방식을 정할 수 있는 일 하나를 골라, 이번 주에 처음부터 끝까지 내 방식대로 해 보세요.', self: '혼자 하던 일 하나를 골라 함께할 사람에게 넘겨 보세요. 내가 안 해도 잘 돌아가는 걸 한 번 보고 나면 다음 일은 더 쉽게 맡길 수 있어요.', learn: '최근 배운 것 하나를 이번 주 업무에 직접 써 보고, 무엇이 빨라졌는지 적어 두세요.' };
    var core = {
      title: title, reality: join([scene].concat(sub)),
      strength: join([STR[type], roleLine]), risk: join([RISK[type]]),
      reinforce: join([whenLine(C, 3, '책임·자리·평가 쪽 변화가'), type !== 'org' ? whenLine(C, 4, '배움과 자격, 도와주는 사람이') : whenLine(C, 1, '내 기술과 표현을 밖으로 꺼내는 일이')]),
      practice: PR[type],
      why: join(['십성 묶음 비율: ' + [0, 1, 2, 3, 4].map(function (g) { return GT[g] + ' ' + C.gp(g); }).join(' · ') + '.', '일의 흐름은 관성(책임) → 인성(배움) → 나(관인상생), 식상(재능) → 재성(성과), 비겁(독립)의 크기로 나눠 읽었어요. 8% 이상을 \'있음\'으로 봤어요.', pats.length ? '원국 패턴: ' + pats.join(' · ') : '', '대운 시기는 그 대운의 천간·지지 오행에 관성(' + EK[C.elOf(3)] + ')·인성(' + EK[C.elOf(4)] + ')·식상(' + EK[C.elOf(1)] + ') 오행이 들어오는지로 골랐어요. 직업을 정해 주는 판정이 아니에요.']),
    };
    return chapter(IDS.career, core, { name: C.nm, careerType: type }, M, ch);
  }

  // 배우자 기운이 옅은 사주: '이성운이 없다'로 읽히지 않게, 운에서 들어올 때 잡는 법까지 함께 말한다(2026-12-06)
  function thinLove(C, g) {
    var c = curWith(C, g), n = nextWith(C, g);
    var when = c ? '지금 10년(' + span(c.x) + ')이 바로 인연이 들어오는 때예요. 지금 만나는 사람을 가볍게 넘기지 마세요.' : n ? '인연이 크게 들어오는 10년은 ' + span(n.x) + '(' + age(n.x) + ')이에요. 그 사이에도 한 해씩 잠깐 들어오는 때가 있어요.' : '10년 내내 크게 들어오는 때는 드물어요. 그래서 한 해씩 잠깐 들어오는 때를 놓치지 않는 게 더 중요해요.';
    return '그래도 연애운이 없다는 뜻은 아니에요. 인연이 들어오는 때는 따로 있고, 평소 잠잠했던 만큼 그때는 더 크게 설레요. 언제인지 알아 두었다가 그 시기엔 모임에도 나가고 소개도 받아 보고, 마음이 가면 미루지 마세요. ' + when;
  }
  // ───────── 5. 인연운 심화 · 인연의 기운 흐름 ─────────
  function loveFlow(M, ch, name) {
    var C = ctx(M, ch, name), me = who(C), F = C.female, sg = F ? 3 : 2, on = function (v) { return v >= 8; }, sp = C.G[sg], b = C.G[0], s = C.G[1], i = C.G[4];
    var star = F ? '일·책임(관성)' : '돈·성과(재성)', starEl = C.elOf(sg), starName = '배우자 기운(' + EK[starEl] + '·' + EH[starEl] + ')';
    var dayB = ch.pillars.day.b, dayBEl = M.BR_EL[dayB], rel = (dayBEl - C.dEl + 5) % 5;
    var seat = ['친구처럼 편한 사람을 만나기 쉬운데, 둘 다 고집이 있어서 한번 싸우면 서로 안 져요.', '내가 더 좋아하고 더 챙겨 주는 쪽이 되기 쉬워요.', '설렘만으로는 오래 못 가요. 돈 관리와 살림을 같이 잘 꾸릴 수 있는 사람인지가 중요해요.', '책임감 있는 사람에게 끌리는데, 그만큼 상대가 정한 기준에 맞추느라 긴장할 때도 있어요.', '나를 보살펴 주고 마음 놓게 해 주는 사람을 만나기 쉬워요.'][rel];
    var flow, title;
    if (!F) {
      if (on(s) && on(sp)) { flow = '먼저 좋아한다고 말하면 상대도 마음을 여는 사주예요. 고맙다, 보고 싶다는 말을 자주 할수록 사이가 깊어져요.'; title = me + '의 인연은 좋아하는 마음을 표현한 만큼 깊어져요.'; }
      else if (on(sp)) { flow = '인연은 있는데 표현력이 약해서, 좋아하는 마음이 있어도 말로 꺼내는 건 늘 한 박자 늦어요.'; title = me + '은 좋아해도 티를 안 내다 놓치는 타입이에요.'; }
      else { flow = '타고난 배우자 기운은 적은 편이에요. ' + thinLove(C, sg); title = me + '의 인연은 때가 되면 한꺼번에 들어와요.'; }
    } else {
      if (on(sp) && on(i)) { flow = '만나는 사람에게서 배우는 게 많고, 상대가 나에게 거는 기대도 부담보다 응원으로 느껴져요.'; title = me + '은 나를 받쳐 주는 사람을 만나기 쉬워요.'; }
      else if (on(sp)) { flow = '인연은 뚜렷한데 상대 뜻에 끌려가기 쉬워요. 싫어할까 봐 하고 싶은 말을 삼키다 보면 내가 먼저 지쳐요.'; title = me + '은 상대에게 맞추다 나를 잃기 쉬운 타입이에요.'; }
      else { flow = '타고난 배우자 기운은 적은 편이에요. ' + thinLove(C, sg); title = me + '의 인연은 때가 되면 한꺼번에 들어와요.'; }
    }
    var compete = on(sp) && b >= 30 ? '자립심이 세서 연애할 때도 내 방식대로 하려고 해요. 같은 사람을 두고 누군가와 경쟁하게 되는 일도 생기기 쉬워요.' : '';
    var many = sp >= 35 ? '배우자 기운이 꽤 많아서 만날 사람도, 신경 쓸 일도 많은 편이에요. 다 챙기려다 보면 지치니 정말 소중한 사람 몇 명만 정해 두세요.' : '';
    var role = C.role(sg), roleLine = role ? '이 사주에서 배우자 기운은 ' + roleName(role) + '이에요. ' + (C.need(sg) ? '그래서 좋은 사람을 만나면 일도 생활도 같이 안정돼요.' : C.heavy(sg) ? (on(sp) ? '그래서 만나는 사람에게 내 시간과 힘을 다 쓰지 않는 게 중요해요.' : '평소엔 잠잠하다가, 인연이 몰리는 시기엔 사람에게 시간을 다 뺏기기 쉬워요. 그때는 천천히 만나세요.') : '그래서 몇 명을 만나느냐보다 어떻게 만나느냐가 더 중요해요.') : '';
    var core = {
      title: title, reality: join([flow, seat]),
      strength: join([F ? (on(i) ? '만나는 사람의 좋은 점을 금방 배우는 게 장점이에요.' : '상대가 뭘 중요하게 여기는지 알고 맞춰 주는 게 장점이에요.') : (on(s) ? '마음을 말과 행동으로 보여 주는 표현력, 이건 진짜 장점이에요.' : '쉽게 마음을 주지 않는 신중함이 장점이에요. 한번 정한 관계는 오래 지켜요.'), roleLine]),
      risk: join([compete, many, F && on(sp) && !on(i) ? '"난 아무거나 괜찮아"가 입버릇이 되면, 상대는 내가 뭘 원하는지 끝까지 몰라요.' : '', !F && on(sp) && !on(s) ? '말을 안 하면 상대는 당신이 관심 없는 줄 알아요. 오해가 쌓이기 전에 짧게라도 마음을 꺼내세요.' : '']) || '인연이 크게 막히는 사주는 아니니, 힘든 시기에 화난 김에 말하는 것만 조심하면 돼요.',
      reinforce: join([whenLine(C, sg, '새 인연이나 관계의 변화가', '배우자 기운(' + EK[starEl] + '·' + EH[starEl] + ')')]),
      practice: F ? (on(sp) && !on(i) ? '이번 주에 상대에게 맞춰 준 일 하나와 내가 원했던 것 하나를 나란히 적어 보고, 원했던 것을 한 번 말로 전해 보세요.' : '고마웠던 일 하나를 골라 상대에게 구체적으로 말해 보세요.') : (on(sp) && !on(s) ? '좋아하는 마음이나 고마움을 이번 주에 한 문장으로 직접 전해 보세요.' : '관계에서 내가 자주 하는 표현 하나를 떠올리고, 상대가 그것을 어떻게 받아들이는지 한 번 물어보세요.'),
      why: join(['배우자 기운은 전통 명리 기준으로 ' + (F ? '여성은 관성(나를 다스리는 기운)' : '남성은 재성(내가 다스리는 기운)') + '을 봤어요. 이 사주에서는 ' + EK[starEl] + '(' + EH[starEl] + ') 오행이고, 원국에서 차지하는 비율은 ' + C.gp(sg) + '예요.', '십성 묶음 비율: ' + [0, 1, 2, 3, 4].map(function (g) { return GT[g] + ' ' + C.gp(g); }).join(' · ') + '. 배우자 자리는 일지(' + M.BR[dayB] + ', 본기 오행 ' + EK[dayBEl] + ')로 봤어요.', '대운 시기는 그 대운의 천간·지지 오행에 배우자 기운 오행이 들어오는지로 골랐어요. 만남이나 결혼 시기를 정해 주는 판정이 아니에요.']),
    };
    return chapter(IDS.love, core, { name: C.nm, spouseStar: GT[sg] }, M, ch);
  }

  // ───────── 문서에 끼워 넣기 ─────────
  function buildAll(M, ch, name) {
    var out = {};
    [['selfFlow', selfFlow], ['selfGyeok', selfGyeok], ['wealth', wealthFlow], ['career', careerFlow], ['love', loveFlow]].forEach(function (p) { try { var c = p[1](M, ch, name); if (c) out[IDS[p[0]]] = c; } catch (e) { if (root.console) root.console.warn('flow-chapters', p[0], e && e.message); } });
    return out;
  }
  function idxOf(list, f) { for (var i = 0; i < list.length; i++) if (f(list[i])) return i; return -1; }
  function contract(c) { return c && (c.editorialContractId || c.id) || ''; }
  // 종합풀이: '나의 타고난 기질'(timeline_self_03 · c-char) 바로 뒤에 흐름 → 격국. 주제 장: 그 주제의 첫 장 바로 뒤
  function add(rep, sd, name, M, ch) {
    if (!rep || !rep.chapters || !M || !ch) return rep;
    if (rep.chapters.some(function (c) { return c.flowChapter; })) return rep;
    var made = buildAll(M, ch, name), list = rep.chapters.slice();
    function put(after, ids) {
      var i = idxOf(list, after); if (i < 0) return;
      var prev = list[i].id;   // 관리자 세계 순서로 다시 정렬돼도 이 장 바로 뒤에 붙도록(explore.js placeAfter)
      ids.forEach(function (id, k) { var c = made[id]; if (!c) return; c.act = list[i].act; c.placeAfter = prev; prev = c.id; list.splice(i + 1 + k, 0, c); });
    }
    put(function (c) { return contract(c) === 'timeline_self_03' || c.id === 'c-char'; }, [IDS.selfFlow, IDS.selfGyeok].filter(function (id) { return made[id]; }));
    put(function (c) { return c.editorialTopicId === 'wealth' && !c.flowChapter; }, [IDS.wealth]);
    put(function (c) { return c.editorialTopicId === 'career' && !c.flowChapter; }, [IDS.career]);
    put(function (c) { return c.editorialTopicId === 'love' && !c.flowChapter; }, [IDS.love]);
    list.forEach(function (c, j) { c.no = j + 1; });
    if (made[IDS.selfGyeok] && list.indexOf(made[IDS.selfGyeok]) >= 0) R.FlowChapters.on = true;
    return Object.assign({}, rep, { chapters: list });
  }

  // ───────── 공개 스위치 ─────────
  function localFlag() {
    try {
      var f = root.MANTRA_FLAGS; if (f && f.flowChapters === true) return true;
      var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\bflowChapters\b/.test(root.location.search || '');
    } catch (e) { }
    return false;
  }
  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    if (localFlag()) return (readyP = Promise.resolve(true));
    if (!root.fetch) return (readyP = Promise.resolve(false));
    var valid = function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); };
    var p = root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, valid) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; });
    return (readyP = Promise.resolve(p).then(function (d) { return !!(d && d.flowChapters === true); }).catch(function () { return false; }));
  }

  // 화면 시작을 오래 붙잡지 않는다: ms 안에 스위치 응답이 없으면 이 기기에 저장된 마지막 값(MantraLastGood)으로 정한다
  function readyWithin(ms) {
    var saved = function () { try { var d = root.MantraLastGood && root.MantraLastGood.saved('/api/luck-flags'); return !!(d && d.flowChapters === true); } catch (e) { return false; } };
    return Promise.race([ready(), new Promise(function (ok) { setTimeout(function () { ok(saved()); }, ms || 2500); })]);
  }
  if (root.document && root.fetch) { try { ready(); } catch (e) { } }   // 스크립트를 읽자마자 스위치를 받아 둔다

  R.FlowChapters = { VERSION: VERSION, IDS: IDS, TITLES: TITLES, BANNED: BANNED, buildAll: buildAll, add: add, ready: ready, readyWithin: readyWithin, localFlag: localFlag,
    selfFlow: selfFlow, selfGyeok: selfGyeok, wealthFlow: wealthFlow, careerFlow: careerFlow, loveFlow: loveFlow };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.FlowChapters;
})(typeof window !== 'undefined' ? window : globalThis);
