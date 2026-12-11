// 뮤직비디오 링크로 받기 서버(2026-12-10, 네트워크 없음): node tests/mv-share-sim.mjs
import assert from 'node:assert';
import { onRequestPost, onRequestPut, onRequestGet } from '../functions/api/mv-share.js';
import { onRequestGet as view } from '../functions/api/mv/[code].js';
import { audioUrl } from '../functions/api/music-video.js';

const store = new Map(), uploads = new Map(), kv = new Map();
const R2 = {
  async createMultipartUpload(key, o) { const id = 'u' + uploads.size; uploads.set(id, { key, o, parts: {} }); return { uploadId: id }; },
  resumeMultipartUpload(key, id) { const u = uploads.get(id); return {
    async uploadPart(n, body) { u.parts[n] = new Uint8Array(body); return { etag: 'e' + n }; },
    async complete(list) { list.forEach(p => { if (!u.parts[p.partNumber] || p.etag !== 'e' + p.partNumber) throw new Error('bad'); }); const all = Buffer.concat(list.map(p => u.parts[p.partNumber])); store.set(key, { body: all, size: all.length, customMetadata: u.o.customMetadata }); },
    async abort() { uploads.delete(id); } }; },
  async head(k) { const o = store.get(k); return o ? { size: o.size, customMetadata: o.customMetadata } : null; },
  async put(k, v, o) { const b = Buffer.from(v); store.set(k, { body: b, size: b.length, customMetadata: (o && o.customMetadata) || {} }); },
  async get(k, opt) { const o = store.get(k); if (!o) return null; const r = opt && opt.range, b = r ? o.body.subarray(r.offset, r.offset + r.length) : o.body; return { body: b, size: o.size, customMetadata: o.customMetadata, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b.toString()) }; },
  async delete(k) { [].concat(k).forEach(x => store.delete(x)); },
  async list() { return { objects: [] }; },
};
const KV = { async get(k, t) { const v = kv.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { kv.set(k, v); }, async delete(k) { kv.delete(k); } };
const env = { ADMIN_PASSWORD: 'pw-test', CLIPS_R2: R2, GLOSSARY_KV: KV, RESEND_API_KEY: 'r', SOLAPI_API_KEY: 'k', SOLAPI_API_SECRET: 's', SOLAPI_PFID: 'pf', SOLAPI_SENDER: '0704519', SOLAPI_TPL_FILE: 'tplfile' };
let sent = [];
globalThis.fetch = async (url, opt) => { sent.push({ url: String(url), body: JSON.parse(opt.body) }); return new Response(JSON.stringify({ statusCode: '2000', id: 'm' }), { status: 200 }); };
const post = async (op, b, e = env) => { const r = await onRequestPost({ env: e, request: new Request('https://x/api/mv-share?op=' + op, { method: 'POST', body: JSON.stringify(b) }) }); return { status: r.status, body: await r.json() }; };
const put = async (code, n, bytes) => { const r = await onRequestPut({ env, request: new Request(`https://x/api/mv-share?code=${code}&n=${n}`, { method: 'PUT', body: bytes, headers: { 'content-length': String(bytes.length) } }) }); return { status: r.status, body: await r.json() }; };
const k = 'ab'.repeat(32), q = new URL('https://x' + await audioUrl(env, k)).searchParams, tok = { a: k, e: q.get('e'), t: q.get('t') };

// 상태
assert.deepStrictEqual(await (await onRequestGet({ env, request: new Request('https://x/api/mv-share?status=1') })).json(), { mail: true, tel: true, server: false });
assert.deepStrictEqual(await (await onRequestGet({ env: { ...env, SOLAPI_TPL_FILE: '' }, request: new Request('https://x/api/mv-share?status=1') })).json(), { mail: true, tel: false, server: false });
// 열쇠·받는 곳 확인
assert.strictEqual((await post('start', { ...tok, t: '0'.repeat(32), to: { mail: 'a@b.com' } })).status, 403);
assert.strictEqual((await post('start', { ...tok, to: {} })).status, 400);
assert.strictEqual((await post('start', { ...tok, to: { mail: 'nope' } })).status, 400);
assert.strictEqual((await post('start', { ...tok, to: { tel: '010-1234-5678' } }, { ...env, SOLAPI_TPL_FILE: '' })).status, 503, '템플릿 없으면 알림톡 안 됨');

// 메일: 조각 2개(1번은 마지막에), 묶기, 링크 메일
const mp4 = Buffer.alloc(9 * 1024 * 1024 + 123, 7); mp4.write('\0\0\0\x1cftypisom', 0, 'latin1');
let s = await post('start', { ...tok, to: { mail: 'me@example.com' }, title: '나의 노래', topic: '종합풀이' });
assert.strictEqual(s.status, 200); const code = s.body.code, P = s.body.part; assert.match(code, /^[0-9a-f]{32}$/); assert.strictEqual(P, 8 * 1024 * 1024);
assert.strictEqual((await put(code, 2, mp4.subarray(P))).status, 200);
assert.strictEqual((await put(code, 1, mp4.subarray(0, P))).status, 200);
assert.strictEqual((await put(code, 51, mp4.subarray(0, 10))).status, 400);
assert.strictEqual((await put('f'.repeat(32), 1, mp4.subarray(0, 10))).status, 404);
assert.strictEqual((await post('done', { code, parts: [{ n: 2, etag: 'e2' }] })).status, 400, '1번부터 차례로');
sent = [];
let d = await post('done', { code, parts: [{ n: 1, etag: 'e1' }, { n: 2, etag: 'e2' }] });
assert.strictEqual(d.status, 200, JSON.stringify(d.body)); assert.ok(d.body.until);
assert.strictEqual(sent.length, 1); assert.match(sent[0].url, /resend/); assert.deepStrictEqual(sent[0].body.to, ['me@example.com']);
assert.ok(sent[0].body.html.includes('https://mantrafortune.com/api/mv/' + code)); assert.ok(!sent[0].body.attachments, '첨부 없이 링크만');
assert.strictEqual(store.get(`share-mv/${code}.mp4`).size, mp4.length);
assert.strictEqual((await post('done', { code, parts: [{ n: 1, etag: 'e1' }] })).status, 404, '두 번 묶지 않음');

// 보기 쪽·영상(Range)
let v = await view({ params: { code }, env, request: new Request('https://x/api/mv/' + code) });
assert.strictEqual(v.status, 200); const html = await v.text(); assert.ok(html.includes(`/api/mv/${code}.mp4`)); assert.ok(html.includes('나의 노래'));
v = await view({ params: { code: code + '.mp4' }, env, request: new Request('https://x/api/mv/' + code + '.mp4', { headers: { range: 'bytes=0-99' } }) });
assert.strictEqual(v.status, 206); assert.strictEqual(v.headers.get('content-range'), `bytes 0-99/${mp4.length}`); assert.strictEqual((await v.arrayBuffer()).byteLength, 100);
v = await view({ params: { code: code + '.mp4' }, env, request: new Request('https://x/api/mv/' + code + '.mp4?dl=1') });
assert.strictEqual(v.status, 200); assert.match(v.headers.get('content-disposition'), /attachment/);
assert.strictEqual((await view({ params: { code: 'f'.repeat(32) }, env, request: new Request('https://x/') })).status, 404);
store.get(`share-mv/${code}.mp4`).customMetadata.exp = String(Date.now() - 1);
assert.strictEqual((await view({ params: { code }, env, request: new Request('https://x/') })).status, 410, '기한 지남');

// 알림톡: 작은 영상 1조각, 템플릿 변수
s = await post('start', { ...tok, to: { tel: '010-1234-5678' }, title: '두 번째' });
const small = Buffer.from('\0\0\0\x1cftypisom-small-video', 'latin1');
assert.strictEqual((await put(s.body.code, 1, small)).status, 200);
sent = []; d = await post('done', { code: s.body.code, parts: [{ n: 1, etag: 'e1' }] });
assert.strictEqual(d.status, 200); assert.strictEqual(sent.length, 1); assert.match(sent[0].url, /solapi/);
const ko = sent[0].body.message.kakaoOptions; assert.strictEqual(ko.templateId, 'tplfile'); assert.strictEqual(sent[0].body.message.to, '01012345678');
assert.deepStrictEqual(Object.keys(ko.variables).sort(), ['#{만료일}', '#{이름}', '#{코드}', '#{파일}'].sort()); assert.strictEqual(ko.variables['#{코드}'], s.body.code);

// MP4 아닌 파일은 지우고 거절, 그만두기
s = await post('start', { ...tok, to: { mail: 'me@example.com' } });
await put(s.body.code, 1, Buffer.from('not a video at all'));
assert.strictEqual((await post('done', { code: s.body.code, parts: [{ n: 1, etag: 'e1' }] })).status, 400); assert.ok(!store.has(`share-mv/${s.body.code}.mp4`));
s = await post('start', { ...tok, to: { mail: 'me@example.com' } });
assert.strictEqual((await post('abort', { code: s.body.code })).status, 200); assert.strictEqual((await put(s.body.code, 1, small)).status, 404);

// ── 서버 제작(2026-12-11): start(server) → Worker 작업 줄 → 컨테이너 job/progress/PUT/done(열쇠 k) → 상태 조회
const senv = { ...env, MV_RENDER_URL: 'https://render.example/enqueue', MV_RENDER_SECRET: 'sec-test', ADMIN_ALERT_EMAIL: 'admin@example.com' };
const k2 = 'cd'.repeat(32), q2 = new URL('https://x' + await audioUrl(env, k2)).searchParams, tok2 = { a: k2, e: q2.get('e'), t: q2.get('t') };
const job = { song: { title: '서버 곡', sections: [{ durationMs: 1000 }] }, panels: { a: 'https://img/1.webp' }, audio: '/api/music-video?audio=1&a=' + k2 };
const get = async (qs, e = senv) => { const r = await onRequestGet({ env: e, request: new Request('https://x/api/mv-share?' + qs) }); return { status: r.status, body: await r.json() }; };
assert.deepStrictEqual((await get('status=1')).body, { mail: true, tel: true, server: true });
assert.strictEqual((await post('start', { ...tok2, to: { mail: 'me@example.com' }, server: true, job })).status, 503, '서버 제작 설정 없으면 거절');
assert.strictEqual((await post('start', { ...tok2, to: { mail: 'me@example.com' }, server: true, job: { ...job, audio: 'https://evil/x.mp3' } }, senv)).status, 400, '노래 주소는 우리 것만');
sent = [];
s = await post('start', { ...tok2, to: { tel: '01012345678' }, title: '서버 곡', server: true, job }, senv);
assert.strictEqual(s.status, 200, JSON.stringify(s.body)); assert.strictEqual(s.body.server, true);
const sc = s.body.code, enq = sent.find(x => x.url === 'https://render.example/enqueue'); assert.ok(enq, '작업 줄에 넣음'); assert.strictEqual(enq.body.code, sc);
const sk = enq.body.k; assert.match(sk, /^[0-9a-f]{32}$/);
assert.strictEqual((await get('code=' + sc)).body.state, 'queued');
const spost = (op, b, hdr) => onRequestPost({ env: senv, request: new Request('https://x/api/mv-share?op=' + op, { method: 'POST', body: JSON.stringify(b), headers: hdr || {} }) }).then(async r => ({ status: r.status, body: await r.json() }));
assert.strictEqual((await spost('job', { code: sc, k: 'f'.repeat(32) })).status, 403, '열쇠 틀리면 곡 정보 안 줌');
let jb = await spost('job', { code: sc, k: sk }); assert.strictEqual(jb.status, 200); assert.strictEqual(jb.body.song.title, '서버 곡'); assert.strictEqual(jb.body.audio, job.audio); assert.strictEqual(jb.body.part, 8 * 1024 * 1024);
assert.strictEqual((await get('code=' + sc)).body.state, 'run');
assert.strictEqual((await spost('progress', { code: sc, k: sk, p: 40 })).status, 200); assert.strictEqual((await get('code=' + sc)).body.p, 40);
assert.strictEqual((await spost('progress', { code: sc, k: 'f'.repeat(32), p: 90 })).status, 403);
assert.strictEqual((await put(sc, 1, small)).status, 200);
assert.strictEqual((await spost('done', { code: sc, parts: [{ n: 1, etag: 'e1' }] })).status, 403, '서버 작업은 열쇠 있어야 묶음');
sent = []; d = await spost('done', { code: sc, k: sk, parts: [{ n: 1, etag: 'e1' }] });
assert.strictEqual(d.status, 200, JSON.stringify(d.body)); assert.match(sent[0].url, /solapi/);
let st = (await get('code=' + sc)).body; assert.strictEqual(st.state, 'sent'); assert.strictEqual(st.p, 100); assert.ok(st.until);
assert.ok(!store.has(`share-mv-job/${sc}.json`), '곡 정보 파일은 지움');
// 늦게 도착한 진행 알림이 읽기-쓰기 사이에 끼어 'run' 을 다시 써도 sent 유지(2026-12-11 만세력 PDF 운영 사고와 같은 경우)
{ const raw = JSON.parse(kv.get('mvjob:' + sc)); kv.set('mvjob:' + sc, JSON.stringify({ ...raw, state: 'run', p: 88 })); }
st = (await get('code=' + sc)).body; assert.strictEqual(st.state, 'sent', '늦은 진행 알림이 덮어도 sent'); assert.strictEqual(st.p, 100);
assert.deepStrictEqual((await spost('job', { code: sc, k: sk })).body, { ok: true, sent: true }, '다시 맡겨도 다시 만들지 않음');
// 실패: Worker 만 알릴 수 있고, 관리자 메일·조각 버림·상태 failed
s = await post('start', { ...tok2, to: { mail: 'me@example.com' }, server: true, job }, senv);
const fc = s.body.code;
assert.strictEqual((await spost('fail', { code: fc, err: 'x' })).status, 403, '비밀 없으면 실패 처리 못 함');
sent = []; assert.strictEqual((await spost('fail', { code: fc, err: 'render: timeout' }, { 'x-mv-secret': 'sec-test' })).status, 200);
assert.strictEqual((await get('code=' + fc)).body.state, 'failed'); assert.ok(sent.some(x => /resend/.test(x.url) && x.body.to[0] === 'admin@example.com'), '관리자에게 알림');
assert.strictEqual((await put(fc, 1, small)).status, 404, '실패하면 올리기 닫힘');
// 그만두기
s = await post('start', { ...tok2, to: { mail: 'me@example.com' }, server: true, job }, senv);
await spost('abort', { code: s.body.code }); assert.strictEqual((await get('code=' + s.body.code)).body.state, 'cancelled');
assert.deepStrictEqual((await spost('job', { code: s.body.code, k: 'a'.repeat(32) })).body, { ok: true, sent: true }, '취소된 작업은 만들지 않음');
// 작업 줄이 받지 않으면 바로 알려 주고 정리
const realFetch = globalThis.fetch; globalThis.fetch = async (url, opt) => String(url).includes('render.example') ? new Response('down', { status: 500 }) : realFetch(url, opt);
s = await post('start', { ...tok2, to: { mail: 'me@example.com' }, server: true, job }, senv); globalThis.fetch = realFetch;
assert.strictEqual(s.status, 503);
console.log('mv-share-sim 통과');
