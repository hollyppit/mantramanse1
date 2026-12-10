// POST /api/toss/hub — 토스 미니앱이 웹 화면(운명의 타임라인 report/hub · 상세풀이 report/v2)을 그대로 띄울 때 부르는 웹 공개 API 통로. 미니앱 public/mf/hub-bridge.js 가 부른다.
//   { p, q?, body? }  p = 아래 표의 웹 API 이름. q 는 '?a=…' 물음표 값(표에 적힌 키만 넘김), body 는 POST 본문(JSON 그대로).
//     공개 GET(관리자 값 없이 웹 응답 그대로): 설정·목차·미디어 목록 등
//     공개 POST(웹에서도 로그인 없이 부르는 것: 검수 지식 심화·전생 이야기·관계 추정·질문 답·깊이 읽기·주역 상세): 웹과 같은 IP 한도(cf-connecting-ip 를 넘김)
//   { p: 'access', session?, saju? } → 웹 POST /api/commerce/access 와 같은 모양의 가격·구매 여부(worlds·products·compat·annual). 구매 여부는 토스 구매 권한으로 본다.
//     결제는 토스 인앱 결제라 configured.pay=true, member 는 늘 채운다(웹 구매 창이 웹 로그인 버튼 대신 구매 버튼을 그리게. 토스 로그인은 구매 버튼을 누를 때 미니앱이 한다, logged = 지금 토스 로그인 여부).
// 웹 주소(/api/…)는 오픈 전 사이트 잠금에 걸리고 미니앱은 잠금 쿠키가 없어 이 통로를 둔다. 그림 주소(/api/clipfile?k=)는 /api/toss/tarot-img?k= 로 바꿔 준다.
import { reply, preflight, allowedOrigin, readSession, access } from '../../_toss.js';
import { sajuKey, worldAccess, freeChapters, loadProducts, productWorlds } from '../../_commerce.js';
import * as luckFlags from '../luck-flags.js';
import * as onboarding from '../onboarding.js';
import * as worlds from '../worlds.js';
import * as newyearEntry from '../newyear/entry.js';
import * as newyearLook from '../newyear/look.js';
import { YEARS as NY_YEARS } from '../../_newyear-runtime.js';
import * as luckPhrases from '../luck-phrases.js';
import * as awakening from '../awakening.js';
import * as readingEditorial from '../reading-editorial.js';
import * as narrativeRules from '../narrative-rules.js';
import * as readingMetrics from '../reading-metrics.js';
import * as reportContent from '../report-content.js';
import * as media from '../media.js';
import * as story from '../story.js';
import * as assets from '../assets.js';
import * as prologue from '../prologue.js';
import * as sealScenes from '../seal-scenes.js';
import * as weaponLinks from '../weapon-links.js';
import * as wishSpots from '../wish-spots.js';
import * as healthEducation from '../health-education.js';
import * as deepAi from '../deep-ai.js';
import * as iching from '../iching.js';
import * as ik from '../ik.js';
import * as pastStory from '../past-story.js';
import * as lifeAi from '../life-ai.js';
import * as readingAnswer from '../reading-answer.js';
import * as review from '../review.js';

// 이름 → [모듈, 넘길 물음표 키, 고정 물음표 값]
const GET = {
  'luck-flags': [luckFlags], onboarding: [onboarding], worlds: [worlds], 'newyear/entry': [newyearEntry], 'newyear/look': [newyearLook, ['year']], 'luck-phrases': [luckPhrases],
  awakening: [awakening, ['pillar', 'gender']], 'reading-editorial': [readingEditorial], 'narrative-rules': [narrativeRules],
  'reading-metrics': [readingMetrics, [], { config: '1' }], 'report-content': [reportContent], media: [media], story: [story], assets: [assets],
  prologue: [prologue], 'seal-scenes': [sealScenes], 'weapon-links': [weaponLinks], 'wish-spots': [wishSpots], 'health-education': [healthEducation],
  'deep-ai': [deepAi, ['device'], { a: 'status' }], iching: [iching, [], { a: 'status' }],
};
const POST = {
  ik: [ik, [], { a: 'deep' }], 'past-story': [pastStory], 'life-ai': [lifeAi], 'reading-answer': [readingAnswer],
  'deep-ai': [deepAi, ['device'], { a: 'tarot' }], iching: [iching, [], { a: 'detail' }],
  review: [review],   // 2026-12-11 주제 끝 후기(별점·글): 웹 비회원 후기와 같게 저장(IP 하루 한도 그대로). 전엔 미니앱이 보내지 않아 저장 안 됨
};
const PER_DEVICE = new Set(['deep-ai', 'iching']);   // 기기·사람마다 다른 상태 — 가까운 서버에 두지 않는다
export const tossClip = t => String(t).replace(/\/api\/clipfile\?k=/g, '/api/toss/tarot-img?k=');
const MAX_BODY = 160000;

