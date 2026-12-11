// 내 사주 뮤직비디오 MP4 를 휴대폰에 내려받지 않고 링크로 받기(2026-12-10 사용자 요청: "db에 저장해서 링크를 보내주는 식으로, 이메일이든 알림톡이든").
// 아이폰 등 휴대폰은 3분 고화질 MP4 를 메모리에 통째로 들고 있다 내려받다 페이지가 새로 고쳐질 수 있어, 만드는 동안 조각(8MB)을 바로 R2 에 올리고
// 다 올리면 서버가 링크(/api/mv/<코드>)를 메일 또는 알림톡으로 보낸다. 보관 기한 SHARE_DAYS(7일), 지나면 지운다.
//
// POST /api/mv-share?op=start { a, e, t(노래 재생 열쇠 — 이 곡을 받은 사람만), to:{ mail } | { tel }, title, topic }  → { ok, code, part }
// PUT  /api/mv-share?code=<코드>&n=<번호>   본문 = MP4 조각(바이너리, 마지막 말고는 모두 같은 크기)          → { ok, etag }
// POST /api/mv-share?op=done  { code, parts:[{ n, etag }] }   → 묶어서 저장 → 메일·알림톡 발송 → { ok, until }
// POST /api/mv-share?op=abort { code }                         → 올리던 조각 버림
// GET  /api/mv-share?status=1 → 받을 수 있는 방법 { mail, tel, server }
//
// 서버 제작(2026-12-11 "휴대폰을 닫아도, 구매자가 많아도"): start 에 server:true, job:{ song, panels, audio } 를 주면
//   곡 정보를 R2(share-mv-job/<코드>.json)에 두고 영상 제작 Worker(workers/mv-render, MV_RENDER_URL)의 작업 줄에 넣는다.
//   서버 컨테이너가 작업 열쇠 k 로 op=job → (PUT 조각) → op=progress → op=done 을 부른다. 사용자는 화면을 닫아도 된다.
//   GET  /api/mv-share?code=<코드> → { state: queued|run|sent|failed|cancelled, p, until }  (화면이 열려 있으면 진행을 보여 준다)
//   POST op=fail(Worker 만, x-mv-secret) → 실패 표시·조각 버림·관리자 메일
//
// 알림톡: 템플릿 '파일 전달 안내'(만트라-포춘 채널) — Secret SOLAPI_TPL_FILE. 문안은 docs/KAKAO_ALIMTALK_TEMPLATES_2026-11-27.md ④.
//   없으면 알림톡 받기는 꺼지고 메일만 된다. 메일: RESEND_API_KEY.
// 막는 장치: 노래 열쇠(서명·6시간), 곡마다 하루 5번, 전체 하루 300번(알림톡 요금), 조각 8MB·최대 50개(400MB).
import { json } from '../_lib.js';
import { audioTokenOk } from './music-video.js';
import { mailReady, mailFileLink, mailAdminNote } from '../_mail.js';
import { rateReserve } from '../_rate.js';
import { solapiBaseReady, normPhone, randomHex, sendAlimtalk, SHARE_DAYS } from '../_solapi.js';

