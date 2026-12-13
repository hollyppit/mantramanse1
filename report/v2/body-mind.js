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
  var VERSION = 'body-mind-20261214';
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
  var CH = { timeline_self_03: 'type', timeline_self_h3: 'emo', timeline_self_22: 'goal' };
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
  function html(c) {
    try {
      var id = c && (c.editorialContractId || c.id), kind = CH[id]; if (!kind) return '';
      var f = c.readingFeature; if (!f || !f.ch) return '';
      var r = read(f.ch); if (!r) return '';
      var raw = String(f.name || (c.readingVisualData && c.readingVisualData.name) || '').trim().replace(/님$/, ''), nm = raw ? raw.slice(0, 20) + '님' : '당신';
      css();
      return kind === 'type' ? typeHtml(r, nm) : kind === 'emo' ? emoHtml(r, nm, f.now) : goalHtml(r, nm);
    } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, CHAPTERS: Object.keys(CH), html: html, read: read, T: T };
  R.BodyMind = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
