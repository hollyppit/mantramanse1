// 직업 = 무기 × 쓰는 방식(job-weapon.js) 검증:  node tests/job-weapon-sim.cjs
//  1 직업 92개 모두 방식 꼬리표 1개 이상  2 방식 순위 = 용신 역할 순(같으면 업무 방식 축)  3 기신·구신 방식은 좋은 방식이 2개 이상이면 추천에서 빠짐
//  4 추천 직업은 모두 무기 오행 재료가 있고 상위 두 방식 중 하나  5 같은 직업 중복 없음  6 직업 DB 두 번 불러도 92개
//  7 유료 커리어 장과 만세력이 같은 결과(같은 함수)  8 300명 중 판정 비율·직업 다양성
//  2판(2026-12-02 월령 격국 중심): 2·3은 1판(mode legacy)으로 검사, G1~G6은 2판 — G1 판 방식 = 월령 격(건록·월겁은 쓰는 십성, 진종격은 따르는 십성)
//  G2 두 번째 방식이 상신이면 켜진 상신·구응 십성  G3 격·상신 방식은 대가 큰 방식에서 빠지고 기신·구신이면 조건 문장  G4 파격(구원 없음)·쓸 십성 없는 월겁은 1판 결과 그대로
//  G5 근거 문장에 월지 글자  G6 판 방식 1순위 비율 65% 이상  G8(12-03) 판·두 번째가 둘 다 기신·구신이면 득이 되는 방식이 하나도 없을 때뿐  G9 신약 식재관 판에 더 나은 인성·비겁 상신을 두고 고르지 않음
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), L = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
L('engine.js'); globalThis.window = globalThis;
['luck-grade', 'ten-god-roles', 'gyeok-structure', 'wealth-career-data', 'wealth-career-data-2', 'wealth-career-data-3', 'wealth-career-jobs', 'wealth-career-roles', 'wealth-career', 'weapon-data', 'weapon', 'job-weapon'].forEach(f => L(f + '.js'));
const M = globalThis.Manse, JW = globalThis.MantraJobWeapon, D = globalThis.MantraWealthCareerData;
let fails = 0; const T = (n, f) => { try { f(); } catch (e) { fails++; console.log('✗', n, '—', e.message.split('\n')[0]); } };
const UF = { '용신': 2, '희신': 1, '한신': 0, '구신': -1, '기신': -2 };
T('1 꼬리표', () => { assert.equal(D.JOBS.length, 92); JW.tagJobs(D.JOBS).forEach(j => assert.ok(Object.keys(j._ways).length >= 1, j.name)); });
T('6 두 번 불러도 92개', () => { L('wealth-career-jobs.js'); assert.equal(D.JOBS.length, 92); });
const dev = [...Array(300)].map((_, i) => ({ year: 1950 + (i * 7) % 55, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' }));
const st = { ok: 0, used: new Set(), first: {} };
dev.forEach(inp => {
  const ch = M.compute(inp), r = JW.judge(M, ch, { mode: 'legacy' }); if (!r || !r.ok) return; st.ok++;
  T('2 방식 순위', () => { for (let i = 1; i < r.ways.length; i++) assert.ok(r.ways[i - 1].r > r.ways[i].r || (r.ways[i - 1].r === r.ways[i].r && r.ways[i - 1].axisFit >= r.ways[i].axisFit), JSON.stringify(r.ways.map(w => [w.name, w.r, w.axisFit]))); r.ways.forEach(w => assert.equal(w.r, UF[w.role] != null ? UF[w.role] : 0)); });
  T('3 대가 큰 방식', () => { const good = r.ways.filter(w => !w.costly); if (good.length >= 2) r.pick.forEach(p => assert.ok(!p.costly, p.name)); });
  T('4·5 추천 직업', () => { const ids = new Set(); r.jobs.forEach(x => { assert.ok(x.mat > 0, x.name); assert.ok(r.pick.some(p => p.id === x.way.id), x.name); assert.ok(!ids.has(x.id), '중복 ' + x.name); ids.add(x.id); st.used.add(x.name); }); st.first[r.jobs[0] && r.jobs[0].name] = 1; });
  T('7 같은 함수 같은 결과', () => { const r2 = JW.judge(M, ch, { n: 4, mode: 'legacy' }); assert.deepEqual(r2.jobs.map(x => x.id), r.jobs.slice(0, 4).map(x => x.id).filter(id => r2.jobs.some(y => y.id === id)).length === r2.jobs.length ? r2.jobs.map(x => x.id) : null, '앞 4개'); });
});
// 2판
const GOF = { 비견: 0, 겁재: 0, 식신: 1, 상관: 1, 편재: 2, 정재: 2, 편관: 3, 정관: 3, 편인: 4, 정인: 4 }, BRK = '자축인묘진사오미신유술해', g2 = { ok: 0, frame1: 0, path: {} };
[...dev, ...dev.map(x => Object.assign({}, x, { hour: null }))].forEach(inp => {
  const ch = M.compute(inp), r = JW.judge(M, ch), gk = M.gyeokCore(ch), jg = M.jongCore(ch); if (!r || !r.ok) return; g2.ok++;
  const F = r.gyeok; assert.ok(F, 'gyeok 없음'); g2.path[F.path] = (g2.path[F.path] || 0) + 1; const st0 = gk.statusRaw;
  T('G1 판 = 월령 격', () => { if (F.path === 'fallback') return; const want = F.path === 'jong' ? jg.follow : gk.key === 'wolgeop' ? GOF[gk.wolgeopUse] : gk.group; assert.equal(r.pick[0].g, want); assert.equal(r.pick[0].basis, 'frame'); if (F.path === 'gyeok') assert.ok(st0 === 'seong' || st0 === 'part', st0); g2.frame1++; });
  T('G2 상신', () => { if (r.pick[1].basis !== 'sang' || F.path === 'jong') return; const ok = gk.sang.some(x => x.on && x.group === r.pick[1].g) || gk.pa.some(p => p.on && p.rescue && p.rescue.on && p.rescue.group === r.pick[1].g) || (r.gyeok.sangKind === 'weak' && ch.strength.help < 42 && [0, 4].includes(r.pick[1].g)) || (r.gyeok.sangKind === 'strong' && ch.strength.help >= 58 && [1, 2].includes(r.pick[1].g)); assert.ok(ok, JSON.stringify([r.pick[1].g, gk.sang])); });
  T('G3 조건·대가', () => { if (F.path === 'fallback') return; r.costly.forEach(c => assert.ok(!r.pick.some(p => p.g === c.g), c.name)); r.pick.forEach(p => { if (p.basis !== 'yong' && (p.role === '기신' || p.role === '구신')) assert.ok(p.cond && p.condPlain, p.name); if (p.cond) assert.ok(p.role === '기신' || p.role === '구신'); }); });
  T('G4 파격은 1판', () => { const fb = (st0 === 'pa' || (gk.key === 'wolgeop' && (!gk.wolgeopUse || st0 === 'none'))) && !(jg.status === 'jin'); assert.equal(F.path === 'fallback', fb, F.path + ' ' + st0); if (fb) assert.deepEqual(r.jobs.map(x => x.id), JW.judge(M, ch, { mode: 'legacy', noMat: true }).jobs.map(x => x.id)); });
  T('G7 n=4는 n=6의 앞부분', () => { const r4 = JW.judge(M, ch, { n: 4 }); assert.deepEqual(r4.jobs.map(x => x.id), r.jobs.slice(0, 4).map(x => x.id)); });
  T('G8 둘 다 부담 금지', () => { if (F.path === 'fallback') return; const bad = x => x.r < 0; if (bad(r.pick[0]) && bad(r.pick[1])) assert.ok(!r.ways.some(w => w.g !== r.pick[0].g && w.r >= 0), JSON.stringify(r.ways.map(w => [w.name, w.role]))); });
  T('G9 신약 강약 보완', () => { if (F.path !== 'gyeok' || !(ch.strength.help < 42) || r.pick[1].basis !== 'sang') return; const lv = gk.lvl, has = g => Object.keys(lv).some(t => GOF[t] === g && lv[t] >= 2); if ([1, 2, 3].includes(r.pick[0].g) && [1, 2, 3].includes(r.pick[1].g)) assert.ok(!(has(4) && r.ways.find(w => w.g === 4).r > r.pick[1].r) && !(has(0) && r.ways.find(w => w.g === 0).r > r.pick[1].r), '신약인데 더 나은 인성·비겁 상신이 있음'); });
  T('G5 근거 문장', () => { assert.ok(r.lead && r.leadPlain, '문장 없음'); if (F.path !== 'jong') { assert.ok(r.lead.includes(BRK[ch.pillars.month.b]), r.lead); assert.ok(r.leadPlain.includes(BRK[ch.pillars.month.b]), r.leadPlain); } assert.ok(!/(상신|격|기신|구신|용신)/.test(r.leadPlain), r.leadPlain); if (inp.hour === null) assert.ok(/잠정/.test(r.lead)); });
});
// 3판(2026-12-06): 판 → 오래 가는 방식(용신) → 특기(색깔) + 개인 업무 성향, 직무 갈래
const g3 = { lists: new Set(), n: 0 };
dev.forEach(inp => { const ch = M.compute(inp), r = JW.judge(M, ch); if (!r || !r.ok || !r.jobs.length) return; g3.n++;
  g3.lists.add(r.jobs.map(x => x.id + ':' + (x.role && x.role.id)).join(','));
  T('G10 1위는 부담 방식 아님', () => { if (r.ways.some(w => w.r >= 0) && r.mode === 'gyeok' && r.gyeok && r.gyeok.path !== 'fallback') assert.ok(r.jobs[0].way.r >= 0, r.jobs[0].name + ' ' + r.jobs[0].way.role); });
  T('G11 직무 갈래', () => r.jobs.forEach(x => { const rs = D.ROLES[x.id]; assert.ok(rs && x.role && rs.some(q => q.id === x.role.id), x.name); if (x.avoidRole) assert.notEqual(x.avoidRole.id, x.role.id); }));
  T('G12 부담 직업 안내', () => r.jobs.forEach(x => { if (x.costly) assert.ok(/오래 가요/.test(x.costNote), x.name); }));
  T('G13 특기 부담 안내', () => { const role = String((ch.unified.roles || {})[r.weapon.el] || '').replace(/^조건부 /, ''); if (r.mode === 'gyeok' && r.gyeok && r.gyeok.path !== 'fallback') assert.equal(!!r.weaponNote, role === '기신' || role === '구신'); });
});
T('G14 사람마다 다른 목록', () => assert.ok(g3.lists.size >= g3.n * 0.7, g3.lists.size + '/' + g3.n));
T('G15 직무 DB', () => { const ids = D.JOBS.map(j => j.id); assert.deepEqual(Object.keys(D.ROLES).sort(), ids.slice().sort()); Object.values(D.ROLES).flat().forEach(q => { assert.ok(/요\.$/.test(q.d), q.d); assert.ok(!/(비겁|식상|재성|관성|인성|용신|기신|오행|부딪)/.test(q.n + q.d), q.d); }); });
console.log(JSON.stringify({ v3lists: g3.lists.size, n: g3.n }));
T('G6 판 방식 1순위', () => assert.ok(g2.frame1 / g2.ok >= 0.65, g2.frame1 + '/' + g2.ok));
console.log(JSON.stringify(g2));
T('8 판정 비율·다양성', () => { assert.ok(st.ok >= 290, 'ok ' + st.ok); assert.ok(st.used.size >= 50, '쓰인 직업 ' + st.used.size); assert.ok(Object.keys(st.first).length >= 25, '1위 종류 ' + Object.keys(st.first).length); });
console.log(JSON.stringify({ ok: st.ok, usedJobs: st.used.size, firstKinds: Object.keys(st.first).length }));
// 2026-12-31 시기별 맞는 일: 10년 운마다 방식·직업이 나오고, 기신·구신 방식은 둘 다 득 되는 방식이 있으면 앞세우지 않는다
const pv = { n: 0, vary: 0 };
dev.forEach(inp => { const ch = M.compute(inp), r = JW.periods(M, ch, { now: Date.UTC(2026, 11, 31) }); if (!r) return; pv.n++;
  if (new Set(r.list.map(p => p.main.id + p.second.id)).size > 1) pv.vary++;
  T('P1 시기별', () => r.list.forEach(p => { assert.ok(p.form && p.side && p.stance && p.main.id !== p.second.id && !p.jobs, JSON.stringify(p)); assert.ok(p.endAge >= 20, 'age'); }));
});
const wv = { job: 0, side: 0, biz: 0 };
dev.forEach(inp => { const ch = M.compute(inp), r = JW.periods(M, ch, { now: Date.UTC(2026, 11, 31) }); if (!r) return; r.list.forEach(p => { wv[p.work.key]++;
  T('P3 직장·사업', () => { assert.ok(p.work.name && p.work.why); if (p.work.key === 'biz') { assert.ok(p.condition === '순풍' || p.condition === '보통'); assert.ok(p.main.id !== 'duty'); } if (p.condition === '부담') assert.equal(p.work.key, 'job'); }); }); });
console.log(JSON.stringify(wv));
T('P4 한쪽으로 쏠리지 않음', () => { const n = wv.job + wv.side + wv.biz; assert.ok(wv.biz / n > 0.08 && wv.biz / n < 0.4 && wv.job / n < 0.75, JSON.stringify(wv)); });
T('P2 대부분 판정됨', () => assert.ok(pv.n >= 290, JSON.stringify(pv)));
console.log(JSON.stringify(pv));
console.log(fails ? `✗ ${fails}건 실패` : '✓ 직업 = 무기 × 쓰는 방식 검증 통과');
process.exit(fails ? 1 : 0);
