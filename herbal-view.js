/* 만세력 오행·강약 탭 '오행으로 본 체질과 식재료' 카드(2026-12-14, 상담자용 — 명리 용어 그대로).
 *  · 사용자 요청: "건강과 음식에 관한 구체적인 내용은 만세력 오행·강약 탭에".
 *  · 계산·식재료 선택은 상세풀이와 같은 report/v2/herbal-body.js(ReportV2.HerbalBody)와 report/v2/herbal-foods-data.js 를 그대로 쓴다 → 두 화면 판정이 같다.
 *  · 근거 사슬: 오행 과다·부족 + 한난조습 지표 → 체질 경향 → 기미(성·미)로 고른 식재료. 오행↔장부 연결은 소문 五入(맛)으로만(귀경 칸은 원문 미확인이라 쓰지 않음).
 *  · 의료 판단 아님: 맨 아래 "음식 추천은 참고, 치료는 전문 의료기관" 안내(사용자 지정 문구).
 *  · 사용: MantraHerbalView.html(M, ch, { esc, term }) → 카드 HTML. 실패하면 ''. */
(function (G) {
  'use strict';
  var EL = ['목', '화', '토', '금', '수'], HJ = ['木', '火', '土', '金', '水'];
  var ORGAN = { 목: '간·담', 화: '심·소장', 토: '비·위', 금: '폐·대장', 수: '신·방광' };
  var PARTS = { 목: '눈, 근육·힘줄, 손발톱, 목·어깨', 화: '혈맥, 혀·얼굴, 수면', 토: '소화기, 입, 기육', 금: '코·기관지, 피부, 장', 수: '허리·무릎·뼈, 귀, 냉기' };
  var TASTE = { 목: '신맛(酸)', 화: '쓴맛(苦)', 토: '단맛(甘)', 금: '매운맛(辛)', 수: '짠맛(鹹)' };
  var OVER = { 목: '살이 두꺼워지고 입술이 들뜬다', 화: '피부가 마르고 털이 빠진다', 토: '뼈가 아프고 머리카락이 빠진다', 금: '힘줄이 당기고 손발톱이 마른다', 수: '맥이 엉기고 얼굴빛이 변한다' };
  var NAT = { 한: '寒', 량: '涼', 평: '平', 온: '溫', 열: '熱' };
  var CSS = '.hv-chain{display:grid;gap:6px;margin:4px 0 12px}.hv-chain p{margin:0;padding:8px 10px;border-radius:8px;background:var(--surface-2);font-size:14px;line-height:1.65}.hv-chain b{color:var(--accent)}' +
    '.hv-g{margin:14px 0 4px;font-size:15px;font-weight:800}.hv-g small{font-weight:600;opacity:.7;margin-left:6px;font-size:12.5px}' +
    '.hv-t td{vertical-align:top;font-size:13px;line-height:1.55}.hv-t td:nth-child(2),.hv-t th:nth-child(2){white-space:nowrap}.hv-t td:first-child{white-space:nowrap;font-weight:700}.hv-t .hv-c{color:var(--bad,#c0392b);font-size:12.5px}' +
    '.hv-less{margin-top:12px;padding:10px 12px;border:1px dashed var(--line);border-radius:8px;font-size:13.5px;line-height:1.65}';
  function css() { var d = G.document; if (!d || d.getElementById('hv-css')) return; var s = d.createElement('style'); s.id = 'hv-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function f1(v) { return (+v || 0).toFixed(2); }
  function html(M, ch, o) {
    try {
      var R = G.ReportV2 || {}, H = R.HerbalBody, D = R.HerbalFoodsData; if (!H || !D || !ch || !ch.weights) return '';
      o = o || {}; var esc = o.esc || function (t) { return String(t == null ? '' : t); }, term = o.term || function (k) { return k; };
      var u = ch.unified || {}, yong = EL[u.yong], b = H.body(ch, { usefulElements: { yong: yong, fallback: false } }); if (!b) return '';
      css();
      var pct = b.pct, hi = [], lo = [];
      pct.forEach(function (v, e) { if (v >= 32) hi.push(e); else if (v <= 8) lo.push(e); });
      var tempJ = b.temp === 'hot' ? '조열(燥熱) 쪽' : b.temp === 'cold' ? '한(寒) 쪽' : '한난 중화';
      var humJ = b.hum === 'damp' ? '습(濕) 쪽' : b.hum === 'dry' ? '조(燥) 쪽' : '조습 중화';
      var elTxt = function (e) { return HJ[e] + '(' + EL[e] + ') ' + pct[e].toFixed(1) + '%'; };
      // 근거 사슬
      var chain = [];
      chain.push('<p>' + term('한난조습') + ' 지표 한난 <b>' + f1(b.t) + '</b> · 조습 <b>' + f1(b.h) + '</b> → ' + tempJ + ' · ' + humJ + '. ' +
        (b.temp === 'hot' ? '열성 체질 경향(상열·구건·더위 탐) → <b>량(涼)·한(寒)성 식재료</b> 우선, 온·열성은 절제.' : b.temp === 'cold' ? '한성 체질 경향(수족냉·복냉·추위 탐) → <b>온(溫)·열(熱)성 식재료</b> 우선, 한·량성 생식은 절제.' : '한쪽으로 기울지 않은 체질 → <b>평(平)성 위주</b>로 고루(五穀爲養·五果爲助·五畜爲益·五菜爲充).') +
        (b.hum === 'damp' ? ' 습이 고이기 쉬움 → 단맛·기름진 음식 절제, 담백하게.' : b.hum === 'dry' ? ' 진액이 마르기 쉬움 → 맵고 뜨거운 음식 절제, 윤(潤)하는 식재료.' : '') + '</p>');
      if (hi.length) chain.push('<p>과다: ' + hi.map(function (e) { return '<b>' + elTxt(e) + '</b>(' + ORGAN[EL[e]] + ' 계열 과항 경향)'; }).join(', ') + ' → 같은 맛(' + hi.map(function (e) { return TASTE[EL[e]]; }).join('·') + ') 과식 절제.</p>');
      chain.push('<p>최소: <b>' + elTxt(EL.indexOf(b.weak)) + '</b> → ' + ORGAN[b.weak] + ' 계열(' + PARTS[b.weak] + ') 허약 경향. 소문 宣明五氣 五入: <b>' + TASTE[b.weak] + '</b>이 ' + ORGAN[b.weak].split('·')[0] + '으로 들어감 → 그 맛 가운데 한난에 맞는 식재료.</p>');
      if (yong) chain.push('<p>' + term('용신') + ' <b>' + HJ[EL.indexOf(yong)] + '(' + yong + ')</b>' + (u.primaryName ? ' · ' + esc(u.primaryName) + ' 기준' : '') + ' → ' + TASTE[yong] + ' 식재료 곁들임.</p>');
      // 식재료 표
      var row = function (f) {
        return '<tr><td>' + esc(f.name) + (f.hanja ? '<br><span class="small muted">' + esc(f.hanja) + '</span>' : '') + '</td><td>' + (NAT[f.nature] || '') + ' · ' + esc((f.taste || []).join('·')) + '</td><td>' +
          (f.dongui ? '<b>동의보감</b> ' + esc(f.dongui) + '<br>' : '') + (f.bencao ? '<b>본초강목</b> ' + esc(f.bencao) : '') + (f.caution ? '<div class="hv-c">조심 · ' + esc(f.caution) + '</div>' : '') +
          '<div class="small muted">' + esc((f.src || []).join(' · ')) + (f.confidence === 'mid' ? ' · 이름 대응 확인 필요' : '') + '</div></td></tr>';
      };
      var tbl = function (list) { return list.length ? '<div class="tbl-wrap"><table class="dt hv-t"><thead><tr><th>식재료</th><th>성 · 미</th><th>옛 기록</th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table></div>' : ''; };
      var skip = {}, g1 = H.pick(b, {}, 5, skip), g2 = H.pick(b, { el: b.weak }, 4, skip), g3 = yong && yong !== b.weak ? H.pick(b, { el: yong }, 3, skip) : [], tea = H.pick(b, { cat: 'tea' }, 4, {}), less = H.lessFoods(b, 5);
      var groups = '<div class="hv-g">① 한난조습 맞춤<small>' + (b.temp === 'hot' ? '량·한성' : b.temp === 'cold' ? '온·열성' : '평성 위주') + '</small></div>' + tbl(g1) +
        '<div class="hv-g">② ' + HJ[EL.indexOf(b.weak)] + ' 부족 보완<small>' + TASTE[b.weak] + ' · ' + ORGAN[b.weak] + '</small></div>' + (g2.length ? tbl(g2) : '<p class="small muted">한난에 맞으면서 이 맛을 가진 식재료가 자료에 적어요. ①을 우선하세요.</p>') +
        (g3.length ? '<div class="hv-g">③ ' + term('용신') + ' 보탬<small>' + TASTE[yong] + '</small></div>' + tbl(g3) : '') +
        (tea.length ? '<div class="hv-g">차<small>피로할 때 커피 대신</small></div>' + tbl(tea) : '');
      var st = b.strong;
      var lessHtml = '<div class="hv-less"><b>절제</b> · ' + HJ[EL.indexOf(st)] + ' 최다(' + pct[EL.indexOf(st)].toFixed(1) + '%) → ' + TASTE[st] + ' 과식 시 「' + OVER[st] + '」(소문 五藏生成). ' +
        (less.length ? '한난과 반대인 성질: ' + esc(less.map(function (f) { return f.name + '(' + NAT[f.nature] + ')'; }).join(', ')) + ' — 양을 줄이거나 반대 성질과 곁들임.' : '') + '</div>';
      var sea = D.seasons || {}, m = new Date(Date.now() + 9 * 3600000).getUTCMonth() + 1, sk = m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울';
      var seaHtml = sea[sk] ? '<p class="small" style="margin-top:10px"><b>계절 양생(' + sk + ')</b> · 소문 四氣調神大論: ' + esc(sea[sk].text) + ' 봄·여름은 양(陽)을, 가을·겨울은 음(陰)을 기른다(春夏養陽 秋冬養陰).</p>' : '';
      var contested = D.foods.filter(function (f) { return f.contested; }).map(function (f) { return f.name; });
      return '<section class="card" id="herbal-body-card"><div class="card-h"><h2>오행으로 본 체질과 식재료</h2><span class="note">동의보감 탕액편 · 본초강목 · 황제내경 소문</span></div>' +
        '<div class="hv-chain">' + chain.join('') + '</div>' + groups + lessHtml + seaHtml +
        '<p class="small muted" style="margin-top:8px">성질(寒涼平溫熱)은 동의보감 값 우선. 책마다 성질이 엇갈려 판정에서 뺀 식재료: ' + esc(contested.join(', ')) + '. 장부 귀경은 원문에서 확인되지 않아 쓰지 않고, 오행↔장부는 맛(五入)으로만 연결했습니다.</p>' +
        '<p class="note" style="margin-top:6px">음식 추천은 생활 속 참고로만 봐 주세요. 몸에 불편한 곳이 있다면 구체적인 치료는 꼭 병원·한의원 같은 전문 의료기관에서 받으세요.</p></section>';
    } catch (e) { return ''; }
  }
  G.MantraHerbalView = { VERSION: 'herbal-view-20261214', html: html };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.MantraHerbalView;
})(typeof window !== 'undefined' ? window : globalThis);
