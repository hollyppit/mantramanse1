// 후기 쓰면 할인 쿠폰 자동 지급(2026-12-11). 표: supabase/migrations/20261211_review_coupons.sql
// 흐름: 손님이 상세풀이 주제 마지막 장 끝에서 후기 저장(functions/api/review.js) → 조건이 맞으면 여기서 그 회원 전용 쿠폰 한 장을 만든다
//   → 후기 상자·마이페이지(/api/commerce/mine 의 coupons)에 코드가 보이고, 구매 창 쿠폰 칸에 자동으로 채워진다
//   → 주문(order.js)·결제 확인(confirm.js → grantOrder)은 기존 쿠폰 흐름 그대로(예약 → 사용). 5,000원 미만 상품 제외 규칙도 그대로(priceWith)
// 정책(관리자 '결제·상품 → 후기' 카드에서 바꿈, KV commerce:review-coupon)
//   - 회원 1명당 평생 1회(review_coupon_grants.user_id 가 기본 키라 동시에 두 번 눌러도 한 장만)
//     구매 1건당 1회로 하지 않은 까닭: 후기는 주제마다 남길 수 있고 묶음 구매는 주제가 여러 개라, 구매 단위로 주면 한 사람이 여러 장을 받게 된다
//   - 비회원은 후기만 저장하고 쿠폰은 주지 않는다(쿠폰은 회원 결제에만 쓸 수 있고, 누구인지 모르면 중복을 막을 수 없다)
//   - 글이 minChars(기본 10자, 띄어쓰기 빼고) 미만이면 쿠폰 없음(별점만 누른 후기·빈 글 거르기)
//   - ownedOnly(기본 켬): 그 주제를 산 회원이 쓴 후기에만(무료로 읽을 수 있는 장 끝에서 쿠폰만 받아 가는 것 막기)
//   - 쿠폰: percent(기본 50%) · 유효 days(기본 30일) · 1회용(max_uses 1, per_user 1) · owner_id 로 그 회원만 쓸 수 있음
//   - 할인 받는 주제는 무작위 한 개(사용자 2026-12-11 "50%할인 받는 주제는 랜덤이야"): 판매 중인 상세풀이 주제 상품(kind world) 중
//     쿠폰을 쓸 수 있는 가격(최소 상품 가격 이상·할인 뒤 최소 결제 금액 이상)이고, 이 사주로 아직 안 산 것에서 고른다(다 샀으면 전체 후보에서)
//     후보가 하나도 없으면(판매 중인 주제가 없음) 쿠폰을 만들지 않는다(reason no-product, 다음 후기 때 다시 시도)
import { sbRest, supabaseReady, loadProducts } from './_commerce.js';
import { kvOf } from './_store.js';
import { genCode, priceWith, loadCouponSettings } from './_coupons.js';

export const RC_KEY = 'commerce:review-coupon';
export const RC_DEFAULTS = { on: true, percent: 50, days: 30, minChars: 10, ownedOnly: true };
export const RC_PREFIX = 'RV';
const enc = encodeURIComponent;

export function cleanRcSettings(s) {
  s = s && typeof s === 'object' ? s : {};
  const int = (v, lo, hi, d) => v != null && v !== '' && Number.isInteger(+v) && +v >= lo && +v <= hi ? +v : d;
  return {
    on: typeof s.on === 'boolean' ? s.on : RC_DEFAULTS.on,
    percent: int(s.percent, 1, 99, RC_DEFAULTS.percent),
    days: int(s.days, 1, 365, RC_DEFAULTS.days),
    minChars: int(s.minChars, 0, 500, RC_DEFAULTS.minChars),
    ownedOnly: typeof s.ownedOnly === 'boolean' ? s.ownedOnly : RC_DEFAULTS.ownedOnly,
  };
}
export async function loadRcSettings(env) {
  try { const kv = kvOf(env); const v = kv ? await kv.get(RC_KEY, 'json') : null; return cleanRcSettings(v); } catch { return { ...RC_DEFAULTS }; }
}
// 글자 수: 띄어쓰기·줄바꿈은 세지 않는다
export const bodyChars = s => String(s || '').replace(/\s+/g, '').length;

