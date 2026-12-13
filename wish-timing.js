/* 소원별 방문·행동 시기 (2026-12-13) — 사주 쪽 모듈(장소를 모름)
   대운 → 세운 → 월운 → 일진을 위에서 아래로 쌓아, 그 시기가 이 소원에 맞는지 본다.
   · 시기 한 칸의 값 = 50 + 소원 기운 맞춤(MantraWishSaju.fitOfEls: 필요 기운이 들어오면 +, 더하지 않을 기운이면 −)×25
                     + 엔진 운 점수(evaluateLuck ownFit, −60~+60을 −1~+1로)×20
                     + 윗단 운의 바탕(월운은 세운·대운, 일진은 월운) — 큰 흐름이 나쁘면 작은 운이 좋아도 크게 오르지 않게.
   · 일진은 엔진 택일(M.pickDays '여행·출발')의 길일 점수를 함께 쓴다(사주와 충·형·합, 귀인일, 12건제).
   · 연애·결혼은 운의 지지가 배우자 자리(일지)와 합이면 더하고 충이면 뺀다.
   · 엔진 값은 읽기만 한다. 사용: MantraWishTiming.plan(Manse, ch, wishAnalysis, { now, ymd, days }) */
(function (G) {
  'use strict';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var kst = function (ms) { var d = new Date(ms + 9 * 3600e3); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
  function elsOf(M, p) { return [M.stemEl(p.s), M.stemEl(M.mainHidden(p.b))]; }
  function spouseRel(M, ch, p) {
    var db = ch.pillars.day.b, rel = M.relationsAmong([{ id: 'n', s: ch.pillars.day.s, b: db }, { id: 't', s: p.s, b: p.b }]), v = 0, t = '';
    rel.forEach(function (r) { if (r.type === '육합' || r.type === '반합' || r.type === '삼합') { v = Math.max(v, 8); t = '배우자 자리(일지)와 합'; } else if (r.type === '충') { v = Math.min(v, -10); t = '배우자 자리(일지)와 충'; } });
    return { v: v, t: t };
  }
  function cell(M, ch, an, p, eng, parent, love) {
    var W = G.MantraWishSaju, fit = W.fitOfEls(an, elsOf(M, p)), e = eng == null ? 0 : clamp(eng / 60, -1, 1), sp = love ? spouseRel(M, ch, p) : { v: 0, t: '' };
    var v = 50 + fit * 25 + e * 20 + sp.v + (parent || 0);
    var why = [];
    var ins = elsOf(M, p).map(function (el) { var n = an.needs.filter(function (x) { return x.el === el; })[0], a = an.avoid.filter(function (x) { return x.el === el; })[0]; return n ? '채울 기운 ' + M.EL_K[el] + ' 들어옴' : a ? M.EL_K[el] + ' 기운(' + a.role + ') 들어옴' : ''; }).filter(Boolean);
    if (ins.length) why.push(ins.filter(function (x, i) { return ins.indexOf(x) === i; }).join(', '));
    if (eng != null) why.push('운 흐름 ' + (e >= 0.35 ? '순함' : e <= -0.35 ? '거셈' : '무난'));
    if (sp.t) why.push(sp.t);
    return { v: Math.round(clamp(v, 0, 100)), fit: Math.round(fit * 100) / 100, why: why };
  }
  var grade = function (v) { return v >= 68 ? '좋음' : v >= 55 ? '괜찮음' : v >= 42 ? '보통' : '불리'; };
  function plan(M, ch, an, opts) {
    opts = opts || {}; var now = opts.now || Date.now(), ymd = opts.ymd || kst(now), love = an.wish.id === 'love';
    // 대운: 지금과 다음
    var dl = ch.daeun && ch.daeun.list || [], di = -1; dl.forEach(function (x, i) { if (x.startMs <= now) di = i; });
    var dz = [dl[di], dl[di + 1]].filter(Boolean).map(function (x) { var c = cell(M, ch, an, x, x.ev ? x.ev.ownFit : null, 0, love); return { startYear: x.startYear, startAge: x.startAge, s: x.s, b: x.b, v: c.v, grade: grade(c.v), why: c.why }; });
    var dNow = dz[0] ? dz[0].v - 50 : 0;
    // 세운: 올해부터 3년
    var Y0 = ymd[0], years = [];
    try { M.seunRange(ch, Y0, Y0 + 2).forEach(function (x) { var c = cell(M, ch, an, x, x.ev ? x.ev.ownFit : null, dNow * 0.3, love); years.push({ Y: x.year, s: x.s, b: x.b, v: c.v, grade: grade(c.v), why: c.why }); }); } catch (e) { }
    var yV = {}; years.forEach(function (y) { yV[y.Y] = y.v - 50; });
    // 월운: 앞으로 12개월
    var all = []; [Y0 - 1, Y0, Y0 + 1, Y0 + 2].forEach(function (Y) { try { M.wolun(ch, Y).forEach(function (x) { all.push(x); }); } catch (e) { } });
    all.sort(function (a, b) { return a.startMs - b.startMs; });
    var months = [];
    all.forEach(function (x, i) {
      var end = all[i + 1] ? all[i + 1].startMs : x.startMs + 30 * 864e5; if (end <= now || months.length >= 12) return;
      var a = kst(x.startMs), sajuY = a[1] < 2 || (a[1] === 2 && a[2] < 4) ? a[0] - 1 : a[0];
      var c = cell(M, ch, an, x, x.score ? x.score.total : null, (yV[sajuY] || 0) * 0.35 + dNow * 0.15, love), b = kst(end - 864e5);
      months.push({ startMs: x.startMs, endMs: end, label: a[0] + '.' + a[1] + '.' + a[2] + '~' + (b[0] !== a[0] ? b[0] + '.' : '') + b[1] + '.' + b[2] + (x.termName ? '(' + x.termName + ' 달)' : ''), s: x.s, b: x.b, v: c.v, grade: grade(c.v), why: c.why });
    });
    // 일진: 앞으로 n일(기본 60), 택일 점수와 함께
    var days = [], n = opts.days || 60, list = [];
    try { list = M.pickDays(ch, 'trip', ymd[0], ymd[1], ymd[2], n); } catch (e) { list = []; }
    list.forEach(function (r) {
      var t = Date.UTC(r.y, r.m - 1, r.d, 3) - 9 * 3600e3, mo = months.filter(function (m) { return t >= m.startMs && t < m.endMs; })[0];
      var c = cell(M, ch, an, r.pillar, null, (mo ? mo.v - 50 : 0) * 0.3 + clamp((r.score - 62) / 38, -1, 1) * 15, love);
      days.push({ y: r.y, m: r.m, d: r.d, dow: r.dow, jdn: r.jdn, label: r.y + '.' + r.m + '.' + r.d + '(' + WD[r.dow] + ')', taek: r.score, taekGrade: r.grade, v: c.v, grade: grade(c.v), why: c.why.concat(r.grade === '길일' ? ['택일 길일'] : r.grade === '피할 날' ? ['택일 피할 날'] : []) });
    });
    var bestM = months.filter(function (m) { return m.v >= 55; }).sort(function (a, b) { return b.v - a.v || a.startMs - b.startMs; }).slice(0, 3).sort(function (a, b) { return a.startMs - b.startMs; });
    var bestD = days.filter(function (d) { return d.v >= 55 && d.taekGrade !== '피할 날'; }).sort(function (a, b) { return b.v - a.v || a.jdn - b.jdn; }).slice(0, 5).sort(function (a, b) { return a.jdn - b.jdn; });
    var avoidM = months.filter(function (m) { return m.v < 42; }).map(function (m) { return m.label; });
    var head = (dz[0] ? '지금 대운(' + dz[0].startYear + '년부터)은 이 소원에 ' + dz[0].grade + ', ' : '') + (years[0] ? '올해(' + years[0].Y + ')는 ' + years[0].grade : '') + (years[1] ? ', 내년은 ' + years[1].grade : '') + '입니다.';
    return { wish: an.wish, daeun: dz, years: years, months: months, days: days, bestMonths: bestM, bestDays: bestD, avoidMonths: avoidM, head: head,
      note: '대운·세운·월운·일진과 택일을 전통 명리 기준으로 묶은 참고 시기입니다. 결과를 약속하지 않습니다.' };
  }
  G.MantraWishTiming = { VERSION: 'wish-timing-20261213', plan: plan, grade: grade };
})(typeof window !== 'undefined' ? window : globalThis);
