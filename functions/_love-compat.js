// 인연운 심화 마지막 장 '그 사람과 나의 궁합'(2026-11-20) — 서버 계산·하루 횟수.
//   · 계산은 만세력 궁합 탭과 같은 엔진: engine.js(Manse.compute) → compat-pair.js(PairCompat.evaluate)
//     · compat-day.js(일주 적합도, 관리자 스위치 dayCompat 를 따른다) · amhap.js(MantraAmhap.compat, 숨은 인연 — 암합). 새 산식 없음.
//   · 보유 확인은 결제 공용 모듈(_commerce.js chapterGate: 인연운 세계 w3 구매 권한 · 받은 날부터 12개월)을 그대로 쓴다.
//   · 횟수(2026-12-06 바뀜): 사용자당 기본 BASE 회(평생, 날마다 다시 차지 않음) + 궁합 이용권 1장당 PASS_SIZE 회(받은 날부터 12개월).
//     기본 횟수를 먼저 쓰고, 이용권은 산 순서대로 쓴다. 이용권 회차는 주문마다 따로 센다(아래 '횟수 장부').
//     이용권은 결제 상품 cp10(_commerce.js, 크레딧 충전이 아닌 회차 이용권). 회원은 회원 id, 비회원(인연운이 무료 세계일 때)은 기기 ID(없으면 IP) 해시로 센다.
//     같은 IP 하루 IP_LIMIT 회는 남용 방지용. 결과를 실제로 내줬을 때만 줄어든다(실패·잠금은 차감 없음). 관리자·운영 모니터는 세지 않는다.
//   · 생년월일·이름은 서버에 저장하지 않는다(KV 에는 해시 키와 횟수만, 이틀 뒤 자동 삭제).
import '../engine.js';
import '../compat-pair.js';
import '../compat-day.js';
import '../amhap.js';
import '../luck-grade.js';
import '../luck-element-theme.js';
import '../compat-group.js';
import '../compat-verdict.js';
import { kstDay, cleanDevice } from './_deep-quota.js';

export const CHAPTER_ID = 'timeline_love_compat';
export const TOPIC_ID = 'love';
export const BASE = 3;         // 기본 무료 횟수(평생)
export const PASS_SIZE = 10;   // 이용권 1장에 더해지는 횟수
export const LIMIT = BASE;     // 옛 이름(테스트·화면 호환)
export const IP_LIMIT = 40;
export const RELS = ['lover', 'work', 'friend', 'family'];
const TTL = { expirationTtl: 172800 };
const LIFE_TTL = { expirationTtl: 400 * 86400 };   // 평생 횟수: 마지막 사용 뒤 400일(이용권 12개월보다 길게) 지나면 지운다
const G = globalThis;
export const engines = () => ({ M: G.Manse, Pair: G.PairCompat, Day: G.MantraDayCompat, Amhap: G.MantraAmhap });

