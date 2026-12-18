/* 사주의 집 — 코드 애니메이션(2026-12-03). 해석은 saju-house.js(십성 비율·세력·용신 역할·구조 11가지, ten-god-roles 판정)가 끝내고,
   여기서는 그 명세로 수묵 한옥 한 채를 SVG·CSS 로만 그린다(AI 그림 없음).
   · 기둥 = 비겁(내 힘): 개수·굵기 = 세력 5단계
   · 창·대나무 물길 = 식상(퍼내는 힘): 창 개수·물길 굵기, 물이 흐름
   · 옹기 물독 = 재성(모은 돈): 크기·물 높이, 비면 마른 금, 넘치면 넘쳐흐름
   · 담장·대문 = 관성(지키는 틀): 높이·대문(자물쇠)
   · 기와지붕 = 인성(채워 주는 힘): 넓이·두께, 없으면 서까래만, 무거우면 처짐
   · 용신·희신 부분은 금빛 햇살, 기신·구신 부분은 바랜 먹빛. 구조(식상생재·재생관·관인상생…)는 물길·해자·버팀목 같은 움직임으로.
   · 화면 밖(.mss-paused)과 움직임 줄이기에서는 멈춘 그림. 멈춘 그림도 완성 장면.
   · 2026-12-18 밝은 테마에 맞춘 맑은 색(수=먹색). data-lt-keep = light-theme.js 가 그림 색을 바꾸지 않는다
   · 사용: MantraSajuHouseScene.svg(spec, {uid}) · .text(spec) · .legend(spec) — spec = MantraSajuHouse.fromChart(M, ch) */
