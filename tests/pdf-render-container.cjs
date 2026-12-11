// 만세력 PDF 서버 제작(workers/mv-render, type:'pdf') 전체 흐름 시험 — 컨테이너 안에서 돈다(2026-12-11)
//  가짜 사이트: 만세력 화면(/ — 머리글 x-render-key 가 없으면 401, 사이트 잠금 흉내), /api/pdf-job job·progress, /api/kakao-pdf(받은 조각 저장)
//  확인: 끝까지 성공, 받은 PDF 가 진짜 PDF·쪽 수, 작업 코드·열쇠가 붙음, 진행 알림, 다시 맡기면(이미 보냄) 다시 만들지 않음
// 실행: docker run --rm --cpus=4 --memory=8g -v "<저장소>:/src:ro" mantra-mv-render node /src/tests/pdf-render-container.cjs
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict'), { spawn } = require('child_process');
const ROOT = process.env.ROOT || '/src', PORT = 9101, RK = 'r'.repeat(40);
const CODE = 'e'.repeat(32), K = 'f'.repeat(32);
(async () => {
  let sent = false, posts = [], progress = [], noKey = 0;
  const job = { to: { mail: 'me@example.com' }, name: '시험', label: '원국 · 용신', file: '섹션모음',
    state: { inp: { name: '컨테이너', gender: 'F', calendar: 'solar', year: 1990, month: 5, day: 17, hour: 9, minute: 0, city: '서울', lon: 126.98 }, selYear: 2026, selYM: [2026, 12], sel: null, ohP4: false },
    pick: null, off: [] };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), j = (o, st = 200) => { res.statusCode = st; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
    const body = () => new Promise(ok => { let s = ''; req.on('data', d => s += d); req.on('end', () => ok(s ? JSON.parse(s) : {})); });
    if (p === '/api/pdf-job' && req.method === 'POST') return body().then(b => {
      const op = u.searchParams.get('op');
      if (b.code !== CODE || b.k !== K) return j({ error: 'forbidden' }, 403);
      if (op === 'job') return j(sent ? { ok: true, sent: true } : Object.assign({ ok: true, k: K }, job));
      if (op === 'progress') { progress.push(b.p); return j({ ok: true }); }
      j({ error: 'nf' }, 404);
    });
    if (p === '/api/kakao-pdf' && req.method === 'POST') return body().then(b => {
      if (req.headers['x-render-key'] !== RK) return j({ error: 'site locked' }, 401);
      posts.push(b); if (!b.more) sent = b.job === CODE && b.k === K;
      j({ ok: true, code: 'a'.repeat(32), until: '2026년 12월 18일' });
    });
    if (p.startsWith('/api/')) return j({});
    if ((p === '/' || p.endsWith('.html')) && req.headers['x-render-key'] !== RK) { noKey++; res.writeHead(401); return res.end('locked'); }
    let file = path.resolve(ROOT, '.' + p);
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream'); res.end(data); });
  });
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  // 섹션 키는 화면이 만든다 — 원국·용신 탭 섹션 전부(화면 '전체 선택'과 같은 모양)를 고른다
  job.pick = ['wonguk', 'yong'];   // 아래에서 진짜 키로 바꾼다
  const { chromium } = require('/app/node_modules/playwright-core');
  {
    const b = await chromium.launch({ channel: 'chrome' }), ctx = await b.newContext({ extraHTTPHeaders: { 'x-render-key': RK } }), pg = await ctx.newPage();
    await pg.goto(`http://127.0.0.1:${PORT}/`); await pg.waitForSelector('[data-export="pdf"]');
    await pg.click('[data-export="pdf"]'); await pg.waitForSelector('.xpp');
    await pg.click('.xpp [data-xpp="all"]');
    for (const t of await pg.$$eval('.xpp [data-xpt][aria-expanded="false"]', els => els.map(e => e.dataset.xpt))) await pg.click(`.xpp [data-xpt="${t}"]`);   // 접힌 탭도 펼쳐 모든 섹션 키를 모은다
    job.pick = await pg.$$eval('.xpp input[data-xpk]:checked', els => els.map(e => e.dataset.xpk));
    await b.close();
  }
  console.log('섹션', job.pick.length);
  const srv = spawn('node', ['/app/server.cjs'], { env: Object.assign({}, process.env, { MV_ORIGIN: `http://127.0.0.1:${PORT}` }), stdio: ['ignore', 'inherit', 'inherit'] });
  await new Promise(r => setTimeout(r, 1500));
  const call = b => fetch('http://127.0.0.1:8080/render', { method: 'POST', body: JSON.stringify(b) }).then(async r => ({ status: r.status, j: await r.json() }));
  try {
    const t0 = Date.now(), r = await call({ type: 'pdf', code: CODE, k: K, rk: RK }), sec = (Date.now() - t0) / 1000;
    console.log('render', JSON.stringify(r.j), 'sec', sec.toFixed(1), 'progress', progress.join(','));
    assert(r.j.ok, r.j.err);
    assert(posts.length >= 1 && sent, '보냄');
    let pages = 0, mb = [];
    posts.forEach((b, i) => {
      assert.equal(b.mail, 'me@example.com'); assert.equal(b.job, CODE); assert.equal(b.k, K); assert.equal(b.part, i + 1);
      const buf = Buffer.from(b.content, 'base64'); assert.equal(buf.slice(0, 5).toString(), '%PDF-');
      pages += (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; mb.push((buf.length / 1048576).toFixed(1));
      assert(buf.length <= 7 * 1024 * 1024 + 4096, '조각 7MB 안');
    });
    assert.equal(posts[posts.length - 1].parts, posts.length);
    console.log('PDF', posts.length + '개', mb.join('+') + 'MB', pages + '쪽', '이름', posts.map(b => b.filename).join(', '));
    assert(pages >= 10, '쪽 수 ' + pages);
    assert(progress.length >= 3, '진행 알림');
    assert.equal(noKey, 0, '만세력 화면은 열쇠 머리글로 열림');
    const again = await call({ type: 'pdf', code: CODE, k: K, rk: RK });
    assert(again.j.ok && again.j.already, '이미 보낸 작업은 다시 만들지 않음');
    console.log('OK pdf-render-container', sec.toFixed(1) + 's');
  } finally { srv.kill(); server.close(); }
})().catch(e => { console.error('FAIL', e && e.stack || e); process.exit(1); });
