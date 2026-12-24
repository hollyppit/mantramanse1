/* 무빙툰 유료 잠금·로그인·결제(화면 쪽). 서버: /api/commerce/* · 잠금 규칙 원본: functions/_commerce.js
   - 서버가 장 본문(검수 풀이)을 잠그고, 이 파일은 같은 규칙으로 화면에서 잠긴 장을 가리고 구매 창을 띄운다.
   - 장 → 세계: 장의 카탈로그 주제(editorialTopicId)로 정한다(서버 TOPIC_WORLD 와 같은 표). 주제가 없는 장은 잠그지 않는다.
   - 세계의 무료 장: 서버가 알려 준 freeChapter(카탈로그 id)와 장의 editorialContractId(없으면 id)가 같으면 무료.
   - 로그인: Supabase(카카오·구글). 결제: 서버가 고른 결제사(keys.provider) — 포트원 V2 결제창(PG 는 채널 키가 정함) 또는 토스페이먼츠 결제창. 키가 없으면 '준비 중'으로 보이고 잠금은 그대로다.
   - 관리자: 같은 브라우저 탭의 관리자 비밀번호(sessionStorage mt_pw)가 있으면 서버가 잠그지 않는다. '무료 사용자로 보기'(localStorage mt_view_as_free=1)면 무료처럼 본다. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var TOPIC_WORLD = { self: 'w1', timing: 'w1', health: 'w1', creative: 'w1', remedy: 'w1', wealth: 'w2', career: 'w7', love: 'w3', relationships: 'w3' };
  var SB_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  var TOSS_SDK = 'https://js.tosspayments.com/v2/standard';
  var PORTONE_SDK = 'https://cdn.portone.io/v2/browser-sdk.js';
  var PAY_KEYS = ['pay', 'paymentKey', 'orderId', 'amount', 'code', 'message', 'paymentType', 'paymentId', 'txId', 'transactionType', 'pgCode', 'pgMessage'];
  var P = { info: null, sd: null, sb: null, token: '', loading: null, chapters: function () { return []; }, onChange: null };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  var ls = function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } };
  var adminPw = function () { try { return root.sessionStorage.getItem('mt_pw') || ''; } catch (e) { return ''; } };
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  function track(ev, d) {
    try { if (R.track) R.track(ev, d); } catch (e) { }
    try { if (root.mtGa) root.mtGa(ev, d || {}); } catch (e) { }   // GA4(/ga.js, 2026-12-08)
    // 구매 전환 측정(관리자 결제·상품 탭): 화면 이벤트 → 단계
    if (ev === 'paywall_view') { funnel('gate'); if (d && d.logged) funnel('gate_logged'); }
    else if (ev === 'login_start') funnel('login_start');
    else if (ev === 'purchase_start') funnel('checkout');
    else if (ev === 'purchase_done') funnel('paid');
  }
  // 브라우저마다 무작위 id 하나(개인정보 아님). 같은 날 같은 단계는 한 번만 보낸다. 관리자·미리보기·추적 거부 브라우저는 세지 않는다.
  var FUNNEL_SENT = {};
  function funnelVid() {
    var v = ls('mt_vid'); if (v && /^[0-9a-f-]{36}$/.test(v)) return v;
    try { v = root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() : null; if (v) root.localStorage.setItem('mt_vid', v); } catch (e) { }
    return v;
  }
  function funnel(step) {
    try {
      if (adminPw() || /[?&]preview=1/.test(root.location.search) || root.navigator.doNotTrack === '1') return;
      var day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), key = day + ':' + step;
      if (FUNNEL_SENT[key]) return; FUNNEL_SENT[key] = 1;
      var once = 'mt_funnel:' + key; try { if (root.sessionStorage.getItem(once)) return; root.sessionStorage.setItem(once, '1'); } catch (e) { }
      var vid = funnelVid(); if (!vid) return;
      var body = JSON.stringify({ step: step, vid: vid });
      if (root.navigator.sendBeacon && root.navigator.sendBeacon('/api/commerce/funnel', new Blob([body], { type: 'application/json' }))) return;
      fetch('/api/commerce/funnel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true }).catch(function () { });
    } catch (e) { }
  }
  // 장을 읽음: 무빙툰의 장 열람 이벤트(analytics.js 가 보내는 mt:track)
  try { root.addEventListener('mt:track', function (e) { if (e && e.detail && e.detail.name === 'chapter_viewed') funnel('read'); }); } catch (e) { }

  // 서버 요청에 붙일 머리글: 회원 토큰·관리자 비밀번호·무료 사용자로 보기
  function headers() {
    var h = {}; if (P.token) h['x-member-token'] = P.token;
    var pw = adminPw(); if (pw) { h.authorization = 'Bearer ' + pw; if (ls('mt_view_as_free') === '1') h['x-view-as'] = 'free'; }
    return h;
  }
  function sbClient() {
    if (P.sb) return Promise.resolve(P.sb);
    if (P.sbP) return P.sbP;   // 이미 싣는 중: 같은 약속을 돌려줘 로그인 도구·상태 감시가 두 번 생기지 않게(2026-11-24)
    var k = P.info && P.info.keys; if (!k || !k.supabaseUrl || !k.supabaseAnonKey) return Promise.reject(new Error('login-not-configured'));
    P.sbP = (root.supabase ? Promise.resolve() : script(SB_SDK)).then(function () {
      if (P.sb) return P.sb;
      P.sb = root.supabase.createClient(k.supabaseUrl, k.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
      // 로그인이 새로 생기면(결제 뒤 로그인이 풀려 401 로 남겨 둔 결제 포함) 남은 결제를 다시 확인한다(2026-12-07)
      P.sb.auth.onAuthStateChange(function (_e, session) { var t = session && session.access_token || ''; if (t !== P.token) { var was = P.token; P.token = t; refresh(); if (t && !was && P.loginAsked) recheckPending(); } askNotify(t); });
      return P.sb;
    }).catch(function (e) { P.sbP = null; throw e; });
    return P.sbP;
  }
  // 로그인한 회원에게 카카오톡 알림 번호를 한 번 묻는다(notify-ask.js, 2026-12-03). 관리자 보기에서는 묻지 않는다
  function askNotify(t) { if (t && !adminPw() && root.MtNotifyAsk) setTimeout(function () { root.MtNotifyAsk.maybe(t); }, 1200); }
  function fetchOnce() {
    return fetch('/api/commerce/access', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: JSON.stringify({ sd: safeSd(P.sd) }) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  // 잠금 정보가 한 번 실패하면 예전에는 끝까지 비어 있어(아무것도 잠그지 않음) 서버가 잠근 장이 '불러오는 중'에 멈췄다. 두 번 더 묻는다
  function fetchInfo() {
    var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    return fetchOnce().then(function (d) { return d || wait(1500).then(fetchOnce); }).then(function (d) { return d || wait(4000).then(fetchOnce); });
  }
  // 서버가 잠근 장(full-reading.js 의 readingLocked)인데 새 잠금 정보로는 열려 있으면(구매·로그인 뒤) 다시 받게 되돌린다
  function releaseLocks(d) {
    if (!d || !d.worlds || !R.FullReading || !R.FullReading.unlock) return;
    var ids = P.chapters().filter(function (c) { if (!c || !c.readingLocked) return false; var w = c.readingLocked.world || worldOf(c), s = w && d.worlds[w]; return !!(s && (!s.paid || s.owned)); }).map(function (c) { c.readingLocked = null; return c.id; });
    if (ids.length) R.FullReading.unlock(ids, P.current && ids.indexOf(P.current.id) >= 0 ? P.current.id : null);
  }
  // 서버에는 기둥·성별만 보낸다(이름·생일 원문 제외)
  function safeSd(sd) { if (!sd || !sd.pillars) return null; var p = sd.pillars, h = function (k) { return p[k] ? { hanja: p[k].hanja } : null; }; return { pillars: { year: h('year'), month: h('month'), day: h('day'), hour: h('hour') }, gender: sd.gender }; }
  // 2026-12-07 사용자 "구매를 했으면 그 계정 안에서 열 수 있어야": 이 사주로 산 주제가 있을 때만(잠금 정보로 확인한 뒤) 출생 입력을 계정에 한 번 저장.
  //   산 적 없는 사주의 생일 원문은 서버로 보내지 않는다. 서버(access.js)도 산 사주인지 다시 보고, 이미 저장본이 있으면 덮어쓰지 않는다
  function keepOwned(d) {
    try {
      if (!d || !d.member || !P.token || !d.sajuKey || !d.worlds) return;
      if (!Object.keys(d.worlds).some(function (w) { return d.worlds[w].paid && d.worlds[w].owned; })) return;
      var mark = 'mt_keep_' + String(d.sajuKey).slice(3, 11); if (sessionStorage.getItem(mark)) return;
      var v = P.resume && P.resume(); if (!v || !v.inp) return; sessionStorage.setItem(mark, '1');
      fetch('/api/commerce/access', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: JSON.stringify({ sd: safeSd(P.sd), birth: v.inp, label: v.name || null }) }).catch(function () { });
    } catch (e) { }
  }
  function refresh() {
    var seq = P.seq = (P.seq || 0) + 1;
    P.loading = fetchInfo().then(function (d) {
      if (seq !== P.seq) return P.loading;   // 더 최근 요청이 있다: 이 답은 버리고 최근 답을 기다린다(2026-11-24)
      P.info = d;
      keepOwned(d);
      releaseLocks(d);
      if (d && d.configured && d.configured.login && !P.sb) sbClient().then(function (sb) { return sb.auth.getSession(); }).then(function (r) { var t = r && r.data && r.data.session && r.data.session.access_token || ''; if (t && t !== P.token) { P.token = t; refresh(); } }).catch(function () { });
      if (P.onChange) P.onChange(d);
      return d;
    });
    return P.loading;
  }

  function worldOf(c) { return c && c.editorialTopicId ? (TOPIC_WORLD[c.editorialTopicId] || 'w1') : null; }
  // 잠겼으면 { world, info } 아니면 null
  function lockOf(c) {
    // 서버가 이 장을 잠갔다고 답했으면(402·401) 화면 쪽 정보보다 서버를 따른다
    if (c && c.readingLocked) {
      var sw = c.readingLocked.world || worldOf(c) || 'w1', ss = P.info && P.info.worlds && P.info.worlds[sw];
      return { world: sw, state: ss || { paid: true, owned: false, freeChapter: c.readingLocked.freeChapter }, server: c.readingLocked };
    }
    var d = P.info, w = worldOf(c); if (!d || !w || !d.worlds || !d.worlds[w]) return null;
    var s = d.worlds[w]; if (!s.paid || s.owned) return null;
    if ((c.editorialContractId || c.id) === s.freeChapter) return null;
    return { world: w, state: s };
  }
  function lockedIndex(i) { var c = P.chapters()[i]; return !!(c && lockOf(c)); }

  // ── 결제창·로그인으로 페이지를 떠났다 돌아와도 읽던 사주·장으로 바로 이어지게: 떠나기 직전 viewer 의 이어 읽기 값(mt_v2_input)을 저장한다.
  //    viewer.js handoff() 가 돌아온 페이지에서 이 값을 한 번 꺼내 입력창 없이 시작하고, 그 장(resumeChapter)으로 들어간다.
  function saveResume() { try { if (P.resume) { var v = P.resume(P.current && P.current.id); if (v) root.sessionStorage.setItem('mt_v2_input', JSON.stringify(v)); } } catch (e) { } }
  function dropResume() { try { root.sessionStorage.removeItem('mt_v2_input'); } catch (e) { } }

  // ── 구매 창 머리(2026-12-08 결제 유도 검토): '잠긴 장·구매 후 이어집니다' 대신 다음 장 제목과 그 장의 궁금증 문장(chapter-hooks.js),
  //    이어서 읽게 되는 장 제목을 보여 준다. 본문은 보여 주지 않는다(궁금증 문장은 원래 장 맨 위에 쓰는 머리 문장).
  // 화면에서 만드는 장(derived-chapters·flow-chapters)은 머리 문장 표(chapter-hooks.js)에 없어서 구매 창에서만 쓰는 궁금증 문장을 둔다.
  //   각 주제 둘째 장이 '흐름' 장이라 무료 첫 장 다음 구매 창에서 가장 자주 보인다.
  var PW_HOOK = {
    timeline_self_flow: '물은 높은 데서 낮은 데로 흘러요. {님}의 다섯 기운은 어디서 막히고 어디로 흘러갈까요?',
    timeline_self_gyeok: '집은 뼈대부터 봐야 해요. {님}의 사주는 어떤 틀 위에 지어졌을까요?',
    timeline_self_talent: '손이 먼저 가는 일에 재능이 숨어 있어요. {님}은 무엇을 할 때 시간 가는 줄 모를까요?',
    timeline_self_h1: '몸에도 오행 지도가 있어요. {님}의 몸에서 가장 약한 곳은 어디일까요?',
    timeline_self_h2: '배터리는 저마다 닳는 속도가 달라요. {님}은 언제 가장 쉽게 지칠까요?',
    timeline_self_h3: '마음에 쌓인 건 결국 몸으로 와요. {님}의 스트레스는 어느 길로 내려올까요?',
    timeline_self_h4: '몸도 철마다 챙길 때가 따로 있어요. {님}이 올해 특히 조심할 달은 언제일까요?',
    timeline_self_h5: '사고는 신호를 먼저 보내요. {님}이 조심해야 할 장면은 무엇일까요?',
    timeline_self_h6: '앞으로 10년, {님}의 안전 흐름은 언제 가장 출렁일까요?',
    timeline_wealth_flow: '돈도 물처럼 흐르는 길이 있어요. {님}의 돈은 어디로 들어와 어디로 새어 나갈까요?',
    timeline_career_flow: '일에도 바람이 부는 방향이 있어요. {님}의 일은 지금 순풍일까요, 맞바람일까요?',
    timeline_career_talent: '칼은 쓰는 자리에서 빛나요. {님}의 특기는 일터에서 어떤 무기가 될까요?',
    timeline_career_recharge: '날은 쉬는 동안 다시 서요. {님}은 일 밖에서 무엇으로 채워질까요?',
    timeline_self_p1: '소원마다 맞는 터가 따로 있어요. {님}의 소원을 들어줄 명당은 어디이고, 언제 가면 좋을까요?',
    timeline_self_p2: '오래 머무는 곳이 기운을 바꿔요. {님}의 사주에 맞는 동네는 어느 쪽일까요?',
    timeline_love_p1: '인연에도 길목이 있어요. {님}의 인연이 열리는 명당과 때는 언제일까요?',
    timeline_love_p2: '함께 사는 집터가 가정의 공기를 만들어요. {님}이 가족과 잘 살 동네는 어디일까요?',
    timeline_career_p1: '합격과 이직에도 때와 터가 있어요. {님}에게 맞는 명당과 시기는 언제일까요?',
    timeline_career_p2: '일이 풀리는 방향이 따로 있어요. {님}에게 맞는 직장터는 어느 쪽일까요?',
    timeline_wealth_p1: '돈이 모이는 기운은 장소에도 있어요. {님}의 재물 소원에 맞는 명당은 어디일까요?',
    timeline_wealth_p2: '가게 자리는 반은 운이에요. {님}의 사업장에 맞는 방향과 땅은 어디일까요?',
    timeline_love_flow: '마음에도 밀물과 썰물이 있어요. {님}의 인연은 언제 밀려오고 언제 빠져나갈까요?'
  };
  function hookOf(c, name) {
    var sd = c && (P.sd || c.readingVisualData) && Object.assign({}, P.sd, c.readingVisualData), sj = sd && root.MantraSajuHook && root.MantraSajuHook(c.editorialContractId || c.id, sd, name || sd.name, c.title, c.id);   // 아직 안 연 장은 readingVisualData 가 없다 → 리포트 사주 값(P.sd)
    if (sj) return sj.main;   // 사주에 맞춘 문장이 먼저(2026-12-23)
    var H = root.MantraChapterHooks, id = c && (c.editorialContractId || c.id), h = (H && id && H[id]) || (id && PW_HOOK[id]); if (!h) return '';
    var nm = name || (c.readingVisualData && c.readingVisualData.name);
    try { return H && H.fill ? H.fill(h, nm) : String(h).split('{님}').join('당신'); } catch (e) { return String(h).split('{님}').join('당신'); }
  }
  function teaser(c, lk, worldName, who) {
    var all = P.chapters() || [], rest = all.filter(function (x) { if (x === c) return false; var l = lockOf(x); return l && l.world === lk.world; });
    var names = [c].concat(rest).map(function (x) { return String(x.title || '').trim(); }).filter(Boolean);
    var hook = hookOf(c, who), more = names.slice(1, 4), left = names.length - 1 - more.length;
    return '<p class="pw-k">' + esc(worldName) + ' · 다음 이야기</p><h3>' + esc(c.title || '이어지는 이야기') + '</h3>' +
      (hook ? '<p class="pw-hook">' + esc(hook) + '</p>' : '') +
      (more.length ? '<div class="pw-next"><b>이어서 읽게 되는 장</b><ul>' + more.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' + (left > 0 ? '<small>외 ' + left + '장 · 첫 장은 무료로 읽을 수 있어요</small>' : '<small>첫 장은 무료로 읽을 수 있어요</small>') + '</div>' : '<p class="pw-sub">첫 장은 무료로 읽을 수 있어요. 이어지는 장은 구매 후 열려요.</p>');
  }

  // ── 잠금 창
  function close() { var el = document.getElementById('pw-sheet'); if (el) el.parentNode.removeChild(el); }
  function show(c, opts) {
    opts = opts || {}; close();
    var lk = lockOf(c); if (!lk) return false;
    P.current = c; P.lastOpts = opts;   // 로그인이 풀렸을 때 같은 창을 로그인 버튼으로 다시 그린다
    var d = P.info || {}, worldName = (opts.worldName || '').trim() || '이 주제';
    var products = (d.products || []).filter(function (p) { return p.worlds && p.worlds.indexOf(lk.world) >= 0; });
    // 2026-12-07 사용자 "신년운세도 유료 상세풀이처럼 똑같이 결제흐름": 연도 상품(tjYYYY, 서버가 annual 로 따로 줌)도 같은 구매 창으로 판다
    if (!products.length && /^tj\d{4}$/.test(lk.world)) products = (d.annual || []).filter(function (p) { return p.id === lk.world; }).map(function (p) { return Object.assign({ worlds: [lk.world] }, p); });
    // 2026-12-08 궁합 단독 상품(cpm, 서버가 compat 으로 따로 줌): 궁합 화면(report/compat/)이 같은 구매 창으로 판다
    if (!products.length && lk.world === 'cpm') products = (d.compat || []).map(function (p) { return Object.assign({ worlds: ['cpm'] }, p); });
    var logged = !!(d.member), canPay = d.configured && d.configured.pay, canLogin = d.configured && d.configured.login;
    var body;
    // 서버는 잠갔는데 화면 정보로는 구매(또는 관리자)로 보이는 경우: 구매 버튼 대신 확인 방법을 안내한다(로그인이 풀렸거나 다른 사주·계정)
    var mismatch = lk.server && lk.state && lk.state.owned;
    // 상품·가격은 로그인 전에도 보여 준다(결제사 심사 요건: 상품 정보·결제 금액·환불 정보를 한 곳에서 확인). 구매 버튼만 로그인 뒤에 나타난다
    // 묶음 구성·비교(표시 전용, report/v2/bundle-saving.js): 네 주제를 같은 조건으로 따로 살 수 있을 때만 개별 가격·합계·절약액을 보여 준다
    var BS = root.BundleSaving, sv = BS ? BS.bundleSaving(d.products) : null;
    var bundleInfo = function (p) {
      if (sv && sv.bundleId === p.id) return '<small>포함 주제 ' + sv.items.length + '개를 한 번에 엽니다</small><span class="pw-inc">' + sv.items.map(function (x) { return '<span>' + esc(x.name) + ' <em>' + won(x.price) + '</em></span>'; }).join('') + '</span>' +
        '<span class="pw-inc pw-cmp"><span>개별 가격 합계 <em>' + won(sv.sum) + '</em></span><span>전체 패키지 <em>' + won(sv.price) + '</em></span></span><span class="pw-gain">' + esc(sv.text) + '</span>';
      var names = BS ? BS.bundleNames(d.products, p) : [];
      return '<small>' + (names.length ? '포함: ' + esc(names.join(' · ')) : '지금 열려 있는 유료 주제 ' + p.worlds.length + '개를 한 번에') + '</small>';
    };
    var list = function (buy) {
      return '<ul class="pw-list">' + products.map(function (p) {
        var right = p.owned ? '<span class="pw-own">구매함</span>' : buy ? '<button type="button" class="pw-btn pw-buy" data-pw-buy="' + esc(p.id) + '">' + won(p.price) + ' 구매</button>' : '<span class="pw-price">' + won(p.price) + '</span>';
        return '<li' + (p.kind === 'bundle' ? ' class="pw-bundle"' : '') + '><div><b>' + esc(p.name) + '</b>' + (p.kind === 'bundle' ? bundleInfo(p) : '') + '</div>' + right + '</li>';
      }).join('') + '</ul>';
    };
    var fine = '<p class="pw-fine">이 사주(' + esc(opts.who || '지금 보고 있는 사주') + ')에만 열리고, 결제 즉시 열리고 결제일로부터 12개월 동안 볼 수 있습니다. 디지털 콘텐츠 특성상 열람을 시작하면 청약 철회가 제한될 수 있습니다. 구매 후 7일 이내·유료 장 미열람 시 전액 환불. <a href="/report/legal/products.html" target="_blank" rel="noopener">상품 안내</a> · <a href="/report/legal/refund.html" target="_blank" rel="noopener">환불정책</a> · <a href="/report/legal/terms.html" target="_blank" rel="noopener">이용약관</a></p>';
    if (mismatch) body = '<p class="pw-note">구매 내역을 서버에서 확인하지 못해 이 장을 열지 못했습니다. 로그인이 풀렸거나, 구매한 사주·계정과 지금 보는 사주·계정이 다를 수 있어요.</p><div class="pw-login"><button type="button" class="pw-btn pw-buy" data-pw-recheck>다시 확인하기</button></div><p class="pw-fine"><a href="/report/my/" target="_blank" rel="noopener">내 구매 내역</a></p>';
    else if (!P.info) body = '<p class="pw-note">구매 정보를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</p><div class="pw-login"><button type="button" class="pw-btn pw-buy" data-pw-recheck>다시 확인하기</button></div>';
    else if (!products.length || !canPay) body = '<p class="pw-note">지금은 결제를 준비하고 있습니다. 조금만 기다려 주세요.</p>';
    else if (!logged && d.authUnavailable) body = list(false) + '<p class="pw-note">로그인 확인이 잠시 늦어지고 있어요. 잠시 후 다시 확인해 주세요.</p><div class="pw-login"><button type="button" class="pw-btn pw-buy" data-pw-recheck>다시 확인하기</button></div>' + fine;   // 로그인 서버 일시 장애(2026-12-07): 로그인 버튼 대신 다시 확인
    // 모바일 검토(2026-12-08): 로그인 전에는 눌러야 할 로그인 버튼이 상품표 아래로 밀려 첫 화면에 안 보였다 → 안내·로그인 버튼을 먼저, 상품·가격표는 그 아래
    else if (!logged) body = '<p class="pw-note"><b>3초 로그인</b>하면 바로 이어서 구매할 수 있어요. 구매한 내용은 계정에 저장돼 다른 기기에서도 다시 볼 수 있어요.</p>' +
      (canLogin ? '<div class="pw-login">' + loginBtn('kakao') + loginBtn('google') + (d.configured.naver ? loginBtn('naver') : '<button type="button" class="pw-btn" disabled title="준비 중">네이버(준비 중)</button>') + '</div>' +
        (lastLogin() ? '<p class="pw-fine">구매한 계정과 <b>같은 방법</b>으로 로그인해야 구매한 주제가 열려요. 이 기기에서는 지난번에 <b>' + LN[lastLogin()] + '</b>로 로그인했어요.</p>' : '') : '<p class="pw-note">로그인을 준비하고 있습니다.</p>') + '<p class="pw-k pw-plist">가격</p>' + list(false) + fine;
    else body = list(true) + (d.keys && d.keys.portone && d.keys.portone.testChannel ? '<p class="pw-hint">' + (d.admin ? '관리자 시험 결제' : '결제 시험 운영 중') + ': <b>' + esc(d.keys.portone.testChannel) + ' 테스트 채널</b>로 결제돼요. 실제로 청구되지 않고 매입 전에 자동 취소돼요.</p>' : '') + fine +
      '<p class="pw-save">구매한 사주의 출생 정보(생년월일·시각·성별)는 내 계정에 저장돼 <b>마이페이지·다른 기기에서도 바로 열려요</b> <small>(구매 내역에서 언제든 삭제)</small></p>' +
      // 2026-12-07: 이 기기의 '지난번 로그인 방법'이 아니라 서버가 확인한 지금 계정의 로그인 방법을 보여 준다. 이메일이 없으면 괄호를 빼고
      '<p class="pw-buyer">' + (LN[d.member.provider] ? '<b>' + LN[d.member.provider] + ' 계정</b>' : '<b>지금 로그인한 계정</b>') + (d.member.email ? '(' + esc(d.member.email) + ')' : '') + '으로 구매됩니다.</p><div id="pw-hint"></div>' +
      '<p class="pw-fine"><a href="/report/my/" target="_blank" rel="noopener">내 구매 내역</a> · <button type="button" class="pw-link" data-pw-logout>로그아웃</button></p>';
    var el = document.createElement('div'); el.id = 'pw-sheet'; el.className = 'pw-sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '구매 안내');
    el.innerHTML = '<div class="pw-card"><button type="button" class="pw-x" data-pw-close aria-label="닫기">×</button>' + teaser(c, lk, worldName, opts.who) + body + '</div>';
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('[data-pw-close]')) { close(); if (opts.onClose) opts.onClose(); return; }
      var lg = e.target.closest('[data-pw-login]'); if (lg) { login(lg.dataset.pwLogin); return; }
      // 결제는 됐는데 확인이 끝나지 않은 버튼: 다시 사지 않고 그 주문만 다시 확인한다(두 번 결제 막기, 2026-12-07)
      var cf = e.target.closest('[data-pw-confirm]'); if (cf) { cf.disabled = true; cf.textContent = '확인 중…'; confirmPortone(cf.getAttribute('data-pw-confirm')).then(function (x) { if (!(x && x.ok && x.j && x.j.ok) && cf.isConnected) { cf.disabled = false; cf.textContent = '결제 다시 확인하기'; } }, function () { if (cf.isConnected) { cf.disabled = false; cf.textContent = '결제 다시 확인하기'; } toast('결제 확인 중 연결이 끊겼습니다. 새로고침하면 다시 확인합니다.'); }); return; }
      var by = e.target.closest('[data-pw-buy]'); if (by) { buy(by.dataset.pwBuy, opts.who, by); return; }
      if (e.target.closest('[data-pw-logout]')) { logout(); return; }
      // 다시 확인: 서버가 잠근 표시를 풀고 다시 요청한다. 여전히 잠겨 있으면 서버 답에 따라 이 창이 다시 뜬다
      var rc = e.target.closest('[data-pw-recheck]'); if (rc) { rc.disabled = true; rc.textContent = '확인 중…'; close(); refresh().then(function () { c.readingLocked = null; if (R.FullReading && R.FullReading.unlock) R.FullReading.unlock([c.id], c.id); }); }
    });
    document.body.appendChild(el); track('paywall_view', { world: lk.world, chapter: c.id, logged: logged });
    if (logged && products.length && canPay) loginHint(el.querySelector('#pw-hint'));
    var first = el.querySelector('.pw-btn:not([disabled])'); if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }   // 2026-12-08: 모바일에서 초점 때문에 창이 맨 아래로 내려가 위의 다음 장 안내가 가려지지 않게
    return true;
  }

  // 로그인 방법 헷갈림 막기: 이 기기에서 마지막으로 쓴 방법 표시, 구매 내역이 없으면 같은 이메일의 다른 가입 계정 안내
  var LN = { kakao: '카카오', google: '구글', naver: '네이버' };
  function lastLogin() { var v = ls('mt_last_login'); return LN[v] ? v : ''; }
  function loginBtn(p) { return '<button type="button" class="pw-btn pw-' + p + '" data-pw-login="' + p + '">' + LN[p] + '로 시작하기' + (lastLogin() === p ? '<small class="pw-last">지난번에 쓴 방법</small>' : '') + '</button>'; }
  function loginHint(box) {
    if (!box) return;
    fetch('/api/account/logins', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.hasPurchases || !box.isConnected) return;
        if (d.suggest && d.linked.indexOf(d.suggest.provider) < 0) box.innerHTML = '<p class="pw-hint"><b>' + LN[d.suggest.provider] + '로 가입한 계정' + (d.suggest.hasPurchases ? '에 구매 내역이 있어요.' : '이 있어요.') + '</b> 같은 분이라면 <a href="/report/my/" target="_blank" rel="noopener">내 구매 내역</a>에서 두 계정을 합칠 수 있어요.</p>';
        else box.innerHTML = '<p class="pw-hint">전에 산 주제가 안 보이나요? 다른 방법(카카오·구글·네이버)으로 산 적이 있다면 그 방법으로 로그인하거나 <a href="/report/my/" target="_blank" rel="noopener">내 구매 내역</a>에서 계정을 연결하세요.</p>';
      }).catch(function () { });
  }
  function login(provider) {
    track('login_start', { provider: provider });
    try { root.localStorage.setItem('mt_last_login', provider); } catch (e) { }
    saveResume();
    // 네이버는 Supabase 기본 로그인이 아니라 서버가 처리한다(functions/_naver-login.js): 돌아오면 ?naver_login=1 로 세션을 받아 간다
    // 네이버, 그리고 서버 구글 로그인이 켜져 있으면 구글도 우리 서버가 처리(돌아오면 ?naver_login=1 / ?google_login=1 로 세션을 받아 간다)
    if (provider === 'naver' || (provider === 'google' && P.info && P.info.configured && P.info.configured.googleServer)) { root.location.href = '/api/auth/' + provider + '/start?next=' + encodeURIComponent(root.location.pathname + root.location.search + root.location.hash); return; }
    sbClient().then(function (sb) { return sb.auth.signInWithOAuth({ provider: provider, options: { redirectTo: root.location.href } }); })
      .catch(function () { dropResume(); alert('로그인을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.'); });
  }
  // 로그아웃: 서버 요청이 실패해도(연결 끊김 등) 이 기기의 로그인은 지운다. 예전에는 실패를 조용히 넘겨 로그인 상태로 남았다(2026-12-07)
  function clearLocalSession() { try { for (var i = root.localStorage.length - 1; i >= 0; i--) { var k = root.localStorage.key(i); if (/^sb-.+-auth-token(-code-verifier)?$/.test(k)) root.localStorage.removeItem(k); } } catch (e) { } }
  function logout() {
    var done = function () { P.token = ''; close(); refresh(); };
    sbClient().then(function (sb) { return sb.auth.signOut(); }).then(function (r) { if (r && r.error) throw r.error; done(); })
      .catch(function () { clearLocalSession(); done(); toast('서버에 로그아웃을 알리지 못했지만 이 기기의 로그인은 지웠어요.'); });
  }
  // 로그인 안내 창(결제는 접수됐는데 로그인이 풀린 경우 등): 로그인 버튼만 있는 작은 창. 같은 페이지에서 한 번만 띄운다
  function loginSheet(note) {
    if (P.loginAsked) return; P.loginAsked = true;
    var d = P.info || {}, canLogin = d.configured && d.configured.login;
    if (!canLogin || !document.body) { toast(note); return; }
    close();
    var el = document.createElement('div'); el.id = 'pw-sheet'; el.className = 'pw-sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '로그인 안내');
    el.innerHTML = '<div class="pw-card"><button type="button" class="pw-x" data-pw-close aria-label="닫기">×</button><p class="pw-k">로그인</p><h3>' + esc(note) + '</h3>' +
      '<div class="pw-login">' + loginBtn('kakao') + loginBtn('google') + (d.configured.naver ? loginBtn('naver') : '') + '</div>' +
      '<p class="pw-fine">다시 결제하지 마세요. 로그인하면 이 결제를 다시 확인해 바로 열어 드려요. 계속 안 되면 <a href="/report/my/" target="_blank" rel="noopener">내 구매 내역</a>에서 확인하거나 문의해 주세요.</p></div>';
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('[data-pw-close]')) { close(); return; }
      var lg = e.target.closest('[data-pw-login]'); if (lg) login(lg.dataset.pwLogin);
    });
    document.body.appendChild(el);
  }

  // ── 결제 방법 고르기 + 구매자 정보(서버 /api/commerce/access 의 keys.portone.channels).
  //    채널이 둘 이상이면(예: 이니시스 '신용·체크카드' / KPN '카드·간편결제') 손님이 고른다. 마지막 선택은 이 브라우저(mt_pay_channel)에 기억.
  //    고른 채널이 구매자 정보를 요구하면(이니시스: 이름·휴대폰·이메일) 같은 창에서 받아 결제창(포트원 → 결제사)에만 넘긴다. 우리 서버에는 보내지 않는다.
  //    '이 기기에 기억'을 고르면 구매자 정보를 이 브라우저(localStorage mt_buyer)에만 남겨 다음 구매 때 채운다.
  var BUYER_KEY = 'mt_buyer', CH_KEY = 'mt_pay_channel';
  function payChannels() {
    var k = P.info && P.info.keys && P.info.keys.portone; if (!k) return [];
    if (k.channels && k.channels.length) return k.channels;
    return [{ id: 'main', label: '카드 결제', sub: '', channelKey: k.channelKey, buyer: k.buyer || [] }];   // 예전 서버 응답
  }
  function cleanPhone(v) { var x = String(v || '').replace(/[^0-9]/g, ''); return /^01[016789]\d{7,8}$/.test(x) ? x.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3') : ''; }
  function cleanMail(v) { v = String(v || '').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 120 && !/@users\.mantrafortune\.com$/i.test(v) ? v : ''; }
  // 반환 Promise<{ channel, buyer|null }>. 고를 것도 적을 것도 없으면 창 없이 바로 넘어간다
  // 2026-12-08 모바일 결제 검토: 무엇을 얼마에 사는지(prod) 이 창에도 보이고, 결제 버튼에 금액을 적는다
  //   쿠폰(2026-12-08): 상품 가격이 서버 설정의 최소 가격(P.info.coupon.minPrice) 이상이면 '쿠폰 코드' 칸을 보인다. [적용] 은 서버 미리보기(/api/commerce/coupon),
  //   쿠폰 칸은 상품·금액 줄 바로 아래(결제 방법 위): 작은 휴대폰에서 결제 방법 아래에 두면 고정 결제 버튼에 가려 안 보였다(2026-12-08).
  //   실제 금액은 주문 만들 때 서버가 다시 정한다. 무료 쿠폰이면 결제 방법·구매자 정보 없이 '무료로 열기' → 반환 { coupon, free: true }
  // 후기 쿠폰(2026-12-11): localStorage mt_review_coupon = { code, product_id, ends_at } (report/v2/chapter-review.js·report/hub/hub-me.js 가 남긴다)
  function reviewCouponFor(pid) {
    try { var c = JSON.parse(ls('mt_review_coupon') || 'null'); if (!c || !c.code || c.used) return null; if (c.ends_at && Date.parse(c.ends_at) <= Date.now()) return null; return !c.product_id || c.product_id === pid ? String(c.code) : null; } catch (e) { return null; }
  }
  function askPay(chs, prod) {
    var last = ls(CH_KEY), pick0 = chs.filter(function (c) { return c.id === last; })[0] || chs[0];
    var cpOn = !!(prod && P.info && P.info.coupon && prod.price >= (P.info.coupon.minPrice || 0));
    if (chs.length < 2 && !(pick0.buyer && pick0.buyer.length) && !cpOn) return Promise.resolve({ channel: pick0, buyer: null });
    return new Promise(function (resolve, reject) {
      var saved = {}; try { saved = JSON.parse(ls(BUYER_KEY) || '{}') || {}; } catch (e) { saved = {}; }
      var mail = saved.email || cleanMail(P.info.member && P.info.member.email);
      var el = document.createElement('div'); el.id = 'pw-buyer-sheet'; el.className = 'pw-sheet pw-top'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '결제 방법');
      el.innerHTML = '<form class="pw-card pw-bform" novalidate><button type="button" class="pw-x" data-pw-bx aria-label="닫기">×</button><p class="pw-k">결제</p><h3>' + (chs.length > 1 ? '결제 방법을 골라 주세요' : '결제에 필요한 정보를 적어 주세요') + '</h3>' +
        (prod && prod.price ? '<p class="pw-what"><span>' + esc(prod.name || '') + '</span><b>' + won(prod.price) + '</b></p>' : '') +
        (cpOn ? '<div class="pw-coupon"><label class="pw-cplab" for="pw-cpin">쿠폰 코드 <small>(있을 때만)</small></label><div class="pw-cprow"><input id="pw-cpin" name="coupon" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="예: NEWYEAR50"><button type="button" class="pw-capply" data-pw-capply>적용</button></div><p class="pw-cmsg" aria-live="polite"></p></div>' : '') +
        (chs.length > 1 ? '<div class="pw-chs" role="radiogroup">' + chs.map(function (c) { return '<label class="pw-ch"><input type="radio" name="ch" value="' + esc(c.id) + '"' + (c === pick0 ? ' checked' : '') + '><span><b>' + esc(c.label) + '</b>' + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</span></label>'; }).join('') + '</div>' : '') +
        '<div class="pw-binfo"><p class="pw-sub">결제사(<span data-pg></span>)가 결제 확인·영수증·결제 문의에 씁니다. 우리 서버에는 저장하지 않아요.</p>' +
        '<label data-f="fullName">이름<input name="fullName" autocomplete="name" enterkeyhint="next" maxlength="30" value="' + esc(saved.fullName || '') + '"></label>' +
        '<label data-f="phoneNumber">휴대폰 번호<input name="phoneNumber" type="tel" inputmode="numeric" autocomplete="tel" enterkeyhint="next" maxlength="13" placeholder="010-0000-0000" value="' + esc(saved.phoneNumber || '') + '"></label>' +
        '<label data-f="email">이메일<input name="email" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="120" value="' + esc(mail) + '"></label>' +
        '<label class="pw-save"><input type="checkbox" name="remember"' + (saved.fullName ? ' checked' : '') + '> <span>이 기기에 기억하기 <small>(이 브라우저에만 남아요)</small></span></label>' +
        '<p class="pw-fine">입력한 정보는 결제대행사(포트원·<span data-pg></span>)로 전달됩니다. <a href="/report/legal/privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p></div>' +
        '<div class="pw-bfoot"><p class="pw-berr" role="alert"></p><button type="submit" class="pw-btn pw-buy pw-bgo">' + (prod && prod.price ? won(prod.price) + ' 결제하기' : '결제 계속') + '</button></div></form>';
      var f = el.querySelector('form'), err = el.querySelector('.pw-berr'), info = el.querySelector('.pw-binfo');
      var cp = null, cpBusy = false, cpIn = el.querySelector('#pw-cpin'), cpMsg = el.querySelector('.pw-cmsg'), go = el.querySelector('.pw-bgo'), chBox = el.querySelector('.pw-chs'), h3 = el.querySelector('h3'), h3t = h3 ? h3.textContent : '';
      var cpView = function () {
        var free = !!(cp && cp.free);
        if (chBox) chBox.hidden = free;
        if (h3) h3.textContent = free ? '쿠폰으로 바로 열어요' : h3t;
        go.textContent = free ? '무료로 열기' : cp ? won(cp.amount) + ' 결제하기' : prod && prod.price ? won(prod.price) + ' 결제하기' : '결제 계속';   // 모바일 결제 검토(2026-12-08): 버튼에 금액
        if (cpMsg) { cpMsg.className = 'pw-cmsg' + (cp ? ' ok' : ''); if (cp) cpMsg.textContent = free ? '무료 쿠폰이에요. 결제 없이 바로 열려요.' : won(cp.list) + ' → ' + won(cp.amount) + ' (' + won(cp.discount) + ' 할인)'; }
        sync();
      };
      var applyCoupon = function () {
        var code = String(cpIn.value || '').toUpperCase().replace(/\s+/g, '');
        if (!code) { cp = null; cpMsg.textContent = ''; cpView(); return Promise.resolve(false); }
        if (cpBusy) return Promise.resolve(false); cpBusy = true; cpMsg.className = 'pw-cmsg'; cpMsg.textContent = '확인하는 중…';
        return fetch('/api/commerce/coupon', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: JSON.stringify({ code: code, productId: prod.id }) })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (j) { cpBusy = false; if (j && j.ok) { cp = { code: j.code, amount: j.amount, discount: j.discount, list: j.list, free: !!j.free }; cpView(); return true; } cp = null; cpView(); cpMsg.className = 'pw-cmsg bad'; cpMsg.textContent = (j && j.message) || (j && j.error === 'login-required' ? '로그인한 뒤 쿠폰을 쓸 수 있어요.' : '쿠폰을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'); return false; })
          .catch(function () { cpBusy = false; cp = null; cpView(); cpMsg.className = 'pw-cmsg bad'; cpMsg.textContent = '쿠폰을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'; return false; });
      };
      if (cpIn) {
        cpIn.addEventListener('input', function () { if (cp) { cp = null; cpMsg.textContent = ''; cpView(); } });
        cpIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } });
        el.querySelector('[data-pw-capply]').addEventListener('click', function () { applyCoupon(); });
        // 후기 쿠폰(2026-12-11): 후기 상자·마이페이지가 이 기기에 남긴 '내 쿠폰'이 이 상품용이면 칸에 채우고 바로 적용한다
        var rc = reviewCouponFor(prod && prod.id); if (rc && !cpIn.value) { cpIn.value = rc; applyCoupon(); }
      }
      var cur = function () { var r = f.querySelector('input[name=ch]:checked'); return r ? chs.filter(function (c) { return c.id === r.value; })[0] || pick0 : pick0; };
      var sync = function () {
        var c = cur(), need = cp && cp.free ? [] : c.buyer || [];
        info.hidden = !need.length; err.textContent = '';
        Array.prototype.forEach.call(info.querySelectorAll('[data-f]'), function (l) { var on = need.indexOf(l.dataset.f) >= 0; l.hidden = !on; l.querySelector('input').required = on; });
        Array.prototype.forEach.call(info.querySelectorAll('[data-pg]'), function (x) { x.textContent = c.sub || c.label; });
      };
      var done = function () { if (el.parentNode) el.parentNode.removeChild(el); };
      var cancel = function () { done(); reject(new Error('user-cancel')); };
      // 2026-12-04: 바깥(어두운 배경)을 누르거나 입력 칸에서 끌다 바깥에서 놓아도 닫히던 것을 막는다(적던 결제 정보가 사라져 결제 흐름이 끊김). 닫기는 × 와 Esc 로만
      el.addEventListener('click', function (e) { if (e.target.closest('[data-pw-bx]')) cancel(); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') return cancel();
        // 모바일 키보드 '다음'(Enter): 보이는 다음 입력 칸으로 옮긴다. 마지막 칸에서만 결제로 넘어간다(2026-12-08)
        if (e.key !== 'Enter' || !e.target.closest || !e.target.closest('.pw-binfo') || e.target.type === 'checkbox') return;
        var ins = Array.prototype.slice.call(info.querySelectorAll('label:not([hidden]) input:not([type=checkbox])')), k = ins.indexOf(e.target);
        if (k >= 0 && k < ins.length - 1) { e.preventDefault(); ins[k + 1].focus(); }
      });
      f.addEventListener('change', function (e) { if (e.target.name === 'ch') sync(); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (cpIn && !cp && String(cpIn.value || '').trim()) { applyCoupon().then(function (ok) { if (ok) { err.textContent = ''; } }); err.textContent = '쿠폰을 확인했어요. 금액을 보고 한 번 더 눌러 주세요.'; return; }
        var coupon = cp ? cp.code : null;
        if (cp && cp.free) { done(); resolve({ channel: null, buyer: null, coupon: coupon, free: true }); return; }
        var c = cur(), need = c.buyer || [], want = function (x) { return need.indexOf(x) >= 0; };
        try { root.localStorage.setItem(CH_KEY, c.id); } catch (x) { }
        if (!need.length) { done(); resolve({ channel: c, buyer: null, coupon: coupon }); return; }
        var name = String(f.elements.fullName.value || '').replace(/\s+/g, ' ').trim();
        var tel = want('phoneNumber') ? cleanPhone(f.elements.phoneNumber.value) : '', em = want('email') ? cleanMail(f.elements.email.value) : '';
        var bad = want('fullName') && name.length < 2 ? ['fullName', '이름을 2글자 이상 적어 주세요'] : want('phoneNumber') && !tel ? ['phoneNumber', '휴대폰 번호를 확인해 주세요(예: 010-1234-5678)'] : want('email') && !em ? ['email', '이메일 주소를 확인해 주세요'] : null;
        if (bad) { err.textContent = bad[1]; f.elements[bad[0]].focus(); return; }
        var b = {}; if (want('fullName')) b.fullName = name; if (tel) b.phoneNumber = tel; if (em) b.email = em;
        try { if (f.elements.remember.checked) root.localStorage.setItem(BUYER_KEY, JSON.stringify(b)); else root.localStorage.removeItem(BUYER_KEY); } catch (x) { }
        done(); resolve({ channel: c, buyer: b, coupon: coupon });
      });
      document.body.appendChild(el); sync();
      var first = chs.length > 1 ? f.querySelector('input[name=ch]:checked') : Array.prototype.filter.call(f.querySelectorAll('input[required]'), function (i) { return !i.value; })[0] || f.querySelector('.pw-bgo'); if (first) first.focus();
    });
  }

  function buy(productId, who, btn) {
    var label = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '결제 준비 중…'; }
    var d = P.info; track('purchase_start', { product: productId });
    var pay = null, prod = [].concat((d && d.products) || [], (d && d.annual) || [], (d && d.passes) || [], (d && d.compat) || [], (d && d.consult) || []).filter(function (p) { return p.id === productId; })[0] || null;
    return (d && d.keys && d.keys.provider === 'portone' ? askPay(payChannels(), prod).then(function (x) { pay = x; }) : Promise.resolve()).then(function () { return fetch('/api/commerce/order', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: JSON.stringify({ productId: productId, coupon: (pay && pay.coupon) || undefined, sd: safeSd(P.sd), label: who || null, birth: (function () { try { var v = P.resume && P.resume(); return v && v.inp || null; } catch (e) { return null; } })(), consult: P.extra ? P.extra() : undefined }) }); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var er = new Error(j.error === 'coupon' && j.message || j.error || 'order'); if (j.error === 'coupon') er.coupon = true; throw er; } return j; }); })
      .then(function (o) {
        try { root.sessionStorage.setItem('mt_ga_ord', JSON.stringify({ id: o.orderId, v: +o.amount || 0, p: productId, n: o.orderName || '' })); } catch (e) { }   // 결제창 다녀온 뒤 GA4 구매 금액용
        if (o.free) { track('coupon_free', { product: productId }); return finishPurchase({ ok: true, status: 200, j: { ok: true, worlds: o.worlds } }, o.orderId); }   // 무료 쿠폰: 서버가 이미 열었다
        if (o.provider === 'portone' || (!o.provider && d.keys.provider === 'portone')) return payPortone(o, pay);
        return (root.TossPayments ? Promise.resolve() : script(TOSS_SDK)).then(function () {
          var back = root.location.origin + root.location.pathname;
          var keep = new URLSearchParams(root.location.search); PAY_KEYS.forEach(function (k) { keep.delete(k); });
          keep.set('pay', 'success'); var ok = back + '?' + keep.toString() + root.location.hash; keep.set('pay', 'fail'); var no = back + '?' + keep.toString() + root.location.hash;
          var pay = root.TossPayments(d.keys.tossClientKey).payment({ customerKey: o.customerKey });
          saveResume();
          return pay.requestPayment({ method: 'CARD', amount: { currency: 'KRW', value: o.amount }, orderId: o.orderId, orderName: o.orderName, successUrl: ok, failUrl: no, card: { flowMode: 'DEFAULT' } });
        });
      })
      // PC 결제창이 끝난 뒤(확인 결과 x): 성공이 아니면 '결제 준비 중…'에 멈추지 않게 버튼을 되살린다(2026-12-07).
      //   확인이 끝나지 않은 결제(처리 중·서버 오류·로그인 풀림·연결 끊김)는 다시 사지 않게 '결제 다시 확인하기' 버튼으로 바꾼다
      .then(function (x) {
        if (!btn || !x || (x.ok && x.j && x.j.ok) || !btn.isConnected) return x;
        btn.disabled = false;
        if (x.unsettled && x.oid) { btn.removeAttribute('data-pw-buy'); btn.setAttribute('data-pw-confirm', x.oid); btn.textContent = '결제 다시 확인하기'; }
        else btn.textContent = label || '다시 시도';
        return x;
      })
      .catch(function (e) {
        dropResume();   // 결제창을 닫았거나 실패: 페이지를 떠나지 않았으므로 저장한 이어 읽기 값을 지운다
        // 결제 방법 창을 손님이 닫은 것은 실패가 아니다: 원래 버튼 글자로 되돌린다(2026-12-08)
        if (btn) { btn.disabled = false; btn.textContent = e && (e.code === 'USER_CANCEL' || e.message === 'user-cancel') && label ? label : '다시 시도'; }
        // 로그인이 풀렸다(서버 401): 토큰을 지우고 잠금 정보를 다시 받아 같은 창을 로그인 버튼으로 다시 그린다(2026-12-07)
        if (e && e.coupon) { alert(e.message); return; }   // 쿠폰 문제(그사이 수량 소진 등): 이유만 알리고 다시 고르게
        if (e && e.message === 'login-required') { P.token = ''; toast('로그인이 풀렸습니다. 다시 로그인해 주세요.'); refresh().then(function () { if (P.current) show(P.current, P.lastOpts); }); return; }
        var m = { 'slot-taken': '방금 다른 분이 예약한 시간이에요. 다른 시간을 골라 주세요.', 'consult-closed': '지금은 상담 예약을 받지 않아요.', 'agree-required': '상담 기록·녹음 안내에 동의해 주세요.', 'phone-required': '전화번호를 확인해 주세요.', 'extend-closed': '지금은 연장할 수 없어요.', 'next-booked': '바로 뒤에 다른 예약이 있어 연장할 수 없어요.', 'already-owned': '이미 구매한 상품입니다.', 'not-configured': '결제를 준비하고 있습니다.', 'auth-unavailable': '로그인 확인이 잠시 늦어지고 있어요. 잠시 후 다시 시도해 주세요.' }[e && e.message];
        if (e && (e.code === 'USER_CANCEL' || e.message === 'user-cancel')) return;
        // 포트원 SDK 가 결제창을 열기 전에 거절하면(잘못된 값 등) 그 이유를 그대로 보여 준다: 문의받을 때 원인을 바로 알 수 있게
        var why = e && (e.portone || (e.code && e.message)) ? '결제가 완료되지 않았습니다: ' + e.message : '';
        if (!m && !why && e && e.message && !/^[a-z-]+$/.test(e.message)) why = '결제를 시작하지 못했습니다: ' + String(e.message).slice(0, 120);
        alert(m || why || '결제를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        if (root.console) console.warn('[paywall] 결제 시작 실패', e);
      });
  }

  // 포트원 결제창: PC 는 같은 페이지에서 창이 떴다가 결과를 돌려주고, 모바일은 redirectUrl 로 페이지를 옮겼다가 돌아온다(handleReturn).
  // 결제 id 는 서버 주문번호를 그대로 쓴다. 서버가 포트원에 결제를 다시 조회해 금액을 확인한 뒤에만 권한을 준다.
  function payPortone(o, pay) {
    var k = P.info.keys.portone || {}, buyer = pay && pay.buyer, chKey = pay && pay.channel && pay.channel.channelKey || k.channelKey;
    return (root.PortOne ? Promise.resolve() : script(PORTONE_SDK)).then(function () {
      var u = new URL(root.location.href); PAY_KEYS.forEach(function (x) { u.searchParams.delete(x); }); u.searchParams.set('pay', 'portone');
      var cust = { customerId: o.customerKey }; if (P.info.member && P.info.member.email) cust.email = P.info.member.email;
      if (buyer) { if (buyer.fullName) cust.fullName = buyer.fullName; if (buyer.phoneNumber) cust.phoneNumber = buyer.phoneNumber; if (buyer.email) cust.email = buyer.email; }   // 결제사 필수 구매자 정보(이니시스)
      saveResume();
      return root.PortOne.requestPayment({ storeId: k.storeId, channelKey: chKey, paymentId: o.orderId, orderName: o.orderName, totalAmount: o.amount, currency: 'KRW', payMethod: pay && pay.channel && pay.channel.payMethod === 'TRANSFER' ? 'TRANSFER' : 'CARD', redirectUrl: u.toString(), customer: cust });
    }).then(function (res) {
      if (!res) return;   // 모바일: 이미 다른 페이지로 이동 중 — 이어 읽기 값은 돌아왔을 때 써야 하므로 지우지 않는다(2026-11-24)
      dropResume();   // 여기까지 오면 PC 결제창: 페이지를 떠나지 않았다
      if (res.code != null) { var e = new Error(/취소/.test(res.message || '') ? 'user-cancel' : (res.message || res.code)); e.portone = true; throw e; }
      // 결제창은 끝났고 돈은 나갔을 수 있다: 확인 요청이 끊겨도 '결제를 시작하지 못했습니다'로 다시 사게 하지 않고, 다음에 다시 확인한다
      return confirmPortone(o.orderId).catch(function () { pendingPay(o.orderId); toast('결제 확인 중 연결이 끊겼습니다. 새로고침하면 다시 확인합니다.'); return { ok: false, unsettled: true, oid: o.orderId, j: {} }; });
    });
  }
  // 확인이 끝나지 않은 결제(처리 중·서버 오류·연결 끊김): 이 탭에 주문번호를 남겨 다음에 열 때 다시 확인한다
  var PENDING_KEY = 'mt_pay_pending';
  function pendingPay(oid) { try { if (oid) root.sessionStorage.setItem(PENDING_KEY, oid); else root.sessionStorage.removeItem(PENDING_KEY); } catch (e) { } }
  // 서버 확인: 결제사 승인이 막 끝나 '처리 중'이면 잠깐 기다렸다 두 번 더 묻는다
  function confirmPortone(paymentId, tries) {
    tries = tries || 0;
    return fetch('/api/commerce/confirm', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: JSON.stringify({ paymentId: paymentId }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (x) {
        if ((x.status === 202 || x.status === 502) && tries < 2) return new Promise(function (ok) { setTimeout(ok, 2000); }).then(function () { return confirmPortone(paymentId, tries + 1); });
        return finishPurchase(x, paymentId);
      });
  }
  // 서버 확인 실패 코드 → 손님이 읽을 말(2026-12-07: 예전에는 'payment-failed' 같은 코드를 그대로 보여 줬다)
  var CONFIRM_ERR = {
    'payment-failed': '결제가 승인되지 않았어요. 카드사·결제 수단을 확인한 뒤 다시 시도해 주세요.',
    'payment-not-found': '결제 기록을 아직 찾지 못했어요. 잠시 후 다시 확인해 주세요.',
    'amount-mismatch': '결제 금액이 주문과 달라 결제를 자동 취소했어요. 다시 시도해 주세요.',
    'unknown-order': '지금 로그인한 계정의 주문이 아니에요. 결제할 때 쓴 계정으로 로그인했는지 확인해 주세요.',
    'order-failed': '이미 실패했거나 시간이 지나 정리된 주문이에요. 다시 구매해 주세요.',
    'order-canceled': '이미 환불(취소)된 주문이에요.',
    'order-partial_canceled': '일부 환불된 주문이에요. 문의해 주세요.',
    'bad-payload': '결제 정보가 올바르지 않아요. 다시 시도해 주세요.',
    'not-configured': '결제를 준비하고 있어요. 잠시 후 다시 시도해 주세요.',
    'login-required': '로그인이 풀렸어요. 결제할 때 쓴 계정으로 다시 로그인해 주세요.',
  };
  function finishPurchase(x, oid, opts) {
    opts = opts || {};
    var ok = !!(x.ok && x.j && x.j.ok), j = x.j || {};
    // 로그인이 풀린 채 결제창에서 돌아옴(401): 결제는 접수됐을 수 있다 → 실패로 지우지 않고 남겨 두고, 로그인하면 다시 확인한다(2026-12-07).
    //   토스는 주소의 결제 값으로 다시 승인하므로(opts.keepUrl) 주문번호를 따로 남기지 않는다
    var needLogin = !ok && x.status === 401;
    var unsettled = !ok && (x.status === 202 || x.status >= 500 || needLogin);   // 아직 답이 정해지지 않음: 다음에 다시 확인
    pendingPay(unsettled && !opts.keepUrl ? oid : null);
    x.unsettled = unsettled; x.oid = oid;
    var ref = oid ? ' (주문번호 ' + oid + ')' : '';
    if (ok) { track('purchase_done', (function () { var g = { order: oid }; try { var s = JSON.parse(root.sessionStorage.getItem('mt_ga_ord') || 'null'); if (s && s.id === oid) { g.value = s.v; g.product = s.p; g.item = s.n; } } catch (e) { } return g; })()); toast(P.doneMsg || '구매가 완료되었습니다. 이어서 읽어 보세요.'); }
    else if (needLogin) loginSheet('결제는 접수됐어요. 구매한 계정으로 로그인하면 바로 열려요');
    else toast(j.error === 'grant-failed' ? '결제는 되었지만 열람 권한 기록이 늦어지고 있습니다. 새로고침하면 다시 확인하고, 계속 안 되면 문의해 주세요' + ref + '.'
      : unsettled ? '결제를 확인하고 있습니다. 잠시 후 새로고침하면 다시 확인합니다.' + ref
      : '결제를 확인하지 못했어요. ' + (CONFIRM_ERR[j.error] || (j.message && !/^[a-z0-9_-]+$/i.test(j.message) ? String(j.message).slice(0, 120) : '잠시 후 다시 시도하거나 문의해 주세요.')) + ref);
    return refresh().then(function () { if (ok) { close(); if (P.onPurchased) { try { P.onPurchased(); } catch (e) { } } } }).then(function () { return x; });
  }
  // 남은 결제(mt_pay_pending) 다시 확인: 보통 열기·로그인 직후 공용. 동시에 두 번 묻지 않는다
  function recheckPending() {
    if (P.pendP) return P.pendP;
    var pend = ''; try { pend = root.sessionStorage.getItem(PENDING_KEY) || ''; } catch (e) { }
    if (!pend) return Promise.resolve(null);
    P.pendP = confirmPortone(pend).catch(function () { return null; }).then(function (x) { P.pendP = null; return x; });
    return P.pendP;
  }

  // 결제창에서 돌아왔을 때: 성공이면 서버 승인 → 잠금 정보 다시 받기. 주소의 결제 값은 바로 지운다.
  function handleReturn() {
    var u = new URL(root.location.href), st = u.searchParams.get('pay');
    var pk =u.searchParams.get('paymentKey'), oid = u.searchParams.get('orderId'), amt = u.searchParams.get('amount'), msg = u.searchParams.get('message');
    // 주소의 결제 값은 서버가 확실한 답을 준 뒤에 지운다(연결이 끊기면 남겨 두어 새로고침으로 다시 승인할 수 있게)
    var clearUrl = function () { PAY_KEYS.forEach(function (k) { u.searchParams.delete(k); }); try { root.history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch (e) { } };
    var getToken = function () { return (P.loading || Promise.resolve()).then(function () { return P.token ? null : sbClient().then(function (sb) { return sb.auth.getSession(); }).then(function (r) { P.token = r && r.data && r.data.session && r.data.session.access_token || ''; }).catch(function () { }); }); };
    if (!st) {   // 결제 값이 없는 보통 열기: 지난번에 확인이 끝나지 않은 결제가 있으면 다시 확인한다(2026-11-24)
      var pend = ''; try { pend = root.sessionStorage.getItem(PENDING_KEY) || ''; } catch (e) { }
      return pend ? getToken().then(recheckPending).catch(function () { }) : Promise.resolve(null);
    }
    if (st === 'portone') {   // 포트원 모바일 복귀: ?pay=portone&paymentId=…(&code=…&message=… 이면 실패·취소)
      var pid = u.searchParams.get('paymentId'), code = u.searchParams.get('code');
      if (!pid || code) { clearUrl(); if (code && !/취소/.test(msg || '')) toast('결제가 완료되지 않았습니다: ' + (msg || code)); return Promise.resolve(null); }
      // 답이 정해진 뒤에만 주소의 결제 값을 지운다: 처리 중(202)·서버 오류(5xx)면 남겨 두어 새로고침으로 다시 확인
      return getToken().then(function () { return confirmPortone(pid); }).then(function (x) { if (!x || !(x.status === 202 || x.status >= 500) || (x.ok && x.j && x.j.ok)) clearUrl(); }).catch(function () { pendingPay(pid); toast('결제 확인 중 연결이 끊겼습니다. 새로고침하면 다시 확인합니다.'); });
    }
    if (st !== 'success' || !pk || !oid) { clearUrl(); if (st === 'fail' && msg) toast('결제가 완료되지 않았습니다: ' + msg); return Promise.resolve(null); }
    return getToken()
      .then(function () { return fetch('/api/commerce/confirm', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers()), body: JSON.stringify({ paymentKey: pk, orderId: oid, amount: +amt }) }); })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      // 구매가 끝나면 열려 있던 잠금 창을 닫고, 사려던 장으로 이어 간다(viewer 가 onPurchased 를 넘긴다)
      // 로그인이 풀린 채 돌아왔으면(401) 주소의 결제 값을 남겨 둔다: 로그인하고 이 주소로 돌아오면 다시 승인한다(2026-12-07)
      .then(function (x) { if (x.status !== 401) clearUrl(); return finishPurchase(x, oid, { keepUrl: x.status === 401 }); }).catch(function () { toast('결제 확인 중 연결이 끊겼습니다. 새로고침하면 다시 확인합니다.'); });
  }
  // 네이버 로그인에서 돌아온 페이지: 서버가 잠깐 맡아 둔 세션을 받아 Supabase 로그인 상태로 만든다(쿠키 열쇠, 한 번만)
  // 서버 로그인(네이버·구글)에서 돌아온 페이지: 서버가 잠깐 맡아 둔 세션을 받아 Supabase 로그인 상태로 만든다(쿠키 열쇠, 한 번만)
  function handleServerLogin(provider) {
    var param = provider + '_login', name = provider === 'google' ? '구글' : '네이버';
    var u = new URL(root.location.href), v = u.searchParams.get(param); if (!v) return Promise.resolve();
    var clean = function () { u.searchParams.delete(param); try { root.history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch (e) { } };
    if (v !== '1') { clean(); if (v === 'fail') toast(name + ' 로그인을 마치지 못했습니다. 다시 시도해 주세요.'); return Promise.resolve(); }
    var claim = function (n) { return fetch('/api/auth/' + provider + '/claim', { method: 'POST', credentials: 'same-origin' }).then(function (r) { if (r.ok) return r.json(); if (n < 2) return new Promise(function (ok) { setTimeout(ok, 700); }).then(function () { return claim(n + 1); }); return null; }); };
    return claim(0).then(function (s) {
      clean();
      if (!s || !s.access_token) { toast(name + ' 로그인을 마치지 못했습니다. 다시 시도해 주세요.'); return; }
      return sbClient().then(function (sb) { return sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }); })
        .then(function () { P.token = s.access_token; track('login_done', { provider: provider }); return refresh(); });
    }).catch(function () { clean(); });
  }
  function handleNaver() { return handleServerLogin('naver').then(function () { return handleServerLogin('google'); }); }
  function toast(t) { if (R.toast) { R.toast(t, 5000); return; } var el = document.createElement('div'); el.className = 'pw-toast'; el.textContent = t; document.body.appendChild(el); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 5000); }

  (function css() {
    var s = document.createElement('style');
    s.textContent = '.pw-sheet{position:fixed;inset:0;z-index:9999;background:rgba(6,8,16,.62);display:flex;align-items:flex-end;justify-content:center;padding:16px 16px max(16px,env(safe-area-inset-bottom))}@media(min-width:640px){.pw-sheet{align-items:center}}' +
      '.pw-card{position:relative;width:min(440px,100%);max-height:88vh;max-height:88dvh;overflow:auto;overscroll-behavior:contain;background:#141826;color:#F3EEDF;border:1px solid rgba(213,185,127,.35);border-radius:18px;padding:22px 20px 18px;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:inherit}' +
      '.pw-k.pw-plist{margin:16px 0 4px}.pw-hook{margin:0 0 12px;color:#E8B4A0;font-size:.95rem;line-height:1.6}.pw-next{margin:0 0 14px;padding:10px 12px;border:1px solid rgba(213,185,127,.28);border-radius:10px;background:rgba(213,185,127,.06)}.pw-next b{display:block;color:#D5B97F;font-size:.8rem;margin-bottom:4px}.pw-next ul{margin:0;padding-left:18px;color:#E9E4D8;font-size:.9rem;line-height:1.65}.pw-next small{display:block;margin-top:4px;color:#9E988A;font-size:.78rem}' + '.pw-card h3{margin:4px 0 6px;font-size:1.12rem;line-height:1.45}.pw-k{margin:0;color:#D5B97F;font-size:.8rem;font-weight:700;letter-spacing:.04em}.pw-sub{margin:0 0 12px;color:#B9B3A4;font-size:.86rem}' +
      '.pw-x{position:absolute;top:4px;right:4px;width:44px;height:44px;display:grid;place-items:center;padding:0;border:0;background:none;color:#B9B3A4;font-size:1.6rem;cursor:pointer;line-height:1}.pw-note{color:#DCD5C4;font-size:.9rem;line-height:1.6}' +
      '.pw-login{display:grid;gap:8px;margin-top:10px}.pw-btn{border:0;border-radius:12px;padding:12px 14px;font:inherit;font-weight:700;cursor:pointer;background:#2A3047;color:#F3EEDF}.pw-btn[disabled]{opacity:.45;cursor:default}' +
      '.pw-kakao{background:#FEE500;color:#191600}.pw-naver{background:#03C75A;color:#fff}.pw-google{background:#fff;color:#1f1f1f}.pw-buy{background:#C8442F;color:#fff;white-space:nowrap}' +
      '.pw-list{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}.pw-list li{display:flex;gap:10px;align-items:center;justify-content:space-between;background:rgba(255,255,255,.05);border-radius:12px;padding:10px 12px}.pw-list small{display:block;color:#B9B3A4;font-size:.76rem}' +
      '.pw-list li.pw-bundle{flex-wrap:wrap;border:1px solid rgba(213,185,127,.35)}.pw-list li.pw-bundle>div{flex:1 1 100%}.pw-list li.pw-bundle>:last-child:not(div){margin-left:auto}.pw-inc{display:grid;gap:2px;margin:6px 0 0;color:#DCD5C4;font-size:.78rem}.pw-inc span{display:flex;justify-content:space-between;gap:12px}.pw-inc em{font-style:normal;color:#B9B3A4;white-space:nowrap}' +
      '.pw-cmp{padding-top:6px;border-top:1px dashed rgba(213,185,127,.25)}.pw-cmp span:last-child,.pw-cmp span:last-child em{color:#F3EEDF;font-weight:700}.pw-gain{display:block;margin-top:2px;color:#D5B97F;font-size:.8rem;font-weight:700}' +
      '.pw-save{display:flex;gap:8px;align-items:flex-start;margin:10px 0 0;color:#DCD5C4;font-size:.8rem;line-height:1.45;cursor:pointer}.pw-save input{margin-top:3px}.pw-save small{color:#8F8A7E}' +
      '.pw-last{display:block;font-size:.72rem;font-weight:500;opacity:.8;margin-top:2px}.pw-buyer{margin:10px 0 0;color:#DCD5C4;font-size:.84rem}.pw-hint{margin:8px 0 0;padding:8px 10px;border:1px solid rgba(213,185,127,.4);border-radius:10px;color:#DCD5C4;font-size:.8rem;line-height:1.5}.pw-hint a{color:#D5B97F}' +
      '.pw-own{color:#7FD1A8;font-weight:700;font-size:.86rem}.pw-price{color:#F3EEDF;font-weight:700;white-space:nowrap}.pw-fine{margin:10px 0 0;color:#8F8A7E;font-size:.74rem;line-height:1.5}.pw-fine a,.pw-link{color:#D5B97F;background:none;border:0;padding:0;font:inherit;cursor:pointer;text-decoration:underline}.pw-fine a,.pw-fine .pw-link{display:inline-block;padding:12px 2px;margin:-12px 0}' +
      '.pw-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;background:#141826;color:#F3EEDF;border-radius:12px;padding:12px 16px;box-shadow:0 8px 24px rgba(0,0,0,.4);max-width:90vw;font-size:.9rem}' +
      '.xp-lock{margin-left:6px;font-size:.8em;opacity:.8}' +
      '.pw-sheet.pw-top{z-index:10001}.pw-bform label:not(.pw-save):not(.pw-ch){display:grid;gap:5px;margin:10px 0 0;color:#DCD5C4;font-size:.84rem;font-weight:600}' +
      '.pw-bform input:not([type=checkbox]):not([type=radio]){width:100%;box-sizing:border-box;border:1px solid rgba(213,185,127,.35);border-radius:10px;padding:11px 12px;background:#0E1220;color:#F3EEDF;font:inherit;font-size:16px}' +
      '.pw-bform input:focus{outline:2px solid #D5B97F;outline-offset:1px}.pw-chs{display:grid;gap:8px;margin:12px 0 4px}.pw-ch{display:flex;gap:10px;align-items:center;padding:12px;margin:0;color:#F3EEDF;font-weight:400;border:1px solid rgba(213,185,127,.35);border-radius:12px;cursor:pointer}.pw-ch:has(input:checked){border-color:#D5B97F;background:rgba(213,185,127,.08)}.pw-ch span{display:grid;gap:2px}.pw-ch input{margin:0;width:18px;height:18px;flex:none;accent-color:#D5B97F}.pw-ch small{color:#8F8A7E;font-size:.76rem}.pw-binfo[hidden],.pw-bform label[hidden]{display:none}.pw-berr{min-height:1.2em;margin:8px 0 0;color:#FF8A78;font-size:.82rem}.pw-bgo{width:100%;margin-top:4px}.pw-chs[hidden]{display:none}' +
      // 2026-12-08 모바일 결제 검토: 안내 문장 p.pw-save 가 체크 칸용 flex 로 세 칸으로 쪼개지던 것, 결제 창 위를 덮던 열람 워터마크(이제 leak-guard 에서 뺌),
      //   이니시스 입력 칸 때문에 화면 아래로 밀리던 결제 버튼(창 아래에 붙임), 결제 방법 창의 상품·금액 줄
      'p.pw-save{display:block}' +
      '.pw-bform.pw-card{padding-bottom:0}.pw-bfoot{position:sticky;bottom:0;z-index:1;margin:6px -20px 0;padding:6px 20px 18px;background:linear-gradient(rgba(20,24,38,0),#141826 12px)}.pw-bfoot .pw-berr{margin-top:0}' +
      '.pw-what{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin:8px 0 2px;padding:10px 12px;border-radius:12px;background:rgba(213,185,127,.08);color:#DCD5C4;font-size:.86rem}.pw-what b{color:#F3EEDF;white-space:nowrap}' +
      '.pw-coupon{margin:12px 0 4px}.pw-bform .pw-coupon>label.pw-cplab{display:block;margin:0 0 6px;color:#F3EEDF;font-size:.88rem}.pw-bform .pw-coupon small{display:inline;color:#8F8A7E;font-weight:400}.pw-cprow{display:flex;gap:8px}.pw-cprow input{flex:1;min-width:0;text-transform:uppercase;letter-spacing:.04em}' +
      '.pw-capply{flex:none;min-width:64px;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #D5B97F;background:transparent;color:#D5B97F;font:inherit;cursor:pointer}.pw-cmsg{min-height:1.2em;margin:6px 0 0;font-size:.82rem;color:#8F8A7E}.pw-cmsg.ok{color:#9FD8A8}.pw-cmsg.bad{color:#FF8A78}' +
      // 2026-12-11 '한지 봉투와 낙관' 겉모양(사용자 "AI가 만든 티가 난다"): 위 규칙은 그대로 두고 .pw-sheet 안에서만 덮어쓴다(동작·문구·버튼 위치는 그대로).
      //   닥종이 결 바탕·안쪽 붉은 가는 테, 상품은 장부 줄(위 굵은 먹선·아래 가는 선), 구매·결제 버튼은 붉은 사각 인장(안쪽 흰 테), 쿠폰 칸은 절취선, 제목·값은 명조
      '.pw-sheet{background:rgba(10,8,6,.74)}' +
      '.pw-sheet .pw-card{background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.85 .35%27 numOctaves=%273%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix values=%270 0 0 0 .35 0 0 0 0 .3 0 0 0 0 .22 0 0 0 .1 0%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E"),#EAE3D2;color:#24201B;border:1px solid rgba(36,32,27,.35);border-radius:3px;padding:28px 24px 20px;box-shadow:inset 0 0 0 5px #EAE3D2,inset 0 0 0 6px rgba(163,48,42,.38),0 28px 70px rgba(0,0,0,.6)}' +
      '.pw-sheet .pw-k{color:#A3302A;font-size:.8rem;font-weight:600;letter-spacing:0}.pw-sheet .pw-x{color:#4F473D}' +
      '.pw-sheet .pw-card h3{margin:6px 0 12px;font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-weight:600;font-size:1.34rem;line-height:1.42;letter-spacing:-.01em;color:#1C1915;padding-right:28px}' +
      '.pw-sheet .pw-hook{padding-left:12px;border-left:2px solid #A3302A;color:#4F473D;font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-size:.98rem;line-height:1.75}' +
      '.pw-sheet .pw-sub,.pw-sheet .pw-note{color:#4F473D}.pw-sheet .pw-note b{color:#1C1915}' +
      '.pw-sheet .pw-next{padding:12px 0 2px;border:0;border-top:1px dashed rgba(36,32,27,.32);border-radius:0;background:none}.pw-sheet .pw-next b{color:#5A5046;font-weight:600}.pw-sheet .pw-next ul{color:#24201B;font-family:"Noto Serif KR","Nanum Myeongjo",serif}.pw-sheet .pw-next small{color:#5A5046}' +
      '.pw-sheet .pw-list{gap:0;margin-top:6px;border-top:1.5px solid #24201B}.pw-sheet .pw-list li{padding:14px 2px;border-radius:0;border-bottom:1px solid rgba(36,32,27,.2);background:none}.pw-sheet .pw-list li>div>b{font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-weight:600;font-size:1.04rem;color:#1C1915}.pw-sheet .pw-list small{color:#5A5046}' +
      '.pw-sheet .pw-list li.pw-bundle{padding-left:12px;border:0;border-left:3px solid #A3302A;border-bottom:1px solid rgba(36,32,27,.2)}.pw-sheet .pw-inc{color:#4F473D}.pw-sheet .pw-inc em{color:#5A5046}.pw-sheet .pw-cmp{border-top-color:rgba(36,32,27,.28)}.pw-sheet .pw-cmp span:last-child,.pw-sheet .pw-cmp span:last-child em{color:#1C1915}.pw-sheet .pw-gain{color:#A3302A}' +
      '.pw-sheet .pw-btn{border-radius:3px;background:#DED5C0;color:#24201B;box-shadow:inset 0 0 0 1px rgba(36,32,27,.28)}' +
      '.pw-sheet .pw-buy{padding:12px 16px;background:#A3302A;color:#F7EEE1;font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-weight:700;letter-spacing:.02em;box-shadow:inset 0 0 0 2px #A3302A,inset 0 0 0 3px rgba(247,238,225,.6)}.pw-sheet .pw-buy:hover:not([disabled]){background:#8C2822;box-shadow:inset 0 0 0 2px #8C2822,inset 0 0 0 3px rgba(247,238,225,.6)}' +
      '.pw-sheet .pw-btn:focus-visible,.pw-sheet .pw-capply:focus-visible,.pw-sheet .pw-x:focus-visible{outline:2px solid #24201B;outline-offset:2px}' +
      '.pw-sheet .pw-kakao{background:#FEE500;color:#191600;box-shadow:none}.pw-sheet .pw-naver{background:#03C75A;color:#fff;box-shadow:none}.pw-sheet .pw-google{background:#fff;color:#1f1f1f}' +
      '.pw-sheet .pw-own{color:#2F6B57}.pw-sheet .pw-price{color:#1C1915;font-family:"Noto Serif KR","Nanum Myeongjo",serif}' +
      '.pw-sheet .pw-fine{color:#5A5046}.pw-sheet .pw-fine a,.pw-sheet .pw-link{color:#8C2822}.pw-sheet .pw-save,.pw-sheet .pw-buyer{color:#4F473D}.pw-sheet .pw-save b,.pw-sheet .pw-buyer b{color:#1C1915}.pw-sheet .pw-save small{color:#5A5046}.pw-sheet .pw-save input{accent-color:#A3302A}' +
      '.pw-sheet .pw-hint{border:1px dashed rgba(163,48,42,.5);border-radius:2px;background:rgba(255,255,255,.28);color:#4F473D}.pw-sheet .pw-hint b{color:#1C1915}.pw-sheet .pw-hint a{color:#8C2822}' +
      '.pw-sheet .pw-what{margin:14px 0 2px;padding:12px 2px;border-radius:0;border-top:1.5px solid #24201B;border-bottom:1px solid rgba(36,32,27,.2);background:none;color:#4F473D;font-size:.92rem}.pw-sheet .pw-what b{color:#1C1915;font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-size:1.18rem}' +
      '.pw-sheet .pw-bform label:not(.pw-save):not(.pw-ch){color:#4F473D}.pw-sheet .pw-bform input:not([type=checkbox]):not([type=radio]){border:0;border-bottom:1.5px solid rgba(36,32,27,.5);border-radius:2px 2px 0 0;background:rgba(255,255,255,.45);color:#1C1915}.pw-sheet .pw-bform input::placeholder{color:#9C9283}.pw-sheet .pw-bform input:focus{outline:2px solid #A3302A;outline-offset:1px}' +
      '.pw-sheet .pw-ch{border:1px solid rgba(36,32,27,.24);border-radius:3px;background:rgba(255,255,255,.2);color:#24201B}.pw-sheet .pw-ch:has(input:checked){border-color:#A3302A;background:rgba(163,48,42,.06);box-shadow:inset 3px 0 0 #A3302A}.pw-sheet .pw-ch small{color:#5A5046}.pw-sheet .pw-ch input{accent-color:#A3302A}' +
      '.pw-sheet .pw-coupon{position:relative;margin:20px 0 6px;padding-top:16px}.pw-sheet .pw-coupon::after{content:"";position:absolute;top:0;left:24px;right:0;border-top:1px dashed rgba(36,32,27,.42)}.pw-sheet .pw-coupon::before{content:"\\2702\\FE0E";position:absolute;top:-.76em;left:0;color:#5A5046;font-size:.95rem;line-height:1.5}' +
      '.pw-sheet .pw-bform .pw-coupon>label.pw-cplab{color:#24201B}.pw-sheet .pw-bform .pw-coupon small{color:#5A5046}.pw-sheet .pw-capply{border-radius:3px;border-color:#A3302A;color:#A3302A;font-weight:700}' +
      '.pw-sheet .pw-cmsg{color:#5A5046}.pw-sheet .pw-cmsg.ok{color:#2F6B57}.pw-sheet .pw-cmsg.bad,.pw-sheet .pw-berr{color:#A3302A}' +
      '.pw-sheet .pw-bform.pw-card{padding-bottom:0}.pw-sheet .pw-bfoot{margin:6px -17px 0;padding:8px 17px 20px;background:linear-gradient(rgba(234,227,210,0),#EAE3D2 14px)}';
    document.head.appendChild(s);
  })();

  R.Paywall = {
    TOPIC_WORLD: TOPIC_WORLD,
    // viewer 가 사주 데이터와 장 목록 읽는 함수를 넘긴다
    init: function (sd, opts) { P.sd = sd; opts = opts || {}; if (opts.chapters) P.chapters = opts.chapters; if (opts.onChange) P.onChange = opts.onChange; if (opts.resume) P.resume = opts.resume; if (opts.onPurchased) P.onPurchased = opts.onPurchased; if (opts.extra) P.extra = opts.extra; if (opts.doneMsg) P.doneMsg = opts.doneMsg; return (P.early || Promise.resolve()).then(refresh).then(handleNaver).then(handleReturn); },
    refresh: refresh, headers: headers, chapters: function () { return P.chapters() || []; }, lockOf: lockOf, lockedIndex: lockedIndex, show: show, close: close, info: function () { return P.info; },
    // 신년운세 화면(report/newyear/)처럼 세계 장이 없는 화면이 같은 로그인·결제 흐름을 쓰도록 꺼내 둔다(기존 무빙툰 동작은 그대로)
    login: login, logout: logout, buy: buy, toast: toast, hookOf: hookOf,
    _state: P,
  };
  // 결제창에서 돌아온 페이지: 사주 입력·계산을 기다리지 않고 바로 서버 승인을 시작한다(토스는 승인이 늦으면 결제를 자동 취소한다).
  if (/[?&]pay=(success|fail|portone)/.test(root.location.search || '')) P.early = refresh().then(handleReturn).catch(function () { });
})(typeof window !== 'undefined' ? window : globalThis);
