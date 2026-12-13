/* 동의보감·본초강목 몸 밥상(2026-12-13): 건강 장에 붙는 '내 몸에 맞는 음식·차·계절 생활' 카드.
 *  · 사용자 요청: "건강 관련 내용이나 음식 추천은 동의보감·본초강목·한방의학 자료를 다 모아서 더 고도화".
 *  · 자료: report/v2/herbal-foods-data.js (R.HerbalFoodsData) — 식재료마다 성질(한·량·평·온·열)·맛·귀경·옛 기록(우리말로 풀어 씀)·조심·출처.
 *  · 사주 → 몸 읽기: 원국 한난(ch.climate.temp)·조습(hum), 오행 비율(ch.weights.pct)에서 가장 적은 기운의 장부, 통합 용신(sd.usefulElements).
 *    계산을 새로 하지 않고 엔진 값만 읽는다.
 *  · 효능·치료를 말하지 않는다. "옛 책에 이렇게 적혀 있어요"로만 쓰고, 지병·약 복용·임신 중이면 의사·한의사와 먼저 상의하라는 안내를 붙인다.
 *  · 붙는 장: 건강 및 사고수(timeline_self_35) 본문 뒤 = 몸 밥상, 나는 언제 쉽게 지칠까(timeline_self_h2) = 지칠 때 차, 올해·이번 달 몸 챙길 때(timeline_self_h4) = 계절 생활.
 *  · Node: module.exports = api(검사용). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'herbal-body-20261213';
  var EL = ['목', '화', '토', '금', '수'], EP = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var ORG = { 목: '간', 화: '심', 토: '비', 금: '폐', 수: '신' };
  var ORG_NAME = { 간: '간·담', 심: '심장', 비: '비위(소화)', 폐: '폐·호흡기', 신: '신장·허리' };
  var ORG2EL = { 간: '목', 담: '목', 심: '화', 소장: '화', 비: '토', 위: '토', 폐: '금', 대장: '금', 신: '수', 방광: '수' };
  var NAT = { 한: { t: -2, w: '찬 성질' }, 량: { t: -1, w: '서늘한 성질' }, 평: { t: 0, w: '순한 성질' }, 온: { t: 1, w: '따뜻한 성질' }, 열: { t: 2, w: '뜨거운 성질' } };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  var bat = function (w) { var s = String(w), c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var josa = function (w, a, b) { return w + (bat(w) ? a : b); };
  function data() { return (R.HerbalFoodsData) || (typeof require === 'function' ? (function () { try { return require('./herbal-foods-data.js'); } catch (e) { return null; } })() : null); }
  function foods() { var d = data(); return d && d.foods ? d.foods : []; }
  // 오행은 맛으로 본다(소문 五入: 신맛→간·목, 쓴맛→심·화, 단맛→비·토, 매운맛→폐·금, 짠맛→신·수). 귀경 칸은 원문 확인이 안 돼 쓰지 않는다.
  var T2E = { 신: '목', 쓴: '화', 단: '토', 매운: '금', 짠: '수' }, E2T = { 목: '신맛', 화: '쓴맛', 토: '단맛', 금: '매운맛', 수: '짠맛' };
  function elOf(f) { return f.el || T2E[(f.taste || [])[0]] || null; }
  function hasEl(f, e) { return (f.taste || []).some(function (t) { return T2E[t] === e; }); }
  function natT(f) { return (NAT[f.nature] || NAT.평).t; }

  // 몸 읽기: 온도(cold/hot/mid)·습(damp/dry/mid)·약한 기운·필요한 기운
  function hs(t) { var h = 0; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; }
  function body(ch, sd) {
    if (!ch || !ch.weights) return null;
    var cl = ch.climate || {}, t = +cl.temp || 0, h = +cl.hum || 0, pct = (ch.weights.pct || []).slice();
    if (pct.length !== 5) return null;
    var weak = 0, strong = 0; pct.forEach(function (v, i) { if (v < pct[weak]) weak = i; if (v > pct[strong]) strong = i; });
    var u = sd && sd.usefulElements, yong = u && !u.fallback ? u.yong : null;
    return { temp: t <= -0.4 ? 'cold' : t >= 0.4 ? 'hot' : 'mid', hum: h >= 0.5 ? 'damp' : h <= -0.5 ? 'dry' : 'mid', t: t, h: h,
      seed: ch.pillars && ch.pillars.day ? String(ch.pillars.day.s) + String(ch.pillars.day.b) : '', pct: pct, weak: EL[weak], weakPct: pct[weak], strong: EL[strong], strongPct: pct[strong], yong: EL.indexOf(yong) >= 0 ? yong : null };
  }
  // 이 몸 온도에 맞는 성질인가: 찬 몸 → 따뜻·순한, 더운 몸 → 서늘·순한, 보통 → 찬·뜨거운 끝만 피함
  function fitsTemp(f, b) { var n = natT(f); return b.temp === 'cold' ? n >= 0 : b.temp === 'hot' ? n <= 0 : Math.abs(n) <= 1; }
  function fitsHum(f, b) {
    var tz = f.taste || [];
    if (b.hum === 'damp') return !(tz.length === 1 && tz[0] === '단') && f.cat !== 'meat';
    if (b.hum === 'dry') return !(tz.indexOf('매운') >= 0 && natT(f) >= 1);
    return true;
  }
  function score(f, b, want) {
    var s = 0, n = natT(f);
    if (want.el && hasEl(f, want.el)) s += elOf(f) === want.el ? 3 : 2;
    if (b.temp === 'cold') s += n > 0 ? 2 : n === 0 ? 1 : -3;
    if (b.temp === 'hot') s += n < 0 ? 2 : n === 0 ? 1 : -3;
    if (f.confidence === 'high') s += 0.5; else if (f.confidence === 'low') s -= 1;
    return s;
  }
  function pick(b, want, n, skip) {
    skip = skip || {};
    var list = foods().filter(function (f) { return !skip[f.name] && !f.contested && (want.cat ? f.cat === want.cat : f.cat !== 'tea' && f.cat !== 'spice') && fitsTemp(f, b) && fitsHum(f, b) && (!want.el || hasEl(f, want.el)) && f.confidence !== 'low'; })
      .map(function (f) { return { f: f, s: score(f, b, want) }; });
    var top = list.reduce(function (m, x) { return Math.max(m, x.s); }, -99);
    list.forEach(function (x) { x.k = x.s >= top - 1.5 ? 1 : 0; });   // 점수가 비슷한 음식끼리는 사주마다 다르게 고른다
    list.sort(function (a, c) { return c.k - a.k || hs(a.f.name + b.seed) - hs(c.f.name + b.seed); });
    var cat = {}, first = [], rest = [];
    list.forEach(function (x) { if (x.k && !cat[x.f.cat]) { cat[x.f.cat] = 1; first.push(x); } else rest.push(x); });   // 갈래(곡식·채소·과일…)가 몰리지 않게
    return first.concat(rest).slice(0, n).map(function (x) { skip[x.f.name] = 1; return x.f; });
  }
  // 덜 먹을 쪽: 몸 온도와 반대 끝 성질
  function lessFoods(b, n) {
    var list = foods().filter(function (f) { var t = natT(f); return !f.contested && f.cat !== 'tea' && f.confidence !== 'low' && (b.temp === 'cold' ? t <= -1 : b.temp === 'hot' ? t >= 1 : Math.abs(t) === 2); });
    list.sort(function (a, c) { return (b.temp === 'hot' ? natT(c) - natT(a) : natT(a) - natT(c)) || (a.name < c.name ? -1 : 1); });
    return list.slice(0, n);
  }
  function bodyLine(b, nm) {
    var tl = b.temp === 'cold' ? josa(nm, '은', '는') + ' 사주가 찬 편이라, 몸을 데우는 따뜻한 성질의 음식이 잘 맞아요. 배가 차거나 손발이 먼저 식는다면 그 신호예요.'
      : b.temp === 'hot' ? josa(nm, '은', '는') + ' 사주가 더운 편이라, 열을 식혀 주는 서늘한 성질의 음식이 잘 맞아요. 얼굴이 쉽게 달아오르고 입이 마른다면 그 신호예요.'
      : josa(nm, '은', '는') + ' 사주의 온도가 고른 편이라, 순한 성질의 음식을 고루 먹는 게 제일 잘 맞아요. 아주 차거나 아주 뜨거운 음식만 몰아 먹지 않으면 돼요.';
    var hl = b.hum === 'damp' ? ' 몸에 습기가 고이기 쉬운 결이라, 단 간식·기름진 음식보다 담백한 음식이 속을 가볍게 해 줘요.' : b.hum === 'dry' ? ' 몸이 쉽게 마르는 결이라, 물기 있는 음식과 목·피부를 촉촉하게 해 주는 음식이 잘 맞아요.' : '';
    return tl + hl;
  }
  function chip(f) {
    var nt = NAT[f.nature] || NAT.평, rec = [];
    if (f.dongui) rec.push('<p><b>동의보감</b> ' + esc(f.dongui) + '</p>');
    if (f.bencao) rec.push('<p><b>본초강목</b> ' + esc(f.bencao) + '</p>');
    if (f.caution) rec.push('<p class="hbm-c"><b>조심</b> ' + esc(f.caution) + '</p>');
    return '<details class="hbm-f"><summary><b>' + esc(f.name) + '</b><span class="hbm-n n' + (nt.t + 2) + '">' + esc(nt.w.replace(' 성질', '')) + '</span><span class="hbm-t">' + esc((f.taste || []).map(function (x) { return x + '맛'; }).join('·')) + '</span></summary>' +
      (rec.length ? rec.join('') : '<p>옛 책 기록을 모으는 중이에요.</p>') + '</details>';
  }
  var NOTE = '동의보감·본초강목 같은 옛 의서의 기록을 우리말로 풀어 옮긴 생활 참고예요. 옛 의서는 몸을 돌보는 일이 매일 먹는 음식에서 시작된다고 봤어요. 다만 사주로 고른 생활 참고이니, 지병이 있거나 약을 먹는 중·임신 중이면 의사·한의사와 먼저 상의하세요.';
  var CSS = '.hbm{margin:6px 0 18px;padding:16px 14px 12px;border:1px solid rgba(127,211,167,.3);border-radius:16px;background:rgba(127,211,167,.04);font-size:14px;line-height:1.6}' +
    '.hbm h4{margin:0 0 4px;font-size:17px;font-weight:800;color:#a9e6c6;word-break:keep-all}.hbm .hbm-sub{margin:0 0 12px;font-size:14px;line-height:1.65;word-break:keep-all}' +
    '.hbm-g{margin:12px 0 4px}.hbm-g>h5{margin:0 0 6px;font-size:14px;font-weight:800;color:#e9e6f2;word-break:keep-all}.hbm-g>h5 small{display:block;font-size:12px;font-weight:600;opacity:.65;margin-top:1px}' +
    '.hbm-why{margin:0 0 8px;font-size:14px;line-height:1.7;word-break:keep-all;color:#dcd8e6}.hbm-why b{color:#a9e6c6}.hbm-less .hbm-why{margin:6px 0 0}.hbm-less .hbm-why b{color:#f6c2bb}' +
    '.hbm-fs{display:grid;gap:6px}.hbm-f{border-radius:10px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.08)}' +
    '.hbm-f summary{list-style:none;cursor:pointer;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:9px 11px}.hbm-f summary::-webkit-details-marker{display:none}' +
    '.hbm-f summary::after{content:"옛 기록 ▾";margin-left:auto;font-size:11.5px;opacity:.55}.hbm-f[open] summary::after{content:"접기 ▴"}' +
    '.hbm-f summary b{font-size:15px}.hbm-n{font-size:11.5px;font-weight:700;border-radius:999px;padding:1px 8px}.hbm-t{font-size:12px;opacity:.65}' +
    '.hbm-n.n0{background:rgba(127,156,201,.25);color:#bcd0ee}.hbm-n.n1{background:rgba(127,156,201,.15);color:#bcd0ee}.hbm-n.n2{background:rgba(255,255,255,.1)}.hbm-n.n3{background:rgba(233,122,112,.18);color:#f6c2bb}.hbm-n.n4{background:rgba(233,122,112,.3);color:#f6c2bb}' +
    '.hbm-f p{margin:0;padding:0 11px 8px;font-size:13.5px;line-height:1.6;word-break:keep-all}.hbm-f p b{font-size:11.5px;margin-right:6px;opacity:.75}.hbm-f .hbm-c{color:#f2b2aa}' +
    '.hbm-less{margin-top:14px;padding:10px 12px;border-radius:10px;border:1px dashed rgba(233,122,112,.5);background:rgba(233,122,112,.06);font-size:13.5px;line-height:1.6;word-break:keep-all}.hbm-less b{color:#f09a91}' +
    '.hbm-season{margin:10px 0 2px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.04);font-size:13.5px;line-height:1.65;word-break:keep-all}.hbm-season b{color:#a9e6c6}' +
    '.hbm-note{margin-top:10px;font-size:11.5px;opacity:.6;line-height:1.5}';
  function css() { var d = root.document; if (!d || d.getElementById('hbm-css')) return; var s = d.createElement('style'); s.id = 'hbm-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function seasonOf(ms) { var m = new Date((ms || Date.now()) + 9 * 3600000).getUTCMonth() + 1; return m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울'; }
  function seasonHtml(b, now) {
    var d = data(), s = seasonOf(now), line = d && d.seasons && d.seasons[s]; if (!line) return '';
    var txt = typeof line === 'string' ? line : line.text || '';
    var add = b.temp === 'cold' && (s === '가을' || s === '겨울') ? ' 찬 사주라 이 계절엔 남보다 한 겹 더 입고, 찬 음료를 줄이는 게 특히 중요해요.' : b.temp === 'hot' && (s === '봄' || s === '여름') ? ' 더운 사주라 이 계절엔 열이 쉽게 차올라요. 한낮 무리와 맵고 기름진 음식을 줄이세요.' : '';
    return '<div class="hbm-season"><b>' + s + '을 나는 법</b> · 황제내경은 ' + esc(txt) + esc(add) + '</div>';
  }
  function wrap(title, sub, inner) { return '<figure class="hbm"><h4>' + esc(title) + '</h4>' + (sub ? '<p class="hbm-sub">' + esc(sub) + '</p>' : '') + inner + '<p class="hbm-note">' + NOTE + '</p></figure>'; }
  function group(h, whyHtml, list) { return list.length ? '<div class="hbm-g">' + (h ? '<h5>' + esc(h) + '</h5>' : '') + (whyHtml || '') + '<div class="hbm-fs">' + list.map(chip).join('') + '</div></div>' : ''; }

  // 1) 몸 밥상(건강 및 사고수)
  // 근거 사슬(2026-12-14 사용자 요청): "○○ 기운이 많은 사람은 몸에서 ○○ 체질로 드러날 수 있고, 그걸 덜어 주는 ○○ 음식이 좋다"
  var BODY = { 목: '간·담 쪽(눈, 근육·힘줄, 목·어깨 뻣뻣함)', 화: '심장 쪽(피 흐름, 잠, 가슴 두근거림)', 토: '비위 쪽(소화, 입맛, 배)', 금: '폐·호흡기 쪽(코·목, 피부)', 수: '신장 쪽(허리·무릎, 귀, 몸의 냉기)' };
  var OVER = { 신맛: '살이 두꺼워지고 입술이 들뜬다', 쓴맛: '피부가 마르고 털이 빠진다', 단맛: '뼈가 아프고 머리카락이 빠진다', 매운맛: '힘줄이 당기고 손발톱이 마른다', 짠맛: '피 흐름이 엉기고 얼굴빛이 변한다' };
  function drivers(b, set) { var l = set.filter(function (e) { return b.pct[EL.indexOf(e)] >= 20; }); if (!l.length) l = [set.slice().sort(function (x, y) { return b.pct[EL.indexOf(y)] - b.pct[EL.indexOf(x)]; })[0]]; return l.map(function (e) { return EP[e]; }).join('·'); }
  function why(a, c, d) { return '<p class="hbm-why">' + a + ' <b>' + c + '</b>' + d + '</p>'; }
  function tempWhy(b) {
    if (b.temp === 'hot') return why(esc(drivers(b, ['화', '목', '토'])) + ' 기운이 많은 사주는 몸에서', '열이 많은 체질', '로 드러날 수 있어요. 얼굴이 쉽게 달아오르고, 입이 마르고, 더위를 잘 타는 식이에요. 그래서 그 열을 식혀 주는 <b>서늘한 성질의 음식</b>이 좋아요.');
    if (b.temp === 'cold') return why(esc(drivers(b, ['수', '금'])) + ' 기운이 많은 사주는 몸에서', '찬 체질', '로 드러날 수 있어요. 손발이 차고, 배가 쉽게 식고, 추위를 잘 타는 식이에요. 그래서 몸을 데워 주는 <b>따뜻한 성질의 음식</b>이 좋아요.');
    return why('다섯 기운의 온도가 고른 사주는 몸도', '한쪽으로 크게 기울지 않는 체질', '이에요. 그래서 아주 차거나 뜨거운 음식보다 <b>순한 성질의 음식</b>을 고루 먹는 게 좋아요. 황제내경도 곡식으로 기르고, 과일로 돕고, 고기로 보태고, 채소로 채우라고 했어요.');
  }
  function humWhy(b) {
    if (b.hum === 'damp') return why('물·젖은 흙 기운이 많은 사주는 몸에서', '습기가 잘 고이는 체질', '로 드러날 수 있어요. 몸이 붓고 무겁게 느껴지는 식이에요. 그래서 단 간식·기름진 음식은 줄이고 <b>담백한 음식</b> 위주로 골랐어요.');
    if (b.hum === 'dry') return why('불은 많고 물이 적은 사주는 몸에서', '쉽게 마르는 체질', '로 드러날 수 있어요. 피부·목·눈이 건조한 식이에요. 그래서 맵고 뜨거운 음식은 줄이고 <b>물기를 채워 주는 음식</b> 위주로 골랐어요.');
    return '';
  }
  function mealHtml(b, nm) {
    var skip = {}, g1 = pick(b, {}, 4, skip), g2 = pick(b, { el: b.weak }, 4, skip);
    var g3 = b.yong && b.yong !== b.weak ? pick(b, { el: b.yong }, 3, skip) : [];
    var less = lessFoods(b, 4), st = E2T[b.strong];
    var inner = group(b.temp === 'cold' ? '① 몸을 데우는 음식' : b.temp === 'hot' ? '① 열을 식혀 주는 음식' : '① 매일 편하게 먹기 좋은 음식', tempWhy(b) + humWhy(b), g1) +
      group('② ' + ORG_NAME[ORG[b.weak]] + ' 쪽을 챙기는 음식', why(esc(EP[b.weak]) + ' 기운이 적은 사람은 몸에서', esc(BODY[b.weak]) + '이 먼저 지치는 체질', '로 드러날 수 있어요. 황제내경은 ' + E2T[b.weak] + '이 이쪽으로 들어간다고 했어요. 그래서 <b>' + E2T[b.weak] + '이 있으면서 사주 온도에도 맞는 음식</b>을 골랐어요.'), g2) +
      (g3.length ? group('③ ' + EP[b.yong] + ' 기운을 보태는 음식', why('사주의 균형을 잡아 주는 기운이', esc(EP[b.yong]) + ' 기운', '이에요. 그래서 ' + E2T[b.yong] + '이 있는 음식을 곁들이면 좋아요.'), g3) : '') +
      '<div class="hbm-less"><b>한 번에 많이 먹지 않기</b>' +
        why(esc(EP[b.strong]) + ' 기운이 많은 사람이', esc(st) + '까지 몰아 먹으면', ' 그 기운이 더 쏠려요. 황제내경은 ' + st + '을 너무 많이 먹으면 ' + OVER[st] + '고 했어요.') +
        (less.length ? '<p class="hbm-why">' + esc(less.map(function (f) { return f.name; }).join(', ')) + '도 ' + (b.temp === 'cold' ? '찬 성질이라 찬 사주에는 익히거나 따뜻한 음식과 곁들이는 게 좋아요.' : b.temp === 'hot' ? '뜨거운 성질이라 더운 사주에는 양을 줄이는 게 좋아요.' : '성질이 한쪽 끝에 있어 몰아 먹지 않는 게 좋아요.') + '</p>' : '') + '</div>';
    return wrap(nm + '의 몸에 맞는 밥상', '사주에 많은 기운과 적은 기운이 몸에서 어떻게 드러날 수 있는지 먼저 짚고, 그걸 덜어 주는 음식을 골랐어요. 음식을 누르면 동의보감·본초강목에 적힌 내용이 나와요.', inner);
  }
  // 2) 지칠 때 차(나는 언제 쉽게 지칠까)
  function teaHtml(b, nm) {
    var teas = pick(b, { cat: 'tea' }, 4, {}); if (!teas.length) return '';
    var sub = b.temp === 'hot' ? drivers(b, ['화', '목', '토']) + ' 기운이 많아 열이 많은 체질로 드러날 수 있는 사주라, 지칠 때 열을 더 올리는 진한 커피보다 서늘하거나 순한 차가 좋아요.' : b.temp === 'cold' ? drivers(b, ['수', '금']) + ' 기운이 많아 찬 체질로 드러날 수 있는 사주라, 지칠 때 찬 음료보다 몸을 데우거나 순한 차가 좋아요.' : '사주 온도가 고른 편이라, 지칠 때 한쪽으로 치우치지 않는 순한 차가 좋아요.';
    return wrap('지칠 때 한 잔', sub + ' 차를 누르면 옛 기록이 나와요.', group('', '', teas));
  }
  // 3) 계절 생활(올해·이번 달 몸 챙길 때)
  function seasonCard(b, nm, now) { var s = seasonHtml(b, now); return s ? wrap('이번 계절 몸 쓰는 법', '', s) : ''; }

  var CH = { timeline_self_35: 'meal', deep_health: 'meal', timeline_self_h2: 'tea', timeline_self_h4: 'season' };
  function html(c) {
    try {
      var id = c && (c.editorialContractId || c.id), kind = CH[id]; if (!kind || !foods().length) return '';
      var f = c.readingFeature; if (!f || !f.ch) return '';
      var b = body(f.ch, f.sd || c.readingVisualData); if (!b) return '';
      var raw = String(f.name || (c.readingVisualData && c.readingVisualData.name) || '').trim().replace(/님$/, ''), nm = raw ? raw.slice(0, 20) + '님' : '당신';
      css();
      return kind === 'meal' ? mealHtml(b, nm) : kind === 'tea' ? teaHtml(b, nm) : seasonCard(b, nm, f.now);
    } catch (e) { return ''; }
  }
  // 개운 밥상(food-remedy.js)이 기운별 음식을 고를 때 쓰는 도우미: 그 기운 + 사주 온도에 맞는 음식 이름
  function namesFor(e, ch, n) { var b = body(ch, null); if (!b) return null; var l = pick(b, { el: e }, n || 4, {}); return l.length >= 2 ? l.map(function (f) { return { name: f.name, nature: (NAT[f.nature] || NAT.평).w.replace(' 성질', '') }; }) : null; }
  var api = { VERSION: VERSION, CHAPTERS: Object.keys(CH), body: body, pick: pick, lessFoods: lessFoods, html: html, namesFor: namesFor, NOTE: NOTE, elOf: elOf };
  R.HerbalBody = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
