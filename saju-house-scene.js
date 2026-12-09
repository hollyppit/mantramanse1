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
  var VERSION = 'saju-house-scene-20261210-flow';
  var HS = function () { return G.MantraSajuHouse || (typeof require === 'function' ? require('./saju-house.js') : null); };
  var W = 640, H = 396, GY = 292, HX = 320, EAVE = 150;   // 땅 높이 · 집 가운데 · 처마 선
  var INK = '#3A3229', PAPER = '#FBF7EE', RED = '#C0392B', GREEN = '#2E7D4F', FLOWC = '#6F8FA8';
  var EL_COL = ['#7FA35A', '#D9694F', '#C9A265', '#9AA3AB', '#5B87AE'];   // 칠하는 색 = 그 십성의 오행
  var EL_LIGHT = ['#DCEBCB', '#F6D3C9', '#F1E2C6', '#E3E7EA', '#D3E3F0'];
  var EASY = ['내 힘', '퍼내는 힘', '모은 돈', '지키는 틀', '채워 주는 힘'];
  var MEAN = ['버티는 힘·자존심', '표현·기술·일하는 손', '재물·결과', '책임·직장·규칙', '공부·도움·쉼'];
  var PART_KO = ['기둥', '창', '돈 단지', '담장', '지붕'];
  var U = 'a';
  var f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // 양 낱말(본문에 % 숫자 대신): 다섯 칸 평균 20%
  var AMT = function (v) { return v < 0.5 ? '없음' : v < 10 ? '적음' : v < 30 ? '보통' : '많음'; };
  var LV = function (v) { return v < 0.5 ? 0 : v < 5 ? 1 : v < 10 ? 2 : v < 30 ? 3 : v < 45 ? 4 : 5; };   // 눈금 0~5칸(양 낱말과 같은 문턱)
  var kOf = function (p) { return Math.max(0.12, Math.min(1, p.p / 45)); };   // 그림 크기 0.12~1
  var CSS = '.hss{display:block;width:100%;height:auto;border-radius:14px;background:' + PAPER + ';border:1px solid #E4D9C3}.hss text{font-family:"Pretendard","Noto Sans KR",system-ui,sans-serif}';

  function shape(p, d) { return p.absent ? ' fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"' : ' fill="' + EL_LIGHT[p.el] + '" stroke="' + EL_COL[p.el] + '" stroke-width="' + (d || 2.4) + '"'; }
  // ── 부분 그림(크기 = 비율, 없으면 점선 빈 테두리) ──
  function roof(p) {
    var k = kOf(p), RW = 250 + 70 * k, RH = 28 + 54 * k, top = EAVE - RH, out = '';
    out += '<path d="M' + f1(HX - RW / 2) + ' ' + EAVE + ' L' + HX + ' ' + f1(top) + ' L' + f1(HX + RW / 2) + ' ' + EAVE + ' Z"' + shape(p, 3) + ' stroke-linejoin="round"/>';
    if (!p.absent) for (var t = 1; t < 4; t++) { var yy = top + RH * t / 4, hw = RW / 2 * t / 4; out += '<path d="M' + f1(HX - hw) + ' ' + f1(yy) + ' H' + f1(HX + hw) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2" opacity=".55"/>'; }   // 기와 줄
    return { at: [HX - RW / 4, EAVE - RH / 2], out: [HX + RW / 2 - 10, EAVE - 4], g: out };
  }
  function pillars(p) {
    var w = p.absent ? 9 : 8 + 16 * kOf(p), out = '';
    [HX - 92, HX + 92].forEach(function (x) { out += '<rect x="' + f1(x - w / 2) + '" y="' + EAVE + '" width="' + f1(w) + '" height="' + (GY - EAVE) + '" rx="2"' + shape(p) + '/>'; });
    return { at: [HX + 92, GY - 30], g: out };
  }
  function win(p) {
    var s = 22 + 34 * kOf(p), x = HX - s / 2, cy = 196, y = cy - s / 2, out = '';
    out += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(s) + '" height="' + f1(s) + '" rx="3"' + shape(p) + '/>';
    if (!p.absent) {
      out += '<path d="M' + HX + ' ' + f1(y) + ' V' + f1(y + s) + ' M' + f1(x) + ' ' + cy + ' H' + f1(x + s) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.6"/>';
      if (p.f >= 3) [-1, 1].forEach(function (sg) { [-0.35, 0, 0.35].forEach(function (d) { out += '<path d="M' + f1(HX + sg * (s / 2 + 5)) + ' ' + f1(cy + d * s) + ' l' + f1(sg * 9) + ' ' + f1(d * 8) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>'; }); });   // 넉넉하면 빛이 새어 나옴
    }
    return { at: [x + s, cy - s / 4], g: out };
  }
  function jar(p) {
    var k = kOf(p), h = 34 + 56 * k, w = h * 0.86, cx = 104, top = GY - h, out = '';
    var d = 'M' + f1(cx - w * 0.28) + ' ' + f1(top) + ' Q' + f1(cx - w * 0.62) + ' ' + f1(top + h * 0.25) + ' ' + f1(cx - w / 2) + ' ' + f1(top + h * 0.6) + ' Q' + f1(cx - w * 0.45) + ' ' + GY + ' ' + cx + ' ' + GY + ' Q' + f1(cx + w * 0.45) + ' ' + GY + ' ' + f1(cx + w / 2) + ' ' + f1(top + h * 0.6) + ' Q' + f1(cx + w * 0.62) + ' ' + f1(top + h * 0.25) + ' ' + f1(cx + w * 0.28) + ' ' + f1(top) + ' Z';
    var R = { at: [cx - w * 0.3, GY - 10], inA: [cx + w * 0.42, top + h * 0.35], outA: [cx + w * 0.3, GY - 6] };
    if (p.absent) { R.g = '<path d="' + d + '"' + shape(p) + '/><text x="' + cx + '" y="' + f1(GY - h * 0.38) + '" text-anchor="middle" font-size="12" fill="' + INK + '" opacity=".55">텅 빔</text>'; return R; }
    out += '<path d="' + d + '" fill="#FFFFFF" stroke="' + EL_COL[p.el] + '" stroke-width="2.4"/>';
    var lv = top + h * (1 - Math.min(0.9, 0.22 + 0.7 * k));   // 채운 높이 = 모은 돈
    out += '<clipPath id="hss-' + U + '-jar"><path d="' + d + '"/></clipPath><g clip-path="url(#hss-' + U + '-jar)"><rect x="' + f1(cx - w) + '" y="' + f1(lv) + '" width="' + f1(w * 2) + '" height="' + f1(GY - lv) + '" fill="' + EL_LIGHT[p.el] + '"/>';
    for (var c = 0, yy = GY - 7; yy > lv + 4 && c < 8; c++, yy -= 7) out += '<ellipse cx="' + f1(cx + (c % 2 ? 4 : -4)) + '" cy="' + f1(yy) + '" rx="' + f1(w * 0.22) + '" ry="3" fill="#E8C76A" stroke="#B8923A" stroke-width=".8"/>';   // 쌓인 동전
    out += '</g><path d="' + d + '" fill="none" stroke="' + EL_COL[p.el] + '" stroke-width="2.4"/>';
    R.g = out; return R;
  }
  function fence(p) {
    var k = kOf(p), h = p.absent ? 30 : 22 + 62 * k, x0 = 470, x1 = 620, out = '';
    out += '<rect x="' + x0 + '" y="' + f1(GY - h) + '" width="' + (x1 - x0) + '" height="' + f1(h) + '" rx="2"' + shape(p) + '/>';
    if (!p.absent) {
      for (var x = x0 + 14; x < x1; x += 14) out += '<path d="M' + x + ' ' + f1(GY - h + 4) + ' V' + (GY - 2) + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2" opacity=".55"/>';
      var gh = Math.min(h - 6, 40); out += '<rect x="' + (x0 + 8) + '" y="' + f1(GY - gh) + '" width="26" height="' + f1(gh) + '" rx="2" fill="#FFFFFF" stroke="' + EL_COL[p.el] + '" stroke-width="1.6"/>';   // 대문
    }
    return { at: [(x0 + x1) / 2 + 24, GY - h / 2], inA: [x0 + 2, GY - 8], outA: [x0 + 40, GY - h - 2], g: out };
  }
  // ── 흐름 화살표: 채워 주는 힘 → 내 힘 → 퍼내는 힘 → 모은 돈 → 지키는 틀 → 다시 채워 주는 힘(상생) ──
  //   이어짐 = 파란 화살표(굵기 = 앞 칸 힘), 구조가 잘 성립 = 초록, 앞이나 뒤가 없으면 = 빨간 점선 + '끊김'
  function arrow(d, mid, lab, st, w) {
    var col = st === 'cut' ? RED : st === 'good' ? GREEN : FLOWC, mk = 'hss-' + U + '-ar-' + (st || 'n');
    var out = '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + f1(st === 'cut' ? 2 : w) + '" stroke-linecap="round"' + (st === 'cut' ? ' stroke-dasharray="6 5"' : '') + ' marker-end="url(#' + mk + ')" opacity=".9"/>';
    var t = st === 'cut' ? '✕ ' + lab + ' 끊김' : lab, tw = t.length * 11 + 14;
    out += '<rect x="' + f1(mid[0] - tw / 2) + '" y="' + f1(mid[1] - 10) + '" width="' + f1(tw) + '" height="20" rx="10" fill="#FFFFFF" stroke="' + col + '" stroke-width="1" opacity=".95"/><text x="' + f1(mid[0]) + '" y="' + f1(mid[1] + 4.5) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + col + '">' + esc(t) + '</text>';
    return out;
  }
  function markers() {
    return '<defs>' + [['n', FLOWC], ['good', GREEN], ['cut', RED]].map(function (m) { return '<marker id="hss-' + U + '-ar-' + m[0] + '" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="' + m[1] + '"/></marker>'; }).join('') + '</defs>';
  }
  function flows(P, S0, rf, wn, jr, fc) {
    var st = function (a, b) { return P[a].absent || P[b].absent ? 'cut' : S0.good.some(function (g) { return g[0] === a && g[1] === b; }) ? 'good' : ''; };
    var wd = function (a) { return 2 + 4 * kOf(P[a]); }, out = '';
    out += arrow('M' + (HX - 40) + ' ' + (EAVE + 4) + ' Q' + (HX - 70) + ' ' + (EAVE + 16) + ' ' + (HX - 84) + ' ' + (EAVE + 30), [HX - 40, EAVE + 22], '받쳐 줌', st(4, 0), wd(4));   // 지붕 → 기둥
    out += arrow('M' + (HX - 82) + ' ' + (EAVE + 62) + ' Q' + (HX - 58) + ' ' + (EAVE + 62) + ' ' + (HX - 34) + ' ' + (EAVE + 48), [HX - 54, EAVE + 80], '힘을 꺼냄', st(0, 1), wd(0));   // 기둥 → 창
    out += arrow('M' + (HX - 30) + ' ' + (EAVE + 70) + ' C' + (HX - 60) + ' ' + (EAVE + 110) + ' ' + (jr.inA[0] + 50) + ' ' + (jr.inA[1] - 10) + ' ' + f1(jr.inA[0] + 6) + ' ' + f1(jr.inA[1]), [HX - 160, Math.min(GY - 40, jr.inA[1] - 22)], '일이 돈이 됨', st(1, 2), wd(1));   // 창 → 돈 단지
    out += arrow('M' + f1(jr.outA[0] + 8) + ' ' + (GY + 14) + ' H' + f1(fc.inA[0] - 6), [HX, GY + 14], '돈이 자리를 만듦', st(2, 3), wd(2));   // 돈 단지 → 담장(땅 아래로)
    out += arrow('M' + f1(fc.outA[0]) + ' ' + f1(fc.outA[1] - 4) + ' Q' + f1(fc.outA[0] - 4) + ' ' + (EAVE - 10) + ' ' + f1(rf.out[0] + 4) + ' ' + f1(rf.out[1] - 6), [fc.outA[0] + 2, Math.min(fc.outA[1] - 26, EAVE + 30)], '인정·배움으로', st(3, 4), wd(3));   // 담장 → 지붕
    return out;
  }
  // ── 이름표: 이름 + 양 낱말, 뜻 한 줄, 눈금 다섯 칸 ──
  function lab(p, S, plain) {
    var mark = S.over === p.i ? '넘침' : S.need === p.i ? '필요' : '', rk = ({ Y: '용신', H: '희신', K: '기신', G: '구신' })[p.role] || '';
    var l1 = EASY[p.i] + ' ' + AMT(p.p), l2 = MEAN[p.i], l3 = plain ? PART_KO[p.i] : PART_KO[p.i] + ' · ' + p.gn + (rk ? '·' + rk : '');
    return { mark: mark, l1: l1, l2: l2, l3: l3, w: Math.max(l1.length * 15.2 + (mark ? 44 : 0), l2.length * 11.4, l3.length * 10.6 + 64) + 26 };
  }
  function tag(p, S, pos, at, plain) {
    var L = lab(p, S, plain), mark = L.mark, tw = L.w, th = 58, col = mark === '넘침' ? RED : mark === '필요' ? GREEN : '#B8AA90';
    var x = pos[2] === 'l' ? pos[0] : pos[2] === 'r' ? pos[0] - tw : pos[0] - tw / 2, y = pos[1];
    x = Math.max(4, Math.min(W - tw - 4, x));
    var ex = Math.max(x + 10, Math.min(x + tw - 10, at[0])), ey = at[1] < y ? y : y + th;   // 이름표 가장자리에서 부분 쪽으로
    var lv = LV(p.p), dots = '';
    for (var q = 0; q < 5; q++) dots += '<circle cx="' + f1(x + 15 + q * 11) + '" cy="' + f1(y + 47) + '" r="4" fill="' + (q < lv ? EL_COL[p.el] : '#FFFFFF') + '" stroke="' + EL_COL[p.el] + '" stroke-width="1.2"/>';
    return '<path d="M' + f1(ex) + ' ' + f1(ey) + ' L' + f1(at[0]) + ' ' + f1(at[1]) + '" stroke="' + INK + '" stroke-width="1" stroke-dasharray="2 3" opacity=".45"/><circle cx="' + f1(at[0]) + '" cy="' + f1(at[1]) + '" r="3" fill="' + INK + '" opacity=".5"/>' +
      '<g class="hss-tag" data-part="' + p.i + '"><rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(tw) + '" height="' + th + '" rx="9" fill="#FFFFFF" stroke="' + col + '" stroke-width="' + (mark ? 2.2 : 1.2) + '"/>' +
      '<text x="' + f1(x + 10) + '" y="' + f1(y + 19) + '" font-size="15" font-weight="800" fill="' + INK + '">' + esc(L.l1) + '</text>' +
      '<text x="' + f1(x + 10) + '" y="' + f1(y + 34) + '" font-size="11.5" fill="#6A5F50">' + esc(L.l2) + '</text>' + dots +
      '<text x="' + f1(x + 74) + '" y="' + f1(y + 51) + '" font-size="10.5" fill="#8A7E6C">' + esc(L.l3) + '</text>' +
      (mark ? '<rect x="' + f1(x + tw - 44) + '" y="' + f1(y + 6) + '" width="36" height="20" rx="10" fill="' + col + '"/><text x="' + f1(x + tw - 26) + '" y="' + f1(y + 20) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">' + mark + '</text>' : '') + '</g>';
  }
  function svg(spec, opt) {
    opt = opt || {}; var H_ = HS(); if (!H_) return '';
    var sc = H_.scene(spec), S0 = H_.summary(spec); if (!sc || !S0) return '';
    U = String(opt.uid || 'a').replace(/[^a-z0-9]/gi, '') || 'a';
    var P = sc.parts, mk = function (m) { var b = S0.bars.filter(function (x) { return x.mark === m; })[0]; return b ? b.i : -1; }, S = { over: mk('over'), need: mk('need') };
    var title = esc('사주의 집 — ' + S0.headline), plain = !!opt.plain;
    var rf = roof(P[4]), pl = pillars(P[0]), wn = win(P[1]), jr = jar(P[2]), fc = fence(P[3]);
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="hss mss" role="img" aria-label="' + title + '" data-v="' + VERSION + '"><title>' + title + '</title><style>' + CSS + '</style>' + markers();
    out += '<rect x="0" y="' + GY + '" width="' + W + '" height="' + (H - GY) + '" fill="#F1E9D8"/><path d="M0 ' + GY + ' H' + W + '" stroke="#CDBE9F" stroke-width="2"/>';
    out += '<rect x="' + (HX - 92) + '" y="' + EAVE + '" width="184" height="' + (GY - EAVE) + '" fill="#FFFFFF" stroke="#D9CCB2" stroke-width="1.5"/>';   // 집 몸채(색 없음)
    out += '<rect x="' + (HX - 16) + '" y="' + (GY - 50) + '" width="32" height="50" rx="3" fill="#EFE6D3" stroke="#CDBE9F"/><circle cx="' + (HX + 9) + '" cy="' + (GY - 25) + '" r="2" fill="#A8977A"/>';   // 문
    out += pl.g + wn.g + rf.g + jr.g + fc.g;
    out += flows(P, S0, rf, wn, jr, fc);
    out += tag(P[4], S, [6, 6, 'l'], rf.at, plain) + tag(P[1], S, [W - 6, 6, 'r'], wn.at, plain) +
      tag(P[2], S, [6, GY + 34, 'l'], jr.at, plain) + tag(P[0], S, [(6 + lab(P[2], S, plain).w + W - 6 - lab(P[3], S, plain).w) / 2, GY + 34, 'c'], pl.at, plain) + tag(P[3], S, [W - 6, GY + 34, 'r'], fc.at, plain);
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
      { k: '화살표', t: '채워 주는 힘 → 내 힘 → 퍼내는 힘 → 모은 돈 → 지키는 틀 → 다시 채워 주는 힘으로 도는 흐름(상생)이에요. 굵을수록 앞 칸 힘이 커요. 초록은 구조가 잘 이어진 곳, 빨간 점선은 앞이나 뒤가 비어 끊긴 곳이에요.' },
      { k: '점선', t: '원국에 거의 없는 부분이에요.' }, { k: '눈금', t: '동그라미 다섯 칸이 힘의 양이에요(없음 0 · 적음 1~2 · 보통 3 · 많음 4~5).' }, { k: '넘침·필요', t: '빨간 「넘침」은 가장 큰 힘, 초록 「필요」는 이 사주에 필요한 힘이에요.' }];
    var IXK = H_.IX_KO || {};
    sc.ix.forEach(function (o) { L.push({ k: IXK[o.k] || o.k, t: (o.t === 'good' ? '이 사주에 도움이 되는 흐름이에요.' : o.t === 'bad' ? '이 사주에 부담이 되는 흐름이에요.' : '좋고 나쁨이 섞인 흐름이에요.') + (o.s === 'weak' ? '(약하게)' : '') }); });
    return L;
  }

  var api = { VERSION: VERSION, CSS: CSS, svg: svg, text: text, legend: legend };
  G.MantraSajuHouseScene = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
