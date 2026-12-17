// 토스 미니앱 미션 프로모션 — 토스 포인트 지급(2026-12-17 사용자 "미션 프로모션용 포인트 지급 기능 준비", 미션: 토스 로그인 + 첫 구매)
// 지급은 서버가 토스 API(mTLS)로 직접 한다: 지급 키 받기 → 지급 → (애매하면) 결과 조회. 미니앱은 "이 미션 했어요"만 알린다.
//   · 미션 확인도 서버가 한다: login = 유효한 토스 세션, purchase = 이 토스 회원의 환불 안 된 구매 기록(_toss.js loadUser).
//   · 한 사람에게 프로모션 코드마다 한 번만: KV toss:promo:<미션>:<코드>:<userKey> 에 진행·완료를 적는다(코드를 바꾸면 새 프로모션으로 다시 받을 수 있음).
//   · 설정(코드·금액·켜기)은 관리자가 KV toss:promo:cfg 에 넣는다(api/toss/promo.js PUT). 코드가 없거나 꺼져 있으면 아무것도 안 준다.
//   · 테스트: 콘솔 '테스트하기'용 코드는 실제 코드 앞에 TEST_ — 포인트가 실제로 나가지 않는다(검토 뒤 최소 1회 호출해야 프로모션 시작 가능).
import { tossFetch, loadUser } from './_toss.js';
import { kvOf } from './_store.js';

export const MISSIONS = ['login', 'purchase'];
export const CFG_KEY = 'toss:promo:cfg';
const MAX_AMOUNT = 4999;                 // 1인 5,000포인트 미만(토스 문서)
const PENDING_RETRY_MS = 2 * 60 * 1000;  // 키를 받기 전 멈춘 기록은 2분 뒤 다시 시도
const KEY_TTL_MS = 55 * 60 * 1000;       // 지급 키 유효 1시간 — 조금 일찍 새로 받는다
const BASE = '/api-partner/v1/apps-in-toss/promotion';

const okCode = c => typeof c === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(c);
const okAmount = a => Number.isInteger(a) && a >= 1 && a <= MAX_AMOUNT;
export function cleanCfg(doc) {
  const out = { version: doc && Number.isInteger(doc.version) ? doc.version : 0, at: (doc && doc.at) || null };
  for (const m of MISSIONS) {
    const d = (doc && doc[m]) || {};
    out[m] = { on: d.on === true && okCode(d.code) && okAmount(d.amount), code: okCode(d.code) ? d.code : '', amount: okAmount(d.amount) ? d.amount : 0 };
  }
  return out;
}
// 관리자 입력 검사 → { doc } | { error }
export function applyCfg(prev, body, at) {
  const next = cleanCfg(prev);
  if (!body || typeof body !== 'object') return { error: '형식이 잘못됐어요' };
  for (const m of Object.keys(body)) {
    if (!MISSIONS.includes(m)) return { error: '알 수 없는 미션: ' + m };
    const v = body[m]; if (!v || typeof v !== 'object') return { error: m + ' 값이 잘못됐어요' };
    if (v.code !== undefined && v.code !== '' && !okCode(v.code)) return { error: m + ' 프로모션 코드는 영문·숫자·_·- 80자까지예요' };
    if (v.amount !== undefined && !okAmount(v.amount)) return { error: m + ' 금액은 1~' + MAX_AMOUNT + ' 정수예요' };
    if (v.on !== undefined && typeof v.on !== 'boolean') return { error: m + ' 켜기는 true/false 예요' };
    const cur = next[m], code = v.code !== undefined ? v.code : cur.code, amount = v.amount !== undefined ? v.amount : cur.amount;
    const on = v.on !== undefined ? v.on : cur.on;
    if (on && (!okCode(code) || !okAmount(amount))) return { error: m + ' 을 켜려면 코드와 금액이 있어야 해요' };
    next[m] = { on, code: code || '', amount: amount || 0 };
  }
  next.version += 1; next.at = at;
  return { doc: next };
}
export async function loadCfg(env) {
  let doc = null; try { doc = await kvOf(env).get(CFG_KEY, 'json'); } catch { doc = null; }
  return cleanCfg(doc);
}

