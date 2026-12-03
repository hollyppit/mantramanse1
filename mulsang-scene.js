/* 사주 물상 풍경(2026-12-03) — AI 이미지 없이 코드(SVG + CSS·SMIL 애니메이션)로 그리는 원국 물상 풍경.
   · 해석은 mulsang.js(엔진 값 명세: 네 기둥·오행 비율·조후·용희기구신·합충형)가 끝낸다. 이 파일은 그 명세를 '장면'으로 옮기기만 한다.
   · 그리는 규칙
       일간 = 주인공(가운데 앞, 가장 크게) · 나머지 천간 = 작은 물상(년 왼쪽 멀리, 월 뒤 가운데, 시 오른쪽 앞)
       월지 계절 = 하늘·땅 색과 빛 · 조후(온도·습도) = 눈·서리·아지랑이·안개·갈라진 땅
       오행 비율 = 배경 물상의 양(숲 그루 수·산 능선 높이·바위 수·강 폭·해 크기) · 없는 오행 = 점선 빈자리
       합 = 서로 끌려가는 움직임 + 이음선 위를 오가는 빛 · 충 = 흔들림 + 부딪히는 불꽃 · 형 = 점선 자주색 선·움츠림
       용신(없으면 희신) = 화면 오른쪽 밖에서 '들어오는' 연출(햇살·물줄기·새싹·흙더미·바위)
   · 화풍(2026-12-03 2판, 사용자 요청 '더 퀄리티 있게'): 하늘·물·빛 그라데이션, 멀수록 흐려지는 겹 능선, 원근 강(멀수록 좁게),
     물상마다 밝은 면·그늘 면·바닥 그림자, 해·등불 빛 번짐, 떠다니는 빛 알갱이, 종이 질감·가장자리 그늘.
   · 같은 명세 → 같은 그림(무작위 없음, 명세에서 만든 씨앗). 브라우저·node 공용. 외부 호출 없음.
   · 등장 연출(나타남·들어옴)은 .mss-live 일 때만 — 화면이 처음 보여 줄 때 붙이고 몇 초 뒤 뗀다. 그래서 복제·내보내기(첫 장면 고정)도 늘 완성된 그림.
   · 움직임 줄이기(prefers-reduced-motion)와 .mss-paused(화면 밖)에서는 멈춘 그림. 멈춘 그림도 최종 장면이 되도록 기본 위치 = 마지막 위치.
   · 사용: MantraMulsangScene.svg(spec, {uid}) · .legend(spec) · .text(spec) — spec 은 MantraMulsang.fromChart(M, ch) */
