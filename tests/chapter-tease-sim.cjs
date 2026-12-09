// 유료 주제 무료 첫 장 끝 궁금증 블록(report/v2/chapter-tease.js, 2026-12-09) 검사
//  1) 사지 않은 유료 주제의 무료 첫 장에서만 나온다(다른 장·산 주제·무료 주제는 없음)
//  2) 가장 큰 봉우리 = 유료 시기 장(전성기·재물·커리어·인연 시기 장)이 실제로 그리는 순위 1위(ReadingText.overview) — 산 뒤 내용과 어긋나지 않게
//  3) 문서에 정확한 나이·연도·점수가 들어가지 않는다(힌트는 '40대 초반' 같은 거친 말, 막대는 5단계)
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '..');
global.window = globalThis;
for (const f of ['engine.js', 'report/v2/saju-data.js', 'report/v2/reading-peak.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const RT = require(path.join(ROOT, 'report/v2/reading-text.js'));
const CT = require(path.join(ROOT, 'report/v2/chapter-tease.js'));
const R = globalThis.ReportV2, M = globalThis.Manse;
assert.ok(R.ReadingText && R.ChapterTease, '모듈');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FREE = { w1: 'timeline_self_03', w2: 'timeline_wealth_01', w7: 'timeline_career_01', w3: 'timeline_love_01' };
const TOPIC = { w1: 'self', w2: 'wealth', w7: 'career', w3: 'love' };
const TG = { w1: 'timeline_self_peak', w2: 'timeline_wealth_06', w7: 'timeline_career_08', w3: 'timeline_love_08' };
let info = { worlds: {}, products: [{ id: 'w1', worlds: ['w1'], price: 19800 }, { id: 'w2', worlds: ['w2'], price: 6900 }, { id: 'bundle', worlds: ['w1', 'w2', 'w7', 'w3'], price: 29800 }] };
const setWorlds = owned => { info.worlds = {}; for (const w in FREE) info.worlds[w] = { paid: true, owned: !!owned, freeChapter: FREE[w] }; };
const chapters = [];
for (const w in FREE) { chapters.push({ id: FREE[w], editorialContractId: FREE[w], editorialTopicId: TOPIC[w], title: '첫 장 ' + w }); chapters.push({ id: TG[w], editorialContractId: TG[w], editorialTopicId: TOPIC[w], title: '정확한 시기 장 ' + w }); }
R.Paywall = { info: () => info, chapters: () => chapters };
setWorlds(false);
let shown = 0, cur = 0, withChart = 0;
for (let i = 0; i < 160; i++) {
  const input = { year: 1960 + i % 45, month: 1 + i % 12, day: 1 + (i * 7) % 28, hour: i % 24, minute: 0, gender: i % 2 ? 'F' : 'M', calendar: 'solar', city: '서울' };
  const ch = M.compute(input), sd = globalThis.ReportV2.SajuData.build(ch, { now: Date.UTC(2026, 11, 9) });
  const peak = R.PeakReading.build({ ...sd, name: '테스트' }, '테스트', {});
  for (const w in FREE) {
    const t = chapters.find(x => x.id === TG[w]); t.readingVisualData = w === 'w1' ? peak.readingVisualData : { ...sd, name: '테스트' };
    const c = Object.assign({}, chapters.find(x => x.id === FREE[w]), { readingVisualData: { ...sd, name: '테스트' } });
    const h = CT.html(c, esc);
    if (!h) continue;
    shown++;
    const D = CT.decades(t, CT.SPEC[w].topic), best = D.best, ov = RT.overview(t) || '', m = ov.match(/<ol class="rt-rank">[\s\S]*?\((\d{4})~(\d{4})년\)/);
    assert.ok(m, '유료 장 순위 없음 ' + w); assert.equal(best.startYear, +m[1], '가장 큰 봉우리 = 유료 장 순위 1위 ' + w + ' ' + input.year);
    const now = sd.nowYear;
    if (D.bestCur) { assert.ok(h.includes('지금 지나고 있는 10년'), '지금 10년이 1위면 그렇게 말함'); cur++; }
    else assert.ok(h.includes(CT.ageWord(best.startAge) + '에 시작되는 10년'), '거친 나이 말 ' + w);
    // 정확한 값이 문서에 없다
    assert.ok(!/(19|20)\d\d년/.test(h) && !/\d+세/.test(h), '정확한 연도·나이 노출 ' + h.match(/(19|20)\d\d년|\d+세/));
    assert.ok(!h.includes(String(best.startYear)), '시작 연도 숫자 노출');
    (h.match(/height:(\d+)%/g) || []).forEach(m => assert.ok([20, 40, 60, 80, 100].includes(+m.slice(7, -1)), '막대는 5단계'));
    assert.equal((h.match(/class="on"/g) || []).length, D.items.length ? 1 : 0, '강조 막대 하나'); if (D.items.length) withChart++;
    assert.ok(h.includes('data-ct-unlock="' + TG[w] + '"'), '정확한 시기 장으로 연결');
    assert.ok(!/undefined|NaN/.test(h), '값 누락');
    if (D.items.length && w !== 'w1') assert.equal(Math.max(...D.items.map(x => x.lv)), D.items.find(x => x.best).lv, '1순위 막대가 가장 높음 ' + w);
    if (/번 와요/.test(h)) assert.equal(RT.tierOf(D.items.find(x => x.best).n).k, 'good', 'N번이라고 하면 1위도 좋음');
  }
}
assert.ok(shown > 400, '대부분 사주에서 나옴 ' + shown);
assert.ok(withChart > shown * 0.7, '그래프 있는 경우가 대부분 ' + withChart + '/' + shown);
assert.ok(cur > 0, '지금 10년이 1위인 경우도 검사됨');
// 나오면 안 되는 곳
const sd0 = globalThis.ReportV2.SajuData.build(M.compute({ year: 1990, month: 5, day: 14, hour: 10, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.UTC(2026, 11, 9) });
const cOf = id => Object.assign({}, chapters.find(x => x.id === id), { readingVisualData: sd0 });
assert.ok(CT.html(cOf('timeline_self_03'), esc), '무료 첫 장');
assert.equal(CT.html(cOf('timeline_self_peak'), esc), '', '유료 장에는 없음');
setWorlds(true); assert.equal(CT.html(cOf('timeline_self_03'), esc), '', '산 주제에는 없음');
info.worlds = { w1: { paid: false, owned: false, freeChapter: 'timeline_self_03' } }; assert.equal(CT.html(cOf('timeline_self_03'), esc), '', '무료 주제에는 없음');
setWorlds(false); const keep = chapters.splice(0); assert.equal(CT.html(cOf('timeline_self_03'), esc), '', '정확한 시기 장이 없으면 없음'); chapters.push(...keep);
// 가격은 그 주제 단품 가격
assert.ok(CT.html(cOf('timeline_self_03'), esc).includes('19,800원'), '단품 가격');
assert.equal(CT.ageWord(37), '30대 후반'); assert.equal(CT.ageWord(41), '40대 초반'); assert.equal(CT.ageWord(55), '50대 중반');
// 화면 연결
const RTs = fs.readFileSync(path.join(ROOT, 'report/v2/reading-text.js'), 'utf8'), V = fs.readFileSync(path.join(ROOT, 'report/v2/viewer.js'), 'utf8'), IDX = fs.readFileSync(path.join(ROOT, 'report/v2/index.html'), 'utf8');
assert.ok(RTs.includes("R.ChapterTease.html(c,esc)") && /PLAIN_KEEP=\/\^\(why\|basis\|end\|terms\|tease(\|review)?(\|hit)?\)\$\//.test(RTs), '장 끝 연결');
assert.ok(V.includes("[data-ct-unlock]") && V.includes("tease_unlock_click"), '버튼 → 구매 창');
assert.ok(/chapter-tease\.js\?v=/.test(IDX), '스크립트 연결');
console.log('✓ chapter-tease-sim 통과 — 무료 첫 장에서만·유료 그래프와 같은 1위·정확한 값 숨김·구매 창 연결 (' + shown + '건, 그래프 ' + withChart + ', 지금 10년 1위 ' + cur + ')');
