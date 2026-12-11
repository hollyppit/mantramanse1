// 만세력 PDF 서버 제작(2026-12-11) — 브라우저 확인
//  ① 화면: 서버 제작이 켜져 있으면 메일·알림톡 보내기가 /api/pdf-job?op=start 로 입력값·고른 섹션만 맡기고("닫아도 돼요"), 이 기기에서 PDF 를 만들지 않는다
//  ② 진행 보기: 작업 상태가 sent 가 되면 '보냈어요'로 끝난다
//  ③ 서버 쪽(window.__xpServerJob): 맡긴 입력값으로 화면을 다시 그려 같은 섹션으로 PDF 를 만들고 /api/kakao-pdf 에 { mail|to, job, k } 를 붙여 보낸다
// 실행: $env:TASK_PLAYWRIGHT='…\node_modules\playwright'; node tests/pdf-job-browser.cjs  (html2canvas-pro·jsPDF CDN — 인터넷 필요)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require(process.env.TASK_PLAYWRIGHT || 'playwright');
(async () => {
  const root = path.resolve('.');
  const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(data); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const URL0 = 'http://127.0.0.1:' + server.address().port + '/';
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'msedge' });
    // ── ① 휴대폰 화면: 맡기기 ──
    const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(), errs = [], alerts = [], starts = [], devicePosts = [];
    let polls = 0;
    page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { alerts.push(d.message()); d.accept(); });
    await page.route('**/api/**', r => {
      const q = r.request(), u = q.url();
      if (/pdf-job\?status=1/.test(u)) return r.fulfill({ json: { server: true } });
      if (/pdf-job\?op=start/.test(u)) { starts.push(JSON.parse(q.postData())); return r.fulfill({ json: { ok: true, code: 'a'.repeat(32) } }); }
      if (/pdf-job\?code=/.test(u)) { polls++; return r.fulfill({ json: polls < 2 ? { ok: true, state: 'run', p: 40 } : { ok: true, state: 'sent', p: 100, until: '2026년 12월 18일' } }); }
      if (/kakao-pdf|mail-pdf/.test(u)) { devicePosts.push(u); return r.fulfill({ json: { ok: true } }); }
      return r.fulfill({ json: {} });
    });
    await page.goto(URL0); await page.waitForSelector('[data-export="mail"]');
    await page.tap('[data-export="mail"]'); await page.waitForSelector('.xpp');
    await page.waitForFunction(() => true);
    await page.tap('.xpp [data-xpp="cur"]'); await page.fill('.xpp [data-xpm]', 'me@example.com'); await page.tap('.xpp [data-xpp="mail"]');
    await page.waitForFunction(() => /닫아도/.test((document.querySelector('.xp-prog span') || {}).textContent || ''), null, { timeout: 20000 });
    assert.equal(starts.length, 1, '맡기기 요청 1번');
    const s = starts[0];
    assert.deepEqual(s.to, { mail: 'me@example.com' });
    assert(s.pick.length > 0 && Array.isArray(s.off), '고른 섹션');
    assert(s.state && s.state.inp && +s.state.inp.year > 1000, '입력값');
    assert(JSON.stringify(s).length < 64 * 1024, '맡기는 내용은 작다: ' + JSON.stringify(s).length);
    assert(alerts.some(a => /서버에 맡겼어요/.test(a)), '안내: ' + alerts.join(' / '));
    await page.waitForFunction(() => !document.querySelector('.xp-prog'), null, { timeout: 30000 });
    assert.equal(devicePosts.length, 0, '이 기기는 PDF 를 올리지 않는다');
    assert.deepEqual(errs, [], '페이지 오류: ' + errs.join(' / '));
    console.log('① 맡기기', (JSON.stringify(s).length / 1024).toFixed(1) + 'KB', '섹션', s.pick.length, '· 진행 확인', polls, '번');
    await ctx.close();

    // ── ③ 서버 쪽: 맡긴 내용으로 PDF 만들어 보내기(컨테이너와 같은 창 크기) ──
    const sctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const sp = await sctx.newPage(), serr = [], posts = [];
    sp.on('pageerror', e => serr.push(e.message)); sp.on('dialog', d => { serr.push('dialog: ' + d.message()); d.dismiss(); });
    await sp.route('**/api/**', r => {
      const q = r.request();
      if (/kakao-pdf/.test(q.url()) && q.method() === 'POST') { const b = JSON.parse(q.postData()); posts.push({ mail: b.mail, to: b.to, job: b.job, k: b.k, part: b.part, parts: b.parts, more: b.more, len: b.content.length, head: b.content.slice(0, 7), label: b.label }); return r.fulfill({ json: { ok: true, code: 'b'.repeat(32), until: '2026년 12월 18일' } }); }
      return r.fulfill({ json: {} });
    });
    const prog = [];
    await sp.exposeFunction('__xpJobProgress', p => prog.push(p));
    await sp.goto(URL0 + '?xpjob=1'); await sp.waitForFunction(() => typeof window.__xpServerJob === 'function');
    const job = Object.assign({}, s, { code: 'a'.repeat(32), k: 'c'.repeat(32), label: '원국', file: '원국' });
    job.state = Object.assign({}, s.state, { inp: Object.assign({}, s.state.inp, { name: '서버시험', year: 1988, month: 8, day: 8 }) });
    const t0 = Date.now();
    const r = await sp.evaluate(j => window.__xpServerJob(j), job);
    assert(r && r.ok, '서버 쪽 결과: ' + JSON.stringify(r));
    assert(posts.length >= 1, '보낸 조각');
    posts.forEach(p => { assert.equal(p.mail, 'me@example.com'); assert.equal(p.job, job.code); assert.equal(p.k, job.k); assert.equal(p.head, 'JVBERi0'); });
    assert.equal(posts[posts.length - 1].parts, posts.length, '마지막 조각에 전체 수');
    assert(prog.length > 0 && Math.max(...prog) > 50, '진행 알림: ' + prog.join(','));
    assert(await sp.evaluate(() => document.body.innerText.includes('서버시험') && document.body.innerText.includes('1988')), '맡긴 입력값으로 다시 그림');
    assert.deepEqual(serr, [], '서버 쪽 페이지 오류: ' + serr.join(' / '));
    console.log('③ 서버 쪽 PDF', posts.map(p => (p.len * 0.75 / 1048576).toFixed(2) + 'MB').join(' + '), ((Date.now() - t0) / 1000).toFixed(1) + '초');
    // 섹션이 하나도 맞지 않으면 실패로 돌려준다(빈 PDF 를 보내지 않음)
    const bad = await sp.evaluate(j => window.__xpServerJob(Object.assign({}, j, { pick: ['없는-섹션'] })), job);
    assert(bad && !bad.ok && /no-sections/.test(bad.err));
    await sctx.close();
    console.log('pdf-job-browser: 통과');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
