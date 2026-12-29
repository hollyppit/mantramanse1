/* 쌍둥이 시주간명법 — 판정 모듈 (2026-12-29)
   · 표시 전용: 엔진(Manse)과 원국(ch)은 읽기만 한다. 값을 바꾸지 않는다.
   · 근거(원문 확인):
     [A] 이흥신·김만태(2021), 「쌍둥이[雙生兒] 사주 이론의 분석 및 간명(看命)에 관한 연구」, 문화와융합 43(12), 1177~1193쪽
     [B] 장윤영(2024), 「시주간명법에 따른 쌍둥이[雙生兒] 사주 연구」, 문화와융합 46(2 특별호), 653~663쪽
     [C] 양혜경(2021), 「同一四柱의 相異한 運命에 관한 硏究」, 대구한의대 박사학위논문, 93~94쪽 — 새 배치 규칙은 없고 한계를 밝힌다
     [D] 이흥신(2023), 「쌍둥이[雙生兒] 사주의 명리학적 간명(看命)에 관한 연구」, 동방문화대학원대학교 박사학위논문 — 35쪽 시주간명법 배치(첫째~다섯째)는 [A]와 같다
   · 출생 순서 배치는 [A] 1182쪽(2026-12-29 사용자 선택). [B] 654쪽은 배치가 달라 참고로만 적는다.
   · 근거가 없는 곳은 규칙을 만들지 않고 todo 로 남긴다. */
