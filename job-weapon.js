/* 직업 = 무기 × 쓰는 방식 (2026-11-28) — 만세력 특기·적성 탭 SECTION 03 과 유료 커리어 장이 같이 쓰는 판정.
   · 무기(무엇을): /weapon.js MantraWeapon.analyze 의 1순위 주무기 오행·십성 그대로(2순위는 재료 보조).
   · 쓰는 방식(어떻게): 십성 다섯 갈래 — 인성 가르치고 전하기 · 식상 직접 만들기 · 재성 팔고 운영하기 · 관성 기준 안에서 책임지기 · 비겁 내 이름으로 버티기.
     순위: 그 십성 오행의 통합 용신 역할(용신 2 · 희신 1 · 한신 0 · 구신 −1 · 기신 −2, 주무기 '활용 유리도'와 같은 기준) → 같으면 엔진 업무 방식 축(careerProfile.workStyle) 가까운 쪽.
     기신·구신 방식은 추천에서 내리고 '무기는 통하지만 대가가 큰 방식'으로 표시만.
   · 직업: 직업 DB(wealth-career-jobs.js 92개)에 재료(els, 이미 있음)와 방식(ways, 이 파일이 꼬리표를 붙임)이 있고, 무기 재료 × 상위 방식 두 개가 만나는 직업을 고른다.
     진입 조건(barrier) 꼬리표는 손대지 않는다. 표시 전용 — 엔진·주무기 판정·용신은 바꾸지 않는다. */
