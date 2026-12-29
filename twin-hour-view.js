/* 쌍둥이 시주간명법 — 화면 (2026-12-29). 판정은 twin-hour.js, 여기는 그리기만.
   사용: MantraTwinHourView.html(Manse, ch, { order, esc, term, now, jobs }) · 출생 순서 버튼은 data-tw-order */
(function (G) {
  'use strict';
  var EL = ['목(木)', '화(火)', '토(土)', '금(金)', '수(水)'];
  var CSS = '.tw-orders{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.tw-glyph{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.tw-glyph b.ch{font-size:2rem;line-height:1;border:1px solid var(--line,rgba(127,127,127,.3));border-radius:12px;padding:10px 14px}'
    + '.tw-why{margin:10px 0 0;padding-left:18px;font-size:.86rem;line-height:1.6}.tw-cmp td,.tw-cmp th{vertical-align:top}.tw-cmp th[scope=row]{white-space:nowrap}.tw-diff{font-size:.74rem;font-weight:800;opacity:.75}'
    + '@media (max-width:640px){.tw-cmp table,.tw-cmp tbody,.tw-cmp tr,.tw-cmp td,.tw-cmp th{display:block;width:100%}.tw-cmp thead{display:none}.tw-cmp td[data-h]::before{content:attr(data-h);display:block;font-size:.72rem;font-weight:800;opacity:.7}}';
  function injectCss() { var d = G.document; if (!d || d.getElementById('tw-css')) return; var s = d.createElement('style'); s.id = 'tw-css'; s.textContent = CSS; d.head.appendChild(s); }

  function html(M, ch, opt) {
    opt = opt || {};
    var TH = G.MantraTwinHour, E = opt.esc, T = opt.term || function (k) { return E(k); }, jj = opt.method === 'jj', n = opt.order || 1;
    var btn = function (attr, val, on, label) { return '<button type="button" class="btn' + (on ? ' primary' : ' ghost') + '" ' + attr + '="' + val + '" aria-pressed="' + on + '">' + label + '</button>'; };
    var btns = '<div class="tw-orders" role="group" aria-label="간명법">' + btn('data-tw-method', 'hour', !jj, '시주간명법') + btn('data-tw-method', 'jj', jj, '시지지장간 간명법') + '</div>'
      + '<div class="tw-orders" role="group" aria-label="출생 순서">' + TH.ORDERS.slice(0, jj ? 3 : 5).map(function (o) {
        return btn('data-tw-order', o.n, o.n === n, o.name + (jj ? '' : ' · ' + o.from));
      }).join('') + '</div>';
    var head = '<section class="card"><div class="card-h"><h2>쌍둥이 시주간명법</h2><span class="note">' + (jj ? '일간은 그대로, 시지 지장간을 순서대로 격(格)으로 잡는 간명법' : '시주(時柱) 글자를 각자의 기준으로 삼는 간명법') + ' · 원국·대운 계산은 바꾸지 않습니다</span></div>' + btns;
    var both = '';
    if (ch.pillars.hour) both = '<section class="card"><div class="card-h"><h2>두 간명법의 적용 글자</h2></div><div class="tbl-wrap"><table class="dt"><thead><tr><th>순서</th><th>시주간명법</th><th>시지지장간 간명법</th></tr></thead><tbody>' + TH.ORDERS.map(function (o) {
      var a = TH.twin(M, ch, o.n), b = TH.jijang(M, ch, o.n);
      return '<tr' + (o.n === n ? ' style="font-weight:800"' : '') + '><td>' + o.name + '</td><td>' + (a.ok ? E(a.glyph.char) + ' ' + T(a.tg) : 'TODO') + '</td><td>' + (b.ok ? E(b.char) + ' ' + E(b.gyeok) : 'TODO') + '</td></tr>';
    }).join('') + '</tbody></table></div></section>';
    var scope = '<section class="card"><div class="card-h"><h2>근거와 적용 범위</h2></div><ul class="tw-why">' + TH.SCOPE.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>'
      + '<p class="note">[A] 이흥신·김만태(2021), 「쌍둥이[雙生兒] 사주 이론의 분석 및 간명(看命)에 관한 연구」, 문화와융합 43(12).<br>[B] 장윤영(2024), 「시주간명법에 따른 쌍둥이[雙生兒] 사주 연구」, 문화와융합 46(2).<br>[C] 양혜경(2021), 「同一四柱의 相異한 運命에 관한 硏究」, 대구한의대 박사학위논문.<br>[D] 이흥신(2023), 「쌍둥이[雙生兒] 사주의 명리학적 간명(看命)에 관한 연구」, 동방문화대학원대학교 박사학위논문.</p></section>';
    if (jj) {
      var r = TH.jijang(M, ch, n), base = TH.general(M, ch);
      if (!r.ok) return head + '<p class="err">' + E(r.reason) + '</p></section>' + both + scope;
      var items = function (a) { return '<ul class="tw-why">' + a.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>'; };
      return head + '<div class="tw-glyph"><b class="ch">' + E(r.char) + '</b><div><div><b>' + E(r.order.name) + '의 격 · ' + E(r.gyeok) + '</b></div><div class="small">시지 지장간 ' + r.layer + ' · ' + EL[r.el] + ' · 일간 ' + E(base.char) + ' 기준 ' + T(r.tg) + '</div></div></div>' + items(r.why.concat(r.notes)) + '</section>'
        + both + '<section class="card"><div class="card-h"><h2>아직 확인되지 않은 규칙 (TODO)</h2></div>' + items(r.todos) + '</section>' + scope;
    }
    var t = TH.twin(M, ch, n);
    if (!t.ok) return head + '<p class="err">' + E(t.reason) + '</p></section>' + both + scope;

    var g = t.glyph, gen = TH.general(M, ch);
    head += '<div class="tw-glyph"><b class="ch">' + E(g.char) + '</b><div><div><b>' + E(t.order.name) + '의 적용 글자 · ' + E(g.label) + '</b></div><div class="small">' + EL[g.el] + ' · 일간 ' + E(gen.char) + ' 기준 ' + T(t.tg) + '</div></div></div>'
      + '<ul class="tw-why">' + t.why.concat(t.notes).map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul></section>';

    var list = function (a) { return a.length ? a.map(function (x) { return E(x.label) + ' ' + E(x.char) + '(' + T(x.tg) + ')'; }).join(', ') : '원국에 없음'; };
    var sig = function (a) { return a.map(function (x) { return x.label; }).join(); };
    var mark = function (same) { return '<div class="tw-diff">' + (same ? '같음' : '다름') + '</div>'; };
    var row = function (name, a, b, same) { return '<tr><th scope="row">' + name + (same == null ? '' : mark(same)) + '</th><td data-h="일반 명리">' + a + '</td><td data-h="시주간명법">' + b + '</td></tr>'; };
    var none = '<span class="small muted">논문에 설명 없음</span>';
    var jobs = (opt.jobs || []).length ? '<div class="small">앱 직업 추천(일반): ' + opt.jobs.map(E).join(', ') + '</div>' : '';
    var cmp = '<section class="card"><div class="card-h"><h2>일반 분석과 나란히 보기</h2><span class="note">왼쪽은 일간 ' + E(gen.char) + ', 오른쪽은 적용 글자 ' + E(g.char) + ' 기준</span></div>'
      + '<div class="tbl-wrap tw-cmp"><table class="dt"><thead><tr><th></th><th>일반 명리</th><th>시주간명법 · ' + E(t.order.name) + '</th></tr></thead><tbody>'
      + row('성격', '일간 ' + E(gen.char) + ' ' + EL[gen.el] + '<br>월지 ' + T(gen.monthTg) + ' · 일지 ' + T(gen.dayBranchTg), '적용 글자 ' + E(g.char) + ' ' + EL[g.el] + '<br>' + T(t.tg) + (t.person ? ' — ' + E(t.person) : ' — ' + none), gen.el === g.el)
      + row('직업', '월지 ' + T(gen.monthTg) + '<br>관성: ' + list(gen.topics.officer) + '<br>식상: ' + list(gen.topics.output) + '<br>인성: ' + list(gen.topics.resource) + jobs,
        T(t.tg) + (t.work ? ' — ' + E(t.work) : '') + '<br>관성: ' + list(t.topics.officer) + '<br>식상: ' + list(t.topics.output) + '<br>인성: ' + list(t.topics.resource), gen.monthTg === t.tg)
      + row('재물', '재성: ' + list(gen.topics.wealth), '재성: ' + list(t.topics.wealth), sig(gen.topics.wealth) === sig(t.topics.wealth))
      + row('인연', '배우자성(' + gen.topics.spouseGroup + '): ' + list(gen.topics.spouse) + '<br>배우자 자리(일지): ' + T(gen.dayBranchTg), '배우자성(' + t.topics.spouseGroup + '): ' + list(t.topics.spouse), sig(gen.topics.spouse) === sig(t.topics.spouse))
      + '</tbody></table></div>'
      + (t.yong ? '<p class="small">용(用)으로 찾는 자리([B] 661쪽): ' + list(t.yong) + '. 어느 글자를 쓸지는 학자마다 다를 수 있습니다.</p>' : '')
      + '<p class="note">성격·직업 낱말은 [B] 논문 사례에 나온 것만 적었습니다. 논문 사례에서는 다른 자리 글자를 함께 보기도 합니다.</p></section>';

    var now = opt.now || Date.now(), cur = -1;
    t.daeun.forEach(function (x, i) { if (x.startMs <= now) cur = i; });
    var du = '<section class="card"><div class="card-h"><h2>대운 비교</h2><span class="note">대운 간지와 시작 나이는 같고, 읽는 글자와 기준이 다릅니다</span></div>'
      + '<div class="tbl-wrap"><table class="dt"><thead><tr><th>나이</th><th>대운</th><th>일반(운간 · 운지)</th><th>시주간명법</th></tr></thead><tbody>'
      + t.daeun.map(function (x, i) {
        return '<tr' + (i === cur ? ' style="font-weight:800"' : '') + '><td>' + x.startAge + '세' + (i === cur ? ' · 지금' : '') + '</td><td>' + E(x.gz) + '</td><td>' + T(x.general.stem) + ' · ' + T(x.general.branch) + '</td><td>' + (x.twin ? x.twin.part + ' ' + E(x.twin.char) + ' ' + T(x.twin.tg) : '<span class="small muted">TODO</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      + (n <= 2 ? '<p class="note">' + (n === 1 ? '첫째는 운의 천간' : '둘째는 운의 지지(본기)') + '를 위주로, 적용 글자 ' + E(g.char) + '를 \'나\'로 놓고 읽습니다([B] 661쪽).</p>' : '') + '</section>';

    var todo = '<section class="card"><div class="card-h"><h2>아직 확인되지 않은 규칙 (TODO)</h2></div><ul class="tw-why">' + t.todos.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul></section>';
    return head + both + cmp + du + todo + scope;
  }

  // 궁합 탭 위에 붙는 '쌍둥이 간 궁합'. opt: { me, other, esc, term, kw(십성 설명) }
  function pairHtml(M, ch, opt) {
    var TH = G.MantraTwinHour, E = opt.esc, T = opt.term || function (k) { return E(k); }, me = opt.me, other = opt.other || (me === 1 ? 2 : 1), kw = opt.kw || {};
    var head = '<section class="card"><div class="card-h"><h2>쌍둥이 간 궁합</h2><span class="note">나(' + E(TH.ORDERS[me - 1].name) + ')와 쌍둥이 형제·자매 · 시주간명법의 적용 글자로 서로를 읽습니다</span></div>'
      + '<div class="tw-orders" role="group" aria-label="상대 순서">' + TH.ORDERS.filter(function (o) { return o.n !== me; }).map(function (o) {
        return '<button type="button" class="btn' + (o.n === other ? ' primary' : ' ghost') + '" data-tw-mate="' + o.n + '" aria-pressed="' + (o.n === other) + '">' + o.name + '</button>';
      }).join('') + '</div>';
    var r = TH.pair(M, ch, me, other);
    if (!r.ok) return head + '<p class="err">' + E(r.reason) + '</p></section>';
    var box = function (t, label) { return '<div class="tw-glyph"><b class="ch">' + E(t.glyph.char) + '</b><div><div><b>' + E(label) + ' · ' + E(t.order.name) + '</b></div><div class="small">' + E(t.glyph.label) + ' · ' + EL[t.glyph.el] + '</div></div></div>'; };
    var line = function (label, tg) { return '<li>' + label + ' <b>' + T(tg) + '</b>' + (kw[tg] ? ' — ' + E(kw[tg]) : '') + '</li>'; };
    return head + '<div class="tw-orders">' + box(r.me, '나') + box(r.other, '상대') + '</div><ul class="tw-why">'
      + line('상대의 글자는 나에게', r.otherToMe) + line('내 글자는 상대에게', r.meToOther)
      + '<li>오행: ' + E(r.elRel) + '</li><li>천간 합·충: ' + (r.bond || '없음') + (r.me.glyph.part === 'branch' || r.other.glyph.part === 'branch' ? ' (시지는 본기 천간으로 봅니다)' : '') + '</li></ul>'
      + '<p class="note">원국과 대운은 두 사람이 같아서, 차이는 적용 글자에서만 나옵니다. 쌍둥이끼리의 궁합 판정 규칙은 확인한 논문에 없어 점수를 매기지 않으며 참고용입니다. 성별이 같은 일란성 쌍둥이에게만 해당합니다.</p></section>';
  }

  var api = { pairHtml: pairHtml, html: html, injectCss: injectCss };
  G.MantraTwinHourView = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
