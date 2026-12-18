/* 만트라 개운 5계(2026-11-28) — 사용자가 정한 개운법 다섯 원칙. 상세풀이·운명의 타임라인 공용, 표시 전용(엔진 계산을 바꾸지 않는다)
 *  · 다섯 원칙은 모두에게 적용된다. 사람마다 다른 것은 '특히 강조할 원칙'뿐이다('조심할 원칙'은 없다 — 사용자 결정).
 *  · 원칙 ↔ 십성 묶음(엔진 groupPull 순서 0 비겁 · 1 식상 · 2 재성 · 3 관성 · 4 인성):
 *      1 마음을 속이지 않기 = 관성 · 2 말의 덕 쌓기(言德) = 식상 · 3 척 지지 않기 = 비겁 · 4 받은 은혜 잊지 않기 = 인성 · 5 남 잘되게 하기 = 재성
 *    다섯이 십성 상생 순환(인→비→식→재→관→인)을 그대로 따른다.
 *  · 강조 두 층
 *      ① 나의 원칙(평생): 통합 용신(ch.unified.yong) 오행의 십성 묶음
 *      ② 지금의 원칙(대운·세운): 그 운에서 가장 크게 들어오는 십성 묶음(groupPull 최대).
 *         바람(흐름 점수, luck-grade.js 3등급)이 순풍·무난이면 그 묶음의 원칙을 붙잡으라고 하고,
 *         역풍(조심)이면 원인에 맞는 처방 원칙을 꺼낸다(명리 처방):
 *           관살 압박 → 인성(살인상생) · 비겁 과다 → 식상(설기) · 인성 과다 → 재성(재극인) · 재성 과다 → 비겁(나눠 지기) · 식상 과다 → 인성(상관패인)
 *         단, 역풍인데 들어오는 기운이 나의 용신·희신 묶음이면 '과다'로 보지 않고 나의 원칙을 다시 붙잡게 한다.
 *  · 문안: 원칙 제목·본문은 사용자 승인 문안(2026-11-28).
 *  · 2026-12-01 사용자 요청: 원칙마다 명리 근거를 함께 보인다 — '인성(받은 은혜 잊지 않기)'처럼 십성 이름 + 그 십성의 뜻(BASIS) 한 줄.
 *  · 2026-12-04 사용자 요청: 상세풀이 카드에서 습관 제목('마음을 속이지 않기' 등)은 빼고, 십성·명리 근거·명리 개운 설명(MYEONGRI)에 생활 실천 문장(P.body '생활에서는'·P.hard '운이 막힐 때')을 섞어 보인다.
 *  브라우저: window.MantraGaewoon · Node: module.exports
 */
