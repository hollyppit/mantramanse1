// 쿠폰(2026-12-08): 무료(100%)·퍼센트·금액 할인. 표는 supabase/migrations/20261208_commerce_coupons.sql
// 원칙
//   - 금액은 서버만 계산한다(주문 만들 때 상품표 가격 + 쿠폰). 결제 확인은 지금처럼 '포트원 결제 금액 = 주문 금액'만 본다
//   - 너무 싼 상품에는 쿠폰을 쓰지 않는다: 상품 가격이 설정의 최소 가격(minPrice, 기본 5,000원)보다 낮으면 어떤 쿠폰도 안 됨(무료 쿠폰 포함)
//   - 할인 뒤 금액이 0원 초과 minPay(기본 1,000원) 미만이면 그 상품에는 그 쿠폰을 쓸 수 없다(결제사 최소 결제 금액). 0원(무료)은 결제창 없이 바로 연다
//   - 사용 처리: 주문 때 '예약' → 권한을 넣을 때(grantOrder) '사용'. 예약은 30분 뒤 한도에서 빠진다
import { sbRest, supabaseReady } from './_commerce.js';
import { kvOf } from './_store.js';

export const COUPON_SETTINGS_KEY = 'commerce:coupon-settings';
export const COUPON_DEFAULTS = { minPrice: 5000, minPay: 1000 };
export const HOLD_MIN = 30;
const enc = encodeURIComponent;

export const cleanCode = s => String(s || '').toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9-]/g, '').slice(0, 24);
export const validCode = c => /^[A-Z0-9-]{4,24}$/.test(c);

export function cleanSettings(s) {
  const n = (v, d) => v != null && v !== '' && Number.isInteger(+v) && +v >= 0 && +v <= 1000000 ? +v : d;   // 비었으면 기본값(+null 은 0 이 되므로 따로 거른다)
  return { minPrice: n(s && s.minPrice, COUPON_DEFAULTS.minPrice), minPay: n(s && s.minPay, COUPON_DEFAULTS.minPay) };
}
export async function loadCouponSettings(env) {
  try { const kv = kvOf(env); const v = kv ? await kv.get(COUPON_SETTINGS_KEY, 'json') : null; return cleanSettings(v); } catch { return { ...COUPON_DEFAULTS }; }
}

// 쿠폰 한 장 + 상품 → 결제 금액. 기간·한도는 여기서 보지 않는다(예약 함수가 잠근 채 본다). 화면 미리보기는 checkCoupon 이 함께 본다
// 반환: { ok, amount, discount, list } | { ok:false, reason }
// userId 를 주면 '그 회원 전용' 쿠폰(owner_id, 후기 보상 2026-12-11)인지도 본다
export function priceWith(coupon, product, settings = COUPON_DEFAULTS, userId) {
  if (!coupon) return { ok: false, reason: 'not-found' };
  if (!coupon.active) return { ok: false, reason: 'inactive' };
  if (coupon.owner_id && userId !== undefined && coupon.owner_id !== userId) return { ok: false, reason: 'not-yours' };
  const list = +product.price;
  if (Array.isArray(coupon.products) && coupon.products.length && !coupon.products.includes(product.id)) return { ok: false, reason: 'not-for-product' };
  if (list < settings.minPrice) return { ok: false, reason: 'too-cheap' };
  let amount;
  if (coupon.kind === 'free') amount = 0;
  else if (coupon.kind === 'percent') { const p = Math.max(0, Math.min(100, coupon.value | 0)); amount = list - Math.floor(list * p / 100 / 10) * 10; }   // 할인액은 10원 단위로 내림
  else if (coupon.kind === 'amount') amount = Math.max(0, list - Math.max(0, coupon.value | 0));
  else return { ok: false, reason: 'not-found' };
  if (amount > 0 && amount < settings.minPay) return { ok: false, reason: 'below-min-pay' };
  return { ok: true, amount, discount: list - amount, list };
}

export async function loadCoupon(env, code) {
  if (!validCode(code) || !supabaseReady(env)) return null;
  return ((await sbRest(env, `commerce_coupons?select=*&code=eq.${enc(code)}`)) || [])[0] || null;
}

// 구매 창 미리보기: 기간·한도·내 사용 횟수까지 본다(예약은 하지 않음)
export async function checkCoupon(env, code, product, userId, now = Date.now()) {
  const c = await loadCoupon(env, code);
  const r = priceWith(c, product, await loadCouponSettings(env), userId);
  if (!r.ok) return r;
  if (c.starts_at && now < Date.parse(c.starts_at)) return { ok: false, reason: 'not-started' };
  if (c.ends_at && now >= Date.parse(c.ends_at)) return { ok: false, reason: 'expired' };
  const uses = (await sbRest(env, `commerce_coupon_uses?select=user_id,status,created_at&code=eq.${enc(code)}&status=neq.released`)) || [];
  const live = uses.filter(u => u.status === 'used' || (u.status === 'reserved' && Date.parse(u.created_at) > now - HOLD_MIN * 60000 && u.user_id !== userId));
  if (uses.filter(u => u.user_id === userId && u.status === 'used').length >= (c.per_user || 1)) return { ok: false, reason: 'already-used' };
  if (c.max_uses && live.length >= c.max_uses) return { ok: false, reason: 'sold-out' };
  return { ...r, kind: c.kind, value: c.value };
}

