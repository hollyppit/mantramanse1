// 토스 미니앱 '오늘의 카드' 푸시(2026-12-17 사용자 "진짜 카드 이름을 알림에 넣기로")
// 매일 아침, 알림을 신청한 토스 회원마다 그날의 타로 카드 한 장을 정해 이름을 넣어 토스 스마트 발송(직접 API, mTLS)으로 보낸다.
//   · 신청: 미니앱이 토스 알림 동의(requestNotificationAgreement) 뒤 POST /api/toss/push {action:'on'} → KV toss:push:sub:<userKey>
//     해지는 토스 앱 설정에서 사용자가 직접 끈다(토스가 막음). 미니앱의 '알림 그만 받기'는 action:'off' 로 목록에서 뺀다.
//   · 그날 카드: userKey + 한국 날짜로 정해지는 한 장(같은 날 다시 계산해도 같다). 알림을 누르면 미니앱이 그 카드를 그대로 펼친다.
//   · 템플릿 변수(콘솔 '직접 API로 발송하기' 템플릿에 같은 이름으로): card(카드 이름, 역방향이면 '(역방향)' 붙음) · cardId · rev(0/1)
//   · 설정(발송 코드·켜기)은 관리자가 KV toss:push:cfg 에 넣는다. 꺼져 있으면 신청만 받고 보내지 않는다.
//   · 시험(test): 켜 두면 신청하는 순간 그 사람에게 오늘 카드 알림을 한 번 바로 보낸다(토스 앱 QR 로 확인용, 발송 코드만 있으면 됨).
//   · 하루 한 번만: KV toss:push:run:<날짜> 에 결과를 적고, 같은 날 다시 부르면 건너뛴다(force 로만 다시).
import '../shared-core.js';
import { tossFetch } from './_toss.js';
import { kvOf } from './_store.js';

export const CFG_KEY = 'toss:push:cfg';
export const SUB_PREFIX = 'toss:push:sub:';
const RUN_PREFIX = 'toss:push:run:';
const BULK_MAX = 2500;   // 토스 문서: 한 번에 최대 2,500건
const SINGLE_UNDER = 50;   // 토스 문서: 대량 발송은 50건 이상용 → 이보다 적으면 한 명씩
const PATH = '/api-partner/v1/apps-in-toss/messenger/';

const okCode = c => typeof c === 'string' && /^mantra-fortune-[A-Za-z0-9_-]{1,60}$/.test(c);   // 발송 코드는 '{appName}-' 로 시작(토스 문서)
export function cleanCfg(doc) {
  const d = doc || {};
  return { on: d.on === true && okCode(d.code), test: d.test === true, code: okCode(d.code) ? d.code : '', version: Number.isInteger(d.version) ? d.version : 0, at: d.at || null };
}
export function applyCfg(prev, body, at) {
  const next = cleanCfg(prev);
  if (!body || typeof body !== 'object') return { error: '형식이 잘못됐어요' };
  if (body.code !== undefined && body.code !== '' && !okCode(body.code)) return { error: '발송 코드는 mantra-fortune- 로 시작해야 해요(영문·숫자·_·-)' };
  if (body.on !== undefined && typeof body.on !== 'boolean') return { error: '켜기는 true/false 예요' };
  if (body.test !== undefined && typeof body.test !== 'boolean') return { error: '시험 보내기는 true/false 예요' };
  const code = body.code !== undefined ? body.code : next.code, on = body.on !== undefined ? body.on : next.on;
  if (on && !okCode(code)) return { error: '켜려면 발송 코드가 있어야 해요' };
  const test = body.test !== undefined ? body.test : next.test;
  return { doc: { on, test, code: code || '', version: next.version + 1, at } };
}
export async function loadCfg(env) {
  let doc = null; try { doc = await kvOf(env).get(CFG_KEY, 'json'); } catch { doc = null; }
  return cleanCfg(doc);
}

// 한국 날짜 'YYYY-MM-DD'
export const kstDate = (now = Date.now()) => new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);

// 그날의 카드: SHA-256(userKey|날짜) 앞 4바이트로 78장 중 한 장, 다음 바이트로 방향(역방향 30% — 웹 타로 draw 와 같은 비율)
export async function dailyCard(uk, date) {
  const T = globalThis.MantraCore && globalThis.MantraCore.Tarot;
  const buf = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('tarot-daily:v1|' + uk + '|' + date)));
  const n = ((buf[0] << 24) | (buf[1] << 16) | (buf[2] << 8) | buf[3]) >>> 0;
  const card = T.cards[n % T.cards.length], rev = buf[4] < 77;   // 77/256 ≈ 30%
  return { id: card.id, rev, name: card.nameKo, label: card.nameKo + (rev ? '(역방향)' : '') };
}
export const contextOf = c => ({ card: c.label, cardId: c.id, rev: c.rev ? '1' : '0' });

