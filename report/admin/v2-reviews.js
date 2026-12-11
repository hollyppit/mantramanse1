/* 관리자 '결제·상품' 화면의 후기 카드(2026-12-09). 서버: /api/commerce/review-admin (functions/api/commerce/review-admin.js)
   손님이 상세풀이 각 주제 마지막 장 끝에서 남긴 후기(별점 1~5 + 선택 글). 주제별 평균·목록·숨기기.
   후기 쿠폰(2026-12-11): 자동 지급 켜기/끄기·할인율·유효기간·글자 수·산 주제만, 지급 내역(후기·쿠폰·할인 주제·사용 여부). 서버 /api/commerce/review-coupon-admin */
(function () {
  'use strict';
  var pw = '', box = null, S = { d: null, msg: '', err: false, world: '', stars: 0, hidden: false, rc: null, rcMsg: '', rcErr: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kstAt = function (t) { if (!t) return ''; var d = new Date(Date.parse(t) + 9 * 3600000); return isNaN(d) ? '' : d.toISOString().slice(0, 16).replace('T', ' '); };
  var star = function (n) { return '<span style="color:#e8b85c">' + '★★★★★'.slice(0, n) + '</span><span class="muted">' + '★★★★★'.slice(n) + '</span>'; };
  function api(method, body, url) {
    return fetch(url || '/api/commerce/review-admin', { method: method, headers: { authorization: 'Bearer ' + pw, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  var RCST = { unused: '안 씀', reserved: '결제 중', used: '<b style="color:#8c8">사용함</b>', expired: '<span class="muted">기간 끝남</span>' };
  function rcHtml() {
    var r = S.rc;
    if (!r) return '<div class="card" style="margin-top:12px"><h3 style="margin:0;color:var(--gold)">후기 쿠폰</h3><p class="muted">불러오는 중…</p></div>';
    var st = r.settings || {}, note = r.error === 'no-table' ? '<p style="color:#e88">후기 쿠폰 표가 아직 없습니다. DB 마이그레이션(20261211_review_coupons)을 적용해야 쿠폰이 지급돼요(지금은 후기만 저장).</p>' : r.error ? '<p style="color:#e88">지급 내역을 불러오지 못했습니다.</p>' : '';
    var rows = (r.grants || []).map(function (g) {
      return '<tr><td class="muted" style="font-size:.8rem;white-space:nowrap">' + esc(kstAt(g.at)) + '</td><td class="muted" style="font-size:.8rem">회원 ' + esc(g.member) + '</td>' +
        '<td style="white-space:nowrap">' + esc(g.world_name || g.world || '') + (g.rating ? ' ' + star(g.rating) : '') + '</td><td style="max-width:280px;white-space:pre-wrap;word-break:break-word;font-size:.85rem">' + esc(g.body || '') + '</td>' +
        '<td style="white-space:nowrap"><code>' + esc(g.code) + '</code><br><span class="muted" style="font-size:.8rem">' + esc(g.percent) + '% · ' + esc(g.product_name || '') + (g.ends_at ? ' · ' + esc(kstAt(g.ends_at).slice(0, 10)) + '까지' : '') + '</span></td>' +
        '<td style="white-space:nowrap">' + (RCST[g.status] || esc(g.status)) + (g.order_id ? '<br><span class="muted" style="font-size:.75rem">' + esc(g.order_id) + '</span>' : '') + '</td></tr>';
    }).join('');
    var stats = r.stats || {};
    return '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">후기 쿠폰 자동 지급</h3>' + note +
      '<p class="muted" style="margin:0 0 8px;font-size:.85rem">후기를 남긴 회원에게 <b>무작위로 고른 상세풀이 주제 하나</b>를 할인받는 1회용 쿠폰을 자동으로 줍니다. 회원 1명당 평생 1장, 비회원은 후기만 저장. 쿠폰은 그 회원만 쓸 수 있고, 쿠폰 공통 규칙(최소 상품 가격 등)도 그대로 적용돼요. 바꾼 설정은 이후 지급분부터.</p>' +
      '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:8px">' +
      '<label><input type="checkbox" id="rcOn"' + (st.on ? ' checked' : '') + '> 자동 지급 켜기</label>' +
      '<label class="muted" style="font-size:.85rem">할인율 <input id="rcPct" type="number" min="1" max="99" style="width:64px" value="' + esc(st.percent) + '">%</label>' +
      '<label class="muted" style="font-size:.85rem">유효기간 <input id="rcDays" type="number" min="1" max="365" style="width:64px" value="' + esc(st.days) + '">일</label>' +
      '<label class="muted" style="font-size:.85rem">글 최소 <input id="rcMin" type="number" min="0" max="500" style="width:64px" value="' + esc(st.minChars) + '">자(띄어쓰기 빼고)</label>' +
      '<label class="muted" style="font-size:.85rem"><input type="checkbox" id="rcOwned"' + (st.ownedOnly ? ' checked' : '') + '> 그 주제를 산 회원만</label>' +
      '<button class="btn" id="rcSave">설정 저장</button></div>' +
      (S.rcMsg ? '<p style="color:' + (S.rcErr ? '#e88' : '#8c8') + '">' + esc(S.rcMsg) + '</p>' : '') +
      '<p class="muted" style="font-size:.85rem;margin:0 0 6px">지급 ' + (stats.total || 0) + '장 · 사용 ' + (stats.used || 0) + '장 (최근 300건)</p>' +
      (rows ? '<div style="overflow:auto;max-height:420px"><table style="width:100%;border-collapse:collapse;font-size:.88rem"><thead><tr><th>지급 시각</th><th>회원</th><th>후기</th><th>글</th><th>쿠폰</th><th>사용</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">아직 지급한 쿠폰이 없습니다.</p>') + '</div>';
  }
  function rcLoad() { api('GET', null, '/api/commerce/review-coupon-admin').then(function (d) { S.rc = d; draw(); }).catch(function (e) { S.rc = { settings: {}, grants: [], error: 'load-failed' }; S.rcMsg = e.message; S.rcErr = true; draw(); }); }
  function draw() {
    if (!box) return;
    var d = S.d;
    if (!d) { box.innerHTML = rcHtml() + '<div class="card" style="margin-top:12px"><h3 style="margin:0;color:var(--gold)">후기</h3><p class="muted">불러오는 중…</p></div>'; wire(); return; }
    var note = d.error === 'no-table' ? '<p style="color:#e88">후기 표가 아직 없습니다. DB 마이그레이션(20261209_reading_reviews)을 적용해야 받을 수 있어요.</p>' : d.error ? '<p style="color:#e88">후기를 불러오지 못했습니다.</p>' : '';
    var sum = d.summary || {}, ws = Object.keys(sum);
    var chips = ws.length ? ws.map(function (w) { var s = sum[w]; return '<button class="btn' + (S.world === w ? ' on' : '') + '" data-rv-world="' + esc(w) + '">' + esc(s.name || w) + ' · ' + s.avg + '점 · ' + s.n + '건</button>'; }).join(' ') : '<span class="muted">아직 후기가 없습니다.</span>';
    var list = (d.reviews || []).filter(function (r) { return (!S.world || r.world === S.world) && (!S.stars || r.rating === S.stars) && (S.hidden || !r.hidden); });
    var rows = list.map(function (r) {
      return '<tr' + (r.hidden ? ' style="opacity:.5"' : '') + '><td class="muted" style="font-size:.8rem;white-space:nowrap">' + esc(kstAt(r.created_at)) + '</td><td style="white-space:nowrap">' + esc(r.world_name || r.world) + '</td><td style="white-space:nowrap">' + star(r.rating) + '</td>' +
        '<td style="white-space:pre-wrap;word-break:break-word">' + (r.body ? esc(r.body) : '<span class="muted">(글 없음)</span>') + '</td>' +
        '<td class="muted" style="font-size:.8rem;white-space:nowrap">' + (r.member ? '회원 ' + esc(r.member) : '비회원') + (r.owned ? ' · <b style="color:var(--gold)">구매</b>' : '') + '</td>' +
        '<td><button class="btn" data-rv-hide="' + r.id + '" data-on="' + (r.hidden ? '0' : '1') + '">' + (r.hidden ? '보이기' : '숨기기') + '</button></td></tr>';
    }).join('');
    box.innerHTML = rcHtml() + '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">후기</h3>' + note +
      '<p class="muted" style="margin:0 0 8px;font-size:.85rem">손님이 상세풀이 각 주제의 마지막 장 끝에서 남긴 후기예요(쓰는 건 선택). 최근 300건, 평균은 숨긴 후기를 빼고 셉니다. \'구매\'는 그 주제를 산 회원이 쓴 후기.</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="btn' + (!S.world ? ' on' : '') + '" data-rv-world="">전체</button> ' + chips + '</div>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><label class="muted" style="font-size:.85rem">별점 <select id="rvStars"><option value="0">전체</option>' + [5, 4, 3, 2, 1].map(function (n) { return '<option value="' + n + '"' + (S.stars === n ? ' selected' : '') + '>' + n + '점</option>'; }).join('') + '</select></label>' +
      '<label class="muted" style="font-size:.85rem"><input type="checkbox" id="rvHidden"' + (S.hidden ? ' checked' : '') + '> 숨긴 후기도 보기</label><button class="btn" id="rvReload">새로고침</button></div>' +
      (S.msg ? '<p style="color:' + (S.err ? '#e88' : '#8c8') + '">' + esc(S.msg) + '</p>' : '') +
      (rows ? '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:.88rem"><thead><tr><th>시각</th><th>주제</th><th>별점</th><th>내용</th><th>쓴 사람</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">조건에 맞는 후기가 없습니다.</p>') + '</div>';
    wire();
  }
  function wire() {
    var sv = box.querySelector('#rcSave');
    if (sv) sv.onclick = function () {
      var v = function (id) { return box.querySelector(id).value; };
      sv.disabled = true;
      api('PUT', { on: box.querySelector('#rcOn').checked, percent: +v('#rcPct'), days: +v('#rcDays'), minChars: +v('#rcMin'), ownedOnly: box.querySelector('#rcOwned').checked }, '/api/commerce/review-coupon-admin')
        .then(function (d) { S.rc.settings = d.settings; S.rcMsg = '저장했습니다'; S.rcErr = false; draw(); })
        .catch(function (e) { S.rcMsg = e.message; S.rcErr = true; draw(); });
    };
    box.querySelectorAll('[data-rv-world]').forEach(function (b) { b.onclick = function () { S.world = b.dataset.rvWorld; draw(); }; });
    var st = box.querySelector('#rvStars'); if (st) st.onchange = function () { S.stars = +st.value; draw(); };
    var hd = box.querySelector('#rvHidden'); if (hd) hd.onchange = function () { S.hidden = hd.checked; draw(); };
    var rl = box.querySelector('#rvReload'); if (rl) rl.onclick = function () { S.msg = ''; S.rcMsg = ''; load(); rcLoad(); };
    box.querySelectorAll('[data-rv-hide]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; api('POST', { action: 'hide', id: +b.dataset.rvHide, hidden: b.dataset.on === '1' }).then(function () { S.msg = b.dataset.on === '1' ? '숨겼습니다' : '다시 보이게 했습니다'; S.err = false; load(); }).catch(function (e) { S.msg = e.message; S.err = true; draw(); }); };
    });
  }
  function load() { api('GET').then(function (d) { S.d = d; draw(); }).catch(function (e) { S.d = { reviews: [], summary: {} }; S.msg = '후기를 불러오지 못했습니다: ' + e.message; S.err = true; draw(); }); }
  window.V2Reviews = { open: function (password, el) { pw = password; box = el; if (!box) return; S.msg = ''; S.rcMsg = ''; draw(); load(); rcLoad(); } };
})();
