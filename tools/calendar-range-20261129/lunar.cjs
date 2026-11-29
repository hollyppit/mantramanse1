// 한국천문연구원 기반 음력 자료(korean-lunar-calendar 0.4.0 의 KOREAN_LUNAR_DATA 숫자 표만 글자로 읽음 — 라이브러리 코드는 실행하지 않음)
// → 엔진 LUNAR 형식 [음력 1월 1일 JDN, 윤달(0=없음), 큰달 비트(달 순서대로), 달 수] base36.
// 사용: node lunar.cjs <엔진 경로> <klc mjs 경로> <출력 json>
const fs = require('fs');
const [, , ENGINE, KLC, OUT] = process.argv;
const txt = fs.readFileSync(KLC, 'utf8');
const block = txt.slice(txt.indexOf('KOREAN_LUNAR_DATA: ['), txt.indexOf(']', txt.indexOf('KOREAN_LUNAR_DATA: [')));
const DATA = block.replace('KOREAN_LUNAR_DATA: [', '').split(',').map(s => s.trim()).filter(Boolean).map(Number);
if (DATA.some(v => !Number.isFinite(v))) throw new Error('숫자 아닌 값');
const BASE = 1000;
const leapOf = v => v >> 12 & 15, yearDays = v => v >> 17 & 511;
function row(y, startJ) {
  const v = DATA[y - BASE], leap = leapOf(v), months = [];
  for (let m = 1; m <= 12; m++) { months.push((v >> (12 - m) & 1) ? 1 : 0); if (leap === m) months.push((v >> 16 & 1) ? 1 : 0); }
  let bits = 0; months.forEach((b, i) => { if (b) bits |= 1 << i; });
  const days = months.reduce((a, b) => a + 29 + b, 0);
  if (days !== yearDays(v)) throw new Error('일수 불일치 ' + y + ' ' + days + ' ' + yearDays(v));
  return { startJ, leap, bits, n: months.length, days };
}
const src = fs.readFileSync(ENGINE, 'utf8');
const y0 = +src.match(/"y0":(\d+)/)[1];
const L = src.match(/"lunar":"([^"]*)"/)[1].split(';').map(r => r.split(',').map(s => parseInt(s, 36)));
// 1900년 시작 JDN 으로 1000년 시작 JDN 을 맞춘다
let sum = 0; for (let y = BASE; y < 1900; y++) sum += yearDays(DATA[y - BASE]);
const start1000 = L[1900 - y0][0] - sum;
// 대조: 1900~2050
let j = start1000, bad = 0, n = 0; const rows = {};
for (let y = BASE; y <= 2050; y++) {
  const r = row(y, j); rows[y] = r; j += r.days;
  if (y >= 1900) { const e = L[y - y0]; n++; if (!e || e[0] !== r.startJ || e[1] !== r.leap || e[2] !== r.bits || e[3] !== r.n) { bad++; if (bad < 20) console.log('불일치', y, e, [r.startJ, r.leap, r.bits, r.n]); } }
}
console.log('대조 1900~2050:', n, '해 중 불일치', bad);
const out = []; for (let y = BASE; y < y0; y++) { const r = rows[y]; out.push([r.startJ, r.leap, r.bits, r.n].map(v => v.toString(36)).join(',')); }
// 1899년(엔진 표 첫 해)도 대조
const r99 = rows[1899], e99 = L[0]; console.log('1899 대조', JSON.stringify(e99) === JSON.stringify([r99.startJ, r99.leap, r99.bits, r99.n]));
fs.writeFileSync(OUT, JSON.stringify({ from: BASE, rows: out.slice(0, 1899 - BASE) }));
console.log('생성', 1899 - BASE, '해(1000~1898)', '1000년 음력 1월 1일 JDN', start1000);
