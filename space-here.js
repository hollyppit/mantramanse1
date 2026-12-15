/* 내 위치 풍수 (2026-12-16) — 좌표 하나로 '지금 계산할 수 있는' 풍수 관점을 모은다.
   · 좌표는 이 함수 안에서만 쓰고 어디로도 보내지 않는다(서버 호출 없음). 저장 여부는 화면 쪽에서 사용자가 고른다.
   · 외부 지도·지형 API를 쓰지 않는다. 이미 있는 자료만 읽는다:
       시·군·구/읍·면·동 중심 좌표(region-gu/dong-data) → 가까운 행정구역(경계가 아니라 중심점 기준이라 '추정')
       땅 기운(region-terrain-data: 바다·큰 강·깊은 산·들·분지), 고을 형세(대간·정맥·합수·옛 기록·진산), 기후 평년값(region-climate-data)
       등록 명당(출처 있는 장소만), 지금 사는 곳·출생지에서 본 방위와 방위오행(region-data, region-reading)
   · 자동으로 알 수 없는 것(집이 바라보는 방향·뒤/앞/좌우·물길·도로·주변 시설)은 choices 로 받아 기존 공간 엔진(fengshui-engine)으로 판정한다.
   · 없는 자료는 지어내지 않고 null(화면에서는 '자료 없음' 또는 '골라 주세요')로 둔다. 점수를 합치지 않는다. */
