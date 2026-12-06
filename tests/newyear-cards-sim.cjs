// 신년운세 카드 화면(2026-12-06 "글만 주르륵이라 직관적으로 읽히지 않는다") 검증: node tests/newyear-cards-sim.cjs
//   1) compose 가 화면 색에 쓰는 구조 값이 문장과 맞는다
//      - 분기별 흐름·분기별로 할 일: dirs 수 = 분기 줄 수, 값은 good·neutral·caution·burden
//      - 이달 네 가지: tones 수 = 분야 줄 수(g·m·w), dir 은 good·neutral·bad
//      - 결정적 시기: 모든 문단에 side(hi·lo), hi 가 lo 보다 앞, 날짜 줄은 각 쪽에 하나
//      - 행동 지침: 해 볼 것(do)·조심할 것(avoid) 묶음, tone 붙은 생활 문단은 good·warn
//      - 토정 분야 문단: bright·dark·mid 를 합친 달이 문장의 '음력 …월' 목록과 같고, 가장 또렷한 달이 그 목록 안에 있다
//   2) 화면 스크립트: 카드 함수·색 규칙·빈 절 숨김·읽는 법이 들어 있다
const assert = require('assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
require('../report/newyear/node-loader.js');
const C = globalThis.NewyearCompose;
const DIRS = new Set(['good', 'neutral', 'caution', 'burden']);
const people = [];
for (let i = 0; i < 120; i++) people.push({ year: 1945 + (i * 7) % 65, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3) % 24, minute: (i * 13) % 60, gender: i % 2 ? 'F' : 'M', calendar: 'solar' });
let nQ = 0, nFour = 0, nPeak = 0, nAct = 0, nTj = 0;
for (const g in globalThis.TojeongModern) globalThis.TojeongModern[g].status = 'reviewed';   // 운영처럼 검수 완료 괘: 토정 분야 문단까지 나온다
for (const mode of ['public', 'preview']) for (const b of people) {
  const r = C.compose({ birth: b, targetYear: 2027, mode, monthStyle: 'premium', deepApproved: true });
  for (const c of r.chapters) {
    const ps = [...(c.paras || [])]; (c.sections || []).forEach(s => ps.push(...s.paras)); (c.months || []).forEach(m => ps.push(...m.paras));
    for (const p of ps) {
      if (p.role === 'rows' && /^1분기\(/.test(p.text)) {
        const lines = p.text.split('\n').filter(Boolean);
        assert.ok(Array.isArray(p.dirs) && p.dirs.length === lines.length && p.dirs.every(d => DIRS.has(d)), c.id + ' 분기 색 수·값: ' + JSON.stringify(p.dirs) + ' / ' + lines.length);
        nQ++;
      }
      if (p.role === 'rows' && p.label === '사주로 본 이달 네 가지') {
        const heads = p.text.split('\n').filter(l => /^(재물|일|관계|건강) — /.test(l));
        assert.ok(Array.isArray(p.tones) && p.tones.length === heads.length && p.tones.every(t => /^[gmw]$/.test(t)), '이달 네 가지 색: ' + JSON.stringify(p.tones));
        assert.ok(['good', 'neutral', 'bad'].includes(p.dir), '이달 흐름: ' + p.dir);
        nFour++;
      }
      if (p.role === 'tojeong' && p.plain && (p.bright || p.dark)) {
        const m = /음력 ([0-9·]+)월/.exec(p.text); assert.ok(m, '토정 분야 달 목록 문장: ' + p.text);
        const listed = m[1].split('·').map(Number), mine = [...p.bright, ...p.dark, ...(p.mid || [])].sort((a, z) => a - z);
        assert.deepEqual(mine, listed, '토정 달 칩과 문장 목록이 다름: ' + p.text);
        const next = ps[ps.indexOf(p) + 1], bm = next && next.role === 'tojeong' && /가장 또렷한 달은 음력 ([0-9]+)월|가장 또렷하게 말하는 건 음력 ([0-9]+)월|그중 음력 ([0-9]+)월 글귀가|가장 또렷한 음력 ([0-9]+)월/.exec(next.text);
        if (bm) { const k = +(bm[1] || bm[2] || bm[3] || bm[4]); assert.ok(listed.includes(k), '가장 또렷한 달(' + k + '월)이 목록(' + listed.join('·') + ')에 없음'); }
        nTj++;
      }
    }
    if (c.id === 'peak' && c.paras && c.paras.length) {
      assert.ok(c.paras.every(p => p.side === 'hi' || p.side === 'lo'), '결정적 시기 side 빠짐');
      const firstLo = c.paras.findIndex(p => p.side === 'lo'), lastHi = c.paras.map(p => p.side).lastIndexOf('hi');
      assert.ok(firstLo < 0 || lastHi < firstLo, '힘이 실리는 때가 조심할 때보다 앞');
      assert.equal(c.paras.filter(p => /^가장 힘이 실리는 때:/.test(p.text)).length, 1); assert.equal(c.paras.filter(p => /^가장 조심할 때:/.test(p.text)).length, 1);
      assert.ok((c.high || []).every(q => q.solarStart && q.solarEnd) && (c.low || []).every(q => q.solarStart && q.solarEnd), '시기 날짜 칩 값');
      nPeak++;
    }
    if (c.id === 'action' && c.paras && c.paras.length) {
      assert.ok(c.paras.some(p => p.side === 'do'), '행동 지침 해 볼 것 묶음');
      c.paras.filter(p => p.tone).forEach(p => assert.ok(p.tone === 'good' || p.tone === 'warn', '생활 문단 tone'));
      const q = c.paras.find(p => p.label === '분기별로 할 일'); if (q) assert.equal(q.dirs.length, q.text.split('\n').filter(Boolean).length, '분기별로 할 일 색 수');
      nAct++;
    }
  }
}
assert.ok(nQ > 500 && nFour > 1000 && nPeak === 240 && nAct === 240 && nTj > 100, '검사 수: ' + [nQ, nFour, nPeak, nAct, nTj].join('/'));

// 2) 화면 스크립트
const app = fs.readFileSync(path.join(__dirname, '../report/newyear/newyear-app.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '../report/newyear/newyear.css'), 'utf8');
new vm.Script(app);
for (const f of ['quarterBox', 'monthFour', 'yearCard', 'tipsBox', 'tjPlain', 'renderPeak', 'renderAction', 'domainHead', 'totalHead', 'howToRead', 'gauge'])
  assert.match(app, new RegExp('function ' + f + '\\('), '카드 함수 ' + f);
assert.match(app, /빈 칸\(검수 전 '기회와 위기' 등\)은 제목도 그리지 않는다/, '빈 절 숨김');
assert.match(app, /risk \? \(score < 40 \? 'is-good'/, '사고·안전 지수는 낮을수록 초록');
for (const c of ['.ny-card.is-good', '.ny-card.is-warn', '.ny-qc.is-good', '.ny-qc.is-warn', '.ny-fc.is-good', '.ny-pk.is-good', '.ny-pk.is-warn', '.ny-gauge.is-good', '.ny-mchips button.m-good', '.ny-tones li.t-good'])
  assert.ok(css.includes(c), 'CSS ' + c);
assert.ok(/#5cc98f/.test(css) && /#ea6b5f/.test(css), '초록·빨강 색');
const html = fs.readFileSync(path.join(__dirname, '../report/newyear/index.html'), 'utf8');
assert.match(html, /newyear-app\.js\?v=20261206-card/); assert.match(html, /newyear\.css\?v=20261206-card/);
console.log('newyear-cards-sim ok: 분기 ' + nQ + '·이달 ' + nFour + '·시기 ' + nPeak + '·지침 ' + nAct + '·토정 분야 ' + nTj + ', 화면 카드 함수·색 규칙');
