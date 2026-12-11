// 만세력 PDF 를 휴대폰 번호로 카카오 알림톡 발송(상담자용). 2026-11-27
// 보낼 수 있는 사람: 사이트 입장 비밀번호로 들어온 브라우저(쿠키) 또는 관리자 — /api/mail-pdf 와 같다(누구나 보내면 문자 요금·스팸에 쓰인다).
// POST /api/kakao-pdf  { to: 휴대폰 번호, name?: 받는 분 이름, label?: 내용(탭 이름), filename, content: PDF base64 }
//   → PDF 를 R2 'share-pdf/<코드>.pdf' 에 7일 보관 → 알림톡 버튼 링크 https://<사이트>/api/pdf/<코드>
//   나눠 보내기(2026-12-10): 화면이 큰 PDF 를 여러 개로 나누면 { part, parts, code } 를 붙여 차례로 보낸다.
//   1번 조각 응답의 code 를 다음 조각에 붙이고, 마지막 조각을 받을 때만 알림톡 1건을 보낸다 → 'share-pdf/<코드>-<번호>.pdf', 링크는 조각 목록 쪽
//   몇 개가 될지 모른 채 다 만든 조각부터 보내기(2026-12-10 아이폰 메모리): { part, more: true, code } — 마지막 조각만 { part, parts: part }
//   메일로 링크 받기(2026-12-11 사용자 요청 "만세력 pdf도 링크로"): to 대신 mail 을 주면 같은 보관함에 두고 알림톡 대신 메일로 링크를 보낸다(첨부 없음).
//   서버 제작 작업(job, /api/pdf-job): { job, k } 를 붙이면 마지막 조각 뒤 그 작업을 '보냄'으로 표시한다.
// GET /api/kakao-pdf?status=1 → 설정 상태(빠진 Secret 이름만, 값은 보이지 않음)
import { json, isAdmin } from '../_lib.js';
import { PDF_B64_MAX, mailReady, mailFileLink } from '../_mail.js';
import { markPdfJobSent } from './pdf-job.js';
import { gatePassed } from '../_site-gate.js';
import { rateAdd } from '../_rate.js';
import { solapiReady, solapiMissing, normPhone, randomHex, sendAlimtalk, SHARE_DAYS } from '../_solapi.js';

const DAY_MAX = 200;
const MAX_PARTS = 10;   // 한 번에 나눠 보낼 수 있는 PDF 조각 수   // 하루 발송 상한(전체). 실수·악용으로 요금이 쌓이지 않게
const allowed = async (request, env) => isAdmin(request, env) || await gatePassed(request, env);
const MAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>#{}]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export async function onRequestGet({ request, env }) {
  if (!await allowed(request, env)) return json({ error: 'site locked' }, 401);
  return json({ ready: solapiReady(env) && !!env.CLIPS_R2, missing: [...solapiMissing(env), ...(env.CLIPS_R2 ? [] : ['CLIPS_R2'])] });
}

