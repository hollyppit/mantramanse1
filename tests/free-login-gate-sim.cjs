// 2026-12-08 사용자 "운명의 타임라인에서 무료 콘텐츠인 일진 캘린더와 타로 카드 보기도 로그인 해야만 가능하게 바꿔 줘"
//   검증: node tests/free-login-gate-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const me = R('report/hub/hub-me.js');
assert.ok(me.includes("var GATED = { today: '일진 캘린더', tarot: '타로 카드', 'tarot/play': '타로 카드' };"), '세 화면에 문');
assert.ok(me.includes('Object.keys(GATED).forEach(A.gate);'));
assert.ok(me.includes('if (A.peek()) return fn.apply(self, args);'), '로그인 기록 있으면 바로');
assert.ok(me.includes('if ((s && s.access_token) || (s && s.off) || (d && !A.ready(d))) return fn.apply(self, args);'), '세션 있음·로그인 꺼짐은 통과');
assert.ok(me.includes("A.login(b.getAttribute('data-login'), root.location.hash || '#/' + name)"), '보던 화면으로 돌아옴');
assert.ok(me.includes('A.login = function (provider, hash) {') && me.includes('var back = root.location.pathname + root.location.search + hash;'));
assert.ok(me.includes("hash = /^#\\/[\\w\\/?=&%.-]*$/.test(hash || '') ? hash : '#/me';"), '돌아올 주소는 #/… 만');
// 라우트 등록 순서: hub-saju·hub-tarot 가 먼저 등록하고 hub-me 가 마지막에 감싼다
const idx = R('report/hub/index.html'), pos = n => idx.indexOf(n);
assert.ok(pos('hub-tarot.js') > 0 && pos('hub-saju.js') > 0 && pos('hub-me.js') > pos('hub-saju.js') && pos('hub-me.js') > pos('hub-tarot.js'));
assert.match(idx, /hub-me\.js\?v=20261211-ledger/);
console.log('free-login-gate-sim ok: 일진 캘린더·타로 로그인 문, 보던 화면 복귀, 로그인 꺼짐 통과');
