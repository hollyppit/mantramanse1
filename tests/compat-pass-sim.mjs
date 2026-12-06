// 궁합 보기 10회 이용권(cp10) 주문·결제 정보 검사:  node tests/compat-pass-sim.mjs
//   - 이용권 주문은 사주(sd) 없이 회원이면 만들 수 있고, saju_key 는 'compat-pass', 이미 산 적 있어도 다시 살 수 있다(회차 이용권).
//   - 결제 정보(access)에는 구매 창 목록(products)이 아닌 passes 로만 나온다. 묶음(전체 열기) 세계에 들어가지 않는다.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(root, p)).href);
const C = await imp('functions/_commerce.js'), order = await imp('functions/api/commerce/order.js'), access = await imp('functions/api/commerce/access.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const orders = [], store = new Map();
const KV = { async get(k, t) { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { store.set(k, String(v)); }, async delete(k) { store.delete(k); }, async list() { return { keys: [] }; } };
store.set('worlds:config', JSON.stringify({ worlds: [{ id: 'w1', access: 'paid' }, { id: 'w3', access: 'paid' }] }));
global.fetch = async (u, init = {}) => {
  u = String(u); const m = (init.method || 'GET').toUpperCase(), res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
  if (u.includes('/auth/v1/user')) return (init.headers.authorization || '').endsWith('tok-a') ? res({ id: '00000000-0000-0000-0000-00000000000a', email: 'a@x.test' }) : res({}, 401);
  if (u.includes('/rest/v1/commerce_orders') && m === 'POST') { orders.push(JSON.parse(init.body)); return res(null, 201); }
  if (u.includes('/rest/v1/kv')) return res([]);
  if (u.includes('/rest/v1/')) return res([]);
  throw new Error('unexpected ' + u);
};
const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 's', PORTONE_CHANNEL_KEY: 'c', PORTONE_API_SECRET: 'x' };
const post = (mod, body, h = {}) => mod.onRequestPost({ env, request: new Request('http://x/', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) }), waitUntil: () => { } });

const p = C.DEFAULT_PRODUCTS.find(x => x.id === 'cp10');
ok(p && p.kind === 'pass' && p.price === 1900 && p.worlds[0] === 'cp10', '이용권 상품 기본값 오류');
let r = await post(order, { productId: 'cp10' }); ok(r.status === 401, '비회원 이용권 주문이 막히지 않음 ' + r.status);
const A = { 'x-member-token': 'tok-a' };
r = await post(order, { productId: 'cp10' }, A); let d = await r.json();
ok(r.status === 200 && d.amount === 1900 && d.worlds.join() === 'cp10', '이용권 주문 실패 ' + r.status + JSON.stringify(d));
ok(orders[0] && orders[0].saju_key === C.PASS_KEY && orders[0].birth === null && orders[0].saju_label === null, '이용권 주문 저장 값 오류');
r = await post(order, { productId: 'cp10' }, A); ok(r.status === 200 && orders.length === 2, '이용권을 다시 살 수 없음');
r = await access.onRequestPost({ env, request: new Request('http://x/', { method: 'POST', headers: { 'content-type': 'application/json', ...A }, body: '{}' }) }); d = await r.json();
ok(Array.isArray(d.passes) && d.passes.length === 1 && d.passes[0].price === 1900, '결제 정보에 이용권이 없음 ' + JSON.stringify(d.passes));
ok(!(d.products || []).some(x => x.id === 'cp10'), '이용권이 세계 구매 창 목록에 섞임');
const bundle = C.DEFAULT_PRODUCTS.find(x => x.id === 'bundle');
ok(!(await C.productWorlds(env, bundle)).includes('cp10'), '묶음에 이용권이 들어감');
if (fails.length) { console.error('실패 ' + fails.length + '건\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✓ compat-pass-sim 통과 — 이용권 상품·회원 주문·재구매·결제 정보 분리·묶음 제외');
