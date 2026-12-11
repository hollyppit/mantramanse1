// 만세력 PDF 서버 제작 작업 API·메일 링크 보내기 검사(네트워크 없음, 2026-12-11): node tests/pdf-job-sim.mjs
import assert from 'node:assert';
import { onRequestPost as job, onRequestGet as jobGet } from '../functions/api/pdf-job.js';
import { onRequestPost as kpdf } from '../functions/api/kakao-pdf.js';
import { onRequestGet as mvGet } from '../functions/api/mv/[code].js';
import { siteGate, gatePassed, tokenFor } from '../functions/_site-gate.js';

const store = new Map(), kv = new Map();
const R2 = {
  async put(k, v, o = {}) { const body = typeof v === 'string' ? v : v; store.set(k, { body, size: body.length ?? body.byteLength, customMetadata: o.customMetadata, uploaded: new Date() }); },
  async get(k) { const o = store.get(k); return o ? { body: o.body, size: o.size, customMetadata: o.customMetadata, async json() { return JSON.parse(o.body); } } : null; },
  async head(k) { const o = store.get(k); return o ? { size: o.size, customMetadata: o.customMetadata } : null; },
  async delete(k) { [].concat(k).forEach(x => store.delete(x)); },
  async list({ prefix }) { return { objects: [...store].filter(([k]) => k.startsWith(prefix)).map(([key, o]) => ({ key, customMetadata: o.customMetadata, uploaded: o.uploaded })) }; },
};
const KV = { async get(k, t) { const v = kv.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { kv.set(k, v); }, async delete(k) { kv.delete(k); } };
const SECRET = 'render-secret-0123456789abcdef';
const env = { ADMIN_PASSWORD: 'pw-test', CLIPS_R2: R2, GLOSSARY_KV: KV, RESEND_API_KEY: 'r', ADMIN_ALERT_EMAIL: 'admin@example.com', SOLAPI_API_KEY: 'k', SOLAPI_API_SECRET: 's', SOLAPI_PFID: 'pf', SOLAPI_SENDER: '0704519', SOLAPI_TEMPLATE_ID: 't', MV_RENDER_URL: 'https://render.example/enqueue', MV_RENDER_SECRET: SECRET, SITE_GATE_PASSWORD: 'door' };
let out = [], queueOk = true;
globalThis.fetch = async (url, opt = {}) => {
  out.push({ url: String(url), headers: opt.headers || {}, body: opt.body ? JSON.parse(opt.body) : null });
  if (String(url).startsWith('https://render.example')) return new Response('{}', { status: queueOk ? 200 : 503 });
  if (String(url).includes('solapi')) return new Response(JSON.stringify({ statusCode: '2000' }), { status: 200 });
  return new Response('{"id":"m1"}', { status: 200 });
};
const req = (path, body, h = {}) => new Request('https://mantrafortune.com' + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...h }, body: body === undefined ? undefined : JSON.stringify(body) });
const post = async (op, body, h, e = env) => { const r = await job({ env: e, request: req('/api/pdf-job?op=' + op, body, h) }); return { status: r.status, body: await r.json() }; };
const admin = { authorization: 'Bearer pw-test' }, worker = { 'x-mv-secret': SECRET };
const startBody = { to: { mail: 'me@example.com' }, name: '홍길동', label: '원국', file: '원국', state: { inp: { year: 1990, month: 5, day: 17, hour: 10, minute: 0, gender: 'M' }, selYear: 2026 }, pick: ['wonguk:0', 'wonguk:1'], off: [] };

// 사이트 잠금: 렌더 열쇠 머리글만 통과(틀리면 그대로 잠김)
assert.strictEqual(await siteGate(req('/', undefined, { 'x-render-key': SECRET }), env), null, '렌더 열쇠면 만세력 화면 열림');
assert.notStrictEqual(await siteGate(req('/', undefined, { 'x-render-key': 'nope' }), env), null, '틀린 열쇠는 잠김');
assert.notStrictEqual(await siteGate(req('/', undefined), env), null, '열쇠 없으면 잠김');
assert.strictEqual(await gatePassed(req('/api/kakao-pdf', {}, { 'x-render-key': SECRET }), env), true);
assert.strictEqual(await gatePassed(req('/api/kakao-pdf', {}, { 'x-render-key': SECRET }), { ...env, MV_RENDER_SECRET: 'short' }), false, '짧은 열쇠는 쓰지 않음');

