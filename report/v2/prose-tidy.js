/* 상세풀이 본문 글 덩어리 정리(2026-12-16 사용자 "중간중간 아직도 글만 주르륵 있는 곳이 많아 — 전 주제 가독성 있게")
 * 문장은 한 글자도 바꾸지 않고, 그려진 본문(.rd-prose 의 문단 p)만 읽기 쉬운 틀로 감싼다. 이 파일을 빼면 예전 화면 그대로다.
 *  ① 차례 목록: "첫째, / 둘째, / 셋째, …" 로 시작하는 문단은 번호 카드로 묶는다(다음 차례·소제목 전까지의 문단이 그 카드 안으로).
 *  ④ '내 사주로 더 깊게 보면'(.reading-depth, 문단마다 data-depth-key): 문단 하나를 이름표 붙은 카드 한 장으로(타고난 힘·약한 고리·자주 보이는 모습·잘 맞는 쪽·지금 10년).
 *  ② 그 밖에 문단이 3개 이상(합 260자 이상) 이어지면: 첫 문단은 '요지' 상자, 문단마다 첫 문장은 굵게, 문단 사이 간격을 넓힌다.
 *  ③ 이미 꾸며진 시기 문단(.u-p)은 건드리지 않는다. 첫 문장 굵게는 두 문장 이상인 문단에서만, 문단의 맨 앞 글자 마디(각주 같은 태그 앞)에서 문장이 끝날 때만 — 태그를 가르지 않는다.
 * 브라우저 전용. MutationObserver 로 새로 그려진 장에도 적용한다. 시험: tests/prose-tidy-sim.cjs */
