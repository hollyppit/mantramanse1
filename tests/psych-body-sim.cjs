// 심리 솔루션 '몸과 마음의 결'(psych-body.js) 검사 — 2026-12-14
const path = require('path'), fs = require('fs'); global.window = global;
require(path.join(__dirname, '..', 'engine.js'));
const P = require(path.join(__dirname, '..', 'psych-body.js')), M = globalThis.Manse; let bad = 0, n = 0; const seen = {};
const fail = m => { bad++; if (bad < 10) console.log('  X', m); };
const BAN = /不壽|暴死|欺紿|戮死|진단합니다|치료됩니다|완치|%\s*확률/;
for (let y = 1950; y <= 2010; y += 3) for (let m = 1; m <= 12; m += 2) {
  const ch = M.compute({ year: y, month: m, day: 1 + (y * m) % 27, hour: (y + m) % 24, minute: 0, calendar: 'solar', leap: false, gender: m % 2 ? 'M' : 'F', city: '서울' }); n++;
  const h = P.html(M, ch, { now: Date.UTC(2026, 11, 14) }); if (!h) { fail(y + '-' + m + ' 비었음'); continue; }
  const t = h.replace(/<[^>]+>/g, '');
  if (/undefined|NaN|null/.test(t)) fail(y + '-' + m + ' 빈 값');
  if (BAN.test(t)) fail(y + '-' + m + ' 금지 표현');
  if (!/欲治其疾/.test(t) || !/사주로는 정할 수 없어요/.test(t) || !/진단이 아니에요/.test(t)) fail(y + '-' + m + ' 근거·안내 빠짐');
  if (/같은 [^\s]*[一-龥]에도/.test(t)) fail(y + '-' + m + ' 한자 감정 이름 그대로');
  seen[P.read(ch).hi] = 1;
}
if (Object.keys(seen).length < 5) fail('오형 다섯 가지가 다 나오지 않음 ' + Object.keys(seen));
const v = fs.readFileSync(path.join(__dirname, '..', 'psych-view.js'), 'utf8'), idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
if (!/MantraPsychBody\.html/.test(v) || !/psych-body\.js\?v=/.test(idx)) fail('연결 없음');
console.log('psych-body-sim: 사주 ' + n + '개'); if (bad) { console.log('실패 ' + bad); process.exit(1); } console.log('모든 검증 통과');
