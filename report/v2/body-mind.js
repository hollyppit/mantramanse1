/* 상세풀이 '옛 의서로 본 몸과 마음'(2026-12-14) — 고객용 쉬운 말. 만세력 심리 솔루션 탭 '몸과 마음의 결'(/psych-body.js)의 고객판.
 *  · 사용자 요청: "이번에 추가한 거(몸과 마음의 결) 상세풀이 전수검토해서 적용". 87장 검토 결과 세 곳:
 *    - timeline_self_03 나의 타고난 기질 → 'type'  : 가장 많은 기운 → 영추 음양이십오인의 마음·행동·계절 결
 *    - timeline_self_h3 스트레스가 몸으로 오는 길 → 'emo' : 쉽게 넘치는 감정 → 몸으로 오는 길(소문 五志·九氣) + 감정으로 감정 다스리기 + 동의보감 한 줄
 *      (이 장의 본문은 일간 장부로 긴장이 닿는 곳을 말하므로, 여기서는 장부를 새로 말하지 않고 '어떤 감정이 넘치는지'만 더한다 — 장끼리 어긋남 방지)
 *    - timeline_self_22 최종 사용설명서 → 'goal' : 영추 통천 '가장 고른 사람'을 닮아 갈 모습으로
 *    나머지(강점·약점, 최고·최악의 나, 연애 실수, 성공 습관 등)는 이미 심리 블록·팩폭이 같은 결을 말해 반복이 되므로 넣지 않음.
 *  · 원문의 가혹한 말·생김새 묘사는 고객 화면에 쓰지 않음. 명리 용어·% 없음, 해요체. 한자는 작은 출처 줄에만.
 *  · 사용: R.BodyMind.html(c) — c.readingFeature.ch 필요. CHAPTERS 로 장 고르기. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'body-mind-20261214-rel';
  var EP = ['나무', '불', '흙', '쇠', '물'];
  var T = [
    { form: '나무형 사람', mind: '머리를 많이 쓰고 재주가 있는 대신, 걱정도 많은 편이에요.', act: '힘으로 밀어붙이기보다 궁리해서 풀어 가는 일에 강해요. 대신 일에 매달려 스스로를 고되게 만들기 쉬워요.', season: '봄·여름엔 기운이 살고, 가을·겨울엔 쉽게 지쳐요. 찬 바람이 불기 시작하면 일정을 조금 덜어 두세요.',
      emo: '화', emoLong: '화(성냄)', over: '옛 의서는 화가 쌓이면 기운이 머리 쪽으로 치솟는다고 봤어요. 얼굴이 달아오르고 목·어깨가 뻣뻣해지는 식으로 몸에 먼저 와요.', how: '화가 올라올 땐 바로 맞받기보다, 무엇이 서운했는지 한 번 가라앉혀 말로 꺼내 보세요. 옛 의서는 차분한 슬픔이 화를 누른다고 했어요.',
      dg: '또 일곱 감정 가운데 화가 사람을 가장 크게 상하게 한다고 적었어요.' },
    { form: '불형 사람', mind: '기운이 있고 마음이 급하며, 일을 보는 눈이 밝아요. 돈보다 사람과 멋에 마음을 쓰는 편이에요.', act: '판단이 빠르고 눈치가 밝아요. 대신 서두르다 지치거나, 약속을 크게 잡아 놓고 버거워지기 쉬워요.', season: '봄·여름엔 기운이 살고, 가을·겨울엔 쉽게 지쳐요. 해가 짧아지면 저녁 약속부터 줄여 보세요.',
      emo: '들뜸', emoLong: '들뜸(지나친 흥분)', over: '옛 의서는 좋은 일에 확 들뜬 뒤 기운이 풀려 흩어진다고 봤어요. 잠이 얕아지고 마음이 붕 떠서 집중이 흩어지는 식으로 와요.', how: '들뜰 때일수록 일정과 약속을 한 번 더 따져 보세요. 옛 의서는 조심스러움이 들뜸을 누른다고 했어요.',
      dg: '또 작은 소리에도 가슴이 뛰는 결을 적고, 놀란 사람 앞에서 나무를 거듭 두드려 익숙해지게 한 이야기를 실어 "익숙해지면 놀라지 않는다"고 했어요.' },
    { form: '흙형 사람', mind: '남을 이롭게 하려는 마음이 크고, 자리나 힘을 탐하지 않으며 사람과 잘 어울려요.', act: '차분하게 남을 돕고 맞춰 주는 방식으로 일해요. 대신 남의 일까지 떠안고 혼자 끙끙 앓기 쉬워요.', season: '가을·겨울엔 잘 버티고, 봄·여름엔 쉽게 지쳐요. 더위가 시작되면 쉬는 날을 먼저 잡아 두세요.',
      emo: '생각', emoLong: '생각(골똘히 붙드는 고민)', over: '옛 의서는 생각이 한곳에 붙들리면 기운이 맺혀 돌지 않는다고 봤어요. 입맛이 떨어지거나 속이 더부룩하고, 깜빡깜빡 잊는 일이 느는 식으로 와요.', how: '고민이 맴돌 땐 "이건 싫다, 이렇게 하겠다"고 마음을 정해 밖으로 밀어내 보세요. 옛 의서는 단호한 마음이 맴도는 생각을 누른다고 했어요.',
      dg: '또 생각이 지나치면 일을 시작해 놓고 끝을 못 맺고 말의 앞뒤를 잊는다고 적고, 조용하고 편한 곳에서 근심을 끊고 지내라고 했어요.' },
    { form: '쇠형 사람', mind: '성품이 맑고 깔끔해요. 마음은 급해도 겉은 고요하고, 속은 단단하고 날카로워요.', act: '기준을 세우고 지키게 하는 일에 강해요. 대신 기준이 높아 혼자 속으로 근심을 쌓기 쉬워요.', season: '가을·겨울엔 잘 버티고, 봄·여름엔 쉽게 지쳐요. 더위가 시작되면 쉬는 날을 먼저 잡아 두세요.',
      emo: '근심', emoLong: '근심·슬픔', over: '옛 의서는 근심이 풀리지 않으면 기운이 막혀 가슴이 답답해진다고 봤어요. 숨이 얕아지고 목소리에 힘이 빠지는 식으로 와요.', how: '근심이 쌓일 땐 사람을 만나 웃고 떠드는 시간을 일부러 만드세요. 옛 의서는 기쁨이 근심을 누른다고 했어요.',
      dg: '또 근심이 풀리지 않으면 기운이 막혀 돌지 않는다고 적었어요.' },
    { form: '물형 사람', mind: '겁이 적고 대담하며, 체면이나 권위에 크게 매이지 않아요.', act: '눈치와 임기응변이 좋아 유연하게 움직여요. 대신 속을 드러내지 않고 혼자 감당하려 하기 쉬워요.', season: '가을·겨울엔 잘 버티고, 봄·여름엔 쉽게 지쳐요. 더위가 시작되면 쉬는 날을 먼저 잡아 두세요.',
      emo: '불안', emoLong: '불안(두려움)', over: '옛 의서는 불안이 깊어지면 기운이 아래로 꺼진다고 봤어요. 다리에 힘이 풀리고 쉽게 놀라며, 혼자 있기 싫어지는 식으로 와요.', how: '막연한 불안은 차근차근 따져 종이에 적어 보면 줄어들어요. 옛 의서는 차분한 헤아림이 두려움을 누른다고 했어요.',
      dg: '또 두려움이 깊으면 혼자 있지 못하고 곁에 사람이 있어야 안심한다고 적었어요. 불안한 날엔 혼자 버티지 말고 사람 곁으로 가세요.' }
  ];
  var SEA = { 봄: '봄엔 마음이 살아나게 두고, 빼앗기보다 베풀라고 했어요.', 여름: '여름엔 화내지 말고 기운을 밖으로 펴라고 했어요.', 가을: '가을엔 마음을 편안히 하고 거두어들이라고 했어요.', 겨울: '겨울엔 마음을 드러내지 않고 조용히 갈무리하며 따뜻하게 지내라고 했어요.' };
  var CH = { timeline_self_03: 'type', timeline_self_h3: 'emo', timeline_self_22: 'goal',
    // 2026-12-14 2차(사용자: "생김새·마음·행동 특징을 미래 배우자·대인관계 등에") — 87장 다시 검토해 네 곳 추가
    timeline_self_29: 'spouseLook', timeline_love_07: 'spouseLife', timeline_love_02: 'seen', timeline_love_04: 'love' };
  // 옛 의서(영추 음양이십오인)가 그린 생김새를 고객용으로 부드럽게 — 단정이 아니라 분위기로 읽게 한다
  var LOOK = [
    '키가 곧고 늘씬하며 얼굴이 갸름하고 긴 편, 어깨가 반듯한 모습',
    '얼굴이 갸름하고 혈색이 돌며, 어깨·등 선이 좋고 걸음에 활기가 있는 모습',
    '얼굴이 둥글고 넉넉하며, 위아래 균형이 잡힌 탄탄한 체격',
    '얼굴선이 반듯하고 뼈대가 가벼우며, 몸가짐이 깔끔하고 단정한 모습',
    '얼굴선이 또렷하고 턱이 단단하며, 몸놀림이 부드럽고 유연한 모습'];
  // 남에게 비치는 나(인연운 '사람들이 나를 좋아하거나 불편해하는 이유')
  var SEEN = [
    ['생각이 깊고 재주 있는 사람', '걱정이 많아 보이거나, 일에 빠져 사람을 뒷전에 두는 것처럼 보일 때가 있어요.', '막힌 일을 같이 궁리해 주고, 남이 못 본 방법을 찾아 줘서 곁에 두고 싶어 해요.'],
    ['밝고 시원시원한 사람', '말과 결정이 빨라서, 가볍게 약속하고 바꾸는 사람처럼 보일 때가 있어요.', '분위기를 환하게 만들고, 망설이는 일을 시원하게 정리해 줘서 좋아해요.'],
    ['편하고 믿음직한 사람', '다 맞춰 주다 보니, 속을 알 수 없거나 자기 의견이 없는 사람처럼 보일 때가 있어요.', '잘난 척 없이 먼저 챙겨 주고, 곁에 있으면 마음이 놓여서 좋아해요.'],
    ['깔끔하고 기준이 분명한 사람', '겉이 고요하고 말이 정확해서, 차갑거나 깐깐한 사람처럼 보일 때가 있어요.', '말과 행동이 한결같고 선을 지켜서, 믿고 맡길 수 있어 좋아해요.'],
    ['대담하고 유연한 사람', '속을 잘 드러내지 않아서, 무슨 생각을 하는지 모르겠다는 말을 들을 때가 있어요.', '겁먹지 않고 상황에 맞춰 길을 찾아 줘서, 어려울 때 먼저 떠올리는 사람이에요.']];
  // 사랑할 때 넘치는 감정(인연운 '사랑할 때의 나')
  var LOVE = [
    ['서운함이 화로 바뀌는 속도', '서운한 게 쌓이면 어느 날 화로 한 번에 터져요. 상대는 "갑자기 왜?"라고 느끼죠.', '서운한 건 그날 안에, 화가 되기 전에 한 줄로 말하세요.'],
    ['확 빠졌다 확 식는 온도', '좋을 땐 하루 종일 연락하고 미래까지 그리다가, 들뜬 만큼 빨리 지치기도 해요.', '설렐수록 약속과 결정은 하루 묵혀서 하세요. 온도가 오래가요.'],
    ['혼자 하는 생각', '"이 사람 마음이 식었나" 같은 생각을 혼자 굴리다가, 묻지도 않고 결론을 내려요.', '머릿속 고민은 질문 하나로 바꿔 직접 물어보세요.'],
    ['말 못 한 근심', '기준이 높아 실망한 걸 말 대신 속으로 삼켜요. 상대는 거리감만 느껴요.', '실망한 점은 기준 말고 바람으로 말하세요. "이렇게 해 주면 좋겠어"로요.'],
    ['잃을까 하는 불안', '겉으론 쿨한데, 속으로는 떠날까 봐 먼저 거리를 두는 쪽이에요.', '불안할 땐 떠보지 말고, 안심되는 말을 직접 부탁하세요.']];
  // 함께 살 때 배우자의 결(인연운 '나에게 잘 맞는 배우자의 성향')
  var LIFE = [
    ['말수가 줄고 얼굴이 굳어요. 참다가 사소한 일에 화가 먼저 나와요.', '머리를 많이 쓰고 일에 매달리는 사람이라, 쉬자는 말을 먼저 꺼내 주는 게 사랑이에요.'],
    ['괜히 들떠서 일을 벌이다가, 밤에 잠을 설치고 다음 날 확 가라앉아요.', '마음이 급하고 들뜨기 쉬운 사람이라, 큰 결정 앞에서 하루 쉬어 가자고 말해 주는 게 사랑이에요.'],
    ['입맛이 없다며 끼니를 거르고, 같은 고민을 며칠씩 혼자 붙들고 있어요.', '남 일까지 떠안고 혼자 끙끙 앓는 사람이라, "요즘 뭐가 제일 걱정이야?" 하고 먼저 물어 주는 게 사랑이에요.'],
    ['한숨이 늘고 말수가 줄어요. 실망한 걸 말 대신 속으로 삼켜요.', '기준이 높아 속으로 근심을 쌓는 사람이라, 같이 웃고 떠드는 시간을 일부러 만들어 주는 게 사랑이에요.'],
    ['괜찮다고 하면서 혼자 있으려 하고, 작은 일에도 쉽게 놀라요.', '속을 잘 안 드러내고 혼자 감당하는 사람이라, 말하지 않아도 곁에 있어 주는 게 사랑이에요.']];
  var SPOUSE_JO = ['아내', '남편'];
  var NOTE = '황제내경·동의보감 같은 옛 의서의 생각을 사주의 기운 분포에 비춰 본 생활 참고예요(옛 의서가 사주를 본 것은 아니에요). 몸이나 마음이 계속 불편하면 병원·한의원·상담 기관 같은 전문 기관의 도움을 받으세요.';
  var CSS = '.bdm{margin:6px 0 18px;padding:16px 14px 12px;border:1px solid rgba(186,160,230,.32);border-radius:16px;background:rgba(186,160,230,.05);font-size:14px;line-height:1.65}' +
    '.bdm h4{margin:0 0 6px;font-size:17px;font-weight:800;color:#d3c2f2;word-break:keep-all}.bdm p{margin:0 0 8px;word-break:keep-all}.bdm b{color:#d3c2f2}' +
    '.bdm ul{margin:4px 0 8px;padding-left:0;list-style:none;display:grid;gap:6px}.bdm li{padding:8px 11px;border-radius:10px;background:rgba(0,0,0,.2);word-break:keep-all}.bdm li>b{display:block;font-size:12.5px;opacity:.85;margin-bottom:1px}' +
    '.bdm .bdm-src{font-size:11.5px;opacity:.55}.bdm .bdm-note{margin:10px 0 0;font-size:12px;opacity:.6;line-height:1.55}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  function css() { var d = root.document; if (!d || d.getElementById('bdm-css')) return; var s = d.createElement('style'); s.id = 'bdm-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function read(ch) {
    var pct = ch && ch.weights && ch.weights.pct; if (!pct || pct.length !== 5) return null;
    var hi = 0; for (var e = 1; e < 5; e++) if (pct[e] > pct[hi]) hi = e;
    return { hi: hi };
  }
  function spouseEl(ch, f) {
    var sd = f && f.sd, male = String((sd && sd.gender) || ch.gender || (ch.input && ch.input.gender) || '') === 'M';
    var KO = ['목', '화', '토', '금', '수'], g = sd && sd.groupEl && sd.groupEl[male ? '재성' : '관성'];
    if (g && KO.indexOf(g) >= 0) return { el: KO.indexOf(g), male: male };
    var M = f && f.M, d = M && M.stemEl ? M.stemEl(ch.pillars.day.s) : null; if (d == null) return null;
    return { el: (d + (male ? 2 : 3)) % 5, male: male };
  }
  function season(now) { var m = new Date((now ? +new Date(now) : Date.now()) + 9 * 3600000).getUTCMonth() + 1; return m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울'; }
  function wrap(title, inner, src) { return '<figure class="bdm"><h4>' + esc(title) + '</h4>' + inner + (src ? '<p class="bdm-src">' + esc(src) + '</p>' : '') + '<p class="bdm-note">' + esc(NOTE) + '</p></figure>'; }
  function typeHtml(r, nm) {
    var a = T[r.hi];
    return wrap('옛 의서로 본 ' + nm + '의 몸과 기질',
      '<p>' + EP[r.hi] + ' 기운이 가장 많은 사주는, 옛 의서가 그린 <b>' + a.form + '</b>의 결로 드러날 수 있어요.</p>' +
      '<ul><li><b>마음</b>' + esc(a.mind) + '</li><li><b>일하는 방식</b>' + esc(a.act) + '</li><li><b>잘 버티는 계절</b>' + esc(a.season) + '</li></ul>',
      '황제내경 영추 「음양이십오인」');
  }
  function emoHtml(r, nm, now) {
    var a = T[r.hi], sk = season(now);
    return wrap(nm + '에게 쉽게 차오르는 감정, ' + a.emo,
      '<p>' + EP[r.hi] + ' 기운이 많은 사람은 <b>' + esc(a.emoLong) + '</b>' + (a.emo === '화' ? '가' : '이') + ' 쉽게 차오르는 체질로 드러날 수 있어요. ' + esc(a.over) + '</p>' +
      '<ul><li><b>감정으로 감정을 다스리기</b>' + esc(a.how) + '</li>' +
      '<li><b>이번 ' + sk + ' 마음가짐</b>' + esc(SEA[sk]) + '</li>' +
      '<li><b>동의보감이 먼저 꼽은 것</b>"병을 고치려면 먼저 마음을 다스리라"는 말을 첫 권에 실었어요. ' + esc(a.dg) + '</li></ul>',
      '황제내경 소문 「음양응상대론」·「거통론」·「사기조신대론」, 동의보감 내경편');
  }
  function goalHtml(r, nm) {
    var a = T[r.hi];
    return wrap(nm + '이 닮아 갈 가장 고른 모습',
      '<p>옛 의서는 지나치게 두려워하지도 들뜨지도 않고, 다투지 않고 때에 맞춰 바뀌며, 높은 자리에서도 겸손한 사람을 가장 고른 사람으로 그렸어요.</p>' +
      '<p>' + nm + '은 특히 <b>' + esc(a.emo) + '</b>' + (a.emo === '화' ? '가' : '이') + ' 넘칠 때 이 모습을 떠올리면 좋아요. 감정을 없애는 게 아니라, 한쪽으로 쏠리기 전에 알아채는 게 시작이에요.</p>',
      '황제내경 영추 「통천」');
  }
  function spouseLookHtml(sp, nm) {
    var a = T[sp.el], who = sp.male ? '아내(여자친구)' : '남편(남자친구)';
    return wrap('옛 의서로 그려 본 ' + nm + '의 미래 ' + (sp.male ? '아내' : '남편'),
      '<p>' + nm + '의 사주에서 ' + who + ' 인연을 뜻하는 기운은 <b>' + EP[sp.el] + ' 기운</b>이에요. 옛 의서는 이 기운이 많은 <b>' + a.form + '</b>을 이렇게 그렸어요.</p>' +
      '<ul><li><b>생김새·분위기</b>' + esc(LOOK[sp.el]) + '으로 그렸어요. 꼭 그 얼굴이라는 뜻이 아니라, 처음 봤을 때 풍기는 분위기로 읽어 주세요.</li>' +
      '<li><b>마음</b>' + esc(a.mind) + '</li><li><b>일하는 방식</b>' + esc(a.act) + '</li></ul>',
      '황제내경 영추 「음양이십오인」');
  }
  function spouseLifeHtml(sp, nm) {
    var a = T[sp.el];
    return wrap('함께 살 때 보이는 배우자의 결',
      '<p>' + nm + '에게 맞는 배우자는 ' + EP[sp.el] + ' 기운의 결을 지닌 사람일 가능성이 커요. 옛 의서로 보면 이런 사람은 <b>' + esc(a.emoLong) + '</b>' + (a.emo === '화' ? '가' : '이') + ' 쉽게 차오르는 쪽이에요.</p>' +
      '<ul><li><b>힘든 날 이렇게 보여요</b>' + esc(LIFE[sp.el][0]) + '</li><li><b>이렇게 대해 주세요</b>' + esc(LIFE[sp.el][1]) + '</li><li><b>잘 버티는 계절</b>' + esc(a.season.split('. ')[0]) + '.</li></ul>',
      '황제내경 영추 「음양이십오인」·소문 「음양응상대론」');
  }
  function seenHtml(r, nm) {
    var a = T[r.hi], s = SEEN[r.hi];
    return wrap('사람들 눈에 비치는 ' + nm,
      '<p>' + EP[r.hi] + ' 기운이 가장 많은 사주는, 처음 만난 사람에게 <b>' + s[0] + '</b>으로 비치기 쉬워요. 옛 의서는 이런 결의 사람을 ' + esc(LOOK[r.hi]) + '으로 그렸어요.</p>' +
      '<ul><li><b>좋아하는 이유</b>' + esc(s[2]) + '</li><li><b>오해받는 지점</b>' + esc(s[1]) + '</li></ul>',
      '황제내경 영추 「음양이십오인」');
  }
  function loveHtml(r, nm) {
    var l = LOVE[r.hi];
    return wrap('사랑할 때 ' + nm + '을 흔드는 것, ' + l[0],
      '<p>' + EP[r.hi] + ' 기운이 많은 사람은 마음이 깊어질수록 이 감정이 먼저 커져요. ' + esc(l[1]) + '</p>' +
      '<ul><li><b>이렇게 다뤄 보세요</b>' + esc(l[2]) + '</li></ul>',
      '황제내경 소문 「음양응상대론」');
  }
  function html(c) {
    try {
      var id = c && (c.editorialContractId || c.id), kind = CH[id]; if (!kind) return '';
      var f = c.readingFeature; if (!f || !f.ch) return '';
      var r = read(f.ch); if (!r) return '';
      var raw = String(f.name || (c.readingVisualData && c.readingVisualData.name) || '').trim().replace(/님$/, ''), nm = raw ? raw.slice(0, 20) + '님' : '당신';
      css();
      if (kind === 'spouseLook' || kind === 'spouseLife') { var sp = spouseEl(f.ch, f); if (!sp) return ''; return kind === 'spouseLook' ? spouseLookHtml(sp, nm) : spouseLifeHtml(sp, nm); }
      return kind === 'type' ? typeHtml(r, nm) : kind === 'emo' ? emoHtml(r, nm, f.now) : kind === 'seen' ? seenHtml(r, nm) : kind === 'love' ? loveHtml(r, nm) : goalHtml(r, nm);
    } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, CHAPTERS: Object.keys(CH), html: html, read: read, spouseEl: spouseEl, T: T };
  R.BodyMind = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