(function (G) {
  'use strict';
  var VERSION = 'saju-house-scene-20261218-light';
  var HS = function () { return G.MantraSajuHouse || (typeof require === 'function' ? require('./saju-house.js') : null); };
  var W = 640, H = 360, GY = 270, HX = 330, PT = 180;   // 땅 높이 · 집 가운데 · 기둥 윗선
  var INK = '#2A3238', PAPER = '#F3F8F9', SEAL = '#B8382A', GREEN = '#3F7A3A';
  var EL_COL = ['#4E9A6B', '#C9543F', '#C9973A', '#8E9AA6', '#23272E'];   // 재료 색 = 그 십성의 오행
  var EL_DARK = ['#3F7F5C', '#A8493A', '#A07B3A', '#73808C', '#39424C'];
  var EASY = ['내 힘', '퍼내는 힘', '모은 돈', '지키는 틀', '채워 주는 힘'];
  var PART_KO = ['기둥', '창·물길', '물독', '담장·대문', '지붕'];
  var U = 'a';
  var id = function (n) { return 'hss-' + U + '-' + n; }, url = function (n) { return 'url(#' + id(n) + ')'; };
  var f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ink = function (d, w, op, extra) { return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + f1(w) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + (op == null ? 0.8 : op) + '"' + (extra || '') + '/>'; };
  function mix(a, b, t) {   // 두 색 섞기(#rrggbb)
    var p = function (c, i) { return parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); };
    return '#' + [0, 1, 2].map(function (i) { var v = Math.round(p(a, i) + (p(b, i) - p(a, i)) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }

  var CSS = '.hss{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 6px 20px rgba(52,72,80,.12);background:' + PAPER + '}.hss text{font-family:"Noto Serif KR","Nanum Myeongjo",serif}' +
    '.hss [class*="hss-"]{transform-box:fill-box}' +
    '.hss .hss-flow{stroke-dasharray:5 11;animation:hssFlow 1.3s linear infinite}.hss .hss-flow.hss-slow{animation-duration:2.6s}' +
    '.hss .hss-glow{animation:hssGlow 3.2s ease-in-out infinite}.hss .hss-drip{animation:hssDrip 1.7s ease-in infinite}' +
    '.hss .hss-rip{transform-origin:50% 50%;animation:hssRip 2.6s ease-out infinite}.hss .hss-rays{transform-origin:50% 50%;animation:hssSpin 80s linear infinite}' +
    '.hss .hss-smoke{transform-origin:50% 100%;animation:hssSmoke 5s ease-in-out infinite}.hss .hss-sway{transform-origin:50% 100%;animation:hssSway 4.5s ease-in-out infinite}' +
    '.hss .hss-flap{animation:hssFlap 1.6s ease-in-out infinite}@keyframes hssFlap{50%{transform:scaleY(.55)}}' +
    '.hss .hss-drift{animation:hssDrift 22s ease-in-out infinite alternate}@keyframes hssDrift{to{transform:translateX(18px)}}' +
    '.hss .hss-d1{animation-delay:-.6s}.hss .hss-d2{animation-delay:-1.2s}.hss .hss-d3{animation-delay:-1.8s}' +
    '.hss.mss-live .hss-p{animation:hssIn .9s cubic-bezier(.2,.7,.3,1) both}.hss.mss-live .hss-p0{animation-delay:.1s}.hss.mss-live .hss-p4{animation-delay:.5s}.hss.mss-live .hss-p1{animation-delay:.9s}.hss.mss-live .hss-p2{animation-delay:1.3s}.hss.mss-live .hss-p3{animation-delay:1.7s}.hss.mss-live .hss-tags{animation:hssFade .8s 2.3s both}' +
    '.hss.mss-paused *{animation-play-state:paused!important}' +
    '@keyframes hssFlow{to{stroke-dashoffset:-32}}@keyframes hssGlow{0%,100%{opacity:.45}50%{opacity:1}}@keyframes hssDrip{0%{transform:translateY(-4px);opacity:0}25%{opacity:1}100%{transform:translateY(16px);opacity:0}}' +
    '@keyframes hssRip{0%{transform:scale(.35);opacity:.85}100%{transform:scale(1.4);opacity:0}}@keyframes hssSpin{to{transform:rotate(360deg)}}' +
    '@keyframes hssSmoke{0%,100%{transform:translateX(0) scaleY(1);opacity:.5}50%{transform:translateX(5px) scaleY(1.08);opacity:.8}}@keyframes hssSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}' +
    '@keyframes hssIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes hssFade{from{opacity:0}to{opacity:1}}' +
    '@media (max-width:640px){.hss .hss-tag{scale:1.3}}@media (max-width:420px){.hss .hss-tag{scale:1.42}}' +
    '@media (prefers-reduced-motion:reduce){.hss *{animation:none!important}}';

  function defs() {
    var lg = function (n, a, b, x2, y2) { return '<linearGradient id="' + id(n) + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 == null ? 1 : y2) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; };
    var rg = function (n, c, o) { return '<radialGradient id="' + id(n) + '"><stop offset="0" stop-color="' + c + '" stop-opacity="' + o + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; };
    return '<defs>' + lg('sky', '#DCECF2', '#FBFDFC') + lg('ground', '#E4E9DD', '#CBD6C6') + lg('water', '#C3E3EE', '#74B2CB') + lg('paper', '#FFFFFF', '#EEF2F1') + lg('jar', '#8A5A3A', '#4E3122', 1, 0.3) + lg('stone', '#E6EAEA', '#B4BEC0') +
      rg('gold', '#F2B941', 0.95) + rg('warm', '#F6D58A', 0.9) + rg('shade', '#4A555C', 0.34) +
      '<filter id="' + id('soft') + '" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="' + id('blur') + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>' +
      '<filter id="' + id('brush') + '" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="' + id('grain') + '"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .08 0"/></filter></defs>';
  }

  // ── 배경: 한지 하늘 · 먼 먹산 · 땅 · 왼쪽 냇물 ──
  function background(sc) {
    var out = '<rect width="' + W + '" height="' + H + '" fill="' + url('sky') + '"/>';
    [[262, 54, 1.35], [446, 88, 1.05]].forEach(function (c, i) {   // 전통 구름 문양
      var x = c[0], y = c[1], k = c[2], d = 'M' + f1(x - 34 * k) + ' ' + f1(y + 6 * k) + ' q' + f1(-4 * k) + ' ' + f1(-12 * k) + ' ' + f1(10 * k) + ' ' + f1(-12 * k) + ' q' + f1(4 * k) + ' ' + f1(-14 * k) + ' ' + f1(20 * k) + ' ' + f1(-10 * k) + ' q' + f1(10 * k) + ' ' + f1(-10 * k) + ' ' + f1(22 * k) + ' ' + f1(2 * k) + ' q' + f1(14 * k) + ' ' + f1(-2 * k) + ' ' + f1(12 * k) + ' ' + f1(14 * k) + ' Z';
      out += '<g class="hss-drift' + (i ? ' hss-d2' : '') + '"><path d="' + d + '" fill="#FFFFFF" opacity=".85"/>' + ink(d, 0.9, 0.35) + ink('M' + f1(x - 6 * k) + ' ' + f1(y - 2 * k) + ' q' + f1(6 * k) + ' ' + f1(-6 * k) + ' ' + f1(10 * k) + ' 0 q' + f1(2 * k) + ' ' + f1(4 * k) + ' ' + f1(-3 * k) + ' ' + f1(4 * k), 0.9, 0.35) + '</g>';
    });
    out += '<g class="hss-drift hss-d1">' + [[340, 74, 1], [356, 66, 0.8]].map(function (b) { var x = b[0], y = b[1], k = b[2]; return '<g class="hss-flap" style="transform-origin:50% 50%">' + ink('M' + f1(x - 7 * k) + ' ' + f1(y - 3 * k) + ' q' + f1(4 * k) + ' ' + f1(-1 * k) + ' ' + f1(7 * k) + ' ' + f1(3 * k) + ' q' + f1(3 * k) + ' ' + f1(-4 * k) + ' ' + f1(7 * k) + ' ' + f1(-3 * k), 1.2, 0.6) + '</g>'; }).join('') + '</g>';   // 새 두 마리
    out += '<path d="M0 196 C60 150 110 168 160 140 C210 112 250 150 300 130 C360 104 400 146 450 124 C510 98 560 140 640 118 L640 ' + GY + ' L0 ' + GY + ' Z" fill="#C2D3D6" opacity=".6" filter="' + url('soft') + '"/>';
    out += '<path d="M0 222 C70 196 120 214 190 192 C260 172 300 206 370 190 C440 174 500 204 560 188 C600 178 620 190 640 186 L640 ' + GY + ' L0 ' + GY + ' Z" fill="#A5BFBB" opacity=".62"/>' + ink('M0 222 C70 196 120 214 190 192 C260 172 300 206 370 190 C440 174 500 204 560 188 C600 178 620 190 640 186', 1.3, 0.45, ' filter="' + url('brush') + '"') + ink('M0 196 C60 150 110 168 160 140 C210 112 250 150 300 130 C360 104 400 146 450 124 C510 98 560 140 640 118', 1, 0.25, ' filter="' + url('brush') + '"');
    [[90, 150], [470, 136]].forEach(function (q) { for (var t = 0; t < 3; t++) { var px = q[0] + t * 12, py = q[1] + (t % 2) * 4; out += ink('M' + px + ' ' + (py + 14) + ' l0 -14', 1, 0.4) + '<ellipse cx="' + px + '" cy="' + (py - 2) + '" rx="6" ry="2.6" fill="#5F8A76" opacity=".55"/><ellipse cx="' + px + '" cy="' + (py + 4) + '" rx="8" ry="3" fill="#5F8A76" opacity=".5"/>'; } });   // 먼 능선 소나무
    out += '<rect x="0" y="' + (GY - 46) + '" width="' + W + '" height="26" fill="#FFFFFF" opacity=".35" filter="' + url('blur') + '"/>';   // 산허리 안개
    out += '<rect y="' + (GY - 6) + '" width="' + W + '" height="' + (H - GY + 6) + '" fill="' + url('ground') + '"/>' + ink('M0 ' + (GY - 6) + ' C160 ' + (GY - 10) + ' 420 ' + (GY - 2) + ' 640 ' + (GY - 8), 1.1, 0.35);
    [[150, GY + 52, 60], [400, GY + 66, 80], [560, GY + 44, 46]].forEach(function (q) { out += '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="' + q[2] + '" ry="7" fill="#A9B8A2" opacity=".22" filter="' + url('soft') + '"/>'; });   // 마당 흙 얼룩
    var sd = 'M20 214 C40 236 18 262 34 290 C48 316 26 340 40 362';   // 냇물(물의 근원)
    out += '<path d="' + sd + '" stroke="' + url('water') + '" stroke-width="34" fill="none" stroke-linecap="round" opacity=".85"/>' + ink('M3 214 C23 236 1 262 17 290 C31 316 9 340 23 362', 1.1, 0.5) + ink('M37 214 C57 236 35 262 51 290 C65 316 43 340 57 362', 1.1, 0.5) +
      (function () { var w = ''; for (var k = 0; k < 9; k++) { var y = 222 + k * 16, x = 20 + 14 * Math.sin((y - 214) / 46) + (k % 2 ? 5 : -5), z = 3 + k * 0.5; var d = 'M' + f1(x - z) + ' ' + y + ' q' + f1(z / 2) + ' ' + f1(-z * 0.45) + ' ' + f1(z) + ' 0 q' + f1(z / 2) + ' ' + f1(-z * 0.45) + ' ' + f1(z) + ' 0'; w += '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width=".8" opacity=".25" transform="translate(0 1.5)"/><path class="hss-glow hss-d' + (k % 4) + '" d="' + d + '" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>'; } return w; })();   // 물결 붓질(가운데 점선은 찻길처럼 보여 뺌)
    for (var i = 0; i < 9; i++) { var gx = 70 + i * 66 + (i % 3) * 9, gy = GY + 22 + (i * 37 % 60); out += '<g class="hss-sway hss-d' + (i % 4) + '">' + ink('M' + gx + ' ' + gy + ' q-2 -7 -5 -11 M' + (gx + 2) + ' ' + gy + ' q1 -8 4 -12 M' + (gx + 4) + ' ' + gy + ' q3 -5 7 -7', 0.9, 0.45) + '</g>'; }
    return out;
  }

  // ── 부분별 그림 ──
  function base(sc) {   // 기단(돌 받침): 나를 돕는 힘(help) 이 크면 두껍고 단단하게
    var th = sc.help < 30 ? 8 : sc.help < 42 ? 11 : sc.help < 58 ? 14 : 18, x0 = HX - 132, x1 = HX + 132;
    var out = '<ellipse cx="' + HX + '" cy="' + (GY + 4) + '" rx="150" ry="9" fill="' + INK + '" opacity=".2" filter="' + url('soft') + '"/><rect x="' + x0 + '" y="' + (GY - th) + '" width="' + (x1 - x0) + '" height="' + th + '" fill="' + url('stone') + '" stroke="' + INK + '" stroke-width="1.2" stroke-opacity=".7"/>';
    for (var x = x0 + 22; x < x1; x += 30) out += ink('M' + x + ' ' + (GY - th + 1) + ' l0 ' + (th - 2), 0.7, 0.35);
    out += '<rect x="' + (HX - 24) + '" y="' + (GY + 1) + '" width="48" height="8" rx="3" fill="' + url('stone') + '" stroke="' + INK + '" stroke-width="1" stroke-opacity=".7"/>';   // 섬돌
    if (sc.help < 30) out += ink('M' + (x0 + 40) + ' ' + (GY - th) + ' l6 4 l-3 4', 0.8, 0.5);   // 여린 뼈대: 금 간 기단
    return out;
  }
  function body(sc, P) {   // 벽(한지 바른 흙벽) + 창(식상): 창 개수·불빛
    var x0 = HX - 104, x1 = HX + 104, top = PT, bot = GY - P.baseTh, sik = sc.parts[1], dark = sc.pats.indexOf('inda') >= 0;
    var out = '<rect x="' + x0 + '" y="' + top + '" width="' + (x1 - x0) + '" height="' + (bot - top) + '" fill="' + url('paper') + '" stroke="' + INK + '" stroke-width="1.2" stroke-opacity=".6"/>';
    out += ink('M' + x0 + ' ' + (top + 14) + ' L' + x1 + ' ' + (top + 14) + ' M' + x0 + ' ' + (bot - 12) + ' L' + x1 + ' ' + (bot - 12), 1, 0.45);   // 인방
    var wc = [0, 1, 2, 3, 4][sik.f], ws = [];
    var slots = [], ww = 30;
    [30, 24, 20].some(function (sw) {   // 기둥·문을 피한 빈 칸에 창 자리 찾기(안 들어가면 창을 조금 좁힘)
      var obs = P.pillarX.map(function (px) { return [px - P.pillarW / 2 - 4, px + P.pillarW / 2 + 4]; }).concat([[HX - 19, HX + 19]]).sort(function (a, b) { return a[0] - b[0]; });
      var cur = x0 + 5, free = []; obs.forEach(function (o) { if (o[0] > cur) free.push([cur, o[0]]); cur = Math.max(cur, o[1]); }); if (x1 - 5 > cur) free.push([cur, x1 - 5]);
      slots = []; free.forEach(function (iv) { var L = iv[1] - iv[0], m = Math.floor((L + 6) / (sw + 6)); for (var q = 0; q < m; q++) slots.push(iv[0] + (L - (m * sw + (m - 1) * 6)) / 2 + q * (sw + 6) + sw / 2); });
      ww = sw; return slots.length >= wc;
    });
    var pick = []; for (var q = 0; q < wc && slots.length; q++) { var ix = Math.min(slots.length - 1, Math.round((q + 0.5) * slots.length / wc - 0.5)); if (pick.indexOf(slots[ix]) < 0) pick.push(slots[ix]); }
    for (var k = 0; k < pick.length; k++) {
      var cx = pick[k], wx = cx - ww / 2, wy = top + 24, wh = 36; ws.push([cx, wy + wh / 2]);
      var lit = dark ? '#A3ABAE' : sik.good ? '#F7D48A' : '#F6F1DE';
      out += '<rect x="' + f1(wx) + '" y="' + wy + '" width="' + ww + '" height="' + wh + '" fill="' + lit + '" stroke="' + INK + '" stroke-width="1.1" stroke-opacity=".75"/>';
      if (sik.good && !dark) out += '<rect class="hss-glow hss-d' + (k % 4) + '" x="' + f1(wx) + '" y="' + wy + '" width="' + ww + '" height="' + wh + '" fill="#FFE9A8" opacity=".7"/>';
      out += ink('M' + f1(wx + ww / 3) + ' ' + wy + ' l0 ' + wh + ' M' + f1(wx + ww * 2 / 3) + ' ' + wy + ' l0 ' + wh + ' M' + f1(wx) + ' ' + (wy + 12) + ' l' + ww + ' 0 M' + f1(wx) + ' ' + (wy + 24) + ' l' + ww + ' 0', 0.7, 0.55);   // 창살
      if (sc.pats.indexOf('seolgi') >= 0) out += '<circle class="hss-drip hss-d' + (k % 4) + '" cx="' + f1(cx) + '" cy="' + (wy + wh + 4) + '" r="2" fill="#4F9BBB"/>';   // 식상과다: 창 아래로 새는 물
    }
    if (!wc) out += ink('M' + (HX - 30) + ' ' + (top + 40) + ' l60 0 M' + (HX - 30) + ' ' + (top + 52) + ' l60 0', 0.8, 0.3);   // 창 없는 닫힌 벽
    // 문: 가운데 툇마루 쪽 여닫이(늘 있음)
    out += '<rect x="' + (HX - 14) + '" y="' + (bot - 48) + '" width="28" height="36" fill="#7A5A3E" stroke="' + INK + '" stroke-width="1" opacity=".85"/>' + ink('M' + HX + ' ' + (bot - 48) + ' l0 36', 0.8, 0.5);
    out += '<rect x="' + (x0 - 8) + '" y="' + (bot - 9) + '" width="' + (x1 - x0 + 16) + '" height="9" fill="#9B7350" stroke="' + INK + '" stroke-width="1" stroke-opacity=".7"/>' + ink([0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return 'M' + (x0 + 16 + k * 23) + ' ' + (bot - 9) + ' l0 9'; }).join(' '), 0.6, 0.4) + '<rect x="' + (x0 - 8) + '" y="' + (bot - 9) + '" width="' + (x1 - x0 + 16) + '" height="2" fill="#FFFFFF" opacity=".2"/>';   // 툇마루
    P.windows = ws;
    return out;
  }
  function pillars(sc, P) {   // 기둥(비겁): 개수·굵기 = 세력, 재료 색 = 비겁의 오행
    var p = sc.parts[0], n = [1, 2, 2, 3, 4][p.f], w = [4, 6, 9, 12, 15][p.f], col = EL_COL[p.el], x0 = HX - 104, x1 = HX + 104, xs = [];
    if (n === 1) xs = [HX]; else for (var i = 0; i < n; i++) xs.push(x0 + i * (x1 - x0) / (n - 1));
    if (p.f === 4) xs = [x0, HX - 52, HX + 52, x1];
    var out = '';
    xs.forEach(function (x, i) {
      out += '<rect x="' + f1(x - w / 2) + '" y="' + (PT - 4) + '" width="' + w + '" height="' + (GY - P.baseTh - PT + 4) + '" fill="' + mix(col, '#6B4A32', 0.45) + '" stroke="' + INK + '" stroke-width="1.1" stroke-opacity=".8"/>' +
        '<rect x="' + f1(x - w / 2) + '" y="' + (PT - 4) + '" width="' + f1(Math.max(1.5, w * 0.3)) + '" height="' + (GY - P.baseTh - PT + 4) + '" fill="#FFFFFF" opacity=".16"/>' +
        '<rect x="' + f1(x - w / 2 - 3) + '" y="' + (GY - P.baseTh - 5) + '" width="' + (w + 6) + '" height="5" fill="#B9B1A0" stroke="' + INK + '" stroke-width=".8" stroke-opacity=".6"/>';   // 주춧돌
      if (p.f === 0) out += ink('M' + f1(x) + ' ' + (PT + 30) + ' l2 8 l-2 7', 0.8, 0.6);   // 가는 기둥 하나: 금
    });
    var bc = mix(col, '#4A3222', 0.6);
    out += '<rect x="' + (x0 - 10) + '" y="' + (PT - 3) + '" width="' + (x1 - x0 + 20) + '" height="9" fill="' + bc + '" stroke="' + INK + '" stroke-width="1" stroke-opacity=".8"/><rect x="' + (x0 - 10) + '" y="' + (PT - 3) + '" width="' + (x1 - x0 + 20) + '" height="2" fill="#FFFFFF" opacity=".15"/>';   // 창방
    xs.forEach(function (x) { out += '<path d="M' + f1(x - w / 2 - 4) + ' ' + (PT + 6) + ' l3 6 l' + f1(w + 2) + ' 0 l3 -6 Z" fill="' + bc + '" stroke="' + INK + '" stroke-width=".8" stroke-opacity=".7"/>'; });   // 주두
    P.pillarX = xs; P.pillarW = w;
    return out;
  }
  function roof(sc, P) {   // 기와지붕(인성): 넓이·두께 = 세력, 없으면 서까래만, 무거우면 처짐
    var p = sc.parts[4], f = p.f, out = '';
    if (f === 0) {   // 지붕 없이 하늘이 열린 집
      out += ink('M' + (HX - 118) + ' ' + PT + ' L' + (HX + 118) + ' ' + PT, 3.2, 0.85);
      for (var i = 0; i < 7; i++) { var rx = HX - 96 + i * 32; out += ink('M' + rx + ' ' + PT + ' l' + (i < 3 ? 14 : i > 3 ? -14 : 0) + ' -24', 1.6, 0.7); }
      P.ridge = PT - 26; P.eaveL = [HX - 118, PT]; P.eaveR = [HX + 118, PT]; P.roofPt = [HX - 82, PT - 14];
      return out;
    }
    var RW = 120 + f * 15, RT = 12 + f * 7, sag = (sc.pats.indexOf('inda') >= 0 || sc.ix.some(function (o) { return o.k === 'dosik'; })) ? 16 : 0;
    var col = mix(EL_DARK[p.el], '#3A3A3A', 0.35), lift = 12, ridge = PT - RT - 22 - f * 3;
    var bl = [HX - RW, PT - lift], br = [HX + RW, PT - lift];
    var d = 'M' + bl[0] + ' ' + bl[1] + ' C' + (HX - RW * 0.7) + ' ' + (PT + 4 + sag) + ' ' + (HX + RW * 0.7) + ' ' + (PT + 4 + sag) + ' ' + br[0] + ' ' + br[1] +
      ' C' + (HX + RW * 0.82) + ' ' + (PT - RT * 0.6) + ' ' + (HX + RW * 0.62) + ' ' + (ridge + 6) + ' ' + (HX + RW * 0.44) + ' ' + ridge + ' L' + (HX - RW * 0.44) + ' ' + ridge +
      ' C' + (HX - RW * 0.62) + ' ' + (ridge + 6) + ' ' + (HX - RW * 0.82) + ' ' + (PT - RT * 0.6) + ' ' + bl[0] + ' ' + bl[1] + ' Z';
    out += '<path d="' + d + '" fill="' + col + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round" filter="' + url('brush') + '"/>';
    for (var k = -9; k <= 9; k++) { var tx = HX + k * RW / 10.5, ty0 = ridge + 4, ty1 = PT - 2 + sag * (1 - Math.abs(k) / 10) - Math.abs(k) * 0.9; out += ink('M' + f1(tx * 0.62 + HX * 0.38) + ' ' + ty0 + ' Q' + f1(tx * 0.9 + HX * 0.1) + ' ' + f1((ty0 + ty1) / 2) + ' ' + f1(tx) + ' ' + f1(ty1), 0.9, 0.38); }   // 기왓골
    out += ink('M' + (HX - RW * 0.5) + ' ' + (ridge - 3) + ' Q' + HX + ' ' + (ridge + 1) + ' ' + (HX + RW * 0.5) + ' ' + (ridge - 3), 5, 0.9) + ink('M' + (HX - RW * 0.5) + ' ' + (ridge - 3) + ' q-6 -2 -9 -9 M' + (HX + RW * 0.5) + ' ' + (ridge - 3) + ' q6 -2 9 -9', 3, 0.85);   // 용마루·치미
    out += '<path d="M' + bl[0] + ' ' + bl[1] + ' C' + (HX - RW * 0.7) + ' ' + (PT + 4 + sag) + ' ' + (HX + RW * 0.7) + ' ' + (PT + 4 + sag) + ' ' + br[0] + ' ' + br[1] + '" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity=".35" transform="translate(0 -3)"/>';   // 처마 끝 흰 기와
    if (sag) out += '<rect x="' + (HX - 104) + '" y="' + PT + '" width="208" height="' + (GY - PT - P.baseTh) + '" fill="#2A3238" opacity=".14"/>';   // 무거운 지붕 그늘이 방을 덮음
    // 굴뚝 연기: 비겁·인성이 받쳐 주는 집(신강 쪽)일수록 진하게
    var cxm = HX + RW * 0.3, cym = ridge + 8;
    out += '<rect x="' + f1(cxm - 5) + '" y="' + f1(cym - 16) + '" width="10" height="16" fill="#9AA3A4" stroke="' + INK + '" stroke-width=".8" opacity=".9"/><path class="hss-smoke" d="M' + f1(cxm) + ' ' + f1(cym - 18) + ' c-6 -8 6 -12 0 -22 c-5 -8 6 -12 2 -20" fill="none" stroke="#A9B4B9" stroke-width="' + (sc.help >= 42 ? 4 : 2.4) + '" stroke-linecap="round" opacity=".6" filter="' + url('soft') + '"/>';
    for (var t = 1; t < 16; t++) { var u = t / 16, v = 1 - u, ex = v * v * v * bl[0] + 3 * v * v * u * (HX - RW * 0.7) + 3 * v * u * u * (HX + RW * 0.7) + u * u * u * br[0], ey = v * v * v * bl[1] + 3 * v * v * u * (PT + 4 + sag) + 3 * v * u * u * (PT + 4 + sag) + u * u * u * br[1]; out += '<circle cx="' + f1(ex) + '" cy="' + f1(ey + 3) + '" r="2.1" fill="#F1F3EE" stroke="' + INK + '" stroke-width=".6" stroke-opacity=".6"/>'; }   // 서까래 끝
    P.ridge = ridge; P.eaveL = bl; P.eaveR = br; P.roofCol = col; P.roofPt = [HX - RW * 0.62, ridge + (PT - ridge) * 0.45];
    return out;
  }
  function jar(sc, P) {   // 옹기 물독(재성): 크기·물 높이, 비면 마른 금, 넘치면 넘쳐흐름
    var p = sc.parts[2], f = p.f, js = [0.72, 0.84, 1, 1.16, 1.32][f], x = 128, y = GY + 8, w = 34 * js, h = 54 * js, out = '';
    out += '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + f1(w * 1.25) + '" ry="5" fill="' + INK + '" opacity=".18" filter="' + url('soft') + '"/>';
    var d = 'M' + f1(x - w * 0.55) + ' ' + f1(y - h) + ' C' + f1(x - w * 1.25) + ' ' + f1(y - h * 0.8) + ' ' + f1(x - w * 1.1) + ' ' + f1(y - h * 0.12) + ' ' + f1(x - w * 0.6) + ' ' + y + ' L' + f1(x + w * 0.6) + ' ' + y + ' C' + f1(x + w * 1.1) + ' ' + f1(y - h * 0.12) + ' ' + f1(x + w * 1.25) + ' ' + f1(y - h * 0.8) + ' ' + f1(x + w * 0.55) + ' ' + f1(y - h) + ' Z';
    out += '<path d="' + d + '" fill="' + url('jar') + '" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M' + f1(x - w * 0.8) + ' ' + f1(y - h * 0.72) + ' Q' + f1(x - w * 0.95) + ' ' + f1(y - h * 0.4) + ' ' + f1(x - w * 0.7) + ' ' + f1(y - h * 0.15) + '" stroke="#FFFFFF" stroke-width="2.4" fill="none" opacity=".22" stroke-linecap="round"/>' +
      ink('M' + f1(x - w * 0.95) + ' ' + f1(y - h * 0.55) + ' q' + f1(w * 0.95) + ' 6 ' + f1(w * 1.9) + ' 0', 0.8, 0.35);   // 옹기 띠
    var mw = w * 0.56, my = y - h;
    out += '<ellipse cx="' + x + '" cy="' + f1(my) + '" rx="' + f1(mw) + '" ry="' + f1(mw * 0.32) + '" fill="#3A281D" stroke="' + INK + '" stroke-width="1.1"/>';
    if (f === 0) out += ink('M' + f1(x - w * 0.3) + ' ' + f1(y - h * 0.8) + ' l4 9 l-3 8 l5 9', 1, 0.7);   // 마른 독: 금
    else {
      out += '<ellipse cx="' + x + '" cy="' + f1(my + 1) + '" rx="' + f1(mw * 0.86) + '" ry="' + f1(mw * 0.24) + '" fill="#63A9C6"/><ellipse class="hss-rip" cx="' + x + '" cy="' + f1(my + 1) + '" rx="' + f1(mw * 0.6) + '" ry="' + f1(mw * 0.16) + '" fill="none" stroke="#FFFFFF" stroke-width="1"/>';
      if (f === 4) out += '<path class="hss-flow" d="M' + f1(x + mw * 0.7) + ' ' + f1(my + 2) + ' C' + f1(x + w * 1.2) + ' ' + f1(my + 6) + ' ' + f1(x + w * 1.15) + ' ' + f1(y - h * 0.3) + ' ' + f1(x + w * 1.05) + ' ' + y + '" stroke="#63A9C6" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="' + f1(x + w * 1.2) + '" cy="' + (y + 3) + '" rx="16" ry="4" fill="#86C0D6" opacity=".8"/>';   // 넘쳐흐르는 물
    }
    P.jar = { x: x, top: my, w: w, h: h, y: y };
    return out;
  }
  function pipe(sc, P) {   // 대나무 물길(식상): 냇물에서 물을 길어 옴 — 식상생재면 물독으로, 아니면 집 창 쪽으로
    var p = sc.parts[1], f = p.f; if (!f) return '';
    var w = [0, 3, 4.6, 6.2, 8][f], toJar = sc.ix.some(function (o) { return o.k === 'siksaengjae'; }), J = P.jar, out = '';
    var SX = HX - 146, SY = 224, yAt = function (x) { return toJar ? 226 : 204 + (SY - 204) * (x - 36) / (SX - 36); };
    var d = toJar ? 'M36 226 L' + f1(J.x - 6) + ' 226 Q' + f1(J.x + 2) + ' 226 ' + f1(J.x + 2) + ' ' + f1(Math.min(J.top - 6, 234)) : 'M36 204 L' + SX + ' ' + SY;
    out += '<path d="' + d + '" stroke="' + INK + '" stroke-width="' + f1(w + 2.4) + '" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><path d="' + d + '" stroke="' + mix(EL_COL[p.el], '#8FBF8A', 0.5) + '" stroke-width="' + f1(w) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="hss-flow" d="' + d + '" stroke="#DDEEF5" stroke-width="' + f1(Math.max(1.4, w * 0.45)) + '" fill="none" stroke-linecap="round" style="stroke-dasharray:0.1 10"/>';
    for (var k = 0; k < (toJar ? 3 : 5); k++) { var nx = 56 + k * (toJar ? 22 : 30); out += ink('M' + nx + ' ' + f1(yAt(nx) - w / 2 - 1) + ' l0 ' + f1(w + 2), 0.8, 0.5); }   // 대나무 마디
    [44, toJar ? J.x - 18 : SX - 34].forEach(function (sx) { var sy = yAt(sx) + w / 2; out += ink('M' + f1(sx) + ' ' + GY + ' L' + f1(sx) + ' ' + f1(sy + 4) + ' M' + f1(sx - 5) + ' ' + f1(sy - 1) + ' L' + f1(sx) + ' ' + f1(sy + 4) + ' L' + f1(sx + 5) + ' ' + f1(sy - 1), 1.4, 0.6); });   // 받침: Y자 가지
    if (toJar) out += '<path class="hss-flow" d="M' + f1(J.x + 2) + ' ' + f1(Math.min(J.top - 6, 234)) + ' l0 ' + f1(J.top - Math.min(J.top - 6, 234) + 4) + '" stroke="#63A9C6" stroke-width="' + f1(Math.max(1.6, w * 0.5)) + '" fill="none"/>';   // 물독으로 떨어지는 물
    else {   // 비스듬히 자른 대통 끝 → 물줄기 → 돌확
      out += '<path d="M' + (SX - 2) + ' ' + f1(SY - w / 2 - 1) + ' L' + (SX + 3) + ' ' + f1(SY + w / 2 + 1) + '" stroke="#F1F3EC" stroke-width="2" stroke-linecap="round"/>' +
        '<path class="hss-flow" d="M' + (SX + 2) + ' ' + (SY + 2) + ' Q' + (SX + 6) + ' ' + (SY + 10) + ' ' + (SX + 6) + ' ' + (GY + 8) + '" stroke="#63A9C6" stroke-width="' + f1(Math.max(1.4, w * 0.4)) + '" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="' + (SX + 6) + '" cy="' + (GY + 12) + '" rx="15" ry="6" fill="' + url('stone') + '" stroke="' + INK + '" stroke-width="1"/><ellipse cx="' + (SX + 6) + '" cy="' + (GY + 10) + '" rx="10" ry="3" fill="#63A9C6"/><ellipse class="hss-rip" cx="' + (SX + 6) + '" cy="' + (GY + 10) + '" rx="6" ry="1.8" fill="none" stroke="#FFFFFF" stroke-width=".9"/>';
    }
    if (sc.ix.some(function (o) { return o.k === 'gyeongwan'; })) out += '<g class="hss-glow">' + [[0, -8], [6, -6], [-6, -5], [3, -11]].map(function (q) { return '<path d="M' + (88 + q[0]) + ' ' + (220 + q[1]) + ' l' + q[0] * 0.6 + ' -6" stroke="#63A9C6" stroke-width="1.4" stroke-linecap="round"/>'; }).join('') + '</g>';   // 상관견관: 물길이 터져 튐
    P.pipeX = toJar ? J.x - 14 : Math.min(SX - 4, P.eaveL[0] + 4); P.pipeY = +f1(yAt(P.pipeX));
    return out;
  }
  function wall(sc, P) {   // 담장·대문(관성): 높이·대문, 관살과다면 더 높게
    var p = sc.parts[3], f = p.f, x0 = HX + 150, x1 = W - 6, out = '';
    if (!f) {   // 담 없이 열린 마당: 돌 몇 개
      [[x0 + 18, 0.8], [x0 + 58, 1.1], [x0 + 96, 0.7], [x0 + 130, 0.9]].forEach(function (s, k) {
        var sx = s[0], sy = GY + 6, w = 10 * s[1], h = 8 * s[1];
        out += '<ellipse cx="' + f1(sx + 2) + '" cy="' + f1(sy + 1) + '" rx="' + f1(w * 1.2) + '" ry="2.6" fill="' + INK + '" opacity=".18" filter="' + url('soft') + '"/>' +
          '<path d="M' + f1(sx - w) + ' ' + sy + ' Q' + f1(sx - w * 0.9) + ' ' + f1(sy - h) + ' ' + f1(sx - w * 0.1) + ' ' + f1(sy - h * 1.05) + ' Q' + f1(sx + w * 0.9) + ' ' + f1(sy - h * 0.9) + ' ' + f1(sx + w) + ' ' + sy + ' Z" fill="' + url('stone') + '" stroke="' + INK + '" stroke-width=".9" stroke-opacity=".6"/>' +
          ink('M' + f1(sx - w * 0.5) + ' ' + f1(sy - h * 0.7) + ' q' + f1(w * 0.3) + ' -2 ' + f1(w * 0.6) + ' 0', 0.7, 0.35) +
          (k % 2 ? ink('M' + f1(sx + w + 4) + ' ' + sy + ' q-1 -6 -3 -9 M' + f1(sx + w + 6) + ' ' + sy + ' q1 -7 3 -10', 0.8, 0.45) : '');
      });   // 담 없이 열린 마당: 땅에 박힌 경계석만
      P.wallTop = GY - 8; return out;
    }
    var wh = [0, 18, 28, 40, 52][f] + (sc.pats.indexOf('gwanda') >= 0 ? 14 : 0), top = GY - wh, col = mix(EL_COL[p.el], '#E9ECE8', 0.55), gx = x0 + 42;
    if (sc.ix.some(function (o) { return o.k === 'honjap'; })) out += '<rect x="' + (x0 + 16) + '" y="' + (top - 14) + '" width="' + (x1 - x0 - 16) + '" height="' + (wh + 14) + '" fill="' + col + '" opacity=".45" stroke="' + INK + '" stroke-opacity=".3"/>' + ink('M' + (x0 + 12) + ' ' + (top - 16) + ' L' + x1 + ' ' + (top - 16), 3, 0.35);   // 관살혼잡: 뒤에 또 한 겹 담
    out += '<rect x="' + x0 + '" y="' + top + '" width="' + (x1 - x0) + '" height="' + (wh + 4) + '" fill="' + col + '" stroke="' + INK + '" stroke-width="1.2" stroke-opacity=".7" filter="' + url('brush') + '"/>';
    for (var r = 0; r * 11 < wh; r++) for (var c = 0; c < 10; c++) { var sx = x0 + 6 + c * 15 + (r % 2) * 7, sy = top + 4 + r * 11; if (sx > x1 - 8 || sx > gx - 4 && sx < gx + 36) continue; out += '<ellipse cx="' + sx + '" cy="' + sy + '" rx="6" ry="4" fill="none" stroke="' + INK + '" stroke-width=".6" opacity=".35"/>'; }   // 돌 쌓은 결
    out += '<path d="M' + (x0 - 6) + ' ' + (top + 2) + ' L' + (x0 + 2) + ' ' + (top - 8) + ' L' + x1 + ' ' + (top - 8) + ' L' + x1 + ' ' + (top + 2) + ' Z" fill="' + mix(EL_DARK[p.el], '#3A3A3A', 0.4) + '" stroke="' + INK + '" stroke-width="1"/>';   // 기와 갓
    var gh = Math.max(26, wh + 6), gy = GY - gh;   // 대문
    out += '<rect x="' + gx + '" y="' + gy + '" width="34" height="' + gh + '" fill="#6E4A30" stroke="' + INK + '" stroke-width="1.2"/>' + ink('M' + (gx + 17) + ' ' + gy + ' l0 ' + gh, 1, 0.6) +
      '<path d="M' + (gx - 6) + ' ' + (gy + 2) + ' L' + (gx + 17) + ' ' + (gy - 10) + ' L' + (gx + 40) + ' ' + (gy + 2) + ' Z" fill="' + mix(EL_DARK[p.el], '#3A3A3A', 0.4) + '" stroke="' + INK + '" stroke-width="1"/>';
    if (f >= 3) out += '<rect x="' + (gx + 13) + '" y="' + (gy + gh * 0.45) + '" width="8" height="6" fill="#C9A24A" stroke="' + INK + '" stroke-width=".7"/>';   // 자물쇠
    if (sc.ix.some(function (o) { return o.k === 'gyeongwan'; })) out += ink('M' + (gx + 8) + ' ' + (gy + 4) + ' l4 6 l-3 5 l5 7', 1.2, 0.8);   // 대문에 금
    P.wallTop = top; P.gateX = gx; P.gateTop = gy - 10;
    return out;
  }
  function waves(a, b, yf, z) {   // 물 위에 하나씩 반짝이는 물결 붓질(점선 대신)
    var w = '', k = 0; for (var x = a; x < b - z * 2; x += 34, k++) { var y = yf(x), d = 'M' + f1(x - z) + ' ' + f1(y) + ' q' + f1(z / 2) + ' ' + f1(-z * 0.45) + ' ' + f1(z) + ' 0 q' + f1(z / 2) + ' ' + f1(-z * 0.45) + ' ' + f1(z) + ' 0'; w += '<path class="hss-glow hss-d' + (k % 4) + '" d="' + d + '" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>'; }
    return w;
  }
  // ── 구조(두 부분이 이어지는 움직임) ──
  function links(sc, P) {
    var has = function (k) { return sc.ix.some(function (o) { return o.k === k; }); }, J = P.jar, out = '';
    if (has('jaesaenggwan') && sc.parts[3].f) out += '<path d="M' + f1(J.x + J.w) + ' ' + (GY + 12) + ' C' + (HX - 60) + ' ' + (GY + 20) + ' ' + (HX + 120) + ' ' + (GY + 20) + ' ' + (HX + 150) + ' ' + (GY + 10) + ' L' + (W - 6) + ' ' + (GY + 10) + '" stroke="#86C0D6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>' + waves(f1(J.x + J.w) * 1 + 24, W - 20, function (x) { return x < HX + 150 ? GY + 12 + 7 * Math.sin(Math.PI * (x - J.x - J.w) / (HX + 150 - J.x - J.w)) : GY + 10; }, 4.2);   // 재생관: 물독 물이 담장 해자로
    if ((has('gwanin') || has('salin')) && sc.parts[3].f && sc.parts[4].f) {   // 관인상생·살인상생: 담장이 지붕 처마를 떠받침
      var e = P.eaveR, tx = HX + 150;
      out += has('salin') ? (function () {   // 담 위에서 처마 밑까지 돌을 쌓아 받침
        var ax = tx - 3, ay = P.wallTop - 2, bx = e[0] - 2, by = e[1] + 6, L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.max(2, Math.round(L / 10)), o = '';
        for (var k = 0; k <= n; k++) { var t = k / n, sx = ax + (bx - ax) * t + (k % 2 ? 1.5 : -1.5), sy = ay + (by - ay) * t, rr = 6.5 - t * 1.5; o += '<ellipse cx="' + f1(sx) + '" cy="' + f1(sy) + '" rx="' + f1(rr + 1) + '" ry="' + f1(rr * 0.8) + '" fill="' + url('stone') + '" stroke="' + INK + '" stroke-width=".9" stroke-opacity=".75"/>'; }
        return o;
      })()
        : '<path d="M' + (tx + 4) + ' ' + P.wallTop + ' L' + f1(e[0] - 2) + ' ' + f1(e[1] + 4) + '" stroke="#7A5A3E" stroke-width="5" stroke-linecap="round"/>' + ink('M' + (tx + 4) + ' ' + P.wallTop + ' L' + f1(e[0] - 2) + ' ' + f1(e[1] + 4), 1, 0.5);
    }
    if (has('paein') && sc.parts[4].f && sc.parts[1].f) { var l = P.eaveL, gx = f1(l[0] + 4), vx = f1(P.pipeX), gd = 'M' + gx + ' ' + f1(l[1] + 4) + ' L' + gx + ' ' + f1(Math.min(l[1] + 22, P.pipeY - 16)) + ' L' + vx + ' ' + f1(P.pipeY - 6); out += '<path d="' + gd + '" stroke="#7D928C" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + vx + '" cy="' + P.pipeY + '" r="5" fill="#C9A24A" stroke="' + INK + '" stroke-width="1"/><path class="hss-flow" d="' + gd + '" stroke="#DDEEF5" stroke-width="1.3" fill="none"/>'; }   // 상관패인: 지붕 홈통 → 밸브
    if (has('jaegeugin')) out += '<ellipse cx="' + (HX - 120) + '" cy="' + (GY + 4) + '" rx="34" ry="5" fill="#74B2CB" opacity=".3" filter="' + url('soft') + '"/><circle class="hss-drip" cx="' + f1(J.x + J.w * 0.8) + '" cy="' + (GY - 6) + '" r="2" fill="#74B2CB"/>';   // 재극인: 물독 물이 기단을 적심
    if (has('sikjesal') && sc.parts[3].f) out += '<path d="M' + (HX + 150) + ' ' + (GY + 6) + ' L' + (W - 6) + ' ' + (GY + 6) + '" stroke="#63A9C6" stroke-width="2.6" fill="none" stroke-linecap="round"/>' + waves(HX + 162, W - 16, function () { return GY + 6; }, 3);   // 식신제살: 물이 담 밑을 따라 흐르며 다듬음
    if (has('bigeopjaeng')) P.pillarX.forEach(function (x, i) { if (i > 2) return; out += '<path d="M' + f1(x) + ' ' + (GY - 26 - i * 6) + ' Q' + f1((x + J.x) / 2) + ' ' + (GY - 60 - i * 8) + ' ' + f1(J.x + 4) + ' ' + f1(J.top + 2) + '" stroke="#63A9C6" stroke-width="1.4" fill="none" stroke-dasharray="3 4" opacity=".8"/>'; });   // 비겁쟁재: 여러 기둥이 한 물독에서 물을 나눠 감
    return out;
  }
  // ── 용신·희신 = 금빛 햇살, 기신·구신 = 바랜 먹빛 ──
  function partBox(i, P) {
    var J = P.jar;
    return [[HX, (PT + GY) / 2, 120, 50], [64, 220, 60, 22], [J.x, J.y - J.h / 2, J.w * 1.6, J.h * 0.7], [(HX + 150 + W) / 2, P.wallTop + 12, 82, 34], [HX, (P.ridge + PT) / 2, 150, (PT - P.ridge) / 2 + 10]][i];
  }
  function roles(sc, P) {
    var out = '', good = sc.parts.filter(function (p) { return p.good && !p.absent; });
    if (sc.parts.some(function (p) { return p.good; })) out += '<circle cx="' + (W - 54) + '" cy="46" r="44" fill="' + url('gold') + '" opacity=".55"/><g class="hss-rays"><circle cx="' + (W - 54) + '" cy="46" r="27" fill="none" stroke="#E9A94B" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round" opacity=".8"/></g><circle cx="' + (W - 54) + '" cy="46" r="18" fill="#D9573A" stroke="' + INK + '" stroke-width=".8" stroke-opacity=".4"/><circle cx="' + (W - 59) + '" cy="41" r="7" fill="#FFE3C0" opacity=".3"/>';   // 햇살의 근원
    good.forEach(function (p, gi) {
      var b = partBox(p.i, P), sx = W - 54, sy = 46, op = p.role === 'Y' ? 1 : 0.6;
      out += '<polygon points="' + sx + ',' + sy + ' ' + f1(b[0] - b[2] * 0.5) + ',' + f1(b[1]) + ' ' + f1(b[0] + b[2] * 0.5) + ',' + f1(b[1]) + '" fill="#F4C55A" opacity="' + f1(0.12 * op) + '" filter="' + url('soft') + '"/>';
      [-0.4, 0, 0.4].forEach(function (t, j) {
        var ex = b[0] + b[2] * t, ey = b[1] - b[3] * 0.2, dx = ex - sx, dy = ey - sy, L = Math.sqrt(dx * dx + dy * dy), x0 = sx + dx * 24 / L, y0 = sy + dy * 24 / L;
        out += '<path class="hss-glow hss-d' + ((gi + j) % 4) + '" d="M' + f1(x0) + ' ' + f1(y0) + ' L' + f1(ex) + ' ' + f1(ey) + '" stroke="#EDB651" stroke-width="' + (j === 1 ? 2 : 1.2) + '" stroke-linecap="round" opacity="' + f1((j === 1 ? 0.75 : 0.4) * op) + '"/>';
      });
    });
    return out;
  }
  function roleOver(sc, P) {   // 부분 위에 겹치는 빛·그늘
    var out = '', R = P.tagRects || [], free = function (x, y, rx, ry) { return x - rx > 6 && x + rx < W - 6 && y - ry > 6 && !R.some(function (t) { return x + rx > t[0] - 3 && x - rx < t[0] + t[2] + 3 && y + ry > t[1] - 3 && y - ry < t[1] + 37; }); };
    sc.parts.forEach(function (p) {
      if (p.absent) return; var b = partBox(p.i, P);
      if (p.good) out += '<ellipse class="hss-glow" cx="' + f1(b[0]) + '" cy="' + f1(b[1]) + '" rx="' + f1(b[2]) + '" ry="' + f1(b[3]) + '" fill="' + url('gold') + '" opacity="' + (p.role === 'Y' ? 1 : 0.65) + '" style="mix-blend-mode:screen"/>';
      else if (p.bad) out += '<ellipse cx="' + f1(b[0]) + '" cy="' + f1(b[1]) + '" rx="' + f1(b[2]) + '" ry="' + f1(b[3]) + '" fill="' + url('shade') + '" opacity="' + (p.role === 'K' ? 0.8 : 0.5) + '"/>';
      if (p.good) [[-0.8, -0.9, 6], [0.85, -0.4, 4.5], [0.2, -1.2, 5]].forEach(function (q, k) {   // 금빛 별
        var sx = b[0] + b[2] * q[0], sy = Math.max(12, b[1] + b[3] * q[1]), z = q[2] * (p.role === 'Y' ? 1.15 : 0.85);
        if (!free(sx, sy, z, z)) { sx = b[0] - b[2] * q[0]; if (!free(sx, sy, z, z)) return; }   // 이름표에 가리면 반대쪽, 그래도 가리면 생략
        out += '<path class="hss-glow hss-d' + ((p.i + k) % 4) + '" d="M' + f1(sx) + ' ' + f1(sy - z) + ' Q' + f1(sx) + ' ' + f1(sy) + ' ' + f1(sx + z) + ' ' + f1(sy) + ' Q' + f1(sx) + ' ' + f1(sy) + ' ' + f1(sx) + ' ' + f1(sy + z) + ' Q' + f1(sx) + ' ' + f1(sy) + ' ' + f1(sx - z) + ' ' + f1(sy) + ' Q' + f1(sx) + ' ' + f1(sy) + ' ' + f1(sx) + ' ' + f1(sy - z) + ' Z" fill="#F2B941" stroke="#B07A12" stroke-width=".5"/>';
      });
      else if (p.bad) {   // 먹구름 그늘
        var k2 = p.role === 'K' ? 1 : 0.8, cand = [[b[0] + b[2] * 0.45, b[1] - b[3] - 12], [b[0] - b[2] * 0.45, b[1] - b[3] - 12], [b[0] + b[2] + 14, b[1] - b[3] * 0.5], [b[0] - b[2] - 14, b[1] - b[3] * 0.5], [b[0] + b[2] * 0.6, b[1] + b[3] + 14]];
        var pick = cand.filter(function (c) { var J = P.jar; return free(c[0], Math.max(16, c[1]), 18 * k2, 11 * k2) && (p.i === 2 || Math.abs(c[0] - J.x) > J.w * 1.3 + 18 || Math.abs(c[1] - (J.y - J.h / 2)) > J.h / 2 + 12); })[0];
        if (!pick) return;   // 이름표·물독을 피할 자리가 없으면 생략(이름표의 역할 글자가 알려 줌)
        var cx = pick[0], cy = Math.max(16, pick[1]);   // 이름표를 피한 자리
        out += '<g class="hss-drift hss-d3" opacity="' + (p.role === 'K' ? 0.75 : 0.55) + '"><ellipse cx="' + f1(cx) + '" cy="' + f1(cy + 3 * k2) + '" rx="' + f1(16 * k2) + '" ry="' + f1(5 * k2) + '" fill="#7C8890" stroke="#4A555C" stroke-width=".6" stroke-opacity=".5"/><circle cx="' + f1(cx - 6 * k2) + '" cy="' + f1(cy) + '" r="' + f1(6 * k2) + '" fill="#7C8890" stroke="#4A555C" stroke-width=".6" stroke-opacity=".5"/><circle cx="' + f1(cx + 4 * k2) + '" cy="' + f1(cy - 2 * k2) + '" r="' + f1(8 * k2) + '" fill="#7C8890" stroke="#4A555C" stroke-width=".6" stroke-opacity=".5"/>' + ink('M' + f1(cx - 14 * k2) + ' ' + f1(cy + 6 * k2) + ' L' + f1(cx + 14 * k2) + ' ' + f1(cy + 6 * k2), 0.7, 0.4) + '</g>';
      }
    });
    return out;
  }
  // ── 이름표: 다섯 부분 = 쉬운 이름 + 십성 + 비율, 넘침은 붉은 도장, 필요는 초록 도장 ──
  function tags(sc, S, P) {
    var J = P.jar, pos = [[HX + 40, GY + 52], [58, 186], [J.x, Math.min(H - 16, J.y + 26)], [(HX + 150 + W) / 2 - 10, P.wallTop - 30], [0, 0]], out = '';
    sc.parts.forEach(function (p, i) {
      var mark = S.over === i ? '넘침' : S.need === i ? '필요' : '', col = mark === '넘침' ? SEAL : mark === '필요' ? GREEN : '#55616A';
      var rk = (P.plain ? { Y: '꼭 필요', H: '도움', K: '부담', G: '부담' } : { Y: '용신', H: '희신', K: '기신', G: '구신' })[p.role] || '', rc = p.role === 'Y' || p.role === 'H' ? '#9A6200' : '#55616A';
      var t1 = EASY[i] + ' ' + AMT(p.p), t2 = PART_KO[i] + (P.plain ? '' : '·' + p.gn), tw = Math.max(t1.length * 11.5, (t2.length + (rk ? 3 : 0)) * 9.6) + 30 + (mark ? 30 : 0);
      var x = Math.max(8, Math.min(W - tw - 8, pos[i][0] - tw / 2)), y = Math.max(8, pos[i][1] - 16), lead = '';
      if (i === 3 && P.eaveR && x < P.eaveR[0] + 8 && y < P.eaveR[1] + 12 && y + 34 > P.ridge) {
        x = W - tw - 12; y = Math.max(78, P.eaveR[1] - 62);
        var gx = (P.gateX || x + tw / 2) + 17, gy = (P.gateTop || P.wallTop) - 2;
        lead = '<path d="M' + f1(x + tw * 0.55) + ' ' + (y + 34) + ' L' + f1(gx) + ' ' + f1(gy) + '" fill="none" stroke="' + INK + '" stroke-width=".9" stroke-dasharray="2 3" opacity=".55"/><circle cx="' + f1(gx) + '" cy="' + f1(gy) + '" r="2.6" fill="#FFFFFF" stroke="' + INK + '" stroke-width="1"/>';
      }
      if (i === 4) { x = 14; y = 14; var a = P.roofPt, lx = x + tw * 0.7, ly = y + 34; lead = '<path d="M' + f1(lx) + ' ' + ly + ' Q' + f1(lx + 6) + ' ' + f1((ly + a[1]) / 2 + 6) + ' ' + f1(a[0]) + ' ' + f1(a[1]) + '" fill="none" stroke="' + INK + '" stroke-width=".9" stroke-dasharray="2 3" opacity=".55"/><circle cx="' + f1(a[0]) + '" cy="' + f1(a[1]) + '" r="2.6" fill="#FFFFFF" stroke="' + INK + '" stroke-width="1"/>'; }   // 지붕 이름표: 왼쪽 위 하늘 + 지시선
      var ox = x < 110 ? '0%' : x + tw > W - 110 ? '100%' : '50%', oy = y < 60 ? '0%' : y > H - 80 ? '100%' : '50%';
      P.tagRects.push([x, y, tw, 34]);
      out += lead + '<g class="hss-tag" data-part="' + i + '" style="transform-origin:' + ox + ' ' + oy + '">' + '<rect x="' + f1(x + 1.5) + '" y="' + f1(y + 1.5) + '" width="' + f1(tw) + '" height="34" rx="3" fill="' + INK + '" opacity=".14"/><rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(tw) + '" height="34" rx="3" fill="#FFFFFF" stroke="' + col + '" stroke-width="' + (mark ? 1.6 : 0.8) + '" stroke-opacity="' + (mark ? 0.9 : 0.5) + '"/>' +
        '<rect x="' + f1(x + 5) + '" y="' + f1(y + 8) + '" width="18" height="18" rx="2" fill="' + EL_COL[p.el] + '"/><text x="' + f1(x + 14) + '" y="' + f1(y + 21.5) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#FFF8EC">' + ['木', '火', '土', '金', '水'][p.el] + '</text>' +
        '<text x="' + f1(x + 28) + '" y="' + f1(y + 15) + '" font-size="12.5" font-weight="700" fill="' + INK + '">' + esc(t1) + '</text><text x="' + f1(x + 28) + '" y="' + f1(y + 28) + '" font-size="10" fill="#55616A">' + esc(t2) + (rk ? '·<tspan fill="' + rc + '" font-weight="700">' + rk + '</tspan>' : '') + '</text>' +
        (mark ? '<rect x="' + f1(x + tw - 31) + '" y="' + f1(y + 7) + '" width="26" height="20" rx="2" fill="' + col + '"/><text x="' + f1(x + tw - 18) + '" y="' + f1(y + 21) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFF6EA">' + mark + '</text>' : '') + '</g>';
    });
    return '<g class="hss-tags">' + out + '</g>';
  }

  function svg(spec, opt) {
    opt = opt || {}; var H_ = HS(); if (!H_) return '';
    var sc = H_.scene(spec), S = H_.summary(spec); if (!sc || !S) return '';
    U = String(opt.uid || 'a').replace(/[^a-z0-9]/gi, '') || 'a';
    var P = { plain: !!opt.plain, baseTh: sc.help < 30 ? 8 : sc.help < 42 ? 11 : sc.help < 58 ? 14 : 18, pillarX: [] };
    var title = esc('사주의 집 — ' + S.headline);
    var tilt = sc.pats.indexOf('jaeda') >= 0 ? ' transform="rotate(-1.6 ' + HX + ' ' + GY + ')"' : '';   // 재다신약: 큰 물독 무게에 집이 기울어짐
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="hss mss" role="img" aria-label="' + title + '" data-lt-keep data-v="' + VERSION + '"><title>' + title + '</title><style>' + CSS + '</style>' + defs();
    out += '<g class="hss-bg">' + background(sc) + '</g>';
    var jarS = jar(sc, P), pil = pillars(sc, P), bod = body(sc, P), rf = roof(sc, P), wl = wall(sc, P), pp = pipe(sc, P);
    out += roles(sc, P);
    if (sc.parts[3].f && P.gateX) out += '<path d="M' + (HX + 26) + ' ' + (GY + 12) + ' Q' + (HX + 120) + ' ' + (GY + 10) + ' ' + (P.gateX + 4) + ' ' + (GY + 3) + ' L' + (P.gateX + 30) + ' ' + (GY + 3) + ' Q' + (HX + 140) + ' ' + (GY + 18) + ' ' + (HX + 40) + ' ' + (GY + 18) + ' Z" fill="#F6F7F2" opacity=".8"/>';   // 대문까지 마당 길
    out += '<g class="hss-p hss-p3">' + wl + '</g>';
    out += '<g' + tilt + '><g class="hss-p hss-p0">' + base(sc) + bod + pil + '</g><g class="hss-p hss-p4">' + rf + '</g></g>';
    var toJar = sc.ix.some(function (o) { return o.k === 'siksaengjae'; });
    out += toJar ? '<g class="hss-p hss-p2">' + jarS + '</g><g class="hss-p hss-p1">' + pp + '</g>' : '<g class="hss-p hss-p1">' + pp + '</g><g class="hss-p hss-p2">' + jarS + '</g>';
    P.tagRects = []; var tg = tags(sc, S, P);
    out += links(sc, P) + roleOver(sc, P) + tg;
    out += '<rect width="' + W + '" height="' + H + '" filter="' + url('grain') + '" opacity=".18" pointer-events="none"/><rect x="3" y="3" width="' + (W - 6) + '" height="' + (H - 6) + '" rx="13" fill="none" stroke="#A9BBC0" stroke-width="1.4" opacity=".55"/>';
    return out + '</svg>';
  }
  // 2026-12-10 사용자 "숫자식 표현을 바꿔": % 숫자 대신 말로(다섯 칸 평균 20% 기준 많음·보통·적음·없음)
  function AMT(v) { return v < 0.5 ? '없음' : v < 10 ? '적음' : v < 30 ? '보통' : '많음'; }
  function words(t) {
    return String(t || '').replace(/(이|가) (\d+(?:\.\d+)?)%로 가장 커요/g, '$1 가장 커요')
      .replace(/은 (\d+(?:\.\d+)?)%이고, /g, function (m, v) { var w = AMT(+v); return w === '많음' ? '은 넉넉한 편이고, ' : w === '보통' ? '은 보통이고, ' : '은 적은 편이고, '; })
      .replace(/(\d+(?:\.\d+)?)%/g, function (m, v) { return AMT(+v); });
  }
  function text(spec, opt) {
    var H_ = HS(); if (!H_) return null; var S = H_.summary(spec); if (!S) return null;
    S = { headline: words(S.headline), sub: words(S.sub), scenes: S.scenes };
    var sub = opt && opt.plain ? S.sub.replace(/\((비겁|식상|재성|관성|인성)\)/g, '').replace(/\((용신|희신)\)/g, '') : S.sub;   // 고객 화면: 명리 용어 괄호 빼기
    var sc = H_.scene(spec), keys = [];   // 그림 아래 '한눈에 읽기' 열쇠말(고객 화면에서 늘 보임)
    if (sc) { sc.parts.forEach(function (p, i) { if (!p.absent) keys.push(PART_KO[i] + ' = ' + EASY[i]); }); keys.push('물 = 재물');
      if (sc.parts.some(function (p) { return p.good && !p.absent; })) keys.push('금빛 별 = 꼭 필요한 기운');
      if (sc.parts.some(function (p) { return p.bad && !p.absent; })) keys.push('먹구름 = 부담이 되는 기운'); }
    return { headline: S.headline, sub: sub, scene: S.scenes[0] ? words(S.scenes[0].s) : '', keys: keys };
  }
  function legend(spec) {
    var H_ = HS(), sc = H_ && H_.scene(spec); if (!sc) return [];
    var L = [{ k: '기둥', t: '비겁(내 힘) — 개수와 굵기가 버티는 힘이에요.' }, { k: '창·물길', t: '식상(퍼내는 힘) — 냇물에서 물(재물)을 길어 오는 대나무 물길과 나를 드러내는 창이에요.' }, { k: '물독', t: '재성(모은 돈) — 크기와 물 높이가 모은 재물이에요. 비면 금이 가고, 넘치면 흘러넘쳐요.' }, { k: '담장·대문', t: '관성(지키는 틀) — 직장·책임·규칙이에요. 높을수록 단단하지만 갑갑해요.' }, { k: '지붕', t: '인성(채워 주는 힘) — 공부·도움·쉼이에요. 없으면 하늘이 열리고, 너무 무거우면 방이 어두워져요.' }, { k: '금빛', t: '이 사주에 필요한 기운(용신·희신)이 비추는 부분이에요. 바랜 먹빛은 넘치면 부담이 되는 부분이에요.' }];
    var IXK = H_.IX_KO || {};
    sc.ix.forEach(function (o) { L.push({ k: IXK[o.k] || o.k, t: ({ siksaengjae: '물길이 물독으로 곧장 이어져요.', jaesaenggwan: '물독 물이 담장 아래 해자로 흘러가요.', gwanin: '담장에서 지붕 처마로 버팀목이 올라가요.', salin: '돌 버팀벽이 지붕을 받쳐요.', sikjesal: '물이 담 밑을 따라 흐르며 다듬어요.', gyeongwan: '물길이 터져 튀고, 대문에 금이 가요.', paein: '지붕 홈통이 물길 밸브로 이어져요.', jaegeugin: '물독 물이 기단을 적셔요.', dosik: '무거운 지붕이 처져 방을 가려요.', honjap: '담이 두 겹으로 얽혀 있어요.', bigeopjaeng: '여러 기둥이 한 물독의 물을 나눠 가요.' })[o.k] + (o.s === 'weak' ? '(약하게)' : '') }); });
    return L;
  }

  var api = { VERSION: VERSION, CSS: CSS, svg: svg, text: text, legend: legend };
  G.MantraSajuHouseScene = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
