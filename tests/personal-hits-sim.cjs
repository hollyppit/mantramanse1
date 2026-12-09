// '지나온 해로 맞춰 보기'(report/v2/personal-hits.js) 검사 — 2026-12-09
//  사람 여러 명 × 주제별 장: 문장 반복 없음, 지난 해만, 주제별 최소 나이, 40세 이상 인연은 가까운 관계 문장, 금지어·% 없음, 주제당 상자 수 한도
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'); global.window = global;
for (const f of ['engine.js', 'luck-grade.js', 'report/v2/saju-data.js', 'report/v2/personal-hits.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const P = global.ReportV2.PersonalHits, M = global.Manse;
const BAN = /반드시|무조건|확정|100%|틀림없|사망|죽는|죽음|보장|대박|이혼한다|파산한다|결혼한다|%/;
const topics = { self: ['timeline_self_01', 'timeline_self_02', 'timeline_self_03'], wealth: ['timeline_wealth_01', 'timeline_wealth_02', 'timeline_wealth_03', 'timeline_wealth_04'], career: ['timeline_career_01', 'timeline_career_02', 'timeline_career_03', 'timeline_career_04'], love: ['timeline_love_01', 'timeline_love_02', 'timeline_love_03', 'timeline_love_04'], health: ['timeline_health_01', 'timeline_health_02'] };
const MAX = { self: 2, wealth: 3, career: 3, love: 3, health: 1 }, MIN = { self: 18, wealth: 20, career: 20, love: 19, health: 18 };
let n = 0, people = 0, withHit = 0;
for (let i = 0; i < 80; i++) {
  const y = 1950 + (i * 7) % 60, m = 1 + (i * 5) % 12, d = 1 + (i * 11) % 28, h = (i * 3) % 24, g = i % 2 ? 'M' : 'F';
  const ch = M.compute({ year: y, month: m, day: d, hour: h, minute: 0, calendar: 'solar', gender: g, city: '서울' }); if (!ch) continue;
  const sd = global.ReportV2.SajuData.build(ch, { now: Date.UTC(2026, 11, 9) }); people++;
  const seen = new Set(); let any = false;
  for (const [tp, ids] of Object.entries(topics)) {
    let k = 0;
    for (const id of ids) {
      const x = P.forChapter({ editorialTopicId: tp, id }, { M, ch, sd }); if (!x) continue; k++; n++; any = true;
      assert(x.year < 2026, '지난 해만: ' + x.year);
      assert(x.year - y >= MIN[tp], tp + ' 최소 나이: ' + (x.year - y));
      for (const s of (x.head + ' ' + x.next).split(/(?<=[.?!])\s+/)) { if (!s) continue; const key = s.replace(/^\d{4}년, [^때]+ 때(는)? /, ''); assert(!seen.has(key), '같은 문장 반복: ' + s); seen.add(key); }
      assert(!BAN.test(x.head + x.next), '금지어: ' + x.head);
      if (tp === 'love' && x.year - y >= 40) assert(!/연애/.test(x.head), '40세 이상 인연에 연애 장면: ' + x.head);
      const again = P.forChapter({ editorialTopicId: tp, id }, { M, ch, sd }); assert.strictEqual(again, x, '같은 장은 같은 결과');
      const html = P.html({ editorialTopicId: tp, id }, { M, ch, sd }); assert(/ph-hit/.test(html) && html.indexOf('<b>' + x.when + '</b>') > 0, '상자 html');
    }
    assert(k <= MAX[tp], tp + ' 상자 수 한도 ' + k);
  }
  if (any) withHit++;
}
assert(people >= 70 && withHit >= people * 0.9, '대부분 사람에게 적중 문장: ' + withHit + '/' + people);
assert.strictEqual(P.ageKo(20), '스무 살'); assert.strictEqual(P.ageKo(31), '서른한 살'); assert.strictEqual(P.ageKo(10), '열 살');
console.log('personal-hits-sim 통과: 사람 ' + people + '명 · 적중 상자 ' + n + '개 · 상자 있는 사람 ' + withHit);
