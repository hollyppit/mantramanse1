// 토스 '오늘의 운 확인하기' 매일 알림(functions/_toss-push.js, /api/toss/push, workers/toss-push-cron.js) 시험:
// 설정 검사·관리자만·세션·신청/해지·캘린더와 같은 십신·옛 타로 번들 막기·대량 발송 2,500건 나누기·하루 한 번·비밀 머리글·시험 보내기·사이트 잠금 예외.
// 토스 API 는 가짜 mTLS 로 흉내 낸다. 실행: node tests/toss-push-sim.cjs
const assert = require('assert');
(async () => {
  const T = await import('../functions/_toss.js');
  const P = await import('../functions/_toss-push.js');
  const Api = await import('../functions/api/toss/push.js');
  const Gate = await import('../functions/_site-gate.js');
  const Cron = await import('../workers/toss-push-cron.js');

  const store = new Map(), metas = new Map();
  const KV = {
    get: async (k, t) => { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
    put: async (k, v, o) => { store.set(k, v); if (o && o.metadata) metas.set(k, o.metadata); }, delete: async k => { store.delete(k); },
    list: async ({ prefix, cursor }) => { const all = [...store.keys()].filter(k => k.startsWith(prefix)).sort(), at = +(cursor || 0), page = all.slice(at, at + 1000); return { keys: page.map(name => ({ name, metadata: metas.get(name) })), list_complete: at + 1000 >= all.length, cursor: String(at + 1000) }; },
  };
  const bulks = [], singles = []; let failBulk = false;
  const MTLS = { fetch: async (url, init) => {
    const path = new URL(url).pathname, body = JSON.parse(init.body || '{}');
    const ok = n => new Response(JSON.stringify({ resultType: 'SUCCESS', success: { msgCount: n, sentPushCount: n } }), { status: 200 });
    if (path.endsWith('/messenger/send-bulk-message')) {
      if (failBulk) return new Response(JSON.stringify({ resultType: 'FAIL', error: { errorCode: 'INVALID_PARAMETER' } }), { status: 400 });
      assert.ok(body.contextList.length >= 1 && body.contextList.length <= 2500, '한 번에 1~2,500건'); bulks.push(body); return ok(body.contextList.length);
    }
    if (path.endsWith('/messenger/send-message')) { assert.ok(init.headers['x-toss-user-key']); singles.push({ uk: init.headers['x-toss-user-key'], body }); return ok(1); }
    return new Response('{}', { status: 404 });
  } };
  const SECRET = 'cron-secret-1234567890';
  const env = { GLOSSARY_KV: KV, TOSS_MTLS: MTLS, TOSS_SESSION_SECRET: 'test-secret-xyz', ADMIN_PASSWORD: 'adminpw', TOSS_PUSH_SECRET: SECRET };
  const ORIGIN = 'https://mantra-fortune.apps.tossmini.com';
  const req = (method, body, headers = {}) => new Request('https://mantrafortune.com/api/toss/push', { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  const call = async (method, body, headers) => { const r = await Api['onRequest' + method[0] + method.slice(1).toLowerCase()]({ request: req(method, body, headers), env }); return { status: r.status, body: await r.json() }; };
  const user = (body, origin = ORIGIN) => call('POST', { kind: 'luck', ds: 3, ...body }, { origin });
  const luckOf = ds => P.dailyLuck(ds, P.kstDate()).tg, sub = (u, ds = 5) => { store.set(P.SUB_PREFIX + u, JSON.stringify({ ds })); metas.set(P.SUB_PREFIX + u, { ds }); };
  const admin = (method, body, pw = 'adminpw') => call(method, body, { authorization: 'Bearer ' + pw });

  // 오늘의 십신 = 일진 캘린더(engine.js ilun)의 그날 천간 십신. 일간 10가지 × 여러 달 전부 대조
  require('../engine.js'); const M = globalThis.Manse, TGL = require('../ten-god-luck.js');
  assert.deepEqual(P.HINT, TGL.DAY, '그날 한 줄 = ten-god-luck.js DAY');
  for (const v of Object.values(P.HINT)) assert.ok(v.endsWith('날'));
  const stems = new Set(); let n = 0;
  for (let i = 0; i < 10; i++) {
    const ch = M.compute({ year: 1990, month: 5, day: 1 + i, hour: 12, minute: 0, calendar: 'solar', leap: false, gender: 'M', lon: 126.98, timeMode: 'lmt', jasi: 'jeong' }), ds = ch.pillars.day.s; stems.add(ds);
    for (const [y, m] of [[2026, 12], [2027, 1], [2027, 2], [2028, 2], [2028, 3], [2031, 10]]) M.ilun(ch, y, m).forEach((il, k) => {
      const l = P.dailyLuck(ds, y + '-' + String(m).padStart(2, '0') + '-' + String(k + 1).padStart(2, '0')); assert.equal(l.tg, il.stemTG, y + '-' + m + '-' + (k + 1) + ' 일간 ' + ds); n++;
    });
  }
  assert.equal(stems.size, 10); assert.ok(n > 1700);
  assert.deepEqual(P.contextOf({ tg: '편관', hint: P.HINT['편관'] }), { luck: '편관', hint: '압박과 마감이 몰리기 쉬운 날' });
  assert.equal(P.kstDate(Date.UTC(2026, 11, 17, 23, 0)), '2026-12-18', 'UTC 23시 = 한국 다음 날 8시');

  // 설정: 관리자만, 코드 검사
  assert.equal((await admin('GET', null, 'wrong')).status, 401);
  assert.equal((await admin('PUT', { on: true })).status, 400, '코드 없이 켜기 거절');
  assert.equal((await admin('PUT', { code: 'daily-luck' })).status, 400, 'mantra-fortune- 로 시작해야');
  assert.equal((await admin('PUT', { code: 'mantra-fortune-a b' })).status, 400);

  const s42 = await T.makeSession(env, 42), s7 = await T.makeSession(env, 7);
  // 코드 없으면 신청 못 함, 상태는 ready:false
  let r = await user({ session: s42, action: 'status' });
  assert.equal(r.status, 200); assert.equal(r.body.ready, false); assert.equal(r.body.subscribed, false);
  assert.equal((await user({ session: s42, action: 'on' })).status, 409);
  // 세션·출처·행동
  assert.equal((await user({ action: 'status' })).status, 401);
  assert.equal((await user({ session: s42, action: 'status' }, 'https://evil.example')).status, 403);
  assert.equal((await user({ session: s42, action: 'zzz' })).status, 400);

  // 코드만 넣음(매일 발송은 꺼짐) → 신청 가능, 발송은 안 함
  r = await admin('PUT', { code: 'mantra-fortune-daily-luck' });
  assert.equal(r.status, 200); assert.equal(r.body.on, false); assert.equal(r.body.version, 1);
  r = await user({ session: s42, action: 'status' });
  assert.deepEqual([r.body.ready, r.body.code], [true, 'mantra-fortune-daily-luck']);
  r = await user({ session: s42, action: 'on' }); assert.equal(r.body.subscribed, true); assert.equal(r.body.sent, undefined, '시험 꺼짐 → 바로 보내지 않음');
  assert.equal((await user({ session: s42, action: 'status' })).body.subscribed, true);
  r = await call('POST', { action: 'run' }, { 'x-push-secret': SECRET }); assert.equal(r.body.skipped, 'off'); assert.equal(bulks.length, 0);

  // 일간 번호가 이상하면 거절 · 옛 타로 번들(kind 없음)에는 준비 안 됨으로 답해 신청 카드를 숨기고 신청도 막는다
  for (const ds of [undefined, null, -1, 10, 2.5, '3']) assert.equal((await user({ session: s7, action: 'on', ds })).status, 400, 'ds ' + ds);
  r = await user({ session: s42, action: 'status', kind: undefined }); assert.deepEqual([r.body.ready, r.body.code, r.body.subscribed], [false, null, false]);
  assert.equal((await user({ session: s7, action: 'on', kind: undefined })).status, 409);
  assert.equal((await user({ session: s42, action: 'status' })).body.ds, 3);
  store.set('toss:push:sub:777', '{}'); store.set('toss:push:cfg', JSON.stringify({ on: true, code: 'mantra-fortune-old' }));   // 옛 타로 명단·설정은 읽지 않는다

  // 시험 보내기: 신청 순간 그 사람에게 한 번
  await admin('PUT', { test: true });
  r = await user({ session: s7, action: 'on' }); assert.equal(r.body.sent, true); assert.equal(singles.length, 1);
  assert.equal(singles[0].uk, '7'); assert.equal(singles[0].body.templateSetCode, 'mantra-fortune-daily-luck');
  assert.equal(singles[0].body.context.luck, luckOf(3));
  await admin('PUT', { test: false });

  // 해지
  r = await user({ session: s7, action: 'off' }); assert.equal(r.body.subscribed, false);
  assert.equal((await user({ session: s7, action: 'status' })).body.subscribed, false);

  // 매일 발송 켜기 + 비밀 머리글
  await admin('PUT', { on: true });
  assert.equal((await call('POST', { action: 'run' })).status, 403, '머리글 없으면 거절');
  assert.equal((await call('POST', { action: 'run' }, { 'x-push-secret': 'wrong-secret-12345678' })).status, 403);
  assert.equal((await user({ session: s42, action: 'run' })).status, 403, '회원 세션으로는 발송 못 함');
  // 신청자 50명 미만(42 하나) → 대량 발송 대신 한 명씩(send-message)
  const s0 = singles.length;
  r = await call('POST', { action: 'run' }, { 'x-push-secret': SECRET });
  assert.equal(r.body.subs, 1); assert.equal(r.body.sent, 1); assert.equal(bulks.length, 0, '50명 미만은 대량 발송 안 씀');
  assert.equal(singles.length, s0 + 1); assert.equal(singles[s0].uk, '42'); assert.equal(singles[s0].body.context.luck, luckOf(3));
  store.delete(P.RUN_PREFIX ? P.RUN_PREFIX + P.kstDate() : 'toss:luck:run:' + P.kstDate());
  // 49명 → 모두 한 명씩
  for (let u = 900; u < 948; u++) sub(u);
  r = await call('POST', { action: 'run' }, { 'x-push-secret': SECRET });
  assert.equal(r.body.subs, 49); assert.equal(r.body.sent, 49); assert.equal(bulks.length, 0); assert.equal(singles.length, s0 + 50);
  store.delete('toss:luck:run:' + P.kstDate()); for (let u = 900; u < 948; u++) store.delete(P.SUB_PREFIX + u);
  // 신청자 5,001명(42 포함) → 3묶음(2,500·2,500·1)
  for (let u = 1000; u < 6000; u++) sub(u);
  store.set(P.SUB_PREFIX + 'bad-key', '{}');   // 이상한 키는 건너뜀
  r = await call('POST', { action: 'run' }, { 'x-push-secret': SECRET });
  assert.equal(r.status, 200); assert.equal(r.body.subs, 5001); assert.equal(r.body.sent, 5001); assert.equal(r.body.failed, 0);
  assert.deepEqual(bulks.map(b => b.contextList.length), [2500, 2500, 1]);
  const all = bulks.flatMap(b => b.contextList), me = all.find(x => x.userKey === 42);
  assert.ok(me, 'userKey 는 숫자로'); assert.equal(me.context.luck, luckOf(3));
  assert.ok(all.every(x => x.context && x.context.luck && x.context.hint));
  // 같은 날 두 번째는 건너뜀, 관리자 force 만 다시
  r = await call('POST', { action: 'run' }, { 'x-push-secret': SECRET }); assert.equal(r.body.skipped, 'already'); assert.equal(bulks.length, 3);
  r = await call('POST', { action: 'run', force: true }, { 'x-push-secret': SECRET }); assert.equal(r.body.skipped, 'already', 'Worker 는 force 못 씀');
  r = await admin('POST', { action: 'run', dry: true }); assert.equal(r.body.dry, true); assert.equal(r.body.subs, 5001); assert.equal(bulks.length, 3);
  r = await admin('POST', { action: 'run', force: true }); assert.equal(r.body.sent, 5001); assert.equal(bulks.length, 6);
  // 관리자 GET: 신청자 수·오늘 카드 예·비밀값 있음
  r = await admin('GET'); assert.equal(r.body.subs, 5002); assert.equal(r.body.secret, true); assert.equal(r.body.sample.length, 3);

  // 전부 실패한 날은 기록하지 않아 다시 부르면 재시도
  const tomorrow = Date.now() + 86400000;
  failBulk = true; r = await P.runDaily(env, {}, tomorrow); assert.equal(r.ok, false); assert.equal(r.sent, 0); assert.ok(r.errors.length);
  failBulk = false; r = await P.runDaily(env, {}, tomorrow); assert.equal(r.sent, 5001);

  // Worker: 사이트를 비밀 머리글로 부른다
  let seen = null;
  await Cron.callRun({ TOSS_PUSH_SECRET: SECRET }, async (url, init) => { seen = { url, init }; return new Response('{"ok":true}'); });
  assert.equal(seen.url, 'https://mantrafortune.com/api/toss/push'); assert.equal(seen.init.headers['x-push-secret'], SECRET); assert.equal(JSON.parse(seen.init.body).action, 'run');

  // 사이트 잠금 예외
  const locked = { SITE_GATE_PASSWORD: 'pw' };
  assert.equal(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/push', { method: 'POST' }), locked), null, '/api/toss/push 는 사이트 잠금 예외');
  assert.notEqual(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/pushx', { method: 'POST' }), locked), null);
  console.log('toss-push-sim 통과 · 대량 묶음', bulks.length, '· 단건', singles.length);
})().catch(e => { console.error(e); process.exit(1); });
