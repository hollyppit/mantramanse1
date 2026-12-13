/* 상세풀이 읽기 화면 정리(2026-12-01, 사용자 요청 "상세풀이도 사용자 입장에서 직관적으로 — 화면 구성부터")
 * 본문 문장·계산은 건드리지 않고, 그려진 화면만 읽기 쉽게 접는다. 이 파일을 빼면 예전 화면 그대로다.
 *  ① 시기 목록(대운·세운·월운 지도의 .dp-tl 카드가 4장 이상): '지금' 카드와 그다음 카드만 펼치고,
 *     나머지는 머리줄(시기 · 간지 · 한 줄 요약)만 보이게 접는다. 머리줄을 누르면 펼쳐진다.
 *  ② '계산과 풀이의 연결'(data-seal-stage="basis") 장면: 제목 한 줄만 보이고 누르면 근거가 펼쳐진다.
 *  ③ 모바일 장 머리(종합풀이·주제 탭·진행 막대): 설명 줄을 줄이고 주제 탭은 한 줄 가로 넘김.
 * 브라우저 전용. MutationObserver 로 새로 그려진 장에도 적용한다. */
(function (root) {
  'use strict';
  var doc = root.document; if (!doc || root.__readerTidy) return; root.__readerTidy = 1;
  var CSS =
    // ① 시기 카드 접기
    '.dp-tl.tt-fold .dp-tlb,.dp-tl.tt-fold .dp-bar,.dp-tl.tt-fold .dp-tags,.dp-tl.tt-fold .dp-chips{display:none!important}' +
    '.dp-tl.tt-tog{cursor:pointer}.dp-tl.tt-tog .dp-tlh::after{content:"펼치기 ▾";margin-left:8px;font-size:.74rem;font-weight:600;opacity:.6}' +
    '.dp-tl.tt-tog:not(.tt-fold) .dp-tlh::after{content:"접기 ▴"}' +
    '.dp-tl.tt-fold{padding-top:8px!important;padding-bottom:8px!important}' +
    '.dp-tl.tt-tog:focus-visible{outline:2px solid #D5B97F;outline-offset:2px}' +
    // ② 근거 장면 접기
    'section[data-seal-stage="basis"].tt-bfold>*:not(.seal-role-label){display:none!important}' +
    'section[data-seal-stage="basis"] .seal-role-label.tt-btn{cursor:pointer;display:block!important;width:auto!important;min-height:44px;margin:0;padding:10px 0!important;line-height:1.5}' +
    'section[data-seal-stage="basis"] .seal-role-label.tt-btn::after{content:" · 펼쳐 보기 ▾";font-size:.82rem;font-weight:600;opacity:.7;white-space:nowrap}' +
    'section[data-seal-stage="basis"]:not(.tt-bfold) .seal-role-label.tt-btn::after{content:" · 접기 ▴"}' +
    'section[data-seal-stage="basis"] .seal-role-label.tt-btn:focus-visible{outline:2px solid #D5B97F;outline-offset:2px}' +
    // ③ 모바일 장 머리
    '.tt-pcn{display:block;margin:.4em 0 .15em;font-weight:700;font-size:1.06em;color:#E8D3A2;line-height:1.45}' +
    '@media (max-width:640px){' +
      '.seal-topic-header .seal-topic-kicker,.seal-topic-header .seal-book-intro>p{display:none!important}' +
      '.seal-topic-header .seal-book-intro h2{margin:0 0 6px!important;font-size:1.25rem!important}' +
      '.seal-topic-header .seal-topic-tabs{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;gap:6px;scrollbar-width:none;padding-bottom:2px}' +
      '.seal-topic-header .seal-topic-tabs::-webkit-scrollbar{display:none}' +
      '.seal-topic-header .seal-topic-tabs button{flex:0 0 auto;white-space:nowrap}' +
      '.seal-topic-header .seal-book-count{margin:6px 0 2px!important;font-size:.8rem!important}' +
    '}';
  function css() { if (doc.getElementById('tt-css')) return; var s = doc.createElement('style'); s.id = 'tt-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }
  function toggleCard(c) { var f = c.classList.toggle('tt-fold'); c.setAttribute('aria-expanded', String(!f)); }
  function tidyList(box) {
    if (box.__tt) return; var cards = [].slice.call(box.children).filter(function (c) { return c.classList && c.classList.contains('dp-tl') && c.querySelector('.dp-tlb'); });
    if (cards.length < 4) return; box.__tt = 1;
    var now = -1; cards.forEach(function (c, i) { if (now < 0 && c.classList.contains('now')) now = i; });
    var keep = now >= 0 ? [now, now + 1] : [0, 1];
    cards.forEach(function (c, i) {
      c.classList.add('tt-tog'); c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0');
      if (keep.indexOf(i) < 0) c.classList.add('tt-fold');
      c.setAttribute('aria-expanded', String(!c.classList.contains('tt-fold')));
    });
  }
  function tidyBasis(sec) {
    if (sec.__tt) return; var lab = sec.querySelector(':scope > .seal-role-label'); if (!lab || sec.children.length < 2) return;
    sec.__tt = 1; sec.classList.add('tt-bfold'); lab.classList.add('tt-btn'); lab.setAttribute('role', 'button'); lab.setAttribute('tabindex', '0'); lab.setAttribute('aria-expanded', 'false');
  }
  // 장소 추천 장(place-chapters.js): '① 이름 — 설명' 문단의 이름을 굵은 한 줄로(모바일에서 후보끼리 눈에 띄게)
  function tidyPlace(p) {
    if (p.__tt) return; var t = p.firstChild; if (!t || t.nodeType !== 3 || !/^\s*[①②③④⑤⑥] [^—]{1,40} — /.test(t.nodeValue)) return;
    p.__tt = 1; var m = /^(\s*[①②③④⑤⑥] [^—]{1,40}) — /.exec(t.nodeValue), b = doc.createElement('strong'); b.className = 'tt-pcn'; b.textContent = m[1].trim();
    t.nodeValue = t.nodeValue.slice(m[0].length); p.insertBefore(b, t);
  }
  function scan(rootEl) {
    var r = rootEl && rootEl.querySelectorAll ? rootEl : doc;
    var boxes = new Set(); [].forEach.call(r.querySelectorAll('.dp-tl'), function (c) { if (c.parentNode) boxes.add(c.parentNode); });
    boxes.forEach(tidyList);
    [].forEach.call(r.querySelectorAll('section[data-seal-stage="basis"]'), tidyBasis);
    [].forEach.call(r.querySelectorAll('.rd-sec p'), tidyPlace);
  }
  function act(t) {
    var card = t.closest && t.closest('.dp-tl.tt-tog');
    if (card && !t.closest('a,button:not(.tt-x),.tn,.tip,[data-seal-goto]')) { toggleCard(card); return true; }
    var lab = t.closest && t.closest('section[data-seal-stage="basis"] .seal-role-label.tt-btn');
    if (lab) { var sec = lab.parentNode, f = sec.classList.toggle('tt-bfold'); lab.setAttribute('aria-expanded', String(!f)); return true; }
    return false;
  }
  function init() {
    css(); scan(doc);
    doc.addEventListener('click', function (e) { act(e.target); });
    doc.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target && (e.target.matches('.dp-tl.tt-tog') || e.target.matches('.seal-role-label.tt-btn'))) { e.preventDefault(); act(e.target); } });
    var pending = false;
    new MutationObserver(function () { if (pending) return; pending = true; (root.requestAnimationFrame || setTimeout)(function () { pending = false; scan(doc); }); }).observe(doc.getElementById('chapter') || doc.body, { childList: true, subtree: true }); // 2026-12-07: 본문(#chapter)만 지켜본다(없으면 body)
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
