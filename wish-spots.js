/* 소원 성취 명당 — 관리자가 출처와 함께 등록한 장소를 내 사주·소원 분야에 맞춰 점수로 순위를 매긴다. 브라우저·Node·Cloudflare Functions 공용.
   · 장소 자체(이름·위치·유형·태그·출처)는 관리자 등록 데이터다. 이 모듈은 장소를 만들어 내지 않고, 주어진 장소를 계산·정렬만 한다.
   · 원국·용신·점수 계산에는 어떤 방식으로도 더해지지 않는다(읽기만). AI 호출 없음.
   · 점수(0~100)는 이 앱의 해석 모델에서 장소끼리 비교하기 위한 상대값이며 통계적 확률이 아니다.
       (2026-12-13 개편) 방위 30 + 소원-방위 20 + 장소 기운 20 + 형세 10 + 소원 분야 태그 15 + 거리 5  (아래 W)
       · 장소 기운: 장소 자체의 오행(산 모양 오성·바다/계곡=수·일반 산=토, 관리자 입력) × 이 사주의 통합 용신 역할, 소원 오행과의 관계
       · 형세: 배산·임수·장풍(감싸 안음)·트인 앞(명당)·물이 감싸 돎·샘·맥(대간·정맥)·안산·남향·옛 기록 명당·전통 신앙 기도처 가점, 전승(lore)은 "전해진다" 설명만, 형국 이름은 설명만, 깎인 절벽·거친 바람·물이 등지고 빠짐 감점(관리자 입력)
       · 장소 기운·형세를 입력하지 않은 장소는 그 항목을 빼고 나머지 비중으로 나눠 계산한다(추정하지 않음)
     방위 적합도: 기준 위치에서 장소까지의 실제 방위각 → 방위오행 → 지역 해석 엔진(MantraRegionReading)의 종합 판정을 0~100 으로 옮긴 값.
     소원-방위 적합도: 소원 분야가 대응하는 오행(Eg)과 이 방향 오행(E)의 관계(같음·생함·극함) × 이 사주에서 Eg 의 억부·조후 역할.
   사용: MantraWishSpots.rank(Manse, chart, spots, base, wishId, { mode }) — base = { lat, lon, name } */
