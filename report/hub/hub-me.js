// 마이페이지(#/me) — 로그인한 회원만 보는 화면. 2026-11-13 (1:1 문의: /api/account/inquiry, 답변은 메일)
//   · 로그인은 무빙툰 구매 창(report/v2/paywall.js)·내 구매 내역(/report/my/)과 같은 Supabase 세션을 쓴다(같은 주소라 로그인 상태가 이어진다).
//   · 서버·DB 변경 없음: 기존 API 만 부른다 — POST /api/commerce/access(공개 키), /api/commerce/mine(내 주문·저장한 사주), /api/account/logins(연결된 로그인 방법).
//   · 출생정보는 이 기기(localStorage)에 둔다. 주제를 구매한 사주는 구매할 때 자동으로 계정에도 저장된다(member_sajus, 구매 내역에서 삭제).
//   · 전체 결제 기록·영수증·바로 환불·로그인 연결은 /report/my/ 에 두고 요약과 링크만 보여 준다. 회원 탈퇴는 여기서 바로 한다(/api/account/withdraw).
//   · 비로그인: 로그인 안내 + 이 기기 정보 수정·삭제(삭제는 로그인과 상관없이 할 수 있어야 한다).
//   · 2026-11-16(통합 플랫폼 2단계): 광고성 정보 수신 설정 카드(/api/account/consent)와, 인연의 광장에 들어갈 수 있는 회원에게만 광장 프로필 카드(/api/account/profile). 맨 아래 MeConsent 묶음
(function (root) {
  'use strict';
  var H = root.Hub; if (!H) return;
  var esc = H.esc, $ = H.$, $$ = H.$$, P = H.profile;
  // 마이페이지 겉모양 '명부(命簿) 장부'(2026-12-11 사용자 "마이페이지 너무 구리다"): 이 파일 옆의 me-ledger.css 를 한 번 붙인다(허브 단독·/report/ 끼워 넣기 공통)
  (function () { try { var d = root.document; if (d.querySelector('link[data-me-ledger]')) return; var cs = d.currentScript, base = cs && cs.src ? cs.src.split('?')[0].replace(/[^/]*$/, '') : '/report/hub/'; var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'me-ledger.css?v=20261211-ledger'; l.setAttribute('data-me-ledger', ''); d.head.appendChild(l); } catch (e) { } })();
  var SB_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  var LN = { kakao: '카카오', google: '구글', naver: '네이버' };
  var WORLD = { w1: '종합풀이', w2: '재물운 심화', w7: '커리어운 심화', w3: '인연운 심화', cpm: '궁합', cs: '전문가 상담' };
  var ST = { paid: '결제 완료', canceled: '환불 완료', partial_canceled: '부분 환불', pending: '결제 확인 중' };
  var CAT = { payment: '결제', refund: '환불', content: '풀이·콘텐츠', account: '계정·로그인', etc: '기타' };
  var IST = { received: '접수됨', answered: '답변 완료', closed: '종료' };
  var GUIDE = { male: '운명 감찰관', female: '명운 해독관' };
  var ls = function (k) { try { return root.localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var lastLogin = function () { var v = ls('mt_last_login'); return LN[v] ? v : ''; };
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  var day = function (t) { if (!t) return ''; try { return new Date(t).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } };
  var post = function (url, token, body) {
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': token }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); });
  };

  /* ── 로그인 상태(H.Auth) ── */
  var A = H.Auth = {};
  var infoP = null, sbP = null;
  A.info = function () {
    if (!infoP) infoP = fetch('/api/commerce/access', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"sd":null}' })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (d) { if (!d) infoP = null; return d; });   // 실패하면 다음에 다시 받는다
    return infoP;
  };
  A.ready = function (d) { return !!(d && d.configured && d.configured.login && d.keys && d.keys.supabaseUrl && d.keys.supabaseAnonKey); };
  A.client = function () {
    if (!sbP) sbP = A.info().then(function (d) {
      if (!A.ready(d)) throw new Error('login-off');
      return (root.supabase ? Promise.resolve() : H.load(SB_SDK)).then(function () {
        return root.supabase.createClient(d.keys.supabaseUrl, d.keys.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
      });
    });
    sbP.catch(function () { sbP = null; });
    return sbP;
  };
  // 네이버·구글(서버 로그인)에서 돌아왔으면(?naver_login=1 / ?google_login=1) 서버가 맡아 둔 세션을 받아 로그인 상태로 만든다(/report/my/ 와 같은 흐름)
  function serverReturn(sb, provider) {
    var u, v; try { u = new URL(root.location.href); v = u.searchParams.get(provider + '_login'); } catch (e) { return Promise.resolve(); }
    if (!v) return Promise.resolve();
    u.searchParams.delete(provider + '_login'); try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { }
    if (v === 'cancel') { H.toast('로그인을 취소했습니다.'); return Promise.resolve(); }
    if (v !== '1') { H.toast('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'); return Promise.resolve(); }
    var claim = function (n) {
      return fetch('/api/auth/' + provider + '/claim', { method: 'POST', credentials: 'same-origin' }).then(function (r) {
        if (r.ok) return r.json(); if (n < 2) return new Promise(function (ok) { setTimeout(ok, 700); }).then(function () { return claim(n + 1); }); return null;
      });
    };
    return claim(0).then(function (s) { if (s && s.access_token) return sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }); }).catch(function () { });
  }
  // 지금 로그인 세션(없으면 null). 로그인이 준비되지 않았으면 { off: true }
  A.session = function () {
    return A.client().then(function (sb) {
      return serverReturn(sb, 'naver').then(function () { return serverReturn(sb, 'google'); })
        .then(function () { return sb.auth.getSession(); })
        .then(function (r) { return (r && r.data && r.data.session) || null; });
    }, function (e) { return e && e.message === 'login-off' ? { off: true } : Promise.reject(e); });
  };
  // 네트워크 없이 "로그인한 적이 있는지"만 본다(타임라인 6번 영역 표시용). Supabase 가 이 기기에 남긴 세션 키(sb-…-auth-token)
  A.peek = function () {
    try {
      for (var i = 0; i < root.localStorage.length; i++) {
        var k = root.localStorage.key(i); if (!/^sb-.+-auth-token$/.test(k)) continue;
        var s = JSON.parse(root.localStorage.getItem(k) || 'null'), u = s && (s.user || (s.currentSession && s.currentSession.user));
        var exp = s && (s.expires_at || (s.currentSession && s.currentSession.expires_at));   // 초 단위. 지난 세션은 '로그인 중'으로 보이지 않게(2026-12-07)
        if (u && !(exp && exp * 1000 <= Date.now())) return { email: u.email || '' };
      }
    } catch (e) { }
    return null;
  };
  // 새 답변 알림(사이트 안): 이 기기의 로그인 토큰(만료 전)으로 안 본 답변 수를 묻는다. SDK 를 불러오지 않는다. 1분 동안은 이 탭에 저장한 값을 쓴다
  A.token = function () {
    try {
      for (var i = 0; i < root.localStorage.length; i++) {
        var k = root.localStorage.key(i); if (!/^sb-.+-auth-token$/.test(k)) continue;
        var s = JSON.parse(root.localStorage.getItem(k) || 'null');
        if (s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now() + 30000)) return s.access_token;
      }
    } catch (e) { }
    return '';
  };
  var UNREAD = 'mt_inq_unread';
  A.setUnread = function (n) { try { sessionStorage.setItem(UNREAD, JSON.stringify({ n: n, at: Date.now() })); } catch (e) { } };
  A.unread = function () {
    var c = null; try { c = JSON.parse(sessionStorage.getItem(UNREAD) || 'null'); } catch (e) { }
    if (c && Date.now() - c.at < 60000) return Promise.resolve(c.n || 0);
    var tok = A.token(); if (!tok) return Promise.resolve(0);
    return post('/api/account/inquiry', tok, { action: 'unread' }).then(function (x) { var n = x.ok ? +x.j.unread || 0 : 0; A.setUnread(n); return n; }).catch(function () { return 0; });
  };
  // 타임라인(상단 '마이페이지' 버튼·6번 입구 카드)에 새 답변 표시. hub-timeline.js 가 화면을 그린 뒤 부른다
  A.badge = function (box) {
    if (!box || !A.peek()) return;
    A.unread().then(function (n) {
      if (!n || !box.isConnected) return;
      var dot = '<span class="me-new" aria-label="새 답변 ' + n + '개">새 답변 ' + n + '</span>';
      $$('.tq-edit[href="#/me"]', box).forEach(function (a) { if (!a.querySelector('.me-new')) { a.insertAdjacentHTML('beforeend', dot); a.setAttribute('href', '#/me?inq=list'); } });
      $$('.tq-mypage', box).forEach(function (a) { var b = a.querySelector('b'); if (b && !a.querySelector('.me-new')) { b.insertAdjacentHTML('beforeend', ' ' + dot); a.setAttribute('href', '#/me?inq=list'); } });
    });
  };
  // hash: 로그인 뒤 돌아올 화면(없으면 마이페이지). 무료 콘텐츠 로그인 안내(askLogin)는 보던 화면(#/today 등)을 넘긴다(2026-12-08)
  A.login = function (provider, hash) {
    try { root.localStorage.setItem('mt_last_login', provider); } catch (e) { }
    hash = /^#\/[\w\/?=&%.-]*$/.test(hash || '') ? hash : '#/me';
    H.track('login_start', { provider: provider, from: hash === '#/me' ? 'mypage' : 'gate' });
    var back = root.location.pathname + root.location.search + hash;
    A.info().then(function (d) {
      if (provider === 'naver' || (provider === 'google' && d && d.configured && d.configured.googleServer)) { root.location.href = '/api/auth/' + provider + '/start?next=' + encodeURIComponent(back); return; }
      return A.client().then(function (sb) { return sb.auth.signInWithOAuth({ provider: provider, options: { redirectTo: root.location.origin + back } }); });
    }).catch(function () { H.toast('로그인을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.'); });
  };
  // 로그아웃: 서버 요청이 실패해도 이 기기의 로그인 키는 지운다(실패를 조용히 넘기면 로그인 상태로 남았다, 2026-12-07)
  A.clearLocal = function () { try { for (var i = root.localStorage.length - 1; i >= 0; i--) { var k = root.localStorage.key(i); if (/^sb-.+-auth-token(-code-verifier)?$/.test(k)) root.localStorage.removeItem(k); } } catch (e) { } };
  A.logout = function () {
    return A.client().then(function (sb) { return sb.auth.signOut(); }).then(function (r) { if (r && r.error) throw r.error; })
      .catch(function () { A.clearLocal(); H.toast('서버에 로그아웃을 알리지 못했지만 이 기기의 로그인은 지웠어요.'); });
  };

  /* ── 화면 조각 ── */
  function guideName() { var g = root.Quest && root.Quest.guide ? root.Quest.guide() : (ls('mt_guide') === '"female"' ? 'female' : 'male'); var c = null; try { c = H.Onboard && H.Onboard.cfg ? H.Onboard.cfg() : null; } catch (e) { } var qc = c && c.quest; return (qc && qc.guides && qc.guides[g] && qc.guides[g].name) || GUIDE[g]; }
  function birthText(s) {
    if (!s) return '';
    var t = s.year + '년 ' + s.month + '월 ' + s.day + '일' + (s.calendar === 'lunar' ? '(음력' + (s.leap ? '·윤달' : '') + ')' : '');
    t += s.hourUnknown || s.hour == null || s.hour === '' ? ' · 시각 모름' : ' ' + s.hour + '시' + (+s.minute ? ' ' + s.minute + '분' : '');
    return t + ' · ' + (s.gender === 'F' ? '여' : '남');
  }
  function head(sub) { return '<header class="me-head"><p class="kick" aria-hidden="true">命簿</p><h1>마이페이지</h1>' + (sub ? '<p class="me-sub">' + sub + '</p>' : '') + '</header>'; }
  // 이 기기에 저장된 사주: 로그인과 상관없이 보여 준다(수정·삭제는 언제나 할 수 있어야 한다)
  function deviceHtml(full) {
    var s = P.get();
    var body = s
      ? '<div class="me-row"><div><b>' + esc(s.name || '이름 없는 사주') + '</b><small>' + esc(birthText(s)) + '</small></div></div>' +
        '<div class="me-acts"><a class="btn ghost sm" href="#/begin?edit=1" data-track="profile_edit" data-p="mypage">출생정보 수정</a>' +
        (full ? '<button type="button" class="btn ghost sm" data-guide-open data-track="guide_change" data-p="mypage">안내자 변경 <small>' + esc(guideName()) + '</small></button><a class="btn ghost sm" href="#/welcome?replay=1" data-track="onboarding_replay" data-p="mypage">온보딩 다시 보기</a>' : '') +
        '<button type="button" class="btn ghost sm me-danger" data-me="del">이 기기에서 삭제</button></div>'
      : '<p class="me-muted">이 기기에 저장된 사주가 없습니다.</p><div class="me-acts"><a class="btn sm" href="#/begin" data-track="saju_input_start" data-p="mypage">내 사주 입력하기</a></div>';
    return '<section class="me-card" data-han="器"><h2>이 기기의 사주</h2>' + body + '<p class="me-note">출생정보는 이 기기에 저장돼요. 주제를 구매한 사주만 계정에 함께 저장돼 다른 기기·마이페이지에서 바로 열 수 있어요(구매 내역에서 삭제).</p></section>';
  }
  function loginButtons(d) {
    var list = ['kakao', 'google'].concat(d && d.configured && d.configured.naver ? ['naver'] : []), last = lastLogin();
    return '<div class="me-login">' + list.map(function (p) { return '<button type="button" class="me-lb ' + p + '" data-login="' + p + '">' + LN[p] + '로 로그인' + (last === p ? '<small>이 기기에서 지난번에 쓴 방법</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  // 비회원 1:1 문의(2026-11-26): 로그인 없이 남기고, 회신 받을 메일은 필수. 서버는 운영자 메일로만 보낸다(functions/api/account/inquiry.js)
  function guestInquiryHtml() {
    var opts = Object.keys(CAT).map(function (k) { return '<option value="' + k + '">' + CAT[k] + '</option>'; }).join('');
    return '<section class="me-card" id="meInq" data-han="問"><h2>1:1 문의</h2>' +
      '<p class="me-muted">로그인하지 않아도 문의할 수 있어요. 답변은 적어 주신 메일로 보내 드립니다(영업일 기준 1~2일).</p>' +
      '<div class="me-acts"><button type="button" class="btn sm" data-me="inq-open" aria-expanded="false" aria-controls="meInqForm">문의하기</button></div>' +
      '<form class="me-form" id="meInqForm" data-guest hidden novalidate>' +
      '<label><span>회신 받을 메일 <small>(필수)</small></span><input name="email" type="email" maxlength="120" required autocomplete="email" inputmode="email" placeholder="name@example.com"></label>' +
      '<label><span>분류</span><select name="category">' + opts + '</select></label>' +
      '<label><span>제목</span><input name="subject" maxlength="80" autocomplete="off" placeholder="예) 결제했는데 주제가 열리지 않아요"></label>' +
      '<label><span>내용</span><textarea name="body" rows="6" maxlength="2000" placeholder="상황을 자세히 적어 주시면 빠르게 도와드릴 수 있어요. 생년월일 같은 출생정보는 적지 않아도 됩니다."></textarea><small class="me-count">0 / 2000</small></label>' +
      '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;min-height:0;padding:0;border:0">' +
      '<label class="me-agree"><input name="agree" type="checkbox"><span>답변을 위해 메일 주소와 문의 내용을 수집하고 3년간 보관하는 데 동의합니다. <a href="/report/legal/privacy.html">개인정보처리방침</a></span></label>' +
      '<div class="me-acts"><button type="submit" class="btn sm">보내기</button><button type="button" class="btn ghost sm" data-me="inq-close">취소</button></div><p class="me-msg" role="status" aria-live="polite"></p></form>' +
      '</section>';
  }
  function guestSubmit(form) {
    var f = form.elements, msg = form.querySelector('.me-msg'), btn = form.querySelector('[type=submit]');
    var email = f.email.value.trim(), subject = f.subject.value.trim(), body = f.body.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = '회신 받을 메일 주소를 정확히 적어 주세요.'; f.email.focus(); return; }
    if (!subject) { msg.textContent = '제목을 적어 주세요.'; f.subject.focus(); return; }
    if (body.length < 5) { msg.textContent = '내용을 5자 이상 적어 주세요.'; f.body.focus(); return; }
    if (!f.agree.checked) { msg.textContent = '수집·보관 동의에 체크해 주세요.'; f.agree.focus(); return; }
    btn.disabled = true; msg.textContent = '보내는 중입니다…';
    var cat = f.category.value;
    post('/api/account/inquiry', '', { action: 'send', email: email, agree: true, category: cat, subject: subject, body: body, website: f.website.value }).then(function (x) {
      btn.disabled = false;
      if (x.ok && x.j.ok) {
        form.reset(); form.hidden = true; msg.textContent = ''; var ob = $('[data-me="inq-open"]'); if (ob) ob.setAttribute('aria-expanded', 'false');
        var sec = $('#meInq'); if (sec) { var p = sec.querySelector('.me-sent') || sec.appendChild(root.document.createElement('p')); p.className = 'me-sent'; p.textContent = '문의를 접수했습니다. 답변은 ' + email + ' 로 보내 드립니다.'; }
        H.toast('문의를 보냈습니다.', 3500); H.track('inquiry_send', { category: cat }); return;
      }
      msg.textContent = x.status === 429 ? '오늘은 문의를 더 보낼 수 없습니다. 급한 일은 아래 고객 문의 전화·메일로 연락해 주세요.' : x.j.error === 'email-required' ? '회신 받을 메일 주소를 확인해 주세요.' : '보내지 못했습니다. 아래 고객 문의 메일로 보내 주세요.';
    }).catch(function () { btn.disabled = false; msg.textContent = '연결이 끊겼습니다. 잠시 후 다시 시도해 주세요.'; });
  }
  function openInquiry() {
    var sec = $('#meInq'), fm = $('#meInqForm'), ob = $('[data-me="inq-open"]'); if (!sec || !fm) return false;
    if (fm.hidden && ob) ob.click();
    sec.style.scrollMarginTop = '64px';   // 위에 붙어 있는 머리줄에 제목이 가리지 않게
    sec.scrollIntoView({ block: 'start', behavior: 'instant' });
    // 첫 화면 그림·허브가 뒤늦게 자리를 잡으면 다른 곳에 멈춘다 → 잠시 뒤 어긋났으면 다시 맞춘다(사용자가 직접 움직였으면 그만둔다)
    var moved = false, stop = function () { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { root.addEventListener(t, stop, { once: true, passive: true }); });
    [400, 1300, 2000, 3200].forEach(function (ms) { setTimeout(function () { if (!moved && sec.isConnected && Math.abs(sec.getBoundingClientRect().top - 64) > 90) sec.scrollIntoView({ block: 'start', behavior: 'instant' }); }, ms); });
    return true;
  }
  function guestHtml(d, off) {
    return head('구매 내역은 로그인하면 볼 수 있어요. 1:1 문의는 로그인 없이 남길 수 있습니다.') +
      '<section class="me-card me-guest" data-han="門"><h2>로그인하고 마이페이지 열기</h2>' +
      '<ul class="me-why"><li>구매한 주제를 <b>어느 기기에서든</b> 다시 열기</li><li>결제 기록·영수증·환불을 <b>한 곳에서</b> 확인</li><li>계정에 저장한 사주를 <b>출생정보 입력 없이</b> 바로 읽기</li></ul>' +
      (off ? '<p class="me-muted">지금은 로그인을 준비하고 있습니다. 잠시 후 다시 열어 주세요.</p>' : loginButtons(d) + '<p class="me-note">구매한 적이 있다면 그때 쓴 로그인 방법을 골라 주세요. 로그인하지 않아도 운명의 타임라인과 무료 콘텐츠는 그대로 볼 수 있어요.</p>') +
      '</section>' + guestInquiryHtml() + deviceHtml(false);
  }
  // 회원 탈퇴(마이페이지에서 바로): 접어 두고, '탈퇴'를 직접 입력해야 진행. 서버 POST /api/account/withdraw(처리 내용 functions/_account.js) — /report/my/ 와 같은 API
  function withdrawHtml(orders) {
    // 궁합 이용권은 서버가 계산한 refund_amount(7일 이내·남은 횟수만큼)로 본다(2026-12-07 부분 환불)
    var refundable = orders.some(function (o) { return o.status === 'paid' && !o.free && (Date.now() - Date.parse(o.paid_at || o.created_at)) / 86400000 <= 7 && (typeof o.refund_amount === 'number' ? o.refund_amount > 0 : !o.viewed_at); });
    return '<details class="me-wd"><summary>회원 탈퇴</summary>' +
      '<ul class="me-why"><li>로그인 정보(이메일·이름·소셜 계정 연결)와 계정에 저장한 사주가 <b>바로 삭제</b>됩니다.</li>' +
      '<li>구매한 주제는 <b>더 이상 열리지 않습니다.</b> 같은 계정으로 다시 가입해도 되살아나지 않습니다.</li>' +
      '<li>주문·결제 기록은 전자상거래법에 따라 5년, 1:1 문의 기록은 3년간 회원 정보와 분리해 보관한 뒤 파기합니다.</li>' +
      '<li>이 기기에 저장된 출생정보는 그대로 남습니다. 지우려면 위 <b>이 기기에서 삭제</b>를 눌러 주세요.</li>' +
      (refundable ? '<li class="me-warn"><b>환불받을 수 있는 구매가 있습니다.</b> 환불을 원하면 탈퇴하기 전에 <a href="/report/my/">구매 내역</a>에서 <b>바로 환불</b>을 먼저 눌러 주세요.</li>' : '') + '</ul>' +
      '<p class="me-muted">계속하려면 아래 칸에 <b>탈퇴</b>라고 입력해 주세요.</p>' +
      '<div class="me-acts me-wd-row"><input id="meWdIn" type="text" autocomplete="off" placeholder="탈퇴" aria-label="확인 문구 입력"><button type="button" class="btn ghost sm me-danger" data-me="withdraw" disabled>회원 탈퇴</button></div>' +
      '<p class="me-msg" id="meWdMsg" role="status" aria-live="polite"></p></details>';
  }
  function withdraw(btn) {
    var msg = $('#meWdMsg'), tok = $('#screen') && $('#screen').__token;
    if (!root.confirm('정말 탈퇴할까요? 구매한 주제가 더 이상 열리지 않으며 되돌릴 수 없습니다.')) return;
    btn.disabled = true; if (msg) msg.textContent = '탈퇴 처리 중입니다…';
    post('/api/account/withdraw', tok, { confirm: '탈퇴' }).then(function (x) {
      if (!x.ok || !x.j.ok) { btn.disabled = false; if (msg) msg.textContent = x.status === 401 ? '로그인이 만료됐습니다. 다시 로그인한 뒤 시도해 주세요.' : '탈퇴하지 못했습니다. 잠시 후 다시 시도하거나 고객센터로 알려 주세요.'; return; }
      A.setUnread(0); H.track('account_withdraw', {});
      return A.logout().then(function () {
        H.view('<div class="me">' + head('') + '<section class="me-card" data-han="籍"><h2>탈퇴가 완료되었습니다</h2><p class="me-muted">그동안 이용해 주셔서 감사합니다. 로그인 정보는 삭제되었고, 결제 기록은 법정 기간 동안 분리 보관한 뒤 파기합니다.</p>' +
          '<div class="me-acts"><a class="btn ghost sm" href="#/timeline">운명의 타임라인으로</a></div></section>' + deviceHtml(false) + '</div>');
      });
    }).catch(function () { btn.disabled = false; if (msg) msg.textContent = '연결이 끊겼습니다. 잠시 후 다시 시도해 주세요.'; });
  }
  function memberHtml(sess, mine, logins) {
    var m = (mine && mine.member) || {}, email = m.email || (sess.user && sess.user.email) || '', s = P.get();
    var names = Object.assign({}, WORLD, (mine && mine.worldNames) || {}), nm = function (w) { var y = /^tj(\d{4})$/.exec(w); return names[w] || (y ? y[1] + ' 신년운세' : w); };
    var orders = (mine && mine.orders) || [], saved = (mine && mine.sajus) || [];
    var linked = (logins && logins.linked) || [], via = linked.length ? linked.map(function (p) { return LN[p] || p; }).join(' · ') : (LN[lastLogin()] || '');
    var initial = (s && s.name ? s.name : email || '나').trim().charAt(0).toUpperCase();
    var seal = s && s.name ? Array.from(s.name.replace(/s+/g, '')).slice(0, 3).join('') : initial;   // 이름 낙관(세 글자까지)
    var h = head('') +
      '<section class="me-card me-profile"><div class="me-ava" aria-hidden="true">' + esc(seal) + '</div><div class="me-id"><b>' + esc(s && s.name ? s.name + '님' : '회원님') + '</b><dl class="me-reg">' +
      '<dt>메일</dt><dd>' + esc(email) + '</dd>' + (via ? '<dt>로그인</dt><dd>' + esc(via) + '</dd>' : '') + '<dt>안내자</dt><dd>' + esc(guideName()) + '</dd></dl></div></section>';
    // 열린 주제: 결제 완료 · 이용 기간(결제일부터 12개월) 안의 주문을 사주별로 모은다(2026-12-07).
    //   사주는 이름표가 아니라 ref(서버가 주는 사주 식별값 앞 8자리, 저장한 사주의 ref 와 같은 값)로 짝짓는다 — 이름이 같은 다른 사주를 열지 않게.
    //   궁합 보기 이용권(cp10, 사주와 무관)은 주제 목록에서 빼고 장수만 따로 보여 준다
    var now = Date.now(), isPass = function (o) { return (o.worlds || []).indexOf('cp10') >= 0; };
    var live = orders.filter(function (o) { return o.status === 'paid' && !(o.access_until && Date.parse(o.access_until) < now); });
    var passN = live.filter(isPass).length, groups = {}, keys = [];
    live.forEach(function (o) {
      if (isPass(o)) return;
      var key = o.ref ? 'r:' + o.ref : 'l:' + (o.saju_label || '이름 없는 사주');
      if (!groups[key]) { groups[key] = { ref: o.ref || null, label: o.saju_label || '이름 없는 사주', worlds: {} }; keys.push(key); }
      (o.worlds || []).forEach(function (x) { groups[key].worlds[x] = 1; });
    });
    h += '<section class="me-card" data-han="開"><h2>이용 중인 주제</h2>' + (keys.length
      ? '<div class="me-list">' + keys.map(function (key) {
        /* 2026-12-07 사용자 요청 "구매한 주제는 마이페이지에서 바로 열 수 있게": 계정에 저장된 그 사주(출생 입력)가 있으면 주제 칩이 바로 열기 버튼 */
        var g = groups[key], w = g.label, j = -1;
        saved.forEach(function (x, k) { if (j < 0 && !x.expired && x.birth && (g.ref ? x.ref === g.ref : (x.label || '이름 없는 사주') === w)) j = k; });
        var here = j < 0 && s && P.name && (P.name() || '이름 없는 사주') === w;   // 계정 저장본이 없을 때만: 이 기기의 내 사주가 같은 이름이면 그 사주로 연다
        return '<div class="me-row"><div><b>' + esc(w) + '</b><div class="me-chips">' + Object.keys(g.worlds).map(function (x) { var ok = here || (j >= 0 && (saved[j].worlds || []).indexOf(x) >= 0); return ok ? '<button type="button" class="me-chip-go" data-open="' + (here ? 'here' : j) + '" data-world="' + esc(x) + '" data-track="mypage_click" data-p="open_world" aria-label="' + esc(nm(x)) + ' 바로 열기"><span>' + esc(nm(x)) + '</span><i aria-hidden="true">열기</i></button>' : '<span>' + esc(nm(x)) + '</span>'; }).join('') + '</div></div></div>'; }).join('') + '</div><p class="me-note">주제를 누르면 그 사주로 바로 열려요. 버튼이 없는 주제는 같은 계정으로 로그인하고 <b>그 사주</b>로 열면 잠금 없이 보입니다.</p>'
      : '<p class="me-muted">' + (passN ? '이용 중인 주제가 없습니다.' : '아직 구매한 주제가 없습니다. 각 주제의 첫 장은 무료로 읽어 볼 수 있어요.') + '</p><div class="me-acts"><a class="btn ghost sm" href="#/timeline?z=themes" data-track="mypage_click" data-p="themes">주제별 풀이 둘러보기</a></div>') +
      (passN ? '<p class="me-note"><b>궁합 보기 10회 이용권 ' + passN + '장</b>을 가지고 있어요. 이용권은 사주가 아니라 계정에 붙고, 남은 횟수는 인연운 심화의 궁합 화면에서 볼 수 있어요.</p>' : '') + '</section>';
    // 계정에 저장한 사주: 출생정보 입력 없이 바로 읽기
    if (saved.length) h += '<section class="me-card" data-han="簿"><h2>계정에 저장한 사주</h2><div class="me-list">' + saved.map(function (x, i) {
      var b = x.birth || {}, t = b.year ? b.year + '년 ' + b.month + '월 ' + b.day + '일' + (b.calendar === 'lunar' ? '(음력)' : '') + (Number.isInteger(b.hour) ? ' ' + b.hour + '시' : ' · 시각 모름') + (b.gender ? ' · ' + (b.gender === 'F' ? '여' : '남') : '') : '';
      // 2026-12-07: 이용 기간이 끝났거나 환불한 사주(expired)는 열기 버튼 없이 표시만(저장 삭제는 구매 내역에서). 신년운세만 산 사주는 신년운세로 연다
      var ws = x.worlds || [], tj = ws.filter(function (w) { return /^tj\d{4}$/.test(w); }), v2 = ws.some(function (w) { return !/^tj\d{4}$/.test(w) && w !== 'cp10' && w !== 'cpm'; }), cp = ws.indexOf('cpm') >= 0;
      var act = x.expired || !x.birth ? '<span class="me-muted">이용 기간이 끝난 사주</span>'
        : (v2 ? '<button type="button" class="btn sm" data-open="' + i + '">바로 읽기</button>' : '') +
          // 2026-12-07 사용자 "토정비결 신년운세도 계정에 저장돼서 마이페이지에서 바로 다시 볼 수 있어야": 상세풀이와 함께 산 사주도 산 해마다 신년운세 버튼
          tj.map(function (w) { return '<button type="button" class="btn sm' + (v2 ? ' ghost' : '') + '" data-open="' + i + '" data-world="' + esc(w) + '">' + esc(nm(w)) + ' 보기</button>'; }).join('') +
          (cp ? '<button type="button" class="btn sm' + (v2 || tj.length ? ' ghost' : '') + '" data-open="' + i + '" data-world="cpm">궁합 보기</button>' : '');
      if (act && act.indexOf('</button><button') > 0) act = '<div class="me-acts">' + act + '</div>';
      return '<div class="me-row"><div><b>' + esc(x.label || '이름 없는 사주') + '</b><small>' + esc(t) + '</small></div>' + act + '</div>';
    }).join('') + '</div><p class="me-note">구매한 사주는 계정에 자동으로 저장돼요. 저장을 지우려면 <a href="/report/my/">구매 내역</a>에서 ‘저장 삭제’를 눌러 주세요.</p></section>';
    // 내 쿠폰(2026-12-11): 후기 보상 등 이 회원 전용 쿠폰. 아직 쓸 수 있는 후기 쿠폰은 이 기기에 남겨 구매 창 쿠폰 칸에 자동으로 채운다
    var cps = (mine && mine.coupons) || [];
    if (cps.length) {
      var live1 = cps.filter(function (c) { return c.review && !c.used && !c.expired && c.active !== false; })[0];
      try { if (live1) localStorage.setItem('mt_review_coupon', JSON.stringify({ code: live1.code, product_id: live1.products && live1.products.length === 1 ? live1.products[0].id : null, ends_at: live1.ends_at || null })); } catch (e) { }
      h += '<section class="me-card" data-han="券"><h2>내 쿠폰</h2><div class="me-list">' + cps.map(function (c) {
        var what = c.kind === 'free' ? '무료' : c.kind === 'percent' ? c.value + '% 할인' : won(c.value) + ' 할인';
        var on = (c.products || []).map(function (p) { return p.name; }).join(' · ');
        var st = c.used ? '사용함' : c.expired ? '기간 끝남' : c.active === false ? '사용 중지' : (c.ends_at ? day(c.ends_at) + '까지' : '사용 가능');
        return '<div class="me-row"' + (c.used || c.expired ? ' style="opacity:.55"' : '') + '><div><b style="letter-spacing:.06em">' + esc(c.code) + '</b><small>' + esc(what) + (on ? ' · 「' + esc(on) + '」' : '') + (c.review ? ' · 후기 선물' : '') + '</small></div><span class="me-amt">' + esc(st) + '</span></div>';
      }).join('') + '</div><p class="me-note">쿠폰은 그 주제를 살 때 구매 창의 쿠폰 칸에 넣으면 돼요(이 기기에서는 자동으로 들어가요). 한 번 쓰면 끝나요.</p></section>';
    }
    // 최근 결제 3건
    var pend = orders.filter(function (o) { return o.status === 'pending'; }).length;
    h += '<section class="me-card" data-han="錢"><h2>최근 결제</h2>' + (orders.length
      ? '<div class="me-list">' + orders.slice(0, 3).map(function (o) { return '<div class="me-row"><div><b>' + esc(o.product_name || '') + '</b><small>' + esc(day(o.paid_at || o.created_at)) + ' · ' + esc(ST[o.status] || o.status) + '</small></div><span class="me-amt">' + won(o.amount) + '</span></div>'; }).join('') + '</div>' +
        (pend ? '<p class="me-note">‘결제 확인 중’ 주문은 결제가 끝나지 않은 것입니다. 실제로 결제했다면 잠시 후 결제 완료로 바뀌고, 그렇지 않으면 자동으로 정리됩니다.</p>' : '')
      : '<p class="me-muted">결제 기록이 없습니다.</p>') +
      '<div class="me-acts"><a class="btn ghost sm" href="/report/my/" data-track="mypage_click" data-p="orders">전체 구매 내역 · 영수증 · 환불 →</a></div></section>';
    h += '<section class="me-card" id="meConsult" data-han="談" hidden><h2>전문가 상담</h2><p class="me-muted">시간을 골라 전화나 채팅으로 30분 상담해요.</p><div class="me-acts"><a class="btn sm" href="/report/consult/">상담 예약·상담방</a></div></section>';
    h += '<section class="me-card" id="meNotify" data-han="信" aria-live="polite" hidden></section>';   // 카카오톡 거래 알림(2026-11-27) — 서버 설정이 켜져야 보인다
    h += '<section class="me-card" id="meConsent" data-han="告" aria-live="polite"><h2>혜택·소식 받기 설정</h2><p class="me-muted">불러오는 중입니다…</p></section><div id="meProfile"></div>';
    h += inquiryHtml(email, orders);
    h += deviceHtml(true);
    h += '<section class="me-card" data-han="籍"><h2>계정</h2><div class="me-acts"><a class="btn ghost sm" href="/report/my/" data-track="mypage_click" data-p="logins">로그인 방법 연결</a><button type="button" class="btn ghost sm" data-me="logout">로그아웃</button></div>' +
      withdrawHtml(orders) + '</section>';
    return h;
  }

  // 1:1 문의: 답변은 메일로 온다(관리자가 알림 메일에 답장 → 회원 메일함). 서버: POST /api/account/inquiry
  function inquiryHtml(email, orders) {
    var opts = Object.keys(CAT).map(function (k) { return '<option value="' + k + '">' + CAT[k] + '</option>'; }).join('');
    var ord = orders.filter(function (o) { return o.status !== 'pending'; }).slice(0, 10);
    return '<section class="me-card" id="meInq" data-han="問"><h2>1:1 문의</h2>' +
      '<p class="me-muted">결제·환불·풀이 내용 등 궁금한 점을 남겨 주세요. 답변은 메일과 문의 내역으로 보내 드립니다(받는 주소 <b>' + esc(email || '로그인한 계정 이메일') + '</b> · 영업일 기준 1~2일).</p>' +
      '<div class="me-acts"><button type="button" class="btn sm" data-me="inq-open" aria-expanded="false" aria-controls="meInqForm">문의하기</button></div>' +
      '<form class="me-form" id="meInqForm" hidden novalidate>' +
      '<label><span>분류</span><select name="category">' + opts + '</select></label>' +
      (ord.length ? '<label><span>관련 주문 <small>(선택)</small></span><select name="orderId"><option value="">선택 안 함</option>' + ord.map(function (o) { return '<option value="' + esc(o.order_id) + '">' + esc(o.product_name + ' · ' + day(o.paid_at || o.created_at)) + '</option>'; }).join('') + '</select></label>' : '') +
      '<label><span>제목</span><input name="subject" maxlength="80" autocomplete="off" placeholder="예) 결제했는데 주제가 열리지 않아요"></label>' +
      '<label><span>내용</span><textarea name="body" rows="6" maxlength="2000" placeholder="상황을 자세히 적어 주시면 빠르게 도와드릴 수 있어요. 생년월일 같은 출생정보는 적지 않아도 됩니다."></textarea><small class="me-count">0 / 2000</small></label>' +
      '<p class="me-note" style="margin-top:0">문의 내용과 이메일은 답변과 분쟁 처리 기록을 위해 3년간 보관합니다(개인정보처리방침).</p>' +
      '<div class="me-acts"><button type="submit" class="btn sm">보내기</button><button type="button" class="btn ghost sm" data-me="inq-close">취소</button></div><p class="me-msg" role="status" aria-live="polite"></p></form>' +
      '<div id="meInqList"></div></section>';
  }
  function inquiryList(box, token) {
    if (!box) return;
    post('/api/account/inquiry', token, { action: 'list' }).then(function (x) {
      var items = (x.ok && x.j.items) || []; if (!box.isConnected) return;
      var fresh = items.filter(function (q) { return q.isNew; }).length; A.setUnread(0);
      box.innerHTML = items.length ? '<h3 class="me-h3">내 문의 내역' + (fresh ? ' <span class="me-new">새 답변 ' + fresh + '</span>' : '') + '</h3><div class="me-list">' + items.map(function (q, i) {
        var st = q.answer ? 'answered' : q.status;
        return '<details class="me-inq' + (q.isNew ? ' is-new' : '') + '"' + (q.isNew || (q.answer && i === 0 && !fresh) ? ' open' : '') + '><summary class="me-row"><div><b>' + (q.isNew ? '<span class="me-new">새 답변</span> ' : '') + esc(q.subject) + '</b><small>' + esc((CAT[q.category] || '') + ' · ' + day(q.created_at)) + '</small></div><span class="me-st ' + esc(st) + '">' + esc(IST[st] || st) + '</span></summary>' +
          '<div class="me-qa">' + (q.body ? '<p class="me-q">' + esc(q.body) + '</p>' : '') +
          (q.answer ? '<div class="me-a"><small>만트라 답변' + (q.answered_at ? ' · ' + esc(day(q.answered_at)) : '') + '</small><p>' + esc(q.answer) + '</p></div>' : '<p class="me-muted">' + (q.status === 'answered' ? '답변을 메일로 보내 드렸습니다. 메일함을 확인해 주세요.' : q.status === 'closed' ? '처리가 끝난 문의입니다.' : '확인 중입니다. 답변이 등록되면 메일로도 알려 드려요.') + '</p>') + '</div></details>';
      }).join('') + '</div><p class="me-note">답변은 메일과 이 내역으로 보내 드립니다. 메일이 보이지 않으면 스팸함도 확인해 주세요.</p>' : '';
    }).catch(function () { });
  }
  function inquirySubmit(form, token, email) {
    var f = form.elements, msg = form.querySelector('.me-msg'), btn = form.querySelector('[type=submit]');
    var subject = f.subject.value.trim(), body = f.body.value.trim();
    if (!subject) { msg.textContent = '제목을 적어 주세요.'; f.subject.focus(); return; }
    if (body.length < 5) { msg.textContent = '내용을 5자 이상 적어 주세요.'; f.body.focus(); return; }
    btn.disabled = true; msg.textContent = '보내는 중입니다…';
    post('/api/account/inquiry', token, { action: 'send', category: f.category.value, subject: subject, body: body, orderId: f.orderId ? f.orderId.value : '' }).then(function (x) {
      btn.disabled = false;
      if (x.ok && x.j.ok) {
        var cat = f.category.value; form.reset(); msg.textContent = ''; form.hidden = true; var ob = $('[data-me="inq-open"]'); if (ob) ob.setAttribute('aria-expanded', 'false');
        H.toast('문의를 보냈습니다.', 3500);
        var sec = $('#meInq'); if (sec) { var p = sec.querySelector('.me-sent') || sec.insertBefore(root.document.createElement('p'), $('#meInqList')); p.className = 'me-sent'; p.textContent = '문의를 접수했습니다' + (x.j.id ? '(#' + x.j.id + ')' : '') + '. 답변은 메일과 아래 문의 내역으로 보내 드립니다(받는 주소 ' + (x.j.email || email || '계정 이메일') + ').'; }
        H.track('inquiry_send', { category: cat });
        inquiryList($('#meInqList'), token); return;
      }
      msg.textContent = x.status === 429 ? '오늘은 문의를 더 보낼 수 없습니다(하루 ' + (x.j.limit || 5) + '건). 급한 일은 전화로 연락해 주세요.' : x.status === 401 ? '로그인이 만료됐습니다. 다시 로그인해 주세요.' : '보내지 못했습니다. 잠시 후 다시 시도해 주세요.';
    }).catch(function () { btn.disabled = false; msg.textContent = '연결이 끊겼습니다. 잠시 후 다시 시도해 주세요.'; });
  }

  /* ── 라우트 ── */
  H.route('me', function (q, ctx) {
    var el = H.view('<div class="me">' + head('') + '<p class="me-muted me-wait">불러오는 중입니다…</p></div>');
    var paint = function (html) { if (!H.alive(ctx)) return null; el = H.view('<div class="me">' + html + '</div>', { keepScroll: true }); return el; };
    A.info().then(function (d) {
      return A.session().then(function (sess) {
        if (!H.alive(ctx)) return;
        if (!sess || sess.off) { paint(guestHtml(d, !!(sess && sess.off) || !A.ready(d))); H.track('mypage_view', { logged: 0 }); if (q.inq) setTimeout(openInquiry, 300); return; }
        return Promise.all([
          post('/api/commerce/mine', sess.access_token, {}),
          post('/api/account/logins', sess.access_token, {}).catch(function () { return null; }),
        ]).then(function (rs) {
          if (!H.alive(ctx)) return;
          // 진짜 401(세션 만료·탈퇴한 계정)만 로그아웃한다. 로그인 서버 일시 장애(503 auth-unavailable)·그 밖의 오류는 로그인을 지우지 않고 다시 시도를 보여 준다(2026-12-07)
          if (rs[0].status === 401) { return A.logout().then(function () { paint(guestHtml(d, false)); }); }
          paint(memberHtml(sess, rs[0].ok ? rs[0].j : null, rs[1] && rs[1].ok ? rs[1].j : null) + (rs[0].ok ? '' : '<p class="me-muted">' + (rs[0].j && rs[0].j.error === 'auth-unavailable' ? '로그인 확인이 잠시 늦어지고 있어요.' : '구매 정보를 불러오지 못했습니다.') + ' 잠시 후 다시 시도해 주세요.</p><div class="me-acts"><button type="button" class="btn ghost sm" data-me="retry">다시 시도</button></div>'));
          el.__mine = rs[0].ok ? rs[0].j : null; el.__token = sess.access_token; el.__email = (rs[0].ok && rs[0].j.member && rs[0].j.member.email) || (sess.user && sess.user.email) || '';
          inquiryList($('#meInqList'), sess.access_token);
          if (H.MeConsent) H.MeConsent.mount(sess.access_token, ctx);
          if (q.inq === 'list') setTimeout(function () { var s = $('#meInq'); if (s) s.scrollIntoView({ block: 'start', behavior: H.reduce ? 'auto' : 'smooth' }); }, 500);
          if (q.inq && q.inq !== 'list') setTimeout(openInquiry, 300);
          H.track('mypage_view', { logged: 1 });
        });
      });
    }).catch(function () { if (H.alive(ctx)) paint(head('') + '<p class="me-muted">마이페이지를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 열어 주세요.</p><div class="me-acts"><button type="button" class="btn ghost sm" data-me="retry">다시 시도</button></div>' + deviceHtml(false)); });

    var onClick = function (e) {
      // 이미 마이페이지에 있을 때 아래 사업자 정보의 '문의하기'를 누르면 주소가 같아 화면이 안 바뀐다 → 여기서 열어 준다
      if (e.target.closest && e.target.closest('.mt-legal-ask') && openInquiry()) { e.preventDefault(); return; }
      var scr = $('#screen'); if (!scr || !scr.contains(e.target)) return;
      var b = e.target.closest('[data-login],[data-me],[data-open]'); if (!b) return;
      if (b.hasAttribute('data-login')) { A.login(b.getAttribute('data-login')); return; }
      if (b.hasAttribute('data-open')) {
        // 신년운세(tj2027 등)는 무빙툰이 아니라 신년운세 화면으로 연다(2026-12-07). 저장한 사주면 출생 입력을 넘긴다(report/newyear/newyear-app.js 의 mt_ny_input)
        var tjw = /^tj(\d{4})$/.exec(b.getAttribute('data-world') || '');
        if (tjw) {
          var tm = el.__mine, tx = b.getAttribute('data-open') !== 'here' && tm && tm.sajus && tm.sajus[+b.getAttribute('data-open')];
          if (tx && tx.birth) { try { sessionStorage.setItem('mt_ny_input', JSON.stringify({ birth: tx.birth, year: +tjw[1] })); } catch (er) { } }
          root.location.href = '/report/newyear/' + (tx && tx.birth ? '?from=my' : ''); return;
        }
        if (b.getAttribute('data-world') === 'cpm') {
          var cm = el.__mine, cx = b.getAttribute('data-open') !== 'here' && cm && cm.sajus && cm.sajus[+b.getAttribute('data-open')];
          if (cx && cx.birth) { try { sessionStorage.setItem('mt_cp_input', JSON.stringify({ birth: cx.birth, name: cx.label || '' })); } catch (er) { } }
          root.location.href = '/report/compat/' + (cx && cx.birth ? '?from=my' : ''); return;
        }
        if (b.getAttribute('data-open') === 'here') { var wh = b.getAttribute('data-world'); H.toV2({ world: wh, next: 'me' }); return; }
        var mine = scr.querySelector('.me') && el.__mine, x = mine && mine.sajus && mine.sajus[+b.getAttribute('data-open')]; if (!x || !x.birth) return;
        // 무빙툰 화면이 시작할 때 읽는 이어 읽기 값(report/v2/viewer.js handoff) — /report/my/ 의 '이 사주로 바로 읽기'와 같다
        try { sessionStorage.setItem('mt_v2_input', JSON.stringify({ inp: x.birth, name: x.label || '', interest: '', resumeChapter: null })); } catch (er) { H.toast('이 브라우저에서는 바로 열 수 없어요.'); return; }
        var wd = b.getAttribute('data-world'); root.location.href = '/report/v2/?from=my' + (wd && /^[\w-]{1,30}$/.test(wd) ? '&world=' + encodeURIComponent(wd) : ''); return;
      }
      var a = b.getAttribute('data-me');
      if (a === 'del') { if (root.confirm('저장된 출생정보를 이 기기에서 삭제할까요? 되돌릴 수 없습니다. (로그인 계정과 구매한 주제는 그대로 남습니다.)')) { if (H.Onboard && H.Onboard.clear) H.Onboard.clear(); H.toast('삭제했습니다.'); H.replace('#/welcome'); } return; }
      if (a === 'logout') { b.disabled = true; A.logout().then(function () { H.toast('로그아웃했습니다.'); H.render(); }); return; }
      if (a === 'retry') H.render();
      if (a === 'withdraw') { withdraw(b); return; }
      if (a === 'inq-open' || a === 'inq-close') { var fm = $('#meInqForm'), ob = $('[data-me="inq-open"]'); if (!fm) return; fm.hidden = a === 'inq-close' ? true : !fm.hidden; if (ob) ob.setAttribute('aria-expanded', String(!fm.hidden)); if (!fm.hidden) (fm.elements.email || fm.elements.subject).focus(); }
    };
    root.document.addEventListener('click', onClick);
    var onSubmit = function (e) { if (e.target && e.target.id === 'meInqForm') { e.preventDefault(); if (e.target.hasAttribute('data-guest')) guestSubmit(e.target); else inquirySubmit(e.target, el.__token, el.__email); } };
    var onInput = function (e) { if (e.target && e.target.id === 'meWdIn') { var wb = $('[data-me="withdraw"]'); if (wb) wb.disabled = e.target.value.trim() !== '탈퇴'; return; } if (e.target && e.target.name === 'body' && e.target.closest('#meInqForm')) { var c = e.target.parentNode.querySelector('.me-count'); if (c) c.textContent = e.target.value.length + ' / 2000'; } };
    root.document.addEventListener('submit', onSubmit); root.document.addEventListener('input', onInput);
    // 안내자를 바꾸면(guide-control.js) 이름 표시를 고친다
    var onGuide = function () { $$('[data-guide-open] small').forEach(function (n) { n.textContent = guideName(); }); };
    root.addEventListener('mantra:guide-change', onGuide);
    var prev = H.cleanup; H.cleanup = function () { root.document.removeEventListener('click', onClick); root.document.removeEventListener('submit', onSubmit); root.document.removeEventListener('input', onInput); root.removeEventListener('mantra:guide-change', onGuide); if (prev) prev(); };
  });
  /* ── 무료 콘텐츠: 로그인 없이 둘러보기(2026-12-18 사용자 "웹버전에서도 로그인 없이 충분히 둘러볼 수 있게 — 캘린더는 택일·다른 년이나 월을 볼 때, 타로는 한 번 무료 그 다음부터 로그인") ──
   *  전(2026-12-08)에는 #/today·#/tarot 에 들어가자마자 로그인 문이 화면 전체를 막았다. 이제 화면은 바로 열고, 아래 동작을 할 때만 묻는다.
   *  · 일진 캘린더: 오늘과 이번 달 날짜는 자유롭게. 다른 달·다른 연도·택일 목적을 고를 때 로그인.
   *  · 타로: 로그인 전에 결과까지 본 타로 한 번은 무료(이 기기에 한 번). 두 번째부터 '카드 고르러 가기'를 누를 때 로그인. 고르다 나간 것은 세지 않고, 이미 나온 결과는 다시 볼 수 있다.
   *  · 로그인하면 같은 화면으로 돌아와 하려던 동작을 이어서 한다(sessionStorage NEXT, 10분). 로그인 기능이 꺼져 있거나 확인하지 못하면 막지 않는다.
   *  토스 미니앱은 이 파일을 싣지 않는다(미니앱 쪽 규칙은 mf/hub-bridge.js browseFirst). */
  var TRIED = 'mt_tarot_guest', NEXT = 'mt_login_next', triedMem = false, passed = false, ask = null;
  var ASK = {
    cal: ['다른 달도 볼까요?', '이번 달은 로그인 없이 볼 수 있어요. 로그인하면 다른 달과 다른 해도 결제 없이 볼 수 있어요.'],
    pick: ['일정에 맞는 날을 찾아볼까요?', '로그인하면 이사·결혼·계약 같은 일정에 맞는 날을 결제 없이 골라 볼 수 있어요.'],
    tarot: ['한 번 더 뽑아 볼까요?', '첫 타로는 로그인 없이 보셨어요. 로그인하면 결제 없이 계속 뽑을 수 있어요.']
  };
  var guest = function () { return !passed && !A.peek(); };
  var at = function (re) { return re.test(root.location.hash || ''); };
  var TODAY = /^#\/today(\?|$)/, PLAY = /^#\/tarot\/play(\?|$)/;
  var tried = function () { return triedMem || !!ls(TRIED); };
  var kstMonth = function () { var t = new Date(Date.now() + 9 * 3600000); return t.getUTCFullYear() + '-' + (t.getUTCMonth() + 1); };
  // 세션 기록도 로그인에서 돌아온 표시도 없으면 로그인 도구를 내려받지 않는다
  function mayHaveSession() {
    if (/[?&](naver_login|google_login|code)=/.test(root.location.search)) return true;
    try { for (var i = 0; i < root.localStorage.length; i++) if (/^sb-.+-auth-token$/.test(root.localStorage.key(i))) return true; } catch (e) { }
    return false;
  }
  // 통과해도 되는지: 로그인 중이거나 로그인 기능이 꺼져 있으면 true
  function check() {
    if (!guest()) return Promise.resolve(true);
    return A.info().then(function (d) {
      if (!A.ready(d)) return true;
      if (!mayHaveSession()) return false;
      return A.session().then(function (s) { return !!(s && (s.access_token || s.off)); });
    }).catch(function () { return true; }).then(function (ok) { if (ok && !A.peek()) passed = true; return ok; });
  }
  function closeAsk() {
    if (!ask) return; var a = ask; ask = null;
    if (a.el.parentNode) a.el.parentNode.removeChild(a.el);
    try { if (a.back && a.back.isConnected) a.back.focus(); } catch (e) { }
  }
  function askLogin(kind, next) {
    var hash = root.location.hash;
    A.info().then(function (d) {
      if (root.location.hash !== hash) return; closeAsk();
      var el = root.document.createElement('div'), t = ASK[kind]; el.className = 'me-ask';
      el.innerHTML = '<div class="me-ask-in" role="dialog" aria-modal="true" aria-labelledby="meAskT"><h2 id="meAskT">' + esc(t[0]) + '</h2><p>' + esc(t[1]) + '</p>' + loginButtons(d) + '<button type="button" class="me-ask-no" data-ask-no>더 둘러볼게요</button></div>';
      ask = { el: el, back: root.document.activeElement };
      (root.document.getElementById('hub') || root.document.body).appendChild(el);
      el.onkeydown = function (e) {
        if (e.key === 'Escape') return closeAsk();
        if (e.key === 'Tab') { var f = $$('button', el), i = f.indexOf(root.document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
      };
      el.onclick = function (e) {
        if (e.target === el || e.target.closest('[data-ask-no]')) return closeAsk();
        var b = e.target.closest('[data-login]'); if (!b) return;
        H.ss(NEXT, { at: Date.now(), next: next });
        A.login(b.getAttribute('data-login'), hash);
      };
      $('[data-login]', el).focus();
      H.track('login_gate_view', { p: kind });
    });
  }
  root.addEventListener('hashchange', closeAsk);
  // 막은 동작을 이어서 하기: 바로 통과될 때(세션 있음·로그인 꺼짐)도, 로그인하고 돌아왔을 때도 같은 길
  function go(next) {
    if (next.tarot) { var st = H.ss('tarot'); if (st && st.step === 'ask') { st.step = 'spread'; H.ss('tarot', st); } return H.render(); }
    var scr = $('#screen'); if (!scr || !at(TODAY)) return;
    if (next.purpose) { var sel = $('#mc-purpose', scr); if (sel) { sel.value = next.purpose; sel.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    var b = $('[data-' + next.k + '="' + next.v + '"]', scr); if (b) b.click();
  }
  function guard(kind, next) { check().then(function (ok) { if (ok) go(next); else askLogin(kind, next); }); }
  function resume(ctx) {
    var n = H.ss(NEXT); if (!n) return;
    check().then(function (ok) {
      if (!H.alive(ctx)) return; H.ss(NEXT, null);
      if (!ok || !n.next || Date.now() - n.at > 600000) return;
      if (n.next.tarot) { if (at(PLAY)) go(n.next); return; }
      var k = 0, wait = function () { if (!H.alive(ctx)) return; if ($('#mc-purpose')) return go(n.next); if (k++ < 40) setTimeout(wait, 250); };   // 사주 계산이 끝나 달력이 그려진 뒤
      wait();
    });
  }
  root.document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !guest() || !t.closest('#screen')) return;
    var b, k, v;
    if (at(TODAY) && (b = t.closest('[data-month],[data-nav],[data-year]'))) {
      k = b.hasAttribute('data-month') ? 'month' : b.hasAttribute('data-nav') ? 'nav' : 'year'; v = b.getAttribute('data-' + k);
      if (k === 'month' && v === kstMonth()) return;   // 이번 달은 자유롭게
      e.preventDefault(); e.stopPropagation(); guard('cal', { k: k, v: v });
    } else if (at(PLAY) && t.closest('#go') && tried()) { e.preventDefault(); e.stopPropagation(); guard('tarot', { tarot: 1 }); }
  }, true);
  root.document.addEventListener('change', function (e) {
    var sel = e.target; if (!sel || sel.id !== 'mc-purpose' || !sel.value || !at(TODAY) || !guest()) return;
    var v = sel.value; e.stopPropagation(); sel.value = ''; guard('pick', { purpose: v });
  }, true);
  // 타로 결과가 정해지는 순간(hub-tarot.js 가 저장할 때) 한 번 표시한다
  var ss0 = H.ss;
  H.ss = function (k, v) {
    if (arguments.length > 1 && k === 'tarot' && v && guest() && !tried()) {
      var T = root.MantraCore && root.MantraCore.Tarot, sp = T && T.legacy && T.legacy.TR_SPREAD && T.legacy.TR_SPREAD[v.spread];
      if ((v.spread || 'one') === 'one' ? v.pick != null : !!(sp && v.picks && v.picks.length === sp[1].length)) { triedMem = true; try { root.localStorage.setItem(TRIED, '1'); } catch (e) { } }
    }
    return ss0.apply(H, arguments);
  };
  ['today', 'tarot', 'tarot/play'].forEach(function (name) {
    var fn = H.routes[name]; if (!fn) return;
    H.routes[name] = function (q, ctx) {
      // 한 번을 쓴 뒤 로그인 전인데 '카드 고르기' 단계가 남아 있으면(로그아웃 등) 질문 화면부터
      if (name === 'tarot/play' && guest() && tried()) { var st = H.ss('tarot'); if (st && st.step === 'spread' && st.pick == null && !(st.picks && st.picks.length)) { st.step = 'ask'; H.ss('tarot', st); } }
      var r = fn.apply(this, arguments);
      if (guest() && mayHaveSession()) check();   // 로그인에서 막 돌아왔거나 토큰을 새로 받아야 하는 경우 미리 확인
      resume(ctx); return r;
    };
  });
})(window);

// ── 광고성 정보 수신 설정 · 인연의 광장 프로필(2026-11-16, 통합 플랫폼 2단계)
//   서버: POST /api/account/consent {action:'get'|'set'}, POST /api/account/profile {action:'get'|'save'} — 규칙은 functions/_consent.js
//   기본은 모두 '받지 않음'. 채널마다 따로 고르고, 바꾸면 서버가 처리 결과를 계정 이메일로 알린다. 휴대폰 번호는 문자·카카오톡을 고를 때만 받는다.
(function (root) {
  'use strict';
  var H = root.Hub; if (!H) return;
  var esc = H.esc, $ = H.$;
  var day = function (t) { try { return t ? new Date(t).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' }) : ''; } catch (e) { return ''; } };
  var post = function (url, token, body) {
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': token }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; j._ok = r.ok; return j; }); })
      .catch(function () { return { _status: 0, _ok: false, error: '연결이 끊겼습니다. 잠시 후 다시 시도해 주세요.' }; });
  };
  var VIS = { members: '회원에게만', public: '모두에게', private: '나만 보기' };

  function consentHtml(d) {
    var docs = d.docs || [], st = d.state || {};
    var opt = docs.filter(function (x) { return !x.required && !x.night; }), night = docs.filter(function (x) { return x.night; })[0];
    var reqLine = d.requiredOk
      ? '이용약관·개인정보 수집·이용: 동의함' + (st.terms && st.terms.at ? '(' + esc(day(st.terms.at)) + ')' : '')
      : '';   // 이용약관 동의는 아직 공개 전인 서비스(인연의 광장)에 처음 들어갈 때 받는다 — 공개 전에는 안내하지 않는다
    var row = function (x, cls) { var on = st[x.kind] && st[x.kind].agreed; return '<label class="me-opt' + (cls || '') + '"><input type="checkbox" name="' + esc(x.kind) + '"' + (on ? ' checked' : '') + '><span><b>' + esc(x.title) + '</b><small>' + (on && st[x.kind].at ? esc(day(st[x.kind].at)) + ' 동의' : '받지 않음') + '</small></span></label>'; };
    var anyPhone = opt.some(function (x) { return x.phone && st[x.kind] && st[x.kind].agreed; });
    return '<h2>혜택·소식 받기 설정</h2>' +
      '<p class="me-muted">새 풀이·할인 같은 소식을 받을 방법을 골라 주세요. 방법마다 따로 고를 수 있고, 처음에는 모두 <b>받지 않음</b>입니다.</p>' +
      '<form class="me-form" id="meConsentForm">' + opt.map(function (x) { return row(x); }).join('') +
      '<label id="mePhoneRow"' + (anyPhone ? '' : ' hidden') + '><span>휴대폰 번호 <small>문자·카카오톡으로 받을 때만 씁니다' + (d.phone ? ' · 지금 ' + esc(d.phone) : '') + '</small></span><input name="phone" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="' + (d.phone ? '바꾸실 때만 적어 주세요' : '01012345678') + '"></label>' +
      (night ? row(night, ' me-night') : '') +
      '<div class="me-acts"><button class="btn sm" type="submit" disabled>설정 저장</button></div><p class="me-msg" role="status"></p></form>' +
      (d.kakaoChannel ? '<div class="me-acts"><a class="btn ghost sm" href="' + esc(d.kakaoChannel) + '" target="_blank" rel="noopener" data-track="kakao_channel">카카오톡 채널 추가하기</a></div><p class="me-note">채널을 추가해도 광고 수신에 동의한 것으로 보지 않습니다. 카카오톡으로 소식을 받으시려면 위에서 따로 골라 주세요.</p>' : '') +
      '<p class="me-note">설정을 바꾸면 처리 결과를 계정 이메일로 알려 드립니다. 동의하신 뒤에도 2년마다 계속 받으실지 다시 여쭙니다. 밤 9시~아침 8시에는 따로 동의하신 경우에만 보냅니다. ' + (reqLine ? reqLine + ' · ' : '') + '<a href="/report/legal/privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p>';
  }
  function profileHtml(p) {
    var x = p.profile || {};
    return '<section class="me-card" id="meProfileCard" data-han="緣"><h2>인연의 광장 프로필</h2>' +
      (p.requiredOk ? '' : '<p class="me-muted">인연의 광장에 처음 들어가실 때 이용 동의를 받은 뒤 프로필을 만들 수 있습니다.</p>') +
      '<form class="me-form" id="meProfileForm"' + (p.requiredOk ? '' : ' hidden') + '>' +
      '<label><span>닉네임 <small>2~12자 · 한글·영문·숫자·밑줄</small></span><input name="nickname" maxlength="12" autocomplete="nickname" value="' + esc(x.nickname) + '" required></label>' +
      '<label><span>한 줄 소개 <small>160자까지 · 링크·전화번호는 넣을 수 없습니다</small></span><textarea name="bio" rows="2" maxlength="160">' + esc(x.bio) + '</textarea></label>' +
      '<label><span>프로필 공개 범위</span><select name="visibility">' + Object.keys(VIS).map(function (k) { return '<option value="' + k + '"' + (x.visibility === k ? ' selected' : '') + '>' + VIS[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="me-opt"><input type="checkbox" name="showIlgan"' + (x.showIlgan ? ' checked' : '') + '><span><b>프로필에 일간 보이기</b><small>예: 갑목 · 기본은 숨김</small></span></label>' +
      '<label class="me-opt"><input type="checkbox" name="showIlju"' + (x.showIlju ? ' checked' : '') + '><span><b>프로필에 일주 보이기</b><small>예: 갑자 일주 · 기본은 숨김</small></span></label>' +
      '<div class="me-acts"><button class="btn sm" type="submit">프로필 저장</button></div><p class="me-msg" role="status"></p></form>' +
      '<p class="me-note">생년월일·태어난 시간은 프로필에 올라가지 않습니다.</p></section>';
  }
  function bindConsent(sec, token, d) {
    var form = $('#meConsentForm'); if (!form) return;
    var btn = form.querySelector('[type=submit]'), msg = form.querySelector('.me-msg'), phoneRow = $('#mePhoneRow');
    var phoneKinds = (d.docs || []).filter(function (x) { return x.phone; }).map(function (x) { return x.kind; });
    var diff = function () { var c = {}, v = {}; (d.docs || []).forEach(function (x) { var el = form.elements[x.kind]; if (!el) return; var was = !!(d.state[x.kind] && d.state[x.kind].agreed); if (el.checked !== was) { c[x.kind] = el.checked; v[x.kind] = x.version; } }); return { c: c, v: v }; };
    var sync = function () {
      var wantPhone = phoneKinds.some(function (k) { return form.elements[k] && form.elements[k].checked; });
      phoneRow.hidden = !wantPhone;
      btn.disabled = !(Object.keys(diff().c).length || (wantPhone && form.elements.phone.value.trim()));
      msg.textContent = '';
    };
    form.addEventListener('change', sync); form.addEventListener('input', sync);
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var x = diff(), ph = form.elements.phone.value.trim(), body = { action: 'set', changes: x.c, versions: x.v, via: 'mypage' };
      if (ph && !phoneRow.hidden) body.phone = ph;
      btn.disabled = true; msg.textContent = '저장하는 중입니다…';
      post('/api/account/consent', token, body).then(function (r) {
        if (!r._ok) { btn.disabled = false; msg.textContent = r._status === 401 ? '로그인이 만료됐습니다. 다시 로그인해 주세요.' : (r.error || '저장하지 못했습니다.'); if (r.needPhone) form.elements.phone.focus(); return; }
        paintConsent(sec, token, r);
        H.toast('수신 설정을 저장했습니다.' + (r.mailed ? ' 처리 결과를 메일로 보내 드렸어요.' : ''), 4000);
        H.track('consent_change', { n: (r.changed || []).length });
      });
    });
  }
  function paintConsent(sec, token, d) { sec.innerHTML = consentHtml(d); bindConsent(sec, token, d); }
  function bindProfile(token) {
    var form = $('#meProfileForm'); if (!form) return;
    var msg = form.querySelector('.me-msg'), btn = form.querySelector('[type=submit]');
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var f = form.elements;
      btn.disabled = true; msg.textContent = '저장하는 중입니다…';
      post('/api/account/profile', token, { action: 'save', nickname: f.nickname.value.trim(), bio: f.bio.value, visibility: f.visibility.value, showIlgan: f.showIlgan.checked, showIlju: f.showIlju.checked }).then(function (r) {
        btn.disabled = false;
        if (!r._ok) { msg.textContent = r.error || '저장하지 못했습니다.'; if (r.field === 'nickname') f.nickname.focus(); return; }
        msg.textContent = ''; H.toast('프로필을 저장했습니다.', 3000); H.track('profile_save', {});
      });
    });
  }
  // 카카오톡 알림 받기(구매 완료·문의 답변·이용 기간 만료 안내 — 광고 아님). functions/api/account/notify.js
  var NK = { paid: '구매 완료', answer: '1:1 문의 답변', expire: '이용 기간 만료 30일 전' };
  function notifyHtml(d) {
    var kinds = (d.kinds || []).map(function (k) { return NK[k]; }).filter(Boolean).join(' · ');
    return '<h2>카카오톡 알림 받기</h2>' +
      '<p class="me-muted">' + esc(kinds || '구매·문의 안내') + ' 소식을 카카오톡 알림톡으로 받아요. 광고는 보내지 않습니다.</p>' +
      '<form class="me-form" id="meNotifyForm">' +
      (d.on ? '<p class="me-muted">지금 <b>' + esc(d.phone) + '</b> 번호로 받고 있어요.</p>' : '') +
      '<label><span>휴대폰 번호 <small>알림톡을 받을 번호 · 카카오톡을 쓰는 번호</small></span><input name="phone" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="' + (d.on ? '바꾸실 때만 적어 주세요' : '01012345678') + '"></label>' +
      '<div class="me-acts"><button class="btn sm" type="submit">' + (d.on ? '번호 바꾸기' : '알림 받기') + '</button>' + (d.on ? '<button class="btn ghost sm" type="button" data-off>알림 끄기</button>' : '') + '</div><p class="me-msg" role="status"></p></form>' +
      '<p class="me-note">이 번호는 위 안내를 보낼 때만 쓰고, 알림을 끄거나 탈퇴하면 바로 지웁니다. 혜택·소식(광고) 수신과는 따로입니다. <a href="/report/legal/privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p>';
  }
  function paintNotify(sec, token, d) {
    if (!d || !d.available) { sec.hidden = true; return; }
    sec.hidden = false; sec.innerHTML = notifyHtml(d);
    var form = $('#meNotifyForm'), msg = form.querySelector('.me-msg'), btn = form.querySelector('[type=submit]'), off = form.querySelector('[data-off]');
    var save = function (body, done) {
      btn.disabled = true; if (off) off.disabled = true; msg.textContent = '저장하는 중입니다…';
      post('/api/account/notify', token, body).then(function (r) {
        btn.disabled = false; if (off) off.disabled = false;
        if (!r._ok) { msg.textContent = r._status === 401 ? '로그인이 만료됐습니다. 다시 로그인해 주세요.' : (r.error || '저장하지 못했습니다.'); if (r.field === 'phone') form.elements.phone.focus(); return; }
        paintNotify(sec, token, r); H.toast(done, 3000); H.track('notify_' + body.action, {});
      });
    };
    form.addEventListener('submit', function (e) { e.preventDefault(); var ph = form.elements.phone.value.replace(/[^0-9]/g, ''); if (!/^01[016789][0-9]{7,8}$/.test(ph)) { msg.textContent = '휴대폰 번호를 확인해 주세요(010으로 시작하는 번호).'; form.elements.phone.focus(); return; } save({ action: 'set', phone: ph }, '카카오톡 알림을 켰습니다.'); });
    if (off) off.addEventListener('click', function () { save({ action: 'off' }, '카카오톡 알림을 껐습니다. 번호도 지웠어요.'); });
  }
  H.MeConsent = {
    mount: function (token, ctx) {
      var sec = $('#meConsent'); if (!sec) return;
      var csec = $('#meConsult'); if (csec) post('/api/consult', token, { action: 'info' }).then(function (d) { if (d && d._ok && d.open) csec.hidden = false; });   // 상담을 받는 동안에만(2026-12-24)
      var nsec = $('#meNotify');
      if (nsec) post('/api/account/notify', token, { action: 'get' }).then(function (d) { if ((ctx && !H.alive(ctx)) || !d._ok) return; paintNotify(nsec, token, d); });
      post('/api/account/consent', token, { action: 'get' }).then(function (d) {
        if (ctx && !H.alive(ctx)) return;
        if (!d._ok) { sec.innerHTML = '<h2>혜택·소식 받기 설정</h2><p class="me-muted">' + (d._status === 503 ? '지금은 설정을 불러올 수 없습니다.' : '설정을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.') + '</p>'; return; }
        paintConsent(sec, token, d);
      });
      post('/api/account/profile', token, { action: 'get' }).then(function (p) {
        if ((ctx && !H.alive(ctx)) || !p._ok || !p.communityOpen) return;   // 인연의 광장에 들어갈 수 있는 회원에게만
        var box = $('#meProfile'); if (!box) return; box.innerHTML = profileHtml(p); bindProfile(token);
      });
    },
  };
})(window);
