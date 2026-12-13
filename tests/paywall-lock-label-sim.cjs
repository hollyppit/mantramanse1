// 2026-12-07 사용자 "유료로 전환했어. 결제 흐름 확인해 봐": 상세풀이 안 장 목록에서 잠긴 장이 '문안 확인 중 · 이전 기록 있음'으로 보였다 → '🔒 구매 후 열림'
//   검증: node tests/paywall-lock-label-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'report/v2/seal-reader.js'), 'utf8');
const m = src.match(/function textStatus\(c,p\)\{[^\n]*?return c\.readingWarning\?[^;]*;\}/); assert.ok(m, 'textStatus');
const R = {}, textStatus = new Function('R', m[0] + '; return textStatus;')(R);
R.Paywall = { lockOf: c => c.id === 'locked' ? { world: 'w2' } : null };
assert.equal(textStatus({ id: 'locked', readingDeferred: true }, { previous: true }), '🔒 구매 후 열림');
assert.equal(textStatus({ id: 'x', readingLocked: { world: 'w1' } }, {}), '🔒 구매 후 열림', '서버가 잠근 장');
assert.equal(textStatus({ id: 'free', readingDeferred: true }, {}), '', '아직 안 불러온 장은 표시 없음(2026-12-13)');
assert.equal(textStatus({ id: 'free' }, { read: true }), '읽음');
delete R.Paywall; assert.equal(textStatus({ id: 'locked', readingDeferred: true }, {}), '', '결제 모듈 없으면 표시 없음');
assert.match(fs.readFileSync(path.join(__dirname, '..', 'report/v2/index.html'), 'utf8'), /seal-reader\.js\?v=\d{8}-/);
console.log('paywall-lock-label-sim ok: 잠긴 장 목록 표시 🔒 구매 후 열림');