(function (G) {
  'use strict';
  var VERSION = 'wish-spots-20261213-place';
  var EL = ['목', '화', '토', '금', '수'], GN = ['비겁', '식상', '재성', '관성', '인성'];
  var WISH = [
    { id: 'wealth', name: '재물', grp: 2 }, { id: 'business', name: '사업', grp: 1 }, { id: 'study', name: '합격·학업', grp: 4 }, { id: 'career', name: '직업·승진', grp: 3 }, { id: 'job', name: '취업·이직', grp: 3 },
    { id: 'create', name: '창작·표현', grp: 1 }, { id: 'love', name: '인연·결혼', grp: 'love' }, { id: 'family', name: '결혼·가정 화목', grp: 4 }, { id: 'health', name: '건강·회복', grp: 'yong' }, { id: 'general', name: '종합', grp: 'general' },
  ];
  var TYPES = { mountain: '산', temple: '사찰', church: '성당·교회', sea: '바다·해안', spring: '계곡·약수', shrine: '사당·유적', other: '기타' };
  // 2026-12-13 맞춤 명당: 사주 쪽(MantraWishSaju 소원별 필요 기운) × 장소 쪽(MantraPlaceFengshui 산세·수세·좌향·현공) 분리 후 종합.
  //   era = 현공 시간 요소(좌향·지은 해가 확인된 곳의 지금 운 격국, 찾아가는 쪽 방위의 올해 별, 지금 원운 기운과 장소 기운). 자료가 없으면 50(중립).
  var W = { dir: 25, wish: 25, place: 15, form: 10, tag: 10, era: 10, dist: 5 };
  // 산 모양 오성(五星): 전통 형세론의 봉우리 모양 → 오행
  var SHAPE = { wood: ['곧고 높이 솟은 봉우리(목형)', 0], fire: ['뾰족하게 솟은 봉우리(화형)', 1], earth: ['위가 평평한 봉우리(토형)', 2], metal: ['둥근 봉우리(금형)', 3], water: ['물결처럼 이어진 능선(수형)', 4] };
  // 형세: 좋은 조건(+) · 나쁜 조건(-)
  var FORM = { baesan: ['뒤에 산이 받쳐 줌(배산)', 1], imsu: ['앞에 물이 흐름(임수)', 1], jangpung: ['좌우가 감싸 안아 바람이 갈무리됨(장풍)', 1], open: ['앞이 넓게 트임(명당)', 1], hwanpo: ['물이 감싸 안고 돎(환포수·합수)', 1], spring: ['샘·약수가 있음', 1], maek: ['큰 산줄기(대간·정맥)의 맥이 이어짐', 1], ansan: ['앞에 낮은 산(안산)이 마주함', 1], namhyang: ['남향이라 햇볕이 잘 듦', 1], recorded: ['옛 기록에 명당으로 남음', 1], sacred: ['이름난 기도처·성지', 1], harsh: ['깎인 절벽·거친 바위', -1], windy: ['바람이 세게 몰아침', -1], banggung: ['물이 등지고 빠져나감(반궁수·직류수)', -1] };   // 물 흐름 3항목 2026-12-13(수맥은 확인할 자료가 없어 쓰지 않음)
  var TYPE_EL = { sea: 4, spring: 4, mountain: 2 };   // 모양을 모를 때 유형 기본값: 바다·계곡=수, 일반 산=토(간산)
  var ROLE_S = { 용신: 100, 희신: 85, 한신: 60, 구신: 35, 기신: 20 };
  function placeEl(sp) {
    if (sp.shape && SHAPE[sp.shape]) return { el: SHAPE[sp.shape][1], why: SHAPE[sp.shape][0] };
    if (TYPE_EL[sp.type] != null) return { el: TYPE_EL[sp.type], why: sp.type === 'mountain' ? '산(모양 미입력, 산의 기본 기운 토)' : TYPES[sp.type] + '(물의 기운 수)' };
    if ((sp.form || []).some(function (k) { return k === 'imsu' || k === 'hwanpo' || k === 'spring'; })) return { el: 4, why: '터를 적시는 물·샘(수)' };
    return null;
  }
  function formScore(sp) {
    var f = (sp.form || []).filter(function (k) { return FORM[k]; }); if (!f.length) return null;
    var v = 50; f.forEach(function (k) { v += FORM[k][1] > 0 ? 12 : -20; });
    return { score: clamp(v, 0, 100), good: f.filter(function (k) { return FORM[k][1] > 0; }).map(function (k) { return FORM[k][0]; }), bad: f.filter(function (k) { return FORM[k][1] < 0; }).map(function (k) { return FORM[k][0]; }) };
  }
  var uRole = function (ch, e) { var u = ch.unified && ch.unified.roles; var r = u ? u[e] : (ch.yongAll && ch.yongAll.eokbu && ch.yongAll.eokbu.roles || {})[e]; return String(r || '').replace(/^조건부 /, ''); };
  var ROLE_V = { 용신: 2, 희신: 1, 한신: 0, 구신: -1, 기신: -2 };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var wishOf = function (id) { return WISH.filter(function (w) { return w.id === id; })[0] || null; };

  // 등록 장소 검증(관리자 API·테스트 공용). 금지 표현 검사는 하지 않는다.
  var ID_RE = /^[a-z0-9][a-z0-9-]{2,39}$/, DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function validateSpot(f, creating) {
    var out = {}, E = function (m) { return { error: m }; };
    if (f.name !== undefined) { if (typeof f.name !== 'string' || !f.name.trim() || f.name.length > 40) return E('이름은 1~40자입니다'); out.name = f.name.trim(); }
    if (f.lat !== undefined) { if (!Number.isFinite(f.lat) || f.lat < 33 || f.lat > 39.5) return E('위도는 국내 범위(33~39.5)여야 합니다'); out.lat = Math.round(f.lat * 10000) / 10000; }
    if (f.lon !== undefined) { if (!Number.isFinite(f.lon) || f.lon < 124.5 || f.lon > 131.5) return E('경도는 국내 범위(124.5~131.5)여야 합니다'); out.lon = Math.round(f.lon * 10000) / 10000; }
    if (f.type !== undefined) { if (!TYPES[f.type]) return E('유형은 ' + Object.keys(TYPES).join('·') + ' 중 하나입니다'); out.type = f.type; }
    if (f.tags !== undefined) { if (!Array.isArray(f.tags) || !f.tags.length || f.tags.length > 7 || f.tags.some(function (t) { return !wishOf(t) || t === undefined; })) return E('소원 분야 태그는 1~7개이며 알려진 분야만 쓸 수 있습니다'); out.tags = f.tags.filter(function (t, i, a) { return a.indexOf(t) === i; }); }
    if (f.source !== undefined) {
      var s = f.source; if (!s || typeof s !== 'object') return E('출처가 필요합니다');
      if (typeof s.name !== 'string' || !s.name.trim() || s.name.length > 60) return E('출처 이름은 1~60자입니다');
      if (typeof s.url !== 'string' || s.url.indexOf('https://') !== 0 || s.url.length > 300) return E('출처 주소는 https:// 로 시작해야 합니다');
      if (typeof s.checked !== 'string' || !DATE_RE.test(s.checked) || isNaN(Date.parse(s.checked))) return E('확인한 날짜(YYYY-MM-DD)가 필요합니다');
      out.source = { name: s.name.trim(), url: s.url.trim(), checked: s.checked };
    }
    if (f.shape !== undefined) { if (f.shape !== '' && !SHAPE[f.shape]) return E('산 모양은 ' + Object.keys(SHAPE).join('·') + ' 중 하나이거나 비워 둡니다'); out.shape = f.shape; }
    if (f.form !== undefined) { if (!Array.isArray(f.form) || f.form.length > 14 || f.form.some(function (k) { return !FORM[k]; })) return E('형세는 ' + Object.keys(FORM).join('·') + ' 중에서 고릅니다'); out.form = f.form.filter(function (k, i, a) { return a.indexOf(k) === i; }); }
    if (f.lore !== undefined) { if (typeof f.lore !== 'string' || f.lore.length > 80 || /[<>]/.test(f.lore)) return E('전해지는 이야기는 80자 이하 글자로 적습니다'); out.lore = f.lore.trim(); }
    // 좌향(24산, 예 '임좌병향')·향 8방위·지은(중건) 해: 출처가 있을 때만 관리자가 넣는다. 현공 운반은 좌향과 지은 해가 모두 있어야 계산한다.
    if (f.jwa !== undefined) { if (typeof f.jwa !== 'string' || (f.jwa.trim() && !/^[가-힣一-龥]좌[가-힣一-龥]향$/.test(f.jwa.trim().replace(/[坐]/, '좌').replace(/[向]/, '향')))) return E('좌향은 ‘임좌병향’처럼 적습니다'); out.jwa = f.jwa.trim(); }
    if (f.facing !== undefined) { if (f.facing !== '' && ['북', '북동', '동', '남동', '남', '남서', '서', '북서'].indexOf(f.facing) < 0) return E('향은 8방위 중에서 고릅니다'); out.facing = f.facing; }
    if (f.built !== undefined) { if (f.built !== null && f.built !== '' && !(Number.isInteger(+f.built) && +f.built >= 300 && +f.built <= 2100)) return E('지은 해는 300~2100 사이 연도로 적습니다'); out.built = f.built === '' || f.built === null ? null : +f.built; }
    if (f.hyeongguk !== undefined) { if (typeof f.hyeongguk !== 'string' || f.hyeongguk.length > 20 || /[<>]/.test(f.hyeongguk)) return E('형국 이름은 20자 이하 글자로 적습니다'); out.hyeongguk = f.hyeongguk.trim(); }
    if (f.note !== undefined) { if (typeof f.note !== 'string' || f.note.length > 200) return E('비고는 200자 이하입니다'); out.note = f.note.trim(); }
    if (f.on !== undefined) { if (typeof f.on !== 'boolean') return E('on 은 true/false 여야 합니다'); out.on = f.on; }
    if (creating) for (var k of ['name', 'lat', 'lon', 'type', 'tags', 'source']) if (out[k] === undefined) return E('새 장소에는 ' + k + ' 가 필요합니다');
    return { fields: out };
  }

  // 방위 → 소원 → 점수
  function relationOf(E, Eg) {   // 방향 오행 E 가 소원 오행 Eg 에 어떻게 작용하는가
    if (E === Eg) return { score: 100, text: '같은 기운이라 힘을 보태요' };
    if ((E + 1) % 5 === Eg) return { score: 85, text: '그 기운을 키워 줘요' };
    if ((Eg + 1) % 5 === E) return { score: 55, text: '그 기운이 흘러 들어오는 쪽이라 힘이 빠질 수 있어요' };
    if ((Eg + 2) % 5 === E) return { score: 40, text: '그 기운에 눌리는 쪽이에요' };
    return { score: 20, text: '그 기운을 누르는 쪽이에요' };
  }
  function wishElement(ch, M, w) {
    var dEl = M.stemEl(ch.pillars.day.s), g = w.grp;
    if (g === 'love') g = ch.gender === 'F' ? 3 : 2;   // 전통 해석: 여성은 관성(남편성), 남성은 재성(아내성)
    if (g === 'yong') return ch.unified && ch.unified.yong != null ? { el: ch.unified.yong, label: '용신' } : { el: ch.yongAll.eokbu.yong, label: '억부 용신' };   // 2026-12-13 통합 용신
    if (g === 'general') return null;
    return { el: (dEl + g) % 5, label: GN[g] };
  }
  var roleOf = function (ch, sch, e) { var t = ch.yongAll[sch]; if (!t || t.applicable === false || !t.roles) return null; return t.roles[e] || null; };
  var distScore = function (km) { return km <= 30 ? 100 : km >= 300 ? 20 : Math.round(100 - (km - 30) * 80 / 270); };
  // 장소 태그는 관리자가 등록한 분야(wealth·career·love·study·create·health·general)만 있다. 새 소원은 가까운 분야 태그로 본다.
  var TAG_ALIAS = { business: ['wealth', 'career'], job: ['career', 'study'], family: ['love'] };
  var tagScore = function (tags, wishId) { var al = TAG_ALIAS[wishId]; if (al) return al.some(function (t) { return tags.indexOf(t) >= 0; }) ? 100 : tags.indexOf('general') >= 0 ? 65 : 25; return wishId === 'general' ? 70 : tags.indexOf(wishId) >= 0 ? 100 : tags.indexOf('general') >= 0 ? 65 : 25; };

  // 장소별 방문 시기: 개인 시기(MantraWishTiming.plan 의 좋은 날) 가운데, 찾아가는 쪽 방위에 그해·그달 오황이 든 날은 빼고 이흑은 낮춰 고른다.
  function visitWindows(base, sp, plan, n) {
    var PF = G.MantraPlaceFengshui, F = G.MantraFengshui; if (!PF || !F || !plan) return [];
    var cache = {}, toneOf = function (m) { var Y = F.lichunYear(+m.label.slice(0, 4), +m.label.split('.')[1], +m.label.split('.')[2]), k = Y + '-' + m.b; if (!(k in cache)) { var t = PF.timeAt(base, sp, Y, F.monthIndexFromBranch(m.b)); cache[k] = t; } return cache[k]; };
    var out = plan.days.filter(function (d) { return d.v >= 55 && d.taekGrade !== '피할 날'; }).map(function (d) {
      var t = Date.UTC(d.y, d.m - 1, d.d, 3) - 9 * 3600e3, mo = plan.months.filter(function (m) { return t >= m.startMs && t < m.endMs; })[0], tt = mo ? toneOf(mo) : null, ms = tt && tt.monthStar, ys = tt && tt.yearStar;
      var pen = (ys === 2 ? -5 : 0) + (ms === 2 ? -8 : (ms === 8 || ms === 9 || ms === 1) ? 4 : 0);
      var tag = ys === 2 ? '그해 이 방위 이흑' : ms === 2 ? '그달 이 방위 이흑' : (ms === 8 || ms === 9 || ms === 1) ? '그달 이 방위 길한 별' : '';
      return { d: d, v: d.v + pen, ms: ms, five: ys === 5 || ms === 5, label: d.label + (tag ? ' (' + tag + ')' : '') };
    }).filter(function (x) { return x.v >= 55 && !x.five; }).sort(function (a, b) { return b.v - a.v || a.d.jdn - b.d.jdn; }).slice(0, n || 3).sort(function (a, b) { return a.d.jdn - b.d.jdn; });
    return out.map(function (x) { return { label: x.label, v: x.v, why: x.d.why }; });
  }
  function rank(M, ch, spots, base, wishId, opts) {
    opts = opts || {}; var RR = G.MantraRegionReading, RG = G.MantraRegion, w = wishOf(wishId) || wishOf('general');
    if (!RR || !RG || !RG.directionFrom) throw new Error('region-reading.js 와 region-data.js 가 필요합니다');
    var wEl = wishElement(ch, M, w), items = [], WSJ = G.MantraWishSaju, PF = G.MantraPlaceFengshui, an = null, evalY = opts.evalYear || new Date().getFullYear();
    try { an = WSJ ? WSJ.analyze(M, ch, w.id) : null; } catch (e) { an = null; }
    var fitTxt = function (e, s) { s = s || '이 소원'; if (!an) return ''; var n = an.needs.filter(function (x) { return x.el === e; })[0], av = an.avoid.filter(function (x) { return x.el === e; })[0]; return n ? s + '에 힘을 보태 줘요(' + n.kinds.join('·') + ')' : av ? s + '에는 더하지 않는 게 나아요(' + av.role + ')' : s + '과는 크게 상관없어요'; };
    (spots || []).forEach(function (sp) {
      if (sp.on === false) return;
      var dr = RG.directionFrom(base, sp), E = EL.indexOf(dr.element), a = RR.analyze(M, ch, E, opts.mode);
      var dir = Math.round(clamp(50 + a.net * 22, 0, 100)), wish, wishText, roleTxt = '';
      var pe0 = placeEl(sp);
      if (an) {
        var fD = WSJ.fitOfEls(an, [E]), fP = pe0 ? WSJ.fitOfEls(an, [pe0.el]) : null, f = fP == null ? fD : fD * 0.6 + fP * 0.4;
        wish = Math.round(clamp(50 + 50 * f, 0, 100));
        wishText = '이 방향의 ' + dr.element + ' 기운은 ' + fitTxt(E, '‘' + w.name + '’ 소원') + '.' + (pe0 ? ' 장소 자체의 ' + EL[pe0.el] + ' 기운은 ' + fitTxt(pe0.el) + '.' : '');
      } else if (wEl) {
        var rel = relationOf(E, wEl.el), ur = ch.unified && ch.unified.roles ? uRole(ch, wEl.el) : null, re = ur ? null : roleOf(ch, 'eokbu', wEl.el), rj = ur ? null : roleOf(ch, 'johu', wEl.el), vals = ur ? [ROLE_V[ur] || 0] : [re ? ROLE_V[re] : 0]; if (rj) vals.push(ROLE_V[rj]);
        var avg = vals.reduce(function (x, y) { return x + y; }, 0) / vals.length, factor = clamp(0.7 + 0.15 * avg, 0.4, 1);
        wish = Math.round(rel.score * factor);
        wishText = '‘' + w.name + '’ 소원은 ' + wEl.label + '(' + EL[wEl.el] + ') 기운과 이어지는데, 이 방향의 ' + dr.element + ' 기운은 ' + rel.text + '.';
        roleTxt = ' 이 사주에서 ' + EL[wEl.el] + ' 기운은 ' + (ur ? ur : '억부 ' + (re || '해당 없음') + (rj ? '·조후 ' + rj : '')) + '이에요.';
      } else { wish = dir; wishText = '종합 소원은 한 분야를 따로 두지 않아서, 방향이 얼마나 맞는지를 그대로 따라요.'; }
      var tg = tagScore(sp.tags || [], w.id), ds = distScore(dr.distKm);
      // 장소 기운(장소 자체의 오행 × 통합 용신 역할, 소원 오행과의 관계) · 형세
      var pe = placeEl(sp), place = null, placeTxt = '장소 기운: 산 모양이나 물 같은 장소 정보가 없어서 점수에서 뺐어요.';
      if (pe) {
        var rl = uRole(ch, pe.el), rs = ROLE_S[rl] != null ? ROLE_S[rl] : 60;
        place = an ? Math.round(rs * 0.5 + clamp(50 + 50 * WSJ.fitOfEls(an, [pe.el]), 0, 100) * 0.5) : wEl ? Math.round(rs * 0.6 + relationOf(pe.el, wEl.el).score * 0.4) : rs;
        placeTxt = '장소 기운: ' + pe.why + ' → ' + EL[pe.el] + ' 기운이에요. 이 사주에서는 ' + (rl || '중립') + '이고' + (an ? ', ' + fitTxt(pe.el) : wEl ? ', 소원 기운(' + EL[wEl.el] + ')과 견주면 ' + relationOf(pe.el, wEl.el).text : ', 특정 소원과는 견주지 않았어요') + '.';
      }
      var fm = formScore(sp), form = fm ? fm.score : null;
      var formTxt = (fm ? '형세: ' + (fm.good.length ? '좋은 점 ' + fm.good.join('·') : '좋은 조건 없음') + (fm.bad.length ? ' / 아쉬운 점 ' + fm.bad.join('·') : '') + '.' : '형세: 지형 정보가 없어서 점수에서 뺐어요.') + (sp.hyeongguk ? ' 전해지는 형국: ' + sp.hyeongguk + '.' : '') + (sp.lore ? ' 전해지는 이야기: ' + sp.lore + (/[.다요]$/.test(sp.lore) ? '' : '.') : '');
      // 장소 풍수(사주와 무관)·현공 시간 요소
      var pf = PF ? PF.analyze(sp, { evalYear: evalY }) : null, ta = PF ? PF.timeAt(base, sp, evalY, null) : null, era = null, eraTxt = '';
      if (pf) {
        era = 50 + (pf.xk && pf.xk.ok ? pf.xk.good * 15 : 0) + (ta ? clamp(ta.tone, -2, 1) * 12 : 0) + (pf.era && pe && pe.el === pf.era.el ? 6 : 0);
        era = Math.round(clamp(era, 0, 100));
        eraTxt = '현공(시간): ' + (pf.xk && pf.xk.ok ? '지금 운 기준 ' + pf.xk.patternNow + '. ' : '') + (ta ? '찾아가는 쪽 방위 별 — ' + ta.text + '. ' : '') + (pf.era && pe && pe.el === pf.era.el ? '장소 기운(' + EL[pe.el] + ')이 지금 ' + pf.era.period + '운의 때를 얻은 기운과 같아요.' : '');
      }
      var comp = [[W.dir, dir], [W.wish, wish], [W.place, place], [W.form, form], [W.tag, tg], [W.era, era], [W.dist, ds]].filter(function (x) { return x[1] != null; });
      var wsum = comp.reduce(function (s, x) { return s + x[0]; }, 0), total = Math.round(comp.reduce(function (s, x) { return s + x[0] * x[1]; }, 0) / wsum);
      var tr = { direction: dr.direction, element: dr.element, deg: dr.deg, near: dr.near, refPoint: dr.refPoint }, rd = RR.read(M, ch, tr, { region: sp.name, mode: opts.mode });
      items.push({ id: sp.id, name: sp.name, type: sp.type, typeName: TYPES[sp.type] || '', tags: sp.tags || [], lat: sp.lat, lon: sp.lon, note: sp.note || '', source: sp.source || null,
        score: total, parts: { dir: dir, wish: wish, place: place, form: form, tag: tg, era: era, dist: ds }, fengshui: pf, timeStar: ta, placeEl: pe ? EL[pe.el] : null, shape: sp.shape || '', form: sp.form || [], direction: dr.direction, deg: dr.deg, element: dr.element, near: dr.near, distKm: dr.distKm, tone: a.tone, toneLabel: rd.toneLabel,
        reasons: ['방위: ' + dr.refPoint + '에서 ' + dr.direction + (dr.center ? '' : '쪽 ' + dr.deg + '°') + ' · ' + dr.element + ' 기운 · ' + rd.toneLabel + (rd.headline ? ' — ' + rd.headline.text : ''), wishText + roleTxt, placeTxt, formTxt,
          '소원 분야 태그: ' + ((sp.tags || []).map(function (t) { return (wishOf(t) || {}).name; }).filter(Boolean).join('·') || '없음') + (tg === 100 ? ' (선택한 분야와 일치)' : tg === 65 ? ' (종합 태그)' : tg === 70 ? '' : ' (선택한 분야 태그 없음)'), eraTxt || '현공(시간): 계산 자료 없음', '거리 ' + dr.distKm + 'km'],
        reading: { headline: rd.headline && rd.headline.text, pros: rd.pros.slice(0, 2).map(function (x) { return x.text; }), cons: rd.cons.slice(0, 2).map(function (x) { return x.text; }) } });
    });
    items.sort(function (x, y) { return y.score - x.score || x.distKm - y.distKm || (x.name < y.name ? -1 : 1); });
    items.forEach(function (it, i) { it.rank = i + 1; });
    return { version: VERSION, saju: an, wish: { id: w.id, name: w.name, element: wEl ? EL[wEl.el] : null, label: wEl ? wEl.label : null }, base: { name: base.name || '기준 위치', lat: base.lat, lon: base.lon }, weights: W, items: items,
      note: '점수는 이 앱의 해석 모델에서 장소끼리 비교하기 위한 상대값(0~100)이며 확률이나 효과를 뜻하지 않습니다. 방위오행은 전통적인 상징 해석입니다.' };
  }
  // 거주지 후보 순위: 이미 고른 후보(시·군·구)를 방위 적합도 60 + 땅 기운 25 + 근접성 15로 점수화한다. 후보를 새로 만들지 않는다.
  // 땅 기운(2026-12-13): region-terrain-data.js 의 지형(바다·큰 강=수, 깊은 산=목, 넓은 들=토, 분지=화) × 이 사주의 통합 용신 역할. 표에 없는 곳(뚜렷한 지형 없음)은 보통(60)으로 둔다 — 빼고 나누면 지형 있는 곳만 불리해지기 때문.
  // 2026-12-13: 거주지 후보 = 방위 45 + 땅 기운 15 + 고을 형세 15 + 기후(조후) 15 + 가까움 10. 자료가 없는 항목(기후 무관·관측소 없음, 전국 기준 거리)은 빼고 가중 평균.
  var RW = { dir: 45, land: 15, form: 15, climate: 15, dist: 10 };
  var kmOf = function (a, b) { var R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); };
  // 고을 형세: 큰 산줄기(대간·정맥)·큰 물이 만남(합수)·옛 기록의 살기 좋은 땅(택리지·십승지) 각 +12, 근처 이름난 명당·기도처(게시된 소원성취 명당, 고을 중심 15km 안) 1곳당 +8(최대 3곳). 기본 50.
  //   진산(옛 고을을 지키던 산)은 점수 없이 설명 줄로만 쓴다. 근거는 docs/region-feature-evidence-*.json.
  var SPOT_KM = 15;
  function formOfRegion(id, spots) {
    var T = G.MantraRegionTerrain, f = T && T.feat ? T.feat(id) : null, RG = G.MantraRegion, at = RG && RG.get ? RG.get(id) : null;
    var plus = [], s = 50, near = [];
    if (f && f.maek) { s += 12; plus.push('큰 산줄기(' + f.maek + ')가 지나감'); }
    if (f && f.hapsu) { s += 12; plus.push('큰 물이 만남(' + f.hapsu + ')'); }
    if (f && f.recorded) { s += 12; plus.push('옛 기록에 살기 좋은 땅(' + f.recorded + ')'); }
    if (at && at.lat != null && spots && spots.length) {
      spots.forEach(function (p) { if (p && p.lat != null && p.lon != null) { var d = kmOf(at, p); if (d <= SPOT_KM) near.push({ name: p.name, km: Math.round(d) }); } });
      near.sort(function (a, b) { return a.km - b.km; });
      if (near.length) { s += 8 * Math.min(3, near.length); plus.push('가까이 이름난 명당·기도처(' + near.slice(0, 3).map(function (x) { return x.name; }).join('·') + (near.length > 3 ? ' 외 ' + (near.length - 3) + '곳' : '') + ')'); }
    }
    s = clamp(s, 0, 100);
    var lore = f && f.lore ? f.lore : '';
    return { score: s, plus: plus, near: near, lore: lore, jinsan: f && f.jinsan || '', text: '고을 형세: ' + (plus.length ? plus.join('·') + '.' : '큰 산줄기·합수·옛 기록·근처 명당 같은 근거가 없어 보통으로 봅니다.') + (lore ? ' ' + lore + '.' : '') };
  }
  // 기후(조후): 이 사주가 춥거나 덥고, 마르거나 습한 쪽으로 치우쳐 있으면, 그 반대 기후(기상청 평년값)의 지역을 높게 본다. 치우침이 없거나 가까운 관측소가 없으면 빼고 계산.
  function climateOf(ch, id) {
    var C = G.MantraRegionClimate, RG = G.MantraRegion, at = RG && RG.get ? RG.get(id) : null; if (!C || !at || !ch || !ch.climate) return null;
    var st = C.near(at.lat, at.lon); if (!st) return null;
    var T = ch.climate.temp || 0, H = ch.climate.hum || 0, dT = st.temp - C.MEAN.temp, dH = st.hum != null && C.MEAN.hum != null ? st.hum - C.MEAN.hum : null;
    var wantT = Math.abs(T) >= 0.3 ? -Math.sign(T) * Math.min(1, Math.abs(T) / 1.5) : 0, wantH = Math.abs(H) >= 0.4 && dH != null ? -Math.sign(H) * Math.min(1, Math.abs(H) / 1.5) : 0;
    var feelT = dT >= 0.8 ? '따뜻한' : dT <= -0.8 ? '서늘한' : '평균적인', feelH = dH == null ? '' : dH >= 3 ? '습한' : dH <= -3 ? '건조한' : '';
    var obs = '연평균 ' + st.temp.toFixed(1) + '℃' + (st.hum != null ? '·습도 ' + Math.round(st.hum) + '%' : '') + '(' + st.name + ' 관측소 평년값)';
    if (!wantT && !wantH) return { score: null, station: st.name, text: '기후: ' + obs + '. 이 사주는 차고 더움·마르고 습함이 크게 치우치지 않아 기후는 점수에 넣지 않았습니다.' };
    var g = wantT * clamp(dT / 2.5, -1, 1) + wantH * (dH == null ? 0 : clamp(dH / 8, -1, 1)), n = (wantT ? Math.abs(wantT) : 0) + (wantH ? Math.abs(wantH) : 0);
    var sc = Math.round(clamp(50 + 50 * g / Math.max(n, 0.5), 0, 100));
    var need = [wantT > 0 ? '따뜻함' : wantT < 0 ? '서늘함' : '', wantH > 0 ? '습기' : wantH < 0 ? '건조함' : ''].filter(Boolean).join('·');
    return { score: sc, station: st.name, need: need, feelT: feelT, feelH: feelH, feel: [feelT, feelH].filter(Boolean).join('·'), text: '기후: ' + obs + ' — 전국 평균보다 ' + [feelT, feelH].filter(Boolean).join('·') + ' 편입니다. 이 사주는 ' + need + '이 필요한 쪽이라 ' + (sc >= 60 ? '도움이 되는 기후로 봅니다.' : sc <= 40 ? '맞지 않는 기후로 봅니다.' : '크게 상관없는 기후로 봅니다.') };
  }
  function landOf(ch, id) {
    var T = G.MantraRegionTerrain; if (!T) return null; var t = T.of(id); if (!t) return { score: 60, labels: [], els: [], none: true, text: '땅 기운: 바다·큰 강·깊은 산·넓은 들·분지 같은 뚜렷한 지형이 없어 보통으로 봅니다.' };
    var sw = 0, sv = 0, seen = {}, bits = [];
    t.parts.forEach(function (p) { var r = uRole(ch, p.el), v = ROLE_S[r] != null ? ROLE_S[r] : 60; sw += p.w; sv += p.w * v; if (!seen[p.el]) { seen[p.el] = 1; bits.push(EL[p.el] + '=' + (r || '중립')); } });
    return { score: Math.round(sv / sw), labels: t.parts.map(function (p) { return p.label; }), els: Object.keys(seen).map(function (e) { return EL[e]; }), text: '땅 기운: ' + t.parts.map(function (p) { return p.label + '(' + EL[p.el] + ')'; }).join('·') + ' → 이 사주에서 ' + bits.join(', ') + '입니다.' };
  }
  // opts.noDist: 기준점이 특정 지역이 아닐 때(전국) 거리 점수를 빼고 방위·땅 기운만 본다.
  function rankCandidates(M, ch, cands, opts) {
    opts = opts || {}; var RR = G.MantraRegionReading; if (!RR) throw new Error('region-reading.js 가 필요합니다');
    var seen = {}, items = [], WSJ = G.MantraWishSaju, an = null;
    // 목적(소원)별 거주지: opts.wish 가 있으면 그 소원에 채울 기운(MantraWishSaju)으로 방위·땅 기운을 절반씩 다시 본다.
    if (opts.wish && opts.wish !== 'general' && WSJ) { try { an = WSJ.analyze(M, ch, opts.wish); } catch (e) { an = null; } }
    (cands || []).forEach(function (c) {
      if (seen[c.id]) return; seen[c.id] = 1;
      var E = EL.indexOf(c.element), a = RR.analyze(M, ch, E, opts.mode), dir = Math.round(clamp(50 + a.net * 22, 0, 100)), wfit = an ? WSJ.fitOfEls(an, [E]) : null;
      if (an) dir = Math.round(dir * 0.5 + clamp(50 + 50 * wfit, 0, 100) * 0.5);
      var ds = opts.noDist ? null : distScore(c.distKm), ld = landOf(ch, c.id), fm = formOfRegion(c.id, opts.spots), cl = climateOf(ch, c.id);
      if (an && ld && !ld.none && ld.els.length) { var lf = WSJ.fitOfEls(an, ld.els.map(function (e) { return EL.indexOf(e); })); ld = Object.assign({}, ld, { score: Math.round(ld.score * 0.5 + clamp(50 + 50 * lf, 0, 100) * 0.5) }); }
      var comp = [[RW.dir, dir], [RW.land, ld ? ld.score : null], [RW.form, fm.score], [RW.climate, cl ? cl.score : null], [RW.dist, ds]].filter(function (x) { return x[1] != null; }), wsum = comp.reduce(function (s, x) { return s + x[0]; }, 0);
      items.push({ id: c.id, name: c.name, direction: c.direction, element: c.element, near: c.near || null, distKm: c.distKm, sameProv: !!c.sameProv, role: c.role || null, tone: a.tone, parts: { dir: dir, land: ld ? ld.score : null, form: fm.score, climate: cl ? cl.score : null, dist: ds }, land: ld, form: fm, climate: cl, wishFit: an ? { name: an.wish.name, dir: Math.round(wfit * 100) / 100 } : null, score: Math.round(comp.reduce(function (s, x) { return s + x[0] * x[1]; }, 0) / wsum) });
    });
    items.sort(function (x, y) { return y.score - x.score || x.distKm - y.distKm || (x.name < y.name ? -1 : 1); });
    items.forEach(function (it, i) { it.rank = i + 1; });
    return { weights: RW, saju: an, items: items, note: '점수는 이 앱의 해석 모델에서 후보끼리 비교하기 위한 상대값(0~100)입니다. 땅 기운은 바다·큰 강·깊은 산·넓은 들·분지 같은 큰 지형을 오행으로 본 것이며, 뚜렷한 지형이 없는 곳은 보통으로 봅니다. 고을 형세는 큰 산줄기·큰 물의 만남·옛 기록·근처 명당 같은 출처 있는 근거만, 기후는 기상청 평년값만 씁니다. 모두 전통적 상징 해석과 참고용 비교입니다.' };
  }
  G.MantraWishSpots = { VERSION: VERSION, SHAPE: SHAPE, FORM: FORM, rank: rank, rankCandidates: rankCandidates, visitWindows: visitWindows, RESIDENCE_WEIGHTS: RW, formOfRegion: formOfRegion, climateOf: climateOf, landOf: landOf, validateSpot: validateSpot, WISH: WISH, TYPES: TYPES, WEIGHTS: W, ID_RE: ID_RE };
})(typeof window !== 'undefined' ? window : globalThis);
