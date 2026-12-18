/* 2026-11-09 구성 다양화 3단계 — 남은 단일 블록 장에 모양이 다른 블록을 더한다(fate-blocks.js 에 등록).
   fx:meter 기운 계기판 · fx:family 가족 자리도 · fx:env 빛나는 환경과 지치는 환경 · fx:pair 끌리는 사람과 맞는 사람
   그리고 fx:check · fx:vs · fx:profile 의 새 묶음(돈 새는 곳·돈 선택·결혼 갈등·생활 안전 / 모으기와 쓰기 / 배우자 성향·버는 방식·나라는 사람).
   값은 사주(십성 비중·신강약·용신/기신·네 기둥의 십성)에서 규칙으로 고른다. 계산은 바꾸지 않는다. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {}, FB = R.FateBlocks; if (!FB || !FB.add) return;
  var esc = FB.esc, jo = FB.jo, who = FB.who, EL_HJ = FB.EL_HJ, GRP_MEAN = FB.GRP_MEAN, REM = FB.REM, ACT = FB.ACT;
  var HZ = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  function head(kick, title, lead) { return '<p class="fx-kick">' + esc(kick) + '</p><h3 class="fx-title">' + esc(title) + '</h3>' + (lead ? '<p class="fx-lead">' + esc(lead) + '</p>' : ''); }
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ── 기운 계기판: 십성 다섯 무리를 주제의 말로 바꿔 막대로 ── */
  var METER = {
    wealth: { title: '내 재물 계기판', lead: '긴 막대는 내가 잘하는 것, 짧은 막대는 돈이 새기 쉬운 곳이에요.', names: { 비겁: ['나눠 쓰는 씀씀이', '사람들과 같이 쓰고 나가는 돈'], 식상: ['재능으로 벌기', '잘하는 걸 돈으로 바꾸는 힘'], 재성: ['돈 감각', '돈 될 일을 알아보고 챙기는 힘'], 관성: ['지키는 힘', '규칙을 정해 안 쓰고 버티는 힘'], 인성: ['받는 복', '자격증·계약·도움으로 들어오는 돈'] } },
    bowl: { title: '내 재물 그릇, 어디가 약할까', lead: '그릇이 커도 입구·바닥·뚜껑 중 하나가 약하면 돈이 새요.', names: { 비겁: ['그릇의 금', '같이 쓰고 나누면서 새어 나가는 정도'], 식상: ['그릇의 입구', '돈이 얼마나 잘 들어오는지'], 재성: ['그릇의 크기', '돈을 얼마나 담을 수 있는지'], 관성: ['그릇의 뚜껑', '규칙과 책임으로 지키는 힘'], 인성: ['그릇의 바닥', '자격증·계약·도움으로 받쳐 주는 힘'] } },
    career: { title: '내 일하는 힘 계기판', lead: '긴 막대는 일할 때 저절로 나오는 힘, 짧은 막대는 남보다 애써야 하는 힘이에요.', names: { 비겁: ['추진력', '혼자서도 밀고 나가는 힘'], 식상: ['실행·표현', '만들고 보여 주는 힘'], 재성: ['성과 감각', '결과와 숫자를 챙기는 힘'], 관성: ['조직력', '책임과 규칙 속에서 버티는 힘'], 인성: ['학습력', '배우고 정리하는 힘'] } }
  };
  FB.add('fx:meter', function (H, part) {
    var sd = H.sd, g = sd.groups || {}, m = METER[part.set] || METER.wealth, keys = ['비겁', '식상', '재성', '관성', '인성'], max = Math.max.apply(null, keys.map(function (k) { return +g[k] || 0; })) || 1;
    var top = keys.slice().sort(function (a, b) { return (g[b] || 0) - (g[a] || 0); }), hi = top[0], lo = top[4];
    var rows = keys.map(function (k) { var v = Math.round(+g[k] || 0); return '<div class="fx-mt' + (k === hi ? ' is-hi' : k === lo ? ' is-lo' : '') + '"><span><b>' + esc(m.names[k][0]) + '</b><small>' + esc(k + ' · ' + m.names[k][1]) + '</small></span><i><em style="width:' + clamp(Math.round(v / max * 100), 3, 100) + '%"></em></i><strong>' + v + '%</strong></div>'; }).join('');
    return '<section class="dp-embed dp fx">' + head('命簿 · 계기판', m.title, m.lead) + '<div class="fx-meter">' + rows + '</div><p class="fx-rx-f">' + esc((part.set === 'bowl' ? '가장 큰 부품은 ' : '가장 센 힘은 ') + m.names[hi][0] + '(' + hi + '), ' + (part.set === 'bowl' ? '가장 작은 부품은 ' : '가장 약한 힘은 ') + m.names[lo][0] + '(' + lo + ')' + jo(m.names[lo][0], '이에요', '예요').slice(m.names[lo][0].length) + '. ' + (part.set === 'bowl' ? '작은 부품을 그냥 두면 거기로 돈이 새요. 저축 규칙·자동이체 같은 장치로 막으세요.' : '약한 힘을 억지로 키우려 하지 마세요. 사람·도구·습관으로 빌려 쓰는 게 훨씬 빨라요.')) + '</p></section>';
  });

  /* ── 가족 자리도: 네 기둥이 가리키는 가족 자리와 그 자리의 십성 ── */
  var SEAT = [['year', '연주', '조상·윗대', '집안의 뿌리와 어릴 적 분위기'], ['month', '월주', '부모·형제', '자라면서 가장 많이 부딪히고 배운 관계'], ['day', '일주', '배우자', '가장 가까이 사는 사람과의 거리'], ['hour', '시주', '자녀·아랫사람', '내가 돌보고 이어 줄 관계']];
  var TG_FAM = { 비견: '나와 닮아 친구처럼 지내지만, 서로 고집을 안 꺾어요', 겁재: '정은 깊은데 돈 문제나 비교로 다투기 쉬워요', 식신: '밥부터 챙겨 먹이고 편하게 돌봐 주는 사이예요', 상관: '말이 잘 통하지만 말 때문에 상처도 주고받아요', 편재: '아낌없이 베풀지만 그만큼 기대도 커져요', 정재: '살림과 할 일을 차곡차곡 나눠 맡아요', 편관: '엄해서 늘 긴장되지만, 그 덕에 단단해져요', 정관: '예의를 지키느라 할 말도 조심스러워요', 편인: '마음은 깊은데 표현이 적어 멀게 느껴져요', 정인: '말 안 해도 나를 감싸 주는 든든한 사이예요' };
  var TG_PLAIN = { 비견: '나와 닮은 동료', 겁재: '지기 싫어하는 승부욕', 식신: '꾸준히 만들어 내는 힘', 상관: '거침없이 표현하는 힘', 편재: '크게 굴리는 돈 감각', 정재: '꾸준히 모으는 힘', 편관: '압박을 견디는 힘', 정관: '규칙과 책임', 편인: '혼자 깊이 파고드는 힘', 정인: '배우고 보살핌을 받는 힘' };
  FB.add('fx:family', function (H) {
    var sd = H.sd, P = sd.pillars || {};
    var rows = SEAT.map(function (s, i) { var p = P[s[0]], tg = p ? (s[0] === 'day' ? p.branchTG : (p.stemTG || p.branchTG)) : ''; return '<li><i>' + HZ[i] + '</i><b>' + esc(s[1] + ' · ' + s[2]) + '</b><span>' + esc(p ? (TG_FAM[tg] || '크게 다투지 않고 무난하게 지내요') : '태어난 시각을 몰라 이 자리는 비워 둬요') + '</span><em>' + esc(p ? (p.hanja || '') + ' · ' + (TG_PLAIN[tg] || tg || '-') + ' — ' + s[3] : s[3]) + '</em></li>'; }).join('');
    return '<section class="dp-embed dp fx">' + head('命簿 · 가족 자리도', '내 사주 속 가족의 자리', '가족과 어떤 사이로 지내기 쉬운지 보여 줘요. 실제 가족 한 사람 한 사람을 단정하는 건 아니에요.') + '<ul class="fx-list">' + rows + '</ul></section>';
  });

  /* ── 빛나는 환경과 지치는 환경 ── */
  var ENV = { 목: ['배우고 성장할 거리가 계속 생기는 곳', '아침 일찍 시작하고 기획부터 하는 팀'], 화: ['성과가 바로 드러나고 칭찬이 오가는 곳', '사람을 자주 만나고 발표가 많은 팀'], 토: ['오래 다니며 신뢰를 쌓는 안정된 곳', '역할이 분명하고 일정이 꾸준한 팀'], 금: ['기준과 평가가 분명한 곳', '군더더기 없이 결과로 말하는 팀'], 수: ['정보가 빨리 돌고 이동이 잦은 곳', '자율이 크고 유연하게 일하는 팀'] };
  // 지치는 환경은 그 기운이 넘칠 때의 모습으로(2026-12-05: '기준과 평가가 분명한 곳'이 같은 장 '결과로 평가받는 곳에서 힘이 나요'와 뒤집혀 읽힘)
  var ENV_BAD = { 목: ['할 일이 계속 새로 벌어지고 끝이 안 보이는 곳', '계획만 많고 마무리는 없는 팀'], 화: ['늘 보여 주기와 반응에 쫓기는 곳', '분위기가 들떠 방향이 자주 바뀌는 팀'], 토: ['변화 없이 같은 일만 되풀이되는 곳', '오래된 방식만 고집하는 팀'], 금: ['규정이 촘촘하고 지적이 잦은 곳', '실수 하나에도 날카롭게 따지는 팀'], 수: ['일정과 자리가 자주 바뀌어 쌓이는 게 없는 곳', '정보만 많고 정리가 안 되는 팀'] };
  FB.add('fx:env', function (H) {
    var b = FB.base(H), col = function (good) { var el = good ? b.yong : b.gi, e = (good ? ENV : ENV_BAD)[el] || ENV.토; return '<div class="fx-side fx-' + (good ? 'best' : 'worst') + '"><p class="fx-sk">' + (good ? '光 · 빛나는 환경' : '疲 · 지치는 환경') + '</p><ul class="fx-ul"><li>' + esc(e[0]) + '</li><li>' + esc(e[1]) + '</li><li>' + esc((REM[el] || REM.토).place.split('·')[0] + ' 같은 분위기') + '</li></ul><p class="fx-note">' + esc(good ? '이런 곳에선 같은 일도 술술 풀려요.' : '이런 곳에선 별일 없이도 금방 지쳐요.') + '</p></div>'; };
    return '<section class="dp-embed dp fx">' + head('命簿 · 터 고르기', '빛나는 환경과 지치는 환경', '같은 실력이어도 어디에 있느냐에 따라 성과가 두 배도 되고 반토막도 나요.') + '<div class="fx-two">' + col(true) + col(false) + '</div></section>';
  });

  /* ── 끌리는 사람과 실제 맞는 사람 ── */
  var PULL = { 비겁: '나처럼 자기주장이 강하고 당당한 사람', 식상: '재치 있고 말이 잘 통하는 사람', 재성: '현실 감각 있고 능력 있어 보이는 사람', 관성: '듬직하고 기준이 분명한 사람', 인성: '다정하고 나를 이해해 줄 것 같은 사람' };
  var PEL = { 목: '함께 배우고 새 계획을 세우는', 화: '표현이 풍부하고 밝은', 토: '말보다 행동으로 곁을 지키는', 금: '말과 행동이 같고 곁에서 긴장을 풀어 주는 담백한', 수: '눈치 빠르고 마음을 먼저 읽는' };
  FB.add('fx:pair', function (H) {
    // 2026-12-09 이상형 vs 실제로 맞는 사람(pair-portrait.js)이 있으면 그걸 쓴다
    if (R.PairPortrait) { var pp = R.PairPortrait.html(H); if (pp) return pp; }
    var sd = H.sd, b = FB.base(H), pull = PULL[sd.dominantGroup] || PULL.비겁;
    return '<section class="dp-embed dp fx">' + head('命簿 · 끌림과 맞음', '끌리는 사람과 실제 잘 맞는 사람', '나와 닮은 사람에게 끌리고, 나한테 없는 걸 가진 사람과 오래 가요.') +
      '<div class="fx-two"><div class="fx-side fx-worst"><p class="fx-sk">引 · 자꾸 끌리는 사람</p><h4>' + esc(pull) + '</h4><p class="fx-note">' + esc('나와 닮아서 처음엔 편해요. 그런데 약점까지 닮아서 같은 문제로 같이 넘어져요.') + '</p></div>' +
      '<div class="fx-side fx-best"><p class="fx-sk">合 · 실제 잘 맞는 사람</p><h4>' + esc(PEL[b.yong] + ' 사람') + '</h4><p class="fx-note">' + esc('나한테 없는 걸 가진 사람이에요. 처음엔 심심해 보여도 오래 갈수록 이 사람이 답이에요.') + '</p></div></div></section>';
  });

})(typeof window !== 'undefined' ? window : globalThis);
