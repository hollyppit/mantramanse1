// 밝은 테마(report/light-theme.js) 색 규칙: 어두운 바탕용 색이 종이 바탕에서 읽히는지(4.5:1), 세 화면에 연결돼 있는지
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(root, p), 'utf8');
const T = require('../report/light-theme.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const card = T.parse(T.CARD), page = T.parse(T.PAGE);
// 실제 스타일 파일에 적힌 글자색 전부
const files = ['report/v2', 'report/newyear', 'report/hub', 'report/compat'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => /\.css$/.test(f)).map(f => d + '/' + f)); let seen = new Set();
for (const f of files) for (const m of read(f).matchAll(/(?:^|[;{\s])color\s*:\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\))/gi)) seen.add(m[1].toLowerCase());
ok(seen.size > 60, '글자색을 모으지 못함 ' + seen.size);
for (const c of seen) { const p = T.parse(c); if (!p || p[3] < 0.3) continue; const r = T.parse(T.value('color', c)), seenC = T.over(r, card); ok(T.ratio(seenC, card) >= 4.5, c + ' → ' + T.str(r) + ' ' + T.ratio(seenC, card).toFixed(2)); }
for (const p of ['color', 'background-color', 'fill', '--water']) ok(T.value(p, '#4A7AB5') === 'rgb(35, 39, 46)', '오행 수는 검은색 ' + p);
ok(T.ratio(T.parse('#20272b'), page) > 10, '본문 먹색');
// 바탕: 어두운 판은 밝게, 진한 낙관색 단추는 그대로
for (const c of ['#080a11', '#111522', 'rgba(17,18,21,.9)', '#0c1220', '#26314a']) ok(T.hsl(T.parse(T.value('background-color', c)))[2] > 0.85, '어두운 바탕이 남음 ' + c);
ok(T.value('background-color', '#b23a2c') === T.str(T.parse('#b23a2c')), '낙관색 단추'); ok(T.value('text-shadow', '0 0 4px #000') === 'none', '글자 그림자');
ok(/url\("a#fff\.png"\)/.test(T.value('background-image', 'url("a#fff.png")')), '그림 주소는 건드리지 않는다');
const dark = T.readable([20, 20, 20, 1], T.parse('#b23a2c'), 4.5); ok(T.ratio(dark, T.parse('#b23a2c')) >= 4.5, '색 단추 위 글자');
for (const [p, m] of [['report/v2/index.html', 'reader'], ['report/newyear/index.html', 'newyear'], ['report/index.html', 'me'], ['report/hub/index.html', 'me'], ['report/compat/index.html', 'compat']]) { const h = read(p); ok(h.includes('data-light="' + m + '"') && /light-theme\.js\?v=/.test(h), p + ' 연결'); ok(h.indexOf('light-theme.js') > h.lastIndexOf('.css'), p + ' 스타일 뒤에'); }
// 주제 입장 장면(.xp-intro): 그림 위 제목이라 어두운 구역으로 남아야 한다(2026-12-18 제목이 먹색으로 바뀌어 안 보였음)
{ const s = read('report/light-theme.js'); ok(/var DARK = '[^']*\.xp-intro/.test(s) && /var SKIP = \/[^\n]*xp-intro/.test(s), '입장 장면은 어둡게 남긴다'); }
console.log(bad ? bad + ' FAILED / ' + n : 'PASS light-theme ' + n); process.exit(bad ? 1 : 0);
