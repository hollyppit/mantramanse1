/* 내 사주 뮤직비디오 → SNS 업로드용 MP4(세로 9:16, 1080×1920, 30fps, H.264 + AAC) — 브라우저 안에서 만든다(서버 비용 없음)
   · 화면: 플레이어와 같은 패널(그림 또는 Kling 영상) + 천천히 확대(켄 번스) + 구간 바뀔 때 1초 겹쳐 넘기기 + SNS 안전 영역 배치(위쪽 띠에 색 상자 제목, 아래쪽 안전 경계 위에 글자 상자 가사, 오른쪽 버튼 자리 비움) + 만트라 포춘 표시.
   · 방법 ①(빠름): WebCodecs(VideoEncoder·AudioEncoder) + mp4-muxer — 실제 재생보다 빠르게 프레임을 하나씩 그려 인코딩한다.
     방법 ②(대신): ①이 안 되는 브라우저(일부 사파리 등)는 MediaRecorder 로 MP4 를 실시간 녹화한다(곡 길이만큼 걸림, 화면을 켜 둬야 함).
     둘 다 안 되면 지원하지 않는다고 알린다(웹엠 등 다른 형식은 만들지 않는다 — SNS 업로드용 MP4 로 통일).
     2026-12-03: ①은 타이머·requestAnimationFrame 을 쓰지 않아(MessageChannel·dequeue 이벤트) 탭이 뒤로 가도 같은 속도로 끝난다. 다 만든 파일은
     music-video-mp4check.js 로 상자 구조를 확인해 진짜 MP4(H.264 avc1 + AAC mp4a)일 때만 내준다(속은 웹엠인 .mp4 차단).
   · 뮤직비디오 플레이어(music-video.js)가 곡을 끝까지 본 뒤 “MP4로 저장” 을 누르면 이 파일과 vendor/mp4-muxer 를 그때 불러온다.
   R.MusicVideoExport.make({ song, panels, audio, onProgress(0~1, 문구), signal:{cancel} }) → Promise<File>  */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var W = 1080, H = 1920, FPS = 30;
  /* 고화질(사용자 요청 2026-12-03 '다운로드는 고화질로'): 1080×1920·30fps, H.264 High 프로파일 우선, 영상 목표 10Mbps(VBR, 유튜브 1080p 권장 8Mbps 이상)·화질 우선 인코딩, 소리 AAC 192kbps.
     영상 패널(Kling)도 매 프레임 새로 그린다. 실제 평균은 장면이 단순하면 더 낮게 나온다(VBR). */
  var VBPS = 10000000, ABPS = 192000;
  var VBPS_LINK = 6000000;   // 링크로 받기: 휴대폰 데이터로 올리므로 조금 낮춘다(3분 ≈ 140MB, 화면에서는 차이가 거의 없다)
  var EL_BG = { 목: ['#17352a', '#3f7a52'], 화: ['#3a1416', '#a4462f'], 토: ['#33280f', '#9a7a3a'], 금: ['#25272c', '#8c929c'], 수: ['#0d1a2e', '#2f5d8c'] };
  var BRAND = '만트라 포춘';
  /* SNS 안전 영역(2026-11-21, 쇼츠·릴스·틱톡 공통): 위 260px 은 앱 머리줄, 아래 480px 은 설명·이름·음악 표시, 오른쪽 130px 은 좋아요·댓글 버튼이 덮는다.
     글자는 모두 이 안쪽에 둔다 — 제목은 위쪽 안전 띠에 색 상자, 가사는 아래쪽 안전 경계 위에 글자 상자(쇼츠 자막 스타일). 그림은 화면 전체를 채운다. */
  var SAFE = { top: 260, bottom: 1440, left: 90, right: 950 }, ACCENT = { 목: '#2f9e5f', 화: '#d64535', 토: '#c9922a', 금: '#5e6d82', 수: '#2f6fd6' };

  function fastOk() { return !!(root.VideoEncoder && root.AudioEncoder && root.VideoFrame && root.AudioData && root.Mp4Muxer); }
  function recMime() {
    if (!root.MediaRecorder || !root.MediaRecorder.isTypeSupported) return '';
    var c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs="avc1.42E01E, mp4a.40.2"', 'video/mp4;codecs=avc1,mp4a', 'video/mp4'];
    for (var i = 0; i < c.length; i++) if (root.MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  function canExport() { return !!((root.VideoEncoder && root.AudioEncoder) || recMime()); }

  /* ── 준비: 노래(디코딩)·패널 그림·패널 영상 */
  function fetchBlob(u) { return root.fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('파일을 불러오지 못했습니다(' + r.status + ')'); return r.blob(); }); }
  function loadImg(u) { return fetchBlob(u).then(function (b) { return root.createImageBitmap ? root.createImageBitmap(b) : new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(b); }); }).catch(function () { return null; }); }
  function loadVid(u) {
    return fetchBlob(u).then(function (b) {
      return new Promise(function (ok) {
        var v = document.createElement('video'); v._blob = b; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = true; v.preload = 'auto'; v.src = URL.createObjectURL(b);
        var t = setTimeout(function () { ok(null); }, 15000);
        v.addEventListener('loadeddata', function () { clearTimeout(t); ok(isFinite(v.duration) && v.duration > 0.3 ? v : null); }, { once: true });
        v.addEventListener('error', function () { clearTimeout(t); ok(null); }, { once: true });
      });
    }).catch(function () { return null; });
  }
  /* 영상 패널을 VideoDecoder 로 앞에서부터 차례로 푼다(2026-12-03 고화질): <video> 를 프레임마다 되감으면(seek) 한 번에 수십 ms 라 매 프레임 쓰면 실시간보다 느려진다.
     곡 시간은 늘 앞으로만 가므로 클립도 앞으로만 풀고, 끝에서 처음으로 돌아갈 때만 디코더를 다시 연다. 숨긴 탭에서도 느려지지 않는다.
     clip.at(초) → 그 시각에 보일 VideoFrame(clip.frame). 못 쓰면 null(그 패널은 <video> 되감기로 대신). */
  async function makeClip(blob) {
    if (!blob || !root.VideoDecoder || !root.EncodedVideoChunk || !MP4() || !MP4().demuxAvc) return null;
    var ab, d; try { ab = await blob.arrayBuffer(); d = MP4().demuxAvc(ab); } catch (e) { return null; }
    if (!d || !(d.duration > 0.3)) return null;
    var cfg = { codec: d.codec, codedWidth: d.width, codedHeight: d.height, description: d.description };
    try { if (!(await VideoDecoder.isConfigSupported(cfg)).supported) return null; } catch (e) { return null; }
    var bytes = new Uint8Array(ab), S = d.samples, n = S.length, out = [], frame = null, idx = 0, flushed = false, err = null, wake = null;
    var poke = function () { var w = wake; wake = null; if (w) w(); };
    var dec, open = function () {
      dec = new VideoDecoder({ output: function (f) { var i = out.length; while (i > 0 && out[i - 1].timestamp > f.timestamp) i--; out.splice(i, 0, f); poke(); }, error: function (e) { err = err || e; poke(); } });
      dec.configure(cfg); idx = 0; flushed = false;
    };
    var drop = function () { if (frame) { frame.close(); frame = null; } out.forEach(function (f) { f.close(); }); out = []; };
    open();
    var clip = {
      clip: true, duration: d.duration, w: d.width, h: d.height,
      get frame() { return frame; },
      at: async function (sec) {
        var tt = sec * 1e6;
        if (frame && tt + 1000 < frame.timestamp) { drop(); try { dec.close(); } catch (e) { } open(); }   // 처음으로 돌아감
        for (var guard = 0; guard < 100000; guard++) {
          while (out.length && out[0].timestamp <= tt + 1000) { if (frame) frame.close(); frame = out.shift(); }
          if (err) throw err;
          if (out.length || (flushed && idx >= n)) break;   // 다음 장면이 이미 나왔거나 클립 끝
          if (idx < n) {
            var s = S[idx++];
            dec.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: s.pts, duration: s.dur, data: bytes.subarray(s.offset, s.offset + s.size) }));
            // 앞서 너무 많이 넣지 않는다: 줄이 3개를 넘으면 다음 장면이 나올 때까지(출력 콜백) 기다린다. 기다리는 동안 우리가 쥔 프레임은 하나뿐이라 디코더가 막히지 않는다
            if (dec.decodeQueueSize > 2) await new Promise(function (r) { wake = r; }); else await yieldNow();
          } else { await dec.flush(); flushed = true; }
        }
        return frame;
      },
      close: function () { drop(); try { dec.close(); } catch (e) { } }
    };
    return clip;
  }
  function prepare(o, progress) {
    var song = o.song, panels = o.panels || {}, secs = song.sections;
    var urls = secs.map(function (s) { var p = panels[s.panel] || panels[s.panelFallback]; return p || null; });
    progress(0.01, '노래와 장면을 불러오는 중…');
    var imgs = Promise.all(urls.map(function (p) { return p && p.url ? loadImg(p.url) : null; }));
    var vids = Promise.all(urls.map(function (p) { return p && p.video ? loadVid(p.video) : null; }));
    var audio = fetchBlob(o.audio).then(function (b) { return b.arrayBuffer(); }).then(function (ab) {
      var AC = root.AudioContext || root.webkitAudioContext, ac = new AC();
      return new Promise(function (ok, no) { var p = ac.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }).then(function (buf) { try { ac.close(); } catch (e) { } return buf; });
    });
    var fonts = root.document && document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () { }) : null;
    return Promise.all([imgs, vids, audio, fonts]).then(function (r) { return { imgs: r[0], vids: r[1], buf: r[2] }; });
  }

  /* ── 한 프레임 그리기(두 방법 공통). st: 구간 전환 상태(프레임은 늘 앞으로만 간다) */
  function fontFamily() { try { return getComputedStyle(document.body).fontFamily || 'sans-serif'; } catch (e) { return 'sans-serif'; } }
  function wrap(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW) { cur = t; return; }
      if (cur) lines.push(cur);
      cur = w; while (ctx.measureText(cur).width > maxW && cur.length > 1) { var k = cur.length - 1; while (k > 1 && ctx.measureText(cur.slice(0, k)).width > maxW) k--; lines.push(cur.slice(0, k)); cur = cur.slice(k); }
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }
  function cover(ctx, src, sw, sh, scale, alpha) {
    var r = Math.max(W / sw, H / sh) * scale, dw = sw * r, dh = sh * r;
    ctx.globalAlpha = alpha; ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh); ctx.globalAlpha = 1;
  }
  /* 화면 연출 2판(2026-11-21 "더 멋있게"): 여는 제목 카드 → 박자에 맞춰 숨 쉬는 배경(켄 번스 + 비트 펄스) + 일간 색감·비네트(필름 그레인은 파일이 커져 뺐다) →
     구간 바뀔 때 빛 번짐 → 노래방처럼 차오르는 가사(훅은 일간 색 상자) + 소리에 맞춰 움직이는 이퀄라이저 → 마지막 4.5초 닫는 카드.
     글자는 모두 SNS 안전 영역(SAFE) 안쪽. 소리 크기는 디코딩한 노래(assets.buf)에서 프레임마다 미리 계산한다. */
  function envelope(buf, durMs) {
    var n = Math.ceil(durMs / 1000 * FPS), out = new Float32Array(n), d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0, step = buf.sampleRate / FPS, mx = 1e-6;
    for (var f = 0; f < n; f++) { var a = Math.floor(f * step), b = Math.min(d0.length, Math.floor((f + 1) * step)), s = 0, c = 0; for (var i = a; i < b; i += 4) { var v = (d0[i] + d1[i]) / 2; s += v * v; c++; } out[f] = c ? Math.sqrt(s / c) : 0; if (out[f] > mx) mx = out[f]; }
    for (f = 0; f < n; f++) out[f] = Math.min(1, out[f] / mx * 1.15);
    return out;
  }
  function makeDrawer(ctx, o, assets, durMs) {
    var song = o.song, secs = song.sections, lib = R.MusicVideoLyrics, ff = fontFamily(), st = { cur: -1, prev: -1, at: 0, lineKey: '', lineAt: 0 };
    var toSong = function (t) { return song.timing && song.timing.length ? t : t / durMs * song.totalMs; };
    var env = assets.buf ? envelope(assets.buf, durMs) : null;
    var bpmM = /(\d{2,3}) bpm/.exec((song.style || []).join(' ')), bpm = bpmM ? +bpmM[1] : 100;
    var accent = ACCENT[(secs[0] && secs[0].el) || '토'] || ACCENT.토, cx = (SAFE.left + SAFE.right) / 2, maxW = SAFE.right - SAFE.left;
    var timingOf = {}; (song.timing || []).forEach(function (x) { timingOf[x.s + '|' + x.l] = x; });
    var INTRO = 2800, OUTRO = 4500;
    function bg(i, localMs, alpha, vidReady, pulse) {
      var s = secs[i], kb = 1.04 + 0.1 * Math.min(1, Math.max(0, localMs / Math.max(4000, s.durationMs))) + 0.012 * pulse;
      var v = assets.vids[i], im = assets.imgs[i];
      if (v && v.clip) { var fr = v.frame; if (fr) cover(ctx, fr, fr.displayWidth, fr.displayHeight, kb, alpha); else if (im) cover(ctx, im, im.width, im.height, kb, alpha); }
      else if (v && vidReady !== false && v.readyState >= 2 && v.videoWidth) cover(ctx, v, v.videoWidth, v.videoHeight, kb, alpha);
      else if (im) cover(ctx, im, im.width, im.height, kb, alpha);
      else { var c = EL_BG[s.el] || EL_BG.토, g = ctx.createRadialGradient(W / 2, H * 0.2, 0, W / 2, H * 0.2, H); g.addColorStop(0, c[1]); g.addColorStop(0.7, c[0]); ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    }
    /* 큰 제목은 쉼표에서 끊어 두 줄로(경오 일주, / 하얀빛 바람) */
    function titleLines(font) { ctx.font = font; var parts = String(song.title || '').split(', '); if (parts.length === 2) return [parts[0] + ',', wrap(ctx, parts[1], maxW - 40)[0]]; return wrap(ctx, song.title, maxW - 40).slice(0, 2); }
    function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
    /* 글자 상자 하나(줄마다 꼭 맞는 상자). fill(0~1) 만큼 글자를 hi 색으로 차오르게(노래방) */
    function box(text, x, y, font, fg, bgc, padX, h, align, fill, hi) {
      ctx.font = font; var w = ctx.measureText(text).width, left = align === 'left' ? x : x - w / 2 - padX;
      ctx.fillStyle = bgc; rr(left, y - h / 2, w + padX * 2, h, 12); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = fg; ctx.fillText(text, left + padX, y + 2);
      if (fill > 0 && hi) { ctx.save(); ctx.beginPath(); ctx.rect(left + padX, y - h / 2, w * Math.min(1, fill), h); ctx.clip(); ctx.fillStyle = hi; ctx.fillText(text, left + padX, y + 2); ctx.restore(); }
      return w;
    }
    function lineSpan(si, li, cue) {
      var tm = timingOf[si + '|' + li]; if (tm) return [tm.t, tm.e];
      var s = cue.section, n = s.lines.length, d = s.durationMs / n; return [s.startMs + li * d, s.startMs + (li + 1) * d];
    }
    function eq(y, f, pulse) {
      if (!env) return;
      var bars = 28, bw = 12, gap = 8, total = bars * bw + (bars - 1) * gap, x0 = cx - total / 2;
      ctx.fillStyle = accent;
      for (var i = 0; i < bars; i++) {
        var k = Math.abs(i - (bars - 1) / 2), e = env[Math.max(0, Math.min(env.length - 1, f - Math.round(k)))] || 0;
        var h = 8 + 70 * e * (0.55 + 0.45 * Math.abs(Math.sin(f * 0.21 + i * 0.9))) * (1 - k / bars * 0.6) + 6 * pulse;
        ctx.globalAlpha = 0.55 + 0.4 * e; rr(x0 + i * (bw + gap), y - h / 2, bw, h, 6); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    return function draw(tMs, vidReady) {
      var sm = toSong(tMs), cue = lib.cueAt(song, sm), si = Math.max(0, secs.indexOf(cue.section)), f = Math.round(tMs / 1000 * FPS);
      if (si !== st.cur) { st.prev = st.cur; st.cur = si; st.at = tMs; }
      var beat = (tMs / 60000 * bpm) % 1, pulse = Math.exp(-beat * 5) * (env ? 0.4 + 0.6 * (env[Math.min(env.length - 1, f)] || 0) : 0.5);
      ctx.fillStyle = '#07080b'; ctx.fillRect(0, 0, W, H);
      var since = tMs - st.at, fade = Math.min(1, since / 1000);
      if (st.prev >= 0 && fade < 1) bg(st.prev, tMs - st.at + secs[st.prev].durationMs, 1, vidReady, pulse);
      bg(si, since, st.prev >= 0 ? fade : 1, vidReady, pulse);
      /* 일간 색 은은한 색감 + 위·아래 어둡게 + 비네트 */
      ctx.globalAlpha = 0.12; ctx.fillStyle = accent; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(0.3, 'rgba(0,0,0,.2)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(0.58, 'rgba(0,0,0,.12)'); g.addColorStop(0.76, 'rgba(0,0,0,.58)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var vg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.32, W / 2, H * 0.48, H * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      /* 구간 바뀔 때 빛 번짐(훅은 더 세게) */
      if (st.prev >= 0 && since < 500) {
        var hook = /hook/.test(secs[si].id), a0 = (hook ? 0.55 : 0.32) * (1 - since / 500), lg = ctx.createRadialGradient(W * 0.7, H * 0.3, 0, W * 0.7, H * 0.3, H * 0.8);
        lg.addColorStop(0, 'rgba(255,236,200,' + a0 + ')'); lg.addColorStop(1, 'rgba(255,236,200,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      }
      ctx.textBaseline = 'middle'; ctx.shadowBlur = 0;
      var introA = tMs < INTRO ? 1 : Math.max(0, 1 - (tMs - INTRO) / 600), outroA = Math.max(0, Math.min(1, (tMs - (durMs - OUTRO)) / 700)), mainA = Math.max(0, 1 - introA) * (1 - outroA);
      /* 여는 제목 카드(가운데) */
      if (introA > 0) {
        ctx.globalAlpha = introA; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.font = '600 32px ' + ff; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(BRAND + ' · 내 사주 뮤직비디오', cx, 720);
        var tl0 = titleLines('900 88px ' + ff), rise = Math.min(1, tMs / 700);
        tl0.forEach(function (l, i) { var yy = 830 + i * 120 + (1 - rise) * 40; box(l, cx, yy, '900 88px ' + ff, '#fff', accent, 28, 112, 'center'); });
        ctx.font = '600 34px ' + ff; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText((song.topicKo || '') + (song.optKo ? ' · ' + song.optKo : ''), cx, 830 + tl0.length * 120 + 30);
        ctx.globalAlpha = 1;
      }
      if (mainA > 0) {
        ctx.globalAlpha = mainA;
        /* 제목: 위쪽 안전 띠, 색 상자 + 작은 설명 줄 */
        ctx.font = '800 60px ' + ff;
        var tl = wrap(ctx, song.title, maxW - 44).slice(0, 2), ty = SAFE.top + 44;
        tl.forEach(function (l, i) { box(l, SAFE.left, ty + i * 86, '800 60px ' + ff, '#fff', accent, 20, 78, 'left'); });
        ctx.font = '600 28px ' + ff; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.textAlign = 'left'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 10;
        ctx.fillText(BRAND + ' · ' + (song.topicKo || '') + (song.optKo ? ' · ' + song.optKo : ''), SAFE.left + 4, ty + tl.length * 86 + 4);
        ctx.shadowBlur = 0;
        /* 가사: 아래쪽 안전 경계 위에 쌓는다 — 다음 줄 → 부르는 줄(노래방처럼 차오름, 들어올 때 살짝 떠오름) → 이퀄라이저 → 구간 이름 */
        var hookSec = /hook/.test(secs[si].id), size = hookSec ? 66 : 60; ctx.font = '800 ' + size + 'px ' + ff;
        var raw = lib.stripAdlibs(cue.line || '').trim(), lines = wrap(ctx, raw, maxW - 40);
        if (lines.length > 2) { size = 52; ctx.font = '800 ' + size + 'px ' + ff; lines = wrap(ctx, raw, maxW - 40); }
        var key = si + '|' + cue.lineIndex + '|' + raw; if (key !== st.lineKey) { st.lineKey = key; st.lineAt = tMs; }
        var inA = Math.min(1, (tMs - st.lineAt) / 220), lift = (1 - inA) * 18;
        var span = cue.lineIndex >= 0 && raw ? lineSpan(si, cue.lineIndex, cue) : null, prog = span ? Math.max(0, Math.min(1, (sm - span[0]) / Math.max(400, span[1] - span[0]))) : 0;
        var lh = Math.round(size * 1.42), nx = cue.next != null ? cue.next : (cue.section.lines[cue.lineIndex + 1] || ''), y = SAFE.bottom - 30;
        if (nx) { ctx.font = '500 32px ' + ff; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 12; ctx.fillText(wrap(ctx, lib.stripAdlibs(nx).trim(), maxW)[0] || '', cx, y); ctx.shadowBlur = 0; y -= 70; }
        var chars = lines.reduce(function (s0, l) { return s0 + l.length; }, 0), done = prog * chars;
        ctx.globalAlpha = mainA * inA;
        for (var li = lines.length - 1; li >= 0; li--) {
          var before = lines.slice(0, li).reduce(function (s0, l) { return s0 + l.length; }, 0), fl = Math.max(0, Math.min(1, (done - before) / Math.max(1, lines[li].length)));
          box(lines[li], cx, y + lift, '800 ' + size + 'px ' + ff, '#fff', hookSec ? accent : 'rgba(0,0,0,.66)', 20, lh - 10, 'center', fl, hookSec ? '#1a1206' : '#FFE27A'); y -= lh;
        }
        ctx.globalAlpha = mainA;
        eq(y - 20, f, pulse); y -= 92;
        var name = cue.section.name || ''; if (name) box(name, cx, y, '700 28px ' + ff, '#fff', 'rgba(0,0,0,.55)', 18, 46, 'center');
        ctx.globalAlpha = 1;
      }
      /* 닫는 카드(마지막 4.5초): 가운데 안전 영역에 */
      if (outroA > 0) {
        ctx.globalAlpha = outroA; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center';
        titleLines('900 72px ' + ff).forEach(function (l, i) { box(l, cx, 760 + i * 100, '900 72px ' + ff, '#fff', accent, 24, 92, 'center'); });
        ctx.font = '700 40px ' + ff; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('내 사주로 만든 3분 랩', cx, 1010);
        box('나도 만들기 · mantrafortune.com', cx, 1110, '700 34px ' + ff, '#111', '#fff', 26, 66, 'center');
        ctx.font = '600 28px ' + ff; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(BRAND, cx, 1200);
        ctx.globalAlpha = 1;
      }
      return si;
    };
  }
  function makeCanvas() {
    if (root.OffscreenCanvas) { try { var oc = new OffscreenCanvas(W, H), c2 = oc.getContext('2d'); if (c2) return { cv: oc, ctx: c2 }; } catch (e) { } }
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; return { cv: cv, ctx: cv.getContext('2d') };
  }
  function seekTo(v, t) {
    return new Promise(function (ok) {
      if (Math.abs(v.currentTime - t) < 0.02) return ok();
      var done = false, fin = function () { if (!done) { done = true; v.removeEventListener('seeked', fin); ok(); } };
      v.addEventListener('seeked', fin); setTimeout(fin, 400); v.currentTime = t;
    });
  }
  /* 숨긴 탭에서도 멈추지 않게(2026-12-03): 크롬·사파리는 뒤로 간 탭의 setTimeout 을 1초(오래 숨기면 1분)로 늦추고 requestAnimationFrame 은 멈춘다.
     그래서 프레임 사이 쉬기는 MessageChannel(타이머 제한 없음), 인코더 대기는 dequeue 이벤트로 한다 — 타이머·rAF 를 쓰지 않는다. */
  var yieldNow = (function () {
    if (!root.MessageChannel) return function () { return Promise.resolve(); };
    var ch = new MessageChannel(), q = []; ch.port1.onmessage = function () { var f = q.shift(); if (f) f(); };
    return function () { return new Promise(function (ok) { q.push(ok); ch.port2.postMessage(0); }); };
  })();
  /* 인코더 줄이 lo 아래로 줄 때까지 기다린다(dequeue 이벤트, 없으면 MessageChannel 로 확인) */
  function drain(enc, lo, failed) {
    if (enc.encodeQueueSize < lo || failed()) return Promise.resolve();
    if ('ondequeue' in enc) return new Promise(function (ok) { var h = function () { if (enc.encodeQueueSize < lo || failed()) { enc.removeEventListener('dequeue', h); ok(); } }; enc.addEventListener('dequeue', h); });
    return (function chk() { return enc.encodeQueueSize < lo || failed() ? Promise.resolve() : yieldNow().then(chk); })();
  }
  /* 만드는 동안 탭이 얼거나(크롬 메모리 절약·탭 고정 해제) 버려지지 않게 Web Lock 을 쥔다(잠금을 쥔 탭은 얼리지 않는다). 없으면 그냥 지나간다 */
  function holdLock() {
    var release = function () { };
    try { if (root.navigator && navigator.locks && navigator.locks.request) navigator.locks.request('mantra-mv-export-' + Math.random().toString(36).slice(2), function () { return new Promise(function (ok) { release = ok; }); }).catch(function () { }); } catch (e) { }
    return function () { release(); };
  }
  var MP4 = function () { return R.MusicVideoMp4Check; };
  /* 진짜 MP4(H.264 + AAC)인지 확인 — 아니면 파일을 내주지 않는다(속은 웹엠인 .mp4 금지) */
  function verify(buf) { var c = MP4(); if (!c) return { ok: true }; return c.inspectMp4(buf); }
  var lastPath = '';
  function fileName(song) { return ('만트라_뮤직비디오_' + (song.topicKo || '') + '_' + (song.title || '')).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 80) + '.mp4'; }

  /* ── 링크로 받기(2026-12-10): 만드는 동안 MP4 를 조각(part 바이트)으로 서버(/api/mv-share → R2)에 바로 올린다.
     휴대폰이 3분 고화질 영상을 통째로 메모리에 들지 않게 — 1번 조각(맨 앞)만 끝까지 들고 있다(mp4-muxer 가 마지막에 mdat 크기를 고쳐 쓴다),
     나머지는 꽉 차는 대로 올리고 놓는다. R2 여러 조각 올리기는 마지막 말고 모두 같은 크기여야 한다.
     makeSink(code, part) → { write(u8, pos), wait(), finish() → [{ n, etag }] } */
  function makeSink(code, PART) {
    var head = new Uint8Array(PART), cur = new Uint8Array(PART), curStart = PART, curLen = 0, next = 2, total = 0, q = [], busy = null, err = null, tags = {};
    function put(n, bytes, tries) {
      return root.fetch('/api/mv-share?code=' + code + '&n=' + n, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: bytes })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.etag) throw new Error(d.error || ('upload ' + r.status)); tags[n] = d.etag; }); })
        .catch(function (e) { if ((tries || 0) < 3 && !/기한|형식|크기/.test(e.message)) return new Promise(function (ok) { setTimeout(ok, 1500 * ((tries || 0) + 1)); }).then(function () { return put(n, bytes, (tries || 0) + 1); }); throw e; });
    }
    function pump() { if (busy || !q.length || err) return; var j = q.shift(); busy = put(j.n, j.b).then(function () { busy = null; pump(); }, function (e) { err = e; busy = null; }); }
    function idle() { return (function chk() { if (err) return Promise.reject(err); if (!busy && !q.length) return Promise.resolve(); return (busy || yieldNow()).then(chk, chk); })(); }
    return {
      write: function (d, pos) {
        d = d instanceof Uint8Array ? d : new Uint8Array(d); total = Math.max(total, pos + d.length);
        if (pos < PART) { var k = Math.min(d.length, PART - pos); head.set(d.subarray(0, k), pos); d = d.subarray(k); pos += k; }
        while (d.length) {
          if (pos < curStart) throw new Error('mp4-rewrite');   // 이미 올린 곳을 고쳐 쓰려 함(일어나지 않아야 한다)
          var off = pos - curStart; if (off >= PART) throw new Error('mp4-gap');
          var n = Math.min(PART - off, d.length); cur.set(d.subarray(0, n), off); curLen = Math.max(curLen, off + n); d = d.subarray(n); pos += n;
          if (curLen === PART) { q.push({ n: next++, b: cur }); cur = new Uint8Array(PART); curStart += PART; curLen = 0; pump(); }
        }
      },
      // 올릴 조각이 둘 넘게 밀리면 기다린다(메모리를 조각 3~4개로 묶어 둔다)
      wait: function () { return (function chk() { if (err) return Promise.reject(err); if (q.length + (busy ? 1 : 0) <= 2) return Promise.resolve(); return busy.then(chk, chk); })(); },
      finish: function () {
        if (err) return Promise.reject(err);
        if (total <= PART) q.push({ n: 1, b: head.subarray(0, total) });
        else { if (curLen) q.push({ n: next++, b: cur.subarray(0, curLen) }); q.push({ n: 1, b: head }); }
        var last = total <= PART ? 1 : next - 1; pump();
        return idle().then(function () { var out = []; for (var i = 1; i <= last; i++) { if (!tags[i]) throw new Error('upload-missing'); out.push({ n: i, etag: tags[i] }); } return out; });
      },
      head: function () { return head; }
    };
  }

  /* ── 방법 ①: WebCodecs 로 프레임 단위 인코딩(재생보다 빠름) */
  async function pickVideoCfg(vbps) {
    var cs = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
    for (var i = 0; i < cs.length; i++) {
      var c = { codec: cs[i], width: W, height: H, bitrate: vbps, bitrateMode: 'variable', latencyMode: 'quality', framerate: FPS, avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { }
    }
    return null;
  }
  async function fast(o, a, progress, sig) {
    var sink = o.sink, vCfg = await pickVideoCfg(sink ? VBPS_LINK : VBPS), buf = a.buf, sr = buf.sampleRate, ch = Math.min(2, buf.numberOfChannels);
    var aCfg = { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, bitrate: ABPS };
    try { if (!(await AudioEncoder.isConfigSupported(aCfg)).supported) aCfg.bitrate = 160000; } catch (e) { aCfg.bitrate = 160000; }   // 192k 를 못 받는 인코더면 예전 값
    var aOk = false; try { aOk = (await AudioEncoder.isConfigSupported(aCfg)).supported; } catch (e) { }
    // videoOnly(서버 제작 2026-12-11): 리눅스 크롬은 AAC 인코딩이 안 돼 영상만 만들고, 소리는 서버(ffmpeg)가 AAC 로 붙인다
    var vo = !!o.videoOnly;
    if (!vCfg || (!aOk && !vo)) return null;   // 이 브라우저는 H.264/AAC 인코딩을 못 함 → 방법 ②
    var M = root.Mp4Muxer, muxer = new M.Muxer({ target: sink ? new M.StreamTarget({ onData: function (d, pos) { try { sink.write(d, pos); } catch (e) { fail(e); } } }) : new M.ArrayBufferTarget(), fastStart: sink ? false : 'in-memory', firstTimestampBehavior: 'offset', video: { codec: 'avc', width: W, height: H, frameRate: FPS }, audio: vo ? undefined : { codec: 'aac', sampleRate: sr, numberOfChannels: ch } });
    var err = null, fail = function (e) { err = err || e; };
    // 소리
    var failed = function () { return !!err; };
    if (!vo) {
    var aenc = new AudioEncoder({ output: function (c, m) { muxer.addAudioChunk(c, m); }, error: fail }); aenc.configure(aCfg);
    var planes = []; for (var k = 0; k < ch; k++) planes.push(buf.getChannelData(k));
    for (var off = 0, N = 1024 * 16; off < buf.length && !err; off += N) {
      var n = Math.min(N, buf.length - off), data = new Float32Array(n * ch);
      for (k = 0; k < ch; k++) data.set(planes[k].subarray(off, off + n), k * n);
      var ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(off / sr * 1e6), data: data });
      aenc.encode(ad); ad.close();
      if (aenc.encodeQueueSize > 8) await drain(aenc, 4, failed);
    }
    if (!err) await aenc.flush(); aenc.close();
    }
    if (err) throw err;
    progress(0.05, '영상 그리는 중…');
    // 영상: 프레임을 하나씩 그려 바로 인코딩(재생 시계·타이머·rAF 를 쓰지 않으니 탭이 뒤로 가도 같은 속도)
    // 영상 패널: 되도록 VideoDecoder 클립으로(같은 파일을 쓰는 구간은 클립 하나를 함께 쓴다), 안 되면 <video> 되감기
    var clipOf = new Map(), vids = [];
    for (var vi = 0; vi < a.vids.length; vi++) { var el = a.vids[vi]; if (!el) { vids.push(null); continue; } if (!clipOf.has(el._blob)) clipOf.set(el._blob, await makeClip(el._blob).catch(function () { return null; })); vids.push(clipOf.get(el._blob) || el); }
    var A = Object.assign({}, a, { vids: vids });
    try {
    var cc = makeCanvas(), durMs = buf.duration * 1000, total = Math.ceil(buf.duration * FPS), draw = makeDrawer(cc.ctx, o, A, durMs);
    var venc = new VideoEncoder({ output: function (c, m) { muxer.addVideoChunk(c, m); }, error: fail }); venc.configure(vCfg);
    var lastVidAt = {}, t0 = Date.now();
    for (var f = 0; f < total && !err; f++) {
      if (sig.cancel) throw new Error('cancel');
      var t = f * 1000 / FPS, cue = R.MusicVideoLyrics.cueAt(o.song, o.song.timing && o.song.timing.length ? t : t / durMs * o.song.totalMs), si = Math.max(0, o.song.sections.indexOf(cue.section)), v = A.vids[si];
      if (v) { if (v.clip) await v.at((t / 1000) % v.duration); else await seekTo(v, (t / 1000) % v.duration); lastVidAt[si] = f; }   // 영상 패널도 매 프레임(고화질 — 끊김 없이)
      draw(t, true);
      var vf = new VideoFrame(cc.cv, { timestamp: Math.round(t * 1000), duration: Math.round(1e6 / FPS) });
      venc.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
      if (venc.encodeQueueSize > 6) await drain(venc, 3, failed);
      if (sink && f % 15 === 0) await sink.wait();
      if (f % 4 === 0) await yieldNow();   // 화면이 굳지 않게 잠깐 양보(타이머가 아니라 메시지라 숨긴 탭에서도 바로 돌아온다)
      if (f % 15 === 0) {
        var p = 0.05 + 0.93 * f / total, el = (Date.now() - t0) / 1000, left = f > FPS * 3 ? Math.round(el / f * (total - f)) : -1;
        progress(p, 'MP4 만드는 중… ' + Math.round(100 * p) + '%' + (left >= 0 ? ' · 약 ' + (left >= 60 ? Math.floor(left / 60) + '분 ' : '') + (left % 60) + '초 남음' : ''), left);
      }
    }
    if (!err) await venc.flush(); venc.close();
    if (err) throw err;
    muxer.finalize();
    if (err) throw err;
    if (sink) { progress(0.99, '마지막 조각 올리는 중…'); return { sent: await sink.finish() }; }
    var chk = verify(muxer.target.buffer); if (!chk.ok) throw new Error('bad-mp4: ' + chk.reason);
    return new File([muxer.target.buffer], fileName(o.song), { type: 'video/mp4' });
    } finally { clipOf.forEach(function (c) { if (c) c.close(); }); }
  }

  /* ── 방법 ②: MediaRecorder 실시간 녹화(MP4 를 녹화할 수 있는 브라우저만) */
  function realtime(o, a, progress, sig) {
    var mime = recMime(); if (!mime) return Promise.reject(new Error('unsupported'));
    return new Promise(function (ok, no) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var ctx = cv.getContext('2d');
      var AC = root.AudioContext || root.webkitAudioContext, ac = new AC(), src = ac.createBufferSource(), dest = ac.createMediaStreamDestination();
      src.buffer = a.buf; src.connect(dest);
      var stream = new MediaStream(cv.captureStream(FPS).getVideoTracks().concat(dest.stream.getAudioTracks()));
      var sink = o.sink, wpos = 0, wchain = Promise.resolve();
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: sink ? VBPS_LINK : VBPS, audioBitsPerSecond: ABPS }), parts = [];
      var durMs = a.buf.duration * 1000, draw = makeDrawer(ctx, o, a, durMs), t0 = 0, raf = 0, last = -1, stopped = false;
      a.vids.forEach(function (v) { if (v) { v.currentTime = 0; } });
      function finish(e) { if (stopped) return; stopped = true; cancelAnimationFrame(raf); try { src.stop(); } catch (x) { } a.vids.forEach(function (v) { if (v) v.pause(); }); if (rec.state !== 'inactive') rec.stop(); if (e) { try { ac.close(); } catch (x) { } no(e); } }
      rec.ondataavailable = function (e) {
        if (!(e.data && e.data.size)) return;
        if (!sink) { parts.push(e.data); return; }
        var bl = e.data; wchain = wchain.then(function () { return bl.arrayBuffer(); }).then(function (ab) { sink.write(new Uint8Array(ab), wpos); wpos += ab.byteLength; });   // 녹화 조각도 바로 올린다
      };
      rec.onstop = function () {
        try { ac.close(); } catch (x) { } if (sig.cancel) return no(new Error('cancel'));
        // 녹화기가 실제로 고른 형식과 파일 속을 다시 본다 — 웹엠이거나 H.264/AAC 가 아니면 .mp4 로 내주지 않는다
        if (rec.mimeType && !/mp4/i.test(rec.mimeType)) return no(new Error('unsupported'));
        if (sink) return wchain.then(function () { var h = sink.head(); if (String.fromCharCode(h[4], h[5], h[6], h[7]) !== 'ftyp') throw new Error('unsupported'); progress(0.99, '마지막 조각 올리는 중…'); return sink.finish(); }).then(function (t) { ok({ sent: t }); }, no);
        new Blob(parts).arrayBuffer().then(function (ab) { var c = verify(ab); if (!c.ok) return no(new Error('unsupported')); ok(new File([ab], fileName(o.song), { type: 'video/mp4' })); }, no);
      };
      function loop() {
        if (sig.cancel) return finish(new Error('cancel'));
        var t = (ac.currentTime - t0) * 1000; if (t >= durMs) { draw(durMs - 1); stopped = true; cancelAnimationFrame(raf); setTimeout(function () { if (rec.state !== 'inactive') rec.stop(); }, 300); return; }
        var si = draw(Math.max(0, t));
        if (si !== last) { a.vids.forEach(function (v, i) { if (!v) return; if (i === si) { var p = v.play(); if (p && p.catch) p.catch(function () { }); } else v.pause(); }); last = si; }
        progress(t / durMs, '녹화 중… ' + Math.round(t / durMs * 100) + '% (곡 길이만큼 걸려요 · 화면을 켜 두세요)');
        raf = requestAnimationFrame(loop);
      }
      draw(0); rec.start(1000);
      (ac.resume ? ac.resume() : Promise.resolve()).then(function () { t0 = ac.currentTime + 0.05; src.start(t0); raf = requestAnimationFrame(loop); }).catch(finish);
    });
  }

  /* path: 'webcodecs'(빠름 — 실시간보다 빠르고 탭을 바꿔도 이어짐) | 'record'(실시간 녹화 — 곡 길이만큼, 화면을 켜 둬야 함) | ''(못 만듦). 안내 문구에 쓴다 */
  function plannedPath() { return fastOk() ? 'webcodecs' : recMime() ? 'record' : ''; }
  function make(o) {
    var progress = o.onProgress || function () { }, sig = o.signal || {}, unlock = holdLock(), vids = []; lastPath = '';
    function cleanup() { unlock(); vids.forEach(function (v) { if (v) { try { URL.revokeObjectURL(v.src); } catch (e) { } } }); }
    return prepare(o, progress).then(function (a) {
      vids = a.vids;
      if (sig.cancel) throw new Error('cancel');
      var go = fastOk() ? fast(o, a, progress, sig).catch(function (e) { if ((e && e.message === 'cancel') || o.sink) throw e; /* 링크로 받기는 이미 일부를 올렸으므로 녹화로 바꾸지 않는다 */ if (root.console) console.warn('[뮤직비디오 MP4] 빠른 방법 실패 → 실시간 녹화', e); return null; }) : Promise.resolve(null);
      return go.then(function (file) { if (file) { lastPath = 'webcodecs'; return file; } if (o.videoOnly || !recMime()) throw new Error('unsupported'); lastPath = 'record'; return realtime(o, a, progress, sig); })
        .then(function (file) { progress(1, '완성'); return file; });
    }).then(function (file) { cleanup(); return file; }, function (e) { cleanup(); throw e; });
  }

  R.MusicVideoExport = { makeSink: makeSink, _makeClip: makeClip, VBPS: VBPS, ABPS: ABPS, make: make, canExport: canExport, plannedPath: plannedPath, lastPath: function () { return lastPath; }, W: W, H: H, FPS: FPS };
})(typeof window !== 'undefined' ? window : globalThis);
