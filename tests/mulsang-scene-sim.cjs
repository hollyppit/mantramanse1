// 사주 물상 풍경(mulsang-scene.js) 검증 — 만세력 원국 탭 코드 애니메이션 장면
//   node tests/mulsang-scene-sim.cjs
// 1) 실제 원국 수천 개: 일간 10 × 월지 12 = 120 조합 모두 그려 보기(오류·NaN·undefined 없음, 태그 짝 맞음)
// 2) 장면이 명세를 따르는지: 주인공=일간, 기둥 수, 없는 오행 점선 수, 용신 들어옴, 합=움직이는 빛, 충=불꽃
// 3) 같은 명세 → 같은 그림, 차트를 바꾸지 않음(표시 전용) 4) 문안(존댓말·조사·undefined 없음)
// 5) 화면·스위치·관리자 연결(기본 꺼짐). 하나라도 어기면 종료 코드 1.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'); const ea = eng.indexOf('var MANSE_DATA'), eb = eng.indexOf('})(typeof window', ea);
vm.runInThisContext(eng.slice(ea, eng.indexOf('\n', eb))); const M = globalThis.Manse;
const MM = require(path.join(root, 'mulsang.js')), SC = require(path.join(root, 'mulsang-scene.js'));
const fails = [], ok = (c, m) => { if (!c && fails.length < 60) fails.push(m); if (!c) ok.n = (ok.n || 0) + 1; };
const count = (s, re) => (s.match(re) || []).length;

