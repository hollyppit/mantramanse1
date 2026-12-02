/* 내 사주 뮤직비디오 — 만든 파일이 '진짜 MP4' 인지 상자(box) 구조로 확인한다(2026-12-03).
   · 확장자만 .mp4 이고 속은 웹엠(EBML 1A45DFA3)인 파일, 소리가 빠진 파일, H.264 가 아닌 파일을 걸러 낸다.
   · inspectMp4(ArrayBuffer|Uint8Array) → { ok, brand, video:'avc1'…, audio:'mp4a'…, durationSec, fragmented, webm, reason }
     ok = ftyp 있음 + 영상 트랙 H.264(avc1/avc3) + 소리 트랙 AAC(mp4a)
   · 브라우저(window.ReportV2.MusicVideoMp4Check)와 node 테스트(require)가 같은 파일을 쓴다. */
(function (root) {
  'use strict';
  function u8(b) { return b instanceof Uint8Array ? b : new Uint8Array(b.buffer ? b.buffer.slice(b.byteOffset || 0, (b.byteOffset || 0) + b.byteLength) : b); }
  function inspectMp4(input) {
    var b = u8(input), n = b.length, out = { ok: false, brand: '', video: '', audio: '', durationSec: 0, fragmented: false, webm: false, reason: '' };
    var dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    var str = function (o) { return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]); };
    if (n >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) { out.webm = true; out.reason = '웹엠(Matroska) 파일'; return out; }
    if (n < 16 || str(4) !== 'ftyp') { out.reason = 'ftyp 상자가 없음'; return out; }
    out.brand = str(8);
    var CONTAINERS = { moov: 1, trak: 1, mdia: 1, minf: 1, stbl: 1, mvex: 1, edts: 1 };
    var tracks = [], cur = null, mvhd = null;
    (function walk(from, to, depth) {
      var o = from;
      while (o + 8 <= to) {
        var size = dv.getUint32(o), type = str(o + 4), head = 8;
        if (size === 1 && o + 16 <= to) { size = dv.getUint32(o + 8) * 4294967296 + dv.getUint32(o + 12); head = 16; }
        else if (size === 0) size = to - o;
        if (size < head || o + size > to) break;
        var body = o + head;
        if (type === 'moof') out.fragmented = true;
        if (type === 'trak') { cur = { handler: '', entry: '' }; tracks.push(cur); }
        if (type === 'mvhd') { var v = b[body], ts = dv.getUint32(body + (v === 1 ? 20 : 12)), du = v === 1 ? dv.getUint32(body + 24) * 4294967296 + dv.getUint32(body + 28) : dv.getUint32(body + 16); mvhd = { ts: ts, du: du }; }
        if (type === 'hdlr' && cur) cur.handler = str(body + 8);
        if (type === 'stsd' && cur && dv.getUint32(body + 4) > 0) cur.entry = str(body + 8 + 4);
        if (CONTAINERS[type] && depth < 8) walk(body, o + size, depth + 1);
        o += size;
      }
    })(0, n, 0);
    tracks.forEach(function (t) { if (t.handler === 'vide' && !out.video) out.video = t.entry; if (t.handler === 'soun' && !out.audio) out.audio = t.entry; });
    if (mvhd && mvhd.ts) out.durationSec = Math.round(mvhd.du / mvhd.ts * 100) / 100;
    if (!tracks.length) out.reason = 'moov 안에 트랙이 없음';
    else if (!/^avc[13]$/.test(out.video)) out.reason = '영상이 H.264 가 아님(' + (out.video || '없음') + ')';
    else if (out.audio !== 'mp4a') out.reason = '소리가 AAC 가 아님(' + (out.audio || '없음') + ')';
    else out.ok = true;
    return out;
  }
  /* 영상 패널(Kling MP4)을 WebCodecs VideoDecoder 로 직접 풀기 위한 간단한 분해기(2026-12-03, 고화질 매 프레임용).
     일반(조각 아닌) MP4 의 첫 H.264 영상 트랙만 읽는다 → { codec, description(avcC), width, height, duration(초), samples:[{offset,size,pts(µs),dur(µs),key}] } (디코딩 순서)
     조각 MP4·H.264 아닌 영상·깨진 파일이면 null(그럼 <video> 되감기로 대신한다). */
  function demuxAvc(input) {
    var b = u8(input), n = b.length; if (n < 16) return null;
    var dv = new DataView(b.buffer, b.byteOffset, b.byteLength), str = function (o) { return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]); };
    var CONT = { moov: 1, trak: 1, mdia: 1, minf: 1, stbl: 1 }, tracks = [], cur = null, frag = false;
    (function walk(from, to, depth) {
      var o = from;
      while (o + 8 <= to) {
        var size = dv.getUint32(o), type = str(o + 4), head = 8;
        if (size === 1 && o + 16 <= to) { size = dv.getUint32(o + 8) * 4294967296 + dv.getUint32(o + 12); head = 16; } else if (size === 0) size = to - o;
        if (size < head || o + size > to) break;
        var p = o + head, i, cnt;
        if (type === 'moof') frag = true;
        else if (type === 'trak') { cur = {}; tracks.push(cur); }
        else if (cur && type === 'hdlr') cur.handler = str(p + 8);
        else if (cur && type === 'mdhd') cur.ts = dv.getUint32(p + (b[p] === 1 ? 20 : 12));
        else if (cur && type === 'stsd' && dv.getUint32(p + 4) > 0) {
          var e = p + 8, es = dv.getUint32(e); cur.entry = str(e + 4);
          if (/^avc[13]$/.test(cur.entry)) {
            cur.w = dv.getUint16(e + 8 + 24); cur.h = dv.getUint16(e + 8 + 26);
            for (var c = e + 8 + 78; c + 8 <= e + es;) { var cs = dv.getUint32(c); if (cs < 8) break; if (str(c + 4) === 'avcC') { cur.avcC = b.slice(c + 8, c + cs); break; } c += cs; }
          }
        }
        else if (cur && type === 'stts') { cur.stts = []; for (cnt = dv.getUint32(p + 4), i = 0; i < cnt; i++) cur.stts.push([dv.getUint32(p + 8 + i * 8), dv.getUint32(p + 12 + i * 8)]); }
        else if (cur && type === 'ctts') { cur.ctts = []; var v1 = b[p] === 1; for (cnt = dv.getUint32(p + 4), i = 0; i < cnt; i++) cur.ctts.push([dv.getUint32(p + 8 + i * 8), v1 ? dv.getInt32(p + 12 + i * 8) : dv.getUint32(p + 12 + i * 8)]); }
        else if (cur && type === 'stss') { cur.stss = {}; for (cnt = dv.getUint32(p + 4), i = 0; i < cnt; i++) cur.stss[dv.getUint32(p + 8 + i * 4)] = 1; }
        else if (cur && type === 'stsz') { var fixed = dv.getUint32(p + 4); cnt = dv.getUint32(p + 8); cur.sizes = []; for (i = 0; i < cnt; i++) cur.sizes.push(fixed || dv.getUint32(p + 12 + i * 4)); }
        else if (cur && type === 'stsc') { cur.stsc = []; for (cnt = dv.getUint32(p + 4), i = 0; i < cnt; i++) cur.stsc.push([dv.getUint32(p + 8 + i * 12), dv.getUint32(p + 12 + i * 12)]); }
        else if (cur && type === 'stco') { cur.stco = []; for (cnt = dv.getUint32(p + 4), i = 0; i < cnt; i++) cur.stco.push(dv.getUint32(p + 8 + i * 4)); }
        else if (cur && type === 'co64') { cur.stco = []; for (cnt = dv.getUint32(p + 4), i = 0; i < cnt; i++) cur.stco.push(dv.getUint32(p + 8 + i * 8) * 4294967296 + dv.getUint32(p + 12 + i * 8)); }
        if (CONT[type] && depth < 8) walk(p, o + size, depth + 1);
        o += size;
      }
    })(0, n, 0);
    var t = tracks.filter(function (x) { return x.handler === 'vide' && /^avc[13]$/.test(x.entry || ''); })[0];
    if (frag || !t || !t.avcC || t.avcC.length < 4 || !t.ts || !t.sizes || !t.sizes.length || !t.stco || !t.stsc || !t.stts) return null;
    var N = t.sizes.length, samples = [], s = 0, k, j;
    // 위치: 덩어리(chunk)마다 몇 개 샘플이 들어 있는지(stsc)로 펼친다
    for (var ch = 0; ch < t.stco.length && s < N; ch++) {
      var spc = 0; for (k = 0; k < t.stsc.length && t.stsc[k][0] <= ch + 1; k++) spc = t.stsc[k][1];
      for (var off = t.stco[ch], m = 0; m < spc && s < N; m++, s++) { samples.push({ offset: off, size: t.sizes[s] }); off += t.sizes[s]; }
    }
    if (samples.length !== N) return null;
    // 시간: dts(stts) + 표시 차이(ctts, B프레임) → pts. 맨 앞 pts 를 0 으로 맞춘다
    var dts = 0; s = 0; for (k = 0; k < t.stts.length; k++) for (j = 0; j < t.stts[k][0] && s < N; j++, s++) { samples[s].dts = dts; samples[s].dur = t.stts[k][1]; dts += t.stts[k][1]; }
    if (s !== N) return null;
    s = 0; if (t.ctts) for (k = 0; k < t.ctts.length; k++) for (j = 0; j < t.ctts[k][0] && s < N; j++, s++) samples[s].ct = t.ctts[k][1];
    var minP = Infinity; samples.forEach(function (x) { x.pts0 = x.dts + (x.ct || 0); if (x.pts0 < minP) minP = x.pts0; });
    samples.forEach(function (x, i) { x.pts = Math.round((x.pts0 - minP) / t.ts * 1e6); x.dur = Math.round(x.dur / t.ts * 1e6); x.key = t.stss ? !!t.stss[i + 1] : true; delete x.pts0; delete x.ct; delete x.dts; if (x.offset + x.size > n) x.bad = 1; });
    if (samples.some(function (x) { return x.bad; }) || !samples[0].key) return null;
    var hex = function (v) { return ('0' + v.toString(16)).slice(-2); };
    return { codec: 'avc1.' + hex(t.avcC[1]) + hex(t.avcC[2]) + hex(t.avcC[3]), description: t.avcC, width: t.w, height: t.h, duration: dts / t.ts, samples: samples };
  }
  var api = { inspectMp4: inspectMp4, demuxAvc: demuxAvc };
  var R = root.ReportV2 = root.ReportV2 || {}; R.MusicVideoMp4Check = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
