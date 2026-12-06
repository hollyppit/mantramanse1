// 상세풀이(/report/v2/ 운명의 타임라인 장) 틀 문장·반복 검사(읽기 전용, 2026-12-04):
//   node tools/reading-frame-audit.cjs [--charts 24] [--out docs/READING_FRAME_AUDIT] [--quiet]
// reading-blocks-audit.cjs 와 같은 방식으로 화면 스크립트를 vm 에 싣고 운영 스위치를 켠 채 모든 장을 그린다.
// 한 장(화면 한 쪽) 안에서 아래를 센다.
//   capTail  같은 소제목 꼬리 반복: '일상에서는 이렇게 · 나에게 비추어 읽기'처럼 ' · ' 뒤 꼬리가 두 번 이상
//   frame    장 이름을 끼워 넣은 틀 문장: 같은 머리말(첫 낱말)로 시작하는 문장이 세 번 이상
//   ctxFrame reading-flow.js 의 맥락 틀('강점과 부담에서는…', '…의 조건이 맞을 때…')이 그대로 나옴
//   noStop   마침표 빠짐: '…습니다 다음 문장', '…해요 다음 문장'
//   dupSent  같은 문장 두 번
// 결과 객체는 tests/reading-frame-sim.cjs 가 그대로 쓴다(module.exports.run).
const fs = require('fs'), vm = require('vm'), path = require('path'), url = require('url');
const root = path.join(__dirname, '..'), v2 = path.join(root, 'report/v2');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
// 운영 스위치 사본(reading-blocks-audit.cjs 와 같음)
const PROD = { interpret: true, timeline: true, region: true, timelineCopy: true, topicDeep: true, lifeNarrative: true, elementFlow: true, luckCycle: true, gyeokAnalysis: true, flowChapters: true, healthChapters: true, dayCompat: true, premiumDepth: true, luckOverlay: true, tenGodRoles: true, macroEra: true, luckEnv: true, aptChapters: true, aptitude: true, groupCompat: true, loveGroup: true, psych: true, weaponChapters: true, weapon: true, tlSimple: true, pairFlow: true };
const BIRTHS_ALL = [[1992, 6, 23, 7, 'M'], [1985, 11, 2, 14, 'F'], [1970, 3, 9, 7, 'M'], [2001, 8, 30, 22, 'F'], [1960, 1, 15, 3, 'F'], [1997, 4, 4, 9, 'M'], [1978, 12, 12, 18, 'F'], [1988, 7, 7, 11, 'M'], [1995, 2, 19, 0, 'F'], [1965, 9, 28, 16, 'M'], [2008, 5, 5, 5, 'F'], [1982, 10, 10, 20, 'M'],
  [1975, 6, 1, 13, 'F'], [1990, 1, 30, 8, 'M'], [1999, 11, 11, 23, 'F'], [1986, 3, 21, 4, 'M'], [1972, 8, 15, 12, 'F'], [2003, 2, 2, 17, 'M'], [1968, 10, 3, 6, 'F'], [1994, 7, 19, 21, 'M'], [1980, 4, 27, 10, 'F'], [1957, 12, 25, 15, 'M'], [2012, 9, 9, 1, 'F'], [1983, 5, 14, 19, 'M']];
