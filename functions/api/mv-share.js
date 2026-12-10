// 내 사주 뮤직비디오 MP4 를 휴대폰에 내려받지 않고 링크로 받기(2026-12-10 사용자 요청: "db에 저장해서 링크를 보내주는 식으로, 이메일이든 알림톡이든").
// 아이폰 등 휴대폰은 3분 고화질 MP4 를 메모리에 통째로 들고 있다 내려받다 페이지가 새로 고쳐질 수 있어, 만드는 동안 조각(8MB)을 바로 R2 에 올리고
// 다 올리면 서버가 링크(/api/mv/<코드>)를 메일 또는 알림톡으로 보낸다. 보관 기한 SHARE_DAYS(7일), 지나면 지운다.
//
// POST /api/mv-share?op=start { a, e, t(노래 재생 열쇠 — 이 곡을 받은 사람만), to:{ mail } | { tel }, title, topic }  → { ok, code, part }
// PUT  /api/mv-share?code=<코드>&n=<번호>   본문 = MP4 조각(바이너리, 마지막 말고는 모두 같은 크기)          → { ok, etag }
// POST /api/mv-share?op=done  { code, parts:[{ n, etag }] }   → 묶어서 저장 → 메일·알림톡 발송 → { ok, until }
// POST /api/mv-share?op=abort { code }                         → 올리던 조각 버림
// GET  /api/mv-share?status=1 → 받을 수 있는 방법 { mail, tel }
//
// 알림톡: 템플릿 '파일 전달 안내'(만트라-포춘 채널) — Secret SOLAPI_TPL_FILE. 문안은 docs/KAKAO_ALIMTALK_TEMPLATES_2026-11-27.md ④.
//   없으면 알림톡 받기는 꺼지고 메일만 된다. 메일: RESEND_API_KEY.
// 막는 장치: 노래 열쇠(서명·6시간), 곡마다 하루 5번, 전체 하루 300번(알림톡 요금), 조각 8MB·최대 50개(400MB).
import { json } from '../_lib.js';
import { audioTokenOk } from './music-video.js';
import { mailReady, mailFileLink } from '../_mail.js';
import { rateReserve } from '../_rate.js';
import { solapiBaseReady, normPhone, randomHex, sendAlimtalk, SHARE_DAYS } from '../_solapi.js';

export const MV_PART = 8 * 1024 * 1024, MV_MAX_PARTS = 50;
const SES = c => 'mvshare:' + c, KEY = c => `share-mv/${c}.mp4`, CODE_RE = /^[0-9a-f]{32}$/;
const MAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>#{}]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
export const mvTelReady = env => solapiBaseReady(env) && !!env.SOLAPI_TPL_FILE;
const ready = env => !!(env.CLIPS_R2 && env.GLOSSARY_KV);

export async function onRequestGet({ request, env }) {
  if (!new URL(request.url).searchParams.get('status')) return json({ error: 'not found' }, 404);
  return json({ mail: ready(env) && mailReady(env), tel: ready(env) && mvTelReady(env) });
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
  if (op === 'abort') {
    const code = String(b && b.code || ''); if (!CODE_RE.test(code)) return json({ ok: true });
    const s = await env.GLOSSARY_KV.get(SES(code), 'json');
    if (s) { try { await env.CLIPS_R2.resumeMultipartUpload(KEY(code), s.uploadId).abort(); } catch { } await env.GLOSSARY_KV.delete(SES(code)); }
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
  const d = today(), r = await rateReserve(env, ['mv-share:' + d + ':' + String(b.a).slice(0, 32), 'mv-share:' + d], [5, 300], 2 * 86400);
  if (r === 1) return json({ error: '이 뮤직비디오는 오늘 더 보낼 수 없어요(하루 5번). 내일 다시 해 주세요' }, 429);
  if (r === 2) return json({ error: '오늘 보낼 수 있는 수를 넘었어요. 내일 다시 해 주세요' }, 429);
  const code = randomHex(16), exp = Date.now() + SHARE_DAYS * 864e5;
  const title = clean(b.title, 40) || '내 사주 뮤직비디오', topic = clean(b.topic, 20);
  const filename = ('만트라_뮤직비디오_' + (topic ? topic + '_' : '') + title).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 80) + '.mp4';
  const up = await env.CLIPS_R2.createMultipartUpload(KEY(code), { httpMetadata: { contentType: 'video/mp4' }, customMetadata: { exp: String(exp), filename, title } });
  await env.GLOSSARY_KV.put(SES(code), JSON.stringify({ uploadId: up.uploadId, mail, tel: tel || '', title, exp }), { expirationTtl: 86400 });
  return json({ ok: true, code, part: MV_PART });
}

async function done(env, b, waitUntil) {
  const code = String(b && b.code || '');
  const s = CODE_RE.test(code) && await env.GLOSSARY_KV.get(SES(code), 'json');
  if (!s) return json({ error: '올리기가 끝났거나 기한이 지났습니다. 처음부터 다시 해 주세요' }, 404);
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
