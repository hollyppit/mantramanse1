// 쌍둥이 시주간명법(twin-hour.js) 검증:  node tests/twin-hour-sim.cjs
//  기준: 이흥신·김만태(2021) 1182~1187쪽, 장윤영(2024) 657~661쪽의 배치와 사례 6건. 원국·대운을 바꾸지 않는지도 본다.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'twin-hour.js', 'twin-hour-view.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const M = ctx.Manse, TH = ctx.MantraTwinHour, V = ctx.MantraTwinHourView;
const J = x => JSON.parse(JSON.stringify(x));
const gz = t => ({ s: M.STEM.indexOf(t[0]), b: M.BR.indexOf(t[1]) });
const chart = (y, m, d, h, gender) => ({ gender, pillars: { year: gz(y), month: gz(m), day: gz(d), hour: gz(h) }, daeun: { list: [] } });

// 1) 논문 사례 6건: [원국, 첫째 (글자, 일간 기준 십성), 둘째 (글자, 십성)]
const CASES = [
  [chart('癸巳', '辛酉', '乙亥', '丁亥', 'F'), '丁', '식신', '亥', '정인'],
  [chart('己酉', '癸酉', '丙申', '乙未', 'F'), '乙', '정인', '未', '상관'],
  [chart('癸巳', '乙丑', '己丑', '癸酉', 'M'), '癸', '편재', '酉', '식신'],
  [chart('乙丑', '甲申', '丙午', '乙未', 'F'), '乙', '정인', '未', '상관'],
  [chart('戊午', '丁巳', '丙申', '丙申', 'M'), '丙', '비견', '申', '편재'],
  [chart('甲子', '癸酉', '癸丑', '壬子', 'F'), '壬', '겁재', '子', '비견'],
];
CASES.forEach(([ch, c1, t1, c2, t2], i) => {
  const a = TH.twin(M, ch, 1), b = TH.twin(M, ch, 2), tag = '사례 ' + (i + 1);
  assert.deepEqual([a.glyph.char, a.tg, b.glyph.char, b.tg], [c1, t1, c2, t2], tag);
});

// 2) 적용 글자를 '나'로 놓은 육친 — 사례에 적힌 배우자·용 관계
const groupOf = (r, label) => r.positions.find(x => x.label === label).group;
assert.equal(groupOf(TH.twin(M, CASES[1][0], 1), '일지'), '관성', '사례2 언니 乙에게 일지 申 = 남편');
assert.equal(groupOf(TH.twin(M, CASES[1][0], 2), '시간'), '관성', '사례2 동생 未에게 시간 乙 = 남편');
assert.equal(groupOf(TH.twin(M, CASES[2][0], 2), '월간'), '재성', '사례3 동생 酉에게 월간 乙 = 아내');
assert.equal(groupOf(TH.twin(M, CASES[2][0], 1), '년지'), '재성', '사례3 형 癸에게 년지 巳 = 아내');
assert.equal(groupOf(TH.twin(M, CASES[3][0], 2), '월간'), '관성', '사례4 동생 未에게 월간 甲 = 배우자');
assert.equal(groupOf(TH.twin(M, CASES[3][0], 1), '일간'), '식상', '사례4 언니 乙에게 일간 丙 = 상관');
assert.equal(TH.twin(M, CASES[2][0], 1).topics.spouseGroup, '재성');
assert.equal(TH.twin(M, CASES[0][0], 1).topics.spouseGroup, '관성');
assert.ok(!TH.twin(M, CASES[0][0], 1).positions.some(x => x.label === '시간'), '주체 자신의 자리는 제외');

// 3) 순서별 배치와 지장간 예외 — 12시지 전부
for (let b = 0; b < 12; b++) {
  const ch = chart('甲子', '丙寅', '甲子', '甲' + M.BR[b], 'M'), hid = M.HIDDEN[b].map(x => M.STEM[x[0]]);
  assert.equal(TH.twin(M, ch, 3).glyph.char, hid[0], M.BR[b] + ' 여기');
  assert.equal(TH.twin(M, ch, 5).glyph.char, hid[hid.length - 1], M.BR[b] + ' 본기');
  assert.equal(TH.twin(M, ch, 5).tg, TH.twin(M, ch, 2).tg, M.BR[b] + ' 시지 = 본기 환산');
  const four = TH.twin(M, ch, 4);
  if (hid.length === 3) assert.equal(four.glyph.char, hid[1], M.BR[b] + ' 중기');
  else { assert.equal(four.ok, false); assert.equal(four.todo, true); assert.match(four.reason, /TODO/); assert.ok('子卯酉'.includes(M.BR[b]), '2개짜리는 子卯酉'); }
}
assert.equal(TH.twin(M, { gender: 'M', pillars: { year: gz('甲子'), month: gz('丙寅'), day: gz('甲子'), hour: null } }, 1).ok, false, '시간 모름');
assert.equal(TH.twin(M, CASES[0][0], 6).ok, false);

// 4) 대운: 첫째 운간·둘째 운지, 셋째 이후 TODO. 사례6 언니 壬에게 辛·庚 운간 = 인성
const six = CASES[5][0]; six.daeun.list = [gz('辛未'), gz('庚午')].map((x, i) => ({ ...x, startAge: 13 + i * 10, startYear: 1997 + i * 10, startMs: i }));
const d1 = TH.twin(M, six, 1).daeun, d2 = TH.twin(M, six, 2).daeun;
assert.deepEqual(J(d1.map(x => [x.twin.part, x.twin.char, x.twin.tg])), [['운간', '辛', '정인'], ['운간', '庚', '편인']]);
assert.deepEqual(J(d2.map(x => [x.twin.part, x.twin.char, x.twin.tg])), [['운지', '未', '편관'], ['운지', '午', '편재']]);
assert.ok(TH.twin(M, six, 3).daeun.every(x => x.twin === null), '셋째 대운은 근거 없음');

