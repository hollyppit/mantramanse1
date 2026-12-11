// 토스 미니앱(앱인토스, appName mantra-fortune) 전용 서버 공용 모듈. 파일명이 _ 로 시작해 라우트로 노출되지 않는다.
// 웹 버전(Supabase 회원·포트원 결제)과 섞지 않는다: 토스 회원은 userKey 로만 식별하고, 권한은 KV 'toss:' 키에 따로 둔다.
// 구분 문서: docs/TOSS_MINIAPP.md
//
// 필요한 설정(Cloudflare Pages 환경변수·바인딩, 값은 저장소에 넣지 않는다):
//   TOSS_SESSION_SECRET  미니앱 세션 서명 키(긴 임의 문자열)
//   토스 API 호출(mTLS) — 둘 중 하나:
//     TOSS_PROXY_URL + TOSS_PROXY_SECRET  국내 mTLS 프록시(예전 '운명의 거울' toss-local-proxy 방식: POST {url}/mtls {path,method,headers,body} → {status,body})
//     TOSS_MTLS                           Cloudflare mTLS 인증서 바인딩(토스가 Cloudflare 송신을 막으면 실패할 수 있음)
//   TOSS_UNLINK_BASIC    콘솔의 '연결 끊기 콜백' Basic Auth 값(콜백 인증)
//   TOSS_SKU_MAP         (선택) 콘솔 상품 sku → 웹 상품 id JSON. 예 {"mf_w1":"w1"}. 없으면 DEFAULT_SKU_MAP
//   TOSS_DEV_ORIGIN      (선택) 개발용 추가 허용 Origin. 예 http://localhost:3000
import { kvOf } from './_store.js';
import { loadProducts, productWorlds, sajuKey, accessUntil, PASS_KEY } from './_commerce.js';

export const TOSS_API = 'https://apps-in-toss-api.toss.im';
export const APP_NAME = 'mantra-fortune';
// SDK 3.1.0 이상 운영·QR 테스트 주소 + 3.0.x 주소(롤백 대비)
export const MINIAPP_ORIGINS = [
  `https://${APP_NAME}.apps.tossmini.com`, `https://${APP_NAME}.private-apps.tossmini.com`,
  `https://${APP_NAME}.web.tossmini.com`, `https://${APP_NAME}.private-web.tossmini.com`,
];
// 콘솔 인앱 상품 ID(토스가 정해 줌, 2026-12-11 등록) → 웹 상품 id. 바꾸려면 TOSS_SKU_MAP 으로 덮어쓴다.
// 'newyear' = 연도 없는 신년운세 상품 하나: 그때 판매 중인 해의 tjYYYY 로 이어진다(productForSku)
export const SKU_NEWYEAR = 'newyear';
export const DEFAULT_SKU_MAP = {
  'ait.0000114708.c1069938.0aae67eb29.6928261229': 'w1',        // 종합풀이
  'ait.0000114708.c66665ba.ffdb9600f2.6928375184': 'w2',        // 재물운 심화
  'ait.0000114708.217c11d0.c3961651c9.6928557197': 'w7',        // 커리어운 심화
  'ait.0000114708.99ceb95b.1918e52555.6928512600': 'w3',        // 인연운 심화
  'ait.0000114708.6a94ae83.9d9a432159.6928864539': 'bundle',    // 전체 열기
  'ait.0000114708.f7f439b3.cf7b4b2482.6928904808': SKU_NEWYEAR, // 토정비결·신년운세(해마다 재사용)
  'ait.0000114708.b4730008.ef01aa1f4d.6928984769': 'cpm',       // 궁합
  'ait.0000114708.5baf728c.08f85d9ab1.6929045110': 'cp10',      // 궁합 10회 이용권
};
export const SESSION_DAYS = 30;
const RECHECK_MS = 24 * 3600 * 1000;   // 환불 여부 다시 확인 간격

// ── CORS: 미니앱 주소만 ──
export function allowedOrigin(request, env) {
  const o = request.headers.get('origin') || '';
  const extra = String((env && env.TOSS_DEV_ORIGIN) || '').split(',').map(s => s.trim()).filter(Boolean);
  return MINIAPP_ORIGINS.includes(o) || extra.includes(o) ? o : null;
}
export function cors(request, env) {
  const o = allowedOrigin(request, env);
  return o ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, x-toss-session', vary: 'origin' } : { vary: 'origin' };
}
export const reply = (request, env, data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors(request, env) },
});
export const preflight = (request, env) => new Response(null, { status: allowedOrigin(request, env) ? 204 : 403, headers: cors(request, env) });

