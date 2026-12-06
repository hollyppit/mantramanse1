// 읽는 책 단위 그림 배정(2026-12-07 "미래 배우자·재물 그릇 장에 패널 그림이 안 나와") 검증: node tests/panel-book-sim.cjs
//   리포트 전체 64장으로 나누면 종합풀이 장이 다른 주제 책에 그림을 뺏긴다 → 화면은 지금 읽는 책의 장만 배정하고, 한 번만 기록(fact-once)도 책마다 따로
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'); global.window = globalThis;
for (const f of ['engine.js', 'report/v2/saju-data.js', 'report/v2/reading-catalog.js', 'report/v2/reading-media.js', 'report/v2/fact-once.js', 'report/v2/deep.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const R = globalThis.ReportV2, M = globalThis.Manse, RM = R.ReadingMedia;
const EL = ['wood', 'fire', 'earth', 'metal', 'water'], THEMES = ['identity', 'talent', 'career', 'wealth', 'love', 'relationship', 'family', 'shadow', 'daewoon', 'remedy', 'children', 'marriage', 'sewoon', 'monthly', 'action'];
const SLOTS = []; for (const t of ['self', 'wealth', 'career', 'love']) for (const p of ['daily', 'conflict', 'practice']) SLOTS.push(t + '_' + p);
const TAG = { self: 'identity', wealth: 'wealth', career: 'career', love: 'relationship' }, pool = [];
for (const el of EL) {
  for (const g of ['M', 'F']) {
    THEMES.forEach(t => pool.push({ id: `panel-${el}-${t}-${g}`, type: 'image', url: `/c/${el}-${t}-${g}.webp`, posterUrl: `/c/${el}-${t}-${g}.webp`, enabled: true, tagsApproved: true, elementTags: [el], themeTags: [t], tags: [el, t] }));
    SLOTS.forEach(s => pool.push({ id: `panel-${el}-${s}-${g}`, type: 'image', url: `/c/${el}-${s}-${g}.webp`, posterUrl: `/c/${el}-${s}-${g}.webp`, enabled: true, tagsApproved: true, phase: s.split('_')[1], paragraphRole: s.split('_')[1], elementTags: [el], themeTags: [TAG[s.split('_')[0]]], tags: [el, TAG[s.split('_')[0]]] }));
  }
  THEMES.concat(['self_seal', 'wealth_seal', 'career_seal', 'love_seal']).forEach(t => pool.push({ id: `panelbg-${el}-${t}`, type: 'background', url: `/bg/${el}-${t}.webp`, posterUrl: `/bg/${el}-${t}.webp`, enabled: true, tagsApproved: true, elementTags: [el], themeTags: [t.replace('_seal', '')], visualRole: ['background'] }));
}
const chapters = (globalThis.MantraEditorial.defaults().chapters || []).filter(c => c.state !== 'archived' && /^timeline_/.test(c.id)).sort((a, b) => (a.order || 0) - (b.order || 0)).map(c => ({ id: c.id, editorialContractId: c.id, editorialTopicId: c.topicId, title: c.title }));
const selfCh = chapters.filter(c => /^timeline_self_/.test(c.id));
let whole = 0, book = 0;
for (const [y, mo, d, h, g] of [[1992, 5, 13, 0, 'M'], [1992, 6, 23, 7, 'M'], [1985, 11, 2, 14, 'F'], [1970, 3, 9, 7, 'M'], [2001, 8, 30, 22, 'F'], [1960, 1, 15, 3, 'F']]) {
  const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }), sd = R.SajuData.build(ch, { now: Date.UTC(2026, 11, 7) });
  const all = RM.planReport(pool, chapters, sd, 3), mine = RM.planReport(pool, selfCh, sd, 3);
  whole += selfCh.filter(c => (all[c.id] || []).length).length; book += selfCh.filter(c => (mine[c.id] || []).length).length;
  for (const id of ['timeline_self_29', 'timeline_self_31']) assert.ok((mine[id] || []).length, y + ' ' + id + ' 책 단위 배정에 그림 없음');
  const seen = new Set(); Object.values(mine).flat().forEach(m => { const k = RM.identity(m); assert.ok(!seen.has(k), '책 안 반복 ' + k); seen.add(k); });
}
assert.ok(book >= whole, '책 단위 배정이 종합풀이 장 그림을 줄이면 안 됨: ' + whole + ' → ' + book);
// 한 번만 기록(fact-once)은 책마다 따로: 다른 책이 먼저 보여 준 그림이라도 이 책에서는 처음이면 보인다
const FO = R.FactOnce, sd0 = { dayMaster: { stem: '경' }, strength: { band: 'mid' }, nowYear: 2026 };
FO.reset(); FO.setScope('w3'); assert.equal(FO.own(sd0, 'img:/a.webp', 'timeline_love_07'), true);
FO.setScope('w1'); assert.equal(FO.own(sd0, 'img:/a.webp', 'timeline_self_29'), true, '다른 책 기록이 이 책 그림을 막음');
assert.equal(FO.own(sd0, 'img:/a.webp', 'timeline_self_31'), false, '같은 책 안에서는 한 번만');
// 2026-12-07 "재물운 심화 1장에도 패널 그림 안 나옴": 종합풀이 self_31 재물 그릇 블록이 먼저 쓴 재물 그릇 그림이 w2 wealth_01 패널을 가렸다
FO.reset(); FO.setScope('w1'); assert.equal(FO.own(sd0, 'img:/bowl.webp', 'timeline_self_31'), true);
FO.setScope('w2'); assert.equal(FO.own(sd0, 'img:/bowl.webp', 'timeline_wealth_01'), true, '종합풀이 재물 그릇 그림이 재물운 심화 1장 패널을 막음');
FO.setScope(''); FO.reset();
const vw = fs.readFileSync(path.join(root, 'report/v2/viewer.js'), 'utf8');
assert.match(vw, /function readerChapters\(\)/); assert.match(vw, /chs=readerChapters\(\)/); assert.match(vw, /R\.FactOnce\.setScope\(S\.readerWorld\)/);
console.log('PASS panel-book-sim: 종합풀이 그림 있는 장 ' + whole + ' → ' + book + '(사주 6명 합), 미래 배우자·재물 그릇 장 그림, 책 안 반복 0, 한 번만 기록 책마다');
