// 상세풀이 솔직 판정(report/v2/life-reading.js) 검사: node tests/life-reading-sim.cjs
// 1단계 배우자·자식·10년 운 지도, 2단계 재물·직업·해마다 운 지도, 3단계 건강(몸 조심 해)·10년 운 지도(부모·형제), 4단계 당부(배우자 장 이성 관계·장단점 마음) 장에 쉬운 말 블록이 들어가는지,
// 금지어(바람·외도·저지르는 쪽 어두운 내면)·%·명리 용어가 본문에 없는지, 해 이름이 기회·방어 해와 어긋나지 않는지, 끄는 스위치가 듣는지
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const fail = m => { console.error('FAIL ' + m); process.exit(1); };
// 실제 상세풀이 화면(report/v2/index.html)과 같은 순서로 불러온다 — 2026-12-16 life-reading 이 deep-time 앞에 있어 10년 운 지도 블록이 빠졌던 일 재발 방지
const idx = fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8');
const want = ['deep.js', 'deep-life.js', 'deep-time.js', 'deep-wealth.js', 'deep-love.js', 'marriage-verdict.js', 'life-verdict.js', 'shadow-verdict.js', 'psych-life.js', 'life-reading.js', 'reading-feature-data-1.js', 'reading-feature-data-2.js', 'reading-feature.js'];
const srcs = [...idx.matchAll(/<script src="([^"?]+)/g)].map(m => m[1].replace(/^\.\.\/\.\.\//, '../../')).filter(s => want.includes(path.basename(s)));
want.forEach(w => { if (!srcs.some(s => path.basename(s) === w)) fail('상세풀이 index.html 에 없음: ' + w); });
const pos = w => srcs.findIndex(s => path.basename(s) === w);
['deep-life.js', 'deep-time.js', 'deep-wealth.js', 'deep-love.js', 'marriage-verdict.js', 'life-verdict.js', 'shadow-verdict.js', 'psych-life.js'].forEach(w => { if (pos(w) > pos('life-reading.js')) fail('life-reading.js 가 ' + w + ' 보다 먼저 불림'); });
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' });
globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2/saju-data.js'), 'utf8'), { filename: 'saju-data.js' });
srcs.forEach(s => { const p = path.join(root, 'report/v2', s); vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: s }); });
const M = globalThis.Manse, R = globalThis.ReportV2, D = R.Deep, L = R.LifeReading;
// 2026-12-16 운영 목차에 없는 10년 운 지도·해마다 운 지도 대신, 보이는 장(reading-feature 조각)에 붙인다 — life-reading 이 reading-feature 보다 먼저 불려야 SPEC 에 꽂힌다
if (pos('reading-feature.js') < pos('life-reading.js')) fail('reading-feature.js 가 life-reading.js 보다 먼저 불림');
const SEC = id => /^timeline_/.test(id) ? (H) => { const o = R.ReadingFeature.build({ id, readingFeature: H }); return { scenes: o ? [{ html: (o.lead || '') + (o.rest || '') }] : [] }; } : D.SECTIONS[id];
if (!L) fail('LifeReading 없음');
const flags = fs.readFileSync(path.join(root, 'functions/api/luck-flags.js'), 'utf8'); ['lifeRead1Off', 'lifeRead2Off', 'lifeRead3Off', 'lifeRead4Off', 'lifeRead5Off'].forEach(k => { if (!flags.includes("'" + k + "'")) fail('서버 스위치 이름 없음: ' + k); });
const strip = h => h.replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const BAN = /바람|외도|불륜|범죄|도박|거짓말|폭력|집착|의존|중독|\d+\s*%|편관|정관|편재|정재|상관|식신|비견|겁재|편인|정인|일지|시주|대운|세운|12운성|용신|오형인|음양이십오인|재다신약|군겁쟁재|그릇/;
let seed = 21; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const now = Date.UTC(2026, 11, 16);
const ST = [['timeline_love_07', /솔직하게, 어떤 (아내를|남편을) 어디서 만나/, 1], ['timeline_love_08', /솔직하게, 결혼은 할까, 하면 어떻게 살까/, 1], ['timeline_love_09', /솔직하게, 부부 사이가 흔들릴 때/, 0], ['timeline_love_11', /솔직하게, 자녀 인연과 아이 모습/, 1], ['timeline_wealth_07', /솔직하게, 돈 앞에서 흔들리기 쉬운 마음/, 1], ['timeline_wealth_09', /솔직하게, 사람 때문에 새는 돈/, 1], ['timeline_career_07', /솔직하게, 조직에서 부딪히기 쉬운 것/, 1], ['timeline_career_08', /솔직하게, 옮길까 머물까, 혼자 설까/, 1], ['timeline_career_09', /솔직하게, 사업에서 조심할 것/, 1], ['deep_spouse', /솔직하게, 어떤 (아내를|남편을) 만나/, 1], ['deep_children', /솔직하게, 아들·딸은 어떤 아이일까/, 1], ['timeline_self_20', /인생 전체로 보면, 언제 풀릴까/, 1],
  ['deep_wealth', /솔직하게, 돈이 새는 곳/, 0], ['deep_health', /솔직하게, 다치거나 수술을 조심할 해/, 0], ['timeline_love_10', /솔직하게, 부모·형제와의 인연/, 1], ['deep_spouse', /솔직하게, 이성 관계에서 조심할 것/, 0], ['deep_proscons', /솔직하게, 마음이 기울기 쉬운 쪽/, 0], ['deep_jobs', /솔직하게, 일에서 오르는 해와 흔들리는 해/, 0], ['timeline_self_24', /좋은 해에는 무엇이 좋을까/, 0]];
