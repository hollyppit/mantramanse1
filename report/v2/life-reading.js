/* 상세풀이 1단계(2026-12-16, 사용자 "오늘 추가한 걸 상세풀이에 — 1단계 시작"): 만세력 솔직 판정과 같은 판정을 쉬운 말로
 *  · 판정은 만세력과 하나: marriage-verdict.js(MantraMarriage.build → types), life-verdict.js(MantraLife.build → life). 여기서는 말만 바꾼다.
 *  · 이미 상세풀이에 있는 것은 다시 쓰지 않는다: 배우자 직업군·만나는 곳·나이 차(deep_spouse), 배우자 생김새(body-mind 오형인, 종합풀이), 전성기 나이(reading-peak).
 *    그래서 배우자 장 = 배우자 성격·부부 사이·배우자 덕, 자식 장 = 아들/딸·생김새·마음·재능·독립 시기, 10년 운 지도 장 = 초·중·말년(언제 풀리나)·말년 고독(강할 때만).
 *  · 넣지 않는 것: 바람기·외도·어두운 내면(만세력 전용). 본문에 % 숫자·명리 용어 없음, 용어는 '명리 근거 보기' 접기 안에만.
 *  · 스위치: 기본 켜짐(사용자 지시). 관리자 '상세풀이 솔직 판정 1단계' 끄기 = /api/luck-flags lifeRead1Off. 검사: tests/life-reading-sim.cjs
 */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {}, D = R.Deep; if (!D) return;
  var S = D.SECTIONS, esc = D.esc, scene = D.scene, sec = D.sec, cap = D.cap;
  var basis = D.basis || function (h) { return h ? '<details class="reading-why-fold dp-basis"><summary>명리 근거 보기</summary>' + h + '</details>' : ''; };
  var VERSION = 'life-reading-1-2026-12-16';

  // ── 스위치(사용자 "단계별 스위치는 자동 켜짐"): 기본 켜짐. 관리자에서 끄는 스위치 /api/luck-flags lifeRead1Off(true 면 숨김). 미리보기 ?mantraFlags=lifeRead1Off 로 꺼 볼 수 있음
  var OFF = 'lifeRead1Off';
  function localOff() {
    try { var f = root.MANTRA_FLAGS; if (f && f[OFF] === true) return true; var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return new RegExp('[?&]mantraFlags=[A-Za-z0-9,]*\\b' + OFF + '\\b').test(root.location.search || ''); } catch (e) { }
    return false;
  }
  var remoteOff = null;
  function savedOff() { try { var d = root.MantraLastGood && root.MantraLastGood.saved('/api/luck-flags'); return !!(d && d[OFF] === true); } catch (e) { return false; } }
  function enabled() { return !localOff() && !(remoteOff === true || (remoteOff === null && savedOff())); }
  if (root.document && root.fetch) {
    try {
      var valid = function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); };
      Promise.resolve(root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, valid) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }))
        .then(function (d) { remoteOff = !!(d && d[OFF] === true); }).catch(function () { remoteOff = false; });
    } catch (e) { }
  }

  // ── 쉬운 말 ──
  var STAR_P = {
    '정재': '알뜰하고 성실한 살림꾼 타입이에요. 정이 많은 대신, 살다 보면 잔소리가 늘 수 있어요.',
    '편재': '활달하고 사람 좋아하는 타입이에요. 화끈하고 시원시원하지만 씀씀이가 큰 편이에요.',
    '정관': '점잖고 반듯한 타입이에요. 믿음직하지만 마음 표현은 무뚝뚝할 수 있어요.',
    '편관': '추진력 있고 카리스마 있는 타입이에요. 듬직하지만 욱하거나 나를 이끌려고 들 수 있어요.' };
  var SEAT_P = {
    '비견': '친구처럼 대등한 부부예요. 대신 둘 다 잘 안 져 줘서, 누가 먼저 물러설지 정해 두면 편해요.',
    '겁재': '누가 주도할지, 돈은 누가 쥘지로 부딪히기 쉬운 부부예요. 돈 관리 규칙을 처음부터 정해 두세요.',
    '식신': '편하게 먹고 놀며 서로 챙기는 부부예요. 함께 맛있는 걸 먹는 시간이 관계를 지켜 줘요.',
    '상관': '서운하면 말이 날카로워지기 쉬운 부부예요. 화날 때 바로 말하기보다 한 번 쉬고 꺼내세요.',
    '정재': '현실적인 살림 부부예요. 생활비·저축 같은 돈 관리는 배우자에게 맡기는 편이 나아요.',
    '편재': '둘 다 밖에서 바쁜 부부가 되기 쉬워요. 함께하는 시간을 일부러 달력에 넣어 두세요.',
    '정관': '반듯하고 서로 체면을 챙기는 부부예요. 배우자가 나를 다잡아 주는 쪽이에요.',
    '편관': '배우자가 강하게 이끄는 부부예요. 눌린다고 느끼면 참지 말고 말로 꺼내야 오래 가요.',
    '정인': '배우자가 나를 보살펴 주는 부부예요. 기대기만 하지 않고 나도 챙겨 주는 게 중요해요.',
    '편인': '말수가 적고 속을 잘 안 보이는 배우자일 수 있어요. 대화를 일부러 늘려야 서로를 알아요.' };
  var powerP = function (t) {
    if (/능력 있는/.test(t)) return '배우자 덕이 있는 편이에요. 능력 있는 사람을 만나 함께 일어서기 쉬워요.';
    if (/나보다 셈/.test(t)) return '배우자가 나보다 기가 센 편이에요. 덕은 있지만 끌려가지 않게 내 몫과 내 일을 지켜 두세요.';
    if (/덕 약함/.test(t)) return '배우자 덕을 기대기보다 내가 끌고 가는 결혼이 되기 쉬워요. 아예 덕이 없다는 뜻은 아니에요. 처음부터 역할을 나눠 두면 덜 지쳐요.';
    return '한쪽이 끌고 가기보다 둘이 함께 벌고 함께 꾸리는 결혼이 잘 맞아요.'; };
  var KID_P = {
    '상관': '머리 회전이 빠르고 말을 잘하는 아이예요. 규칙에 반발하고 고집이 셀 수 있어서, 이유를 설명해 주면 잘 따라와요.',
    '식신': '순하고 재주 많은 아이예요. 먹고 노는 복이 있고, 커서도 부모 편이 되어 주는 아이예요.',
    '편관': '기가 세고 지기 싫어하는 리더형 아이예요. 사춘기 반항이 셀 수 있으니 힘으로 누르기보다 맡겨 보세요.',
    '정관': '반듯한 모범생 타입이에요. 책임감이 강해서 칭찬과 믿음에 크게 힘을 얻어요.' };
  // 옛 의서(영추 음양이십오인) 생김새·마음 — 종합풀이 body-mind.js 의 고객용 말과 같은 결
  var LOOK_P = { '목': '키가 곧고 늘씬하며 얼굴이 갸름한 편', '화': '얼굴이 갸름하고 혈색이 돌며 걸음에 활기가 있는 편', '토': '얼굴이 둥글고 넉넉하며 체격이 탄탄한 편', '금': '얼굴선이 반듯하고 뼈대가 가벼우며 몸가짐이 깔끔한 편', '수': '얼굴선이 또렷하고 턱이 단단하며 몸놀림이 유연한 편' };
  var MIND_P = { '목': '머리를 많이 쓰고 재주가 있는 대신 걱정도 많은 편', '화': '기운이 있고 마음이 급하며 눈치가 밝은 편', '토': '남을 돕기 좋아하고 사람들과 잘 어울리는 편', '금': '맑고 깔끔하며 겉은 차분해도 속은 단단한 편', '수': '겁이 적고 대담하며 속을 잘 드러내지 않는 편' };
  var talentP = function (arr) { var m = { '공부·글': '공부·글쓰기', '예술·종교·연구': '예술·연구처럼 혼자 깊이 파는 일', '해외·이동·유학': '해외·유학처럼 넓게 나가는 일', '손재주·의료·기술': '손재주·의료·기술', '귀인 도움': '주변 어른의 도움을 잘 받는 복' };
    return (arr || []).map(function (t) { for (var k in m) if (t.indexOf(k) === 0) return m[k]; return t.replace(/\(.*\)$/, ''); }).filter(function (q, i, a) { return q && a.indexOf(q) === i; }); };
  var indepP = function (un) {
    if (/장생|관대|건록|제왕/.test(un)) return '일찍 제 앞가림을 하고 독립하는 편이에요.';
    if (/절/.test(un)) return '유학·기숙사처럼 일찍 떨어져 지내기 쉬운 아이예요.';
    if (/목욕/.test(un)) return '사춘기가 요란할 수 있어요. 그 시기만 잘 넘기면 스스로 서요.';
    if (/쇠/.test(un)) return '순하고 조금 늦되는 편이에요. 재촉하지 않으면 제 속도로 자라요.';
    if (/사|묘|태|양|병/.test(un)) return '독립이 늦거나, 커서도 오래 곁에서 챙겨 줘야 하는 편이에요.';
    return ''; };
  var HEAD_P = {
    '초년 고생 · 갈수록 핌(대기만성)': '젊을 때 고생이 많아도 갈수록 풀리는, 늦게 피는 사람이에요. 지금 더디다고 조급해할 필요가 없어요.',
    '초년에 핌 · 갈수록 지킴이 중요': '일찍 피는 사람이에요. 젊을 때 얻은 것을 잘 지키는 게 뒤의 과제예요.',
    '중년에 핌 · 초년·말년은 평범': '한창 일할 나이에 가장 크게 피는 사람이에요. 그때를 위해 젊을 때 실력을 쌓아 두세요.',
    '중년이 고비 · 버티면 말년에 회복': '중년에 한 번 크게 버텨야 하는 시기가 있어요. 그 고비를 넘기면 뒤로 갈수록 편해져요.',
    '굴곡 고른 편 · 한 시기에 몰리지 않음': '한 시기에 몰리지 않고 고르게 오르내리는 사람이에요. 큰 한 방보다 꾸준함이 무기예요.' };
  var GRADE_P = { '좋음': '잘 풀림', '무난': '무난', '힘듦': '버티는 때' };

  function spouseHtml(v) {
    var sp = v && v.types && v.types.spouse; if (!sp) return '';
    var who = v.male ? '아내' : '남편', lines = [];
    lines.push('<li><b>어떤 사람</b>' + esc(sp.star && STAR_P[sp.star] ? STAR_P[sp.star] : '배우자 인연을 뜻하는 기운이 옅어서, 태어난 날의 배우자 자리로 읽었어요. ' + (SEAT_P[sp.seat] || '')) + '</li>');
    if (SEAT_P[sp.seat] && sp.star) lines.push('<li><b>둘이 살면</b>' + esc(SEAT_P[sp.seat]) + '</li>');
    lines.push('<li><b>배우자 덕</b>' + esc(powerP(sp.power || '')) + '</li>');
    return cap('솔직하게, 어떤 ' + (v.male ? '아내를' : '남편을') + ' 만나 어떻게 살까') + '<ul class="lr-list">' + lines.join('') + '</ul>' +
      basis('<p class="dp-note">' + esc('배우자별 ' + (sp.star || '약함') + ' · 배우자 자리(일지) ' + (sp.seat || '') + (sp.un ? '·' + sp.un : '') + ' · 배우자 덕: ' + (sp.power || '')) + '</p>');
  }
  function childHtml(v) {
    var k = v && v.types && v.types.kid; if (!k) return '';
    var lines = [];
    [['아들', k.son], ['딸', k.dau]].forEach(function (a) { var x = a[1]; lines.push('<li><b>' + a[0] + '이라면</b>' + esc(x.on && KID_P[x.tg] ? KID_P[x.tg] : a[0] + ' 인연은 옅은 편이에요. 아예 없다는 뜻은 아니에요.') + '</li>'); });
    if ((k.son.on || k.dau.on) && LOOK_P[k.el]) lines.push('<li><b>생김새와 속마음</b>' + esc('옛 의서로 그려 보면 ' + LOOK_P[k.el] + '이고, 속은 ' + MIND_P[k.el] + '이에요. 꼭 그 얼굴이라는 뜻이 아니라 풍기는 분위기로 읽어 주세요.') + '</li>');
    var tal = talentP(k.talent); if (tal.length) lines.push('<li><b>살려 줄 재능</b>' + esc(tal.join(' · ') + ' 쪽으로 밀어 주면 잘 커요.') + '</li>');
    var ind = indepP(k.indepUn || ''); if (ind) lines.push('<li><b>독립 시기</b>' + esc(ind) + '</li>');
    return cap('솔직하게, 아들·딸은 어떤 아이일까') + '<ul class="lr-list">' + lines.join('') + '</ul>' +
      basis('<p class="dp-note">' + esc('아들별 ' + k.son.tg + (k.son.on ? '' : '(없음)') + ' · 딸별 ' + k.dau.tg + (k.dau.on ? '' : '(없음)') + ' · 자녀 기운 ' + k.el + '(영추 음양이십오인 ' + k.el + '형인)' + (k.indepUn ? ' · 자식 자리 12운성 ' + k.indepUn : '') + ' · 재능: ' + (k.talent || []).join(', ')) + '</p>');
  }
  function lifeHtml(lv) {
    var L = lv && lv.life; if (!L) return '';
    var chips = L.stage.map(function (s) { return '<span class="lr-chip lr-' + (s.grade === '좋음' ? 'up' : s.grade === '힘듦' ? 'down' : 'mid') + '">' + esc(s.name + ' ' + (s.from || 0) + '~' + s.to + '세 · ' + GRADE_P[s.grade]) + '</span>'; }).join('');
    var lon = L.lonely && L.lonely.lv === 'high' ? '<p class="lead">' + esc('하나 더 솔직하게 말하면, 나이 들수록 혼자 지내는 시간이 길어지기 쉬운 사주예요. 50대부터 혼자서도 이어 갈 일과 모임을 미리 만들어 두면, 그 시간이 외로움이 아니라 자유가 돼요.') + '</p>' : '';
    return cap('인생 전체로 보면, 언제 풀릴까') + '<p class="lead">' + esc(HEAD_P[L.head] || '') + '</p><div class="lr-chips">' + chips + '</div>' + lon +
      basis('<p class="dp-note">' + esc('대운 점수 평균: ' + L.stage.map(function (s) { return s.name + ' ' + Math.round(s.avg); }).join(' · ') + (L.lonely && L.lonely.why.length ? ' · 말년 고독 신호: ' + L.lonely.why.join(', ') : '')) + '</p>');
  }

  var CSS = '.lr-list{list-style:none;margin:6px 0;padding:0;display:grid;gap:8px}.lr-list li{padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.18);line-height:1.65;word-break:keep-all}.lr-list li>b{display:block;font-size:12.5px;opacity:.8;margin-bottom:2px}' +
    '.lr-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.lr-chip{padding:5px 11px;border-radius:999px;font-size:13px;font-weight:700;border:1px solid rgba(255,255,255,.18)}.lr-up{color:#7fd6a0;border-color:rgba(127,214,160,.45)}.lr-down{color:#ff8a7a;border-color:rgba(255,138,122,.45)}.lr-mid{opacity:.85}';
  function css() { try { var d = root.document; if (!d || d.getElementById('lr-css')) return; var s = d.createElement('style'); s.id = 'lr-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); } catch (e) { } }

  var mvOf = function (H) { var X = root.MantraMarriage; if (!X) return null; try { return X.build(H.M, H.ch, H.sd); } catch (e) { return null; } };
  var lvOf = function (H) { var X = root.MantraLife; if (!X) return null; try { return X.build(H.M, H.ch, H.sd, { now: H.now || (H.sd && H.sd.now) || Date.now() }); } catch (e) { return null; } };
  // 장 안 끼울 자리: 배우자 장은 '이런 사람일 가능성이 높아요' 다음, 자식 장은 솔직 판정 다음, 10년 운 지도는 첫 장면 다음
  var after = function (r, re, fallback) { var i = -1; (r.scenes || []).forEach(function (s, j) { var h = typeof s === 'string' ? s : (s && (s.html || s.body || JSON.stringify(s))) || ''; if (i < 0 && re.test(h)) i = j; }); return i >= 0 ? i + 1 : Math.min(fallback, (r.scenes || []).length); };
  var WRAP = [
    ['deep_spouse', function (H) { return spouseHtml(mvOf(H)); }, /이런 사람일 가능성이 높아요/, 2],
    ['deep_children', function (H) { return childHtml(mvOf(H)); }, /솔직하게, 자녀는 생길까/, 2],
    ['deep_daewoon', function (H) { return lifeHtml(lvOf(H)); }, /10년 운 지도 · 10년마다/, 1]];
  WRAP.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); r.scenes.splice(after(r, w[2], w[3]), 0, scene(sec('lr-sec', h))); } } catch (e) { }
      return r;
    };
  });
  R.LifeReading = { VERSION: VERSION, enabled: enabled, OFF: OFF, spouseHtml: spouseHtml, childHtml: childHtml, lifeHtml: lifeHtml };
})(typeof window !== 'undefined' ? window : globalThis);
