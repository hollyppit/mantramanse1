/* 개운 밥상(2026-12-13): 개운 장(timeline_self_37) 끝에 붙는 '내 사주에 맞는 음식' 카드.
 *  · 근거는 개운법 장과 같은 sd.usefulElements(가장 필요한 기운·돕는 기운·부담 기운)와 ch.climate(사주의 온도·습도) — 계산을 새로 하지 않는다.
 *  · 오행 ↔ 맛·색·식재료는 전통 오미(五味)·오색(五色) 상징(목=신맛·푸른색, 화=쓴맛·붉은색, 토=단맛·노란색, 금=매운맛·흰색, 수=짠맛·검은색).
 *  · 효능·치료를 말하지 않는다(참고 상징). 알레르기·지병·식단 관리가 먼저라는 안내를 붙인다.
 *  · reading-text.js 가 개운 장 본문 뒤에 R.FoodRemedy.html(c) 를 넣는다. Node: module.exports = api(검사용). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'food-remedy-20261213';
  var ELKEY = ['목', '화', '토', '금', '수'], EP = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var ELC = { 목: '#58b88a', 화: '#e97a70', 토: '#d8b74e', 금: '#d8dee9', 수: '#7f9cc9' };
  var FOOD = {
    목: { taste: '신맛', color: '푸른색', grain: '보리', foods: ['시금치', '부추', '미나리', '쑥', '브로콜리', '매실', '자두', '키위'], soup: '쑥국이나 미나리 된장국', side: '시금치나물이나 부추무침', tea: '녹차나 매실차', less: '식초를 듬뿍 친 음식이나 신 과일 몰아 먹기' },
    화: { taste: '쓴맛', color: '붉은색', grain: '수수와 팥', foods: ['토마토', '당근', '붉은 파프리카', '팥', '수수', '씀바귀', '상추', '딸기'], soup: '토마토 달걀국이나 팥죽', side: '상추·씀바귀 겉절이', tea: '홍차나 히비스커스차', less: '진한 커피 여러 잔이나 쌉쌀한 음식 몰아 먹기' },
    토: { taste: '단맛', color: '노란색', grain: '조와 현미', foods: ['단호박', '고구마', '감자', '옥수수', '대추', '콩', '버섯', '바나나'], soup: '단호박죽이나 감자국', side: '고구마조림이나 콩조림', tea: '대추차나 옥수수차', less: '단 간식과 단 음료' },
    금: { taste: '매운맛', color: '흰색', grain: '율무', foods: ['무', '배', '도라지', '양파', '마늘', '생강', '연근', '두부'], soup: '뭇국이나 콩나물국', side: '도라지무침이나 연근조림', tea: '생강차나 도라지차', less: '맵고 자극적인 음식' },
    수: { taste: '짠맛', color: '검은색', grain: '흑미와 검은콩', foods: ['검은콩', '검은깨', '미역', '다시마', '김', '톳', '굴', '블루베리'], soup: '미역국이나 맑은 된장국', side: '검은콩자반이나 톳무침', tea: '검은콩차', less: '짠 국물·젓갈·라면' }
  };
  var JOHU = {
    cold: { name: '몸을 데우는 음식', why: '사주의 온도가 찬 편이라 따뜻한 성질의 음식을 곁들이면 좋아요.', foods: ['생강', '계피', '대추', '부추', '찹쌀', '닭고기'], tea: '생강차나 계피차', tip: '찬 음료보다 따뜻한 국물과 차를 가까이 두세요.' },
    hot: { name: '열을 식히는 음식', why: '사주의 온도가 더운 편이라 서늘한 성질의 음식을 곁들이면 좋아요.', foods: ['오이', '녹두', '메밀', '보리', '배', '수박'], tea: '보리차나 녹두차', tip: '맵고 기름진 음식이 몰린 날엔 서늘한 반찬 하나를 더해 보세요.' },
    dry: { name: '촉촉하게 하는 음식', why: '사주가 마른 편이라 물기 있는 음식을 곁들이면 좋아요.', foods: ['배', '도라지', '미역', '두부', '버섯', '국물 요리'], tea: '배숙이나 도라지차', tip: '물을 자주 조금씩 마시고, 국이나 찌개를 한 그릇 곁들이세요.' },
    wet: { name: '습기를 덜어 주는 음식', why: '사주가 습한 편이라 가볍고 산뜻한 음식을 곁들이면 좋아요.', foods: ['율무', '팥', '옥수수', '보리', '양배추', '생강'], tea: '옥수수수염차나 율무차', tip: '기름지고 눅진한 음식은 한 끼에 몰리지 않게 나눠 드세요.' }
  };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  var bat = function (w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var J = { 과: function (w) { return w + (bat(w) ? '과' : '와'); }, 이: function (w) { return w + (bat(w) ? '이' : '가'); }, 을: function (w) { return w + (bat(w) ? '을' : '를'); } };
  // 사주 → 밥상 자료
  function build(sd, ch) {
    var u = sd && sd.usefulElements; if (!u || u.fallback || !FOOD[u.yong]) return null;
    var need = [u.yong, u.hee].filter(function (e, i, a) { return e && FOOD[e] && a.indexOf(e) === i; });
    var avoid = ELKEY.filter(function (e) { return /기신/.test(u.roles && u.roles[e] || '') && need.indexOf(e) < 0; });
    var less = ELKEY.filter(function (e) { return /구신/.test(u.roles && u.roles[e] || '') && need.indexOf(e) < 0; });
    var cl = ch && ch.climate || {}, t = cl.temp || 0, h = cl.hum || 0, jo = [];
    if (t <= -0.4) jo.push('cold'); else if (t >= 0.4) jo.push('hot');
    if (h <= -0.3) jo.push('dry'); else if (h >= 0.3) jo.push('wet');
    var e1 = need[0], e2 = need[1] || need[0], j0 = jo[0] && JOHU[jo[0]];
    var meal = [['밥', J.을(FOOD[e1].grain) + ' 섞은 잡곡밥'], ['국', FOOD[e2].soup], ['반찬', FOOD[e1].side], ['차', j0 ? j0.tea : FOOD[e2].tea]];
    return { need: need, avoid: avoid.concat(less).slice(0, 2), johu: jo, meal: meal, roles: u.roles || {} };
  }
  var CSS = '.fdv{margin:6px 0 18px;padding:14px;border:1px solid rgba(213,185,127,.28);border-radius:14px;background:rgba(255,255,255,.035);font-size:14px;line-height:1.55}' +
    '.fdv h4{margin:0 0 4px;font-size:15px;font-weight:800;color:#E8D3A2}.fdv .fdv-sub{margin:0 0 12px;font-size:12.5px;opacity:.75}' +
    '.fdv-el{border-radius:12px;padding:10px 12px;background:rgba(0,0,0,.18);border-left:4px solid var(--c);margin-bottom:8px}' +
    '.fdv-el b{font-size:14.5px}.fdv-el .fdv-tag{font-size:12px;opacity:.8;margin-left:4px}' +
    '.fdv-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.fdv-chips span{border-radius:999px;padding:3px 9px;font-size:12.5px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}' +
    '.fdv-meal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:4px 0 8px}.fdv-meal div{border-radius:10px;padding:8px 10px;background:rgba(213,185,127,.1);border:1px solid rgba(213,185,127,.28)}' +
    '.fdv-meal small{display:block;font-size:11.5px;color:#D5B97F;font-weight:700}.fdv-meal span{font-size:13px}' +
    '.fdv-h{margin:12px 0 6px;font-size:13px;font-weight:700;color:#D5B97F}.fdv-less{border-radius:10px;padding:8px 10px;background:rgba(233,122,112,.08);border:1px solid rgba(233,122,112,.3);font-size:13px;margin-bottom:6px}' +
    '.fdv-note{margin-top:10px;font-size:11.5px;opacity:.65;line-height:1.5}';
  function css() { var d = root.document; if (!d || d.getElementById('fdv-css')) return; var s = d.createElement('style'); s.id = 'fdv-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  var ROLE = function (e, b) { return e === b.need[0] ? '가장 필요한 기운' : '돕는 기운'; };
  function render(b, name) {
    if (!b) return '';
    var nm = name ? String(name).replace(/님$/, '') + '님' : '나';
    var els = b.need.map(function (e) {
      var f = FOOD[e];
      return '<div class="fdv-el" style="--c:' + ELC[e] + '"><b style="color:' + ELC[e] + '">' + EP[e] + ' 기운</b><span class="fdv-tag">' + ROLE(e, b) + ' · ' + f.taste + ' · ' + f.color + ' 음식</span>' +
        '<div class="fdv-chips">' + f.foods.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>';
    }).join('');
    var jo = b.johu.map(function (k) { var j = JOHU[k]; return '<div class="fdv-el" style="--c:#D5B97F"><b>' + j.name + '</b><div style="font-size:12.5px;opacity:.85;margin-top:3px">' + esc(j.why + ' ' + j.tip) + '</div><div class="fdv-chips">' + j.foods.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>'; }).join('');
    var less = b.avoid.map(function (e) { return '<div class="fdv-less"><b>' + FOOD[e].taste + '은 조금 덜</b> — ' + esc(EP[e]) + ' 기운은 이 사주에 부담이 되는 쪽이라 ' + esc(FOOD[e].less) + (bat(FOOD[e].less) ? '은' : '는') + ' 줄이는 편이 좋아요.</div>'; }).join('');
    var meal = '<div class="fdv-meal">' + b.meal.map(function (m) { return '<div><small>' + m[0] + '</small><span>' + esc(m[1]) + '</span></div>'; }).join('') + '</div>';
    return '<figure class="fdv"><h4>' + esc(nm) + '의 개운 밥상</h4><p class="fdv-sub">개운법과 같은 기준(가장 필요한 기운·돕는 기운·사주의 온도)으로 고른 음식이에요.</p>' +
      '<div class="fdv-h">이런 한 끼를 추천해요</div>' + meal +
      '<div class="fdv-h">자주 올리면 좋은 식재료</div>' + els + (jo ? '<div class="fdv-h">몸의 온도 맞추기</div>' + jo : '') + (less ? '<div class="fdv-h">조금 덜어 낼 것</div>' + less : '') +
      '<p class="fdv-note">전통 오행·오미(다섯 가지 맛) 상징에 기댄 참고예요. 음식이 운을 정하지는 않아요. 알레르기·지병·식단 관리 중이라면 그 기준을 먼저 지키세요.</p></figure>';
  }
  function html(c) {
    var f = c && c.readingFeature; if (!f) return '';
    var sd = f.sd || c.readingVisualData; try { css(); return render(build(sd, f.ch), f.name || (c.readingVisualData && c.readingVisualData.name)); } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, FOOD: FOOD, JOHU: JOHU, build: build, render: render, html: html, CHAPTER: 'timeline_self_37' };
  R.FoodRemedy = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