// 문장 머리말로 자주 쓰는 평범한 말은 틀로 세지 않는다
const STOP = new Set(['이', '그', '이때', '그때', '지금', '이번', '올해', '내', '나', '나는', '내가', '당신', '이런', '그런', '이렇게', '그래서', '다만', '또', '또한', '특히', '그러니', '그러니까', '하지만', '반대로', '대신', '먼저', '처음', '이건', '이게', '그건', '그게', '이걸', '이것', '그리고', '혹시', '예를', '오늘', '이달', '이번', '앞으로', '요즘', '평소', '보통', '한', '두', '세', '가장', '제일', '더', '덜', '잘', '꼭', '조금', '이미', '아직', '한번', '스스로', '같은', '다른', '좋은', '이번엔', '이럴', '그럴', '이렇게요', '·', '-', '①', '②', '③', '④', '⑤']);
const CONTEXT = ['핵심 선택', '일상 반응', '강점과 부담', '반복되는 어려움', '업무 역할', '자원 배분', '가까운 관계', '사람 사이 거리', '생활 리듬', '긴 시간의 변화', '10년 단위 환경', '해마다의 준비', '올해의 일정', '공간과 활동', '지속 가능한 실천'];
const CTX_RE = new RegExp('(?:^|[.!?]\\s)(?:' + CONTEXT.join('|') + ')(?:에서는|의 조건이 맞을 때|에서 부담이 커지면|에 쓰는 힘을 강화하려면|에서 .{2,30}을 어떻게 쓸까요)');
const NOSTOP = /(?:습니다|입니다|니다|해요|어요|아요|예요|에요|이에요|워요|돼요|네요|세요)\s+(?=[가-힣A-Za-z0-9])/;
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const strip = s => ent(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<button[^>]*class="tn"[^>]*>[\s\S]*?<\/button>/g, '').replace(/<span class="tip"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<span class="(?:rk-k|rk-k2|rk-lk|hb-lk|dp-why-k)"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
// 틀 머리말: 첫 두 낱말(조사 뗌). '강점과 부담에서는…'·'강점과 부담의 조건이…'처럼 장 이름을 끼운 문장은 같은 머리말을 갖는다.
// '해볼 일 · …' 같은 목록 머리표와 네 낱말 미만의 짧은 줄은 세지 않는다.
const JOSA = /(에서는|에서도|에서|으로는|으로|에게는|에게|에는|의|에|은|는|이|가|을|를|과|와|도|만|로)$/;
const headOf = s => { const ws = s.replace(/^[^가-힣A-Za-z0-9]+/, '').split(' '); if (/ · /.test(s.slice(0, 14)) || ws.length < 4) return ''; return ws.slice(0, 2).map(w => w.replace(JOSA, '')).join(' '); };

function check(html) {
  const issues = [];
  // 1. 소제목 꼬리
  const caps = [...html.matchAll(/<(div) class="cap"[^>]*>([\s\S]*?)<\/div>|<(h[2-5]|summary)\b[^>]*>([\s\S]*?)<\/\3>/g)].map(m => strip(m[2] || m[4] || '')).filter(Boolean);
  const tails = {}; caps.forEach(c => { const i = c.lastIndexOf(' · '); if (i > 0) { const t = c.slice(i + 3); tails[t] = (tails[t] || 0) + 1; } });
  Object.entries(tails).forEach(([t, n]) => { if (n >= 2) issues.push({ k: 'capTail', s: '· ' + t + ' ×' + n }); });
  // 2~5. 문단 문장
  const paras = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m => strip(m[1])).filter(t => /[가-힣]/.test(t));
  const sents = [], heads = {}, seen = new Set();
  paras.forEach(p => {
    if (CTX_RE.test(p)) issues.push({ k: 'ctxFrame', s: p.slice(0, 120) });
    const m = p.match(NOSTOP); if (m && !/[‘'"“「(]/.test(p.slice(Math.max(0, m.index - 30), m.index))) issues.push({ k: 'noStop', s: p.slice(Math.max(0, m.index - 40), m.index + 40) });
    p.split(/(?<=[.!?])\s+/).forEach(s => { if (s.length >= 8) sents.push(s); });
  });
  sents.forEach(s => {
    const h = headOf(s); if (h.length >= 4 && !STOP.has(h.split(' ')[0]) && !/^\d/.test(h)) (heads[h] = heads[h] || []).push(s);
    const k = s.replace(/\s+/g, ''); if (s.length >= 15) { if (seen.has(k)) issues.push({ k: 'dupSent', s }); else seen.add(k); }
  });
  Object.entries(heads).forEach(([h, l]) => { if (l.length >= 3) issues.push({ k: 'frame', s: h + '… ×' + l.length + ' — ' + l.slice(0, 3).map(x => x.slice(0, 40)).join(' / ') }); });
  return issues;
}

async function render(N) {
  const noop = () => {}, el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, getAttribute: () => null, appendChild: noop, addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [], remove: noop, insertAdjacentHTML: noop, dataset: {}, children: [], innerHTML: '', textContent: '' });
  const store = new Map(), ls = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), key: () => null, length: 0 };
  const G = globalThis;
  try { Object.defineProperty(G, 'navigator', { value: { userAgent: 'node', language: 'ko' }, configurable: true, writable: true }); } catch (e) { }
  Object.assign(G, { window: G, self: G, localStorage: ls, sessionStorage: ls, location: { hostname: 'localhost', search: '?mantraFlags=' + Object.keys(PROD).join(','), hash: '', href: 'http://localhost/report/v2/', pathname: '/report/v2/', origin: 'http://localhost' },
    document: { readyState: 'complete', documentElement: el(), body: el(), head: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, removeEventListener: noop, cookie: '' },
    addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }), requestAnimationFrame: f => setTimeout(f, 0), getComputedStyle: () => ({}), innerWidth: 1200, innerHeight: 800, scrollTo: noop,
    fetch: () => Promise.reject(new Error('offline')), MANTRA_FLAGS: Object.assign({}, PROD) });
  const html = fs.readFileSync(path.join(v2, 'index.html'), 'utf8'), srcs = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const fileOf = s => s.startsWith('/') ? path.join(root, s) : path.join(v2, s), failed = [];
  const origErr = console.error, origWarn = console.warn; console.warn = noop;
  for (const s of srcs) { const f = fileOf(s); if (!fs.existsSync(f)) { failed.push(s + ' (없음)'); continue; } try { vm.runInThisContext(fs.readFileSync(f, 'utf8'), { filename: f }); } catch (e) { failed.push(s + ' — ' + e.message.slice(0, 80)); } }
  const R = G.ReportV2, M = G.Manse;
  if (!R || !R.ReadingText || !M) throw Error('필수 모듈을 싣지 못함: ' + failed.join(' / '));
  for (const k of ["WeaponChapters", "FlowChapters", "HealthChapters", "AptChapters"]) { try { if (R[k] && R[k].ready) await Promise.race([R[k].ready(), new Promise(r => setTimeout(r, 3000))]); } catch (e) { } }
  const { bundles } = await import(url.pathToFileURL(path.join(root, 'editorial/rebuild-20261022/index.mjs')).href);
  const C = await import(url.pathToFileURL(path.join(root, 'editorial/rebuild-20261022/compose.mjs')).href);
  const entries = Object.entries(bundles).filter(([b]) => b !== 'pilot').flatMap(([, l]) => l), chapters = [...new Set(entries.map(e => e.chapters[0]))].sort();
  const ROLE = { core: 'title', basis: 'why', notice: 'why', example: 'reality', positive: 'strength', negative: 'risk', advice: 'practice', applications: 'reinforce', second: 'reality', secondAdvice: 'practice' };
  const catalog = G.MantraEditorial ? (G.MantraEditorial.defaults().chapters || []) : [];
  const titleOf = id => (catalog.find(c => c.id === id) || {}).title || id;
  const now = Date.UTC(2026, 11, 4, 3), pages = [], errs = [];
  for (const [y, mo, d, h, g] of BIRTHS_ALL.slice(0, N)) {
    R.FactOnce && R.FactOnce.reset && R.FactOnce.reset();
    const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }), sd = R.SajuData.build(ch, { now }), vd = Object.assign({}, sd, { name: '민준' });
    const rep = C.composeReport(entries, sd, chapters, { preview: true }), byCh = Object.fromEntries(rep.chapters.map(x => [x.chapter, x]));
    const list = chapters.map(id => {
      const cc = byCh[id], paras = {};
      (cc && cc.sections || []).forEach(s => { const r = ROLE[s.key]; if (!r) return; paras[r] = paras[r] ? paras[r] + ' ' + s.text : s.text; });
      return { id, editorialContractId: id, editorialTopicId: id.split('_')[1], title: titleOf(id), readingVisualData: vd, readingParagraphs: Object.entries(paras).map(([role, text]) => ({ role, text })) };
    });
    let r2 = { chapters: list };
    for (const k of ['FlowChapters', 'HealthChapters', 'AptChapters']) { try { if (R[k]) r2 = R[k].add(r2, sd, '민준', M, ch) || r2; } catch (e) { errs.push(k + ': ' + e.message); } }
    for (const c of r2.chapters) {
      c.readingVisualData = Object.assign({}, vd, c.readingVisualData || {});
      Object.defineProperty(c, 'readingFeature', { value: { M, ch, sd, now, name: '민준', assets: {}, videos: {} }, configurable: true });
      let out = ''; try { out = R.ReadingText.html(c, 0); } catch (e) { errs.push((c.editorialContractId || c.id) + ': ' + e.message); continue; }
      pages.push({ chart: [y, mo, d].join('-'), id: c.editorialContractId || c.id, title: c.title || titleOf(c.id), html: out });
    }
  }
  console.error = origErr; console.warn = origWarn;
  return { pages, errs, failed, R };
}

