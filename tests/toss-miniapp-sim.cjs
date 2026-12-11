// 토스 미니앱 서버(functions/_toss.js, /api/toss/*) 시험: 세션 서명·CORS·지급 검증·중복 주문·환불·연결 끊기·사이트 잠금 예외.
// 토스 API 는 가짜 mTLS 바인딩(TOSS_MTLS.fetch)으로 흉내 낸다. 실행: node tests/toss-miniapp-sim.cjs
const assert = require('assert');
(async () => {
  const T = await import('../functions/_toss.js');
  const Login = await import('../functions/api/toss/login.js');
  const Grant = await import('../functions/api/toss/grant.js');
  const Access = await import('../functions/api/toss/access.js');
  const C0 = await import('../functions/_commerce.js');
  const Unlink = await import('../functions/api/toss/unlink.js');
  const Gate = await import('../functions/_site-gate.js');
  const SKU = Object.fromEntries(Object.entries(T.DEFAULT_SKU_MAP).map(([k, v]) => [v, k]));   // 웹 상품 id → 토스 상품 ID

  const store = new Map();
  const KV = {
    get: async (k, t) => { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
    put: async (k, v) => { store.set(k, v); }, delete: async k => { store.delete(k); },
  };
  const orders = { 'ord-aaaa-1111': { sku: SKU.w2, status: 'PURCHASED', owner: '42' }, 'ord-bbbb-2222': { sku: SKU.w2, status: 'FAILED', owner: '42' } };
  const calls = [];
  const MTLS = { fetch: async (url, init) => {
    const path = new URL(url).pathname; calls.push(path);
    const ok = success => new Response(JSON.stringify({ resultType: 'SUCCESS', success }), { status: 200 });
    if (path.endsWith('/generate-token')) return JSON.parse(init.body).authorizationCode === 'good' ? ok({ accessToken: 'at' }) : new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
    if (path.endsWith('/login-me')) return ok({ userKey: 42 });
    if (path.endsWith('/get-order-status')) {
      const id = JSON.parse(init.body).orderId, o = orders[id];
      if (!o) return ok({ orderId: id, status: 'NOT_FOUND', purchaserMatched: null });
      if (o.noMatch) return ok({ orderId: id, sku: o.sku, status: o.status });   // 일치 여부 없이 오는 응답
      return ok({ orderId: id, sku: o.sku, status: o.status, purchaserMatched: init.headers['x-toss-user-key'] === o.owner });
    }
    return new Response('{}', { status: 404 });
  } };
  const env = { GLOSSARY_KV: KV, TOSS_MTLS: MTLS, TOSS_SESSION_SECRET: 'test-secret-xyz', TOSS_UNLINK_BASIC: 'Basic dGVzdDp0ZXN0' };
  const ORIGIN = 'https://mantra-fortune.apps.tossmini.com';
  const req = (path, body, origin = ORIGIN, headers = {}) => new Request('https://mantrafortune.com' + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}), ...headers }, body: JSON.stringify(body) });
  const call = async (mod, path, body, origin, headers) => { const r = await mod.onRequestPost({ request: req(path, body, origin, headers), env }); return { status: r.status, body: await r.json(), headers: r.headers }; };

  // 세션: 서명·만료·변조
  const s = await T.makeSession(env, 42);
  assert.deepEqual((await T.readSession(env, s)).userKey, '42');
  assert.equal(await T.readSession(env, s.slice(0, -2) + 'xx'), null, '서명 변조 거절');
  assert.equal(await T.readSession(env, s, Date.now() + 31 * 864e5), null, '만료 거절');
  assert.equal(await T.readSession({ ...env, TOSS_SESSION_SECRET: 'other' }, s), null, '다른 키 거절');

  // 로그인: Origin 제한, 인가 코드 교환
  assert.equal((await call(Login, '/api/toss/login', { authorizationCode: 'good' }, 'https://evil.example')).status, 403);
  assert.equal((await call(Login, '/api/toss/login', { authorizationCode: 'bad' })).status, 401);
  const lg = await call(Login, '/api/toss/login', { authorizationCode: 'good', referrer: 'DEFAULT' });
  assert.equal(lg.status, 200); assert.equal(lg.headers.get('access-control-allow-origin'), ORIGIN);
  const session = lg.body.session; assert.equal((await T.readSession(env, session)).userKey, '42');

  // 지급
  const saju = { pillars: { year: { hanja: '壬申' }, month: { hanja: '丙午' }, day: { hanja: '庚午' }, hour: { hanja: '丙子' } }, gender: 'F' };
  assert.equal((await call(Grant, '/api/toss/grant', { orderId: 'ord-aaaa-1111', sku: SKU.w2, saju })).status, 401, '세션 없으면 거절');
  assert.equal((await call(Grant, '/api/toss/grant', { session, orderId: 'ord-aaaa-1111', sku: 'nope', saju })).body.error, 'unknown-sku');
  assert.equal((await call(Grant, '/api/toss/grant', { session, orderId: 'ord-bbbb-2222', sku: SKU.w2, saju })).body.error, 'not-paid');
  assert.equal((await call(Grant, '/api/toss/grant', { session, orderId: 'ord-aaaa-1111', sku: SKU.w3, saju })).body.error, 'sku-mismatch');
  const g = await call(Grant, '/api/toss/grant', { session, orderId: 'ord-aaaa-1111', sku: SKU.w2, saju });
  assert.equal(g.status, 200, JSON.stringify(g.body)); assert.equal(g.body.ents.length, 1); assert.equal(g.body.ents[0].w, 'w2');
  const yr = (g.body.ents[0].until - g.body.ents[0].at) / 864e5; assert(yr > 360 && yr < 370, '12개월 열림');
  const again = await call(Grant, '/api/toss/grant', { session, orderId: 'ord-aaaa-1111', sku: SKU.w2, saju });
  assert.equal(again.body.already, true); assert.equal(again.body.ents.length, 1, '같은 주문 두 번 지급 안 함');
  // 다른 사람이 같은 주문 번호
  const other = await T.makeSession(env, 77);
  assert.equal((await call(Grant, '/api/toss/grant', { session: other, orderId: 'ord-aaaa-1111', sku: SKU.w2, saju })).body.error, 'order-owner');
  // 남의 주문(아직 안 쓴 것)을 가로채려 하면 purchaserMatched=false 로 거절
  orders['ord-cccc-3333'] = { sku: SKU.w2, status: 'PURCHASED', owner: '42' };
  assert.equal((await call(Grant, '/api/toss/grant', { session: other, orderId: 'ord-cccc-3333', sku: SKU.w2, saju })).body.error, 'order-owner');
  // 구매자 일치가 응답에 없으면(true 확인 안 됨) 내 주문이어도 지급 안 함
  orders['ord-dddd-4444'] = { sku: SKU.w2, status: 'PURCHASED', owner: '42', noMatch: true };
  assert.equal((await call(Grant, '/api/toss/grant', { session, orderId: 'ord-dddd-4444', sku: SKU.w2, saju })).body.error, 'order-owner');

  // 권한 조회·환불 반영(하루 지난 확인)
  assert.equal((await call(Access, '/api/toss/access', { session })).body.ents.length, 1);
  assert.deepEqual((await call(Access, '/api/toss/access', { session, saju })).body.worlds, ['w2'], '이 사주로 열린 세계');
  assert.deepEqual((await call(Access, '/api/toss/access', { session, saju: { ...saju, gender: 'M' } })).body.worlds, [], '다른 사주는 안 열림');

  // 계정에 산 사주의 출생 정보 저장(마이페이지 바로 열기, 2026-12-11): 서버가 직접 계산한 사주로 산 주제가 있을 때만
  {
    const Sajus = await import('../functions/api/toss/sajus.js'), NYK = await import('../functions/_newyear.js');
    const birth = { year: 1990, month: 5, day: 3, hour: 14, minute: 30, calendar: 'solar', leap: false, gender: 'M', lon: 126.98, jasi: 'jeong', timeMode: 'lmt' };
    const ch = globalThis.Manse.compute(birth), hz = p => (p ? { hanja: globalThis.Manse.gzName(p) } : null);
    const bs = { pillars: { year: hz(ch.pillars.year), month: hz(ch.pillars.month), day: hz(ch.pillars.day), hour: hz(ch.pillars.hour) }, gender: 'M' };
    const sk = await NYK.sajuKeyOfBirth(globalThis.Manse, birth);
    assert.equal(sk, await C0.sajuKey(bs), '출생 정보 → 사주 식별값이 구매 때 값과 같음');
    assert.equal((await call(Sajus, '/api/toss/sajus', { action: 'save', birth })).status, 401, '세션 없으면 거절');
    assert.equal((await call(Sajus, '/api/toss/sajus', { session, action: 'save', birth })).body.error, 'not-owned', '산 적 없는 사주는 저장 안 함');
    orders['ord-eeee-5555'] = { sku: SKU.w2, status: 'PURCHASED', owner: '42' };
    assert.equal((await call(Grant, '/api/toss/grant', { session, orderId: 'ord-eeee-5555', sku: SKU.w2, saju: bs })).status, 200);
    assert.equal((await call(Sajus, '/api/toss/sajus', { session, action: 'save', birth: { ...birth, year: 'x' } })).body.error, 'invalid-birth');
    const sv = await call(Sajus, '/api/toss/sajus', { session, action: 'save', birth, label: '<b>나</b>' });
    assert.equal(sv.body.ok, true, JSON.stringify(sv.body)); assert.equal(sv.body.sk, sk);
    const ac = await call(Access, '/api/toss/access', { session });
    assert.equal(ac.body.sajus[sk].birth.year, 1990, '권한 조회에 출생 정보'); assert.equal(ac.body.sajus[sk].label, 'b나/b', '이름 꺾쇠 제거');
    assert.equal(Object.keys(ac.body.sajus).length, 1, '산 사주만');
    assert.deepEqual((await call(Access, '/api/toss/access', { session: other })).body.sajus, {}, '다른 사람에게 안 보임');
    assert.equal((await call(Sajus, '/api/toss/sajus', { session, action: 'delete', sk: 'nope' })).status, 400);
    assert.equal((await call(Sajus, '/api/toss/sajus', { session, action: 'delete', sk })).body.ok, true);
    assert.deepEqual((await call(Access, '/api/toss/access', { session })).body.sajus, {}, '지우면 사라짐');
    assert.equal((await call(Access, '/api/toss/access', { session, saju: bs })).body.worlds[0], 'w2', '지워도 구매 권한은 그대로');
    await call(Sajus, '/api/toss/sajus', { session, action: 'save', birth });
  }

  // 유료 장 잠금(chapterGate): 토스 권한은 서버가 붙인 request.tossUserKey 로만 인정
  const C = await import('../functions/_commerce.js');
  store.set('worlds:config', JSON.stringify({ worlds: [{ id: 'w2', access: 'paid' }, { id: 'w3', access: 'paid' }] }));
  const gateReq = uk => { const r = new Request('https://mantrafortune.com/api/movingtoon-reading', { method: 'POST' }); if (uk) r.tossUserKey = uk; return r; };
  assert.equal((await C.chapterGate(gateReq('42'), env, { topicId: 'wealth', chapterId: 'x-wealth-9', sd: saju })).ok, true, '산 세계는 열림');
  assert.equal((await C.chapterGate(gateReq('42'), env, { topicId: 'love', chapterId: 'x-love-9', sd: saju })).reason, 'purchase', '안 산 세계는 잠김');
  assert.equal((await C.chapterGate(gateReq('42'), env, { topicId: 'wealth', chapterId: 'x-wealth-9', sd: { ...saju, gender: 'M' } })).reason, 'purchase', '다른 사주는 잠김');
  assert.equal((await C.chapterGate(gateReq('-'), env, { topicId: 'wealth', chapterId: 'x-wealth-9', sd: saju })).reason, 'purchase', '로그인 안 한 토스 사용자는 잠김');
  assert.equal((await C.chapterGate(gateReq(null), env, { topicId: 'wealth', chapterId: 'x-wealth-9', sd: saju })).reason, 'login', '토스 표시 없는 웹 요청은 웹 규칙 그대로');
  assert.equal((await C.chapterGate(new Request('https://x/', { method: 'POST', headers: { 'x-toss-user-key': '42' } }), env, { topicId: 'wealth', chapterId: 'x-wealth-9', sd: saju })).reason, 'login', '머리글로 흉내 내도 안 열림');
  assert.equal((await C.chapterGate(gateReq('42'), env, { topicId: 'self', chapterId: 'x-self-1', sd: saju })).ok, true, '무료 세계는 열림');

  // 목차 API: 미니앱 Origin 만, 세계별 유료·무료 장 정보
  const Catalog = await import('../functions/api/toss/catalog.js');
  assert.equal((await call(Catalog, '/api/toss/catalog', {}, 'https://evil.example')).status, 403);
  const cg = await call(Catalog, '/api/toss/catalog', {});
  assert.equal(cg.status, 200); assert(Array.isArray(cg.body.catalog.chapters) && cg.body.catalog.topics.length > 0);
  assert.equal(cg.body.worlds.w2.paid, true); assert.equal(cg.headers.get('access-control-allow-origin'), ORIGIN);
  assert(!JSON.stringify(cg.body.catalog).includes('sourceRuleIds'), '관리자 전용 값 빼고 공개본만');
  assert.deepEqual(cg.body.flags, { flowChapters: false, healthChapters: false, aptChapters: false }, '스위치 기록 없으면 화면 생성 장 꺼짐');
  await KV.put('luckenv:flags', JSON.stringify({ version: 3, flowChapters: true, aptChapters: true, psych: true }));
  const cg2 = await call(Catalog, '/api/toss/catalog', {});
  assert.deepEqual(cg2.body.flags, { flowChapters: true, healthChapters: false, aptChapters: true }, '화면 생성 장 스위치만 전달');
  // 신년운세 API: 웹과 같은 조합·맛보기, 잠금은 토스 구매 권한
  await import('../functions/_newyear-runtime.js');
  const NYG = await import('../functions/_newyear.js'), CM = await import('../functions/_commerce.js');
  const NewYear = await import('../functions/api/toss/newyear.js');
  const nyBirth = { year: 1990, month: 5, day: 15, hour: 14, minute: 30, gender: 'M', calendar: 'solar' };
  store.set(NYG.NEWYEAR_KEY, JSON.stringify({ years: { 2027: { visibility: 'paid' } } }));
  store.set(CM.PRODUCTS_KEY, JSON.stringify({ products: [{ id: 'tj2027', price: 4900, active: true }] }));
  assert.equal((await call(NewYear, '/api/toss/newyear', { birth: nyBirth, year: 2027 }, 'https://evil.example')).status, 403);
  const ny0 = await call(NewYear, '/api/toss/newyear', { birth: nyBirth, year: 2027 });
  assert.equal(ny0.status, 200); assert.deepEqual(ny0.body.access, { state: 'teaser', reason: 'login' }, '로그인 전 맛보기');
  assert.equal(ny0.headers.get('access-control-allow-origin'), ORIGIN);
  const lockedCh = ny0.body.reading.chapters.filter(c => c.locked);
  assert(lockedCh.length > 0 && ny0.body.reading.chapters.some(c => !c.locked), '맛보기: 여는 장만 본문');
  const ny1 = await call(NewYear, '/api/toss/newyear', { session, birth: nyBirth, year: 2027 });
  assert.deepEqual(ny1.body.access, { state: 'teaser', reason: 'purchase' }, '로그인했지만 안 산 사람');
  const nyKey = await NYG.sajuKeyOfBirth(globalThis.Manse, nyBirth), urec = JSON.parse(store.get('toss:user:42'));
  urec.ents.push({ sk: nyKey, w: 'tj2027', o: 'ord-ny', sku: SKU.newyear, p: 4900, at: Date.now(), until: Date.now() + 864e5 * 365, chk: Date.now() });
  store.set('toss:user:42', JSON.stringify(urec));
  const ny2 = await call(NewYear, '/api/toss/newyear', { session, birth: nyBirth, year: 2027 });
  assert.deepEqual(ny2.body.access, { state: 'open', reason: 'owned' }, '토스로 산 사람은 전체');
  assert(!ny2.body.reading.chapters.some(c => c.locked));
  const ny3 = await call(NewYear, '/api/toss/newyear', { session, birth: { ...nyBirth, day: 16 }, year: 2027 });
  assert.equal(ny3.body.access.state, 'teaser', '다른 사주는 다시 잠김');
  const nyAdm = await call(NewYear, '/api/toss/newyear', { birth: nyBirth, year: 2027 }, ORIGIN, { authorization: 'Bearer x' });
  assert.equal(nyAdm.body.access.state, 'teaser', '관리자·회원 머리글은 넘기지 않음');
  urec.ents.pop(); store.set('toss:user:42', JSON.stringify(urec));
  // 궁합 API: 웹 /api/love-compat 과 같은 계산·횟수, 권한·이용권은 토스 결제 기록(세션은 x-toss-session 머리글)
  const Compat = await import('../functions/api/toss/compat.js'), LC = await import('../functions/_love-compat.js');
  store.set(CM.PRODUCTS_KEY, JSON.stringify({ products: [{ id: 'tj2027', price: 4900, active: true }, { id: 'cpm', price: 4900, active: true, uses: 25 }] }));
  const me = { year: 1990, month: 5, day: 15, hour: 14, minute: 30, gender: 'M', calendar: 'solar' }, partner = { year: 1992, month: 3, day: 2, hour: 9, minute: 0, gender: 'F', calendar: 'solar' };
  const cp = (body, sess) => call(Compat, '/api/toss/compat', { device: 'dev0123456789abcdef', me, name: '나', ...body }, ORIGIN, sess ? { 'x-toss-session': sess } : {});
  assert.equal((await call(Compat, '/api/toss/compat', { a: 'status', me }, 'https://evil.example')).status, 403);
  const c0 = await cp({ a: 'status' });
  assert.equal(c0.status, 200); assert.equal(c0.body.access.ok, false); assert.equal(c0.body.compat.product.id, 'cpm'); assert.ok(c0.body.compat.teaser > 0, '못 산 사람: 미리보기 가능(2026-12-11부터 횟수 제한 없음, 점수 없음)');
  assert.equal(c0.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal((await cp({ a: 'run', partner, partnerName: '그 사람' }, session)).status, 402, '안 산 사람은 잠김');
  const tz = await cp({ a: 'teaser', partner, partnerName: '그 사람' }, session);
  assert.equal(tz.body.ok, true); assert.equal(tz.body.teaser, true);
  const myKey = await CM.sajuKey(LC.sdOf(LC.chartOf(LC.cleanBirth(me), {}))), crec = JSON.parse(store.get('toss:user:42'));
  crec.ents.push({ sk: myKey, w: 'cpm', o: 'ord-cpm-0001', sku: SKU.cpm, p: 'cpm', at: Date.now() - 1000, until: Date.now() + 864e5 * 365, chk: Date.now() });
  store.set('toss:user:42', JSON.stringify(crec));
  const c1 = await cp({ a: 'status' }, session);
  assert.equal(c1.body.access.ok, true); assert.equal(c1.body.access.via, 'compat'); assert.equal(c1.body.quota.left, 25, '궁합 상품 25회(기본 3회 없음)');
  const r1 = await cp({ a: 'run', partner, partnerName: '그 사람' }, session);
  assert.equal(r1.body.ok, true); assert(r1.body.result); assert.equal(r1.body.quota.left, 24); assert.equal(r1.body.quota.cpmId, undefined, '주문번호는 응답에 없음');
  assert.equal((await cp({ a: 'status' })).body.access.ok, false, '로그인 안 하면 다시 잠김');
  // 이용권 지급: 사주 없이도 받고(PASS_KEY), 횟수에 10회 더함
  orders['ord-pass-0001'] = { sku: SKU.cp10, status: 'PURCHASED', owner: '42' };
  const gp = await call(Grant, '/api/toss/grant', { session, orderId: 'ord-pass-0001', sku: SKU.cp10 });
  assert.equal(gp.body.ok, true, JSON.stringify(gp.body));
  assert.equal((await cp({ a: 'status' }, session)).body.quota.left, 34, '이용권 10회 더함');
  const crec2 = JSON.parse(store.get('toss:user:42')); crec2.ents = crec2.ents.filter(e => e.w !== 'cpm' && e.w !== 'cp10'); store.set('toss:user:42', JSON.stringify(crec2));
  // 신년운세: 토스 상품 하나(연도 없음)를 해마다 재사용 — 누른 해(productId)로, 없으면 판매 중인 가장 최근 해로 지급
  store.set(CM.PRODUCTS_KEY, JSON.stringify({ products: [{ id: 'tj2027', price: 4900, active: true }] }));   // 상품 종류는 코드(DEFAULT_PRODUCTS)가 정함 — 2028 은 내년에 코드에 추가
  orders['ord-ny27-0001'] = { sku: SKU.newyear, status: 'PURCHASED', owner: '42' };
  orders['ord-ny28-0001'] = { sku: SKU.newyear, status: 'PURCHASED', owner: '42' };
  const gy1 = await call(Grant, '/api/toss/grant', { session, orderId: 'ord-ny27-0001', sku: SKU.newyear, saju, productId: 'tj2027' });
  assert.equal(gy1.body.ok, true, JSON.stringify(gy1.body)); assert(gy1.body.ents.some(e => e.o === 'ord-ny27-0001' && e.w === 'tj2027'), '누른 해(2027)');
  const gy2 = await call(Grant, '/api/toss/grant', { session, orderId: 'ord-ny28-0001', sku: SKU.newyear, saju, productId: 'tj2030' });
  assert(gy2.body.ents.some(e => e.o === 'ord-ny28-0001' && e.w === 'tj2027'), '없는 해는 무시하고 판매 중인 최근 해');
  const crec3 = JSON.parse(store.get('toss:user:42')); crec3.ents = crec3.ents.filter(e => !/^ord-ny2/.test(e.o)); store.set('toss:user:42', JSON.stringify(crec3));
  for (const p of ['reading', 'catalog', 'newyear', 'compat']) assert.equal(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/' + p, { method: 'POST' }), { SITE_GATE_PASSWORD: 'pw' }), null, p);
  orders['ord-aaaa-1111'].status = 'REFUNDED'; orders['ord-eeee-5555'].status = 'REFUNDED';
  const rec = JSON.parse(store.get('toss:user:42')); rec.ents.forEach(e => { e.chk = 0; }); store.set('toss:user:42', JSON.stringify(rec));
  assert.equal((await call(Access, '/api/toss/access', { session })).body.ents.length, 0, '환불되면 권한 닫힘');
  assert.deepEqual((await call(Access, '/api/toss/access', { session })).body.sajus, {}, '환불된 사주의 출생 정보는 안 돌려줌');

  // 연결 끊기 콜백
  const ul = (auth, body) => Unlink.onRequestPost({ request: new Request('https://mantrafortune.com/api/toss/unlink', { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) }, body: JSON.stringify(body) }), env });
  assert.equal((await ul('Basic wrong', { userKey: 42, referrer: 'UNLINK' })).status, 401);
  assert.equal((await ul('Basic dGVzdDp0ZXN0', { userKey: 42, referrer: 'UNLINK' })).status, 200);
  assert.equal(store.has('toss:user:42'), false, '연결 끊으면 기록 삭제');
  assert.equal(JSON.parse(store.get('toss:order:ord-aaaa-1111')).uk, '-', '쓴 주문 번호는 사용자 없이 남김');
  const gr = await Unlink.onRequestGet({ request: new Request('https://mantrafortune.com/api/toss/unlink?userKey=77&referrer=WITHDRAWAL_TOSS', { headers: { authorization: 'Basic dGVzdDp0ZXN0' } }), env });
  assert.equal(gr.status, 200);

  // 설정 없으면 503, 사이트 잠금 중에도 /api/toss/* 는 열림
  const r503 = await Login.onRequestPost({ request: req('/api/toss/login', { authorizationCode: 'good' }), env: { GLOSSARY_KV: KV } });
  assert.equal(r503.status, 503);
  const lockedEnv = { SITE_GATE_PASSWORD: 'pw' };
  for (const p of ['login', 'grant', 'access', 'unlink']) assert.equal(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/' + p, { method: 'POST' }), lockedEnv), null, p);
  assert.notEqual(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/other', { method: 'POST' }), lockedEnv), null, '다른 경로는 그대로 잠김');
  assert(calls.includes('/api-partner/v1/apps-in-toss/order/get-order-status'));

  // 무료 콘텐츠(타로 그림·문장): 관리자 값 그대로, 그림 주소만 토스용으로. 그림은 등록된 키만
  const FC = await import('../functions/api/toss/free-content.js');
  const Img = await import('../functions/api/toss/tarot-img.js');
  assert.equal((await call(FC, '/api/toss/free-content', {})).body.content, null, '덮어쓰기 없으면 null');
  await KV.put('free:content', JSON.stringify({ version: 'v9', tarot: { images: { M0: '/api/clipfile?k=card0.webp' }, frame: { url: '/api/clipfile?k=frame1.png', win: [0.1, 0.1, 0.8, 0.6] }, cards: { M0: { up: { today: { headline: ['새 문장'] } } } } }, daily: { head: { 비견: { go: ['덮어쓴 머리말'] } } } }));
  assert.equal((await call(FC, '/api/toss/free-content', {}, 'https://evil.example')).status, 403);
  const fcr = await call(FC, '/api/toss/free-content', {});
  assert.equal(fcr.body.content.tarot.images.M0, '/api/toss/tarot-img?k=card0.webp'); assert.equal(fcr.body.content.tarot.frame.url, '/api/toss/tarot-img?k=frame1.png');
  assert.deepEqual(fcr.body.content.tarot.cards.M0.up.today.headline, ['새 문장']); assert.deepEqual(fcr.body.content.daily.head.비견.go, ['덮어쓴 머리말']);
  const R2 = { head: async k => ({ size: 3 }), get: async k => ({ body: 'img', size: 3, httpMetadata: { contentType: 'image/webp' }, writeHttpMetadata: h => h.set('content-type', 'image/webp'), httpEtag: '"e"' }) };
  const img = k => Img.onRequestGet({ request: new Request('https://mantrafortune.com/api/toss/tarot-img?k=' + k), env: { ...env, CLIPS_R2: R2 }, waitUntil: () => {} });
  assert.equal((await img('card0.webp')).status, 200, '등록된 카드 그림');
  assert.equal((await img('frame1.png')).status, 200, '등록된 프레임');
  assert.equal((await img('secret-video.mp4')).status, 404, '등록 안 된 파일은 404');
  for (const p of ['free-content', 'tarot-img']) assert.equal(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/' + p), lockedEnv), null, p);
  // 홈(웹 운명의 타임라인 그대로) 통로: 공개 설정은 웹 응답 그대로(관리자 값 없이), 가격·구매 여부는 토스 권한으로, 그림은 등록된 키만
  const Hub = await import('../functions/api/toss/hub.js');
  assert.equal((await call(Hub, '/api/toss/hub', { p: 'worlds' }, 'https://evil.example')).status, 403);
  assert.equal((await call(Hub, '/api/toss/hub', { p: 'admin' })).status, 400, '목록 밖 경로는 거절');
  await KV.put('worlds:config', JSON.stringify({ worlds: [{ id: 'w2', name: '재물', enabled: true, bgImage: '/api/clipfile?k=bg-w2.webp' }, { id: 'w9', name: '숨김', enabled: false, bgImage: '/api/clipfile?k=bg-w9.webp' }] }));
  const hw = await call(Hub, '/api/toss/hub', { p: 'worlds' });
  assert.deepEqual(hw.body.worlds.map(w => w.id), ['w2'], '꺼진 세계는 숨김'); assert.equal(hw.body.worlds[0].bgImage, '/api/toss/tarot-img?k=bg-w2.webp');
  assert.equal((await img('bg-w2.webp')).status, 200, '켜진 세계 배경 그림'); assert.equal((await img('bg-w9.webp')).status, 404, '꺼진 세계 그림은 404');
  // 첫 안내 장면 그림(onboarding)도 내준다(2026-12-09 토스 앱 테스트에서 404)
  await KV.put('free:onboard', JSON.stringify({ version: 'v1', intro: { bg: '/api/clipfile?k=onb-bg.webp' } }));
  assert((await call(Hub, '/api/toss/hub', { p: 'onboarding' })).body.config, '첫 안내 공개본');
  assert.equal((await img('onb-bg.webp')).status, 200, '첫 안내 그림');
  assert.equal(typeof (await call(Hub, '/api/toss/hub', { p: 'luck-flags' })).body.version, 'number');
  const ha = await call(Hub, '/api/toss/hub', { p: 'access' });
  assert.equal(ha.status, 200); assert.equal(ha.body.member.logged, false, '로그인 전'); assert.equal(ha.body.configured.pay, true, '웹 구매 창이 구매 버튼을 그리게'); assert(ha.body.worlds && Array.isArray(ha.body.products), '웹 구매 정보와 같은 모양');
  assert.equal(JSON.stringify(ha.body).includes('supabase'), false, '웹 회원·결제 키는 안 보냄');
  // 상세풀이(웹 뷰어 그대로)가 부르는 공개 API: 목차는 웹 공개본, 관리자 물음표는 버림, 표 밖 POST 는 거절
  const he = await call(Hub, '/api/toss/hub', { p: 'reading-editorial', q: '?view=admin' });
  assert.equal(he.status, 200, '관리자 보기 물음표는 버리고 공개 목차'); assert(he.body && !he.body.history, '관리자 이력 없음');
  assert.equal((await call(Hub, '/api/toss/hub', { p: 'media', method: 'POST', body: {} })).status, 400, '미디어 저장(관리자 POST)은 표 밖');
  assert.equal((await call(Hub, '/api/toss/hub', { p: 'reading-metrics' })).body.on !== undefined, true, '측정 설정만');
  { const r = await call(Hub, '/api/toss/hub', { p: 'newyear/look', q: '?year=2027&admin=1' }); assert.equal(r.status, 200, '신년운세 꾸미기'); assert.equal(r.body.year, 2027); }
  assert.equal(await Gate.siteGate(new Request('https://mantrafortune.com/api/toss/hub', { method: 'POST' }), lockedEnv), null, 'hub');
  console.log('toss-miniapp-sim: OK');
})().catch(e => { console.error(e); process.exit(1); });
