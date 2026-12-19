// 신년운세·궁합 상품 그림 저장(/api/worlds products) + "~했을 거예요" 말투가 다시 들어오지 않는지 (2026-12-20)
const assert = require('assert'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
(async () => {
  const W = await import(pathToFileURL(path.join(root, 'functions/api/worlds.js')).href), mem = new Map();
  const env = { ADMIN_PASSWORD: 'test', GLOSSARY_KV: { get: async (k, t) => { const v = mem.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mem.set(k, v); } } };
  const put = (b, auth = 'Bearer test') => W.onRequestPut({ env, request: new Request('http://x/api/worlds', { method: 'PUT', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(b) }) });
  const get = async () => (await W.onRequestGet({ env, request: new Request('http://x/api/worlds') })).json();
  assert.strictEqual((await put({ products: {} }, '')).status, 401, '비밀번호 없이 저장 금지');
  assert.strictEqual((await put({ worlds: [{ id: 'w1', name: '종합풀이', enabled: true }] })).status, 200);
  assert.strictEqual((await put({ products: { newyear: '/api/clipfile?k=abc.webp', compat: 'javascript:alert(1)', other: '/x.webp' } })).status, 200);
  let d = await get();
  assert.deepStrictEqual(d.products, { newyear: '/api/clipfile?k=abc.webp' }, '허용된 주소·두 상품만 남는다');
  assert.strictEqual(d.worlds.length, 1, '상품 그림 저장이 주제 목록을 지우지 않는다');
  await put({ worlds: [{ id: 'w1', name: '종합풀이', enabled: true }, { id: 'w2', name: '재물운', enabled: true }] });
  d = await get(); assert.strictEqual(d.worlds.length, 2); assert.ok(d.products.newyear, '주제 목록 저장이 상품 그림을 지우지 않는다');
  await put({ products: { newyear: '' } }); assert.deepStrictEqual((await get()).products, {}, '기본 그림으로 되돌리기');
  assert.ok(/PIMG\.newyear/.test(read('report/hub/hub-timeline.js')) && /PIMG\.compat/.test(read('report/hub/hub-timeline.js')));

  // 말투: 독자의 지난 일을 "~했을 거예요"로 넘겨짚지 않는다
  const jong = c => (c.charCodeAt(0) - 0xAC00) % 28, bad = [];
  for (const dir of ['report/v2', 'report/newyear/texts']) for (const f of fs.readdirSync(path.join(root, dir))) {
    if (!/\.js$/.test(f) || /^(age-fit|life-narrative)\.js$/.test(f)) continue;
    for (const m of read(dir + '/' + f).matchAll(/([가-힣])을 거(?:예요|고요)/g)) if (jong(m[1]) === 20 && m[1] !== '겠' && m[1] !== '있') bad.push(f + ': ' + m.input.slice(Math.max(0, m.index - 30), m.index + 8));
  }
  assert.deepStrictEqual(bad, [], '"~했을 거예요" 남음');
  const { allEntries } = await import(pathToFileURL(path.join(root, 'editorial/rebuild-20261022/index.mjs')).href);
  const left = allEntries.filter(e => !/^(?:cr\d|s36-)/.test(e.id)).flatMap(e => ['core', 'example', 'positive', 'negative', 'advice', 'reinforce'].flatMap(k => [...String(e[k] || '').matchAll(/([가-힣])을 거예요\./g)].filter(m => jong(m[1]) === 20 && m[1] !== '겠' && m[1] !== '있').map(m => e.id + ' ' + m.input.slice(Math.max(0, m.index - 30), m.index + 8))));
  console.log('DB 문안에 남은 곳(따옴표 안 등)', left.length, left.slice(0, 5)); assert.ok(left.length <= 5);
  console.log('product-image-tone-sim OK');
})().catch(e => { console.error(e); process.exit(1); });
