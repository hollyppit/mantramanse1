/* 미래 시뮬레이션(천명감찰관) — 엔진 어댑터(2026-12-11). 읽기 전용, 표시·AI 근거용.
 *  · 만세력 화면이 이미 계산한 명식(ch)과 엔진 공개 함수(Manse.seunRange·wolun·evaluateDomainLuck·gyoungi·daeun.list)만 읽는다.
 *    엔진·핵심 계산 로직은 고치지 않고, 새 명리 판단도 만들지 않는다(등급은 운세 흐름 탭과 같은 기준: 인생 흐름 점수 65↑ 좋음·45↑ 무난, 없으면 luck-grade.js).
 *  · AI 에 보내는 근거 묶음(pack)에는 이름·생년월일·출생지·점수 숫자를 넣지 않는다. 간지·십성·12운성·흐름 이름·등급 말(좋음·무난·조심)만 넣는다.
 *  · 질문에 나온 시기("2029", "내년", "6개월 뒤", "2027 하반기")는 여기서 찾아 그 기간의 세운·월운을 묶음에 더한다(AI 가 운을 계산하지 않게).
 *  브라우저: window.MantraFutureSim · Node: module.exports
 */
(function (root) {
  'use strict';
  var VERSION = 'future-sim-1-2026-12-11';
  var DAY = 864e5;
  var DOM_NAME = { love: '연애', wealth: '재물', health: '건강', accident: '안전(사고수 반대)', job: '취업', move: '이직', career: '직업', business: '사업', marriage: '결혼', noble: '귀인', study: '학업', estate: '문서·이사', social: '대인·구설', family: '부모·가족', windfall: '횡재', child: '자식' };
  // 월운에는 자주 묻는 분야만(묶음 크기를 줄이려고)
  var MONTH_DOMS = ['wealth', 'career', 'business', 'move', 'love', 'health'];
  var OVN = { volatility: '변동', defense: '방어 부담' };

  function kstYM(ms) { var d = new Date(ms + 9 * 3600e3); return [d.getUTCFullYear(), d.getUTCMonth() + 1]; }
  function ymKey(y, m) { return y + '-' + (m < 10 ? '0' : '') + m; }
  function addMonths(y, m, n) { var t = y * 12 + (m - 1) + n; return [Math.floor(t / 12), (t % 12) + 1]; }
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { var k = String(x); if (!s[k]) { s[k] = 1; o.push(x); } }); return o; }

  // ── 등급(운세 흐름 탭과 같은 판정) ──
  function gradeOf(M, ch, x) {
    var P = root.ReportV2 && root.ReportV2.PeakReading, lv = x && x.ev && x.ev.level;
    if (P && P.lifeOf && /^(daeun|seun|wolun)$/.test(lv || '')) {
      try { var n = P.lifeOf(M, ch, x, lv === 'daeun' ? 'daeun' : 'luck'); if (Number.isFinite(n)) return n >= 65 ? '좋음' : n >= 45 ? '무난' : '조심'; } catch (e) { }
    }
    var LG = root.MantraLuckGrade; if (!LG || !x || !x.ev) return null;
    var v = x.ev.level === 'seun' && x.combined != null ? x.combined : x.ev.fitScore;
    try { return LG.flow(v, M).n; } catch (e) { return null; }
  }
  function domGrades(M, ch, x, kind, ms, keys) {
    var LG = root.MantraLuckGrade, out = {}; if (!LG || !M.evaluateDomainLuck) return null;
    var r; try { r = M.evaluateDomainLuck(ch, x, kind, ms != null ? { ms: ms } : {}); } catch (e) { return null; }
    (keys || Object.keys(DOM_NAME)).forEach(function (k) { if (r[k] && Number.isFinite(r[k].score)) { try { out[DOM_NAME[k]] = LG.metric(k, r[k].score).n; } catch (e) { } } });
    return out;
  }
  // 운 글자가 이 명식에서 맡는 역할(통합 용신 판정 ch.unified.roles 를 읽기만)
  function roleOf(M, ch, el) { var u = ch.unified || ch.yong || {}; var r = u.roles && u.roles[el]; return r || null; }
  function luckRoles(M, ch, p) {
    var se = M.stemEl(p.s), be = M.BR_EL[p.b], o = [];
    var rs = roleOf(M, ch, se), rb = roleOf(M, ch, be);
    if (rs) o.push('천간 ' + M.STEM_K[p.s] + '(' + M.EL_K[se] + ') ' + rs);
    if (rb) o.push('지지 ' + M.BR_K[p.b] + '(' + M.EL_K[be] + ') ' + rb);
    return o;
  }
  function flowOf(M, x) {
    var f = x.ev && x.ev.flow; if (!f) return null;
    var ov = ['volatility', 'defense'].filter(function (k) { return f.overlays && f.overlays[k] && f.overlays[k].active; }).map(function (k) { return OVN[k]; });
    return { main: M.flowName(f.primaryFlow), also: f.secondaryFlow ? M.flowName(f.secondaryFlow) : null, alert: ov };
  }
  // 엔진 근거 문장에서 숫자(점수·비율)를 걷어 낸다 — AI 가 숫자를 옮겨 적지 않게
  function noNum(s) {
    return String(s || '').replace(/\s*\((?:[^()]*\d[^()]*)\)/g, '').replace(/[가-힣A-Za-z]*\s?\d+(?:\.\d+)?\s?%/g, '').replace(/[,·]?\s*기회 활성도는\s*\d+/g, '').replace(/\d+(?:\.\d+)?/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
  }
  function basisOf(M, ch, x) {
    var b = luckRoles(M, ch, x);
    if (x.ev && Array.isArray(x.ev.relations)) x.ev.relations.slice(0, 3).forEach(function (r) { b.push('원국과 ' + r); });
    return b;
  }
  function natalOf(M, ch) {
    var P = ch.pillars, pos = ['year', 'month', 'day', 'hour'], nm = { year: '년', month: '월', day: '일', hour: '시' };
    var pillars = pos.filter(function (k) { return P[k]; }).map(function (k) { return nm[k] + '주 ' + M.gzNameK(P[k]) + '(' + M.gzName(P[k]) + ')'; });
    var roles = {}, R = (ch.unified && ch.unified.roles) || (ch.yong && ch.yong.roles) || {};
    Object.keys(R).forEach(function (e) { var r = R[e]; (roles[r] = roles[r] || []).push(M.EL_K[+e]); });
    var gy = []; try { gy = ((ch.patterns && ch.patterns.list) || []).filter(function (g) { return g.status === '성립'; }).slice(0, 3).map(function (g) { return g.name; }); } catch (e) { gy = []; }
    var d = P.day.s;
    return { pillars: pillars, hourKnown: !!ch.hourKnown, dayMaster: M.STEM_K[d] + '(' + M.EL_K[M.stemEl(d)] + ')', strength: ch.strength && ch.strength.zone || null, roles: roles, structures: gy, gender: ch.gender === 'M' ? '남' : '여' };
  }
  function daeunList(M, ch, nowMs) {
    var L = (ch.daeun && ch.daeun.list) || [], cur = M.daeunAt(ch, nowMs);
    return L.map(function (d, i) {
      var to = L[i + 1] ? L[i + 1].startYear - 1 : d.startYear + 9, f = flowOf(M, d);
      return { from: d.startYear, to: to, age: d.startAge, gz: M.gzNameK(d) + '(' + M.gzName(d) + ')', tenGod: d.stemTG + '·' + d.branchTG, grade: gradeOf(M, ch, d), flow: f && f.main, current: cur === d };
    });
  }
  function yearRow(M, ch, x) {
    var f = flowOf(M, x), gy = null; try { gy = M.gyoungi(ch, x.year); } catch (e) { gy = null; }
    return {
      year: x.year, age: x.age, gz: M.gzNameK(x) + '(' + M.gzName(x) + ')', daeun: x.daeun ? M.gzNameK(x.daeun) + ' 대운' : null,
      tenGod: x.stemTG + '·' + x.branchTG, unseong: x.unseong, grade: gradeOf(M, ch, x), flow: f && f.main, flow2: f && f.also, alert: f ? f.alert : [],
      basis: basisOf(M, ch, x), daeunChange: gy ? (gy.near ? '대운 바뀜 전후' : '대운이 바뀌는 해') : null,
      domains: domGrades(M, ch, x, 'seun', x.midMs)
    };
  }
  function monthRows(M, ch, Y) {
    var list; try { list = M.wolun(ch, Y); } catch (e) { return []; }
    return list.map(function (x) {
      var ym = kstYM(x.startMs), f = flowOf(M, x), ms = x.startMs + 12 * DAY;
      return { ym: ymKey(ym[0], ym[1]), sajuYear: Y, term: x.termName, startDay: ym[1] + '/' + new Date(x.startMs + 9 * 3600e3).getUTCDate(), gz: M.gzNameK(x) + '(' + M.gzName(x) + ')', tenGod: x.stemTG + '·' + x.branchTG, unseong: x.unseong, grade: gradeOf(M, ch, x), flow: f && f.main, alert: f ? f.alert : [], basis: basisOf(M, ch, x), domains: domGrades(M, ch, x, 'wolun', ms, MONTH_DOMS) };
    });
  }

  // ── 질문에서 시기 찾기(화면 쪽에서 결정 — AI 가 연도를 계산하지 않게) ──
  // 반환: { years:[Y…], months:[[y,m]…], focus:{from:'YYYY-MM', to:'YYYY-MM'}|null }
  function detectRange(text, now) {
    var t = String(text || ''), Y = now[0], Mo = now[1], years = [], months = [], focus = null, m;
    var re = /(19\d\d|20\d\d|21\d\d)\s*년?/g;
    while ((m = re.exec(t))) years.push(+m[1]);
    var re2 = /(\d{2})\s*년\s*(?:도|에|부터|까지|쯤|상반기|하반기|\d)/g;   // "27년 하반기" → 2027
    while ((m = re2.exec(t))) { var yy = +m[1]; if (yy >= 0 && yy <= 99) years.push(2000 + yy); }
    if (/내후년/.test(t)) years.push(Y + 2); else if (/내년|다음\s*해/.test(t)) years.push(Y + 1);
    if (/올해|금년|이번\s*해/.test(t)) years.push(Y);
    var re3 = /(\d{1,2})\s*년\s*(?:뒤|후|안에|이내|정도 ?뒤)/g; while ((m = re3.exec(t))) { var n = +m[1]; if (n >= 1 && n <= 30) { for (var k = 0; k <= Math.min(n, 10); k++) years.push(Y + k); } }
    var re4 = /(\d{1,2})\s*개월\s*(?:뒤|후|안에|이내|정도 ?뒤)?/g; while ((m = re4.exec(t))) { var mm = +m[1]; if (mm >= 1 && mm <= 36) { for (var j = 0; j <= Math.min(mm + 3, 24); j++) months.push(addMonths(Y, Mo, j)); var e = addMonths(Y, Mo, mm); focus = focus || { from: ymKey(e[0], e[1]), to: ymKey.apply(null, addMonths(e[0], e[1], 5)) }; } }
    if (/반년/.test(t)) { for (var q = 0; q <= 9; q++) months.push(addMonths(Y, Mo, q)); }
    // 상반기·하반기·N월
    var half = /하반기/.test(t) ? 2 : /상반기/.test(t) ? 1 : 0, ys = uniq(years).filter(function (y) { return y >= 1000 && y <= 2099; });
    if (half) { var hy = ys.length ? ys[ys.length - 1] : Y; for (var a = 0; a < 6; a++) months.push([hy, half === 1 ? 1 + a : 7 + a]); focus = { from: ymKey(hy, half === 1 ? 1 : 7), to: ymKey(hy, half === 1 ? 6 : 12) }; }
    var re5 = /(\d{1,2})\s*월/g; while ((m = re5.exec(t))) { var mo = +m[1]; if (mo >= 1 && mo <= 12) { var my = ys.length ? ys[ys.length - 1] : (mo >= Mo ? Y : Y + 1); months.push([my, mo]); } }
    if (/다음\s*달|다음달/.test(t)) months.push(addMonths(Y, Mo, 1));
    if (/이번\s*달|이번달/.test(t)) months.push([Y, Mo]);
    var mk = uniq(months.map(function (x) { return ymKey(x[0], x[1]); }));
    if (!focus && ys.length === 1 && !mk.length && ys[0] !== Y) { focus = { from: ys[0] + '-01', to: ys[0] + '-12' }; for (var b = 1; b <= 12; b++) mk.push(ymKey(ys[0], b)); }   // 한 해만 물으면 그해 월운까지 펼친다
    return { years: ys, months: mk, focus: focus };
  }

  // ── 근거 묶음(pack) ──
  // opts: { now: ms, years:[], months:['YYYY-MM'], focus }
  //  기본: 올해~3년 뒤 세운 + 이번 달부터 12개월 월운. 질문에 나온 시기를 더한다(세운 최대 10개·월운 최대 24개).
  function build(M, ch, opts) {
    opts = opts || {};
    var nowMs = opts.now || Date.now(), now = kstYM(nowMs), Y = now[0], minY = (M.MIN_Y || 1000) + 1, maxY = (M.MAX_Y || 2100) - 2;
    var ys = [Y, Y + 1, Y + 2, Y + 3].concat(opts.years || []).filter(function (y) { return y >= minY && y <= maxY; });
    ys = uniq(ys).sort(function (a, b) { return a - b; });
    if (ys.length > 10) { var extra = ys.filter(function (y) { return (opts.years || []).indexOf(y) >= 0; }); ys = uniq([Y, Y + 1].concat(extra)).sort(function (a, b) { return a - b; }).slice(0, 10); }
    var years = [];
    ys.forEach(function (y) { try { var r = M.seunRange(ch, y, y)[0]; if (r) years.push(yearRow(M, ch, r)); } catch (e) { } });
    // 월운: 엔진은 사주 연도(입춘~) 단위로 12달을 낸다 → 필요한 사주 연도를 모아 펼치고 원하는 달만 고른다
    var want = []; for (var i = 0; i < 12; i++) want.push(ymKey.apply(null, addMonths(Y, now[1], i)));
    want = uniq(want.concat(opts.months || [])).sort();
    if (want.length > 24) { var extraM = (opts.months || []).slice().sort(); want = uniq(want.slice(0, 6).concat(extraM)).sort().slice(0, 24); }
    var sy = {}; want.forEach(function (k) { var yy = +k.slice(0, 4); sy[yy - 1] = 1; sy[yy] = 1; });
    var all = []; Object.keys(sy).map(Number).filter(function (y) { return y >= minY && y <= maxY; }).forEach(function (y) { all = all.concat(monthRows(M, ch, y)); });
    var seen = {}, months = [];
    all.forEach(function (r) { if (want.indexOf(r.ym) >= 0 && !seen[r.ym]) { seen[r.ym] = 1; months.push(r); } });
    months.sort(function (a, b) { return a.ym < b.ym ? -1 : 1; });
    return {
      v: VERSION, now: { year: Y, month: now[1], ym: ymKey(Y, now[1]) },
      natal: natalOf(M, ch), daeun: daeunList(M, ch, nowMs), years: years, months: months,
      focus: opts.focus || null,
      note: '등급(좋음·무난·조심)은 만세력 운세 흐름 탭과 같은 기준. 세운은 입춘, 월운은 절기로 바뀐다. 이 묶음에 없는 시기·지표는 계산되지 않은 것이다.'
    };
  }
  // 묶음에서 시점 하나 찾기: 'YYYY' → 세운, 'YYYY-MM' → 월운
  function pointOf(pack, at) {
    if (!pack || !at) return null; at = String(at);
    if (/^\d{4}$/.test(at)) { for (var i = 0; i < pack.years.length; i++) if (String(pack.years[i].year) === at) return { kind: 'year', row: pack.years[i] }; return null; }
    if (/^\d{4}-\d{2}$/.test(at)) { for (var j = 0; j < pack.months.length; j++) if (pack.months[j].ym === at) return { kind: 'month', row: pack.months[j] }; return null; }
    return null;
  }
  // 명식을 가리키는 이 기기 전용 키(대화 기록 칸 분리용). 생일 원문 대신 간지·성별·시각으로 만든 짧은 해시
  function profileKey(M, ch) {
    var s = ['year', 'month', 'day', 'hour'].map(function (k) { return ch.pillars[k] ? ch.pillars[k].i : 'x'; }).join('-') + '|' + ch.gender + '|' + Math.round((ch.utc || 0) / 6e4);
    var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36);
  }

  var api = { VERSION: VERSION, build: build, detectRange: detectRange, pointOf: pointOf, profileKey: profileKey, noNum: noNum, kstYM: kstYM, ymKey: ymKey, DOM_NAME: DOM_NAME };
  root.MantraFutureSim = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
