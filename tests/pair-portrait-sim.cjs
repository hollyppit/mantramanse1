// '이상형과 실제로 맞는 사람'(report/v2/pair-portrait.js) 검사 — 2026-12-09
//  사람 80명: 끌림·맞음 둘 다 나옴, 끌림 1순위 일주의 궁합 순위 한 줄, 끌림 일주와 맞음 일주가 엔진 순위와 같음, 금지어·% 없음, 성별 단정 없음
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'); global.window = global;
for (const f of ['engine.js', 'luck-grade.js', 'report/v2/saju-data.js', 'report/v2/fate-blocks.js', 'report/v2/pair-portrait.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const P = global.ReportV2.PairPortrait, M = global.Manse;
const BAN = /반드시|무조건|확정|틀림없|보장|대박|%|남자|여자|남편|아내/;
let people = 0, verdict = { good: 0, mid: 0, bad: 0 }; const ideals = {}, matches = {};
for (let i = 0; i < 80; i++) {
  const y = 1950 + (i * 7) % 60, m = 1 + (i * 5) % 12, d = 1 + (i * 11) % 28, h = (i * 3) % 24, g = i % 2 ? 'M' : 'F';
  const ch = M.compute({ year: y, month: m, day: d, hour: h, minute: 0, calendar: 'solar', gender: g, city: '서울' }); if (!ch) continue;
  const sd = global.ReportV2.SajuData.build(ch, { now: Date.UTC(2026, 11, 9) }); people++;
  const x = P.build({ M, ch, sd }); assert(x, '데이터 없음 ' + i);
  assert(x.ideal && x.match && x.pull.length === 2 && x.fit.length === 2, '끌림·맞음 둘 다 ' + i);
  const cd = M.compatDayPillars(ch), ca = M.compatAttraction(ch, 'opposite');
  const topPull = ca.slice().sort((a, b) => b.attract.toThem.score - a.attract.toThem.score)[0].ganzhiK;
  assert.strictEqual(x.pull[0].k, topPull, '끌림 1순위 = 엔진 내가 끌림 1위');
  assert.strictEqual(x.fit[0].k, cd[0].ganzhiK, '맞음 1순위 = 엔진 궁합 1위');
  const rank = cd.findIndex(c => c.ganzhiK === topPull) + 1;
  assert(x.verdict.includes(topPull + '일') && x.verdict.includes(rank + '위'), '순위 한 줄: ' + x.verdict);
  verdict[rank <= 5 ? 'good' : rank <= 20 ? 'mid' : 'bad']++;
  const html = P.html({ M, ch, sd }); const txt = html.replace(/<[^>]+>/g, ' ');
  assert(/pp-pull/.test(html) && /pp-fit/.test(html), 'html 두 칸');
  assert(!BAN.test(txt), '금지어: ' + (txt.match(BAN) || [])[0]);
  ideals[sd.dominantGroup] = 1; matches[x.yong] = 1;
}
assert(people >= 75, '사람 수');
assert(Object.keys(ideals).length >= 4 && Object.keys(matches).length >= 4, '이상형·맞는 사람이 여러 갈래로 나뉨');
console.log('pair-portrait-sim OK —', people, '명, 끌림 1위의 궁합 순위', JSON.stringify(verdict), '이상형', Object.keys(ideals).join('·'), '/ 맞는 기운', Object.keys(matches).join('·'));