async function run(N) {
  const { pages, errs, failed } = await render(N);
  const rows = [];
  pages.forEach(p => check(p.html).forEach(x => rows.push(Object.assign({ id: p.id, chart: p.chart }, x))));
  const by = {}; rows.forEach(r => { (by[r.k] = by[r.k] || []).push(r); });
  return { charts: new Set(pages.map(p => p.chart)).size, pages: pages.length, errs, failed, rows, by };
}
module.exports = { run, check };

if (require.main === module) (async () => {
  const N = +arg('charts', 24), OUT = path.join(root, arg('out', 'docs/READING_FRAME_AUDIT'));
  const r = await run(N);
  const LBL = { capTail: '소제목 꼬리 반복', frame: '같은 머리말 틀 문장', ctxFrame: '장 이름 끼운 틀', noStop: '마침표 빠짐', dupSent: '같은 문장 두 번' };
  const md = ['# 상세풀이 틀 문장·반복 검사', '', `- 사주 ${r.charts}개, 그린 장 ${r.pages}, 그리기 오류 ${r.errs.length}, 싣지 못한 스크립트 ${r.failed.length}`, ''];
  Object.keys(LBL).forEach(k => {
    const l = r.by[k] || [], ids = {}; l.forEach(x => { ids[x.id] = (ids[x.id] || 0) + 1; });
    md.push(`## ${LBL[k]} ${l.length}건`, '', ...Object.entries(ids).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([id, n]) => { const s = l.find(x => x.id === id); return `- ${id} ×${n} — ${s.s.slice(0, 160)}`; }), '');
  });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT + '.md', md.join('\n'));
  if (!process.argv.includes('--quiet')) console.log(md.join('\n'));
  else console.log(Object.keys(LBL).map(k => LBL[k] + ' ' + (r.by[k] || []).length).join(' · '));
})().catch(e => { console.error(e); process.exit(1); });