// 이 후기가 쿠폰 받을 조건인가: { ok } | { ok:false, reason }
//   reason: off(꺼짐) · guest(비회원) · short(글이 짧음) · not-owned(산 주제가 아님)
export function rcEligible(set, { member, body, owned }) {
  if (!set.on) return { ok: false, reason: 'off' };
  if (!member) return { ok: false, reason: 'guest' };
  if (bodyChars(body) < set.minChars) return { ok: false, reason: 'short' };
  if (set.ownedOnly && !owned) return { ok: false, reason: 'not-owned' };
  return { ok: true };
}

// 무작위 주제 고르기. owned: 이 사주로 이미 산 세계 id 목록. rnd: 시험용 난수 함수
export function pickProduct(products, percent, cpSet, owned = [], rnd = Math.random) {
  const ok = (products || []).filter(p => p.kind === 'world' && p.active && p.price > 0 && priceWith({ active: true, kind: 'percent', value: percent, products: null }, p, cpSet).ok);
  const fresh = ok.filter(p => !p.worlds.every(w => owned.includes(w)));
  const pool = fresh.length ? fresh : ok;
  return pool.length ? pool[Math.floor(rnd() * pool.length) % pool.length] : null;
}

// 후기 저장 뒤 부른다. 반환: { granted: true, coupon } | { granted: false, reason, coupon? }
//   이미 받은 회원이면 reason 'already' 와 그때 받은 쿠폰(아직 안 썼으면 화면에 다시 보여 준다)
export async function grantReviewCoupon(env, { member, reviewId, world, body, owned, ownedList = [] }, now = Date.now(), rnd = Math.random) {
  if (!supabaseReady(env)) return { granted: false, reason: 'off' };
  const set = await loadRcSettings(env), el = rcEligible(set, { member, body, owned });
  if (!el.ok) return { granted: false, reason: el.reason };
  const uid = member.id;
  const old = ((await sbRest(env, `review_coupon_grants?select=code,created_at&user_id=eq.${enc(uid)}`)) || [])[0];
  if (old) return { granted: false, reason: 'already', coupon: await couponView(env, old.code, uid) };
  const [products, cpSet] = await Promise.all([loadProducts(env), loadCouponSettings(env)]);
  const prod = pickProduct(products, set.percent, cpSet, ownedList, rnd);
  if (!prod) return { granted: false, reason: 'no-product' };
  const ends = new Date(now + set.days * 86400000).toISOString();
  // 먼저 '지급 기록'을 잡는다(기본 키 user_id: 동시에 두 번 와도 한쪽만 들어간다) → 그다음 쿠폰 생성. 쿠폰 생성이 실패하면 기록을 지워 다음 후기 때 다시 준다
  for (let i = 0; i < 3; i++) {
    const code = genCode(RC_PREFIX);
    const got = await sbRest(env, 'review_coupon_grants?on_conflict=user_id', { method: 'POST', headers: { prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ user_id: uid, review_id: reviewId || null, world: world || null, code, percent: set.percent, product_id: prod.id, ends_at: ends }]) });
    if (!got || !got.length) { const g = ((await sbRest(env, `review_coupon_grants?select=code&user_id=eq.${enc(uid)}`)) || [])[0]; return { granted: false, reason: 'already', coupon: g ? await couponView(env, g.code, uid) : null }; }
    try {
      await sbRest(env, 'commerce_coupons', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify([{ code, kind: 'percent', value: set.percent, products: [prod.id], starts_at: null, ends_at: ends, max_uses: 1, per_user: 1, active: true, memo: ('후기 보상 ' + (world || '') + ' → ' + prod.name).slice(0, 80), batch: 'REVIEW', created_by: 'review', owner_id: uid }]) });
      return { granted: true, coupon: { code, percent: set.percent, ends_at: ends, product_id: prod.id, product_name: prod.name } };
    } catch (e) {
      await sbRest(env, `review_coupon_grants?user_id=eq.${enc(uid)}&code=eq.${enc(code)}`, { method: 'DELETE', headers: { prefer: 'return=minimal' } }).catch(() => { });
      if (/409|23505|duplicate/.test(String(e && e.message))) continue;   // 코드가 겹쳤으면 새 코드로 다시
      throw e;
    }
  }
  throw new Error('review-coupon: code collision');
}

