// 내 사주 뮤직비디오 MP4 저장 — 브라우저 확인(2026-12-03)
//  · 3분 곡이 실제 재생보다 빠르게 '진짜 MP4'(ftyp mp4 · H.264 avc1 · AAC mp4a, 오디오 포함)로 만들어지는지
//  · 탭이 뒤로 가도(다른 탭을 앞으로) 끝까지 만들어지는지 — 타이머·requestAnimationFrame 에 기대지 않는지
//  · 그림 패널·영상 패널(Kling 자리)이 섞여도 되는지, 그만두기가 되는지
//  · 진짜 MP4 를 못 만드는 경우(웹엠 녹화만 되는 브라우저)는 파일을 내주지 않고 'unsupported' 로 끝나는지
// 실행: $env:TASK_PLAYWRIGHT='…\node_modules\playwright'; node tests/music-video-export-browser.cjs
//   MV_FULL=0 이면 30초 곡으로 빨리 확인(기본은 3분 곡). ffmpeg/ffprobe 가 PATH 에 있으면 시험용 그림·영상을 만들고 결과 파일도 ffprobe 로 한 번 더 본다.
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict'), cp = require('child_process');
const { chromium } = require(process.env.TASK_PLAYWRIGHT || 'playwright');
const { inspectMp4 } = require('../report/v2/music-video-mp4check.js');

const FULL = process.env.MV_FULL !== '0', SEC = FULL ? 180 : 30, OUT = 'output/music-video-export';
fs.mkdirSync(OUT, { recursive: true });
const has = b => { try { cp.execFileSync(b, ['-version'], { stdio: 'ignore' }); return true; } catch (e) { return false; } };

/* 시험용 노래: 44.1kHz 스테레오 WAV(박자 있는 소리 — 이퀄라이저·비트 펄스가 움직이게) */
function wav(sec) {
  const sr = 44100, n = sr * sec, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { const t = i / sr, beat = (t * 100 / 60) % 1, v = 0.35 * Math.sin(2 * Math.PI * 220 * t) * (0.3 + 0.7 * Math.exp(-beat * 6)); const s = Math.round(v * 32767); b.writeInt16LE(s, 44 + i * 4); b.writeInt16LE(s, 46 + i * 4); }
  return b;
}
function media() {
  const img = path.join(OUT, 'panel.png'), vid = path.join(OUT, 'panel.mp4');
  if (!has('ffmpeg')) return {};
  if (!fs.existsSync(img)) cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=720x1280', '-frames:v', '1', img]);
  if (!fs.existsSync(vid)) cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=720x1280:r=24', '-t', '5', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', vid]);
  return { img, vid };
}

