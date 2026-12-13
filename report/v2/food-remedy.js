/* 개운 맛(2026-12-13): 개운법 장(종합 timeline_self_37·재물 timeline_wealth_15·커리어 timeline_career_15) 끝에 붙는 '내 사주에 맞는 맛' 카드.
 *  · 구체적인 식재료·음식은 고르지 않는다(사용자 요청 12-13) — 다섯 가지 맛만.
 *  · 근거는 개운법 장과 같은 sd.usefulElements(가장 필요한 기운·돕는 기운·부담 기운) — 계산을 새로 하지 않는다.
 *  · 오행 ↔ 맛은 전통 오미(五味) 상징(목=신맛, 화=쓴맛, 토=단맛, 금=매운맛, 수=짠맛).
 *  · 효능·치료를 말하지 않는다(참고 상징). 알레르기·지병·식단 관리가 먼저라는 안내를 붙인다.
 *  · reading-text.js 가 개운 장 본문 뒤에 R.FoodRemedy.html(c) 를 넣는다. Node: module.exports = api(검사용). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'food-remedy-20261213-taste3';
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
  var CSS = '.fdv{margin:6px 0 18px;padding:16px 14px 14px;border:1px solid rgba(213,185,127,.28);border-radius:16px;background:rgba(255,255,255,.035);font-size:14px;line-height:1.55}' +
    '.fdv h4{margin:0 0 2px;font-size:16px;font-weight:800;color:#E8D3A2}.fdv .fdv-sub{margin:0 0 14px;font-size:12.5px;opacity:.7}' +
    '.fdv-band{border-radius:12px;padding:11px 12px;margin-bottom:8px}' +
    '.fdv-band.up{background:rgba(88,184,138,.1);border:1px solid rgba(88,184,138,.4)}' +
    '.fdv-band.down{background:rgba(233,122,112,.08);border:1px dashed rgba(233,122,112,.5)}' +
    '.fdv-band.flat{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.1);padding:8px 12px}' +
    '.fdv-lab{font-size:12.5px;font-weight:800;letter-spacing:.02em;margin-bottom:7px}.up .fdv-lab{color:#7fd3a7}.down .fdv-lab{color:#f09a91}.flat .fdv-lab{color:inherit;opacity:.65;margin:0;display:inline}' +
    '.fdv-tastes{display:flex;flex-wrap:wrap;gap:8px}' +
    '.fdv-tp{flex:1 1 130px;border-radius:10px;padding:8px 10px;background:rgba(0,0,0,.2);border-left:4px solid var(--c)}' +
    '.fdv-tp b{display:block;font-size:18px;font-weight:800;line-height:1.3}.fdv-tp span{display:block;font-size:12.5px;opacity:.85;margin-top:2px}' +
    '.fdv-tp em{font-style:normal;font-size:11px;font-weight:700;border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:3px;background:rgba(255,255,255,.1)}' +
    '.flat .fdv-flat{display:inline;margin-left:8px;font-weight:700}' +
    '.fdv-tip{margin:10px 0 0;font-size:13.5px;line-height:1.6;opacity:.9}' +
    '.fdv-note{margin-top:8px;font-size:11.5px;opacity:.6;line-height:1.5}';
  function css() { var d = root.document; if (!d || d.getElementById('fdv-css')) return; var s = d.createElement('style'); s.id = 'fdv-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  var TIP = {
    timeline_self_37: '끼니마다 맞출 필요는 없어요. 메뉴를 고르다 망설여질 때 떠올리는 정도면 충분해요.',
    timeline_wealth_15: '끼니마다 맞출 필요는 없어요. 계약·큰 결제처럼 돈이 걸린 날, 메뉴를 고를 때 한 번 떠올려 보세요.',
    timeline_career_15: '끼니마다 맞출 필요는 없어요. 면접·발표·중요한 회의가 있는 날, 메뉴를 고를 때 한 번 떠올려 보세요.'
  };
  function render(b, name, cid) {
    if (!b) return '';
    var nm = name ? String(name).replace(/님$/, '') + '님' : '나';
    var pill = function (e, tag, why) { return '<div class="fdv-tp" style="--c:' + ELC[e] + '"><b style="color:' + ELC[e] + '">' + TASTE[e] + (tag ? '<em>' + tag + '</em>' : '') + '</b><span>' + esc(why) + '</span></div>'; };
    var up = b.need.map(function (e, i) { return pill(e, i ? '곁들여' : '가장 자주', EP[e] + ' 기운이 ' + (i ? '힘을 보태 줘요' : '가장 필요해요')); }).join('');
    var down = b.down.map(function (e) { return pill(e, '', EP[e] + ' 기운이 부담이 돼요'); }).join('');
    var flat = b.rows.filter(function (r) { return r.kind === 'ok'; }).map(function (r) { return r.taste; });
    return '<figure class="fdv"><h4>' + esc(nm) + '에게 맞는 맛</h4><p class="fdv-sub">개운법과 같은 기준으로 본 다섯 가지 맛</p>' +
      '<div class="fdv-band up"><div class="fdv-lab">자주 챙기면 좋은 맛</div><div class="fdv-tastes">' + up + '</div></div>' +
      (down ? '<div class="fdv-band down"><div class="fdv-lab">한 끼에 몰리지 않게 조금 덜</div><div class="fdv-tastes">' + down + '</div></div>' : '') +
      (flat.length ? '<div class="fdv-band flat"><span class="fdv-lab">평소대로 괜찮은 맛</span><span class="fdv-flat">' + esc(flat.join(' · ')) + '</span></div>' : '') +
      '<p class="fdv-tip">' + (TIP[cid] || TIP.timeline_self_37) + '</p>' +
      '<p class="fdv-note">전통 오행·오미(다섯 가지 맛) 상징에 기댄 참고예요. 맛이 운을 정하지는 않아요. 알레르기·지병·식단 관리 중이라면 그 기준을 먼저 지키세요.</p></figure>';
  }
  function html(c) {
    var f = c && c.readingFeature; if (!f) return '';
    var sd = f.sd || c.readingVisualData; try { css(); return render(build(sd), f.name || (c.readingVisualData && c.readingVisualData.name), c.editorialContractId || c.id); } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, TASTE: TASTE, build: build, render: render, html: html, CHAPTER: 'timeline_self_37', CHAPTERS: ['timeline_self_37', 'timeline_wealth_15', 'timeline_career_15'] };
  R.FoodRemedy = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
