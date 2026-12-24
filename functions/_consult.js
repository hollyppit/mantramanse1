// 전문가 상담 공용(2026-12-24). 상담자 1명(원장), 1회 30분, 예약 결제. 파일명이 _ 로 시작해 라우트가 아니다.
// 표: supabase/migrations/20261224_consult.sql · 설정(KV 'consult:config'): 받는지 여부, 요일별 시작 시각, 쉬는 날, 며칠 앞까지·몇 시간 전까지.
// 예약이 살아 있는지는 주문으로 판단: 결제 완료(paid) 또는 30분이 안 된 결제 대기(pending). 환불·취소·만료는 따로 손대지 않아도 시간이 다시 열린다.
import { kvOf } from './_store.js';
import { sbRest } from './_commerce.js';
import { solapiBaseReady, sendAlimtalk, normPhone } from './_solapi.js';

export const CONFIG_KEY = 'consult:config';
export const PRODUCT_ID = 'cs30';
export const CONSULT_WORLD = 'cs';
export const CONSULT_KEY = 'consult';   // 구매 권한의 saju_key 자리(사주와 무관)
export const MINUTES = 30;
export const HOLD_MIN = 30;             // 결제창에 머무는 동안 시간을 잡아 두는 분
export const EXT_ID = 'cs30x';         // 상담 연장 상품
export const EXT_MIN = 30;              // 한 번에 늘어나는 분
export const EXT_LATE_MIN = 15;         // 끝난 뒤에도 연장 결제를 받는 분
export const END_TEXT = '상담 시간이 끝나 자동으로 연락이 끊겼습니다';
export const CANCEL_HOURS = 24;         // 손님 스스로 취소·환불: 상담 24시간 전까지
export const MSG_MAX = 2000;
const KST = 9 * 3600000, DAY = 86400000, enc = encodeURIComponent;
export const DEFAULT_CONFIG = { open: false, weekly: { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 0: [] }, off: [], days: 14, leadHours: 12 };

