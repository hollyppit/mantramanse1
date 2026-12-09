// 관리자 후기 보기(2026-12-09). Authorization: Bearer <관리자 비밀번호>
// GET  /api/commerce/review-admin            → { reviews(최근 300), summary: { w1: { n, avg } … } }  회원 id 는 앞 8자리만
// POST { action: 'hide', id, hidden: true|false } → 숨김 표시(지우지 않는다)
import { json, isAdmin } from '../../_lib.js';
import { sbRest, supabaseReady } from '../../_commerce.js';

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  if (!supabaseReady(env)) return json({ reviews: [], summary: {}, error: 'not-configured' });
  let rows;
  try { rows = (await sbRest(env, 'reading_reviews?select=*&order=created_at.desc&limit=300')) || []; }
  catch (e) { return json({ reviews: [], summary: {}, error: /reading_reviews/.test(String(e && e.message)) ? 'no-table' : 'load-failed' }); }
  const summary = {};
  rows.filter(r => !r.hidden).forEach(r => { const s = summary[r.world] = summary[r.world] || { name: r.world_name, n: 0, sum: 0 }; s.n++; s.sum += r.rating; });
  Object.values(summary).forEach(s => { s.avg = Math.round(s.sum / s.n * 10) / 10; delete s.sum; });
  return json({ reviews: rows.map(r => ({ id: r.id, world: r.world, world_name: r.world_name, rating: r.rating, body: r.body, owned: r.owned, hidden: r.hidden, member: r.user_id ? String(r.user_id).slice(0, 8) : '', created_at: r.created_at })), summary });
}

export async function onRequestPost({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  let b; try { b = await request.json(); } catch { b = null; }
  if (!b || b.action !== 'hide' || !/^\d{1,12}$/.test(String(b.id))) return json({ error: 'bad-payload' }, 400);
  await sbRest(env, `reading_reviews?id=eq.${b.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ hidden: !!b.hidden }) });
  return json({ ok: true });
}
