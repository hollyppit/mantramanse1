// 출생 시각 12간지 시(時)로 고르기(2026-12-07) 검증: node tests/time-branch-sim.cjs
//   1) 화면(hub-onboard.js)과 같은 방식으로 '그날 정오의 보정 폭'을 구해 시(時)별 실제 시계 범위를 만들고,
//      각 범위의 가운데 시각(고르면 입력되는 시각)을 계산 엔진에 넣으면 정말 그 시(時)의 시주가 나온다 — 서울·부산·서머타임(1988)·옛날(1950)
//   2) 범위 경계 바로 안쪽(시작·끝 1분)도 같은 시(時)
//   3) 화면 코드·CSS 연결(입력 방식 토글·판·깃발 번호·나/10년/1년/1달 깃발)
const assert = require('assert/strict');
const fs = require('fs'), path = require('path');
require('../engine.js');
const M = globalThis.Manse, BR = '子丑寅卯辰巳午未申酉戌亥';
const shiftOf = inp => { const ch = M.compute({ ...inp, hour: 12, minute: 0 }); const t = new Date(ch.localSolarMs); let s = t.getUTCHours() * 60 + t.getUTCMinutes() - 720; return s > 720 ? s - 1440 : s < -720 ? s + 1440 : s; };
const segs = sh => { const out = []; for (let b = 0; b < 12; b++) { const st = ((b * 120 - 60 - sh) % 1440 + 1440) % 1440, en = st + 120; if (en <= 1440) out.push({ b, s: st, e: en }); else if (b === 0) { out.push({ b: 0, s: 0, e: en - 1440 }); out.push({ b: 0, s: st, e: 1440 }); } else out.push({ b, s: st, e: 1440 }); } return out; };
const hourBr = (inp, m) => { const ch = M.compute({ ...inp, hour: Math.floor(m / 60), minute: m % 60 }); const h = ch.pillars.hour; return (h && (h.hanja || h.name || '')).slice(-1) || (h && BR[h.b]); };
const cases = [
  { year: 1994, month: 7, day: 24, calendar: 'solar', gender: 'F' },
  { year: 1988, month: 7, day: 1, calendar: 'solar', gender: 'M' },             // 서머타임
  { year: 1950, month: 3, day: 5, calendar: 'solar', gender: 'M' },
  { year: 2001, month: 12, day: 31, calendar: 'solar', gender: 'F', lon: 129.08 } // 부산 경도
];
let n = 0;
for (const c of cases) {
  const sh = shiftOf(c), ss = segs(sh);
  assert.ok(ss.length >= 12 && ss.length <= 13, '구간 수');
  for (const g of ss) {
    const want = BR[g.b];
    for (const m of [Math.floor((g.s + g.e) / 2), g.s + 1, g.e - 2]) {
      const got = hourBr(c, m);
      assert.equal(got, want, `${c.year}-${c.month}-${c.day} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} → ${got}, 기대 ${want} (보정 ${sh}분)`);
      n++;
    }
  }
}
const sDst = shiftOf(cases[1]), sStd = shiftOf(cases[0]);
assert.ok(sDst - sStd <= -55 && sDst - sStd >= -65, '서머타임 날은 시계 범위가 한 시간 늦어짐: ' + sStd + ' / ' + sDst);

const js = fs.readFileSync(path.join(__dirname, '../report/hub/hub-onboard.js'), 'utf8');
for (const k of ['function brShiftOf(', 'function brSegs(', 'function brAt(', "name=\"tby\" value=\"branch\"", 'id="fBranch"', 'id="fBrNow"', '실제 시계'])
  assert.ok(js.includes(k), '입력 폼 코드: ' + k);
const oc = fs.readFileSync(path.join(__dirname, '../report/hub/onboard.css'), 'utf8'), tc = fs.readFileSync(path.join(__dirname, '../report/hub/timeline.css'), 'utf8');
assert.match(oc, /\.obx-h b\{[^}]*clip-path:polygon\(/, '번호 깃발 모양');
assert.match(oc, /\.obx-h b::before\{[^}]*#C40000/, '번호 깃발 붉은 칠');
assert.match(oc, /#fClock\[hidden\]/, '12간지 모드에서 시계 입력 숨김');
assert.match(tc, /\.tq-unit-k\{[^}]*display: inline-block[^}]*clip-path: polygon\(/, '나·10년·1년·1달 깃발 모양');
assert.match(tc, /\.tq-unit-k::before\{[^}]*background: var\(--u\)/, '깃발 칠은 단위 색');
const story = fs.readFileSync(path.join(__dirname, '../report/story/story.js'), 'utf8'), hub = fs.readFileSync(path.join(__dirname, '../report/hub/index.html'), 'utf8');
const HV = (story.match(/HV = '\?v=([^']+)'/) || [])[1];
assert.ok(HV && hub.includes('timeline.css?v=' + HV) && hub.includes('hub-timeline.js?v=' + HV), '허브 캐시 꼬리표');
console.log('time-branch-sim ok: ' + cases.length + '개 날짜 × 시(時) 구간 ' + n + '곳이 엔진 시주와 일치, 서머타임 이동, 화면·CSS 연결');