export const MV_PART = 8 * 1024 * 1024, MV_MAX_PARTS = 50;
const SES = c => 'mvshare:' + c, KEY = c => `share-mv/${c}.mp4`, CODE_RE = /^[0-9a-f]{32}$/;
const MAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>#{}]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
export const mvTelReady = env => solapiBaseReady(env) && !!env.SOLAPI_TPL_FILE;
const ready = env => !!(env.CLIPS_R2 && env.GLOSSARY_KV);
const JOB = c => 'mvjob:' + c, JOBFILE = c => `share-mv-job/${c}.json`, JOB_MAX = 3 * 1024 * 1024;
export const mvServerReady = env => !!(env.MV_RENDER_URL && env.MV_RENDER_SECRET);
function same(a, b) { a = new TextEncoder().encode(String(a || '')); b = new TextEncoder().encode(String(b || '')); let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= (a[i] ?? 0) ^ b[i]; return d === 0 && b.length > 0; }
const fromWorker = (request, env) => !!env.MV_RENDER_SECRET && same(request.headers.get('x-mv-secret'), env.MV_RENDER_SECRET);
const ENDED = st => st === 'sent' || st === 'cancelled' || st === 'failed';
// 끝난 상태(sent·failed·cancelled)는 'mvjob:<코드>:end' 에 따로 쓴다(2026-12-11 만세력 PDF 운영 사고와 같은 경우 막기:
//   늦게 도착한 진행 알림이 읽고-쓰기 사이에 끼어 'sent' 를 'run' 으로 덮으면 화면이 멈춘다). 진행 알림은 이 열쇠를 건드리지 않는다.
const END = c => 'mvjob:' + c + ':end';
async function setJob(env, code, patch, force) {
  const end = await env.GLOSSARY_KV.get(END(code), 'json');
  if (end && !force) return end;
  const cur = (await env.GLOSSARY_KV.get(JOB(code), 'json')) || {};
  if (ENDED(cur.state) && !force) return cur;
  const next = Object.assign(cur, patch, { at: Date.now() });
  if (ENDED(next.state)) await env.GLOSSARY_KV.put(END(code), JSON.stringify({ state: next.state, until: next.until || '', at: next.at }), { expirationTtl: SHARE_DAYS * 86400 });
  await env.GLOSSARY_KV.put(JOB(code), JSON.stringify(next), { expirationTtl: SHARE_DAYS * 86400 });
  return next;
}
// 지금 상태: 끝난 표시가 있으면 그것이 우선
async function readJob(env, code) {
  const [cur, end] = await Promise.all([env.GLOSSARY_KV.get(JOB(code), 'json'), env.GLOSSARY_KV.get(END(code), 'json')]);
  return cur ? Object.assign(cur, end ? { state: end.state, until: end.until || cur.until, p: end.state === 'sent' ? 100 : cur.p } : {}) : null;
}

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, code = q.get('code') || '';
  if (CODE_RE.test(code) && ready(env)) {
    const j = await readJob(env, code);
    if (!j) return json({ error: 'not found' }, 404);
    return json({ ok: true, state: j.state, p: j.p || 0, until: j.until || '', retry: j.retry || 0 });
  }
  if (!q.get('status')) return json({ error: 'not found' }, 404);
  return json({ mail: ready(env) && mailReady(env), tel: ready(env) && mvTelReady(env), server: ready(env) && mvServerReady(env) });
}

