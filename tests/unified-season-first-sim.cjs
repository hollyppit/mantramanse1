// 통합 용신 '계절 조후 먼저'(2026-12-10, UNIFIED_CFG.seasonFirst) 검증:  node tests/unified-season-first-sim.cjs
//  1 억부·조후가 둘 다 급함으로 같고 한여름·한겨울 태생이면 겸용(bridge)보다 조후 용신이 먼저(예: 壬申 丙午 庚午 丙子 → 용신 수·희신 금)
//  2 바뀌는 사주는 '겸용 + 계절' 갈래뿐이고, 나머지는 끄고 켠 결과가 같다
//  3 끄면(seasonFirst=false) 이전 순서 그대로
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const c = { console }; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'), c);
const M = c.Manse, EL = ['목', '화', '토', '금', '수'];
const run = (inp, on, gi, ex) => { M.UNIFIED_CFG.seasonFirst = on; M.UNIFIED_CFG.climateGi = gi == null ? false : gi; M.UNIFIED_CFG.monthJohu = !!(ex && ex.month); M.UNIFIED_CFG.absentSwap = !!(ex && ex.swap); return M.compute(inp).unified; };
const t = { year: 1992, month: 6, day: 23, hour: 1, minute: 0, gender: 'M', calendar: 'solar' };
const on = run(t, true), off = run(t, false);
assert.equal(EL[on.yong], '수'); assert.equal(on.roles[3], '희신'); assert.equal(EL[off.yong], '금'); assert.equal(off.mode, 'bridge');
assert.ok(on.steps.some(s => /한여름/.test(s)), '한여름 조후 근거 문장');
let n = 0, changed = 0, other = 0;
for (let i = 0; i < 3000; i++) {
  const inp = { year: 1940 + (i * 7) % 75, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3 + (i >> 4)) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' };
  const b = run(inp, false), a = run(inp, true); n++;
  if (a.yong !== b.yong || JSON.stringify(a.roles) !== JSON.stringify(b.roles)) { changed++; if (b.mode !== 'bridge' || !b.theories.johu.season) other++; }
}
M.UNIFIED_CFG.seasonFirst = true;
assert.equal(other, 0, '겸용+계절 밖에서 바뀐 사주');
// 기후 기신(climateGi): 조후 주 기준·급함이면 넘치는 기후 오행이 기신, 그 생이 구신, 용신은 그대로
const g1 = run(t, true, true); assert.deepEqual([g1.roles[4], g1.roles[3], g1.roles[1], g1.roles[0], g1.roles[2]], ['용신', '희신', '기신', '구신', '한신'], '예시 사주 수·금·화·목·토');
assert.ok(g1.steps.some(s => /넘치는 열기/.test(s)), '기후 기신 근거 문장');
// 2026-12-10 용신을 누르는 오행이 원국에 많으면(climateGiCtrl) 그 오행이 구신: 丙午월 토 50% → 기신 화·구신 토
const g2 = run({ year: 1978, month: 7, day: 3, hour: 2, minute: 30, gender: 'F', calendar: 'solar' }, true, true); assert.equal(g2.roles[2], '구신', '많은 토는 구신'); assert.equal(g2.roles[1], '기신');
let giCh = 0, giBad = 0;
for (let i = 0; i < 3000; i++) { const inp = { year: 1940 + (i * 7) % 75, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3 + (i >> 4)) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' }; const a = run(inp, true, false), b = run(inp, true, true);
  if (a.yong !== b.yong) giBad++; if (JSON.stringify(a.roles) !== JSON.stringify(b.roles)) { giCh++; if (b.primary !== 'johu' || b.theories.johu.urgency !== 3) giBad++; const ex = Object.keys(b.roles).find(k => b.roles[k] === '기신'); const gen = Object.keys(b.roles).find(k => b.roles[k] === '희신'); if ((+gen + 1) % 5 === +ex) giBad++; } }
// 2026-12-10 달 조후: 午월 己일 신강(원국 기후는 고름) → 조후 수 '필요'로 수가 용신 / 용신 부재 바꾸기: 甲일 태약 수 0% → 목 용신·수 희신 / 관살 과다 설명
const m1 = run({ year: 1983, month: 6, day: 20, hour: 8, minute: 30, gender: 'M', calendar: 'solar' }, true, true, { month: true, swap: true }); assert.equal(m1.yong, 0, '午월 己토 → 억부가 더 급해 목(지장간 월률분야로 亥 속 戊가 토를 늘림, 2026-12-26)'); assert.equal(m1.roles[4], '희신', '조후 수는 희신');
const s1 = run({ year: 1931, month: 2, day: 8, hour: 11, minute: 30, gender: 'M', calendar: 'solar' }, true, true, { month: true, swap: true }); assert.equal(s1.yong, 0, '없는 수 대신 목'); assert.equal(s1.roles[4], '희신'); assert.ok(s1.steps.some(x => /원국에 거의 없어/.test(x)));
const k1 = run({ year: 1998, month: 3, day: 23, hour: 13, minute: 30, gender: 'F', calendar: 'solar' }, true, true, { month: true, swap: true }); assert.ok((k1.conditions[0] || []).some(x => /일간을 누르는 기운/.test(x)), '관살 과다 설명');
M.UNIFIED_CFG.monthJohu = true; M.UNIFIED_CFG.absentSwap = true;
M.UNIFIED_CFG.climateGi = true;
assert.equal(giBad, 0, '기후 기신: 용신 바뀜·조후 급함 밖·희신이 기신을 낳음');
console.log(JSON.stringify({ climateGiChanged: giCh }));
console.log(JSON.stringify({ n, changed, other }));
console.log('✓ 통합 용신 계절 조후 먼저 검증 통과');
