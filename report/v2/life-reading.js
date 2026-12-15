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
  var VERSION = 'life-reading-3-2026-12-16';

  // ── 스위치(사용자 "단계별 스위치는 자동 켜짐"): 단계마다 기본 켜짐. 관리자에서 끄는 스위치 /api/luck-flags lifeRead1Off·lifeRead2Off(true 면 숨김). 미리보기 ?mantraFlags=lifeRead2Off 로 꺼 볼 수 있음
  var OFF = 'lifeRead1Off', OFF2 = 'lifeRead2Off', OFF3 = 'lifeRead3Off';
  function localOff(k) {
    try { var f = root.MANTRA_FLAGS; if (f && f[k] === true) return true; var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return new RegExp('[?&]mantraFlags=[A-Za-z0-9,]*\\b' + k + '\\b').test(root.location.search || ''); } catch (e) { }
    return false;
  }
  var remote = null;
  function savedOff(k) { try { var d = root.MantraLastGood && root.MantraLastGood.saved('/api/luck-flags'); return !!(d && d[k] === true); } catch (e) { return false; } }
  function on(k) { return !localOff(k) && !(remote ? remote[k] === true : savedOff(k)); }
  function enabled() { return on(OFF); }
  function enabled2() { return on(OFF2); }
  function enabled3() { return on(OFF3); }
  if (root.document && root.fetch) {
    try {
      var valid = function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); };
      Promise.resolve(root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, valid) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }))
        .then(function (d) { remote = d && typeof d === 'object' ? d : {}; }).catch(function () { remote = {}; });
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
  var S0 = {}; ['deep_seun'].forEach(function (k) { S0[k] = S[k]; });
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

  // ───────── 2단계(2026-12-16): 돈·일·좋은 해·당하는 쪽 ─────────
  // 재물 그릇 크기는 재물 장(deep-wealth.js 그릇 5종)이 단일 출처라 여기서 다시 말하지 않는다. 새는 곳·손실 해·당하는 쪽만.
  // 해 이름은 「해마다 운 지도」(deep_seun) 기회·방어와 어긋나지 않게: 좋은 해는 흐름 낮은(42 이하)·방어 해를 빼고, 조심 해는 흐름 60 이상 해를 뺀다.
  var LEAK_P = { '재다신약': '돈 들어올 일은 많은데 내 힘이 그만큼 받쳐 주지 못해서, 들어온 만큼 새기 쉬워요. 들어오는 날 바로 떼어 두는 통장이 필요해요.',
    '군겁쟁재': '내 돈을 나눠 가지려는 사람이 주변에 많은 편이에요. 번 돈이 사람 때문에 새기 쉬우니, 돈 이야기는 정에 끌려 정하지 마세요.' };
  var HURT_P = {
    vfraud: { high: '가까운 사람이나 동업에서 뒤통수를 맞기 쉬운 사주예요.', mid: '사람을 쉽게 믿는 편이라, 돈이 얽힌 부탁에 약해요.',
      use: '돈이 걸린 일은 혼자 정하지 말고 한 사람에게 더 물어보세요. 동업은 지분과 권한을 꼭 글로 남기세요.' },
    vlend: { high: '빌려준 돈이나 보증으로 크게 잃기 쉬운 사주예요.', mid: '돈을 빌려주면 돌려받기 어려운 편이에요.',
      use: '보증은 거절하고, 빌려줄 돈은 못 돌려받아도 괜찮은 만큼만 주세요.' },
    vsuit: { high: '말이나 계약 문제로 구설과 다툼에 휘말리기 쉬워요.', mid: '말 한마디로 입방아에 오르기 쉬운 편이에요.',
      use: '계약은 글로, 중요한 대화는 기록으로 남기고, 여럿이 있는 자리에서 남 이야기는 삼가세요.' } };
  var shOf = function (H) { var X = root.MantraShadow; if (!X) return null; try { return X.build(H.M, H.ch, H.sd, { now: H.now || Date.now() }); } catch (e) { return null; } };
  var seunRows = function (H) { if (H.__lrSeun) return H.__lrSeun; var m = {}; try { var f = S0.deep_seun, r = f && f(H); (r && r.rows || []).forEach(function (x) { m[x.year] = x; }); } catch (e) { } try { Object.defineProperty(H, '__lrSeun', { value: m }); } catch (e) { } return m; };
  var okGood = function (H, y) { var r = seunRows(H)[y]; return !r || !(r.pct <= 42 || r.season === 'defense'); };
  var okBad = function (H, y) { var r = seunRows(H)[y]; return !r || !(r.pct >= 60 && r.season !== 'defense'); };
  var birthYear = function (H) { try { var d = H.ch.daeun.list[0]; return d.startYear - d.startAge; } catch (e) { return 0; } };
  var yl = function (a) { return a.map(function (q) { return q.y + '년'; }).join(', '); };
  var keep = function (H, a, good) { return (a || []).filter(function (q) { return good ? okGood(H, q.y) : okBad(H, q.y); }); };
  var hurtLi = function (H, sh, ks) { var out = [];
    ((sh && sh.axes) || []).forEach(function (a) { if (!a.hurt || ks.indexOf(a.k) < 0 || a.lv === 'low' || !HURT_P[a.k]) return; var p = HURT_P[a.k], ys = keep(H, a.years, false);
      out.push('<li><b>' + esc(a.label.replace(/ 당함$/, '') + (a.lv === 'high' ? ' · 특히 조심' : ' · 조심')) + '</b>' + esc(p[a.lv] + ' ' + p.use + (ys.length ? ' 특히 ' + yl(ys) + '에 조심하세요.' : '')) + '</li>'); });
    return out; };
  var sure = '<p class="dp-note">꼭 그렇게 된다는 뜻은 아니에요. 미리 알고 막아 두면 피해 갈 수 있는 일이에요.</p>';
  function moneyHtml(H, lv, sh) {
    var Mo = lv && lv.money; if (!Mo) return '';
    var li = [];
    (Mo.leak || []).forEach(function (k) { if (LEAK_P[k]) li.push('<li><b>돈이 새는 길</b>' + esc(LEAK_P[k]) + '</li>'); });
    var ly = Mo.loss && Mo.loss.lv !== 'low' ? keep(H, Mo.loss.years, false) : [];
    if (Mo.loss && Mo.loss.lv !== 'low') li.push('<li><b>큰돈 나가는 해</b>' + esc((Mo.loss.lv === 'high' ? '큰돈이 한 번에 빠져나가기 쉬운 사주예요. ' : '가끔 목돈이 한꺼번에 나가는 때가 있어요. ') + (ly.length ? yl(ly) + '에는 큰 투자·큰 구매를 한 번 더 미루고 따져 보세요.' : '큰 투자·큰 구매는 한 번 더 미루고 따져 보세요.')) + '</li>');
    li = li.concat(hurtLi(H, sh, ['vfraud', 'vlend']));
    var body = li.length ? '<ul class="lr-list">' + li.join('') + '</ul>' + sure : '<p class="lead">돈이 크게 새는 구조나, 사기·떼임을 당하기 쉬운 신호는 뚜렷하지 않아요. 지금처럼 들어오고 나가는 것만 잘 살피면 돼요.</p>';
    return cap('솔직하게, 돈이 새는 곳과 당하기 쉬운 일') + body +
      basis('<p class="dp-note">' + esc('누수: ' + ((Mo.leak || []).join('·') || '없음') + ' · 큰 손실 ' + (Mo.loss ? Mo.loss.lv + ' (' + Mo.loss.why.join(', ') + ')' : '') + ' · 사기·떼임: ' + ((sh && sh.axes) || []).filter(function (a) { return a.k === 'vfraud' || a.k === 'vlend'; }).map(function (a) { return a.label + ' ' + a.lv + (a.why.length ? '(' + a.why.join(', ') + ')' : ''); }).join(' / ')) + '</p>');
  }
  function workHtml(H, lv, sh) {
    var W = lv && lv.work; if (!W) return '';
    // 일하는 나이(62세 이하)인 해만 — 은퇴 뒤 승진·문책 해는 말하지 않는다
    var by = birthYear(H), working = function (a) { return a.filter(function (q) { return !by || q.y - by <= 62; }); };
    var up = working(keep(H, W.up, true)), fire = working(keep(H, W.fire, false)), li = [];
    if (up.length) li.push('<li><b>인정받고 오르는 해</b>' + esc(yl(up) + '. 승진·평가·자격을 노리거나 더 좋은 자리로 옮기기 좋은 해예요.') + '</li>');
    if (fire.length) li.push('<li><b>자리가 흔들리는 해</b>' + esc(yl(fire) + '. 윗사람과 부딪히거나 자리가 바뀌기 쉬운 해라, 홧김에 그만두지 말고 다음 자리부터 정해 두세요.') + '</li>');
    li = li.concat(hurtLi(H, sh, ['vsuit']));
    if (!li.length) return '';
    return cap('솔직하게, 일에서 오르는 해와 흔들리는 해') + '<ul class="lr-list">' + li.join('') + '</ul>' + (fire.length || li.length > up.length ? sure : '') +
      basis('<p class="dp-note">' + esc('오르는 해: ' + (W.up || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / ') + ' · 흔들리는 해: ' + (W.fire || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / ')) + '</p>');
  }
  function goodHtml(H, lv) {
    var G = lv && lv.good; if (!G) return '';
    var li = [];
    [['exam', '시험·합격·자격증', '공부한 게 결과로 나오기 쉬운 해예요. 미뤄 둔 시험이나 자격증을 이때 보세요.'],
      ['home', '집·부동산', '집을 구하거나 계약 같은 문서 일이 풀리기 쉬운 해예요.'],
      ['gui', '도와주는 사람', '나를 끌어 주는 사람을 만나기 쉬운 해예요. 모임과 소개 자리를 피하지 마세요.']].forEach(function (a) {
      var ys = keep(H, G[a[0]], true).filter(function (q) { return seunRows(H)[q.y]; }); if (ys.length) li.push('<li><b>' + a[1] + ' · ' + esc(yl(ys)) + '</b>' + esc(a[2]) + '</li>'); });
    if (!li.length) return '';
    return cap('좋은 해에는 무엇이 좋을까') + '<ul class="lr-list">' + li.join('') + '</ul>' +
      basis('<p class="dp-note">' + esc(['exam', 'home', 'gui'].map(function (k) { return k + ': ' + (G[k] || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / '); }).join(' · ')) + '</p>');
  }
  var WRAP2 = [
    ['deep_wealth', function (H) { return moneyHtml(H, lvOf(H), shOf(H)); }, /보관과 누수/, 3],
    ['deep_jobs', function (H) { return workHtml(H, lvOf(H), shOf(H)); }, /솔직하게, 힘들 수 있는 일/, 9],
    ['deep_seun', function (H) { return goodHtml(H, lvOf(H)); }, /기회의 해 · 방어의 해/, 9]];
  WRAP2.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled2() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); r.scenes.splice(after(r, w[2], w[3]), 0, scene(sec('lr-sec lr-s2', h))); } } catch (e) { }
      return r;
    };
  });

  // ───────── 3단계(2026-12-16): 몸·사고 해·부모·형제 ─────────
  // 몸이 약한 곳(장부)은 건강 장(health-body.js)이 단일 출처라 다시 말하지 않는다. 여기서는 '다치거나 수술을 조심할 해'만:
  // 만세력 판정(life-verdict body.years) 가운데 앞으로 10년 안, 건강 장과 같은 사고수 주의 지수(evaluateDomainLuck accident)가 10년 중 위쪽 절반인 해만 남긴다.
  // 금지 표현은 건강 장(health-chapters.js BANNED)과 같다: 발병·사망·반드시 등.
  var accRank = function (H) {
    if (H.__lrAcc) return H.__lrAcc; var m = {}, a = [];
    try { var Y = H.sd.nowYear; (H.M.seunRange(H.ch, Y, Y + 9) || []).forEach(function (x) { var d; try { d = H.M.evaluateDomainLuck(H.ch, x, 'seun'); } catch (e) { } if (d && d.accident && typeof d.accident.score === 'number') a.push({ y: x.year, s: d.accident.score }); }); } catch (e) { }
    var srt = a.map(function (q) { return q.s; }).sort(function (p, q) { return p - q; }), med = srt.length ? srt[Math.floor(srt.length / 2)] : null;
    a.forEach(function (q) { m[q.y] = { s: q.s, high: med != null && q.s >= med }; });
    try { Object.defineProperty(H, '__lrAcc', { value: m }); } catch (e) { } return m;
  };
  function bodyHtml(H, lv) {
    var B = lv && lv.body; if (!B) return '';
    var acc = accRank(H), ys = keep(H, B.years, false).filter(function (q) { return acc[q.y] && acc[q.y].high; });
    if (!ys.length) return '';
    return cap('솔직하게, 다치거나 수술을 조심할 해') + '<ul class="lr-list"><li><b>' + esc(yl(ys)) + '</b>' +
      esc('몸이 받는 부담이 한꺼번에 겹치는 해예요. 운전·운동·높은 곳 작업은 평소보다 한 단계 조심하고, 미뤄 둔 건강검진이나 치료는 그 전 해에 미리 끝내 두세요.') + '</li></ul>' +
      '<p class="dp-note">병이나 사고를 미리 정하는 말이 아니에요. 그해에는 생활에서 한 번 더 조심하자는 신호예요. 아픈 곳이 있으면 이 풀이보다 병원 진료가 먼저예요.</p>' +
      basis('<p class="dp-note">' + esc('몸 조심 해(만세력 판정): ' + (B.years || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / ') + ' · 사고수 주의 지수(10년 중 위쪽 절반만 표시): ' + ys.map(function (q) { return q.y + ' ' + Math.round(acc[q.y].s) + '점'; }).join(', ')) + '</p>');
  }
  var FAM_P = {
    parent: { high: '부모님 덕을 기대기는 어려운 편이에요. 일찍 독립하거나, 한쪽 부모님과 인연이 엷을 수 있어요.', mid: '부모님과 거리감이 있는 편이에요. 도움을 받기보다 스스로 서는 쪽이에요.', low: '부모님과의 인연은 무난한 편이에요.',
      use: '부모님 기대보다 내 길을 먼저 정하고, 부모님과 돈이 얽히는 일은 글로 남겨 두세요.' },
    sibling: { high: '형제 덕은 약한 편이에요. 형제가 짐이 되거나 재산 문제로 다투기 쉬워요.', mid: '형제와 은근한 경쟁이나 서운함이 생기기 쉬워요. 돈은 섞지 않는 게 좋아요.', low: '형제·자매와의 인연은 무난한 편이에요.',
      use: '형제와 동업·보증·공동 명의는 피하고, 상속은 미리 정리해 두세요.' } };
  function familyHtml(lv) {
    var F = lv && lv.family; if (!F) return '';
    var li = [], any = false;
    F.forEach(function (a) { var p = FAM_P[a.k]; if (!p) return; var hi = a.lv !== 'low'; any = any || hi;
      var t = p[a.lv] + (a.k === 'parent' && hi && lv.who && lv.who.length ? ' 특히 ' + lv.who.join('와 ').replace(/ 쪽/g, '') + ' 쪽 인연이 더 엷게 나와요.' : '') + (hi ? ' ' + p.use : '');
      li.push('<li><b>' + (a.k === 'parent' ? '부모님' : '형제·자매') + (a.lv === 'high' ? ' · 특히 조심' : a.lv === 'mid' ? ' · 조심' : ' · 무난') + '</b>' + esc(t) + '</li>'); });
    if (!li.length) return '';
    return cap('솔직하게, 부모·형제와의 인연') + '<ul class="lr-list">' + li.join('') + '</ul>' + (any ? sure : '') +
      basis('<p class="dp-note">' + esc(F.filter(function (a) { return a.k !== 'kid'; }).map(function (a) { return a.label + ' ' + a.lv + (a.why.length ? '(' + a.why.join(', ') + ')' : ''); }).join(' / ') + (lv.who && lv.who.length ? ' · 더 엷은 쪽: ' + lv.who.join('·') : '')) + '</p>');
  }
  var idxOf = function (r, re) { var i = -1; (r.scenes || []).forEach(function (s, j) { if (i < 0 && re.test((s && s.html) || '')) i = j; }); return i; };
  var WRAP3 = [
    ['deep_health', function (H) { return bodyHtml(H, lvOf(H)); }, function (r) { return after(r, /특히 챙길 시기/, 2); }],
    ['deep_daewoon', function (H) { return familyHtml(lvOf(H)); }, function (r) { var i = idxOf(r, /인생 전체로 보면, 언제 풀릴까/); return i >= 0 ? i + 1 : after(r, /10년 운 지도 · 10년마다/, 1); }]];
  WRAP3.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled3() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); r.scenes.splice(w[2](r), 0, scene(sec('lr-sec lr-s3', h))); } } catch (e) { }
      return r;
    };
  });
  R.LifeReading = { VERSION: VERSION, enabled: enabled, enabled2: enabled2, enabled3: enabled3, OFF: OFF, OFF2: OFF2, OFF3: OFF3, bodyHtml: bodyHtml, familyHtml: familyHtml, moneyHtml: moneyHtml, workHtml: workHtml, goodHtml: goodHtml, spouseHtml: spouseHtml, childHtml: childHtml, lifeHtml: lifeHtml };
})(typeof window !== 'undefined' ? window : globalThis);
