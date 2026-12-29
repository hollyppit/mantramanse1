// 쌍둥이 참고 문단: 고른 사람만, 장 수 그대로, 주제별 첫 장에만, 쉬운 말
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const c = { console }; c.window = c; vm.createContext(c);
for (const f of ['engine.js', 'twin-hour.js', 'report/v2/twin-notes.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), c);
const M = c.Manse, TN = c.ReportV2.TwinNotes;
const inp = { year: 1990, month: 3, day: 15, hour: 14, minute: 30, gender: 'F', calendar: 'solar' };
const rep = { chapters: ['self', 'self', 'career', 'wealth', 'love'].map((t, i) => ({ id: 'c' + i, editorialTopicId: t, readingCore: {} })) };
assert.equal(TN.add(rep, M, M.compute(inp)), rep);
for (let n = 1; n <= 5; n++) for (const hour of [1, 14, 23, null]) {
  const out = TN.add(rep, M, M.compute({ ...inp, hour, twin: n }));
  assert.equal(out.chapters.length, 5);
  assert.ok(out.chapters[0].twinNote && !out.chapters[1].twinNote);
  for (const ch of out.chapters) if (ch.twinNote) { const text = ch.twinNote.paragraphs.join(' '); assert.ok(!/undefined|NaN|\[object|%/.test(text), text); }
}
assert.ok(!rep.chapters.some(x => x.twinNote));
// 형제·자매와 같은 결은 같은 말을 늘어놓지 않는다(둘째·다섯째는 늘 같다)
const five = TN.add(rep, M, M.compute({ ...inp, twin: 5 })).chapters[0].twinNote.paragraphs.join(' ');
assert.match(five, /둘째는 이 방법으로는 나와 같은 쪽/);
console.log('twin-notes-sim PASS');
