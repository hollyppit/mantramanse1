// 궁합 이용권 남은 횟수 부분 환불(2026-12-07) 검사:  node tests/pass-partial-refund-sim.mjs
//   - 금액: 7일 이내, 안 썼으면 전액·일부 썼으면 결제 금액 × 남은 횟수 ÷ 10(원 미만 버림)·다 썼으면 없음
//   - 횟수 장부: 옛 판 기록(사용자 키에 3회 넘게 적힌 몫)은 환불 전에 그 이용권 키로 옮겨 적는다
//   - /api/commerce/mine refund: 포트원 부분 취소(amount·currentCancellableAmount), 주문 'partial_canceled'·canceled_amount, 권한 회수,
//     화면 금액(expect)과 다르면 취소하지 않음, 결제사 실패면 권한 되돌림, canceled_amount 칸이 없어도 상태는 남김
//   - 내 구매 내역 목록: 이용권에 pass_used·refund_amount
//   - 매출: 부분 환불은 환불 금액만 뺀다
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(root, p)).href);
const C = await imp('functions/_commerce.js'), L = await imp('functions/_love-compat.js'), mine = await imp('functions/api/commerce/mine.js'), S = await imp('functions/_sales.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const NOW = Date.now(), day = 86400000, iso = t => new Date(t).toISOString();

// ── 1. 금액
{
  const o = { status: 'paid', amount: 1900, paid_at: iso(NOW - 2 * day) }, u = n => ({ used: n, size: 10 });
  let r = C.passRefund(o, u(0)); ok(r.ok && r.amount === 1900 && !r.partial, '안 쓴 이용권은 전액 ' + JSON.stringify(r));
  r = C.passRefund(o, u(3)); ok(r.ok && r.amount === 1330 && r.partial && r.left === 7, '3회 쓰면 7회분 1,330원 ' + JSON.stringify(r));
  r = C.passRefund(o, u(9)); ok(r.ok && r.amount === 190 && r.left === 1, '9회 쓰면 190원 ' + JSON.stringify(r));
  r = C.passRefund(o, u(10)); ok(!r.ok && r.reason === 'all-used', '다 쓰면 환불 없음');
  r = C.passRefund({ ...o, amount: 1999 }, u(3)); ok(r.amount === 1399, '원 미만 버림 ' + r.amount);
  r = C.passRefund({ ...o, paid_at: iso(NOW - 8 * day) }, u(0)); ok(!r.ok && r.reason === 'over-7-days', '7일 지나면 제한');
  r = C.passRefund({ ...o, status: 'canceled' }, u(0)); ok(!r.ok, '취소된 주문은 안 됨');
  r = C.passRefund(o, null); ok(!r.ok && r.reason === 'pass-unknown', '장부에 없는 이용권은 안 됨');
  ok(C.isPassOrder({ saju_key: 'compat-pass' }) && !C.isPassOrder({ saju_key: 'sj_abc' }), 'isPassOrder');
}

// ── 2. 횟수 장부
{
  const mem = new Map(), kv = { async get(k) { return mem.has(k) ? mem.get(k) : null; }, async put(k, v) { mem.set(k, String(v)); } };
  const ctx = { memberId: 'm1', ip: '1.1.1.1', passIds: ['mtA0000001', 'mtB0000002'] };
  const k = await L.quotaKeys(ctx);
  mem.set(k.user, '5');   // 옛 판: 기본 3 + 이용권 2회를 사용자 키에 적었다
  let u = await L.passUsages(kv, ctx); ok(u.mtA0000001.used === 2 && u.mtB0000002.used === 0, '옛 판 기록은 먼저 산 이용권 몫 ' + JSON.stringify(u));
  ok(mem.get(k.user) === '5', '목록 읽기는 장부를 바꾸지 않음');
  const a = await L.passUsageForRefund(kv, ctx, 'mtA0000001'); ok(a && a.used === 2, '환불용 사용 횟수 ' + JSON.stringify(a));
  ok(mem.get(k.user) === '3' && await L.passOwnUsed(kv, 'mtA0000001') === 2, '환불 전에 옛 기록을 이용권 키로 옮김');
  // A 를 환불해 목록에서 빠져도 B 로 기록이 넘어가지 않는다
  u = await L.passUsages(kv, { ...ctx, passIds: ['mtB0000002'] }); ok(u.mtB0000002.used === 0, '환불한 장의 기록이 다른 장으로 넘어가면 안 됨 ' + JSON.stringify(u));
  const q = await L.quotaLeft(kv, { ...ctx, passIds: ['mtB0000002'] }); ok(q.left === 10, 'A 환불 뒤 남은 횟수는 B 10회 ' + JSON.stringify(q));
  ok(await L.passUsageForRefund(kv, ctx, 'mtZ') === null, '없는 이용권은 null');
}

// ── 3. 환불 API
const UID = '00000000-0000-0000-0000-00000000000a', OID = 'mtpass000001';
function setup({ used = 3, pgFail = false, noColumn = false, paidDaysAgo = 2 } = {}) {
  const mem = new Map(), calls = [];
  const KV = { async get(k, t) { const v = mem.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { mem.set(k, String(v)); }, async delete(k) { mem.delete(k); }, async list() { return { keys: [] }; } };
  const order = { order_id: OID, user_id: UID, saju_key: 'compat-pass', product_id: 'cp10', product_name: '궁합 보기 10회 이용권', worlds: ['cp10'], amount: 1900, status: 'paid', method: '카드', payment_key: 'portone:' + OID, created_at: iso(NOW - paidDaysAgo * day), paid_at: iso(NOW - paidDaysAgo * day) };
  const st = { order, revoked: null };
  global.fetch = async (u, init = {}) => {
    u = String(u); const m = (init.method || 'GET').toUpperCase(), body = init.body ? JSON.parse(init.body) : null, res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
    calls.push({ u, m, body });
    if (u.includes('/auth/v1/user')) return res({ id: UID, email: 'a@x.test' });
    // 'rl:' 키는 운영처럼 Supabase kv 표로 간다(functions/_store.js kvOf)
    if (u.includes('/rest/v1/kv?select=value')) { const key = decodeURIComponent(u.split('key=eq.')[1]); return res(mem.has(key) ? [{ value: mem.get(key), expires_at: null }] : []); }
    if (u.includes('/rest/v1/kv?on_conflict=key')) { mem.set(body.key, body.value); return res(null, 201); }
    if (u.startsWith('https://api.portone.io/') && u.endsWith('/cancel')) return pgFail ? res({ message: '거절' }, 400) : res({ cancellation: { status: 'SUCCEEDED' } });
    if (u.includes('commerce_entitlements?select=order_id,granted_at')) return res(st.revoked ? [] : [{ order_id: OID, granted_at: order.paid_at }]);
    if (u.includes('commerce_entitlements') && m === 'PATCH') { st.revoked = body.revoked_at; return res(null, 204); }
    if (u.includes('commerce_orders') && m === 'PATCH') { if (noColumn && 'canceled_amount' in body) return res({ message: 'column canceled_amount does not exist' }, 400); Object.assign(order, body); return res([order]); }
    if (u.includes('commerce_orders?select=*')) return res([order]);
    if (u.includes('commerce_orders?select=')) { if (noColumn && u.includes('canceled_amount')) return res({ message: 'no column' }, 400); return res([order]); }
    if (u.includes('/rest/v1/')) return res([]);
    throw new Error('unexpected ' + u);
  };
  const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 's', PORTONE_CHANNEL_KEY: 'c', PORTONE_API_SECRET: 'x' };
  return { env, mem, calls, st, order };
}
const call = (env, body) => mine.onRequestPost({ env, request: new Request('http://x/', { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': 'tok' }, body: JSON.stringify(body) }) });
async function useN(T, n) { const ctx = { memberId: UID, passIds: [OID] }, k = await L.quotaKeys(ctx); T.mem.set(k.user, '3'); if (n) T.mem.set('rl:love-compat:pass:' + OID, String(n)); }
{
  // 목록: 쓴 횟수·환불 금액
  let T = setup(); await useN(T, 3);
  let d = await (await call(T.env, {})).json(); const o = d.orders && d.orders[0];
  ok(o && o.pass === true && o.pass_used === 3 && o.refund_amount === 1330, '목록에 이용권 사용·환불 금액 ' + JSON.stringify(o));
  // 화면 금액과 다르면 취소하지 않는다
  let r = await call(T.env, { action: 'refund', orderId: OID, expect: 1520 }); d = await r.json();
  ok(r.status === 409 && d.error === 'amount-changed' && d.amount === 1330, '금액 바뀜 알림 ' + r.status + JSON.stringify(d));
  ok(!T.calls.some(c => c.u.endsWith('/cancel')) && !T.st.revoked, '금액이 다르면 결제사 취소·권한 회수 없음');
  // 부분 환불
  r = await call(T.env, { action: 'refund', orderId: OID, expect: 1330 }); d = await r.json();
  ok(r.status === 200 && d.ok && d.amount === 1330 && d.partial === true, '부분 환불 성공 ' + r.status + JSON.stringify(d));
  const pg = T.calls.find(c => c.u.endsWith('/cancel'));
  ok(pg && pg.body.amount === 1330 && pg.body.currentCancellableAmount === 1900, '포트원 부분 취소 금액 ' + JSON.stringify(pg && pg.body));
  ok(T.order.status === 'partial_canceled' && T.order.canceled_amount === 1330 && /1330원 환불$/.test(T.order.cancel_reason), '주문 부분 취소 기록 ' + JSON.stringify(T.order));
  ok(!!T.st.revoked, '이용권 권한 회수');
  // 다시 누르면 막힌다
  r = await call(T.env, { action: 'refund', orderId: OID }); ok(r.status === 409, '이미 환불한 이용권 ' + r.status);

  // 안 쓴 이용권: 전액(포트원에 amount 를 보내지 않음)
  T = setup(); await useN(T, 0);
  r = await call(T.env, { action: 'refund', orderId: OID, expect: 1900 }); d = await r.json();
  const pg0 = T.calls.find(c => c.u.endsWith('/cancel'));
  ok(r.status === 200 && !d.partial && pg0 && !('amount' in pg0.body) && T.order.status === 'canceled', '안 쓴 이용권 전액 취소 ' + JSON.stringify(d) + JSON.stringify(pg0 && pg0.body));
  // 다 쓴 이용권
  T = setup(); await useN(T, 10);
  r = await call(T.env, { action: 'refund', orderId: OID }); d = await r.json(); ok(r.status === 409 && d.reason === 'all-used', '다 쓴 이용권 ' + JSON.stringify(d));
  // 7일 지남
  T = setup({ paidDaysAgo: 8 }); await useN(T, 1);
  r = await call(T.env, { action: 'refund', orderId: OID }); d = await r.json(); ok(r.status === 409 && d.reason === 'over-7-days', '7일 지남 ' + JSON.stringify(d));
  // 결제사 실패: 권한 되돌림
  T = setup({ pgFail: true }); await useN(T, 2);
  r = await call(T.env, { action: 'refund', orderId: OID }); d = await r.json();
  const unrev = T.calls.filter(c => c.u.includes('commerce_entitlements') && c.m === 'PATCH');
  ok(r.status === 502 && T.order.status === 'paid' && unrev.length === 2 && unrev[1].body.revoked_at === null && unrev[1].u.includes('revoked_at=eq.'), '결제사 실패면 권한 되돌림 ' + r.status + JSON.stringify(unrev));
  // canceled_amount 칸 없음: 상태·사유는 남긴다
  T = setup({ noColumn: true }); await useN(T, 3);
  d = await (await call(T.env, {})).json(); ok(d.orders && d.orders.length === 1, '칸이 없어도 목록을 읽음');
  r = await call(T.env, { action: 'refund', orderId: OID }); d = await r.json();
  ok(r.status === 200 && T.order.status === 'partial_canceled' && !('canceled_amount' in T.order) && /1330원 환불$/.test(T.order.cancel_reason), '칸 없을 때 상태 남김 ' + JSON.stringify(T.order));
  ok(S.refundOf(T.order) === 1330, '칸 없을 때 매출 환불 금액은 사유에서 ' + S.refundOf(T.order));
}

// ── 4. 메일·매출
{
  const M = await imp('functions/_mail.js');
  const m = M.refundMail({ product_name: '궁합 보기 10회 이용권', amount: 1900, refund_amount: 1330, refund_note: '10회 중 3회 사용 · 남은 7회만큼 환불', order_id: OID, method: '카드', saju_key: 'compat-pass' }, iso(NOW));
  ok(/1,330원/.test(m.text) && /결제 1,900원 중/.test(m.text) && /남은 횟수는 사라집니다/.test(m.text), '부분 환불 메일 ' + m.text);
  const full = M.refundMail({ product_name: '종합풀이', amount: 19800, order_id: 'mtx', method: '카드', saju_key: 'sj_1' }, iso(NOW));
  ok(/19,800원/.test(full.text) && /다시 잠깁니다/.test(full.text) && !/결제 .* 중/.test(full.text), '전액 환불 메일은 그대로');
  ok(S.refundOf({ status: 'partial_canceled', canceled_amount: 760, amount: 1900 }) === 760 && S.refundOf({ status: 'canceled', amount: 1900 }) === 1900 && S.refundOf({ status: 'paid', amount: 1900 }) === 0, '매출 환불 금액');
}

if (fails.length) { console.error('✗ pass-partial-refund-sim 실패\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✓ pass-partial-refund-sim 통과 — 금액·장부 옮기기·부분 취소·금액 바뀜·결제사 실패 되돌림·칸 없음·목록·메일·매출');