// ── 토스 API(mTLS) ──
export async function tossFetch(env, path, { method = 'GET', headers = {}, body = null } = {}) {
  const h = { 'content-type': 'application/json', ...headers };
  if (env.TOSS_PROXY_URL && env.TOSS_PROXY_SECRET) {
    const r = await fetch(String(env.TOSS_PROXY_URL).replace(/\/$/, '') + '/mtls', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.TOSS_PROXY_SECRET },
      body: JSON.stringify({ path, method, headers: h, body }),
    });
    if (!r.ok) throw new Error('toss-proxy ' + r.status);
    const { status, body: text } = await r.json();
    return { status, data: safeParse(text) };
  }
  if (env.TOSS_MTLS && typeof env.TOSS_MTLS.fetch === 'function') {
    const r = await env.TOSS_MTLS.fetch(TOSS_API + path, { method, headers: h, body, signal: AbortSignal.timeout(10000) });
    return { status: r.status, data: safeParse(await r.text()) };
  }
  throw new Error('toss-not-configured');
}
const safeParse = t => { try { return JSON.parse(t); } catch { return null; } };
export const tossReady = env => !!((env.TOSS_PROXY_URL && env.TOSS_PROXY_SECRET) || (env.TOSS_MTLS && env.TOSS_MTLS.fetch)) && !!env.TOSS_SESSION_SECRET;

// ── 세션: { uk(userKey), exp } 를 HMAC-SHA256 으로 서명. 개인정보는 담지 않는다 ──
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}
export async function makeSession(env, userKey, now = Date.now()) {
  const body = b64u(new TextEncoder().encode(JSON.stringify({ uk: String(userKey), exp: now + SESSION_DAYS * 864e5 })));
  return body + '.' + await hmac(env.TOSS_SESSION_SECRET, 'toss-session:v1:' + body);
}
export async function readSession(env, token, now = Date.now()) {
  if (!env.TOSS_SESSION_SECRET || typeof token !== 'string' || token.length > 600) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const want = await hmac(env.TOSS_SESSION_SECRET, 'toss-session:v1:' + body);
  if (want.length !== sig.length) return null;
  let diff = 0; for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff) return null;
  let p; try { p = JSON.parse(new TextDecoder().decode(fromB64u(body))); } catch { return null; }
  if (!p || !/^\d{1,20}$/.test(String(p.uk)) || !(p.exp > now)) return null;
  return { userKey: String(p.uk), exp: p.exp };
}

// ── 상품·권한 ──
export function skuMap(env) {
  try { const m = env.TOSS_SKU_MAP ? JSON.parse(env.TOSS_SKU_MAP) : null; if (m && typeof m === 'object') return m; } catch {}
  return DEFAULT_SKU_MAP;
}
// wanted: 미니앱이 누른 웹 상품 id(신년운세만 씀 — 어느 해를 샀는지). 없거나 이상하면 판매 중인 가장 최근 해
export async function productForSku(env, sku, wanted) {
  const id = skuMap(env)[String(sku || '')];
  if (!id) return null;
  const list = await loadProducts(env);
  if (id === SKU_NEWYEAR) {
    const ny = list.filter(p => /^tj\d{4}$/.test(p.id) && p.active).sort((a, b) => b.id.localeCompare(a.id));
    return ny.find(p => p.id === wanted) || ny[0] || null;
  }
  return list.find(p => p.id === id) || null;
}
const userKeyOf = uk => 'toss:user:' + uk;
const orderKeyOf = id => 'toss:order:' + id;
export async function loadUser(env, uk) {
  const v = await kvOf(env).get(userKeyOf(uk), 'json');
  return v && Array.isArray(v.ents) ? v : { ents: [] };
}
export const saveUser = (env, uk, rec) => kvOf(env).put(userKeyOf(uk), JSON.stringify(rec));
export const activeEnts = (rec, now = Date.now()) => rec.ents.filter(e => !e.refunded && e.until > now);
// 산 사주의 출생 정보(2026-12-11 사용자 "토스용 마이페이지에서도 구매한 상품은 바로 열람", "사주 정보도 계정에 저장"):
//   rec.sajus[사주 식별값] = { birth, label, at } (api/toss/sajus.js 가 저장·삭제). 유효한 구매가 있는 사주만 돌려준다.
//   다른 기기·앱을 다시 깔아도 마이페이지에서 바로 열 수 있다. 연결 끊기(forgetUser)는 기록 전체를 지운다.
export const MAX_SAJUS = 30;
export function ownedSajus(rec, now = Date.now()) {
  const live = new Set(activeEnts(rec, now).map(e => e.sk)), out = {};
  for (const [k, v] of Object.entries(rec.sajus || {})) if (live.has(k) && v && v.birth) out[k] = { birth: v.birth, label: v.label || '' };
  return out;
}

// 주문 상태 조회(mTLS). x-toss-user-key 를 보내 구매자 일치(purchaserMatched)도 본다.
export async function orderStatus(env, orderId, userKey) {
  const r = await tossFetch(env, '/api-partner/v1/apps-in-toss/order/get-order-status', {
    method: 'POST', headers: userKey ? { 'x-toss-user-key': String(userKey) } : {}, body: JSON.stringify({ orderId }),
  });
  const d = r.data || {};
  if (d.resultType !== 'SUCCESS' || !d.success) return { ok: false, error: (d.error && (d.error.errorCode || d.error.reason)) || ('status-' + r.status) };
  return { ok: true, ...d.success };
}

