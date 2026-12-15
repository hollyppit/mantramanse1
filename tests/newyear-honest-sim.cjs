// 신년운세 '솔직하게, 올해' 카드(report/newyear/honest.js) 검사: node tests/newyear-honest-sim.cjs
// 분야 장 네 곳(재물·직업·인연·건강)에 절이 하나씩 붙는지, 금지어·명리 용어·% 없는지, 나이에 안 맞는 카드(결혼·자녀·부부)가 없는지, 판정 파일이 없으면 장이 그대로인지
'use strict';
const assert = require('assert'), path = require('path');
const G = require(path.join(__dirname, '..', 'report/newyear/node-loader.js'));
const BAN = /바람|외도|불륜|범죄|도박|거짓말|폭력|집착|의존|중독|\d+\s*%|편관|정관|편재|정재|상관|식신|비견|겁재|편인|정인|일지|시주|대운|세운|12운성|용신|재다신약|군겁쟁재|그릇/;
const tally = {}; let n = 0;
for (let i = 0; i < 160; i++) {
  const birth = { year: 1940 + (i * 7) % 70, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, calendar: 'solar', gender: i % 2 ? 'M' : 'F' };
  if (i % 9) { birth.hour = (i * 3) % 24; birth.minute = 0; }
  const r = G.NewyearCompose.compose({ birth, targetYear: 2027, mode: 'public' }), age = 2027 - birth.year; n++;
  ['wealth', 'career', 'love', 'health'].forEach(id => {
    const c = r.chapters.find(x => x.id === id); assert(c, id + ' 장 없음');
    const vs = (c.sections || []).filter(s => s.id === 'honest').flatMap(s => s.paras).concat((c.paras || []).filter(p => p.role === 'verdict'));
    assert.strictEqual(vs.length, 1, id + ' 솔직 절이 ' + vs.length + '개');
    const v = vs[0]; assert(v.cards.length >= 1, id + ' 카드 없음');
    v.cards.forEach(k => { const t = [k.label, k.key, k.text, k.tip].join(' '); if (BAN.test(t)) assert.fail(id + ' 금지어: ' + t.match(BAN)[0] + ' · ' + t);
      tally[id + ':' + k.label] = (tally[id + ':' + k.label] || 0) + 1;
      if (age < 20) assert(!/결혼|부부|자녀|이성/.test(k.label), '나이 ' + age + ' 에 ' + k.label);
      if (age > 62) assert(!/오르는 해|흔들리는 해/.test(k.label), '나이 ' + age + ' 에 ' + k.label); });
  });
}
// 판정 파일이 없으면 절 없이 그대로
const keep = G.NewyearHonest; G.NewyearHonest = null;
const r0 = G.NewyearCompose.compose({ birth: { year: 1990, month: 3, day: 3, calendar: 'solar', gender: 'F' }, targetYear: 2027, mode: 'public' });
assert(!JSON.stringify(r0.chapters).includes('"verdict"'), '판정 없을 때도 솔직 절이 생김'); G.NewyearHonest = keep;
console.log('newyear-honest-sim ok: ' + n + '명 × 분야 4장, 카드 종류 ' + Object.keys(tally).length + ' — ' + JSON.stringify(tally));
// 2026-12-16 안내 한 줄은 카드 색에 맞춘다: 좋음 카드만 있을 때 '막아 두자'가 나오지 않게
{
  const NH = globalThis.NewyearHonest;
  const note = cs => NH.section({ wealth: cs }, 'wealth').paras[0].note;
  const g = { tone: 'good', label: '집·계약', key: 'x', text: '', tip: '' }, w = { tone: 'warn', label: '관계', key: 'y', text: '', tip: '' };
  if (/막아/.test(note([g]))) { console.error('FAIL 좋음만인데 막아 두자'); process.exit(1); }
  if (!/막아/.test(note([w]))) { console.error('FAIL 조심 안내 빠짐'); process.exit(1); }
  if (!/좋은 신호는 잡고/.test(note([g, w]))) { console.error('FAIL 섞임 안내'); process.exit(1); }
  console.log('newyear-honest-sim 안내 한 줄 PASS');
}// 2026-12-16 어린이(19살 아래)에게는 돈·직장·연애·자녀 카드가 나오지 않는다(10살에게 '아이 일로 마음 쓸 해'가 나오던 것 — 표본이 1940~2009년생뿐이라 못 잡았음)
{
  let kids = 0;
  for (let y = 2009; y <= 2024; y++) for (const mo of [1, 4, 7, 10]) for (const gd of ['M', 'F']) {
    const r = G.NewyearCompose.compose({ birth: { year: y, month: mo, day: 1 + (y % 27), hour: 8, minute: 0, gender: gd, calendar: 'solar' }, targetYear: 2027, mode: 'public' }); kids++;
    ['wealth', 'career', 'love'].forEach(id => {
      const c = r.chapters.find(x => x.id === id), h = c && (c.sections || []).find(s => s.id === 'honest');
      const bad = h ? h.paras[0].cards.filter(k => k.tone !== 'calm' && !/시험|도와주는/.test(k.label)) : [];
      if (bad.length) { console.error('FAIL ' + y + '년생에게 ' + id + ' 카드: ' + bad.map(k => k.label).join(',')); process.exit(1); }
    });
  }
  console.log('newyear-honest-sim 어린이 거름 PASS (' + kids + '명)');
}
// 2026-12-16 마음 다루기 절(honest-mind): 솔직 절 바로 뒤, 올해 카드가 고른 것만, 감정 칩·문장 목록 모양, 금지어 없음, 이성 관계 없음
{
  let n = 0, items = 0;
  for (let i = 0; i < 160; i++) {
    const birth = { year: 1950 + (i * 7) % 55, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3) % 24, minute: 0, calendar: 'solar', gender: i % 2 ? 'M' : 'F' };
    const r = G.NewyearCompose.compose({ birth, targetYear: 2027, mode: 'public' });
    ['wealth', 'career', 'love', 'health'].forEach(id => {
      const c = r.chapters.find(x => x.id === id), ss = c.sections || [], hi = ss.findIndex(s => s.id === 'honest'), mi = ss.findIndex(s => s.id === 'honest-mind');
      if (mi < 0) return; n++;
      if (mi !== hi + 1) { console.error('FAIL 마음 절이 솔직 절 바로 뒤가 아님 ' + id); process.exit(1); }
      const hc = ss[hi].paras[0].cards.filter(k => k.tone !== 'calm' && !/^평소 /.test(k.label));
      ss[mi].paras[0].items.forEach(x => { items++;
        if (!x.emo.length || !x.mind.length || !x.act.length) { console.error('FAIL 마음 카드 모양 ' + id); process.exit(1); }
        const t = [x.label, x.key, x.emo.join(' '), x.mind.join(' '), x.act.join(' ')].join(' ');
        if (BAN.test(t)) { console.error('FAIL 마음 카드 금지어 ' + t.match(BAN)[0]); process.exit(1); }
        if (/이성/.test(x.label)) { console.error('FAIL 이성 관계 마음 카드'); process.exit(1); }
        x.mind.concat(x.act).forEach(l => { if (/\.\s/.test(l)) { console.error('FAIL 한 줄에 두 문장: ' + l); process.exit(1); } }); });
      if (!hc.length) { console.error('FAIL 올해 카드 없이 마음 절 ' + id); process.exit(1); }
    });
  }
  if (n < 40) { console.error('FAIL 마음 절이 너무 드묾 ' + n); process.exit(1); }
  console.log('newyear-honest-sim 마음 다루기 PASS (절 ' + n + '개, 카드 ' + items + '장)');
}
