// 만세력 PDF 를 서버에서 만들어 링크로 보내기(2026-12-11 사용자 요청: "만세력 pdf도 링크로 업로드해서 보내는 방식으로").
// 휴대폰은 입력값·고른 섹션·받는 곳만 맡기고 닫아도 된다. 서버 컨테이너(workers/mv-render, 뮤직비디오와 같은 작업 줄)의 크롬이
// 만세력 화면(/, 머리글 x-render-key 로 사이트 잠금 통과)을 열어 같은 코드로 PDF 를 만들고 /api/kakao-pdf 로 올려 링크를 보낸다(메일·알림톡).
//
// 보낼 수 있는 사람: 사이트 입장 비밀번호로 들어온 브라우저(쿠키) 또는 관리자 — /api/kakao-pdf 와 같다.
// GET  /api/pdf-job?status=1            → { server }   서버 제작을 쓸 수 있는지
// GET  /api/pdf-job?code=<코드>          → { state: queued|run|sent|failed|cancelled, p, until }
// POST /api/pdf-job?op=start { to:{mail}|{tel}, name, label, file, state:{ inp, selYear, selYM, sel, ohP4 }, pick:[섹션 키], off:[섹션키#번호] } → { code }
// POST op=job { code, k }      컨테이너가 작업 내용을 받는다
// POST op=progress { code, k, p } / (Worker, x-mv-secret) { code, retry }
// POST op=fail (Worker 만)     실패 표시·관리자 메일
// POST op=abort { code }       맡긴 작업 취소
import { json, isAdmin } from '../_lib.js';
import { gatePassed } from '../_site-gate.js';
import { rateAdd } from '../_rate.js';
import { normPhone, randomHex, SHARE_DAYS } from '../_solapi.js';
import { mailReady, mailAdminNote } from '../_mail.js';