export function cleanConfig(c) {
  c = c && typeof c === 'object' ? c : {};
  const weekly = {};
  for (let d = 0; d < 7; d++) weekly[d] = [...new Set((Array.isArray(c.weekly && c.weekly[d]) ? c.weekly[d] : []).map(t => String(t).trim()).filter(t => /^([01]\d|2[0-3]):(00|30)$/.test(t)))].sort();
  const num = (v, lo, hi, def) => Number.isFinite(+v) && v !== '' && v != null ? Math.max(lo, Math.min(hi, Math.round(+v))) : def;
  return { open: !!c.open, weekly, off: [...new Set((Array.isArray(c.off) ? c.off : []).map(String).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().slice(-200), days: num(c.days, 1, 60, 14), leadHours: num(c.leadHours, 0, 168, 12) };
}
export async function loadConfig(env) {
  const kv = kvOf(env); let v = null;
  try { v = kv ? await kv.get(CONFIG_KEY, 'json') : null; } catch { v = null; }
  return cleanConfig(v || DEFAULT_CONFIG);
}
export async function saveConfig(env, c) { const v = cleanConfig(c); await kvOf(env).put(CONFIG_KEY, JSON.stringify(v)); return v; }

// 설정으로 만든 예약 가능 시각(ISO, 한국 시간 기준)
export function slotsFrom(config, now = Date.now()) {
  if (!config.open) return [];
  const out = [], min = now + config.leadHours * 3600000, start = Math.floor((now + KST) / DAY);
  for (let i = 0; i <= config.days; i++) {
    const d = new Date((start + i) * DAY), ymd = d.toISOString().slice(0, 10);
    if (config.off.includes(ymd)) continue;
    for (const t of config.weekly[d.getUTCDay()] || []) {
      const at = Date.parse(`${ymd}T${t}:00+09:00`);
      if (at >= min) out.push(new Date(at).toISOString());
    }
  }
  return out;
}

export const startOf = b => Date.parse(b.started_at || b.slot_at);
export const endOf = b => b.end_at ? Date.parse(b.end_at) : startOf(b) + MINUTES * 60000;
const STEP = 30 * 60000, BOOKING_COLS = 'id,order_id,slot_at,created_at,done_at,started_at,end_at';
const alive = async (env, now) => {
  const rows = (await sbRest(env, `consult_bookings?select=${BOOKING_COLS}&released=is.false&slot_at=gt.${enc(new Date(now - DAY).toISOString())}&limit=500`)) || [];
  const orders = await ordersById(env, rows.map(r => r.order_id));
  return rows.map(r => ({ ...r, state: stateOf(r, orders[r.order_id], now) }));
};
export async function ordersById(env, ids) {
  const list = [...new Set(ids.filter(id => /^mt\w{6,62}$/.test(String(id))))]; if (!list.length) return {};
  const rows = await sbRest(env, `commerce_orders?select=order_id,status,amount,created_at,is_test&order_id=in.(${list.join(',')})`);
  return Object.fromEntries((rows || []).map(o => [o.order_id, o]));
}
// 예약 상태: 'paid'(확정) · 'done'(상담 끝) · 'hold'(결제 중) · 'canceled'
export function stateOf(booking, order, now = Date.now()) {
  if (order && order.status === 'paid') return booking.done_at ? 'done' : 'paid';
  if (order && order.status === 'pending' && now - Date.parse(order.created_at) < HOLD_MIN * 60000) return 'hold';
  if (!order && now - Date.parse(booking.created_at) < 2 * 60000) return 'hold';   // 예약 행을 넣고 주문을 넣기 직전
  return 'canceled';
}
// 죽은 예약(취소·만료 주문)은 released 로 바꾼다. 살아 있는 예약의 시각 모음을 돌려준다
export async function takenSlots(env, now = Date.now()) {
  const rows = await alive(env, now), live = rows.filter(r => r.state !== 'canceled');
  // 결제 중이거나 아직 반영 안 된 연장도 그 시간을 차지한다
  const pend = live.length ? (await sbRest(env, `consult_extensions?select=order_id,booking_id&applied_at=is.null&booking_id=in.(${live.map(r => r.id).join(',')})`)) || [] : [];
  const extOrders = await ordersById(env, pend.map(x => x.order_id));
  const extra = {}; for (const x of pend) { const o = extOrders[x.order_id]; if (o && (o.status === 'paid' || (o.status === 'pending' && now - Date.parse(o.created_at) < HOLD_MIN * 60000))) extra[x.booking_id] = (extra[x.booking_id] || 0) + EXT_MIN * 60000; }
  const taken = new Set(), dead = rows.filter(r => r.state === 'canceled').map(r => r.id);
  for (const r of live) {
    taken.add(new Date(r.slot_at).toISOString());
    for (let t = Math.floor(Date.parse(r.slot_at) / STEP) * STEP; t < endOf(r) + (extra[r.id] || 0); t += STEP) taken.add(new Date(t).toISOString());
  }
  if (dead.length) await sbRest(env, `consult_bookings?id=in.(${dead.join(',')})`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ released: true }) });
  return taken;
}
export async function openSlots(env, now = Date.now()) {
  const config = await loadConfig(env), all = slotsFrom(config, now); if (!all.length) return [];
  const taken = await takenSlots(env, now);
  return all.filter(s => !taken.has(s));
}
export const cleanText = (s, max) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);

