/* 두 사람 관계 솔직 판정·시기별 흐름(2026-12-16, 사용자 "궁합 결과에서도 관계에 대해 솔직하고 시기별 세세하게")
 *  · 만세력 궁합 탭(상담자용): consultHtml — 명리 용어 그대로, 돌려 말하지 않는다.
 *  · 고객 궁합 결과(/report/compat/, love-compat.js): plainHtml — 쉬운 말, 단정하지 않되 흐리지도 않는다.
 *  · 계산은 엔진 값을 읽기만 한다(M.seunRange · ch.daeun.list · M.tenGod). 궁합 점수(compat-pair.js)는 건드리지 않는다.
 *  · 근거: 두 사람 일간 천간합·충, 일지(배우자궁)끼리 육합·삼합·충·형·원진·해·파, 서로의 일간이 상대에게 배우자성인지,
 *          해마다 세운이 각자의 일지를 합·충하는지, 배우자성·배우자를 치는 십성(남 겁재·비견 / 여 상관)이 오는지,
 *          두 사람 흐름 점수가 함께 좋거나 함께 나쁜지, 대운이 각자의 배우자궁을 합·충하는 10년.
 *  브라우저: window.MantraCompatVerdict · Node/Workers: globalThis.MantraCompatVerdict
 */
(function (root) {
  'use strict';
  var VERSION = 'compat-verdict-4-2026-12-16';
  var SPOUSE = { M: ['편재', '정재'], F: ['편관', '정관'] };
  var CUT = { M: ['겁재', '비견'], F: ['상관'] };
  var WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
  var PA = [[0, 9], [3, 6], [4, 1], [7, 10], [2, 11], [5, 8]];
  var HYEONG = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
  var SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var pairIn = function (L, a, b) { return L.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); };
  function brRel(a, b) {
    var out = [];
    if ((a + b) % 12 === 1) out.push('육합');
    if (a !== b && SAMHAP.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; })) out.push('반합');
    if (Math.abs(a - b) === 6) out.push('충');
    if (pairIn(HYEONG, a, b) || (a === b && [4, 6, 9, 11].indexOf(a) >= 0)) out.push('형');
    if (pairIn(WONJIN, a, b)) out.push('원진');
    if ((a + b) % 12 === 7) out.push('해');
    if (pairIn(PA, a, b)) out.push('파');
    return out;
  }
  var W = { 충: 3, 형: 2, 원진: 2, 해: 1, 파: 1 };
  // 세운 지지 방합 계절(luck-cycle 과 같은 묶음): 寅卯辰 木 · 巳午未 火 · 申酉戌 金 · 亥子丑 水, rep = 그 오행 대표 천간(甲丙庚壬)
  var SEA = [{ br: [2, 3, 4], el: '木', rep: 0, br_h: '寅卯辰' }, { br: [5, 6, 7], el: '火', rep: 2, br_h: '巳午未' }, { br: [8, 9, 10], el: '金', rep: 6, br_h: '申酉戌' }, { br: [11, 0, 1], el: '水', rep: 8, br_h: '亥子丑' }];
  var SEA_OF = function (b) { for (var i = 0; i < 4; i++) if (SEA[i].br.indexOf(b) >= 0) return i; return -1; };
  var CAT = function (t) { return /비견|겁재/.test(t) ? '비겁' : /식신|상관/.test(t) ? '식상' : /재/.test(t) ? '재성' : /관/.test(t) ? '관성' : /인/.test(t) ? '인성' : ''; };
  var grade = function (v) { return v >= 18 ? '좋음' : v <= -12 ? '조심' : '무난'; };   // compat-flow 기본 문턱과 같음(표시용)
  var lvOf = function (v, hi, mid) { return v >= hi ? 'high' : v >= mid ? 'mid' : 'low'; };
  var poss = function (n) { return n === '나' ? '내' : n + '의'; };
  var sbj = function (n) { return n === '나' ? '내가' : josa(n, '이/가'); };
  var josa = function (w, p) { var t = String(w), c = t.charCodeAt(t.length - 1), q = p.split('/'); return t + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? q[0] : q[1]); };

  function build(M, chA, chB, opt) {
    opt = opt || {};
    if (!M || !chA || !chB || !chA.pillars || !chB.pillars || !chA.pillars.day || !chB.pillars.day) return null;
    var nm = { a: (opt.names && opt.names.a) || '나', b: (opt.names && opt.names.b) || '상대' };
    var rel = opt.rel || 'lover', lover = rel === 'lover';
    var dA = chA.pillars.day, dB = chB.pillars.day, gA = chA.gender === 'F' ? 'F' : chA.gender === 'M' ? 'M' : '', gB = chB.gender === 'F' ? 'F' : chB.gender === 'M' ? 'M' : '';
    var now = opt.now || Date.now(), Y0 = (M.yearPillarAt ? M.yearPillarAt(now).sajuYear : new Date(now).getFullYear());
    var tg = function (me, s) { try { return M.tenGod(me.s, s); } catch (e) { return ''; } };

    // ── 원국끼리: 끌림(bond)과 부딪힘(clash)
    var bond = 0, clash = 0, bW = [], cW = [];
    var sd = Math.abs(dA.s - dB.s);
    if (sd === 5) { bond += 3; bW.push({ term: '일간 천간합', plain: '처음부터 서로 끌리는 힘이 커요' }); }
    if (sd === 6) { clash += 2; cW.push({ term: '일간 천간충', plain: '생각하는 방식이 정면으로 달라 의견이 자주 부딪혀요' }); }
    var abTG = tg(dA, dB.s), baTG = tg(dB, dA.s);
    if (gA && SPOUSE[gA].indexOf(abTG) >= 0) { bond += 2; bW.push({ term: nm.b + ' 일간 = ' + nm.a + '의 ' + abTG + '(배우자성)', plain: (nm.b === '나' ? '나는' : josa(nm.b, '은/는')) + ' ' + (nm.a === '나' ? '나에게' : nm.a + '에게') + ' 배우자감으로 느껴지는 사람이에요', sp: 1 }); }
    if (gB && SPOUSE[gB].indexOf(baTG) >= 0) { bond += 2; bW.push({ term: nm.a + ' 일간 = ' + nm.b + '의 ' + baTG + '(배우자성)', plain: (nm.a === '나' ? '나는' : josa(nm.a, '은/는')) + ' ' + (nm.b === '나' ? '나에게' : nm.b + '에게') + ' 배우자감으로 느껴지는 사람이에요', sp: 1 }); }
    if (gA && CUT[gA].indexOf(abTG) >= 0 && gA === 'M' && abTG === '겁재') { clash += 1; cW.push({ term: nm.b + ' 일간 = ' + nm.a + '의 겁재', plain: '서로 지기 싫어하는 경쟁심이 생기기 쉬워요' }); }
    var dr = brRel(dA.b, dB.b), dayRel = [];
    dr.forEach(function (r) {
      if (r === '육합' || r === '반합') { bond += r === '육합' ? 3 : 2; bW.push({ term: '일지(배우자궁) ' + r, plain: '함께 지내면 생활 리듬이 잘 맞아요' }); dayRel.push(r); }
      else if (W[r]) { clash += W[r]; cW.push({ term: '일지(배우자궁) ' + r, plain: r === '충' ? '같이 살면 생활 방식이 정면으로 부딪혀요' : r === '원진' ? '이유 없이 서운함이 쌓이기 쉬운 사이예요' : r === '형' ? '가까울수록 서로를 몰아세우기 쉬워요' : '사소한 일로 금이 가기 쉬워요' }); dayRel.push(r); }
    });
    if (dA.b === dB.b && !dr.length) { bond += 1; bW.push({ term: '일지 같음', plain: '생활 감각이 비슷해요' }); }
    var score = opt.score != null ? +opt.score : null;
    if (score != null) { if (score >= 75) { bond += 1; bW.push({ term: '궁합 점수 ' + score + '(높음)', plain: '' }); } if (score < 50) { clash += 1; cW.push({ term: '궁합 점수 ' + score + '(낮음)', plain: '' }); } }
    var bondLv = lvOf(bond, 4, 2), clashLv = lvOf(clash, 4, 2);
    // 결론 유형: 결혼까지(lover) / 오래 가는 정도
    var type = bondLv !== 'low' && clashLv === 'low' ? 'steady' : bondLv !== 'low' && clashLv !== 'low' ? 'storm' : bondLv === 'low' && clashLv === 'high' ? 'hard' : clashLv === 'mid' ? 'cool-rough' : 'calm';

    // ── 해마다(앞으로 12년)
    var Y1 = Y0 + 11, years = [];
    var rA = [], rB = [];
    try { rA = M.seunRange(chA, Y0, Y1) || []; rB = M.seunRange(chB, Y0, Y1) || []; } catch (e) { }
    for (var Y = Y0; Y <= Y1; Y++) {
      var xa = rA.filter(function (q) { return q.year === Y; })[0], xb = rB.filter(function (q) { return q.year === Y; })[0];
      if (!xa || !xb) continue;
      var s = 0, why = [], plain = [], tags = [];
      var side = function (who, d, x, g, key) {
        var rr = brRel(x.b, d.b), n = who;
        if (rr.indexOf('충') >= 0) { s -= 3; why.push(n + ' 일지 충'); plain.push(poss(n) + ' 생활이 크게 흔들려 관계까지 흔들리기 쉬워요'); tags.push({ k: 'chung', w: key }); }
        else if (rr.indexOf('형') >= 0 || rr.indexOf('원진') >= 0) { s -= 1; why.push(n + ' 일지 ' + (rr.indexOf('형') >= 0 ? '형' : '원진')); plain.push(n + ' 쪽 예민함이 커져 말다툼이 늘기 쉬워요'); tags.push({ k: 'tense', w: key }); }
        if (rr.indexOf('육합') >= 0) { s += 2; why.push(n + ' 일지 육합'); plain.push(n + ' 쪽 마음이 관계로 기울어요'); tags.push({ k: 'hap', w: key }); }
        if (g && SPOUSE[g].indexOf(x.stemTG) >= 0) { s += 1; why.push(n + ' 배우자성(' + x.stemTG + ')'); plain.push(n + ' 쪽에 짝을 찾는 마음이 강해져요'); tags.push({ k: 'spouse', w: key }); }
        if (g && CUT[g].indexOf(x.stemTG) >= 0) { s -= 2; why.push(n + ' ' + x.stemTG + '(배우자 극)'); plain.push(n + ' 쪽에 ' + (g === 'M' ? '돈·경쟁 문제로 상대에게 소홀해지기' : '말이 날카로워지기') + ' 쉬워요'); tags.push({ k: g === 'M' ? 'cutM' : 'cutF', w: key }); }
        return { tg: x.stemTG || '', btg: x.branchTG || '', rel: rr, g: grade(+x.combined), age: x.age };
      };
      var pa = side(nm.a, dA, xa, gA, 'a'), pb = side(nm.b, dB, xb, gB, 'b');
      var ca = +xa.combined, cb = +xb.combined;
      if (ca >= 18 && cb >= 18) { s += 1; why.push('두 사람 흐름 모두 좋음'); plain.push('두 사람 모두 형편이 풀려 여유가 생겨요'); tags.push({ k: 'bothGood' }); }
      if (ca <= -12 && cb <= -12) { s -= 2; why.push('두 사람 흐름 모두 조심'); plain.push('두 사람 모두 힘든 해라 서로 기댈 여유가 줄어요'); tags.push({ k: 'bothCare' }); }
      else if ((ca >= 18 && cb <= -12) || (cb >= 18 && ca <= -12)) { why.push('흐름 엇갈림'); plain.push('한 사람만 잘 풀려 속도 차이가 서운함이 되기 쉬워요'); tags.push({ k: 'split', w: ca >= 18 ? 'a' : 'b' }); }
      // 표시 전용(점수 s·등급 lv 에는 넣지 않음): 그 해 대운이 바뀌는 사람
      [['a', chA], ['b', chB]].forEach(function (p) { if (((p[1].daeun && p[1].daeun.list) || []).some(function (d, k) { return k > 0 && d.startYear === Y; })) tags.push({ k: 'dChange', w: p[0] }); });
      var gz = M.gzNameK ? M.gzNameK(xa) : '';
      years.push({ y: Y, gz: gz, br: xa.b, sea: SEA_OF(xa.b), s: s, lv: s >= 3 ? 'good' : s <= -3 ? 'crisis' : 'plain', why: why, plain: plain, tags: tags, a: pa, b: pb,
        promise: lover && s >= 2 && why.some(function (w) { return /배우자성|육합/.test(w); }) && !why.some(function (w) { return /충|배우자 극/.test(w); }) });
    }
    var good = years.filter(function (q) { return q.lv === 'good'; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 4).sort(function (a, b) { return a.y - b.y; });
    var bad = years.filter(function (q) { return q.lv === 'crisis'; }).sort(function (a, b) { return a.s - b.s; }).slice(0, 4).sort(function (a, b) { return a.y - b.y; });
    var promise = years.filter(function (q) { return q.promise; }).slice(0, 3);

    // ── 10년 단위(대운): 각자의 대운이 자기·상대 배우자궁을 합·충하는 구간(앞으로 30년)
    var decades = [];
    var dw = function (who, ch, own, other, otherName) {
      ((ch.daeun && ch.daeun.list) || []).forEach(function (d) {
        var a0 = Math.max(d.startYear, Y0), a1 = Math.min(d.startYear + 9, Y0 + 29); if (a1 < a0) return;
        var ro = brRel(d.b, own.b), rt = brRel(d.b, other.b), w = [], p = [], lv = '';
        if (ro.indexOf('충') >= 0) { w.push(who + ' 대운이 ' + who + ' 일지 충'); p.push(poss(who) + ' 일·사는 곳이 크게 바뀌어 관계가 시험대에 오르는'); lv = 'crisis'; }
        if (rt.indexOf('충') >= 0) { w.push(who + ' 대운이 ' + otherName + ' 일지 충'); p.push(who + ' 쪽 변화가 ' + poss(otherName) + ' 생활을 흔들어 부딪힘이 늘기 쉬운'); lv = 'crisis'; }
        if (!lv && (ro.indexOf('육합') >= 0 || ro.indexOf('반합') >= 0)) { w.push(who + ' 대운이 ' + who + ' 일지 ' + (ro.indexOf('육합') >= 0 ? '육합' : '반합')); p.push(sbj(who) + ' 관계와 가정에 마음을 쏟는'); lv = 'good'; }
        if (!lv && (rt.indexOf('육합') >= 0)) { w.push(who + ' 대운이 ' + otherName + ' 일지 육합'); p.push(who + ' 쪽 흐름이 ' + josa(otherName, '과/와') + ' 잘 맞물리는'); lv = 'good'; }
        if (lv) decades.push({ y0: a0, y1: a1, who: who, gz: M.gzNameK ? M.gzNameK(d) : '', lv: lv, why: w, plain: p });
      });
    };
    dw(nm.a, chA, dA, dB, nm.b); dw(nm.b, chB, dB, dA, nm.a);
    decades.sort(function (a, b) { return a.y0 - b.y0; }); decades = decades.slice(0, 6);

    // 방합 계절(3년)마다 두 사람에게 그 계절 오행이 어떤 십성 묶음인지(표시 전용)
    var seasons = {};
    years.forEach(function (q) { if (q.sea < 0 || seasons[q.sea]) return; var rep = SEA[q.sea].rep; seasons[q.sea] = { el: SEA[q.sea].el, br_h: SEA[q.sea].br_h, a: CAT(tg(dA, rep)), b: CAT(tg(dB, rep)) }; });

    return { version: VERSION, rel: rel, lover: lover, names: nm, gender: { a: gA, b: gB }, seasons: seasons, bond: { lv: bondLv, v: bond, why: bW }, clash: { lv: clashLv, v: clash, why: cW },
      type: type, dayRel: dayRel, stemTG: { ab: abTG, ba: baTG }, years: years, good: good, bad: bad, promise: promise, decades: decades, from: Y0, to: Y1 };
  }

  // ── 고객용(쉬운 말)
  var TYPE_PLAIN = {
    lover: {
      steady: '서로 끌리는 힘이 있고 크게 부딪치는 자리는 적어요. 결혼까지 이어지기 쉬운 편이에요.',
      storm: '끌림도 강하고 부딪힘도 강한 사이예요. 붙었다 떨어졌다를 반복하기 쉬워요. 결혼까지 가려면 싸우는 방식을 먼저 정해야 해요.',
      hard: '솔직히 오래 가기 쉬운 조합은 아니에요. 끌림보다 부딪힘이 커서, 둘 다 많이 맞춰야 해요. 그렇다고 안 된다는 뜻은 아니에요.',
      'cool-rough': '설렘은 크지 않은데 자잘한 부딪힘이 있는 사이예요. 서운함을 쌓아 두지 않는 게 관건이에요.',
      calm: '설렘이 크지는 않지만 크게 부딪치지도 않는 잔잔한 사이예요. 편안함으로 오래 가는 쪽이에요.',
    },
    other: {
      steady: '서로 잘 맞고 크게 부딪치는 자리가 적어요. 오래 함께 가기 쉬운 사이예요.',
      storm: '잘 맞을 때는 아주 잘 맞고, 부딪칠 때는 크게 부딪치는 사이예요.',
      hard: '솔직히 쉽게 맞는 사이는 아니에요. 부딪히는 자리가 많아 역할과 선을 분명히 정해야 해요.',
      'cool-rough': '끈끈하지는 않은데 자잘한 마찰이 있는 사이예요.',
      calm: '무난하고 잔잔한 사이예요. 크게 부딪치지 않아요.',
    },
  };
  var esc0 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // ── 마음 다루기(2026-12-16 사용자 "궁합에도 마음 다루기 카드, 두 사람·여러 명 다"): 만세력 심리 솔루션·상세풀이·신년운세와 같은 모양
  //    요지 한 줄 / 올라오기 쉬운 마음 칩 / 마음 다루기·이렇게 해 보세요(문장마다 한 줄). 관계 종류(rel) × 결(bad 흔들림·good 가까워짐)
  var MIND = {
    lover: { bad: { k: '서운함이 쌓여 다툼·이별 고민이 커지기 쉬워요', emo: ['서운함', '불안', '외로움'],
                    mind: ['서운한 말을 바로 던지지 말고 "나는 ~해서 서운했어"로 바꿔 말하기', '하루 한 번 감정을 적어 내 몫과 상대 몫을 나눠 보기'],
                    act: ['헤어짐·동거·혼인신고 같은 큰 결정은 석 달 두고 보기', '돈 문제는 관계 문제와 섞지 않기'] },
             good: { k: '가까워지는 만큼 "꼭 잡아야 한다"는 부담도 커져요', emo: ['설렘', '조급함'],
                    mind: ['좋을 때일수록 서두르지 않아도 된다고 스스로에게 말해 주기', '함께할 때 꼭 맞춰야 할 것 세 가지(가치관·돈 습관·가족)를 미리 적어 두기'],
                    act: ['미뤄 둔 이야기(인사·여행·집)는 이때 꺼내 보기', '상대 가족·돈 습관은 일찍 자연스럽게 확인하기'] } },
    work: { bad: { k: '역할과 몫 때문에 억울함이 쌓이기 쉬워요', emo: ['억울함', '답답함', '긴장'],
                    mind: ['"왜 나만"이 떠오르면 한 일과 맡은 일을 종이에 나눠 적어 보기', '감정이 올라온 날에는 답장을 하루 묵히기'],
                    act: ['역할·마감·돈 나누기는 글로 남기기', '부딪친 일은 사람 말고 일 기준(자료·숫자)으로 이야기하기'] },
             good: { k: '손발이 맞아 일을 키우고 싶은 마음이 커져요', emo: ['기대', '의욕'],
                    mind: ['잘 맞을 때일수록 약속을 말로만 두지 않기', '기대가 커지면 실망도 커지니, 기대치를 서로 한 번 맞춰 보기'],
                    act: ['함께 할 일을 하나 정해 날짜까지 잡아 보기', '몫과 책임은 시작 전에 숫자로 정해 두기'] } },
    friend: { bad: { k: '서운함을 말 못 하고 거리를 두기 쉬워요', emo: ['서운함', '섭섭함', '거리감'],
                    mind: ['연락이 뜸해도 마음이 식었다고 먼저 단정하지 않기', '서운한 건 쌓아 두지 말고 가볍게 한 번 말해 보기'],
                    act: ['돈을 빌려주거나 보증 서는 일은 이 시기엔 피하기', '짧은 안부라도 끊기지 않게 이어 가기'] },
             good: { k: '마음이 잘 통해 기대고 싶은 마음이 커져요', emo: ['든든함', '반가움'],
                    mind: ['고마운 마음은 말로 꺼내야 전해진다고 생각하기', '기대는 만큼 나도 받쳐 줄 수 있는지 돌아보기'],
                    act: ['같이 하고 싶던 일(여행·모임)을 이때 잡아 보기', '고맙다는 말을 한 번 더 해 보기'] } },
    family: { bad: { k: '가까운 만큼 말 한마디에 상처가 커지기 쉬워요', emo: ['서운함', '답답함', '죄책감'],
                    mind: ['"가족이니까 알아주겠지"를 내려놓고 원하는 걸 말로 하기', '화가 날 때는 그 자리를 잠깐 떠나 숨 고르기'],
                    act: ['돈·집·부양 같은 큰일은 한 사람이 정하지 말고 함께 정하기', '잔소리 대신 부탁으로 바꿔 말하기'] },
             good: { k: '함께하는 시간이 늘어 마음이 풀리는 때예요', emo: ['편안함', '고마움'],
                    mind: ['지난 서운함을 풀 기회로 삼기', '좋은 때에 쌓은 대화가 힘든 때를 버티게 한다고 생각하기'],
                    act: ['밥 한 끼·짧은 여행처럼 함께하는 자리를 만들어 보기', '미뤄 둔 고마운 말이나 사과를 이때 해 보기'] } },
  };
  // 엇갈리는 해(c-m)는 같은 문안에 요지만 부드럽게
  var MIND_MID = { lover: '마음이 엇갈려 서운함이 쌓이기 쉬워요', work: '속도가 달라 답답함이 쌓이기 쉬워요', friend: '형편이 달라 서운함이 생기기 쉬워요', family: '서로 바빠 서운함이 쌓이기 쉬워요' };
  // 카드 HTML: o = { rel, tone:'bad'|'mid'|'good', title, esc }
  function mindHtml(o) {
    o = o || {}; var esc = o.esc || esc0, set = MIND[o.rel] || (o.rel && o.rel !== 'lover' ? MIND.friend : MIND.lover), m = set[o.tone === 'good' ? 'good' : 'bad'], good = o.tone === 'good', key = o.tone === 'mid' ? (MIND_MID[o.rel] || MIND_MID.friend) : m.k;
    var li = function (a) { return '<ul>' + a.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; };
    return '<div class="cvm ' + (good ? 'g' : 'b') + '"><p class="cvm-h"><span class="cvm-b">' + (good ? '설렘·부담' : '마음 조심') + '</span>' + esc(o.title || '마음 다루기') + '</p>' +
      '<p class="cvm-k">' + esc(key) + '</p><p class="cvm-emo"><small>올라오기 쉬운 마음</small>' + m.emo.map(function (e) { return '<span>' + esc(e) + '</span>'; }).join('') + '</p>' +
      '<div class="cvm-t"><b>마음 다루기</b>' + li(m.mind) + '<b>이렇게 해 보세요</b>' + li(m.act) + '</div></div>';
  }
  var MIND_CSS = '.cvm{margin:10px 0 4px;padding:10px 12px;border-radius:10px;border:1px dashed rgba(160,120,70,.45);background:rgba(160,120,70,.06);line-height:1.55}.cvm.g{border-color:rgba(63,143,90,.55)}.cvm.b{border-color:rgba(210,70,47,.5)}' +
    '.cvm p{margin:0}.cvm-h{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:.86em;font-weight:800;opacity:.85}.cvm-b{font-size:.86em;padding:1px 8px;border-radius:999px;color:#fff;background:#d2462f}.cvm.g .cvm-b{background:#3f8f5a}' +
    '.cvm-k{font-weight:800;margin:4px 0 2px!important}.cvm-emo{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:4px 0!important}.cvm-emo small{font-size:.8em;opacity:.72}.cvm-emo span{font-size:.82em;font-weight:700;padding:1px 9px;border-radius:999px;border:1px solid rgba(160,120,70,.45)}' +
    '.cvm-t{margin-top:6px;padding-top:6px;border-top:1px dashed rgba(160,120,70,.35);display:grid;gap:2px}.cvm-t b{font-size:.84em;color:#b8893a}.cvm-t ul{margin:0 0 4px!important;padding-left:18px!important}.cvm-t li{font-size:.95em;margin:2px 0}';
  function plainHtml(v, o) {
    if (!v) return ''; o = o || {}; var esc = o.esc || esc0, rel = o.rel || v.rel, lover = rel === 'lover';
    var uniq = function (a) { var s = {}; return a.filter(function (x) { if (!x || s[x]) return false; s[x] = 1; return true; }); };
    var h = '<div class="cv-box">';
    h += '<p class="cv-h">솔직하게, 두 사람 관계는</p><p>' + esc((lover ? TYPE_PLAIN.lover : TYPE_PLAIN.other)[v.type]) + '</p>';
    var spN = v.bond.why.filter(function (x) { return x.sp; }).length, bw = uniq(v.bond.why.filter(function (x) { return (lover || !x.sp) && !(x.sp && spN > 1); }).map(function (x) { return x.plain; }).concat(lover && spN > 1 ? ['두 사람 모두 서로를 배우자감으로 느끼기 쉬워요'] : [])).slice(0, 3), cw = uniq(v.clash.why.map(function (x) { return x.plain; })).slice(0, 3);
    if (bw.length || cw.length) h += '<ul class="cv-ul">' + bw.map(function (t) { return '<li class="g">' + esc(t) + '</li>'; }).join('') + cw.map(function (t) { return '<li class="b">' + esc(t) + '</li>'; }).join('') + '</ul>';
    if (v.decades.length) {
      h += '<p class="cv-h">10년 단위로 보면</p><ul class="cv-ul">' + v.decades.map(function (d) { return '<li class="' + (d.lv === 'good' ? 'g' : 'b') + '"><b>' + d.y0 + '~' + d.y1 + '년</b> ' + esc(d.plain[0]) + (d.y1 - d.y0 >= 8 ? ' 10년이에요.' : ' 시기예요.') + '</li>'; }).join('') + '</ul>';
    }
    var yl = function (arr, cls) { return '<ul class="cv-ul">' + arr.map(function (q) { return '<li class="' + cls + '"><b>' + q.y + '년</b> ' + esc(uniq(q.plain).slice(0, 2).join('. ') + '.') + '</li>'; }).join('') + '</ul>'; };
    var per = periodsHtml(v, { rel: rel, esc: esc });
    if (lover && v.promise.length && !per) h += '<p class="cv-h">함께하자는 이야기가 나오기 쉬운 해</p><p class="cv-yrs">' + v.promise.map(function (q) { return '<span class="cv-chip g">' + q.y + '</span>'; }).join('') + '</p>';
    var good = v.good.filter(function (q) { return !(lover && v.promise.some(function (p) { return p.y === q.y; })); });
    if (per) {   // 2판: 좋은·위기·약속 해는 시기별 카드 맨 위 12년 띠에 함께 보인다
      h += per;
    } else {
      if (good.length) h += '<p class="cv-h">관계가 좋아지기 쉬운 해</p>' + yl(good, 'g');
      if (v.bad.length) h += '<p class="cv-h">위기가 오기 쉬운 해</p>' + yl(v.bad, 'b') + '<p class="cv-tip">이 해에는 큰 결정(이사·돈·결혼 날짜)을 서두르지 말고, 다툼은 그날 풀고 넘어가세요.</p>';
      if (!good.length && !v.bad.length && !v.promise.length) h += '<p class="cv-h">앞으로 몇 해</p><p>앞으로 ' + (v.to - v.from + 1) + '년 안에는 관계가 크게 좋아지거나 흔들리는 해가 뚜렷하지 않아요. 잔잔하게 흘러가는 시기예요.</p>';
    }
    h += '<p class="cv-note">옛 명리 방식으로 본 경향이에요. 그 해에 꼭 헤어지거나 결혼한다는 뜻은 아니고, 미리 알고 대비하라는 표시예요.</p></div>';
    return h;
  }
  // ── 시기별 카드(2026-12-16 2판): 올해·내년은 한 해씩, 그 뒤는 세운 방합 계절(3년) 단위로
  //    카드마다 관계 분위기 · 일어나기 쉬운 장면 · 조심할 점 · 해 볼 것 · 근거(접기). build() 의 tags 만 읽는다(점수·등급 그대로).
  //    문안 키: L = 연인·부부, O = 직장·친구·가족. {N}=그 사람, {M}=다른 사람(조사: 이·은·의·에게·만·과)
  var TX = {
    chung: { L: { sc: '{N의} 일·집·가족 쪽에 큰 변화(이사·이직·집안일)가 생겨 둘이 보내는 시간이 확 줄어요. 연락이 뜸해진 걸 두고 \'변했다\'는 말이 나오기 쉬워요.', ca: '변화를 겪는 쪽을 다그치지 마세요. 동거·이사·큰돈 같은 결정은 변화가 정리된 뒤로 미루는 편이 안전해요.', tr: '만나는 요일을 하나 정해 두고, 바뀌는 일정을 둘이 같은 달력에 적어 보세요.' },
             O: { sc: '{N의} 일·집 쪽에 큰 변화가 생겨 이 관계에 쓸 힘이 줄어요. 약속이 자꾸 밀리거나 맡은 역할이 바뀌기 쉬워요.', ca: '이 해에 새 약속이나 큰돈이 걸린 일을 함께 시작하는 건 미루는 편이 안전해요.', tr: '바뀐 상황부터 물어보고, 역할과 일정을 다시 나눠 보세요.' } },
    tense: { L: { sc: '{N이} 평소엔 넘기던 말투·연락 간격에 예민해져요. 메시지 한 줄로 시작한 서운함이 밤늦은 통화 다툼으로 커지기 쉬워요.', ca: '글로 다투지 마세요. 서운한 건 쌓아 두지 말고 그날 안에 풀고 넘어가세요.', tr: '서운한 걸 말할 때는 \'나는 ~해서 서운했어\' 한 문장으로 짧게 말해 보세요.' },
             O: { sc: '{N이} 작은 말에도 예민해져요. 대수롭지 않은 지적이 감정싸움으로 번지기 쉬워요.', ca: '글로 따지지 말고, 불편한 건 그날 얼굴 보고 짧게 풀어 두세요.', tr: '부탁할 때는 이유를 한 줄 붙여 말해 보세요.' } },
    hap: { L: { sc: '{N이} 먼저 \'우리\'를 말해요. 같이 살 집, 가족 소개, 함께 모을 돈 같은 이야기를 꺼내기 쉬워요.', tr: '미뤄 둔 이야기(여행·인사·집 알아보기)를 이 해에 꺼내 보세요.' },
           O: { sc: '{N이} 이 관계에 마음을 더 써요. 함께하는 일이 늘고 손발이 잘 맞아요.', tr: '같이 하고 싶던 일을 이 해에 시작해 보세요.' } },
    spouse: { L: { sc: '{N에게} 관계를 분명히 하고 싶은 마음이 커져요. 사귀는 사이면 다음 단계를, 애매한 사이면 \'우리 무슨 사이야\'를 묻기 쉬워요.', tr: '상대가 진지한 얘기를 꺼내면 미루지 말고 내 생각을 들려주세요.' },
              O: { sc: '{N이} 이 관계에 책임감을 더 느끼고 챙기려 해요.', tr: '챙겨 준 것에 고맙다는 말을 꼭 해 보세요.' } },
    cutM: { L: { sc: '{N이} 돈·일·친구 모임에 끌려다녀 둘만의 시간이 뒤로 밀려요. 돈을 빌려주거나 투자하는 문제로 말이 나오기 쉬워요.', ca: '큰돈이 드는 일은 둘이 먼저 합의하고, 보증·빌려주기는 피하세요.', tr: '한 달에 한 번은 둘만의 약속을 먼저 잡아 두세요.' },
            O: { sc: '{N이} 자기 몫과 경쟁에 신경이 쏠려 이 관계를 뒷전에 두기 쉬워요. 돈 계산으로 말이 나오기 쉬워요.', ca: '돈이 오가는 일은 미리 글로 정해 두세요.', tr: '나눌 몫은 숫자로 투명하게 먼저 이야기해 보세요.' } },
    cutF: { L: { sc: '{N의} 말이 날카로워져요. 맞는 말이라도 상대 자존심을 건드려 싸움이 커지기 쉬워요.', ca: '지적은 하루 묵혔다가 하고, 남들 앞에서 상대를 고치려 들지 마세요.', tr: '지적하기 전에 고마운 점 하나를 먼저 말해 보세요.' },
            O: { sc: '{N의} 말이 날카로워져요. 맞는 말이라도 상대 체면을 건드리기 쉬워요.', ca: '지적은 하루 묵혔다가 둘만 있을 때 하세요.', tr: '지적하기 전에 잘한 점 하나를 먼저 말해 보세요.' } },
    bothGood: { L: { sc: '둘 다 일이 풀려 마음과 지갑에 여유가 생겨요. 같이 여행 계획을 세우거나 큰 그림을 그리기 좋아요.', tr: '1~2년 뒤 목표(모을 돈·갈 곳·할 일)를 함께 정해 보세요.' },
                O: { sc: '둘 다 일이 풀려 여유가 생겨요. 함께 무언가를 시작하기 좋아요.', tr: '같이 해 볼 일을 하나 정해 날짜까지 잡아 보세요.' } },
    bothCare: { L: { sc: '둘 다 지치고 일이 꼬여서 서로 기댈 여유가 줄어요. 사소한 일로 날이 서기 쉬워요.', ca: '서로에게 위로를 기대하기보다 각자 쉬는 시간을 먼저 챙기세요.', tr: '힘든 얘기는 해결책 말고 \'들어 주기\'로만 해 보세요.' },
                O: { sc: '둘 다 일이 꼬여 서로 챙길 여유가 줄어요. 평소 같으면 넘길 일로 부딪히기 쉬워요.', ca: '이 해에는 서로에게 큰 부탁을 미루는 편이 편해요.', tr: '만나는 횟수를 줄이더라도 짧은 안부는 이어 가 보세요.' } },
    split: { L: { sc: '{N만} 잘 풀려 바빠지고, {M은} 뒤처진 기분이 들어요. 속도 차이가 서운함이 되기 쉬워요.', ca: '잘 풀리는 쪽의 자랑이 상대에게는 부담이 될 수 있어요.', tr: '잘 풀리는 쪽이 먼저 시간을 맞춰 주고, 작은 축하를 함께 나눠 보세요.' },
             O: { sc: '{N만} 잘 풀려 바빠지고, {M은} 뒤처진 기분이 들어요.', ca: '잘 풀리는 쪽이 앞서 나가며 결정을 혼자 내리지 않게 조심하세요.', tr: '잘 풀리는 쪽이 일정을 조금 맞춰 주세요.' } },
    dChange: { L: { sc: '{N의} 10년 흐름이 바뀌는 해라 관심사·생활 방식이 달라져요. 상대가 \'사람이 변했다\'고 느끼기 쉬워요.', tr: '{N의} 새 관심사를 같이 한 번 해 보세요.' },
               O: { sc: '{N의} 10년 흐름이 바뀌는 해라 하는 일·관심사가 달라져요. 예전 방식대로 기대하면 어긋나기 쉬워요.', tr: '{N의} 달라진 상황을 먼저 물어보세요.' } },
    calm: { L: { sc: '큰 사건 없이 잔잔한 해예요. 익숙해져서 서로를 덜 챙기게 되기 쉬워요.', tr: '한 달에 한 번 데이트처럼 둘만의 작은 정기 행사를 만들어 보세요.' },
            O: { sc: '큰 사건 없이 잔잔한 해예요.', tr: '가끔 만나 근황을 나누는 자리를 이어 가 보세요.' } },
  };
  var ORDER = ['chung', 'cutM', 'cutF', 'tense', 'bothCare', 'split', 'hap', 'spouse', 'bothGood', 'dChange'];
  var CAT_PLAIN = { 비겁: ['내 사람·내 주장이 커지는', '친구·동료·독립 이야기가 많아져요'], 식상: ['표현하고 벌이는', '말·취미·새 일을 벌이고 싶어져요'], 재성: ['돈과 현실을 챙기는', '일·수입·살림 계산이 많아져요'], 관성: ['책임과 자리를 지키는', '직장·평판·규칙에 매이기 쉬워요'], 인성: ['배우고 기대는', '공부·쉼·가족 쪽으로 마음이 가요'] };
  var SEA_PLAIN = { 木: '봄(나무) 기운', 火: '여름(불) 기운', 金: '가을(쇠) 기운', 水: '겨울(물) 기운' };
  function nmJ(n, j) {
    if (n === '나') return { 이: '내가', 은: '나는', 의: '내', 에게: '나에게', 만: '나만', 과: '나와', '': '나' }[j || ''];
    return j === '이' ? josa(n, '이/가') : j === '은' ? josa(n, '은/는') : j === '과' ? josa(n, '과/와') : n + (j || '');
  }
  function fill(t, n, m) { return String(t).replace(/\{([NM])(이|은|의|에게|만|과)?\}/g, function (_, w, j) { return nmJ(w === 'N' ? n : m, j || ''); }); }
  function moodOf(q, lover) {
    var k = q.tags.map(function (t) { return t.k; }), neg = k.some(function (x) { return /chung|cut|tense|bothCare/.test(x); }), pos = k.some(function (x) { return /hap|spouse|bothGood/.test(x); });
    if (lover && q.promise) return { c: 'g', t: '함께하자는 말이 나오기 쉬운 해', m: '관계를 한 단계 올리자는 이야기가 자연스럽게 나오는 해예요.' };
    if (q.lv === 'good') return { c: 'g', t: '가까워지는 해', m: '두 사람 사이가 따뜻해지고 함께하는 시간이 늘어나는 해예요.' };
    if (q.lv === 'crisis') return { c: 'b', t: '흔들리기 쉬운 해', m: '관계가 시험대에 오르기 쉬운 해예요. 미리 알고 있으면 넘길 수 있어요.' };
    if (neg && pos) return { c: 'm', t: '밀고 당기는 해', m: '가까워지는 힘과 부딪히는 힘이 함께 와요. 좋을 땐 좋고 다툴 땐 크게 다투기 쉬워요.' };
    if (neg) return { c: 'b', t: '삐걱대기 쉬운 해', m: '큰 위기까지는 아니지만 자잘한 마찰이 늘기 쉬운 해예요.' };
    if (k.indexOf('split') >= 0) return { c: 'm', t: '속도가 엇갈리는 해', m: '두 사람의 형편이 다르게 흘러 같은 일도 다르게 느끼는 해예요.' };
    if (pos) return { c: 'g', t: '조금씩 가까워지는 해', m: '눈에 띄는 사건은 적어도 마음이 한 걸음씩 가까워지는 해예요.' };
    return { c: 'n', t: '잔잔한 해', m: '관계에 큰 파도가 없는 해예요. 습관을 다지기 좋은 때예요.' };
  }
  // 한 해의 장면·조심·해 볼 것(태그 우선순위대로, 같은 문장 한 번만)
  function yearText(v, q, lover) {
    var L = lover ? 'L' : 'O', nm = v.names, sc = [], ca = [], tr = [], seen = {};
    var push = function (arr, t) { if (t && !seen[t]) { seen[t] = 1; arr.push(t); } };
    var POS = { hap: 1, spouse: 1, bothGood: 1 }, up = q.lv === 'good' || (lover && q.promise);   // 좋은 해는 좋은 장면부터
    var rank = function (t) { return ORDER.indexOf(t.k) - (up && POS[t.k] ? 100 : 0); };
    var tags = q.tags.slice().sort(function (a, b) { return rank(a) - rank(b); });
    tags.forEach(function (t) {
      var x = TX[t.k] && TX[t.k][L]; if (!x) return;
      var n = t.w === 'b' ? nm.b : nm.a, m = t.w === 'b' ? nm.a : nm.b;
      push(sc, fill(x.sc, n, m)); if (x.ca) push(ca, fill(x.ca, n, m)); if (x.tr) push(tr, fill(x.tr, n, m));
    });
    if (!sc.length) { push(sc, TX.calm[L].sc); push(tr, TX.calm[L].tr); }
    if (!ca.length) ca.push(q.lv === 'good' || (lover && q.promise) ? '좋은 해일수록 들뜬 약속을 남발하지 말고, 지킬 수 있는 것만 말하세요.' : '조용한 해일수록 서운함을 말 안 하고 넘기기 쉬워요. 작은 것도 말로 나누세요.');
    return { sc: sc.slice(0, 3), ca: ca.slice(0, 2), tr: tr.slice(0, 2) };
  }
  function relTerm(r) { return r && r.length ? r.join('·') : '합충 없음'; }
  function basisYear(v, q, esc) {
    var nm = v.names, one = function (n, p) { return p ? '<li><b>' + esc(n) + '</b> ' + esc(q.gz) + '년 — 천간 ' + esc(p.tg || '—') + ' · 지지 ' + esc(p.btg || '—') + ' · 일지와 ' + esc(relTerm(p.rel)) + ' · 그해 흐름 ' + esc(p.g) + '</li>' : ''; };
    var dc = q.tags.filter(function (t) { return t.k === 'dChange'; }).map(function (t) { return (t.w === 'b' ? nm.b : nm.a) + ' 대운 교체'; });
    return '<ul class="cvp-bl">' + one(nm.a, q.a) + one(nm.b, q.b) + (q.why.length || dc.length ? '<li>판단 근거: ' + esc(q.why.concat(dc).join(' · ')) + '</li>' : '') + '</ul>';
  }
  function list(arr, esc) { return arr.length ? '<ul>' + arr.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : ''; }
  // 2026-12-16 가독성: 맨 위 12년 한눈 띠 → 카드는 '분위기 한 문장 + 장면·조심·해 볼 것 한 줄씩', 나머지 문장·근거는 '자세히 보기' 안에
  var SHORT = { '함께하자는 말이 나오기 쉬운 해': '약속', '가까워지는 해': '가까워짐', '흔들리기 쉬운 해': '고비', '밀고 당기는 해': '밀당', '속도가 엇갈리는 해': '엇갈림', '삐걱대기 쉬운 해': '삐걱', '조금씩 가까워지는 해': '다가감', '잔잔한 해': '잔잔' };
  var s1 = function (t) { return String(t || '').split(/(?<=[요다]\.)\s+/)[0]; };
  function periodsHtml(v, o) {
    if (!v || !v.years || !v.years.length || !v.years[0].tags) return '';
    o = o || {}; var esc = o.esc || esc0, lover = (o.rel || v.rel) === 'lover', consult = o.mode === 'consult', nm = v.names;
    var Y0 = v.from, ys = v.years, by = function (y) { return ys.filter(function (q) { return q.y === y; })[0]; };
    var basis = function (inner) { return consult ? '<div class="cvp-basis open"><b>근거</b>' + inner + '</div>' : '<details class="cvp-basis"><summary>근거 보기</summary>' + inner + '</details>'; };
    var more = function (inner, bas) { return '<details class="cvp-more"><summary>자세히 보기</summary>' + inner + (consult ? '' : basis(bas)) + '</details>' + (consult ? basis(bas) : ''); };
    var sec = function (k, arr) { return arr.length ? '<div class="cvp-k">' + k + '</div>' + list(arr, esc) : ''; };
    var grid = function (rows) { return '<dl class="cvp-g">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<dt class="' + r[2] + '">' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>'; };
    var h = '<div class="cvp">' + (consult ? '<p class="cvp-ttl">시기별 상세 <span class="cv-s">올해·내년 한 해씩 · 그 뒤 세운 방합 3년</span></p>' : '<p class="cv-h">시기별로 보면</p>');
    // 한눈 띠: 12년을 칸으로
    h += '<div class="cvp-rib" role="list">' + ys.map(function (q) { var md = moodOf(q, lover); return '<span role="listitem" class="c-' + md.c + (q.y === Y0 ? ' cvp-now' : '') + '" title="' + q.y + '년 ' + esc(md.t) + '"><b>' + q.y + '</b><i>' + esc(SHORT[md.t] || '') + '</i></span>'; }).join('') + '</div>' +
      '<p class="cvp-leg"><span class="c-g">좋아지는 해</span><span class="c-m">엇갈리는 해</span><span class="c-b">조심할 해</span><span class="c-n">잔잔한 해</span></p>';
    [Y0, Y0 + 1].forEach(function (y, i) {
      var q = by(y); if (!q) return; var md = moodOf(q, lover), t = yearText(v, q, lover);
      h += '<div class="cvp-card c-' + md.c + '"><div class="cvp-hd"><b>' + y + '년</b><span class="cvp-tag">' + (i ? '내년' : '올해') + (consult ? ' · ' + esc(q.gz) : '') + '</span><span class="cvp-badge">' + esc(md.t) + '</span></div>' +
        '<p class="cvp-mood">' + esc(s1(md.m)) + '</p>' + grid([['장면', s1(t.sc[0]), 'sc'], ['조심', s1(t.ca[0]), 'ca'], ['해 볼 것', s1(t.tr[0]), 'tr']]) +
        (md.c === 'n' ? '' : mindHtml({ rel: o.rel || v.rel, tone: md.c === 'g' ? 'good' : md.c === 'm' ? 'mid' : 'bad', title: (i ? '내년' : '올해') + ' 마음 다루기', esc: esc })) +
        more('<p>' + esc(md.m) + '</p>' + sec('일어나기 쉬운 장면', t.sc) + sec('조심할 점', t.ca) + sec('해 볼 것', t.tr), basisYear(v, q, esc)) + '</div>';
    });
    var rest = ys.filter(function (q) { return q.y >= Y0 + 2; }), groups = [];
    rest.forEach(function (q) { var g = groups[groups.length - 1]; if (g && g.sea === q.sea && g.ys[g.ys.length - 1].y === q.y - 1) g.ys.push(q); else groups.push({ sea: q.sea, ys: [q] }); });
    groups.forEach(function (g) {
      var S = v.seasons && v.seasons[g.sea], y0 = g.ys[0].y, y1 = g.ys[g.ys.length - 1].y, span = y0 === y1 ? y0 + '년' : y0 + '~' + y1 + '년';
      var cs = g.ys.map(function (q) { return moodOf(q, lover).c; }), cnt = function (k) { return cs.filter(function (x) { return x === k; }).length; };
      var nCri = g.ys.filter(function (q) { return q.lv === 'crisis'; }).length, nG = cnt('g'), nB = cnt('b'), nM = cnt('m');
      var c = nCri ? (nG ? 'm' : 'b') : nG && !nB && !nM ? 'g' : nB && !nG ? 'b' : nG || nB || nM ? 'm' : 'n';
      var badge = nCri ? (nG ? '좋은 해와 고비가 섞인 구간' : '고비가 있는 구간') : nG && !nB && !nM ? '관계가 자라는 구간' : nB && !nG ? '자잘한 마찰이 많은 구간' : nG && (nB || nM) ? '좋은 해와 마찰이 섞인 구간' : nM ? '엇갈림이 많은 구간' : '잔잔한 구간';
      var who = '', pairLine = '', notes = [];
      if (S && CAT_PLAIN[S.a] && CAT_PLAIN[S.b]) {
        var pa = CAT_PLAIN[S.a], pb = CAT_PLAIN[S.b];
        who = '<p class="cvp-who"><span><b>' + esc(nm.a) + '</b> ' + esc(pa[0]) + ' 시기</span><span><b>' + esc(nm.b) + '</b> ' + esc(pb[0]) + ' 시기</span></p>';
        pairLine = S.a === S.b ? '같은 쪽으로 움직여 대화가 잘 통해요. 고집이 부딪히지 않게 역할만 나누세요.' : '';   // 다를 때는 위 두 칩으로 충분(카드마다 같은 문장 반복 방지)
        if (S.a === S.b) notes.push('두 사람 모두 ' + pa[1] + '.'); else { notes.push(nmJ(nm.a, '은') + ' ' + pa[1] + '.'); notes.push(nmJ(nm.b, '은') + ' ' + pb[1] + '.'); }
        if (lover) [['a', S.a], ['b', S.b]].forEach(function (p) {
          var g2 = v.gender[p[0]], w = p[0] === 'a' ? nm.a : nm.b;
          if ((g2 === 'M' && p[1] === '재성') || (g2 === 'F' && p[1] === '관성')) notes.push(nmJ(w, '에게') + '는 짝에 대한 마음이 커지는 구간이에요.');
          else if ((g2 === 'M' && p[1] === '비겁') || (g2 === 'F' && p[1] === '식상')) notes.push(nmJ(w, '은') + ' 짝보다 자기 일·자기 사람에 마음이 쏠리기 쉬운 구간이에요.');
        });
      }
      if (!pairLine) { var spN = notes.filter(function (x) { return /짝/.test(x); }); if (spN.length) pairLine = spN[0]; }
      var usedSc = {}, rows = g.ys.map(function (q) {
        var md = moodOf(q, lover), t = yearText(v, q, lover), one = t.sc.filter(function (x) { return !usedSc[x]; })[0];   // 앞 해와 같은 장면이면 다음 장면
        if (one) usedSc[one] = 1;
        return { q: q, md: md, t: t, one: one ? s1(one) : '앞 해의 흐름이 이어져요.' };
      });
      var key = g.ys.slice().sort(function (a, b) { return a.s - b.s; }), worst = key[0], best = key[key.length - 1];
      var tw = yearText(v, worst, lover), tb = yearText(v, best, lover), ca = [], tr = [], seen = {};
      var add = function (arr, t, pre) { if (t && !seen[t]) { seen[t] = 1; arr.push((pre || '') + t); } };
      tw.ca.forEach(function (t) { add(ca, t, worst.s < 0 && g.ys.length > 1 ? worst.y + '년: ' : ''); }); tb.tr.forEach(function (t) { add(tr, t, best.s > 0 && g.ys.length > 1 ? best.y + '년: ' : ''); });
      if (ca.length < 2) tb.ca.forEach(function (t) { if (ca.length < 2) add(ca, t); }); if (tr.length < 2) tw.tr.forEach(function (t) { if (tr.length < 2) add(tr, t); });
      var bas = '<ul class="cvp-bl">' + (S ? '<li>세운 지지 ' + esc(S.br_h || '') + ' 방합 ' + esc(S.el) + ' — ' + esc(nm.a) + '에게 ' + esc(S.a || '—') + ', ' + esc(nm.b) + '에게 ' + esc(S.b || '—') + '</li>' : '') +
        g.ys.map(function (q) { return '<li><b>' + q.y + '</b> ' + esc(q.gz) + ' · ' + esc(nm.a) + ' ' + esc((q.a && q.a.tg) || '—') + '/' + esc(relTerm(q.a && q.a.rel)) + '/' + esc((q.a && q.a.g) || '') + ' · ' + esc(nm.b) + ' ' + esc((q.b && q.b.tg) || '—') + '/' + esc(relTerm(q.b && q.b.rel)) + '/' + esc((q.b && q.b.g) || '') + (q.why.length ? ' — ' + esc(q.why.join('·')) : '') + '</li>'; }).join('') + '</ul>';
      var detail = (notes.length ? '<p>' + esc(notes.join(' ')) + '</p>' : '') + '<div class="cvp-k">해마다 자세히</div><ul>' + rows.map(function (r) { return '<li><b>' + r.q.y + '년</b> ' + esc(r.t.sc.join(' ')) + '</li>'; }).join('') + '</ul>' + sec('조심할 점', ca.slice(0, 2)) + sec('해 볼 것', tr.slice(0, 2));
      h += '<div class="cvp-card c-' + c + '"><div class="cvp-hd"><b>' + span + '</b><span class="cvp-tag">' + (S ? esc(SEA_PLAIN[S.el]) + (consult ? ' · ' + esc(S.br_h) : '') : '') + '</span><span class="cvp-badge">' + esc(badge) + '</span></div>' +
        who + (pairLine ? '<p class="cvp-mood">' + esc(pairLine) + '</p>' : '') +
        '<ul class="cvp-yrs">' + rows.map(function (r) { return '<li class="c-' + r.md.c + '"><b>' + r.q.y + '</b>' + (consult ? '<span class="cvp-gz">' + esc(r.q.gz) + '</span>' : '') + '<span class="cvp-mini">' + esc(SHORT[r.md.t] || r.md.t) + '</span><span class="cvp-yt">' + esc(r.one) + '</span></li>'; }).join('') + '</ul>' +
        grid([['조심', s1(String(ca[0] || '').replace(/^\d{4}년: /, '')), 'ca'], ['해 볼 것', s1(String(tr[0] || '').replace(/^\d{4}년: /, '')), 'tr']]) + more(detail, bas) + '</div>';
    });
    return h + '</div>';
  }
  // ── 만세력(상담자용, 솔직)
  var TYPE_BLUNT = {
    lover: { steady: '결혼 성사 쉬움 · 오래 감', storm: '애증형 · 이별·재결합 반복 경향', hard: '오래 가기 어려움 · 이별 경향 뚜렷', 'cool-rough': '끌림 약함 · 잔마찰 · 흐지부지 경향', calm: '끌림 약함 · 무난 · 정으로 감' },
    other: { steady: '합 우세 · 장기 협력 가능', storm: '합충 공존 · 기복 큼', hard: '충 우세 · 결별 경향', 'cool-rough': '결속 약함 · 잔마찰', calm: '무난' },
  };
  var LV_K = { high: '강', mid: '중', low: '약' };
  function consultHtml(v, o) {
    if (!v) return ''; o = o || {}; var esc = o.esc || esc0, lover = (o.rel || v.rel) === 'lover';
    var row = function (k, val, sub) { return '<div class="cv-row"><span class="cv-k">' + k + '</span><span class="cv-v">' + val + (sub ? '<span class="cv-s">' + sub + '</span>' : '') + '</span></div>'; };
    var yrs = function (arr) { return arr.length ? arr.map(function (q) { return '<b>' + q.y + '</b>(' + esc(q.gz) + ') ' + esc(q.why.join('·')); }).join('<br>') : '—'; };
    var h = '<section class="card cv-card"><div class="card-h"><h2>관계 판정 · 시기별 흐름</h2><span class="note">' + v.from + '~' + v.to + ' 세운 · 대운 30년 · 옛 명리 방식 그대로</span></div>';
    h += row('판정', '<b>' + (lover ? TYPE_BLUNT.lover : TYPE_BLUNT.other)[v.type] + '</b>');
    h += row('끌림', LV_K[v.bond.lv] + ' (' + v.bond.v + ')', esc(v.bond.why.map(function (x) { return x.term; }).join(' · ') || '합·배우자성 없음'));
    h += row('충돌', LV_K[v.clash.lv] + ' (' + v.clash.v + ')', esc(v.clash.why.map(function (x) { return x.term; }).join(' · ') || '충·형·원진 없음'));
    h += row('일간 십성', esc(v.names.b + '→' + v.names.a + ' ' + (v.stemTG.ab || '—') + ' · ' + v.names.a + '→' + v.names.b + ' ' + (v.stemTG.ba || '—')));
    if (v.decades.length) h += row('대운 구간', v.decades.map(function (d) { return '<b class="' + (d.lv === 'good' ? 'cv-g' : 'cv-b') + '">' + d.y0 + '~' + d.y1 + ' ' + (d.lv === 'good' ? '길' : '위기') + '</b> ' + esc(d.gz + ' · ' + d.why.join('·')); }).join('<br>'));
    if (lover) h += row('결혼 적기', v.promise.length ? v.promise.map(function (q) { return '<b>' + q.y + '</b>(' + esc(q.gz) + ')'; }).join(' · ') : '12년 안 뚜렷한 해 없음');
    h += row('세운 길', yrs(v.good));
    h += row('세운 위기', yrs(v.bad));
    h += periodsHtml(v, { rel: o.rel || v.rel, esc: esc, mode: 'consult' });
    h += '<p class="note">합·충·배우자성·흐름 점수의 겹침으로 본 경향이에요. 위기 해는 이별·별거·큰 다툼이 나기 쉬운 해, 길한 해는 관계 진전·약속이 쉬운 해로 읽어요.</p></section>';
    return h;
  }
  var CSS = '.cv-box{border:1px solid rgba(160,120,70,.35);border-radius:14px;padding:14px 16px;margin:12px 0;line-height:1.7}.cv-box p{margin:6px 0}.cv-h{font-weight:800;margin-top:14px!important}.cv-ul{margin:4px 0 6px;padding-left:18px}.cv-ul li{margin:3px 0}.cv-ul li.g::marker{color:#3f8f5a}.cv-ul li.b::marker{color:#d2462f}.cv-chip{display:inline-block;padding:1px 10px;border-radius:999px;margin:2px 6px 2px 0;font-weight:800;color:#fff;background:#3f8f5a}.cv-tip{font-size:.94em}.cv-note{font-size:.86em;opacity:.75}.lc-cv .cv-box{border:0;padding:0;margin:0}' +
    '.cv-chip.b{background:#d2462f}' +
    '.cvp{margin-top:10px}.cvp-ttl{font-weight:800;margin:14px 0 6px;font-size:15px}' +
    '.cvp-rib{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:8px 0 4px}.cvp-rib span{display:flex;flex-direction:column;align-items:center;padding:5px 2px;border-radius:8px;background:rgba(160,120,70,.12);line-height:1.2}.cvp-rib b,.cvp-rib i{white-space:nowrap;overflow-wrap:normal;word-break:normal}.cvp-rib b{font-size:12px}.cvp-rib i{font-style:normal;font-size:12px;font-weight:700;opacity:.9}.cvp-rib .c-g{background:#3f8f5a;color:#fff}.cvp-rib .c-b{background:#d2462f;color:#fff}.cvp-rib .c-m{background:#c98a2b;color:#fff}.cvp-rib .cvp-now{outline:2px solid var(--ink,#1d2230);outline-offset:2px}' +
    '.cvp-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;opacity:.8;margin:2px 0 8px!important}.cvp-leg span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px;background:rgba(160,120,70,.3)}.cvp-leg .c-g::before{background:#3f8f5a}.cvp-leg .c-m::before{background:#c98a2b}.cvp-leg .c-b::before{background:#d2462f}' +
    '.cvp-card{border:1px solid rgba(160,120,70,.3);border-left:4px solid #b9a888;border-radius:12px;padding:10px 13px;margin:10px 0;line-height:1.6}.cvp-card.c-g{border-left-color:#3f8f5a}.cvp-card.c-b{border-left-color:#d2462f}.cvp-card.c-m{border-left-color:#c98a2b}' +
    '.cvp-hd{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}.cvp-hd b{font-size:1.06em}.cvp-tag{font-size:.84em;opacity:.7}.cvp-badge{margin-left:auto;font-size:.8em;font-weight:800;padding:1px 9px;border-radius:999px;background:rgba(160,120,70,.14)}.c-g .cvp-badge{background:#3f8f5a;color:#fff}.c-b .cvp-badge{background:#d2462f;color:#fff}.c-m .cvp-badge{background:#c98a2b;color:#fff}' +
    '.cvp-mood{margin:6px 0 4px!important;font-weight:700}.cvp-who{display:flex;flex-wrap:wrap;gap:4px 6px;margin:6px 0 2px!important}.cvp-who span{font-size:.84em;padding:1px 8px;border-radius:999px;background:rgba(160,120,70,.12)}' +
    '.cvp-g{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:6px 0 2px;font-size:.95em}.cvp-g dt{font-size:.8em;font-weight:800;padding:1px 7px;border-radius:6px;align-self:start;margin-top:2px;white-space:nowrap;background:rgba(160,120,70,.14)}.cvp-g dt.ca{background:#d2462f;color:#fff}.cvp-g dt.tr{background:#3f8f5a;color:#fff}.cvp-g dd{margin:0}' +
    '.cvp-yrs{list-style:none;padding:0!important;margin:8px 0 4px!important}.cvp-yrs li>b{white-space:nowrap;overflow-wrap:normal;word-break:normal;font-variant-numeric:tabular-nums}.cvp-yrs li{display:grid;grid-template-columns:3em auto 1fr;gap:6px;align-items:baseline;padding:4px 0;border-top:1px dashed rgba(160,120,70,.25)}.cvp-yrs li:first-child{border-top:0}.cvp-gz{display:none}.cvp-mini{font-size:.76em;font-weight:800;padding:0 7px;border-radius:999px;background:rgba(160,120,70,.14);white-space:nowrap}.cvp-yrs .c-g .cvp-mini{background:#3f8f5a;color:#fff}.cvp-yrs .c-b .cvp-mini{background:#d2462f;color:#fff}.cvp-yrs .c-m .cvp-mini{background:#c98a2b;color:#fff}.cvp-yt{font-size:.94em}' +
    '.cvp-more{margin-top:6px;font-size:.93em}.cvp-more>summary{cursor:pointer;font-weight:700;font-size:.9em;opacity:.8;padding:8px 0 6px;min-height:24px}.cvp-more p{margin:6px 0}.cvp-k{font-size:.84em;font-weight:800;opacity:.75;margin-top:8px}.cvp-card ul:not(.cvp-yrs){margin:2px 0 4px;padding-left:18px}.cvp-card li{margin:2px 0}' +
    '.cvp-basis{margin-top:8px;font-size:.88em;opacity:.85}.cvp-basis summary{cursor:pointer;font-weight:700;padding:6px 0}.cvp-bl{padding-left:16px!important}.cvp-basis.open{border-top:1px dashed rgba(160,120,70,.35);padding-top:6px}' +
    // 휴대폰(2026-12-16 모바일 점검): 카드 여백·해마다 줄 칸을 줄여 글 칸을 넓힌다
    '@media (max-width:520px){.cvp-card{padding:10px 11px}.cvp-rib{gap:4px;grid-template-columns:repeat(4,1fr)}.cvp-rib b,.cvp-rib i{font-size:13px}.cvp-g{gap:4px 8px}.cvp-g dt{padding:1px 6px}.cvp-yrs li{grid-template-columns:2.8em auto 1fr;gap:5px}.cvp-hd .cvp-badge{font-size:.78em}}' +
    '.cv-card .cv-row{display:grid;grid-template-columns:84px 1fr;gap:8px;padding:7px 0;border-top:1px dashed var(--line,#ddd);font-size:14px;line-height:1.55}.cv-card .cv-k{color:var(--ink-3,#888);font-weight:700}.cv-card .cv-s{display:block;color:var(--ink-3,#888);font-size:12.5px}.cv-g{color:var(--good,#3f8f5a)}.cv-b{color:var(--bad,#d2462f)}';
  function injectCss() { try { var d = root.document; if (!d || d.getElementById('cv-style')) return; var s = d.createElement('style'); s.id = 'cv-style'; s.textContent = CSS + MIND_CSS; d.head.appendChild(s); } catch (e) { } }
  root.MantraCompatVerdict = { build: build, plainHtml: plainHtml, consultHtml: consultHtml, injectCss: injectCss, VERSION: VERSION, _brRel: brRel, periodsHtml: periodsHtml, mindHtml: mindHtml, MIND: MIND, MIND_MID: MIND_MID };
})(typeof window !== 'undefined' ? window : globalThis);
