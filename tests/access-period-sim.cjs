// 구매 콘텐츠 이용 기간 12개월(이용약관 제6조) 검증: node tests/access-period-sim.cjs
// 가짜 Supabase 로 ownedWorlds·내 구매 내역(mine)을 실행한다. 네트워크 호출 0.
// 보는 것: 받은 지 12개월 안 된 권한만 유효 · 지난 권한은 잠기고 다시 살 수 있음 · 내 구매 내역에 이용 기간 끝 날짜 · 크레딧 상품 없음
const path = require('path'), url = require('url');
const fails = []; let n = 0; const ok = (c, m) => { n++; if (!c) fails.push(m); };
const pwsrc0 = () => require('fs').readFileSync(path.join(__dirname, '..', 'report/v2/paywall.js'), 'utf8');
const imp = p => import(url.pathToFileURL(path.join(__dirname, '..', p)).href);

(async () => {
  const C = await imp('functions/_commerce.js'), mine = await imp('functions/api/commerce/mine.js');
  const U = '00000000-0000-0000-0000-00000000000a', KEY = 'sj_0123456789abcdef0123456789abcdef';
  const now = Date.now(), ago = d => new Date(now - d * 86400000).toISOString();
  const ents = [
    { user_id: U, saju_key: KEY, world: 'w1', granted_at: ago(30), revoked_at: null },     // 한 달 전: 유효
    { user_id: U, saju_key: KEY, world: 'w2', granted_at: ago(400), revoked_at: null },    // 13개월 전: 지남
    { user_id: U, saju_key: KEY, world: 'w3', granted_at: ago(10), revoked_at: ago(5) },   // 환불: 회수
  ];
  const orders = [{ order_id: 'mtaaaaaaaa', user_id: U, saju_key: KEY, product_name: '종합풀이', worlds: ['w1'], amount: 19800, status: 'paid', paid_at: '2026-03-15T03:00:00.000Z', created_at: '2026-03-15T02:59:00.000Z', payment_key: 'portone:mtaaaaaaaa' }];
  const q = (u, k) => { const m = new RegExp('[?&]' + k + '=([^&]+)').exec(u); return m ? decodeURIComponent(m[1]) : null; };
  let lastEntUrl = '';
  global.fetch = async (u, init = {}) => {
    u = String(u); const res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
    if (u.includes('/auth/v1/user')) return res({ id: U, email: 'a@x.test' });
    if (u.includes('/rest/v1/commerce_entitlements')) {
      lastEntUrl = u; let rows = ents.filter(e => e.user_id === U);
      if (q(u, 'revoked_at') === 'is.null') rows = rows.filter(e => !e.revoked_at);
      const g = q(u, 'granted_at'); if (g && g.startsWith('gt.')) rows = rows.filter(e => e.granted_at > g.slice(3));
      return res(rows);
    }
    if (u.includes('/rest/v1/commerce_orders')) return res(orders);
    if (u.includes('/rest/v1/member_sajus')) return res([{ saju_key: KEY, label: '나', birth: { year: 1990, month: 1, day: 1 } }]);
    return res([]);
  };
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon' };

  ok(C.ACCESS_MONTHS === 12, '이용 기간 12개월');
  ok(C.accessUntil('2026-03-15T03:00:00.000Z') === '2027-03-15T03:00:00.000Z', '결제일 + 12개월');
  ok(C.accessSince(Date.parse('2027-03-15T03:00:00.000Z')) === '2026-03-15T03:00:00.000Z', '12개월 전 경계');
  const owned = await C.ownedWorlds(env, U, KEY, now);
  ok(owned.join() === 'w1', '12개월 안 권한만 유효(13개월 지난 것·환불한 것 제외): ' + owned.join());
  ok(/granted_at=gt\./.test(lastEntUrl), '권한 조회에 기간 조건');
  ok(!C.DEFAULT_PRODUCTS.some(p => p.kind === 'credits') && !('CREDIT_PACKS' in C) && !('isCreditOrder' in C), '크레딧 상품·주문 처리 없음');
  ok(C.cleanProducts([{ id: 'cr10', price: 5000 }]).every(p => p.id !== 'cr10'), '관리자가 크레딧 상품을 되살릴 수 없음');
  // 결제사별 구매자 필수 정보(PORTONE_PG): 이니시스면 이름·휴대폰·이메일, 그 밖에는 없음 — 구매 창(paywall.js askBuyer)이 결제 직전에 받는다
  ok(C.buyerFields({ PORTONE_PG: 'inicis' }).join() === 'fullName,phoneNumber,email' && C.buyerFields({ PORTONE_PG: ' INICIS ' }).length === 3, '이니시스: 구매자 이름·휴대폰·이메일');
  ok(C.buyerFields({ PORTONE_PG: 'kpn' }).length === 0 && C.buyerFields({}).length === 0, 'KPN·미설정: 구매자 정보 안 받음');
  const access = await imp('functions/api/commerce/access.js');
  const aenv = { ...env, PORTONE_STORE_ID: 'store-1', PORTONE_CHANNEL_KEY: 'ch-1', PORTONE_API_SECRET: 'sec', PORTONE_PG: 'inicis' };
  const ar = await (await access.onRequestPost({ request: new Request('https://x.test/api/commerce/access', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"sd":null}' }), env: aenv })).json();
  ok(ar.keys.portone.buyer.join() === 'fullName,phoneNumber,email' && !JSON.stringify(ar).includes('sec'), '구매 창 키에 구매자 필수 항목(비밀 값 없음)');
  // 관리자 시험 결제: 관리자 요청에만 시험 채널(이니시스)·구매자 필수 항목, 손님은 운영 채널 그대로
  const tenv = { ...env, PORTONE_STORE_ID: 'store-1', PORTONE_CHANNEL_KEY: 'ch-kpn', PORTONE_API_SECRET: 'sec', PORTONE_TEST_CHANNEL_KEY: 'ch-inicis-test', ADMIN_PASSWORD: 'adminpw-long-enough' };
  const acc = async h => (await (await access.onRequestPost({ request: new Request('https://x.test/api/commerce/access', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: '{"sd":null}' }), env: tenv })).json()).keys.portone;
  const guest = await acc({}), adm = await acc({ authorization: 'Bearer adminpw-long-enough' });
  ok(guest.channelKey === 'ch-kpn' && guest.buyer.length === 0 && !guest.testChannel, '손님: 운영 채널(KPN) 그대로');
  ok(adm.channelKey === 'ch-inicis-test' && adm.testChannel === 'inicis' && adm.buyer.join() === 'fullName,phoneNumber,email', '관리자: 이니시스 테스트 채널·구매자 정보');
  tenv.PORTONE_TEST_FOR_ALL = '1';
  const guestAll = await acc({});
  ok(guestAll.channelKey === 'ch-inicis-test' && guestAll.testChannel === 'inicis' && guestAll.buyer.length === 3, 'PORTONE_TEST_FOR_ALL=1: 손님도 이니시스 테스트 채널');
  ok(guestAll.channels.map(c => c.id + ':' + c.channelKey + ':' + c.buyer.length).join() === 'inicis:ch-inicis-test:3,inicis-transfer:ch-inicis-test:3,kpn:ch-kpn:0' && guestAll.channels[0].label === '신용·체크카드' && guestAll.channels[1].label === '실시간 계좌이체' && guestAll.channels[1].payMethod === 'TRANSFER' && guestAll.channels[1].test === true && guestAll.channels[2].label === '카드·간편결제', '결제 방법 고르기: 이니시스 카드·이니시스 계좌이체(같은 채널)·KPN');
  ok(guest.channels.length === 1 && guest.channels[0].channelKey === 'ch-kpn', '시험 채널 꺼짐: 고를 것 없이 운영 채널 하나');
  ok(/function askPay/.test(pwsrc0()) && /channelKey: chKey/.test(pwsrc0()), '구매 창: 고른 채널 키로 결제창');
  delete tenv.PORTONE_TEST_CHANNEL_KEY;
  ok((await acc({})).channelKey === 'ch-kpn', '시험 채널 키가 없으면 스위치가 켜져 있어도 운영 채널');
  // 운영 채널 두 개(이니시스 실채널 + KPN 실채널): 손님이 고른다, 시험 채널과 같은 결제사 운영 채널은 관리자에게 숨김
  const lenv = { ...env, PORTONE_STORE_ID: 'store-1', PORTONE_CHANNEL_KEY: 'ch-inicis-live', PORTONE_PG: 'inicis', PORTONE_API_SECRET: 'sec', ADMIN_PASSWORD: 'adminpw-long-enough' };
  const lacc = async h => (await (await access.onRequestPost({ request: new Request('https://x.test/api/commerce/access', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: '{"sd":null}' }), env: lenv })).json()).keys.portone;
  ok((await lacc({})).channels.map(c => c.id).join() === 'inicis,inicis-transfer', '둘째 채널 없음: 이니시스 카드·계좌이체');
  lenv.PORTONE_CHANNEL_KEY_2 = 'ch-kpn-live';
  const two = await lacc({});
  ok(two.channels.map(c => c.id + ':' + c.channelKey + ':' + c.buyer.length).join() === 'kpn:ch-kpn-live:0,inicis:ch-inicis-live:3,inicis-transfer:ch-inicis-live:3' && two.channelKey === 'ch-inicis-live' && !two.testChannel, '둘째 채널(KPN 기본): 손님이 고름, KPN 간편결제가 맨 위');
  lenv.PORTONE_TEST_CHANNEL_KEY = 'ch-inicis-test';
  const ladm = await lacc({ authorization: 'Bearer adminpw-long-enough' });
  ok(ladm.channels.map(c => c.channelKey).join() === 'ch-inicis-test,ch-inicis-test,ch-kpn-live', '관리자: 이니시스 시험 채널 + KPN 운영 채널(이니시스 운영은 숨김)');
  ok((await lacc({})).channels.length === 3 && !(await lacc({})).testChannel, '손님: 시험 채널 없이 운영(이니시스 카드·계좌이체·KPN)');
  lenv.PORTONE_PG_2 = 'inicis';
  delete lenv.PORTONE_TEST_CHANNEL_KEY;
  ok((await lacc({})).channels.length === 2, '둘째 채널이 첫째와 같은 결제사면 무시(이니시스 카드·계좌이체만)');
  ok(require('fs').readFileSync(path.join(__dirname, '..', 'report/v2/paywall.js'), 'utf8').includes("payMethod === 'TRANSFER' ? 'TRANSFER' : 'CARD'"), '구매 창: 계좌이체를 고르면 결제창 TRANSFER');
  const pwsrc = require('fs').readFileSync(path.join(__dirname, '..', 'report/v2/paywall.js'), 'utf8');
  ok(/function askPay/.test(pwsrc) && /cust.fullName = buyer.fullName/.test(pwsrc), '구매 창: 결제 직전 구매자 정보 → 결제창에만 전달');

  const r = await mine.onRequestPost({ request: new Request('https://x.test/api/commerce/mine', { method: 'POST', headers: { 'x-member-token': 't', 'content-type': 'application/json' }, body: '{}' }), env });
  const d = await r.json();
  ok(r.status === 200 && d.orders[0].access_until === '2027-03-15T03:00:00.000Z' && !('credits' in d.orders[0]), '내 구매 내역: 이용 기간 끝 날짜');
  ok(/granted_at=gt\./.test(lastEntUrl) && d.sajus.length === 1 && d.sajus[0].worlds.join() === 'w1', '이 사주로 바로 읽기: 기간 안 주제만');

  if (fails.length) { console.error('access-period-sim 실패 ' + fails.length + '/' + n + '\n - ' + fails.join('\n - ')); process.exit(1); }
  console.log('access-period-sim OK: ' + n + '항목');
})().catch(e => { console.error(e); process.exit(1); });