(async () => {
  const root = path.resolve('.'), audio = wav(SEC), m = media();
  const TYPES = { '.js': 'text/javascript', '.png': 'image/png', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.html': 'text/html; charset=utf-8' };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/__mv/audio.wav') { res.setHeader('content-type', 'audio/wav'); return res.end(audio); }
    if (p === '/__mv/panel.png' && m.img) { res.setHeader('content-type', 'image/png'); return res.end(fs.readFileSync(m.img)); }
    if (p === '/__mv/panel.mp4' && m.vid) { res.setHeader('content-type', 'video/mp4'); return res.end(fs.readFileSync(m.vid)); }
    if (p === '/report/v2/music-video-export.js' && process.env.MV_EXPORT_SRC) { res.setHeader('content-type', 'text/javascript'); return res.end(fs.readFileSync(process.env.MV_EXPORT_SRC)); }   // 비교용: 다른 판 내보내기 파일로 재 보기
    if (p === '/__mv/page.html') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      return res.end('<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif">' +
        ['/engine.js', '/report/v2/saju-data.js', '/report/v2/music-video-lyrics-topics.js', '/report/v2/music-video-lyrics.js', '/report/v2/vendor/mp4-muxer-5.1.5.js', '/report/v2/music-video-mp4check.js', '/report/v2/music-video-export.js'].map(s => '<script src="' + s + '"></script>').join('') + '</body>');
    }
    const file = path.resolve(root, '.' + p);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(data); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const URL0 = 'http://127.0.0.1:' + server.address().port + '/__mv/page.html';
  const browser = await chromium.launch({ headless: true, channel: process.env.MV_CHANNEL || 'msedge' });
  const results = {};
  try {
    const ctx = await browser.newContext({ viewport: { width: 420, height: 800 } });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL0);
    await page.waitForFunction(() => window.ReportV2 && ReportV2.MusicVideoExport && ReportV2.MusicVideoLyrics && window.Mp4Muxer);
    // 곡 하나 만들고(실제 엔진·가사 조합), 시험 길이에 맞춰 구간 길이를 줄인다
    await page.evaluate(({ SEC, hasImg, hasVid }) => {
      const sd = ReportV2.SajuData.build(Manse.compute({ year: 1990, month: 5, day: 17, hour: 9, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.UTC(2026, 11, 3) });
      const song = ReportV2.MusicVideoLyrics.compose(sd, 'self'), k = SEC * 1000 / song.totalMs; let at = 0;
      song.sections.forEach(s => { s.durationMs = Math.round(s.durationMs * k); s.startMs = at; at += s.durationMs; });
      song.totalMs = at;
      const panels = {};
      if (hasImg) panels[song.sections[0].panel] = { url: '/__mv/panel.png' };
      if (hasVid) song.sections.slice(1).forEach(s => { panels[s.panel] = { url: '/__mv/panel.png', video: '/__mv/panel.mp4' }; });   // 최악의 경우: 첫 구간 빼고 모두 영상 패널
      window.__song = song; window.__panels = panels;
    }, { SEC, hasImg: !!m.img, hasVid: !!m.vid });

    const run = async (label, opts = {}) => {
      const r = await page.evaluate(async (opts) => {
        const E = ReportV2.MusicVideoExport, log = [], t0 = performance.now(), vis = [];
        const sig = { cancel: false };
        const onVis = () => vis.push(document.visibilityState); document.addEventListener('visibilitychange', onVis);
        if (opts.cancelAt) setTimeout(() => { sig.cancel = true; }, opts.cancelAt);
        try {
          const file = await E.make({ song: __song, panels: __panels, audio: '/__mv/audio.wav', signal: sig, onProgress: (p, msg) => log.push([Math.round(p * 100), msg]) });
          const buf = new Uint8Array(await file.arrayBuffer());
          window.__last = buf;
          return { ok: true, ms: performance.now() - t0, name: file.name, type: file.type, size: file.size, path: E.lastPath && E.lastPath(), vis, msgs: [...new Set(log.map(x => x[1].replace(/\d+%/, '')))].slice(0, 12) };
        } catch (e) { return { ok: false, err: e && e.message, ms: performance.now() - t0, vis }; }
        finally { document.removeEventListener('visibilitychange', onVis); }
      }, opts);
      if (r.ok) { const b64 = await page.evaluate(() => { let s = ''; const b = __last; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }); r.buf = Buffer.from(b64, 'base64'); }
      console.log(label, JSON.stringify({ ...r, buf: undefined }));
      results[label] = r; return r;
    };
    const check = (label, r) => {
      assert(r.ok, label + ' 실패: ' + r.err);
      assert.equal(r.type, 'video/mp4'); assert(/\.mp4$/.test(r.name));
      const info = inspectMp4(r.buf);
      assert(info.ok, label + ': MP4 아님 ' + JSON.stringify(info));
      assert(info.video && /^avc1|^avc3/.test(info.video), label + ': 영상이 H.264 가 아님 ' + info.video);
      assert(info.audio === 'mp4a', label + ': 소리가 AAC 가 아님 ' + info.audio);
      assert(Math.abs(info.durationSec - SEC) < 1.5, label + ': 길이 ' + info.durationSec);
      const f = path.join(OUT, label + '.mp4'); fs.writeFileSync(f, r.buf);
      if (has('ffprobe')) {
        const pr = JSON.parse(cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,profile,width,height,r_frame_rate,bit_rate,sample_rate,channels:format=format_name,duration', '-of', 'json', f]).toString());
        const v = pr.streams.find(s => s.codec_type === 'video'), a = pr.streams.find(s => s.codec_type === 'audio');
        assert(/mp4/.test(pr.format.format_name)); assert.equal(v.codec_name, 'h264'); assert.equal(a.codec_name, 'aac'); assert.equal(v.width, 1080); assert.equal(v.height, 1920); assert.equal(v.r_frame_rate, '30/1');
        if (label === 'foreground') { assert.match(v.profile, /High|Main/, '고화질 프로파일 ' + v.profile); assert(+a.bit_rate >= 150000, '소리 비트레이트 ' + a.bit_rate); }
        console.log('  ffprobe', JSON.stringify({ format: pr.format.format_name, dur: pr.format.duration, v: v.codec_name, a: a.codec_name + '/' + a.sample_rate + '/' + a.channels, vProfile: v.profile, vKbps: Math.round(v.bit_rate / 1000), aKbps: Math.round(a.bit_rate / 1000) }));
      }
      return info;
    };

    // 1) 앞에 둔 채로: 실제 재생보다 빨라야 한다
    const fg = await run('foreground');
    check('foreground', fg);
    assert(fg.ms < SEC * 1000, '실시간보다 빨라야 함: ' + Math.round(fg.ms) + 'ms / ' + SEC + 's');
    if (!process.env.MV_BASELINE) { assert.equal(fg.path, 'webcodecs', '빠른 경로(WebCodecs)여야 함'); assert(await page.evaluate(() => ReportV2.MusicVideoExport.VBPS >= 8e6), '고화질 목표 비트레이트 8Mbps 이상'); }

    // 2) 숨긴 탭 조건: Playwright 가 띄운 브라우저는 탭을 바꿔도 visibilityState 가 visible 로 남아(배경 제한 끄는 옵션), 크롬이 숨긴 탭에 거는 제한을 그대로 건다 —
    //    setTimeout/setInterval 은 최소 1초(긴 시간 숨기면 1분까지 늘어남), requestAnimationFrame 은 아예 멈춤, visibilityState=hidden.
    //    이 조건에서 실시간보다 빨리 끝나면 타이머·rAF 에 기대지 않는다는 뜻이다. (실제 탭 전환은 앱 브라우저에서 따로 확인)
    await page.evaluate(() => {
      const st = window.setTimeout, si = window.setInterval; window.__saved = { st, si, raf: window.requestAnimationFrame };
      window.setTimeout = (f, d, ...a) => st(f, Math.max(1000, d || 0), ...a); window.setInterval = (f, d, ...a) => si(f, Math.max(1000, d || 0), ...a);
      window.requestAnimationFrame = () => 0;
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));
    });
    const bg = await run('background');
    await page.evaluate(() => { window.setTimeout = __saved.st; window.setInterval = __saved.si; window.requestAnimationFrame = __saved.raf; delete document.visibilityState; delete document.hidden; });
    check('background', bg);
    assert(bg.ms < SEC * 1000, '숨긴 탭 조건에서도 실시간보다 빨라야 함: ' + Math.round(bg.ms));

    // 3) 그만두기
    const cc = await run('cancel', { cancelAt: 1500 });
    assert(!cc.ok && cc.err === 'cancel', '그만두기: ' + JSON.stringify(cc));

    // 4) 진짜 MP4 를 못 만드는 브라우저 흉내: WebCodecs 없음 + MediaRecorder 는 webm 만 → 파일을 내주면 안 된다
    const noMp4 = await page.evaluate(async () => {
      const saved = { VE: window.VideoEncoder, AE: window.AudioEncoder, its: MediaRecorder.isTypeSupported };
      window.VideoEncoder = undefined; window.AudioEncoder = undefined; MediaRecorder.isTypeSupported = t => /webm/.test(t);
      try { const E = ReportV2.MusicVideoExport; const can = E.canExport(); let err = null; try { await E.make({ song: __song, panels: {}, audio: '/__mv/audio.wav', signal: {} }); } catch (e) { err = e.message; } return { can, err }; }
      finally { window.VideoEncoder = saved.VE; window.AudioEncoder = saved.AE; MediaRecorder.isTypeSupported = saved.its; }
    });
    assert.deepEqual(noMp4, { can: false, err: 'unsupported' }, 'webm 만 되는 브라우저: ' + JSON.stringify(noMp4));

    // 4-2) 대체 경로(WebCodecs 없는 옛 사파리 흉내): 이 브라우저의 MediaRecorder 가 MP4 를 녹화할 수 있으면 실시간 녹화 → 결과도 진짜 MP4 여야 한다
    if (process.env.MV_RECORD !== '0') {
      const rec = await page.evaluate(async () => {
        const saved = { VE: window.VideoEncoder, AE: window.AudioEncoder }; window.VideoEncoder = undefined; window.AudioEncoder = undefined;
        try {
          const E = ReportV2.MusicVideoExport, path0 = E.plannedPath(); if (path0 !== 'record') return { path0 };
          const t0 = performance.now(), f = await E.make({ song: __song, panels: {}, audio: '/__mv/audio.wav', signal: {} });
          return { path0, path: E.lastPath(), ms: performance.now() - t0, check: ReportV2.MusicVideoMp4Check.inspectMp4(await f.arrayBuffer()) };
        } catch (e) { return { err: e.message }; } finally { window.VideoEncoder = saved.VE; window.AudioEncoder = saved.AE; }
      });
      console.log('record-fallback', JSON.stringify(rec));
      if (rec.path0 === 'record') { assert(!rec.err, rec.err); assert.equal(rec.path, 'record'); assert(rec.check.ok, '녹화 결과도 진짜 MP4: ' + JSON.stringify(rec.check)); }
      else assert(rec.err === undefined, JSON.stringify(rec));
    }

    // 5) 화면: 끝 화면 'MP4로 저장' → 플레이어를 닫아도 계속(아래 진행 표시) → 다 되면 '저장하기' 단추 + 숨긴 탭이면 제목에 ✅
    await page.addScriptTag({ url: '/report/v2/music-video.js' });
    await page.evaluate(async () => {
      const sd = ReportV2.SajuData.build(Manse.compute({ year: 1990, month: 5, day: 17, hour: 9, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.UTC(2026, 11, 3) });
      const of = window.fetch; window.fetch = (u, o) => String(u).startsWith('/api/music-video') ? Promise.resolve(new Response(JSON.stringify({ ok: true, audio: '/__mv/audio.wav', song: __song, panels: __panels }), { status: 200 })) : of(u, o);
      window.__tracks = []; ReportV2.MusicVideo.open({ sd, topic: 'self', track: (e) => __tracks.push(e) });
    });
    await page.click('.mv-go');
    await page.waitForFunction(() => { const a = document.getElementById('mv-sheet') && document.getElementById('mv-sheet')._audio; return a && a.duration > 0; });
    await page.evaluate(() => { const a = document.getElementById('mv-sheet')._audio; a.muted = true; a.playbackRate = 8; return a.play().catch(() => { }); });   // 시험 서버는 Range 가 없어 건너뛰기 대신 빨리 재생
    await page.waitForSelector('.mv-end [data-a="mp4"]', { timeout: SEC * 1000 }).catch(async e => { console.log('audio state', await page.evaluate(() => { const a = document.getElementById('mv-sheet')._audio; return { t: a.currentTime, d: a.duration, paused: a.paused, ended: a.ended, err: a.error && a.error.code, html: document.getElementById('mv-sheet').innerHTML.slice(-400) }; })); throw e; });
    await page.click('.mv-end [data-a="mp4"]');
    await page.waitForFunction(() => /만드는 중/.test(document.querySelector('.mv-end').innerText));
    assert.match(await page.$eval('.mv-end', e => e.innerText), /창을 닫거나 다른 탭에 가도 계속 만들어요/);
    await page.screenshot({ path: path.join(OUT, 'ui-1-progress.png') });
    await page.click('.mv-x');   // 플레이어 닫기 → 멈추지 않고 아래 진행 표시로
    assert.equal(await page.$('#mv-sheet'), null);
    await page.waitForSelector('#mv-job');
    assert.equal(await page.evaluate(() => ReportV2.MusicVideo.exportJob().state), 'run', '닫아도 계속 만들어야 함');
    await page.screenshot({ path: path.join(OUT, 'ui-2-dock.png') });
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); });
    await page.waitForFunction(() => ReportV2.MusicVideo.exportJob() && ReportV2.MusicVideo.exportJob().state === 'done', null, { timeout: SEC * 1000 });
    assert.match(await page.title(), /^✅/, '숨긴 탭에서 다 되면 제목에 ✅');
    await page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    assert.doesNotMatch(await page.title(), /✅/, '탭으로 돌아오면 제목 원래대로');
    const dockTxt = await page.$eval('#mv-job', e => e.innerText), href = await page.$eval('#mv-job a[download]', a => ({ href: a.href, name: a.download }));
    assert.match(dockTxt, /완성/); assert.match(dockTxt, /MP4 저장하기/); assert(/^blob:/.test(href.href) && /\.mp4$/.test(href.name));
    await page.screenshot({ path: path.join(OUT, 'ui-3-done.png') });
    assert.deepEqual(await page.evaluate(() => __tracks.filter(e => /export/.test(e))), ['mv_export_start', 'mv_export_done']);
    await page.click('#mv-job [data-a="dismiss"]'); assert.equal(await page.$('#mv-job'), null);

    assert.deepEqual(errors, [], '페이지 오류');
    console.log('OK music-video-export-browser', JSON.stringify({ sec: SEC, foregroundMs: Math.round(fg.ms), backgroundMs: Math.round(bg.ms), mb: +(fg.size / 1048576).toFixed(1) }));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
