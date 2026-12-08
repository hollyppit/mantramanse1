// GET·POST /api/toss/unlink — 토스 로그인 연결 끊기 콜백(토스 서버 → 우리). 콘솔에 이 주소와 Basic Auth 값을 등록한다.
// referrer: UNLINK(토스앱에서 연결 끊기) · WITHDRAWAL_TERMS(약관 철회) · WITHDRAWAL_TOSS(토스 탈퇴) — 모두 그 사용자 기록을 지운다.
import { json } from '../../_lib.js';
import { forgetUser } from '../../_toss.js';

function authorized(request, env) {
  const want = String(env.TOSS_UNLINK_BASIC || '').trim();
  if (!want) return false;
  const got = String(request.headers.get('authorization') || '').trim();
  const a = got.replace(/^Basic\s+/i, ''), b = want.replace(/^Basic\s+/i, '');
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function handle(request, env, userKey) {
  if (!authorized(request, env)) return json({ ok: false }, 401);
  if (!/^\d{1,20}$/.test(String(userKey ?? ''))) return json({ ok: false, error: 'bad-user' }, 400);
  await forgetUser(env, String(userKey));
  return json({ ok: true });
}
export const onRequestGet = ({ request, env }) => handle(request, env, new URL(request.url).searchParams.get('userKey'));
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch { b = null; }
  return handle(request, env, b && b.userKey);
}
