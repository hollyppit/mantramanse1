/* 원국 ↔ 운 작용 지도(2026-12-12) — 만세력 운세 흐름 탭·원국 탭, 표시 전용
 *  사용자 요청: 원국 여덟 글자와 대운·세운·월운 글자를 나란히 놓고, 어느 글자끼리 어떤 작용(합·충·형…)이 생기는지 선으로 잇고 작용별로 풀이.
 *  · 판정: 엔진 relationsAmong 그대로(원국 + 운 세 기둥을 한 번에 넣고, 원국 글자와 운 글자가 둘 다 들어간 작용만). 새 규칙 없음.
 *  · 그림: 명식 나란히 보기(compat-natal.js)와 같은 방식 — 천간 작용은 위, 지지 작용은 아래. 합 파랑 · 충·천간충 빨강 · 형·원진 빨강 점선.
 *    스타일(nc-*)도 compat-natal.js 것을 그대로 쓴다(같은 페이지에서 항상 불러온다).
 *  · 풀이: 작용 종류의 운 쪽 뜻 + 건드린 원국 자리의 뜻 한 줄. 만세력은 상담자용이라 명리 용어 그대로.
 *  브라우저: window.MantraLuckNatalMap · Node: module.exports
 */
(function (root) {
  'use strict';
  var VERSION = 'luck-natal-map-1-2026-12-12';
  var POS = ['hour', 'day', 'month', 'year'], POS_L = { hour: '시', day: '일', month: '월', year: '년' };
  var LUCK = ['daeun', 'seun', 'wolun'], LUCK_L = { daeun: '대운', seun: '세운', wolun: '월운' };
  var GOOD = { '천간합': 1, '육합': 1, '삼합': 1, '반합': 1, '방합': 1 }, BAD = { '충': 1, '형': 1, '원진': 1, '천간충': 1 };
  var EV = ['wood', 'fire', 'earth', 'metal', 'water'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toneOf = function (type) { return GOOD[type] ? 'good' : BAD[type] ? 'bad' : 'other'; };
  // 운이 들어와 생기는 작용의 뜻(짧게)
  var NOTE = {
    '충': '자리가 흔들려 바뀜 — 이동·변동·이별·새 출발',
    '천간충': '생각·방침이 부딪침 — 결정 번복·의견 마찰',
    '형': '눌리고 다툼 — 소송·수술·규정 문제 조심',
    '파': '일이 틀어짐 — 약속·계획 어긋남',
    '해': '서운함·방해 — 가까운 사이 오해',
    '원진': '미운 정 — 이유 없는 짜증·애증',
    '귀문관': '예민해짐 — 신경 과민·불면, 직감은 날카로움',
    '육합': '묶이고 어울림 — 인연·계약·협력, 대신 그 자리 기운이 묶임',
    '천간합': '뜻이 맞아 손잡음 — 제안·협업, 대신 그 기운이 묶임',
    '삼합': '힘이 한 오행으로 모임 — 그 오행의 일이 크게 움직임',
    '반합': '힘이 한쪽으로 모이기 시작 — 그 오행의 일이 움직임',
    '방합': '같은 계절 기운이 뭉침 — 그 오행이 세짐'
  };
  // 원국 자리의 뜻(천간·지지)
  var PLACE = {
    'hour.stem': '자녀·결과·말년 계획', 'hour.branch': '자녀·아랫사람·말년',
    'day.stem': '나 자신', 'day.branch': '배우자·집·몸',
    'month.stem': '일·사회 활동', 'month.branch': '일터·부모·생활 기반',
    'year.stem': '윗사람·바깥 평판', 'year.branch': '조상·윗사람·바깥 환경'
  };

  // 원국 + 운 기둥(luck: {daeun, seun, wolun} 중 있는 것)의 작용 — 원국 글자와 운 글자가 둘 다 들어간 것만
  function relsOf(M, ch, luck) {
    var items = [];
    POS.forEach(function (k) { if (ch.pillars[k]) items.push({ id: 'n.' + k, s: ch.pillars[k].s, b: ch.pillars[k].b }); });
    LUCK.forEach(function (k) { var p = luck && luck[k]; if (p && p.s != null) items.push({ id: 'l.' + k, s: p.s, b: p.b }); });
    var out = [];
    (M.relationsAmong(items) || []).forEach(function (r) {
      var n = r.members.filter(function (m) { return m[0] === 'n'; }).map(function (m) { return m.slice(2); });
      var l = r.members.filter(function (m) { return m[0] === 'l'; }).map(function (m) { return m.slice(2); });
      if (!n.length || !l.length) return;
      out.push({ type: r.type, name: r.name, kind: r.kind, tone: toneOf(r.type), n: n, l: l, el: r.el });
    });
    return out;
  }
  function natalCells(M, ch) {
    var d = ch.pillars.day.s;
    return POS.map(function (k) {
      var p = ch.pillars[k]; if (!p) return { k: k, none: true };
      return { k: k, s: p.s, b: p.b, sc: M.STEM[p.s], bc: M.BR[p.b], se: M.stemEl(p.s), be: M.BR_EL[p.b], stg: k === 'day' ? '일간' : M.tenGod(d, p.s), btg: M.tenGod(d, M.mainHidden(p.b)) };
    });
  }
  function luckCells(M, ch, luck, cols) {
    var d = ch.pillars.day.s;
    return cols.map(function (k) {
      var p = luck && luck[k]; if (!p || p.s == null) return { k: k, none: true };
      return { k: k, s: p.s, b: p.b, sc: M.STEM[p.s], bc: M.BR[p.b], se: M.stemEl(p.s), be: M.BR_EL[p.b], stg: M.tenGod(d, p.s), btg: M.tenGod(d, M.mainHidden(p.b)) };
    });
  }

  function svg(M, ch, luck, R, sub, cols) {
    var CW = 44, CH = 54, GP = 5, MG = 30, LM = 6;
    var NW = 4 * CW + 3 * GP, LW = cols.length * CW + (cols.length - 1) * GP, W = LM * 2 + NW + MG + LW;
    var cx = function (side, k) { return side === 'n' ? LM + POS.indexOf(k) * (CW + GP) + CW / 2 : LM + NW + MG + cols.indexOf(k) * (CW + GP) + CW / 2; };
    var lines = function (kind) {
      var L = []; R.forEach(function (r) { if (r.kind !== kind || r.tone === 'other') return; var xs = r.n.map(function (a) { return cx('n', a); }).concat(r.l.map(function (b) { return cx('l', b); })).sort(function (p, q) { return p - q; }); L.push({ r: r, xs: xs, x1: xs[0], x2: xs[xs.length - 1] }); });
      L.sort(function (p, q) { return (p.x2 - p.x1) - (q.x2 - q.x1) || (p.r.tone < q.r.tone ? -1 : 1); });
      L.forEach(function (l, i) { l.lv = i; }); return L;
    };
    var LS = lines('stem'), LB = lines('branch'), STEP = 13;
    var top = 46, AT = LS.length ? 18 + LS.length * STEP : 8, sy = top + AT, by = sy + CH + 4, AB = LB.length ? 18 + LB.length * STEP : 8, H = by + CH + AB + 4;
    var s = '<svg class="nc-svg ln-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + Math.round(W * 1.25) + 'px" role="img" aria-label="원국과 ' + cols.map(function (k) { return LUCK_L[k]; }).join('·') + ' 사이 작용">';
    s += '<text x="' + (LM + NW / 2) + '" y="14" text-anchor="middle" class="nc-nm">원국</text>';
    s += '<text x="' + (LM + NW + MG + LW / 2) + '" y="14" text-anchor="middle" class="nc-nm">운</text>';
    POS.forEach(function (k) { s += '<text x="' + cx('n', k) + '" y="32" text-anchor="middle" class="nc-pl">' + POS_L[k] + '주</text>'; });
    cols.forEach(function (k) { s += '<text x="' + cx('l', k) + '" y="30" text-anchor="middle" class="nc-pl">' + LUCK_L[k] + '</text>' + (sub && sub[k] ? '<text x="' + cx('l', k) + '" y="42" text-anchor="middle" class="nc-pl ln-sub">' + esc(sub[k]) + '</text>' : ''); });
    var box = function (side, c, isDay) {
      var x = cx(side, c.k) - CW / 2;
      if (c.none) return '<rect x="' + x + '" y="' + sy + '" width="' + CW + '" height="' + (CH * 2 + 4) + '" rx="9" class="nc-none"/><text x="' + (x + CW / 2) + '" y="' + (by + 2) + '" text-anchor="middle" class="nc-pl">' + (side === 'n' ? '시 모름' : c.k === 'daeun' ? '대운 전' : '없음') + '</text>';
      var day = isDay ? ' nc-day' : '', lk = side === 'l' ? ' ln-luck' : '';
      return '<rect x="' + x + '" y="' + sy + '" width="' + CW + '" height="' + CH + '" rx="9" class="nc-c' + day + lk + '" style="fill:var(--' + EV[c.se] + ')"/>'
        + '<text x="' + (x + CW / 2) + '" y="' + (sy + 14) + '" text-anchor="middle" class="nc-tg" style="fill:var(--' + EV[c.se] + '-on)">' + esc(c.stg) + '</text>'
        + '<text x="' + (x + CW / 2) + '" y="' + (sy + 43) + '" text-anchor="middle" class="nc-ch ln-ch" style="fill:var(--' + EV[c.se] + '-on)">' + esc(c.sc) + '</text>'
        + '<rect x="' + x + '" y="' + by + '" width="' + CW + '" height="' + CH + '" rx="9" class="nc-c' + day + lk + '" style="fill:var(--' + EV[c.be] + ')"/>'
        + '<text x="' + (x + CW / 2) + '" y="' + (by + 31) + '" text-anchor="middle" class="nc-ch ln-ch" style="fill:var(--' + EV[c.be] + '-on)">' + esc(c.bc) + '</text>'
        + '<text x="' + (x + CW / 2) + '" y="' + (by + 48) + '" text-anchor="middle" class="nc-tg" style="fill:var(--' + EV[c.be] + '-on)">' + esc(c.btg) + '</text>';
    };
    natalCells(M, ch).forEach(function (c) { s += box('n', c, c.k === 'day'); });
    luckCells(M, ch, luck, cols).forEach(function (c) { s += box('l', c, false); });
    // 원국과 운 사이 가는 세로 구분선
    var gx = LM + NW + MG / 2; s += '<line x1="' + gx + '" y1="' + (sy - 4) + '" x2="' + gx + '" y2="' + (by + CH + 4) + '" class="ln-sep"/>';
    var arc = function (l, up) {
      var y0 = up ? sy : by + CH, h = 16 + l.lv * STEP, ym = up ? y0 - h : y0 + h, mx = (l.x1 + l.x2) / 2;
      var cls = 'nc-l nc-' + l.r.tone + (l.r.type === '형' || l.r.type === '원진' ? ' nc-dash' : '');
      var d = 'M' + l.x1 + ' ' + y0 + ' C' + l.x1 + ' ' + ym + ' ' + l.x1 + ' ' + ym + ' ' + (l.x1 + 10) + ' ' + ym + ' L' + (l.x2 - 10) + ' ' + ym + ' C' + l.x2 + ' ' + ym + ' ' + l.x2 + ' ' + ym + ' ' + l.x2 + ' ' + y0;
      l.xs.slice(1, -1).forEach(function (x) { d += ' M' + x + ' ' + ym + ' L' + x + ' ' + y0; });
      return '<path d="' + d + '" class="' + cls + '"><title>' + esc(l.r.name) + '</title></path>'
        + '<text x="' + mx + '" y="' + (ym + 4) + '" text-anchor="middle" class="nc-lt nc-' + l.r.tone + 't">' + esc(l.r.name) + '</text>';
    };
    LS.forEach(function (l) { s += arc(l, true); }); LB.forEach(function (l) { s += arc(l, false); });
    return s + '</svg>';
  }

  var placeTxt = function (k, kind) { return POS_L[k] + (kind === 'stem' ? '간' : '지'); };
  function item(M, r) {
    var places = r.n.map(function (k) { return PLACE[k + '.' + r.kind]; }).filter(Boolean);
    var lhs = r.l.map(function (k) { return LUCK_L[k]; }).join('·'), rhs = r.n.map(function (k) { return placeTxt(k, r.kind); }).join('·');
    return '<li><span class="nc-dot nc-' + r.tone + 'b"></span>' + esc(lhs) + ' ↔ 원국 ' + esc(rhs) + ' · <b>' + esc(r.name) + '</b>'
      + '<span class="nc-note">' + (places.length ? '<b>' + esc(places.join(' / ')) + '</b> 자리에 ' : '') + esc(NOTE[r.type] || r.type) + '</span></li>';
  }
  // opt: { title, note, id, sub:{daeun,seun,wolun 열 머리 글자}, esc }
  function html(M, ch, luck, opt) {
    opt = opt || {};
    if (!ch || !ch.pillars || !luck) return '';
    var cols = (opt.cols || LUCK).filter(function (k) { return LUCK.indexOf(k) >= 0; }), lk = {};
    cols.forEach(function (k) { lk[k] = luck[k] || null; });
    var R = relsOf(M, ch, lk);
    var order = { bad: 0, good: 1, other: 2 };
    var sorted = R.slice().sort(function (a, b) { return order[a.tone] - order[b.tone]; });
    var shown = sorted.filter(function (r) { return r.tone !== 'other'; }), others = sorted.filter(function (r) { return r.tone === 'other'; });
    var tag = opt.inner ? 'div' : 'section', hh = opt.inner ? 'h3' : 'h2';
    return '<' + tag + ' class="' + (opt.inner ? 'ln-inner' : 'card') + ' nc-card ln-card" id="' + esc(opt.id || 'luckNatalMap') + '"><div class="card-h"><' + hh + '>' + esc(opt.title || '원국 ↔ 운 작용') + '</' + hh + '>' + (opt.note ? '<span class="note">' + esc(opt.note) + '</span>' : '') + '</div>'
      + '<div class="nc-scroll">' + svg(M, ch, lk, R, opt.sub, cols) + '</div>'
      + '<div class="nc-keys small muted"><span><i class="nc-k nc-goodb"></i>합</span><span><i class="nc-k nc-badb"></i>충</span><span><i class="nc-k nc-badb nc-kd"></i>형·원진</span><span>위 선 = 천간 · 아래 선 = 지지</span></div>'
      + (shown.length ? '<ul class="nc-rels small">' + shown.map(function (r) { return item(M, r); }).join('') + '</ul>' : '<p class="small muted">원국과 합·충·형·원진으로 이어지는 운 글자가 없습니다.</p>')
      + (others.length ? '<details class="nc-det ln-oth"><summary class="small">그 밖의 작용 ' + others.length + '개(파·해·귀문)</summary><ul class="nc-rels small">' + others.map(function (r) { return item(M, r); }).join('') + '</ul></details>' : '')
      + '</' + tag + '>';
  }

  if (typeof document !== 'undefined') {
    var st = document.createElement('style');
    st.textContent = '.ln-card .ln-svg{min-width:0;max-width:560px;margin:0 auto}.ln-card .ln-ch{font-size:24px}.ln-card .ln-luck{stroke:var(--ink-2);stroke-width:1.2;stroke-dasharray:3 2}.ln-sub{font-size:10px}.ln-sep{stroke:var(--line);stroke-width:1}.ln-oth{margin-top:8px}.ln-inner{margin-top:14px;padding-top:12px;border-top:1px dashed var(--line)}.ln-inner .card-h h3{margin:0;font-size:1rem}';
    (document.head || document.documentElement).appendChild(st);
  }

  var api = { VERSION: VERSION, NOTE: NOTE, PLACE: PLACE, relsOf: relsOf, html: html, toneOf: toneOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MantraLuckNatalMap = api;
})(typeof window !== 'undefined' ? window : globalThis);
