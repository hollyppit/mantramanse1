// 2026-12-18 사용자 "웹버전에서도 로그인 없이 충분히 둘러볼 수 있게 — 캘린더는 택일·다른 년이나 월, 타로는 한 번 무료 그 다음부터 로그인"
//   (2026-12-08 화면 전체를 막던 로그인 문을 대신한다) 검증: node tests/free-login-gate-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = R('report/hub/hub-me.js'), tick = () => new Promise(r => setTimeout(r, 15));
assert.ok(!/var GATED|me-gate/.test(src), '화면 전체를 막는 문은 없다');
assert.ok(src.includes("hash = /^#\\/[\\w\\/?=&%.-]*$/.test(hash || '') ? hash : '#/me';"), '돌아올 주소는 #/… 만');
const idx = R('report/hub/index.html'), pos = n => idx.indexOf(n);
assert.ok(pos('hub-me.js') > pos('hub-saju.js') && pos('hub-me.js') > pos('hub-tarot.js'), '캘린더·타로 뒤에 싣는다');

// 동작: 화면 요소를 흉내 내어 막는지만 본다
function world(o) {
  const store = new Map(Object.entries(o.ls || {})), ss = new Map(), on = {}, asked = [], opened = [];
  const ls = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), key: i => [...store.keys()][i], get length() { return store.size; } };
  const node = () => ({ style: {}, setAttribute() { }, appendChild() { }, focus() { }, addEventListener() { }, querySelector: () => null });
  const document = { addEventListener: (t, f) => (on[t] = on[t] || []).push(f), querySelector: () => null, querySelectorAll: () => [], createElement: node, head: node(), body: node(), getElementById: () => ({ appendChild: e => asked.push(e.innerHTML) }), currentScript: null };
  const H = { routes: {}, route(n, f) { H.routes[n] = f; }, profile: { has: () => true, name: () => '' }, esc: String, $: (q, el) => el ? node() : null, $$: () => [], track() { }, toast() { }, view: node, render() { opened.push('render'); }, alive: () => true, ss(k, v) { if (arguments.length > 1) ss.set(k, v); return ss.get(k); } };
  ['today', 'tarot', 'tarot/play'].forEach(n => { H.routes[n] = () => opened.push(n); });
  const root = { Hub: H, document, localStorage: ls, sessionStorage: ls, location: { hash: o.hash, search: '', pathname: '/report/' }, addEventListener() { }, MantraCore: { Tarot: { legacy: { TR_SPREAD: { three: ['', [1, 2, 3]] } } } } };
  const ctx = vm.createContext({ window: root, document, localStorage: ls, sessionStorage: ls, history: {}, console, setTimeout, Promise, Date, JSON, Event: class { }, URL,
    fetch: () => o.off === 'net' ? Promise.reject(new Error('net')) : Promise.resolve({ ok: true, json: () => Promise.resolve({ configured: { login: !o.off }, keys: { supabaseUrl: 'u', supabaseAnonKey: 'k' } }) }) });
  vm.runInContext(src, ctx);
  const ev = (type, hit, extra) => { let stop = false; const t = Object.assign({ closest: q => q === '#screen' ? {} : hit(q) }, extra); on[type].forEach(f => f({ target: t, preventDefault() { }, stopPropagation() { stop = true; } })); return stop; };
  const attr = (k, v) => q => q.includes('[data-' + k + ']') ? { hasAttribute: a => a === 'data-' + k, getAttribute: () => v } : null;
  return { H, root, asked, opened, store, ev, attr };
}
(async () => {
  const now = new Date(Date.now() + 9 * 3600000), cur = now.getUTCFullYear() + '-' + (now.getUTCMonth() + 1);
  let w = world({ hash: '#/today' });
  w.H.routes.today({}, {}); assert.deepEqual(w.opened, ['today'], '로그인 없이 바로 열린다');
  assert.equal(w.ev('click', w.attr('date', cur + '-03')), false, '이번 달 날짜는 자유');
  assert.equal(w.ev('click', w.attr('month', cur)), false, '이번 달 칸은 자유');
  for (const [k, v] of [['month', '2031-1'], ['nav', '1'], ['year', '-1']]) { const n = w.asked.length; assert.equal(w.ev('click', w.attr(k, v)), true, k); await tick(); assert.equal(w.asked.length, n + 1, k + ' 로그인 안내'); }
  const sel = { id: 'mc-purpose', value: 'move' }; assert.equal(w.ev('change', () => null, sel), true); await tick(); assert.match(w.asked.at(-1), /일정에 맞는 날/); 
  assert.equal(w.ev('change', () => null, { id: 'mc-purpose', value: '' }), false, '일상 흐름으로 되돌리기는 자유');
  // 타로: 첫 번째는 끝까지, 두 번째부터 묻는다
  w = world({ hash: '#/tarot/play?m=today' }); const go = q => q === '#go' ? {} : null;
  assert.equal(w.ev('click', go), false); w.H.ss('tarot', { spread: 'one', pick: null, step: 'spread' }); assert.equal(w.ev('click', go), false, '고르다 나간 것은 세지 않는다');
  w.H.ss('tarot', { spread: 'three', picks: [1, 2] }); assert.equal(w.store.get('mt_tarot_guest'), undefined); w.H.ss('tarot', { spread: 'three', picks: [1, 2, 3] }); assert.equal(w.store.get('mt_tarot_guest'), '1');
  assert.equal(w.ev('click', go), true); await tick(); assert.match(w.asked.at(-1), /한 번 더 뽑아/);
  w.H.ss('tarot', { m: 'today', spread: 'one', pick: null, picks: [], step: 'spread' }); w.H.routes['tarot/play']({}, {}); assert.equal(w.H.ss('tarot').step, 'ask', '남은 고르기 단계는 질문 화면부터');
  // 로그인 중·로그인 기능 꺼짐·확인 실패는 막지 않는다
  w = world({ hash: '#/today', ls: { 'sb-x-auth-token': JSON.stringify({ access_token: 'a', expires_at: Date.now() / 1000 + 999, user: {} }) } }); assert.equal(w.ev('click', w.attr('nav', '1')), false);
  for (const off of [true, 'net']) { w = world({ hash: '#/today', off }); w.ev('click', w.attr('nav', '1')); await tick(); assert.equal(w.asked.length, 0); assert.equal(w.ev('click', w.attr('nav', '1')), false); }
  console.log('free-login-gate-sim ok: 캘린더 이번 달 자유·다른 달/해/택일 로그인, 타로 한 번 무료·두 번째부터 로그인, 꺼짐·실패 통과');
})().catch(e => { console.error(e); process.exit(1); });