(function (G) {
  'use strict';
  /* 4판 화풍(2026-12-03, 사용자 요청 '더 퀄리티 있게'): 한국 채색 수묵 산수화 한 가지로 통일.
     한지 바탕·석록·석청·주사·황토 광물 안료색, 먹선 윤곽·준법(바위 결 붓질), 아래로 갈수록 안개에 녹는 겹 봉우리(삼원법),
     봉우리 사이를 흐르는 운무 띠, 붉은 해·흰 달, 청사초롱, 낙관(붉은 도장) 이름표, 합은 기운 띠(흐르는 빛), 충은 먹 튐. */
  var VERSION = 'mulsang-scene-20261203-30';
  var MM = G.MantraMulsang || (typeof require === 'function' ? (function () { try { return require('./mulsang.js'); } catch (e) { return null; } })() : null);
  var W = 640, H = 360, HZ = 196;
  var EL_KO = ['목', '화', '토', '금', '수'], EL_HJ = ['木', '火', '土', '金', '水'];
  var STEM_HJ = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'], BR_HJ = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var POS_KO = { year: '년', month: '월', day: '일', hour: '시' }, POS_PLAIN = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시' };   // opt.plain(고객 화면): 자리 이름을 쉬운 말로
  // 광물 안료(석록·주사·황토·먹·석청) — 어두움 → 밝음
  var C = { wood: ['#22392A', '#2E4D38', '#4F7A5A', '#9DB894'], fire: ['#7E2418', '#B8372A', '#D9774A', '#F2C58A'], earth: ['#4A3620', '#7A5A34', '#B48A4A', '#DCC394'], metal: ['#34322E', '#5E5B55', '#9A958B', '#DDD7CA'], water: ['#1F3F55', '#3E6E8E', '#7FA6BC', '#C9DCE1'] };
  var INK = '#2B2620', PAPER = '#F3EAD6', SEAL = '#B8372A';
  var EL_COL = ['#3F6B4A', '#B8372A', '#9A7136', '#5E5B55', '#3E6E8E'];
  var SERIF = "'Nanum Myeongjo','Noto Serif KR','AppleMyungjo','Batang',serif";
  // 계절(0봄 1여름 2가을 3겨울): 한지 위 하늘 위·아래, 겹 봉우리 3겹(멀리 → 가까이), 땅 위·아래, 빛 알갱이 색
  var SEASON = [
    { top: '#D7E3D6', bot: '#F5EDDA', ridge: ['#B7C7BA', '#87A391', '#557A62'], g1: '#E3E3C6', g2: '#BFCB9E', mote: '#FFF8E0', name: '봄' },
    { top: '#C9DEDD', bot: '#F6EBD3', ridge: ['#A9C1BA', '#759A87', '#456B53'], g1: '#D6DEB8', g2: '#A7BC8A', mote: '#FFFFF4', name: '여름' },
    { top: '#E3D8C2', bot: '#F4E4C6', ridge: ['#CBBCA2', '#A68F70', '#7A6446'], g1: '#E6D5AC', g2: '#C9AC78', mote: '#FFE8B8', name: '가을' },
    { top: '#B9C6D0', bot: '#F1F0EA', ridge: ['#A9B5BF', '#6F7F8C', '#3A4854'], g1: '#F6F5F0', g2: '#D5D6D2', mote: '#FFFFFF', name: '겨울' }];   // 겨울: 먹빛 짙은 산 몸 + 흰 눈 → 대비로 읽히게
  // 밤: 하늘만 남색으로 깊게, 땅·사물은 옅은 한 겹만(주인공이 묻히지 않게)
  var NIGHT = { top: '#141D33', bot: '#3B4865', mist: '#A9B6CE', veil: '#1C2742' };
  var LAYOUT = { year: { x: 92, y: 222, s: 0.46 }, month: { x: 208, y: 212, s: 0.52 }, day: { x: 330, y: 306, s: 1 }, hour: { x: 542, y: 270, s: 0.64 } };
  var SKY_Y = { year: 74, month: 56, day: 82, hour: 70 };
  var U = 'a', SK = 0;   // SK: 지금 장면의 계절(논 색)   // 지금 그리는 장면의 고유 접미사(그라데이션 id 충돌 방지)
  var id = function (n) { return 'mss' + U + n; }, url = function (n) { return 'url(#' + id(n) + ')'; };

  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ga = function (w) { w = String(w).replace(/\([^()]*\)\s*$/, ''); var c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var f1 = function (v) { return Math.round(v * 10) / 10; };
  var amtBand = function (v) { return v >= 40 ? 4 : v >= 25 ? 3 : v >= 10 ? 2 : v > 0 ? 1 : 0; };
  var pts = function (x, y, s, arr) { return arr.map(function (q) { return f1(x + q[0] * s) + ',' + f1(y + q[1] * s); }).join(' '); };
  var shadow = function (x, y, rx, op) { return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(rx * 0.22) + '" fill="' + INK + '" opacity="' + (op || 0.22) + '" filter="' + url('soft') + '"/>'; };
  function seeded(spec) {   // 명세에서 씨앗 → 같은 사주는 늘 같은 배치
    var n = 7; ['year', 'month', 'day', 'hour'].forEach(function (k, i) { var p = spec.pillars[k]; n = (n * 31 + (p ? p.s * 12 + p.b + 1 : 0) * (i + 3)) % 2147483647; });
    spec.ratio.forEach(function (v) { n = (n * 17 + v) % 2147483647; });
    return function () { n = (n * 48271) % 2147483647; return n / 2147483647; };
  }
  var isSky = function (st) { return st === 2 || st === 9; };   // 丙 태양 · 癸 비구름은 하늘에

  // ── 공통 그라데이션·필터 ──
  function defs(P) {
    var S = SEASON[P.seasonKey];
    var lg = function (n, c1, c2, o2, x2, y2) { return '<linearGradient id="' + id(n) + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 == null ? 1 : y2) + '"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"' + (o2 != null ? ' stop-opacity="' + o2 + '"' : '') + '/></linearGradient>'; };
    var rg = function (n, c, o0, o1) { return '<radialGradient id="' + id(n) + '"><stop offset="0" stop-color="' + c + '" stop-opacity="' + o0 + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="' + (o1 || 0) + '"/></radialGradient>'; };
    return '<defs>' + lg('sky', S.top, S.bot) + lg('ground', S.g1, S.g2) + lg('haze', '#FFFFFF', '#FFFFFF', 0) +
      lg('water', C.water[3], C.water[1]) + lg('waterD', C.water[2], C.water[0]) + lg('pine', C.wood[2], C.wood[0], null, 1, 0.3) + lg('rock', C.metal[3], C.metal[1], null, 0.6, 1) +
      lg('mount', C.earth[1], C.earth[3]) + lg('field1', C.wood[3], C.wood[2]) + lg('field2', C.earth[3], C.earth[2]) + lg('cloud', '#FFFDF7', '#E6DDCB') + lg('rainv', C.water[1], C.water[1], 0) +
      lg('gem', '#F3FBF4', '#7FB89A', null, 0.7, 1) + lg('sunc', '#D9573A', SEAL) + lg('lamp', '#F7D7A0', '#C2412E') + lg('bark', '#6E4630', '#3F2A1E', null, 1, 0) +
      '<linearGradient id="' + id('fgL') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + S.ridge[2] + '"/><stop offset="1" stop-color="' + INK + '" stop-opacity=".9"/></linearGradient>' +
      '<filter id="' + id('brush') + '" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="' + (5 + P.mainSt) + '" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="' + id('wash') + '" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
      '<linearGradient id="' + id('dawn') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A7FB8" stop-opacity=".25"/><stop offset="1" stop-color="#F7B7A3" stop-opacity=".45"/></linearGradient>' +
      '<linearGradient id="' + id('dusk') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5C4A8A" stop-opacity=".28"/><stop offset=".55" stop-color="#F59E6B" stop-opacity=".32"/><stop offset="1" stop-color="#7A3E2A" stop-opacity=".18"/></linearGradient>' +
      '<linearGradient id="' + id('night') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + NIGHT.top + '" stop-opacity=".94"/><stop offset=".7" stop-color="' + NIGHT.bot + '" stop-opacity=".78"/><stop offset="1" stop-color="' + NIGHT.bot + '" stop-opacity=".45"/></linearGradient>' +
      rg('glow', C.fire[3], 0.85) + rg('glowW', '#FFFFFF', 0.9) + rg('mote', S.mote, 1) + rg('moonlit', '#EEF2FA', 0.55) +
      '<radialGradient id="' + id('vig') + '" cx=".5" cy=".45" r=".78"><stop offset=".6" stop-color="#5A4428" stop-opacity="0"/><stop offset="1" stop-color="#5A4428" stop-opacity=".34"/></radialGradient>' +
      '<filter id="' + id('soft') + '" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="' + id('far') + '" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation=".9"/></filter>' +
      '<filter id="' + id('blur') + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>' +
      '<filter id="' + id('grain') + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="' + (3 + P.mainSt) + '" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .42  0 0 0 0 .34  0 0 0 0 .22  0 0 0 .6 0"/></filter>' +
      '<filter id="' + id('fiber') + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .5" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .3  0 0 0 .9 -.32"/></filter>' +
      '</defs>';
  }

  // ── 천간 물상 그림(바닥 기준점 x,y · 크기 s) ──
  function inkLine(d, w, op) { return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + f1(w) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + op + '"/>'; }
  function pine(x, y, s, snow, noShadow) {   // 먼 소나무: 먹 줄기 + 납작한 잎 뭉치 셋(산수화 점경)
    if (s >= 0.5) return grandPine(x, y, s, snow, noShadow);
    var h = 124 * s, out = noShadow ? '' : shadow(x + 6 * s, y, 40 * s);   // 줄기를 줄여 우산·막대 사탕처럼 길쭉해 보이지 않게
    var ln = ((Math.round(x) * 7) % 11 - 5) / 5, tx = x + ln * 16 * s;   // 그루마다 다른 기울기(자리에서 정해짐)
    out += inkLine('M' + f1(x) + ' ' + f1(y) + ' C' + f1(x + ln * 2 * s) + ' ' + f1(y - h * 0.35) + ' ' + f1(x - ln * 10 * s) + ' ' + f1(y - h * 0.6) + ' ' + f1(tx) + ' ' + f1(y - h * 0.92), 4.2 * s, 0.85);
    [[0.34, 42, -16], [0.58, 36, 14], [0.84, 30, 0]].forEach(function (c, i) {   // 엇갈린 잎 뭉치: 가지 → 세 덩이 겹친 솔잎 구름
      var cy = y - h * c[0], rw = c[1] * s, cx = x + (c[2] + ln * 12 * c[0]) * s;
      if (i < 2) out += inkLine('M' + f1(x + ln * 6 * s * c[0]) + ' ' + f1(cy + 4 * s) + ' Q' + f1((x + cx) / 2) + ' ' + f1(cy + 6 * s) + ' ' + f1(cx) + ' ' + f1(cy + 2 * s), 2 * s, 0.7);
      var tier = [[-1.05, 0.1], [-0.8, -0.1], [-0.5, -0.08], [-0.3, -0.24], [0, -0.18], [0.25, -0.28], [0.55, -0.14], [0.85, -0.16], [1.08, 0.06], [0.5, 0.16], [-0.5, 0.16]];   // 납작 원반 대신 울퉁불퉁한 윗선의 평평한 잎층
      out += '<path d="' + smooth(cx, cy + 2.5 * s, rw * 0.9, tier) + '" fill="' + C.wood[0] + '"/><path d="' + smooth(cx - 1.5 * s, cy, rw * 0.84, tier) + '" fill="' + C.wood[1] + '"/>' +
        '<path d="' + smooth(cx - 2.5 * s, cy - rw * 0.04, rw * 0.55, tier) + '" fill="' + C.wood[3] + '" opacity=".2"/>' +
        (snow ? '<path d="' + smooth(cx - 1.5 * s, cy - rw * 0.02, rw * 0.84, [[-1.05, 0.02], [-0.8, -0.12], [-0.5, -0.1], [-0.3, -0.26], [0, -0.2], [0.25, -0.3], [0.55, -0.16], [0.85, -0.18], [1.08, 0], [0.4, -0.06], [-0.4, -0.06]]) + '" fill="#FBF9F4"/>' : '');
    });
    return out;
  }
  function grandPine(x, y, s, snow, noShadow) {   // 한국 소나무: 붉은 껍질의 굽은 줄기(먹 윤곽) + 층층이 퍼진 잎 뭉치(아래 먹선)
    var out = noShadow ? '' : shadow(x + 10 * s, y, 58 * s), h = 160 * s;
    var P = function (dx, k) { return f1(x + dx * s) + ' ' + f1(y - h * k); };   // 줄기: 밑동이 벌어지고 두 번 굽어 오르며 가늘어짐
    var trunk = 'M' + P(-17, 0) + ' Q' + P(-9, 0.04) + ' ' + P(-9, 0.14) + ' C' + P(-4, 0.34) + ' ' + P(-26, 0.5) + ' ' + P(-14, 0.66) + ' C' + P(-6, 0.78) + ' ' + P(2, 0.86) + ' ' + P(-3, 0.95) +
      ' L' + P(3, 0.94) + ' C' + P(7, 0.84) + ' ' + P(-1, 0.76) + ' ' + P(-6, 0.66) + ' C' + P(-16, 0.5) + ' ' + P(6, 0.34) + ' ' + P(8, 0.14) + ' Q' + P(9, 0.04) + ' ' + P(18, 0) + ' Z';
    var spine = function (k) { var t = Math.min(1, k / 0.95); return x + s * (k < 0.14 ? 0 : k < 0.66 ? -0.5 - 10 * Math.sin((k - 0.14) / 0.52 * Math.PI) : -10 + (k - 0.66) * 28); };   // 줄기 가운데 x
    var limbs = '', clumps = [[-58, 0.58, 36], [50, 0.72, 38], [-6, 0.97, 42], [-40, 0.8, 30], [26, 0.89, 32], [10, 0.6, 26]];
    clumps.forEach(function (c) { var sx = spine(c[1] - 0.08), sy = y - h * (c[1] - 0.08), ex = x + c[0] * s * 0.8, ey = y - h * c[1] + 6 * s;   // 잎 뭉치마다 가지
      limbs += '<path d="M' + f1(sx - 3 * s) + ' ' + f1(sy + 4 * s) + ' Q' + f1((sx + ex) / 2) + ' ' + f1(Math.min(sy, ey) - 10 * s) + ' ' + f1(ex) + ' ' + f1(ey) + ' Q' + f1((sx + ex) / 2) + ' ' + f1(Math.min(sy, ey) - 4 * s) + ' ' + f1(sx + 3 * s) + ' ' + f1(sy - 3 * s) + ' Z" fill="' + C.earth[0] + '" stroke="' + INK + '" stroke-width="' + f1(1 * s) + '" stroke-linejoin="round"/>'; });
    out += limbs + '<path d="' + trunk + '" fill="' + url('bark') + '" stroke="' + INK + '" stroke-width="' + f1(1.7 * s) + '" stroke-linejoin="round"/>';
    for (var k = 0.06; k < 0.9; k += 0.045) {   // 거북등 껍질: 어긋나게 쌓인 비늘 조각 + 오른쪽 그늘
      var cx0 = spine(k), row = Math.round(k / 0.045) % 2, wd = (k < 0.14 ? 13 : 8 - k * 4) * s;
      out += '<path d="M' + f1(cx0 - wd * 0.7 + row * 3 * s) + ' ' + f1(y - h * k) + ' l' + f1(wd * 0.5) + ' ' + f1(-2.2 * s) + ' l' + f1(wd * 0.45) + ' ' + f1(1.2 * s) + '" fill="none" stroke="' + INK + '" stroke-width="' + f1(0.9 * s) + '" stroke-linecap="round" opacity=".55"/>' +
        '<path d="M' + f1(cx0 + wd * 0.35) + ' ' + f1(y - h * k) + ' l' + f1(wd * 0.45) + ' 0" stroke="' + INK + '" stroke-width="' + f1(3 * s) + '" stroke-linecap="round" opacity=".18"/>';
    }
    var blob = [[-1.15, 0.14], [-1, -0.06], [-0.78, -0.2], [-0.52, -0.16], [-0.32, -0.32], [-0.04, -0.26], [0.22, -0.36], [0.52, -0.22], [0.78, -0.26], [1.05, -0.06], [1.18, 0.12], [0.6, 0.22], [0, 0.2], [-0.6, 0.22]];
    clumps.forEach(function (c, ci) {   // 잎 뭉치: 넓고 평평한 층(울퉁불퉁한 윗선) + 진한 아래 + 밝은 윗결 + 부채꼴 솔잎
      var cx = x + c[0] * s, cy = y - h * c[1], rw = c[2] * s;
      out += '<path d="' + smooth(cx, cy + 3 * s, rw, blob) + '" fill="' + C.wood[0] + '"/><path d="' + smooth(cx - 2 * s, cy, rw * 0.95, blob) + '" fill="' + url('pine') + '"/>' +
        '<path d="' + smooth(cx - 3 * s, cy - rw * 0.08, rw * 0.72, blob) + '" fill="' + C.wood[3] + '" opacity=".22"/>' +
        inkLine('M' + f1(cx - rw * 1.1) + ' ' + f1(cy + rw * 0.16) + ' Q' + f1(cx) + ' ' + f1(cy + rw * 0.34) + ' ' + f1(cx + rw * 1.12) + ' ' + f1(cy + rw * 0.14), 1.3 * s, 0.6);
      var nf = Math.max(5, Math.round(rw / (5 * s)));
      for (var n = 0; n < nf; n++) {
        var t = (n + 0.5) / nf, fx = cx + (t * 2 - 1) * rw * 0.95, fy = cy - rw * (0.2 - Math.abs(t - 0.5) * 0.18) + ((n * 7 + ci) % 3) * 2.4 * s, fan = '';
        for (var q = -2; q <= 2; q++) { var an = -Math.PI / 2 + q * 0.42, L = (5.5 + (q % 2 ? 0 : 1.5)) * s; fan += 'M' + f1(fx) + ' ' + f1(fy) + ' l' + f1(Math.cos(an) * L) + ' ' + f1(Math.sin(an) * L) + ' '; }
        out += '<path d="' + fan + '" stroke="' + (n % 3 === 1 ? C.wood[3] : C.wood[0]) + '" stroke-width="' + f1(0.8 * s) + '" stroke-linecap="round" fill="none" opacity="' + (n % 3 === 1 ? 0.7 : 0.6) + '"/>';
      }
      if (snow) out += '<path d="' + smooth(cx - 2 * s, cy - rw * 0.02, rw * 0.95, [[-1.05, 0.02], [-0.8, -0.22], [-0.52, -0.18], [-0.32, -0.34], [-0.04, -0.28], [0.22, -0.38], [0.52, -0.24], [0.8, -0.28], [1.08, -0.02], [0.78, -0.1], [0.45, -0.06], [0.12, -0.15], [-0.22, -0.08], [-0.6, -0.11]]) + '" fill="#FBF9F4" opacity=".93"/>' +
        inkLine('M' + f1(cx - rw * 0.55) + ' ' + f1(cy - rw * 0.11) + ' q' + f1(rw * 0.3) + ' ' + f1(rw * 0.06) + ' ' + f1(rw * 0.6) + ' ' + f1(-rw * 0.04), 0.7 * s, 0.25);   // 눈: 잎층 윗선을 따라 쌓인 한 줄
    });
    return out;
  }
  function smooth(x, y, s, arr) {   // 꼭짓점 → 중점을 잇는 부드러운 닫힌 곡선(붓으로 그린 바위 윤곽)
    var P = arr.map(function (q) { return [x + q[0] * s, y + q[1] * s]; }), n = P.length, m = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    var st = m(P[n - 1], P[0]), d = 'M' + f1(st[0]) + ' ' + f1(st[1]);
    for (var i = 0; i < n; i++) { var c = P[i], e = m(P[i], P[(i + 1) % n]); d += ' Q' + f1(c[0]) + ' ' + f1(c[1]) + ' ' + f1(e[0]) + ' ' + f1(e[1]); }
    return d + ' Z';
  }
  function moss(x, y, s, arr) {   // 태점: 바위 머리에 찍는 먹점 + 옅은 이끼 초록
    return arr.map(function (q, i) { var cx = f1(x + q[0] * s), cy = f1(y + q[1] * s); return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + f1((i % 2 ? 2.2 : 3) * s) + '" ry="' + f1(1.5 * s) + '" fill="' + (i % 3 ? INK : C.wood[1]) + '" opacity="' + (i % 3 ? 0.62 : 0.5) + '" transform="rotate(' + (i % 2 ? -14 : 10) + ' ' + cx + ' ' + cy + ')"/>'; }).join('');
  }
  function rock(x, y, s, arr, lit, dark, cun, dots) {   // 괴석: 둥근 윤곽 + 밝은 면 + 그늘 면 + 준법 + 태점
    return '<g filter="' + url('brush') + '"><path d="' + smooth(x, y, s, arr) + '" fill="' + url('rock') + '" stroke="' + INK + '" stroke-width="' + f1(1.7 * s) + '" stroke-linejoin="round"/>' +
      '<path d="' + smooth(x, y, s, lit) + '" fill="' + C.metal[3] + '" opacity=".62"/><path d="' + smooth(x, y, s, dark) + '" fill="' + INK + '" opacity=".26"/>' +
      inkLine(cun.map(function (c) { return 'M' + f1(x + c[0] * s) + ' ' + f1(y + c[1] * s) + ' q' + f1(c[2] * 0.4 * s) + ' ' + f1(c[3] * 0.5 * s) + ' ' + f1(c[2] * s) + ' ' + f1(c[3] * s); }).join(' '), 1.15 * s, 0.5) + '</g>' + moss(x, y, s, dots);
  }
  function vine(x, y, s) {   // 乙: 괴석을 타고 오르는 두 줄기 넝쿨 + 늘어진 덩굴손 + 들꽃
    var out = shadow(x + 4 * s, y, 60 * s) + rock(x, y, s, [[-56, 0], [-54, -18], [-46, -28], [-42, -46], [-26, -54], [-14, -66], [2, -58], [18, -66], [34, -56], [42, -40], [52, -32], [58, 0]], [[-30, -50], [-6, -58], [16, -54], [4, -30], [-22, -30]], [[30, -50], [50, -26], [52, 0], [18, 0], [16, -28]],
      [[-40, -30, 3, 16], [-26, -48, 4, 18], [36, -40, -3, 18], [44, -20, -2, 14], [-8, -20, 2, 12]], [[-34, -52], [-26, -56], [-4, -60], [6, -61], [26, -55], [40, -46]]);
    var vin = function (d, w, col) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + f1(w * s) + '" stroke-linecap="round"/>'; };
    out += vin('M' + f1(x - 36 * s) + ' ' + f1(y) + ' C' + f1(x - 56 * s) + ' ' + f1(y - 40 * s) + ' ' + f1(x - 22 * s) + ' ' + f1(y - 84 * s) + ' ' + f1(x + 4 * s) + ' ' + f1(y - 66 * s) + ' S' + f1(x + 42 * s) + ' ' + f1(y - 34 * s) + ' ' + f1(x + 54 * s) + ' ' + f1(y - 4 * s), 3.4, C.wood[0]) +
      vin('M' + f1(x + 30 * s) + ' ' + f1(y) + ' C' + f1(x + 20 * s) + ' ' + f1(y - 30 * s) + ' ' + f1(x - 4 * s) + ' ' + f1(y - 44 * s) + ' ' + f1(x - 20 * s) + ' ' + f1(y - 60 * s), 2.2, C.wood[1]) +
      vin('M' + f1(x + 48 * s) + ' ' + f1(y - 28 * s) + ' q' + f1(12 * s) + ' ' + f1(6 * s) + ' ' + f1(8 * s) + ' ' + f1(22 * s) + ' q' + f1(-3 * s) + ' ' + f1(8 * s) + ' ' + f1(4 * s) + ' ' + f1(12 * s), 1.2, C.wood[1]) +
      vin('M' + f1(x - 50 * s) + ' ' + f1(y - 30 * s) + ' q' + f1(-10 * s) + ' ' + f1(8 * s) + ' ' + f1(-6 * s) + ' ' + f1(20 * s) + ' q' + f1(3 * s) + ' ' + f1(6 * s) + ' ' + f1(-2 * s) + ' ' + f1(10 * s), 1.2, C.wood[1]);
    var lv = [[-44, -22, -40], [-50, -40, 10], [-36, -60, 20], [-20, -80, -30], [-4, -76, 50], [4, -68, 40], [18, -56, -20], [30, -46, 25], [40, -30, 30], [50, -14, -40], [-12, -50, -10], [6, -40, 30], [22, -18, -30], [-28, -70, 70], [56, -20, 60], [-56, -14, -20]];
    lv.forEach(function (l, i) { var cx = f1(x + l[0] * s), cy = f1(y + l[1] * s), k = 1 + (i % 3) * 0.18; out += '<path d="M' + cx + ' ' + cy + ' q' + f1(6 * s * k) + ' ' + f1(-8 * s * k) + ' ' + f1(16 * s * k) + ' 0 q' + f1(-9 * s * k) + ' ' + f1(8 * s * k) + ' ' + f1(-16 * s * k) + ' 0 Z" fill="' + C.wood[i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1] + '" stroke="' + C.wood[0] + '" stroke-width="' + f1(0.6 * s) + '" transform="rotate(' + l[2] + ' ' + cx + ' ' + cy + ')"/><path d="M' + cx + ' ' + cy + ' l' + f1(13 * s * k) + ' 0" stroke="' + C.wood[0] + '" stroke-width="' + f1(0.45 * s) + '" opacity=".6" transform="rotate(' + l[2] + ' ' + cx + ' ' + cy + ')"/>'; });
    [[-28, -72, '#D9708F'], [12, -76, '#E8B84E'], [32, -46, '#E7A3B8'], [-46, -44, '#E8B84E'], [46, -22, '#D9708F'], [-8, -36, '#F2EEE4'], [24, -16, '#E8B84E']].forEach(function (f, j) {
      var cx = x + f[0] * s, cy = y + f[1] * s, r = (j % 2 ? 3 : 3.8) * s;
      for (var k = 0; k < 5; k++) { var an = k * Math.PI * 0.4 + j; out += '<ellipse cx="' + f1(cx + Math.cos(an) * r) + '" cy="' + f1(cy + Math.sin(an) * r) + '" rx="' + f1(r * 0.9) + '" ry="' + f1(r * 0.62) + '" fill="' + f[2] + '" stroke="' + INK + '" stroke-width="' + f1(0.3 * s) + '" stroke-opacity=".35" transform="rotate(' + f1(an * 57.3) + ' ' + f1(cx + Math.cos(an) * r) + ' ' + f1(cy + Math.sin(an) * r) + ')"/>'; }
      out += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(r * 0.55) + '" fill="#F6D36B"/><circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(r * 0.22) + '" fill="' + C.fire[0] + '" opacity=".6"/>';
    });
    return out;
  }
  function sun(x, y, s, cls) {   // 붉은 해(일월오봉도의 해처럼): 번지는 볕 + 주사 원 + 천천히 도는 옅은 햇무리
    var r = 26 * s;
    return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 3.4) + '" fill="' + url('glow') + '" opacity=".7"/>' +
      '<g class="' + (cls || 'mss-spin') + '"><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 1.45) + '" fill="none" stroke="' + C.fire[3] + '" stroke-width="' + f1(2.4 * s) + '" stroke-dasharray="' + f1(3 * s) + ' ' + f1(7 * s) + '" stroke-linecap="round" opacity=".75"/></g>' +
      '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 1.08) + '" fill="' + C.fire[3] + '" opacity=".45" filter="' + url('wash') + '"/>' +
      '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="' + url('sunc') + '"/><circle cx="' + f1(x - r * 0.28) + '" cy="' + f1(y - r * 0.3) + '" r="' + f1(r * 0.4) + '" fill="#FFE3C0" opacity=".3"/>';
  }
  function bigSun(x, y, s) {   // 丙 주인공 해: 천천히 도는 붓 빛살 + 해 + 해 아랫자락을 지나는 상서로운 구름 띠
    var r = 26 * s * 1.1, rays = '';
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2, a1 = a - 0.07, a2 = a + 0.07, r0 = r * 1.3, r1 = r * (i % 2 ? 1.85 : 2.35);
      rays += 'M' + f1(x + Math.cos(a1) * r0) + ' ' + f1(y + Math.sin(a1) * r0) + ' L' + f1(x + Math.cos(a) * r1) + ' ' + f1(y + Math.sin(a) * r1) + ' L' + f1(x + Math.cos(a2) * r0) + ' ' + f1(y + Math.sin(a2) * r0) + ' Z ';
    }
    var band = function (cx, cy, w, op) { return '<path d="' + smooth(cx, cy, w, [[-1, 0.04], [-0.75, -0.1], [-0.45, -0.06], [-0.2, -0.16], [0.15, -0.1], [0.45, -0.17], [0.8, -0.07], [1, 0.03], [0.5, 0.09], [-0.5, 0.09]]) + '" fill="#FBF6EA" opacity="' + op + '" stroke="' + INK + '" stroke-width="' + f1(0.9 * s) + '" stroke-opacity=".28"/>'; };
    return '<g class="mss-spin"><path d="' + rays + '" fill="' + C.fire[3] + '" opacity=".42"/></g>' + sun(x, y, s * 1.1) +
      '<g>' + band(x - r * 0.35, y + r * 0.62, r * 1.5, 0.88) + band(x + r * 0.9, y + r * 0.95, r * 1.05, 0.75) + '</g>';
  }
  function lantern(x, y, s) {   // 丁 청사초롱: 푸른 위아래 단 + 붉은 몸, 안에서 깜박이는 불
    var h = 120 * s, lx = x + 26 * s, ly = y - h + 34 * s;
    return shadow(x, y, 20 * s) + '<ellipse cx="' + f1(lx) + '" cy="' + f1(y) + '" rx="' + f1(46 * s) + '" ry="' + f1(10 * s) + '" fill="' + url('glow') + '" opacity=".7"/>' +
      inkLine('M' + f1(x) + ' ' + f1(y) + ' L' + f1(x) + ' ' + f1(y - h) + ' Q' + f1(x + 14 * s) + ' ' + f1(y - h - 6 * s) + ' ' + f1(lx) + ' ' + f1(y - h + 2 * s) + ' L' + f1(lx) + ' ' + f1(ly - 20 * s), 4.4 * s, 0.9) +
      '<circle class="mss-glow" cx="' + f1(lx) + '" cy="' + f1(ly) + '" r="' + f1(50 * s) + '" fill="' + url('glow') + '"/>' +
      '<path d="M' + f1(lx - 13 * s) + ' ' + f1(ly - 12 * s) + ' Q' + f1(lx - 19 * s) + ' ' + f1(ly) + ' ' + f1(lx - 13 * s) + ' ' + f1(ly + 12 * s) + ' L' + f1(lx + 13 * s) + ' ' + f1(ly + 12 * s) + ' Q' + f1(lx + 19 * s) + ' ' + f1(ly) + ' ' + f1(lx + 13 * s) + ' ' + f1(ly - 12 * s) + ' Z" fill="' + url('lamp') + '" stroke="' + INK + '" stroke-width="' + f1(1 * s) + '"/>' +
      '<rect x="' + f1(lx - 14 * s) + '" y="' + f1(ly - 20 * s) + '" width="' + f1(28 * s) + '" height="' + f1(8 * s) + '" rx="' + f1(2 * s) + '" fill="#2F4D7A" stroke="' + INK + '" stroke-width="' + f1(0.8 * s) + '"/>' +
      '<rect x="' + f1(lx - 14 * s) + '" y="' + f1(ly + 12 * s) + '" width="' + f1(28 * s) + '" height="' + f1(8 * s) + '" rx="' + f1(2 * s) + '" fill="#2F4D7A" stroke="' + INK + '" stroke-width="' + f1(0.8 * s) + '"/>' +
      '<path d="M' + f1(lx) + ' ' + f1(ly + 20 * s) + ' l0 ' + f1(10 * s) + ' M' + f1(lx - 3 * s) + ' ' + f1(ly + 30 * s) + ' l' + f1(3 * s) + ' ' + f1(8 * s) + ' l' + f1(3 * s) + ' ' + f1(-8 * s) + '" stroke="' + SEAL + '" stroke-width="' + f1(1.6 * s) + '" fill="none"/>' +
      '<ellipse class="mss-flicker" cx="' + f1(lx) + '" cy="' + f1(ly + 1 * s) + '" rx="' + f1(5 * s) + '" ry="' + f1(8 * s) + '" fill="#FFF3D0"/>';
  }
  function stoneLantern(x, y, s) {   // 丁 주인공: 석등 — 연꽃 받침·기둥·불창에서 새는 불빛·휘어 오른 지붕돌·보주
    var P = function (arr) { return arr.map(function (q) { return f1(x + q[0] * s) + ',' + f1(y + q[1] * s); }).join(' '); };
    var stone = function (pts) { return '<polygon points="' + P(pts) + '" fill="' + url('rock') + '" stroke="' + INK + '" stroke-width="' + f1(1.4 * s) + '" stroke-linejoin="round"/>'; };
    var out = shadow(x + 4 * s, y, 52 * s) + '<circle cx="' + f1(x) + '" cy="' + f1(y - 72 * s) + '" r="' + f1(70 * s) + '" fill="' + url('glow') + '" opacity=".75"/>' +
      '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(60 * s) + '" ry="' + f1(12 * s) + '" fill="' + url('glow') + '" opacity=".6"/><g filter="' + url('brush') + '">' +
      stone([[-40, 0], [-36, -8], [36, -8], [40, 0]]) + stone([[-30, -8], [-24, -16], [24, -16], [30, -8]]) +   // 바닥돌 두 단
      inkLine([-20, -6, 0, 6, 20].map(function (k) { return 'M' + f1(x + (k - 6) * s) + ' ' + f1(y - 9 * s) + ' q' + f1(6 * s) + ' ' + f1(-8 * s) + ' ' + f1(12 * s) + ' 0'; }).join(' '), 0.9 * s, 0.5) +   // 아래 연꽃잎
      stone([[-8, -16], [-6.5, -50], [6.5, -50], [8, -16]]) + '<path d="M' + f1(x - 3 * s) + ' ' + f1(y - 18 * s) + ' L' + f1(x - 2.4 * s) + ' ' + f1(y - 48 * s) + '" stroke="' + C.metal[3] + '" stroke-width="' + f1(1.6 * s) + '" opacity=".6"/>' +   // 기둥
      stone([[-24, -50], [-20, -58], [20, -58], [24, -50]]) + inkLine([-14, 0, 14].map(function (k) { return 'M' + f1(x + (k - 6) * s) + ' ' + f1(y - 52 * s) + ' q' + f1(6 * s) + ' ' + f1(6 * s) + ' ' + f1(12 * s) + ' 0'; }).join(' '), 0.9 * s, 0.5) +   // 위 연꽃잎(받침)
      stone([[-16, -58], [-16, -88], [16, -88], [16, -58]]) + '</g>' +   // 불집
      '<rect x="' + f1(x - 7 * s) + '" y="' + f1(y - 83 * s) + '" width="' + f1(14 * s) + '" height="' + f1(20 * s) + '" rx="' + f1(1.5 * s) + '" fill="' + C.fire[3] + '" stroke="' + INK + '" stroke-width="' + f1(1 * s) + '"/>' +
      '<rect class="mss-flicker" x="' + f1(x - 5 * s) + '" y="' + f1(y - 81 * s) + '" width="' + f1(10 * s) + '" height="' + f1(16 * s) + '" fill="#FFF3D0"/><ellipse class="mss-flicker" cx="' + f1(x) + '" cy="' + f1(y - 72 * s) + '" rx="' + f1(2.6 * s) + '" ry="' + f1(5 * s) + '" fill="' + C.fire[2] + '"/>' +
      '<path d="M' + f1(x - 16 * s) + ' ' + f1(y - 73 * s) + ' l' + f1(-5 * s) + ' 0 M' + f1(x + 16 * s) + ' ' + f1(y - 73 * s) + ' l' + f1(5 * s) + ' 0" stroke="' + C.fire[3] + '" stroke-width="' + f1(2 * s) + '" opacity=".7"/>' +
      '<g filter="' + url('brush') + '"><path d="M' + f1(x - 38 * s) + ' ' + f1(y - 86 * s) + ' Q' + f1(x - 30 * s) + ' ' + f1(y - 90 * s) + ' ' + f1(x - 22 * s) + ' ' + f1(y - 92 * s) + ' Q' + f1(x - 8 * s) + ' ' + f1(y - 104 * s) + ' ' + f1(x) + ' ' + f1(y - 108 * s) + ' Q' + f1(x + 8 * s) + ' ' + f1(y - 104 * s) + ' ' + f1(x + 22 * s) + ' ' + f1(y - 92 * s) + ' Q' + f1(x + 30 * s) + ' ' + f1(y - 90 * s) + ' ' + f1(x + 38 * s) + ' ' + f1(y - 86 * s) + ' Q' + f1(x + 26 * s) + ' ' + f1(y - 87 * s) + ' ' + f1(x + 20 * s) + ' ' + f1(y - 88 * s) + ' L' + f1(x - 20 * s) + ' ' + f1(y - 88 * s) + ' Q' + f1(x - 26 * s) + ' ' + f1(y - 87 * s) + ' ' + f1(x - 38 * s) + ' ' + f1(y - 86 * s) + ' Z" fill="' + url('rock') + '" stroke="' + INK + '" stroke-width="' + f1(1.5 * s) + '" stroke-linejoin="round"/>' +   // 지붕돌(끝이 들린 처마)
      '<path d="M' + f1(x - 20 * s) + ' ' + f1(y - 93 * s) + ' Q' + f1(x) + ' ' + f1(y - 104 * s) + ' ' + f1(x + 20 * s) + ' ' + f1(y - 93 * s) + '" stroke="' + INK + '" stroke-width="' + f1(0.8 * s) + '" fill="none" opacity=".45"/>' +
      '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 110 * s) + '" rx="' + f1(5 * s) + '" ry="' + f1(3 * s) + '" fill="' + url('rock') + '" stroke="' + INK + '" stroke-width="' + f1(1 * s) + '"/><path d="M' + f1(x - 3.4 * s) + ' ' + f1(y - 113 * s) + ' Q' + f1(x) + ' ' + f1(y - 124 * s) + ' ' + f1(x + 3.4 * s) + ' ' + f1(y - 113 * s) + ' Z" fill="' + url('rock') + '" stroke="' + INK + '" stroke-width="' + f1(1 * s) + '"/></g>' +   // 보주
      moss(x, y, s, [[-30, -10], [26, -10], [-18, -90], [16, -91], [-8, -52]]);
    return out;
  }
  function mountain(x, y, s, snow) {   // 戊 큰 산: 봉우리 셋, 먹 윤곽, 황토 → 안개로 옅어지는 몸, 그늘 면, 준법 붓질, 산허리 운무
    var h = 150 * s, w = 150 * s, P_ = function (q) { return f1(x + q[0] * w) + ' ' + f1(y - q[1] * h); };
    var top = 'M' + P_([-1, 0]) + ' C' + P_([-0.8, 0.18]) + ' ' + P_([-0.62, 0.5]) + ' ' + P_([-0.48, 0.58]) + ' C' + P_([-0.4, 0.62]) + ' ' + P_([-0.3, 0.6]) + ' ' + P_([-0.22, 0.72]) + ' C' + P_([-0.14, 0.86]) + ' ' + P_([-0.08, 1]) + ' ' + P_([0, 1]) + ' C' + P_([0.06, 1]) + ' ' + P_([0.1, 0.9]) + ' ' + P_([0.16, 0.82]) + ' C' + P_([0.22, 0.74]) + ' ' + P_([0.28, 0.76]) + ' ' + P_([0.36, 0.76]) + ' C' + P_([0.5, 0.6]) + ' ' + P_([0.72, 0.3]) + ' ' + P_([1, 0]);
    var shade = 'M' + P_([0, 1]) + ' C' + P_([0.06, 1]) + ' ' + P_([0.1, 0.9]) + ' ' + P_([0.16, 0.82]) + ' C' + P_([0.22, 0.74]) + ' ' + P_([0.28, 0.76]) + ' ' + P_([0.36, 0.76]) + ' C' + P_([0.5, 0.6]) + ' ' + P_([0.72, 0.3]) + ' ' + P_([1, 0]) + ' L' + P_([0.14, 0]) + ' C' + P_([0.1, 0.3]) + ' ' + P_([0.04, 0.62]) + ' ' + P_([0, 1]) + ' Z';
    var out = shadow(x + 12 * s, y, w * 0.95, 0.16) + '<g filter="' + url('brush') + '"><path d="' + top + ' Z" fill="' + url('mount') + '"/><path d="' + shade + '" fill="' + INK + '" opacity=".26"/>' + inkLine(top, 2.4 * s, 0.75) + '</g>';
    for (var k = 0; k < 16; k++) {   // 준법: 봉우리에서 흘러내리는 짧은 붓질
      var qx = -0.7 + k * 0.09, qy = Math.max(0.08, (1 - Math.abs(qx) * 1.05) * 0.85 - (k % 3) * 0.12);
      out += inkLine('M' + P_([qx, qy]) + ' q' + f1(-3 * s * (qx < 0 ? 1 : -1)) + ' ' + f1(10 * s) + ' ' + f1(-1 * s) + ' ' + f1(20 * s + (k % 4) * 4 * s), (1 + (k % 2) * 0.6) * s, qx < 0.05 ? 0.28 : 0.42);
    }
    if (snow) out += '<path d="M' + P_([-0.2, 0.76]) + ' C' + P_([-0.12, 0.88]) + ' ' + P_([-0.06, 1]) + ' ' + P_([0, 1]) + ' C' + P_([0.06, 1]) + ' ' + P_([0.1, 0.9]) + ' ' + P_([0.16, 0.82]) + ' L' + P_([0.06, 0.84]) + ' L' + P_([0, 0.78]) + ' L' + P_([-0.08, 0.82]) + ' Z" fill="#FBF9F4"/>';
    [[-0.62, 0.24], [-0.5, 0.14], [-0.3, 0.52], [0.55, 0.16], [0.68, 0.08], [0.26, 0.62]].forEach(function (q) { out += pine(x + q[0] * w, y - q[1] * h, 0.1 * s, snow, true); });
    out += '<ellipse class="mss-mist" cx="' + f1(x - w * 0.5) + '" cy="' + f1(y - h * 0.3) + '" rx="' + f1(w * 0.38) + '" ry="' + f1(9 * s) + '" fill="#FFFDF7" opacity=".55" filter="' + url('soft') + '"/>' +   // 산허리 운무: 끊긴 두 자락(가운데 봉우리는 또렷이)
      '<ellipse class="mss-mist mss-d2" cx="' + f1(x + w * 0.58) + '" cy="' + f1(y - h * 0.42) + '" rx="' + f1(w * 0.3) + '" ry="' + f1(8 * s) + '" fill="#FFFDF7" opacity=".5" filter="' + url('soft') + '"/>';
    return out + '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 4 * s) + '" rx="' + f1(w * 1.05) + '" ry="' + f1(14 * s) + '" fill="#FFFDF7" opacity=".55" filter="' + url('soft') + '"/>';
  }
  function field(x, y, s) {   // 己 다랭이 논: 비탈을 따라 굽이치는 논배미(위 면) + 흙 두렁(앞 벽) — 계절 따라 물 댄 논·푸른 벼·누런 벼·눈 덮인 논
    var rows = 5, out = shadow(x, y + 3 * s, 128 * s, 0.14), sk = SK;
    var face = [['#A6C8D2', '#A9C69A'], ['#8DB373', '#7AA563'], ['#E0BE62', '#CFA347'], ['#FAF8F3', '#F7F5EF']][sk];
    for (var i = rows - 1; i >= 0; i--) {
      var yy = y - i * 15.5 * s, ww = (132 - i * 21 + ((i * 7) % 5 - 2) * 4) * s, cx = x + (i % 2 ? 7 : -6) * s * (0.4 + i * 0.35), dep = (10.5 + (i % 2) * 2) * s;
      var L = cx - ww, R = cx + ww, sag = (5 + (i % 3) * 2) * s;
      var front = 'M' + f1(L) + ' ' + f1(yy) + ' C' + f1(L + ww * 0.4) + ' ' + f1(yy + sag) + ' ' + f1(R - ww * 0.5) + ' ' + f1(yy + sag * 0.6) + ' ' + f1(R) + ' ' + f1(yy);
      var back = 'C' + f1(R - ww * 0.12) + ' ' + f1(yy - dep * 0.9) + ' ' + f1(cx + ww * 0.3) + ' ' + f1(yy - dep - sag * 0.4) + ' ' + f1(cx) + ' ' + f1(yy - dep - sag * 0.3) + ' S' + f1(L + ww * 0.1) + ' ' + f1(yy - dep * 0.8) + ' ' + f1(L) + ' ' + f1(yy);
      var water = sk === 0 && i % 2 === 0;
      out += '<path d="' + front + ' ' + back + ' Z" fill="' + (water ? face[0] : face[1]) + '"/>';
      if (water) out += '<path d="M' + f1(cx - ww * 0.55) + ' ' + f1(yy - dep * 0.45) + ' q' + f1(ww * 0.3) + ' ' + f1(-2 * s) + ' ' + f1(ww * 0.62) + ' ' + f1(-1 * s) + '" stroke="#FFFFFF" stroke-width="' + f1(1.4 * s) + '" fill="none" opacity=".8"/><path d="M' + f1(cx + ww * 0.15) + ' ' + f1(yy - dep * 0.3) + ' l' + f1(ww * 0.22) + ' 0" stroke="#FFFFFF" stroke-width="' + f1(1 * s) + '" opacity=".6"/>';
      else if (sk !== 3) for (var k = 0; k < 9; k++) { var t = (k + 0.5) / 9, px = L + (R - L) * t + ((k * 13 + i * 7) % 5 - 2) * s, py = yy - dep * (0.2 + ((k + i) % 3) * 0.22); out += '<path d="M' + f1(px) + ' ' + f1(py) + ' l' + f1(-1.2 * s) + ' ' + f1(-5 * s) + ' M' + f1(px + 1.6 * s) + ' ' + f1(py) + ' l' + f1(1 * s) + ' ' + f1(-5.5 * s) + '" stroke="' + (sk === 2 ? C.earth[1] : C.wood[0]) + '" stroke-width="' + f1(1 * s) + '" fill="none" opacity="' + (sk === 0 ? 0.45 : 0.6) + '"/>'; }
      else out += '<path d="M' + f1(cx - ww * 0.6) + ' ' + f1(yy - dep * 0.35) + ' q' + f1(ww * 0.3) + ' ' + f1(-1.5 * s) + ' ' + f1(ww * 0.6) + ' 0" stroke="#9FB0C4" stroke-width="' + f1(1.2 * s) + '" fill="none" opacity=".5"/>';
      var wall = front + ' L' + f1(R) + ' ' + f1(yy + 6 * s) + ' C' + f1(R - ww * 0.5) + ' ' + f1(yy + sag * 0.6 + 6 * s) + ' ' + f1(L + ww * 0.4) + ' ' + f1(yy + sag + 6 * s) + ' ' + f1(L) + ' ' + f1(yy + 6 * s) + ' Z';
      out += '<path d="' + wall + '" fill="' + (sk === 3 ? '#6E6A62' : C.earth[1]) + '" opacity=".9"/><g filter="' + url('brush') + '">' + inkLine(front, 1.3 * s, 0.6) + inkLine(back.replace(/^C/, 'M' + f1(R) + ' ' + f1(yy) + ' C'), 0.8 * s, 0.28) + '</g>';
      if (i < rows - 1) out += inkLine('M' + f1(cx + ww * 0.35) + ' ' + f1(yy + 5 * s) + ' l' + f1(-3 * s) + ' ' + f1(-dep - 4 * s), 0.9 * s, 0.35);   // 두렁 사이 오르는 길
    }
    return out;
  }
  function ore(x, y, s, noShadow) {   // 庚 원석 바위: 둥근 괴석, 밝은 면·그늘 면·준법·태점, 금맥 반짝임
    return (noShadow ? '' : shadow(x + 4 * s, y, 64 * s)) + rock(x, y, s, [[-64, 0], [-62, -22], [-52, -34], [-46, -54], [-30, -60], [-24, -78], [-6, -84], [8, -74], [22, -82], [38, -70], [46, -52], [58, -44], [66, -22], [62, 0]], [[-30, -62], [-6, -76], [24, -68], [10, -36], [-22, -40]], [[30, -68], [56, -40], [62, -6], [56, 0], [18, 0], [14, -34]],
      [[-50, -30, 4, 18], [-36, -52, 5, 20], [42, -46, -3, 22], [52, -24, -2, 16], [-14, -30, 3, 14], [20, -50, -2, 12]], [[-36, -62], [-24, -70], [-4, -78], [10, -79], [32, -70], [48, -54]]) +
      '<path d="M' + pts(x, y, s, [[30, -62]]) + ' L' + pts(x, y, s, [[34, -50]]) + ' L' + pts(x, y, s, [[30, -38]]) + ' L' + pts(x, y, s, [[35, -28]]) + ' L' + pts(x, y, s, [[29, -34]]) + ' L' + pts(x, y, s, [[27, -48]]) + ' Z" fill="' + INK + '" opacity=".45"/>' +   // 갈라진 틈(둥근 구멍은 눈처럼 보여 뺌)
      '<path d="M' + [[24, -70], [18, -60], [20, -52], [10, -44], [12, -36], [2, -28], [-2, -18]].map(function (q) { return pts(x, y, s, [q]); }).join(' L') + '" fill="none" stroke="#D8B35E" stroke-width="' + f1(1.8 * s) + '" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/><path d="M' + pts(x, y, s, [[10, -44]]) + ' L' + pts(x, y, s, [[2, -48]]) + '" stroke="#D8B35E" stroke-width="' + f1(1.1 * s) + '" stroke-linecap="round" opacity=".8"/>' +   // 아래로 흐르는 금맥
      '<g class="mss-twinkle">' + spark(x + 12 * s, y - 46 * s, 7 * s) + '</g><g class="mss-twinkle mss-d2">' + spark(x + 2 * s, y - 24 * s, 5 * s) + '</g>';
  }
  function bigOre(x, y, s) {   // 庚 주인공 원석 바위: 우뚝 선 괴석(부벽준 면·접힌 모서리·갈라진 틈) + 틈을 따라 번쩍이는 금맥·원석 결정 + 발치 자갈·풀
    var P2 = function (q) { return f1(x + q[0] * s) + ' ' + f1(y + q[1] * s); };
    var out = shadow(x + 6 * s, y, 84 * s);
    out += rock(x + 62 * s, y + 2 * s, s * 0.42, [[-56, 0], [-54, -18], [-40, -30], [-16, -36], [8, -30], [30, -34], [48, -22], [58, 0]], [[-38, -28], [-14, -32], [0, -24], [-16, -14]], [[30, -32], [48, -20], [54, 0], [24, 0], [20, -18]], [[-40, -12, 3, 8], [36, -16, -2, 8]], [[-30, -32], [36, -34]]);
    out += rock(x, y, s, [[-66, 0], [-70, -20], [-62, -40], [-58, -64], [-42, -78], [-36, -98], [-16, -108], [0, -96], [14, -110], [34, -100], [44, -80], [58, -70], [64, -46], [70, -20], [64, 0]],
      [[-50, -68], [-32, -92], [-12, -100], [-2, -80], [-10, -54], [-38, -50]], [[36, -96], [58, -66], [66, -24], [60, 0], [22, 0], [14, -40], [24, -74]],
      [[-56, -40, 8, 22], [-46, -66, 6, 24], [-28, -86, 4, 20], [30, -86, -4, 24], [46, -62, -3, 26], [56, -32, -2, 20], [-14, -44, 4, 18], [10, -72, -3, 16], [-32, -24, 5, 16], [22, -30, -2, 14], [-50, -14, 4, 12]],
      [[-50, -70], [-38, -90], [-20, -104], [-4, -100], [16, -106], [36, -96], [50, -74]]);
    out += inkLine('M' + P2([0, -96]) + ' L' + P2([6, -70]) + ' L' + P2([-2, -42]) + ' L' + P2([4, -8]) + ' M' + P2([-36, -98]) + ' L' + P2([-30, -72]) + ' M' + P2([34, -100]) + ' L' + P2([26, -74]) + ' L' + P2([30, -40]), 1.1 * s, 0.42);   // 접힌 면 모서리
    out += '<path d="M' + P2([-24, -70]) + ' L' + P2([-18, -60]) + ' L' + P2([-22, -46]) + ' L' + P2([-15, -34]) + ' L' + P2([-20, -36]) + ' L' + P2([-27, -50]) + ' L' + P2([-23, -60]) + ' Z" fill="' + INK + '" opacity=".55"/>';   // 갈라진 틈
    var vein = 'M' + [[18, -90], [13, -80], [15, -72], [5, -63], [7, -55], [-4, -47], [-9, -37], [-20, -31], [-24, -21], [-38, -15], [-44, -8]].map(P2).join(' L');
    out += '<path d="' + vein + '" fill="none" stroke="#B8893A" stroke-width="' + f1(3.4 * s) + '" stroke-linejoin="round" stroke-linecap="round" opacity=".55" filter="' + url('wash') + '"/>' +
      '<path d="' + vein + '" fill="none" stroke="#E2BE62" stroke-width="' + f1(1.8 * s) + '" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="M' + P2([5, -63]) + ' L' + P2([14, -58]) + ' L' + P2([18, -50]) + ' M' + P2([-9, -37]) + ' L' + P2([-3, -29]) + ' M' + P2([-24, -21]) + ' L' + P2([-30, -26]) + '" stroke="#E2BE62" stroke-width="' + f1(1.1 * s) + '" stroke-linecap="round" opacity=".85"/>';   // 금맥
    [[-6, -44, 5.5, 15, -16], [1, -46, 4.4, 11, 18], [-12, -41, 3.6, 9, -36]].forEach(function (g) {   // 틈에서 솟은 원석 결정
      var bx = x + g[0] * s, by = y + g[1] * s, w = g[2] * s, h = g[3] * s;
      out += '<g transform="rotate(' + g[4] + ' ' + f1(bx) + ' ' + f1(by) + ')"><polygon points="' + [[bx - w, by], [bx - w, by - h * 0.7], [bx, by - h], [bx + w, by - h * 0.7], [bx + w, by]].map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' ') + '" fill="#F4E7C2" stroke="' + INK + '" stroke-width="' + f1(0.8 * s) + '" stroke-opacity=".7" stroke-linejoin="round"/><path d="M' + f1(bx) + ' ' + f1(by - h) + ' L' + f1(bx) + ' ' + f1(by) + '" stroke="#C9A55A" stroke-width="' + f1(0.7 * s) + '"/></g>';
    });
    for (var i = 0; i < 7; i++) { var gx = x + (-62 + i * 20 + (i % 2) * 6) * s; out += inkLine('M' + f1(gx) + ' ' + f1(y + 2 * s) + ' q' + f1(-2 * s) + ' ' + f1(-6 * s) + ' ' + f1(-5 * s) + ' ' + f1(-9 * s) + ' M' + f1(gx + 2 * s) + ' ' + f1(y + 2 * s) + ' q' + f1(1 * s) + ' ' + f1(-7 * s) + ' ' + f1(4 * s) + ' ' + f1(-11 * s), 0.9 * s, 0.5); }   // 발치 풀
    out += rock(x - 76 * s, y + 4 * s, s * 0.16, [[-56, 0], [-50, -22], [-10, -34], [30, -28], [56, 0]], [[-40, -20], [-10, -30], [0, -14]], [[30, -26], [56, 0], [20, 0]], [], []);
    return out + '<g class="mss-twinkle">' + spark(x - 4 * s, y - 60 * s, 8 * s) + '</g><g class="mss-twinkle mss-d2">' + spark(x - 30 * s, y - 20 * s, 5 * s) + '</g><g class="mss-twinkle mss-d1">' + spark(x + 14 * s, y - 80 * s, 4.5 * s) + '</g>';
  }
  function spark(x, y, r) { return '<path d="M' + f1(x) + ' ' + f1(y - r) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x + r) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x) + ' ' + f1(y + r) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x - r) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x) + ' ' + f1(y - r) + ' Z" fill="#FFFFFF"/>'; }
  function dotTree(x, y, s, sk) {   // 활엽수 점경: 먹 줄기 둘 + 미점(옆으로 눕힌 먹점) 덩이, 계절 색. 겨울은 빈 가지
    var h = 150 * s, out = inkLine('M' + f1(x) + ' ' + f1(y) + ' q' + f1(-2 * s) + ' ' + f1(-h * 0.4) + ' ' + f1(-6 * s) + ' ' + f1(-h * 0.7) + ' M' + f1(x - 1 * s) + ' ' + f1(y - h * 0.35) + ' q' + f1(8 * s) + ' ' + f1(-h * 0.15) + ' ' + f1(12 * s) + ' ' + f1(-h * 0.36), 3 * s, 0.8);
    if (sk === 3) return out + inkLine('M' + f1(x - 6 * s) + ' ' + f1(y - h * 0.7) + ' l' + f1(-10 * s) + ' ' + f1(-12 * s) + ' M' + f1(x - 6 * s) + ' ' + f1(y - h * 0.7) + ' l' + f1(6 * s) + ' ' + f1(-14 * s) + ' M' + f1(x + 11 * s) + ' ' + f1(y - h * 0.7) + ' l' + f1(8 * s) + ' ' + f1(-10 * s), 1.4 * s, 0.6);
    var col = [[C.wood[1], C.wood[2]], [C.wood[0], C.wood[1]], [C.fire[2], C.earth[2]], null][sk];
    for (var i = 0; i < 26; i++) { var a = i * 2.4, r = (5 + (i % 5) * 6) * s, dx = x + 2 * s + Math.cos(a) * r * 1.35, dy = y - h * 0.76 + Math.sin(a) * r * 0.75; out += '<ellipse cx="' + f1(dx) + '" cy="' + f1(dy) + '" rx="' + f1(7.5 * s) + '" ry="' + f1(3.2 * s) + '" fill="' + col[i % 2] + '" opacity="' + (i % 3 ? 0.9 : 0.75) + '"/>'; }
    return out;
  }
  function jewel(x, y, s, main) {   // 辛 옥돌: 낮은 괴석 받침 + 비취 결정 셋(긴 것·짧은 것), 먹 윤곽은 옅게, 속빛 번짐
    var out = shadow(x, y, 56 * s) + rock(x, y, s, [[-58, 0], [-54, -14], [-40, -24], [-18, -28], [4, -24], [24, -30], [44, -22], [56, -10], [58, 0]], [[-38, -22], [-16, -26], [2, -20], [-14, -12]], [[24, -28], [44, -20], [54, -6], [54, 0], [26, 0], [20, -16]],
      [[-44, -10, 3, 8], [-24, -18, 3, 9], [40, -14, -2, 9]], [[-40, -22], [-30, -26], [32, -28], [46, -20]]);
    out += '<circle cx="' + f1(x) + '" cy="' + f1(y - 56 * s) + '" r="' + f1(38 * s) + '" fill="' + url('glowW') + '" opacity=".7"/>';
    if (main) { var ry = ''; for (var k = 0; k < 9; k++) { var a = Math.PI * (1.02 + k / 8 * 0.96), r0 = 30 * s, r1 = (k % 2 ? 58 : 76) * s, cx0 = x, cy0 = y - 52 * s; ry += 'M' + f1(cx0 + Math.cos(a) * r0) + ' ' + f1(cy0 + Math.sin(a) * r0) + ' L' + f1(cx0 + Math.cos(a) * r1) + ' ' + f1(cy0 + Math.sin(a) * r1) + ' '; } out += '<g class="mss-glow"><path d="' + ry + '" stroke="#E9F7EE" stroke-width="' + f1(2.2 * s) + '" stroke-linecap="round" opacity=".55"/></g>'; }   // 주인공 옥돌: 위로 퍼지며 숨 쉬듯 밝아지는 맑은 빛살
    (main ? [[-30, -20, 8, 22, -34], [32, -20, 7, 18, 32], [-14, -24, 13, 44, -16], [14, -26, 11, 34, 18], [0, -26, 16, 62, 0]] : [[-14, -24, 13, 40, -16], [14, -26, 11, 30, 18], [0, -26, 16, 56, 0]]).forEach(function (g) {   // [x, 바닥, 폭, 높이, 기울기]
      var bx = x + g[0] * s, by = y + g[1] * s, w = g[2] * s, h = g[3] * s, r = g[4];
      var p = [[bx - w, by], [bx - w, by - h * 0.62], [bx, by - h], [bx + w, by - h * 0.62], [bx + w, by]].map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' ');
      out += '<g transform="rotate(' + r + ' ' + f1(bx) + ' ' + f1(by) + ')"><polygon points="' + p + '" fill="' + url('gem') + '" stroke="#2F5F4A" stroke-width="' + f1(0.9 * s) + '" stroke-opacity=".7" stroke-linejoin="round"/>' +
        '<polygon points="' + f1(bx - w) + ',' + f1(by - h * 0.62) + ' ' + f1(bx) + ',' + f1(by - h) + ' ' + f1(bx - w * 0.15) + ',' + f1(by - h * 0.5) + ' ' + f1(bx - w) + ',' + f1(by) + '" fill="#FFFFFF" opacity=".55"/>' +
        '<polygon points="' + f1(bx + w) + ',' + f1(by - h * 0.62) + ' ' + f1(bx) + ',' + f1(by - h) + ' ' + f1(bx + w * 0.1) + ',' + f1(by - h * 0.5) + ' ' + f1(bx + w) + ',' + f1(by) + '" fill="#2F5F4A" opacity=".28"/></g>';
    });
    if (main) [[-46, 4, 4, 8, -50], [44, 6, 3.4, 7, 40], [-58, 8, 2.6, 5, 70]].forEach(function (g) { var bx = x + g[0] * s, by = y + g[1] * s, w = g[2] * s, h = g[3] * s; out += '<polygon points="' + f1(bx - w) + ',' + f1(by) + ' ' + f1(bx) + ',' + f1(by - h) + ' ' + f1(bx + w) + ',' + f1(by) + '" fill="' + url('gem') + '" stroke="#2F5F4A" stroke-width="' + f1(0.7 * s) + '" stroke-opacity=".6" transform="rotate(' + g[4] + ' ' + f1(bx) + ' ' + f1(by) + ')"/>'; });   // 발치에 흩어진 옥 조각
    return out + '<g class="mss-twinkle">' + spark(x + 6 * s, y - (main ? 86 : 80) * s, 8 * s) + '</g><g class="mss-twinkle mss-d1">' + spark(x - 22 * s, y - 50 * s, 5 * s) + '</g>';
  }
  function pond(x, y, s) {   // 못: 굽은 물가(먹 기슭) + 물가 돌 + 갈대 + 계절(여름 연잎·겨울 얼음)
    var cy = y - 8 * s, edge = smooth(x, cy, s, [[-84, 2], [-70, -14], [-30, -20], [10, -18], [52, -21], [82, -8], [78, 10], [36, 20], [-20, 19], [-66, 14]]);
    var out = '<path d="' + smooth(x, cy + 3 * s, s, [[-92, 2], [-74, -17], [-30, -24], [12, -22], [56, -25], [90, -9], [84, 13], [36, 24], [-22, 23], [-72, 17]]) + '" fill="' + C.wood[1] + '" opacity=".28"/>' +
      '<path d="' + edge + '" fill="' + url('water') + '"/><path d="' + smooth(x, cy - 7 * s, s, [[-60, -6], [-20, -12], [30, -11], [64, -6], [20, -2], [-30, -2]]) + '" fill="' + C.water[3] + '" opacity=".7"/>' +
      '<g filter="' + url('brush') + '"><path d="' + edge + '" fill="none" stroke="' + INK + '" stroke-width="' + f1(1.3 * s) + '" stroke-opacity=".55"/></g>';
    if (SK === 3) out += '<path d="' + edge + '" fill="#F3F7FA" opacity=".5"/>' + inkLine('M' + f1(x - 30 * s) + ' ' + f1(cy - 2 * s) + ' l' + f1(18 * s) + ' ' + f1(6 * s) + ' l' + f1(14 * s) + ' ' + f1(-4 * s), 0.8 * s, 0.35);
    else out += inkLine('M' + f1(x - 40 * s) + ' ' + f1(cy + 2 * s) + ' q' + f1(10 * s) + ' ' + f1(-3 * s) + ' ' + f1(20 * s) + ' 0 M' + f1(x + 6 * s) + ' ' + f1(cy + 8 * s) + ' q' + f1(10 * s) + ' ' + f1(-3 * s) + ' ' + f1(20 * s) + ' 0', 1 * s, 0.3) +
      '<ellipse class="mss-ripple" cx="' + f1(x + 10 * s) + '" cy="' + f1(cy + 2 * s) + '" rx="' + f1(26 * s) + '" ry="' + f1(6 * s) + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(1.4 * s) + '"/>' +
      '<ellipse class="mss-ripple mss-d2" cx="' + f1(x + 10 * s) + '" cy="' + f1(cy + 2 * s) + '" rx="' + f1(26 * s) + '" ry="' + f1(6 * s) + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(1.4 * s) + '"/>';
    if (SK === 1) [[-50, 4, 9], [-36, 10, 7], [44, 6, 8]].forEach(function (l) { var lx = x + l[0] * s, ly = cy + l[1] * s, r = l[2] * s; out += '<ellipse cx="' + f1(lx) + '" cy="' + f1(ly) + '" rx="' + f1(r) + '" ry="' + f1(r * 0.42) + '" fill="' + C.wood[2] + '" stroke="' + C.wood[0] + '" stroke-width="' + f1(0.6 * s) + '"/><path d="M' + f1(lx) + ' ' + f1(ly) + ' l' + f1(r * 0.8) + ' ' + f1(-r * 0.2) + '" stroke="' + C.wood[0] + '" stroke-width="' + f1(0.6 * s) + '"/>'; });
    [[-80, 6, 0.9], [-70, 12, 0.7], [70, 4, 0.8]].forEach(function (b) { out += ore(x + b[0] * s, cy + b[1] * s + 4 * s, 0.11 * s * b[2] * 2, true); });   // 물가 돌
    for (var i = 0; i < 6; i++) { var rx = x + (62 + i * 4) * s, ry = cy + 4 * s, hh = (18 + (i % 3) * 7) * s; out += inkLine('M' + f1(rx) + ' ' + f1(ry) + ' q' + f1((i % 2 ? 2 : -2) * s) + ' ' + f1(-hh * 0.6) + ' ' + f1((i % 2 ? 5 : -1) * s) + ' ' + f1(-hh), 1 * s, 0.55); if (i % 2 === 0 && SK !== 3) out += '<ellipse cx="' + f1(rx + (i % 2 ? 5 : -1) * s) + '" cy="' + f1(ry - hh + 3 * s) + '" rx="' + f1(1.6 * s) + '" ry="' + f1(4 * s) + '" fill="' + (SK === 2 ? C.earth[2] : C.earth[1]) + '"/>'; }   // 갈대
    return out;
  }
  function cloud(x, y, s) {   // 癸 상서로운 구름(먹 윤곽 + 소용돌이 끝) + 가는 빗줄기
    var b = function (q) { return f1(x + q[0] * s) + ' ' + f1(y + q[1] * s); };
    var d = 'M' + b([-58, 16]) + ' C' + b([-66, 4]) + ' ' + b([-52, -10]) + ' ' + b([-38, -4]) + ' C' + b([-36, -26]) + ' ' + b([-10, -32]) + ' ' + b([-2, -16]) + ' C' + b([6, -36]) + ' ' + b([38, -32]) + ' ' + b([38, -10]) + ' C' + b([54, -16]) + ' ' + b([68, 0]) + ' ' + b([60, 16]) + ' Z';
    var out = '<g class="mss-drift"><ellipse cx="' + f1(x) + '" cy="' + f1(y + 22 * s) + '" rx="' + f1(62 * s) + '" ry="' + f1(7 * s) + '" fill="' + C.metal[2] + '" opacity=".3" filter="' + url('soft') + '"/>' +
      '<path d="' + d + '" fill="' + url('cloud') + '" stroke="' + INK + '" stroke-width="' + f1(1.05 * s) + '" stroke-opacity=".7" stroke-linejoin="round" opacity=".97"/>' +
      '<path d="' + d + '" fill="' + C.water[2] + '" opacity=".28" transform="translate(0 ' + f1(7 * s) + ') scale(1 1)" clip-path="none" filter="' + url('wash') + '"/>' +
      inkLine('M' + b([-38, -4]) + ' c' + f1(4 * s) + ' ' + f1(6 * s) + ' ' + f1(12 * s) + ' ' + f1(6 * s) + ' ' + f1(14 * s) + ' ' + f1(-2 * s) + ' c' + f1(1 * s) + ' ' + f1(-5 * s) + ' ' + f1(-5 * s) + ' ' + f1(-7 * s) + ' ' + f1(-7 * s) + ' ' + f1(-3 * s), 1.3 * s, 0.6) +
      inkLine('M' + b([-2, -16]) + ' c' + f1(3 * s) + ' ' + f1(6 * s) + ' ' + f1(12 * s) + ' ' + f1(7 * s) + ' ' + f1(15 * s) + ' 0', 1.2 * s, 0.5) +
      inkLine('M' + b([38, -10]) + ' c' + f1(-2 * s) + ' ' + f1(6 * s) + ' ' + f1(4 * s) + ' ' + f1(10 * s) + ' ' + f1(10 * s) + ' ' + f1(8 * s), 1.2 * s, 0.5) +
      inkLine('M' + b([-58, 16]) + ' C' + b([-74, 18]) + ' ' + b([-80, 6]) + ' ' + b([-72, 2]) + ' C' + b([-66, 0]) + ' ' + b([-64, 8]) + ' ' + b([-69, 9]), 1.4 * s, 0.6) + '</g>';
    for (var i = 0; i < 8; i++) out += '<line class="mss-rain mss-d' + (i % 4) + '" x1="' + f1(x + (-44 + i * 12) * s) + '" y1="' + f1(y + 26 * s) + '" x2="' + f1(x + (-48 + i * 12) * s) + '" y2="' + f1(y + 44 * s) + '" stroke="' + C.water[1] + '" stroke-width="' + f1(1.6 * s) + '" stroke-linecap="round" opacity=".55" filter="' + url('wash') + '"/>';
    return out;
  }
  function bigRain(x, y, s) {   // 癸 주인공 비: 먹빛 비구름 뭉치 + 땅까지 내려오는 빗발 장막 + 비스듬한 빗줄기
    var gy = LAYOUT.day.y - 14, out = '';
    out += '<path d="M' + f1(x - 56 * s) + ' ' + f1(y + 18 * s) + ' L' + f1(x + 58 * s) + ' ' + f1(y + 18 * s) + ' L' + f1(x + 84 * s - 26) + ' ' + f1(gy) + ' Q' + f1(x) + ' ' + f1(gy + 12) + ' ' + f1(x - 96 * s - 26) + ' ' + f1(gy) + ' Z" fill="' + url('rainv') + '" opacity=".42" filter="' + url('blur') + '"/>';
    for (var k = 0; k < 9; k++) { var vx = x + (-50 + k * 13) * s; out += '<path d="M' + f1(vx) + ' ' + f1(y + 22 * s) + ' L' + f1(vx - 22 - k * 1.5) + ' ' + f1(gy - 4) + '" stroke="' + C.water[1] + '" stroke-width="' + f1((k % 3 ? 3 : 5) * s) + '" stroke-linecap="round" opacity=".1" filter="' + url('soft') + '"/>'; }   // 먹 번진 빗발
    out += '<path d="' + smooth(x + 6 * s, y - 2 * s, 86 * s, [[-1, 0.12], [-0.86, -0.12], [-0.6, -0.26], [-0.3, -0.36], [0.05, -0.4], [0.4, -0.32], [0.7, -0.24], [0.95, -0.06], [1.02, 0.12], [0.5, 0.26], [0, 0.3], [-0.5, 0.26]]) + '" fill="#7F8C96" opacity=".3" filter="' + url('blur') + '"/>';   // 뒤 먹구름
    out += cloud(x, y, s * 1.18);
    var t = '';
    for (var i = 0; i < 26; i++) {
      var fy = (i * 37 % 100) / 100, fx = (i * 61 % 100) / 100 - 0.5, yy = y + 34 * s + fy * (gy - y - 60 * s), wid = 110 * s + fy * 60, xx = x + fx * wid - fy * 20, len = (12 + (i % 4) * 5) * s;
      t += '<line class="mss-rain mss-d' + (i % 4) + '" x1="' + f1(xx) + '" y1="' + f1(yy) + '" x2="' + f1(xx - len * 0.28) + '" y2="' + f1(yy + len) + '" stroke="' + (i % 3 ? C.water[1] : INK) + '" stroke-width="' + f1((i % 3 ? 1.3 : 1) * s) + '" stroke-linecap="round" opacity="' + (i % 3 ? '.6' : '.32') + '"/>';
    }
    return out + t;
  }
  function ripples(x, y, s) {   // 壬 주인공: 큰 강 한가운데의 물결과 반짝임
    var out = '';
    for (var i = 0; i < 3; i++) out += '<ellipse class="mss-ripple mss-d' + i + '" cx="' + f1(x) + '" cy="' + f1(y - 14 * s) + '" rx="' + f1(40 * s) + '" ry="' + f1(9 * s) + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(1.8 * s) + '"/>';
    return out + '<g class="mss-twinkle">' + spark(x - 30 * s, y - 26 * s, 6 * s) + '</g><g class="mss-twinkle mss-d2">' + spark(x + 34 * s, y - 20 * s, 5 * s) + '</g>';
  }
  function glyph(st, x, y, s, snow, main) {
    return st === 0 ? pine(x, y, s, snow) : st === 1 ? vine(x, y, s) : st === 2 ? (main ? bigSun(x, y, s) : sun(x, y, s * 1.1)) : st === 3 ? (main ? stoneLantern(x, y, s) : lantern(x, y, s)) : st === 4 ? mountain(x, y, s, snow) : st === 5 ? field(x, y, s) : st === 6 ? (main ? bigOre(x, y, s) : ore(x, y, s)) : st === 7 ? jewel(x, y, s, main) : st === 8 ? (main ? ripples(x, y, s) : pond(x, y, s)) : (main ? bigRain(x, y, s) : cloud(x, y, s));
  }
  var SWAY = { 0: 'mss-sway', 1: 'mss-sway' };
  function anchor(it) {   // 물상의 중심(관계선이 닿는 곳)
    if (isSky(it.stem)) return [it.x, it.y];
    var hgt = { 0: 90, 1: 50, 3: 70, 4: 80, 5: 30, 6: 40, 7: 44, 8: 12 }[it.stem] || 40;
    return [it.x, it.y - hgt * it.s];
  }

  // ── 장면 계산(그리기 전에 무엇을 어디에 둘지) ──
  function plan(spec) {
    if (!MM) return null;
    var sc = MM.scene(spec); if (!sc) return null;
    var A = MM.action(spec);
    var s = sc.spec, R = s.ratio, rnd = seeded(s), mainSt = s.pillars.day.s;
    var tb = s.temp <= -0.5 ? 'C' : s.temp <= -0.2 ? 'c' : s.temp >= 0.5 ? 'H' : s.temp >= 0.2 ? 'h' : 'm';
    var hb = s.hum >= 0.5 ? 'W' : s.hum >= 0.2 ? 'w' : s.hum <= -0.5 ? 'D' : s.hum <= -0.2 ? 'd' : 'm';
    var snow = tb === 'C' || (tb === 'c' && sc.seasonKey === 3);
    var items = sc.items.map(function (it) {
      var L = LAYOUT[it.pos], main = it.pos === 'day';
      var sz = main ? 0.9 + 0.1 * amtBand(R[it.el]) : L.s;
      var y = isSky(it.stem) ? SKY_Y[it.pos] : L.y;
      if (main && it.stem === 2) sz = 1 + 0.12 * amtBand(R[1]);
      if (!main && isSky(it.stem)) sz = L.s * 0.9;
      if (main && it.stem === 8) y = L.y + 4;
      var x = L.x; if (!main && isSky(it.stem) && it.pos === 'hour') x = 470;   // 시주 해·비는 오른쪽 위 '들어오는 기운' 자리를 비켜 둔다
      return { pos: it.pos, stem: it.stem, br: it.br, el: it.el, x: x, y: y, s: sz, main: main };
    });
    var need = sc.yong.length ? sc.yong[0] : sc.hee.length ? sc.hee[0] : null;
    var hb_ = s.pillars.hour ? s.pillars.hour.b : null, tod = hb_ == null ? 'day' : [11, 0, 1].indexOf(hb_) >= 0 ? 'night' : [2, 3].indexOf(hb_) >= 0 ? 'dawn' : [9, 10].indexOf(hb_) >= 0 ? 'dusk' : 'day';
    return { tod: tod, hourB: hb_, sc: sc, A: A, spec: s, R: R, bands: R.map(amtBand), rnd: rnd, d: sc.dEl, mainSt: mainSt, tb: tb, hb: hb, snow: snow, items: items, need: need, needAbsent: need != null && sc.absent.indexOf(need) >= 0, isYong: sc.yong.length > 0, absent: sc.absent, seasonKey: sc.seasonKey };
  }

  // 산수화 겹 봉우리: 둥글고 가파른 봉우리 여럿(봉우리끼리는 골짜기), 아래로 갈수록 안개에 녹음. side=true 면 가운데를 비운 양옆 봉우리
  function peakLayer(rnd, base, hmax, n, side) {
    var pk = [], ph = rnd() * 6, i;
    for (i = 0; i < n; i++) {
      var c = side ? (i % 2 ? 480 + rnd() * 180 : -40 + rnd() * 190) : -40 + (i + 0.2 + rnd() * 0.6) * (W + 80) / n;
      pk.push([c, 34 + rnd() * 52, hmax * (0.5 + rnd() * 0.5)]);
    }
    var P_ = [];
    for (var x = -20; x <= W + 20; x += 6) {
      var y = 0; pk.forEach(function (p) { var t = (x - p[0]) / p[1]; if (t > -1 && t < 1) { var v = p[2] * Math.pow(1 - t * t, 1.4); if (v > y) y = v; } });
      P_.push([x, base - Math.max(0, y + (y > 2 ? 1.6 * Math.sin(x * 0.19 + ph) : 0))]);
    }
    var d = 'M' + P_[0][0] + ' ' + f1(P_[0][1]);
    for (i = 1; i < P_.length; i++) { var a = P_[i - 1], b = P_[i]; d += ' Q' + a[0] + ' ' + f1(a[1]) + ' ' + f1((a[0] + b[0]) / 2) + ' ' + f1((a[1] + b[1]) / 2); }
    return { top: d, fill: d + ' L' + (W + 20) + ' ' + (base + 14) + ' L-20 ' + (base + 14) + ' Z', pts: P_, base: base };
  }
  function peaksSvg(L, k, col, inkOp, cun) {   // 봉우리 한 겹: 색(위 진하고 아래 안개) + 먹 능선 + 준법
    var gid = id('pk' + k), top = L.base - 130;
    var out = '<defs><linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" x1="0" y1="' + top + '" x2="0" y2="' + (L.base + 14) + '"><stop offset="0" stop-color="' + col + '"/><stop offset=".62" stop-color="' + col + '" stop-opacity=".85"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>';
    out += '<path d="' + L.fill + '" fill="url(#' + gid + ')"/>' + inkLine(L.top, 1.3, inkOp);
    if (cun) L.pts.forEach(function (p, i) { if (i % 3 || L.base - p[1] < 14) return; var hh = L.base - p[1]; out += inkLine('M' + p[0] + ' ' + f1(p[1] + 3) + ' q' + (i % 2 ? -3 : 3) + ' ' + f1(hh * 0.2) + ' ' + (i % 2 ? -1 : 1) + ' ' + f1(Math.min(26, hh * 0.45)), 1, cun); });
    return out;
  }
  function snowCaps(L, minH) {   // 겨울 봉우리 머리의 흰 눈: 꼭대기 능선을 따라가다 아래로 톱니처럼 끊김
    var p = L.pts, out = '';
    for (var i = 4; i < p.length - 4; i++) {
      var hh = L.base - p[i][1]; if (hh < minH) continue;
      if (!(p[i][1] <= p[i - 1][1] && p[i][1] < p[i + 1][1] && p[i][1] <= p[i - 3][1] && p[i][1] <= p[i + 3][1])) continue;
      var k = Math.max(2, Math.min(5, Math.round(hh / 14), i, p.length - 1 - i)), d = 'M' + p[i - k][0] + ' ' + f1(p[i - k][1]);
      for (var j = i - k + 1; j <= i + k; j++) d += ' L' + p[j][0] + ' ' + f1(p[j][1]);
      for (j = i + k; j >= i - k; j--) { var dip = hh * (0.18 + 0.14 * (1 - Math.abs(j - i) / k)) * (j % 2 ? 1 : 0.62); d += ' L' + p[j][0] + ' ' + f1(Math.min(p[j][1] + dip, L.base)); }
      out += '<path d="' + d + ' Z" fill="#FBFAF6" opacity=".92"/>';
    }
    return out;
  }
  // 원근 강: 지평선에서 좁게 시작해 앞으로 오며 넓어지는 띠
  function riverShape(P) {
    var R = P.R[4], mainRiver = P.mainSt === 8;
    var c = mainRiver ? [[250, HZ + 2], [292, HZ + 40], [400, 252], [318, 384]] : [[470, HZ + 2], [380, HZ + 40], [60, 250], [-30, 330]];
    var w0 = mainRiver ? 6 : 2 + R * 0.08, w1 = mainRiver ? Math.max(230, 90 + R * 2.8) : 14 + R * 1.7, L = [], Rt = [], mid = [];
    for (var i = 0; i <= 24; i++) {
      var t = i / 24, u = 1 - t, x = u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0], y = u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1];
      var dx = 3 * u * u * (c[1][0] - c[0][0]) + 6 * u * t * (c[2][0] - c[1][0]) + 3 * t * t * (c[3][0] - c[2][0]), dy = 3 * u * u * (c[1][1] - c[0][1]) + 6 * u * t * (c[2][1] - c[1][1]) + 3 * t * t * (c[3][1] - c[2][1]);
      var len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, w = (w0 + (w1 - w0) * t * t) / 2;
      L.push([x + nx * w, y + ny * w * 0.45]); Rt.push([x - nx * w, y - ny * w * 0.45]); mid.push([x, y]);
    }
    var sideL = 'M' + L.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L'), sideR = 'M' + Rt.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L');
    var poly = sideL + ' L' + Rt.slice().reverse().map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L') + ' Z';
    var line = 'M' + mid.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L');
    return { poly: poly, line: line, w1: w1, banks: sideL + ' ' + sideR, L: L, Rt: Rt };
  }

  function mounds(P, S) {   // 들판의 낮은 언덕: 위는 밝고 아래 그늘, 먹 능선 한 줄. 눈이면 흰 언덕에 푸른 그늘 + 바람 자국
    var ms = 11 + P.mainSt * 7 + P.seasonKey * 13 + (P.hourB == null ? 0 : P.hourB * 3), mr = function () { ms = (ms * 48271) % 2147483647; return ms / 2147483647; }, out = '';
    for (var m = 0; m < 3; m++) {
      var cx = 70 + m * 250 + mr() * 70, yb = HZ + 64 + mr() * 46, hw = 120 + mr() * 70, h = 13 + mr() * 11;
      var top = 'M' + f1(cx - hw) + ' ' + f1(yb) + ' C' + f1(cx - hw * 0.5) + ' ' + f1(yb - h) + ' ' + f1(cx + hw * 0.35) + ' ' + f1(yb - h * 1.15) + ' ' + f1(cx + hw) + ' ' + f1(yb);
      out += '<path d="' + top + ' Z" fill="' + (P.snow ? '#FFFFFF' : S.g1) + '" opacity="' + (P.snow ? 0.75 : 0.6) + '"/>' +
        '<path d="M' + f1(cx - hw * 0.7) + ' ' + f1(yb) + ' Q' + f1(cx) + ' ' + f1(yb - h * 0.35) + ' ' + f1(cx + hw * 0.85) + ' ' + f1(yb) + ' Z" fill="' + (P.snow ? '#8FA2B8' : INK) + '" opacity="' + (P.snow ? 0.32 : 0.11) + '" filter="' + url('wash') + '"/>' +
        '<g filter="' + url('brush') + '">' + inkLine(top, 1.1, P.snow ? 0.3 : 0.24) + '</g>';
      if (P.snow) for (var k = 0; k < 3; k++) { var sx = cx - hw * 0.4 + k * hw * 0.35, sy = yb - h * 0.45 + k * 3; out += '<path d="M' + f1(sx) + ' ' + f1(sy) + ' q14 -3 30 0" fill="none" stroke="#8FA2B8" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>'; }
    }
    return out;
  }
  function edgeOrigin(x, w, y) {   // 휴대폰에서 키울 때 그림 밖으로 잘리지 않게: 가장자리 쪽 이름표는 가장자리를 기준으로 커진다
    var ox = x < 110 ? '0%' : x + w > W - 110 ? '100%' : '50%', oy = y < 60 ? '0%' : y > H - 70 ? '100%' : '50%';
    return ox === '50%' && oy === '50%' ? '' : ' style="transform-origin:' + ox + ' ' + oy + '"';
  }
  function overlaps(a, list) { return list.some(function (b) { return a[0] < b[0] + b[2] + 4 && b[0] < a[0] + a[2] + 4 && a[1] < b[1] + b[3] + 4 && b[1] < a[1] + a[3] + 4; }); }

  // ── 배경: 오행 비율 = 양 ──
  function background(P) {
    var S = SEASON[P.seasonKey], out = '', R = P.R, b = P.bands, rnd = P.rnd;
    out += '<rect width="' + W + '" height="' + H + '" fill="' + PAPER + '"/><rect width="' + W + '" height="' + (HZ + 30) + '" fill="' + url('sky') + '"/>';
    var night = P.tod === 'night', mistC = night ? NIGHT.mist : '#FFFDF7', mistK = night ? 0.6 : 1;
    if (R[1] === 0 && !night) out += '<rect width="' + W + '" height="' + HZ + '" fill="#8A8A84" opacity=".14"/>';
    if (night) out += nightSky(P);   // 불이 없으면 볕이 약한 흐린 하늘
    // 화: 하늘의 붉은 해(주인공이 丙이면 주인공이, 용신이 화면 들어오는 해가 대신) — 먼 봉우리 뒤로 걸린다
    var hourSky = P.items.some(function (x) { return x.pos === 'hour' && isSky(x.stem); });
    if (R[1] > 0 && P.mainSt !== 2 && P.need !== 1 && P.tod !== 'night' && !P.items.some(function (x) { return x.stem === 2; })) out += '<g class="mss-bg-sun">' + sun(hourSky ? 360 : 440, 70, 0.3 + 0.1 * b[1], 'mss-spin') + '</g>';
    var sunAt = P.mainSt === 2 ? [330, 82] : P.need === 1 ? [W - 46, 40] : R[1] > 0 ? [hourSky ? 360 : 440, 70] : null;
    if (sunAt && P.tod !== 'night') for (var gr = 0; gr < 3; gr++) { var ang = 1.75 + gr * 0.32 - (sunAt[0] - 320) / 900, L2 = 420; out += '<polygon class="mss-ray mss-d' + gr + '" points="' + sunAt[0] + ',' + sunAt[1] + ' ' + f1(sunAt[0] + Math.cos(ang - 0.05) * L2) + ',' + f1(sunAt[1] + Math.sin(ang - 0.05) * L2) + ' ' + f1(sunAt[0] + Math.cos(ang + 0.05) * L2) + ',' + f1(sunAt[1] + Math.sin(ang + 0.05) * L2) + '" fill="#FFF3D6" opacity=".2"/>'; }
    // 하늘 운무(가로로 길게 흐르는 구름 띠)
    for (var k = 0; k < 3; k++) { var cx = 70 + k * 210 + rnd() * 50, cy = 26 + rnd() * 40; out += '<g class="mss-drift mss-d' + k + '" opacity="' + (night ? 0.45 : 0.8) + '"><ellipse cx="' + f1(cx) + '" cy="' + f1(cy) + '" rx="' + f1(70 + rnd() * 30) + '" ry="6" fill="' + mistC + '" filter="' + url('soft') + '"/><ellipse cx="' + f1(cx + 26) + '" cy="' + f1(cy - 5) + '" rx="30" ry="5" fill="' + mistC + '" filter="' + url('soft') + '"/></g>'; }
    // 토: 겹 봉우리(삼원법) — 흙이 많을수록 높고 험하게. 먼 겹은 흐리고 옅게, 가까운 겹은 먹이 진하게
    var hm = Math.min(120, 58 + R[2] * 1.1);
    var L0 = peakLayer(rnd, HZ - 6, hm, 6, false), L1 = peakLayer(rnd, HZ + 12, hm * 0.62, 5, false), L2 = peakLayer(rnd, HZ + 34, 34 + R[2] * 0.4, 4, true);
    out += '<g filter="' + url('far') + '" opacity=".85">' + peaksSvg(L0, 0, S.ridge[0], 0.18, 0) + (P.snow ? snowCaps(L0, 26) : '') + '</g>';
    out += '<ellipse class="mss-mist" cx="' + (W / 2) + '" cy="' + (HZ - 14) + '" rx="' + (W * 0.62) + '" ry="12" fill="' + mistC + '" opacity="' + f1(0.75 * mistK) + '" filter="' + url('blur') + '"/>';
    out += '<g filter="' + url('brush') + '">' + peaksSvg(L1, 1, S.ridge[1], 0.32, 0.16) + (P.snow ? snowCaps(L1, 18) : '') + '</g>';
    L1.pts.forEach(function (p, i) { if (i % 4 !== 1 || L1.base - p[1] < 10) return; out += '<ellipse cx="' + p[0] + '" cy="' + f1(p[1] + 2) + '" rx="3.4" ry="1.6" fill="' + INK + '" opacity=".38"/><ellipse cx="' + (p[0] + 4) + '" cy="' + f1(p[1] + 5) + '" rx="2.6" ry="1.3" fill="' + INK + '" opacity=".3"/>'; });   // 능선 위 먹점 숲(점경)
    out += '<ellipse class="mss-mist mss-d2" cx="' + (W / 2) + '" cy="' + (HZ + 10) + '" rx="' + (W * 0.7) + '" ry="12" fill="' + mistC + '" opacity="' + f1(0.7 * mistK) + '" filter="' + url('blur') + '"/>';
    // 땅: 한지 위 옅은 채색 + 마른 붓 결
    out += '<path d="M0 ' + (HZ + 14) + ' Q160 ' + (HZ + 8) + ' 320 ' + (HZ + 14) + ' T640 ' + (HZ + 12) + ' L640 ' + H + ' L0 ' + H + ' Z" fill="' + url('ground') + '"/>' + (P.tb === 'C' ? '<path d="M0 ' + (HZ + 14) + ' Q160 ' + (HZ + 8) + ' 320 ' + (HZ + 14) + ' T640 ' + (HZ + 12) + ' L640 ' + H + ' L0 ' + H + ' Z" fill="#FFFFFF" opacity=".4"/>' : '');
    for (var g = 0; g < 9; g++) { var wy = HZ + 34 + g * 15 + rnd() * 8, wx = rnd() * 420; out += '<path d="M' + f1(wx) + ' ' + f1(wy) + ' q' + f1(80 + rnd() * 60) + ' ' + f1(-3) + ' ' + f1(180 + rnd() * 80) + ' 1" fill="none" stroke="' + INK + '" stroke-width="' + f1(4 + rnd() * 5) + '" stroke-linecap="round" opacity=".05" filter="' + url('wash') + '"/>'; }
    out += '<g filter="' + url('brush') + '">' + peaksSvg(L2, 2, S.ridge[2], 0.5, 0.3) + (P.snow ? snowCaps(L2, 14) : '') + '</g>';
    out += mounds(P, S);
    for (var gt = 0; gt < 22; gt++) { var gx = rnd() * W, gy = HZ + 40 + rnd() * 124; out += inkLine('M' + f1(gx) + ' ' + f1(gy) + ' q-1 -4 -3 -7 M' + f1(gx + 3) + ' ' + f1(gy) + ' q0 -5 1 -9 M' + f1(gx + 6) + ' ' + f1(gy) + ' q2 -3 4 -5', 1, P.seasonKey === 3 ? 0.22 : 0.3); }
    // 목: 지평선 숲(그루 수·크기 = 목 비율)
    var nT = [0, 2, 4, 7, 11][b[0]];
    var mI = P.items.filter(function (q) { return q.main; })[0], mHalf = mI && !isSky(mI.stem) ? 70 * mI.s + 24 : 0;   // 주인공 몸 뒤에 숨는 그루는 옆으로 비켜 세움(잎에 가려 줄기만 삐죽 나오지 않게)
    for (var t = 0; t < nT; t++) { var tx = 20 + rnd() * 600, ts = 0.14 + 0.04 * b[0] + rnd() * 0.08;
      if (mHalf && Math.abs(tx - mI.x) < mHalf) tx = Math.max(14, Math.min(W - 14, tx < mI.x ? mI.x - mHalf - (t % 3) * 14 : mI.x + mHalf + (t % 3) * 14));
      out += '<g class="mss-sway mss-d' + (t % 3) + '">' + (t % 3 === 1 ? dotTree(tx, HZ + 14, ts * 0.9, P.seasonKey) : pine(tx, HZ + 14, ts * (t % 2 ? 0.85 : 1.08), P.snow, true)) + '</g>'; }
    // 수: 원근 강(폭 = 수 비율) — 옅은 석청에 먹 물결
    if (R[4] > 0) {
      var rv = riverShape(P);
      var main8 = P.mainSt === 8, wv = '', wk = '', nW = main8 ? 26 : 14;   // 물결 붓질: 앞으로 갈수록 커짐(가운데 흰 점선은 길처럼 보여 뺌)
      for (var wi = 0; wi < nW; wi++) {
        var tt = (main8 ? 0.22 : 0.12) + (wi / (nW - 1)) * (main8 ? 0.74 : 0.84), k = Math.round(tt * 24), fr = 0.2 + ((wi * 37) % 60) / 100, pa = rv.L[k], pb = rv.Rt[k], wx = pa[0] + (pb[0] - pa[0]) * fr, wy = pa[1] + (pb[1] - pa[1]) * fr, sz = main8 ? 3 + tt * tt * 15 : 2 + tt * 5;
        var d = 'M' + f1(wx - sz) + ' ' + f1(wy) + ' q' + f1(sz * 0.5) + ' ' + f1(-sz * 0.42) + ' ' + f1(sz) + ' 0 q' + f1(sz * 0.5) + ' ' + f1(-sz * 0.42) + ' ' + f1(sz) + ' 0';
        wk += '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + f1(0.8 + tt) + '" stroke-linecap="round" opacity=".22" transform="translate(0 ' + f1(1 + tt * 1.5) + ')"/>';
        wv += '<path class="mss-glow mss-d' + (wi % 4) + '" d="' + d + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1((main8 ? 1 : 0.8) + tt * (main8 ? 1.6 : 0.8)) + '" stroke-linecap="round" opacity="' + (main8 ? '.8' : '.7') + '"/>';
      }
      out += '<g class="mss-river">' + (main8 ? '<path d="' + rv.banks + '" fill="none" stroke="#E6D9BA" stroke-width="7" stroke-linejoin="round" opacity=".75"/>' : '') + '<path d="' + rv.poly + '" fill="' + url(main8 ? 'waterD' : 'water') + '" opacity="' + (main8 ? '.94' : '.92') + '"/>' +
        (main8 ? '<path d="' + rv.poly + '" fill="' + C.water[3] + '" opacity=".22" transform="translate(0 -3)" filter="' + url('wash') + '"/>' : '') + inkLine(rv.banks, main8 ? 2 : 1.3, main8 ? 0.62 : 0.4) + wk + wv;
      if (P.tb === 'C') out += '<path d="' + rv.poly + '" fill="#F3F7FA" opacity="' + (P.mainSt === 8 ? 0.16 : 0.38) + '"/>';   // 얼음(물빛이 비치게 옅게)
      out += '</g>';
    }
    // 금: 바위(수 = 금 비율)
    var nR = [0, 1, 2, 3, 5][b[3]];
    for (var r = 0; r < nR; r++) { var rx = 40 + rnd() * 560, rY = 236 + rnd() * 104, rs = 0.16 + rnd() * 0.12; if (Math.abs(rx - 330) < 90 && rY > 250) rx += 170; out += ore(Math.min(620, rx), Math.min(352, rY), rs); }
    // 앞 언덕(양 모서리, 그림의 틀이 되는 짙은 먹 언덕)
    out += '<g filter="' + url('brush') + '" opacity=".78"><path d="M-10 ' + H + ' L-10 318 C30 306 90 312 140 ' + (H - 8) + ' L150 ' + H + ' Z" fill="' + url('fgL') + '"/><path d="M' + (W + 10) + ' ' + H + ' L' + (W + 10) + ' 324 C' + (W - 40) + ' 314 ' + (W - 100) + ' 322 ' + (W - 150) + ' ' + H + ' Z" fill="' + url('fgL') + '"/>' +
      inkLine('M-10 318 C30 306 90 312 140 ' + (H - 8), 1.8, 0.55) + inkLine('M' + (W + 10) + ' 324 C' + (W - 40) + ' 314 ' + (W - 100) + ' 322 ' + (W - 150) + ' ' + H, 1.8, 0.55) + '</g>';
    if (night) { var mn = P.items.filter(function (x) { return x.main; })[0]; if (mn && !isSky(mn.stem) && mn.stem !== 8) out += '<ellipse cx="' + mn.x + '" cy="' + f1(mn.y - 46 * mn.s) + '" rx="' + f1(150 * mn.s) + '" ry="' + f1(92 * mn.s) + '" fill="' + url('moonlit') + '"/>'; }   // 달빛이 주인공을 비춤
    return out;
  }
  // ── 조후: 날씨 ──
  function weather(P) {
    var out = '', i;
    if (P.tb === 'C' || P.tb === 'c') {
      var n = P.tb === 'C' ? 16 : 7;
            for (i = 0; i < n; i++) out += '<circle class="mss-snow mss-d' + (i % 4) + '" cx="' + f1(20 + (i * 47) % 610) + '" cy="' + f1(10 + (i * 29) % 60) + '" r="' + (i % 3 ? 1.8 : 2.8) + '" fill="#FFFFFF" opacity=".95"/>';
    }
    if (P.tb === 'H' || P.tb === 'h') {
      out += '<rect width="' + W + '" height="' + H + '" fill="' + C.fire[3] + '" opacity="' + (P.tb === 'H' ? 0.12 : 0.06) + '"/>';
      for (i = 0; i < (P.tb === 'H' ? 6 : 3); i++) { var hx = 60 + i * 100; out += '<path class="mss-heat mss-d' + (i % 3) + '" d="M' + hx + ' ' + (HZ + 30) + ' q8 -10 0 -20 t0 -20 t0 -20" fill="none" stroke="' + C.fire[3] + '" stroke-width="2" opacity=".5"/>'; }
    }
    if (P.hb === 'W' || P.hb === 'w') {   // 젖은 원국: 끊어진 안개 자락 여러 개(주인공 몸통은 비켜 감 — 가로 줄무늬처럼 덮지 않게)
      var mn = P.items.filter(function (q) { return q.main; })[0], mx = mn ? mn.x : W / 2, half = mn ? 70 * mn.s + 40 : 0, wisps = P.hb === 'W' ? [[HZ - 4, 0.55], [HZ + 56, 0.42], [HZ + 24, 0.3]] : [[HZ - 4, 0.36]];
      wisps.forEach(function (wq, wi) {
        for (var j = 0; j < 4; j++) {
          var cx = 40 + j * 175 + ((wi * 61 + j * 37) % 50), rx = 60 + ((wi * 13 + j * 29) % 40);
          if (Math.abs(cx - mx) < half + rx * 0.5) cx = cx < mx ? mx - half - rx * 0.5 : mx + half + rx * 0.5;   // 주인공 앞은 비움
          if (cx < -40 || cx > W + 40) continue;
          out += '<ellipse class="mss-mist' + (wi ? ' mss-d2' : '') + '" cx="' + f1(cx) + '" cy="' + (wq[0] + (j % 2) * 6) + '" rx="' + rx + '" ry="' + (wi === 1 ? 12 : 16) + '" fill="#FFFFFF" opacity="' + wq[1] + '" filter="' + url('blur') + '"/>';
        }
      });
    }
    if (P.hb === 'D' || P.hb === 'd') { for (i = 0; i < (P.hb === 'D' ? 5 : 2); i++) { var cx = 70 + i * 120, cy = 324 + (i % 2) * 16; out += '<path d="M' + cx + ' ' + cy + ' l12 -6 l8 8 l14 -4 l6 6 M' + (cx + 20) + ' ' + (cy + 2) + ' l4 9" fill="none" stroke="' + C.earth[1] + '" stroke-width="1.4" opacity=".55"/>'; } }
    return out;
  }
  function nightSky(P) {   // 밤하늘(남색 → 지평선 쪽 옅게) + 흰 보름달 + 별 — 산 뒤에 그려 능선이 밤하늘에 또렷하게 선다
    var out = '<rect width="' + W + '" height="' + (HZ + 30) + '" fill="' + url('night') + '"/>';
    if (P.mainSt !== 2) out += '<circle cx="286" cy="38" r="' + (34 + 9 * P.bands[1]) + '" fill="' + url('glowW') + '" opacity=".5"/>' + (P.R[1] > 0 ? '<circle class="mss-glow" cx="286" cy="38" r="' + (20 + 4 * P.bands[1]) + '" fill="none" stroke="' + C.fire[3] + '" stroke-width="' + (1 + P.bands[1] * 0.6) + '" opacity=".55"/>' : '') + '<circle cx="286" cy="38" r="15" fill="#FBF6E6"/><circle cx="281" cy="35" r="3.2" fill="#D9D2BE" opacity=".6"/><circle cx="291" cy="42" r="2.2" fill="#D9D2BE" opacity=".5"/>' +
      '<ellipse class="mss-drift" cx="300" cy="44" rx="46" ry="4" fill="#C9CEDA" opacity=".55" filter="' + url('soft') + '"/>';   // 흰 보름달과 그 앞을 지나는 구름 띠
    for (var i = 0; i < 18; i++) out += '<g class="mss-twinkle mss-d' + (i % 4) + '">' + spark(f1(130 + (i * 53) % 480), f1(14 + (i * 37) % 120), i % 3 ? 2.6 : 4) + '</g>';
    return out;
  }
  function timeLight(P) {   // 시지가 정하는 하루의 빛 — 원국 판정과 무관한 분위기
    var out = '';
    if (P.tod === 'night') out += '<rect width="' + W + '" height="' + H + '" fill="' + NIGHT.veil + '" opacity=".12"/><rect y="' + (HZ + 24) + '" width="' + W + '" height="' + (H - HZ - 24) + '" fill="' + NIGHT.veil + '" opacity="' + (P.snow ? 0.16 : 0.14) + '"/>';
    if (P.tod === 'night') P.items.forEach(function (it) { if (it.stem !== 3) return; var a = anchor(it); out += '<circle class="mss-glow" cx="' + f1(a[0] + (it.main ? 0 : 26 * it.s)) + '" cy="' + f1(a[1] - (it.main ? 2 : -10) * it.s) + '" r="' + f1(80 * it.s) + '" fill="' + url('glow') + '" opacity=".55"/>' + '<ellipse cx="' + f1(it.x) + '" cy="' + f1(it.y + 2) + '" rx="' + f1(90 * it.s) + '" ry="' + f1(16 * it.s) + '" fill="' + url('glow') + '" opacity=".45"/>'; });   // 밤에는 등불이 둘레를 밝힘
    if (P.tod === 'dawn') out += '<rect width="' + W + '" height="' + (HZ + 20) + '" fill="' + url('dawn') + '"/>';
    else if (P.tod === 'dusk') out += '<rect width="' + W + '" height="' + H + '" fill="' + url('dusk') + '"/>';
    return out;
  }
  var PETAL = [['#F7B9CF', '#F08BB0'], null, ['#E0873A', '#C2532A'], null];
  function drift(P) {   // 계절 입자: 봄 꽃잎 · 가을 낙엽 (여름은 빛 알갱이, 겨울은 눈)
    var c = PETAL[P.seasonKey]; if (!c) return '';
    var out = '', rnd = P.rnd;
    for (var i = 0; i < 9; i++) { var x = 40 + rnd() * 600, y = 20 + rnd() * 120; out += '<path class="mss-fall mss-d' + (i % 4) + '" d="M' + f1(x) + ' ' + f1(y) + ' q4 -5 9 0 q-5 5 -9 0 Z" fill="' + c[i % 2] + '" opacity=".9"/>'; }
    return out;
  }
  function motes(P) {   // 떠다니는 빛 알갱이(분위기), 몹시 찬 원국은 눈이 대신
    if (P.tb === 'C') return '';
    var out = '', rnd = P.rnd;
    for (var i = 0; i < 9; i++) out += '<circle class="mss-mote mss-d' + (i % 4) + '" cx="' + f1(30 + rnd() * 580) + '" cy="' + f1(150 + rnd() * 180) + '" r="' + f1(2.5 + rnd() * 3) + '" fill="' + url('mote') + '"/>';
    return out;
  }
  // ── 용신(필요한 기운)이 들어오는 연출 ──
  var NEED_WORD = ['새싹', '햇살', '단단한 흙', '바위', '물줄기'];
  function earthHill(P, main) {   // 들어오는 흙: 주인공이 올라앉는 낮은 흙 언덕(밝은 등·먹 능선·풀 붓질)
    if (P.need !== 2) return '';
    var a = anchor(main), gy = isSky(main.stem) ? LAYOUT.day.y - 6 : main.y, out = '';
      var hx = a[0], hb = gy + 22, hill = 'M' + f1(hx - 150) + ' ' + f1(hb) + ' C' + f1(hx - 100) + ' ' + f1(hb - 40) + ' ' + f1(hx + 60) + ' ' + f1(hb - 46) + ' ' + f1(hx + 150) + ' ' + f1(hb);
      out = '<g class="mss-rise"><path d="' + hill + ' Z" fill="' + C.earth[2] + '" opacity=".9"/><path d="M' + f1(hx - 100) + ' ' + f1(hb - 12) + ' C' + f1(hx - 50) + ' ' + f1(hb - 24) + ' ' + f1(hx + 50) + ' ' + f1(hb - 27) + ' ' + f1(hx + 110) + ' ' + f1(hb - 10) + ' C' + f1(hx + 40) + ' ' + f1(hb - 16) + ' ' + f1(hx - 40) + ' ' + f1(hb - 14) + ' ' + f1(hx - 100) + ' ' + f1(hb - 12) + ' Z" fill="' + C.earth[3] + '" opacity=".8"/>' +
        '<g filter="' + url('brush') + '">' + inkLine(hill, 1.4, 0.5) + '</g>' + [-90, -40, 20, 70, 110].map(function (k, j) { var gx = hx + k, gyy = hb - 8 - (j % 2) * 6; return inkLine('M' + gx + ' ' + gyy + ' q-1 -4 -3 -7 M' + (gx + 3) + ' ' + gyy + ' q0 -5 1 -9', 1, 0.4); }).join('') + '</g>';
    return '<g class="mss-in' + (P.needAbsent ? ' mss-far' : '') + '">' + out + '</g>';
  }
  function incoming(P, main) {
    if (P.need == null) return '';
    var a = anchor(main), gy = isSky(main.stem) ? LAYOUT.day.y - 6 : main.y, e = P.need, ab = P.needAbsent, cls = 'mss-in' + (ab ? ' mss-far' : ''), out = '', tx = 600, ty = 120;
    if (e === 1) {
      P.beamBack = '<polygon class="mss-beam" points="' + (W - 46) + ',40 ' + f1(a[0] - 60) + ',' + f1(a[1] + 36) + ' ' + f1(a[0] + 60) + ',' + f1(a[1] + 36) + '" fill="' + C.fire[3] + '" filter="' + url('soft') + '"/>' +
        '<ellipse class="mss-beam" cx="' + f1(a[0]) + '" cy="' + f1(a[1] + 20) + '" rx="80" ry="40" fill="' + url('glow') + '"/>';   // 햇살 빛기둥은 주인공 뒤로(주인공을 덮어 흐리게 하지 않게)
      out = '<g class="mss-enter-tr">' + sun(W - 46, 40, 0.42 + 0.08 * P.bands[1], 'mss-spin') + '</g>'; tx = W - 80; ty = 118;
    } else if (e === 4) {
      var wp = 'M' + (W + 10) + ' 206 C560 214 480 ' + f1(a[1] + 40) + ' ' + f1(a[0] + 40) + ' ' + f1(a[1] + 26);
      out = '<path d="' + wp + '" fill="none" stroke="' + INK + '" stroke-width="13" stroke-linecap="round" opacity=".38"/><path d="' + wp + '" fill="none" stroke="' + C.water[3] + '" stroke-width="10.4" stroke-linecap="round"/><path d="' + wp + '" fill="none" stroke="' + C.water[2] + '" stroke-width="4" stroke-linecap="round" opacity=".55" transform="translate(0 1.5)"/>' +
        '<path class="mss-flow" d="' + wp + '" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="4 20" stroke-linecap="round" opacity=".9"/><path class="mss-flow mss-d2" d="' + wp + '" fill="none" stroke="' + INK + '" stroke-width=".9" stroke-dasharray="6 26" stroke-linecap="round" opacity=".35" transform="translate(0 -2.5)"/>' +
        '<g class="mss-enter-r">' + cloud(W - 70, 64, 0.48) + '</g>'; tx = W - 70; ty = 128;
    } else if (e === 0) {
      var px = a[0] + 104, py = gy + 4, ps = 0.55, sap = '';
      if (main.stem === 4) { px = main.x + 92 * main.s; py = main.y - 46 * main.s; P.beamBack = (P.beamBack || '') + '<g class="mss-grow">' + pine(px, py, ps, false) + '</g>'; }   // 큰 산이면 오른쪽 산비탈 너머에서 솟게(산을 가리지 않게 주인공 뒤로)
      else if (main.stem === 5) { px = main.x + 28 * main.s; py = main.y - 60 * main.s; ps = 0.42; sap = '<g class="mss-grow">' + pine(px, py, ps, false) + '</g>'; }   // 다랭이 논이면 맨 윗 논두렁에 작게
      else {
        if (main.stem === 0) px = main.x + 150 * main.s;   // 큰 소나무 주인공이면 잎층이 겹치지 않게 더 비켜
        var hIt = P.items.filter(function (q) { return q.pos === 'hour' && !isSky(q.stem); })[0];
        if (hIt && Math.abs(px - hIt.x) < 110) { px = hIt.x - 74; py = HZ + 40; ps = 0.5; P.backIn = '<g class="mss-grow">' + pine(px, py, ps, false) + '</g>'; }   // 시주 물상 앞을 가리면 그 뒤 먼 들판에 세움
        else sap = '<g class="mss-grow">' + pine(px, py, ps, false) + '</g>';
      }
      out = sap +
        '<g class="mss-enter-r">' + [0, 1, 2, 3].map(function (i) { var lx = W - 36 - i * 24, ly = 96 + i * 14; return '<path d="M' + lx + ' ' + ly + ' q5 -6 12 0 q-6 6 -12 0 Z" fill="' + C.wood[2] + '" transform="rotate(-30 ' + lx + ' ' + ly + ')"/>'; }).join('') + '</g>'; tx = px; ty = py - 108 * ps / 0.55;
    } else if (e === 2) {
      out = '';   // 흙 언덕은 주인공 뒤에 깔리도록 svg()에서 먼저 그림(earthHill) tx = a[0] + 150; ty = gy + 22;
    } else if (e === 3) {
      out = '<g class="mss-roll">' + ore(a[0] + 118, gy + 8, 0.44) + '</g>'; tx = a[0] + 124; ty = gy - 54;
    }
    var lab = (P.isYong ? '필요한 기운 · ' : '도움 되는 기운 · ') + (ab ? '멀리서 오는 ' : '') + NEED_WORD[e] + '(' + EL_HJ[e] + ')';
    var lw = lab.length * 12 + 26, lx = Math.max(12, Math.min(W - lw - 12, tx - lw / 2));   // 한지 쪽지 + 오행 색 도장
    var boxes = P.labBoxes || [], tries = [[0, 0], [0, -30], [0, 30], [-60, 0], [0, -58], [0, 58], [-120, 0], [-60, -30], [-60, 30]];   // 이름표와 겹치면 비켜 앉기
    for (var q = 0; q < tries.length; q++) { var nx = Math.max(12, Math.min(W - lw - 12, lx + tries[q][0])), ny = Math.max(26, Math.min(H - 52, ty + tries[q][1])); if (!overlaps([nx, ny - 12, lw, 24], boxes)) { lx = nx; ty = ny; break; } }
    out += '<g class="mss-tag"' + edgeOrigin(lx, lw, ty - 12) + '><rect x="' + f1(lx + 1.5) + '" y="' + f1(ty - 10.5) + '" width="' + lw + '" height="24" rx="2" fill="' + INK + '" opacity=".16" filter="' + url('soft') + '"/><rect x="' + f1(lx) + '" y="' + f1(ty - 12) + '" width="' + lw + '" height="24" rx="2" fill="#FBF6EA" stroke="' + INK + '" stroke-width=".8" stroke-opacity=".5"/>' +
      '<rect x="' + f1(lx + 5) + '" y="' + f1(ty - 7) + '" width="14" height="14" rx="1.5" fill="' + EL_COL[e] + '"/><text x="' + f1(lx + 12) + '" y="' + f1(ty + 4) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#FFF8EC">' + EL_HJ[e] + '</text>' +
      '<text x="' + f1(lx + 24 + (lw - 28) / 2) + '" y="' + f1(ty + 4.5) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + INK + '">' + esc(lab) + '</text></g>';
    return '<g class="' + cls + '">' + out + '</g>';
  }
  // ── 합·충·형 ──
  var sameClash = function (P, r) { return r.t === 'strain' && P.sc.rels.some(function (q) { return q.t === 'clash' && q.its.length === r.its.length && q.its.every(function (x) { return r.its.indexOf(x) >= 0; }); }); };
  function ribbon(a, m, b, t0, t1, wMax, taper) {   // 붓 한 획: 2차 곡선 위 t0~t1 구간을 굵기가 변하는 띠로(가운데 굵고 끝은 가늘게, taper='in'이면 끝으로 갈수록 굵게)
    var L = [], R = [], n = 22;
    for (var i = 0; i <= n; i++) {
      var t = t0 + (t1 - t0) * i / n, u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
      var dx = 2 * u * (m[0] - a[0]) + 2 * t * (b[0] - m[0]), dy = 2 * u * (m[1] - a[1]) + 2 * t * (b[1] - m[1]), len = Math.sqrt(dx * dx + dy * dy) || 1, k = i / n;
      var w = 0.35 + wMax * (taper === 'in' ? Math.pow(k, 0.7) : taper === 'out' ? Math.pow(1 - k, 0.7) : Math.pow(Math.sin(Math.PI * k), 0.8)) * (1 + 0.12 * Math.sin(i * 1.7));
      L.push([x - dy / len * w, y + dx / len * w]); R.push([x + dy / len * w, y - dx / len * w]);
    }
    return 'M' + L.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L') + ' L' + R.reverse().map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L') + ' Z';
  }
  function qpt(a, m, b, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]; }
  function relations(P, byPos) {
    var out = '', moves = {}, uses = {}, seen = {}, spans = [], tags = [];
    var list = P.sc.rels.slice(0, 4).filter(function (r) { return !(r.t === 'strain' && sameClash(P, r)) && r.its.filter(function (x) { return byPos[x.pos]; }).length >= 2; });
    var keyOf = function (r) { return r.t + ':' + r.its.slice(0, 2).map(function (x) { return x.pos; }).sort().join('-'); }, dup = {};   // 같은 두 글자의 같은 관계(천간·지지 겹침)는 한 획으로, 더 굵게
    list = list.filter(function (r) { var k = keyOf(r); dup[k] = (dup[k] || 0) + 1; return dup[k] === 1; });
    list.forEach(function (r) { r.its.slice(0, 2).forEach(function (x) { uses[x.pos] = (uses[x.pos] || 0) + 1; }); });
    list.forEach(function (r, i) {
      var its = r.its.map(function (x) { return byPos[x.pos]; }).filter(Boolean); if (its.length < 2) return;
      // 한 글자에 선이 여럿 닿으면 끝점을 옆으로 벌리고, 겹치는 구간의 선은 더 높이(다른 층으로) 띄운다
      var fan = function (it) { var n = uses[it.pos] || 1, k = seen[it.pos] = (seen[it.pos] == null ? 0 : seen[it.pos] + 1), p = anchor(it); return [p[0] + (k - (n - 1) / 2) * 12, p[1] + (k - (n - 1) / 2) * 3]; };
      var a = fan(its[0]), b = fan(its[1]), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]);
      var lane = spans.filter(function (q) { return q[0] < x1 - 10 && x0 + 10 < q[1]; }).length; spans.push([x0, x1]);
      var mx = (a[0] + b[0]) / 2 + (lane % 2 ? 1 : -1) * lane * 16, my = Math.max(14, Math.min(a[1], b[1]) - 30 - lane * 26);
      var d = 'M' + f1(a[0]) + ' ' + f1(a[1]) + ' Q' + f1(mx) + ' ' + f1(my) + ' ' + f1(b[0]) + ' ' + f1(b[1]), pid = id('p' + i);
      var top = qpt([a[0], a[1]], [mx, my], [b[0], b[1]], 0.5), nm = r.its.slice(0, 2).map(function (x) { return r.k === 'stem' ? STEM_HJ[x.stem] : BR_HJ[x.br]; }).join('');
      tags.push({ x: top[0], y: top[1] - (r.t === 'clash' ? 26 : 12), t: P.plain ? (r.t === 'bond' ? '서로 끌어당김' : r.t === 'clash' ? '서로 부딪힘' : '서로 긴장') : nm + ' ' + (r.t === 'bond' ? '합 · 당김' : r.t === 'clash' ? '충 · 부딪힘' : '형 · 긴장'), c: r.t === 'bond' ? (r.el != null ? EL_COL[r.el] : '#8A6420') : r.t === 'clash' ? '#8E2419' : '#7A3552' });
      if (r.t === 'bond') {
        var col = r.el != null ? EL_COL[r.el] : '#B98A2E';
        var qa = [a[0], a[1]], qm = [mx, my], qb = [b[0], b[1]];
        out += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="14" opacity=".12" stroke-linecap="round" filter="' + url('wash') + '"/>' +
          '<path d="' + ribbon(qa, qm, qb, 0.03, 0.97, dup[keyOf(r)] > 1 ? 4.8 : 3.4) + '" fill="' + col + '" opacity=".5" filter="' + url('brush') + '"/>' +
          '<path d="' + ribbon(qa, qm, qb, 0.12, 0.88, 1.2) + '" fill="#FFFDF7" opacity=".55" transform="translate(0 -1.2)"/>' +
          '<path id="' + pid + '" d="' + d + '" fill="none" stroke="none"/><path class="mss-qi" d="' + d + '" fill="none" stroke="#FFFDF7" stroke-width="1.8" stroke-dasharray="2 9 5 22" stroke-linecap="round" opacity=".95"/>' +
          '<circle r="7" fill="' + url('glowW') + '"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear"><mpath href="#' + pid + '"/></animateMotion></circle>' +
          '<circle r="3.6" fill="' + col + '"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear"><mpath href="#' + pid + '"/></animateMotion></circle>';
        its.forEach(function (it, j) { if (!moves[it.pos]) moves[it.pos] = (it.x < (j ? its[0] : its[1]).x) ? 'mss-pull-r' : 'mss-pull-l'; });
      } else if (r.t === 'clash') {
        var ca = [a[0], a[1]], cm = [mx, my], cb = [b[0], b[1]], mid = qpt(ca, cm, cb, 0.5), cw = dup[keyOf(r)] > 1 ? 5 : 3.6;
        out += '<g filter="' + url('brush') + '" opacity=".62"><path d="' + ribbon(ca, cm, cb, 0.04, 0.43, cw, 'in') + '" fill="' + SEAL + '"/><path d="' + ribbon(ca, cm, cb, 0.57, 0.96, cw, 'out') + '" fill="' + SEAL + '"/></g>' +
          '<path d="' + ribbon(ca, cm, cb, 0.1, 0.4, 1, 'in') + '" fill="' + INK + '" opacity=".35"/><path d="' + ribbon(ca, cm, cb, 0.6, 0.9, 1, 'out') + '" fill="' + INK + '" opacity=".35"/>';
        var sx = mid[0], sy = mid[1];   // 부딪히는 자리: 주사 먹 튐(불규칙한 방울 + 튀는 점)
        var spl = '<circle cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="20" fill="' + url('glow') + '"/><polygon points="' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (k) { var rr = k % 2 ? 5 + (k % 3) : 12 + (k % 4) * 2, an = k * Math.PI / 6; return f1(sx + Math.cos(an) * rr) + ',' + f1(sy + Math.sin(an) * rr); }).join(' ') + '" fill="' + SEAL + '" stroke="' + INK + '" stroke-width=".8" stroke-linejoin="round"/>' +
          [[18, -6, 2.2], [-17, 8, 1.8], [10, 16, 1.5], [-12, -15, 1.6], [22, 9, 1.2]].map(function (q) { return '<circle cx="' + f1(sx + q[0]) + '" cy="' + f1(sy + q[1]) + '" r="' + q[2] + '" fill="' + SEAL + '"/>'; }).join('') + '<circle cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="3.2" fill="#FFF4D6"/>';   // 먹 튐: 늘 보이는 옅은 자국 + 터지는 움직임
        out += '<g opacity=".55">' + spl + '</g><g class="mss-spark">' + spl + '</g>';
        its.forEach(function (it) { moves[it.pos] = 'mss-shake'; });
      } else {
        if (sameClash(P, r)) return;   // 같은 두 글자의 충이 이미 그려지면 형은 생략
        out += '<path d="' + ribbon([a[0], a[1]], [mx, my], [b[0], b[1]], 0.04, 0.96, 1.5) + '" fill="#7A3552" opacity=".4" filter="' + url('brush') + '"/><path d="' + d + '" fill="none" stroke="#7A3552" stroke-width="2.4" stroke-dasharray=".5 9" stroke-linecap="round" opacity=".75"/>';
        its.forEach(function (it) { if (!moves[it.pos]) moves[it.pos] = 'mss-tense'; });
      }
    });
    return { svg: out, moves: moves, tags: tags };
  }

  var CSS = '.mss{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 6px 22px rgba(40,34,20,.14);background:' + PAPER + '}.mss text{font-family:' + SERIF.replace(/'/g, '"') + '}' +
    '.mss .mss-qi{animation:mssQi 2.4s linear infinite}@keyframes mssQi{to{stroke-dashoffset:-38}}' +
    '.mss [class*="mss-"]{transform-box:fill-box}' +
    '.mss .mss-sway{transform-origin:50% 100%;animation:mssSway 5.5s ease-in-out infinite}' +
    '.mss .mss-spin{transform-origin:50% 50%;animation:mssSpin 60s linear infinite}' +
    '.mss .mss-flow{animation:mssFlow 3s linear infinite}' +
    '.mss .mss-snow{animation:mssSnow 9s linear infinite}' +
    '.mss .mss-rain{animation:mssRain 1.1s linear infinite}' +
    '.mss .mss-heat{animation:mssHeat 3s ease-in-out infinite}' +
    '.mss .mss-mist{animation:mssMist 14s ease-in-out infinite alternate}' +
    '.mss .mss-drift{animation:mssDrift 18s ease-in-out infinite alternate}' +
    '.mss .mss-twinkle{transform-origin:50% 50%;animation:mssTwinkle 2.6s ease-in-out infinite}' +
    '.mss .mss-glow{animation:mssGlow 3s ease-in-out infinite}.mss .mss-flicker{animation:mssGlow 1.2s ease-in-out infinite}' +
    '.mss .mss-ripple{transform-origin:50% 50%;animation:mssRipple 3.6s ease-out infinite}' +
    '.mss .mss-mote{animation:mssMote 11s ease-in-out infinite}' +
    '.mss .mss-pull-r{animation:mssPullR 3.2s ease-in-out infinite}.mss .mss-pull-l{animation:mssPullL 3.2s ease-in-out infinite}' +
    '.mss .mss-tense{transform-origin:50% 100%;animation:mssTense 4s ease-in-out infinite}.mss .mss-shake{animation:mssShake 2.6s ease-in-out infinite}' +
    '.mss .mss-spark{transform-origin:50% 50%;animation:mssSpark 2.6s ease-in-out infinite}' +
    '.mss.mss-live .mss-enter-tr{animation:mssEnterTR 2.2s cubic-bezier(.2,.8,.2,1) both}.mss.mss-live .mss-enter-r{animation:mssEnterR 2.2s cubic-bezier(.2,.8,.2,1) both}' +
    '.mss .mss-beam{animation:mssBeam 4s ease-in-out 1s infinite both;opacity:.45}' +
    '.mss .mss-grow,.mss .mss-rise{transform-origin:50% 100%}.mss.mss-live .mss-grow{animation:mssGrow 2.4s cubic-bezier(.2,.8,.2,1) .6s both}.mss.mss-live .mss-rise{animation:mssGrow 2.2s ease-out .6s both}.mss.mss-live .mss-roll{animation:mssRoll 2.4s cubic-bezier(.2,.8,.2,1) .4s both}' +
    '.mss.mss-live .mss-tag{animation:mssFade .8s ease-out 1.6s both}.mss .mss-far{opacity:.62}' +
    // 좁은 화면(휴대폰): 그림 전체가 작아지므로 이름표·쪽지·빈자리 표만 제자리에서 키운다
    '.mss .mss-lab,.mss .mss-tag,.mss .mss-absent{transform-origin:50% 50%}' +
    '@media (max-width:640px){.mss .mss-lab,.mss .mss-tag{scale:1.32}.mss .mss-absent{scale:1.18}}@media (max-width:420px){.mss .mss-lab,.mss .mss-tag{scale:1.5}.mss .mss-absent{scale:1.3}}' +
    '.mss .mss-d0{animation-delay:-.4s}.mss .mss-d1{animation-delay:-1.6s}.mss .mss-d2{animation-delay:-2.8s}.mss .mss-d3{animation-delay:-4.6s}' +
    '@keyframes mssSway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}@keyframes mssSpin{to{transform:rotate(360deg)}}' +
    '@keyframes mssFlow{to{stroke-dashoffset:-60}}@keyframes mssSnow{0%{transform:translate(0,-20px);opacity:0}10%{opacity:1}50%{transform:translate(8px,150px)}100%{transform:translate(-4px,330px);opacity:0}}' +
    '@keyframes mssRain{0%{transform:translateY(-6px);opacity:0}30%{opacity:1}100%{transform:translateY(22px);opacity:0}}' +
    '@keyframes mssHeat{0%,100%{transform:translateY(0);opacity:.1}50%{transform:translateY(-12px);opacity:.55}}@keyframes mssMist{from{transform:translateX(-30px)}to{transform:translateX(30px)}}' +
    '@keyframes mssDrift{from{transform:translateX(-14px)}to{transform:translateX(14px)}}@keyframes mssTwinkle{0%,100%{opacity:.1;transform:scale(.5)}50%{opacity:1;transform:scale(1)}}@keyframes mssGlow{0%,100%{opacity:.6}50%{opacity:1}}' +
    '@keyframes mssRipple{0%{transform:scale(.3);opacity:.9}100%{transform:scale(1.4);opacity:0}}' +
    '@keyframes mssMote{0%{transform:translate(0,0);opacity:0}20%{opacity:.9}80%{opacity:.7}100%{transform:translate(14px,-90px);opacity:0}}' +
    '@keyframes mssPullR{0%,100%{transform:translateX(0)}50%{transform:translateX(7px)}}@keyframes mssPullL{0%,100%{transform:translateX(0)}50%{transform:translateX(-7px)}}' +
    '@keyframes mssShake{0%,60%,100%{transform:translateX(0)}66%{transform:translateX(-4px)}72%{transform:translateX(4px)}78%{transform:translateX(-3px)}84%{transform:translateX(2px)}}' +
    '@keyframes mssTense{0%,100%{transform:scale(1)}50%{transform:scale(.97)}}@keyframes mssSpark{0%,58%,100%{transform:scale(.2);opacity:0}70%{transform:scale(1.2);opacity:1}86%{transform:scale(.8);opacity:.6}}' +
    '@keyframes mssEnterTR{from{transform:translate(90px,-70px);opacity:0}to{transform:translate(0,0);opacity:1}}@keyframes mssEnterR{from{transform:translateX(120px);opacity:0}to{transform:translateX(0);opacity:1}}' +
    '@keyframes mssBeam{0%,100%{opacity:.25}50%{opacity:.6}}@keyframes mssGrow{from{transform:scale(.05,.05);opacity:0}to{transform:scale(1,1);opacity:1}}' +
    '@keyframes mssRoll{from{transform:translateX(220px) rotate(200deg);opacity:0}to{transform:translateX(0) rotate(0);opacity:1}}@keyframes mssFade{from{opacity:0}to{opacity:1}}' +
    '.mss .mss-ray{transform-origin:0 0;animation:mssRay 7s ease-in-out infinite}.mss .mss-fall{animation:mssFall 12s linear infinite}' +
    '.mss.mss-live .mss-intro{animation:mssRise 1s cubic-bezier(.2,.8,.2,1) both}.mss .mss-i-year{animation-delay:.15s}.mss .mss-i-month{animation-delay:.3s}.mss .mss-i-hour{animation-delay:.45s}.mss .mss-i-day{animation-delay:.65s}.mss.mss-live .mss-intro-f,.mss.mss-live .mss-labs{animation:mssFade 1s ease-out 1.1s both}' +
    '@keyframes mssRay{0%,100%{opacity:.08}50%{opacity:.3}}@keyframes mssFall{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:.9}100%{transform:translate(-80px,300px) rotate(540deg);opacity:0}}@keyframes mssRise{from{transform:translateY(14px);opacity:0}to{transform:translateY(0);opacity:1}}' +
    '.mss.mss-paused *{animation-play-state:paused!important}' +
    '@media (prefers-reduced-motion:reduce){.mss *{animation:none!important}}';

  // ── 장면 SVG ──
  function svg(spec, opt) {
    opt = opt || {}; var P = plan(spec); if (!P) return ''; P.plain = !!opt.plain;
    U = String(opt.uid || 'a').replace(/[^a-z0-9]/gi, '') || 'a'; SK = P.seasonKey;
    var main = P.items.filter(function (x) { return x.main; })[0];
    var byPos = {}; P.items.forEach(function (x) { byPos[x.pos] = x; });
    var R = relations(P, byPos);
    var title = esc(P.A ? P.A.headline : '사주 물상 풍경');
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="mss" role="img" aria-label="' + title + '" data-v="' + VERSION + '">' +
      '<title>' + title + '</title><style>' + CSS + '</style>' + defs(P);
    out += '<g class="mss-bg">' + background(P) + '</g>' + earthHill(P, main) + '<!--MSSBACKIN-->';
    if (isSky(main.stem)) out += '<g class="mss-reflect">' + (main.stem === 9 ? pond(main.x, LAYOUT.day.y, 0.8) + [[-22, -8, 0], [14, -4, 1], [-2, 2, 2], [30, -10, 3]].map(function (q) { return '<ellipse class="mss-ripple mss-d' + q[2] + '" cx="' + (main.x + q[0]) + '" cy="' + (LAYOUT.day.y + q[1]) + '" rx="9" ry="2.4" fill="none" stroke="#FFFFFF" stroke-width="1.1"/>'; }).join('') : '<ellipse cx="' + main.x + '" cy="' + (LAYOUT.day.y - 8) + '" rx="130" ry="22" fill="' + url('glow') + '"/>' + (main.stem === 2 ? [[-60, -14, 50], [10, -8, 70], [-30, 0, 44], [40, 4, 36]].map(function (q) { return '<path d="M' + (main.x + q[0]) + ' ' + (LAYOUT.day.y + q[1]) + ' q' + f1(q[2] / 2) + ' -2 ' + q[2] + ' 0" stroke="' + C.fire[2] + '" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>'; }).join('') : '')) + '</g>';   // 하늘의 주인공(해·비)이 비추거나 고이는 땅
    var order = P.items.filter(function (x) { return !x.main; }).sort(function (a, b) { return a.y - b.y; }).concat([main]);
    var labels = ''; P.labBoxes = [];
    order.forEach(function (it) {
      if (it.main) out += '<!--MSSBEAM--><g class="mss-rel mss-intro-f">' + R.svg + '</g>';   // 합·충 붓길은 주인공 뒤로 — 큰 주인공이 붓길 안개에 덮이지 않게
      var mv = R.moves[it.pos] || '', inner = glyph(it.stem, it.x, it.y, it.s, P.snow, it.main);
      if (SWAY[it.stem] && !mv) inner = '<g class="mss-sway">' + inner + '</g>';
      out += '<g class="mss-intro mss-i-' + it.pos + '">';
      out += '<g class="mss-it mss-' + it.pos + (it.main ? ' mss-main' : '') + (mv ? ' ' + mv : '') + '" data-pos="' + it.pos + '" data-stem="' + it.stem + '">' + inner + '</g></g>';
      var an = anchor(it), ly = isSky(it.stem) ? an[1] + (it.main ? 58 : 36) * (it.main ? 1 : it.s * 1.4) : it.y + 14;
      ly = Math.min(H - 26, ly);
      // 낙관(붉은 도장) 이름표: 도장 안에 천간 한 글자, 옆에 먹 글씨 자리 이름
      var sq = it.main ? 24 : 18, cap = (it.main ? '나' : P.plain ? POS_PLAIN[it.pos] : POS_KO[it.pos] + '간') + ' · ' + MM.STEM_OBJ[it.stem].short, cw = cap.length * (it.main ? 12.5 : 10.5) + 8, tw = sq + 4 + cw, lx0 = Math.max(10, Math.min(W - tw - 10, it.x - tw / 2));
      P.labBoxes.push([lx0 - 3, ly - 2, tw + 8, sq + 4]);
      labels += '<g class="mss-lab"' + edgeOrigin(lx0, tw, ly) + '><rect x="' + f1(lx0 - 3) + '" y="' + f1(ly - 2) + '" width="' + f1(tw + 8) + '" height="' + (sq + 4) + '" rx="3" fill="#FBF6EA" opacity="' + (it.main ? 0.9 : 0.78) + '"/>' +
        '<rect x="' + f1(lx0) + '" y="' + f1(ly) + '" width="' + sq + '" height="' + sq + '" rx="2" fill="' + SEAL + '" stroke="#8E2419" stroke-width="1"/><rect x="' + f1(lx0 + 2) + '" y="' + f1(ly + 2) + '" width="' + (sq - 4) + '" height="' + (sq - 4) + '" rx="1" fill="none" stroke="#F8E6D6" stroke-width=".7" opacity=".7"/>' +
        '<text x="' + f1(lx0 + sq / 2) + '" y="' + f1(ly + sq * 0.74) + '" text-anchor="middle" font-size="' + (it.main ? 16 : 12) + '" font-weight="700" fill="#FFF6EA">' + STEM_HJ[it.stem] + '</text>' +
        '<text x="' + f1(lx0 + sq + 5) + '" y="' + f1(ly + sq * 0.72) + '" font-size="' + (it.main ? 13.5 : 11) + '" font-weight="700" fill="' + INK + '">' + esc(cap) + '</text></g>';
    });
    (R.tags || []).forEach(function (t) {
      var tw = t.t.length * 9.2 + 12, bx = Math.max(12, Math.min(W - tw - 12, t.x - tw / 2)), by = Math.max(12, t.y - 9), box = [bx, by, tw, 18];
      if (overlaps(box, P.labBoxes)) { by = t.y + 22; box = [bx, by, tw, 18]; if (overlaps(box, P.labBoxes)) return; }
      P.labBoxes.push(box);
      labels += '<g class="mss-lab mss-rtag"' + edgeOrigin(bx, tw, by) + '><rect x="' + f1(bx) + '" y="' + f1(by) + '" width="' + f1(tw) + '" height="18" rx="9" fill="#FBF6EA" stroke="' + t.c + '" stroke-width="1" opacity=".92"/><text x="' + f1(bx + tw / 2) + '" y="' + f1(by + 12.8) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + t.c + '">' + esc(t.t) + '</text></g>';
    });   // 합·충·형 이름표
    out += '<g class="mss-fx">' + weather(P) + drift(P) + motes(P) + '</g>' + timeLight(P) + incoming(P, main) + '<g class="mss-labs">' + labels + '</g>';
    out = out.replace('<!--MSSBEAM-->', P.beamBack || '').replace('<!--MSSBACKIN-->', P.backIn ? '<g class="mss-in">' + P.backIn + '</g>' : ''); P.beamBack = ''; P.backIn = '';
    // 없는 오행: 점선 빈자리
    P.absent.forEach(function (e, i) {
      var x = 18 + i * 92, y = 336;
      out += '<g class="mss-absent" data-el="' + e + '"><rect x="' + (x - 4) + '" y="' + (y - 14) + '" width="84" height="28" rx="2" fill="#FBF6EA" stroke="' + INK + '" stroke-width=".7" stroke-opacity=".35" opacity=".9"/><circle cx="' + (x + 10) + '" cy="' + y + '" r="9" fill="none" stroke="' + EL_COL[e] + '" stroke-width="1.5" stroke-dasharray="3 3"/><text x="' + (x + 10) + '" y="' + (y + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + EL_COL[e] + '">' + EL_HJ[e] + '</text><text x="' + (x + 24) + '" y="' + (y + 4) + '" font-size="11" fill="' + INK + '">없는 기운</text></g>';
    });
    // 한지 마감: 따뜻한 한 겹 + 섬유 결 + 가장자리 그늘 + 족자 테두리
    out += '<g pointer-events="none"><rect width="' + W + '" height="' + H + '" fill="#F0DFBC" opacity=".1"/><rect width="' + W + '" height="' + H + '" filter="' + url('fiber') + '" opacity=".22"/><rect width="' + W + '" height="' + H + '" fill="' + url('vig') + '"/><rect width="' + W + '" height="' + H + '" filter="' + url('grain') + '" opacity=".4"/>' +
      '<rect x="5" y="5" width="' + (W - 10) + '" height="' + (H - 10) + '" rx="11" fill="none" stroke="#FBF3E2" stroke-width="3" opacity=".75"/><rect x="8.5" y="8.5" width="' + (W - 17) + '" height="' + (H - 17) + '" rx="8" fill="none" stroke="' + INK + '" stroke-width=".8" opacity=".3"/></g>';
    return out + '</svg>';
  }

  // ── 그림 아래 쉬운 말(두 줄) ──
  function text(spec, opt) {
    var P = plan(spec); if (!P || !P.A) return null; var plain = !!(opt && opt.plain);
    var A = P.A, NEED_SAY = ['자라날 새싹(나무)', '따뜻한 햇살(불)', '발 디딜 단단한 흙', '단단한 바위(쇠)', '시원한 물'];
    var second = P.need == null ? A.season + '.' : (P.needAbsent ? '오른쪽 멀리서 다가오는 ' : '오른쪽에서 들어오는 ') + NEED_SAY[P.need] + (ga(NEED_SAY[P.need]) ? '이' : '가') + (P.isYong ? ' 이 사주에 가장 필요한 기운이에요' : ' 이 사주에 도움이 되는 기운이에요') + (P.needAbsent ? ' — 원국에 없어 살면서 밖에서 채워 가요.' : '.');
    var main = P.sc.main, keys = ['가운데 ' + main.obj.short + ' = 나'];
    if (P.need != null) keys.push('오른쪽 ' + NEED_WORD[P.need] + ' = ' + (P.isYong ? '가장 필요한 기운' : '도움 되는 기운'));
    if (P.items.some(function (x) { return !x.main; })) keys.push('주변 물상 = 사주의 다른 글자');
    var rk = {}; P.sc.rels.slice(0, 4).forEach(function (r) { if (!sameClash(P, r)) rk[r.t] = 1; });
    if (rk.bond) keys.push('빛이 오가는 이음선 = 서로 끌어당김' + (plain ? '' : '(합)')); if (rk.clash) keys.push('붉은 불꽃 = 서로 부딪힘' + (plain ? '' : '(충)')); if (rk.strain) keys.push('자주색 점선 = 긴장' + (plain ? '' : '(형)'));
    if (P.absent.length) keys.push('아래 점선 동그라미 = 사주에 없는 기운');
    return { headline: A.headline, line: second, season: A.season, keys: keys };
  }
  // ── 그림 읽는 법(만세력: 상담자용이라 명리 용어 함께) ──
  function legend(spec) {
    var P = plan(spec); if (!P) return [];
    var s = P.spec, out = [], main = P.sc.main, mB = s.pillars.month.b;
    var air = { C: '몹시 차가움(눈)', c: '서늘함(서리·눈발)', m: '', h: '따뜻함(햇빛 막)', H: '뜨거움(아지랑이)' }[P.tb], wet = { W: '몹시 습함(짙은 안개)', w: '촉촉함(옅은 안개)', m: '', d: '건조함(갈라진 땅)', D: '메마름(갈라진 땅)' }[P.hb];
    out.push({ k: '주인공', t: '가운데 ' + main.obj.short + ' = 일간 ' + STEM_HJ[main.stem] + EL_KO[main.el] + '. 크기는 ' + EL_KO[main.el] + ' 기운 ' + P.R[main.el] + '%를 따라요.' });
    out.push({ k: '계절·빛', t: '하늘과 땅 색 = 월지 ' + BR_HJ[mB] + '(' + SEASON[P.seasonKey].name + ')' + (air || wet ? '. 날씨 = 조후 ' + [air, wet].filter(Boolean).join(' · ') : '') + '.' });
    if (P.hourB != null) out.push({ k: '하루의 빛', t: '시지 ' + BR_HJ[P.hourB] + ' = ' + { night: '밤(별빛)', dawn: '새벽(분홍 지평선)', dusk: '해 질 무렵(노을)', day: '낮' }[P.tod] + '. 판정과는 상관없는 분위기예요.' });
    var amt = ['지평선 숲 그루 수', P.tod === 'night' && P.mainSt !== 2 && P.need !== 1 ? '달무리 크기' : '하늘의 해 크기', '뒤 능선 높이', '바위 수', '강 폭'];
    out.push({ k: '오행의 양', t: [0, 1, 2, 3, 4].map(function (e) { return amt[e] + ' = ' + EL_KO[e] + ' ' + P.R[e] + '%'; }).join(' · ') + '.' });
    var others = P.items.filter(function (x) { return !x.main; });
    if (others.length) out.push({ k: '다른 천간', t: others.map(function (x) { return POS_KO[x.pos] + '간 ' + STEM_HJ[x.stem] + ' ' + MM.STEM_OBJ[x.stem].short; }).join(' · ') + ' (년은 왼쪽 멀리, 월은 뒤 가운데, 시는 오른쪽 앞).' });
    P.sc.rels.slice(0, 4).forEach(function (r) {
      if (sameClash(P, r)) return;
      var nm = r.its.map(function (x) { return r.k === 'stem' ? STEM_HJ[x.stem] : BR_HJ[x.br]; }).join('');
      var where = r.its.map(function (x) { return POS_KO[x.pos] + (r.k === 'stem' ? '간' : '지'); }).join('·');
      out.push(r.t === 'bond' ? { k: '합', t: '이음선 위를 오가는 빛·서로 당기는 움직임 = ' + where + ' ' + nm + ' 합' + (r.el != null ? '(' + EL_KO[r.el] + ')' : '') + '.' } : r.t === 'clash' ? { k: '충', t: '흔들림과 붉은 불꽃 = ' + where + ' ' + nm + ' 충.' } : { k: '형', t: '점점이 이어진 자주색 선·움츠림 = ' + where + ' ' + nm + ' 형.' });
    });
    if (P.need != null) out.push({ k: P.isYong ? '용신' : '희신', t: '오른쪽에서 들어오는 ' + NEED_WORD[P.need] + ' = ' + (P.isYong ? '용신' : '희신') + ' ' + EL_KO[P.need] + (P.needAbsent ? '. 원국에 없어 흐리게, 멀리서 다가오게 그렸어요.' : '.') });
    if (P.absent.length) out.push({ k: '빈자리', t: '아래 점선 원 = 원국에 없는 오행(' + P.absent.map(function (e) { return EL_KO[e]; }).join('·') + ').' });
    return out;
  }

  var api = { VERSION: VERSION, svg: svg, text: text, legend: legend, plan: plan, CSS: CSS };
  G.MantraMulsangScene = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
