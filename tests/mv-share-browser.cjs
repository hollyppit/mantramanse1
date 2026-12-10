// 뮤직비디오 '링크로 받기'(2026-12-10) — 브라우저에서 만들면서 조각을 바로 올리는지 확인
//  · 가짜 /api/mv-share 가 조각을 받아 이어 붙인 파일이 진짜 MP4(H.264 + AAC, 길이 맞음)인지
//  · R2 규칙: 마지막 말고 모든 조각 크기가 같다(1번 조각은 맨 끝에 올린다 — mp4-muxer 가 앞부분을 고쳐 쓰므로)
//  · 빠른 경로(WebCodecs)와 실시간 녹화 경로(MediaRecorder MP4) 둘 다
// 실행: $env:TASK_PLAYWRIGHT='…\node_modules\playwright'; node tests/mv-share-browser.cjs
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict');
const { chromium } = require(process.env.TASK_PLAYWRIGHT || 'playwright');
const { inspectMp4 } = require('../report/v2/music-video-mp4check.js');
const SEC = 20, PART = 5 * 1024 * 1024;
function wav(sec) {
  const sr = 44100, n = sr * sec, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { const s = Math.round(0.3 * Math.sin(2 * Math.PI * 220 * i / sr) * 32767); b.writeInt16LE(s, 44 + i * 4); b.writeInt16LE(s, 46 + i * 4); }
  return b;
}
(async () => {
  const root = path.resolve('.'), audio = wav(SEC);
  let parts = {}, order = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
    if (p === '/api/mv-share' && req.method === 'PUT') {
      const n = +u.searchParams.get('n'), bufs = []; req.on('data', d => bufs.push(d)); req.on('end', () => { parts[n] = Buffer.concat(bufs); order.push(n); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: true, etag: 'e' + n })); }); return;
    }
    if (p === '/__mv/audio.wav') { res.setHeader('content-type', 'audio/wav'); return res.end(audio); }
    if (p === '/__mv/page.html') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      return res.end('<!doctype html><meta charset="utf-8"><body>' + ['/engine.js', '/report/v2/saju-data.js', '/report/v2/music-video-lyrics-topics.js', '/report/v2/music-video-lyrics.js', '/report/v2/vendor/mp4-muxer-5.1.5.js', '/report/v2/music-video-mp4check.js', '/report/v2/music-video-export.js'].map(s => '<script src="' + s + '"></script>').join(''));
    }
    const file = path.resolve(root, '.' + p);
    fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); res.end(data); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ headless: true, channel: process.env.MV_CHANNEL || 'msedge' });
  try {
    const page = await (await browser.newContext()).newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/__mv/page.html');
    await page.waitForFunction(() => window.ReportV2 && ReportV2.MusicVideoExport && ReportV2.MusicVideoExport.makeSink && window.Mp4Muxer);
    await page.evaluate(SEC => {
      const sd = ReportV2.SajuData.build(Manse.compute({ year: 1990, month: 5, day: 17, hour: 9, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.UTC(2026, 11, 3) });
      const song = ReportV2.MusicVideoLyrics.compose(sd, 'self'), k = SEC * 1000 / song.totalMs; let at = 0;
      song.sections.forEach(s => { s.durationMs = Math.round(s.durationMs * k); s.startMs = at; at += s.durationMs; }); song.totalMs = at; window.__song = song;
    }, SEC);
    const run = async (label, noFast) => {
      parts = {}; order = [];
      const r = await page.evaluate(async ({ PART, noFast }) => {
        const E = ReportV2.MusicVideoExport, saved = { VE: window.VideoEncoder };
        if (noFast) window.VideoEncoder = undefined;
        try { const out = await E.make({ song: __song, panels: {}, audio: '/__mv/audio.wav', signal: {}, sink: E.makeSink('a'.repeat(32), PART) }); return { ok: true, sent: out.sent, path: E.lastPath() }; }
        catch (e) { return { ok: false, err: e.message }; } finally { window.VideoEncoder = saved.VE; }
      }, { PART, noFast });
      console.log(label, JSON.stringify(r), 'order', order.join(','));
      if (!r.ok && noFast && r.err === 'unsupported') { console.log(label, '이 브라우저는 MP4 녹화 불가 — 건너뜀'); return; }
      assert(r.ok, label + ': ' + r.err);
      const ns = Object.keys(parts).map(Number).sort((a, b) => a - b);
      assert.deepEqual(r.sent.map(x => x.n), ns); assert.deepEqual(ns, ns.map((_, i) => i + 1));
      ns.slice(0, -1).forEach(n => assert.equal(parts[n].length, PART, label + ': 조각 ' + n + ' 크기'));
      if (ns.length > 1) assert.equal(order[order.length - 1], 1, label + ': 1번 조각은 마지막에 올린다');
      const buf = Buffer.concat(ns.map(n => parts[n])), info = inspectMp4(buf);
      assert(info.ok && /^avc/.test(info.video) && info.audio === 'mp4a', label + ': MP4 아님 ' + JSON.stringify(info));
      if (!noFast) assert(Math.abs(info.durationSec - SEC) < 1.5, label + ': 길이 ' + info.durationSec);
      fs.mkdirSync('output/music-video-export', { recursive: true }); fs.writeFileSync('output/music-video-export/link-' + label + '.mp4', buf);
      console.log(label, '조각', ns.length, '개', (buf.length / 1048576).toFixed(1) + 'MB', info.video, info.audio, info.durationSec.toFixed(1) + '초', r.path);
    };
    await run('fast', false);
    await run('record', true);
    assert.deepEqual(errors, []);
    console.log('mv-share-browser: 통과');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
