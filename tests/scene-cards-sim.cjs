/* 그림으로 보는 나(상세풀이) 검사:  node tests/scene-cards-sim.cjs
   1) scene-cards.js: 원국 수백 개에서 물상 풍경·사주의 집 카드가 오류·NaN 없이 나오고, 그림 밖 글·그림 속 이름표에 명리 용어가 없다(쉬운 말 보기 plain)
   2) 만세력용(plain 없음)은 예전 그대로 용어가 남는다(상담자 화면 불변)
   3) 상세풀이: 스위치가 꺼져 있으면 장 구성(SPEC)이 그대로, 켜지면 '타고난 기질' 후킹 아래 물상 풍경·'재물 그릇 크기' 끝에 사주의 집
   4) 연결: 상세풀이(index.html·viewer.js·reading-feature.js)만 — 운명의 타임라인에는 넣지 않는다 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const fails = [], ok = (c, m) => { if (!c && fails.length < 40) fails.push(m); };
vm.runInThisContext(rd('engine.js'), { filename: 'engine.js' }); globalThis.window = globalThis;
const M = globalThis.Manse;
['ten-god-roles.js', 'mulsang.js', 'mulsang-scene.js', 'saju-house.js', 'saju-house-scene.js', 'scene-cards.js'].forEach(f => vm.runInThisContext(rd(f), { filename: f }));
const SCC = globalThis.MantraSceneCards;
const TERMS = /용신|희신|기신|구신|비겁|식상|재성|관성|인성|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|년간|월간|시간 ·|일간|\(합\)|\(충\)|\(형\)| 합 · | 충 · | 형 · /;
const strip = h => h.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const svgLabels = h => ((h.match(/<g class="(?:hss-tag|mss-lab)[\s\S]*?<\/g>/g) || []).join(' ')).replace(/<[^>]+>/g, ' ');

// ── 1·2 ──
let n = 0; const start = Date.UTC(1945, 0, 5);
for (let i = 0; i < 600; i++) {
  const t = new Date(start + i * 37.3 * 86400000), unk = i % 11 === 0;
  const input = { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: unk ? null : (i * 7) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' };
  if (unk) input.hourUnknown = true;
  let ch; try { ch = M.compute(input); } catch (e) { continue; } if (!ch || !ch.pillars) continue;
  const id = JSON.stringify(input).slice(0, 60);
  ['mulsang', 'house'].forEach(k => {
    const h = SCC.card(k, M, ch, { uid: 't' + i });
    ok(h && h.startsWith('<section class="msc msc-' + k + ' sg-skip">'), k + ' 카드 없음 ' + id);
    if (!h) return;
    ok(!/NaN|undefined|Infinity|\[object/.test(h), k + ' NaN·undefined ' + id);
    const outside = strip(h.replace(/<svg[\s\S]*<\/svg>/, ''));
    ok(!TERMS.test(outside), k + ' 그림 밖 글에 용어: ' + (outside.match(TERMS) || [])[0] + ' ' + id);
    ok(!TERMS.test(svgLabels(h)), k + ' 그림 이름표에 용어: ' + (svgLabels(h).match(TERMS) || [])[0] + ' ' + id);
    ok(/class="msc-keys"/.test(h), k + ' 한눈에 읽기 없음 ' + id);
  });
  if (i % 50 === 0) {   // 만세력(상담자용)은 용어 그대로
    const ms = globalThis.MantraMulsang.fromChart(M, ch), hs = globalThis.MantraSajuHouse.fromChart(M, ch);
    ok(/<tspan[^>]*>(용신|희신|기신|구신)<\/tspan>|· ?(비겁|식상|재성|관성|인성)|>(비겁|식상|재성|관성|인성)[<·]/.test(globalThis.MantraSajuHouseScene.svg(hs, { uid: 'c' })), '만세력 사주의 집 이름표에서 용어가 사라짐 ' + id);
    ok(/(년|월|시)간 · /.test(globalThis.MantraMulsangScene.svg(ms, { uid: 'c' })) || !ms, '만세력 물상 이름표 자리 이름(년간·월간·시간)이 사라짐 ' + id);
  }
  n++;
}
ok(n > 500, '원국 수 ' + n);

// ── 3 상세풀이 ──
['ilju-data', 'saju-data', 'deep', 'deep-life', 'deep-time', 'deep-wealth', 'deep-love', 'reading-feature-data-1', 'reading-feature-data-2', 'reading-feature', 'scene-blocks'].forEach(f => vm.runInThisContext(rd('report/v2/' + f + '.js'), { filename: f }));
const R = globalThis.ReportV2, FEAT = R.ReadingFeature, SB = R.SceneBlocks;
const before = JSON.stringify(FEAT.SPEC);
ok(!FEAT.SPEC.timeline_self_03 || !FEAT.SPEC.timeline_self_03.parts.some(p => /^scene:/.test(p.custom)), '스위치 꺼짐인데 기질 장에 그림 블록');
ok(!SB.has('scene:mulsang') && SB.has('scene:house') && !SB.has('td:jobs'), 'has() — 2026-12-10 상세풀이에서 물상 풍경 뺌');
const ch0 = M.compute({ year: 1988, month: 6, day: 15, hour: 9, minute: 30, gender: 'F', calendar: 'solar' }), now = Date.UTC(2026, 11, 3);
const H = { M, ch: ch0, sd: R.SajuData.build(ch0, { now }), now, name: '테스트', assets: {}, videos: {} };
const withF = c => { Object.defineProperty(c, 'readingFeature', { value: H, configurable: true, enumerable: false, writable: true }); return c; };
let o = FEAT.build(withF({ id: 'timeline_wealth_01' }));
ok(!o || !/msc-house/.test((o.lead || '') + (o.rest || '')), '스위치 꺼짐인데 사주의 집이 나옴');
SB.attach(); ok(JSON.stringify(FEAT.SPEC) === before, '스위치 꺼짐인데 장 구성이 바뀜');
SB.on.mulsang = true; SB.on.house = true; SB.attach(); SB.attach();
o = FEAT.build(withF({ id: 'timeline_self_03' }));
ok(!o || !/msc-mulsang/.test((o.lead || '') + (o.rest || '')), '스위치가 켜져도 상세풀이 기질 장에 물상 풍경이 나옴(2026-12-10 뺌)');
o = FEAT.build(withF({ id: 'timeline_wealth_01' }));
ok(o && /msc-house/.test(o.rest || '') && (o.rest || '').indexOf('msc-house') > (o.rest || '').indexOf('</section>'), '재물 그릇 장 끝에 사주의 집 없음');
ok(FEAT.SPEC.timeline_wealth_01.parts.filter(p => p.custom === 'scene:house').length === 1 && !(FEAT.SPEC.timeline_self_03 && FEAT.SPEC.timeline_self_03.parts.some(p => p.custom === 'scene:mulsang')), 'attach 두 번에 블록 중복·물상 블록 남음');

// ── 4 연결 ──
const tl = rd('report/hub/hub-timeline.js'), v2 = rd('report/v2/index.html'), vw = rd('report/v2/viewer.js'), rf = rd('report/v2/reading-feature.js');
ok(!/scene-cards|MantraSceneCards|<!--MSC-->/.test(tl), '타임라인에는 넣지 않는다(상세풀이만)');
ok(/scene-blocks\.js\?v=/.test(v2) && v2.indexOf('scene-blocks.js') > v2.indexOf('reading-feature.js'), '상세풀이 index.html 에 scene-blocks.js(reading-feature 뒤)');
ok(/R\.SceneBlocks\.readyWithin/.test(vw), 'viewer.js 스위치 기다리기');
ok(/R\.SceneBlocks\.has\(part\.custom\)/.test(rf), 'reading-feature.js 연결');

if (fails.length) { console.error('실패 ' + fails.length + '\n' + fails.join('\n')); process.exit(1); }
console.log('통과 — 원국 ' + n + '개 카드 2종(쉬운 말), 만세력 용어 유지, 상세풀이 장 2개 연결·스위치 꺼짐 불변, 타임라인 미포함');
setTimeout(() => process.exit(0), 0);