export async function reserveCoupon(env, code, userId, orderId) {
  const r = await sbRest(env, 'rpc/coupon_reserve', { method: 'POST', body: JSON.stringify({ p_code: code, p_user: userId, p_order: orderId, p_hold_min: HOLD_MIN }) });
  return typeof r === 'string' ? r : String(r);
}
export async function releaseCoupon(env, orderId) {
  await sbRest(env, `commerce_coupon_uses?order_id=eq.${enc(orderId)}&status=eq.reserved`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ status: 'released' }) });
}
// 결제 완료(권한 넣을 때): 예약·풀림 어느 쪽이든 '사용'으로(30분 넘겨 결제가 늦게 확인돼도 사용으로 센다)
export async function markCouponUsed(env, orderId, now = Date.now()) {
  await sbRest(env, `commerce_coupon_uses?order_id=eq.${enc(orderId)}&status=neq.used`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ status: 'used', used_at: new Date(now).toISOString() }) });
}

// 틀린 코드 넣기 제한: 회원마다 1시간에 10번 틀리면 그 시간 동안 막는다(코드 맞혀 보기 방지)
export const BAD_LIMIT = 10;
const badKey = userId => 'rl:coupon-bad:' + userId;
export async function badCount(env, userId, now = Date.now()) {
  try { const kv = kvOf(env); const v = kv ? await kv.get(badKey(userId), 'json') : null; return v && v.until > now ? v.n | 0 : 0; } catch { return 0; }
}
export async function noteBad(env, userId, now = Date.now()) {
  try {
    const kv = kvOf(env); if (!kv) return;
    const v = await kv.get(badKey(userId), 'json'), live = v && v.until > now;
    await kv.put(badKey(userId), JSON.stringify({ n: (live ? v.n | 0 : 0) + 1, until: live ? v.until : now + 3600000 }), { expirationTtl: 3700 });
  } catch { }
}
// 손님에게 보여 줄 말
export const COUPON_MSG = {
  'not-found': '없는 쿠폰 코드예요. 다시 확인해 주세요.',
  inactive: '지금은 쓸 수 없는 쿠폰이에요.',
  'not-started': '아직 사용 기간이 시작되지 않은 쿠폰이에요.',
  expired: '사용 기간이 끝난 쿠폰이에요.',
  'already-used': '이미 사용한 쿠폰이에요.',
  'sold-out': '준비된 수량이 모두 사용된 쿠폰이에요.',
  'not-for-product': '이 상품에는 쓸 수 없는 쿠폰이에요.',
  'too-cheap': '이 상품에는 쿠폰을 쓸 수 없어요.',
  'not-yours': '다른 회원에게 드린 쿠폰이라 쓸 수 없어요.',
  'below-min-pay': '이 상품에는 쓸 수 없는 쿠폰이에요.',
  'too-many': '쿠폰 코드를 여러 번 잘못 넣었어요. 1시간 뒤 다시 시도해 주세요.',
};

// 관리자: 헷갈리는 글자(0 O 1 I L)를 뺀 무작위 코드
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function genCode(prefix = '', len = 8) {
  const p = cleanCode(prefix).replace(/-+$/, '').slice(0, 12), bytes = crypto.getRandomValues(new Uint8Array(len));
  const body = [...bytes].map(b => ABC[b % ABC.length]).join('');
  return (p ? p + '-' : '') + body;
}
// 관리자 입력 → 표 한 줄(잘못된 값은 이유와 함께 null)
export function cleanCoupon(b, products) {
  const kind = ['free', 'percent', 'amount'].includes(b && b.kind) ? b.kind : null; if (!kind) return { error: '종류를 골라 주세요' };
  const value = kind === 'free' ? 0 : +b.value;
  if (kind === 'percent' && !(Number.isInteger(value) && value >= 1 && value <= 99)) return { error: '할인율은 1~99% 사이로 넣어 주세요(100%는 무료 쿠폰)' };
  if (kind === 'amount' && !(Number.isInteger(value) && value >= 100 && value <= 1000000)) return { error: '할인 금액은 100원 이상으로 넣어 주세요' };
  const ids = new Set((products || []).map(p => p.id));
  const prods = Array.isArray(b.products) ? [...new Set(b.products.filter(id => ids.has(id)))] : [];
  const day = (s, end) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + (end ? 1 : 0)) - 9 * 3600000).toISOString() : null; };   // 한국 날짜, 끝은 그날 밤 12시
  const starts = day(b.starts), ends = day(b.ends, true);
  if (starts && ends && starts >= ends) return { error: '사용 기간을 확인해 주세요' };
  const maxUses = b.maxUses === '' || b.maxUses == null ? null : +b.maxUses;
  if (maxUses != null && !(Number.isInteger(maxUses) && maxUses > 0 && maxUses <= 1000000)) return { error: '전체 사용 한도를 확인해 주세요' };
  const perUser = b.perUser === '' || b.perUser == null ? 1 : +b.perUser;
  if (!(Number.isInteger(perUser) && perUser > 0 && perUser <= 100)) return { error: '한 사람당 횟수를 확인해 주세요' };
  return { row: { kind, value, products: prods.length ? prods : null, starts_at: starts, ends_at: ends, max_uses: maxUses, per_user: perUser, active: true, memo: typeof b.memo === 'string' ? b.memo.trim().slice(0, 80) || null : null } };
}
