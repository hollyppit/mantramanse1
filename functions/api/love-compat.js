// POST /api/love-compat — 인연운 심화 마지막 장 '그 사람과 나의 궁합'(report/v2/love-compat.js)
//   { a: 'status', me, device }                         → { ok, access: { ok, reason }, quota: { left, limit } | null }
//   { a: 'run', me, name, partner, partnerName, device } → { ok, result, quota }   (잠김 401·402 · 횟수 초과 429)
//   me: 내 출생 입력(년·월·일·시·분·달력·성별·경도 + 계산 기준 설정) — 서버가 원국을 다시 계산해 결제 권한(사주 해시)을 확인한다.
//   partner: 상대 출생 입력(시간 모름 가능). 둘 다 서버에 저장하지 않는다. 계산·횟수 규칙은 functions/_love-compat.js 참고.
import { json, isAdmin } from '../_lib.js';
import { kvOf } from '../_store.js';
import { chapterGate, lockedResponse, memberOf, passList, markPassUsed, compatList, sajuKey, loadProducts, markViewed, COMPAT_WORLD, PASS_KEY, PASS_WORLD } from '../_commerce.js';
//   궁합 단독 상품(2026-12-08, _commerce.js cpm): 인연운 심화가 없어도 이 사주로 산 궁합 상품이 있으면 연다(기본 3회 없이 상품 횟수 → 이용권 순).
//     궁합 상품을 가지면 여러 명 궁합도 스위치(loveGroup)와 상관없이 연다.
//   { a: 'teaser', me, name, partner, partnerName, device } → 잠긴 사람에게 한 번, 두 사람 이름·간지만(궁합 상품을 팔 때만). 점수·등급·본문 없음(2026-12-11)
//   { a: 'group', me, name, includeMe, people: [{ ...출생 입력, name, role }], device } → { ok, result, quota }   (여러 명 궁합, 스위치 loveGroup — 꺼져 있으면 403)
//     나를 넣으면(includeMe) 나 + 다른 사람 2~5명, 빼면 3~6명. 한 번 보면 하루 횟수 1회만 줄어든다. 관계 네 가지를 한 번에 계산해 돌려준다.
import { CHAPTER_ID, TOPIC_ID, cleanBirth, settingsOf, chartOf, sdOf, evaluateAll, evaluateGroup, cleanGroupMeta, GROUP_MIN, GROUP_MAX, quotaLeft, quotaCheck, quotaCommit, teaserCheck, teaserCommit, teaserLeft, teaserOf } from '../_love-compat.js';

const ipOf = request => request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
const ERR = { 'bad-input': '입력을 확인해 주세요.', 'bad-date': '생년월일을 확인해 주세요.', 'bad-time': '태어난 시각을 확인해 주세요.', 'bad-gender': '성별을 골라 주세요.' };
async function flagOn(env, k) { try { const d = env.GLOSSARY_KV ? await env.GLOSSARY_KV.get('luckenv:flags', 'json') : null; return !!(d && d[k] === true); } catch { return false; } }
const dayCompatOn = env => flagOn(env, 'dayCompat');