// 회원에게 보여 줄 쿠폰 한 장(이미 썼거나 기간이 끝났으면 상태를 붙인다)
async function couponView(env, code, uid, now = Date.now()) {
  const c = ((await sbRest(env, `commerce_coupons?select=code,value,ends_at,active,products&code=eq.${enc(code)}`)) || [])[0];
  if (!c) return null;
  const pid = Array.isArray(c.products) && c.products.length === 1 ? c.products[0] : null;
  let pname = null; if (pid) { try { const p = (await loadProducts(env)).find(x => x.id === pid); pname = p ? p.name : null; } catch { } }
  const used = ((await sbRest(env, `commerce_coupon_uses?select=status&code=eq.${enc(code)}&user_id=eq.${enc(uid)}&status=eq.used`)) || []).length > 0;
  return { code: c.code, percent: c.value, ends_at: c.ends_at, product_id: pid, product_name: pname, used, expired: !!(c.ends_at && now >= Date.parse(c.ends_at)), active: c.active };
}

// 마이페이지: 이 회원 전용 쿠폰 목록(후기 보상 등 owner_id 가 이 회원인 것). 표·칸이 없으면 빈 목록
export async function memberCoupons(env, uid, now = Date.now()) {
  let rows; try { rows = (await sbRest(env, `commerce_coupons?select=code,kind,value,ends_at,active,memo,batch,products&owner_id=eq.${enc(uid)}&order=created_at.desc&limit=20`)) || []; } catch { return []; }
  if (!rows.length) return [];
  let used = new Set();
  try { used = new Set(((await sbRest(env, `commerce_coupon_uses?select=code&user_id=eq.${enc(uid)}&status=eq.used&code=in.(${rows.map(r => enc(r.code)).join(',')})`)) || []).map(x => x.code)); } catch { }
  let names = {}; try { for (const p of await loadProducts(env)) names[p.id] = p.name; } catch { }
  return rows.map(r => ({ code: r.code, kind: r.kind, value: r.value, products: (r.products || []).map(id => ({ id, name: names[id] || id })), ends_at: r.ends_at, review: r.batch === 'REVIEW', used: used.has(r.code), expired: !!(r.ends_at && now >= Date.parse(r.ends_at)), active: r.active }));
}

// 관리자 지급 내역: 지급 기록 + 후기(별점·글) + 쿠폰 사용 여부(사용한 주문번호)
export async function rcGrants(env, limit = 300) {
  const g = (await sbRest(env, `review_coupon_grants?select=*&order=created_at.desc&limit=${limit}`)) || [];
  if (!g.length) return [];
  const codes = g.map(x => enc(x.code)).join(','), ids = g.map(x => x.review_id).filter(Boolean);
  const [uses, revs] = await Promise.all([
    sbRest(env, `commerce_coupon_uses?select=code,order_id,status,used_at,created_at&status=neq.released&code=in.(${codes})`).catch(() => []),
    ids.length ? sbRest(env, `reading_reviews?select=id,rating,body,world_name&id=in.(${ids.join(',')})`).catch(() => []) : [],
  ]);
  const U = {}; for (const u of uses || []) { if (!U[u.code] || u.status === 'used') U[u.code] = u; }
  const RV = {}; for (const r of revs || []) RV[r.id] = r;
  const now = Date.now();
  let names = {}; try { for (const p of await loadProducts(env)) names[p.id] = p.name; } catch { }
  return g.map(x => {
    const u = U[x.code], r = RV[x.review_id] || {};
    return { at: x.created_at, member: String(x.user_id || '').slice(0, 8), world: x.world, world_name: r.world_name || '', rating: r.rating || null, body: r.body || '', code: x.code, percent: x.percent, product_id: x.product_id || null, product_name: names[x.product_id] || x.product_id || '', ends_at: x.ends_at,
      status: u && u.status === 'used' ? 'used' : u && u.status === 'reserved' ? 'reserved' : x.ends_at && now >= Date.parse(x.ends_at) ? 'expired' : 'unused', order_id: u ? u.order_id : null, used_at: u && u.used_at || null };
  });
}
