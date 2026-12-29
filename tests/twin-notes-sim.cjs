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
// 순서가 달라도 같은 십성이면 '다르다'고 쓰지 않는다
const TH = c.MantraTwinHour, seen = { alike: 0, mixed: 0, diff: 0 };
for (let i = 0; i < 400; i++) for (let n = 1; n <= 5; n++) {
  const ch = M.compute({ year: 1960 + i % 60, month: 1 + i % 12, day: 1 + (i * 7) % 28, hour: (i * 5) % 24, minute: 30, gender: i % 2 ? 'F' : 'M', calendar: 'solar', twin: n });
  const me = TH.twin(M, ch, n); if (!me.ok) continue;
  const os = (n === 1 ? [2] : [1, 2, 3, 4].slice(0, n - 1)).map(k => TH.twin(M, ch, k)).filter(o => o.ok); if (!os.length) continue;
  const N = TN.notes(M, TH, ch, n), all = Object.values(N).map(x => x.title + ' ' + x.paragraphs.join(' ')).join(' ');
  const same = os.filter(o => o.tg === me.tg).length, kind = same === os.length ? 'alike' : same ? 'mixed' : 'diff'; seen[kind]++;
  assert.equal(/다를 수 있다|쌍둥이라도|다른 점 /.test(all.replace(/실제로 다른 점은/, '')), kind !== 'alike', all);
  assert.equal(N.love.title, kind === 'alike' ? '쌍둥이라서 닮은 점' : '쌍둥이라서 다른 점');
  assert.ok(!/undefined|NaN|\[object|%/.test(all));
}
assert.ok(seen.alike && seen.mixed && seen.diff, JSON.stringify(seen));
console.log('twin-notes-sim PASS', JSON.stringify(seen));
