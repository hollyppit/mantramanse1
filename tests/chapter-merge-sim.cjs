// 장 합치기(chapter-merge.js) 검증: node tests/chapter-merge-sim.cjs
const path = require('path'), fs = require('fs');
const M = require(path.join(__dirname, '../report/v2/chapter-merge.js'));
const audit = require(path.join(__dirname, '../docs/timeline-chapter-audit.json'));
const rows = (audit.rows || audit.chapters || audit); const ids = (Array.isArray(rows) ? rows : Object.values(rows)).map(r => r.id);
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const chapters = ids.map(id => ({ id: id + '_x', editorialContractId: id, title: id }));
chapters.push({ id: 'love_compat', title: '궁합' });
const out = M.order(chapters.slice());
ok(out.length === chapters.length, '장 수 그대로(숨김 아님, 묶음만)');
const vis = t => out.filter(c => !c.mergedInto && (c.editorialContractId || c.id).indexOf('timeline_' + t + '_') === 0).length;
const n = { self: vis('self'), wealth: vis('wealth'), career: vis('career'), love: vis('love') };
ok(n.self >= 24 && n.self <= 26, '종합 ' + n.self); ['wealth', 'career', 'love'].forEach(t => ok(n[t] >= 14 && n[t] <= 16, t + ' ' + n[t]));
out.forEach((c, i) => { if (c.mergedInto) { let j = i - 1; while (j >= 0 && out[j].mergedInto) j--; ok(out[j] && out[j].id === c.mergedInto, c.id + ' 대표 장 바로 뒤가 아님'); } });
Object.keys(M.GROUPS).forEach(h => { ok(ids.includes(h), '대표 장 없음 ' + h); M.GROUPS[h].forEach(p => ok(ids.includes(p), 'part 없음 ' + p)); });
// 대표 장이 없으면 묶지 않음
const partial = M.order(chapters.filter(c => c.editorialContractId !== 'timeline_self_35'));
ok(!partial.find(c => c.editorialContractId === 'timeline_self_h1').mergedInto, '대표 장 없을 때 part 그대로');
// 다시 불러도 같은 결과(이전 표시 지움)
const again = M.order(out.slice()); ok(again.map(c => c.id).join() === out.map(c => c.id).join(), '두 번 적용해도 같음');
const vw = fs.readFileSync(path.join(__dirname, '../report/v2/viewer.js'), 'utf8'), ix = fs.readFileSync(path.join(__dirname, '../report/v2/index.html'), 'utf8'), ex = fs.readFileSync(path.join(__dirname, '../report/v2/explore.js'), 'utf8'), fl = fs.readFileSync(path.join(__dirname, '../functions/api/luck-flags.js'), 'utf8');
ok(/R\.ChapterMerge\.apply/.test(vw) && /markMergeGroup\(c\)/.test(vw) && /mergeHostIndex\(i\)/.test(vw) && /!c\.mergedInto\) \(by\[id\]/.test(vw), 'viewer 연결');
ok(/R\.ChapterMerge\.order\(out\)/.test(ex) && /c\.mergedInto\) return/.test(ex), 'explore 연결');
ok(/chapter-merge\.js\?v=/.test(ix), 'index 스크립트'); ok(/'chapterMerge'/.test(fl), '스위치 이름');
console.log('보이는 장: 종합 ' + n.self + ' · 재물 ' + n.wealth + ' · 커리어 ' + n.career + ' · 인연 ' + n.love + '(+궁합)');
if (fails.length) { console.log('실패 ' + fails.length); fails.slice(0, 20).forEach(f => console.log(' - ' + f)); process.exit(1); } else console.log('모든 검증 통과');
