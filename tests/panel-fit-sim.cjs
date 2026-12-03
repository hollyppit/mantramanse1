// 상세풀이 패널 그림이 장 주제와 맞는지·리포트 안에서 반복되지 않는지(2026-12-04)
// 운영 패널 구성과 같은 꼴(오행 5 × 성별 2 × 주제 그림 15 + 장면 그림 12, 배경 19)로 사주 12명 × 운영 64장을 배정해 본다.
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
assert.equal(chapters.length, 64, '운영 64장');
// 어울림 표에 모든 운영 장이 있어야 한다(새 장이 생기면 표에 그 장에 맞는 그림을 적는다)
const src = fs.readFileSync(path.join(root, 'report/v2/reading-media.js'), 'utf8'), FIT = vm.runInNewContext('(' + /var FIT=(\{[\s\S]*?\});\r?\n/.exec(src)[1] + ')');
chapters.forEach(c => assert.ok(Array.isArray(FIT[c.id]), c.id + ' 어울림 표 없음'));
Object.values(FIT).forEach(l => l.forEach(k => assert.ok(THEMES.includes(k) || SLOTS.includes(k), '없는 그림 종류: ' + k)));
const kind = id => (/^panel(?:bg)?-[a-z]+-([a-z_]+?)(?:-[MF])?$/.exec(id) || [])[1];
const BIRTHS = [[1992, 6, 23, 7, 'M'], [1985, 11, 2, 14, 'F'], [1970, 3, 9, 7, 'M'], [2001, 8, 30, 22, 'F'], [1960, 1, 15, 3, 'F'], [1997, 4, 4, 9, 'M'], [1978, 12, 12, 18, 'F'], [1988, 7, 7, 11, 'M'], [1995, 2, 19, 0, 'F'], [1965, 9, 28, 16, 'M'], [2008, 5, 5, 5, 'F'], [1982, 10, 10, 20, 'M']];
let total = 0, rank0 = 0;
for (const [y, mo, d, h, g] of BIRTHS) {
  const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }), sd = R.SajuData.build(ch, { now: Date.UTC(2026, 11, 4) });
  const plan = RM.planReport(pool, chapters, sd, 3), seen = new Map(), bgSeen = new Map();
  assert.deepEqual(RM.planReport(pool.slice().reverse(), chapters, sd, 3), plan, '결정성');
  let n = 0;
  for (const c of chapters) for (const m of plan[c.id] || []) {
    const k = RM.identity(m), fit = FIT[c.id], r = fit.indexOf(kind(m.id));
    assert.ok(!seen.has(k), `같은 그림 반복 ${k}: ${seen.get(k)} · ${c.id}`); seen.set(k, c.id);
    assert.ok(r >= 0, `${c.id}(${c.title})에 안 맞는 그림 ${m.id}`);
    if ((plan[c.id] || []).indexOf(m) > 0) assert.ok(r <= 1, `${c.id} 두 번째 그림은 1·2순위만: ${m.id}`);
    if (r === 0) rank0++;
    if (m.background) { const b = m.background.poster; assert.ok(!bgSeen.has(b), `같은 배경 반복 ${b}: ${bgSeen.get(b)} · ${c.id}`); bgSeen.set(b, c.id); }
    n++;
  }
  assert.ok(n >= 25, `그림이 너무 적게 배정됨 ${n}`); total += n;
  // 대표 장: 주제에 딱 맞는 그림
  const first = id => kind(((plan[id] || [])[0] || {}).id || '');
  assert.ok(['marriage', 'love'].includes(first('timeline_self_29')), '미래 배우자 장 ' + first('timeline_self_29'));
  assert.ok([first('timeline_self_34'), first('timeline_love_11')].includes('children'), '자식운 장에 아이 그림');
  assert.equal(first('timeline_love_10'), 'family', '가족운 장');
  assert.ok(!(plan.timeline_self_35 || []).length || first('timeline_self_35') === 'remedy', '건강 장은 쉬어 가기 그림만');
}
// 본문 속 작은 그림(배우자 얼굴·업종 그림 등)도 한 장 안·여러 장 사이 한 번만
{ const D = R.Deep, sd = R.SajuData.build(M.compute({ year: 1990, month: 3, day: 3, hour: 9, minute: 0, calendar: 'solar', leap: false, gender: 'M', city: '서울' }), { now: Date.UTC(2026, 11, 4) }), H = { sd, assets: { 'spouse:자:F': '/s1.webp', 'career:art': '/a.webp' } };
  R.FactOnce.reset();
  D.figBegin('timeline_self_28'); assert.ok(D.fig(H, 'spouse:자:F', 'spouse', '', 'dp-thumb').includes('/s1.webp')); assert.equal(D.fig(H, 'spouse:자:F', 'spouse', '', 'dp-thumb'), '', '한 장 안 두 번째는 뺀다'); D.figEnd();
  D.figBegin('timeline_love_05'); assert.equal(D.fig(H, 'spouse:자:F', 'spouse', '', 'dp-thumb'), '', '다른 장이 먼저 보여 준 그림은 뺀다'); assert.ok(D.fig(H, 'career:art', 'career', '', 'dp-thumb').includes('/a.webp')); D.figEnd();
  D.figBegin('timeline_self_28'); assert.ok(D.fig(H, 'spouse:자:F', 'spouse', '', 'dp-thumb').includes('/s1.webp'), '같은 장을 다시 그리면 그대로'); D.figEnd();
  assert.ok(D.fig(H, 'spouse:자:F', 'spouse', '', '').includes('/s1.webp'), '장 밖(예전 경로)은 그대로'); }
console.log(`PASS panel-fit-sim: 사주 ${BIRTHS.length}명 × ${chapters.length}장 · 그림 ${total}개 모두 장 어울림 표 안(1순위 ${rank0}개) · 그림·배경 반복 0 · 본문 작은 그림 한 번만`);
