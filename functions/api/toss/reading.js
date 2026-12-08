// POST /api/toss/reading — 토스 미니앱용 상세풀이 본문. 웹의 /api/movingtoon-reading 과 같은 본문 엔진(serveReviewed)을 쓰되,
// 잠금 판정은 웹 회원(x-member-token) 대신 토스 세션 권한으로 한다. 요청: { session?, sd, chapter, … } (session 은 빼고 넘긴다)
import { serveReviewed } from '../../_reviewed-reading.js';
import { preflight, allowedOrigin, cors, reply, readSession } from '../../_toss.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  const raw = await request.text();
  if (raw.length > 160000) return reply(request, env, { ok: false, error: 'too-large' }, 413);
  let body; try { body = JSON.parse(raw); } catch { return reply(request, env, { ok: false, error: 'bad-payload' }, 400); }
  const s = body && body.session ? await readSession(env, body.session) : null;
  if (body) delete body.session;
  const inner = new Request(new URL('/api/movingtoon-reading', request.url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  // 로그인 안 한 사용자는 '-'(어떤 권한도 없음)로 보내 무료 장만 열리게 한다. 웹 회원 머리글은 넘기지 않는다.
  inner.tossUserKey = s ? s.userKey : '-';
  const res = await serveReviewed({ request: inner, env });
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(cors(request, env))) h.set(k, v);
  return new Response(res.body, { status: res.status, headers: h });
}
