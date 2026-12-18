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
    var PL = function (x) { return String(x || '').replace(/^\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]\s*→\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]\s*:\s*/, '').replace(/\(용신\)/g, '(나에게 꼭 필요한 것)').replace(/\(희신\)/g, '(도움이 되는 것)').replace(/\((기신|구신)\)/g, '(부담이 되는 것)').replace(/\(한신\)/g, '(크게 상관없는 것)').replace(/천간 기운/g, '겉으로 보이는 일').replace(/지지 기운/g, '생활에서 겪는 일'); };   // 2026-12-04 고객 화면 쉬운 말
    var li = rows.map(function (r) { var t = r.t; return '<li><b>' + E(r.label) + '</b> <span class="lv-chip ' + (t.level === 'high' ? 'bad' : '') + '">' + E(t.levelK) + '</span> ' + E(PL(t.text)) + (t.level !== 'low' && t.signals.length ? '<br><span class="lv-sm">' + E(PL(t.signals.slice(0, 2).map(function (q) { return q.text; }).join(' '))) + '</span>' : '') + '</li>'; }).join('');
    var hi = ''; try { var h = it.seun ? LE.hierarchy(M, ch, V().layersOf(M, ch, it.seun, 'seun')) : null; if (h) hi = '<p><b>지금 지나는 10년과 올해</b> ' + E(h.text) + '</p>'; } catch (e) { }
    var big = rows.filter(function (r) { return r.t.level === 'high'; }).length;
    return box('轉機 · 바뀌는 지점', big ? '앞으로 생활이 크게 바뀌는 때 ' + big + '번' : '앞으로 몇 해, 해가 바뀔 때', '해는 매년 바뀌어도 생활까지 확 바뀌는 때는 많지 않아요. 이사나 이직처럼 큰일은 그런 때에 맞춰 보세요.',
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
      if (p.ol) body += '<p class="fx-sub"><b>지금 나에게 많아진 것과 모자란 것</b></p>' + String(p.ol).replace(/<p class="lv-sm">(세력 계산: [^<]*)<\/p>/, '<details class="lb-more"><summary>계산 방식 보기</summary><p class="lv-sm">$1</p></details>');
      if (p.hier) body += '<p class="fx-sub"><b>10년, 올해, 이번 달이 서로 맞는지</b></p>' + p.hier;
      var dom = '';
      if (TOPIC[id] && F.tenGodRoles && root.MantraTenGodRoles) {
        try { var tr = root.MantraTenGodRoles.luck(cur.M, cur.ch, V().layersOf(cur.M, cur.ch, it.seun, 'seun')), me = tr.layers[tr.layers.length - 1], d = (me.B.domains || []).filter(function (q) { return q.key === TOPIC[id]; })[0];
          if (d) dom = '<p><b>올해 ' + E(d.name) + ' 쪽은</b> <span class="lv-chip ' + (d.tone === 'good' ? 'good' : d.tone === 'bad' ? 'bad' : '') + '">' + E(d.toneK) + '</span> ' + E(d.basis) + (d.note ? ' · ' + E(d.note) : '') + '</p>'; } catch (e) { }
      }
      if (p.env) body += '<details class="lb-more"><summary>이번 달 날씨와 분위기 보기(누구에게나 같아요)</summary>' + p.env + '</details>';
      body = dom + body;
      if (!body) return '';
      var gz = function (x) { return x ? cur.M.STEM[x.s] + cur.M.BR[x.b] : ''; };
      var md = function (ms) { var d = new Date(ms + 9 * 3600e3); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; }, ymd = function (ms) { var d = new Date(ms + 9 * 3600e3); return d.getUTCFullYear() + '.' + (d.getUTCMonth() + 1) + '.' + d.getUTCDate(); };
      var span = function (a, b, f) { return a != null && b != null ? '(' + f(a) + '~' + f(b - 864e5) + ')' : ''; };
      return box('重疊 · 지금 겹친 운', '지금 겹쳐 있는 운: ' + [gz(it.daeun) && '10년 운 ' + gz(it.daeun) + (it.daeun.startAge != null ? '(' + it.daeun.startAge + '세~)' : ''), gz(it.seun) && '올해 운 ' + gz(it.seun) + span(it.seunStart, it.seunEnd, ymd), '이번 달 운 ' + gz(it.wolun) + span(it.wolun.startMs, it.wolunEnd, md)].filter(Boolean).join(' → '),
        '요즘 왜 이런지 궁금했다면 여기를 보세요. 지난 몇 년과 올해, 이번 달 일이 한꺼번에 겹쳐 있어요. 사주의 달은 1일이 아니라 입춘·입동 같은 날에 바뀌어서 날짜도 같이 적었어요.', body,
        '설명용이라 흐름 점수·그래프는 바뀌지 않아요.', E);
    };
  }

  // 타이밍 장: 올해부터 3년 세운마다 그 주제 십성 구조·영역 판정
  var TIMING = { timeline_wealth_06: 'wealth', timeline_wealth_10: 'wealth', timeline_wealth_14: 'wealth', timeline_career_08: 'career', timeline_career_14: 'career', timeline_love_08: 'love', timeline_love_14: 'love' };
  var TOPIC_K = { wealth: '재물', career: '커리어', love: '인연' };
  // 2026-12-06: 3년 블록 쉬운 카드 — 해마다 한 장, 좋은 해 초록·조심할 해 빨강, 명리 용어는 '명리 근거 보기'로
  var BASIS_P = { '재성이 들어옴': '돈이 되는 일과 기회가 눈에 잘 띄는 해예요.', '식상(재성의 뿌리)이 들어옴': '내가 만들고 해낸 것이 슬슬 돈이 되기 시작하는 해예요.', '재물 구조가 바뀜': '돈이 들어오는 곳도, 나가는 곳도 바뀌는 해예요.', '관성(직장·책임)이 들어옴': '맡는 일이 많아지고 자리도 올라가는 해예요.', '인성(자격·문서)이 들어옴': '자격증을 따거나 배워 둔 것이 도움이 되는 해예요.', '일 구조가 바뀜': '하는 일이나 같이 일하는 사람이 바뀌는 해예요.' };
  var TONE_P = { good: ['좋은 해', '망설이던 일이 있으면 이 해에 해 보세요.'], bad: ['조심할 해', '새로 벌이지 말고 가진 것부터 지키세요.'], mixed: ['좋고 나쁨이 섞인 해', '좋은 제안도 한 번 더 따져 보고, 무리한 약속은 하지 마세요.'] };
  var CHG_EASY = { siksaengjae: '하는 일이 돈이 되는 일', jaesaenggwan: '돈을 벌면서 믿음까지 얻는 일', gwanin: '맡은 일을 해내고 인정받는 일', salin: '힘든 일을 겪고 실력이 느는 일', sikjesal: '까다로운 일을 실력으로 이겨 내는 일', gyeongwan: '윗사람이나 규칙과 부딪히는 일', paein: '배워서 솜씨가 다듬어지는 일', jaegeugin: '돈 걱정 때문에 공부가 밀리는 일', dosik: '걱정만 하다가 시작을 못 하는 일', honjap: '여기저기서 서로 다른 일을 시키는 일', bigeopjaeng: '내 돈이나 몫을 나눠야 하는 일' };
  var KIND_P = { new: '이 새로 생겨요', up: '이 늘어요', down: '이 줄어요', gone: '이 사라져요' };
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
          var what = d ? (BASIS_P[head0] || (key === 'love' ? '내 곁의 사람과 사이가 달라지는 해예요.' : tk + ' 쪽에 변화가 생기는 해예요.')) + ' ' + tp[1] : tk + ' 쪽으로는 크게 달라지는 게 없는 해예요. 하던 대로 꾸준히 가면 돼요.';
          var chg = chs.map(function (c) { return CHG_EASY[c.key] + KIND_P[c.kind]; });
          var raw = [d ? d.basis : ''].concat((me.B.changes || []).slice(0, 2).map(function (c) { return c.name + ' ' + c.kindK; })).filter(Boolean).join(' · ');
          li.push('<li class="lb-y is-' + tone + '"><div class="lb-yh"><b>' + y + '년</b><small>' + E(M.STEM[se.s] + M.BR[se.b]) + '년' + (y === y0 ? ' · 올해' : '') + '</small><span class="lb-yt">' + E(d ? tp[0] : '평소와 비슷') + '</span></div>' +
            '<p>' + E(what) + '</p>' + (chg.length ? '<p class="lb-yc">이 해에는 — ' + E(chg.join(', ')) + '.</p>' : '') +
            (raw ? '<details class="lb-yd"><summary>명리 근거 보기</summary><span class="lv-sm">' + E(raw) + '</span></details>' : '') + '</li>');
        } catch (e) { }
      }
      if (!li.length) return '';
      return box('올해 운 · 앞으로 3년', '올해부터 3년, ' + tk + ' 쪽은 어떤 해일까', tk + ' 쪽에 무슨 일이 생기는지 한 해씩 적었어요. 초록은 좋은 해, 빨강은 조심할 해예요.',
        '<ol class="lb-years">' + li.join('') + '</ol>', '판정은 그 해에 들어오는 운의 역할로 본 것이고, 위 흐름 점수는 바뀌지 않아요.', E);
    };
  }

  // 강점·약점: 원국 십성 작용 요약
  function natalTg(E) {
    var TG = root.MantraTenGodRoles; if (!F.tenGodRoles || !TG) return '';
    var a; try { a = TG.analyze(cur.M, cur.ch); } catch (e) { return ''; }
    if (!a || !a.summary || !a.summary.length) return '';
    return box('十星 · 다섯 가지 힘', '나를 돕는 것과 지치게 하는 것', '사람에게는 자립심, 표현력, 돈 감각, 책임감, 생각하는 힘이 있어요. 많다고 다 좋은 건 아니에요. 어떤 건 나를 돕고, 어떤 건 나를 지치게 해요.',
      '<ul class="fx-ul">' + a.summary.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul>', '', E);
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
      var V_ = '?v=20261216-mob3', need = [].concat(F.luckOverlay ? ['/luck-overlay.js'] : [], F.tenGodRoles || F.luckEnv ? ['/ten-god-roles.js'] : [], F.luckEnv ? ['/luck-env.js'] : [], ['/luck-layers-view.js']);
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
