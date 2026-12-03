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
  function ageWord(a) { if (a < 10) return '유년기'; var d = Math.floor(a / 10) * 10, r = a % 10; return d + '대 ' + (r <= 2 ? '초반' : r <= 6 ? '중반' : '후반'); }
  function ageSpan(a1, a2) { var x = ageWord(a1), y = ageWord(a2); return x === y ? x : x + ' ~ ' + y; }

  /* ── 운의 한 줄 제목: "OO를 하게 될 ○○의 시기" ── */
  var TG_DO = { 비견: '동료와 나란히 서며 독립을 시험하는', 겁재: '경쟁과 지출 속에서 승부욕을 쓰게 되는', 식신: '먹고사는 재주를 꽃피우고 표현하는', 상관: '기존 틀을 깨고 말과 재능을 터뜨리는', 편재: '큰돈과 기회, 사람을 크게 움직이는', 정재: '수입과 생활 기반을 차곡차곡 다지는',
    편관: '강한 압박과 책임을 정면으로 맞는', 정관: '직책과 평판을 얻어 가며 인정받는', 편인: '낯선 공부와 남다른 길을 파고드는', 정인: '배움·자격·윗사람의 도움으로 내실을 쌓는' };
  var SEA_MOOD = { opportunity: '기회가 열리는', expansion: '뻗어 나가는', harvest: '결실을 거두는', accumulation: '조용히 쌓아 두는', transition: '방향이 바뀌는', defense: '지키고 버텨야 하는' };
  function eventTitle(tg, season, volatile, who) { // who: '운' | '시기'
    var a = TG_DO[tg] || '새 흐름을 맞는', m = volatile ? '격동의' : (SEA_MOOD[season] || ''); return a + ' ' + (m ? m + ' ' : '') + (who || '시기');
  }

  /* ═════ 섹션 정의 ═════ */
  var SECTIONS = {}; // id → function(H) → { title, sub, scenes[] }

  // ───────── 사주 자동차 ─────────
  var CAR = {
    갑: ['곧게 뻗은 대형 SUV·픽업트럭', '목표가 정해지면 곧장 달리는 직진형. 차체가 크고 힘이 좋아 험한 길도 올라가지만, 좁은 골목에서 방향을 꺾는 건 서툽니다.', '大'],
    을: ['경쾌한 소형 해치백', '좁은 골목과 막힌 길도 요령 있게 빠져나가는 유연한 차. 연비가 좋고 어디든 주차하지만, 정면 충돌에는 약해 큰 힘 앞에서는 돌아갑니다.', '小'],
    병: ['눈에 띄는 컨버터블 스포츠카', '가속이 빠르고 어디서나 시선을 끄는 차. 달릴 때 가장 빛나지만 연료를 빨리 태우고, 과속하기 쉽습니다.', '陽'],
    정: ['감성 있는 클래식 쿠페', '밤길에 더 따뜻하게 빛나는 헤드라이트를 가진 차. 가까운 사람을 편안하게 태우지만, 큰 바람(외부 압박)에는 불빛이 흔들립니다.', '燈'],
    무: ['묵직한 대형 SUV·화물 트럭', '무엇이든 싣고 안정적으로 가는 힘 좋은 차. 한번 방향을 잡으면 흔들리지 않지만, 출발과 방향 전환이 느립니다.', '重'],
    기: ['실용적인 승합 밴·왜건', '사람과 짐을 두루 싣고 오래 가는 살림꾼 같은 차. 믿음직하지만 화려한 성능은 아니라 스스로를 낮춰 보기 쉽습니다.', '容'],
    경: ['강철 프레임의 오프로더·군용 지프', '험로를 돌파하는 단단한 차. 한번 결정하면 밀어붙이는 힘이 있지만, 승차감이 거칠어 함께 타는 사람이 피곤할 수 있습니다.', '剛'],
    신: ['정교한 럭셔리 세단', '승차감과 마감이 섬세한 고급 차. 어디서나 품위가 있지만, 작은 흠집에도 예민하고 거친 도로를 싫어합니다.', '精'],
    임: ['항속거리가 긴 장거리 전기 GT', '흐름만 타면 어디까지든 멀리 가는 차. 큰 길에서 가장 강하지만, 방향이 정해지지 않으면 이리저리 흘러가 연료만 씁니다.', '流'],
    계: ['조용한 하이브리드 소형차', '소리 없이 스며들듯 달리고 연비가 좋은 차. 눈에 띄지 않게 오래 가지만, 존재감이 약해 놓치는 기회가 생깁니다.', '靜'],
  };
  var PARTS = [['비겁', '엔진 출력', '내가 가진 힘·주관·버티는 힘', '내 고집과 경쟁심이 과열되기 쉽습니다', '힘이 약해 큰 오르막에서 쉽게 지치고 남의 속도에 끌려갑니다'],
    ['식상', '액셀·핸들', '표현·재주·움직임, 차를 몰고 나가는 감각', '말과 행동이 앞서 과속·급핸들이 잦습니다', '표현이 서툴러 속도를 못 내고 마음만 답답합니다'],
    ['재성', '트렁크·연료통', '돈·성과·현실 감각, 실어 나르는 것', '욕심이 많아 짐을 너무 싣고 연료를 쏟기 쉽습니다', '싣는 짐(수입·성과)이 적어 늘 빠듯하게 느낍니다'],
    ['관성', '브레이크·안전장치', '책임·규칙·통제, 나를 멈추게 하는 힘', '브레이크가 너무 세서 늘 눌려 있고 스트레스가 쌓입니다', '브레이크가 약해 제동이 늦고 규칙·조직이 답답합니다'],
    ['인성', '내비게이션·정비소', '배움·보호·방향, 길을 알려 주고 고쳐 주는 것', '생각과 점검이 길어 출발이 늦어집니다', '길 안내와 정비가 약해 혼자 헤매다 지칩니다']];
  SECTIONS.deep_car = function (H) {
    var sd = H.sd, st = sd.dayMaster.stem, car = CAR[st] || CAR.갑, g = sd.groups, strong = sd.strength.band, el = sd.dayMaster.el, yong = sd.usefulElements && sd.usefulElements.yong;
    var trim={비겁:'독립 운용 사양',식상:'표현·제작 사양',재성:'자원 운용 사양',관성:'기준·책임 사양',인성:'학습·점검 사양'}[sd.dominantGroup] || '복합 사양',variant=car[0]+' · '+trim;
    var out = [], lv = function (v) { return v >= 25 ? '높음' : v >= 12 ? '보통' : '낮음'; };
    out.push(scene(sec('dp-hero', cap('MY CAR · 내 사주를 자동차에 비유하면') + fig(H, 'car:' + st, 'car', car[0], '') + '<h3 class="dp-h">' + esc(nz(H) + ' ' + variant + '입니다') + '</h3><p class="lead">' + esc(car[1]) + '</p>' +
      '<p class="dp-note">타고난 일간 <b>' + esc(st + '(' + (sd.dayMaster.hanja || '') + EL_HJ[el] + ')') + '</b>의 성질을 자동차로 옮긴 비유입니다. 좋고 나쁨이 아니라 "어떤 차인지"를 알면 운전이 쉬워집니다.</p>')));
    out.push(scene(sec('',cap('차체와 구동 · 서로 다른 계산 근거')+'<div class="dp-grid2"><div class="dp-card"><h4>기본 구조</h4><p>'+esc(sd.dayPillar.ko+'일주 · '+trim)+'</p><p>같은 차종도 부품 비중과 운용 조건이 다릅니다.</p></div><div class="dp-card"><h4>힘의 세기와 뿌리</h4><p>'+esc('힘의 세기(강약): '+({신강:'센 편(신강)',신약:'여린 편(신약)',중화:'고른 편(중화)'}[strong]||strong)+' / 타고난 뿌리(통근): '+(sd.roots?sd.roots.level:'자료 없음'))+'</p><p>힘의 세기(강약)와 뿌리(통근)는 서로 다른 기준이에요. 체력·운전 실력·성공 가능성을 매기는 값이 아니에요.</p></div></div>')));
    var pb = PARTS.map(function (p) { var v = g[p[0]] || 0; return '<div class="dp-part"><div class="dp-ph1"><b>' + esc(p[1]) + '</b><small>' + esc(p[0] + ' · ' + p[2]) + '</small></div>' + bar(lv(v), v * 2, { text: Math.round(v) + '%', color: v >= 25 ? '#D9694F' : v < 12 ? '#6B7A99' : '' }) + (v >= 25 || v < 12 ? '<p>' + esc(v >= 25 ? p[3] : p[4]) + '</p>' : '') + '</div>'; }).join('');   // 보통 항목엔 반복 면책 문장을 붙이지 않는다(2026-11-06)
    out.push(scene(sec('', cap('차량 사양 · 부품별 점검') + '<p class="dp-lead2">같은 차종이라도 부품 상태는 사람마다 다릅니다. 아래 막대가 길수록 그 부품이 <b>강하게</b> 달려 있다는 뜻입니다.</p><div class="dp-parts">' + pb + '</div>')));
    var eng = strong === '신강' ? '나(일간)를 돕는 기운이 많은 구조예요. 운전으로 치면 내 힘을 어디에 쓸지 정하는 게 중요하고, 체력이나 성공 능력이 크다는 뜻은 아니에요.' : strong === '신약' ? '나(일간)를 돕는 기운보다 밖으로 쓰거나 감당할 기운이 많은 구조예요. 도움받을 곳과 맡을 책임을 먼저 나눠 보고, 체력이나 의지가 약하다는 뜻은 아니에요.' : '나(일간)를 돕는 힘과 밖으로 쓰는 힘이 크게 쏠리지 않은 구조예요. 실제로 감당할 일의 양은 상황과 준비에 따라 달라져요.';
    out.push(scene(sec('', cap('엔진 · 연료 · 정비') + '<div class="dp-grid2"><div class="dp-card"><h4>엔진 (일간의 힘)</h4><p>' + esc(eng) + '</p></div><div class="dp-card"><h4>잘 맞는 연료</h4><p>' + (yong ? '이 차는 <b>' + esc(yong + '(' + EL_HJ[yong] + ')') + '</b> 기운을 균형의 보완 방향으로 읽습니다. 색이나 물건을 더하는 것보다, 그 기운이 맡는 역할을 생활에서 어떻게 쓸지 살피는 비유입니다.' : '용신을 특정할 근거가 부족하므로, 한 기운을 더하거나 줄이는 처방은 하지 않습니다.') + '</p></div></div>' +
      '<div class="dp-pc"><div class="dp-pro"><h4>장점</h4><ul>' + carPros(H, car).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div class="dp-con"><h4>단점 · 정비 포인트</h4><ul>' + carCons(H, car).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>')));
    var road = sd.currentDaewoon, se = sd.sewoon, mo = sd.monthlyLuck && sd.monthlyLuck[0], day=null;
    try{var date=new Date((H.now || Date.now())+9*3600e3);day=H.M.ilun(H.ch,date.getUTCFullYear(),date.getUTCMonth()+1)[date.getUTCDate()-1];}catch(e){}
    out.push(scene(sec('', cap('지금 달리는 도로 · 날씨') + '<div class="dp-road">' +
      (road ? '<div><small>도로(대운)</small><b>' + esc(road.ganzhi) + ' 대운</b><span>' + esc(SEA[road.season] || '') + ' · ' + esc(road.condition || '') + '</span></div>' : '') +
      (se ? '<div><small>날씨(세운)</small><b>' + esc(se.year + ' ' + se.ganzhi) + '</b><span>' + esc(SEA[se.season] || '') + ' · ' + esc(se.condition || '') + '</span></div>' : '') +
      (mo ? '<div><small>교통 상황(월운)</small><b>이번 달 ' + esc(mo.ganzhi) + '</b><span>' + esc(SEA[mo.season] || '') + ' · ' + esc(mo.condition || '') + '</span></div>' : '') + (day?'<div><small>당일 세부 조건(일진)</small><b>'+esc(H.M.gzNameK(day))+'</b><span>'+esc(H.M.flowLabel(day.ev))+' · 참고 점수</span></div>':'') + '</div><p class="dp-note">원국은 차의 기본 구조, 일간은 운전의 중심, 오행·십성은 부품, 통근·강약은 구동 안정성에 대한 교육용 비유입니다. 도로(대운), 날씨(세운), 교통 상황(월운)은 별도의 시기 조건입니다. 실제 판단과 행동은 운전자인 개인의 선택이며, 이 비유를 운세 계산 공식으로 사용하지 않습니다. 이어지는 "운의 흐름" 챕터에서 시기별로 자세히 봅니다.</p>')));
    return { title: '내 사주를 자동차에 비유하면', sub: car[0], scenes: out };
  };
  function carPros(H, car) {
    var sd = H.sd, a = [], g = sd.groups; a.push(car[1].split('. ')[0].replace(/[.]$/, '') + '.');
    if (sd.strength.band === '신강') a.push('스스로 판단하는 힘을 목표와 역할이 분명한 일에 집중할 수 있습니다.'); if (sd.strength.band === '신약') a.push('필요한 지원을 확보하고 책임을 나누는 전략을 살필 수 있습니다.');
    if (g.식상 >= 20) a.push('핸들링이 좋아 아이디어와 표현으로 길을 만듭니다.'); if (g.관성 >= 20) a.push('브레이크와 안전장치가 잘 갖춰져 책임감 있게 운전합니다.'); if (g.인성 >= 20) a.push('내비게이션이 좋아 길을 잃어도 방향을 잘 찾습니다.'); if (g.재성 >= 20) a.push('트렁크가 커서 성과와 현실적인 이득을 챙기는 데 능합니다.'); if (g.비겁 >= 20) a.push('동승자(동료)와 함께 갈 때 힘이 배가됩니다.');
    return a.slice(0, 4);
  }
  function carCons(H, car) {
    var sd = H.sd, a = [], g = sd.groups, rest = car[1].split('. ').slice(1).join('. ');
    if (rest) a.push(rest.replace(/[.]$/, '') + '.');
    if (g.관성 >= 30) a.push('브레이크가 지나치게 세서 늘 눌려 있는 느낌, 스트레스가 쌓이기 쉽습니다.'); if (g.비겁 >= 30) a.push('엔진 과열(고집·경쟁심) 때문에 주변과 부딪히기 쉽습니다.'); if (g.식상 >= 30) a.push('말과 행동이 앞서 실수를 만들 수 있습니다.');
    if (g.재성 < 10) a.push('트렁크가 작아 돈과 성과를 쌓아 두기 어렵습니다. 관리 습관이 필요합니다.'); if (g.인성 < 10) a.push('내비게이션이 약해 혼자 결정하다 길을 헤맬 수 있습니다.');
    if ((sd.clashes || []).length >= 3) a.push('원국 안의 충·형(' + sd.clashes.length + '개)이 차체를 덜컹이게 해, 변화와 마음 흔들림이 잦습니다.');
    if (sd.strength.band === '신약') a.push('감당할 역할과 확보한 지원을 함께 점검하며, 책임이 한쪽으로 몰리지 않게 해야 합니다.');
    return a.slice(0, 4);
  }

  // ───────── 솔직한 장단점 ─────────
  // 손님 화면(타임라인 「나의 타고난 강점과 약점」)에 그대로 나가는 블록이라 해요체·쉬운 말로 쓴다.
  // 예전에는 reading-flow.js 가 실려 있으면 ReadingFlow.card(sd, 2) 틀 문장('강점과 부담에서는…')으로 바꿔 그렸는데,
  // 장 이름을 끼운 같은 틀이 소제목마다 반복돼 사주별 장점·단점 짝으로 되돌렸다(2026-12-04).
  // 같은 번호의 장점과 단점은 한 성질의 두 얼굴이다.
  var STEM_PC = {
    갑: [['한번 마음먹으면 끝까지 밀고 가는 추진력이 있어요', '고집이 세서 굽혀야 할 때 안 굽히다 부러지기 쉬워요'], ['앞장서서 사람을 이끄는 책임감이 있어요', '자존심 때문에 도와 달라는 말이 늦어요']],
    을: [['어떤 자리에서도 금방 적응하고 사람을 섬세하게 챙겨요', '눈치를 많이 봐서 속마음을 잘 숨겨요'], ['부드럽게, 하지만 끈질기게 목표에 다가가요', '결정을 미루다 우유부단해 보일 때가 있어요']],
    병: [['밝고 솔직해서 곁에 사람이 모여요', '기분이 오르내리고 성급해서 마무리가 약해요'], ['열정으로 분위기를 바꿔 놓아요', '관심을 못 받으면 금방 시들해져요']],
    정: [['따뜻하고 섬세하고, 한번 빠지면 집중력이 대단해요', '속으로 오래 끌어안고 예민하게 반응해요'], ['한 사람, 한 가지 일에 깊이 마음을 쏟아요', '불안이나 질투가 불씨처럼 흔들릴 때가 있어요']],
    무: [['듬직해서 주변이 믿고 기대요', '고집이 세고 바뀌는 데 시간이 걸려요'], ['품이 넓어서 큰일을 맡겨도 버텨요', '속을 잘 안 드러내서 답답하다는 말을 들어요']],
    기: [['현실적이고 꼼꼼해서 사람과 일을 잘 돌봐요', '걱정이 많고 자기를 낮춰 봐요'], ['실속 있게 차곡차곡 쌓아 가요', '남에게 맞추다 정작 내 몫을 놓쳐요']],
    경: [['결단이 빠르고 의리가 있어서 옳지 않은 일 앞에서 물러서지 않아요', '말이 직설적이라 뜻하지 않게 상처를 줘요'], ['정하면 바로 밀고 나가는 실행력이 있어요', '타협을 지는 것처럼 느껴서 융통성이 부족해 보여요']],
    신: [['감각이 예리하고 완성도에 공을 들여요', '흠이 먼저 보여서 말이 비판적으로 들리기 쉬워요'], ['자기 기준과 품위가 분명해요', '인정받지 못하면 쉽게 상처받고 날을 세워요']],
    임: [['생각이 깊고 품이 넓어요', '속을 알기 어렵고 계획 없이 흘러가기 쉬워요'], ['큰 흐름을 읽고 자유롭게 움직여요', '감정이 한꺼번에 넘치거나 책임을 피하고 싶어질 때가 있어요']],
    계: [['영리하고 눈치가 빨라요', '생각과 걱정이 많아 움직이는 게 늦어요'], ['조용히 스며들어 관계를 지켜요', '드러나기 싫어하다 기회를 놓치기 쉬워요']],
  };
  // [가장 많을 때 장점·단점], [가장 적을 때 장점·단점]
  var GRP_PC = {
    비겁: [['내 기준이 분명하고 혼자서도 버티는 힘이 있어요', '고집과 경쟁심이 세고, 사람 때문에 돈이 새기 쉬워요'], ['남과 잘 어울리고 협력이 자연스러워요', '내 몫을 챙기는 게 서툴러 남에게 휘둘리기 쉬워요']],
    식상: [['말솜씨와 손재주가 좋아 아이디어가 계속 나와요', '말이 앞서거나 산만해져 윗사람과 부딪히기 쉬워요'], ['말을 아끼고 신중해요', '표현이 서툴러 재능이 있어도 잘 안 드러나요']],
    재성: [['돈과 성과를 보는 현실 감각이 있어요', '욕심이 커지면 돈과 사람에 마음이 쉽게 쏠려요'], ['욕심이 적고 담백해요', '돈 관리와 눈앞의 기회 잡기가 약한 편이에요']],
    관성: [['책임감이 강하고 약속과 평판을 중요하게 여겨요', '눈치와 압박을 혼자 안고 살기 쉬워요'], ['규칙에 얽매이지 않고 자유로워요', '조직이나 윗사람에게 맞추는 데 힘이 많이 들어요']],
    인성: [['배우고 생각하는 힘이 있고 도와주는 어른이 따라요', '생각이 길어 실행이 늦고 기대고 싶은 마음이 생기기 쉬워요'], ['행동이 빠른 실전형이에요', '준비와 뒷받침이 약해 시행착오를 많이 겪어요']],
  };
  var GRP_EASY = { 비겁: '내 방식·주도성', 식상: '표현·실행', 재성: '돈·결과', 관성: '약속·책임', 인성: '배움·준비' };
  var STEM_HJ = { 갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸' };
  function prosConsPairs(sd) {
    var st = sd.dayMaster.stem, g = sd.groups || {}, order = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }), pairs = [];
    var stemWhy = '나를 뜻하는 글자 ' + st + (STEM_HJ[st] ? '(' + STEM_HJ[st] + ')' : '');
    (STEM_PC[st] || STEM_PC.갑).forEach(function (x) { pairs.push({ pro: x[0], con: x[1], why: stemWhy }); });
    var hi = order[0], lo = order[order.length - 1];
    if (GRP_PC[hi]) pairs.push({ pro: GRP_PC[hi][0][0], con: GRP_PC[hi][0][1], why: GRP_EASY[hi] + ' 기운 ' + Math.round(g[hi]) + '% · 가장 많음' });
    if (lo && lo !== hi && GRP_PC[lo]) pairs.push({ pro: GRP_PC[lo][1][0], con: GRP_PC[lo][1][1], why: GRP_EASY[lo] + ' 기운 ' + Math.round(g[lo]) + '% · 가장 적음' });
    var band = sd.strength && sd.strength.band;
    if (band === '신강') pairs.push({ pro: '내 편 기운이 많아 흔들려도 자기 기준을 끝까지 지켜요', con: '내 판단을 고집하다 필요한 조언을 놓칠 수 있어요', why: '나를 돕는 힘이 큰 사주' });
    if (band === '신약') pairs.push({ pro: '도움을 주고받으며 부담을 나누는 데 익숙해요', con: '도움 없이 책임만 늘리면 금방 지쳐요', why: '나를 돕는 힘이 작은 사주' });
    var cl = (sd.clashes || []).length, cm = (sd.combinations || []).length;
    if (cl >= 2) pairs.push({ pro: '변화가 와도 금방 몸을 돌려 다시 움직여요', con: '마음이 자주 흔들리고 계획이 바뀌는 일이 잦아요', why: '서로 부딪히는 글자 ' + cl + '쌍' });
    else if (cm) pairs.push({ pro: '사람과 손잡는 실마리가 많아 협력이 잘 붙어요', con: '정에 끌려 거절해야 할 부탁도 받아 주기 쉬워요', why: '서로 끌어당기는 글자 ' + cm + '쌍' });
    return pairs.slice(0, 6);
  }
  SECTIONS.deep_proscons = function (H) {
    var sd = H.sd, pairs = prosConsPairs(sd);
    var item = function (t, why) { return '<li><span>' + esc(t) + '</span><em>근거 · ' + esc(why) + '</em></li>'; };
    var out = [scene(sec('dp-proscons', cap('장점과 단점 짝 맞춰 보기') + '<p class="lead">같은 성질이 상황에 따라 장점도 되고 단점도 돼요. 같은 번호끼리 한 성질의 두 얼굴이에요.</p>' +
      '<div class="dp-pc"><div class="dp-pro"><h4>장점</h4><ol>' + pairs.map(function (p) { return item(p.pro, p.why); }).join('') + '</ol></div><div class="dp-con"><h4>단점</h4><ol>' + pairs.map(function (p) { return item(p.con, p.why); }).join('') + '</ol></div></div>'))];
    var band = sd.strength && sd.strength.band;
    var line = band === '신강' ? '힘은 충분해요. 숙제는 그 힘을 어디에 쓸지 고르는 거예요.' : band === '신약' ? '재능은 있어요. 숙제는 지치지 않게 버틸 구조를 만드는 거예요.' : '균형은 좋아요. 숙제는 한 가지에 힘을 모으는 용기예요.';
    out.push(scene(sec('dp-proscons-line', cap('한 줄 총평') + '<p class="lead rd-hl">' + esc(line) + '</p>')));
    return { title: '솔직한 장단점', sub: '좋은 점과 아픈 점을 같은 무게로', scenes: out };
  };

  // ───────── 12운성 · 12신살 ─────────
  var UNSEONG = { 장생: ['태어나 자라나는 시작의 기운', '새 일을 시작하는 힘과 성장 가능성이 큽니다', '시작만 하고 끌고 가는 힘이 모자랄 수 있습니다'], 목욕: ['씻고 단장하는, 감성과 매력이 열리는 기운', '매력적이고 변화·새 경험에 열려 있습니다', '들뜨기 쉽고 이성·유혹·감정 기복에 흔들립니다'],
    관대: ['관을 쓰고 사회로 나서는 자신감의 기운', '당당하고 사회성이 좋아 인정받으려는 힘이 큽니다', '과시하고 앞서가다 체면에 집착할 수 있습니다'], 건록: ['스스로 서서 벌어먹는 자립의 기운', '독립심이 강하고 실력으로 자리를 잡습니다', '혼자 해결하려다 고독해지고 융통성이 줄어듭니다'],
    제왕: ['정점에 오른 가장 왕성한 기운', '주도력과 카리스마가 강해 한 분야의 중심이 됩니다', '기울기 시작하는 지점이라 독선과 고집이 커질 수 있습니다'], 쇠: ['정점을 지나 서서히 내려놓는 기운', '경험이 깊고 차분하며 욕심을 덜 부립니다', '의욕이 식거나 한발 물러서는 습관이 생길 수 있습니다'],
    병: ['기운이 약해져 예민해진 상태', '섬세하고 남의 아픔을 잘 느낍니다', '체력·의욕이 쉽게 꺾이고 걱정이 많습니다'], 사: ['움직임이 멈추고 정리되는 기운', '집중과 정리, 한 가지에 깊이 파고드는 힘이 있습니다', '정체감과 변화 거부, 우울해지기 쉽습니다'],
    묘: ['거두어 저장하고 숨는 기운', '모으고 지키는 힘, 비밀과 내공을 쌓습니다', '속을 드러내지 않고 갇힌 듯 답답해합니다'], 절: ['끊어졌다가 새로 시작되는 기운', '미련 없이 끊고 새로 시작하는 용기가 있습니다', '관계·일이 끊기는 경험이 반복되고 불안정합니다'],
    태: ['새 생명이 깃드는 가능성의 기운', '아직 드러나지 않은 가능성과 상상력이 큽니다', '구체화가 더디고 의존적일 수 있습니다'], 양: ['보살핌 속에 자라나는 준비의 기운', '배우고 준비하며 도움을 받는 복이 있습니다', '아직 때가 안 된 일에 조급해하고 보호받으려는 마음이 큽니다'] };
  var PILLAR = { year: ['년주', '조상·어린 시절·바깥에서 보이는 첫인상', '초년'], month: ['월주', '부모·청년기·직업과 사회 환경', '청장년'], day: ['일주', '나 자신과 배우자 자리', '중년'], hour: ['시주', '자녀·말년·꿈과 결과', '말년'] };
  var SINSAL = { 겁살: ['빼앗기고 급변하는 기운', '위기에 강하고 승부사 기질이 있습니다', '갑작스러운 손실·빼앗김에 대비가 필요합니다'], 재살: ['다툼과 수난의 기운', '맞서 싸우는 기개가 있습니다', '송사·다툼·사고성 갈등을 조심하세요'], 천살: ['하늘이 정한 불가항력의 기운', '운명적인 도움과 영적 감수성이 있습니다', '내 뜻대로 안 되는 일을 만나기 쉽습니다'],
    지살: ['이동하고 시작하는 기운', '활동 범위가 넓고 새 시작에 용감합니다', '자리를 잡지 못하고 옮겨 다닐 수 있습니다'], 연살: ['도화 — 매력과 이성 인연의 기운', '매력이 있어 사람과 이성에게 호감을 얻습니다', '이성 문제·구설·유혹에 휘말리기 쉽습니다'], 월살: ['막히고 메말라지는 기운', '묵묵히 버티는 인내가 있습니다', '일이 막히고 의욕이 고갈되는 시기가 있습니다'],
    망신살: ['체면이 구겨지는 기운', '솔직하고 꾸밈이 없으며 허물이 없습니다', '말실수·구설·창피한 일을 조심하세요'], 장성살: ['장수와 같은 리더십의 기운', '권위와 책임을 맡는 리더형입니다', '지배적이 되어 사람과 부딪힐 수 있습니다'], 반안살: ['안장에 올라앉는 안정과 승진의 기운', '안정된 자리와 명예를 얻기 좋습니다', '안주하며 도전을 미루기 쉽습니다'],
    역마살: ['끊임없이 움직이는 이동의 기운', '이동·출장·해외·변화 속에서 기회를 만납니다', '정착이 어렵고 마음이 늘 바쁩니다'], 육해살: ['소모되고 피로해지는 기운', '남을 돌보는 헌신적인 면이 있습니다', '잔병·관계 피로·에너지 누수를 조심하세요'], 화개살: ['예술·종교·고독의 기운', '예술성과 정신세계, 깊은 사색이 있습니다', '혼자 있고 싶어 하고 외로움을 탈 수 있습니다'] };
  SECTIONS.deep_stages = function (H) {
    var sd = H.sd, out = [], ts = sd.twelveStages || {}, s12 = sd.sinsal12 || {};
    out.push(scene(sec('', cap('12운성 · 내 에너지의 단계') + '<p class="lead">12운성은 우리가 태어나서 자라고 시들고 다시 태어나는 <b>12단계의 에너지 리듬</b>입니다. 사주의 네 자리(년·월·일·시)마다 어느 단계에 있는지로 그 자리의 성질을 읽습니다.</p>')));
    var cards = ['year', 'month', 'day', 'hour'].filter(function (k) { return ts[k] && UNSEONG[ts[k]]; }).map(function (k) { var n = ts[k], u = UNSEONG[n], P = PILLAR[k], pil = sd.pillars[k];
      return '<div class="dp-card dp-us"><div class="dp-us1"><b>' + esc(P[0]) + '</b><span>' + esc(pil.ko + ' (' + pil.hanja + ')') + '</span></div><div class="dp-us2">' + esc(n) + '</div><small>' + esc(P[1]) + '</small><p><em>' + esc(u[0]) + '</em></p><p class="dp-pl">＋ ' + esc(u[1]) + '</p><p class="dp-mi">－ ' + esc(u[2]) + '</p></div>'; });
    out.push(scene(sec('', '<div class="dp-grid2">' + cards.join('') + '</div>')));
    var dn = ts.day && UNSEONG[ts.day]; if (dn) out.push(scene(sec('', cap('나의 일주 운성 ' + ts.day) + '<p class="lead">' + esc(nz(H) + ' 태어난 날의 자리(일지)가 "' + ts.day + '" 단계입니다. ' + dn[0] + '입니다. ' + dn[1] + '. 다만 ' + dn[2] + '.') + '</p>')));
    out.push(scene(sec('', cap('12신살 · 사주에 붙은 성격표') + '<p class="lead">12신살은 년지(태어난 해의 띠)를 기준으로 각 자리에 붙는 <b>열두 가지 성질표</b>입니다. 이름이 무서워도 "나쁜 운명"이 아니라 그 자리의 에너지가 이런 모양으로 쓰이기 쉽다는 뜻입니다.</p>')));
    var seen = {}, rows = ['year', 'month', 'day', 'hour'].filter(function (k) { return s12[k] && SINSAL[s12[k]]; }).map(function (k) { var n = s12[k], x = SINSAL[n], P = PILLAR[k], nm = n === '연살' ? '연살(도화살)' : n; seen[n] = 1;
      return '<div class="dp-sin"><div class="dp-sin1"><b>' + esc(nm) + '</b><small>' + esc(P[0] + ' · ' + P[1]) + '</small></div><p>' + esc(nz(H) + ' ' + P[0] + '에 ' + nm + '을 타고났으니, ' + x[1] + '. 다만 ' + x[2] + '.') + '</p></div>'; });
    out.push(scene(sec('', rows.join(''))));
    var sp = (sd.specialStars || []).filter(function (x) { return x.name !== '건록'; }).slice(0, 6);
    if (sp.length) out.push(scene(sec('', cap('그 밖에 붙은 별들') + '<div class="dp-stars">' + sp.map(function (x) { return '<div class="dp-star ' + (x.good ? 'g' : 'n') + '"><b>' + esc(x.name) + '</b><small>' + esc(PILLAR[x.pillar][0]) + '</small><span>' + esc(STAR_TXT[x.name] || (x.good ? '도움이 되는 별로 읽습니다.' : '조심해서 다루면 되는 별로 읽습니다.')) + '</span></div>'; }).join('') + '</div>')));
    return { title: '12운성과 12신살', sub: '내 에너지의 리듬과 별의 성격', scenes: out };
  };
  var STAR_TXT = { 천을귀인: '위기에 도움을 주는 귀인이 나타나기 쉽습니다.', 천복귀인: '하늘의 복, 의식주의 안정이 따르는 별입니다.', 복성귀인: '복이 따르는 별로 평탄한 길을 돕습니다.', 월덕귀인: '해로운 일을 풀어 주는 덕의 별입니다.', 현침살: '날카로운 말·손재주의 별. 말이 칼이 되지 않게 조심하세요.', 탕화살: '화(火)와 급한 성질을 조심하라는 별입니다.', 조객살: '슬픔과 이별, 우울감을 조심하라는 별입니다.', 낙정관살: '구설과 함정을 조심하라는 별입니다.', 홍염살: '이성에게 끌리는 강한 매력의 별입니다.', 도화살: '이성 인연과 매력의 별입니다.', 백호살: '급한 사고·다툼을 조심하라는 별입니다.', 괴강살: '강한 기질과 극단적인 면의 별입니다.', 원진살: '서로 묘하게 어긋나고 미워하기 쉬운 관계의 별입니다.' };

  // 풀이 이미지가 영상인 경우(video[data-asv]): 화면에 보일 때만 재생하고 벗어나면 멈춘다(여러 개가 동시에 돌지 않게)
  (function () {
    if (typeof document === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { var p = v.play && v.play(); if (p && p.catch) p.catch(function () { }); } else if (v.pause) v.pause(); }); }, { threshold: 0.25 });
    function scan() { [].forEach.call(document.querySelectorAll('video[data-asv]:not([data-asw])'), function (v) { v.setAttribute('data-asw', '1'); io.observe(v); }); }
    if (typeof MutationObserver !== 'undefined') new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
    scan();
  })();

  R.Deep = R.Deep || {};
  Object.assign(R.Deep, { SECTIONS: SECTIONS, esc: esc, br: br, clamp: clamp, scene: scene, sec: sec, cap: cap, chip: chip, bar: bar, fig: fig, figBegin: figBegin, figEnd: figEnd, chapter: function () { return FIG_CH; }, who: who, nz: nz, pct10: pct10, scoreOf: scoreOf, ageSpan: ageSpan, ageWord: ageWord, eventTitle: eventTitle, SEA: SEA, EL_HJ: EL_HJ, EL_COLOR: EL_COLOR, STEMS: STEMS, STEM_EL: STEM_EL, sid: sid, TG_DO: TG_DO, SEA_MOOD: SEA_MOOD });
})(typeof window !== 'undefined' ? window : globalThis);
