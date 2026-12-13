// 상세풀이 심리 블록(psych-blocks.js) 검증: node tests/psych-blocks-sim.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' });
globalThis.window = globalThis;
['psych-data.js', 'psych.js', 'report/v2/psych-blocks.js'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }));
const M = globalThis.Manse, P = globalThis.ReportV2.PsychBlocks, fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const BAN = /트라우마|진단합니다|장애|우울증|공황장애|치료됩니다|완치|undefined|NaN|\[object/;
const TERMS = /일지|충·형|원진|공망|관살|식신|인성|비겁|재성|관성|십성|용신/;
const cnt = {}; P.CHAPTERS.forEach(id => cnt[id] = 0);
let n = 0; const fcnt = {}; Object.keys(P.FIRST).forEach(id => fcnt[id] = 0);
const now = Date.UTC(2026, 11, 13);
for (let y = 1958; y < 2008; y += 2) for (let mo = 1; mo <= 12; mo += 4) {
  const ch = M.compute({ year: y, month: mo, day: 3 + (y % 25), hour: (y * mo) % 24, minute: 0, calendar: 'solar', leap: false, gender: y % 2 ? 'M' : 'F', city: '서울' }); n++;
  P.CHAPTERS.forEach(id => {
    const h = P.html({ id, readingFeature: { ch, now } });
    if (!h) return; cnt[id]++;
    const vis = h.replace(/<details>[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ');
    ok(!BAN.test(h.replace(/<[^>]+>/g, ' ')), id + ' 금지 표현 ' + y + ': ' + (h.replace(/<[^>]+>/g, ' ').match(BAN) || [])[0]);
    ok(!TERMS.test(vis), id + ' 접기 밖 명리 용어 ' + y + ': ' + (vis.match(TERMS) || [])[0]);
    ok(/판정하거나 진단하지 않아요/.test(h), id + ' 안내 줄');
  });
  ok(P.html({ id: 'timeline_self_01', readingFeature: { ch, now } }) === '', '다른 장에는 안 붙음');
  Object.keys(P.FIRST).forEach(id => { const h = P.firstHtml({ id, readingFeature: { ch, now, name: '민지' } }); if (!h) return; fcnt[id]++;
    const vis = h.replace(/<details>[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ');
    ok(!BAN.test(h.replace(/<[^>]+>/g, ' ')), id + ' 첫 장 금지 표현'); ok(!TERMS.test(vis), id + ' 첫 장 접기 밖 용어 ' + (vis.match(TERMS) || [])[0]); ok(/민지님/.test(h), id + ' 이름');  });
  ok(P.firstHtml({ id: 'timeline_self_18', readingFeature: { ch, now } }) === '', '첫 장 아닌 곳엔 없음');
}
ok(cnt.timeline_self_22 >= n * 0.95 && cnt.timeline_self_h3 >= n * 0.95, '사용설명서·스트레스 장은 거의 모두');
ok(!cnt.timeline_self_18 && P.CHAPTERS.indexOf('timeline_self_18') < 0, '최악의 나 장에는 이제 결 블록 없음(첫 장으로 옮김)');
ok(Object.values(fcnt).every(v => v >= n * 0.8), '첫 장 결 ' + JSON.stringify(fcnt));
Object.keys(P.FIRST_COPY).forEach(k => ['self', 'wealth', 'career', 'love'].forEach(t => { const a = P.FIRST_COPY[k][t]; ok(Array.isArray(a) && a.length === 4 && a.every(x => typeof x === 'string' && x.length > 6) && a[0].length <= 20 && !/\?/.test(a[0]), '첫 장 문안 ' + k + '/' + t); }));
ok(Object.keys(globalThis.MantraPsychData.PATTERNS).every(k => P.FIRST_COPY[k]), '결 12개 문안 모두');
ok(cnt.timeline_love_06 > 0 && cnt.timeline_career_10 > 0 && cnt.timeline_wealth_07 > 0, '주제 장 한 번도 안 나옴');
const rt = fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8'), ix = fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8');
ok(/R\.PsychBlocks&&R\.PsychBlocks\.CHAPTERS/.test(rt), 'reading-text 연결');
ok(/\/psych-data\.js/.test(ix) && /\/psych\.js/.test(ix) && /psych-blocks\.js/.test(ix), 'index 스크립트');
{ const ch = M.compute({ year: 1992, month: 6, day: 23, hour: 1, minute: 0, calendar: 'solar', leap: false, gender: 'M', city: '전주' });
  ok(/1577-0199/.test(P.html({ id: 'timeline_self_22', readingFeature: { ch, now } })), '사용설명서 장 도움 받을 곳'); }
console.log('첫 장 ' + JSON.stringify(fcnt)); console.log('사주 ' + n + '명 · ' + P.CHAPTERS.map(id => id.replace('timeline_', '') + ' ' + cnt[id]).join(' · '));
if (fails.length) { console.log('실패 ' + fails.length + '건'); fails.slice(0, 15).forEach(f => console.log(' - ' + f)); process.exit(1); } else console.log('모든 검증 통과');
