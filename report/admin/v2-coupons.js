/* 관리자 '결제·상품' 화면의 쿠폰 카드(2026-12-08). 서버: /api/commerce/coupon-admin (functions/api/commerce/coupon-admin.js)
   - 쿠폰 만들기: 직접 코드 한 장 또는 무작위 여러 장(CSV 내려받기). 종류: 무료·퍼센트·금액 할인
   - 설정: 쿠폰을 쓸 수 있는 최소 상품 가격(이보다 싼 상품에는 어떤 쿠폰도 안 됨)·할인 뒤 최소 결제 금액
   - 목록: 사용 수·결제 대기(30분 예약)·켜기/끄기·사용 기록 */
(function () {
  'use strict';
  var pw = '', box = null, S = { d: null, msg: '', err: false, made: null, kind: 'percent', q: '' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  var who = function () { try { return localStorage.getItem('iching_reviewer') || ''; } catch (e) { return ''; } };
  var kstDay = function (t) { if (!t) return ''; var d = new Date(Date.parse(t) + 9 * 3600000); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };
  var kstAt = function (t) { if (!t) return ''; var d = new Date(Date.parse(t) + 9 * 3600000); return isNaN(d) ? '' : d.toISOString().slice(0, 16).replace('T', ' '); };
  function api(method, body, qs) {
    return fetch('/api/commerce/coupon-admin' + (qs || ''), { method: method, headers: { authorization: 'Bearer ' + pw, 'content-type': 'application/json', 'x-reviewer': encodeURIComponent(who()) }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || ('오류 ' + r.status)); return d; }); });
  }
  function what(c) { return c.kind === 'free' ? '무료' : c.kind === 'percent' ? c.value + '% 할인' : won(c.value) + ' 할인'; }
  function draw() {
    if (!box) return;
    var d = S.d;
    if (!d) { box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0;color:var(--gold)">쿠폰</h3><p class="muted">불러오는 중…</p></div>'; return; }
    var st = d.settings || {}, prods = (d.products || []).filter(function (p) { return p.price > 0; });
    var okProds = prods.filter(function (p) { return p.price >= (st.minPrice || 0); }), noProds = prods.filter(function (p) { return p.price < (st.minPrice || 0); });
    var note = d.error === 'no-table' ? '<p style="color:#e88">쿠폰 표가 아직 없습니다. DB 마이그레이션(20261208_commerce_coupons)을 적용해야 만들 수 있어요.</p>' : d.error ? '<p style="color:#e88">쿠폰 목록을 불러오지 못했습니다.</p>' : '';
    var made = S.made ? '<div class="card" style="margin:10px 0;background:rgba(120,200,140,.08)"><b>' + S.made.codes.length + '장 만들었습니다</b>' + (S.made.codes.length > 1 ? ' <button class="btn" id="cpCsv">CSV 내려받기</button> <button class="btn" id="cpCopy">전체 복사</button>' : ' <button class="btn" id="cpCopy">복사</button>') +
      '<div style="font-family:monospace;margin-top:6px;max-height:140px;overflow:auto;word-break:break-all">' + S.made.codes.map(esc).join('<br>') + '</div></div>' : '';
    var q = S.q.trim().toUpperCase(), list = (d.coupons || []).filter(function (c) { return !q || c.code.indexOf(q) >= 0 || String(c.memo || '').toUpperCase().indexOf(q) >= 0 || String(c.batch || '').indexOf(q) >= 0; });
    var name = function (id) { var p = (d.products || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : id; };
    var rows = list.slice(0, 200).map(function (c) {
      var limit = c.max_uses ? c.used + ' / ' + c.max_uses : c.used + '';
      var period = (c.starts_at ? kstDay(c.starts_at) : '') + (c.starts_at || c.ends_at ? ' ~ ' : '') + (c.ends_at ? kstDay(new Date(Date.parse(c.ends_at) - 1).toISOString()) : '');
      var ended = c.ends_at && Date.parse(c.ends_at) <= Date.now(), full = c.max_uses && c.used >= c.max_uses;
      return '<tr' + (!c.active || ended || full ? ' style="opacity:.55"' : '') + '><td style="font-family:monospace">' + esc(c.code) + '</td><td>' + esc(what(c)) + '</td><td class="muted" style="font-size:.8rem">' + (c.products && c.products.length ? c.products.map(function (id) { return esc(name(id)); }).join(', ') : '전체') + '</td>' +
        '<td style="text-align:right">' + limit + (c.holding ? ' <span class="muted" title="결제창을 연 채 30분 동안 잡아 둔 몫">(+' + c.holding + ' 결제 중)</span>' : '') + '</td><td class="muted" style="font-size:.8rem">' + (c.per_user > 1 ? '1인 ' + c.per_user + '회' : '1인 1회') + '</td>' +
        '<td class="muted" style="font-size:.8rem">' + (period || '기간 없음') + (ended ? ' <b>끝남</b>' : '') + '</td><td class="muted" style="font-size:.8rem">' + esc(c.memo || '') + (c.batch ? '<br><span title="같이 만든 묶음">' + esc(c.batch) + '</span>' : '') + '</td>' +
        '<td style="white-space:nowrap"><button class="btn" data-cp-toggle="' + esc(c.code) + '" data-on="' + (c.active ? '0' : '1') + '">' + (c.active ? '끄기' : '켜기') + '</button>' + (c.used || c.holding ? ' <button class="btn" data-cp-uses="' + esc(c.code) + '">기록</button>' : '') + '</td></tr>' +
        (S.uses && S.uses.code === c.code ? '<tr><td colspan="8"><div class="muted" style="font-size:.8rem">' + (S.uses.list.length ? S.uses.list.map(function (u) { return esc(kstAt(u.used_at || u.created_at)) + ' · ' + (u.status === 'used' ? '사용' : '결제 중') + ' · 주문 ' + esc(u.order_id) + ' · 회원 ' + esc(u.member); }).join('<br>') : '기록 없음') + '</div></td></tr>' : '');
    }).join('');
    box.innerHTML = '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--gold)">쿠폰</h3>' + note +
      '<p class="muted" style="margin:0 0 8px;font-size:.85rem">손님이 구매 창에 코드를 넣으면 서버가 금액을 다시 계산해 결제창을 엽니다. 무료 쿠폰은 결제창 없이 바로 열려요. 결제창을 닫으면 쿠폰은 쓰이지 않고 남습니다.</p>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><b style="font-size:.9rem">설정</b>' +
      '<label class="muted">쿠폰 쓸 수 있는 최소 상품 가격 <input type="number" id="cpMinPrice" min="0" step="100" style="width:90px" value="' + esc(st.minPrice) + '">원</label>' +
      '<label class="muted">할인 뒤 최소 결제 금액 <input type="number" id="cpMinPay" min="0" step="100" style="width:80px" value="' + esc(st.minPay) + '">원</label><button class="btn" id="cpSaveSet">설정 저장</button></div>' +
      '<p class="muted" style="margin:0 0 10px;font-size:.82rem">쿠폰 가능: ' + (okProds.map(function (p) { return esc(p.name) + ' ' + won(p.price); }).join(' · ') || '없음') + (noProds.length ? '<br>쿠폰 안 됨(너무 싼 상품): ' + noProds.map(function (p) { return esc(p.name) + ' ' + won(p.price); }).join(' · ') : '') + '</p>' +
      '<details' + (S.openForm ? ' open' : '') + ' id="cpForm"><summary><b>쿠폰 만들기</b></summary><div style="display:grid;gap:8px;margin-top:8px;max-width:640px">' +
      '<div class="row" style="gap:10px;flex-wrap:wrap"><label><input type="radio" name="cpKind" value="free"' + (S.kind === 'free' ? ' checked' : '') + '> 무료(100%)</label><label><input type="radio" name="cpKind" value="percent"' + (S.kind === 'percent' ? ' checked' : '') + '> 퍼센트 할인</label><label><input type="radio" name="cpKind" value="amount"' + (S.kind === 'amount' ? ' checked' : '') + '> 금액 할인</label>' +
      (S.kind === 'free' ? '' : '<input type="number" id="cpValue" min="1" style="width:100px" placeholder="' + (S.kind === 'percent' ? '50' : '3000') + '"> ' + (S.kind === 'percent' ? '%' : '원')) + '</div>' +
      '<div><span class="muted">쓸 수 있는 상품</span> <span class="muted" style="font-size:.8rem">(안 고르면 쿠폰 가능한 상품 전체)</span><div class="row" style="gap:10px;flex-wrap:wrap">' + okProds.map(function (p) { return '<label><input type="checkbox" data-cp-prod="' + esc(p.id) + '"> ' + esc(p.name) + '</label>'; }).join('') + '</div></div>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="muted">사용 기간</span><input type="date" id="cpStarts"> ~ <input type="date" id="cpEnds"><span class="muted" style="font-size:.8rem">(비우면 제한 없음, 한국 날짜·끝 날 밤 12시까지)</span></div>' +
      '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><label class="muted">전체 사용 한도 <input type="number" id="cpMax" min="1" style="width:90px" placeholder="무제한"></label><label class="muted">한 사람당 <input type="number" id="cpPer" min="1" max="100" value="1" style="width:60px">회</label></div>' +
      '<label class="muted">메모 <input id="cpMemo" maxlength="80" style="width:280px" placeholder="예: 12월 인스타 이벤트"></label>' +
      '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><label><input type="radio" name="cpHow" value="one" checked> 코드 직접 정하기</label> <input id="cpCode" maxlength="24" style="width:180px;text-transform:uppercase" placeholder="NEWYEAR50">' +
      '<label><input type="radio" name="cpHow" value="many"> 무작위로</label> <input type="number" id="cpCount" min="1" max="500" value="10" style="width:70px">장 · 앞글자 <input id="cpPrefix" maxlength="12" style="width:100px;text-transform:uppercase" placeholder="EVENT"></div>' +
      '<div><button class="btn" id="cpMake">만들기</button></div></div></details>' + made +
      '<div class="row" style="gap:6px;margin:12px 0 6px;align-items:center"><b style="font-size:.9rem">쿠폰 목록</b><input id="cpQ" placeholder="코드·메모·묶음 찾기" style="width:180px" value="' + esc(S.q) + '"><span class="muted" style="font-size:.8rem">' + list.length + '장' + (list.length > 200 ? ' (앞 200장만 표시)' : '') + '</span></div>' +
      (rows ? '<div style="overflow-x:auto"><table class="tbl" style="width:100%;font-size:.86rem"><thead><tr><th>코드</th><th>할인</th><th>상품</th><th style="text-align:right">사용</th><th>횟수</th><th>기간</th><th>메모</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">아직 만든 쿠폰이 없습니다.</p>') +
      (S.msg ? '<p style="margin:8px 0 0;color:' + (S.err ? '#e88' : 'var(--gold)') + '">' + esc(S.msg) + '</p>' : '') + '</div>';
    wire();
  }
  function val(id) { var el = box.querySelector('#' + id); return el ? el.value : ''; }
  function wire() {
    box.querySelectorAll('input[name=cpKind]').forEach(function (r) { r.onchange = function () { S.kind = r.value; S.openForm = true; draw(); }; });
    var f = box.querySelector('#cpForm'); if (f) f.ontoggle = function () { S.openForm = f.open; };
    box.querySelector('#cpSaveSet').onclick = function () {
      api('PUT', { minPrice: Math.round(+val('cpMinPrice') || 0), minPay: Math.round(+val('cpMinPay') || 0) }).then(function (r) { S.d.settings = r.settings; msg('쿠폰 설정을 저장했습니다'); }).catch(function (e) { msg(e.message, true); });
    };
    var q = box.querySelector('#cpQ'); if (q) q.oninput = function () { S.q = q.value; var pos = q.selectionStart; draw(); var n = box.querySelector('#cpQ'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } };
    box.querySelector('#cpMake').onclick = function () {
      var how = (box.querySelector('input[name=cpHow]:checked') || {}).value;
      var body = { action: 'create', kind: S.kind, value: S.kind === 'free' ? 0 : Math.round(+val('cpValue') || 0), products: Array.prototype.map.call(box.querySelectorAll('[data-cp-prod]:checked'), function (c) { return c.dataset.cpProd; }),
        starts: val('cpStarts'), ends: val('cpEnds'), maxUses: val('cpMax'), perUser: val('cpPer'), memo: val('cpMemo') };
      if (how === 'many') { body.count = Math.round(+val('cpCount') || 0); body.prefix = val('cpPrefix'); } else { body.code = val('cpCode'); if (!body.code.trim()) { msg('코드를 적거나 "무작위로"를 골라 주세요', true); return; } }
      var b = box.querySelector('#cpMake'); b.disabled = true; b.textContent = '만드는 중…';
      api('POST', body).then(function (r) { S.made = r; S.openForm = false; msg(''); load(); }).catch(function (e) { b.disabled = false; b.textContent = '만들기'; msg(e.message, true); });
    };
    var copy = box.querySelector('#cpCopy'); if (copy) copy.onclick = function () { try { navigator.clipboard.writeText(S.made.codes.join('\n')); msg('복사했습니다'); } catch (e) { msg('복사하지 못했습니다', true); } };
    var csv = box.querySelector('#cpCsv'); if (csv) csv.onclick = function () {
      var blob = new Blob(['﻿코드\r\n' + S.made.codes.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'coupons_' + (S.made.batch || 'list') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    box.querySelectorAll('[data-cp-toggle]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; api('POST', { action: 'toggle', code: b.dataset.cpToggle, active: b.dataset.on === '1' }).then(function () { msg(b.dataset.cpToggle + (b.dataset.on === '1' ? ' 켰습니다' : ' 껐습니다')); load(); }).catch(function (e) { b.disabled = false; msg(e.message, true); }); };
    });
    box.querySelectorAll('[data-cp-uses]').forEach(function (b) {
      b.onclick = function () {
        var code = b.dataset.cpUses; if (S.uses && S.uses.code === code) { S.uses = null; draw(); return; }
        api('GET', null, '?uses=' + encodeURIComponent(code)).then(function (r) { S.uses = { code: code, list: r.uses || [] }; draw(); }).catch(function (e) { msg(e.message, true); });
      };
    });
  }
  function msg(t, err) { S.msg = t; S.err = !!err; draw(); }
  function load() { api('GET').then(function (d) { S.d = d; draw(); }).catch(function (e) { S.d = { coupons: [], settings: {}, products: [] }; msg('쿠폰을 불러오지 못했습니다: ' + e.message, true); }); }
  window.V2Coupons = { open: function (password, el) { pw = password; box = el; if (!box) return; S.msg = ''; draw(); load(); } };
})();
