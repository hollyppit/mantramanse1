/* 운명 타임라인(시간의 회랑) — 대운 10개 → 10년(세운) → 12개월(월운)을 직접 골라 탐색한다.
   모든 값은 엔진 계산 결과(StoryDirector 의 lifeMap/yearsOf/monthsOf + Luck6 표시 계층)에서 오며, AI 는 점수를 만들지 않는다.
   2026-11-20: 화면에 보이는 시기 이름은 6분류 대신 십신(/ten-god-luck.js, 항목의 tg). six·key 는 옛 내부 값으로만 남는다.
   R.Timeline.daeun(M,ch,now) / years(M,ch,startYear,now) / months(M,ch,Y,now) → 항목 배열(순수 데이터)
   R.Timeline.html(state, esc) → 화면 HTML                        검증: node tests/timeline-sim.js */
(function (root) {
  var R = root.ReportV2 = root.ReportV2 || {};
  var D = function () { return R.StoryDirector; }, L = function () { return R.Luck6; };
  var TGL = function () { return root.MantraTenGodLuck; };
  // 운 간지의 십신(엔진 luckItem 의 stemTG·branchTG). 모듈이 없을 때도 이름은 나온다.
  function tgOf(p) { var t = p && TGL() && TGL().of(p); if (t) return t; var st = (p && p.stemTG) || '', bt = (p && p.branchTG) || st; return { label: bt, stem: st, branch: (p && p.branchTG) || '', gkey: 'na', meaning: '', line: '천간 ' + st + (p && p.branchTG ? ' · 지지 ' + p.branchTG : ''), rule: '' }; }
  var BASIS = '대운·세운·월운은 서로 다른 시간 단위의 영향이며, 원국(타고난 구조)은 세 단위 모두의 바탕입니다.';
  var FIELD_NAME = { money: '재물', career: '직업', love: '애정·인연' };

  function detail(ev, extra, p) {
    var s = L().of(ev), reasons = (ev.reasons || []).slice(0, 5), triggers = (ev.triggers || []).slice(0, 4);
    return Object.assign({ six: s.label, key: s.key, meaning: s.meaning, rule: s.rule, scores: s.scores, condition: s.condition, reasons: reasons, signals: triggers,
      tg: tgOf(p), overlays: ev.flow && ev.flow.overlays ? { volatility: ev.flow.overlays.volatility.active, defense: ev.flow.overlays.defense.active } : null }, extra);
  }
  var ref = function (o, p, level, ctx) { Object.defineProperty(o, '_ref', { value: { p: p, level: level, ctx: ctx || {} }, enumerable: false }); return o; };
  function daeun(M, ch, now) {
    var map = D().lifeMap(M, ch, now);
    return map.map(function (m) {
      if (m.pre) return { pre: true, startYear: m.startYear, endYear: m.endYear, startAge: m.startAge, endAge: m.endAge, label: m.tag, isCurrent: m.isCurrent };
      var ev = ch.daeun.list[m.idx].ev;
      return ref(detail(ev, { pre: false, idx: m.idx, ganzhi: m.ganzhi, startYear: m.startYear, endYear: m.endYear, startAge: m.startAge, endAge: m.endAge, fields: m.fields, isCurrent: m.isCurrent }, ch.daeun.list[m.idx]), ch.daeun.list[m.idx], 'daeun', {});
    });
  }
  function years(M, ch, startYear, now) {
    var to = startYear + 9, evs = M.seunRange(ch, startYear, to), ys = D().yearsOf(M, ch, startYear, to, now);
    return ys.map(function (y, i) { return ref(detail(evs[i].ev, { year: y.year, age: y.age, ganzhi: y.ganzhi, fields: y.fields, isNow: y.isNow }, evs[i]), evs[i], 'seun', { ms: evs[i].midMs }); });
  }
  function months(M, ch, Y, now) {
    var evs = M.wolun(ch, Y), ms = D().monthsOf(M, ch, Y, now);
    return ms.map(function (m, i) { return ref(detail(evs[i].ev, { month: m.month, term: m.term, ganzhi: m.ganzhi, fields: m.fields, isNow: m.isNow }, evs[i]), evs[i], 'wolun', { ms: evs[i].startMs }); });
  }

  /* ── 근거: 원국(바탕) · 대운 · 세운 · 월운의 영향을 나눠서 보여 준다. 값은 모두 엔진(evaluateLuck·evaluateDomainLuck)에서 읽는다. ── */
  var COMP = { unified: '통합 용신(억부·조후·격국)', eokbu: '억부(강약 균형)', johu: '조후(차고 더움)', relation: '합충·관계', structure: '십성 구조', tonggwan: '통관' };
  var EL = ['목', '화', '토', '금', '수'], LEVEL_KO = { daeun: '대운', seun: '세운', wolun: '월운' };
  // 관계 한 줄이 계산에서 어떻게 쓰였는지 나눈다(엔진 값만 읽음, 새 계산 없음):
  //  score — 흐름 점수의 "합충·관계" 성분에 점수로 들어간 관계(충·합·천간충/합 일부). parts 라벨이 "관계이름 — …" 로 남는다.
  //  volat — 점수에는 안 들어갔지만 변동 신호(변동성) 계산에 쓰인 관계(형·파·해 등).
  //  ref   — 점수·변동성 어디에도 쓰이지 않은 참고 관계(원진·귀문 등).
  function relInfo(ev) {
    var left = {}; (ev.parts || []).forEach(function (p) { var i = String(p.label || '').indexOf(' — '); if (i > 0) { var k = p.label.slice(0, i); left[k] = (left[k] || 0) + 1; } });
    var vol = {}; (ev.volatilitySignals || []).forEach(function (g) { vol[g.text] = (vol[g.text] || 0) + 1; });
    return (ev.relations || []).map(function (s) {
      var name = String(s).split(' ').pop(), use = 'ref';
      if (left[name] > 0) { left[name]--; use = 'score'; } else if (vol[s] > 0) { vol[s]--; use = 'volat'; }
      return { text: s, use: use };
    });
  }
  function evidence(M, ch, item) {
    var r = item && item._ref; if (!r) return null; var ev = r.p.ev, chain = [], note = '';
    try { var d = M.evaluateDomainLuck(ch, r.p, r.level, r.ctx); chain = d.chain.map(function (c) { return { level: c.level, name: LEVEL_KO[c.level] || c.level, ganzhi: c.ganzhi, weight: Math.round(c.weight * 100) }; }); note = d.chainNote || ''; } catch (e) { chain = [{ level: r.level, name: LEVEL_KO[r.level], ganzhi: item.ganzhi, weight: 100 }]; }
    var W = ev.weights || {}, comps = (ev.unifiedScore != null ? [['unified', ev.unifiedScore], ['relation', ev.relationScore], ['structure', ev.structureScore]] : [['eokbu', ev.eokbuScore], ['johu', ev.johuScore], ['relation', ev.relationScore], ['structure', ev.structureScore], ['tonggwan', ev.tonggwanScore]])
      .filter(function (c) { return c[1] != null && (W[c[0]] || 0) > 0; }).map(function (c) { return { key: c[0], name: COMP[c[0]], score: Math.round(c[1]), weight: Math.round(W[c[0]] * 100), contrib: Math.round(W[c[0]] * c[1] * 10) / 10 }; });
    var y = ch.yong || {}, natal = {
      day: M.gzNameK ? M.gzNameK(ch.pillars.day) : '', zone: ch.strength && ch.strength.zone, help: ch.strength ? Math.round(ch.strength.help) : null,
      yong: y.applicable && y.yong != null ? EL[y.yong] : '', hee: y.applicable && y.hee != null ? EL[y.hee] : '', school: y.school, log: (y.log || []).slice(0, 2),
    };
    return { title: item.ganzhi + ' ' + (LEVEL_KO[r.level] || ''), natal: natal, chain: chain, note: note, own: Math.round(ev.ownFit), fit: Math.round(ev.fitScore), comps: comps, parts: (ev.parts || []).slice(0, 6).map(function (p) { return { label: p.label, v: Math.round(p.v * 10) / 10 }; }),
      relInfo: relInfo(ev).slice(0, 8), relations: (ev.relations || []).slice(0, 8), triggers: (ev.triggers || []).slice(0, 5), tg: item.tg, scores: item.scores, overlays: item.overlays };
  }
  // opt.secret(2026-11-24, 운명의 타임라인): 점수 성분·비중·기여 같은 계산 근거는 빼고, 십신·합충형파해·용신 판단만 보여 준다(화면 캡처로 계산식이 새지 않게)
  function evidenceHtml(e, opt) {
    if (!e) return '';
    if (opt && opt.secret) return evidenceSecret(e);
    var h = '<div class="ev"><h3>' + E(e.title) + ' · 근거</h3>', t = e.tg || {};
    h += '<section><h4>① 십신은 이렇게 나왔어요</h4><p><b>' + E(t.label) + '</b>' + (t.meaning ? ' — ' + E(t.meaning) : '') + '</p><p class="ev-s">' + E(t.line) + '. 운 간지의 천간·지지(본기)가 일간(나)과 어떤 관계인지로 정해요. 좋고 나쁨은 아래 흐름 점수와 신호등 색이 따로 알려 줘요.</p>' +
      (e.overlays && (e.overlays.volatility || e.overlays.defense) ? '<p class="ev-s">' + (e.overlays.volatility ? '변화 신호(변동성 ' + e.scores.volatility + ')가 기준을 넘었어요. ' : '') + (e.overlays.defense ? '부담 신호(부담도)가 기준을 넘었어요.' : '') + '</p>' : '') + '</section>';
    h += '<section><h4>② 어느 운이 얼마나 영향을 줬나</h4><ul class="ev-l"><li><b>원국</b> 모든 운의 바탕 · 일주 ' + E(e.natal.day) + (e.natal.zone ? ' · ' + E(e.natal.zone) + '(돕는 힘 ' + e.natal.help + '%)' : '') + (e.natal.yong ? ' · 용신 ' + E(e.natal.yong) + (e.natal.hee ? '·희신 ' + E(e.natal.hee) : '') : '') + '</li>';
    e.chain.forEach(function (c) { h += '<li><b>' + E(c.name) + '</b> ' + E(c.ganzhi) + ' · 영향 비중 ' + c.weight + '%</li>'; });
    h += '</ul><p class="ev-s">' + (e.chain.length > 1 ? '이 시기만 보면 ' + P(e.own) + '점이고, 위의 큰 운과 합치면 최종 흐름 점수는 ' + P(e.fit) + '점이에요.' : '이 시기만 본 점수가 곧 흐름 점수(' + P(e.fit) + '점)예요.') + (e.note ? ' ' + E(e.note) : '') + '</p></section>';
    h += '<section><h4>③ 흐름 점수를 이루는 성분</h4><table class="ev-t"><thead><tr><th>성분</th><th>점수(-100~+100)</th><th>반영 비중</th><th>기여</th></tr></thead><tbody>' +
      e.comps.map(function (c) { return '<tr><td>' + E(c.name) + '</td><td>' + c.score + '</td><td>' + c.weight + '%</td><td>' + (c.contrib > 0 ? '+' : '') + c.contrib + '</td></tr>'; }).join('') + '</tbody></table><p class="ev-s">성분 점수와 기여는 -100~+100 계산 값이에요. 기여를 모두 더한 값을 0~100으로 옮긴 것이 위의 흐름 점수예요(0이면 50).</p>' +
      (e.parts.length ? '<ul class="ev-l">' + e.parts.map(function (p) { return '<li>' + E(p.label) + ' <i>' + (p.v > 0 ? '+' : '') + p.v + '</i></li>'; }).join('') + '</ul>' : '') + '</section>';
    if (e.relations.length || e.triggers.length) {
      var G = { score: [], volat: [], ref: [] }; (e.relInfo || e.relations.map(function (x) { return { text: x, use: 'ref' }; })).forEach(function (r) { G[r.use].push(r.text); });
      var ul = function (a) { return '<ul class="ev-l">' + a.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>'; };
      h += '<section><h4>④ 합·충 등 관계</h4>';
      if (G.score.length) h += '<p class="ev-s"><b>점수에 반영된 관계</b> — ③의 "합충·관계" 성분을 이루는 것들이에요.</p>' + ul(G.score);
      if (G.volat.length) h += '<p class="ev-s"><b>변화 신호에만 쓰인 관계</b> — 점수에는 직접 들어가지 않고, 변화가 생기기 쉬운지를 보는 데 쓰였어요.</p>' + ul(G.volat);
      if (G.ref.length) h += '<p class="ev-s"><b>참고로만 보는 관계</b> — 이 계산에서는 점수·변화 신호에 쓰이지 않았어요. 그래서 "합충·관계" 점수가 0이어도 이런 관계는 나올 수 있어요.</p>' + ul(G.ref);
      if (e.triggers.length) h += '<p class="ev-s"><b>변화 신호</b></p>' + ul(e.triggers);
      h += '</section>';
    }
    if (e.natal.log.length) h += '<section><h4>⑤ 원국 기준(용신 판단)</h4><ul class="ev-l">' + e.natal.log.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul></section>';
    return h + '<p class="ev-n">이 근거는 명리 규칙에 따른 계산 과정이며, 실제 사건을 예측하거나 보장하지 않습니다.</p></div>';
  }

  function evidenceSecret(e) {
    var t = e.tg || {}, ul = function (a) { return '<ul class="ev-l">' + a.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>'; };
    var h = '<div class="ev"><h3>' + E(e.title) + ' · 근거</h3>';
    h += '<section><h4>① 십신</h4><p><b>' + E(t.label) + '</b>' + (t.meaning ? ' — ' + E(t.meaning) : '') + '</p><p class="ev-s">' + E(t.line) + '. 운 간지의 천간·지지(본기)가 일간(나)과 어떤 관계인지로 정해요.</p>' + (e.overlays && (e.overlays.volatility || e.overlays.defense) ? '<p class="ev-s">' + (e.overlays.volatility ? '변화 신호가 켜졌어요. ' : '') + (e.overlays.defense ? '부담 신호가 켜졌어요.' : '') + '</p>' : '') + '</section>';
    h += '<section><h4>② 함께 작용하는 운</h4><ul class="ev-l"><li><b>원국</b> 일주 ' + E(e.natal.day) + (e.natal.zone ? ' · ' + E(e.natal.zone) : '') + (e.natal.yong ? ' · 용신 ' + E(e.natal.yong) + (e.natal.hee ? '·희신 ' + E(e.natal.hee) : '') : '') + '</li>' + e.chain.map(function (c) { return '<li><b>' + E(c.name) + '</b> ' + E(c.ganzhi) + '</li>'; }).join('') + '</ul></section>';
    var rel = (e.relInfo || e.relations.map(function (x) { return { text: x }; })).map(function (r) { return r.text; }).concat(e.triggers || []), seen = {};
    rel = rel.filter(function (x) { return x && !seen[x] && (seen[x] = 1); });
    if (rel.length) h += '<section><h4>③ 합·충·형·파·해</h4>' + ul(rel) + '</section>';
    return h + '<p class="ev-n">명리 규칙에 따른 판단이며, 실제 사건을 예측하거나 보장하지 않습니다.</p></div>';
  }

  /* ── 화면 ── */
  var P = function (fit) { return L().pct ? L().pct(fit) : Math.round((fit + 100) / 2); }; // 화면용 흐름 점수 0~100
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function bar(name, f) {
    if (!f) return '';
    return '<div class="tl-f"><span>' + E(name) + '</span><div class="tl-b" role="img" aria-label="' + E(name + ' ' + f.score + '점, ' + f.band) + '"><i style="width:' + Math.max(2, Math.min(100, f.score)) + '%"></i><u></u></div><b>' + f.score + '<small>' + E(f.band) + '</small></b></div>';
  }
  function card(it, title) {
    var t = it.tg || {}, h = '<div class="tl-card k-tg-' + E(t.gkey || 'na') + '"><p class="tl-ct">' + E(title) + '</p><h3>' + E(t.label) + '<small>' + E(t.meaning) + '</small></h3>';
    h += '<p class="tl-rule"><b>십신</b> ' + E(t.line) + '</p>';
    if (it.overlays && (it.overlays.volatility || it.overlays.defense)) h += '<p class="tl-ov">' + (it.overlays.volatility ? '<i>변화 신호</i>' : '') + (it.overlays.defense ? '<i>부담 신호</i>' : '') + '</p>';
    h += '<div class="tl-fs">' + bar(FIELD_NAME.money, it.fields && it.fields.money) + bar(FIELD_NAME.career, it.fields && it.fields.career) + bar(FIELD_NAME.love, it.fields && it.fields.love) + '</div>';
    h += '<p class="tl-sc">흐름 점수 ' + P(it.scores.fit) + ' · 운의 세기 ' + it.scores.intensity + ' · 변화 신호 ' + it.scores.volatility + (it.condition ? ' · 상태 ' + E(it.condition) : '') + '</p>';
    if (it._ref) h += '<button type="button" class="tl-ev" data-tle="' + it._ref.level + '">자세한 근거 · 원국/대운/세운 구분</button>';
    if (it.reasons && it.reasons.length) h += '<details class="tl-why"><summary>근거 보기</summary><ul>' + it.reasons.map(function (r) { return '<li>' + E(r) + '</li>'; }).join('') + '</ul></details>';
    return h + '</div>';
  }
  function chip(it, attr, top, sub, sel) {
    return '<button type="button" class="tl-c k-' + E(it.tg ? 'tg-' + (it.tg.gkey || 'na') : 'pre') + (sel ? ' sel' : '') + (it.isCurrent || it.isNow ? ' now' : '') + '" ' + attr + ' aria-pressed="' + (sel ? 'true' : 'false') + '"><b>' + E(top) + '</b><span>' + E(sub) + '</span><i>' + E(it.tg ? it.tg.label : '') + '</i></button>';
  }
  /** state: { daeun:[...], years:[...]|null, months:[...]|null, d: idx|null, y: year|null } */
  function html(st, esc) {
    var h = '<section class="tl" aria-label="운명 타임라인"><h3 class="tl-h">운명 타임라인</h3><p class="tl-intro">10년 단위 대운에서 시작해 연도, 월로 들어가며 봅니다. 십신은 그 시기에 들어오는 기운의 성격이며, 실제 사건이 일어날 확률이 아닙니다.</p>';
    h += '<div class="tl-row" role="list" aria-label="대운">' + st.daeun.map(function (d, i) {
      if (d.pre) return '<span class="tl-pre">' + E(d.startAge + '~' + d.endAge + '세 · 대운 전') + '</span>';
      return chip(d, 'data-tld="' + d.idx + '"', d.startAge + '~' + d.endAge + '세', d.ganzhi, st.d === d.idx);
    }).join('') + '</div>';
    var cd = st.d != null ? st.daeun.filter(function (d) { return d.idx === st.d; })[0] : null;
    if (cd) {
      h += card(cd, '대운 ' + cd.ganzhi + ' · ' + cd.startYear + '~' + cd.endYear + '년');
      if (st.years) {
        h += '<p class="tl-sub">이 10년 안의 해를 골라 보세요</p><div class="tl-row">' + st.years.map(function (y) { return chip(y, 'data-tly="' + y.year + '"', y.year + '년', y.age + '세 · ' + y.ganzhi, st.y === y.year); }).join('') + '</div>';
      }
    }
    var cy = st.y != null && st.years ? st.years.filter(function (y) { return y.year === st.y; })[0] : null;
    if (cy) {
      h += card(cy, '세운 ' + cy.ganzhi + ' · ' + cy.year + '년');
      if (st.months) h += '<p class="tl-sub">월별로 들어가 보기</p><div class="tl-row tl-m">' + st.months.map(function (m) { return chip(m, 'data-tlm="' + m.month + '"', m.month + '월', m.ganzhi, st.m === m.month); }).join('') + '</div>';
    }
    var cm = st.m != null && st.months ? st.months.filter(function (m) { return m.month === st.m; })[0] : null;
    if (cm) h += card(cm, '월운 ' + cm.ganzhi + ' · ' + st.y + '년 ' + cm.month + '월(' + cm.term + ' 이후)');
    var TG = TGL();
    h += '<div class="tl-legend"><b>읽는 법</b><ul>' + (TG ? TG.TG.map(function (n) { return '<li><i class="k-tg-' + TG.GKEY[TG.groupOf(n)] + '"></i><b>' + n + '</b> ' + E(TG.MEAN[n]) + '</li>'; }).join('') : '') + '</ul>' +
      '<p>분야 막대 옆 글자(낮음·다소 낮음·무난·높음·매우 높음)는 분야마다 기준을 따로 맞춘 등급이에요. 그래서 숫자보다 등급 글자로 비교하세요. 점수는 명리 모델 안의 상대적 지표입니다. ' + E(BASIS) + '</p></div></section>';
    return h;
  }

  R.Timeline = { daeun: daeun, years: years, months: months, html: html, evidence: evidence, evidenceHtml: evidenceHtml, BASIS: BASIS };
})(typeof window !== 'undefined' ? window : globalThis);
