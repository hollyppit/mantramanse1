// 2026-12-07 사용자 "토정비결 패널 이미지나 문안 안 올라오거나 오류 전수검토": 운영 480명 중 12명 총운 '기회와 위기' 절이 비어 있었다
//   원인: 올해 글자가 원국과 합·충·형 등을 하나도 만들지 않고 삼재도 아닌 해 → 그 자체를 풀어 주는 문단(QUIET_YEAR)
//   검증: node tests/newyear-quiet-year-sim.cjs
const assert = require('assert/strict');
require('../report/newyear/node-loader.js');
const C = globalThis.NewyearCompose, Q = require('../report/newyear/quality.js');
let quiet = 0, n = 0;
for (const mode of ['public', 'preview']) for (let y = 1940; y < 2010; y++) for (const m of [1, 4, 7, 10]) for (const d of [3, 17]) {
  n++; const r = C.compose({ birth: { year: y, month: m, day: d, calendar: 'solar', hour: 12, minute: 0, gender: 'F' }, targetYear: 2027, mode });
  const op = r.chapters.find(c => c.id === 'total').sections.find(s => s.id === 'opportunity');
  assert.ok(op.paras.length, `${mode} ${y}-${m}-${d} 기회와 위기 빈 절`);
  if (op.paras.some(p => /자리 없음/.test(p.text))) { quiet++; for (const p of op.paras) if (p.role !== 'basis') assert.deepEqual(Q.checkText(p.text, p.role), [], p.text); }
}
// 운영에서 비었던 생일
const r = C.compose({ birth: { year: 2000, month: 5, day: 13, calendar: 'solar', hour: 16, minute: 16, gender: 'M' }, targetYear: 2027, mode: 'public' });
assert.ok(r.chapters[1].sections.find(s => s.id === 'opportunity').paras.some(p => p.role === 'advice'));
assert.ok(quiet > 0);
console.log('newyear-quiet-year-sim ok: ' + n + '명 기회와 위기 빈 절 0, 조용한 해 풀이 ' + quiet + '명');