// 신청·해지
const subKey = uk => SUB_PREFIX + uk;
export async function setSub(env, uk, on, now = Date.now()) {
  const kv = kvOf(env);
  if (on) await kv.put(subKey(uk), JSON.stringify({ at: now }));
  else await kv.delete(subKey(uk));
  return on;
}
export async function isSub(env, uk) { try { return !!(await kvOf(env).get(subKey(uk))); } catch { return false; } }
async function allSubs(env) {
  const kv = kvOf(env), out = [];
  let cursor;
  do {
    const r = await kv.list({ prefix: SUB_PREFIX, cursor });
    for (const k of (r && r.keys) || []) { const uk = k.name.slice(SUB_PREFIX.length); if (/^\d{1,20}$/.test(uk)) out.push(uk); }
    cursor = r && !r.list_complete ? r.cursor : undefined;
  } while (cursor);
  return out;
}

const errOf = (r) => { const d = r && r.data; return (d && d.error && (d.error.errorCode || d.error.reason)) || ('status-' + (r && r.status)); };

// 매일 발송 → { ok, date, subs, sent, failed, skipped?, errors? }
//   opts.force: 같은 날 다시 보내기(관리자 수동) · opts.dry: 토스에 보내지 않고 대상·카드만 계산(관리자 확인용)
export async function runDaily(env, opts = {}, now = Date.now()) {
  const cfg = await loadCfg(env), date = kstDate(now), kv = kvOf(env);
  if (!cfg.on && !opts.dry) return { ok: true, date, skipped: 'off' };
  if (!opts.force && !opts.dry) { let done = null; try { done = await kv.get(RUN_PREFIX + date, 'json'); } catch { done = null; } if (done) return { ok: true, date, skipped: 'already', last: done }; }
  const subs = await allSubs(env);
  const list = [];
  for (const uk of subs) list.push({ userKey: /^\d{1,15}$/.test(uk) ? Number(uk) : uk, context: contextOf(await dailyCard(uk, date)) });
  if (opts.dry) return { ok: true, date, dry: true, subs: subs.length, sample: list.slice(0, 3).map(x => x.context) };
  let sent = 0, failed = 0; const errors = [];
  // 토스 문서: 대량 발송은 '50건 이상'용 → 50명 미만이면 한 명씩(send-message, 10건씩 동시에)
  if (list.length < SINGLE_UNDER) {
    for (let i = 0; i < list.length; i += 10) {
      await Promise.all(list.slice(i, i + 10).map(async x => {
        const r = await tossFetch(env, PATH + 'send-message', { method: 'POST', headers: { 'x-toss-user-key': String(x.userKey) }, body: JSON.stringify({ templateSetCode: cfg.code, context: x.context }) }).catch(e => ({ status: 0, data: { error: { errorCode: String(e && e.message || 'network') } } }));
        const d = r && r.data;
        if (d && d.resultType === 'SUCCESS') sent++; else { failed++; if (errors.length < 5) errors.push(errOf(r)); }
      }));
    }
  } else for (let i = 0; i < list.length; i += BULK_MAX) {
    const part = list.slice(i, i + BULK_MAX);
    const r = await tossFetch(env, PATH + 'send-bulk-message', { method: 'POST', body: JSON.stringify({ templateSetCode: cfg.code, contextList: part }) }).catch(e => ({ status: 0, data: { error: { errorCode: String(e && e.message || 'network') } } }));
    const d = r && r.data;
    if (d && d.resultType === 'SUCCESS') { sent += +(d.success && d.success.msgCount) || part.length; }
    else { failed += part.length; if (errors.length < 5) errors.push(errOf(r)); }
  }
  const res = { date, subs: subs.length, sent, failed, errors, at: new Date(now).toISOString() };
  if (subs.length === 0 || sent > 0) await kv.put(RUN_PREFIX + date, JSON.stringify(res), { expirationTtl: 60 * 60 * 24 * 40 });   // 전부 실패면 적지 않는다(다시 부르면 재시도)
  return { ok: failed === 0, ...res };
}

// 한 사람에게 지금 바로(관리자 시험 — 본인 userKey 로 확인할 때)
export async function sendOne(env, uk, now = Date.now()) {
  const cfg = await loadCfg(env);
  if (!cfg.code) return { ok: false, error: 'no-code' };
  const c = await dailyCard(uk, kstDate(now));
  const r = await tossFetch(env, PATH + 'send-message', { method: 'POST', headers: { 'x-toss-user-key': String(uk) }, body: JSON.stringify({ templateSetCode: cfg.code, context: contextOf(c) }) });
  const d = r && r.data;
  return d && d.resultType === 'SUCCESS' ? { ok: true, card: c.label } : { ok: false, error: errOf(r), card: c.label };
}
