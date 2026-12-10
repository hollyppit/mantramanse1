// POST /api/toss/login — 토스 미니앱 로그인. { authorizationCode, referrer } → { session }
// 인가 코드를 토큰으로 바꾸고(login-me 로 userKey 만 확인) 우리 세션을 준다. 이름·생일 등 개인정보는 복호화·저장하지 않는다.
import { reply, preflight, allowedOrigin, tossFetch, tossReady, makeSession } from '../../_toss.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  if (!tossReady(env)) return reply(request, env, { ok: false, error: 'not-configured' }, 503);
  let b; try { b = await request.json(); } catch { b = null; }
  const code = b && typeof b.authorizationCode === 'string' ? b.authorizationCode : '';
  const referrer = b && ['DEFAULT', 'SANDBOX'].includes(b.referrer) ? b.referrer : 'DEFAULT';
  if (!code || code.length > 2000) return reply(request, env, { ok: false, error: 'bad-code' }, 400);
  try {
    const t = await tossFetch(env, '/api-partner/v1/apps-in-toss/user/oauth2/generate-token', { method: 'POST', body: JSON.stringify({ authorizationCode: code, referrer }) });
    const td = t.data || {};
    const accessToken = (td.success && td.success.accessToken) || td.accessToken;
    if (!accessToken) {
      // 토스가 왜 거절했는지 짧은 코드만 붙인다(개인정보 없음) — 미니앱 오류 문구 끝 괄호에 그대로 보인다
      const er = td.error || {}, why = String(er.reason || '').match(/invalid_[a-z_]+|unauthorized_client|unsupported_[a-z_]+/);
      console.log('[toss-login] token fail', t.status, er.errorCode || '', String(er.reason || '').slice(0, 160));
      return reply(request, env, { ok: false, error: 'token:' + ((why && why[0]) || er.errorCode || ('http' + t.status)) + ':' + referrer }, 401);
    }
    const me = await tossFetch(env, '/api-partner/v1/apps-in-toss/user/oauth2/login-me', { headers: { authorization: 'Bearer ' + accessToken } });
    const md = me.data || {};
    const userKey = (md.success && md.success.userKey) ?? md.userKey;
    if (userKey == null || !/^\d{1,20}$/.test(String(userKey))) return reply(request, env, { ok: false, error: 'user' }, 401);
    return reply(request, env, { ok: true, session: await makeSession(env, userKey) });
  } catch (e) {
    return reply(request, env, { ok: false, error: 'toss-unavailable' }, 502);
  }
}
