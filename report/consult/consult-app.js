// 전문가 상담 화면(2026-12-24) — /report/consult/
//   예약 시간 고르기·전화번호 남기기 → 결제(공용 결제 창 report/v2/paywall.js, 상품 cs30) → 그 시간에 원장이 손님 번호로 전화(아톡). 전화 대신 채팅 상담도 고를 수 있다. 30분이 끝나면 상담방에 알림이 남고, 연장 결제(cs30x)를 할 수 있다. 통화 녹음을 글자로 바꾼 줄도 같은 채팅에 '전화 상담'으로 보인다.
//   서버: POST /api/consult (functions/api/consult.js). 채팅은 4초마다 새 글을 받아 온다.
(function (root) {
  'use strict';
  var d = root.document, P = root.ReportV2 && root.ReportV2.Paywall;
  var mine = d.getElementById('csMine'), book = d.getElementById('csBook'), room = d.getElementById('csRoom');
  var S = { info: null, items: [], slot: '', mode: 'phone', extendId: '', skew: 0, endsAt: 0, startsAt: 0, tick: 0, live: null, ignore: '', ring: 0, started: false, room: null, last: 0, timer: 0, busy: false, draft: { name: '', phone: '', question: '' }, agree: false, member: undefined };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  var fmt = function (t, o) { return new Date(t).toLocaleString('ko-KR', Object.assign({ timeZone: 'Asia/Seoul' }, o)); };
  var dayText = function (t) { return fmt(t, { month: 'long', day: 'numeric', weekday: 'short' }); };
  var timeText = function (t) { return fmt(t, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); };
  var when = function (t) { return dayText(t) + ' ' + timeText(t); };
  function api(body) {
    return fetch('/api/consult', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, P ? P.headers() : {}), body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; j._status = r.status; return j; }); })
      .catch(function () { return { _ok: false, _status: 0 }; });
  }
  // 이 기기에 저장된 사주(상담자가 볼 출생 정보). 없으면 빼고 보낸다
  function saju() {
    try { var s = JSON.parse(root.localStorage.getItem('mantra-manse-v1') || 'null'); if (!s || !s.year) return null;
      return { name: String(s.name || '').slice(0, 30), birth: { year: +s.year, month: +s.month, day: +s.day, hour: s.hourUnknown || s.hour == null || s.hour === '' ? null : +s.hour, minute: +s.minute || 0, gender: s.gender, calendar: s.calendar || 'solar', leap: !!s.leap, lon: +s.lon || undefined, timeMode: s.timeMode, jasi: s.jasi, tz: s.tz } };
    } catch (e) { return null; }
  }
  function info() { var i = P && P.info(); return i || null; }
  function loginHtml() {
    var i = info(), c = (i && i.configured) || {};
    if (!c.login) return '<p class="cs-muted">지금은 로그인을 준비하고 있어요.</p>';
    return '<p class="cs-muted">예약하려면 먼저 로그인해 주세요.</p><div class="cs-acts"><button type="button" data-login="kakao">카카오로 시작하기</button><button type="button" data-login="google">구글로 시작하기</button>' + (c.naver ? '<button type="button" data-login="naver">네이버로 시작하기</button>' : '') + '</div>';
  }
  // 휴대폰 달력에 넣기: 앱을 닫아 두어도 달력이 알려 준다
  var stamp = function (t) { return new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ''); };
  var page = function (x) { return 'https://mantrafortune.com/report/consult/?call=' + (x.mode === 'chat' ? 'chat' : 'phone'); };
  function googleCal(x) { var a = Date.parse(x.slot); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('만트라 포춘 전문가 상담') + '&dates=' + stamp(a) + '/' + stamp(a + 1800000) + '&details=' + encodeURIComponent('상담방: ' + page(x)); }
  function icsText(x) {
    var a = Date.parse(x.slot), alarm = function (t) { return ['BEGIN:VALARM', 'TRIGGER:' + t, 'ACTION:DISPLAY', 'DESCRIPTION:전문가 상담', 'END:VALARM']; };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//mantrafortune//consult//KO', 'BEGIN:VEVENT', 'UID:' + x.id + '@mantrafortune.com', 'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(a), 'DTEND:' + stamp(a + 1800000), 'SUMMARY:만트라 포춘 전문가 상담', 'DESCRIPTION:상담방 ' + page(x), 'URL:' + page(x)]
      .concat(alarm('-P1D'), alarm('-PT10M'), ['END:VEVENT', 'END:VCALENDAR']).join('\r\n');
  }
  function saveIcs(id) {
    var x = S.items.filter(function (i) { return i.id === id; })[0]; if (!x) return;
    var url = root.URL.createObjectURL(new root.Blob([icsText(x)], { type: 'text/calendar;charset=utf-8' })), a = d.createElement('a');
    a.href = url; a.download = 'consult.ics'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { root.URL.revokeObjectURL(url); }, 5000);
  }
  function drawMine() {
    if (!S.items.length) { mine.innerHTML = ''; return; }
    var now = Date.now();
    mine.innerHTML = '<div class="cs-card"><h2>내 상담</h2>' + S.items.map(function (x) {
      var label = x.state === 'hold' ? '결제 확인 중' : x.state === 'done' || !x.canSend ? '상담 끝' : '예약 확정';
      var cancel = x.state === 'paid' && Date.parse(x.slot) - now > 24 * 3600000;
      return '<div class="cs-item"><div><b>' + esc(when(x.slot)) + '</b><div class="cs-small">' + (x.mode === 'chat' ? '채팅 상담' : '전화 상담') + ' · ' + label + '</div></div><div class="cs-acts">' +
        (x.state === 'hold' ? '' : '<button type="button" class="cs-primary" data-room="' + esc(x.id) + '">' + (x.canSend ? '상담방 들어가기' : '상담 기록 보기') + '</button>') +
        (Date.parse(x.slot) > now && x.state === 'paid' ? '<button type="button" data-ics="' + esc(x.id) + '">휴대폰 달력에 넣기</button><a class="cs-btn" href="' + esc(googleCal(x)) + '" target="_blank" rel="noopener">구글 달력</a>' : '') +
        (cancel ? '<button type="button" data-cancel="' + esc(x.order_id) + '">예약 취소·환불</button>' : '') + '</div></div>';
    }).join('') + '<p class="cs-small">취소·환불은 상담 24시간 전까지 직접 할 수 있어요.</p></div>';
  }
  function drawBook() {
    var f = S.info, i = info();
    if (!f) { book.innerHTML = '<p class="cs-muted">불러오는 중…</p>'; return; }
    if (!f.open) { book.innerHTML = '<div class="cs-card"><p>지금은 새 예약을 받지 않아요.</p></div>'; return; }
    var days = {}; f.slots.forEach(function (s) { (days[dayText(s)] = days[dayText(s)] || []).push(s); });
    var keys = Object.keys(days), html = '<div class="cs-card"><h2>상담 예약 · ' + f.minutes + '분 ' + won(f.price) + '</h2>';
    if (!keys.length) { book.innerHTML = html + '<p class="cs-muted">남은 시간이 없어요. 며칠 뒤 다시 확인해 주세요.</p></div>'; return; }
    html += '<div class="cs-days">' + keys.map(function (k) { return '<div class="cs-day"><b>' + esc(k) + '</b><div class="cs-slots">' + days[k].map(function (s) { return '<button type="button" data-slot="' + esc(s) + '" aria-pressed="' + (S.slot === s) + '">' + esc(timeText(s)) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div>';
    if (!i || !i.member) html += loginHtml();
    else {
      var s = saju();
      var chat = S.mode === 'chat';
      html += '<div class="cs-f"><b>상담 방법</b><div class="cs-slots"><button type="button" data-mode="phone" aria-pressed="' + !chat + '">전화 상담</button><button type="button" data-mode="chat" aria-pressed="' + chat + '">채팅 상담</button></div></div>' +
        '<label class="cs-f">부를 이름<input type="text" id="csName" maxlength="30" value="' + esc(S.draft.name || (s && s.name) || '') + '"></label>' +
        '<label class="cs-f">휴대폰 번호<input type="tel" id="csPhone" maxlength="20" inputmode="tel" autocomplete="tel" placeholder="010-1234-5678" value="' + esc(S.draft.phone) + '"></label>' +
        '<p class="cs-small">' + (chat ? '예약 시간에 이 번호로 알림톡을 보내 드려요. 버튼을 누르면 채팅방이 바로 열려요.' : (S.info.inApp ? '예약 시간에 이 번호로 알림톡을 보내 드려요. 버튼을 눌러 들어오면 전화가 와요.' : '예약 시간에 이 번호로 전화를 드려요. 그 전에 알림톡도 보내 드려요.')) + '</p>' +
        '<label class="cs-f">궁금한 것<textarea id="csQ" rows="3" maxlength="1000" placeholder="예: 내년에 이직해도 괜찮을까요?">' + esc(S.draft.question) + '</textarea></label>' +
        '<p class="cs-small">' + (s ? '이 기기에 저장한 생년월일·시각이 상담자에게 함께 전달돼요.' : '저장한 사주가 없어요. 생년월일과 태어난 시각을 위 칸에 적어 주세요.') + '</p>' +
        '<label class="cs-check"><input type="checkbox" id="csAgree"' + (S.agree ? ' checked' : '') + '><span>상담 채팅은 1년 이내로 보관해요(탈퇴하면 삭제). ' + (chat ? '' : '상담 통화는 녹음해 글자로 바꿔 이 채팅에 함께 남겨요. ') + '여기에 동의합니다.</span></label>' +
        '<p class="cs-small">상담이 30분보다 일찍 끝나도 남은 시간은 환불되거나 다음으로 넘어가지 않아요. <a href="/report/legal/refund.html">환불정책</a></p>' +
        '<button type="button" class="cs-primary cs-wide" data-buy>' + won(f.price) + ' 결제하고 예약하기</button><p class="cs-err" id="csErr" role="alert"></p>';
    }
    book.innerHTML = html + '</div>';
  }
  function load() {
    return api({ action: 'info' }).then(function (j) {
      S.info = j._ok ? j : { open: false, slots: [] };
      kakaoOut();
      if (S.slot && S.info.slots.indexOf(S.slot) < 0) S.slot = '';
      drawBook();
      var i = info(); if (!i || !i.member) { S.items = []; drawMine(); return; }
      return api({ action: 'mine' }).then(function (m) {
        S.items = m._ok ? m.items : []; drawMine();
        // 알림톡 링크(?call=phone|chat)로 들어오면 그 방식의 가장 가까운 상담방을 바로 연다
        var want = (/[?&]call=(phone|chat)/.exec(root.location.search) || [])[1];
        if (!want || S.opened) return;
        var near = S.items.filter(function (x) { return x.mode === want && x.canSend; }).sort(function (a, b) { return Math.abs(Date.parse(a.slot) - Date.now()) - Math.abs(Date.parse(b.slot) - Date.now()); })[0];
        if (near) { S.opened = true; openRoom(near.id); }
      });
    });
  }

  // ── 상담방
  function openRoom(id) {
    var it = S.items.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    closeRoom(); S.room = it; S.last = 0;
    room.hidden = false; mine.hidden = true; book.hidden = true;
    room.innerHTML = '<div class="cs-card"><div class="cs-item"><div><b>' + esc(when(it.slot)) + ' 상담</b></div><button type="button" data-back>목록으로</button></div>' +
      '<div class="cs-time"><b id="csLeft"></b><button type="button" class="cs-primary" id="csExt" data-extend hidden></button></div>' +
      '<div id="csCall" class="cs-call" hidden></div>' +
      (S.info.inApp && it.mode !== 'chat' && /KAKAOTALK|Instagram|FBAN|NAVER\(inapp/i.test(root.navigator.userAgent) ? '<p class="cs-err">이 앱 안 브라우저에서는 마이크가 안 될 수 있어요. 크롬이나 사파리로 열어 주세요.</p>' : '') +
      '<div class="cs-log" id="csLog" aria-live="polite"><p class="cs-muted" id="csEmpty">' + (it.mode === 'chat' ? '예약 시간에 여기에서 채팅으로 상담해요. 궁금한 것은 먼저 남겨 두셔도 돼요.' : S.info.inApp ? '예약 시간에 이 화면을 켜 두면 전화가 와요. 궁금한 것은 먼저 남겨 두셔도 돼요.' : '예약 시간에 남겨 주신 번호로 전화를 드려요. 통화 내용은 상담 뒤 여기에 글로 남아요. 궁금한 것은 먼저 남겨 두셔도 돼요.') + '</p></div>' +
      '<form class="cs-send" id="csForm"><textarea id="csText" maxlength="2000" placeholder="메시지" aria-label="메시지"></textarea><button type="submit" class="cs-primary">보내기</button></form><p class="cs-err" id="csRoomErr" role="alert"></p></div>';
    setSend(it.canSend);
    S.endsAt = 0; clearInterval(S.tick); S.tick = setInterval(tick, 1000);
    poll();
  }
  function tick() {
    var el = d.getElementById('csLeft'); if (!el || !S.endsAt) return;
    var now = Date.now() + S.skew, left = Math.ceil((S.endsAt - now) / 1000);
    if (S.live && S.started && left <= 0) drop('상담 시간이 끝나 통화가 끊겼어요.');
    el.textContent = now < S.startsAt ? '상담 시작 전' : left > 0 ? '남은 시간 ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) : '상담 시간 끝';
  }
  // ── 앱 통화: 원장이 걸면 '받기'가 뜬다
  var Call = root.ConsultCall;
  function callBox(html) { var el = d.getElementById('csCall'); if (!el) return; el.hidden = !html; el.innerHTML = html || ''; }
  function beep() {
    try { var A = root.AudioContext || root.webkitAudioContext, a = S.audio || (S.audio = new A()), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; g.gain.value = 0.15; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.5); } catch (e) { }
    if (root.navigator.vibrate) root.navigator.vibrate(400);
  }
  function stopRing() { clearInterval(S.ring); S.ring = 0; }
  function ringing(call) {
    if (S.ring && S.offer && S.offer.id === call.id) return;
    S.offer = call; stopRing();
    callBox('<b>원장님이 전화를 걸었어요</b><p class="cs-small">받으면 통화가 녹음되고 내용이 글로 남아요.</p><div class="cs-acts"><button type="button" class="cs-primary" data-answer>전화 받기</button><button type="button" data-decline>거절</button></div><p class="cs-err" id="csCallErr"></p>');
    S.ring = setInterval(beep, 1600); beep();
  }
  function drop(message) {
    stopRing(); var live = S.live; S.live = null;
    if (live) { if (live.pc) live.pc.close(); if (live.lock) live.lock.release().catch(function () { }); }
    callBox(message ? '<p class="cs-small">' + esc(message) + '</p>' : '');
  }
  function answer() {
    var it = S.room, call = S.offer; if (!it || !call || S.live) return;
    var fail = function (text) { drop(); ringing(call); var e = d.getElementById('csCallErr'); if (e) e.textContent = text; };
    if (!Call || !Call.supported()) { fail('이 브라우저에서는 통화할 수 없어요. 크롬이나 사파리로 열어 주세요.'); return; }
    stopRing(); var live = S.live = { id: call.id, pc: null };
    callBox('<b>연결하는 중…</b>');
    Promise.all([api({ action: 'ice', id: it.id }), Call.mic()]).then(function (r) {
      if (S.live !== live) { r[1].getTracks().forEach(function (t) { t.stop(); }); return; }
      live.pc = Call.peer(r[0].iceServers, r[1], function () { }, function (state) {
        if (S.live !== live) return;
        if (state === 'connected') callBox('<b>통화 중 · 녹음하고 있어요</b><p class="cs-small">화면을 끄지 말고 두세요.</p><div class="cs-acts"><button type="button" data-hangup>통화 끊기</button></div>');
        else drop('통화가 끊겼어요. 원장님이 다시 걸면 받아 주세요.');
      });
      if (root.navigator.wakeLock) root.navigator.wakeLock.request('screen').then(function (l) { if (S.live === live) live.lock = l; else l.release(); }).catch(function () { });
      return live.pc.answer(call.offer).then(function (sdp) { return api({ action: 'answer', id: it.id, call: call.id, answer: sdp }); }).then(function (j) { if (!j._ok && S.live === live) drop('전화가 이미 끊겼어요.'); });
    }).catch(function (e) { if (S.live === live) fail(e && e.name === 'NotAllowedError' ? '마이크를 허용해야 통화할 수 있어요.' : '연결하지 못했어요. 다시 눌러 주세요.'); });
  }
  function hangup() {
    var it = S.room, id = S.live ? S.live.id : S.offer && S.offer.id; if (!id) return;
    S.ignore = id; drop('통화를 끊었어요.');
    if (it) api({ action: 'hangup', id: it.id, call: id });
  }
  function onCall(call) {
    if (S.live) { if (!call || call.id !== S.live.id) drop('통화가 끝났어요.'); return; }
    if (call && call.offer && call.id !== S.ignore) ringing(call); else if (S.ring) drop('');
  }
  function closeRoom() { if (S.live || S.ring) hangup(); clearInterval(S.tick); clearTimeout(S.timer); S.room = null; room.hidden = true; room.innerHTML = ''; mine.hidden = false; book.hidden = false; }
  function setSend(can) {
    var f = d.getElementById('csForm'); if (!f) return; f.hidden = !can;
    if (can) { var c = d.getElementById('csRoomErr'); if (c) c.textContent = ''; }
    var e = d.getElementById('csRoomErr'); if (e && !can) e.textContent = '상담 시간이 끝나 새 메시지는 보낼 수 없어요. 기록은 계속 볼 수 있어요.';
  }
  function add(list) {
    var log = d.getElementById('csLog'); if (!log || !list.length) return;
    var bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80, empty = d.getElementById('csEmpty'); if (empty) empty.remove();
    list.forEach(function (m) {
      if (m.id <= S.last) return; S.last = m.id;
      var el = d.createElement('div');
      if (m.sender === 'system') { el.className = 'cs-note'; el.textContent = m.body; log.appendChild(el); return; }
      el.className = 'cs-msg' + (m.sender === 'user' ? ' me' : '') + (m.kind === 'call' ? ' call' : '');
      el.innerHTML = esc(m.body) + '<small>' + (m.sender === 'user' ? '나' : '상담자') + ' · ' + (m.kind === 'call' ? '전화 상담 · ' : '') + esc(when(m.created_at)) + '</small>';
      log.appendChild(el);
    });
    if (bottom) log.scrollTop = log.scrollHeight;
  }
  function poll() {
    clearTimeout(S.timer); var it = S.room; if (!it) return;
    if (d.hidden && it.mode === 'chat') { S.timer = setTimeout(poll, 4000); return; }
    api({ action: 'messages', id: it.id, after: S.last }).then(function (j) {
      if (S.room !== it) return;
      var e = d.getElementById('csRoomErr');
      if (j._ok) { if (e && j.canSend) e.textContent = ''; add(j.items); setSend(j.canSend);
        S.started = j.started; onCall(j.call); S.skew = j.now - Date.now(); S.startsAt = j.startsAt; S.endsAt = j.endsAt; tick();
        var x = d.getElementById('csExt'); if (x) { x.hidden = !j.canExtend; x.textContent = j.extendMinutes + '분 연장하기 · ' + won(j.extendPrice); } }
      else if (e) e.textContent = j._status === 401 ? '로그인이 풀렸어요. 새로고침해서 다시 로그인해 주세요.' : '새 메시지를 받지 못했어요. 다시 시도하는 중이에요.';
      clearTimeout(S.timer); S.timer = setTimeout(poll, 4000);
    });
  }
  function send() {
    var box = d.getElementById('csText'), e = d.getElementById('csRoomErr'), it = S.room, text = box && box.value.trim();
    if (!it || !text || S.busy) return; S.busy = true;
    api({ action: 'send', id: it.id, body: text }).then(function (j) {
      S.busy = false; if (S.room !== it) return;
      if (!j._ok) { e.textContent = j.error === 'closed' ? '상담 시간이 끝났어요.' : '보내지 못했어요. 잠시 후 다시 눌러 주세요.'; return; }
      box.value = ''; e.textContent = ''; poll();
    });
  }
  function cancel(orderId, btn) {
    if (!root.confirm('예약을 취소하고 전액 환불받을까요?')) return;
    btn.disabled = true;
    fetch('/api/commerce/mine', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, P.headers()), body: JSON.stringify({ action: 'refund', orderId: orderId }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.reason || j.error); }); })
      .then(function () { P.toast('예약을 취소했고 환불을 요청했어요.'); load(); })
      .catch(function (e) { btn.disabled = false; P.toast(e.message === 'consult-too-late' ? '상담 24시간 전이 지나 직접 취소할 수 없어요. 1:1 문의로 알려 주세요.' : '취소하지 못했어요. 1:1 문의로 알려 주세요.'); });
  }
  function keep() { var n = d.getElementById('csName'), p = d.getElementById('csPhone'), q = d.getElementById('csQ'), a = d.getElementById('csAgree'); if (n) S.draft.name = n.value; if (p) S.draft.phone = p.value; if (q) S.draft.question = q.value; if (a) S.agree = a.checked; }

  d.addEventListener('input', keep);
  d.addEventListener('change', keep);
  d.addEventListener('submit', function (e) { if (e.target.id === 'csForm') { e.preventDefault(); send(); } });
  d.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t || t.closest('.pw-sheet')) return;
    if (t.dataset.login) P.login(t.dataset.login);
    else if (t.dataset.slot) { keep(); S.slot = t.dataset.slot; drawBook(); }
    else if (t.dataset.mode) { keep(); S.mode = t.dataset.mode; drawBook(); }
    else if (t.hasAttribute('data-answer')) answer();
    else if (t.hasAttribute('data-decline') || t.hasAttribute('data-hangup')) hangup();
    else if (t.hasAttribute('data-extend')) { S.extendId = S.room.id; var paid = P.buy('cs30x', null, t); if (paid && paid.then) paid.then(function () { S.extendId = ''; poll(); }, function () { S.extendId = ''; }); }
    else if (t.dataset.room) openRoom(t.dataset.room);
    else if (t.dataset.ics) saveIcs(t.dataset.ics);
    else if (t.hasAttribute('data-back')) { closeRoom(); load(); }
    else if (t.dataset.cancel) cancel(t.dataset.cancel, t);
    else if (t.hasAttribute('data-buy')) {
      keep(); var err = d.getElementById('csErr');
      if (!S.slot) { err.textContent = '상담 시간을 먼저 골라 주세요.'; return; }
      if (!/^(0|\+82)\d{8,10}$/.test(S.draft.phone.replace(/[\s().-]/g, ''))) { err.textContent = '휴대폰 번호를 확인해 주세요.'; return; }
      if (!S.agree) { err.textContent = '상담 기록·녹음 안내에 동의해 주세요.'; return; }
      err.textContent = '';
      S.extendId = '';
      var done = P.buy('cs30', null, t);
      if (done && done.then) done.then(load);
    }
  });
  // 카카오톡 안 화면은 마이크가 막힐 수 있다: 휴대폰 기본 브라우저로 넘겨 연다(한 번만 자동, 버튼으로도)
  function kakaoOut() {
    if (!S.info.inApp || S.outTip || !/KAKAOTALK/i.test(root.navigator.userAgent || '')) return;
    S.outTip = true;
    var out = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(root.location.href);
    var tip = d.createElement('div'); tip.className = 'cs-card';
    tip.innerHTML = '<p>통화하려면 크롬이나 사파리에서 열어 주세요. 그곳에서 한 번 더 로그인할 수 있어요.</p><a class="cs-btn cs-primary" href="' + esc(out) + '">브라우저에서 열기</a>';
    d.querySelector('.cs-main').insertBefore(tip, mine);
    // 채팅은 카카오톡 안에서도 되므로 넘기지 않는다
    if (/[?&]call=phone/.test(root.location.search)) try { if (!root.sessionStorage.getItem('cs-out')) { root.sessionStorage.setItem('cs-out', '1'); root.location.href = out; } } catch (e) { }
  }
  if (!P) { book.innerHTML = '<p class="cs-muted">화면을 불러오지 못했어요. 새로고침해 주세요.</p>'; return; }
  P.init(null, {
    chapters: function () { return []; },
    resume: function () { return null; },
    doneMsg: '결제가 완료됐어요.',
    extra: function () { if (S.extendId) return { booking: S.extendId }; var s = saju(); return { mode: S.mode, slot: S.slot, name: S.draft.name || (s && s.name) || '', phone: S.draft.phone, question: S.draft.question, birth: s && s.birth, agree: S.agree }; },
    onPurchased: function () { if (S.room) { S.extendId = ''; poll(); return; } S.slot = ''; S.draft.question = ''; load(); },
    onChange: function (i) { var m = i && i.member ? i.member.id : ''; if (S.member === m) return; S.member = m; if (S.info) load(); },
  }).then(load, load);
})(typeof window !== 'undefined' ? window : globalThis);
