// 상세풀이 쉬운 말 물상 카드(2026-12-10): mulsang-text.js plain + report/v2/scene-blocks.js 'scene:mst'
//   유료 장 4곳(종합 강점과 약점·재물 돈 버는 방식·커리어 돈 되는 재능 = 후킹 바로 아래, 인연 끌리는/맞는 사람 = 장 끝), 스위치 readingMulsang(기본 꺼짐)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL ' + m); } };
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'); const ea = eng.indexOf('var MANSE_DATA'), eb = eng.indexOf('})(typeof window', ea);
vm.runInThisContext(eng.slice(ea, eng.indexOf('\n', eb))); const M = globalThis.Manse;
const T = require(path.join(root, 'mulsang-text.js'));
ok(typeof T.plain === 'function', 'plain 함수');

// 1) 문장: 무작위 3000명 × 4주제
const TOPICS = ['self', 'wealth', 'career', 'love']; let n = 0, rnd = 7; const R = k => (rnd = (rnd * 1103515245 + 12345) % 2147483648) % k;
const bodyBad = /%|undefined|null|NaN|[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]|토다|금다|수다|화다|목다|궁통보감|용신|벽갑|도세주옥|금백수청|강휘상영|목화통명/;
const firstRows = {};
for (let i = 0; i < 3000; i++) {
  const ch = M.compute({ year: 1940 + R(80), month: 1 + R(12), day: 1 + R(28), hour: R(24), minute: R(60), gender: R(2) ? 'M' : 'F', calendar: 'solar' });
  for (const tp of TOPICS) {
    const p = T.plain(M, ch, tp); n++;
    if (!p) { ok(false, 'plain null ' + tp); continue; }
    const body = [p.head, p.sub].concat(p.rows.map(r => r.k + ' ' + r.t)).join(' ');
    ok(!bodyBad.test(body), '본문에 한자·명리 이름·% 없음: ' + tp + ' ' + body.match(bodyBad));
    ok(p.rows.length >= 2, '줄 수 ' + tp);
    ok(p.rows.every(r => r.k && r.t && /[요다]\.?$|요\.$/.test(r.t.trim())), '줄 끝맺음 ' + tp + ' ' + JSON.stringify(p.rows));
    ok(p.basis.some(b => /궁통보감/.test(b)), '근거 접기에 궁통보감');
    ok(/^(한겨울|늦겨울|이른 봄|한봄|늦봄|초여름|한여름|늦여름|초가을|한가을|늦가을|초겨울)에 태어난 /.test(p.sub), '계절 쉬운 말 ' + p.sub);
    if (tp === 'career') ok(p.rows[0].k === '재능이 쓰이는 모습', '커리어 첫 줄 쓰임새');
    if (tp === 'love') ok(p.rows[p.rows.length - 1].k === '어디서 만날까', '인연 끝 줄');
    firstRows[tp] = firstRows[tp] || new Set(); firstRows[tp].add(p.rows.map(r => r.t).join('|'));
  }
}
ok(T.MONEY.length === 10 && T.GLAD_TOPIC.length === 10 && T.GLAD_TOPIC.every(g => TOPICS.every(t => g[t])), '반기는 기운 10×4');
ok(Object.keys(T.COMBO_TOPIC).length === 20 && Object.values(T.COMBO_TOPIC).every(a => a.length === 3), '조합 20×3');
TOPICS.forEach(t => ok(firstRows[t].size > 30, '주제별 문장이 사람마다 달라짐 ' + t + ' ' + firstRows[t].size));

// 2) 장 붙이기: 스위치 켜짐 → 4장, 꺼짐 → 그대로
globalThis.ReportV2 = { ReadingFeature: { SPEC: { timeline_self_25: { parts: [{ sec: 'deep_proscons' }] }, timeline_wealth_02: { parts: [{ sec: 'deep_wealth' }] }, timeline_career_02: { parts: [{ custom: 'rank' }] }, timeline_love_05: { parts: [{ sec: 'deep_ilju' }] }, timeline_wealth_01: { parts: [] } } } };
globalThis.MantraMulsangText = T;
const SB = require(path.join(root, 'report/v2/scene-blocks.js'));
const S = globalThis.ReportV2.ReadingFeature.SPEC;
SB.attach(); ok(!S.timeline_self_25.parts.some(p => p.custom === 'scene:mst'), '꺼져 있으면 붙이지 않음');
SB.on.mst = true; SB.attach(); SB.attach();
for (const id of ['timeline_self_25', 'timeline_wealth_02', 'timeline_career_02']) { ok(S[id].parts[0].custom === 'scene:mst' && S[id].lead === 1, '후킹 바로 아래 ' + id); ok(S[id].parts.filter(p => p.custom === 'scene:mst').length === 1, '한 번만 ' + id); }
ok(S.timeline_love_05.parts[S.timeline_love_05.parts.length - 1].custom === 'scene:mst' && !S.timeline_love_05.lead, '인연 장 끝');
ok(['timeline_self_03', 'timeline_wealth_01', 'timeline_career_01', 'timeline_love_01'].every(id => !SB.CHAPTERS[id] || SB.CHAPTERS[id] !== 'scene:mst'), '무료 첫 장에는 없음');
const ch0 = M.compute({ year: 1988, month: 6, day: 15, hour: 9, minute: 30, gender: 'F', calendar: 'solar' });
for (const x of SB.MST_AT) { const h = SB.render({ custom: 'scene:mst', topic: x[1] }, { M, ch: ch0 }); ok(h && /rf-mst/.test(h) && /<details>/.test(h) && !/<p[ >]/.test(h), '카드 렌더 ' + x[0]); }
SB.on.mst = false; ok(SB.render({ custom: 'scene:mst', topic: 'self' }, { M, ch: ch0 }) === null, '꺼지면 렌더 안 함');

// 3) 연결
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
ok(/scene-blocks\.js\?v=20261210-anim2"/.test(rd('report/v2/index.html')), 'index 버전 태그');
ok(/'readingMulsang'/.test(rd('functions/api/luck-flags.js')), '/api/luck-flags 허용');
ok(/readingMulsang: false/.test(rd('feature-flags.js')), '기본 꺼짐');
const adm = rd('report/admin/v2-luckenv.js'); ok(/id="leRM"/.test(adm) && /\$\('#leRM'\)\.onclick/.test(adm) && /readingMulsang: v/.test(adm), '관리자 스위치');
ok(/v2-luckenv\.js\?v=20261210-rm/.test(rd('report/admin/index.html')), '관리자 버전 태그');
ok(/\/mulsang-text\.js' \+ MST_V/.test(rd('report/v2/scene-blocks.js')), '켜질 때만 모듈 싣기');
console.log((fail ? 'FAIL ' + fail : 'PASS') + ' reading-mulsang-sim (' + n + ' 풀이)');
process.exit(fail ? 1 : 0);
