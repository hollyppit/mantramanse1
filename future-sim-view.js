/* 미래 시뮬레이션(천명감찰관) — 만세력 탭 화면(2026-12-11). 표시 전용, 엔진 값은 future-sim.js(어댑터)로만 읽는다.
 *  · 대화는 누적형. 기록은 이 기기(localStorage)에만, 명식마다 따로(MantraFutureSim.profileKey) 저장하고 명식 저장소와 섞지 않는다.
 *  · 타임라인의 "운의 흐름·명리 근거"는 AI 답이 아니라 보낼 때 엔진으로 계산한 근거 묶음(pack)에서 그대로 그린다. AI 는 예상 변화·주의·대응만.
 *  · 서버: /api/future-sim (functions/api/future-sim.js). 이름·생년월일은 보내지 않는다.
 *  브라우저: window.MantraFutureSimView = { html(M, ch, opts), injectCss() }
 */
(function (root) {
  'use strict';
  var F = function () { return root.MantraFutureSim; };
  var LS = { get: function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: function (k) { try { root.localStorage.removeItem(k); } catch (e) { } } };
  var K_DEV = 'mantra-fsim-device', K_CONS = 'mantra-fsim-consent', K_CONV = 'mantra-fsim-v1:';
  var MAX_CONV = 20, MAX_TURN = 40;
  var ERR = {
    'device-limit': '오늘 물을 수 있는 횟수를 모두 쓰셨습니다. 한국 시간 자정이 지나면 다시 열립니다.',
    'ip-limit': '이 네트워크에서 오늘 쓸 수 있는 횟수가 다 찼습니다. 내일 다시 찾아 주십시오.',
    'daily-limit': '오늘은 찾는 이가 많아 감찰을 잠시 멈췄습니다. 내일 다시 찾아 주십시오.',
    'cost-limit': '지금은 감찰을 열 수 없습니다. 잠시 뒤 다시 시도해 주십시오.',
    'ai-off': '천명감찰관이 지금은 자리를 비웠습니다.', 'ai-unavailable': '천명감찰관이 지금은 자리를 비웠습니다.',
    'ai-invalid': '답을 가다듬지 못했습니다. 다시 물어 주십시오.', 'ai-failed': '답을 받아 오지 못했습니다. 다시 시도해 주십시오.',
    'bad-input': '명식 정보를 읽지 못했습니다. 사주 입력을 확인해 주십시오.', 'network': '연결이 끊겼습니다. 다시 시도해 주십시오.'
  };
  var STAGES = ['명반을 펼쳐 네 기둥을 세웁니다', '지금 걷는 대운의 물길을 짚습니다', '해마다 드는 세운을 겹쳐 봅니다', '달마다 바뀌는 월운의 결을 셉니다', '갈림길마다 앞날을 비추어 봅니다', '들려 드릴 말을 고르고 있습니다'];
  // 로딩 단계 문구를 지금 명식에 맞춰 만든다(엔진 묶음에 있는 간지·연도만 씀)
  function stagesOf(pack) {
    try {
      var cur = (pack.daeun || []).filter(function (d) { return d.current; })[0], ys = pack.years || [], ms = pack.months || [];
      return [
        '명반을 펼칩니다 · 일간 ' + pack.natal.dayMaster + (pack.natal.strength ? ', ' + pack.natal.strength : ''),
        cur ? gzShort(cur.gz) + ' 대운의 물길을 짚습니다' : STAGES[1],
        ys.length ? ys[0].year + (ys.length > 1 ? '~' + ys[ys.length - 1].year : '') + '년 세운을 겹쳐 봅니다' : STAGES[2],
        ms.length ? '월운 ' + ms.length + '달의 결을 하나씩 셉니다' : STAGES[3],
        STAGES[4], STAGES[5]];
    } catch (e) { return STAGES; }
  }
  function waitHtml() {
    var st = S.stages || STAGES, k = Math.min(S.stage, st.length - 1);
    return '<div class="fs-wait" role="status" aria-live="polite"><p class="fs-wait-h"><span class="fs-spin" aria-hidden="true"></span>천명감찰관이 운을 살피고 있습니다</p><ol class="fs-steps">'
      + st.map(function (t, i) { return '<li class="' + (i < k ? 'fs-done' : i === k ? 'fs-now' : '') + '">' + esc(t) + '</li>'; }).join('')
      + '</ol><p class="fs-wait-f">보통 20초 안팎 걸립니다. 이 화면을 떠나지 말아 주십시오.</p></div>';
  }
  // 읽기 쉽게: 문장이 많은 문단은 두 문장씩 나누고, 등급 낱말·시점은 눈에 띄게
  function paras(list) {
    var out = []; (list || []).forEach(function (t) {
      var ss = String(t || '').match(/[^.!?。]+[.!?。]+[\s]*|[^.!?。]+$/g) || [String(t || '')];
      if (ss.length <= 3) { out.push(String(t)); return; }
      for (var i = 0; i < ss.length; i += 2) out.push(ss.slice(i, i + 2).join('').trim());
    }); return out.filter(Boolean);
  }
  function rich(t) {
    return esc(t).replace(/(\d{4}년(?:\s?(?:상반기|하반기|\d{1,2}월))?|\d{1,2}월(?![가-힣]*일)|(?:상|하)반기)/g, '<b class="fs-when">$1</b>')
      .replace(/(좋음|무난|조심)(?=[^가-힣]|[이의은을으로과와에입합]|$)/g, function (m, g) { return '<span class="fs-gw fs-gw-' + GC[g] + '">' + g + '</span>'; });
  }
  var EXAMPLES = ['내년에 사업을 시작해도 될까요?', '퇴사를 고민하고 있습니다.', '새 인연이 들어올 흐름인가요?', '2027 하반기에는 어떤 변화가 있나요?', '6개월 뒤에 움직이는 편이 유리할까요?'];
  var FOLLOW = function (y) { return ['6개월 뒤에 시작하면?', '규모를 절반으로 줄이면?', y + ' 하반기만 자세히', '가장 위험한 시기는?']; };
  var ICON = '<svg class="fs-ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 7.2v9.6"/><path d="M18 10.2c0 4-5 3.6-10.6 7"/></svg>';
  var LETTER = 'ABCD';

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var S = { M: null, ch: null, key: null, convs: [], cur: null, draft: '', busy: false, stage: 0, err: null, retry: null, status: null, statusLoading: false, histOpen: false, sel: {}, more: {}, sct: {}, consent: LS.get(K_CONS) === '1' };
  var timer = null, bound = false;

  function device() {
    var v = LS.get(K_DEV); if (v && /^[a-z0-9]{16,40}$/.test(v)) return v;
    var a = new Uint8Array(12); try { root.crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256); }
    v = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); LS.set(K_DEV, v); return v;
  }
  function loadStatus() {
    if (S.status || S.statusLoading) return; S.statusLoading = true;
    root.fetch('/api/future-sim?a=status&device=' + device()).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
      S.statusLoading = false; S.status = d && typeof d.enabled === 'boolean' ? d : { enabled: false, left: 0, limit: 0, unreachable: !d }; paint();
    });
  }
  // ── 대화 기록(이 기기, 명식별) ──
  function loadConvs(key) { try { var l = JSON.parse(LS.get(K_CONV + key) || '[]'); return Array.isArray(l) ? l.filter(function (c) { return c && c.id && Array.isArray(c.turns); }) : []; } catch (e) { return []; } }
  function saveConvs() {
    if (!S.key) return; var list = S.convs.filter(function (c) { return c.turns.length; }).slice(0, MAX_CONV);
    if (!LS.set(K_CONV + S.key, JSON.stringify(list))) { list = list.slice(0, 5); LS.set(K_CONV + S.key, JSON.stringify(list)); }
  }
  function newConv() { var c = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), title: '', turns: [], years: [], months: [] }; S.convs.unshift(c); S.cur = c.id; return c; }
  function conv() { var c = S.convs.filter(function (x) { return x.id === S.cur; })[0]; return c || newConv(); }
  function useProfile(M, ch) {
    var key = null; try { key = F().profileKey(M, ch); } catch (e) { key = null; }
    S.M = M; S.ch = ch;
    if (key !== S.key) { S.key = key; S.convs = key ? loadConvs(key) : []; S.cur = S.convs[0] ? S.convs[0].id : null; S.err = null; S.retry = null; S.sel = {}; S.more = {}; }
  }

  // ── 그리기 ──
  var GC = { '좋음': 'good', '무난': 'ok', '조심': 'care' };
  function gchip(g) { return g ? '<span class="fs-g fs-g-' + (GC[g] || 'ok') + '">' + esc(g) + '</span>' : ''; }
  function atLabel(at, row) {
    if (/^\d{4}$/.test(at)) return at + '년';
    var y = at.slice(0, 4), m = +at.slice(5, 7); return y + '.' + m + '월';
  }
  function gzShort(gz) { return String(gz || '').replace(/\(.*\)/, ''); }
  function nowLine(pack) {
    if (!pack) return '';
    var cur = (pack.daeun || []).filter(function (d) { return d.current; })[0], y = (pack.years || [])[0];
    return '<div class="fs-me"><span>일간 <b>' + esc(pack.natal.dayMaster) + '</b></span><span>' + esc(pack.natal.strength || '') + '</span>'
      + (cur ? '<span>지금 대운 <b>' + esc(gzShort(cur.gz)) + '</b> ' + gchip(cur.grade) + '</span>' : '')
      + (y ? '<span>' + y.year + '년 세운 <b>' + esc(gzShort(y.gz)) + '</b> ' + gchip(y.grade) + '</span>' : '') + '</div>';
  }
  function rowDetail(row, kind) {
    if (!row) return '<p class="fs-dim">이 시점은 엔진 근거가 없습니다.</p>';
    var dom = row.domains ? Object.keys(row.domains).map(function (k) { return '<span class="fs-dm">' + esc(k) + ' ' + gchip(row.domains[k]) + '</span>'; }).join('') : '';
    return '<div class="fs-eng"><div class="fs-eng-h"><b>' + esc(gzShort(row.gz)) + '</b> ' + (kind === 'year' ? '세운' : '월운') + ' ' + gchip(row.grade)
      + '<span class="fs-dim">' + esc(row.tenGod) + ' · ' + esc(row.unseong || '') + (row.flow ? ' · ' + esc(row.flow) + ' 흐름' : '') + (row.alert && row.alert.length ? ' · ' + esc(row.alert.join('·')) : '') + (row.daeun ? ' · ' + esc(row.daeun) : '') + (row.daeunChange ? ' · ' + esc(row.daeunChange) : '') + (row.term ? ' · ' + esc(row.term) + ' ' + esc(row.startDay) + '~' : '') + '</span></div>'
      + (row.basis && row.basis.length ? '<ul class="fs-basis">' + row.basis.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '')
      + (dom ? '<div class="fs-dms">' + dom + '</div>' : '') + '</div>';
  }
  function narrow() { return !!(root.matchMedia && root.matchMedia('(max-width:640px)').matches); }
  // 갈래 비교 타임라인: 맨 윗줄 = 엔진 운 흐름(모든 갈래 공통), 아래 = 갈래별 선과 노드
  function timeline(t, ti) {
    var R = t.reply, sc = R.scenarios || [], rows = t.rows || {};
    var cols = []; sc.forEach(function (s) { s.points.forEach(function (p) { if (cols.indexOf(p.at) < 0) cols.push(p.at); }); });
    cols.sort(); if (!cols.length) return '';
    var sel = S.sel[ti] || { s: 0, at: sc[0].points[0].at };
    var gridCols = 'style="grid-template-columns:var(--fs-lab) repeat(' + cols.length + ',minmax(64px,1fr))"';
    var head = '<div class="fs-tl-row fs-tl-time" ' + gridCols + '><span class="fs-tl-lab"></span>' + cols.map(function (c) { return '<span class="fs-tl-t">' + esc(atLabel(c)) + '</span>'; }).join('') + '</div>';
    var luck = '<div class="fs-tl-row fs-tl-luck" ' + gridCols + '><span class="fs-tl-lab">운의 흐름<small>엔진 계산</small></span>' + cols.map(function (c) { var r = rows[c]; return '<span class="fs-tl-c">' + (r ? '<i class="fs-dot fs-g-' + (GC[r.grade] || 'ok') + '" title="' + esc(r.grade || '') + '"></i><small>' + esc(gzShort(r.gz)) + '</small>' : '<small class="fs-dim">—</small>') + '</span>'; }).join('') + '</div>';
    var paths = sc.map(function (s, si) {
      var have = {}; s.points.forEach(function (p) { have[p.at] = p; });
      var idx = cols.map(function (c, i) { return have[c] ? i : -1; }).filter(function (i) { return i >= 0; }), a = idx[0], b = idx[idx.length - 1];
      return '<div class="fs-tl-row fs-tl-path fs-p' + si + '" ' + gridCols + '><span class="fs-tl-lab"><b>' + LETTER[si] + '</b> ' + esc(s.title) + '</span>'
        + cols.map(function (c, i) {
          var on = have[c], line = i >= a && i <= b ? (i === a ? ' fs-l-r' : i === b ? ' fs-l-l' : ' fs-l-b') : '';
          if (a === b) line = '';
          return '<span class="fs-tl-c' + line + '">' + (on ? '<button type="button" class="fs-node' + (sel.s === si && sel.at === c ? ' on' : '') + '" data-fs="node" data-t="' + ti + '" data-s="' + si + '" data-at="' + esc(c) + '" aria-label="' + esc(LETTER[si] + ' ' + s.title + ' ' + atLabel(c)) + '"></button>' : '') + '</span>';
        }).join('') + '</div>';
    }).join('');
    var s = sc[sel.s], p = s && s.points.filter(function (x) { return x.at === sel.at; })[0];
    if (narrow()) {   // 휴대폰: 시점을 세로로 내려 읽고, 갈래는 오른쪽 세로줄로
      var spans = sc.map(function (s2) { var have = {}; s2.points.forEach(function (q) { have[q.at] = 1; }); var ix = cols.map(function (c, i) { return have[c] ? i : -1; }).filter(function (i) { return i >= 0; }); return { have: have, a: ix[0], b: ix[ix.length - 1] }; });
      var gcv = 'style="grid-template-columns:1fr repeat(' + sc.length + ',44px)"';
      var vhead = '<div class="fs-tlv-row fs-tlv-head" ' + gcv + '><span class="fs-tlv-when">시점 · 운의 흐름</span>' + sc.map(function (s2, si) { return '<span class="fs-tlv-k fs-p' + si + '">' + LETTER[si] + '</span>'; }).join('') + '</div>';
      var vrows = cols.map(function (c, i) {
        var r0 = rows[c];
        return '<div class="fs-tlv-row" ' + gcv + '><span class="fs-tlv-when"><b>' + esc(atLabel(c)) + '</b>' + (r0 ? '<span>' + esc(gzShort(r0.gz)) + ' ' + gchip(r0.grade) + '</span>' : '') + '</span>'
          + spans.map(function (sp, si) {
            var line = sp.a !== sp.b && i >= sp.a && i <= sp.b ? (i === sp.a ? ' fs-l-r' : i === sp.b ? ' fs-l-l' : ' fs-l-b') : '';
            return '<span class="fs-tlv-c fs-p' + si + line + '">' + (sp.have[c] ? '<button type="button" class="fs-node' + (sel.s === si && sel.at === c ? ' on' : '') + '" data-fs="node" data-t="' + ti + '" data-s="' + si + '" data-at="' + esc(c) + '" aria-label="' + esc(LETTER[si] + ' ' + sc[si].title + ', ' + atLabel(c)) + '"></button>' : '') + '</span>';
          }).join('') + '</div>';
      }).join('');
      var names = '<ul class="fs-tlv-names">' + sc.map(function (s2, si) { return '<li class="fs-p' + si + '"><b>' + LETTER[si] + '</b> ' + esc(s2.title) + '</li>'; }).join('') + '</ul>';
      head = ''; luck = ''; paths = names + '<div class="fs-tlv">' + vhead + vrows + '</div>';
    }
    var r = rows[sel.at], kind = /^\d{4}$/.test(sel.at) ? 'year' : 'month';
    var detail = p ? '<div class="fs-tl-d"><div class="fs-tl-dh"><b>' + LETTER[sel.s] + ' · ' + esc(s.title) + '</b> — ' + esc(atLabel(sel.at)) + '</div>'
      + '<div class="fs-tl-dg"><div><h5>예상 변화</h5><p>' + rich(p.change) + '</p><h5>주의할 점</h5><p>' + rich(p.caution) + '</p><h5>대응 방향</h5><p>' + rich(p.action) + '</p></div>'
      + '<div class="fs-tl-eng"><h5>운의 흐름 · 명리 근거</h5>' + rowDetail(r, kind) + '</div></div></div>' : '';
    return '<div class="fs-tl"><div class="fs-tl-hd"><b>미래 타임라인</b><span class="fs-dim">점을 누르면 그 시점의 운과 대응이 열립니다' + (R.focus ? ' · 범위 ' + esc(R.focus.from) + ' ~ ' + esc(R.focus.to) : '') + '</span></div>'
      + (narrow() ? paths : '<div class="fs-tl-scroll"><div class="fs-tl-grid">' + head + luck + paths + '</div></div>') + detail
      + '<p class="fs-legend">' + gchip('좋음') + gchip('무난') + gchip('조심') + ' 운세 흐름 탭과 같은 기준의 등급입니다. 운은 모든 갈래에 같고, 갈래마다 달라지는 것은 선택의 결과입니다.</p></div>';
  }
  function scenarioCards(R, ti) {
    var sc = R.scenarios || []; if (!sc.length) return '';
    var on = Math.min(S.sct[ti] || 0, sc.length - 1);
    var tabs = sc.length > 1 ? '<div class="fs-sctabs" role="tablist" aria-label="갈래 고르기">' + sc.map(function (s, i) { return '<button type="button" role="tab" aria-selected="' + (i === on) + '" class="fs-p' + i + (i === on ? ' on' : '') + '" data-fs="sct" data-t="' + ti + '" data-s="' + i + '"><b>' + LETTER[i] + '</b> ' + esc(s.title) + '</button>'; }).join('') + '</div>' : '';
    return tabs + '<div class="fs-scs">' + sc.map(function (s, i) {
      return '<article class="fs-sc fs-p' + i + (i === on ? ' on' : '') + '"><div class="fs-sc-h" role="heading" aria-level="4"><b>' + LETTER[i] + '</b> ' + esc(s.title) + '</div><p class="fs-prem">' + esc(s.premise) + '</p>'
        + '<dl><dt>초기 변화</dt><dd>' + rich(s.early) + '</dd><dt>기회</dt><dd>' + rich(s.chance) + '</dd><dt class="fs-risk">위험</dt><dd>' + rich(s.risk) + '</dd><dt>대응 전략</dt><dd>' + rich(s.strategy) + '</dd></dl></article>';
    }).join('') + '</div>';
  }
  function aiTurn(t, ti, last) {
    var R = t.reply, say = paras(R.say), open = S.more[ti] || say.length <= 5, shown = open ? say : say.slice(0, 4);
    var y = t.rows && Object.keys(t.rows).sort()[0]; y = y ? y.slice(0, 4) : String(new Date().getFullYear() + 1);
    return '<div class="fs-turn fs-ai">' + (R.changed ? '<p class="fs-chg">바뀐 조건 · ' + esc(R.changed) + '</p>' : '')
      + '<div class="fs-b fs-b-ai fs-ans">' + shown.map(function (p, i) { return '<p' + (i === 0 ? ' class="fs-lead"' : '') + '>' + rich(p) + '</p>'; }).join('') + '</div>'
      + (open ? '' : '<button type="button" class="fs-more" data-fs="more" data-t="' + ti + '">이어서 듣기 (' + (say.length - 4) + ')</button>')
      + (R.ask ? '<div class="fs-b fs-b-ask"><span class="fs-ask-k">되묻습니다</span>' + rich(R.ask) + '</div>' : '')
      + scenarioCards(R, ti) + timeline(t, ti)
      + (last && (R.scenarios || []).length ? '<div class="fs-chips" aria-label="이어서 물어보기">' + FOLLOW(y).map(function (q) { return '<button type="button" data-fs="ask" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '')
      + '</div>';
  }
  function inner() {
    var M = S.M, ch = S.ch, c = S.convs.filter(function (x) { return x.id === S.cur; })[0], turns = c ? c.turns : [];
    var st = S.status, off = st && !st.enabled, pack = null;
    try { pack = ch ? F().build(M, ch, {}) : null; } catch (e) { pack = null; }
    var hist = S.histOpen ? '<div class="fs-hist" role="list">' + (S.convs.filter(function (x) { return x.turns.length; }).map(function (x) {
      return '<div class="fs-hi' + (x.id === S.cur ? ' on' : '') + '" role="listitem"><button type="button" data-fs="open" data-id="' + esc(x.id) + '"><b>' + esc(x.title || '제목 없는 대화') + '</b><small>' + new Date(x.at).toLocaleDateString('ko-KR') + ' · 질문 ' + x.turns.filter(function (q) { return q.role === 'user'; }).length + '개</small></button><button type="button" class="fs-x" data-fs="del" data-id="' + esc(x.id) + '" aria-label="이 대화 지우기">×</button></div>';
    }).join('') || '<p class="fs-dim">아직 남긴 대화가 없습니다.</p>') + '</div>' : '';
    var log = '<div class="fs-turn fs-ai"><div class="fs-b fs-b-ai fs-greet">찾아오셨군요. 당신의 명과 운을 살펴보겠습니다.</div>' + nowLine(pack)
      + (turns.length ? '' : '<div class="fs-b fs-b-ai">무엇을 고르려 하시는지, 언제쯤인지 함께 말씀해 주십시오. 두 갈래 이상의 길이 있다면 그 길을 모두 적어 주셔도 좋습니다.</div><div class="fs-chips">' + EXAMPLES.map(function (q) { return '<button type="button" data-fs="ask" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>') + '</div>';
    var lastAi = -1; turns.forEach(function (t, i) { if (t.role === 'ai') lastAi = i; });
    turns.forEach(function (t, i) { log += t.role === 'user' ? '<div class="fs-turn fs-me-t"><div class="fs-b fs-b-me">' + esc(t.text) + '</div></div>' : aiTurn(t, i, i === lastAi); });
    if (S.busy) log += '<div class="fs-turn fs-ai"><div class="fs-b fs-b-ai fs-b-wait">' + waitHtml() + '</div></div>';
    if (S.err) log += '<div class="fs-turn fs-ai"><div class="fs-b fs-b-err" role="alert">' + esc(S.err) + (S.retry ? ' <button type="button" class="fs-retry" data-fs="retry">다시 시도</button>' : '') + '</div></div>';
    var left = st && st.enabled ? '<span class="fs-left">오늘 남은 질문 ' + st.left + '/' + st.limit + '</span>' : '';
    var form = off ? '<p class="fs-off">' + esc(st.unreachable ? '감찰 서버에 닿지 못했습니다. 잠시 뒤 다시 열어 주십시오.' : ERR['ai-off']) + '</p>'
      : '<form class="fs-form" id="fs-form" autocomplete="off">' + (S.consent ? '' : '<label class="fs-cons"><input type="checkbox" id="fs-cons"> 질문과 명식 요약(간지·운 등급, 이름·생년월일 제외)을 AI 에 보내 분석하는 데 동의합니다. 대화는 이 기기에만 남습니다.</label>')
      + '<div class="fs-inrow"><textarea id="fs-q" rows="1" maxlength="600" placeholder="천명감찰관에게 물어보십시오..." aria-label="천명감찰관에게 질문"' + (S.busy ? ' disabled' : '') + '>' + esc(S.draft) + '</textarea><button type="submit" class="fs-send"' + (S.busy ? ' disabled' : '') + '>묻기</button></div></form>';
    return '<header class="fs-hd"><h2 class="fs-ttl">' + ICON + '미래 시뮬레이션</h2><p class="fs-who">천명감찰관 <span>天命監察官</span></p>'
      + '<p class="fs-intro">명식과 대운·세운·월운을 근거로, 선택에 따라 갈라지는 미래의 갈래를 비추어 봅니다. 운은 흐름을 만들고, 선택은 미래를 바꿉니다.</p>'
      + '<div class="fs-bar"><button type="button" class="fs-btn" data-fs="hist" aria-expanded="' + S.histOpen + '">이전 대화' + (S.convs.filter(function (x) { return x.turns.length; }).length ? ' ' + S.convs.filter(function (x) { return x.turns.length; }).length : '') + '</button><button type="button" class="fs-btn" data-fs="new">새 대화</button>' + left + '</div>' + hist + '</header>'
      + '<div class="fs-log" role="log" aria-live="polite">' + log + '</div>' + form
      + '<p class="fs-foot">명리 해석은 흐름에 대한 참고이며 결과를 보장하지 않습니다. 결정은 의뢰인의 몫입니다. 건강·법률·투자는 전문가와 상의하십시오.</p>';
  }
  function html(M, ch, opts) {
    injectCss(); bind(); useProfile(M, ch); loadStatus();
    return '<section class="fsim" id="fsim">' + inner() + '</section>';
  }
  function paint(scroll) {
    var el = root.document && root.document.getElementById('fsim'); if (!el) return;
    el.innerHTML = inner();
    if (scroll) { var t = el.querySelectorAll('.fs-turn'), last = t[t.length - 1]; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }

  // ── 보내기 ──
  function historyOf(c) {
    return c.turns.slice(-8).map(function (t) {
      if (t.role === 'user') return { role: 'user', text: t.text };
      var R = t.reply; return { role: 'ai', text: (R.say || []).join(' ') + ((R.scenarios || []).length ? ' [갈래: ' + R.scenarios.map(function (s, i) { return LETTER[i] + ' ' + s.title; }).join(' / ') + ']' : '') + (R.ask ? ' [되물음: ' + R.ask + ']' : '') };
    });
  }
  function prevOf(c) {
    for (var i = c.turns.length - 1; i >= 0; i--) { var t = c.turns[i]; if (t.role === 'ai' && (t.reply.scenarios || []).length) return t.reply.scenarios.map(function (s) { return { title: s.title, premise: s.premise, points: s.points.map(function (p) { return p.at; }) }; }); }
    return [];
  }
  function send(text, isRetry) {
    text = String(text || '').trim(); if (!text || S.busy || !S.ch) return;
    if (!S.consent) { S.err = '먼저 아래 동의 칸에 표시해 주십시오.'; S.retry = null; paint(); return; }
    var c = conv(), FS = F(), now = FS.kstYM(Date.now());
    var r = FS.detectRange(text, now);
    c.years = (c.years || []).concat(r.years).filter(function (y, i, a) { return a.indexOf(y) === i; }).slice(-8);
    c.months = (c.months || []).concat(r.months).filter(function (y, i, a) { return a.indexOf(y) === i; }).slice(-18);
    var pack; try { pack = FS.build(S.M, S.ch, { years: c.years, months: c.months, focus: r.focus }); } catch (e) { S.err = ERR['bad-input']; S.retry = null; paint(); return; }
    var hist = historyOf(c), prev = prevOf(c);
    if (!isRetry) { c.turns.push({ role: 'user', text: text, at: Date.now() }); if (!c.title) c.title = text.slice(0, 40); c.at = Date.now(); }
    S.draft = ''; S.busy = true; S.err = null; S.retry = null; S.stage = 0; S.stages = stagesOf(pack); saveConvs(); paint(true);
    clearInterval(timer); timer = setInterval(function () { S.stage++; var w = root.document.querySelector('#fsim .fs-b-wait'); if (w) w.innerHTML = waitHtml(); }, 3200);
    var body = { message: text, pack: pack, history: hist, prev: prev, device: device(), consent: true };
    root.fetch('/api/future-sim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (res) { return res.json().catch(function () { return { ok: false, error: res.status === 404 || res.status === 405 ? 'ai-off' : 'ai-failed' }; }); }, function () { return { ok: false, error: 'network' }; })
      .then(function (d) {
        clearInterval(timer); S.busy = false;
        if (d && d.ok && d.reply) {
          var rows = {}; (d.reply.scenarios || []).forEach(function (s) { s.points.forEach(function (p) { var hit = FS.pointOf(pack, p.at); if (hit) rows[p.at] = hit.row; }); });
          c.turns.push({ role: 'ai', reply: d.reply, rows: rows, at: Date.now() });
          if (c.turns.length > MAX_TURN) c.turns = c.turns.slice(-MAX_TURN);
          if (d.quota && S.status) { S.status.left = d.quota.left; S.status.limit = d.quota.limit; }
          saveConvs(); paint(true); return;
        }
        var code = d && d.error || 'ai-failed';
        S.err = ERR[code] || ERR['ai-failed'];
        S.retry = /limit|ai-off|ai-unavailable|bad-input|consent/.test(code) ? null : text;
        if (code === 'device-limit' && S.status) S.status.left = 0;
        paint(true);
      });
  }

  function grow(ta) { if (!ta || !ta.style) return; ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 160) + 'px'; }
  function bind() {
    if (bound || !root.document) return; bound = true;
    var D = root.document;
    D.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest('#fsim [data-fs]'); if (!b) return;
      var a = b.getAttribute('data-fs');
      if (a === 'ask') { var q = b.getAttribute('data-q'); if (!S.consent) { S.draft = q; paint(); var ta = D.getElementById('fs-q'); if (ta) ta.focus(); return; } send(q); }
      else if (a === 'retry') send(S.retry, true);
      else if (a === 'more') { S.more[+b.getAttribute('data-t')] = true; paint(); }
      else if (a === 'node') { S.sel[+b.getAttribute('data-t')] = { s: +b.getAttribute('data-s'), at: b.getAttribute('data-at') }; S.sct[+b.getAttribute('data-t')] = +b.getAttribute('data-s'); paint(); var dd = D.querySelector('#fsim .fs-tl-d'); if (dd && narrow() && dd.scrollIntoView) dd.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      else if (a === 'sct') { S.sct[+b.getAttribute('data-t')] = +b.getAttribute('data-s'); paint(); }
      else if (a === 'hist') { S.histOpen = !S.histOpen; paint(); }
      else if (a === 'new') { if (S.busy) return; var cc = S.convs.filter(function (x) { return x.id === S.cur; })[0]; if (!cc || cc.turns.length) newConv(); S.err = null; S.retry = null; S.histOpen = false; S.sel = {}; S.more = {}; paint(); }
      else if (a === 'open') { if (S.busy) return; S.cur = b.getAttribute('data-id'); S.histOpen = false; S.err = null; S.retry = null; S.sel = {}; S.more = {}; paint(true); }
      else if (a === 'del') { if (S.busy) return; var id = b.getAttribute('data-id'); if (root.confirm && !root.confirm('이 대화를 이 기기에서 지울까요?')) return; S.convs = S.convs.filter(function (x) { return x.id !== id; }); if (S.cur === id) S.cur = S.convs[0] ? S.convs[0].id : null; saveConvs(); paint(); }
    });
    D.addEventListener('change', function (ev) { if (ev.target && ev.target.id === 'fs-cons' && ev.target.checked) { S.consent = true; LS.set(K_CONS, '1'); if (S.err && /동의/.test(S.err)) S.err = null; paint(); var ta = D.getElementById('fs-q'); if (ta) ta.focus(); } });
    D.addEventListener('input', function (ev) { if (ev.target && ev.target.id === 'fs-q') { S.draft = ev.target.value; grow(ev.target); } });
    var wasNarrow = narrow(); if (root.addEventListener) root.addEventListener('resize', function () { var n = narrow(); if (n !== wasNarrow) { wasNarrow = n; paint(); } });
    D.addEventListener('submit', function (ev) { if (ev.target && ev.target.id === 'fs-form') { ev.preventDefault(); send(S.draft); } });
    D.addEventListener('keydown', function (ev) {
      if (!ev.target || ev.target.id !== 'fs-q' || ev.key !== 'Enter' || ev.shiftKey || ev.isComposing) return;
      var coarse = root.matchMedia && root.matchMedia('(pointer:coarse)').matches; if (coarse) return;   // 휴대폰은 Enter = 줄바꿈, 묻기 버튼으로 보낸다
      ev.preventDefault(); send(S.draft);
    });
  }

  var CSS = [
    '.tab .fs-ic,.more-pop .fs-ic{vertical-align:-3px;margin-right:4px}',
    '.fsim{--fs-bg:#0F1118;--fs-bg2:#171A24;--fs-line:#2A2F3D;--fs-ink:#ECE7DA;--fs-ink2:#B9B3A4;--fs-ink3:#857F72;--fs-gold:#C9A45C;--fs-seal:#C8453A;--fs-lab:132px;',
    'background:radial-gradient(120% 60% at 50% 0,#1B1F2C 0,var(--fs-bg) 70%);color:var(--fs-ink);border-radius:var(--r,18px);padding:22px 18px 14px;border:1px solid var(--fs-line);font-family:var(--f-body,system-ui)}',
    '.fsim .fs-hd{border-bottom:1px solid var(--fs-line);padding-bottom:14px;margin-bottom:6px}',
    '.fsim .fs-ttl{margin:0;font-family:var(--f-display,serif);font-size:1.35rem;letter-spacing:.02em;color:var(--fs-ink);display:flex;align-items:center;gap:6px}.fsim .fs-ttl .fs-ic{width:20px;height:20px;color:var(--fs-gold);margin:0}',
    '.fsim .fs-who{margin:6px 0 0;color:var(--fs-gold);font-family:var(--f-display,serif);font-size:.98rem}.fsim .fs-who span{color:var(--fs-ink3);font-size:.82rem;margin-left:4px;letter-spacing:.12em}',
    '.fsim .fs-intro{margin:6px 0 0;color:var(--fs-ink2);font-size:.9rem;line-height:1.6}',
    '.fsim .fs-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}.fsim .fs-btn{background:transparent;border:1px solid var(--fs-line);color:var(--fs-ink2);border-radius:999px;padding:6px 14px;font-size:.84rem;cursor:pointer;min-height:34px}.fsim .fs-btn:hover{border-color:var(--fs-gold);color:var(--fs-ink)}',
    '.fsim .fs-left{margin-left:auto;color:var(--fs-ink3);font-size:.8rem}',
    '.fsim .fs-hist{margin-top:10px;border:1px solid var(--fs-line);border-radius:12px;max-height:260px;overflow:auto;background:var(--fs-bg2)}.fsim .fs-hi{display:flex;border-bottom:1px solid var(--fs-line)}.fsim .fs-hi:last-child{border-bottom:0}.fsim .fs-hi.on{background:#1F2433}',
    '.fsim .fs-hi button{background:none;border:0;color:var(--fs-ink);text-align:left;padding:10px 12px;cursor:pointer;flex:1;display:flex;flex-direction:column;gap:2px;font-size:.88rem}.fsim .fs-hi small{color:var(--fs-ink3);font-size:.75rem}.fsim .fs-hi .fs-x{flex:0 0 44px;align-items:center;justify-content:center;font-size:1.1rem;color:var(--fs-ink3)}',
    '.fsim .fs-log{display:flex;flex-direction:column;gap:14px;padding:14px 0}',
    '.fsim .fs-turn{display:flex;flex-direction:column;gap:8px}.fsim .fs-me-t{align-items:flex-end}',
    '.fsim .fs-b{max-width:min(640px,92%);padding:11px 14px;border-radius:14px;line-height:1.72;font-size:.95rem;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}',
    '.fsim .fs-b-ai{background:var(--fs-bg2);border:1px solid var(--fs-line);border-top-left-radius:4px}.fsim .fs-greet{color:var(--fs-gold);font-family:var(--f-display,serif)}',
    '.fsim .fs-ans{max-width:min(680px,100%);padding:16px 18px;white-space:normal;font-size:1rem;line-height:1.85;letter-spacing:-.005em;color:#E4DFD2}',
    '.fsim .fs-ans p{margin:0}.fsim .fs-ans p+p{margin-top:12px;padding-top:12px;border-top:1px dashed #262A36}',
    '.fsim .fs-ans .fs-lead{font-family:var(--f-display,serif);font-size:1.08rem;line-height:1.75;color:var(--fs-ink)}',
    '.fsim .fs-when{color:#E9CF94;font-weight:600}.fsim .fs-gw{font-weight:700}.fsim .fs-gw-good{color:#7FE3A6}.fsim .fs-gw-ok{color:#C6CEDC}.fsim .fs-gw-care{color:#FFA06E}',
    '.fsim .fs-ask-k{display:block;font-size:.76rem;letter-spacing:.08em;color:#E8A58C;margin-bottom:4px}',
    '.fsim .fs-b-wait{width:min(440px,100%);max-width:100%;padding:14px 16px}.fsim .fs-wait-h{display:flex;align-items:center;gap:10px;margin:0 0 10px;color:var(--fs-gold);font-family:var(--f-display,serif)}',
    '.fsim .fs-steps{list-style:none;margin:0;padding:0 0 0 2px;display:flex;flex-direction:column;gap:7px;font-size:.88rem;line-height:1.5}',
    '.fsim .fs-steps li{position:relative;padding-left:22px;color:#5E5A52;transition:color .4s}.fsim .fs-steps li::before{content:"";position:absolute;left:4px;top:.55em;width:7px;height:7px;border-radius:50%;border:1px solid #4A4640}',
    '.fsim .fs-steps li.fs-done{color:var(--fs-ink3)}.fsim .fs-steps li.fs-done::before{background:var(--fs-gold);border-color:var(--fs-gold)}',
    '.fsim .fs-steps li.fs-now{color:var(--fs-ink)}.fsim .fs-steps li.fs-now::before{border-color:var(--fs-gold);box-shadow:0 0 0 3px rgba(201,164,92,.18);animation:fs-pulse 1.4s ease-in-out infinite}@keyframes fs-pulse{50%{box-shadow:0 0 0 6px rgba(201,164,92,0)}}',
    '.fsim .fs-wait-f{margin:10px 0 0;font-size:.76rem;color:var(--fs-ink3)}',
    '.fsim .fs-b-me{background:#2B2A24;border:1px solid #4A4434;color:#F3EEDF;border-top-right-radius:4px}',
    '.fsim .fs-b-ask{background:#221A16;border:1px solid #6A3A2E;color:#F0D9C8}.fsim .fs-b-err{background:#2A1515;border:1px solid #7A2E2A;color:#F4CFC9;font-size:.9rem}',
    '.fsim .fs-retry,.fsim .fs-more{background:transparent;border:1px solid currentColor;color:inherit;border-radius:999px;padding:4px 12px;margin-left:6px;cursor:pointer;font-size:.82rem;min-height:30px}.fsim .fs-more{align-self:flex-start;color:var(--fs-gold);margin:0}',
    '.fsim .fs-chg{margin:0;color:var(--fs-gold);font-size:.84rem}',
    '.fsim .fs-spin{width:14px;height:14px;border:2px solid var(--fs-line);border-top-color:var(--fs-gold);border-radius:50%;animation:fs-sp 1s linear infinite;flex:0 0 auto}@keyframes fs-sp{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.fsim .fs-spin,.fsim .fs-steps li.fs-now::before{animation:none}}',
    '.fsim .fs-me{display:flex;flex-wrap:wrap;gap:6px 12px;color:var(--fs-ink2);font-size:.82rem;padding-left:4px}.fsim .fs-me b{color:var(--fs-ink)}',
    '.fsim .fs-chips{display:flex;flex-wrap:wrap;gap:6px}.fsim .fs-chips button{background:transparent;border:1px solid var(--fs-line);color:var(--fs-ink2);border-radius:999px;padding:6px 12px;font-size:.84rem;cursor:pointer;min-height:34px}.fsim .fs-chips button:hover{border-color:var(--fs-gold);color:var(--fs-ink)}',
    '.fsim .fs-g{display:inline-block;font-size:.72rem;line-height:1;padding:3px 7px;border-radius:999px;font-family:var(--f-body,system-ui);vertical-align:1px}.fsim .fs-g-good{background:#5FDC8F;color:#06210f}.fsim .fs-g-ok{background:#B3BDCF;color:#10131a}.fsim .fs-g-care{background:#FF8A4C;color:#2b1205}',
    '.fsim .fs-scs{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}',
    '.fsim .fs-sc{background:var(--fs-bg2);border:1px solid var(--fs-line);border-left:3px solid var(--pc);border-radius:12px;padding:12px 14px}.fsim .fs-sc-h{font-weight:700;margin:0 0 4px;font-size:1rem;font-family:var(--f-display,serif)}.fsim .fs-sc-h b{color:var(--pc);margin-right:4px}',
    '.fsim .fs-prem{margin:0 0 8px;color:var(--fs-ink2);font-size:.86rem}.fsim .fs-sc dl{margin:0;font-size:.93rem;line-height:1.75}.fsim .fs-sc dt{color:var(--fs-gold);font-size:.78rem;letter-spacing:.06em;margin-top:10px}.fsim .fs-sc dt:first-child{margin-top:2px}.fsim .fs-sc dt.fs-risk{color:#FF9B7A}.fsim .fs-sc dd{margin:0}',
    '.fsim .fs-p0{--pc:#C9A45C}.fsim .fs-p1{--pc:#7FA7E0}.fsim .fs-p2{--pc:#B58BD8}.fsim .fs-p3{--pc:#6CC3B4}',
    '.fsim .fs-tl{background:var(--fs-bg2);border:1px solid var(--fs-line);border-radius:12px;padding:12px}.fsim .fs-tl-hd{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;margin-bottom:8px}.fsim .fs-dim{color:var(--fs-ink3);font-size:.8rem}',
    '.fsim .fs-tl-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}.fsim .fs-tl-grid{min-width:max-content}',
    '.fsim .fs-tl-row{display:grid;align-items:center;min-height:40px}.fsim .fs-tl-lab{font-size:.8rem;color:var(--fs-ink2);padding-right:8px;position:sticky;left:0;background:var(--fs-bg2);z-index:2;line-height:1.3;overflow:hidden;text-overflow:ellipsis}.fsim .fs-tl-lab small{display:block;color:var(--fs-ink3);font-size:.7rem}.fsim .fs-tl-lab b{color:var(--pc)}',
    '.fsim .fs-tl-time{min-height:24px}.fsim .fs-tl-t{text-align:center;font-size:.76rem;color:var(--fs-ink3)}',
    '.fsim .fs-tl-c{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:40px}.fsim .fs-tl-c small{font-size:.72rem;color:var(--fs-ink2)}',
    '.fsim .fs-tl-luck{border-bottom:1px dashed var(--fs-line)}.fsim .fs-dot{width:12px;height:12px;border-radius:50%;display:block}.fsim .fs-dot.fs-g-good{background:#5FDC8F}.fsim .fs-dot.fs-g-ok{background:#B3BDCF}.fsim .fs-dot.fs-g-care{background:#FF8A4C}',
    '.fsim .fs-tl-path .fs-tl-c::before{content:"";position:absolute;top:50%;height:2px;background:var(--pc);opacity:.75}.fsim .fs-l-b::before{left:0;right:0}.fsim .fs-l-r::before{left:50%;right:0}.fsim .fs-l-l::before{left:0;right:50%}.fsim .fs-tl-c:not(.fs-l-b):not(.fs-l-r):not(.fs-l-l)::before{display:none}',
    '.fsim .fs-node{position:relative;z-index:1;width:22px;height:22px;border-radius:50%;border:2px solid var(--pc);background:var(--fs-bg);cursor:pointer;padding:0}.fsim .fs-node::after{content:"";position:absolute;inset:-11px}.fsim .fs-node.on,.fsim .fs-node:hover{background:var(--pc);box-shadow:0 0 0 4px color-mix(in srgb,var(--pc) 25%,transparent)}.fsim .fs-node:focus-visible{outline:2px solid var(--fs-ink);outline-offset:2px}',
    '.fsim .fs-tl-d{margin-top:10px;border-top:1px solid var(--fs-line);padding-top:10px}.fsim .fs-tl-dh{font-size:.92rem;margin-bottom:8px}.fsim .fs-tl-dg{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fsim .fs-tl-dg h5{margin:6px 0 2px;color:var(--fs-gold);font-size:.8rem;font-weight:600}.fsim .fs-tl-dg p{margin:0 0 4px;font-size:.9rem;line-height:1.6}',
    '.fsim .fs-eng-h{font-size:.9rem;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}.fsim .fs-basis{margin:6px 0;padding-left:18px;font-size:.84rem;color:var(--fs-ink2);line-height:1.55}.fsim .fs-dms{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:.78rem;color:var(--fs-ink2)}',
    '.fsim .fs-legend{margin:10px 0 0;font-size:.76rem;color:var(--fs-ink3);display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
    '.fsim .fs-form{position:sticky;bottom:0;z-index:5;background:linear-gradient(to top,var(--fs-bg) 75%,transparent);padding:12px 0 6px;margin:0 -2px}',
    '.fsim .fs-cons{display:flex;gap:8px;align-items:flex-start;font-size:.8rem;color:var(--fs-ink2);margin-bottom:8px;line-height:1.5}.fsim .fs-cons input{margin-top:3px;flex:0 0 auto;width:18px;height:18px}',
    '.fsim .fs-inrow{display:flex;gap:8px;align-items:flex-end}.fsim .fs-inrow textarea{flex:1;resize:vertical;min-height:52px;max-height:200px;background:#0A0C12;color:var(--fs-ink);border:1px solid var(--fs-line);border-radius:12px;padding:11px 12px;font:inherit;font-size:16px;line-height:1.5}.fsim .fs-inrow textarea:focus{outline:none;border-color:var(--fs-gold)}.fsim .fs-inrow textarea::placeholder{color:var(--fs-ink3)}',
    '.fsim .fs-send{flex:0 0 auto;min-width:64px;min-height:52px;border-radius:12px;border:0;background:var(--fs-gold);color:#1A1408;font-weight:700;font-size:.95rem;cursor:pointer}.fsim .fs-send:disabled{opacity:.5;cursor:default}',
    '.fsim .fs-off{color:var(--fs-ink2);text-align:center;padding:14px;border:1px dashed var(--fs-line);border-radius:12px;margin:8px 0}',
    '.fsim .fs-foot{margin:8px 0 0;color:var(--fs-ink3);font-size:.74rem;line-height:1.5}',
    'body:has(#fsim) .to-top{display:none!important}',
    '.fsim .fs-sctabs{display:none}',
    '.fsim .fs-tlv-names{list-style:none;margin:0 0 8px;padding:0;display:flex;flex-direction:column;gap:4px;font-size:.86rem;color:var(--fs-ink2)}.fsim .fs-tlv-names b{color:var(--pc);margin-right:4px}',
    '.fsim .fs-tlv-row{display:grid;align-items:stretch;min-height:54px;border-bottom:1px dashed #232734}.fsim .fs-tlv-row:last-child{border-bottom:0}.fsim .fs-tlv-head{min-height:30px;align-items:end;border-bottom:1px solid var(--fs-line)}',
    '.fsim .fs-tlv-when{display:flex;flex-direction:column;justify-content:center;gap:3px;font-size:.78rem;color:var(--fs-ink3);padding:6px 0}.fsim .fs-tlv-when b{font-size:.95rem;color:var(--fs-ink)}.fsim .fs-tlv-when>span{color:var(--fs-ink2)}',
    '.fsim .fs-tlv-k{text-align:center;font-weight:700;color:var(--pc);padding-bottom:6px}',
    '.fsim .fs-tlv-c{position:relative;display:flex;align-items:center;justify-content:center}.fsim .fs-tlv-c::before{content:"";position:absolute;left:calc(50% - 1px);width:2px;background:var(--pc);opacity:.75}',
    '.fsim .fs-tlv-c.fs-l-b::before{top:0;bottom:-1px}.fsim .fs-tlv-c.fs-l-r::before{top:50%;bottom:-1px}.fsim .fs-tlv-c.fs-l-l::before{top:0;bottom:50%}.fsim .fs-tlv .fs-node{width:26px;height:26px}',
    '.fsim .fs-tl-eng{color:var(--fs-ink2)}',
    '@media (max-width:640px){',
    '.fsim{padding:16px 12px 0;margin:0 -6px;--fs-lab:96px}.fsim .fs-ttl{font-size:1.2rem}.fsim .fs-intro{font-size:.84rem}.fsim .fs-bar{margin-top:10px}.fsim .fs-btn{padding:5px 12px}.fsim .fs-left{margin-left:auto}',
    '.fsim .fs-b{max-width:100%;font-size:.95rem}.fsim .fs-b-me{max-width:88%}.fsim .fs-ans{padding:14px 15px;font-size:1rem;line-height:1.8}.fsim .fs-ans .fs-lead{font-size:1.04rem}',
    '.fsim .fs-chips{flex-wrap:nowrap;overflow-x:auto;margin:0 -12px;padding:2px 12px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.fsim .fs-chips::-webkit-scrollbar{display:none}.fsim .fs-chips button{flex:0 0 auto}',
    '.fsim .fs-sctabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:2px 0 -2px}.fsim .fs-sctabs::-webkit-scrollbar{display:none}',
    '.fsim .fs-sctabs button{flex:1 1 0;min-width:0;background:transparent;border:1px solid var(--fs-line);color:var(--fs-ink2);border-radius:10px;padding:8px 10px;font-size:.84rem;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:40px;cursor:pointer}',
    '.fsim .fs-sctabs button b{color:var(--pc);margin-right:3px}.fsim .fs-sctabs button.on{border-color:var(--pc);color:var(--fs-ink);background:var(--fs-bg2)}',
    '.fsim .fs-form textarea{resize:none}.fsim .fs-scs>.fs-sc+.fs-sc{margin-top:10px}.fsim .fs-scs{display:block}.fsim .fs-sctabs~.fs-scs .fs-sc{display:none}.fsim .fs-sctabs~.fs-scs .fs-sc.on{display:block}',
    '.fsim .fs-tl{padding:12px 12px 10px}.fsim .fs-tl-dg{grid-template-columns:1fr}',
    '.fsim .fs-form{bottom:0;margin:0 -12px;padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));background:var(--fs-bg);border-top:1px solid var(--fs-line);box-shadow:0 -8px 18px rgba(0,0,0,.35)}',
    'body:has(.bnav) .fsim .fs-form{bottom:calc(56px + env(safe-area-inset-bottom,0px));padding-bottom:8px}',
    '.fsim .fs-inrow{gap:8px;align-items:flex-end}.fsim .fs-form textarea{min-height:44px;max-height:160px;padding:10px 12px;font-size:16px;line-height:1.45}.fsim .fs-send{min-height:44px;padding:0 16px}',
    '.fsim .fs-foot{padding:10px 0 12px}',
    '}'
  ].join('\n');
  function injectCss() { if (!root.document || root.document.getElementById('fsim-css')) return; var st = root.document.createElement('style'); st.id = 'fsim-css'; st.textContent = CSS; root.document.head.appendChild(st); }

  var api = { html: html, injectCss: injectCss, ICON: ICON, _state: S, _send: send };
  root.MantraFutureSimView = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
