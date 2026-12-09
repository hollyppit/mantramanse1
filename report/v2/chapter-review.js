// 주제 마지막 장 끝 '후기 남기기'(2026-12-09)
// 사용자: "각 주제별로 끝까지 다 읽고 나면 후기 작성할 수 있는 거 넣어. 관리자 페이지에서 확인 가능하고, 후기 작성은 해도 되고 안 해도 돼."
//   - 어느 장이 주제의 마지막 장인지는 viewer.js 가 주제 지도(S.wmap)를 만든 뒤 setLast 로 알려 준다
//   - 별점(1~5)만 골라도 되고 글은 선택. 보내면 /api/review(functions/api/review.js) → 관리자 '결제·상품 → 후기'
//   - 보낸 주제는 이 기기에 기억해 '고마워요'만 보인다. 쓰지 않아도 아무것도 막지 않는다
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var LAST = {}, SD = null, KEY = 'mt_review_done';
  var done = function () { try { return JSON.parse(root.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  var mark = function (w) { try { var d = done(); d[w] = Date.now(); root.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } };
  var STYLE = '#cr-style{}' +
    '.cr-box{margin:28px 0 8px;padding:20px 18px;border:1px solid rgba(214,182,120,.35);border-radius:14px;background:rgba(255,255,255,.03)}' +
    '.cr-box h3{margin:0 0 4px;font-size:1.08rem;color:#f1e6cf}.cr-box .cr-sub{margin:0 0 12px;font-size:.88rem;color:rgba(241,230,207,.7)}' +
    '.cr-stars{display:flex;gap:6px;margin:0 0 12px}.cr-stars button{flex:0 0 auto;width:44px;height:44px;border:1px solid rgba(214,182,120,.35);border-radius:10px;background:transparent;color:rgba(241,230,207,.35);font-size:1.45rem;line-height:1;cursor:pointer}' +
    '.cr-stars button.on{color:#e8b85c;border-color:#e8b85c;background:rgba(232,184,92,.1)}' +
    '.cr-box textarea{width:100%;box-sizing:border-box;min-height:84px;padding:10px 12px;border-radius:10px;border:1px solid rgba(214,182,120,.3);background:rgba(0,0,0,.2);color:#f1e6cf;font:inherit;font-size:16px;resize:vertical}' +
    '.cr-row{display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap}.cr-send{min-height:44px;padding:0 20px;border:0;border-radius:10px;background:#dcc08a;color:#1b1710;font-weight:700;font-size:.95rem;cursor:pointer}' +
    '.cr-send:disabled{opacity:.45;cursor:default}.cr-note{font-size:.8rem;color:rgba(241,230,207,.55)}.cr-msg{font-size:.85rem;color:#e88}.cr-thanks{margin:0;color:#f1e6cf}' +
    '.cr-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}';
  function style() { if (!root.document || root.document.getElementById('cr-style')) return; var s = root.document.createElement('style'); s.id = 'cr-style'; s.textContent = STYLE; root.document.head.appendChild(s); }
  // viewer.js: 주제별 마지막 장 { 장 id: { world, name } }, 산 주제 확인용 사주(서버로만 보내고 저장 안 함)
  function setLast(map, sd) { LAST = map || {}; if (sd) SD = sd; }
  function html(c, esc) {
    var m = c && LAST[c.id]; if (!m) return '';
    style();
    var w = esc(m.world), name = esc(m.name || '이 주제');
    if (done()[m.world]) return '<aside class="cr-box" data-cr-world="' + w + '"><p class="cr-thanks">「' + name + '」 후기를 남겨 주셔서 고마워요.</p></aside>';
    var stars = [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-cr-star="' + n + '" aria-label="별 ' + n + '개">★</button>'; }).join('');
    return '<aside class="cr-box" data-cr-world="' + w + '" data-cr-name="' + name + '">' +
      '<h3>「' + name + '」를 끝까지 읽으셨어요</h3><p class="cr-sub">어떠셨는지 남겨 주시면 더 나은 풀이를 만드는 데 써요. 쓰지 않아도 괜찮아요.</p>' +
      '<div class="cr-stars" role="group" aria-label="별점">' + stars + '</div>' +
      '<textarea maxlength="1000" placeholder="와닿은 부분이나 아쉬운 점을 적어 주세요 (선택)" aria-label="후기 내용"></textarea>' +
      '<input class="cr-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="cr-row"><button type="button" class="cr-send" disabled>후기 보내기</button><span class="cr-note">별점을 고르면 보낼 수 있어요</span></div>' +
      '<p class="cr-msg" hidden></p></aside>';
  }
  function send(box) {
    var rating = +(box.getAttribute('data-cr-rating') || 0); if (!rating) return;
    var btn = box.querySelector('.cr-send'), msg = box.querySelector('.cr-msg'), w = box.getAttribute('data-cr-world');
    btn.disabled = true; btn.textContent = '보내는 중…'; msg.hidden = true;
    var h = { 'content-type': 'application/json' }; try { var ph = R.Paywall && R.Paywall.headers && R.Paywall.headers(); if (ph && ph['x-member-token']) h['x-member-token'] = ph['x-member-token']; } catch (e) { }
    var sd = SD && SD.pillars ? { pillars: SD.pillars, gender: SD.gender } : null;
    root.fetch('/api/review', { method: 'POST', headers: h, body: JSON.stringify({ world: w, worldName: box.getAttribute('data-cr-name') || '', rating: rating, body: box.querySelector('textarea').value, website: box.querySelector('.cr-hp').value, sd: sd }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'x'); return d; }); })
      .then(function () {
        mark(w); try { if (root.mtGa) root.mtGa('review_send', { world: w, rating: rating }); } catch (e) { }
        root.document.querySelectorAll('.cr-box[data-cr-world="' + w + '"]').forEach(function (b) { b.innerHTML = '<p class="cr-thanks">후기를 남겨 주셔서 고마워요. 잘 읽어 볼게요.</p>'; });
      })
      .catch(function (e) {
        btn.disabled = false; btn.textContent = '후기 보내기'; msg.hidden = false;
        msg.textContent = e.message === 'too-many' ? '오늘은 후기를 더 보낼 수 없어요. 내일 다시 남겨 주세요.' : '보내지 못했어요. 잠시 뒤 다시 눌러 주세요.';
      });
  }
  if (root.document && root.document.addEventListener) root.document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var st = t.closest('[data-cr-star]');
    if (st) { var box = st.closest('.cr-box'), n = +st.getAttribute('data-cr-star'); box.setAttribute('data-cr-rating', n); box.querySelectorAll('[data-cr-star]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-cr-star') <= n); b.setAttribute('aria-pressed', +b.getAttribute('data-cr-star') === n ? 'true' : 'false'); }); box.querySelector('.cr-send').disabled = false; var nt = box.querySelector('.cr-note'); if (nt) nt.textContent = '글은 쓰지 않아도 돼요'; return; }
    var sb = t.closest('.cr-send'); if (sb) send(sb.closest('.cr-box'));
  });
  R.ChapterReview = { html: html, setLast: setLast };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.ChapterReview;
})(typeof window !== 'undefined' ? window : globalThis);
