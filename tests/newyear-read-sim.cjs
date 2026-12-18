// 신년운세 읽는 화면(2026-12-18 다시 정리) 검증: node tests/newyear-read-sim.cjs
//  1) 사주 40명 × 9장 × 12달: 원래 글의 모든 문장이 화면(본문·표·근거 접기) 어딘가에 남아 있다  2) 한 장 소제목 8개 이하, 근거 접기는 한 번
//  3) 예전 되풀이 이름표('이런 장면'·'이렇게 해 보세요' 카드)가 없다  4) 파일 연결 순서
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const rd = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
require('../report/newyear/node-loader.js');
(new Function('window', rd('report/newyear/newyear-read.js')))(globalThis);
const R = globalThis.NewyearRead, C = globalThis.NewyearCompose;
assert.deepEqual([1, 9, 10, 11, 20, 23].map(R.han), ['一', '九', '十', '十一', '二十', '二十三']);
assert.equal(R.sents('그 달 글귀를 풀면 「몸에 위태로움이 있으니 조심하라. 원수를 만나리라」라는 말이에요. 끝이에요.').length, 2, '인용 안 문장은 나누지 않는다');
assert.equal(R.sents('통장을 보고 "어, 이번 달은 남네?" 하는 날이 생겨요. 끝이에요.').length, 2);
// 화면 앱에서 순수 함수만 꺼내 쓴다(실제 문장 다듬기 그대로)
const app = rd('report/newyear/newyear-app.js');
const pick = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i); assert.ok(i > 0 && j > i, a); return app.slice(i, j); };
const K = new Function('root', 'YEAR', 'S', 'chapters', 'esc', `var DIR={good:'좋음',neutral:'보통',caution:'조심',burden:'버팀'};` + pick('  function verseBox(', '  function lockCard(') + pick('  function fd(', '  function panel(') + pick('  var GNAME', '  var R = root.NewyearRead') +
  `return {emph,chip,PT,stripHj,plainFirst,verseBox,scoreWhy,gaugeCls,fd,monthNav,TONE,QLAB,RLAB,DIR,GNAME};`);
(new Function('window', rd('report/plain-terms.js')))(globalThis);
for (const g in globalThis.TojeongModern) globalThis.TojeongModern[g].status = 'reviewed';
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"), sq = t => t.replace(/[\s「」.·:—,]+/g, '');
let screens = 0, checked = 0;
for (let i = 0; i < 40; i++) {
  const b = { year: 1948 + (i * 7) % 60, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: i % 6 ? (i * 3) % 24 : undefined, minute: 0, gender: i % 2 ? 'F' : 'M', calendar: 'solar' };
  const reading = C.compose({ birth: b, targetYear: 2027, mode: 'public', monthStyle: 'premium', deepApproved: true }), S = { data: { reading, access: {}, product: {} }, month: 0, idx: 0 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const k = K(globalThis, 2027, S, () => reading.chapters, esc), P = t => k.PT(k.stripHj(String(t)));
  const V = R(Object.assign(k, { S, esc, panel: () => '', lockCard: () => '', mvCard: () => '', chapters: () => reading.chapters }));
  for (const ch of reading.chapters) for (let m = 0; m < (ch.months ? 12 : 1); m++) {
    S.month = m; const html = V.chapter(ch), out = sq(text(html)), where = ch.id + (ch.months ? (m + 1) + '월' : '') + ' ' + b.year; screens++;
    assert.ok((html.match(/class="nr-t"/g) || []).length <= 8, where + ' 소제목이 너무 많다'); assert.ok((html.match(/명리 근거 보기/g) || []).length <= 1, where + ' 근거 접기는 한 번');
    assert.ok(!/undefined|\[object|NaN/.test(html), where + ' 깨진 값'); assert.ok(!/이런 장면/.test(html), where + ' 되풀이 이름표');
    const ps = ch.months ? ch.months[m].paras : [...(ch.paras || []), ...(ch.sections || []).flatMap(s => s.paras)];
    for (const p of ps) {
      if (p.merged || p.verses || /^올해 나를 [세두] 낱말로/.test(p.text || '')) continue;   // 낱말은 이름표 표로
      const bits = p.role === 'verdict' ? p.cards.flatMap(c => [c.key, c.text, c.tip]) : p.role === 'mind' ? p.items.flatMap(c => [c.key, ...c.mind, ...c.act]) : p.gq || p.cq ? [p.gq, p.cq] : String(p.text).split('\n').flatMap(l => R.sents(l.replace(/^([1-4]분기)\(([^)]*)\): /, '').replace(/^(해 볼 것|조심할 것|피할 것|재물|일|관계|건강|돈|집|사람|몸)(:| —) /, '').replace(/^· /, '')));
      for (const s of bits.filter(Boolean)) { if (/지수는 \d+점/.test(s) || /^가장 (힘이 실리는|조심할) 때:/.test(s)) continue; checked++;
        const ok = [s, P(s)].some(v => out.includes(sq(v).replace(/무렵\([^)]*\)/, '무렵'))) || out.includes(sq(s)); assert.ok(ok, where + ' 빠진 문장: ' + s); }
    }
  }
}
const html = rd('report/newyear/index.html');
assert.ok(html.indexOf('newyear-read.css') > html.indexOf('newyear.css?'), '읽기 CSS 가 나중'); assert.ok(html.indexOf('newyear-read.js') > 0 && html.indexOf('newyear-read.js') < html.indexOf('newyear-app.js'), '읽기 JS 가 앱보다 먼저');
console.log('newyear-read-sim ok: 화면 ' + screens + '개, 문장 ' + checked + '개 모두 남아 있음');
