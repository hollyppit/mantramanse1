/* 주제별 상세풀이에 붙는 운 분석 층 블록(2026-11-18) — 만세력 운세 흐름의 분석을 맞는 장에 같은 계산으로
   · (timeline_self_20 시대 흐름 상자는 2026-11-20 뺌 — 시대 흐름은 만세력 운세 흐름의 시대 흐름 카드에만 있다)
   · timeline_self_24 '움직여야 될 때와 기다려야 할 때' ← 앞으로의 운 교체 중 구조가 바뀌는 전환기(luckEnv) + 지금 상위·하위 운 방향
   · *_flow 네 장 '…기운은 어떻게 흐를까?'          ← 지금 대운→세운→월운 오행 겹쳐 보기(luckOverlay) + 외부 환경과 개인 반응 나눠 보기(luckEnv)
   · 타이밍 장(재물 06·10·14, 커리어 08·14, 인연 08·14) ← 올해부터 3년, 세운마다 그 주제 십성 구조·영역 판정(tenGodRoles)
   · timeline_self_25 '타고난 강점과 약점'          ← 원국 십성 작용 요약(tenGodRoles)
   · 공개 스위치: 만세력과 같은 /api/luck-flags(luckEnv·luckOverlay·tenGodRoles·macroEra). 로컬·미리보기 주소에서는 ?mantraFlags=…
   · 표시 전용: 점수·용신·DB 문안을 바꾸지 않는다. 모듈이 없거나 계산이 실패하면 블록을 붙이지 않는다. 검사: tests/luck-layer-blocks-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {}, DOC = root.document;
  var cur = null, F = {}, ready = false, rev = 0;
  function set(M, ch) { cur = M && ch ? { M: M, ch: ch } : null; }
  var esc0 = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  var NAMES = ['luckEnv', 'luckOverlay', 'tenGodRoles', 'macroEra'];
  function box(kick, title, lead, body, note, E) {
    return '<section class="dp-embed dp fx eb-blk lb-blk"><p class="fx-kick">' + E(kick) + '</p><h3 class="fx-title">' + E(title) + '</h3>' + (lead ? '<p class="fx-lead">' + E(lead) + '</p>' : '') + body + (note ? '<p class="fx-note">' + E(note) + '</p>' : '') + '</section>';
  }
  var V = function () { return root.MantraLuckView; };
  var nowMs = function () { return cur && cur.now || Date.now(); };
  var kstYear = function (ms) { return new Date(ms + 9 * 3600e3).getUTCFullYear(); };

  // 지금 시기 엔진 항목(대운·세운·월운)
  function nowItems() {
    var M = cur.M, ch = cur.ch, ms = nowMs(), out = {};
    out.daeun = M.daeunAt(ch, ms) || null;
    try { var sy = M.yearPillarAt(ms).sajuYear; out.seun = M.seunRange(ch, sy, sy)[0] || null; out.sajuYear = sy; var mo = null, nx = null; M.wolun(ch, sy).concat(M.wolun(ch, sy + 1)).forEach(function (m) { if (m.startMs <= ms) mo = m; else if (!nx) nx = m; }); out.wolun = mo; out.wolunEnd = nx ? nx.startMs : null;
      var ys = M.wolun(ch, sy)[0], ye = M.wolun(ch, sy + 1)[0]; out.seunStart = ys ? ys.startMs : null; out.seunEnd = ye ? ye.startMs : null; } catch (e) { }
    return out;
  }

  // 전체 인생 흐름: 시대 흐름
  function era(E) {
    if (!F.macroEra || !V()) return '';
    var h = V().era(cur.M, cur.ch, nowMs(), { flags: F, esc: E }); if (!h) return '';
    return box('時運 · 시대의 바람', '내 운 바깥에서 부는 20년의 바람', '대운이 내 인생의 계절이라면, 시대 흐름은 모두가 함께 맞는 큰 날씨예요. 같은 날씨라도 사주마다 받아들이는 방식이 달라요.', h,
      '삼원구운(20년 주기) 기준이에요. 시대 오행은 용신을 바꾸지 않고 점수에도 들어가지 않아요.', E);
  }

  // 움직일 때·기다릴 때: 앞으로의 교체 중 구조가 바뀌는 전환기
  function turns(E) {
    var LE = root.MantraLuckEnv; if (!F.luckEnv || !LE || !V()) return '';
    var M = cur.M, ch = cur.ch, it = nowItems(), rows = [], y0 = it.sajuYear || kstYear(nowMs());
    var push = function (prev, x, kind, label) { if (!prev || !x) return; try { var t = LE.transition(M, ch, prev, x, kind, { prevLayers: V().layersOf(M, ch, prev, kind), curLayers: V().layersOf(M, ch, x, kind) }); if (t) rows.push({ t: t, label: label }); } catch (e) { } };
    // 다음 대운 교체
    var L = ch.daeun.list, di = it.daeun ? L.indexOf(it.daeun) : -1; if (di < 0 && it.daeun) L.forEach(function (d, k) { if (d.startMs === it.daeun.startMs) di = k; });
    if (di >= 0 && L[di + 1]) push(L[di], L[di + 1], 'daeun', L[di + 1].startYear + '년, 10년 운이 바뀔 때');
    // 앞으로 3년 세운 교체
    for (var y = y0; y < y0 + 3; y++) { try { push(M.seunRange(ch, y, y)[0], M.seunRange(ch, y + 1, y + 1)[0], 'seun', (y + 1) + '년으로 넘어갈 때'); } catch (e) { } }
    if (!rows.length) return '';
    var ORDER = { high: 0, mid: 1, low: 2 };
    rows.sort(function (a, b) { return ORDER[a.t.level] - ORDER[b.t.level]; });
    var PL = function (x) { return String(x || '').replace(/^\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]\s*→\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]\s*:\s*/, '').replace(/\(용신\)/g, '(필요한 기운)').replace(/\(희신\)/g, '(돕는 기운)').replace(/\((기신|구신)\)/g, '(부담 기운)').replace(/\(한신\)/g, '(중립 기운)').replace(/천간 기운/g, '겉으로 드러나는 기운').replace(/지지 기운/g, '바탕 기운'); };   // 2026-12-04 고객 화면 쉬운 말
    var li = rows.map(function (r) { var t = r.t; return '<li><b>' + E(r.label) + '</b> <span class="lv-chip ' + (t.level === 'high' ? 'bad' : '') + '">' + E(t.levelK) + '</span> ' + E(PL(t.text)) + (t.level !== 'low' && t.signals.length ? '<br><span class="lv-sm">' + E(PL(t.signals.slice(0, 2).map(function (q) { return q.text; }).join(' '))) + '</span>' : '') + '</li>'; }).join('');
    var hi = ''; try { var h = it.seun ? LE.hierarchy(M, ch, V().layersOf(M, ch, it.seun, 'seun')) : null; if (h) hi = '<p><b>지금 큰 배경과 올해</b> ' + E(h.text) + '</p>'; } catch (e) { }
    var big = rows.filter(function (r) { return r.t.level === 'high'; }).length;
    return box('轉機 · 바뀌는 지점', big ? '앞으로 구조가 바뀌는 전환기 ' + big + '번' : '앞으로 몇 해의 운 교체', '운은 해마다 바뀌지만, 원국과 맞물리는 구조까지 바뀌는 교체는 많지 않아요. 크게 움직일 때는 그런 지점에 맞추는 편이 좋아요.',
      '<ul class="fx-ul">' + li + '</ul>' + hi, '전환 판정은 원국에서 맡는 역할이 뒤집히는지, 일지·월지와 새 충·합이 생기는지, 십성 구조가 서거나 풀리는지로만 정해요. 흐름 점수는 바뀌지 않아요.', E);
  }

  // 흐름 장: 지금 대운→세운→월운 겹쳐 보기 + 외부/개인 나눠 보기
  var TOPIC = { timeline_self_flow: null, timeline_wealth_flow: 'wealth', timeline_career_flow: 'career', timeline_love_flow: 'love' };
  function flowNow(id) {
    return function (E) {
      if (!V() || !(F.luckOverlay || F.luckEnv || F.tenGodRoles)) return '';
      var it = nowItems(); if (!it.wolun) return '';
      var p = V().parts(cur.M, cur.ch, it.wolun, 'wolun', { flags: F, esc: E, reader: true }), body = '';
      // 2026-12-06 고객용: 대운·세운·월운 → 10년 운·올해 운·이번 달 운, 사주 달력(절기)이라 실제 양력 날짜를 붙인다('12월인데 왜 11월?' 방지)
      var LVW = function (s) { return String(s || '').replace(/대운/g, '10년 운').replace(/세운/g, '올해 운').replace(/월운/g, '이번 달 운').replace(/일진/g, '오늘 운').replace(/원국/g, '타고난 사주'); };
      p.hier = LVW(p.hier); p.env = LVW(p.env);
      // 2026-12-04 가독성: 계산 공식 줄(세력 계산·몫 배수)은 지우지 않고 '계산 방식 보기' 접기 안으로
      if (p.ol) body += '<p class="fx-sub"><b>타고난 사주 위에 운을 겹치면</b></p>' + String(p.ol).replace(/<p class="lv-sm">(세력 계산: [^<]*)<\/p>/, '<details class="lb-more"><summary>계산 방식 보기</summary><p class="lv-sm">$1</p></details>');
      if (p.hier) body += '<p class="fx-sub"><b>큰 운과 작은 운의 방향</b></p>' + p.hier;
      var dom = '';
      if (TOPIC[id] && F.tenGodRoles && root.MantraTenGodRoles) {
        try { var tr = root.MantraTenGodRoles.luck(cur.M, cur.ch, V().layersOf(cur.M, cur.ch, it.seun, 'seun')), me = tr.layers[tr.layers.length - 1], d = (me.B.domains || []).filter(function (q) { return q.key === TOPIC[id]; })[0];
          if (d) dom = '<p><b>올해 ' + E(d.name) + ' 쪽 판정</b> <span class="lv-chip ' + (d.tone === 'good' ? 'good' : d.tone === 'bad' ? 'bad' : '') + '">' + E(d.toneK) + '</span> ' + E(d.basis) + (d.note ? ' · ' + E(d.note) : '') + '</p>'; } catch (e) { }
      }
      if (p.env) body += '<details class="lb-more"><summary>모두에게 같은 이달의 기운(외부 환경) 보기</summary>' + p.env + '</details>';
      body = dom + body;
      if (!body) return '';
      var gz = function (x) { return x ? cur.M.STEM[x.s] + cur.M.BR[x.b] : ''; };
      var md = function (ms) { var d = new Date(ms + 9 * 3600e3); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; }, ymd = function (ms) { var d = new Date(ms + 9 * 3600e3); return d.getUTCFullYear() + '.' + (d.getUTCMonth() + 1) + '.' + d.getUTCDate(); };
      var span = function (a, b, f) { return a != null && b != null ? '(' + f(a) + '~' + f(b - 864e5) + ')' : ''; };
      return box('重疊 · 지금 겹친 운', '지금 겹쳐 있는 운: ' + [gz(it.daeun) && '10년 운 ' + gz(it.daeun) + (it.daeun.startAge != null ? '(' + it.daeun.startAge + '세~)' : ''), gz(it.seun) && '올해 운 ' + gz(it.seun) + span(it.seunStart, it.seunEnd, ymd), '이번 달 운 ' + gz(it.wolun) + span(it.wolun.startMs, it.wolunEnd, md)].filter(Boolean).join(' → '),
        '타고난 오행 위에 10년 운, 올해 운, 이번 달 운이 차례로 쌓여 지금의 기운이 돼요. 사주의 해와 달은 달력 1일이 아니라 절기(입춘·입동 같은 날)에 바뀌어서, 기간을 날짜로 함께 적었어요.', body,
        '만세력 운세 흐름의 오행 겹쳐 보기와 같은 계산이에요. 설명용이라 흐름 점수·그래프는 바뀌지 않아요.', E);
    };
  }

  // 타이밍 장: 올해부터 3년 세운마다 그 주제 십성 구조·영역 판정
  var TIMING = { timeline_wealth_06: 'wealth', timeline_wealth_10: 'wealth', timeline_wealth_14: 'wealth', timeline_career_08: 'career', timeline_career_14: 'career', timeline_love_08: 'love', timeline_love_14: 'love' };
  var TOPIC_K = { wealth: '재물', career: '커리어', love: '인연' };
  // 2026-12-06: 3년 블록 쉬운 카드 — 해마다 한 장, 좋은 해 초록·조심할 해 빨강, 명리 용어는 '명리 근거 보기'로
  var BASIS_P = { '재성이 들어옴': '돈이 되는 일과 기회가 눈에 잘 띄는 해예요.', '식상(재성의 뿌리)이 들어옴': '내 솜씨와 결과물이 돈으로 이어질 바탕이 생기는 해예요.', '재물 구조가 바뀜': '돈이 들어오고 나가는 짜임이 바뀌는 해예요.', '관성(직장·책임)이 들어옴': '맡는 책임과 자리가 커지는 해예요.', '인성(자격·문서)이 들어옴': '자격·문서·배움이 힘이 되는 해예요.', '일 구조가 바뀜': '일하는 판이 새로 짜이는 해예요.' };
  var TONE_P = { good: ['좋은 해', '기회를 적극적으로 써 보세요.'], bad: ['조심할 해', '크게 벌이기보다 지키는 쪽이 안전해요.'], mixed: ['좋고 나쁨이 섞인 해', '좋은 쪽만 골라 쓰고 무리한 약속은 피하세요.'] };
  var CHG_EASY = { siksaengjae: '하는 일이 돈으로 이어지는 흐름', jaesaenggwan: '번 것이 자리·신용으로 이어지는 흐름', gwanin: '책임이 인정·자격으로 이어지는 흐름', salin: '압박을 실력으로 바꾸는 흐름', sikjesal: '실력으로 압박을 다루는 흐름', gyeongwan: '내 주장이 윗사람·규칙과 부딪히는 흐름', paein: '거친 재주를 공부가 다듬는 흐름', jaegeugin: '현실 문제가 공부·생각을 누르는 흐름', dosik: '걱정·딴생각이 결과물을 막는 흐름', honjap: '기준과 책임이 여러 갈래로 겹치는 흐름', bigeopjaeng: '돈·몫을 사람들과 나누게 되는 흐름' };
  var KIND_P = { new: '이 새로 생겨요', up: '이 강해져요', down: '이 약해져요', gone: '이 풀려요' };
  function timing(id) {
    return function (E) {
      var TG = root.MantraTenGodRoles; if (!F.tenGodRoles || !TG || !V()) return '';
      var M = cur.M, ch = cur.ch, key = TIMING[id], y0 = nowItems().sajuYear || kstYear(nowMs()), li = [], tk = TOPIC_K[key];
      for (var y = y0; y < y0 + 3; y++) {
        try {
          var se = M.seunRange(ch, y, y)[0]; if (!se) continue;
          var tr = TG.luck(M, ch, V().layersOf(M, ch, se, 'seun')), me = tr.layers[tr.layers.length - 1];
          var d = (me.B.domains || []).filter(function (q) { return q.key === key; })[0];
          var chs = (me.B.changes || []).filter(function (c) { return (c.kind !== 'gone' || c.tone === 'good') && CHG_EASY[c.key]; }).slice(0, 2);
          var tone = d ? (d.tone === 'good' || d.tone === 'bad' ? d.tone : 'mixed') : 'flat', tp = TONE_P[tone];
          var head0 = d ? String(d.basis).split(' · ')[0].split(' / ')[0] : '';
          var what = d ? (BASIS_P[head0] || (key === 'love' ? '배우자 자리(내 곁의 사람)가 움직이는 해예요.' : tk + ' 쪽에 변화가 들어오는 해예요.')) + ' ' + tp[1] : tk + ' 쪽으로는 크게 달라지는 게 없는 해예요. 하던 대로 꾸준히 가면 돼요.';
          var chg = chs.map(function (c) { return CHG_EASY[c.key] + KIND_P[c.kind]; });
          var raw = [d ? d.basis : ''].concat((me.B.changes || []).slice(0, 2).map(function (c) { return c.name + ' ' + c.kindK; })).filter(Boolean).join(' · ');
          li.push('<li class="lb-y is-' + tone + '"><div class="lb-yh"><b>' + y + '년</b><small>' + E(M.STEM[se.s] + M.BR[se.b]) + '년' + (y === y0 ? ' · 올해' : '') + '</small><span class="lb-yt">' + E(d ? tp[0] : '평소 흐름') + '</span></div>' +
            '<p>' + E(what) + '</p>' + (chg.length ? '<p class="lb-yc">이 해에 달라지는 점 — ' + E(chg.join(', ')) + '.</p>' : '') +
            (raw ? '<details class="lb-yd"><summary>명리 근거 보기</summary><span class="lv-sm">' + E(raw) + '</span></details>' : '') + '</li>');
        } catch (e) { }
      }
      if (!li.length) return '';
      return box('올해 운 · 앞으로 3년', '올해부터 3년, ' + tk + ' 쪽은 어떤 해일까', '해마다 들어오는 운이 내 사주와 만나 ' + tk + ' 쪽에 어떤 변화를 만드는지 한 해씩 봤어요. 초록은 좋은 해, 빨강은 조심할 해예요.',
        '<ol class="lb-years">' + li.join('') + '</ol>', '판정은 그 해에 들어오는 운의 역할로 본 것이고, 위 흐름 점수는 바뀌지 않아요.', E);
    };
  }

  // 강점·약점: 원국 십성 작용 요약
  function natalTg(E) {
    var TG = root.MantraTenGodRoles; if (!F.tenGodRoles || !TG) return '';
    var a; try { a = TG.analyze(cur.M, cur.ch); } catch (e) { return ''; }
    if (!a || !a.summary || !a.summary.length) return '';
    return box('十星 · 다섯 가지 힘', '강점과 약점을 만드는 다섯 가지 힘', '비겁·식상·재성·관성·인성 중 어느 힘이 크고, 그 힘이 이 사주에서 실제로 도움으로 쓰이는지 부담이 되는지를 함께 봐요.',
      '<ul class="fx-ul">' + a.summary.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul>', '만세력 오행·강약 탭의 십성 작용 분석과 같은 판정이에요.', E);
  }

  var MAP = { timeline_self_24: turns, timeline_self_25: natalTg };   // timeline_self_20 시대 흐름 상자는 2026-11-20 뺌(시대 흐름은 만세력 운세 흐름 카드에만)
  Object.keys(TOPIC).forEach(function (id) { MAP[id] = flowNow(id); });
  Object.keys(TIMING).forEach(function (id) { MAP[id] = timing(id); });

  function html(c, esc) {
    var id = c && (c.editorialContractId || c.id), f = MAP[id]; if (!f || !cur || !ready) return '';
    var FO = R.FactOnce, sd = c.readingVisualData; if (FO && sd && c.id && !FO.own(sd, 'lb:' + id, c.id)) return '';
    try { return f(esc || esc0) || ''; } catch (e) { return ''; }
  }

  // ── 스위치·모듈 불러오기 ──
  function localFlags() {
    var o = {}; try { var f = root.MANTRA_FLAGS || {}; NAMES.forEach(function (k) { if (f[k] === true) o[k] = true; }); var h = root.location && root.location.hostname || ''; if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) { var m = (root.location.search || '').match(/[?&]mantraFlags=([A-Za-z,]*)/); if (m) m[1].split(',').forEach(function (k) { if (NAMES.indexOf(k) >= 0) o[k] = true; }); } } catch (e) { } return o;
  }
  function load(src) { return new Promise(function (ok) { var s = DOC.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = ok; DOC.head.appendChild(s); }); }
  function init() {
    if (!DOC || typeof fetch === 'undefined') return;
    var lf = localFlags(), getFlags = root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); }) : fetch('/api/luck-flags').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    Promise.resolve(getFlags).catch(function () { return null; }).then(function (d) {
      d = d || {}; NAMES.forEach(function (k) { F[k] = lf[k] === true || d[k] === true; });
      if (!NAMES.some(function (k) { return F[k]; })) return;
      var V_ = '?v=20261206-plain', need = [].concat(F.luckOverlay ? ['/luck-overlay.js'] : [], F.tenGodRoles || F.luckEnv ? ['/ten-god-roles.js'] : [], F.luckEnv ? ['/luck-env.js'] : [], ['/luck-layers-view.js']);
      return need.reduce(function (p, u) { return p.then(function () { if (DOC.querySelector('script[src^="' + u + '"]')) return; return load(u + V_); }); }, Promise.resolve())   /* 다른 모듈(topic-deep)이 같은 파일을 먼저 넣었으면 건너뛴다 — 차례마다 다시 확인 */.then(function () {
        if (root.MantraLuckView && !DOC.getElementById('lv-css')) { var st = DOC.createElement('style'); st.id = 'lv-css'; st.textContent = root.MantraLuckView.CSS + '.lb-blk .lv-ol{padding-left:0}.lb-blk details.lb-more{margin:8px 0}.lb-blk details.lb-more>summary{cursor:pointer;font-size:.86rem;opacity:.8}'; DOC.head.appendChild(st); }
        ready = !!root.MantraLuckView; rev++;
      });
    });
  }

  R.LuckLayerBlocks = { set: set, html: html, init: init, MAP: MAP, get ready() { return ready; }, get rev() { return rev; },
    _force: function (flags) { F = Object.assign({}, flags || {}); ready = true; rev++; } };
  if (DOC && DOC.readyState !== 'loading') init(); else if (DOC) DOC.addEventListener('DOMContentLoaded', init);
  if (typeof module !== 'undefined' && module.exports) module.exports = R.LuckLayerBlocks;
})(typeof window !== 'undefined' ? window : globalThis);
