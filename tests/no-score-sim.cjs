// 상세풀이 점수 숫자 걷기(2026-12-10) — report/v2/no-score.js 글자 규칙 검사
const assert = require('assert'), fs = require('fs'), path = require('path');
const NS = require('../report/v2/no-score.js');
const cases = [
  ['어울림 72점', '어울림'],
  ['2027년 64점 좋음', '2027년 좋음'],
  ['일 흐름 98점 · 좋음 · 순위 1위', '일 흐름 · 좋음 · 순위 1위'],
  ['근거 — 2027년은 재물 흐름 점수가 98점으로, 앞으로 10년 중 가장 높은 해예요.', '근거 — 2027년은 재물 흐름이 앞으로 10년 중 가장 높은 해예요.'],
  ['점수가 높을수록 나와 잘 맞는데, 「적금·적립식」이 72점으로 가장 높아요.', '위에 있을수록 나와 잘 맞는데, 「적금·적립식」이 가장 높아요.'],
  ['「1인 전문 사업」은 모두 기본 점수(52점) 그대로인 보통 수준이라 순서에 큰 뜻은 없어요.', '「1인 전문 사업」은 모두 보통 수준이라 순서에 큰 뜻은 없어요.'],
  ['서로 강하게 끌리는 사이 — 둘 다 75점이 넘어요.', '서로 강하게 끌리는 사이 — 둘 다 높은 편이에요.'],
  ['내 쪽이 더 끌리는 사이 — 11점 차이예요.', '내 쪽이 더 끌리는 사이'],
  ['끝낸 80점이 못 끝낸 100점보다 나아요.', '끝낸 덜 완벽한 일이 못 끝낸 완벽한 일보다 나아요.'],
];
for (const [a, b] of cases) assert.strictEqual(NS.text(a), b, a);
// 날짜·나이·순위·일반 숫자는 그대로
for (const s of ['2027년 5월', '만 33~43세', '1순위', '3일 동안', '10년 운']) assert.strictEqual(NS.text(s), s);
const html = fs.readFileSync(path.join(__dirname, '../report/v2/index.html'), 'utf8');
assert(/no-score\.js\?v=/.test(html), 'index.html 에 no-score.js');
console.log('no-score-sim PASS', cases.length + 5, '건');
