// POST /api/toss/access — 이 토스 회원의 유효한 구매 권한. { session, saju? } → { ok, ents:[{sk,w,o,sku,p,at,until}], worlds?:[이 사주로 열린 세계], sajus:{사주 식별값:{birth,label}} }
// sajus: 계정에 저장한 '산 사주'의 출생 정보(api/toss/sajus.js) — 미니앱 마이페이지의 '바로 열기'
import { reply, preflight, allowedOrigin, readSession, access, loadUser, ownedSajus } from '../../_toss.js';
import { sajuKey } from '../../_commerce.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  let b; try { b = await request.json(); } catch { b = null; }
  const s = await readSession(env, b && b.session);
  if (!s) return reply(request, env, { ok: false, error: 'login' }, 401);
  try {
    const ents = await access(env, s.userKey);
    const key = b.saju ? await sajuKey(b.saju) : null;
    const worlds = key ? [...new Set(ents.filter(e => e.sk === key).map(e => e.w))] : undefined;
    const sajus = ownedSajus(await loadUser(env, s.userKey));
    return reply(request, env, { ok: true, ents: ents.map(({ sk, w, o, sku, p, at, until }) => ({ sk, w, o, sku, p, at, until })), worlds, sajus });
  } catch (e) {
    return reply(request, env, { ok: false, error: 'access-failed' }, 500);
  }
}