(function (G) {
  'use strict';
  var VERSION = 'twin-hour-20261229';
  var PK = { year: '년', month: '월', day: '일', hour: '시' };
  var ORDERS = [
    { n: 1, name: '첫째', from: '시천간' },
    { n: 2, name: '둘째', from: '시지' },
    { n: 3, name: '셋째', from: '시지 지장간 여기' },
    { n: 4, name: '넷째', from: '시지 지장간 중기' },
    { n: 5, name: '다섯째', from: '시지 지장간 본기' }
  ];
  // 십성별 풀이 낱말: [B] 사례(657~660쪽)에 실제로 나온 것만. 정재·편관·정관·편인은 논문에 설명이 없어 비워 둔다.
  var PERSON = { 비견: '주체성·고집·자존심·독립심', 겁재: '욕심·지기 싫어함', 식신: '순수·낙천', 상관: '재치·언변·다재다능·파격', 편재: '사교성·과감성·활동성', 정인: '학문·문서·자애로움' };
  var WORK = { 식신: '제조·생산', 상관: '개인 사업(상관생재)', 편재: '사업·투자·유통', 정인: '학문·문서' };
  var SCOPE = [
    '대상은 성별이 같은 일란성 쌍둥이입니다. 성별이 다른 쌍둥이는 대운 흐름이 달라 연구에서 제외됐습니다([A] 1178쪽).',
    '논문의 검증은 사례 몇 건에 그칩니다. 3명 이상은 저자의 주장이며 직접 분석한 사례가 없습니다([B] 662쪽).',
    '[B] 654쪽은 3명 이상 배치를 첫째 시간·둘째 여기·셋째 중기·넷째 정기로 다르게 적었습니다. 여기서는 [A] 1182쪽 배치를 씁니다.',
    '[C] 93~94쪽은 동일사주는 팔자 그대로 볼 수 있다고 결론짓고, 시간을 형·시지를 동생으로 보는 방법의 검증 자료가 부족하며 3명 이상 간법은 정립되지 않았다고 적었습니다.',
    '[A] 저자의 2023년 박사논문은 시주간명법 배치를 같은 순서로 설명하지만(35쪽), 실증분석 대상에는 넣지 않았고 아직 시행 단계라고 적었습니다(151쪽). 저자가 더 낫다고 본 것은 시지 지장간을 여기부터 형제 순서로 쓰는 별도의 방법(3명까지)입니다.',
    '태어난 시(時)가 서로 다르면 각자의 시주로 일반 간명을 합니다. 이 모듈은 같은 시주를 함께 쓰는 경우를 봅니다.'
  ];

  var group = function (M, tg) { return M.TG_GROUP[Math.floor(M.TG.indexOf(tg) / 2)]; };
  var chName = function (M, part, v) { return part === 'stem' ? M.STEM[v] : M.BR[v]; };

  // 원국 여덟 글자를 주체(me = 천간 번호) 기준 십성으로 읽는다. 지지는 본기로 환산(사례 6건의 읽기와 같음). skip = 주체 자신의 자리.
  function positions(M, ch, me, skip) {
    var out = [];
    ['year', 'month', 'day', 'hour'].forEach(function (pos) {
      var p = ch.pillars[pos]; if (!p) return;
      ['stem', 'branch'].forEach(function (part) {
        if (skip === pos + '.' + part) return;
        var v = part === 'stem' ? p.s : p.b, s = part === 'stem' ? p.s : M.mainHidden(p.b), tg = M.tenGod(me, s);
        out.push({ pos: pos, part: part, label: PK[pos] + (part === 'stem' ? '간' : '지'), char: chName(M, part, v), tg: tg, group: group(M, tg) });
      });
    });
    return out;
  }
  function topics(M, ch, pos) {
    var spouse = ch.gender === 'M' ? '재성' : '관성';
    var pick = function (g) { return pos.filter(function (x) { return x.group === g; }); };
    return { spouseGroup: spouse, spouse: pick(spouse), wealth: pick('재성'), officer: pick('관성'), output: pick('식상'), resource: pick('인성') };
  }
  function glyph(M, ch, n) {
    var h = ch.pillars.hour, hid = M.HIDDEN[h.b].map(function (x) { return x[0]; });
    if (n === 1) return { part: 'stem', char: M.STEM[h.s], stem: h.s, el: M.stemEl(h.s), label: '시천간', skip: 'hour.stem' };
    if (n === 2) return { part: 'branch', char: M.BR[h.b], stem: M.mainHidden(h.b), el: M.stemEl(M.mainHidden(h.b)), label: '시지', skip: 'hour.branch', via: M.STEM[M.mainHidden(h.b)] };
    var i = n === 3 ? 0 : n === 5 ? hid.length - 1 : (hid.length === 3 ? 1 : -1);
    if (i < 0) return null;
    return { part: 'hidden', char: M.STEM[hid[i]], stem: hid[i], el: M.stemEl(hid[i]), label: '시지 ' + M.BR[h.b] + ' 지장간 ' + (n === 3 ? '여기' : n === 4 ? '중기' : '본기'), skip: 'hour.branch' };
  }
  function daeun(M, ch, me, n) {
    var d = ch.pillars.day.s;
    return ((ch.daeun && ch.daeun.list) || []).map(function (x) {
      var row = { startAge: x.startAge, startYear: x.startYear, startMs: x.startMs, gz: M.STEM[x.s] + M.BR[x.b], general: { stem: M.tenGod(d, x.s), branch: M.tenGod(d, M.mainHidden(x.b)) }, twin: null };
      if (me != null && n === 1) row.twin = { part: '운간', char: M.STEM[x.s], tg: M.tenGod(me, x.s) };
      if (me != null && n === 2) row.twin = { part: '운지', char: M.BR[x.b], tg: M.tenGod(me, M.mainHidden(x.b)) };
      return row;
    });
  }

  // 일반 명리 쪽: 일간이 주체. 쌍둥이 쪽과 같은 틀로 읽어 나란히 비교할 수 있게 한다.
  function general(M, ch) {
    var d = ch.pillars.day.s, pos = positions(M, ch, d, 'day.stem');
    var month = M.tenGod(d, M.mainHidden(ch.pillars.month.b)), dayB = M.tenGod(d, M.mainHidden(ch.pillars.day.b));
    return { char: M.STEM[d], el: M.stemEl(d), monthTg: month, dayBranchTg: dayB, positions: pos, topics: topics(M, ch, pos) };
  }

  function twin(M, ch, n) {
    var order = ORDERS[n - 1];
    if (!order) return { ok: false, reason: '출생 순서는 첫째~다섯째만 있습니다.' };
    if (!ch || !ch.pillars || !ch.pillars.hour) return { ok: false, order: order, reason: '태어난 시간을 몰라 시주가 없으므로 시주간명법을 적용할 수 없습니다.' };
    var g = glyph(M, ch, n);
    if (!g) return { ok: false, order: order, todo: true, reason: 'TODO: 시지 ' + M.BR[ch.pillars.hour.b] + '에는 중기가 없습니다(지장간 2개). 두 논문 모두 이 경우를 다루지 않아 적용 글자를 정하지 않습니다.' };
    var tg = M.tenGod(ch.pillars.day.s, g.stem), pos = positions(M, ch, g.stem, g.skip);
    // 용(用) 후보: [B] 661쪽 — 첫째는 년·월·일의 천간, 둘째는 년·월·일의 지지
    var yong = n <= 2 ? pos.filter(function (x) { return x.pos !== 'hour' && x.part === (n === 1 ? 'stem' : 'branch'); }) : null;
    var why = ['적용 글자: ' + order.name + ' → ' + g.label + ' ' + g.char + ' ([A] 1182쪽)',
      '성격은 적용 글자가 일간 ' + M.STEM[ch.pillars.day.s] + ' 기준으로 어떤 십성인지로 읽습니다([B] 657~660쪽 사례).',
      '배우자·재물·직업 글자는 적용 글자를 \'나\'로 놓고 원국을 다시 읽습니다([A] 1186~1187쪽, [B] 661쪽).'];
    if (g.via) why.push('시지 ' + g.char + '는 본기 ' + g.via + '로 환산해 십성을 셉니다(논문 사례의 읽기 방식).');
    var notes = [], todos = ['격(格) 판정: 두 논문 모두 정하기 어렵다고 적었습니다([A] 1188쪽, [B] 661쪽).', '직업: 정해진 판정 규칙이 없습니다. 십성과 글자 위치만 보여 줍니다.'];
    if (n === 2) notes.push('둘째(시지를 본기로 환산)와 다섯째(본기)는 십성이 같게 나옵니다. 논문은 이 점을 다루지 않습니다.');
    if (n === 5) notes.push('다섯째(본기)는 둘째(시지)와 십성이 같게 나옵니다. 논문은 이 점을 다루지 않습니다.');
    if (n >= 3) { todos.push('대운: 운간·운지 기준은 첫째·둘째만 있습니다. 셋째 이후는 근거가 없습니다.'); todos.push('용(用) 고르기: 첫째·둘째 기준만 있습니다.'); }
    if (n >= 4) notes.push('넷째 이후는 출산에 시간이 걸려 시주가 달라졌을 수 있습니다([A] 1182쪽). 태어난 시각을 확인하세요.');
    return { ok: true, order: order, glyph: g, tg: tg, group: group(M, tg), person: PERSON[tg] || null, work: WORK[tg] || null, positions: pos, topics: topics(M, ch, pos), yong: yong, daeun: daeun(M, ch, g.stem, n), why: why, notes: notes, todos: todos };
  }

  // 시지지장간 간명법([D] 54·62~63쪽): 일간은 그대로 두고, 시지 지장간을 여기부터 형제 순서대로 격(格)으로 잡는다. 3명까지([D] 151쪽).
  //  지장간이 2개인 子·卯·酉는 사례에서 둘째가 정기를 쓴다. 희신·기신은 저자의 종합 판단이라 만들지 않는다.
  function jijang(M, ch, n) {
    var order = n >= 1 && n <= 3 ? { n: n, name: ORDERS[n - 1].name } : null;
    if (!order) return { ok: false, reason: 'TODO: 시지지장간 간명법은 셋째까지만 다룹니다([D] 151쪽).' };
    if (!ch || !ch.pillars || !ch.pillars.hour) return { ok: false, order: order, reason: '태어난 시간을 몰라 시주가 없으므로 시지지장간 간명법을 적용할 수 없습니다.' };
    var b = ch.pillars.hour.b, hid = M.HIDDEN[b].map(function (x) { return x[0]; }), d = ch.pillars.day.s;
    if (n > hid.length) return { ok: false, order: order, todo: true, reason: 'TODO: 시지 ' + M.BR[b] + '는 지장간이 2개라 셋째에게 적용할 글자가 없습니다. 논문에도 이 경우가 없습니다.' };
    var stem = hid[n - 1], tg = M.tenGod(d, stem), layer = n === 1 ? '여기' : n === hid.length ? '정기' : '중기';
    var gyeok = tg === '비견' ? '건록격' : tg === '겁재' ? (M.yang(d) ? '양인격' : '겁재격') : tg + '격';
    var why = ['적용 글자: ' + order.name + ' → 시지 ' + M.BR[b] + ' 지장간 ' + layer + ' ' + M.STEM[stem] + ' ([D] 54쪽)',
      '일간 ' + M.STEM[d] + '는 그대로 두고, 적용 글자를 일간 기준 십성의 격(格)으로 잡습니다([D] 62~63쪽).',
      '그래서 배우자·재물·육친 글자와 대운은 일반 분석과 같습니다. 순서에 따라 달라지는 것은 격입니다.'];
    return { ok: true, order: order, stem: stem, char: M.STEM[stem], el: M.stemEl(stem), layer: layer, tg: tg, gyeok: gyeok, why: why,
      notes: ['저자는 사례 31건 중 29건을 이 방법으로 풀이할 수 있었다고 적었습니다([D] 146~147쪽). 저자 본인의 해석으로 낸 결과입니다.', '대운·세운은 쌍둥이 정보가 부족해 검증하지 못했다고 밝혔습니다([D] 150쪽).'],
      todos: ['희신·기신: 저자가 격국·억부·조후를 종합해 판단합니다. 정해진 판정 순서가 없어 넣지 않았습니다.', '넷째 이후: 이 방법으로는 다루지 않습니다.'] };
  }

  // 쌍둥이끼리의 궁합(2026-12-29 사용자 요청): 각자의 적용 글자를 '나'로 놓고 서로를 읽는다. 논문에 판정 규칙이 없어 점수는 매기지 않는다.
  var EL_NAME = ['목', '화', '토', '금', '수'];
  function pair(M, ch, me, other) {
    var a = twin(M, ch, me), b = twin(M, ch, other);
    if (me === other) return { ok: false, reason: '서로 다른 순서를 골라 주세요.' };
    if (!a.ok) return { ok: false, reason: a.reason };
    if (!b.ok) return { ok: false, reason: b.reason };
    var x = a.glyph.stem, y = b.glyph.stem, ex = a.glyph.el, ey = b.glyph.el, d = Math.abs(x - y);
    var sub = function (e) { return EL_NAME[e] + (e === 0 || e === 3 ? '이' : '가'); }, obj = function (e) { return EL_NAME[e] + (e === 0 || e === 3 ? '을' : '를'); };
    var elRel = ex === ey ? '비화(같은 ' + EL_NAME[ex] + ')' : (ex + 1) % 5 === ey ? '내 ' + sub(ex) + ' 상대 ' + obj(ey) + ' 생함' : (ey + 1) % 5 === ex ? '상대 ' + sub(ey) + ' 내 ' + obj(ex) + ' 생함' : (ex + 2) % 5 === ey ? '내 ' + sub(ex) + ' 상대 ' + obj(ey) + ' 극함' : '상대 ' + sub(ey) + ' 내 ' + obj(ex) + ' 극함';
    // 천간합: 甲己·乙庚·丙辛·丁壬·戊癸 / 천간충: 甲庚·乙辛·丙壬·丁癸
    var bond = d === 5 ? '천간합' : d === 6 && Math.min(x, y) < 4 ? '천간충' : null;
    return { ok: true, me: a, other: b, otherToMe: M.tenGod(x, y), meToOther: M.tenGod(y, x), elRel: elRel, bond: bond };
  }

  var api = { pair: pair, jijang: jijang, version: VERSION, ORDERS: ORDERS, SCOPE: SCOPE, PERSON: PERSON, WORK: WORK, general: general, twin: twin, daeun: daeun };
  G.MantraTwinHour = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
