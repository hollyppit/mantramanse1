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
  var VERSION = 'luck-map-plain-2-2026-12-12';
  var POS = ['hour', 'day', 'month', 'year'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var bat = function (w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var jo = function (w, a, b) { return w + (bat(w) ? a : b); };

  var TOPIC = {
    career: { unit: '일', kind: 'career', head: '일터', key: '일터 자리' },
    love: { unit: '인연', kind: 'love', head: '배우자', key: '배우자 자리' },
    wealth: { unit: '재물', kind: 'wealth', head: '돈', key: '돈 자리' },
    // 종합(2026-12-12): 움직이기 좋은 달(self_24) · 말년 대운(self_33) · 몸 챙길 해(self_35)
    move: { unit: '움직임', kind: 'career', key: '내 자리', scope: 'month' },
    late: { unit: '말년', key: '말년 자리', scope: 'daeun' },
    health: { unit: '건강', key: '몸 자리', scope: 'health' }
  };
  // 자리 이름(주제별)
  var PLACE = {
    career: { 'month.branch': '일터 자리', 'month.stem': '일의 방향', 'day.stem': '나', 'day.branch': '생활 기반', 'year.stem': '바깥 평판', 'year.branch': '윗사람·바깥 환경', 'hour.stem': '앞으로의 계획', 'hour.branch': '아랫사람·후배' },
    love: { 'day.branch': '배우자 자리', 'day.stem': '내 마음', 'month.branch': '집안·가족', 'month.stem': '주변 사람들', 'year.stem': '부모·윗사람', 'year.branch': '부모·윗사람', 'hour.stem': '앞날의 계획', 'hour.branch': '자녀·미래' },
    move: { 'day.stem': '나', 'day.branch': '내 생활', 'month.branch': '일터', 'month.stem': '주변 사람들', 'year.stem': '바깥', 'year.branch': '바깥 환경', 'hour.stem': '앞날의 계획', 'hour.branch': '아랫사람·후배' },
    late: { 'hour.stem': '앞날의 계획', 'hour.branch': '말년 자리', 'day.stem': '나', 'day.branch': '배우자·집', 'month.branch': '생활 기반', 'month.stem': '형제·동료', 'year.stem': '바깥', 'year.branch': '바깥 환경' },
    health: { 'day.stem': '내 기운', 'day.branch': '몸', 'month.branch': '생활 리듬', 'month.stem': '바깥 일', 'year.stem': '바깥', 'year.branch': '바깥 환경', 'hour.stem': '앞날의 계획', 'hour.branch': '자녀·아랫사람' },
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
  TXT.move = {
    '나': ['나에게 손잡는 기운이 바로 들어와요. 사람·제안이 붙어서, 움직이면 일이 쉽게 풀리는 달이에요.', '내 판단과 계획이 흔들리는 달이에요. 크게 벌이기보다 방향을 바꾸거나 정리하는 데 쓰기 좋아요.', '나를 몰아붙이는 기운이 들어와요. 무리한 약속은 줄이고 할 일을 추리세요.'],
    '내 생활': ['생활 터전에 반가운 기운이 들어와요. 이사·정리·새 습관을 시작하기 좋은 달이에요.', '생활 터전이 흔들려요. 이사·이동·일정 변화가 생기기 쉬운 달이에요.', '집과 생활에 잔마찰이 생기기 쉬워요. 가까운 사람과 말을 아끼세요.']
  };
  TXT.late = {
    '말년 자리': ['말년 자리에 손잡는 기운이 들어와요. 자녀·후배와 가까워지고 기댈 곳이 생기는 10년이에요.', '말년 자리가 흔들려요. 사는 곳·하는 일·자녀와의 관계에 큰 변화가 오는 10년이에요.', '말년 자리에 마찰이 생겨요. 자녀·아랫사람 일로 마음 쓸 일이 생기기 쉬워요.'],
    '앞날의 계획': ['앞날 계획에 힘이 실려요. 미뤄 둔 일을 시작하기 좋은 10년이에요.', '앞날 계획이 크게 바뀌어요. 은퇴·이사 같은 결정을 다시 하게 돼요.', '계획이 자주 어긋나요. 큰돈 드는 결정은 천천히 하세요.'],
    '나': ['나를 도와주는 사람과 손잡게 되는 10년이에요.', '내 생각과 생활 방식이 크게 바뀌는 10년이에요.', '스스로를 다그치기 쉬워요. 쉬는 법을 익혀 두세요.']
  };
  TXT.health = {
    '몸': ['몸 자리에 손잡는 기운이 들어와요. 무리만 안 하면 회복이 빠른 해예요.', '몸 자리가 흔들려요. 다치거나 생활 리듬이 크게 바뀌기 쉬운 해예요. 건강검진을 미루지 마세요.', '몸에 잔고장이 나기 쉬워요. 잠과 식사부터 챙기세요.'],
    '내 기운': ['기운을 보태 주는 흐름이 들어와요. 운동을 새로 붙이기 좋아요.', '내 기운이 흔들려요. 과로와 밤샘을 줄이세요.', '스트레스가 몸으로 오기 쉬워요. 화를 오래 담아 두지 마세요.']
  };
  var LUCK_TXT_M = ['그달 운이 큰 운과 손을 잡아요. 흐름이 한 방향으로 힘 있게 밀어 줘요.', '그달 운이 큰 운과 부딪쳐요. 계획이 바뀌기 쉬운 달이에요.', '운끼리 삐걱여요. 일정이 자주 꼬일 수 있어요.'];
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
    if (topic === 'move') return { f: { 'day.stem': 1, 'day.branch': 1 }, posL: { day: '나' } };
    if (topic === 'health') return { f: { 'day.stem': 1, 'day.branch': 1 }, posL: { day: '몸' } };
    if (topic === 'late') return ch.pillars.hour ? { f: { 'hour.stem': 1, 'hour.branch': 1 }, posL: { hour: '말년' } } : { f: { 'day.stem': 1, 'day.branch': 1 }, posL: { day: '나' }, noHour: true };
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

  // 시기 하나(P): { luck, cols, colL, when(요약 문장 머리), whoOf(r), luckTxt, head }
  function yearP(M, ch, Y) {
    var w0 = M.wolun(ch, Y)[0], du = M.daeunAt(ch, w0 ? w0.startMs : Date.UTC(Y, 2, 1)), se = M.seunRange(ch, Y, Y)[0];
    return { luck: { daeun: du || null, seun: se || null }, cols: ['daeun', 'seun'], colL: { daeun: '10년 운', seun: Y + '년' }, when: Y + '년에는 ', whoOf: function (r) { return r.l.indexOf('seun') >= 0 ? Y + '년 운' : '그때의 10년 운'; }, luckTxt: LUCK_TXT };
  }
  function monthP(M, ch, row) {
    var key = row.y + '-' + row.m + '-' + row.d, ws = M.wolun(ch, row.y - 1).concat(M.wolun(ch, row.y));
    var wo = ws.filter(function (x) { var dt = new Date(x.startMs + 9 * 3600e3); return dt.getUTCFullYear() + '-' + (dt.getUTCMonth() + 1) + '-' + dt.getUTCDate() === key; })[0];
    if (!wo) return null;
    var Y = M.yearPillarAt(wo.startMs + 864e5).sajuYear, se = M.seunRange(ch, Y, Y)[0], du = M.daeunAt(ch, wo.startMs), lb = row.y + '년 ' + row.m + '월';
    return { luck: { daeun: du || null, seun: se || null, wolun: wo }, cols: ['daeun', 'seun', 'wolun'], colL: { daeun: '10년 운', seun: Y + '년', wolun: row.m + '월' }, when: lb + '에는 ', whoOf: function (r) { return r.l.indexOf('wolun') >= 0 ? row.m + '월 운' : r.l.indexOf('seun') >= 0 ? Y + '년 운' : '그때의 10년 운'; }, luckTxt: LUCK_TXT_M };
  }
  function daeunP(M, ch, dw) {
    var du = M.daeunAt(ch, Date.UTC(dw.startYear, 6, 1)); if (!du) return null;
    return { luck: { daeun: du }, cols: ['daeun'], colL: { daeun: dw.startAge + '세~' }, when: dw.startAge + '세부터 10년은 ', whoOf: function () { return dw.startAge + '세부터의 10년 운'; }, luckTxt: LUCK_TXT };
  }
  function yearPanel(M, ch, topic, P, fo, n, open) {
    var L = root.MantraLuckNatalMap, T = TOPIC[topic];
    var luck = P.luck;
    var R0 = L.relsOf(M, ch, luck), main = R0.filter(function (r) { return r.tone !== 'other' && (r.luckOnly || L.touches(r, fo.f)); });
    var restN = R0.filter(function (r) { return r.tone !== 'other' && !r.luckOnly && !L.touches(r, fo.f); }).length;
    main.sort(function (a, b) { return (a.luckOnly ? 1 : 0) - (b.luckOnly ? 1 : 0) || b.w - a.w; });
    var pic = L.svg(M, ch, luck, R0, {}, P.cols, { plain: true, tg: true, focus: fo.f, posL: fo.posL, heads: { n: '타고난 사주', l: '그때 운' }, colL: P.colL });
    var line = function (r) {
      var a = actOf(r), who = r.luckOnly ? '' : P.whoOf(r);
      var txt;
      if (r.luckOnly) txt = P.luckTxt[a];
      else {
        var key = r.n.map(function (k) { return k + '.' + r.kind; }).filter(function (k) { return fo.f[k]; })[0] || (r.n[0] + '.' + r.kind), nm = placeName(topic, fo, key);
        var tt = TXT[topic][nm] || (topic === 'wealth' && nm === '돈 자리' ? TXT.wealth['돈 자리'] : null);
        txt = tt ? tt[a] : jo(nm, '과', '와') + ' ' + ['손잡는 기운이 들어와요.', '부딪치는 기운이 들어와요.', '마찰이 생기기 쉬워요.'][a];
        if (topic === 'wealth' && nm === '돈 자리' && fo.noJ) txt = TXT.wealth['수입 기반'][a];
      }
      var j = r.j && r.j.k, jt = j === 'care' && r.tone === 'good' ? JUDGE.careHap : j ? JUDGE[j] : '', tag = j ? J_TAG[j] : null;
      return '<div class="lnp-it lnp-' + (r.tone === 'good' ? 'good' : 'bad') + '"><div class="lnp-h"><i class="lnp-dot"></i>' + (who ? '<span class="lnp-who">' + esc(who) + '</span>' : '<span class="lnp-who">운끼리</span>') + '<b>' + esc(L.PLAIN_REL(r)) + '</b>' + (tag ? '<span class="lnp-tag lnp-t-' + tag[1] + '">' + tag[0] + '</span>' : '') + '</div>'
        + '<div class="lnp-tx">' + esc(txt) + (jt ? ' <span class="lnp-j">' + esc(jt) + '</span>' : '') + '</div></div>';
    };
    var sumTxt;
    var NONE = { year: '이 해가 순위에 오른 건 그해 들어오는 기운의 종류 덕분이에요.', month: '이 달이 순위에 오른 건 그달 들어오는 기운의 종류 덕분이에요.', daeun: '이 10년은 큰 부딪침 없이 들어오는 기운의 종류대로 흘러가요.', health: '이 해에 몸 안정도가 낮게 나온 건 자리끼리 부딪침보다 그해 기운이 한쪽으로 치우친 탓이 커요.' };
    if (!main.length) sumTxt = P.when + T.key + '에 직접 닿는 작용이 없어요. ' + NONE[T.scope === 'month' ? 'month' : T.scope === 'daeun' ? 'daeun' : T.scope === 'health' ? 'health' : 'year'];
    else {
      var acts = main.filter(function (r) { return !r.luckOnly; }).map(actOf);
      sumTxt = P.when + T.key + (acts.indexOf(1) >= 0 ? '가 흔들려요. 바뀌는 ' + (T.scope === 'month' ? '달이에요.' : T.scope === 'daeun' ? '10년이에요.' : '해예요.') : acts.indexOf(0) >= 0 && acts.indexOf(2) >= 0 ? '에 손잡는 기운과 마찰이 함께 들어와요.' : acts.indexOf(0) >= 0 ? '에 손잡는 기운이 들어와요.' : acts.indexOf(2) >= 0 ? '에 마찰이 생겨요.' : '보다 운끼리의 움직임이 커요.');
    }
    if (T.scope === 'health' && main.length && acts.indexOf(1) < 0 && acts.indexOf(2) < 0) sumTxt += ' 자리가 흔들리지는 않아요. ' + NONE.health;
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
    if (ageOf(ch, now) < 20 && (topic === 'love' || topic === 'wealth')) return null;
    // 시기 고르기: 같은 장 위 순위·목록과 같은 식
    //  인연(결혼운 장) = 결혼 지수(deep-love periodRows 'mar') · 커리어·재물 = ReadingFeature.rank 해 · 움직이는 달 = 같은 rank 달(self_24 위 TOP 3)
    //  말년 = 50~75세에 시작하는 대운 4개(self_33 lateLuck 과 같은 목록) · 건강 = 앞으로 10년 중 몸 안정도(엔진 evaluateDomainLuck health)가 가장 낮은 해 3개
    var RF = R.ReadingFeature, list = null, Y0 = M.yearPillarAt(now).sajuYear;
    try {
      if (topic === 'love') list = R.DeepLove && R.DeepLove.periodRows ? R.DeepLove.periodRows(H, 'seun', 'mar').sort(function (a, b) { return b.v - a.v; }).slice(0, 3).map(function (r, n) { return { tab: (n + 1) + '위 ' + r.year + '년', P: yearP(M, ch, r.year) }; }) : null;
      else if (topic === 'move') list = (RF && RF.rank ? RF.rank(M, ch, now, 'career', 'month') || [] : []).slice(0, 3).map(function (r, n) { return { tab: (n + 1) + '위 ' + r.y + '년 ' + r.m + '월', P: monthP(M, ch, r) }; });
      else if (topic === 'late') list = ((H.sd && H.sd.daewoon) || []).filter(function (x) { return x.startAge >= 50 && x.startAge <= 75; }).slice(0, 4).map(function (dw) { return { tab: dw.startAge + '세부터', P: daeunP(M, ch, dw) }; });
      else if (topic === 'health') list = M.seunRange(ch, Y0, Y0 + 9).map(function (se, i) { var d = null; try { d = M.evaluateDomainLuck(ch, se, 'seun', {}); } catch (e) { } return { y: Y0 + i, s: d && d.health ? d.health.score : null }; }).filter(function (r) { return r.s != null; }).sort(function (a, b) { return a.s - b.s || a.y - b.y; }).slice(0, 3).sort(function (a, b) { return a.y - b.y; }).map(function (r) { return { tab: r.y + '년', P: yearP(M, ch, r.y) }; });
      else list = (RF && RF.rank ? RF.rank(M, ch, now, T.kind, 'year') || [] : []).slice(0, 3).map(function (r, n) { return { tab: (n + 1) + '위 ' + r.y + '년', P: yearP(M, ch, r.y) }; });
    } catch (e) { list = null; }
    list = (list || []).filter(function (x) { return x.P; });
    if (!list.length) return null;
    var fo = focusOf(M, ch, topic), uid = 'lnp-' + topic;
    var panels = list.map(function (x, n) { try { return yearPanel(M, ch, topic, x.P, fo, n, n === 0); } catch (e) { return ''; } });
    if (!panels[0]) return null;
    var CAP = { move: '왜 이 달일까? 타고난 사주와 그달 운이 만나는 자리', late: '말년의 10년 운이 타고난 사주와 만나는 자리', health: '왜 이 해에 몸을 챙겨야 할까? 타고난 사주와 그해 운이 만나는 자리' };
    var LEAD = {
      move: '위 순위에 오른 달에 들어오는 기운이 타고난 사주의 어느 자리와 손잡거나 부딪치는지 그림으로 보여 드려요. 움직이는 달은 나 자신(일주)이 가장 중요해서 굵게 표시했어요.',
      late: '50대 이후 10년 운마다 타고난 사주의 어느 자리와 손잡거나 부딪치는지 그림으로 보여 드려요. ' + (fo.noHour ? '태어난 시를 몰라 말년 자리 대신 나 자신(일주)을 굵게 표시했어요.' : '말년은 태어난 시 자리(시주)가 말년·자녀 자리라 굵게 표시했어요.'),
      health: '앞으로 10년 중 몸의 안정도가 가장 낮게 나온 해를 골라, 그해 기운이 타고난 사주의 어느 자리와 부딪치는지 보여 드려요. 몸은 나 자신(일주)이 가장 중요해서 굵게 표시했어요.'
    };
    return '<section class="dp-embed dp lnp nc-dark ln-card" id="' + uid + '"><div class="cap">' + esc(CAP[topic] || '왜 이 해일까? 타고난 사주와 그해 운이 만나는 자리') + '</div>'
      + '<p class="dp-lead2">' + esc(LEAD[topic] || ('위 순위에 오른 해에 들어오는 기운이 타고난 사주의 어느 자리와 손잡거나 부딪치는지 그림으로 보여 드려요. ' + T.unit + ' 운에서는 ' + jo(T.key, '이', '가') + ' 가장 중요해서 굵게 표시했어요.' + (fo.noJ ? ' 사주에 돈 글자가 드러나 있지 않아, 수입 기반(일터)을 돈 자리로 봐요.' : ''))) + '</p>'
      + '<div class="lnp-tabs" role="tablist">' + list.map(function (x, n) { return '<button type="button" role="tab" class="lnp-tab' + (n === 0 ? ' on' : '') + '" data-lnp="' + uid + ':' + n + '" aria-selected="' + (n === 0) + '">' + esc(x.tab) + '</button>'; }).join('') + '</div>'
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
      + '.lnp-list{display:grid;gap:8px}.lnp-it{border:1px solid rgba(213,185,127,.22);border-radius:12px;padding:10px 12px;background:rgba(255,255,255,.04)}.lnp-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}.lnp-dot{width:8px;height:8px;border-radius:50%;display:inline-block}.lnp-good .lnp-dot{background:#7FA2FF}.lnp-bad .lnp-dot{background:#FF8A6E}.lnp-who{font-size:.8rem;opacity:.75}'
      + '.lnp-tag{font-size:.74rem;font-weight:700;border-radius:999px;padding:1px 8px}.lnp-t-good{background:rgba(92,201,143,.18);color:#7fdca8}.lnp-t-bad{background:rgba(255,138,110,.18);color:#FF9F86}.lnp-t-mid{background:rgba(255,255,255,.1)}'
      + '.lnp-tx{line-height:1.7;font-size:.94rem}.lnp-j{opacity:.85}.lnp-rest{font-size:.82rem;opacity:.7;margin:8px 0 0}.lnp-basis{margin-top:10px;font-size:.82rem;opacity:.8}.lnp-basis summary{cursor:pointer}.lnp-basis div{margin:4px 0;line-height:1.5}';
    (document.head || document.documentElement).appendChild(st);
  }

  R.LuckMapPlain = { VERSION: VERSION, block: block, focusOf: focusOf, TXT: TXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.LuckMapPlain;
})(typeof window !== 'undefined' ? window : globalThis);
