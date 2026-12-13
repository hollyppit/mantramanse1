// 만세력 오행·강약 탭 '오행으로 본 체질과 식재료'(herbal-view.js) 검사 — 2026-12-14
const path = require('path'), fs = require('fs'); global.window = global;
require(path.join(__dirname, '..', 'engine.js')); require(path.join(__dirname, '..', 'report/v2/herbal-foods-data.js')); require(path.join(__dirname, '..', 'report/v2/herbal-body.js'));
const V = require(path.join(__dirname, '..', 'herbal-view.js')), M = globalThis.Manse; let bad = 0, n = 0;
const fail = m => { bad++; if (bad < 10) console.log('  X', m); };
for (let y = 1950; y <= 2010; y += 4) for (let m = 1; m <= 12; m += 3) {
  const ch = M.compute({ year: y, month: m, day: 2 + (y * m) % 26, hour: (y + m) % 24, minute: 0, calendar: 'solar', leap: false, gender: m % 2 ? 'M' : 'F', city: '서울' }); n++;
  const h = V.html(M, ch, {}); if (!h) { fail(y + '-' + m + ' 비었음'); continue; }
  const t = h.replace(/<[^>]+>/g, '');
  if (/undefined|NaN|null/.test(t)) fail(y + '-' + m + ' 빈 값');
  if (!/동의보감/.test(t) || !/五入/.test(t) || !/전문 의료기관/.test(t)) fail(y + '-' + m + ' 근거·안내 빠짐');
  if ((h.match(/<tr>/g) || []).length < 4) fail(y + '-' + m + ' 식재료 줄 적음');
}
const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
if (!/herbal-view\.js\?v=/.test(idx) || !/MantraHerbalView\.html\(M, ch/.test(idx)) fail('index.html 연결 없음');
console.log('herbal-view-sim: 사주 ' + n + '개'); if (bad) { console.log('실패 ' + bad); process.exit(1); } console.log('모든 검증 통과');