// 5) 실제 계산 결과를 바꾸지 않는다(원국·대운 그대로) + 화면이 순서·성별마다 그려진다
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const [y, mo, d, h, gender] of [[1994, 7, 24, 9, 'M'], [2002, 12, 29, 23, 'F'], [1988, 6, 15, 18, 'F'], [1975, 1, 5, 0, 'M']]) {
  const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 30, gender, calendar: 'solar' });
  const before = JSON.stringify(ch);
  for (let n = 1; n <= 5; n++) {
    const out = V.html(M, ch, { order: n, esc, jobs: ['편집자'] });
    assert.ok(out.includes('쌍둥이 시주간명법') && out.includes('근거와 적용 범위'));
    assert.ok(!/undefined|NaN|\[object/.test(out), `${y} ${n} 화면 값`);
    const r = TH.twin(M, ch, n);
    if (r.ok) assert.deepEqual(J(r.daeun.map(x => x.gz)), J(ch.daeun.list.map(x => M.gzName(x))), '대운 간지 동일');
  }
  TH.general(M, ch);
  assert.equal(JSON.stringify(ch), before, '원국·대운 불변');
}
const noHour = M.compute({ year: 1990, month: 3, day: 3, hour: null, gender: 'F', calendar: 'solar' });
assert.ok(V.html(M, noHour, { order: 1, esc }).includes('태어난 시간을 몰라'));
// 6) 시지지장간 간명법 — [D] 사례 31건의 첫째·둘째 적용 글자(년월일시, 첫째, 둘째). 사례23 시주는 본문 해석에 맞는 壬辰
const D = ('癸巳辛酉乙亥丁亥戊甲 己酉癸酉丙申乙未丁乙 癸巳乙丑己丑癸酉庚辛 乙巳戊子己亥壬申戊壬 甲寅丁卯己巳庚午丙己 甲午丁丑丙申辛卯甲乙 壬寅丙午丙子乙未丁乙 壬子己酉壬子戊申戊壬 '
  + '戊辰甲寅乙卯戊子壬癸 甲午乙亥庚寅己卯甲乙 甲寅甲戌辛卯戊子壬癸 壬辰壬子甲寅癸酉庚辛 乙巳壬午乙未丙戌辛丁 壬戌壬子壬午乙巳戊庚 庚寅丁亥乙卯壬午丙己 甲申辛未乙卯癸酉庚辛 '
  + '丁酉辛亥癸丑甲寅戊丙 壬子壬子丙子庚寅戊丙 甲寅丙子壬子庚子壬癸 丙辰戊戌癸丑己未丁乙 癸亥庚申丁亥乙巳戊庚 甲寅甲戌甲辰庚午丙己 乙巳甲申丙辰壬辰乙癸 丙午辛丑己丑壬申戊壬 '
  + '己未壬申丁未辛亥戊甲 丙辰辛丑丁亥甲辰乙癸 丁未癸丑壬寅癸卯甲乙 甲子癸酉癸丑壬子壬癸 戊午丁巳丙申丙申戊壬 乙丑甲申丙午乙未丁乙 乙丑己丑戊辰壬戌辛丁').split(' ');
assert.equal(D.length, 31);
D.forEach((s, i) => {
  const ch = chart(s.slice(0, 2), s.slice(2, 4), s.slice(4, 6), s.slice(6, 8), 'F');
  assert.deepEqual([TH.jijang(M, ch, 1).char, TH.jijang(M, ch, 2).char], [s[8], s[9]], '[D] 사례 ' + (i + 1));
});
assert.equal(TH.jijang(M, CASES[1][0], 1).gyeok, '양인격', '[D] 사례2 언니');
assert.equal(TH.jijang(M, CASES[0][0], 2).gyeok, '겁재격', '[D] 사례1 동생');
for (let b = 0; b < 12; b++) {
  const ch = chart('甲子', '丙寅', '甲子', '甲' + M.BR[b], 'M'), third = TH.jijang(M, ch, 3);
  if (M.HIDDEN[b].length === 3) assert.equal(third.layer, '정기'); else { assert.equal(third.ok, false); assert.equal(third.todo, true); }
  assert.equal(TH.jijang(M, ch, 4).ok, false);
  for (let n = 1; n <= 5; n++) { const out = V.html(M, ch, { order: n, method: 'jj', esc }); assert.ok(out.includes('두 간명법의 적용 글자') && !/undefined|NaN|\[object/.test(out)); }
}
// 7) 쌍둥이 간 궁합 — 丁亥시(일간 乙) 첫째 丁, 둘째 亥(壬): 丁壬 합, 수극화
const pr = TH.pair(M, CASES[0][0], 1, 2);
assert.deepEqual([pr.otherToMe, pr.meToOther, pr.bond], ['정관', '정재', '천간합']);
assert.match(pr.elRel, /상대 수.*극함/);
assert.equal(TH.pair(M, CASES[0][0], 1, 1).ok, false);
for (const [me, other] of [[1, 2], [2, 5], [5, 1]]) { const out = V.pairHtml(M, CASES[0][0], { me, other, esc }); assert.ok(out.includes('쌍둥이 간 궁합') && !/undefined|NaN|\[object/.test(out)); }
console.log('twin-hour-sim PASS: 논문 사례 6건·12시지 배치·대운 운간/운지·원국 불변');
