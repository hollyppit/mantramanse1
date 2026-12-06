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
// 이용권 목록·사용 표시(2026-12-07): 산 순서대로 쓰고, 횟수를 낸 이용권 하나만 '사용함'(안 쓴 이용권은 환불 가능하게 남긴다)
{ const calls = [], f0 = global.fetch, UID = '00000000-0000-0000-0000-00000000000a';
  global.fetch = async (u, init = {}) => { u = String(u); calls.push({ u, m: (init.method || 'GET').toUpperCase() });
    if (u.includes('commerce_entitlements?select=order_id,granted_at')) return new Response(JSON.stringify([{ order_id: 'mtbbbbbbbb2', granted_at: '2026-12-03' }, { order_id: 'mtaaaaaaaa1', granted_at: '2026-12-01' }, { order_id: 'mtbbbbbbbb2', granted_at: '2026-12-03' }]), { status: 200 });
    return new Response(null, { status: 204 }); };
  ok((await C.passList(env, UID)).join() === 'mtaaaaaaaa1,mtbbbbbbbb2' && await C.passCount(env, UID) === 2, '이용권 목록은 산 순서·중복 없이');
  calls.length = 0; await C.markPassUsed(env, UID, 'mtaaaaaaaa1');
  const pt = calls.filter(c => c.m === 'PATCH');
  ok(pt.length === 1 && pt[0].u.includes('order_id=eq.mtaaaaaaaa1') && !pt[0].u.includes('mtbbbbbbbb2') && pt[0].u.includes('first_viewed_at=is.null'), '쓴 이용권 하나만 사용함으로 적어야 함 ' + JSON.stringify(pt));
  calls.length = 0; await C.markPassUsed(env, UID, 'n0'); await C.markPassUsed(env, UID, null);
  ok(!calls.length, '주문번호가 아니면 적지 않아야 함');
  global.fetch = f0; }
// 횟수 장부: 기본 3회 먼저, 이용권은 산 순서대로 주문마다 따로. 만료·환불된 이용권은 그 장의 남은 횟수만 사라진다
{ const L = await imp('functions/_love-compat.js'), mem = new Map();
  const kv = { async get(k) { return mem.has(k) ? mem.get(k) : null; }, async put(k, v) { mem.set(k, String(v)); } };
  const use = async ctx => { const s = await L.quotaCheck(kv, ctx); if (!s.ok) return s; return L.quotaCommit(kv, s); };
  const ctx = ids => ({ memberId: 'm1', ip: '1.1.1.1', passIds: ids });
  let q; for (let i = 0; i < 3; i++) q = await use(ctx(['mtA0000001']));
  ok(q.usedPass === false && q.left === 10 && !q.passId, '기본 3회를 먼저 써야 함 ' + JSON.stringify(q));
  q = await use(ctx(['mtA0000001', 'mtB0000002'])); ok(q.passId === 'mtA0000001' && q.left === 19, '먼저 산 이용권부터 ' + JSON.stringify(q));
  for (let i = 0; i < 9; i++) q = await use(ctx(['mtA0000001', 'mtB0000002']));
  ok(q.passId === 'mtA0000001' && q.left === 10, 'A 10회 다 쓰기 ' + JSON.stringify(q));
  q = await use(ctx(['mtA0000001', 'mtB0000002'])); ok(q.passId === 'mtB0000002' && q.left === 9, 'A 다 쓰면 B ' + JSON.stringify(q));
  q = await L.quotaLeft(kv, ctx(['mtB0000002'])); ok(q.left === 9 && q.limit === 13, 'A 가 만료돼도 B 의 남은 횟수는 그대로 ' + JSON.stringify(q));
  q = await L.quotaLeft(kv, ctx(['mtB0000002', 'mtC0000003'])); ok(q.left === 19, '만료 뒤 새 이용권은 10회 온전히 ' + JSON.stringify(q));
  q = await L.quotaLeft(kv, ctx([])); ok(q.left === 0 && q.limit === 3, '이용권이 모두 사라지면 0회 ' + JSON.stringify(q));
  // 안 쓴 이용권이 만료되면 그 10회만 사라지고 공짜 횟수는 생기지 않는다
  mem.clear(); for (let i = 0; i < 3; i++) await use(ctx(['mtD0000004']));
  q = await L.quotaLeft(kv, ctx([])); ok(q.left === 0, '안 쓴 이용권 만료 뒤 공짜 횟수 없음 ' + JSON.stringify(q));
  q = await use(ctx(['mtE0000005'])); ok(q.passId === 'mtE0000005' && q.left === 9, '새 이용권 첫 회 ' + JSON.stringify(q));
  // 옛 판(2026-12-06) 기록: 사용자 키에 이용권 회차까지 더해 적힌 값(예: 5 = 기본 3 + 이용권 2)은 먼저 산 이용권 몫으로 본다
  mem.clear(); const k = await L.quotaKeys(ctx([])); mem.set(k.user, '5');
  q = await L.quotaLeft(kv, ctx(['mtF0000006', 'mtG0000007'])); ok(q.left === 18, '옛 기록 이어받기 ' + JSON.stringify(q));
  q = await use(ctx(['mtF0000006', 'mtG0000007'])); ok(q.passId === 'mtF0000006' && q.left === 17 && mem.get(k.user) === '3', '옛 기록 뒤 이어 쓰기(옛 몫은 이용권 키로 옮김) ' + JSON.stringify(q));
  q = await L.quotaLeft(kv, ctx(['mtG0000007'])); ok(q.left === 10, '옛 기록의 이용권이 만료돼도 다음 이용권은 온전히 ' + JSON.stringify(q)); }
if (fails.length) { console.error('실패 ' + fails.length + '건\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✓ compat-pass-sim 통과 — 이용권 상품·회원 주문·재구매·결제 정보 분리·묶음 제외·산 순서대로 쓰기·쓴 장만 사용 표시·만료 장부');
