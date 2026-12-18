/* 신년운세 '명부 조항' 테마(2026-12-18 사용자 "신년운세도 다 통일했어?") — 주제별 상세풀이(report/v2/seal-reader.js articles)와 같은 색·글꼴.
   2026-12-18 2차(사용자 "신년운세 장은 좀 더 읽기 편하게 구성해 봐"): 문단마다 조항을 만들었더니 총운 하나에 큰 제목이 26개 나란히 서서 무엇이 중요한지 안 보였다.
   → 조항은 '소제목 칸' 하나에 하나(第N條 + 소제목). 그 안에서 첫 문장만 큰 제목, 나머지는 본문·작은 제목·장면·할 일로 층을 낮춘다.
   글자는 옮기기만 하고 바꾸지 않는다. 지수 막대·네 분야 칸·달 칩·열두 달 띠·원문 서찰·근거 접기는 그 모양 그대로 조항 안에 넣는다. 겉모양은 newyear-articles.css. */
(function (root) {
  'use strict';
  var D = '零一二三四五六七八九';
  function han(n) { return n < 10 ? D[n] : (n < 20 ? '' : D[Math.floor(n / 10)]) + '十' + (n % 10 ? D[n % 10] : ''); }
  // 첫 문장. 따옴표로 끝난 뒤 '… 하는 날'처럼 말이 이어지면 문장 끝으로 보지 않는다
  var SENT = /^[\s\S]+?[.!?](?=\s+\S)/;
  // 두 문장 이상인지. 「 안에서 문장이 끝나면(옛 글귀 인용) 나누지 않는다
  function splits(t) { var m = SENT.exec(t); return !!m && (m[0].split('「').length === m[0].split('」').length); }
  var BOX = ['ny-rows', 'ny-tips', 'ny-qbox', 'ny-four', 'ny-year'], WHOLE = ['ny-gauge', 'ny-tones', 'ny-help', 'ny-verse', 'ny-words', 'ny-chips', 'ny-vnote', 'ny-pk-d'];
  function has(el, c) { return el.classList && el.classList.contains(c); }
  function any(el, l) { return l.some(function (c) { return has(el, c); }); }
  function articles(stage) {
    var doc = stage.ownerDocument, no = 0, A = null;   // A: 지금 쓰고 있는 조항 { col, head: 큰 제목이 이미 있는지 }
    function el(tag, cls, text) { var e = doc.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }
    function row(before, tone, title) {
      var r = el('div', 'na-row' + (tone ? ' ' + tone : '')), n = el('span', 'na-no', '第' + han(++no) + '條'), c = el('div', 'na-col');
      n.setAttribute('aria-hidden', 'true'); r.appendChild(n); r.appendChild(c); before.parentNode.insertBefore(r, before);
      if (title) { title.classList.add('na-t'); c.appendChild(title); }
      A = { col: c, head: false }; return c;
    }
    // 첫 문장을 떼어 낸다(굵은 첫 문장이 이미 있으면 그것)
    function headOf(p, tag, cls) {
      var h = el(tag, cls), lead = p.firstChild && p.firstChild.nodeType === 1 && has(p.firstChild, 'ny-lead') ? p.firstChild : null;
      if (lead) { while (lead.firstChild) h.appendChild(lead.firstChild); p.removeChild(lead); }
      else {
        var m = splits(p.textContent) ? SENT.exec(p.textContent) : null, left = m ? m[0].length : Infinity, w = doc.createTreeWalker(p, 4), t, rg = doc.createRange(); rg.setStart(p, 0); rg.setEnd(p, p.childNodes.length);
        if (m) while ((t = w.nextNode())) { if (left <= t.length) { rg.setEnd(t, left); break; } left -= t.length; }
        h.appendChild(rg.extractContents());
      }
      if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.data = p.firstChild.data.replace(/^\s+/, '');
      return h;
    }
    function drop(x) { if (x.parentNode) x.parentNode.removeChild(x); }
    function body(col, p) { p.className = 'na-p'; if (p.textContent.trim() || p.querySelector('img')) col.appendChild(p); else drop(p); }
    function plain(p) { var l = p.firstChild; if (l && l.nodeType === 1 && has(l, 'ny-lead')) { while (l.firstChild) p.insertBefore(l.firstChild, l); p.removeChild(l); } }
    // 문단: 조항의 첫 문단은 첫 문장을 큰 제목으로, 뒤 문단은 두 문장 이상이면 작은 제목 + 본문, 한 문장이면 본문
    function para(x) {
      var col = A.col, many = splits(x.textContent);
      if (!A.head) { A.head = true; col.appendChild(headOf(x, 'h4', 'na-h')); A.bare = !x.textContent.trim(); return body(col, x); }
      if (A.bare && !has(x, 'hook')) { A.bare = false; plain(x); return body(col, x); }   // 큰 제목이 한 문장뿐이면 바로 다음 문단이 그 본문
      if (has(x, 'hook') || many || A.card) { A.card = false;
        // ↑ 카드 뒤에 오는 문단은 이야기가 바뀌는 자리라 한 문장이라도 작은 제목으로
        var s = el('div', 'na-sub'), m = /^(\S{1,4}) — /.exec(x.textContent);
        if (m && !x.firstElementChild) { x.textContent = x.textContent.slice(m[0].length); s.appendChild(el('p', 'na-k', m[1])); }
        s.appendChild(headOf(x, 'h5', 'na-s')); col.appendChild(s); return body(s, x); }
      plain(x); body(col, x);
    }
    // 카드(이런 장면·이렇게 해 보세요·좋은 점·조심할 점·솔직 판정·마음 다루기): 왼쪽 색 줄 + 작은 이름표
    function card(x) {
      A.bare = false; A.card = true;
      var tone = has(x, 'is-warn') ? 'is-warn' : has(x, 'is-good') ? 'is-good' : '', s = el('div', 'na-sub na-card' + (tone ? ' ' + tone : '')), k = x.querySelector('.ny-card-k'), vb = k && k.querySelector('.ny-vb'), key = x.querySelector('.ny-vk');
      if (k) { var kp = el('p', 'na-k'), badge = vb ? vb.textContent : ''; if (vb) drop(vb); kp.textContent = k.textContent;
        if (badge) { var b = el('span', tone === 'is-warn' ? 'na-ban' : 'na-ok', badge); kp.appendChild(b); } drop(k); s.appendChild(kp); }
      if (key) { var h = el('h5', 'na-s'); while (key.firstChild) h.appendChild(key.firstChild); drop(key); s.appendChild(h); }
      else if (x.firstElementChild && x.firstElementChild.tagName === 'P') { plain(x.firstElementChild); x.firstElementChild.className = 'na-p'; }
      while (x.firstChild) s.appendChild(x.firstChild);
      A.col.appendChild(s); drop(x);
    }
    function box(x) {
      A.bare = false; A.card = true;
      var s = el('div', 'na-sub'), t = x.querySelector('.ny-rows-t'); if (t) { s.appendChild(el('h5', 'na-s', t.textContent)); drop(t); }
      s.appendChild(x); A.col.appendChild(s);
    }
    function fill(x) {   // 조항 안에 한 덩어리 넣기
      if (has(x, 'ny-vgrid') || has(x, 'ny-gq')) { Array.prototype.slice.call(x.children).forEach(fill); return drop(x); }
      if (has(x, 'ny-card')) return card(x);
      if (any(x, BOX)) return box(x);
      if (x.tagName === 'P' && has(x, 'ny-p') && !has(x, 'note') && !(has(x, 'tojeong') && !has(x, 'plain'))) return para(x);
      A.col.appendChild(x);   // 지수 막대·띠·서찰·근거 접기·안내 글
    }
    function kids(x) { return Array.prototype.slice.call(x.children); }
    function inArticle(x) { return has(x, 'ny-card') || has(x, 'ny-vgrid') || has(x, 'ny-gq') || any(x, BOX) || x.tagName === 'P' && has(x, 'ny-p') && !has(x, 'note') || A && (any(x, WHOLE) || has(x, 'ny-basis') || has(x, 'ny-saju')); }
    // 소제목이 있는 칸(ny-sec·ny-pk)은 칸 하나가 조항 하나
    function section(x) {
      var ks = kids(x), t = ks.filter(function (k) { return has(k, 'ny-sec-t') || has(k, 'ny-pk-t'); })[0] || null;
      row(ks[0], has(x, 'ny-pk') ? (has(x, 'is-warn') ? 'is-warn' : 'is-good') : '', t);
      ks.forEach(function (k) { if (k !== t) fill(k); }); A = null;
    }
    // 소제목 없이 이어지는 글(장의 첫머리·월 카드)은 이어진 만큼이 조항 하나
    function walk(box0, name) {
      A = null;
      kids(box0).forEach(function (x) {
        if (has(x, 'ny-sec') || has(x, 'ny-pk')) return section(x);
        if (has(x, 'ny-month')) { walk(x, '이달의 흐름'); A = null; return; }
        if (!inArticle(x)) { A = null; return; }
        var t = any(x, BOX) && x.querySelector('.ny-rows-t');
        if (t) { row(x, '', t); A.head = true; A.card = true; A.col.appendChild(x); return; }   // 제목이 있는 상자(분기별로 할 일·올해를 한 장으로·이달 네 가지)는 따로 조항 하나
        if (!A) { row(x, '', el('h3', '', name || '한마디로')); name = '덧붙이면'; } fill(x);
      });
      A = null;
    }
    walk(stage, '한마디로'); return no;
  }
  root.NewyearArticles = { apply: articles, han: han };
})(typeof window !== 'undefined' ? window : globalThis);
