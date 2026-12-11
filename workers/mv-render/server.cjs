// 뮤직비디오 서버 제작 컨테이너(2026-12-11 사용자 요청: "휴대폰을 닫아도, 구매자가 많아도 완벽하게").
// 컨테이너 하나 = 작업 하나. POST /render { code, k } → 끝날 때까지 기다렸다 { ok, err, ms }.
//  1) 사이트 /api/mv-share?op=job 으로 곡 정보를 받는다(작업 열쇠 k)
//  2) 머리 없는 크롬으로 /report/v2/mv-render.html 을 열어 화면과 같은 코드로 영상(H.264)만 그린다 → 조각을 파일에 받는다
//  3) ffmpeg 로 노래(mp3)를 AAC 로 붙이고 앞쪽에 목차(faststart) — 아이폰·인스타 그대로 재생
//  4) 8MB 조각으로 R2 에 올리고(PUT) op=done → 사이트가 메일·알림톡으로 링크를 보낸다
const http = require('http'), fs = require('fs'), fsp = fs.promises, path = require('path'), os = require('os'), { spawn } = require('child_process'), { chromium } = (() => { try { return require('playwright-core'); } catch { return require('playwright'); } })();
const ORIGIN = process.env.MV_ORIGIN || 'https://mantrafortune.com';
const LIMIT_MS = +(process.env.MV_LIMIT_MS || 13 * 60e3);
let busy = false;

async function api(op, body, base = '/api/mv-share') {
  const r = await fetch(ORIGIN + base + '?op=' + op, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60e3) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw Object.assign(new Error(op + ': ' + (d.error || r.status)), { status: r.status });
  return d;
}
function ffmpeg(args) {
  return new Promise((ok, no) => {
    const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
    p.stderr.on('data', d => { err = (err + d).slice(-2000); });
    p.on('error', no); p.on('close', c => c === 0 ? ok() : no(new Error('ffmpeg ' + c + ': ' + err.slice(-300))));
  });
}
async function putPart(code, n, buf) {
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(`${ORIGIN}/api/mv-share?code=${code}&n=${n}`, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: buf, signal: AbortSignal.timeout(120e3) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.etag) return d.etag;
      if (r.status === 404 || r.status === 400 || r.status === 413) throw Object.assign(new Error('upload ' + r.status + ' ' + (d.error || '')), { fatal: true });
      throw new Error('upload ' + r.status);
    } catch (e) { if (e.fatal || t >= 4) throw e; await new Promise(r => setTimeout(r, 2000 * (t + 1))); }
  }
}

async function render(code, k) {
  const t0 = Date.now(), dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'mv-'));
  const vPath = path.join(dir, 'v.mp4'), aPath = path.join(dir, 'a.mp3'), oPath = path.join(dir, 'out.mp4');
  let browser = null, lastP = -1;
  const prog = p => { const q = Math.floor(p); if (q >= lastP + 5) { lastP = q; api('progress', { code, k, p: q }).catch(() => { }); } };
  try {
    const job = await api('job', { code, k });
    if (job.sent) return { ok: true, already: true };
    // 노래 받기(영상 그리는 동안 함께)
    const audioP = fetch(ORIGIN + job.audio, { signal: AbortSignal.timeout(120e3) }).then(async r => { if (!r.ok) throw new Error('audio ' + r.status); await fsp.writeFile(aPath, Buffer.from(await r.arrayBuffer())); });
    audioP.catch(() => { });
    // 영상
    const fd = await fsp.open(vPath, 'w');
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-dev-shm-usage', '--mute-audio'] });
      const page = await (await browser.newContext({ viewport: { width: 400, height: 700 } })).newPage();
      await page.exposeFunction('__mvWrite', async (pos, b64) => { const b = Buffer.from(b64, 'base64'); await fd.write(b, 0, b.length, pos); });
      await page.exposeFunction('__mvProgress', p => prog(p * 88));
      await page.goto(ORIGIN + '/report/v2/mv-render.html', { waitUntil: 'load', timeout: 60e3 });
      await page.waitForFunction(() => window.__mvReady && window.ReportV2 && window.ReportV2.MusicVideoExport, null, { timeout: 30e3 });
      const r = await Promise.race([
        page.evaluate(j => window.mvRender(j).catch(e => ({ ok: false, err: String(e && e.message || e) })), { song: job.song, panels: job.panels, audio: job.audio }),
        new Promise((_, no) => setTimeout(() => no(new Error('timeout')), LIMIT_MS)),
      ]);
      if (!r || !r.ok) throw new Error('render: ' + (r && r.err));
    } finally { await fd.close().catch(() => { }); if (browser) await browser.close().catch(() => { }); browser = null; }
    await audioP;
    prog(90);
    // 소리 붙이기: 영상은 그대로(copy), 노래는 AAC 192k, 목차 앞으로(faststart)
    await ffmpeg(['-hide_banner', '-loglevel', 'error', '-y', '-i', vPath, '-i', aPath, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-shortest', '-movflags', '+faststart', oPath]);
    prog(92);
    // 올리기
    const size = (await fsp.stat(oPath)).size, PART = job.part, N = Math.ceil(size / PART), parts = [];
    const fo = await fsp.open(oPath, 'r');
    try {
      for (let n = 1; n <= N; n++) {
        const len = Math.min(PART, size - (n - 1) * PART), buf = Buffer.alloc(len);
        await fo.read(buf, 0, len, (n - 1) * PART);
        parts.push({ n, etag: await putPart(code, n, buf) });
        prog(92 + 7 * n / N);
      }
    } finally { await fo.close().catch(() => { }); }
    const d = await api('done', { code, k, parts });
    return { ok: true, until: d.until, ms: Date.now() - t0, mb: Math.round(size / 1048576) };
  } finally {
    if (browser) await browser.close().catch(() => { });
    await fsp.rm(dir, { recursive: true, force: true }).catch(() => { });
  }
}

