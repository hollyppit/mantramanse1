// 토스 미션 프로모션(functions/_toss-promo.js, /api/toss/promo) 시험: 설정 검사·관리자만·세션·미션 확인·한 사람 한 번·
// 애매한 결과 재조회·확실한 실패는 다시 받을 수 있음·동시 요청·사이트 잠금 예외. 토스 API 는 가짜 mTLS 로 흉내 낸다.
// 실행: node tests/toss-promo-sim.cjs
const assert = require('assert');
(async () => {
  const T = await import('../functions/_toss.js');
  const P = await import('../functions/_toss-promo.js');
  const Api = await import('../functions/api/toss/promo.js');
  const Gate = await import('../functions/_site-gate.js');

  const store = new Map();
  const KV = {
    get: async (k, t) => { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
    put: async (k, v) => { store.set(k, v); }, delete: async k => { store.delete(k); },
  };
  let mode = 'ok', resultMode = 'SUCCESS', nKey = 0; const paid = [], calls = [];
  const MTLS = { fetch: async (url, init) => {
    const path = new URL(url).pathname, body = JSON.parse(init.body || '{}'); calls.push(path);
    assert.ok(init.headers['x-toss-user-key'], 'userKey 머리글');
    const ok = success => new Response(JSON.stringify({ resultType: 'SUCCESS', success }), { status: 200 });
    const fail = code => new Response(JSON.stringify({ resultType: 'FAIL', error: { errorCode: code } }), { status: 200 });
    if (path.endsWith('/get-key')) return ok({ key: 'k' + (++nKey) });
    if (path.endsWith('/execute-promotion')) {
      if (mode === 'budget') return fail('4112');
      if (mode === 'odd') return fail('4110');
      if (mode === 'dup') return fail('4113');
      paid.push({ uk: init.headers['x-toss-user-key'], code: body.promotionCode, amount: body.amount, key: body.key });
      return ok({ key: body.key });
    }
    if (path.endsWith('/execution-result')) return ok(resultMode);
    return new Response('{}', { status: 404 });
  } };
  const env = { GLOSSARY_KV: KV, TOSS_MTLS: MTLS, TOSS_SESSION_SECRET: 'test-secret-xyz', ADMIN_PASSWORD: 'adminpw' };
  const ORIGIN = 'https://mantra-fortune.apps.tossmini.com';
  const post = async (body, origin = ORIGIN) => { const r = await Api.onRequestPost({ request: new Request('https://mantrafortune.com/api/toss/promo', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) }), env }); return { status: r.status, body: await r.json() }; };
  const admin = async (method, body, pw = 'adminpw') => { const r = await Api['onRequest' + method[0] + method.slice(1).toLowerCase()]({ request: new Request('https://mantrafortune.com/api/toss/promo', { method, headers: { authorization: 'Bearer ' + pw, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env }); return { status: r.status, body: await r.json() }; };

  // 설정: 관리자만, 검사
  assert.equal((await admin('GET', null, 'wrong')).status, 401);
  assert.equal((await admin('PUT', { login: { on: true } })).status, 400, '코드·금액 없이 켜기 거절');
  assert.equal((await admin('PUT', { login: { code: 'A', amount: 5000 } })).status, 400, '5,000 이상 거절');
  assert.equal((await admin('PUT', { login: { code: 'a b', amount: 10 } })).status, 400, '코드 글자 제한');
  assert.equal((await admin('PUT', { other: {} })).status, 400, '모르는 미션');
  const s42 = await T.makeSession(env, 42), s7 = await T.makeSession(env, 7);

  // 꺼져 있으면 아무것도 안 줌
  let r = await post({ session: s42, mission: 'login' });
  assert.equal(r.status, 200); assert.equal(r.body.granted, false); assert.equal(r.body.reason, 'off'); assert.equal(calls.length, 0);
  // 상태(세션 없이): 켜기 전엔 모두 꺼짐, 코드·금액은 알리지 않음
  let st0 = await post({ action: 'status' });
  assert.equal(st0.status, 200); assert.deepEqual([st0.body.login, st0.body.purchase], [{ on: false }, { on: false }]);
  const put = await admin('PUT', { login: { on: true, code: 'TEST_LOGIN1', amount: 100 }, purchase: { on: true, code: 'BUY1', amount: 500 } });
  assert.equal(put.status, 200); assert.equal(put.body.login.on, true); assert.equal(put.body.version, 1);
  assert.equal((await admin('GET')).body.purchase.amount, 500);
  st0 = await post({ action: 'status' }); assert.deepEqual(st0.body, { ok: true, login: { on: true }, purchase: { on: true } }, '켠 뒤 상태(코드·금액 없음)');
  assert.equal((await post({ action: 'status' }, 'https://evil.example')).status, 403);

  // 세션·출처·미션 이름
  assert.equal((await post({ mission: 'login' })).status, 401);
  assert.equal((await post({ session: s42, mission: 'login' }, 'https://evil.example')).status, 403);
  assert.equal((await post({ session: s42, mission: 'x' })).status, 400);

  // 로그인 미션: 한 사람 한 번
  r = await post({ session: s42, mission: 'login' });
  assert.deepEqual([r.body.granted, r.body.amount], [true, 100]); assert.equal(paid.length, 1); assert.equal(paid[0].code, 'TEST_LOGIN1');
  r = await post({ session: s42, mission: 'login' });
  assert.equal(r.body.granted, false); assert.equal(r.body.already, true); assert.equal(paid.length, 1, '두 번째는 안 줌');
  // 동시에 두 번 눌러도 한 번(앞 요청이 진행 기록을 먼저 남김)
  const [a, b] = await Promise.all([post({ session: s7, mission: 'login' }), post({ session: s7, mission: 'login' })]);
  assert.equal(paid.filter(p => p.uk === '7').length, 1, '동시 요청도 한 번: ' + JSON.stringify([a.body, b.body]));

  // 구매 미션: 구매 기록이 있어야
  r = await post({ session: s42, mission: 'purchase' });
  assert.equal(r.body.reason, 'not-eligible');
  await T.saveUser(env, '42', { ents: [{ sk: 'x', w: 'w2', o: 'ord-1', at: 1, until: Date.now() + 1e9, refunded: true }] });
  assert.equal((await post({ session: s42, mission: 'purchase' })).body.reason, 'not-eligible', '환불된 구매는 미션 아님');
  await T.saveUser(env, '42', { ents: [{ sk: 'x', w: 'w2', o: 'ord-2', at: 1, until: Date.now() + 1e9 }] });

  // 예산 부족: 기록을 지워 나중에 다시 받을 수 있게
  mode = 'budget';
  r = await post({ session: s42, mission: 'purchase' });
  assert.equal(r.body.granted, false); assert.equal(r.body.reason, 'promo-4112'); assert.equal(store.has('toss:promo:purchase:BUY1:42'), false);
  // 애매한 실패(4110): 진행 기록 유지 → 다음 호출은 결과 조회
  mode = 'odd';
  r = await post({ session: s42, mission: 'purchase' });
  assert.equal(r.body.pending, true); assert.equal(JSON.parse(store.get('toss:promo:purchase:BUY1:42')).st, 'pending');
  resultMode = 'PENDING';
  r = await post({ session: s42, mission: 'purchase' });
  assert.equal(r.body.pending, true, '아직 처리 중이면 다시 주지 않음');
  resultMode = 'SUCCESS'; mode = 'ok'; const before = paid.length;
  r = await post({ session: s42, mission: 'purchase' });
  assert.equal(r.body.granted, true); assert.equal(r.body.late, true); assert.equal(paid.length, before, '조회로 확인 — 새로 지급하지 않음');
  assert.equal((await post({ session: s42, mission: 'purchase' })).body.already, true);
  // 조회 결과 FAILED → 새 키로 다시
  await T.saveUser(env, '7', { ents: [{ sk: 'x', w: 'w1', o: 'ord-3', at: 1, until: Date.now() + 1e9 }] });
  mode = 'odd'; await post({ session: s7, mission: 'purchase' });
  mode = 'ok'; resultMode = 'FAILED';
  r = await post({ session: s7, mission: 'purchase' });
  assert.equal(r.body.granted, true); assert.equal(paid.filter(p => p.uk === '7' && p.code === 'BUY1').length, 1);
  // 이미 지급된 키(4113)는 완료로
  await admin('PUT', { login: { code: 'LOGIN2' } }); mode = 'dup';
  r = await post({ session: s42, mission: 'login' });
  assert.equal(r.body.already, true); assert.equal(JSON.parse(store.get('toss:promo:login:LOGIN2:42')).st, 'done');
  // 새 코드 = 새 프로모션 → 다시 받을 수 있음
  mode = 'ok'; await admin('PUT', { login: { code: 'LOGIN3' } });
  assert.equal((await post({ session: s42, mission: 'login' })).body.granted, true);
  // 끄면 멈춤
  await admin('PUT', { login: { on: false } });
  assert.equal((await post({ session: s7, mission: 'login' })).body.reason, 'off');

  // 사이트 잠금 예외
  const locked = { SITE_GATE_PASSWORD: 'pw' };
  assert.equal(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/promo', { method: 'POST' }), locked), null, '사이트 잠금 예외');
  assert.notEqual(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/promox', { method: 'POST' }), locked), null, '다른 경로는 잠김');
  console.log('toss-promo-sim 통과', { 지급: paid.length, 호출: calls.length });
})().catch(e => { console.error(e); process.exit(1); });
