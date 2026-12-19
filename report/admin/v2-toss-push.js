/* 관리자 '결제·상품' 화면의 토스 미니앱 '오늘의 운 확인하기' 매일 아침 알림 카드(2026-12-19, 옛 타로 '오늘의 카드' 알림을 대신함). 서버: /api/toss/push (functions/_toss-push.js)
   - 앱인토스 콘솔 > 푸시알림 > '직접 API로 발송하기' 템플릿의 발송 코드(mantra-fortune-…)를 넣고 켠다
   - 템플릿 변수 이름: luck(십신 이름) · hint(그날 한 줄) — 콘솔 템플릿과 같은 이름이어야 값이 들어간다
   - 시험 보내기: 켜 두면 미니앱에서 알림을 신청하는 순간 그 사람에게 오늘의 운 알림을 한 번 바로 보낸다(토스 앱 QR 확인용)
   - 매일 오전 8시 발송은 Worker(workers/toss-push-cron.js)가 부른다. '지금 보내기'는 오늘 이미 보냈어도 다시 보낸다 */
(function () {
  'use strict';
  var pw = '', box = null, S = { d: null, msg: '', err: false, busy: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function api(method, body) {
    return fetch('/api/toss/push', { method: method, headers: { authorization: 'Bearer ' + pw, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok && !(d && d.date)) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  function draw() {
    if (!box) return;
    var d = S.d;
    if (!d) { box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0;color:var(--gold)">토스 미니앱 오늘의 운 알림</h3><p class="muted">불러오는 중…</p></div>'; return; }
    var code = String(d.code || '').replace(/^mantra-fortune-/, '');
    var sample = (d.sample || []).map(function (c) { return esc(c.luck); }).join(', ');
    box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">토스 미니앱 오늘의 운 알림</h3>' +
      '<p class="muted" style="margin:0 0 8px;font-size:.85rem">매일 아침 8시, 미니앱에서 알림을 신청한 사람마다 일진 캘린더의 오늘 십신(예: 편관)을 넣어 보내요. 앱인토스 콘솔 &gt; 푸시알림 &gt; <b>직접 API로 발송하기</b> 템플릿의 발송 코드를 넣어요. 템플릿 변수 이름은 <code>luck</code>(십신 이름) · <code>hint</code>(그날 한 줄, "…날"로 끝남)로 맞춰야 값이 들어가요. 예전 타로 알림 템플릿 코드는 쓰면 안 돼요.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:.88rem">' +
      '<label>발송 코드 <span style="font-family:monospace">mantra-fortune-</span><input id="tpuCode" value="' + esc(code) + '" placeholder="daily-luck" style="width:12em;font-family:monospace"></label>' +
      '<label><input type="checkbox" id="tpuOn"' + (d.on ? ' checked' : '') + '> 매일 발송 켜기</label>' +
      '<label><input type="checkbox" id="tpuTest"' + (d.test ? ' checked' : '') + '> 신청하면 바로 한 번 보내기(시험)</label>' +
      '<button class="btn" id="tpuSave">저장</button></div>' +
      '<p class="muted" style="margin:8px 0 0;font-size:.82rem">신청한 사람 ' + (d.subs == null ? '?' : d.subs) + '명' + (sample ? ' · 오늘의 운 예: ' + sample : '') + ' · 매일 발송 비밀값 ' + (d.secret ? '설정됨' : '<b style="color:#e0a040">없음(TOSS_PUSH_SECRET)</b>') + (d.at ? ' · 마지막 저장 ' + esc(String(d.at).slice(0, 16).replace('T', ' ')) + ' (UTC)' : '') + '</p>' +
      '<div style="margin-top:8px"><button class="btn" id="tpuDry"' + (S.busy ? ' disabled' : '') + '>오늘 발송 미리 계산</button> <button class="btn" id="tpuRun"' + (S.busy ? ' disabled' : '') + '>지금 보내기</button></div>' +
      (S.msg ? '<p style="margin:8px 0 0;color:' + (S.err ? '#e88' : '#8c8') + ';white-space:pre-wrap">' + esc(S.msg) + '</p>' : '') + '</div>';
    box.querySelector('#tpuSave').onclick = save;
    box.querySelector('#tpuDry').onclick = function () { run({ dry: true }); };
    box.querySelector('#tpuRun').onclick = function () { if (confirm('신청한 사람 모두에게 지금 오늘의 운 알림을 보낼까요? 오늘 이미 보냈어도 다시 보내요.')) run({ force: true }); };
  }
  function save() {
    var c = box.querySelector('#tpuCode').value.trim().replace(/^mantra-fortune-/, '');
    api('PUT', { code: c ? 'mantra-fortune-' + c : '', on: box.querySelector('#tpuOn').checked, test: box.querySelector('#tpuTest').checked })
      .then(function () { S.msg = '저장했어요(바로 적용)'; S.err = false; load(); }).catch(function (e) { S.msg = e.message; S.err = true; draw(); });
  }
  function run(o) {
    S.busy = true; S.msg = o.dry ? '계산 중…' : '보내는 중…'; S.err = false; draw();
    api('POST', Object.assign({ action: 'run' }, o)).then(function (r) {
      S.busy = false;
      if (r.dry) S.msg = r.date + ' 대상 ' + r.subs + '명' + (r.sample && r.sample.length ? ' · 예: ' + r.sample.map(function (c) { return c.luck; }).join(', ') : '');
      else if (r.skipped) S.msg = r.skipped === 'off' ? '매일 발송이 꺼져 있어 보내지 않았어요.' : '오늘은 이미 보냈어요.';
      else { S.msg = r.date + ' 보냄 ' + r.sent + ' · 실패 ' + r.failed + ' (대상 ' + r.subs + '명)' + (r.errors && r.errors.length ? '\n오류: ' + r.errors.join(', ') : ''); S.err = r.failed > 0; }
      draw();
    }).catch(function (e) { S.busy = false; S.msg = e.message; S.err = true; draw(); });
  }
  function load() { api('GET').then(function (d) { S.d = d; draw(); }).catch(function (e) { S.d = {}; S.msg = '불러오지 못했어요: ' + e.message; S.err = true; draw(); }); }
  window.V2TossPush = { open: function (password, el) { pw = password; box = el; if (!box) return; S.msg = ''; draw(); load(); } };
})();
