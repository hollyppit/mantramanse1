// 2026-12-07 커리어운 심화 전수 검토 1~6 수정이 되돌아가지 않게 지키는 정적 검사. 검증: node tests/career-consistency-sim.cjs
//   (실제 풀이 비교는 7명 렌더로 확인: 04·08장 국면 이름 엇갈림 0, 08·12·14장 '가장 무거운 해' 같은 해)
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const wc = rd('report/v2/weapon-chapters.js'), rf = rd('report/v2/reading-feature.js'), ln = rd('report/v2/life-narrative.js'), te = rd('report/v2/timing-events.js'), fb = rd('report/v2/fate-blocks-2.js'), rdp = rd('report/v2/reading-depth.js'), jw = rd('job-weapon.js'), pt = rd('report/plain-terms.js');
// ① 직업 한 출처: job-weapon careerFrame·nameFit 을 命簿 맞는 일·순위·14장이 쓴다
assert.match(jw, /careerFrame: careerFrame|careerFrame,/); assert.match(jw, /nameFit/);
assert.match(fb, /careerFrame/); assert.match(rf, /function JWF\(/); assert.match(te, /indJobs/);
// ① 05장 업종 문단도 직업 판정의 일하는 방식으로 고른다(방식이 붙은 문단은 판정이 고른 두 방식일 때만, 없으면 판정 1순위 문단)
assert.ok(ln.includes("WAY_RULE05 = { self: 'c05-bi', make: 'c05-sik', sell: 'c05-jae', duty: 'c05-gwan', teach: 'c05-in' }")); assert.ok(ln.includes('jwBlocked(jwf, r.id)')); assert.ok(ln.includes('selected(직업 판정 일하는 방식)'));
// ② 14장 띠 = 일 흐름 지수 등급
assert.match(wc, /일 흐름 지수 등급\(이 장 위 그래프와 같은 점수\)/);
// ③ 04·08장 해·달 바람 = 일 흐름 지수
assert.match(wc, /function careerFav\(B, r, topic\)/); assert.match(wc, /r = careerFav\(B, r, topic\);/);
// ④ 08장 첫 문장 = 이직운 그래프 1위, 가장 무거운 해 = 08·12·14장 같은 계산, 문장에 지수 이름
assert.match(rf, /timeline_career_08:\['move','year'/);
assert.equal((ln.match(/일 흐름 순위로 보면/g) || []).length, 4);
assert.match(ln, /shCar\.slice\(\)\.reverse\(\)\.filter\(function \(r\) \{ return rankPos\(shCar, r\.y\) >= 4 && gradeK\('career', r\.v\) === 'care'/);
assert.match(te, /topic === 'career' && rk && rk\.length/);
// ⑤ 직장형↔사업형 저울 = 업무 환경(조직/독립) 값, 기울면 '균형형' 단정 문장 뺌
assert.match(fb, /function orgOf\(ch\)/); assert.match(fb, /vsLean\(H\.sd, part\.set, H\.ch\)/);
assert.match(rdp, /m:\/오갈 수 있는 균형형이에요\//);
// ⑥ 쉬운 말: 연주 영상·통관 대행은 그대로, 한 글자 뜻 '재성(몫)' 도 뜻만
globalThis.window = globalThis; require(path.join(root, 'report/plain-terms.js')); const P = globalThis.MantraPlainTerms;
assert.equal(P.text('공연·레슨·연주 영상'), '공연·레슨·연주 영상');
assert.equal(P.text('관세사·통관 대행'), '관세사·통관 대행');
assert.equal(P.text('비겁(동료·경쟁자)이 재성(몫)을 나눠 가지는 모양'), '동료·경쟁자가 몫을 나눠 가지는 모양');
assert.ok(!/관인상생\(官印相生\) 흐름/.test(rd('report/v2/flow-chapters.js')));
assert.ok(!/기운\)은 /.test(rd('region-reading-data.js')), '지역 이름 뒤 조사');
console.log('career-consistency-sim ok: 직업 한 출처·14장 띠·04/08 바람·무거운 해·저울·쉬운 말');
