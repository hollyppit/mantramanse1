// Structured Saju Data adapter — 기존 만세력 엔진(Manse)의 계산 결과를 리포트용 하나의 객체로 "옮겨 담기만" 한다.
// 새 명리 계산은 하지 않는다. 엔진이 주지 않는 값은 unavailable 목록에 남기고 null 로 둔다.
// 사용: ReportV2.SajuData.build(Manse.compute(input), { now: Date.now() })
(function (root) {
  var ELK = ['목', '화', '토', '금', '수'];
  var GROUPS = ['비겁', '식상', '재성', '관성', '인성'];
  var SEASONS = { opportunity: '기회운', expansion: '확장운', harvest: '수확운', accumulation: '축적운', transition: '전환운', defense: '방어운' };

  // 운 한 기둥의 평가(ev)를 리포트용 "계절"로 읽는다. 엔진이 이미 낸 flow(주 흐름)·overlays(방어/변동)를 그대로 쓴다.
  //   방어 신호가 켜져 있으면 방어기, 변동 신호가 켜져 있으면 전환기, 아니면 주 흐름(기회·확장·수확·축적).
  function seasonOf(ev) {
    var f = ev && ev.flow; if (!f) return null;
    if (f.overlays && f.overlays.defense && f.overlays.defense.active) return 'defense';
    if (f.overlays && f.overlays.volatility && f.overlays.volatility.active) return 'transition';
    return f.primaryFlow || null;
  }
  function bandOfZone(z) { return /강|왕/.test(z || '') ? '신강' : /약/.test(z || '') ? '신약' : '중화'; }
  function round1(x) { return Math.round(x * 10) / 10; }
  // Copy the engine's existing luck/natal relations; never reconstruct them from a flow label.
  // 대운이 끌어오는 십성 묶음(공통 엔진 groupPull: 천간 0.4 + 지장간 0.6). 시기표·과제 카드·깊이 블록·인사이트가 같은 판정을 쓰게 한다(2026-11-24).
  //   group 가장 큰 묶음, tg 그 묶음의 대표 십성(천간·지지 십성 중 같은 묶음이 있으면 그것, 없으면 null)
  var TG_GROUP_K = { 비견: 0, 겁재: 0, 식신: 1, 상관: 1, 편재: 2, 정재: 2, 편관: 3, 정관: 3, 편인: 4, 정인: 4 };
  function luckPull(ch, x) { try { var M = root.Manse; if (!M || !M.groupPull) return null; var g = M.groupPull(M.stemEl(ch.pillars.day.s), x), top = 0; g.forEach(function (v, i) { if (v > g[top]) top = i; }); var tg = TG_GROUP_K[x.stemTG] === top ? x.stemTG : TG_GROUP_K[x.branchTG] === top ? x.branchTG : null; return { group: GROUPS[top], tg: tg, shares: g.map(function (v) { return Math.round(v * 100) / 100; }) }; } catch (e) { return null; } }
  function luckRelations(ch,p){try{return (root.Manse.luckRelations(ch,p).rels||[]).map(function(r){return {kind:r.kind,type:r.type,name:r.name,members:r.members.slice()};});}catch(e){return [];}}
  function luckDateKst(ms){return Number.isFinite(ms)?new Date(ms+9*3600e3).toISOString().slice(0,10):null;}


  function build(ch, opts) {
    var M = root.Manse, now = (opts && opts.now) || Date.now(), un = [];
    if (!M || !ch) throw new Error('Manse 엔진 또는 계산 결과가 없습니다');
    var P = ch.pillars, d = P.day, dEl = M.stemEl(d.s);
    var sd = { version: 1, birth: { solarY: ch.solar && ch.solar.y, solarM: ch.solar && ch.solar.m, solarD: ch.solar && ch.solar.d, hour: ch.hourKnown && ch.solar ? ch.solar.h : null, minute: ch.hourKnown && ch.solar ? ch.solar.mi : null, hourKnown: !!ch.hourKnown }, gender: ch.gender === 'F' ? 'F' : 'M' };

    var pill = function (k) {
      var p = P[k], c = ch.cells && ch.cells[k]; if (!p) return null;
      return { hanja: M.gzName(p), ko: M.gzNameK(p), stemTG: c && c.stemTG, branchTG: c && c.branchTG, unseong: c && c.unseong, hidden: c && c.hidden ? c.hidden.map(function (h) { return { stem: M.STEM_K[h.s], tg: h.tg, label: h.label }; }) : [] };
    };
    sd.pillars = { year: pill('year'), month: pill('month'), day: pill('day'), hour: pill('hour') };
    sd.dayMaster = { stem: M.STEM_K[d.s], hanja: M.STEM[d.s], el: ELK[dEl], elIdx: dEl, yang: M.yang(d.s) };
    sd.dayPillar = { hanja: M.gzName(d), ko: M.gzNameK(d), key: M.gzNameK(d) };

    // 오행 분포(%) — 엔진 weights.pct
    sd.fiveElements = {}; ELK.forEach(function (e, i) { sd.fiveElements[e] = round1(ch.weights.pct[i]); });
    var order = ELK.slice().sort(function (a, b) { return sd.fiveElements[b] - sd.fiveElements[a]; });
    sd.dominantEl = order[0]; sd.weakestEl = order[4];
    sd.lackEl = sd.fiveElements[order[4]] < 8 ? order[4] : null; // 8% 미만만 "부족"으로 표기 (표현용 기준, 엔진 계산 아님)
    // 계절·월령 세력(2026-11-20, engine season 모델): 출현량(글자·지장간 비율) · 계절 세력 · 최종 세력(= fiveElements)과 월령·왕상휴수사
    var sea = ch.weights && ch.weights.seasonal;
    sd.seasonal = sea ? { command: { el: ELK[sea.command.el], why: sea.command.why }, states: (function () { var o = {}; sea.states.forEach(function (s) { o[ELK[s.el]] = s.state; }); return o; })(),
      appearance: (function () { var o = {}; ELK.forEach(function (e, i) { o[e] = round1(sea.appearance[i]); }); return o; })(), seasonalPct: (function () { var o = {}; ELK.forEach(function (e, i) { o[e] = round1(sea.seasonalPct[i]); }); return o; })() } : null;

    // 십성군(%) / 십성 10종(%)
    sd.groups = {}; GROUPS.forEach(function (g, i) { sd.groups[g] = round1(ch.weights.groups[i]); });
    var gOrder = GROUPS.slice().sort(function (a, b) { return sd.groups[b] - sd.groups[a]; });
    sd.dominantGroup = gOrder[0]; sd.weakestGroup = gOrder[4];
    sd.groupEl = {}; GROUPS.forEach(function (g, i) { sd.groupEl[g] = ELK[(dEl + i) % 5]; });
    sd.tenGods = ch.weights.tgPct || {};

    sd.strength = { zone: ch.strength.zone, band: bandOfZone(ch.strength.zone), help: ch.strength.help, deukryeong: !!ch.strength.deukryeong, deukji: !!ch.strength.deukji, deukse: !!ch.strength.deukse };
    try {
      var nr = M.analyzeNatalRoot(ch);
      sd.roots = { hasRoot: !!nr.hasNatalRoot, score: nr.natalRootScore, level: nr.natalRootLevel, details: nr.roots.map(function (r) { return { pillar: r.pillar, branch: r.branch, hiddenStem: r.hiddenStem, depth: r.depthK, rootType: r.rootType, contribution: r.contribution, reason: r.reason }; }), reasons: nr.reasons.slice(), seasonalSupport: Object.assign({}, nr.seasonalSupport) };
    } catch (e) { sd.roots = null; un.push('roots'); }

    sd.combinations = []; sd.clashes = [];
    (ch.relations || []).forEach(function (r) {
      var item = { type: r.type, name: r.name, members: r.members };
      if (/충|형|해|파|원진/.test(r.type)) sd.clashes.push(item); else sd.combinations.push(item);
    });

    if (ch.yong && ch.yong.applicable !== false && ch.yong.yong != null) {
      // 2026-11-20: 역할(용·희·기·구·한)은 엔진 통합 용신(ch.unified)을 우선 — 서사·심화·오행 전략·만세력과 같은 출처. 학파 자동이면 ch.yong 과 같다
      var U = ch.unified && ch.unified.roles ? ch.unified : null, roles = {};
      ELK.forEach(function (e, i) { var r = U ? U.roles[i] : (ch.yong.roles && ch.yong.roles[i]); roles[e] = r ? String(r).replace(/^조건부 /, '') : null; });
      sd.usefulElements = { yong: ELK[U && U.yong != null ? U.yong : ch.yong.yong], hee: U ? (U.hee != null ? ELK[U.hee] : null) : (ch.yong.hee != null ? ELK[ch.yong.hee] : null), roles: roles, school: ch.yong.school, fallback: !!ch.yongFallback };
    } else { sd.usefulElements = null; un.push('usefulElements'); }

    // AI가 선택된 학파 하나뿐 아니라 서로 다른 기준과 충돌 이유를 함께 검토한다.
    sd.usefulElementMethods = {};
    Object.keys(ch.yongAll || {}).forEach(function (key) {
      var method = ch.yongAll[key], roleMap = {};
      ELK.forEach(function (el, i) { roleMap[el] = method.roles && method.roles[i] || null; });
      sd.usefulElementMethods[key] = { school: key, applicable: method.applicable !== false, yong: method.yong != null ? ELK[method.yong] : null, hee: method.hee != null ? ELK[method.hee] : null, roles: roleMap, reasons: (method.log || []).slice() };
    });
    try { var advice = M.methodAdvice(ch); sd.usefulElementAdvice = { verdict: advice.verdict, why: advice.why, agree: advice.agree, climateSkew: advice.clim, strengthSkew: advice.skew, eokYong: ELK[advice.eokYong], joYong: advice.joYong != null ? ELK[advice.joYong] : null }; } catch (e) { sd.usefulElementAdvice = null; }
    sd.interpretationBasis = {
      strength: { kind: 'weighted-model', note: '비겁과 인성의 가중 비중에 따른 강약 분류이며 통근의 강도와 독립된 기준입니다.' },
      eokbu: { kind: 'simplified-balance', note: '돕는 비중 50%를 기준으로 보완 후보를 정하는 앱의 단순화 모델입니다. 중화 분류와 보완 방향은 구분합니다.' },
      johu: { kind: 'simplified-climate', note: '글자별 한난조습 지표를 합산한 모델이며 궁통보감의 일간·월별 조후표를 그대로 구현한 결과가 아닙니다.' },
      tonggwan: { kind: 'simplified-mediation', note: '극하는 두 오행의 비중 조건으로 중재 후보를 고르는 모델입니다.' },
      groups: { note: '십성군 비중은 일간을 포함한 오행 분포 기준이고 개별 십성 비중은 일간을 제외한 집계이므로 합산 분모가 다릅니다.' },
      unsupported: ['월령 중심 격국용신의 완전한 판정', '일간·월별 고전 조후표', '종격·전왕격의 확정']
    };
    sd.reviewConditions = { hourUnknown: !ch.hourKnown, extremeStrength: /극약|극왕/.test(ch.strength.zone), methodDifference: !!(sd.usefulElementMethods.eokbu?.yong && sd.usefulElementMethods.johu?.yong && sd.usefulElementMethods.eokbu.yong !== sd.usefulElementMethods.johu.yong) };
    sd.climate = ch.climate ? { temp: ch.climate.temp, hum: ch.climate.hum } : null;
    sd.twelveStages = {}; ['year', 'month', 'day', 'hour'].forEach(function (k) { var c = ch.cells && ch.cells[k]; if (c && P[k]) sd.twelveStages[k] = c.unseong; });
    var stars = {}; ['year', 'month', 'day', 'hour'].forEach(function (k) { ((ch.sinsal && ch.sinsal[k]) || []).forEach(function (s) { stars[s.name] = { name: s.name, good: !!s.good, pillar: k }; }); });
    sd.specialStars = Object.keys(stars).map(function (k) { return stars[k]; });
    // 12신살(역마살·연살=도화·화개살 …)은 기둥(궁)별로 따로 전한다 — 현실 장면(reality.js)이 "어느 시기의 일인지" 읽는 데 쓴다.
    sd.sinsal12 = {}; ['year', 'month', 'day', 'hour'].forEach(function (k) { var c = ch.cells && ch.cells[k]; if (c && P[k] && c.sinsal12) sd.sinsal12[k] = c.sinsal12; });
    sd.patterns = (root.MantraTenGodRoles && root.MantraTenGodRoles.agreePatterns ? root.MantraTenGodRoles.agreePatterns(root.Manse, ch) : (ch.patterns && ch.patterns.list || [])).map(function (p) { return { name: p.name, level: p.level }; });   // 십성 작용 판정과 어긋나는 패턴은 뺀다(2026-11-18)

    // 운 흐름: 대운 10개 + 현재 대운 + 올해 세운 + 앞으로 12개월
    sd.daewoon = ch.daeun.list.map(function (x,i) {
      var next=ch.daeun.list[i+1],endDate=next?luckDateKst(next.startMs-1):null;
      var s = seasonOf(x.ev);
      return { ganzhi: M.gzNameK(x), startYear: x.startYear, endYear: endDate?Number(endDate.slice(0,4)):x.startYear+9,startDate:luckDateKst(x.startMs),endBefore:next?luckDateKst(next.startMs):null, startAge: x.startAge, season: s, pull: luckPull(ch, x), flow: x.ev.flow.primaryFlow, condition: x.ev.flow.condition.name, stemTG: x.stemTG, branchTG: x.branchTG, relations:luckRelations(ch,x), assessment:{fitScore:x.ev.flow.condition.fitScore,flows:Object.assign({},x.ev.flow.flows),reasons:(x.ev.flow.reasons||[]).slice(),defense:!!x.ev.flow.overlays.defense.active,volatile:!!x.ev.flow.overlays.volatility.active} };
    });
    var Y = M.yearPillarAt(now).sajuYear;
    sd.nowYear = Y;
    var active=M.daeunAt(ch,now),cur=null;sd.daewoon.forEach(function(x){if(active&&x.startDate===luckDateKst(active.startMs))cur=x;});
    sd.currentDaewoon = cur;
    // 교운기: 지금 대운이 1년 안에 끝나거나 시작된 지 1년이 안 됐으면, 바뀌는 앞뒤 대운과 날짜를 함께 둔다(풀이·그래프가 같은 기준을 쓰게).
    sd.daewoonShift = null;
    if (cur) {
      var di = sd.daewoon.indexOf(cur), nxt = sd.daewoon[di + 1], prv = sd.daewoon[di - 1], today = luckDateKst(now);
      var mBetween = function (a, b) { return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)); };
      if (nxt && cur.endBefore && mBetween(today, cur.endBefore) <= 12) sd.daewoonShift = { phase: 'ending', from: cur, to: nxt, date: cur.endBefore, months: Math.max(0, mBetween(today, cur.endBefore)) };
      else if (prv && cur.startDate && mBetween(cur.startDate, today) < 12) sd.daewoonShift = { phase: 'starting', from: prv, to: cur, date: cur.startDate, months: Math.max(0, mBetween(cur.startDate, today)) };
    }
    if (!cur) un.push('currentDaewoon');
    try {
      var se = M.seunRange(ch, Y, Y)[0], dom = null;
      try { dom = M.evaluateDomainLuck(ch, se, 'seun'); } catch (e) { }
      sd.sewoon = { year: Y, ganzhi: M.gzNameK(se), season: seasonOf(se.ev), flow: se.ev.flow.primaryFlow, condition: se.ev.flow.condition.name, stemTG: se.stemTG, branchTG: se.branchTG, relations:luckRelations(ch,se),
        label: M.flowLabel(se.ev), summary: M.flowSummary(se.ev),
        // 건강·사고 영역은 리포트에서 쓰지 않는다(의료/사건 예측 금지 원칙). 연애·재물 밴드만 전달.
        love: dom ? { band: dom.love.band, summary: dom.love.summary } : null, wealth: dom ? { band: dom.wealth.band, summary: dom.wealth.summary } : null };
    } catch (e) { sd.sewoon = null; un.push('sewoon'); }
    try {
      var l1 = M.wolun(ch, Y), l2 = M.wolun(ch, Y + 1), all = l1.concat(l2), ci = 0;
      all.forEach(function (x, i) { if (x.startMs <= now) ci = i; });
      sd.monthlyLuck = all.slice(ci, ci + 12).map(function (x, i) {
        var next=all[ci+i+1];return { year:new Date(x.startMs+9*3600e3).getUTCFullYear(),startDate:luckDateKst(x.startMs),endBefore:next?luckDateKst(next.startMs):null,stemTG:x.stemTG,branchTG:x.branchTG,relations:luckRelations(ch,x), month: new Date(x.startMs + 9 * 3600e3).getUTCMonth() + 1, term: x.termName, ganzhi: M.gzNameK(x), season: seasonOf(x.ev), flow: x.ev.flow.primaryFlow, condition: x.ev.flow.condition.name, label: M.flowLabel(x.ev), isNow: i === 0 };
      });
    } catch (e) { sd.monthlyLuck = []; un.push('monthlyLuck'); }
    // 궁합 일주(엔진 compatAttraction): 보완도 높은 일주·충돌 주의 일주·끌림. 상대 일주 두 글자만 가정한 참고값이고, 개인 정보는 담지 않는다.
    try {
      var cpAll = M.compatAttraction(ch, 'opposite'), cpPack = function (x, k) { var at = x.attract || {}; return { i: x.i, hanja: M.STEM[x.s] + M.BR[x.b], k: x.ganzhiK, sEl: M.stemEl(x.s), bEl: M.BR_EL[x.b], s: M.STEM[x.s], b: M.BR[x.b], score: k === 'to' ? at.toThem.score : k === 'from' ? at.toMe.score : k === 'mutual' ? at.mutual : x.score, compat: x.score, type: x.type, condition: x.condition, risk: Math.round(x.risk * 100), reasons: (x.reasons || []).slice(0, 2), cautions: (x.cautions || []).slice(0, 2) }; };
      var cpTop = function (key, n) { return cpAll.slice().sort(function (a, b) { return key(b) - key(a) || b.score - a.score; }).slice(0, n); };
      sd.compat = {
        good: cpAll.filter(function (x) { return x.condition !== '주의 요소 있음'; }).slice(0, 5).map(function (x) { return cpPack(x, 'compat'); }),
        risky: cpAll.filter(function (x) { return x.risk >= 0.3; }).sort(function (a, b) { return b.risk - a.risk || a.score - b.score; }).slice(0, 5).map(function (x) { return cpPack(x, 'compat'); }),
        toThem: cpTop(function (x) { return x.attract.toThem.score; }, 5).map(function (x) { return cpPack(x, 'to'); }),
        toMe: cpTop(function (x) { return x.attract.toMe.score; }, 5).map(function (x) { return cpPack(x, 'from'); }),
        mutual: cpTop(function (x) { return x.attract.mutual; }, 5).map(function (x) { return cpPack(x, 'mutual'); })
      };
    } catch (e) { sd.compat = null; un.push('compat'); }
    // 앞으로 10년 세운(해마다). 읽기 화면의 타이밍 순위·그래프가 쓴다. 엔진의 세운 계산값만 옮겨 담는다.
    try {
      sd.annualLuck = M.seunRange(ch, Y, Y + 9).map(function (se, i) {
        return { year: Y + i, ganzhi: M.gzNameK(se), stemTG: se.stemTG, branchTG: se.branchTG, relations: luckRelations(ch, se), season: seasonOf(se.ev), flow: se.ev.flow.primaryFlow, condition: se.ev.flow.condition.name, fit: Math.round(se.ev.fitScore * 10) / 10, isNow: i === 0 };   // fit: 엔진 흐름 점수(2026-11-20, 해마다 운 블록이 같은 값을 쓰게)
      });
    } catch (e) { sd.annualLuck = []; un.push('annualLuck'); }

    // 만트라 만세력 rootNowCtx와 같은 KST 현재 대운·세운·월운·일진을 사용한다.
    // 현재 운의 보강은 원국 통근·신강약 고정 판정을 바꾸지 않는다.
    try {
      var kstDate = new Date(now + 9 * 3600e3), rootMonths = M.wolun(ch, Y), rootMonth = rootMonths[0];
      rootMonths.forEach(function (m) { if (m.startMs <= now) rootMonth = m; });
      var rootDay = M.ilun(ch, kstDate.getUTCFullYear(), kstDate.getUTCMonth() + 1)[kstDate.getUTCDate() - 1];
      var rs = M.evaluateCurrentRootState(ch, M.daeunAt(ch, now), M.yearPillarOf(Y), rootMonth, rootDay);
      sd.currentRoots = { asOfDate: kstDate.toISOString().slice(0, 10), natalScore: rs.natal.natalRootScore, natalLevel: rs.natal.natalRootLevel,
        currentSupport: rs.currentRootSupport, supportChange: rs.rootSupportChange, changeLabel: rs.changeLabel,
        stability: rs.rootStability, stabilityLabel: rs.rootStabilityLabel, status: rs.status, summary: M.rootSummary(rs),
        changes: rs.changes.map(function (r) { return Object.assign({}, r); }), stabilitySignals: rs.stabilitySignals.map(function (r) { return Object.assign({}, r); }),
        fit: Object.assign({}, rs.fit), reasons: rs.reasons.slice(), layers: rs.layers.map(function (r) { return Object.assign({}, r); }),
        supportByPeriod: { daeun: rs.daeun, seun: rs.seun, wolun: rs.wolun, iljin: rs.iljin } };
    } catch (e) { sd.currentRoots = null; un.push('currentRoots'); }
    // 직업: 엔진 careerProfile 의 상위 분야만 전달 (직업명은 콘텐츠 DB가 관리)
    try {
      var cp = M.careerProfile(ch);
      sd.career = { top: (cp.top || []).map(function (c) { return { category: c.category, name: c.name, score: c.score }; }) };
    } catch (e) { sd.career = null; un.push('career'); }

    if(ch.weights.adjustments){
      var a=ch.weights.adjustments,n=a.combinations.filter(function(r){return r.applied;}).length;
      var summary=(a.options.combinationMode==='off'?'합에 따른 오행 변화는 끄고, ':n?'조건을 충족한 합 '+n+'건을 오행 비중에 일부 반영하고, ':'합은 확인했지만 반영 조건을 충족하지 않아 원래 오행을 유지하고, ')+(a.options.climatePalaceMode==='auto'?'태어난 계절과 글자의 자리에 따른 보정을 적용했어요.':'조후·궁성 보정은 껐어요.');
      sd.elementAdjustments=Object.assign({},a,{summary:summary,baseFiveElements:{},adjustedFiveElements:Object.assign({},sd.fiveElements)});
      ELK.forEach(function(e,i){sd.elementAdjustments.baseFiveElements[e]=round1(ch.baseWeights.pct[i]);});
      sd.interpretationBasis.elementAdjustments={kind:a.version,note:'합의 조건별 부분 반영과 앱의 조후·궁성 가중 모델입니다. 원국 글자와 일간은 유지합니다.'};
    }
    sd.calculationProvenance = {
      engine: 'Manse', calendar: ch.input.calendar || 'solar', timezone: 'Asia/Seoul',
      utcOffsetMinutes: ch.tzOffset, daylightSaving: !!ch.dst, longitude: ch.lon,
      timeMode: ch.timeMode, midnightRule: ch.jasi, timeKnown: !!ch.hourKnown,
      solarTerms: 'engine.termsOf / surroundingJie', sajuYearBoundary: '입춘',
      strengthModel: sd.interpretationBasis.strength, usefulElementModels: sd.interpretationBasis,
      daeunDirection: ch.daeun.forward == null ? null : ch.daeun.forward,
      ziweiSchool: '삼합파 기본 배치 + 궁간 비성 사화', ziweiLeapMonth: '15일까지 해당 월, 16일부터 다음 월',
      asOf: new Date(now).toISOString()
    };
    sd.ziwei = null;
    if (ch.ziwei && ch.hourKnown) {
      var zw = ch.ziwei;
      sd.ziwei = {
        ming: zw.ming, shen: zw.shen, guk: zw.guk, forward: zw.forward,
        sihwa: Object.assign({}, zw.sihwa),
        palaces: zw.palaces.map(function(p) {
          var allStars = p.main.concat(p.good, p.bad, p.adj), brightness = {};
          allStars.forEach(function(star) { var b = M.zwBright(star, p.b); if (b) brightness[star] = b; });
          return { name: p.name, branchIndex: p.b, stemIndex: p.s, shen: p.shen,
            main: p.main.slice(), good: p.good.slice(), bad: p.bad.slice(), adj: p.adj.slice(),
            brightness: brightness, sihwa: allStars.filter(function(star) { return zw.sihwa[star]; }).map(function(star) { return star + ':' + zw.sihwa[star]; }),
            fly: p.fly.map(function(f) { return Object.assign({}, f); }), daehan: p.daehan.slice(),
            sanbang: [4,8,6].map(function(offset) { return zw.palaces[(p.b + offset) % 12].name; }) };
        }),
        period: M.ziweiPeriod(zw, Y)
      };
    } else un.push('ziwei');
    sd.unavailable = un;
    return sd;
  }

  // Annual snapshots reuse the original chart and engine luck outputs; no new calendar calculation.
  function annualPeriods(ch, opts) {
    opts = opts || {};
    var M = root.Manse, now = opts.now == null ? Date.now() : opts.now;
    var start = M.yearPillarAt(now).sajuYear, count = opts.count == null ? 10 : opts.count;
    if (!Number.isInteger(count) || count < 1 || count > 10) throw Error('invalid-annual-count');
    var sd = build(ch, { now: now });
    return M.seunRange(ch, start, start + count - 1).map(function (se, i) {
      var year = start + i, dw = sd.daewoon.find(function (x) { return x.startYear <= year && year <= x.endYear; });
      return { year: year, currentDaewoon: dw ? Object.assign({}, dw) : null,
        sewoon: { year: year, ganzhi: M.gzNameK(se), stemTG: se.stemTG, branchTG: se.branchTG } };
    });
  }

  // 2026-12-06 기운 묶음(십성군) % 를 화면에 쓸 때의 한 기준 — 모든 장이 같은 값·같은 반올림·같은 말을 쓰게 한다.
  //   값: sd.groups(엔진 weights.groups 를 소수 한 자리로) → 정수 반올림. 원값(ch.weights.groups)을 받아도 같은 정수가 나온다.
  //   말: 25% 이상 '많은 편', 12% 이상 '알맞은 편', 그 아래 '적은 편'(자동차 부품 막대와 같은 경계).
  //   '가장 큰/가장 작은'은 정수로 따져 혼자 1등·꼴찌일 때만.
  function groupPct(v) { return Math.round(round1(+v || 0)); }
  function groupLevel(v) { var n = groupPct(v); return n >= 25 ? 'high' : n >= 12 ? 'mid' : 'low'; }
  var LEVEL_WORD = { high: '많은 편', mid: '알맞은 편', low: '적은 편' };
  function groupWord(v) { return LEVEL_WORD[groupLevel(v)]; }
  // groups: {비겁:..} 또는 [5개] · key: 이름 또는 번호 → 'top' | 'bottom' | ''
  function groupRank(groups, key) {
    var keys = Array.isArray(groups) ? [0, 1, 2, 3, 4] : GROUPS, n = function (k) { return groupPct(groups[k]); }, me = n(key);
    var hi = keys.every(function (k) { return k === key || n(k) < me; }), lo = keys.every(function (k) { return k === key || n(k) > me; });
    return hi ? 'top' : lo ? 'bottom' : '';
  }

  root.ReportV2 = root.ReportV2 || {};
  root.ReportV2.SajuData = { build: build, annualPeriods: annualPeriods, seasonOf: seasonOf, SEASONS: SEASONS, GROUPS: GROUPS, ELK: ELK, groupPct: groupPct, groupLevel: groupLevel, groupWord: groupWord, groupRank: groupRank };
})(typeof window !== 'undefined' ? window : globalThis);
