// 어두운 내면 솔직 판정(shadow-verdict.js) 시험 — 2026-12-16
//  · 만세력(index.html)만 불러오고 상세풀이·고객 화면(report/)은 불러오지 않는다
//  · 다섯 축(범법·관재, 거짓말·사기, 도박·투기, 유흥·주색, 중독·도피)이 모두 나온다
//  · '강'이 한쪽으로 쏠리지 않는다(축마다 20% 미만), 연도는 올해부터 12년 안
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.window = globalThis;
require(path.join(root, 'engine.js'));
require(path.join(root, 'report/v2/saju-data.js'));
require(path.join(root, 'shadow-verdict.js'));
const M = globalThis.Manse, R = globalThis.ReportV2, X = globalThis.MantraShadow;
const fail = m => { console.error('FAIL', m); process.exit(1); };
if (!/shadow-verdict\.js/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))) fail('index.html does not load shadow-verdict.js');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
// 2026-12-16 상세풀이 2단계: report/v2/index.html·life-reading.js 만 불러올 수 있고(신년운세 서버 조립 honest.js·node-loader.js 도 허용), 당하는 쪽(hurt) 3축만 쓴다(tests/life-reading-sim.cjs 가 본문 검사)
walk(path.join(root, 'report')).filter(f => /\.(html|js)$/.test(f) && !/report[\\/]v2[\\/](index\.html|life-reading\.js)$/.test(f) && !/report[\\/]newyear[\\/](honest|node-loader)\.js$/.test(f)).forEach(f => { if (/shadow-verdict|MantraShadow/.test(fs.readFileSync(f, 'utf8'))) fail('customer screen loads shadow verdict: ' + f); });
let seed = 11; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const NOW = Date.UTC(2026, 11, 16), Y0 = M.yearPillarAt(NOW).sajuYear, high = {};
for (let i = 0; i < 300; i++) {
  const ch = M.compute({ year: 1955 + rnd(55), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: 0, calendar: 'solar', gender: i % 2 ? 'M' : 'F', lon: 126.98 });
  const v = X.build(M, ch, R.SajuData.build(ch, { now: NOW }), { now: NOW });
  if (!v || v.axes.length !== 13) fail('axes');
  v.axes.forEach(a => { if (a.lv === 'high') high[a.k] = (high[a.k] || 0) + 1; a.years.forEach(q => { if (q.y < Y0 || q.y > Y0 + 11) fail('year range'); }); });
  const h = X.consultHtml(v).replace(/<[^>]+>/g, ' ');
  v.axes.filter(a => a.lv === 'low').forEach(a => { if (/sv-use/.test(X.consultHtml({ axes: [a], from: v.from, to: v.to }))) fail('low row shows use line ' + a.k); });
  ['범법·관재', '거짓말·사기', '도박·투기', '유흥·주색', '중독·도피', '분노·폭력', '집착·질투·의심', '갑질·권력욕', '의존·게으름', '정신 불안·자기 파괴', '사기·배신 당함', '돈 떼임·보증 사고', '구설·소송 휘말림', '내가 저지르는 쪽', '당하는 쪽', '상담 참고'].forEach(k => { if (!h.includes(k)) fail('consult missing ' + k); });
}
Object.keys(high).forEach(k => { if (high[k] / 300 >= 0.12) fail('too many high ' + k + ' ' + high[k]); });
console.log('shadow-verdict-sim OK — 300 명 강:', JSON.stringify(high));
