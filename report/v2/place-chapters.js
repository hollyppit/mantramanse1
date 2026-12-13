/* 주제별 장소·시기 장 (2026-12-13) — 상세풀이 각 주제 끝에 '이 소원에 맞는 명당·때'와 '이 목적에 맞는 사는 곳(직장터·사업장)·옮길 때' 2장씩.
   종합풀이: s1 나에게 맞는 소원성취 명당과 때 · s2 내 사주에 맞는 사는 곳과 옮길 때
   인연운:   l1 인연이 열리는 명당과 때       · l2 결혼해 가족과 잘 사는 동네와 옮길 때
   커리어:   c1 취업·이직 소원 명당과 때       · c2 일이 풀리는 직장터·사는 곳
   재물운:   w1 재물 소원 명당과 때           · w2 사업장·가게 자리 고르기
   · 사주 쪽 /wish-saju.js(소원별 필요 기운: 용신·희신·통관·조후 구분), 시기 /wish-timing.js(대운→세운→월운→일진),
     장소 풍수 /place-fengshui.js(산세·수세·좌향·현공), 명당 순위 /wish-spots.js, 거주지 /region-*.js·/place-timing.js 를 읽기만 한다. 엔진·DB 문안·점수 새로 만들지 않음.
   · 명당은 관리자가 출처와 함께 등록·게시한 곳(/api/wish-spots)만. 방향은 국토 중심(대전 근처) 기준(상세풀이엔 현재 거주지 입력이 없음).
   · 공개 스위치: /api/luck-flags placeChapters(기본 꺼짐). 로컬은 ?mantraFlags=placeChapters. 검사: tests/place-chapters-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'place-chapters-20261213';
  var EK = ['목', '화', '토', '금', '수'];
  var SPEC = [
    { id: 'timeline_self_p1', topic: 'self', kind: 'spot', wish: 'general', title: '나에게 맞는 소원성취 명당과 가기 좋은 때' },
    { id: 'timeline_self_p2', topic: 'self', kind: 'home', wish: 'general', title: '내 사주에 맞는 사는 곳과 옮기기 좋은 때' },
    { id: 'timeline_love_p1', topic: 'love', kind: 'spot', wish: 'love', title: '인연이 열리는 명당과 가기 좋은 때' },
    { id: 'timeline_love_p2', topic: 'love', kind: 'home', wish: 'family', title: '결혼해 가족과 잘 사는 동네와 옮기기 좋은 때' },
    { id: 'timeline_career_p1', topic: 'career', kind: 'spot', wish: 'job', title: '취업·이직 소원 명당과 가기 좋은 때' },
    { id: 'timeline_career_p2', topic: 'career', kind: 'home', wish: 'career', title: '일이 풀리는 직장터·사는 곳' },
    { id: 'timeline_wealth_p1', topic: 'wealth', kind: 'spot', wish: 'wealth', title: '재물 소원 명당과 가기 좋은 때' },
    { id: 'timeline_wealth_p2', topic: 'wealth', kind: 'home', wish: 'business', title: '사업장·가게 자리 고르기' }
  ];
  var IDS = SPEC.map(function (s) { return s.id; }), TITLES = {}; SPEC.forEach(function (s) { TITLES[s.id] = s.title; });
  var HOME_WORD = { general: '사는 곳', family: '가족과 살 동네', career: '직장터와 사는 곳', business: '사업장·가게 자리' };
  var BANNED = /반드시|무조건|확실히|틀림없|100%|보장합니다|예언|절대|운이 트입니다|운이 열립니다|망합니다|소원이 이루어집니다|부자가 됩니다/;
  var NOTE = '전통 명리(용신·희신·조후·십성)와 풍수(방위오행·형세·현공) 이론에 기댄 참고 정보예요. 장소에 가거나 옮긴다고 결과가 정해지지 않고, 실제 선택은 생활 조건(거리·비용·안전·가족 사정)을 먼저 보세요.';
  // 화면 소제목(읽는 사람 눈높이) — reading-text.js readingLabels · seal-topics.js readingSealLabels
  var LAB_SPOT = { reality: '이 소원에 필요한 기운', strength: '추천 명당', risk: '피할 때와 방향', reinforce: '함께 볼 만한 곳', practice: '언제 가면 좋을까' };
  var LAB_HOME = { reality: '어떤 땅이 맞을까', strength: '추천 지역', risk: '피할 때와 방향', reinforce: '더 볼 곳과 고르는 법', practice: '언제 옮기면 좋을까' };
  var HOOK = { timeline_self_p1: '소원마다 맞는 터가 따로 있어요. 내 소원을 들어줄 곳은 어디일까요?', timeline_self_p2: '오래 머무는 곳이 기운을 바꿔요. 내 사주에 맞는 동네는 어느 쪽일까요?',
    timeline_love_p1: '인연에도 길목이 있어요. 내 인연이 열리는 곳과 때는 언제일까요?', timeline_love_p2: '함께 사는 집터가 가정의 공기를 만들어요. 가족과 잘 살 동네는 어디일까요?',
    timeline_career_p1: '합격과 이직에도 때와 터가 있어요. 나에게 맞는 곳과 시기는 언제일까요?', timeline_career_p2: '일이 풀리는 방향이 따로 있어요. 나에게 맞는 직장터는 어느 쪽일까요?',
    timeline_wealth_p1: '돈이 모이는 기운은 장소에도 있어요. 내 재물 소원에 맞는 곳은 어디일까요?', timeline_wealth_p2: '가게 자리는 반은 운이에요. 내 사업장에 맞는 방향과 땅은 어디일까요?' };
  var EP = ['나무', '불', '흙', '쇠', '물'];   // 오행을 쉬운 말로(본문), 용어는 근거 칸에만
  var KIND_P = { 용신: '이 사주에 가장 필요한 기운', 희신: '가장 필요한 기운을 곁에서 돕는 기운', 통관: '부딪히는 두 기운 사이를 이어 주는 기운', 제화: '너무 센 기운을 누그러뜨리는 기운', 보강: '이 소원과 바로 이어지는 기운', 조후: '차고 더움을 맞춰 주는 기운' };
  var LINK = { general: '사주 전체의 균형', health: '몸과 마음의 균형', wealth: '돈을 다루는 힘', business: '일을 벌이는 힘과 돈을 다루는 힘', job: '직장과 자리를 얻는 힘', career: '책임과 자리를 키우는 힘', study: '배우고 합격하는 힘', create: '표현하고 만드는 힘', family: '집과 돌봄의 힘' };
  var CAUTION = { harsh: '바위가 가팔라 걸을 때 조심하세요.', windy: '바람이 센 곳이라 옷을 넉넉히 챙기세요.', banggung: '물이 등을 지고 빠져나가는 모양이라 머무르기보다 다녀오는 곳으로 좋아요.' };
  var FORM_N = { baesan: '뒤를 산이 받쳐 주는', imsu: '앞으로 물이 흐르는', jangpung: '양옆이 감싸 안아 바람이 잔잔한', open: '앞이 넓게 트인', hwanpo: '물이 감싸 안고 도는', spring: '샘과 약수가 솟는', maek: '큰 산줄기가 이어지는', ansan: '앞에 낮은 산이 마주 보는', namhyang: '남쪽을 보고 있어 볕이 잘 드는', recorded: '옛 기록에 명당으로 나오는', sacred: '오래전부터 기도하러 찾던' };
  var FORM_P = { baesan: '뒤를 산이 받쳐 줘요', imsu: '앞으로 물이 흘러요', jangpung: '양옆이 감싸 안아 바람이 잔잔해요', open: '앞이 넓게 트였어요', hwanpo: '물이 감싸 안고 돌아요', spring: '샘과 약수가 있어요', maek: '큰 산줄기가 이어지는 자리예요', ansan: '앞에 낮은 산이 마주 보고 있어요', namhyang: '남쪽을 보고 있어 볕이 잘 들어요', recorded: '옛 기록에 명당으로 나와요', sacred: '오래전부터 기도하러 찾던 곳이에요', harsh: '깎아지른 바위가 있어 걸음을 조심해요', windy: '바람이 센 편이에요', banggung: '물이 등을 지고 빠져나가는 모양이에요' };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var bat = function (w) { var t = String(w).replace(/\([^()]*\)\s*$/, '').replace(/[^가-힣]+$/, ''), c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var J = { 이: function (w) { return w + (bat(w) ? '이' : '가'); }, 은: function (w) { return w + (bat(w) ? '은' : '는'); }, 을: function (w) { return w + (bat(w) ? '을' : '를'); }, 과: function (w) { return w + (bat(w) ? '과' : '와'); }, 예요: function (w) { return w + (bat(w) ? '이에요' : '예요'); } };
  function yo(t) { return String(t).replace(/([가-힣A-Za-z0-9)]+)입니다\./g, function (m, w) { return w + (bat(w) ? '이에요.' : '예요.'); }).replace(/봅니다\./g, '봐요.').replace(/있습니다\./g, '있어요.').replace(/없습니다\./g, '없어요.').replace(/됩니다\./g, '돼요.').replace(/합니다\./g, '해요.').replace(/\.\./g, '.'); }
  function rows(core) { return Object.keys(core).filter(function (k) { return core[k]; }).map(function (k) { return { role: k, text: core[k] }; }); }
  // 모바일: 한 문단은 짧게(두세 문장), 문단 사이 빈 줄
  function para(a) { return a.filter(Boolean).map(function (t) { return String(t).replace(/[ \t]+/g, ' ').trim(); }).join('\n\n'); }
  function chapter(sp, core, vd) {
    Object.keys(core).forEach(function (k) { core[k] = yo(core[k]); });
    var lab = sp.kind === 'spot' ? LAB_SPOT : LAB_HOME;
    return { id: sp.id, base: sp.id, title: sp.title, kind: 'life', editorialTopicId: sp.topic, editorialContractId: sp.id, aiEnabled: false, readingSupplementary: true, readingDeferred: false,
      readingProvider: 'local-engine-luck', placeChapter: true, readingCore: core, readingParagraphs: rows(core), readingVisualData: vd, readingLabels: lab, readingSealLabels: Object.assign({ why: '근거 자세히' }, lab), readingHookLine: HOOK[sp.id],
      scenes: R.ReadingFlow ? R.ReadingFlow.scenes(core, sp.id) : [] };
  }
  var BASE = function () { var RG = root.MantraRegion; return { id: 'nation', name: '국토 중심(대전 근처)', lat: RG.REF.lat, lon: RG.REF.lon }; };
  function kst(ms) { var t = new Date(ms + 9 * 3600e3); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
  function ctx(M, ch, name, now) { now = now || Date.now(); return { M: M, ch: ch, now: now, ymd: kst(now), nm: String(name || '').trim().replace(/님$/, '') }; }
  function who(C) { return C.nm ? C.nm + '님' : '당신'; }
  function ep(e) { return EP[e] + ' 기운'; }
  // 날짜: '2027.5.6~6.5(입하 달)'·'2027.1.6(수) 길일' → '2027년 5월 6일~6월 5일'·'2027년 1월 6일(수)', 같은 해가 이어지면 해는 한 번만
  function fmtList(labels) {
    var lastY = null;
    return labels.map(function (l) {
      var m = /^(\d{4})\.(\d+)\.(\d+)(\([^)]*\))?(?:~(?:(\d{4})\.)?(\d+)\.(\d+))?/.exec(String(l)); if (!m) return String(l);
      var y = m[1], out = (y !== lastY ? y + '년 ' : '') + m[2] + '월 ' + m[3] + '일' + (m[4] && /^\([일월화수목금토]\)$/.test(m[4]) ? m[4] : '');
      if (m[6]) out += '~' + (m[5] && m[5] !== y ? m[5] + '년 ' : '') + m[6] + '월 ' + m[7] + '일';
      lastY = m[5] || y; return out;
    }).join(', ');
  }
  // 이어지는 달 구간은 하나로 합친다('5.6~6.5', '6.6~7.6' → '5.6~7.6')
  function mergeRanges(labels) {
    var R = [], P = function (y, m, d) { return Date.UTC(+y, +m - 1, +d); };
    labels.forEach(function (l) {
      var m = /^(\d{4})\.(\d+)\.(\d+)[^~]*~(?:(\d{4})\.)?(\d+)\.(\d+)/.exec(String(l)); if (!m) { R.push({ raw: l }); return; }
      var ey = m[4] || (+m[5] < +m[2] ? String(+m[1] + 1) : m[1]), a = P(m[1], m[2], m[3]), b = P(ey, m[5], m[6]), last = R[R.length - 1];
      if (last && last.b != null && a - last.b <= 86400000 * 1.5 && a > last.b) { last.b = b; last.ey = ey; last.em = m[5]; last.ed = m[6]; }
      else R.push({ a: a, b: b, sy: m[1], sm: m[2], sd: m[3], ey: ey, em: m[5], ed: m[6] });
    });
    return R.map(function (r) { return r.raw != null ? r.raw : r.sy + '.' + r.sm + '.' + r.sd + '~' + (r.ey !== r.sy ? r.ey + '.' : '') + r.em + '.' + r.ed; });
  }
  var GRADE_P = { 좋음: '좋은 편', 괜찮음: '괜찮은 편', 보통: '보통', 불리: '조금 버거운 편' };
  function verdict(r) { return r.good ? '힘이 돼요' : r.bad ? '조금 부담이에요' : '무난해요'; }
  function roleOfEl(an, e) {
    var n = an.needs.filter(function (x) { return x.el === e; })[0]; if (n) { var k = n.kinds.filter(function (q) { return q !== '조후'; })[0] || n.kinds[0]; return { good: true, word: KIND_P[k] || '필요한 기운' }; }
    if (an.avoid.some(function (a) { return a.el === e; })) return { bad: true, word: '이 사주에 부담이 되는 기운' };
    return { word: '무난한 기운' };
  }
  // 이 소원에 필요한 기운(사주 쪽) — 쉬운 말 본문, 용어는 근거 칸
  function needText(C, an, isHome) {
    var main = an.needs.filter(function (n) { return !(n.kinds.length === 1 && n.kinds[0] === '조후'); }), jo = an.needs.filter(function (n) { return n.kinds.indexOf('조후') >= 0; });
    var w = an.wish.id, nm = who(C), t = [];
    var lead = w === 'general' ? nm + '에게 힘이 되는 건 ' + main.slice(0, 2).map(function (n) { return EP[n.el]; }).join('과 ') + ' 기운이에요.' : nm + '이 ‘' + an.wish.name + '’을 바랄 때 힘이 되는 건 ' + main.slice(0, 2).map(function (n) { return EP[n.el]; }).join('과 ') + ' 기운이에요.';
    t.push(lead.replace(/불과 /, '불과 ').replace(/(나무|불|흙|쇠|물)과 /g, function (m, x) { return J.과(x) + ' '; }).replace(/님이 ‘/, '님이 ‘').replace(/([가-힣]+)을 바랄 때/, function (m, x) { return J.을(x) + ' 바랄 때'; }));
    var t0 = an.targets && an.targets[0], m0 = main[0];
    if (w !== 'general' && w !== 'health' && t0 && m0) {
      var link = w === 'love' ? (C.ch.gender === 'F' ? '남편이 될 인연' : '아내가 될 인연') : LINK[w] || '이 소원';
      t.push(J.은('‘' + an.wish.name + '’') + ' 사주에서 ' + link + '을 뜻하는 ' + ep(t0.el) + '과 이어져요. ' + (m0.el === t0.el ? '이 기운이 ' + nm + '에게 도움이 되는 쪽이라 그대로 키우는 곳을 골랐어요.' : '이 기운을 바로 키우기보다 ' + ep(m0.el) + '으로 받쳐 주는 편이 이 사주에 더 맞아서, 그런 곳을 골랐어요.'));
    } else if (m0) t.push(J.은(EP[m0.el] + ' 기운') + ' ' + KIND_P[m0.kinds[0]] + '이에요.');
    if (jo.length) t.push('몸과 마음의 온도도 따로 챙겨요. 이 사주는 ' + (C.ch.climate && C.ch.climate.temp > 0 ? '덥고 메마른' : C.ch.climate && C.ch.climate.temp < 0 ? '차가운' : C.ch.climate && C.ch.climate.hum > 0 ? '눅눅한' : '마른') + ' 쪽이라 ' + jo.map(function (n) { return EP[n.el]; }).join('·') + ' 기운이 곁들여지면 좋아요.');
    if (an.avoid.length) t.push('반대로 ' + an.avoid.map(function (a) { return EP[a.el]; }).join('·') + ' 기운이 센 ' + (isHome ? '곳은 오래 머무르기에' : '곳은 이번 소원에는') + ' 덜 맞아요. 모자란 기운을 다 채우기보다, 이 사주에 실제로 도움이 되는 기운만 골랐어요.');
    return t;
  }
  function basisText(an) {   // 근거 칸: 명리 용어 그대로
    var main = an.needs.filter(function (n) { return !(n.kinds.length === 1 && n.kinds[0] === '조후'); }), jo = an.needs.filter(function (n) { return n.kinds.indexOf('조후') >= 0; });
    var tg = (an.targets || []).filter(function (x) { return !x.helper; });
    return '명리 근거 — ' + (tg.length ? '소원 ‘' + an.wish.name + '’의 중심 십성: ' + tg.map(function (x) { return x.name + '(' + x.elK + ', ' + (x.role || '중립') + ')'; }).join('·') + '. ' : '') + '채울 기운: ' + main.map(function (n) { return n.elK + '(' + n.kinds.filter(function (k) { return k !== '조후'; }).join('·') + ')'; }).join(', ') + '.' + (jo.length ? ' 조후로 따로: ' + jo.map(function (n) { return n.elK; }).join('·') + '.' : '') + (an.avoid.length ? ' 더하지 않을 기운: ' + an.avoid.map(function (a) { return a.elK + '(' + a.role + ')'; }).join('·') + '.' : '') + (an.structures && an.structures.length ? ' 이어지는 흐름: ' + an.structures.map(function (q) { return q.name + ' ' + (q.statusK || q.status); }).join(', ') + '.' : '');
  }
  function planOf(C, an) { try { return root.MantraWishTiming.plan(C.M, C.ch, an, { now: C.now, ymd: C.ymd }); } catch (e) { return null; } }
  function timeText(p) {
    if (!p) return [];
    var d0 = p.daeun && p.daeun[0], y = p.years || [];
    return [(d0 ? '지금 10년 운(' + d0.startYear + '년부터)은 이 소원에 ' + (GRADE_P[d0.grade] || d0.grade) + '이고, ' : '') + (y[0] ? (y[1] && y[1].grade === y[0].grade ? '올해와 내년 모두 ' + (GRADE_P[y[0].grade] || y[0].grade) : '올해는 ' + (GRADE_P[y[0].grade] || y[0].grade) + (y[1] ? ', 내년은 ' + (GRADE_P[y[1].grade] || y[1].grade) : '')) + '이에요.' : ''),
      p.bestMonths.length ? '특히 좋은 때는 ' + fmtList(mergeRanges(p.bestMonths.map(function (m) { return m.label; }))) + '이에요.' : '앞으로 열두 달 안에는 뚜렷이 좋은 달이 없어요. 서두르기보다 준비하는 해로 써요.',
      p.bestDays.length ? '가까운 좋은 날은 ' + fmtList(p.bestDays.map(function (d) { return d.label; })) + '이에요.' : ''];
  }
  // 올해 방위 금기(삼살·오황) — 공간 엔진 그대로
  function yearTaboo(C) {
    var F = root.MantraFengshui; if (!F) return null;
    try { var Y = F.lichunYear(C.ymd[0], C.ymd[1], C.ymd[2]), o = F.overlay(null, Y, null), five = (o.cells.filter(function (c) { return c.yearStar === 5; })[0] || {}).dir; return { Y: Y, samsal: o.samsal && o.samsal.dir, five: five }; } catch (e) { return null; }
  }
  function tabooLine(tb, verb) {
    if (!tb) return '';
    var parts = []; if (tb.five) parts.push(tb.five + '쪽에 ‘오황’'); if (tb.samsal) parts.push(tb.samsal + '쪽에 ‘삼살’');
    return '다음 입춘(' + (tb.Y + 1) + '년 2월 4일 무렵)까지는 ' + parts.join(', ') + '이 들어요. 옛 풍수에서 그해 탈이 나기 쉽다고 보는 방향이라, 이쪽으로 ' + verb + ' 피하라고 해요.';
  }
  var NUM = ['①', '②', '③', '④', '⑤', '⑥'];
  // ── 명당 장 ──
  function spotCh(C, sp, spots) {
    var WS = root.MantraWishSpots, an = root.MantraWishSaju.analyze(C.M, C.ch, sp.wish), base = BASE(), plan = planOf(C, an);
    var r = WS.rank(C.M, C.ch, spots, base, sp.wish, {}), ok = r.items.filter(function (x) { return x.score >= 55; }), top = ok.slice(0, 3), more = ok.slice(3, 6);
    if (!top.length) return null;
    var tb = yearTaboo(C);
    var one = function (x, i) {
      var v = WS.visitWindows(base, x, plan, 2), pf = x.fengshui, E = EP.indexOf(EP[['목', '화', '토', '금', '수'].indexOf(x.element)]), pe = x.placeEl ? ['목', '화', '토', '금', '수'].indexOf(x.placeEl) : -1;
      var rd = roleOfEl(an, E), rp = pe >= 0 ? roleOfEl(an, pe) : null, shape = pf && pf.mountain ? pf.mountain.label.replace(/\(.*\)$/, '') : '';
      var thing = shape ? shape.replace(/봉우리$/, '봉우리') : '이곳 땅';
      var why = !rp ? x.direction + '쪽은 ' + ep(E) + '이라 이 소원에 ' + verdict(rd) + '.'
        : pe === E ? x.direction + '쪽 방향도, ' + thing + '도 ' + ep(E) + '이라 ' + (rd.good ? '이 소원에 힘이 되는 기운이 두 겹으로 실려요.' : '이 소원에 ' + verdict(rd) + '.')
        : rd.good && rp.good ? x.direction + '쪽 방향은 ' + EP[E] + ', ' + thing + '는 ' + J.이(EP[pe]) .replace(/[이가]$/, '') + ' 기운이라 둘 다 이 소원에 힘이 돼요.'
        : x.direction + '쪽 방향은 ' + ep(E) + '이라 ' + verdict(rd).replace(/요$/, '고').replace(/이에고$/, '이고') + ', ' + thing + '는 ' + ep(pe) + '이라 ' + verdict(rp) + '.';
      var p1 = NUM[i] + ' ' + x.name + (x.typeName && x.typeName !== '기타' ? '(' + x.typeName + ')' : '') + ' — ' + why;
      var fs_ = pf ? pf.form.concat(pf.water) : [], good = fs_.map(function (f) { return FORM_N[f.key]; }).filter(Boolean).slice(0, 2), warn = fs_.map(function (f) { return CAUTION[f.key]; }).filter(Boolean)[0];
      var feel = good.length ? [good.join(', ') + ' 곳이에요.'] : [];
      if (warn) feel.push(warn);
      var lore = (spots.filter(function (s) { return s.id === x.id; })[0] || {}).lore;
      var p2 = (feel.length ? feel.join(' ') + ' ' : '') + (lore ? lore + (/[.]$/.test(lore) ? ' ' : '. ') : '') + (v.length ? '가기 좋은 날은 ' + fmtList(v.map(function (q) { return q.label; })) + '이에요.' : '앞으로 두 달 안에는 이곳 방향과 맞는 날이 드물어요. 아래 좋은 달에 맞춰 보세요.');
      return p1 + '\n\n' + p2;
    };
    var hit = tb ? top.filter(function (x) { return x.direction === tb.five || x.direction === tb.samsal; }) : [];
    var core = {
      reality: para(needText(C, an, false)),
      strength: para(['출처를 확인해 등록한 명당 가운데, 내 사주와 장소의 기운이 잘 맞는 순서예요.'].concat(top.map(one))),
      reinforce: more.length ? para([more.map(function (x) { return x.name + '(' + x.direction + '쪽' + (x.typeName && x.typeName !== '기타' ? ' ' + x.typeName : '') + ')'; }).join(', ') + '도 이 소원과 잘 맞는 곳이에요.']) : '',
      practice: para(['내 운의 흐름(10년 운 → 올해 → 달 → 날)에서 이 소원에 맞는 때를 골랐어요.'].concat(timeText(plan))),
      risk: para([plan && plan.avoidMonths.length ? '이 소원은 ' + fmtList(mergeRanges(plan.avoidMonths.slice(0, 3))) + '에는 서두르지 말고 준비만 해 두세요.' : '',
        tabooLine(tb, '먼 길 떠나는 일은'), hit.length ? hit.map(function (x) { return x.name; }).join('·') + '은 이 방향이라, 가기 좋은 날을 입춘 뒤로 골랐어요.' : '']),
      why: para([basisText(an), '풍수 근거 — 방향은 국토 중심(대전 근처)에서 본 8방위오행이에요. 상세풀이에는 사는 곳 입력이 없어서예요. 만세력 ‘나의 운명 지도’에서 사는 곳을 고르면 내 집 기준으로 다시 볼 수 있어요.',
        '장소 근거 — 산 모양(오성)·물·형세는 출처 문장을 확인한 것만 썼고, 현공은 지금 9운(2024~2043)과 그해·그달 그 방향에 드는 별(오황·이흑 조심, 팔백·구자·일백 길)을 봤어요. 좌향은 출처가 있는 곳만, 운반은 좌향과 지은 해가 모두 확인된 곳만 계산했어요.',
        '순위 점수 — 방위 · 소원에 필요한 기운과의 맞춤 · 장소 기운 · 형세 · 분야 · 현공 · 거리를 합친 상대값이에요.', NOTE])
    };
    return chapter(sp, core, { wish: sp.wish, top: top.map(function (x) { return { id: x.id, name: x.name, score: x.score }; }) });
  }
  // ── 사는 곳·직장터·사업장 장 ──
  function terrainLine(an, id) {
    var T = root.MantraRegionTerrain, t = T && T.of ? T.of(id) : null; if (!t || !t.parts || !t.parts.length) return '';
    var lab = t.parts.map(function (p) { return p.label.replace(/\s*\([^)]*\)/g, ''); }), els = t.parts.map(function (p) { return p.el; }).filter(function (e, i, a) { return a.indexOf(e) === i; });
    var rs = els.map(function (e) { return roleOfEl(an, e); }), good = els.filter(function (e, i) { return rs[i].good; }), bad = els.filter(function (e, i) { return rs[i].bad; });
    return J.예요(lab.join(', ')) + '. ' + (good.length && !bad.length ? els.map(function (e) { return EP[e]; }).join('·') + ' 기운의 땅이라 이 사주에 도움이 돼요.' : good.length ? good.map(function (e) { return EP[e]; }).join('·') + ' 기운은 도움이 되고, ' + bad.map(function (e) { return EP[e]; }).join('·') + ' 기운은 조금 부담이에요.' : bad.length ? bad.map(function (e) { return EP[e]; }).join('·') + ' 기운의 땅이라 조금 부담이 될 수 있어요.' : '이 사주에는 무난한 땅이에요.');
  }
  function storyLine(x) {
    var T = root.MantraRegionTerrain, f = T && T.feat ? T.feat(x.id) : null, b = [];
    if (f && f.maek) b.push(f.maek.split('·').join('과 ') + '이 지나는 고을');
    if (f && f.hapsu) { var rv = f.hapsu.split(/[,，]/)[0].replace(/\s*\([^)]*\)/g, '').replace(/\s*→.*$/, '').split('·'); b.push(rv.length > 1 ? rv.slice(0, -1).join(', ') + '과 ' + rv[rv.length - 1] + '이 만나는 곳' : '큰 물이 만나는 곳'); }
    if (f && f.recorded) b.push('옛 기록(' + f.recorded.replace(/\s*\([^)]*\)/g, '').replace(/\s*[+].*$/, '') + ')에 살기 좋은 땅으로 나온 곳');
    var s = b.length ? b.join('이고, ') + '이에요.' : '';
    if (x.form && x.form.near && x.form.near.length) s += (s ? ' ' : '') + '가까이에 ' + x.form.near.slice(0, 2).map(function (n) { return n.name; }).join('·') + ' 같은 이름난 명당·기도처가 있어요.';
    if (x.form && x.form.lore) s += (s ? ' ' : '') + x.form.lore + (/[.]$/.test(x.form.lore) ? '' : '.');
    return s;
  }
  function climateLine(x) {
    var c = x.climate; if (!c || c.score == null) return '';
    var feel = c.feelT === '평균적인' && !c.feelH ? '전국 평균과 비슷해요' : '전국 평균보다 ' + [c.feelT === '평균적인' ? '' : c.feelT.replace(/한$/, '하고').replace(/운$/, '우고'), c.feelH ? c.feelH.replace(/한$/, '한') : ''].filter(Boolean).join(' ').replace(/하고 $/, '한').replace(/우고 $/, '운') + ' 편이에요';
    feel = feel.replace(/하고 편/, '한 편').replace(/우고 편/, '운 편');
    return '날씨는 ' + feel + '. ' + (c.score >= 60 ? (c.need ? c.need + '이 맞는 이 사주에 도움이 돼요.' : '이 사주에 도움이 돼요.') : c.score <= 40 ? '이 사주에는 조금 덜 맞는 날씨예요.' : '이 사주에는 크게 상관없어요.');
  }
  function homeCh(C, sp, spots) {
    var WS = root.MantraWishSpots, RG = root.MantraRegion, M = C.M, ch = C.ch, an = root.MantraWishSaju.analyze(M, ch, sp.wish), base = BASE();
    var rolesE = ch.yongAll.eokbu.roles, jo = ch.yongAll.johu, rolesJ = jo && jo.applicable !== false && jo.roles ? jo.roles : null, adv = M.methodAdvice ? M.methodAdvice(ch) : { verdict: '억부' };
    var mode = !rolesJ ? 'eokbu' : adv.verdict === '병행' ? 'both' : adv.verdict === '조후' ? 'johu' : 'eokbu';
    var sg = RG.suggestBasis(base, rolesE, rolesJ, mode); if (!sg) return null;
    var cands = sg.groups.filter(function (g) { return !g.collapsed; }).reduce(function (a, g) { return a.concat(g.list); }, []);
    var rk = WS.rankCandidates(M, ch, cands, { noDist: true, spots: spots, wish: sp.wish === 'general' ? null : sp.wish }), top = rk.items.slice(0, 3), more = rk.items.slice(3, 6);
    if (!top.length) return null;
    var PT = root.MantraPlaceTiming, F = root.MantraFengshui, ptb = PT && F ? PT.moveBase(M, ch, F, C.ymd, C.now) : null, mv = ptb ? PT.moveFor(ptb, '-', C.ymd) : null, tb = yearTaboo(C), word = HOME_WORD[sp.wish] || '사는 곳';
    var one = function (x, i) {
      var E = ['목', '화', '토', '금', '수'].indexOf(x.element), rd = roleOfEl(an, E);
      var p1 = NUM[i] + ' ' + x.name + ' — ' + x.direction + '쪽은 ' + ep(E) + '이라 이 사주에 ' + verdict(rd) + '. ' + terrainLine(an, x.id);
      var p2 = [storyLine(x), climateLine(x)].filter(Boolean).join(' ');
      return p2 ? p1 + '\n\n' + p2 : p1;
    };
    var useTip = { general: ['집은 오래 머무는 곳이라 방향보다 생활 조건이 먼저예요. 위 지역 안에서 출퇴근·학교·병원 거리를 먼저 맞춰 보세요.', '그다음 뒤를 산이나 높은 땅이 받쳐 주고 앞이 트인 자리를 고르면 옛 풍수의 좋은 집터에 가까워요.'],
      family: ['가족이 함께 사는 집은 한 사람 사주만으로 정하지 않아요. 배우자와 아이의 출퇴근·학교 동선을 먼저 맞춰 보세요.', '그 안에서 위 지역과 방향을 참고하고, 두 사람 기운은 인연운의 궁합 장에서 함께 보세요.'],
      career: ['직장은 마음대로 고를 수 없을 때가 많아요. 고를 수 있다면 위 지역·방향의 회사나 근무지를 먼저 살펴보세요.', '고를 수 없다면 출퇴근길이나 책상 자리를 이 방향 쪽으로 두는 정도로만 참고해도 충분해요.'],
      business: ['가게와 사무실은 오가는 사람, 임대료, 업종 상권이 먼저예요.', '이 조건을 맞춘 후보가 여럿일 때 위 지역·방향과 터(뒤가 받쳐 주고 앞이 트인 자리, 물길 가까운 곳)를 참고해 고르세요.'] }[sp.wish];
    var core = {
      reality: para(needText(C, an, true).concat([(sp.wish === 'general' ? '그래서 오래 머물 곳은' : '그래서 ' + J.은(word)) + ' 이 기운이 실리는 방향과 땅, 고을의 내력, 날씨까지 함께 보고 골랐어요.'])),
      strength: para([word + ' 후보예요. 이 사주에 맞는 방향 안에서 땅·고을 내력·날씨가 잘 맞는 순서로 골랐어요.'].concat(top.map(one))),
      reinforce: para((more.length ? [more.map(function (x) { return x.name + '(' + x.direction + '쪽)'; }).join(', ') + '도 이 사주에 잘 맞는 지역이에요.'] : []).concat(useTip)),
      practice: para(mv ? [mv.monthsText.length ? '옮기기 좋은 때는 ' + fmtList(mergeRanges(mv.monthsText.slice(0, 3))) + '이에요.' : '앞으로 열두 달 안에는 뚜렷이 좋은 달이 없어요.', mv.daysText.length ? '이사·입주 날로는 ' + fmtList(mv.daysText.slice(0, 4)) + '이 좋아요.' : ''] : []),
      risk: para([tabooLine(tb, '이사하는 일은'), tb ? '위 지역이 지금 사는 집에서 그쪽이면 이듬해로 미뤄 보세요. 만세력 ‘나의 운명 지도’에서 내 집을 고르면 정확한 이사 시기를 볼 수 있어요.' : '']),
      why: para([basisText(an), '방향 근거 — 국토 중심(대전 근처)에서 본 8방위오행이에요(' + (sg.mode === 'both' ? '억부·조후 두 기준 모두 맞는 방향' : sg.mode === 'johu' ? '조후 기준' : '억부 기준') + '). 실제로는 지금 사는 곳에서 본 방향이 달라질 수 있어요.',
        '땅·내력·날씨 근거 — 땅은 바다·큰 강·깊은 산·들·분지 지형, 고을 내력은 산림청·한국민족문화대백과·지역문화대전 등 출처 문장을 확인한 큰 산줄기·두 물이 만나는 곳·옛 기록·진산, 날씨는 기상청 1991~2020 평년값이에요.', NOTE])
    };
    return chapter(sp, core, { wish: sp.wish, top: top.map(function (x) { return { id: x.id, name: x.name, score: x.score }; }), more: more.map(function (x) { return x.name; }) });
  }
  function buildAll(M, ch, name, now, spots) {
    var C = ctx(M, ch, name, now), out = {};
    if (!root.MantraWishSaju || !root.MantraWishSpots || !root.MantraRegion) return out;
    SPEC.forEach(function (sp) {
      try { var c = sp.kind === 'spot' ? (spots && spots.length ? spotCh(C, sp, spots) : null) : homeCh(C, sp, spots || []); if (c) out[sp.id] = c; } catch (e) { if (root.console) root.console.warn('place-chapters ' + sp.id, e); }
    });
    return out;
  }
  function contract(c) { return c && (c.editorialContractId || c.id) || ''; }
  // 각 주제의 마지막 장 뒤(종합풀이는 '개운'(timeline_self_37) 뒤가 있으면 그 뒤)에 끼운다
  function add(rep, sd, name, M, ch) {
    if (!rep || !rep.chapters || !M || !ch) return rep;
    if (rep.chapters.some(function (c) { return c.placeChapter; })) return rep;
    var made = buildAll(M, ch, name, null, spotsData), list = rep.chapters.slice();
    ['self', 'love', 'career', 'wealth'].forEach(function (topic) {
      var ids = SPEC.filter(function (s) { return s.topic === topic && made[s.id]; }).map(function (s) { return s.id; }); if (!ids.length) return;
      var i = topic === 'self' ? list.findIndex(function (c) { return contract(c) === 'timeline_self_37'; }) : -1;
      if (i < 0) for (var k = list.length - 1; k >= 0; k--) if (list[k].editorialTopicId === topic && !list[k].loveCompat) { i = k; break; }
      if (i < 0) return;
      var prev = list[i].id, at = i + 1;
      ids.forEach(function (id) { var c = made[id]; c.act = list[i].act; c.placeAfter = prev; prev = c.id; list.splice(at++, 0, c); });
    });
    list.forEach(function (c, j) { c.no = j + 1; });
    return Object.assign({}, rep, { chapters: list });
  }
  function localFlag() {
    try { var f = root.MANTRA_FLAGS; if (f && f.placeChapters === true) return true; var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\bplaceChapters\b/.test(root.location.search || ''); } catch (e) { }
    return false;
  }
  // 필요한 공용 모듈(만세력과 같은 파일)을 순서대로 싣고, 게시된 명당 목록을 받는다
  var DEPS = ['/region-gu-data.js', '/region-data.js', '/region-reading-data.js', '/region-reading.js', '/region-terrain-data.js?v=20261213b', '/region-climate-data.js?v=20261213', '/fengshui-data.js', '/fengshui-engine.js', '/ten-god-roles.js?v=20261210-pct',
    '/wish-spots.js?v=20261213-plain', '/place-timing.js?v=20261213', '/wish-saju.js?v=20261213-place', '/wish-timing.js?v=20261213', '/place-fengshui.js?v=20261213'];
  var HAS = { '/region-gu-data.js': 'MantraRegionGu', '/region-data.js': 'MantraRegion', '/region-reading.js': 'MantraRegionReading', '/fengshui-engine.js': 'MantraFengshui', '/ten-god-roles.js': 'MantraTenGodRoles' };
  var spotsData = null, depP = null;
  function loadDeps() {
    if (depP) return depP; var DOC = root.document; if (!DOC) return (depP = Promise.resolve());
    depP = DEPS.reduce(function (p, src) { return p.then(function () { var g = HAS[src.split('?')[0]]; if (g && root[g]) return; return new Promise(function (ok) { var s = DOC.createElement('script'); s.src = src; s.async = false; s.onload = s.onerror = function () { ok(); }; DOC.head.appendChild(s); }); }); }, Promise.resolve());
    var sp = root.fetch ? root.fetch('/api/wish-spots').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { spotsData = d && d.enabled !== false && Array.isArray(d.spots) ? d.spots : null; }).catch(function () { }) : Promise.resolve();
    return (depP = Promise.all([depP, sp]));
  }
  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    var flagP = localFlag() ? Promise.resolve(true) : !root.fetch ? Promise.resolve(false) : Promise.resolve(root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); }) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })).then(function (d) { return d === true || !!(d && d.placeChapters === true); }).catch(function () { return false; });
    return (readyP = flagP.then(function (on) { return on ? loadDeps().then(function () { return true; }) : false; }));
  }
  function readyWithin(ms) { return Promise.race([ready(), new Promise(function (ok) { setTimeout(function () { ok(false); }, ms || 4000); })]); }
  if (root.document && root.fetch) { try { ready(); } catch (e) { } }
  R.PlaceChapters = { VERSION: VERSION, SPEC: SPEC, IDS: IDS, TITLES: TITLES, BANNED: BANNED, NOTE: NOTE, buildAll: buildAll, add: add, ready: ready, readyWithin: readyWithin, localFlag: localFlag, _setSpots: function (s) { spotsData = s; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.PlaceChapters;
})(typeof window !== 'undefined' ? window : globalThis);
