// POST /api/toss/catalog — 토스 미니앱용 상세풀이 목차 + 세계별 잠금 정보. { } → { ok, catalog, worlds:{ w1:{paid, freeChapter}, … } }
// 목차는 웹 /api/reading-editorial 공개본과 같다(publicCatalog). 실제 잠금은 /api/toss/reading 에서 서버가 다시 판정한다.
import { kvOf } from '../../_store.js';
import { loadEditorial } from '../../_editorial.js';
import { publicCatalog } from '../reading-editorial.js';
import { worldAccess, freeChapters } from '../../_commerce.js';
import { reply, preflight, allowedOrigin } from '../../_toss.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  try {
    const [catalog, access, free] = await Promise.all([loadEditorial(kvOf(env)), worldAccess(env), freeChapters(env)]);
    const worlds = {};
    for (const [id, w] of Object.entries(access)) worlds[id] = { paid: !!(w.enabled && w.paid), freeChapter: free[id] || null };
    return reply(request, env, { ok: true, catalog: publicCatalog(catalog), worlds });
  } catch (e) {
    return reply(request, env, { ok: false, error: 'storage-unavailable' }, 503);
  }
}
