/* 사주의 집 — 움직임 없는 쉬운 그림(2026-12-10). 해석은 saju-house.js(십성 비율·세력·용신 역할·구조, ten-god-roles 판정)가 끝내고,
   여기서는 그 명세로 집 한 채를 평평한 도형으로만 그린다(애니메이션·장식 없음, AI 그림 없음).
   2026-12-10 사용자: "사주의 집은 코딩 애니메이션 말고 알기 쉬운 직관적인 그림으로, 상세풀이에서도 마찬가지" → 예전 수묵 한옥 애니메이션(2026-12-03)을 대신한다.
   · 지붕 = 인성(채워 주는 힘): 지붕 높이·넓이
   · 기둥 = 비겁(내 힘): 기둥 굵기
   · 창 = 식상(퍼내는 힘): 창 크기
   · 돈 단지 = 재성(모은 돈): 단지 크기·채운 높이
   · 담장 = 관성(지키는 틀): 담 높이
   · 크기는 비율에 따라 커지고, 거의 없으면 점선 빈 테두리. 이름표 = 쉬운 이름 + 많음·보통·적음·없음, 가장 큰 것 '넘침'(빨강)·필요한 것 '필요'(초록).
   · 만세력(상담자용)은 이름표에 십성·용신 이름을 작게 덧붙이고, 상세풀이(plain)는 쉬운 말만.
   · 사용: MantraSajuHouseScene.svg(spec, {uid, plain}) · .text(spec, {plain}) · .legend(spec) — spec = MantraSajuHouse.fromChart(M, ch) */
