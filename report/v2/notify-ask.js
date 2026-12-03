// 로그인한 회원에게 '카카오톡 알림 받기'(구매 완료·문의 답변·만료 안내 — 광고 아님)를 한 번 묻는 아래쪽 창. 2026-12-03
// 마이페이지 카드(report/hub/hub-me.js)와 같은 API: functions/api/account/notify.js
// 보이는 조건: 서버가 available·아직 번호 없음·이 기기에서 이 회원에게 아직 안 물음. 저장하든 '다음에'를 누르든 다시 묻지 않는다.
(function (root) {
  'use strict';
  var doc = root.document, busy = false;
  var NK = { paid: '구매 완료', answer: '1:1 문의 답변', expire: '이용 기간 만료 전' };
  function uid(token) {
    try { var p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(root.atob(p)))).sub || ''; } catch (e) { return ''; }
  }
  function store(k, v) { try { if (v === undefined) return root.localStorage.getItem(k); root.localStorage.setItem(k, v); } catch (e) { return null; } }
  function post(token, body) {
    return fetch('/api/account/notify', { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': token }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; j._status = r.status; return j; }); })
      .catch(function () { return { _ok: false, _status: 0 }; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CSS = '.nask{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(20,16,14,.45);font-family:inherit}' +
    '.nask-card{width:100%;max-width:440px;margin:0 auto;background:#fffdf9;color:#2a2420;border-radius:18px 18px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.18);box-sizing:border-box}' +
    '@media(min-width:640px){.nask{align-items:center}.nask-card{border-radius:18px}}' +
    '.nask h2{margin:0 0 8px;font-size:1.08rem;line-height:1.4}.nask p{margin:0 0 12px;font-size:.9rem;line-height:1.6;color:#5a504a}' +
    '.nask input{width:100%;box-sizing:border-box;font-size:1.05rem;padding:12px 14px;border:1px solid #d8cfc6;border-radius:10px;background:#fff;color:#2a2420}' +
    '.nask-acts{display:flex;gap:8px;margin-top:12px}.nask-acts button{flex:1;font-size:.98rem;padding:12px;border-radius:10px;border:0;cursor:pointer}' +
    '.nask-ok{background:#b3261e;color:#fff;font-weight:600}.nask-ok:disabled{opacity:.6}.nask-no{background:#eee7df;color:#4a403a}' +
    '.nask-msg{min-height:1.2em;margin:8px 0 0!important;color:#b3261e!important;font-size:.85rem!important}.nask small{display:block;margin-top:10px;color:#8a7f77;font-size:.78rem;line-height:1.5}.nask small a{color:inherit}';
  function show(token, d, key) {
    if (!doc.getElementById('naskCss')) { var st = doc.createElement('style'); st.id = 'naskCss'; st.textContent = CSS; doc.head.appendChild(st); }
    var kinds = (d.kinds || []).map(function (k) { return NK[k]; }).filter(Boolean).join(' · ') || '구매·문의 안내';
    var box = doc.createElement('div'); box.className = 'nask'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'naskT');
    box.innerHTML = '<form class="nask-card" novalidate><h2 id="naskT">카카오톡으로 안내를 받아 보세요</h2>' +
      '<p>' + esc(kinds) + ' 소식을 카카오톡 알림톡으로 보내 드려요. 광고는 보내지 않아요.</p>' +
      '<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="휴대폰 번호 (01012345678)" aria-label="휴대폰 번호">' +
      '<p class="nask-msg" role="status"></p>' +
      '<div class="nask-acts"><button type="button" class="nask-no">다음에</button><button type="submit" class="nask-ok">알림 받기</button></div>' +
      '<small>이 번호는 위 안내를 보낼 때만 쓰고, 마이페이지에서 언제든 끄거나 바꿀 수 있어요. <a href="/report/legal/privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></small></form>';
    doc.body.appendChild(box);
    var form = box.querySelector('form'), msg = box.querySelector('.nask-msg'), ok = box.querySelector('.nask-ok'), inp = form.elements.phone;
    var close = function () { store(key, '1'); if (box.parentNode) box.parentNode.removeChild(box); doc.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    doc.addEventListener('keydown', onKey);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    box.querySelector('.nask-no').addEventListener('click', close);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ph = inp.value.replace(/[^0-9]/g, '');
      if (!/^01[016789][0-9]{7,8}$/.test(ph)) { msg.textContent = '휴대폰 번호를 확인해 주세요(010으로 시작하는 번호).'; inp.focus(); return; }
      ok.disabled = true; msg.textContent = '';
      post(token, { action: 'set', phone: ph }).then(function (r) {
        ok.disabled = false;
        if (!r._ok) { msg.textContent = r._status === 401 ? '로그인이 만료됐어요. 마이페이지에서 다시 등록해 주세요.' : (r.error || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'); return; }
        form.innerHTML = '<h2>카카오톡 알림을 켰어요</h2><p>' + esc(r.phone || '') + ' 번호로 보내 드릴게요. 마이페이지에서 언제든 끌 수 있어요.</p><div class="nask-acts"><button type="button" class="nask-ok">확인</button></div>';
        form.querySelector('.nask-ok').addEventListener('click', close);
      });
    });
  }
  // token: Supabase 로그인 토큰. 조건이 맞을 때만 창을 띄운다
  function maybe(token) {
    if (!token || busy || doc.querySelector('.nask')) return;
    var id = uid(token); if (!id) return;
    var key = 'mt_notify_ask:' + id.slice(0, 12);
    if (store(key)) return;
    try { if (root.sessionStorage.getItem(key)) return; root.sessionStorage.setItem(key, '1'); } catch (e) { }   // 서버 확인은 탭마다 한 번만
    busy = true;
    post(token, { action: 'get' }).then(function (d) {
      busy = false;
      if (!d._ok || !d.available) return;          // 아직 열리지 않음: 표시하지 않고 다음에 다시 확인
      if (d.on) { store(key, '1'); return; }       // 이미 번호가 있음
      show(token, d, key);
    });
  }
  root.MtNotifyAsk = { maybe: maybe, _uid: uid };
})(window);
