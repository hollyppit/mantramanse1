// 관리자 쿠폰 관리(2026-12-08). Authorization: Bearer <관리자 비밀번호>
// GET  /api/commerce/coupon-admin                → { coupons(최근 300, 사용 수 포함), settings, products }
// GET  /api/commerce/coupon-admin?uses=CODE      → { uses: [...] } 그 쿠폰의 사용 기록(주문번호·시각, 회원 id 는 앞 8자리만)
// POST { action: 'create', kind, value, products, starts, ends, maxUses, perUser, memo, code? | count?, prefix? }
//        code 를 주면 그 코드 한 장, 아니면 count 장(최대 500) 무작위 코드 → { ok, codes, batch }
// POST { action: 'toggle', code, active }        → 켜기·끄기
// PUT  { minPrice, minPay }                      → 쿠폰 설정(최소 상품 가격·할인 뒤 최소 결제 금액)
import { json, isAdmin, configError } from '../../_lib.js';
import { kvOf } from '../../_store.js';
import { loadProducts, sbRest, supabaseReady } from '../../_commerce.js';
import { cleanCode, validCode, genCode, cleanCoupon, cleanSettings, loadCouponSettings, COUPON_SETTINGS_KEY, HOLD_MIN } from '../../_coupons.js';

const enc = encodeURIComponent;
const who = request => { try { return decodeURIComponent(request.headers.get('x-reviewer') || '').slice(0, 30) || 'admin'; } catch { return 'admin'; } };

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  const [settings, products] = await Promise.all([loadCouponSettings(env), loadProducts(env)]);
  if (!supabaseReady(env)) return json({ coupons: [], settings, products, error: 'not-configured' });
  const u = new URL(request.url), one = cleanCode(u.searchParams.get('uses'));
  try {
    if (one) {
      const uses = (await sbRest(env, `commerce_coupon_uses?select=order_id,user_id,status,created_at,used_at&code=eq.${enc(one)}&status=neq.released&order=created_at.desc&limit=500`)) || [];
      return json({ uses: uses.map(x => ({ order_id: x.order_id, member: String(x.user_id || '').slice(0, 8), status: x.status, created_at: x.created_at, used_at: x.used_at })) });
    }
    const coupons = (await sbRest(env, 'commerce_coupons?select=*&order=created_at.desc&limit=300')) || [];
    const codes = coupons.map(c => c.code), count = {};
    if (codes.length) {
      const uses = (await sbRest(env, `commerce_coupon_uses?select=code,status,created_at&status=neq.released&code=in.(${codes.map(c => enc(c)).join(',')})&limit=10000`)) || [];
      const hold = Date.now() - HOLD_MIN * 60000;
      for (const x of uses) { const k = count[x.code] = count[x.code] || { used: 0, holding: 0 }; if (x.status === 'used') k.used++; else if (Date.parse(x.created_at) > hold) k.holding++; }
    }
    return json({ coupons: coupons.map(c => ({ ...c, used: (count[c.code] || {}).used || 0, holding: (count[c.code] || {}).holding || 0 })), settings, products });
  } catch (e) { return json({ coupons: [], settings, products, error: /does not exist|42P01|PGRST205/.test(String(e && e.message)) ? 'no-table' : 'unavailable' }); }
}

export async function onRequestPost({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  if (!supabaseReady(env)) return json({ error: 'not-configured' }, 503);
  let b; try { b = await request.json(); } catch { return json({ error: '잘못된 요청 형식입니다' }, 400); }
  if (b && b.action === 'toggle') {
    const code = cleanCode(b.code); if (!validCode(code) || typeof b.active !== 'boolean') return json({ error: '잘못된 요청입니다' }, 400);
    await sbRest(env, `commerce_coupons?code=eq.${enc(code)}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ active: b.active }) });
    return json({ ok: true });
  }
  if (!b || b.action !== 'create') return json({ error: '알 수 없는 작업입니다' }, 400);
  const c = cleanCoupon(b, await loadProducts(env)); if (c.error) return json({ error: c.error }, 400);
  const by = who(request), at = new Date().toISOString();
  let codes;
  if (b.code) {
    const code = cleanCode(b.code); if (!validCode(code)) return json({ error: '코드는 영문 대문자·숫자·- 4~24자로 넣어 주세요' }, 400);
    codes = [code];
  } else {
    const n = +b.count || 1; if (!(Number.isInteger(n) && n >= 1 && n <= 500)) return json({ error: '만들 장수는 1~500장으로 넣어 주세요' }, 400);
    const set = new Set(); while (set.size < n) set.add(genCode(b.prefix || ''));
    codes = [...set];
  }
  const batch = codes.length > 1 ? 'B' + at.slice(2, 10).replace(/-/g, '') + '-' + genCode('', 4) : null;
  const rows = codes.map(code => ({ ...c.row, code, batch, created_by: by }));
  try {
    await sbRest(env, 'commerce_coupons', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify(rows) });
  } catch (e) {
    const m = String(e && e.message);
    if (/409|23505|duplicate/.test(m)) return json({ error: codes.length > 1 ? '코드가 겹쳤습니다. 한 번 더 눌러 주세요' : '이미 있는 코드입니다' }, 409);
    if (/does not exist|42P01|PGRST205/.test(m)) return json({ error: '쿠폰 표가 아직 없습니다(DB 마이그레이션 20261208_commerce_coupons 적용 필요)' }, 503);
    return json({ error: '저장하지 못했습니다' }, 502);
  }
  return json({ ok: true, codes, batch });
}

export async function onRequestPut({ request, env }) {
  const err = configError(env); if (err) return json({ error: err }, 500);
  if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: '잘못된 요청 형식입니다' }, 400); }
  const s = cleanSettings(b);
  await kvOf(env).put(COUPON_SETTINGS_KEY, JSON.stringify({ ...s, at: new Date().toISOString(), by: who(request) }));
  return json({ ok: true, settings: s });
}