function urlOf(p, def, q) {
  const url = new URL('https://toss.invalid/api/' + p);
  const src = new URLSearchParams(typeof q === 'string' ? q.replace(/^\?/, '') : '');
  for (const k of def[1] || []) if (src.get(k)) url.searchParams.set(k, String(src.get(k)).slice(0, 60));
  for (const [k, v] of Object.entries(def[2] || {})) url.searchParams.set(k, v);
  return url;
}
async function run(ctx, def, request) {
  const m = def[0], fn = m['onRequest' + request.method[0] + request.method.slice(1).toLowerCase()] || m.onRequest;
  return fn({ ...ctx, request, waitUntil: ctx.waitUntil || (() => {}) });
}
export async function callWeb(ctx, p, q, method = 'GET', body = null, ip = '') {
  const def = (method === 'POST' ? POST : GET)[p];
  if (!def) return null;
  const headers = { 'content-type': 'application/json' }; if (ip) headers['cf-connecting-ip'] = ip;
  const r = await run(ctx, def, new Request(urlOf(p, def, q), { method, headers, body: method === 'POST' ? JSON.stringify(body == null ? {} : body) : undefined }));
  const text = await r.text();
  let data = null; try { data = JSON.parse(tossClip(text)); } catch { data = null; }
  return { status: r.status, data };
}

export async function hubAccess(env, { session, saju } = {}) {
  const [acc, free, products] = await Promise.all([worldAccess(env), freeChapters(env), loadProducts(env)]);
  const s = session ? await readSession(env, session) : null;
  const key = saju ? await sajuKey(saju) : null;
  let owned = [];
  if (s && key) { try { owned = (await access(env, s.userKey)).filter(e => e.sk === key).map(e => e.w); } catch { owned = []; } }
  const worldsOut = {};
  for (const [id, a] of Object.entries(acc)) {
    if (!a.enabled) continue;
    worldsOut[id] = { paid: a.paid, owned: !a.paid || owned.includes(id), freeChapter: a.paid ? free[id] || null : null };
  }
  const forSale = [], compat = [], annual = [], passes = [];
  for (const p of products) {
    if (!p.active || !(p.price > 0)) continue;
    if (p.kind === 'pass') { passes.push({ id: p.id, name: p.name, kind: p.kind, price: p.price }); continue; }
    if (p.kind === 'compat') { compat.push({ id: p.id, name: p.name, kind: p.kind, price: p.price, uses: p.uses || 25, owned: owned.includes(p.worlds[0]) }); continue; }
    if (p.kind === 'annual') { annual.push({ id: p.id, name: p.name, kind: p.kind, year: p.year || null, price: p.price, owned: owned.includes(p.worlds[0]) }); continue; }
    const ws = await productWorlds(env, p);
    if (!ws.length || ws.every(w => !worldsOut[w] || !worldsOut[w].paid)) continue;
    forSale.push({ id: p.id, name: p.name, kind: p.kind, price: p.price, worlds: ws, owned: ws.every(w => worldsOut[w] && worldsOut[w].owned) });
  }
  return { configured: { login: false, pay: true }, toss: true, member: { provider: 'toss', logged: !!s }, sajuKey: key, worlds: worldsOut, products: forSale, annual, passes, compat };
}

