/* 신년운세 조합기 — AI 호출 없이 미리 쓴 문구를 조건으로 골라 한 권의 풀이로 묶는다.
   입력: { birth, targetYear, mode } — mode 'public' 이면 검수 전(draft) 토정 현대어 풀이는 빼고 원문만, 'preview' 면 모두.
   의존(전역 또는 deps 인자): Manse(만세력), TojeongEngine, TojeongText, TojeongSupplement, TojeongModern, NewyearSajuLink, NewyearBlocks, NewyearPacks.
   순서: 근거(데이터로 만든 사실 문장) → 기질·상황 → 현실 사례 → 실천 조언. 토정비결과 사주는 각각 풀고, 방향이 다르면 섞지 않고 나눠 보여 준다. */
(function (root) {
  'use strict';
  var TG_GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
  var TG_PLAIN = { 비견: '나와 같은 편, 동료', 겁재: '경쟁자, 나눠 가질 사람', 식신: '꾸준히 만들고 해내는 일', 상관: '말과 표현, 튀는 재주', 편재: '움직이는 큰돈, 바깥 활동', 정재: '꼬박꼬박 들어오는 돈, 살림', 편관: '갑작스러운 책임과 압박', 정관: '지켜야 할 규칙과 평가', 편인: '혼자 파고드는 공부, 직감', 정인: '도와주는 사람, 자격과 문서' };
  var BAND_PLAIN = { 순풍: '순풍(일이 잘 풀리는 편)', 보통: '보통(큰일 없이 지나가는 편)', 주의: '주의(조심할 일이 많은 편)', 부담: '부담(버텨야 할 일이 많은 편)' };
  var REL_PLAIN = { 천간합: '어울림', 천간충: '생각이 흔들림', 육합: '손잡음', 삼합: '큰 어울림', 반합: '반쯤 어울림', 방합: '같은 방향으로 모임', 충: '크게 흔들림', 형: '서로 긁힘', 파: '틀어짐', 해: '서운함', 원진: '괜한 미움', 귀문관: '예민해짐' };
  var EL_PLAIN = { 목: '나무(목)', 화: '불(화)', 토: '흙(토)', 금: '쇠(금)', 수: '물(수)' };
  var EL_HJ = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var elHj = function (el) { return EL_PLAIN[el] ? EL_PLAIN[el].replace(')', '·' + EL_HJ[el] + ')') : '-'; };   // '불(화·火)'   // 근거 줄 표시용(한자가 든 문장은 화면에서 근거 접기로 간다 — 끝 요약 줄과 본문에 두 번 보이지 않게)
  var DIR_KO = { good: '좋음', neutral: '보통', caution: '조심', burden: '버팀' };
  var TONE_SIDE = { good: 'up', caution: 'down', burden: 'down' };   // 원문 월별 결의 밝음·조심(보통은 어느 쪽도 아님)
  var RANK = { 순풍: 3, 보통: 2, 주의: 1, 부담: 0 };
  // 받침에 맞는 '이에요/예요'
  var ieyo = function (w) { var s = String(w || ''), ch = s.charCodeAt(s.length - 1) - 0xAC00; return s + (ch >= 0 && ch <= 11171 && ch % 28 === 0 ? '예요' : '이에요'); };

  // 좋은 점·조심할 점 한 항목씩: 마침표가 없으면 붙인다(화면이 문장 끝으로 줄을 나눈다. 72괘 326항목이 마침표 없이 끝남)
  var endDot = function (list) { return list.map(function (t) { t = String(t).trim(); return /[.!?…]$/.test(t) ? t : t + '.'; }); };
  // 사주 지수 요약은 엔진 문장(~입니다)이라 화면 말투(해요체)로 맺는다
  // 2026-12-20 지수 옆 한 줄 설명: 엔진 문장('부담·불안정이 큰 시기입니다')을 생활 말로. 뜻과 등급은 그대로
  var EASY_SUM = {
   "적성 분야가 활성화되고 구조도 받쳐 성과를 내기 좋은 시기입니다.": "잘하는 일을 맡게 되고 결과도 잘 나오는 해예요.",
   "일의 활동은 많지만 부담·불안정이 큰 시기입니다. 일정과 책임 범위를 조절하세요.": "일은 많은데 그만큼 힘든 해예요. 맡을 일을 줄이고 일정을 넉넉히 잡으세요.",
   "직업 활동의 신호가 잠잠해 기본기를 다지는 데 맞는 시기입니다.": "일이 조용한 해라, 기본기를 다지기 좋아요.",
   "직업 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.": "일은 크게 좋지도 나쁘지도 않은 무난한 해예요.",
   "관계 활동이 활발하지만 변동도 큰 시기입니다.": "만날 일은 많은데 마음이 오르내리는 일도 많은 해예요.",
   "관계 활동은 활발하지만 안정성은 낮은 시기입니다.": "만날 일은 많은데 오래 이어지기는 쉽지 않은 해예요.",
   "관계 활동이 활발하고 안정성도 받쳐 주는 시기입니다.": "만날 일이 많고 사이도 안정되게 이어지는 해예요.",
   "관계 활동은 조용하고 안정적으로 다지는 시기입니다.": "새로운 만남보다 지금 사이를 조용히 다지는 해예요.",
   "관계 환경의 변동 신호가 큰 시기입니다.": "사람 사이에 변화가 많은 해예요.",
   "관계 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.": "사람 사이는 크게 좋지도 나쁘지도 않은 무난한 해예요.",
   "재정 활동은 매우 활발하지만 변동과 부담도 큰 시기입니다.": "돈이 크게 들어오고 크게 나가기도 하는 해예요.",
   "돈의 움직임은 활발하지만 재정적으로 유리한 구조는 아닙니다.": "돈은 많이 오가는데 손에 남기는 쉽지 않은 해예요.",
   "재정 활동이 활발하고 재정적으로도 유리한 시기입니다.": "돈이 활발하게 돌고 손에도 남는 해예요.",
   "돈의 움직임이 활발한 시기입니다. 유리한지는 적합도와 안정성을 함께 보세요.": "돈이 활발하게 도는 해예요. 얼마가 들어오는지보다 얼마가 남는지를 보세요.",
   "재정 활동은 잠잠하지만 안정적으로 지키기 좋은 시기입니다.": "큰돈이 오가지는 않아도 가진 걸 지키기 좋은 해예요.",
   "재정 환경의 변동 신호가 큰 시기입니다.": "돈 사정이 달라지는 일이 많은 해예요.",
   "재정 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.": "돈은 크게 좋지도 나쁘지도 않은 무난한 해예요.",
   "균형·부담 면에서 관리가 필요한 시기입니다.": "몸을 평소보다 잘 챙겨야 하는 해예요.",
   "오행 균형과 조후 균형이 대체로 안정적인 시기입니다.": "몸 상태가 대체로 고르게 이어지는 해예요.",
   "회복·보호 신호가 받쳐 주는 시기입니다.": "지쳐도 금방 회복하는 편인 해예요.",
   "균형·부담 면에서 무난한 시기입니다.": "몸은 크게 좋지도 나쁘지도 않은 무난한 해예요.",
   "여러 주의 신호가 동시에 중첩된 시기입니다. 일정·체력·주변 환경을 여유 있게 점검하세요.": "조심할 일이 여러 개 겹치는 해예요. 일정에 여유를 두고 체력을 남겨 두세요.",
   "두 가지 이상의 주의 신호가 겹칩니다. 서두르거나 무리하는 일정은 줄이는 편이 좋습니다.": "조심할 일이 두 가지 넘게 겹쳐요. 서두르거나 무리하는 일정은 줄이세요.",
   "한 가지 신호만 두드러져 전체 주의도는 제한적입니다.": "조심할 일이 하나쯤 있지만 크게 걱정할 정도는 아니에요.",
   "주의 신호가 두드러지지 않는 시기입니다.": "따로 조심할 일이 눈에 띄지 않는 해예요."
  };
  function politeSum(s) {
    var parts = String(s || '').trim().split(/(?<=\.)\s+/);   // 엔진 요약이 두 문장일 때가 있다
    if (parts.length > 1) return parts.map(politeSum).join(' ');
    var t = parts[0];
    if (/좋습니다\.$/.test(t)) return t.replace(/좋습니다\.$/, '좋아요.');
    if (/아닙니다\.$/.test(t)) return t.replace(/아닙니다\.$/, '아니에요.');
    if (/겹칩니다\.$/.test(t)) return t.replace(/겹칩니다\.$/, '겹쳐요.');   // 2026-12-18 사고 지수 요약이 습니다체로 남던 것
    var m = /^(.*?)(\S+)입니다\.$/.exec(t); return m ? m[1] + ieyo(m[2]) + '.' : t;
  }
  function dep(deps, name) { var v = (deps && deps[name]) || root[name]; if (!v) throw new Error(name + ' 가 로드되지 않았습니다'); return v; }
  // 같은 사람은 늘 같은 문구, 사람마다는 다른 문구가 나오도록 하는 해시(FNV-1a)
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
  var elKey = function (s) { return s ? s.charAt(0) : null; };   // '화(火)' → '화'
  function domainLevel(key, band) {
    if (!band) return 'mid';
    // 건강 등급은 '안정도 높음'(좋음)과 '부담 높음'(나쁨)이 둘 다 '높음'을 품는다 — 안정도만 high
    if (key === 'health') return /안정도/.test(band) ? 'high' : band === '무난' ? 'mid' : 'low';
    if (key === 'accident') return /주의/.test(band) ? 'high' : band === '보통' ? 'mid' : 'low';
    return /높음/.test(band) && !/다소/.test(band) ? 'high' : band === '무난' ? 'mid' : 'low';
  }
  function fill(text, ctx) {
    return String(text || '').replace(/\{(\w+)\}/g, function (m, k) { return ctx.place[k] != null ? ctx.place[k] : ''; });
  }
  // 조건에 맞는 블록 중 가장 구체적인 것(맞은 키가 많은 것), 같으면 해시로
  function pick(blocks, section, ctx, salt, usedIds) {
    var cands = blocks.filter(function (b) {
      if (b.section !== section) return false;
      var w = b.when || {};
      return Object.keys(w).every(function (k) {
        var want = w[k], have = ctx.when[k];
        if (have == null) return false;
        var hv = Array.isArray(have) ? have : [have];
        return want.some(function (x) { return hv.indexOf(x) >= 0; });
      });
    });
    if (!cands.length) return null;
    var best = Math.max.apply(null, cands.map(function (b) { return Object.keys(b.when || {}).length; }));
    cands = cands.filter(function (b) { return Object.keys(b.when || {}).length === best; });
    var c = cands[hash(ctx.seed + section + (salt || '')) % cands.length];
    var useAlt = c.alt && hash(ctx.seed + c.id) % 2 === 1;
    if (usedIds) {   // 한 풀이 안에서 같은 블록 문장이 되풀이되지 않게: 쓴 판이면 다른 판, 둘 다 썼으면 같은 조건의 다른 블록, 없으면 null
      var free = [];
      cands.forEach(function (b) { if (!usedIds[b.id]) free.push([b, false]); if (b.alt && !usedIds[b.id + '#alt']) free.push([b, true]); });
      if (!free.length) return null;
      var pref = free.filter(function (f) { return f[0] === c && f[1] === useAlt; })[0] || free[hash(ctx.seed + section + (salt || '') + 'u') % free.length];
      c = pref[0]; useAlt = pref[1];
      usedIds[c.id + (useAlt ? '#alt' : '')] = 1;
    }
    var src = useAlt ? c.alt : c;
    return { id: c.id + (useAlt ? '#alt' : ''), hook: fill(src.hook, ctx), situation: fill(src.situation, ctx), scene: fill(src.scene, ctx), advice: fill(src.advice, ctx), line: fill(src.line, ctx) };
  }
  function paras(basis, b) {
    var out = [];
    if (b && b.hook) out.push({ role: 'hook', text: b.hook });
    if (basis) out.push({ role: 'basis', text: basis });
    if (b) ['situation', 'scene', 'advice'].forEach(function (r) { if (b[r]) out.push({ role: r, text: b[r] }); });
    return out;
  }

  function compose(input, deps) {
    var M = dep(deps, 'Manse'), TJ = dep(deps, 'TojeongEngine'), TXT = dep(deps, 'TojeongText');
    var SUP = (deps && deps.TojeongSupplement) || root.TojeongSupplement || { gua: {} };
    var MOD = (deps && deps.TojeongModern) || root.TojeongModern || {};
    var LINK = dep(deps, 'NewyearSajuLink'), BLOCKS = (deps && deps.NewyearBlocks) || root.NewyearBlocks || [];
    var Y = input.targetYear || 2027, mode = input.mode || 'public';
    var PACK = ((deps && deps.NewyearPacks) || root.NewyearPacks || {})[Y];
    if (!PACK) throw new Error(Y + '년 연도 자료(years/' + Y + '/pack.js)가 없습니다');

    var tj = TJ.compute({ birth: input.birth, targetYear: Y, options: input.tojeongOptions }, M);
    var sj = LINK.sajuYear(input.birth, Y, M);
    var g = tj.gua, src = TXT.gua[g] || null, sup = SUP.gua && SUP.gua[g] || null, mod = MOD[g] || null;
    var modOk = mod && (mode === 'preview' || mod.status === 'reviewed' || mod.status === 'published');
    // 월별 심화 해설(시범, texts/tojeong-month-deep.js): input.monthStyle === 'premium' 일 때만. 서버 API 는 이 값을 넘기지 않으므로 운영 화면은 그대로다.
    // 공개 모드에서는 검수 전(draft) 해설을 쓰지 않는다(현대어 풀이와 같은 검수 게이트)
    var DEEPSET = (deps && deps.TojeongMonthDeep) || root.TojeongMonthDeep || null;
    var deep = input.monthStyle === 'premium' && modOk && DEEPSET && DEEPSET.DEEP[g] && (mode === 'preview' || DEEPSET.DEEP[g].status !== 'draft' || input.deepApproved === true) ? DEEPSET.DEEP[g] : null;

    // 보충 4괘(tojeong-month-sup.js): 원문 월별 결(mod.months)이 없어 해설의 결(tones)로 대신한다. 화면 말은 '원문' 대신 '괘 풀이'
    var DERIVED = !!(deep && deep.derived), MM = mod && mod.months && Object.keys(mod.months).length ? mod.months : (DERIVED ? deep.tones : null);
    // 달 원문: 규장각본, 없으면 보충 4괘는 1975년 간행본(tojeong-kyunghwa-months.js 가 sup.months 로 붙임)
    var TJM = src ? src.months : sup && sup.months ? sup.months : null, TJM_ALT = !src && !!TJM;
    var WD = DERIVED ? '괘 풀이' : '원문', WDI = DERIVED ? '괘 풀이가' : '원문이', WDN = DERIVED ? '괘 풀이는' : '원문은';
    var seed = [sj.natal.pillars.year, sj.natal.pillars.month, sj.natal.pillars.day, sj.natal.pillars.hour || '-', g].join('|');
    var tgGroup = TG_GROUP[sj.year.stemTG];
    var change = sj.change ? (RANK[sj.change.to] > RANK[sj.change.from] ? 'up' : RANK[sj.change.to] < RANK[sj.change.from] ? 'down' : 'same') : 'same';
    var relTypes = sj.year.relations.map(function (r) { return r.type; });
    var ctx = {
      seed: seed,
      when: {
        stemTG: sj.year.stemTG, branchTG: sj.year.branchTG, tgGroup: tgGroup, band: sj.year.band, rel: relTypes,
        change: change, daeunChanged: sj.change && sj.change.daeunChanged ? [true] : null,
        samjae: sj.year.samjae && sj.year.samjae.active ? sj.year.samjae.stage : null,
        yongEl: elKey(sj.natal.yongsin.yong), giEl: elKey(sj.natal.yongsin.gi),
      },
      place: { yearGz: PACK.gz, yearName: PACK.name, yongPlain: EL_PLAIN[elKey(sj.natal.yongsin.yong)] || '', giPlain: EL_PLAIN[elKey(sj.natal.yongsin.gi)] || '', relWithPlain: '' },
    };
    var withCtx = function (extra) { var c = { seed: ctx.seed, when: Object.assign({}, ctx.when, extra || {}), place: ctx.place }; return c; };
    var used = {};
    // 보강 문안(2026-12-04, texts/saju-rich.js): 괘 원문 × 내 사주 × 올해 세운. input.rich === false 면 예전 분량
    var RICH = input.rich === false ? null : ((deps && deps.NewyearRich) || root.NewyearRich || null);
    var yongEl = elKey(sj.natal.yongsin.yong), heeEl = elKey(sj.natal.yongsin.hee), giEl = elKey(sj.natal.yongsin.gi);
    var roleOf = function (el) { return el === yongEl ? 'yong' : el === heeEl ? 'hee' : el === giEl ? 'gi' : 'other'; };
    // 2027-06-06 → 6월 6일(올해가 아니면 연도 붙임)
    var md = function (s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? (+m[1] !== Y ? m[1] + '년 ' : '') + (+m[2]) + '월 ' + (+m[3]) + '일' : s; };
    var dedupe = function (list) { return list.filter(function (p) { var k = p.text.replace(/\s+/g, ''); if (used[k]) return false; used[k] = 1; return true; }); };

    // ── 근거 문장(데이터) ─────────────────────────
    var dm = sj.natal.dayMaster;
    var basisYear = PACK.name + '의 천간 ' + PACK.gz.charAt(0) + '은 태어난 날의 기운(' + dm.stem + ', ' + dm.element + ')에게 \'' + TG_PLAIN[sj.year.stemTG] + '\'(' + sj.year.stemTG + ') 역할로 들어오고, 올해 흐름은 ' + BAND_PLAIN[sj.year.band] + '이에요.';
    var basisChange = sj.prevYear ? '2026년 ' + sj.prevYear.gz + '년의 흐름(' + (DIR_KO[sj.prevYear.direction] || sj.prevYear.band) + ')과 비교하면 ' + (sj.change.daeunChanged ? (change === 'up' ? '한 단계 올라서고' : change === 'down' ? '한 단계 내려오고' : '비슷한 높이지만') + ', 10년 단위의 큰 흐름(대운)도 이 무렵 바뀌어요.' : (change === 'up' ? '한 단계 올라서요.' : change === 'down' ? '한 단계 내려와요.' : '비슷한 높이예요.')) : '';

    // ── 1. 여는 장 ─────────────────────────
    // 판독 못 한 글자(□)가 든 구는 화면에 내보내지 않는다(그 구만 뺌, 2026-12-04). 원문 파일·관리자 화면에는 그대로 남는다
    var HOLE = /□/, okPair = function (p) { return !HOLE.test(p.join('')); };
    var cleanPairs = function (ps) { var r = (ps || []).filter(okPair); return r.length ? r : null; };
    var supPairs = sup ? (function () { var o = []; for (var i = 0; i * 2 < sup.front.length; i++) o.push({ i: i, p: sup.front.slice(i * 2, i * 2 + 2) }); return o.filter(function (x) { return okPair(x.p); }); })() : [];
    var gx = src ? src.guaxiang.join(' ') : supPairs.length ? supPairs[0].p.join(' ') : '';
    // 원문 한 줄마다 바로 아래에 고전체 해석(verses: {h 원문, k 해석}). 해석은 현대어 풀이와 같은 공개 조건(modOk)에서만 보인다
    var VERSE = (deps && deps.TojeongVerse) || root.TojeongVerse || { LINES: {}, SUPP: {} };
    function verseLines() {
      if (src) return src.guaci.slice(0, 3).map(function (p, i) {
        var same = i === 0 && p.join('') === src.guaxiang.join(''), line = (VERSE.LINES[g] || [])[i];
        return okPair(p) ? { h: p.join(' '), k: modOk ? (same ? mod.theme : line) || '' : '' } : null;
      }).filter(Boolean);
      if (!sup) return [];
      return supPairs.map(function (x) { return { h: x.p.join(' '), k: modOk ? (VERSE.SUPP[g] || [])[x.i] || (x.i === 0 ? mod.theme : '') || '' : '' }; });
    }
    var open = {
      id: 'open', title: PACK.productTitle,
      paras: [
        { role: 'hook', text: RICH && RICH.OPEN_HOOK && RICH.OPEN_HOOK[sj.natal.dayMaster.stem] || PACK.intro[0] },   // 첫 줄은 일간별(모두에게 같은 문장이 첫인상이 되지 않게)
        RICH && RICH.OPEN_HOOK ? { role: 'situation', text: PACK.intro[0] } : null,
        { role: 'basis', text: '토정비결로 계산한 올해의 괘는 ' + g + '괘로, 나이 ' + tj.steps.upper.age + '세와 올해 수, 태어난 달·날의 올해 수를 더해 나온 번호예요.' },   // 한 문장: 괘 번호 문장이 근거 접기로 가도 뒷문장만 본문에 남지 않게
        { role: 'tojeong', text: '괘의 첫 글귀: ' + gx + (modOk && mod.theme ? ' — ' + mod.theme : ''), verses: gx ? [{ h: gx, k: modOk && mod.theme ? mod.theme : '' }] : null },
        { role: 'situation', text: PACK.symbol.line },
        { role: 'note', text: PACK.intro[1] },
      ].filter(Boolean).concat(RICH ? openRich() : []).concat(tj.notes.map(function (n) { return { role: 'note', text: n }; })),
    };
    function yearWords() {
      var tone = modOk ? mod.tone : null;
      return [RICH.DM_KEY[sj.natal.dayMaster.stem], { good: '열리는 문', neutral: '제자리 다지기', caution: '한 박자 쉼', burden: '지키는 힘' }[tone], { 순풍: '밀어 주는 바람', 보통: '고른 걸음', 주의: '살피는 눈', 부담: '버티는 힘' }[sj.year.band]];
    }
    function openRich() {
      var tone = modOk ? mod.tone : null, gside = { good: 'up', neutral: 'mid', caution: 'down', burden: 'down' }[tone], bside = { 순풍: 'up', 보통: 'mid', 주의: 'down', 부담: 'down' }[sj.year.band];
      var yw = yearWords(), w1 = yw[0], w2 = yw[1], words = yw.filter(Boolean), out = [];
      if (words.length >= 2) out.push({ role: 'situation', text: '올해 나를 ' + (words.length === 3 ? '세' : '두') + ' 낱말로 말하면 ' + words.map(function (w) { return '「' + w + '」'; }).join('·') + '이에요. ' + (w2 && w1 ? '올해 마음이 흔들리는 날에는 이 세 낱말부터 떠올려 보세요.' : '올해 마음이 흔들리는 날에는 이 두 낱말부터 떠올려 보세요.') });
      if (gside && bside) out.push({ role: 'situation', text: RICH.OPEN_WEAVE[gside][bside] });
      return out;
    }

    // ── 2. 총운 ─────────────────────────
    var totalCore = pick(BLOCKS, 'total', ctx);
    // 관계 블록의 {relWithPlain} = 그 관계를 만드는 원국 기둥의 쉬운 이름
    var PILLAR_PLAIN = { 연주: '태어난 해의 기운', 월주: '태어난 달의 기운', 일주: '나 자신(태어난 날)의 기운', 시주: '태어난 시의 기운' };
    // 2026-12-07 전수 검토: 올해 글자가 원국과 합·충 등을 하나도 만들지 않고 삼재도 아니면 '기회와 위기' 절이 비었다 — 그 자체를 풀어 준다
    var QUIET_YEAR = { hook: '올해는 당신을 흔드는 사람이 별로 없어서, 핑계도 댈 수 없는 해예요.', situation: '남 때문에 계획이 틀어지는 일이 적다 보니, 내가 하면 되고 안 하면 그대로예요.', scene: '갑자기 큰일이 터지지도 않지만 누가 등 떠밀어 주지도 않아서, 미뤄 둔 일이 연말까지 그대로 남아 있기 쉬워요.', advice: '그러니 기다리지 말고 내가 먼저 날을 잡아야 해요. 꼭 끝낼 일 두세 가지를 봄이 오기 전에 정해 두세요.' };
    var relBlock = null;
    if (relTypes.length) {
      relBlock = pick(BLOCKS, 'relation', withCtx({ rel: relTypes }), 'rel');
      if (relBlock) {
        var relType = relBlock.id.replace(/^relation\./, '').replace(/#alt$/, ''), rr = sj.year.relations.find(function (x) { return x.type === relType; }) || sj.year.relations[0];
        ctx.place.relWithPlain = rr.with[0] === '일주' ? '타고난 내 성격' : PILLAR_PLAIN[rr.with[0]] || '타고난 기운';
        relBlock = pick(BLOCKS, 'relation', withCtx({ rel: relTypes }), 'rel');   // 자리표시를 채워 다시 만든다(같은 해시라 같은 블록)
      }
    }
    var changeBlock = pick(BLOCKS, 'change', ctx);
    var samjaeBlock = ctx.when.samjae ? pick(BLOCKS, 'samjae', ctx) : null;
    var tjTotal = [];
    if (src && cleanPairs(src.guaci.slice(0, 3))) tjTotal.push({ role: 'tojeong', text: '토정비결 원문: ' + cleanPairs(src.guaci.slice(0, 3)).map(function (p) { return p.join(' '); }).join(' / '), verses: verseLines() });
    if (sup && !src && supPairs.length) tjTotal.push({ role: 'tojeong', text: '토정비결 원문(보충본): ' + supPairs.map(function (x) { return x.p.join(' '); }).join(' '), verses: verseLines() });
    // 개요는 첫 문장만 — 나머지는 아래 좋은 점·조심할 점과 내용이 겹친다
    if (modOk && mod.overview && mod.overview[0]) tjTotal.push({ role: 'tojeong', plain: true, text: mod.overview[0] });   // plain = 풀이(존댓말): 옛 글귀 서찰이 아니라 본문 모양
    var tjTone = modOk ? mod.tone : null;
    var cmp = LINK.compare(tjTone, sj.year.direction);
    var bridge = cmp.kind !== 'unknown' ? pick(BLOCKS, 'bridge', withCtx({ compare: cmp.kind }), 'bridge-year') : null;
    var total = {
      id: 'total', title: '2027 총운',
      sections: [
        { id: 'core', title: '핵심 흐름', paras: dedupe(paras(basisYear, totalCore)) },
      ].concat(RICH ? [meSection()] : []).concat([
        { id: 'tojeong', title: '토정비결이 말하는 올해', paras: dedupe(tjTotal.concat(modOk && mod.good && mod.good.length ? [{ role: 'good', text: endDot(mod.good).join(' ') }] : []).concat(modOk && mod.caution && mod.caution.length ? [{ role: 'caution', text: endDot(mod.caution).join(' ') }] : [])) },
      ]).concat(deep ? [halves()] : []).concat([
        { id: 'compare', title: '두 풀이가 만나는 지점', compare: cmp, paras: dedupe(bridge ? paras(cmp.tojeong && cmp.saju ? '토정비결 괘는 올해를 「' + DIR_KO[cmp.tojeong] + '」 쪽으로, 사주 흐름은 「' + DIR_KO[cmp.saju] + '」 쪽으로 봐요.' : null, bridge) : [{ role: 'note', text: '토정비결 괘의 길흉 풀이를 검수하는 중이라, 두 풀이의 방향 비교는 검수 뒤에 보여 드려요.' }]) },
        { id: 'opportunity', title: '기회와 위기', paras: dedupe(relTypes.length ? paras('올해 들어오는 글자와 타고난 사주의 관계\n· ' + sj.year.relations.map(function (r) { return r.with.map(function (w) { return PILLAR_PLAIN[w] || w; }).join('·') + '과 ' + (REL_PLAIN[r.type] || r.type) + '(' + r.type + ')'; }).join('\n· '), relBlock) : []).concat(samjaeBlock ? dedupe(paras('띠로 보는 삼재: ' + sj.year.samjae.group + ' — 올해는 ' + sj.year.samjae.stage + '예요.', samjaeBlock)) : []).concat(!relTypes.length && !samjaeBlock ? paras('올해 들어오는 글자와 타고난 사주의 관계\n· 크게 부딪히거나 묶이는 자리 없음', QUIET_YEAR) : []) },
        { id: 'change', title: '작년과 달라지는 점', paras: dedupe(paras(basisChange, changeBlock)) },
      ]),
    };
    function meSection() {
      var dy = RICH.DM_YEAR[sj.natal.dayMaster.stem] || [], ps = [];
      var hard = sj.year.band === '주의' || sj.year.band === '부담';   // 앞 문단이 '힘든 해'라고 했는데 바로 좋은 말로 시작하면 엇갈려 읽혀 한 문장으로 잇는다
      if (dy.length) ps.push({ role: 'situation', text: (hard ? '힘든 얘기부터 했지만, 당신에게 남는 것도 있는 해예요. ' : '') + dy.slice(0, 2).join(' ') }, { role: 'scene', text: dy[2] }, { role: 'advice', text: dy[3] });
      ps.push({ role: 'situation', text: RICH.ROLE_LINE.stem[roleOf('화')] + ' ' + RICH.ROLE_LINE.branch[roleOf('토')] });
      return { id: 'me', title: '나에게 ' + PACK.name + '은', paras: dedupe(ps.filter(function (p) { return p.text; })) };
    }
    // 한 해의 흐름(시범): 원문 월별 결로 만든 전환 구간 + 상·하반기. 사주 월운은 섞지 않는다
    function halves() {
      var tl = [], k;
      for (k = 1; k <= 12; k++) tl.push({ m: k, tone: MM && MM[k] ? MM[k].tone : null, theme: deep.months[k] ? deep.months[k].theme : '' });
      var turns = [];
      for (k = 1; k < 12; k++) { var a = TONE_SIDE[tl[k - 1].tone], b = TONE_SIDE[tl[k].tone]; if (a && b && a !== b) turns.push((k + 1) + '월(' + (b === 'up' ? '밝아짐' : '조심으로 바뀜') + ')'); }
      var shownOv = (mod.overview && mod.overview[0] || '').replace(/\s+/g, '');
      var core = String(deep.year.core || '').split(/(?<=[.!?])\s+/).filter(function (x) { return shownOv.indexOf(x.replace(/\s+/g, '')) < 0; }).join(' ');
      var ps = [{ role: 'tojeong', plain: true, text: core }, { role: 'h1', text: deep.year.h1 }, { role: 'h2', text: deep.year.h2 }].filter(function (x) { return x.text; });
      if (!(DERIVED && !turns.length)) ps.push({ role: 'basis', text: (DERIVED ? '괘 글귀로 푼 달별 결' : '원문 월별 글귀의 결') + (turns.length ? '이 바뀌는 달(음력): ' + turns.join(' · ') + '.' : '이 한 해 내내 크게 바뀌지 않아요.') });
      return { id: 'halves', title: '한 해의 흐름 — 상반기와 하반기', timeline: tl, paras: dedupe(ps) };
    }

    // ── 3. 분야 ─────────────────────────
    var domainChapter = function (key, title) {
      var d = sj.domains[key] || {}, lvl = domainLevel(key, d.band);
      // 등급 블록과 십성 묶음 블록은 조건 키가 달라 따로 고른다(한쪽 키를 비워 섞이지 않게)
      var main = pick(BLOCKS, key, withCtx({ domainBand: lvl, tgGroup: null, giEl: null }), key);
      var flavor = pick(BLOCKS, key, withCtx({ tgGroup: tgGroup, domainBand: null, giEl: null }), key + 'grp');
      // 엔진 요약이 '무난한 시기'인데 등급은 높음·낮음이면 서로 어긋나 보여서 요약을 뺀다
      var sumOk = d.summary && !(/무난한 시기/.test(d.summary) && lvl !== 'mid')
        && !(key !== 'accident' && ((lvl !== 'low' && /부담·불안정이 큰|관리가 필요/.test(d.summary)) || (lvl === 'low' && /유리한 시기|받쳐 주는/.test(d.summary))))   // 2026-12-18 등급과 반대 결의 엔진 요약('안 흔들려요' 장에 '부담·불안정이 큰 시기')은 뺀다
        && !(key === 'accident' && ((lvl !== 'high' && /겹|중첩/.test(d.summary)) || (lvl === 'high' && /두드러지지 않|제한적/.test(d.summary))));   // 2026-12-18 '주의 신호가 겹쳐요' 바로 뒤 '조용한 해'처럼 반대로 읽히던 것
      var basis = title + ' 지수는 ' + d.score + '점(' + d.band + ')' + (sumOk ? ' — ' + (EASY_SUM[d.summary] || politeSum(d.summary)) : '');
      var ps = paras(basis, main);
      if (!(RICH && RICH.DM_DOMAIN[sj.natal.dayMaster.stem]) && flavor && (!main || flavor.id !== main.id)) ps = ps.concat([{ role: 'situation', text: flavor.hook }, { role: 'advice', text: flavor.advice }].filter(function (p) { return p.text; }));
      var ch = { id: key, title: title, score: d.score, band: d.band, level: lvl, paras: dedupe(ps) };
      if (RICH && RICH.DM_DOMAIN[sj.natal.dayMaster.stem] && RICH.DM_DOMAIN[sj.natal.dayMaster.stem][key]) ch.sections = domainRich(key, title, lvl, (main ? [main.hook, main.situation, main.scene, main.advice].join(' ') : '') + ' ' + ['text', 'scene', 'advice'].map(function (k) { return RICH.DM_DOMAIN[sj.natal.dayMaster.stem][key][k]; }).join(' ') + ' ' + (RICH.YONG_DOMAIN[yongEl] ? RICH.YONG_DOMAIN[yongEl][key] : ''));
      return ch;
    };
    var DOM_LABEL = { wealth: '돈', career: '일', love: '사람', health: '몸' }, DOM_IDX = { wealth: 0, career: 1, love: 2, health: 3 };
    var DOM_DEEP = { wealth: 'money', career: 'work', love: 'people', health: 'body' };
    var DOM_RE = {
      wealth: /재물|재산|돈|이익|이득|손재|재수|땅|논밭|살림|횡재|재운/,
      career: /벼슬|관록|이름|명예|공을|공이|사업|장사|직업|시험|과거|승진|하는 일|꾀하는 일|일이|일을|일에|일은/,
      love: /이성|혼인|결혼|짝|배필|부부|아내|남편|여자|남자|여색|자식|아이|귀인|친구|구설|시비|인연|사귀/,   // '사람'은 '서쪽 사람이 재물에…'처럼 돈 이야기에도 쓰여 뺀다
      health: /몸|병(?!마개)|질병|건강|아프|약을|다치|근심|액운|재앙|우환|상처/,
    };
    var Q_NAME = ['1분기(양력 2~4월)', '2분기(양력 5~7월)', '3분기(양력 8~10월)', '4분기(양력 11월~다음 해 1월)'];
    var quarters = [0, 1, 2, 3].map(function (qi) {
      var ms = sj.months.slice(qi * 3, qi * 3 + 3), avg = ms.reduce(function (a, m) { return a + RANK[m.band]; }, 0) / (ms.length || 1);
      var cnt = {}, grp = null; ms.forEach(function (m) { var gg = TG_GROUP[m.stemTG]; cnt[gg] = (cnt[gg] || 0) + 1; if (!grp || cnt[gg] > cnt[grp]) grp = gg; });
      return { name: Q_NAME[qi], dir: avg >= 2.5 ? 'good' : avg >= 1.5 ? 'neutral' : avg >= 0.75 ? 'caution' : 'burden', group: grp };
    });
    function quoteOf(t) { return '「' + String(t).replace(/[.。]\s*$/, '') + '」'; }
    var quotedMonth = {};
    function tjDomain(key) {
      if (!modOk) return [];
      var re = DOM_RE[key], label = DOM_LABEL[key], ps = [], bright = [], dark = [], mid = [], best = null, bestSc = -99, k;
      for (k = 1; k <= 12; k++) {
        var mm = mod.months && mod.months[k], dm2 = deep && deep.months[k], df = dm2 && dm2[DOM_DEEP[key]];
        if (!mm) continue;
        if (!(re.test(mm.gist || '') || df)) continue;
        var side = TONE_SIDE[mm.tone];
        if (side === 'up') bright.push(k); else if (side === 'down') dark.push(k); else mid.push(k);   // mid: 결이 기울지 않은 달도 목록에 넣는다(2026-12-06: '걸린 달은 5·9월' 뒤에 '가장 또렷한 달은 1월'이 나오던 어긋남)
        // 글귀에 그 분야 말이 직접 있는 달 > 밝은 달 순, 앞 장에서 이미 옮긴 달은 피한다(같은 원문이 두 장에 겹치지 않게)
        var sc = mm.gist ? (re.test(mm.gist) ? 2 : 0) + (side === 'up' ? 1 : 0) - (quotedMonth[k] ? 10 : 0) : -99;
        if (sc > bestSc) { bestSc = sc; best = { m: k, tone: mm.tone, gist: mm.gist }; }
      }
      if (bright.length || dark.length || mid.length) {
        // 네 분야 장(돈·일·사람·몸)이 같은 세 문장 틀로 시작하지 않게 장마다 말투를 돌린다(뜻은 같음, 2026-12-05)
        var all = bright.concat(dark, mid).sort(function (a, b) { return a - b; }), one = all.length === 1, ms = '음력 ' + all.join('·') + '월', V = DOM_IDX[key];
        var lead = one ? [label + ' 이야기가 걸린 달은 올해 괘의 열두 달 글귀 가운데 ' + ms + ' 하나예요.', label + ' 이야기는 ' + ms + ' 글귀 하나에만 나와요.', label + ' 이야기는 열두 달 가운데 ' + ms + ' 글귀에만 보여요.', label + ' 이야기는 ' + ms + ' 글귀 한 곳에만 나와요.'][V]
          : ['올해 괘의 열두 달 글귀 가운데 ' + label + ' 이야기가 걸린 달은 ' + ms + '이에요.', label + ' 이야기는 ' + ms + ' 글귀에 나와요.', label + ' 이야기가 나오는 달은 ' + ms + '이에요.', label + ' 이야기는 ' + ms + ' 글귀에 들어 있어요.'][V];
        var midL = mid.join('·') + '월';
        var toneL = mid.length ? (one ? ['어느 한쪽으로 기울지 않는 달이에요.', '좋고 나쁨을 따로 말하지 않아요.'][V % 2]
            : !bright.length && !dark.length ? ['모두 어느 한쪽으로 기울지 않게 말해요.', '모두 좋고 나쁨을 따로 말하지 않아요.'][V % 2]
            : '그중 ' + [bright.length ? bright.join('·') + '월은 밝게' : '', dark.length ? dark.join('·') + '월은 조심스럽게' : '', midL + '은 어느 쪽으로도 기울지 않게'].filter(Boolean).join(', ') + ' 말해요.')
          : one ? (bright.length ? ['밝게 말하는 달이에요.', '좋은 쪽으로 말해요.'] : ['조심을 말하는 달이에요.', '조심하라는 쪽이에요.'])[V % 2]
          : bright.length && dark.length ? ['그중 밝게 말하는 달은 ' + bright.join('·') + '월, 조심을 말하는 달은 ' + dark.join('·') + '월이에요.', '그중 ' + bright.join('·') + '월은 밝게, ' + dark.join('·') + '월은 조심스럽게 말해요.'][V % 2]
            : bright.length ? ['모두 밝게 말하는 쪽이에요.', '모두 좋은 쪽으로 말해요.'][V % 2] : ['모두 조심을 말하는 쪽이에요.', '모두 조심하라는 쪽이에요.'][V % 2];
        ps.push({ role: 'tojeong', plain: true, text: lead + ' ' + toneL, bright: bright.slice(), dark: dark.slice(), mid: mid.slice() });   // bright·dark: 화면이 달 칩을 초록·빨강으로 그리는 값(2026-12-06)
        if (best && !quotedMonth[best.m]) {
          quotedMonth[best.m] = true;
          var q = quoteOf(best.gist), bm = '음력 ' + best.m + '월';
          ps.push({ role: 'tojeong', plain: true, text: one ? [WDN + ' 이 달을 ' + q + '라고 풀어요.', '그 달 글귀는 ' + q + '라는 구절이에요.', '풀어 보면 ' + q + '라는 뜻이에요.', '그 달 글귀를 풀면 ' + q + '라는 말이에요.'][V]
            : ['그 가운데 ' + label + ' 이야기가 가장 또렷한 달은 ' + bm + '이에요. ' + WDN + ' 이 달을 ' + q + '라고 풀어요.', '가장 또렷하게 말하는 건 ' + bm + '로, ' + q + '라는 구절이에요.', '그중 ' + bm + ' 글귀가 ' + label + ' 이야기를 가장 분명히 해요. 풀어 보면 ' + q + '라는 뜻이에요.', label + ' 이야기가 가장 또렷한 ' + bm + ' 글귀는 ' + q + '라고 풀려요.'][V] });
        }
      } else {
        // 달 글귀가 아예 없는 괘(보충본)는 '짚지 않는다'가 아니라 '전해지지 않는다'이고, 네 장에 같은 말이 반복되지 않게 화면 첫 장(재물)에서만 이유를 말한다
        var noMonths = !mod.months || !Object.keys(mod.months).length, tone = '(' + (DIR_KO[mod.tone] || '보통') + ')';
        ps.push({ role: 'tojeong', plain: true, text: noMonths
          ? (key !== 'wealth' ? label + ' 쪽도 괘 전체 분위기' + tone + '대로 보면 돼요.' : '이 괘는 열두 달 글귀가 전해지지 않는 보충본이라, ' + label + ' 쪽은 괘 전체 분위기' + tone + '대로 보면 돼요.' + (DERIVED ? ' 달마다의 흐름은 12개월 운세에서 괘 글귀로 풀어 드려요.' : ''))
          : '올해 괘의 열두 달 글귀는 ' + label + ' 이야기를 따로 짚지 않아요. 그래서 ' + label + ' 쪽은 괘 전체 분위기' + tone + '대로 보면 돼요.' });
      }
      // 일·사람 장에서는 돈 이야기 문장(재물 구하는 일이 뜻대로…)을 고르지 않는다
      var mine = function (t) { return re.test(t) && (key === 'wealth' || key === 'health' || !DOM_RE.wealth.test(t)); };
      // 2026-12-18 한 해 풀이 문장에 달 숫자가 있으면(「2·5·7·9·12월에 재물…」) 바로 위 달 목록(음력 1·3·5…월)과 달라 보여서 이 장에선 고르지 않는다(총운 장 좋은 점에는 그대로)
      var noMon = function (t) { return !/\d월/.test(t); };
      var gq = (mod.good || []).filter(function (t) { return mine(t) && noMon(t); })[0], cq = (mod.caution || []).filter(function (t) { return mine(t) && noMon(t); })[0];
      var gcq = [gq ? '좋은 말은 ' + quoteOf(gq) + '예요.' : '', cq ? '조심하라는 말은 ' + quoteOf(cq) + '예요.' : ''].filter(Boolean).join(' ');
      if (gq || cq) ps.push({ role: 'tojeong', plain: true, gq: gq || null, cq: cq || null, text: ['토정비결 한 해 풀이에서 ' + label + ' 이야기만 뽑았어요. ', '토정비결은 올해 ' + label + ' 쪽을 이렇게 말해요. ', '옛 책이 올해 ' + label + ' 쪽에 남긴 말이에요. ', '토정비결이 올해 ' + label + ' 쪽에 당부하는 말이에요. '][DOM_IDX[key]] + gcq });
      return ps;
    }
    function domainRich(key, title, lvl, bodyText) {
      var dd = RICH.DM_DOMAIN[sj.natal.dayMaster.stem][key], secs = [];
      var tjp = tjDomain(key);
      if (tjp.length) secs.push({ id: 'tojeong', title: '토정비결이 말하는 올해 ' + DOM_LABEL[key], paras: dedupe(tjp) });
      // 일간 문안은 등급과 따로 쓰여서, 지수가 높거나 낮을 때 한 줄로 이어 준다(낮은 해에 '수입이 오른다'만 읽히지 않게)
      var WAY = { wealth: '돈이 들고 나는 길', career: '일이 풀리는 길', love: '사람과 얽히는 방식', health: '몸이 반응하는 방식' }[key];
      var KEEP = { wealth: '솔직히 늘리는 것보다 새지 않게 지키는 게 먼저예요', career: '솔직히 새 일을 벌이는 것보다 지금 자리를 지키는 게 먼저예요', love: '솔직히 새로운 사람을 만나는 것보다 곁에 있는 사람을 챙기는 게 먼저예요', health: '솔직히 무리하는 것보다 잘 쉬는 게 먼저예요' }[key] || '솔직히 새로 벌이는 것보다 지키는 게 먼저예요';
      var bridge = lvl === 'low' ? '점수가 낮은 해라, ' + KEEP + '. 그걸 알고 보면 올해 ' + WAY + '은 이래요.' : lvl === 'high' ? '점수가 높아서 시작이 든든한 해인데, 올해 ' + WAY + '은 이래요.' : null;
      var me = (bridge ? [{ role: 'basis', text: bridge }] : []).concat([{ role: 'situation', text: dd.text }, { role: 'scene', text: dd.scene }, { role: 'advice', text: dd.advice }]);
      if (RICH.YONG_DOMAIN[yongEl]) me.push({ role: 'situation', text: RICH.YONG_DOMAIN[yongEl][key] });
      secs.push({ id: 'me', title: '내 사주와 ' + PACK.name + ' — ' + title, paras: dedupe(me) });
      var qcnt = {}, gUsed = {}, rows = quarters.map(function (q) {
        var pool = RICH.QDIR[key][q.dir], i = qcnt[q.dir] = (qcnt[q.dir] || 0) + 1;
        var tone = (RICH.GROUP_TONE && RICH.GROUP_TONE[q.group] || {})[key], up = q.dir === 'good' || q.dir === 'neutral';
        var join = tone === -1 && up ? '다만 ' : tone === 1 && !up ? '그래도 ' : '';   // 흐름과 기운 묶음 문장의 결이 엇갈리면 잇는 말(2026-12-05)
        var gl = RICH.GROUP_DOMAIN[q.group] && !gUsed[q.group] ? ' ' + join + RICH.GROUP_DOMAIN[q.group][key] + '.' : ''; gUsed[q.group] = 1;   // 같은 기운 묶음 문장은 처음 분기에만
        return q.name + ': ' + pool[(i - 1) % pool.length] + '.' + gl;
      });
      secs.push({ id: 'quarters', title: '분기별 흐름 (사주 월운 기준)', paras: dedupe([{ role: 'rows', dirs: quarters.map(function (q) { return q.dir; }), text: rows.join('\n') }]) });
      // 이 장 본문(등급 블록·일간 문안)이 이미 한 말과 겹치는 조언은 뺀다(예: '컨디션이 좋을 때 새 습관을 하나 붙여 두세요' 뒤에 '…운동 습관을 하나 붙여 두세요', 2026-12-05)
      var STOP = { 올해: 1, 두세: 1, 보세: 1, 하세: 1, 있어: 1, 좋아: 1, 해요: 1, 같은: 1, 한번: 1, 하나: 1, 이에: 1, 때예: 1, 생기: 1, 쉬워: 1 };
      var stems = function (t) { return (String(t).match(/[가-힣]{2,}/g) || []).map(function (w) { return w.slice(0, 2); }).filter(function (w) { return !STOP[w]; }); };
      var have = {}; stems(bodyText || '').forEach(function (w) { have[w] = 1; });
      var clash = function (t) { var n = 0, seen = {}; stems(t).forEach(function (w) { if (have[w] && !seen[w]) { seen[w] = 1; n++; } }); return n >= 3; };
      var tips0 = (RICH.TIPS[key][lvl] || RICH.TIPS[key].mid).slice(), tips = tips0.filter(function (t) { return !clash(t); }), pickT = [];
      if (tips.length < 3) tips = tips0;
      for (var t = 0; t < 3 && tips.length; t++) pickT.push(tips.splice(hash(ctx.seed + key + 'tip' + t) % tips.length, 1)[0]);
      secs.push({ id: 'tips', title: '올해 이렇게 해 보세요', paras: dedupe([{ role: 'tips', text: pickT.join('\n') }]) });
      return secs;
    }
    var health = domainChapter('health', '건강');
    var giBlock = pick(BLOCKS, 'health', withCtx({ domainBand: null, tgGroup: null }), 'gi');
    // 일간 건강 문안이 이미 같은 몸 부위를 말하면(예: 戊 일간 + 조심할 기운 흙 → 둘 다 소화) 기운 블록은 뺀다
    var GI_BODY = { '토': /소화|위장|속이|더부룩/, '금': /호흡|피부|건조|목·코/, '수': /차가|냉기|순환|붓/, '목': /근육|힘줄|눈이|간/, '화': /열이|심장|잠이 얕/ };
    var dmH = RICH && RICH.DM_DOMAIN[sj.natal.dayMaster.stem] && RICH.DM_DOMAIN[sj.natal.dayMaster.stem].health;
    if (giBlock && dmH && GI_BODY[giEl] && GI_BODY[giEl].test(dmH.text + dmH.scene + dmH.advice)) giBlock = null;
    if (giBlock) health.paras = health.paras.concat(dedupe([{ role: 'situation', text: giBlock.hook }, { role: 'advice', text: giBlock.advice }].filter(function (p) { return p.text; })));
    var acc = domainChapter('accident', '사고·안전');
    if (health.sections) { var ti = health.sections.findIndex(function (s) { return s.id === 'tips'; }); health.sections.splice(ti < 0 ? health.sections.length : ti, 0, { id: 'safety', title: '사고·안전', score: acc.score, band: acc.band, paras: acc.paras }); }
    else health.paras = health.paras.concat(acc.paras);
    health.note = '건강·사고 풀이는 생활 리듬을 살피자는 뜻이에요. 몸에 이상이 느껴지면 운세보다 진료를 먼저 받으세요.';

    var rowCnt = {}, dirCnt = {}, bridgeCnt = {};
    // 2026-12-07 두 풀이가 반대로 보는 달(compare 'different')의 '이달 한 줄': 사주 쪽 한 줄만 쓰면 "밀어붙여도 좋아요"와 토정의 "급한 결정은 하지 마세요"가 한 화면에서 부딪혔다
    //   → 두 풀이를 함께 지키는 한 줄로 바꾸고, 줄 색도 사주 방향 대신 중간색(sumDir: 'neutral')으로
    //   한 사람 풀이 안에서 같은 문장이 되풀이되지 않게 쪽마다 6개를 차례로 쓰고, 다 쓰면 그 달은 이 줄을 뺀다(아래 비교 안내가 이미 두 풀이를 함께 말한다)
    var BRIDGE = {
      down: ['사주는 좋게 보는데 토정비결은 조심하라고 하는 달이에요. 하던 일은 계속하되, 큰돈·보증·새 약속은 한 번 더 따져 보세요.', '하고 싶은 일은 시작해도 좋아요. 다만 토정비결이 조심하라고 한 건 메모해 두고 한 번 더 확인하세요.', '움직여도 되는 달이지만 서두르지는 마세요. 큰 결정은 하루 자고 나서 내리세요.', '기회는 잡되 계약서와 숫자는 두 번 읽어 보세요.', '일은 열심히 하고, 돈과 약속은 천천히 정하세요.', '새 일을 벌여도 괜찮지만, 빌려주거나 보증 서는 일만은 이달 피하세요.'],
      up: ['토정비결은 좋게 보는데 사주는 조금 지치는 달로 봐요. 좋은 제안은 받되, 일을 크게 벌이는 건 다음 달로 미루세요.', '기대는 걸어도 좋지만 몸과 돈은 아껴 쓰세요. 지출은 꼭 필요한 것만 남겨 두면 충분해요.', '반가운 소식이 와도 바로 크게 벌이지 말고, 작게 해 보고 늘려 가세요.', '좋은 말은 기분 좋게 듣고, 결정은 하루 늦게 내리세요.', '들뜨는 일이 생겨도 잠과 끼니는 평소대로 지켜 주세요.', '새로 시작하지 말고 하던 일부터 제대로 끝내세요.'],
    };
    function monthRows(sm, c) {
      if (!RICH) return null;
      var tg = sm.stemTG, n = rowCnt[tg] = (rowCnt[tg] || 0) + 1, cls = sm.direction === 'good' ? 'good' : sm.direction === 'neutral' ? 'neutral' : 'bad';
      var tones = [], TT = RICH.MONTH_ROW_TONE || {};   // tones: 문장마다의 결(g·m·w), 화면 카드 색(2026-12-06)
      var lines = [['wealth', '재물'], ['career', '일'], ['people', '관계'], ['body', '건강']].map(function (a) { var v = RICH.MONTH_ROW[a[0]][tg]; if (!v) return null; var tv = TT[a[0]] && TT[a[0]][tg]; tones.push(tv && tv[(n - 1) % v.length] || 'm'); return a[1] + ' — ' + v[(n - 1) % v.length]; }).filter(Boolean);
      var di = dirCnt[cls] = (dirCnt[cls] || 0) + 1, dl = RICH.MONTH_DIR[cls][di - 1];
      if (!lines.length) return null;
      var sumDir = null, RK = { good: 2, neutral: 1, caution: 0, burden: -1 };
      if (c && c.kind === 'different' && c.tojeong in RK && c.saju in RK) { var side = RK[c.tojeong] > RK[c.saju] ? 'up' : 'down', bi = bridgeCnt[side] = (bridgeCnt[side] || 0) + 1; dl = BRIDGE[side][bi - 1] || null; sumDir = 'neutral'; }
      return { role: 'rows', label: '사주로 본 이달 네 가지', tones: tones, dir: cls, sumDir: sumDir, text: lines.join('\n') + (dl ? '\n' + dl : '') };
    }
    // ── 4. 12개월 (음력 월 = 토정 기준, 함께 절기 월운 = 사주 기준) ─────────────
    var monthUsed = {}, mbFirst = {}, againCnt = {}, diffCnt = {};
    // 두 풀이가 엇갈리는 달의 안내(2026-12-05): 왜 따로 보여 주는지는 처음 한 번만, 뒤 달은 그 달 방향에 맞춘 한마디로(같은 두 문장이 여러 달에 되풀이되지 않게)
    var ADV = { good: '밝게', neutral: '무난하게', caution: '조심스럽게', burden: '무겁게' }, RANK2 = { good: 2, neutral: 1, caution: 0, burden: -1 };
    var DIFF_NOTE = {
      up: ['이달은 토정비결이 사주보다 밝게 봐요. 좋은 말에 기운은 내되, 돈 쓰는 일과 결정은 천천히 하세요.', '토정비결은 {t}, 사주는 {s} 보는 달이에요. 기대는 해도 좋아요. 다만 서두르지는 마세요.', '이달은 두 풀이가 꽤 다르게 말해요. 좋은 말은 마음에만 담아 두고, 몸과 돈은 아껴 쓰세요.', '글귀보다 사주 쪽이 조심을 더 말하는 달이에요. 큰 약속만 한 번 더 확인하면 돼요.'],
      down: ['이달은 사주가 토정비결보다 밝게 봐요. 하고 싶은 일은 하세요. 글귀가 조심하라고 한 것만 따로 챙기면 돼요.', '사주는 {s}, 토정비결은 {t} 보는 달이에요. 시작은 해도 좋지만 처음부터 크게 벌이지는 마세요.', '이달도 두 풀이가 반대쪽을 가리켜요. 할 일은 그대로 하고, 글귀가 걱정한 건 적어 두고 확인하세요.', '글귀가 사주보다 조심을 더 말하는 달이에요. 서두르지만 않으면 충분해요.'],
    };
    function diffNote(c) {
      var put = function (t) { return t.replace('{t}', ADV[c.tojeong]).replace('{s}', ADV[c.saju]); };
      if (!diffCnt.any) { diffCnt.any = 1; return put('토정비결 글귀는 이달을 {t} 보는데, 사주는 {s} 봐요. 둘이 다르게 말할 때는 조심하라는 쪽을 먼저 챙기면 손해 볼 일이 적어요.'); }
      var side = RANK2[c.tojeong] > RANK2[c.saju] ? 'up' : 'down', i = diffCnt[side] = (diffCnt[side] || 0) + 1, list = DIFF_NOTE[side];
      return put(list[(i - 1) % list.length]);
    }
    function againBlock(sm, mgroup) {
      var key = sm.direction + mgroup, first = mbFirst[key]; if (!first) return null;
      var n = againCnt[key] = (againCnt[key] || 0) + 1, k = sm.direction === 'good' ? 'good' : sm.direction === 'neutral' ? 'neutral' : 'bad';
      var HOOK = ['음력 ' + first.m + '월에 겪은 일과 비슷한 일이 다시 생기는 달이에요.', '음력 ' + first.m + '월이 한 번 더 온 것 같은 달이에요.', '음력 ' + first.m + '월과 많이 닮은 달이에요.'];
      var ADVICE = {
        good: ['그때 잘 통했던 방법을 이달에도 다시 써 보세요.', '그때 미뤄 둔 일이 있다면 이달에 마저 꺼내 보세요.', '한 번 해 본 일이라 이번엔 조금 더 빨리 해도 괜찮아요.'],
        neutral: ['그때 해 둔 정리를 이어서 다듬으면 충분해요.', '그때 세운 순서를 그대로 이어 가면 돼요.', '이미 익숙한 달이에요. 새 일보다 하던 일을 끝내세요.'],
        bad: ['그때 어떻게 버텼는지 기억나죠? 이달에도 그대로 하면 돼요.', '그때 조심했던 일을 이번에도 한 번 더 확인하세요.', '이미 한 번 겪어 봤으니, 어디서 실수하는지 당신이 제일 잘 알아요.'],
      };
      var sit = first.tg === sm.stemTG ? ['그달처럼 ', '이번에도 ', '다시 한번 '][(n - 1) % 3] + '\'' + TG_PLAIN[sm.stemTG] + '\' 쪽 일이 많아져요.' : '이번엔 \'' + TG_PLAIN[sm.stemTG] + '\' 쪽 일로 온다는 것만 달라요.';
      return { hook: HOOK[(n - 1) % 3], situation: sit, scene: '', advice: ADVICE[k][(n - 1) % 3] };
    }
    var months = sj.lunarMonths.map(function (lm, li) {
      if (deep && deep.months[lm.lunarMonth]) return deepMonth(lm, li);
      var sm = sj.months[lm.sajuIndex - 1];
      var mgroup = TG_GROUP[sm.stemTG];
      var mb = pick(BLOCKS, 'month', withCtx({ monthDir: sm.direction, tgGroup: mgroup }), 'm' + lm.lunarMonth, monthUsed);
      // 같은 흐름·같은 기운 묶음이 세 번째 오면 문안(두 판)을 다 써서 달 카드가 비었다(후킹 없음): 앞 달을 가리키는 짧은 문장으로 채운다(2026-12-05)
      if (mb) mbFirst[sm.direction + mgroup] = mbFirst[sm.direction + mgroup] || { m: lm.lunarMonth, tg: sm.stemTG }; else mb = againBlock(sm, mgroup);
      // 계절 문장은 음력 달의 한가운데 날이 속한 양력 달로 고른다(음력 10월이 10월 29일에 시작해도 대부분은 11월)
      var midT = (Date.parse(lm.solarStart) + Date.parse(lm.solarEnd)) / 2, solarM = new Date(midT).getUTCMonth() + 1;
      var season = pick(BLOCKS, 'season', withCtx({ solarMonth: solarM }), 's' + solarM);
      var tjm = TJM ? cleanPairs(TJM[lm.lunarMonth]) : null, mm = modOk && mod.months ? mod.months[lm.lunarMonth] : null;
      var c = LINK.compare(mm ? mm.tone : null, sm.direction);
      var ps = [];
      if (tjm) ps.push({ role: 'tojeong', text: '토정비결 ' + lm.lunarMonth + '월: ' + tjm.map(function (p) { return p.join(' '); }).join(' / '), verses: [{ h: tjm.map(function (p) { return p.join(' '); }).join('\n'), k: mm ? mm.gist : '' }] });
      if (mm) ps.push({ role: 'tojeong', text: mm.gist, merged: !!tjm });   // merged: 위 서찰에 함께 보였다
      ps.push({ role: 'basis', text: '사주로 보면 이 무렵(' + md(sm.solarStart) + '~' + md(sm.solarEnd) + ')은 ' + sm.gz + '월, 흐름은 ' + ieyo(sm.band) + '.' });
      if (mb) ps = ps.concat([{ role: 'situation', text: mb.situation }, { role: 'scene', text: mb.scene }, { role: 'advice', text: mb.advice }].filter(function (p) { return p.text; }));
      if (season && (season.line || season.hook)) ps.push({ role: 'scene', text: season.line || season.hook });
      var rws = monthRows(sm, c); if (rws) ps.push(rws);
      if (c.kind === 'different') ps.push({ role: 'note', text: diffNote(c) });
      return { lunarMonth: lm.lunarMonth, label: '음력 ' + lm.lunarMonth + '월', solar: lm.solarStart + ' ~ ' + lm.solarEnd, basis: { tojeong: PACK.basisLabels.tojeongMonth, saju: PACK.basisLabels.sajuMonth }, sajuMonth: sm.gz, direction: sm.direction, tojeongTone: mm ? mm.tone : null, compare: c.kind, hook: mb ? mb.hook : null, paras: dedupe(ps) };
    });

    // 심화 월 카드(시범): 원문 중심 본문 + 사주 월운은 별도 상자(saju). 후킹도 원문 구절에서 뽑은 주제
    var cmpSaid, nextCnt;   // 월 카드를 만들 때 처음 채운다(함수 선언은 위 months 계산보다 먼저 끌어올려지지만 값 대입은 아님)
    function deepMonth(lm, li) {
      var sm = sj.months[lm.sajuIndex - 1], dmn = deep.months[lm.lunarMonth];
      var tjm = TJM ? cleanPairs(TJM[lm.lunarMonth]) : null, mm = MM ? MM[lm.lunarMonth] : null;
      var c = LINK.compare(mm ? mm.tone : null, sm.direction);
      var ps = [];
      if (tjm) ps.push({ role: 'tojeong', text: '토정비결 ' + lm.lunarMonth + '월 원문: ' + tjm.map(function (p) { return p.join(' '); }).join(' / '), verses: [{ h: tjm.map(function (p) { return p.join(' '); }).join('\n'), k: mm && mm.gist ? mm.gist : '' }] });
      ps.push({ role: 'symbol', merged: !!(tjm && mm && mm.gist && (dmn.symbolLead || String(dmn.symbol || '').indexOf(mm.gist) >= 0)), text: dmn.symbolLead && mm && mm.gist ? dmn.symbolLead + ' ' + mm.gist : dmn.symbol });   // 조합 해설은 지금 현대어(관리자 수정 반영)
      if (dmn.life) ps.push({ role: 'life', text: dmn.life });
      [['money', '돈'], ['work', '일'], ['people', '사람'], ['home', '집'], ['body', '몸'], ['move', '이동'], ['dir', '방향']].forEach(function (d) { if (dmn[d[0]]) ps.push({ role: 'domain', label: d[1], text: d[1] + ' — ' + dmn[d[0]] }); });
      if (dmn.do) ps.push({ role: 'do', text: '해 볼 것: ' + dmn.do });
      if (dmn.avoid) ps.push({ role: 'avoid', text: '조심할 것: ' + dmn.avoid });
      var rws = monthRows(sm, c); if (rws) ps.push(rws);
      ps.push({ role: 'next', text: dmn.next || nextLine(lm, li, mm) });
      // 사주 월운(별도 체계) — 기존 월 블록을 그대로 쓰되 본문과 나눈다. 계절 달력 문장(모두에게 같은 문장)은 뺀다
      var mgroup = TG_GROUP[sm.stemTG], mb = pick(BLOCKS, 'month', withCtx({ monthDir: sm.direction, tgGroup: mgroup }), 'm' + lm.lunarMonth, monthUsed);
      var sp = [{ role: 'basis', text: '절기로 보면 이 무렵(' + md(sm.solarStart) + '~' + md(sm.solarEnd) + ')은 ' + sm.gz + '월, 흐름은 ' + ieyo(sm.band) + '.' }];
      if (mb) sp = sp.concat([{ role: 'situation', text: mb.situation }, { role: 'advice', text: mb.advice }]);
      // 비교 안내: 긴 설명은 처음 한 번, 이후 달은 그 달 숫자와 방향만(같은 문장 12번 반복 금지)
      var mn = lm.lunarMonth + '월', kind = c.kind === 'near' ? 'same' : c.kind, first; cmpSaid = cmpSaid || {}; first = !cmpSaid[kind]; cmpSaid[kind] = 1;
      sp.push({ role: 'note', text: kind === 'different' ? (first ? '이 달(' + mn + ')은 토정비결(' + DIR_KO[c.tojeong] + ')과 사주(' + DIR_KO[c.saju] + ')가 다르게 봐요. 토정은 ' + (DERIVED ? '괘 글귀' : '원문 구절') + '로, 사주는 이달 들어오는 기운과 타고난 사주의 관계로 읽기 때문이에요. 한쪽으로 합치지 말고 각각의 근거로 읽어 주세요.' : '이 달(' + mn + ')도 토정비결(' + DIR_KO[c.tojeong] + ')과 사주(' + DIR_KO[c.saju] + ')가 다르게 봐요.')
        : kind === 'same' ? (first ? '이 달(' + mn + ')은 두 풀이가 비슷한 쪽을 가리켜요. 근거가 다른 두 읽기가 겹친 것일 뿐, 그만큼 더 잘 맞는다는 뜻은 아니에요.' : '이 달(' + mn + ')은 두 풀이가 비슷한 쪽(' + DIR_KO[c.tojeong] + ')을 가리켜요.')
          : '이 달(' + mn + ')은 두 풀이를 비교할 근거가 한쪽에 부족해요.' });
      return { lunarMonth: lm.lunarMonth, label: '음력 ' + lm.lunarMonth + '월', solar: lm.solarStart + ' ~ ' + lm.solarEnd, basis: { tojeong: PACK.basisLabels.tojeongMonth, saju: PACK.basisLabels.sajuMonth }, sajuMonth: sm.gz, direction: sm.direction, tojeongTone: mm ? mm.tone : null, compare: c.kind, hook: dmn.theme, style: 'premium', paras: dedupe(ps), saju: { title: '사주 월운으로 본 이달 (별도 체계)', paras: dedupe(sp) } };
    }
    // 다음 달로 잇는 한 줄: 원문 월별 결(tone)이 이어지는지 바뀌는지로 고른다
    //   2026-12-07 오픈 전 검토: 달 칸 색(사주)은 '좋음'인데 '다음 달도 조심하라는 결'로 읽혀 모순처럼 보이던 것 — 토정비결 기준임을 문장에 밝힌다
    function nextLine(lm, li, mm) {
      var nx = sj.lunarMonths[li + 1];
      if (!nx || nx.lunarMonth <= lm.lunarMonth && lm.lunarMonth === 12) return '이 달로 올해 괘의 열두 달 글이 끝나요. 어느 달이 잘 맞았는지 적어 두면 내년 풀이를 읽을 때 꽤 재미있어요.';
      var nm = MM ? MM[nx.lunarMonth] : null, a = TONE_SIDE[mm && mm.tone], b = TONE_SIDE[nm && nm.tone], n = nx.lunarMonth + '월';
      // 같은 경우가 여러 달 이어져도 뒷문장이 똑같이 반복되지 않게 돌려 쓴다(months 계산이 이 함수 아래 var 보다 먼저 돌아서 셈은 처음 쓸 때 만든다)
      var NEXT_TAIL = {
        uu: ['이달에 잘된 일을 그대로 이어 가 보세요.', '잘 풀린 방법을 한 줄로 적어 두었다가 또 써 보세요.', '지치지 않고 이어 가려면 하루쯤은 비워 두고 쉬세요.', '이달 도와준 사람에게 고맙다고 꼭 말하세요. 그래야 다음에 또 도와줘요.', '새 일을 또 벌이기보다 이미 시작한 일을 키워 보세요.', '지금처럼만 하고 카드값만 한 번 확인해 두세요.', '기분 좋을 때 미뤄 둔 연락 하나를 먼저 해 보세요.', '이달 잘된 일을 사진이나 메모로 남겨 두세요. 힘든 달에 꺼내 보면 기운이 나요.'],
        ud: ['지금 벌인 일은 이달 안에 끝내세요.', '넘어갈 약속과 결제는 이달 안에 줄여 두세요.', '일이 잘 풀리는 지금 비상금을 조금 떼어 두세요.', '이달에 한 약속은 적어 두세요. 그래야 잊고 미안해할 일이 없어요.', '일정을 이달보다 조금 헐렁하게 잡으세요.'],
        du: ['그때까지는 무리하지 말고 준비만 해 두세요.', '지금 준비해 둔 게 그때 바로 쓸모 있을 거예요.', '그때 하고 싶은 일 하나를 지금 적어 두세요.', '급한 일이 아니면 그때 하고, 이달은 쉬어 가도 돼요.', '이달에 미뤄 둔 연락도 그때 하면 잘 닿아요.'],
        dd: ['이달에 조심한 것을 똑같이 조심하세요.', '달력에 일보다 쉬는 날부터 먼저 적어 넣으세요.', '잘 자고 잘 먹는 것부터 지키세요.', '큰 결정은 조금 더 미뤄 두고 작은 일부터 끝내세요.', '마음이 무거우면 믿는 사람 한 명에게 털어놓으세요.', '먼 일까지 생각하지 말고 오늘 하루만 챙기세요. 힘든 달이 길어도 지나가요.', '이달에 잘 버틴 나를 칭찬해 주고 하루 푹 쉬세요.'],
        x: ['이달에 무슨 일이 있었는지 한 번 돌아보고 넘어가세요.', '이달 잘된 일과 아쉬운 일을 하나씩 적어 두세요.', '달이 바뀌기 전에 다음 달 할 일 하나만 정해 두세요.', '평소대로만 지내도 충분해요.', '이달 쓴 돈과 시간을 한 번 훑어보고 넘어가세요.', '미뤄 둔 작은 일 하나를 꺼내 보세요.', '크게 바꾸지 말고 작은 습관 하나만 고쳐 보세요.', '이달 만난 사람 가운데 다시 연락할 사람을 정해 두세요.'],
      };
      nextCnt = nextCnt || {};
      var kind = a === 'up' && b === 'up' ? 'uu' : a === 'up' && b === 'down' ? 'ud' : a === 'down' && b === 'up' ? 'du' : a === 'down' && b === 'down' ? 'dd' : 'x';
      var i = nextCnt[kind] = (nextCnt[kind] || 0) + 1, tail = NEXT_TAIL[kind][i - 1] || '';   // 다 쓰면 앞 문장만(같은 문장을 다시 쓰지 않는다)
      if (kind === 'uu') return ('다음 달(' + n + ')에도 토정비결 ' + WDN + ' 좋은 말을 ' + (tail ? '하니, ' + tail : '해요.')).trim();
      if (kind === 'ud') return ('다음 달(' + n + ')은 토정비결 ' + WDI + ' 조심하라고 하는 달이' + (tail ? '니, ' + tail : '에요.')).trim();
      if (kind === 'du') return ('다음 달(' + n + ')에는 토정비결 ' + WDI + ' 한결 밝아져요. ' + tail).trim();
      if (kind === 'dd') return ('다음 달(' + n + ')에도 토정비결 ' + WDN + ' 조심하라고 ' + (tail ? '하니, ' + tail : '해요.')).trim();
      return ('다음 달(' + n + ')에는 토정비결 ' + WDI + ' ' + (b === 'up' ? '좋은 말을 ' : b === 'down' ? '조심하라고 ' : '좋지도 나쁘지도 않게 말') + (tail ? '하니, ' + tail : '해요.')).trim();
    }


    // ── 5. 결정적 시기 ─────────────────────────
    var hiMild = !(sj.peaks.high || []).some(function (p) { return p.band === '순풍'; });   // 2026-12-18 가장 나은 달도 '보통'뿐인 해
    // 블록은 관리자 검수(승인한 것만 공개)를 거치므로 새 블록 대신 여기 둔다
    var PEAK_MILD = { id: 'peak.mild', hook: '올해는 크게 치고 나갈 달이 드물어서, 그나마 일이 덜 막히는 이 무렵에 중요한 일을 모아 두는 게 좋아요.', situation: '열두 달 중에 숨통이 조금 트이는 때이긴 해도 새 일을 벌일 만큼은 아니니, 미뤄 둔 일부터 하나씩 끝내세요.', scene: '서류 마감, 미뤄 둔 연락, 정리할 계약처럼 손만 대면 끝나는 일이 특히 덜 꼬여요.', advice: '욕심내서 다 하려다 하나도 못 끝내면 아까우니, 끝낼 일 두세 가지만 미리 적어 두세요.' };
    var hi = hiMild ? PEAK_MILD : pick(BLOCKS, 'peak', withCtx({ monthDir: 'good' }), 'hi'), lo = pick(BLOCKS, 'peak', withCtx({ monthDir: 'burden' }), 'lo');
    var byDate = function (l) { return l.slice().sort(function (a, b) { return a.solarStart < b.solarStart ? -1 : 1; }); };
    var pHigh = byDate(sj.peaks.high), pLow = byDate(sj.peaks.low), pSpan = function (p) { return md(p.solarStart) + '~' + md(p.solarEnd) + '(' + p.gz + '월)'; };
    var sideOf = function (sd) { return function (x) { x.side = sd; return x; }; };   // side: 화면이 힘이 실리는 때(초록)·조심할 때(빨강) 상자로 나누는 값(2026-12-06)
    var peakPs = paras('가장 잘 풀리는 때: ' + pHigh.map(pSpan).join(', ') + '.', hi);
    if (RICH) peakPs = peakPs.concat(peakRich(pHigh, 'hi'));
    peakPs.forEach(sideOf('hi'));
    var peakLo = paras('가장 조심할 때: ' + pLow.map(pSpan).join(', ') + '.', lo);
    if (RICH) peakLo = peakLo.concat(peakRich(pLow, 'lo'));
    peakPs = peakPs.concat(peakLo.map(sideOf('lo')));
    var peak = { id: 'peak', title: '올해의 결정적 시기', high: sj.peaks.high, low: sj.peaks.low, highMild: hiMild, paras: dedupe(peakPs) };
    function peakRich(list, side) {
      var out = [], seenG = {}, seenLm = {}, saidX = false, saidGood = false;   // 엇갈릴 때 덧붙이는 말은 처음 한 번만
      list.forEach(function (p) {
        var sm = sj.months.filter(function (m) { return m.gz === p.gz && m.solarStart === p.solarStart; })[0]; if (!sm) return;
        var grp = TG_GROUP[sm.stemTG], mo = +p.solarStart.slice(5, 7);
        var t = '양력 ' + mo + '월 무렵(' + p.gz + '월)에는 \'' + TG_PLAIN[sm.stemTG] + '\' 쪽 일이 많아져요.' + (side === 'lo' && !saidGood && /정인|정관|정재|식신|편재/.test(sm.stemTG) ? (saidGood = true, ' 듣기엔 좋은 일 같아도, 힘이 달리는 때라 오히려 짐처럼 느껴지기 쉬워요.') : '');   // 조심할 때에 '도와주는 사람'처럼 좋게 들리는 기운이면 한 번 짚는다
        var lm = sj.lunarMonths.filter(function (x) { return x.sajuIndex === sm.index; })[0], mm = lm && modOk && MM ? MM[lm.lunarMonth] : null, ts = mm ? TONE_SIDE[mm.tone] : null;
        if (ts && seenLm[lm.lunarMonth]) t += ' 이 무렵도 앞에서 본 토정비결 음력 ' + lm.lunarMonth + '월 글귀와 겹치는 때예요.';   // 두 시기가 같은 음력 달이면 같은 문장을 되풀이하지 않는다
        else if (ts) t += ' 같은 무렵 토정비결 음력 ' + lm.lunarMonth + (side === 'hi' && ts === 'up' || side === 'lo' && ts !== 'up' ? '월도 ' : '월은 ') + (ts === 'up' ? '좋은 말을 해서, 두 풀이가 ' + (side === 'hi' ? '같이 밀어주는 때예요.' : '엇갈려요.' + (saidX ? '' : ' ' + WDN + ' 밝게 말해도 사주로는 조심할 때라 속도만 줄이세요.')) : '조심을 말해서, 두 풀이가 ' + (side === 'lo' ? '함께 몸을 사리라고 하는 때예요.' : '엇갈려요.' + (saidX ? '' : ' 사주로는 좋은 때여도 ' + WD + ' 말대로 한 번 더 살피세요.')));
        if (ts) seenLm[lm.lunarMonth] = 1;
        if (ts && (ts === 'up') !== (side === 'hi')) saidX = true;
        out.push({ role: 'situation', text: t });
        if (!seenG[grp] && RICH.PEAK_DO[grp]) { seenG[grp] = 1; out.push({ role: 'advice', text: RICH.PEAK_DO[grp][side] }); }
        else if (seenG[grp]) out[out.length - 1].text += side === 'hi' ? ' 앞에 나온 때와 비슷하니, 그때 정한 일을 이어 가면 돼요.' : ' 앞에 나온 때와 비슷하니, 조심할 것도 똑같이 챙기면 돼요.';
      });
      return out;
    }

    // ── 6. 행동 지침 ─────────────────────────
    var doB = pick(BLOCKS, 'action', withCtx({ giEl: null }), 'do'), avoidB = pick(BLOCKS, 'action', withCtx({ yongEl: null }), 'avoid');
    var action = {
      id: 'action', title: '2027 행동 지침',
      paras: dedupe(paras('올해 힘이 되는 기운(용신): ' + elHj(yongEl) + ', 조심할 기운(기신): ' + elHj(giEl) + '.', doB).map(function (x) { if (x.role !== 'basis') x.side = 'do'; return x; }).concat(paras(null, avoidB).map(function (x) { x.side = 'avoid'; return x; })).concat(RICH ? actionRich() : [])),   // side: 화면의 초록(해 볼 것)·빨강(조심할 것) 상자(2026-12-06)
    };
    function actionRich() {
      var qSaid = {}, lastQ = {};   // 같은 할 일이 두 분기에 그대로 반복되지 않게: 둘째는 다른 판(up2·down2), 셋째부터는 바로 앞 분기를 가리킨다(2026-12-05: '1분기와 같은 결이에요'가 그대로 되풀이되던 것)
      var qDirs = [], out = [{ role: 'rows', label: '분기별로 할 일', dirs: qDirs, text: quarters.map(function (q, qi) {
        var a = RICH.ACT_Q[q.group]; if (!a) return null;
        var side = q.dir === 'good' || q.dir === 'neutral' ? 'up' : 'down', key = q.group + side, t = a[side];
        if (qSaid[t]) t = a[side + '2'] && !qSaid[a[side + '2']] ? a[side + '2'] : null;
        if (!t) { t = (lastQ[key] + 1) + '분기' + (side === 'up' ? '에 시작한 일을 한 번 더 밀어 보세요.' : '에 조심한 것을 이번에도 똑같이 조심하세요.'); }
        qSaid[t] = 1; lastQ[key] = qi; qDirs.push(q.dir); return q.name + ': ' + t;
      }).filter(Boolean).join('\n') }];
      if (RICH.YONG_LIFE[yongEl]) out.push({ role: 'situation', tone: 'good', text: RICH.YONG_LIFE[yongEl] });
      if (RICH.GI_AVOID[giEl] && !avoidB) out.push({ role: 'situation', tone: 'warn', text: RICH.GI_AVOID[giEl] });   // 조심할 기운 블록이 이미 같은 말(새로 벌이지 말기 등)을 하면 빼서 세 번 반복을 막는다
      var yw = yearWords().filter(Boolean), monthsOf = function (l) { return l.map(function (p) { return +p.solarStart.slice(5, 7) + '월'; }).join('·'); };
      var sum = [];
      if (yw.length >= 2) sum.push('올해의 낱말: ' + yw.map(function (w) { return '「' + w + '」'; }).join('·'));
      if (gx) sum.push('괘의 첫 글귀: ' + gx + (modOk && mod.theme ? ' — ' + mod.theme : ''));
      if (pHigh.length) sum.push('잘 풀리는 때: 양력 ' + monthsOf(pHigh) + ' 무렵');
      if (pLow.length) sum.push('숨 고를 때: 양력 ' + monthsOf(pLow) + ' 무렵');
      if (ctx.place.yongPlain) sum.push('힘이 되는 기운: ' + ctx.place.yongPlain + (ctx.place.giPlain ? ', 조심할 기운: ' + ctx.place.giPlain : ''));
      if (sum.length >= 3) out.push({ role: 'rows', label: '올해를 한 장으로', text: sum.join('\n') });
      return out;
    }

    // 2026-12-16 솔직하게, 올해(honest.js): 상세풀이·만세력과 같은 판정에서 올해 걸린 것만 분야 장마다 카드로(팁 절 앞). 판정 파일이 없으면 장은 그대로
    var HON = (deps && deps.NewyearHonest) || root.NewyearHonest, HV = null;
    try { HV = HON ? HON.build(input.birth, Y, M, deps) : null; } catch (e) { HV = null; }
    var addHonest = function (c, key) { var s = HV && HON.section(HV, key, c.level); if (!s) return c;
      var ms = HON.mindSection ? HON.mindSection(HV, key) : null;   // 2026-12-16 마음 다루기 절은 솔직 절 바로 뒤
      if (c.sections) { var ti = c.sections.findIndex(function (x) { return x.id === 'tips'; }); c.sections.splice(ti < 0 ? c.sections.length : ti, 0, s); if (ms) c.sections.splice(c.sections.indexOf(s) + 1, 0, ms); }
      else c.paras = (c.paras || []).concat(s.paras, ms ? ms.paras : []); return c; };
    var chapters = [open, total,
      addHonest(domainChapter('wealth', '재물운'), 'wealth'), addHonest(domainChapter('career', '직업·사업운'), 'career'), addHonest(domainChapter('love', '연애·인연운'), 'love'), addHonest(health, 'health'),
      { id: 'months', title: '12개월 운세', note: months.some(function (m) { return (m.paras || []).some(function (p) { return p.role === 'tojeong'; }); })
        ? '토정비결은 음력 달, 사주는 절기(입춘부터) 달로 봐요. 날짜는 양력으로 함께 적었어요.' + (TJM_ALT ? ' 이 괘의 달 원문은 규장각본에 면이 없어 1975년 간행본 「土亭秘訣 原本解說」에서 가져왔어요.' : '')
        : DERIVED ? '올해 받은 괘는 달마다 글귀가 전해지지 않는 보충본이라, 열두 달은 괘 총론의 그림과 그 안의 달 구절로 풀었어요(원문 달 글귀가 아니라 해설이에요). 사주는 절기(입춘부터) 달로 봐요. 날짜는 양력으로 함께 적었어요.'
        : '올해 받은 괘는 달마다 글귀가 전해지지 않는 보충본이라, 열두 달은 사주 절기(입춘부터) 달로만 읽어요. 날짜는 양력으로 함께 적었어요.', months: months },
      peak, action];
    // 2026-12-18 장 흐름 정리(사용자 "내용이 각각 따로 노는 느낌"): 장 머리 말고 절·뒤쪽 첫 줄이 모두 '올해는 …한 해예요'로 시작해
    //  한 해를 여러 번 서로 다르게 단정하는 것처럼 읽혔다(총운 '목을 조이는 해' 뒤 '거리가 좁혀지는 해', 건강 '몸이 약해요' 뒤 '몸도 서류도 편한 해').
    //  절의 첫 줄은 '어느 쪽에서 본 말인지'를 앞에 붙여 장 머리의 결론을 받치는 한 측면으로 읽히게 한다. 문장 뒷부분·판정은 그대로.
    var FRAME = { 'total:opportunity': '사람과 기회를 보면 ', 'health:safety': '사고·안전만 놓고 보면 ' }, ACT = ['올해는 ', '반대로 '];
    var frameHook = function (p, f) { if (p && p.role === 'hook' && f && /^올해는 /.test(p.text || '')) p.text = f + p.text.slice(4); };
    chapters.forEach(function (c) {
      (c.sections || []).forEach(function (sc) { (sc.paras || []).forEach(function (p) { frameHook(p, FRAME[c.id + ':' + sc.id]); }); });
      if (c.id === 'action') { var ai = 0; (c.paras || []).forEach(function (p) { if (p.role === 'hook') frameHook(p, ACT[ai++]); }); }
    });
    // 나이대 맞춤: 올해 만 나이 65세 이상·20세 미만이면 직장 생활 장면 문장을 그 나이에 맞춘 문장으로 바꾼다(RICH.AGE, 원문·근거 문단은 건드리지 않음)
    var ageNow = Y - (+input.birth.year), ageBand = ageNow >= 65 ? 'senior' : ageNow < 20 ? 'young' : '';
    if (RICH && RICH.AGE && ageBand && RICH.AGE[ageBand]) {
      var AMAP = RICH.AGE[ageBand], HEAD = /^((?:재물|일|관계|건강|돈|사람|집|몸|이동|방향) — |(?:해 볼 것|조심할 것): |[1-4]분기\([^)]*\): )/;
      var ageFix = function (p) {
        if (!p || !p.text || ['tojeong', 'basis', 'note', 'h1', 'h2'].indexOf(p.role) >= 0) return;
        p.text = String(p.text).split('\n').map(function (line) {
          var m = HEAD.exec(line), head = m ? m[1] : '', body = line.slice(head.length);
          return head + body.split(/(?<=[.!?])\s+/).map(function (s) { return AMAP[s] || s; }).join(' ');
        }).join('\n');
      };
      chapters.forEach(function (c) {
        (c.paras || []).forEach(ageFix);
        (c.sections || []).forEach(function (s) { s.paras.forEach(ageFix); });
        (c.months || []).forEach(function (m) { m.paras.forEach(ageFix); if (m.saju) m.saju.paras.forEach(ageFix); });
      });
    }
    return {
      version: 'newyear-compose-1', year: Y, mode: mode,
      tojeong: { gua: g, zhouyi: src ? src.zhouyi : null, guaxiang: src ? src.guaxiang : supPairs.length ? supPairs[0].p : null, source: src ? 'kyu1077' : sup ? 'nl-supplement' : null, steps: tj.steps, notes: tj.notes, modernStatus: mod ? mod.status : null, modernShown: !!modOk },
      saju: { natal: sj.natal, year: sj.year, change: sj.change },
      chapters: chapters,
    };
  }

  // 풀이 전체 문장 목록(검사·PDF 용)
  function sentences(reading) {
    var out = [];
    var walk = function (ps) { (ps || []).forEach(function (p) { out.push({ role: p.role, text: p.text }); }); };
    reading.chapters.forEach(function (c) {
      walk(c.paras);
      (c.sections || []).forEach(function (s) { walk(s.paras); });
      (c.months || []).forEach(function (m) { if (m.hook) out.push({ role: 'hook', text: m.hook }); walk(m.paras); });
    });
    return out;
  }

  var API = { compose: compose, sentences: sentences, TG_GROUP: TG_GROUP, TG_PLAIN: TG_PLAIN };
  root.NewyearCompose = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