// 주문 만들기 전에 시간을 잡는다. 반환 { ok, id } 또는 { ok: false, error }
// 상담 전화를 걸 번호: 0으로 시작하는 국내 번호 9~11자리(+82 는 0 으로). 아니면 빈 값
export const cleanPhone = v => { const n = String(v == null ? '' : v).replace(/[\s().-]/g, '').replace(/^\+82/, '0').replace(/^00/, '0'); return /^0\d{8,10}$/.test(n) ? n : ''; };
export async function holdSlot(env, { userId, orderId, input, birth, now = Date.now() }) {
  const b = input && typeof input === 'object' ? input : {};
  if (b.agree !== true) return { ok: false, error: 'agree-required' };
  const mode = b.mode === 'chat' ? 'chat' : 'phone';
  const slot = typeof b.slot === 'string' && !Number.isNaN(Date.parse(b.slot)) ? new Date(b.slot).toISOString() : '';
  const phone = cleanPhone(b.phone);   // 전화·채팅 모두: 알림톡으로 상담방 링크를 보낸다
  if (!phone) return { ok: false, error: 'phone-required' };
  const config = await loadConfig(env);
  if (!config.open) return { ok: false, error: 'consult-closed' };
  if (!slot || !(await openSlots(env, now)).includes(slot)) return { ok: false, error: 'slot-taken' };
  try {
    const r = await sbRest(env, 'consult_bookings', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify([{ user_id: userId, order_id: orderId, slot_at: slot, mode, name: cleanText(b.name, 30), phone, question: cleanText(b.question, 1000), birth, consent_at: new Date(now).toISOString() }]) });
    return { ok: true, id: r && r[0] && r[0].id, slot };
  } catch (e) { return { ok: false, error: /supabase-409|23505/.test(String(e && e.message)) ? 'slot-taken' : 'commerce-unavailable' }; }
}
export const dropHold = async (env, orderId) => {
  for (const t of ['consult_bookings', 'consult_extensions']) await sbRest(env, `${t}?order_id=eq.${enc(orderId)}`, { method: 'DELETE', headers: { prefer: 'return=minimal' } });
};

