// 토스 미니앱 '오늘의 운 확인하기' 푸시(2026-12-19 사용자 "'오늘은 '편관'운이 들어와요.'식으로" — 2026-12-17 의 '오늘의 카드' 타로 알림을 대신한다)
// 매일 아침, 알림을 신청한 토스 회원마다 일진 캘린더와 같은 '오늘의 십신'을 넣어 토스 스마트 발송(직접 API, mTLS)으로 보낸다.
//   · 오늘의 십신 = 그날 일진 천간 × 그 사람 일간(캘린더 #/today 의 '○○ 기운이 들어오는 날'과 같은 값, 시험이 engine.js ilun 과 대조).
//   · 출생 정보는 받지 않는다. 미니앱이 일간 번호(갑0 … 계9) 하나만 보내고 KV toss:luck:sub:<userKey> 값·메타데이터에 적는다.
//   · 신청: 미니앱이 토스 알림 동의 뒤 POST /api/toss/push {kind:'luck', action:'on', ds}. '알림 그만 받기'는 action:'off' 로 목록에서 뺀다.
//   · 템플릿 변수(콘솔 '직접 API로 발송하기' 템플릿에 같은 이름으로): luck(십신 이름) · hint(그날 한 줄, '…날'로 끝남)
//   · 설정(발송 코드·켜기)은 관리자가 KV toss:luck:cfg 에 넣는다. 꺼져 있으면 신청만 받고 보내지 않는다.
//     옛 타로 알림의 설정·명단(toss:push:*)은 읽지 않는다 → 이 코드가 배포되면 타로 알림은 더 나가지 않는다.
//   · 시험(test): 켜 두면 신청하는 순간 그 사람에게 오늘 알림을 한 번 바로 보낸다(토스 앱 QR 로 확인용, 발송 코드만 있으면 됨).
//   · 하루 한 번만: KV toss:luck:run:<날짜> 에 결과를 적고, 같은 날 다시 부르면 건너뛴다(force 로만 다시).
import { tossFetch } from './_toss.js';
import { kvOf } from './_store.js';

export const CFG_KEY = 'toss:luck:cfg';
export const SUB_PREFIX = 'toss:luck:sub:';
const RUN_PREFIX = 'toss:luck:run:';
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

// 오늘의 십신. 일진 천간 번호 = (율리우스일 + 49) mod 10, 십신 순서는 engine.js tenGod 과 같다
const TG = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
// 그날 한 줄: /ten-god-luck.js DAY 와 같은 글(tests/toss-push-sim.cjs 가 대조)
export const HINT = {
  '비견': '내 페이스대로 밀고 가기 좋은 날', '겁재': '경쟁·지출이 붙기 쉬운 날', '식신': '손에 잡히는 결과를 만들기 좋은 날', '상관': '말과 표현이 앞서는 날',
  '편재': '돈과 사람이 크게 움직이는 날', '정재': '정리·정산·꼼꼼함이 통하는 날', '편관': '압박과 마감이 몰리기 쉬운 날', '정관': '규칙대로 할수록 인정받는 날',
  '편인': '혼자 파고들기 좋은 날', '정인': '배우고 도움받기 좋은 날',
};
export const okDs = ds => Number.isInteger(ds) && ds >= 0 && ds <= 9;
export function dailyLuck(ds, date) {
  const [y, m, d] = date.split('-').map(Number), s = (Date.UTC(y, m - 1, d) / 86400000 + 2440588 + 49) % 10;
  const rel = ((s >> 1) - (ds >> 1) + 5) % 5, tg = TG[rel * 2 + (s % 2 === ds % 2 ? 0 : 1)];
  return { tg, hint: HINT[tg] };
}
export const contextOf = l => ({ luck: l.tg, hint: l.hint });

// 신청·해지
const subKey = uk => SUB_PREFIX + uk;
export async function setSub(env, uk, on, ds, now = Date.now()) {
  const kv = kvOf(env);
  if (on) await kv.put(subKey(uk), JSON.stringify({ at: now, ds }), { metadata: { ds } });   // 메타데이터: 발송 때 목록만 읽고도 일간을 알게
  else await kv.delete(subKey(uk));
  return on;
}
// 신청했으면 { ds }, 아니면 null
export async function getSub(env, uk) { try { const v = await kvOf(env).get(subKey(uk), 'json'); return v && okDs(v.ds) ? { ds: v.ds } : null; } catch { return null; } }
async function allSubs(env) {
  const kv = kvOf(env), out = [];
  let cursor;
  do {
    const r = await kv.list({ prefix: SUB_PREFIX, cursor });
    for (const k of (r && r.keys) || []) { const uk = k.name.slice(SUB_PREFIX.length), ds = k.metadata && k.metadata.ds; if (/^\d{1,20}$/.test(uk) && okDs(ds)) out.push({ uk, ds }); }
    cursor = r && !r.list_complete ? r.cursor : undefined;
  } while (cursor);
  return out;
}

const errOf = (r) => { const d = r && r.data; return (d && d.error && (d.error.errorCode || d.error.reason)) || ('status-' + (r && r.status)); };

// 매일 발송 → { ok, date, subs, sent, failed, skipped?, errors? }
//   opts.force: 같은 날 다시 보내기(관리자 수동) · opts.dry: 토스에 보내지 않고 대상·십신만 계산(관리자 확인용)
export async function runDaily(env, opts = {}, now = Date.now()) {
  const cfg = await loadCfg(env), date = kstDate(now), kv = kvOf(env);
  if (!cfg.on && !opts.dry) return { ok: true, date, skipped: 'off' };
  if (!opts.force && !opts.dry) { let done = null; try { done = await kv.get(RUN_PREFIX + date, 'json'); } catch { done = null; } if (done) return { ok: true, date, skipped: 'already', last: done }; }
  const subs = await allSubs(env);
  const list = [];
  for (const { uk, ds } of subs) list.push({ userKey: /^\d{1,15}$/.test(uk) ? Number(uk) : uk, context: contextOf(dailyLuck(ds, date)) });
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
  const sub = await getSub(env, uk);
  if (!sub) return { ok: false, error: 'no-sub' };
  const l = dailyLuck(sub.ds, kstDate(now));
  const r = await tossFetch(env, PATH + 'send-message', { method: 'POST', headers: { 'x-toss-user-key': String(uk) }, body: JSON.stringify({ templateSetCode: cfg.code, context: contextOf(l) }) });
  const d = r && r.data;
  return d && d.resultType === 'SUCCESS' ? { ok: true, luck: l.tg } : { ok: false, error: errOf(r), luck: l.tg };
}
