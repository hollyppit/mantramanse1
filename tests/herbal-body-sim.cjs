// 동의보감·본초강목 몸 밥상(report/v2/herbal-body.js) 검사 — 2026-12-14
const assert = require('assert'); const path = require('path');
global.window = global; require(path.join(__dirname, '..', 'engine.js'));
const D = require(path.join(__dirname, '..', 'report/v2/herbal-foods-data.js'));
const H = require(path.join(__dirname, '..', 'report/v2/herbal-body.js'));
const M = globalThis.Manse; let bad = 0; const fail = (m) => { bad++; if (bad < 15) console.log('  X', m); };
// 자료: 병 이름·독·치료 단정이 고객 문장에 없어야
const BANNED = /종기|고름|치질|황달|이질|곽란|독이|유산|낫는다|완치|치료한다|진단|소갈|번갈|오장|undefined|NaN|%/;
assert(D.foods.length >= 70, '음식 수 ' + D.foods.length);
D.foods.forEach(f => { [f.dongui, f.bencao, f.caution].forEach(t => { if (t && BANNED.test(t)) fail(f.name + ' 문장: ' + t); if (t && !/(요|요\.)$/.test(t)) fail(f.name + ' 해요체 아님: ' + t); }); if (!f.dongui && !f.bencao) fail(f.name + ' 옛 기록 없음'); });
const SD = { usefulElements: { yong: '수', fallback: false } };
let n = 0, cold = 0, hot = 0, mid = 0;
for (let y = 1950; y <= 2010; y += 3) for (let m = 1; m <= 12; m += 2) {
  const ch = M.compute({ year: y, month: m, day: 1 + (y * m) % 27, hour: (y + m) % 24, minute: 0, calendar: 'solar', leap: false, gender: m % 2 ? 'M' : 'F', city: '서울' });
  const b = H.body(ch, SD); n++; b.temp === 'cold' ? cold++ : b.temp === 'hot' ? hot++ : mid++;
  const fe = { ch, sd: SD, now: Date.UTC(2026, 11, 14), name: '테스트' };
  ['timeline_self_35', 'timeline_self_h2', 'timeline_self_h4'].forEach(id => {
    const h = H.html({ id, readingFeature: fe }); if (!h) return fail(y + '-' + m + ' ' + id + ' 비었음');
    const t = h.replace(/<[^>]+>/g, ''); if (BANNED.test(t)) fail(id + ' 금지어 ' + (t.match(BANNED) || [])[0]);
    if (/ 로 드러날|undefined기운/.test(t)) fail(id + ' 띄어쓰기/빈 값');
  });
  const sk = {}; const g1 = H.pick(b, {}, 4, sk);
  if (g1.length < 3) fail(y + '-' + m + ' ① 음식 ' + g1.length);
  g1.forEach(f => { if (f.contested) fail('엇갈리는 음식 사용 ' + f.name); if (b.temp === 'cold' && /한|량/.test(f.nature)) fail('찬 사주에 찬 음식 ' + f.name); if (b.temp === 'hot' && /온|열/.test(f.nature)) fail('더운 사주에 뜨거운 음식 ' + f.name); });
  const meal = H.html({ id: 'timeline_self_35', readingFeature: fe });
  if (!/체질/.test(meal) || !/드러날 수 있어요/.test(meal)) fail('근거 사슬 없음');
}
console.log('herbal-body-sim: 사주 ' + n + '개(찬 ' + cold + ' · 더운 ' + hot + ' · 고른 ' + mid + ') · 음식 ' + D.foods.length + '개');
if (bad) { console.log('실패 ' + bad); process.exit(1); } console.log('모든 검증 통과');
