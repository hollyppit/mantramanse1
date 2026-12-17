// 게시 문안(DB) ↔ 엔진 '돈 버는 방식' 점수표 엇갈림 검사(읽기 전용, 2026-12-18):  node tools/reading-db-mode-conflict.cjs out.txt
// 사주 60명 × 전체 장. 게시 문안 한 칸이 점수표에서 50점 아래이고 1위도 아닌 버는 형태(직장·프리랜서·사업·영업·투자·부동산)를 말하면 한 줄로 센다.
// 조심하라는 문장('투자는 조심')도 걸리므로 결과는 사람이 읽고 가린다. 불러오기는 reading-flow-map.cjs 와 같음.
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

  const BIRTHS=[];for(let i=0;i<60;i++){const y=1955+((i*7)%55),mo=1+((i*5)%12),d=1+((i*11)%28),h=(i*3)%24;BIRTHS.push([y,mo,d,h,i%2?'F':'M']);}
  const KW={job:/월급|직장|조직 안|직급|회사에서|급여/,skill:/거래처|프리랜서|의뢰|단가|고정 계약|장기 계약|장기 거래/,biz:/독립 사업|내 사업|창업|자영업|사업을 /,sales:/수수료|직접 판매|영업/,invest:/투자|재테크|주식/,asset:/부동산|실물 자산/};
  const now=Date.UTC(2026,11,18,3),hit={},ex={};
  for(const [y,mo,d,h,g] of BIRTHS){
    const ch=M.compute({year:y,month:mo,day:d,hour:h,minute:0,calendar:'solar',leap:false,gender:g,city:'서울'}),sd=R.SajuData.build(ch,{now});
    const p=R.DeepWealth.profile(sd),ms=R.DeepWealth.modes(p,sd).slice().sort((a,b)=>b.v-a.v),sc=Object.fromEntries(ms.map(m=>[m.key,m.v]));
    const rep=C.composeReport(entries,sd,chapters,{preview:true});
    for(const cc of rep.chapters){
      for(const s of (cc.sections||[])){ if(!ROLE[s.key])continue;
        for(const [k,re] of Object.entries(KW)){ if(!re.test(s.text))continue; if(sc[k]<50&&ms[0].key!==k){const id=cc.chapter+'|'+(cc.entryId||cc.id||'')+'|'+s.key+'|'+k;hit[id]=(hit[id]||0)+1;ex[id]=ex[id]||(y+'-'+mo+'-'+d+' top='+ms[0].key+ms[0].v+' '+k+'='+sc[k]+' :: '+s.text.slice(0,90));}}
      }
    }
  }
  const L=Object.entries(hit).sort((a,b)=>b[1]-a[1]).map(([k,n])=>n+'\t'+k+'\t'+ex[k]);
  fs.writeFileSync(process.argv[2]||'conflict.txt',L.join('\n'));console.log('rows',L.length);
})().catch(e=>{console.error(e);process.exit(1);});