// ── 1·2. 수천 개 원국 ──
const combos = new Set(); let n = 0;
const start = Date.UTC(1940, 0, 3);
for (let i = 0; i < 4200; i++) {
  const t = new Date(start + i * 5.3 * 86400000), hour = (i * 7) % 24, unk = i % 13 === 0;
  const input = { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: unk ? null : hour, minute: (i * 11) % 60, gender: i % 2 ? 'M' : 'F', calendar: 'solar' };
  if (unk) input.hourUnknown = true;
  let ch; try { ch = M.compute(input); } catch (e) { continue; }
  if (!ch || !ch.pillars || !ch.pillars.day) continue;
  const before = JSON.stringify({ p: ch.pillars, w: ch.weights, u: ch.unified && ch.unified.roles, r: ch.relations });
  const spec = MM.fromChart(M, ch); ok(spec, `명세 없음 ${JSON.stringify(input)}`); if (!spec) continue;
  const id = `${input.year}-${input.month}-${input.day} ${input.hour}`;
  const svg = SC.svg(spec, { uid: 't' + i });
  ok(JSON.stringify({ p: ch.pillars, w: ch.weights, u: ch.unified && ch.unified.roles, r: ch.relations }) === before, `차트가 바뀜 ${id}`);
  ok(/^<svg [^>]*class="mss"/.test(svg) && svg.endsWith('</svg>'), `SVG 틀 ${id}`);
  ok(!/NaN|undefined|Infinity|null"/.test(svg), `SVG에 NaN·undefined ${id}`);
  ok(count(svg, /<g[ >]/g) === count(svg, /<\/g>/g), `g 태그 짝 ${id}`);
  ok(svg === SC.svg(spec, { uid: 't' + i }), `같은 명세 다른 그림 ${id}`);
  const P = SC.plan(spec), sc = P.sc, dayStem = spec.pillars.day.s;
  combos.add(dayStem + ':' + spec.pillars.month.b);
  // 주인공 = 일간, 기둥 수
  ok(new RegExp(`class="mss-it mss-day mss-main[^"]*" data-pos="day" data-stem="${dayStem}"`).test(svg), `주인공이 일간이 아님 ${id}`);
  ok(count(svg, /class="mss-it /g) === sc.items.length, `기둥 물상 수 ${id}`);
  ok(svg.includes('>' + '甲乙丙丁戊己庚辛壬癸'[dayStem] + '</text>') && svg.includes('나 · ' + MM.STEM_OBJ[dayStem].short), `주인공 이름표(도장 글자 + 나 · 물상 이름) ${id}`);
  ok(/(년|월|시)간 · /.test(svg) || !/class="mss-it mss-(year|month|hour)/.test(svg), `다른 천간 이름표에 물상 이름 ${id}`);
  ok(!!spec.pillars.hour === svg.includes('data-pos="hour"'), `시주 있음/없음 ${id}`);
  // 없는 오행
  ok(count(svg, /class="mss-absent"/g) === sc.absent.length, `없는 오행 점선 수 ${id}`);
  // 용신(없으면 희신) 들어옴
  const need = sc.yong.length ? sc.yong[0] : sc.hee.length ? sc.hee[0] : null;
  ok((need != null) === svg.includes('class="mss-tag"'), `필요한 기운 표시 ${id}`);
  if (need != null) ok(svg.includes('(' + '木火土金水'[need] + ')'), `필요한 기운 오행 글자 ${id}`);
  if (need != null && sc.absent.indexOf(need) >= 0) ok(svg.includes('mss-in mss-far') && svg.includes('멀리서 오는'), `없는 용신은 멀리서 ${id}`);
  // 합·충
  const rels = sc.rels.slice(0, 4), bonds = rels.filter(r => r.t === 'bond').length, clashes = rels.filter(r => r.t === 'clash').length;
  const bondPairs = new Set(rels.filter(r => r.t === 'bond').map(r => r.its.slice(0, 2).map(x => x.pos).sort().join('-'))).size;   // 같은 두 글자의 합(천간·지지)은 한 획으로 합쳐 그림
  ok(count(svg, /<animateMotion /g) === bondPairs * 2, `합 움직임 수 ${id}`);
  const clashPairs = new Set(rels.filter(r => r.t === 'clash').map(r => r.its.slice(0, 2).map(x => x.pos).sort().join('-'))).size;
  ok(count(svg, /class="mss-spark"/g) === clashPairs, `충 불꽃 수 ${id}`);
  rels.filter(r => r.t === 'clash').forEach(r => r.its.forEach(it => ok(new RegExp(`mss-${it.pos}[^"]* mss-shake"`).test(svg), `충 글자 흔들림 ${id}`)));
  // 계절·조후
  if (P.tb === 'C') ok(count(svg, /class="mss-snow/g) >= 10, `몹시 찬 원국에 눈 ${id}`);
  if (P.tb === 'H') ok(count(svg, /class="mss-heat/g) >= 5, `몹시 더운 원국에 아지랑이 ${id}`);
  // 오행 양: 숲 그루 수·강
  ok(count(svg, /<g class="mss-sway mss-d/g) === [0, 2, 4, 7, 11][P.bands[0]], `숲 그루 수 = 목 비율 ${id}`);
  ok((spec.ratio[4] > 0) === svg.includes('class="mss-river"'), `강 = 수 비율 ${id}`);
  // 문안
  const T = SC.text(spec), L = SC.legend(spec);
  ok(Array.isArray(T.keys) && T.keys.length >= 1 && /= 나$/.test(T.keys[0]) && T.keys.every(k => k && !/undefined|NaN/.test(k)), `한눈에 읽기 열쇠말 ${id}`);
  ok(T && T.headline && T.line, `쉬운 말 두 줄 ${id}`);
  const all = [T.headline, T.line].concat(L.map(x => x.k + ' ' + x.t)).join('\n');
  ok(!/undefined|NaN|null/.test(all), `문안에 undefined ${id}`);
  ok(!/바위\(쇠\)이 |햇살\(불\)가 |새싹\(나무\)가 |흙가 |물가 이 |오른쪽에서 멀리서/.test(all), `조사 오류 ${id}: ${T.line}`);
  ok(/요\.$|요\.|이에요|예요/.test(T.line), `존댓말 ${id}`);
  ok(L[0] && L[0].k === '주인공' && L[0].t.includes('甲乙丙丁戊己庚辛壬癸'[dayStem]), `그림 읽는 법 주인공 ${id}`);
  n++;
}
ok(n > 3500, `검사한 원국 수 ${n}`);
ok(combos.size === 120, `일간×월지 조합 ${combos.size}/120`);

// ── 고정 사례: 예시 사주(1990-03-15 14:30 여) ──
{
  const ch = M.compute({ year: 1990, month: 3, day: 15, hour: 14, minute: 30, gender: 'F', calendar: 'solar' });
  const spec = MM.fromChart(M, ch), svg = SC.svg(spec, { uid: 'x' }), T = SC.text(spec);
  ok(svg.includes('data-stem="5"') && svg.includes('나 · 논밭') && svg.includes('>己</text>'), '예시 사주 주인공 己 논밭');
  ok(T.line.includes('햇살'), '예시 사주 용신 화 = 햇살 ' + T.line);
}
// 움직임 줄이기·화면 밖 멈춤
ok(SC.CSS.includes('prefers-reduced-motion') && SC.CSS.includes('mss-paused'), '움직임 줄이기·멈춤 CSS');
ok(SC.svg(null) === '' && SC.text(null) === null, '잘못된 명세는 빈 결과');
// 내보내기(복제·첫 장면 고정)에도 완성 그림: 투명에서 시작하는 등장 연출은 .mss-live 아래에서만
['mss-intro{', 'mss-labs{', 'mss-tag{', 'mss-enter-tr{', 'mss-enter-r{', 'mss-grow{', 'mss-rise{', 'mss-roll{'].forEach(k => ok(!new RegExp('\\.mss \\.' + k.replace('{', '\\{animation')).test(SC.CSS) && new RegExp('\\.mss\\.mss-live \\.' + k.replace('{', '\\{')).test(SC.CSS), '등장 연출은 .mss-live 에서만: ' + k));

// ── 5. 화면·스위치 연결 ──
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// 2026-12-10: 원국 탭은 물상 풍경 그림 대신 물상 문장(mulsang-text.js, tests/mulsang-text-sim.cjs). mulsang-scene.js 는 공용 카드(scene-cards.js)용으로 남김
ok(/<script src="mulsang.js"><\/script>\s*<script src="mulsang-text\.js\?v=[^"]*"><\/script>/.test(html) && !/<script src="mulsang-scene\.js/.test(html), 'index.html 모듈 로드(물상 문장)');
ok(/\$\{renderOverview\(ch\)\}\s*(\$\{luckBarsCard\(ch\)\}\s*)?\$\{sceneCard\(ch\)\}/.test(html), '원국 탭: 원국 한눈에 보기 아래 장면 카드');
ok(/mssOn = \(\) => [^\n]*mulsangScene === true/.test(html), '스위치가 켜졌을 때만');
ok(/'mulsangArt', 'sajuHouse', 'mulsangScene'\]/.test(html), '운영 스위치 받기');
ok(/mssWatch\(\);/.test(html), '화면 밖 멈춤 연결');
ok(/classList\.add\('mss-live'\); setTimeout\(\(\) => x\.classList\.remove\('mss-live'\)/.test(html), '등장 연출 한 번만(4초 뒤 뗌)');
const ff = fs.readFileSync(path.join(root, 'feature-flags.js'), 'utf8');
ok(/mulsangScene: false/.test(ff), '기본 꺼짐');
ok(/'mulsangScene'/.test(fs.readFileSync(path.join(root, 'functions/api/luck-flags.js'), 'utf8')), '/api/luck-flags 허용');
const adm = fs.readFileSync(path.join(root, 'report/admin/v2-luckenv.js'), 'utf8');
ok(/id=\\?"leMS/.test(adm) && /\$\('#leMS'\)\.onclick/.test(adm) && /mulsangScene: v/.test(adm), '관리자 스위치');

if (fails.length) { console.log(`실패 ${ok.n}건 (처음 ${fails.length}개)`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(1); }
console.log(`통과 — 원국 ${n}개, 일간×월지 ${combos.size}조합, 화면·스위치 연결`);
