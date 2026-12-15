/* 개운 음식(2026-12-13): 개운법 장(종합 timeline_self_37·재물 timeline_wealth_15·커리어 timeline_career_15·인연 timeline_love_15) 끝에 붙는 '내 사주에 맞는 음식' 카드.
 *  · 사용자 요청 흐름: 음식 → '맛만' → 다시 '맛보다는 음식으로'(12-13). 지금은 기운별 음식 칩 + 덜 먹을 음식, 맛은 작은 꼬리표.
 *  · 근거는 개운법 장과 같은 sd.usefulElements(가장 필요한 기운·돕는 기운·부담 기운) — 계산을 새로 하지 않는다.
 *  · 오행 ↔ 맛은 전통 오미(五味) 상징(목=신맛, 화=쓴맛, 토=단맛, 금=매운맛, 수=짠맛).
 *  · 효능·치료를 말하지 않는다(참고 상징). 알레르기·지병·식단 관리가 먼저라는 안내를 붙인다.
 *  · reading-text.js 가 개운 장 본문 뒤에 R.FoodRemedy.html(c) 를 넣는다. Node: module.exports = api(검사용). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'food-remedy-20261214-herb';
  var ELKEY = ['목', '화', '토', '금', '수'], EP = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var ELC = { 목: '#58b88a', 화: '#e97a70', 토: '#d8b74e', 금: '#d8dee9', 수: '#7f9cc9' };
  var TASTE = { 목: '신맛', 화: '쓴맛', 토: '단맛', 금: '매운맛', 수: '짠맛' };
  // 오행 ↔ 음식: 전통 오색(푸른·붉은·노란·흰·검은)·오미 상징으로 고른 흔한 음식
  var FOOD = {
    목: ['시금치·쑥·부추 같은 푸른 나물', '브로콜리·미나리', '매실·키위·자두', '보리밥'],
    화: ['토마토·붉은 파프리카', '팥·수수', '딸기·대추', '상추·씀바귀 쌈'],
    토: ['단호박·고구마', '감자·옥수수', '현미·콩', '버섯'],
    금: ['무·배·도라지', '양파·마늘·생강', '연근·두부', '흰살생선'],
    수: ['미역·다시마·김', '검은콩·검은깨', '흑미밥', '조개·굴'],
  };
  var LESS = { 목: '식초 듬뿍·신 과일 몰아 먹기', 화: '진한 커피 여러 잔·탄 음식', 토: '단 간식·단 음료', 금: '맵고 자극적인 음식', 수: '짠 국물·젓갈·라면' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  var bat = function (w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  // 사주 → 맛 역할: main(가장 필요) / help(돕는) / less(부담) / ok(무난)
  // 생활 한눈에(2026-12-13): 만세력 용신 표와 같은 짝 — 가까이 = 그 기운의 상징, 줄이기 = 그 기운이 지나칠 때 모습(같은 상징 반복 금지)
  var LIFE = {
    place: ['숲·공원·수목원', '햇빛 좋은 광장·활기찬 거리', '산·들판·너른 평지', '바위산·전망대·정갈한 건물', '물가·바다·강·호수'],
    dir: ['동쪽', '남쪽', '집의 한가운데·남서·북동', '서쪽', '북쪽'],
    color: ['초록·청록', '빨강·주황·보라', '노랑·베이지·갈색', '흰색·은색·금색', '검정·남색·짙은 파랑'],
    time: ['봄 · 아침', '여름 · 한낮', '환절기 · 오후', '가을 · 저녁', '겨울 · 밤'],
    thing: ['나무·화분·책·면 소재', '밝은 조명·햇빛 드는 자리', '도자기·흙·가죽, 안정된 자리', '금속·돌·투명한 소품, 정돈된 책상', '물·어항·투명한 소품, 조용한 자리'],
    act: ['배우기·계획 세우기·산책', '사람 만나기·발표·운동', '꾸준한 루틴·저축·중재', '정리·결단·마감 지키기', '휴식·충분한 잠·공부·생각 정리']
  };
  var LIFE_LESS = {
    place: ['나무 그늘 짙은 숲에 오래 머물기', '시끄럽고 붐비는 번화가에 오래 있기', '먼지 많고 답답한 공터·창고', '차갑고 삭막한 콘크리트 공간', '습하고 어두운 물가·지하 공간'],
    dir: ['동쪽 자리만 고집하기', '남쪽 자리만 고집하기', '한가운데 자리만 고집하기', '서쪽 자리만 고집하기', '북쪽 자리만 고집하기'],
    color: ['초록·청록으로 온통 꾸미기', '빨강·주황으로 온통 꾸미기', '누런 갈색으로 온통 꾸미기', '흰색·은색으로 차갑게만 꾸미기', '검정·남색으로 어둡게만 꾸미기'],
    time: ['봄·이른 아침에 큰일 몰아 하기', '한여름·한낮에 무리하기', '환절기에 일정 몰아 잡기', '가을 저녁에 결정 몰아 하기', '한겨울·밤늦게까지 깨어 있기'],
    thing: ['화분·짐이 넘치는 어수선한 방', '눈부신 조명·켜 둔 전자기기', '무겁고 오래된 짐 쌓아 두기', '날카롭고 차가운 금속 소품 과하게', '눅눅한 물건·습한 구석 방치'],
    act: ['일만 벌이고 마무리 미루기', '약속·모임 과하게 잡기', '변화 없이 버티기만 하기', '사람 쳐내기·지나친 완벽주의', '생각만 길게 하고 미루기']
  };
  // 사람: 일간 기준 그 기운이 맡는 관계(고객 화면이라 십성 이름 없이 쉬운 말)
  var PEOPLE = ['동료·친구·형제', '후배·제자, 내가 챙기는 사람', '거래처·고객, 실속 있는 사람', '상사·조직, 기준을 주는 사람', '스승·멘토·윗사람'];
  var PEOPLE_LESS = ['경쟁·돈 거래로 엮이는 친구', '감정 소모 큰 수다·뒷말 자리', '돈·이익만 보고 만나는 관계', '압박 주는 상사·과한 책임', '기대고만 싶어지는 관계·잔소리'];
  var LIFE_ROWS = [['장소', 'place'], ['방향', 'dir'], ['색', 'color'], ['때', 'time'], ['물건·공간', 'thing'], ['행동', 'act'], ['사람', 'people']];
  function dayIdx(ch) { try { var M = root.Manse; return M && ch && ch.pillars ? M.stemEl(ch.pillars.day.s) : null; } catch (e) { return null; } }
  function lifeHtml(b, ch) {
    var di = dayIdx(ch), I = function (e) { return ELKEY.indexOf(e); };
    var v = function (key, e, side) {
      var i = I(e);
      if (key === 'people') { if (di == null) return ''; var g = (i - di + 5) % 5; return side === 'down' ? PEOPLE_LESS[g] : PEOPLE[g]; }
      return side === 'down' ? LIFE_LESS[key][i] : LIFE[key][i];
    };
    var cell = function (key, els, side) { return els.map(function (e, k) { var t = v(key, e, side); return t ? '<span class="fdv-lv' + (k ? ' sub' : '') + '"><i style="background:' + ELC[e] + '"></i>' + esc(t) + '</span>' : ''; }).join(''); };
    var rows = LIFE_ROWS.map(function (r) {
      var u = cell(r[1], b.need, 'up'), d = b.down.length ? cell(r[1], b.down, 'down') : '';
      return u ? '<div class="fdv-lr"><div class="fdv-lk">' + r[0] + '</div><div class="fdv-lc up">' + u + '</div><div class="fdv-lc down">' + (d || '<span class="fdv-lv sub">—</span>') + '</div></div>' : '';
    }).join('');
    return '<div class="fdv-life"><div class="fdv-lab2">생활에서 한눈에</div><div class="fdv-lr fdv-lhead"><div></div><div class="up">가까이</div><div class="down">줄이기</div></div>' + rows + '</div>';
  }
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
    '.fdv-tastes{display:grid;gap:8px}' +
    '.fdv-tp{border-radius:10px;padding:9px 11px;background:rgba(0,0,0,.2);border-left:4px solid var(--c)}' +
    '.fdv-tp b{display:block;font-size:15px;font-weight:800;line-height:1.35}.fdv-tp span{display:block;font-size:12.5px;opacity:.8;margin-top:2px}' +
    '.fdv-tp small{font-size:11.5px;font-weight:600;opacity:.7;margin-left:6px}' +
    '.fdv-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.fdv-chips i{font-style:normal;border-radius:999px;padding:3px 10px;font-size:13px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}' +
    '.fdv-chips i .fdv-nat{font-size:10.5px;opacity:.6;margin-left:4px}' +
    '.fdv-tp .fdv-less{display:block;font-size:14px;font-weight:700;opacity:1;margin-top:4px}' +
    '.fdv-tp em{font-style:normal;color:#f1e6cc!important;-webkit-text-fill-color:#f1e6cc;filter:none!important;font-size:11px;font-weight:700;border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:3px;background:rgba(255,255,255,.1)}' +
    '.flat .fdv-flat{display:inline;margin-left:8px;font-weight:700}' +
    '.fdv-tip{margin:10px 0 0;font-size:13.5px;line-height:1.6;opacity:.9}' +
    '.fdv-note{margin-top:8px;font-size:11.5px;opacity:.6;line-height:1.5}' +
    '.fdv-life{margin:12px 0 4px;border:1px solid rgba(213,185,127,.25);border-radius:12px;overflow:hidden}' +
    '.fdv-lab2{padding:9px 12px;font-size:13px;font-weight:800;color:#E8D3A2;background:rgba(213,185,127,.08)}' +
    '.fdv-lr{display:grid;grid-template-columns:62px minmax(0,1fr) minmax(0,1fr);gap:8px;padding:8px 12px;align-items:start}' +
    '.fdv-lr+.fdv-lr{border-top:1px dashed rgba(255,255,255,.1)}' +
    '.fdv-lhead{font-size:12px;font-weight:800}.fdv-lhead .up{color:#7fd3a7}.fdv-lhead .down{color:#f09a91}' +
    '.fdv-lk{font-size:12px;font-weight:700;opacity:.65;padding-top:2px;word-break:keep-all;line-height:1.35}' +
    '.fdv-lc{display:grid;gap:3px;font-size:13px;line-height:1.45}.fdv-lc.down{color:#f2b2aa}' +
    '.fdv-lv{display:flex;gap:6px;align-items:baseline}.fdv-lv i{flex:none;width:7px;height:7px;border-radius:50%;transform:translateY(-1px)}.fdv-lv.sub{opacity:.62;font-size:12.5px}' +
    '@media (max-width:420px){.fdv-lr{grid-template-columns:48px minmax(0,1fr) minmax(0,1fr);gap:6px;padding:7px 9px}.fdv-lc{font-size:12.5px}}';
  function css() { var d = root.document; if (!d || d.getElementById('fdv-css')) return; var s = d.createElement('style'); s.id = 'fdv-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  var TIP = {
    timeline_self_37: '끼니마다 맞출 필요는 없어요. 메뉴를 고르다 망설여질 때 떠올리는 정도면 충분해요.',
    timeline_wealth_15: '끼니마다 맞출 필요는 없어요. 계약·큰 결제처럼 돈이 걸린 날, 메뉴를 고를 때 한 번 떠올려 보세요.',
    timeline_career_15: '끼니마다 맞출 필요는 없어요. 면접·발표·중요한 회의가 있는 날, 메뉴를 고를 때 한 번 떠올려 보세요.',
    timeline_love_15: '끼니마다 맞출 필요는 없어요. 소개팅·데이트처럼 마음 쓰이는 날, 장소와 메뉴를 고를 때 한 번 떠올려 보세요.'
  };
  function render(b, name, cid) {
    if (!b) return '';
    var nm = name ? String(name).replace(/님$/, '') + '님' : '나';
    var head = function (e, tag) { return '<b style="color:' + ELC[e] + '">' + EP[e] + ' 기운 음식' + (tag ? '<em>' + tag + '</em>' : '') + '<small>' + TASTE[e] + '</small></b>'; };
    var up = b.need.map(function (e, i) {
      return '<div class="fdv-tp" style="--c:' + ELC[e] + '">' + head(e, i ? '곁들여' : '가장 자주') + '<span>' + esc(EP[e] + ' 기운이 ' + (i ? '힘을 보태 줘요' : '가장 필요해요')) + '</span><div class="fdv-chips">' + chipsFor(e, b) + '</div></div>';
    }).join('');
    var down = b.down.map(function (e) { return '<div class="fdv-tp" style="--c:rgba(233,122,112,.7)"><b>' + EP[e] + ' 기운 쪽<small>' + TASTE[e] + '</small></b><span class="fdv-less">' + esc(LESS[e]) + '</span><span>' + esc(EP[e]) + ' 기운이 부담이 돼요</span></div>'; }).join('');
    var flat = b.rows.filter(function (r) { return r.kind === 'ok'; }).map(function (r) { return EP[r.el] + ' 기운 음식(' + FOOD[r.el].slice(0, 2).join(', ') + ')'; });
    return '<figure class="fdv"><h4>' + esc(nm) + '에게 맞는 음식과 생활</h4><p class="fdv-sub">개운법과 같은 기준(가장 필요한 기운·부담이 되는 기운)으로 골랐어요</p>' +
      '<div class="fdv-band up"><div class="fdv-lab">자주 올리면 좋은 음식</div><div class="fdv-tastes">' + up + '</div></div>' +
      (down ? '<div class="fdv-band down"><div class="fdv-lab">한 끼에 몰리지 않게 조금 덜</div><div class="fdv-tastes">' + down + '</div></div>' : '') +
      (flat.length ? '<div class="fdv-band flat"><span class="fdv-lab">평소대로 괜찮아요</span><span class="fdv-flat">' + esc(flat.join(' · ')) + '</span></div>' : '') +
      (b.life || '') +
      '<p class="fdv-tip">' + (TIP[cid] || TIP.timeline_self_37) + '</p>' +
      '<p class="fdv-note">동의보감·본초강목에 적힌 음식의 맛·성질과 전통 오행의 색 상징으로 고른 참고예요. 작은 글씨는 음식의 성질(따뜻함·서늘함 등)이에요. 음식이 운을 정하지는 않아요. 알레르기·지병·식단 관리 중이라면 그 기준을 먼저 지키세요.</p></figure>';
  }
  function withLife(b, ch) { if (b) { b.life = lifeHtml(b, ch); b.ch = ch; } return b; }
  // 2026-12-14 동의보감·본초강목 자료(herbal-body.js): 그 기운의 맛 + 사주 온도에 맞는 음식을 먼저, 오색 상징 음식은 뒤에
  function chipsFor(e, b) {
    var hb = R.HerbalBody && b && b.ch ? R.HerbalBody.namesFor(e, b.ch, 3) : null;
    var a = (hb || []).map(function (x) { return '<i>' + esc(x.name) + '<small class="fdv-nat">' + esc(x.nature) + '</small></i>'; });
    return a.concat(FOOD[e].slice(0, hb ? 2 : 4).map(function (x) { return '<i>' + esc(x) + '</i>'; })).join('');
  }
  function html(c) {
    var f = c && c.readingFeature; if (!f) return '';
    var sd = f.sd || c.readingVisualData; try { css(); return render(withLife(build(sd), f.ch), f.name || (c.readingVisualData && c.readingVisualData.name), c.editorialContractId || c.id); } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, TASTE: TASTE, FOOD: FOOD, LESS: LESS, LIFE: LIFE, LIFE_LESS: LIFE_LESS, build: build, render: render, html: html, CHAPTER: 'timeline_self_37', CHAPTERS: ['timeline_self_37', 'timeline_wealth_15', 'timeline_career_15', 'timeline_love_15'] };
  R.FoodRemedy = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
