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
  var VERSION = 'compat-verdict-1-2026-12-16';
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
      var s = 0, why = [], plain = [];
      var side = function (who, d, x, g, other) {
        var rr = brRel(x.b, d.b), n = who;
        if (rr.indexOf('충') >= 0) { s -= 3; why.push(n + ' 일지 충'); plain.push(poss(n) + ' 생활이 크게 흔들려 관계까지 흔들리기 쉬워요'); }
        else if (rr.indexOf('형') >= 0 || rr.indexOf('원진') >= 0) { s -= 1; why.push(n + ' 일지 ' + (rr.indexOf('형') >= 0 ? '형' : '원진')); plain.push(n + ' 쪽 예민함이 커져 말다툼이 늘기 쉬워요'); }
        if (rr.indexOf('육합') >= 0) { s += 2; why.push(n + ' 일지 육합'); plain.push(n + ' 쪽 마음이 관계로 기울어요'); }
        if (g && SPOUSE[g].indexOf(x.stemTG) >= 0) { s += 1; why.push(n + ' 배우자성(' + x.stemTG + ')'); plain.push(n + ' 쪽에 짝을 찾는 마음이 강해져요'); }
        if (g && CUT[g].indexOf(x.stemTG) >= 0) { s -= 2; why.push(n + ' ' + x.stemTG + '(배우자 극)'); plain.push(n + ' 쪽에 ' + (g === 'M' ? '돈·경쟁 문제로 상대에게 소홀해지기' : '말이 날카로워지기') + ' 쉬워요'); }
      };
      side(nm.a, dA, xa, gA); side(nm.b, dB, xb, gB);
      var ca = +xa.combined, cb = +xb.combined;
      if (ca >= 18 && cb >= 18) { s += 1; why.push('두 사람 흐름 모두 좋음'); plain.push('두 사람 모두 형편이 풀려 여유가 생겨요'); }
      if (ca <= -12 && cb <= -12) { s -= 2; why.push('두 사람 흐름 모두 조심'); plain.push('두 사람 모두 힘든 해라 서로 기댈 여유가 줄어요'); }
      else if ((ca >= 18 && cb <= -12) || (cb >= 18 && ca <= -12)) { why.push('흐름 엇갈림'); plain.push('한 사람만 잘 풀려 속도 차이가 서운함이 되기 쉬워요'); }
      var gz = M.gzNameK ? M.gzNameK(xa) : '';
      years.push({ y: Y, gz: gz, s: s, lv: s >= 3 ? 'good' : s <= -3 ? 'crisis' : 'plain', why: why, plain: plain,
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

    return { version: VERSION, rel: rel, lover: lover, names: nm, gender: { a: gA, b: gB }, bond: { lv: bondLv, v: bond, why: bW }, clash: { lv: clashLv, v: clash, why: cW },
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
    if (lover && v.promise.length) h += '<p class="cv-h">함께하자는 이야기가 나오기 쉬운 해</p><p class="cv-yrs">' + v.promise.map(function (q) { return '<span class="cv-chip g">' + q.y + '</span>'; }).join('') + '</p>';
    var good = v.good.filter(function (q) { return !(lover && v.promise.some(function (p) { return p.y === q.y; })); });
    if (good.length) h += '<p class="cv-h">관계가 좋아지기 쉬운 해</p>' + yl(good, 'g');
    if (v.bad.length) h += '<p class="cv-h">위기가 오기 쉬운 해</p>' + yl(v.bad, 'b') + '<p class="cv-tip">이 해에는 큰 결정(이사·돈·결혼 날짜)을 서두르지 말고, 다툼은 그날 풀고 넘어가세요.</p>';
    if (!good.length && !v.bad.length && !v.promise.length) h += '<p class="cv-h">앞으로 몇 해</p><p>앞으로 ' + (v.to - v.from + 1) + '년 안에는 관계가 크게 좋아지거나 흔들리는 해가 뚜렷하지 않아요. 잔잔하게 흘러가는 시기예요.</p>';
    h += '<p class="cv-note">옛 명리 방식으로 본 경향이에요. 그 해에 꼭 헤어지거나 결혼한다는 뜻은 아니고, 미리 알고 대비하라는 표시예요.</p></div>';
    return h;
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
    h += '<p class="note">합·충·배우자성·흐름 점수의 겹침으로 본 경향입니다. 위기 해는 이별·별거·큰 다툼이 나기 쉬운 해, 길한 해는 관계 진전·약속이 쉬운 해로 읽습니다.</p></section>';
    return h;
  }
  var CSS = '.cv-box{border:1px solid rgba(160,120,70,.35);border-radius:14px;padding:14px 16px;margin:12px 0;line-height:1.7}.cv-box p{margin:6px 0}.cv-h{font-weight:800;margin-top:14px!important}.cv-ul{margin:4px 0 6px;padding-left:18px}.cv-ul li{margin:3px 0}.cv-ul li.g::marker{color:#3f8f5a}.cv-ul li.b::marker{color:#d2462f}.cv-chip{display:inline-block;padding:1px 10px;border-radius:999px;margin:2px 6px 2px 0;font-weight:800;color:#fff;background:#3f8f5a}.cv-tip{font-size:.94em}.cv-note{font-size:.86em;opacity:.75}.lc-cv .cv-box{border:0;padding:0;margin:0}' +
    '.cv-card .cv-row{display:grid;grid-template-columns:84px 1fr;gap:8px;padding:7px 0;border-top:1px dashed var(--line,#ddd);font-size:14px;line-height:1.55}.cv-card .cv-k{color:var(--ink-3,#888);font-weight:700}.cv-card .cv-s{display:block;color:var(--ink-3,#888);font-size:12.5px}.cv-g{color:var(--good,#3f8f5a)}.cv-b{color:var(--bad,#d2462f)}';
  function injectCss() { try { var d = root.document; if (!d || d.getElementById('cv-style')) return; var s = d.createElement('style'); s.id = 'cv-style'; s.textContent = CSS; d.head.appendChild(s); } catch (e) { } }
  root.MantraCompatVerdict = { build: build, plainHtml: plainHtml, consultHtml: consultHtml, injectCss: injectCss, VERSION: VERSION, _brRel: brRel };
})(typeof window !== 'undefined' ? window : globalThis);
