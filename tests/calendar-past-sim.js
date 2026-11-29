// 1900년 이전 역법(2026-11-29, 지원 범위 1000~2100년) 검증:  node tests/calendar-past-sim.js
//  · 음력 1000~1899: 매일 양력↔음력 왕복·연속(율리우스력 구간 포함) · 1899→1900 이음매
//  · 1582-10-15 이전 양력 = 율리우스력: 1582-10-04 다음 날이 10-15, 10-05~14 없음, 1500-02-29 있음, 1700-02-29 없음
//  · 알려진 날짜: 세종 탄신(1397 음 4.10 = 율리우스 5.7 = 그레고리 연장 5.15, 스승의 날), 이순신 탄신(1545 음 3.8 = 율리우스 4.18 = 그레고리 연장 4.28, 충무공 탄신일)
//    → 한국 기념일은 그레고리력 연장 날짜를 쓴다(천문연 변환기·서양 기록은 율리우스력)
//  · compute: 1000년·1200년(음력)·1582 경계 일주 연속 · 999년 거절 · 1900년 이후 결과는 기존과 같음(engine-baseline-sim 별도)
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'), { filename: 'engine.js' });
const M = Manse, J = x => JSON.stringify(x);
assert.equal(M.MIN_Y, 1000); assert.equal(M.MAX_Y, 2100);

// 율리우스력 경계
assert.equal(M.jdnFromCivil(1582, 10, 4) + 1, M.jdnFromCivil(1582, 10, 15), '1582-10-04 다음 날 = 10-15');
assert.equal(M.jdnFromCivil(1582, 10, 15), 2299161);
assert.deepEqual(M.civilFromJdn(2299160), [1582, 10, 4]); assert.deepEqual(M.civilFromJdn(2299161), [1582, 10, 15]);
assert.ok(M.isJulianDate(1582, 10, 4) && !M.isJulianDate(1582, 10, 15));
assert.throws(() => M.solarToLunar(1582, 10, 10), /존재하지 않는/);
assert.ok(M.solarToLunar(1500, 2, 29), '율리우스력 1500-02-29 있음');
assert.throws(() => M.solarToLunar(1700, 2, 29), /존재하지 않는/);

// 알려진 날짜(율리우스력)
assert.deepEqual(M.lunarToSolar(1397, 4, 10, false), [1397, 5, 7], '세종 탄신(율리우스)'); assert.deepEqual(M.civilToGreg(1397, 5, 7), [1397, 5, 15], '세종 탄신 = 스승의 날 5.15');
assert.deepEqual(M.lunarToSolar(1545, 3, 8, false), [1545, 4, 18], '이순신 탄신(율리우스)'); assert.deepEqual(M.civilToGreg(1545, 4, 18), [1545, 4, 28], '이순신 탄신 = 충무공 탄신일 4.28');
assert.equal(J(M.solarToLunar(1545, 4, 18)), J({ y: 1545, m: 3, d: 8, leap: false }));

// 음력 1000~1899 매일 왕복·연속
let n = 0, prev = null;
const J0 = M.jdnFromCivil(1000, 3, 1), J1 = M.jdnFromCivil(1900, 3, 1);
for (let j = J0; j < J1; j++) {
  const [y, m, d] = M.civilFromJdn(j), l = M.solarToLunar(y, m, d);
  assert.ok(l, '음력 없음 ' + [y, m, d]);
  assert.deepEqual(M.lunarToSolar(l.y, l.m, l.d, l.leap), [y, m, d], '왕복 ' + [y, m, d]);
  if (prev) { const ok = (l.d === prev.d + 1 && l.m === prev.m && l.leap === prev.leap) || (l.d === 1 && (prev.d === 29 || prev.d === 30)); assert.ok(ok, '연속 ' + [y, m, d] + ' ' + J(prev) + '→' + J(l)); }
  prev = l; n++;
}
// 설날은 늘 양력 1월 하순~2월 하순(율리우스력 구간은 그만큼 앞당겨짐 — 그레고리 연장 날짜로 확인)
for (let y = 1000; y < 1900; y++) { const [a, b, c] = M.civilToGreg(...M.lunarToSolar(y, 1, 1, false)), k = b * 100 + c; assert.ok(k >= 119 && k <= 223, y + ' 설날 ' + [a, b, c]); }

