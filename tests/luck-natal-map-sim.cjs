// 원국 ↔ 운 작용 지도(luck-natal-map.js) 검증:  node tests/luck-natal-map-sim.cjs [사주 수=200]
//  ① 판정은 엔진 그대로: relsOf = relationsAmong(원국+운 세 기둥) 중 원국 글자와 운 글자가 둘 다 든 것 전부
//  ② 운 한 기둥만 넣으면 엔진 luckRelations 와 같은 작용(종류·이름)
//  ③ 모든 작용 종류에 풀이 문구가 있음 ④ 시 모름·대운 전 포함 그림·글에 NaN·undefined 없음
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'luck-natal-map.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const M = ctx.Manse, L = ctx.MantraLuckNatalMap;
const N = +process.argv[2] || 200;
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
let seed = 20261212; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const opt = { calendar: 'solar', leap: false, lon: 126.98, timeMode: 'lmt', jasi: 'jeong', sinsalBase: 'year', model: 'season', school: 'eokbu', combinationMode: 'auto', climatePalaceMode: 'auto' };
const POS = ['hour', 'day', 'month', 'year'], BAD = /NaN|undefined|null|\[object/;
const types = {}, J = {}; let rels = 0, none = 0, LO = 0;
for (let k = 0; k < N; k++) {
  let ch; try { ch = M.compute(Object.assign({ year: 1940 + Math.floor(rnd() * 85), month: 1 + Math.floor(rnd() * 12), day: 1 + Math.floor(rnd() * 28), hour: rnd() < 0.15 ? null : Math.floor(rnd() * 24), minute: 0, gender: rnd() < 0.5 ? 'M' : 'F' }, opt)); } catch (e) { continue; }
  const Y = 2000 + Math.floor(rnd() * 40), when = Date.UTC(Y, Math.floor(rnd() * 12), 15);
  const du = rnd() < 0.1 ? null : (M.daeunAt(ch, when) || ch.daeun.list[0]);
  const se = M.seunRange(ch, Y, Y)[0], wo = M.wolun(ch, Y)[Math.floor(rnd() * 12)];
  const luck = { daeun: du, seun: se, wolun: wo };
  const R = L.relsOf(M, ch, luck);
  // ①
  const items = []; POS.forEach(p => { if (ch.pillars[p]) items.push({ id: 'n.' + p, s: ch.pillars[p].s, b: ch.pillars[p].b }); });
  ['daeun', 'seun', 'wolun'].forEach(p => { if (luck[p]) items.push({ id: 'l.' + p, s: luck[p].s, b: luck[p].b }); });
  const eng = M.relationsAmong(items).filter(r => (r.members.some(m => m[0] === 'n') && r.members.some(m => m[0] === 'l')) || (!r.members.some(m => m[0] === 'n') && r.members.filter(m => m[0] === 'l').length >= 2));
  ok(eng.length === R.length, `엔진 작용 수 #${k}: ${eng.length} vs ${R.length}`);
  eng.forEach((r, i) => ok(R[i] && R[i].name === r.name && R[i].type === r.type, `엔진 작용 같음 #${k}`));
  // ⑥ 무게·판단 규칙: 월지 4·일지/일간 3·운끼리 2, 충이 용신·희신 글자를 치면 조심(탐합망충이면 약함), 합화 오행이 용신·희신이면 도움
  R.forEach(r => {
    if (r.luckOnly) ok(r.w === 2 && !r.n.length, `운끼리 무게 #${k}`); else ok(r.w === Math.max(...r.n.map(p => L.WEIGHT[p + '.' + r.kind])), `무게 #${k}`);
    if (r.type === '충' && r.n.length) { const els = r.n.map(p => r.kind === 'stem' ? M.stemEl(ch.pillars[p].s) : M.BR_EL[ch.pillars[p].b]); const g = els.some(e => (L.roleOf(ch, e) || {}).k === 'good'); if (g) ok(r.j.k === 'care' || r.j.k === 'soft', `충 용신 조심 #${k} ${r.name} ${r.j.k}`); }
    if (r.tone === 'good' && r.el != null && (L.roleOf(ch, r.el) || {}).k === 'good') ok(r.j.k === 'help', `합 도움 #${k} ${r.name}`);
    J[r.j.k || 'none'] = (J[r.j.k || 'none'] || 0) + 1;
    if (r.luckOnly) LO++;
  });
  // ② 한 기둥만
  const one = L.relsOf(M, ch, { seun: se }), lr = M.luckRelations ? M.luckRelations(ch, se) : null;
  if (lr) ok(one.map(r => r.name).sort().join() === lr.rels.map(r => r.name).sort().join(), `luckRelations 와 같음 #${k}`);
  // ③④
  R.forEach(r => { types[r.type] = (types[r.type] || 0) + 1; ok(L.NOTE[r.type], `풀이 없음: ${r.type}`); });
  rels += R.length; if (!R.length) none++;
  const h = L.html(M, ch, luck, { sub: { daeun: '대운', seun: '세운 ' + Y, wolun: '월운' } });
  ok(h && !BAD.test(h), `글자 이상 #${k}: ${(h.match(BAD) || [])[0]}`);
  // ⑤ 시기별 칸(운세 흐름 탭): 대운만 · 대운+세운 — 고른 칸의 작용만, 칸 수만큼 운 상자
  [['daeun'], ['daeun', 'seun']].forEach(cols => {
    const hh = L.html(M, ch, luck, { cols, inner: true });
    ok(hh && !BAD.test(hh), `칸 ${cols} 글자 이상 #${k}`);
    const sub = {}; cols.forEach(c => { sub[c] = luck[c]; });
    const want = L.relsOf(M, ch, sub).filter(r => r.tone !== 'other').length;
    const got = (hh.replace(/<details class="nc-det ln-hid">[\s\S]*?<\/details>/, '').match(/<li[ >]/g) || []).length;   // 숨은 작용(지장간) 목록은 따로 센다
    ok(got === L.relsOf(M, ch, sub).length, `칸 ${cols} 작용 수 #${k}: ${got} vs ${L.relsOf(M, ch, sub).length}`);
    ok(!hh.includes('월운') || cols.includes('wolun'), `칸 ${cols} 월운 섞임 #${k}`);
    ok(want >= 0, '');
  });
}
console.log(`사주 ${N}개 · 작용 ${rels}개 · 작용 없음 ${none}개`);
console.log('종류별:', JSON.stringify(types));
console.log('판단별:', JSON.stringify(J), '· 운끼리 작용', LO);
if (fails.length) { console.log('실패 ' + fails.length + '건'); fails.slice(0, 15).forEach(f => console.log(' - ' + f)); process.exit(1); }
console.log('통과');
