/* 이상형 vs 실제로 맞는 사람 (2026-12-09)
 *   사용자: "인연운 심화에서 사용자 사주가 어떤 이상형에게 끌리고, 정작 사주적으로 잘 맞는 사람은 이 사람이다 — 없으면 넣어야 돼"
 *   끌림: 내 사주에서 가장 큰 힘(sd.dominantGroup)과 닮은 사람에게 마음이 먼저 간다 + 60일주 끌림 점수(Manse.compatAttraction, 내가 끌리는 쪽 toThem)
 *   맞음: 내게 필요한 기운(용신, FateBlocks.base) + 60일주 궁합 점수(Manse.compatDayPillars)
 *   팩폭 한 줄: 끌림 1순위 일주가 궁합 순위에서 몇 위인지 그대로 말한다.
 *   쓰는 곳: fate-blocks-3.js 'fx:pair'(인연운 상세풀이 「내가 끌리는 사람과 실제 잘 맞는 사람」), deep-love.js 심화 「연애 지도」 맨 앞.
 *   표시 전용 — 점수 계산식은 건드리지 않는다. 성별 단정 없이 '상대'로만 쓴다.
 */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  // 끌리는 이상형 — 내 가장 큰 힘을 닮은 사람
  var IDEAL = {
    비겁: { name: '자기 확신이 강하고 당당한 사람', first: '어디서든 기죽지 않고 자기 얘기를 분명하게 하는 사람에게 눈이 가요.', scene: '처음엔 말이 잘 통하고 같은 편 같아서 금방 가까워져요. 문제는 둘 다 지는 걸 싫어한다는 거예요.', trap: '싸우면 누가 먼저 연락하나 버티기 시합이 돼요. 이긴 사람은 있는데 관계는 남지 않아요.' },
    식상: { name: '재치 있고 말이 잘 통하는 사람', first: '농담 받아치는 속도가 맞는 사람, 대화가 끊기지 않는 사람에게 바로 끌려요.', scene: '첫 만남부터 몇 시간이 훌쩍 가요. 이 사람이다 싶은 확신이 제일 빨리 오는 타입이에요.', trap: '말이 잘 통하는 만큼 말로 상처도 잘 줘요. 재밌는 사람끼리는 서운한 얘기도 농담으로 넘기다 곪아요.' },
    재성: { name: '능력 있고 현실 감각 좋은 사람', first: '일 잘하고 계획이 분명한 사람, 같이 있으면 앞날이 그려지는 사람에게 마음이 가요.', scene: '데이트도 동선이 깔끔하고 대화도 계획 위주라 처음엔 든든해요.', trap: '조건과 일정은 딱 맞는데 같이 있어도 마음 한쪽이 비어요. "요즘 무슨 생각 해?"를 서로 안 물어요.' },
    관성: { name: '듬직하고 기준이 분명한 사람', first: '말수는 적어도 책임감 있어 보이는 사람, 어른스러운 사람에게 끌려요.', scene: '믿음직해서 금방 기대게 되고, 이 사람이면 안전하겠다 싶어요.', trap: '기대는 만큼 맞춰 주게 돼요. 어느새 내 마음보다 상대 기준에 맞추느라 숨이 막혀요.' },
    인성: { name: '다정하고 나를 이해해 줄 것 같은 사람', first: '내 얘기를 끝까지 들어 주는 사람, 챙겨 주는 사람에게 마음이 녹아요.', scene: '처음엔 보살핌을 받는 느낌이 좋아서 빨리 깊어져요.', trap: '받는 데 익숙해지면 내가 먼저 움직이지 않아요. 상대는 어느 날 혼자 연애하는 기분이라고 말해요.' }
  };
  // 실제로 잘 맞는 사람 — 내게 필요한 기운을 가진 사람
  var MATCH = {
    목: { name: '함께 배우고 새 계획을 세우는 사람', look: '새로 해 보고 싶은 게 많고, 같이 뭔가를 시작하자고 먼저 말하는 사람이에요.', with: '이 사람 옆에 있으면 멈춰 있던 내가 다시 움직여요. 고인 생활에 바람이 들어와요.', signs: ['"이거 같이 배워 볼래?"를 자주 말해요', '실수해도 "다음에 하면 되지"로 넘겨요', '만날수록 내 하루가 조금씩 넓어져요'] },
    화: { name: '표현이 풍부하고 밝은 사람', look: '좋으면 좋다, 고마우면 고맙다를 바로 말하는 사람이에요.', with: '말 안 해도 알겠지 하던 내 마음을 먼저 꺼내 줘서, 혼자 삭이는 날이 줄어요.', signs: ['연락에 표정이 보여요(이모티콘·사진이 많아요)', '사소한 일에도 크게 웃어 줘요', '만나고 오면 기운이 남아 있어요'] },
    토: { name: '말보다 행동으로 곁을 지키는 사람', look: '화려하진 않아도 약속 시간을 지키고, 한 말은 해내는 사람이에요.', with: '흔들리던 일상이 이 사람 덕에 자리를 잡아요. 같이 있으면 마음이 바닥에 닿는 느낌이에요.', signs: ['연락 빈도가 들쭉날쭉하지 않아요', '힘든 날엔 말보다 밥을 챙겨요', '몇 달이 지나도 처음 태도가 그대로예요'] },
    금: { name: '말과 행동이 같고 담백한 사람', look: '돌려 말하지 않고, 아닌 건 아니라고 분명히 말하는 사람이에요.', with: '이 사람 앞에선 눈치를 덜 봐도 돼요. 애매한 신호에 밤새 고민하던 일이 사라져요.', signs: ['약속을 잡으면 날짜·시간까지 바로 정해요', '서운한 게 있으면 그날 안에 말해요', '선을 지켜 줘서 오래 봐도 편해요'] },
    수: { name: '눈치 빠르고 마음을 먼저 읽는 사람', look: '내 표정만 보고도 "무슨 일 있었어?"라고 묻는 사람이에요.', with: '말로 다 설명하지 않아도 알아줘서, 긴장하던 몸이 풀려요.', signs: ['내가 한 말을 오래 기억해요', '바쁠 땐 연락을 줄여 줄 줄 알아요', '싸워도 먼저 분위기를 풀어요'] }
  };
  var EL_HJ = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' }, EL_W = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  function iljuDesc(k) { var I = R.IljuInfo && R.IljuInfo.get && R.IljuInfo.get(k); return I && I.d ? I.d : ''; }
  // 데이터 한 벌 — f: { M, ch, sd }
  function build(f) {
    var sd = f && f.sd; if (!sd) return null;
    var FB = R.FateBlocks, b = FB && FB.base ? FB.base({ sd: sd }) : null, yong = (b && b.yong) || (sd.usefulElements && sd.usefulElements.yong) || null;
    var ideal = IDEAL[sd.dominantGroup], match = MATCH[yong]; if (!ideal || !match) return null;
    var out = { ideal: ideal, match: match, top: sd.dominantGroup, yong: yong, pull: [], fit: [], verdict: '' };
    try {
      if (f.M && f.ch && f.M.compatDayPillars && f.M.compatAttraction) {
        var cd = f.M.compatDayPillars(f.ch) || [], ca = f.M.compatAttraction(f.ch, 'opposite') || [];
        var pull = ca.slice().sort(function (a, c) { return ((c.attract && c.attract.toThem && c.attract.toThem.score) || 0) - ((a.attract && a.attract.toThem && a.attract.toThem.score) || 0); });
        out.pull = pull.slice(0, 2).map(function (x) { return { k: x.ganzhiK, d: iljuDesc(x.ganzhiK) }; });
        out.fit = cd.slice(0, 2).map(function (x) { return { k: x.ganzhiK, d: iljuDesc(x.ganzhiK) }; });
        if (pull[0]) {
          var k = pull[0].ganzhiK, rank = 0; for (var i = 0; i < cd.length; i++) if (cd[i].ganzhiK === k) { rank = i + 1; break; }
          var n = cd.length || 60;
          if (rank && rank <= 5) out.verdict = '다행이에요. 제일 끌리는 ' + k + '일 사람이 잘 맞는 순위에서도 ' + n + '개 중 ' + rank + '위예요. 설렘을 믿어도 되는 드문 경우예요.';
          else if (rank && rank <= Math.round(n / 3)) out.verdict = '제일 끌리는 ' + k + '일 사람은 잘 맞는 순위로는 ' + n + '개 중 ' + rank + '위예요. 나쁘진 않지만, 설렘만큼 편한 사이는 아니에요.';
          else if (rank) out.verdict = '솔직히 말할게요. 제일 끌리는 ' + k + '일 사람은 잘 맞는 순위로 ' + n + '개 중 ' + rank + '위예요. 설렘은 큰데 같이 지내기엔 손이 많이 가는 사람이에요.';
        }
      }
    } catch (e) { }
    return out;
  }
  function people(list) { return list.map(function (x) { return '<li><b>' + esc(x.k) + '일에 태어난 사람</b>' + (x.d ? '<span> — ' + esc(x.d) + '</span>' : '') + '</li>'; }).join(''); }
  var STYLE = '.pp-two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}@media(max-width:640px){.pp-two{grid-template-columns:1fr}}' +
    '.pp-side{padding:14px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.12)}.pp-pull{border-left:3px solid #e07a5f}.pp-fit{border-left:3px solid #5FBF9A}' +
    '.pp-side h4{margin:4px 0 8px;font-size:1.02rem}.pp-k{margin:0;font-size:.76rem;letter-spacing:.06em;opacity:.7}.pp-side p{margin:6px 0;line-height:1.65}' +
    '.pp-side ul{margin:8px 0 0;padding-left:1.1em}.pp-side li{margin:4px 0;line-height:1.55}.pp-side li span{opacity:.8}.pp-trap{font-weight:600}' +
    '.pp-verdict{margin:6px 0 0;padding:12px 14px;border-radius:10px;background:rgba(224,122,95,.08);font-weight:600;line-height:1.6}';
  function ensureStyle() { var d = root.document; if (!d || !d.getElementById || d.getElementById('pp-style')) return; try { var s = d.createElement('style'); s.id = 'pp-style'; s.textContent = STYLE; (d.head || d.documentElement).appendChild(s); } catch (e) { } }
  function html(f, opt) {
    var x = build(f); if (!x) return ''; ensureStyle(); opt = opt || {};
    var pull = '<div class="pp-side pp-pull"><p class="pp-k">引 · 자꾸 끌리는 이상형</p><h4>' + esc(x.ideal.name) + '</h4><p>' + esc(x.ideal.first) + '</p><p>' + esc(x.ideal.scene) + '</p><p class="pp-trap">' + esc(x.ideal.trap) + '</p>' +
      (x.pull.length ? '<p class="pp-k">끌림 점수가 가장 높은 날</p><ul>' + people(x.pull) + '</ul>' : '') + '</div>';
    var fit = '<div class="pp-side pp-fit"><p class="pp-k">合 · 실제로 잘 맞는 사람</p><h4>' + esc(x.match.name) + '</h4><p>' + esc(x.match.look) + '</p><p>' + esc(x.match.with) + '</p>' +
      '<p class="pp-k">이런 모습이 보이면 이 사람이에요</p><ul>' + x.match.signs.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
      (x.fit.length ? '<p class="pp-k">궁합 점수가 가장 높은 날</p><ul>' + people(x.fit) + '</ul>' : '') + '</div>';
    var lead = '끌림은 내가 이미 많이 가진 힘에서, 맞음은 내게 모자란 기운(' + EL_W[x.yong] + ')에서 와요. 그래서 자꾸 끌리는 사람과 오래 편한 사람이 다른 얼굴일 때가 많아요.';
    return '<section class="dp-embed dp fx pp">' + (opt.noHead ? '' : '<p class="fx-kick">命簿 · 끌림과 맞음</p><h3 class="fx-title">이상형과 실제로 맞는 사람</h3>') + '<p class="fx-lead">' + esc(lead) + '</p><div class="pp-two">' + pull + fit + '</div>' +
      (x.verdict ? '<p class="pp-verdict">' + esc(x.verdict) + '</p>' : '') + '</section>';
  }
  R.PairPortrait = { build: build, html: html, IDEAL: IDEAL, MATCH: MATCH };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.PairPortrait;
})(typeof window !== 'undefined' ? window : globalThis);
