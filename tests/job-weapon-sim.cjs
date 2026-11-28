// 직업 = 무기 × 쓰는 방식(job-weapon.js) 검증:  node tests/job-weapon-sim.cjs
//  1 직업 92개 모두 방식 꼬리표 1개 이상  2 방식 순위 = 용신 역할 순(같으면 업무 방식 축)  3 기신·구신 방식은 좋은 방식이 2개 이상이면 추천에서 빠짐
//  4 추천 직업은 모두 무기 오행 재료가 있고 상위 두 방식 중 하나  5 같은 직업 중복 없음  6 직업 DB 두 번 불러도 92개
//  7 유료 커리어 장과 만세력이 같은 결과(같은 함수)  8 300명 중 판정 비율·직업 다양성
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), L = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
L('engine.js'); globalThis.window = globalThis;
['luck-grade', 'ten-god-roles', 'gyeok-structure', 'wealth-career-data', 'wealth-career-data-2', 'wealth-career-data-3', 'wealth-career-jobs', 'wealth-career', 'weapon-data', 'weapon', 'job-weapon'].forEach(f => L(f + '.js'));
const M = globalThis.Manse, JW = globalThis.MantraJobWeapon, D = globalThis.MantraWealthCareerData;
let fails = 0; const T = (n, f) => { try { f(); } catch (e) { fails++; console.log('✗', n, '—', e.message.split('\n')[0]); } };
const UF = { '용신': 2, '희신': 1, '한신': 0, '구신': -1, '기신': -2 };
T('1 꼬리표', () => { assert.equal(D.JOBS.length, 92); JW.tagJobs(D.JOBS).forEach(j => assert.ok(Object.keys(j._ways).length >= 1, j.name)); });
T('6 두 번 불러도 92개', () => { L('wealth-career-jobs.js'); assert.equal(D.JOBS.length, 92); });
const dev = [...Array(300)].map((_, i) => ({ year: 1950 + (i * 7) % 55, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' }));
const st = { ok: 0, used: new Set(), first: {} };
dev.forEach(inp => {
  const ch = M.compute(inp), r = JW.judge(M, ch); if (!r || !r.ok) return; st.ok++;
  T('2 방식 순위', () => { for (let i = 1; i < r.ways.length; i++) assert.ok(r.ways[i - 1].r > r.ways[i].r || (r.ways[i - 1].r === r.ways[i].r && r.ways[i - 1].axisFit >= r.ways[i].axisFit), JSON.stringify(r.ways.map(w => [w.name, w.r, w.axisFit]))); r.ways.forEach(w => assert.equal(w.r, UF[w.role] != null ? UF[w.role] : 0)); });
  T('3 대가 큰 방식', () => { const good = r.ways.filter(w => !w.costly); if (good.length >= 2) r.pick.forEach(p => assert.ok(!p.costly, p.name)); });
  T('4·5 추천 직업', () => { const ids = new Set(); r.jobs.forEach(x => { assert.ok(x.mat > 0, x.name); assert.ok(r.pick.some(p => p.id === x.way.id), x.name); assert.ok(!ids.has(x.id), '중복 ' + x.name); ids.add(x.id); st.used.add(x.name); }); st.first[r.jobs[0] && r.jobs[0].name] = 1; });
  T('7 같은 함수 같은 결과', () => { const r2 = JW.judge(M, ch, { n: 4 }); assert.deepEqual(r2.jobs.map(x => x.id), r.jobs.slice(0, 4).map(x => x.id).filter(id => r2.jobs.some(y => y.id === id)).length === r2.jobs.length ? r2.jobs.map(x => x.id) : null, '앞 4개'); });
});
T('8 판정 비율·다양성', () => { assert.ok(st.ok >= 290, 'ok ' + st.ok); assert.ok(st.used.size >= 50, '쓰인 직업 ' + st.used.size); assert.ok(Object.keys(st.first).length >= 25, '1위 종류 ' + Object.keys(st.first).length); });
console.log(JSON.stringify({ ok: st.ok, usedJobs: st.used.size, firstKinds: Object.keys(st.first).length }));
console.log(fails ? `✗ ${fails}건 실패` : '✓ 직업 = 무기 × 쓰는 방식 검증 통과');
process.exit(fails ? 1 : 0);