// 결제된 주문을 권한으로 바꾼다. 같은 주문은 한 번만(다른 사람이 같은 orderId 를 보내면 거절).
export async function grant(env, { userKey, orderId, sku, saju, productId }, now = Date.now()) {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(String(orderId || ''))) return { ok: false, error: 'bad-order' };
  const product = await productForSku(env, sku, productId);
  if (!product || !product.active) return { ok: false, error: 'unknown-sku' };
  // 궁합 이용권(kind 'pass')은 사주와 무관 — 웹과 같은 자리값(PASS_KEY)으로 적는다
  const key = product.kind === 'pass' ? PASS_KEY : await sajuKey(saju);
  if (!key) return { ok: false, error: 'bad-saju' };
  const kv = kvOf(env);
  const used = await kv.get(orderKeyOf(orderId), 'json');
  if (used && used.uk !== String(userKey)) return { ok: false, error: 'order-owner' };
  const rec = await loadUser(env, userKey);
  if (used && rec.ents.some(e => e.o === orderId)) return { ok: true, already: true, ents: activeEnts(rec, now) };

  const st = await orderStatus(env, orderId, userKey);
  if (!st.ok) return { ok: false, error: 'order-check', detail: st.error };
  if (st.sku && st.sku !== sku) return { ok: false, error: 'sku-mismatch' };
  // 토스 안내: 구매자 일치가 true 로 확인될 때만 지급(false·null·없음은 모두 거절)
  if (st.purchaserMatched !== true) return { ok: false, error: 'order-owner' };
  if (!['PURCHASED', 'PAYMENT_COMPLETED'].includes(st.status)) return { ok: false, error: 'not-paid', status: st.status };

  await kv.put(orderKeyOf(orderId), JSON.stringify({ uk: String(userKey), at: now }));
  const worlds = await productWorlds(env, product);
  const until = Date.parse(accessUntil(now));   // 웹과 같은 12개월 규칙(ISO → ms)
  for (const w of worlds) rec.ents.push({ sk: key, w, o: orderId, sku, p: product.id, at: now, until, chk: now });
  await saveUser(env, userKey, rec);
  return { ok: true, ents: activeEnts(rec, now) };
}

// 권한 목록. 하루 넘게 확인 안 한 주문은 환불 여부를 다시 본다(토스 API 실패 시엔 그대로 둔다).
export async function access(env, userKey, now = Date.now()) {
  const rec = await loadUser(env, userKey);
  const stale = [...new Set(rec.ents.filter(e => !e.refunded && e.until > now && now - (e.chk || 0) > RECHECK_MS).map(e => e.o))].slice(0, 5);
  let changed = false;
  for (const o of stale) {
    let st; try { st = await orderStatus(env, o, userKey); } catch { continue; }
    if (!st.ok) continue;
    for (const e of rec.ents) if (e.o === o) { e.chk = now; if (st.status === 'REFUNDED') e.refunded = true; }
    changed = true;
  }
  if (changed) await saveUser(env, userKey, rec);
  return activeEnts(rec, now);
}

// 이 토스 회원이 이 사주로 이 세계를 열었는가(유료 장 잠금 chapterGate 가 부른다)
export async function tossOwns(env, userKey, sd, world, now = Date.now()) {
  return tossOwnsKey(env, userKey, await sajuKey(sd), world, now);
}
// 그 사주(또는 PASS_KEY)·세계의 유효 주문번호(산 순서) — 궁합 횟수 장부(_love-compat.js)의 상품·이용권 주문 목록 자리
export async function tossOrderIds(env, userKey, key, world, now = Date.now()) {
  if (!key || !userKey || userKey === '-') return [];
  const ents = activeEnts(await loadUser(env, userKey), now).filter(e => e.sk === key && e.w === world).sort((a, b) => a.at - b.at);
  return [...new Set(ents.map(e => e.o))];
}
// 사주 식별값(sajuKey 결과)을 이미 알 때 — 신년운세처럼 서버가 출생 입력으로 직접 계산하는 곳(_newyear.js newyearGate).
export async function tossOwnsKey(env, userKey, key, world, now = Date.now()) {
  if (!key || !userKey || userKey === '-') return false;
  return activeEnts(await loadUser(env, userKey), now).some(e => e.sk === key && e.w === world);
}

// 연결 끊기(토스 → 우리 콜백): 그 사용자 기록을 지운다. 주문 번호는 '이미 쓴 주문'으로만 남겨(사용자 키 없이) 다른 사람이 다시 쓰지 못하게 한다.
export async function forgetUser(env, userKey) {
  const kv = kvOf(env);
  const rec = await loadUser(env, userKey);
  for (const o of new Set(rec.ents.map(e => e.o))) await kv.put(orderKeyOf(o), JSON.stringify({ uk: '-', at: Date.now() }));
  await kv.delete(userKeyOf(userKey));
}
