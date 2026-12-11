// 뮤직비디오 서버 제작 컨테이너(workers/mv-render) 전체 흐름 시험 — 컨테이너 안에서 돈다(2026-12-11)
//  가짜 사이트(/api/mv-share job·progress·PUT·done, /report 파일, 노래 mp3) + 진짜 server.cjs 를 띄우고 POST /render
//  확인: 끝까지 성공, 올린 조각을 이어 붙인 파일이 진짜 MP4(H.264 + AAC)·길이 맞음·목차 앞(faststart), 진행 알림, 마지막 말고 조각 크기 같음,
//        같은 작업을 다시 맡기면(이미 보냄) 다시 만들지 않음, 바쁠 때 409
// 실행(저장소 루트에서):
//   docker run --rm --cpus=4 --memory=8g -v "<저장소>:/src:ro" -e SEC=180 mantra-mv-render node /src/tests/mv-render-container.cjs
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict'), { execFileSync, spawn } = require('child_process');
const ROOT = process.env.ROOT || '/src', SEC = +(process.env.SEC || 20), PORT = 9100, PART = 8 * 1024 * 1024;
const { inspectMp4 } = require(ROOT + '/report/v2/music-video-mp4check.js');
const { chromium } = require('/app/node_modules/playwright-core');
const CODE = 'c'.repeat(32), K = 'd'.repeat(32);
(async () => {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=220:duration=${SEC}`, '-ac', '2', '-b:a', '128k', '/tmp/song.mp3']);
  const audio = fs.readFileSync('/tmp/song.mp3');
  let job = null, sentState = null, parts = {}, progress = [], doneBody = null;
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), j = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
    if (p === '/api/mv-share' && req.method === 'PUT') {
      const n = +u.searchParams.get('n'), bufs = []; req.on('data', d => bufs.push(d)); req.on('end', () => { parts[n] = Buffer.concat(bufs); j({ ok: true, etag: 'e' + n }); }); return;
    }
    if (p === '/api/mv-share' && req.method === 'POST') {
      let s = ''; req.on('data', d => s += d); req.on('end', () => {
        const b = JSON.parse(s), op = u.searchParams.get('op');
        if (b.code !== CODE || b.k !== K) { res.statusCode = 403; return j({ error: 'forbidden' }); }
        if (op === 'job') return j(sentState ? { ok: true, sent: true } : Object.assign({ ok: true, part: PART }, job));
        if (op === 'progress') { progress.push(b.p); return j({ ok: true }); }
        if (op === 'done') { doneBody = b; sentState = 'sent'; return j({ ok: true, until: '2026년 12월 18일' }); }
        res.statusCode = 404; j({ error: 'nf' });
      }); return;
    }
    if (p === '/api/music-video') { res.setHeader('content-type', 'audio/mpeg'); return res.end(audio); }
    if (p === '/__song.html') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8">' + ['/engine.js', '/report/v2/saju-data.js', '/report/v2/music-video-lyrics-topics.js', '/report/v2/music-video-lyrics.js'].map(s => `<script src="${s}"></script>`).join('')); }
    const file = path.resolve(ROOT, '.' + p);
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream'); res.end(data); });
  });
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  // 곡 만들기(화면과 같은 방법) — 길이를 SEC 초로 줄인다
  const b = await chromium.launch({ channel: 'chrome' }), pg = await b.newPage();
  await pg.goto(`http://127.0.0.1:${PORT}/__song.html`);
  const song = await pg.evaluate(SEC => {
    const sd = ReportV2.SajuData.build(Manse.compute({ year: 1990, month: 5, day: 17, hour: 9, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.UTC(2026, 11, 3) });
    const song = ReportV2.MusicVideoLyrics.compose(sd, 'self'), k = SEC * 1000 / song.totalMs; let at = 0;
    song.sections.forEach(s => { s.durationMs = Math.round(s.durationMs * k); s.startMs = at; at += s.durationMs; }); song.totalMs = at; return song;
  }, SEC);
  await b.close();
  job = { song, panels: {}, audio: '/api/music-video?audio=x&a=1&e=2&t=3' };
  // 컨테이너 서버
  const srv = spawn('node', ['/app/server.cjs'], { env: Object.assign({}, process.env, { MV_ORIGIN: `http://127.0.0.1:${PORT}` }), stdio: ['ignore', 'inherit', 'inherit'] });
  await new Promise(r => setTimeout(r, 1500));
  const call = body => fetch('http://127.0.0.1:8080/render', { method: 'POST', body: JSON.stringify(body) }).then(async r => ({ status: r.status, j: await r.json() }));
  try {
    const t0 = Date.now(), first = call({ code: CODE, k: K });
    await new Promise(r => setTimeout(r, 1500));
    const busy = await call({ code: CODE, k: K });
    assert.equal(busy.status, 409, '작업 중에는 409');
    const r = await first, sec = (Date.now() - t0) / 1000;
    console.log('render', JSON.stringify(r.j), 'sec', sec.toFixed(1), 'progress', progress.join(','));
    assert(r.j.ok, r.j.err);
    const ns = Object.keys(parts).map(Number).sort((a, b) => a - b);
    assert.deepEqual(doneBody.parts.map(x => x.n), ns); assert.deepEqual(ns, ns.map((_, i) => i + 1));
    ns.slice(0, -1).forEach(n => assert.equal(parts[n].length, PART, '조각 ' + n + ' 크기'));
    const buf = Buffer.concat(ns.map(n => parts[n])), info = inspectMp4(buf);
    console.log('mp4', JSON.stringify(info), 'MB', (buf.length / 1048576).toFixed(1));
    assert(info.ok, info.reason); assert(Math.abs(info.durationSec - SEC) < 1.5, '길이 ' + info.durationSec);
    fs.writeFileSync('/tmp/out.mp4', buf);
    const pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', '/tmp/out.mp4']).toString());
    const v = pr.streams.find(s => s.codec_type === 'video'), a = pr.streams.find(s => s.codec_type === 'audio');
    console.log('ffprobe', v.codec_name, v.width + 'x' + v.height, v.r_frame_rate, a.codec_name, a.channels + 'ch', Math.round(+pr.format.duration) + 's');
    assert.equal(v.codec_name, 'h264'); assert.equal(a.codec_name, 'aac'); assert.equal(v.width, 1080); assert.equal(v.height, 1920);
    const moov = buf.indexOf('moov'), mdat = buf.indexOf('mdat'); assert(moov > 0 && moov < mdat, '목차(moov)가 앞에 있어야 바로 재생');
    assert(progress.length >= 5 && progress[progress.length - 1] >= 92, '진행 알림');
    // 다시 맡기면(이미 보냄) 만들지 않고 바로 끝
    const again = await call({ code: CODE, k: K });
    assert(again.j.ok && again.j.already, '이미 보낸 작업은 다시 만들지 않음');
    console.log('OK mv-render-container', SEC + 's song in', sec.toFixed(1) + 's');
  } finally { srv.kill(); server.close(); }
})().catch(e => { console.error('FAIL', e && e.stack || e); process.exit(1); });