// ── 입력 정리: 숫자·고정 값만 받는다(나머지는 버림)
const int = (v, lo, hi) => { const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
const pick = (v, list, d) => (list.includes(v) ? v : d);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, n) : '');
// 계산 기준 설정(진태양시·자시 등)은 화면이 쓰는 값을 그대로 넘기되, 짧은 영문 낱말만 허용한다
const opt = v => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test(v) ? v : undefined);
export function cleanBirth(b, { needGender = true } = {}) {
  if (!b || typeof b !== 'object') return { error: 'bad-input' };
  const { M } = engines();
  const year = int(b.year, M.MIN_Y, M.MAX_Y - 1), month = int(b.month, 1, 12), day = int(b.day, 1, 31);
  if (year == null || month == null || day == null) return { error: 'bad-date' };
  const hourUnknown = b.hourUnknown === true || b.hour == null || b.hour === '';
  const hour = hourUnknown ? null : int(b.hour, 0, 23), minute = hourUnknown ? 0 : (int(b.minute == null ? 0 : b.minute, 0, 59));
  if (!hourUnknown && (hour == null || minute == null)) return { error: 'bad-time' };
  const gender = b.gender === 'F' || b.gender === 'M' ? b.gender : null;
  if (needGender && !gender) return { error: 'bad-gender' };
  const tz = typeof b.tz === 'string' && b.tz !== 'Asia/Seoul' && /^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){1,2}$/.test(b.tz) ? b.tz : undefined;   // 해외 출생지 시간대(IANA)
  const lon = tz ? (Number.isFinite(+b.lon) && Math.abs(+b.lon) <= 180 ? +b.lon : 126.98) : (Number.isFinite(+b.lon) && +b.lon >= 120 && +b.lon <= 135 ? +b.lon : 126.98);
  return { year, month, day, hour, minute, hourUnknown, calendar: pick(b.calendar, ['solar', 'lunar'], 'solar'), leap: b.leap === true, gender, lon, tz };
}
const SETTING_KEYS = ['timeMode', 'jasi', 'sinsalBase', 'model', 'school', 'combinationMode', 'climatePalaceMode'];
export function settingsOf(me) { const o = {}; SETTING_KEYS.forEach(k => { const v = opt(me && me[k]); if (v !== undefined) o[k] = v; }); return o; }
export function chartOf(b, settings) {
  const { M } = engines();
  return M.compute(Object.assign({ year: b.year, month: b.month, day: b.day, hour: b.hourUnknown ? null : b.hour, minute: b.minute || 0, calendar: b.calendar, leap: b.leap, gender: b.gender, lon: b.lon, tz: b.tz }, settings || {}));
}
// 결제 확인용 사주 정보(_commerce.js sajuKey 와 같은 모양: 네 기둥 한자 + 성별). 브라우저 sd 대신 서버가 계산한 원국으로 만든다
export function sdOf(ch) {
  const { M } = engines(), p = {};
  ['year', 'month', 'day', 'hour'].forEach(k => { p[k] = ch.pillars[k] ? { hanja: M.gzName(ch.pillars[k]) } : null; });
  return { pillars: p, gender: ch.gender === 'F' ? 'F' : 'M' };
}

// ── 궁합 계산: 관계 네 가지를 한 번에(관계 단추를 바꿔도 횟수를 다시 쓰지 않게)
const gz = p => { const { M } = engines(); return M.STEM[p.s] + M.BR[p.b]; };
export function evaluateAll(chA, chB, names, { dayCompat = false } = {}) {
  const { M, Pair, Amhap } = engines();
  const nm = { a: str(names && names.a, 12) || '나', b: str(names && names.b, 12) || '상대' };
  const views = {}; RELS.forEach(rel => { views[rel] = JSON.parse(JSON.stringify(Pair.evaluate(M, chA, chB, rel, nm))); });
  let amhap = []; try { amhap = Amhap.compat(M, chA, chB, { nameA: nm.a, nameB: nm.b }).filter(r => r.isValid); } catch (e) { amhap = []; }
  // 상대 일주 적합도: 내 원국 기준 60일주 순위(compat-day.js 가 켜져 있으면 2판, 아니면 엔진 1판 — 만세력 궁합 일주 탭과 같은 함수)
  let day = null;
  try {
    const prev = G.MANTRA_FLAGS; G.MANTRA_FLAGS = Object.assign({}, prev || {}, { dayCompat: !!dayCompat });
    try {
      const list = M.compatDayPillars(chA), d = chB.pillars.day, at = list.findIndex(x => x.s === d.s && x.b === d.b);
      if (at >= 0) { const x = list[at]; day = { rank: at + 1, of: list.length, score: x.score, type: x.type || '', condition: x.condition || '', reasons: (x.reasons || []).slice(0, 2), cautions: (x.cautions || []).slice(0, 2), version: dayCompat ? 2 : 1 }; }
    } finally { G.MANTRA_FLAGS = prev; }
  } catch (e) { day = null; }
  // 2026-12-16 관계 솔직 판정·시기별 흐름(compat-verdict.js). 구매자 결과에만 실린다(미리보기 teaserOf 는 싣지 않음).
  let verdict = null; try { verdict = G.MantraCompatVerdict.build(M, chA, chB, { names: nm, rel: 'lover', score: views.lover && views.lover.score }); } catch (e) { verdict = null; }
  return { names: nm, gz: { a: gz(chA.pillars.day), b: gz(chB.pillars.day) }, hourKnown: { a: !!chA.pillars.hour, b: !!chB.pillars.hour }, views, verdict, partPlain: Pair.PART_PLAIN || {}, amhap, amhapNote: Amhap.NOTE, day };
}

