/* 전체 주제 넘겨 보기(2026-12-23 사용자 "상세풀이에서 슬라이드식으로 전체 주제를 쉽게 훑게, 결제 전 본문은 블러, 궁금증이 생기게")
   장 한 개 = 한 칸. 제목 + 궁금증 한 줄(구매 창과 같은 문장, paywall.js hookOf) + 읽기·구매 버튼.
   본문 잠금 규칙(2026-12-07): 이 화면은 장 본문을 받지도 싣지도 않는다. 흐린 줄은 글자가 없는 빈 막대라 개발자 도구로 걷어도 내용이 없다. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var el = null, O = null, cur = 0, raf = 0;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // 화면에서 만드는 장은 원래 장의 id 를 함께 써서 궁금증 문장이 똑같이 반복된다 → 칸마다 다른 문장(장 id 기준). {님} 은 이름
  var HOOKS = {
    'c-char-more': '남들이 아는 모습 말고, 혼자 있을 때의 {님}은 어떤 사람일까요?',
    c00: '한 줄로 말하면 {님}은 어떤 사람일까요?',
    c01: '태어난 날에 새겨진 {님}의 성격, 어디까지 맞을까요?',
    deep_stages: '{님}에게 어울리는 별명은 뭘까요? 기운이 오르내리는 박자도 함께 봐요.',
    deep_ilju: '끌리는 사람과 잘 맞는 사람, {님}에게도 따로일까요?',
    deep_daewoon: '{님}의 10년들 가운데 힘이 실리는 칸은 어디일까요?',
    c17: '올해, {님}이 밀어붙일 일과 미뤄야 할 일은 뭘까요?',
    deep_seun: '앞으로 몇 해 가운데 {님}에게 유난히 바쁜 해는 언제일까요?',
    c18: '앞으로 열두 달, {님}이 달력에 먼저 표시해야 할 달은 언제일까요?',
    deep_wolun: '같은 해에도 잘 풀리는 달이 따로 있어요. {님}의 달은 언제일까요?',
    life_action: '{님}이 지금 버려야 할 것 하나, 뭘까요?',
    c19: '돈 안 들이고 오늘부터 바꿀 수 있는 것, {님}에게는 뭘까요?',
    deep_remedy: '왜 하필 그 방법일까요? {님}에게 그 처방이 나온 이유가 있어요.',
    deep_places: '이상하게 기운이 나는 곳이 있죠. {님}에게 맞는 곳은 어디일까요?',
    c20: '가전에도 설명서가 있는데, {님} 사용설명서에는 뭐라고 적혀 있을까요?',
    life_money_timing: '{님}의 지갑이 크게 움직이는 때는 언제일까요?',
    deep_wealth: '{님}의 돈그릇은 얼마나 크고, 어떻게 채워질까요?',
    c06: '{님}에게 맞는 일, 지금 하는 그 일이 맞을까요?',
    life_career_timing: '자리가 바뀌거나 일이 크게 움직이는 때, {님}은 언제일까요?',
    c07: '남의 성공법을 따라 하다 지친 적 있나요? {님}의 방식은 따로 있어요.',
    c09: '좋아하는 사람 앞에서 {님}은 어떻게 달라질까요?',
    life_love_timing: '{님}에게 인연이 크게 움직이는 때는 언제일까요?',
    life_marriage_who: '설렘이 지나간 뒤에도 {님} 곁에 남을 사람은 어떤 사람일까요?',
    life_marriage_timing: '결혼 이야기가 갑자기 커지는 때가 있어요. {님}은 언제일까요?',
    deep_spouse: '{님} 옆자리에 올 사람, 어떤 분위기일까요?',
    deep_marriage: '결혼 뒤의 {님}은 어떤 집에서 무엇 때문에 다투고 화해할까요?',
    c11: '유독 {님}을 지치게 하는 사람은 어떤 유형일까요?',
    life_relation_timing: '사람이 떠나고 새로 들어오는 때, {님}은 언제일까요?',
    timeline_love_compat: '{님}과 그 사람, 겉으로 맞는 걸까요 속까지 맞는 걸까요?'
  };
  function hookFor(c, name) {
    if (HOOKS[c.id]) return HOOKS[c.id].split('{님}').join(name ? name + '님' : '당신');
    return (R.Paywall && R.Paywall.hookOf && R.Paywall.hookOf(c, name)) || '「' + String(c.title || '') + '」, ' + (name ? name + '님' : '당신') + '의 답은 뭘까요?';
  }

  // open: 열려 있음 · free: 안 산 주제의 무료 첫 장 · locked: 구매 후 · unknown: 구매 정보를 아직 모름(흐리게 두고, 누르면 읽기 쪽 잠금 규칙이 판단)
  function stateOf(c) {
    var P = R.Paywall; if (!P) return 'open';
    if (P.lockOf(c)) return 'locked';
    var d = P.info(); if (!d || !d.worlds) return 'unknown';
    var w = c.editorialTopicId ? (P.TOPIC_WORLD[c.editorialTopicId] || 'w1') : null, s = w && d.worlds[w];
    return s && s.paid && !s.owned ? 'free' : 'open';
  }

  // 주제 순서대로 [{ world, index, chapter }]. 다른 장에 합쳐진 장은 뺀다
  function rows(o) {
    var out = [];
    (o.worlds || []).forEach(function (w) {
      ((o.by || {})[w.id] || []).forEach(function (i) { var c = o.chapters[i]; if (c && !c.mergedInto) out.push({ world: w, index: i, chapter: c }); });
    });
    return out;
  }

  var WIDTHS = [96, 88, 93, 71, 0, 90, 97, 84, 58];   // 0 = 문단 사이
  function veil(seed) {
    return '<div class="ts-veil" aria-hidden="true">' + WIDTHS.map(function (w, i) {
      return w ? '<i style="width:' + Math.max(40, w - (seed * 7 + i * 5) % 17) + '%"></i>' : '<br>';
    }).join('') + '</div>';
  }

  function slideHtml(r, k, list, name) {
    var c = r.chapter, st = stateOf(c), same = list.filter(function (x) { return x.world.id === r.world.id; });
    var hook = hookFor(c, name);
    var btn = st === 'locked' ? '<button type="button" class="ts-go ts-buy" data-ts-buy="' + k + '">구매하고 이 답 보기</button>'
      : '<button type="button" class="ts-go" data-ts-read="' + k + '">' + (st === 'free' ? '첫 장 무료로 읽기' : '읽기') + '</button>';
    return '<article class="ts-slide" data-ts="' + k + '" data-state="' + st + '" aria-roledescription="슬라이드" aria-label="' + esc(c.title) + '">' +
      '<div class="ts-card"><p class="ts-k">' + esc(r.world.name || '') + ' ' + (same.indexOf(r) + 1) + ' / ' + same.length + '</p>' +
      '<h3>' + esc(c.title) + '</h3><p class="ts-hook">' + esc(hook) + '</p>' +
      (st === 'open' ? '<div class="ts-space"></div>' : '<div class="ts-body">' + veil(k) + '<p class="ts-lock">' + (st === 'locked' ? '🔒 풀이는 구매하면 선명하게 열려요' : st === 'free' ? '이 장은 무료로 열어 볼 수 있어요' : '눌러서 풀이를 확인해 보세요') + '</p></div>') +
      btn + '</div></article>';
  }

  function css() {
    var doc = root.document; if (doc.getElementById('ts-style')) return;
    var s = doc.createElement('style'); s.id = 'ts-style';
    s.textContent = '.ts-root{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#0b0d16;color:#e9e4d8;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}' +
      '.ts-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px 4px}.ts-head h2{margin:0;font-size:1.02rem}' +
      '.ts-x{flex:none;width:44px;height:44px;border:0;background:none;color:#b1aca0;font-size:1.6rem;cursor:pointer}' +
      '.ts-tabs{display:flex;gap:8px;padding:4px 14px 8px;overflow-x:auto;scrollbar-width:none}.ts-tabs button{flex:none;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(205,178,122,.3);background:none;color:#b1aca0;font:inherit;font-size:.86rem;cursor:pointer}' +
      '.ts-tabs button[aria-pressed="true"]{border-color:#cdb27a;background:rgba(205,178,122,.16);color:#ebd9aa;font-weight:700}' +
      '.ts-track{flex:1;min-height:0;display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;padding:4px max(7%,calc(50% - 230px));overscroll-behavior:contain}.ts-track::-webkit-scrollbar,.ts-tabs::-webkit-scrollbar{display:none}' +
      '.ts-slide{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always;min-height:0;display:flex}' +
      '.ts-card{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;padding:20px 18px;border-radius:18px;border:1px solid rgba(205,178,122,.34);background:#111522}' +
      '.ts-k{margin:0 0 8px;font-size:.8rem;color:#cdb27a}.ts-card h3{margin:0 0 12px;font-size:1.34rem;line-height:1.45}' +
      '.ts-hook{margin:0 0 16px;font-size:1.02rem;line-height:1.7;color:#ff7a62}' +
      '.ts-body{position:relative;flex:1 0 130px;overflow:hidden;margin:0 0 14px}.ts-space{flex:1}' +
      '.ts-veil{filter:blur(5px);user-select:none}.ts-veil i{display:block;height:11px;margin:0 0 13px;border-radius:6px;background:rgba(177,172,160,.5)}.ts-veil br{display:block;content:"";margin-bottom:12px}' +
      '.ts-lock{position:absolute;left:0;right:0;top:44px;margin:0 auto;width:max-content;max-width:94%;padding:9px 14px;border-radius:999px;border:1px solid rgba(205,178,122,.4);background:rgba(11,13,22,.88);color:#ebd9aa;font-size:.84rem;text-align:center}' +
      '.ts-go{flex:none;width:100%;min-height:50px;border-radius:12px;border:1px solid #cdb27a;background:none;color:#ebd9aa;font:inherit;font-size:1rem;font-weight:700;cursor:pointer}.ts-go.ts-buy{border-color:#c8442f;background:#c8442f;color:#fff}' +
      '.ts-nav{display:flex;align-items:center;justify-content:center;gap:16px;padding:10px 14px 12px}.ts-nav button{min-height:44px;min-width:92px;border-radius:999px;border:1px solid rgba(205,178,122,.3);background:none;color:#e9e4d8;font:inherit;cursor:pointer}.ts-nav button:disabled{opacity:.35;cursor:default}.ts-nav span{min-width:6em;text-align:center;font-size:.86rem;color:#b1aca0}' +
      '@media (min-width:700px){.ts-slide{flex-basis:460px}.ts-track{padding-top:10px;padding-bottom:10px}.ts-head,.ts-tabs{justify-content:center}.ts-head h2{flex:1;text-align:center;padding-left:44px}.ts-card{max-height:620px;align-self:center;height:100%}}' +
      'html.ts-on,html.ts-on body{overflow:hidden}' +
      // 여는 단추 둘: 주제 화면의 큰 단추, 위 탭 줄의 '넘겨 보기'(옆으로 밀어도 왼쪽에 붙어 있게)
      '.ts-open{display:block;width:100%;min-height:48px;margin:0 0 12px;border-radius:12px;border:1px solid #cdb27a;background:rgba(205,178,122,.14);color:#ebd9aa;font:inherit;font-weight:700;cursor:pointer}' +
      '#wstrip [data-ws="slides"]{position:sticky;left:0;z-index:2;background:#1b2032}';
    (doc.head || doc.documentElement).appendChild(s);
  }

  var slides = function () { return el ? el.querySelectorAll('.ts-slide') : []; };
  function paintNav() {
    if (!el) return; var list = O.list, r = list[cur]; if (!r) return;
    el.querySelector('[data-ts-prev]').disabled = cur <= 0;
    el.querySelector('[data-ts-next]').disabled = cur >= list.length - 1;
    el.querySelector('.ts-count').textContent = (cur + 1) + ' / ' + list.length;
    [].forEach.call(el.querySelectorAll('[data-ts-tab]'), function (b) {
      var on = b.getAttribute('data-ts-tab') === r.world.id; b.setAttribute('aria-pressed', String(on));
      if (on) b.parentNode.scrollLeft = Math.max(0, b.offsetLeft - 60);
    });
  }
  function go(k, instant) {
    var all = slides(); if (!all.length) return;
    cur = Math.max(0, Math.min(all.length - 1, k));
    var t = el.querySelector('.ts-track'), s = all[cur];
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    O.lockScroll = Date.now() + (instant || reduce ? 60 : 500);   // 움직이는 동안 지나가는 칸이 번호를 덮어쓰지 않게
    t.scrollTo({ left: s.offsetLeft - (t.clientWidth - s.offsetWidth) / 2, behavior: instant || reduce ? 'auto' : 'smooth' });
    paintNav();
  }
  function onScroll() {
    if (raf) return;
    raf = root.requestAnimationFrame(function () {
      raf = 0; if (!el || Date.now() < O.lockScroll) return;
      var t = el.querySelector('.ts-track'), mid = t.scrollLeft + t.clientWidth / 2, best = 0, d = Infinity;
      [].forEach.call(slides(), function (s, i) { var x = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (x < d) { d = x; best = i; } });
      if (best !== cur) { cur = best; paintNav(); }
    });
  }
  function sheetOpen() { var d = root.document; return !!(d.getElementById('pw-sheet') || d.getElementById('pw-buyer-sheet')); }
  // 창(window) 단계에서 먼저 받아, 뒤에 있는 읽기 화면의 키 조작이 같이 움직이지 않게 한다
  function onKey(e) {
    if (!el || sheetOpen()) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') go(cur + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(cur - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(O.list.length - 1);
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') return;
    else { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation();
  }
  function onClick(e) {
    if (e.target.closest('[data-ts-close]')) { close(); return; }
    if (e.target.closest('[data-ts-prev]')) { go(cur - 1); return; }
    if (e.target.closest('[data-ts-next]')) { go(cur + 1); return; }
    var tab = e.target.closest('[data-ts-tab]');
    if (tab) { for (var i = 0; i < O.list.length; i++) if (O.list[i].world.id === tab.getAttribute('data-ts-tab')) { go(i); break; } return; }
    var buy = e.target.closest('[data-ts-buy]');
    if (buy) { var b = O.list[+buy.getAttribute('data-ts-buy')]; if (b) O.onBuy(b.index); return; }
    var read = e.target.closest('[data-ts-read]');
    if (read) { var r = O.list[+read.getAttribute('data-ts-read')]; if (r) { var fn = O.onRead; close(); fn(r.index); } }
  }

  function track() { return rows(O).map(function (r, k, list) { return slideHtml(r, k, list, O.name); }).join(''); }

  // o: { chapters, worlds:[{id,name}], by:{worldId:[index]}, name: 이름, start: 장 index, world: 시작 주제, onRead(index), onBuy(index) }
  function open(o) {
    close(); css();
    O = o; O.list = rows(o); O.lockScroll = 0; if (!O.list.length) { O = null; return false; }
    var doc = root.document, worlds = o.worlds.filter(function (w) { return O.list.some(function (r) { return r.world.id === w.id; }); });
    el = doc.createElement('div'); el.className = 'ts-root'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '전체 주제 넘겨 보기');
    el.innerHTML = '<div class="ts-head"><h2>옆으로 넘겨 전체 주제 보기</h2><button type="button" class="ts-x" data-ts-close aria-label="닫기">×</button></div>' +
      '<div class="ts-tabs">' + worlds.map(function (w) { return '<button type="button" data-ts-tab="' + esc(w.id) + '" aria-pressed="false">' + esc(w.name) + '</button>'; }).join('') + '</div>' +
      '<div class="ts-track">' + track() + '</div>' +
      '<div class="ts-nav"><button type="button" data-ts-prev>‹ 이전</button><span class="ts-count" aria-live="polite"></span><button type="button" data-ts-next>다음 ›</button></div>';
    el.addEventListener('click', onClick);
    el.querySelector('.ts-track').addEventListener('scroll', onScroll, { passive: true });
    doc.body.appendChild(el); doc.documentElement.classList.add('ts-on');
    root.addEventListener('keydown', onKey, true); root.addEventListener('popstate', close); root.addEventListener('resize', onResize);
    var at = 0, i;
    for (i = 0; i < O.list.length; i++) if (O.list[i].world.id === o.world) { at = i; break; }
    for (i = 0; i < O.list.length; i++) if (O.list[i].index === o.start && (!o.world || O.list[i].world.id === o.world)) { at = i; break; }
    go(at, true);
    try { el.querySelector('[data-ts-close]').focus({ preventScroll: true }); } catch (e) { }
    return true;
  }
  function onResize() { if (el) go(cur, true); }
  // 구매·로그인 정보가 뒤늦게 오면 잠금 표시만 다시 그린다(보던 칸 유지)
  function refresh() { if (!el) return; el.querySelector('.ts-track').innerHTML = track(); go(cur, true); }
  function close() {
    if (!el) return;
    root.removeEventListener('keydown', onKey, true); root.removeEventListener('popstate', close); root.removeEventListener('resize', onResize);
    el.parentNode.removeChild(el); el = null; root.document.documentElement.classList.remove('ts-on');
  }

  if (root.document && root.document.head) css();
  R.TopicSlides = { open: open, close: close, refresh: refresh, isOpen: function () { return !!el; }, rows: rows, stateOf: stateOf, slideHtml: slideHtml, hookFor: hookFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.TopicSlides;
})(typeof window !== 'undefined' ? window : globalThis);
