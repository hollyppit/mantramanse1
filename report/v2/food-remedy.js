/* 개운 맛(2026-12-13): 개운 장(timeline_self_37) 끝에 붙는 '내 사주에 맞는 맛' 카드.
 *  · 구체적인 식재료·음식은 고르지 않는다(사용자 요청 12-13) — 다섯 가지 맛만.
 *  · 근거는 개운법 장과 같은 sd.usefulElements(가장 필요한 기운·돕는 기운·부담 기운) — 계산을 새로 하지 않는다.
 *  · 오행 ↔ 맛은 전통 오미(五味) 상징(목=신맛, 화=쓴맛, 토=단맛, 금=매운맛, 수=짠맛).
 *  · 효능·치료를 말하지 않는다(참고 상징). 알레르기·지병·식단 관리가 먼저라는 안내를 붙인다.
 *  · reading-text.js 가 개운 장 본문 뒤에 R.FoodRemedy.html(c) 를 넣는다. Node: module.exports = api(검사용). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'food-remedy-20261213-taste';
  var ELKEY = ['목', '화', '토', '금', '수'], EP = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var ELC = { 목: '#58b88a', 화: '#e97a70', 토: '#d8b74e', 금: '#d8dee9', 수: '#7f9cc9' };
  var TASTE = { 목: '신맛', 화: '쓴맛', 토: '단맛', 금: '매운맛', 수: '짠맛' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  var bat = function (w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  // 사주 → 맛 역할: main(가장 필요) / help(돕는) / less(부담) / ok(무난)
  function build(sd) {
    var u = sd && sd.usefulElements; if (!u || u.fallback || !TASTE[u.yong]) return null;
    var need = [u.yong, u.hee].filter(function (e, i, a) { return e && TASTE[e] && a.indexOf(e) === i; });
    var roles = u.roles || {};
    var avoid = ELKEY.filter(function (e) { return /기신/.test(roles[e] || '') && need.indexOf(e) < 0; });
    var less = ELKEY.filter(function (e) { return /구신/.test(roles[e] || '') && need.indexOf(e) < 0; });
    var down = avoid.concat(less).slice(0, 2);
    var rows = ELKEY.map(function (e) {
      var k = e === need[0] ? 'main' : need.indexOf(e) > 0 ? 'help' : down.indexOf(e) >= 0 ? 'less' : 'ok';
      return { el: e, taste: TASTE[e], kind: k };
    });
    return { need: need, down: down, rows: rows };
  }
  var KIND = { main: ['가장 필요', '자주'], help: ['도움', '곁들여'], less: ['부담', '조금 덜'], ok: ['무난', '평소대로'] };
  var CSS = '.fdv{margin:6px 0 18px;padding:14px;border:1px solid rgba(213,185,127,.28);border-radius:14px;background:rgba(255,255,255,.035);font-size:14px;line-height:1.55}' +
    '.fdv h4{margin:0 0 4px;font-size:15px;font-weight:800;color:#E8D3A2}.fdv .fdv-sub{margin:0 0 12px;font-size:12.5px;opacity:.75}' +
    '.fdv-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}' +
    '.fdv-t{border-radius:10px;padding:8px 2px;text-align:center;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.1)}' +
    '.fdv-t b{display:block;font-size:14px;white-space:nowrap}.fdv-t small{display:block;font-size:11px;opacity:.75;white-space:nowrap;margin-top:2px}' +
    '.fdv-t.main{border:2px solid var(--c);background:rgba(255,255,255,.07)}.fdv-t.help{border-color:var(--c)}.fdv-t.less{opacity:.75;border-style:dashed;border-color:rgba(233,122,112,.55)}.fdv-t.ok{opacity:.55}' +
    '.fdv-say{margin:12px 0 0;font-size:14px;line-height:1.65}.fdv-say p{margin:0 0 6px}' +
    '.fdv-note{margin-top:10px;font-size:11.5px;opacity:.65;line-height:1.5}';
  function css() { var d = root.document; if (!d || d.getElementById('fdv-css')) return; var s = d.createElement('style'); s.id = 'fdv-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function render(b, name) {
    if (!b) return '';
    var nm = name ? String(name).replace(/님$/, '') + '님' : '나';
    var row = '<div class="fdv-row">' + b.rows.map(function (r) {
      return '<div class="fdv-t ' + r.kind + '" style="--c:' + ELC[r.el] + '"><b style="color:' + (r.kind === 'main' || r.kind === 'help' ? ELC[r.el] : 'inherit') + '">' + r.taste + '</b><small>' + KIND[r.kind][0] + '</small><small>' + KIND[r.kind][1] + '</small></div>';
    }).join('') + '</div>';
    var say = [], t1 = TASTE[b.need[0]], t2 = b.need[1] && TASTE[b.need[1]];
    say.push('<b>' + esc(t1) + '</b>' + (t2 ? '을 가장 자주, <b>' + esc(t2) + '</b>' + (bat(t2) ? '을' : '를') + ' 곁들여 챙겨 보세요.' : (bat(t1) ? '을' : '를') + ' 자주 챙겨 보세요.') + ' ' + esc(EP[b.need[0]]) + ' 기운' + (t2 ? '과 ' + esc(EP[b.need[1]]) + ' 기운' : '') + '이 이 사주에 힘이 되는 쪽이에요.');
    if (b.down.length) { var tl = b.down.map(function (e) { return TASTE[e]; }); say.push('<b>' + esc(tl.join('·')) + '</b>' + (bat(tl[tl.length - 1]) ? '은' : '는') + ' 한 끼에 몰리지 않게 조금 덜어 내세요. ' + esc(b.down.map(function (e) { return EP[e] + ' 기운'; }).join('·')) + '이 부담이 되는 쪽이라서예요.'); }
    say.push('끼니마다 맞출 필요는 없어요. 메뉴를 고르다 망설여질 때 기억해 두는 정도면 충분해요.');
    return '<figure class="fdv"><h4>' + esc(nm) + '에게 맞는 맛</h4><p class="fdv-sub">개운법과 같은 기준(가장 필요한 기운·부담이 되는 기운)으로 본 다섯 가지 맛이에요.</p>' +
      row + '<div class="fdv-say">' + say.map(function (s) { return '<p>' + s + '</p>'; }).join('') + '</div>' +
      '<p class="fdv-note">전통 오행·오미(다섯 가지 맛) 상징에 기댄 참고예요. 맛이 운을 정하지는 않아요. 알레르기·지병·식단 관리 중이라면 그 기준을 먼저 지키세요.</p></figure>';
  }
  function html(c) {
    var f = c && c.readingFeature; if (!f) return '';
    var sd = f.sd || c.readingVisualData; try { css(); return render(build(sd), f.name || (c.readingVisualData && c.readingVisualData.name)); } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, TASTE: TASTE, build: build, render: render, html: html, CHAPTER: 'timeline_self_37' };
  R.FoodRemedy = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