export async function onRequestPut({ request, env }) {
  if (!ready(env)) return json({ error: '잠시 후 다시 시도해 주세요' }, 503);
  const u = new URL(request.url), code = u.searchParams.get('code') || '', n = parseInt(u.searchParams.get('n'), 10);
  if (!CODE_RE.test(code) || !(n >= 1 && n <= MV_MAX_PARTS)) return json({ error: '요청 형식이 올바르지 않습니다' }, 400);
  const len = +request.headers.get('content-length');
  if (!(len > 0 && len <= MV_PART)) return json({ error: '조각 크기가 올바르지 않습니다' }, 413);
  const s = await env.GLOSSARY_KV.get(SES(code), 'json');
  if (!s) return json({ error: '올리기가 끝났거나 기한이 지났습니다. 처음부터 다시 해 주세요' }, 404);
  const body = await request.arrayBuffer();
  if (body.byteLength !== len) return json({ error: '조각이 끊겼습니다' }, 400);
  const up = env.CLIPS_R2.resumeMultipartUpload(KEY(code), s.uploadId);
  const p = await up.uploadPart(n, body);
  return json({ ok: true, etag: p.etag });
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!ready(env)) return json({ error: '잠시 후 다시 시도해 주세요' }, 503);
  const op = new URL(request.url).searchParams.get('op');
  let b; try { b = await request.json(); } catch { return json({ error: '요청 형식이 올바르지 않습니다' }, 400); }
  if (op === 'start') return start(env, b);
  if (op === 'done') return done(env, b, waitUntil);
  if (op === 'job') return jobGet(env, b);
  if (op === 'progress') return progress(request, env, b);
  if (op === 'fail') return failJob(request, env, b);
  if (op === 'abort') {
    const code = String(b && b.code || ''); if (!CODE_RE.test(code)) return json({ ok: true });
    const s = await env.GLOSSARY_KV.get(SES(code), 'json');
    if (s) { try { await env.CLIPS_R2.resumeMultipartUpload(KEY(code), s.uploadId).abort(); } catch { } await env.GLOSSARY_KV.delete(SES(code)); }
    if (s && s.k) { await setJob(env, code, { state: 'cancelled' }); try { await env.CLIPS_R2.delete(JOBFILE(code)); } catch { } }
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

async function start(env, b) {
  if (!b || !await audioTokenOk(env, b.a, b.e, b.t)) return json({ error: '뮤직비디오를 다시 열어 주세요(재생 열쇠가 만료됨)' }, 403);
  const to = b.to || {}, mail = typeof to.mail === 'string' ? to.mail.trim() : '', tel = normPhone(to.tel);
  if (mail) { if (!MAIL_RE.test(mail)) return json({ error: '메일 주소를 확인해 주세요' }, 400); if (!mailReady(env)) return json({ error: '지금은 메일로 보낼 수 없어요' }, 503); }
  else if (tel) { if (!mvTelReady(env)) return json({ error: '지금은 카카오톡으로 보낼 수 없어요. 메일로 받아 주세요' }, 503); }
  else return json({ error: '받을 메일 주소나 휴대폰 번호를 넣어 주세요' }, 400);
  const server = !!b.server;
  let jobBody = null;
  if (server) {
    if (!mvServerReady(env)) return json({ error: '지금은 서버에서 만들 수 없어요. 잠시 뒤 다시 해 주세요' }, 503);
    const j = b.job || {};
    if (!j.song || !Array.isArray(j.song.sections) || typeof j.audio !== 'string' || !/^\/api\/music-video\?/.test(j.audio)) return json({ error: '곡 정보가 올바르지 않습니다' }, 400);
    jobBody = JSON.stringify({ song: j.song, panels: j.panels && typeof j.panels === 'object' ? j.panels : {}, audio: j.audio });
    if (jobBody.length > JOB_MAX) return json({ error: '곡 정보가 너무 큽니다' }, 413);
  }
  const d = today(), r = await rateReserve(env, ['mv-share:' + d + ':' + String(b.a).slice(0, 32), 'mv-share:' + d], [5, 300], 2 * 86400);
  if (r === 1) return json({ error: '이 뮤직비디오는 오늘 더 보낼 수 없어요(하루 5번). 내일 다시 해 주세요' }, 429);
  if (r === 2) return json({ error: '오늘 보낼 수 있는 수를 넘었어요. 내일 다시 해 주세요' }, 429);
  const code = randomHex(16), exp = Date.now() + SHARE_DAYS * 864e5;
  const title = clean(b.title, 40) || '내 사주 뮤직비디오', topic = clean(b.topic, 20);
  const filename = ('만트라_뮤직비디오_' + (topic ? topic + '_' : '') + title).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 80) + '.mp4';
  const up = await env.CLIPS_R2.createMultipartUpload(KEY(code), { httpMetadata: { contentType: 'video/mp4' }, customMetadata: { exp: String(exp), filename, title } });
  const k = server ? randomHex(16) : '';
  await env.GLOSSARY_KV.put(SES(code), JSON.stringify({ uploadId: up.uploadId, mail, tel: tel || '', title, exp, k }), { expirationTtl: 86400 });
  if (!server) return json({ ok: true, code, part: MV_PART });
  await env.CLIPS_R2.put(JOBFILE(code), jobBody, { httpMetadata: { contentType: 'application/json' } });
  await setJob(env, code, { state: 'queued', p: 0 });
  let okq = false;
  try { const q = await fetch(env.MV_RENDER_URL, { method: 'POST', headers: { 'content-type': 'application/json', 'x-mv-secret': env.MV_RENDER_SECRET }, body: JSON.stringify({ code, k }) }); okq = q.ok; } catch { }
  if (!okq) {
    try { await up.abort(); } catch { } await env.GLOSSARY_KV.delete(SES(code)); await env.GLOSSARY_KV.delete(JOB(code)); try { await env.CLIPS_R2.delete(JOBFILE(code)); } catch { }
    return json({ error: '지금은 영상을 맡길 수 없어요. 잠시 뒤 다시 해 주세요' }, 503);
  }
  return json({ ok: true, code, server: true });
}

