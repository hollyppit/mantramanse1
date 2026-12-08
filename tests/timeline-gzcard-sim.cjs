/* 무료 타임라인 운 칸 = 만세력 대운 카드식 글자 타일(2026-12-08):  node tests/timeline-gzcard-sim.cjs
   1) hub-timeline.js 의 NOG 칸은 천간·지지 글자 타일(gzCell)과 각 십성을 그리고, 점수·등급·신호 칩은 쓰지 않는다
   2) 타일 색은 만세력(index.html --wood~--water)과 같은 오행 원색
   3) 대운·세운·월운 엔진 값에 칸이 쓰는 s·b·stemTG·branchTG 가 있다(사주 여러 명) */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(root, f), 'utf8');
const tl = R('report/hub/hub-timeline.js'), css = R('report/hub/timeline.css'), idx = R('index.html');
// 1) NOG 칸
const nogLine = tl.split('\n').find(l => /if \(NOG\) \{ var gi = gzIdx\(it\)/.test(l));
assert.ok(nogLine, 'NOG 칸 줄');
assert.ok(/gzCell\(it\)/.test(nogLine) && /tq-gcard/.test(nogLine), '글자 타일 카드');
assert.ok(!/sgChip|' \+ sc \+|mName\(\)|좋음|조심|무난/.test(nogLine), 'NOG 칸에 점수·등급 없음');
assert.ok(/function gzCell\(it\)[\s\S]{0,300}gTG\(g\.st\) \+ gTile\(M\.STEM\[g\.s\][\s\S]{0,120}gTile\(M\.BR\[g\.b\][\s\S]{0,80}gTG\(g\.bt\)/.test(tl), '천간 십성 · 천간 · 지지 · 지지 십성 순서');
assert.ok(/tq-cells tq-gcards sg-skip/.test(tl), '신호 글자 색칠에서 뺌');
assert.ok(/gTG\(g\.bt\) \+ gzRel\(/.test(tl) && /function gzRel\(p\)[\s\S]{0,200}M\.luckRelations\(ch, p\)/.test(tl), '신살·합충 줄(만세력 luckRelations)');
assert.ok(!/TG_W\[t\]/.test(tl.split('var gTG')[1].split('\n')[0]), '십성 아래 쉬운 말 없음');
assert.ok(!/good|bad|sw-g|sw-b/.test(tl.split('function gzRel')[1].split('\n    }')[0].replace(/q\.good/g, '')), '칩 좋고 나쁨 색 없음');
assert.equal((tl.match(/head: function \(it\)/g) || []).length, 2, '대운·세운 칸 머리(나이·연도)');
assert.ok(/function cellScroll\(x\)/.test(tl) && /cellScroll\(x\); \};/.test(tl), '다시 그려도 고른 칸이 보임');
// 2) 색
const V = k => (idx.match(new RegExp('--' + k + ': (#[0-9A-Fa-f]{6})')) || [])[1];
for (const [k, on] of [['wood', '#fff'], ['fire', '#fff'], ['earth', '#2A2100'], ['metal', '#1D2230'], ['water', '#fff']]) {
  assert.ok(V(k), '만세력 --' + k);
  assert.ok(css.includes('.tq-gt.e-' + k + '{ --c: ' + V(k) + '; --on: ' + on + '; }'), '타일 색 ' + k + ' = 만세력 ' + V(k));
}
assert.ok(/grid-auto-flow: column[^}]*overflow-x: auto/.test(css.split('2026-12-08 운 칸')[1] || ''), '가로로 넘김');
// 3) 엔진 값
globalThis.window = globalThis;
vm.runInThisContext(R('engine.js'));
const M = globalThis.Manse, TG10 = /^(비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인)$/;
let n = 0;
for (const [y, mo, d, h, g] of [[1990, 5, 1, 10, 'F'], [1985, 11, 2, 14, 'M'], [2001, 8, 30, 22, 'F'], [2020, 7, 17, 12, 'M']]) {
  const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' });
  const all = [...ch.daeun.list, ...M.seunRange(ch, 2026, 2035), ...M.wolun(ch, 2026)];
  for (const x of all) { const r = M.luckRelations(ch, x); assert.ok(Array.isArray(r.rels) && Array.isArray(r.sinsal) && r.sinsal.every(q => q.name) && r.rels.every(q => q.type && q.members), '합충·신살 값'); assert.ok(x.unseong && x.sinsal12, '12운성·12신살'); }
  for (const x of all) {
    assert.ok(x.s >= 0 && x.s < 10 && x.b >= 0 && x.b < 12, '천간·지지 번호');
    assert.ok(TG10.test(x.stemTG) && TG10.test(x.branchTG), '십성 ' + x.stemTG + '/' + x.branchTG);
    n++;
  }
}
console.log('PASS timeline-gzcard-sim: 글자 타일·십성 칸, 등급·점수 없음, 만세력 색 5개, 엔진 값 ' + n + '칸');
