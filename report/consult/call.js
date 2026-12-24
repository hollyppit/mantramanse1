/* 앱 안 음성 통화 공용(2026-12-24). 손님 화면(consult-app.js)과 관리자 화면(v2-consult.js)이 함께 쓴다.
   연결 정보(offer/answer)는 우리 서버를 거쳐 주고받고, 소리는 두 기기 사이(막히면 중계 서버 TURN)로 흐른다.
   연결 후보를 모두 모은 뒤 한 번에 보낸다(따로 주고받는 통로가 필요 없다). */
(function (root) {
  'use strict';
  var GATHER_MS = 3000;
  function supported() { return !!(root.RTCPeerConnection && root.navigator.mediaDevices && root.navigator.mediaDevices.getUserMedia); }
  function mic() { return root.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  function gathered(pc) {
    return new Promise(function (done) {
      if (pc.iceGatheringState === 'complete') return done();
      var t = setTimeout(done, GATHER_MS);
      pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } });
    });
  }
  // onRemote(상대 소리), onState('connected'|'lost')
  function peer(iceServers, stream, onRemote, onState) {
    var pc = new root.RTCPeerConnection({ iceServers: iceServers || [] }), audio = new root.Audio(), lost = 0;
    audio.autoplay = true;
    stream.getTracks().forEach(function (t) { pc.addTrack(t, stream); });
    pc.ontrack = function (e) { var s = e.streams[0] || new root.MediaStream([e.track]); audio.srcObject = s; var p = audio.play(); if (p && p.catch) p.catch(function () { }); onRemote(s); };
    pc.onconnectionstatechange = function () {
      var s = pc.connectionState; clearTimeout(lost);
      if (s === 'connected') onState('connected');
      else if (s === 'failed' || s === 'closed') onState('lost');
      else if (s === 'disconnected') lost = setTimeout(function () { onState('lost'); }, 8000);
    };
    var close = function () { clearTimeout(lost); pc.onconnectionstatechange = null; try { pc.close(); } catch (e) { } stream.getTracks().forEach(function (t) { t.stop(); }); audio.srcObject = null; };
    return {
      offer: function () { return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () { return gathered(pc); }).then(function () { return pc.localDescription.sdp; }); },
      answer: function (offer) { return pc.setRemoteDescription({ type: 'offer', sdp: offer }).then(function () { return pc.createAnswer(); }).then(function (a) { return pc.setLocalDescription(a); }).then(function () { return gathered(pc); }).then(function () { return pc.localDescription.sdp; }); },
      accept: function (answer) { return pc.setRemoteDescription({ type: 'answer', sdp: answer }); },
      close: close
    };
  }
  // 두 사람 소리를 따로 녹음한다(누가 말했는지 확실하다). everyMs 마다 잘라 onSegment(내 소리, 상대 소리) 를 부른다
  function recorder(mine, theirs, everyMs, onSegment) {
    var M = root.MediaRecorder, type = M.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : M.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
    var stopped = false, timer = 0, current = [], finish = null;
    function one(stream) {
      var chunks = [], rec = new M(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
      var done = new Promise(function (ok) { rec.onstop = function () { ok(new root.Blob(chunks, { type: rec.mimeType || type })); }; });
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.start(1000);
      return { rec: rec, done: done };
    }
    function cut() {
      clearTimeout(timer);
      var parts = current;
      current = stopped ? [] : [one(mine), one(theirs)];
      if (!stopped) timer = setTimeout(cut, everyMs);
      if (!parts.length) return Promise.resolve();
      parts.forEach(function (p) { if (p.rec.state !== 'inactive') p.rec.stop(); });
      return Promise.all(parts.map(function (p) { return p.done; })).then(function (b) { onSegment(b[0], b[1]); });
    }
    cut();
    return { stop: function () { if (!finish) { stopped = true; finish = cut(); } return finish; } };
  }
  root.ConsultCall = { supported: supported, mic: mic, peer: peer, recorder: recorder };
})(typeof window !== 'undefined' ? window : globalThis);
