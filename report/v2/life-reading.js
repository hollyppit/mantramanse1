/* 상세풀이 1단계(2026-12-16, 사용자 "오늘 추가한 걸 상세풀이에 — 1단계 시작"): 만세력 솔직 판정과 같은 판정을 쉬운 말로
 *  · 판정은 만세력과 하나: marriage-verdict.js(MantraMarriage.build → types), life-verdict.js(MantraLife.build → life). 여기서는 말만 바꾼다.
 *  · 이미 상세풀이에 있는 것은 다시 쓰지 않는다: 배우자 직업군·만나는 곳·나이 차(deep_spouse), 배우자 생김새(body-mind 오형인, 종합풀이), 전성기 나이(reading-peak).
 *    그래서 배우자 장 = 배우자 성격·부부 사이·배우자 덕, 자식 장 = 아들/딸·생김새·마음·재능·독립 시기, 10년 운 지도 장 = 초·중·말년(언제 풀리나)·말년 고독(강할 때만).
 *  · 바람기·어두운 내면(저지르는 쪽)은 4단계에서 당부하는 말로만(그런 사람이라는 이름 붙이기 없음). 센 낱말은 본문에 쓰지 않는다. 본문에 % 숫자·명리 용어 없음, 용어는 '명리 근거 보기' 접기 안에만.
 *  · 스위치: 기본 켜짐(사용자 지시). 관리자 '상세풀이 솔직 판정 1단계' 끄기 = /api/luck-flags lifeRead1Off. 검사: tests/life-reading-sim.cjs
 */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {}, D = R.Deep; if (!D) return;
  var S = D.SECTIONS, esc = D.esc, scene = D.scene, sec = D.sec, cap = D.cap;
  var basis = D.basis || function (h) { return h ? '<details class="reading-why-fold dp-basis"><summary>명리 근거 보기</summary>' + h + '</details>' : ''; };
  var VERSION = 'life-reading-9-2026-12-16';

  // ── 스위치(사용자 "단계별 스위치는 자동 켜짐"): 단계마다 기본 켜짐. 관리자에서 끄는 스위치 /api/luck-flags lifeRead1Off·lifeRead2Off(true 면 숨김). 미리보기 ?mantraFlags=lifeRead2Off 로 꺼 볼 수 있음
  var OFF = 'lifeRead1Off', OFF2 = 'lifeRead2Off', OFF3 = 'lifeRead3Off', OFF4 = 'lifeRead4Off', OFF5 = 'lifeRead5Off';   // 5단계 = 흔들리는 해 마음 다루기(psych-life.js)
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
  function enabled4() { return on(OFF4); }
  if (root.document && root.fetch) {
    try {
      var valid = function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); };
      Promise.resolve(root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, valid) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }))
        .then(function (d) { remote = d && typeof d === 'object' ? d : {}; }).catch(function () { remote = {}; });
    } catch (e) { }
  }

  // ── 화면 틀(2026-12-16 사용자 "글만 주르륵 — 가독성 있게"): 문단 대신 카드 ──
  // 카드 한 장 = [배지] 작은 제목 / 굵은 한 줄 요지 / 짧은 설명 한 문장 / 해 칩 / → 이렇게 하세요. 문장은 짧게, 한 카드에 한 가지 이야기만.
  // tone: warn(조심·주황) · hot(특히 조심·빨강) · good(좋음·초록) · calm(무난·회색). 해 칩의 data-yk 는 시험(tests/life-reading-sim.cjs)이 좋은/조심 해 일치를 검사하는 표시.
  var BADGE = { warn: '조심', hot: '특히 조심', good: '좋음', calm: '무난' };
  function card(o) {
    var ys = (o.years || []).map(function (q) { return '<span>' + esc(q.y + '년') + '</span>'; }).join('');
    return '<div class="lr-c lr-' + (o.tone || 'calm') + '">' +
      '<div class="lr-h">' + (o.badge !== false && BADGE[o.tone] ? '<span class="lr-b">' + esc(o.badgeText || BADGE[o.tone]) + '</span>' : '') + '<span class="lr-l">' + esc(o.label || '') + '</span></div>' +
      (o.key ? '<p class="lr-k">' + esc(o.key) + '</p>' : '') + (o.text ? '<p class="lr-t">' + esc(o.text) + '</p>' : '') +
      (o.minus ? '<p class="lr-m">' + esc(o.minus) + '</p>' : '') +
      (ys ? '<div class="lr-y" data-yk="' + (o.yk || (o.tone === 'good' ? 'good' : 'bad')) + '">' + ys + '</div>' : '') +
      (o.tip ? '<p class="lr-tip">' + esc(o.tip) + '</p>' : '') + '</div>';
  }
  var grid = function (cards, cls) { return '<div class="lr-grid' + (cls ? ' ' + cls : '') + '">' + cards.join('') + '</div>'; };
  var rows = function (pairs) { return '<dl class="lr-dl">' + pairs.filter(function (p) { return p[1]; }).map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd>'; }).join('') + '</dl>'; };
  var sure = '<p class="lr-note">꼭 그렇게 된다는 뜻은 아니에요. 미리 알고 막아 두면 피해 갈 수 있는 일이에요.</p>';

  // ── 1단계 쉬운 말: [요지, 설명, 조심할 점 또는 팁] ──
  var STAR_P = {
    '정재': ['알뜰한 살림꾼', '성실하고 정이 많아요.', '살다 보면 잔소리가 늘 수 있어요.'],
    '편재': ['활달한 사교가', '화끈하고 시원시원해요.', '씀씀이가 큰 편이에요.'],
    '정관': ['점잖고 반듯한 사람', '믿음직하고 약속을 잘 지켜요.', '마음 표현은 무뚝뚝할 수 있어요.'],
    '편관': ['카리스마 있는 리더형', '추진력 있고 듬직해요.', '욱하거나 나를 이끌려고 들 수 있어요.'] };
  var SEAT_P = {
    '비견': ['친구 같은 부부', '대등하지만 둘 다 잘 안 져 줘요.', '누가 먼저 물러설지 미리 정해 두세요.'],
    '겁재': ['주도권 다툼이 있는 부부', '누가 이끌지, 돈은 누가 쥘지로 부딪히기 쉬워요.', '돈 관리 규칙을 처음부터 정해 두세요.'],
    '식신': ['편하게 챙기는 부부', '같이 먹고 놀며 서로 챙겨요.', '함께 맛있는 걸 먹는 시간을 지켜 주세요.'],
    '상관': ['말이 날카로워지기 쉬운 부부', '서운하면 말에 가시가 돋기 쉬워요.', '화날 때는 한 번 쉬고 말을 꺼내세요.'],
    '정재': ['현실적인 살림 부부', '생활비·저축 계획이 잘 맞아요.', '돈 관리는 배우자에게 맡기는 편이 나아요.'],
    '편재': ['둘 다 바쁜 부부', '각자 밖에서 바쁘기 쉬워요.', '함께하는 시간을 달력에 넣어 두세요.'],
    '정관': ['반듯한 부부', '서로 체면을 챙기고, 배우자가 나를 다잡아 줘요.', ''],
    '편관': ['배우자가 이끄는 부부', '배우자 쪽 목소리가 크기 쉬워요.', '눌린다고 느끼면 참지 말고 말로 꺼내세요.'],
    '정인': ['보살핌 받는 부부', '배우자가 나를 잘 챙겨 줘요.', '기대기만 하지 말고 나도 챙겨 주세요.'],
    '편인': ['말수 적은 부부', '배우자가 속을 잘 안 보여요.', '대화를 일부러 늘려야 서로를 알아요.'] };
  var powerP = function (t) {
    if (/능력 있는/.test(t)) return ['good', '배우자 덕 있음', '능력 있는 사람을 만나 함께 일어서기 쉬워요.', ''];
    if (/나보다 셈/.test(t)) return ['warn', '배우자가 나보다 셈', '덕은 있지만 끌려가기 쉬워요.', '내 몫과 내 일은 지켜 두세요.'];
    if (/덕 약함/.test(t)) return ['warn', '내가 끌고 가는 결혼', '배우자 덕을 기대기는 어려워요. 덕이 아예 없다는 뜻은 아니에요.', '처음부터 역할을 나눠 두면 덜 지쳐요.'];
    return ['calm', '함께 꾸리는 결혼', '한쪽이 끌기보다 둘이 같이 벌고 꾸리는 게 맞아요.', '']; };
  var KID_P = {
    '상관': ['말 잘하는 똑똑이', '머리 회전이 빠르고 고집이 세요.', '이유를 설명해 주면 잘 따라와요.'],
    '식신': ['순하고 재주 많은 아이', '먹고 노는 복이 있고, 커서도 부모 편이에요.', ''],
    '편관': ['지기 싫어하는 리더형', '사춘기 반항이 셀 수 있어요.', '힘으로 누르기보다 맡겨 보세요.'],
    '정관': ['반듯한 모범생', '책임감이 강해요.', '칭찬과 믿음을 자주 주세요.'] };
  // 옛 의서(영추 음양이십오인) 생김새·마음 — 종합풀이 body-mind.js 의 고객용 말과 같은 결
  var LOOK_P = { '목': '키가 곧고 늘씬, 얼굴이 갸름한 편', '화': '얼굴이 갸름하고 혈색이 좋은 편', '토': '얼굴이 둥글고 체격이 탄탄한 편', '금': '얼굴선이 반듯하고 몸가짐이 깔끔한 편', '수': '얼굴선이 또렷하고 몸놀림이 유연한 편' };
  var MIND_P = { '목': '재주 많고 생각도 걱정도 많은 편', '화': '마음이 급하고 눈치가 밝은 편', '토': '남을 잘 돕고 잘 어울리는 편', '금': '겉은 차분해도 속이 단단한 편', '수': '대담하고 속을 잘 안 드러내는 편' };
  var talentP = function (arr) { var m = { '공부·글': '공부·글쓰기', '예술·종교·연구': '예술·연구', '해외·이동·유학': '해외·유학', '손재주·의료·기술': '손재주·의료·기술', '귀인 도움': '어른 도움을 잘 받음' };
    return (arr || []).map(function (t) { for (var k in m) if (t.indexOf(k) === 0) return m[k]; return t.replace(/\(.*\)$/, ''); }).filter(function (q, i, a) { return q && a.indexOf(q) === i; }); };
  var indepP = function (un) {
    if (/장생|관대|건록|제왕/.test(un)) return '일찍 제 앞가림을 해요';
    if (/절/.test(un)) return '유학·기숙사처럼 일찍 떨어져 지내기 쉬워요';
    if (/목욕/.test(un)) return '사춘기가 요란해도 지나면 스스로 서요';
    if (/쇠/.test(un)) return '조금 늦돼요. 재촉하지 않으면 제 속도로 커요';
    if (/사|묘|태|양|병/.test(un)) return '독립이 늦고, 오래 곁에서 챙겨 줘야 해요';
    return ''; };
  var HEAD_P = {
    '초년 고생 · 갈수록 핌(대기만성)': ['늦게 피는 사람', '젊을 때 고생해도 갈수록 풀려요. 지금 더디다고 조급해할 필요 없어요.'],
    '초년에 핌 · 갈수록 지킴이 중요': ['일찍 피는 사람', '젊을 때 얻은 것을 잘 지키는 게 뒤의 과제예요.'],
    '중년에 핌 · 초년·말년은 평범': ['한창때 크게 피는 사람', '한창 일할 나이에 가장 크게 피어요. 그때를 위해 젊을 때 실력을 쌓아 두세요.'],
    '중년이 고비 · 버티면 말년에 회복': ['중년 고비만 넘기면 되는 사람', '중년에 한 번 크게 버티는 때가 있어요. 넘기면 뒤로 갈수록 편해져요.'],
    '굴곡 고른 편 · 한 시기에 몰리지 않음': ['꾸준히 가는 사람', '한 시기에 몰리지 않고 고르게 가요. 큰 한 방보다 꾸준함이 무기예요.'] };
  var GRADE_P = { '좋음': '잘 풀림', '무난': '무난', '힘듦': '버티는 때' };

  function spouseHtml(v) {
    var sp = v && v.types && v.types.spouse; if (!sp) return '';
    var st = STAR_P[sp.star], seat = SEAT_P[sp.seat], pw = powerP(sp.power || ''), cs = [];
    cs.push(card(st ? { tone: 'calm', badge: false, label: '어떤 사람', key: st[0], text: st[1], minus: st[2] }
      : { tone: 'calm', badge: false, label: '어떤 사람', key: seat ? seat[0] : '배우자 자리로 읽은 사람', text: '배우자 인연을 뜻하는 기운이 옅어서, 태어난 날의 배우자 자리로 읽었어요.' }));
    if (seat && st) cs.push(card({ tone: 'calm', badge: false, label: '둘이 살면', key: seat[0], text: seat[1], tip: seat[2] }));
    cs.push(card({ tone: pw[0], badge: pw[0] !== 'calm', badgeText: pw[0] === 'good' ? '좋음' : '조심', label: '배우자 덕', key: pw[1], text: pw[2], tip: pw[3] }));
    return cap('솔직하게, 어떤 ' + (v.male ? '아내를' : '남편을') + ' 만나 어떻게 살까') + grid(cs, 'lr-g3') +
      basis('<p class="dp-note">' + esc('배우자별 ' + (sp.star || '약함') + ' · 배우자 자리(일지) ' + (sp.seat || '') + (sp.un ? '·' + sp.un : '') + ' · 배우자 덕: ' + (sp.power || '')) + '</p>');
  }
  function childHtml(v) {
    var k = v && v.types && v.types.kid; if (!k) return '';
    var cs = [['아들', k.son], ['딸', k.dau]].map(function (a) { var x = a[1], p = x.on && KID_P[x.tg];
      return card(p ? { tone: 'calm', badge: false, label: a[0] + '이라면', key: p[0], text: p[1], tip: p[2] } : { tone: 'calm', badge: false, label: a[0] + '이라면', key: a[0] + ' 인연은 옅은 편', text: '아예 없다는 뜻은 아니에요.' }); });
    var any = k.son.on || k.dau.on, tal = talentP(k.talent);
    var prof = rows([['생김새', any && LOOK_P[k.el] ? LOOK_P[k.el] : ''], ['속마음', any && MIND_P[k.el] ? MIND_P[k.el] : ''], ['살려 줄 재능', tal.join(' · ')], ['독립', indepP(k.indepUn || '')]]);
    return cap('솔직하게, 아들·딸은 어떤 아이일까') + grid(cs, 'lr-g2') + (/<dt>/.test(prof) ? '<p class="lr-sub">아이 한눈에 보기</p>' + prof : '') +
      (any && LOOK_P[k.el] ? '<p class="lr-note">생김새·속마음은 옛 의서로 그려 본 분위기예요. 꼭 그 얼굴이라는 뜻은 아니에요.</p>' : '') +
      basis('<p class="dp-note">' + esc('아들별 ' + k.son.tg + (k.son.on ? '' : '(없음)') + ' · 딸별 ' + k.dau.tg + (k.dau.on ? '' : '(없음)') + ' · 자녀 기운 ' + k.el + '(영추 음양이십오인 ' + k.el + '형인)' + (k.indepUn ? ' · 자식 자리 12운성 ' + k.indepUn : '') + ' · 재능: ' + (k.talent || []).join(', ')) + '</p>');
  }
  function lifeHtml(lv) {
    var L = lv && lv.life; if (!L) return '';
    var hp = HEAD_P[L.head] || ['', ''];
    // 초·중·말년 세 칸 띠(나이 길이만큼 폭)
    var bar = '<div class="lr-life">' + L.stage.map(function (s) { var t = s.grade === '좋음' ? 'good' : s.grade === '힘듦' ? 'hot' : 'calm';
      return '<div class="lr-seg lr-' + t + '" style="flex:' + Math.max(1, (s.to - (s.from || 0) + 1)) + '"><b>' + esc(s.name) + '</b><span>' + esc(GRADE_P[s.grade]) + '</span><small>' + esc((s.from || 0) + '~' + s.to + '세') + '</small></div>'; }).join('') + '</div>';
    var lon = L.lonely && L.lonely.lv === 'high' ? card({ tone: 'warn', label: '말년', key: '혼자 지내는 시간이 길어지기 쉬워요', tip: '50대부터 혼자서도 이어 갈 일과 모임을 만들어 두세요. 그 시간이 외로움이 아니라 자유가 돼요.' }) : '';
    return cap('인생 전체로 보면, 언제 풀릴까') + (hp[0] ? '<p class="lr-head">' + esc(hp[0]) + '</p><p class="lr-t">' + esc(hp[1]) + '</p>' : '') + bar + lon +
      basis('<p class="dp-note">' + esc('대운 점수 평균: ' + L.stage.map(function (s) { return s.name + ' ' + Math.round(s.avg); }).join(' · ') + (L.lonely && L.lonely.why.length ? ' · 말년 고독 신호: ' + L.lonely.why.join(', ') : '')) + '</p>');
  }

  var CSS = '.lr-sec .lr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:10px 0}.lr-sec .lr-grid>.lr-c:last-child:nth-child(odd){grid-column:1/-1}' +
    '.lr-c{border-radius:14px;padding:12px 14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.035);word-break:keep-all;display:flex;flex-direction:column;gap:4px}' +
    '.lr-c.lr-good{border-color:rgba(95,191,154,.5);background:rgba(95,191,154,.08)}.lr-c.lr-warn{border-color:rgba(255,150,60,.5);background:rgba(255,150,60,.08)}.lr-c.lr-hot{border-color:rgba(255,95,80,.6);background:rgba(255,95,80,.1)}' +
    '.lr-h{display:flex;align-items:center;gap:6px;font-size:12.5px;opacity:.85}.lr-b{font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.12)}' +
    '.lr-good .lr-b{background:rgba(95,191,154,.22);color:#8fe0bd}.lr-warn .lr-b{background:rgba(255,150,60,.22);color:#ffb878}.lr-hot .lr-b{background:rgba(255,95,80,.25);color:#ff9a8c}' +
    '.lr-k{margin:2px 0 0;font-size:16.5px;font-weight:800;line-height:1.4}.lr-t{margin:0;font-size:14.5px;line-height:1.6;opacity:.92}.lr-m{margin:0;font-size:14px;line-height:1.55;color:#ffb878}.lr-m::before{content:"－ "}' +
    '.lr-y{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}.lr-y span{font-size:13px;font-weight:800;padding:3px 9px;border-radius:8px;background:rgba(255,255,255,.1)}.lr-good .lr-y span{color:#8fe0bd;background:rgba(95,191,154,.18)}.lr-warn .lr-y span,.lr-hot .lr-y span{color:#ffb4a6;background:rgba(255,95,80,.16)}' +
    '.lr-emo{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:4px}.lr-emo small{font-size:12.5px;opacity:.72;margin-right:2px}.lr-emo span{font-size:13px;font-weight:700;padding:2px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.24)}' +
    '.lr-mt{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(255,255,255,.15);display:grid;gap:3px}.lr-mt b{font-size:13px;color:#e0bc74}.lr-mt ul{margin:0 0 4px;padding-left:18px}.lr-mt li{font-size:14.5px;line-height:1.55;margin:2px 0}' +
    '.lr-tip{margin:6px 0 0;padding-top:7px;border-top:1px dashed rgba(255,255,255,.15);font-size:13.5px;line-height:1.55}.lr-tip::before{content:"이렇게 → ";font-weight:800;color:#e0bc74}' +
    '.lr-head{margin:6px 0 2px;font-size:19px;font-weight:800}.lr-sub{margin:12px 0 4px;font-size:13px;font-weight:800;opacity:.8}' +
    '.lr-dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.1)}.lr-dl dt{font-size:13px;font-weight:800;opacity:.75;white-space:nowrap}.lr-dl dd{margin:0;font-size:14.5px;line-height:1.5;word-break:keep-all}' +
    '.lr-life{display:flex;gap:4px;margin:12px 0}.lr-seg{border-radius:10px;padding:9px 8px;text-align:center;display:flex;flex-direction:column;gap:2px;min-width:0;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05)}' +
    '.lr-seg b{font-size:13px;opacity:.8}.lr-seg span{font-size:15px;font-weight:800}.lr-seg small{font-size:11.5px;opacity:.7}.lr-seg.lr-good{background:rgba(95,191,154,.16);border-color:rgba(95,191,154,.5)}.lr-seg.lr-good span{color:#8fe0bd}.lr-seg.lr-hot{background:rgba(255,95,80,.14);border-color:rgba(255,95,80,.5)}.lr-seg.lr-hot span{color:#ff9a8c}' +
    '.lr-note{margin:8px 0 0;font-size:12.5px;line-height:1.55;opacity:.7}.lr-ok{margin:8px 0;padding:12px 14px;border-radius:14px;border:1px solid rgba(95,191,154,.45);background:rgba(95,191,154,.07);font-size:14.5px;line-height:1.6}' +
    '.lr-in{margin-top:24px;padding-top:16px;border-top:1px solid rgba(224,188,116,.28)}.lr-in>.cap:first-child{font-size:16.5px;font-weight:800;color:#e0bc74;margin:0 0 6px;letter-spacing:0;line-height:1.4}' +
    '.lr-sec .lr-c .lr-t{font-size:15.5px}.lr-sec .lr-tip{font-size:14.5px}.lr-sec .lr-h{font-size:13px}.lr-sec .lr-b{font-size:12px}.lr-sec .lr-note{font-size:13px}.lr-sec .lr-dl dd{font-size:15.5px}.lr-sec .lr-dl dt{font-size:13.5px}.lr-sec .lr-ok{font-size:15.5px}.lr-sec .lr-m{font-size:14.5px}' +
    '@media(max-width:520px){.lr-sec .lr-grid{grid-template-columns:1fr;gap:12px}.lr-sec .lr-c{padding:14px 15px;gap:6px}.lr-sec .lr-k{font-size:17.5px;line-height:1.45}.lr-sec .lr-c .lr-t{font-size:16px;line-height:1.65}.lr-sec .lr-m{font-size:15px}.lr-sec .lr-tip{font-size:15px;line-height:1.65}.lr-sec .lr-h{font-size:13.5px}.lr-sec .lr-b{font-size:12.5px}.lr-sec .lr-y span{font-size:14px;padding:4px 10px}.lr-sec .lr-note{font-size:13.5px;line-height:1.6}.lr-sec .lr-dl{grid-template-columns:1fr;gap:2px;padding:12px 15px}.lr-sec .lr-dl dt{font-size:13px;margin-top:8px}.lr-sec .lr-dl dt:first-child{margin-top:0}.lr-sec .lr-dl dd{font-size:16px}.lr-sec .lr-ok{font-size:16px;line-height:1.65}.lr-sec .lr-head{font-size:20px}.lr-sec .lr-seg span{font-size:16px}.lr-sec .lr-seg b,.lr-sec .lr-seg small{font-size:12.5px}.lr-in>.cap:first-child{font-size:17.5px}}';
  function css() { try { var d = root.document; if (!d) return; var s = d.getElementById('lr-css'); if (!s) { s = d.createElement('style'); s.id = 'lr-css'; (d.head || d.documentElement).appendChild(s); } if (s.textContent !== CSS) s.textContent = CSS; } catch (e) { } }

  var mvOf = function (H) { var X = root.MantraMarriage; if (!X) return null; try { return X.build(H.M, H.ch, H.sd); } catch (e) { return null; } };
  var lvOf = function (H) { var X = root.MantraLife; if (!X) return null; try { return X.build(H.M, H.ch, H.sd, { now: H.now || (H.sd && H.sd.now) || Date.now() }); } catch (e) { return null; } };
  // 장 안 끼울 자리: 배우자 장은 '이런 사람일 가능성이 높아요' 다음, 자식 장은 솔직 판정 다음, 10년 운 지도는 첫 장면 다음
  var idxOf = function (r, re) { var i = -1; (r.scenes || []).forEach(function (s, j) { if (i < 0 && re.test((s && s.html) || '')) i = j; }); return i; };
  var after = function (r, re, fallback) { var i = -1; (r.scenes || []).forEach(function (s, j) { var h = typeof s === 'string' ? s : (s && (s.html || s.body || JSON.stringify(s))) || ''; if (i < 0 && re.test(h)) i = j; }); return i >= 0 ? i + 1 : Math.min(fallback, (r.scenes || []).length); };
  // 같은 주제 장면 안에 이어 붙인다(새 장면을 만들지 않음). 근거 접기는 그 장면의 접기 하나로 합친다.
  var FOLD = '<details class="reading-why-fold dp-basis">';
  function merge(r, re, h, fb, tag) {
    var i = typeof re === 'number' ? re : idxOf(r, re);
    var m = h.match(/<details class="reading-why-fold dp-basis"><summary>명리 근거 보기<\/summary>([\s\S]*)<\/details>$/), inner = m ? m[1] : '', body = m ? h.slice(0, m.index) : h;
    var blk = '<!--lr--><div class="lr-sec lr-in ' + (tag || '') + '">' + body + '</div><!--/lr-->';
    if (i < 0) { r.scenes.splice(Math.min(fb, r.scenes.length), 0, scene(sec('lr-sec ' + (tag || ''), h))); return; }
    var sc = r.scenes[i], x = sc.html || '', k = x.lastIndexOf(FOLD);
    if (k >= 0) { var e = x.indexOf('</details>', k); x = x.slice(0, k) + blk + x.slice(k, e) + inner + x.slice(e); }
    else { var z = x.lastIndexOf('</section>'); if (z < 0) z = x.length; x = x.slice(0, z) + blk + (inner ? FOLD + '<summary>명리 근거 보기</summary>' + inner + '</details>' : '') + x.slice(z); }
    r.scenes[i] = Object.assign({}, sc, { html: x });
  }
  var S0 = {}; ['deep_seun'].forEach(function (k) { S0[k] = S[k]; });
  var WRAP = [
    ['deep_spouse', function (H) { return spouseHtml(mvOf(H)); }, />\s*이런 사람일 가능성이 높아요/, 3],
    ['deep_children', function (H) { return childHtml(mvOf(H)); }, />\s*솔직하게, 자녀는 생길까\s*</, 2]];
  WRAP.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); merge(r, w[2], h, w[3], ''); } } catch (e) { }
      return r;
    };
  });

  // ───────── 2단계(2026-12-16): 돈·일·좋은 해·당하는 쪽 ─────────
  // 재물 그릇 크기는 재물 장(deep-wealth.js 그릇 5종)이 단일 출처라 여기서 다시 말하지 않는다. 새는 곳·손실 해·당하는 쪽만.
  // 해 이름은 「해마다 운 지도」(deep_seun) 기회·방어와 어긋나지 않게: 좋은 해는 흐름 낮은(42 이하)·방어 해를 빼고, 조심 해는 흐름 60 이상 해를 뺀다.
  var LEAK_P = { '재다신약': ['들어온 만큼 새요', '돈 들어올 일은 많은데, 붙잡아 둘 힘이 모자라요.', '들어오는 날 바로 떼어 두는 통장을 따로 만드세요.'],
    '군겁쟁재': ['사람 때문에 새요', '내 돈을 나눠 가지려는 사람이 주변에 많아요.', '돈 이야기는 정에 끌려 정하지 마세요.'] };
  var HURT_P = {
    vfraud: { label: '사기·배신', high: ['뒤통수 맞기 쉬워요', '가까운 사람이나 동업에서 배신당하기 쉬운 사주예요.'], mid: ['사람을 쉽게 믿어요', '돈이 얽힌 부탁에 약한 편이에요.'],
      use: '돈 걸린 일은 혼자 정하지 말고, 동업은 지분·권한을 글로 남기세요.' },
    vlend: { label: '돈 떼임·보증', high: ['빌려준 돈·보증으로 크게 잃기 쉬워요', '돈 문제로 사람에게 크게 데일 수 있어요.'], mid: ['빌려주면 돌려받기 어려워요', '돈을 빌려줄 때 마음이 약한 편이에요.'],
      use: '보증은 거절, 빌려줄 돈은 못 받아도 괜찮은 만큼만.' },
    vsuit: { label: '구설·다툼', high: ['구설·다툼에 휘말리기 쉬워요', '말이나 계약 문제로 일이 커지기 쉬워요.'], mid: ['입방아에 오르기 쉬워요', '말 한마디가 뒷말로 돌기 쉬운 편이에요.'],
      use: '계약은 글로, 중요한 대화는 기록으로. 여럿 앞에서 남 이야기는 삼가세요.' } };
  var shOf = function (H) { var X = root.MantraShadow; if (!X) return null; try { return X.build(H.M, H.ch, H.sd, { now: H.now || Date.now() }); } catch (e) { return null; } };
  var seunRows = function (H) { if (H.__lrSeun) return H.__lrSeun; var m = {}; try { var f = S0.deep_seun, r = f && f(H); (r && r.rows || []).forEach(function (x) { m[x.year] = x; }); } catch (e) { } try { Object.defineProperty(H, '__lrSeun', { value: m }); } catch (e) { } return m; };
  var okGood = function (H, y) { var r = seunRows(H)[y]; return !r || !(r.pct <= 42 || r.season === 'defense'); };
  var okBad = function (H, y) { var r = seunRows(H)[y]; return !r || !(r.pct >= 60 && r.season !== 'defense'); };
  var birthYear = function (H) { try { var d = H.ch.daeun.list[0]; return d.startYear - d.startAge; } catch (e) { return 0; } };
  var keep = function (H, a, good) { return (a || []).filter(function (q) { return good ? okGood(H, q.y) : okBad(H, q.y); }); };
  var hurtCards = function (H, sh, ks) { var out = [];
    ((sh && sh.axes) || []).forEach(function (a) { if (!a.hurt || ks.indexOf(a.k) < 0 || a.lv === 'low' || !HURT_P[a.k]) return; var p = HURT_P[a.k], t = p[a.lv];
      out.push(card({ tone: a.lv === 'high' ? 'hot' : 'warn', label: p.label, key: t[0], text: t[1], years: keep(H, a.years, false), tip: p.use })); });
    return out; };
  function moneyHtml(H, lv, sh) {
    var Mo = lv && lv.money; if (!Mo) return '';
    var cs = [];
    (Mo.leak || []).forEach(function (k) { var p = LEAK_P[k]; if (p) cs.push(card({ tone: 'warn', label: '돈이 새는 길', key: p[0], text: p[1], tip: p[2] })); });
    if (Mo.loss && Mo.loss.lv !== 'low') cs.push(card({ tone: Mo.loss.lv === 'high' ? 'hot' : 'warn', label: '큰돈 나가는 해', key: Mo.loss.lv === 'high' ? '큰돈이 한 번에 빠져나가기 쉬워요' : '가끔 목돈이 한꺼번에 나가요',
      years: keep(H, Mo.loss.years, false), tip: '그해엔 큰 투자·큰 구매를 한 번 더 미루고 따져 보세요.' }));
    // 걸리는 게 없으면 넣지 않는다(바로 위 '보관과 누수' 장면이 이미 새는 정도를 말함)
    if (!cs.length) return '';
    var body = grid(cs) + sure;
    return cap('솔직하게, 돈이 새는 곳') + body +
      basis('<p class="dp-note">' + esc('누수: ' + ((Mo.leak || []).join('·') || '없음') + ' · 큰 손실 ' + (Mo.loss ? Mo.loss.lv + ' (' + Mo.loss.why.join(', ') + ')' : '') + '') + '</p>');
  }
  function workHtml(H, lv, sh) {
    var W = lv && lv.work; if (!W) return '';
    // 일하는 나이(62세 이하)인 해만 — 은퇴 뒤 승진·문책 해는 말하지 않는다
    var by = birthYear(H), working = function (a) { return a.filter(function (q) { return !by || q.y - by <= 62; }); };
    var up = working(keep(H, W.up, true)), fire = working(keep(H, W.fire, false)), cs = [];
    if (up.length) cs.push(card({ tone: 'good', label: '오르는 해', key: '인정받고 올라가기 좋아요', years: up, tip: '승진·평가·자격증을 노리거나, 더 좋은 자리로 옮겨 보세요.' }));
    if (fire.length) cs.push(card({ tone: 'warn', label: '흔들리는 해', key: '윗사람과 부딪히거나 자리가 바뀌기 쉬워요', years: fire, tip: '홧김에 그만두지 말고, 다음 자리부터 정해 두세요.' }));
    var hurt = [];
    if (!cs.length) return '';
    return cap('솔직하게, 일에서 오르는 해와 흔들리는 해') + grid(cs) + (fire.length || hurt.length ? sure : '') +
      basis('<p class="dp-note">' + esc('오르는 해: ' + (W.up || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / ') + ' · 흔들리는 해: ' + (W.fire || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / ')) + '</p>');
  }
  function goodHtml(H, lv) {
    var G = lv && lv.good; if (!G) return '';
    var cs = [];
    [['exam', '시험·합격·자격증', '공부한 게 결과로 나와요', '미뤄 둔 시험이나 자격증을 이때 보세요.'],
      ['home', '집·부동산', '집·계약 같은 문서 일이 풀려요', '집을 알아보거나 계약할 일은 이 해에 맞춰 보세요.'],
      ['gui', '도와주는 사람', '나를 끌어 주는 사람을 만나요', '모임과 소개 자리를 피하지 마세요.']].forEach(function (a) {
      var ys = keep(H, G[a[0]], true).filter(function (q) { return seunRows(H)[q.y]; }); if (ys.length) cs.push(card({ tone: 'good', badge: false, label: a[1], key: a[2], years: ys, tip: a[3] })); });
    if (!cs.length) return '';
    return cap('좋은 해에는 무엇이 좋을까') + grid(cs) +
      basis('<p class="dp-note">' + esc(['exam', 'home', 'gui'].map(function (k) { return k + ': ' + (G[k] || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / '); }).join(' · ')) + '</p>');
  }
  var WRAP2 = [
    ['deep_wealth', function (H) { return moneyHtml(H, lvOf(H), shOf(H)); }, />[^<]*보관과 누수/, 3],
    ['deep_jobs', function (H) { return workHtml(H, lvOf(H), shOf(H)); }, />\s*솔직하게, 힘들 수 있는 일/, 9]];
  WRAP2.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled2() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); merge(r, w[2], h, w[3], 'lr-s2'); } } catch (e) { }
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
    return cap('솔직하게, 다치거나 수술을 조심할 해') +
      grid([card({ tone: 'warn', label: '몸 조심할 해', key: '몸이 받는 부담이 한꺼번에 겹쳐요', years: ys, tip: '운전·운동·높은 곳 작업은 한 단계 더 조심하고, 미뤄 둔 검진·치료는 그 전 해에 끝내 두세요.' })]) +
      '<p class="lr-note">병이나 사고를 미리 정하는 말이 아니에요. 그해에는 한 번 더 조심하자는 신호예요. 아픈 곳이 있으면 이 풀이보다 병원 진료가 먼저예요.</p>' +
      basis('<p class="dp-note">' + esc('몸 조심 해(사주 판정): ' + (B.years || []).map(function (q) { return q.y + ' ' + q.gz + '(' + q.why.join(', ') + ')'; }).join(' / ') + ' · 사고수 주의 지수(10년 중 위쪽 절반만 표시): ' + ys.map(function (q) { return q.y + ' ' + Math.round(acc[q.y].s) + '점'; }).join(', ')) + '</p>');
  }
  var FAM_P = {
    parent: { label: '부모님', high: ['부모 덕은 약한 편', '일찍 독립하거나, 한쪽 부모님과 인연이 엷을 수 있어요.'], mid: ['부모님과 거리감', '도움을 받기보다 스스로 서는 쪽이에요.'], low: ['무난한 편이에요', ''],
      use: '부모님 기대보다 내 길을 먼저 정하고, 돈이 얽히는 일은 글로 남겨 두세요.' },
    sibling: { label: '형제·자매', high: ['형제 덕은 약한 편', '형제가 짐이 되거나 재산 문제로 다투기 쉬워요.'], mid: ['은근한 경쟁·서운함', '형제와 돈을 섞으면 서운한 일이 생기기 쉬워요.'], low: ['무난한 편이에요', ''],
      use: '형제와 동업·보증·공동 명의는 피하고, 상속은 미리 정리해 두세요.' } };
  function familyHtml(lv) {
    var F = lv && lv.family; if (!F) return '';
    var cs = [], any = false;
    F.forEach(function (a) { var p = FAM_P[a.k]; if (!p) return; var hi = a.lv !== 'low', t = p[a.lv]; any = any || hi;
      cs.push(card({ tone: a.lv === 'high' ? 'hot' : a.lv === 'mid' ? 'warn' : 'calm', badge: hi, label: p.label, key: t[0],
        text: t[1] + (a.k === 'parent' && hi && lv.who && lv.who.length ? ' 특히 ' + lv.who.join('와 ').replace(/ 쪽/g, '') + ' 쪽이 더 엷어요.' : ''), tip: hi ? p.use : '' })); });
    if (!cs.length) return '';
    if (!any) cs = ['<div class="lr-ok">부모님, 형제·자매와의 인연은 <b>둘 다 무난한 편</b>이에요. 크게 짐이 되거나 다툴 신호는 뚜렷하지 않아요.</div>'];
    return cap('솔직하게, 부모·형제와의 인연') + (any ? grid(cs, 'lr-g2') : cs[0]) + (any ? sure : '') +
      basis('<p class="dp-note">' + esc(F.filter(function (a) { return a.k !== 'kid'; }).map(function (a) { return a.label + ' ' + a.lv + (a.why.length ? '(' + a.why.join(', ') + ')' : ''); }).join(' / ') + (lv.who && lv.who.length ? ' · 더 엷은 쪽: ' + lv.who.join('·') : '')) + '</p>');
  }
  var WRAP3 = [
    ['deep_health', function (H) { return bodyHtml(H, lvOf(H)); }, />\s*특히 챙길 시기/, 3]];
  WRAP3.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled3() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); merge(r, w[2], h, w[3], 'lr-s3'); } } catch (e) { }
      return r;
    };
  });

  // ───────── 4단계(2026-12-16, 사용자 "바람기는 이성 관계 특히 조심하라고, 범죄 같은 건 나쁜 쪽으로 빠지지 않도록 당부하듯 돌려 말하자. 다른 어두운 내면도"): 당부 카드 ─────────
  // 판정은 만세력과 하나(marriage-verdict affair·shadow-verdict 저지르는 쪽 10축). 이름 붙이기(“~하는 사람”) 대신 “~기 쉬운 기운이 있어요 + 잘 쓰면 빛나는 쪽 + 당부”로만 말한다.
  // 센 낱말(범죄·도박·폭력·중독·거짓말·집착·의존·바람·외도)은 본문에 쓰지 않는다(시험 금지어). 중간 이상만, 많아도 3장.
  var DOER_P = {
    crime: ['선 지키기', '급하거나 욱할 때 선을 넘기 쉬운 기운이 있어요', '바른 쪽에 쓰면 위기에 강한 해결사가 돼요. 현장을 이끄는 일·운동·의료처럼 단단한 일에서 빛나요.', '급할수록 정해진 길로 가세요. 약속과 법을 넘는 제안은 아무리 달콤해도 한 번 멈추세요. 나쁜 쪽으로 빠지지 않도록 꼭 당부드려요.'],
    lie: ['말 지키기', '곤란할 때 말을 돌리고 싶어지는 편이에요', '말솜씨가 좋아서 기획·영업·글에서 빛나요.', '작은 일도 사실대로 말하는 습관이 나를 지켜 줘요. 부풀린 말은 나중에 나를 묶어요.'],
    gamble: ['한 방 유혹', '한 번에 크게 벌고 싶은 마음이 강해요', '감이 빨라 사업 기회와 때를 잘 봐요.', '빚내서 하는 투자와 내기는 멀리하세요. 잃어도 되는 돈을 미리 정하고 그 선을 지키세요.'],
    party: ['즐거움 조절', '술자리·놀거리에 쉽게 끌리는 편이에요', '사람을 즐겁게 하는 감각은 서비스·예술 쪽에서 재능이 돼요.', '노는 날과 쓰는 돈의 한도를 미리 정해 두세요.'],
    escape: ['힘들 때 숨는 버릇', '힘들면 혼자 숨어 버리고 싶어지는 편이에요', '한 가지에 깊이 빠지는 힘은 연구·창작에서 빛나요.', '힘들 때 혼자 마시는 술이나 밤새는 게임으로 버티지 말고, 믿는 사람에게 털어놓으세요.'],
    anger: ['화 다스리기', '참다가 한 번에 터지기 쉬워요', '추진력과 승부욕이 강해 위기에 강해요.', '화가 올라오면 그 자리를 먼저 떠나세요. 10분 뒤에 말해도 늦지 않아요.'],
    obsess: ['마음 놓아주기', '한번 마음에 걸리면 놓기 어려운 편이에요', '꼼꼼하고 끈질겨서 확인하고 파고드는 일에 강해요.', '상대의 연락과 일정을 확인하고 싶어질 때, 그 마음을 내 일로 돌려 보세요.'],
    tyrant: ['힘 조절', '자리가 높아지면 목소리가 커지기 쉬워요', '사람을 이끌고 조직을 움직이는 힘이 있어요.', '아랫사람 말을 끝까지 먼저 듣는 습관이 그 힘을 오래 가게 해요.'],
    depend: ['스스로 서기', '기댈 곳이 있으면 늘어지기 쉬워요', '배우고 자격을 쌓는 힘이 좋아서, 든든한 조직에서 빛나요.', '작은 일이라도 내 손으로 끝내는 날을 정해 두세요.'],
    unstable: ['마음 돌보기', '혼자 곱씹다 마음이 가라앉기 쉬워요', '섬세한 감각이 예술·상담 같은 일에서 재능이 돼요.', '잠과 끼니부터 챙기고, 마음이 오래 가라앉으면 혼자 버티지 말고 전문가와 이야기하세요.'] };
  function heartHtml(sh) {
    var ax = ((sh && sh.axes) || []).filter(function (a) { return !a.hurt && a.lv !== 'low' && DOER_P[a.k]; })
      .sort(function (a, b) { return (b.lv === 'high') - (a.lv === 'high') || b.score - a.score; }).slice(0, 3);
    if (!ax.length) return '';
    var cs = ax.map(function (a) { var p = DOER_P[a.k]; return card({ tone: a.lv === 'high' ? 'hot' : 'warn', badgeText: a.lv === 'high' ? '꼭 당부' : '가끔 점검', label: p[0], key: p[1], text: p[2], tip: p[3] }); });
    return cap('솔직하게, 마음이 기울기 쉬운 쪽') + '<p class="lr-t">누구에게나 약한 고리가 하나쯤 있어요. 미리 알고 다잡으면, 같은 기운이 오히려 재능이 돼요.</p>' + grid(cs) +
      '<p class="lr-note">그런 사람이라는 뜻이 아니에요. 그쪽으로 기울기 쉬우니 미리 마음을 다잡자는 당부예요.</p>' +
      basis('<p class="dp-note">' + esc(ax.map(function (a) { return a.label + ' ' + a.lv + (a.why.length ? '(' + a.why.join(', ') + ')' : ''); }).join(' / ')) + '</p>');
  }
  function affairHtml(H, v) {
    var A = v && v.affair; if (!A) return '';
    var by = birthYear(H), cs = [], P = A.partner || { lv: 'low' };
    if (A.lv !== 'low') {
      var ys = keep(H, A.years, false).filter(function (q) { return seunRows(H)[q.y] && (!by || (q.y - by >= 18 && q.y - by <= 65)); });
      cs.push(card({ tone: A.lv === 'high' ? 'hot' : 'warn', badgeText: A.lv === 'high' ? '꼭 당부' : '가끔 점검', label: '이성 관계',
        key: A.lv === 'high' ? '이성 관계는 특히 조심하세요' : '이성 관계는 조심하는 게 좋아요',
        text: A.lv === 'high' ? '사람을 끄는 매력이 커서, 마음을 흔드는 인연이 자주 찾아와요.' : '매력이 있어서, 마음이 흔들리는 때가 한 번씩 찾아와요.',
        years: ys, tip: '한 사람에게 마음을 정했다면, 오해 살 만한 자리와 연락은 처음부터 만들지 마세요.' }));
    }
    if (P.lv === 'high') cs.push(card({ tone: 'warn', badgeText: '가끔 점검', label: '두 사람 사이', key: '두 사람 사이에 다른 사람이 끼기 쉬워요', text: '내 사람 곁에 다가오는 사람이 생기기 쉬운 기운이에요.', tip: '서로 일정과 지인을 터놓고 지내면 틈이 생기지 않아요.' }));
    if (!cs.length) return '';
    return cap('솔직하게, 이성 관계에서 조심할 것') + grid(cs) + '<p class="lr-note">꼭 그런 일이 생긴다는 뜻은 아니에요. 흔들리기 쉬운 때를 미리 알고 지키자는 당부예요.</p>' +
      basis('<p class="dp-note">' + esc('바람기 ' + A.lv + (A.why.length ? '(' + A.why.join(', ') + ')' : '') + ' · 배우자 쪽 ' + P.lv + (P.why && P.why.length ? '(' + P.why.join(', ') + ')' : '') + ' · 흔들리기 쉬운 해: ' + (A.years || []).map(function (q) { return q.y + '(' + q.why.join('·') + ')'; }).join(', ')) + '</p>');
  }
  var WRAP4 = [
    ['deep_spouse', function (H) { return affairHtml(H, mvOf(H)); }, />\s*솔직하게, 부딪힐 수 있는 부분/, 9],
    ['deep_proscons', function (H) { return heartHtml(shOf(H)); }, />\s*장점과 단점 짝 맞춰 보기/, 1]];
  WRAP4.forEach(function (w) {
    var f0 = S[w[0]]; if (!f0) return;
    S[w[0]] = function (H) {
      var r = f0.apply(this, arguments); if (!enabled4() || !r || !r.scenes) return r;
      try { var h = w[1](H); if (h) { css(); merge(r, w[2], h, w[3], 'lr-s4'); } } catch (e) { }
      return r;
    };
  });

  // ───────── 심화 주제(2026-12-16 사용자 "인연·재물·커리어 심화는 종합풀이보다 더 세세하게, 그렇다고 줄만 주르륵은 말고"): 주제의 맞는 장마다 카드로 나눠 붙인다 ─────────
  // 한 주제 안에서는 같은 판정을 두 번 말하지 않는다. 그 장이 이미 순위로 보여 주는 '좋은 해'와 부딪히지 않게, 해 칩은 좋은 일은 좋은 해만·조심은 조심 해만(keep).
  var nowY = function (H) { return (H.sd && H.sd.nowYear) || new Date(H.now || Date.now()).getFullYear(); };
  var ageOk = function (H, a, lo, hi) { var by = birthYear(H); return (a || []).filter(function (q) { var g = by ? q.y - by : q.age; return q.y >= nowY(H) && (g == null || (g >= lo && g <= hi)); }); };
  var axOf = function (sh, k) { return ((sh && sh.axes) || []).filter(function (a) { return a.k === k; })[0] || null; };
  var plainCut = function (t) { return String(t || '').split(' · ').map(function (u) { var i = u.indexOf('— '); return (i >= 0 ? u.slice(i + 2) : u).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(); }).filter(Boolean).join(' · '); };
  var okLine = function (t) { return '<div class="lr-ok">' + t + '</div>'; };
  var axBasis = function (list) { return basis('<p class="dp-note">' + esc(list.filter(Boolean).map(function (a) { return a.label + ' ' + a.lv + (a.why && a.why.length ? '(' + a.why.join(', ') + ')' : ''); }).join(' / ')) + '</p>'); };
  // 인연운 · 나에게 잘 맞는 배우자의 성향(love_07): 어떤 사람 + 어디서·몇 살 차이·무슨 일 하는 사람 + 집안
  var MARRY_K = { high: ['good', '결혼 인연이 뚜렷해요'], mid: ['calm', '결혼은 하는데, 고르는 데 시간이 걸려요'], low: ['warn', '결혼이 늦거나 쉽게 성사되지 않는 편이에요'] };
  var FORM_K = { apart: '떨어져 지내야 오래가는 부부', own: '각자 생활이 뚜렷한 부부', together: '한집에서 같이 꾸리는 부부' };
  var TIMES_K = { '1': '한 번으로 이어지기 쉬워요', '1~2': '대개 한 번, 흔들린 뒤 다시 꾸리기도 해요', '2+': '두 번 이상 이어질 수 있어요', '0~1': '안 하거나, 늦게 한 번', '0~2': '늦거나, 한 번에 끝까지 안 갈 수도' };
  function lSpouseHtml(H, v) {
    var sp = v && v.types && v.types.spouse; if (!sp) return '';
    var base = spouseHtml(v); if (!base) return '';
    var mt = sp.meet || {}, fam = String(mt.family || '').split(' · ').map(function (t) { var i = t.indexOf('— '); return i >= 0 ? t.slice(i + 2) : ''; }).filter(Boolean);
    var job = plainCut(mt.job).split(' · ').filter(Boolean).slice(0, 3).join(' · ');
    var prof = rows([['만나는 곳', (mt.where || []).map(plainCut).join(' · ')], ['나이', plainCut(mt.age)], ['하는 일', job], ['집안', fam.join(' · ')]]);
    var IL = mt.inlaw && mt.inlaw.lv !== 'low' ? card({ tone: mt.inlaw.lv === 'high' ? 'hot' : 'warn', label: v.male ? '처가와 나' : '시댁과 나', key: v.male ? '처가 일로 부부가 부딪히기 쉬워요' : '시댁 일로 부부가 부딪히기 쉬워요', text: '내 부모님과 배우자 사이에서 내가 끼기 쉬운 자리예요.', tip: '양가 일은 각자 자기 집 쪽을 맡아 말하기로 처음부터 정해 두세요.' }) : '';
    var body = base.replace(/<details class="reading-why-fold[\s\S]*$/, '').replace(/만나 어떻게 살까/, '어디서 만나 어떻게 살까');
    return body + (/<dt>/.test(prof) ? '<p class="lr-sub">이런 곳에서, 이런 사람을</p>' + prof : '') + (IL ? grid([IL], 'lr-g1') : '') +
      '<p class="lr-note">만나는 곳·하는 일은 그런 쪽 인연이 닿기 쉽다는 뜻이에요. 그 밖의 사람을 만나면 안 된다는 말은 아니에요.</p>' +
      basis('<p class="dp-note">' + esc('배우자별 ' + (sp.star || '약함') + ' · 배우자 자리(일지) ' + (sp.seat || '') + ' · 배우자 덕: ' + (sp.power || '') + ' · 만나는 곳: ' + (mt.where || []).join(', ') + ' · 나이: ' + (mt.age || '') + ' · 직업: ' + (mt.job || '') + ' · 집안: ' + (mt.family || '') + (mt.inlaw ? ' · 양가 ' + mt.inlaw.lv + '(' + (mt.inlaw.why || []).join(', ') + ')' : '')) + '</p>');
  }
  // 인연운 · 결혼운은 언제 강해질까(love_08): 결혼 인연 세기 · 몇 번 · 결혼하면 사는 모양 · 결혼하기 좋은 해
  function lMarryHtml(H, v) {
    var Mr = v && v.marry; if (!Mr) return '';
    var P = root.MantraMarriage && root.MantraMarriage.PLAIN || {}, mk = MARRY_K[Mr.lv] || MARRY_K.mid, cs = [];
    var al = v.alone && v.alone.lv !== 'low' ? (v.alone.lv === 'high' ? '혼자 지내는 시기가 길 수 있어요. 인연이 저절로 오지 않으니, 때가 오면 내가 먼저 움직여야 이어져요.' : '혼자 지내는 시기가 길어질 수 있어요. 마음먹고 움직이면 충분히 만나요.') : '';
    cs.push(card({ tone: mk[0], badge: mk[0] !== 'calm', badgeText: mk[0] === 'good' ? '좋음' : '조심', label: '결혼 인연', key: mk[1], text: al || (Mr.lv === 'high' ? '때가 오면 자연스럽게 이어지는 편이에요.' : '') }));
    if (TIMES_K[Mr.times]) cs.push(card({ tone: 'calm', badge: false, label: '결혼은 몇 번', key: TIMES_K[Mr.times], tip: /2|0~2/.test(Mr.times) ? '첫 결혼을 서두르지 않을수록 흔들림이 줄어요.' : '' }));
    if (Mr.form && FORM_K[Mr.form.lv]) cs.push(card({ tone: 'calm', badge: false, label: '결혼하면', key: FORM_K[Mr.form.lv], text: Mr.form.lv === 'apart' ? '주말부부·장거리처럼 거리가 있어야 사이가 오래가요.' : Mr.form.lv === 'own' ? '각자 시간과 각자 쓰는 돈이 자연스러운 쪽이에요.' : '떨어져 지내는 기간이 길면 오히려 식기 쉬워요.', tip: Mr.form.lv === 'together' ? '' : '처음부터 그 모양을 받아들이면 덜 다퉈요.' }));
    var ys = keep(H, ageOk(H, Mr.years, 20, 60), true).filter(function (q) { return seunRows(H)[q.y]; });
    if (ys.length) cs.push(card({ tone: 'good', badge: false, label: '결혼하기 좋은 해', key: '배우자 인연이 직접 들어와요', years: ys, tip: '만나는 사람이 있다면 이 해에 결혼 이야기를 꺼내 보세요.' }));
    return cap('솔직하게, 결혼은 할까, 하면 어떻게 살까') + grid(cs) +
      '<p class="lr-note">옛 방식으로 읽은 결이에요. 지금은 결혼을 안 하는 것도 하나의 선택이고, 마음먹기에 따라 얼마든지 달라져요.</p>' +
      basis('<p class="dp-note">' + esc((Mr.why || []).map(function (x) { return x.term; }).join(' · ') + ' · 결혼 횟수 ' + Mr.times + ' · 생활 모양 ' + (Mr.form ? Mr.form.lv + '(' + (Mr.form.why || []).join('·') + ')' : '') + ' · 결혼 적기 ' + (Mr.years || []).map(function (q) { return q.y; }).join(', ')) + '</p>');
  }
  // 인연운 · 결혼생활에서 가장 조심해야 할 갈등(love_09): 이성 관계 · 다시 꾸리는 결 · 크게 흔들릴 해
  function lConflictHtml(H, v) {
    if (!v) return ''; var cs = [], aff = affairHtml(H, v), Re = v.remarry || { lv: 'low' };
    var acs = aff ? (aff.match(/<div class="lr-c [\s\S]*?<\/div>(?=<div class="lr-c |<\/div><p class="lr-note)/g) || []) : [];
    cs = cs.concat(acs);
    if (Re.lv !== 'low') { var dy = keep(H, ageOk(H, Re.divYears, 20, 80), false);
      cs.push(card({ tone: Re.lv === 'high' ? 'hot' : 'warn', badgeText: Re.lv === 'high' ? '꼭 당부' : '가끔 점검', label: '부부 사이', key: Re.lv === 'high' ? '첫 인연이 끝까지 안 갈 수 있는 결이에요' : '한 번 크게 흔들리는 때가 와요',
        text: Re.lv === 'high' ? '서두른 결혼일수록 흔들리기 쉬워요.' : '그때 대화를 끊지 않는 게 관건이에요.', years: dy, tip: '이 해에는 이별·별거 같은 큰 결정을 미루고, 감정이 가라앉은 뒤에 정하세요.' })); }
    if (!cs.length) return '';
    return cap('솔직하게, 부부 사이가 흔들릴 때') + grid(cs) + '<p class="lr-note">꼭 그런 일이 생긴다는 뜻은 아니에요. 흔들리기 쉬운 때를 미리 알고 지키자는 당부예요.</p>' +
      basis('<p class="dp-note">' + esc((v.affair ? '이성 관계 ' + v.affair.lv + (v.affair.why.length ? '(' + v.affair.why.join(', ') + ')' : '') : '') + ' · 재혼·이혼 경향 ' + Re.lv + ' · 흔들릴 해 ' + (Re.divYears || []).map(function (q) { return q.y + '(' + (q.why || []).join('·') + ')'; }).join(', ')) + '</p>');
  }
  // 인연운 · 나의 자식운과 부모가 되었을 때의 모습(love_11): 자녀 인연 · 몇 명 · 들어오는 해 · 마음 쓸 해 + 아들·딸 모습
  var KID_K = { high: ['good', '자녀 인연이 뚜렷해요'], mid: ['calm', '자녀 인연은 보통이에요'], low: ['warn', '자녀 인연이 늦거나 약한 편이에요'] };
  var KIDS_K = { '0~1': '없거나 한 명 쪽', '1~2': '한두 명 쪽', '2~3': '두세 명 쪽' }, SEX_W = { son: '아들 기운이 더 커요', dau: '딸 기운이 더 커요', both: '아들·딸 기운이 고르게 있어요', none: '' };
  function lKidsHtml(H, v) {
    var K = v && v.child; if (!K) return '';
    var kk = KID_K[K.lv] || KID_K.mid, cs = [], by = birthYear(H), age = by ? nowY(H) - by : v.age;
    var ys = age <= 45 ? keep(H, ageOk(H, K.years, 20, 48), true).filter(function (q) { return seunRows(H)[q.y]; }) : [];
    cs.push(card({ tone: kk[0], badge: kk[0] !== 'calm', badgeText: kk[0] === 'good' ? '좋음' : '조심', label: '자녀 인연', key: kk[1], text: [KIDS_K[K.count] ? '옛 방식으로 세면 ' + KIDS_K[K.count] + '이에요.' : '', SEX_W[K.sex] ? SEX_W[K.sex] + '.' : ''].filter(Boolean).join(' '), years: ys, yk: 'good', tip: ys.length ? '아이를 바란다면 이 해에 맞춰 준비해 보세요.' : (K.lv === 'low' ? '아예 없다는 뜻은 아니에요. 바란다면 시기를 정해 두고 준비하면 돼요.' : '') }));
    var kb = age <= 50 ? keep(H, ageOk(H, K.bad, 0, 75), false) : [];
    if (kb.length) cs.push(card({ tone: 'warn', label: '아이 일로 마음 쓸 해', key: '아이 일로 신경 쓸 일이 생기기 쉬워요', years: kb, tip: '이 해에는 아이 건강과 마음을 한 번 더 들여다보세요.' }));
    var ch = childHtml(v).replace(/<details class="reading-why-fold[\s\S]*$/, '').replace(/^[\s\S]*?(<div class="lr-grid)/, '$1');
    return cap('솔직하게, 자녀 인연과 아이 모습') + grid(cs) + (ch ? '<p class="lr-sub">아들·딸이라면</p>' + ch : '') +
      basis('<p class="dp-note">' + esc((K.why || []).map(function (x) { return x.term; }).join(' · ') + ' · 자녀 수 ' + K.count + ' · 아들 ' + K.sonTG + '·딸 ' + K.dauTG + ' · 자녀 적기 ' + (K.years || []).map(function (q) { return q.y; }).join(', ') + ' · 자녀 조심 ' + (K.bad || []).map(function (q) { return q.y; }).join(', ')) + '</p>');
  }
  // 재물운 · 돈 때문에 가장 조심해야 할 선택(wealth_07): 한 방 유혹 · 씀씀이 · 기대는 마음
  var WD = { gamble: ['한 방 유혹', '한 번에 크게 벌고 싶은 마음이 강해요', '빚내서 하는 투자는 멀리하고, 잃어도 되는 돈을 미리 정해 두세요.'],
    party: ['씀씀이', '기분에 따라 지갑이 쉽게 열려요', '노는 돈의 한도를 달마다 정해 두세요.'],
    depend: ['기대는 마음', '누가 불려 주겠지 하고 맡기기 쉬워요', '남에게 맡긴 돈도 한 달에 한 번은 직접 확인하세요.'] };
  function axisCards(sh, P) { var cs = [], hi = false;
    Object.keys(P).forEach(function (k) { var a = axOf(sh, k); if (!a) return; var p = P[k], on = a.lv !== 'low'; hi = hi || on;
      cs.push(card({ tone: a.lv === 'high' ? 'hot' : on ? 'warn' : 'calm', badge: on, badgeText: a.lv === 'high' ? '꼭 당부' : '가끔 점검', label: p[0], key: on ? p[1] : '이쪽은 무난한 편이에요', tip: on ? p[2] : '' })); });
    return { cs: cs, hi: hi }; }
  function wChoiceHtml(H, sh) {
    var x = axisCards(sh, WD); if (!x.cs.length) return '';
    return cap('솔직하게, 돈 앞에서 흔들리기 쉬운 마음') + (x.hi ? grid(x.cs) : okLine('한 방 욕심, 씀씀이, 남에게 기대는 마음 모두 <b>무난한 편</b>이에요. 돈 앞에서 크게 흔들릴 신호는 뚜렷하지 않아요.')) +
      axBasis(Object.keys(WD).map(function (k) { return axOf(sh, k); }));
  }
  // 재물운 · 사람 때문에 돈을 잃기 쉬울까(wealth_09): 사기·배신 · 떼임·보증 · 형제와 돈
  function wPeopleHtml(H, lv, sh) {
    var cs = hurtCards(H, sh, ['vfraud', 'vlend']), sib = lv && (lv.family || []).filter(function (a) { return a.k === 'sibling'; })[0];
    if (sib && sib.lv !== 'low') cs.push(card({ tone: sib.lv === 'high' ? 'hot' : 'warn', label: '형제·가까운 사람', key: sib.lv === 'high' ? '형제와 돈이 얽히면 크게 다투기 쉬워요' : '형제와 돈을 섞으면 서운한 일이 생겨요', tip: '형제와 동업·보증·공동 명의는 피하세요.' }));
    var ax = [axOf(sh, 'vfraud'), axOf(sh, 'vlend'), sib];
    if (!cs.length) return cap('솔직하게, 사람 때문에 새는 돈') + okLine('사기·돈 떼임·형제와 돈 문제 모두 <b>크게 걸리는 신호가 없어요</b>. 그래도 보증은 거절하는 게 좋아요.') + axBasis(ax);
    return cap('솔직하게, 사람 때문에 새는 돈') + grid(cs) + sure + axBasis(ax);
  }
  // 커리어운 · 조직생활에서 내가 부딪히는 문제(career_07): 구설 · 화 · 힘 조절 · 말
  var CD = { anger: ['화 다스리기', '참다가 한 번에 터지기 쉬워요', '화가 오르면 자리부터 뜨고, 답은 다음 날 하세요.'],
    tyrant: ['힘 조절', '자리가 높아지면 목소리가 커지기 쉬워요', '아랫사람 말을 끝까지 먼저 들으세요.'],
    lie: ['말 지키기', '곤란할 때 말을 돌리고 싶어져요', '못 지킬 약속은 처음부터 하지 마세요.'] };
  function cOrgHtml(H, sh) {
    var su = hurtCards(H, sh, ['vsuit']), x = axisCards(sh, CD), cs = su.concat(x.cs);
    if (!su.length && !x.hi) return cap('솔직하게, 조직에서 부딪히기 쉬운 것') + okLine('구설, 욱하는 성미, 힘 조절, 말 실수 모두 <b>무난한 편</b>이에요. 사람 문제로 크게 걸릴 신호는 뚜렷하지 않아요.') + axBasis([axOf(sh, 'vsuit')].concat(Object.keys(CD).map(function (k) { return axOf(sh, k); })));
    return cap('솔직하게, 조직에서 부딪히기 쉬운 것') + grid(cs) + '<p class="lr-note">그런 사람이라는 뜻이 아니에요. 그쪽으로 기울기 쉬우니 미리 다잡자는 당부예요.</p>' + axBasis([axOf(sh, 'vsuit')].concat(Object.keys(CD).map(function (k) { return axOf(sh, k); })));
  }
  // 커리어운 · 이직과 독립(career_08): 옮겨 다니는 기운 · 해외 · 사람을 쓰면
  var UNDER_K = { high: ['good', '사람을 잘 키워요', '내가 챙긴 사람이 잘 되고, 따르는 사람이 생겨요.'], mid: ['calm', '사람 덕은 보통이에요', '챙기는 만큼 돌아와요.'], low: ['warn', '사람에게 맡기면 속 터지기 쉬워요', '혼자 하는 일, 작은 팀이 더 맞아요.'] };
  function cMoveHtml(H, lv, v) {
    var cs = [], mv = lv && lv.move;
    if (mv) cs.push(card({ tone: mv.lv === 'low' ? 'calm' : 'good', badge: false, label: '움직이는 기운', key: mv.lv === 'high' ? '한자리보다 옮겨 다닐 때 풀려요' : mv.lv === 'mid' ? '몇 번은 크게 옮기게 돼요' : '한자리에서 오래 쌓을 때 풀려요', tip: mv.lv === 'low' ? '옮길 때는 충분히 준비하고, 옮긴 뒤엔 오래 버티세요.' : '옮길 때는 다음 자리를 먼저 정하고 움직이세요.' }));
    if (lv && lv.abroad) cs.push(card({ tone: 'good', badge: false, label: '해외', key: '멀리 나가서 일이 풀리는 기운이 있어요', tip: '해외 근무·출장·유학 기회가 오면 붙잡아 보세요.' }));
    var U = v && v.under, uk = U && UNDER_K[U.lv];
    if (uk) cs.push(card({ tone: uk[0], badge: false, label: '독립해서 사람을 쓰면', key: uk[1], text: uk[2], tip: U.clash && U.clash.length ? '믿던 사람과 틀어지는 일이 한 번은 생기기 쉬워요. 돈과 권한은 처음부터 선을 그어 두세요.' : '' }));
    if (!cs.length) return '';
    return cap('솔직하게, 옮길까 머물까, 혼자 설까') + grid(cs) + basis('<p class="dp-note">' + esc((mv ? '이동 ' + mv.lv + '(' + (mv.why || []).join(', ') + ')' : '') + ' · 해외 ' + (lv && lv.abroad ? '있음' : '없음') + (U ? ' · 아랫사람 ' + U.lv + (U.clash && U.clash.length ? '(' + U.clash.join(', ') + ')' : '') : '')) + '</p>');
  }
  // 커리어운 · 창업과 사업에서 조심할 것(career_09): 동업 배신 · 한 방 투자 · 사업 자금 큰 손실
  function cBizHtml(H, lv, sh) {
    var cs = hurtCards(H, sh, ['vfraud']).map(function (h) { return h.replace('사기·배신', '동업·거래처'); }), g = axOf(sh, 'gamble'), L = lv && lv.money && lv.money.loss;
    if (g && g.lv !== 'low') cs.push(card({ tone: g.lv === 'high' ? 'hot' : 'warn', badgeText: g.lv === 'high' ? '꼭 당부' : '가끔 점검', label: '판 키우기', key: '한 번에 판을 크게 키우고 싶어져요', tip: '확장은 번 돈 안에서만, 빚으로 키우지 마세요.' }));
    if (L && L.lv !== 'low') cs.push(card({ tone: L.lv === 'high' ? 'hot' : 'warn', label: '사업 자금', key: '자금이 한꺼번에 빠져나가는 때가 있어요', years: keep(H, ageOk(H, L.years, 20, 75), false), tip: '석 달 치 운영비는 늘 따로 떼어 두세요.' }));
    if (!cs.length) return cap('솔직하게, 사업에서 조심할 것') + okLine('동업 배신, 무리한 확장, 큰 자금 손실 모두 <b>크게 걸리는 신호가 없어요</b>. 그래도 동업은 지분·권한을 글로 남기세요.') + axBasis([axOf(sh, 'vfraud'), g, L]);
    return cap('솔직하게, 사업에서 조심할 것') + grid(cs) + sure + axBasis([axOf(sh, 'vfraud'), g, L]);
  }
  // ───────── 5단계(2026-12-16, 사용자 "상세풀이에도 삶의 사건 솔루션 넣어 줘, 기존 장에 넣는 식으로"): 흔들리는 해의 마음 다루기 ─────────
  // 판정은 만세력 심리 솔루션과 하나(psych-life.js, 결혼·자녀/가족·돈·일·몸/당하는 쪽 판정이 뽑은 해). 고객 화면이라 이성 문제·저지르는 쪽은 빼고(plain),
  // 해 칩은 다른 블록과 같은 규칙(keep: 좋은 일은 좋은 해만·조심은 조심 해만, 앞으로의 해만). 영역마다 올라오기 쉬운 마음 + 마음 다루기 + 할 일.
  var PL_NAME = { love: '연애·결혼', split: '부부 사이', kid: '자녀', law: '구설·다툼', money: '큰돈 나갈 일', work: '일·직장', body: '몸', move: '이사·이동' };
  var plOf = function (H) { if (H.__lrPl !== undefined) return H.__lrPl; var v = null, X = root.MantraPsychLife; try { if (X) v = X.build(H.M, H.ch, H.sd, { now: H.now || Date.now(), plain: true }); } catch (e) { v = null; } try { Object.defineProperty(H, '__lrPl', { value: v }); } catch (e) { } return v; };
  var plYears = function (H, v, dom, kind) { var a = []; (v ? v.years : []).forEach(function (r) { r.items.forEach(function (it) { if (it.dom === dom && it.kind === kind) a.push({ y: r.y, why: it.why }); }); }); return keep(H, a.filter(function (q) { return q.y >= nowY(H); }), kind === 'good'); };
  // 2026-12-16 사용자 "글만 주르륵 아닌지 가독성": 감정은 칩, 마음 다루기·할 일은 문장마다 줄을 나눈다(한 문단으로 붙이지 않음)
  var lines = function (t) { return String(t || '').split(/\.\s+/).map(function (x) { return x.replace(/\.$/, '').trim(); }).filter(Boolean); };
  var ul = function (t) { return '<ul>' + lines(t).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
  function mindCard(o) {
    var ys = (o.years || []).map(function (q) { return '<span>' + esc(q.y + '년') + '</span>'; }).join('');
    return '<div class="lr-c lr-mind lr-' + o.tone + '"><div class="lr-h"><span class="lr-b">' + esc(o.badgeText) + '</span><span class="lr-l">' + esc(o.label) + '</span></div>' +
      '<p class="lr-k">' + esc(o.key) + '</p>' + (ys ? '<div class="lr-y" data-yk="' + (o.tone === 'good' ? 'good' : 'bad') + '">' + ys + '</div>' : '') +
      '<div class="lr-emo"><small>올라오기 쉬운 마음</small>' + o.emo.map(function (e) { return '<span>' + esc(e) + '</span>'; }).join('') + '</div>' +
      '<div class="lr-mt"><b>마음 다루기</b>' + ul(o.mind) + '<b>이렇게 해 보세요</b>' + ul(o.act) + '</div></div>';
  }
  function mindCards(H, doms) {
    var v = plOf(H), X = root.MantraPsychLife; if (!v || !X) return null;
    var cs = [], why = [];
    doms.forEach(function (dk) { var d = X.DOM[dk[0]], s = d && d[dk[1]]; if (!s || !PL_NAME[dk[0]]) return;
      var ys = plYears(H, v, dk[0], dk[1]); if (!ys.length) return;
      cs.push(mindCard({ tone: dk[1] === 'good' ? 'good' : 'warn', badgeText: dk[1] === 'good' ? '설렘·부담' : '마음 조심', label: PL_NAME[dk[0]], key: s.stress.split(' — ')[0], emo: s.emo, mind: s.mind, act: s.act, years: ys }));
      why.push(PL_NAME[dk[0]] + ': ' + ys.map(function (q) { return q.y + (q.why && q.why.length ? '(' + q.why.join(', ') + ')' : ''); }).join(' / ')); });
    if (!cs.length) return null;
    return { html: cap('흔들리는 해, 마음 다루는 법') + grid(cs) + '<p class="lr-note">일이 꼭 생긴다는 뜻은 아니에요. 그 해에 마음이 먼저 지치지 않도록 미리 챙길 것을 적었어요.</p>', why: why };
  }
  // 앞으로 12년 가운데 흔들림이 두 영역 이상 겹치는 해(많아야 3개): 전체 인생 흐름 장
  function mindHeavy(H) {
    var v = plOf(H); if (!v) return null;
    var rs = v.years.map(function (r) { var bad = r.items.filter(function (it) { return it.kind === 'bad' && PL_NAME[it.dom]; }); return { y: r.y, bad: bad }; })
      .filter(function (r) { return r.y >= nowY(H) && r.bad.length >= 2 && keep(H, [{ y: r.y }], false).length; })
      .sort(function (a, b) { return b.bad.length - a.bad.length || a.y - b.y; }).slice(0, 3).sort(function (a, b) { return a.y - b.y; });
    if (!rs.length) return null;
    var cs = rs.map(function (r) { var ns = r.bad.map(function (it) { return PL_NAME[it.dom]; }).filter(function (q, i, a) { return a.indexOf(q) === i; });
      return card({ tone: ns.length >= 3 ? 'hot' : 'warn', badgeText: ns.length >= 3 ? '특히 조심' : '마음 조심', label: '마음이 바쁜 해', key: ns.join(' · ') + '이(가) 한꺼번에 흔들려요', years: [{ y: r.y }], tip: '큰 결정은 한 번에 하나씩. 잠·끼니·운동 같은 기본 일과를 먼저 지키고, 혼자 버티기 힘들면 일찍 도움을 청하세요.' }); });
    return { html: cap('솔직하게, 마음이 바쁜 해') + '<p class="lr-t">여러 일이 한 해에 몰리면 일보다 마음이 먼저 지쳐요. 미리 알면 하나씩 풀 수 있어요.</p>' + grid(cs), why: rs.map(function (r) { return r.y + ': ' + r.bad.map(function (it) { return it.labels.join('·') + (it.why.length ? '(' + it.why.join(', ') + ')' : ''); }).join(' / '); }) };
  }
  // 기존 블록(h) 뒤, 근거 접기 앞에 끼우고 근거는 한 접기로 합친다
  function withMind(h, m) {
    if (!m) return h; var note = '<p class="dp-note">' + esc('마음 다루기 해: ' + m.why.join(' · ')) + '</p>';
    if (!h) return m.html + basis(note);
    var k = h.lastIndexOf('<details class="reading-why-fold'); if (k < 0) return h + m.html + basis(note);
    var e = h.lastIndexOf('</details>'); return h.slice(0, k) + m.html + h.slice(k, e) + note + h.slice(e);
  }
  var MIND_AT = { 'lr:life': function (H) { return mindHeavy(H); },
    'lr:lconflict': function (H) { return mindCards(H, [['split', 'bad'], ['love', 'bad']]); },
    'lr:lmarry': function (H) { return mindCards(H, [['love', 'good'], ['split', 'good']]); },
    'lr:lkids': function (H) { return mindCards(H, [['kid', 'bad'], ['kid', 'good']]); },
    'lr:wpeople': function (H) { return mindCards(H, [['money', 'bad']]); },
    'lr:corg': function (H) { return mindCards(H, [['work', 'bad'], ['law', 'bad']]); },
    'lr:cmove': function (H) { return mindCards(H, [['move', 'bad'], ['work', 'good']]); } };

  // 운영 목차에 없는 장(10년 운 지도·해마다 운 지도)에 넣었던 세 블록은 보이는 장의 조각으로 옮긴다(2026-12-16).
  // reading-feature.js 가 SPEC 의 {custom:'lr:…'} 조각을 이 render 로 그린다: 전체 인생 흐름(timeline_self_20)·움직여야 될 때(timeline_self_24)·가족운(timeline_love_10).
  var FEAT = {
    'lr:life': [function () { return enabled(); }, function (H) { return lifeHtml(lvOf(H)); }, ''],
    'lr:good': [function () { return enabled2(); }, function (H) { return goodHtml(H, lvOf(H)); }, 'lr-s2'],
    'lr:family': [function () { return enabled3(); }, function (H) { return familyHtml(lvOf(H)); }, 'lr-s3'],
    'lr:lspouse': [function () { return enabled(); }, function (H) { return lSpouseHtml(H, mvOf(H)); }, ''],
    'lr:lmarry': [function () { return enabled(); }, function (H) { return lMarryHtml(H, mvOf(H)); }, ''],
    'lr:lconflict': [function () { return enabled4(); }, function (H) { return lConflictHtml(H, mvOf(H)); }, 'lr-s4'],
    'lr:lkids': [function () { return enabled(); }, function (H) { return lKidsHtml(H, mvOf(H)); }, ''],
    'lr:wchoice': [function () { return enabled2(); }, function (H) { return wChoiceHtml(H, shOf(H)); }, 'lr-s2'],
    'lr:wpeople': [function () { return enabled2(); }, function (H) { return wPeopleHtml(H, lvOf(H), shOf(H)); }, 'lr-s2'],
    'lr:corg': [function () { return enabled2(); }, function (H) { return cOrgHtml(H, shOf(H)); }, 'lr-s2'],
    'lr:cmove': [function () { return enabled2(); }, function (H) { return cMoveHtml(H, lvOf(H), mvOf(H)); }, 'lr-s2'],
    'lr:cbiz': [function () { return enabled2(); }, function (H) { return cBizHtml(H, lvOf(H), shOf(H)); }, 'lr-s2']
  };
  var FEAT_AT = { timeline_self_20: 'lr:life', timeline_self_24: 'lr:good', timeline_love_10: 'lr:family',
    timeline_love_07: 'lr:lspouse', timeline_love_08: 'lr:lmarry', timeline_love_09: 'lr:lconflict', timeline_love_11: 'lr:lkids',
    timeline_wealth_07: 'lr:wchoice', timeline_wealth_09: 'lr:wpeople', timeline_career_07: 'lr:corg', timeline_career_08: 'lr:cmove', timeline_career_09: 'lr:cbiz' };
  function featHas(k) { return !!FEAT[k]; }
  function featRender(part, H) {
    var x = FEAT[part && part.custom]; if (!x || !x[0]() || !H || !H.sd) return '';
    var h = ''; try { h = x[1](H) || ''; } catch (e) { h = ''; }
    try { if (MIND_AT[part.custom] && on(OFF5)) h = withMind(h, MIND_AT[part.custom](H)); } catch (e) { }
    if (!h) return '';
    css(); return '<section class="dp-embed dp lr-sec ' + x[2] + '"><!--lr--><div class="lr-sec lr-in lr-feat ' + x[2] + '">' + h + '</div><!--/lr--></section>';
  }
  function featWire(SPEC) { if (!SPEC) return; Object.keys(FEAT_AT).forEach(function (id) { var k = FEAT_AT[id], sp = SPEC[id] || (SPEC[id] = { title: '', parts: [] }); if (!sp.parts.some(function (p) { return p.custom === k; })) sp.parts = sp.parts.concat([{ custom: k }]); }); }
  R.LifeReading = { has: featHas, render: featRender, wire: featWire, FEAT_AT: FEAT_AT, VERSION: VERSION, enabled: enabled, enabled2: enabled2, enabled3: enabled3, enabled4: enabled4, OFF: OFF, OFF2: OFF2, OFF3: OFF3, OFF4: OFF4, OFF5: OFF5, heartHtml: heartHtml, affairHtml: affairHtml, bodyHtml: bodyHtml, familyHtml: familyHtml, moneyHtml: moneyHtml, workHtml: workHtml, goodHtml: goodHtml, spouseHtml: spouseHtml, childHtml: childHtml, lifeHtml: lifeHtml };
})(typeof window !== 'undefined' ? window : globalThis);
