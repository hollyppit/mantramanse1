// 한자 옆 한글음(report/hanja-read.js) + 신년운세 쉬운 문구 먼저·근거 접기·옆으로 밀기 조건 검사 (2026-12-05)
const assert = require('assert'), fs = require('fs'), path = require('path');
const H = require('../report/hanja-read.js'), A = H.annotate;
const cases = [
  ['나에게 丁未년은', '나에게 丁未(정미)년은'],
  ['丁은 불이에요', '丁(정)은 불이에요'],
  ['丙午년', '丙午(병오)년'],
  ['命簿', '命簿(명부)'],
  ['夬之革', '夬之革(쾌지혁)'],
  ['年運', '年運(연운)'],                         // 두음법칙
  ['丙(병) 기운', '丙(병) 기운'],                 // 이미 소리 있음
  ['병화(丙)', '병화(丙)'],
  ['己卯 기묘일주', '己卯 기묘일주'],
  ['丁(火)', '丁(정, 火·화)'],
];
for (const [a, b] of cases) assert.strictEqual(A(a), b, a);
// 사전에 없는 글자가 섞인 원문 글귀는 반쪽만 붙이지 않는다
const verse = A('金入鍊爐 終成大器'); assert(!/\(/.test(verse), verse);
assert.strictEqual(H.reading('甲子'), '갑자');

const root = path.join(__dirname, '..');
for (const f of ['report/index.html', 'report/v2/index.html', 'report/newyear/index.html', 'report/hub/index.html'])
  assert(fs.readFileSync(path.join(root, f), 'utf8').includes('/report/hanja-read.js'), f + ' 연결');

const ny = fs.readFileSync(path.join(root, 'report/newyear/newyear-app.js'), 'utf8');
assert(/function plainFirst/.test(ny) && /명리 근거 보기/.test(ny), '신년운세 근거 접기');
assert(/Math\.abs\(dx\) < 120/.test(ny) && /Math\.abs\(dy\) \* 3/.test(ny), '옆으로 밀기 엄격 조건');
const rt = fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8');
assert(/whyLate/.test(rt) && /reading-why-fold/.test(rt), '상세풀이 근거 장 끝·접기');
console.log('PASS hanja-read-sim: 음 붙이기 ' + cases.length + '건 · 원문 글귀 건너뜀 · 4화면 연결 · 근거 접기 · 밀기 조건');
