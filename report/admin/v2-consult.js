/* 관리자 '전문가 상담' 화면(2026-12-24). 서버: /api/commerce/consult-admin
   받는 시간 설정 · 예약 목록 · 채팅 답장 · 통화 녹음 올려 글자로 남기기. 가격은 '결제·상품 → 상품과 가격'의 cs30. */
(function () {
  'use strict';
  var URLA = '/api/commerce/consult-admin', DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var pw = '', box = null, S = { d: null, cur: null, last: 0, timer: 0, msg: '', err: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var when = function (t) { return new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); };
  function api(method, body, query) {
    var form = typeof FormData !== 'undefined' && body instanceof FormData, h = { authorization: 'Bearer ' + pw };
    if (!form) h['content-type'] = 'application/json';
    return fetch(URLA + (query || ''), { method: method, headers: h, body: body ? (form ? body : JSON.stringify(body)) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  function say(t, bad) { S.msg = t; S.err = !!bad; var m = box && box.querySelector('#csaMsg'); if (m) { m.textContent = t; m.style.color = bad ? '#e88' : '#8c8'; } }
  // 손님 사주 네 기둥(만세력 엔진). 계산하지 못하면 출생 정보만 보인다
  function pillars(b) {
    if (!b || !b.year || !window.Manse) return '';
    try {
      var M = window.Manse, ch = M.compute({ year: b.year, month: b.month, day: b.day, hour: b.hour == null ? null : b.hour, minute: b.minute || 0, calendar: b.calendar || 'solar', leap: !!b.leap, gender: b.gender, lon: b.lon || 126.98, tz: b.tz, timeMode: b.timeMode || 'lmt', jasi: b.jasi || 'jeong', sinsalBase: 'year', model: 'season', school: 'auto', combinationMode: 'auto', climatePalaceMode: 'auto' });
      var P = ch.pillars; return '년 ' + M.gzName(P.year) + ' · 월 ' + M.gzName(P.month) + ' · 일 ' + M.gzName(P.day) + ' · 시 ' + (ch.hourKnown ? M.gzName(P.hour) : '모름');
    } catch (e) { return ''; }
  }
  var phoneText = function (n) { return String(n).replace(/^(02|0\d{2})(\d{3,4})(\d{4})$/, '$1-$2-$3'); };
  function birthText(b) { return b ? b.year + '-' + b.month + '-' + b.day + (b.calendar === 'lunar' ? ' 음력' + (b.leap ? ' 윤달' : '') : '') + (b.hour == null ? ' 시각 모름' : ' ' + b.hour + '시 ' + (b.minute || 0) + '분') + (b.gender === 'F' ? ' 여' : b.gender === 'M' ? ' 남' : '') : '저장한 사주 없음'; }
  // 요일(세로) × 30분 단위 시각(가로) 체크 칸. 08:00~23:30, 그 밖에 이미 정한 시각이 있으면 함께 보인다
  function gridHtml(weekly) {
    var set = {}; for (var m = 8 * 60; m < 24 * 60; m += 30) set[('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2)] = 1;
    Object.keys(weekly).forEach(function (k) { (weekly[k] || []).forEach(function (t) { set[t] = 1; }); });
    var times = Object.keys(set).sort();
    return '<div style="overflow:auto;border:1px solid rgba(128,128,128,.35);border-radius:8px"><table style="border-collapse:collapse;font-size:.8rem"><thead><tr><th></th>' +
      times.map(function (t) { return '<th style="padding:4px 2px;font-weight:400;white-space:nowrap">' + t + '</th>'; }).join('') + '</tr></thead><tbody>' +
      [1, 2, 3, 4, 5, 6, 0].map(function (i) { return '<tr><th style="position:sticky;left:0;background:inherit"><button type="button" class="btn" data-row="' + i + '">' + DAYS[i] + '</button></th>' +
        times.map(function (t) { return '<td style="text-align:center"><label style="display:block;padding:6px 8px;cursor:pointer"><input type="checkbox" data-day="' + i + '" value="' + t + '" aria-label="' + DAYS[i] + ' ' + t + '"' + ((weekly[i] || []).indexOf(t) >= 0 ? ' checked' : '') + '></label></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function configHtml() {
    var c = S.d.config;
    return '<div class="card"><h3 style="margin:0 0 6px;color:var(--gold)">받는 시간</h3>' +
      (S.d.price > 0 ? '' : '<p style="color:#e88">가격이 0원이라 손님에게 보이지 않습니다. 결제·상품 → 상품과 가격에서 \'전문가 상담 30분\' 가격을 넣어 주세요.</p>') +
      '<label><input type="checkbox" id="csaOpen"' + (c.open ? ' checked' : '') + '> 예약 받기</label>' +
      '<p class="muted" style="font-size:.85rem">전화할 수 있는 시간을 체크해 주세요. 매주 같은 요일에 되풀이됩니다. 요일 이름을 누르면 그 줄 전체가 켜지거나 꺼집니다.</p>' + gridHtml(c.weekly) +
      '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><b style="width:64px">쉬는 날</b><input type="text" id="csaOff" value="' + esc(c.off.join(', ')) + '" placeholder="2027-01-01, 2027-02-07" style="flex:1"></div>' +
      '<label class="muted">앞으로 <input type="number" id="csaDays" min="1" max="60" value="' + c.days + '" style="width:64px">일까지</label> ' +
      '<label class="muted">상담 <input type="number" id="csaLead" min="0" max="168" value="' + c.leadHours + '" style="width:64px">시간 전까지 예약</label> ' +
      '<button class="btn" id="csaSave">저장</button></div>';
  }
  function listHtml() {
    var rows = (S.d.bookings || []).map(function (b) {
      var st = (b.mode === 'chat' ? '채팅 · ' : '전화 · ') + (b.state === 'done' ? '상담 끝' : b.state === 'hold' ? '결제 중' : '확정');
      return '<tr' + (S.cur === b.id ? ' style="outline:1px solid var(--gold)"' : '') + '><td style="white-space:nowrap">' + esc(when(b.slot)) + '</td><td>' + esc(b.name || '-') + (b.phone ? '<br><span style="white-space:nowrap;font-size:.85rem">' + esc(phoneText(b.phone)) + '</span>' : '') + (b.test ? ' <span class="muted">[시험]</span>' : '') + '</td><td>' + st + '</td><td style="max-width:280px;font-size:.85rem">' + esc(b.question) + '</td><td><button class="btn" data-open="' + esc(b.id) + '">상담방</button></td></tr>';
    }).join('');
    return '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">예약</h3><button class="btn" id="csaReload">새로고침</button>' +
      (rows ? '<div style="overflow:auto;max-height:360px"><table style="width:100%;border-collapse:collapse;font-size:.9rem"><thead><tr><th>시각</th><th>이름</th><th>상태</th><th>질문</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">아직 예약이 없습니다.</p>') + '</div>';
  }
  function draw() {
    if (!box) return;
    if (!S.d) { box.innerHTML = '<div class="card"><p class="muted">불러오는 중…</p></div>'; return; }
    var note = S.d.error === 'no-table' ? '<p style="color:#e88">상담 표가 아직 없습니다. DB 마이그레이션(20261224_consult)을 적용해야 합니다.</p>' : S.d.error ? '<p style="color:#e88">불러오지 못했습니다.</p>' : '';
    box.innerHTML = note + '<p id="csaMsg" style="color:' + (S.err ? '#e88' : '#8c8') + '">' + esc(S.msg) + '</p><div id="csaRoom"></div>' + listHtml() + '<div style="margin-top:12px">' + configHtml() + '</div>';
    wire(); if (S.cur) room();
  }
  function room() {
    var b = (S.d.bookings || []).filter(function (x) { return x.id === S.cur; })[0], el = box.querySelector('#csaRoom'); if (!b || !el) return;
    S.last = 0; clearTimeout(S.timer);
    el.innerHTML = '<div class="card"><h3 style="margin:0 0 4px;color:var(--gold)">' + esc(b.name || '손님') + ' · ' + esc(when(b.slot)) + ' · ' + (b.mode === 'chat' ? '채팅 상담' : '전화 상담') + '</h3>' +
      '<p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0">' + (b.mode === 'chat' ? '<button class="btn" id="csaTalk">알림톡으로 부르기</button><button class="btn" id="csaStart">상담 시작 (30분 재기)</button>' : S.d.inApp ? '<button class="btn" id="csaTalk">알림톡으로 부르기</button><button class="btn" id="csaCall">통화 걸기</button><button class="btn" id="csaHang" hidden>통화 끊기</button><button class="btn" id="csaStart">일반 전화로 시작 (30분 재기)</button>' : '<button class="btn" id="csaTalk">알림톡 보내기</button><button class="btn" id="csaStart">전화 시작 (30분 재기)</button>') + '<b id="csaLeft" style="font-size:1.1rem"></b></p>' +
      '<p id="csaCallState" style="margin:4px 0;font-weight:700"></p><div id="csaKeep"></div>' +
      (b.phone ? '<p style="margin:0 0 4px;font-size:1.05rem">전화 <a href="tel:' + esc(b.phone) + '">' + esc(phoneText(b.phone)) + '</a></p>' : '') +
      '<p class="muted" style="margin:0;font-size:.85rem">' + esc(birthText(b.birth)) + '<br>' + esc(pillars(b.birth)) + '</p>' + (b.question ? '<p style="white-space:pre-wrap">' + esc(b.question) + '</p>' : '') +
      (b.mode === 'chat' ? '' : !S.d.inApp ? '<p class="muted" style="font-size:.82rem;margin:0 0 6px">전화하기 전에 \'알림톡 보내기\'로 손님에게 알릴 수 있습니다(5분 전에는 자동으로 갑니다). 아톡으로 위 번호에 전화하고, 연결되면 \'전화 시작\'을 눌러 주세요. 30분이 되면 소리로 알려 드려요. 통화는 직접 끊어 주세요. 끝나면 녹음 파일을 아래에 올리면 글로 남습니다(아톡 녹음은 1개월 뒤 지워집니다).</p>' : '<p class="muted" style="font-size:.82rem;margin:0 0 6px">통화를 걸면 손님에게 상담방 링크 알림톡이 가고, 손님이 들어오면 울립니다. 3분 안에 안 받으면 위 번호로 직접 걸고 \'일반 전화로 시작\'을 눌러 주세요. 그 통화는 녹음 파일을 아래에 올리면 글로 남습니다. 통화는 녹음되어 1분마다 글로 남고, 30분이 되면 끊깁니다. 통화 중에는 이 화면을 닫지 마세요.</p>') +
      '<div id="csaLog" style="height:360px;overflow:auto;border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:8px"></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><textarea id="csaText" rows="3" maxlength="2000" style="flex:1" placeholder="답장 (Ctrl+Enter 로 보내기)"></textarea><button class="btn" id="csaSend">보내기</button></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><label class="muted">통화 녹음 올리기 <input type="file" id="csaFile" accept="audio/*,video/mp4,.m4a,.amr,.3gp"></label><button class="btn" id="csaUp">글자로 바꿔 채팅에 남기기</button>' +
      '<button class="btn" id="csaDone">' + (b.state === 'done' ? '상담 끝 취소' : '상담 끝 처리') + '</button><button class="btn" id="csaClose">닫기</button></div>' +
      '<p class="muted" style="font-size:.82rem;margin:6px 0 0">45MB까지. 녹음 파일은 저장하지 않고 글자만 남깁니다. 첫 번째로 말한 사람을 원장으로 봅니다. 반대면 통화 줄의 \'말한 사람 바꾸기\'를 누르세요.' + (S.d.stt ? '' : ' <b style="color:#e88">음성 인식 키가 없어 지금은 쓸 수 없습니다.</b>') + '</p></div>';
    var send = function () {
      var t = el.querySelector('#csaText'), v = t.value.trim(); if (!v) return;
      var btn = el.querySelector('#csaSend'); btn.disabled = true;
      api('POST', { action: 'send', id: b.id, body: v }).then(function () { t.value = ''; btn.disabled = false; say(''); poll(); }).catch(function (e) { btn.disabled = false; say(e.message, true); });
    };
    el.querySelector('#csaSend').onclick = send;
    el.querySelector('#csaText').onkeydown = function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } };
    el.querySelector('#csaUp').onclick = function () {
      var f = el.querySelector('#csaFile').files[0], btn = this; if (!f) return say('녹음 파일을 골라 주세요', true);
      var fd = new FormData(); fd.append('id', b.id); fd.append('file', f, f.name); btn.disabled = true; say('글자로 바꾸는 중… (긴 녹음은 1~2분)');
      api('POST', fd).then(function (r) { btn.disabled = false; el.querySelector('#csaFile').value = ''; say(r.lines + '줄을 채팅에 남겼습니다'); poll(); }).catch(function (e) { btn.disabled = false; say(e.message, true); });
    };
    if (el.querySelector('#csaStart')) el.querySelector('#csaStart').onclick = function () { api('POST', { action: 'start', id: b.id }).then(function (x) { say(noticeText(x.notice), !!x.notice && !x.notice.sent); poll(); }).catch(function (e) { say(e.message === 'too-early' ? '예약 시간 10분 전부터 시작할 수 있습니다' : e.message === 'started' ? '이미 시작했습니다' : e.message, true); }); };
    S.endsAt = 0; S.warned = null; clearInterval(S.tick); S.tick = setInterval(tick, 1000);
    if (el.querySelector('#csaCall')) { el.querySelector('#csaCall').onclick = function () { dial(b.id); }; el.querySelector('#csaHang').onclick = function () { hang('통화를 끊었습니다'); }; }
    if (el.querySelector('#csaTalk')) el.querySelector('#csaTalk').onclick = function () { api('POST', { action: 'notify', id: b.id }).then(function (x) { say(noticeText(x.notice), !x.notice.sent); }).catch(function (e) { say(e.message, true); }); };
    paintCall();
    el.querySelector('#csaDone').onclick = function () { api('POST', { action: 'done', id: b.id, done: b.state !== 'done' }).then(load).catch(function (e) { say(e.message, true); }); };
    el.querySelector('#csaClose').onclick = function () { if (S.live) return say('통화를 먼저 끊어 주세요', true); S.cur = null; clearTimeout(S.timer); el.innerHTML = ''; };
    el.querySelector('#csaLog').onclick = function (e) {
      var t = e.target.closest('[data-call]'); if (!t) return;
      var action = t.dataset.act; if (action === 'remove-call' && !confirm('이 통화에서 나온 글을 모두 지울까요?')) return;
      api('POST', { action: action, id: b.id, call: t.dataset.call }).then(function () { room(); }).catch(function (x) { say(x.message, true); });
    };
    poll();
  }
  // 알림음(파일 없이). 화면을 한 번이라도 누른 뒤에만 소리가 난다
  function beep(n) {
    try { var A = window.AudioContext || window.webkitAudioContext, a = S.audio || (S.audio = new A()); for (var i = 0; i < n; i++) { var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.45; o.frequency.value = 880; g.gain.value = 0.2; o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.3); } } catch (e) { }
  }
  function tick() {
    var el = box && box.querySelector('#csaLeft'); if (!el || !S.endsAt) return;
    var now = Date.now() + S.skew, left = Math.ceil((S.endsAt - now) / 1000);
    if (S.live && S.live.connected && S.started && left <= 0) hang('30분이 지나 통화를 끊었습니다');
    el.textContent = now < S.startsAt ? '시작 전' : left > 0 ? '남은 시간 ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) : '30분 끝';
    var note = box.querySelector('#csaCallState');
    if (note && !S.d.inApp && S.started && left <= 0) note.textContent = '30분이 끝났어요. 아톡 통화를 끊어 주세요.';
    el.style.color = left <= 0 ? '#c0392b' : left <= 300 ? '#b9770e' : '';
    var level = now < S.startsAt ? 0 : left <= 0 ? 2 : left <= 300 ? 1 : 0;
    if (S.warned === null) S.warned = level;   // 이미 지난 상담을 열 때는 울리지 않는다
    else if (level > S.warned) { S.warned = level; beep(level === 2 ? 4 : 1); } else if (level < S.warned) S.warned = level;
  }
  // ── 앱 통화. 상태는 화면을 다시 그려도 남도록 S.live 에 둔다
  var SEGMENT = 60000;
  function paintCall() {
    if (!box) return;
    var st = box.querySelector('#csaCallState'), c = box.querySelector('#csaCall'), h = box.querySelector('#csaHang'), live = S.live;
    if (c) c.hidden = !!live;
    if (h) h.hidden = !live;
    if (st) st.textContent = live ? (live.connected ? '통화 중 · 녹음하고 있습니다' : '손님이 받기를 기다리는 중…') : S.callNote || '';
  }
  // 녹음 조각을 순서대로 올린다. 세 번 실패하면 파일로 내려받게 남긴다
  function upload(id, call, me, them) {
    S.pending = (S.pending || 0) + 1;
    var send = function (n) {
      var fd = new FormData(), ext = /mp4/.test(me.type) ? '.m4a' : '.webm';
      fd.append('id', id); fd.append('call', call); fd.append('me', me, 'me' + ext); fd.append('them', them, 'them' + ext);
      return api('POST', fd).then(function () { }, function (e) {
        if (n < 3) return new Promise(function (r) { setTimeout(r, 3000); }).then(function () { return send(n + 1); });
        say(e.message, true);
        var keep = box && box.querySelector('#csaKeep');
        if (keep) [['원장', me], ['손님', them]].forEach(function (x) { var a = document.createElement('a'); a.href = URL.createObjectURL(x[1]); a.download = 'consult-' + x[0] + ext; a.textContent = '글로 못 바꾼 녹음 내려받기(' + x[0] + ') '; keep.appendChild(a); });
      });
    };
    S.queue = (S.queue || Promise.resolve()).then(function () { return send(1); }).then(function () { S.pending--; });
  }
  function noticeText(n) {
    if (!n) return '';
    return n.sent ? '손님에게 알림톡을 보냈습니다' : { recent: '방금 알림톡을 보냈습니다(2분에 한 번)', 'no-mobile': '손님 번호가 휴대폰 번호가 아니어서 알림톡을 보내지 못합니다', 'not-configured': '알림톡 설정(템플릿 SOLAPI_TPL_CONSULT)이 아직 없어 보내지 못했습니다. 직접 연락해 주세요', failed: '알림톡을 보내지 못했습니다. 직접 연락해 주세요' }[n.reason] || '';
  }
  function dial(id) {
    var Call = window.ConsultCall;
    if (S.live) return;
    if (!Call || !Call.supported()) return say('이 브라우저에서는 통화할 수 없습니다', true);
    if (!S.d.stt) return say('음성 인식 키가 없어 통화 내용을 글로 남길 수 없습니다', true);
    var live = S.live = { booking: id, call: '', connected: false };
    S.callNote = ''; say(''); paintCall();
    Promise.all([api('POST', { action: 'ice', id: id }), Call.mic()]).then(function (r) {
      if (S.live !== live) { r[1].getTracks().forEach(function (t) { t.stop(); }); return; }
      if (!r[0].relay) say('중계 서버 키(TURN)가 없어 일부 통신망에서는 연결이 안 될 수 있습니다', true);
      var mine = r[1], theirs = null;
      live.pc = Call.peer(r[0].iceServers, mine, function (s) { theirs = s; }, function (state) {
        if (S.live !== live) return;
        if (state !== 'connected') return hang('연결이 끊겼습니다. 다시 걸어 주세요');
        live.connected = true; paintCall();
        if (!live.rec && theirs) live.rec = Call.recorder(mine, theirs, SEGMENT, function (me, them) { upload(id, live.call, me, them); });
        api('POST', { action: 'start', id: id }).catch(function () { });   // 30분은 연결된 때부터
      });
      return live.pc.offer().then(function (sdp) { return api('POST', { action: 'call', id: id, offer: sdp }); }).then(function (x) {
        live.call = x.call;
        if (x.notice && x.notice.reason !== 'recent') say(noticeText(x.notice), !x.notice.sent);
        if (S.live !== live) api('POST', { action: 'hangup', id: id, call: x.call }); else live.ringing = setTimeout(function () { if (S.live === live && !live.answered) { hang('손님이 3분 동안 받지 않았습니다. 손님 번호로 직접 걸고 ‘일반 전화로 시작’을 눌러 주세요'); beep(2); } }, 180000);
      });
    }).catch(function (e) { if (S.live === live) hang(e && e.name === 'NotAllowedError' ? '마이크를 허용해 주세요' : e.message); });
  }
  function hang(note) {
    var live = S.live; if (!live) return;
    S.live = null; S.callNote = note || ''; clearTimeout(live.ringing);
    var stopped = live.rec ? live.rec.stop() : null;   // 마지막 조각을 올린 뒤
    if (live.pc) live.pc.close(); else if (stopped) stopped.catch(function () { });
    if (live.call) api('POST', { action: 'hangup', id: live.booking, call: live.call }).catch(function () { });
    paintCall();
  }
  function onCall(d) {
    var live = S.live; if (!live || !live.call) return;
    if (d.ended === live.call) return hang('손님이 통화를 끊었습니다');
    if (d.call && d.call.id === live.call && d.call.answer && !live.answered) { live.answered = true; live.pc.accept(d.call.answer).catch(function () { hang('연결하지 못했습니다. 다시 걸어 주세요'); }); }
  }
  window.addEventListener('beforeunload', function (e) { if (S.live || S.pending) { e.preventDefault(); e.returnValue = ''; } });
  function poll() {
    clearTimeout(S.timer);
    var id = S.cur, log = box && box.querySelector('#csaLog'); if (!id || !log) return;
    if (!S.live && (document.hidden || log.offsetParent === null)) { S.timer = setTimeout(poll, 4000); return; }   // 다른 탭을 보는 동안은 쉬기
    api('GET', null, '?id=' + encodeURIComponent(id) + '&after=' + S.last).then(function (d) {
      if (S.cur !== id || !log.isConnected) return;
      onCall(d); S.started = d.started; S.skew = d.now - Date.now(); S.startsAt = d.startsAt; S.endsAt = d.endsAt; tick();
      var start = box.querySelector('#csaStart'); if (start) start.disabled = d.state !== 'paid' || d.started;
      var added = false;
      (d.items || []).forEach(function (m) {
        if (m.id <= S.last) return; S.last = m.id; added = true;
        var firstOfCall = m.call_id && !log.querySelector('[data-group="' + m.call_id + '"]');
        if (firstOfCall) log.insertAdjacentHTML('beforeend', '<div data-group="' + esc(m.call_id) + '" style="margin:10px 0 4px"><b>전화 상담</b> <button class="btn" data-act="swap" data-call="' + esc(m.call_id) + '">말한 사람 바꾸기</button> <button class="btn" data-act="remove-call" data-call="' + esc(m.call_id) + '">이 통화 글 지우기</button></div>');
        if (m.sender === 'system') log.insertAdjacentHTML('beforeend', '<p style="margin:8px 0;text-align:center"><b>' + esc(m.body) + '</b></p>');
        else log.insertAdjacentHTML('beforeend', '<p style="margin:6px 0;white-space:pre-wrap;text-align:' + (m.sender === 'advisor' ? 'right' : 'left') + '"><span class="muted" style="font-size:.75rem">' + (m.sender === 'advisor' ? '원장' : '손님') + ' · ' + esc(when(m.created_at)) + '</span><br>' + esc(m.body) + '</p>');
      });
      if (added) log.scrollTop = log.scrollHeight;
      S.timer = setTimeout(poll, S.live ? 2000 : 4000);
    }).catch(function (e) { say(e.message, true); S.timer = setTimeout(poll, 8000); });
  }
  function wire() {
    box.querySelector('#csaReload').onclick = function () { say(''); load(); };
    box.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { if (S.live && S.live.booking !== b.dataset.open) return say('통화 중에는 다른 상담방을 열 수 없습니다', true); S.cur = b.dataset.open; say(''); draw(); box.querySelector('#csaRoom').scrollIntoView({ block: 'start' }); }; });
    box.querySelectorAll('[data-row]').forEach(function (b) { b.onclick = function () { var list = [].slice.call(box.querySelectorAll('[data-day="' + b.dataset.row + '"]')), on = list.some(function (i) { return !i.checked; }); list.forEach(function (i) { i.checked = on; }); }; });
    box.querySelector('#csaSave').onclick = function () {
      var split = function (v) { return v.split(/[,\s]+/).filter(Boolean); }, weekly = {};
      box.querySelectorAll('[data-day]').forEach(function (i) { var k = i.dataset.day; weekly[k] = weekly[k] || []; if (i.checked) weekly[k].push(i.value); });

      api('POST', { action: 'config', config: { open: box.querySelector('#csaOpen').checked, weekly: weekly, off: split(box.querySelector('#csaOff').value), days: +box.querySelector('#csaDays').value, leadHours: +box.querySelector('#csaLead').value } })
        .then(function (r) { S.d.config = r.config; S.msg = '저장했습니다'; S.err = false; draw(); }).catch(function (e) { say(e.message, true); });
    };
  }
  function load() { api('GET').then(function (d) { S.d = d; draw(); }).catch(function (e) { box.innerHTML = '<div class="card"><p style="color:#e88">' + esc(e.message) + '</p></div>'; }); }
  window.V2Consult = { open: function (password, el) { pw = password; box = el || document.getElementById('t-consult'); if (!box) return; S.msg = ''; draw(); load(); } };
})();
