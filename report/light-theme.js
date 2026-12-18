/* 밝은 테마(2026-12-18 사용자 "전체 장을 밝은 테마로 — 전수적으로 세세하게, 글씨 안 보이지 않게" · "마이페이지도") — 상세풀이·신년운세·마이페이지·궁합 공용
   색이 CSS 십여 개와 스크립트 수십 개(<style> 주입·style="" ·SVG 속성)에 흩어져 있어, 파일마다 덮지 않고 한 곳에서 바꾼다.
   1) 규칙 변환: 실린 스타일시트의 색을 읽어 밝은 바탕용 값으로 바꾼 덮어쓰기(html.lt …)를 만든다. 나중에 끼어드는 <style>도 따라간다.
   2) 안전망: 화면에 그려진 글자마다 실제 배경과의 명암비를 재서 4.5 미만이면 같은 색조로 진하게(어두운 단추 위면 밝게) 고친다.
   DARK 구역(입장 영상·그림 패널·영상)은 어두운 그대로 둔다. ?theme=dark 로 예전 색을 볼 수 있다.
   <html data-light="reader|newyear|me|compat">: me 는 #/me 화면일 때만 켠다(허브는 한 페이지에 여러 화면이 산다). 색 규칙은 tests/light-theme-sim.cjs 로 확인한다. */
