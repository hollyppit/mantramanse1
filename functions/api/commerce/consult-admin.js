// 전문가 상담 관리(원장). Authorization: Bearer <관리자 비밀번호>. 2026-12-24
// GET                         → { config, price, bookings(최근·다가오는 100), stt }
// GET  ?id=<예약>&after=<번호> → { items } 채팅
// POST { action: 'config', config } | { action: 'send', id, body } | { action: 'done', id, done } | { action: 'swap', id, call } | { action: 'remove-call', id, call }
// POST (multipart) id, file   → 통화 녹음을 글자로 바꿔 채팅에 넣는다(일레븐랩스 음성 인식). 녹음 파일은 저장하지 않는다.
import { json, isAdmin } from '../../_lib.js';
import { sbRest, supabaseReady, loadProducts } from '../../_commerce.js';
import { mailConsultUser } from '../../_mail.js';
import { inAppCall, PRODUCT_ID, MSG_MAX, loadConfig, saveConfig, ordersById, stateOf, messagesOf, linesFromWords, utterances, isUuid, cleanText, endOf, startOf, refresh, sayStarted, cleanSdp, canCall, latestCall, endCall, iceServers, sendCallNotice } from '../../_consult.js';

const STT = 'https://api.elevenlabs.io/v1/speech-to-text', FILE_MAX = 45 * 1024 * 1024, NOTIFY_GAP = 30 * 60000;
const sttModel = env => /^scribe_[\w]{1,30}$/.test(env.ELEVENLABS_STT_MODEL || '') ? env.ELEVENLABS_STT_MODEL : 'scribe_v2';
const denied = () => json({ error: '관리자 인증이 필요합니다' }, 401);
const bookingOf = async (env, id) => isUuid(id) ? ((await sbRest(env, `consult_bookings?select=*&id=eq.${id}`)) || [])[0] : null;
const noTable = e => /consult_(bookings|messages|calls)/.test(String(e && e.message)) ? 'no-table' : 'load-failed';

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return denied();
  const config = await loadConfig(env), product = (await loadProducts(env)).find(p => p.id === PRODUCT_ID);
  const base = { inApp: inAppCall(env), config, price: product && product.active ? product.price : 0, stt: !!env.ELEVENLABS_API_KEY, bookings: [] };
  if (!supabaseReady(env)) return json({ ...base, error: 'not-configured' });
  const u = new URL(request.url), id = u.searchParams.get('id');
  try {
    if (id) { if (!isUuid(id)) return json({ error: 'bad-payload' }, 400); const now = Date.now(); let bk = await bookingOf(env, id); if (!bk) return json({ error: 'not-found' }, 404);
      const state = stateOf(bk, (await ordersById(env, [bk.order_id]))[bk.order_id], now); bk = await refresh(env, bk, state, now);
      const x = await latestCall(env, id);
      return json({ canCall: inAppCall(env) && canCall(bk, state, now), call: inAppCall(env) && x && !x.ended_at ? { id: x.id, answer: x.answer } : null, ended: x && x.ended_at ? x.id : null, state, now, startsAt: startOf(bk), endsAt: endOf(bk), started: !!bk.started_at, items: await messagesOf(env, id, u.searchParams.get('after')) }); }
    const rows = (await sbRest(env, 'consult_bookings?select=*&order=slot_at.desc&limit=100')) || [];
    const orders = await ordersById(env, rows.map(r => r.order_id));
    base.bookings = rows.map(r => ({ id: r.id, order_id: r.order_id, slot: r.slot_at, mode: r.mode || 'phone', name: r.name, phone: r.phone, question: r.question, birth: r.birth, state: stateOf(r, orders[r.order_id]), amount: orders[r.order_id] ? orders[r.order_id].amount : null, test: !!(orders[r.order_id] && orders[r.order_id].is_test) })).filter(x => x.state !== 'canceled');
    return json(base);
  } catch (e) { return json({ ...base, error: noTable(e) }); }
}

