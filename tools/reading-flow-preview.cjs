// 장 흐름 미리보기(2026-12-18): 운영 게시 문안(rebuild)으로 주제별 장을 그려 output/flow-preview/사주-주제.html 로 — 로컬 서버에서 열어 폰·PC 확인. 아래 머리말은 reading-natural-audit 에서 가져온 로더
// (원래: 고객 화면 전체 장 문장 자연스러움·반복 전수 검사(읽기 전용, 2026-12-05):  node tools/reading-natural-audit.cjs [--charts 8] [--out docs/READING_NATURAL_AUDIT]
// 사용자: "이번에 바꾸면서 전체 장의 문장이 자연스럽게 읽히는지 반복되진 않는지 전수 검토해"
// 한 사람이 실제로 받는 글자(상세풀이 84장 — 심화 블록 포함, 심화 화면 SECTIONS, 토정 신년운세)를 접기 밖 본문만 모아
//  1) 반복: 같은 문장이 여러 장에 / 한 장 안에 두 번 / 거의 같은 문장 / 한 장 안 비슷한 문장(2-gram 자카드 ≥ --sim 0.45) / 같은 첫머리가 연달아
//  2) 어색함: 조사 받침 어긋남·같은 낱말 겹침·빈 괄호·남은 undefined·문장 부호·습니다체 섞임·긴 문장·남은 한자
// 결과: OUT.md(요약·표본) · OUT-dump/사주_*.txt(사람이 처음부터 끝까지 읽는 본문)
const fs = require('fs'), vm = require('vm'), path = require('path'), url = require('url');
const root = path.join(__dirname, '..'), v2 = path.join(root, 'report/v2');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg('charts', 8), OUT = path.resolve(root, arg('out', 'docs/READING_NATURAL_AUDIT')), NL = String.fromCharCode(10);
(async () => {
  const noop = () => {}, el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, getAttribute: () => null, appendChild: noop, addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [], remove: noop, insertAdjacentHTML: noop, dataset: {}, children: [], innerHTML: '', textContent: '' });
  const store = new Map(), ls = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), key: () => null, length: 0 };
  const G = globalThis;
  try { Object.defineProperty(G, 'navigator', { value: { userAgent: 'node', language: 'ko' }, configurable: true, writable: true }); } catch (e) { }
  Object.assign(G, { window: G, self: G, localStorage: ls, sessionStorage: ls, location: { hostname: 'localhost', search: '?mantraFlags=lifeNarrative,premiumDepth', hash: '', href: 'http://localhost/report/v2/', pathname: '/report/v2/', origin: 'http://localhost' },
    document: { readyState: 'complete', documentElement: el(), body: el(), head: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, removeEventListener: noop, cookie: '' },
    addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }), requestAnimationFrame: f => setTimeout(f, 0), getComputedStyle: () => ({}), innerWidth: 1200, innerHeight: 800, scrollTo: noop,
    fetch: () => Promise.reject(new Error('offline')), MANTRA_FLAGS: { lifeNarrative: true, premiumDepth: true, topicDeep: true, luckCycle: true, elementFlow: true } });
  const html = fs.readFileSync(path.join(v2, 'index.html'), 'utf8'), srcs = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const fileOf = s => s.startsWith('/') ? path.join(root, s) : path.join(v2, s), failed = [];
  { const st = G.__css = {}, hd = Object.assign(el(), { appendChild: x => { st[x.id || 'x' + Object.keys(st).length] = x; } }); G.document.head = hd; G.document.getElementById = i => st[i] || null; } // 화면에서 붙는 스타일 모으기
  for (const s of srcs) { const f = fileOf(s); if (!fs.existsSync(f)) { failed.push(s); continue; } try { vm.runInThisContext(fs.readFileSync(f, 'utf8'), { filename: f }); } catch (e) { failed.push(s + ' — ' + e.message.slice(0, 80)); } }
  const R = G.ReportV2, M = G.Manse, P = G.MantraPlainTerms;
  require(path.join(root, 'report/newyear/node-loader.js'));
  const NY = G.NewyearCompose;
  const { bundles } = await import(url.pathToFileURL(path.join(root, 'editorial/rebuild-20261022/index.mjs')).href);
  const C = await import(url.pathToFileURL(path.join(root, 'editorial/rebuild-20261022/compose.mjs')).href);
  const entries = Object.entries(bundles).filter(([b]) => b !== 'pilot').flatMap(([, l]) => l), chapters = [...new Set(entries.map(e => e.chapters[0]))].sort();
  const ROLE = { core: 'title', basis: 'why', notice: 'why', example: 'reality', positive: 'strength', negative: 'risk', advice: 'practice', applications: 'reinforce', second: 'reality', secondAdvice: 'practice' };
  const catalog = G.MantraEditorial ? (G.MantraEditorial.defaults().chapters || []) : [], titleOf = id => (catalog.find(c => c.id === id) || {}).title || id;
  // 접기(details) 안·스크립트·그림은 빼고, 블록 경계는 줄바꿈으로
  const strip = h => h.replace(/<section\b[^>]*data-sc="[^"]*_text_(?:why|basis|terms)\b[^"]*"[\s\S]*?<\/section>/g, ' ').replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<\/strong>\s*(?=<(?:span|small|p|div)\b)/g, '</strong>\n').replace(/<small\b/g, '\n<small')
    .replace(/<\/?(?:h[1-6]|p|li|div|dt|dd|figcaption|br|tr|td|th|section|summary|figure|ol|ul|dl|label|b|small|span)\b[^>]*>/g, m => /^<\/?(b|span)\b/.test(m) ? '' : '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').replace(/ *\n[\n ]*/g, '\n').trim();
  const sents = t => t.split(/\n|(?<=[.!?])\s+(?=[^\s])/).map(s => s.trim()).filter(s => /[가-힣]/.test(s));
  const BIRTHS = [[1992, 6, 23, 7, 'M'], [1985, 11, 2, 14, 'F'], [1970, 3, 9, 7, 'M'], [2001, 8, 30, 22, 'F'], [1960, 1, 15, 3, 'F'], [1997, 4, 4, 9, 'M'], [1978, 12, 12, 18, 'F'], [1988, 7, 7, 11, 'M'], [1995, 2, 19, 0, 'F'], [1965, 9, 28, 16, 'M'], [2008, 5, 5, 5, 'F'], [1982, 10, 10, 20, 'M']].slice(0, N);
  const now = Date.UTC(2026, 11, 5, 3), docs = []; // docs: {chart, screen, id, title, lines[]}
  for (const [y, mo, d, h, g] of BIRTHS) {
    const chart = [y, mo, d, h, g].join('-');
    R.FactOnce && R.FactOnce.reset && R.FactOnce.reset();
    const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }), sd = R.SajuData.build(ch, { now }), vd = Object.assign({}, sd, { name: '민준' });
    const rep = C.composeReport(entries, sd, chapters, { preview: true }), byCh = Object.fromEntries(rep.chapters.map(x => [x.chapter, x]));
    for (const id of chapters) {
      const cc = byCh[id], paras = {};
      (cc && cc.sections || []).forEach(s => { const r = ROLE[s.key]; if (!r) return; paras[r] = paras[r] ? paras[r] + ' ' + s.text : s.text; });
      const c = { id, editorialContractId: id, editorialTopicId: id.split('_')[1], title: titleOf(id), readingVisualData: vd, readingParagraphs: Object.entries(paras).map(([role, text]) => ({ role, text })) };
      Object.defineProperty(c, 'readingFeature', { value: { M, ch, sd, now, name: '민준', assets: {}, videos: {} } });
      for (const [h0, ps0] of Object.entries((R.ChapterMerge && R.ChapterMerge.GROUPS) || {})) if (ps0.includes(id)) c.mergedInto = h0;
      let out = ''; try { out = R.ReadingText.html(c, 0); } catch (e) { out = '<p>ERR ' + e.message + '</p>'; }
      docs.push({ chart, id, title: titleOf(id), out });
    }
    if (docs.length > 400) break;
  }
  const merge = (R.ChapterMerge && R.ChapterMerge.GROUPS) || {}, partOf = {}; Object.entries(merge).forEach(([h, ps]) => ps.forEach(p => partOf[p] = h));
  const dir = path.join(root, 'output/flow-preview'); fs.mkdirSync(dir, { recursive: true });
  const css = ['viewer.css', 'reader.css', 'reading-feature.css', 'deep.css', 'seal-reader.css', '/report/natal-table.css', '/report/occult-theme.css', 'life.css', 'explore.css', 'block-unify.css', 'article-theme.css', 'viz-box.css'].map(h => '<link rel="stylesheet" href="' + (h[0] === '/' ? h : '/report/v2/' + h) + '?t=' + Date.now() + '">').join('');
  const js = ['no-score.js', 'prose-tidy.js', 'reader-tidy.js'].map(h => '<script src="/report/v2/' + h + '?t=' + Date.now() + '"></script>').join('');
  const myeong = '<script src="/report/v2/seal-reader.js?t=' + Date.now() + '"></script><script>document.querySelectorAll("article.chap .seal-body").forEach(function(b){ReportV2.SealReader.articles(document,Array.from(b.querySelectorAll(".rd-sec"))).forEach(function(r){r.classList.add("mb-on")})})</script>';
  for (const chart of [...new Set(docs.map(d => d.chart))]) for (const tp of ['self', 'wealth', 'career', 'love']) {
    const list = docs.filter(d => d.chart === chart && d.id.split('_')[1] === tp);
    if (!list.length) continue;
    const order = []; list.forEach(d => { if (partOf[d.id]) return; order.push(d); (merge[d.id] || []).forEach(p => { const x = list.find(y => y.id === p); if (x) order.push(Object.assign({ part: true }, x)); }); });
    const toc = order.filter(d => !d.part).map((d, i) => '<a href="#' + d.id + '">' + (i + 1) + '. ' + d.title + '</a>').join(' · ');
    const html = '<!doctype html><html lang="ko" data-light="reader"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + css + Object.values(globalThis.__css || {}).filter(x => x.textContent).map(x => '<style id="' + (x.id || '') + '">' + x.textContent + '</style>').join('') + '<script src="/report/light-theme.js?t=' + Date.now() + '"></script><style data-lt-skip>body{margin:0}.toc{font-size:12px;padding:10px;line-height:1.9}.toc a{color:#9ab}#chapter{max-width:760px;margin:0 auto;padding:0 12px}article.chap{margin:28px 0 60px}.partmark{font-size:12px;color:#8fb0e8;margin:30px 0 0;border-top:1px dashed #2a3550;padding-top:10px}</style></head><body><div class="toc">' + toc + '</div><main id="chapter">' +
      order.map(d => (d.part ? '<p class="partmark">이어서 · ' + d.title + '</p>' : '') + '<article class="chap" id="' + d.id + '"><div class="seal-shell mb-skin"><div class="seal-body">' + d.out + '</div></div></article>').join('') + '</main>' + myeong + js + '</body></html>';
    fs.writeFileSync(path.join(dir, chart + '-' + tp + '.html'), html);
  }
  console.log('written', fs.readdirSync(dir).length);
})().catch(e => { console.error(e); process.exit(1); });