// ── 여러 명 궁합(2026-11-25, compat-group.js — 만세력 궁합 탭 '여러 명'과 같은 계산). 관계 네 가지를 한 번에 돌려 관계를 바꿔도 횟수를 다시 쓰지 않는다.
//   people: [{ ch, name, role }] (나를 넣으면 me:true). 달별 흐름은 관계와 무관해 한 번만 돌려준다. 스위치 loveGroup(KV luckenv:flags, 기본 꺼짐)
export const GROUP_MIN = 3, GROUP_MAX = 6;
export function cleanGroupMeta(p) { const roles = (G.GroupCompat && G.GroupCompat.ROLES) || {}; return { name: str(p && p.name, 12), role: p && typeof p.role === 'string' && Object.prototype.hasOwnProperty.call(roles, p.role) ? p.role : '' }; }
export function evaluateGroup(people, { now = Date.now() } = {}) {
  const { M } = engines(), GC = G.GroupCompat;
  const views = {}; let months = null;
  RELS.forEach(rel => {
    const r = GC.evaluate(M, people, rel, { now });
    if (!r.ok) throw Object.assign(new Error(r.error), { code: 'group-input' });
    const o = JSON.parse(JSON.stringify(r));   // pairResult(함수)는 빠진다
    if (!months) months = o.months; delete o.months;
    views[rel] = o;
  });
  return { version: GC.VERSION, views, months, band: GC.BAND, arrowCap: GC.ARROW.cap };
}

