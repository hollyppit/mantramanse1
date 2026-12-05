// 고객 화면 전체 장 문장 자연스러움·반복 전수 검사(읽기 전용, 2026-12-05):  node tools/reading-natural-audit.cjs [--charts 8] [--out docs/READING_NATURAL_AUDIT]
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
  // 한자 검사에서 일부러 넣은 디자인 이름표는 뺀다(2026-12-06): '命簿 · 점검표'·'動 · 움직일 해'·'2026년 · 準 · …'·'壬申 · 뜻'(한자 1~2자 + ' · ' + 한글),
  //  목록 번호 一~十, '木 목 …' 오행 표, '토정비결 원문:'·'토정비결 N월:'·'괘의 첫 글귀:' 줄, '미래의 네가命' 도장 글자
  const hanjaBody = s => /^(?:토정비결 (?:원문(?:\([^)]*\))?|\d{1,2}월)|괘의 첫 글귀)\s*:/.test(s) ? '' : s.replace(/\([^)]*\)/g, '')
    .replace(/[一-鿿]{1,2} · (?=[가-힣\d])/g, '').replace(/^[一二三四五六七八九十](?=[가-힣])/, '').replace(/[木火土金水] (?=[목화토금수](?:[^가-힣]|$))/g, '').replace(/(?<=[가-힣])命$/, '');
  const SIM = +arg('sim', 0.45), simPairs = new Map();
  // 틀 채움(목록·시기표처럼 같은 틀에 칸만 바뀐 줄)은 되풀이로 보지 않는다:
  //  ① 둘 다 날짜·달·'1년 ·' 머리로 시작하는 표 줄  ② 시제만 다름(…졌어요/…져요)  ③ '한 번 더·또 …이어져요'처럼 다음 시기로 잇는 말만 다름
  //  ④ 두 말 자리만 맞바꿈  ⑤ 낱말 1~4개만 서로 바뀌고 바뀐 낱말끼리 줄기가 안 겹침(독립심/이해력, 비장/위장)
  //  단, 앞머리 이름표(＋/－, '분야 (부담 N)')만 다르거나 한쪽이 다른 쪽을 품거나 바뀐 낱말이 같은 줄기(주다가/주다 보면)면 되풀이로 본다
  const TENSE = t => t.replace(/이었어요/g, '이에요').replace(/였어요/g, '예요').replace(/졌어요/g, '져요').replace(/됐어요/g, '돼요').replace(/했어요/g, '해요').replace(/웠어요/g, '워요').replace(/었어요/g, '어요');
  const STRUCT = /^(?:한|번|더|또|시기예요\.?|시기가|이어져요\.?|바탕이에요\.?|바탕이|돼요\.?|들어와요\.?|N년이(?:에요\.?)?|깔려(?:요\.?)?|있어요\.?|N[월년]은|달이에요\.?|해예요\.?)$/;
  const PARTC = /[이가은는을를의에도로와과요]$/;
  const simTemplate = (a0, b0) => {
    const HEAD = /^(?:N[.년월]|N월|◯?N년|N\.N월|N년 ·)/; if (HEAD.test(a0) && HEAD.test(b0)) return true;
    // 앞머리 이름표(＋/－, '사업 · 거래 (부담 N)')를 걷어 낸 몸통끼리 비교한다
    const body = t => TENSE(t).replace(/^[＋－+\-]\s*/, '').replace(/^[^()]{0,24}\(부담 N\)\s*/, '');
    if (TENSE(a0) === TENSE(b0)) return true;                                       // 지난 시기/지금 시기 표 줄(…졌어요/…져요)
    const a = body(a0), b = body(b0); if (a === b) return false;
    const x = a.split(' '), y = b.split(' '), L = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const dx = [], dy = []; let i = 0, j = 0; while (i < x.length && j < y.length) { if (x[i] === y[j]) { i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) dx.push(i++); else dy.push(j++); } while (i < x.length) dx.push(i++); while (j < y.length) dy.push(j++);
    if (!dx.length || !dy.length) return false;                                   // 한쪽이 다른 쪽을 품음 → 되풀이
    const bag = t => [...t.replace(/[^가-힣]|[이가은는을를]/g, '')].sort().join(''); if (bag(a) === bag(b)) return true;   // 두 말 자리만 맞바꾼 줄(토정비결은 밝게, 사주는…)
    const ex = dx.map(k => x[k]).filter(t => !STRUCT.test(t)), ey = dy.map(k => y[k]).filter(t => !STRUCT.test(t));
    if (!ex.length && !ey.length) return true;                                      // 시제·'한 번 더 이어져요'만 다름
    if (!ex.length || !ey.length || ex.length > 4 || ey.length > 4) return false;
    // 바뀐 낱말끼리 글자를 나누면(주다가/주다 보면, 좋을/좋은) 같은 말을 고쳐 쓴 것, 아니면 칸만 바꾼 틀(독립심/이해력)
    const stems = l => l.map(t => t.replace(/[^가-힣]/g, '').replace(PARTC, '')).filter(Boolean);
    const sx = stems(ex), sy = stems(ey), px = new Set(sx.map(t => t.slice(0, 2)));
    if (sx.some(t => sy.includes(t)) || sy.some(t => t.length >= 2 && px.has(t.slice(0, 2)))) return false;
    return true;
  };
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
      if (HANJA.test(hanjaBody(s))) add('한자', doc, s);
      if (/(?:습니다|입니다|됩니다|합니다|십시오)[.!?]?$/.test(s)) formal.push(s); else if (/요[.!?]?$/.test(s)) polite.push(s);
    });
    if (formal.length && polite.length) formal.forEach(s => add('말투 섞임', doc, s));
    // 한 장 안 비슷한 문장(2026-12-06): 서술문 20자 이상 두 문장의 글자 2-gram 자카드 ≥ SIM(숫자·이름 정규화, 완전히 같은 것은 위 '같은 문장'이 맡는다)
    const cand = []; doc.lines.forEach(s => { if (s.length < 20 || !PROSE(s)) return; const c = core(s); if (c.length < 14) return; const g = new Set(); for (let j = 0; j < c.length - 1; j++) g.add(c.slice(j, j + 2)); cand.push({ s, k: norm(s), g }); });
    for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) { const A = cand[i], B = cand[j]; if (A.k === B.k) continue;
      const lo = Math.min(A.g.size, B.g.size), hi = Math.max(A.g.size, B.g.size); if (lo / hi < SIM) continue;
      let inter = 0; for (const x of A.g) if (B.g.has(x)) inter++; const jac = inter / (A.g.size + B.g.size - inter);
      if (jac >= SIM && !simTemplate(A.k, B.k)) { const key = A.k + ' ‖ ' + B.k; const X = simPairs.get(key) || simPairs.set(key, { a: A.s, b: B.s, jac, n: 0, at: new Set() }).get(key); X.n++; X.at.add(doc.screen + ':' + doc.id); } }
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
  // 장끼리 숫자·판정 엇갈림(한 사람 기준, 2026-12-06): 같은 이름의 힘이 다른 %로 / 같은 %에 많음·적음이 함께 / 같은 해가 좋은 해이면서 조심할 해
  const conflicts = [];
  const LOWW = /가장 적|적은 편|적어|약한|약해|부족|여린|작은 편/, MIDW = /적당|보통|무난한 편|중간/, HIGHW = /가장 크|가장 많|강한|강해|많은 편|많아|두드러|넉넉|넘치|큰 편/;
  const GOODY = /좋은 해|좋아요|힘이 실리|볕이|움직이기 좋은|바람이 가장 좋|물때|기회가 열리|순풍/, BADY = /조심|무거운|흩어지기|주의|막히는 해|버티는 해/;
  for (const chart of [...new Set(docs.map(d => d.chart))]) {
    const pct = new Map(), word = new Map(), yr = new Map();
    docs.filter(d => d.chart === chart && d.screen !== '신년운세').forEach(d => d.lines.forEach(s => {
      const at = d.screen + ':' + d.id, topic = d.screen === '상세풀이' ? d.id.split('_')[1] : d.screen;
      const ms = [...s.matchAll(/([가-힣]+(?: [가-힣]+){0,2}?)\s*\(?\s*(\d{1,3})\s*%/g)];
      ms.forEach((m, i) => {
        if (/[·,]\s*$/.test(s.slice(0, m.index))) return; // 'A·B 66%' 처럼 합친 값
        const label = m[1].replace(/^(?:당신의|내|나의|가장|그|이)\s+/, '').replace(/(?:이|가|은|는|을|를|의)$/, '').trim();
        if (label.length < 3 || /^(?:점수|확률|비율|정도|약|모두|전체|올해|내년)$|전체|^힘은/.test(label)) return;
        // 다른 이름으로 불러도 같은 다섯 힘이면 한 묶음으로 본다('규칙과 책임'='책임을 지는 힘'='약속·책임 기운')
        const G5 = (!/(?:힘|기운)$/.test(label) || /합쳐|평소의/.test(s) || /돕는|연인|아내|남편|배우자|자녀|평균|점수|결과로 만드는|틀을 깨고|거침없이|정해진 자리에서|어울리고 겨루|꾸준히 모으는|크게 굴리는|자리를 지키는|넓게 굴리는|결과를 만드는|틀을 깨는|세부 성향/.test(s.slice(Math.max(0, m.index - 14), m.index + m[1].length))) ? '' : /책임|규칙|약속|직책/.test(label) ? '책임 쪽 힘' : /돈|재물|결과/.test(label) ? '돈 쪽 힘' : /표현|재주/.test(label) ? '표현 쪽 힘' : /배우|배움|도움|기대/.test(label) ? '배움 쪽 힘' : /뜻을 지키|나를 지키|겨루|경쟁/.test(label) ? '자기 쪽 힘' : '';
        for (const key of G5 ? [label, '〔' + G5 + '〕'] : [label]) { const P = pct.get(key) || pct.set(key, new Map()).get(key); (P.get(m[2]) || P.set(m[2], []).get(m[2])).push(at + ' ' + s); }
        const endM = m.index + m[0].length, after = s.slice(endM, Math.min(endM + 18, ms[i + 1] ? ms[i + 1].index : s.length)).split(/[,，]/)[0], before = i === 0 ? s.slice(Math.max(0, m.index - 10), m.index) : '';
        const pick = t => LOWW.test(t) ? '적음' : HIGHW.test(t) ? '많음' : MIDW.test(t) ? '보통' : '', cls = pick(after) || pick(before);
        if (cls) { const k = label + ' ' + m[2] + '%'; const W = word.get(k) || word.set(k, new Map()).get(k); (W.get(cls) || W.set(cls, []).get(cls)).push(at + ' ' + s); }
      });
      const ys = [...new Set((s.replace(/20\d\d\s*~\s*20\d\d년?|~\s*20\d\d년/g, '').match(/20\d\d년(?:\s*\d{1,2}월)?/g) || []).map(x => x.replace(/\s+/g, '')))];
      if (ys.length === 1) { const g = GOODY.test(s.replace(/[가-힣]+(?:는|하는) 편이 좋아요|[가-힣]+(?:지 않는|두는|미루는|피하는)[가-힣 ]*좋아요/g, '')), b = BADY.test(s); if (g !== b) { const key = topic + ' ' + ys[0]; const Y = yr.get(key) || yr.set(key, { 좋음: [], 조심: [] }).get(key); Y[g ? '좋음' : '조심'].push(at + ' ' + s); } }
    }));
    pct.forEach((P, label) => { if (P.size >= 2) conflicts.push({ kind: '같은 힘 다른 %', chart, key: label, ex: [...P.entries()].map(([v, l]) => v + '% ⟵ ' + l[0]) }); });
    word.forEach((W, k) => { if (W.size >= 2) conflicts.push({ kind: '같은 % 다른 말', chart, key: k, ex: [...W.entries()].map(([c, l]) => c + ' ⟵ ' + l[0]) }); });
    yr.forEach((Y, y) => { if (Y.좋음.length && Y.조심.length) conflicts.push({ kind: '같은 해 좋음·조심', chart, key: y, ex: [Y.좋음[0], Y.조심[0]] }); });
  }
  const confKinds = {}; conflicts.forEach(c => { confKinds[c.kind] = (confKinds[c.kind] || 0) + 1; });
  // ── 결과
  const byKind = {}; issues.forEach(x => { const K = byKind[x.kind] = byKind[x.kind] || new Map(); const k = norm(x.s); if (!K.has(k)) K.set(k, Object.assign({ n: 0, at: new Set() }, x)); const e = K.get(k); e.n++; e.at.add(x.screen + ':' + x.id); });
  const simL = [...simPairs.values()].sort((a, b) => b.jac - a.jac || b.n - a.n);
  const crossL = Object.values(cross).sort((a, b) => b.maxAt - a.maxAt || b.charts - a.charts), nearL = Object.values(near).sort((a, b) => b.charts - a.charts);
  const md = ['# 전체 장 문장 자연스러움·반복 전수 검사', '', `- 사주 ${BIRTHS.length}개 · 화면 ${docs.length}개(상세풀이 ${docs.filter(d => d.screen === '상세풀이').length}, 심화 ${docs.filter(d => d.screen === '심화').length}, 신년운세 ${docs.filter(d => d.screen === '신년운세').length}) · 문장 ${docs.reduce((a, d) => a + d.lines.length, 0)}`,
    `- 여러 장에 같은 문장(한 사람 기준, 20자 이상) ${crossL.length}종 · 거의 같은 문장 ${nearL.length}종`, `- 한 장 안 비슷한 문장(2-gram 자카드 ≥ ${SIM}): ${simL.length}쌍(${simL.reduce((a, x) => a + x.n, 0)}회)`, ...Object.entries(byKind).map(([k, K]) => `- ${k}: ${K.size}종(${[...K.values()].reduce((a, e) => a + e.n, 0)}회)`), ...Object.entries(confKinds).map(([k, n]) => `- 엇갈림 ${k}: ${n}건`), failed.length ? '- 싣지 못함: ' + failed.join(' / ') : '', '',
    '## 장끼리 숫자·판정 엇갈림', '', ...conflicts.slice(0, 300).map(c => `- [${c.kind}] ${c.chart} · ${c.key}` + NL + c.ex.map(e => '  - ' + e.slice(0, 200)).join(NL)), '',
    '## 여러 장에 같은 문장', '',...crossL.slice(0, 300).map(x => `- (${x.charts}명 · 최대 ${x.maxAt}곳) ${x.s}  ⟵ ${[...x.at].slice(0, 6).join(', ')}`), '',
    '## 거의 같은 문장', '', ...nearL.slice(0, 200).map(x => `- (${x.charts}명) ` + x.ex.map(e => e.s + ' ⟵ ' + e.at).join('  ‖  ')), '',
    '## 한 장 안 비슷한 문장', '', ...simL.slice(0, 400).map(x => `- (${x.jac.toFixed(2)} · ${x.n}회 · ${[...x.at].slice(0, 3).join(', ')})` + NL + '  - ' + x.a + NL + '  - ' + x.b), '',
    ...Object.entries(byKind).flatMap(([k, K]) => ['## ' + k, '', ...[...K.values()].sort((a, b) => b.n - a.n).slice(0, 250).map(e => `- (${e.n}회 · ${[...e.at].slice(0, 3).join(', ')})${e.extra ? ' [' + e.extra + ']' : ''} ${e.s}`), ''])];
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT + '.md', md.join(NL));
  const DD = OUT + '-dump'; fs.mkdirSync(DD, { recursive: true });
  for (const chart of [...new Set(docs.map(d => d.chart))].slice(0, 2)) for (const scr of ['상세풀이', '심화', '신년운세'])
    fs.writeFileSync(path.join(DD, chart + '_' + scr + '.txt'), docs.filter(d => d.chart === chart && d.screen === scr).map(d => '### ' + d.id + ' ' + d.title + NL + d.lines.join(NL)).join(NL + NL));
  fs.writeFileSync(OUT + '.json', JSON.stringify({ conflicts, cross: crossL.map(x => ({ s: x.s, charts: x.charts, maxAt: x.maxAt, at: [...x.at] })), near: nearL, similar: simL.map(x => ({ a: x.a, b: x.b, jac: +x.jac.toFixed(3), n: x.n, at: [...x.at] })), issues: Object.fromEntries(Object.entries(byKind).map(([k, K]) => [k, [...K.values()].map(e => ({ s: e.s, n: e.n, at: [...e.at], extra: e.extra }))])) }, null, 1));
  console.log(md.slice(0, 5 + Object.keys(byKind).length + Object.keys(confKinds).length + 1).join(NL));
})().catch(e => { console.error(e); process.exit(1); });
