/* 깊이 풀이(Deep) — 무빙툰 본문에 끼워 넣는 "새 챕터" 묶음. 만세력 엔진이 이미 주는 값(sd · careerProfile · compatDayPillars · seunRange …)을 읽어 화면 조각(HTML)만 만든다.
   계산은 바꾸지 않는다. 엔진이 주지 않는 부분(전생·배우자 인상·명소 등)은 일간·오행·십성·12운성·12신살에서 규칙으로 풀어 쓴 "해석 콘텐츠"다(상징적 이야기).
   사용: Deep.augment(rep, H) — rep(compose 결과) 의 챕터 사이에 새 챕터를 끼운다. H = { M, ch, sd, now, name, assets }.  assets = { 슬롯: 이미지주소 } (관리자에서 만든 이미지, 없으면 자리표시)
   섹션 정의는 이 파일(+deep-time.js)의 SECTIONS. 새 챕터 id 는 base 'deep_*' — 인생 지도 흐름(life-doc.js)이 real('deep_*') 로 순서를 정한다. */
(function (root) {
  var R = root.ReportV2 = root.ReportV2 || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var br = function (s) { return esc(s).replace(/\n/g, '<br>'); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var seq = 0, sid = function (p) { return 'dp_' + p + '_' + (++seq); };
  var EL_HJ = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' }, EL_COLOR = { 목: '#5E9E78', 화: '#D0634A', 토: '#BC9C62', 금: '#AEB9C6', 수: '#4A7AB5' };
  var STEMS = '갑을병정무기경신임계', STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];

  /* ── 화면 조각 도우미 ── */
  function scene(html, extra) { return Object.assign({ sceneId: sid('s'), sceneType: 'life', bg: 'black', html: html, layout: 'DATA' }, extra || {}); }
  function sec(cls, inner) { return '<section class="scene rv dp ' + (cls || '') + '" data-sc="' + sid('x') + '">' + inner + '</section>'; }
  function cap(t) { return '<div class="cap">' + esc(t) + '</div>'; }
  // 2026-12-05 명리 근거(용어·한자·계산 기준)는 본문에서 빼서 접어 둔다. 안은 plain-terms 화면 변환도 건너뛴다(details.reading-why-fold)
  function basis(inner) { return inner ? '<details class="reading-why-fold dp-basis"><summary>명리 근거 보기</summary>' + inner + '</details>' : ''; }
  function chip(t, cls) { return '<span class="dp-chip' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>'; }
  function bar(label, val, o) { // 가로 막대. val 0~100
    o = o || {}; var v = Math.round(clamp(val, 0, 100)); return '<div class="dp-bar' + (o.cls ? ' ' + o.cls : '') + '"><span class="dp-bl">' + esc(label) + '</span><span class="dp-bt"><i style="width:' + v + '%' + (o.color ? ';background:' + o.color : '') + '"></i></span><b>' + esc(o.text != null ? o.text : v) + '</b></div>';
  }
  var HJ_PH = { car: '車', spouse: '緣', past: '前', career: '業', place: '處', wealth: '器', style: '裝', children: '育' };
  // 이미지 슬롯: 관리자가 만든 이미지가 있으면 보여 주고, 없으면 같은 자리에 한자 자리표시
  // 같은 그림은 리포트에서 한 번만(2026-12-04): 한 장 안에서 두 번째부터, 다른 장이 먼저 보여 준 그림이면 그림 칸을 빼고 글만 둔다(fact-once.js 장 주인 기록)
  var FIG_CH = '', FIG_NOW = {};
  function figBegin(id) { FIG_CH = id || ''; FIG_NOW = {}; }
  function figEnd() { FIG_CH = ''; FIG_NOW = {}; }
  function figOnce(H, u) { if (!FIG_CH || !u) return true; if (FIG_NOW[u]) return false; var FO = R.FactOnce; if (FO && FO.own && H.sd && !FO.own(H.sd, 'img:' + u, FIG_CH)) return false; FIG_NOW[u] = 1; return true; }
  function fig(H, slot, kind, alt, cls) {
    var base = slot.replace(/^(past:[^:]+:[^:]+):[FM]$/, '$1'), u = H.assets && (H.assets[slot] || H.assets[base]), v = u && H.videos && (H.videos[slot] || (H.assets[slot] ? '' : H.videos[base])); // 영상은 이미지와 같은 슬롯에서 온 것만(전생 대체 슬롯 포함)
    if (u && !figOnce(H, u)) return '';
    if (u && v) return '<figure class="rd-fig dp-fig' + (cls ? ' ' + cls : '') + '" data-slot="' + esc(slot) + '"><video data-asv="1" src="' + esc(v) + '" poster="' + esc(u) + '" muted loop playsinline autoplay preload="metadata" aria-label="' + esc(alt || '') + '"></video></figure>';
    var _u = u;  // 전생은 성별 슬롯이 없으면 예전(성별 없는) 이미지를 대신 쓴다
    return '<figure class="rd-fig dp-fig' + (cls ? ' ' + cls : '') + (u ? '' : ' dp-ph') + '" data-slot="' + esc(slot) + '">' + (u ? '<img src="' + esc(u) + '" alt="' + esc(alt || '') + '" loading="lazy" decoding="async">' : '<span aria-hidden="true">' + (HJ_PH[kind] || '像') + '</span>') + '</figure>';
  }
  var who = function (H) { return H.name ? H.name + '님' : '당신'; };
  var nz = function (H) { return H.name ? H.name + '님은' : '당신은'; };
  function pct10(x) { return clamp(Math.round(50 + x * 1.1), 4, 98); } // 엔진 운 점수(−45~+45 안팎) → 0~100 막대
  function scoreOf(x) { var s = x && x.score; return s && typeof s === 'object' ? s.total : (typeof s === 'number' ? s : (x && x.ev && x.ev.fitScore) || 0); }
  var SEA = { opportunity: '기회운', expansion: '확장운', harvest: '수확운', accumulation: '축적운', transition: '전환운', defense: '방어운' };

  /* ── 나이 표현: 대운 10년 구간 → "20대 후반 ~ 30대 초반" ── */
  function ageWord(a) { if (a < 10) return '유년기'; if (a >= 100) return '100세 무렵'; /* 2026-12-05 '100대 중반' 같은 말 안 되는 표기 방지 */ var d = Math.floor(a / 10) * 10, r = a % 10; return d + '대 ' + (r <= 2 ? '초반' : r <= 6 ? '중반' : '후반'); }
  function ageSpan(a1, a2) { var x = ageWord(a1), y = ageWord(a2); return x === y ? x : x + ' ~ ' + y; }

  /* ── 운의 한 줄 제목: "OO를 하게 될 ○○의 시기" ── */
  var TG_DO = { 비견: '내 힘으로 서 보려고 애쓰는', 겁재: '경쟁할 일도 돈 나갈 일도 많아지는', 식신: '먹고사는 재주를 꽃피우고 표현하는', 상관: '기존 틀을 깨고 말과 재능을 터뜨리는', 편재: '큰돈과 기회, 사람이 한꺼번에 오가는', 정재: '돈과 살림을 차곡차곡 모으는',
    편관: '강한 압박과 책임을 정면으로 맞는', 정관: '직책과 평판을 얻어 가며 인정받는', 편인: '낯선 공부와 남다른 길을 파고드는', 정인: '배우고 도움받으며 실력을 채우는' };
  var SEA_MOOD = { opportunity: '기회가 열리는', expansion: '뻗어 나가는', harvest: '결실을 거두는', accumulation: '조용히 쌓아 두는', transition: '방향이 바뀌는', defense: '지키고 버텨야 하는' };
  function eventTitle(tg, season, volatile, who) { // who: '운' | '시기'
    var a = TG_DO[tg] || '새 흐름을 맞는', m = volatile ? '격동의' : (SEA_MOOD[season] || ''); return a + ' ' + (m ? m + ' ' : '') + (who || '시기');
  }

  /* ═════ 섹션 정의 ═════ */
  var SECTIONS = {}; // id → function(H) → { title, sub, scenes[] }

  // ───────── 사주 자동차 ─────────
  var CAR = {
    갑: ['곧게 뻗은 대형 SUV·픽업트럭', '목표가 정해지면 곧장 달리는 직진형이에요. 힘이 좋아 험한 길도 올라가요. 그런데 좁은 골목에서 꺾으라고 하면 그냥 밀고 들어가죠. 돌아가는 길이 있었다는 건 늘 지나고 나서 알아요.', '大'],
    을: ['경쾌한 소형 해치백', '막힌 길도 요령 있게 빠져나가는 유연한 차예요. 연비 좋고 어디든 주차해요. 대신 정면으로 붙을 일이 생기면 핸들부터 돌려요. 그렇게 돌아간 길이 쌓이면 손에 남는 건 "다음에"예요.', '小'],
    병: ['눈에 띄는 컨버터블 스포츠카', '가속이 빠르고 어디서나 시선을 끄는 차예요. 달릴 때 제일 빛나는데, 연료를 너무 빨리 태워요. 출발할 땐 주인공인데 도착할 땐 기름이 바닥인 일, 꽤 있었죠?', '陽'],
    정: ['감성 있는 클래식 쿠페', '밤길에 더 따뜻하게 빛나는 헤드라이트를 가진 차예요. 옆자리 사람을 편하게 태우는 건 이 차가 최고예요. 대신 큰 바람(바깥의 압박)이 불면 불빛이 흔들리고, 그 흔들림을 혼자 오래 붙잡고 있어요.', '燈'],
    무: ['묵직한 대형 SUV·화물 트럭', '무엇이든 싣고 묵직하게 가는 차예요. 한번 방향을 잡으면 안 흔들려요. 문제는 출발이에요. 남들이 벌써 두 번 갈아탈 때 아직 시동 거는 중이에요.', '重'],
    기: ['실용적인 승합 밴·왜건', '사람과 짐을 두루 싣고 오래 가는 살림꾼 차예요. 다들 이 차를 믿고 기대요. 그런데 정작 본인은 "난 그냥 밴이야" 하면서 자기 성능을 깎아서 말해요.', '容'],
    경: ['강철 프레임의 오프로더·군용 지프', '험한 길을 뚫고 나가는 단단한 차예요. 한번 정하면 그대로 밀어붙여요. 운전석은 신나는데 옆자리는 멀미 중이라는 걸, 내려서야 알아요.', '剛'],
    신: ['정교한 럭셔리 세단', '승차감과 마감이 섬세한 고급 차예요. 어디서나 품위가 나요. 대신 작은 흠집 하나에 하루 기분이 다 상하고, 거친 길은 아예 안 가려 해요.', '精'],
    임: ['항속거리가 긴 장거리 전기 GT', '흐름만 타면 어디까지든 멀리 가는 차예요. 큰길에선 이 차를 못 따라와요. 그런데 목적지를 안 찍으면 이리저리 흘러 다니며 배터리만 닳아요.', '流'],
    계: ['조용한 하이브리드 소형차', '소리 없이 스며들듯 달리고 연비가 좋은 차예요. 눈에 안 띄게 오래 가요. 그게 장점이자 함정이에요. 조용히 있는 사이 내 차선에 남이 먼저 들어와요.', '靜'],
  };
  // 태어난 날 글자의 그림(본문용). 한자·오행 이름은 근거 접기에만
  var STEM_IMG = { 갑: '하늘로 곧게 뻗는 큰 나무', 을: '바람에 휘어도 꺾이지 않는 풀과 덩굴', 병: '온 세상을 비추는 한낮의 해', 정: '어둠을 밝히는 촛불과 등불', 무: '묵직하게 버티는 큰 산', 기: '무엇이든 길러 내는 논밭의 흙', 경: '단단한 바위와 쇠', 신: '잘 다듬은 보석과 칼날', 임: '멀리 흘러가는 큰 강과 바다', 계: '조용히 스며드는 빗물과 이슬' };
  // 균형을 맞춰 주는 기운(용신)을 생활 문장으로: [어떤 힘, 생활에서 쓰는 예]
  var YONG_LIFE = { 목: ['새로 시작하는 즐거움', '새로운 것을 배우고, 계획을 세우고, 사람을 키우는 일'], 화: ['사람들 앞에서 인정받는 기쁨', '사람 앞에 나서서 말하고, 내 일을 알리고, 분위기를 띄우는 일'], 토: ['내 자리가 든든하다는 느낌', '매일 하는 일과 약속을 꾸준히 지키고, 사람 사이를 이어 주는 일'], 금: ['깔끔하게 정리된 일상', '쓸데없는 일을 끊고, 기준을 세우고, 마무리를 깔끔하게 하는 일'], 수: ['푹 쉬면서 생각하는 시간', '충분히 쉬고, 정보를 모으고, 생각을 정리하는 일'] };
  var BAND_LIFE = { 신강: '센 편이에요. 혼자서도 거뜬해요.', 신약: '여린 편이에요. 혼자보다 도움을 받을 때 더 잘 달려요.', 중화: '고른 편이에요. 한쪽으로 크게 쏠리지 않아요.' };
  var ROOT_LIFE = { '매우 강한 통근': '아주 좋아요', '강한 통근': '좋은 편이에요', '통근': '보통이에요', '약한 통근': '조금 약한 편이에요', '매우 약한 통근': '많이 약해요', '무근': '거의 없어서 작은 일에도 잘 흔들려요' }; // 문장 끝 마침표는 쓰는 곳에서;
  // 2026-12-06 비유는 하나씩 고정: 엔진=힘의 세기(나를 돕는 힘·강약), 연료=균형을 맞춰 주는 기운, 부품=다섯 기운 묶음.
  //   같은 편 기운 부품을 '엔진 출력'으로 부르면 바로 아래 '엔진(내 힘의 크기)'과 숫자가 달라 보여서 '운전대 쥔 손'으로, 돈 부품은 '연료통' 대신 '짐칸'으로
  var PARTS = [['비겁', '운전대 쥔 손', '내 생각대로 밀고 가는 힘', '고집과 경쟁심이 쉽게 과열돼요. 지기 싫어서 한 말이 제일 세게 나가요', '버티는 힘이 약해 오르막에서 먼저 지쳐요. 그러다 남의 속도에 끌려가요'],
    ['식상', '액셀·핸들', '말하고 만들고 움직이는 힘', '말과 행동이 생각보다 먼저 나가요. 과속·급핸들이 잦아요', '속에 할 말은 많은데 밖으로 안 나와서 혼자 답답해요'],
    ['재성', '트렁크·짐칸', '돈과 결과를 챙기는 힘', '욕심만큼 짐을 싣다가 연료를 다 써 버려요', '싣는 짐(수입·성과)이 적어서 "왜 나만 늘 빠듯하지" 소리가 나와요'],
    ['관성', '브레이크·안전장치', '약속을 지키고 나를 멈추는 힘', '브레이크가 너무 세서 늘 눌려 살아요. 아무도 안 시킨 책임까지 혼자 져요', '브레이크가 약해 제동이 늦어요. 규칙이나 조직은 일단 답답하고 봐요'],
    ['인성', '내비게이션·정비소', '배우고 길을 찾는 힘', '생각과 점검이 길어 출발이 늦어요. 준비만 하다 시즌이 끝나요', '길 안내와 정비가 약해 혼자 헤매다 지쳐요. 물어보면 5분인 걸 하루 걸려요']];
  SECTIONS.deep_car = function (H) {
    var sd = H.sd, st = sd.dayMaster.stem, car = CAR[st] || CAR.갑, g = sd.groups, strong = sd.strength.band, el = sd.dayMaster.el, yong = sd.usefulElements && sd.usefulElements.yong;
    var trim={비겁:'내 힘으로 달리는 사양',식상:'재주로 달리는 사양',재성:'짐을 넉넉히 싣는 사양',관성:'안전장치가 단단한 사양',인성:'내비게이션이 좋은 사양'}[sd.dominantGroup] || '고루 갖춘 사양',variant=car[0]+' · '+trim;
    // 2026-12-06 높음·보통·낮음 경계는 공용 기준(saju-data.js groupLevel — 화면 정수로 25%·12%) 하나로
    var GL = function (v) { var X = R.SajuData; if (X && X.groupLevel) return X.groupLevel(v); var n = Math.round(v || 0); return n >= 25 ? 'high' : n >= 12 ? 'mid' : 'low'; };
    var out = [], lv = function (v) { return { high: '높음', mid: '보통', low: '낮음' }[GL(v)]; };
    // 2026-12-05 본문은 생활 말, 일간·십성·강약·용신·운 이름은 장면마다 '명리 근거 보기' 접기 하나에
    out.push(scene(sec('dp-hero', cap('MY CAR · 내 사주를 자동차에 비유하면') + fig(H, 'car:' + st, 'car', car[0], '') + '<h3 class="dp-h">' + esc(nz(H) + ' ' + variant + '이에요') + '</h3><p class="lead">' + esc(car[1]) + '</p>' +
      '<p class="dp-note"><b>' + esc(STEM_IMG[st] || '') + '</b> 같은 사람이라, 차로 치면 이런 모습이에요. 차가 나빠서 힘든 게 아니에요. 이 차를 다른 차처럼 몰려고 해서 힘든 거예요.</p>' +
      basis('일간 <b>' + esc(st + '(' + (sd.dayMaster.hanja || '') + EL_HJ[el] + ')') + '</b> — 태어난 날의 천간을 나 자신으로 보고, 그 오행 성질을 차종에 빗댔어요.'))));
    out.push(scene(sec('',cap('차체와 구동')+'<div class="dp-grid2"><div class="dp-card"><h4>기본 구조</h4><p>'+esc(trim)+'</p><p>같은 차종이라도 어떤 부품이 크고 작은지, 어떤 조건에서 달리는지는 사람마다 달라요.</p></div><div class="dp-card"><h4>밀고 나가는 힘과 버티는 힘</h4><p>'+esc(BAND_LIFE[strong]?'밀고 나가는 힘은 '+BAND_LIFE[strong]:'밀고 나가는 힘: '+strong+'.')+'<br>'+esc(sd.roots&&ROOT_LIFE[sd.roots.level]?'버티는 힘은 '+ROOT_LIFE[sd.roots.level]+'.':'버티는 힘: '+(sd.roots?sd.roots.level:'자료가 부족해요')+'.')+'</p><p>앞의 힘이 세면 혼자서도 잘 가고, 뒤의 힘이 좋으면 힘든 날에도 잘 안 흔들려요. 체력·운전 실력·성공 가능성을 매기는 값은 아니에요.</p></div></div>'+
      basis(esc('일주 '+sd.dayPillar.ko+' · 일간 강약 '+strong+' · 통근 '+(sd.roots?sd.roots.level:'자료 없음'))+' — 힘의 세기(강약)와 뿌리(통근)는 서로 다른 기준이에요. 강약은 나를 돕는 기운의 양, 통근은 지지에 같은 기운의 뿌리가 있는지를 봐요.'))));
    var pb = PARTS.map(function (p) { var v = g[p[0]] || 0; return '<div class="dp-part"><div class="dp-ph1"><b>' + esc(p[1]) + '</b><small>' + esc(p[2]) + '</small></div>' + bar(lv(v), v * 2, { text: '', color: GL(v) === 'high' ? '#D9694F' : GL(v) === 'low' ? '#6B7A99' : '' }) + (GL(v) !== 'mid' ? '<p>' + esc(GL(v) === 'high' ? p[3] : p[4]) + '</p>' : '') + '</div>'; }).join('');   // 보통 항목엔 반복 면책 문장을 붙이지 않는다(2026-11-06)
    out.push(scene(sec('', cap('차량 사양 · 부품별 점검') + '<p class="dp-lead2">같은 차종이라도 부품 상태는 사람마다 달라요. 아래 막대가 길수록 그 부품이 <b>강하게</b> 달려 있다는 뜻이에요.</p><div class="dp-parts">' + pb + '</div>' +
      basis(esc(PARTS.map(function (p) { return p[1] + '=' + p[0] + ' ' + Math.round(g[p[0]] || 0) + '%'; }).join(' · ')) + ' — 십성 다섯 갈래의 비중이에요. 비겁은 나와 같은 기운, 식상은 내가 내보내는 기운, 재성은 내가 다루는 기운, 관성은 나를 다스리는 기운, 인성은 나를 돕는 기운이에요. 25% 이상이면 높음, 12% 미만이면 낮음으로 봐요.'))));
    var eng = strong === '신강' ? '혼자서도 쌩쌩 달리는 차예요. 힘이 모자란 적은 별로 없어요. 문제는 어디에 쓸지 안 정하고 일단 달린다는 거예요. 체력이나 성공 능력이 크다는 뜻은 아니에요.' : strong === '신약' ? '가진 연료보다 실어야 할 짐이 많은 차예요. 혼자 다 싣고 가려다 길 한가운데서 퍼지는 타입이에요. 도움받을 곳과 맡을 책임부터 나눠야 오래 달려요. 체력이나 의지가 약하다는 뜻은 아니에요.' : '힘도 짐도 딱 알맞은 차예요. 그래서 이 차는 차 탓을 할 수가 없어요. 얼마나 가느냐는 준비와 운전에 달렸어요.';
    var YL = yong && YONG_LIFE[yong];
    out.push(scene(sec('', cap('엔진 · 연료 · 정비') + '<div class="dp-grid2"><div class="dp-card"><h4>엔진 출력 (내 힘의 크기)</h4><p>' + esc(eng) + '</p></div><div class="dp-card"><h4>잘 맞는 연료</h4><p>' + (YL ? '이 차는 <b>' + esc(YL[0]) + '</b>이 있어야 잘 달려요. 행운의 색 옷을 사는 것보다 ' + esc(YL[1]) + '에 시간을 쓰는 게 훨씬 잘 들어요.' : '콕 집어 채우라고 할 만큼 모자란 게 없어요. 그래서 뭘 더하라고 권하지는 않을게요.') + '</p></div></div>' +
      '<div class="dp-pc"><div class="dp-pro"><h4>장점</h4><ul>' + carPros(H, car).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div class="dp-con"><h4>단점 · 정비 포인트</h4><ul>' + carCons(H, car).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
      basis(esc('일간 강약 ' + strong + ' · ' + (yong ? '용신 ' + yong + '(' + EL_HJ[yong] + ')' : '용신 미확정') + ' · 원국 충·형 ' + (sd.clashes || []).length + '개') + ' — 엔진은 일간의 강약, 연료는 균형을 맞춰 주는 오행(용신)을 빗댄 거예요.'))));
    var road = sd.currentDaewoon, se = sd.sewoon, mo = sd.monthlyLuck && sd.monthlyLuck[0], day=null;
    try{var date=new Date((H.now || Date.now())+9*3600e3);day=H.M.ilun(H.ch,date.getUTCFullYear(),date.getUTCMonth()+1)[date.getUTCDate()-1];}catch(e){}
    var mood = function (x, unit) { return SEA_MOOD[x.season] ? SEA_MOOD[x.season] + ' ' + unit : ''; }, jn = function () { return [].slice.call(arguments).filter(Boolean).join(' · '); };
    var rb = jn(road ? '대운 ' + road.ganzhi + (SEA[road.season] ? '(' + SEA[road.season] + ')' : '') : '', se ? '세운 ' + se.year + ' ' + se.ganzhi : '', mo ? '월운 ' + mo.ganzhi : '', day ? '일진 ' + H.M.gzNameK(day) : '');
    out.push(scene(sec('', cap('지금 달리는 도로 · 날씨') + '<div class="dp-road">' +
      (road ? '<div><small>도로 · 지금 10년</small><b>' + esc(mood(road, '10년') || '지금 10년') + '</b><span>' + esc(road.condition || '') + '</span></div>' : '') +
      (se ? '<div><small>날씨 · 올해</small><b>' + esc(se.year + '년') + '</b><span>' + esc(jn(mood(se, '해'), se.condition)) + '</span></div>' : '') +
      (mo ? '<div><small>교통 · 이번 달</small><b>' + esc(mood(mo, '달') || '이번 달') + '</b><span>' + esc(mo.condition || '') + '</span></div>' : '') + (day?'<div><small>노면 · 오늘</small><b>오늘</b><span>'+esc(H.M.flowLabel(day.ev))+' · 참고 점수</span></div>':'') + '</div><p class="dp-note">차는 타고난 나, 도로와 날씨는 그때그때 바뀌는 바깥 사정이에요. 그래도 운전대는 늘 내가 잡고 있어요. 시기별 이야기는 이어지는 "운의 흐름" 장에서 자세히 봐요.</p>' +
      basis((rb ? esc(rb) + ' — ' : '') + '교육용 비유 대응: 원국=차체, 일간=운전자, 오행·십성=부품, 통근·강약=구동 안정성, 대운=도로, 세운=날씨, 월운=교통 상황, 당일 세부 조건(일진)=노면. 실제 판단은 개인의 선택이며, 이 비유를 운세 계산 공식으로 사용하지 않습니다.'))));
    return { title: '내 사주를 자동차에 비유하면', sub: car[0], scenes: out };
  };
  // 2026-12-05 장점·단점 첫 줄이 맨 위 소개 문장을 그대로 되풀이해서, 차종별로 다른 각도의 한 줄을 둔다
  var CAR_PC = {
    갑: ['목표가 정해지면 끝까지 밀고 가요. 일이 클수록 이 힘이 진가를 내요.', '방향을 틀어야 할 때도 직진을 고집해요. 길을 놓쳤다고 인정하는 게 제일 늦어요.'],
    을: ['막힌 상황에서 돌아갈 길을 귀신같이 찾아내요.', '정면으로 붙어야 할 때 피하다가, 기회까지 같이 피해 가요.'],
    병: ['어디서나 눈에 띄어 사람과 기회가 알아서 따라와요.', '시작은 화려한데 마무리가 약해요. 벌여 놓고 반쯤 하다 만 일이 꼭 남아요.'],
    정: ['곁에 탄 사람을 따뜻하게 챙겨요. 같이 있으면 편하다는 말, 많이 들었을지도 몰라요.', '바깥 압박이 세지면 마음이 바로 흔들리고, 티 안 내고 혼자 앓아요.'],
    무: ['많은 짐과 책임을 싣고도 안 흔들려요. 이건 진짜 장점이에요.', '바뀌어야 할 때 출발이 늦어요. "이제 와서?"라는 말을 듣는 쪽이 늘 이쪽이에요.'],
    기: ['사람과 살림을 두루 챙기는 살림꾼이에요. 빠지면 바로 티가 나는 사람이에요.', '내 성능을 낮춰 봐서, 내 몫을 남에게 먼저 내줘요.'],
    경: ['험한 상황에서도 안 물러서고 길을 뚫어요.', '타협이 필요한 자리에서도 정면 돌파만 해요. 돌아가면 5분인 길도 뚫고 가요.'],
    신: ['마감이 섬세해서 완성도로는 잘 안 져요.', '남들은 보지도 못한 작은 흠 하나에 꽂혀 스스로를 몰아붙여요.'],
    임: ['큰 흐름을 타면 누구보다 멀리 가요.', '목적지가 없으면 흘러 다니며 힘만 써요. "그냥 하다 보니"로 몇 년이 가요.'],
    계: ['조용히 오래 달리며 꾸준함으로 이겨요.', '"알아서 알아주겠지" 하다가 내 몫의 기회를 놓쳐요.'] };
  function carPros(H, car) {
    var sd = H.sd, a = [], g = sd.groups; a.push((CAR_PC[sd.dayMaster.stem] || CAR_PC.갑)[0]);
    if (sd.strength.band === '신강') a.push('남 눈치 안 보고 판단하는 힘이 있어요. 목표 하나에 몰아 쓰면 진짜 멀리 가요.'); if (sd.strength.band === '신약') a.push('혼자보다 같이 달릴 때 훨씬 오래 가요. 그걸 안다는 것 자체가 실력이에요.');
    if (g.식상 >= 20) a.push('핸들링이 좋아요. 길이 없으면 아이디어로 길을 내요.'); if (g.관성 >= 20) a.push('브레이크가 잘 들어요. 맡긴 일은 사고 없이 끝까지 가져와요.'); if (g.인성 >= 20) a.push('내비게이션이 좋아서 길을 잃어도 금방 방향을 다시 잡아요.'); if (g.재성 >= 20) a.push('트렁크가 커서 남는 게 뭔지 계산이 빨라요. 빈손으로 돌아오는 일이 드물어요.'); if (g.비겁 >= 20) a.push('동승자(동료)가 있으면 힘이 확 붙어요. 혼자 갈 때보다 같이 갈 때 성적이 좋아요.');
    return a.slice(0, 4);
  }
  function carCons(H, car) {
    var sd = H.sd, a = [], g = sd.groups; a.push((CAR_PC[sd.dayMaster.stem] || CAR_PC.갑)[1]);
    if (g.관성 >= 30) a.push('쉬는 날에도 머릿속으로 브레이크를 밟고 있어요. 스트레스는 그렇게 조용히 쌓여요.'); if (g.비겁 >= 30) a.push('운전대를 너무 꽉 쥐어요(고집·경쟁심). 옆 차선이 끼어들면 일단 안 비켜 주죠.'); if (g.식상 >= 30) a.push('말이 브레이크보다 빨라요. 해 놓고 "아차" 하는 일이 잦아요.');
    if (g.재성 < 10) a.push('트렁크가 작아서 번 돈이 쌓이질 않아요. 들어온 날 바로 따로 빼 두지 않으면 남는 게 없어요.'); if (g.인성 < 10) a.push('내비게이션이 약한데 묻지도 않고 출발해요. 그래서 같은 길을 두 번 돌아요.');
    if ((sd.clashes || []).length >= 3) a.push('타고난 글자끼리 서로 흔드는 곳이 ' + sd.clashes.length + '곳이라, 차체가 늘 덜컹여요. 상황이 자주 바뀌고, 그때마다 마음도 같이 출렁여요.');
    // 신약일 때의 '도움·책임 나누기'는 바로 위 엔진 칸과 장점에서 이미 말해서 단점 목록에서는 뺀다(2026-12-05)
    return a.slice(0, 4);
  }

  // ───────── 솔직한 장단점 ─────────
  // 손님 화면(타임라인 「나의 타고난 강점과 약점」)에 그대로 나가는 블록이라 해요체·쉬운 말로 쓴다.
  // 예전에는 reading-flow.js 가 실려 있으면 ReadingFlow.card(sd, 2) 틀 문장('강점과 부담에서는…')으로 바꿔 그렸는데,
  // 장 이름을 끼운 같은 틀이 소제목마다 반복돼 사주별 장점·단점 짝으로 되돌렸다(2026-12-04).
  // 같은 번호의 장점과 단점은 한 성질의 두 얼굴이다.
  var STEM_PC = {
    갑: [['한번 마음먹으면 끝까지 밀고 가요. 이 추진력은 진짜예요', '굽혀야 할 때도 안 굽혀요. 그러다 부러지는 건 대개 이쪽이에요'], ['앞장서서 사람을 끌고 가는 책임감이 있어요', '자존심 때문에 "도와줘" 한마디가 제일 늦게 나와요']],
    을: [['어디 가도 금방 적응하고 사람을 섬세하게 챙겨요', '눈치를 너무 봐서 정작 속마음은 아무도 몰라요'], ['부드럽지만 끈질기게, 결국 원하는 데까지 가요', '"좀 더 생각해 볼게"가 입버릇이에요. 미루는 사이 남이 정해 버려요']],
    병: [['밝고 솔직해서 가만있어도 사람이 모여요', '기분이 오르내리고 성급해서 끝맺음이 약해요'], ['열정 하나로 분위기를 바꿔 놓아요', '관심이 끊기면 열정도 같이 꺼져요. 박수가 연료인 사람이에요']],
    정: [['따뜻하고 섬세하고, 한번 빠지면 집중력이 무서워요', '서운한 건 말 안 하고 속으로 오래 끌어안고 있어요'], ['한 사람, 한 가지 일에 마음을 깊게 쏟아요', '불안이나 질투가 불씨처럼 올라오면 혼자 끄느라 애먹어요']],
    무: [['듬직해서 주변이 믿고 기대요', '고집이 세서 한번 바뀌는 데 남들보다 한참 걸려요'], ['품이 넓어서 큰일을 맡겨도 버텨요', '속을 안 드러내서 "무슨 생각해?"를 제일 많이 듣는 사람이에요']],
    기: [['현실적이고 꼼꼼해서 사람과 일을 잘 돌봐요', '걱정이 많고, 자기를 늘 실제보다 낮춰 말해요'], ['실속 있게 차곡차곡 쌓아 가요', '남에게 맞춰 주다 보면 정작 내 몫은 맨 마지막이에요']],
    경: [['결단이 빠르고 의리가 있어서 옳지 않은 일 앞에서 안 물러서요', '말이 직설적이에요. 맞는 말인데 상처는 남아요'], ['정하면 바로 밀고 나가는 실행력이 있어요', '타협을 지는 거라고 느껴요. 그래서 이기고도 사람을 잃어요']],
    신: [['감각이 예리하고 완성도에 공을 들여요', '흠이 먼저 보여서, 칭찬하려던 말도 지적으로 나가요'], ['자기 기준과 품위가 분명해요', '인정 못 받으면 상처받고, 그 상처를 날로 세워 돌려줘요']],
    임: [['생각이 깊고 품이 넓어요', '속을 알기 어렵고, 계획 없이 흘러가다 정신 차리면 몇 달이 지나 있어요'], ['큰 흐름을 읽고 자유롭게 움직여요', '감정이 한꺼번에 넘치거나, 책임질 순간에 슬쩍 빠지고 싶어져요']],
    계: [['영리하고 눈치가 빨라요', '머릿속에서만 열 번 해 보고, 실제로는 한 번도 안 해요'], ['조용히 스며들어 관계를 지켜요', '드러나기 싫어서 손 들 타이밍을 매번 놓쳐요']],
  };
  // [가장 많을 때 장점·단점], [가장 적을 때 장점·단점]
  var GRP_PC = {
    비겁: [['내 기준이 분명하고 혼자서도 버티는 힘이 있어요', '고집과 경쟁심이 세고, 사람 챙기다 돈이 새요'], ['남과 잘 어울리고 협력이 자연스러워요', '내 몫을 챙기는 게 서툴러서 남 좋은 일만 하기 쉬워요']],
    식상: [['말솜씨와 손재주가 좋아 아이디어가 계속 나와요', '말이 앞서거나 산만해져서 윗사람 눈 밖에 나기 쉬워요'], ['말을 아끼고 신중해요', '표현을 안 하니 재능이 있어도 아무도 몰라요']],
    재성: [['돈과 성과를 보는 현실 감각이 있어요', '욕심에 불이 붙으면 판단이 돈과 사람 쪽으로 확 기울어요'], ['욕심이 적고 담백해요', '돈 관리가 약하고, 눈앞의 기회도 "괜찮아" 하고 보내요']],
    관성: [['책임감이 강하고 약속과 평판을 중요하게 여겨요', '남의 눈치와 압박을 혼자 다 짊어지고 살아요'], ['규칙에 얽매이지 않고 자유로워요', '조직이나 윗사람 비위 맞추는 일이 제일 고역이에요']],
    인성: [['배우고 생각하는 힘이 있고 도와주는 어른이 따라요', '생각이 길어 실행이 늦고, 누가 대신 정해 주길 은근히 바라요'], ['행동이 빠른 실전형이에요', '준비 없이 뛰어들어서 안 겪어도 될 시행착오까지 겪어요']],
  };
  var GRP_EASY = { 비겁: '자립심', 식상: '표현력', 재성: '돈 감각', 관성: '책임감', 인성: '생각하는 힘' };
  var STEM_HJ = { 갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸' };
  function prosConsPairs(sd) {
    var st = sd.dayMaster.stem, g = sd.groups || {}, order = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }), pairs = [];
    var stemWhy = STEM_IMG[st] ? STEM_IMG[st] + ' 같은 타고난 기질' : '타고난 기질';
    (STEM_PC[st] || STEM_PC.갑).forEach(function (x) { pairs.push({ pro: x[0], con: x[1], why: stemWhy }); });
    var hi = order[0], lo = order[order.length - 1];
    if (GRP_PC[hi]) pairs.push({ pro: GRP_PC[hi][0][0], con: GRP_PC[hi][0][1], why: GRP_EASY[hi] + '이 제일 강한 편' });
    if (lo && lo !== hi && GRP_PC[lo]) pairs.push({ pro: GRP_PC[lo][1][0], con: GRP_PC[lo][1][1], why: GRP_EASY[lo] + '이 제일 약한 편' });
    var band = sd.strength && sd.strength.band;
    if (band === '신강') pairs.push({ pro: '주변이 흔들려도 자기 기준을 끝까지 지켜요', con: '내 판단을 믿다가 꼭 들어야 할 조언까지 흘려들어요', why: '밀고 나가는 힘이 센 편' });
    if (band === '신약') pairs.push({ pro: '도움을 주고받으며 부담을 나누는 데 익숙해요', con: '도움 없이 책임만 늘리면 금방 바닥나요', why: '도움이 있어야 힘이 나는 편' });
    var cl = (sd.clashes || []).length, cm = (sd.combinations || []).length;
    if (cl >= 2) pairs.push({ pro: '변화가 와도 금방 몸을 돌려 다시 움직여요', con: '마음이 자주 흔들리고 계획이 자꾸 바뀌어요. 주변은 그 변경 공지에 지쳐요', why: '서로 흔드는 글자 ' + cl + '쌍' });
    else if (cm) pairs.push({ pro: '사람과 손잡는 실마리가 많아 협력이 잘 붙어요', con: '정에 끌려, 거절해야 할 부탁까지 "응" 해 버려요', why: '서로 끌어당기는 글자 ' + cm + '쌍' });
    return pairs.slice(0, 6);
  }
  function prosBasis(sd) { // 근거 접기 안(용어 그대로)
    var st = sd.dayMaster.stem, g = sd.groups || {}, order = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }), hi = order[0], lo = order[order.length - 1];
    return esc(['일간 ' + st + (STEM_HJ[st] ? '(' + STEM_HJ[st] + ')' : ''), hi ? '십성 가장 많음 ' + hi + ' ' + Math.round(g[hi]) + '%' : '', lo && lo !== hi ? '가장 적음 ' + lo + ' ' + Math.round(g[lo]) + '%' : '', sd.strength && sd.strength.band ? '강약 ' + sd.strength.band : '', '원국 충 ' + (sd.clashes || []).length + '쌍 · 합 ' + (sd.combinations || []).length + '쌍'].filter(Boolean).join(' · ')) + ' — 같은 번호의 장점과 단점은 한 성질의 두 얼굴로 짝지었어요.';
  }
  SECTIONS.deep_proscons = function (H) {
    var sd = H.sd, pairs = prosConsPairs(sd);
    var item = function (t, why) { return '<li><span>' + esc(t) + '</span><em>근거 · ' + esc(why) + '</em></li>'; };
    var out = [scene(sec('dp-proscons', cap('장점과 단점 짝 맞춰 보기') + '<p class="lead">장점만 골라 듣고 싶겠지만, 같은 번호끼리는 한 사람의 앞모습과 뒷모습이에요. 장점을 쓰는 순간 단점도 같이 따라 나와요.</p>' +
      '<div class="dp-pc"><div class="dp-pro"><h4>장점</h4><ol>' + pairs.map(function (p) { return item(p.pro, p.why); }).join('') + '</ol></div><div class="dp-con"><h4>단점</h4><ol>' + pairs.map(function (p) { return item(p.con, p.why); }).join('') + '</ol></div></div>' + basis(prosBasis(sd))))];
    var band = sd.strength && sd.strength.band;
    var line = band === '신강' ? '힘은 충분해요. 남은 건 그 힘을 하나에 몰아주는 거예요. 고르기만 하면 무서운 사람이에요.' : band === '신약' ? '재능은 있어요. 모자란 건 같이 들어 줄 사람이에요. 혼자 다 들려다 쓰러지는 버릇만 끊으면 돼요.' : '균형이 좋은 게 오히려 함정이에요. 뭐든 적당히 되니까 하나에 다 걸어 본 적이 없죠.';
    out.push(scene(sec('dp-proscons-line', cap('한 줄 총평') + '<p class="lead rd-hl">' + esc(line) + '</p>')));
    return { title: '솔직한 장단점', sub: '좋은 점과 아픈 점을 같은 무게로', scenes: out };
  };

  // ───────── 12운성 · 12신살 ─────────
  // 2026-12-05 본문은 쉬운 이름·해요체, 12운성·12신살·기둥 이름과 간지 한자는 '명리 근거 보기' 접기에만
  var UNSEONG = { 장생: ['태어나 자라나는 시작의 기운', '새 일을 겁 없이 시작하고, 앞으로 더 클 사람이에요', '시작은 잘하는데 끝까지 끌고 가는 힘이 모자라요. 첫 장만 쓴 노트가 많죠'], 목욕: ['씻고 단장하는, 감성과 매력이 열리는 기운', '매력적이고 변화와 새 경험에 열려 있어요', '들뜨기 쉽고, 연애·유혹·감정 기복에 잘 휩쓸려요'],
    관대: ['어른 옷을 입고 세상에 나서는 자신감의 기운', '당당하고 사람들 사이에서 인정받으려는 힘이 커요', '앞서 나가다 체면에 발목 잡혀요. "모른다"는 말을 못 해서요'], 건록: ['스스로 서서 제 손으로 벌어먹는 자립의 기운', '독립심이 강하고 실력으로 자리를 잡아요', '혼자 해결하려다 외로워지고, 고집이 굳어요'],
    제왕: ['꼭대기에 오른 가장 왕성한 기운', '앞에서 이끄는 카리스마가 있어 어딜 가나 중심에 서요', '내 말이 다 맞다고 여기기 쉬워요. 독선이 커지는 걸 본인만 몰라요'], 쇠: ['꼭대기를 지나 서서히 내려놓는 기운', '경험이 깊고 차분하며 욕심을 덜 부려요', '의욕이 식으면 "됐어, 이 정도면" 하고 한발 빼는 습관이 생겨요'],
    병: ['기운이 약해져 예민해진 상태', '섬세하고 남의 아픔을 잘 느껴요', '체력과 의욕이 쉽게 꺾이고, 일어나지도 않은 일을 미리 걱정해요'], 사: ['움직임이 멈추고 정리되는 기운', '한 가지에 깊이 파고들어 정리하는 힘이 있어요', '제자리에 머물며 변화를 피하다 기분까지 가라앉아요'],
    묘: ['거두어 저장하고 숨는 기운', '잘 모으고 잘 지켜요. 남모르게 실력도 쌓아요', '속을 안 드러내다 보니 스스로 갇힌 것처럼 답답해해요'], 절: ['끊어졌다가 새로 시작되는 기운', '미련 없이 끊고 새로 시작하는 용기가 있어요', '관계나 일이 끊기는 경험이 되풀이돼요. 너무 빨리 끊는 것도 한몫해요'],
    태: ['새 생명이 깃드는 가능성의 기운', '상상력이 풍부하고, 아직 안 보여 준 재능이 많아요', '생각을 현실로 옮기는 게 더뎌요. 머릿속 계획은 이미 다 끝났는데 말이죠'], 양: ['보살핌 속에 자라나는 준비의 기운', '배우고 준비하며 도움을 받는 복이 있어요', '때가 안 된 일에 조급해하고, 누가 챙겨 주길 바라는 마음이 커요'] };
  var UN_NAME = { 장생: '새싹이 트는 때', 목욕: '단장하고 꾸미는 때', 관대: '세상에 나서는 때', 건록: '스스로 서는 때', 제왕: '가장 왕성한 때', 쇠: '힘을 내려놓는 때', 병: '예민해지는 때', 사: '멈추고 정리하는 때', 묘: '거두어 저장하는 때', 절: '끊고 새로 시작하는 때', 태: '가능성이 깃드는 때', 양: '보살핌 속에 자라는 때' };
  // 태어난 날(나 자신·가까운 관계) 자리의 단계가 생활에서 드러나는 모습 — 위 카드의 장점·숙제와 다른 말로(2026-12-05)
  var STAGE_DAY = { 장생: '나 자신과 가까운 관계에서 늘 새로 시작하는 힘이 살아 있어요. 대신 처음 마음이 오래 못 가요. 이어 갈 장치 하나만 있어도 달라져요.',
    목욕: '가까운 관계에서 감정과 매력이 먼저 튀어나오는 사람이에요. 들뜬 날 내린 결정이 제일 후회가 커요. 그날은 한 박자 쉬어 가세요.',
    관대: '인정받고 싶은 마음이 커서 가까운 사람 앞에서도 센 척해요. 체면 말고 속마음을 먼저 꺼내면 관계가 한결 편해져요.',
    건록: '가까운 관계에서도 "내가 알아서 할게"가 먼저 나와요. 기대는 것도 실력이라, 연습이 필요해요.',
    제왕: '내 안의 힘이 가장 센 자리라 가까운 관계에서도 주도권을 쥐어요. 내 속도가 기본값이 되면 상대는 조용히 지쳐요.',
    쇠: '가까운 관계에서 차분하고 노련한 면이 먼저 보여요. 관계가 식는 건 대개 "다 해 봤어" 하는 순간부터예요. 작은 목표를 계속 만드세요.',
    병: '가까운 사람 마음을 섬세하게 살피는 사람이에요. 남 기분은 다 챙기면서 내 피로는 맨 뒤로 미뤄요. 지치면 쉬는 게 먼저예요.',
    사: '한 가지를 깊이 파고들어 정리하는 힘이 가까운 관계에도 배어 있어요. 익숙한 방식만 고집하면 관계도 고여요. 작은 것부터 바꿔 보세요.',
    묘: '속을 다 안 드러내고 안으로 쌓아 두는 사람이에요. 그래서 상대는 다 괜찮은 줄 알아요. 조금씩 꺼내 보여야 관계가 살아요.',
    절: '끊고 새로 시작하는 결단이 가까운 관계에서도 드러나요. 문제는 끊는 속도가 너무 빠르다는 거예요. 끊기 전에 한 번만 더 말해 보세요.',
    태: '아직 펼치지 않은 가능성을 품은 사람이에요. 생각만 하고 안 한 일이 쌓이면 그게 그대로 후회가 돼요. 작게라도 현실로 옮기세요.',
    양: '가까운 사람의 보살핌이 큰 힘이 되는 사람이에요. 받는 데만 익숙해지면 상대가 지쳐요. 받은 만큼 챙겨야 관계가 단단해져요.' };
  // [기둥 이름(근거용), 그 자리가 맡는 삶의 영역, 시기, 쉬운 자리 이름]
  var PILLAR = { year: ['년주', '조상·어린 시절·바깥에서 보이는 첫인상', '초년', '태어난 해'], month: ['월주', '부모·청년기·직업과 사회 환경', '청장년', '태어난 달'], day: ['일주', '나 자신과 배우자 자리', '중년', '태어난 날'], hour: ['시주', '자녀·말년·꿈과 결과, 두 번째 일', '말년', '태어난 시간'] };
  var SINSAL = { 겁살: ['빼앗기고 급변하는 기운', '위기에 강하고 승부사 기질이 있어요', '판이 갑자기 뒤집히는 일에 약해요. 잃어도 되는 선을 미리 정해 두세요'], 재살: ['다툼과 수난의 기운', '쉽게 물러서지 않는 기개가 있어요', '한번 붙으면 끝을 보려 해서 다툼이 커져요. 법적 다툼이나 갑작스러운 갈등은 피하는 쪽이 이기는 거예요'], 천살: ['하늘이 정한, 어쩔 수 없는 일의 기운', '뜻밖의 도움을 받고 영적인 감수성이 있어요', '내 뜻대로 안 되는 일을 붙잡고 씨름하느라 힘을 다 써요'],
    지살: ['이동하고 시작하는 기운', '여기저기 잘 다니고 새로 시작할 때 겁이 없어요', '자리를 잡기도 전에 또 옮기고 싶어져요'], 연살: ['매력과 이성 인연의 기운', '매력이 있어 사람과 이성에게 호감을 얻어요', '이성 문제·뒷말·유혹에 휘말리기 쉬워요'], 월살: ['막히고 메말라지는 기운', '묵묵히 버티는 인내가 있어요', '일이 막히면 의욕이 바닥까지 떨어지는 시기가 와요'],
    망신살: ['체면이 구겨지는 기운', '솔직하고 꾸밈이 없으며 허물이 없어요', '한마디 실수가 오래 따라다녀요. 말과 SNS를 조심하세요'], 장성살: ['장수처럼 앞장서는 기운', '사람들 앞에 서서 책임지는 리더형이에요', '남을 휘어잡으려다 사람과 부딪혀요'], 반안살: ['말안장에 올라앉는 안정과 승진의 기운', '안정된 자리와 명예를 얻기 좋아요', '편한 자리에 앉으면 도전을 계속 미뤄요'],
    역마살: ['끊임없이 움직이는 이동의 기운', '출장이나 해외처럼 움직일 때 기회를 만나요', '한곳에 오래 못 있고 마음이 늘 바빠요'], 육해살: ['소모되고 피로해지는 기운', '마음 씀씀이가 깊고 헌신적인 면이 있어요', '남 챙기느라 정작 내가 지쳐요. 잔병과 관계 피로를 조심하세요'], 화개살: ['예술·종교·고독의 기운', '감수성이 깊고 생각이 남달라요', '혼자 있고 싶어 하면서 외로움도 타요'] };
  var SIN_NAME = { 겁살: '위기에 강한 승부사 기운', 재살: '맞서 싸우는 기운', 천살: '하늘에 맡기는 기운', 지살: '길을 떠나는 기운', 연살: '사람을 끄는 매력 기운', 월살: '메마른 길을 견디는 기운', 망신살: '꾸밈없이 드러나는 기운', 장성살: '앞장서는 장수 기운', 반안살: '자리를 얻는 기운', 역마살: '멀리 움직이는 기운', 육해살: '남을 돌보다 지치기 쉬운 기운', 화개살: '혼자 깊이 파고드는 기운' };
  var STAR_NAME = { 천을귀인: '위기에 돕는 사람', 천복귀인: '먹고살 복', 복성귀인: '평탄한 길의 복', 월덕귀인: '어려움을 풀어 주는 복', 현침살: '날카로운 말솜씨', 탕화살: '불·급한 성질 조심', 조객살: '슬픈 일 조심', 낙정관살: '함정 조심', 홍염살: '강하게 끌리는 매력', 도화살: '사람을 끄는 매력', 백호살: '급한 사고 조심', 괴강살: '센 기질', 원진살: '묘하게 어긋나는 관계', 화개살: '혼자 깊이 파고드는 별', 백호대살: '급한 사고 조심', 금여록: '든든한 짝 복', 문창귀인: '글과 공부 복', 암록: '숨은 도움 복', 고신살: '혼자 서는 별', 천주귀인: '먹을 복', 천문성: '깊은 직관', 상문살: '슬픈 소식 조심', 태극귀인: '큰 뜻을 이루는 복', 효신살: '어머니와의 관계 조심', 공망: '비어 있는 자리', 급각살: '다리·관절 조심', 천관귀인: '자리와 직함 복', 학당귀인: '배움 복', 천덕귀인: '하늘이 돕는 덕', 과숙살: '홀로 지내는 별', 음양차착살: '어긋나는 인연', 고란살: '외로운 난초', 천의성: '사람을 돌보는 손', 십악대패일: '씀씀이 조심', 양인살: '칼날 같은 결단', 삼기귀인: '남다른 재주 복', 천라지망: '그물에 걸린 듯한 답답함', 금신살: '날카로운 쇠 기운' };
  SECTIONS.deep_stages = function (H) {
    var sd = H.sd, out = [], ts = sd.twelveStages || {}, s12 = sd.sinsal12 || {}, KS = ['year', 'month', 'day', 'hour'];
    out.push(scene(sec('', cap('기운의 리듬 · 내 에너지의 단계') + '<p class="lead">사람도 싹이 트고, 활짝 피었다가, 쉬어 가는 <b>열두 단계의 리듬</b>이 있어요. 태어난 해·달·날·시간마다 내가 어떤 모습인지 보여 줘요.</p>' +
      basis('12운성(장생·목욕·관대·건록·제왕·쇠·병·사·묘·절·태·양) — 일간이 네 기둥의 지지에서 어느 단계에 놓이는지로 그 자리의 성질을 읽어요.'))));
    var ks = KS.filter(function (k) { return ts[k] && UNSEONG[ts[k]]; });
    // 2026-12-05 두 자리가 같은 단계면 장점·숙제 두 줄을 되풀이하지 않고 '앞 자리와 같은 단계'로 잇는다
    var usSeen = {}, cards = ks.map(function (k) { var n = ts[k], u = UNSEONG[n], P = PILLAR[k], prev = usSeen[n]; if (!prev) usSeen[n] = P[3];
      return '<div class="dp-card dp-us"><div class="dp-us1"><b>' + esc(P[3]) + '</b><span>' + esc(P[2]) + '</span></div><div class="dp-us2">' + esc(UN_NAME[n] || n) + '</div><small>' + esc(P[1]) + '</small><p><em>' + esc(u[0]) + '</em></p>' + (prev ? '<p class="dp-pl">' + esc(prev + ' 자리와 같은 단계예요. 그만큼 위에서 본 모습이 더 자주 나와요.') + '</p>' : '<p class="dp-pl">＋ ' + esc(u[1]) + '</p><p class="dp-mi">－ ' + esc(u[2]) + '</p>') + '</div>'; });
    out.push(scene(sec('', '<div class="dp-grid2">' + cards.join('') + '</div>' + basis(esc(ks.map(function (k) { var pil = sd.pillars[k] || {}; return PILLAR[k][0] + ' ' + (pil.ko || '') + (pil.hanja ? '(' + pil.hanja + ')' : '') + ' · ' + ts[k]; }).join(' / '))))));
    // 태어난 날 요약: 바로 위 카드의 장점·숙제 문장을 다시 쓰지 않고, '나 자신과 가까운 관계'에서 어떻게 드러나는지로 풀어 쓴다(2026-12-05)
    var dn = ts.day && UNSEONG[ts.day]; if (dn) out.push(scene(sec('', cap('태어난 날의 기운 · ' + (UN_NAME[ts.day] || ts.day)) + '<p class="lead">' + esc(nz(H) + ' 태어난 날의 기운이 "' + (UN_NAME[ts.day] || ts.day) + '"에 있어요. ' + (STAGE_DAY[ts.day] || dn[1] + '.')) + '</p>' + basis(esc('일지 12운성 ' + ts.day)))));
    out.push(scene(sec('', cap('타고난 별명 · 사주에 붙은 성격표') + '<p class="lead">사주에는 <b>열두 가지 별명</b> 중 몇 개가 붙어요. 이름이 무섭게 들려도 "나쁜 운명"이라는 뜻은 아니에요. 이런 모습이 자주 나온다는 별명이에요.</p>' +
      basis('12신살(겁살·재살·천살·지살·연살·월살·망신살·장성살·반안살·역마살·육해살·화개살) — 년지(태어난 해의 띠)의 삼합을 기준으로 네 자리의 지지에 붙여요.'))));
    // 같은 별명이 두 자리에 붙으면 두 번째는 설명을 되풀이하지 않고 '한 번 더 붙어 더 또렷하다'로 잇는다(2026-12-05)
    var seen = {}, sk = KS.filter(function (k) { return s12[k] && SINSAL[s12[k]]; }), rows = sk.map(function (k) { var n = s12[k], x = SINSAL[n], P = PILLAR[k], nm = SIN_NAME[n] || n, prev = seen[n]; if (!prev) seen[n] = P[3];
      return '<div class="dp-sin"><div class="dp-sin1"><b>' + esc(nm) + '</b><small>' + esc(P[3] + ' 자리 · ' + P[1]) + '</small></div><p>' + esc(prev ? P[3] + ' 자리에도 ' + prev + ' 자리와 같은 별명이 한 번 더 붙어 있어요. 그만큼 이런 모습이 생활에서 더 자주 나와요.' : nz(H) + ' ' + P[3] + ' 자리에 ' + nm + '을 타고났으니, ' + x[1] + '. 다만 ' + x[2] + '.') + '</p></div>'; });
    out.push(scene(sec('', rows.join('') + basis(esc(sk.map(function (k) { var n = s12[k]; return PILLAR[k][0] + ' ' + (n === '연살' ? '연살(도화살)' : n); }).join(' / '))))));
    var sp = (sd.specialStars || []).filter(function (x) { return x.name !== '건록' && !seen[x.name] && !(x.name === '도화살' && seen.연살); }).slice(0, 6);   // 위 별명(화개살 등)과 같은 별은 다시 싣지 않는다
    if (sp.length) out.push(scene(sec('', cap('그 밖에 붙은 별들') + '<div class="dp-stars">' + sp.map(function (x) { return '<div class="dp-star ' + (x.good ? 'g' : 'n') + '"><b>' + esc(STAR_NAME[x.name] || (x.good ? '도움이 되는 별' : '조심할 별')) + '</b><small>' + esc((PILLAR[x.pillar] || [])[3] || '') + '</small><span>' + esc(STAR_TXT[x.name] || (x.good ? '도움이 되는 별로 읽어요.' : '조심해서 다루면 되는 별로 읽어요.')) + '</span></div>'; }).join('') + '</div>' +
      basis(esc(sp.map(function (x) { return ((PILLAR[x.pillar] || [])[0] || '') + ' ' + x.name; }).join(' / '))))));
    return { title: '내 기운의 리듬과 타고난 별명', sub: '열두 단계의 리듬과 네 자리의 성격표', scenes: out };
  };
  var STAR_TXT = { 천을귀인: '위기 때 누군가 손을 내밀어 주는 일이 잦아요. 이건 진짜 복이에요.', 천복귀인: '먹고사는 일이 크게 흔들리지 않게 받쳐 주는 복이에요.', 복성귀인: '복이 따라서 길을 평탄하게 도와줘요.', 월덕귀인: '꼬인 일을 풀어 주는 덕이 따라요.', 현침살: '말과 손끝이 날카로워요. 맞는 말도 칼처럼 들리면 진 거예요.', 탕화살: '불과 급한 성질을 조심하라는 별이에요.', 조객살: '슬픔과 이별, 우울감을 조심하라는 별이에요.', 낙정관살: '뒷말과 함정을 조심하라는 별이에요.', 홍염살: '사람을 강하게 끌어당기는 매력이 있어요.', 도화살: '사람과 이성을 끄는 매력이 있어요.', 백호살: '급한 사고와 다툼을 조심하라는 별이에요.', 괴강살: '기질이 세고 극단으로 가기 쉬워요. 중간이 없다는 말, 들어 봤을 수 있어요.', 원진살: '서로 묘하게 어긋나고 미워하기 쉬운 관계를 조심하라는 별이에요.',
    화개살: '예술·공부·종교처럼 혼자 깊이 파고드는 일에 마음이 가요.', 백호대살: '급한 사고와 다툼을 조심하라는 별이에요.', 금여록: '곁에 좋은 사람과 편안한 살림이 따르기 쉬운 복이에요.', 문창귀인: '글 쓰고 공부하는 머리가 좋아 배움에서 빛나요.', 암록: '드러나지 않게 도와주는 손길과 뜻밖의 살림 복이 있어요.', 고신살: '혼자 지내는 시간이 길어지기 쉬워요. 편해서 혼자인지, 서운해서 혼자인지는 구분해야 해요.', 천주귀인: '먹을 것과 살림이 넉넉히 따르는 복이에요.', 천문성: '보이지 않는 것을 읽는 직관과 영적인 감수성이 있어요.', 상문살: '슬픈 소식과 상갓집 일 뒤에 기운이 처지지 않게 조심하라는 별이에요.', 태극귀인: '한 분야를 끝까지 파고들어 큰 뜻을 이루는 복이 있어요.', 효신살: '어머니나 윗사람과의 관계에서 마음 쓸 일이 생기기 쉬워요.', 공망: '그 자리의 일은 애쓴 만큼 안 채워지고 허전해요. 거기에 전부를 걸지 마세요.', 급각살: '다리와 관절, 넘어지는 일을 조심하라는 별이에요.', 천관귀인: '자리와 직함을 얻는 복이 있어요.', 학당귀인: '배우는 머리가 좋고 공부로 길이 열려요.', 천덕귀인: '어려울 때 하늘이 돕듯 일이 풀리는 덕이 있어요.', 과숙살: '짝과 떨어져 지내는 시간이 생기거나 외로움을 타기 쉬워요.', 음양차착살: '가까운 인연과 마음이 엇갈리기 쉬워 대화가 더 필요해요.', 고란살: '홀로 고고하게 지내다 외로워져요. 먼저 연락한다고 지는 게 아니에요.', 천의성: '아픈 사람을 돌보고 고치는 일과 인연이 있어요.', 십악대패일: '돈이 크게 새거나 일이 한꺼번에 틀어지기 쉬운 별이에요. 큰돈 드는 결정은 하루 묵혀서 하세요.', 양인살: '결단이 칼날처럼 세서, 다툼과 다치는 일을 조심해야 해요.', 삼기귀인: '남다른 재주와 뛰어난 머리가 있어요.', 천라지망: '일이 그물에 걸린 듯 묶이고 답답해지기 쉬워요.', 금신살: '기질이 날카롭고 강해 다툼을 조심해야 해요.' };

  // 풀이 이미지가 영상인 경우(video[data-asv]): 화면에 보일 때만 재생하고 벗어나면 멈춘다(여러 개가 동시에 돌지 않게)
  (function () {
    if (typeof document === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { var p = v.play && v.play(); if (p && p.catch) p.catch(function () { }); } else if (v.pause) v.pause(); }); }, { threshold: 0.25 });
    function scan() { [].forEach.call(document.querySelectorAll('video[data-asv]:not([data-asw])'), function (v) { v.setAttribute('data-asw', '1'); io.observe(v); }); }
    if (typeof MutationObserver !== 'undefined') new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
    scan();
  })();

  R.Deep = R.Deep || {};
  Object.assign(R.Deep, { SECTIONS: SECTIONS, basis: basis, esc: esc, br: br, clamp: clamp, scene: scene, sec: sec, cap: cap, chip: chip, bar: bar, fig: fig, figBegin: figBegin, figEnd: figEnd, chapter: function () { return FIG_CH; }, who: who, nz: nz, pct10: pct10, scoreOf: scoreOf, ageSpan: ageSpan, ageWord: ageWord, eventTitle: eventTitle, SEA: SEA, EL_HJ: EL_HJ, EL_COLOR: EL_COLOR, STEMS: STEMS, STEM_EL: STEM_EL, sid: sid, TG_DO: TG_DO, SEA_MOOD: SEA_MOOD, UN_NAME: UN_NAME });
})(typeof window !== 'undefined' ? window : globalThis);
