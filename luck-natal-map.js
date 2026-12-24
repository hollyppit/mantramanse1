/* 원국 ↔ 운 작용 지도(2026-12-12) — 만세력 운세 흐름 탭·원국 탭, 표시 전용
 *  사용자 요청: 원국 여덟 글자와 대운·세운·월운 글자를 나란히 놓고, 어느 글자끼리 어떤 작용(합·충·형…)이 생기는지 선으로 잇고 작용별로 풀이.
 *  · 판정: 엔진 relationsAmong 그대로(원국 + 운 세 기둥을 한 번에 넣고, 원국 글자와 운 글자가 둘 다 들어간 작용만). 새 규칙 없음.
 *  · 그림: 명식 나란히 보기(compat-natal.js)와 같은 방식 — 천간 작용은 위, 지지 작용은 아래. 합 파랑 · 충·천간충 빨강 · 형·원진 빨강 점선.
 *    스타일(nc-*)도 compat-natal.js 것을 그대로 쓴다(같은 페이지에서 항상 불러온다).
 *  · 풀이: 작용 종류의 운 쪽 뜻 + 건드린 원국 자리의 뜻 한 줄. 만세력은 상담자용이라 명리 용어 그대로.
 *  브라우저: window.MantraLuckNatalMap · Node: module.exports
 */
