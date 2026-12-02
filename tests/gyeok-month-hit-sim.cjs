// 월지 충·형 파격 기준(engine.js gyeokMonthHit, 2026-12-03) 검증:  node tests/gyeok-month-hit-sim.cjs
//  1 refined: 격을 깨는 것은 월지와 붙은 연지·일지의 충(합으로 안 묶임) 또는 세 글자 형(합으로 안 묶임)뿐
//  2 시지와의 충(요충)·합으로 묶인 충(탐합망충)·두 글자 형은 파격 요인으로 보이되 구응이 켜져 '부분 성립'
//  3 strict(이전 방식)는 월지에 충·형이 하나라도 걸리면 구응 없는 파격
//  4 엔진 gyeokCore 와 화면용 gyeokguk.js 의 상태·구응이 같다  5 통합 용신은 두 방식에서 같다(표본)
//  7 사주 격국 분석 카드(gyeok-structure.js)도 같은 기준: 월지 파격 요인의 구응 = 엔진 판정, 정기 취격은 격을 깰 때만 판정 유보
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..'), L = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
L('engine.js'); L('gyeokguk.js'); L('gyeok-structure.js');
const M = globalThis.Manse, GG = globalThis.MantraGyeokguk, GS = globalThis.MantraGyeokStructure;
let fails = 0; const T = (n, f) => { try { f(); } catch (e) { fails++; console.log('✗', n, '—', e.message.split('\n')[0]); } };
const HAP = ['육합', '삼합', '반합', '방합'];
const inps = [...Array(1500)].map((_, i) => ({ year: 1940 + (i * 7) % 70, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3) % 24, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' }));
const st = { hit: 0, broken: 0, soft: 0, yongDiff: 0 };
inps.forEach(inp => {
  M.GYEOK_CFG.monthHit = 'refined';
  const ch = M.compute(inp), mh = M.gyeokMonthHit(ch), B = (ch.relations || []).filter(r => r.kind === 'branch' && r.members);
  const hits = B.filter(r => r.members.includes('month') && (r.type === '충' || (r.type === '형' && !/자형/.test(r.name || ''))));
  if (!hits.length) return; st.hit++; mh.broken ? st.broken++ : st.soft++;
  T('1 깨는 조건', () => {
    const breaks = hits.some(h => { const o = h.members.filter(m => m !== 'month'), tied = B.some(r => HAP.includes(r.type) && r.members.some(m => m === 'month' || o.includes(m)));
      return h.type === '충' ? o.some(m => m === 'year' || m === 'day') && !tied : h.members.length >= 3 && !tied; });
    assert.equal(mh.broken, breaks, JSON.stringify(hits));
  });
  const gk = M.gyeokCore(ch), p = gk.pa.find(x => /월지가 충/.test(x.text));
  T('2 구응', () => { if (!p) return; assert.ok(p.on); if (!mh.broken) { assert.ok(p.rescue && p.rescue.on && p.rescue.el === null, JSON.stringify(p)); assert.ok(gk.statusRaw !== 'pa' || gk.pa.some(x => x !== p && x.on && !(x.rescue && x.rescue.on))); } else assert.ok(!(p.rescue && p.rescue.on)); });
  T('4 화면용 모듈과 같음', () => { const a = GG.analyze(M, ch); assert.equal(a.status, gk.status, a.kind); });
  T('7 격국 분석 카드', () => { const j = GS.analyze(M, ch).jeong, q = j.stability.pa.find(x => /^월지가 .*월령이 흔들림/.test(x.text));
    assert.ok(q && q.on, j.name); assert.equal(!!(q.rescue && q.rescue.on), !mh.broken, JSON.stringify(q));
    if (j.method === '정기' && !mh.broken) assert.ok(!j.reasons.some(t => /월지가 .*을 받아 월령 본기/.test(t))); });
  const y1 = ch.unified && ch.unified.yong;
  M.GYEOK_CFG.monthHit = 'strict';
  const ch2 = M.compute(inp), gk2 = M.gyeokCore(ch2), p2 = gk2.pa.find(x => /월지가 충/.test(x.text));
  T('3 strict', () => { if (p2) { assert.ok(p2.on); assert.ok(!(p2.rescue && p2.rescue.on)); } });
  if ((ch2.unified && ch2.unified.yong) !== y1) st.yongDiff++;
});
M.GYEOK_CFG.monthHit = 'refined';
T('5 통합 용신 불변', () => assert.equal(st.yongDiff, 0));
T('6 표본 분포', () => { assert.ok(st.hit > 100 && st.broken > 0 && st.soft > 0, JSON.stringify(st)); });
console.log(JSON.stringify(st));
console.log(fails ? `✗ ${fails}건 실패` : '✓ 월지 충·형 파격 기준 검증 통과');
process.exit(fails ? 1 : 0);
