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
  var VERSION = 'mulsang-scene-20261203-3';
  var MM = G.MantraMulsang || (typeof require === 'function' ? (function () { try { return require('./mulsang.js'); } catch (e) { return null; } })() : null);
  var W = 640, H = 360, HZ = 196;
  var EL_KO = ['목', '화', '토', '금', '수'], EL_HJ = ['木', '火', '土', '金', '水'];
  var STEM_HJ = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'], BR_HJ = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var POS_KO = { year: '년', month: '월', day: '일', hour: '시' };
  var C = { wood: ['#1F3F0B', '#2F5A12', '#4E8A22', '#8DBE52'], fire: ['#9C2A1E', '#E0533A', '#F2A33A', '#FFD98A'], earth: ['#5A3A12', '#86592A', '#B98A4E', '#E2C48E'], metal: ['#3E4247', '#666B72', '#9AA0A6', '#D7DBDF'], water: ['#0E3E6E', '#1D64A8', '#4A93D6', '#A9D3F2'] };
  var EL_COL = ['#3B6D11', '#D8492F', '#A8761E', '#6E737A', '#1D64A8'];
  // 계절(0봄 1여름 2가을 3겨울): 하늘 위·아래, 먼 능선 3겹(멀리 → 가까이), 땅 위·아래, 빛 알갱이 색
  var SEASON = [
    { top: '#9CC8E8', bot: '#F3F1DE', ridge: ['#C9D9C8', '#A8C49A', '#86AE72'], g1: '#BFD99A', g2: '#8DB866', mote: '#FFF6C8', name: '봄' },
    { top: '#6FB2E6', bot: '#FFF0CF', ridge: ['#B7D0C4', '#8DB58A', '#5F9A5A'], g1: '#A9CF79', g2: '#6E9F45', mote: '#FFFFFF', name: '여름' },
    { top: '#8FB3D3', bot: '#FBE0B0', ridge: ['#D8C2A2', '#C3A274', '#A07E4E'], g1: '#D9BC7E', g2: '#B08A4E', mote: '#FFE2A6', name: '가을' },
    { top: '#93A8BE', bot: '#E9EEF3', ridge: ['#C9D3DD', '#AEBBC8', '#8E9FB0'], g1: '#EEF2F5', g2: '#CCD6DF', mote: '#FFFFFF', name: '겨울' }];
  var LAYOUT = { year: { x: 92, y: 222, s: 0.46 }, month: { x: 208, y: 212, s: 0.52 }, day: { x: 330, y: 306, s: 1 }, hour: { x: 542, y: 270, s: 0.64 } };
  var SKY_Y = { year: 74, month: 56, day: 82, hour: 70 };
  var U = 'a';   // 지금 그리는 장면의 고유 접미사(그라데이션 id 충돌 방지)
  var id = function (n) { return 'mss' + U + n; }, url = function (n) { return 'url(#' + id(n) + ')'; };

  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ga = function (w) { w = String(w).replace(/\([^()]*\)\s*$/, ''); var c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var f1 = function (v) { return Math.round(v * 10) / 10; };
  var amtBand = function (v) { return v >= 40 ? 4 : v >= 25 ? 3 : v >= 10 ? 2 : v > 0 ? 1 : 0; };
  var pts = function (x, y, s, arr) { return arr.map(function (q) { return f1(x + q[0] * s) + ',' + f1(y + q[1] * s); }).join(' '); };
  var shadow = function (x, y, rx, op) { return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(rx * 0.22) + '" fill="#1E2A1E" opacity="' + (op || 0.22) + '" filter="' + url('soft') + '"/>'; };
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
      lg('water', C.water[3], C.water[1]) + lg('pine', C.wood[2], C.wood[0], null, 1, 0.3) + lg('rock', C.metal[3], C.metal[1], null, 0.6, 1) +
      lg('mount', C.earth[2], C.earth[0], null, 1, 0.4) + lg('field1', C.wood[3], C.wood[2]) + lg('field2', C.earth[3], C.earth[2]) + lg('cloud', '#FFFFFF', C.metal[3]) +
      lg('gem', '#F3FFFB', '#7FD6C0', null, 0.7, 1) + lg('sunc', C.fire[3], C.fire[2]) + lg('lamp', C.fire[3], C.fire[1]) +
      '<linearGradient id="' + id('dawn') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A7FB8" stop-opacity=".25"/><stop offset="1" stop-color="#F7B7A3" stop-opacity=".45"/></linearGradient>' +
      '<linearGradient id="' + id('dusk') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5C4A8A" stop-opacity=".28"/><stop offset=".55" stop-color="#F59E6B" stop-opacity=".32"/><stop offset="1" stop-color="#7A3E2A" stop-opacity=".18"/></linearGradient>' +
      rg('glow', C.fire[3], 0.85) + rg('glowW', '#FFFFFF', 0.9) + rg('mote', S.mote, 1) +
      '<radialGradient id="' + id('vig') + '" cx=".5" cy=".45" r=".75"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1A1A14" stop-opacity=".32"/></radialGradient>' +
      '<filter id="' + id('soft') + '" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="' + id('far') + '" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation=".9"/></filter>' +
      '<filter id="' + id('blur') + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>' +
      '<filter id="' + id('grain') + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="' + (3 + P.mainSt) + '" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .55 0"/></filter>' +
      '</defs>';
  }

  // ── 천간 물상 그림(바닥 기준점 x,y · 크기 s) ──
  function pine(x, y, s, snow, noShadow) {
    if (s >= 0.5) return grandPine(x, y, s, snow, noShadow);
    var h = 150 * s, out = noShadow ? '' : shadow(x + 6 * s, y, 40 * s);
    out += '<path d="M' + f1(x - 5 * s) + ' ' + f1(y) + ' L' + f1(x - 3 * s) + ' ' + f1(y - h * 0.5) + ' L' + f1(x + 3 * s) + ' ' + f1(y - h * 0.5) + ' L' + f1(x + 5 * s) + ' ' + f1(y) + ' Z" fill="#4A3524"/>';
    for (var i = 0; i < 4; i++) {   // 아래 → 위 4단 잎
      var ty = y - h * (0.28 + i * 0.19), tw = 62 * s * (1 - i * 0.2), th = h * 0.3;
      out += '<path d="M' + f1(x) + ' ' + f1(ty - th) + ' Q' + f1(x - tw * 0.35) + ' ' + f1(ty - th * 0.35) + ' ' + f1(x - tw) + ' ' + f1(ty + 2 * s) + ' Q' + f1(x) + ' ' + f1(ty - 7 * s) + ' ' + f1(x + tw) + ' ' + f1(ty + 2 * s) + ' Q' + f1(x + tw * 0.35) + ' ' + f1(ty - th * 0.35) + ' ' + f1(x) + ' ' + f1(ty - th) + ' Z" fill="' + url('pine') + '"/>' +
        '<path d="M' + f1(x) + ' ' + f1(ty - th) + ' Q' + f1(x - tw * 0.3) + ' ' + f1(ty - th * 0.4) + ' ' + f1(x - tw * 0.8) + ' ' + f1(ty) + ' Q' + f1(x - tw * 0.3) + ' ' + f1(ty - 6 * s) + ' ' + f1(x) + ' ' + f1(ty - th * 0.6) + ' Z" fill="' + C.wood[3] + '" opacity=".35"/>';
      if (snow) out += '<path d="M' + f1(x - tw * 0.7) + ' ' + f1(ty - 1 * s) + ' Q' + f1(x - tw * 0.3) + ' ' + f1(ty - th * 0.45) + ' ' + f1(x) + ' ' + f1(ty - th * 0.62) + ' Q' + f1(x + tw * 0.3) + ' ' + f1(ty - th * 0.45) + ' ' + f1(x + tw * 0.7) + ' ' + f1(ty - 1 * s) + ' Q' + f1(x) + ' ' + f1(ty - th * 0.3) + ' ' + f1(x - tw * 0.7) + ' ' + f1(ty - 1 * s) + ' Z" fill="#FAFCFD" opacity=".9"/>';
    }
    return out;
  }
  function grandPine(x, y, s, snow, noShadow) {   // 한국 소나무: 붉은 껍질의 굽은 줄기 + 층층이 퍼진 잎 뭉치
    var out = noShadow ? '' : shadow(x + 10 * s, y, 58 * s), h = 160 * s;
    out += '<path d="M' + f1(x - 9 * s) + ' ' + f1(y) + ' C' + f1(x - 4 * s) + ' ' + f1(y - h * 0.3) + ' ' + f1(x - 22 * s) + ' ' + f1(y - h * 0.55) + ' ' + f1(x - 4 * s) + ' ' + f1(y - h * 0.92) + ' L' + f1(x + 4 * s) + ' ' + f1(y - h * 0.9) + ' C' + f1(x - 10 * s) + ' ' + f1(y - h * 0.55) + ' ' + f1(x + 8 * s) + ' ' + f1(y - h * 0.3) + ' ' + f1(x + 9 * s) + ' ' + f1(y) + ' Z" fill="#7A4A2E"/>' +
      '<path d="M' + f1(x + 3 * s) + ' ' + f1(y - h * 0.1) + ' C' + f1(x) + ' ' + f1(y - h * 0.35) + ' ' + f1(x - 12 * s) + ' ' + f1(y - h * 0.55) + ' ' + f1(x - 2 * s) + ' ' + f1(y - h * 0.85) + '" fill="none" stroke="#A86A44" stroke-width="' + f1(2.4 * s) + '" opacity=".7"/>' +
      '<path d="M' + f1(x - 8 * s) + ' ' + f1(y - h * 0.5) + ' Q' + f1(x - 30 * s) + ' ' + f1(y - h * 0.58) + ' ' + f1(x - 48 * s) + ' ' + f1(y - h * 0.56) + ' M' + f1(x - 4 * s) + ' ' + f1(y - h * 0.68) + ' Q' + f1(x + 22 * s) + ' ' + f1(y - h * 0.74) + ' ' + f1(x + 46 * s) + ' ' + f1(y - h * 0.7) + '" fill="none" stroke="#6A3F27" stroke-width="' + f1(3.4 * s) + '" stroke-linecap="round"/>';
    [[-50, 0.6, 30], [44, 0.74, 32], [-6, 0.95, 38], [-34, 0.82, 26], [24, 0.9, 26], [8, 0.62, 22]].forEach(function (c) {
      var cx = x + c[0] * s, cy = y - h * c[1], rw = c[2] * s;
      out += '<ellipse cx="' + f1(cx) + '" cy="' + f1(cy + 4 * s) + '" rx="' + f1(rw) + '" ry="' + f1(rw * 0.42) + '" fill="' + C.wood[0] + '"/>' +
        '<ellipse cx="' + f1(cx - 2 * s) + '" cy="' + f1(cy) + '" rx="' + f1(rw * 0.92) + '" ry="' + f1(rw * 0.36) + '" fill="' + url('pine') + '"/>' +
        '<ellipse cx="' + f1(cx - rw * 0.25) + '" cy="' + f1(cy - rw * 0.12) + '" rx="' + f1(rw * 0.5) + '" ry="' + f1(rw * 0.16) + '" fill="' + C.wood[3] + '" opacity=".45"/>' +
        (snow ? '<ellipse cx="' + f1(cx - 2 * s) + '" cy="' + f1(cy - rw * 0.22) + '" rx="' + f1(rw * 0.8) + '" ry="' + f1(rw * 0.14) + '" fill="#FAFCFD"/>' : '');
    });
    return out;
  }
  function vine(x, y, s) {   // 바위를 타고 오르는 넝쿨과 들꽃
    var out = shadow(x + 4 * s, y, 56 * s) + '<polygon points="' + pts(x, y, s, [[-50, 0], [-42, -40], [-10, -58], [28, -50], [50, -16], [46, 0]]) + '" fill="' + url('rock') + '"/><polygon points="' + pts(x, y, s, [[28, -50], [50, -16], [46, 0], [10, 0], [8, -30]]) + '" fill="' + C.metal[1] + '" opacity=".45"/>';
    out += '<path d="M' + f1(x - 34 * s) + ' ' + f1(y) + ' C' + f1(x - 52 * s) + ' ' + f1(y - 42 * s) + ' ' + f1(x - 18 * s) + ' ' + f1(y - 82 * s) + ' ' + f1(x + 6 * s) + ' ' + f1(y - 64 * s) + ' S' + f1(x + 40 * s) + ' ' + f1(y - 34 * s) + ' ' + f1(x + 52 * s) + ' ' + f1(y - 6 * s) + '" fill="none" stroke="' + C.wood[1] + '" stroke-width="' + f1(3.6 * s) + '" stroke-linecap="round"/>';
    [[-40, -26, -40], [-34, -56, 20], [-16, -76, -30], [4, -66, 40], [22, -52, -20], [38, -34, 30], [48, -16, -40], [-46, -12, 10], [-6, -72, 60]].forEach(function (l, i) { var cx = f1(x + l[0] * s), cy = f1(y + l[1] * s); out += '<path d="M' + cx + ' ' + cy + ' q' + f1(6 * s) + ' ' + f1(-7 * s) + ' ' + f1(14 * s) + ' 0 q' + f1(-8 * s) + ' ' + f1(7 * s) + ' ' + f1(-14 * s) + ' 0 Z" fill="' + (i % 2 ? C.wood[2] : C.wood[3]) + '" transform="rotate(' + l[2] + ' ' + cx + ' ' + cy + ')"/>'; });
    [[-28, -68, '#F08BB0'], [12, -74, '#FFD36B'], [30, -44, '#F7B9CF'], [-44, -42, '#FFD36B'], [44, -22, '#F08BB0']].forEach(function (f) {
      var cx = x + f[0] * s, cy = y + f[1] * s, r = 3.4 * s;
      for (var k = 0; k < 5; k++) { var an = k * Math.PI * 0.4; out += '<circle cx="' + f1(cx + Math.cos(an) * r) + '" cy="' + f1(cy + Math.sin(an) * r) + '" r="' + f1(r * 0.85) + '" fill="' + f[2] + '"/>'; }
      out += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(r * 0.6) + '" fill="#FFF4D6"/>';
    });
    return out;
  }
  function sun(x, y, s, cls) {
    var r = 28 * s, rays = '';
    for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, l = i % 2 ? 1.55 : 1.85; rays += '<line x1="' + f1(x + Math.cos(a) * r * 1.2) + '" y1="' + f1(y + Math.sin(a) * r * 1.2) + '" x2="' + f1(x + Math.cos(a) * r * l) + '" y2="' + f1(y + Math.sin(a) * r * l) + '" stroke="' + C.fire[3] + '" stroke-width="' + f1(2.2 * s) + '" stroke-linecap="round" opacity=".8"/>'; }
    return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 3.2) + '" fill="' + url('glow') + '" opacity=".75"/>' +
      '<g class="' + (cls || 'mss-spin') + '">' + rays + '</g><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="' + url('sunc') + '"/><circle cx="' + f1(x - r * 0.3) + '" cy="' + f1(y - r * 0.3) + '" r="' + f1(r * 0.42) + '" fill="#FFFFFF" opacity=".35"/>';
  }
  function lantern(x, y, s) {
    var h = 120 * s, lx = x + 24 * s, ly = y - h + 30 * s;
    return shadow(x, y, 20 * s) + '<ellipse cx="' + f1(lx) + '" cy="' + f1(y) + '" rx="' + f1(46 * s) + '" ry="' + f1(10 * s) + '" fill="' + url('glow') + '" opacity=".7"/>' +
      '<path d="M' + f1(x) + ' ' + f1(y) + ' L' + f1(x) + ' ' + f1(y - h) + ' Q' + f1(x + 14 * s) + ' ' + f1(y - h - 6 * s) + ' ' + f1(lx) + ' ' + f1(y - h + 4 * s) + '" fill="none" stroke="#4A3524" stroke-width="' + f1(5 * s) + '" stroke-linecap="round"/>' +
      '<circle class="mss-glow" cx="' + f1(lx) + '" cy="' + f1(ly) + '" r="' + f1(48 * s) + '" fill="' + url('glow') + '"/>' +
      '<path d="M' + f1(lx - 13 * s) + ' ' + f1(ly - 14 * s) + ' Q' + f1(lx - 18 * s) + ' ' + f1(ly) + ' ' + f1(lx - 13 * s) + ' ' + f1(ly + 14 * s) + ' L' + f1(lx + 13 * s) + ' ' + f1(ly + 14 * s) + ' Q' + f1(lx + 18 * s) + ' ' + f1(ly) + ' ' + f1(lx + 13 * s) + ' ' + f1(ly - 14 * s) + ' Z" fill="' + url('lamp') + '"/>' +
      '<rect x="' + f1(lx - 9 * s) + '" y="' + f1(ly - 18 * s) + '" width="' + f1(18 * s) + '" height="' + f1(5 * s) + '" rx="' + f1(2 * s) + '" fill="#4A3524"/><rect x="' + f1(lx - 9 * s) + '" y="' + f1(ly + 13 * s) + '" width="' + f1(18 * s) + '" height="' + f1(5 * s) + '" rx="' + f1(2 * s) + '" fill="#4A3524"/>' +
      '<ellipse class="mss-flicker" cx="' + f1(lx) + '" cy="' + f1(ly + 2 * s) + '" rx="' + f1(5 * s) + '" ry="' + f1(8 * s) + '" fill="#FFF7D6"/>';
  }
  function mountain(x, y, s, snow) {   // 우뚝 솟은 큰 산: 봉우리 셋, 밝은 면(왼쪽)·그늘 면(오른쪽), 바위 결, 산허리 안개
    var h = 150 * s, w = 150 * s, P_ = function (q) { return f1(x + q[0] * w) + ' ' + f1(y - q[1] * h); };
    var ridge = 'M' + P_([-1, 0]) + ' C' + P_([-0.8, 0.18]) + ' ' + P_([-0.62, 0.5]) + ' ' + P_([-0.48, 0.58]) + ' C' + P_([-0.4, 0.62]) + ' ' + P_([-0.3, 0.6]) + ' ' + P_([-0.22, 0.72]) + ' L' + P_([-0.06, 0.96]) + ' L' + P_([0, 1]) + ' L' + P_([0.08, 0.93]) + ' C' + P_([0.18, 0.8]) + ' ' + P_([0.26, 0.74]) + ' ' + P_([0.36, 0.76]) + ' C' + P_([0.5, 0.6]) + ' ' + P_([0.72, 0.3]) + ' ' + P_([1, 0]) + ' Z';
    var shade = 'M' + P_([0, 1]) + ' L' + P_([0.08, 0.93]) + ' C' + P_([0.18, 0.8]) + ' ' + P_([0.26, 0.74]) + ' ' + P_([0.36, 0.76]) + ' C' + P_([0.5, 0.6]) + ' ' + P_([0.72, 0.3]) + ' ' + P_([1, 0]) + ' L' + P_([0.12, 0]) + ' C' + P_([0.1, 0.3]) + ' ' + P_([0.02, 0.6]) + ' ' + P_([0, 1]) + ' Z';
    var out = shadow(x + 12 * s, y, w * 0.95, 0.18) + '<path d="' + ridge + '" fill="' + url('mount') + '"/><path d="' + shade + '" fill="' + C.earth[0] + '" opacity=".42"/>';
    [[-0.5, 0.4, 0.18], [-0.3, 0.25, 0.22], [0.25, 0.45, 0.16], [-0.12, 0.62, 0.12], [0.45, 0.22, 0.2]].forEach(function (q) { out += '<path d="M' + P_([q[0], q[1]]) + ' q' + f1(q[2] * w * 0.5) + ' ' + f1(-q[2] * h * 0.4) + ' ' + f1(q[2] * w) + ' ' + f1(-q[2] * h * 0.1) + '" fill="none" stroke="' + (q[0] < 0.05 ? C.earth[3] : C.earth[0]) + '" stroke-width="' + f1(1.8 * s) + '" stroke-linecap="round" opacity=".55"/>'; });
    if (snow) out += '<path d="M' + P_([-0.2, 0.75]) + ' L' + P_([-0.06, 0.96]) + ' L' + P_([0, 1]) + ' L' + P_([0.08, 0.93]) + ' L' + P_([0.16, 0.82]) + ' L' + P_([0.06, 0.84]) + ' L' + P_([0, 0.78]) + ' L' + P_([-0.08, 0.82]) + ' Z" fill="#FAFCFD"/>';
    [[-0.62, 0.22], [-0.48, 0.12], [0.55, 0.14], [0.68, 0.06]].forEach(function (q) { out += pine(x + q[0] * w, y - q[1] * h, 0.12 * s, snow, true); });
    out += '<ellipse class="mss-mist" cx="' + f1(x) + '" cy="' + f1(y - h * 0.32) + '" rx="' + f1(w * 0.7) + '" ry="' + f1(9 * s) + '" fill="#FFFFFF" opacity=".45" filter="' + url('soft') + '"/>';
    return out + '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 6 * s) + '" rx="' + f1(w * 0.95) + '" ry="' + f1(10 * s) + '" fill="' + url('glowW') + '" opacity=".55"/>';
  }
  function field(x, y, s) {
    var out = shadow(x, y + 2 * s, 120 * s, 0.15), rows = 5;
    for (var i = rows - 1; i >= 0; i--) {
      var yy = y - i * 15 * s, ww = (128 - i * 19) * s;
      out += '<path d="M' + f1(x - ww) + ' ' + f1(yy) + ' Q' + f1(x) + ' ' + f1(yy - 14 * s) + ' ' + f1(x + ww) + ' ' + f1(yy) + ' L' + f1(x + ww * 0.96) + ' ' + f1(yy - 12 * s) + ' Q' + f1(x) + ' ' + f1(yy - 27 * s) + ' ' + f1(x - ww * 0.96) + ' ' + f1(yy - 12 * s) + ' Z" fill="' + url(i % 2 ? 'field2' : 'field1') + '"/>' +
        '<path d="M' + f1(x - ww) + ' ' + f1(yy) + ' Q' + f1(x) + ' ' + f1(yy - 14 * s) + ' ' + f1(x + ww) + ' ' + f1(yy) + '" fill="none" stroke="' + C.earth[1] + '" stroke-width="' + f1(1.4 * s) + '" opacity=".7"/>';
      for (var k = -3; k <= 3; k++) out += '<path d="M' + f1(x + k * ww * 0.24) + ' ' + f1(yy - 3 * s - Math.abs(k) * 0.4 * s) + ' l' + f1(1.5 * s) + ' ' + f1(-6 * s) + '" stroke="' + C.wood[1] + '" stroke-width="' + f1(1.2 * s) + '" opacity=".55"/>';
    }
    return out;
  }
  function ore(x, y, s, noShadow) {
    return (noShadow ? '' : shadow(x + 4 * s, y, 62 * s)) + '<polygon points="' + pts(x, y, s, [[-60, 0], [-50, -46], [-12, -78], [32, -66], [62, -22], [56, 0]]) + '" fill="' + url('rock') + '"/>' +
      '<polygon points="' + pts(x, y, s, [[-12, -78], [32, -66], [12, -32], [-26, -40]]) + '" fill="' + C.metal[3] + '" opacity=".75"/>' +
      '<polygon points="' + pts(x, y, s, [[32, -66], [62, -22], [56, 0], [16, 0], [12, -32]]) + '" fill="' + C.metal[0] + '" opacity=".45"/>' +
      '<path d="M' + pts(x, y, s, [[-40, -20]]) + ' L' + pts(x, y, s, [[-14, -30]]) + ' L' + pts(x, y, s, [[4, -14]]) + '" fill="none" stroke="#C9A25A" stroke-width="' + f1(2 * s) + '" opacity=".8"/>' +
      '<g class="mss-twinkle">' + spark(x + 14 * s, y - 56 * s, 7 * s) + '</g><g class="mss-twinkle mss-d2">' + spark(x - 30 * s, y - 30 * s, 5 * s) + '</g>';
  }
  function spark(x, y, r) { return '<path d="M' + f1(x) + ' ' + f1(y - r) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x + r) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x) + ' ' + f1(y + r) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x - r) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y) + ' ' + f1(x) + ' ' + f1(y - r) + ' Z" fill="#FFFFFF"/>'; }
  function jewel(x, y, s) {
    return shadow(x, y, 54 * s) + '<path d="M' + pts(x, y, s, [[-54, 0]]) + ' Q' + pts(x, y, s, [[-50, -26]]) + ' ' + pts(x, y, s, [[-10, -26]]) + ' L' + pts(x, y, s, [[30, -24]]) + ' Q' + pts(x, y, s, [[54, -20]]) + ' ' + pts(x, y, s, [[54, 0]]) + ' Z" fill="' + url('rock') + '"/>' +
      '<circle cx="' + f1(x) + '" cy="' + f1(y - 50 * s) + '" r="' + f1(40 * s) + '" fill="' + url('glowW') + '" opacity=".8"/>' +
      '<polygon points="' + pts(x, y, s, [[0, -78], [-22, -50], [0, -24], [22, -50]]) + '" fill="' + url('gem') + '" stroke="#3FA88C" stroke-width="' + f1(1.2 * s) + '"/>' +
      '<polygon points="' + pts(x, y, s, [[0, -78], [-22, -50], [0, -50]]) + '" fill="#FFFFFF" opacity=".85"/><polygon points="' + pts(x, y, s, [[0, -50], [22, -50], [0, -24]]) + '" fill="#2E8F76" opacity=".35"/>' +
      '<g class="mss-twinkle">' + spark(x + 14 * s, y - 70 * s, 9 * s) + '</g><g class="mss-twinkle mss-d1">' + spark(x - 18 * s, y - 34 * s, 6 * s) + '</g>';
  }
  function pond(x, y, s) {
    return '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 8 * s) + '" rx="' + f1(84 * s) + '" ry="' + f1(22 * s) + '" fill="' + C.wood[1] + '" opacity=".35"/>' +
      '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 8 * s) + '" rx="' + f1(78 * s) + '" ry="' + f1(19 * s) + '" fill="' + url('water') + '"/>' +
      '<ellipse cx="' + f1(x - 20 * s) + '" cy="' + f1(y - 13 * s) + '" rx="' + f1(30 * s) + '" ry="' + f1(4 * s) + '" fill="#FFFFFF" opacity=".45"/>' +
      '<ellipse class="mss-ripple" cx="' + f1(x + 10 * s) + '" cy="' + f1(y - 6 * s) + '" rx="' + f1(26 * s) + '" ry="' + f1(6 * s) + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(1.4 * s) + '"/>' +
      '<ellipse class="mss-ripple mss-d2" cx="' + f1(x + 10 * s) + '" cy="' + f1(y - 6 * s) + '" rx="' + f1(26 * s) + '" ry="' + f1(6 * s) + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(1.4 * s) + '"/>';
  }
  function cloud(x, y, s) {
    var out = '<g class="mss-drift"><ellipse cx="' + f1(x) + '" cy="' + f1(y + 20 * s) + '" rx="' + f1(60 * s) + '" ry="' + f1(8 * s) + '" fill="' + C.metal[2] + '" opacity=".35" filter="' + url('soft') + '"/>' +
      [[-34, 6, 24], [-8, -10, 32], [24, -2, 28], [44, 10, 18], [6, 12, 26]].map(function (c) { return '<circle cx="' + f1(x + c[0] * s) + '" cy="' + f1(y + c[1] * s) + '" r="' + f1(c[2] * s) + '" fill="' + url('cloud') + '"/>'; }).join('') +
      '<path d="M' + f1(x - 56 * s) + ' ' + f1(y + 18 * s) + ' L' + f1(x + 60 * s) + ' ' + f1(y + 18 * s) + '" stroke="' + C.metal[2] + '" stroke-width="' + f1(6 * s) + '" stroke-linecap="round" opacity=".5"/></g>';
    for (var i = 0; i < 8; i++) out += '<line class="mss-rain mss-d' + (i % 4) + '" x1="' + f1(x + (-44 + i * 12) * s) + '" y1="' + f1(y + 28 * s) + '" x2="' + f1(x + (-48 + i * 12) * s) + '" y2="' + f1(y + 44 * s) + '" stroke="' + C.water[2] + '" stroke-width="' + f1(2 * s) + '" stroke-linecap="round"/>';
    return out;
  }
  function ripples(x, y, s) {   // 壬 주인공: 큰 강 한가운데의 물결과 반짝임
    var out = '';
    for (var i = 0; i < 3; i++) out += '<ellipse class="mss-ripple mss-d' + i + '" cx="' + f1(x) + '" cy="' + f1(y - 14 * s) + '" rx="' + f1(40 * s) + '" ry="' + f1(9 * s) + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(1.8 * s) + '"/>';
    return out + '<g class="mss-twinkle">' + spark(x - 30 * s, y - 26 * s, 6 * s) + '</g><g class="mss-twinkle mss-d2">' + spark(x + 34 * s, y - 20 * s, 5 * s) + '</g>';
  }
  function glyph(st, x, y, s, snow, main) {
    return st === 0 ? pine(x, y, s, snow) : st === 1 ? vine(x, y, s) : st === 2 ? sun(x, y, s * 1.1) : st === 3 ? lantern(x, y, s) : st === 4 ? mountain(x, y, s, snow) : st === 5 ? field(x, y, s) : st === 6 ? ore(x, y, s) : st === 7 ? jewel(x, y, s) : st === 8 ? (main ? ripples(x, y, s) : pond(x, y, s)) : cloud(x, y, s);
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

  // 부드러운 능선(씨앗 고정 사인 합)
  function ridgePath(base, amp, rnd, bottom) {
    var p1 = rnd() * 6, p2 = rnd() * 6, f1_ = 0.008 + rnd() * 0.006, f2_ = 0.021 + rnd() * 0.01, pts_ = [];
    for (var x = -20; x <= W + 20; x += 20) pts_.push([x, base - amp * (0.55 + 0.3 * Math.sin(x * f1_ + p1) + 0.15 * Math.sin(x * f2_ + p2))]);
    var d = 'M' + pts_[0][0] + ' ' + f1(pts_[0][1]);
    for (var i = 1; i < pts_.length; i++) { var a = pts_[i - 1], b = pts_[i]; d += ' Q' + a[0] + ' ' + f1(a[1]) + ' ' + f1((a[0] + b[0]) / 2) + ' ' + f1((a[1] + b[1]) / 2); }
    return d + ' L' + (W + 20) + ' ' + bottom + ' L-20 ' + bottom + ' Z';
  }
  // 원근 강: 지평선에서 좁게 시작해 앞으로 오며 넓어지는 띠
  function riverShape(P) {
    var R = P.R[4], mainRiver = P.mainSt === 8;
    var c = mainRiver ? [[250, HZ + 2], [300, HZ + 40], [380, 250], [300, 372]] : [[470, HZ + 2], [380, HZ + 40], [60, 250], [-30, 330]];
    var w0 = 2 + R * 0.08, w1 = mainRiver ? Math.max(120, 40 + R * 2.2) : 14 + R * 1.7, L = [], Rt = [], mid = [];
    for (var i = 0; i <= 24; i++) {
      var t = i / 24, u = 1 - t, x = u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0], y = u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1];
      var dx = 3 * u * u * (c[1][0] - c[0][0]) + 6 * u * t * (c[2][0] - c[1][0]) + 3 * t * t * (c[3][0] - c[2][0]), dy = 3 * u * u * (c[1][1] - c[0][1]) + 6 * u * t * (c[2][1] - c[1][1]) + 3 * t * t * (c[3][1] - c[2][1]);
      var len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, w = (w0 + (w1 - w0) * t * t) / 2;
      L.push([x + nx * w, y + ny * w * 0.45]); Rt.push([x - nx * w, y - ny * w * 0.45]); mid.push([x, y]);
    }
    var poly = 'M' + L.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L') + ' L' + Rt.reverse().map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L') + ' Z';
    var line = 'M' + mid.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L');
    return { poly: poly, line: line, w1: w1 };
  }

  // ── 배경: 오행 비율 = 양 ──
  function background(P) {
    var S = SEASON[P.seasonKey], out = '', R = P.R, b = P.bands, rnd = P.rnd;
    out += '<rect width="' + W + '" height="' + (HZ + 30) + '" fill="' + url('sky') + '"/>';
    if (R[1] === 0) out += '<rect width="' + W + '" height="' + HZ + '" fill="#7D8590" opacity=".18"/>';   // 불이 없으면 볕이 약한 흐린 하늘
    // 떠가는 구름 2~3
    for (var k = 0; k < 3; k++) { var cx = 60 + k * 210 + rnd() * 60, cy = 30 + rnd() * 50; out += '<g class="mss-drift mss-d' + k + '" opacity=".75"><ellipse cx="' + f1(cx) + '" cy="' + f1(cy) + '" rx="' + f1(46 + rnd() * 20) + '" ry="10" fill="#FFFFFF" filter="' + url('soft') + '"/><ellipse cx="' + f1(cx + 14) + '" cy="' + f1(cy - 6) + '" rx="24" ry="9" fill="#FFFFFF" filter="' + url('soft') + '"/></g>'; }
    // 화: 하늘의 해(주인공이 丙이면 주인공이, 용신이 화면 들어오는 해가 대신)
    if (R[1] > 0 && P.mainSt !== 2 && P.need !== 1) out += '<g class="mss-bg-sun">' + sun(P.items.some(function (x) { return x.pos === 'hour' && isSky(x.stem); }) ? 360 : 440, 54, 0.32 + 0.12 * b[1], 'mss-spin') + '</g>';
    var sunAt = P.mainSt === 2 ? [330, 82] : P.need === 1 ? [W - 46, 40] : R[1] > 0 ? [P.items.some(function (x) { return x.pos === 'hour' && isSky(x.stem); }) ? 360 : 440, 54] : null;
    if (sunAt && P.tod !== 'night') for (var gr = 0; gr < 3; gr++) { var ang = 1.75 + gr * 0.32 - (sunAt[0] - 320) / 900, L2 = 420; out += '<polygon class="mss-ray mss-d' + gr + '" points="' + sunAt[0] + ',' + sunAt[1] + ' ' + f1(sunAt[0] + Math.cos(ang - 0.05) * L2) + ',' + f1(sunAt[1] + Math.sin(ang - 0.05) * L2) + ' ' + f1(sunAt[0] + Math.cos(ang + 0.05) * L2) + ',' + f1(sunAt[1] + Math.sin(ang + 0.05) * L2) + '" fill="#FFF3C4" opacity=".22"/>'; }
    // 토: 겹 능선 3장(멀리 → 가까이) — 흙이 많을수록 높고 험하게
    var amp = 10 + R[2] * 1.3;
    var r0 = ridgePath(HZ - 18, amp * 1.15, rnd, HZ + 4), r1 = ridgePath(HZ - 6, amp * 0.85, rnd, HZ + 6);
    out += '<g filter="' + url('far') + '"><path d="' + r0 + '" fill="' + S.ridge[0] + '"/>' + (P.snow ? '<path d="' + r0 + '" fill="#FFFFFF" opacity=".3"/>' : '') + '<path d="' + r1 + '" fill="' + S.ridge[1] + '"/></g>';
    out += '<path d="' + ridgePath(HZ + 4, amp * 0.45, rnd, HZ + 10) + '" fill="' + S.ridge[2] + '"/>';
    out += '<rect y="' + (HZ - 26) + '" width="' + W + '" height="40" fill="' + url('haze') + '" opacity=".55" transform="rotate(180 ' + (W / 2) + ' ' + (HZ - 6) + ')"/>';
    // 땅
    out += '<path d="M0 ' + (HZ + 8) + ' Q160 ' + (HZ + 2) + ' 320 ' + (HZ + 8) + ' T640 ' + (HZ + 6) + ' L640 ' + H + ' L0 ' + H + ' Z" fill="' + url('ground') + '"/>';
    for (var g = 0; g < 26; g++) { var gx = rnd() * W, gy = HZ + 20 + rnd() * 140; out += '<path d="M' + f1(gx) + ' ' + f1(gy) + ' l-2 -6 M' + f1(gx + 3) + ' ' + f1(gy) + ' l1 -8 M' + f1(gx + 6) + ' ' + f1(gy) + ' l3 -5" stroke="' + (P.seasonKey === 3 ? '#B9C4CE' : S.g2) + '" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>'; }
    // 목: 지평선 숲(그루 수·크기 = 목 비율)
    var nT = [0, 2, 4, 7, 11][b[0]];
    for (var t = 0; t < nT; t++) { var tx = 20 + rnd() * 600, ts = 0.14 + 0.04 * b[0] + rnd() * 0.08; out += '<g class="mss-sway mss-d' + (t % 3) + '">' + pine(tx, HZ + 8, ts, P.snow, true) + '</g>'; }
    // 수: 원근 강(폭 = 수 비율)
    if (R[4] > 0) {
      var rv = riverShape(P);
      out += '<g class="mss-river"><path d="' + rv.poly + '" fill="' + C.water[3] + '" opacity=".6" transform="translate(0 3)"/><path d="' + rv.poly + '" fill="' + url('water') + '"/>' +
        '<path class="mss-flow" d="' + rv.line + '" fill="none" stroke="#FFFFFF" stroke-width="' + f1(Math.max(1.4, rv.w1 * 0.05)) + '" stroke-dasharray="4 26" stroke-linecap="round" opacity=".75"/>' +
        '<path class="mss-flow mss-d2" d="' + rv.line + '" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-dasharray="2 40" stroke-linecap="round" opacity=".6" transform="translate(' + f1(rv.w1 * 0.18) + ' 2)"/>';
      if (P.tb === 'C') out += '<path d="' + rv.poly + '" fill="#F3F7FA" opacity="' + (P.mainSt === 8 ? 0.25 : 0.55) + '"/>';   // 얼음
      out += '</g>';
    }
    // 금: 바위(수 = 금 비율)
    var nR = [0, 1, 2, 3, 5][b[3]];
    for (var r = 0; r < nR; r++) { var rx = 40 + rnd() * 560, rY = 236 + rnd() * 104, rs = 0.16 + rnd() * 0.12; if (Math.abs(rx - 330) < 90 && rY > 250) rx += 170; out += ore(Math.min(620, rx), Math.min(352, rY), rs); }
    return out;
  }
  // ── 조후: 날씨 ──
  function weather(P) {
    var out = '', i;
    if (P.tb === 'C' || P.tb === 'c') {
      var n = P.tb === 'C' ? 16 : 7;
      if (P.tb === 'C') out += '<rect y="' + HZ + '" width="' + W + '" height="' + (H - HZ) + '" fill="#FFFFFF" opacity=".3"/>';
      for (i = 0; i < n; i++) out += '<circle class="mss-snow mss-d' + (i % 4) + '" cx="' + f1(20 + (i * 47) % 610) + '" cy="' + f1(10 + (i * 29) % 60) + '" r="' + (i % 3 ? 1.8 : 2.8) + '" fill="#FFFFFF" opacity=".95"/>';
    }
    if (P.tb === 'H' || P.tb === 'h') {
      out += '<rect width="' + W + '" height="' + H + '" fill="' + C.fire[3] + '" opacity="' + (P.tb === 'H' ? 0.12 : 0.06) + '"/>';
      for (i = 0; i < (P.tb === 'H' ? 6 : 3); i++) { var hx = 60 + i * 100; out += '<path class="mss-heat mss-d' + (i % 3) + '" d="M' + hx + ' ' + (HZ + 30) + ' q8 -10 0 -20 t0 -20 t0 -20" fill="none" stroke="' + C.fire[3] + '" stroke-width="2" opacity=".5"/>'; }
    }
    if (P.hb === 'W' || P.hb === 'w') { out += '<ellipse class="mss-mist" cx="' + (W / 2) + '" cy="' + (HZ - 4) + '" rx="' + (W * 0.7) + '" ry="22" fill="#FFFFFF" opacity="' + (P.hb === 'W' ? 0.6 : 0.38) + '" filter="' + url('blur') + '"/>'; if (P.hb === 'W') out += '<ellipse class="mss-mist mss-d2" cx="' + (W / 2) + '" cy="' + (HZ + 56) + '" rx="' + (W * 0.6) + '" ry="16" fill="#FFFFFF" opacity=".45" filter="' + url('blur') + '"/>'; }
    if (P.hb === 'D' || P.hb === 'd') { for (i = 0; i < (P.hb === 'D' ? 5 : 2); i++) { var cx = 70 + i * 120, cy = 324 + (i % 2) * 16; out += '<path d="M' + cx + ' ' + cy + ' l12 -6 l8 8 l14 -4 l6 6 M' + (cx + 20) + ' ' + (cy + 2) + ' l4 9" fill="none" stroke="' + C.earth[1] + '" stroke-width="1.4" opacity=".55"/>'; } }
    return out;
  }
  function timeLight(P) {   // 시지가 정하는 하루의 빛 — 원국 판정과 무관한 분위기
    var out = '';
    if (P.tod === 'night') {
      out += '<rect width="' + W + '" height="' + (HZ + 24) + '" fill="#13214A" opacity=".5"/><rect y="' + (HZ + 24) + '" width="' + W + '" height="' + (H - HZ - 24) + '" fill="#13214A" opacity=".3"/>';
      if (P.mainSt !== 2) out += '<circle cx="286" cy="34" r="30" fill="' + url('glowW') + '" opacity=".55"/><circle cx="286" cy="34" r="13" fill="#FFF8DC"/><circle cx="292" cy="30" r="11.5" fill="#2A3A66" opacity=".85"/>';   // 초승달
      for (var i = 0; i < 18; i++) out += '<g class="mss-twinkle mss-d' + (i % 4) + '">' + spark(f1(130 + (i * 53) % 480), f1(14 + (i * 37) % 120), i % 3 ? 2.6 : 4) + '</g>';
    }
    else if (P.tod === 'dawn') out += '<rect width="' + W + '" height="' + (HZ + 20) + '" fill="' + url('dawn') + '"/>';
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
  function incoming(P, main) {
    if (P.need == null) return '';
    var a = anchor(main), e = P.need, ab = P.needAbsent, cls = 'mss-in' + (ab ? ' mss-far' : ''), out = '', tx = 600, ty = 120;
    if (e === 1) {
      out = '<polygon class="mss-beam" points="' + (W - 46) + ',40 ' + f1(a[0] - 60) + ',' + f1(a[1] + 36) + ' ' + f1(a[0] + 60) + ',' + f1(a[1] + 36) + '" fill="' + C.fire[3] + '" filter="' + url('soft') + '"/>' +
        '<ellipse class="mss-beam" cx="' + f1(a[0]) + '" cy="' + f1(a[1] + 20) + '" rx="80" ry="40" fill="' + url('glow') + '"/>' +
        '<g class="mss-enter-tr">' + sun(W - 46, 40, 0.42 + 0.08 * P.bands[1], 'mss-spin') + '</g>'; tx = W - 80; ty = 118;
    } else if (e === 4) {
      var wp = 'M' + (W + 10) + ' 206 C560 214 480 ' + f1(a[1] + 40) + ' ' + f1(a[0] + 40) + ' ' + f1(a[1] + 26);
      out = '<path d="' + wp + '" fill="none" stroke="' + C.water[3] + '" stroke-width="14" stroke-linecap="round" opacity=".7"/><path d="' + wp + '" fill="none" stroke="' + C.water[2] + '" stroke-width="8" stroke-linecap="round"/><path class="mss-flow" d="' + wp + '" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="5 14" stroke-linecap="round"/>' +
        '<g class="mss-enter-r">' + cloud(W - 70, 64, 0.48) + '</g>'; tx = W - 70; ty = 128;
    } else if (e === 0) {
      out = '<g class="mss-grow">' + pine(a[0] + 104, main.y + 4, 0.55, false) + '</g>' +
        '<g class="mss-enter-r">' + [0, 1, 2, 3].map(function (i) { var lx = W - 36 - i * 24, ly = 96 + i * 14; return '<path d="M' + lx + ' ' + ly + ' q5 -6 12 0 q-6 6 -12 0 Z" fill="' + C.wood[2] + '" transform="rotate(-30 ' + lx + ' ' + ly + ')"/>'; }).join('') + '</g>'; tx = a[0] + 104; ty = main.y - 104;
    } else if (e === 2) {
      out = '<g class="mss-rise"><ellipse cx="' + f1(a[0]) + '" cy="' + f1(main.y + 14) + '" rx="120" ry="24" fill="' + C.earth[2] + '"/><ellipse cx="' + f1(a[0]) + '" cy="' + f1(main.y + 8) + '" rx="88" ry="13" fill="' + C.earth[3] + '"/></g>'; tx = a[0] + 150; ty = main.y + 22;
    } else if (e === 3) {
      out = '<g class="mss-roll">' + ore(a[0] + 118, main.y + 8, 0.44) + '</g>'; tx = a[0] + 124; ty = main.y - 54;
    }
    var lab = (ab ? '멀리서 오는 ' : '들어오는 ') + NEED_WORD[e] + '(' + EL_HJ[e] + ')';
    var lw = lab.length * 12 + 20, lx = Math.max(6, Math.min(W - lw - 6, tx - lw / 2));
    out += '<g class="mss-tag"><rect x="' + f1(lx) + '" y="' + f1(ty - 12) + '" width="' + lw + '" height="24" rx="12" fill="#FFFFFF" stroke="' + EL_COL[e] + '" stroke-width="1.4" opacity=".95"/><circle cx="' + f1(lx + 12) + '" cy="' + f1(ty) + '" r="4" fill="' + EL_COL[e] + '"/><text x="' + f1(lx + lw / 2 + 5) + '" y="' + f1(ty + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + EL_COL[e] + '">' + esc(lab) + '</text></g>';
    return '<g class="' + cls + '">' + out + '</g>';
  }
  // ── 합·충·형 ──
  var sameClash = function (P, r) { return r.t === 'strain' && P.sc.rels.some(function (q) { return q.t === 'clash' && q.its.length === r.its.length && q.its.every(function (x) { return r.its.indexOf(x) >= 0; }); }); };
  function relations(P, byPos) {
    var out = '', moves = {};
    P.sc.rels.slice(0, 4).forEach(function (r, i) {
      var its = r.its.map(function (x) { return byPos[x.pos]; }).filter(Boolean); if (its.length < 2) return;
      var a = anchor(its[0]), b = anchor(its[1]), mx = (a[0] + b[0]) / 2, my = Math.max(16, Math.min(a[1], b[1]) - 30 - i * 10);
      var d = 'M' + f1(a[0]) + ' ' + f1(a[1]) + ' Q' + f1(mx) + ' ' + f1(my) + ' ' + f1(b[0]) + ' ' + f1(b[1]), pid = id('p' + i);
      if (r.t === 'bond') {
        var col = r.el != null ? EL_COL[r.el] : '#B98A2E';
        out += '<path d="' + d + '" fill="none" stroke="#FFFFFF" stroke-width="5" opacity=".5" stroke-linecap="round"/><path id="' + pid + '" d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round" opacity=".85"/>' +
          '<circle r="7" fill="' + url('glowW') + '"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear"><mpath href="#' + pid + '"/></animateMotion></circle>' +
          '<circle r="3.6" fill="' + col + '"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear"><mpath href="#' + pid + '"/></animateMotion></circle>';
        its.forEach(function (it, j) { if (!moves[it.pos]) moves[it.pos] = (it.x < (j ? its[0] : its[1]).x) ? 'mss-pull-r' : 'mss-pull-l'; });
      } else if (r.t === 'clash') {
        out += '<path d="' + d + '" fill="none" stroke="#B3261E" stroke-width="1.6" stroke-dasharray="10 4" opacity=".55"/>';
        var sx = (a[0] + b[0]) / 2, sy = (a[1] + b[1]) / 2 - 20;
        out += '<g class="mss-spark"><circle cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="18" fill="' + url('glow') + '"/><polygon points="' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { var rr = k % 2 ? 5 : 15, an = k * Math.PI / 5; return f1(sx + Math.cos(an) * rr) + ',' + f1(sy + Math.sin(an) * rr); }).join(' ') + '" fill="#E0533A"/><circle cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="3.5" fill="#FFF4D6"/></g>';
        its.forEach(function (it) { moves[it.pos] = 'mss-shake'; });
      } else {
        if (sameClash(P, r)) return;   // 같은 두 글자의 충이 이미 그려지면 형은 생략
        out += '<path d="' + d + '" fill="none" stroke="#8E3A5C" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round" opacity=".75"/>';
        its.forEach(function (it) { if (!moves[it.pos]) moves[it.pos] = 'mss-tense'; });
      }
    });
    return { svg: out, moves: moves };
  }

  var CSS = '.mss{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 6px 22px rgba(40,34,20,.14)}' +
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
    opt = opt || {}; var P = plan(spec); if (!P) return '';
    U = String(opt.uid || 'a').replace(/[^a-z0-9]/gi, '') || 'a';
    var main = P.items.filter(function (x) { return x.main; })[0];
    var byPos = {}; P.items.forEach(function (x) { byPos[x.pos] = x; });
    var R = relations(P, byPos);
    var title = esc(P.A ? P.A.headline : '사주 물상 풍경');
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="mss" role="img" aria-label="' + title + '" data-v="' + VERSION + '">' +
      '<title>' + title + '</title><style>' + CSS + '</style>' + defs(P);
    out += '<g class="mss-bg">' + background(P) + '</g>';
    if (isSky(main.stem)) out += '<g class="mss-reflect">' + (main.stem === 9 ? pond(main.x, LAYOUT.day.y, 0.8) : '<ellipse cx="' + main.x + '" cy="' + (LAYOUT.day.y - 8) + '" rx="130" ry="22" fill="' + url('glow') + '"/>') + '</g>';   // 하늘의 주인공(해·비)이 비추거나 고이는 땅
    var order = P.items.filter(function (x) { return !x.main; }).sort(function (a, b) { return a.y - b.y; }).concat([main]);
    var labels = '';
    order.forEach(function (it) {
      var mv = R.moves[it.pos] || '', inner = glyph(it.stem, it.x, it.y, it.s, P.snow, it.main);
      if (SWAY[it.stem] && !mv) inner = '<g class="mss-sway">' + inner + '</g>';
      out += '<g class="mss-intro mss-i-' + it.pos + '">';
      out += '<g class="mss-it mss-' + it.pos + (it.main ? ' mss-main' : '') + (mv ? ' ' + mv : '') + '" data-pos="' + it.pos + '" data-stem="' + it.stem + '">' + inner + '</g></g>';
      var an = anchor(it), ly = isSky(it.stem) ? an[1] + (it.main ? 58 : 36) * (it.main ? 1 : it.s * 1.4) : it.y + 14;
      ly = Math.min(H - 26, ly);
      var lt = it.main ? '나 · ' + STEM_HJ[it.stem] : POS_KO[it.pos] + ' ' + STEM_HJ[it.stem];
      var lw = lt.length * (it.main ? 13 : 11) + 18, hh = it.main ? 23 : 19;
      labels += '<g class="mss-lab"><rect x="' + f1(it.x - lw / 2) + '" y="' + f1(ly + 1.5) + '" width="' + lw + '" height="' + hh + '" rx="' + (hh / 2) + '" fill="#1E1E1A" opacity=".18" filter="' + url('soft') + '"/><rect x="' + f1(it.x - lw / 2) + '" y="' + f1(ly) + '" width="' + lw + '" height="' + hh + '" rx="' + (hh / 2) + '" fill="' + (it.main ? '#2A2722' : '#FFFFFF') + '" opacity="' + (it.main ? 0.9 : 0.88) + '"/><text x="' + f1(it.x) + '" y="' + f1(ly + (it.main ? 15.5 : 13.5)) + '" text-anchor="middle" font-size="' + (it.main ? 13 : 11) + '" font-weight="700" fill="' + (it.main ? '#FFF6E2' : '#3E3A33') + '">' + esc(lt) + '</text></g>';
    });
    out += '<g class="mss-rel mss-intro-f">' + R.svg + '</g>';
    out += '<g class="mss-fx">' + weather(P) + drift(P) + motes(P) + '</g>' + timeLight(P) + incoming(P, main) + '<g class="mss-labs">' + labels + '</g>';
    // 없는 오행: 점선 빈자리
    P.absent.forEach(function (e, i) {
      var x = 18 + i * 66, y = 336;
      out += '<g class="mss-absent" data-el="' + e + '"><rect x="' + (x - 4) + '" y="' + (y - 14) + '" width="60" height="28" rx="14" fill="#FFFFFF" opacity=".7"/><circle cx="' + (x + 10) + '" cy="' + y + '" r="9" fill="none" stroke="' + EL_COL[e] + '" stroke-width="1.5" stroke-dasharray="3 3"/><text x="' + (x + 10) + '" y="' + (y + 4) + '" text-anchor="middle" font-size="11" fill="' + EL_COL[e] + '">' + EL_HJ[e] + '</text><text x="' + (x + 24) + '" y="' + (y + 4) + '" font-size="11" fill="#5F5E5A">없음</text></g>';
    });
    out += '<rect width="' + W + '" height="' + H + '" fill="' + url('vig') + '" pointer-events="none"/><rect width="' + W + '" height="' + H + '" filter="' + url('grain') + '" opacity=".35" pointer-events="none"/>';
    return out + '</svg>';
  }

  // ── 그림 아래 쉬운 말(두 줄) ──
  function text(spec) {
    var P = plan(spec); if (!P || !P.A) return null;
    var A = P.A, NEED_SAY = ['자라날 새싹(나무)', '따뜻한 햇살(불)', '발 디딜 단단한 흙', '단단한 바위(쇠)', '시원한 물'];
    var second = P.need == null ? A.season + '.' : (P.needAbsent ? '오른쪽 멀리서 다가오는 ' : '오른쪽에서 들어오는 ') + NEED_SAY[P.need] + (ga(NEED_SAY[P.need]) ? '이' : '가') + (P.isYong ? ' 이 사주에 가장 필요한 기운이에요' : ' 이 사주에 도움이 되는 기운이에요') + (P.needAbsent ? ' — 원국에 없어 살면서 밖에서 채워 가요.' : '.');
    return { headline: A.headline, line: second, season: A.season };
  }
  // ── 그림 읽는 법(만세력: 상담자용이라 명리 용어 함께) ──
  function legend(spec) {
    var P = plan(spec); if (!P) return [];
    var s = P.spec, out = [], main = P.sc.main, mB = s.pillars.month.b;
    var air = { C: '몹시 차가움(눈)', c: '서늘함(서리·눈발)', m: '', h: '따뜻함(햇빛 막)', H: '뜨거움(아지랑이)' }[P.tb], wet = { W: '몹시 습함(짙은 안개)', w: '촉촉함(옅은 안개)', m: '', d: '건조함(갈라진 땅)', D: '메마름(갈라진 땅)' }[P.hb];
    out.push({ k: '주인공', t: '가운데 ' + main.obj.short + ' = 일간 ' + STEM_HJ[main.stem] + EL_KO[main.el] + '. 크기는 ' + EL_KO[main.el] + ' 기운 ' + P.R[main.el] + '%를 따라요.' });
    out.push({ k: '계절·빛', t: '하늘과 땅 색 = 월지 ' + BR_HJ[mB] + '(' + SEASON[P.seasonKey].name + ')' + (air || wet ? '. 날씨 = 조후 ' + [air, wet].filter(Boolean).join(' · ') : '') + '.' });
    if (P.hourB != null) out.push({ k: '하루의 빛', t: '시지 ' + BR_HJ[P.hourB] + ' = ' + { night: '밤(별빛)', dawn: '새벽(분홍 지평선)', dusk: '해 질 무렵(노을)', day: '낮' }[P.tod] + '. 판정과는 상관없는 분위기예요.' });
    var amt = ['지평선 숲 그루 수', '하늘의 해 크기', '뒤 능선 높이', '바위 수', '강 폭'];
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
