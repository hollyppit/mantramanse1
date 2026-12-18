/* 신년운세 '명부 조항' 테마(2026-12-18 사용자 "신년운세도 다 통일했어?") — 주제별 상세풀이(report/v2/seal-reader.js articles)와 같은 모양.
   문단·글 카드를 왼쪽 第N條 + 작은 이름표 + 명조 제목(첫 문장) + 회색 본문으로 옮겨 담는다. 글자는 옮기기만 하고 바꾸지 않는다.
   지수 막대·네 분야 칸·달 칩·열두 달 띠·괘·원문 서찰·근거 접기·잠금·뮤직비디오 카드는 그대로 둔다. 겉모양은 newyear-articles.css. */
(function (root) {
  'use strict';
  var D = '零一二三四五六七八九';
  function han(n) { return n < 10 ? D[n] : (n < 20 ? '' : D[Math.floor(n / 10)]) + '十' + (n % 10 ? D[n % 10] : ''); }
  // 첫 문장. 따옴표로 끝난 뒤 '… 하는 날'처럼 말이 이어지면 문장 끝으로 보지 않는다
  var SENT = /^[\s\S]+?[.!?](?=\s+\S)/;
  function has(el, c) { return el.classList && el.classList.contains(c); }
  function articles(stage) {
    var doc = stage.ownerDocument, no = 0, cur = null;
    function el(tag, cls, text) { var e = doc.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }
    function row(before, tone) {
      var r = el('div', 'na-row' + (tone ? ' ' + tone : '')), n = el('span', 'na-no', '第' + han(++no) + '條'), c = el('div', 'na-col');
      n.setAttribute('aria-hidden', 'true'); r.appendChild(n); r.appendChild(c); before.parentNode.insertBefore(r, before); cur = c; return c;
    }
    // 첫 문장을 제목으로 떼어 낸다(굵은 첫 문장이 이미 있으면 그것)
    function headOf(p) {
      var h = el('h4', 'na-h'), lead = p.firstChild && p.firstChild.nodeType === 1 && has(p.firstChild, 'ny-lead') ? p.firstChild : null;
      if (lead) { while (lead.firstChild) h.appendChild(lead.firstChild); lead.remove(); }
      else {
        var m = SENT.exec(p.textContent), left = m ? m[0].length : Infinity, w = doc.createTreeWalker(p, 4), t, rg = doc.createRange(); rg.setStart(p, 0); rg.setEnd(p, p.childNodes.length);
        if (m) while ((t = w.nextNode())) { if (left <= t.length) { rg.setEnd(t, left); break; } left -= t.length; }
        h.appendChild(rg.extractContents());
      }
      if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.data = p.firstChild.data.replace(/^\s+/, '');
      return h;
    }
    function putP(col, p) { col.appendChild(headOf(p)); p.className = 'na-p'; if (p.textContent.trim() || p.querySelector('img')) col.appendChild(p); else p.remove(); }
    function kick(col, text, tone, badge) {
      if (!text && !badge) return; var k = el('p', 'na-k', text);
      if (tone === 'is-warn') { var bn = el('span', 'na-ban'), gm = el('i', '', '禁 · '); gm.setAttribute('aria-hidden', 'true'); bn.appendChild(gm); bn.appendChild(doc.createTextNode(badge || '주의')); k.appendChild(bn); } else if (badge) k.appendChild(el('span', 'na-ok', badge));
      col.appendChild(k);
    }
    function card(x) {
      var tone = has(x, 'is-warn') ? 'is-warn' : has(x, 'is-good') ? 'is-good' : '', col = row(x, tone), k = x.querySelector('.ny-card-k'), vb = k && k.querySelector('.ny-vb'), badge = vb ? vb.textContent : '', key = x.querySelector('.ny-vk');
      if (vb) vb.remove(); var kt = k ? k.textContent : ''; if (k) k.remove();
      if (x.querySelector('.ny-ul')) { col.appendChild(el('h4', 'na-h', kt)); }
      else kick(col, kt, tone, badge);
      var first = x.firstElementChild;
      if (key) { var h = el('h4', 'na-h'); while (key.firstChild) h.appendChild(key.firstChild); key.remove(); col.appendChild(h); }
      else if (first && first.tagName === 'P') putP(col, first);
      while (x.firstChild) col.appendChild(x.firstChild);
      x.remove();
    }
    function box(x) {
      var col = row(x), t = x.querySelector('.ny-rows-t'); if (t) { col.appendChild(el('h4', 'na-h', t.textContent)); t.remove(); }
      col.appendChild(x);
    }
    function walk(box0) {
      cur = null;
      Array.prototype.slice.call(box0.children).forEach(function (x) { one(x); });
      cur = null;
    }
    function one(x) {
      var c = x.classList;
      if (c.contains('ny-vgrid') || c.contains('ny-gq')) { Array.prototype.slice.call(x.children).forEach(function (y) { x.parentNode.insertBefore(y, x); one(y); }); x.remove(); return; }
      if (c.contains('ny-sec') || c.contains('ny-pk') || c.contains('ny-month')) return walk(x);
      if (c.contains('ny-card')) return card(x);
      if (c.contains('ny-rows') || c.contains('ny-tips') || c.contains('ny-qbox') || c.contains('ny-four') || c.contains('ny-year') || c.contains('ny-howto')) { box(x); cur = null; return; }
      if ((c.contains('ny-chips') || c.contains('ny-vnote')) && cur) { cur.appendChild(x); return; }
      if (x.tagName === 'P' && c.contains('ny-p') && !c.contains('note') && !(c.contains('tojeong') && !c.contains('plain'))) {
        var many = SENT.test(x.textContent), hook = c.contains('hook');
        // 한 문장짜리 문단은 앞 '문단' 조항에 이어 붙인다(한 줄마다 조항이 생기지 않게). 장면·할 일 카드 뒤나 상황 문단은 새 조항. 후킹 문장은 늘 새 조항의 제목
        if (cur && !hook && (cur.na === 'hook' || cur.na === 'p' && !many && !c.contains('situation'))) { cur.na = 'p'; x.className = 'na-p'; cur.appendChild(x); return; }
        var col = row(x); if (hook) { var h = el('h4', 'na-h'); while (x.firstChild) h.appendChild(x.firstChild); x.remove(); col.appendChild(h); col.na = 'hook'; } else { putP(col, x); col.na = 'p'; }
        return;
      }
      cur = null;
    }
    walk(stage); return no;
  }
  root.NewyearArticles = { apply: articles, han: han };
})(typeof window !== 'undefined' ? window : globalThis);