export async function onRequestPost({ request, env }) {
  let b; try { const raw = await request.text(); if (raw.length > 8000) return json({ ok: false, error: 'too-large' }, 413); b = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad-payload' }, 400); }
  const a = b && b.a;
  if (a !== 'status' && a !== 'run' && a !== 'group' && a !== 'teaser') return json({ ok: false, error: 'bad-action' }, 400);
  const me = cleanBirth(b.me);
  if (me.error) return json({ ok: false, error: 'bad-me', message: '내 사주 정보를 다시 입력해 주세요.' }, 400);
  let chA; try { chA = chartOf(me, settingsOf(b.me)); } catch { return json({ ok: false, error: 'bad-me', message: '내 사주 정보를 다시 입력해 주세요.' }, 400); }
  let gate = await chapterGate(request, env, { topicId: TOPIC_ID, chapterId: CHAPTER_ID, sd: sdOf(chA) });
  const unlimited = !!(gate.ok && (gate.admin || gate.monitor)), viaLove = !!gate.ok;
  const kv = env.GLOSSARY_KV ? kvOf(env) : null;
  // 궁합 단독 상품: 이 사주로 산 궁합 상품 주문(12개월 안)
  // 토스 미니앱(/api/toss/compat): 웹 회원 대신 토스 사용자. 횟수 장부 키는 'toss:'+userKey(웹 회원과 겹치지 않음), 주문은 토스 권한 기록에서
  const tuk = request.tossUserKey, viaToss = tuk !== undefined, T = viaToss ? await import('../_toss.js') : null;
  const member0 = !unlimited && (gate.ok || gate.reason === 'purchase') ? (viaToss ? (tuk && tuk !== '-' ? { id: 'toss:' + tuk } : null) : await memberOf(request, env)) : null;
  let cpmProd = null; try { cpmProd = (await loadProducts(env)).find(p => p.kind === 'compat') || null; } catch { cpmProd = null; }
  let cpmIds = [], sKey = null;
  if (member0) { try { sKey = await sajuKey(sdOf(chA)); cpmIds = viaToss ? await T.tossOrderIds(env, tuk, sKey, COMPAT_WORLD) : await compatList(env, member0.id, sKey); } catch { cpmIds = []; } }
  if (!gate.ok && cpmIds.length) gate = { ok: true, world: COMPAT_WORLD, compat: true };
  const forSale = !!(cpmProd && cpmProd.active && cpmProd.price > 0);
  const member = gate.ok && !unlimited ? member0 : null;
  const ctx = { memberId: member && member.id, device: b.device, ip: ipOf(request), passIds: [], cpmIds, cpmSize: cpmProd ? cpmProd.uses : 25, base: viaLove };
  const groupOk = async () => unlimited || cpmIds.length > 0 || await flagOn(env, 'loveGroup');
  if (member) { try { ctx.passIds = viaToss ? await T.tossOrderIds(env, tuk, PASS_KEY, PASS_WORLD) : await passList(env, member.id); } catch { ctx.passIds = []; } }
  // 이용권 횟수를 쓰면 그 회차를 낸 이용권(주문) 하나만 '사용함'으로 적는다(환불 기준: 결제 7일 이내·미사용). 주문번호는 응답에 싣지 않는다
  const notePass = async q => {
    const id = q && q.passId, cid = q && q.cpmId; if (q) { delete q.passId; delete q.cpmId; }
    if (viaToss) return;   // 토스 결제는 환불을 토스가 맡는다(웹 주문 표에 적을 것 없음)
    if (id && member) await markPassUsed(env, member.id, id);
    if (cid && member && sKey) { try { await markViewed(env, member.id, sKey, COMPAT_WORLD); } catch { } }   // 궁합 상품 회차를 처음 쓴 시각(환불 기준: 7일 이내·미사용)
  };

  if (a === 'status') {
    let quota = null;
    if (unlimited) quota = { left: null, limit: null, unlimited: true };
    else if (kv) { try { quota = await quotaLeft(kv, ctx); } catch { quota = null; } }
    let teaser = 0; if (!gate.ok && forSale && kv) { try { teaser = await teaserLeft(kv, { memberId: member0 && member0.id, device: b.device, ip: ipOf(request) }); } catch { teaser = 0; } }
    return json({ ok: true, access: { ok: !!gate.ok, reason: gate.ok ? null : gate.reason, via: gate.ok ? (gate.compat ? 'compat' : viaLove && !unlimited ? 'love' : 'admin') : null }, quota, admin: isAdmin(request, env) || undefined, group: await groupOk(),
      compat: { owned: cpmIds.length > 0, product: forSale ? { id: cpmProd.id, name: cpmProd.name, price: cpmProd.price, uses: cpmProd.uses } : null, teaser } });
  }

  if (a === 'teaser') {
    if (gate.ok) return json({ ok: false, error: 'not-needed' }, 400);
    if (!forSale) return json({ ok: false, error: 'teaser-off', message: '지금은 미리보기를 열 수 없어요.' }, 403);
    if (!kv) return json({ ok: false, error: 'unavailable', message: '지금은 궁합을 볼 수 없어요. 잠시 후 다시 시도해 주세요.' }, 503);
    const partner = cleanBirth(b.partner);
    if (partner.error) return json({ ok: false, error: partner.error, message: ERR[partner.error] || ERR['bad-input'] }, 400);
    const t = await teaserCheck(kv, { memberId: member0 && member0.id, device: b.device, ip: ipOf(request) });
    if (!t.ok) return json({ ok: false, error: t.error, message: t.error === 'teaser-used' ? '무료 미리보기는 한 번만 볼 수 있어요. 궁합을 열면 자세한 풀이까지 볼 수 있어요.' : '이 네트워크에서 오늘 볼 수 있는 궁합을 모두 썼어요. 내일 다시 열려요.' }, 429);
    let result;
    try { result = teaserOf(evaluateAll(chA, chartOf(partner, settingsOf(b.me)), { a: b.name, b: b.partnerName })); } catch (e) { return json({ ok: false, error: 'compute-failed', message: '궁합을 계산하지 못했어요. 입력을 확인해 주세요.' }, 400); }
    await teaserCommit(kv, t);
    return json({ ok: true, teaser: true, result });
  }

  if (!gate.ok) return lockedResponse(gate);
  if (a === 'group') {
    if (!await groupOk()) return json({ ok: false, error: 'group-off', message: '여러 명 궁합은 아직 열리지 않았어요.' }, 403);
    const list = Array.isArray(b.people) ? b.people : null, withMe = b.includeMe !== false;
    const total = (list ? list.length : 0) + (withMe ? 1 : 0);
    if (!list || total < GROUP_MIN || total > GROUP_MAX) return json({ ok: false, error: 'group-size', message: `${GROUP_MIN}~${GROUP_MAX}명을 골라 주세요.` }, 400);
    const people = withMe ? [{ ch: chA, name: (typeof b.name === 'string' && b.name.trim().slice(0, 12)) || '나', me: true, id: 'me' }] : [];
    for (let k = 0; k < list.length; k++) {
      const birth = cleanBirth(list[k]);
      if (birth.error) return json({ ok: false, error: birth.error, message: `${k + 1 + (withMe ? 1 : 0)}번째 사람: ${ERR[birth.error] || ERR['bad-input']}` }, 400);
      let ch; try { ch = chartOf(birth, settingsOf(b.me)); } catch { return json({ ok: false, error: 'bad-date', message: ERR['bad-date'] }, 400); }
      const meta = cleanGroupMeta(list[k]);
      people.push({ ch, name: meta.name, role: meta.role, id: 'p' + k });
    }
    let slot = null;
    if (!unlimited) {
      if (!kv) return json({ ok: false, error: 'unavailable', message: '지금은 궁합을 볼 수 없어요. 잠시 후 다시 시도해 주세요.' }, 503);
      slot = await quotaCheck(kv, ctx);
      if (!slot.ok) return json({ ok: false, error: slot.error, quota: { left: slot.left, limit: slot.limit, base: slot.base, passes: slot.passes, passSize: slot.passSize } }, 429);
    }
    let result;
    try { result = evaluateGroup(people); } catch (e) { return json({ ok: false, error: 'compute-failed', message: '여러 명 궁합을 계산하지 못했어요. 입력을 확인해 주세요.' }, 400); }
    const quota = slot ? await quotaCommit(kv, slot) : { left: null, limit: null, unlimited: true };
    await notePass(quota);
    return json({ ok: true, result, quota });
  }
  const partner = cleanBirth(b.partner);
  if (partner.error) return json({ ok: false, error: partner.error, message: ERR[partner.error] || ERR['bad-input'] }, 400);
  let slot = null;
  if (!unlimited) {
    if (!kv) return json({ ok: false, error: 'unavailable', message: '지금은 궁합을 볼 수 없어요. 잠시 후 다시 시도해 주세요.' }, 503);
    slot = await quotaCheck(kv, ctx);
    if (!slot.ok) return json({ ok: false, error: slot.error, quota: { left: slot.left, limit: slot.limit, base: slot.base, passes: slot.passes, passSize: slot.passSize } }, 429);
  }
  let result;
  try {
    const chB = chartOf(partner, settingsOf(b.me));   // 시간 계산 기준은 내 사주와 같게(만세력 궁합 탭과 같음)
    result = evaluateAll(chA, chB, { a: b.name, b: b.partnerName }, { dayCompat: await dayCompatOn(env) });
  } catch (e) { return json({ ok: false, error: 'compute-failed', message: '궁합을 계산하지 못했어요. 입력을 확인해 주세요.' }, 400); }
  const quota = slot ? await quotaCommit(kv, slot) : { left: null, limit: null, unlimited: true };
  await notePass(quota);
  return json({ ok: true, result, quota });
}
