// 사주 물상 문장(mulsang-text.js, 2026-12-10) — 만세력 원국 탭 '사주 물상' 카드
//  · 일간 10 × 계절 4 = 40 장면·반기는 글자 모두 있음, 반기는 글자는 일간 자신이 아님
//  · 무작위 원국 3000개: 늘 결과, 조합 물상 최대 3개·중복 없음, 넘침 조합은 그 오행 40% 이상일 때만
//  · 문장에 % 숫자·undefined 없음, 조사(이/가·이라서/라서) 맞음
//  · index.html: 스위치 mulsangScene 일 때만, 원국 한눈에 보기 아래, 그림(svg) 없음
// 실행: node tests/mulsang-text-sim.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'); const ea = eng.indexOf('var MANSE_DATA'), eb = eng.indexOf('})(typeof window', ea);
vm.runInThisContext(eng.slice(ea, eng.indexOf('\n', eb))); const M = globalThis.Manse;
const T = require(path.join(root, 'mulsang-text.js'));
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };

// 1. 표
ok(T.SCENE.length === 10 && T.SCENE.every(r => r.length === 4 && r.every(x => x[0] && x[1].length >= 2 && x[2])), '40 장면');
T.SCENE.forEach((r, d) => r.forEach((x, s) => ok(x[1].every(g => g >= 0 && g <= 9 && g !== d), '반기는 글자 ' + d + '/' + s)));
ok(T.USE.length === 10 && T.OBJ.length === 10, '쓰임새·물상 이름');

// 2. 무작위 원국
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let n = 0, withCombo = 0; const names = {};
const EXCESS = { 토다금매: [[6, 7], 2], 화다금용: [[6, 7], 1], 수다목부: [[0, 1], 4], 금다목절: [[0, 1], 3], 목다화식: [[2, 3], 0], 수다화멸: [[2, 3], 4], 화다토초: [[4, 5], 1], 수다토류: [[4, 5], 4], 금다수탁: [[8, 9], 3], 토다수색: [[8, 9], 2] };
for (let i = 0; i < 3000; i++) {
  const ch = M.compute({ year: 1930 + Math.floor(rnd() * 90), month: 1 + Math.floor(rnd() * 12), day: 1 + Math.floor(rnd() * 28), hour: i % 11 === 0 ? '' : Math.floor(rnd() * 24), minute: 0, gender: i % 2 ? 'F' : 'M', calendar: 'solar' });
  const r = T.read(M, ch); n++;
  if (!r) { fails.push('결과 없음 ' + i); continue; }
  const txt = JSON.stringify(r);
  ok(!/undefined|NaN|null\b/.test(txt.replace(/"yong":""/, '')), 'undefined ' + i);
  ok(!/\d\s*%/.test([r.head, r.sub, r.sceneWhy, r.need.line, r.need.yong, r.use].concat(r.combos.map(c => c.scene + c.mean)).join(' ')), '% 숫자 ' + i);
  ok(r.combos.length <= 3 && new Set(r.combos.map(c => c.name)).size === r.combos.length, '조합 3개·중복 ' + i);
  ok(!/목\(木\)라서|화\(火\)이라서|토\(土\)이라서|금\(金\)라서|수\(水\)이라서/.test(r.need.yong), '조사 ' + i);
  const pct = ch.weights.pct, d = ch.pillars.day.s;
  r.combos.forEach(c => { names[c.name] = (names[c.name] || 0) + 1; const e = EXCESS[c.name]; if (e) ok(e[0].includes(d) && pct[e[1]] >= 39.5, '넘침 조건 ' + c.name + ' ' + i); });
  if (r.combos.length) withCombo++;
}
ok(withCombo > n * 0.4, '조합 물상이 너무 드묾 ' + withCombo + '/' + n);
ok(Object.keys(names).length >= 12, '조합 종류 ' + Object.keys(names).length);

// 3. 화면 연결
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(/<script src="mulsang-text\.js\?v=[^"]*"><\/script>/.test(html), 'index.html 모듈 로드');
ok(/mssOn = \(\) => !!\(window\.MantraMulsangText && [^\n]*mulsangScene === true\)/.test(html), '스위치가 켜졌을 때만');
ok(/\$\{renderOverview\(ch\)\}\s*(\$\{luckBarsCard\(ch\)\}\s*)?\$\{sceneCard\(ch\)\}/.test(html), '원국 한눈에 보기 아래');
const fn = html.slice(html.indexOf('function sceneCard('), html.indexOf('// ───────────── 사주의 집(2026-12-03'));
ok(/사주 물상/.test(fn) && !/svg|MantraMulsangScene/.test(fn), '문장 카드(그림 없음)');

if (fails.length) { console.error('실패 ' + fails.length + '\n' + fails.slice(0, 20).join('\n')); process.exit(1); }
console.log('통과 — 원국 ' + n + '개, 조합 물상 있는 원국 ' + withCombo + ', 종류 ' + Object.keys(names).length + ': ' + Object.entries(names).sort((a, b) => b[1] - a[1]).map(x => x[0] + ' ' + x[1]).join(' · '));
