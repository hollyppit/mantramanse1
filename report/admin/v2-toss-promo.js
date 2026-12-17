/* 관리자 '결제·상품' 화면의 토스 미니앱 포인트 프로모션 카드(2026-12-17). 서버: /api/toss/promo (functions/_toss-promo.js)
   - 미션: 토스 로그인하기 · 첫 구매하기 · 오늘 출석하기(하루 한 번) · 7일 연속 출석(2026-12-18). 미션마다 앱인토스 콘솔의 프로모션 코드·지급 금액(1~4,999)·켜기
   - 한 사람에게 코드마다 한 번만 지급(코드를 바꾸면 새 프로모션). 콘솔 '테스트하기' 때는 코드 앞에 TEST_ 를 붙여 저장 → 토스 앱 QR 로 한 번 받아 보기 */
(function () {
  'use strict';
  var pw = '', box = null, S = { d: null, msg: '', err: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var NAME = { login: '토스 로그인하기', purchase: '첫 구매하기', attend: '오늘 출석하기', streak7: '7일 연속 출석' };
  var HINT = { login: '미니앱에서 토스로 로그인하면(이미 로그인한 사람은 다음에 앱을 열 때) 한 번 지급', purchase: '인앱 상품을 산 기록(환불 안 됨)이 있으면 구매 직후 한 번 지급', attend: '홈 도장판의 \'오늘 출석하기\'를 누르면 하루 한 번 지급(한국 시간 기준 날짜)', streak7: '연속 7·14·21…일째 출석하는 날 출석 포인트에 더해 한 번 더 지급' };
  function api(method, body) {
    return fetch('/api/toss/promo', { method: method, headers: { authorization: 'Bearer ' + pw, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  function draw() {
    if (!box) return;
    var d = S.d;
    if (!d) { box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0;color:var(--gold)">토스 미니앱 포인트 프로모션</h3><p class="muted">불러오는 중…</p></div>'; return; }
    var rows = ['login', 'purchase', 'attend', 'streak7'].map(function (m) {
      var c = d[m] || {};
      return '<tr><td><b>' + NAME[m] + '</b><br><span class="muted" style="font-size:.78rem">' + HINT[m] + '</span></td>' +
        '<td><input data-tp="' + m + '" data-k="code" value="' + esc(c.code || '') + '" placeholder="콘솔 프로모션 코드" style="width:15em;font-family:monospace"></td>' +
        '<td><input data-tp="' + m + '" data-k="amount" type="number" min="1" max="4999" value="' + (c.amount || '') + '" style="width:6em"> 포인트</td>' +
        '<td><label><input type="checkbox" data-tp="' + m + '" data-k="on"' + (c.on ? ' checked' : '') + '> 지급 켜기</label>' + (c.on && /^TEST_/.test(c.code || '') ? '<br><span style="color:#e0a040;font-size:.78rem">테스트 코드(실제 지급 없음)</span>' : '') + '</td></tr>';
    }).join('');
    box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">토스 미니앱 포인트 프로모션</h3>' +
      '<p class="muted" style="margin:0 0 8px;font-size:.85rem">앱인토스 콘솔 > 프로모션에서 \'미션 진행하고 포인트 받기\'를 등록하고 받은 코드를 넣어요. 한 사람에게 코드마다 한 번만 줘요(코드를 바꾸면 새로 받을 수 있음). 콘솔 검토 뒤 \'테스트하기\' 때는 코드 앞에 <code>TEST_</code> 를 붙여 저장하고 토스 앱(QR)에서 한 번 받아 본 다음, 실제 코드로 바꿔요. 1회 지급은 콘솔의 1회 최대 금액 이하로.</p>' +
      '<div style="overflow-x:auto"><table class="tbl" style="font-size:.85rem"><thead><tr><th>미션</th><th>프로모션 코드</th><th>금액</th><th>켜기</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div style="margin-top:8px"><button class="btn" id="tpSave">저장</button> <span class="muted" style="font-size:.8rem">' + (d.at ? '마지막 저장 ' + esc(String(d.at).slice(0, 16).replace('T', ' ')) + ' (UTC) · 판 ' + d.version : '아직 저장한 적 없음 — 모두 꺼짐') + '</span></div>' +
      (S.msg ? '<p style="margin:8px 0 0;color:' + (S.err ? '#e88' : '#8c8') + '">' + esc(S.msg) + '</p>' : '') + '</div>';
    box.querySelector('#tpSave').onclick = save;
  }
  function save() {
    var body = {};
    ['login', 'purchase', 'attend', 'streak7'].forEach(function (m) {
      var g = function (k) { return box.querySelector('[data-tp="' + m + '"][data-k="' + k + '"]'); };
      var amount = Math.round(+g('amount').value || 0);
      body[m] = { code: g('code').value.trim(), on: g('on').checked };
      if (amount) body[m].amount = amount;
    });
    api('PUT', body).then(function (d) { S.d = d; S.msg = '저장했어요(바로 적용)'; S.err = false; draw(); }).catch(function (e) { S.msg = e.message; S.err = true; draw(); });
  }
  window.V2TossPromo = { open: function (password, el) {
    pw = password; box = el; if (!box) return; S.msg = ''; draw();
    api('GET').then(function (d) { S.d = d; draw(); }).catch(function (e) { S.d = { login: {}, purchase: {}, attend: {}, streak7: {} }; S.msg = '불러오지 못했어요: ' + e.message; S.err = true; draw(); });
  } };
})();
