// 후기 쓰면 할인 쿠폰 자동 지급(2026-12-11) 검사:  node tests/review-coupon-sim.mjs
//   흐름: 후기 저장(/api/review) → 쿠폰 자동 생성(무작위 주제 1개·50%·그 회원 전용) → 구매 창 미리보기(/api/commerce/coupon)·주문(/api/commerce/order)에서 50% 할인
//         → 결제 확인 때(grantOrder, confirm.js 가 부름) 쿠폰 '사용' → 관리자 지급 내역(/api/commerce/review-coupon-admin)에 '사용함'·주문번호
//   막는 것: 회원당 1회(두 번째 후기·동시에 두 번), 비회원·짧은 글·안 산 주제는 쿠폰 없음, 다른 회원은 그 코드 못 씀, 다른 주제엔 못 씀, 5,000원 미만 상품 규칙 그대로
//   관리자: 끄기·할인율·기간·글자 수 설정, 마이페이지(/api/commerce/mine) 내 쿠폰, 화면 코드(후기 상자·구매 창 자동 채움·마이페이지·관리자 카드)
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(root, p)).href);
const RC = await imp('functions/_review-coupon.js'), C = await imp('functions/_commerce.js');
const reviewApi = await imp('functions/api/review.js'), orderApi = await imp('functions/api/commerce/order.js'), couponApi = await imp('functions/api/commerce/coupon.js'), rcAdmin = await imp('functions/api/commerce/review-coupon-admin.js'), mineApi = await imp('functions/api/commerce/mine.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const iso = t => new Date(t).toISOString();
const UID = '00000000-0000-0000-0000-0000000000a1', UID2 = '00000000-0000-0000-0000-0000000000b2';
const SD = { gender: 'M', pillars: { year: { hanja: '甲子' }, month: { hanja: '丙寅' }, day: { hanja: '戊辰' }, hour: { hanja: '庚午' } } };
const KEY = await C.sajuKey(SD);

function setup() {
  const mem = new Map(), raw = new Map(), db = { coupons: new Map(), uses: [], orders: [], ents: [], reviews: [], grants: [] };
  let who = UID, rid = 0;
  const KV = { async get(k, t) { const v = raw.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { raw.set(k, String(v)); }, async delete(k) { raw.delete(k); }, async list() { return { keys: [] }; } };
  raw.set('commerce:products', JSON.stringify({ products: [{ id: 'w1', price: 19800 }, { id: 'w2', price: 6900 }, { id: 'w7', price: 9900 }, { id: 'w3', price: 9900 }, { id: 'bundle', price: 29800 }, { id: 'tj2027', price: 4900 }, { id: 'cp10', price: 1900 }] }));
  const q = (u, k) => { const m = new RegExp('[?&]' + k + '=([^&]*)').exec(u); return m ? decodeURIComponent(m[1]) : null; };
  const inList = v => v.replace(/^in\.\(|\)$/g, '').split(',').map(decodeURIComponent);
  global.fetch = async (u, init = {}) => {
    u = String(u); const m = (init.method || 'GET').toUpperCase(), body = init.body ? JSON.parse(init.body) : null, res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
    if (u.includes('/auth/v1/user')) return who ? res({ id: who, email: 'a@x.test' }) : res({}, 401);
    if (u.includes('/rest/v1/kv?select=value')) { const key = decodeURIComponent(u.split('key=eq.')[1].split('&')[0]); return res(mem.has(key) ? [{ value: mem.get(key), expires_at: null }] : []); }
    if (u.includes('/rest/v1/kv?on_conflict=key')) { mem.set(body.key, body.value); return res(null, 201); }
    if (u.includes('/rest/v1/rpc/coupon_reserve')) {   // 20261211 판: 주인 확인 포함
      const c = db.coupons.get(body.p_code), now = Date.now();
      if (!c) return res('not-found'); if (!c.active) return res('inactive');
      if (c.owner_id && c.owner_id !== body.p_user) return res('not-yours');
      if (c.ends_at && now >= Date.parse(c.ends_at)) return res('expired');
      db.uses.filter(x => x.code === body.p_code && x.user_id === body.p_user && x.status === 'reserved').forEach(x => { x.status = 'released'; });
      if (db.uses.filter(x => x.code === body.p_code && x.user_id === body.p_user && x.status === 'used').length >= c.per_user) return res('already-used');
      if (c.max_uses && db.uses.filter(x => x.code === body.p_code && (x.status === 'used' || x.status === 'reserved')).length >= c.max_uses) return res('sold-out');
      db.uses.push({ code: body.p_code, user_id: body.p_user, order_id: body.p_order, status: 'reserved', created_at: iso(now) }); return res('ok');
    }
    if (u.includes('/rest/v1/reading_reviews')) {
      if (m === 'POST') { const r = body.map(x => ({ ...x, id: ++rid, created_at: iso(Date.now()) })); db.reviews.push(...r); return res(r, 201); }
      const ids = q(u, 'id'); if (ids) return res(db.reviews.filter(r => inList(ids).includes(String(r.id))));
      const uid = q(u, 'user_id'); return res(db.reviews.filter(r => !uid || 'eq.' + r.user_id === uid));
    }
    if (u.includes('/rest/v1/review_coupon_grants')) {
      if (m === 'POST') { const out = []; for (const r of body) { if (db.grants.some(g => g.user_id === r.user_id)) continue; const g = { ...r, created_at: iso(Date.now()) }; db.grants.push(g); out.push(g); } return res(out, 201); }
      if (m === 'DELETE') { const uid = q(u, 'user_id').slice(3), code = q(u, 'code').slice(3); db.grants = db.grants.filter(g => !(g.user_id === uid && g.code === code)); return res(null, 204); }
      const uid = q(u, 'user_id'); return res(db.grants.filter(g => !uid || 'eq.' + g.user_id === uid).slice().reverse());
    }
    if (u.includes('/rest/v1/commerce_coupons')) {
      if (m === 'POST') { for (const r of body) { if (db.coupons.has(r.code)) return res({ message: 'duplicate key 23505' }, 409); } body.forEach(r => db.coupons.set(r.code, { ...r, created_at: iso(Date.now()) })); return res(null, 201); }
      if (m === 'PATCH') { const c = db.coupons.get(q(u, 'code').replace(/^eq\./, '')); if (c) Object.assign(c, body); return res(null, 204); }
      const code = q(u, 'code'), own = q(u, 'owner_id');
      if (code) return res([db.coupons.get(code.replace(/^eq\./, ''))].filter(Boolean));
      return res([...db.coupons.values()].filter(c => !own || 'eq.' + c.owner_id === own));
    }
    if (u.includes('/rest/v1/commerce_coupon_uses')) {
      if (m === 'PATCH') { const oid = q(u, 'order_id').replace(/^eq\./, ''), stq = q(u, 'status'); db.uses.filter(x => x.order_id === oid && (stq === 'eq.reserved' ? x.status === 'reserved' : stq === 'neq.used' ? x.status !== 'used' : true)).forEach(x => Object.assign(x, body)); return res(null, 204); }
      const code = q(u, 'code'), uid = q(u, 'user_id'), st = q(u, 'status');
      return res(db.uses.filter(x => (!code || (code.startsWith('in.') ? inList(code).includes(x.code) : code === 'eq.' + x.code)) && (!uid || uid === 'eq.' + x.user_id) && (st === 'eq.used' ? x.status === 'used' : x.status !== 'released')));
    }
    if (u.includes('/rest/v1/commerce_orders')) {
      if (m === 'POST') { db.orders.push({ status: 'pending', created_at: iso(Date.now()), ...body }); return res(null, 201); }
      if (m === 'PATCH') { const oid = q(u, 'order_id').replace(/^eq\./, ''); const o = db.orders.find(x => x.order_id === oid); if (o) Object.assign(o, body); return res(o ? [o] : []); }
      return res(db.orders.filter(o => o.user_id === who));
    }
    if (u.includes('/rest/v1/commerce_entitlements')) {
      if (m === 'POST') { db.ents.push(...body.map(e => ({ ...e, granted_at: iso(Date.now()), revoked_at: null }))); return res(null, 201); }
      const uid = q(u, 'user_id'), sk = q(u, 'saju_key');
      return res(db.ents.filter(e => (!uid || uid === 'eq.' + e.user_id) && (!sk || sk === 'eq.' + e.saju_key)));
    }
    if (u.includes('/rest/v1/')) return res([]);
    throw new Error('unexpected ' + u);
  };
  const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 's', PORTONE_CHANNEL_KEY: 'c', PORTONE_API_SECRET: 'x', ADMIN_PASSWORD: 'adminpw-long-enough' };
  return { env, db, mem, as: id => { who = id; }, own: (uid, world) => db.ents.push({ user_id: uid, saju_key: KEY, world, order_id: 'mtseed' + world + uid.slice(-2), granted_at: iso(Date.now()), revoked_at: null }) };
}
const req = (url, body, h = {}) => new Request('http://x' + url, { method: body === undefined ? (h.method || 'GET') : (h.method || 'POST'), headers: { 'content-type': 'application/json', ...h }, body: body === undefined ? undefined : JSON.stringify(body) });
const MT = { 'x-member-token': 'tok' };
const call = async (fn, url, body, h) => { const r = await fn({ env: T.env, request: req(url, body, h) }); return { s: r.status, d: await r.json() }; };
const review = (b, member = true) => call(reviewApi.onRequestPost, '/api/review', { world: 'w2', worldName: '재물운 심화', rating: 5, sd: SD, ...b }, member ? MT : { 'cf-connecting-ip': '1.2.3.4' });
const ADM = { authorization: 'Bearer adminpw-long-enough' };
let T;

// ── 1. 규칙 단위
{
  const s = RC.cleanRcSettings({ on: false, percent: 100, days: '0', minChars: '20', ownedOnly: false });
  ok(s.on === false && s.percent === 50 && s.days === 30 && s.minChars === 20 && s.ownedOnly === false, '설정 정리 ' + JSON.stringify(s));
  ok(RC.bodyChars(' 가 나\n다 ') === 3, '글자 수는 띄어쓰기 빼고');
  const set = RC.cleanRcSettings({});
  ok(set.on && set.percent === 50 && set.minChars === 10 && set.ownedOnly, '기본값: 켬·50%·10자·산 주제만');
  ok(RC.rcEligible(set, { member: null, body: '아주 좋았어요 정말로 감사합니다', owned: true }).reason === 'guest', '비회원 쿠폰 없음');
  ok(RC.rcEligible(set, { member: { id: UID }, body: '좋아요', owned: true }).reason === 'short', '짧은 글 쿠폰 없음');
  ok(RC.rcEligible(set, { member: { id: UID }, body: '아주 좋았어요 정말로 감사합니다', owned: false }).reason === 'not-owned', '안 산 주제 쿠폰 없음');
  // 무작위 주제: 세계 상품만(묶음·신년운세·이용권 제외), 안 산 것 우선
  const prods = C.cleanProducts([{ id: 'w1', price: 19800 }, { id: 'w2', price: 6900 }, { id: 'w7', price: 9900 }, { id: 'w3', price: 0 }, { id: 'bundle', price: 29800 }, { id: 'tj2027', price: 4900 }]);
  const cp = { minPrice: 5000, minPay: 1000 }, seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(RC.pickProduct(prods, 50, cp, ['w2'], () => i / 60).id);
  ok([...seen].sort().join() === 'w1,w7', '무작위 후보 = 판매 중 세계 상품 중 안 산 것(w1·w7) ' + [...seen]);
  ok(RC.pickProduct(prods, 50, cp, ['w1', 'w2', 'w7']).kind === 'world', '다 샀으면 전체 후보에서');
  ok(RC.pickProduct(prods, 50, { minPrice: 50000, minPay: 1000 }) === null, '쓸 수 있는 상품이 없으면 null');
}

// ── 2. 후기 → 쿠폰 → 할인 → 결제 확인 → 관리자 내역
{
  T = setup(); T.own(UID, 'w2');   // UID 는 재물운 심화(w2)를 산 회원
  let g = await call(reviewApi.onRequestGet, '/api/review');
  ok(g.d.coupon.on && g.d.coupon.percent === 50 && g.d.coupon.minChars === 10, '공개 설정 ' + JSON.stringify(g.d));

  // 짧은 글: 후기는 저장, 쿠폰은 없음(다음에 다시 기회)
  let r = await review({ body: '좋아요' });
  ok(r.s === 200 && r.d.ok && !r.d.coupon && r.d.couponReason === 'short' && T.db.reviews.length === 1 && !T.db.grants.length, '짧은 글 ' + JSON.stringify(r.d));
  // 제대로 된 후기 → 쿠폰
  r = await review({ body: '월급날 돈 떼어 두라는 말이 딱 제 얘기였어요. 도움이 됐습니다.' });
  const cp = r.d.coupon; if (!cp) { console.error(JSON.stringify(r)); console.error(fails); process.exit(1); }
  ok(r.s === 200 && r.d.couponGranted && cp && /^RV-[A-HJ-NP-Z2-9]{8}$/.test(cp.code) && cp.percent === 50 && cp.product_id && cp.product_id !== 'w2' && cp.product_name, '쿠폰 지급(산 주제 w2 는 빼고 무작위) ' + JSON.stringify(r.d));
  const row = T.db.coupons.get(cp.code);
  ok(row && row.kind === 'percent' && row.value === 50 && row.owner_id === UID && row.max_uses === 1 && row.per_user === 1 && row.products.join() === cp.product_id && row.batch === 'REVIEW', '쿠폰 표 한 줄 ' + JSON.stringify(row));
  const days = (Date.parse(row.ends_at) - Date.now()) / 86400000; ok(days > 29.9 && days <= 30, '유효 30일');
  ok(T.db.grants.length === 1 && T.db.grants[0].review_id === 2 && T.db.grants[0].product_id === cp.product_id, '지급 기록(후기 id·주제)');

  // 회원당 1회: 다른 주제 후기를 또 써도 새 쿠폰 없음(받은 쿠폰을 다시 보여 줌)
  const w2nd = ['w7', 'w3', 'w1'].find(x => x !== cp.product_id);   // 쿠폰 주제와 다른 주제(그 주제를 사 버리면 쿠폰 주문이 already-owned 가 된다)
  T.own(UID, w2nd);
  r = await review({ world: w2nd, worldName: '다른 주제', body: '이직 시기 얘기가 정확해서 소름 돋았어요. 고마워요.' });
  ok(r.d.ok && !r.d.couponGranted && r.d.couponReason === 'already' && r.d.coupon && r.d.coupon.code === cp.code && T.db.coupons.size === 1, '회원당 1회 ' + JSON.stringify(r.d));
  // 동시에 두 번: 지급 기록 기본 키 때문에 한 장만
  T.as(UID2); T.own(UID2, 'w2');
  const both = await Promise.all([review({ body: '두 번 눌러 봅니다 첫 번째 후기예요 길게' }), review({ body: '두 번 눌러 봅니다 두 번째 후기예요 길게' })]);
  ok(T.db.grants.filter(x => x.user_id === UID2).length === 1 && [...T.db.coupons.values()].filter(c => c.owner_id === UID2).length === 1 && both.filter(x => x.d.couponGranted).length === 1, '동시 두 번도 한 장 ' + JSON.stringify(both.map(x => x.d)));
  // 비회원: 후기만
  T.as(null); r = await review({ body: '비회원인데 아주 길게 후기를 남겨 봅니다' }, false);
  ok(r.s === 200 && r.d.ok && !r.d.coupon && r.d.couponReason === 'guest', '비회원은 후기만 ' + JSON.stringify(r.d));
  // 안 산 주제의 후기
  T.as('00000000-0000-0000-0000-0000000000c3'); r = await review({ body: '안 산 주제 끝에서 쓰는 꽤 긴 후기입니다' });
  ok(r.d.ok && r.d.couponReason === 'not-owned', '안 산 주제 ' + JSON.stringify(r.d));

  // 구매 창 미리보기: 다른 회원은 못 씀, 다른 주제엔 못 씀, 그 주제엔 50%
  const other = ['w1', 'w7', 'w3'].find(x => x !== cp.product_id);
  T.as(UID2); let p = await call(couponApi.onRequestPost, '/api/commerce/coupon', { code: cp.code, productId: cp.product_id }, MT);
  ok(p.s === 400 && p.d.reason === 'not-yours' && /다른 회원/.test(p.d.message), '다른 회원은 못 씀 ' + JSON.stringify(p.d));
  let o = await call(orderApi.onRequestPost, '/api/commerce/order', { productId: cp.product_id, sd: SD, coupon: cp.code }, MT);
  ok(o.s === 400 && o.d.reason === 'not-yours', '다른 회원 주문도 거절 ' + JSON.stringify(o.d));
  T.as(UID);
  p = await call(couponApi.onRequestPost, '/api/commerce/coupon', { code: cp.code, productId: other }, MT);
  ok(p.d.reason === 'not-for-product', '다른 주제엔 못 씀 ' + JSON.stringify(p.d));
  p = await call(couponApi.onRequestPost, '/api/commerce/coupon', { code: cp.code, productId: 'tj2027' }, MT);
  ok(p.d.reason === 'not-for-product' || p.d.reason === 'too-cheap', '5,000원 미만 상품 안 됨');
  const price = (await C.loadProducts(T.env)).find(x => x.id === cp.product_id).price;
  p = await call(couponApi.onRequestPost, '/api/commerce/coupon', { code: cp.code.toLowerCase(), productId: cp.product_id }, MT);
  ok(p.s === 200 && p.d.amount === price - Math.floor(price * 0.5 / 10) * 10 && p.d.discount === Math.floor(price * 0.5 / 10) * 10, '구매 창 50% 할인 ' + JSON.stringify(p.d));
  // 주문: 서버가 50% 금액으로 만들고 예약
  o = await call(orderApi.onRequestPost, '/api/commerce/order', { productId: cp.product_id, sd: SD, coupon: cp.code }, MT);
  const ord = T.db.orders.find(x => x.order_id === o.d.orderId);
  ok(o.s === 200 && o.d.amount === p.d.amount && ord && ord.coupon_code === cp.code && ord.list_amount === price && ord.discount === p.d.discount, '50% 주문 ' + JSON.stringify(o.d));
  ok(T.db.uses.some(x => x.order_id === o.d.orderId && x.status === 'reserved'), '쿠폰 예약');
  // 관리자 내역: 결제 중
  let a = await call(rcAdmin.onRequestGet, '/api/commerce/review-coupon-admin', undefined, ADM);
  let mine = a.d.grants.find(x => x.code === cp.code);
  ok(mine && mine.status === 'reserved' && mine.rating === 5 && /월급날/.test(mine.body) && mine.product_name && mine.member === UID.slice(0, 8), '관리자 내역(결제 중) ' + JSON.stringify(mine));
  // 결제 확인(confirm.js → grantOrder): 사용 처리
  Object.assign(ord, { status: 'paid', paid_at: iso(Date.now()) });
  await C.grantOrder(T.env, ord, 'payment');
  ok(T.db.uses.find(x => x.order_id === o.d.orderId).status === 'used', '결제 확인 때 쿠폰 사용');
  a = await call(rcAdmin.onRequestGet, '/api/commerce/review-coupon-admin', undefined, ADM);
  mine = a.d.grants.find(x => x.code === cp.code);
  ok(mine.status === 'used' && mine.order_id === o.d.orderId && a.d.stats.total === 2 && a.d.stats.used === 1, '관리자 내역(사용함·주문번호) ' + JSON.stringify(a.d.stats));
  // 다시 쓰기 안 됨
  p = await call(couponApi.onRequestPost, '/api/commerce/coupon', { code: cp.code, productId: cp.product_id }, MT);
  ok(p.d.reason === 'already-used' || p.d.reason === 'sold-out', '한 번 쓰면 끝 ' + JSON.stringify(p.d));
  // 마이페이지 내 쿠폰
  const me = await call(mineApi.onRequestPost, '/api/commerce/mine', {}, MT);
  const mc = (me.d.coupons || []).find(x => x.code === cp.code);
  ok(mc && mc.review && mc.used && mc.value === 50 && mc.products[0].id === cp.product_id && mc.products[0].name, '마이페이지 내 쿠폰 ' + JSON.stringify(me.d.coupons));
  T.as(UID2); const me2 = await call(mineApi.onRequestPost, '/api/commerce/mine', {}, MT);
  ok((me2.d.coupons || []).every(x => x.code !== cp.code) && me2.d.coupons.length === 1, '남의 쿠폰은 안 보임');

  // 관리자 설정: 인증·끄기·할인율
  let pr = await call(rcAdmin.onRequestPut, '/api/commerce/review-coupon-admin', { on: false }, { method: 'PUT', authorization: 'Bearer wrong' });
  ok(pr.s === 401, '관리자 인증');
  pr = await call(rcAdmin.onRequestPut, '/api/commerce/review-coupon-admin', { on: false, percent: 30, days: 14, minChars: 0, ownedOnly: false }, { method: 'PUT', ...ADM });
  ok(pr.s === 200 && pr.d.settings.on === false && pr.d.settings.percent === 30, '설정 저장 ' + JSON.stringify(pr.d));
  T.as('00000000-0000-0000-0000-0000000000d4'); r = await review({ body: '꺼진 뒤 쓰는 아주 긴 후기입니다 정말로' });
  ok(r.d.ok && r.d.couponReason === 'off' && !r.d.coupon, '끄면 지급 안 함');
  await call(rcAdmin.onRequestPut, '/api/commerce/review-coupon-admin', { on: true, percent: 30, days: 14, minChars: 0, ownedOnly: false }, { method: 'PUT', ...ADM });
  r = await review({ body: '' });
  ok(r.d.couponGranted && r.d.coupon.percent === 30 && T.db.coupons.get(r.d.coupon.code).value === 30, '할인율·글자 수·산 주제 설정 반영 ' + JSON.stringify(r.d));
}

// ── 3. 표가 없을 때(마이그레이션 전): 후기는 저장, 쿠폰은 조용히 실패
{
  T = setup(); T.own(UID, 'w2');
  const f0 = global.fetch; global.fetch = async (u, i) => String(u).includes('review_coupon_grants') ? new Response(JSON.stringify({ message: 'relation "review_coupon_grants" does not exist 42P01' }), { status: 404 }) : f0(u, i);
  const r = await review({ body: '마이그레이션 전에 쓰는 아주 긴 후기입니다' });
  ok(r.s === 200 && r.d.ok && r.d.couponReason === 'error' && T.db.reviews.length === 1, '표 없음: 후기는 저장 ' + JSON.stringify(r.d));
  const a = await call(rcAdmin.onRequestGet, '/api/commerce/review-coupon-admin', undefined, ADM);
  ok(a.d.error === 'no-table', '관리자에 표 없음 안내');
  global.fetch = f0;
}

// ── 4. 화면·연결 코드
{
  const rd = p => fs.readFileSync(path.join(root, p), 'utf8');
  const CR = rd('report/v2/chapter-review.js'), PW = rd('report/v2/paywall.js'), ME = rd('report/hub/hub-me.js'), AR = rd('report/admin/v2-reviews.js'), CF = rd('functions/api/commerce/confirm.js'), SQL = rd('supabase/migrations/20261211_review_coupons.sql');
  ok(CR.includes("'/api/review'") && CR.includes('mt_review_coupon') && CR.includes('couponHtml(c)') && CR.includes('data-cr-copy'), '후기 상자: 안내·쿠폰 카드·복사·기기 저장');
  ok(PW.includes('reviewCouponFor(prod && prod.id)') && /cpIn\.value = rc; applyCoupon\(\)/.test(PW), '구매 창: 그 상품용 후기 쿠폰 자동 채움·적용');
  ok(ME.includes('mine.coupons') && ME.includes('내 쿠폰') && ME.includes("localStorage.setItem('mt_review_coupon'"), '마이페이지 내 쿠폰');
  ok(AR.includes('/api/commerce/review-coupon-admin') && AR.includes('rcOn') && AR.includes('rcPct') && AR.includes('rcDays') && AR.includes('rcSave') && AR.includes('지급 '), '관리자 카드: 켜기·할인율·기간·저장');
  ok(/grantOrder\(env, order, 'payment'\)/.test(CF), 'confirm.js 가 grantOrder 로 쿠폰 사용 처리');
  ok(/owner_id uuid/.test(SQL) && /review_coupon_grants/.test(SQL) && /user_id\s+uuid primary key/.test(SQL) && /not-yours/.test(SQL), '마이그레이션: 주인 칸·지급 표(회원당 1줄)·예약 함수 주인 확인');
  const idx = rd('report/v2/index.html'); ok(/chapter-review\.js\?v=20261211-rvcp/.test(idx) && /paywall\.js\?v=20261211-rvcp/.test(idx), '캐시 버전');
  // 후기 상자 그리기(브라우저 없이)
  globalThis.window = globalThis; const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const vm = await import('node:vm'); vm.runInThisContext(CR);
  const R = globalThis.ReportV2.ChapterReview; R._rc({ on: true, percent: 50, minChars: 10, ownedOnly: true });
  R.setLast({ c1: { world: 'w2', name: '재물운 심화' } });
  const h = R.html({ id: 'c1' }, s => s);
  ok(h.includes('50% 할인받는 쿠폰') && h.includes('무작위로 고른 주제'), '후기 상자 안내 문구 ' + h.slice(0, 300));
  const ch = R.couponHtml({ code: 'RV-ABCDEFGH', percent: 50, product_name: '커리어운 심화', ends_at: '2027-01-10T00:00:00Z' });
  ok(ch.includes('RV-ABCDEFGH') && ch.includes('「커리어운 심화」 살 때 50% 할인') && ch.includes('2027.01.10까지'), '쿠폰 카드 ' + ch);
}

if (fails.length) { console.error('✗ review-coupon-sim 실패 ' + fails.length + '건\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✓ review-coupon-sim 통과 — 후기→무작위 주제 50% 쿠폰(회원 1회·전용)→구매 창 할인→결제 확인 사용→관리자 내역·설정·마이페이지');
