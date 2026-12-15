/* 2026-11-09 구성 다양화 4단계 — 시기 장과 남은 심화 장(fate-blocks.js 에 등록).
   fx:years 움직일 해·기다릴 해 · fx:actcal 기회의 해 준비 달력 · fx:cross 교운기 알림 · fx:meter(bowl) 재물 그릇 사양 · fx:profile(parent) 부모가 된 나.
   해마다의 판단: 그해 천간·지지의 오행이 내 용신·희신이면 순풍, 기신·구신이면 맞바람(천간 ×2 + 지지 ×1). 계산은 바꾸지 않는다. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {}, FB = R.FateBlocks; if (!FB || !FB.add) return;
  var esc = FB.esc, jo = FB.jo, who = FB.who, EL_HJ = FB.EL_HJ, ACT = FB.ACT;
  var HZ = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  var STEM = '갑을병정무기경신임계', BR = '자축인묘진사오미신유술해', STEM_EL = '목목화화토토금금수수', BR_EL = '수토목목토화화토금금토수';
  var ROLE_V = { 용신: 2, 희신: 1, 한신: 0, 구신: -1, 기신: -2 };
  function head(kick, title, lead) { return '<p class="fx-kick">' + esc(kick) + '</p><h3 class="fx-title">' + esc(title) + '</h3>' + (lead ? '<p class="fx-lead">' + esc(lead) + '</p>' : ''); }
  function years(H, n) {
    var sd = H.sd, roles = (sd.usefulElements && sd.usefulElements.roles) || {}, now = sd.nowYear || new Date().getFullYear(), out = [];
    // 2026-11-20: 엔진 세운(입춘 기준 간지·흐름 점수 — 계절 왕쇠·통근·합충·희기를 함께 본 값)을 그대로 쓴다. 옛 데이터(annualLuck 에 fit 없음)만 아래 예비 셈법
    var AL = (sd.annualLuck || []).filter(function (a) { return typeof a.fit === 'number' && a.ganzhi; });
    if (AL.length) return AL.slice(0, n || 10).map(function (a) {
      var si = STEM.indexOf(a.ganzhi.charAt(0)), bi = BR.indexOf(a.ganzhi.charAt(1)), se = STEM_EL.charAt(si), be = BR_EL.charAt(bi), f = a.fit;
      return { y: a.year, gz: a.ganzhi, se: se, be: be, fit: f, s: f >= 18 ? 2 + f / 30 : f <= -12 ? -2 + f / 30 : f / 30, sr: roles[se] || '한신', br: roles[be] || '한신' };
    });
    for (var y = now; y < now + (n || 10); y++) {
      var si = ((y - 4) % 10 + 10) % 10, bi = ((y - 4) % 12 + 12) % 12, se = STEM_EL.charAt(si), be = BR_EL.charAt(bi);
      var s = (ROLE_V[roles[se]] || 0) + (ROLE_V[roles[be]] || 0) * 2;   // 2026-12-16 예비 셈법도 지지 중심(예전 천간 ×2)
      out.push({ y: y, gz: STEM.charAt(si) + BR.charAt(bi), se: se, be: be, s: s, sr: roles[se] || '한신', br: roles[be] || '한신' });
    }
    return out;
  }
  var tone = function (s, x) { if (x && typeof x.fit === 'number') return x.fit >= 18 ? 'good' : x.fit <= -12 ? 'bad' : 'mid'; return s >= 3 ? 'good' : s <= -2 ? 'bad' : 'mid'; };
  var TOPIC = {
    wealth: { word: '재물', go: '수입 통로를 늘리고 큰 결정을 내리기 좋은 해', wait: '지출을 줄이고 계약·투자를 미루는 게 나은 해', before: '빚과 고정비를 정리하고 종잣돈을 따로 모아 두기', on: '미뤄 둔 투자·사업·이직 같은 큰 결정을 실행하기', after: '번 것을 묶어 두고 새는 곳을 다시 점검하기' },
    career: { word: '일', go: '이직·독립·승진 같은 움직임을 걸어 볼 해', wait: '자리를 지키며 실력과 이력을 쌓는 게 나은 해', before: '이력과 포트폴리오를 정리하고 사람을 만나 두기', on: '옮기거나 독립하는 결정을 실행하기', after: '새 자리에서 기준을 세우고 성과 하나를 만들기' },
    love: { word: '인연', go: '만남을 넓히고 관계를 한 단계 올리기 좋은 해', wait: '관계를 다지고 큰 약속은 서두르지 않는 게 나은 해', before: '나에게 맞는 사람의 조건을 정리하고 생활을 가다듬기', on: '진지한 대화와 약속(결혼·동거 이야기)을 꺼내기', after: '함께 사는 규칙과 돈 기준을 같이 정하기' }
  };
  // 나이대(age-fit.js)별 문구: 20세 미만은 진로·용돈·친구, 65세 이상은 활동·생활 정리 쪽으로 말한다(이직·승진·첫 연애 장면을 피함)
  var TOPIC_AGE = {
    young: { wealth: { go: '용돈·아르바이트처럼 내 손으로 버는 경험을 늘려 볼 해', wait: '쓰는 습관을 점검하고 모아 두는 게 나은 해', before: '용돈 기록을 시작하고 갖고 싶은 것의 우선순위 정하기', on: '모아 둔 돈으로 미뤄 둔 계획 하나를 실행하기', after: '쓴 돈을 돌아보고 다음 목표 정하기' },
      career: { go: '진로를 정하고 새로 배우는 일을 걸어 볼 해', wait: '기초 실력을 다지며 준비하는 게 나은 해', before: '관심 분야를 좁히고 필요한 공부 목록 만들기', on: '원하는 학교·활동·자격에 도전하기', after: '도전한 결과를 정리하고 다음 목표 세우기' },
      love: { go: '친구 관계를 넓히고 마음을 표현해 보기 좋은 해', wait: '지금 관계를 다지며 서두르지 않는 게 나은 해', before: '내가 편한 사람의 모습을 떠올려 정리하기', on: '고마운 마음과 좋아하는 마음을 말로 전하기', after: '함께 지키고 싶은 약속을 정하기' } },
    senior: { wealth: { go: '모아 둔 것을 지키며 필요한 큰 결정을 내리기 좋은 해', wait: '지출을 줄이고 큰 거래·투자를 미루는 게 나은 해', before: '생활비와 병원비를 따로 떼어 두기', on: '미뤄 둔 정리(집·재산 정리)를 실행하기', after: '정리한 것을 가족과 나누고 점검하기' },
      career: { go: '새 역할·모임·봉사처럼 활동을 걸어 볼 해', wait: '하던 일을 지키며 건강과 생활을 다지는 게 나은 해', before: '하고 싶은 활동 목록을 정리하고 사람을 만나 두기', on: '새 모임이나 역할을 시작하기', after: '시작한 활동을 생활 리듬에 맞게 다듬기' } }
  };
  function topicFor(H, k) { var base = TOPIC[k] || TOPIC.wealth, AF = R.AgeFit, b = AF ? AF.band(H && H.sd) : '', o = b && TOPIC_AGE[b] && TOPIC_AGE[b][k]; return o ? Object.assign({}, base, o) : base; }
  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var roleTxt = function (r) { return r === '용신' ? '나를 채워 주는 기운' : r === '희신' ? '나를 돕는 기운' : r === '기신' ? '버거운 기운' : r === '구신' ? '부담이 되는 기운' : '중간 기운'; };

  // 2026-12-04: 천간·지지 대신 한 줄 쉬운 말
  function yrSay(x) { var g = function (r) { return r === '용신' || r === '희신'; }, b = function (r) { return r === '기신' || r === '구신'; }; return g(x.sr) && g(x.br) ? '겉과 바탕 모두 내게 필요한 기운이 들어와요' : (g(x.sr) || g(x.br)) && !(b(x.sr) || b(x.br)) ? '내게 필요한 기운이 반쯤 들어와요' : b(x.sr) && b(x.br) ? '부담되는 기운이 겹쳐 들어와요' : (b(x.sr) || b(x.br)) && !(g(x.sr) || g(x.br)) ? '부담되는 기운이 들어와요' : '좋은 기운과 부담되는 기운이 섞여 들어와요'; }
  /* ── 움직일 해 · 기다릴 해 ── */
  // 2026-12-06 재물·커리어·인연은 같은 장 그래프·순위와 같은 값(ReadingFeature.rank)·같은 등급(ReadingText.gradeOf)으로 나눈다:
  //  움직일 해 = 순위 상위 세 해 가운데 '조심'이 아닌 해, 기다릴 해 = '조심' 등급인 해(낮은 순). 같은 해가 다른 장에서 '조심할 해'로 불리지 않게(timing-events 도 같은 순위 상위는 조심에서 뺀다)
  function rankYears(H, topic, ys) {
    var RF = R.ReadingFeature, RT = R.ReadingText; if (!RF || !RF.rank || !/^(wealth|career|love)$/.test(topic) || !H.M || !H.ch) return null;
    var rk = null; try { rk = RF.rank(H.M, H.ch, H.now || Date.now(), topic, 'year'); } catch (e) { rk = null; } if (!rk || !rk.length) return null;
    var gk = function (v) { return RT && RT.gradeOf ? RT.gradeOf(topic, v).k : v >= 65 ? 'good' : v >= 45 ? 'ok' : 'care'; }, byY = {}; ys.forEach(function (x) { byY[x.y] = x; });
    var rows = rk.map(function (r, i) { return Object.assign({}, byY[r.y] || { y: r.y, gz: r.gz || '' }, { v: r.v, pos: i, g: gk(r.v) }); });
    return { go: rows.slice(0, 3).filter(function (x) { return x.g !== 'care'; }), wait: rows.filter(function (x) { return x.g === 'care' && x.pos >= 3; }).sort(function (a, b) { return a.v - b.v || a.y - b.y; }).slice(0, 3), all: rows };
  }
  var GN = { good: '좋음', ok: '무난', care: '조심' }, GT = { good: 'good', ok: 'mid', care: 'bad' };
  FB.add('fx:years', function (H, part) {
    var t = topicFor(H, part.topic), ys = years(H, 10), go = ys.filter(function (x) { return x.s >= 2; }).sort(function (a, b) { return b.s - a.s || a.y - b.y; }).slice(0, 3), wait = ys.filter(function (x) { return x.s <= -2; }).sort(function (a, b) { return a.s - b.s || a.y - b.y; }).slice(0, 3);
    var rkY = rankYears(H, part.topic, ys), rmap = {}; if (rkY) { go = rkY.go; wait = rkY.wait; rkY.all.forEach(function (x) { rmap[x.y] = x; }); }
    var chip = '<div class="fx-yr">' + ys.map(function (x) { var r = rmap[x.y]; return '<span title="' + esc(x.y + '년 · ' + x.gz) + '" class="is-' + (r ? GT[r.g] : tone(x.s, x)) + '"><b>' + x.y + '</b><small>' + esc(r ? r.v + '점' : x.gz) + '</small></span>'; }).join('') + '</div>';
    var say = function (x) { return x.v != null ? t.word + ' 흐름 ' + x.v + '점 · ' + GN[x.g] + (x.pos != null ? ' · 순위 ' + (x.pos + 1) + '위' : '') : yrSay(x); };
    var list = function (arr, good) { return arr.length ? arr.map(function (x) { return '<li><b>' + x.y + '년</b><small>' + esc(say(x)) + '</small></li>'; }).join('') : '<li>' + (good ? '솔직히 앞으로 10년 안에 확 밀어 주는 해는 없어요. 한 방 대신 해마다 쌓는 사람이 이기는 10년이에요.' : '앞으로 10년 안에 크게 막히는 해는 없어요. 이건 진짜 다행인 거예요.') + '</li>'; };
    return '<section class="dp-embed dp fx">' + head('命簿 · 해마다의 바람', '앞으로 10년, 움직일 해와 기다릴 해', rkY ? '해마다의 ' + t.word + ' 흐름 점수(그래프·순위와 같은 값)로 나눴어요. 순위 상위 세 해가 움직일 해, 조심 등급인 해가 기다릴 해예요.' : '그해 들어오는 기운이 내게 필요한 기운인지 따져서 나눴어요. 밝은 칸은 밀어 주는 해, 붉은 칸은 버텨야 하는 해예요.') + chip +
      '<div class="fx-two"><div class="fx-side fx-best"><p class="fx-sk">動 · 움직일 해</p><p class="fx-note">' + esc(t.go) + '</p><ul class="fx-ul">' + list(go, true) + '</ul></div><div class="fx-side fx-worst"><p class="fx-sk">靜 · 기다릴 해</p><p class="fx-note">' + esc(t.wait) + '</p><ul class="fx-ul">' + list(wait, false) + '</ul></div></div></section>';
  });

  /* ── 기회의 해 준비 달력 ── */
  FB.add('fx:actcal', function (H, part) {
    var t = topicFor(H, part.topic), ys = years(H, 10), best = ys.slice(1).sort(function (a, b) { return b.s - a.s || a.y - b.y; })[0] || ys[0];
    // 2026-11-23: 재물·커리어·인연은 장 첫 문장·그래프와 같은 순위(ReadingFeature.rank)에서 '가장 좋은 해'를 고른다(올해 제외) — 같은 장 안에서 해가 엇갈리지 않게
    var rk = null, pick = null, nowY0 = ys[0] && ys[0].y;
    try { var RF = R.ReadingFeature; rk = RF && RF.rank && /^(wealth|career|love)$/.test(part.topic) ? RF.rank(H.M, H.ch, H.now || Date.now(), part.topic, 'year') : null; pick = rk && rk.filter(function (r) { return r.y > nowY0; })[0]; var full = pick && ys.filter(function (x) { return x.y === pick.y; })[0]; if (full) best = full; } catch (e) { }
    var cells = [[best.y - 1, '準 · 준비하는 해', t.before], [best.y, '行 · 실행하는 해', t.on], [best.y + 1, '守 · 지키는 해', t.after]];
    // 2026-12-06 순위 1위가 올해면 그 사실을 먼저 밝히고(1위 2026 ↔ '2027년이 가장 좋아요' 엇갈림), 근거 줄은 순위 점수를 먼저, 기운은 좋은 쪽·섞임을 갈라 말한다
    var top1 = rk && rk[0], nowTop = top1 && top1.y === nowY0 && pick;
    var lead = (nowTop ? '앞으로 10년 중 ' + t.word + ' 흐름은 올해(' + nowY0 + '년)가 가장 좋고, 올해를 빼면 ' + best.y + '년이 그다음이에요.' : (ys[0] && best.y !== ys[0].y && !pick ? '올해를 빼고 보면, ' : '') + '앞으로 10년 중 ' + best.y + '년이 ' + t.word + ' 쪽 바람이 가장 좋아요.') + ' 기회는 그해에 갑자기 오지 않아요. 앞 해에 준비 안 한 사람은 그해가 와도 못 잡아요.';
    var gd = function (r) { return r === '용신' || r === '희신'; }, bd = function (r) { return r === '기신' || r === '구신'; };
    var elTxt = gd(best.sr) && gd(best.br) ? '앞 글자 ' + EL_KO[best.se] + ', 뒤 글자 ' + EL_KO[best.be] + ' 모두 나를 돕는 기운이에요.'
      : gd(best.sr) || gd(best.br) ? (gd(best.sr) ? '앞 글자 ' + EL_KO[best.se] : '뒤 글자 ' + EL_KO[best.be]) + jo(gd(best.sr) ? EL_KO[best.se] : EL_KO[best.be], '이', '가').slice(-1) + ' 나를 돕는 기운이에요.' + (bd(best.sr) || bd(best.br) ? ' 다만 부담되는 기운도 섞여 있어, ' + t.word + ' 쪽 실행은 준비를 마친 만큼만 하세요.' : '')
      : bd(best.sr) || bd(best.br) ? '그해 기운에는 부담되는 쪽도 섞여 있어, ' + t.word + ' 쪽 실행은 준비를 마친 만큼만 하세요.' : '';
    var basisTxt = pick ? '근거 — ' + best.y + '년은 ' + t.word + ' 흐름 점수가 ' + pick.v + '점으로, ' + (nowTop ? '올해 다음으로' : '앞으로 10년 중 가장') + ' 높은 해예요. ' + elTxt
      : '근거 — ' + best.y + '년은 앞 글자에 ' + EL_KO[best.se] + '(' + roleTxt(best.sr) + '), 뒤 글자에 ' + EL_KO[best.be] + '(' + roleTxt(best.br) + ')' + jo(EL_KO[best.be], '이', '가').slice(-1) + ' 들어오는 해예요.';
    return '<section class="dp-embed dp fx">' + head('命簿 · 준비 달력', t.word + ' 기회의 해, 세 해로 준비하기', lead) +
      '<ol class="fx-steps">' + cells.map(function (c) { return '<li><small>' + esc(c[0] + '년 · ' + c[1]) + '</small><p>' + esc(c[2]) + '</p></li>'; }).join('') + '</ol>' +
      '<p class="fx-rx-f">' + esc(basisTxt.trim()) + '</p></section>';
  });

  /* ── 교운기 알림 ── */
  var STEM_EL_K = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' }, BR_EL_K = { 자: '수', 축: '토', 인: '목', 묘: '목', 진: '토', 사: '화', 오: '화', 미: '토', 신: '금', 유: '금', 술: '토', 해: '수' };
  var CROSS = {
    wealth: { up: ['바뀌기 전에 종잣돈부터 모으세요. 좋은 바람도 빈손이면 구경만 해요.', '바뀐 뒤에는 수입 통로를 하나씩 늘려 가세요.'], down: ['바뀌기 전에 큰 투자는 정리해 두세요. 바람이 바뀐 뒤에 빼려면 늦어요.', '바뀐 뒤 1~2년은 지출 상한선을 낮게 잡으세요.'] },
    career: { up: ['바뀌기 전에 이력과 사람을 정리해 두세요. 문이 열릴 때 들고 갈 게 있어야 해요.', '바뀐 뒤에는 새 역할을 적극적으로 맡아 보세요.'], down: ['바뀌기 전에 자리를 단단히 굳혀 두세요. 흔들릴 때 옮기면 더 흔들려요.', '바뀐 뒤 1~2년은 큰 이동보다 실력 쌓기가 먼저예요.'] },
    love: { up: ['바뀌기 전에 생활을 가다듬고 만남의 자리를 넓혀 두세요.', '바뀐 뒤에는 관계를 한 단계 올리는 대화를 미루지 말고 꺼내세요.'], down: ['바뀌기 전에 서운한 일은 미리 풀어 두세요. 묵은 감정은 거센 바람에 같이 터져요.', '바뀐 뒤 1~2년은 큰 약속보다 관계를 다지는 데 힘을 쓰세요.'] }
  };
  var t1 = function (k) { return ({ wealth: '재물', career: '일', love: '인연' })[k] || '삶'; };
  FB.add('fx:cross', function (H, part) {
    var sd = H.sd, dw = sd.daewoon || [], now = sd.nowYear || new Date().getFullYear(), roles = (sd.usefulElements && sd.usefulElements.roles) || {};
    var cur = sd.currentDaewoon || dw.filter(function (x) { return x.startYear <= now && now <= x.endYear; })[0], next = (cur && dw[dw.indexOf(cur) + 1]) || dw.filter(function (x) { return x.startYear > now; })[0];
    if (!cur || !next) return null;
    var ce = BR_EL_K[String(cur.ganzhi).charAt(1)], ne = BR_EL_K[String(next.ganzhi).charAt(1)], cv = ROLE_V[roles[ce]] || 0, nv = ROLE_V[roles[ne]] || 0;
    // 2026-11-20: 엔진 대운 흐름 점수(천간·지지·계절·합충을 함께 본 값)로 오르막·내리막을 정한다. 없으면 지지 오행 역할로 대신(2026-12-16 천간 → 지지)
    var cf = cur.assessment && typeof cur.assessment.fitScore === 'number' ? cur.assessment.fitScore : null, nf = next.assessment && typeof next.assessment.fitScore === 'number' ? next.assessment.fitScore : null;
    var up = cf != null && nf != null ? nf >= cf : nv >= cv, left = Math.max(0, next.startYear - now), c = CROSS[part.topic] || CROSS.wealth;
    // 2026-12-06 같은 장 10년 그래프의 등급(ReadingText.dwTier — 주제 점수)을 비교해 문장을 고른다: 다음 10년이 '좋음'인데 '순풍이 약해져요'라고 하지 않게
    var RT = R.ReadingText, RK = { good: 2, ok: 1, care: 0 }, ct = null, nt = null, lead = null;
    try { if (RT && RT.dwTier) { ct = RT.dwTier(sd, part.topic, cur.ganzhi, cur.startYear); nt = RT.dwTier(sd, part.topic, next.ganzhi, next.startYear); } } catch (e) { ct = nt = null; }
    if (ct && nt) {
      var d = RK[nt.k] - RK[ct.k]; up = d >= 0;
      lead = d > 0 ? (nt.k === 'good' ? '바람이 나아지는 쪽으로 바뀌어요. 다음 10년은 ' + t1(part.topic) + ' 흐름이 좋음 구간이에요. 지금 준비한 만큼 그때 거둬 가요.' : '맞바람이 누그러지는 쪽으로 바뀌어요. 지금 버틴 만큼 다음 10년이 수월해져요.')
        : d < 0 ? (nt.k === 'ok' ? '흐름이 지금보다 조금 잔잔해지는 쪽으로 바뀌어요. 지금 흐름이 좋을 때 기반을 다져 두세요.' : '솔직히 바람이 거세지는 쪽으로 바뀌어요. 지금 버틸 만할 때 준비 안 하면 그때는 버티기만 하다 끝나요.')
        : nt.k === 'good' ? '좋은 흐름이 다음 10년에도 이어져요. 이건 진짜 복이에요. 하던 방식 그대로 판을 넓혀도 돼요.' : nt.k === 'care' ? '무거운 흐름이 다음 10년에도 이어져요. 판을 넓히면 더 무거워지니 지킬 것부터 정하세요.' : '지금과 비슷한 바람이 이어져요. 크게 달라지는 건 없으니 바람 탓하지 말고 내 방식을 다듬을 때예요.';
    }
    return '<section class="dp-embed dp fx">' + head('命簿 · 10년 운이 바뀌는 때', '다음 10년 운이 바뀌는 때', '') +
      '<div class="fx-cross"><div><small>지금</small><b>' + esc(cur.startYear + '~' + cur.endYear + '년') + '</b><span>' + esc(EL_KO[ce] + ' 기운 · ' + (ct ? t1(part.topic) + ' 흐름 ' + ct.n : roleTxt(roles[ce]))) + '</span></div><i aria-hidden="true">→</i><div><small>' + esc(next.startYear + '년부터') + '</small><b>다음 10년</b><span>' + esc(EL_KO[ne] + ' 기운 · ' + (nt ? t1(part.topic) + ' 흐름 ' + nt.n : roleTxt(roles[ne]))) + '</span></div><p class="fx-left"><strong>' + left + '</strong>년 남음</p></div>' +
      '<p class="fx-lead">' + esc(lead ? lead : up ? (nv < 0 ? '맞바람이 조금 누그러지는 쪽으로 바뀌어요. 지금 버틴 만큼 다음 10년이 수월해져요.' : nv > cv ? '바람이 나아지는 쪽으로 바뀌어요. 지금은 다음 10년을 위해 준비할 때예요.' : '지금과 비슷한 바람이 이어져요. 크게 달라지는 건 없으니 바람 탓하지 말고 내 방식을 다듬을 때예요.') : (nv > 0 ? '다음 10년도 내게 필요한 기운이지만, 흐름은 지금보다 조금 잔잔해져요. 지금 흐름이 좋을 때 기반을 다져 두세요.' : cv > 0 && nv >= 0 ? '순풍이 조금 약해지는 쪽으로 바뀌어요. 지금 흐름이 좋을 때 기반을 다져 두세요.' : '솔직히 바람이 거세지는 쪽으로 바뀌어요. 지금 버틸 만할 때 준비 안 하면 그때는 버티기만 하다 끝나요.')) + '</p>' +
      '<ul class="fx-check">' + c[up ? 'up' : 'down'].map(function (x) { return '<li><label><input type="checkbox"><span>' + esc(x) + '</span></label></li>'; }).join('') + '</ul></section>';
  });
})(typeof window !== 'undefined' ? window : globalThis);