(function (root) {
  'use strict';
  var VERSION = 'luck-natal-map-5-2026-12-24';
  var POS = ['hour', 'day', 'month', 'year'], POS_L = { hour: '시', day: '일', month: '월', year: '년' };
  var LUCK = ['daeun', 'seun', 'wolun'], LUCK_L = { daeun: '대운', seun: '세운', wolun: '월운' };
  var GOOD = { '천간합': 1, '육합': 1, '삼합': 1, '반합': 1, '방합': 1 }, BAD = { '충': 1, '형': 1, '원진': 1, '천간충': 1 };
  var EV = ['wood', 'fire', 'earth', 'metal', 'water'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toneOf = function (type) { return GOOD[type] ? 'good' : BAD[type] ? 'bad' : 'other'; };
  // 운이 들어와 생기는 작용의 뜻(짧게)
  var NOTE = {
    '충': '자리가 흔들려 바뀜 — 이동·변동·이별·새 출발',
    '천간충': '생각·방침이 부딪침 — 결정 번복·의견 마찰',
    '형': '눌리고 다툼 — 소송·수술·규정 문제 조심',
    '파': '일이 틀어짐 — 약속·계획 어긋남',
    '해': '서운함·방해 — 가까운 사이 오해',
    '원진': '미운 정 — 이유 없는 짜증·애증',
    '귀문관': '예민해짐 — 신경 과민·불면, 직감은 날카로움',
    '육합': '묶이고 어울림 — 인연·계약·협력, 대신 그 자리 기운이 묶임',
    '천간합': '뜻이 맞아 손잡음 — 제안·협업, 대신 그 기운이 묶임',
    '삼합': '힘이 한 오행으로 모임 — 그 오행의 일이 크게 움직임',
    '반합': '힘이 한쪽으로 모이기 시작 — 그 오행의 일이 움직임',
    '방합': '같은 계절 기운이 뭉침 — 그 오행이 세짐'
  };
  // 원국 자리의 뜻(천간·지지)
  var PLACE = {
    'hour.stem': '자녀·결과·말년 계획', 'hour.branch': '자녀·아랫사람·말년',
    'day.stem': '나 자신', 'day.branch': '배우자·집·몸',
    'month.stem': '일·사회 활동', 'month.branch': '일터·부모·생활 기반',
    'year.stem': '윗사람·바깥 평판', 'year.branch': '조상·윗사람·바깥 환경'
  };

  // 자리 무게(2026-12-12): 월지(격·계절) > 일지(배우자·몸)·일간(나) > 월간 > 연주·시주. 운끼리 작용은 2
  var WEIGHT = { 'month.branch': 4, 'day.branch': 3, 'day.stem': 3, 'month.stem': 2, 'year.stem': 1, 'year.branch': 1, 'hour.stem': 1, 'hour.branch': 1 };
  var HAP_T = { '육합': 1, '삼합': 1, '반합': 1, '방합': 1 };
  var EL_K = ['목', '화', '토', '금', '수'];
  var NOTE_LUCK = {
    '충': '운끼리 부딪침 — 그 시기에 큰 방향 전환·변동', '천간충': '운끼리 생각이 맞섬 — 계획이 자주 바뀜',
    '형': '운끼리 마찰 — 일이 꼬이고 다툼', '원진': '운끼리 거슬림 — 괜한 짜증·애증',
    '육합': '운끼리 손잡음 — 두 운의 힘이 한 방향으로', '천간합': '운끼리 뜻이 맞음 — 두 운의 힘이 한 방향으로',
    '삼합': '운끼리 힘이 한 오행으로 모임', '반합': '운끼리 힘이 한쪽으로 모이기 시작', '방합': '운끼리 같은 계절 기운이 뭉침'
  };
  // 오행의 통합 용신 역할(엔진 ch.unified): good=용신·희신, bad=기신·구신, null=한신·모름
  function roleOf(ch, el) {
    var u = ch.unified; if (!u || el == null) return null;
    if (el === u.yong) return { k: 'good', t: '용신' }; if (el === u.hee) return { k: 'good', t: '희신' };
    if (el === u.gi) return { k: 'bad', t: '기신' }; if (el === u.gu) return { k: 'bad', t: '구신' };
    return null;
  }
  function glyphEl(M, p, kind) { return !p ? null : kind === 'stem' ? M.stemEl(p.s) : M.BR_EL[p.b]; }
  // 좋고 나쁨 판단: 충·형은 '무엇이 깨지는가'(필요한 기운이면 조심, 해로운 기운이면 오히려 풀림), 합은 '합해서 무슨 기운이 되는가'
  //  충이 다른 합에 함께 묶여 있으면 탐합망충(합을 탐해 충을 잊음)으로 약해짐을 붙인다. 엔진 판정은 그대로, 표시용 해석만.
  function judge(M, ch, luck, r, all) {
    var bad = r.type === '충' || r.type === '천간충' || r.type === '형' || r.type === '원진', out = { k: null, t: '' };
    if (bad) {
      var tg = r.n.length ? r.n.map(function (k) { return glyphEl(M, ch.pillars[k], r.kind); }) : [glyphEl(M, luck[r.l[0]], r.kind)];
      var ro = tg.map(function (e) { return { e: e, r: roleOf(ch, e) }; });
      var g = ro.filter(function (x) { return x.r && x.r.k === 'good'; })[0], b = ro.filter(function (x) { return x.r && x.r.k === 'bad'; })[0];
      var who = r.n.length ? '' : (LUCK_L[r.l[0]] + ' 쪽 ');
      var hit = r.type === '충' || r.type === '천간충';
      if (g) out = { k: 'care', t: who + (hit ? '깨지는' : '시달리는') + ' 글자가 필요한 기운(' + EL_K[g.e] + '·' + g.r.t + ')이라 손해 보기 쉬워요' };
      else if (b && ro.every(function (x) { return !x.r || x.r.k === 'bad'; })) out = { k: 'ease', t: who + (hit ? '깨지는' : '건드려지는') + ' 글자가 해로운 기운(' + EL_K[b.e] + '·' + b.r.t + ')이라, 흔들려도 결과는 좋은 쪽이에요' };
      if (r.type === '충' && r.kind === 'branch') {
        var mem = r.members, tie = all.filter(function (x) { return x !== r.raw && HAP_T[x.type] && x.members.some(function (m) { return mem.indexOf(m) >= 0; }); })[0];
        if (tie) out = { k: out.k === 'care' ? 'soft' : out.k, t: (out.t ? out.t + '. ' : '') + '다만 ' + tie.name + '에 함께 묶여 있어 흔들림은 약해요(탐합망충)' };
      }
    } else if (r.el != null && r.tone === 'good') {
      var re = roleOf(ch, r.el);
      if (re && re.k === 'good') out = { k: 'help', t: '합해서 생기는 ' + EL_K[r.el] + ' 기운이 필요한 기운(' + re.t + ')이라 도움이 돼요' };
      else if (re && re.k === 'bad') out = { k: 'care', t: '합해서 생기는 ' + EL_K[r.el] + ' 기운이 해로운 기운(' + re.t + ')이라, 좋아 보여도 부담이 커요' };
      if ((r.type === '천간합' || r.type === '육합') && r.n.length && (!re || re.k !== 'good')) {
        var nb = r.n.map(function (k) { return glyphEl(M, ch.pillars[k], r.kind); }).filter(function (e) { var x = roleOf(ch, e); return x && x.k === 'good'; })[0];
        if (nb != null) out = { k: out.k || 'care', t: (out.t ? out.t + '. ' : '') + '필요한 기운(' + EL_K[nb] + ') 글자가 합에 묶여 제 역할을 덜 해요' };
      }
    }
    return out;
  }
  // 원국 + 운 기둥(luck: {daeun, seun, wolun} 중 있는 것)의 작용 — 원국 글자와 운 글자가 함께 든 것 + 운끼리(원국 글자 없이 운 둘 이상) 작용
  function relsOf(M, ch, luck) {
    var items = [];
    POS.forEach(function (k) { if (ch.pillars[k]) items.push({ id: 'n.' + k, s: ch.pillars[k].s, b: ch.pillars[k].b }); });
    LUCK.forEach(function (k) { var p = luck && luck[k]; if (p && p.s != null) items.push({ id: 'l.' + k, s: p.s, b: p.b }); });
    var out = [], all = M.relationsAmong(items) || [];
    all.forEach(function (r) {
      var n = r.members.filter(function (m) { return m[0] === 'n'; }).map(function (m) { return m.slice(2); });
      var l = r.members.filter(function (m) { return m[0] === 'l'; }).map(function (m) { return m.slice(2); });
      var luckOnly = !n.length && l.length >= 2;
      if (!luckOnly && (!n.length || !l.length)) return;
      var o = { type: r.type, name: r.name, kind: r.kind, tone: toneOf(r.type), n: n, l: l, el: r.el, members: r.members, raw: r, luckOnly: luckOnly };
      o.w = luckOnly ? 2 : Math.max.apply(null, n.map(function (k) { return WEIGHT[k + '.' + r.kind] || 1; }));
      o.j = judge(M, ch, luck || {}, o, all);
      out.push(o);
    });
    return out;
  }
  // ── 숨은 작용(지장간, 2026-12-13 사용자 요청) ── 통근·투출·명암합·암합. 여기(餘氣)는 힘이 약해 뺀다. 지장간끼리 충은 지지충과 겹쳐 뺀다.
  //  핵심(일간·월지·일지가 낀 것)만 그림·목록, 나머지는 개수만. 판단·점수에는 넣지 않는다(표시 전용).
  var STEM_JONG = { 甲: 1, 乙: 1, 丙: 1, 丁: 1, 庚: 1, 辛: 1, 壬: 1 };   // 갑·을·병·정·경·신·임은 받침 있음
  var sj = function (w, a, b) { var m = String(w).match(/^(.)/); return w + (m && STEM_JONG[m[1]] ? a : b); };
  var HID_CORE = { 'day.stem': 1, 'month.branch': 1, 'day.branch': 1 };
  var HAP2 = { '0-5': 1, '1-6': 1, '2-7': 1, '3-8': 1, '4-9': 1 };
  function hidStems(M, b) { var L = M.hiddenLabels(b); return M.JIJANGGAN[b].map(function (s, i) { return { s: s, d: L[i] }; }).filter(function (x) { return x.d !== '여기'; }); }
  function hiddenRels(M, ch, luck) {
    var d = ch.pillars.day.s, out = [], seen = {}, tgOf = function (s) { return M.tenGod(d, s); }, sex = ch.gender || (ch.input && ch.input.gender);
    var grp = function (s) { var g = GRP[tgOf(s)]; return g ? g + '(' + gMean(g, sex) + ')' : ''; };
    var add = function (o) {
      // 같은 운·같은 작용·같은 원국 글자(예: 월지·일지가 둘 다 卯)는 한 줄로 묶는다(2026-12-13 사용자: 겹침 정리)
      if (o.hf) { var mk = o.type + '|' + o.l.join() + '|' + o.name + '|' + o.glyph + '|' + o.key.split('.')[1], m = seen['m:' + mk];
        if (m) { if (m.n.indexOf(o.n[0]) < 0) { m.n.push(o.n[0]); m.n.sort(function (a, b) { return POS.indexOf(b) - POS.indexOf(a); }); m.members = m.n.map(function (x) { return 'n.' + x; }).concat(m.l.map(function (x) { return 'l.' + x; })); m.core = m.core || !!HID_CORE[o.key]; var pkS = m.n.map(function (x) { return POS_L[x]; }).join('·'); m.head = m.hf(pkS); m.mech = m.mf(pkS); } return; }
        seen['m:' + mk] = o; o.head = o.hf(POS_L[o.n[0]]); o.mech = o.mf(POS_L[o.n[0]]); }
      var k = o.type + '|' + o.n.join() + '|' + o.l.join() + '|' + o.name; if (seen[k]) return; seen[k] = 1; o.kind = 'hidden'; o.tone = 'hid'; o.w = 2; o.members = o.n.map(function (x) { return 'n.' + x; }).concat(o.l.map(function (x) { return 'l.' + x; })); o.core = !!HID_CORE[o.key]; out.push(o); };
    LUCK.forEach(function (lk) {
      var p = luck && luck[lk]; if (!p || p.s == null) return; var LN = LUCK_L[lk];
      POS.forEach(function (k) {
        var q = ch.pillars[k]; if (!q) return; var pk = POS_L[k];
        hidStems(M, q.b).forEach(function (h) {
          var S = M.STEM[p.s], X = M.STEM[h.s], B = M.BR[q.b], GL = B;
          var hf = function (pk) { return LN + ' ' + S + '(' + tgOf(p.s) + ') → ' + pk + '지 ' + B + ' 속 ' + X + '(' + h.d + ')'; };
          if (h.s === p.s) add({ type: '투출', name: '투출 ' + X, n: [k], l: [lk], key: k + '.branch', g: GRP[tgOf(h.s)], glyph: GL, hf: hf, mf: function (pk) { return '투출. 원국 ' + pk + '지 ' + B + ' 속에 숨어 있던 ' + sj(X + '(' + tgOf(h.s) + ')', '이', '가') + ' ' + LN + ' 천간으로 드러납니다. 속에 있던 ' + grp(h.s) + ' 일이 겉으로 튀어나와 실제 사건이 됩니다.'; } });
          else if (M.stemEl(h.s) === M.stemEl(p.s)) add({ type: '통근', name: '통근 ' + S, n: [k], l: [lk], key: k + '.branch', g: GRP[tgOf(p.s)], glyph: GL, hf: hf, mf: function (pk) { return '통근. 들어오는 ' + sj(S + '(' + tgOf(p.s) + ')', '이', '가') + ' 원국 ' + pk + '지 ' + B + '에 뿌리를 둡니다. 뿌리가 있어 이 운의 ' + grp(p.s) + ' 작용이 말로 끝나지 않고 실제 힘을 씁니다.'; } });
          var hk = Math.min(h.s, p.s) + '-' + Math.max(h.s, p.s);
          if (HAP2[hk]) add({ type: '명암합', name: S + X + '명암합', n: [k], l: [lk], key: k + '.branch', glyph: GL, hf: hf, mf: function (pk) { return '명암합. 드러난 ' + sj(S + '(' + tgOf(p.s) + ')', '과', '와') + ' 원국 ' + pk + '지 ' + B + ' 속 ' + sj(X + '(' + tgOf(h.s) + ')', '이', '가') + ' 몰래 합합니다. 겉으로 안 보이는 인연·이면 계약·속마음의 끌림으로 나타납니다.'; } });
        });
        hidStems(M, p.b).forEach(function (h) {
          var S = M.STEM[q.s], X = M.STEM[h.s], B = M.BR[p.b], tg = k === 'day' ? '일간' : tgOf(q.s), GL = S + tg;   // 일간과 월간이 같은 글자여도 따로(십신이 다름)
          var hf = function (pk) { return pk + '간 ' + S + '(' + tg + ') ← ' + LN + ' ' + B + ' 속 ' + X + '(' + h.d + ')'; };
          if (M.stemEl(h.s) === M.stemEl(q.s)) add({ type: '통근', name: '통근 ' + S, n: [k], l: [lk], key: k + '.stem', g: k === 'day' ? '나' : GRP[tgOf(q.s)], glyph: GL, hf: hf, mf: function (pk) { return '통근. 원국 ' + pk + '간 ' + sj(S + '(' + tg + ')', '이', '가') + ' 들어오는 ' + B + ' 속 ' + X + '에 뿌리를 얻습니다. ' + (k === 'day' ? '일간이 뿌리를 얻어 버티는 힘이 커집니다(신강 쪽으로).' : '그 ' + grp(q.s) + ' 기운이 힘을 받아 살아납니다.'); } });
          var hk = Math.min(h.s, q.s) + '-' + Math.max(h.s, q.s);
          if (HAP2[hk]) add({ type: '명암합', name: S + X + '명암합', n: [k], l: [lk], key: k + '.stem', glyph: GL, hf: hf, mf: function (pk) { return '명암합. 원국 ' + pk + '간 ' + sj(S + '(' + tg + ')', '과', '와') + ' ' + LN + ' ' + B + ' 속 ' + sj(X + '(' + tgOf(h.s) + ')', '이', '가') + ' 몰래 합합니다. ' + (k === 'day' ? '내가 겉으로 드러나지 않는 인연·제안에 끌리기 쉽습니다.' : '겉으로 안 보이는 인연·이면 계약으로 나타납니다.'); } });
        });
      });
    });
    var A = root.MantraAmhap;
    if (A && A.luck) {
      try {
        var lay = LUCK.filter(function (k) { return luck && luck[k] && luck[k].s != null; }).map(function (k) { return { level: k, s: luck[k].s, b: luck[k].b, label: LUCK_L[k] }; });
        A.luck(M, ch, lay).forEach(function (r) {
          if (r.source === 'luck-luck' || !r.positions || !r.positions[0]) return; var lv = r.positions[0][0], pos = r.positions[0][1]; if (!POS_L[pos] || !LUCK_L[lv]) return;
          add({ type: '암합', name: r.branchA + r.branchB + '암합', n: [pos], l: [lv], key: pos + '.branch', head: LUCK_L[lv] + ' ' + r.branchA + ' 속 ' + r.hiddenStemA + ' ↔ ' + POS_L[pos] + '지 ' + r.branchB + ' 속 ' + r.hiddenStemB,
            mech: '암합. ' + r.branchA + ' 속 ' + sj(r.hiddenStemA, '과', '와') + ' ' + r.branchB + ' 속 ' + sj(r.hiddenStemB, '이', '가') + ' 지장간끼리 합합니다(' + r.combination + '). 비밀스러운 관계나 뒤에서 오가는 일로, 겉으로는 잘 드러나지 않습니다.' });
        });
      } catch (e) { }
    }
    return out;
  }
  // ── 종합 판단(2026-12-13 사용자: 현실에서 어떻게 드러나는지 종합) ── 작용별 판단(용신 기준)·현실 줄을 모아 한 상자로
  var HID_REAL = { 투출: function (g) { return { 나: '', 비겁: '숨어 있던 경쟁·동료 문제가 겉으로 드러나요', 식상: '속으로만 품던 재주·하고 싶던 일이 실제로 시작돼요', 재성: '숨어 있던 돈 문제·기회가 실제 거래로 드러나요', 관성: '미뤄 두던 직장·책임 문제가 겉으로 드러나요', 인성: '준비해 둔 문서·자격·도움이 실제로 쓰여요' }[g] || ''; } };
  function synth(M, ch, luck, R, HR) {
    var sc = 0, items = [], move = 0, bind = 0;
    R.forEach(function (r) {
      if (r.tone === 'other' || r.luckOnly && r.w < 2) return;
      if ((r.type === '충' || r.type === '천간충') && r.w >= 3) move++;
      if (r.tone === 'good' && r.w >= 3) bind++;
      var k = r.j && r.j.k; if (!k) return;
      var v = k === 'help' || k === 'ease' ? 1 : k === 'soft' ? -0.5 : -1; sc += v * r.w;
      var cs = null; try { cs = consult(M, ch, luck, r); } catch (e) { cs = null; }
      var real = cs && cs.lines.filter(function (x) { return x.k === '현실'; })[0];
      if (real) items.push({ w: r.w * (r.luckOnly ? 0.6 : 1), good: v > 0, t: real.t });
    });
    var seen = {}; items = items.sort(function (a, b) { return b.w - a.w; }).filter(function (x) { var k = x.t.split('.')[0]; if (seen[k]) return false; seen[k] = 1; return true; });
    var lead = sc >= 2 ? '도움이 되는 작용이 더 큰 시기입니다.' : sc <= -2 ? '조심할 작용이 더 큰 시기입니다.' : '도움과 조심이 섞여 있는 시기입니다.';
    var mood = move && bind ? ' 핵심 자리가 흔들리면서 동시에 새로 묶이는 일도 있어, 자리를 옮기며 새 인연·계약을 맺는 모양으로 나타나기 쉽습니다.' : move ? ' 핵심 자리가 흔들려 이동·변동이 먼저 눈에 띕니다.' : bind ? ' 핵심 자리에 합이 들어 사람·계약으로 묶이는 일이 먼저 눈에 띕니다.' : '';
    var good = items.filter(function (x) { return x.good; }).slice(0, 2), bad = items.filter(function (x) { return !x.good; }).slice(0, 2);
    var hid = (HR || []).filter(function (r) { return r.core; }), tu = hid.filter(function (r) { return r.type === '투출' && HID_REAL.투출(r.g); })[0], root0 = hid.filter(function (r) { return r.type === '통근' && r.key === 'day.stem'; })[0], am = hid.filter(function (r) { return r.type === '암합' || r.type === '명암합'; })[0];
    var hl = []; if (tu) hl.push(HID_REAL.투출(tu.g)); if (root0) hl.push('일간이 운에 뿌리를 얻어 버티는 힘이 붙어요'); if (am) hl.push('겉으로 안 보이는 인연·제안이 뒤에서 오가요');
    if (!good.length && !bad.length && !hl.length && !mood) return '';
    var li = function (lab, arr, cls) { return arr.length ? '<div class="' + cls + '"><dt>' + lab + '</dt><dd>' + arr.map(function (x) { return '<span>' + esc(x.t || x) + '</span>'; }).join('') + '</dd></div>' : ''; };
    return '<div class="ln-syn"><div class="ln-syn-h"><b>종합 판단</b> · 현실에서 이렇게 드러나요</div><p class="ln-syn-lead">' + esc(lead + mood) + '</p><dl class="ln-syn-l">'
      + li('조심', bad, 'ln-syn-bad') + li('도움', good, 'ln-syn-good') + li('숨은 흐름', hl.map(function (t) { return t + '.'; }), 'ln-syn-hid') + '</dl></div>';
  }
  // 일진 캘린더용 숨은 작용 쉬운 말(2026-12-13 사용자: 사용자 입장에서 알아듣기 쉽게). 명리 용어·좋고 나쁨 없이 생활 말로
  var G_PLAIN = { 나: '나 자신', 비겁: '친구·동료 같은 내 편', 식상: '표현·재주', 재성: '돈·현실 감각', 관성: '일·책임', 인성: '배움·도움' };
  function hidPlain(r, nm) {
    nm = nm || LUCK_L; var who = r.l.map(function (k) { return nm[k] || LUCK_L[k]; }).join('·'), side = r.key.split('.')[1];
    var pl = r.n.map(function (k) { return PL_SHORT[k + '.' + side]; }).filter(Boolean), place = pl.join(', ');
    if (!place) return null;
    var g = G_PLAIN[r.g] || '';
    if (r.type === '투출' && g) return { h: '숨은 기운이 드러남', t: place + ' 속에 숨어 있던 ' + g + ' 기운이 ' + who + '에 겉으로 드러나요. 속으로만 품고 있던 일이 실제로 시작되기 쉬워요.' };
    if (r.type === '통근' && side === 'stem' && r.n[0] === 'day') return { h: '버티는 힘이 붙음', t: jo2(who, '이', '가') + ' 나와 같은 기운을 품고 있어요. 마음이 덜 흔들리고 버티는 힘이 붙어요.' };
    if (r.type === '통근' && side === 'branch' && g) return { h: '운이 뿌리를 내림', t: who + '의 ' + g + ' 기운이 ' + place + '에 뿌리를 내려요. 이번 운이 말로만 끝나지 않고 실제 일로 이어지기 쉬워요.' };
    if (r.type === '명암합' || r.type === '암합') return { h: '몰래 손잡음', t: jo2(who, '이', '가') + ' ' + jo2(place, '과', '와') + ' 겉으로 안 보이게 손잡아요. 드러나지 않는 인연이나 조용히 오가는 제안이 생기기 쉬워요.' };
    return null;
  }
  function natalCells(M, ch) {
    var d = ch.pillars.day.s;
    return POS.map(function (k) {
      var p = ch.pillars[k]; if (!p) return { k: k, none: true };
      return { k: k, s: p.s, b: p.b, sc: M.STEM[p.s], bc: M.BR[p.b], se: M.stemEl(p.s), be: M.BR_EL[p.b], stg: k === 'day' ? '일간' : M.tenGod(d, p.s), btg: M.tenGod(d, M.mainHidden(p.b)) };
    });
  }
  function luckCells(M, ch, luck, cols) {
    var d = ch.pillars.day.s;
    return cols.map(function (k) {
      var p = luck && luck[k]; if (!p || p.s == null) return { k: k, none: true };
      return { k: k, s: p.s, b: p.b, sc: M.STEM[p.s], bc: M.BR[p.b], se: M.stemEl(p.s), be: M.BR_EL[p.b], stg: M.tenGod(d, p.s), btg: M.tenGod(d, M.mainHidden(p.b)) };
    });
  }

  // o(쉬운 보기, 상세풀이용 2026-12-12): heads{n,l} 머리 · colL{daeun,seun,wolun} 운 칸 이름 · posL{hour..} 원국 칸 이름 · focus{'month.branch':1} 강조 글자 · plain 선 이름 쉬운 말·십성 숨김
  var PLAIN_REL = function (r) { return r.tone === 'good' ? '손잡음' : r.type === '형' ? '마찰' : r.type === '원진' ? '거슬림' : r.tone === 'bad' ? '부딪침' : r.type; };
  var touches = function (r, focus) { return !focus || r.luckOnly || r.n.some(function (k) { return focus[k + '.' + r.kind]; }); };
  function svg(M, ch, luck, R, sub, cols, o) {
    o = o || {};
    var CW = 44, CH = 54, GP = 5, MG = 30, LM = 6;
    var NW = 4 * CW + 3 * GP, LW = cols.length * CW + (cols.length - 1) * GP, W = LM * 2 + NW + MG + LW;
    var cx = function (side, k) { return side === 'n' ? LM + POS.indexOf(k) * (CW + GP) + CW / 2 : LM + NW + MG + cols.indexOf(k) * (CW + GP) + CW / 2; };
    var lines = function (kind) {
      var L = []; R.forEach(function (r) { if (r.kind !== kind || r.tone === 'other') return; var xs = r.n.map(function (a) { return cx('n', a); }).concat(r.l.map(function (b) { return cx('l', b); })).sort(function (p, q) { return p - q; }); L.push({ r: r, xs: xs, x1: xs[0], x2: xs[xs.length - 1] }); });
      L.sort(function (p, q) { return (p.x2 - p.x1) - (q.x2 - q.x1) || (p.r.tone < q.r.tone ? -1 : 1); });
      L.forEach(function (l, i) { l.lv = i; }); return L;
    };
    var LS = lines('stem'), LB = lines('branch'), STEP = 15;
    var LB0 = LB.length; (o.hid || []).forEach(function (r, i) { var xs = r.n.map(function (a) { return cx('n', a); }).concat(r.l.map(function (b) { return cx('l', b); })).sort(function (p, q) { return p - q; }); LB.push({ r: r, xs: xs, x1: xs[0], x2: xs[xs.length - 1], lv: LB0 + i * 0.5 }); });   // 숨은 작용 선은 이름표 없이 촘촘히
    var top = 46, AT = LS.length ? 18 + LS.length * STEP : 8, sy = top + AT, by = sy + CH + 4, AB = LB.length ? 18 + (LB0 + (LB.length - LB0) * 0.5) * STEP : 8, H = by + CH + AB + 4;
    var s = '<svg class="nc-svg ln-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + Math.round(W * 1.25) + 'px" role="img" aria-label="원국과 ' + cols.map(function (k) { return LUCK_L[k]; }).join('·') + ' 사이 작용">';
    s += '<text x="' + (LM + NW / 2) + '" y="14" text-anchor="middle" class="nc-nm">' + esc(o.heads && o.heads.n || '원국') + '</text>';
    s += '<text x="' + (LM + NW + MG + LW / 2) + '" y="14" text-anchor="middle" class="nc-nm">' + esc(o.heads && o.heads.l || '운') + '</text>';
    POS.forEach(function (k) { var pl = o.posL && o.posL[k]; s += '<text x="' + cx('n', k) + '" y="32" text-anchor="middle" class="nc-pl' + (pl ? ' ln-posf' : '') + '">' + esc(pl || POS_L[k] + '주') + '</text>'; });
    cols.forEach(function (k) { s += '<text x="' + cx('l', k) + '" y="30" text-anchor="middle" class="nc-pl">' + esc(o.colL && o.colL[k] || LUCK_L[k]) + '</text>' + (sub && sub[k] ? '<text x="' + cx('l', k) + '" y="42" text-anchor="middle" class="nc-pl ln-sub">' + esc(sub[k]) + '</text>' : ''); });
    var box = function (side, c, isDay) {
      var x = cx(side, c.k) - CW / 2;
      if (c.none) return '<rect x="' + x + '" y="' + sy + '" width="' + CW + '" height="' + (CH * 2 + 4) + '" rx="9" class="nc-none"/><text x="' + (x + CW / 2) + '" y="' + (by + 2) + '" text-anchor="middle" class="nc-pl">' + (side === 'n' ? '시 모름' : c.k === 'daeun' ? '대운 전' : '없음') + '</text>';
      var day = isDay ? ' nc-day' : '', lk = side === 'l' ? ' ln-luck' : '', fs = side === 'n' && o.focus && o.focus[c.k + '.stem'] ? ' ln-focus' : '', fb = side === 'n' && o.focus && o.focus[c.k + '.branch'] ? ' ln-focus' : '', stg = o.plain && !o.tg ? '' : c.stg, btg = o.plain && !o.tg ? '' : c.btg;
      return '<rect x="' + x + '" y="' + sy + '" width="' + CW + '" height="' + CH + '" rx="9" class="nc-c' + day + lk + fs + '" style="fill:var(--' + EV[c.se] + ')"/>'
        + '<text x="' + (x + CW / 2) + '" y="' + (sy + 14) + '" text-anchor="middle" class="nc-tg" style="fill:var(--' + EV[c.se] + '-on)">' + esc(stg) + '</text>'
        + '<text x="' + (x + CW / 2) + '" y="' + (sy + 43) + '" text-anchor="middle" class="nc-ch ln-ch" style="fill:var(--' + EV[c.se] + '-on)">' + esc(c.sc) + '</text>'
        + '<rect x="' + x + '" y="' + by + '" width="' + CW + '" height="' + CH + '" rx="9" class="nc-c' + day + lk + fb + '" style="fill:var(--' + EV[c.be] + ')"/>'
        + '<text x="' + (x + CW / 2) + '" y="' + (by + 31) + '" text-anchor="middle" class="nc-ch ln-ch" style="fill:var(--' + EV[c.be] + '-on)">' + esc(c.bc) + '</text>'
        + '<text x="' + (x + CW / 2) + '" y="' + (by + 48) + '" text-anchor="middle" class="nc-tg" style="fill:var(--' + EV[c.be] + '-on)">' + esc(btg) + '</text>';
    };
    natalCells(M, ch).forEach(function (c) { s += box('n', c, c.k === 'day'); });
    luckCells(M, ch, luck, cols).forEach(function (c) { s += box('l', c, false); });
    // 원국과 운 사이 가는 세로 구분선
    var gx = LM + NW + MG / 2; s += '<line x1="' + gx + '" y1="' + (sy - 4) + '" x2="' + gx + '" y2="' + (by + CH + 4) + '" class="ln-sep"/>';
    // 2026-12-16 모바일 점검: 이름표끼리 겹치던 것(예: 午午자형·午子충이 한 자리에) — 먼저 놓인 이름표와 높이가 가깝고 가로가 겹치면 선을 따라 옆으로 비켜 놓는다
    var placed = [], lblW = function (t) { var w = 0; for (var i = 0; i < t.length; i++) w += /[\u0000-\u00ff]/.test(t[i]) ? 6.5 : 11; return w + 4; };
    var lblX = function (t, l, y) {
      var w = lblW(t), lo = l.x1 + w / 2 + 2, hi = l.x2 - w / 2 - 2, mx = (l.x1 + l.x2) / 2;
      var hit = function (x) { return placed.some(function (p) { return Math.abs(p.y - y) < 14 && x - w / 2 < p.b && x + w / 2 > p.a; }); };
      var cand = [mx]; if (hi > lo) for (var k = 1; k <= 12; k++) { var d = k * (hi - lo) / 12; cand.push(mx + d / 2, mx - d / 2); }
      var x = mx; for (var c = 0; c < cand.length; c++) { if (cand[c] < lo - 0.01 && hi > lo) continue; if (cand[c] > hi + 0.01 && hi > lo) continue; if (!hit(cand[c])) { x = cand[c]; break; } }
      placed.push({ y: y, a: x - w / 2, b: x + w / 2 }); return x;
    };
    var arc = function (l, up) {
      var y0 = up ? sy : by + CH, h = 16 + l.lv * STEP, ym = up ? y0 - h : y0 + h, mx = (l.x1 + l.x2) / 2;
      var wc = l.r.w >= 3 ? ' ln-w3' : l.r.w <= 1 ? ' ln-w1' : '', cls = 'nc-l nc-' + l.r.tone + (l.r.type === '형' || l.r.type === '원진' ? ' nc-dash' : '') + wc + (l.r.luckOnly ? ' ln-lo' : '') + (l.r.kind === 'hidden' ? ' ln-hidl' : '') + (touches(l.r, o.focus) ? '' : ' ln-dim');
      var d = 'M' + l.x1 + ' ' + y0 + ' C' + l.x1 + ' ' + ym + ' ' + l.x1 + ' ' + ym + ' ' + (l.x1 + 10) + ' ' + ym + ' L' + (l.x2 - 10) + ' ' + ym + ' C' + l.x2 + ' ' + ym + ' ' + l.x2 + ' ' + ym + ' ' + l.x2 + ' ' + y0;
      l.xs.slice(1, -1).forEach(function (x) { d += ' M' + x + ' ' + ym + ' L' + x + ' ' + y0; });
      if (l.r.kind === 'hidden') return '<path d="' + d + '" class="' + cls + '"><title>' + esc(l.r.name) + '</title></path>';
      lbls += '<text x="' + lblX(o.plain ? PLAIN_REL(l.r) : l.r.name, l, ym) + '" y="' + (ym + 4) + '" text-anchor="middle" class="nc-lt nc-' + l.r.tone + 't' + wc + (touches(l.r, o.focus) ? '' : ' ln-dim') + '">' + esc(o.plain ? PLAIN_REL(l.r) : l.r.name) + '</text>';
      return '<path d="' + d + '" class="' + cls + '"><title>' + esc(l.r.name) + '</title></path>';
    };
    var lbls = '';   // 이름표는 모든 선을 그린 뒤 맨 위에(뒤에 그린 선이 글자를 가로지르지 않게)
    LS.forEach(function (l) { s += arc(l, true); }); LB.forEach(function (l) { s += arc(l, false); });
    return s + lbls + '</svg>';
  }

  var placeTxt = function (k, kind) { return POS_L[k] + (kind === 'stem' ? '간' : '지'); };
  // 작용 한 줄을 쉬운 문장으로(2026-12-12 사용자 요청 "작용별 풀이 알아듣기 쉽게"): 누가 · 어느 자리를 · 어떻게 → 생기기 쉬운 일
  var PL_SHORT = { 'hour.stem': '자녀·앞날 계획 자리', 'hour.branch': '자녀·아랫사람 자리', 'day.stem': '나 자신', 'day.branch': '배우자·집·몸 자리', 'month.stem': '일·사회 활동 자리', 'month.branch': '일터·부모·생활 기반 자리', 'year.stem': '윗사람·평판 자리', 'year.branch': '윗사람·바깥 환경 자리' };
  var VERB = { '충': '정면으로 쳐요', '천간충': '맞받아쳐요', '형': '눌러서 시달리게 해요', '원진': '건드려요', '파': '틀어지게 해요', '해': '슬며시 방해해요', '귀문관': '예민하게 건드려요', '육합': '끌어당겨 묶어요', '천간합': '손잡아 묶어요' };
  var EVENT = {
    clash: { 'month.branch': '이사·직장 이동이나 부모·생활 기반 쪽 변화가 생기기 쉬워요.', 'day.branch': '연인·배우자 관계나 집·몸에 변화가 오기 쉬워요.', 'day.stem': '내 생각과 결정이 흔들리기 쉬워요.', 'month.stem': '일의 방향·계획이 바뀌기 쉬워요.', 'year.stem': '윗사람·바깥 평판 쪽에 변화가 생겨요.', 'year.branch': '윗사람·바깥 환경 쪽에 변화가 생겨요.', 'hour.stem': '앞날 계획이 바뀌기 쉬워요.', 'hour.branch': '자녀·아랫사람 쪽에 변화가 생겨요.' },
    hap: { 'month.branch': '일터에서 새 사람·계약·협력이 붙기 쉬워요.', 'day.branch': '연애·결혼처럼 가까운 인연이 붙기 쉬워요.', 'day.stem': '누군가와 뜻이 맞아 손잡기 쉬워요.', 'month.stem': '일에서 뜻이 맞는 제안을 받기 쉬워요.', 'year.stem': '윗사람·바깥에서 도움이 오기 쉬워요.', 'year.branch': '윗사람·바깥에서 도움이 오기 쉬워요.', 'hour.stem': '앞날 계획에 힘이 실려요.', 'hour.branch': '자녀·아랫사람 쪽 일이 잘 맞물려요.' },
    '형': '다툼·규정·서류·건강 문제가 생기기 쉬워요.', '원진': '그 자리 사람과 괜히 서로 거슬리고 짜증이 늘기 쉬워요.', '파': '약속·계획이 어긋나기 쉬워요.', '해': '오해·서운함이 쌓이기 쉬워요.', '귀문관': '신경이 날카로워지고 잠을 설치기 쉬워요. 대신 직감은 예리해요.'
  };
  var jo2 = function (w, a, b) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 !== 0 ? a : b); };
  var LUCK_EV = { '충': '그 시기에 큰 방향 전환·변동이 오기 쉬워요.', '천간충': '계획이 자주 바뀌기 쉬워요.', '형': '일이 꼬이고 다투기 쉬워요.', '원진': '괜한 짜증이 늘기 쉬워요.', '파': '약속·계획이 어긋나기 쉬워요.', '해': '오해가 쌓이기 쉬워요.', '귀문관': '신경이 예민해지기 쉬워요.', '육합': '두 운의 힘이 한 방향으로 모여요.' };
  var EL_PLAIN = ['나무(목)', '불(화)', '흙(토)', '쇠(금)', '물(수)'];
  function explain(r, nm) {
    var EK = nm ? EL_PLAIN : EL_K;
    nm = nm || LUCK_L;
    var who = r.l.map(function (k) { return nm[k]; }).join('·');
    if (r.luckOnly) {
      var a = nm[r.l[0]], b = r.l.slice(1).map(function (k) { return nm[k]; }).join('·');
      var v = r.tone === 'good' ? (r.el != null ? '함께 ' + EK[r.el] + ' 기운으로 뭉쳐요' : '손잡아요') : (VERB[r.type] || '부딪쳐요');
      return jo2(a, '과', '와') + ' ' + jo2(b, '이', '가') + (r.tone === 'good' ? ' ' : ' 서로 ') + v + '. ' + (LUCK_EV[r.type] || (r.tone === 'good' ? LUCK_EV['육합'] : ''));
    }
    var keys = r.n.map(function (k) { return k + '.' + r.kind; }), main = keys.slice().sort(function (x, y) { return (WEIGHT[y] || 0) - (WEIGHT[x] || 0); })[0];
    var pl = keys.map(function (k) { return PL_SHORT[k]; }), place = pl.length > 1 ? pl.slice(0, -1).map(function (p) { return jo2(p, '과', '와'); }).join(' ') + ' ' + pl[pl.length - 1] : pl[0];
    var verb = r.tone === 'good' && !VERB[r.type] ? '끌어들여 ' + (r.el != null ? EK[r.el] + ' 기운으로 ' : '') + '함께 뭉쳐요' : VERB[r.type] || '건드려요';
    var ev = r.type === '충' || r.type === '천간충' ? EVENT.clash[main] : r.tone === 'good' ? EVENT.hap[main] : EVENT[r.type];
    var tail = (r.type === '육합' || r.type === '천간합') ? ' 다만 묶인 글자는 제 역할을 덜 해요.' : '';
    return jo2(who, '이', '가') + ' ' + jo2(place, '을', '를') + ' ' + verb + '. ' + (ev || '') + tail;
  }
  // ── 그림 아래 글(2026-12-24 사용자 지적: 작용을 '여기에·또·그리고'로 늘어놓아 뜻이 안 통함) ──
  //  작용을 운별이 아니라 생활 영역별로 모아: 이달 결론 한 줄 → 생활에서 어떻게 느껴지는지 → 어떻게 하면 좋은지. 판정은 그대로, 말만 바꾼다
  var AREA_OF = { 'month.branch': 'base', 'day.branch': 'near', 'day.stem': 'me', 'month.stem': 'job', 'year.stem': 'up', 'year.branch': 'up', 'hour.stem': 'child', 'hour.branch': 'child' };
  var AREA = {   // 이름 · change(충) · rub(형·원진·파·해·귀문) · tie(합)
    base: { n: '일터와 집안', change: '자리나 부서가 바뀌거나, 이사·집안일처럼 생활 바탕을 손대야 하는 이야기가 나올 수 있어요.', rub: '서류나 규정 문제, 일터·집안의 말다툼으로 시달릴 수 있어요.', tie: '일터에서 새 사람이나 계약, 함께할 일이 생길 수 있어요.' },
    near: { n: '가까운 사람과 내 몸', change: '연인·배우자 사이나 사는 곳, 몸 상태에 변화가 오기 쉬워요.', rub: '가까운 사람의 말이 괜히 거슬리거나 몸이 쉽게 지칠 수 있어요.', tie: '새 인연이 생기거나 누군가와 부쩍 가까워지기 쉬워요.' },
    me: { n: '내 마음과 결정', change: '마음이 자주 바뀌고, 정해 둔 것을 뒤집고 싶어질 수 있어요.', rub: '신경이 예민해지고 생각이 꼬이기 쉬워요.', tie: '마음 맞는 사람과 손잡거나, 한 가지 일에 마음이 매이기 쉬워요.' },
    job: { n: '맡은 일', change: '하던 일의 방향이나 계획이 바뀔 수 있어요.', rub: '일하는 방식을 두고 의견이 부딪치기 쉬워요.', tie: '뜻이 맞는 제안이 들어올 수 있어요.' },
    up: { n: '윗사람이나 바깥 관계', change: '윗사람이나 바깥에서 보는 평가에 달라지는 일이 생길 수 있어요.', rub: '윗사람이나 바깥에서 오는 말에 신경 쓸 일이 생길 수 있어요.', tie: '윗사람이나 바깥에서 도움의 손길이 올 수 있어요.' },
    child: { n: '자녀나 앞날 계획', change: '자녀·아랫사람 일이나 앞날 계획을 다시 짜게 될 수 있어요.', rub: '자녀·아랫사람 일로 마음 쓸 일이 생길 수 있어요.', tie: '자녀·아랫사람 일이나 앞날 계획에 힘이 붙어요.' }
  };
  var KIND_HEAD = { change: ' 쪽이 흔들리며 바뀌기 쉬운 달이에요.', rub: ' 쪽에서 신경 쓸 일이 생기기 쉬운 달이에요.', tie: ' 쪽에서 새로 이어지는 일이 생기기 쉬운 달이에요.', both: ' 쪽이 바뀌면서 새로 이어지는 일도 생기기 쉬운 달이에요.' };
  var KIND_DO = { change: '크게 정할 일은 바로 답하지 말고, 조건을 한 번 더 확인한 뒤에 움직이세요.', rub: '계약이나 서류는 날짜와 금액을 다시 읽고, 서운한 말은 하루 묵혔다가 꺼내세요.', tie: '좋은 제안은 받아도 좋아요. 다만 내가 맡을 범위는 처음에 정해 두세요.', both: '새 제안은 반갑게 듣되, 자리를 옮기는 결정은 조건을 확인한 뒤에 하세요.' };
  var OUT_DO = { 비겁: '친구·동료와 얽힌 일', 식상: '속으로만 생각하던 하고 싶은 일', 재성: '묵혀 둔 돈 문제나 계획', 관성: '미뤄 둔 직장·책임 문제', 인성: '준비해 둔 공부나 서류' };
  var kindOf = function (r) { return r.type === '충' || r.type === '천간충' ? 'change' : r.tone === 'good' ? 'tie' : 'rub'; };
  function story(main, hid, when, yr) {
    var at = {}, list = [];
    main.forEach(function (r) {
      if (r.luckOnly || r.w < 2) return;
      r.n.forEach(function (p) {
        var id = AREA_OF[p + '.' + r.kind]; if (!id) return;
        var a = at[id]; if (!a) { a = at[id] = { id: id, k: {}, now: false, year: false, w: 0 }; list.push(a); }
        a.k[kindOf(r)] = 1; a.w = Math.max(a.w, WEIGHT[p + '.' + r.kind] || 1);
        if (r.l.indexOf('wolun') >= 0) a.now = true; if (r.l.indexOf('seun') >= 0) a.year = true;
      });
    });
    var rank = function (a) { return (a.now ? 100 : 0) + a.w * 10 + (a.k.change ? 2 : a.k.rub ? 1 : 0); };
    list.sort(function (a, b) { return rank(b) - rank(a); });
    var clash = main.some(function (r) { return r.luckOnly && r.l.indexOf('wolun') >= 0 && r.tone === 'bad'; });
    var clashTxt = yr + ' 흐름과 ' + when + ' 흐름이 서로 부딪쳐서, 세워 둔 계획이 바뀌기 쉬워요.';
    var top = list[0];
    if (!top) return [when + '은 타고난 사주의 중요한 곳을 크게 건드리는 일이 없어요.' + (clash ? ' 다만 ' + clashTxt : ''), clash ? KIND_DO.change : '새로 벌이기보다 하던 일을 이어 가기에 무난해요.'];
    var main1 = function (a) { return a.k.change && a.k.tie ? 'both' : a.k.change ? 'change' : a.k.rub ? 'rub' : 'tie'; };
    var lines = function (a) { var out = []; if (a.k.change) out.push(AREA[a.id].change); if (a.k.rub) out.push(AREA[a.id].rub); if (a.k.tie) out.push((out.length ? '한편으로는 ' : '') + AREA[a.id].tie); return out.join(' '); };
    var k = main1(top), p1 = [];
    if (top.now) p1.push(when + '은 ' + AREA[top.id].n + KIND_HEAD[k]);
    else p1.push(when + '에 새로 생기는 큰 변수는 없지만, ' + (top.year ? yr : '10년 운') + ' 흐름 때문에 ' + AREA[top.id].n + ' 쪽은 계속 살펴야 해요.');
    p1.push(lines(top));
    if (top.now && top.year) p1.push('이달만의 일이 아니라 ' + yr + ' 흐름과도 맞물려 있어서 가볍게 넘기지 않는 편이 좋아요.');
    var p15 = [];
    if (list[1]) p15.push(AREA[list[1].id].n + ' 쪽도 함께 봐 두세요. ' + lines(list[1]));
    if (clash && !top.year && !list.slice(0, 2).some(function (a) { return a.k.change; })) p15.push(clashTxt);
    var p2 = [KIND_DO[k]], core = hid.filter(function (r) { return r.core; });
    var hold = core.filter(function (r) { return r.type === '통근' && r.key === 'day.stem'; })[0];
    var tu = core.filter(function (r) { return r.type === '투출' && OUT_DO[r.g]; })[0];
    if (hold && k !== 'tie') p2.push('다행히 버티는 힘은 받쳐 주는 때라, 흔들려도 쉽게 무너지지는 않아요.');
    else if (tu) p2.push(OUT_DO[tu.g] + '도 실제로 꺼내게 될 수 있어요.');
    else if (core.some(function (r) { return r.type === '암합' || r.type === '명암합'; })) p2.push('드러내지 않고 조용히 오가는 제안이 있을 수도 있어요.');
    return [p1.join(' '), p15.join(' '), p2.join(' ')].filter(Boolean);
  }
  // 간단 카드(운명의 타임라인 일진 캘린더 월운 카드 아래, 2026-12-12): 그림 + 쉬운 한 줄. 좋음·조심 판단은 넣지 않는다(무료 화면 규칙)
  //  opt: { title, colL{daeun,seun,wolun}, nm{같은 키 → 문장 속 이름}, id, max }
  function simple(M, ch, luck, opt) {
    opt = opt || {};
    if (!ch || !ch.pillars || !luck) return '';
    var cols = LUCK.filter(function (k) { return luck[k]; }), lk = {}; cols.forEach(function (k) { lk[k] = luck[k]; });
    var R = relsOf(M, ch, lk), seen = {}, main = [];
    R.forEach(function (r) { if (r.tone === 'other') return; var k = r.name + '|' + r.l.join(','); if (seen[k] && !r.luckOnly) { var m = seen[k]; r.n.forEach(function (p) { if (m.n.indexOf(p) < 0) m.n.push(p); }); r.members.forEach(function (x) { if (m.members.indexOf(x) < 0) m.members.push(x); }); m.w = Math.max(m.w, r.w); return; } var c = Object.assign({}, r, { n: r.n.slice(), members: r.members.slice() }); seen[k] = c; main.push(c); });
    main = main.sort(function (a, b) { return b.w - a.w || (a.tone === 'bad' ? -1 : 1); });
    var top = main.filter(function (r) { return r.w >= 2; }).slice(0, opt.max || 4), rest = main.length - top.length;
    var HS = []; try { HS = hiddenRels(M, ch, lk).filter(function (r) { return r.core && hidPlain(r, opt.nm); }); } catch (e) { HS = []; }
    var HP = { '투출': 0, '통근': 1, '명암합': 2, '암합': 3 }; HS.sort(function (a, b) { return HP[a.type] - HP[b.type]; });
    var when = String(opt.nm && opt.nm.wolun || '이달 운').replace(/ 운$/, ''), say = story(main, HS, when, String(opt.nm && opt.nm.seun || '올해 운').replace(/ 운$/, ''));
    var pic = svg(M, ch, lk, R, {}, cols, { plain: true, tg: true, heads: { n: '타고난 사주', l: '들어오는 운' }, colL: opt.colL, hid: HS });
    return '<section class="fortune-panel nc-card ln-card ln-simple nc-dark"' + (opt.id ? ' id="' + esc(opt.id) + '"' : '') + '><h2 class="lv-cal-h">' + esc(opt.title || '타고난 사주와 운이 만나는 자리') + '</h2>'
      + '<div class="nc-scroll">' + pic + '</div>'
      + '<div class="nc-keys small muted"><span><i class="nc-k nc-goodb"></i>손잡음</span><span><i class="nc-k nc-badb"></i>부딪침</span><span><i class="nc-k nc-badb nc-kd"></i>마찰</span>' + (cols.length > 1 ? '<span><i class="nc-k ln-klo"></i>운끼리</span>' : '') + (HS.length ? '<span><i class="nc-k ln-khid"></i>속에서 일어나는 작용</span>' : '') + '</div>'
      + '<div class="ln-story">' + say.map(function (t) { return '<p class="ln-st">' + esc(t) + '</p>'; }).join('') + '</div>'
      + '</section>';
  }
  var J_L = { help: '도움', ease: '좋은 쪽', care: '조심', soft: '조심(약함)' };
  // ── 상담자용 명리 풀이(2026-12-12 사용자: 기계적이라 이해가 안 됨 → 어떤 작용이 일어나는지 명리적으로 쉽게) ──
  //  한 작용 = 머리(운 글자·십신 → 원국 글자·십신 · 작용 이름) + 작용 · 궁위 · 십신 · 판단 네 줄
  var GRP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
  function gMean(g, sex) {
    return { 비겁: '형제·동료·경쟁자·내 고집', 식상: '표현·기술·활동' + (sex === 'F' ? '·자녀' : ''), 재성: '돈·거래·현실' + (sex === 'M' ? '·아내' : '') + '·아버지', 관성: '직장·명예·규칙' + (sex === 'F' ? '·남편' : sex === 'M' ? '·자녀' : ''), 인성: '문서·자격·공부·어머니' }[g] || '';
  }
  var GUNG = { 'year.stem': '연간 — 조상·윗사람·사회적 평판', 'year.branch': '연지 — 조상·윗사람·바깥 환경(근묘화실의 뿌리)', 'month.stem': '월간 — 사회 활동·일의 방향이 드러나는 자리', 'month.branch': '월지 — 월령·격국의 자리. 부모·직장·생활 기반(사주의 중심)', 'day.stem': '일간 — 나 자신', 'day.branch': '일지 — 배우자궁. 내 몸·집·생활 터전', 'hour.stem': '시간 — 자녀·결과·말년의 계획', 'hour.branch': '시지 — 자녀·아랫사람·말년' };
  function relMech(r) {
    var n = r.name || '', t = r.type;
    if (t === '형') {
      if (/무례/.test(n)) return '무례지형(예의 없는 형). 가까워서 생기는 무례·구설, 체면·성(性) 문제로 번지기 쉽습니다.';
      if (/지세|세력/.test(n)) return '지세지형(세력을 믿는 형). 힘겨루기·관재·사고·수술 쪽으로 드러나기 쉽습니다.';
      if (/무은|은혜/.test(n)) return '무은지형(은혜를 모르는 형). 도와준 사람과 틀어지고 배신감이 남기 쉽습니다.';
      if (/자형/.test(n)) return '자형(같은 글자끼리의 형). 스스로 만든 문제, 자책·같은 실수의 반복으로 드러납니다.';
      return '형. 눌리고 시달리는 작용으로 다툼·관재·수술 같은 마찰이 생깁니다.';
    }
    return {
      '충': '지지충. 두 글자가 정면으로 부딪쳐 그 궁이 움직입니다(動). 사람·장소·몸의 변동, 이동·이별·새 출발로 나타납니다.',
      '천간충': '천간충. 겉으로 드러난 뜻이 맞부딪쳐 결정·방침이 뒤집힙니다. 지지충보다 빨리 드러나고 빨리 지나갑니다.',
      '원진': '원진. 서로 꺼리고 미워하는 사이라 애증·불만이 쌓이고 신경이 예민해집니다.',
      '파': '파(破). 깨뜨리는 작용으로 약속·계획이 틀어집니다. 힘은 약한 편입니다.',
      '해': '해(害·穿). 뒤에서 해치는 작용으로 가까운 사이에 오해·방해가 생깁니다. 힘은 약한 편입니다.',
      '귀문관': '귀문관. 신경이 예민해지고 잠을 설치기 쉽지만 직감·영감은 날카로워집니다.',
      '육합': '육합. 두 글자가 정(情)으로 묶여 인연·계약·협력이 생깁니다. 대신 묶인 글자는 본래 작용이 줄어듭니다(합거).',
      '천간합': '천간합. 드러난 뜻이 정으로 묶여 협력·계약이 생깁니다. 대신 묶인 천간은 제 역할이 약해집니다.',
      '삼합': '삼합. 세 글자의 세력이 한 오행 국(局)으로 모여 그 오행이 크게 강해집니다.',
      '반합': '반합. 삼합의 두 글자가 만나 세력이 한 오행으로 모이기 시작합니다.',
      '방합': '방합. 같은 계절 글자가 뭉쳐 그 오행이 아주 세집니다.'
    }[t] || (t + '.');
  }
  // 오행 a 기준 b 의 십신 묶음(일간 오행 기준)
  function elGroup(dEl, el) { var d = (el - dEl + 5) % 5; return ['비겁', '식상', '재성', '관성', '인성'][d]; }
  function shengKe(a, b) { if (a == null || b == null) return ''; if (a === b) return '같은 오행'; if ((a + 1) % 5 === b) return EL_K[a] + '생' + EL_K[b]; if ((b + 1) % 5 === a) return EL_K[b] + '생' + EL_K[a]; if ((a + 2) % 5 === b) return EL_K[a] + '극' + EL_K[b]; return EL_K[b] + '극' + EL_K[a]; }
  // 판단을 현실 장면으로(2026-12-12 사용자: 판단이 현실에서 어떻게 된다는 건지 쉽게)
  var REAL = {
    loss: { 나: '몸과 마음이 지치고 내 판단이 흔들리기 쉬워요', 비겁: '도와주던 동료·형제와 멀어지거나 버티던 체력·자신감이 꺾이기 쉬워요', 식상: '하던 활동·표현이 막히거나 일감·수입 통로가 끊기기 쉬워요', 재성: '돈이 새거나 거래·투자가 틀어지기 쉬워요', 관성: '직장·직위가 흔들리거나 맡은 자리·평판에 금이 가기 쉬워요', 인성: '서류·계약·시험·자격 일에서 차질이 생기거나 기대던 윗사람·어머니의 도움이 끊기기 쉬워요' },
    ease: { 나: '고집이 꺾이면서 오히려 일이 풀려요', 비겁: '내 몫을 나눠 가져가던 경쟁자·동업자가 떨어져 나가요', 식상: '말실수·과하게 벌이던 일 같은 새는 힘이 정리돼요', 재성: '부담이던 돈 욕심·무리한 거래가 정리돼요', 관성: '짓누르던 윗사람·규정·업무 압박이 풀려요', 인성: '간섭·걱정·미루는 습관이 줄어 움직이기 쉬워져요' },
    gain: { 비겁: '함께할 사람·동료가 생기고 버틸 힘이 붙어요', 식상: '실력·아이디어를 펼칠 기회와 일감이 들어와요', 재성: '돈이 들어오는 거래·계약이 생겨요', 관성: '자리·직책·승진처럼 인정받을 일이 생겨요', 인성: '문서·자격이 풀리고 도와주는 윗사람이 생겨요' },
    burden: { 비겁: '사람은 모이지만 돈을 나누거나 경쟁이 붙어요', 식상: '일은 벌어지는데 힘이 새고 말이 많아져요', 재성: '돈 기회처럼 보여도 감당하기 버거운 거래·지출이 따라와요', 관성: '자리·책임이 늘어 압박과 스트레스가 커져요', 인성: '도움·문서가 오지만 간섭이 늘고 몸이 무거워져요' },
    tied: { 나: '내가 다른 일·사람에 매여 정작 해야 할 일을 미루기 쉬워요', 비겁: '기대던 동료가 다른 일에 매여 정작 필요할 때 도움을 못 받기 쉬워요', 식상: '내 실력이 엉뚱한 데 묶여 정작 성과로 이어지지 않기 쉬워요', 재성: '들어올 돈이 다른 데 묶여 손에 쥐기까지 늦어지기 쉬워요', 관성: '자리·인정이 다른 일에 묶여 기다리던 결정이 미뤄지기 쉬워요', 인성: '기대던 문서·윗사람 도움이 다른 데 묶여 늦어지기 쉬워요' }
  };
  function realLine(ch, r, Ls, Ns, dEl) {
    if (!r.j || !r.j.k) return '';
    var gk = function (x) { return x && (x.g || null); }, role = function (x) { var q = roleOf(ch, x.el); return q && q.k; };
    var bad = r.type === '충' || r.type === '천간충' || r.type === '형' || r.type === '원진', t = '', pick;
    var tg = r.luckOnly ? Ls.slice(0, 1) : Ns;
    if (bad) {
      if (r.j.k === 'care' || r.j.k === 'soft') { pick = tg.filter(function (x) { return role(x) === 'good'; })[0]; if (pick) t = REAL.loss[gk(pick)]; }
      else if (r.j.k === 'ease') { pick = tg.filter(function (x) { return role(x) === 'bad'; })[0]; if (pick) t = REAL.ease[gk(pick)]; }
    } else {
      var hg = r.el != null ? elGroup(dEl, r.el) : null, hr = r.el != null ? roleOf(ch, r.el) : null;
      if (r.j.k === 'help' && hg) t = REAL.gain[hg];
      else if (hr && hr.k === 'bad' && hg) t = REAL.burden[hg];
      var tie = tg.filter(function (x) { return role(x) === 'good'; })[0];
      if ((r.type === '천간합' || r.type === '육합') && tie && (!hr || hr.k !== 'good')) t = (t ? t + '. 또 ' : '') + REAL.tied[gk(tie)];
    }
    if (!t) return '';
    if (pick && !r.luckOnly && !(pick.k === 'day' && r.kind === 'stem')) t += '. ' + PL_SHORT[pick.k + '.' + r.kind] + '에서' + ' 먼저 드러나요';
    if (r.j.k === 'soft') t += '. 다만 다른 합에 묶여 있어 약하게 지나가요';
    return t + '.';
  }
  var BR_JONG = { 丑: 1, 寅: 1, 辰: 1, 申: 1, 戌: 1 };   // 축·인·진·신·술은 받침 있음
  var gj = function (c, a, b) { return c + (STEM_JONG[c] || BR_JONG[c] ? a : b); };
  var G_SHORT = { 비겁: '동료·경쟁·내 고집', 식상: '표현·기술·활동', 재성: '돈·거래', 관성: '직장·책임', 인성: '문서·공부·윗사람 도움' };
  function hapMech(ch, r, a, b, sex) {
    if (!a || !b) return '';
    var head = r.type === '육합' ? '육합' : '천간합';
    if (r.luckOnly) {
      return head + '. ' + LUCK_L[a.k] + ' ' + gj(a.c, '과', '와') + ' ' + LUCK_L[b.k] + ' ' + gj(b.c, '이', '가') + ' 서로 끌려 손잡습니다. 두 운의 힘이 한 방향으로 모이는 대신, ' + b.c + '(' + b.tg + ')' + (STEM_JONG[b.c] || BR_JONG[b.c] ? '이' : '가') + ' 맡던 ' + (G_SHORT[b.g] ? G_SHORT[b.g] + ' 쪽' : '') + ' 일은 이 기간에 덜 움직입니다(합거).';
    }
    var nl = POS_L[b.k] + (r.kind === 'stem' ? '간' : '지');
    var s = head + '. ' + LUCK_L[a.k] + ' ' + gj(a.c, '과', '와') + ' 원국 ' + nl + ' ' + gj(b.c, '이', '가') + ' 서로 끌려 손잡습니다. ';
    if (b.g === '나') s += '그 대신 일간 ' + gj(b.c, '이', '가') + ' 합에 붙잡혀, 내가 이 일·사람에 매여 다른 일에 마음을 덜 쓰게 됩니다(합거).';
    if (b.g !== '나') s = head + '. ' + LUCK_L[a.k] + ' ' + gj(a.c, '과', '와') + ' 원국 ' + nl + ' ' + gj(b.c, '이', '가') + ' 서로 끌려 손잡습니다. 그 대신 ' + b.c + '(' + b.tg + ')' + (STEM_JONG[b.c] || BR_JONG[b.c] ? '이' : '가') + ' 합에 붙잡혀, 평소 하던 ' + (G_SHORT[b.g] ? G_SHORT[b.g] + ' 쪽' : '') + ' 일이 이 기간에는 덜 움직입니다(합거).';
    var ro = b.g === '나' ? null : roleOf(ch, b.el);   // 일간 자체는 용신·기신으로 따지지 않는다
    if (ro && ro.k === 'good') s += ' 필요한 기운(' + ro.t + ')이 붙잡히는 셈이라 아쉬운 합입니다.';
    else if (ro && ro.k === 'bad') s += ' 해로운 기운(' + ro.t + ')이 붙잡혀 조용해지는 셈이라 오히려 반가운 합입니다.';
    return s;
  }
  function consult(M, ch, luck, r) {
    var d = ch.pillars.day.s, dEl = M.stemEl(d), sex = ch.gender || (ch.input && ch.input.gender);
    var gl = function (m) {
      var k = m.slice(2), p = m[0] === 'n' ? ch.pillars[k] : luck[k]; if (!p) return null;
      var st = r.kind === 'stem', tg = st ? (m === 'n.day' ? '일간' : M.tenGod(d, p.s)) : M.tenGod(d, M.mainHidden(p.b));
      return { m: m, side: m[0], k: k, c: st ? M.STEM[p.s] : M.BR[p.b], el: st ? M.stemEl(p.s) : M.BR_EL[p.b], tg: tg, g: tg === '일간' ? '나' : GRP[tg] || '' };
    };
    var G = r.members.map(gl).filter(Boolean), Ls = G.filter(function (x) { return x.side === 'l'; }), Ns = G.filter(function (x) { return x.side === 'n'; });
    var lab = function (x) { return (x.side === 'l' ? LUCK_L[x.k] : POS_L[x.k] + (r.kind === 'stem' ? '간' : '지')) + ' ' + x.c + '(' + x.tg + ')'; };
    var head = Ls.map(lab).join('·') + (r.luckOnly ? '' : ' → ' + Ns.map(lab).join('·'));
    var lines = [{ k: '작용', t: relMech(r) }];
    if (!r.luckOnly) lines.push({ k: '궁위', t: Ns.map(function (x) { return GUNG[x.k + '.' + r.kind]; }).join(' / ') });
    // 십신: 누가 누구를 — 생극 관계와 각 십신의 뜻
    var a = Ls[0], b = r.luckOnly ? Ls[1] : Ns.slice().sort(function (x, y) { return (WEIGHT[y.k + '.' + r.kind] || 0) - (WEIGHT[x.k + '.' + r.kind] || 0); })[0];
    if (a && b) {
      var nm = function (x) { return x.g === '나' ? '나 자신(일간)' : x.g + '(' + gMean(x.g, sex) + ')'; }, sk = shengKe(a.el, b.el), t;
      if (r.tone === 'good') {
        t = (r.luckOnly ? '' : '들어오는 ') + nm(a) + (r.luckOnly ? '과 ' : '이 원국의 ') + nm(b) + '과 묶여, 두 일이 한데 엮입니다.';
        if (r.el != null) { var hg = elGroup(dEl, r.el); t += ' 합으로 생기는 ' + EL_K[r.el] + ' 기운은 일간에게 ' + hg + '(' + gMean(hg, sex) + ')이라 그 일이 커집니다.'; }
        if (b.g === '나') t += ' 일간이 합되면 내가 그 일·사람에 매이기 쉽습니다.';
      } else if (r.tone === 'bad') {
        var hit = r.type === '충' || r.type === '천간충', vb = hit ? '치고' : r.type === '형' ? '누르고' : '건드리고';
        t = (r.luckOnly ? LUCK_L[a.k] + '의 ' : '들어오는 ') + nm(a) + ' 운이 ' + (r.luckOnly ? LUCK_L[b.k] + '의 ' : '원국의 ') + nm(b) + '을 ' + vb + ' 있습니다' + (sk ? '(' + sk + ')' : '') + '.';
        if (sk && sk.indexOf('극') > 0) { var aw = sk.charAt(0) === EL_K[a.el], an = r.luckOnly ? LUCK_L[a.k] : '들어오는 운', bn = r.luckOnly ? LUCK_L[b.k] : '원국'; t += aw ? ' ' + an + ' 쪽이 이기는 구조라 ' + (b.g === '나' ? '내가' : b.g + '의 일이') + ' 손상을 받습니다.' : ' ' + bn + ' 쪽이 이기는 구조라 ' + (r.luckOnly ? LUCK_L[a.k] + '의 ' : '들어오는 ') + a.g + '의 일이 들어오다 깨지기 쉽습니다.'; }
        else if (sk && sk.indexOf('생') > 0) t += ' 원래 생해 주는 사이라 도움이 간섭·잔소리로 바뀌는 식으로 나타납니다.';
      } else t = nm(a) + '과 ' + nm(b) + ' 사이의 약한 작용입니다.';
      lines.push({ k: '십신', t: t });
      // 육합·천간합 작용 줄: '묶인 글자는 제 역할이 약해짐' 대신 어느 글자가 붙잡혀 무슨 일이 덜 움직이는지(2026-12-13 사용자 선택: 글자·십신 맞춤)
      if (r.type === '육합' || r.type === '천간합') { var hm = hapMech(ch, r, a, b, sex); if (hm) lines[0].t = hm; }
    }
    if (r.j && r.j.t) lines.push({ k: '판단', t: (r.j.k ? J_L[r.j.k] + ' — ' : '') + r.j.t, j: r.j.k });
    var rl = realLine(ch, r, Ls, Ns, dEl); if (rl) lines.push({ k: '현실', t: rl, j: r.j.k, real: 1 });
    return { head: head, lines: lines };
  }
  function item(M, r, ch, luck) {
    if (ch && luck) {
      var cs = null; try { cs = consult(M, ch, luck, r); } catch (e) { cs = null; }
      if (cs) {
        var key2 = r.w >= 3 ? '<span class="ln-key">핵심 자리</span>' : '';
        return '<li class="ln-cs ' + (r.luckOnly ? 'ln-lo-li' : r.w <= 1 ? 'ln-w1-li' : '') + '"><div class="ln-cs-h"><span class="nc-dot nc-' + r.tone + 'b"></span><b>' + esc(r.name) + '</b>' + (r.luckOnly ? ' <span class="muted">(운끼리)</span>' : '') + key2 + '</div><div class="ln-cs-w">' + esc(cs.head) + '</div>'
          + '<dl class="ln-cs-l">' + cs.lines.filter(function (x) { return x.k === '작용'; }).map(function (x) { return '<div' + (x.real ? ' class="ln-cs-real"' : x.j ? ' class="ln-j-' + x.j + '"' : '') + '><dt>' + x.k + '</dt><dd>' + esc(x.t) + '</dd></div>'; }).join('') + '</dl></li>';
      }
    }
    var key = r.w >= 3 ? '<span class="ln-key">핵심 자리</span>' : '';
    var jj = r.j && r.j.t ? '<span class="ln-j ln-j-' + (r.j.k || 'none') + '">' + (r.j.k ? '<b>' + J_L[r.j.k] + '</b> ' : '') + esc(r.j.t) + '</span>' : '';
    var head = r.luckOnly ? esc(r.l.map(function (k) { return LUCK_L[k]; }).join(' ↔ ')) + ' <span class="muted">(운끼리)</span>' : esc(r.l.map(function (k) { return LUCK_L[k]; }).join('·')) + ' → ' + esc(r.n.map(function (k) { return placeTxt(k, r.kind); }).join('·'));
    return '<li class="' + (r.luckOnly ? 'ln-lo-li' : r.w <= 1 ? 'ln-w1-li' : '') + '"><span class="nc-dot nc-' + r.tone + 'b"></span>' + head + ' · <b>' + esc(r.name) + '</b>' + key
      + '<span class="nc-note">' + esc(explain(r)) + '</span>' + jj + '</li>';
  }
  // opt: { title, note, id, sub:{daeun,seun,wolun 열 머리 글자}, esc }
  function html(M, ch, luck, opt) {
    opt = opt || {};
    if (!ch || !ch.pillars || !luck) return '';
    var cols = (opt.cols || LUCK).filter(function (k) { return LUCK.indexOf(k) >= 0; }), lk = {};
    cols.forEach(function (k) { lk[k] = luck[k] || null; });
    var R = relsOf(M, ch, lk), HR = []; try { HR = hiddenRels(M, ch, lk); } catch (e) { HR = []; }
    var HC = HR.filter(function (r) { return r.core; }), HO = HR.length - HC.length, SY = ''; try { SY = synth(M, ch, lk, R, HR); } catch (e) { SY = ''; }
    var order = { bad: 0, good: 1, other: 2 };
    var sorted = R.slice().sort(function (a, b) { return (b.w - a.w) || (order[a.tone] - order[b.tone]); });
    var shown = sorted.filter(function (r) { return r.tone !== 'other'; }), others = sorted.filter(function (r) { return r.tone === 'other'; });
    var tag = opt.inner ? 'div' : 'section', hh = opt.inner ? 'h3' : 'h2';
    return '<' + tag + ' class="' + (opt.inner ? 'ln-inner' : 'card') + ' nc-card ln-card" id="' + esc(opt.id || 'luckNatalMap') + '"><div class="card-h"><' + hh + '>' + esc(opt.title || '원국 ↔ 운 작용') + '</' + hh + '>' + (opt.note ? '<span class="note">' + esc(opt.note) + '</span>' : '') + '</div>'
      + '<div class="nc-scroll">' + svg(M, ch, lk, R, opt.sub, cols, { hid: HC }) + '</div>'
      + '<div class="nc-keys small muted"><span><i class="nc-k nc-goodb"></i>합</span><span><i class="nc-k nc-badb"></i>충</span><span><i class="nc-k nc-badb nc-kd"></i>형·원진</span>' + (cols.length > 1 ? '<span><i class="nc-k ln-klo"></i>운끼리</span>' : '') + (HC.length ? '<span><i class="nc-k ln-khid"></i>숨은 작용(지장간)</span>' : '') + '<span>굵은 선 = 월지·일지·일간(핵심 자리) · 흐린 선 = 연주·시주</span><span>위 선 = 천간 · 아래 선 = 지지</span></div>' + SY
      + (shown.length ? '<ul class="nc-rels small">' + shown.map(function (r) { return item(M, r, ch, lk); }).join('') + '</ul>' : '<p class="small muted">합·충·형·원진으로 이어지는 글자가 없습니다.</p>')
      + (others.length ? '<details class="nc-det ln-oth"><summary class="small">그 밖의 작용 ' + others.length + '개(파·해·귀문)</summary><ul class="nc-rels small">' + others.map(function (r) { return item(M, r, ch, lk); }).join('') + '</ul></details>' : '')
      + (HR.length ? '<details class="nc-det ln-hid"><summary class="small">숨은 작용(지장간) ' + HC.length + '개' + (HO ? ' · 그 밖 ' + HO + '개' : '') + '</summary><p class="small muted">일간·월지·일지가 낀 통근·투출·명암합·암합만 보여 줍니다(여기 제외). 그림에서는 아래쪽 금색 점선입니다.</p>'
        + (HC.length ? '<ul class="nc-rels small">' + HC.map(function (r) { return '<li class="ln-cs"><div class="ln-cs-h"><span class="nc-dot ln-hiddot"></span><b>' + esc(r.name) + '</b></div><div class="ln-cs-w">' + esc(r.head) + '</div><dl class="ln-cs-l"><div><dt>작용</dt><dd>' + esc(r.mech) + '</dd></div></dl></li>'; }).join('') + '</ul>' : '<p class="small muted">핵심 자리(일간·월지·일지)에 닿는 숨은 작용은 없습니다.</p>')
        + (HO ? '<p class="small muted">연주·시주·월간 쪽 숨은 작용 ' + HO + '개는 목록에서 뺐습니다.</p>' : '') + '</details>' : '')
      + '</' + tag + '>';
  }

  if (typeof document !== 'undefined') {
    var st = document.createElement('style');
    st.textContent = '.ln-card .ln-svg{min-width:0;max-width:560px;margin:0 auto}.ln-card .ln-ch{font-size:24px}.ln-card .ln-luck{stroke:var(--ink-2);stroke-width:1.2;stroke-dasharray:3 2}.ln-sub{font-size:10px}.ln-sep{stroke:var(--line);stroke-width:1}.ln-oth{margin-top:8px}.ln-inner{margin-top:14px;padding-top:12px;border-top:1px dashed var(--line)}.ln-inner .card-h h3{margin:0;font-size:1rem}.ln-card .ln-w3{stroke-width:3.4}.ln-card .ln-w1{opacity:.42;stroke-width:1.6}.ln-card .nc-lt.ln-w3{stroke-width:4px;font-size:11.5px}.ln-card .nc-lt.ln-w1{opacity:.55;stroke-width:4px}.ln-card .ln-lo{stroke-dasharray:1 3;stroke-linecap:round;stroke-width:2.6}.ln-card .ln-dim{opacity:.18}.ln-card .nc-c.ln-focus{stroke:var(--accent);stroke-width:3}.ln-posf{fill:var(--accent);font-weight:800}.ln-simple{--wood:#2FA866;--fire:#E8402F;--earth:#F5B921;--metal:#D9DDE5;--water:#2B303C;--wood-on:#fff;--fire-on:#fff;--earth-on:#2A2100;--metal-on:#1D2230;--water-on:#fff;--surface:#131827}.ln-simple .nc-nm{fill:#EFEAE0}.ln-simple .nc-scroll{margin-top:10px}.ln-simple .ln-svg{max-width:440px;margin:0 auto}.ln-simple .nc-c{stroke:rgba(255,255,255,.1)}.ln-simple .nc-c.nc-day{stroke:#EBD9AA}.theme-mist .ln-simple{--surface:#fff;--surface-2:rgba(0,0,0,.04);--ink-2:#4a4f55;--ink-3:#6f747b;--line:rgba(0,0,0,.12);--accent:#4f6fd8;--bad:#d4583a;--gold:#a8834a}.theme-mist .ln-simple .nc-nm{fill:#20272b}.theme-mist .ln-simple .nc-c{stroke:rgba(0,0,0,.12)}.theme-mist .ln-simple .nc-c.nc-day{stroke:#a8834a}.ln-shid{margin-top:12px;padding-top:10px;border-top:1px dashed rgba(176,138,62,.45)}.ln-shid-h{margin:0 0 2px;font-size:.95rem}.ln-si-hid{border-left-color:#b08a3e!important}.theme-mist .ln-simple{--ln-hid:#8a6a28}.ln-hidl{stroke:#b08a3e!important;stroke-dasharray:2 3;stroke-width:1.3!important;opacity:.9}.nc-hidt{fill:#9a7a35}.ln-khid{border-top:2px dotted #b08a3e!important;background:none!important}.ln-hiddot{background:#b08a3e!important}.ln-hid{margin-top:8px}.ln-syn{margin:10px 0 6px;padding:10px 12px;border-radius:10px;background:rgba(201,160,90,.12);border:1px solid rgba(176,138,62,.3)}.ln-syn-h{font-size:.92rem;margin-bottom:4px}.ln-syn-lead{margin:0 0 6px;font-size:.9rem;line-height:1.6;font-weight:600}.ln-syn-l{margin:0;display:grid;gap:4px}.ln-syn-l>div{display:grid;grid-template-columns:4.2em 1fr;gap:6px;line-height:1.6;font-size:.88rem}.ln-syn-l dt{font-weight:700}.ln-syn-l dd{margin:0}.ln-syn-l dd span{display:block}.ln-syn-bad dt{color:var(--bad,#c24e31)}.ln-syn-good dt{color:var(--good,#2f8a5b)}.ln-syn-hid dt{color:#9a7a35}.ln-cs{padding:10px 0;border-bottom:1px solid var(--line,rgba(0,0,0,.08));list-style:none}.ln-cs:last-child{border-bottom:0}.ln-cs-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:.95rem}.ln-cs-w{margin:2px 0 6px 14px;font-size:.84rem;color:var(--ink-2)}.ln-cs-l{margin:0 0 0 14px;display:grid;gap:4px}.ln-cs-l>div{display:grid;grid-template-columns:2.6em 1fr;gap:6px;line-height:1.6}.ln-cs-l dt{font-weight:700;font-size:.8rem;color:var(--ink-3);padding-top:1px}.ln-cs-l dd{margin:0;font-size:.88rem}.ln-cs-l .ln-cs-real{background:rgba(201,160,90,.12);border-radius:8px;padding:6px 8px;margin-top:2px}.ln-cs-l .ln-cs-real dt{color:var(--ink-2)}.ln-cs-l .ln-cs-real dd{font-weight:600}.ln-cs-l .ln-j-care dd{color:var(--bad,#c24e31)}.ln-cs-l .ln-j-help dd,.ln-cs-l .ln-j-ease dd{color:var(--good,#2f8a5b)}.ln-sl{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:10px}.ln-sl li{line-height:1.65;font-size:.93rem}.ln-si{--ln-rw:#9db6ff;border-radius:12px;padding:10px 12px 11px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-left:3px solid #7FA2FF}.ln-si-bad{--ln-rw:#ff9c84;border-left-color:#FF8A6E}.ln-simple .ln-sh{font:inherit;font-weight:400;letter-spacing:0;text-transform:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-bottom:4px}.ln-simple .ln-si .ln-rw{font-size:.9rem;font-weight:700;color:#9db6ff}.ln-simple .ln-si-bad .ln-rw{color:#ff9c84}.ln-st{color:inherit}.theme-mist .ln-simple .nc-keys{color:#5b6168}.theme-mist .ln-si{--ln-rw:#3f5fc8;background:#f8f6f1;border-color:#ebe5d8;border-left-color:#4f6fd8}.theme-mist .ln-simple .ln-si-bad{--ln-rw:#c24e31;border-left-color:#d4583a}.theme-mist .ln-simple .ln-si .ln-rw{color:#3f5fc8}.theme-mist .ln-simple .ln-si-bad .ln-rw{color:#c24e31}.theme-mist .ln-st{color:#2b3136}.theme-mist .ln-simple .ln-sl-rest{color:#6f747b}.ln-sl-rest{margin:8px 0 0}.ln-story{margin-top:12px}.ln-story p{margin:0 0 10px;line-height:1.9;font-size:.95rem;word-break:keep-all}.ln-klo{border-top:3px dotted var(--ink-2)}.ln-key{display:inline-block;margin-left:6px;padding:0 6px;border-radius:999px;font-size:.78em;font-weight:700;background:var(--surface-2);color:var(--ink-2);border:1px solid var(--line)}.ln-w1-li{opacity:.75}.ln-j{display:block;margin:2px 0 0 14px;font-size:.9em;line-height:1.45;color:var(--ink-2)}.ln-j b{margin-right:4px}.ln-j-help b,.ln-j-ease b{color:var(--good,#2e7d4f)}.ln-j-care b{color:var(--bad)}.ln-j-soft b{color:var(--ink-2)}';
    (document.head || document.documentElement).appendChild(st);
  }

  var api = { simple: simple, explain: explain, svg: svg, judge: judge, PLAIN_REL: PLAIN_REL, touches: touches, LUCK_L: LUCK_L, VERSION: VERSION, NOTE: NOTE, NOTE_LUCK: NOTE_LUCK, PLACE: PLACE, WEIGHT: WEIGHT, roleOf: roleOf, relsOf: relsOf, html: html, toneOf: toneOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MantraLuckNatalMap = api;
})(typeof window !== 'undefined' ? window : globalThis);
