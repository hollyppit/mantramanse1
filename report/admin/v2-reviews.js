/* 관리자 '결제·상품' 화면의 후기 카드(2026-12-09). 서버: /api/commerce/review-admin (functions/api/commerce/review-admin.js)
   손님이 상세풀이 각 주제 마지막 장 끝에서 남긴 후기(별점 1~5 + 선택 글). 주제별 평균·목록·숨기기. */
(function () {
  'use strict';
  var pw = '', box = null, S = { d: null, msg: '', err: false, world: '', stars: 0, hidden: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kstAt = function (t) { if (!t) return ''; var d = new Date(Date.parse(t) + 9 * 3600000); return isNaN(d) ? '' : d.toISOString().slice(0, 16).replace('T', ' '); };
  var star = function (n) { return '<span style="color:#e8b85c">' + '★★★★★'.slice(0, n) + '</span><span class="muted">' + '★★★★★'.slice(n) + '</span>'; };
  function api(method, body) {
    return fetch('/api/commerce/review-admin', { method: method, headers: { authorization: 'Bearer ' + pw, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  function draw() {
    if (!box) return;
    var d = S.d;
    if (!d) { box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0;color:var(--gold)">후기</h3><p class="muted">불러오는 중…</p></div>'; return; }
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
    box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">후기</h3>' + note +
      '<p class="muted" style="margin:0 0 8px;font-size:.85rem">손님이 상세풀이 각 주제의 마지막 장 끝에서 남긴 후기예요(쓰는 건 선택). 최근 300건, 평균은 숨긴 후기를 빼고 셉니다. \'구매\'는 그 주제를 산 회원이 쓴 후기.</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="btn' + (!S.world ? ' on' : '') + '" data-rv-world="">전체</button> ' + chips + '</div>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><label class="muted" style="font-size:.85rem">별점 <select id="rvStars"><option value="0">전체</option>' + [5, 4, 3, 2, 1].map(function (n) { return '<option value="' + n + '"' + (S.stars === n ? ' selected' : '') + '>' + n + '점</option>'; }).join('') + '</select></label>' +
      '<label class="muted" style="font-size:.85rem"><input type="checkbox" id="rvHidden"' + (S.hidden ? ' checked' : '') + '> 숨긴 후기도 보기</label><button class="btn" id="rvReload">새로고침</button></div>' +
      (S.msg ? '<p style="color:' + (S.err ? '#e88' : '#8c8') + '">' + esc(S.msg) + '</p>' : '') +
      (rows ? '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:.88rem"><thead><tr><th>시각</th><th>주제</th><th>별점</th><th>내용</th><th>쓴 사람</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">조건에 맞는 후기가 없습니다.</p>') + '</div>';
    wire();
  }
  function wire() {
    box.querySelectorAll('[data-rv-world]').forEach(function (b) { b.onclick = function () { S.world = b.dataset.rvWorld; draw(); }; });
    var st = box.querySelector('#rvStars'); if (st) st.onchange = function () { S.stars = +st.value; draw(); };
    var hd = box.querySelector('#rvHidden'); if (hd) hd.onchange = function () { S.hidden = hd.checked; draw(); };
    var rl = box.querySelector('#rvReload'); if (rl) rl.onclick = function () { S.msg = ''; load(); };
    box.querySelectorAll('[data-rv-hide]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; api('POST', { action: 'hide', id: +b.dataset.rvHide, hidden: b.dataset.on === '1' }).then(function () { S.msg = b.dataset.on === '1' ? '숨겼습니다' : '다시 보이게 했습니다'; S.err = false; load(); }).catch(function (e) { S.msg = e.message; S.err = true; draw(); }); };
    });
  }
  function load() { api('GET').then(function (d) { S.d = d; draw(); }).catch(function (e) { S.d = { reviews: [], summary: {} }; S.msg = '후기를 불러오지 못했습니다: ' + e.message; S.err = true; draw(); }); }
  window.V2Reviews = { open: function (password, el) { pw = password; box = el; if (!box) return; S.msg = ''; draw(); load(); } };
})();
