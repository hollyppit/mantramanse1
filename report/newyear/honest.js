/* 신년운세 '솔직하게, 올해' 카드(2026-12-16 사용자 "토정비결 신년운세에도 솔직한 판정"): 상세풀이·만세력과 같은 판정(life-verdict·shadow-verdict·marriage-verdict)에서
   그해(Y)에 걸린 것만 골라 분야 장(재물·직업·인연·건강)마다 카드로 돌려준다. 계산은 새로 하지 않고 세 판정의 해 목록을 읽기만 한다.
   판정 파일이나 사주 자료(ReportV2.SajuData)가 없으면 빈 결과(장은 그대로). 문장은 쉬운 말만 — 명리 용어·센 낱말·% 없음(tests/newyear-honest-sim.cjs). */
(function (root) {
  'use strict';
  function chartOf(M, b) {
    var inp = { year: b.year, month: b.month, day: b.day, calendar: b.calendar === 'lunar' ? 'lunar' : 'solar', leap: !!b.leap };
    if (Number.isInteger(b.hour)) { inp.hour = b.hour; inp.minute = Number.isInteger(b.minute) ? b.minute : 0; }
    if (b.gender === 'M' || b.gender === 'F') inp.gender = b.gender;
    ['timeMode', 'jasi', 'lon', 'tz', 'school'].forEach(function (k) { if (b[k] != null) inp[k] = b[k]; });
    return M.compute(inp);
  }
  var has = function (a, Y) { return (a || []).some(function (q) { return q && q.y === Y; }); };
  var axis = function (sh, k) { return ((sh && sh.axes) || []).filter(function (a) { return a.k === k; })[0] || null; };
  var axHit = function (sh, k, Y) { var a = axis(sh, k); return a && a.lv !== 'low' && has(a.years, Y) ? a : null; };
  var C = function (tone, label, key, text, tip) { return { tone: tone, label: label, key: key, text: text || '', tip: tip || '' }; };

  /* 2026-12-16 사용자 "신년운세에도 마음 다루기 카드, 글만 주르륵 말고 가독성 있게": 만세력 심리 솔루션·상세풀이 5단계와 같은 문안(psych-life.js DOM)으로,
     위 '솔직하게, 올해' 카드가 이미 고른 올해 신호만 영역으로 옮겨 올라오기 쉬운 마음(칩)·마음 다루기·이렇게 해 보세요(문장마다 한 줄)로 돌려준다. 이성 관계 카드는 옮기지 않는다. */
  var MIND_MAP = { '큰돈 나가는 해': ['money', 'bad'], '사기·배신': ['money', 'bad'], '돈 떼임·보증': ['money', 'bad'], '흔들리는 해': ['work', 'bad'], '오르는 해': ['work', 'good'], '구설·다툼': ['law', 'bad'],
    '결혼': ['love', 'good'], '부부 사이': ['split', 'bad'], '몸 조심': ['body', 'bad'] };
  var MIND_NAME = { love: '연애·결혼', split: '부부 사이', kid: '자녀', law: '구설·다툼', money: '큰돈 나갈 일', work: '일·직장', body: '몸' };
  var lines = function (t) { return String(t || '').split(/\.\s+/).map(function (x) { return x.replace(/\.$/, '').trim(); }).filter(Boolean); };
  function mindOf(out, PL) {
    var res = { wealth: [], career: [], love: [], health: [] }; if (!PL || !PL.DOM) return res;
    Object.keys(res).forEach(function (key) {
      var seen = {};
      (out[key] || []).forEach(function (c) {
        var m = MIND_MAP[c.label] || (c.label === '관계' ? ['love', c.tone === 'good' ? 'good' : 'bad'] : c.label === '자녀' ? ['kid', c.tone === 'good' ? 'good' : 'bad'] : null);
        if (!m || seen[m[0] + m[1]]) return; seen[m[0] + m[1]] = 1;
        var d = PL.DOM[m[0]], s = d && d[m[1]]; if (!s) return;
        res[key].push({ tone: m[1] === 'good' ? 'good' : 'warn', label: MIND_NAME[m[0]], key: s.stress.split(' — ')[0], emo: s.emo.slice(), mind: lines(s.mind), act: lines(s.act) });
      });
    });
    return res;
  }
  function build(birth, Y, M, deps) {
    var g = function (n) { return (deps && deps[n]) || root[n]; };
    var LV = g('MantraLife'), SH = g('MantraShadow'), MV = g('MantraMarriage'), RV = g('ReportV2'), SD = RV && RV.SajuData;
    if (!M || !LV || !SH || !MV || !SD || !birth) return null;
    var now = Date.UTC(Y, 1, 10), ch, sd, lv = null, sh = null, mv = null;
    try { ch = chartOf(M, birth); sd = SD.build(ch, { now: now }); } catch (e) { return null; }
    try { lv = LV.build(M, ch, sd, { now: now }); } catch (e) { }
    try { sh = SH.build(M, ch, sd, { now: now }); } catch (e) { }
    try { mv = MV.build(M, ch, sd, { now: now }); } catch (e) { }
    var age = Y - (+birth.year), out = { wealth: [], career: [], love: [], health: [] };
    // 2026-12-16: 어린이(10살)에게 '아이 일로 마음 쓸 해'·'큰돈'·'계약' 카드가 나오던 것 — 돈·직장·연애·자녀 카드는 어른(19살~)만. 시험·도와주는 사람·몸은 나이 상관없이
    var adult = age >= 19;

    // 재물
    var Mo = lv && lv.money, home = lv && lv.good && lv.good.home;
    if (adult && Mo && Mo.loss && Mo.loss.lv !== 'low' && has(Mo.loss.years, Y)) out.wealth.push(C(Mo.loss.lv === 'high' ? 'hot' : 'warn', '큰돈 나가는 해', '목돈이 한꺼번에 빠져나가기 쉬운 해예요', '', '큰 투자·큰 구매는 한 번 더 미루고 따져 보세요.'));
    var vf = adult && axHit(sh, 'vfraud', Y); if (vf) out.wealth.push(C(vf.lv === 'high' ? 'hot' : 'warn', '사기·배신', '돈 걸린 부탁과 동업에서 뒤통수를 조심할 해예요', '', '돈 걸린 일은 혼자 정하지 말고, 약속은 글로 남기세요.'));
    var vl = adult && axHit(sh, 'vlend', Y); if (vl) out.wealth.push(C(vl.lv === 'high' ? 'hot' : 'warn', '돈 떼임·보증', '빌려준 돈을 돌려받기 어려운 해예요', '', '보증은 거절, 빌려줄 돈은 못 받아도 괜찮은 만큼만.'));
    if (adult && has(home, Y)) out.wealth.push(C('good', '집·계약', '집·계약 같은 문서 일이 풀리는 해예요', '', '집을 알아보거나 계약할 일은 올해 맞춰 보세요.'));

    // 직업·사업
    var W = lv && lv.work, G = (lv && lv.good) || {};
    if (W && adult && age <= 62 && has(W.up, Y)) out.career.push(C('good', '오르는 해', '인정받고 올라가기 좋은 해예요', '', '승진·평가·자격증을 노리거나, 더 좋은 자리로 옮겨 보세요.'));
    if (W && adult && age <= 62 && has(W.fire, Y)) out.career.push(C('warn', '흔들리는 해', '윗사람과 부딪히거나 자리가 바뀌기 쉬운 해예요', '', '홧김에 그만두지 말고, 다음 자리부터 정해 두세요.'));
    if (has(G.exam, Y)) out.career.push(C('good', '시험·자격증', '공부한 게 결과로 나오는 해예요', '', '미뤄 둔 시험이나 자격증을 올해 보세요.'));
    if (has(G.gui, Y)) out.career.push(C('good', '도와주는 사람', '나를 끌어 주는 사람을 만나는 해예요', '', '모임과 소개 자리를 피하지 마세요.'));
    var vs = adult && axHit(sh, 'vsuit', Y); if (vs) out.career.push(C(vs.lv === 'high' ? 'hot' : 'warn', '구설·다툼', '말이나 계약 문제로 일이 커지기 쉬운 해예요', '', '계약은 글로, 중요한 대화는 기록으로 남기세요.'));

    // 연애·인연
    if (mv && adult) {
      var Mr = mv.marry || {}, Re = mv.remarry || {}, K = mv.child || {}, A = mv.affair || {};
      var div = false,   // 2026-12-16 사용자 요청: 신년운세엔 '부부 사이 흔들릴 해' 시기 카드 없음(아래 '평소 부부 사이' 당부만)
         bad = !div && has(Mr.bad, Y), wed = age >= 20 && age <= 60 && has(Mr.years, Y);
      if (wed) out.love.push(C('good', '결혼', '결혼까지 이어질 사람이 가까이 오는 해예요', '', '만나는 사람이 있다면 결혼 이야기를 꺼내 보세요.'));
      else if (!bad && !div && has(Mr.good, Y)) out.love.push(C('good', '관계', '서로 마음이 잘 통하는 해예요', '', '고백하거나 먼저 사과하기 좋은 때예요.'));
      if (bad) out.love.push(C('warn', '관계', '말 한마디에 크게 다투기 쉬운 해예요', '', '이별 같은 큰 결정은 감정이 가라앉은 뒤로 미루세요.'));
      if (div) out.love.push(C('hot', '부부 사이', '부부 사이가 크게 흔들릴 수 있는 해예요', '', '이 해에는 별거·이별 같은 큰 결정을 미루고, 대화를 끊지 마세요.'));
      if (A.lv && A.lv !== 'low' && age >= 18 && age <= 65 && has(A.years, Y)) out.love.push(C(A.lv === 'high' ? 'hot' : 'warn', '이성 관계', '마음이 흔들리는 인연이 찾아오기 쉬운 해예요', '', '한 사람에게 마음을 정했다면, 오해 살 만한 자리는 처음부터 만들지 마세요.'));
      if (age >= 20 && age <= 45 && has(K.years, Y)) out.love.push(C('good', '자녀', '아이 소식을 기대해 볼 만한 해예요', '', '아이를 바란다면 올해 맞춰 준비해 보세요.'));
      if (age <= 55 && has(K.bad, Y)) out.love.push(C('warn', '자녀', '아이 일로 마음 쓸 일이 생기기 쉬운 해예요', '', '아이 건강과 마음을 한 번 더 들여다보세요.'));
    }

    // 건강
    var B = lv && lv.body;
    if (B && has(B.years, Y)) out.health.push(C('warn', '몸 조심', '다치거나 수술을 조심할 해예요', '피곤한 일이 한꺼번에 몰려요.', '운전·운동·높은 곳 작업은 평소보다 더 조심하고, 미뤄 둔 검진은 상반기에 끝내 두세요.'));
    out.mind = mindOf(out, g('MantraPsychLife'));   // 2026-12-16 올해 카드가 고른 것만 마음 다루기로('평소' 카드 앞에서)
    // 올해 해에 걸린 건 없어도, 평소 기울기가 뚜렷한 것은 '평소' 카드로(분야마다 최대 2장, 올해 카드가 이미 말한 축은 빼고)
    var std = function (key, list) { var n = 0; list.forEach(function (x) { if (x && n < 2) { out[key].push(x); n++; } }); };
    var stdAx = function (a, hitNow, label, key, tip) { return a && a.lv !== 'low' && !hitNow ? C('warn', '평소 ' + label, key, '', tip) : null; };
    var LEAK = { '재다신약': ['돈 들어올 일은 많은데, 들어온 돈이 금방 나가요', '들어오는 날 바로 떼어 두는 통장을 따로 만드세요.'], '군겁쟁재': ['내 돈을 나눠 가지려는 사람이 주변에 많아요', '돈 이야기는 정에 끌려 정하지 마세요.'] };
    if (adult) std('wealth', ((Mo && Mo.leak) || []).map(function (k) { var p = LEAK[k]; return p ? C('warn', '평소 새는 길', p[0], '', p[1]) : null; }).concat([
      stdAx(axis(sh, 'vfraud'), vf, '사기·배신', '사람을 쉽게 믿는 편이에요', '돈 걸린 일은 혼자 정하지 마세요.'),
      stdAx(axis(sh, 'vlend'), vl, '돈 떼임·보증', '빌려주면 돌려받기 어려운 편이에요', '보증은 거절하세요.')]));
    if (adult) std('career', [stdAx(axis(sh, 'vsuit'), vs, '구설', '말 한마디가 뒷말로 돌기 쉬운 편이에요', '여럿 앞에서 남 이야기는 삼가세요.')]);
    if (mv && age >= 20 && age <= 70) { var A2 = mv.affair || {}, R2 = mv.remarry || {};
      std('love', [A2.lv && A2.lv !== 'low' && !out.love.some(function (c) { return c.label === '이성 관계'; }) ? C('warn', '평소 이성 관계', '마음이 흔들리는 인연이 한 번씩 찾아오는 편이에요', '', '오해 살 만한 자리와 연락은 처음부터 만들지 마세요.') : null,
        R2.lv && R2.lv !== 'low' && !out.love.some(function (c) { return c.label === '부부 사이'; }) ? C('warn', '평소 부부 사이', '살면서 사이가 한 번 크게 흔들리기 쉬워요', '', '서운한 건 쌓아 두지 말고 그때그때 말하세요.') : null]); }
    return out;
  }
  var CALM = { wealth: '따로 걸리는 신호가 없어서, 올해 돈 때문에 크게 속 썩을 일은 안 보여요', career: '따로 걸리는 신호가 없어서, 올해 일 때문에 크게 흔들릴 일은 안 보여요', love: '따로 걸리는 신호가 없어서, 올해 사람 때문에 크게 속상할 일은 안 보여요', health: '다치거나 수술을 조심하라는 신호는 올해 뚜렷하게 보이지 않아요' };
  var LABEL = { wealth: '돈', career: '일', love: '인연', health: '몸' };
  // 분야 장에 붙일 절 하나: { id:'honest', title, paras:[{ role:'verdict', cards, text }] } — text 는 문장 검사(quality.js·sentences)용
  // 안내 한 줄은 카드 색에 맞춘다(2026-12-16 사용자: 좋음 카드 아래 '막아 두자'가 어색) — 좋음만·조심만·섞임
  function noteOf(cs) {
    if (!cs.length) return '';
    var good = cs.some(function (c) { return c.tone === 'good'; }), bad = cs.some(function (c) { return c.tone !== 'good'; });
    if (good && bad) return '꼭 그렇게 된다는 게 아니라, 좋은 신호는 잡고 조심할 일은 미리 막아 두자는 뜻이에요.';
    if (good) return '꼭 그렇게 된다는 뜻은 아니니, 기회가 왔을 때 놓치지 않게 미리 준비해 두세요.';
    return '꼭 그렇게 된다는 게 아니라, 미리 알고 막아 두자는 신호예요.';
  }
  // 2026-12-18 지수가 낮은 해(앞에서 '버거운 해'라고 말한 분야)인데 따로 걸린 사건 신호가 없으면, '걸리는 신호 없음'만 덩그러니 있어 앞말과 어긋나 보였다 — 뜻을 한 줄로 잇는다
  var CALM_LOW = { wealth: '큰돈이 한 번에 빠지는 일이 안 보인다는 뜻이지, 새는 돈까지 없다는 말은 아니에요.', career: '자리를 잃거나 크게 다툴 일이 안 보인다는 뜻이지, 일이 힘들지 않다는 말은 아니에요.', love: '관계가 깨질 일이 안 보인다는 뜻이지, 서운함까지 없다는 말은 아니에요.', health: '그렇다고 몸이 편한 해는 아니에요. 피로가 쌓이는 해라 쉬는 시간은 그대로 챙겨야 해요.' };
  function section(H, key, lvl) {
    if (!H || !H[key]) return null;
    var cards = H[key].length ? H[key] : [C('calm', LABEL[key], CALM[key], lvl === 'low' ? CALM_LOW[key] || '' : '', '')];
    return { id: 'honest', title: '솔직하게, 올해 ' + LABEL[key], paras: [{ role: 'verdict', cards: cards, text: cards.map(function (c) { return [c.key + '.', c.text, c.tip].filter(Boolean).join(' '); }).join(' '),
      note: H[key].some(function (c) { return /^평소 /.test(c.label); }) ? '‘평소’ 카드는 올해 따로 걸린 해는 아니지만, 늘 조심하면 좋은 쪽이에요.' : noteOf(H[key]) }] };
  }
  // 마음 다루기 절: { id:'honest-mind', paras:[{ role:'mind', items, text, note }] } — 올해 카드가 없으면 절 없음
  function mindSection(H, key) {
    var it = H && H.mind && H.mind[key]; if (!it || !it.length) return null;
    return { id: 'honest-mind', title: '올해 흔들릴 때, 마음 다루는 법', paras: [{ role: 'mind', items: it,
      text: it.map(function (x) { return [x.key + '.', x.mind.join('. ') + '.', x.act.join('. ') + '.'].join(' '); }).join(' '),
      note: '그런 일이 꼭 생긴다는 게 아니라, 마음이 먼저 지치지 않도록 미리 챙길 것을 적었어요.' }] };
  }
  root.NewyearHonest = { build: build, section: section, mindSection: mindSection };
})(typeof window !== 'undefined' ? window : globalThis);
