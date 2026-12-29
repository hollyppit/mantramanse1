/* 쌍둥이 참고 문단 (2026-12-29 사용자 "새로운 장을 추가하지 말고 기존 장에 추가하는 식으로")
   · 입력에서 몇째인지 고른 사람에게만. 새 장 없이 성격·일·돈·인연 주제의 첫 장 끝에 한 조각씩 붙인다(reading-text.js 가 c.twinNote 를 그린다).
   · 판정은 /twin-hour.js(시주간명법) 그대로. 원국·점수·기존 본문은 바꾸지 않는다. 잠긴 장은 잠금 안내만 나오므로 함께 가려진다.
   · 고객 화면이라 본문은 쉬운 말, 명리 용어는 근거 접기에만 둔다. */
(function (G) {
  'use strict';
  var R = G.ReportV2 = G.ReportV2 || {};
  var NAME = ['', '첫째', '둘째', '셋째', '넷째', '다섯째'];
  var TOPICS = ['self', 'career', 'wealth', 'love'];
  // 십성 → [한 줄 결, 성격, 일, 돈, 사람, 강점, 조심]
  var T = {
    비견: ['내 방식대로 해내는 힘', '누가 정해 주는 것보다 스스로 정할 때 힘이 나기 쉬워요.', '일은 혼자 맡아 끝까지 가는 방식이 편할 수 있어요.', '돈은 내 몫이 분명해야 마음이 놓이는 편이기 쉬워요.', '친한 사이일수록 지고 들어가기 싫어할 수 있어요.', '남에게 기대지 않고 버티는 힘이 있어요.', '도움을 청할 때를 놓치고 혼자 끌어안기 쉬워요.'],
    겁재: ['지기 싫은 마음이 앞서는 힘', '비교할 상대가 있으면 속도가 붙기 쉬워요.', '겨루는 자리에서 일이 잘 풀릴 수 있어요.', '벌 때도 쓸 때도 크게 움직이기 쉬워요.', '사람에게 화끈하지만 서운함도 오래 남을 수 있어요.', '밀리는 상황에서도 다시 붙는 근성이 있어요.', '이기려다 돈이나 사람을 함께 잃지 않게 한 박자 쉬는 게 좋아요.'],
    식신: ['천천히 솜씨를 쌓는 힘', '좋아하는 걸 손에 익을 때까지 붙드는 편이기 쉬워요.', '만들고 가꾸는 일이 잘 맞을 수 있어요.', '돈은 솜씨가 쌓인 만큼 따라오기 쉬워요.', '챙겨 먹이고 편하게 해 주는 방식으로 마음을 표현하기 쉬워요.', '꾸준함이 그대로 실력이 돼요.', '편한 자리에 오래 머물러 바꿀 때를 늦출 수 있어요.'],
    상관: ['말과 재치로 판을 바꾸는 힘', '남이 그냥 넘기는 불편함이 눈에 잘 들어오기 쉬워요.', '새 방법을 내놓는 자리에서 빛날 수 있어요.', '재주를 직접 팔 때 돈이 붙기 쉬워요.', '솔직한 한마디가 매력이자 불씨가 될 수 있어요.', '표현력과 아이디어가 좋아요.', '맞는 말도 순서를 바꿔 하면 덜 부딪혀요.'],
    편재: ['기회를 보고 먼저 움직이는 힘', '가만히 기다리기보다 나가서 만들어 보는 편이기 쉬워요.', '사람과 물건이 오가는 곳의 일이 맞을 수 있어요.', '돈을 크게 돌리는 데 거리낌이 적은 편이기 쉬워요.', '사람을 넓게 사귀고 분위기를 잘 살리기 쉬워요.', '사교성과 결단이 빨라요.', '벌인 일이 많아지면 마무리와 지출 관리가 밀릴 수 있어요.'],
    정재: ['차곡차곡 지키는 힘', '눈에 보이고 셈이 맞는 것을 믿는 편이기 쉬워요.', '정확함이 필요한 자리에서 인정받기 쉬워요.', '모으고 관리하는 데 강할 수 있어요.', '말보다 약속을 지키는 것으로 마음을 보이기 쉬워요.', '성실하고 살림이 야무져요.', '따지다가 좋은 기회를 지나칠 수 있어요.'],
    편관: ['부담 속에서 해내는 힘', '급하고 어려운 상황에서 오히려 정신이 또렷해지기 쉬워요.', '책임이 무거운 일을 맡게 되기 쉬워요.', '돈은 지키려는 마음이 앞설 수 있어요.', '의리가 있지만 긴장을 풀기까지 시간이 걸릴 수 있어요.', '위기에서 결단하고 버텨요.', '쉬는 법을 따로 정해 두지 않으면 몸이 먼저 지칠 수 있어요.'],
    정관: ['믿고 맡길 수 있게 하는 힘', '규칙과 체면을 살피며 움직이는 편이기 쉬워요.', '조직과 절차가 있는 곳이 편할 수 있어요.', '무리하지 않는 쪽의 돈 관리를 고르기 쉬워요.', '예의와 책임감으로 신뢰를 얻기 쉬워요.', '한결같고 책임감이 있어요.', '남의 눈을 살피다 하고 싶은 말을 미룰 수 있어요.'],
    편인: ['남다르게 읽어 내는 힘', '겉보다 속사정을 먼저 짚어 보는 편이기 쉬워요.', '한 분야를 깊게 파는 일이 맞을 수 있어요.', '돈보다 흥미가 먼저일 때가 있어요.', '소수와 깊게 지내는 편이기 쉬워요.', '직관과 몰입이 좋아요.', '생각이 길어져 시작이 늦어질 수 있어요.'],
    정인: ['배우고 품어 주는 힘', '먼저 알아보고 이해한 뒤에 움직이는 편이기 쉬워요.', '글·자격·가르침과 가까운 일이 편할 수 있어요.', '돈은 안정적인 쪽을 좋아하기 쉬워요.', '들어 주고 감싸 주는 역할을 맡기 쉬워요.', '받아들이는 폭이 넓고 차분해요.', '기다리기만 하면 내 몫을 놓칠 수 있어요.']
  };
  var on = function () { return !G.MANTRA_FLAGS || G.MANTRA_FLAGS.twinHour !== false; };

  // 주제별 문단. 판정할 수 없으면 self 에만 사유를 적는다.
  function notes(M, TH, ch, n) {
    var t = TH.twin(M, ch, n), me = NAME[n];
    if (!t.ok) return { self: { paragraphs: [ch.pillars.hour ? '태어난 시간의 글자 구성상 ' + me + '에게 따로 붙일 글자가 정해지지 않아요. 근거 없이 지어내지 않고, 타고난 사주 그대로의 풀이를 보여 드려요.' : '태어난 시간을 알아야 태어난 순서에 따른 차이를 볼 수 있어요. 시간을 확인해 출생정보를 고쳐 주세요.'] } };
    var x = T[t.tg];
    var others = (n === 1 ? [2] : [1, 2, 3, 4].slice(0, n - 1)).map(function (k) {
      var o = TH.twin(M, ch, k); return o.ok ? { name: NAME[k], tg: o.tg } : null;
    }).filter(Boolean);
    // 순서가 달라도 같은 십성이 나오는 사주가 있다(첫째·둘째 기준 약 13%). 그때는 '다르다'고 쓰지 않는다
    var same = others.filter(function (o) { return o.tg === t.tg; }).map(function (o) { return o.name; });
    var diff = others.filter(function (o) { return o.tg !== t.tg; }).map(function (o) { return o.name + '는 ‘' + T[o.tg][0] + '’'; });
    var alike = same.length > 0 && !diff.length;
    var lead = '위 풀이에 더해, ' + (alike ? '' : '같은 사주를 나눈 쌍둥이라도 ') + me + '에게는 ‘' + x[0] + '’ 쪽이 함께 보일 수 있어요.';
    var title = alike ? '쌍둥이라서 닮은 점' : '쌍둥이라서 다른 점', compare = [];
    if (same.length) compare.push('같은 방법으로 보면 ' + same.join('·') + '도 ' + me + '와 같은 힘이 먼저 보여요.' + (alike ? ' 이 방법으로는 서로의 차이가 드러나지 않아요. 비슷하게 움직이기 쉬운 사이로 보고, 실제로 다른 점은 자라 온 환경과 맡아 온 역할에서 찾아보는 편이 좋아요.' : ''));
    if (diff.length) compare.push((same.length ? '' : '같은 방법으로 보면 ') + diff.join(', ') + ' 쪽이에요. 누가 낫다는 뜻이 아니라, 같은 일을 만났을 때 먼저 꺼내는 방식이 다를 수 있다는 뜻이에요.');
    return {
      self: { title: title, paragraphs: [lead + ' ' + x[1], x[5] + ' 다만 ' + x[6]].concat(compare.length ? [compare.join(' ')] : []),
        basis: '태어난 순서마다 ‘나’를 대신하는 글자를 하나씩 정해 보는 방법(시주간명법)입니다. ' + me + '는 ' + t.glyph.label + '의 ' + t.glyph.char + ', 십성으로는 ' + t.tg + '입니다. 성별이 같은 일란성 쌍둥이를 대상으로 하고, 확인된 사례가 몇 건에 그쳐 참고로만 보세요. 본문과 점수는 타고난 사주 그대로입니다.' },
      career: { title: title, paragraphs: [lead + ' ' + x[2]] },
      wealth: { title: title, paragraphs: [lead + ' ' + x[3]] },
      love: { title: title, paragraphs: [lead + ' ' + x[4]] }
    };
  }

  // 장은 늘리지 않는다. 주제마다 처음 나오는 본문 장 하나에 twinNote 를 단다. 주제 구분이 없는 구성이면 첫 장에 성격 문단만.
  function add(rep, M, ch) {
    var TH = G.MantraTwinHour, n = +(ch && ch.input && ch.input.twin) || 0;
    if (!on() || !TH || !rep || !rep.chapters || !rep.chapters.length || n < 1 || n > 5) return rep;
    var N = notes(M, TH, ch, n), list = rep.chapters, pick = {};
    // 게시 목차는 editorialTopicId, 기본 구성은 구획 번호(readingSection 1 나 · 5 일 · 6 돈 · 7 인연)로 주제를 안다
    var SEC = { 1: 'self', 5: 'career', 6: 'wealth', 7: 'love' };
    var usable = function (c) { return c && (c.readingCore || c.readingDeferred) && !c.mergedInto && !c.readingSupplementary && c.editorialTopicId !== 'creative'; };
    var topicOf = function (c) { return c.editorialTopicId || SEC[c.readingSection]; };
    TOPICS.forEach(function (topic) {
      if (!N[topic]) return;
      for (var i = 0; i < list.length; i++) if (usable(list[i]) && topicOf(list[i]) === topic) { pick[i] = N[topic]; return; }
    });
    if (!Object.keys(pick).length) for (var j = 0; j < list.length; j++) if (usable(list[j])) { pick[j] = N.self; break; }
    return Object.assign({}, rep, { chapters: list.map(function (c, i) { return pick[i] ? Object.assign({}, c, { twinNote: pick[i] }) : c; }) });
  }

  R.TwinNotes = { add: add, notes: notes, T: T };
})(typeof window !== 'undefined' ? window : globalThis);