// ── 하루 횟수(사용자당 LIMIT)
async function h(salt, v) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('love-compat|' + salt + '|' + v)); return [...new Uint8Array(d)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join(''); }
export async function quotaKeys(ctx, now = Date.now()) {
  const day = kstDay(now), ip = await h('ip', (ctx && ctx.ip) || 'unknown');
  const who = ctx && ctx.memberId ? 'm-' + await h('member', ctx.memberId) : cleanDevice(ctx && ctx.device) ? 'd-' + await h('dev', cleanDevice(ctx.device)) : 'ip-' + ip;
  return { user: 'rl:love-compat:life:u:' + who, ip: 'rl:love-compat:' + day + ':ip:' + ip };   // 사용자 횟수는 평생 누적(날짜 없음), IP 남용 방지는 하루
}
const rd = async (kv, k) => { const v = await kv.get(k); return +v || 0; };
// 횟수 장부(2026-12-07 바뀜): 기본 횟수와 이용권 횟수를 따로 센다.
//   · 기본: 사용자 키(k.user)에 쓴 횟수(BASE 까지). 2026-12-06~07 판은 이 키에 이용권 회차까지 더해 적었으므로 BASE 를 넘는 몫은
//     옛 이용권 사용분으로 보고 가장 먼저 산 유효 이용권부터 채운다(새로 적지는 않음).
//   · 이용권: 주문마다 키(rl:love-compat:pass:<주문번호>)에 그 이용권으로 본 횟수. 이용권은 기본 횟수를 다 쓴 뒤, 산 순서대로 쓴다.
//   · 12개월이 지난(또는 환불된) 이용권은 ctx.passIds 에서 빠지므로 그 이용권의 남은 횟수만 사라지고, 다른 이용권에는 영향이 없다.
// ctx.passIds: 유효한 이용권 주문번호(산 순서). api 에서 결제 DB 로 읽는다. ctx.passes(장수)만 주어지면 이름 없는 장으로 센다.
const passIdsOf = ctx => Array.isArray(ctx && ctx.passIds) ? ctx.passIds : Array.from({ length: Math.max(0, +(ctx && ctx.passes) || 0) }, (_, i) => 'n' + i);
const passKey = id => 'rl:love-compat:pass:' + String(id).replace(/[^\w-]/g, '').slice(0, 64);
// 궁합 단독 상품(2026-12-08): 주문마다 키(rl:love-compat:cpm:<주문번호>)에 쓴 횟수. 기본 횟수 다음, 이용권보다 먼저 쓴다.
//   ctx.cpmIds: 이 사주로 산 궁합 상품 주문번호(산 순서), ctx.cpmSize: 상품 1개에 든 횟수(관리자 설정).
//   ctx.base === false: 인연운 심화 권한 없이 궁합 상품으로만 여는 경우 — 기본 3회는 주지 않는다(인연운 구매 혜택).
const cpmKey = id => 'rl:love-compat:cpm:' + String(id).replace(/[^\w-]/g, '').slice(0, 64);
const cpmIdsOf = ctx => Array.isArray(ctx && ctx.cpmIds) ? ctx.cpmIds : [];
const cpmSizeOf = ctx => Math.max(1, Math.min(100, Math.round(+(ctx && ctx.cpmSize) || 25)));
const baseOf = ctx => !(ctx && ctx.base === false) ? BASE : 0;
async function ledger(kv, ctx, k) {
  const life = await rd(kv, k.user), ids = passIdsOf(ctx);
  let legacy = Math.max(0, life - BASE);
  const passes = [];
  for (const id of ids) {
    const own = await rd(kv, passKey(id)), share = Math.min(Math.max(0, PASS_SIZE - own), legacy); legacy -= share;
    passes.push({ id, own, share, left: Math.max(0, PASS_SIZE - own - share) });
  }
  const size = cpmSizeOf(ctx), cpms = [];
  for (const id of cpmIdsOf(ctx)) { const own = await rd(kv, cpmKey(id)); cpms.push({ id, own, left: Math.max(0, size - own) }); }
  const bs = baseOf(ctx), baseLeft = Math.max(0, bs - life);
  return { life, baseLeft, base: bs, passes, cpms, cpmSize: size, left: baseLeft + cpms.reduce((s, p) => s + p.left, 0) + passes.reduce((s, p) => s + p.left, 0), limit: bs + size * cpms.length + PASS_SIZE * ids.length };
}
const view = L => ({ left: L.left, limit: L.limit, base: L.base, passes: L.passes.length, passSize: PASS_SIZE, cpm: L.cpms.length, cpmSize: L.cpmSize, used: L.limit - L.left });
export async function quotaLeft(kv, ctx, now) { const k = await quotaKeys(ctx, now); return view(await ledger(kv, ctx, k)); }
export async function quotaCheck(kv, ctx, now) {
  const k = await quotaKeys(ctx, now), L = await ledger(kv, ctx, k), ipN = await rd(kv, k.ip);
  if (L.left <= 0) return { ok: false, error: 'quota-out', ...view(L) };
  if (!ctx.memberId && ipN >= IP_LIMIT) return { ok: false, error: 'ip-limit', ...view(L) };
  return { ok: true, k, L, ipN, ctx };
}
// 옛 판 기록(사용자 키에 BASE 를 넘게 적힌 몫)은 그 이용권 키로 옮겨 적는다: 그 이용권이 만료·환불돼도 다음 이용권에 넘어가지 않게
async function settleLegacy(kv, k, L) {
  if (L.life <= BASE) return;
  for (const p of L.passes) if (p.share > 0) { p.own += p.share; p.share = 0; await kv.put(passKey(p.id), String(p.own), LIFE_TTL); }
  L.life = BASE; await kv.put(k.user, String(BASE), LIFE_TTL);
}
// 이용권 남은 횟수 부분 환불(2026-12-07): 이용권(주문)마다 쓴 횟수. 읽기만 한다(구매 내역 화면)
export async function passUsages(kv, ctx, now) {
  const L = await ledger(kv, ctx, await quotaKeys(ctx, now)), out = {};
  for (const p of L.passes) out[p.id] = { used: Math.min(PASS_SIZE, p.own + p.share), size: PASS_SIZE };
  return out;
}
// 환불 직전: 옛 판 기록을 먼저 이용권 키로 옮겨 적고(환불로 이 장이 빠져도 기록이 다른 장으로 넘어가지 않게) 이 장의 쓴 횟수를 돌려준다
export async function passUsageForRefund(kv, ctx, orderId, now) {
  const k = await quotaKeys(ctx, now), L = await ledger(kv, ctx, k);
  await settleLegacy(kv, k, L);
  const p = L.passes.find(x => x.id === orderId);
  return p ? { used: Math.min(PASS_SIZE, p.own), size: PASS_SIZE } : null;
}
// 이 장으로 쓴 횟수(이용권 키만). 환불하며 권한을 거둔 뒤 다시 읽어, 그 사이에 쓴 횟수까지 반영한다
export async function passOwnUsed(kv, orderId) { return Math.min(PASS_SIZE, await rd(kv, passKey(orderId))); }
// 무료 미리보기(2026-12-08, 궁합 단독 상품): 아직 못 여는 사람에게 미리보기. 2026-12-11부터 점수·등급 없이 이름·간지만(teaserOf).
//   본문(서로 주는 것·갈등·간지 관계·암합·일주 적합도)은 내려보내지 않는다.
//   횟수(2026-12-11, 사용자 "어차피 블러 처리 됐으니 횟수 제한은 풀어도"): 사용자당 평생 1회 제한을 없앴다. 서버를 마구 두드리는 것만 막게
//   같은 IP 하루 TEASER_IP_LIMIT 회(실제 궁합 보기의 IP 하루 IP_LIMIT 과는 따로 센다 — 같은 와이파이의 구매자 횟수를 깎지 않게).
export const TEASER_IP_LIMIT = 200;
const teaserIpKey = k => k.ip.replace(':ip:', ':teaser-ip:');
export async function teaserCheck(kv, ctx, now) {
  const k = await quotaKeys(ctx, now), key = teaserIpKey(k), ipN = await rd(kv, key);
  if (ipN >= TEASER_IP_LIMIT) return { ok: false, error: 'ip-limit' };
  return { ok: true, key, ipN };
}
export async function teaserLeft(kv, ctx, now) { const k = await quotaKeys(ctx, now); return Math.max(0, TEASER_IP_LIMIT - await rd(kv, teaserIpKey(k))); }
export async function teaserCommit(kv, t) { await kv.put(t.key, String(t.ipN + 1), TTL); }
// 미리보기(2026-12-11, 사용자 "구매 안 한 사람은 점수를 알 수 없게"): 점수·등급·톤도 싣지 않는다(개발자 도구로도 못 보게).
//   이름·간지·관계 이름만 내려가고, 화면은 흐린 자리표시 + 구매 안내로 그린다(report/v2/love-compat.js teaserHtml).
export function teaserOf(res) {
  const views = {};
  RELS.forEach(r => { const v = res && res.views && res.views[r]; if (v) views[r] = { rel: v.rel, relLabel: v.relLabel, names: v.names }; });
  return { teaser: true, names: res.names, gz: res.gz, hourKnown: res.hourKnown, views };
}
export async function quotaCommit(kv, slot) {
  const L = slot.L; let passId = null;
  await settleLegacy(kv, slot.k, L);
  let cpmId = null;
  if (L.baseLeft > 0) { await kv.put(slot.k.user, String(L.life + 1), LIFE_TTL); L.baseLeft--; }
  else if (L.cpms.some(x => x.left > 0)) { const c = L.cpms.find(x => x.left > 0); await kv.put(cpmKey(c.id), String(c.own + 1), LIFE_TTL); c.own++; c.left--; cpmId = c.id; }
  else { const p = L.passes.find(x => x.left > 0); if (p) { await kv.put(passKey(p.id), String(p.own + 1), LIFE_TTL); p.own++; p.left--; passId = p.id; } }
  await kv.put(slot.k.ip, String(slot.ipN + 1), TTL);
  L.left = Math.max(0, L.left - 1);
  return { ...view(L), usedPass: !!passId, passId, cpmId };
}
