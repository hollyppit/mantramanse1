// POST /api/toss/newyear — 토스 미니앱용 신년운세(토정비결) 풀이. 웹 /api/newyear/reading 과 같은 조합·맛보기 규칙을 쓰되,
// 잠금 판정은 웹 회원 대신 토스 세션의 구매 권한(_newyear.js newyearGate 의 tossUserKey)으로 한다.
// 요청: { session?, birth, year } → 응답은 웹과 같음 { ok, year, access:{state,reason}, product, intro, reading }. 출생 입력은 저장하지 않는다.
import { onRequestPost as newyearReading } from '../newyear/reading.js';
import { preflight, allowedOrigin, cors, reply, readSession } from '../../_toss.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  const raw = await request.text();
  if (raw.length > 8000) return reply(request, env, { ok: false, error: 'too-large' }, 413);
  let body; try { body = JSON.parse(raw); } catch { return reply(request, env, { ok: false, error: 'bad-payload' }, 400); }
  const s = body && body.session ? await readSession(env, body.session) : null;
  // 웹 회원·관리자 머리글은 넘기지 않는다(출생·연도만).
  const inner = new Request(new URL('/api/newyear/reading', request.url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ birth: body && body.birth, year: body && body.year }) });
  inner.tossUserKey = s ? s.userKey : '-';
  const res = await newyearReading({ request: inner, env });
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(cors(request, env))) h.set(k, v);
  return new Response(res.body, { status: res.status, headers: h });
}
