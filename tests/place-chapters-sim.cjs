// 상세풀이 주제별 장소·시기 장(report/v2/place-chapters.js) 검증 — 명당은 저장소의 씨앗 목록(report/admin/wish-spots-seed.json)
//   node tests/place-chapters-sim.cjs [사주 수=80]
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), a0 = html.indexOf('var MANSE_DATA'), b0 = html.indexOf('})(typeof window', a0);
vm.runInThisContext(html.slice(a0, html.indexOf('\n', b0)));
globalThis.window = globalThis; globalThis.fetch = undefined;
for (const f of ['region-gu-data.js', 'region-data.js', 'region-reading-data.js', 'region-reading.js', 'region-terrain-data.js', 'region-climate-data.js', 'fengshui-data.js', 'fengshui-engine.js', 'ten-god-roles.js', 'wish-spots.js', 'place-timing.js', 'wish-saju.js', 'wish-timing.js', 'place-fengshui.js', 'report/v2/place-chapters.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const M = globalThis.Manse, PC = globalThis.ReportV2.PlaceChapters;
const spots = JSON.parse(fs.readFileSync(path.join(root, 'report/admin/wish-spots-seed.json'), 'utf8'));
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const rnd = (() => { let s = 97531; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
const mk = () => { for (;;) { try { return M.compute({ year: 1950 + Math.floor(rnd() * 60), month: 1 + Math.floor(rnd() * 12), day: 1 + Math.floor(rnd() * 28), hour: Math.floor(rnd() * 24), minute: 0, gender: rnd() < .5 ? 'M' : 'F', calendar: 'solar', school: 'auto' }); } catch (e) { } } };
const N = +process.argv[2] || 80, NOW = Date.UTC(2026, 11, 13, 3);
ok(PC.IDS.length === 8 && new Set(PC.IDS).size === 8, '장 8개');
let made = 0, diffTop = 0;
for (let i = 0; i < N; i++) {
  const ch = mk(), snap = JSON.stringify([ch.pillars, ch.weights, ch.yongAll, ch.strength, ch.unified && ch.unified.roles]);
  const out = PC.buildAll(M, ch, '테스트', NOW, spots);
  made += Object.keys(out).length;
  Object.values(out).forEach(c => {
    const t = Object.values(c.readingCore).join('\n');
    ok(!PC.BANNED.test(t), '금지 표현 ' + c.id + ': ' + (t.match(PC.BANNED) || [])[0]);
    ok(!/undefined|NaN|null|\[object/.test(t), '빈 값 ' + c.id);
    ok(t.includes('참고 정보'), '참고 정보 안내 없음 ' + c.id);
    ok(!/합니다\.|입니다\./.test(t), '말투(해요체) ' + c.id + ': ' + (t.match(/.{12}(합니다|입니다)\./) || [])[0]);
    ok(!/\.\./.test(t), '마침표 두 번 ' + c.id);
    ok(c.readingCore.strength && /^① [^—\n]+ — /m.test(c.readingCore.strength), '1위 후보 없음 ' + c.id);
    ok(c.placeVisual && /class="pcv"/.test(c.placeVisual.reality || '') && /<svg/.test(c.placeVisual.strength || '') && /pcv-mo/.test(c.placeVisual.practice || '') && !/NaN|undefined|\d+점/.test(JSON.stringify(c.placeVisual)), '그림(기운·방향·순위·달 그래프) ' + c.id);
    ok(c.readingLabels && c.readingLabels.strength && c.readingSealLabels && c.readingSealLabels.why && c.readingHookLine, '쉬운 소제목·여는 말 ' + c.id);
    ok((c.readingCore.strength.match(/^[①②③④⑤⑥] /gm) || []).length <= 3, '후보는 3곳까지 ' + c.id);
    ok(!/(용신|희신|기신|구신|십성|관성|재성|인성|식상|비겁)/.test([c.readingCore.reality, c.readingCore.strength, c.readingCore.practice].join(' ')), '본문에 명리 용어 ' + c.id);
    ok(c.editorialTopicId === PC.SPEC.find(s => s.id === c.id).topic && c.placeChapter && c.readingSupplementary && c.aiEnabled === false, '장 꼴 ' + c.id);
  });
  if (out.timeline_love_p1 && out.timeline_wealth_p1 && out.timeline_love_p1.readingVisualData.top[0].id !== out.timeline_wealth_p1.readingVisualData.top[0].id) diffTop++;
  ok(JSON.stringify([ch.pillars, ch.weights, ch.yongAll, ch.strength, ch.unified && ch.unified.roles]) === snap, '엔진 결과가 바뀜');
}
ok(made >= N * 7, '만든 장이 적음 ' + made + '/' + N * 8);
ok(diffTop > N * 0.3, '연애·재물 명당 1위가 거의 같음 ' + diffTop);
// 끼워 넣는 자리: 종합은 개운(self_37) 뒤, 나머지는 주제 끝, 두 번 넣지 않음
PC._setSpots(spots);
const ch = mk(), ids = ['timeline_self_36', 'timeline_self_37', 'timeline_self_38', 'timeline_love_01', 'timeline_love_15', 'timeline_career_01', 'timeline_career_15', 'timeline_wealth_01', 'timeline_wealth_15'];
const rep = { chapters: ids.map((id, i) => ({ id, editorialContractId: id, editorialTopicId: id.split('_')[1], act: i + 1 })) };
const r2 = PC.add(rep, {}, '테스트', M, ch), order = r2.chapters.map(c => c.id), at = id => order.indexOf(id);
ok(at('timeline_self_p1') === at('timeline_self_37') + 1 && at('timeline_self_p2') === at('timeline_self_p1') + 1 && at('timeline_self_38') === at('timeline_self_p2') + 1, '종합 자리: ' + order.join(','));
ok(at('timeline_love_p1') === at('timeline_love_15') + 1 && at('timeline_career_p2') === at('timeline_career_15') + 2 && at('timeline_wealth_p2') === order.length - 1, '주제 끝 자리: ' + order.join(','));
ok(PC.add(r2, {}, '테스트', M, ch).chapters.length === r2.chapters.length && r2.chapters.every((c, i) => c.no === i + 1), '두 번 넣음·번호');
// 명당이 없으면 명당 장은 빼고 사는 곳 장만
ok(Object.keys(PC.buildAll(M, ch, '', NOW, [])).every(id => /_p2$/.test(id)), '명당 없을 때 명당 장을 만듦');
// 연결: 화면·스위치·관리자·결제창 문장
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
ok(/R\.PlaceChapters\.add\(/.test(read('report/v2/viewer.js')) && /place-chapters\.js\?v=/.test(read('report/v2/index.html')), '상세풀이 화면 연결');
ok(/'placeChapters'/.test(read('functions/api/luck-flags.js')) && /placeChapters/.test(read('report/admin/v2-luckenv.js')), '스위치 연결');
ok(PC.IDS.every(id => read('report/v2/paywall.js').includes(id + ':')), '결제창 궁금증 문장');
console.log('사주 ' + N + '명 · 만든 장 ' + made + ' · 연애/재물 명당 1위가 다른 사주 ' + diffTop);
if (fails.length) { console.log('실패 ' + fails.length + '건'); [...new Set(fails)].slice(0, 15).forEach(f => console.log(' - ' + f)); process.exit(1); } else console.log('모든 검증 통과');