// ── 끝 알림과 연장
const say = (env, bookingId, body) => sbRest(env, 'consult_messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify([{ booking_id: bookingId, sender: 'system', kind: 'text', body }]) });
const claim = async (env, query, patch) => ((await sbRest(env, query, { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify(patch) })) || []).length > 0;
const hhmm = ms => new Date(ms + KST).toISOString().slice(11, 16);
export const sayStarted = (env, b) => say(env, b.id, `상담을 시작했어요. ${hhmm(endOf(b))}까지예요.`);
// 결제된 연장을 반영하고, 시간이 끝났으면 알림을 한 번만 남긴다. 화면이 채팅을 읽어 갈 때마다 부른다(따로 도는 예약 작업이 없다)
export async function refresh(env, booking, state, now = Date.now()) {
  if (state !== 'paid') return booking;
  let b = booking;
  const pend = (await sbRest(env, `consult_extensions?select=order_id&booking_id=eq.${b.id}&applied_at=is.null`)) || [];
  const orders = await ordersById(env, pend.map(x => x.order_id));
  for (const x of pend) {
    if (!orders[x.order_id] || orders[x.order_id].status !== 'paid') continue;
    if (!await claim(env, `consult_extensions?order_id=eq.${enc(x.order_id)}&applied_at=is.null`, { applied_at: new Date(now).toISOString() })) continue;
    const end = Math.max(endOf(b), now) + EXT_MIN * 60000, patch = { end_at: new Date(end).toISOString(), end_notified_at: null };
    await sbRest(env, `consult_bookings?id=eq.${b.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify(patch) });
    b = { ...b, ...patch };
    await say(env, b.id, `상담 시간이 ${EXT_MIN}분 연장됐어요. ${hhmm(end)}까지예요.`);
  }
  // 전화 상담은 통화를 시작하기 전에는 '끊겼다'고 알리지 않는다
  if (((b.mode || 'phone') === 'chat' || b.started_at || b.end_at) && now >= endOf(b) && !b.end_notified_at && await claim(env, `consult_bookings?id=eq.${b.id}&end_notified_at=is.null`, { end_notified_at: new Date(now).toISOString() })) {
    await say(env, b.id, END_TEXT);
    b = { ...b, end_notified_at: new Date(now).toISOString() };
  }
  return b;
}
// 연장할 수 있는 때: 상담이 시작된 뒤부터 끝나고 15분까지, 뒤 시간에 다른 예약이 없을 때
export async function extendable(env, b, state, now = Date.now()) {
  if (state !== 'paid' || now < startOf(b) || now >= endOf(b) + EXT_LATE_MIN * 60000) return { ok: false, error: 'extend-closed' };
  const from = Math.max(endOf(b), now), to = from + EXT_MIN * 60000;
  const clash = (await alive(env, now)).some(o => o.id !== b.id && o.state !== 'canceled' && Date.parse(o.slot_at) < to && endOf(o) > from);
  return clash ? { ok: false, error: 'next-booked' } : { ok: true };
}
export async function holdExtension(env, { userId, orderId, input, now = Date.now() }) {
  const id = input && input.booking;
  if (!isUuid(id)) return { ok: false, error: 'extend-closed' };
  const b = ((await sbRest(env, `consult_bookings?select=*&id=eq.${id}&user_id=eq.${enc(userId)}`)) || [])[0];
  if (!b) return { ok: false, error: 'extend-closed' };
  const can = await extendable(env, b, stateOf(b, (await ordersById(env, [b.order_id]))[b.order_id], now), now);
  if (!can.ok) return can;
  await sbRest(env, 'consult_extensions', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify([{ order_id: orderId, booking_id: b.id }]) });
  return { ok: true };
}

// 손님 스스로 환불: 확정된 예약이고 상담 24시간 전까지
export async function consultRefundCheck(env, order, now = Date.now()) {
  if (order.status !== 'paid') return { ok: false, reason: 'not-paid' };
  if (order.amount === 0) return { ok: false, reason: 'free' };
  if (((await sbRest(env, `consult_extensions?select=order_id&order_id=eq.${enc(order.order_id)}`)) || []).length) return { ok: false, reason: 'consult-extension' };
  const r = ((await sbRest(env, `consult_bookings?select=slot_at,done_at&order_id=eq.${enc(order.order_id)}`)) || [])[0];
  if (r && (r.done_at || Date.parse(r.slot_at) - now < CANCEL_HOURS * 3600000)) return { ok: false, reason: 'consult-too-late' };
  return { ok: true };
}
export const canUserSend = (booking, state, now = Date.now()) => state === 'paid' && now < endOf(booking);
export async function messagesOf(env, bookingId, after = 0) {
  return (await sbRest(env, `consult_messages?select=id,sender,kind,body,call_id,created_at&booking_id=eq.${bookingId}&id=gt.${Math.max(0, Math.floor(+after) || 0)}&order=id.asc&limit=500`)) || [];
}
export const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ''));

// 음성 인식 결과(단어마다 화자) → 말한 사람이 바뀔 때마다 한 줄. 첫 화자를 상담자로 본다(틀리면 관리자 화면에서 바꾼다)
export function linesFromWords(words) {
  const out = []; let first = null;
  for (const w of Array.isArray(words) ? words : []) {
    if (!w || typeof w.text !== 'string') continue;
    if (w.type === 'audio_event') continue;
    const sp = w.speaker_id == null ? 'speaker_0' : String(w.speaker_id);
    if (w.type === 'spacing') { if (out.length) out[out.length - 1].body += w.text; continue; }
    if (first === null) first = sp;
    const sender = sp === first ? 'advisor' : 'user', last = out[out.length - 1];
    if (last && last.sender === sender && last.body.length + w.text.length < 1500) last.body += (/\s$/.test(last.body) ? '' : ' ') + w.text;
    else out.push({ sender, body: w.text });
  }
  return out.map(x => ({ sender: x.sender, body: x.body.replace(/\s+/g, ' ').trim() })).filter(x => x.body);
}

// 한 사람 녹음의 단어들 → 1.5초 넘게 쉬면 끊어 한 줄. at = 그 줄이 시작한 때(초)
export function utterances(words) {
  const out = []; let end = 0;
  for (const w of Array.isArray(words) ? words : []) {
    if (!w || typeof w.text !== 'string' || w.type === 'audio_event' || w.type === 'spacing' || !w.text.trim()) continue;
    const at = +w.start || 0, last = out[out.length - 1];
    if (last && at - end < 1.5 && last.body.length + w.text.length < 1500) last.body += ' ' + w.text.trim();
    else out.push({ at, body: w.text.trim() });
    end = +w.end || at;
  }
  return out;
}

// ── 앱 안 음성 통화(원장이 걸고 손님이 받는다)
export const RING_MS = 180000;           // 이 시간 안에 안 받으면 울림을 멈춘다
export const SDP_MAX = 20000;
export const cleanSdp = v => typeof v === 'string' && v.length <= SDP_MAX && v.startsWith('v=0') && v.includes('m=audio') ? v : '';
// 앱 안 음성 통화는 꺼 둔다(2026-12-24, 전화 상담은 원장이 아톡으로 건다). 다시 켜려면 Cloudflare 값 CONSULT_INAPP=1
export const inAppCall = env => String(env.CONSULT_INAPP || '') === '1';
// 통화를 걸 수 있는 때: 전화 상담, 예약 10분 전부터 끝날 때까지. 원장이 늦어 아직 시작하지 않았으면 하루까지
export const canCall = (b, state, now = Date.now()) => state === 'paid' && (b.mode || 'phone') === 'phone' && now >= Date.parse(b.slot_at) - 600000 && (b.started_at || b.end_at ? now < endOf(b) : now < Date.parse(b.slot_at) + DAY);
export async function latestCall(env, bookingId) {
  return ((await sbRest(env, `consult_calls?select=id,offer,answer,ended_at,created_at&booking_id=eq.${bookingId}&order=created_at.desc&limit=1`)) || [])[0] || null;
}
export const endCall = (env, bookingId, id) => sbRest(env, `consult_calls?booking_id=eq.${bookingId}&ended_at=is.null${id ? `&id=eq.${id}` : ''}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ ended_at: new Date().toISOString() }) });
// 두 기기가 서로 닿게 해 주는 서버 목록. 중계(TURN) 키가 없으면 주소 찾기(STUN)만 — 일부 통신망에서는 연결이 안 될 수 있다
export async function iceServers(env) {
  if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) {
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 7200 }) });
      const d = await r.json();
      if (r.ok && Array.isArray(d.iceServers)) return { servers: d.iceServers, relay: true };
      console.log('[consult] turn', r.status);
    } catch (e) { console.log('[consult] turn', String(e && e.message || e).slice(0, 120)); }
  }
  return { servers: [{ urls: 'stun:stun.cloudflare.com:3478' }], relay: false };
}

