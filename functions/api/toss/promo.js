// /api/toss/promo — 토스 미니앱 미션 프로모션(토스 포인트). 로직은 functions/_toss-promo.js
//   POST { action:'status' } → { ok, login:{on}, purchase:{on} }   세션 없이. 미니앱 홈 로그인 안내 카드가 미션 문장을 보일지 정한다(코드·금액은 안 알림)
//   POST { session, action:'attend-status' } → { ok, today, streak, total, owed, pts:{attend,streak7} }   홈 출석 도장판
//   POST { session, action:'attend' } → { ok, first, streak, total, bonus, won }   오늘 출석(하루 한 번) + 출석·7일 연속 포인트
//   POST { session, mission:'login'|'purchase' } → { ok, granted, amount? ... }   미니앱이 로그인 직후·구매 지급 뒤에 부른다
//   GET  (관리자) → 설정 { login:{on,code,amount}, purchase:{…}, version, at }
//   PUT  (관리자) { login?:{on?,code?,amount?}, purchase?:{…} } → 저장한 설정
import { reply, preflight, allowedOrigin, tossReady, readSession } from '../../_toss.js';
import { grantPromo, loadCfg, applyCfg, CFG_KEY, attend, attendStatus } from '../../_toss-promo.js';
import { kvOf } from '../../_store.js';
import { isAdmin } from '../../_lib.js';

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  if (!tossReady(env)) return reply(request, env, { ok: false, error: 'not-configured' }, 503);
  let b; try { b = await request.json(); } catch { b = null; }
  if (b && b.action === 'status') {
    const c = await loadCfg(env), on = m => !!(c[m] && c[m].on && c[m].code);
    const amt = m => (on(m) ? c[m].amount : 0);   // 출석 금액은 홈 도장판에 보여 준다(토스 혜택 탭에도 보이는 값)
    return reply(request, env, { ok: true, login: { on: on('login') }, purchase: { on: on('purchase') }, attend: { on: on('attend'), amount: amt('attend') }, streak7: { on: on('streak7'), amount: amt('streak7') } });
  }
  const s = await readSession(env, b && b.session);
  if (!s) return reply(request, env, { ok: false, error: 'login' }, 401);
  try {
    if (b && b.action === 'attend-status') return reply(request, env, await attendStatus(env, s.userKey));
    if (b && b.action === 'attend') return reply(request, env, await attend(env, s.userKey));
    const r = await grantPromo(env, s.userKey, b && b.mission);
    return reply(request, env, r, r.ok ? 200 : r.error === 'bad-mission' ? 400 : 502);
  } catch (e) {
    return reply(request, env, { ok: false, error: 'promo-failed' }, 500);
  }
}

const adminJson = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return adminJson({ error: '관리자만 볼 수 있어요' }, 401);
  return adminJson(await loadCfg(env));
}
export async function onRequestPut({ request, env }) {
  if (!isAdmin(request, env)) return adminJson({ error: '관리자만 바꿀 수 있어요' }, 401);
  let b; try { b = await request.json(); } catch { return adminJson({ error: 'JSON 형식이 아니에요' }, 400); }
  let prev = null; try { prev = await kvOf(env).get(CFG_KEY, 'json'); } catch { prev = null; }
  const r = applyCfg(prev, b, new Date().toISOString());
  if (r.error) return adminJson({ error: r.error }, 400);
  await kvOf(env).put(CFG_KEY, JSON.stringify(r.doc));
  return adminJson(r.doc);
}
