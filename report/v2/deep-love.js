/* 깊이 풀이 5 — 연애 성향(c09) 뒤의 "연애 지도"(만날 장소 · 패션·그루밍 · 추천 행동 · 연애 시기)와 결혼과 배우자(c10) 뒤의 "결혼 지도"(결혼 적기 · 드러날 수 있는 위험 · 예방).
   계산은 새로 하지 않는다. 엔진의 연애 영역 값(evaluateDomainLuck → love.components 활동·적합도·안정·변동, love.reasons)의 가중치만 바꿔 읽는다:
     연애 기준 = 활동·끌림 중심(만남이 생기는 때) / 결혼 기준 = 안정·적합도 중심 + 배우자궁(일지)과 세운·월운 지지의 합·충(관계를 굳히는 때).
   장소·스타일·행동은 배우자성 오행 · 용신 · 일지 십성 · 도화에서 규칙으로 풀고, 사주로 정할 수 없는 구체적 취향(향·아이템 등)은 오행 상징에 맞춰 채운 "상징적 추천"이다.
   이혼·자녀·질병은 말하지 않고 단정어를 쓰지 않는다. 이미지 슬롯: place:<키> · style:<오행>:<F|M> (functions/_assetart.js 와 같아야 한다). */
(function (root) {
  var R = root.ReportV2 = root.ReportV2 || {}, D = R.Deep; if (!D) return;
  var S = D.SECTIONS, esc = D.esc, scene = D.scene, sec = D.sec, cap = D.cap, bar = D.bar, chip = D.chip, fig = D.fig, nz = D.nz, who = D.who, clamp = D.clamp, EL_HJ = D.EL_HJ, basis = D.basis || function () { return ''; };
  // 2026-12-05 쉬운 풀이: 본문은 생활 말, 용어·한자는 basis(명리 근거 보기) 안에만
  var ELW = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var elw = function (e) { return (ELW[e] || e) + ' 기운'; };
  var BAND_HJ = { 신강: '신강(身强)', 신약: '신약(身弱)', 중화: '중화(中和)' };
  var rd = function (v) { return Math.round(v || 0); };
  // 2026-12-06 기운 묶음 % 에 붙는 말은 공용 기준(saju-data.js groupLevel: 12% 미만 적음 · 25% 이상 많음) 하나로 — 장마다 '적당/알맞음/약함'이 엇갈리던 것
  var glv = function (v) { var X = R.SajuData; if (X && X.groupLevel) return X.groupLevel(v); var n = rd(v); return n >= 25 ? 'high' : n >= 12 ? 'mid' : 'low'; };
  var li = function (t) { return '<li>' + esc(t) + '</li>'; };

  /* ── 공통: 배우자성 · 지지 관계 ── */
  var PARTNER_TG = { M: ['정재', '편재'], F: ['정관', '편관'] };
  var PAIRS = {
    충: ['자오', '축미', '인신', '묘유', '진술', '사해'], 형: ['인사', '사신', '인신', '축술', '술미', '축미', '자묘', '진진', '오오', '유유', '해해'],
    해: ['자미', '축오', '인사', '묘진', '신해', '유술'], 원진: ['자미', '축오', '인유', '묘신', '진해', '사술'], 합: ['자축', '인해', '묘술', '진유', '사신', '오미'] };
  var REL_TXT = { 충: '자리를 흔드는 충(沖)', 형: '서로 긁는 형(刑)', 해: '은근히 서운해지는 해(害)', 원진: '미운 정이 쌓이는 원진(怨嗔)', 합: '서로 끌어당기는 합(合)' };
  // 본문용: 그 시기 기운이 배우자 자리와 이루는 관계를 생활 말로
  var REL_PLAIN = { 충: '이사·이직처럼 생활의 자리가 바뀌면서 관계도 같이 출렁이기 쉬운 때예요. 바쁘다고 대화를 미루면 그 틈이 커져요.', 형: '서로 작은 일에 긁히며 예민해지는 때예요. 설거지 하나로 시작한 말다툼이 "너는 늘 그래"로 번지기 쉬워요.', 해: '겉으로는 괜찮아 보여도 서운함이 은근히 쌓이는 때예요. "됐어, 아무것도 아니야"가 제일 위험한 말이에요.', 원진: '밉다가도 끊지 못하는 감정이 커지기 쉬운 때예요. 화해 없이 넘어간 다툼이 마음속에 그대로 남아요.', 합: '서로 끌어당기는 힘이 생겨 마음이 가까워지기 쉬운 때예요.' };
  function rel(a, b) {
    if (!a || !b) return ''; var k, i, p = a + b, q = b + a;
    for (k in PAIRS) { for (i = 0; i < PAIRS[k].length; i++) if (PAIRS[k][i] === p || PAIRS[k][i] === q) return k; } return '';
  }
  var dayBr = function (sd) { return sd.pillars.day.ko.charAt(1); };
  var brOf = function (M, x) { return String(M.gzNameK(x)).charAt(1); };

  /* ── 연애 · 만날 장소 ── */
  // 배우자성 오행(남=재성 · 여=관성)별 장소 3곳. 키는 functions/_assetart.js 의 PLACE 와 같다.
  var PLACES = {
    class: ['배움의 자리', '클래스·강연·독서모임·자격증 스터디', '말이 통하는 사람을 만나기 쉬운 자리예요. 같이 배우다 보면 대화가 저절로 길어져요.'],
    nature: ['자연·야외', '공원 산책·러닝·등산·캠핑', '몸을 같이 움직이면 어색함이 빨리 풀려요. 카페에 마주 앉는 것보다 훨씬 자연스러워요.'],
    intro: ['지인 소개·소규모 모임', '친구의 친구, 지인이 이어 주는 자리', '믿을 만한 사람이 이어 준 만남이 가장 오래가요. "소개는 좀…" 하고 빼는 게 손해예요.'],
    event: ['공연·전시·축제', '콘서트·전시·팝업·페스티벌', '분위기가 달아오른 자리에서 서로 눈에 띄어요. 구석에만 서 있으면 아무 일도 안 생겨요.'],
    online: ['온라인·SNS·모임 앱', '취향 커뮤니티·SNS·모임 앱', '글과 취향으로 먼저 알아 가는 게 편한 사람이에요. 대신 화면 밖 첫 만남까지 미루면 거기서 끝나요.'],
    work: ['직장·거래처', '업무로 이어진 사람·협업·거래처', '일하는 모습을 보며 믿음이 쌓이는 만남이에요. 일할 때의 당신이 생각보다 매력 있어요.'],
    local: ['동네·단골 가게', '단골 식당·카페·지역 동호회', '자주 마주치며 천천히 익숙해지는 만남이에요. 단골집 사장님하고만 친해지면 곤란해요.'],
    gym: ['운동·자기계발 모임', '헬스·러닝 크루·스터디·클럽', '자기 관리하는 모습에 서로 끌려요. 이어폰만 끼고 운동하면 인연도 그냥 지나가요.'],
    trip: ['여행·이동 중', '여행지·기차·공항·게스트하우스', '익숙한 곳을 벗어났을 때 인연이 열려요. 늘 가던 곳만 가면서 새 사람을 기다리는 건 모순이에요.'],
    bar: ['밤의 바·야경', '재즈바·와인바·야경 명소·밤 산책', '느긋한 밤 분위기에서 속마음을 꺼내기 쉬워요. 낮에는 못 하던 말이 여기서 나와요.'] };
  var EL_PLACES = { 목: ['class', 'nature', 'intro'], 화: ['event', 'online', 'bar'], 토: ['work', 'local', 'intro'], 금: ['gym', 'work', 'class'], 수: ['trip', 'online', 'bar'] };
  var EL_WHY = { 목: '나무 기운은 배우고 자라는 기운이라, 함께 성장하는 자리에서', 화: '불 기운은 빛나고 모이는 기운이라, 사람이 모이고 분위기가 달아오르는 자리에서', 토: '흙 기운은 믿음과 일상의 기운이라, 오래 지켜본 사람·익숙한 자리에서', 금: '쇠 기운은 단정하고 맺고 끊는 기운이라, 자기를 갈고닦는 자리에서', 수: '물 기운은 흐르고 옮겨 다니는 기운이라, 낯선 곳·밤·온라인처럼 흐름이 있는 자리에서' };
  function partnerOf(sd) { var male = sd.gender === 'M', grp = male ? '재성' : '관성'; return { male: male, grp: grp, el: sd.groupEl[grp], pct: (sd.groups || {})[grp] || 0, tgs: PARTNER_TG[male ? 'M' : 'F'] }; }
  function hasDohwa(sd) { var s = sd.sinsal12 || {}; return s.day === '연살' || s.hour === '연살' || (sd.specialStars || []).some(function (x) { return x.name === '홍염살' && (x.pillar === 'day' || x.pillar === 'hour'); }); }

  /* ── 연애 · 패션과 그루밍 (오행별 상징 추천) ── */
  var STYLE = {
    목: { color: '세이지 그린·카키·오트밀', mat: '코튼·린넨 혼방·가벼운 기능성 소재', fit: '여유 있는 레이어드와 와이드 하의', trend: '자연스러운 소재에 가벼운 아우터를 얹는 레이어링', item: { F: ['세이지 그린 가디건·니트', '화이트 셔츠 + 와이드 데님', '카키 계열 가벼운 아우터'], M: ['카키 계열 가벼운 아우터', '오트밀 니트·티셔츠', '와이드 치노 팬츠'] }, groom: ['자연스럽게 정돈한 레이어드 헤어', '맑고 가벼운 피부 표현', '허브·우디 계열 향'], vibe: '싱그럽고 편안한 첫인상' },
    화: { color: '버건디·브릭·코랄 포인트', mat: '니트·트위드 같은 질감 있는 소재', fit: '단정한 상의에 여유 있는 하의', trend: '무채색 코디에 깊은 레드 계열을 한 점만 얹는 방식', item: { F: ['버건디·브릭 계열 니트', '질감 있는 숏 재킷', '블랙 와이드 슬랙스 + 작은 골드 액세서리'], M: ['버건디 계열 니트 + 화이트 셔츠 레이어드', '다크 스트레이트 데님', '차콜 싱글 코트·재킷'] }, groom: ['또렷한 눈썹·눈매', '밝은 안색 관리', '시트러스·스파이시 계열 향'], vibe: '환하고 시선이 가는 첫인상' },
    토: { color: '카멜·버터 화이트·브라운', mat: '울·스웨이드·니트·코튼', fit: '편안하고 넉넉한 실루엣', trend: '따뜻한 뉴트럴 톤과 부드러운 질감으로 맞추는 톤온톤', item: { F: ['카멜·베이지 아우터', '버터 화이트 니트·상의', '브라운 스트레이트 팬츠 + 스웨이드 백'], M: ['베이지 스웨이드·코튼 재킷', '크림 니트·상의', '브라운 와이드 슬랙스 + 로퍼'] }, groom: ['단정하게 정돈된 헤어', '매끈한 손·손톱 관리', '따뜻한 머스크·바닐라 계열 향'], vibe: '믿음직하고 포근한 첫인상' },
    금: { color: '아이보리·그레이·화이트·실버', mat: '울·셔츠 원단·심플 메탈', fit: '어깨선이 선 깔끔한 상의 + 와이드 팬츠', trend: '군더더기 없는 미니멀 테일러링', item: { F: ['아이보리 재킷', '그레이 니트 + 화이트 와이드 팬츠', '심플한 실버 액세서리 + 로퍼'], M: ['라이트 그레이 재킷', '화이트 셔츠 + 와이드 슬랙스', '심플한 메탈 시계'] }, groom: ['이마·앞머리 정돈', '깨끗한 손톱과 구두 관리', '비누·크리스프 계열 향'], vibe: '단정하고 세련된 첫인상' },
    수: { color: '네이비·블랙·딥 퍼플 포인트', mat: '니트·부드러운 울·코트 소재', fit: '길게 떨어지는 실루엣에 깔끔한 이너', trend: '짙은 컬러를 스카프·니트로 한 점만 더하는 방식', item: { F: ['네이비 아우터', '네이비 니트 + 블랙 슬랙스', '딥 퍼플 계열 스카프 + 앵클부츠'], M: ['네이비 하프코트·재킷', '블랙 터틀넥·니트', '다크 스트레이트 데님 + 더비 슈즈'] }, groom: ['촉촉한 윤기 피부', '자연스러운 헤어 광택', '아쿠아·머스크 계열 향'], vibe: '차분하고 깊이 있는 첫인상' } };
  // 사주에서 연애 매력에 보태 줄 오행: 용신 → 희신 → 부족한 오행 → 일간 오행 순서
  function styleEl(sd) {
    var ue = sd.usefulElements || {}, y = ue.yong, h = ue.hee && ue.hee !== y ? ue.hee : null;
    if (y) return { el: y, sub: h, why: '이 사주에 가장 채워 주면 좋은 것이 ' + elw(y) + '이라, 이 기운의 색·소재를 몸에 두면 모자란 부분이 채워져 인상이 한결 좋아져요.' + (h ? ' 그 기운을 뒤에서 받쳐 주는 ' + elw(h) + '의 색은 포인트로 곁들이면 좋아요.' : ''), bas: '용신 ' + y + '(' + EL_HJ[y] + ')' + (h ? ' · 희신 ' + h + '(' + EL_HJ[h] + ')' : '') + ' — 용신 오행의 색·소재를 중심으로 골랐습니다.' };
    if (h) return { el: h, why: '이 사주를 뒤에서 받쳐 주는 ' + elw(h) + '의 색·소재를 곁에 두면 마음이 안정되고 인상이 한결 편안해져요.', bas: '희신 ' + h + '(' + EL_HJ[h] + ')' };
    if (sd.lackEl) return { el: sd.lackEl, why: '사주에 ' + elw(sd.lackEl) + '이 적어서, 이 기운의 색·소재로 균형을 채우면 인상이 한결 편안해져요.', bas: '부족한 오행 ' + sd.lackEl + '(' + EL_HJ[sd.lackEl] + ')' };
    return { el: sd.dayMaster.el, why: '타고난 내 바탕인 ' + elw(sd.dayMaster.el) + '을 살리는 스타일이 가장 자연스럽고 호감을 주는 방향이에요.', bas: '일간 오행 ' + sd.dayMaster.el + '(' + (EL_HJ[sd.dayMaster.el] || '') + ')' };
  }

  /* ── 연애 · 추천 행동 (일지 십성 중심) ── */
  var ACT_TG = {
    비견: ['대등한 친구에서 시작하세요', "배우자 자리에 ‘나와 어깨를 나란히 하는 친구’ 같은 성향이 앉아 있어요. 위아래가 생기는 관계는 금방 답답해하는 사람이에요. 친구처럼 편하게 의견을 나누는 사이로 시작해야 오래가요."],
    겁재: ['경쟁심을 내려놓고 먼저 다가가세요', "배우자 자리에 ‘지기 싫어하는 마음’이 앉아 있어요. 마음에 드는 사람 앞에서 괜히 튕기고 떠보죠? 그 사이 다른 사람이 먼저 다가가요. 호감은 바로 표현하는 쪽이 이겨요."],
    식신: ['함께 먹고 즐기는 자리를 만드세요', "배우자 자리에 ‘편하게 즐기고 베푸는 마음’이 앉아 있어요. 맛집·산책·취미처럼 같이 즐기는 시간에 마음이 열리는 사람이에요. 거창한 이벤트보다 같이 먹은 밥 한 끼가 더 세게 남아요."],
    상관: ['말보다 표현 한 줄을 다듬으세요', "배우자 자리에 ‘하고 싶은 말을 바로 하는 재치’가 앉아 있어요. 그 말솜씨가 매력인 건 맞아요. 문제는 웃자고 한 농담에 상대가 몰래 상처받는다는 거예요. 칭찬이나 공감 한 줄을 먼저 붙이세요."],
    편재: ['넓게 만나되 한 사람에게는 시간을 내세요', "배우자 자리에 ‘넓게 돌아다니며 기회를 잡는 성향’이 앉아 있어요. 아는 사람은 많은데 정작 깊은 사이는 몇 없어요. 마음에 둔 사람에게는 \"바쁜 사람\"이 되지 말고 일정을 먼저 비워 주세요."],
    정재: ['성실함을 행동으로 보여 주세요', "배우자 자리에 ‘차곡차곡 아끼고 챙기는 성향’이 앉아 있어요. 약속을 지키고 꾸준히 연락하는 모습이 당신의 가장 큰 무기예요. 대신 첫 만남부터 계산기 두드리는 모습은 넣어 두세요."],
    편관: ['긴장을 풀고 솔직하게 웃어 보이세요', "배우자 자리에 ‘무게 있고 엄한 기운’이 앉아 있어요. 본인은 편하게 대했는데 상대는 면접 보는 기분이었을 수 있어요. 첫 만남은 가볍고 짧게, 웃는 시간을 늘리세요."],
    정관: ['예의 바르게, 단계를 밟으며 다가가세요', "배우자 자리에 ‘규칙과 예의를 지키는 성향’이 앉아 있어요. 믿음과 예의가 매력이라, 급하게 가까워지는 관계는 오히려 불안해하는 사람이에요. 소개·모임처럼 정식 경로로 만나 천천히 쌓는 게 맞아요."],
    편인: ['혼자 생각하지 말고 먼저 연락하세요', "배우자 자리에 ‘혼자 깊이 생각하는 성향’이 앉아 있어요. 보낼까 말까 고민하다 지운 메시지, 몇 개였어요? 속으로 정리하는 사이 기회는 지나가요. 짧아도 먼저 보내는 게 이 사주의 숙제예요."],
    정인: ['받는 만큼 먼저 챙겨 주세요', "배우자 자리에 ‘돌봄을 주고받는 따뜻한 성향’이 앉아 있어요. 상대가 먼저 챙겨 주길 기다리기만 하면 관계가 한쪽으로 기울어요. 작은 배려를 먼저 건네는 사람이 될 때 인연이 붙어요."] };

  function loveIdx(c, s) { return rd(0.4 * s + 0.6 * (0.5 * c.activity + 0.35 * c.fit + 0.15 * c.stability)); }
  function marIdx(c, r) { var b = 0.15 * c.activity + 0.3 * c.fit + 0.45 * c.stability + 0.1 * (100 - c.volatility); return rd(clamp(b + ({ 합: 8, 충: -12, 형: -8, 해: -6, 원진: -6 }[r] || 0), 4, 99)); }
  function reasonsOf(d, n) {
    var all = ((d && d.love && d.love.reasons) || []).map(function (t) { return String(t).replace(/\s*\(\s*/g, ' (').replace(/[ ]{2,}/g, ' '); }), good = all.filter(function (t) { return !/부담|낮아|낮은|긴장|불안|약해|충돌|주의/.test(t); });
    return good.length ? good.slice(0, n || 2) : all.slice(0, 1).map(function (t) { return '참고 ' + t; });
  }
  function dom(M, ch, x, lv) { try { return M.evaluateDomainLuck(ch, x, lv); } catch (e) { return null; } }
  var mOf = function (x) { return new Date(x.startMs + 9 * 3600e3).getUTCMonth() + 1; };

  /* 한 기간(세운·월운)을 공통 모양으로: 기준별 점수 · 일지와의 관계 · 근거 */
  function periodRows(H, kind, mode) {
    var M = H.M, ch = H.ch, sd = H.sd, Y = sd.nowYear, P = partnerOf(sd), db = dayBr(sd), list, lv;
    if (kind === 'seun') { list = M.seunRange(ch, Y, Y + (mode === 'mar' ? 5 : 3)); lv = 'seun'; }
    else { var all = M.wolun(ch, Y).concat(M.wolun(ch, Y + 1)), now = H.now || Date.now(), ci = 0; all.forEach(function (x, i) { if (x.startMs <= now) ci = i; }); list = all.slice(ci, ci + 12); lv = 'wolun'; }
    return list.map(function (x) {
      var d = dom(M, ch, x, lv); if (!d || !d.love) return null; var c = d.love.components || { activity: 50, fit: 50, stability: 50, volatility: 30 }, br = brOf(M, x), r = rel(br, db);
      var hasStar = P.tgs.indexOf(x.stemTG) >= 0 || P.tgs.indexOf(x.branchTG) >= 0;
      return { x: x, gz: M.gzNameK(x), year: x.year, m: kind === 'wolun' ? mOf(x) : null, term: x.termName, br: br, rel: r, star: hasStar, c: c, v: mode === 'mar' ? marIdx(c, r) : loveIdx(c, d.love.score + (r === '합' ? 6 : 0) + (hasStar ? 4 : 0)), why: reasonsOf(d, 2), warn: c.volatility >= 55 };
    }).filter(Boolean);
  }
  // 2026-12-05 같은 행동 문장이 한 장 안 카드마다 되풀이되지 않게, 두 번째부터는 다른 문장으로 바꾼다
  var ACT_ALT = {
    '솔직히 만남 운은 약한 때예요. 억지로 소개를 몰아 받기보다 나를 가꾸고 기반을 만드는 데 쓰세요.': ['조용한 시기예요. 운동·공부처럼 나를 위한 일정을 먼저 채우는 게 남는 장사예요.', '서두를수록 엉뚱한 사람이 걸리는 때예요. 지금 곁의 친구·동료와의 관계를 다져 두세요.'],
    '평소 안 가던 모임에 한 번 더 나가 보세요. 같은 동선에선 같은 사람만 만나요.': ['아는 사람에게 소개를 한 번 부탁해 보세요. 부탁 한마디는 생각보다 안 창피해요.', '관심 있는 취미 모임 하나를 새로 찾아보세요.'],
    '이미 마음에 둔 사람이 있다면 지금이 표현할 때예요. 이때를 넘기면 "그때 말할걸"만 남아요.': ['마음에 둔 사람이 있다면 가볍게 먼저 연락해 보세요.', '표현을 미뤄 왔다면 이때 한 번은 꺼내 보세요.'],
    '생활이 크게 바뀌기 쉬운 때라 만남은 많아요. 대신 들뜬 첫인상은 믿지 말고, 두세 번은 확인하며 만나 보세요.': ['주변이 바쁘게 바뀌는 때라, 새 사람은 천천히 알아 가세요.', '들뜨기 쉬운 때라, 첫 만남에서 큰 약속은 하지 마세요.'],
    '결혼 결정을 밀어붙이기엔 흐름이 약해요. 서두르기보다 돈·집·가족 이야기를 차곡차곡 쌓아 두세요.': ['결정보다 준비가 어울리는 때예요. 돈·집 계획을 함께 맞춰 보세요.', '서로의 생활 습관을 천천히 맞춰 보는 때로 쓰세요.'],
    '진지한 이야기(결혼·집·돈 계획)를 꺼내기 가장 좋은 때예요. 이때를 미루면 다음 기회까지 한참 기다려야 해요.': ['결혼·집·돈 계획 중 한 가지를 골라 먼저 이야기해 보세요.', '앞으로의 생활을 함께 그려 보기 좋은 때예요.'],
    '확실히 좋은 때예요. 소개·모임 일정을 앞당겨 잡고, 새 사람을 만나는 자리에 적극적으로 나가세요.': ['미뤄 둔 소개 자리를 이때 잡아 보세요.', '새 사람을 만나는 약속을 한 달에 한 번은 넣어 두세요.'],
    '큰 결정까진 아니어도 미래 계획을 구체적으로 이야기해 보세요. "언젠가"는 계획이 아니에요.': ['양가 이야기나 사는 곳 같은 현실 계획을 한 가지씩 정해 보세요.', '앞으로 1~2년 계획을 같이 그려 보세요.'],
    '서로 마음이 붙는 시기예요. 결혼 이야기·양가 인사, 꺼내려면 지금이에요.': ['마음이 가까워지는 때라, 미뤄 둔 결혼 이야기를 꺼내 보세요.', '서로 기대기 좋은 때라, 가족 인사 일정을 잡아 보기 좋아요.'],
    '생활이 크게 바뀌기 쉬운 시기예요. 결혼 날짜·집 계약 같은 큰 결정은 들뜬 기분 말고 한 번 더 확인하고 정하세요.': ['변동이 큰 때라, 계약과 날짜는 여유를 두고 정하세요.', '큰 결정은 한 달쯤 두고 다시 확인해 보세요.'] };
  function actOnce(fn) { var used = {}; return function (r, i) { var t = fn(r, i), alt = ACT_ALT[t]; if (used[t] && alt) { var k = used[t] - 1; t = alt[k % alt.length]; } used[fn(r, i)] = (used[fn(r, i)] || 0) + 1; return t; }; }
  function tagsOf(r, P, mode) {
    var t = [r.v >= 70 ? '좋은 편' : r.v >= 55 ? '무난' : '준비가 필요']; if (r.star) t.push('인연 기운이 들어옴'); var u = r.m ? '달' : '해'; if (r.rel === '합') t.push('마음이 붙는 ' + u); if (r.rel === '충') t.push('변화가 큰 ' + u); if (r.rel === '형' || r.rel === '해' || r.rel === '원진') t.push('서운함이 쌓이기 쉬움');   // 2026-12-04 쉬운 말
    if (mode === 'mar' && r.c.stability >= 66) t.push('안정도 높음'); if (mode === 'love' && r.c.activity >= 62) t.push('관계 활동 활발'); if (r.warn) t.push('변동 큼'); return t.slice(0, 5);
  }
  // "왜 이때인가요" 본문: 엔진 근거(용어)는 basis 로 보내고, 같은 값을 생활 말로 풀어 쓴다
  // 카드마다 같은 문장이 되풀이되지 않게 '언제'를 앞에 붙인 한 문장으로 잇는다(변동은 칩 '변동 큼'이 대신 알림)
  // [이어 쓰는 꼴, 끝맺는 꼴]
  var REL_WHY = { 합: ['들어오는 기운이 배우자 자리를 끌어당겨 사람과 가까워질 일이 늘고', '들어오는 기운이 배우자 자리를 끌어당겨 사람과 가까워질 일이 늘어나는 때예요.'], 충: ['들어오는 기운이 배우자 자리를 흔들어 이사·이직처럼 생활이 바뀌기 쉽고', '들어오는 기운이 배우자 자리를 흔들어 이사·이직처럼 생활이 바뀌기 쉬운 때예요.'], 형: ['들어오는 기운이 배우자 자리와 서로 긁혀 작은 일에 예민해지기 쉽고', '들어오는 기운이 배우자 자리와 서로 긁혀 작은 일에 예민해지기 쉬운 때예요.'], 해: ['들어오는 기운이 배우자 자리에 은근한 서운함을 쌓기 쉽고', '들어오는 기운이 배우자 자리에 은근한 서운함을 쌓기 쉬운 때예요.'], 원진: ['밉다가도 끌리는 감정이 커지기 쉽고', '밉다가도 끌리는 감정이 커지기 쉬운 때예요.'] };
  function whyPlain(r, P, mode) {
    var t = [], c = r.c || {}, when = r.m ? r.m + '월에는 ' : r.year + '년에는 ', sp = P.male ? '아내를' : '남편을';
    if (r.rel) t.push(REL_WHY[r.rel]);
    if (r.star) t.push([sp + ' 뜻하는 기운이 직접 들어와 좋은 사람을 만나거나 관계가 진지해질 기회가 확실히 늘고', sp + ' 뜻하는 기운이 직접 들어와 좋은 사람을 만나거나 관계가 진지해질 기회가 확실히 늘어나요.']);
    if (mode === 'mar' && c.stability >= 66) t.push(['생활이 차분하게 자리 잡기 쉽고', '생활이 차분하게 자리 잡기 쉬워 관계를 굳히는 이야기를 꺼내기 좋아요.']);
    if (mode === 'love' && c.activity >= 62) t.push(['사람을 만나고 움직일 일이 평소보다 많고', '사람을 만나고 움직일 일이 평소보다 많아요.']);
    if (c.fit >= 60) t.push(['들어오는 기운이 내 사주와 잘 맞아 마음이 편하게 열리고', '들어오는 기운이 내 사주와 잘 맞아 마음이 편하게 열려요.']);
    if (!t.length) return when + (mode === 'mar' ? '관계를 안정시키는 흐름이 평소보다 조금 나아요.' : '만남의 흐름이 평소보다 조금 나아요.');
    return when + (t.length > 1 ? t[0][0] + ', ' : '') + t[t.length > 1 ? 1 : 0][1];
  }
  function rankCards(rows, label, P, mode, act) {
    return rows.map(function (r, i) {
      return '<div class="dp-tl' + (i === 0 ? ' up' : '') + '"><div class="dp-tl1"><b>' + esc(label(r)) + '</b><small>' + (mode === 'mar' ? '결혼 지수' : '연애 지수') + ' ' + r.v + '</small></div><div class="dp-tl2"><div class="dp-tlh">' + (i + 1) + '순위</div>' +
        bar('', r.v, { cls: 'dp-slim', color: '#D9869A', text: '' }) + '<div class="dp-tags">' + tagsOf(r, P, mode).map(function (t) { return chip(t, /변동|변화가 큰|서운함|충|형|원진/.test(t) ? 'warn' : ''); }).join('') + '</div>' +
        '<details class="dp-tlb"><summary>' + (r.m ? '왜 이 달인가요' : '왜 이 해인가요') + '</summary><p>' + esc(whyPlain(r, P, mode)) + '</p>' + basis(esc((r.gz ? r.gz + ' · ' : '') + (r.rel ? '일지와 ' + r.rel + ' · ' : '') + (r.star ? '배우자성(' + P.grp + ') 들어옴 · ' : '') + (r.why.length ? r.why.join(' / ') : ''))) + '</details>' + '<p class="dp-tlb"><b>행동 · </b>' + esc(act(r, i)) + '</p></div></div>';
    }).join('');
  }

  /* ═════ 연애 지도 (연애 성향 뒤) ═════ */
  S.deep_love = function (H) {
    var sd = H.sd, P = partnerOf(sd), out = [], tg = sd.pillars.day.branchTG, g = sd.gender === 'M' ? 'M' : 'F', ds = hasDohwa(sd);
    // ⓪ 2026-12-09 이상형 vs 실제로 맞는 사람(pair-portrait.js)
    if (R.PairPortrait) { var pp = R.PairPortrait.html(H, { noHead: true }); if (pp) out.push(scene(sec('', cap('이상형과 실제로 맞는 사람') + pp))); }
    // ① 만날 확률이 높은 장소 — 이미지 + 근거
    var keys = EL_PLACES[P.el] || EL_PLACES.토; keys = keys.slice(); if (ds && keys.indexOf('event') < 0) keys[2] = 'event';
    out.push(scene(sec('', cap('이런 곳에서 만날 확률이 높아요') + '<p class="lead">' + esc(who(H)) + '의 사주에서 ' + (P.male ? '아내를' : '남편을') + ' 뜻하는 기운은 <b>' + esc(elw(P.el)) + '</b>이에요. ' + esc(EL_WHY[P.el]) + ' 인연이 열리기 쉬워요.' + (ds ? ' 여기에 사람의 눈길을 끄는 매력까지 타고나서, 사람이 모이는 자리도 함께 추천해요.' : '') + '</p>' +
      basis(esc('배우자성: ' + (P.male ? '남자는 재성' : '여자는 관성') + '을 배우자성으로 봄 → ' + P.grp + ' ' + P.el + '(' + EL_HJ[P.el] + ')' + (ds ? ' · 일지/시지 도화(연살) 또는 홍염살' : ''))))));
    keys.forEach(function (k, i) {
      var p = PLACES[k]; out.push(scene(sec('dp-job', '<div class="dp-jobrow">' + fig(H, 'place:' + k, 'place', p[0], 'dp-thumb') + '<div class="dp-jobtxt"><small>추천 ' + (i + 1) + '순위</small><h4>' + esc(p[0]) + '</h4><p class="dp-tlb">' + esc(p[1]) + '</p></div></div>' +
        '<p class="dp-pl">＋ ' + esc(p[2]) + '</p>' + basis('<p class="dp-mi">근거 · ' + esc(k === 'event' && ds && i === 2 ? '도화·홍염 기운이 있어 눈에 띄는 자리에서 인연이 붙음' : '배우자성 ' + P.el + '(' + EL_HJ[P.el] + ') 기운 · 배우자성 비중 ' + rd(P.pct) + '%') + '</p>'))));
    });
    // ② 추천 패션과 그루밍 — 이미지 + 근거
    var se = styleEl(sd), ST = STYLE[se.el] || STYLE.토;
    out.push(scene(sec('dp-hero', cap('추천 패션 · 그루밍') + fig(H, 'style:' + se.el + ':' + g, 'style', ST.vibe, '') + '<h3 class="dp-h">' + esc(elw(se.el) + ' · ' + ST.vibe) + '</h3><p class="lead">' + esc(se.why) + '</p>' + basis(esc(se.bas || '')))));
    out.push(scene(sec('', cap('이렇게 입고 가꿔 보세요') + '<div class="dp-grid2"><div class="dp-card"><h4>패션</h4><ul class="dp-ul">' + li('색감 · ' + ST.color) + li('소재 · ' + ST.mat) + li('실루엣 · ' + ST.fit) + li('요즘 스타일링 · ' + ST.trend) + (se.sub && STYLE[se.sub] ? li('포인트 컬러 · ' + STYLE[se.sub].color + ' 중 한 점 (받쳐 주는 ' + elw(se.sub) + ')') : '') + ST.item[g].map(function (t) { return li('아이템 · ' + t); }).join('') + '</ul></div>' +
      '<div class="dp-card"><h4>그루밍</h4><ul class="dp-ul">' + ST.groom.map(li).join('') + '</ul></div></div><p class="dp-note">나무·불·흙·쇠·물 다섯 기운의 색과 소재에 요즘 스타일링 흐름을 더해 고른 <b>재미로 읽는 추천</b>이에요. 실제로는 내 체형과 취향에 편한 것이 가장 우선이에요.</p>')));
    // ③ 추천 행동 — 일지 십성 + 신강약 + 배우자성
    var A = ACT_TG[tg] || ACT_TG.식신, acts = [[A[0], A[1], '배우자궁(일지)이 ' + tg + ' 자리']], sp = P.male ? '아내를' : '남편을';
    acts.push(sd.strength.band === '신강' ? ['상대의 속도에 맞춰 주세요', '타고난 힘이 세서 자연스럽게 앞장서는 사람이에요. 본인은 리드라고 생각해도 상대는 끌려다닌다고 느낄 수 있어요. 첫 몇 번은 장소·시간을 상대가 고르게 해 주세요.', '일간 ' + BAND_HJ.신강] : sd.strength.band === '신약' ? ['내 의견을 한 가지씩 말하세요', '주변에 맞추는 힘이 큰 사람이라, 상대에게 맞추다 속마음을 숨겨요. "아무거나 괜찮아"가 쌓이면 상대는 당신이 뭘 좋아하는지 끝까지 몰라요. 만날 때마다 "나는 이게 좋아" 한 가지를 말하세요.', '일간 ' + BAND_HJ.신약] : ['적당한 거리를 유지하세요', '균형 잡힌 사람이라 급하게 몰아치는 연애는 금방 지쳐요. 일정한 간격으로 꾸준히 만나는 흐름이 잘 맞아요.', '일간 ' + BAND_HJ.중화]);
    acts.push(glv(P.pct) === 'low' ? ['먼저 만날 기회를 만드세요', sp + ' 뜻하는 기운이 사주에 적은 편이라 인연이 저절로 찾아오길 기다리면 늦어져요. 집과 일터만 오가면서 인연을 바라는 건 복권 안 사고 당첨을 바라는 거예요. 소개·모임 일정을 직접 잡으세요.', '배우자성 ' + P.grp + ' ' + rd(P.pct) + '%'] : glv(P.pct) === 'high' ? ['후보를 너무 넓히지 마세요', sp + ' 뜻하는 기운이 사주에 많은 편이라 만날 사람은 많은데 마음이 흩어지기 쉬워요. 이 사람도 저 사람도 괜찮다는 건 사실 아무도 안 고른 거예요. 마음이 가는 한 사람에게 시간을 몰아 쓰세요.', '배우자성 ' + P.grp + ' ' + rd(P.pct) + '%'] : ['지금 흐름대로 자연스럽게 만나세요', sp + ' 뜻하는 기운이 사주에 알맞게 있어서 억지로 만들 필요는 없어요. 대신 "자연스럽게"를 핑계로 아무것도 안 하면 그냥 한 해가 가요. 일상에서 마주치는 사람에게 먼저 말을 거세요.', '배우자성 ' + P.grp + ' ' + rd(P.pct) + '%']);
    out.push(scene(sec('', cap('인연이 붙는 추천 행동') + '<div class="dp-pc"><div class="dp-pro" style="grid-column:1/-1"><ul>' + acts.map(function (a) { return '<li><span>' + esc(a[0]) + '</span><em>' + esc(a[1]) + '</em></li>'; }).join('') + '</ul></div></div>' + basis(esc(acts.map(function (a) { return a[2]; }).join(' · '))))));
    // ④ 연애 기준 시기 — 세운 · 월운
    var yrs = periodRows(H, 'seun', 'love').sort(function (a, b) { return b.v - a.v; }).slice(0, 3), mos = periodRows(H, 'wolun', 'love').sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    var actL = function (r, i) { return r.v < 55 ? '솔직히 만남 운은 약한 때예요. 억지로 소개를 몰아 받기보다 나를 가꾸고 기반을 만드는 데 쓰세요.' : r.rel === '충' ? '생활이 크게 바뀌기 쉬운 때라 만남은 많아요. 대신 들뜬 첫인상은 믿지 말고, 두세 번은 확인하며 만나 보세요.' : r.rel === '합' ? '이미 마음에 둔 사람이 있다면 지금이 표현할 때예요. 이때를 넘기면 "그때 말할걸"만 남아요.' : i === 0 ? '확실히 좋은 때예요. 소개·모임 일정을 앞당겨 잡고, 새 사람을 만나는 자리에 적극적으로 나가세요.' : '평소 안 가던 모임에 한 번 더 나가 보세요. 같은 동선에선 같은 사람만 만나요.'; };
    var actLv = actOnce(actL); // 해·달 카드가 같은 행동 문장을 겹쳐 쓰지 않게 한 장에서 하나로
    if (yrs.length) out.push(scene(sec('', cap('만남이 이뤄질 것 같은 해') + '<p class="dp-lead2">연애 기준으로 <b>끌림·관계 활동</b>이 활발한 해예요(결혼 기준이 아니라 "만나고 설레는" 해). 가까운 4년 중 상위 3개를 골랐어요.</p>' + rankCards(yrs, function (r) { return r.year + '년'; }, P, 'love', actLv))));
    if (mos.length) out.push(scene(sec('', cap('만남이 이뤄질 것 같은 달') + '<p class="dp-lead2">앞으로 12개월 중 연애 지수가 높은 달이에요. 이 달에는 일정에 "사람 만나는 날"을 먼저 넣어 두세요.</p>' + rankCards(mos, function (r) { return r.m + '월'; }, P, 'love', actLv))));
    return { title: '연애 지도', sub: '만날 장소 · 스타일 · 행동 · 만남의 때', scenes: out };
  };

  /* ═════ 결혼 지도 (결혼과 배우자 뒤) ═════ */
  var RISK_TG = {
    비견: ['고집 대 고집', "배우자 자리에 ‘나와 어깨를 나란히 하는’ 기운이 있어, 두 사람 다 주도권을 쥐고 싶어 해요. 누가 맞는지 따지는 싸움은 이겨도 남는 게 없어요. 이대로 가면 사소한 결정마다 기싸움이 돼요.",['결론이 안 나면 "오늘은 여기까지" 하고 하루 뒤에 다시 이야기하세요', '집안일·돈 역할은 결혼 전에 분명히 나눠 두세요']],
    겁재: ['돈과 자존심의 경쟁', "배우자 자리에 ‘지기 싫어하는 마음’이 있어, 생활비·용돈·양가 지원처럼 함께 정할 돈 문제가 예민해져요. 이때 싸우는 건 금액이 아니라 \"왜 나만\"이라는 공평함이에요.", ['공동 통장과 개인 통장의 비율을 결혼 전에 정하세요', '일정 금액(예: 30만 원) 이상의 지출은 서로 상의하는 한도를 만드세요']],
    식신: ['편안함에 안주', '관계가 편해지면 노력부터 사라지는 사람이에요. 설렘이 식은 뒤 "이 정도면 됐지"로 서로를 내버려 두면, 어느 날 같은 집에 사는 남이 돼 있어요.', ['월 1회는 둘만의 외출 날짜를 먼저 잡으세요', '고마움은 마음속에 두지 말고 입 밖으로 말하세요']],
    상관: ['말이 칼이 되는 순간', '맞는 말인데 말투가 날카로워서, 이기고도 관계를 잃어요. 제일 가까운 사람에게 제일 쉽게 상처 주는 버릇, 본인도 알죠?', ['지적하기 전에 칭찬 한 문장을 먼저 붙이세요', '화났을 땐 문자를 보내지 말고 10분 걷고 오세요']],
    편재: ['밖으로 도는 마음', '일·사람·기회가 바깥에 많아서, 집에 있는 사람은 늘 뒷순위라고 느껴요. "다 우리 잘살자고 하는 거야"는 상대 귀에 변명으로 들려요.', ['가족 일정을 다른 약속보다 먼저 잡으세요', '바빠도 연락하는 시간을 정해 두세요']],
    정재: ['계산과 점검의 피로', '성실하지만 돈·살림을 따지는 마음이 커서, 상대는 같이 사는 게 아니라 검사받는 기분이 들어요.', ['살림 점검은 월 1회 정해진 시간에만 하세요', '상대의 방식 하나는 일부러 간섭하지 마세요']],
    편관: ['압박과 통제', '서로 기준이 높아 긴장을 주고받는 관계예요. 한쪽이 지치면 싸우지도 않고 말없이 마음을 닫아요. 조용해졌다고 풀린 게 아니에요.', ['"하지 마" 대신 "이렇게 해 주면 좋겠어"로 말하세요', '각자 혼자 쉬는 시간을 지켜 주세요']],
    정관: ['체면과 도리 사이', '도리와 체면을 지키느라 정작 속마음은 말하지 않아요. 참은 불만은 사라지지 않고 쌓였다가 어느 날 한꺼번에 터져요.', ['불만은 작을 때 한 문장으로 말하세요', '양가 행사의 역할을 미리 합의해 두세요']],
    편인: ['마음의 문 닫기', '생각이 많아 혼자 결론을 내리고 말없이 멀어지는 버릇이 있어요. 상대는 이유도 모른 채 벽 앞에 서 있어요.', ['혼자 정리할 시간이 필요하면 "하루만 생각할게"라고 먼저 말하세요', '중요한 결정은 결론 내리기 전에 공유하세요']],
    정인: ['기대고 기대받는 관계', '상대가 돌봐 주길 바라는 마음이 크면 돌보는 쪽이 먼저 지쳐요. 받는 게 당연해지는 순간부터 서운함이 쌓이기 시작해요.', ['도움은 부탁과 감사를 한 쌍으로 하세요', '내가 해 줄 수 있는 일 하나를 먼저 정하세요']] };

  function risks(H) {
    var sd = H.sd, P = partnerOf(sd), g = sd.groups || {}, tg = sd.tenGods || {}, tgn = sd.pillars.day.branchTG, a = [], onDay = (sd.clashes || []).filter(function (c) { return (c.members || []).indexOf('day') >= 0; }), dc = onDay.filter(function (c) { return c.type === '충'; }), dm = onDay.filter(function (c) { return c.type !== '충' && c.type !== '천간충' && c.type !== '파' && !/자형/.test(c.name); });
    if (!dc.length && dm.length) a.push({ sev: 60, t: '말하지 않은 서운함이 쌓이는 자리', b: '타고난 사주 안에 배우자 자리를 은근히 긁는 기운이 있어요. 큰 싸움은 없는데, 말하지 않은 서운함이 쌓여 어느 날 한꺼번에 쏟아지는 모양이에요.', ev: ['원국 일지 ' + dm.map(function (c) { return c.name + '(' + c.type + ')'; }).join(', ')], pv: ['서운한 일은 그날 한 문장으로 말하세요', '월 1회 서로의 서운함을 털어놓는 시간을 정해 두세요'] });
    if (dc.length) a.push({ sev: 88, t: '배우자 자리가 흔들리는 사주', b: '타고난 사주 안에 배우자 자리를 흔드는 기운이 있어요. 이사·이직·집안일처럼 생활이 바뀔 때 관계도 같이 출렁여서, 평소엔 괜찮다가 사소한 일이 큰 다툼으로 번지기 쉬워요.', ev: ['원국 일지 ' + dc.map(function (c) { return c.name + '(' + c.type + ')'; }).join(', ')], pv: ['싸움이 커질 때 쓰는 "일시 정지" 신호(손 들기·타임아웃)를 미리 합의하세요', '큰 말다툼은 그날 결론 내지 않고 다음 날 다시 이야기하세요'] });
    var T = RISK_TG[tgn]; if (T) a.push({ sev: { 상관: 76, 겁재: 74, 편관: 72, 편인: 70 }[tgn] || 58, t: T[0], b: T[1], ev: ['배우자궁(일지)이 ' + tgn + ' 자리'], pv: T[2] });
    if (glv(P.pct) === 'low') a.push({ sev: 66, t: '인연을 시작하고 표현하는 데 소극적인 면', b: (P.male ? '아내를' : '남편을') + ' 뜻하는 기운이 사주에 적은 편이라 좋은 사람이 와도 먼저 움직이지 않으면 스쳐 가요. 기대는 높은데 행동이 늦으면 남는 건 "괜찮은 사람 있었는데" 한마디뿐이에요.', ev: ['배우자성 ' + P.grp + ' ' + rd(P.pct) + '%'], pv: ['연애 중이든 결혼 뒤든, 만날 날짜를 먼저 제안하는 쪽이 되어 보세요', '좋은 마음이 들면 "다음에"로 미루지 말고 그날 표현하세요'] });
    if (P.pct >= 32) a.push({ sev: 64, t: '눈이 높고 비교가 많음', b: (P.male ? '아내를' : '남편을') + ' 뜻하는 기운이 사주에 많은 편이라 인연 후보는 많은데, 늘 더 나은 사람이 있을 것 같아 확신이 늦어요. 이 비교 습관은 결혼해도 저절로 꺼지지 않아요.', ev: ['배우자성 ' + P.grp + ' ' + rd(P.pct) + '%'], pv: ['꼭 필요한 기준 3가지만 정하고 나머지는 내려놓으세요', 'SNS 속 남의 결혼 생활과 비교하는 시간을 줄이세요'] });
    var B = (tg.비견 || 0) + (tg.겁재 || 0), leak = B * 1.4 + (tg.겁재 || 0) * 1.2;
    if (leak >= 68 && tgn !== '겁재') a.push({ sev: 62, t: '돈이 새는 결혼 생활', b: '친구·형제처럼 나와 나란히 서는 기운이 사주에 많은 편이라 결혼 뒤 체면·친구·가족 일로 나가는 돈 때문에 부부가 다투기 쉬워요. "이번만 도와주자"가 집안 싸움의 단골 시작이에요.', ev: ['비겁·겁재 ' + rd(B) + '%'], pv: ['수입 통장과 생활비 통장을 나누고 자동이체로 저축부터 빼세요', '친구·가족에게 빌려주는 돈의 한도를 부부가 함께 정하세요'] });
    if (hasDohwa(sd)) a.push({ sev: 58, t: '이성 문제로 오해받기 쉬운 매력', b: '사람의 눈길을 끄는 매력을 타고났어요. 본인은 그냥 친절했을 뿐인데, 배우자 눈엔 선을 넘는 것처럼 보일 수 있어요.', ev: ['도화살 또는 홍염살'], pv: ['이성과의 모임·연락 규칙을 먼저 공개하세요', '늦은 시간의 일대일 연락은 줄이세요'] });
    if (sd.gender === 'F' && (tg.상관 || 0) >= 15 && (g.관성 || 0) < 20) a.push({ sev: 68, t: '말이 인연을 깎는 구조', b: '하고 싶은 말을 바로 하는 기운' + (glv(g.관성) === 'low' ? '은 강한데 남편을 뜻하는 기운은 적어서' : '이 남편을 뜻하는 기운보다 앞에 나와서') + ', 말과 자존심이 관계를 누르기 쉬워요. 이기려 들수록 상대가 멀어져요.', ev: ['상관 ' + rd(tg.상관) + '% · 관성 ' + rd(g.관성) + '%'], pv: ['논리보다 공감을 먼저 말하세요', '다툼 뒤에는 이긴 사람이 먼저 사과하는 규칙을 만드세요'] });
    if (sd.strength.band === '신강') a.push({ sev: 54, t: '내 방식대로 끌고 가는 습관', b: '타고난 힘이 세고 판단이 빨라, 상대 의견을 듣기 전에 결론부터 내요. 본인은 효율이라고 생각하지만, 상대는 존중받지 못한다고 느껴요.', ev: ['일간 ' + BAND_HJ.신강], pv: ['결정하기 전에 "너는 어떻게 생각해?"를 먼저 물으세요', '중요하지 않은 결정은 상대에게 맡겨 보세요'] });
    if (sd.strength.band === '신약') a.push({ sev: 54, t: '착한 사람 모드 뒤의 폭발', b: '상대에게 맞추느라 속마음을 숨기다 한 번에 터지는 사람이에요. 맞춰 주는 기간이 길수록 폭발도 커지고, 상대는 "갑자기 왜?"라고 해요.', ev: ['일간 ' + BAND_HJ.신약], pv: ['싫은 건 그 자리에서 작게 말하세요', '매주 "내가 원하는 것 하나"를 말하는 날을 정하세요'] });
    return a.sort(function (x, y) { return y.sev - x.sev; }).slice(0, 4);
  }
  // 위험이 커지는 시기: 대운·세운 지지가 배우자궁(일지)과 충·형·해·원진을 이룰 때
  function riskTimes(H) {
    var M = H.M, sd = H.sd, db = dayBr(sd), Y = sd.nowYear, out = [], dw = sd.currentDaewoon;
    if (dw) { var r = rel(String(dw.ganzhi).charAt(1), db); if (r && r !== '합') out.push({ when: dw.startYear + '~' + dw.endYear + '년의 10년', gz: dw.ganzhi + ' 대운', rel: r }); }
    M.seunRange(H.ch, Y, Y + 4).forEach(function (x) { var r = rel(brOf(M, x), db); if (r && r !== '합') out.push({ when: x.year + '년', gz: x.year + '년 ' + M.gzNameK(x) + ' 세운', rel: r }); });
    return out.slice(0, 4);
  }
  var REL_PLAIN2 = { 충: '이때도 생활의 자리가 바뀌기 쉬워요.', 형: '이때도 작은 일로 예민해지기 쉬워요.', 해: '이때도 말 못 한 서운함이 쌓이기 쉬워요.', 원진: '이때도 감정이 오르내리기 쉬워요.', 합: '이때도 마음이 가까워지기 쉬워요.' };
  var TIME_ADVICE2 = { 충: '이사·계약 날짜는 넉넉히 잡으세요.', 형: '짧게라도 매일 안부를 나누세요.', 해: '섭섭한 일은 그날 안에 말하세요.', 원진: '말다툼은 다음 날로 미뤄 보세요.' };
  var TIME_ADVICE = { 충: '결혼·동거·큰 계약 같은 결정은 서두르지 마세요.', 형: '대화 시간을 일부러 늘리세요.', 해: '불만은 작을 때 말하세요.', 원진: '감정이 격할 땐 하루 쉬고 이야기하세요.' };

  S.deep_marriage = function (H) {
    var sd = H.sd, P = partnerOf(sd), out = [], rk = risks(H), db = dayBr(sd);
    // ① 결혼 기준 시기: 관계를 굳히기 좋은 해·달 (안정·적합도 중심 + 일지와의 합·충)
    var yrs = periodRows(H, 'seun', 'mar').sort(function (a, b) { return b.v - a.v; }).slice(0, 3), mos = periodRows(H, 'wolun', 'mar').sort(function (a, b) { return b.v - a.v; }).slice(0, 2);
    var actM = function (r, i) { return r.v < 55 ? '결혼 결정을 밀어붙이기엔 흐름이 약해요. 서두르기보다 돈·집·가족 이야기를 차곡차곡 쌓아 두세요.' : r.rel === '합' ? '서로 마음이 붙는 시기예요. 결혼 이야기·양가 인사, 꺼내려면 지금이에요.' : r.rel === '충' ? '생활이 크게 바뀌기 쉬운 시기예요. 결혼 날짜·집 계약 같은 큰 결정은 들뜬 기분 말고 한 번 더 확인하고 정하세요.' : i === 0 ? '진지한 이야기(결혼·집·돈 계획)를 꺼내기 가장 좋은 때예요. 이때를 미루면 다음 기회까지 한참 기다려야 해요.' : '큰 결정까진 아니어도 미래 계획을 구체적으로 이야기해 보세요. "언젠가"는 계획이 아니에요.'; };
    out.push(scene(sec('dp-hero', cap('결혼 지도 · 관계를 굳히는 때와 조심할 점') + '<p class="lead">연애가 "만나고 설레는" 이야기라면 결혼은 <b>안정·잘 맞는 정도·생활 기반</b>의 이야기예요. 같은 시기도 결혼 기준으로 다시 읽었어요. 결혼 지수는 생활이 안정되는 정도와 나와 잘 맞는 정도에 무게를 두고, 그해·그달 들어오는 기운이 배우자 자리를 끌어당기면 올리고 흔들거나 긁으면 낮춰 계산해요.</p>')));
    var actMv = actOnce(actM);
    if (yrs.length) out.push(scene(sec('', cap('결혼 이야기를 꺼내기 좋은 해') + rankCards(yrs, function (r) { return r.year + '년'; }, P, 'mar', actMv) + '<p class="dp-note">결혼 날짜를 맞히는 풀이가 아니라, 앞으로 몇 해를 <b>결혼 지수(생활 안정·잘 맞는 정도)</b> 하나로만 줄 세워 관계를 굳히기에 상대적으로 안정적인 해를 본 거예요. 앞에서 본 10년 인연 흐름 순위와는 재는 기준이 달라 목록이 조금 다를 수 있어요.</p>')));
    if (mos.length) out.push(scene(sec('', cap('이야기를 나누기 좋은 달') + rankCards(mos, function (r) { return r.m + '월'; }, P, 'mar', actMv))));
    // ② 드러날 수 있는 위험 요소 — 팩폭 + 예방
    out.push(scene(sec('', cap('솔직하게, 결혼 생활에서 드러날 수 있는 위험') + '<p class="lead">듣기 불편할 거예요. 그래도 미리 알면 막을 수 있어요. 아래는 사주에서 읽히는 <b>관계의 약한 고리</b>이고, 결혼의 성패나 이별을 말하는 풀이가 아니에요.</p>')));
    rk.forEach(function (r, i) {
      out.push(scene(sec('', '<div class="dp-tl dn dp-risk"><div class="dp-tl1"><b>' + (i + 1) + '</b><small>위험 요소</small></div><div class="dp-tl2"><div class="dp-tlt">' + esc(r.t) + '</div><p class="dp-mi"><span class="dp-risk-k">생기기 쉬운 일</span>' + esc(r.b) + '</p>' +
        '<div class="dp-risk-pv"><h4 class="dp-sh">이렇게 예방하세요</h4><ul class="dp-ul">' + r.pv.map(li).join('') + '</ul></div>' + basis(esc('근거 · ' + r.ev.join(' · '))) + '</div></div>')));
    });
    // ③ 위험이 커지는 시기
    var rt = riskTimes(H);
    out.push(scene(sec('', cap('특히 조심할 시기') + (rt.length ? '<p class="dp-lead2">앞으로 몇 해 사이, 그 시기 들어오는 기운이 배우자 자리를 흔들거나 긁는 때를 골랐어요. 실제 사건을 예고하지 않으며, <b>관계에서 평소보다 민감하게 반응하는지 살펴볼 구간</b>으로 참고해 보세요.</p><div class="dp-rtimes">' + (function () { var seenRel = {}; return rt.map(function (t) { var again = seenRel[t.rel]; seenRel[t.rel] = 1; var what = again ? (REL_PLAIN2[t.rel] || REL_PLAIN[t.rel]) : REL_PLAIN[t.rel], how = again ? (TIME_ADVICE2[t.rel] || TIME_ADVICE[t.rel] || '') : (TIME_ADVICE[t.rel] || ''); return '<div class="dp-rtime"><p class="dp-rt-h"><span class="dp-rt-tag">조심</span><b>' + esc(t.when) + '</b></p><p class="dp-rt-w">' + esc(what) + '</p>' + (how ? '<p class="dp-rt-do"><b>이 시기에 할 일</b> ' + esc(how) + '</p>' : '') + '</div>'; }).join(''); })() + '</div>' +   // 2026-12-06 조심할 시기는 빨간 카드로 강조, 할 일은 초록 줄
      
      basis(esc('배우자궁 일지 ' + db + ' · ' + rt.map(function (t) { return t.gz + ': 일지와 ' + REL_TXT[t.rel]; }).join(' / '))) : '<p class="lead">앞으로 5년 안에 배우자 자리를 크게 흔들거나 긁는 시기는 보이지 않아요. 큰 변동보다 일상의 대화 부족이 더 큰 변수예요.</p>'))));
    // ④ 예방 처방 요약
    var pv = rk.length ? ['위 예방 가운데 「' + rk[0].t + '」 쪽 한 가지를 골라 이번 주에 먼저 해 보세요'] : []; // 2026-12-05 위 예방 목록을 그대로 다시 쓰지 않게 한 줄로 줄임
    out.push(scene(sec('', cap('오늘부터 하는 예방 처방') + '<ul class="dp-ul">' + pv.map(li).join('') + li('월 1회, 서로에게 "요즘 서운한 것 하나, 고마운 것 하나"를 말하는 날을 정하세요') + '</ul><p class="dp-note">위 내용은 사주의 구조를 쉬운 말로 옮긴 <b>관계 점검표</b>예요. 결혼 여부·기간·이별 같은 일은 말하지 않고, 사람의 노력과 선택이 항상 더 큰 변수예요.</p>')));
    return { title: '결혼 지도', sub: '결혼 기준 시기 · 드러날 위험 · 예방', scenes: out };
  };

  R.DeepLove = { periodRows: periodRows, partnerOf: partnerOf, loveIdx: loveIdx, marIdx: marIdx, rel: rel, risks: risks, PLACES: PLACES, STYLE: STYLE };
  // 연애 성향(c09) 뒤 · 결혼과 배우자(c10)의 배우자 풀이(deep_spouse) 뒤에 끼운다.
  if (D.PLACEMENT) [['c09', 'deep_love'], ['deep_spouse', 'deep_marriage']].forEach(function (pl) { if (!D.PLACEMENT.some(function (x) { return x[1] === pl[1]; })) D.PLACEMENT.push(pl); });
})(typeof window !== 'undefined' ? window : globalThis);
