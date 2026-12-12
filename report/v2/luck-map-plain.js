/* 왜 이 해일까? — 타고난 사주 ↔ 그해 운 작용 지도, 상세풀이 쉬운 말판(2026-12-12)
   · 만세력 작용 지도(/luck-natal-map.js)와 같은 계산(엔진 relationsAmong·통합 용신). 그림과 판단은 그대로, 말만 고객용으로.
   · 주제별 핵심 자리만 진하게: 커리어 = 월지(일터 자리) · 인연 = 일지(배우자 자리) · 재물 = 원국의 재성 글자(돈 자리, 없으면 월지).
     핵심 자리에 닿는 작용 + 운끼리 작용만 풀이하고, 나머지 선은 흐리게 두고 '그 밖의 작용' 수만 알린다.
   · 해는 같은 장 시기 순위(ReadingFeature.rank, 위 TOP 3 그래프와 같은 점수)의 1~3위. 단추로 바꿔 본다.
   · 명리 이름(子午충·용신 등)은 맨 아래 '명리 근거 보기'에만. 본문 % 숫자 없음.
   · 사용: reading-feature SPEC part {custom:'lnmap', topic:'career'|'love'|'wealth'} → R.LuckMapPlain.block(H, topic) */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'luck-map-plain-1-2026-12-12';
  var POS = ['hour', 'day', 'month', 'year'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var bat = function (w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var jo = function (w, a, b) { return w + (bat(w) ? a : b); };

  var TOPIC = {
    career: { unit: '일', kind: 'career', head: '일터', key: '일터 자리' },
    love: { unit: '인연', kind: 'love', head: '배우자', key: '배우자 자리' },
    wealth: { unit: '재물', kind: 'wealth', head: '돈', key: '돈 자리' }
  };
  // 자리 이름(주제별)
  var PLACE = {
    career: { 'month.branch': '일터 자리', 'month.stem': '일의 방향', 'day.stem': '나', 'day.branch': '생활 기반', 'year.stem': '바깥 평판', 'year.branch': '윗사람·바깥 환경', 'hour.stem': '앞으로의 계획', 'hour.branch': '아랫사람·후배' },
    love: { 'day.branch': '배우자 자리', 'day.stem': '내 마음', 'month.branch': '집안·가족', 'month.stem': '주변 사람들', 'year.stem': '부모·윗사람', 'year.branch': '부모·윗사람', 'hour.stem': '앞날의 계획', 'hour.branch': '자녀·미래' },
    wealth: { 'month.branch': '수입 기반', 'month.stem': '일의 방향', 'day.stem': '나', 'day.branch': '살림', 'year.stem': '바깥', 'year.branch': '바깥 환경', 'hour.stem': '앞날의 계획', 'hour.branch': '저축·미래' }
  };
  // 핵심 자리에 닿는 작용의 뜻: [손잡음, 부딪침, 마찰]
  var TXT = {
    career: {
      '일터 자리': ['일터 자리에 손잡는 기운이 들어와요. 새 제안이나 함께할 사람이 붙고, 자리가 굳어지기 쉬운 해예요.', '일터 자리가 흔들려요. 부서 이동·이직·역할 변화처럼 일하는 자리가 바뀌기 쉬운 해예요.', '일터에서 마찰이 생기기 쉬워요. 평가·규정·윗사람 문제로 지치지 않게 일한 기록을 남겨 두세요.'],
      '일의 방향': ['일의 방향이 맞는 사람이나 제안을 만나기 쉬워요.', '하던 일의 방향이 바뀌어요. 계획을 새로 짜게 되는 해예요.', '일의 방향을 두고 의견이 부딪치기 쉬워요.'],
      '나': ['누군가와 손잡고 움직이게 돼요. 혼자보다 함께할 때 일이 풀려요.', '내 판단이 흔들려요. 큰 결정은 하루 더 생각하고 내리세요.', '스스로를 몰아붙이기 쉬워요. 일 욕심만큼 쉬는 시간도 챙기세요.']
    },
    love: {
      '배우자 자리': ['배우자 자리에 손잡는 기운이 들어와요. 만남·약속·결혼 이야기가 나오기 쉬운 해예요.', '배우자 자리가 흔들려요. 관계에 큰 변화가 오는 해예요. 혼자라면 새 인연이, 만나는 사람이 있다면 한 단계 나아가거나 정리하는 결정이 생기기 쉬워요.', '가까운 사람과 서운함·말다툼이 쌓이기 쉬워요. 작은 일은 그날 풀고 넘어가세요.'],
      '내 마음': ['마음이 끌리는 사람이 생기기 쉬워요.', '마음이 오락가락해요. 서두르지 말고 지켜보세요.', '괜히 예민해져 상대에게 날이 서기 쉬워요.']
    },
    wealth: {
      '돈 자리': ['내 돈 자리를 끌어당기는 기운이 들어와요. 수입 기회·계약·목돈 들어올 일이 붙기 쉬워요.', '돈 자리가 흔들려요. 목돈이 크게 들어오거나 나가는 해예요. 이사·투자·이직처럼 돈이 움직이는 결정이 생기기 쉬워요.', '돈 때문에 다툼이나 서류 문제가 생기기 쉬워요. 계약서와 보증은 꼼꼼히 보세요.'],
      '수입 기반': ['수입의 바탕(일터)이 단단해져요.', '수입의 바탕이 바뀌어요. 일이 바뀌면 들어오는 돈도 바뀌어요.', '일터의 마찰이 수입에도 영향을 줘요.']
    }
  };
  var LUCK_TXT = ['그해 운과 그때의 10년 운이 손을 잡아요. 그해 흐름이 한 방향으로 힘 있게 밀어 줘요.', '그해 운이 그때의 10년 운과 부딪쳐요. 그해에 큰 방향 전환이 오기 쉬워요.', '그해 운과 10년 운이 삐걱여요. 계획이 자주 꼬일 수 있어요.'];
  var actOf = function (r) { return r.tone === 'good' ? 0 : r.type === '형' || r.type === '원진' ? 2 : 1; };
  var JUDGE = {
    help: '나에게 필요한 기운이 만들어지는 쪽이라 반가운 변화예요.',
    ease: '나를 막던 기운이 깨지는 쪽이라, 흔들려도 결과는 풀리는 쪽이에요.',
    care: '나에게 필요한 기운이 흔들리는 쪽이라 무리하지 마세요.',
    careHap: '다만 손잡은 결과 나에게 부담되는 기운이 커져요. 좋아 보여도 조건을 꼼꼼히 보세요.',
    soft: '다른 기운이 함께 붙잡고 있어서 흔들림은 크지 않아요.'
  };
  var J_TAG = { help: ['도움', 'good'], ease: ['풀림', 'good'], care: ['조심', 'bad'], soft: ['약한 흔들림', 'mid'] };

  // 주제별 핵심 글자
  function focusOf(M, ch, topic) {
    if (topic === 'career') return { f: { 'month.branch': 1 }, posL: { month: '일터' } };
    if (topic === 'love') return { f: { 'day.branch': 1 }, posL: { day: '배우자' } };
    var d = ch.pillars.day.s, f = {}, posL = {}, isJ = function (t) { return t === '정재' || t === '편재'; };
    POS.forEach(function (k) {
      var p = ch.pillars[k]; if (!p) return;
      if (k !== 'day' && isJ(M.tenGod(d, p.s))) { f[k + '.stem'] = 1; posL[k] = '돈'; }
      if (isJ(M.tenGod(d, M.mainHidden(p.b)))) { f[k + '.branch'] = 1; posL[k] = '돈'; }
    });
    if (!Object.keys(f).length) return { f: { 'month.branch': 1 }, posL: { month: '수입' }, noJ: true };
    return { f: f, posL: posL };
  }
  function placeName(topic, fo, key) { return topic === 'wealth' && fo.f[key] && !fo.noJ ? '돈 자리' : PLACE[topic][key] || '그 자리'; }
  function ageOf(ch, now) { var by = ch.input && ch.input.year ? +ch.input.year : null; return by ? new Date(now).getUTCFullYear() - by : 30; }

  function yearPanel(M, ch, topic, Y, fo, n, open) {
    var L = root.MantraLuckNatalMap, T = TOPIC[topic];
    var w0 = M.wolun(ch, Y)[0], du = M.daeunAt(ch, w0 ? w0.startMs : Date.UTC(Y, 2, 1)), se = M.seunRange(ch, Y, Y)[0];
    var luck = { daeun: du || null, seun: se || null };
    var R0 = L.relsOf(M, ch, luck), main = R0.filter(function (r) { return r.tone !== 'other' && (r.luckOnly || L.touches(r, fo.f)); });
    var restN = R0.filter(function (r) { return r.tone !== 'other' && !r.luckOnly && !L.touches(r, fo.f); }).length;
    main.sort(function (a, b) { return (a.luckOnly ? 1 : 0) - (b.luckOnly ? 1 : 0) || b.w - a.w; });
    var pic = L.svg(M, ch, luck, R0, {}, ['daeun', 'seun'], { plain: true, focus: fo.f, posL: fo.posL, heads: { n: '타고난 사주', l: '그때 운' }, colL: { daeun: '10년 운', seun: Y + '년' } });
    // 십신 이름(2026-12-12 사용자: 작용 카드에 십신 정도는 나와도 됨) — 운 글자 → 내 글자. 지지는 본기 기준, 일간 자신은 '나'
    var D = ch.pillars.day.s, uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
    var tgM = function (m, kind) {
      var src = m[0] === 'n' ? ch.pillars[m.slice(2)] : luck[m.slice(2)]; if (!src) return '';
      if (kind === 'stem') return m === 'n.day' ? '나' : M.tenGod(D, src.s) || '';
      return M.tenGod(D, M.mainHidden(src.b)) || '';
    };
    var tgLine = function (r) {
      var mem = r.members || [], ls = mem.filter(function (m) { return m[0] === 'l'; }), ns = mem.filter(function (m) { return m[0] === 'n'; });
      var lt = uniq(ls.map(function (m) { return tgM(m, r.kind); }).filter(Boolean)), nt = uniq(ns.map(function (m) { return tgM(m, r.kind); }).filter(Boolean));
      if (r.luckOnly) return lt.length ? lt.join(' ↔ ') : '';
      if (!lt.length || !nt.length) return '';
      return lt.join('·') + ' 운 → 내 ' + nt.join('·');
    };
    var line = function (r) {
      var a = actOf(r), who = r.luckOnly ? '' : (r.l.indexOf('seun') >= 0 ? Y + '년 운' : '그때의 10년 운');
      var txt;
      if (r.luckOnly) txt = LUCK_TXT[a];
      else {
        var key = r.n.map(function (k) { return k + '.' + r.kind; }).filter(function (k) { return fo.f[k]; })[0] || (r.n[0] + '.' + r.kind), nm = placeName(topic, fo, key);
        var tt = TXT[topic][nm] || (topic === 'wealth' && nm === '돈 자리' ? TXT.wealth['돈 자리'] : null);
        txt = tt ? tt[a] : jo(nm, '과', '와') + ' ' + ['손잡는 기운이 들어와요.', '부딪치는 기운이 들어와요.', '마찰이 생기기 쉬워요.'][a];
        if (topic === 'wealth' && nm === '돈 자리' && fo.noJ) txt = TXT.wealth['수입 기반'][a];
      }
      var j = r.j && r.j.k, jt = j === 'care' && r.tone === 'good' ? JUDGE.careHap : j ? JUDGE[j] : '', tag = j ? J_TAG[j] : null;
      return '<div class="lnp-it lnp-' + (r.tone === 'good' ? 'good' : 'bad') + '"><div class="lnp-h"><i class="lnp-dot"></i>' + (who ? '<span class="lnp-who">' + esc(who) + '</span>' : '<span class="lnp-who">운끼리</span>') + '<b>' + esc(L.PLAIN_REL(r)) + '</b>' + (tgLine(r) ? '<span class="lnp-tg plain-keep">' + esc(tgLine(r)) + '</span>' : '') + (tag ? '<span class="lnp-tag lnp-t-' + tag[1] + '">' + tag[0] + '</span>' : '') + '</div>'
        + '<div class="lnp-tx">' + esc(txt) + (jt ? ' <span class="lnp-j">' + esc(jt) + '</span>' : '') + '</div></div>';
    };
    var sumTxt;
    if (!main.length) sumTxt = Y + '년에는 ' + T.key + '에 직접 닿는 작용이 없어요. 이 해가 순위에 오른 건 그해 들어오는 기운의 종류 덕분이에요.';
    else {
      var acts = main.filter(function (r) { return !r.luckOnly; }).map(actOf);
      sumTxt = Y + '년에는 ' + T.key + (acts.indexOf(1) >= 0 ? '가 흔들려요. 바뀌는 해예요.' : acts.indexOf(0) >= 0 ? '에 손잡는 기운이 들어와요.' : acts.indexOf(2) >= 0 ? '에 마찰이 생겨요.' : '보다 운끼리의 움직임이 커요.');
    }
    var basis = R0.filter(function (r) { return r.tone !== 'other'; }).map(function (r) {
      return '<div>' + esc((r.luckOnly ? r.l.map(function (k) { return L.LUCK_L[k]; }).join('↔') + '(운끼리)' : r.l.map(function (k) { return L.LUCK_L[k]; }).join('·') + ' ↔ 원국 ' + r.n.map(function (k) { return ({ hour: '시', day: '일', month: '월', year: '년' })[k] + (r.kind === 'stem' ? '간' : '지'); }).join('·')) + ' · ' + r.name + (r.j && r.j.t ? ' — ' + r.j.t : '')) + '</div>';
    }).join('');
    return '<div class="lnp-panel" data-lnp-panel="' + n + '"' + (open ? '' : ' hidden') + '>'
      + '<p class="lnp-sum">' + esc(sumTxt) + '</p>'
      + '<div class="nc-scroll lnp-pic">' + pic + '</div>'
      + '<div class="lnp-key"><span><i class="lnp-k lnp-kg"></i>손잡음</span><span><i class="lnp-k lnp-kb"></i>부딪침</span><span><i class="lnp-k lnp-kb lnp-kd"></i>마찰</span><span>굵은 칸 = ' + esc(T.key) + '</span></div>'
      + (main.length ? '<div class="lnp-list">' + main.map(line).join('') + '</div>' : '')
      + (restN ? '<p class="lnp-rest">' + esc(T.key + ' 밖의 자리에도 작은 작용이 ' + restN + '개 있어요(흐린 선).') + '</p>' : '')
      + (basis ? '<details class="lnp-basis"><summary>명리 근거 보기</summary>' + basis + '</details>' : '')
      + '</div>';
  }

  function block(H, topic) {
    var M = H && H.M, ch = H && H.ch, T = TOPIC[topic], L = root.MantraLuckNatalMap;
    if (!M || !ch || !T || !L || !L.svg || !M.relationsAmong) return null;
    if (root.MANTRA_FLAGS && root.MANTRA_FLAGS.luckMapPlain === false) return null;
    var now = H.now || Date.now();
    if (ageOf(ch, now) < 20 && topic !== 'career') return null;
    // 해 고르기: 같은 장 위 순위와 같은 식 — 인연(결혼운 장)은 결혼 지수(deep-love periodRows 'mar'), 커리어·재물은 ReadingFeature.rank
    var RF = R.ReadingFeature, rk = null;
    try {
      if (topic === 'love') rk = R.DeepLove && R.DeepLove.periodRows ? R.DeepLove.periodRows(H, 'seun', 'mar').sort(function (a, b) { return b.v - a.v; }).map(function (r) { return { y: r.year, v: r.v }; }) : null;
      else rk = RF && RF.rank ? RF.rank(M, ch, now, T.kind, 'year') : null;
    } catch (e) { rk = null; }
    if (!rk || !rk.length) return null;
    var top = rk.slice(0, 3), fo = focusOf(M, ch, topic), uid = 'lnp-' + topic;
    var panels = top.map(function (r, n) { try { return yearPanel(M, ch, topic, r.y, fo, n, n === 0); } catch (e) { return ''; } });
    if (!panels[0]) return null;
    return '<section class="dp-embed dp lnp nc-dark ln-card" id="' + uid + '"><div class="cap">왜 이 해일까? 타고난 사주와 그해 운이 만나는 자리</div>'
      + '<p class="dp-lead2">' + esc('위 순위에 오른 해에 들어오는 기운이 타고난 사주의 어느 자리와 손잡거나 부딪치는지 그림으로 보여 드려요. ' + T.unit + ' 운에서는 ' + jo(T.key, '이', '가') + ' 가장 중요해서 굵게 표시했어요.' + (fo.noJ ? ' 사주에 돈 글자가 드러나 있지 않아, 수입 기반(일터)을 돈 자리로 봐요.' : '')) + '</p>'
      + '<div class="lnp-tabs" role="tablist">' + top.map(function (r, n) { return '<button type="button" role="tab" class="lnp-tab' + (n === 0 ? ' on' : '') + '" data-lnp="' + uid + ':' + n + '" aria-selected="' + (n === 0) + '">' + (n + 1) + '위 ' + r.y + '년</button>'; }).join('') + '</div>'
      + panels.join('') + '</section>';
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest('[data-lnp]'); if (!b) return;
      var v = b.getAttribute('data-lnp').split(':'), box = document.getElementById(v[0]); if (!box) return;
      box.querySelectorAll('[data-lnp]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      box.querySelectorAll('[data-lnp-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-lnp-panel') !== v[1]; });
    });
    var st = document.createElement('style');
    st.textContent = '.lnp .ln-svg{min-width:0;width:100%;max-width:420px;margin:0 auto;display:block}.lnp .ln-ch{font-size:24px}.lnp .nc-c.ln-focus{stroke:#F2C76B;stroke-width:3.2}.lnp .ln-posf{fill:#F2C76B}'
      + '.lnp-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}.lnp-tab{border:1px solid rgba(213,185,127,.35);background:transparent;color:inherit;border-radius:999px;padding:6px 12px;font-size:.88rem;cursor:pointer}.lnp-tab.on{background:rgba(242,199,107,.16);border-color:#F2C76B;color:#F2C76B;font-weight:700}'
      + '.lnp-sum{font-weight:700;line-height:1.6;margin:2px 0 8px}.lnp-key{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.8rem;opacity:.8;margin:6px 0 10px}.lnp-k{display:inline-block;width:18px;border-top:3px solid;vertical-align:middle;margin-right:5px}.lnp-kg{border-color:#7FA2FF}.lnp-kb{border-color:#FF8A6E}.lnp-kd{border-top-style:dashed}'
      + '.lnp-list{display:grid;gap:8px}.lnp-it{border:1px solid rgba(213,185,127,.22);border-radius:12px;padding:10px 12px;background:rgba(255,255,255,.04)}.lnp-tg{font-size:.78rem;color:#d5b97f;border:1px solid rgba(213,185,127,.35);border-radius:999px;padding:1px 8px;line-height:1.5}.lnp-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}.lnp-dot{width:8px;height:8px;border-radius:50%;display:inline-block}.lnp-good .lnp-dot{background:#7FA2FF}.lnp-bad .lnp-dot{background:#FF8A6E}.lnp-who{font-size:.8rem;opacity:.75}'
      + '.lnp-tag{font-size:.74rem;font-weight:700;border-radius:999px;padding:1px 8px}.lnp-t-good{background:rgba(92,201,143,.18);color:#7fdca8}.lnp-t-bad{background:rgba(255,138,110,.18);color:#FF9F86}.lnp-t-mid{background:rgba(255,255,255,.1)}'
      + '.lnp-tx{line-height:1.7;font-size:.94rem}.lnp-j{opacity:.85}.lnp-rest{font-size:.82rem;opacity:.7;margin:8px 0 0}.lnp-basis{margin-top:10px;font-size:.82rem;opacity:.8}.lnp-basis summary{cursor:pointer}.lnp-basis div{margin:4px 0;line-height:1.5}';
    (document.head || document.documentElement).appendChild(st);
  }

  R.LuckMapPlain = { VERSION: VERSION, block: block, focusOf: focusOf, TXT: TXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.LuckMapPlain;
})(typeof window !== 'undefined' ? window : globalThis);
