// 결제·마이페이지 사용자 버그 수정 검사(2026-12-07): node tests/commerce-ux-fixes-sim.cjs
//  서버: 로그인 서버 장애 503 auth-unavailable(401 과 구분) · 주문 ref · 기간 끝난 저장 사주도 내려 줌 · 첫 열람은 가장 오래된 권한 하나만
//  화면(paywall.js): 모바일 복귀 401 은 결제를 남기고 로그인 창 · PC 확인 실패 시 버튼 되살림 · 확인 실패 코드 한국어 · 구매 계정 표시
//  화면(hub-me.js · my/index.html): 진짜 401 만 로그아웃 · 이용권·기간 끝 제외 · ref 짝짓기 · 신년운세 링크 · 세션 만료 · 로그아웃 실패 · 환불 뒤 다시 받기
const fs = require('fs'), path = require('path'), url = require('url'), vm = require('vm'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..');
const imp = p => import(url.pathToFileURL(path.join(ROOT, p)).href);
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

async function server() {
  const C = await imp('functions/_commerce.js'), mine = await imp('functions/api/commerce/mine.js'), confirm = await imp('functions/api/commerce/confirm.js');
  const UID = '00000000-0000-0000-0000-0000000000aa', KEY = 'sj_0123456789abcdef0123456789abcdef', OLD = 'sj_fedcba9876543210fedcba9876543210';
  let authMode = 'ok'; const patches = [];
  const ents = [
    { user_id: UID, saju_key: KEY, world: 'w2', order_id: 'mtolder00001', granted_at: '2026-10-01T00:00:00Z', first_viewed_at: null, revoked_at: null },
    { user_id: UID, saju_key: KEY, world: 'w2', order_id: 'mtbundle0002', granted_at: '2026-11-01T00:00:00Z', first_viewed_at: null, revoked_at: null },
  ];
  global.fetch = async (u, init = {}) => {
    u = String(u); const method = (init.method || 'GET').toUpperCase(), res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
    if (u.includes('/auth/v1/user')) { if (authMode === 'down') return res({ msg: 'upstream' }, 504); if (authMode === 'throw') throw new Error('timeout'); if (authMode === 'bad') return res({ msg: 'bad jwt' }, 401); return res({ id: UID, email: 'a@x.test', app_metadata: { provider: 'kakao' } }); }
    if (u.includes('/rest/v1/commerce_orders')) return res([
      { order_id: 'mtbundle0002', product_id: 'bundle', saju_key: KEY, product_name: '전체 열기', saju_label: '나', worlds: ['w2', 'w7'], amount: 19900, status: 'paid', paid_at: new Date().toISOString(), created_at: new Date().toISOString(), payment_key: 'portone:mtbundle0002' },
      { order_id: 'mtpass000003', product_id: 'cp10', saju_key: 'compat-pass', product_name: '궁합 보기 10회 이용권', saju_label: null, worlds: ['cp10'], amount: 1900, status: 'paid', paid_at: new Date().toISOString(), created_at: new Date().toISOString(), payment_key: 'portone:mtpass000003' },
    ]);
    if (u.includes('/rest/v1/member_sajus')) return res([{ saju_key: KEY, label: '나', birth: { year: 1990, month: 1, day: 2 } }, { saju_key: OLD, label: '지난 사주', birth: { year: 1980, month: 3, day: 4 } }]);
    if (u.includes('/rest/v1/commerce_entitlements')) {
      if (method === 'PATCH') { patches.push(u); return res(null, 204); }
      if (u.includes('select=order_id,first_viewed_at,granted_at')) return res(ents.filter(e => !e.revoked_at).map(e => ({ order_id: e.order_id, first_viewed_at: e.first_viewed_at, granted_at: e.granted_at })));
      if (u.includes('select=saju_key,world')) return res([{ saju_key: KEY, world: 'w2' }, { saju_key: KEY, world: 'w7' }]);
      return res([]);
    }
    if (u.includes('/rest/v1/')) return res([]);
    throw new Error('unexpected fetch ' + u);
  };
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 's', PORTONE_CHANNEL_KEY: 'c', PORTONE_API_SECRET: 'p' };
  const req = (body, tok = 'tok') => new Request('https://x.test/api', { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': tok }, body: JSON.stringify(body || {}) });
  // 7) 로그인 서버 장애는 503 auth-unavailable, 진짜 401 은 401
  for (const mode of ['down', 'throw']) {
    authMode = mode;
    let r = await mine.onRequestPost({ request: req({}), env }); assert.equal(r.status, 503, mode + ': mine 503'); assert.equal((await r.json()).error, 'auth-unavailable');
    r = await confirm.onRequestPost({ request: req({ paymentId: 'mtabcdef123' }), env }); assert.equal(r.status, 503, mode + ': confirm 503(화면은 결제를 남긴다)');
  }
  authMode = 'bad';
  let r = await mine.onRequestPost({ request: req({}), env }); assert.equal(r.status, 401, '잘못된 토큰은 401');
  assert.equal((await C.memberCheck(new Request('https://x.test/'), env)).unavailable, false, '토큰 없음은 장애 아님');
  // 4·6) 기간 끝난 저장 사주도 내려 주고(expired), 주문마다 ref(이용권은 null)
  authMode = 'ok';
  r = await mine.onRequestPost({ request: req({}), env }); const d = await r.json();
  assert.equal(r.status, 200);
  const live = d.sajus.find(s => s.label === '나'), old = d.sajus.find(s => s.label === '지난 사주');
  assert.ok(live && !live.expired && live.worlds.join() === 'w2,w7' && live.ref === KEY.slice(3, 11), '이용 중 사주');
  assert.ok(old && old.expired === true && old.worlds.length === 0 && old.ref === OLD.slice(3, 11), '기간 끝난 사주도 저장 삭제할 수 있게 내려 줌');
  assert.equal(d.orders.find(o => o.order_id === 'mtbundle0002').ref, KEY.slice(3, 11), '주문 ref = 저장 사주 ref');
  assert.equal(d.orders.find(o => o.order_id === 'mtpass000003').ref, null, '이용권 주문 ref 없음');
  assert.ok(!JSON.stringify(d).includes(KEY), '사주 식별값 전체는 내려 보내지 않음');
  // 8) 첫 열람: 가장 오래된 유효 권한 하나만
  await C.markViewed(env, UID, KEY, 'w2');
  assert.equal(patches.length, 1); assert.ok(patches[0].includes('order_id=eq.mtolder00001') && patches[0].includes('first_viewed_at=is.null'), '가장 오래된 권한만 열람 기록: ' + patches[0]);
  ents[0].first_viewed_at = '2026-12-01T00:00:00Z';
  await C.markViewed(env, UID, KEY, 'w2'); assert.equal(patches.length, 1, '이미 연 주제면 다른 주문(묶음)은 건드리지 않음');
}

function store() { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, _m: m }; }
function el() { const e = { style: {}, dataset: {}, attrs: {}, children: [], appendChild(c) { e.children.push(c); return c; }, setAttribute(k, v) { e.attrs[k] = v; }, removeAttribute(k) { delete e.attrs[k]; }, addEventListener() { }, classList: { add() { }, remove() { }, toggle() { } }, querySelector: () => null, querySelectorAll: () => [], remove() { }, isConnected: true, focus() { } }; return e; }
function paywall({ search = '', confirm, info, pending } = {}) {
  const toasts = [], replaced = [], body = el(), ss = store(); if (pending) ss.setItem('mt_pay_pending', pending);
  const loc = new URL('https://x.test/report/v2/' + search + '#/r');
  const win = {
    location: { href: loc.href, search: loc.search, hash: loc.hash, origin: loc.origin, pathname: loc.pathname },
    history: { replaceState: (a, b, u) => { replaced.push(u); win.location.href = 'https://x.test' + u; win.location.search = new URL(win.location.href).search; } },
    sessionStorage: ss, localStorage: store(), console: { warn() { }, log() { } }, alert() { },
    setTimeout: f => { f(); return 0; }, clearTimeout() { }, URL, URLSearchParams, Promise, JSON, Object, Array, String, Number, Error, Date, Math, RegExp,
    fetch: async (u) => {
      if (/\/api\/commerce\/access/.test(u)) return { ok: true, status: 200, json: async () => (info || { configured: { login: true, pay: true }, keys: {}, worlds: {} }) };
      if (/\/api\/commerce\/confirm/.test(u)) { const c = confirm(); return { ok: c.status < 300, status: c.status, json: async () => c.body }; }
      return { ok: true, status: 200, json: async () => ({}) };
    },
    ReportV2: { toast: t => toasts.push(t) },
  };
  win.window = win; win.globalThis = win;
  win.document = { createElement: () => el(), head: el(), body, querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, getElementById: () => null };
  vm.runInContext(read('report/v2/paywall.js').replace(/\(typeof window !== 'undefined' \? window : globalThis\)\s*;?\s*$/, '(window);'), vm.createContext(win));
  return { win, PW: win.ReportV2.Paywall, toasts, replaced, body, ss };
}
const tick = () => new Promise(r => setImmediate(r));

async function ui() {
  const SRC = read('report/v2/paywall.js');
  // 1) 모바일 복귀인데 로그인이 풀림(401): 결제를 남기고, 로그인 창(한국어 안내 + 로그인 버튼), 영어 코드 없음
  let t = paywall({ search: '?pay=portone&paymentId=mtP401', confirm: () => ({ status: 401, body: { error: 'login-required' } }) });
  await t.PW.init({}, {}); await tick();
  assert.equal(t.ss.getItem('mt_pay_pending'), 'mtP401', '401 이면 결제를 남긴다(로그인 뒤 다시 확인)');
  const sheet = t.body.children.find(c => c.id === 'pw-sheet');
  assert.ok(sheet && /결제는 접수됐어요\. 구매한 계정으로 로그인하면 바로 열려요/.test(sheet.innerHTML) && /data-pw-login="kakao"/.test(sheet.innerHTML), '로그인 안내 창');
  assert.ok(!t.toasts.some(x => /login-required/.test(x)), '영어 코드 안 보임');
  assert.equal(t.body.children.filter(c => c.id === 'pw-sheet').length, 1, '로그인 창은 한 번만(다음 확인에서 다시 안 띄움)');
  // 1-2) 남은 결제는 로그인 뒤(다음 열기) 다시 확인해 성공하면 지운다
  t = paywall({ pending: 'mtP401', confirm: () => ({ status: 200, body: { ok: true } }) });
  await t.PW.init({}, {}); await tick();
  assert.equal(t.ss.getItem('mt_pay_pending'), null, '로그인 뒤 다시 확인 성공');
  // 3) 확인 실패 코드는 한국어 + 주문번호
  t = paywall({ search: '?pay=portone&paymentId=mtPfail', confirm: () => ({ status: 400, body: { error: 'payment-failed' } }) });
  await t.PW.init({}, {}); await tick();
  assert.ok(t.toasts.some(x => /결제가 승인되지 않았어요/.test(x) && /주문번호 mtPfail/.test(x)) && !t.toasts.some(x => /payment-failed/.test(x)), '실패 코드 한국어: ' + t.toasts.join(' | '));
  t = paywall({ search: '?pay=portone&paymentId=mtPunk', confirm: () => ({ status: 404, body: { error: 'unknown-order' } }) });
  await t.PW.init({}, {}); await tick();
  assert.ok(t.toasts.some(x => /결제할 때 쓴 계정으로 로그인/.test(x)), 'unknown-order 안내');
  // 2) PC 결제 뒤 확인 실패: 버튼이 '결제 준비 중…'에 멈추지 않는다(코드 순서)
  const buyBody = SRC.slice(SRC.indexOf('function buy('), SRC.indexOf('function payPortone'));
  assert.ok(/var label = btn \? btn\.textContent : ''/.test(buyBody) && /btn\.textContent = label \|\| '다시 시도'/.test(buyBody), '확정 실패면 원래 이름으로 되살림');
  assert.ok(/btn\.setAttribute\('data-pw-confirm', x\.oid\)/.test(buyBody) && /data-pw-confirm/.test(SRC.slice(SRC.indexOf('function show('), SRC.indexOf('function lastLogin'))), '확인 안 끝난 결제는 다시 사지 않고 다시 확인 버튼');
  assert.ok(/return \{ ok: false, unsettled: true, oid: o\.orderId, j: \{\} \}/.test(SRC), 'PC 확인 끊김도 버튼 되살림 정보');
  // 12) 로그인이 풀림(주문 401): 토큰 지우고 다시 받아 로그인 버튼으로 다시 그림
  assert.ok(/e\.message === 'login-required'\) \{ P\.token = ''; .*refresh\(\)\.then\(function \(\) \{ if \(P\.current\) show\(P\.current, P\.lastOpts\); \}\)/.test(buyBody), '로그인 풀림 → 로그인 버튼');
  // 9) 구매 계정: 서버가 확인한 로그인 방법, 이메일 없으면 괄호 없음
  assert.ok(SRC.includes("LN[d.member.provider]") && SRC.includes("(d.member.email ? '(' + esc(d.member.email) + ')' : '')") && !/LN\[lastLogin\(\)\] \? '<b>' \+ LN\[lastLogin\(\)\] \+ ' 계정/.test(SRC), '구매 계정 표시');
  // 13) 로그아웃 실패: 이 기기의 로그인 키를 지우고 알림
  t = paywall({});
  t.win.localStorage.setItem('sb-abc-auth-token', '{}'); t.win.localStorage.setItem('mt_last_login', 'kakao');
  t.PW._state.sb = { auth: { signOut: async () => ({ error: new Error('network') }) } };
  t.PW.logout(); for (let i = 0; i < 4; i++) await tick();
  assert.equal(t.win.localStorage.getItem('sb-abc-auth-token'), null, '로그아웃 실패해도 이 기기 로그인 지움'); assert.equal(t.win.localStorage.getItem('mt_last_login'), 'kakao', '다른 값은 그대로');
  assert.ok(t.toasts.some(x => /이 기기의 로그인은 지웠어요/.test(x)), '로그아웃 실패 알림');

  // hub-me.js
  const ME = read('report/hub/hub-me.js'); new vm.Script(ME);
  assert.ok(/exp \* 1000 <= Date\.now\(\)/.test(ME), '14) 만료된 세션은 로그인 중으로 안 보임');
  assert.ok(/if \(rs\[0\]\.status === 401\) \{ return A\.logout\(\)/.test(ME) && /auth-unavailable/.test(ME) && /data-me="retry">다시 시도/.test(ME), '7) 진짜 401 만 로그아웃, 장애면 다시 시도');
  assert.ok(/Date\.parse\(o\.access_until\) < now/.test(ME) && /isPass\(o\)\) return;/.test(ME), '5) 기간 끝난 주문·이용권 제외');
  assert.ok(/x\.ref === g\.ref/.test(ME) && /!x\.expired/.test(ME), '6) ref 로 짝짓기·기간 끝 사주는 열지 않음');
  assert.ok(/\/report\/newyear\//.test(ME) && /mt_ny_input/.test(ME), '5) 신년운세는 신년운세 화면으로');
  assert.ok(/A\.clearLocal\(\)/.test(ME), '13) 로그아웃 실패 시 이 기기 로그인 지움');
  assert.ok(/이용 기간이 끝난 사주/.test(ME), '4) 기간 끝난 사주 표시');
  // my/index.html
  const MY = read('report/my/index.html');
  assert.ok(MY.includes("'환불은 완료됐어요. 새로고침해 확인해 주세요.'") && /if \(refunded\) return;/.test(MY), '10) 환불 뒤 다시 받기 실패');
  assert.ok(MY.includes('이미 이용권 횟수를 사용해 바로 환불할 수 없습니다'), '11) 이용권 환불 거절 문구');
  assert.ok(/clearLocalSession\(\)/.test(MY) && !MY.includes("sb.auth.signOut().then(function () { loginView(); })"), '13) 로그아웃 실패 처리');
  assert.ok(/s\.expired \? '<span class="chip">이용 기간이 끝난 사주<\/span>'/.test(MY), '4) 기간 끝난 사주 + 저장 삭제');
}

(async () => {
  await server(); await ui();
  console.log('commerce-ux-fixes-sim OK: 로그인 서버 장애 503·주문 ref·기간 끝 사주·첫 열람 하나만·결제 401 남김·버튼 되살림·실패 한국어·구매 계정·로그아웃 실패·마이페이지·구매 내역');
})().catch(e => { console.error(e); process.exit(1); });
