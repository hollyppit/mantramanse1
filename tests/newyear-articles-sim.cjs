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
console.log('newyear-articles-sim ok');
