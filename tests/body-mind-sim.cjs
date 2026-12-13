// 상세풀이 '옛 의서로 본 몸과 마음'(report/v2/body-mind.js) 검사 — 2026-12-14
const path = require('path'), fs = require('fs'); global.window = global;
require(path.join(__dirname, '..', 'engine.js'));
const B = require(path.join(__dirname, '..', 'report/v2/body-mind.js')), M = globalThis.Manse; let bad = 0, n = 0; const seen = {};
const fail = m => { bad++; if (bad < 12) console.log('  X', m); };
const BAN = /%|십성|일간|용신|관성|식상|비겁|인성|재성|오행|不壽|暴死|진단합니다|완치|반드시|무조건|[一-龥]/;
const END = /(요|다|죠)[.!?"']*$/;
for (let y = 1950; y <= 2010; y += 3) for (let m = 1; m <= 12; m += 2) {
  const ch = M.compute({ year: y, month: m, day: 1 + (y * m) % 27, hour: (y + m) % 24, minute: 0, calendar: 'solar', leap: false, gender: m % 2 ? 'M' : 'F', city: '서울' }); n++;
  seen[B.read(ch).hi] = 1;
  for (const id of B.CHAPTERS) {
    const h = B.html({ id, readingFeature: { ch, M, name: '테스트', now: Date.UTC(2026, 11, 14) } }); if (!h) { fail(id + ' 비었음'); continue; }
    const body = h.replace(/<p class="bdm-src">[\s\S]*?<\/p>/g, '');
    const t = body.replace(/<[^>]+>/g, ' ');
    if (/undefined|NaN|null/.test(t)) fail(id + ' 빈 값');
    const hit = t.match(BAN); if (hit) fail(id + ' 금지 표현 "' + hit[0] + '"');
    if (/화이 |들뜸가|생각가|근심가|불안가/.test(t)) fail(id + ' 조사');
    (body.match(/<(p|li)[^>]*>[\s\S]*?<\/\1>/g) || []).forEach(x => { const s = x.replace(/<[^>]+>/g, '').trim(); if (s && !END.test(s) && !/^[^.]*$/.test(s)) fail(id + ' 끝맺음: ' + s.slice(-20)); });
    if (!/전문 기관/.test(t)) fail(id + ' 안내 빠짐');
  }
}
if (Object.keys(seen).length < 5) fail('다섯 결이 다 나오지 않음');
// 배우자 기운은 deep-life.js partnerOf 와 같은 규칙(남=재성, 여=관성)
for (const g of ['M', 'F']) { const ch = M.compute({ year: 1988, month: 3, day: 9, hour: 10, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }); const d = M.stemEl(ch.pillars.day.s); const sp = B.spouseEl(ch, { M }); if (!sp || sp.el !== (d + (g === 'M' ? 2 : 3)) % 5) fail('배우자 기운 규칙 ' + g); }
// 같은 사주에서 배우자 두 장이 같은 문장을 되풀이하지 않게
{ const ch = M.compute({ year: 1992, month: 6, day: 23, hour: 1, minute: 0, calendar: 'solar', leap: false, gender: 'M', city: '서울' }); const one = id => B.html({ id, readingFeature: { ch, M, name: '테스트' } }).replace(/<p class="bdm-(note|src)">[\s\S]*?<\/p>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(x => x.length > 15);
  const a = one('timeline_self_29'), b = one('timeline_love_07'); a.forEach(x => { if (b.indexOf(x) >= 0) fail('배우자 두 장 문장 겹침: ' + x.slice(0, 20)); }); }
const rt = fs.readFileSync(path.join(__dirname, '..', 'report/v2/reading-text.js'), 'utf8'), idx = fs.readFileSync(path.join(__dirname, '..', 'report/v2/index.html'), 'utf8');
if (!/R\.BodyMind\.html\(c\)/.test(rt) || !/body-mind\.js\?v=/.test(idx)) fail('연결 없음');
console.log('body-mind-sim: 사주 ' + n + '개 × ' + B.CHAPTERS.length + '장'); if (bad) { console.log('실패 ' + bad); process.exit(1); } console.log('모든 검증 통과');