// 상태
const st = async (h, e = env) => (await jobGet({ env: e, request: req('/api/pdf-job?status=1', undefined, h) })).json();
assert.deepStrictEqual(await st(admin), { server: true });
assert.deepStrictEqual(await st({}), { server: false }, '입장 안 한 사람에게는 꺼짐으로');
assert.deepStrictEqual(await st(admin, { ...env, MV_RENDER_URL: '' }), { server: false });

// 맡기기
assert.strictEqual((await post('start', startBody, {})).status, 401, '입장 안 하면 거절');
const cookie = { cookie: 'mantra_gate=' + await tokenFor('door') };
assert.strictEqual((await post('start', { ...startBody, to: { mail: 'bad' } }, cookie)).status, 400);
assert.strictEqual((await post('start', { ...startBody, pick: [] }, cookie)).status, 400);
assert.strictEqual((await post('start', { ...startBody, state: { inp: { year: 99 } } }, cookie)).status, 400);
out = [];
const s1 = await post('start', startBody, cookie);
assert.strictEqual(s1.status, 200); const code = s1.body.code; assert.match(code, /^[0-9a-f]{32}$/);
const q = out.find(o => o.url.startsWith('https://render.example'));
assert(q && q.body.type === 'pdf' && q.body.code === code && /^[0-9a-f]{32}$/.test(q.body.k) && q.headers['x-mv-secret'] === SECRET, '작업 줄에 type:pdf 로 넣음');
const k = q.body.k;
const state = async () => (await (await jobGet({ env, request: req('/api/pdf-job?code=' + code) })).json());
assert.strictEqual((await state()).state, 'queued');
assert(!JSON.stringify(await state()).includes(k), '상태 조회에 열쇠가 보이지 않음');

// 컨테이너: 작업 받기(열쇠 필요) → 진행 → 보내기(kakao-pdf, 메일 링크) → sent
assert.strictEqual((await post('job', { code, k: 'f'.repeat(32) })).status, 403);
const j = await post('job', { code, k });
assert.strictEqual(j.status, 200); assert.deepStrictEqual(j.body.pick, startBody.pick); assert.strictEqual(j.body.to.mail, 'me@example.com'); assert.strictEqual(j.body.state.inp.year, 1990);
assert.strictEqual((await state()).state, 'run');
assert.strictEqual((await post('progress', { code, k, p: 42 })).status, 200);
assert.strictEqual((await state()).p, 42);
out = [];
const pdf = Buffer.from('%PDF-1.4 test').toString('base64'), rk = { 'x-render-key': SECRET };
const send = async (b, h = rk) => { const r = await kpdf({ env, request: req('/api/kakao-pdf', b, h) }); return { status: r.status, body: await r.json() }; };
const m1 = await send({ mail: 'me@example.com', label: '원국', filename: '만세력_원국.pdf', content: pdf, part: 1, parts: 1, job: code, k });
assert.strictEqual(m1.status, 200, JSON.stringify(m1.body));
const mail = out.find(o => o.url.includes('resend'));
assert(mail && mail.body.to[0] === 'me@example.com' && /\/api\/pdf\/[0-9a-f]{32}/.test(mail.body.html) && /PDF 보기·저장하기/.test(mail.body.html) && !mail.body.attachments, '메일은 첨부 없이 링크');
assert(!out.some(o => o.url.includes('solapi')), '메일로 보낼 때 알림톡은 안 보냄');
assert(store.has(`share-pdf/${m1.body.code}.pdf`), 'PDF 는 보관함에');
const done = await state(); assert.strictEqual(done.state, 'sent'); assert.strictEqual(done.p, 100); assert(done.until);
assert(!store.has(`share-pdf-job/${code}.json`), '작업 내용은 지움');
// 운영 사고(2026-12-11): 늦은 진행 알림이 읽기-쓰기 사이에 끼어 'run 90%' 를 다시 써도 sent 가 유지돼야 한다
{ const raw = JSON.parse(kv.get('pdfjob:' + code)); kv.set('pdfjob:' + code, JSON.stringify({ ...raw, state: 'run', p: 90 })); }
assert.strictEqual((await state()).state, 'sent', '늦은 진행 알림이 덮어도 sent'); assert.strictEqual((await state()).p, 100);
await post('progress', { code, k, p: 95 }); assert.strictEqual((await state()).state, 'sent');
// 끝난 뒤 다시 받으면 sent(다시 만들지 않음), 실패 표시도 덮지 않음
assert.deepStrictEqual((await post('job', { code, k })).body, { ok: true, sent: true });
await post('fail', { code, err: 'x' }, worker); assert.strictEqual((await state()).state, 'sent');

