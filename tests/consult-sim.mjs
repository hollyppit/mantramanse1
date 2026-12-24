// 전문가 상담(2026-12-24) 검사:  node tests/consult-sim.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { setup } from './consult-mock.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(root, p)).href);
const C = await imp('functions/_consult.js'), consult = await imp('functions/api/consult.js'), admin = await imp('functions/api/commerce/consult-admin.js');
const orderApi = await imp('functions/api/commerce/order.js'), confirmApi = await imp('functions/api/commerce/confirm.js'), mineApi = await imp('functions/api/commerce/mine.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('실패:', m); } };

const { env, state } = setup();
const call = async (api, body, headers = { 'x-member-token': 't' }, method = 'POST', url = 'https://x.test/api') => {
  const init = { method, headers: { ...headers } };
  if (body instanceof FormData) init.body = body; else if (body) { init.body = JSON.stringify(body); init.headers['content-type'] = 'application/json'; }
  const r = await (method === 'GET' ? api.onRequestGet : api.onRequestPost)({ request: new Request(url, init), env });
  return { status: r.status, j: await r.json() };
};
const ADMIN = { authorization: 'Bearer admin-test-pw' };

// 설정 전에는 닫혀 있다
env.CONSULT_INAPP = '1';   // 앱 안 통화 검사(기본은 꺼짐 — 아래에서 꺼진 상태도 본다)
let r = await call(consult, { action: 'info' }, {}); ok(r.j.open === false && !r.j.slots.length, '기본은 닫힘');
ok((await call(admin, { action: 'config', config: {} }, {})).status === 401, '관리자 인증');
const weekly = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, ['14:00', '14:30', '14:15']]));
r = await call(admin, { action: 'config', config: { open: true, weekly, days: 7, leadHours: 30 } }, ADMIN); ok(r.j.config.weekly[1].join() === '14:00,14:30', '정각·30분만');
r = await call(consult, { action: 'info' }, {}); ok(r.j.open && r.j.price === 50000 && r.j.slots.length >= 10, '열림·가격·시간');
const slot = r.j.slots[0];
ok(Date.parse(slot) - Date.now() >= 30 * 3600000 && new Date(Date.parse(slot) + 9 * 3600000).getUTCHours() === 14, '여유 시간·한국 시각');

// 예약: 동의 없으면 거절, 동의하면 시간이 잡힌다
const order = body => call(orderApi, { productId: 'cs30', consult: { phone: '010-1234-5678', ...body } });
ok((await order({ slot, agree: true, phone: '' })).j.error === 'phone-required', '번호 필요');
ok((await order({ slot, agree: true, phone: '1234' })).j.error === 'phone-required' && C.cleanPhone('+82 10-1234-5678') === '01012345678', '전화번호 확인');
ok((await order({ slot, agree: false })).j.error === 'agree-required', '동의 필요');
r = await order({ slot, agree: true, name: '민수', question: '이직 시기', birth: { year: 1992, month: 3, day: 14, hour: 14, gender: 'M' } });
ok(r.status === 200 && r.j.amount === 50000, '주문 ' + JSON.stringify(r.j));
const orderId = r.j.orderId;
ok((await order({ slot, agree: true })).j.error === 'slot-taken', '같은 시간 두 번 예약 금지');
ok(!(await call(consult, { action: 'info' }, {})).j.slots.includes(slot), '잡힌 시간은 안 보임');
ok(state.db.consult_bookings.length === 1, '예약 한 줄');
r = await call(consult, { action: 'mine' }); ok(r.j.items.length === 1 && r.j.items[0].state === 'hold', '결제 중');
const id = r.j.items[0].id;
ok((await call(consult, { action: 'send', id, body: '안녕' })).status === 403, '결제 전에는 못 씀');

r = await call(confirmApi, { paymentId: orderId }); ok(r.j.ok, '결제 확인 ' + JSON.stringify(r.j));
ok(state.db.commerce_entitlements.some(e => e.world === 'cs' && e.saju_key === 'consult'), '권한 기록');
r = await call(consult, { action: 'mine' }); ok(r.j.items[0].state === 'paid' && r.j.items[0].canSend, '확정');

// 채팅
ok((await call(consult, { action: 'send', id, body: '   ' })).j.error === 'empty', '빈 글');
ok((await call(consult, { action: 'send', id, body: '안녕하세요' })).j.ok, '손님 메시지');
ok((await call(admin, { action: 'send', id, body: '반갑습니다' }, ADMIN)).j.ok, '원장 답장');
r = await call(consult, { action: 'messages', id, after: 0 }); ok(r.j.items.length === 2 && r.j.items[1].sender === 'advisor', '대화 순서');
ok((await call(consult, { action: 'messages', id, after: r.j.items[0].id })).j.items.length === 1, 'after 뒤만');
state.who = '00000000-0000-0000-0000-0000000000b2';
ok((await call(consult, { action: 'messages', id })).status === 404, '남의 상담은 못 봄');
state.who = '00000000-0000-0000-0000-0000000000a1';

