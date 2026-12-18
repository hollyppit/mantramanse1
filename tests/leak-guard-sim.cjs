// 2026-12-07 사용자 "캡쳐나 오른쪽 클릭 못하는 식으로 유출 못하게 하자. 모바일 환경에서도 캡쳐 못하게"
//   검증: node tests/leak-guard-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'report/leak-guard.js'), 'utf8');
new vm.Script(src);   // 문법
// 1) 유료 풀이·신년운세 두 화면에 붙어 있다
for (const f of ['report/v2/index.html', 'report/newyear/index.html']) assert.match(fs.readFileSync(path.join(root, f), 'utf8'), /<script src="\/report\/leak-guard\.js\?v=[\w-]+" defer><\/script>/, f);
// 2) 막는 것: 인쇄·저장 단축키·앱 전환 흐림
for (const s of ["'beforeprint'", "'visibilitychange'", '@media print']) assert.ok(src.includes(s), s);
// 2026-12-08 사용자 "'만트라 개인열람용' 문구 너무 거슬린다": 화면 워터마크는 없다
assert.ok(!src.includes('mtGuardMark') && !src.includes('개인 열람용') && !src.includes('paintMark'), '워터마크 없음');
// 3) 관리자 보기는 끔
assert.ok(src.includes("getItem('mt_pw')") && src.includes('preview=1'));
// 4) 실행
function run(search, pw) {
  const L = {}, add = (k, f) => { (L[k] = L[k] || []).push(f); };
  const cls = new Set(), el = () => ({ setAttribute() { }, appendChild() { }, classList: { add() { } } });
  const doc = { readyState: 'complete', head: el(), body: el(), documentElement: { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() { } }, appendChild() { } }, createElement: el, getElementById: () => null, addEventListener: add };
  const win = { document: doc, location: { search }, sessionStorage: { getItem: () => pw || null }, navigator: {}, addEventListener() { }, setInterval() { }, setTimeout() { }, clearTimeout() { } };
  vm.runInNewContext(src.replace(/\}\)\(typeof window[^;]+;\s*$/, '})(win);'), { win, setInterval() { }, setTimeout() { }, clearTimeout() { } });
  return { L, cls };
}
const on = run(''); assert.ok(on.cls.has('mt-guard'));
// 2026-12-18 사용자 "오른쪽 클릭 텍스트 복사 다 가능하게 하자": 오른쪽 클릭·선택·끌기·복사를 막는 처리가 없다
for (const k of ['contextmenu', 'selectstart', 'dragstart', 'copy', 'cut']) assert.ok(!on.L[k], k + ' 막지 않음');
assert.ok(!/user-select|touch-callout|user-drag/.test(src), '선택 막는 스타일 없음');
assert.ok(!run('?preview=1').cls.has('mt-guard') && !run('', 'x').cls.has('mt-guard'), '관리자 보기는 끔');
// 5) 2026-12-18 사용자 "웹버전 캡쳐 가능하게": 캡처 키는 막지도 가리지도 않고, 저장·인쇄는 그대로 막는다
assert.ok(!src.includes("'printscreen'") && !src.includes('writeText'), '캡처 키 처리·클립보드 비우기 없음');
assert.ok(!on.L.keyup, 'keyup 처리 없음');
const press = o => { let p = false; on.cls.delete('mt-veil'); on.L.keydown[0](Object.assign({ target: { closest: () => null }, preventDefault() { p = true; }, stopPropagation() { } }, o)); return [p, on.cls.has('mt-veil')]; };
for (const o of [{ key: 'PrintScreen' }, { key: 'PrintScreen', altKey: true }, { key: 'S', metaKey: true, shiftKey: true }, { key: 'S', ctrlKey: true, shiftKey: true }, { key: '3', metaKey: true, shiftKey: true }, { key: '4', metaKey: true, shiftKey: true }, { key: '5', metaKey: true, shiftKey: true }]) assert.deepEqual(press(o), [false, false], JSON.stringify(o));
for (const k of ['s', 'p', 'u']) assert.deepEqual(press({ key: k, ctrlKey: true }), [true, true], k);
for (const k of ['c', 'a']) assert.deepEqual(press({ key: k, ctrlKey: true }), [false, false], '복사 ' + k);
console.log('leak-guard-sim ok: 두 화면 연결·인쇄·저장 막기·앱 전환 흐림·캡처·오른쪽 클릭·복사 허용·워터마크 없음·관리자 예외');
