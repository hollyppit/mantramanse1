// POST /api/toss/sajus — 토스 회원 계정에 '산 사주'의 출생 정보 저장·삭제(2026-12-11). 웹 member_sajus 와 같은 역할(웹 회원과는 따로).
//   { session, action:'save', birth:{year,month,day,hour|null,minute,calendar,leap,gender,lon?,tz?,jasi?,timeMode?}, label? } → { ok, sk }
//     서버가 출생 정보로 네 기둥을 직접 계산해(사주 식별값) 그 사주로 산 유효한 주제가 있을 때만 저장한다(산 적 없는 사주의 출생 정보는 받지 않음).
//   { session, action:'delete', sk } → { ok }  마이페이지 '계정에서 지우기'. 구매 권한은 그대로(그 사주 출생 정보를 다시 넣으면 다시 열림).
import '../../../engine.js';
import { reply, preflight, allowedOrigin, readSession, loadUser, saveUser, activeEnts, MAX_SAJUS } from '../../_toss.js';
import { cleanBirth } from '../../_commerce.js';
import { sajuKeyOfBirth } from '../../_newyear.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  let b; try { b = await request.json(); } catch { b = null; }
  const s = await readSession(env, b && b.session);
  if (!s) return reply(request, env, { ok: false, error: 'login' }, 401);
  try {
    const rec = await loadUser(env, s.userKey);
    if (b.action === 'delete') {
      const sk = String(b.sk || '');
      if (!/^sj_[0-9a-f]{32}$/.test(sk)) return reply(request, env, { ok: false, error: 'bad-key' }, 400);
      if (rec.sajus && rec.sajus[sk]) { delete rec.sajus[sk]; await saveUser(env, s.userKey, rec); }
      return reply(request, env, { ok: true });
    }
    if (b.action !== 'save') return reply(request, env, { ok: false, error: 'bad-action' }, 400);
    const birth = cleanBirth(b.birth);
    if (!birth || !birth.gender) return reply(request, env, { ok: false, error: 'invalid-birth' }, 400);
    let sk; try { sk = await sajuKeyOfBirth(globalThis.Manse, birth); } catch { sk = null; }
    if (!sk) return reply(request, env, { ok: false, error: 'invalid-birth' }, 400);
    if (!activeEnts(rec).some(e => e.sk === sk)) return reply(request, env, { ok: false, error: 'not-owned' }, 200);
    const label = typeof b.label === 'string' ? b.label.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20) : '';
    const old = rec.sajus && rec.sajus[sk];
    if (old && JSON.stringify(old.birth) === JSON.stringify(birth) && (old.label || '') === label) return reply(request, env, { ok: true, sk, same: true });
    rec.sajus = Object.assign({}, rec.sajus, { [sk]: { birth, label, at: Date.now() } });
    const keys = Object.keys(rec.sajus);
    if (keys.length > MAX_SAJUS) keys.sort((x, y) => (rec.sajus[x].at || 0) - (rec.sajus[y].at || 0)).slice(0, keys.length - MAX_SAJUS).forEach(k => { delete rec.sajus[k]; });
    await saveUser(env, s.userKey, rec);
    return reply(request, env, { ok: true, sk });
  } catch (e) {
    return reply(request, env, { ok: false, error: 'sajus-failed' }, 500);
  }
}
