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
  async get(k, opt) { const o = store.get(k); if (!o) return null; const r = opt && opt.range, b = r ? o.body.subarray(r.offset, r.offset + r.length) : o.body; return { body: b, size: o.size, customMetadata: o.customMetadata, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; },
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
assert.deepStrictEqual(await (await onRequestGet({ env, request: new Request('https://x/api/mv-share?status=1') })).json(), { mail: true, tel: true });
assert.deepStrictEqual(await (await onRequestGet({ env: { ...env, SOLAPI_TPL_FILE: '' }, request: new Request('https://x/api/mv-share?status=1') })).json(), { mail: true, tel: false });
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
console.log('mv-share-sim 통과');
