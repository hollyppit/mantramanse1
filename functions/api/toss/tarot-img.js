// GET /api/toss/tarot-img?k=<키> — 토스 미니앱 그림. 관리자가 무료 콘텐츠(타로)에 올린 카드 그림·프레임 키와 홈(운명의 타임라인)의 주제 배경 그림·일주 각성 포스터·영상 키만 내주고(웹 /api/clipfile 그대로), 다른 파일은 404.
// <img> 요청은 Origin 머리글이 없으므로 출처 검사는 하지 않는다(웹 /api/clipfile 도 공개).
import { onRequestGet as clipfile } from '../clipfile.js';
import { loadFreeContent, tarotKeys } from './free-content.js';
import { hubImageKeys } from './hub.js';

export async function onRequestGet(ctx) {
  const { request, env } = ctx;
  const k = new URL(request.url).searchParams.get('k') || '';
  if (!/^[\w.-]{1,120}$/.test(k)) return new Response('not found', { status: 404 });
  if (!tarotKeys(await loadFreeContent(env)).has(k) && !(await hubImageKeys(env)).has(k)) return new Response('not found', { status: 404 });
  const inner = new Request(new URL('/api/clipfile?k=' + encodeURIComponent(k), request.url), { headers: request.headers });
  return clipfile({ ...ctx, request: inner });
}
