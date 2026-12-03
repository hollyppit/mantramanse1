/* 상세풀이 — 그림으로 보는 나 블록 (2026-12-03)
 *  만세력 원국 탭의 코드 애니메이션 두 가지를 상세풀이 장 안에 쉬운 말로 넣는다(/scene-cards.js 공용 카드).
 *    · 사주 물상 풍경(mulsang-scene.js) → 종합풀이 '타고난 기질'(timeline_self_03) 후킹 바로 아래
 *    · 사주의 집(saju-house-scene.js)  → 재물 '재물 그릇 크기'(timeline_wealth_01) 장 끝
 *  스위치: 만세력과 같은 mulsangScene · houseScene(/api/luck-flags). 켜진 것만 모듈을 불러온다(꺼져 있으면 아무것도 싣지 않음).
 *  reading-feature.js 의 build() 가 part.custom 'scene:mulsang' · 'scene:house' 를 여기로 보낸다.
 */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'scene-blocks-20261203-1', V = '?v=20261203-sc';
  var KIND = { 'scene:mulsang': 'mulsang', 'scene:house': 'house' }, FLAG = { mulsang: 'mulsangScene', house: 'houseScene' };
  var on = { mulsang: false, house: false };

  function has(custom) { return Object.prototype.hasOwnProperty.call(KIND, String(custom || '')); }
  function render(part, f) {
    var k = KIND[part && part.custom], SCC = root.MantraSceneCards; if (!k || !on[k] || !SCC || !SCC.ready(k) || !f || !f.M || !f.ch) return null;
    var h = ''; try { SCC.injectCss(root.document); h = SCC.card(k, f.M, f.ch, { uid: 'rf' + (part.uid || '') }); } catch (e) { h = ''; }
    if (!h) return null;
    if (root.setTimeout) { root.setTimeout(function () { SCC.watch(root.document); }, 60); root.setTimeout(function () { SCC.watch(root.document); }, 900); }   // 그려진 뒤 등장 연출·화면 밖 멈춤
    return '<div class="dp-embed dp-scene">' + h + '</div>';
  }

  // ───────── 공개 스위치(aptitude-chapters.js 와 같은 방식) ─────────
  function localFlags() {
    var out = {};
    try {
      var F = root.MANTRA_FLAGS || {}, h = root.location && root.location.hostname || '', local = /^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h), q = local ? String(root.location.search || '') : '';
      Object.keys(FLAG).forEach(function (k) { var n = FLAG[k]; if (F[n] === true || new RegExp('[?&]mantraFlags=[A-Za-z,]*\\b' + n + '\\b').test(q)) out[k] = true; });
    } catch (e) { }
    return out;
  }
  function load(src) {
    return new Promise(function (ok) { try { var s = root.document.createElement('script'); s.src = src; s.async = false; s.onload = s.onerror = function () { ok(); }; root.document.head.appendChild(s); } catch (e) { ok(); } });
  }
  function loadFor(kinds) {
    if (!kinds.length) return Promise.resolve();
    var first = root.MantraSceneCards ? Promise.resolve() : load('/scene-cards.js' + V);
    return first.then(function () {
      var SCC = root.MantraSceneCards; if (!SCC) return;
      return SCC.need(kinds).reduce(function (p, u) { return p.then(function () { return load(u + V); }); }, Promise.resolve());
    });
  }
  function apply(d) {
    var lf = localFlags(); d = d || {};
    var kinds = Object.keys(FLAG).filter(function (k) { return lf[k] || d[FLAG[k]] === true; });
    return loadFor(kinds).then(function () { var SCC = root.MantraSceneCards; kinds.forEach(function (k) { on[k] = !!(SCC && SCC.ready(k)); }); attach(); return kinds.some(function (k) { return on[k]; }); });
  }
  // 켜진 그림만 장 구성(ReadingFeature.SPEC)에 붙인다 — 꺼져 있으면 장 구성은 예전 그대로(topic-deep.js attach 와 같은 방식)
  function attach(RF) {
    RF = RF || R.ReadingFeature; var S = RF && RF.SPEC; if (!S) return false;
    if (on.mulsang) {
      var a = S.timeline_self_03;
      if (!a) S.timeline_self_03 = { title: '그림으로 보는 나', lead: 1, parts: [{ custom: 'scene:mulsang' }] };
      else if (!a.parts.some(function (p) { return p.custom === 'scene:mulsang'; })) { a.parts = [{ custom: 'scene:mulsang' }].concat(a.parts); a.lead = Math.max(1, a.lead || 0); }   // 후킹 바로 아래
    }
    if (on.house) {
      var b = S.timeline_wealth_01;
      if (b && !b.parts.some(function (p) { return p.custom === 'scene:house'; })) b.parts = b.parts.concat([{ custom: 'scene:house' }]);   // 장 끝
    }
    return true;
  }
  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    if (!root.document) return (readyP = Promise.resolve(false));
    var valid = function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); };
    var p = !root.fetch ? Promise.resolve(null) : root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, valid) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; });
    return (readyP = Promise.resolve(p).catch(function () { return null; }).then(apply).catch(function () { return false; }));
  }
  function readyWithin(ms) {
    var saved = function () { try { var d = root.MantraLastGood && root.MantraLastGood.saved('/api/luck-flags'); return d ? apply(d) : apply(null); } catch (e) { return false; } };
    return Promise.race([ready(), new Promise(function (ok) { setTimeout(function () { ok(saved()); }, ms || 2500); })]);
  }
  if (root.document && root.fetch) { try { ready(); } catch (e) { } }

  var API = { VERSION: VERSION, has: has, render: render, ready: ready, readyWithin: readyWithin, attach: attach, on: on, CHAPTERS: { timeline_self_03: 'scene:mulsang', timeline_wealth_01: 'scene:house' } };
  R.SceneBlocks = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