const recKey = (m, code, uk) => 'toss:promo:' + m + ':' + code + ':' + uk;
const errOf = d => (d && d.error && (d.error.errorCode || d.error.reason)) || '';
async function call(env, path, uk, body) {
  const r = await tossFetch(env, BASE + path, { method: 'POST', headers: { 'x-toss-user-key': String(uk) }, body: JSON.stringify(body || {}) });
  const d = r.data || {};
  return d.resultType === 'SUCCESS' ? { ok: true, v: d.success } : { ok: false, code: errOf(d) || ('status-' + r.status) };
}
// 이 회원이 미션을 했는가(서버 기록으로만 판단)
export async function eligible(env, uk, mission) {
  if (mission === 'login') return true;   // 유효한 세션이 있으면 토스 로그인을 마친 것
  if (mission === 'purchase') { const rec = await loadUser(env, uk); return rec.ents.some(e => !e.refunded); }
  return false;
}

// 지급 → { ok, granted, amount?, already?, pending?, reason? }. 실패해도 다음 호출에서 다시 시도할 수 있게 기록을 남기거나 지운다.
export async function grantPromo(env, uk, mission, now = Date.now()) {
  if (!MISSIONS.includes(mission)) return { ok: false, error: 'bad-mission' };
  const cfg = (await loadCfg(env))[mission];
  if (!cfg.on) return { ok: true, granted: false, reason: 'off' };
  if (!(await eligible(env, uk, mission))) return { ok: true, granted: false, reason: 'not-eligible' };
  const kv = kvOf(env), k = recKey(mission, cfg.code, uk);
  const put = v => kv.put(k, JSON.stringify(v));
  let rec = null; try { rec = await kv.get(k, 'json'); } catch { rec = null; }
  if (rec && rec.st === 'done') return { ok: true, granted: false, already: true };
  if (rec && rec.st === 'pending') {
    if (!rec.key) { if (now - (rec.at || 0) < PENDING_RETRY_MS) return { ok: true, granted: false, pending: true }; }
    else {
      // 지난번 지급 결과가 애매했다 → 결과 조회로 확인
      const q = await call(env, '/execution-result', uk, { promotionCode: cfg.code, key: rec.key }).catch(() => ({ ok: false, code: 'network' }));
      const st = q.ok ? (typeof q.v === 'string' ? q.v : q.v && (q.v.status || q.v.result)) : '';
      if (st === 'SUCCESS') { await put({ st: 'done', at: now, amt: rec.amt }); return { ok: true, granted: true, amount: rec.amt, late: true }; }
      if (st === 'PENDING') return { ok: true, granted: false, pending: true };
      if (st !== 'FAILED' && now - (rec.at || 0) < KEY_TTL_MS) return { ok: true, granted: false, pending: true };   // 조회도 애매 — 키가 살아 있는 동안은 다시 주지 않는다
    }
  }
  await put({ st: 'pending', at: now });
  const g = await call(env, '/execute-promotion/get-key', uk, {}).catch(() => ({ ok: false, code: 'network' }));
  const key = g.ok && g.v && g.v.key;
  if (!key) { await kv.delete(k); return { ok: false, error: 'get-key', detail: g.code }; }
  await put({ st: 'pending', at: now, key, amt: cfg.amount });
  const x = await call(env, '/execute-promotion', uk, { promotionCode: cfg.code, key, amount: cfg.amount }).catch(() => ({ ok: false, code: 'network' }));
  if (x.ok || x.code === '4113') { await put({ st: 'done', at: now, amt: cfg.amount }); return { ok: true, granted: x.ok, already: !x.ok, amount: cfg.amount }; }
  // 확실히 안 나간 경우(프로모션 없음·진행 중 아님·예산 부족·금액 초과·요청 오류)는 기록을 지워 나중에 다시 받을 수 있게
  if (['4100', '4109', '4112', '4114', '4116', '40000'].includes(String(x.code))) { await kv.delete(k); return { ok: true, granted: false, reason: 'promo-' + x.code }; }
  return { ok: true, granted: false, pending: true, reason: x.code };   // 4110·네트워크 등 애매 — 다음 호출에서 결과 조회
}
