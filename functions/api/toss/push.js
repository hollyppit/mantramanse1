// /api/toss/push — 토스 미니앱 '오늘의 카드' 매일 아침 알림. 로직은 functions/_toss-push.js
//   POST { session, action:'status' } → { ok, ready, code, subscribed }   미니앱이 동의 창에 쓸 발송 코드(templateCode)와 신청 여부
//   POST { session, action:'on'|'off' } → { ok, subscribed, sent? }       토스 알림 동의 뒤 신청 / 그만 받기
//   POST { action:'run', force?, dry? } + 머리글 x-push-secret(매일 8시 Worker) 또는 관리자 Bearer → 오늘 발송 결과
//   GET  (관리자) → 설정 + 신청자 수 · PUT (관리자) { code?, on?, test? } → 저장한 설정
import { reply, preflight, allowedOrigin, tossReady, readSession } from '../../_toss.js';
import { loadCfg, applyCfg, setSub, isSub, runDaily, sendOne, CFG_KEY, SUB_PREFIX } from '../../_toss-push.js';
import { kvOf } from '../../_store.js';
import { isAdmin } from '../../_lib.js';

const adminJson = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
// 매일 발송 Worker 의 비밀 머리글(같은 길이 비교)
function cronOk(request, env) {
  const want = String(env.TOSS_PUSH_SECRET || ''), got = String(request.headers.get('x-push-secret') || '');
  if (want.length < 16 || got.length !== want.length) return false;
  let x = 0; for (let i = 0; i < want.length; i++) x |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return x === 0;
}

export const onRequestOptions = ({ request, env }) => preflight(request, env);
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch { b = null; }
  const action = b && b.action;
  if (action === 'run') {
    if (!cronOk(request, env) && !isAdmin(request, env)) return adminJson({ ok: false, error: 'forbidden' }, 403);
    if (!tossReady(env) && !(b && b.dry)) return adminJson({ ok: false, error: 'not-configured' }, 503);
    try { return adminJson(await runDaily(env, { force: !!(b && b.force) && isAdmin(request, env), dry: !!(b && b.dry) })); }
    catch (e) { return adminJson({ ok: false, error: 'run-failed' }, 500); }
  }
  if (!allowedOrigin(request, env)) return reply(request, env, { ok: false, error: 'origin' }, 403);
  if (!tossReady(env)) return reply(request, env, { ok: false, error: 'not-configured' }, 503);
  const s = await readSession(env, b && b.session);
  if (!s) return reply(request, env, { ok: false, error: 'login' }, 401);
  const cfg = await loadCfg(env);
  if (action === 'status') return reply(request, env, { ok: true, ready: !!cfg.code, code: cfg.code || null, subscribed: await isSub(env, s.userKey) });
  if (action === 'on' || action === 'off') {
    if (action === 'on' && !cfg.code) return reply(request, env, { ok: false, error: 'not-ready' }, 409);
    await setSub(env, s.userKey, action === 'on');
    const out = { ok: true, subscribed: action === 'on' };
    if (action === 'on' && cfg.test) { const t = await sendOne(env, s.userKey).catch(() => ({ ok: false })); out.sent = !!t.ok; }
    return reply(request, env, out);
  }
  return reply(request, env, { ok: false, error: 'bad-action' }, 400);
}

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return adminJson({ error: '관리자만 볼 수 있어요' }, 401);
  const cfg = await loadCfg(env);
  let subs = 0, cursor;
  try { do { const r = await kvOf(env).list({ prefix: SUB_PREFIX, cursor }); subs += ((r && r.keys) || []).length; cursor = r && !r.list_complete ? r.cursor : undefined; } while (cursor); } catch { subs = null; }
  const today = await runDaily(env, { dry: true }).catch(() => null);
  return adminJson({ ...cfg, subs, sample: today && today.sample, secret: String(env.TOSS_PUSH_SECRET || '').length >= 16 });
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
