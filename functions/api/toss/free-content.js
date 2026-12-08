// POST /api/toss/free-content — 토스 미니앱용 무료 콘텐츠 덮어쓰기(관리자가 올린 타로 카드 그림·프레임·문장, 오늘의 운세 문장). {} → { ok, content }
// 값은 웹 GET /api/free-content 와 같다. 다만 카드 그림 주소(/api/clipfile?k=…)는 토스용 /api/toss/tarot-img?k=… 로 바꿔 준다
// (웹 /api/clipfile 은 오픈 전 사이트 잠금에 걸리고, 미니앱은 잠금 쿠키가 없다).
import { reply, preflight, allowedOrigin } from '../../_toss.js';
import { onRequestGet as webFreeContent } from '../free-content.js';

const CLIP = /^\/api\/clipfile\?k=([\w.-]{1,120})$/;
export const tossImg = u => { const m = typeof u === 'string' && CLIP.exec(u); return m ? '/api/toss/tarot-img?k=' + m[1] : u; };
// 미니앱에 보여 줄 수 있는 그림 키(카드 그림·프레임) — /api/toss/tarot-img 가 이 목록에 있는 키만 내준다
export function tarotKeys(content) {
  const t = content && content.tarot, out = new Set();
  const add = u => { const m = typeof u === 'string' && CLIP.exec(u); if (m) out.add(m[1]); };
  if (t && t.images) Object.values(t.images).forEach(add);
  if (t && t.frame) add(t.frame.url);
  return out;
}
export async function loadFreeContent(env) {
  try { return (await (await webFreeContent({ env })).json()).content || null; } catch { return null; }
}

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  const c = await loadFreeContent(env);
  if (!c) return reply(request, env, { ok: true, content: null });
  const out = { ...c };
  if (c.tarot) {
    out.tarot = { ...c.tarot };
    if (c.tarot.images) out.tarot.images = Object.fromEntries(Object.entries(c.tarot.images).map(([id, u]) => [id, tossImg(u)]));
    if (c.tarot.frame) out.tarot.frame = { ...c.tarot.frame, url: tossImg(c.tarot.frame.url) };
  }
  return reply(request, env, { ok: true, content: out });
}
