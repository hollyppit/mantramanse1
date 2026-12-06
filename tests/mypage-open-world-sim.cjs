// 2026-12-07 사용자 요청 "구매한 주제는 마이페이지에서 바로 열 수 있게 해" + "주역 점괘 기능이 아예 빼버리자 일단"
//   검증: node tests/mypage-open-world-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const me = fs.readFileSync(path.join(root, 'report/hub/hub-me.js'), 'utf8');
new vm.Script(me);   // 문법
// 1) 이용 중인 주제: 계정에 저장된 같은 이름의 사주가 있으면 주제마다 바로 열기 버튼(data-open + data-world)
assert.match(me, /class="me-chip-go" data-open="' \+ j \+ '" data-world="' \+ esc\(x\) \+ '"/);
// 2) 누르면 그 사주를 넘기고 그 주제(?world=)로 연다 — world 값은 영문·숫자·-·_ 만
assert.match(me, /'\/report\/v2\/\?from=my' \+ \(wd && \/\^\[\\w-\]\{1,30\}\$\/\.test\(wd\) \? '&world=' \+ encodeURIComponent\(wd\) : ''\)/);
// 3) 뷰어는 ?world= 로 그 주제를 바로 연다
assert.match(fs.readFileSync(path.join(root, 'report/v2/viewer.js'), 'utf8'), /\[\?&\]world=\(\[\\w-\]\{1,30\}\)/);
// 4) 버튼 모양
assert.match(fs.readFileSync(path.join(root, 'report/hub/timeline.css'), 'utf8'), /\.me-chips \.me-chip-go\{/);
// 5) 주역 점괘: 마지막 질문 카드에서 뺐다
assert.match(fs.readFileSync(path.join(root, 'report/v2/deep-ask.js'), 'utf8'), /function ichingOn\(wid\) \{ return false; \}/);
console.log('mypage-open-world-sim ok: 구매 주제 바로 열기 버튼·주제 바로 이동·주역 탭 제거');
