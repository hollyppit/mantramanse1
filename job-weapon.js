/* 직업 = 특기 × 쓰는 방식 (2026-11-28) — 만세력 특기·적성 탭 SECTION 03 과 유료 커리어 장이 같이 쓰는 판정.
   · 특기(무엇을): /weapon.js MantraWeapon.analyze 의 1순위 주특기 오행·십성 그대로(2순위는 재료 보조).
   · 쓰는 방식(어떻게): 십성 다섯 갈래 — 인성 가르치고 전하기 · 식상 직접 만들기 · 재성 팔고 운영하기 · 관성 기준 안에서 책임지기 · 비겁 내 이름으로 버티기.
     순위: 그 십성 오행의 통합 용신 역할(용신 2 · 희신 1 · 한신 0 · 구신 −1 · 기신 −2, 주특기 '활용 유리도'와 같은 기준) → 같으면 엔진 업무 방식 축(careerProfile.workStyle) 가까운 쪽.
     기신·구신 방식은 추천에서 내리고 '특기는 통하지만 대가가 큰 방식'으로 표시만.
   · 직업: 직업 DB(wealth-career-jobs.js 92개)에 재료(els, 이미 있음)와 방식(ways, 이 파일이 꼬리표를 붙임)이 있고, 특기 재료 × 상위 방식 두 개가 만나는 직업을 고른다.
     진입 조건(barrier) 꼬리표는 손대지 않는다. 표시 전용 — 엔진·주특기 판정·용신은 바꾸지 않는다.
   · 3판(2026-12-06): 직업은 판(격) → 오래 가는 방식(용신) → 특기(색깔) 순. 기신·구신 방식은 판·상신이어도 35%만 세고, 특기 재료가 없어도 후보에 든다.
     개인 맞춤 = 엔진 활동 분야 점수(careerProfile: 업무 성향·억부·조후) + 업무 환경 축 일치. 직업마다 직무 갈래(wealth-career-roles.js)를 골라 맞는 갈래·피할 갈래를 붙인다.
     특기가 기신·구신이면 weaponNote(일의 중심보다 색깔로), 부담 방식 직업은 costNote. 2판은 mode 'gyeok2' 로 그대로 남긴다. */
