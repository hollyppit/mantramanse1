// POST /api/commerce/mine — 로그인한 회원 본인의 구매 내역(회원 전용, 헤더 x-member-token).
// 응답: { member: { email, provider }, orders: [...], worldNames }
// 보여 주는 주문: 결제 완료·취소·부분 취소, 그리고 30분 안 된 '결제 확인 중' 주문. 실패·만료 주문은 고객 화면에 보이지 않는다.
// 주문의 사주는 이름표(saju_label)로만 보여 준다(사주 식별값은 내려 보내지 않는다).
// sajus: 구매한 사주의 출생 입력(회원 본인이 구매할 때 입력한 값) — '이 사주로 바로 읽기'에 쓴다. 본인 토큰으로만 받는다.
// 주문마다 viewed_at(첫 유료 장 열람 시각)을 붙인다: 환불정책 '7일 이내·미열람' 판단.
import { json } from '../../_lib.js';
import { memberCheck, sbRest, supabaseReady, worldAccess, viewedByOrder, cancelOrder, refundCheck, portoneCall, portoneReady, PORTONE_PREFIX, accessUntil, accessSince, isPassOrder, passRefund, passList, revokeOrder, unrevokeOrder } from '../../_commerce.js';
import { safeHttps } from '../../_mail.js';
import { kvOf } from '../../_store.js';
import { consultRefundCheck, CONSULT_WORLD } from '../../_consult.js';
import { memberCoupons } from '../../_review-coupon.js';
import { passUsages, passUsageForRefund, passOwnUsed } from '../../_love-compat.js';

