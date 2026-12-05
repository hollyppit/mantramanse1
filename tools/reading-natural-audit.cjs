// 고객 화면 전체 장 문장 자연스러움·반복 전수 검사(읽기 전용, 2026-12-05):  node tools/reading-natural-audit.cjs [--charts 8] [--out docs/READING_NATURAL_AUDIT]
// 사용자: "이번에 바꾸면서 전체 장의 문장이 자연스럽게 읽히는지 반복되진 않는지 전수 검토해"
// 한 사람이 실제로 받는 글자(상세풀이 84장 — 심화 블록 포함, 심화 화면 SECTIONS, 토정 신년운세)를 접기 밖 본문만 모아
//  1) 반복: 같은 문장이 여러 장에 / 한 장 안에 두 번 / 거의 같은 문장 / 같은 첫머리가 연달아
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
      let out = ''; try { out = R.ReadingText.html(c, 0); } catch (e) { continue; }
      docs.push({ chart, screen: '상세풀이', id, title: titleOf(id), lines: sents(strip(out)) });
    }
    for (const [id, fn] of Object.entries(R.Deep.SECTIONS)) { let o; try { o = fn({ M, ch, sd, now, name: '민준', assets: {}, videos: {} }); } catch (e) { continue; } if (!o || !o.scenes) continue;
      docs.push({ chart, screen: '심화', id, title: o.title || id, lines: sents(strip(P.html(o.scenes.map(s => s.html || '').join('')))) }); }
    try { const r = NY.compose({ birth: { year: y, month: mo, day: d, hour: h, minute: 0, gender: g, calendar: 'solar' }, targetYear: 2027, mode: 'preview' });
      for (const cp of r.chapters) { const L = [];
        (function w(o, k) { if (typeof o === 'string') { if (/[가-힣]/.test(o) && !/^(id|role|tone|cls|key|gz|img|icon|group|k)$/.test(k)) L.push(...sents(P.text(o.replace(/<[^>]+>/g, ' ')))); return; }
          if (o && typeof o === 'object') { if (o.role === 'basis' || o.id === 'basis') return; for (const [kk, v] of Object.entries(o)) { if (/^(basis|reasons|rule|saju|tojeong)$/.test(kk)) continue; w(v, Array.isArray(o) ? k : kk); } } })(cp, '');
        docs.push({ chart, screen: '신년운세', id: 'ny_' + cp.id, title: cp.title || cp.id, lines: L }); }
    } catch (e) { failed.push('newyear ' + chart + ' ' + e.message); }
  }
  // ── 검사
  const norm = s => s.replace(/민준님?/g, '◯').replace(/\d+/g, 'N').replace(/[‘’“”"'「」]/g, '').replace(/\s+/g, ' ').trim();
  const core = s => norm(s).replace(/[^가-힣]/g, '');
  const JONG = c => { const k = c.charCodeAt(0) - 0xAC00; return k < 0 || k > 11171 ? -1 : k % 28; };
  const PART = { 은: 1, 이: 1, 을: 1, 과: 1, 으로: 1, 이에요: 1, 이라: 1, 이라서: 1, 이나: 1, 이랑: 1, 는: 0, 가: 0, 를: 0, 와: 0, 로: 0, 예요: 0, 라: 0, 라서: 0, 나: 0, 랑: 0 };
  const PRE = /([가-힣])((?:[’”'"」』)\]]|\([^)]*\))+)(이에요|예요|이라서|라서|으로|이라|이나|이랑|은|는|이|가|을|를|과|와|로|라|나|랑)(?![가-힣])/g;
  const DICTV = [...new Set((P.DICT || []).map(x => x[1]).filter(v => /[가-힣]$/.test(v) && v.length >= 2))].sort((a, b) => b.length - a.length);
  const DRE = new RegExp('(' + DICTV.map(v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(이에요|예요|은|는|을|를|과|와)(?![가-힣])', 'g');
  const partBad = (last, p) => { const j = JONG(last); if (j < 0 || !(p in PART)) return false; if (p === '로' || p === '으로') return p === '로' ? (j !== 0 && j !== 8) : (j === 0 || j === 8); return PART[p] === 1 ? j === 0 : j !== 0; };
  const issues = []; const add = (kind, doc, s, extra) => issues.push({ kind, chart: doc.chart, screen: doc.screen, id: doc.id, s, extra });
  const LONG = 110, HANJA = /[一-鿿]/, PROSE = t => t.length >= 15 && /(?:요|다|까|죠|세요)[.!?]?$/.test(t);
  for (const doc of docs) {
    const seen = new Map(), formal = [], polite = [];
    doc.lines.forEach((s, i) => {
      if (s.length < 6) return;
      // 같은 장 안 반복
      const k = norm(s); if (PROSE(s)) { if (seen.has(k)) add('한 장 안 같은 문장', doc, s); else seen.set(k, i); }
      // 어색함
      let m; PRE.lastIndex = 0; while ((m = PRE.exec(s))) { const inner = m[2].replace(/^\(([^)]*)\)$/, '$1'), lastH = (/\(/.test(m[2]) ? m[1] : m[1]); if (partBad(lastH, m[3])) add('조사 받침', doc, s, m[0]); }
      DRE.lastIndex = 0; while ((m = DRE.exec(s))) if (partBad(m[1].slice(-1), m[2])) add('조사 받침', doc, s, m[0]);
      const dup = s.match(/(?<![가-힣])([가-힣]{2,})\s+\1(?![가-힣])/); if (dup && !/^(하나|조금|천천히|아주|자꾸|점점|가끔|모두|하루|한 번|따로|차근)$/.test(dup[1])) add('낱말 겹침', doc, s, dup[0]);
      const dup2 = s.match(/(?<![가-힣])([가-힣]{2,}) ([가-힣]+ )?\1(?:은|는|이|가|을|를|의|과|와|에|도)?(?![가-힣])/); if (!dup && dup2 && dup2[1].length >= 3) add('가까이 같은 말', doc, s, dup2[0]);
      if (/\(\s*\)|\.\.(?!\.)|,\s*[,.]|\s[,.](?!\d)|undefined|NaN|null|\[object|요요[.!?]?$|다요|해요요|d00대|이에요요|의 의 |을를|는은|가이/.test(s)) add('부호·잔해', doc, s);
      if (s.length > LONG) add('긴 문장', doc, s, s.length + '자');
      if (HANJA.test(s.replace(/\([^)]*\)/g, ''))) add('한자', doc, s);
      if (/(?:습니다|입니다|됩니다|합니다|십시오)[.!?]?$/.test(s)) formal.push(s); else if (/요[.!?]?$/.test(s)) polite.push(s);
    });
    if (formal.length && polite.length) formal.forEach(s => add('말투 섞임', doc, s));
    // 같은 첫머리 연달아 3번
    for (let i = 2; i < doc.lines.length; i++) { const a = core(doc.lines[i]).slice(0, 5); if (a.length === 5 && !/^분기/.test(a) &&a === core(doc.lines[i - 1]).slice(0, 5) && a === core(doc.lines[i - 2]).slice(0, 5)) add('같은 첫머리 연달아', doc, doc.lines[i], a); }
  }
  // 여러 장에 걸친 반복(한 사람 기준): 같은 문장 / 거의 같은 문장(앞 18자·뒤 10자 같음)
  const cross = {}, near = {};
  const grpOf = d => d.chart + '|' + d.screen + '|' + (d.screen === '상세풀이' ? d.id.split('_')[1] : '');
  for (const chart of [...new Set(docs.map(grpOf))]) {
    const byK = new Map(), byN = new Map();
    docs.filter(d => grpOf(d) === chart).forEach(d => d.lines.forEach(s => { if (s.length < 20 || !PROSE(s)) return; const k = norm(s), c = core(s);
      (byK.get(k) || byK.set(k, { s, at: new Set() }).get(k)).at.add(d.screen + ':' + d.id);
      if (c.length >= 30) { const nk = c.slice(0, 18) + '|' + c.slice(-10); (byN.get(nk) || byN.set(nk, { v: new Map() }).get(nk)).v.set(k, { s, at: d.screen + ':' + d.id }); } }));
    byK.forEach(v => { if (v.at.size >= 2) { const key = norm(v.s); const X = cross[key] = cross[key] || { s: v.s, charts: 0, maxAt: 0, at: new Set() }; X.charts++; X.maxAt = Math.max(X.maxAt, v.at.size); v.at.forEach(a => X.at.add(a)); } });
    byN.forEach(v => { if (v.v.size >= 2) { const vs = [...v.v.values()], key = core(vs[0].s).slice(0, 18); const X = near[key] = near[key] || { ex: vs.slice(0, 3), charts: 0 }; X.charts++; } });
  }
  // ── 결과
  const byKind = {}; issues.forEach(x => { const K = byKind[x.kind] = byKind[x.kind] || new Map(); const k = norm(x.s); if (!K.has(k)) K.set(k, Object.assign({ n: 0, at: new Set() }, x)); const e = K.get(k); e.n++; e.at.add(x.screen + ':' + x.id); });
  const crossL = Object.values(cross).sort((a, b) => b.maxAt - a.maxAt || b.charts - a.charts), nearL = Object.values(near).sort((a, b) => b.charts - a.charts);
  const md = ['# 전체 장 문장 자연스러움·반복 전수 검사', '', `- 사주 ${BIRTHS.length}개 · 화면 ${docs.length}개(상세풀이 ${docs.filter(d => d.screen === '상세풀이').length}, 심화 ${docs.filter(d => d.screen === '심화').length}, 신년운세 ${docs.filter(d => d.screen === '신년운세').length}) · 문장 ${docs.reduce((a, d) => a + d.lines.length, 0)}`,
    `- 여러 장에 같은 문장(한 사람 기준, 20자 이상) ${crossL.length}종 · 거의 같은 문장 ${nearL.length}종`, ...Object.entries(byKind).map(([k, K]) => `- ${k}: ${K.size}종(${[...K.values()].reduce((a, e) => a + e.n, 0)}회)`), failed.length ? '- 싣지 못함: ' + failed.join(' / ') : '', '',
    '## 여러 장에 같은 문장', '', ...crossL.slice(0, 300).map(x => `- (${x.charts}명 · 최대 ${x.maxAt}곳) ${x.s}  ⟵ ${[...x.at].slice(0, 6).join(', ')}`), '',
    '## 거의 같은 문장', '', ...nearL.slice(0, 200).map(x => `- (${x.charts}명) ` + x.ex.map(e => e.s + ' ⟵ ' + e.at).join('  ‖  ')), '',
    ...Object.entries(byKind).flatMap(([k, K]) => ['## ' + k, '', ...[...K.values()].sort((a, b) => b.n - a.n).slice(0, 250).map(e => `- (${e.n}회 · ${[...e.at].slice(0, 3).join(', ')})${e.extra ? ' [' + e.extra + ']' : ''} ${e.s}`), ''])];
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT + '.md', md.join(NL));
  const DD = OUT + '-dump'; fs.mkdirSync(DD, { recursive: true });
  for (const chart of [...new Set(docs.map(d => d.chart))].slice(0, 2)) for (const scr of ['상세풀이', '심화', '신년운세'])
    fs.writeFileSync(path.join(DD, chart + '_' + scr + '.txt'), docs.filter(d => d.chart === chart && d.screen === scr).map(d => '### ' + d.id + ' ' + d.title + NL + d.lines.join(NL)).join(NL + NL));
  fs.writeFileSync(OUT + '.json', JSON.stringify({ cross: crossL.map(x => ({ s: x.s, charts: x.charts, maxAt: x.maxAt, at: [...x.at] })), near: nearL, issues: Object.fromEntries(Object.entries(byKind).map(([k, K]) => [k, [...K.values()].map(e => ({ s: e.s, n: e.n, at: [...e.at], extra: e.extra }))])) }, null, 1));
  console.log(md.slice(0, 4 + Object.keys(byKind).length + 1).join(NL));
})().catch(e => { console.error(e); process.exit(1); });
