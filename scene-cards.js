/* 그림으로 보는 나 — 상세풀이용 카드 (2026-12-03, 운명의 타임라인에는 넣지 않음: 사용자 결정)
 *  만세력 원국 탭의 '사주 물상 풍경'(mulsang-scene.js)·'사주의 집'(saju-house-scene.js)을 명리 용어 없이(opt.plain) 보여 준다.
 *  만세력(상담자 화면)은 index.html 의 sceneCard·houseSceneCard 를 그대로 쓴다(용어 유지).
 *  스위치: mulsangScene · houseScene (만세력과 같은 스위치 — 켜져 있을 때만 그린다. 판단은 부르는 쪽)
 *  필요한 모듈: /mulsang.js · /mulsang-scene.js(물상) / /ten-god-roles.js · /saju-house.js · /saju-house-scene.js(집)
 */
(function (G) {
  'use strict';
  var VERSION = 'scene-cards-20261210-flow';
  var DEPS = { mulsang: ['/mulsang.js', '/mulsang-scene.js'], house: ['/ten-god-roles.js', '/saju-house.js', '/saju-house-scene.js'] };
  var GLOB = { '/mulsang.js': 'MantraMulsang', '/mulsang-scene.js': 'MantraMulsangScene', '/ten-god-roles.js': 'MantraTenGodRoles', '/saju-house.js': 'MantraSajuHouse', '/saju-house-scene.js': 'MantraSajuHouseScene' };
  var ESC = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // 아직 안 실린 모듈 경로만(순서 유지: 물상은 mulsang.js 먼저, 집은 ten-god-roles → saju-house → scene)
  function need(kinds) {
    var out = []; (kinds || []).forEach(function (k) { (DEPS[k] || []).forEach(function (u) { if (!G[GLOB[u]] && out.indexOf(u) < 0) out.push(u); }); });
    return out;
  }
  function ready(kind) {
    return kind === 'mulsang' ? !!(G.MantraMulsang && G.MantraMulsangScene) : kind === 'house' ? !!(G.MantraSajuHouse && G.MantraSajuHouseScene && G.MantraTenGodRoles) : false;
  }

  var CSS = '.msc{margin:14px 0;padding:14px 14px 12px;border-radius:16px;background:rgba(255,252,244,.92);border:1px solid rgba(80,60,30,.14);color:#2C2620}' +
    '.msc h4{margin:0 0 2px;font-size:1.02rem;font-weight:800;color:#2C2620}.msc .msc-note{margin:0 0 8px;font-size:.84rem;color:#6A6255}' +
    '.msc .msc-fig{margin:6px -4px 4px;border-radius:12px;overflow:hidden}.msc .msc-fig svg{display:block;width:100%;height:auto}' +
    '.msc .msc-keys{list-style:none;margin:8px 0 6px;padding:0;display:flex;flex-wrap:wrap;gap:6px}.msc .msc-keys li{font-size:.82rem;line-height:1.4;padding:4px 10px;border-radius:999px;background:#F6F0E2;color:#4A4238;border:1px solid rgba(60,50,30,.12)}' +
    '.msc .msc-head{margin:8px 0 4px;font-size:.98rem;font-weight:800;line-height:1.5;color:#2C2620}.msc .msc-line{margin:4px 0;font-size:.92rem;line-height:1.65;color:#3E372F}' +
    '.msc .msc-flow{list-style:none;margin:8px 0 0;padding:0;font-size:.92rem;line-height:1.6}.msc .msc-flow li{position:relative;padding-left:14px;margin:3px 0}.msc .msc-flow li:before{content:"";position:absolute;left:0;top:.6em;width:7px;height:7px;border-radius:50%;background:#6A5F50}.msc .msc-f-cut:before{background:#C0392B!important}.msc .msc-f-leak:before{background:#C77A1E!important}.msc .msc-f-good:before{background:#2E7D4F!important}' +
    '.msc .msc-ask{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:#F8F2E4;font-size:.9rem;line-height:1.6;color:#3E372F}.msc .msc-ask b{color:#8A5A14}' +
    '.msc-two{display:grid;gap:12px}@media (min-width:900px){.msc-two{grid-template-columns:1fr 1fr}.msc-two .msc{margin:0}}';
  function injectCss(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null); if (!doc || doc.getElementById('msc-css')) return;
    var st = doc.createElement('style'); st.id = 'msc-css'; st.textContent = CSS; (doc.head || doc.documentElement).appendChild(st);
  }

  // kind: 'mulsang' | 'house'. opt: { uid, esc, title, note } — 실패하면 '' (화면은 카드 없이 그대로)
  function card(kind, M, ch, opt) {
    opt = opt || {}; var esc = opt.esc || ESC, uid = String(opt.uid || 'c') + (kind === 'house' ? 'h' : 'm');
    try {
      if (!ready(kind) || !M || !ch || !ch.pillars) return '';
      var spec, svg, T, title, note;
      if (kind === 'mulsang') {
        var MM = G.MantraMulsang, SC = G.MantraMulsangScene;
        spec = MM.fromChart(M, ch); if (!spec) return '';
        svg = SC.svg(spec, { uid: uid, plain: true }); T = SC.text(spec, { plain: true });
        title = opt.title || '자연으로 그린 나'; note = opt.note || '태어난 여덟 글자를 하나의 풍경으로 옮겼어요';
        if (!svg || !T) return '';
        return '<section class="msc msc-mulsang sg-skip"><h4>' + esc(title) + '</h4><p class="msc-note">' + esc(note) + '</p><div class="msc-fig">' + svg + '</div>' +
          (T.keys && T.keys.length ? '<ul class="msc-keys" aria-label="한눈에 읽기">' + T.keys.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>' : '') +
          '<p class="msc-head">' + esc(T.headline) + '</p>' + (T.line ? '<p class="msc-line">' + esc(T.line) + '</p>' : '') + '</section>';
      }
      if (kind === 'house') {
        var HS = G.MantraSajuHouse, SH = G.MantraSajuHouseScene;
        spec = HS.fromChart(M, ch); if (!spec) return '';
        svg = SH.svg(spec, { uid: uid, plain: true }); T = SH.text(spec, { plain: true });
        title = opt.title || '내 사주의 집'; note = opt.note || '내 힘과 돈이 흐르는 모양을 한 채의 집으로 그렸어요';
        if (!svg || !T) return '';
        return '<section class="msc msc-house sg-skip"><h4>' + esc(title) + '</h4><p class="msc-note">' + esc(note) + '</p><div class="msc-fig">' + svg + '</div>' +
          (T.keys && T.keys.length ? '<ul class="msc-keys" aria-label="한눈에 읽기">' + T.keys.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>' : '') +
          '<p class="msc-head">' + esc(T.headline) + '</p>' + (T.sub ? '<p class="msc-line">' + esc(T.sub) + '</p>' : '') +
          (T.flow && T.flow.length ? '<ul class="msc-flow">' + T.flow.map(function (f) { return '<li class="msc-f-' + esc(f.t) + '">' + esc(f.s) + '</li>'; }).join('') + '</ul>' : '') +
          (T.scene ? '<p class="msc-ask"><b>이런 적 있지 않나요?</b> ' + esc(T.scene) + '</p>' : '') + '</section>';
      }
    } catch (e) { }
    return '';
  }
  // (sg-skip: 신호 색(signal-colors.js)으로 좋고나쁨을 칠하지 않는다 — 무료 화면은 등급을 숨김)
  // 화면에 넣은 뒤 부른다: 처음 보일 때만 등장 연출(.mss-live, 4초 — 그림 안 CSS), 화면 밖이면 멈춤(.mss-paused). 사주의 집 svg 도 mss 클래스
  var io = null;
  function watch(scope) {
    try {
      var els = [].slice.call((scope || G.document).querySelectorAll('svg.mss:not([data-mssw])')); if (!els.length) return;
      els.forEach(function (x) { x.setAttribute('data-mssw', '1'); x.classList.add('mss-live'); setTimeout(function () { x.classList.remove('mss-live'); }, 4000); });
      if (!G.IntersectionObserver) return;
      if (!io) io = new G.IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('mss-paused', !e.isIntersecting); }); }, { rootMargin: '80px' });
      els.forEach(function (x) { io.observe(x); });
    } catch (e) { }
  }

  var api = { VERSION: VERSION, DEPS: DEPS, need: need, ready: ready, card: card, injectCss: injectCss, watch: watch, CSS: CSS };
  G.MantraSceneCards = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
