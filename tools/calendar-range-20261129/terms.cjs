// 24절기 시각 계산(astronomy-engine) → 엔진 TERMS 형식(1900-01-01 UTC 기준 분, base36). 사용: node terms.cjs <엔진 경로> <출력 json>
const path = require('path'), fs = require('fs');
const A = require(path.join(__dirname, '..', 'astro-pkg', 'x', 'package', 'astronomy.js'));
const [, , ENGINE, OUT] = process.argv;
const EPOCH = Date.UTC(1900, 0, 1);
function yearTerms(y) {
  const out = [];
  for (let k = 0; k < 24; k++) {
    const lon = (285 + 15 * k) % 360;
    // 소한(285°)은 1월 초. k번째 절기는 대략 1월 1일 + 15.2k일 근처 → 그 10일 전부터 찾는다
    const start = new Date(Date.UTC(2000, 0, 1)); start.setUTCFullYear(y); start.setUTCDate(start.getUTCDate() + Math.floor(15.2 * k) - 10);
    const t = A.SearchSunLongitude(lon, start, 25);
    if (!t) throw new Error('not found ' + y + ' ' + k);
    out.push(Math.round((t.date.getTime() - EPOCH) / 60000));
  }
  return out;
}
// 1) 대조: 엔진 표 1900~2100
const src = fs.readFileSync(ENGINE, 'utf8');
const y0 = +src.match(/"y0":(\d+)/)[1];
const T = src.match(/"terms":"([^"]*)"/)[1].split(';').map(r => r.split(',').map(s => parseInt(s, 36)));
let max = 0, sum = 0, n = 0, worst = null;
for (let y = 1900; y <= 2100; y += 1) {
  const a = yearTerms(y), b = T[y - y0];
  a.forEach((v, i) => { const d = Math.abs(v - b[i]); sum += d; n++; if (d > max) { max = d; worst = [y, i, v, b[i]]; } });
}
console.log('대조 1900~2100: 평균 차이', (sum / n).toFixed(2), '분, 최대', max, '분', JSON.stringify(worst));
// 2) 999~1898 생성
const rows = [];
for (let y = 999; y < y0; y++) rows.push(yearTerms(y).map(v => v.toString(36)).join(','));
fs.writeFileSync(OUT, JSON.stringify({ from: 999, rows }));
console.log('생성', rows.length, '해');
