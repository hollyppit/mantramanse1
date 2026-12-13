/* 소원별 사주 분석 (2026-12-13) — 장소를 모르는 '사주 쪽' 모듈
   소원마다 핵심 십성과 돕는 십성을 정하고, 그 십성이 이 사주에서 실제로 어떤 처지인지(용신·희신인가, 기신인데 넘치는가, 약한가)에 따라
   "이 소원을 위해 채울 기운"을 고른다. 단순히 부족한 오행을 채우지 않는다.
   · 판단 재료(읽기만): 엔진 통합 용신 ch.unified(억부·조후·격국·통관 규칙 판정), 억부·조후 역할 ch.yongAll, 강약 ch.strength,
     십성 세력·역할·구조(MantraTenGodRoles.analyze — 식상생재·재다신약·살인상생 등).
   · 용신·희신(억부/통합)과 조후 보완은 따로 낸다(kind). 화면은 둘을 다른 줄로 보여 준다.
   · 엔진 값은 바꾸지 않는다(tests/wish-saju-sim.cjs 가 원국 불변 검사).
   사용: MantraWishSaju.analyze(Manse, ch, 'wealth') */
(function (G) {
  'use strict';
  var EL = ['목', '화', '토', '금', '수'], GN = ['비겁', '식상', '재성', '관성', '인성'];
  var GN_EASY = ['나와 같은 힘(비겁)', '내보내는 힘(식상)', '다루는 힘(재성)', '책임·자리의 힘(관성)', '배우고 받는 힘(인성)'];
  var ROLE_V = { 용신: 2, 희신: 1, 한신: 0, 구신: -1, 기신: -2 };
  // 소원 8가지: core 핵심 십성, help 돕는 십성(그 소원의 흐름을 만드는 쪽), tags 장소 분야 태그(wish-spots 와 같은 이름)
  var WISH = [
    { id: 'wealth', name: '재물', core: [2], help: [1], tags: ['wealth'], flow: '식상생재(하는 일이 돈으로 이어짐)' },
    { id: 'business', name: '사업', core: [1, 2], help: [3], tags: ['wealth', 'career'], flow: '식상생재·재생관(일을 벌여 돈과 신용으로 굴림)' },
    { id: 'love', name: '연애·결혼', core: ['spouse'], help: ['spouseHelp'], tags: ['love'], flow: '배우자 별과 배우자 자리(일지)' },
    // 2026-12-13 상세풀이 주제용: 결혼·가정(집·보살핌=인성, 배우자 별·자녀 별이 돕기), 취업·이직(직장=관성, 서류·합격=인성, 실력 보이기=식상)
    { id: 'family', name: '결혼·가정 화목', core: [4], help: ['spouse', 'child'], tags: ['love', 'general'], flow: '인성(집·보살핌)과 배우자·자녀 별' },
    { id: 'job', name: '취업·이직', core: [3], help: [4, 1], tags: ['career', 'study'], flow: '관인상생(서류·시험이 자리로 이어짐)' },
    { id: 'study', name: '학업·합격', core: [4], help: [3], tags: ['study'], flow: '관인상생(시험·자격이 실력으로 이어짐)' },
    { id: 'career', name: '직업·승진', core: [3], help: [4, 2], tags: ['career'], flow: '재생관·관인상생(성과가 자리로 이어짐)' },
    { id: 'create', name: '창작·표현', core: [1], help: [0], tags: ['create'], flow: '식상(표현·기술이 밖으로 나감)' },
    { id: 'health', name: '건강·회복', core: ['health'], help: [], tags: ['health'], flow: '조후와 오행 균형' },
    { id: 'general', name: '종합', core: ['yong'], help: [], tags: ['general'], flow: '용신·희신' },
  ];
  // 넘치는 십성을 다스리는 길(제화·통관): 앞에 둔 것부터 이 사주에서 역할이 좋은 쪽을 고른다.
  var CONTROL = {
    0: [[3, '관성으로 넘치는 내 힘을 다스림'], [1, '식상으로 넘치는 힘을 밖으로 흘려보냄']],
    1: [[4, '인성으로 넘치는 표현을 다잡음'], [2, '재성으로 넘치는 표현을 결과(돈)로 흘려보냄']],
    2: [[0, '비겁으로 넘치는 재물을 감당할 힘을 키움(재다신약)']],
    3: [[4, '인성으로 넘치는 압박을 내 힘으로 바꿈(살인상생)'], [1, '식상으로 넘치는 압박을 눌러 줌(식신제살)']],
    4: [[2, '재성으로 넘치는 생각·의존을 현실로 다잡음(재극인)'], [1, '식상으로 넘치는 생각을 밖으로 풀어냄']],
  };
  var GEN = function (g) { return (g + 4) % 5; };   // g 를 낳는 십성
  var clean = function (r) { return String(r || '').replace(/^조건부 /, ''); };
  function roleOf(ch, el) { var u = ch.unified && ch.unified.roles; var r = u ? u[el] : (ch.yongAll && ch.yongAll.eokbu && ch.yongAll.eokbu.roles || {})[el]; return clean(r) || '한신'; }
  var rv = function (ch, el) { return ROLE_V[roleOf(ch, el)] || 0; };
  var elOfG = function (dEl, g) { return (dEl + g) % 5; };
  // 조사: 괄호를 건너뛴 마지막 한글로 받침을 본다
  var lastHan = function (w) { w = String(w).replace(/\([^)]*\)$/, ''); return w.charCodeAt(w.length - 1) - 44032; };
  var jo = function (w, a, b) { var c = lastHan(w); return w + (c >= 0 && c % 28 ? a : b); };
  var FORCE_K = { 없음: '거의 없고', 약함: '약하고', 보통: '보통이고', 강함: '강하고', 과다: '넘치고' };
  var burden = function (x) { return x.v < 0 ? '부담(' + x.role + ')' : '중립(' + x.role + ')'; };
  var josaRo = function (w) { var c = lastHan(w); return w + (c >= 0 && c % 28 && c % 28 !== 8 ? '으로' : '로'); };

  // 십성 세력: MantraTenGodRoles.analyze 가 있으면 그 판정(없음·약함·보통·강함·과다), 없으면 ch.weights.pct 로 같은 기준
  function groupInfo(M, ch, ta, g) {
    var dEl = M.stemEl(ch.pillars.day.s), el = elOfG(dEl, g), gi = ta && ta.groups ? ta.groups.filter(function (x) { return x.g === g; })[0] : null;
    var pct = gi ? gi.pct : (ch.weights && ch.weights.pct ? ch.weights.pct[el] : 0), force = gi ? gi.force : pct < 3 ? '없음' : pct < 10 ? '약함' : pct < 20 ? '보통' : pct < 32 ? '강함' : '과다';
    return { g: g, name: GN[g], easy: GN_EASY[g], el: el, elK: EL[el], pct: Math.round(pct * 10) / 10, force: force, role: roleOf(ch, el), v: rv(ch, el) };
  }
  // 핵심 십성 하나의 처지 → 필요한 기운 목록
  function needsFor(M, ch, ta, g, w0, label) {
    var x = groupInfo(M, ch, ta, g), out = [], heavy = x.force === '과다' || (x.force === '강함' && x.v < 0);
    if (x.v > 0 && !heavy) {
      out.push({ el: x.el, w: w0, kind: '보강', why: label + '인 ' + jo(x.name + '(' + x.elK + ')', '이', '가') + ' 이 사주에 ' + x.role + '이라 그 기운을 직접 키웁니다.' });
      var gEl = elOfG(M.stemEl(ch.pillars.day.s), GEN(g));
      if (rv(ch, gEl) >= 0) out.push({ el: gEl, w: w0 * 0.5, kind: '보강', why: jo(GN[GEN(g)] + '(' + EL[gEl] + ')', '이', '가') + ' ' + jo(x.name, '을', '를') + ' 낳아 흐름을 이어 줍니다.' });
    } else if (heavy && x.v <= 0) {
      var opts = (CONTROL[g] || []).map(function (c) { var e = elOfG(M.stemEl(ch.pillars.day.s), c[0]); return { g: c[0], el: e, v: rv(ch, e), why: c[1] }; }).sort(function (a, b) { return b.v - a.v; });
      var best = opts[0];
      if (best && best.v >= 0) out.push({ el: best.el, w: w0, kind: best.g === 0 || best.g === 4 ? '통관' : '제화', why: label + '인 ' + jo(x.name + '(' + x.elK + ')', '이', '가') + ' 이미 넘치고 이 사주엔 ' + burden(x) + '이라, 더 키우지 않고 ' + josaRo(GN[best.g] + '(' + EL[best.el] + ')') + ' 다스립니다: ' + best.why + '.' });
      else out.push({ el: yongEl(ch), w: w0, kind: '용신', why: label + '인 ' + jo(x.name, '이', '가') + ' 넘치는데 다스릴 기운도 마땅치 않아, 먼저 용신으로 중심을 세웁니다.' });
    } else if (x.v < 0) {
      out.push({ el: yongEl(ch), w: w0, kind: '용신', why: label + '인 ' + jo(x.name + '(' + x.elK + ')', '은', '는') + ' ' + FORCE_K[x.force] + ' 이 사주엔 ' + burden(x) + '이라, 그 기운을 직접 채우기보다 용신으로 나를 먼저 세워 감당할 힘을 만듭니다.' });
      var gE = elOfG(M.stemEl(ch.pillars.day.s), GEN(g));
      if (rv(ch, gE) > 0) out.push({ el: gE, w: w0 * 0.5, kind: '보강', why: jo(GN[GEN(g)] + '(' + EL[gE] + ')', '은', '는') + ' 이 사주에 ' + roleOf(ch, gE) + '이고 ' + josaRo(x.name) + ' 이어지는 통로라 함께 봅니다.' });
    } else {
      var gE2 = elOfG(M.stemEl(ch.pillars.day.s), GEN(g)), gv = rv(ch, gE2);
      if (gv > 0) out.push({ el: gE2, w: w0, kind: '보강', why: label + '인 ' + jo(x.name + '(' + x.elK + ')', '은', '는') + ' 이 사주에 중립이라, 그쪽으로 이어지는 ' + jo(GN[GEN(g)] + '(' + EL[gE2] + ', ' + roleOf(ch, gE2) + ')', '을', '를') + ' 키웁니다.' });
      else out.push({ el: x.el, w: w0 * 0.7, kind: '보강', why: label + '인 ' + jo(x.name + '(' + x.elK + ')', '이', '가') + ' 이 사주에 중립이라 무리 없이 조금 보탭니다.' });
    }
    return { info: x, needs: out };
  }
  function yongEl(ch) { if (ch.unified && ch.unified.yong != null) return ch.unified.yong; return ch.yongAll.eokbu.yong; }
  function heeEl(ch) { var u = ch.unified && ch.unified.roles; if (!u) return null; for (var i = 0; i < 5; i++) if (clean(u[i]) === '희신') return i; return null; }
  function johuLayer(ch) {
    var jo = ch.yongAll && ch.yongAll.johu, c = ch.climate || {}; if (!jo || jo.applicable === false || jo.yong == null) return null;
    var T = c.temp || 0, H = c.hum || 0, word = [T >= 0.5 ? '더운' : T <= -0.5 ? '추운' : '', H >= 0.6 ? '습한' : H <= -0.6 ? '건조한' : ''].filter(Boolean).join('·');
    if (!word) return null;
    return { el: jo.yong, w: 0.5, kind: '조후', why: '원국이 ' + word + ' 쪽이라 조후로 ' + EL[jo.yong] + ' 기운이 따로 필요합니다(억부 용신과 별개).' };
  }
  function wishOf(id) { for (var i = 0; i < WISH.length; i++) if (WISH[i].id === id) return WISH[i]; return null; }
  function analyze(M, ch, wishId) {
    var w = wishOf(wishId) || wishOf('general'), ta = null;
    try { ta = G.MantraTenGodRoles ? G.MantraTenGodRoles.analyze(M, ch) : null; } catch (e) { ta = null; }
    var spouse = ch.gender === 'F' ? 3 : 2, targets = [], needs = [], why = [];
    var cores = w.core.map(function (c) { return c === 'spouse' ? spouse : c; }), helps = w.help.map(function (c) { return c === 'spouseHelp' ? (ch.gender === 'F' ? 2 : 1) : c === 'spouse' ? spouse : c === 'child' ? (ch.gender === 'F' ? 1 : 3) : c; }).filter(function (g, i, a) { return a.indexOf(g) === i && cores.indexOf(g) < 0; });
    if (w.id === 'general') {
      needs.push({ el: yongEl(ch), w: 1, kind: '용신', why: '종합 소원은 이 사주의 용신(' + EL[yongEl(ch)] + ')을 중심에 둡니다.' });
      var h = heeEl(ch); if (h != null && h !== yongEl(ch)) needs.push({ el: h, w: 0.6, kind: '희신', why: jo('희신(' + EL[h] + ')', '이', '가') + ' 용신을 돕습니다.' });
    } else if (w.id === 'health') {
      needs.push({ el: yongEl(ch), w: 0.8, kind: '용신', why: '건강은 먼저 오행의 중심(용신 ' + EL[yongEl(ch)] + ')을 바로 세웁니다.' });
      var pct = ch.weights && ch.weights.pct || [], lo = null; for (var i = 0; i < 5; i++) if (rv(ch, i) >= 0 && (lo == null || pct[i] < pct[lo])) lo = i;
      if (lo != null && lo !== yongEl(ch) && pct[lo] < 10) needs.push({ el: lo, w: 0.5, kind: '보강', why: EL[lo] + ' 기운이 ' + Math.round(pct[lo]) + '%로 아주 적고 이 사주에 부담이 아니라 균형을 위해 보탭니다.' });
    } else {
      cores.forEach(function (g, k) { var r = needsFor(M, ch, ta, g, k === 0 ? 1 : 0.8, '핵심 십성'); targets.push(r.info); needs = needs.concat(r.needs); });
      helps.forEach(function (g) { var x = groupInfo(M, ch, ta, g); targets.push(Object.assign({ helper: true }, x)); if (x.v > 0 && x.force !== '과다') needs.push({ el: x.el, w: 0.4, kind: '희신', why: '돕는 십성인 ' + jo(x.name + '(' + x.elK + ')', '이', '가') + ' 이 사주에 ' + x.role + '이라 함께 받쳐 줍니다.' }); });
    }
    var jl = johuLayer(ch); if (jl) needs.push(jl);
    // 같은 오행은 합치고(가장 무거운 이유를 앞에), 무게를 0~1 로
    var by = {}; needs.forEach(function (n) { var b = by[n.el]; if (!b) by[n.el] = { el: n.el, elK: EL[n.el], w: n.w, kinds: [n.kind], why: [n.why] }; else { b.w += n.w * 0.5; if (b.kinds.indexOf(n.kind) < 0) b.kinds.push(n.kind); b.why.push(n.why); } });
    var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.w - a.w; }), mx = list.length ? list[0].w : 1;
    list.forEach(function (n) { n.w = Math.round(n.w / mx * 100) / 100; n.role = roleOf(ch, n.el); });
    var needSet = {}; list.forEach(function (n) { needSet[n.el] = 1; });
    var avoid = []; for (var e = 0; e < 5; e++) { var r = roleOf(ch, e); if (!needSet[e] && (r === '기신' || r === '구신')) avoid.push({ el: e, elK: EL[e], role: r, why: EL[e] + ' 기운은 이 사주에 ' + r + '이라 이 소원에서도 더하지 않습니다.' }); }
    var ix = ta && ta.interactions ? ta.interactions.filter(function (q) { return w.flow.indexOf(q.name) >= 0; }).map(function (q) { return { key: q.key, name: q.name, status: q.status, statusK: q.statusK, tone: q.tone, toneK: q.toneK }; }) : [];
    var main = list.filter(function (n) { return n.kinds.indexOf('조후') < 0 || n.kinds.length > 1; }), joL = list.filter(function (n) { return n.kinds.length === 1 && n.kinds[0] === '조후'; });
    var summary = w.name + ' 소원에 채울 기운: ' + (main.length ? main.map(function (n) { return n.elK + '(' + n.kinds.join('·') + ')'; }).join(', ') : '없음') + (joL.length ? ' / 조후 보완: ' + joL.map(function (n) { return n.elK; }).join(', ') : '') + (avoid.length ? ' / 더하지 않을 기운: ' + avoid.map(function (a) { return a.elK; }).join(', ') : '') + '.';
    return { version: VERSION, wish: { id: w.id, name: w.name, flow: w.flow, tags: w.tags }, targets: targets, needs: list, avoid: avoid, structures: ix, summary: summary,
      note: '전통 명리(억부·조후·십성 생극) 해석에 기댄 참고 정보입니다. 소원의 결과를 약속하지 않습니다.' };
  }
  var VERSION = 'wish-saju-20261213';
  // 한 오행 묶음(운 한 기둥, 장소 등)이 이 소원에 얼마나 맞는지: 필요 기운이면 +무게, 피할 기운이면 −0.6. 범위 대략 −1~+1.
  function fitOfEls(an, els) {
    var s = 0; (els || []).forEach(function (e) { an.needs.forEach(function (n) { if (n.el === e) s += n.w; }); an.avoid.forEach(function (a) { if (a.el === e) s -= 0.6; }); });
    return Math.max(-1, Math.min(1, s / Math.max(1, (els || []).length)));
  }
  G.MantraWishSaju = { VERSION: VERSION, WISH: WISH, analyze: analyze, fitOfEls: fitOfEls, groupInfo: groupInfo };
})(typeof window !== 'undefined' ? window : globalThis);
