// POST /api/toss/grant — 인앱 결제(IAP) 상품 지급. { session, orderId, sku, saju:{pillars:{year:{hanja},…}, gender} } → { ok, ents }
// 미니앱 processProductGrant 에서 부른다. 서버가 토스 주문 상태(mTLS)를 직접 확인한 뒤에만 12개월 권한을 넣는다.
import { reply, preflight, allowedOrigin, tossReady, readSession, grant } from '../../_toss.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  if (!tossReady(env)) return reply(request, env, { ok: false, error: 'not-configured' }, 503);
  let b; try { b = await request.json(); } catch { b = null; }
  const s = await readSession(env, b && b.session);
  if (!s) return reply(request, env, { ok: false, error: 'login' }, 401);
  try {
    const r = await grant(env, { userKey: s.userKey, orderId: b.orderId, sku: b.sku, saju: b.saju, productId: b.productId });
    return reply(request, env, r, r.ok ? 200 : r.error === 'order-check' ? 502 : 400);
  } catch (e) {
    return reply(request, env, { ok: false, error: 'grant-failed' }, 500);
  }
}