(function (G) {
  'use strict';
  var VERSION = 'job-weapon-20261128-1';
  var EL_K = ['목', '화', '토', '금', '수'], EL_H = ['木', '火', '土', '金', '水'], GN = ['비겁', '식상', '재성', '관성', '인성'];
  // 방식 다섯 갈래(g = 일간 기준 십성 묶음 번호, weapon.js 와 같음)
  var WAYS = [
    { g: 4, id: 'teach', name: '가르치고 전하기', tg: '인성', verb: '가르치고 전하는', axis: { independence: '조직', interaction: '정보', execution: '분석' } },
    { g: 1, id: 'make', name: '직접 만들기', tg: '식상', verb: '직접 만드는', axis: { creation: '창작', execution: '실행' } },
    { g: 2, id: 'sell', name: '팔고 운영하기', tg: '재성', verb: '팔고 운영하는', axis: { interaction: '사람', creation: '관리', execution: '실행' } },
    { g: 3, id: 'duty', name: '기준 안에서 책임지기', tg: '관성', verb: '기준 안에서 책임지는', axis: { independence: '조직', stability: '안정', creation: '관리' } },
    { g: 0, id: 'self', name: '내 이름으로 버티기', tg: '비겁', verb: '내 이름으로 버티는', axis: { independence: '독립', stability: '변화' } },
  ];
  var WAY_BY = {}; WAYS.forEach(function (w) { WAY_BY[w.id] = w; });
  var UF = { '용신': 2, '희신': 1, '한신': 0, '구신': -1, '기신': -2 };
  // 직업 꼬리표: 직업 DB 의 활동 분야(cats)·수익 유형(types)·업무 환경(env)에서 방식 비중을 매긴다(직업 DB 에 ways 가 있으면 그것을 쓴다)
  function waysOfJob(j) {
    if (j.ways) return j.ways;
    var c = j.cats || {}, t = j.types || {}, e = j.env || {}, n = function (x) { return +x || 0; };
    var raw = {
      teach: n(c.education) + 0.4 * n(c.communication) + n(t.edu),
      make: n(c.creative) + 0.7 * n(c.technical) + 0.5 * n(c.research) + n(t.prod) + 0.6 * n(t.tech),
      sell: n(c.sales) + n(c.business) + 0.8 * n(c.asset) + n(t.biz) + 0.5 * n(t.net),
      duty: n(c.organization) + n(c.public) + 0.8 * n(c.management) + n(t.org),
      self: (e.org === 'ind' ? 1 : e.org === 'mix' ? 0.4 : 0) + (e.team === 'solo' ? 0.5 : 0) + 0.3 * n(t.net),
    };
    var top = Math.max.apply(null, Object.keys(raw).map(function (k) { return raw[k]; })) || 1, out = {};
    Object.keys(raw).forEach(function (k) { var v = raw[k] / top; if (v >= 0.25) out[k] = Math.round(v * 100) / 100; });
    return out;
  }
  function tagJobs(jobs) { (jobs || []).forEach(function (j) { if (!j._ways) j._ways = waysOfJob(j); }); return jobs; }
  // 방식 순위: 용신 역할 → 업무 방식 축
  function rankWays(M, ch) {
    var roles = ch.unified && ch.unified.roles || {}, dEl = Math.floor(ch.pillars.day.s / 2) % 5, ws = null;
    try { ws = M.careerProfile ? M.careerProfile(ch).workStyle : null; } catch (e) { ws = null; }
    return WAYS.map(function (w) {
      var el = (dEl + w.g) % 5, role = String(roles[el] || '').replace(/^조건부 /, ''), r = UF[role] != null ? UF[role] : 0, fit = 0, nAx = 0;
      if (ws) Object.keys(w.axis).forEach(function (a) { var x = ws[a]; if (!x) return; nAx++; var side = x.value >= 50 ? x.left : x.right, v = Math.max(x.value, x.other) / 100; fit += side === w.axis[a] ? v : 1 - v; });
      return { id: w.id, g: w.g, name: w.name, tg: w.tg, verb: w.verb, el: el, role: role || '한신', r: r, axisFit: nAx ? Math.round(fit / nAx * 100) / 100 : 0.5, costly: r < 0 };
    }).sort(function (a, b) { return b.r - a.r || b.axisFit - a.axisFit || a.g - b.g; });
  }
  // 직업 고르기: 재료(무기 오행 비중) × 방식(상위 두 방식 비중)
  function judge(M, ch, opt) {
    opt = opt || {};
    var W = G.MantraWeapon, D = G.MantraWealthCareerData; if (!W || !D || !D.JOBS) return null;
    var A; try { A = W.analyze(M, ch); } catch (e) { return null; } if (!A || !A.ok) return null;
    var list = A.weapons.length ? A.weapons : (A.complex || []); if (!list.length) return { ok: false, reason: 'none', A: A };
    var w1 = list[0], w2 = list[1] || null, ways = rankWays(M, ch), good = ways.filter(function (x) { return !x.costly; }), pick = (good.length >= 2 ? good : ways).slice(0, 2);
    var jobs = tagJobs(D.JOBS.filter(function (j) { return j.on !== false; }));
    var scored = jobs.map(function (j) {
      var mat = (j.els && j.els[EL_K[w1.el]]) || 0, mat2 = w2 && j.els ? (j.els[EL_K[w2.el]] || 0) * 0.5 : 0, wy = j._ways || {};
      var a = wy[pick[0].id] || 0, b = pick[1] ? (wy[pick[1].id] || 0) * 0.7 : 0, way = a >= b ? pick[0] : pick[1];
      var s = (mat + mat2) * (a + b);
      return { j: j, s: Math.round(s * 1000) / 1000, mat: mat, way: way, wayV: Math.max(a, b / 0.7 || 0) };
    }).filter(function (x) { return x.s > 0 && x.mat > 0 && x.wayV >= 0.25; }).sort(function (a, b) { return b.s - a.s || a.j.id.localeCompare(b.j.id); });
    // 같은 방식만 줄 세우지 않게: 상위 두 방식에서 번갈아(각 방식 최소 2개, 있으면)
    var n = opt.n || 6, byWay = {}, out = [];
    scored.forEach(function (x) { (byWay[x.way.id] = byWay[x.way.id] || []).push(x); });
    var q = pick.map(function (p) { return (byWay[p.id] || []).slice(); });
    while (out.length < n && (q[0].length || (q[1] && q[1].length))) { [0, 1].forEach(function (i) { if (out.length < n && q[i] && q[i].length) out.push(q[i].shift()); }); }
    var matK = EL_K[w1.el] + '(' + EL_H[w1.el] + ')';
    out = out.map(function (x, i) { return { rank: i + 1, id: x.j.id, name: x.j.name, job: x.j, way: x.way, mat: x.mat, score: x.s, why: matK + ' 무기를 ' + x.way.verb + ' 방식으로 쓰는 일' }; });
    var costly = ways.filter(function (x) { return x.costly; });
    return { ok: true, version: VERSION, weapon: { el: w1.el, elK: EL_K[w1.el], elH: EL_H[w1.el], group: w1.group, groupName: GN[w1.group], title: G.MantraWeaponData && G.MantraWeaponData.el ? G.MantraWeaponData.el[w1.el].title : '' }, weapon2: w2 ? { el: w2.el, elK: EL_K[w2.el], groupName: GN[w2.group] } : null, status: A.status, ways: ways, pick: pick, costly: costly, jobs: out };
  }
  var api = { VERSION: VERSION, WAYS: WAYS, waysOfJob: waysOfJob, tagJobs: tagJobs, rankWays: rankWays, judge: judge };
  G.MantraJobWeapon = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
