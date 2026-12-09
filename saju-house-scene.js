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
  var VERSION = 'saju-house-scene-20261210-easy';
  var HS = function () { return G.MantraSajuHouse || (typeof require === 'function' ? require('./saju-house.js') : null); };
  // 2026-12-10 (3판) 사용자: "정신 사나워, 쉽게 읽히도록" → 선·화살표가 그림 위로 엇갈리지 않게 둘로 나눔
  //   위 = 집 그림(부분 이름은 그 부분 바로 옆에 짧게, 끌어오는 점선 없음) · 아래 = 힘이 도는 순서 한 줄(왼쪽→오른쪽, 끊긴 곳만 빨간 ✕)
  var W = 640, H = 396, GY = 214, HX = 320, EAVE = 118, SY = 274, CH_ = 80;   // 땅 · 집 가운데 · 처마 · 흐름 줄 위치·높이
  var INK = '#3A3229', PAPER = '#FBF7EE', RED = '#C0392B', GREEN = '#2E7D4F', FLOWC = '#7C93A8';
  var EL_COL = ['#7FA35A', '#D9694F', '#C9A265', '#9AA3AB', '#5B87AE'];   // 칠하는 색 = 그 십성의 오행
  var EL_LIGHT = ['#DCEBCB', '#F6D3C9', '#F1E2C6', '#E3E7EA', '#D3E3F0'];
  var EASY = ['내 힘', '퍼내는 힘', '모은 돈', '지키는 틀', '채워 주는 힘'];
  var PART_KO = ['기둥', '창', '돈 단지', '담장', '지붕'];
  var FLOW = [4, 0, 1, 2, 3];   // 채워 주는 힘 → 내 힘 → 퍼내는 힘 → 모은 돈 → 지키는 틀 (→ 다시 처음)
  var U = 'a';
  var f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // 양 낱말(본문에 % 숫자 대신): 다섯 칸 평균 20%
  var AMT = function (v) { return v < 0.5 ? '없음' : v < 10 ? '적음' : v < 30 ? '보통' : '많음'; };
  var LV = function (v) { return v < 0.5 ? 0 : v < 5 ? 1 : v < 10 ? 2 : v < 30 ? 3 : v < 45 ? 4 : 5; };   // 눈금 0~5칸(양 낱말과 같은 문턱)
  var kOf = function (p) { return Math.max(0.12, Math.min(1, p.p / 45)); };   // 그림 크기 0.12~1
  var CSS = '.hss{display:block;width:100%;height:auto;border-radius:14px;background:' + PAPER + ';border:1px solid #E4D9C3}.hss text{font-family:"Pretendard","Noto Sans KR",system-ui,sans-serif}';

  function shape(p, d) { return p.absent ? ' fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"' : ' fill="' + EL_LIGHT[p.el] + '" stroke="' + EL_COL[p.el] + '" stroke-width="' + (d || 2.4) + '"'; }
  function name(x, y, t, anchor) { return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (anchor || 'middle') + '" font-size="14" font-weight="700" fill="' + INK + '">' + esc(t) + '</text>'; }
  // ── 집 그림(크기 = 힘의 양, 없으면 점선 빈 테두리) ──
  function roof(p) {
    var k = kOf(p), RW = 230 + 60 * k, RH = 26 + 46 * k, top = EAVE - RH, out = '';
    out += '<path d="M' + f1(HX - RW / 2) + ' ' + EAVE + ' L' + HX + ' ' + f1(top) + ' L' + f1(HX + RW / 2) + ' ' + EAVE + ' Z"' + shape(p, 3) + ' stroke-linejoin="round"/>';
    if (!p.absent) for (var t = 1; t < 3; t++) { var yy = top + RH * t / 3, hw = RW / 2 * t / 3; out += '<path d="M' + f1(HX - hw) + ' ' + f1(yy) + ' H' + f1(HX + hw) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2" opacity=".5"/>'; }   // 기와 줄
    return out + name(HX, EAVE - 8, '지붕');
  }
  function pillars(p) {
    var w = p.absent ? 9 : 8 + 14 * kOf(p), out = '';
    [HX - 84, HX + 84].forEach(function (x) { out += '<rect x="' + f1(x - w / 2) + '" y="' + EAVE + '" width="' + f1(w) + '" height="' + (GY - EAVE) + '" rx="2"' + shape(p) + '/>'; });
    return out + name(HX - 84, GY + 22, '기둥');
  }
  function win(p) {
    var s = 20 + 30 * kOf(p), cx = HX - 34, cy = 152, x = cx - s / 2, y = cy - s / 2, out = '';
    out += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(s) + '" height="' + f1(s) + '" rx="3"' + shape(p) + '/>';
    if (!p.absent) out += '<path d="M' + cx + ' ' + f1(y) + ' V' + f1(y + s) + ' M' + f1(x) + ' ' + cy + ' H' + f1(x + s) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.6"/>';
    return out + name(cx, y + s + 16, '창');
  }
  function jar(p) {
    var k = kOf(p), h = 30 + 50 * k, w = h * 0.86, cx = 120, top = GY - h, out = '';
    var d = 'M' + f1(cx - w * 0.28) + ' ' + f1(top) + ' Q' + f1(cx - w * 0.62) + ' ' + f1(top + h * 0.25) + ' ' + f1(cx - w / 2) + ' ' + f1(top + h * 0.6) + ' Q' + f1(cx - w * 0.45) + ' ' + GY + ' ' + cx + ' ' + GY + ' Q' + f1(cx + w * 0.45) + ' ' + GY + ' ' + f1(cx + w / 2) + ' ' + f1(top + h * 0.6) + ' Q' + f1(cx + w * 0.62) + ' ' + f1(top + h * 0.25) + ' ' + f1(cx + w * 0.28) + ' ' + f1(top) + ' Z';
    if (p.absent) return '<path d="' + d + '"' + shape(p) + '/><text x="' + cx + '" y="' + f1(GY - h * 0.38) + '" text-anchor="middle" font-size="12" fill="' + INK + '" opacity=".6">텅 빔</text>' + name(cx, GY + 22, '돈 단지');
    out += '<path d="' + d + '" fill="#FFFFFF" stroke="' + EL_COL[p.el] + '" stroke-width="2.4"/>';
    var lv = top + h * (1 - Math.min(0.9, 0.22 + 0.7 * k));   // 채운 높이 = 모은 돈
    out += '<clipPath id="hss-' + U + '-jar"><path d="' + d + '"/></clipPath><g clip-path="url(#hss-' + U + '-jar)"><rect x="' + f1(cx - w) + '" y="' + f1(lv) + '" width="' + f1(w * 2) + '" height="' + f1(GY - lv) + '" fill="' + EL_LIGHT[p.el] + '"/>';
    for (var c = 0, yy = GY - 7; yy > lv + 4 && c < 8; c++, yy -= 7) out += '<ellipse cx="' + f1(cx + (c % 2 ? 4 : -4)) + '" cy="' + f1(yy) + '" rx="' + f1(w * 0.22) + '" ry="3" fill="#E8C76A" stroke="#B8923A" stroke-width=".8"/>';   // 쌓인 동전
    out += '</g><path d="' + d + '" fill="none" stroke="' + EL_COL[p.el] + '" stroke-width="2.4"/>';
    return out + name(cx, GY + 22, '돈 단지');
  }
  function fence(p) {
    var k = kOf(p), h = p.absent ? 28 : 20 + 56 * k, x0 = 470, x1 = 610, out = '';
    out += '<rect x="' + x0 + '" y="' + f1(GY - h) + '" width="' + (x1 - x0) + '" height="' + f1(h) + '" rx="2"' + shape(p) + '/>';
    if (!p.absent) {
      for (var x = x0 + 14; x < x1; x += 14) out += '<path d="M' + x + ' ' + f1(GY - h + 4) + ' V' + (GY - 2) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2" opacity=".5"/>';
      var gh = Math.min(h - 6, 36); out += '<rect x="' + (x0 + 8) + '" y="' + f1(GY - gh) + '" width="24" height="' + f1(gh) + '" rx="2" fill="#FFFFFF" stroke="' + EL_COL[p.el] + '" stroke-width="1.6"/>';   // 대문
    }
    return out + name((x0 + x1) / 2, GY + 22, '담장');
  }
  // ── 힘이 도는 순서 한 줄: 칸 다섯(이름·눈금·양) + 칸 사이 화살표(끊기면 빨간 ✕) + 끝에서 처음으로 돌아오는 선 ──
  function chip(p, S, x, w, plain) {
    var mark = S.over === p.i ? '넘침' : S.need === p.i ? '필요' : '', col = mark === '넘침' ? RED : mark === '필요' ? GREEN : '#CDBE9F';
    var rk = ({ Y: '용신', H: '희신', K: '기신', G: '구신' })[p.role] || '', lv = LV(p.p), dots = '', y = SY;
    for (var q = 0; q < 5; q++) dots += '<circle cx="' + f1(x + 14 + q * 11) + '" cy="' + (y + 52) + '" r="4.2" fill="' + (q < lv ? EL_COL[p.el] : '#FFFFFF') + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2"/>';
    return '<g class="hss-tag" data-part="' + p.i + '"><rect x="' + f1(x) + '" y="' + y + '" width="' + f1(w) + '" height="' + CH_ + '" rx="10" fill="#FFFFFF" stroke="' + col + '" stroke-width="' + (mark ? 2.4 : 1.2) + '"/>' +
      '<text x="' + f1(x + 9) + '" y="' + (y + 18) + '" font-size="11.5" fill="#8A7E6C">' + esc(PART_KO[p.i]) + '</text>' +
      (mark ? '<rect x="' + f1(x + w - 42) + '" y="' + (y + 6) + '" width="34" height="18" rx="9" fill="' + col + '"/><text x="' + f1(x + w - 25) + '" y="' + (y + 19) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">' + mark + '</text>' : '') +
      '<text x="' + f1(x + 9) + '" y="' + (y + 38) + '" font-size="14.5" font-weight="800" fill="' + INK + '">' + esc(EASY[p.i]) + '</text>' + dots +
      '<text x="' + f1(x + 72) + '" y="' + (y + 56.5) + '" font-size="12.5" font-weight="700" fill="' + INK + '">' + AMT(p.p) + '</text>' +
      (plain ? '' : '<text x="' + f1(x + 9) + '" y="' + (y + 72) + '" font-size="10.5" fill="#8A7E6C">' + esc(p.gn + (rk ? '·' + rk : '')) + '</text>') + '</g>';
  }
  function strip(P, S, S0, plain) {
    var gap = 22, x0 = 8, w = (W - 2 * x0 - 4 * gap) / 5, out = '', my = SY + CH_ / 2;
    var st = function (a, b) { return P[a].absent || P[b].absent ? 'cut' : S0.good.some(function (g) { return g[0] === a && g[1] === b; }) ? 'good' : ''; };
    var colOf = function (s) { return s === 'cut' ? RED : s === 'good' ? GREEN : FLOWC; };
    out += '<text x="' + x0 + '" y="' + (SY - 10) + '" font-size="12" font-weight="700" fill="#6A5F50">힘이 도는 순서  →</text>';
    FLOW.forEach(function (i, n) {
      var x = x0 + n * (w + gap); out += chip(P[i], S, x, w, plain);
      if (n === FLOW.length - 1) return;
      var s = st(i, FLOW[n + 1]), ax = x + w + 3, c = colOf(s);
      out += s === 'cut' ? '<text x="' + f1(ax + gap / 2 - 3) + '" y="' + (my + 6) + '" text-anchor="middle" font-size="17" font-weight="800" fill="' + RED + '">✕</text>'
        : '<path d="M' + f1(ax) + ' ' + (my - 7) + ' L' + f1(ax + gap - 8) + ' ' + my + ' L' + f1(ax) + ' ' + (my + 7) + ' Z" fill="' + c + '"/>';
    });
    // 끝(지키는 틀) → 처음(채워 주는 힘): 칸 아래로 돌아오는 선
    var s4 = st(3, 4), c4 = colOf(s4), xa = x0 + 4 * (w + gap) + w / 2, xb = x0 + w / 2, yb = SY + CH_, yl = yb + 14;
    out += '<path d="M' + f1(xa) + ' ' + yb + ' V' + yl + ' H' + f1(xb) + ' V' + (yb + 6) + '" fill="none" stroke="' + c4 + '" stroke-width="2"' + (s4 === 'cut' ? ' stroke-dasharray="6 4"' : '') + '/>' +
      '<path d="M' + f1(xb - 6) + ' ' + (yb + 9) + ' L' + f1(xb) + ' ' + (yb + 1) + ' L' + f1(xb + 6) + ' ' + (yb + 9) + ' Z" fill="' + c4 + '"/>' +
      '<rect x="' + f1(W / 2 - 92) + '" y="' + (yl - 9) + '" width="184" height="18" rx="9" fill="' + PAPER + '"/><text x="' + (W / 2) + '" y="' + (yl + 4) + '" text-anchor="middle" font-size="11.5" fill="' + c4 + '">' + (s4 === 'cut' ? '✕ 처음으로 다시 이어지지 않아요' : '다시 처음으로 이어져요') + '</text>';
    return out;
  }
  function svg(spec, opt) {
    opt = opt || {}; var H_ = HS(); if (!H_) return '';
    var sc = H_.scene(spec), S0 = H_.summary(spec); if (!sc || !S0) return '';
    U = String(opt.uid || 'a').replace(/[^a-z0-9]/gi, '') || 'a';
    var P = sc.parts, mk = function (m) { var b = S0.bars.filter(function (x) { return x.mark === m; })[0]; return b ? b.i : -1; }, S = { over: mk('over'), need: mk('need') };
    var title = esc('사주의 집 — ' + S0.headline), plain = !!opt.plain;
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="hss mss" role="img" aria-label="' + title + '" data-v="' + VERSION + '"><title>' + title + '</title><style>' + CSS + '</style>';
    out += '<rect x="0" y="' + GY + '" width="' + W + '" height="34" fill="#F1E9D8"/><path d="M0 ' + GY + ' H' + W + '" stroke="#CDBE9F" stroke-width="2"/>';
    out += '<rect x="' + (HX - 84) + '" y="' + EAVE + '" width="168" height="' + (GY - EAVE) + '" fill="#FFFFFF" stroke="#D9CCB2" stroke-width="1.5"/>';   // 집 몸채(색 없음)
    out += '<rect x="' + (HX + 22) + '" y="' + (GY - 46) + '" width="30" height="46" rx="3" fill="#EFE6D3" stroke="#CDBE9F"/><circle cx="' + (HX + 45) + '" cy="' + (GY - 23) + '" r="2" fill="#A8977A"/>';   // 문
    out += pillars(P[0]) + win(P[1]) + roof(P[4]) + jar(P[2]) + fence(P[3]);
    out += strip(P, S, S0, plain);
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
    // 흐름 읽기(2026-12-10): 그림의 화살표가 어디서 끊기고·새고·잘 이어지는지 한 줄씩(summary.notes)
    var flow = (S.notes || []).map(function (n) { return { t: n.t, s: words(n.s) }; });
    return { headline: S.headline, sub: sub, scene: S.scenes[0] ? words(S.scenes[0].s) : '', keys: keys, flow: flow };
  }
  function legend(spec) {
    var H_ = HS(), sc = H_ && H_.scene(spec); if (!sc) return [];
    var L = [{ k: '지붕', t: '인성(채워 주는 힘) — 공부·도움·쉼이에요. 높고 넓을수록 커요.' }, { k: '기둥', t: '비겁(내 힘) — 버티는 힘·자존심이에요. 굵을수록 커요.' }, { k: '창', t: '식상(퍼내는 힘) — 표현·기술·일하는 손이에요. 클수록 커요.' }, { k: '돈 단지', t: '재성(모은 돈) — 재물·결과예요. 단지 크기와 채운 높이가 커요.' }, { k: '담장', t: '관성(지키는 틀) — 직장·책임·규칙이에요. 높을수록 커요.' },
      { k: '힘이 도는 순서', t: '그림 아래 칸 줄이에요. 채워 주는 힘 → 내 힘 → 퍼내는 힘 → 모은 돈 → 지키는 틀 → 다시 처음으로 도는 흐름(상생)이에요. 초록 화살표는 구조가 잘 이어진 곳, 빨간 ✕는 앞이나 뒤가 비어 끊긴 곳이에요.' },
      { k: '점선', t: '원국에 거의 없는 부분이에요.' }, { k: '눈금', t: '동그라미 다섯 칸이 힘의 양이에요(없음 0 · 적음 1~2 · 보통 3 · 많음 4~5).' }, { k: '넘침·필요', t: '빨간 「넘침」은 가장 큰 힘, 초록 「필요」는 이 사주에 필요한 힘이에요.' }];
    var IXK = H_.IX_KO || {};
    sc.ix.forEach(function (o) { L.push({ k: IXK[o.k] || o.k, t: (o.t === 'good' ? '이 사주에 도움이 되는 흐름이에요.' : o.t === 'bad' ? '이 사주에 부담이 되는 흐름이에요.' : '좋고 나쁨이 섞인 흐름이에요.') + (o.s === 'weak' ? '(약하게)' : '') }); });
    return L;
  }

  var api = { VERSION: VERSION, CSS: CSS, svg: svg, text: text, legend: legend };
  G.MantraSajuHouseScene = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
