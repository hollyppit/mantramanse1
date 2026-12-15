// 가족·인생 시기·돈·일·이동 솔직 판정(life-verdict.js) — 만세력 전용, 분포·문구 점검
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
require(path.join(ROOT, 'engine.js')); require(path.join(ROOT, 'report/v2/saju-data.js')); require(path.join(ROOT, 'life-verdict.js'));
const X = globalThis.MantraLife, M = globalThis.Manse;
const fail = m => { console.error('FAIL ' + m); process.exit(1); };
const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!/life-verdict\.js\?v=/.test(idx) || !/\$\{lifeCard\(ch\)\}/.test(idx)) fail('index.html 연결 없음');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
// 2026-12-16 상세풀이 1단계: report/v2/index.html·life-reading.js 만 쓸 수 있다(쉬운 말 층). 2026-12-16 신년운세 서버 조립(report/newyear/honest.js·node-loader.js)도 허용. 그 밖의 고객 화면은 안 됨
walk(path.join(ROOT, 'report')).filter(f => /\.(html|js)$/.test(f) && !/report[\\/]v2[\\/](index\.html|life-reading\.js)$/.test(f) && !/report[\\/]newyear[\\/](honest|node-loader)\.js$/.test(f)).forEach(f => { if (/life-verdict|MantraLife\b/.test(fs.readFileSync(f, 'utf8'))) fail('고객 화면에서 불러옴: ' + f); });
let seed = 11; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const NOW = Date.UTC(2026, 11, 16), hi = {}, cap = {};
for (let i = 0; i < 200; i++) {
  const ch = M.compute({ year: 1955 + rnd(55), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: 0, calendar: 'solar', gender: i % 2 ? 'M' : 'F', lon: 126.98 });
  const v = X.build(M, ch, globalThis.ReportV2.SajuData.build(ch, { now: NOW }), { now: NOW });
  if (!v || v.family.length !== 3 || v.life.stage.length !== 3) fail('구조');
  [...v.family, v.life.lonely, v.money.loss, v.move].forEach(a => { if (a.lv === 'high') hi[a.k] = (hi[a.k] || 0) + 1; if (a.lv === 'low' && a.years.length) fail('약인데 해 표시 ' + a.k); });
  cap[v.money.cap] = (cap[v.money.cap] || 0) + 1;
  const h = X.consultHtml(v).replace(/<[^>]+>/g, ' ');
  ['가족 인연', '인생 시기', '부모 인연', '형제·자매', '자녀가 속 썩임', '언제 풀리나', '말년 고독', '재물 그릇', '큰 손실', '해고·좌천·관재', '승진·발탁', '이동·이주', '약한 곳', '사고·수술 조심 해', '시험·합격·자격', '집 장만·부동산', '귀인 만나는 해', '상담 참고'].forEach(k => { if (!h.includes(k)) fail('문구 없음 ' + k); });
  if (/undefined|NaN|%[^)]*—?\s*$/.test(h) && /undefined|NaN/.test(h)) fail('undefined/NaN');
  if (/사망|수명/.test(h.replace('수명·사망 시기는 다루지 않습니다', ''))) fail('수명·사망 문구');
  if (v.move.lv === 'low' && v.abroad) fail('정착형인데 해외');
}
Object.keys(hi).forEach(k => { if (hi[k] / 200 >= 0.15) fail('강 너무 많음 ' + k + ' ' + hi[k]); });
if (!cap.big || !cap.small) fail('그릇 한쪽으로 쏠림 ' + JSON.stringify(cap));
console.log('life-verdict-sim OK — 200 명 강:', JSON.stringify(hi), '그릇:', JSON.stringify(cap));