// 손님은 앱을 닫아 두었을 수 있다: 상담방 링크를 알림톡으로 보낸다(템플릿 SOLAPI_TPL_CONSULT, 변수 #{이름}·#{시각}·#{방식}, 버튼 링크는 /report/consult/?call=#{방식}). 2분에 한 번
const slotText = slot => { const t = new Date(Date.parse(slot) + KST).toISOString(); return `${+t.slice(5, 7)}월 ${+t.slice(8, 10)}일 ${t.slice(11, 16)}`; };
const talkVars = b => ({ '#{이름}': b.name || '고객', '#{시각}': slotText(b.slot_at), '#{방식}': b.mode === 'chat' ? 'chat' : 'phone' });
export async function sendCallNotice(env, b, now = Date.now()) {
  if (b.notified_call_at && now - Date.parse(b.notified_call_at) < 120000) return { sent: false, reason: 'recent' };
  const to = normPhone(b.phone);
  if (!to) return { sent: false, reason: 'no-mobile' };
  if (!solapiBaseReady(env) || !env.SOLAPI_TPL_CONSULT) return { sent: false, reason: 'not-configured' };
  const res = await sendAlimtalk(env, to, talkVars(b), env.SOLAPI_TPL_CONSULT, { sms: true });
  if (!res.ok) { console.log('[consult] alimtalk', res.code, res.message); return { sent: false, reason: 'failed' }; }
  await sbRest(env, `consult_bookings?id=eq.${b.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ notified_call_at: new Date(now).toISOString() }) });
  return { sent: true };
}
// 하루 전·10분 전 알림(템플릿 SOLAPI_TPL_CONSULT_REMIND, 변수 #{이름}·#{시각}). 카카오톡으로 못 보내면 문자로
export async function sendReminder(env, b) {
  const to = normPhone(b.phone);
  if (!to || !solapiBaseReady(env) || !env.SOLAPI_TPL_CONSULT_REMIND) return { sent: false };
  const res = await sendAlimtalk(env, to, talkVars(b), env.SOLAPI_TPL_CONSULT_REMIND, { sms: true });
  if (!res.ok) console.log('[consult] remind', res.code, res.message);
  return { sent: res.ok };
}
