// 신년운세 '명부 조항' 테마: 파일 연결·화면 그린 뒤 적용·조항 번호·첫 문장 나누기(따옴표 뒤로 말이 이어지면 자르지 않음)
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const rd = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const html = rd('report/newyear/index.html'), src = rd('report/newyear/newyear-articles.js');
assert.ok(html.indexOf('newyear-articles.css') > html.indexOf('newyear.css?'), '테마 CSS 가 나중에 읽힌다');
assert.ok(html.indexOf('newyear-articles.js') > 0 && html.indexOf('newyear-articles.js') < html.indexOf('newyear-app.js'), '테마 JS 가 앱보다 먼저');
assert.match(rd('report/newyear/newyear-app.js'), /innerHTML = renderChapter\(ch\); if \(root\.NewyearArticles\) root\.NewyearArticles\.apply/);
const han = (new Function('window', src + ';return window.NewyearArticles.han;'))({});
assert.deepEqual([1, 9, 10, 11, 20, 23].map(han), ['一', '九', '十', '十一', '二十', '二十三']);
const SENT = (new Function('return ' + /var SENT = (\/.*\/);/.exec(src)[1]))();
assert.equal(SENT.exec('월급날 통장을 보고 "어, 이번 달은 남네?" 하는 날이 생겨요. 끝이에요.')[0], '월급날 통장을 보고 "어, 이번 달은 남네?" 하는 날이 생겨요.');
assert.equal(SENT.exec('한 문장이에요.'), null);
// 2026-12-18 다시 구성: 글귀 인용 「…」 안에서 끝난 문장은 나누지 않는다 · 조항마다 소제목 · 첫 장은 낱말 이름표 칸
const splits = (new Function(/var SENT = .*;/.exec(src)[0] + /function splits\(t\) \{.*\}/.exec(src)[0] + ';return splits;'))();
assert.equal(splits('그 달 글귀를 풀면 「몸에 위태로움이 있으니 조심하라. 원수를 만나리라」라는 말이에요.'), false);
assert.equal(splits('첫 문장이에요. 둘째 문장이에요.'), true);
assert.ok(/'이달의 흐름'/.test(src) && /'한마디로'/.test(src), '소제목 없는 묶음에도 이름을 붙인다');
const app = rd('report/newyear/newyear-app.js');
for (const k of ['ny-words', '올해를 한마디로', '토정비결과 사주를 함께 보면', '이 풀이 읽는 법']) assert.ok(app.includes(k), k);
const v2css = rd('report/v2/article-theme.css');
assert.match(v2css, /ul\.lv-why,ul\.lv-ol,ol\.lv-ol\)\{padding-left:18px\}/);
console.log('newyear-articles-sim ok');
