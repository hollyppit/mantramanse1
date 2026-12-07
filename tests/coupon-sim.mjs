// 쿠폰(2026-12-08) 검사:  node tests/coupon-sim.mjs
//   - 금액 계산: 무료·퍼센트(할인액 10원 단위 내림)·금액, 너무 싼 상품(최소 가격 미만)은 어떤 쿠폰도 안 됨, 할인 뒤 1,000원 미만은 안 됨, 상품 지정
//   - /api/commerce/coupon 미리보기: 기간·한도·내 사용 횟수, 틀린 코드 10번이면 1시간 막힘
//   - /api/commerce/order: 서버가 금액을 낮춤(브라우저 금액 안 믿음)·예약·주문에 정가/할인/코드, 무료면 결제 완료로 바로 열고 { free }
//   - 선착순 한도: 결제 중(30분 예약)도 한도에 셈, 같은 회원이 다시 사면 예전 예약을 풀고 새로, 결제 완료(grantOrder) 때 '사용'
//   - 무료 주문은 고객 환불 대상 아님·관리자 취소는 결제사 없이 권한만 회수
//   - 관리자: 만들기(직접·무작위 여러 장)·검증·켜기/끄기·설정 저장
//   - 매출: 쿠폰 주문 수·할인 금액, CSV 칸
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(root, p)).href);
const CP = await imp('functions/_coupons.js'), C = await imp('functions/_commerce.js'), S = await imp('functions/_sales.js');
const orderApi = await imp('functions/api/commerce/order.js'), couponApi = await imp('functions/api/commerce/coupon.js'), adminApi = await imp('functions/api/commerce/coupon-admin.js'), mineApi = await imp('functions/api/commerce/mine.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const NOW = Date.now(), iso = t => new Date(t).toISOString();

// ── 1. 금액 계산
{
  const P = (id, price) => ({ id, price }), set = { minPrice: 5000, minPay: 1000 };
  const cp = (kind, value, extra = {}) => ({ code: 'X', kind, value, active: true, products: null, ...extra });
  let r = CP.priceWith(cp('free', 0), P('w1', 19800), set); ok(r.ok && r.amount === 0 && r.discount === 19800, '무료 ' + JSON.stringify(r));
  r = CP.priceWith(cp('percent', 50), P('w1', 19800), set); ok(r.ok && r.amount === 9900 && r.discount === 9900, '50% ' + JSON.stringify(r));
  r = CP.priceWith(cp('percent', 15), P('w2', 6900), set); ok(r.ok && r.amount === 5870 && r.discount === 1030, '15%는 할인액 10원 단위 내림(1035→1030) ' + JSON.stringify(r));
  r = CP.priceWith(cp('amount', 3000), P('w2', 6900), set); ok(r.ok && r.amount === 3900, '금액 할인 ' + JSON.stringify(r));
  r = CP.priceWith(cp('free', 0), P('tj2027', 4900), set); ok(!r.ok && r.reason === 'too-cheap', '최소 가격 미만 상품은 무료 쿠폰도 안 됨');
  r = CP.priceWith(cp('percent', 50), P('cp10', 1900), set); ok(!r.ok && r.reason === 'too-cheap', '궁합 이용권(1,900원)은 쿠폰 안 됨');
  r = CP.priceWith(cp('percent', 50), P('tj2027', 4900), { minPrice: 0, minPay: 1000 }); ok(r.ok && r.amount === 2450, '최소 가격을 낮추면 됨 ' + JSON.stringify(r));
  r = CP.priceWith(cp('percent', 90), P('w2', 6900), set); ok(!r.ok && r.reason === 'below-min-pay', '할인 뒤 1,000원 미만은 안 됨 ' + JSON.stringify(r));
  r = CP.priceWith(cp('amount', 50000), P('w1', 19800), set); ok(r.ok && r.amount === 0, '금액 할인이 가격보다 크면 0원(무료) ' + JSON.stringify(r));
  r = CP.priceWith(cp('percent', 50, { products: ['w2'] }), P('w1', 19800), set); ok(!r.ok && r.reason === 'not-for-product', '상품 지정');
  r = CP.priceWith(cp('percent', 50, { active: false }), P('w1', 19800), set); ok(!r.ok && r.reason === 'inactive', '꺼진 쿠폰');
  ok(CP.cleanCode(' new year-50 ') === 'NEWYEAR-50' && CP.validCode('NEWYEAR-50') && !CP.validCode('AB'), '코드 정리');
  const g = CP.genCode('event'); ok(/^EVENT-[A-HJ-NP-Z2-9]{8}$/.test(g) && !/[01OIL]/.test(g.slice(6)), '무작위 코드 헷갈리는 글자 없음 ' + g);
  let c = CP.cleanCoupon({ kind: 'percent', value: 100 }, []); ok(c.error, '100%는 무료 쿠폰으로');
  c = CP.cleanCoupon({ kind: 'percent', value: 50, products: ['w1', 'zz'], starts: '2026-12-10', ends: '2026-12-31', maxUses: '100', perUser: '1', memo: ' 인스타 ' }, [{ id: 'w1' }]);
  ok(c.row && c.row.products.join() === 'w1' && c.row.starts_at === '2026-12-09T15:00:00.000Z' && c.row.ends_at === '2026-12-31T15:00:00.000Z' && c.row.max_uses === 100 && c.row.memo === '인스타', '관리자 입력 정리 ' + JSON.stringify(c));
  ok(CP.cleanCoupon({ kind: 'amount', value: 50 }, []).error && CP.cleanCoupon({ kind: 'x' }, []).error && CP.cleanCoupon({ kind: 'free', starts: '2026-12-10', ends: '2026-12-01' }, []).error, '잘못된 입력 거절');
}

// ── 2. 서버 흐름(가짜 Supabase·KV)
const UID = '00000000-0000-0000-0000-0000000000a1', UID2 = '00000000-0000-0000-0000-0000000000b2';
const SD = { gender: 'M', pillars: { year: { hanja: '甲子' }, month: { hanja: '丙寅' }, day: { hanja: '戊辰' }, hour: { hanja: '庚午' } } };
function setup() {
  const mem = new Map(), raw = new Map(), db = { coupons: new Map(), uses: [], orders: [], ents: [] }, calls = [];
  let who = UID;
  const KV = { async get(k, t) { const v = raw.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { raw.set(k, String(v)); }, async delete(k) { raw.delete(k); }, async list() { return { keys: [] }; } };
  raw.set('commerce:products', JSON.stringify({ products: [{ id: 'w1', price: 19800 }, { id: 'w2', price: 6900 }, { id: 'tj2027', price: 4900 }, { id: 'cp10', price: 1900 }] }));
  const q = (u, k) => { const m = new RegExp('[?&]' + k + '=([^&]*)').exec(u); return m ? decodeURIComponent(m[1]) : null; };
  global.fetch = async (u, init = {}) => {
    u = String(u); const m = (init.method || 'GET').toUpperCase(), body = init.body ? JSON.parse(init.body) : null, res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
    calls.push({ u, m, body });
    if (u.includes('/auth/v1/user')) return res({ id: who, email: 'a@x.test' });
    if (u.includes('/rest/v1/kv?select=value')) { const key = decodeURIComponent(u.split('key=eq.')[1].split('&')[0]); return res(mem.has(key) ? [{ value: mem.get(key), expires_at: null }] : []); }
    if (u.includes('/rest/v1/kv?on_conflict=key')) { mem.set(body.key, body.value); return res(null, 201); }
    if (u.includes('/rest/v1/rpc/coupon_reserve')) {
      const c = db.coupons.get(body.p_code), now = Date.now();
      if (!c) return res('not-found'); if (!c.active) return res('inactive');
      if (c.starts_at && now < Date.parse(c.starts_at)) return res('not-started'); if (c.ends_at && now >= Date.parse(c.ends_at)) return res('expired');
      db.uses.filter(x => x.code === body.p_code && x.user_id === body.p_user && x.status === 'reserved').forEach(x => { x.status = 'released'; });
      if (db.uses.filter(x => x.code === body.p_code && x.user_id === body.p_user && x.status === 'used').length >= c.per_user) return res('already-used');
      if (c.max_uses && db.uses.filter(x => x.code === body.p_code && (x.status === 'used' || (x.status === 'reserved' && Date.parse(x.created_at) > now - body.p_hold_min * 60000))).length >= c.max_uses) return res('sold-out');
      db.uses.push({ code: body.p_code, user_id: body.p_user, order_id: body.p_order, status: 'reserved', created_at: iso(now) }); return res('ok');
    }
    if (u.includes('/rest/v1/commerce_coupons')) {
      if (m === 'POST') { for (const r of body) { if (db.coupons.has(r.code)) return res({ message: 'duplicate key 23505' }, 409); } body.forEach(r => db.coupons.set(r.code, { ...r, created_at: iso(Date.now()) })); return res(null, 201); }
      if (m === 'PATCH') { const c = db.coupons.get(q(u, 'code').replace(/^eq\./, '')); if (c) Object.assign(c, body); return res(null, 204); }
      const code = q(u, 'code'); return res(code ? [db.coupons.get(code.replace(/^eq\./, ''))].filter(Boolean) : [...db.coupons.values()]);
    }
    if (u.includes('/rest/v1/commerce_coupon_uses')) {
      if (m === 'PATCH') { const oid = q(u, 'order_id').replace(/^eq\./, ''), stq = q(u, 'status'); db.uses.filter(x => x.order_id === oid && (stq === 'eq.reserved' ? x.status === 'reserved' : stq === 'neq.used' ? x.status !== 'used' : true)).forEach(x => Object.assign(x, body)); return res(null, 204); }
      const code = q(u, 'code'); return res(db.uses.filter(x => (!code || code === 'eq.' + x.code || code.startsWith('in.')) && x.status !== 'released'));
    }
    if (u.includes('/rest/v1/commerce_orders')) {
      if (m === 'POST') { db.orders.push({ status: 'pending', created_at: iso(Date.now()), ...body }); return res(null, 201); }
      if (m === 'PATCH') { const oid = q(u, 'order_id').replace(/^eq\./, ''); const o = db.orders.find(x => x.order_id === oid); if (o) Object.assign(o, body); return res(o ? [o] : []); }
      const oid = q(u, 'order_id'); return res(db.orders.filter(o => (!oid || 'eq.' + o.order_id === oid) && (o.user_id === who)));
    }
    if (u.includes('/rest/v1/commerce_entitlements')) {
      if (m === 'POST') { db.ents.push(...body); return res(null, 201); }
      if (m === 'PATCH') { const oid = q(u, 'order_id'); db.ents.filter(e => !oid || 'eq.' + e.order_id === oid).forEach(e => Object.assign(e, body)); return res(null, 204); }
      return res([]);
    }
    if (u.includes('/rest/v1/')) return res([]);
    throw new Error('unexpected ' + u);
  };
  const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 's', PORTONE_CHANNEL_KEY: 'c', PORTONE_API_SECRET: 'x', ADMIN_PASSWORD: 'adminpw-long-enough' };
  return { env, db, mem, raw, calls, as: id => { who = id; } };
}
const req = (url, body, h = {}) => new Request('http://x' + url, { method: body === undefined ? 'GET' : (h.method || 'POST'), headers: { 'content-type': 'application/json', 'x-member-token': 'tok', ...h }, body: body === undefined ? undefined : JSON.stringify(body) });
const order = async (T, b) => { const r = await orderApi.onRequestPost({ env: T.env, request: req('/api/commerce/order', b) }); return { s: r.status, d: await r.json() }; };
const preview = async (T, b) => { const r = await couponApi.onRequestPost({ env: T.env, request: req('/api/commerce/coupon', b) }); return { s: r.status, d: await r.json() }; };
const ADM = { authorization: 'Bearer adminpw-long-enough' };
const admin = async (T, b, method = 'POST') => { const f = method === 'GET' ? adminApi.onRequestGet : method === 'PUT' ? adminApi.onRequestPut : adminApi.onRequestPost; const r = await f({ env: T.env, request: req('/api/commerce/coupon-admin', method === 'GET' ? undefined : b, { ...ADM, method }) }); return { s: r.status, d: await r.json() }; };

{
  const T = setup();
  // 관리자 만들기
  let a = await admin(T, { action: 'create', kind: 'percent', value: 50, code: 'half50', maxUses: 2 }); ok(a.s === 200 && a.d.codes[0] === 'HALF50', '직접 코드 만들기 ' + JSON.stringify(a));
  a = await admin(T, { action: 'create', kind: 'percent', value: 50, code: 'HALF50' }); ok(a.s === 409, '같은 코드는 거절 ' + a.s);
  a = await admin(T, { action: 'create', kind: 'free', count: 5, prefix: 'gift' }); ok(a.s === 200 && a.d.codes.length === 5 && a.d.batch && a.d.codes.every(c => /^GIFT-/.test(c)), '무작위 5장 ' + JSON.stringify(a.d));
  const gift = a.d.codes;
  a = await admin(T, { action: 'create', kind: 'percent', value: 50, count: 501 }); ok(a.s === 400, '501장은 거절');
  let r = await adminApi.onRequestPost({ env: T.env, request: req('/api/commerce/coupon-admin', { action: 'create', kind: 'free', code: 'NOPE' }, { authorization: 'Bearer wrong' }) }); ok(r.status === 401, '관리자 비밀번호 필요');
  a = await admin(T, undefined, 'GET'); ok(a.d.coupons.length === 6 && a.d.settings.minPrice === 5000, '관리자 목록 ' + JSON.stringify(a.d.settings));

  // 미리보기
  let p = await preview(T, { code: 'half50', productId: 'w1' }); ok(p.s === 200 && p.d.amount === 9900 && p.d.discount === 9900 && !p.d.free, '미리보기 50% ' + JSON.stringify(p.d));
  p = await preview(T, { code: 'HALF50', productId: 'tj2027' }); ok(p.s === 400 && p.d.reason === 'too-cheap' && /쓸 수 없어요/.test(p.d.message), '토정 4,900원은 쿠폰 안 됨 ' + JSON.stringify(p.d));
  p = await preview(T, { code: 'HALF50', productId: 'cp10' }); ok(p.d.reason === 'too-cheap', '궁합 이용권은 쿠폰 안 됨');

  // 주문: 서버가 금액을 낮춘다
  let o = await order(T, { productId: 'w1', sd: SD, coupon: 'half50', amount: 1 });
  ok(o.s === 200 && o.d.amount === 9900 && o.d.discount === 9900 && !o.d.free, '할인 주문 ' + JSON.stringify(o));
  let row = T.db.orders.find(x => x.order_id === o.d.orderId);
  ok(row && row.amount === 9900 && row.list_amount === 19800 && row.discount === 9900 && row.coupon_code === 'HALF50' && row.status === 'pending', '주문에 정가·할인·코드 ' + JSON.stringify(row));
  ok(T.db.uses.filter(x => x.code === 'HALF50' && x.status === 'reserved').length === 1, '쿠폰 예약');
  // 같은 회원이 결제창을 닫고 다시 사면: 예약을 풀고 새로(한도를 혼자 두 장 잡지 않음)
  o = await order(T, { productId: 'w1', sd: SD, coupon: 'HALF50' }); const second = o.d.orderId;
  ok(o.s === 200 && T.db.uses.filter(x => x.code === 'HALF50' && x.status === 'reserved').length === 1, '다시 사면 예약 하나만');
  // 다른 회원 2명: 한도 2장 중 1장은 결제 중(예약) → 1명만 더
  T.as(UID2); o = await order(T, { productId: 'w2', sd: SD, coupon: 'HALF50' }); ok(o.s === 200 && o.d.amount === 3450, '두 번째 사람 ' + JSON.stringify(o.d));
  T.as('00000000-0000-0000-0000-0000000000c3'); o = await order(T, { productId: 'w1', sd: SD, coupon: 'HALF50' }); ok(o.s === 400 && o.d.reason === 'sold-out' && /모두 사용/.test(o.d.message), '한도 다 차면 sold-out ' + JSON.stringify(o.d));
  p = await preview(T, { code: 'HALF50', productId: 'w1' }); ok(p.d.reason === 'sold-out', '미리보기도 sold-out');
  // 결제 완료(권한 넣을 때) → 사용
  T.as(UID); await C.grantOrder(T.env, T.db.orders.find(x => x.order_id === second), 'payment');
  ok(T.db.uses.find(x => x.order_id === second).status === 'used', '결제 완료 때 쿠폰 사용 처리');
  // 1인 1회: 쓴 회원이 또 쓰면 already-used
  o = await order(T, { productId: 'w2', sd: SD, coupon: 'HALF50' }); ok(o.d.reason === 'already-used' || o.d.reason === 'sold-out', '쓴 회원은 다시 못 씀 ' + JSON.stringify(o.d));
  T.db.coupons.get('HALF50').max_uses = null; o = await order(T, { productId: 'w2', sd: SD, coupon: 'HALF50' }); ok(o.d.reason === 'already-used', '한도와 상관없이 1인 1회 ' + JSON.stringify(o.d));

  // 무료 쿠폰: 결제창 없이 결제 완료·권한·사용
  T.as(UID); o = await order(T, { productId: 'w1', sd: SD, coupon: gift[0] });
  row = T.db.orders.find(x => x.order_id === o.d.orderId);
  ok(o.s === 200 && o.d.free === true && o.d.amount === 0 && !o.d.provider, '무료 쿠폰 응답 ' + JSON.stringify(o.d));
  ok(row && row.status === 'paid' && row.amount === 0 && row.method === '쿠폰' && /^coupon:/.test(row.payment_key) && row.discount === 19800, '무료 주문 결제 완료 ' + JSON.stringify(row));
  ok(T.db.ents.some(e => e.order_id === o.d.orderId && e.world === 'w1' && e.granted_by === 'coupon'), '무료 주문 권한');
  ok(T.db.uses.find(x => x.order_id === o.d.orderId).status === 'used', '무료 쿠폰 사용 처리');
  // 무료 주문은 고객 환불 대상 아님
  ok(C.refundCheck(row, null).reason === 'free', '무료 주문 환불 대상 아님');
  const mr = await mineApi.onRequestPost({ env: T.env, request: req('/api/commerce/mine', { action: 'refund', orderId: o.d.orderId }) }); const md = await mr.json();
  ok(mr.status === 409 && md.reason === 'free', '내 구매 내역 환불 막힘 ' + JSON.stringify(md));
  const list = await (await mineApi.onRequestPost({ env: T.env, request: req('/api/commerce/mine', {}) })).json();
  const lf = (list.orders || []).find(x => x.order_id === o.d.orderId);
  ok(lf && lf.free === true && lf.discount === 19800 && lf.list_amount === 19800, '구매 내역에 무료·할인 표시 ' + JSON.stringify(lf));
  // 관리자 취소(회수): 결제사 호출 없이
  const before = T.calls.length; const cc = await C.cancelOrder(T.env, { ...row }, '관리자 회수');
  ok(cc.ok && cc.amount === 0 && !T.calls.slice(before).some(c => c.u.includes('portone')) && row.status === 'canceled', '무료 주문 취소는 결제사 없이 ' + JSON.stringify(cc));

  // 꺼진 쿠폰·기간
  await admin(T, { action: 'toggle', code: gift[1], active: false }); o = await order(T, { productId: 'w1', sd: SD, coupon: gift[1] }); ok(o.d.reason === 'inactive', '끈 쿠폰 ' + JSON.stringify(o.d));
  await admin(T, { action: 'create', kind: 'amount', value: 3000, code: 'LATE3000', starts: '2099-01-01' }); p = await preview(T, { code: 'LATE3000', productId: 'w1' }); ok(p.d.reason === 'not-started', '시작 전');
  await admin(T, { action: 'create', kind: 'amount', value: 3000, code: 'OLD3000', ends: '2020-01-01' }); o = await order(T, { productId: 'w1', sd: SD, coupon: 'OLD3000' }); ok(o.d.reason === 'expired', '기간 끝 ' + JSON.stringify(o.d));
  // 쿠폰 없이 사면 지금과 같다
  o = await order(T, { productId: 'w2', sd: SD }); row = T.db.orders.find(x => x.order_id === o.d.orderId); ok(o.d.amount === 6900 && !('coupon_code' in row) && !('discount' in o.d), '쿠폰 없으면 그대로');
  // 틀린 코드 10번 → 막힘
  T.as(UID2); for (let i = 0; i < 10; i++) await preview(T, { code: 'WRONG' + i + 'X', productId: 'w1' });
  p = await preview(T, { code: gift[2], productId: 'w1' }); ok(p.s === 429 && p.d.reason === 'too-many', '틀린 코드 10번이면 막힘 ' + JSON.stringify(p));
  o = await order(T, { productId: 'w1', sd: SD, coupon: gift[2] }); ok(o.s === 429, '주문도 막힘');
  // 설정 바꾸면 토정에도
  a = await admin(T, { minPrice: 4000, minPay: 1000 }, 'PUT'); ok(a.d.settings.minPrice === 4000, '설정 저장');
  T.as(UID); p = await preview(T, { code: gift[3], productId: 'tj2027' }); ok(p.s === 200 && p.d.free, '최소 가격을 4,000원으로 낮추면 토정 무료 쿠폰 가능 ' + JSON.stringify(p.d));
  // 관리자 목록 사용 수
  a = await admin(T, undefined, 'GET'); const h = a.d.coupons.find(c => c.code === 'HALF50'); ok(h && h.used === 1 && h.holding >= 1, '관리자 목록 사용·결제 중 수 ' + JSON.stringify(h));
}

// ── 3. 매출
{
  const rows = [{ order_id: 'a', amount: 9900, discount: 9900, coupon_code: 'HALF50', list_amount: 19800, status: 'paid', paid_at: iso(NOW), product_id: 'w1', product_name: '종합풀이', payment_key: 'portone:a' },
    { order_id: 'b', amount: 0, discount: 19800, coupon_code: 'GIFT-1', list_amount: 19800, status: 'paid', paid_at: iso(NOW), product_id: 'w1', product_name: '종합풀이', payment_key: 'coupon:b', method: '쿠폰' },
    { order_id: 'c', amount: 6900, status: 'paid', paid_at: iso(NOW), product_id: 'w2', product_name: '재물운 심화', payment_key: 'portone:c' }];
  global.fetch = async u => new Response(JSON.stringify(String(u).includes('paid_at=gte') ? rows : []), { status: 200 });
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc' };
  const s = await S.summarize(env, iso(NOW - 86400000), iso(NOW + 86400000));
  ok(s.gross === 16800 && s.couponOrders === 2 && s.discountAmount === 29700 && s.orders === 3, '매출 요약 쿠폰 ' + JSON.stringify(s));
  const csv = await S.salesCsv(env, iso(NOW - 86400000), iso(NOW + 86400000));
  ok(/정가,쿠폰 할인,쿠폰 코드/.test(csv) && /쿠폰\(결제 없음\)/.test(csv) && /19800,19800,GIFT-1/.test(csv), 'CSV 쿠폰 칸 ' + csv.split('\r\n').slice(0, 3).join(' / '));
}

if (fails.length) { console.error('✗ coupon-sim 실패 ' + fails.length + '\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✓ coupon-sim 통과 — 금액·너무 싼 상품 제외·미리보기·주문 할인·예약·한도·1인 1회·무료 바로 열기·환불 제외·관리자·틀린 코드 제한·매출');
