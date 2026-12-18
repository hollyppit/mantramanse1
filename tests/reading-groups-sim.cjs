// 상세풀이 장 묶기(2026-12-18 전수 정리) 검증: node tests/reading-groups-sim.cjs — 화면 전체 대조는 output/flow-preview(tools/reading-flow-preview.cjs)에서 본다
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), rd = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const js = rd('report/v2/seal-reader.js'), css = rd('report/v2/article-theme.css'), old = rd('report/v2/seal-reader.css'), html = rd('report/v2/index.html');
// 묶음 규칙을 그대로 꺼내 돌린다
const src = js.slice(js.indexOf('var GROUP_TITLE='), js.indexOf('function arrange('));
const { GROUP_TITLE, QUIET, PLAIN_DO, groupOf } = new Function(src + ';return {GROUP_TITLE,QUIET,PLAIN_DO,groupOf};')();
const row = lens => ({ querySelector: q => q === '.plus-lens' && lens ? {} : null }), g = (cls, role, label, lens) => groupOf({ className: 'rd-sec ' + cls }, row(lens), role, label || '');
assert.equal(g('text-reading-conclude', 'narr-core'), 'top'); assert.equal(g('', 'reality'), 'top');
for (const r of ['narr-inner', 'narr-life', 'narr-twist', 'narr-combo']) assert.equal(g('', r), 'why');
assert.equal(g('', 'risk', '갈등과 약점'), 'why'); assert.equal(g('', 'risk', '솔직히 여기가 약점이에요'), 'own', '무기·약점 장은 제목을 따로 둔다');
assert.equal(g('text-reading-depth', 'depth'), 'saju'); assert.equal(g('text-reading-insight', 'insight'), 'saju');
for (const r of ['practice', 'narr-key', 'reinforce']) assert.equal(g('', r), 'doing');
assert.equal(g('text-reading-periods', ''), 'time'); assert.equal(g('', 'narr-luck'), 'time'); assert.equal(g('text-reading-hit', ''), 'match'); assert.equal(g('text-reading-plus', '', '', true), 'match'); assert.equal(g('text-reading-plus', ''), 'own');
assert.ok(QUIET.test('내면의 구조') && !QUIET.test('갈등과 약점'), '뜻이 갈리는 이름표(약점·반전)는 남긴다'); assert.ok(!PLAIN_DO.test('흐름을 내 편으로 쓰는 법'), '고유한 제목은 살린다');
assert.equal(Object.keys(GROUP_TITLE).length, 5);
assert.ok(!/mb-ban|禁 · 주의/.test(js + old), '문단마다 붙던 도장 없음'); assert.ok(!/clip-path:inset\(0 100%/.test(old), '첫 문장을 가렸다 여는 연출 없음(읽기 방해)');
for (const c of ['.mb-cont', '.mb-t', '.mb-g-doing', '.mb-fsec', 'button.tn']) assert.ok(css.includes(c), c);
assert.ok(html.indexOf('article-theme.css') > html.indexOf('seal-reader.css'), '테마가 나중');
console.log('reading-groups-sim ok');