async function transcript(request, env) {
  if (!env.ELEVENLABS_API_KEY) return json({ error: '음성 인식 키(ELEVENLABS_API_KEY)가 설정되지 않았습니다' }, 501);
  if (+request.headers.get('content-length') > FILE_MAX + 100000) return json({ error: '녹음 파일은 45MB까지 올릴 수 있어요' }, 413);
  let form; try { form = await request.formData(); } catch { return json({ error: 'bad-payload' }, 400); }
  const r = await bookingOf(env, String(form.get('id') || ''));
  if (!r) return json({ error: '예약을 찾지 못했습니다' }, 404);
  const okFile = f => f && typeof f !== 'string' && f.size > 0;
  const file = form.get('file'), me = form.get('me'), them = form.get('them');
  const split = okFile(me) && okFile(them);   // 앱 통화: 사람별로 따로 녹음한 조각
  if (!split && !okFile(file)) return json({ error: '녹음 파일을 골라 주세요' }, 400);
  if ((split ? me.size + them.size : file.size) > FILE_MAX) return json({ error: '녹음 파일은 45MB까지 올릴 수 있어요' }, 413);
  let lines;
  if (split) {
    const parts = await Promise.all([stt(env, me, false), stt(env, them, false)]);
    const failed = parts.find(p => p.error); if (failed) return json({ error: failed.error }, 502);
    // 말을 시작한 때 순서로 섞는다
    lines = parts.flatMap((p, i) => utterances(p.words).map(u => ({ ...u, sender: i ? 'user' : 'advisor' }))).sort((x, y) => x.at - y.at);
  } else {
    const p = await stt(env, file, true); if (p.error) return json({ error: p.error }, 502);
    lines = linesFromWords(p.words);
    if (!lines.length) return json({ error: '녹음에서 말소리를 찾지 못했습니다' }, 422);
  }
  const call = isUuid(form.get('call')) ? String(form.get('call')) : crypto.randomUUID();
  if (lines.length) await sbRest(env, 'consult_messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify(lines.map(x => ({ booking_id: r.id, sender: x.sender, kind: 'call', body: x.body, call_id: call }))) });
  return json({ ok: true, lines: lines.length });
}

async function stt(env, file, diarize) {
  const fd = new FormData();
  fd.append('model_id', sttModel(env)); fd.append('language_code', 'ko'); fd.append('diarize', String(diarize)); if (diarize) fd.append('num_speakers', '2'); fd.append('timestamps_granularity', 'word'); fd.append('tag_audio_events', 'false');
  fd.append('file', file, 'call');
  const res = await fetch(STT, { method: 'POST', headers: { 'xi-api-key': env.ELEVENLABS_API_KEY }, body: fd });
  let d = null; try { d = await res.json(); } catch { d = null; }
  if (!res.ok || !d || !Array.isArray(d.words)) { console.log('[consult] stt', res.status, JSON.stringify(d).slice(0, 300)); return { error: '녹음을 글자로 바꾸지 못했습니다(음성 인식 ' + res.status + ')' }; }
  return { words: d.words };
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!isAdmin(request, env)) return denied();
  try {
    if (/^multipart\//i.test(request.headers.get('content-type') || '')) return await transcript(request, env);
    let b; try { b = await request.json(); } catch { b = null; }
    if (!b || typeof b !== 'object') return json({ error: 'bad-payload' }, 400);
    if (b.action === 'config') return json({ ok: true, config: await saveConfig(env, b.config) });
    const r = await bookingOf(env, b.id); if (!r) return json({ error: '예약을 찾지 못했습니다' }, 404);
    if (b.action === 'notify') {
      const state = stateOf(r, (await ordersById(env, [r.order_id]))[r.order_id]);
      if (state !== 'paid') return json({ error: '확정된 예약이 아닙니다' }, 409);
      return json({ ok: true, notice: await sendCallNotice(env, r) });
    }
    if (b.action === 'ice' || b.action === 'call') {
      const now = Date.now(), state = stateOf(r, (await ordersById(env, [r.order_id]))[r.order_id], now);
      if (!inAppCall(env)) return json({ error: '앱 안 통화는 꺼 두었습니다. 아톡으로 걸어 주세요' }, 409);
      if (!canCall(r, state, now)) return json({ error: '지금은 통화를 걸 수 없습니다(전화 상담의 예약 10분 전부터 끝날 때까지)' }, 409);
      if (b.action === 'ice') { const ice = await iceServers(env); return json({ ok: true, iceServers: ice.servers, relay: ice.relay }); }
      const offer = cleanSdp(b.offer); if (!offer) return json({ error: 'bad-payload' }, 400);
      await endCall(env, r.id);
      const rows = await sbRest(env, 'consult_calls', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify([{ booking_id: r.id, offer }]) });
      const notice = await sendCallNotice(env, r, now).catch(() => ({ sent: false, reason: 'failed' }));
      return json({ ok: true, call: rows[0].id, notice });
    }
    if (b.action === 'hangup') { await endCall(env, r.id, isUuid(b.call) ? b.call : null); return json({ ok: true }); }
    if (b.action === 'start') {   // 상담 시작: 지금부터 30분을 잰다(예약 10분 전부터)
      const now = Date.now();
      if (r.started_at || r.end_at) return json({ error: 'started' }, 409);
      if (now < Date.parse(r.slot_at) - 600000) return json({ error: 'too-early' }, 409);
      const patch = { started_at: new Date(now).toISOString(), end_notified_at: null };
      await sbRest(env, `consult_bookings?id=eq.${r.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify(patch) });
      await sayStarted(env, { ...r, ...patch });
      // 채팅 상담을 시작하면 손님을 부른다(일반 전화로 시작할 때는 이미 통화 중)
      const notice = r.mode === 'chat' ? await sendCallNotice(env, r, now).catch(() => ({ sent: false, reason: 'failed' })) : null;
      return json({ ok: true, notice });
    }
    if (b.action === 'done') { await sbRest(env, `consult_bookings?id=eq.${r.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ done_at: b.done === false ? null : new Date().toISOString() }) }); return json({ ok: true }); }
    if (b.action === 'swap' || b.action === 'remove-call') {
      if (!isUuid(b.call)) return json({ error: 'bad-payload' }, 400);
      const q = `consult_messages?booking_id=eq.${r.id}&call_id=eq.${b.call}`;
      if (b.action === 'remove-call') { await sbRest(env, q, { method: 'DELETE', headers: { prefer: 'return=minimal' } }); return json({ ok: true }); }
      const rows = (await sbRest(env, q + '&select=id,sender')) || [];
      for (const [from, to] of [['advisor', 'user'], ['user', 'advisor']]) {
        const ids = rows.filter(x => x.sender === from).map(x => +x.id).filter(Number.isInteger);
        if (ids.length) await sbRest(env, `consult_messages?id=in.(${ids.join(',')})`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ sender: to }) });
      }
      return json({ ok: true });
    }
    if (b.action !== 'send') return json({ error: 'bad-action' }, 400);
    const body = cleanText(b.body, MSG_MAX); if (!body) return json({ error: '내용을 적어 주세요' }, 400);
    const now = Date.now();
    await sbRest(env, 'consult_messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify([{ booking_id: r.id, sender: 'advisor', kind: 'text', body }]) });
    // 손님에게 답장 알림 메일(30분에 한 번만)
    if (!r.notified_user_at || now - Date.parse(r.notified_user_at) > NOTIFY_GAP) {
      const job = (async () => { if (await mailConsultUser(env, r.user_id, { slot: r.slot_at })) await sbRest(env, `consult_bookings?id=eq.${r.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ notified_user_at: new Date(now).toISOString() }) }); })().catch(() => null);
      if (typeof waitUntil === 'function') waitUntil(job); else await job;
    }
    return json({ ok: true });
  } catch (e) { console.log('[consult-admin]', String(e && e.message || e).slice(0, 160)); return json({ error: noTable(e) === 'no-table' ? '상담 표가 아직 없습니다(DB 마이그레이션 20261224_consult 필요)' : '처리하지 못했습니다' }, 503); }
}
