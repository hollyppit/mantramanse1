// 2026-12-07 사용자 "둘 다 해 줘"(유료 전환 점검 후속): 화면에서 만드는 장(기운 흐름·건강·특기 등)은 서버가 잠그지 않아
//   사지 않아도 본문이 문서(DOM)에 들어 있었다 → 잠긴 장은 본문 대신 잠금 안내만, 잠금이 풀리면 viewer 가 다시 그린다.
//   검증: node tests/paywall-derived-lock-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'); const ea = eng.indexOf('var MANSE_DATA'), eb = eng.indexOf('})(typeof window', ea);
vm.runInThisContext(eng.slice(ea, eng.indexOf('\n', eb))); globalThis.window = globalThis;
const load = f => vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2', f + '.js'), 'utf8'), { filename: f });
['saju-data', 'reading-text'].forEach(load);
const R = globalThis.ReportV2, RT = R.ReadingText;
const SECRET = '이 문장은 산 사람만 보는 비밀 본문입니다';
const mk = () => ({ id: 'timeline_flow_x', title: '기운 흐름 장', editorialTopicId: 'wealth', readingCore: { title: SECRET + '.', reality: SECRET + ' 두 번째.', practice: SECRET + ' 세 번째.' } });
let locked = true; R.Paywall = { lockOf: () => locked ? { world: 'w2' } : null };
let c = mk(), h = RT.html(c, 3);
assert.ok(!h.includes(SECRET), '잠긴 장에 본문이 들어 있음');
assert.match(h, /data-reading-unlock/); assert.match(h, /구매 후 열립니다/); assert.equal(c.readingLockStub, true);
assert.ok(!Object.keys(c).includes('readingLockStub'), '표시는 열거되지 않아야 함');
locked = false; c = mk(); h = RT.html(c, 3);
assert.ok(h.includes(SECRET), '열린 장에 본문이 없음'); assert.equal(c.readingLockStub, false);
// 서버가 잠근 장은 예전 경로(pending 안내) 그대로
locked = true; c = Object.assign(mk(), { readingLocked: { world: 'w2' } }); RT.html(c, 3); assert.equal(c.readingLockStub, false);
delete R.Paywall; c = mk(); assert.ok(RT.html(c, 3).includes(SECRET), '결제 모듈 없으면(미리보기) 그대로');
// viewer: 잠금 정보가 바뀌면 상태가 달라진 장만 다시 그림
const v = fs.readFileSync(path.join(root, 'report/v2/viewer.js'), 'utf8');
assert.match(v, /onChange: function \(\) \{ relockDocs\(\);/);
assert.match(v, /function relockDocs\(\)\{if\(PREVIEW\|\|[^\n]*want===!!c\.readingLockStub[^\n]*R\.ReadingText\.update\(a,c,ci\);mountSeal/);
const idx = fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8');
assert.match(idx, /reading-text\.js\?v=20261209-review/); assert.match(idx, /viewer\.js\?v=20261209-review/);
console.log('paywall-derived-lock-sim ok: 사지 않은 화면 생성 장은 본문 없이 잠금 안내, 풀리면 다시 그림');
