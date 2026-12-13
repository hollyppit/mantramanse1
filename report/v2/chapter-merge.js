/* 장 합치기(2026-12-13): 상세풀이 장이 너무 많아(종합 31·재물 19·커리어 21·인연 18) 겹치는 장을 대표 장 하나로 묶어 보여 준다.
 *  · 게시 본문(DB)·장 생성 모듈은 그대로. 합쳐지는 장(part)은 대표 장(host) 바로 뒤로 옮기고 c.mergedInto=host.id 를 단다.
 *    화면(viewer.js)은 대표 장을 열면 part 들을 소제목처럼 이어 보여 주고, 목차·장 수·다음 장 이동에서는 part 를 뺀다.
 *  · 목표: 종합 25장 안팎, 심화 주제 15장 안팎. 대표 장이나 part 가 없으면(스위치 꺼짐 등) 그 묶음은 건너뛴다.
 *  · 공개 스위치: /api/luck-flags chapterMerge(기본 꺼짐). 로컬은 ?mantraFlags=chapterMerge. 검사: tests/chapter-merge-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'chapter-merge-20261213';
  var T = function (s) { return 'timeline_' + s; };
  var G = {};
  function g(host, parts) { G[T(host)] = parts.map(T); }
  // 종합풀이 31 → 25
  g('self_18', ['self_25']);            // 최고의 나와 최악의 나 + 타고난 강점과 약점
  g('self_30', ['self_31', 'self_32']); // 전체 재물운 + 재물 그릇 + 사주와 맞는 돈 버는 법
  g('self_35', ['self_h1']);            // 건강 및 사고수 + 몸의 오행 지도
  g('self_h2', ['self_h3']);            // 언제 쉽게 지칠까 + 스트레스가 몸으로 오는 길
  g('self_h5', ['self_h6']);            // 사고수 신호 + 앞으로 10년 안전 흐름과 삼재
  // 재물운 19 → 15
  g('wealth_03', ['wealth_05']);                // 돈이 왜 안 남을까 + 모으는/쓰는 사람
  g('wealth_06', ['wealth_10', 'wealth_14']);   // 큰돈 기회 + 유리한 시기 + 재물운 타이밍
  g('wealth_p1', ['wealth_p2']);                // 재물 명당 + 사업장 자리
  // 커리어운 21 → 15
  g('career_03', ['career_04']);   // 직장인/사업가 + 리더/전문가
  g('career_05', ['career_06']);   // 맞는 업종 + 직장 환경
  g('career_07', ['career_10']);   // 조직에서 부딪히는 문제 + 성공을 가로막는 습관
  g('career_08', ['career_14']);   // 이직·독립 시기 + 커리어 타이밍
  g('career_11', ['career_12']);   // 최고/최악 시나리오 + 앞으로 10년 전략
  g('career_p1', ['career_p2']);   // 취업·이직 명당 + 직장터
  // 인연운 18 → 15
  g('love_08', ['love_14']);   // 결혼운 시기 + 인연운 타이밍
  g('love_10', ['love_11']);   // 가족운 + 자식운
  g('love_p1', ['love_p2']);   // 인연 명당 + 결혼해 살 동네
  var api = { VERSION: VERSION, GROUPS: G, on: false };
  function key(c) { return c && (c.editorialContractId || c.id); }
  // 목록 순서만 바꾼다(part 를 대표 장 바로 뒤로). 표시는 c.mergedInto / c.mergedParts 로 한다.
  function order(list) {
    if (!Array.isArray(list)) return list;
    list.forEach(function (c) { if (c) { delete c.mergedInto; delete c.mergedParts; } });
    var byKey = {}; list.forEach(function (c) { if (c && !byKey[key(c)]) byKey[key(c)] = c; });
    var taken = [];
    Object.keys(G).forEach(function (h) {
      var host = byKey[h]; if (!host) return;
      G[h].forEach(function (p) { var pc = byKey[p]; if (!pc || pc === host || taken.indexOf(pc) >= 0) return; pc.mergedInto = host.id; (host.mergedParts = host.mergedParts || []).push(pc.id); taken.push(pc); });
    });
    var out = [];
    list.forEach(function (c) {
      if (taken.indexOf(c) >= 0) return; out.push(c);
      (c && c.mergedParts || []).forEach(function (id) { var pc = list.find(function (x) { return x && x.id === id; }); if (pc) out.push(pc); });
    });
    return out;
  }
  function apply(rep) { if (!rep || !Array.isArray(rep.chapters)) return rep; api.on = true; rep.chapters = order(rep.chapters); return rep; }
  function localFlag() {
    try { var f = root.MANTRA_FLAGS; if (f && f.chapterMerge === true) return true; var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\bchapterMerge\b/.test(root.location.search || ''); } catch (e) { }
    return false;
  }
  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    return (readyP = localFlag() ? Promise.resolve(true) : !root.fetch ? Promise.resolve(false) : Promise.resolve(root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); }) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })).then(function (d) { return d === true || !!(d && d.chapterMerge === true); }).catch(function () { return false; }));
  }
  function readyWithin(ms) { return Promise.race([ready(), new Promise(function (ok) { setTimeout(function () { ok(false); }, ms || 2500); })]); }
  if (root.document && root.fetch) { try { ready(); } catch (e) { } }
  // 화면: 대표 장 뒤에 이어지는 장은 소제목처럼(봉인 머리 줄이고 위에 구분선), 다음 장 버튼은 묶음의 마지막 장에만
  var CSS = '.chap.chap-part{margin-top:-8px}.chap.chap-part .seal-kicker,.chap.chap-part .seal-mark{display:none}' +
    '.chap.chap-part .seal-head{padding-top:18px;border-top:1px dashed rgba(230,197,141,.35);margin:0 12px}.chap.chap-part .seal-head h2{font-size:clamp(19px,4.6vw,24px)}' +
    '.chap.chap-part .seal-head h2::before{content:"이어서 · ";font-size:.7em;opacity:.65;font-weight:600}' +
    '.chap.chap-host .seal-next-row,.chap.chap-part:not(.chap-last) .seal-next-row{display:none}';
  if (root.document) { try { var s = root.document.createElement('style'); s.id = 'chap-merge-css'; s.textContent = CSS; (root.document.head || root.document.documentElement).appendChild(s); } catch (e) { } }
  api.order = order; api.apply = apply; api.ready = ready; api.readyWithin = readyWithin; api.localFlag = localFlag;
  R.ChapterMerge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