(function (root) {
  'use strict';
  var doc = root.document; if (!doc || root.__proseTidy) return; root.__proseTidy = 1;
  var CSS =
    '.pt-run>p{margin-bottom:1.05em!important}' +
    '.pt-key{position:relative;margin:4px 0 16px!important;padding:13px 15px 13px 16px!important;border-radius:12px;border:1px solid rgba(224,188,116,.32);border-left:4px solid #e0bc74;background:linear-gradient(90deg,rgba(224,188,116,.12),rgba(255,255,255,.02) 75%)}' +
    '.pt-key::before{content:"요지";display:block;margin:0 0 4px;font:800 .74rem/1.2 inherit;letter-spacing:.06em;color:#e0bc74}' +
    'b.pt-lead{font-weight:800;color:#fff}' +
    '.pt-list{display:grid;gap:10px;margin:6px 0 14px}' +
    '.pt-item{position:relative;padding:13px 15px 12px 46px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.035)}' +
    '.pt-item>p{margin:0 0 .55em!important}.pt-item>p:last-child{margin-bottom:0!important}' +
    '.pt-item>p:first-of-type{font-weight:700;color:#f3e6c8;font-size:1em!important}' +
    '.pt-no{position:absolute;left:13px;top:13px;width:23px;height:23px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 .8rem/1 inherit;color:#1a1408;background:#e0bc74}' +
    '.pt-dgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:8px 0 4px}.pt-dgrid>.pt-dc:last-child:nth-child(odd){grid-column:1/-1}' +
    '.pt-dc{padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.035)}.pt-dc>p{margin:0!important}' +
    '.pt-dl{display:inline-block;margin:0 0 6px;padding:2px 9px;border-radius:999px;font:800 .76rem/1.5 inherit;background:rgba(224,188,116,.16);color:#e0bc74}' +
    '.pt-dc.k-strong{border-color:rgba(92,201,143,.4)}.pt-dc.k-strong .pt-dl{background:rgba(92,201,143,.16);color:#7fe0ab}' +
    '.pt-dc.k-weak{border-color:rgba(234,107,95,.4)}.pt-dc.k-weak .pt-dl{background:rgba(234,107,95,.16);color:#ff8f84}' +
    '.mb-skin .pt-item .mb-key,.mb-skin .pt-dc .mb-key,.mb-skin .pt-key .mb-key{font:inherit!important;font-weight:800!important;color:inherit}' +
    '@media (max-width:520px){.pt-dgrid{grid-template-columns:1fr}' +
    '}' +
    '@media (max-width:520px){.pt-item{padding:12px 13px 11px 42px}.pt-no{left:11px;top:12px}.pt-key{padding:12px 13px 12px 14px!important}}';
  function css() { if (doc.getElementById('pt-css')) return; var s = doc.createElement('style'); s.id = 'pt-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }
  var ORD = /^\s*(첫째|둘째|셋째|넷째|다섯째|여섯째|일곱째|여덟째)\s*[,·]/;
  var isPara = function (el) { return el && el.tagName === 'P' && !/seal-role-label|reading-hook|dp-note|lr-|\bu-p\b/.test(el.className || '') && (el.textContent || '').trim().length >= 25; };
  var isHead = function (el) { return ORD.test(el.textContent || ''); };
  // ③ 첫 문장 굵게: 맨 앞 글자 마디 안에서 문장이 끝나면 그 앞을 <b> 로
  function boldFirst(p) {
    if (p.__ptb || p.querySelector('b.pt-lead')) return; p.__ptb = 1;
    var t = p.firstChild; if (!t || t.nodeType !== 3) return;
    var m = /^([\s\S]{8,140}?[.!?])(\s|$)/.exec(t.nodeValue); if (!m) return;
    var rest = t.nodeValue.slice(m[1].length); if ((rest + [].slice.call(p.childNodes, 1).map(function (x) { return x.textContent; }).join('')).trim().length < 15) return;   // 한 문장짜리 문단은 통째로 굵어지니 두지 않는다
    var b = doc.createElement('b'); b.className = 'pt-lead'; b.textContent = m[1];
    p.insertBefore(b, t); t.nodeValue = rest;
  }
  function tidyCol(col) {
    if (col.__pt) return; col.__pt = 1;
    var kids = [].slice.call(col.children);
    // ① 차례 목록: 머리 문단이 2개 이상일 때
    if (kids.filter(function (k) { return isPara(k) && isHead(k); }).length >= 2) {
      var list = null, item = null, n = 0;
      kids.forEach(function (k) {
        if (isPara(k) && isHead(k)) {
          if (!list) { list = doc.createElement('div'); list.className = 'pt-list'; col.insertBefore(list, k); }
          item = doc.createElement('div'); item.className = 'pt-item'; var no = doc.createElement('span'); no.className = 'pt-no'; no.textContent = String(++n); item.appendChild(no); list.appendChild(item); item.appendChild(k); return;
        }
        if (item && isPara(k)) { item.appendChild(k); return; }
        list = null; item = null;   // 소제목·그림 등이 오면 목록을 끊는다
      });
      kids = [].slice.call(col.children);
    }
    // ② 남은 긴 문단 줄
    var run = [];
    var flush = function () {
      var chars = run.reduce(function (a, p) { return a + p.textContent.trim().length; }, 0);
      if (run.length >= 3 && chars >= 260) { run[0].classList.add('pt-key'); run.forEach(boldFirst); col.classList.add('pt-run'); }
      run = [];
    };
    kids.forEach(function (k) { if (isPara(k)) run.push(k); else flush(); }); flush();
  }
  var DL = { strong: '타고난 힘', weak: '약한 고리', band: '자주 보이는 모습', yong: '잘 맞는 쪽', luck: '지금 10년' };
  function tidyDepth(box) {
    if (box.__pt) return; var ps = [].slice.call(box.children).filter(function (p) { return p.tagName === 'P' && p.getAttribute('data-depth-key'); });
    if (ps.length < 2) return; box.__pt = 1;
    var g = doc.createElement('div'); g.className = 'pt-dgrid'; box.insertBefore(g, ps[0]);
    ps.forEach(function (p) { var k = p.getAttribute('data-depth-key'), c = doc.createElement('div'); c.className = 'pt-dc k-' + k;
      if (DL[k]) { var l = doc.createElement('span'); l.className = 'pt-dl'; l.textContent = DL[k]; c.appendChild(l); }
      c.appendChild(p); g.appendChild(c); });
  }
  function scan(rootEl) {
    css();
    [].slice.call((rootEl || doc).querySelectorAll('.reading-depth')).forEach(tidyDepth);
    [].slice.call((rootEl || doc).querySelectorAll('.rd-prose .mb-col, .rd-prose.text-reading-section:not(.mb-row)')).forEach(function (col) {
      if (col.querySelector('p')) tidyCol(col);
    });
  }
  function start() {
    scan(doc);
    try { var t = 0; new root.MutationObserver(function () { if (t) return; t = root.setTimeout(function () { t = 0; scan(doc); }, 120); }).observe(doc.body, { childList: true, subtree: true }); } catch (e) { }
  }
  root.ProseTidy = { scan: scan, tidyDepth: tidyDepth, tidyCol: tidyCol, boldFirst: boldFirst, ORD: ORD };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : globalThis);
