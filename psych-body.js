/* 심리 솔루션 탭 '몸과 마음의 결 — 한의 고전으로 본 체질·행동'(2026-12-14, 상담자용).
 *  · 사용자 요청: "심리 솔루션에 드러날 수 있는 체질적·행동적 특징, 동양의학 심리 관련 서적을 수집해서 넣자".
 *  · 자료: tools/herbal/herbal-psych.json(원문 확인 출처·신뢰도). 원문 직역·현대 번역 복사 없이 풀어 씀.
 *    - 靈樞 陰陽二十五人(64편) 오형인 체형·성정·행동·계절 / 素問 陰陽應象大論 五志·相勝 / 素問 舉痛論 九氣
 *    - 靈樞 通天(72편) 陰陽和平之人(지향점으로만) / 東醫寶鑑 內景篇 身形·神門(以道療病·七情·驚悸·怔忡·健忘·驚恐)
 *    - 사상의학(동의수세보원)은 사주로 정할 수 없어 접은 참고로만.
 *  · 사주 연결은 비유: 가장 많은 오행 → 그 형(形)의 결, 가장 적은 오행 → 그 장부가 감정에 먼저 흔들리는 결. 원전은 사주 계산법을 말하지 않는다(화면에 밝힘).
 *  · 원문의 '不壽暴死'·'欺紿' 같은 가혹한 말은 쓰지 않는다. 병명 단정 없음, 경향 서술.
 *  · 사용: MantraPsychBody.html(M, ch, { esc, now }) → 카드 HTML. 실패하면 ''. */
