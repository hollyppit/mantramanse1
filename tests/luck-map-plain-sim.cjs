// 상세풀이 '왜 이 해일까?' 작용 지도(report/v2/luck-map-plain.js) 검증:  node tests/luck-map-plain-sim.cjs [사주 수=120]
//  · 실제 블록 조립 경로(ReadingFeature.build)로 career_08·wealth_06·love_08 끝에 붙는지
//  · 해 = 같은 장 위 순위 1~3위(커리어·재물 ReadingFeature.rank, 인연 결혼 지수 periodRows 'mar')
//  · 풀이 줄 = 핵심 자리(커리어 월지·인연 일지·재물 재성 글자)에 닿는 작용 + 운끼리 작용 수와 같음
//  · 본문(근거 접기 밖)에 명리 용어·% 숫자 없음 · NaN/undefined 없음 · 20세 미만 인연·재물 없음 · 결정론
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), N = +process.argv[2] || 120;
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' }); globalThis.window = globalThis; globalThis.MANTRA_FLAGS = { lifeNarrative: true };
['gyeok-structure', 'wealth-career-data', 'wealth-career-data-2', 'wealth-career-data-3', 'wealth-career-jobs', 'wealth-career', 'element-strategy', 'aptitude-data', 'aptitude', 'luck-natal-map'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), { filename: f }));
const dir = path.join(root, 'report/v2'), load = f => vm.runInThisContext(fs.readFileSync(path.join(dir, f + '.js'), 'utf8'), { filename: f });
['fact-once', 'ilju-data', 'saju-data', 'deep', 'deep-life', 'deep-time', 'deep-wealth', 'deep-love', 'reading-feature-data-1', 'reading-feature-data-2', 'reading-feature', 'reading-text', 'age-fit', 'luck-map-plain'].forEach(load);
const M = Manse, R = ReportV2, FEAT = R.ReadingFeature, LP = R.LuckMapPlain, L = MantraLuckNatalMap;
const strip = h => String(h).replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const JARGON = /용신|희신|기신|구신|충\b|천간|지지|월지|일지|원국|대운|세운|십성|재성|관성|합[목화토금수]|[子丑寅卯辰巳午未申酉戌亥]{2}|%/;
const BAD = /NaN|undefined|null|\[object/;
const CH = [['timeline_career_08', 'career'], ['timeline_wealth_06', 'wealth'], ['timeline_love_08', 'love']];
const cnt = { shown: {}, items: 0, none: 0, kid: 0 };
const now = Date.UTC(2026, 11, 12);
for (let i = 0; i < N; i++) {
  const kid = i % 15 === 0;
  const inp = { year: kid ? 2010 + (i % 6) : 1958 + (i * 7) % 48, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: i % 13 === 0 ? null : (i * 3) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' };
  const ch = M.compute(inp), sd = R.SajuData.build(ch, { now }), age = 2026 - inp.year;
  for (const [id, topic] of CH) {
    const c = { id, editorialContractId: id }; Object.defineProperty(c, 'readingFeature', { value: { M, ch, sd, now, name: '', assets: {}, videos: {} }, enumerable: false });
    const b = FEAT.build(c), all = b ? (b.lead || '') + (b.rest || '') : '';
    const m = all.match(/<section class="dp-embed dp lnp[\s\S]*?<\/section>/);
    if (age < 20 && topic !== 'career') { assert.ok(!m, '20세 미만 ' + topic + ' 없음'); cnt.kid++; continue; }
    assert.ok(m, id + ' 에 작용 지도 붙음 #' + i);
    const h = m[0], H = { M, ch, sd, now };
    assert.equal(LP.block(H, topic), LP.block(H, topic), '결정론');
    assert.ok(!BAD.test(h), '글자 이상 ' + id + ' #' + i + ': ' + (h.match(BAD) || [])[0]);
    const body = strip(h), jg = body.match(JARGON);
    assert.ok(!jg, '본문 명리 용어 ' + id + ' #' + i + ': ' + (jg && jg[0]) + ' … ' + (jg ? body.slice(Math.max(0, jg.index - 40), jg.index + 20) : ''));
    // 해 = 위 순위 1~3위
    const want = topic === 'love' ? R.DeepLove.periodRows({ M, ch, sd, now }, 'seun', 'mar').sort((a, b) => b.v - a.v).slice(0, 3).map(r => r.year) : FEAT.rank(M, ch, now, topic, 'year').slice(0, 3).map(r => r.y);
    const got = [...h.matchAll(/class="lnp-tab[^>]*>\d위 (\d{4})년/g)].map(x => +x[1]);
    assert.equal(JSON.stringify(got), JSON.stringify(want), '해 = 위 순위 ' + id + ' #' + i);
    // 풀이 줄 수 = 핵심 자리 작용 + 운끼리
    const fo = LP.focusOf(M, ch, topic), panels = h.split('data-lnp-panel=').slice(1);
    want.forEach((Y, n) => {
      const w0 = M.wolun(ch, Y)[0], luck = { daeun: M.daeunAt(ch, w0.startMs) || null, seun: M.seunRange(ch, Y, Y)[0] };
      const R0 = L.relsOf(M, ch, luck).filter(r => r.tone !== 'other' && (r.luckOnly || L.touches(r, fo.f)));
      const items = (panels[n].match(/class="lnp-it /g) || []).length;
      assert.equal(items, R0.length, '풀이 줄 수 ' + id + ' ' + Y + ' #' + i);
      cnt.items += items; if (!items) cnt.none++;
      R0.forEach(r => { const k = topic + ':' + (r.luckOnly ? '운끼리' : r.tone); cnt.shown[k] = (cnt.shown[k] || 0) + 1; });
    });
  }
}
console.log('풀이 줄', cnt.items, '· 핵심 자리 작용 없는 해', cnt.none, '· 20세 미만 건너뜀', cnt.kid);
console.log(JSON.stringify(cnt.shown));
console.log('luck-map-plain-sim: 모두 통과');