// 5단계(2026-12-16) 흔들리는 해 마음 다루기 — 같은 조각 안에 붙으므로 키 뒤에 #mind 를 달아 따로 센다
['timeline_self_20', 'timeline_love_08', 'timeline_love_09', 'timeline_love_11', 'timeline_wealth_09', 'timeline_career_07', 'timeline_career_08'].forEach(id => ST.push([id + '#mind', id === 'timeline_self_20' ? /솔직하게, 마음이 바쁜 해/ : /흔들리는 해, 마음 다루는 법/, 0]));
const cnt = {};
for (let i = 0; i < 80; i++) {
  const hour = i % 10 === 9 ? null : rnd(24);
  const ch = M.compute({ year: 1955 + rnd(50), month: 1 + rnd(12), day: 1 + rnd(28), hour, minute: 0, calendar: 'solar', gender: i % 2 ? 'M' : 'F', city: '서울' });
  const sd = R.SajuData.build(ch, { now }), H = { M, ch, sd, now, name: '', assets: {} };
  const seun = D.SECTIONS.deep_seun(H), rows = {}; seun.rows.forEach(r => { rows[r.year] = r; });
  ST.forEach(([id, re, must]) => {
    const id0 = id.split('#')[0]; let o; try { o = SEC(id0)(H); } catch (e) { fail(id + ' 오류 ' + e.message); }
    const segs = o.scenes.flatMap(s => [...(s.html || '').matchAll(/<!--lr-->([\s\S]*?)<!--\/lr-->/g)].map(m => ({ html: m[1], host: s.html }))).concat(o.scenes.filter(s => /class="scene[^"]*lr-sec/.test(s.html)));
    const hits = segs.filter(s => re.test(s.html));
    if (hits.length > 1) fail(id + ' 두 번 들어감 #' + i);
    if (!hits.length) { if (must) fail(id + ' 블록 없음 #' + i); return; }
    cnt[id] = (cnt[id] || 0) + 1;
    const sc = hits[0], body = strip(sc.html);
    if (BAN.test(body)) fail(id + ' 본문 금지어 "' + body.match(BAN)[0] + '" #' + i + ' : ' + body.slice(0, 240));
    if (/undefined|NaN|\[object/.test(sc.html)) fail(id + ' undefined #' + i);
    if (!/명리 근거 보기/.test(sc.host || sc.html)) fail(id + ' 근거 접기 없음');
    if (sc.host && !/^timeline_/.test(id) && (sc.host.match(/명리 근거 보기/g) || []).length > 1) fail(id + ' 한 장면에 근거 접기가 둘 #' + i);
    if (id === 'deep_health') { const HB = /진단합니다|발병|걸립니다|걸릴 거예요|사망|죽음|죽는|중상|큰 사고가 납니다|사고가 납니다|반드시|무조건|확정|틀림없|암에|불치/; if (HB.test(body)) fail('몸 블록 건강 장 금지 표현 #' + i);
      const acc = M.seunRange(ch, sd.nowYear, sd.nowYear + 9).map(x => ({ y: x.year, s: M.evaluateDomainLuck(ch, x, 'seun').accident.score })), srt = acc.map(q => q.s).sort((p, q) => p - q), med = srt[Math.floor(srt.length / 2)];
      (body.match(/20\d\d년/g) || []).forEach(t => { const q = acc.find(a => a.y === +t.slice(0, 4)); if (!q) fail('몸 조심 해가 10년 밖 ' + t + ' #' + i); if (q.s < med) fail('몸 조심 해 ' + t + ' 가 사고수 지수 아래쪽 #' + i); }); }
    // 해 이름 일치: 좋은 해로 말한 해가 해마다 운 지도에서 흐름 낮은 해(42 이하)·방어 해면 안 되고, 조심 해로 말한 해가 흐름 60 이상이면 안 된다
    const yearsIn = t => (t.match(/20\d\d년/g) || []).map(y => +y.slice(0, 4));
    [...sc.html.matchAll(/data-yk="(good|bad)">([\s\S]*?)<\/div>/g)].forEach(([, yk, chips]) => { const ys = yearsIn(strip(chips)).filter(y => rows[y]);
      if (yk === 'good') ys.forEach(y => { if (rows[y].pct <= 42 || rows[y].season === 'defense') fail(id + ' 좋은 해 ' + y + ' 가 운 지도에선 낮음(' + rows[y].pct + ') #' + i); });
      else ys.forEach(y => { if (rows[y].pct >= 60 && rows[y].season !== 'defense') fail(id + ' 조심 해 ' + y + ' 가 운 지도에선 높음(' + rows[y].pct + ') #' + i); }); });
    if ((sc.html.match(/20\d\d년/g) || []).length && !/data-yk=/.test(sc.html) && id !== 'deep_health') fail(id + ' 해가 칩 밖에 있음 #' + i);
  });
}
{ const mind = Object.keys(cnt).filter(k => /#mind$/.test(k)).reduce((t, k) => t + cnt[k], 0); if (mind < 80) fail('5단계 마음 다루기 블록이 너무 드묾: ' + mind); }
['deep_jobs', 'timeline_self_24'].forEach(id => { if (!cnt[id] || cnt[id] < 20) fail(id + ' 블록이 너무 드묾: ' + (cnt[id] || 0) + '/80'); });
// 새 장면을 만들지 않는다: 스위치를 다 켜도 끈 때와 장면 수가 같다. 블록은 같은 주제 장면 안에 들어간다.
{ const HOST = { deep_spouse: [[/이성 관계에서 조심할 것/, />\s*솔직하게, 부딪힐 수 있는 부분/], [/만나 어떻게 살까/, />\s*이런 사람일 가능성이 높아요/]], deep_children: [[/아들·딸은 어떤 아이일까/, />\s*솔직하게, 자녀는 생길까/]], deep_wealth: [[/돈이 새는 곳/, /보관과 누수/]], deep_jobs: [[/오르는 해와 흔들리는 해/, />\s*솔직하게, 힘들 수 있는 일/]], deep_health: [[/다치거나 수술을 조심할 해/, />\s*특히 챙길 시기/]], deep_proscons: [[/마음이 기울기 쉬운 쪽/, />\s*장점과 단점 짝 맞춰 보기/]] };
  const seen = {}; for (let k = 0; k < 40; k++) { const c2 = M.compute({ year: 1960 + k, month: 1 + k % 12, day: 1 + k % 27, hour: (k * 7) % 24, minute: 0, calendar: 'solar', gender: k % 2 ? 'M' : 'F', city: '서울' }), s2 = R.SajuData.build(c2, { now }), H2 = () => ({ M, ch: c2, sd: s2, now, name: '', assets: {} });
    Object.keys(HOST).forEach(id => { globalThis.MANTRA_FLAGS = {}; const on = D.SECTIONS[id](H2()).scenes; globalThis.MANTRA_FLAGS = { lifeRead1Off: true, lifeRead2Off: true, lifeRead3Off: true, lifeRead4Off: true }; const off = D.SECTIONS[id](H2()).scenes; globalThis.MANTRA_FLAGS = {};
      if (on.length !== off.length) fail(id + ' 장면 수가 늘어남 ' + off.length + '→' + on.length + ' #' + k);
      HOST[id].forEach(([blk, host]) => { const sc = on.find(s => [...(s.html || '').matchAll(/<!--lr-->([\s\S]*?)<!--\/lr-->/g)].some(q => blk.test(q[1]))); if (!sc) return; seen[id] = 1; if (!host.test(sc.html.split('<!--lr-->')[0])) fail(id + ' 블록이 다른 주제 장면에 들어감: ' + blk); }); }); }
  Object.keys(HOST).forEach(id => { if (!seen[id]) fail(id + ' 합친 블록을 40명 중 못 봄'); });
  // 운영 목차에 없는 장에는 남기지 않는다(한 곳에만)
  { const c3 = M.compute({ year: 1984, month: 3, day: 9, hour: 8, minute: 0, calendar: 'solar', gender: 'F', city: '서울' }), s3 = R.SajuData.build(c3, { now }), H3 = { M, ch: c3, sd: s3, now, name: '', assets: {} };
    ['deep_daewoon', 'deep_seun'].forEach(id => { if (D.SECTIONS[id](H3).scenes.some(x => /<!--lr-->/.test(x.html))) fail(id + ' 에 블록이 아직 남음(운영에 안 보이는 장)'); }); } }
// 끄는 스위치
{ const ch = M.compute({ year: 1990, month: 3, day: 15, hour: 14, minute: 0, calendar: 'solar', gender: 'F', city: '서울' }), sd = R.SajuData.build(ch, { now }), H = () => ({ M, ch, sd, now, name: '', assets: {} });
  const any2 = () => ['deep_wealth', 'deep_jobs', 'timeline_self_24'].some(id => SEC(id)(H()).scenes.some(s => /<!--lr--><div class="lr-sec lr-in[^"]*lr-s2/.test(s.html)));
  globalThis.MANTRA_FLAGS = {}; if (!any2()) fail('스위치 검사 사주에 2단계 블록이 없음');
  globalThis.MANTRA_FLAGS = { lifeRead1Off: true };
  if (D.SECTIONS.deep_spouse(H()).scenes.some(s => /솔직하게, 어떤 (아내|남편)/.test(s.html))) fail('1단계 끄는 스위치가 안 들음');
  if (!any2()) fail('1단계를 껐는데 2단계도 꺼짐');
  globalThis.MANTRA_FLAGS = { lifeRead2Off: true };
  if (any2()) fail('2단계 끄는 스위치가 안 들음');
  if (!D.SECTIONS.deep_spouse(H()).scenes.some(s => /솔직하게, 어떤 (아내|남편)/.test(s.html))) fail('2단계를 껐는데 1단계도 꺼짐');
  globalThis.MANTRA_FLAGS = { lifeRead3Off: true };
  if (SEC('timeline_love_10')(H()).scenes.some(s => /부모·형제와의 인연/.test(s.html))) fail('3단계 끄는 스위치가 안 들음');
  if (!SEC('timeline_self_20')(H()).scenes.some(s => /언제 풀릴까/.test(s.html))) fail('3단계를 껐는데 1단계도 꺼짐');
  globalThis.MANTRA_FLAGS = { lifeRead4Off: true };
  { let hit = 0; for (let k = 0; k < 40 && !hit; k++) { const c2 = M.compute({ year: 1960 + k, month: 1 + k % 12, day: 1 + k % 27, hour: k % 24, minute: 0, calendar: 'solar', gender: k % 2 ? 'M' : 'F', city: '서울' }), s2 = R.SajuData.build(c2, { now }); globalThis.MANTRA_FLAGS = {}; const on1 = D.SECTIONS.deep_proscons({ M, ch: c2, sd: s2, now, name: '', assets: {} }).scenes.some(x => /마음이 기울기 쉬운 쪽/.test(x.html)); globalThis.MANTRA_FLAGS = { lifeRead4Off: true }; const off1 = D.SECTIONS.deep_proscons({ M, ch: c2, sd: s2, now, name: '', assets: {} }).scenes.some(x => /마음이 기울기 쉬운 쪽/.test(x.html)); if (on1) { hit = 1; if (off1) fail('4단계 끄는 스위치가 안 들음'); } } if (!hit) fail('4단계 블록을 40명 중 한 번도 못 봄'); }
  globalThis.MANTRA_FLAGS = {}; }
// 어두운 내면은 당하는 쪽 3축만
const src = fs.readFileSync(path.join(root, 'report/v2/life-reading.js'), 'utf8');
if (/consultHtml/.test(src)) fail('life-reading.js 가 만세력 상담자용 카드를 그대로 씀');
if (/그런 사람이에요|하는 사람이에요/.test(src.slice(src.indexOf('DOER_P')))) fail('당부 카드에 이름 붙이기');
console.log('life-reading-sim OK — 블록 수 ' + JSON.stringify(cnt) + ' /80명, 금지어·% 없음, 해 이름 일치, 단계별 끄는 스위치 동작');
