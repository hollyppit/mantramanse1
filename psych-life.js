/* 심리 솔루션 × 삶의 사건(2026-12-16, 사용자 "시기별 스트레스와 감정 해석에 연애·결혼·이성 문제·관재·자식 문제 데이터를 연동·종합하고 솔루션도")
 *  · 만세력(상담자용) 심리 솔루션 탭 전용. 이 파일은 만세력 index.html 만 불러온다(상세풀이·고객 화면에는 내지 않는다).
 *  · 새 계산 없음: 결혼·자녀 판정(MantraMarriage), 가족·돈·일·몸·이동 판정(MantraLife), 어두운 내면·피해 판정(MantraShadow)이
 *    이미 뽑은 '해(年)'를 그대로 모아, 해마다 어떤 영역이 흔들리는지 → 그때 올라오는 스트레스·감정 → 마음 다루기·현실 대처로 정리한다.
 *  · 같은 해에 나쁜 사건 신호가 둘 이상 겹치면 '겹치는 해'로 따로 짚는다(스트레스가 몰리는 해).
 *  브라우저: window.MantraPsychLife
 */
(function (root) {
  'use strict';
  var VERSION = 'psych-life-1-2026-12-16';

  // 영역별 스트레스 해석과 솔루션. bad = 흔들리는 신호, good = 들어오는 기회(설렘·부담도 스트레스가 된다)
  var DOM = {
    love: { name: '연애·결혼', icon: '♥',
      bad: { stress: '관계가 흔들려 다툼·이별 고민이 커지는 해', emo: ['서운함', '불안', '외로움'],
        mind: '서운한 말을 바로 던지지 말고 "나는 ~해서 서운했어"로 바꿔 말하기. 하루 한 번 감정 일기로 내 몫과 상대 몫을 나눠 적기.',
        act: '큰 결정(헤어짐·동거·혼인신고)은 이 해에 서두르지 말고 석 달 두고 보기. 돈 문제는 관계와 섞지 않기.' },
      good: { stress: '인연·결혼 이야기가 들어오는 해 — 설렘과 함께 결정 부담', emo: ['설렘', '조급함'],
        mind: '좋은 기회일수록 "꼭 잡아야 한다"는 압박이 커져요. 결정 기준 세 가지(가치관·돈 습관·가족 관계)를 미리 적어 두기.',
        act: '소개·모임에 나가는 횟수를 늘리고, 상대 집안·돈 습관은 일찍 확인하기.' } },
    split: { name: '이혼·별거', icon: '⚡',
      bad: { stress: '부부 자리가 크게 흔들리는 해 — 별거·이혼 고민', emo: ['분노', '배신감', '허탈감'],
        mind: '화가 날 때 바로 결론 내리지 않기(24시간 규칙). 부부 상담이나 믿을 만한 제3자에게 말로 꺼내 정리하기.',
        act: '재산·양육 문제는 감정이 아니라 서류로. 혼자 결정하기 전에 법률 상담을 먼저 받아 보기.' },
      good: { stress: '새 인연(재혼)이 들어오는 해 — 지난 상처와 새 시작이 겹침', emo: ['기대', '두려움'],
        mind: '지난 관계에서 반복된 패턴 하나를 적고, 이번엔 다르게 할 한 가지를 정하기.',
        act: '자녀·재산 정리가 끝난 뒤에 새 관계를 공식화하기.' } },
    affair: { name: '이성 문제', icon: '✦',
      bad: { stress: '바깥 이성·유혹이 들어오는 해 — 들키면 관계·평판이 함께 흔들림', emo: ['들뜸', '죄책감', '의심'],
        mind: '들뜨는 마음을 "지금 관계에서 무엇이 비어 있나"를 보는 신호로 쓰기. 배우자 쪽 의심이 든다면 추궁보다 대화 시간을 먼저 늘리기.',
        act: '술자리·늦은 단둘 만남을 줄이고 연락은 공개된 자리에서. 회식 뒤 귀가 시간 정해 두기.' } },
    kid: { name: '자식', icon: '☘',
      bad: { stress: '자녀 일로 속 끓는 해 — 진로·건강·말썽 걱정', emo: ['걱정', '죄책감', '답답함'],
        mind: '아이 문제를 내 탓으로만 돌리지 않기. 걱정이 올라오면 "지금 내가 할 수 있는 것 / 없는 것"을 나눠 적기.',
        act: '잔소리 대신 정해진 대화 시간(주 1회) 만들기. 학교·병원 등 전문가 도움을 미리 받아 두기.' },
      good: { stress: '자녀 인연이 들어오는 해 — 임신·출산·양육 준비 부담', emo: ['기쁨', '부담감'],
        mind: '완벽한 부모가 되어야 한다는 생각을 내려놓기. 도움 받을 사람 목록을 미리 만들기.',
        act: '이 해 앞뒤로 집·돈·일 일정을 넉넉하게 비워 두기.' } },
    law: { name: '관재·송사', icon: '⚖',
      bad: { stress: '구설·소송·법적 다툼에 휘말리기 쉬운 해', emo: ['억울함', '분노', '불안'],
        mind: '억울함이 올라올 때 말·글로 바로 맞대응하지 않기(특히 메신저·SNS). 사실만 적은 기록을 따로 남기기.',
        act: '계약서·서명·보증은 이 해에 두 번 읽고 하루 미루기. 다툼이 생기면 초기에 변호사·노무사 상담. 운전·음주 단속 조심.' } },
    money: { name: '돈 손실', icon: '₩',
      bad: { stress: '돈이 크게 새거나 떼이기 쉬운 해 — 투자·동업·보증 사고', emo: ['초조함', '후회', '불신'],
        mind: '손실을 한 번에 만회하려는 마음이 가장 위험해요. "잃어도 되는 돈"의 상한을 미리 정해 두기.',
        act: '보증·돈 빌려주기·빚내서 투자는 이 해에 하지 않기. 큰 지출은 가족과 함께 결정하기.' } },
    work: { name: '직장·일', icon: '▲',
      bad: { stress: '윗사람과 부딪히거나 자리가 흔들리는 해 — 좌천·해고·퇴사 고민', emo: ['압박감', '억울함', '무력감'],
        mind: '평가를 나라는 사람 전체로 받아들이지 않기. 하루 끝에 잘한 일 하나 적기.',
        act: '윗사람 앞 말은 한 번 줄이고 기록·보고를 늘리기. 퇴사는 다음 자리를 정한 뒤에.' },
      good: { stress: '승진·자리가 올라가는 해 — 책임이 커지는 부담', emo: ['기대', '긴장'],
        mind: '새 자리에서 처음부터 다 잘하려 하지 않기. 석 달은 배우는 기간으로 잡기.',
        act: '시험·자격·승진 서류를 이 해에 맞춰 준비하기.' } },
    body: { name: '건강·사고', icon: '✚',
      bad: { stress: '다치거나 수술·입원 조심할 해 — 몸이 무너지면 마음도 같이 가라앉음', emo: ['불안', '예민함', '무기력'],
        mind: '몸이 보내는 신호(잠·식욕·두통)를 마음의 경고로 같이 보기. 쉬는 것을 게으름으로 여기지 않기.',
        act: '건강검진을 이 해 초에 당기고, 운전·운동·시술은 무리하지 않기.' } },
    move: { name: '이동·변화', icon: '➜',
      bad: { stress: '이사·이직·자리 이동이 생기는 해 — 낯선 환경 적응 스트레스', emo: ['들뜸', '불안정감'],
        mind: '바뀌는 것이 많을수록 매일 같은 일과 하나(산책·기도·운동)를 붙잡아 두기.',
        act: '옮길 거면 계획을 세워 먼저 움직이기 — 떠밀려 옮기면 손해가 커요.' } },
    mind: { name: '마음 건강', icon: '☾',
      bad: { stress: '신경이 예민해지고 혼자 곱씹다 가라앉기 쉬운 해', emo: ['우울', '불면', '예민함'],
        mind: '혼자 있는 밤 시간에 생각을 결론 내지 않기. 잠이 2주 넘게 무너지면 정신건강의학과 상담을 받기.',
        act: '술·자극적인 영상으로 푸는 습관을 줄이고, 낮에 햇빛 30분·몸 쓰는 일 늘리기.' } },
  };
  var ORDER = ['love', 'split', 'affair', 'kid', 'law', 'money', 'work', 'body', 'move', 'mind'];
  var SH_DOM = { crime: 'law', vsuit: 'law', vfraud: 'money', vlend: 'money', gamble: 'money', party: 'affair', unstable: 'mind', escape: 'mind' };

  function build(M, ch, sd, opt) {
    opt = opt || {};
    var now = opt.now || Date.now();
    var Y0 = M.yearPillarAt ? M.yearPillarAt(now).sajuYear : new Date(now).getFullYear(), Y1 = Y0 + 11;
    var by = (sd.birth && sd.birth.solarY) || 0;
    var mv = null, lv = null, sv = null;
    try { if (root.MantraMarriage) mv = root.MantraMarriage.build(M, ch, sd, { now: now }); } catch (e) { mv = null; }
    try { if (root.MantraLife) lv = root.MantraLife.build(M, ch, sd, { now: now }); } catch (e) { lv = null; }
    try { if (root.MantraShadow) sv = root.MantraShadow.build(M, ch, sd, { now: now }); } catch (e) { sv = null; }
    var map = {};
    var add = function (list, dom, kind, label, whyOf) {
      (list || []).forEach(function (y) {
        if (!y || !(y.y >= Y0 && y.y <= Y1)) return;
        var row = map[y.y] || (map[y.y] = { y: y.y, gz: '', items: [] });
        if (y.gz && !row.gz) row.gz = y.gz;
        var why = whyOf ? whyOf(y) : (y.why || []);
        var dup = row.items.filter(function (it) { return it.dom === dom && it.kind === kind; })[0];
        if (dup) { if (dup.labels.indexOf(label) < 0) dup.labels.push(label); why.forEach(function (w) { if (dup.why.indexOf(w) < 0) dup.why.push(w); }); return; }
        row.items.push({ dom: dom, kind: kind, labels: [label], why: why.slice() });
      });
    };
    if (mv) {
      add(mv.marry.years, 'love', 'good', '결혼 적기', function (y) { return y.care ? ['골라 만나기'] : []; });
      add(mv.marry.good, 'love', 'good', '인연·관계 길');
      add(mv.marry.bad, 'love', 'bad', '관계 위기');
      if (!opt.plain) {   // 2026-12-16 사용자 요청: 고객 화면(plain)엔 이혼·재혼 시기(해)를 넣지 않는다 — 만세력 상담자용만
        add(mv.remarry.divYears, 'split', 'bad', '이혼·별거 조심');
        add(mv.remarry.years, 'split', 'good', '재혼 인연');
      }
      if (!opt.plain) add(mv.affair && mv.affair.years, 'affair', 'bad', '바람 조심');   // 고객 화면(plain)에는 이성 문제 해를 넣지 않는다
      if (mv.age <= 45) add(mv.child.years, 'kid', 'good', '자녀 인연', function (y) { return y.sex === 'son' ? ['아들 기운'] : y.sex === 'dau' ? ['딸 기운'] : []; });
      add(mv.child.bad, 'kid', 'bad', '자식 걱정');
    }
    if (lv) {
      add(lv.money && lv.money.loss && lv.money.loss.years, 'money', 'bad', '큰 손실');
      add(lv.work && lv.work.fire, 'work', 'bad', '좌천·해고 조심');
      add(lv.work && lv.work.up, 'work', 'good', '승진·자리 오름');
      add(lv.body && lv.body.years, 'body', 'bad', '사고·수술 조심');
      add(lv.move && lv.move.years, 'move', 'bad', '이동·이사');
    }
    if (sv) sv.axes.forEach(function (a) { var d = SH_DOM[a.k]; if (d && (!opt.plain || a.hurt)) add(a.years, d, 'bad', a.label); });   // plain: 당하는 쪽(사기·떼임·구설)만
    // 간지 이름 채우기(결혼 판정 해에는 gz가 없다)
    var seun = []; try { seun = M.seunRange(ch, Y0, Y1) || []; } catch (e) { seun = []; }
    var years = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.y - b.y; });
    years.forEach(function (r) {
      if (!r.gz) { var s = seun.filter(function (x) { return x.year === r.y; })[0]; if (s && M.gzNameK) r.gz = M.gzNameK(s); }
      r.age = by ? r.y - by : null;
      r.items.sort(function (a, b) { return (a.kind === 'bad' ? 0 : 1) - (b.kind === 'bad' ? 0 : 1) || ORDER.indexOf(a.dom) - ORDER.indexOf(b.dom); });
      r.bad = r.items.filter(function (it) { return it.kind === 'bad'; }).length;
      r.good = r.items.length - r.bad;
      r.heavy = r.bad >= 3;   // 흔들림 영역 셋 이상(둘은 거의 모든 사람에게 한 번은 나와서 짚는 뜻이 없다)
      r.now = r.y === Y0;
    });
    // 영역별 요약: 앞으로 12년에 몇 번, 어느 해
    var doms = ORDER.map(function (d) {
      var bad = [], good = [];
      years.forEach(function (r) { r.items.forEach(function (it) { if (it.dom !== d) return; (it.kind === 'bad' ? bad : good).push(r.y); }); });
      return { dom: d, name: DOM[d].name, bad: bad, good: good };
    }).filter(function (x) { return x.bad.length || x.good.length; });
    // 구조로만 있는 신호(해는 안 뽑혔지만 원국에 뚜렷) — 솔루션 쪽에 함께 둔다
    var base = [];
    if (mv && mv.remarry && mv.remarry.lv === 'high') base.push({ dom: 'split', t: '원국에 부부 자리 변동이 큰 구조' });
    if (mv && mv.affair && mv.affair.lv === 'high') base.push({ dom: 'affair', t: '원국에 이성 문제가 생기기 쉬운 구조' });
    if (lv && lv.family) lv.family.forEach(function (a) { if (a.k === 'kid' && a.lv !== 'low') base.push({ dom: 'kid', t: a.label + ' — ' + (a.why[0] || '') }); });
    if (lv && lv.money && lv.money.loss && lv.money.loss.lv === 'high') base.push({ dom: 'money', t: '원국에 큰 손실 구조 뚜렷' });
    if (sv) sv.axes.forEach(function (a) { var d = SH_DOM[a.k]; if (d && a.lv === 'high') base.push({ dom: d, t: a.label + ' 성향 뚜렷' }); });
    return { version: VERSION, from: Y0, to: Y1, years: years, doms: doms, base: base, heavy: years.filter(function (r) { return r.heavy; }) };
  }

  var esc0 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var chip = function (it, esc) { return '<span class="pl-c ' + it.kind + '" title="' + esc(it.why.join(' · ')) + '"><i>' + DOM[it.dom].icon + '</i>' + esc(it.labels.join('·')) + '</span>'; };

  // 시기별 스트레스 구역에 넣는 ④ 블록: 해마다 사건 칩 + 펼치면 영역별 스트레스·감정·솔루션
  function timeHtml(v, o) {
    o = o || {}; var esc = o.esc || esc0;
    if (!v || !v.years.length) return '<h3 class="psy-sub">④ 삶의 사건과 스트레스 — ' + (v ? v.from + '~' + v.to : '') + '년</h3><p class="psy-small">앞으로 12년 안에 연애·결혼·자식·관재·돈·직장·건강 쪽으로 뚜렷한 사건 신호가 뽑히지 않았어요.</p>';
    var strip = '<div class="pl-strip">' + v.years.map(function (r) {
      return '<a href="#pl-' + r.y + '" class="pl-y' + (r.heavy ? ' heavy' : '') + (r.now ? ' now' : '') + '" data-pl-go="pl-' + r.y + '"><b>' + r.y + '</b>' +
        r.items.map(function (it) { return '<i class="' + it.kind + '" title="' + esc(DOM[it.dom].name) + '">' + DOM[it.dom].icon + '</i>'; }).join('') + '</a>';
    }).join('') + '</div><p class="pl-key"><span class="pl-c bad"><i>●</i>흔들림</span><span class="pl-c good"><i>●</i>들어옴</span><span class="pl-c heavy">겹치는 해</span></p>';
    var rows = v.years.map(function (r) {
      var body = r.items.map(function (it) {
        var d = DOM[it.dom], s = d[it.kind] || d.bad;
        return '<div class="pl-it ' + it.kind + '"><p class="pl-h"><b>' + d.icon + ' ' + esc(d.name) + '</b> · ' + esc(it.labels.join('·')) + (it.why.length ? ' <span class="pl-why">(' + esc(it.why.join(' · ')) + ')</span>' : '') + '</p>' +
          '<p class="pl-st">' + esc(s.stress) + '</p><div class="pl-emo">' + s.emo.map(function (e) { return '<span>' + esc(e) + '</span>'; }).join('') + '</div>' +
          '<div class="pl-sol"><p><span class="lbl">마음 다루기</span>' + esc(s.mind) + '</p><p><span class="lbl">현실 대처</span>' + esc(s.act) + '</p></div></div>';
      }).join('');
      var heavy = r.heavy ? '<p class="pl-heavy"><b>스트레스가 겹치는 해</b> — ' + esc(r.items.filter(function (it) { return it.kind === 'bad'; }).map(function (it) { return DOM[it.dom].name; }).join(', ')) +
        '가 한 해에 몰려요. 한 번에 다 풀려 하지 말고 가장 급한 하나만 먼저 정리하세요. 잠·식사·운동 같은 기본 일과를 지키는 것이 이 해의 첫 번째 솔루션이에요.</p>' : '';
      return '<details class="psy-row pl-row' + (r.now ? ' psy-now' : '') + '" id="pl-' + r.y + '"' + (r.now || r.heavy ? ' open' : '') + '><summary><div class="psy-rh">' + r.y + '년 <span class="gz">' + esc(r.gz) + (r.age != null ? ' · ' + r.age + '세' : '') + '</span>' +
        (r.heavy ? '<span class="psy-lv hi">겹침</span>' : '') + (r.now ? '<span class="psy-lv hi">올해</span>' : '') + '</div><div class="pl-cs">' + r.items.map(function (it) { return chip(it, esc); }).join('') + '</div></summary>' + heavy + body + '</details>';
    }).join('');
    return '<h3 class="psy-sub">④ 삶의 사건과 스트레스 — ' + v.from + '~' + v.to + '년</h3>' +
      '<p class="psy-small">결혼·자녀 판정, 가족·돈·일·몸 판정, 어두운 내면·피해 판정이 뽑은 해를 한데 모았어요. 해마다 흔들리는 영역과 그때 올라오는 감정, 마음 다루기·현실 대처를 함께 적었어요.</p>' + strip + rows;
  }

  // 세운 줄(②)에 붙이는 한 줄: 그 해 사건 칩
  function yearChips(v, year, o) {
    var esc = (o && o.esc) || esc0; if (!v) return '';
    var r = v.years.filter(function (x) { return x.y === year; })[0]; if (!r) return '';
    return '<p><span class="lbl">이 해의 사건</span></p><div class="pl-cs">' + r.items.map(function (it) { return chip(it, esc); }).join('') + '</div>';
  }

  // 대운 줄(①)에 붙이는 한 줄: 그 10년 안(앞으로 12년과 겹치는 만큼) 사건이 든 해
  function rangeChips(v, y0, y1, o) {
    var esc = (o && o.esc) || esc0; if (!v) return '';
    var rs = v.years.filter(function (x) { return x.y >= y0 && x.y < y1; }); if (!rs.length) return '';
    return '<p><span class="lbl">이 대운의 사건</span></p><div class="pl-cs">' + rs.map(function (r) {
      return '<a href="#pl-' + r.y + '" data-pl-go="pl-' + r.y + '" class="pl-c' + (r.heavy ? ' heavy' : r.bad ? ' bad' : ' good') + '">' + r.y + ' ' + r.items.map(function (it) { return DOM[it.dom].icon; }).join('') + '</a>';
    }).join('') + '</div><p class="psy-small" style="margin:2px 0 0">해를 누르면 ④에서 그 해의 스트레스·솔루션을 펼쳐요.</p>';
  }

  // 심리 솔루션 구역에 넣는 영역별 솔루션 카드
  function solHtml(v, o) {
    o = o || {}; var esc = o.esc || esc0; if (!v || (!v.doms.length && !v.base.length)) return '';
    var ds = {};
    v.doms.forEach(function (d) { ds[d.dom] = { bad: d.bad, good: d.good, base: [] }; });
    v.base.forEach(function (b) { (ds[b.dom] = ds[b.dom] || { bad: [], good: [], base: [] }).base.push(b.t); });
    var keys = ORDER.filter(function (k) { return ds[k]; });
    var cards = keys.map(function (k) {
      var d = DOM[k], x = ds[k], s = x.bad.length || x.base.length || !d.good ? d.bad : d.good;
      var when = (x.bad.length ? '<span class="pl-c bad">흔들림 ' + x.bad.join('·') + '</span>' : '') + (x.good.length ? '<span class="pl-c good">들어옴 ' + x.good.join('·') + '</span>' : '');
      return '<div class="pl-sc"><p class="pl-h"><b>' + d.icon + ' ' + esc(d.name) + '</b></p>' + (when ? '<div class="pl-cs">' + when + '</div>' : '') +
        (x.base.length ? '<p class="psy-small" style="margin:2px 0">' + esc(x.base.join(' · ')) + '</p>' : '') +
        '<p><span class="lbl">마음</span>' + esc(s.mind) + '</p><p><span class="lbl">현실</span>' + esc(s.act) + '</p></div>';
    }).join('');
    var heavy = v.heavy.length ? '<p class="pl-heavy"><b>스트레스가 몰리는 해: ' + v.heavy.map(function (r) { return r.y; }).join('·') + '</b> — 이 해들은 큰 결정(이혼·퇴사·투자·이사)을 겹쳐 내리지 말고 하나씩, 상담·검진을 미리 잡아 두세요.</p>' : '';
    return '<div class="pl-solw"><p class="psy-solh">삶의 영역별 솔루션</p>' + heavy + '<div class="pl-scs">' + cards + '</div></div>';
  }

  var CSS = '.pl-strip{display:flex;gap:6px;overflow-x:auto;padding:4px 0 6px;scrollbar-width:thin}.pl-y{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:52px;padding:6px 6px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:inherit;text-decoration:none;font-size:.8rem}' +
    '.pl-y b{font-size:.82rem}.pl-y i{font-style:normal;font-size:.8rem;line-height:1}.pl-y i.bad{color:#C2412D}.pl-y i.good{color:#2E8B57}.pl-y.heavy{border-color:#C2412D;background:#FDF1EE}.pl-y.now{box-shadow:0 0 0 2px var(--accent) inset}' +
    '.pl-key{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px}.pl-cs{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0 2px}.pl-c{display:inline-flex;align-items:center;gap:3px;font-size:.75rem;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--surface-2);color:var(--ink-2)}' +
    '.pl-c i{font-style:normal}a.pl-c{text-decoration:none}.pl-c.bad{background:#FBE7E2;color:#A3321F}.pl-c.good{background:#E3F3EA;color:#1F6E43}.pl-c.heavy{background:#C2412D;color:#fff}' +
    '.pl-it{border-top:1px dashed var(--line);padding:8px 0 4px}.pl-it:first-of-type{border-top:0}.pl-h{margin:0 0 2px}.pl-why{color:var(--ink-3);font-size:.78rem;font-weight:400}.pl-st{color:var(--ink-1,inherit)}' +
    '.pl-emo{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0}.pl-emo span{font-size:.75rem;padding:1px 8px;border-radius:999px;border:1px solid var(--line);color:var(--ink-2)}' +
    '.pl-sol{background:var(--surface-2);border-radius:10px;padding:6px 10px;margin:4px 0}.pl-heavy{background:#FDF1EE;border-left:3px solid #C2412D;border-radius:8px;padding:8px 10px;font-size:.85rem;line-height:1.6;margin:8px 0}' +
    '.pl-solw{margin-top:14px}.pl-scs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px}.pl-sc{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface)}.pl-sc p{margin:4px 0;font-size:.85rem;line-height:1.6}.pl-sc .lbl{font-size:.75rem;color:var(--ink-3);margin-right:6px;font-weight:700}' +
    '@media(max-width:640px){.pl-scs{grid-template-columns:1fr}.pl-y{min-width:48px}}';
  function injectCss() { try { var d = root.document; if (!d || d.getElementById('pl-style')) return; var s = d.createElement('style'); s.id = 'pl-style'; s.textContent = CSS; d.head.appendChild(s); } catch (e) { } }
  if (root.document && !root.__plBound) {
    root.__plBound = true;
    root.document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest('[data-pl-go]'); if (!t) return; e.preventDefault();
      var el = root.document.getElementById(t.getAttribute('data-pl-go')); if (!el) return; el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  root.MantraPsychLife = { build: build, timeHtml: timeHtml, yearChips: yearChips, rangeChips: rangeChips, solHtml: solHtml, injectCss: injectCss, DOM: DOM, VERSION: VERSION };
})(typeof window !== 'undefined' ? window : globalThis);