(function (root) {
  'use strict';
  var PAGE = '#e9eeee', CARD = '#f8f9f7', INK = '#20272b', INK2 = '#3d494f', INK3 = '#586469', NAMED = { white: '#ffffff', black: '#000000' };
  var DARK = '.xp-intro,#v-awk,#v-cinema,#v-gate,#intro,.mt-intro,.reading-panel,[data-reading-panel],.lt-dark,video,canvas,dialog.hm-box';
  var SKIP = /\.xp-intro|#v-awk|#v-cinema|#v-gate|\.awk|\.cn-|\.gate\b|#intro|\.reading-panel|\.pw-|\.paywall|\.ny-pro|\.mt-intro|::selection|\.lt-/;
  // ── 색 셈
  function parse(s) {
    s = String(s).trim().toLowerCase(); if (NAMED[s]) s = NAMED[s]; var m;
    if ((m = /^#([0-9a-f]{3,8})$/.exec(s))) { var h = m[1]; if (h.length < 5) h = h.replace(/./g, '$&$&'); if (h.length !== 6 && h.length !== 8) return null; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]; }
    if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(s))) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4] / (m[5] ? 100 : 1)];
    if ((m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(s))) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]];
    return null;
  }
  function str(c) { var r = c.slice(0, 3).map(function (x) { return Math.max(0, Math.min(255, Math.round(x))); }); return c[3] >= 0.995 ? 'rgb(' + r.join(', ') + ')' : 'rgba(' + r.join(', ') + ', ' + Math.round(c[3] * 1000) / 1000 + ')'; }
  function hsl(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l, d]; }
  function rgb(h, s, l, a) { var f = function (n) { var k = (n + h / 30) % 12, q = s * Math.min(l, 1 - l); return 255 * (l - q * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4), a == null ? 1 : a]; }
  function lum(c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function over(a, b) { var t = a[3]; return [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t), 1]; }
  // 같은 색조로 배경 bg 에서 need 이상 읽히는 색
  function readable(c, bg, need) {
    if (ratio(c, bg) >= need) return c; var k = hsl(c), dark = lum(bg) > 0.2, l = k[2], i, t;
    for (i = 0; i < 60; i++) { l += dark ? -0.02 : 0.02; t = rgb(k[0], k[1], Math.max(0, Math.min(1, l))); if (ratio(t, bg) >= need) return t; }
    return dark ? [0, 0, 0, 1] : [255, 255, 255, 1];
  }
  var card = parse(CARD);
  function ink(c, need) { // 글자
    if (c[3] < 0.05) return c; var k = hsl(c), full = [c[0], c[1], c[2], 1];
    if (ratio(full, card) >= 4.5) return c;
    if (k[3] < 0.2 && k[2] > 0.5) { var v = k[2] * (0.35 + 0.65 * c[3]); return parse(v >= 0.8 ? INK : v >= 0.64 ? INK2 : INK3); }
    return readable(full, card, need || 5);
  }
  function bg(c) { // 배경
    var k = hsl(c), a = c[3]; if (a < 0.01) return c;
    if (k[3] < 0.12 && k[2] > 0.8 && a < 0.35) return [40, 62, 72, Math.min(0.12, a * 0.9)];            // 흰빛 얇은 막 → 먹빛 얇은 막
    if (k[2] >= 0.35 || (k[1] > 0.45 && k[2] > 0.18 && k[3] > 0.25 && a > 0.6)) return c;                   // 밝은 바탕·진한 단추(붉은 낙관색)는 그대로
    if (k[3] < 0.14 || k[2] < 0.12) return k[2] < 0.045 ? (a < 0.6 ? [40, 62, 72, a * 0.16] : parse(PAGE).slice(0, 3).concat(a)) : parse(CARD).slice(0, 3).concat(a);
    return rgb(k[0], Math.min(0.4, k[1] * 0.5), 0.93, a);
  }
  function line(c) { var k = hsl(c); if (c[3] < 0.02) return c; if (k[3] < 0.22 || k[2] < 0.35) return [52, 72, 80, k[2] < 0.35 ? 0.2 : Math.max(0.14, Math.min(0.5, c[3] * 0.5))]; return k[2] > 0.5 ? rgb(k[0], Math.min(k[1], 0.6), 0.45, c[3]) : c; }
  function shadow(c) { var k = hsl(c); return k[2] < 0.35 ? [40, 62, 72, c[3] * 0.22] : [c[0], c[1], c[2], c[3] * 0.4]; }
  function stroke(c) { if (c[3] < 0.5) return line(c); var f = [c[0], c[1], c[2], 1]; if (hsl(c)[2] < 0.2) return line(c); return readable(f, card, 3).slice(0, 3).concat(c[3]); }
  function fill(c) { return hsl(c)[2] < 0.3 ? bg(c) : stroke(c); }
  function vari(c) { return hsl(c)[2] < 0.35 ? bg(c) : ink(c); }
  var COL = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|color\(srgb [^()]*\)|\b(?:white|black)\b/gi;
  function kind(p) { if (p.slice(0, 2) === '--') return /bg|panel|card|wash|tint/.test(p) ? bg : /(^--|-)(bd|line|rule|faint|border)/.test(p) ? line : vari; if (/^(color|-webkit-text-fill-color|caret-color)$/.test(p)) return ink; if (/^background/.test(p)) return bg; if (/shadow$/.test(p)) return shadow; if (p === 'fill' || p === 'stop-color') return fill; if (p === 'stroke') return stroke; if (/^(border|outline|column-rule|text-decoration)/.test(p)) return line; return null; }
  // 오행 수(水)는 검은색(2026-12-18 사용자). 어두운 바탕에서 보이게 파랑으로 쓰던 값들을 밝은 바탕에서는 먹색으로 되돌린다
  var WATER = { '74,122,181': 1, '63,111,168': 1, '86,107,136': 1, '127,156,201': 1, '111,143,196': 1, '106,143,234': 1, '79,127,214': 1, '91,141,239': 1, '90,127,191': 1, '111,147,234': 1 };
  function water(c) { var k = c.slice(0, 3).join(); return WATER[k] ? [35, 39, 46, c[3]] : k === '143,176,232' ? [75, 95, 107, c[3]] : null; }   // 뒤엣것은 어두운 화면의 강조 파랑(#8fb0e8): 그대로 진하게 하면 형광 파랑이 되어 회청색으로
  // 오행 막대 색(--t 같은 변수로만 오는 값): 수=먹색, 금=은회색
  var EL = { '106,143,234': [35, 39, 46], '201,206,217': [154, 166, 178], '216,222,233': [154, 166, 178] };
  function elem(p, c) { var e = p.slice(0, 2) === '--' && EL[c.slice(0, 3).join()]; return e ? e.concat(c[3]) : null; }
  function value(p, v) { var f = kind(p); if (!f || !v) return v; if (p === 'text-shadow') return 'none'; return v.replace(COL, function (m) { if (/url\(/i.test(m)) return m; var c = parse(m); return c ? str(water(c) || elem(p, c) || f(c)) : m; }).replace(/url\([^)]*\)/g, function (u) { return u; }); }
  function val(p, v) { return /url\(/i.test(v) ? v.split(/(url\((?:"[^"]*"|'[^']*'|[^)]*)\))/).map(function (x, i) { return i % 2 ? x : value(p, x); }).join('') : value(p, v); }

  var T = { parse: parse, ratio: ratio, over: over, readable: readable, ink: ink, bg: bg, line: line, value: val, hsl: hsl, str: str, PAGE: PAGE, CARD: CARD };
  if (/[?&]ltlog/.test((root.location || {}).search || '')) T.log = [];   // 점검용: 안전망이 고친 글자 기록
  root.LightTheme = T; if (typeof module !== 'undefined' && module.exports) module.exports = T;
  var doc = root.document; if (!doc || !doc.documentElement) return;
  var H = doc.documentElement, MODE = H.getAttribute('data-light'); if (!MODE || /[?&]theme=dark\b/.test(root.location.search)) return;

  // ── 1) 규칙 변환
  var SHORT = ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'outline', 'box-shadow', 'text-shadow'];
  function sel(s) { var d = 0, o = [], b = ''; for (var i = 0; i < s.length; i++) { var ch = s[i]; if (ch === '(' || ch === '[') d++; if (ch === ')' || ch === ']') d--; if (ch === ',' && !d) { o.push(b); b = ''; } else b += ch; } o.push(b); return o.map(function (x) { x = x.trim(); return SKIP.test(x) ? '' : /^(html|:root)\b/.test(x) ? x.replace(/^(html|:root)/, 'html.lt') : PRE + x; }).filter(Boolean).join(','); }
  var PRE = MODE === 'compat' ? ':where(html.lt) ' : 'html.lt ';   // 궁합: compat.css 가 love-compat.js 의 lc-* 를 더 센 선택자로 지우므로(background:none 등) 원래 세기를 그대로 지킨다
  var dark0 = '';
  function decls(st) {
    var out = '', seen = {};
    for (var i = 0; i < st.length; i++) {
      var p = st[i], v = st.getPropertyValue(p), pr = st.getPropertyPriority(p);
      if (!v) { SHORT.forEach(function (q) { if (!seen[q] && (p.indexOf(q + '-') === 0 || q === 'border-color' && /^border-.*-color$/.test(p))) { var w = st.getPropertyValue(q); if (w && w.match(COL)) { seen[q] = 1; var x = val(q, w); if (x !== w) out += q + ':' + x + (st.getPropertyPriority(q) ? '!important' : '') + ';'; } } }); continue; }
      if (!kind(p)) continue; var n = val(p, v); if (n !== v) out += p + ':' + n + (pr ? '!important' : '') + ';';
    }
    return out;
  }
  function rules(list) {
    var o = ''; for (var i = 0; i < list.length; i++) { var r = list[i];
      if (r.type === 1) { if (!r.selectorText || /^html\.lt\b/.test(r.selectorText)) continue; if (/^(:root|html)$/.test(r.selectorText)) for (var k = 0; k < r.style.length; k++) if (r.style[k].slice(0, 2) === '--') dark0 += r.style[k] + ':' + r.style.getPropertyValue(r.style[k]) + ';'; var s = sel(r.selectorText), d = s && decls(r.style); if (d) o += s + '{' + d + '}'; }
      else if (r.type === 4) { var m = rules(r.cssRules); if (m) o += '@media ' + r.conditionText + '{' + m + '}'; } else if (r.type === 12) { var u = rules(r.cssRules); if (u) o += '@supports ' + r.conditionText + '{' + u + '}'; } }
    return o;
  }
  var done = typeof WeakMap === 'function' ? new WeakMap() : null, box = null, top = null;
  function sheets() {
    var add = ''; [].forEach.call(doc.styleSheets, function (s) { var n = s.ownerNode; if (!n || n === box || n === top || n.closest && n.closest('[data-lt-skip],[data-lt-keep]')) return; var l; try { l = s.cssRules; } catch (e) { return; } if (!l || done.get(n) === l.length) return; done.set(n, l.length); add += rules(l); });
    if (!add && box) return; if (!box) { box = doc.createElement('style'); box.id = 'lt-gen'; top = doc.createElement('style'); top.id = 'lt-top'; }
    box.textContent += add; top.textContent = 'html.lt :is(' + DARK + '){' + dark0 + '}html.lt .xp-intro{color:var(--ink)}html.lt :is(#v-awk,#v-cinema,#v-gate){background-color:#080b0f;color:var(--ink)}' + HAND;
    (doc.head || H).appendChild(box); doc.head.appendChild(top);
  }
  // 손으로 정한 곳: 바탕·카드·단추처럼 계산보다 뜻이 먼저인 자리
  var HAND = 'html.lt{color-scheme:light;background:' + PAGE + '}html.lt body{background-color:' + PAGE + ';color:' + INK + '}html.lt *{text-shadow:none}'
    + 'html.lt{--hook-red:#b8301f}html.lt :is(.mb-row,.me-row){opacity:1!important}html.lt :is(.rt-col .rt-plot,.rt-col .rt-lab,.rt-lab,.rt-age,.rt-tag,.rp-item,.rt-tag b,.rk-s small,.tev-why,.rp-when,.rp-tone,.rt-legend small,.u-nh small,.u-ns,.u-nb,.u-ruler li,.fx-stamp,.tev-fit){opacity:1!important}html.lt .rt-col :is(.rt-plot,.rt-lab){filter:none!important}html.lt .rt-col.is-past .rt-bar{opacity:.4}'
    // 신년운세 뒤 배경: 검은 산·해·달은 한지 위 옅은 먹 그림으로
    + 'html.lt .ny-sky{background:' + PAGE + '}html.lt .ny-sky>i{opacity:.1!important}html.lt .ny-sky.ny-sky-img{background-image:none!important}html.lt .ny-sky.ny-sky-img::after{display:none}'
    // 주 단추(붉은 낙관색)
    + 'html.lt :is(.ny-go,.ny-btn:not(.ghost)){background:#b23a2c!important;border-color:#b23a2c!important;color:#fff!important}html.lt .ny-btn[disabled]{opacity:.6}html.lt .pcv-el{opacity:1!important}html.lt .fx-mt.is-hi i em{background:#2b4a7a!important}html.lt #hub#hub .me-danger{color:#8e2a22!important;opacity:1!important}'
    // 상세풀이 위 막대·장 고르기 줄·시작 단추
    + 'html.lt :is(.bar,#wstrip){background:'+PAGE+'!important}html.lt #wstrip.ws-h{box-shadow:0 -60px 0 '+PAGE+'!important}html.lt :is(.td-foot,.td-rct span,.seal-mark){opacity:1!important}html.lt button.seal-next[data-seal-next]{background:#a8332a!important;border-color:#8e2a22!important;color:#fff!important}html.lt .seal-next :is(b,small,i){color:#fff!important;opacity:1!important}html.lt .seal-actions button:not(.seal-next){color:'+INK+'!important}html.lt .xp-red{background:#b23a2c!important;border-color:#b23a2c!important;color:#fff!important}'
    // 궁합 단독 화면: 낙관·주 단추 흰 글자, 입력 칸은 흰 종이
    + 'html.lt .cp-seal,html.lt .cp-root .btn.lc-primary{color:#fff!important}html.lt .cvm-h{opacity:1}html.lt .cvm:not(.g) .cvm-b{background:#b8321f}html.lt .cvm.g .cvm-b{background:#2f7a49}'
    // 명식 나란히 보기: 오행 칸은 뚜렷한 색 + 읽히는 글자
    + 'html.lt [data-element="금"]{--element-color:#9aa6b2!important}'
    // 궁합 결과(2026-12-19): 배지는 모두 진한 바탕+흰 글자, 탁한 회색 카드는 흰 카드
    + 'html.lt :is(.cv-chip,.cvp-rib .c-g,.c-g .cvp-badge,.cvp-g dt.tr,.cvp-yrs .c-g .cvp-mini){background:#2c7549!important;color:#fff!important}html.lt :is(.cv-chip.b,.cvp-rib .c-b,.c-b .cvp-badge,.cvp-g dt.ca,.cvp-yrs .c-b .cvp-mini){background:#b23a2c!important;color:#fff!important}html.lt :is(.cvp-rib .c-m,.c-m .cvp-badge,.cvp-yrs .c-m .cvp-mini){background:#8f6114!important;color:#fff!important}html.lt .cvp-rib :is(.c-g,.c-b,.c-m) *{color:#fff!important;opacity:1!important}html.lt .cvp-leg .c-g::before{background:#2c7549!important}html.lt .cvp-leg .c-b::before{background:#b23a2c!important}html.lt .cvp-leg .c-m::before{background:#8f6114!important}'
    + 'html.lt .cvp-card{background:#fff;border-top-color:#c9d3d7;border-right-color:#c9d3d7;border-bottom-color:#c9d3d7}html.lt :is(.cvp-rib .c-n,.c-n .cvp-badge,.c-n .cvp-mini,.cvp-g dt.sc,.cvp-who span){background:#dfe6e8!important;color:#20272b!important}html.lt .cvm-b{color:#fff!important}html.lt :is(.gd-card,.cvm){background:#fff!important}html.lt .gd-pair{background:#fff!important}html.lt :is(.gd-p,.gd-row){background:#f5f8f9!important}html.lt .gd-tip{background:#edf1f3!important}html.lt .gd-arr{background:#e4eaec!important}html.lt .nc-gt tbody th{background:#e9eeee!important}html.lt .lg-m:not(.is-care){background:#fff!important}html.lt .lc-acts .lc-btn:not(.lc-primary){background:#fff!important;border-color:#b9c5ca!important}'
    // 신년운세: 장 이름의 형광 파랑 → 낙관색, 낙관 글자는 흰색
    + 'html.lt :is(.ny-kick,.ny-stage .nr-ch){color:#9a3226!important}html.lt .ny-gua .num::after{color:#fff!important}'
    + 'html.lt .nc-dark{--wood:#2f7d55;--wood-on:#fff;--fire:#c2412d;--fire-on:#fff;--earth:#e2bb62;--earth-on:#2a2100;--metal:#cfd7e0;--metal-on:#1d2230;--water:#23272e;--water-on:#fff}html.lt .nc-dark .nc-tg{opacity:1}html.lt .cp-top{background:rgba(233,238,238,.9)!important}html.lt .cp-root :is(input[type=text],input[data-f=name],select,textarea){background:#fdfdfb!important;color:'+INK+'!important;border-color:rgba(52,72,80,.34)!important}';

  // ── 2) 그려진 것 손보기
  function inlineFix(e) {
    if (e.closest(DARK + ',[data-lt-keep]')) return; var st = e.getAttribute('style');
    if (st && st.indexOf('lt-ok') < 0 && st.match(COL)) { for (var i = 0, ps = [].slice.call(e.style); i < ps.length; i++) { var p = ps[i], v = e.style.getPropertyValue(p); if (v && kind(p)) { var n = val(p, v); if (n !== v) e.style.setProperty(p, n, e.style.getPropertyPriority(p)); } } e.style.setProperty('--lt-ok', '1'); }
    if (e.ownerSVGElement || e.tagName === 'svg') ['fill', 'stroke', 'stop-color'].forEach(function (a) { var v = e.getAttribute(a); if (v && !e.hasAttribute('data-lt-' + a) && v.match(COL)) { e.setAttribute('data-lt-' + a, v); e.setAttribute(a, val(a, v)); } });
  }
  function backing(e) { // 글자 뒤의 실제 배경색. 그림 위면 null
    var stack = [], n = e; while (n && n.nodeType === 1) { var c = getComputedStyle(n), b = parse(c.backgroundColor); if (/url\(/.test(c.backgroundImage) && !/svg/.test(c.backgroundImage)) return null;
      if (c.backgroundImage !== 'none' && c.webkitBackgroundClip !== 'text') { var g = (c.backgroundImage.match(COL) || []).map(parse).filter(Boolean); if (g.length) { var m = [0, 0, 0, 0], ga = 0; g.forEach(function (x) { ga += x[3]; }); g.forEach(function (x) { for (var i = 0; i < 3; i++) m[i] += x[i] * x[3] / (ga || 1); }); m[3] = ga / g.length; stack.push(m); if (m[3] > 0.97) break; } }
      if (b && b[3] > 0) { stack.push(b); if (b[3] > 0.97) break; } n = n.parentElement; }
    var out = parse(PAGE); while (stack.length) out = over(stack.pop(), out); return out;
  }
  var wait = [], wt = 0;
  function late() { wt = 0; var q = wait; wait = []; if (on) q.forEach(function (e) { if (e.isConnected) guard(e); }); }
  function guard(e) {
    var has = false; for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) { has = true; break; } if (!has || e.closest(DARK + ',[data-lt-keep],.pw-sheet,script,style,option')) return;
    if (!e.getClientRects().length) return;   // 접혀 있거나 가려진 것은 펼쳐질 때(open·hidden·class 변화) 잰다
    var svg = !!e.ownerSVGElement, c = getComputedStyle(e), f = parse(svg ? c.fill : c.color), b; if (!f) return; b = svg ? svgBack(e) : backing(e); if (!b) return;
    var o = 1, x = e; while (x && x.nodeType === 1 && x !== H) { var z = getComputedStyle(x), q = +z.opacity; if (q < 1 && z.animationName === 'none' && !(/opacity|all/.test(z.transitionProperty) && /[1-9]/.test(z.transitionDuration))) o *= q; x = x.parentElement;   // 나타나는 효과가 걸린 것은 다 보인 때로 잰다
      if (o < 0.12) break; } if (o < 0.12) o = 1;   // 아직 안 나타난 요소는 다 보인 때로 잰다
    var big = parseFloat(c.fontSize) >= 24 || parseFloat(c.fontSize) >= 18.6 && +c.fontWeight >= 700, need = big ? 3.2 : 4.5, seen = over([f[0], f[1], f[2], f[3] * o], b);
    if (ratio(seen, b) >= need) return;
    if (o < 1 && e.__lto !== o && ratio(over([f[0], f[1], f[2], f[3]], b), b) >= need) { e.__lto = o; wait.push(e); if (!wt) wt = root.setTimeout(late, 700); return; }   // 서서히 나타나는 중이면 투명도가 멈출 때까지 기다렸다가 잰다
    T.fixed = (T.fixed || 0) + 1; if (T.log) T.log.push([e.tagName + '.' + (e.getAttribute('class') || ''), e.textContent.trim().slice(0, 24), str(f), str(b), Math.round(ratio(seen, b) * 10) / 10]);
    var t = [f[0], f[1], f[2], 1], k = hsl(t), i = 0, dk = lum(b) > 0.2; while (i++ < 50 && ratio(over([t[0], t[1], t[2], o], b), b) < need + 0.1) t = rgb(k[0], k[1], Math.max(0, Math.min(1, k[2] + (dk ? -0.02 : 0.02) * i)));
    if (ratio(over([t[0], t[1], t[2], o], b), b) < need) { e.style.setProperty('opacity', '1', 'important'); t = readable([f[0], f[1], f[2], 1], b, need + 0.2); }   // 흐리게 한 글자는 진한 색으로도 모자라면 흐림을 푼다
    e.style.setProperty(svg ? 'fill' : 'color', str(t), 'important');
  }
  function svgBack(e) { var s = e.ownerSVGElement; while (s.ownerSVGElement) s = s.ownerSVGElement; var r = e.getBoundingClientRect && s.getBoundingClientRect().width ? e.getBoundingClientRect() : null, b = backing(s); if (!b || !r || !r.width) return b; var x = r.left + r.width / 2, y = r.top + r.height / 2;
    [].forEach.call(s.querySelectorAll('rect,circle,polygon,ellipse'), function (q) { if (!(q.compareDocumentPosition(e) & 4)) return; var c = getComputedStyle(q), f = parse(c.fill); if (!f || f[3] * +c.fillOpacity * +c.opacity < 0.05) return; var k = q.getBoundingClientRect(); if (k.left <= x && k.right >= x && k.top <= y && k.bottom >= y) b = over([f[0], f[1], f[2], f[3] * c.fillOpacity * c.opacity], b); }); return b; }
  function scan(r) { if (!on || !r || r.nodeType !== 1) return; var l = [r].concat([].slice.call(r.querySelectorAll('*'))); l.forEach(inlineFix); l.forEach(guard); }
  T.scan = scan;

  // ── 켜기
  var on = false;
  function set(v) { if (v === on) return; on = v; H.classList.toggle('lt', v); var m = doc.querySelector('meta[name=theme-color]'); if (m) { m.__d = m.__d || (MODE === 'me' ? '#080A11' : m.content); m.content = v ? PAGE : m.__d; if (v && MODE === 'me') root.setTimeout(function () { if (on) m.content = PAGE; }, 80); } if (v) { sheets(); later(doc.body); } }
  var queue = [], timer = 0; function later(n) { if (!n) return; queue.push(n); if (!timer) timer = root.setTimeout(flush, 30); }
  function flush() { timer = 0; var q = queue; queue = []; if (!on) return; sheets(); q = q.filter(function (n, i) { return n.isConnected && !q.some(function (m, j) { return m !== n && m.contains(n) || m === n && j < i; }); }); q.forEach(scan); }
  function want() { return MODE !== 'me' || /^#\/me\b/.test(root.location.hash); }
  set(want()); root.addEventListener('hashchange', function () { set(want()); });
  new root.MutationObserver(function (ms) { if (!on) return; ms.forEach(function (m) { if (m.type === 'childList') [].forEach.call(m.addedNodes, function (n) { if (n === box || n === top) return; if (n.nodeType === 1) later(/^(STYLE|LINK)$/.test(n.tagName) ? doc.body : n); else if (n.nodeType === 3 && m.target.nodeType === 1) later(m.target); }); else if (m.target !== H) later(m.target); }); }).observe(H, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open', 'hidden', 'aria-selected', 'aria-current', 'aria-pressed'] });
  doc.addEventListener('load', function (e) { if (on && e.target && e.target.tagName === 'LINK') later(doc.body); }, true);
})(typeof window !== 'undefined' ? window : globalThis);