const SHOWN = ['paid', 'canceled', 'partial_canceled'];
// 궁합 이용권 환불(2026-12-07): 7일 이내면 쓰지 않은 횟수만큼(한 번도 안 썼으면 전액). body.expect: 화면이 보여 준 환불 금액 —
//   그 사이 횟수를 더 써서 금액이 달라졌으면 취소하지 않고 새 금액을 돌려준다(손님이 다시 확인).
//   쓴 횟수를 읽은 뒤 권한을 먼저 거둬(더 쓰지 못하게) 다시 읽고, 결제사 취소가 실패하면 권한을 되돌린다.
async function refundPass(env, member, order, body) {
  const kv = kvOf(env); if (!kv) return json({ error: 'commerce-unavailable' }, 503);
  const ctx = { memberId: member.id, passIds: await passList(env, member.id) };
  const plan = passRefund(order, await passUsageForRefund(kv, ctx, order.order_id));
  if (!plan.ok) return json({ error: 'not-refundable', reason: plan.reason }, 409);
  if (Number.isInteger(body.expect) && body.expect !== plan.amount) return json({ error: 'amount-changed', amount: plan.amount, used: plan.used, left: plan.left }, 409);
  const at = new Date().toISOString();
  await revokeOrder(env, order, at);
  const last = passRefund(order, { used: await passOwnUsed(kv, order.order_id), size: plan.size });
  if (!last.ok || last.amount !== plan.amount) { await unrevokeOrder(env, order, at); return last.ok ? json({ error: 'amount-changed', amount: last.amount, used: last.used, left: last.left }, 409) : json({ error: 'not-refundable', reason: last.reason }, 409); }
  const note = last.used ? `${last.size}회 중 ${last.used}회 사용 · 남은 ${last.left}회만큼 환불` : '';
  const c = await cancelOrder(env, order, last.used ? '고객 이용권 남은 횟수 환불(7일 이내)' : '고객 바로 환불(7일 이내·미사용)', { amount: last.amount, note });
  if (!c.ok) { await unrevokeOrder(env, order, at).catch(() => { }); return json({ error: c.error === 'not-configured' ? 'not-configured' : 'refund-failed' }, 502); }
  return json({ ok: true, canceled_at: c.at, amount: c.amount, partial: c.partial });
}
export async function onRequestPost({ request, env }) {
  if (!supabaseReady(env)) return json({ error: 'not-configured' }, 503);
  // 로그인 서버 시간 초과·5xx 는 503 'auth-unavailable'(화면이 로그아웃시키지 않고 다시 시도를 보여 준다). 진짜 401 만 로그인 필요(2026-12-07)
  const mc = await memberCheck(request, env), member = mc.member; if (!member) return mc.unavailable ? json({ error: 'auth-unavailable' }, 503) : json({ error: 'login-required' }, 401);
  let body = {}; try { body = await request.json(); } catch { body = {}; }
  // 바로 환불: 본인 주문 · 결제 완료 · 7일 이내 · 유료 장 미열람이면 결제사로 즉시 전액 취소(환불정책 1항)
  if (body && body.action === 'refund') {
    const orderId = typeof body.orderId === 'string' && /^mt\w{6,62}$/.test(body.orderId) ? body.orderId : '';
    if (!orderId) return json({ error: 'bad-order' }, 400);
    try {
      const order = ((await sbRest(env, `commerce_orders?select=*&order_id=eq.${encodeURIComponent(orderId)}&user_id=eq.${encodeURIComponent(member.id)}`)) || [])[0];
      if (!order) return json({ error: 'not-found' }, 404);
      if (isPassOrder(order)) return await refundPass(env, member, order, body);
      // 전문가 상담은 7일·열람 기준 대신 상담 24시간 전까지
      const chk = (order.worlds || []).includes(CONSULT_WORLD) ? await consultRefundCheck(env, order) : refundCheck(order, (await viewedByOrder(env, [orderId]))[orderId] || null);
      if (!chk.ok) return json({ error: 'not-refundable', reason: chk.reason }, 409);
      const c = await cancelOrder(env, order, '고객 바로 환불(7일 이내·미열람)');
      if (!c.ok) return json({ error: c.error === 'not-configured' ? 'not-configured' : 'refund-failed' }, 502);
      return json({ ok: true, canceled_at: c.at });
    } catch { return json({ error: 'commerce-unavailable' }, 503); }
  }
  // 영수증(카드 매출전표): 본인 포트원 주문만. 결제사에 그때그때 물어 주소를 받는다(저장하지 않음)
  if (body && body.action === 'receipt') {
    const orderId = typeof body.orderId === 'string' && /^mt\w{6,62}$/.test(body.orderId) ? body.orderId : '';
    if (!orderId) return json({ error: 'bad-order' }, 400);
    try {
      const order = ((await sbRest(env, `commerce_orders?select=order_id,status,payment_key&order_id=eq.${encodeURIComponent(orderId)}&user_id=eq.${encodeURIComponent(member.id)}`)) || [])[0];
      if (!order || !SHOWN.includes(order.status)) return json({ error: 'not-found' }, 404);
      if (!String(order.payment_key || '').startsWith(PORTONE_PREFIX) || !portoneReady(env)) return json({ error: 'no-receipt' }, 404);
      const t = await portoneCall(env, `payments/${encodeURIComponent(orderId)}?storeId=${encodeURIComponent(env.PORTONE_STORE_ID)}`);
      const url = t.ok && t.data ? safeHttps(t.data.receiptUrl) : null;
      return url ? json({ ok: true, url }) : json({ error: 'no-receipt' }, t.ok ? 404 : 502);
    } catch { return json({ error: 'commerce-unavailable' }, 503); }
  }
  // 저장한 사주 지우기: 회원의 저장본과, 그 사주로 한 주문에 남은 출생 입력을 지운다(구매 권한은 그대로)
  if (body && body.action === 'forget') {
    if (!/^[0-9a-f]{8}$/.test(body.ref || '')) return json({ error: 'bad-ref' }, 400);
    try {
      const saved = (await sbRest(env, `member_sajus?select=saju_key&user_id=eq.${encodeURIComponent(member.id)}`)) || [];
      const hit = saved.find(s => s.saju_key.slice(3, 11) === body.ref); if (!hit) return json({ error: 'not-found' }, 404);
      const k = encodeURIComponent(hit.saju_key), u = encodeURIComponent(member.id);
      await sbRest(env, `member_sajus?user_id=eq.${u}&saju_key=eq.${k}`, { method: 'DELETE', headers: { prefer: 'return=minimal' } });
      await sbRest(env, `commerce_orders?user_id=eq.${u}&saju_key=eq.${k}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ birth: null }) });
      return json({ ok: true });
    } catch { return json({ error: 'commerce-unavailable' }, 503); }
  }
  let rows;
  try {
    // canceled_amount(부분 환불 금액, 20261207 마이그레이션) 칸이 아직 없으면 빼고 다시 읽는다
    const q = cols => sbRest(env, `commerce_orders?select=${cols}&user_id=eq.${encodeURIComponent(member.id)}&order=created_at.desc&limit=100`), COLS = 'order_id,product_id,saju_key,product_name,saju_label,worlds,amount,status,method,payment_key,created_at,paid_at,canceled_at';
    // 쿠폰 칸(list_amount·discount, 20261208)도 없으면 빼고 다시 읽는다
    try { rows = await q(COLS + ',canceled_amount,list_amount,discount'); } catch { try { rows = await q(COLS + ',canceled_amount'); } catch { rows = await q(COLS); } }
  } catch { return json({ error: 'commerce-unavailable' }, 503); }
  const fresh = Date.now() - 30 * 60000;
  // 고객 화면에 필요한 칸만 골라 담는다(조회식이 바뀌어도 사주 식별값·회원 id 가 새지 않게)
  // ref: 사주 식별값의 앞 8자리(저장한 사주의 ref 와 같은 값) — 마이페이지가 이름표가 아니라 이 값으로 주문과 저장한 사주를 짝짓는다(2026-12-07). 이용권(사주 없음)은 null
  const pick = o => ({ order_id: o.order_id, product_name: o.product_name, saju_label: o.saju_label, ref: /^sj_[0-9a-f]{8}/.test(String(o.saju_key || '')) ? o.saju_key.slice(3, 11) : null, worlds: o.worlds, amount: o.amount, status: o.status, method: o.method, created_at: o.created_at, paid_at: o.paid_at, canceled_at: o.canceled_at, canceled_amount: o.status === 'partial_canceled' ? (o.canceled_amount || null) : o.status === 'canceled' ? (o.canceled_amount || o.amount) : null, pass: isPassOrder(o), discount: o.discount || 0, list_amount: o.discount ? o.list_amount || null : null, free: o.status !== 'pending' && o.amount === 0, receipt: String(o.payment_key || '').startsWith(PORTONE_PREFIX), access_until: o.status === 'paid' && o.paid_at ? accessUntil(o.paid_at) : null });   // access_until: 이용 기간 끝(결제일부터 12개월, 이용약관 제6조)   // receipt: 영수증 버튼 표시(결제 키 자체는 내려 보내지 않는다). viewed_at 은 아래에서 붙인다
  const orders = (rows || []).filter(o => SHOWN.includes(o.status) || (o.status === 'pending' && Date.parse(o.created_at) > fresh)).slice(0, 50).map(pick);
  // 주문별 첫 유료 장 열람 시각(환불 가능 여부 판단)
  let viewed = {}; try { viewed = await viewedByOrder(env, orders.map(o => o.order_id)); } catch { viewed = {}; }
  orders.forEach(o => { o.viewed_at = viewed[o.order_id] || null; });
  // 궁합 이용권: 쓴 횟수와 지금 바로 환불받을 금액(7일 이내·남은 횟수만큼). 화면은 이 값으로 '남은 N회 환불(X원)' 단추를 그린다
  const passPaid = orders.filter(o => o.pass && o.status === 'paid');
  if (passPaid.length) {
    try {
      const kv = kvOf(env), use = kv ? await passUsages(kv, { memberId: member.id, passIds: await passList(env, member.id) }) : {};
      for (const o of passPaid) { const u = use[o.order_id]; if (!u) continue; o.pass_used = u.used; o.pass_size = u.size; const r = passRefund(o, u); o.refund_amount = r.ok ? r.amount : 0; }
    } catch { }
  }
  // 구매한 사주(저장된 출생 입력) + 그 사주로 열려 있는 주제: '이 사주로 바로 읽기'
  let sajus = [];
  try {
    const [saved, ents] = await Promise.all([
      sbRest(env, `member_sajus?select=saju_key,label,birth&user_id=eq.${encodeURIComponent(member.id)}`),
      sbRest(env, `commerce_entitlements?select=saju_key,world&user_id=eq.${encodeURIComponent(member.id)}&revoked_at=is.null&granted_at=gt.${encodeURIComponent(accessSince())}`),
    ]);
    const worldsBy = {}; for (const e of ents || []) (worldsBy[e.saju_key] = worldsBy[e.saju_key] || new Set()).add(e.world);
    // 2026-12-07: 이용 기간이 끝났거나 환불한 사주도 저장본은 보여 준다(그래야 '저장 삭제'로 지울 수 있다). 그런 사주는 expired: true · worlds: []
    sajus = (saved || []).filter(s => s && typeof s.saju_key === 'string').map(s => ({ ref: s.saju_key.slice(3, 11), label: s.label || null, birth: s.birth || null, worlds: worldsBy[s.saju_key] ? [...worldsBy[s.saju_key]].sort() : [], expired: !worldsBy[s.saju_key] }));
  } catch { sajus = []; }
  let names = {}; try { const a = await worldAccess(env); for (const [id, w] of Object.entries(a)) if (w.name) names[id] = w.name; } catch { names = {}; }
  // 내 쿠폰(2026-12-11): 이 회원 전용 쿠폰(후기 보상 등). 표·칸이 없으면 빈 목록
  let coupons = []; try { coupons = await memberCoupons(env, member.id); } catch { coupons = []; }
  return json({ member: { email: member.email, provider: member.provider }, orders, sajus, worldNames: names, coupons }, 200);
}
