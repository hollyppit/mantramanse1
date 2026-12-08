// POST /api/toss/compat — 토스 미니앱용 궁합. 웹 /api/love-compat 과 같은 계산·횟수 규칙(두 사람·여러 명·미리보기)을 쓰되,
// 권한·횟수는 웹 회원 대신 토스 세션으로: 인연운 심화(w3)·궁합 상품(cpm)·10회 이용권(cp10) 모두 토스 인앱 결제 기록에서 본다.
// 세션은 머리글 x-toss-session(웹 화면 모듈 report/v2/love-compat.js 가 Paywall.headers() 로 붙임). 웹 회원·관리자 머리글은 넘기지 않는다.
import { onRequestPost as loveCompat } from '../love-compat.js';
import { preflight, allowedOrigin, cors, reply, readSession } from '../../_toss.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  const raw = await request.text();
  if (raw.length > 8000) return reply(request, env, { ok: false, error: 'too-large' }, 413);
  const token = request.headers.get('x-toss-session') || '';
  const s = token ? await readSession(env, token) : null;
  const inner = new Request(new URL('/api/love-compat', request.url), { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': request.headers.get('cf-connecting-ip') || '' }, body: raw });
  inner.tossUserKey = s ? s.userKey : '-';
  const res = await loveCompat({ request: inner, env });
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(cors(request, env))) h.set(k, v);
  return new Response(res.body, { status: res.status, headers: h });
}
