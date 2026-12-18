// 토스 미니앱 미션 프로모션 — 토스 포인트 지급(2026-12-17 사용자 "미션 프로모션용 포인트 지급 기능 준비", 미션: 토스 로그인 + 첫 구매)
// 지급은 서버가 토스 API(mTLS)로 직접 한다: 지급 키 받기 → 지급 → (애매하면) 결과 조회. 미니앱은 "이 미션 했어요"만 알린다.
//   · 미션 확인도 서버가 한다: login = 유효한 토스 세션, purchase = 이 토스 회원의 환불 안 된 구매 기록(_toss.js loadUser).
//   · 한 사람에게 프로모션 코드마다 한 번만: KV toss:promo:<미션>:<코드>:<userKey> 에 진행·완료를 적는다(코드를 바꾸면 새 프로모션으로 다시 받을 수 있음).
//   · 설정(코드·금액·켜기)은 관리자가 KV toss:promo:cfg 에 넣는다(api/toss/promo.js PUT). 코드가 없거나 꺼져 있으면 아무것도 안 준다.
//   · 테스트: 콘솔 '테스트하기'용 코드는 실제 코드 앞에 TEST_ — 포인트가 실제로 나가지 않는다(검토 뒤 최소 1회 호출해야 프로모션 시작 가능).
import { tossFetch, loadUser } from './_toss.js';
import { kvOf } from './_store.js';

// attend = 오늘 출석(하루 한 번), streak7 = 7일 연속 출석 보너스(2026-12-18 사용자 '홈에만 와도 출석, 매일 2원·7일 연속 30원' — 금액은 관리자 설정)
export const MISSIONS = ['login', 'purchase', 'attend', 'streak7'];
const DAILY = { attend: 1, streak7: 1 };   // 하루 단위로 다시 받을 수 있는 미션 — 기록 열쇠에 날짜를 붙인다. 출석(attend())으로만 지급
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

const recKey = (m, code, uk, day) => 'toss:promo:' + m + ':' + code + ':' + uk + (day ? ':' + day : '');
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
export async function grantPromo(env, uk, mission, now = Date.now(), day = '') {
  if (!MISSIONS.includes(mission)) return { ok: false, error: 'bad-mission' };
  if (DAILY[mission] && !day) return { ok: false, error: 'bad-mission' };   // 출석 미션은 출석 기록(attend)을 거쳐서만
  const cfg = (await loadCfg(env))[mission];
  if (!cfg.on) return { ok: true, granted: false, reason: 'off' };
  if (!DAILY[mission] && !(await eligible(env, uk, mission))) return { ok: true, granted: false, reason: 'not-eligible' };
  const kv = kvOf(env), k = recKey(mission, cfg.code, uk, DAILY[mission] ? day : '');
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

// ── 출석(2026-12-18): 홈의 '오늘 출석하기'를 누르면 하루 한 번 도장. 날짜는 한국 시간. 어제 출석했으면 연속 +1, 아니면 1부터.
//   7일 판: 연속 7·14·21…일째마다 streak7 보너스. 포인트가 꺼져 있어도 도장은 찍힌다(도장판이 늘 같은 규칙).
const ATT_KEY = uk => 'toss:attend:' + uk;
export const kstDay = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
export const prevDay = d => new Date(Date.parse(d + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
async function loadAtt(env, uk) { let r = null; try { r = await kvOf(env).get(ATT_KEY(uk), 'json'); } catch { r = null; } return r && typeof r === 'object' ? r : { last: '', streak: 0, total: 0 }; }
// 지금 이어지는 연속 일수(어제·오늘 출석이 없으면 0)
const liveStreak = (a, today) => a.last === today || a.last === prevDay(today) ? (a.streak || 0) : 0;
export async function attendStatus(env, uk, now = Date.now()) {
  const today = kstDay(now), a = await loadAtt(env, uk), cfg = await loadCfg(env);
  // owed: 오늘 도장은 찍었는데 켜져 있는 출석 포인트(7일째면 보너스도)를 아직 못 받음 → 도장판이 '포인트 받기' 단추를 다시 보인다
  //   (2026-12-18 시험: 관리자 금액이 콘솔 1회 최대보다 커서 지급이 거절됐는데, 도장이 찍혀 다시 누를 길이 없었다)
  let owed = false;
  if (a.last === today) {
    const miss = async m => { if (!cfg[m].on) return false; let r = null; try { r = await kvOf(env).get(recKey(m, cfg[m].code, uk, today), 'json'); } catch { r = null; } return !(r && r.st === 'done'); };
    owed = (await miss('attend')) || ((((a.streak || 0) > 0 && a.streak % 7 === 0) || isTest(cfg.streak7.code)) && (await miss('streak7')));
  }
  return { ok: true, today: a.last === today, streak: liveStreak(a, today), total: a.total || 0, owed,
    pts: { attend: cfg.attend.on ? cfg.attend.amount : 0, streak7: cfg.streak7.on ? cfg.streak7.amount : 0 } };
}
const isTest = c => /^TEST_/.test(c || '');
export async function attend(env, uk, now = Date.now()) {
  const today = kstDay(now), a = await loadAtt(env, uk), cfg = await loadCfg(env);
  let first = false;
  if (a.last !== today) {
    a.streak = a.last === prevDay(today) ? (a.streak || 0) + 1 : 1; a.last = today; a.total = (a.total || 0) + 1; first = true;
    await kvOf(env).put(ATT_KEY(uk), JSON.stringify(a));
  }
  // 포인트는 그날 기록마다 한 번(이미 받았으면 already). 도장은 찍혔는데 지급이 애매했으면 다시 누를 때 결과를 확인한다.
  const g = await grantPromo(env, uk, 'attend', now, today).catch(() => ({ ok: false }));
  const bonus = a.streak > 0 && a.streak % 7 === 0;
  // 7일 보너스 코드가 TEST_(콘솔 '테스트하기')이면 7일째가 아니어도 하루 한 번 시험 호출 — 콘솔은 테스트 호출이 한 번 있어야 시작할 수 있다(실제 포인트 안 나감)
  const tryB = bonus || isTest(cfg.streak7.code);
  const b = tryB ? await grantPromo(env, uk, 'streak7', now, today).catch(() => ({ ok: false })) : null;
  const won = (g && g.granted ? g.amount : 0) + (b && b.granted ? b.amount : 0);
  const miss = x => !!x && !x.granted && !x.already && x.reason !== 'off';   // 켜져 있는데 못 받음(거절·애매·오류) → 다시 누를 수 있게
  return { ok: true, first, today: true, streak: a.streak, total: a.total, bonus, won, owed: miss(g) || (tryB && miss(b)) };
}
