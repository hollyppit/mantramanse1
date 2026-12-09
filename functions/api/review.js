// POST /api/review — 상세풀이 주제 후기(2026-12-09). 각 주제 마지막 장 끝의 '후기 남기기'(report/v2/chapter-review.js)에서 보낸다. 쓰는 건 선택.
//   { world:'w2', worldName:'재물운 심화', rating:1~5, body:'(선택, 1000자까지)', sd:{pillars,gender}(산 주제인지 확인용, 저장 안 함) }
//   회원(x-member-token)이면 user_id 와 '산 주제였는지(owned)'를 서버가 확인해 남긴다. 비회원도 남길 수 있다.
//   한도: 회원 하루 10건, 비회원 접속 주소 하루 3건 · 비회원 전체 하루 200건(KV). 표: supabase/migrations/20261209_reading_reviews.sql
//   관리자 화면(결제·상품 → 후기, report/admin/v2-reviews.js)이 functions/api/commerce/review-admin.js 로 읽는다.
import { json } from '../_lib.js';
import { memberOf, supabaseReady, sbRest, sajuKey, ownedWorlds } from '../_commerce.js';

const MEMBER_DAY = 10, GUEST_DAY = 3, GUEST_TOTAL = 200;
const clean = (s, max) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');

export async function onRequestPost({ request, env }) {
  if (!supabaseReady(env)) return json({ error: 'not-configured' }, 503);
  let b; try { b = await request.json(); } catch { b = null; }
  if (!b || typeof b !== 'object') return json({ error: 'bad-payload' }, 400);
  if (b.website) return json({ ok: true });   // 사람에게 안 보이는 칸을 채우면 자동 프로그램: 저장하지 않고 성공처럼 답한다
  const world = String(b.world || ''), rating = Math.round(+b.rating);
  if (!/^w\d{1,2}$/.test(world)) return json({ error: 'bad-world' }, 400);
  if (!(rating >= 1 && rating <= 5)) return json({ error: 'rating-required' }, 400);
  const body = clean(b.body, 1000), worldName = clean(b.worldName, 40).replace(/\n/g, ' ');

  const member = request.headers.get('x-member-token') ? await memberOf(request, env) : null;
  const kv = env.GLOSSARY_KV, day = new Date().toISOString().slice(0, 10);
  let owned = false;
  if (member) {
    const since = new Date(Date.now() - 86400000).toISOString();
    let recent = 0; try { recent = ((await sbRest(env, `reading_reviews?select=id&user_id=eq.${encodeURIComponent(member.id)}&created_at=gt.${encodeURIComponent(since)}&limit=${MEMBER_DAY + 1}`)) || []).length; } catch { }
    if (recent >= MEMBER_DAY) return json({ error: 'too-many' }, 429);
    try { const key = await sajuKey(b.sd); if (key) owned = (await ownedWorlds(env, member.id, key)).includes(world); } catch { owned = false; }
  } else {
    if (!kv) return json({ error: 'login-required' }, 401);   // 횟수를 셀 곳이 없으면 비회원은 받지 않는다
    const ipKey = 'review:guest:' + day + ':' + await sha('rv:' + (request.headers.get('cf-connecting-ip') || 'unknown')), allKey = 'review:guest:' + day + ':all';
    const mine = +(await kv.get(ipKey)) || 0, all = +(await kv.get(allKey)) || 0;
    if (mine >= GUEST_DAY || all >= GUEST_TOTAL) return json({ error: 'too-many' }, 429);
    await kv.put(ipKey, String(mine + 1), { expirationTtl: 86400 });
    await kv.put(allKey, String(all + 1), { expirationTtl: 86400 });
  }
  try {
    const r = await sbRest(env, 'reading_reviews', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify([{ user_id: member ? member.id : null, world, world_name: worldName, rating, body, owned }]) });
    return json({ ok: true, id: r && r[0] && r[0].id || null });
  } catch (e) { console.log('[review] store failed', String(e && e.message || e).slice(0, 120)); return json({ error: 'not-saved' }, 503); }
}