(function (G) {
  'use strict';
  var VERSION = 'job-weapon-20261231-gyeok3-work';   // 3판(2026-12-06): 판(격) → 오래 가는 방식(용신) → 특기(색깔). 2판은 mode 'gyeok2'
  //   // 2판 보완: 상신에 강약 반영, 판·상신 둘 다 기신·구신이면 두 번째는 용신 쪽   // 2판: 월령 격국이 일의 판, 상신이 두 번째 방식(아래 judgeGyeok). 1판은 judgeLegacy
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
  // ── 2판(2026-12-02): 월령 격국 중심 ──
  //  · 일의 판(1순위 방식) = 월령 격의 십성(엔진 gyeokCore 그대로). 건록·양인·월겁격은 천간에 드러나 쓰이는 십성(wolgeopUse), 진종격은 따르는 십성.
  //  · 두 번째 방식 = 켜진 상신(없으면 구응 십성, 그래도 없으면 득이 되는 기운 순).
  //  · 격·상신 방식이 기신·구신이어도 빼지 않고 '조건'을 단다(격은 다스려 쓰는 것). 그 밖의 기신·구신 방식만 '대가 큰 방식'.
  //  · 파격(구원 없음)·월겁격에 쓸 십성 없음은 1판(용신 순) 경로로 돌아간다. 시간 모름(hold)은 세 기둥 잠정.
  //  · 직업 점수 = 격 방식 0.45 + 상신 방식 0.25 + 주특기 재료 0.30. 1판은 judgeLegacy·mode 'legacy' 로 그대로 남긴다.
  var MODE = 'gyeok';
  var W_FRAME = 0.45, W_SANG = 0.25, W_MAT = 0.30;
  // 3판(2026-12-06): 직업은 판 → 지속(용신) → 색깔(특기) 순으로 거른다. 특기 재료가 없어도 후보에 들고(재료 우선 거르기 없음),
  //  지속 = 그 직업에 쓰이는 방식들의 용신 역할 평균(−2~2 → 0~1). 두 방식 중 용신 역할이 나은 쪽이 직업 3칸 중 2칸을 차지한다.
  //  개인 맞춤: pers = 엔진 활동 분야 점수(careerProfile.byKey, 업무 성향·억부·조후 포함)를 직업 cats 비중으로 평균, env = 직업 업무 환경 ↔ 내 업무 성향 축.
  var W3 = { frame: 0.22, sang: 0.22, sus: 0.25, pers: 0.23, env: 0.08, costCut: 0.35 };   // 2026-12-31 특기 재료 가산 삭제(사용자 결정)   // costCut: 기신·구신 방식은 판·상신이어도 맞는 정도를 35%만 센다(다스려 쓰는 판)
  // 직업 업무 환경(env) → 업무 성향 축 [축, 극, 쉬운 말]
  var ENV_AX = {
    org: { org: ['independence', '조직', '조직 안에서 일하는 쪽'], ind: ['independence', '독립', '내 재량으로 일하는 쪽'] },
    stab: { stable: ['stability', '안정', '흐름이 안정된 일'], change: ['stability', '변화', '변화가 잦은 일'] },
    work: { create: ['creation', '창작', '새로 만들어 내는 일'], repeat: ['creation', '관리', '정해진 일을 꼼꼼히 관리하는 일'] },
    team: { team: ['interaction', '사람', '사람과 함께하는 일'], solo: ['interaction', '정보', '혼자 집중하는 일'] },
  };
  var COST_JOB = { 0: '혼자 다 떠안지 말고 동료와 나눠 버티면', 1: '양을 늘리기보다 골라 다듬으면', 2: '직접 다 굴리기보다 운영을 나눠 맡으면', 3: '책임을 혼자 지기보다 역할이 정해진 자리에서 하면', 4: '배우기만 오래 하지 말고 때맞춰 내보내면' };
  var BR_H = '子丑寅卯辰巳午未申酉戌亥', BR_K = '자축인묘진사오미신유술해';
  var GOF_TG = { 비견: 0, 겁재: 0, 식신: 1, 상관: 1, 편재: 2, 정재: 2, 편관: 3, 정관: 3, 편인: 4, 정인: 4 };
  var JONG_SANG = { 1: 2, 2: 1, 3: 2, 0: 4, 4: 0 };   // 엔진 JONG_PLAN 의 두 번째 십성과 같다
  var JONG_K = { 1: '종아격', 2: '종재격', 3: '종살격', 0: '종왕격', 4: '종강격' };
  var COND = {
    0: '혼자 다 떠안기보다 동료·파트너와 나눠 버티는 구조로',
    1: '만드는 양을 늘리기보다 결과물을 골라 다듬는 쪽으로',
    2: '직접 다 굴리기보다 조직·파트너 안에서 운영을 맡는 쪽으로',
    3: '책임을 혼자 지기보다 역할과 권한이 정해진 자리에서',
    4: '배우기만 오래 하기보다 정해진 때에 내보내는 구조로',
  };
  var josa = function (w, a, b) { var c = String(w).slice(-1).charCodeAt(0); return w + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0 ? a : b); };
  // 상신 후보(2판 보완 2026-12-03): 엔진 상신(켜진 것) → 구응 → 강약 보완 상신.
  //  엔진 gyeokCore 상신은 신강·신약을 보지 않아, 신약한 식상·재·관격에 일간을 더 빼는 상신만 남는 일이 많았다(표본 신약 306명 중 253명).
  //  자평진전 기준으로 신약(도움 42% 미만)이면 투출·통근한 인성·비겁을, 신강(58% 이상)인 비겁·인성 판이면 식상·재성을 후보에 더한다. 고르기는 rankWaysGyeok(용신 역할 순).
  var WEAK = 42, STRONG = 58;
  function sangCands(GK, ch, frame, sangOn, rescue) {
    var help = ch.strength && ch.strength.help, lvl = GK.lvl || {}, out = [], seen = {};
    var gl = function (g) { var m = 0; Object.keys(GOF_TG).forEach(function (t) { if (GOF_TG[t] === g && (lvl[t] || 0) > m) m = lvl[t]; }); return m; };
    var add = function (g, text, kind) { if (g == null || g === frame || seen[g]) return; seen[g] = 1; out.push({ group: g, text: text, kind: kind }); };
    sangOn.forEach(function (s) { add(s.group, s.text, 'sang'); });
    rescue.forEach(function (s) { add(s.group, s.text, 'rescue'); });
    if (help < WEAK && [1, 2, 3].indexOf(frame) >= 0) [4, 0].forEach(function (g) { if (gl(g) >= 2) add(g, GN[g] + '이 약한 일간을 받쳐 ' + GN[frame] + '의 판을 감당하게 함(신약 보완)', 'weak'); });
    if (help >= STRONG && [0, 4].indexOf(frame) >= 0) [1, 2].forEach(function (g) { if (gl(g) >= 2) add(g, GN[g] + '이 넘치는 일간의 힘을 밖으로 쓰게 함(신강 보완)', 'strong'); });
    return out;
  }
  // 판·상신 정하기 → { path, frame(g), cands[], kind, status, hold, text } — 상신(sang·sangText·sangKind)은 rankWaysGyeok 가 채운다
  function frameOf(M, ch) {
    var GK = null, JG = null; try { GK = M.gyeokCore ? M.gyeokCore(ch) : null; } catch (e) { GK = null; } try { JG = M.jongCore ? M.jongCore(ch) : null; } catch (e) { JG = null; }
    if (!GK) return null;
    var mb = ch.pillars.month.b, mbK = BR_K[mb] + '(' + BR_H[mb] + ')', mbGa = mbK + (josa(BR_K[mb], '이', '가').slice(-1)), hold = GK.status === 'hold', st = GK.statusRaw || GK.status;
    var base = { kind: GK.kind, status: st, hold: hold, monthBranch: mbK, gyeokEl: GK.el, gyeokGroup: GK.group };
    if (JG && JG.status === 'jin' && JG.follow != null) {
      return Object.assign(base, { path: 'jong', kind: JONG_K[JG.follow] || JG.kind, frame: JG.follow, cands: [{ group: JONG_SANG[JG.follow], text: GN[JONG_SANG[JG.follow]] + '이 따르는 기운을 이어 줌', kind: 'jong' }],
        text: (JONG_K[JG.follow] || JG.kind) + '이라 따르는 ' + GN[JG.follow] + '의 판에서 일해요' });
    }
    var sangOn = (GK.sang || []).filter(function (s) { return s.on; });
    var rescue = (GK.pa || []).filter(function (p) { return p.on && p.rescue && p.rescue.on; }).map(function (p) { return p.rescue; });
    if (st === 'pa') {
      var pt = (GK.pa || []).filter(function (p) { return p.on && !(p.rescue && p.rescue.on); })[0];
      return Object.assign(base, { path: 'fallback', why: 'pa', text: '월령(월지 ' + mbK + ') ' + josa(GK.kind, '이지만', '지만') + ' ' + (pt ? '‘' + pt.text + '’을 막아 줄 구원이 없어' : '격을 지켜 줄 구원이 없어') + ' 판이 흔들려요. 그래서 일의 판은 득이 되는 기운 순으로 골랐어요' });
    }
    if (GK.key === 'wolgeop') {
      if (!GK.wolgeopUse || st === 'none')   // 파격(양인에 관살 없음 등)은 위에서 이미 1판 경로
        return Object.assign(base, { path: 'fallback', why: 'wolgeopNone', text: '월지 ' + mbGa + ' 일간과 같은 기운(' + GK.kind + ')인데 천간에 드러나 쓸 재·관·식상이 없어, 일의 판은 득이 되는 기운 순으로 골랐어요' });
      var fg = GOF_TG[GK.wolgeopUse];
      return Object.assign(base, { path: 'wolgeop', frame: fg, cands: sangCands(GK, ch, fg, sangOn, rescue),
        text: '월지 ' + mbGa + ' 일간과 같은 기운(' + GK.kind + ')이라, 천간에 드러난 ' + josa(GK.wolgeopUse, '을', '를') + ' 일의 판으로 써요' });
    }
    return Object.assign(base, { path: 'gyeok', frame: GK.group, cands: sangCands(GK, ch, GK.group, sangOn, rescue),
      text: '월령(월지 ' + mbK + ') ' + josa(GK.kind, '이라', '라') + ' 일의 판은 ' + GN[GK.group] + ' 쪽' + (st === 'part' ? '(부분 성립)' : '') + '이에요' });
  }
  // 격 중심 방식 순위: 판 → 상신 → 나머지는 1판 순서(용신 역할 → 업무 방식 축)
  function rankWaysGyeok(M, ch, F) {
    var base = rankWays(M, ch);
    if (!F || F.path === 'fallback') return { ways: base, pick: null };
    var fr = base.filter(function (w) { return w.g === F.frame; })[0], wayOf = function (g) { return base.filter(function (w) { return w.g === g; })[0]; };
    // 상신 고르기: 용신 역할이 좋은 후보 먼저(같으면 엔진 상신 → 구응 → 강약 보완 순서). 판과 상신이 둘 다 기신·구신이면 상신 대신 득이 되는 방식
    var cs = (F.cands || []).map(function (c, i) { return { c: c, w: wayOf(c.group), i: i }; }).filter(function (x) { return x.w; }).sort(function (a, b) { return b.w.r - a.w.r || a.i - b.i; });
    var best = cs[0] || null, sg = best && (best.w.r >= 0 || fr.r >= 0) ? best : null;
    F.sang = sg ? sg.c.group : null; F.sangText = sg ? sg.c.text : ''; F.sangKind = sg ? sg.c.kind : null; F.sangSkipped = !sg && best ? best.c.text : '';
    var rest = base.filter(function (w) { return w !== fr && (!sg || w !== sg.w); });
    var sec = sg ? sg.w : rest.filter(function (w) { return !w.costly; })[0] || (best && best.w) || rest[0];
    fr = Object.assign({}, fr, { basis: 'frame' }); sec = Object.assign({}, sec, { basis: sg ? 'sang' : 'yong' });
    [fr, sec].forEach(function (w) { if (w.costly && (w.basis !== 'yong')) { w.costly = false; w.cond = josa(w.tg, '이', '가') + ' 이 사주에서는 ' + w.role + '이라, ' + COND[w.g] + ' 쓰는 편이 좋아요'; } });
    var ways = [fr, sec].concat(base.filter(function (w) { return w.g !== fr.g && w.g !== sec.g; }));
    return { ways: ways, pick: [fr, sec] };
  }
  // 손님 화면용 쉬운 말(명리 용어 없이). 만세력(상담자용)은 lead 를 쓴다
  function plainLead(F, pick) {
    var pre = F.hold ? '(태어난 시간을 몰라 세 기둥으로 본 잠정 판단) ' : '', m = '태어난 달의 중심 기운(월지 ' + F.monthBranch + ')';
    if (F.path === 'fallback') return pre + m + '이 다른 기운에 흔들려 있어, 일의 판은 사주에 득이 되는 기운 순으로 골랐어요.';
    var a = '‘' + pick[0].name + '’', b = '‘' + pick[1].name + '’';
    var s1 = F.path === 'jong' ? '사주 전체가 ' + GN[F.frame] + ' 기운으로 쏠려 있어, 그 흐름을 따르는 ' + a + ' 쪽이 일의 큰 판이에요.'
      : F.path === 'wolgeop' ? m + '이 나 자신과 같은 기운이라, 사주에 드러난 ' + GN[F.frame] + ' 기운을 일의 큰 판으로 써요. 그래서 첫 번째 방식은 ' + a + josa(pick[0].name, '이에요', '예요').slice(pick[0].name.length) + '.'
      : m + '이 ' + GN[F.frame] + '이라 일의 큰 판은 ' + a + ' 쪽이에요.';
    var s2 = pick[1].basis !== 'sang' ? ' 두 번째는 사주에 득이 되는 기운 순으로 ' + b + ' 방식이에요.'
      : F.sangKind === 'weak' ? ' 타고난 힘이 약한 편이라, ' + GN[pick[1].g] + ' 기운으로 힘을 보태는 ' + b + ' 방식이 두 번째예요.'
      : F.sangKind === 'strong' ? ' 타고난 힘이 넘치는 편이라, 그 힘을 밖으로 쓰는 ' + b + ' 방식이 두 번째예요.'
      : ' 이 판을 ' + GN[pick[1].g] + ' 기운이 받쳐 줘서 두 번째는 ' + b + ' 방식이에요.';
    return pre + s1 + s2;
  }
  // 3판 개인 맞춤 도구(2026-12-06): 판정 경로(격·파격 1판)와 상관없이 같은 기준으로 개인 점수·직무 갈래를 고른다
  function kitOf(M, ch, ways, pick) {
    var D = G.MantraWealthCareerData || {};
    var RW = {}; ways.forEach(function (w) { RW[w.id] = w.r; });
    // 3판 개인 맞춤(2026-12-06): 엔진 활동 분야 점수(업무 성향·억부·조후가 이미 들어감)와 업무 환경 축 일치를 점수에 넣는다
    var P = null; try { P = M.careerProfile ? M.careerProfile(ch) : null; } catch (e) { P = null; }
    var catFit = function (j) { if (!P || !P.byKey) return 0.5; var t = 0, s = 0; Object.keys(j.cats || {}).forEach(function (c) { var k = P.byKey[c]; if (!k) return; t += j.cats[c]; s += j.cats[c] * k.score / 100; }); return t ? s / t : 0.5; };
    var envFit = function (env) { var ws = P && P.workStyle; if (!ws || !env) return { v: 0.5, hit: [] }; var n = 0, s = 0, hit = [];
      Object.keys(ENV_AX).forEach(function (k) { if (!env[k] || !ENV_AX[k][env[k]]) return; var ax = ENV_AX[k][env[k]], x = ws[ax[0]]; if (!x) return; var v = (ax[1] === x.left ? x.value : x.other) / 100; n++; s += v; if (v >= 0.58) hit.push(ax[2]); });
      return { v: n ? s / n : 0.5, hit: hit }; };
    var susOf = function (wy) { var tw = 0, tr = 0; Object.keys(wy || {}).forEach(function (k) { if (RW[k] == null) return; tw += wy[k]; tr += wy[k] * RW[k]; }); return tw ? (tr / tw + 2) / 4 : 0.5; };
    // 직무 갈래(wealth-career-roles.js): 같은 직업 안에서 이 사람에게 맞는 갈래와 피하면 좋은 갈래
    var roleFor = function (j) {
      var rs = D.ROLES && D.ROLES[j.id]; if (!rs || !rs.length) return null;
      var sc = rs.map(function (r) { var wy = r.ways || {}, wv = Math.max(wy[pick[0].id] || 0, wy[pick[1].id] || 0), ef = envFit(r.env), su = susOf(wy), top = Object.keys(wy).sort(function (p, q) { return wy[q] - wy[p]; })[0];
        return { r: r, s: 0.45 * su + 0.30 * wv + 0.25 * ef.v, su: su, hit: ef.hit, bad: top && RW[top] < 0 }; }).sort(function (p, q) { return q.s - p.s; });
      var best = sc[0], worst = sc[sc.length - 1], avoid = sc.length > 1 && worst.bad && worst.s < best.s - 0.08 ? worst : null;
      return { best: { id: best.r.id, n: best.r.n, d: best.r.d, hit: best.hit }, avoid: avoid ? { id: avoid.r.id, n: avoid.r.n, d: avoid.r.d } : null, all: sc.map(function (q) { return q.r.id; }) };
    };
    return { RW: RW, catFit: catFit, envFit: envFit, susOf: susOf, roleFor: roleFor };
  }
  function attachRoles(K, jobs) { (jobs || []).forEach(function (x) { var j = x.job || x.j, rl = K.roleFor(j); x.role = rl ? rl.best : null; x.avoidRole = rl ? rl.avoid : null; if (x.sus == null) x.sus = Math.round(K.susOf(j._ways || {}) * 100) / 100; if (x.pers == null) x.pers = Math.round(K.catFit(j) * 100); if (!x.envHit) x.envHit = K.envFit(j.env).hit; }); }
  function judgeGyeok(M, ch, opt, v2) {
    var W = G.MantraWeapon, D = G.MantraWealthCareerData; if (!W || !D || !D.JOBS) return null;
    var F = frameOf(M, ch); if (!F || F.path === 'fallback') { var lg = judgeLegacy(M, ch, v2 ? opt : Object.assign({}, opt, { noMat: true })); if (lg && lg.ok && F) { lg.gyeok = F; lg.mode = 'gyeok'; lg.lead = (F.hold ? '(태어난 시간을 몰라 잠정) ' : '') + F.text + '.'; lg.leadPlain = plainLead(F, lg.pick); if (!v2) attachRoles(kitOf(M, ch, lg.ways, lg.pick), lg.jobs); } return lg; }
    var A; try { A = W.analyze(M, ch); } catch (e) { return null; } if (!A || !A.ok) return null;
    var list = A.weapons.length ? A.weapons : (A.complex || []); if (!list.length) return { ok: false, reason: 'none', A: A };
    var w1 = list[0], w2 = list[1] || null, R = rankWaysGyeok(M, ch, F), ways = R.ways, pick = R.pick;
    var jobs = tagJobs(D.JOBS.filter(function (j) { return j.on !== false; }));
    var K = kitOf(M, ch, ways, pick), RW = K.RW, catFit = K.catFit, envFit = K.envFit, susOf = K.susOf;
    var score = function (needMat) {
      return jobs.map(function (j) {
        var mat = (j.els && j.els[EL_K[w1.el]]) || 0, mat2 = w2 && j.els ? (j.els[EL_K[w2.el]] || 0) * 0.5 : 0, wy = j._ways || {};
        var a = wy[pick[0].id] || 0, b = wy[pick[1].id] || 0, s, way, sus = 0.5, pf = null, ef = null;
        if (v2) { way = W_FRAME * a >= W_SANG * b ? pick[0] : pick[1]; s = W_FRAME * a + W_SANG * b + W_MAT * Math.min(1, mat + mat2); }
        else {
          sus = susOf(wy); var pf = catFit(j), ef = envFit(j.env);
          way = a > b || (a === b && pick[0].r >= pick[1].r) ? pick[0] : pick[1];
          s = W3.frame * (pick[0].r < 0 ? W3.costCut : 1) * a + W3.sang * (pick[1].r < 0 ? W3.costCut : 1) * b + W3.sus * sus + W3.pers * pf + W3.env * ef.v;
        }
        return { j: j, s: Math.round(s * 1000) / 1000, mat: mat, way: way, a: a, b: b, sus: Math.round(sus * 100) / 100, pers: pf != null ? Math.round(pf * 100) : null, envHit: ef ? ef.hit : [] };
      }).filter(function (x) { return (x.a >= 0.25 || x.b >= 0.25) && (!needMat || x.mat > 0); }).sort(function (a, b) { return b.s - a.s || a.j.id.localeCompare(b.j.id); });
    };
    var n = opt.n || 6, scored = score(!!v2); if (scored.length < n) scored = scored.concat(score(false).filter(function (x) { return !scored.some(function (y) { return y.j.id === x.j.id; }); }));
    // 판 방식이 중심, 상신 방식은 곁가지: 판·판·상신 순서로 채운다(한쪽이 모자라면 다른 쪽으로)
    var qF = scored.filter(function (x) { return x.way === pick[0]; }), qS = scored.filter(function (x) { return x.way === pick[1]; }), out = [], PAT = !v2 && pick[1].r > pick[0].r ? [1, 1, 0] : [0, 0, 1];   // 3판: 오래 가는 쪽이 3칸 중 2칸
    for (var i = 0; out.length < n && (qF.length || qS.length); i++) { var q = PAT[i % 3] === 0 ? (qF.length ? qF : qS) : (qS.length ? qS : qF); out.push(q.shift()); }
    var matK = EL_K[w1.el] + '(' + EL_H[w1.el] + ')';
    var roleOf = function (el) { return String((ch.unified && ch.unified.roles || {})[el] || '').replace(/^조건부 /, ''); }, wRole = roleOf(w1.el), wCost = !v2 && (wRole === '기신' || wRole === '구신');
    out = out.map(function (x, k) { var cj = !v2 && x.way.r < 0, rl = v2 ? null : K.roleFor(x.j); return { rank: k + 1, id: x.j.id, name: x.j.name, job: x.j, way: x.way, mat: x.mat, sus: x.sus, pers: x.pers, envHit: x.envHit || [], role: rl ? rl.best : null, avoidRole: rl ? rl.avoid : null, score: x.s, costly: cj, costNote: cj ? '잘 맞지만 오래 하면 지치기 쉬운 일이에요. ' + COST_JOB[x.way.g] + ' 오래 가요.' : '', why: (x.mat > 0 ? matK + ' 특기를 ' : '') + x.way.verb + ' 방식으로 ' + (x.way.basis === 'frame' ? (F.path === 'jong' ? '종격의 판에서 ' : '월령 격의 판에서 ') : '') + '쓰는 일' }; });
    var costly = ways.filter(function (x) { return x.costly && pick.indexOf(x) < 0; });
    var lead = (F.hold ? '(태어난 시간을 몰라 잠정) ' : '') + F.text + '. ' + (pick[1].basis === 'sang' ? '상신은 ‘' + F.sangText + '’이라 두 번째 방식은 ' : F.sangSkipped ? '상신 후보 ‘' + F.sangSkipped + '’도 판과 함께 기신·구신이라, 두 번째 방식은 득이 되는 기운 순으로 ' : '상신이 뚜렷하지 않아 두 번째 방식은 득이 되는 기운 순으로 ') + josa(pick[1].name, '이에요', '예요') + '.';
    var leadPlain = plainLead(F, pick);
    pick.forEach(function (p) { if (p.cond) p.condPlain = '이 기운이 이 사주에서는 부담이 될 수 있어, ' + COND[p.g] + ' 쓰는 편이 좋아요'; });
    var wTitle = G.MantraWeaponData && G.MantraWeaponData.el ? G.MantraWeaponData.el[w1.el].title : '';
    return { ok: true, version: VERSION, mode: v2 ? 'gyeok2' : 'gyeok', gyeok: F, lead: lead, leadPlain: leadPlain, weaponCost: wCost, weaponNote: wCost ? EL_K[w1.el] + '(' + EL_H[w1.el] + ') 특기는 잘 쓰는 힘이지만 이 사주에서는 부담이 되는 기운이라, 일의 중심보다는 일하는 색깔(' + wTitle + ')로 곁들일 때 오래 가요.' : '', weapon: { el: w1.el, elK: EL_K[w1.el], elH: EL_H[w1.el], group: w1.group, groupName: GN[w1.group], role: wRole, title: wTitle }, weapon2: w2 ? { el: w2.el, elK: EL_K[w2.el], groupName: GN[w2.group] } : null, status: A.status, ways: ways, pick: pick, costly: costly, jobs: out };
  }
  function judge(M, ch, opt) {
    opt = opt || {};
    var mode = opt.mode || G.MANTRA_JW_MODE || api.MODE;
    return mode === 'legacy' ? judgeLegacy(M, ch, opt) : judgeGyeok(M, ch, opt, mode === 'gyeok2');
  }
  // 1판(2026-11-28): 재료(특기 오행 비중) × 방식(용신 순 상위 두 방식 비중)
  function judgeLegacy(M, ch, opt) {
    opt = opt || {};
    var W = G.MantraWeapon, D = G.MantraWealthCareerData; if (!W || !D || !D.JOBS) return null;
    var A; try { A = W.analyze(M, ch); } catch (e) { return null; } if (!A || !A.ok) return null;
    var list = A.weapons.length ? A.weapons : (A.complex || []); if (!list.length) return { ok: false, reason: 'none', A: A };
    var w1 = list[0], w2 = list[1] || null, ways = rankWays(M, ch), good = ways.filter(function (x) { return !x.costly; }), pick = (good.length >= 2 ? good : ways).slice(0, 2);
    var jobs = tagJobs(D.JOBS.filter(function (j) { return j.on !== false; }));
    var scored = jobs.map(function (j) {
      var mat = (j.els && j.els[EL_K[w1.el]]) || 0, mat2 = w2 && j.els ? (j.els[EL_K[w2.el]] || 0) * 0.5 : 0, wy = j._ways || {};
      var a = wy[pick[0].id] || 0, b = pick[1] ? (wy[pick[1].id] || 0) * 0.7 : 0, way = a >= b ? pick[0] : pick[1];
      var s = opt.noMat ? a + b : (mat + mat2) * (a + b);
      return { j: j, s: Math.round(s * 1000) / 1000, mat: mat, way: way, wayV: Math.max(a, b / 0.7 || 0) };
    }).filter(function (x) { return x.s > 0 && (opt.noMat || x.mat > 0) && x.wayV >= 0.25; }).sort(function (a, b) { return b.s - a.s || a.j.id.localeCompare(b.j.id); });
    // 같은 방식만 줄 세우지 않게: 상위 두 방식에서 번갈아(각 방식 최소 2개, 있으면)
    var n = opt.n || 6, byWay = {}, out = [];
    scored.forEach(function (x) { (byWay[x.way.id] = byWay[x.way.id] || []).push(x); });
    var q = pick.map(function (p) { return (byWay[p.id] || []).slice(); });
    while (out.length < n && (q[0].length || (q[1] && q[1].length))) { [0, 1].forEach(function (i) { if (out.length < n && q[i] && q[i].length) out.push(q[i].shift()); }); }
    var matK = EL_K[w1.el] + '(' + EL_H[w1.el] + ')';
    out = out.map(function (x, i) { return { rank: i + 1, id: x.j.id, name: x.j.name, job: x.j, way: x.way, mat: x.mat, score: x.s, why: (x.mat > 0 ? matK + ' 특기를 ' : '') + x.way.verb + ' 방식으로 쓰는 일' }; });
    var costly = ways.filter(function (x) { return x.costly; });
    return { ok: true, version: VERSION, mode: 'legacy', weapon: { el: w1.el, elK: EL_K[w1.el], elH: EL_H[w1.el], group: w1.group, groupName: GN[w1.group], title: G.MantraWeaponData && G.MantraWeaponData.el ? G.MantraWeaponData.el[w1.el].title : '' }, weapon2: w2 ? { el: w2.el, elK: EL_K[w2.el], groupName: GN[w2.group] } : null, status: A.status, ways: ways, pick: pick, costly: costly, jobs: out };
  }
  // ── 커리어 판정 단일 출처(2026-12-07 "커리어운 심화 풀이 일관성 전수검토" → 1~6 수정) ──
  //   직업 TOP(이 모듈)과 업종·분야 순위, 合·逆, '지원할 곳'이 서로 다른 계산으로 엇갈리던 것을 막는다.
  //   다른 블록은 이 판정의 '쓰는 방식'(판·상신 = 맞는 방식, 득이 안 되는 방식 = 부담 방식)을 따라 업종·분야 이름을 보정한다.
  var WAY_KW = { teach: /교육|강의|학원|상담|콘텐츠|출판|코치|강사|기획|방송|통번역|전하/, make: /IT|디자인|창작|제조|공방|수리|기술|연구|의료|한방|미용|패션|개발|엔지니어|생산/, sell: /영업|유통|무역|물류|음식|카페|소매|편의점|숙박|금융|보험|부동산|마케팅|서비스|여행|거래|사업|판매|운영/, duty: /공공|관리|법률|감사|행정|군·|경찰|보안|복지|사무|회계|공무/, self: /자영업|프리랜서|스포츠|체육|1인|창업/ };
  function waysOfName(name) { name = String(name || ''); return Object.keys(WAY_KW).filter(function (k) { return WAY_KW[k].test(name); }); }
  var FCACHE = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function careerFrame(M, ch) {
    if (!M || !ch) return null; var hit = FCACHE && FCACHE.get(ch); if (hit) return hit;
    var r = null; try { r = judge(M, ch, { n: 10 }); } catch (e) { r = null; }
    if (!r || !r.ok || !r.pick || !r.pick.length) return null;
    var pick = r.pick.map(function (p) { return p.id; }), rest = (r.ways || []).filter(function (w) { return pick.indexOf(w.id) < 0; }).sort(function (a, b) { return a.r - b.r; });
    var bad = rest[0] && rest[0].r < 0 ? rest[0] : null;
    var D = G.MantraWealthCareerData, top = (r.jobs || []).map(function (x) { return x.name; }), badJobs = [];
    if (bad && D && D.JOBS) badJobs = tagJobs(D.JOBS.filter(function (j) { return j.on !== false; })).filter(function (j) { var w = j._ways || {}, k = Object.keys(w).sort(function (a, b) { return w[b] - w[a]; })[0]; return k === bad.id && !(w[pick[0]] >= 0.5) && !(w[pick[1]] >= 0.5) && top.indexOf(j.name) < 0; }).map(function (j) { return j.name; });
    var out = { r: r, pick: pick, pickWays: r.pick, bad: bad, top: top, badJobs: badJobs, name: function (id) { return (WAY_BY[id] || {}).name || ''; } };
    if (FCACHE) FCACHE.set(ch, out); return out;
  }
  // 업종·분야 이름 하나가 이 판정과 맞는지: 판 방식 +15 · 상신 방식 +8 · 부담 방식만 해당 −12. lock: 판 방식이면 '덜 맞음' 쪽에 두지 않는다
  function nameFit(M, ch, name) {
    var F = careerFrame(M, ch); if (!F) return null; var ws = waysOfName(name); if (!ws.length) return { adj: 0, ways: ws };
    if (ws.indexOf(F.pick[0]) >= 0) return { adj: 15, way: F.pick[0], wayName: F.name(F.pick[0]), lock: 'good', ways: ws };
    if (F.pick[1] && ws.indexOf(F.pick[1]) >= 0) return { adj: 8, way: F.pick[1], wayName: F.name(F.pick[1]), lock: 'ok', ways: ws };
    if (F.bad && ws.every(function (w) { return w === F.bad.id; })) return { adj: -12, way: F.bad.id, wayName: F.bad.name, lock: 'bad', ways: ws };
    return { adj: 0, ways: ws };
  }
  // ── 시기별 맞는 일의 형태(2026-12-31) ── 직업은 평생 하나가 아니므로 10년 운마다 어떤 형태로 일하면 좋은지 고른다.
  //  직업 이름은 나열하지 않는다(사용자 결정: 헷갈림) — 자리·역할·수입의 모양으로 풀어 쓴다.
  //  방식 점수 = 타고난 방식(판 2 · 상신 1.5) + 용신 역할×0.5 + 그 10년에 들어온 십성(천간 1.2 · 지지 1.8, 기신·구신이면 30%만).
  var BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var STANCE = { 순풍: '벌이고 넓히기 좋은 때', 보통: '하던 일을 다지는 때', 주의: '크게 벌이기 전에 점검할 때', 부담: '지키면서 준비할 때' };
  var FORM = {
    duty: { name: '자리를 맡아 일하는 형태', how: '조직이나 자격의 틀 안에서 역할과 책임이 분명한 자리를 맡아요. 관리·운영·점검처럼 믿고 맡기는 일이 쌓일수록 올라가요.', money: '월급·직책 수당·장기 계약처럼 정해진 수입', add: '맡은 자리의 책임과 기준을 더하면' },
    make: { name: '직접 만들어 내는 형태', how: '내 손으로 결과물이나 기술 서비스를 만들어요. 실무자·전문가·프리랜서처럼 만든 것의 품질로 평가받는 자리가 맞아요.', money: '건별 작업비·프로젝트 보수·내 상품 판매', add: '직접 만드는 기술과 결과물을 더하면' },
    sell: { name: '팔고 굴리는 형태', how: '사람과 물건, 돈의 흐름을 연결해요. 영업·유통·매장이나 사업 운영처럼 거래를 성사시키고 손익을 챙기는 자리가 맞아요.', money: '성과급·수수료·사업 이익처럼 실적에 따라 달라지는 수입', add: '거래를 성사시키고 손익을 챙기는 감각을 더하면' },
    teach: { name: '알려 주고 자문하는 형태', how: '배우고 겪은 것을 정리해 전해요. 교육·상담·기획·자문처럼 지식과 자격이 값이 되는 자리가 맞아요.', money: '강의료·상담료·자문료·저작 수입', add: '아는 것을 정리해 알려 주는 일을 더하면' },
    self: { name: '내 이름으로 하는 형태', how: '간판을 내 이름에 두고 움직여요. 1인 사업·프리랜서·동업처럼 내가 정하고 내가 책임지는 자리가 맞아요. 편을 같이할 동료가 있으면 훨씬 덜 지쳐요.', money: '직접 따낸 일의 수입(들쭉날쭉할 수 있어요)', add: '내 이름과 사람 관계를 앞에 내세우면' },
  };
  // 시기별 직장·사업(2026-12-31): 사업은 셋이 모두 맞아야 '해도 되는 때' — ① 운이 보통 이상(주의·부담 아님)
  //  ② 그 10년에 득 되는 식상·재성이 들어옴(벌 거리) ③ 감당할 힘(신약이 아니거나 득 되는 인성·비겁이 들어옴).
  //  중심 형태가 '자리를 맡는' 관성이면 사업 전환은 권하지 않고 병행 시험까지만.
  var WORKV = { job: '직장에 있는 편이 나은 때', side: '직장을 지키며 작게 시험해 볼 때', biz: '내 사업을 해 볼 만한 때' };
  function workVerdict(ch, cond, brought, main) {
    var good = function (g) { return brought.some(function (w) { return w.g === g && w.r >= 0; }); };
    var calm = cond === '순풍' || cond === '보통', earn = good(1) || good(2), help = ch.strength && ch.strength.help;
    var bear = !(help < WEAK) || good(4) || good(0);
    var key = cond === '부담' ? 'job' : calm && earn && bear ? (main.id === 'duty' ? 'side' : 'biz') : earn && bear ? 'side' : calm && (main.id === 'self' || main.id === 'sell' || main.id === 'make') ? 'side' : 'job';
    var why = key === 'biz' ? '벌 거리가 되는 흐름이 들어오고, 감당할 힘도 받쳐 줘요. 그래도 처음부터 크게 빚내지 말고 손해 한도를 정해 두세요.'
      : cond === '부담' ? '흐름이 무거운 때라 고정 수입을 지키는 게 먼저예요. 사업 준비는 해도 벌이는 건 미루세요.'
      : !earn ? (key === 'side' ? '하고 싶은 마음은 커지지만 돈이 되는 흐름은 아직 약해요. 퇴사하지 말고 작은 규모로 반응부터 보세요.' : '새로 돈을 벌 거리보다 맡은 자리를 키우는 흐름이에요.')
      : !bear ? '돈이 될 기회는 보이지만 혼자 감당하기에는 힘이 부쳐요. 기반을 두고 움직이세요.'
      : main.id === 'duty' && calm ? '기회는 있지만 중심은 자리를 맡는 흐름이라, 직장을 두고 곁에서 시험하는 편이 안전해요.'
      : '기회는 있지만 조심해야 하는 때예요. 고정 수입을 두고 작게 시험하세요.';
    return { key: key, name: WORKV[key], why: why };
  }
  function periods(M, ch, opt) {
    opt = opt || {};
    var list = ch.daeun && ch.daeun.list, base = judge(M, ch, { n: 4 }); if (!list || !base || !base.ok || !base.pick || base.pick.length < 2) return null;
    var now = opt.now || Date.now(), cur = -1; list.forEach(function (x, i) { if (x.startMs <= now) cur = i; });
    var from = Math.max(cur, 0), least = Math.max(20, opt.fromAge || 0); while (from < list.length - 1 && list[from].startAge + 9 < least) from++;
    var dEl = Math.floor(ch.pillars.day.s / 2) % 5, p0 = base.pick[0], p1 = base.pick[1];
    var out = list.slice(from, from + (opt.count || 4)).filter(function (x) { return x.startAge < 75; }).map(function (x) {
      var sg = (Math.floor(x.s / 2) % 5 - dEl + 5) % 5, bg = (BR_EL[x.b] - dEl + 5) % 5;
      var ranked = base.ways.map(function (w) {
        var luck = (sg === w.g ? 1.2 : 0) + (bg === w.g ? 1.8 : 0);
        return { w: w, luck: luck, s: (w.g === p0.g ? 2 : w.g === p1.g ? 1.5 : 0) + 0.5 * w.r + luck * (w.r >= 0 ? 1 + 0.25 * w.r : 0.3) };
      }).sort(function (a, b) { return b.s - a.s || b.w.r - a.w.r || a.w.g - b.w.g; });
      // 곁들일 방식은 그 10년에 새로 들어온 득 되는 십성(지지 우선)을 먼저 — 시기마다 달라지는 몫
      var main = ranked[0].w, fresh = [bg, sg].map(function (g) { return base.ways.filter(function (w) { return w.g === g; })[0]; }).filter(function (w) { return w.r >= 0 && w.g !== main.g; })[0], second = fresh || ranked[1].w;
      var burden = ranked.filter(function (q) { return q.luck > 0 && q.w.r < 0; }).map(function (q) { return q.w; });
      var cond = x.ev && x.ev.condition, got = base.ways.filter(function (w) { return w.g === sg || w.g === bg; });
      return { startAge: x.startAge, endAge: x.startAge + 9, startYear: x.startYear, endYear: x.startYear + 9, current: list.indexOf(x) === cur,
        condition: cond, stance: STANCE[cond] || STANCE['보통'], main: main, second: second, brought: got, work: workVerdict(ch, cond, got, main), burden: burden,
        form: FORM[main.id], side: FORM[second.id] };
    });
    return out.length ? { ok: true, list: out } : null;
  }
  var api = { VERSION: VERSION, MODE: MODE, WAYS: WAYS, waysOfJob: waysOfJob, tagJobs: tagJobs, rankWays: rankWays, periods: periods, FORM: FORM, frameOf: frameOf, judge: judge, judgeLegacy: judgeLegacy, careerFrame: careerFrame, nameFit: nameFit, waysOfName: waysOfName };
  G.MantraJobWeapon = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
