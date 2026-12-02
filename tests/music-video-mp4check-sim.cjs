// 뮤직비디오 MP4 확인기(report/v2/music-video-mp4check.js) — 진짜 MP4(H.264+AAC)만 통과, 속은 웹엠인 .mp4·소리 없는 파일·HEVC/오푸스는 막는지
// 실행: node tests/music-video-mp4check-sim.cjs
const assert = require('assert/strict'), fs = require('fs');
const { inspectMp4 } = require('../report/v2/music-video-mp4check.js');

const box = (type, ...kids) => { const body = Buffer.concat(kids), h = Buffer.alloc(8); h.writeUInt32BE(8 + body.length); h.write(type, 4); return Buffer.concat([h, body]); };
const full = (type, payload) => box(type, Buffer.from([0, 0, 0, 0]), payload);
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
const mvhd = (ts, du) => full('mvhd', Buffer.concat([u32(0), u32(0), u32(ts), u32(du), Buffer.alloc(80)]));
const hdlr = h => full('hdlr', Buffer.concat([u32(0), Buffer.from(h), Buffer.alloc(12), Buffer.from('x\0')]));
const stsd = entry => full('stsd', Buffer.concat([u32(1), box(entry, Buffer.alloc(16))]));
const trak = (h, entry) => box('trak', box('mdia', hdlr(h), box('minf', box('stbl', stsd(entry)))));
const mp4 = (...traks) => Buffer.concat([ftyp, box('moov', mvhd(1000, 180000), ...traks), box('mdat', Buffer.alloc(32))]);

// 1) 진짜 MP4
let r = inspectMp4(mp4(trak('vide', 'avc1'), trak('soun', 'mp4a')));
assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.video, 'avc1'); assert.equal(r.audio, 'mp4a'); assert.equal(r.durationSec, 180); assert.equal(r.brand, 'isom');
// ArrayBuffer·Uint8Array 둘 다
const ab = mp4(trak('vide', 'avc1'), trak('soun', 'mp4a')); assert.equal(inspectMp4(new Uint8Array(ab)).ok, true); assert.equal(inspectMp4(ab.buffer.slice(ab.byteOffset, ab.byteOffset + ab.length)).ok, true);
// 2) 속은 웹엠(EBML)
r = inspectMp4(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 1, 0, 0, 0, 0, 0, 0, 0]));
assert.equal(r.ok, false); assert.equal(r.webm, true);
// 3) 소리 없음 / 오푸스 / HEVC / 트랙 없음 / 쓰레기
assert.match(inspectMp4(mp4(trak('vide', 'avc1'))).reason, /AAC/);
assert.match(inspectMp4(mp4(trak('vide', 'avc1'), trak('soun', 'Opus'))).reason, /AAC/);
assert.match(inspectMp4(mp4(trak('vide', 'hvc1'), trak('soun', 'mp4a'))).reason, /H\.264/);
assert.equal(inspectMp4(Buffer.concat([ftyp, box('moov', mvhd(1000, 1))])).ok, false);
assert.equal(inspectMp4(Buffer.from('not a video at all, definitely')).ok, false);
assert.equal(inspectMp4(Buffer.alloc(3)).ok, false);
// 4) 조각 MP4(MediaRecorder 가 만드는 moof) 표시
r = inspectMp4(Buffer.concat([mp4(trak('vide', 'avc1'), trak('soun', 'mp4a')), box('moof', box('mfhd', Buffer.alloc(8)))]));
assert.equal(r.ok, true); assert.equal(r.fragmented, true);
// 5) 브라우저 테스트가 남긴 실제 파일이 있으면 그것도
for (const f of ['output/music-video-export/foreground.mp4', 'output/music-video-export/background.mp4']) if (fs.existsSync(f)) { const x = inspectMp4(fs.readFileSync(f)); assert.equal(x.ok, true, f + ' ' + JSON.stringify(x)); console.log(' ', f, JSON.stringify(x)); }
console.log('OK music-video-mp4check-sim');
