// 여러 명 궁합 '자세히 보기'(2026-12-16) 검증:  node tests/group-detail-sim.cjs [무리 수=160]
//  ① 모든 무리에 무리 성격·사람별 역할·이럴 땐 이 사람이 나온다 ② 사람 순서를 바꿔도 사람별 결과(이름 기준)가 같다
//  ③ 문장 빈칸·금지 표현·undefined 없음 ④ 역할·무리 성격이 한쪽으로 쏠리지 않는다 ⑤ 화면 HTML(상세풀이·만세력 공용)에 빈칸 없음
//  ⑥ 상세풀이·만세력 화면이 이 공용 화면을 부른다
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'compat-pair.js', 'luck-grade.js', 'luck-element-theme.js', 'compat-group.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const M = ctx.Manse, P = ctx.PairCompat, GC = ctx.GroupCompat;
const N = +process.argv[2] || 160;
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
let seed = 20261216; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const opt = { calendar: 'solar', leap: false, lon: 126.98, timeMode: 'lmt', jasi: 'jeong', sinsalBase: 'year', model: 'season', school: 'eokbu', combinationMode: 'auto', climatePalaceMode: 'auto' };
const mk = (y, m, d, h, g) => M.compute(Object.assign({ year: y, month: m, day: d, hour: h, minute: 0, gender: g }, opt));
const charts = [];
while (charts.length < 70) { try { charts.push(mk(1945 + Math.floor(rnd() * 78), 1 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 28), rnd() < 0.1 ? null : Math.floor(rnd() * 24), rnd() < 0.5 ? 'M' : 'F')); } catch (e) { } }
const NOW = Date.UTC(2026, 11, 16, 3);
const RELS = Object.keys(P.REL_TYPES);
const NAMES = ['가람', '나래', '다온', '라희', '마루', '바다'];
const BAN = /안 맞는|맞지 않는 사람|상극|최악|나쁜 사람|원수|헤어질|반드시|확률|성공률|피해야 할 사람|NaN|undefined|null|\[object/;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const st = { roles: {}, chars: {}, bestEmpty: 0, people: 0, care: 0, fills: 0, sitNone: 0, sit: 0 };
for (let k = 0; k < N; k++) {
  const size = 3 + (k % 4);
  const idx = []; while (idx.length < size) { const i = Math.floor(rnd() * charts.length); if (!idx.includes(i)) idx.push(i); }
  const rel = RELS[k % RELS.length];
  const mem = idx.map((i, j) => ({ id: 'p' + i, name: k % 7 === 0 && j === 0 ? '나' : NAMES[j], ch: charts[i], me: j === 0 }));
  const r = GC.evaluate(M, mem, rel, { now: NOW });
  ok(r.ok, '계산 실패'); if (!r.ok) continue;
  const D = r.detail;
  ok(D && D.character && D.people && D.sit, '자세히 보기 없음'); if (!D) continue;
  ok(D.people.length === size, '사람 수');
  ok(D.sit.length === 5, '상황 5개');
  ok(D.character.title && D.character.shine && D.character.clash, '무리 성격 빈칸');
  st.chars[D.character.title] = (st.chars[D.character.title] || 0) + 1;
  D.people.forEach(x => {
    st.people++; st.roles[x.role] = (st.roles[x.role] || 0) + 1;
    if (!x.best.line) st.bestEmpty++;
    if (x.care) { st.care++; ok(x.care.with !== x.best.with, '잘 맞는 사람 = 맞춰 갈 사람'); ok(x.care.score < GC.BAND.good, '맞춰 갈 사람 점수'); }
    if (x.fills.length) st.fills++;
    ok(x.tip && x.roleT && x.elRole, '사람 카드 빈칸');
    ok(x.best.with !== x.i, '자기 자신');
    ok(!/(^|[\s·(])나가 /.test(x.best.line + ' ' + (x.care ? x.care.line : '') + ' ' + x.tip), "'나가' 고침 누락");
  });
  D.sit.forEach(s => { st.sit++; if (s.by < 0) st.sitNone++; });
  // ② 순서 바꾸기 → 이름 기준으로 같은 결과
  const rev = mem.slice().reverse(), r2 = GC.evaluate(M, rev, rel, { now: NOW });
  const byName = (rr) => { const o = {}; rr.detail.people.forEach(x => { o[rr.people[x.i].name] = [x.role, x.avg, rr.people[x.best.with].name, x.best.score, x.care ? rr.people[x.care.with].name : '-', x.fills.join()]; }); return JSON.stringify(Object.keys(o).sort().map(n => [n, o[n]])); };
  ok(byName(r) === byName(r2), '순서를 바꾸면 사람별 결과가 달라짐');
  ok(r.detail.character.title === r2.detail.character.title, '순서를 바꾸면 무리 성격이 달라짐');
  // ③·⑤ 문장·화면
  const txt = JSON.stringify(D).replace(/"care":null/g, '');
  ok(!BAN.test(txt), '금지 표현/빈 값: ' + (txt.match(BAN) || [''])[0]);
  const html = GC.detailHtml(r, { esc, months: r.months }) + r.top.concat(r.low).map(p => GC.pairHtml(r, p, p.band === 'care' ? 'care' : 'good', { esc })).join('');
  ok(!BAN.test(html), '화면 금지 표현/빈 값: ' + (html.match(BAN) || [''])[0]);
  ok(!/<p><\/p>|<b><\/b>/.test(html), '화면 빈 문단');
  ok(/무리 성격/.test(html) && /사람별 역할/.test(html) && /이럴 땐 이 사람/.test(html), '화면 카드 셋');
  r.top.concat(r.low).forEach(p => ok(p.dir && p.dir.toA && p.dir.toB, '쌍 양쪽 방향 문장'));
  // 칩은 쉬운 말만(PairCompat 없는 상세풀이 화면 기준), 잘 맞는 쌍엔 요령 없음
  const ctx2 = ctx.PairCompat; ctx.PairCompat = undefined;
  r.top.forEach(p => { const h = GC.pairHtml(r, p, 'good', { esc }); ok(!/십성|일지|배우자궁|용신|간지|일간/.test((h.match(/gd-chip[^>]*>[^<]*/g) || []).join()), '칩에 명리 용어'); ok(!/gd-tip/.test(h), '잘 맞는 쌍에 요령'); });
  ctx.PairCompat = ctx2;
}
// ④ 쏠림
const roleKinds = Object.keys(st.roles);
ok(roleKinds.length >= 4, '역할 종류가 너무 적음 ' + JSON.stringify(st.roles));
ok(Math.max(...Object.values(st.roles)) / st.people < 0.6, '한 역할로 쏠림 ' + JSON.stringify(st.roles));
ok(Object.keys(st.chars).length >= 4, '무리 성격이 너무 적음 ' + JSON.stringify(st.chars));
ok(st.bestEmpty / st.people < 0.15, '잘 맞는 이유 문장 빈 비율 ' + st.bestEmpty + '/' + st.people);
// ⑥ 화면 연결
const lg = fs.readFileSync(path.join(root, 'report/v2/love-group-view.js'), 'utf8'), ix = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(/GCm\.detailHtml/.test(lg) && /GroupCompat/.test(lg) && /pairHtml/.test(lg) && /DETAIL_CSS/.test(lg), '상세풀이 화면 연결');
ok(/GroupCompat\.detailHtml/.test(ix) && /GroupCompat\.pairHtml/.test(ix) && /DETAIL_CSS/.test(ix), '만세력 화면 연결');
console.log(`무리 ${N}개 · 사람 ${st.people}명 · 역할 ${JSON.stringify(st.roles)}`);
console.log(`무리 성격 ${JSON.stringify(st.chars)} · 맞춰 갈 사람 있음 ${st.care} · 채우는 기운 ${st.fills} · 잘 맞는 이유 빈칸 ${st.bestEmpty} · 상황 맡을 사람 없음 ${st.sitNone}/${st.sit}`);
if (fails.length) { const u = [...new Set(fails)]; console.log(`실패 ${fails.length}건\n` + u.slice(0, 20).join('\n')); process.exit(1); }
console.log('group-detail-sim 통과');