(function (G) {
  'use strict';
  var EL = ['목', '화', '토', '금', '수'];
  var IN_KOREA_KM = 35;   // 가장 가까운 시·군·구 중심이 이보다 멀면 국내 자료 밖으로 본다(바다·해외)
  var SPOT_KM = 40;       // 근처 명당 반경
  function km(a, b) { var R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  // 점수(0~100, 앱 안 비교용) → 말 등급. 숫자는 화면에 내지 않는다.
  function grade(v) { return v == null ? null : v >= 65 ? { k: 'good', t: '좋음' } : v <= 40 ? { k: 'bad', t: '아쉬움' } : { k: 'mid', t: '보통' }; }
  var TONE_GRADE = { good: 'good', mildgood: 'good', neutral: 'mid', mixed: 'mid', mildcaution: 'bad', caution: 'bad' };
  function validCoord(lat, lon) { return typeof lat === 'number' && typeof lon === 'number' && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180; }

  // 좌표 → 가까운 시·군·구(+읍·면·동). 읍·면·동 자료가 있으면 전국 읍·면·동 중심 중 가장 가까운 곳으로 시·군·구를 정한다
  // (시·군·구 중심만 쓰면 큰 구의 경계 근처에서 옆 구로 나오기 쉬움). 경계선 자료가 아니라 중심점 기준이라 화면에는 '추정'으로 알린다.
  function locate(lat, lon, guOverride) {
    var RG = G.MantraRegion, GD = G.MantraRegionGu, DD = G.MantraRegionDong; if (!RG || !GD) return null;
    var p = { lat: lat, lon: lon }, best = null, bd = 1e9, dd = null, dk = 1e9;
    GD.GU.forEach(function (g) { var d = km(p, { lat: g[2], lon: g[3] }); if (d < bd) { bd = d; best = g; } });
    if (!best) return null;
    if (DD) DD.DONG.forEach(function (x) { if (guOverride && 'gu:' + x[0].slice(0, 5) !== guOverride) return; var d = km(p, { lat: x[2], lon: x[3] }); if (d < dk) { dk = d; dd = x; } });
    var autoGu = dd && dk <= 8 && RG.get('gu:' + dd[0].slice(0, 5)) ? 'gu:' + dd[0].slice(0, 5) : 'gu:' + best[0];
    var guId = guOverride && RG.get(guOverride) ? guOverride : autoGu, gu = RG.get(guId), auto = guId === autoGu;
    var out = { guId: guId, gu: gu, name: gu ? gu.name : '', auto: auto, centroidKm: Math.round(km(p, gu || p)), inKorea: Math.min(bd, dk) <= IN_KOREA_KM, dong: null };
    if (dd && dk <= 6 && dd[0].slice(0, 5) === guId.slice(3)) out.dong = { id: 'dong:' + dd[0], name: dd[1], km: Math.round(dk * 10) / 10 };
    return out;
  }
  // 주소·동네 이름 검색(이 기기 안에서만): 시·도/시·군·구/읍·면·동 이름과 맞춰 본다. 도로명·번지는 좌표로 바꿀 자료가 없어서
  // 맞지 않는 낱말(dropped)로 돌려주고, 동네(또는 구) 중심으로 본다.
  var stem = function (s) { return String(s || '').replace(/(특별자치시|특별자치도|특별시|광역시)$/, '').replace(/(시|군|구|읍|면|동|가|도)$/, ''); };
  // 0 = 안 맞음, 1 = 일부 글자 맞음, 2 = 끝 글자(시·군·구·동 등)를 빼면 같음, 3 = 이름이 같음('우1동'의 숫자는 빼고 비교)
  var hit = function (tok, name) {
    if (!name) return 0; var t = tok.replace(/\s/g, ''); if (t.length < 2) return 0;
    var n2 = name.replace(/\d+(?=[동가])/, '').replace(/제(?=\d)/, '');
    if (name === t || n2 === t) return 3;
    if ((stem(t).length >= 1 && (stem(t) === stem(name) || stem(t) === stem(n2)) && stem(t).length + 1 >= Math.min(t.length, 2))) return 2;
    return name.indexOf(t) >= 0 ? 1 : 0;
  };
  function search(q, max) {
    var RG = G.MantraRegion, GD = G.MantraRegionGu, DD = G.MantraRegionDong; if (!RG || !GD) return [];
    var toks = String(q || '').replace(/[(),·]/g, ' ').split(/\s+/).filter(function (t) { return t.length >= 1; }).slice(0, 8); if (!toks.length) return [];
    var PV = {}; GD.PROVINCES.forEach(function (p) { PV[p[0]] = p[1]; });
    var pvShort = {}; RG.provinces().forEach(function (p) { pvShort[p.code] = p.short; });
    var cands = [];
    var score = function (fields) { var used = [], lv = 0, ex = 0; toks.forEach(function (t) { for (var i = 0; i < fields.length; i++) { var f = fields[i], hs = f.names.map(function (n) { return hit(t, n); }), h = Math.max.apply(null, hs.concat(0)); if (h) { used.push(t); lv = Math.max(lv, f.lv); ex += h; return; } } }); return { used: used, lv: lv, ex: ex }; };
    GD.PROVINCES.forEach(function (p) { var s = score([{ lv: 1, names: [p[1], pvShort[p[0]]] }]); if (s.lv) cands.push({ id: 'prov:' + p[0], level: 'prov', name: pvShort[p[0]] + ' (' + p[1] + ')', lat: p[2], lon: p[3], n: s.used.length, ex: s.ex, lv: 1, used: s.used }); });
    GD.GU.forEach(function (g) { var pc = g[0].slice(0, 2), s = score([{ lv: 1, names: [PV[pc], pvShort[pc]] }, { lv: 2, names: g[1].split(' ') }]); if (s.lv >= 2) cands.push({ id: 'gu:' + g[0], level: 'gu', name: (pvShort[pc] || '') + ' ' + g[1], lat: g[2], lon: g[3], n: s.used.length, ex: s.ex, lv: s.lv, used: s.used }); });
    if (DD) DD.DONG.forEach(function (x) { var pc = x[0].slice(0, 2), gu = null; for (var i = 0; i < GD.GU.length; i++) if (GD.GU[i][0] === x[0].slice(0, 5)) { gu = GD.GU[i]; break; } var s = score([{ lv: 1, names: [PV[pc], pvShort[pc]] }, { lv: 2, names: gu ? gu[1].split(' ') : [] }, { lv: 3, names: [x[1]] }]); if (s.lv >= 3) cands.push({ id: 'dong:' + x[0], guId: 'gu:' + x[0].slice(0, 5), level: 'dong', name: (pvShort[pc] || '') + ' ' + (gu ? gu[1] + ' ' : '') + x[1], lat: x[2], lon: x[3], n: s.used.length, ex: s.ex, lv: s.lv, used: s.used }); });
    if (!cands.length) return [];
    var key = function (c) { return c.n * 10 + c.ex; }, top = Math.max.apply(null, cands.map(key));
    var out = cands.filter(function (c) { return key(c) === top; }).sort(function (a, b) { return b.lv - a.lv || (a.name < b.name ? -1 : 1); });
    // 더 작은 단위(동 > 구 > 시·도)가 맞았으면 같은 점수의 큰 단위는 뺀다
    var lvMax = Math.max.apply(null, out.map(function (c) { return c.lv; })); out = out.filter(function (c) { return c.lv === lvMax; });
    return out.slice(0, max || 8).map(function (c) { var gid = c.guId || (c.level === 'gu' ? c.id : ''); if (!gid) { var l = locate(c.lat, c.lon); gid = l ? l.guId : ''; } return { id: c.id, guId: gid, level: c.level, name: c.name, lat: c.lat, lon: c.lon, dropped: toks.filter(function (t) { return c.used.indexOf(t) < 0; }) }; });
  }
  function modeOf(M, ch) { try { var a = M.methodAdvice(ch); return a.verdict === '병행' ? 'both' : a.verdict === '조후' ? 'johu' : 'eokbu'; } catch (e) { return 'eokbu'; } }
  // 기준점(지금 사는 곳·출생지)에서 본 이곳의 방위와, 그 방위오행이 이 사주에서 어떤 역할인지
  function dirFrom(M, ch, base, here, label, mode) {
    var RG = G.MantraRegion, RR = G.MantraRegionReading, RD = G.MantraRegionReadingData; if (!RG || !base) return null;
    var d = RG.directionFrom({ lat: base.lat, lon: base.lon, name: base.name }, here);
    var t = null; if (RR && ch) { try { t = RR.toneOfElement(M, ch, d.element, mode); } catch (e) { t = null; } }
    return { key: label.key, label: label.text, from: base.name, direction: d.direction, deg: d.deg, element: d.element, center: d.center, near: d.near, distKm: d.distKm,
      tone: t ? t.tone : null, toneLabel: t && RD && RD.TONE_LABEL ? RD.TONE_LABEL[t.tone] : null, grade: t ? TONE_GRADE[t.tone] || 'mid' : null, conflict: !!(t && t.conflict) };
  }
  function analyze(o) {
    o = o || {}; var WS = G.MantraWishSpots, M = o.M, ch = o.ch;
    if (!validCoord(o.lat, o.lon)) return { error: '좌표가 올바르지 않습니다.' };
    var here = { lat: o.lat, lon: o.lon, name: '이곳' }, loc = locate(o.lat, o.lon, o.guId), mode = o.mode || (M && ch ? modeOf(M, ch) : 'eokbu');
    var out = { lat: o.lat, lon: o.lon, acc: o.acc == null ? null : Math.round(o.acc), place: loc, mode: mode, dirs: [], land: null, form: null, climate: null, spots: [], notes: [] };
    if (!loc) { out.notes.push('행정구역 좌표 자료가 없어 동네를 찾지 못했습니다.'); return out; }
    if (!loc.inKorea && !o.guId) { out.notes.push('국내 시·군·구 자료 범위 밖(바다·해외)이라 땅 기운·고을 형세·기후는 볼 수 없습니다.'); }
    else {
      var id = loc.guId;
      if (WS && WS.landOf && ch) { var ld = WS.landOf(ch, id); if (ld) out.land = { none: !!ld.none, labels: ld.labels, els: ld.els, text: ld.text.replace(/^땅 기운:\s*/, ''), grade: ld.none ? { k: 'mid', t: '보통' } : grade(ld.score) }; }
      if (WS && WS.formOfRegion) { var fm = WS.formOfRegion(id, o.spots || []); out.form = { plus: fm.plus, near: fm.near, lore: fm.lore, jinsan: fm.jinsan, text: fm.text.replace(/^고을 형세:\s*/, ''), grade: grade(fm.score), none: !fm.plus.length }; }
      if (WS && WS.climateOf && ch) { var cl = WS.climateOf(ch, id); if (cl) out.climate = { station: cl.station, need: cl.need || '', feel: cl.feel || '', text: cl.text.replace(/^기후:\s*/, '').replace('기후는 점수에 넣지 않았습니다.', '기후는 크게 상관없어요.'), grade: cl.score == null ? null : grade(cl.score) }; }
    }
    // 방위: 지금 사는 곳 → 이곳, 출생지 → 이곳 (3km 안은 '같은 동네' 중앙)
    if (o.home) { var a = dirFrom(M, ch, o.home, here, { key: 'home', text: '지금 사는 곳에서' }, mode); if (a) out.dirs.push(a); }
    if (o.birth) { var b = dirFrom(M, ch, o.birth, here, { key: 'birth', text: '태어난 곳에서' }, mode); if (b) out.dirs.push(b); }
    // 근처 등록 명당(출처·좌표 확인된 것만)
    (o.spots || []).forEach(function (p) {
      if (!p || p.on === false || !isFinite(p.lat) || !isFinite(p.lon) || !p.source || !p.source.url) return;
      var d = km(here, p); if (d > SPOT_KM) return;
      var dr = G.MantraRegion ? G.MantraRegion.directionFrom(here, { lat: p.lat, lon: p.lon }) : null;
      out.spots.push({ id: p.id, name: p.name, type: p.type, distKm: Math.round(d * 10) / 10, direction: dr ? dr.direction : '', deg: dr ? dr.deg : null });
    });
    out.spots.sort(function (x, y) { return x.distKm - y.distKm; });
    return out;
  }
  // 사용자가 고른 것(집 방향·주변 모습) → 기존 공간 엔진 판정. facing 이 없으면 형세만.
  var FORM_KEYS = ['back', 'front', 'left', 'right', 'water', 'road'];
  function house(o) {
    o = o || {}; var F = G.MantraFengshui, c = o.choices || {}; if (!F) return null;
    var form = {}; FORM_KEYS.forEach(function (k) { if (c.form && c.form[k]) form[k] = c.form[k]; });
    form.hazards = (c.hazards || []).slice();
    var res = { form: F.form(form), an: null, given: Object.keys(form).length - 1 + (c.hazards && c.hazards.length ? 1 : 0) };
    if (c.facing !== '' && c.facing != null && isFinite(+c.facing)) {
      res.an = F.analyze({ ch: o.ch, facingDeg: +c.facing, builtYear: c.built || null, evalYear: o.evalYear || new Date().getFullYear(), form: form, openDir: c.openDir || null, highDir: c.highDir || null });
    }
    return res;
  }
  // 아직 고르지 않은 항목(화면에 '골라 주세요'로 보여 줄 것)
  function missing(c) {
    c = c || {}; var m = [];
    if (c.facing === '' || c.facing == null) m.push('facing');
    FORM_KEYS.forEach(function (k) { if (!c.form || !c.form[k]) m.push(k); });
    return m;
  }
  // 저장용: 좌표는 소수 셋째 자리(약 100m)까지만
  function roundCoord(v) { return Math.round(v * 1000) / 1000; }
  G.MantraSpaceHere = { VERSION: 'space-here-20261216', analyze: analyze, locate: locate, search: search, house: house, missing: missing, grade: grade, roundCoord: roundCoord, validCoord: validCoord, FORM_KEYS: FORM_KEYS, IN_KOREA_KM: IN_KOREA_KM, SPOT_KM: SPOT_KM };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.MantraSpaceHere;
})(typeof window !== 'undefined' ? window : globalThis);