// 통화 녹음 → 채팅
state.stt = [{ text: '네', type: 'word', speaker_id: 'speaker_0' }, { text: ' ', type: 'spacing', speaker_id: 'speaker_0' }, { text: '말씀하세요', type: 'word', speaker_id: 'speaker_0' }, { text: '이직이', type: 'word', speaker_id: 'speaker_1' }, { text: '고민이에요', type: 'word', speaker_id: 'speaker_1' }];
const fd = new FormData(); fd.append('id', id); fd.append('file', new Blob([new Uint8Array(100)], { type: 'audio/mp4' }), 'call.m4a');
r = await call(admin, fd, ADMIN); ok(r.j.lines === 2, '녹음 두 줄 ' + JSON.stringify(r.j));
r = await call(consult, { action: 'messages', id }); const calls = r.j.items.filter(m => m.kind === 'call');
ok(calls.length === 2 && calls[0].sender === 'advisor' && calls[0].body === '네 말씀하세요' && calls[1].body === '이직이 고민이에요', '통화 글 ' + JSON.stringify(calls.map(c => c.body)));
await call(admin, { action: 'swap', id, call: calls[0].call_id }, ADMIN);
r = await call(consult, { action: 'messages', id }); ok(r.j.items.filter(m => m.kind === 'call')[0].sender === 'user', '화자 바꾸기');
r = await call(admin, null, ADMIN, 'GET'); ok(r.j.bookings.length === 1 && r.j.bookings[0].name === '민수' && r.j.bookings[0].birth.year === 1992 && r.j.bookings[0].phone === '01012345678', '관리자 목록');

// 상담 시간이 지나면 손님은 못 쓰고 읽기만
const b = state.db.consult_bookings[0], keep = b.slot_at;
b.slot_at = new Date(Date.now() - 31 * 60000).toISOString();
ok((await call(consult, { action: 'send', id, body: '더 물어요' })).status === 409, '시간 지나면 닫힘');
ok((await call(consult, { action: 'messages', id })).j.items.length >= 4, '기록은 봄');