// compute
const base = { month: 6, day: 15, hour: 12, minute: 0, gender: 'M', city: '서울', lon: 126.98 };
const c1 = M.compute({ ...base, year: 1000, calendar: 'solar' }); assert.ok(c1.pillars.day && c1.solar.julian, '1000년 계산');
const c2 = M.compute({ year: 1200, month: 1, day: 1, hour: 9, minute: 0, gender: 'F', calendar: 'lunar' }); assert.ok(c2.pillars.year && c2.solar.julian);
assert.throws(() => M.compute({ ...base, year: 999 }), /1000~2100/);
assert.throws(() => M.compute({ ...base, year: 1582, month: 10, day: 10 }), /달력 개정/);
const dA = M.compute({ ...base, year: 1582, month: 10, day: 4 }).pillars.day, dB = M.compute({ ...base, year: 1582, month: 10, day: 15 }).pillars.day;
assert.equal((dB.i - dA.i + 60) % 60, 1, '1582-10-04 → 10-15 일주 하루 차이');
const dC = M.compute({ ...base, year: 1899, month: 12, day: 31 }).pillars.day, dD = M.compute({ ...base, year: 1900, month: 1, day: 1 }).pillars.day;
assert.equal((dD.i - dC.i + 60) % 60, 1, '1899→1900 일주 연속');
// 대운이 1900년 이전에서도 만들어지는지
assert.ok(c1.daeun && c1.daeun.list && c1.daeun.list.length >= 8, '1000년 대운');
assert.ok(M.seunRange(c1, 1001, 1010).length === 10, '1000년대 세운');
// 옛 양력 기준 선택(oldSolar: 'greg' = 한국식, 2026-11-29): 같은 순간이면 같은 사주, 화면 날짜만 다름
const jl = M.compute({ ...base, year: 1545, month: 4, day: 18, calendar: 'solar' }), gr = M.compute({ ...base, year: 1545, month: 4, day: 28, calendar: 'solar', oldSolar: 'greg' });
assert.equal(J(jl.pillars), J(gr.pillars), '율리우스 4.18 = 한국식 4.28 같은 사주'); assert.ok(jl.solar.julian && gr.solar.greg && !gr.solar.julian);
assert.equal(J(gr.lunar), J({ y: 1545, m: 3, d: 8, leap: false }), '한국식 4.28 = 음력 3.8');
const lg = M.compute({ year: 1545, month: 3, day: 8, hour: 12, minute: 0, gender: 'M', calendar: 'lunar', oldSolar: 'greg' });
assert.deepEqual([lg.solar.y, lg.solar.m, lg.solar.d, !!lg.solar.greg], [1545, 4, 28, true], '음력 입력 + 한국식 = 화면 4.28');
assert.ok(M.compute({ ...base, year: 1582, month: 10, day: 10, oldSolar: 'greg' }).pillars.day, '한국식이면 1582-10-10도 있는 날짜');
assert.throws(() => M.compute({ ...base, year: 1500, month: 2, day: 29, oldSolar: 'greg' }), /존재하지 않는/, '한국식(그레고리) 1500-02-29 없음');
const n1 = M.compute({ ...base, year: 1990, month: 3, day: 15 }), n2 = M.compute({ ...base, year: 1990, month: 3, day: 15, oldSolar: 'greg' });
assert.equal(J(n1.pillars), J(n2.pillars)); assert.ok(!n2.solar.greg && !n2.solar.julian, '1582 이후는 선택과 무관');
console.log('calendar-past-sim 통과: 음력', n, '일 왕복·연속, 율리우스력 경계·알려진 탄신일·1000년 계산');