// 기한이 지난 공유 PDF 를 조금씩 지운다(링크를 아무도 안 열어도 쌓이지 않게)
async function sweep(env) {
  try {
    const p = await env.CLIPS_R2.list({ prefix: 'share-pdf/', limit: 100, include: ['customMetadata'] });
    const now = Date.now(), old = p.objects.filter(o => +(o.customMetadata && o.customMetadata.exp) < now || (!o.customMetadata && o.uploaded && now - new Date(o.uploaded).getTime() > SHARE_DAYS * 864e5)).map(o => o.key);
    if (old.length) await env.CLIPS_R2.delete(old);
  } catch { /* 정리는 다음 발송 때 다시 */ }
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!await allowed(request, env)) return json({ error: '사이트 입장 비밀번호 확인이 필요합니다. 주소 끝에 /__gate 를 붙여 다시 들어온 뒤 보내 주세요' }, 401);
  if (!env.CLIPS_R2) return json({ error: 'R2(CLIPS_R2)가 연결되어 있지 않아 PDF 를 보관할 수 없습니다' }, 503);
  const tooBig = () => json({ error: 'PDF 가 너무 큽니다. 섹션을 나눠 보내 주세요' }, 413);
  if (+request.headers.get('content-length') > PDF_B64_MAX + 4096) return tooBig();
  let b; try { b = await request.json(); } catch { return json({ error: '요청 형식이 올바르지 않습니다' }, 400); }
  const mail = typeof (b && b.mail) === 'string' ? b.mail.trim() : '';
  const to = mail ? '' : normPhone(b && b.to);
  if (mail) { if (!MAIL_RE.test(mail)) return json({ error: '메일 주소를 확인해 주세요' }, 400); if (!mailReady(env)) return json({ error: '메일 설정(RESEND_API_KEY)이 비어 있습니다' }, 503); }
  else {
    if (!to) return json({ error: '휴대폰 번호를 확인해 주세요(010으로 시작하는 번호)' }, 400);
    if (!solapiReady(env)) return json({ error: '솔라피 설정이 비어 있습니다: ' + solapiMissing(env).join(', ') }, 503);
  }
  const content = typeof b.content === 'string' ? b.content : '';
  if (content.length > PDF_B64_MAX) return tooBig();
  if (!content.startsWith('JVBERi0') || !/^[A-Za-z0-9+/]+={0,2}$/.test(content)) return json({ error: 'PDF 파일만 보낼 수 있습니다' }, 400);
  const more = b.more === true, part = parseInt(b.part, 10) || 1;
  const parts = more ? 0 : Math.min(MAX_PARTS, Math.max(1, parseInt(b.parts, 10) || 1));   // 0 = 아직 몇 개인지 모름
  if (part < 1 || (more ? part >= MAX_PARTS : part > parts)) return json({ error: '요청 형식이 올바르지 않습니다' }, 400);
  const last = !more && part === parts;
  if (last) {
    const n = await rateAdd(env, (mail ? 'mail-pdf-link:' : 'kakao-pdf:') + new Date().toISOString().slice(0, 10), 1, 2 * 86400);
    if (n != null && n > DAY_MAX) return json({ error: `오늘 보낼 수 있는 ${mail ? '메일' : '알림톡'} 수(${DAY_MAX}건)를 넘었습니다` }, 429);
  }

  const filename = (String(b.filename || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/\.pdf$/i, '').slice(0, 80) || '만세력') + '.pdf';
  let code = randomHex(16), exp = Date.now() + SHARE_DAYS * 864e5;
  if (part > 1) {   // 앞 조각과 같은 묶음이어야 한다(코드 형식·1번 조각이 있는지). 기한은 1번과 같게
    code = String(b.code || '');
    const head = /^[0-9a-f]{32}$/.test(code) && await env.CLIPS_R2.head(`share-pdf/${code}-1.pdf`);
    const hp = head && head.customMetadata && head.customMetadata.parts;
    if (!head || !(hp === 'open' || (!more && +hp === parts))) return json({ error: '앞부분 PDF 를 찾지 못했습니다. 처음부터 다시 보내 주세요' }, 400);
    exp = +head.customMetadata.exp || exp;
  }
  const multi = more || parts > 1, keyOf = i => multi ? `share-pdf/${code}-${i}.pdf` : `share-pdf/${code}.pdf`;
  const key = keyOf(part);
  const bin = atob(content), bytes = new Uint8Array(bin.length);   // Uint8Array.from(…, 함수)는 몇 MB 에서 CPU 를 많이 쓴다
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  await env.CLIPS_R2.put(key, bytes, { httpMetadata: { contentType: 'application/pdf' }, customMetadata: { exp: String(exp), filename, ...(multi ? { parts: more ? 'open' : String(parts) } : {}) } });
  if (!last) return json({ ok: true, code, part });
  const until = new Date(exp).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
  if (mail) {
    const ok = await mailFileLink(env, mail, { what: '만세력 PDF', name: clean(b.label, 40) || '만세력', link: `https://mantrafortune.com/api/pdf/${code}`, until, button: 'PDF 보기·저장하기' });
    if (!ok) { try { await env.CLIPS_R2.delete(Array.from({ length: parts }, (_, i) => keyOf(i + 1))); } catch { } return json({ error: '메일을 보내지 못했습니다. 잠시 뒤 다시 보내 주세요' }, 502); }
  } else {
    // 2026-12-11: 검수 통과한 '파일 전달 안내'(SOLAPI_TPL_FILE, 뮤직비디오와 같은 템플릿 — 버튼 /api/mv/<코드> → PDF 쪽으로 넘김)가 있으면 그것으로, 없으면 예전 만세력 PDF 템플릿
    const r = env.SOLAPI_TPL_FILE
      ? await sendAlimtalk(env, to, { '#{이름}': clean(b.name, 20) || '고객', '#{파일}': clean('만세력 PDF 「' + (clean(b.label, 30) || '만세력') + '」', 40), '#{만료일}': until, '#{코드}': code }, env.SOLAPI_TPL_FILE)
      : await sendAlimtalk(env, to, { '#{이름}': clean(b.name, 20) || '고객', '#{내용}': clean(b.label, 40) || '만세력', '#{기한}': until, '#{코드}': code });
    if (!r.ok) {
      try { await env.CLIPS_R2.delete(Array.from({ length: parts }, (_, i) => keyOf(i + 1))); } catch { }
      return json({ error: `알림톡 발송에 실패했습니다(${r.code}${r.message ? ': ' + r.message : ''}). 솔라피 콘솔의 발송 내역·템플릿 변수를 확인해 주세요` }, 502);
    }
  }
  if (b.job) { try { await markPdfJobSent(env, String(b.job), String(b.k || ''), until); } catch { } }
  if (waitUntil) waitUntil(sweep(env)); else await sweep(env);
  return json({ ok: true, until, code });
}
