// 만세력(루트 index.html) PDF 메일 보내기 — '진짜 숨긴 탭'에서도 끝까지 가는지(2026-12-10)
//  Playwright 브라우저는 탭을 바꿔도 visible 로 남아서, 보통 엣지(또는 크롬) 창을 띄우고 CDP 로만 조종한다(music-video-export-hidden-tab.cjs 와 같은 방식).
//  전체 섹션 PDF 를 메일로 보내기 시작 → 같은 창에 새 탭을 앞으로 열어 이 탭을 hidden 으로 → 끝나는지·나눠 보냈는지·탭 제목 ✅ 를 본다.
//  메일 API 는 페이지 안에서 fetch 를 가로채 성공으로 돌려준다(실제 발송 없음). html2canvas·jsPDF 는 CDN 에서 받으므로 인터넷이 필요하다.
// 실행: node tests/export-hidden-tab.cjs   (XP_BROWSER 로 실행 파일, XP_SRC 로 비교할 다른 index.html 지정)
// 창이 하나 잠깐 뜬다(헤드리스로는 탭 숨김이 일어나지 않음).
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), cp = require('child_process'), assert = require('assert/strict');
const EXE = process.env.XP_BROWSER || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => fs.existsSync(f));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LIMIT = +process.env.XP_LIMIT_SEC || 300;

(async () => {
  assert(EXE, '엣지/크롬 실행 파일을 찾지 못함(XP_BROWSER 로 지정)');
  const root = path.resolve('.');
  const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/api/')) { res.setHeader('content-type', 'application/json'); return res.end('{}'); }
    if ((p === '/' || p === '/index.html') && process.env.XP_SRC) { res.setHeader('content-type', TYPES['.html']); return res.end(fs.readFileSync(process.env.XP_SRC)); }
    let file = path.resolve(root, '.' + p); if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(d); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/', port = 9400 + Math.floor(Math.random() * 400), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xp-hidden-'));
  const br = cp.spawn(EXE, ['--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--window-size=1200,900', url], { stdio: 'ignore' });
  try {
    let targets = [];
    for (let i = 0; i < 50 && !targets.find(t => t.url === url); i++) { await sleep(300); try { targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json(); } catch (e) { } }
    const tgt = targets.find(t => t.url === url); assert(tgt, '페이지 탭을 못 찾음');
    const ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let id = 0; const wait = {}; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait[m.id]) { wait[m.id](m); delete wait[m.id]; } };
    const send = (method, params) => new Promise(ok => { const i = ++id; wait[i] = ok; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
    for (let i = 0; i < 60 && !(await ev('!!document.querySelector(\'[data-export="mail"]\')')); i++) await sleep(250);
    // 메일 API 가로채기·확인 창 자동 승인, 진행 기록
    await ev(`(() => {
      window.__xp = { posts: [], alerts: [], vis: [], hidPages: 0, pages: 0, titles: [] };
      window.confirm = () => true; window.alert = m => __xp.alerts.push(m);
      const of = window.fetch; window.fetch = (u, o) => { if (/mail-pdf|kakao-pdf/.test(String(u))) { const b = JSON.parse(o.body); __xp.posts.push({ len: b.content.length, part: b.part, parts: b.parts, hidden: document.hidden }); return Promise.resolve(new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } })); } return of(u, o); };
      document.addEventListener('visibilitychange', () => __xp.vis.push(document.visibilityState));
      new MutationObserver(() => { const s = document.querySelector('.xp-prog span'); if (s && /쪽/.test(s.textContent)) { __xp.pages++; if (document.hidden) __xp.hidPages++; } }).observe(document.body, { subtree: true, childList: true, characterData: true });
      new MutationObserver(() => __xp.titles.push(document.title)).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
      return true; })()`);
    await ev(`document.querySelector('[data-export="mail"]').click(), true`);
    for (let i = 0; i < 80 && !(await ev('!!document.querySelector(\'.xpp [data-xpp="all"]\')')); i++) await sleep(250);
    await ev(`(() => { document.querySelector('.xpp [data-xpp="all"]').click(); const m = document.querySelector('.xpp [data-xpm]'); m.value = 'me@example.com'; m.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.xpp [data-xpp="mail"]').click(); __xp.t0 = performance.now(); return true; })()`);
    await sleep(2000);
    // 같은 창에 새 탭을 앞으로 → 이 탭은 진짜 hidden
    const bws = new WebSocket((await (await fetch('http://127.0.0.1:' + port + '/json/version')).json()).webSocketDebuggerUrl); await new Promise(ok => { bws.onopen = ok; });
    bws.send(JSON.stringify({ id: 1, method: 'Target.createTarget', params: { url: 'about:blank', newWindow: false, background: false } }));
    await sleep(1500);
    const visNow = await ev('document.visibilityState');
    console.log('다른 탭을 앞으로 연 뒤 이 탭:', visNow);
    let st; for (let i = 0; i < LIMIT; i++) { await sleep(1000); st = await ev('({ done: __xp.alerts.length > 0, busy: !!document.querySelector(".xp-prog") })'); if (st.done) break; }
    const r = await ev('({ sec: Math.round((performance.now() - __xp.t0) / 1000), hidden: document.hidden, title: document.title, posts: __xp.posts, alerts: __xp.alerts, pages: __xp.pages, hidPages: __xp.hidPages, vis: __xp.vis, ticks: __xp.titles.filter(t => /⏳/.test(t)).length })');
    console.log(JSON.stringify({ ...r, posts: r.posts.map(p => ({ MB: (p.len / 1048576).toFixed(1), part: p.part, parts: p.parts, hidden: p.hidden })) }));
    assert.equal(visNow, 'hidden', '탭이 실제로 숨겨지지 않음(이 환경에선 확인 불가)');
    assert(st && st.done, `숨긴 탭에서 ${LIMIT}초 안에 끝나지 않음`);
    assert(r.alerts.some(a => /보냈습니다/.test(a)), '보냈다는 안내: ' + r.alerts.join(' / '));
    assert(r.posts.length >= 2 && r.posts.every(p => p.hidden), '숨긴 상태에서 나눠 보냄: ' + r.posts.length);
    assert(r.hidden && /^✅/.test(r.title), '끝나면 탭 제목 ✅: ' + r.title);
    assert(r.ticks > 0, '진행 중 탭 제목 ⏳');
    console.log('OK export-hidden-tab', r.sec + '초');
  } finally { try { br.kill(); } catch (e) { } server.close(); setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { } process.exit(process.exitCode || 0); }, 800); }
})().catch(e => { console.error(e); process.exitCode = 1; });
