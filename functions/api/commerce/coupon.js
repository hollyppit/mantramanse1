// POST /api/commerce/coupon — 구매 창 '쿠폰 적용' 미리보기(회원 전용, 헤더 x-member-token). 예약·사용 처리는 하지 않는다(주문 만들 때 한다)
// 요청: { code, productId } → { ok, amount, discount, list, free } | { error: 'coupon', reason, message }
import { json } from '../../_lib.js';
import { memberCheck, loadProducts, supabaseReady } from '../../_commerce.js';
import { cleanCode, validCode, checkCoupon, badCount, noteBad, BAD_LIMIT, COUPON_MSG } from '../../_coupons.js';

const couponErr = (reason, status = 400) => json({ error: 'coupon', reason, message: COUPON_MSG[reason] || COUPON_MSG['not-found'] }, status);
export async function onRequestPost({ request, env }) {
  if (!supabaseReady(env)) return json({ error: 'not-configured' }, 503);
  const mc = await memberCheck(request, env), member = mc.member; if (!member) return mc.unavailable ? json({ error: 'auth-unavailable' }, 503) : json({ error: 'login-required' }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: 'bad-payload' }, 400); }
  const code = cleanCode(b && b.code);
  const product = (await loadProducts(env)).find(p => p.id === (b && b.productId));
  if (!product || !product.active || !(product.price > 0)) return json({ error: 'unknown-product' }, 400);
  if (await badCount(env, member.id) >= BAD_LIMIT) return couponErr('too-many', 429);
  if (!validCode(code)) { await noteBad(env, member.id); return couponErr('not-found'); }
  let r; try { r = await checkCoupon(env, code, product, member.id); } catch { return json({ error: 'commerce-unavailable' }, 503); }
  if (!r.ok) { if (r.reason === 'not-found') await noteBad(env, member.id); return couponErr(r.reason); }
  return json({ ok: true, code, amount: r.amount, discount: r.discount, list: r.list, free: r.amount === 0 });
}
