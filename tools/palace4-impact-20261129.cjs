// 궁성 보정 4단계(월지 > 일지 > 시지·년지 > 천간) 영향 범위: node tools/palace4-impact-20261129.cjs [사주 수=600]
// PALACE_CFG.mode 'two'(현재) ↔ 'four' 로 같은 명식을 계산해 오행 비율·강약·통합 용신·격국·종격·운 점수 차이를 센다.
const fs = require('fs'), vm = require('vm'), path = require('path');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'), { filename: 'engine.js' });
const M = Manse, N = +process.argv[2] || 600, EL = '목화토금수';
const run = (inp, mode) => { M.PALACE_CFG.mode = mode; const ch = M.compute(inp); const s = M.seunRange(ch, 2026, 2035); return { ch, fits: s.map(x => x.ev.fitScore) }; };
const out = { n: 0, pctMeanAbs: 0, pctMax: 0, maxEl: {}, top1: 0, zone: 0, zoneEx: [], help: 0, helpMax: 0, yong: 0, hee: 0, yongEx: [], gyeok: 0, jong: 0, fitMean: 0, fitMax: 0, fitGrade: 0, fitN: 0 };
const LG = { g: 18, c: -12 }, grade = v => v >= LG.g ? 'good' : v > LG.c ? 'ok' : 'care';
for (let i = 0; i < N; i++) {
  const inp = { year: 1950 + (i * 7) % 62, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: i % 13 === 0 ? null : (i * 3) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' };
  const a = run(inp, 'two'), b = run(inp, 'four'); out.n++;
  const pa = a.ch.weights.pct, pb = b.ch.weights.pct;
  pa.forEach((v, e) => { const d = Math.abs(v - pb[e]); out.pctMeanAbs += d / 5; if (d > out.pctMax) { out.pctMax = d; out.maxEl = { i, el: EL[e], from: +v.toFixed(1), to: +pb[e].toFixed(1) }; } });
  const top = p => p.indexOf(Math.max(...p)); if (top(pa) !== top(pb)) out.top1++;
  if (a.ch.strength.zone !== b.ch.strength.zone) { out.zone++; if (out.zoneEx.length < 5) out.zoneEx.push(a.ch.strength.zone + '→' + b.ch.strength.zone); }
  const dh = Math.abs(a.ch.strength.help - b.ch.strength.help); out.help += dh; out.helpMax = Math.max(out.helpMax, dh);
  const ua = a.ch.unified, ub = b.ch.unified;
  if (ua.yong !== ub.yong) { out.yong++; if (out.yongEx.length < 5) out.yongEx.push(EL[ua.yong] + '→' + EL[ub.yong]); }
  if (ua.hee !== ub.hee) out.hee++;
  if (JSON.stringify(ua.gyeok && ua.gyeok.name || ua.gyeok) !== JSON.stringify(ub.gyeok && ub.gyeok.name || ub.gyeok)) out.gyeok++;
  if (JSON.stringify(ua.jong) !== JSON.stringify(ub.jong)) out.jong++;
  a.fits.forEach((v, k) => { const d = Math.abs(v - b.fits[k]); out.fitMean += d; out.fitN++; out.fitMax = Math.max(out.fitMax, d); if (grade(v) !== grade(b.fits[k])) out.fitGrade++; });
}
M.PALACE_CFG.mode = 'two';
const r = x => +x.toFixed(2);
console.log(JSON.stringify({
  명식: out.n, '오행 비율 평균 변화(%p)': r(out.pctMeanAbs / out.n), '오행 비율 최대 변화(%p)': r(out.pctMax), 최대변화예: out.maxEl,
  '가장 강한 오행 바뀜': out.top1, '강약 구간 바뀜': out.zone, 강약예: out.zoneEx, '돕는 힘 평균 변화(%p)': r(out.help / out.n), '돕는 힘 최대 변화': r(out.helpMax),
  '통합 용신 바뀜': out.yong, 용신예: out.yongEx, '희신 바뀜': out.hee, '격국 바뀜': out.gyeok, '종격 판정 바뀜': out.jong,
  '세운 흐름 점수 평균 변화': r(out.fitMean / out.fitN), '세운 흐름 점수 최대 변화': r(out.fitMax), '세운 등급(좋음·무난·조심) 바뀐 해': out.fitGrade + '/' + out.fitN,
}, null, 1));