// ── 서버 제작: 컨테이너가 곡 정보를 받는다(작업 열쇠 k). 이미 보냈거나 취소된 작업이면 { sent:true } — 다시 만들지 않는다
async function jobGet(env, b) {
  const code = String(b && b.code || '');
  if (!CODE_RE.test(code)) return json({ error: '요청 형식이 올바르지 않습니다' }, 400);
  const s = await env.GLOSSARY_KV.get(SES(code), 'json');
  if (!s) { const j = await readJob(env, code); return j && (j.state === 'sent' || j.state === 'cancelled') ? json({ ok: true, sent: true }) : json({ error: '작업이 없습니다' }, 404); }
  if (!s.k || !same(b.k, s.k)) return json({ error: 'forbidden' }, 403);
  const o = await env.CLIPS_R2.get(JOBFILE(code));
  if (!o) return json({ error: '곡 정보가 없습니다' }, 404);
  await setJob(env, code, { state: 'run', p: 0 });
  return json(Object.assign({ ok: true, part: MV_PART }, await o.json()));
}
async function progress(request, env, b) {
  const code = String(b && b.code || ''); if (!CODE_RE.test(code)) return json({ error: 'bad' }, 400);
  if (fromWorker(request, env)) { await setJob(env, code, { state: 'queued', retry: +b.retry || 0 }); return json({ ok: true }); }
  const s = await env.GLOSSARY_KV.get(SES(code), 'json');
  if (!s || !s.k || !same(b.k, s.k)) return json({ error: 'forbidden' }, 403);
  await setJob(env, code, { state: 'run', p: Math.max(0, Math.min(100, Math.round(+b.p || 0))) });
  return json({ ok: true });
}
async function failJob(request, env, b) {
  if (!fromWorker(request, env)) return json({ error: 'forbidden' }, 403);
  const code = String(b && b.code || ''); if (!CODE_RE.test(code)) return json({ error: 'bad' }, 400);
  const s = await env.GLOSSARY_KV.get(SES(code), 'json');
  if (s) { try { await env.CLIPS_R2.resumeMultipartUpload(KEY(code), s.uploadId).abort(); } catch { } await env.GLOSSARY_KV.delete(SES(code)); }
  try { await env.CLIPS_R2.delete(JOBFILE(code)); } catch { }
  const before = await readJob(env, code);
  if (before && ENDED(before.state)) return json({ ok: true, state: before.state });
  await setJob(env, code, { state: 'failed' });
  try { await mailAdminNote(env, '⚠ 뮤직비디오 서버 제작 실패', [['작업 코드', code.slice(0, 8) + '…'], ['곡', (s && s.title) || '-'], ['받는 곳', s ? (s.mail ? '메일' : '카카오톡') : '-'], ['오류', String(b.err || '').slice(0, 300)]]); } catch { }
  return json({ ok: true });
}

async function done(env, b, waitUntil) {
  const code = String(b && b.code || '');
  const s = CODE_RE.test(code) && await env.GLOSSARY_KV.get(SES(code), 'json');
  if (!s) return json({ error: '올리기가 끝났거나 기한이 지났습니다. 처음부터 다시 해 주세요' }, 404);
  if (s.k && !same(b.k, s.k)) return json({ error: 'forbidden' }, 403);
  const parts = Array.isArray(b.parts) ? b.parts.slice(0, MV_MAX_PARTS).map(p => ({ partNumber: parseInt(p && p.n, 10), etag: String(p && p.etag || '') })) : [];
  if (!parts.length || parts.some((p, i) => p.partNumber !== i + 1 || !p.etag)) return json({ error: '조각 목록이 올바르지 않습니다' }, 400);
  const up = env.CLIPS_R2.resumeMultipartUpload(KEY(code), s.uploadId);
  try { await up.complete(parts); } catch (e) { return json({ error: '영상을 묶지 못했습니다. 처음부터 다시 해 주세요' }, 400); }
  await env.GLOSSARY_KV.delete(SES(code));
  // 진짜 MP4 인지 앞부분만 본다(ftyp 상자)
  const head = await env.CLIPS_R2.get(KEY(code), { range: { offset: 0, length: 12 } });
  const hb = head ? new Uint8Array(await head.arrayBuffer()) : null;
  if (!hb || String.fromCharCode(hb[4], hb[5], hb[6], hb[7]) !== 'ftyp') { await env.CLIPS_R2.delete(KEY(code)); return json({ error: 'MP4 파일이 아닙니다' }, 400); }
  const until = new Date(s.exp).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
  const link = 'https://mantrafortune.com/api/mv/' + code;
  let ok = false, why = '';
  if (s.mail) ok = await mailFileLink(env, s.mail, { what: '내 사주 뮤직비디오', name: s.title, link, until });
  else {
    const r = await sendAlimtalk(env, s.tel, { '#{이름}': '고객', '#{파일}': clip('뮤직비디오 「' + s.title + '」', 40), '#{만료일}': until, '#{코드}': code }, env.SOLAPI_TPL_FILE);
    ok = r.ok; if (!ok) why = r.code;
  }
  if (!ok) { try { await env.CLIPS_R2.delete(KEY(code)); } catch { } return json({ error: '보내지 못했습니다' + (why ? `(${why})` : '') + '. 잠시 뒤 다시 해 주세요' }, 502); }
  if (s.k) { await setJob(env, code, { state: 'sent', p: 100, until }); try { await env.CLIPS_R2.delete(JOBFILE(code)); } catch { } }
  if (waitUntil) waitUntil(sweep(env));
  return json({ ok: true, until });
}
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

// 기한이 지난 영상을 조금씩 지운다
async function sweep(env) {
  try {
    const p = await env.CLIPS_R2.list({ prefix: 'share-mv/', limit: 100, include: ['customMetadata'] });
    const now = Date.now(), old = p.objects.filter(o => +(o.customMetadata && o.customMetadata.exp) < now).map(o => o.key);
    if (old.length) await env.CLIPS_R2.delete(old);
  } catch { }
}