(function (root) {
  'use strict';
  var VERSION = 'gaewoon-20261204-myeongri';
  var GROUP_K = ['비겁', '식상', '재성', '관성', '인성'];
  // 원칙 번호 순서대로. g = 십성 묶음
  var P = [
    { no: 1, g: 3, title: '마음을 속이지 않기', tag: '책임과 신뢰',
      body: ['아무도 안 볼 때 지킨 약속이 결국 나를 지켜 줘요. 맡은 일을 끝까지 하고, 손해 보더라도 거짓말 대신 솔직함을 고르세요. 그렇게 쌓인 신뢰가 다음 기회를 데려와요.'] },
    { no: 2, g: 1, title: '말의 덕 쌓기', hanja: '言德', tag: '내보내는 것',
      body: ['내가 내보낸 말과 행동은 언젠가 그대로 돌아와요. 기분 상한 날일수록 한 박자 쉬고 말하고, 재주는 남을 돕는 데 써 보세요.'],
      hard: '일이 자꾸 꼬일 땐 비워 내는 게 먼저예요. 안 쓰는 물건을 정리하고, 알면서도 못 끊던 습관 하나를 내려놓으면 새 기운이 들어올 자리가 생겨요.' },
    { no: 3, g: 0, title: '척 지지 않기', tag: '사람',
      body: ['운은 혼자 오지 않고 사람을 타고 와요. 나를 미워하는 사람이 많은지, 도와주는 사람이 많은지는 결국 내가 어떻게 대했느냐에 달려 있어요. 요즘 자꾸 부딪히는 사람이 있다면 먼저 밥 한 번 사 보세요. 내가 먼저 좋은 동료가 되면, 좋은 사람이 곁에 남아요.'] },
    { no: 4, g: 4, title: '받은 은혜 잊지 않기', tag: '받은 것',
      body: ['부모님, 스승, 나를 이끌어 준 선배, 일할 수 있게 해 준 회사와 사회까지 모두 내가 받은 도움이에요. 고마움을 아는 사람에게 도움은 또 찾아와요.'],
      hard: '일이 잘 안 풀릴수록 윗사람부터 챙겨 보세요. 오랜만에 안부 전화 한 통도 좋아요. 복은 위에서부터 내려와요.' },
    { no: 5, g: 2, title: '남 잘되게 하기', tag: '돈을 대하는 태도',
      body: ['돈은 꽉 쥐면 다툼이 되고, 흐르게 하면 신뢰로 돌아와요. 계산 때문에 인색해지지 마세요. 남을 잘되게 돕는 게 결국 내가 잘되는 가장 빠른 길이에요.'],
      hard: '운이 막힌다 싶을 땐 안 하던 기부나 봉사를 한 번 해 보세요. 막힌 흐름이 풀리는 계기가 되기도 해요.' },
  ];
  var BY_G = {}; P.forEach(function (p) { BY_G[p.g] = p; });
  // 나의 원칙: 왜 이 원칙이 복의 문인지(용신 묶음별)
  var LIFE_WHY = [
    '곁에 좋은 동료가 있을 때 힘이 나는 사주거든요.',
    '말과 재주를 밖으로 펼칠 때 일이 풀리는 사주거든요.',
    '현실 감각을 살려 남과 이익을 나눌 때 길이 열리는 사주거든요.',
    '맡은 자리에서 책임을 다할 때 인정이 따라오는 사주거든요.',
    '이끌어 주는 사람을 만나고 배움을 이어 갈 때 일이 풀리는 사주거든요.',
  ];
  // 순풍·무난: 들어오는 기운
  var KIND = ['사람·동료', '표현·재주', '돈·현실', '자리·책임', '도움·배움'];
  // 명리 근거(십성 묶음의 뜻) — 원칙 카드에 한 줄
  var BASIS = ['나와 같은 기운 — 형제·동료·경쟁', '내가 낳는 기운 — 말·표현·재주', '내가 다스리는 기운 — 돈·현실·결과', '나를 다스리는 기운 — 책임·규칙·명예', '나를 낳고 돕는 기운 — 부모·스승·배움'];
  // 명리 개운 설명(십성 묶음별, 2026-12-04) — 상세풀이 카드 본문
  // 2026-12-05: 본문에서는 명리 용어 없이 뜻을 문장으로(전수 검토: 풀어 쓰기 층이 '동료와 경쟁자와 나눠 져야'·'관을 세워야'처럼 낱말만 바꿔 어색했음)
  var MYEONGRI = [
    ['형제·친구·동료처럼 나와 비슷한 사람들이 내 버팀목이에요. 혼자 버거울 때 뜻이 맞는 사람과 힘을 모으면 일이 풀려요.', '돈과 일이 버거울 만큼 많을 때는 곁의 동료가 짐을 나눠 들어 줘요. 반대로 경쟁심이 넘치면 몫을 두고 다투게 돼요. 그럴 땐 싸울 힘을 말과 재주에 써 보세요.'],
    ['말·글·손재주로 속에 있는 걸 꺼내는 힘이에요. 담아 두지 말고 자꾸 밖으로 내보내야 운도 열려요.', '고집만 부리다 답답해질 때 말과 재주로 풀면, 그게 돈과 결과로 이어져요. 다만 말이 지나치면 규칙이나 윗사람과 엇갈리기 쉬워요. 꺼내기 전에 조언을 한 번 들어 보세요.'],
    ['돈과 눈앞의 일을 다루는 힘이에요. 쥐고만 있지 말고 제때 써서 결과를 내면 운이 따라와요.', '돈과 결과가 쌓이면 자리와 이름도 따라와요. 생각만 많고 몸이 무거울 때는 눈앞의 일 하나가 나를 움직이게 해 줘요. 다만 지쳐 있을 때 돈과 일이 몰리면 감당이 어려워요. 그럴 땐 동료와 짐을 나눠 드세요.'],
    ['규칙을 지키고 맡은 일을 해내는 힘이에요. 작은 약속이라도 지켜서 믿음을 쌓으면 좋은 자리가 따라와요.', '책임이 너무 무거우면 숨이 막혀요. 이때 윗사람에게 배우고 도움을 받으면 오히려 크게 자라요. 책임질 일이 없어 흐트러진다면 내 역할을 하나 분명히 정해 두세요.'],
    ['배움과 자격, 윗사람의 도움으로 크는 힘이에요. 모르는 건 묻고, 도와준다고 하면 고맙게 받으세요.', '일에 눌릴 때 버틸 힘을 주고, 말과 행동이 앞설 때 차분하게 잡아 줘요. 다만 공부만 하다 보면 생각만 많아져요. 오늘 할 일을 하나 정해 몸을 움직이세요.'],
  ];
  // 역풍: 들어오는 묶음(원인) → 처방 묶음과 문장
  var REMEDY = {
    3: { to: 4, line: '지금은 윗사람이나 일이 나를 누르기 쉬운 때예요. 맞서기보다 윗사람과 스승을 먼저 챙기세요. 그러면 힘든 일도 배우는 기회가 돼요.' },
    0: { to: 1, line: '지금은 사람 사이에 다툼과 경쟁이 많은 때예요. 묵은 것을 정리하고 말을 아끼세요. 한 번 참은 말이 사람을 남겨요.' },
    4: { to: 2, line: '지금은 생각과 걱정이 많아 몸이 무거워지기 쉬운 때예요. 작게라도 움직이고, 남을 도와 보세요. 막혀 있던 일이 거기서부터 풀리기도 해요.' },
    2: { to: 0, line: '지금은 돈과 일이 버겁게 몰리는 때예요. 혼자 다 쥐려 하지 말고 사람과 나눠 지세요. 먼저 좋은 동료가 되면 짐을 함께 질 사람이 생겨요.' },
    1: { to: 4, line: '지금은 말과 행동이 앞서 실수가 나기 쉬운 때예요. 한 박자 쉬고, 받은 도움을 먼저 떠올리세요. 윗사람의 조언이 브레이크가 돼요.' },
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // 2026-12-06: 본문 줄에는 십성 이름 대신 뜻을 문장으로(풀어 쓰기 층이 '동료와 경쟁자예요'처럼 낱말만 바꿔 어색했음). 카드 머리 이름표는 그대로
  var QP = ['곁의 사람과 힘을 모으는 일', '말과 재주로 드러내는 일', '돈과 결과를 굴리는 일', '맡은 책임을 지키는 일', '배우고 도움을 받아들이는 일'];
  var q = function (p) { return QP[p.g]; };   // 2026-12-04: 습관 제목 없이 십성 이름만(다섯 모두 받침 → 이에요·을)

  function dayEl(M, ch) { try { return M.stemEl(ch.pillars.day.s); } catch (e) { return null; } }
  function groupOfEl(dEl, el) { return ((el - dEl) % 5 + 5) % 5; }
  // ① 나의 원칙
  function life(M, ch) {
    var u = ch && ch.unified, dEl = dayEl(M, ch);
    if (!u || !Number.isFinite(u.yong) || dEl == null) return null;
    var g = groupOfEl(dEl, u.yong), hee = Number.isFinite(u.hee) ? groupOfEl(dEl, u.hee) : null;
    return { g: g, hee: hee, p: BY_G[g], line: '당신에게 복이 들어오는 문은 ' + q(BY_G[g]) + '이에요. ' + LIFE_WHY[g] };
  }
  // ② 지금의 원칙(x = 대운·세운 항목). label 예: '2026년', '이번 대운(기유)'
  function period(M, ch, x, label) {
    var dEl = dayEl(M, ch); if (!x || dEl == null || !M.groupPull) return null;
    var gp = M.groupPull(dEl, x) || [], top = -1;
    gp.forEach(function (v, i) { if (v > 0 && (top < 0 || v > gp[top])) top = i; });
    if (top < 0) return null;
    var fit = x.ev && Number.isFinite(x.ev.fitScore) ? x.ev.fitScore : null, LG = root.MantraLuckGrade;
    var wind = fit == null ? 'ok' : LG && LG.flow ? LG.flow(fit, M).k : fit >= 18 ? 'good' : fit > -12 ? 'ok' : 'care';
    var L = life(M, ch), mine = L && (top === L.g || top === L.hee);
    var g, line;
    if (wind === 'care' && !mine) { g = REMEDY[top].to; line = label ? REMEDY[top].line.replace(/^지금은 /, label + '은 ') : REMEDY[top].line; }   // '2027년은'·'이번 대운은'(둘 다 받침)
    else if (wind === 'care') { g = L.g; line = '일이 꼬이는 때일수록 나의 원칙으로 돌아가세요. ' + q(BY_G[g]) + '을 놓지 않으면 잘 버틸 수 있어요.'; }
    else { g = top; line = (label ? label + '엔 ' : '') + KIND[top] + ' 쪽 일이 많아져요. ' + q(BY_G[g]) + '에 힘을 쓰면 잘 풀려요.'; }
    return { g: g, src: top, wind: wind, fit: fit, p: BY_G[g], line: line };
  }
  function nowItems(M, ch, now) {
    var Y = new Date((now || Date.now()) + 9 * 3600e3).getUTCFullYear(), out = {};
    try { var L = ch.daeun && ch.daeun.list || []; out.daeun = L.filter(function (d) { return d.startYear <= Y && Y < d.startYear + 10; })[0] || null; } catch (e) { out.daeun = null; }
    try { out.seun = M.seunRange(ch, Y, Y)[0] || null; } catch (e) { out.seun = null; }
    out.year = Y; return out;
  }
  // 전체 판단(상세풀이 블록용)
  function build(M, ch, now) {
    if (!M || !ch) return null;
    var L = life(M, ch), N = nowItems(M, ch, now), gzOf = function (x) { try { return x.ganzhi || M.gzNameK(x); } catch (e) { return ''; } };
    var D = N.daeun ? period(M, ch, N.daeun, '이번 대운') : null, S = N.seun ? period(M, ch, N.seun, N.year + '년') : null;
    if (D) D.gz = gzOf(N.daeun); if (S) S.gz = gzOf(N.seun);
    return { version: VERSION, life: L, daeun: D, seun: S, year: N.year };
  }

  // ── 화면 ──
  var CSS = '.gw5 .gw-hi{border-radius:12px;padding:10px 12px;margin:10px 0 14px;background:rgba(213,185,127,.14)}.gw5 .gw-hi p{margin:6px 0;line-height:1.65}' +
    '.gw5 .gw-hi b.k{display:inline-block;font-size:.76rem;padding:1px 8px;border-radius:999px;margin-right:6px;background:rgba(155,59,42,.12)}' +
    '.gw5 .gw-sub{margin:16px 0 4px;font-size:.82rem;font-weight:700;letter-spacing:.02em;opacity:.7}' +
    '.gw5 .gw-p{border:1px solid var(--line,rgba(0,0,0,.12));border-radius:12px;padding:12px 14px;margin:8px 0}.gw5 .gw-p.is-on{border-color:rgba(155,59,42,.55)}' +
    '.gw5 .gw-p h4{margin:0;font-size:1rem;display:flex;flex-wrap:wrap;align-items:center;gap:6px}' +
    '.gw5 .gw-p h4 .gw-g{padding:1px 8px;border-radius:6px;font-size:.8rem;font-weight:800;background:rgba(155,59,42,.12);color:#8A2A1F}' +
    '.gw5 .gw-badge{font-size:.72rem;font-weight:600;padding:1px 7px;border-radius:999px;background:rgba(155,59,42,.12)}' +
    '.gw5 .gw-tags{margin:6px 0 10px;display:flex;flex-wrap:wrap;gap:4px}.gw5 .gw-tags span{font-size:.74rem;padding:1px 8px;border-radius:999px;border:1px solid var(--line,rgba(0,0,0,.14));opacity:.85}' +
    '.gw5 .gw-row{display:grid;grid-template-columns:6.2em 1fr;gap:10px;padding:8px 0;border-top:1px dashed var(--line,rgba(0,0,0,.12))}' +
    '.gw5 .gw-row>b{font-size:.76rem;line-height:1.9;opacity:.72}.gw5 .gw-row>div{line-height:1.7}.gw5 .gw-row p{margin:0}' +
    '.gw5 .gw-row ul{margin:0;padding-left:1.1em}.gw5 .gw-row li{margin:2px 0;line-height:1.65}' +
    '.gw5 .gw-row.life>div{background:rgba(213,185,127,.12);border-radius:8px;padding:6px 10px}' +
    '.gw5 .gw-p.is-hard .gw-row.hard>div{font-weight:600;background:rgba(155,59,42,.1)}' +
    '@media (max-width:520px){.gw5 .gw-row{grid-template-columns:1fr;gap:3px}.gw5 .gw-row>b{line-height:1.4}}';
  // 2026-12-04 가독성: 항목마다 '명리로 보면 · 생활에서는 · 넘치거나 모자랄 때(문장마다 한 줄) · 운이 막힐 때' 줄로 나누고,
  //   지금 붙잡을 십성(표시된 카드)을 먼저, 나머지를 뒤에 둔다. 표시 줄의 간지는 뺀다.
  function card(g, on, hardG) {
    var badges = (on[g] || []).map(function (t) { return '<span class="gw-badge">' + esc(t) + '</span>'; }).join(''), sp = BASIS[g].split(' — '), p = BY_G[g], hard = p.hard && hardG[g];
    var row = function (cls, label, inner) { return '<div class="gw-row' + (cls ? ' ' + cls : '') + '"><b>' + label + '</b><div>' + inner + '</div></div>'; };
    var lines = MYEONGRI[g][1].split(/(?<=\.)\s+/);
    return '<div class="gw-p' + (on[g] ? ' is-on' : '') + (hard ? ' is-hard' : '') + '"><h4><span class="gw-g">' + GROUP_K[g] + '</span>' + esc(sp[0]) + badges + '</h4>' +
      '<div class="gw-tags">' + String(sp[1] || '').split('·').map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      row('', '어떤 힘일까', '<p>' + esc(MYEONGRI[g][0]) + '</p>') +
      row('life', '생활에서는', p.body.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('')) +
      row('', '넘치거나 모자랄 때', '<ul>' + lines.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>') +
      (p.hard ? row('life hard', '운이 막힐 때', '<p>' + esc(p.hard) + '</p>') : '') + '</div>';
  }
  function html(o, opt) {
    if (!o || !o.life) return '';
    opt = opt || {};
    var on = {}, order = []; var mark = function (g, t) { (on[g] = on[g] || []).push(t); if (order.indexOf(g) < 0) order.push(g); };
    mark(o.life.g, '나의 원칙'); if (o.daeun) mark(o.daeun.g, '이번 대운'); if (o.seun) mark(o.seun.g, o.year + '년');
    var hi = '<div class="gw-hi"><p><b class="k">나의 원칙</b>' + esc(o.life.line) + '</p>' +
      (o.daeun ? '<p><b class="k">이번 대운</b>' + esc(o.daeun.line) + '</p>' : '') +
      (o.seun ? '<p><b class="k">' + o.year + '년</b>' + esc(o.seun.line) + '</p>' : '') + '</div>';
    var hardG = {}; [o.daeun, o.seun].forEach(function (x) { if (x && x.wind === 'care') hardG[x.g] = 1; });
    var rest = [0, 1, 2, 3, 4].filter(function (g) { return order.indexOf(g) < 0; });   // 십성 상생 순서(비겁→식상→재성→관성→인성)
    return '<style>' + CSS + '</style><section class="dp-embed dp gw5"><div class="cap">만트라 개운 5계</div>' +
      '<p class="lead">사람마다 가진 다섯 가지 힘을 잘 쓰면 일이 풀려요. 힘마다 생활에서 해 볼 일을 함께 적었어요.</p>' + hi +
      '<p class="gw-sub">지금 특히 챙길 힘</p>' + order.map(function (g) { return card(g, on, hardG); }).join('') +
      (rest.length ? '<p class="gw-sub">나머지 힘</p>' + rest.map(function (g) { return card(g, on, hardG); }).join('') : '') +
      '<p class="dp-mi">십성의 생극(서로 낳고 누르는 관계)을 따라 정리한 만트라의 개운법이에요. 한 번에 운을 바꿔 주는 비법은 아니에요. 꾸준히 지킬 때 조금씩 달라져요.</p></section>';
  }
  // 상세풀이(reading-feature custom:'gw') — H = readingFeature(M·ch·now)
  function block(H) {
    if (!H || !H.M || !H.ch) return null;
    var o = null; try { o = build(H.M, H.ch, H.now || Date.now()); } catch (e) { o = null; }
    return o && o.life ? html(o) : null;
  }
  // 타임라인 '지금 나의 운' 한 줄(선택한 해의 세운) — { title, line }
  function yearLine(M, ch, y) {
    try { var x = M.seunRange(ch, y, y)[0], r = period(M, ch, x, y + '년'); return r ? { no: r.p.no, title: r.p.title, line: r.line, wind: r.wind } : null; } catch (e) { return null; }
  }
  var API = { VERSION: VERSION, P: P, MYEONGRI: MYEONGRI, BY_G: BY_G, GROUP_K: GROUP_K, BASIS: BASIS, REMEDY: REMEDY, KIND: KIND, LIFE_WHY: LIFE_WHY, groupOfEl: groupOfEl, life: life, period: period, build: build, html: html, block: block, yearLine: yearLine };
  root.MantraGaewoon = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
