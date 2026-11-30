/* 무료 타임라인·일진 캘린더 좋고 나쁨 숨김(2026-11-30):  node tests/timeline-nograde-sim.cjs
   사용자 결정: 운명의 타임라인·일진 캘린더는 '어떤 운이 들어오는지'만. 점수 막대·좋음/무난/조심·좋은 해/조심할 해·좋은 날/조심할 날·운 지수는 유료 상세풀이에서만.
   1) hub-timeline.js·hub-saju.js 의 NOG 스위치가 켜져 있다
   2) 공용 한눈에 보기(luck-layers-view.js quick)에 plain 을 주면 좋은·조심 색 구분과 범례가 없다(만세력은 그대로) */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.join(__dirname, '..');
const tl = fs.readFileSync(path.join(root, 'report/hub/hub-timeline.js'), 'utf8'), cal = fs.readFileSync(path.join(root, 'report/hub/hub-saju.js'), 'utf8');
assert.ok(/var NOG = true;/.test(tl), '타임라인 NOG 켜짐');
assert.ok(/var NOG = true;/.test(cal), '캘린더 NOG 켜짐');
assert.ok(/plain: NOG/.test(tl) && /plain: NOG/.test(cal), '한눈에 보기 plain 전달');
// 2) quick plain
globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'));
for (const f of ['ten-god-roles.js', 'luck-env.js', 'luck-overlay.js', 'amhap.js', 'element-strategy.js', 'luck-layers-view.js']) { const p = path.join(root, f); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); }
const M = globalThis.Manse, LV = globalThis.MantraLuckView;
let n = 0;
for (const [y, mo, d, h] of [[1990, 5, 1, 10], [1985, 11, 2, 14], [2001, 8, 30, 22]]) {
  const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: 'F', city: '서울' });
  for (const x of M.wolun(ch, 2026).slice(0, 4)) {
    const flags = { luckEnv: true, luckOverlay: true, tenGodRoles: true };
    const full = LV.quick(M, ch, x, 'wolun', { flags, todo: '해 볼 것' }), plain = LV.quick(M, ch, x, 'wolun', { flags, todo: '해 볼 것', plain: true });
    assert.ok(/lv-qleg/.test(full), '만세력 쪽은 범례 그대로');
    assert.ok(plain && !/lv-qleg|좋은 신호|조심할 신호|lv-qr (good|bad)|lv-chip (good|bad)/.test(plain), 'plain 에 좋은·조심 표시 없음');
    n++;
  }
}
console.log('PASS timeline-nograde-sim: 스위치 2곳 켜짐 · 한눈에 보기 plain ' + n + '건 좋은·조심 표시 없음');
