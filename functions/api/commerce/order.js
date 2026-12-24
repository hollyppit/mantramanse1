// POST /api/commerce/order — 결제창을 열기 전에 서버에 '결제 대기' 주문을 만든다(회원 전용).
// 요청: { productId, sd, label?, coupon? } + 헤더 x-member-token
// 쿠폰(2026-12-08): coupon 코드가 있으면 서버가 확인·금액을 낮추고 사용 기록을 예약한다. 할인 뒤 0원(무료 쿠폰)이면 결제창 없이 바로 결제 완료로 열고 { free: true } 를 돌려준다
// 응답: { orderId, amount, orderName, customerKey, worlds, provider } (포트원은 orderId 를 결제 id(paymentId)로 쓴다) — 금액은 서버 상품표로만 정한다(브라우저 금액을 믿지 않음)
import { json } from '../../_lib.js';
import { mailPurchase, mailAdmin } from '../../_mail.js';
import { noticePaid } from '../../_notice.js';
import { holdSlot, holdExtension, EXT_ID, dropHold, CONSULT_KEY } from '../../_consult.js';
import { cleanCode, loadCoupon, priceWith, loadCouponSettings, reserveCoupon, releaseCoupon, badCount, noteBad, BAD_LIMIT, COUPON_MSG } from '../../_coupons.js';
import { sajuKey, memberCheck, loadProducts, productWorlds, ownedWorlds, sbRest, payReady, payProvider, newOrderId, expirePending, cleanBirth, isPassProduct, PASS_KEY, grantOrder } from '../../_commerce.js';

const couponErr = (reason, status = 400) => json({ error: 'coupon', reason, message: COUPON_MSG[reason] || COUPON_MSG['not-found'] }, status);

export async function onRequestPost({ request, env, waitUntil }) {
  if (!payReady(env)) return json({ error: 'not-configured' }, 503);
  const mc = await memberCheck(request, env), member = mc.member; if (!member) return mc.unavailable ? json({ error: 'auth-unavailable' }, 503) : json({ error: 'login-required' }, 401);   // 로그인 서버 장애는 401 이 아니라 503(2026-12-07)
  // 이 회원의 30분 넘은 결제 대기 주문을 응답과 따로 정리한다(결제창을 닫고 다시 사는 경우가 많다)
  const sweep = expirePending(env, { userId: member.id, limit: 10 }).catch(() => null); if (typeof waitUntil === 'function') waitUntil(sweep);
  let body; try { body = await request.json(); } catch { return json({ error: 'bad-payload' }, 400); }
  const product = (await loadProducts(env)).find(p => p.id === (body && body.productId));
  if (!product || !product.active || !(product.price > 0)) return json({ error: 'unknown-product' }, 400);
  const pass = isPassProduct(product);   // 궁합 이용권: 사주와 무관·여러 번 구매 가능
  const consult = product.kind === 'consult';   // 전문가 상담: 사주와 무관·여러 번 예약 가능
  const key = consult ? CONSULT_KEY : pass ? PASS_KEY : await sajuKey(body && body.sd); if (!key) return json({ error: 'invalid-saju' }, 400);
  const worlds = await productWorlds(env, product); if (!worlds.length) return json({ error: 'nothing-to-unlock' }, 400);
  if (!pass && !consult) {
    let owned = []; try { owned = await ownedWorlds(env, member.id, key); } catch { return json({ error: 'commerce-unavailable' }, 503); }
    if (worlds.every(w => owned.includes(w))) return json({ error: 'already-owned' }, 409);
  }
  const orderId = newOrderId(), label = typeof body.label === 'string' ? body.label.trim().slice(0, 30) : null;
  // 쿠폰: 코드 확인 → 금액 계산(서버 상품표 가격 기준) → 사용 기록 예약(한도·한 사람당 횟수는 DB 가 잠근 채 센다)
  const code = cleanCode(body.coupon); let price = { amount: product.price, discount: 0, list: product.price }, couponOn = false;
  if (code) {
    if (await badCount(env, member.id) >= BAD_LIMIT) return couponErr('too-many', 429);
    let c; try { c = await loadCoupon(env, code); } catch { return json({ error: 'commerce-unavailable' }, 503); }
    if (!c) { await noteBad(env, member.id); return couponErr('not-found'); }
    const r = priceWith(c, product, await loadCouponSettings(env), member.id); if (!r.ok) return couponErr(r.reason);
    let res; try { res = await reserveCoupon(env, code, member.id, orderId); } catch { return json({ error: 'commerce-unavailable' }, 503); }
    if (res !== 'ok') return couponErr(res);
    price = r; couponOn = true;
  }
  // 전문가 상담: 주문을 만들기 전에 고른 시간을 잡는다(동의·시간 확인). 실패하면 쿠폰 예약을 푼다
  if (consult) {
    let h; try { h = product.id === EXT_ID ? await holdExtension(env, { userId: member.id, orderId, input: body.consult }) : await holdSlot(env, { userId: member.id, orderId, input: body.consult, birth: cleanBirth(body.consult && body.consult.birth) }); } catch { h = { ok: false, error: 'commerce-unavailable' }; }
    if (!h.ok) { if (couponOn) await releaseCoupon(env, orderId).catch(() => { }); return json({ error: h.error }, h.error === 'commerce-unavailable' ? 503 : h.error === 'agree-required' ? 400 : 409); }
  }
  const row = { order_id: orderId, user_id: member.id, saju_key: key, saju_label: pass || consult ? null : label, product_id: product.id, product_name: product.name, worlds, amount: price.amount, birth: pass || consult ? null : cleanBirth(body.birth) };
  if (couponOn) Object.assign(row, { list_amount: price.list, discount: price.discount, coupon_code: code });
  const free = couponOn && price.amount === 0;
  if (free) Object.assign(row, { status: 'paid', method: '쿠폰', payment_key: 'coupon:' + orderId, paid_at: new Date().toISOString(), is_test: false });   // 결제사 거래 없음(0원은 결제창을 열 수 없다)
  try {
    await sbRest(env, 'commerce_orders', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify(row) });
  } catch { if (consult) await dropHold(env, orderId).catch(() => { }); if (couponOn) await releaseCoupon(env, orderId).catch(() => { }); return json({ error: 'commerce-unavailable' }, 503); }
  if (free) {
    try { await grantOrder(env, row, 'coupon'); } catch { return json({ error: 'grant-failed', orderId }, 500); }   // 주문은 결제 완료로 남았다: 관리자 '권한 다시 주기'로 복구
    try { await mailPurchase(env, row); await noticePaid(env, row); await mailAdmin(env, 'paid', row); } catch { }
    return json({ orderId, amount: 0, free: true, orderName: product.name, worlds, discount: price.discount });
  }
  return json({ orderId, amount: price.amount, orderName: product.name, customerKey: member.id, worlds, provider: payProvider(env), ...(couponOn ? { discount: price.discount, listAmount: price.list } : {}) });
}