// ── 만세력 PDF(2026-12-11 "만세력 pdf도 링크로"): 만세력 화면(/)을 열어 고른 섹션을 화면과 같은 코드로 PDF 로 만들고
//    /api/kakao-pdf 로 올려 메일·알림톡 링크를 보낸다(그 API 가 작업을 '보냄'으로 표시). 사이트 잠금은 x-render-key 머리글로 — 우리 사이트 요청에만 붙인다.
async function renderPdf(code, k, rk) {
  const t0 = Date.now(), pdfApi = (op, body) => api(op, body, '/api/pdf-job');
  const job = await pdfApi('job', { code, k });
  if (job.sent) return { ok: true, already: true };
  let browser = null, lastP = -1;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-dev-shm-usage'] });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
    await ctx.route(u => u.origin === ORIGIN, route => route.continue({ headers: Object.assign({}, route.request().headers(), rk ? { 'x-render-key': rk } : {}) }));
    const page = await ctx.newPage();
    page.on('dialog', d => d.dismiss().catch(() => { }));
    await page.exposeFunction('__xpJobProgress', p => { const q = Math.floor(p); if (q >= lastP + 5) { lastP = q; pdfApi('progress', { code, k, p: q }).catch(() => { }); } });
    await page.goto(ORIGIN + '/?xpjob=1', { waitUntil: 'load', timeout: 60e3 });
    await page.waitForFunction(() => typeof window.__xpServerJob === 'function', null, { timeout: 60e3 });
    const r = await Promise.race([
      page.evaluate(j => window.__xpServerJob(j), Object.assign({}, job, { code, k })),
      new Promise((_, no) => setTimeout(() => no(new Error('timeout')), LIMIT_MS)),
    ]);
    if (!r || !r.ok) throw new Error('pdf: ' + (r && r.err));
    return { ok: true, ms: Date.now() - t0, parts: r.parts };
  } finally { if (browser) await browser.close().catch(() => { }); }
}

http.createServer((req, res) => {
  const send = (code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url === '/health') return send(200, { ok: true, busy });
  if (req.method !== 'POST' || req.url !== '/render') return send(404, { ok: false });
  let body = ''; req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
  req.on('end', async () => {
    let b; try { b = JSON.parse(body); } catch { return send(400, { ok: false, err: 'bad-json' }); }
    if (!/^[0-9a-f]{32}$/.test(b.code || '') || !/^[0-9a-f]{32}$/.test(b.k || '')) return send(400, { ok: false, err: 'bad-args' });
    if (busy) return send(409, { ok: false, err: 'busy' });
    busy = true;
    try { send(200, b.type === 'pdf' ? await renderPdf(b.code, b.k, b.rk || '') : await render(b.code, b.k)); }
    catch (e) { send(200, { ok: false, err: String(e && e.message || e).slice(0, 300), gone: e.status === 404 }); }
    finally { busy = false; }
  });
}).listen(8080, () => console.log('mv-render ready'));
