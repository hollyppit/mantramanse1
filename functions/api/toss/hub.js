// POST /api/toss/hub — 토스 미니앱 홈(웹 '운명의 타임라인' report/hub 그대로)이 부르는 웹 공개 설정·가격을 한 통로로. 미니앱 public/mf/hub-bridge.js 가 부른다.
//   { p: 'luck-flags' | 'onboarding' | 'worlds' | 'newyear/entry' | 'luck-phrases' | 'awakening', q?: '?pillar=…&gender=…' } → 웹 GET 응답 그대로(관리자 값 없이)
//   { p: 'access', session?, saju? } → 웹 POST /api/commerce/access 와 같은 모양의 가격·구매 여부(worlds·products·compat·annual). 구매 여부는 토스 구매 권한으로 본다.
// 웹 주소(/api/…)는 오픈 전 사이트 잠금에 걸리고 미니앱은 잠금 쿠키가 없어 이 통로를 둔다. 그림 주소(/api/clipfile?k=)는 /api/toss/tarot-img?k= 로 바꿔 준다.
import { reply, preflight, allowedOrigin, readSession, access } from '../../_toss.js';
import { sajuKey, worldAccess, freeChapters, loadProducts, productWorlds } from '../../_commerce.js';
import { onRequestGet as luckFlags } from '../luck-flags.js';
import { onRequestGet as onboarding } from '../onboarding.js';
import { onRequestGet as worlds } from '../worlds.js';
import { onRequestGet as newyearEntry } from '../newyear/entry.js';
import { onRequestGet as luckPhrases } from '../luck-phrases.js';
import { onRequestGet as awakening } from '../awakening.js';

const PUB = { 'luck-flags': luckFlags, onboarding, worlds, 'newyear/entry': newyearEntry, 'luck-phrases': luckPhrases, awakening };
// 손님 화면에 필요한 물음표 값만 넘긴다(관리자 전용 all·stats·draft·hist 등은 버림)
const QKEYS = { awakening: ['pillar', 'gender'] };
export const tossClip = t => String(t).replace(/\/api\/clipfile\?k=/g, '/api/toss/tarot-img?k=');

async function pub(env, p, q) {
  const url = new URL('https://toss.invalid/api/' + p);
  const src = new URLSearchParams(typeof q === 'string' ? q.replace(/^\?/, '') : '');
  for (const k of QKEYS[p] || []) if (src.get(k)) url.searchParams.set(k, String(src.get(k)).slice(0, 20));
  const r = await PUB[p]({ request: new Request(url), env });
  if (!r.ok) return { status: r.status, body: null };
  return { status: 200, body: JSON.parse(tossClip(await r.text())) };
}

export async function hubAccess(env, { session, saju } = {}) {
  const [acc, free, products] = await Promise.all([worldAccess(env), freeChapters(env), loadProducts(env)]);
  const s = session ? await readSession(env, session) : null;
  const key = s && saju ? await sajuKey(saju) : null;
  let owned = [];
  if (key) { try { owned = (await access(env, s.userKey)).filter(e => e.sk === key).map(e => e.w); } catch { owned = []; } }
  const worldsOut = {};
  for (const [id, a] of Object.entries(acc)) {
    if (!a.enabled) continue;
    worldsOut[id] = { paid: a.paid, owned: !a.paid || owned.includes(id), freeChapter: a.paid ? free[id] || null : null };
  }
  const forSale = [], compat = [], annual = [];
  for (const p of products) {
    if (!p.active || !(p.price > 0) || p.kind === 'pass') continue;
    if (p.kind === 'compat') { compat.push({ id: p.id, name: p.name, kind: p.kind, price: p.price, uses: p.uses || 25, owned: owned.includes(p.worlds[0]) }); continue; }
    if (p.kind === 'annual') { annual.push({ id: p.id, name: p.name, kind: p.kind, year: p.year || null, price: p.price, owned: owned.includes(p.worlds[0]) }); continue; }
    const ws = await productWorlds(env, p);
    if (!ws.length || ws.every(w => !worldsOut[w] || !worldsOut[w].paid)) continue;
    forSale.push({ id: p.id, name: p.name, kind: p.kind, price: p.price, worlds: ws, owned: ws.every(w => worldsOut[w] && worldsOut[w].owned) });
  }
  return { member: s ? { toss: true } : null, worlds: worldsOut, products: forSale, compat, annual };
}

// /api/toss/tarot-img 가 내줄 수 있는 홈 그림·영상 키: 주제 배경 그림(worlds bgImage)·일주 각성 포스터·영상(awakening, 웹에서도 공개)
const CLIP = /\/api\/clipfile\?k=([\w.-]{1,120})/g;
export async function hubImageKeys(env) {
  const out = new Set(), add = v => { for (const m of String(v || '').matchAll(CLIP)) out.add(m[1]); };
  if (!env.GLOSSARY_KV) return out;
  try { const w = await env.GLOSSARY_KV.get('worlds:config', 'json'); (w && w.worlds || []).filter(x => x && x.enabled).forEach(x => add(x.bgImage)); } catch { }
  try { const a = await env.GLOSSARY_KV.get('awakening:index', 'json'); const one = x => { if (x && x.enabled) [x.posterUrl, x.videoUrl, x.videoWebm].forEach(add); }; ((a && a.videos) || []).forEach(one); ((a && a.ilgan) || []).forEach(one); if (a && a.fallback) [a.fallback.posterUrl, a.fallback.videoUrl, a.fallback.videoWebm].forEach(add); } catch { }
  return out;
}

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  let b; try { b = await request.json(); } catch { b = null; }
  const p = b && typeof b.p === 'string' ? b.p : '';
  try {
    if (p === 'access') return reply(request, env, await hubAccess(env, { session: typeof b.session === 'string' ? b.session : null, saju: b.saju && typeof b.saju === 'object' ? b.saju : null }));
    if (!Object.prototype.hasOwnProperty.call(PUB, p)) return reply(request, env, { ok: false, error: 'bad-p' }, 400);
    const r = await pub(env, p, b.q);
    return reply(request, env, r.body || { ok: false }, r.status);
  } catch {
    return reply(request, env, { ok: false, error: 'hub-failed' }, 500);
  }
}
