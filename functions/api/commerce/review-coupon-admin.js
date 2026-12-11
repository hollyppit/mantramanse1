// 관리자 '후기 쿠폰' 설정·지급 내역(2026-12-11). Authorization: Bearer <관리자 비밀번호>
// GET → { settings: { on, percent, days, minChars, ownedOnly }, grants: [...최근 300], stats: { total, used }, error? }
//   grants 한 줄: 지급 시각·회원(앞 8자리)·후기(주제·별점·글)·쿠폰(코드·할인율·할인 주제·기한)·상태(unused·reserved·used·expired)·쓴 주문번호
// PUT { on, percent, days, minChars, ownedOnly } → 설정 저장(KV commerce:review-coupon). 이미 준 쿠폰은 바뀌지 않는다
import { json, isAdmin, configError } from '../../_lib.js';
import { kvOf } from '../../_store.js';
import { supabaseReady } from '../../_commerce.js';
import { RC_KEY, cleanRcSettings, loadRcSettings, rcGrants } from '../../_review-coupon.js';

const who = request => { try { return decodeURIComponent(request.headers.get('x-reviewer') || '').slice(0, 30) || 'admin'; } catch { return 'admin'; } };

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  const settings = await loadRcSettings(env);
  if (!supabaseReady(env)) return json({ settings, grants: [], stats: { total: 0, used: 0 }, error: 'not-configured' });
  let grants;
  try { grants = await rcGrants(env); }
  catch (e) { return json({ settings, grants: [], stats: { total: 0, used: 0 }, error: /review_coupon_grants|does not exist|42P01|PGRST205/.test(String(e && e.message)) ? 'no-table' : 'load-failed' }); }
  return json({ settings, grants, stats: { total: grants.length, used: grants.filter(g => g.status === 'used').length } });
}

export async function onRequestPut({ request, env }) {
  const err = configError(env); if (err) return json({ error: err }, 500);
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: '잘못된 요청 형식입니다' }, 400); }
  const s = cleanRcSettings(b);
  await kvOf(env).put(RC_KEY, JSON.stringify({ ...s, at: new Date().toISOString(), by: who(request) }));
  return json({ ok: true, settings: s });
}
