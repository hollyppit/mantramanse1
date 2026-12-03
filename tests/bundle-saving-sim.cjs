// 묶음 가격 비교(표시 전용) 검증: node tests/bundle-saving-sim.cjs
// 1) report/v2/bundle-saving.js 의 비교 규칙(같은 조건으로 따로 살 수 있을 때만, 상품 데이터로 계산)
// 2) 화면이 받는 가격(/api/commerce/access) = 결제 요청 금액(/api/commerce/order amount) = 관리자 상품표(KV commerce:products)
//    가짜 KV·가짜 Supabase 로 실제 서버 함수를 실행한다. 네트워크 호출 0.
const path = require('path'), url = require('url');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
const BS = require('../report/v2/bundle-saving.js');

// 운영 상품표와 같은 값(2026-12-03 관리자가 바꾼 뒤 KV commerce:products 다시 확인). 운영 가격이 바뀌면 이 표와 아래 기대값만 고친다
const TABLE = { w1: 29800, w2: 8900, w7: 8900, w3: 8900, bundle: 39800, tj2027: 7800 };
const NAMES = { w1: '종합풀이', w2: '재물운 심화', w7: '커리어운 심화', w3: '인연운 심화', bundle: '전체 열기', tj2027: '2027 정미년 토정비결 신년운세' };
const WS = ['w1', 'w2', 'w3', 'w7'];
const forSale = (over = {}) => [
  { id: 'bundle', name: NAMES.bundle, kind: 'bundle', price: TABLE.bundle, worlds: WS.slice(), owned: false },
  ...['w1', 'w2', 'w7', 'w3'].map(id => ({ id, name: NAMES[id], kind: 'world', price: TABLE[id], worlds: [id], owned: false })),
].map(p => Object.assign(p, over[p.id] || {}));

// ── 1) 비교 규칙
let s = BS.bundleSaving(forSale());
ok(s && s.sum === 56500 && s.price === 39800 && s.save === 16700, '합계 56,500 · 패키지 39,800 · 절약 16,700');
ok(s && s.text === '개별 구매 대비 16,700원 절약', '혜택 문구 정확히: ' + (s && s.text));
ok(s && s.items.map(x => x.name).join('|') === '종합풀이|재물운 심화|커리어운 심화|인연운 심화', '포함 주제 4개(상품표 순서)');
ok(!/할인|특별가|기간 ?한정|정상가|%/.test(JSON.stringify(s)), '행사 표현 없음');
s = BS.bundleSaving(forSale({ w1: { price: 33000 }, bundle: { price: 50000 } }));
ok(s && s.sum === 59700 && s.save === 9700 && s.text === '개별 구매 대비 9,700원 절약', '가격이 바뀌면 합계·절약액도 데이터로 다시 계산');
ok(BS.bundleSaving(forSale({ w2: { owned: true } })) === null, '이미 산 주제가 있으면 비교 숨김(같은 조건 아님)');
ok(BS.bundleSaving(forSale({ bundle: { owned: true } })) === null, '묶음을 이미 샀으면 비교 숨김');
ok(BS.bundleSaving(forSale().filter(p => p.id !== 'w7')) === null, '따로 팔지 않는 주제가 있으면 비교 숨김');
ok(BS.bundleSaving(forSale({ w3: { price: 0 } })) === null, '가격 0(판매 안 함) 주제가 있으면 비교 숨김');
ok(BS.bundleSaving(forSale({ bundle: { price: 56500 } })) === null, '절약액 0 이하면 비교 숨김');
ok(BS.bundleSaving(forSale().filter(p => p.kind !== 'bundle')) === null, '묶음이 없으면 null');
ok(BS.bundleSaving(null) === null && BS.bundleSaving([]) === null, '빈 목록 안전');
ok(BS.bundleNames(forSale(), forSale()[0]).length === 4, '구성 이름(비교 없을 때도)');

// ── 2) 화면 가격 = 결제 요청 금액 = 관리자 상품표
(async () => {
  const imp = p => import(url.pathToFileURL(path.join(__dirname, '..', p)).href);
  const access = await imp('functions/api/commerce/access.js'), order = await imp('functions/api/commerce/order.js');
  const store = new Map();
  store.set('commerce:products', JSON.stringify({ products: Object.keys(TABLE).map(id => ({ id, name: NAMES[id], price: TABLE[id], active: true })) }));
  store.set('worlds:config', JSON.stringify({ worlds: [...WS.map(id => ({ id, access: 'paid' })), { id: 'w8', access: 'free', enabled: false }] }));
  const KV = { async get(k, t) { const v = store.has(k) ? store.get(k) : null; return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { store.set(k, v); }, async delete(k) { store.delete(k); }, async list() { return { keys: [] }; } };
  const orders = [];
  global.fetch = async (u, init = {}) => {
    u = String(u); const res = (d, st = 200) => new Response(d == null ? null : JSON.stringify(d), { status: st });
    if (u.includes('/auth/v1/user')) return (init.headers.authorization || '') === 'Bearer tok-a' ? res({ id: '00000000-0000-0000-0000-00000000000a', email: 'a@x.test' }) : res({}, 401);
    if (u.includes('/rest/v1/commerce_orders')) { if ((init.method || 'GET') === 'POST') { orders.push(JSON.parse(init.body)); return res(null, 201); } return res([]); }
    if (u.includes('/rest/v1/')) return res([]);
    return res({}, 404);
  };
  const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 'store', PORTONE_CHANNEL_KEY: 'ch', PORTONE_API_SECRET: 'sec', PORTONE_PG: 'inicis' };
  const sd = { pillars: { year: { hanja: '甲子' }, month: { hanja: '乙丑' }, day: { hanja: '丙寅' }, hour: { hanja: '丁卯' } }, gender: 'M' };
  const req = (p, body) => new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': 'tok-a' }, body: JSON.stringify(body) });
  const d = await (await access.onRequestPost({ request: req('/api/commerce/access', { sd }), env })).json();
  const shown = [...(d.products || []), ...(d.annual || [])];
  ok(shown.length === 6, '판매 상품 6개가 화면으로 감: ' + shown.map(p => p.id).join(','));
  for (const p of shown) {
    ok(p.price === TABLE[p.id], `화면 가격 = 관리자 설정: ${p.id} ${p.price}`);
    const r = await order.onRequestPost({ request: req('/api/commerce/order', { productId: p.id, sd, amount: 1 }), env });
    const o = await r.json();
    ok(r.status === 200 && o.amount === p.price && orders[orders.length - 1].amount === p.price, `결제 요청 금액 = 화면 가격: ${p.id} ${o.amount}`);
  }
  const sv = BS.bundleSaving(d.products);
  ok(sv && sv.sum === 56500 && sv.save === 16700 && sv.text === '개별 구매 대비 16,700원 절약', '서버 응답으로 계산한 비교 문구');
  if (fails.length) { console.log('FAIL ' + fails.length + '\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('bundle-saving-sim: 모두 통과');
})().catch(e => { console.error(e); process.exit(1); });