const JOB = c => 'pdfjob:' + c, END = c => 'pdfjob:' + c + ':end', FILE = c => `share-pdf-job/${c}.json`, CODE_RE = /^[0-9a-f]{32}$/, JOB_MAX = 512 * 1024, DAY_MAX = 300;
const MAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;
const ready = env => !!(env.CLIPS_R2 && env.GLOSSARY_KV && env.MV_RENDER_URL && env.MV_RENDER_SECRET);
const allowed = async (request, env) => isAdmin(request, env) || await gatePassed(request, env);
function same(a, b) { a = new TextEncoder().encode(String(a || '')); b = new TextEncoder().encode(String(b || '')); let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= (a[i] ?? 0) ^ b[i]; return d === 0 && b.length > 0; }
const fromWorker = (request, env) => !!env.MV_RENDER_SECRET && same(request.headers.get('x-mv-secret'), env.MV_RENDER_SECRET);
const ENDED = st => st === 'sent' || st === 'cancelled' || st === 'failed';
// 끝난 상태(sent·failed·cancelled)는 따로 'pdfjob:<코드>:end' 에 쓴다(2026-12-11 운영: 늦게 도착한 진행 알림이 읽고-쓰기 사이에 'sent' 를 'run 90%' 로 덮어 화면이 멈춤).
//   진행 알림은 이 열쇠를 건드리지 않으므로 한 번 끝나면 되돌아가지 않는다.
const getEnd = (env, code) => env.GLOSSARY_KV.get(END(code), 'json');
async function setJob(env, code, patch, force) {
  const end = await getEnd(env, code);
  if (end && !force) return end;
  const cur = (await env.GLOSSARY_KV.get(JOB(code), 'json')) || {};
  if (!cur.k && !patch.k) return null;
  const next = Object.assign(cur, patch, { at: Date.now() });
  if (ENDED(next.state)) await env.GLOSSARY_KV.put(END(code), JSON.stringify({ state: next.state, until: next.until || '', at: next.at }), { expirationTtl: SHARE_DAYS * 86400 });
  await env.GLOSSARY_KV.put(JOB(code), JSON.stringify(next), { expirationTtl: SHARE_DAYS * 86400 });
  return next;
}
// 지금 상태: 끝난 표시가 있으면 그것이 우선
async function readJob(env, code) {
  const [cur, end] = await Promise.all([env.GLOSSARY_KV.get(JOB(code), 'json'), getEnd(env, code)]);
  return cur ? Object.assign(cur, end ? { state: end.state, until: end.until || cur.until, p: end.state === 'sent' ? 100 : cur.p } : {}) : null;
}
// /api/kakao-pdf 가 마지막 조각을 보낸 뒤 부른다
export async function markPdfJobSent(env, code, k, until) {
  if (!CODE_RE.test(code) || !env.GLOSSARY_KV) return;
  const cur = await readJob(env, code);
  if (!cur || !same(k, cur.k)) return;
  await setJob(env, code, { state: 'sent', p: 100, until });
  try { await env.CLIPS_R2.delete(FILE(code)); } catch { }
}

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, code = q.get('code') || '';
  if (CODE_RE.test(code) && env.GLOSSARY_KV) {
    const j = await readJob(env, code);
    if (!j) return json({ error: 'not found' }, 404);
    return json({ ok: true, state: j.state, p: j.p || 0, until: j.until || '', retry: j.retry || 0 });
  }
  if (!q.get('status')) return json({ error: 'not found' }, 404);
  if (!await allowed(request, env)) return json({ server: false });
  return json({ server: ready(env) });
}

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ error: '지금은 서버에서 만들 수 없어요' }, 503);
  const op = new URL(request.url).searchParams.get('op');
  if (+request.headers.get('content-length') > JOB_MAX + 4096) return json({ error: '요청이 너무 큽니다' }, 413);
  let b; try { b = await request.json(); } catch { return json({ error: '요청 형식이 올바르지 않습니다' }, 400); }
  const code = String(b && b.code || '');
  if (op === 'start') return start(request, env, b);
  if (!CODE_RE.test(code)) return json({ error: '요청 형식이 올바르지 않습니다' }, 400);
  const cur = await readJob(env, code);
  if (!cur) return json({ error: '작업이 없습니다' }, 404);
  if (op === 'job') {
    if (ENDED(cur.state)) return json({ ok: true, sent: true });
    if (!same(b.k, cur.k)) return json({ error: 'forbidden' }, 403);
    const o = await env.CLIPS_R2.get(FILE(code));
    if (!o) return json({ error: '작업 내용이 없습니다' }, 404);
    await setJob(env, code, { state: 'run', p: 0 });
    return json(Object.assign({ ok: true, k: cur.k }, await o.json()));
  }
  if (op === 'progress') {
    if (fromWorker(request, env)) { await setJob(env, code, { state: 'queued', retry: +b.retry || 0 }); return json({ ok: true }); }
    if (!same(b.k, cur.k)) return json({ error: 'forbidden' }, 403);
    await setJob(env, code, { state: 'run', p: Math.max(0, Math.min(99, Math.round(+b.p || 0))) });
    return json({ ok: true });
  }
  if (op === 'fail') {
    if (!fromWorker(request, env)) return json({ error: 'forbidden' }, 403);
    try { await env.CLIPS_R2.delete(FILE(code)); } catch { }
    if (ENDED(cur.state)) return json({ ok: true, state: cur.state });
    await setJob(env, code, { state: 'failed' });
    try { await mailAdminNote(env, '⚠ 만세력 PDF 서버 제작 실패', [['작업 코드', code.slice(0, 8) + '…'], ['내용', cur.label || '-'], ['받는 곳', cur.via || '-'], ['오류', String(b.err || '').slice(0, 300)]]); } catch { }
    return json({ ok: true });
  }
  if (op === 'abort') {
    if (!await allowed(request, env)) return json({ error: 'forbidden' }, 403);
    if (!ENDED(cur.state)) await setJob(env, code, { state: 'cancelled' });
    try { await env.CLIPS_R2.delete(FILE(code)); } catch { }
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

async function start(request, env, b) {
  if (!await allowed(request, env)) return json({ error: '사이트 입장 비밀번호 확인이 필요합니다' }, 401);
  const to = b.to || {}, mail = typeof to.mail === 'string' ? to.mail.trim() : '', tel = mail ? '' : normPhone(to.tel);
  if (mail) { if (!MAIL_RE.test(mail)) return json({ error: '메일 주소를 확인해 주세요' }, 400); if (!mailReady(env)) return json({ error: '지금은 메일로 보낼 수 없어요' }, 503); }
  else if (!tel) return json({ error: '받을 메일 주소나 휴대폰 번호를 넣어 주세요' }, 400);
  const st = b.state || {}, inp = st.inp;
  if (!inp || typeof inp !== 'object' || !(+inp.year >= 1000 && +inp.year <= 2100)) return json({ error: '사주 입력값이 올바르지 않습니다' }, 400);
  const pick = Array.isArray(b.pick) ? b.pick.filter(x => typeof x === 'string').slice(0, 400) : [];
  if (!pick.length) return json({ error: '섹션을 하나 이상 고르세요' }, 400);
  const n = await rateAdd(env, 'pdf-job:' + new Date().toISOString().slice(0, 10), 1, 2 * 86400);
  if (n != null && n > DAY_MAX) return json({ error: `오늘 맡길 수 있는 수(${DAY_MAX}건)를 넘었습니다` }, 429);
  const code = randomHex(16), k = randomHex(16);
  const clean = (s, m) => String(s || '').replace(/[\u0000-\u001f<>#{}]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, m);
  const body = JSON.stringify({
    to: mail ? { mail } : { tel }, name: clean(b.name, 20), label: clean(b.label, 60) || '만세력', file: clean(b.file, 40) || '만세력',
    state: { inp, selYear: st.selYear ?? null, selYM: Array.isArray(st.selYM) ? st.selYM.slice(0, 2) : null, sel: st.sel ?? null, ohP4: !!st.ohP4, tw: st.tw && typeof st.tw === 'object' ? { method: st.tw.method === 'jj' ? 'jj' : 'hour', order: [1, 2, 3, 4, 5].includes(st.tw.order) ? st.tw.order : 0, mate: [1, 2, 3, 4, 5].includes(st.tw.mate) ? st.tw.mate : 0 } : null },
    pick, off: Array.isArray(b.off) ? b.off.filter(x => typeof x === 'string').slice(0, 2000) : [],
  });
  if (body.length > JOB_MAX) return json({ error: '요청이 너무 큽니다' }, 413);
  await env.CLIPS_R2.put(FILE(code), body, { httpMetadata: { contentType: 'application/json' } });
  await setJob(env, code, { state: 'queued', p: 0, k, label: clean(b.label, 60), via: mail ? '메일' : '카카오톡' });
  let ok = false;
  try { const q = await fetch(env.MV_RENDER_URL, { method: 'POST', headers: { 'content-type': 'application/json', 'x-mv-secret': env.MV_RENDER_SECRET }, body: JSON.stringify({ type: 'pdf', code, k }) }); ok = q.ok; } catch { }
  if (!ok) { await env.GLOSSARY_KV.delete(JOB(code)); try { await env.CLIPS_R2.delete(FILE(code)); } catch { } return json({ error: '지금은 서버에 맡길 수 없어요. 잠시 뒤 다시 해 주세요' }, 503); }
  return json({ ok: true, code });
}
