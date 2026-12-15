// prose-tidy.js(상세풀이 글 덩어리 정리) 시험 — 브라우저 시험은 tests/prose-tidy-browser.html
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'report/v2/prose-tidy.js'), 'utf8');
new Function(src);   // 문법
const html = fs.readFileSync(path.join(ROOT, 'report/v2/index.html'), 'utf8');
const iR = html.indexOf('reader-tidy.js'), iP = html.indexOf('prose-tidy.js?v=');
assert(iP > 0, 'index.html 이 prose-tidy.js 를 싣지 않음');
assert(iP > iR, 'prose-tidy.js 는 reader-tidy.js 뒤에');
// 문서 없는 환경에서는 아무것도 하지 않는다
const g = {}; new Function('g', src.replace(/typeof window !== 'undefined' \? window : globalThis/, 'g'))(g);
assert(!g.ProseTidy, '문서 없을 때는 조용히 끝나야');
// 차례말 판정
const ORD = /^\s*(첫째|둘째|셋째|넷째|다섯째|여섯째|일곱째|여덟째)\s*[,·]/;
assert(ORD.test('첫째, 2030~2040년은'));
assert(ORD.test('둘째· 이직'));
assert(!ORD.test('첫째 아이가 태어나면'));
assert(src.includes(ORD.source), '판정식이 모듈과 다름');
// 이미 꾸민 시기 문단(.u-p)·판정 카드(lr-)는 건드리지 않는다
assert(src.includes('lr-|\\bu-p\\b'), '.u-p 제외 빠짐');
// 깊게 보기 이름표
['타고난 힘', '약한 고리', '자주 보이는 모습', '잘 맞는 쪽', '지금 10년'].forEach(l => assert(src.includes(l), l));
// 본문에 % 없음
assert(!/content:"[^"]*%/.test(src));
console.log('prose-tidy-sim PASS');
