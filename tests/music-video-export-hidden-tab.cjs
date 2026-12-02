// 내 사주 뮤직비디오 MP4 — '진짜 숨긴 탭' 확인(2026-12-03)
//  Playwright 로 띄운 브라우저는 배경 제한을 끄는 옵션 때문에 탭을 바꿔도 visible 로 남는다. 그래서 여기서는 보통 엣지(또는 크롬) 창을 그대로 띄우고
//  CDP(웹소켓)로만 조종한다: 내보내기를 시작한 뒤 같은 창에 새 탭을 앞으로 열어 이 탭을 실제 hidden 으로 만들고, 끝까지 만들어지는지·실시간보다 빠른지 본다.
// 실행: node tests/music-video-export-hidden-tab.cjs   (MV_FULL=0 이면 30초 곡, 기본 3분. MV_BROWSER 로 실행 파일 지정)
// 창이 하나 잠깐 뜬다(헤드리스로는 탭 숨김이 일어나지 않음).
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), cp = require('child_process'), assert = require('assert/strict');
const { inspectMp4 } = require('../report/v2/music-video-mp4check.js');
const SEC = process.env.MV_FULL === '0' ? 30 : 180;
const EXE = process.env.MV_BROWSER || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => fs.existsSync(f));
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  assert(EXE, '엣지/크롬 실행 파일을 찾지 못함(MV_BROWSER 로 지정)');
  const root = path.resolve('.');
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/__mv/page.html') { res.setHeader('content-type', 'text/html; charset=utf-8'); return res.end('<!doctype html><meta charset="utf-8"><title>mv</title><body>mv export</body>' + ['/engine.js', '/report/v2/saju-data.js', '/report/v2/music-video-lyrics-topics.js', '/report/v2/music-video-lyrics.js', '/report/v2/vendor/mp4-muxer-5.1.5.js', '/report/v2/music-video-mp4check.js', '/report/v2/music-video-export.js'].map(s => '<script src="' + s + '"></script>').join('')); }
    if (p === '/report/v2/music-video-export.js' && process.env.MV_EXPORT_SRC) { res.setHeader('content-type', 'text/javascript'); return res.end(fs.readFileSync(process.env.MV_EXPORT_SRC)); }   // 비교용: 다른 판
    const file = path.resolve(root, '.' + p); if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.setHeader('content-type', p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); res.end(d); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/__mv/page.html', port = 9400 + Math.floor(Math.random() * 400), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-hidden-'));
  const br = cp.spawn(EXE, ['--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--window-size=500,800', url], { stdio: 'ignore' });
  try {
    let targets = [];
    for (let i = 0; i < 50 && !targets.find(t => t.url === url); i++) { await sleep(300); try { targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json(); } catch (e) { } }
    const tgt = targets.find(t => t.url === url); assert(tgt, '페이지 탭을 못 찾음');
    const ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let id = 0; const wait = {}; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait[m.id]) { wait[m.id](m); delete wait[m.id]; } };
    const send = (method, params) => new Promise(ok => { const i = ++id; wait[i] = ok; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
    for (let i = 0; i < 50 && !(await ev('!!(window.ReportV2 && ReportV2.MusicVideoExport && window.Mp4Muxer && window.Manse)')); i++) await sleep(200);
    // 곡 + 박자 있는 WAV 를 페이지 안에서 만들고 내보내기 시작
    await ev(`(() => {
      const SEC = ${SEC};
      const sd = ReportV2.SajuData.build(Manse.compute({ year: 1990, month: 5, day: 17, hour: 9, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.now() });
      const song = ReportV2.MusicVideoLyrics.compose(sd, 'self'), k = SEC * 1000 / song.totalMs; let at = 0;
      song.sections.forEach(s => { s.durationMs = Math.round(s.durationMs * k); s.startMs = at; at += s.durationMs; }); song.totalMs = at;
      const sr = 44100, n = sr * SEC, buf = new ArrayBuffer(44 + n * 4), dv = new DataView(buf), w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
      for (let i = 0; i < n; i++) { const t = i / sr, b = (t * 100 / 60) % 1, v = Math.round(0.35 * Math.sin(2 * Math.PI * 220 * t) * (0.3 + 0.7 * Math.exp(-b * 6)) * 32767); dv.setInt16(44 + i * 4, v, true); dv.setInt16(46 + i * 4, v, true); }
      const audio = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
      window.__mv = { t0: performance.now(), p: 0, hiddenMs: 0, hidAt: 0, vis: [] };
      document.addEventListener('visibilitychange', () => { const t = performance.now(); __mv.vis.push([document.visibilityState, Math.round(__mv.p * 100)]); if (document.hidden) __mv.hidAt = t; else if (__mv.hidAt) { __mv.hiddenMs += t - __mv.hidAt; __mv.hidAt = 0; } });
      ReportV2.MusicVideoExport.make({ song, panels: {}, audio, signal: {}, onProgress: p => { __mv.p = p; __mv.n = (__mv.n || 0) + 1; if (document.hidden) __mv.nh = (__mv.nh || 0) + 1; } })
        .then(async f => { const ab = await f.arrayBuffer(), u = new Uint8Array(ab); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); __mv.b64 = btoa(s);
          __mv.done = { ms: Math.round(performance.now() - __mv.t0), size: f.size, path: ReportV2.MusicVideoExport.lastPath(), hiddenAtEnd: document.hidden, hiddenShare: Math.round((__mv.nh || 0) / (__mv.n || 1) * 100) / 100, hiddenMs: Math.round(__mv.hiddenMs + (__mv.hidAt ? performance.now() - __mv.hidAt : 0)) }; })
        .catch(e => { __mv.err = String(e && e.message); });
      return true;
    })()`);
    await sleep(2500);
    // 같은 창에 새 탭을 앞으로 → 이 탭은 진짜 hidden
    const bws = new WebSocket((await (await fetch('http://127.0.0.1:' + port + '/json/version')).json()).webSocketDebuggerUrl); await new Promise(ok => { bws.onopen = ok; });
    bws.send(JSON.stringify({ id: 1, method: 'Target.createTarget', params: { url: 'about:blank', newWindow: false, background: false } }));
    await sleep(1500);
    const visNow = await ev('document.visibilityState');
    console.log('다른 탭을 앞으로 연 뒤 이 탭:', visNow);
    let st; for (let i = 0; i < SEC * 4; i++) { await sleep(1000); st = await ev('({ p: __mv.p, done: __mv.done, err: __mv.err })'); if (st.done || st.err) break; }
    assert(!st.err, '실패: ' + st.err); assert(st.done, '끝나지 않음');
    const b64 = await ev('__mv.b64'), info = inspectMp4(Buffer.from(b64, 'base64')), vis = await ev('__mv.vis');
    console.log(JSON.stringify({ sec: SEC, ...st.done, vis, info }));
    assert.equal(visNow, 'hidden', '탭이 실제로 숨겨지지 않음(이 환경에선 확인 불가)');
    assert(st.done.hiddenAtEnd && st.done.hiddenShare > 0.6, '대부분 숨긴 상태에서 만들어져야 함(진행 알림 중 숨김 비율 ' + st.done.hiddenShare + ')');
    assert(info.ok, 'MP4 아님 ' + JSON.stringify(info));
    assert(st.done.ms < SEC * 1000, '숨긴 탭에서 실시간보다 빨라야 함');
    fs.mkdirSync('output/music-video-export', { recursive: true }); fs.writeFileSync('output/music-video-export/hidden-tab.mp4', Buffer.from(b64, 'base64'));
    console.log('OK music-video-export-hidden-tab');
    ws.close(); bws.close();
  } finally { br.kill(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
