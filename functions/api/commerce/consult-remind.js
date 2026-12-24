// POST /api/commerce/consult-remind — 상담 하루 전·5분 전 알림(2026-12-24).
// 부르는 쪽: Supabase pg_cron(5분마다, 마이그레이션 20261224_consult) — 머리말 x-cron-key = Secret CRON_SECRET. 관리자 Bearer 도 된다(수동 실행).
// 전화·채팅 모두 알림톡(SOLAPI_TPL_CONSULT_REMIND, 전달 실패 시 문자). 알림톡을 보낼 수 없으면 메일.
import { json, isAdmin } from '../../_lib.js';
import { sbRest, supabaseReady } from '../../_commerce.js';
import { mailConsultRemind } from '../../_mail.js';
import { ordersById, stateOf, sendReminder } from '../../_consult.js';

const same = async (a, b) => {
  if (!a || !b) return false;
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
  const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0;
};
const MIN = 60000, HOUR = 3600000;

export async function onRequestPost({ request, env }) {
  const cron = String(env.CRON_SECRET || '');
  if (!isAdmin(request, env) && !(cron.length >= 24 && await same(request.headers.get('x-cron-key'), cron))) return json({ error: 'unauthorized' }, 401);
  if (!supabaseReady(env)) return json({ error: 'not-configured' }, 503);
  const now = Date.now(), at = t => encodeURIComponent(new Date(t).toISOString());
  const rows = (await sbRest(env, `consult_bookings?select=*&released=is.false&slot_at=gt.${at(now - 5 * MIN)}&slot_at=lt.${at(now + 24 * HOUR)}&limit=200`)) || [];
  const orders = await ordersById(env, rows.map(r => r.order_id));
  let sent = 0;
  for (const b of rows) {
    if (stateOf(b, orders[b.order_id], now) !== 'paid') continue;
    const left = Date.parse(b.slot_at) - now;
    // 5분 전(5분마다 돌고 예약 시각은 정각·30분이라 6분 안이면 보낸다). 하루 전은 1시간보다 더 남았고 예약한 지 1시간이 지난 것만
    const col = left <= 6 * MIN ? 'reminded_soon_at' : left > HOUR && now - Date.parse(b.created_at) > HOUR ? 'reminded_day_at' : '';
    if (!col || b[col]) continue;
    const got = await sbRest(env, `consult_bookings?id=eq.${b.id}&${col}=is.null`, { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ [col]: new Date(now).toISOString() }) });
    if (!got || !got.length) continue;   // 다른 실행이 먼저 찍었다
    // 알림톡(안 되면 메일)
    try { if ((await sendReminder(env, b)).sent || await mailConsultRemind(env, b.user_id, { slot: b.slot_at })) sent++; } catch (e) { console.log('[consult-remind]', String(e && e.message || e).slice(0, 120)); }
  }
  return json({ ok: true, checked: rows.length, sent });
}