// 잘못된 열쇠로는 sent 표시 안 됨
const s2 = (await post('start', { ...startBody, to: { tel: '010-1234-5678' } }, cookie)).body.code;
const k2 = out.filter(o => o.url.startsWith('https://render.example')).pop().body.k;
out = [];
const a2 = await send({ to: '01012345678', label: '원국', filename: 'a.pdf', content: pdf, part: 1, parts: 1, job: s2, k: 'f'.repeat(32) });
assert.strictEqual(a2.status, 200); assert(out.some(o => o.url.includes('solapi')), '알림톡 발송');
assert.notStrictEqual((await (await jobGet({ env, request: req('/api/pdf-job?code=' + s2) })).json()).state, 'sent', '열쇠가 틀리면 작업 표시는 그대로');
// 실패: Worker 만, 관리자 메일
assert.strictEqual((await post('fail', { code: s2, err: 'boom' }, {})).status, 403);
out = [];
assert.strictEqual((await post('fail', { code: s2, err: 'boom' }, worker)).status, 200);
assert.strictEqual((await (await jobGet({ env, request: req('/api/pdf-job?code=' + s2) })).json()).state, 'failed');
assert(out.some(o => o.url.includes('resend') && o.body.to.includes('admin@example.com')), '관리자에게 알림');
// Worker 재시도 표시
const s3 = (await post('start', startBody, cookie)).body.code;
await post('progress', { code: s3, retry: 2 }, worker);
assert.strictEqual((await (await jobGet({ env, request: req('/api/pdf-job?code=' + s3) })).json()).retry, 2);
// 취소
assert.strictEqual((await post('abort', { code: s3 }, cookie)).status, 200);
assert.strictEqual((await (await jobGet({ env, request: req('/api/pdf-job?code=' + s3) })).json()).state, 'cancelled');
assert(!store.has(`share-pdf-job/${s3}.json`));
// 작업 줄이 내려가 있으면 503, 흔적을 남기지 않음
queueOk = false; const before = kv.size;
assert.strictEqual((await post('start', startBody, cookie)).status, 503);
assert.strictEqual(kv.size, before, '작업 표시를 남기지 않음'); queueOk = true;
// 메일 링크: 주소 확인
assert.strictEqual((await send({ mail: 'nope', filename: 'a.pdf', content: pdf })).status, 400);
assert.strictEqual((await send({ mail: 'me@example.com', filename: 'a.pdf', content: pdf }, {})).status, 401, '입장 안 하면 거절');
// 알림톡은 '파일 전달 안내'(SOLAPI_TPL_FILE)가 있으면 그것으로, 버튼 /api/mv/<코드> 는 PDF 쪽으로 넘긴다
out = [];
const envF = { ...env, SOLAPI_TPL_FILE: 'tplfile' };
const f1 = await kpdf({ env: envF, request: req('/api/kakao-pdf', { to: '01012345678', label: '원국 · 용신', filename: 'a.pdf', content: pdf, part: 1, parts: 1 }, rk) });
const fc = (await f1.json()).code, sm = out.find(o => o.url.includes('solapi'));
assert.strictEqual(sm.body.message.kakaoOptions.templateId, 'tplfile');
assert.strictEqual(sm.body.message.kakaoOptions.variables['#{파일}'], '만세력 PDF 「원국 · 용신」');
assert(sm.body.message.kakaoOptions.variables['#{만료일}'] && sm.body.message.kakaoOptions.variables['#{코드}'] === fc);
const mv = await mvGet({ env, params: { code: fc }, request: new Request('https://mantrafortune.com/api/mv/' + fc) });
assert.strictEqual(mv.status, 302); assert.strictEqual(mv.headers.get('location'), '/api/pdf/' + fc);
assert.strictEqual((await mvGet({ env, params: { code: '9'.repeat(32) }, request: new Request('https://mantrafortune.com/api/mv/' + '9'.repeat(32)) })).status, 404, '없는 코드는 그대로 404');
console.log('pdf-job-sim 통과');