(function (G) {
  'use strict';
  var VERSION = 'saju-house-scene-20261210-flat';
  var HS = function () { return G.MantraSajuHouse || (typeof require === 'function' ? require('./saju-house.js') : null); };
  var W = 560, H = 340, GY = 268, HX = 280, EAVE = 146;   // 땅 높이 · 집 가운데 · 처마 선
  var INK = '#3A3229', PAPER = '#FBF7EE', RED = '#C0392B', GREEN = '#2E7D4F';
  var EL_COL = ['#7FA35A', '#D9694F', '#C9A265', '#9AA3AB', '#5B87AE'];   // 칠하는 색 = 그 십성의 오행
  var EL_LIGHT = ['#DCEBCB', '#F6D3C9', '#F1E2C6', '#E3E7EA', '#D3E3F0'];
  var EASY = ['내 힘', '퍼내는 힘', '모은 돈', '지키는 틀', '채워 주는 힘'];
  var PART_KO = ['기둥', '창', '돈 단지', '담장', '지붕'];
  var U = 'a';
  var f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // 양 낱말(본문에 % 숫자 대신): 다섯 칸 평균 20%
  var AMT = function (v) { return v < 0.5 ? '없음' : v < 10 ? '적음' : v < 30 ? '보통' : '많음'; };
  var kOf = function (p) { return Math.max(0.12, Math.min(1, p.p / 45)); };   // 그림 크기 0.12~1
  var CSS = '.hss{display:block;width:100%;height:auto;border-radius:14px;background:' + PAPER + ';border:1px solid #E4D9C3}.hss text{font-family:"Pretendard","Noto Sans KR",system-ui,sans-serif}';

  function shape(p, d) { return p.absent ? ' fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"' : ' fill="' + EL_LIGHT[p.el] + '" stroke="' + EL_COL[p.el] + '" stroke-width="' + (d || 2.4) + '"'; }
  function roof(p) {
    var k = kOf(p), RW = 220 + 60 * k, RH = 24 + 52 * k;
    return { at: [HX - RW / 4, EAVE - RH / 2], g: '<path d="M' + f1(HX - RW / 2) + ' ' + EAVE + ' L' + HX + ' ' + f1(EAVE - RH) + ' L' + f1(HX + RW / 2) + ' ' + EAVE + ' Z"' + shape(p, 3) + ' stroke-linejoin="round"/>' };
  }
  function pillars(p) {
    var w = p.absent ? 8 : 7 + 15 * kOf(p), out = '';
    [HX - 80, HX + 80].forEach(function (x) { out += '<rect x="' + f1(x - w / 2) + '" y="' + EAVE + '" width="' + f1(w) + '" height="' + (GY - EAVE) + '" rx="2"' + shape(p) + '/>'; });
    return { at: [HX + 80, GY - 24], g: out };
  }
  function win(p) {
    var s = 20 + 32 * kOf(p), x = HX - s / 2, cy = 190, y = cy - s / 2;
    return { at: [x + s, cy - s / 4], g: '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(s) + '" height="' + f1(s) + '" rx="3"' + shape(p) + '/>' + (p.absent ? '' : '<path d="M' + HX + ' ' + f1(y) + ' V' + f1(y + s) + ' M' + f1(x) + ' ' + cy + ' H' + f1(x + s) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.6"/>') };
  }
  function jar(p) {
    var k = kOf(p), h = 30 + 54 * k, w = h * 0.86, cx = 86, top = GY - h, out = '';
    var d = 'M' + f1(cx - w * 0.28) + ' ' + f1(top) + ' Q' + f1(cx - w * 0.62) + ' ' + f1(top + h * 0.25) + ' ' + f1(cx - w / 2) + ' ' + f1(top + h * 0.6) + ' Q' + f1(cx - w * 0.45) + ' ' + GY + ' ' + cx + ' ' + GY + ' Q' + f1(cx + w * 0.45) + ' ' + GY + ' ' + f1(cx + w / 2) + ' ' + f1(top + h * 0.6) + ' Q' + f1(cx + w * 0.62) + ' ' + f1(top + h * 0.25) + ' ' + f1(cx + w * 0.28) + ' ' + f1(top) + ' Z';
    var at = [cx - w * 0.3, GY - 8];
    if (p.absent) return { at: at, g: '<path d="' + d + '"' + shape(p) + '/>' };
    out += '<path d="' + d + '" fill="#FFFFFF" stroke="' + EL_COL[p.el] + '" stroke-width="2.4"/>';
    var lv = top + h * (1 - Math.min(0.92, 0.25 + 0.7 * k));   // 채운 높이 = 모은 돈
    out += '<clipPath id="hss-' + U + '-jar"><path d="' + d + '"/></clipPath><rect x="' + f1(cx - w) + '" y="' + f1(lv) + '" width="' + f1(w * 2) + '" height="' + f1(GY - lv) + '" fill="' + EL_LIGHT[p.el] + '" clip-path="url(#hss-' + U + '-jar)"/>';
    out += '<path d="' + d + '" fill="none" stroke="' + EL_COL[p.el] + '" stroke-width="2.4"/><text x="' + cx + '" y="' + f1(GY - Math.min(h * 0.32, 22)) + '" text-anchor="middle" font-size="' + f1(12 + 8 * k) + '" font-weight="800" fill="' + EL_COL[p.el] + '">₩</text>';
    return { at: at, g: out };
  }
  function fence(p) {
    var k = kOf(p), h = p.absent ? 28 : 18 + 60 * k, x0 = 412, x1 = 548, out = '';
    out += '<rect x="' + x0 + '" y="' + f1(GY - h) + '" width="' + (x1 - x0) + '" height="' + f1(h) + '" rx="2"' + shape(p) + '/>';
    if (!p.absent) for (var x = x0 + 14; x < x1; x += 14) out += '<path d="M' + x + ' ' + f1(GY - h + 4) + ' V' + (GY - 2) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2" opacity=".6"/>';
    return { at: [(x0 + x1) / 2 + 20, GY - h / 2], g: out };
  }
  // 이름표 자리: 위 왼쪽 = 지붕, 위 오른쪽 = 창, 아래(땅) = 돈 단지·기둥·담장 — 점선으로 부분과 잇는다
  function lab(p, S, plain) {
    var mark = S.over === p.i ? '넘침' : S.need === p.i ? '필요' : '', rk = ({ Y: '용신', H: '희신', K: '기신', G: '구신' })[p.role] || '';
    var l1 = EASY[p.i] + ' ' + AMT(p.p), l2 = plain ? PART_KO[p.i] : PART_KO[p.i] + ' · ' + p.gn + (rk ? '·' + rk : '');
    return { mark: mark, l1: l1, l2: l2, w: Math.max(l1.length * 15.2, l2.length * 11.2) + 24 + (mark ? 40 : 0) };
  }
  function tag(p, S, pos, at, plain) {
    var L = lab(p, S, plain), mark = L.mark, l1 = L.l1, l2 = L.l2, tw = L.w, th = 40, col = mark === '넘침' ? RED : mark === '필요' ? GREEN : '#B8AA90';
    var x = pos[2] === 'l' ? pos[0] : pos[2] === 'r' ? pos[0] - tw : pos[0] - tw / 2, y = pos[1];
    x = Math.max(4, Math.min(W - tw - 4, x));
    var ex = Math.max(x + 10, Math.min(x + tw - 10, at[0])), ey = at[1] < y ? y : y + th;   // 이름표 가장자리에서 부분 쪽으로
    return '<path d="M' + f1(ex) + ' ' + f1(ey) + ' L' + f1(at[0]) + ' ' + f1(at[1]) + '" stroke="' + INK + '" stroke-width="1" stroke-dasharray="3 3" opacity=".5"/><circle cx="' + f1(at[0]) + '" cy="' + f1(at[1]) + '" r="3" fill="' + INK + '" opacity=".55"/>' +
      '<g class="hss-tag" data-part="' + p.i + '"><rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(tw) + '" height="' + th + '" rx="8" fill="#FFFFFF" stroke="' + col + '" stroke-width="' + (mark ? 2.2 : 1.2) + '"/>' +
      '<rect x="' + f1(x + 8) + '" y="' + f1(y + 9) + '" width="7" height="22" rx="2" fill="' + EL_COL[p.el] + '"/>' +
      '<text x="' + f1(x + 21) + '" y="' + f1(y + 18) + '" font-size="15" font-weight="800" fill="' + INK + '">' + esc(l1) + '</text><text x="' + f1(x + 21) + '" y="' + f1(y + 33) + '" font-size="11.5" fill="#6A5F50">' + esc(l2) + '</text>' +
      (mark ? '<rect x="' + f1(x + tw - 42) + '" y="' + f1(y + 10) + '" width="34" height="20" rx="10" fill="' + col + '"/><text x="' + f1(x + tw - 25) + '" y="' + f1(y + 24) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">' + mark + '</text>' : '') + '</g>';
  }
  function svg(spec, opt) {
    opt = opt || {}; var H_ = HS(); if (!H_) return '';
    var sc = H_.scene(spec), S0 = H_.summary(spec); if (!sc || !S0) return '';
    U = String(opt.uid || 'a').replace(/[^a-z0-9]/gi, '') || 'a';
    var P = sc.parts, mk = function (m) { var b = S0.bars.filter(function (x) { return x.mark === m; })[0]; return b ? b.i : -1; }, S = { over: mk('over'), need: mk('need') };
    var title = esc('사주의 집 — ' + S0.headline), plain = !!opt.plain;
    var rf = roof(P[4]), pl = pillars(P[0]), wn = win(P[1]), jr = jar(P[2]), fc = fence(P[3]);
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="hss mss" role="img" aria-label="' + title + '" data-v="' + VERSION + '"><title>' + title + '</title><style>' + CSS + '</style>';
    out += '<rect x="0" y="' + GY + '" width="' + W + '" height="' + (H - GY) + '" fill="#F1E9D8"/><path d="M0 ' + GY + ' H' + W + '" stroke="#CDBE9F" stroke-width="2"/>';
    out += '<rect x="' + (HX - 80) + '" y="' + EAVE + '" width="160" height="' + (GY - EAVE) + '" fill="#FFFFFF" stroke="#D9CCB2" stroke-width="1.5"/>';   // 집 몸채(색 없음)
    out += '<rect x="' + (HX - 15) + '" y="' + (GY - 46) + '" width="30" height="46" rx="3" fill="#EFE6D3" stroke="#CDBE9F"/>';   // 문
    out += pl.g + wn.g + rf.g + jr.g + fc.g;
    out += tag(P[4], S, [6, 8, 'l'], rf.at, plain) + tag(P[1], S, [W - 6, 8, 'r'], wn.at, plain) +
      tag(P[2], S, [6, GY + 18, 'l'], jr.at, plain) + tag(P[0], S, [(6 + lab(P[2], S, plain).w + W - 6 - lab(P[3], S, plain).w) / 2, GY + 18, 'c'], pl.at, plain) + tag(P[3], S, [W - 6, GY + 18, 'r'], fc.at, plain);
    return out + '</svg>';
  }
  // 본문 문장: % 숫자 대신 많음·적음(2026-12-10 사용자 — 풀이에 % 금지, 그래프·이름표 바깥)
  function words(t) {
    return String(t || '').replace(/(이|가) (\d+(?:\.\d+)?)%로 가장 커요/g, '$1 가장 커요')
      .replace(/은 (\d+(?:\.\d+)?)%이고, /g, function (m, v) { var w = AMT(+v); return w === '많음' ? '은 넉넉한 편이고, ' : w === '보통' ? '은 보통이고, ' : '은 적은 편이고, '; })
      .replace(/\s*\((\d+(?:\.\d+)?)%\)/g, '');
  }
  function text(spec, opt) {
    var H_ = HS(); if (!H_) return null; var S = H_.summary(spec); if (!S) return null;
    var sub = words(S.sub); if (opt && opt.plain) sub = sub.replace(/\((비겁|식상|재성|관성|인성)\)/g, '').replace(/\((용신|희신)\)/g, '');   // 고객 화면: 명리 용어 괄호 빼기
    var sc = H_.scene(spec), keys = [];   // 그림 아래 '한눈에 읽기' 열쇠말(고객 화면에서 늘 보임)
    if (sc) sc.parts.forEach(function (p, i) { keys.push(PART_KO[i] + ' = ' + EASY[i] + ' · ' + AMT(p.p)); });
    return { headline: S.headline, sub: sub, scene: S.scenes[0] ? words(S.scenes[0].s) : '', keys: keys };
  }
  function legend(spec) {
    var H_ = HS(), sc = H_ && H_.scene(spec); if (!sc) return [];
    var L = [{ k: '지붕', t: '인성(채워 주는 힘) — 공부·도움·쉼이에요. 높고 넓을수록 커요.' }, { k: '기둥', t: '비겁(내 힘) — 버티는 힘·자존심이에요. 굵을수록 커요.' }, { k: '창', t: '식상(퍼내는 힘) — 표현·기술·일하는 손이에요. 클수록 커요.' }, { k: '돈 단지', t: '재성(모은 돈) — 재물·결과예요. 단지 크기와 채운 높이가 커요.' }, { k: '담장', t: '관성(지키는 틀) — 직장·책임·규칙이에요. 높을수록 커요.' },
      { k: '점선', t: '원국에 거의 없는 부분이에요.' }, { k: '넘침·필요', t: '빨간 「넘침」은 가장 큰 힘, 초록 「필요」는 이 사주에 필요한 힘이에요. 이름표 색 막대는 그 힘의 오행 색이에요.' }];
    var IXK = H_.IX_KO || {};
    sc.ix.forEach(function (o) { L.push({ k: IXK[o.k] || o.k, t: (o.t === 'good' ? '이 사주에 도움이 되는 흐름이에요.' : o.t === 'bad' ? '이 사주에 부담이 되는 흐름이에요.' : '좋고 나쁨이 섞인 흐름이에요.') + (o.s === 'weak' ? '(약하게)' : '') }); });
    return L;
  }

  var api = { VERSION: VERSION, CSS: CSS, svg: svg, text: text, legend: legend };
  G.MantraSajuHouseScene = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
