// 2026-12-07 사용자 요청 "만세력 사주 입력칸에도 12간지로 태어난 시간 입력할 수 있게" + "만세력에서 직업 추천 순위는 10위까지"
//   검증: node tests/manse-branch-time-sim.cjs
//   index.html 의 brShiftOf·brSegs 를 꺼내 엔진으로 돌려, 시(時) 칸마다 가운데 시각을 넣으면 시주 지지가 그 시(時)인지 본다.
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
globalThis.window = globalThis; vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' });
const M = globalThis.Manse; assert.ok(M && M.compute, 'engine');
const grab = name => { const i = html.indexOf('  function ' + name + '('); assert.ok(i > 0, name); let d = 0, j = html.indexOf('{', i); for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; } return html.slice(i, j + 1); };
const src = ['brShiftOf', 'brSegs'].map(grab).join('\n');
const make = new Function('M', 'leapAsk', 'birthTz', src + '; return { brShiftOf, brSegs };');
const B = make(M, () => false, () => 'Asia/Seoul');
// 1) 화면: 시·분 옆 '12간지 시(時)' 선택 칸, 바꾸면 가운데 시각이 시·분에
assert.ok(html.includes('<select id="f-br"'), '선택 칸'); assert.ok(html.includes("if (id === 'f-br' && ev.target.value !== '')"), '바꾸면 시·분 채움');
// 2) 시(時) 칸 가운데 시각 → 시주 지지 일치(경도·서머타임·옛 날짜 섞어서)
const cases = [[1994, 7, 24, 126.98], [2002, 12, 29, 127.15], [1988, 6, 15, 126.98], [1960, 1, 15, 129.03], [2020, 3, 1, 126.53], [1950, 8, 10, 127.0]];
let n = 0;
for (const [y, mo, d, lon] of cases) {
  const inp = { year: y, month: mo, day: d, calendar: 'solar', gender: 'M', lon, timeMode: 'lmt' };
  const segs = B.brSegs(inp); assert.equal(segs.reduce((s, g) => s + g.e - g.s, 0), 1440, '하루 전체');
  for (const g of segs) {
    const mid = Math.floor((g.s + g.e) / 2), ch = M.compute(Object.assign({}, inp, { hour: Math.floor(mid / 60), minute: mid % 60 }));
    assert.equal(ch.pillars.hour.b, g.b, `${y}-${mo}-${d} ${Math.floor(mid / 60)}:${mid % 60} → ${g.b}`); n++;
  }
}
// 3) 직업 추천 10위
assert.ok(html.includes('window.MantraJobWeapon.judge(M, S.ch, { n: 10 })'), '만세력 직업 10위');
console.log('manse-branch-time-sim ok: 12간지 시 선택 칸·' + n + '칸 시주 일치·직업 추천 10위');
