// 유료 주제 무료 첫 장 끝 '궁금증 블록'(2026-12-09)
//   사용자: "유료 상세풀이 첫 장마다 맨 끝에 다음 장이 궁금하게 — 전성기 그래프를 블러 처리하는 식"
//   원칙(검토 결과):
//   - 질문 하나 + 힌트 하나만. 정확한 나이·연도·무슨 일이 생기는지는 가린다.
//   - 그래프는 유료 시기 장(rankedTiming·topDecades)과 같은 계산(ReadingText.timingScore·topDecades)을 쓴다 → 산 뒤 내용과 어긋나지 않는다.
//   - 문서에는 정확한 값(나이·연도·점수)을 넣지 않는다: 막대 높이는 5단계로 뭉갠 값, 힌트는 '40대 초반' 같은 거친 말만.
//   - 사지 않은 유료 주제의 '무료 첫 장'에서만, 그 장 하나에만 나온다(모든 장 끝에 넣지 않는다).
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var TOPIC_WORLD = { self: 'w1', timing: 'w1', health: 'w1', creative: 'w1', remedy: 'w1', wealth: 'w2', career: 'w7', love: 'w3', relationships: 'w3' };
  // 세계별: 계산 주제·질문·힌트 말·정확한 답이 있는 유료 시기 장(앞에 있는 것부터)
  var SPEC = {
    w1: { topic: 'life', q: '내 인생 전성기, 아직일까요 지금일까요?', sting: '모르고 지나가면 나중에 "그때가 그때였구나" 한마디만 남아요.', good: '힘이 크게 실리는 10년', big: '전성기 1순위', targets: ['timeline_self_peak', 'timeline_self_20', 'timeline_self_24'], hide: '정확한 나이와 해 · 그때 무엇이 열리는지' },
    w2: { topic: 'wealth', q: '큰돈, 대체 언제 들어올까요?', sting: '그 해를 모르고 버티기만 하면, 들어올 돈이 옆으로 스쳐 가요.', good: '돈이 크게 모이는 10년', big: '큰돈 시기 1순위', targets: ['timeline_wealth_06', 'timeline_wealth_10', 'timeline_wealth_14'], hide: '정확한 해 · 돈이 들어오는 길' },
    w7: { topic: 'career', q: '내 일이 제대로 풀리는 때, 언제일까요?', sting: '타이밍을 놓치면 실력은 그대로인데 자리는 남이 가져가요.', good: '일이 크게 풀리는 10년', big: '성공 시기 1순위', targets: ['timeline_career_08', 'timeline_career_12', 'timeline_career_14'], hide: '정확한 해 · 무엇으로 바뀌는지' },
    w3: { topic: 'love', q: '그 사람, 대체 언제 나타날까요?', sting: '그때 집에만 있으면 올 인연도 길을 못 찾아요.', good: '인연의 힘이 센 10년', big: '인연 시기 1순위', targets: ['timeline_love_08', 'timeline_love_14'], hide: '정확한 해 · 어떤 사람인지' }
  };
  var idOf = function (c) { return c && (c.editorialContractId || c.id); };
  // 거친 나이 말: 37 → '30대 후반', 41 → '40대 초반'
  function ageWord(a) {
    a = Math.floor(+a); if (!Number.isFinite(a) || a < 0) return '';
    if (a < 10) return '10대 전';
    var d = Math.floor(a / 10) * 10, r = a % 10;
    return d + '대 ' + (r < 4 ? '초반' : r < 7 ? '중반' : '후반');
  }
  // 이 장이 '사지 않은 유료 주제의 무료 첫 장'이면 그 세계 id
  function worldOf(c) {
    var P = R.Paywall, d = P && P.info && P.info(); if (!d || !d.worlds) return null;
    var w = TOPIC_WORLD[c && c.editorialTopicId]; if (!w || !SPEC[w]) return null;
    var s = d.worlds[w]; if (!s || !s.paid || s.owned) return null;
    return s.freeChapter && s.freeChapter === idOf(c) ? w : null;
  }
  function targetOf(w, chapters) {
    var list = chapters || [], ids = SPEC[w].targets;
    for (var i = 0; i < ids.length; i++) { for (var j = 0; j < list.length; j++) if (idOf(list[j]) === ids[i]) return list[j]; }
    return null;
  }
  // 앞으로의 10년 묶음(지나간 것 제외)과 순위 — 유료 그래프와 같은 점수
  // 유료 시기 장 그래프(reading-text.js overview → rankedTiming)의 '1위'와 같은 규칙:
  //   - 전성기 장(peakPeriods 가 있는 장)은 그 장의 순서(peakOrder, 내 주특기까지 본 순위) 첫째
  //   - 나머지는 topOf: 지나간·곧 끝나는·80세 이후·주의/부담 10년을 빼고, 25년 안 10년 중 45점 넘는 게 있으면 그 안에서, 점수 높은 순
  //   tests/chapter-tease-sim.cjs 가 overview 가 그린 1위와 같은지 사주 여러 개로 확인한다.
  function todayKst() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function decades(tg, topic) {
    var RT = R.ReadingText, sd = tg && tg.readingVisualData; if (!RT || !RT.timingScore || !RT.currentIndex || !sd) return null;
    var peak = !!(sd.peakPeriods && sd.peakPeriods.length), src = peak ? sd.peakPeriods : sd.daewoon; if (!src) return null;
    var now = sd.nowYear || new Date().getFullYear(), tp = peak ? 'life' : topic;
    var rows = src.filter(function (p) { return Number.isFinite(p.startYear) && Number.isFinite(p.endYear) && Number.isFinite(p.startAge) && p.startAge < 90; });
    if (rows.length < 3) return null;
    var curIdx = RT.currentIndex(rows, now), soonIdx = -1;
    if (curIdx >= 0 && rows[curIdx + 1] && rows[curIdx].endBefore) { var td = todayKst(), eb = rows[curIdx].endBefore, mm = (+eb.slice(0, 4) - +td.slice(0, 4)) * 12 + (+eb.slice(5, 7)) - (+td.slice(5, 7)); if (mm <= 12) soonIdx = curIdx + 1; }
    var all = rows.map(function (p, i) { var cur = i === curIdx; return { p: p, n: RT.timingScore(p, tp, sd.gender), cur: cur, near: cur || p.startYear <= now + 25, endingSoon: cur && soonIdx >= 0, late: p.startAge >= 80 || p.condition === '주의' || p.condition === '부담' || !!(p.assessment && p.assessment.defense), past: curIdx >= 0 ? i < curIdx : p.endYear < now, ord: p.startYear }; });
    var best = null, order = peak ? sd.peakOrder : null, pool = all.filter(function (x) { return !x.past && !x.endingSoon && !x.late; }), nr = pool.filter(function (x) { return x.near !== false; });
    if (nr.length < pool.length && nr.some(function (x) { return x.n >= 45; })) pool = nr;
    if (order && order.length) { for (var k = 0; k < order.length && !best; k++) best = all.filter(function (x) { return x.ord === order[k]; })[0] || null; }
    else best = pool.slice().sort(function (a, b) { return b.n - a.n || a.ord - b.ord; })[0] || null;
    if (!best) return null;
    // 막대는 유료 순위가 고르는 범위(pool)만: 그 밖의 먼 10년이 더 높게 보여 '1순위'와 엇갈려 보이지 않게
    //   순위 범위가 한 칸뿐이거나 1순위가 범위 밖(전성기 장의 주특기 순위)이면 그래프 없이 힌트만
    var items = pool.indexOf(best) >= 0 && pool.length >= 2 ? pool.slice(0, 7) : [];
    var lo = items.length ? Math.min.apply(null, items.map(function (x) { return x.n; })) : 0, hi = items.length ? Math.max.apply(null, items.map(function (x) { return x.n; })) : 0;
    items.forEach(function (x) { x.lv = hi > lo ? 1 + Math.round(4 * (x.n - lo) / (hi - lo)) : 3; x.best = x === best; });
    // '크게 실리는 10년 N번'은 유료 순위가 고르는 범위(pool) 안의 '좋음'만 센다. 1위가 '좋음'이 아니면 세지 않는다(문장 생략)
    var isGood = function (x) { return RT.tierOf && RT.tierOf(x.n).k === 'good'; }, good = isGood(best) ? pool.filter(isGood).length : 0;
    return { items: items, best: best.p, bestCur: best.cur, good: good };
  }
  function hintOf(w, D) {
    var S = SPEC[w], when = D.bestCur ? '지금 지나고 있는 10년' : ageWord(D.best.startAge) + '에 시작되는 10년';
    var first = D.good >= 2 ? '앞으로 ' + S.good + '이 ' + D.good + '번 와요. ' : '';
    return first + S.big + '는 <b>' + when + '</b>이에요. ' + S.sting;
  }
  var STYLE = '.ct-tease{margin:28px 0 8px;padding:20px 18px 18px;border-radius:16px;border:1px solid rgba(201,162,92,.45);background:linear-gradient(180deg,rgba(201,162,92,.10),rgba(201,162,92,.03));text-align:left}' +
    '.ct-tease .ct-k{margin:0 0 6px;font-size:.78rem;letter-spacing:.08em;color:#b98a3e}' +
    '.ct-tease h3{margin:0 0 14px;font-size:1.18rem;line-height:1.45}' +
    '.ct-chart{position:relative;height:120px;margin:0 0 14px;border-radius:12px;overflow:hidden;background:rgba(127,127,127,.08)}' +
    '.ct-bars{position:absolute;inset:12px 14px 12px;display:flex;align-items:flex-end;gap:8%;filter:blur(7px);transform:scale(1.04)}' +
    '.ct-bars i{flex:1;border-radius:6px 6px 2px 2px;background:rgba(150,150,150,.55)}' +
    '.ct-bars i.on{background:#c0392b}' +
    '.ct-lock{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:6px;font-size:.86rem;font-weight:600;color:inherit;opacity:.85}' +
    '.ct-hint{margin:0 0 6px;line-height:1.65}' +
    '.ct-hide{margin:0 0 14px;font-size:.84rem;opacity:.7}' +
    '.ct-go{display:block;width:100%;padding:13px 14px;border:0;border-radius:12px;background:#8e3b2e;color:#fff;font-size:1rem;font-weight:700;cursor:pointer}' +
    '.ct-go small{display:block;font-weight:500;font-size:.78rem;opacity:.85;margin-top:2px}';
  function style() {
    var doc = root.document; if (!doc || doc.getElementById('ct-tease-style')) return;
    var s = doc.createElement('style'); s.id = 'ct-tease-style'; s.textContent = STYLE; (doc.head || doc.documentElement).appendChild(s);
  }
  function won(n) { return (+n || 0).toLocaleString('ko-KR') + '원'; }
  // c: 지금 장, esc: 이스케이프, chapters: 리포트 장 목록
  function html(c, esc, chapters) {
    try {
      var w = worldOf(c); if (!w) return '';
      var S = SPEC[w], tg = targetOf(w, chapters || (R.Paywall.chapters && R.Paywall.chapters())); if (!tg) return '';
      var D = decades(tg, S.topic); if (!D) return '';
      var d = R.Paywall.info() || {}, prod = (d.products || []).filter(function (p) { return p.worlds && p.worlds.length === 1 && p.worlds[0] === w; })[0];
      style();
      var bars = D.items.map(function (x) { return '<i' + (x.best ? ' class="on"' : '') + ' style="height:' + (x.lv * 20) + '%"></i>'; }).join('');
      return '<aside class="ct-tease" data-ct-tease="' + esc(w) + '"><p class="ct-k">구매하면 열리는 것</p><h3>' + esc(S.q) + '</h3>' +
        (bars ? '<div class="ct-chart" aria-hidden="true"><div class="ct-bars">' + bars + '</div><div class="ct-lock">🔒 정확한 시기는 구매 후 열려요</div></div>' : '') +
        '<p class="ct-hint">' + hintOf(w, D) + '</p>' +
        '<p class="ct-hide">「' + esc(String(tg.title || '').trim()) + '」 장에서 ' + esc(S.hide) + '까지 보여 드려요.</p>' +
        '<button type="button" class="ct-go" data-ct-unlock="' + esc(idOf(tg)) + '">정확한 시기 보기' + (prod && prod.price > 0 ? ' · ' + won(prod.price) : '') + '<small>' + esc(String(tg.title || '').trim()) + '</small></button></aside>';
    } catch (e) { return ''; }
  }
  R.ChapterTease = { html: html, ageWord: ageWord, decades: decades, worldOf: worldOf, SPEC: SPEC };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.ChapterTease;
})(typeof window !== 'undefined' ? window : globalThis);
