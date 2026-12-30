/* 운명의 타임라인 서사 엔진 — 1단계(2026-11-08, 스위치 lifeNarrative 기본 꺼짐).
   계획: docs/LIFE_NARRATIVE_PLAN_2026-11-08.md
   · profile(M, ch, now): 사주당 한 번 계산하는 공통 분석. 억부·조후는 engine.js 통합 판단(ch.unified)을 그대로 쓰고(독립 평가 + 공통 결과),
     강약·통근·격국·십성 묶음·구조 패턴·조습·원국 합충·일지 십성·배우자 기운을 근거 문장이 붙은 태그로 만든다.
   · lifeStory(...): 실제 대운 시작 시각(startMs)으로 만 나이 구간을 잡고, 대운마다 끌어오는 십성·통합 역할·흐름 점수·일지/월지 충합으로
     시기 이야기를 만든다. 전체 모양은 실제 점수로 분류(늦게 피는 상승·앞이 강한 하강·중반 정점·V자 반전·굴곡·잔잔함·물결) — 고정 틀 없음.
     지나온 시기는 맞춰 보기 문형, 지금·앞으로는 준비 문형으로 나눈다.
   · compose(...): 장의 복합 규칙(조건 2개 이상)을 고르고 '핵심 성향 → 생활 → 갈등과 약점 → 운의 변화 → 조언'으로 엮는다.
     리포트 단위로 쓴 규칙·문장을 기록해 장 사이 중복 문장과 상충 규칙을 막는다. 맞는 규칙이 없으면 null(기존 DB 문안 그대로).
   · forChapter(c): reading-text.js 가 부른다. 스위치가 꺼져 있거나 시범 장이 아니면 null. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'life-narrative-20261108-1';
  var D = function () { return root.MantraLifeNarrativeData; };
  var YEAR = 365.2422 * 86400000;
  var GN = ['bi', 'sik', 'jae', 'gwan', 'in'], GK = ['비겁', '식상', '재성', '관성', '인성'];
  // 시범 장 → 렌즈
  var CHAPTERS = { timeline_self_20: 'life', timeline_self_03: 'life', timeline_self_02: 'life', timeline_wealth_02: 'wealth', timeline_love_04: 'love', timeline_career_07: 'career',
    // 3단계 1묶음(종합풀이 12장). '운이 바꾸는 것'은 data 의 CH_LUCK(장마다 고유 문장)으로 쓴다
    timeline_self_18: 'life', timeline_self_22: 'life', timeline_self_24: 'life', timeline_self_25: 'life', timeline_self_26: 'career', timeline_self_27: 'love', timeline_self_29: 'love',
    timeline_self_30: 'wealth', timeline_self_31: 'wealth', timeline_self_33: 'life', timeline_self_34: 'life', timeline_self_37: 'life',
    // 3단계 2묶음(재물운 심화 14장)
    timeline_wealth_01: 'wealth', timeline_wealth_03: 'wealth', timeline_wealth_04: 'wealth', timeline_wealth_05: 'wealth', timeline_wealth_06: 'wealth', timeline_wealth_07: 'wealth', timeline_wealth_08: 'wealth',
    timeline_wealth_09: 'wealth', timeline_wealth_10: 'wealth', timeline_wealth_11: 'wealth', timeline_wealth_12: 'wealth', timeline_wealth_13: 'wealth', timeline_wealth_14: 'wealth', timeline_wealth_15: 'wealth',
    // 3단계 3묶음(인연운 심화 14장)
    timeline_love_01: 'love', timeline_love_02: 'love', timeline_love_03: 'love', timeline_love_05: 'love', timeline_love_06: 'love', timeline_love_07: 'love', timeline_love_08: 'love',
    timeline_love_09: 'love', timeline_love_10: 'love', timeline_love_11: 'love', timeline_love_12: 'love', timeline_love_13: 'love', timeline_love_14: 'love', timeline_love_15: 'love',
    // 3단계 4묶음(커리어운 심화 14장)
    timeline_career_01: 'career', timeline_career_02: 'career', timeline_career_03: 'career', timeline_career_04: 'career', timeline_career_05: 'career', timeline_career_06: 'career', timeline_career_08: 'career',
    timeline_career_09: 'career', timeline_career_10: 'career', timeline_career_11: 'career', timeline_career_12: 'career', timeline_career_13: 'career', timeline_career_14: 'career', timeline_career_15: 'career' };
  var LENS_WORD = { life: '삶', wealth: '돈', love: '관계', career: '일' };
  var STAGE = { core: '핵심 성향', life: '실제 생활에서는', conflict: '갈등과 약점', luck: '운이 바꾸는 것', advice: '현실적인 조언', inner: '내면의 구조', twist: '양면성과 반전', combo: '함께 보는 조건', key: '내게 맞는 한 가지' };
  var norm = function (t) { return String(t || '').replace(/[\s.,!?·—'"‘’“”()]/g, ''); };
  var sentences = function (t) { return String(t || '').split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean); };
  var mod5 = function (x) { return ((x % 5) + 5) % 5; };
  // 조사: 마지막 한글 음절의 받침으로 고른다(괄호 속은 건너뜀)
  function josa(w, pair) { w = String(w); var c = null; for (var i = w.length - 1; i >= 0; i--) { var k = w.charCodeAt(i); if (k >= 0xAC00 && k <= 0xD7A3) { c = k; break; } if (w[i] === ')') { var o = w.lastIndexOf('(', i); if (o > 0) { i = o; continue; } } } var p = pair.split('/'), j = c == null ? 0 : (c - 0xAC00) % 28; return w + (j ? p[0] : p[1]); }

  // ───────── 공통 분석 ─────────
  // 태그: str:weak|mid|strong(+veryweak|verystrong) · root:none|weak|firm · g:<묶음>:heavy|some|light|none · dom:<묶음> · pat:<구조 패턴>
  //       gk:<격 묶음> + gk:seong|part|pa · u:<통합 판단 방식> · u:prim:<주 기준> · yong:<묶음> · yong:absent · cl:hot|cold|wet|dry|even
  //       rel:dm-clash|day-clash|hyeong|wonjin|day-hap|stem-hap · dj:<일지 십성 묶음> · spouse:heavy|none|mix · tg:pyeonjae:high|jeongjae:high · sex:M|F · age:senior|young
  var _profile = new WeakMap();
  function profile(M, ch, now) {
    var hit = _profile.get(ch); if (hit) return hit;
    var tags = {}, add = function (t, why) { if (!tags[t]) tags[t] = why; };
    var st = ch.strength, help = st.help, G = ch.weights.groups, tg = ch.weights.tgPct || {}, dEl = M.stemEl(ch.pillars.day.s);
    var pc = function (v) { return Math.round(v) + '%'; };
    // 2026-11-20: 엔진 강약 구간(st.zone)을 그대로 쓴다 — 경곗값을 따로 두면 엔진 구간이 바뀔 때 어긋난다
    var ZW = { 극약: 'weak', 태약: 'weak', 신약: 'weak', 중화: 'mid', 신강: 'strong', 태강: 'strong', 극왕: 'strong' }, zw = ZW[st.zone] || (help < 42 ? 'weak' : help > 58 ? 'strong' : 'mid');
    add('str:' + zw, '나를 돕는 힘 ' + pc(help) + '(' + st.zone + ')');
    if (st.zone === '극약' || st.zone === '태약') add('str:veryweak', '나를 돕는 힘 ' + pc(help)); if (st.zone === '태강' || st.zone === '극왕') add('str:verystrong', '나를 돕는 힘 ' + pc(help));
    var rs = 0; try { rs = M.analyzeNatalRoot(ch).natalRootScore; } catch (e) { }
    if (rs === 0) add('root:none', '일간의 뿌리(통근) 없음'); else if (rs < 30) add('root:weak', '일간의 뿌리(통근) ' + rs + '점'); else if (rs >= 60) add('root:firm', '일간의 뿌리(통근) ' + rs + '점');
    var dom = 0;
    G.forEach(function (v, i) {
      var n = GN[i], k = GK[i] + ' ' + pc(v); if (v > G[dom]) dom = i;
      if (v >= 30) add('g:' + n + ':heavy', k); if (v >= 10) add('g:' + n + ':some', k); if (v < 10) add('g:' + n + ':light', k); if (v < 3) add('g:' + n + ':none', k);
    });
    add('dom:' + GN[dom], '가장 큰 묶음 ' + GK[dom] + ' ' + pc(G[dom]));
    (root.MantraTenGodRoles && root.MantraTenGodRoles.agreePatterns ? root.MantraTenGodRoles.agreePatterns(root.Manse, ch) : (ch.patterns && ch.patterns.list || [])).forEach(function (p) { if (p.level !== '참고') add('pat:' + p.name,   /* 십성 작용 판정과 어긋나는 패턴은 뺀다(2026-11-18) */ p.name + ' — ' + p.basis); });
    try {
      var gc = M.gyeokCore(ch), GKEY = { 정관: 'gwan', 편관: 'gwan', 정재: 'jae', 편재: 'jae', 식신: 'sik', 상관: 'sik', 정인: 'in', 편인: 'in', wolgeop: 'bi' };
      add('gk:' + GKEY[gc.key], gc.kind); if (gc.status === 'seong' || gc.status === 'part' || gc.status === 'pa') add('gk:' + gc.status, gc.kind + ' ' + ({ seong: '성격', part: '부분 성격', pa: '파격' })[gc.status]);
    } catch (e) { }
    var u = ch.unified;
    if (u) {
      add('u:' + u.mode, '통합 판단 ' + u.headline); add('u:prim:' + u.primary, '주 기준 ' + u.primaryName);
      add('yong:' + GN[mod5(u.yong - dEl)], '용신 ' + M.EL_K[u.yong]); if ((ch.weights.pct[u.yong] || 0) < 5) add('yong:absent', '용신이 원국에 ' + pc(ch.weights.pct[u.yong] || 0));
    }
    var c = ch.climate, any = false;
    if (c.temp >= 0.6) { add('cl:hot', '원국 온도 +' + c.temp.toFixed(2)); any = true; }
    if (c.temp <= -0.6) { add('cl:cold', '원국 온도 ' + c.temp.toFixed(2)); any = true; }
    if (c.hum >= 0.8) { add('cl:wet', '원국 습도 +' + c.hum.toFixed(2)); any = true; }
    if (c.hum <= -0.8) { add('cl:dry', '원국 습도 ' + c.hum.toFixed(2)); any = true; }
    if (!any) add('cl:even', '온도·습도 고름');
    (ch.relations || []).forEach(function (r) {
      var m = r.members || [], day = m.indexOf('day') >= 0, mon = m.indexOf('month') >= 0, nm = r.name || r.type;
      if (r.kind === 'branch') {
        if (r.type === '충' && day && mon) add('rel:dm-clash', '일지·월지 ' + nm);
        if (r.type === '충' && day) add('rel:day-clash', '일지 ' + nm);
        if (r.type === '형' && (day || mon)) add('rel:hyeong', nm);
        if ((r.type === '원진' || r.type === '귀문관') && day) add('rel:wonjin', '일지 ' + nm);
        if (/합/.test(r.type) && day) add('rel:day-hap', '일지 ' + nm);
      } else if (r.type === '천간합' && day) add('rel:stem-hap', '일간 ' + nm);
    });
    var djg = mod5(M.stemEl(M.mainHidden(ch.pillars.day.b)) - dEl); add('dj:' + GN[djg], '일지 ' + M.BR[ch.pillars.day.b] + '(' + GK[djg] + ')');
    var F = ch.gender === 'F', sg = F ? 3 : 2, a = F ? '정관' : '정재', b = F ? '편관' : '편재';
    if (G[sg] >= 25) add('spouse:heavy', (F ? '관성' : '재성') + ' ' + pc(G[sg])); if (G[sg] < 3) add('spouse:none', (F ? '관성' : '재성') + ' ' + pc(G[sg]));
    // 화면 숫자는 묶음 값(G) 안에서 나눈 값으로 — 세부 성향 % 를 다른 장(타고난 강점·돈 버는 방식)과 같은 기준으로 보이게(2026-12-06). 조건 판정은 원값 그대로
    var mixK = (tg[a] || 0) + (tg[b] || 0) > 0 ? (G[sg] || 0) / ((tg[a] || 0) + (tg[b] || 0)) : 1;
    if ((tg[a] || 0) >= 8 && (tg[b] || 0) >= 8) add('spouse:mix', a + ' ' + pc((tg[a] || 0) * mixK) + ' · ' + b + ' ' + pc((tg[b] || 0) * mixK));
    if ((tg['편재'] || 0) >= 15) add('tg:pyeonjae:high', '편재 ' + pc(tg['편재'])); if ((tg['정재'] || 0) >= 15) add('tg:jeongjae:high', '정재 ' + pc(tg['정재']));
    add('sex:' + (F ? 'F' : 'M'), F ? '여성' : '남성');
    // 나이: 은퇴 이후(만 65세 이상)·학생 시기(만 20세 미만)는 같은 사주라도 일의 장면이 다르다(커리어 장의 이직·이력서 문장을 막는다)
    var age = ((now || Date.now()) - ch.utc) / YEAR; if (age >= 65) add('age:senior', '현재 만 ' + Math.floor(age) + '세'); if (age < 20) add('age:young', '현재 만 ' + Math.floor(age) + '세');
    var res = { version: VERSION, tags: tags, has: function (t) { return Object.prototype.hasOwnProperty.call(tags, t); }, dEl: dEl };
    _profile.set(ch, res); return res;
  }

  // 연도 목록을 두 문장으로: '해는 2027·2034·2035년이에요. 자세히는 2027년(배우자 자리와 합), 2034·2035년(배우자 기운이 들어옴)이에요.'(2026-11-24, 한 문장이 90자를 넘지 않게)
  function yearList(lead, list) {
    var ys = list.map(function (x) { return x.y; }), groups = [];
    list.forEach(function (x) { var g = groups.filter(function (q) { return q.why === x.why; })[0]; if (g) g.ys.push(x.y); else groups.push({ why: x.why, ys: [x.y] }); });
    var first = lead + ys.join('·') + '년이에요.';
    var END = [[/쉬움$/, '쉽고', '쉬워요'], [/들어옴$/, '들어오고', '들어와요'], [/생김$/, '생기고', '생겨요'], [/가까워짐$/, '가까워지고', '가까워져요']];   // 2026-12-19 '2026년(일터가 흔들리기 쉬움)' 표기 대신 문장으로 말한다
    var say = function (w, last) { for (var i = 0; i < END.length; i++) if (END[i][0].test(w)) return w.replace(END[i][0], END[i][last ? 2 : 1]); return w + (last ? '이에요' : ','); };
    return first + ' ' + groups.map(function (g, i) { return (list.length > 1 ? g.ys.join('·') + '년에는 ' : '이때 ') + say(g.why, i === groups.length - 1); }).join(', ') + '.';
  }
  // ───────── 대운 서사 ─────────
  function pullOf(M, ch, p) {
    var dEl = M.stemEl(ch.pillars.day.s), g = [0, 0, 0, 0, 0];
    if (M.groupPull) g = M.groupPull(dEl, p).slice();   // 공통 엔진 산식(2026-11-20, 만세력과 같은 함수)
    else { g[mod5(M.stemEl(p.s) - dEl)] += 0.4; M.HIDDEN[p.b].forEach(function (h) { g[mod5(M.stemEl(h[0]) - dEl)] += 0.6 * h[1] / 30; }); }
    var top = 0; g.forEach(function (v, i) { if (v > g[top]) top = i; }); return { g: g, top: top };
  }
  var toneOf = function (fit) { return fit >= 18 ? 'good' : fit > -12 ? 'mixed' : 'hard'; };
  function periods(M, ch, now) {
    var list = ch.daeun.list, out = [];
    list.forEach(function (x, i) {
      var next = list[i + 1], start = x.startMs, end = next ? next.startMs : start + 10 * YEAR;
      var a0 = (start - ch.utc) / YEAR, a1 = (end - ch.utc) / YEAR; if (a0 > 85) return;
      var ev = x.ev || {}, fit = typeof ev.fitScore === 'number' ? ev.fitScore : 0, pull = pullOf(M, ch, x), rels = [];
      try { rels = M.luckRelations(ch, x).rels; } catch (e) { }
      var ev2 = { dayClash: rels.some(function (r) { return r.type === '충' && r.members.indexOf('day') >= 0; }), monthClash: rels.some(function (r) { return r.type === '충' && r.members.indexOf('month') >= 0; }), dayHap: rels.some(function (r) { return /합/.test(r.type) && r.kind === 'branch' && r.members.indexOf('day') >= 0; }) };
      var el = mod5(M.stemEl(ch.pillars.day.s) + pull.top);
      out.push({ female: ch.gender === 'F', i: i, gz: M.gzNameK(x), start: start, end: end, age0: a0, age1: a1, year0: new Date(start).getUTCFullYear(), fit: fit, tone: toneOf(fit), group: pull.top, role: ch.unified ? ch.unified.roles[el] : '', events: ev2, tense: end <= now ? 'past' : start <= now ? 'current' : 'future' });
    });
    return out;
  }
  // 전체 모양: 실제 흐름 점수로 분류. 한 가지 모양이 과반이 되지 않는지는 tests/life-narrative-sim.cjs 가 확인한다.
  function arcOf(ps) {
    var v = ps.filter(function (p) { return p.age0 < 80; }).map(function (p) { return p.fit; });
    if (v.length < 3) return 'flat';
    var max = Math.max.apply(null, v), min = Math.min.apply(null, v), range = max - min;
    if (range < 30) return 'flat';
    var turns = 0, dir = 0; for (var i = 1; i < v.length; i++) { var d = v[i] - v[i - 1]; if (Math.abs(d) < 12) continue; var s = d > 0 ? 1 : -1; if (dir && s !== dir) turns++; dir = s; }
    var third = Math.max(1, Math.floor(v.length / 3)), mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
    var head = mean(v.slice(0, third)), tail = mean(v.slice(-third)), pi = v.indexOf(max), ti = v.indexOf(min), mid = function (k) { return k > 0 && k < v.length - 1; };
    if (turns >= 3) return 'wave';
    if (mid(pi) && max - head >= 18 && max - tail >= 18) return 'peak';
    if (mid(ti) && head - min >= 18 && tail - min >= 18) return 'valley';
    if (tail - head >= 15) return 'rise';
    if (head - tail >= 15) return 'fall';
    return 'swing';
  }
  // 끝 나이는 다음 대운 시작 전 해까지로 적는다(타임라인의 '33~42세'와 같은 방식, 다음 구간과 겹쳐 보이지 않게)
  var ageTxt = function (p) { var a0 = Math.max(0, Math.round(p.age0)); return '만 ' + a0 + '~' + Math.max(a0 + 1, Math.round(p.age1)) + '세'; };
  function transition(prev, p) {
    if (!prev) return '';
    var d = p.fit - prev.fit;
    if (prev.fit >= 0 && p.fit < -12) return '앞 10년에 잘 풀리던 일이 한 번 주춤해요.';
    if (prev.fit < -12 && p.fit >= 0) return '앞 10년에 막혀 있던 일이 풀리기 시작해요.';
    if (d >= 20 && p.tone !== 'hard') return '앞 10년보다 확실히 숨통이 트여요.';
    if (d <= -20 && p.tone !== 'good') return '앞 10년보다 확실히 무거워져요.';
    return '';
  }
  function periodText(D0, st, lens, p, prev) {
    var youth = p.age0 < 16 && p.tense === 'past', Y = D0.YOUTH;
    var outs = youth ? Y.out[p.tone] : D0.OUT[lens][p.tone][p.tense === 'past' ? 'past' : 'future'], key = (youth ? 'youth' : lens) + p.tone + (p.tense === 'past' ? 'p' : 'f');
    var k = st.variant[key] || 0; st.variant[key] = k + 1;
    var parts = [];
    var tr = transition(prev, p); if (tr) parts.push(tr);
    if (youth) parts.push(Y.env[p.group]);
    else if (prev && prev.group === p.group) { var ck = 'cont' + lens, cv = st.variant[ck] || 0; st.variant[ck] = cv + 1; parts.push(D0.CONT[lens][cv % D0.CONT[lens].length]); }
    else parts.push(D0.ENV[lens][p.group]);
    parts.push(outs[k % outs.length]);
    var ev = p.events, E = youth ? Y.event : { dayClash: D0.EVENT.dayClash[lens], dayHap: D0.EVENT.dayHap[lens], monthClash: D0.EVENT.monthClash[lens] };
    if (lens === 'love' && p.group === (p.female ? 3 : 2)) parts.push(p.tense === 'past' ? '결혼 인연이 들어오기 쉬웠던 시기예요. 진지하게 만난 사람이 이때 있었을 수 있어요.' : '결혼 인연이 들어오기 쉬운 시기예요. 만남이 진지해지거나 결혼 이야기가 나오기 쉬워요.');
    var evs = [];
    if (ev.dayClash) evs.push(E.dayClash); else if (ev.dayHap) evs.push(E.dayHap); if (ev.monthClash) evs.push(E.monthClash);
    // 지나온 대운의 사건 신호는 과거형으로 바꿔 맞춰 보기 문형을 지킨다
    if (p.tense === 'past' && !youth) evs = evs.map(function (t) { return t.replace(/겹쳐요/g, '겹쳤어요').replace(/있어요/g, '있었어요').replace(/쉬워요\./g, '쉬웠어요.'); });
    // 2026-12-06 지나온 10년의 환경·이어짐 문장도 과거형으로(지난 22~32세를 '굴리는 시기예요'처럼 지금 일로 말하지 않게)
    if (p.tense === 'past') parts = parts.map(function (t) { return sentences(t).map(function (x) { return /(?:을 수 있어요|을 가능성이 커요|을지도 몰라요|을 거예요|지 않나요\?)\.?$|었어요\.$|았어요\.$|였어요\.$/.test(x) ? x : pastOne(x); }).join(' '); });
    return parts.concat(evs).join(' ');
  }
  function shared(M, ch, now, kind, scope) { var RF = root.ReportV2 && root.ReportV2.ReadingFeature; var r = RF && RF.rank ? RF.rank(M, ch, now, kind, scope) : null; return r && r.length ? r : null; }
  // 2026-12-06 해·달 순위 값의 등급(good·ok·care): 그래프 칸·순위 표시와 같은 함수(ReadingText.gradeOf). 없으면 그래프 기본 구간(65·45)
  function gradeK(kind, v) { var RT = R.ReadingText; if (RT && RT.gradeOf) { try { return RT.gradeOf(kind, v).k; } catch (e) { } } return v >= 65 ? 'good' : v >= 45 ? 'ok' : 'care'; }
  function rankPos(sh, y) { if (!sh) return -1; for (var k = 0; k < sh.length; k++) if (sh[k].y === y) return k; return -1; }
  var _sd = new WeakMap();
  function sdOf(ch, now) { var s = _sd.get(ch); if (!s && R.SajuData) { try { s = R.SajuData.build(ch, { now: now }); _sd.set(ch, s); } catch (e) { s = null; } } return s || null; }
  function seunLine(M, ch, now, lens) {
    var Y = new Date(now).getUTCFullYear(), list; try { list = M.seunRange(ch, Y, Y + 4); } catch (e) { return ''; }
    if (!list || !list.length) return '';
    var want = lens === 'wealth' ? [2, 1] : lens === 'career' ? [3, 1] : lens === 'love' ? (ch.gender === 'F' ? [3, 4] : [2, 4]) : null;
    var scored = list.map(function (x) { var pu = pullOf(M, ch, x), s = x.ev.fitScore + (want ? (pu.top === want[0] ? 30 : pu.top === want[1] ? 14 : 0) : 0); return { y: x.year, gz: M.gzNameK(x), s: s, fit: x.ev.fitScore, clash: (x.ev.triggers || []).some(function (t) { return /충/.test(t); }) }; });
    var best = scored.slice().sort(function (a, b) { return b.s - a.s; })[0], worst = null;
    var sh = want ? shared(M, ch, now, lens, 'year') : null, gkind = lens;
    // 2026-12-06 인생(삶) 장은 그래프 '앞으로 10년, 해마다'와 같은 점수(ReadingText.yearScores)로 고른다
    if (!sh && lens === 'life') { try { var RT = R.ReadingText, sd = RT && RT.yearScores ? sdOf(ch, now) : null; if (sd) { var ly = RT.yearScores(sd, 'life').map(function (r) { return { y: r.y, v: r.n }; }).sort(function (a, b) { return b.v - a.v || a.y - b.y; }); if (ly.length) { sh = ly; gkind = 'life'; } } } catch (e) { } }
    var gz = function (y) { var f = scored.filter(function (x) { return x.y === y; })[0]; return f || {}; };
    if (sh) {
      // 좋은 해·무거운 해 모두 같은 순위 값과 같은 등급으로: 최고점(5년 안)과 '조심' 등급 가운데 가장 낮은 해(상위 4위 밖)
      var in5 = sh.filter(function (r) { return r.y >= Y && r.y < Y + 5; }), b5 = in5[0];
      if (b5) best = { y: b5.y, v: b5.v };
      var w5 = in5.slice().reverse().filter(function (r) { return rankPos(sh, r.y) >= 4 && gradeK(gkind, r.v) === 'care' && (!b5 || r.y !== b5.y); })[0];
      if (w5) worst = { y: w5.y, clash: gz(w5.y).clash, heavy: true };
    } else { var wf = scored.slice().sort(function (a, b) { return a.fit - b.fit; })[0]; if (wf && wf.fit < -12) worst = { y: wf.y, clash: wf.clash, heavy: true }; }
    // 2026-12-05 간지 이름은 본문에서 빼고, 같은 순위 값의 등급이 '조심'이면 '가장 실리는'이 아니라 '그나마 나은'으로 말한다(그래프와 같은 값)
    var area = lens === 'life' ? '삶 전반에' : LENS_WORD[lens] + ' 쪽으로', low5 = Number.isFinite(best.v) && gradeK(gkind, best.v) === 'care';
    var out = low5 ? '앞으로 5년은 ' + LENS_WORD[lens] + ' 쪽으로 쉽게 풀리는 해가 많지 않아요. ' + {life:'그래도 ',wealth:'그래도 돈은 ',career:'그래도 일은 ',love:'그래도 인연은 '}[lens] + best.y + '년에 그나마 덜 막혀요.' : '앞으로 5년 중 ' + area + ' 가장 잘 풀리는 해는 ' + best.y + '년이에요.';
    // 2026-12-07 사용자 '세세하게 전수 검토': 12월에 '가장 실리는 해는 2026년'처럼 끝나 가는 해만 말하지 않게, 올해는 '올해(… 입춘까지)'로 남은 기간을 밝힌다(세운은 입춘에 바뀜)
    if (best.y === Y) out = out.replace(best.y + '년이에요', '올해(' + Y + '년 운, ' + (Y + 1) + '년 2월 초 입춘까지)예요').replace(best.y + '년이', '올해(' + Y + '년 운, ' + (Y + 1) + '년 2월 초 입춘까지)가');
    if (worst && worst.y !== best.y) out += ' ' + worst.y + '년은 ' + (sh && lens !== 'life' ? LENS_WORD[lens] + ' 쪽으로 가장 안 풀리는 해라' : '일이 잘 안 풀리는 해라') + (worst.clash ? ' 갑작스러운 변화까지 겹치기 쉬우니' : '') + ' 큰 결정은 피하세요.';
    return out;
  }
  // 장 하나에 넣는 '운이 바꾸는 것' 단계: 지금 대운 + 다음 대운(+지난 대운 한 줄) + 앞으로 5년 세운
  // 운 단계: 시점 문장(렌즈별로 다름)은 중복 제거에서 빼고 본문만 중복 제거한다
  var LENS_EYE = { life: '삶 전체로 보면', wealth: '돈의 흐름으로 보면', love: '관계의 눈으로 보면', career: '일의 흐름으로 보면' };
  // 장마다 고유한 '운이 바꾸는 것'(data CH_LUCK): 지금·다음 대운 + (말년 장) 50세 이후 대운 + (시기 장) 5년 세운 + (배우자 장) 배우자 기운이 오는 때
  var COND_W = { good: '잘 풀리는', mixed: '좋은 일과 힘든 일이 섞인', hard: '버거운' };
  var CROSS_YEARS = 1.5;
  function crossing(cur, next, now) { return !!(cur && next && cur.end - now < CROSS_YEARS * YEAR); }
  function crossLead(cur, next) { return '지금은 ' + cur.gz + ' 대운이 저물고 ' + next.gz + ' 대운으로 넘어가는 교운기예요(' + next.year0 + '년 무렵 바뀌어요). 끝나 가는 10년보다 새로 들어오는 ' + next.gz + ' 대운을 기준으로 보는 게 맞아요.'; }
  var CROSS_TIP = '10년 운이 바뀌는 앞뒤 1~2년은 일도 생활도 흔들리기 쉬워요. 큰 결정은 조금 자리 잡힌 뒤에 내리세요.';
  // ───────── 시기표 카드(2026-11-23) ─────────
  // "몇 살~몇 살(연도)에는 이렇다"를 한눈에: 지나온 10년 · 지금 · 다음 10년 · 그다음. 나이·연도·흐름(tone)은 periods()의 엔진 값만 쓰고,
  // 문장은 장마다 고유한 CH_LUCK 문장(지금 운 단계와 같은 출처)을 시기별로 나눠 쓴다. reading-text.js 가 카드로 그리고, 카드가 다룬 운 문단은 본문에서 뺀다.
  function cardItem(p, label, text) { return { tense: p.tense, label: label, age: ageTxt(p), years: p.year0 + '~' + new Date(p.end).getUTCFullYear() + '년', gz: p.gz, tone: p.tone, text: text }; }
  function pastFirst(t) { return pastOne(sentences(t)[0] || ''); }
  // 같은 성격의 10년이 이어질 때: 장마다 다른 그 장의 문장을 '한 번 더 이어져요'로 바꿔 쓴다(장마다 같은 머리말이 반복되지 않게)
  function contFirst(t, salt) { var f = sentences(t)[0] || ''; var o = f.replace(/시기예요\.$/, '시기가 10년 더 이어져요.').replace(/10년이에요\.$/, '때가 10년 더 이어져요.').replace(/때예요\.$/, '때가 10년 더 이어져요.'); if (o === f) o = f.replace(/(10년이|시기가|때가) 바탕이에요\.$/, '$1 앞으로도 바탕이 돼요.').replace(/바탕이에요\.$/, '바탕이 10년 더 이어져요.').replace(/바탕에 깔려 있(?:었)?어요\.$/, '바탕에 그대로 깔려요.').replace(/구간이에요\.$/, '때가 10년 더 이어져요.');
    // 2026-12-05 바꿔 쓸 꼴이 없으면 앞 칸 문장을 되풀이하지 않고 한 줄로만
    // 2026-12-06 같은 사람 리포트 여러 장에 같은 한 줄이 나오지 않게 장마다 돌려 쓴다
    var CONT = ['앞 10년과 분위기가 비슷해요.', '앞 10년에 하던 대로 이어 가면 되는 때예요.', '앞 10년과 크게 달라지지 않아요. 그때 다진 것을 이어 가기 좋아요.', '앞 10년과 비슷하게 흘러가요.'];
    return o !== f ? o : CONT[rotIdx(salt) % CONT.length]; }
  // 2026-12-19 '…시기예요' 다음 칸에 '…시기가 10년 더 이어져요'로 같은 문장이 되풀이돼 읽기 지루했다 → '결혼 이야기로 보면 앞 10년과 비슷해요.'(장마다 다른 eye). 조언 문장까지 다시 쓰면 같은 말이 되풀이돼 한 줄로만
  function contSame(t, salt, eye, rest) { if (!eye || !/보면$/.test(eye)) return contFirst(t, salt); return eye + ' 앞 10년의 흐름이 그대로 이어져요.' + (rest ? ' ' + rest : ''); }
  function rotIdx(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function pastAll(t) { return sentences(t).map(pastOne).join(' '); }
  function pastOne(f) {
    return f.replace(/(주춤|시작)해요\.$/, '$1했어요.').replace(/시기예요\.$/, '시기였어요.').replace(/때예요\.$/, '때였어요.').replace(/쉬워요\.$/, '쉬웠어요.').replace(/있어요\.$/, '있었어요.').replace(/늘어나요\.$/, '늘어났어요.').replace(/늘어요\.$/, '늘었어요.').replace(/와요\.$/, '왔어요.').replace(/모아요\.$/, '모았어요.').replace(/여요\.$/, '였어요.').replace(/져요\.$/, '졌어요.').replace(/커져요\.$/, '커졌어요.').replace(/돼요\.$/, '됐어요.').replace(/이에요\.$/, '이었어요.').replace(/([가-힣])예요\.$/, '$1였어요.');
  }
  function luckSpec(M, ch, now, chapterId) {
    var D0 = D(); if (!D0) return null;
    var ss = D0.CH_LUCK_SENIOR && D0.CH_LUCK_SENIOR[chapterId]; if (ss && profile(M, ch, now).has('age:senior')) return Object.assign({ senior: true }, ss);
    var ys = D0.CH_LUCK_YOUNG && D0.CH_LUCK_YOUNG[chapterId]; if (ys && profile(M, ch, now).has('age:young')) return Object.assign({ young: true }, ys);
    return D0.CH_LUCK && D0.CH_LUCK[chapterId] || null;
  }
  function periodCard(M, ch, now, chapterId) {
    var spec = luckSpec(M, ch, now, chapterId), ps = periods(M, ch, now), ci = ps.findIndex(function (p) { return p.tense === 'current'; }), items = [];
    if (!spec || !spec.g) {
      // 장 고유 문장(CH_LUCK)이 없는 장: luckStage0 와 같은 주제별 대운 문장(periodText)을 앞 두 문장만 쓴다. 문형 돌림 순번은 따로 둬 본문 문장이 바뀌지 않게 한다
      var lens = CHAPTERS[chapterId], D0 = D(); if (!lens || chapterId === 'timeline_self_20' || ci < 0 || !D0 || !D0.OUT || !D0.OUT[lens]) return null;
      var tmp = { variant: {} }, TR = /^앞 10년(?:에 잘 풀리던|에 막혀 있던|보다 확실히)/, two = function (p, prev) { return sentences(periodText(D0, tmp, lens, p, prev)).filter(function (x) { return !TR.test(x); }).slice(0, 2).join(' '); };
      var c0 = ps[ci], p0 = ps[ci - 1], q1 = ps[ci + 1], q2 = ps[ci + 2], cx = crossing(c0, q1, now);
      if (p0 && p0.age0 >= 16) items.push(cardItem(p0, '지나온 10년', pastAll(two(p0, ps[ci - 2]))));   // 어린 시절 구간은 주제별 문장이 없어(공통 YOUTH) 여러 장에 같은 문장이 되므로 뺀다
      items.push(cardItem(c0, cx ? '지금 · 곧 끝나요' : '지금', two(c0, p0)));
      if (q1 && q1.age0 < 85) items.push(cardItem(q1, cx ? '곧 들어와요' : '다음 10년', two(q1, c0)));
      if (q2 && q2.age0 < 85) items.push(cardItem(q2, '그다음 10년', two(q2, q1)));
      return items.length >= 2 ? { items: items, cross: cx ? CROSS_TIP : '' } : null;
    }
    var g = spec.g;
    if (spec.late) {
      ps.filter(function (p) { return p.age0 >= 50 && p.age0 < 85; }).slice(0, 3).forEach(function (p, k, a) {
        var same = k > 0 && a[k - 1].group === p.group;
        items.push(cardItem(p, p.tense === 'past' ? '지나온 시기' : p.tense === 'current' ? '지금' : '앞으로', same ? '앞 시기와 비슷하게 흘러가요. 그때 만든 생활 습관이 그대로 굳어지기 쉬워요.' : p.tense === 'past' ? pastFirst(g[p.group]) : g[p.group]));
      });
      return items.length >= 2 ? { items: items, cross: '' } : null;
    }
    if (ci < 0) return null;
    var cur = ps[ci], prev = ps[ci - 1], n1 = ps[ci + 1], n2 = ps[ci + 2], cross = crossing(cur, n1, now), adultOnly = function (p) { return !(spec.young && p.age0 >= 20); };
    // 자녀·결혼 장은 스무 살 안팎의 지나온 칸을 뺀다(그 나이에 '자녀를 돌봤다' 같은 단정이 어색해서)
    var ADULT_CH = { timeline_self_34: 1, timeline_self_29: 1, timeline_love_07: 1, timeline_love_08: 1, timeline_love_09: 1, timeline_love_11: 1 };
    // 같은 성격의 10년이 세 번째로 나오면 장 문장을 또 쓰지 않는다(2026-12-04: '독립심이 강점으로 빛나지만…'이 지나온·지금·다음 칸에 연달아 나왔다)
    var shown = {}, MORE = ['이 10년도 비슷하게 흘러가요. 늘 하던 것 가운데 바꿀 것 하나만 골라 보세요.', '또 비슷한 10년이에요. 익숙해서 편하지만, 그만큼 대충 넘기기 쉬워요.', '비슷한 10년이 세 번째예요. 이제 안 맞는 습관 하나는 버려도 돼요.', '앞에서 하던 대로 쭉 이어지는 10년이에요. 잘되던 건 계속하고, 버릇처럼 하던 건 한 번 돌아보세요.', '이 10년도 익숙한 모습 그대로예요. 하던 걸 조금 더 크게 해 봐도 좋아요.', '앞에서 겪은 일이 이 10년에도 비슷하게 와요. 그때 아쉬웠던 것 하나를 이번에 고쳐 보세요.', '크게 달라지지 않는 10년이에요. 그동안 쌓은 걸 정리해 두기 좋아요.', '분위기가 바뀌지 않고 이어지는 10년이에요. 새로 벌이지 말고 하던 걸 더 잘하면 돼요.'], rot = (function () { var m = String(chapterId || '').match(/(\d+)$/); return m ? +m[1] : rotIdx(chapterId); })();
    var say = function (p, before, first) { var k = shown[p.group] || 0; shown[p.group] = k + 1; if (k >= 2) return MORE[(k - 2 + rot) % MORE.length]; if (k === 1 && before && before.group === p.group) return contSame(g[p.group], chapterId, spec.eye, before.tense === 'past' ? sentences(g[p.group]).slice(1).join(' ') : '');   // 지나온 칸은 첫 문장만 보여 주므로, 아직 안 나온 조언 문장을 이어 붙인다
      return first ? first(g[p.group]) : g[p.group]; };
    if (prev && prev.age1 >= 20 && !spec.young && !(ADULT_CH[chapterId] && prev.age0 < 25)) items.push(cardItem(prev, '지나온 10년', say(prev, null, pastFirst)));
    items.push(cardItem(cur, cross ? '지금 · 곧 끝나요' : '지금', say(cur, items.length ? prev : null)));
    if (n1 && n1.age0 < 85 && adultOnly(n1)) items.push(cardItem(n1, cross ? '곧 들어와요' : '다음 10년', say(n1, cur)));
    if (n2 && n2.age0 < 85 && n1 && adultOnly(n2) && !spec.months) items.push(cardItem(n2, '그다음 10년', say(n2, n1)));
    items.forEach(function (x) { x.text = String(x.text || '').trim(); });
    return items.length >= 2 ? { items: items, cross: cross ? CROSS_TIP : '' } : null;
  }
  function chapterLuck(M, ch, now, spec, st) {
    var ps = periods(M, ch, now), ci = ps.findIndex(function (p) { return p.tense === 'current'; }), out = [];
    var eye = spec.eye, g = spec.g, line = function (p) { return dedupe(st, g[p.group]); };
    if (spec.late) {
      var late = ps.filter(function (p) { return p.age0 >= 50 && p.age0 < 85; }).slice(0, 3);
      late.forEach(function (p, k) { var sameAsPrev = k > 0 && late[k - 1].group === p.group; out.push(josa(ageTxt(p) + '(' + p.gz + ' 대운, ' + p.year0 + '년~)', '은/는') + ' ' + (p.tense === 'past' ? '이미 지나온 시기로, ' + COND_W[p.tone] + ' 때였어요.' : p.tense === 'current' ? '지금 지나는 시기로, ' + COND_W[p.tone] + ' 때예요.' : COND_W[p.tone] + ' 때예요.') + ' ' + (sameAsPrev ? (k === 1 || late[0].group !== p.group ? '앞 시기와 분위기가 비슷해서, 그때 들인 생활 습관이 그대로 굳어지기 쉬워요.' : '나이 들어서도 비슷한 분위기가 계속돼요. 그래서 50대에 들인 습관이 남은 인생의 모습을 거의 정해요.') : line(p))); });
      if (!late.length) out.push('말년에 해당하는 대운 정보가 충분하지 않아요.');
      return out.join('\n\n');
    }
    if (ci < 0) return '';
    var cur = ps[ci], next = ps[ci + 1];
    if (crossing(cur, next, now)) { out.push([dedupe(st, crossLead(cur, next)), '곧 들어올 ' + ageTxt(next) + ' ' + next.gz + ' 대운을 ' + eye + ', 기운이 ' + COND_W[next.tone] + ' 쪽이에요. ' + line(next)].filter(Boolean).join(' ')); var ct = dedupe(st, CROSS_TIP); if (ct) out.push(ct); var nn = ps[ci + 2]; if (nn && !spec.months && !(spec.young && nn.age0 >= 20)) out.push(nn.year0 + '년 무렵(' + ageTxt(nn) + ')부터는 ' + (nn.tone === next.tone ? '흐름이 계속 ' + COND_W[nn.tone] + ' 쪽이' : '흐름이 ' + COND_W[nn.tone] + ' 쪽으로 바뀌') + (nn.group !== next.group ? '고, ' + g[nn.group] : '지만, ' + eye + ' 같은 숙제가 이어져요.')); next = null; }
    else out.push('지금 지나는 ' + ageTxt(cur) + ' 구간(' + cur.gz + ' 대운)을 ' + eye + ', 기운이 ' + COND_W[cur.tone] + ' 때예요. ' + line(cur));
    // 다음 대운 문장은 그 장의 고유 문장과 한 문장으로 묶는다(시점만 같은 문장이 여러 장에서 반복되지 않게)
    if (next && !spec.months && !(spec.young && next.age0 >= 20)) out.push(next.year0 + '년 무렵(' + ageTxt(next) + ')부터는 ' + (next.tone === cur.tone ? '흐름이 계속 ' + COND_W[next.tone] + ' 쪽이' : '흐름이 ' + COND_W[next.tone] + ' 쪽으로 바뀌') + (next.group !== cur.group ? '고, ' + g[next.group] : '지만, ' + eye + ' 지금과 같은 숙제가 이어져요.'));
    // 재물 시기 장 세 개는 시간 단위가 서로 다르다: bigYears(앞으로 10년의 해) · decades(남은 대운) · months(가까운 12개월)
    var wBonus = function (top) { return top === 2 ? 30 : top === 1 ? 14 : 0; }, cBonus = function (top) { return top === 3 ? 30 : top === 1 ? 14 : 0; };
    if (spec.bigYears) {
      try {
        var car = spec.bigYears === 'career', yb = car ? cBonus : wBonus;
        var Yb = new Date(now).getUTCFullYear(), yl = M.seunRange(ch, Yb, Yb + 9).map(function (x) { var pu = pullOf(M, ch, x); return { y: x.year, gz: M.gzNameK(x), s: x.ev.fitScore + yb(pu.top), fit: x.ev.fitScore, money: car ? pu.top === 3 || pu.top === 1 : pu.top === 2 || pu.top === 1 }; });
        // 흐름이 무거운 해(-12 이하, '움직일 때' 장의 기다릴 해 기준)는 기회의 해로 꼽지 않는다(장 사이 엇갈림 방지)
        var big = yl.filter(function (x) { return x.money && x.s > 10 && x.fit > -12; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).sort(function (a, b) { return a.y - b.y; });
        // 2026-12-06 순위 상위 세 해 가운데 그래프 등급이 '조심'인 해는 기회의 해로 꼽지 않는다(그래프 등급과 같은 함수)
        var yk = car ? 'career' : 'wealth', shY = shared(M, ch, now, yk, 'year'); if (shY) big = shY.slice(0, 3).filter(function (r) { return gradeK(yk, r.v) !== 'care'; }).map(function (r) { var f0 = yl.filter(function (x) { return x.y === r.y; })[0]; return { y: r.y, gz: r.gz, fit: f0 ? f0.fit : 0 }; }).sort(function (a, b) { return a.y - b.y; });
        if (car && spec.senior) out.push(big.length ? josa('일 흐름 순위로 보면 앞으로 10년 중 새 역할을 맡거나 활동을 넓히기 좋은 해는 ' + big.map(function (x) { return x.y + '년'; }).join(' · '), '이에요/예요') + '. 이 해에 맞춰 배움이나 모임 자리를 미리 알아 두세요.' : '앞으로 10년 안에는 활동이 크게 달라지는 해가 눈에 띄지 않아요. 해마다 한 가지씩 꾸준히 이어 가는 쪽이 맞아요.');
        else if (car) out.push(big.length ? josa('일 흐름 순위로 보면 앞으로 10년 중 일에서 한 단계 올라설 기회가 커지는 해는 ' + big.map(function (x) { return x.y + '년'; }).join(' · '), '이에요/예요') + '. 이 해에 맞춰 자격·이력·포트폴리오를 미리 준비해 두세요.' : '앞으로 10년 안에는 일이 크게 바뀌는 해가 눈에 띄지 않아요. 한 번에 뛰어오르기보다 해마다 한 칸씩 쌓는 게 맞아요.');
        else if (shY && big.length) out.push('위 순위의 ' + (big.length === 3 ? '세 해' : big.length === 2 ? '두 해' : '1위 해') + '(' + big.map(function (x) { return x.y; }).join('·') + '년)에는 거래와 계약을 미루지 마세요. 큰돈이 움직일 문이 열리는 때예요.');
        else out.push(big.length ? josa('앞으로 10년 중 큰돈과 만날 기회가 커지는 해는 ' + big.map(function (x) { return x.y + '년'; }).join(' · '), '이에요/예요') + '. 이 해에는 거래와 계약을 미루지 마세요.' : '앞으로 10년 안에는 돈의 기운이 크게 몰리는 해가 뚜렷하지 않아요. 한 방을 기다리다간 10년이 그냥 가요. 꾸준히 쌓는 쪽이 맞는 10년이에요.');
        // 가장 무거운 해: 순위가 있으면 같은 순위의 가장 낮은 해(등급 '조심', 상위 4위 밖), 없으면 전체 흐름 점수
        var yw = null;
        if (shY) { var ywr = shY.slice().reverse().filter(function (r) { return rankPos(shY, r.y) >= 4 && gradeK(yk, r.v) === 'care'; })[0]; if (ywr) yw = { y: ywr.y, fit: -99 }; }
        else yw = yl.slice().sort(function (a, b) { return a.fit - b.fit; })[0];
        if (yw && yw.fit < -15 && !big.some(function (x) { return x.y === yw.y; })) out.push((shY && car ? '일 흐름 순위로 보면 ' : '') + josa(yw.y + '년', '은/는') + (car && spec.senior ? ' 일이 가장 안 풀리는 해예요. 새 일을 벌이기보다 건강과 생활 리듬부터 지키세요.' : car ? ' 일이 가장 안 풀리는 해예요. 이직이나 독립 같은 큰 결정은 미루고 지금 자리를 다지세요.' : ' 돈이 가장 안 풀리는 해예요. 큰돈이 걸린 결정은 피하세요.'));
      } catch (e) { }
    }
    // 이직·독립(career_08): 앞으로 10년 중 일터 자리(월지)를 흔드는 해·자리 기운이 들어오는 해(이직) / 독립의 기운이 실리는 해, 가장 무거운 해는 버티기
    if (spec.move) {
      try {
        var Yv = new Date(now).getUTCFullYear(), vrows = M.seunRange(ch, Yv, Yv + 9).map(function (x) {
          var rels = M.luckRelations(ch, x).rels, mclash = rels.some(function (r) { return r.type === '충' && r.members.indexOf('month') >= 0; }), mhap = rels.some(function (r) { return r.kind === 'branch' && /합/.test(r.type) && r.members.indexOf('month') >= 0; }), top = pullOf(M, ch, x).top;
          var why = mclash ? (spec.senior ? '하던 일이 바뀌기 쉬움' : '일터가 흔들리기 쉬움') : top === 3 ? (spec.senior ? '새 역할이 들어옴' : '새 자리 제안이 들어옴') : mhap ? (spec.senior ? '하던 일에서 손잡을 사람이 생김' : '일터에서 손잡을 사람이 생김') : '';
          return { y: x.year, gz: M.gzNameK(x), why: why, indep: (top === 0 || top === 1) && x.ev.fitScore >= 0, s: (mclash ? 2 : 0) + (top === 3 ? 1.5 : 0) + (mhap ? 1 : 0) + x.ev.fitScore / 100, fit: x.ev.fitScore };
        });
        var mv2 = vrows.filter(function (x) { return x.why; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).sort(function (a, b) { return a.y - b.y; });
        if (spec.senior) out.push(mv2.length ? yearList('앞으로 10년 중 일의 형태가 바뀌기 쉬운 해는 ', mv2) : '앞으로 10년은 하던 일이 크게 흔들리지 않아요. 언제 줄이고 언제 넘길지는 내가 정하면 돼요.');
        else out.push(mv2.length ? yearList('앞으로 10년 중 자리를 옮길 일이 생기기 쉬운 해는 ', mv2) : '앞으로 10년은 떠밀려 자리를 옮길 일이 많지 않아요. 옮길지 말지는 내가 정하면 돼요.');
        var shCar = shared(M, ch, now, 'career', 'year'), lowCar = function (y) { if (!shCar) return false; for (var q = 0; q < shCar.length; q++) if (shCar[q].y === y) return q >= 7; return false; };   // 커리어 그래프 하위(8~10위) 해는 "시험해 보기 좋은 해"에서 뺀다(2026-11-26)
        // 2026-12-06 같은 해를 '좋은 해'와 '가장 무거운 해'로 세 번 부르지 않게: 무거운 해 문장은 한 번만, 일 흐름 순위 상위(1~4위)인 해는 '순위는 높지만 전체 흐름은 무거운 해'로 합친다
        var topCar = function (y) { var k = rankPos(shCar, y); return k >= 0 && k < 4; };
        var heavyMv = mv2.filter(function (x) { return x.fit <= -12; }), hvTop = heavyMv.filter(function (x) { return topCar(x.y); }).map(function (x) { return x.y + '년'; }), hvRest = heavyMv.filter(function (x) { return !topCar(x.y); }).map(function (x) { return x.y + '년'; });
        if (hvTop.length) out.push(josa(hvTop.join('·'), '은/는') + ' 일은 잘 풀려도 다른 쪽이 버거운 해예요. 옮길 일이 생겨도 조건부터 확인하고 천천히 정하세요.');
        if (hvRest.length) out.push((hvTop.length ? '' : '다만 ') + josa(hvRest.join('·'), '은/는') + ' 여러모로 버거운 해예요. 옮길 일이 생겨도 조건부터 확인하고 천천히 정하세요.');
        var ind = vrows.filter(function (x) { return x.indep && !lowCar(x.y) &&!mv2.some(function (m) { return m.y === x.y; }); }).sort(function (a, b) { return b.fit - a.fit; }).slice(0, 2).sort(function (a, b) { return a.y - b.y; });
        if (ind.length) out.push((spec.senior ? '새 활동을 시험해 보기 좋은 해는 ' : '독립이나 내 일을 시험해 보기 좋은 해는 ') + ind.map(function (x) { return x.y + '년'; }).join('·') + (spec.senior ? '이에요. 큰돈 없이 작게 먼저 해 보세요.' : '이에요. 회사를 다니며 작게 먼저 해 보세요.'));
        /* 2026-12-07 커리어 ④: 가장 무거운 해는 12장과 같은 함수 — 일 흐름 순위 5위 밖 '조심' 해 중 가장 낮은 해(없으면 전체 흐름) */ var vw = null; if (shCar) { var vwr = shCar.slice().reverse().filter(function (r) { return rankPos(shCar, r.y) >= 4 && gradeK('career', r.v) === 'care'; })[0]; if (vwr) vw = { y: vwr.y, fit: -99 }; } else vw = vrows.slice().sort(function (a, b) { return a.fit - b.fit; })[0]; if (vw && vw.fit < -15 && !topCar(vw.y) && !mv2.some(function (m) { return m.y === vw.y; })) out.push((shCar ? '일 흐름 순위로 보면 ' : '') + josa(vw.y + '년', '은/는') + (spec.senior ? ' 가장 안 풀리는 해예요. 이 해에는 일을 늘리거나 목돈 넣는 결정을 피하세요.' : ' 가장 안 풀리는 해예요. 이 해에는 다음 자리가 정해진 뒤에만 회사를 옮기세요.'));
      } catch (e) { }
    }
    if (spec.decades) {
      var fut = ps.filter(function (p) { return p.tense !== 'past' && p.age0 < 80; }).map(function (p) { return { p: p, s: p.fit + wBonus(p.group) }; });
      // 2026-11-23: 같은 장 그래프('앞으로 힘이 실리는 시기 순위')와 같은 점수·같은 후보로 고른다(ReadingText.topDecades). 없으면 예전 계산
      var RT = R.ReadingText, tdSd = null; try { if (RT && RT.topDecades && R.SajuData) { st.sdCache = st.sdCache || R.SajuData.build(ch, { now: now }); tdSd = RT.topDecades(st.sdCache, 'wealth', 2); } } catch (e) { tdSd = null; }
      if (tdSd && tdSd.top.length) {
        var pOf = function (d) { return ps.filter(function (p) { return Math.abs(p.year0 - d.startYear) <= 1; })[0]; };
        var b2 = tdSd.top.map(pOf).filter(Boolean).sort(function (a, b) { return a.age0 - b.age0; }), lw = tdSd.low && pOf(tdSd.low);
        if (b2.length) { var bl2 = b2.map(function (p) { return ageTxt(p) + '(' + p.year0 + '년~)'; }); out.push('앞으로 돈이 가장 잘 풀리는 10년은 ' + (bl2.length > 1 ? josa(bl2[0], '과/와') + ' ' + bl2[1] : bl2[0]) + ' 구간이에요.'); if (lw && b2.indexOf(lw) < 0) out.push(josa(ageTxt(lw) + '(' + lw.year0 + '년~)', '은/는') + ' 돈을 불리기보다 지키는 데 집중해야 하는 10년이에요.'); fut = []; }
      }
      if (fut.length) {
        var best2 = fut.slice().sort(function (a, b) { return b.s - a.s; }).slice(0, 2).sort(function (a, b) { return a.p.age0 - b.p.age0; });
        var bl = best2.map(function (x) { return ageTxt(x.p) + '(' + x.p.year0 + '년~)'; }); out.push('남은 인생에서 돈이 가장 잘 풀리는 10년은 ' + (bl.length > 1 ? josa(bl[0], '과/와') + ' ' + bl[1] : bl[0]) + ' 구간이에요.');
        var low = fut.slice().sort(function (a, b) { return a.s - b.s; })[0]; if (low && !best2.some(function (x) { return x.p === low.p; })) out.push(josa(ageTxt(low.p) + '(' + low.p.year0 + '년~)', '은/는') + ' 돈을 불리기보다 지키는 데 집중해야 하는 10년이에요.');
      }
    }
    var sgL = ch.gender === 'F' ? 3 : 2, loveBonus = function (top) { return top === sgL ? 30 : top === 1 ? 14 : 0; };
    if (spec.months) {
      try {
        var love = spec.months === 'love', work = spec.months === 'career', bon = love ? loveBonus : work ? cBonus : wBonus;
        var Ym = M.yearPillarAt(now).sajuYear, all = M.wolun(ch, Ym).concat(M.wolun(ch, Ym + 1)), mi = 0; all.forEach(function (m, i) { if (m.startMs <= now) mi = i; });
        var ml = all.slice(mi, mi + 12).map(function (m) { var dd = new Date(m.startMs + 9 * 3600e3), pu = pullOf(M, ch, m); return { t: m.startMs, label: dd.getUTCFullYear() + '년 ' + (dd.getUTCMonth() + 1) + '월', s: m.ev.fitScore + bon(pu.top), fit: m.ev.fitScore }; });
        var top3 = ml.slice().sort(function (a, b) { return b.s - a.s; }).slice(0, 3).sort(function (a, b) { return a.t - b.t; }), mw = ml.slice().sort(function (a, b) { return a.fit - b.fit; })[0];
        var shM = shared(M, ch, now, love ? 'love' : work ? 'career' : 'wealth', 'month'); if (shM) top3 = shM.slice(0, 3).map(function (r) { var t0 = Date.UTC(r.y, r.m - 1, 1); return { t: t0, label: r.y + '년 ' + r.m + '월' }; }).sort(function (a, b) { return a.t - b.t; });
        // 2026-12-05 같은 장 '힘이 실리는 달 순위'(같은 함수)와 사건표가 이미 같은 달을 보여 주므로, 순위가 있으면 달 목록은 되풀이하지 않고 절기 안내만
        if (shM) out.push(love ? '사주의 한 달은 1일이 아니라 5~8일 무렵에 바뀌어요. 위 순위의 달도 그날부터로 보세요.' : work ? '위 순위의 달은 1일부터가 아니라 5~8일 무렵부터예요. 사주의 한 달은 그때 바뀌거든요.' : '사주에서는 매달 5~8일 무렵에 달이 바뀌어요. 위 순위의 달도 그때부터 세면 돼요.');
        else out.push('가까운 12개월 중 ' + (love ? '인연이 움직이기 쉬운 달은 ' : work && spec.senior ? '새 활동이 잘 풀리는 달은 ' : work ? '일이 잘 풀리는 달은 ' : '돈 문제가 잘 풀리는 달은 ') + top3.map(function (x) { return x.label; }).join(' · ') + (love ? '이에요. 1일부터가 아니라 그달 5~8일 무렵부터예요.' : work && spec.senior ? '이에요. 그달 1일이 아니라 5~8일 무렵부터로 보세요.' : work ? '이에요. 그달 5~8일 무렵에 사주의 달이 바뀌니 그때부터로 보세요.' : '이에요. 그달 초순(5~8일 무렵)부터 세면 돼요.'));
        // 2026-12-06 '가장 무거운 달'은 바로 위 달 그래프(같은 순위 값)에서 가장 낮은 달 — 그 달의 등급이 '조심'일 때만 말한다
        if (shM) { var lowM = shM.slice().reverse().filter(function (r) { return gradeK(love ? 'love' : work ? 'career' : 'wealth', r.v) === 'care'; })[0]; mw = lowM ? { label: lowM.y + '년 ' + lowM.m + '월', fit: -99 } : null; }
        if (mw && mw.fit < -12 && !top3.some(function (x) { return x.label === mw.label; })) out.push(josa(mw.label, '은/는') + (shM ? ' 위 그래프에서 가장 낮은 달이라 ' : ' 흐름이 가장 무거운 달이라 ') + (love ? '고백·동거·이별 같은 관계의 큰 결정을 미루세요.' : work && spec.senior ? '새 일·큰 약속·투자 권유 같은 결정을 미루세요.' : work ? '이직·퇴사·큰 제안 수락 같은 결정을 미루세요.' : '큰 지출과 계약을 피하세요.'));
      } catch (e) { }
    }
    // 결혼운(love_08): 앞으로 10년 중 배우자 기운이 들어오는 해 + 배우자 자리(일지)와 합을 이루는 해, 일지를 충하는 해는 주의
    if (spec.marriage) {
      try {
        // 2026-12-06 같은 장 '힘이 실리는 해 순위'(인연 지수, ReadingFeature.rank)를 함께 본다: 순위 1~3위는 가산, 계기가 같으면 순위가 높은 해가 먼저(사건표 결혼 이야기와 같은 식)
        var shL = shared(M, ch, now, 'love', 'year'), Yr = new Date(now).getUTCFullYear(), mrows = M.seunRange(ch, Yr, Yr + 9).map(function (x) {
          var rels = M.luckRelations(ch, x).rels, hap = rels.some(function (r) { return r.kind === 'branch' && /합/.test(r.type) && r.members.indexOf('day') >= 0; }), clash = rels.some(function (r) { return r.type === '충' && r.members.indexOf('day') >= 0; }), sp = pullOf(M, ch, x).top === sgL, rp = rankPos(shL, x.year);
          return { y: x.year, gz: M.gzNameK(x), why: sp && hap ? '결혼 인연이 들어오고 마음도 빨리 가까워짐' : sp ? '결혼 인연이 들어옴' : hap ? '마음이 빨리 가까워짐' : '', s: (sp ? 2 : 0) + (hap ? 1.5 : 0) + (rp >= 0 && rp < 3 ? 1.2 : 0) + x.ev.fitScore / 100, fit: x.ev.fitScore, clash: clash };
        });
        var good = mrows.filter(function (x) { return x.why; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 4).sort(function (a, b) { return a.y - b.y; });
        // 2026-12-30 결혼 판정('결혼하기 좋은 해')이 있으면 그 해를 그대로 말한다 — 장마다 다른 해를 부르지 않게
        var MV = root.MantraMarriage, wy = null, careM = [];
        if (MV && MV.weddingYears && R && R.SajuData) { try { st.sdCache = st.sdCache || R.SajuData.build(ch, { now: now }); wy = MV.weddingYears(M, ch, st.sdCache, now); } catch (e) { wy = null; } }
        if (wy) {
          good = wy.map(function (w) { var row = mrows.filter(function (r) { return r.y === w.y; })[0]; if (row && w.care) careM.push(w.y + '년'); return row ? { y: row.y, gz: row.gz, why: row.why || '결혼 인연이 들어옴', fit: row.fit } : null; }).filter(Boolean);
        }
        out.push(good.length ? yearList('앞으로 10년 중 결혼 이야기가 나오기 쉬운 해는 ', good) : '앞으로 10년 안에는 결혼하기 딱 좋은 해가 따로 보이지 않아요. 때를 기다리지 말고, 두 사람이 준비됐을 때 정하세요.');
        var heavyM = good.filter(function (x) { return x.fit <= -12; }).map(function (x) { return x.y + '년'; });
        if (heavyM.length) out.push(heavyM.join('·') + '은 인연은 들어와도 다른 일이 버거운 해예요. 결혼 이야기가 오가도 결정은 서두르지 마세요.');
        if (careM.length) out.push(careM.join('·') + '은 인연과 함께 부담도 따라오기 쉬우니, 서두르지 말고 사람을 골라 만나세요.');
        var cl = mrows.filter(function (x) { return x.clash && !(wy && good.some(function (g) { return g.y === x.y; })); }).map(function (x) { return x.y + '년'; }).slice(0, 2);
        if (cl.length) out.push(cl.join('·') + '은 배우자 자리를 흔드는 해라, 결혼이나 이별 같은 큰 결정은 한 계절 더 확인하고 내리세요.');
      } catch (e) { }
    }
    if (spec.spouse) {
      var sg = ch.gender === 'F' ? 3 : 2, comes = ps.filter(function (p) { return p.tense !== 'past' && p.group === sg && p.age0 < 60; }).slice(0, 2);
      // 2026-12-05 지금 지나는 구간은 '앞으로'가 아니라 '지금'으로(이미 시작한 10년을 앞날처럼 말하지 않게)
      var nowC = comes.filter(function (p) { return p.tense === 'current'; })[0], futC = comes.filter(function (p) { return p.tense !== 'current'; });
      out.push(nowC ? '지금 지나는 ' + ageTxt(nowC) + ' 10년(' + nowC.year0 + '년~)이 결혼 인연이 들어와 있는 때예요. ' + (futC.length ? josa('그다음은 ' + futC.map(function (p) { return ageTxt(p) + '(' + p.year0 + '년~)'; }).join(', '), '이에요/예요') + '. ' : '') + '이 10년 동안은 사람 만날 자리를 일부러 늘리세요.' : futC.length ? josa('앞으로 결혼 인연이 10년 동안 들어오는 때는 ' + futC.map(function (p) { return ageTxt(p) + '(' + p.year0 + '년~)'; }).join(', '), '이에요/예요') + '. 이 시기에는 사람 만날 자리를 일부러 늘리세요.' : '앞으로 결혼 인연이 10년씩 길게 들어오는 때는 없어요. 대신 인연이 들어오는 해가 따로 있으니, 그해를 놓치지 않는 게 현실적이에요.');
      try { var Y = new Date(now).getUTCFullYear(), ys = M.seunRange(ch, Y, Y + 9).filter(function (x) { return pullOf(M, ch, x).top === sg; }).slice(0, 3); if (ys.length) out.push('앞으로 10년 중 인연이 들어오는 해: ' + ys.map(function (x) { return x.year + '년'; }).join(' · ') + '.'); } catch (e) { }
    }
    if (spec.seun) {
      try {
        var Y2 = new Date(now).getUTCFullYear(), list = M.seunRange(ch, Y2, Y2 + 4), mv = list.filter(function (x) { return x.ev.fitScore >= 18; }).map(function (x) { return x.year + '년'; }), wt = list.filter(function (x) { return x.ev.fitScore <= -12; }).map(function (x) { return x.year + '년'; });
        // 2026-12-06 같은 장 그래프·순위(ReadingFeature.rank 커리어 해 점수, reading-text RF_TOPIC)와 같은 값·같은 등급으로: 좋음 = 움직이기 좋은 해, 조심 = 기다리는 해.
        // 좋음이 없으면 5년 중 가장 높은 해 하나를 '그중 나은 해'로
        var shS = shared(M, ch, now, 'career', 'year');
        if (shS) {
          var s5 = shS.filter(function (r) { return r.y >= Y2 && r.y < Y2 + 5; }), byY = function (a, b) { return a.y - b.y; };
          mv = s5.filter(function (r) { return gradeK('career', r.v) === 'good'; }).sort(byY).map(function (r) { return r.y + '년'; });
          wt = s5.filter(function (r) { return gradeK('career', r.v) === 'care'; }).sort(byY).map(function (r) { return r.y + '년'; });
          if (!mv.length && s5.length && wt.length === s5.length) { out.push('앞으로 5년은 솔직히 일 흐름이 다 낮아요. 큰 움직임은 기다리는 쪽이 나아요. 그중 ' + s5[0].y + '년이 그나마 덜 막히는 해예요.'); mv = null; }
          else if (!mv.length && s5[0] && gradeK('career', s5[0].v) !== 'care') { out.push('앞으로 5년 중 뚜렷하게 밀어 주는 해는 없지만, 그중 ' + s5[0].y + '년이 움직이기 가장 나은 해예요.' + (wt.length ? ' ' + josa(wt.join('·'), '은/는') + ' 기다리는 게 나은 해예요.' : '')); mv = null; }
        }
        if (mv) out.push(mv.length || wt.length ? '앞으로 5년 중 ' + (mv.length ? '움직이기 좋은 해는 ' + mv.join('·') + (wt.length ? '이고, ' : '이에요.') : '') + (wt.length ? '기다리는 게 나은 해는 ' + wt.join('·') + '이에요.' : '') : '앞으로 5년은 크게 튀는 해가 없어요. ‘때를 기다린다’는 핑계가 안 통한다는 뜻이니, 시기보다 준비된 정도로 결정하세요.');
      } catch (e) { }
    }
    return out.join('\n\n');
  }
  // 암합 예외 정책(2026-11-20): 장·점수는 그대로, '운 단계' 문단 끝에 관련성이 확인될 때만 한 문장(amhap.js timelineNote)
  //  종합=원국 일지·월지 암합 · 재물=재성 · 커리어=월지·관성 · 인연=일지·배우자 별, 지금 대운·올해 세운만, 리포트 안에서 같은 암합은 한 번
  // 2026-12-19 '올해 들어온 글자와 일터 자리가 속으로 묶이는 숨은 합이 있어서예요' 같은 계산 설명은 근거로만 남기고, 본문은 생활 말로
  var AMHAP_SAY = { life: '겉으로 티는 안 나도, 속으로 오래 마음을 주고받는 사람이 있는 편이에요.', wealth: '남들은 모르는 데서 돈이 들어올 일이 생기기 쉬운 때예요. 소개로 들어온 일이나 부업 같은 거예요.', career: '조직 안에서 티 안 나게 맡는 일이나, 따로 손잡는 일이 생기기 쉬운 때예요. 이것만 보고 이직이나 퇴사를 정하지는 마세요.', love: '말은 안 했지만 서로 마음이 있는 사이가 생기기 쉬운 때예요.' };
  function luckStage(M, ch, now, lens, st, chapterId) {
    var base = luckStage0(M, ch, now, lens, st, chapterId), A = root.MantraAmhap, ES = root.MantraElementStrategy;
    if (!base) return base;
    // 오행별 실전 전략(2026-11-20): 재물·커리어 장에만, 리포트 안 렌즈별 한 번 — 만세력 '돈 버는 방식'과 같은 계산(element-strategy.js)
    if (ES && ES.plainNote) try { st.esSaid = st.esSaid || {}; if (!st.esSaid[lens]) { var es = ES.plainNote(M, ch, lens), et = es && dedupe(st, es.text); if (et) { st.esSaid[lens] = 1; base += '\n\n' + et; } } } catch (e) { }
    if (!A || !A.timelineNote) return base;
    try { st.amhapSaid = st.amhapSaid || new Set(); var n = A.timelineNote(M, ch, { lens: lens, now: now, said: st.amhapSaid }), t = n && dedupe(st, AMHAP_SAY[lens] || String(n.text).replace(/\s?\([가-힣]·[子丑寅卯辰巳午未申酉戌亥甲乙丙丁戊己庚辛壬癸]\)/g, '')); if (n && t && root.MantraPlainTerms && root.MantraPlainTerms.keep) root.MantraPlainTerms.keep(n.text); if (t) return base + '\n\n' + t; } catch (e) { }   // 2026-12-05 본문엔 글자 이름·한자 없이(근거는 접기)
    return base;
  }
  function luckStage0(M, ch, now, lens, st, chapterId) {
    // 은퇴 이후(만 65세 이상)는 커리어 장의 운 단계를 일의 형태·역할·생활 리듬으로 읽는 문장으로 바꾼다
    var sspec = D().CH_LUCK_SENIOR && D().CH_LUCK_SENIOR[chapterId]; if (sspec && profile(M, ch, now).has('age:senior')) return chapterLuck(M, ch, now, Object.assign({ senior: true }, sspec), st);
    // 만 20세 미만은 결혼생활·자식·조직·이직·사업 장의 운 단계를 가족·학교·진로의 흐름으로 읽는다
    var yspec = D().CH_LUCK_YOUNG && D().CH_LUCK_YOUNG[chapterId]; if (yspec && profile(M, ch, now).has('age:young')) return chapterLuck(M, ch, now, Object.assign({ young: true }, yspec), st);
    var spec = D().CH_LUCK && D().CH_LUCK[chapterId]; if (spec) return chapterLuck(M, ch, now, spec, st);
    var D0 = D(), ps = periods(M, ch, now), ci = ps.findIndex(function (p) { return p.tense === 'current'; });
    if (ci < 0) return '';
    var cur = ps[ci], next = ps[ci + 1], prev = ps[ci - 1], out = [];
    if (crossing(cur, next, now)) { out.push([dedupe(st, crossLead(cur, next)), '곧 들어올 ' + ageTxt(next) + ' ' + next.gz + ' 대운을 ' + LENS_EYE[lens] + ', ' + dedupe(st, periodText(D0, st, lens, next, cur))].filter(Boolean).join(' ')); var ct2 = dedupe(st, CROSS_TIP); if (ct2) out.push(ct2); prev = cur; cur = next; next = ps[ci + 2]; }
    else out.push('지금 지나는 ' + ageTxt(cur) + ' 구간(' + cur.gz + ' 대운)을 ' + LENS_EYE[lens] + ', ' + dedupe(st, periodText(D0, st, lens, cur, prev)));
    if (next) { var nb = dedupe(st, periodText(D0, st, lens, next, cur)); if (nb) out.push(next.year0 + '년 무렵(' + ageTxt(next) + ') ' + next.gz + ' 대운으로 넘어가면 ' + nb); }
    var sl = dedupe(st, seunLine(M, ch, now, lens)); if (sl) out.push(sl);
    return out.join('\n\n');
  }

  // ───────── 규칙 선택·조합 ─────────
  function matches(rule, P) {
    if (rule.all.some(function (t) { return !P.has(t); })) return false;
    if (rule.any.some(function (grp) { return !grp.some(function (t) { return P.has(t); }); })) return false;
    if (rule.none.some(function (t) { return P.has(t); })) return false;
    return true;
  }
  var condCount = function (rule) { return rule.all.length + rule.any.length; };
  var _state = new WeakMap();
  function stateOf(ch) { var s = _state.get(ch); if (!s) _state.set(ch, s = { rules: new Set(), sentences: new Set(), variant: {}, cache: {}, gen: GEN }); return s; }
  function dedupe(st, text) {
    return String(text || '').split(/\n{2,}/).map(function (para) {
      return sentences(para).filter(function (s) { var k = norm(s); if (k.length < 8) return true; if (st.sentences.has(k)) return false; st.sentences.add(k); return true; }).join(' ');
    }).filter(Boolean).join('\n\n');
  }
  // 근거 줄 쉬운 말(2026-11-23): 한자 글자쌍·온도 숫자·머리말·근거 강도 문장을 읽히는 말로. 판정과 값은 그대로다
  var BR_HJ = '子丑寅卯辰巳午未申酉戌亥', BR_KO = '자축인묘진사오미신유술해';
  var REL_PLAIN = { '충': '흔들림', '형': '서로 깎아냄', '파': '깨뜨림', '해': '어긋남', '원진': '괜히 미워함', '합': '끌어당김', '반합': '끌어당김', '삼합': '끌어당김', '육합': '끌어당김' };
  function plainEv(t) {
    return String(t || '')
      .replace(/^이 사주에서 확인된 조건:\s*/, '내 사주에서 확인한 것: ').replace(/^함께 본 조건:\s*/, '함께 확인한 것: ')
      .replace(/^근거 강도: 보통 — 구조 하나가 아니라 기운의 비율로 읽은 해석이라, 맞지 않는 부분은 걸러 읽어 주세요\./, '확신 정도: 보통 · 다섯 기운의 비율로 읽은 풀이라, 내 경험과 다른 부분은 걸러 읽어 주세요.')
      .replace(/^근거 강도: 높음 — 원국의 구조\(격국·강약·십성 배치\)에서 직접 나온 해석이에요\./, '확신 정도: 높음 · 타고난 사주의 짜임에서 바로 나온 풀이예요.')
      .replace(/([子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥])(원진|반합|삼합|육합|충|형|파|해|합)/g, function (m, a, b, r) { return BR_KO[BR_HJ.indexOf(a)] + '·' + BR_KO[BR_HJ.indexOf(b)] + ' ' + r + (REL_PLAIN[r] ? '(' + REL_PLAIN[r] + ')' : ''); })
      .replace(/원국 온도 ([+-]?\d+(?:\.\d+)?)/g, function (m, v) { v = +v; return '타고난 온도: ' + (v > 0.3 ? '따뜻한 편' : v < -0.3 ? '서늘한 편' : '고른 편'); })
      .replace(/원국 습도 ([+-]?\d+(?:\.\d+)?)/g, function (m, v) { v = +v; return '타고난 습도: ' + (v > 0.3 ? '습한 편' : v < -0.3 ? '건조한 편' : '고른 편'); });
  }
  function evidenceRows(P, rule, D0, extra) {
    var conds = rule ? rule.all.concat(rule.any.map(function (g) { return g.find(function (t) { return P.has(t); }); })).filter(Boolean) : [];
    var lines = [];
    if (rule) lines.push(rule.basis);
    if (conds.length) lines.push('이 사주에서 확인된 조건: ' + conds.map(function (t) { return P.tags[t]; }).join(' · ') + '.');
    (extra || []).forEach(function (x) { lines.push(x); });
    lines = lines.map(plainEv);
    var terms = (rule ? rule.terms : []).concat(['대운', '세운']).filter(function (t, i, a) { return a.indexOf(t) === i && D0.TERMS[t]; });
    return { lines: lines, terms: terms.map(function (t) { return { term: t, text: D0.TERMS[t] }; }), conds: conds };
  }
  // 만 20세 미만: 일반 규칙의 '어른 생활을 이미 겪었다'는 문장(직장·결혼·자녀·계약 + ~있을 거예요)은 빼고,
  // 어른 생활 이야기가 남으면 그 장 첫머리에 '미리 보기'라는 한 문장을 붙인다(장 제목을 넣어 장마다 다른 문장)
  var ADULT_RE = /회사|직장|출근|퇴근|연봉|이직|퇴사|승진|상사|동료|부서|사업|창업|대출|월급|결혼생활|결혼|배우자|남편|아내|아이가|아이를|아이와|부부|시댁|처가|보증|계약|연차|육아|자녀|전세|할부|투자|거래처|납품|팀장/;
  var PAST_CLAIM_RE = /(?:적|경험|기억|날|일|해)[이도은]?,? (?:꽤 |몇 번 |하나쯤 |한두 번 )?있을 (?:가능성|수 있|지도)|있을지도|[했었았봤왔됐졌났렸쳤켰샀갔겪섰컸]을 (?:가능성|수 있|수도 있)|[했었았봤왔됐졌났렸쳤켰샀갔섰컸]을지도|있을 거예요|했을 거예요|었을 거예요|았을 거예요|봤을 거예요|왔을 거예요|적이 있|해 왔|해 봤/;
  function youngView(rows, chapterId, D0) {
    var sents = function (t) { return String(t).split(/(?<=[.!?])\s+/); };
    var t = ((D0.CH_TITLE || {})[chapterId] || '').replace(' · ', '의 ');
    var out = rows.map(function (r) {
      if (r.stage === 'luck') return r;
      var keep = sents(r.text).filter(function (s) { return !(ADULT_RE.test(s) && PAST_CLAIM_RE.test(s)); }).join(' ');
      // '생활 장면' 단계가 통째로 빠지면, 지금 나이에서 확인할 수 있는 장면으로 바꿔 단계 수를 지킨다
      if (!keep && r.stage === 'life' && t) keep = '‘' + t + '’ 이야기와 비슷한 모습은 지금 친구나 가족 사이에서 먼저 보이니, 비슷한 버릇이 있는지 떠올려 보세요.';
      return { stage: r.stage, text: keep || (r.stage === 'core' ? r.text : '') };
    }).filter(function (r) { return r.text; });
    if (out.some(function (r) { return r.stage !== 'luck' && ADULT_RE.test(r.text); }) && out[0] && out[0].stage === 'core') {
      if (t) out[0] = { stage: 'core', text: '‘' + t + '’ 이야기는 아직 먼 일일 수 있으니, 어른이 된 내 모습을 미리 본다고 생각하고 읽어 주세요. ' + out[0].text };
    }
    return out;
  }
  // 만 20세 미만: 일반 규칙의 후킹 질문이 어른 생활을 물으면 장별 질문(YOUNG_HOOK)으로 바꾼다
  var HOOK_ADULT_RE = /회사|직장|출근|퇴근|연봉|이직|퇴사|승진|상사|동료|부서|사업|창업|대출|월급|결혼|배우자|남편|아내|아이(?!디어)|부부|시댁|처가|보증|계약|연차|육아|자녀|전세|할부|투자|거래처|납품|팀장|명함|직함|직급|회의|월세|집값|통장|카드값/;
  function youngHook(P, pick, chapterId, D0) { return P.has('age:young') && pick.all.indexOf('age:young') < 0 && HOOK_ADULT_RE.test(pick.hook) && D0.YOUNG_HOOK && D0.YOUNG_HOOK[chapterId] || pick.hook; }
  var TIME_NOTE = '지나온 시기의 문장은 타고난 사주와 10년 운으로 맞춰 본 해석이라 실제 기억과 비교해 보시면 되고, 지금과 앞으로의 문장은 사건 예언이 아니라 준비할 방향이에요.';
  // 2026-12-06 저울(命簿 fx:vs, FateBlocks.vsLean)이 있는 장: 핵심 성향 규칙을 저울 기울기와 같은 쪽으로 고른다.
  //  RULE_SIDE: 규칙이 단정하는 쪽('a' = 저울 왼쪽, 'b' = 오른쪽). 표에 없는 규칙은 중립(두 쪽을 함께 말함).
  //  저울이 한쪽(55 초과·45 미만)이면 반대쪽 규칙을 건너뛰고, 반반(45~55)이면 중립 규칙을 먼저 쓴다.
  var SCALE_SET = { timeline_career_03: 'job', timeline_career_04: 'lead', timeline_wealth_04: 'salary', timeline_wealth_05: 'saveSpend', timeline_wealth_08: 'invest' };
  var RULE_SIDE = {
    'c03-gyeok-gwan': 'a', 'c03-gwan': 'a', 'c03-gunggeop': 'b', 'c03-bi': 'b',
    'c04-gwansal': 'a', 'c04-bi': 'a', 'c04-jae': 'a', 'c04-gwan': 'a', 'c04-deep-expert': 'b', 'c04-sik': 'b',
    'w04-salary-born': 'a', 'w04-gwan': 'a', 'w04-business-born': 'b', 'w04-bi': 'b', 'w04-sik': 'b',
    'w05-saver': 'a', 'w05-gwan': 'a', 'w05-in': 'a', 'w05-spender': 'b', 'w05-jae': 'b',
    'w08-careful': 'a', 'w08-gwan': 'a', 'w08-in': 'a', 'w08-trader': 'b', 'w08-jae': 'b', 'w08-sik': 'b' };
  var LEAN_HEDGE = '', LEAN_HEDGE2 = '', LEAN_HEDGE3 = '';
  function scaleLean(ch, chapterId) {
    var set = SCALE_SET[chapterId], FB = R.FateBlocks; if (!set || !FB || !FB.vsLean || !ch || !ch.weights) return null;
    try {
      var G = ch.weights.groups, GK5 = ['비겁', '식상', '재성', '관성', '인성'], ELK = ['목', '화', '토', '금', '수'], z = ch.strength && ch.strength.zone || '', band = /강|왕/.test(z) ? '신강' : /약/.test(z) ? '신약' : '중화';
      var order = GK5.slice().sort(function (a, b) { return Math.round((G[GK5.indexOf(b)] || 0) * 10) - Math.round((G[GK5.indexOf(a)] || 0) * 10); });
      var L = FB.vsLean({ strength: { band: band }, dominantGroup: order[0], weakestGroup: order[4], dayMaster: { el: ELK[root.Manse ? root.Manse.stemEl(ch.pillars.day.s) : 0] } }, set, ch);
      LEAN_HEDGE = josa(L.v.a, '과/와') + ' ' + josa(L.v.b, '이/가') + ' 거의 반반이에요. 그래도 조금 더 가까운 쪽을 꼽으면 이래요.';
      LEAN_HEDGE2 = josa(L.v.a, '과/와') + ' ' + josa(L.v.b, '이/가') + ' 거의 반반이라 두 모습이 다 있어요. 먼저 눈에 띄는 쪽은 이래요.';
      LEAN_HEDGE3 = L.side ? josa(L.side === 'a' ? L.v.a : L.v.b, '이/가') + ' 조금 더 크지만, 반대쪽 모습도 있어요. 그 모습은 이래요.' : '';
      return { side: L.side, pos: L.pos };
    } catch (e) { return null; }
  }
  // soft: 저울 반반일 때 아주 조금 기운 쪽(pos 50 기준)만 허용
  function sideBlocked(lean, id, soft) { var s = RULE_SIDE[id]; if (!s) return false; if (lean.side) return s !== lean.side; if (!soft) return true; return lean.pos === 50 ? false : s !== (lean.pos < 50 ? 'a' : 'b'); }
  /* 2026-12-07 커리어 전수 검토 ①: 05장 업종 문단 ↔ 직업 판정(job-weapon careerFrame) 일하는 방식. 방식이 붙은 문단은 판정이 고른 두 방식일 때만 */
  var WAY_RULE05 = { self: 'c05-bi', make: 'c05-sik', sell: 'c05-jae', duty: 'c05-gwan', teach: 'c05-in' }, RULE_WAY05 = {}; Object.keys(WAY_RULE05).forEach(function (k) { RULE_WAY05[WAY_RULE05[k]] = k; });
  function jobFrame(M, ch) { var J = root.MantraJobWeapon; if (!J || !J.careerFrame) return null; try { var F = J.careerFrame(M, ch); return F && F.pick && F.pick.length ? F : null; } catch (e) { return null; } }
  function jwBlocked(F, id) { var w = RULE_WAY05[id]; return !!(F && w && F.pick.indexOf(w) < 0); }
  // opts.rules: 미리보기용 규칙 목록(관리자 초안 포함), opts.state: 미리보기마다 새 상태(운영 화면의 중복 기록과 섞지 않는다)
  function compose(M, ch, now, chapterId, opts) {
    opts = opts || {};
    var lens = CHAPTERS[chapterId], D0 = D(); if (!lens || !D0 || !ch || !ch.unified || !ch.daeun) return null;
    var st = opts.state || stateOf(ch); if (st.gen !== GEN && !opts.state) { st.rules = new Set(); st.sentences = new Set(); st.variant = {}; st.cache = {}; st.gen = GEN; }
    if (st.cache[chapterId] !== undefined) return st.cache[chapterId];
    var P = profile(M, ch, now), res = null, trace = [];
    if (chapterId === 'timeline_self_20') res = composeLife(M, ch, now, P, st, D0);
    else {
      var cands = (opts.rules || rules()).filter(function (r) { return r.chapter === chapterId && r.on !== false; }).sort(function (a, b) { return b.priority - a.priority || condCount(b) - condCount(a) || (a.id < b.id ? -1 : 1); });
      var pick = null, lean = scaleLean(ch, chapterId), hedge = '';
      var jwf = chapterId === 'timeline_career_05' ? jobFrame(M, ch) : null, jwForced = false;
      cands.forEach(function (r) {
        var ok = matches(r, P), why = !ok ? '조건 불일치' : condCount(r) < 2 ? '복합 조건 아님' : pick ? '더 높은 우선순위 규칙 선택됨' : jwBlocked(jwf, r.id) ? '직업 판정(일하는 방식)과 어긋남' : r.opposes.some(function (id) { return st.rules.has(id); }) ? '이미 나온 규칙과 상충' : lean && sideBlocked(lean, r.id, false) ? '저울 기울기와 어긋남' : 'selected';
        trace.push({ id: r.id, result: why });
        if (why === 'selected') pick = r;
      });
      // 저울이 반반인데 기울기가 없는(중립) 규칙이 하나도 맞지 않으면: 저울이 아주 조금이라도 기운 쪽 규칙을 '두 쪽이 비슷하다'는 말과 함께 쓴다
      if (!pick && lean && lean.side === '') cands.forEach(function (r) { if (!pick && matches(r, P) && condCount(r) >= 2 && !r.opposes.some(function (id) { return st.rules.has(id); }) && !sideBlocked(lean, r.id, true)) { pick = r; hedge = LEAN_HEDGE; trace.push({ id: r.id, result: 'selected(저울 반반 — 조금 기운 쪽)' }); } });
      // 그래도 없으면(맞는 규칙이 모두 반대쪽): 두 모습이 함께 보인다는 말과 함께 쓴다 — 기존 문안(DB)의 단정 문장보다 저울과 덜 어긋난다
      if (!pick && lean && lean.side === '') cands.forEach(function (r) { if (!pick && matches(r, P) && condCount(r) >= 2 && !r.opposes.some(function (id) { return st.rules.has(id); })) { pick = r; hedge = LEAN_HEDGE2; trace.push({ id: r.id, result: 'selected(저울 반반 — 두 모습)' }); } });
      // 저울이 한쪽으로 기울었는데 맞는 규칙이 모두 반대쪽이면: 기존 문안(DB)의 단정 대신, 저울 쪽을 먼저 밝히고 반대쪽 모습으로 읽는다(2026-12-06)
      if (!pick && lean && lean.side && LEAN_HEDGE3) cands.forEach(function (r) { if (!pick && matches(r, P) && condCount(r) >= 2 && !r.opposes.some(function (id) { return st.rules.has(id); })) { pick = r; hedge = LEAN_HEDGE3; trace.push({ id: r.id, result: 'selected(저울 한쪽 — 다른 쪽 모습)' }); } });
      // 2026-12-07 커리어 ①: 05장은 직업 판정이 고른 일하는 방식 업종 문단을 쓴다 — 기운 비율로 맞는 문단이 없으면 그 방식 문단을 직접 고르고 근거는 직업 판정으로
      if (!pick && jwf) { var fid = WAY_RULE05[jwf.pick[0]] || WAY_RULE05[jwf.pick[1]]; cands.forEach(function (r) { if (!pick && r.id === fid) { pick = r; jwForced = true; trace.push({ id: r.id, result: 'selected(직업 판정 일하는 방식)' }); } }); }
      if (pick) {
        st.rules.add(pick.id);
        var X = (D0.EXTRA || {})[pick.id] || {}; if ((D0.EXTRA_FOLDED || {})[pick.id]) X = { conflict: X.conflict }; var plus = function (t, x) { return x ? t + ' ' + x : t; };   // 얇은 장 보강(life-narrative-data-extra.js): 단계마다 덧붙이는 생활 장면 문장
        var rows = [{ stage: 'core', text: dedupe(st, (hedge ? hedge + ' ' : '') + pick.core) }, { stage: 'life', text: dedupe(st, plus(pick.life, X.life)) }, { stage: 'conflict', text: dedupe(st, plus(pick.conflict, X.conflict)) }, { stage: 'luck', text: luckStage(M, ch, now, lens, st, chapterId) }, { stage: 'advice', text: dedupe(st, plus(pick.advice, X.advice)) }].filter(function (r) { return r.text; });
        if (P.has('age:young') && pick.all.indexOf('age:young') < 0) rows = youngView(rows, chapterId, D0);
        var evd = jwForced ? [plainEv('일하는 방식 판정: 타고난 틀과 꼭 필요한 기운으로 보면 ‘' + jwf.name(jwf.pick[0]) + '’' + (jwf.pick[1] ? '·‘' + jwf.name(jwf.pick[1]) + '’' : '') + ' 쪽이 중심이에요. ‘나에게 맞는 직업 TOP’과 같은 판정이에요.'), TIME_NOTE] : evidenceRows(P, pick, D0, [pick.conf === 'moderate' ? '근거 강도: 보통 — 구조 하나가 아니라 기운의 비율로 읽은 해석이라, 맞지 않는 부분은 걸러 읽어 주세요.' : '근거 강도: 높음 — 원국의 구조(격국·강약·십성 배치)에서 직접 나온 해석이에요.', TIME_NOTE]);
        res = { chapterId: chapterId, lens: lens, rule: pick.id, hook: youngHook(P, pick, chapterId, D0), rows: rows.map(function (r) { return { stage: r.stage, label: STAGE[r.stage], text: r.text }; }), evidence: evd, trace: trace, version: VERSION };
      }
      // 프리미엄 심화 시범 층(premium-depth.js, 스위치 premiumDepth — 기본 꺼짐): 주 규칙 위에 내면의 구조·수식 문단·개인화 결론을 더한다
      var PD = R.PremiumDepth;
      if (PD && PD.on() && PD.covers(chapterId)) {
        try { res = PD.apply({ M: M, ch: ch, now: now, chapterId: chapterId, lens: lens, res: res, pick: pick, P: P, st: st, dedupe: dedupe, label: STAGE, version: VERSION, luck: function () { var keep = Object.assign({}, st.variant), t = luckStage(M, ch, now, lens, st, chapterId); st.variant = keep; return t; }, /* 문형 돌림 순번은 그대로 둬 다른 장 문장이 바뀌지 않게 */ evidence: function (P0, rule, extra) { return evidenceRows(P0, rule, D0, (extra || []).concat([TIME_NOTE])); } }); } catch (e) { }
      }
    }
    if (res && !res.trace.length) res.trace = trace;
    if (res && !res.card) { try { res.card = periodCard(M, ch, now, chapterId); } catch (e) { res.card = null; } }
    st.cache[chapterId] = res; return res;
  }
  function composeLife(M, ch, now, P, st, D0) {
    var ps = periods(M, ch, now); if (ps.length < 3) return null;
    var arc = arcOf(ps), A = D0.ARC[arc], hookS = sentences(A.hook), past = ps.filter(function (p) { return p.tense === 'past'; }), cur = ps.find(function (p) { return p.tense === 'current'; }), fut = ps.filter(function (p) { return p.tense === 'future' && p.age0 < 80; });
    var cardItems = [];   // 시기표 카드: 같은 periodText 문장을 시기별 칸으로도 내보낸다(본문 문단과 같은 문장)
    var line = function (p, prev) { var t = periodText(D0, st, 'life', p, prev); cardItems.push(cardItem(p, p.tense === 'past' ? '지나온 시기' : p.tense === 'current' ? '지금' : '앞으로', t)); return ageTxt(p) + ' · ' + p.gz + ' 대운 (' + p.year0 + '년~) — ' + t; };
    var rows = [];
    rows.push({ stage: 'core', label: '내 인생의 모양: ' + A.name, text: hookS.slice(1).join(' ') + (cur ? ' 그 가운데 지금은 ' + ageTxt(cur) + ' 시기를 지나고 있어요.' : '') });
    if (past.length) rows.push({ stage: 'life', label: '지나온 시기 — 맞춰 보기', text: past.map(function (p) { return line(p, ps[p.i - 1 - ps[0].i]); }).join('\n\n') });
    var hardest = ps.filter(function (p) { return p.age1 > 18 && p.age0 < 80; }).sort(function (a, b) { return a.fit - b.fit; })[0] || ps[0];
    var best = ps.filter(function (p) { return p.tense !== 'past' && p.age0 < 80 && !(p.tense === 'current' && crossing(p, ps[p.i - ps[0].i + 1], now)); }).sort(function (a, b) { return Math.min(40, b.fit) - Math.min(40, a.fit) || a.age0 - b.age0; })[0] || null;
    // 2026-12-06 같은 장 그래프 '앞으로 힘이 실리는 10년 순위' 1위(ReadingText.topDecades 'life')를 그대로 쓴다(52~62세 ↔ 1위 72~82세 엇갈림 해소)
    try { var RTl = R.ReadingText, sdl = RTl && RTl.topDecades ? sdOf(ch, now) : null, td = sdl ? RTl.topDecades(sdl, 'life', 1) : null, t0 = td && td.top[0]; if (t0) { var pb = ps.filter(function (p) { return Math.abs(p.year0 - t0.startYear) <= 1; })[0]; if (pb) best = pb; } } catch (e) { }
    rows.push({ stage: 'conflict', label: '인생에서 가장 버거운 구간', text: josa(ageTxt(hardest), '이/가') + ' 인생에서 가장 힘이 드는 때예요. ' + (hardest.tense === 'past' ? '다행히 이미 지나온 시기예요. 다만 그때 생긴 버릇은 아직 남아 있을 수 있으니, 사람을 지나치게 경계하거나 미리 포기하고 있지는 않은지 돌아보세요.' : '그래도 비상금과 건강, 믿을 사람 한두 명만 미리 챙겨 두면 훨씬 덜 힘들게 지나가요.') });
    if (cur || fut.length) rows.push({ stage: 'luck', label: '지금과 앞으로 — 준비하기', text: [cur ? '지금 · ' + line(cur, ps[cur.i - 1 - ps[0].i]) : ''].concat(fut.slice(0, 3).map(function (p) { return line(p, ps[p.i - 1 - ps[0].i]); })).filter(Boolean).join('\n\n') });
    rows.push({ stage: 'advice', label: '흐름을 내 편으로 쓰는 법', text: A.tip + ' 앞으로 남은 시기 중에는 ' + (best ? josa(ageTxt(best), '이/가') + (best.tone === 'hard' ? ' 그나마 덜 막히는 때이니, 큰일은 그때로 잡되 무리하지는 마세요.' : ' 가장 잘 풀리는 때이니, 큰일은 그때에 맞추세요.') : '지나온 때만큼 잘 풀리는 때가 드물어요. 그러니 이제는 그때 만든 것을 지키고 다듬는 게 제일 중요해요.') });
    rows.forEach(function (r) { r.text = dedupe(st, r.text); });
    var evd = evidenceRows(P, null, D0, ['대운은 ' + (ch.daeun.forward ? '순행' : '역행') + '이며, 첫 대운은 실제로 만 ' + (ps[0].age0).toFixed(1) + '세에 시작해요(대운수 ' + ch.daeun.num + '). 나이 구간은 대운이 바뀌는 실제 시각으로 계산했어요.', '인생의 모양은 10년 운마다의 흐름 점수를 이어서 나눴어요. 나이별 점수: ' + ps.filter(function (p) { return p.age0 < 80; }).map(function (p) { return Math.floor(p.age0) + '세 ' + Math.round(p.fit); }).join(' · ') + '.', TIME_NOTE]);
    return { card: cardItems.length >= 2 ? { items: cardItems, cross: '' } : null, chapterId: 'timeline_self_20', lens: 'life', rule: 'arc:' + arc, arc: arc, hook: hookS[0], rows: rows.filter(function (r) { return r.text; }), evidence: evd, trace: [], version: VERSION };
  }

  // ───────── 규칙 검증·게시본 병합 (관리자 화면·API·테스트가 같은 함수를 쓴다) ─────────
  var BAN = /반드시|무조건|100%|보장|틀림없이|대박|성공할 거예요|다 잘될|걱정하지 마세요|운명이 정해|확실히 (?:성공|부자)/;
  var JARGON = /신약|신강|관성|재성|인성|식상|비겁|정관|편관|정재|편재|식신|상관(?!없)|비견|겁재|(?<!당신 |내 )편인|정인|용신|기신|희신|격국|조후|억부|통근|일간|일지|월지|십성|오행|합충/;
  var TAG_RE = /^(str:(weak|mid|strong|veryweak|verystrong)|root:(none|weak|firm)|g:(bi|sik|jae|gwan|in):(heavy|some|light|none)|dom:(bi|sik|jae|gwan|in)|pat:[가-힣()]{2,12}|gk:(bi|sik|jae|gwan|in|seong|part|pa)|u:(single|agree|conflict|bridge|jong|forced|prim:(eokbu|johu|tonggwan|gyeok|jehwa|jong))|yong:(bi|sik|jae|gwan|in|absent)|cl:(hot|cold|wet|dry|even)|rel:(dm-clash|day-clash|hyeong|wonjin|day-hap|stem-hap)|dj:(bi|sik|jae|gwan|in)|spouse:(heavy|none|mix)|tg:(pyeonjae|jeongjae):high|sex:[MF]|age:(senior|young))$/;
  var TEXT_KEYS = ['hook', 'core', 'life', 'conflict', 'advice'];
  // 문제 목록을 돌려준다(빈 목록 = 통과). 사용자에게 보이는 말로 쓴다.
  function validateRule(r) {
    var out = [], add = function (t) { out.push(t); };
    if (!r || typeof r !== 'object') return ['규칙 형식이 아닙니다'];
    if (!/^[a-z0-9][a-z0-9._-]{2,59}$/.test(r.id || '')) add('ID는 영문 소문자·숫자·._- 3~60자입니다');
    if (!CHAPTERS[r.chapter] || r.chapter === 'timeline_self_20') add('적용 장은 서사 엔진이 맡은 장이어야 합니다(전체 인생 흐름 장은 규칙 없이 대운으로 만들어요)');
    var all = r.all || [], any = r.any || [], none = r.none || [];
    if (!Array.isArray(all) || !Array.isArray(any) || !Array.isArray(none) || any.some(function (g) { return !Array.isArray(g) || !g.length; })) add('조건 형식이 올바르지 않습니다');
    else {
      if (all.length + any.length < 2) add('조건이 2개 이상이어야 합니다(복합 규칙)');
      all.concat(none, [].concat.apply([], any)).forEach(function (t) { if (!TAG_RE.test(t)) add('알 수 없는 조건: ' + t); });
      if (all.length + any.length + none.length > 12) add('조건은 12개 이하입니다');
    }
    if (!Number.isInteger(r.priority) || r.priority < 0 || r.priority > 200) add('우선순위는 0~200 사이 정수입니다');
    if (['strong', 'moderate'].indexOf(r.conf) < 0) add('근거 강도는 strong 또는 moderate 입니다');
    if (typeof r.basis !== 'string' || r.basis.length < 40 || r.basis.length > 500) add('명리 근거는 40~500자입니다');
    if (!Array.isArray(r.terms) || r.terms.some(function (t) { return typeof t !== 'string'; })) add('용어 목록이 올바르지 않습니다');
    TEXT_KEYS.forEach(function (k) {
      var t = r[k], nm = { hook: '후킹', core: '핵심 성향', life: '생활 사례', conflict: '갈등과 약점', advice: '조언' }[k];
      var min = k === 'hook' ? 15 : 25; if (typeof t !== 'string' || t.trim().length < min || t.length > 700) { add(nm + ' 문장은 ' + min + '~700자입니다'); return; }
      if (BAN.test(t)) add(nm + '에 금지 표현: ' + t.match(BAN)[0]);
      if (JARGON.test(t)) add(nm + '에 명리 용어(근거 펼쳐보기에서만 씁니다): ' + t.match(JARGON)[0]);
      if (/[<>{}]/.test(t)) add(nm + '에 쓸 수 없는 기호(< > { })가 있습니다');
    });
    if (typeof r.hook === 'string' && !/[?？]$/.test(r.hook.trim())) add('후킹은 질문으로 끝나야 합니다');
    return out;
  }
  var GEN = 1, published = null;
  // 기본 규칙(data) 위에 게시본을 덮는다. items: [{ id, ...fields }] — 기본 id 면 필드 덮어쓰기, 새 id 면 추가, on:false 면 끔
  function mergeRules(base, items) {
    var by = {}, order = [];
    base.forEach(function (r) { by[r.id] = Object.assign({}, r); order.push(r.id); });
    (items || []).forEach(function (it) {
      if (!it || !it.id) return;
      var next = Object.assign({ all: [], any: [], none: [], opposes: [], terms: [] }, by[it.id] || {}, it);
      if (validateRule(next).length) return;   // 검증을 통과하지 못한 게시본은 쓰지 않는다(기본 규칙 유지)
      if (!by[it.id]) order.push(it.id); by[it.id] = next;
    });
    return order.map(function (id) { return by[id]; });
  }
  function rules() { var D0 = D(); return published ? published : D0 ? D0.RULES : []; }
  function setPublished(items) { published = items && items.length ? mergeRules(D().RULES, items) : null; GEN++; }

  // ───────── 스위치 · 게시 규칙 받기 ─────────
  var remoteOn = null;
  function localFlag() { try { var f = root.MANTRA_FLAGS; if (f && f.lifeNarrative === true) return true; var h = root.location && root.location.hostname || ''; if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\blifeNarrative\b/.test(root.location.search || ''); } catch (e) { } return false; }
  function enabled() { return localFlag() || remoteOn === true; }
  // 스위치와 게시 규칙을 받은 뒤 이미 그려진 시범 장이 있으면 다시 그리게 알린다(viewer.js 가 듣는다)
  try {
    if (root.fetch && root.location && root.document) {
      var getJ = function (u) { return root.fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
      Promise.all([localFlag() ? Promise.resolve(null) : (root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); }) : getJ('/api/luck-flags')), getJ('/api/narrative-rules')]).then(function (x) {
        if (x[0]) remoteOn = x[0].lifeNarrative === true; if (x[0] && R.PremiumDepth && R.PremiumDepth.setRemote && R.PremiumDepth.setRemote(x[0].premiumDepth === true)) GEN++;
        if (x[1] && Array.isArray(x[1].pub) && x[1].pub.length) setPublished(x[1].pub);
        if (enabled() && root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('mantra:life-narrative'));
      });
    }
  } catch (e) { }
  function forChapter(c) {
    if (!enabled()) return null;
    var id = c && (c.editorialContractId || c.id), f = c && c.readingFeature; if (!CHAPTERS[id] || !f || !f.M || !f.ch) return null;
    try { return compose(f.M, f.ch, f.now || Date.now(), id); } catch (e) { return null; }
  }
  var api = { version: VERSION, CHAPTERS: CHAPTERS, STAGE: STAGE, profile: profile, periods: periods, arcOf: arcOf, compose: compose, forChapter: forChapter, enabled: enabled, validateRule: validateRule, mergeRules: mergeRules, rules: rules, setPublished: setPublished, TAG_RE: TAG_RE, newState: function () { return { rules: new Set(), sentences: new Set(), variant: {}, cache: {}, gen: GEN }; }, _reset: function (ch) { _state.delete(ch); } };
  R.LifeNarrative = api; root.MantraLifeNarrative = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
