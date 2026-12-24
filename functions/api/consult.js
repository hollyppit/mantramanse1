// POST /api/consult — 전문가 상담(손님). 2026-12-24
//   { action: 'info' }                      → { open, price, minutes, slots } (로그인 없이)
//   { action: 'mine' }                      → 내 예약(확정·결제 중·끝남)          (헤더 x-member-token)
//   { action: 'messages', id, after }       → 내 예약의 채팅(after 번호 뒤)
//   { action: 'send', id, body }            → 채팅 보내기(상담 끝 시각까지. 연장하면 늘어난다)
// 예약·결제는 /api/commerce/order (productId 'cs30', consult: { slot, name, mode, phone, question, birth, agree }).
// 연장 결제는 productId 'cs30x', consult: { booking }.
import { json } from '../_lib.js';
import { memberCheck, sbRest, supabaseReady, loadProducts, payReady } from '../_commerce.js';
import { mailConsultAdmin } from '../_mail.js';
import { inAppCall, PRODUCT_ID, MINUTES, MSG_MAX, loadConfig, openSlots, ordersById, stateOf, canUserSend, messagesOf, isUuid, cleanText, EXT_ID, EXT_MIN, endOf, startOf, refresh, extendable, RING_MS, cleanSdp, canCall, latestCall, endCall, iceServers } from '../_consult.js';

const NOTIFY_GAP = 10 * 60000, SEND_LIMIT = 300;
export async function onRequestPost({ request, env, waitUntil }) {
  let b; try { b = await request.json(); } catch { b = null; }
  if (!b || typeof b !== 'object') return json({ error: 'bad-payload' }, 400);
  if (!supabaseReady(env)) return json({ error: 'not-configured' }, 503);
  try {
    if (b.action === 'info') {
      const config = await loadConfig(env), p = (await loadProducts(env)).find(x => x.id === PRODUCT_ID);
      const open = !!(config.open && p && p.active && p.price > 0 && payReady(env));
      return json({ inApp: inAppCall(env), open, price: open ? p.price : 0, minutes: MINUTES, slots: open ? await openSlots(env) : [] });
    }
    const mc = await memberCheck(request, env), member = mc.member;
    if (!member) return mc.unavailable ? json({ error: 'auth-unavailable' }, 503) : json({ error: 'login-required' }, 401);
    const uid = encodeURIComponent(member.id), now = Date.now();
    if (b.action === 'mine') {
      const rows = (await sbRest(env, `consult_bookings?select=*&user_id=eq.${uid}&order=slot_at.desc&limit=30`)) || [];
      const orders = await ordersById(env, rows.map(r => r.order_id));
      const items = [];
      for (let r of rows) {
        const state = stateOf(r, orders[r.order_id], now); if (state === 'canceled') continue;
        if (state === 'paid' && now - Date.parse(r.slot_at) > -600000 && now - Date.parse(r.slot_at) < 86400000) r = await refresh(env, r, state, now);
        items.push({ id: r.id, order_id: r.order_id, slot: r.slot_at, mode: r.mode || 'phone', question: r.question, state, canSend: canUserSend(r, state, now) });
      }
      return json({ ok: true, items });
    }
    if (!['messages', 'send', 'ice', 'answer', 'hangup'].includes(b.action)) return json({ error: 'bad-action' }, 400);
    if (!isUuid(b.id)) return json({ error: 'bad-payload' }, 400);
    let r = ((await sbRest(env, `consult_bookings?select=*&id=eq.${b.id}&user_id=eq.${uid}`)) || [])[0];
    if (!r) return json({ error: 'not-found' }, 404);
    const state = stateOf(r, (await ordersById(env, [r.order_id]))[r.order_id], now);
    if (state !== 'paid' && state !== 'done') return json({ error: 'not-paid' }, 403);
    r = await refresh(env, r, state, now);
    const canSend = canUserSend(r, state, now);
    if (b.action === 'messages') {
      const ext = (await loadProducts(env)).find(x => x.id === EXT_ID), sell = !!(ext && ext.active && ext.price > 0 && payReady(env));
      const canExtend = sell && (await extendable(env, r, state, now)).ok;
      let call = null;
      if (inAppCall(env) && canCall(r, state, now)) { const x = await latestCall(env, r.id); if (x && !x.ended_at) call = { id: x.id, offer: !x.answer && now - Date.parse(x.created_at) < RING_MS ? x.offer : null }; }
      return json({ inApp: inAppCall(env), call, started: !!(r.started_at || r.end_at), ok: true, canSend, state, mode: r.mode || 'phone', now, startsAt: startOf(r), endsAt: endOf(r), canExtend, extendPrice: canExtend ? ext.price : 0, extendMinutes: EXT_MIN, items: await messagesOf(env, r.id, b.after) });
    }
    if (b.action === 'hangup') { if (isUuid(b.call)) await endCall(env, r.id, b.call); return json({ ok: true }); }
    if (b.action === 'ice' || b.action === 'answer') {
      if (!inAppCall(env) || !canCall(r, state, now)) return json({ error: 'closed' }, 409);
      if (b.action === 'ice') { const ice = await iceServers(env); return json({ ok: true, iceServers: ice.servers }); }
      const sdp = cleanSdp(b.answer); if (!sdp || !isUuid(b.call)) return json({ error: 'bad-payload' }, 400);
      const hit = await sbRest(env, `consult_calls?id=eq.${b.call}&booking_id=eq.${r.id}&answer=is.null&ended_at=is.null`, { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ answer: sdp }) });
      return hit && hit.length ? json({ ok: true }) : json({ error: 'call-gone' }, 409);
    }
    if (!canSend) return json({ error: 'closed' }, 409);
    const body = cleanText(b.body, MSG_MAX); if (!body) return json({ error: 'empty' }, 400);
    const sent = (await sbRest(env, `consult_messages?select=id&booking_id=eq.${r.id}&sender=eq.user&limit=${SEND_LIMIT}`)) || [];
    if (sent.length >= SEND_LIMIT) return json({ error: 'too-many' }, 429);
    const saved = await sbRest(env, 'consult_messages', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify([{ booking_id: r.id, sender: 'user', kind: 'text', body }]) });
    // 원장에게 새 메시지 메일(10분에 한 번만). 실패해도 메시지는 저장됐다
    if (!r.notified_admin_at || now - Date.parse(r.notified_admin_at) > NOTIFY_GAP) {
      const job = (async () => { if (await mailConsultAdmin(env, { slot: r.slot_at, name: r.name, body })) await sbRest(env, `consult_bookings?id=eq.${r.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ notified_admin_at: new Date(now).toISOString() }) }); })().catch(() => null);
      if (typeof waitUntil === 'function') waitUntil(job); else await job;
    }
    return json({ ok: true, item: saved && saved[0] });
  } catch (e) { console.log('[consult]', String(e && e.message || e).slice(0, 160)); return json({ error: 'consult-unavailable' }, 503); }
}
