// GET /api/toss/tarot-img?k=<키> — 토스 미니앱 그림. 관리자가 무료 콘텐츠(타로)에 올린 카드 그림·프레임 키와 홈(운명의 타임라인)의 주제 배경 그림·일주 각성 포스터·영상 키만 내주고(웹 /api/clipfile 그대로), 다른 파일은 404.
// <img> 요청은 Origin 머리글이 없으므로 출처 검사는 하지 않는다(웹 /api/clipfile 도 공개).
import { onRequestGet as clipfile } from '../clipfile.js';
import { loadFreeContent, tarotKeys } from './free-content.js';
import { hubImageKeys } from './hub.js';

export async function onRequestGet(ctx) {
  const { request, env } = ctx;
  const k = new URL(request.url).searchParams.get('k') || '';
  if (!/^[\w.-]{1,120}$/.test(k)) return new Response('not found', { status: 404 });
  // 2026-12-11 빠르게: 가까운 서버(엣지)에 보관본이 있으면 이미 확인하고 내준 공개 그림이다 → 확인 목록을 만들지 않고 바로 내준다
  try { const c = typeof caches !== 'undefined' && caches.default; const hit = c && await c.match(new Request(new URL(request.url).origin + '/api/clipfile?k=' + encodeURIComponent(k), { headers: request.headers.get('range') ? { range: request.headers.get('range') } : {} }));
    if (hit) { const h = new Headers(hit.headers); h.set('cache-control', 'public, max-age=2592000, immutable'); h.set('x-clip-cache', 'hit'); return new Response(hit.body, { status: hit.status, headers: h }); } } catch { }
  if (!tarotKeys(await loadFreeContent(env)).has(k) && !(await hubImageKeys(env, Date.now(), k)).has(k)) return new Response('not found', { status: 404 });
  const inner = new Request(new URL('/api/clipfile?k=' + encodeURIComponent(k), request.url), { headers: request.headers });
  return clipfile({ ...ctx, request: inner });
}
