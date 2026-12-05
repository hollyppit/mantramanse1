// 명리 용어 쉽게 풀어 쓰기(report/plain-terms.js) 검사 — 2026-12-05
// 사용자: "명리 용어를 그냥 단순히 생활 용어로 바꾸라는 게 아니라, 쉽게 풀어달란 얘기야." · "충을 부딪힘으로 바꾸면 안 되지"
const assert = require('assert'), fs = require('fs'), path = require('path');
global.window = globalThis;
require('../report/v2/chart-lines-depth.js');
const P = require('../report/plain-terms.js');
P.sink = [];
const T = s => P.text(s);
// 1. 용어가 주어인 문장은 뜻을 풀어 쓴 문장으로
assert.strictEqual(T('민준님은 사주에 백호대살이 있어요.'), '민준님 사주에는 서두르다 다치거나 갑자기 큰일이 생기기 쉬우니 속도를 늦추라는 신호가 있어요.');
assert.strictEqual(T('민준님은 사주에 정관의 힘이 두드러져요.'), '민준님은 정해진 규칙을 지키고 맡은 일을 끝까지 책임지는 힘이 두드러져요.');
assert.strictEqual(T('지금 들어와 있는 10년 운은 편인의 색이 짙어요.'), '지금 10년은 남들과 다른 눈으로 보고, 혼자 깊이 파고드는 공부나 일에 마음이 가는 시기예요.');
assert(/흔드는 기운/.test(T('사주 글자들 사이에 충이 걸려 있어요.')), '충 = 흔들림');
assert.strictEqual(T('건록은 내 사주의 어린 시절·가족 자리에 있어요.'), '‘스스로 서는 힘’은 주로 어린 시절·집안 쪽에서 드러나요.');
assert.strictEqual(T('앞에서 본 지살이 여기서는 이렇게 나타나요.'), '앞에서 본 ‘빠른 출발’이 여기서는 이렇게 나타나요.');
// 2. 용어 이름의 유래 문장은 본문에서 빠진다
assert.strictEqual(T('흰 호랑이의 별이라 강렬하고 급하게 터지는 기운으로 읽어요. 급한 결정은 미뤄요.'), '급한 결정은 미뤄요.');
// 3. 원래 문장은 근거로 모인다
assert(P.sink.includes('민준님은 사주에 백호대살이 있어요.') && P.sink.includes('흰 호랑이의 별이라 강렬하고 급하게 터지는 기운으로 읽어요.'), '근거 모음');
// 4. 충은 어디서도 '부딪힘'으로 풀지 않는다
for (const k of Object.keys(P.REL_LEAD).concat(Object.keys(P.SHORTM))) assert(!/부딪/.test((P.REL_LEAD[k] || '') + (P.SHORTM[k] || '')), k + ' 부딪힘 금지');
assert(!/부딪/.test(T('· 태어난 달의 기운과 크게 흔들림(충)')));
// 5. 신년운세: 관계 목록 · 일간 첫머리
const ny = T('올해 들어오는 글자와 타고난 사주의 관계\n· 태어난 달의 기운과 크게 흔들림(충)\n· 태어난 시의 기운과 손잡음(육합)');
assert(/어느 쪽을 움직이는지/.test(ny) && /일터·부모 쪽이 크게 흔들려서/.test(ny) && !/\(충\)|\(육합\)/.test(ny), ny);
assert.strictEqual(T('경금(쇠와 바위)인 당신에게 정미년은 좋아요.'), '쇠와 바위처럼 단단한 당신에게 정미년은 좋아요.');
// 6. 일상어는 건드리지 않는다
for (const s of ['혼자 세운 계획은 사흘이면 끝나요.', '용돈이 생기면 바로 쓰는 편인가요?', '한 글자라도 틀리면 안 돼요.', '업무 일지를 써요.']) assert.strictEqual(T(s), s);
// 7. html: 근거 접기 안은 그대로
assert(P.html('<details class="reading-why-fold"><p>사주에 백호대살이 있어요.</p></details>').includes('백호대살'));
// 8. 화면 연결
const root = path.join(__dirname, '..');
for (const f of ['report/v2/index.html', 'report/newyear/index.html']) assert(fs.readFileSync(path.join(root, f), 'utf8').includes('/report/plain-terms.js'), f);
assert(/reading-term-fold/.test(fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8')), '상세풀이 장 끝 근거 모음');
console.log('PASS plain-terms-sim: 문장 틀 풀어 쓰기 · 유래 문장 빼기 · 근거 모음 · 충=흔들림 · 신년 관계 목록 · 일상어 보존');
