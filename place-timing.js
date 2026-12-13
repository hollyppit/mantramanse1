/* 명당 찾아가기·거주지 이사에 좋은 시기 (2026-12-13)
   새 길흉 규칙을 만들지 않고, 이미 있는 계산만 묶는다.
   · 날: 엔진 택일(M.pickDays — 내 사주와의 충·형·합, 귀인일, 12건제, 용신 오행, 손 없는 날)
   · 달: 엔진 월운 점수(M.wolun — 이 사주에 순풍인 달)
   · 이사 방향 금기: 공간·명당 엔진(MantraFengshui.overlay — 그해 삼살·오황, 그달 오황)
   명당은 '여행·출발' 택일에 그 장소 방향·장소 기운 오행이 날에 실리는 경우를 조금 더 높게 본다. 원국·점수 계산은 바꾸지 않는다(읽기 전용). */
(function (G) {
  'use strict';
  var EL = ['목', '화', '토', '금', '수'], WD = ['일', '월', '화', '수', '목', '금', '토'];
  var mod = function (a, n) { return ((a % n) + n) % n; };
  var kstYM = function (ms) { var d = new Date(ms + 9 * 3600e3); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
  var dayLabel = function (r) { return r.y + '.' + r.m + '.' + r.d + '(' + WD[r.dow] + ')'; };
  // 다음 12개월(지금 달 포함)의 월운 — [{y, m(양력 시작 달), startMs, endMs, b, termName, score, band}]
  function months12(M, ch, nowMs) {
    var y0 = kstYM(nowMs)[0], all = [];
    [y0 - 1, y0, y0 + 1].forEach(function (Y) { try { M.wolun(ch, Y).forEach(function (x) { all.push(x); }); } catch (e) { } });
    all.sort(function (a, b) { return a.startMs - b.startMs; });
    var out = [];
    all.forEach(function (x, i) {
      var end = all[i + 1] ? all[i + 1].startMs : x.startMs + 30 * 864e5; if (end <= nowMs || out.length >= 12) return;
      var ym = kstYM(x.startMs); out.push({ y: ym[0], m: ym[1], startMs: x.startMs, endMs: end, b: x.b, termName: x.termName, score: x.score ? x.score.total : null, band: x.score ? x.score.band : '' });
    });
    return out;
  }
  var monthLabel = function (m) { var a = kstYM(m.startMs), b = kstYM(m.endMs - 864e5); return a[0] + '.' + a[1] + '.' + a[2] + '~' + (b[0] !== a[0] ? b[0] + '.' : '') + b[1] + '.' + b[2] + (m.termName ? '(' + m.termName + ' 달)' : ''); };
  // 이사: 그해 삼살·오황, 그달 오황이 그 방향이면 피한다. dir 은 기준 지역에서 본 8방위('남', '남서' …).
  function yearBlock(F, Y, dir) {
    var o = F.overlay(null, Y, null), why = [], warn = [];
    if (o.samsal.dir === dir) why.push('삼살 방위'); else if (dir && dir.length === 2 && dir.indexOf(o.samsal.dir) >= 0) warn.push('삼살 방위(' + o.samsal.dir + ')와 맞닿은 방향');
    var five = o.cells.filter(function (c) { return c.yearStar === 5; })[0]; if (five && five.dir === dir) why.push('오황 방위');
    return { Y: Y, ok: !why.length, why: why, warn: warn, samsal: o.samsal.dir };
  }
  function monthBlock(F, Y, b, dir) { var o = F.overlay(null, Y, F.monthIndexFromBranch(b)), c = o.cells.filter(function (x) { return x.monthStar === 5; })[0]; return !!(c && c.dir === dir); }
  // 이사 시기 공용 계산(후보마다 다시 계산하지 않도록 한 번만): 달 12개, 날 120일
  function moveBase(M, ch, F, ymd, nowMs) {
    var ms = months12(M, ch, nowMs), days = [];
    try { days = M.pickDays(ch, 'move', ymd[0], ymd[1], ymd[2], 120); } catch (e) { days = []; }
    return { months: ms, days: days, F: F };
  }
  // 한 방향의 이사 시기: 올해·내년·내후년 가능 여부, 좋은 달 3개, 좋은 날 5개
  function moveFor(base, dir, ymd) {
    var F = base.F; if (!F || !dir || dir === '중앙') return null;
    var Y0 = F.lichunYear(ymd[0], ymd[1], ymd[2]), years = [Y0, Y0 + 1, Y0 + 2].map(function (Y) { return yearBlock(F, Y, dir); });
    var yOk = {}; years.forEach(function (y) { yOk[y.Y] = y.ok; });
    var mm = base.months.map(function (m) {
      var Y = F.lichunYear(m.y, m.m, 15), blocked = yOk[Y] === false ? '그해 ' + years.filter(function (y) { return y.Y === Y; })[0].why.join('·') : monthBlock(F, Y, m.b, dir) ? '그달 오황 방위' : '';
      return Object.assign({}, m, { blocked: blocked });
    });
    var good = mm.filter(function (m) { return !m.blocked && m.score != null && (m.band === '순풍' || m.band === '보통'); }).sort(function (a, b) { return b.score - a.score || a.startMs - b.startMs; }).slice(0, 3).sort(function (a, b) { return a.startMs - b.startMs; });
    var inBlocked = function (r) { var t = Date.UTC(r.y, r.m - 1, r.d, 3) - 9 * 3600e3; return mm.some(function (m) { return m.blocked && t >= m.startMs && t < m.endMs; }); };
    var days = base.days.filter(function (r) { return (r.grade === '길일' || r.grade === '양호') && !inBlocked(r); }).sort(function (a, b) { return b.score - a.score || a.jdn - b.jdn; }).slice(0, 5).sort(function (a, b) { return a.jdn - b.jdn; });
    var now = years[0], next = years.filter(function (y) { return y.ok; })[0];
    var head = now.ok ? '올해(' + now.Y + '년) 이 방향 이사를 막는 방위 금기는 없습니다.' : '올해(' + now.Y + '년)는 이 방향이 ' + now.why.join('·') + '라 전통적으로 이사를 피합니다' + (next ? '. ' + next.Y + '년부터 괜찮아집니다.' : '.');
    if (!good.length && !days.length) head += ' 앞으로 열두 달 안에는 이 방향으로 옮기기 좋은 달이 없습니다.';
    return { dir: dir, years: years, head: head + (now.warn.length ? ' (' + now.warn.join('·') + '이라 날짜를 더 신중히 고르세요.)' : ''), months: good, monthsText: good.map(monthLabel), days: days, daysText: days.map(function (r) { return dayLabel(r) + ' ' + r.grade; }) };
  }
  // 명당 찾아가기: '여행·출발' 택일(60일) 가운데, 날의 천간·지지 오행이 그 장소의 방향 오행이나 장소 기운 오행과 같으면 +6.
  function visitBase(M, ch, ymd) { try { return M.pickDays(ch, 'trip', ymd[0], ymd[1], ymd[2], 60); } catch (e) { return []; } }
  function visitFor(M, list, els) {
    var want = (els || []).filter(function (e) { return EL.indexOf(e) >= 0; }).map(function (e) { return EL.indexOf(e); });
    var sc = list.filter(function (r) { return r.grade === '길일' || r.grade === '양호'; }).map(function (r) {
      var se = M.stemEl(r.pillar.s), be = M.BR_EL ? M.BR_EL[r.pillar.b] : null, hit = want.indexOf(se) >= 0 || (be != null && want.indexOf(be) >= 0);
      return { r: r, v: r.score + (hit ? 6 : 0), hit: hit };
    }).sort(function (a, b) { return b.v - a.v || a.r.jdn - b.r.jdn; }).slice(0, 3).sort(function (a, b) { return a.r.jdn - b.r.jdn; });
    return sc.map(function (x) { return { y: x.r.y, m: x.r.m, d: x.r.d, grade: x.r.grade, score: x.r.score, hit: x.hit, text: dayLabel(x.r) + (x.hit ? ' · 그곳 기운이 실리는 날' : '') }; });
  }
  G.MantraPlaceTiming = { VERSION: 'place-timing-20261213', months12: months12, moveBase: moveBase, moveFor: moveFor, visitBase: visitBase, visitFor: visitFor, yearBlock: yearBlock,
    NOTE: '시기는 이 사주의 월운·택일 점수와 전통 이사 방위 금기(삼살·오황)를 묶은 참고입니다. 실제 일정·형편이 먼저입니다.' };
})(typeof window !== 'undefined' ? window : globalThis);
