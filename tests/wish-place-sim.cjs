// 맞춤 소원 명당(2026-12-13) 검증: 사주 쪽 wish-saju · 시기 wish-timing · 장소 풍수 place-fengshui · 거주지 목적별
//   node tests/wish-place-sim.cjs [차트 수=150]
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), a0 = html.indexOf('var MANSE_DATA'), b0 = html.indexOf('})(typeof window', a0);
vm.runInThisContext(html.slice(a0, html.indexOf('\n', b0)));
globalThis.window = globalThis; globalThis.fetch = () => { throw new Error('network call'); };
for (const f of ['region-gu-data.js', 'region-data.js', 'region-reading-data.js', 'region-reading.js', 'region-terrain-data.js', 'region-climate-data.js', 'fengshui-data.js', 'fengshui-engine.js', 'ten-god-roles.js', 'wish-spots.js', 'wish-saju.js', 'wish-timing.js', 'place-fengshui.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const M = globalThis.Manse, WS = globalThis.MantraWishSpots, WSJ = globalThis.MantraWishSaju, WT = globalThis.MantraWishTiming, PF = globalThis.MantraPlaceFengshui, RG = globalThis.MantraRegion;
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const rnd = (() => { let s = 13579; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
const mk = () => { for (;;) { try { return M.compute({ year: 1930 + Math.floor(rnd() * 90), month: 1 + Math.floor(rnd() * 12), day: 1 + Math.floor(rnd() * 28), hour: Math.floor(rnd() * 24), minute: 0, gender: rnd() < .5 ? 'M' : 'F', calendar: 'solar', school: 'auto' }); } catch (e) { } } };
const N = +process.argv[2] || 150, charts = []; while (charts.length < N) charts.push(mk());
const NOW = Date.UTC(2026, 11, 13, 3), YMD = [2026, 12, 13];
let diffNeeds = 0, johuSep = 0, diffRes = 0;
const cands = RG.REGIONS.slice(0, 17).map((r, i) => ({ id: 'gu:' + (11010 + i * 10), name: r.name, direction: ['북', '남', '동', '서', '북동', '남서'][i % 6], element: ['수', '화', '목', '금', '토', '토'][i % 6], distKm: 10 + i * 20 }));
charts.forEach((c, ci) => {
  const snap = JSON.stringify([c.pillars, c.weights, c.yongAll, c.strength, c.unified && c.unified.roles]);
  const sets = {};
  WSJ.WISH.forEach(w => {
    const an = WSJ.analyze(M, c, w.id);
    ok(an.needs.length >= 1, '필요 기운 없음 ' + w.id);
    ok(an.needs[0].w === 1 && an.needs.every(n => n.w > 0 && n.w <= 1), '필요 기운 비중(가장 큰 것 1)');
    ok(an.needs.every(n => n.kinds.length && n.why.length && n.el >= 0 && n.el <= 4), '필요 기운 모양');
    ok(an.avoid.every(a => !an.needs.some(n => n.el === a.el)), '피할 기운이 필요 기운과 겹침');
    // 부족한 오행만으로 고르지 않음: 기신·구신을 '보강' 으로 넣지 않는다
    ok(an.needs.every(n => !(n.kinds.length === 1 && n.kinds[0] === '보강' && /기신|구신/.test(n.role || ''))), '기신을 보강으로 넣음 ' + w.id);
    if (an.needs.some(n => n.kinds.includes('조후'))) johuSep++;
    ok([-1, 0, 1, 2, 3, 4].every(e => { const f = WSJ.fitOfEls(an, e < 0 ? [] : [e]); return f >= -1 && f <= 1; }), 'fit 범위');
    sets[w.id] = an.needs.map(n => n.el).sort().join();
    if (ci < 25 && (w.id === 'wealth' || w.id === 'love')) {
      const p = WT.plan(M, c, an, { now: NOW, ymd: YMD });
      ok(p.months.length === 12 && p.days.length >= 50 && p.years.length >= 3, '시기 개수');
      ok(p.months.concat(p.days, p.years).every(x => x.v >= 0 && x.v <= 100 && typeof x.grade === 'string'), '시기 값 범위');
      ok(p.bestDays.every(d => d.v >= 55 && d.taekGrade !== '피할 날'), '좋은 날 조건');
      ok(typeof p.head === 'string' && !/undefined|NaN/.test(JSON.stringify(p)), '시기 문장');
    }
  });
  if (new Set(Object.values(sets)).size > 1) diffNeeds++;
  // 거주지 목적별
  const g = WS.rankCandidates(M, c, cands, {}).items.map(x => x.id).join(), w2 = WS.rankCandidates(M, c, cands, { wish: 'career' });
  ok(w2.saju && w2.saju.wish.id === 'career', '거주지 목적 분석 붙음'); if (w2.items.map(x => x.id).join() !== g) diffRes++;
  ok(w2.items.every(x => x.score >= 0 && x.score <= 100), '거주지 점수 범위');
  ok(JSON.stringify([c.pillars, c.weights, c.yongAll, c.strength, c.unified && c.unified.roles]) === snap, '엔진 결과가 바뀜(읽기 전용이어야 함)');
});
ok(diffNeeds > N * 0.5, '소원마다 필요 기운이 다른 사주 ' + diffNeeds); ok(johuSep > 0, '조후 층이 한 번도 안 나옴'); ok(diffRes > N * 0.2, '거주지 목적별 순위 변화 ' + diffRes);
// 장소 풍수: 좌향 읽기·현공·자료 없으면 계산 안 함
ok(PF.parseJwa('임좌병향').facingDeg === 165 && PF.parseJwa('壬坐丙向').text === '임좌병향' && PF.parseJwa('자좌오향').facing8 === '남', '좌향 읽기');
ok(PF.parseJwa('신좌인향').face === 4 && PF.parseJwa('인좌신향').face === 16 && PF.parseJwa('자좌자향') === null && PF.parseJwa('') === null, '신(申·辛) 가림·잘못된 좌향');
const sp = { name: 't', lat: 37.58, lon: 126.98, type: 'shrine', form: ['baesan', 'imsu'], jwa: '임좌병향', built: 1867 };
const a = PF.analyze(sp, { evalYear: 2026 }); ok(a.xk.ok && a.era.period === 9 && a.water.length === 1, '현공 운반 계산');
ok(!PF.analyze({ ...sp, built: null }, { evalYear: 2026 }).xk.ok && !PF.analyze({ ...sp, jwa: '' }, { evalYear: 2026 }).xk.ok, '자료 없으면 운반 계산 안 함');
ok(PF.analyze({ name: 'x', type: 'other' }, {}).els.length === 0, '자료 없는 장소는 오행을 지어내지 않음');
const t = PF.timeAt({ lat: 35.1, lon: 129.0 }, sp, 2026, 11); ok(t && t.yearStar >= 1 && t.yearStar <= 9 && t.monthStar >= 1 && t.monthStar <= 9, '방위 별');
ok(!!WS.validateSpot({ ...sp, source: { name: 's', url: 'https://x.com', checked: '2026-12-13' }, tags: ['general'], jwa: '아무거나' }, true).error && !WS.validateSpot({ ...sp, source: { name: 's', url: 'https://x.com', checked: '2026-12-13' }, tags: ['general'] }, true).error, '좌향 입력 검증');
console.log('소원마다 필요 기운이 다른 사주 ' + diffNeeds + '/' + N + ' · 조후 층 ' + johuSep + ' · 거주지 직업운 순위가 바뀐 사주 ' + diffRes + '/' + N);
if (fails.length) { console.log('실패 ' + fails.length + '건'); [...new Set(fails)].slice(0, 15).forEach(f => console.log(' - ' + f)); process.exit(1); } else console.log('모든 검증 통과');
