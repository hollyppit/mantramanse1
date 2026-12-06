// 2026-12-07 사용자 요청 "구매한 주제는 마이페이지에서 바로 열 수 있게 해" + "주역 점괘 기능이 아예 빼버리자 일단"
//   검증: node tests/mypage-open-world-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const me = fs.readFileSync(path.join(root, 'report/hub/hub-me.js'), 'utf8');
new vm.Script(me);   // 문법
// 1) 이용 중인 주제: 계정에 저장된 같은 이름의 사주가 있으면 주제마다 바로 열기 버튼(data-open + data-world)
assert.ok(me.includes("class=\"me-chip-go\" data-open=\"") && me.includes("(here ? 'here' : j)"), '바로 열기 버튼');
// 1-2) 결제 때 계정 저장을 안 골랐어도(사용자 "마이페이지에서 구매한 거 바로 읽어지지 않는데") 이 기기의 내 사주 이름이 같으면 그 사주로 연다
assert.ok(me.includes("var here = j < 0 && s && P.name && (P.name() || '이름 없는 사주') === w;")); assert.ok(me.includes("if (b.getAttribute('data-open') === 'here') { var wh = b.getAttribute('data-world'); H.toV2({ world: wh, next: 'me' }); return; }"));
// 2) 누르면 그 사주를 넘기고 그 주제(?world=)로 연다 — world 값은 영문·숫자·-·_ 만
assert.match(me, /'\/report\/v2\/\?from=my' \+ \(wd && \/\^\[\\w-\]\{1,30\}\$\/\.test\(wd\) \? '&world=' \+ encodeURIComponent\(wd\) : ''\)/);
// 3) 뷰어는 ?world= 로 그 주제를 바로 연다
assert.match(fs.readFileSync(path.join(root, 'report/v2/viewer.js'), 'utf8'), /\[\?&\]world=\(\[\\w-\]\{1,30\}\)/);
// 4) 버튼 모양
assert.match(fs.readFileSync(path.join(root, 'report/hub/timeline.css'), 'utf8'), /\.me-chips \.me-chip-go\{/);
// 5) 주역 점괘: 마지막 질문 카드에서 뺐다
assert.match(fs.readFileSync(path.join(root, 'report/v2/deep-ask.js'), 'utf8'), /function ichingOn\(wid\) \{ return false; \}/);
// 6) 사용자 '구매를 했으면 그 계정 안에서 열 수 있어야': 구매하면 출생 입력을 늘 계정에 저장(체크 칸 없음), 이미 산 사주는 로그인해 열면 채운다
const pw = fs.readFileSync(path.join(root, 'report/v2/paywall.js'), 'utf8'), ac = fs.readFileSync(path.join(root, 'functions/api/commerce/access.js'), 'utf8');
assert.ok(!pw.includes('id="pw-save"'), '저장 체크 칸 없음'); assert.ok(pw.includes("label: who || null, birth: (function () { try { var v = P.resume && P.resume(); return v && v.inp || null;"), '주문에 출생 입력 늘');
assert.ok(pw.includes('function keepOwned(d)') && pw.includes("body: JSON.stringify({ sd: safeSd(P.sd) }) })"), '산 사주일 때만 출생 입력 보냄'); assert.ok(ac.includes('member && key && owned.length ? cleanBirth(') && ac.includes('resolution=ignore-duplicates'), '산 사주만·저장본 덮어쓰지 않음');
assert.ok(fs.readFileSync(path.join(root, 'report/legal/privacy.html'), 'utf8').includes('<td>구매한 사주 저장</td>'), '방침 문구');
console.log('mypage-open-world-sim ok: 구매 시 계정 저장·구매 주제 바로 열기 버튼·주제 바로 이동·주역 탭 제거');
