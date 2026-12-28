// 주역 카드 뽑기 검증: 64괘 쉬운 풀이가 모두 있고 말투 규칙을 지키는지, 뽑기 방식의 효 값, 카드 그림 관리자 API → 공개 조회.
const assert = require('assert/strict'), path = require('path'), { pathToFileURL } = require('url');
const H = require('../report/iching/hexagrams.js'), E = require('../report/iching/easy.js'), Engine = require('../report/iching/engine.js');
(async () => {
  const names = new Set(), keys = ['hook', 'story', 'wealth', 'career', 'love', 'doit', 'avoid'];
  for (const h of H.HEXAGRAMS) {
    const e = E.get(h.num); assert.ok(e, h.num + '괘 풀이 없음');
    for (const k of keys) assert.ok(typeof e[k] === 'string' && e[k].length > 5, h.num + ' ' + k);
    const all = keys.map(k => e[k]).join(' '); assert.ok(!/%|십성|신강|신약|용신|변효|효사|괘사/.test(all), h.num + '괘 문구에 % 또는 전문 용어');
    assert.ok(e.gloss.length > 1 && e.about.length > 30 && !/%|효사|괘사|변효/.test(e.about), h.num + '괘 설명');
    names.add(E.fullName(h));
    for (let pos = 1; pos <= 6; pos++) { // 뽑기: 고른 자리 하나만 변한다
      const r = Engine.resolve(h.lines.map((y, i) => (i === pos - 1 ? (y ? 9 : 6) : (y ? 7 : 8))));
      assert.equal(r.hexagram.num, h.num); assert.equal(r.changingCount, 1); assert.ok(r.transformedHexagram.num !== h.num);
    }
  }
  assert.equal(names.size, 64, '온 이름은 서로 달라야 한다'); assert.equal(E.LINE.length, 7);

  const imp = f => import(pathToFileURL(path.join(__dirname, '..', f)).href);
  const A = await imp('functions/api/iching-art.js'), P = await imp('functions/api/iching.js'), L = await imp('functions/_ichingart.js');
  assert.equal(L.CARDS.length, 64); assert.ok(L.CARDS.every(c => c.scene)); assert.match(L.ichingPrompt('H1', {}), /괘 막대.*그리지 않는다/);
  const mem = new Map(), r2 = new Map(), real = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ data: [{ b64_json: Buffer.from('x').toString('base64') }] }));
  const env = { ADMIN_PASSWORD: 'pw', OPENAI_API_KEY: 'k', GLOSSARY_KV: { get: async (k, t) => (mem.has(k) ? (t === 'json' ? JSON.parse(mem.get(k)) : mem.get(k)) : null), put: async (k, v) => { mem.set(k, v); } },
    CLIPS_R2: { put: async (k, v) => { r2.set(k, v); }, delete: async k => { r2.delete(k); }, get: async () => null } };
  const art = async () => (await P.onRequestGet({ request: new Request('http://x/api/iching?a=art'), env })).json();
  assert.deepEqual(await art(), { images: {}, frame: null });
  const post = body => A.onRequestPost({ request: new Request('http://x/api/iching-art', { method: 'POST', headers: { authorization: 'Bearer pw' }, body: JSON.stringify(body) }), env });
  assert.equal((await A.onRequestPost({ request: new Request('http://x/api/iching-art', { method: 'POST', body: '{}' }), env })).status, 401);
  assert.equal((await post({ card: 'M1' })).status, 400);
  const made = await (await post({ card: 'H7' })).json(); assert.match(made.url, /ichingai-H7-/);
  assert.equal((await art()).images.H7, made.url);
  assert.ok(!mem.has('free:content'), '타로·무료 콘텐츠 저장 문서는 건드리지 않는다');
  globalThis.fetch = real;
  console.log('주역 카드 뽑기·카드 그림 검증 모두 통과');
})().catch(e => { console.error(e); process.exit(1); });