(function (G) {
  'use strict';
  var EL = ['목', '화', '토', '금', '수'], HJ = ['木', '火', '土', '金', '水'];
  var T = [
    { form: '木形之人', body: '얼굴이 길쭉하고 어깨·등이 넓으며 몸이 곧게 선 모습으로 그렸어요.', mind: '재주가 있고 머리를 많이 쓰는 대신 걱정도 많은 편이에요.', act: '힘으로 밀기보다 궁리하는 일에 강하고, 일에 매달려 스스로를 고되게 만들기 쉬워요.', season: '봄·여름엔 잘 견디고 가을·겨울에 더 지쳐요.',
      emo: '怒(성냄)', organ: '간(肝)', qi: '怒則氣上 — 기운이 위로 치솟음', over: '화가 쌓이면 기운이 머리 쪽으로 치솟는 결이에요. 얼굴이 달아오르고 목·어깨가 뻣뻣해지는 식으로 몸에 먼저 나타나기 쉬워요.', counter: '悲勝怒', how: '화가 올라올 땐 바로 맞받기보다, 무엇이 서운했는지 한 번 가라앉혀 말로 꺼내 보세요. 원문은 슬픔(金)이 성냄(木)을 누른다고 했어요.' },
    { form: '火形之人', body: '얼굴이 갸름하고 등이 넓으며, 걸을 때 몸이 들썩이는 활기 있는 모습으로 그렸어요.', mind: '기운이 있고 마음이 급하며, 돈에 크게 매이지 않고 일을 보는 눈이 밝아요. 겉모습과 멋에도 마음을 써요.', act: '판단이 빠르고 눈치가 밝지만, 서두르다 지치거나 약속을 크게 잡아 버거워지기 쉬워요.', season: '봄·여름엔 잘 견디고 가을·겨울에 더 지쳐요.',
      emo: '喜(들뜸)', organ: '심(心)', qi: '喜則氣緩 — 기운이 느슨해짐', over: '좋은 일에 확 들뜬 뒤 기운이 풀려 흩어지는 결이에요. 잠이 얕아지고 마음이 붕 뜬 듯 집중이 흩어지기 쉬워요.', counter: '恐勝喜', how: '들뜰 때일수록 일정과 약속을 한 번 더 따져 보는 조심스러움이 균형을 잡아 줘요. 원문은 두려움(水)이 들뜸(火)을 누른다고 했어요.' },
    { form: '土形之人', body: '얼굴이 둥글고 배가 넉넉하며 허벅지·정강이가 탄탄해 위아래가 고른 모습으로 그렸어요.', mind: '남을 이롭게 하려는 마음이 크고, 자리나 힘을 탐하지 않으며 사람과 잘 어울려요.', act: '차분하게 남을 돕고 맞춰 주는 방식으로 일하지만, 남의 일을 떠안고 혼자 끙끙 앓기 쉬워요.', season: '가을·겨울엔 잘 견디고 봄·여름에 더 지쳐요.',
      emo: '思(골똘한 생각)', organ: '비(脾)', qi: '思則氣結 — 기운이 맺힘', over: '생각이 한곳에 붙들려 기운이 맺히는 결이에요. 입맛이 떨어지거나 속이 더부룩하고, 깜빡깜빡 잊는 일이 늘기 쉬워요.', counter: '怒勝思', how: '고민이 맴돌 땐 "이건 싫다, 이렇게 하겠다"고 마음을 정해 밖으로 밀어내는 힘이 필요해요. 원문은 성냄(木)이 골똘함(土)을 누른다고 했어요.' },
    { form: '金形之人', body: '얼굴이 모나고 뼈가 가벼우며 몸가짐이 깔끔한 모습으로 그렸어요.', mind: '성품이 맑고 깔끔해요. 마음은 급해도 겉은 고요하고, 속은 굳세고 날카로워요.', act: '규칙을 세우고 지키게 하는 일에 강하지만, 기준이 높아 혼자 속으로 근심을 쌓기 쉬워요.', season: '가을·겨울엔 잘 견디고 봄·여름에 더 지쳐요.',
      emo: '憂·悲(근심·슬픔)', organ: '폐(肺)', qi: '悲則氣消 — 기운이 사그라짐', over: '근심이 풀리지 않으면 기운이 막혀 가슴이 답답하고 숨이 얕아지는 결이에요. 목소리에 힘이 빠지고 쉽게 기운이 꺼지기 쉬워요.', counter: '喜勝憂', how: '근심이 쌓일 땐 사람을 만나 웃고 떠드는 시간이 약이에요. 원문은 기쁨(火)이 근심(金)을 누른다고 했어요.' },
    { form: '水形之人', body: '머리가 크고 턱이 각지며, 몸을 부드럽게 잘 움직이는 모습으로 그렸어요.', mind: '겁이 적고 대담하며, 체면이나 권위에 크게 매이지 않아요.', act: '눈치와 임기응변이 좋아 유연하게 움직이지만, 겉으로 드러내지 않고 혼자 감당하려 하기 쉬워요.', season: '가을·겨울엔 잘 견디고 봄·여름에 더 지쳐요.',
      emo: '恐(두려움)', organ: '신(腎)', qi: '恐則氣下 — 기운이 아래로 꺼짐', over: '불안이 깊어지면 기운이 아래로 꺼지는 결이에요. 다리에 힘이 풀리고 쉽게 놀라며, 혼자 있기 싫어지기 쉬워요.', counter: '思勝恐', how: '막연한 불안은 차근차근 따져 적어 보면 줄어들어요. 원문은 헤아림(土)이 두려움(水)을 누른다고 했어요.' }
  ];
  var DG = {
    root: { t: '以道療病 — 병보다 마음을 먼저', o: '欲治其疾 先治其心', p: '동의보감 첫 권 신형(身形)은 "병을 고치려면 먼저 마음을 다스리라"는 말을 실었어요. 의심·걱정·불평을 내려놓으면 마음이 맑아지고 몸도 저절로 편해진다고 봤어요.' },
    seven: { t: '七情 — 일곱 감정', o: '七情者 喜怒憂思悲驚恐也', p: '마음이 기쁨·성냄·근심·생각·슬픔·놀람·두려움 일곱 감정을 거느리고, 감정이 지나치면 몸이 상한다고 봤어요. 그중 성냄이 사람을 가장 크게 상하게 한다고 강조했어요.' },
    jingji: { t: '驚悸 — 쉽게 놀라고 가슴이 뜀', o: '驚者平之 平者常也', p: '생각을 너무 많이 하거나 크게 놀란 뒤 작은 소리에도 가슴이 뛰는 결을 적었어요. 놀란 부인 앞에서 나무를 거듭 두드려 익숙해지게 한 이야기를 실어 "익숙해지면 놀라지 않는다"고 했어요.' },
    zhengchong: { t: '怔忡 — 까닭 없이 조마조마함', o: '多因汲汲富貴 戚戚貧賤 不遂所願而成', p: '무언가를 급히 좇거나 모자람을 걱정하며 바라는 바가 안 될 때 늘 가슴이 조마조마해진다고 봤어요.' },
    jianwang: { t: '健忘 — 깜빡깜빡 잊음', o: '爲事有始無終 言談不知首尾', p: '생각이 지나쳐 마음과 소화 기관이 함께 지치면 일을 시작해 놓고 끝을 못 맺고 말의 앞뒤를 잊는다고 했어요. 조용하고 편한 곳에서 근심을 끊고 지내라고 했어요.' },
    fear: { t: '驚과 恐 — 놀람과 두려움은 달라요', o: '驚者爲自不知也 恐者爲自知也', p: '놀람은 모르고 당하는 것, 두려움은 알고 겁내는 것이라 나눴어요. 두려움이 깊으면 혼자 있지 못하고 곁에 사람이 있어야 안심한다고 그렸어요.' },
    jqs: { t: '精·氣·神 — 지치는 순서', o: '神太用則歇 精太用則竭 氣太勞則絶', p: '정신을 너무 쓰면 멈춰 버리고, 밑천(精)을 너무 쓰면 마르고, 기운을 너무 부리면 끊긴다고 했어요. 쉬는 것도 일이라는 뜻이에요.' }
  };
  var SEA = { 봄: '봄엔 뜻이 살아나게 하고, 빼앗기보다 베풀라고 했어요.', 여름: '여름엔 성내지 말고 기운을 밖으로 펴라고 했어요.', 가을: '가을엔 뜻을 편안히 하고 거두어들이라고 했어요.', 겨울: '겨울엔 뜻을 숨기듯 갈무리하고 따뜻하게 지내라고 했어요.' };
  var CSS = '.pbd-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 10px}@media(max-width:700px){.pbd-k{grid-template-columns:1fr}}' +
    '.pbd-k>div{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface)}.pbd-k small{display:block;font-size:.72rem;color:var(--ink-3);font-weight:800}.pbd-k b{display:block;font-size:.95rem;margin:4px 0 2px}.pbd-k span{font-size:.82rem;color:var(--ink-2);line-height:1.55}' +
    '.pbd-lb{font-weight:800;margin:14px 0 4px;font-size:.92rem}.pbd-tx{margin:0 0 6px;line-height:1.7;font-size:.9rem}.pbd-o{font-size:.78rem;color:var(--ink-3)}' +
    '.pbd-ul{margin:4px 0 8px;padding-left:18px;line-height:1.7;font-size:.9rem}.pbd-dg{border-left:3px solid var(--accent);padding:6px 10px;margin:6px 0;background:var(--surface-2);border-radius:0 8px 8px 0;font-size:.88rem;line-height:1.65}.pbd-dg b{display:block;font-size:.86rem}';
  function css() { var d = G.document; if (!d || d.getElementById('pbd-css')) return; var s = d.createElement('style'); s.id = 'pbd-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function top3(a, b, r, pc, esc) {
    return '<div class="pbd-k">' +
        '<div><small>체질의 결 · 가장 많은 오행</small><b>' + HJ[r.hi] + '형(' + a.form + ')에 가까움</b><span>' + esc(pc(r.hi)) + ' · ' + esc(a.mind) + '</span></div>' +
        '<div><small>쉽게 넘치는 감정</small><b>' + esc(a.emo) + ' → ' + esc(a.organ) + '</b><span>' + esc(a.qi) + '</span></div>' +
        '<div><small>먼저 흔들리는 자리 · 가장 적은 오행</small><b>' + esc(b.organ) + ' · ' + esc(b.emo) + '에 약함</b><span>' + esc(pc(r.lo)) + '</span></div></div>';
  }
  function read(ch) {
    var w = ch && ch.weights, pct = w && w.pct; if (!pct || pct.length !== 5) return null;
    var hi = 0, lo = 0; for (var e = 1; e < 5; e++) { if (pct[e] > pct[hi]) hi = e; if (pct[e] < pct[lo]) lo = e; }
    return { pct: pct, hi: hi, lo: lo };
  }
  function picks(r) {
    var k = ['root', 'seven'];
    if (r.hi === 2 || r.lo === 2) k.push('jianwang');
    if (r.hi === 1 || r.lo === 4) k.push('jingji');
    if (r.lo === 4 || r.hi === 4) k.push('fear');
    if (r.hi === 1 || r.hi === 0) k.push('zhengchong');
    k.push('jqs');
    return k.filter(function (x, i) { return k.indexOf(x) === i; }).slice(0, 5);
  }
  function html(M, ch, o) {
    try {
      o = o || {}; var esc = o.esc || function (t) { return String(t == null ? '' : t); };
      var r = read(ch); if (!r) return '';
      css();
      var a = T[r.hi], b = T[r.lo], pc = function (e) { return HJ[e] + '(' + EL[e] + ') ' + r.pct[e].toFixed(1) + '%'; };
      var now = o.now ? new Date(o.now) : new Date(), m = new Date(now.getTime() + 9 * 3600000).getUTCMonth() + 1, sk = m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울';
      var top = top3(a, b, r, pc, esc);
      var feat = '<p class="pbd-lb">체질적·행동적 특징 <span class="pbd-o">靈樞 陰陽二十五人 · ' + a.form + '</span></p><ul class="pbd-ul">' +
        '<li><b>몸</b> ' + esc(a.body) + '</li><li><b>마음</b> ' + esc(a.mind) + '</li><li><b>행동</b> ' + esc(a.act) + '</li><li><b>계절</b> ' + esc(a.season) + '</li></ul>';
      var emo = '<p class="pbd-lb">감정이 몸으로 오는 길 <span class="pbd-o">素問 陰陽應象大論 · 舉痛論</span></p>' +
        '<p class="pbd-tx"><b>' + esc(a.emo) + '</b> — ' + esc(a.over) + '</p>' +
        (r.lo !== r.hi ? '<p class="pbd-tx"><b>' + HJ[r.lo] + ' 부족 · ' + esc(b.emo) + '</b> — ' + esc(b.organ) + ' 쪽 힘이 얇아, 같은 ' + esc(b.emo.replace(/^.*\((.*)\)$/, '$1')) + '에도 남보다 몸이 먼저 반응하기 쉬워요. ' + esc(b.over) + '</p>' : '');
      var sol = '<p class="pbd-lb">감정으로 감정을 다스리기 <span class="pbd-o">五志相勝 — 동의보감 神門에도 실림</span></p><ul class="pbd-ul">' +
        '<li><b>' + esc(a.counter) + '</b> ' + esc(a.how) + '</li>' + (r.lo !== r.hi ? '<li><b>' + esc(b.counter) + '</b> ' + esc(b.how) + '</li>' : '') +
        '<li><b>계절 마음가짐(' + sk + ')</b> ' + esc(SEA[sk]) + ' <span class="pbd-o">素問 四氣調神大論</span></li></ul>';
      var dg = '<p class="pbd-lb">동의보감이 적은 마음과 몸</p>' + picks(r).map(function (k) { var x = DG[k]; return '<div class="pbd-dg"><b>' + esc(x.t) + '</b>' + esc(x.p) + ' <span class="pbd-o">' + esc(x.o) + '</span></div>'; }).join('');
      var goal = '<p class="pbd-lb">닮아 갈 모습 <span class="pbd-o">靈樞 通天 · 陰陽和平之人</span></p><p class="pbd-tx">지나치게 두려워하지도 들뜨지도 않고, 다투지 않고 때에 맞춰 바뀌며, 높은 자리에서도 겸손한 사람을 가장 고른 사람으로 그렸어요. 어느 한 감정이 넘칠 때 이 모습을 기준으로 삼으면 돼요.</p>';
      var sasang = '<details class="psy-fold"><summary>참고 · 사상체질(이제마 동의수세보원)</summary><div class="psy-basis">' +
        '<p>사상체질은 장부의 크고 작음과 타고난 성정으로 정하는 별도 체계라 <b>사주로는 정할 수 없어요</b>. 상담에서 체질을 물을 때 구분용으로만 쓰세요.</p>' +
        '<p><b>태양인</b> 폐가 크고 간이 작음 · 성냄이 급하게 치밀기 쉬워 크게 성내는 일을 경계.</p>' +
        '<p><b>소양인</b> 비가 크고 신이 작음 · 슬픔이 급하게 치밀기 쉬워 깊이 슬퍼하는 일을 경계.</p>' +
        '<p><b>태음인</b> 간이 크고 폐가 작음 · 즐거움이 급하게 치밀기 쉬워 즐거움에 빠지는 일을 경계.</p>' +
        '<p><b>소음인</b> 신이 크고 비가 작음 · 기쁨이 급하게 치밀기 쉬워 지나치게 들뜨는 일을 경계.</p>' +
        '<p class="pbd-o">출처: 한국민족문화대백과사전 「사상의학」(원전 직접 대조 못 함).</p></div></details>';
      return '<section class="card psy" id="psyBody"><div class="card-h"><h2>몸과 마음의 결 <small class="muted">한의 고전으로 본 체질·행동</small></h2></div>' +
        '<p class="psy-intro">황제내경·동의보감은 다섯 기운으로 몸의 생김새, 성정, 감정이 몸에 닿는 길을 설명했어요. 사주의 오행 분포를 여기에 비춰 본 참고예요(옛 의서가 사주 계산법을 말한 것은 아니에요).</p>' +
        top + feat + emo + sol + dg + goal + sasang +
        '<p class="psy-small" style="margin-top:8px">경향을 설명하는 생활 참고이며 진단이 아니에요. 몸이나 마음이 계속 불편하면 병원·한의원·상담 기관 같은 전문 기관의 도움을 받으세요. 체질에 맞는 식재료는 <button type="button" class="btn ghost sm" data-tab="ohaeng">오행·강약 탭 › 체질과 식재료</button>에서 볼 수 있어요.</p></section>';
    } catch (e) { return ''; }
  }
  // 원국 탭 요약(2026-12-14 사용자 요청: '원국 ↔ 운 작용' 카드 아래에 간단히). 자세한 건 심리 솔루션 탭 '몸과 마음의 결'.
  function summary(M, ch, o) {
    try {
      o = o || {}; var esc = o.esc || function (t) { return String(t == null ? '' : t); };
      var r = read(ch); if (!r) return '';
      css();
      var a = T[r.hi], b = T[r.lo], pc = function (e) { return HJ[e] + '(' + EL[e] + ') ' + r.pct[e].toFixed(1) + '%'; };
      var more = o.more ? '<button type="button" class="btn ghost sm" data-tab="' + esc(o.more) + '">심리 솔루션 › 몸과 마음의 결</button>' : '';
      return '<section class="card" id="psyBodyBrief"><div class="card-h"><h2>몸과 마음의 결</h2><span class="note">한의 고전 요약 · 오행 분포 기준</span></div>' +
        top3(a, b, r, pc, esc) +
        '<p class="pbd-lb" style="margin-top:8px">다스림</p><ul class="pbd-ul"><li><b>' + esc(a.counter) + '</b> ' + esc(a.how.split('. ')[0]) + '.</li>' + (r.lo !== r.hi ? '<li><b>' + esc(b.counter) + '</b> ' + esc(b.how.split('. ')[0]) + '.</li>' : '') + '</ul>' +
        '<p class="small muted" style="margin:6px 0 0">靈樞 陰陽二十五人 · 素問 陰陽應象大論·舉痛論. 진단이 아닌 경향 참고예요. ' + more + '</p></section>';
    } catch (e) { return ''; }
  }
  G.MantraPsychBody = { VERSION: 'psych-body-20261214', html: html, read: read, summary: summary };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.MantraPsychBody;
})(typeof window !== 'undefined' ? window : globalThis);
