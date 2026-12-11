// 궁합 단독 상품(cpm, 2026-12-08) 검사:  node tests/compat-product-sim.mjs
//   - 상품표: kind 'compat'·포함 횟수(uses, 관리자 1~100)·가격 0 이면 판매 안 함·묶음(전체 열기)에 안 들어감
//   - 결제 정보(access): 세계 구매 창 목록(products)이 아니라 compat 으로 따로. 주문은 사주(sd)가 있어야 하고 이 사주에 붙는다
//   - 횟수 장부: 궁합 상품으로만 열면 기본 3회 없이 상품 횟수 → 이용권 순. 인연운 권한이 있으면 기본 3회 → 상품 → 이용권
//   - /api/love-compat: 인연운이 없어도 궁합 상품이 있으면 열림(여러 명 궁합 포함), 없으면 잠김 + 점수만 무료 미리보기 1회
//   - 화면: 궁합 화면(report/compat/)·타임라인 궁합 카드·마이페이지 열기·관리자 포함 횟수 칸
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(root, p)).href);
const R = p => fs.readFileSync(path.join(root, p), 'utf8');
const C = await imp('functions/_commerce.js'), L = await imp('functions/_love-compat.js');
const order = await imp('functions/api/commerce/order.js'), access = await imp('functions/api/commerce/access.js'), api = await imp('functions/api/love-compat.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };

// ── 1. 상품표
const def = C.DEFAULT_PRODUCTS.find(x => x.id === 'cpm');
ok(def && def.kind === 'compat' && def.uses === 25 && def.price === 0 && def.worlds.join() === 'cpm', '궁합 상품 기본값 오류');
let ps = C.cleanProducts([{ id: 'cpm', price: 4900, uses: 15 }, { id: 'w1', uses: 50 }]);
ok(ps.find(x => x.id === 'cpm').uses === 15 && ps.find(x => x.id === 'cpm').price === 4900 && !('uses' in ps.find(x => x.id === 'w1')), '포함 횟수 저장 오류');
ok(C.cleanProducts([{ id: 'cpm', uses: 0 }]).find(x => x.id === 'cpm').uses === 25 && C.cleanProducts([{ id: 'cpm', uses: 101 }]).find(x => x.id === 'cpm').uses === 25, '포함 횟수 범위 밖 값을 받음');

// ── 2. 결제 정보·주문 (가짜 KV·Supabase)
const store = new Map(), orders = [], kvRows = new Map();
const KV = { async get(k, t) { const v = store.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { store.set(k, String(v)); }, async delete(k) { store.delete(k); }, async list() { return { keys: [] }; } };
store.set('worlds:config', JSON.stringify({ worlds: [{ id: 'w1', access: 'paid' }, { id: 'w3', access: 'paid' }] }));
store.set(C.PRODUCTS_KEY, JSON.stringify({ products: [{ id: 'cpm', price: 4900, uses: 10, active: true }, { id: 'w3', price: 6900, active: true }] }));
const UA = '00000000-0000-0000-0000-00000000000a', UB = '00000000-0000-0000-0000-00000000000b';
let cpmOwner = UA;   // 이 회원만 궁합 상품을 가짐
global.fetch = async (u, init = {}) => {
  u = String(u); const m = (init.method || 'GET').toUpperCase(), res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
  if (u.includes('/auth/v1/user')) { const a = init.headers.authorization || ''; return a.endsWith('tok-a') ? res({ id: UA, email: 'a@x.test' }) : a.endsWith('tok-b') ? res({ id: UB, email: 'b@x.test' }) : res({}, 401); }
  if (u.includes('/rest/v1/commerce_orders') && m === 'POST') { orders.push(JSON.parse(init.body)); return res(null, 201); }
  if (u.includes('/rest/v1/kv')) { if (m === 'POST') { const b = JSON.parse(init.body); kvRows.set(b.key, b); return res(null, 201); } const k = decodeURIComponent((u.match(/[?&]key=eq.([^&]+)/) || [])[1] || ''); return res(kvRows.has(k) ? [kvRows.get(k)] : []); }
  if (u.includes('/rest/v1/commerce_entitlements') && m === 'GET') {
    const uid = decodeURIComponent((u.match(/user_id=eq\.([^&]+)/) || [])[1] || '');
    if (u.includes('world=eq.cpm')) return res(uid === cpmOwner ? [{ order_id: 'mtCPM000001', granted_at: '2026-12-08' }] : []);
    if (u.includes('select=world')) return res(uid === cpmOwner ? [{ world: 'cpm' }] : []);
    return res([]);
  }
  if (u.includes('/rest/v1/')) return res(m === 'GET' ? [] : null, m === 'GET' ? 200 : 204);
  throw new Error('unexpected ' + u);
};
const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon', PORTONE_STORE_ID: 's', PORTONE_CHANNEL_KEY: 'c', PORTONE_API_SECRET: 'x' };
const call = (mod, body, h = {}) => mod.onRequestPost({ env, request: new Request('http://x/', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9', ...h }, body: JSON.stringify(body) }), waitUntil: () => { } });
const A = { 'x-member-token': 'tok-a' }, B = { 'x-member-token': 'tok-b' };
const meIn = { year: 1992, month: 6, day: 23, hour: 1, minute: 45, calendar: 'solar', gender: 'M', lon: 127.15 };
const pIn = { name: '상대', year: 1999, month: 12, day: 6, hour: 8, minute: 15, calendar: 'solar', gender: 'F', lon: 127.15, rel: 'lover' };
const sd = L.sdOf(L.chartOf(L.cleanBirth(meIn), {}));
let r = await call(access, { sd }, A), d = await r.json();
ok(Array.isArray(d.compat) && d.compat.length === 1 && d.compat[0].price === 4900 && d.compat[0].uses === 10 && d.compat[0].owned === true, '결제 정보 compat 오류 ' + JSON.stringify(d.compat));
ok(!(d.products || []).some(x => x.id === 'cpm'), '궁합 상품이 세계 구매 창 목록에 섞임');
ok(!(await C.productWorlds(env, C.DEFAULT_PRODUCTS.find(x => x.id === 'bundle'))).includes('cpm'), '묶음에 궁합 상품이 들어감');
r = await call(order, { productId: 'cpm' }, B); ok(r.status === 400, '사주 없이 궁합 상품 주문이 됨 ' + r.status);
r = await call(order, { productId: 'cpm', sd, label: '나' }, B); d = await r.json();
ok(r.status === 200 && d.amount === 4900 && d.worlds.join() === 'cpm' && /^sj_/.test(orders[0].saju_key), '궁합 상품 주문 실패 ' + r.status + JSON.stringify(d));
r = await call(order, { productId: 'cpm', sd }, A); ok(r.status === 409, '이미 산 궁합 상품을 다시 살 수 있음 ' + r.status);

// ── 3. 횟수 장부
{ const mem = new Map(), kv = { async get(k) { return mem.has(k) ? mem.get(k) : null; }, async put(k, v) { mem.set(k, String(v)); } };
  const use = async ctx => { const s = await L.quotaCheck(kv, ctx); if (!s.ok) return s; return L.quotaCommit(kv, s); };
  const only = ids => ({ memberId: 'm1', ip: '1.1.1.1', passIds: ids || [], cpmIds: ['mtCPM1'], cpmSize: 10, base: false });
  let q = await L.quotaLeft(kv, only());
  ok(q.left === 10 && q.limit === 10 && q.base === 0 && q.cpm === 1 && q.cpmSize === 10, '궁합 상품만: 기본 없이 10회 ' + JSON.stringify(q));
  q = await use(only()); ok(q.cpmId === 'mtCPM1' && !q.passId && q.left === 9, '첫 회는 궁합 상품 몫 ' + JSON.stringify(q));
  for (let i = 0; i < 9; i++) q = await use(only());
  ok(q.left === 0, '10회 다 씀 ' + JSON.stringify(q));
  q = await use(only()); ok(q.ok === false && q.error === 'quota-out', '다 쓰면 막힘 ' + JSON.stringify(q));
  q = await use(only(['mtPASS1'])); ok(q.passId === 'mtPASS1' && !q.cpmId && q.left === 9, '그다음은 이용권 ' + JSON.stringify(q));
  mem.clear();
  const both = { memberId: 'm2', ip: '1.1.1.2', passIds: [], cpmIds: ['mtCPM2'], cpmSize: 10, base: true };
  q = await L.quotaLeft(kv, both); ok(q.left === 13 && q.base === 3, '인연운 + 궁합 상품: 3 + 10 ' + JSON.stringify(q));
  for (let i = 0; i < 3; i++) q = await use(both);
  ok(!q.cpmId && q.left === 10, '기본 3회를 먼저 ' + JSON.stringify(q));
  q = await use(both); ok(q.cpmId === 'mtCPM2', '기본 다음은 궁합 상품 ' + JSON.stringify(q));
  q = await L.quotaLeft(kv, { memberId: 'm3', ip: '1.1.1.3', passIds: [] }); ok(q.left === 3 && q.base === 3 && q.cpm === 0, '예전 인연운 사용자는 그대로 3회 ' + JSON.stringify(q)); }

// ── 4. /api/love-compat
r = await call(api, { a: 'status', me: meIn, name: '나', device: 'dev-aaaaaaaaaaaaaaaa' }, A); d = await r.json();
ok(d.ok && d.access.ok && d.access.via === 'compat' && d.group === true && d.quota && d.quota.left === 10 && d.quota.base === 0, '궁합 상품만 산 회원이 열리지 않음 ' + JSON.stringify(d));
r = await call(api, { a: 'run', me: meIn, name: '나', partner: pIn, partnerName: '상대', device: 'dev-aaaaaaaaaaaaaaaa' }, A); d = await r.json();
ok(r.status === 200 && d.ok && d.result && d.result.views && d.quota.left === 9 && !('cpmId' in d.quota) && !('passId' in d.quota), '궁합 상품으로 보기 실패·주문번호 노출 ' + r.status + JSON.stringify(d.quota));
r = await call(api, { a: 'group', me: meIn, name: '나', includeMe: true, people: [pIn, { ...pIn, name: '셋째', year: 1988 }], device: 'dev-aaaaaaaaaaaaaaaa' }, A); d = await r.json();
ok(r.status === 200 && d.ok && d.quota.left === 8, '궁합 상품으로 여러 명 궁합(스위치 꺼짐)이 안 열림 ' + r.status + JSON.stringify(d).slice(0, 200));
r = await call(api, { a: 'status', me: meIn, name: '나', device: 'dev-bbbbbbbbbbbbbbbb' }, B); d = await r.json();
ok(d.ok && !d.access.ok && d.access.reason === 'purchase' && d.compat.product && d.compat.product.price === 4900 && d.compat.teaser > 0, '못 산 회원 상태(상품·미리보기) 오류 ' + JSON.stringify(d));
r = await call(api, { a: 'run', me: meIn, name: '나', partner: pIn, device: 'dev-bbbbbbbbbbbbbbbb' }, B); ok(r.status === 402, '못 산 회원이 궁합을 봄 ' + r.status);
r = await call(api, { a: 'teaser', me: meIn, name: '나', partner: pIn, partnerName: '상대', device: 'dev-bbbbbbbbbbbbbbbb' }, B); d = await r.json();
const tv = d.result && d.result.views && d.result.views.lover;
ok(r.status === 200 && d.teaser && tv && tv.names && tv.relLabel && !('score' in tv) && !tv.grade && !tv.parts && !tv.directions && !d.result.amhap && !d.result.day, '미리보기에 점수·등급이 실려 나감(미구매자는 이름·간지만) ' + r.status + JSON.stringify(d).slice(0, 300));
ok(!/"score"|"grade"|"tone"/.test(JSON.stringify(d)), '미리보기 응답 어딘가에 점수·등급 값이 남음');
r = await call(api, { a: 'teaser', me: meIn, name: '나', partner: pIn, device: 'dev-bbbbbbbbbbbbbbbb' }, B); d = await r.json();
ok(r.status === 200 && d.teaser, '미리보기 두 번째가 막힘(2026-12-11부터 횟수 제한 없음) ' + r.status);
{ const tk = [...kvRows.keys()].find(k => k.includes(':teaser-ip:')); ok(tk && String(kvRows.get(tk).value) === '2' && ![...kvRows.keys()].some(k => k.includes(':teaser:u:')), '미리보기는 IP 하루 키에만 세어야 함 ' + tk);
  kvRows.set(tk, { ...kvRows.get(tk), value: '200' }); r = await call(api, { a: 'teaser', me: meIn, name: '나', partner: pIn, device: 'dev-bbbbbbbbbbbbbbbb' }, B); d = await r.json(); ok(r.status === 429 && d.error === 'ip-limit', '미리보기 IP 하루 남용 방지가 없음 ' + r.status);
  r = await call(api, { a: 'status', me: meIn, name: '나', device: 'dev-bbbbbbbbbbbbbbbb' }, B); d = await r.json(); ok(d.compat.teaser === 0, '미리보기 IP 한도 뒤 상태 ' + d.compat.teaser); kvRows.delete(tk); }
r = await call(api, { a: 'teaser', me: meIn, name: '나', partner: pIn, device: 'dev-aaaaaaaaaaaaaaaa' }, A); ok(r.status === 400, '이미 열린 회원에게 미리보기를 줌 ' + r.status);
store.set(C.PRODUCTS_KEY, JSON.stringify({ products: [{ id: 'cpm', price: 0 }, { id: 'w3', price: 6900, active: true }] }));
r = await call(api, { a: 'teaser', me: meIn, name: '나', partner: pIn, device: 'dev-cccccccccccccccc' }, B); ok(r.status === 403, '판매 안 할 때 미리보기가 열림 ' + r.status);
r = await call(api, { a: 'status', me: meIn, name: '나', device: 'dev-cccccccccccccccc' }, B); d = await r.json(); ok(d.compat && d.compat.product === null && d.compat.teaser === 0, '판매 안 할 때 상품 정보가 나감');

// ── 5. 화면 연결
const LC = R('report/v2/love-compat.js'), PW = R('report/v2/paywall.js'), TLs = R('report/hub/hub-timeline.js'), ME = R('report/hub/hub-me.js'), ADM = R('report/admin/v2-commerce.js'), APP = R('report/compat/compat-app.js'), IDX = R('report/compat/index.html');
ok(/mount: mount, refresh: refresh/.test(LC) && /a: 'teaser'/.test(LC) && /readingLocked: \{ world: 'cpm' \}/.test(LC), '궁합 모듈 단독 화면·미리보기·구매 창 연결');
{ const th = LC.slice(LC.indexOf('function teaserHtml'), LC.indexOf('function standaloneLocked')); ok(th && !/Rr\.score|Rr\.grade|\bsc\b|SUMMARY/.test(th) && /lc-veil/.test(th) && /data-lc="buycpm"/.test(th), '미리보기 화면이 점수·등급을 그림(흐린 자리표시·구매 단추여야)'); }
ok(/lk\.world === 'cpm'/.test(PW) && /\(d && d\.compat\) \|\| \[\]/.test(PW), '구매 창이 궁합 상품을 모름');
ok(/compatCardHtml\(\)/.test(TLs) && /href="\/report\/compat\/"/.test(TLs) && /compat: \(d\.compat \|\| \[\]\)\[0\]/.test(TLs), '타임라인 궁합 카드 없음');
ok(/data-world="cpm"/.test(ME) && /mt_cp_input/.test(ME) && /mt_cp_input/.test(APP) && /data-compat=/.test(R('report/my/index.html')), '마이페이지 궁합 열기 없음');
ok(LC.includes('out = !(S.locked && S.standalone) && q'), '단독 미리보기가 남은 횟수 0을 다 씀으로 봄');
ok(LC.includes('if (S.standalone && !S.checked) return'), '구매 확인 전 입력 폼이 먼저 보임');
ok(/data-p="uses"/.test(ADM) && /o\.uses = /.test(ADM), '관리자 포함 횟수 칸 없음');
ok(/LoveCompat\.mount\(/.test(APP) && /paywall\.js\?v=/.test(IDX) && /love-compat\.js\?v=/.test(IDX) && /data-lc-root/.test(IDX), '궁합 화면 구성');
ok(/cpm: '궁합'/.test(R('functions/_mail.js')), '구매 메일에 궁합 이름 없음');

if (fails.length) { console.error('실패 ' + fails.length + '건\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✓ compat-product-sim 통과 — 궁합 상품표·결제 정보 분리·주문·횟수 장부·잠금/열림·여러 명·미리보기(횟수 제한 없음·IP 하루 한도)·화면 연결');
