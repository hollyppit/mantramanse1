// 전체 주제 넘겨 보기(report/v2/topic-slides.js, 2026-12-23) 검사
//  1) 사지 않은 화면에는 장 본문이 한 글자도 없다(흐린 글은 고정 문장 + 가린 자리 ○)  2) 상태: 잠김·무료 첫 장·산 주제·정보 없음
//  3) 합쳐진 장은 빠지고 주제 순서대로  4) 궁금증 문장이 칸마다 다르다
const assert = require('assert/strict'), path = require('path');
global.window = globalThis;
const S = require(path.join(__dirname, '..', 'report/v2/topic-slides.js'));
const R = globalThis.ReportV2;
const SECRET = '산 사람만 보는 본문';
const mk = (id, topic, extra) => Object.assign({ id, editorialContractId: 'timeline_wealth_01', editorialTopicId: topic, title: '장 ' + id, readingCore: { title: SECRET }, scenes: [{ text: SECRET }] }, extra);
const chapters = [mk('a', 'wealth', { editorialContractId: 'a' }), mk('life_money_timing', 'wealth'), mk('deep_wealth', 'wealth'), mk('m', 'wealth', { mergedInto: 'a' }), mk('s', 'self', { editorialContractId: 's' }), mk('<x>', 'self', { editorialContractId: 'x', title: '<img>' })];
const worlds = [{ id: 'w1', name: '종합풀이' }, { id: 'w2', name: '재물운 심화' }], by = { w1: [4, 5], w2: [0, 1, 2, 3] };
const list = S.rows({ chapters, worlds, by });
assert.deepEqual(list.map(r => r.chapter.id), ['s', '<x>', 'a', 'life_money_timing', 'deep_wealth'], '주제 순서·합쳐진 장 제외');
let info = null, lockedIds = [];
R.Paywall = { TOPIC_WORLD: { self: 'w1', wealth: 'w2' }, info: () => info, lockOf: c => lockedIds.includes(c.id) ? { world: 'w2' } : null, hookOf: () => null };
const render = () => list.map((r, k) => S.slideHtml(r, k, list, '민수'));
const check = (i, state) => { const h = render()[i]; assert.ok(h.includes('data-state="' + state + '"'), state + ' ' + h.slice(0, 120)); return h; };
// 정보 없음: 흐리게
assert.ok(check(2, 'unknown').includes('ts-veil'));
info = { worlds: { w2: { paid: true, owned: false, freeChapter: 'a' }, w1: { paid: false, owned: false } } };
lockedIds = ['deep_wealth'];
const locked = check(4, 'locked'); assert.ok(locked.includes('data-ts-buy="4"') && !locked.includes('data-ts-read'), '잠긴 칸은 구매 단추만');
assert.ok(check(2, 'free').includes('ts-veil'), '무료 첫 장도 흐리게');
assert.ok(!check(0, 'open').includes('ts-veil'), '무료 주제는 흐림 없음');
info.worlds.w2.owned = true; lockedIds = [];
const own = check(4, 'open'); assert.ok(!own.includes('ts-veil') && own.includes('data-ts-read="4"'), '산 사람은 바로 읽기');
for (const h of render()) assert.ok(!h.includes(SECRET), '본문이 들어가면 안 됨');
info = null;
// 흐린 글은 장 내용과 상관없는 고정 문장: 같은 주제·같은 이름이면 똑같고, 가린 자리는 ○ 뿐
const veils = render().map(h => (h.match(/<div class="ts-veil"[^>]*>(.*?)<\/div>/) || [])[1]);
assert.equal(veils[2], veils[3]); assert.equal(veils[3], veils[4]); assert.notEqual(veils[0], veils[2], '주제마다 다른 문장');
for (const v of veils) { assert.ok(v && v.includes('민수님') && !/\[|\{/.test(v), v); for (const m of v.match(/<b>(.*?)<\/b>/g)) assert.match(m, /^<b>○+<\/b>$/); }
assert.ok(!render()[1].includes('<img>'), '제목은 글자로만');
// 크게 보이는 후킹은 사주 문장만: 일간마다 다르고, 장마다 다르고, 공통 생활 비유(chapter-hooks.js)는 안 쓴다
{ const v2 = path.join(__dirname, '..', 'report/v2');
  require(path.join(v2, 'chapter-hooks.js')); require(path.join(v2, 'chapter-hooks-personal-data-1.js')); require(path.join(v2, 'chapter-hooks-personal-data-2.js'));
  const { lead } = require(path.join(v2, 'chapter-hooks-personal.js'));
  const sd = stem => ({ dayMaster: { stem }, strength: { band: '신약' }, dominantEl: '토', weakestEl: '수', dominantGroup: '관성' });
  const D = globalThis.MantraPersonalHookData;
  const extra = 'flow gyeok talent h2 h4 h5 p1 p2'.split(' ').map(x => 'timeline_self_' + x).concat(['wealth_flow', 'wealth_p1', 'career_flow', 'career_talent', 'career_recharge', 'career_p1', 'love_flow', 'love_p1', 'love_compat'].map(x => 'timeline_' + x));
  const ids = Object.keys(D).concat(extra);
  for (const stem of '갑을병정무기경신임계') {
    const all = ids.map(id => lead(id, sd(stem), '민수', '제목'));
    assert.equal(new Set(all.map(h => h.main)).size, ids.length, stem + ' 장마다 다른 후킹');
    for (const h of all) assert.ok(h.main.includes('민수님') && !/[{}%]|undefined|「제목」/.test(h.main + h.sub), h.main);
  }
  // 갈라져 나온 장은 원본 장과 다른 자기 질문을 쓴다(같은 문장이 여러 칸 이어지지 않게)
  const own = ['c-char-more', 'c00', 'c01', 'deep_stages', 'deep_ilju', 'deep_daewoon', 'c17', 'deep_seun', 'c18', 'deep_wolun', 'life_action', 'c19', 'deep_remedy', 'deep_places', 'c20', 'life_money_timing', 'deep_wealth', 'timeline_wealth_p2', 'c06', 'life_career_timing', 'c07', 'timeline_career_p2', 'c09', 'life_love_timing', 'life_marriage_who', 'life_marriage_timing', 'deep_spouse', 'deep_marriage', 'c11', 'life_relation_timing', 'timeline_love_p2'];
  for (const stem of '갑을병정무기경신임계') {
    const base = new Set(ids.map(id => lead(id, sd(stem), '민수', '제목').main)), mine = own.map(id => lead('timeline_self_24', sd(stem), '민수', '제목', id).main);
    assert.equal(new Set(mine).size, own.length); for (const t of mine) assert.ok(!base.has(t) && t.includes('민수님') && !/[{}%「]|undefined/.test(t), t); }
  assert.equal(lead('timeline_self_35', sd('갑'), '민수', '제목', 'deep_health').main, lead('timeline_self_35', sd('갑'), '민수', '제목').main, '갈라진 장이 아니면 원본 문장');
  assert.notEqual(lead('timeline_self_03', sd('갑'), '민수').main, lead('timeline_self_03', sd('기'), '민수').main, '사주에 따라 다름');
  // 일부 장의 화면 값에는 dominantEl 등이 없다 → 비율에서 고른다(기본 '제목' 문장으로 떨어지면 안 됨)
  for (const id of extra) { const h = lead(id, { dayMaster: { stem: '기' }, fiveElements: { 목: 31.8, 화: 2.8, 토: 21.2, 금: 15.4, 수: 28.8 }, groups: { 비겁: 21.2, 식상: 15.4, 재성: 28.8, 관성: 31.8, 인성: 2.8 } }, '민수', '제목'); assert.ok(!h.main.includes('「'), id + ' ' + h.main); }
  assert.equal(lead('timeline_self_03', {}, '민수'), null, '일간을 모르면 만들지 않음');
  globalThis.MantraSajuHook = lead;
  const html = S.slideHtml({ world: worlds[0], index: 4, chapter: mk('c-char', 'self', { editorialContractId: 'timeline_self_03' }) }, 0, [{ world: worlds[0] }], '민수', sd('기'));
  assert.ok(html.includes(lead('timeline_self_03', sd('기'), '민수').main) && !html.includes('휴대폰'), '칸에 사주 후킹만'); }
// 장마다 다른 미리보기: 표의 장은 문장이 서로 다르고, 가린 자리 ○ 뿐, 남는 틀 글자 없음
{ const src = require('fs').readFileSync(require('path').join(__dirname, '../report/v2/topic-slides.js'), 'utf8');
  const body = src.slice(src.indexOf('var PEEKS = {'), src.indexOf('function peek('));
  const ids = [...body.matchAll(/^\s+"?([\w-]+)"?: "(.*)",?\r?$/gm)];
  assert.equal(ids.length, 69); assert.equal(new Set(ids.map(m => m[2])).size, 69, '장마다 다른 문장');
  assert.equal(new Set(ids.map(m => m[2].split('|')[0])).size, 69, '첫 줄(또렷하게 보임)도 장마다 다름');
  for (const m of ids) { const ls = m[2].split('|'); assert.equal(ls.length, 4, m[1]); assert.ok(!/%|\{(?!이\})/.test(m[2]), m[1]); assert.ok(ls.join('').match(/\[[2-6]\]/g).length >= 3, m[1]); } }
console.log('topic-slides-sim ok');