ok(state.db.consult_messages.every(x => x.body !== C.END_TEXT), '통화 시작 전에는 끊김 알림 없음');
state.db.consult_bookings[0].started_at = new Date(Date.now() - 31 * 60000).toISOString();
// 끝 알림: 30분이 지나면 채팅방에 한 번만 남는다
r = await call(consult, { action: 'messages', id }); await call(consult, { action: 'messages', id });
ok(state.db.consult_messages.filter(m => m.body === C.END_TEXT).length === 1 && r.j.canSend === false && r.j.canExtend === true && r.j.extendPrice === 30000, '끝 알림 한 번·연장 가능 ' + JSON.stringify([r.j.canSend, r.j.canExtend]));
// 연장 결제 → 다시 열린다
const extOrder = await call(orderApi, { productId: 'cs30x', consult: { booking: id } }); ok(extOrder.status === 200 && extOrder.j.amount === 30000, '연장 주문 ' + JSON.stringify(extOrder.j));
ok((await call(consult, { action: 'messages', id })).j.canSend === false, '결제 전에는 그대로');
await call(confirmApi, { paymentId: extOrder.j.orderId });
r = await call(consult, { action: 'messages', id }); ok(r.j.canSend && r.j.endsAt - Date.now() > 29 * 60000 && r.j.items.some(m => m.sender === 'system' && m.body.includes('연장')), '연장 반영');
ok((await call(mineApi, { action: 'refund', orderId: extOrder.j.orderId })).j.reason === 'consult-extension', '연장은 직접 환불 안 됨');
const bk = state.db.consult_bookings[0];
bk.end_at = new Date(Date.now() - 1000).toISOString();
await call(consult, { action: 'messages', id });
ok(state.db.consult_messages.filter(m => m.body === C.END_TEXT).length === 2, '연장 뒤에도 끝 알림');
// 뒤 시간에 다른 예약이 있으면 연장 불가
bk.end_at = null; bk.slot_at = new Date(Date.parse(slot) - 30 * 60000).toISOString();
state.db.consult_bookings.push({ id: '10000000-0000-0000-0000-000000000099', user_id: 'x', order_id: 'mtother000001', slot_at: slot, released: false, created_at: new Date().toISOString() });
state.db.commerce_orders.push({ order_id: 'mtother000001', status: 'paid', amount: 1, created_at: new Date().toISOString() });
bk.slot_at = new Date(Date.now() - 20 * 60000).toISOString(); state.db.consult_bookings[state.db.consult_bookings.length - 1].slot_at = new Date(Date.now() + 15 * 60000).toISOString();
ok((await call(orderApi, { productId: 'cs30x', consult: { booking: id } })).j.error === 'next-booked', '뒤 예약이 있으면 연장 불가');
state.db.consult_bookings.pop(); state.db.commerce_orders.pop();
// 원장이 '시작'을 누르면 그때부터 30분
bk.end_at = null; bk.started_at = null; bk.slot_at = new Date(Date.now() - 5 * 60000).toISOString();
ok((await call(admin, { action: 'start', id }, ADMIN)).j.ok, '상담 시작');
r = await call(admin, null, ADMIN, 'GET', 'https://x.test/api?id=' + id); ok(r.j.started && r.j.endsAt - Date.now() > 29 * 60000, '시작부터 30분 ' + JSON.stringify([r.j.started, r.j.endsAt]));
bk.started_at = null; bk.end_at = null;
// 앱 통화: 원장이 걸고 손님이 받는다
bk.slot_at = new Date(Date.now() - 60000).toISOString(); bk.started_at = null; bk.end_at = null;
const sdp = 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
ok((await call(admin, { action: 'ice', id }, ADMIN)).j.relay === false, '중계 키 없으면 STUN 만');
ok((await call(admin, { action: 'call', id, offer: 'x' }, ADMIN)).status === 400, '잘못된 연결 정보');
const dialed = await call(admin, { action: 'call', id, offer: sdp }, ADMIN), callId = dialed.j.call;
ok(dialed.j.notice.reason === 'not-configured', '알림톡 설정 없으면 알려 줌');
Object.assign(env, { SOLAPI_API_KEY: 'k', SOLAPI_API_SECRET: 's', SOLAPI_PFID: 'p', SOLAPI_SENDER: '0212345678', SOLAPI_TPL_CONSULT: 'tpl' });
const realFetch = global.fetch, sentTalk = [];
global.fetch = (u, init) => String(u).includes('api.solapi.com') ? (sentTalk.push(JSON.parse(init.body).message), Promise.resolve(new Response('{}'))) : realFetch(u, init);
ok((await call(admin, { action: 'notify', id }, ADMIN)).j.notice.sent && sentTalk[0].to === '01012345678' && sentTalk[0].kakaoOptions.variables['#{이름}'] === '민수', '알림톡 발송 ' + JSON.stringify(sentTalk));
ok((await call(admin, { action: 'notify', id }, ADMIN)).j.notice.reason === 'recent', '2분에 한 번');
global.fetch = realFetch;
r = await call(consult, { action: 'messages', id }); ok(r.j.call && r.j.call.offer === sdp, '손님에게 전화가 옴');
ok((await call(consult, { action: 'answer', id, call: callId, answer: sdp })).j.ok, '받기');
ok((await call(consult, { action: 'answer', id, call: callId, answer: sdp })).status === 409, '두 번 받기 안 됨');
r = await call(admin, null, ADMIN, 'GET', 'https://x.test/api?id=' + id); ok(r.j.call.answer === sdp, '원장이 응답을 받음');
state.byTrack = { me: [{ text: '여보세요', type: 'word', start: 0.1, end: 0.6 }, { text: '그렇군요', type: 'word', start: 9, end: 9.5 }], them: [{ text: '네', type: 'word', start: 2, end: 2.3 }, { text: '안녕하세요', type: 'word', start: 2.4, end: 3 }] };
const seg = new FormData(); seg.append('id', id); seg.append('call', callId); seg.append('me', new Blob(['me']), 'me.webm'); seg.append('them', new Blob(['them']), 'them.webm');
r = await call(admin, seg, ADMIN); ok(r.j.lines === 3, '따로 녹음 → 세 줄 ' + JSON.stringify(r.j));
const spoken = state.db.consult_messages.filter(x => x.call_id === callId).map(x => x.sender + ':' + x.body);
ok(spoken.join('|') === 'advisor:여보세요|user:네 안녕하세요|advisor:그렇군요', '말한 순서·사람 ' + spoken.join('|'));
await call(consult, { action: 'hangup', id, call: callId });
r = await call(admin, null, ADMIN, 'GET', 'https://x.test/api?id=' + id); ok(r.j.ended === callId && !r.j.call, '손님이 끊음');
const { withSecurity } = await imp('functions/_middleware.js');
const policy = p => withSecurity(new Request('https://x.test' + p), new Response('')).headers.get('permissions-policy');
ok(policy('/report/consult/').includes('microphone=(self)') && policy('/report/admin/').includes('microphone=(self)') && policy('/report/').includes('microphone=()'), '마이크는 상담·관리자 화면만');
bk.started_at = null;
// 하루 전·5분 전 알림
const remind = await imp('functions/api/commerce/consult-remind.js');
Object.assign(env, { CRON_SECRET: 'x'.repeat(32), SOLAPI_TPL_CONSULT_REMIND: 'tpl2' });
const reminded = []; const base = global.fetch;
global.fetch = (u, init) => String(u).includes('api.solapi.com') ? (reminded.push(JSON.parse(init.body).message), Promise.resolve(new Response('{}'))) : base(u, init);
ok((await call(remind, {}, {})).status === 401, '알림은 비밀값 필요');
const cronH = { 'x-cron-key': 'x'.repeat(32) };
bk.slot_at = new Date(Date.now() + 5 * 3600000).toISOString(); bk.created_at = new Date(Date.now() - 2 * 3600000).toISOString();
ok((await call(remind, {}, cronH)).j.sent === 1 && reminded[0].kakaoOptions.templateId === 'tpl2' && reminded[0].kakaoOptions.disableSms === false, '하루 전 알림·문자 대체');
ok((await call(remind, {}, cronH)).j.sent === 0, '한 번만');
bk.slot_at = new Date(Date.now() + 9 * 60000).toISOString();
ok((await call(remind, {}, cronH)).j.sent === 0, '5분보다 이르면 안 보냄');
bk.slot_at = new Date(Date.now() + 5 * 60000).toISOString();
ok((await call(remind, {}, cronH)).j.sent === 1 && (await call(remind, {}, cronH)).j.sent === 0, '5분 전 알림 한 번');
bk.slot_at = new Date(Date.now() + 5 * 60000).toISOString(); bk.mode = 'chat'; bk.reminded_soon_at = null;
await call(remind, {}, cronH); ok(reminded.at(-1).kakaoOptions.variables['#{방식}'] === 'chat', '채팅 상담도 알림톡');
bk.mode = 'phone';
// 꺼 두면(기본) 앱 통화는 걸리지도 받아지지도 않는다
delete env.CONSULT_INAPP;
ok((await call(consult, { action: 'info' }, {})).j.inApp === false, '꺼짐 표시');
ok((await call(admin, { action: 'call', id, offer: 'x' }, ADMIN)).status === 409, '꺼지면 못 걺');
ok((await call(consult, { action: 'ice', id })).status === 409, '꺼지면 손님도 못 받음');
global.fetch = base;
// 채팅 상담은 전화번호 없이 예약
// 환불: 24시간 안이면 거절, 그 전이면 되고 시간이 다시 열린다
b.slot_at = new Date(Date.now() + 3600000).toISOString();
r = await call(mineApi, { action: 'refund', orderId }); ok(r.j.reason === 'consult-too-late', '24시간 안 환불 거절 ' + JSON.stringify(r.j));
b.slot_at = keep;
r = await call(mineApi, { action: 'refund', orderId }); ok(r.j.ok, '환불 ' + JSON.stringify(r.j));
ok((await call(consult, { action: 'info' }, {})).j.slots.includes(slot), '환불 뒤 시간 다시 열림');
ok((await call(consult, { action: 'mine' })).j.items.length === 0, '취소된 예약은 안 보임');
ok((await call(consult, { action: 'send', id, body: 'x' })).status === 403, '환불 뒤 채팅 닫힘');
ok((await order({ slot, agree: true })).status === 200, '같은 시간 다시 예약');

// 결제창을 닫고 30분이 지난 예약은 풀린다
const last = state.db.commerce_orders[state.db.commerce_orders.length - 1]; last.created_at = new Date(Date.now() - 31 * 60000).toISOString();
ok((await call(consult, { action: 'info' }, {})).j.slots.includes(slot), '오래된 결제 대기는 풀림');

r = await call(consult, { action: 'info' }, {}); ok((await order({ slot: r.j.slots[2], agree: true, mode: 'chat', phone: '' })).j.error === 'phone-required' && (await order({ slot: r.j.slots[2], agree: true, mode: 'chat' })).status === 200 && state.db.consult_bookings.at(-1).mode === 'chat', '채팅 상담 예약');
ok(C.linesFromWords([]).length === 0 && C.cleanConfig(null).open === false, '빈 값');
if (fails) { console.log(fails + '건 실패'); process.exit(1); } console.log('consult-sim OK');
