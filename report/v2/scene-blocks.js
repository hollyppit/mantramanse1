/* 상세풀이 — 그림으로 보는 나 블록 (2026-12-03)
 *  만세력 원국 탭의 코드 애니메이션 두 가지를 상세풀이 장 안에 쉬운 말로 넣는다(/scene-cards.js 공용 카드).
 *    · 사주 물상 풍경(mulsang-scene.js) → 종합풀이 '타고난 기질'(timeline_self_03) 후킹 바로 아래
 *    · 사주의 집(saju-house-scene.js)  → 재물 '재물 그릇 크기'(timeline_wealth_01) 장 끝
 *  스위치: 만세력과 같은 mulsangScene · houseScene(/api/luck-flags). 켜진 것만 모듈을 불러온다(꺼져 있으면 아무것도 싣지 않음).
 *  2026-12-10 쉬운 말 물상 카드(readingMulsang 스위치, /mulsang-text.js plain): 유료 장 4곳 — 종합 '강점과 약점'(self_25)·재물 '돈 버는 방식'(wealth_02)·커리어 '돈 되는 재능'(career_02)은 후킹 바로 아래, 인연 '끌리는/맞는 사람'(love_05)은 장 끝.
 *     장면 한 줄은 만세력 원국 탭과 같고, 뒷부분만 주제에 맞게. 한자·명리 이름은 근거 접기에만.
 *  reading-feature.js 의 build() 가 part.custom 'scene:mulsang' · 'scene:house' 를 여기로 보낸다.
 */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'scene-blocks-20261210-anim2', V = '?v=20261210-anim2', MST_V = '?v=20261210-mst2';
  // 2026-12-10 사용자: 상세풀이의 사주 물상 풍경은 오히려 어렵다 → 상세풀이에서는 빼고 사주의 집만(만세력 원국 탭의 물상 풍경은 그대로)
  var KIND = { 'scene:house': 'house', 'scene:mst': 'mst' }, FLAG = { house: 'houseScene', mst: 'readingMulsang' };
  var on = { mulsang: false, house: false, mst: false };
  // 쉬운 말 물상 카드를 넣을 장: [장, 주제, 놓는 곳]
  var MST_AT = [['timeline_self_25', 'self', 'lead'], ['timeline_wealth_02', 'wealth', 'lead'], ['timeline_career_02', 'career', 'lead'], ['timeline_love_05', 'love', 'end']];
  var MST_TITLE = { self: '자연으로 보는 나 · 빛나는 자리와 덮이는 자리', wealth: '자연으로 보는 나 · 돈이 되는 길', career: '자연으로 보는 나 · 재능이 쓰이는 모습', love: '자연으로 보는 나 · 나를 살리는 사람' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CSS = '.rf-mst{margin:14px 0;padding:16px 18px;border-radius:14px;border:1px solid rgba(160,130,90,.28);background:linear-gradient(180deg,rgba(250,244,232,.9),rgba(255,255,255,.7));color:#3a2f24}.rf-mst .mst-t{font-size:12px;letter-spacing:.04em;color:#8a6a45;margin:0 0 6px}.rf-mst .mst-h{font-size:20px;font-weight:700;line-height:1.4;margin:0 0 6px;font-family:inherit}.rf-mst .mst-s{font-size:14.5px;line-height:1.65;margin:0 0 10px;color:#4a3e32}.rf-mst .mst-r{display:grid;grid-template-columns:7.5em 1fr;gap:4px 12px;padding:8px 0;border-top:1px dashed rgba(160,130,90,.3);font-size:14.5px;line-height:1.6}.rf-mst .mst-r b{color:#7a5530;font-weight:600}.rf-mst details{margin-top:8px;font-size:12.5px;color:#7a6a58}.rf-mst details div{margin:2px 0}@media(max-width:560px){.rf-mst .mst-r{grid-template-columns:1fr;gap:2px}.rf-mst .mst-h{font-size:18px}}';
  function mstCss(d) { try { if (!d || d.getElementById('rf-mst-css')) return; var st = d.createElement('style'); st.id = 'rf-mst-css'; st.textContent = CSS; d.head.appendChild(st); } catch (e) { } }
  // 문단(p·li)이 아니라 div 로 쓴다 — fact-once.js 가 다른 장에 이미 나온 문장을 지우지 않게(장면 한 줄은 주제마다 일부러 다시 보여 준다)
  function mstCard(topic, f) {
    var T = root.MantraMulsangText; if (!T || !T.plain || !f || !f.M || !f.ch) return null;
    var p = null; try { p = T.plain(f.M, f.ch, topic); } catch (e) { p = null; } if (!p || !p.rows || !p.rows.length) return null;
    mstCss(root.document);
    return '<div class="dp-embed dp-scene rf-mst" data-mst="' + esc(topic) + '"><div class="mst-t">' + esc(MST_TITLE[topic] || '자연으로 보는 나') + '</div><div class="mst-h">' + esc(p.head) + '</div><div class="mst-s">' + esc(p.sub) + '</div>' +
      p.rows.map(function (r) { return '<div class="mst-r"><b>' + esc(r.k) + '</b><span>' + esc(r.t) + '</span></div>'; }).join('') +
      '<details><summary>근거</summary>' + p.basis.map(function (b) { return '<div>' + esc(b) + '</div>'; }).join('') + '</details></div>';
  }

  function has(custom) { return Object.prototype.hasOwnProperty.call(KIND, String(custom || '')); }
  function render(part, f) {
    var k = KIND[part && part.custom], SCC = root.MantraSceneCards; if (k === 'mst') return on.mst ? mstCard(part.topic, f) : null;
    if (!k || !on[k] || !SCC || !SCC.ready(k) || !f || !f.M || !f.ch) return null;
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
    var mst = kinds.indexOf('mst') >= 0; kinds = kinds.filter(function (k) { return k !== 'mst'; });
    var mp = mst && !root.MantraMulsangText ? load('/mulsang-text.js' + MST_V) : Promise.resolve();
    if (!kinds.length) return mp;
    var first = root.MantraSceneCards ? Promise.resolve() : load('/scene-cards.js' + V);
    return first.then(function () {
      var SCC = root.MantraSceneCards; if (!SCC) return;
      return SCC.need(kinds).reduce(function (p, u) { return p.then(function () { return load(u + V); }); }, Promise.resolve());
    }).then(function () { return mp; });
  }
  function apply(d) {
    var lf = localFlags(); d = d || {};
    var kinds = Object.keys(FLAG).filter(function (k) { return lf[k] || d[FLAG[k]] === true; });
    return loadFor(kinds).then(function () { var SCC = root.MantraSceneCards; kinds.forEach(function (k) { on[k] = k === 'mst' ? !!(root.MantraMulsangText && root.MantraMulsangText.plain) : !!(SCC && SCC.ready(k)); }); attach(); return kinds.some(function (k) { return on[k]; }); });
  }
  // 켜진 그림만 장 구성(ReadingFeature.SPEC)에 붙인다 — 꺼져 있으면 장 구성은 예전 그대로(topic-deep.js attach 와 같은 방식)
  function attach(RF) {
    RF = RF || R.ReadingFeature; var S = RF && RF.SPEC; if (!S) return false;
    if (on.house) {
      var b = S.timeline_wealth_01;
      if (b && !b.parts.some(function (p) { return p.custom === 'scene:house'; })) b.parts = b.parts.concat([{ custom: 'scene:house' }]);   // 장 끝
    }
    if (on.mst) MST_AT.forEach(function (x) {
      var b = S[x[0]]; if (!b || b.parts.some(function (p) { return p.custom === 'scene:mst'; })) return;
      var part = { custom: 'scene:mst', topic: x[1] };
      if (x[2] === 'lead') { b.parts = [part].concat(b.parts); b.lead = (b.lead || 0) + 1; }   // 후킹 바로 아래
      else b.parts = b.parts.concat([part]);   // 장 끝
    });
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

  var API = { VERSION: VERSION, has: has, render: render, ready: ready, readyWithin: readyWithin, attach: attach, on: on, CHAPTERS: { timeline_wealth_01: 'scene:house', timeline_self_25: 'scene:mst', timeline_wealth_02: 'scene:mst', timeline_career_02: 'scene:mst', timeline_love_05: 'scene:mst' }, MST_AT: MST_AT };
  R.SceneBlocks = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