// /api/toss/tarot-img 가 내줄 수 있는 그림·영상 키: 공개 GET 응답(주제 그림·미디어·자산·프롤로그·봉인 장면·온보딩 글)에 실린 것 + 일주 각성 포스터·영상(웹에서도 공개). 1분 보관.
// 그림 키를 찾는 공개 응답. onboarding = 첫 안내 장면·안내자 선택 그림(2026-12-09 토스 앱 테스트에서 첫 화면 그림이 404 로 빠짐)
const KEY_SRC = ['worlds', 'media', 'assets', 'prologue', 'seal-scenes', 'story', 'report-content', 'onboarding', 'newyear/entry', 'weapon-links', 'wish-spots', 'health-education'];
const CLIP = /\/api\/(?:clipfile|toss\/tarot-img)\?k=([\w.-]{1,120})/g;
// 2026-12-11 빠르게: 공개 응답을 한꺼번에(병렬) 모으고, 키 목록을 이 서버 메모리(10분)와 Cloudflare 가까운 서버(caches.default, 10분)에 둔다.
//   목록에 없는 그림(want)을 찾으면 다시 모은다 — 같은 키로는 1분에 한 번만(없는 키를 계속 보내도 매번 모으지 않게).
let keyCache = { at: 0, keys: null, kv: null };
const missed = new Map();   // 목록에 없어서 다시 모은 키 → 시각
const KEYS_TTL = 600000, KEYS_EDGE = 'https://toss-cache.invalid/hub-image-keys';
const edge = () => { try { return typeof caches !== 'undefined' && caches.default || null; } catch { return null; } };
export async function hubImageKeys(env, now = Date.now(), want = '') {
  const retry = want && !(now - (missed.get(want) || 0) < 60000);
  const fresh = c => c && c.keys && now - c.at < KEYS_TTL && (!want || c.keys.has(want) || !retry);
  if (keyCache.kv === env.GLOSSARY_KV && fresh(keyCache)) return keyCache.keys;
  const c = edge();
  if (c) { try { const hit = await c.match(KEYS_EDGE); if (hit) { const j = await hit.json(); const e = { at: j.at, keys: new Set(j.keys), kv: env.GLOSSARY_KV }; if (fresh(e)) { keyCache = e; return e.keys; } } } catch { } }
  if (retry) { missed.set(want, now); if (missed.size > 500) missed.clear(); }
  const out = new Set(), add = v => { for (const m of String(v || '').matchAll(CLIP)) out.add(m[1]); };
  const web = (p, q) => callWeb({ env }, p, q).then(r => { if (r && r.status === 200) add(JSON.stringify(r.data)); }).catch(() => { });
  await Promise.all([
    ...NY_YEARS().map(y => web('newyear/look', '?year=' + y)),   // 신년운세 화면
    ...KEY_SRC.map(p => web(p)),
    (async () => { try { const a = env.GLOSSARY_KV && await env.GLOSSARY_KV.get('awakening:index', 'json'); const one = x => { if (x && x.enabled) [x.posterUrl, x.videoUrl, x.videoWebm].forEach(add); }; ((a && a.videos) || []).forEach(one); ((a && a.ilgan) || []).forEach(one); if (a && a.fallback) [a.fallback.posterUrl, a.fallback.videoUrl, a.fallback.videoWebm].forEach(add); } catch { } })(),
  ]);
  keyCache = { at: now, keys: out, kv: env.GLOSSARY_KV };
  if (c) { try { await c.put(KEYS_EDGE, new Response(JSON.stringify({ at: now, keys: [...out] }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=600' } })); } catch { } }
  return out;
}

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(request, env, { ok: false, error: 'too-large' }, 413);
  let b; try { b = JSON.parse(raw); } catch { b = null; }
  const p = b && typeof b.p === 'string' ? b.p : '';
  try {
    if (p === 'access') return reply(request, env, await hubAccess(env, { session: typeof b.session === 'string' ? b.session : null, saju: b.saju && typeof b.saju === 'object' ? b.saju : null }));
    const method = b && b.method === 'POST' ? 'POST' : 'GET';
    // 2026-12-11 빠르게: 누구에게나 같은 공개 GET 응답은 Cloudflare 가까운 서버에 60초 둔다(관리자 변경은 미니앱에 최대 1분 늦게)
    const shareable = method === 'GET' && GET[p] && !PER_DEVICE.has(p), c = shareable ? edge() : null;
    const ck = c ? 'https://toss-cache.invalid/hub/' + p + '?' + urlOf(p, GET[p], b && b.q).searchParams.toString() : '';
    if (c) { try { const hit = await c.match(ck); if (hit) return reply(request, env, await hit.json(), 200); } catch { } }
    const r = await callWeb(ctx, p, b && b.q, method, b && b.body, request.headers.get('cf-connecting-ip') || '');
    if (!r) return reply(request, env, { ok: false, error: 'bad-p' }, 400);
    if (c && r.status === 200 && r.data != null) { const put = c.put(ck, new Response(JSON.stringify(r.data), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=60' } })).catch(() => { }); try { ctx.waitUntil ? ctx.waitUntil(put) : await put; } catch { } }
    return reply(request, env, r.data == null ? { ok: false } : r.data, r.status);
  } catch {
    return reply(request, env, { ok: false, error: 'hub-failed' }, 500);
  }
}
