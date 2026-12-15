/* 깊이 풀이 2 — 직업 후보 · 배우자 추정 · 일주 궁합 · 전생. deep.js 의 SECTIONS 에 더한다.
   직업·일주 궁합은 엔진 값(careerProfile · compatDayPillars · compatAttraction)을 읽어 쓰고, 배우자 인상·전생은 일지·오행·십성·12운성·12신살에서 규칙으로 풀어 쓴 "해석 콘텐츠"다(근거가 약한 부분은 상징적으로 채운다). */
(function (root) {
  var __jo = function (w, a, b) { var t = String(w), c = t.charCodeAt(t.length - 1) - 0xAC00; return t + (c >= 0 && c < 11172 && c % 28 ? a : b); };   // 받침에 따라 조사 고르기(2026-11-26)
  var R = root.ReportV2 = root.ReportV2 || {}, D = R.Deep; if (!D) return;
  var S = D.SECTIONS, esc = D.esc, scene = D.scene, sec = D.sec, cap = D.cap, bar = D.bar, fig = D.fig, chip = D.chip, nz = D.nz, who = D.who, clamp = D.clamp;
  var basis = D.basis || function (h) { return h ? '<details class="reading-why-fold dp-basis"><summary>명리 근거 보기</summary>' + h + '</details>' : ''; };
  var BR_K = '자축인묘진사오미신유술해', EL_HJ = D.EL_HJ;
  // 2026-12-05 "용어를 낱말로 바꾸지 말고 쉽게 풀어 달라": 본문은 이 사람에게 무슨 뜻인지 생활 문장으로, 용어·한자·계산 근거는 basis(명리 근거 보기) 안에만.
  var TG_LIFE = { // 열 가지 힘이 이 사람에게 뜻하는 것(plain-terms.js TGD 와 같은 결)
    비견: '남에게 기대지 않고 내 뜻대로 서려는 힘', 겁재: '지기 싫어하고 승부를 거는 힘', 식신: '좋아하는 일을 꾸준히 즐기며 결과로 만드는 힘',
    상관: '틀을 깨고 날카롭게 말하고 표현하는 힘', 편재: '크게 벌이고 넓게 움직이며 돈을 굴리는 힘', 정재: '꾸준히 벌고 아껴 모으는 힘',
    편관: '압박을 견디고 어려운 일에 도전하는 힘', 정관: '정해진 규칙을 지키고 맡은 일을 끝까지 책임지는 힘',
    편인: '남들과 다른 눈으로 보고 혼자 깊이 파고드는 힘', 정인: '배우고 보살핌을 받으며 차분히 안정을 찾는 힘' };
  var TG_SHORT = { 비견: '내 뜻대로 서려는 힘', 겁재: '지기 싫어하는 승부욕', 식신: '즐기며 만들어 내는 힘', 상관: '틀을 깨는 표현력', 편재: '크게 벌이는 돈 감각',
    정재: '꾸준히 모으는 힘', 편관: '압박을 견디는 힘', 정관: '규칙과 책임의 힘', 편인: '혼자 깊이 파고드는 힘', 정인: '배우고 보살핌을 받는 힘' };
  var STAR_SHORT = { 현침살: '날카롭게 짚어 내는 감각', 홍염살: '은근한 매력', 괴강살: '한번 정하면 밀고 가는 결단력', 양인살: '밀어붙이는 추진력', 천을귀인: '도와주는 사람을 만나는 복',
    문창귀인: '글과 시험에 강한 힘', 학당귀인: '공부를 오래 이어 가는 힘', 금여록: '안정과 품위의 복', 태극귀인: '균형을 찾는 힘', 천문성: '직관과 영감',
    복성귀인: '먹고사는 복', 공망: '비어 있는 듯한 허전함', 급각살: '발걸음을 살피라는 신호', 백호대살: '속도를 늦추라는 신호', 월덕귀인: '일이 부드럽게 풀리는 복',
    천복귀인: '위기에서 길이 열리는 복', 탕화살: '끓어오르는 감정', 천덕귀인: '어려움을 막아 주는 복', 암록: '뒤에서 들어오는 도움', 건록: '스스로 서는 힘',
    낙정관살: '한 번 더 확인하라는 신호', 천주귀인: '생활을 받쳐 주는 복', 천관귀인: '인정받는 복', 고신살: '외로움을 타는 면', 조객살: '걱정이 많은 면',
    과숙살: '혼자가 편한 면', 상문살: '상실에 예민한 면', 천의성: '남을 돌보는 마음', 음양차착살: '엇갈리기 쉬운 인연', 십악대패일: '돈이 새기 쉬운 면',
    효신살: '생각이 앞서는 면', 천라지망: '막히는 듯한 답답함', 금신살: '단단하고 날 선 기운', 고란살: '마음을 늦게 여는 면', 삼기귀인: '여러 재능이 이어지는 힘',
    장성살: '중심을 잡는 힘', 화개살: '혼자 몰입하는 깊이', 지살: '빠른 출발', 역마살: '옮겨 다니는 기운', 연살: '사람을 끄는 매력', 도화살: '사람을 끄는 매력',
    망신살: '드러나는 일에 예민한 면', 반안살: '자리가 높아지는 흐름', 겁살: '갑작스러운 변화에 대비할 일', 재살: '일정 변화와 다툼 조심', 천살: '바깥 변화에 민감한 면',
    월살: '뒷심이 필요한 면', 육해살: '미묘한 마음의 거리' };
  var STAGE_LIFE = { 장생: '새로 싹트는 때', 목욕: '이것저것 겪으며 다듬어지는 때', 관대: '한창 뻗어 가는 때', 건록: '스스로 서는 때', 제왕: '힘이 가장 센 때', 쇠: '힘을 아껴 나눠 쓰는 때',
    병: '쉬어 가며 몸을 살피는 때', 사: '멈춰 서서 돌아보는 때', 묘: '안으로 갈무리하는 때', 절: '끊고 새로 시작하는 때', 태: '새 씨앗을 품는 때', 양: '조용히 길러지는 때' };
  var STEM_LIFE = { 갑: '곧게 자라는 큰 나무', 을: '부드럽게 뻗는 풀과 꽃', 병: '환하게 비추는 태양', 정: '은은하게 밝히는 촛불', 무: '든든한 큰 산', 기: '곡식을 키우는 논밭의 흙',
    경: '단단한 바위와 쇠', 신: '빛나는 보석', 임: '넓게 흐르는 큰 물', 계: '스며드는 빗물' };
  var EL_NAME = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var EL_LIFE = { 목: '자라고 뻗어 가는 나무', 화: '밝게 타오르는 불', 토: '든든하게 붙잡는 흙', 금: '단단하게 정리하는 쇠', 수: '깊이 흐르는 물' };
  var yo = function (t) { return String(t || '').replace(/([가-힣])입니다(?=[.!]?$)/, function (m, c) { return c + ((c.charCodeAt(0) - 0xAC00) % 28 ? '이에요' : '예요'); }).replace(/합니다(?=[.!]?$)/, '해요').replace(/됩니다(?=[.!]?$)/, '돼요').replace(/편입니다/g, '편이에요').replace(/있습니다(?=[.!]?$)/, '있어요').replace(/없습니다(?=[.!]?$)/, '없어요'); };


  // 2026-11-09 직업 근거 쉬운 말: 엔진의 계산 근거 문장을 생활 말로 풀고, 명리 용어는 괄호 속에만 남긴다.
  var GRP_LIFE = { 비겁: '내 뜻대로 밀고 나가며 스스로 버티는 힘', 식상: '생각을 말과 결과물로 꺼내는 힘', 재성: '돈과 현실을 챙기는 힘', 관성: '규칙을 지키고 책임을 맡는 힘', 인성: '배우고 깊이 이해하는 힘' };
  var GRP_SHORT = { 비겁: '버티는 힘', 식상: '표현하는 힘', 재성: '현실 감각', 관성: '책임감', 인성: '배우는 힘' };
  var ZONE_MEAN = { 극약: '내 힘이 아주 여린 편', 태약: '내 힘이 많이 여린 편', 신약: '내 힘이 여린 편', 중화: '내 힘이 고르게 맞춰진 편', 신강: '내 힘이 센 편', 태강: '내 힘이 많이 센 편', 극왕: '내 힘이 아주 센 편' };
  var AX_WORD = { 단기성과: '빨리 결과 내기', 장기축적: '오래 쌓아 가기' };
  var job = function (t) { return String(t || '').replace(/활동/g, '쪽'); };
  var pctTxt = function (n) { return +n >= 25 ? '센 편이에요' : '제 몫은 하는 편이에요'; };   // 2026-12-09 본문 % 금지(사용자 결정)
  var axw = function (t) { t = String(t || '').trim(); return AX_WORD[t] || t; };
  var pole = function (t) { return "'" + axw(String(t || '').replace(/\s*\d+(\.\d+)?\s*$/, '')) + "'"; };
  var grp = function (g) { return GRP_LIFE[g] || '이 일에 쓰는 힘'; };
  function plainCareer(t) {
    t = String(t || '').trim(); var m;
    if ((m = /^(\S+?)\((.)\) 기운이 (\d+)%로 (.+)의 원천이 되는 구조$/.exec(t))) return grp(m[1]) + '이 사주에서 ' + pctTxt(m[3]) + '. 이 힘이 ' + job(m[4]) + '에 그대로 쓰여서 잘 맞아요.';
    if ((m = /^(\S+?)\((.)\) 기운이 (\d+)%로 적어 (.+)을 자연스럽게 끌어내는 힘은 약한 편$/.exec(t))) return '이 일에 쓰는 힘이 내 사주엔 적어요. ' + job(m[4]) + '은 감으로는 안 되고, 연습으로 버텨야 하는 일이에요.';
    if ((m = /^(\S+?)\((.)\) 기운이 (\d+)%로 과다해/.exec(t))) return grp(m[1]) + '이 사주에 넘치게 몰려 있어요. 초반엔 날아다니다가 몇 달 지나 방전되는 패턴이에요. 속도를 나눠 쓰세요.';
    if ((m = /^(\S+) 기운이 이미 (\d+)%로 많아/.exec(t))) return grp(m[1]) + '이 이미 사주에 넉넉해요. 이런 곳에선 그 힘만 더 쓰게 돼서, 한쪽으로 더 쏠려요.';
    if ((m = /^'(.+)' 쪽 방식이 이 분야와 조화됨 \(내 성향 (.+)\)$/.exec(t))) return "이 일은 '" + axw(m[1]) + "' 쪽으로 일하는 방식을 원하는데, 내 성향도 그쪽이라 손에 잘 붙어요.";
    if ((m = /^'(.+)' 쪽 방식이 이 분야의 요구인데 내 성향은 (.+)$/.exec(t))) return "이 일은 '" + axw(m[1]) + "' 쪽 방식을 원하는데, 내 성향은 " + pole(m[2]) + ' 쪽이라 맞추는 데 힘이 들어요.';
    if ((m = /^이 환경은 '(.+)' 쪽을 요구하는데 내 성향은 (.+) 쪽\((\d+)\)에 가깝습니다$/.exec(t))) return m[1] === m[2] ? "이런 곳은 '" + axw(m[1]) + "' 쪽 방식을 원해요. 내 성향도 그쪽이지만, 강도가 아주 높으면 부담이 될 수 있어요." : "이런 곳은 '" + axw(m[1]) + "' 쪽 방식을 원하는데, 내 성향은 '" + axw(m[2]) + "' 쪽이라 맞추는 데 힘이 들어요.";
    if ((m = /^(\S+) 원국이라 이 활동에 쓰는 기운을 원국이 뒷받침함/.exec(t))) return (ZONE_MEAN[m[1]] || '내 힘이 이런 편') + '이라, 이 일에 쓰는 힘을 타고난 사주가 받쳐 줘요.';
    if ((m = /^(\S+) 원국에서는 이 활동이 기운을 많이 소모시킴/.exec(t))) return (ZONE_MEAN[m[1]] || '내 힘이 이런 편') + '이라, 이 일은 기운을 많이 써요. 쉬는 시간을 일정에 먼저 넣어 두세요.';
    if (/원국에서는 이 환경이 쓰는 기운의 소모가 큰 편/.test(t)) return '이런 곳은 기운을 많이 먹어요. 지금 내 힘으로는 하루 끝나면 바닥나요.';
    if (/군겁쟁재 구조가/.test(t)) return '돈을 두고 겨루는 사람이 많아지기 쉬운 사주예요. 경쟁이 센 곳에선 내 몫을 남이 먼저 가져가요.';
    if (/재다신약 구조가/.test(t)) return '할 일과 돈에 비해 내 힘이 모자라기 쉬운 사주예요. 이런 곳에선 감당할 몫이 금방 넘쳐요.';
    if (/구조가 이 환경의 압박을 키웁니다/.test(t)) return '위에서 오는 압박과 규칙에 예민한 사주예요. 이런 곳에선 같은 압박도 남보다 훨씬 크게 와요.';
    if ((m = /충·형\((\d+)개\)이 흔들림을 더할/.exec(t))) return '사주 안에 서로 흔들고 긁는 기운이 ' + m[1] + '개 있어요. 이런 곳에선 마음이 한 번 더 출렁여요.';
    if (/한난조습 치우침을 덜어 줌/.test(t)) return '내 사주는 온도나 습도가 한쪽으로 기울어 있는데, 이 일의 결이 그 기울기를 덜어 줘서 하다 보면 오히려 몸과 마음이 편해져요.';
    if (/한난조습 치우침을 키움/.test(t)) return '내 사주는 온도나 습도가 한쪽으로 기울어 있는데, 이 일의 결이 그 기울기를 더 키워요. 오래 하면 이유 없이 지쳐요.';
    if (/과부하가 낮음/.test(t)) return '이 일에 쓰는 힘이 한쪽으로 넘치지 않아 오래 해도 무리가 적어요.';
    if ((m = /^(.+) 기운이 약해 구조화·지속성은 따로 보완하는 편이 유리함$/.exec(t))) return m[1].split('·').map(function (g) { return GRP_SHORT[g] || '한 가지 힘'; }).join(', ') + '이 약한 편이라, 일을 정리하고 꾸준히 이어 가는 힘은 따로 챙겨야 해요.';
    if ((m = /^원국에 충·형이 (\d+)개 있어/.exec(t))) return '사주 안에 서로 흔들고 긁는 기운이 ' + m[1] + '개 있어요. 매일 같은 일을 되풀이하는 곳에선 금방 좀이 쑤시고 자리를 옮기고 싶어져요.';
    if (/기운의 비율이 극단으로 치우치지 않아 구조가 무난함$/.test(t)) return '일에 쓰는 힘이 한쪽으로 크게 치우치지 않아 무리 없이 해낼 수 있어요.';
    return yo(t);
  }
  // 엔진 근거 문장이 쉬운 말로 바뀌었으면 원문을 근거 접기에 남긴다
  var careerWhy = function (list, seen) { seen = seen || {}; return (list || []).filter(function (x) { if (!x || seen[x] || plainCareer(x) === String(x).trim()) return false; seen[x] = 1; return true; }).map(function (x) { return '<p class="dp-note">근거 · ' + esc(x) + '</p>'; }).join(''); };
  D.plainCareer = plainCareer;
  // ───────── 직업 후보 ─────────
  var CAT_HJ = { creative: '創', planning: '策', research: '究', education: '敎', business: '商', sales: '販', management: '營', organization: '統', technical: '技', communication: '話', asset: '財', public: '公' };
  // 2026-12-05 같은 강점·부담 문장이 순위마다 되풀이되지 않게, 두 번째부터는 짧은 이어 말로 바꾼다
  var JOB_ST2 = ['앞 순위에서 본 같은 강점이 이 일에도 그대로 쓰여서 잘 맞아요.', '여기서도 같은 강점이 힘을 내요.', '이 일 역시 같은 장점 덕분에 손에 익기 쉬워요.'];
  var JOB_CA2 = ['앞에서 본 것과 같은 부담이 이 일에도 따라와요.', '여기서도 같은 점은 조심하면 돼요.', '이 일도 같은 부담이 있으니 쉬는 리듬을 먼저 정해 두세요.'];
  // 2026-12-06 '솔직하게, 힘들 수 있는 일' 목록: 위 순위 카드의 '－' 줄과 같은 이유(같은 문장·같은 성향 짝)는 다시 쓰지 않고, 남는 칸은 조언 문장으로
  var AV_ALT = ['맡게 되면 회복할 날부터 비워 두세요. 안 비우면 몸이 알아서 비워요.', '하루 일 가운데 이 일이 절반을 넘으면, 그때부터는 버티기 싸움이에요.', '오래 붙잡을수록 손해예요. 짧게 나눠 맡는 쪽이 덜 지쳐요.', '혼자 떠안는 순간 무너져요. 나눠 맡을 사람이 있을 때만 버틸 만해요.', '잘해 내긴 해요. 끝나고 나면 녹초가 될 뿐이죠.'];
  var AXIS_RE = /^(?:이 일은|이런 곳은) '(.+?)' 쪽 방식을 원하는데, 내 성향은 '(.+?)' 쪽이라 맞추는 데 힘이 들어요\.$/;
  function avoidPicker() {
    var shown = {}, pairs = {}, axisN = 0, n = 0, avAxis = 0;
    function sig(t) { var q = String(t).match(/'[^']+'/g); return q && q.length >= 2 ? q[0] + q[1] : ''; }
    function note(t) { if (!t) return; shown[t] = 1; var s = sig(t); if (s) { pairs[s] = 1; axisN++; } }
    function pick(cands, fallback) {
      for (var i = 0; i < cands.length; i++) { var t = plainCareer(cands[i]); if (!t || shown[t] || (sig(t) && (pairs[sig(t)] || avAxis))) continue; var m = AXIS_RE.exec(t), had = axisN; note(t); if (m) avAxis++;   // 성향 짝 문장은 이 목록에 한 번만
        if (m && had) t = "'" + m[1] + "' 쪽을 바라는 자리라, '" + m[2] + "' 쪽에 가까운 나에게는 몇 달 버티기도 벅찬 곳이에요.";   // 같은 틀이 연달아 나오지 않게
        return t; }
      if (fallback && !shown[fallback]) { note(fallback); return fallback; }
      return AV_ALT[n++ % AV_ALT.length];
    }
    return { note: note, pick: pick };
  }
  function jobOnce(t, seen, alt) { if (!t) return t; var k = t.indexOf('. '), head = k > 0 ? t.slice(0, k + 1) : ''; if (head && seen[head] && !seen[t]) { seen[t] = 1; return t.slice(k + 2).replace(/^이 힘이 /, '같은 힘이 ').replace(/에 그대로 쓰여서/, '에도 그대로 쓰여서'); } if (head) seen[head] = 1; if (!seen[t]) { seen[t] = 1; return t; } seen._n = (seen._n || 0) + 1; return alt[(seen._n - 1) % alt.length]; }
  S.deep_jobs = function (H) {
    var M = H.M, cp = M.careerProfile(H.ch), cats = cp.categories, top = cats.slice(0, 5), out = [], seenWhy = {}, seenSt = {}, seenCa = {}, av = avoidPicker();   // 같은 근거 원문은 장 안에서 한 번만
    out.push(scene(sec('', cap('직업 후보 · 나에게 맞는 일의 방향') + '<p class="lead">' + esc(who(H)) + '의 사주에서 <b>잘 쓰이는 기운</b>과 <b>일하는 방식(성향)</b>을 겹쳐 12가지 직군이 얼마나 잘 맞는지 견줘 봤어요. <b>적합도</b>는 100에 가까울수록 힘이 덜 드는 일, <b>부담도</b>는 높을수록 기운을 많이 쓰는 일이에요. 점수가 높다고 그 일을 해야 하는 건 아니고, "힘이 덜 드는 방향"을 보여 주는 지도예요.</p>' +
      '<div class="dp-bars">' + cats.slice(0, 8).map(function (c, i) { return bar(c.name, c.score, { text: c.score + '점', color: i < 3 ? '#D5B97F' : '' }); }).join('') + '</div>')));
    top.forEach(function (c, i) {
      var ex = (c.examples || []).slice(0, 6), st = jobOnce(plainCareer((c.strengths || [])[0] || ''), seenSt, JOB_ST2), ca = jobOnce(plainCareer((c.cautions || [])[0] || ''), seenCa, JOB_CA2); av.note(ca);
      out.push(scene(sec('dp-job', '<div class="dp-jobrow">' + fig(H, 'career:' + c.category, 'career', c.name, 'dp-thumb') + '<div class="dp-jobtxt"><small>추천 ' + (i + 1) + '순위</small><h4>' + esc(c.name) + '</h4><div class="dp-meter"><span>적합도 <b>' + c.score + '</b></span>' + bar('', c.score, { cls: 'dp-slim', text: '' }) + '<span>부담도 <b>' + c.burden + '</b></span>' + bar('', c.burden, { cls: 'dp-slim dp-warnbar', text: '' }) + '</div></div></div>' +
        '<div class="dp-tags">' + ex.map(function (x) { return chip(x); }).join('') + '</div>' + (st ? '<p class="dp-pl">＋ ' + esc(st) + '</p>' : '') + (ca ? '<p class="dp-mi">－ ' + esc(ca) + '</p>' : '') + basis(careerWhy([(c.strengths || [])[0], (c.cautions || [])[0]], seenWhy)))));
    });
    var ws = cp.workStyle, ax = ['independence', 'stability', 'creation', 'interaction', 'execution', 'horizon'].filter(function (k) { return ws[k]; }).map(function (k) { var a = ws[k]; return '<div class="dp-axis"><span>' + esc(axw(a.left)) + '</span><div class="dp-track"><i style="left:' + clamp(a.value, 4, 96) + '%"></i></div><span>' + esc(axw(a.right)) + '</span></div>'; }).join('');
    out.push(scene(sec('', cap('일하는 방식의 성향') + '<p class="dp-lead2">점이 어느 쪽에 가까운지로 "어떤 환경에서 힘이 나는지"를 봐요. 가운데에 가까우면 양쪽 다 무난한 편이에요.</p>' + ax + (cp.envSummary && cp.envSummary.text ? '<p class="dp-note">' + esc(yo(cp.envSummary.text)) + '</p>' : ''))));
    var seenAv = {}, avoid = cp.byBurden.slice(0, 3), envs = (cp.burdenEnvs || []).slice(0, 2);
    out.push(scene(sec('', cap('솔직하게, 힘들 수 있는 일') + '<div class="dp-pc"><div class="dp-con" style="grid-column:1/-1"><h4>' + (avoid.every(function (c) { return c.burden < 50; }) ? '그나마 부담이 큰 직군·환경 <small>(모두 부담 50 아래라 크게 걱정할 정도는 아니에요)</small>' : '부담이 큰 직군·환경') + '</h4><ul>' + avoid.map(function (c) { var fit = top.some(function (t) { return t.category === c.category; });   // 2026-12-06 추천 5순위 안에 든 직군이면 '맞지 않는 일'이 아니라 '맞지만 과부하'로(장마다 관리·행정이 맞다 ↔ 부담 직군으로 엇갈리던 문제)
        return '<li class="dl-av' + (c.burden >= 50 ? ' is-hi' : '') + '"><div class="dl-avh"><b>' + esc(c.name) + '</b><span class="dl-avs">' + (fit ? '잘 맞지만 ' : '') + '부담 ' + c.burden + '</span></div><span class="dl-avbar"><i style="width:' + clamp(c.burden, 4, 100) + '%"></i></span><em>' + esc((fit ? '잘 맞는 일이지만 맡는 양이 넘치기 쉬워요. ' : '') + av.pick(c.cautions || [], '기운을 많이 써서 오래 하면 바닥나요.')) + '</em></li>'; }).join('') + envs.map(function (e) { return '<li class="dl-av is-env"><div class="dl-avh"><b>' + esc(e.name) + '</b><span class="dl-avs">피하면 좋은 환경</span></div><em>' + esc(av.pick(e.why || [], e.desc ? endS(yo(e.desc)) : '')) + '</em></li>'; }).join('') + '</ul></div></div>' +
      basis(careerWhy(avoid.map(function (c) { return (c.cautions || [])[0]; }).concat(envs.map(function (e) { return (e.why || [])[0]; })), seenWhy)))));
    return { title: '직업 후보 지도', sub: '나에게 맞는 일의 방향 · 부담이 큰 일', scenes: out };
  };

  // ───────── 배우자 추정 ─────────
  var FACE = { 자: ['다람쥐상', '눈이 반짝이고 재치 있는 인상, 작은 몸짓에도 생기가 도는 사람'], 축: ['곰상', '듬직하고 푸근한 인상, 말수는 적지만 곁에 있으면 안심되는 사람'], 인: ['호랑이상', '선이 또렷하고 눈빛이 강한 인상, 카리스마와 의협심이 있는 사람'], 묘: ['토끼상', '맑고 순한 인상, 말씨가 부드럽고 눈치가 빠른 사람'],
    진: ['공룡상', '이목구비가 크고 시원한 인상, 존재감이 크고 배포가 있는 사람'], 사: ['여우상', '갸름하고 세련된 인상, 영리하고 속을 쉽게 보이지 않는 사람'], 오: ['사슴상', '맑은 눈에 긴 선, 감정 표현이 솔직하고 활동적인 사람'], 미: ['강아지상', '둥글고 따뜻한 인상, 다정하고 사람을 잘 따르는 사람'],
    신: ['수달상', '장난기 있고 재기발랄한 인상, 손재주와 센스가 좋은 사람'], 유: ['고양이상', '단정하고 도도한 인상, 깔끔하고 자기 기준이 분명한 사람'], 술: ['늑대상', '날렵하고 경계심 있는 인상, 마음을 열면 끝까지 의리를 지키는 사람'], 해: ['판다상', '둥글고 편안한 인상, 낙천적이고 사람을 품는 사람'] };
  var VIBE = { 목: ['청량하고 성장하는 분위기', '새로운 것을 배우고 앞으로 나아가려는 기운이 느껴지는 사람'], 화: ['화사하고 열정적인 분위기', '표정과 말에 온기가 있고 분위기를 환하게 만드는 사람'], 토: ['듬직하고 편안한 분위기', '말보다 행동으로 신뢰를 주는 안정적인 사람'], 금: ['단정하고 세련된 분위기', '정리되어 있고 판단이 분명하며 선이 깔끔한 사람'], 수: ['차분하고 깊은 분위기', '속이 깊고 생각이 많으며 조용히 곁을 지키는 사람'] };
  var JOBS_BY_EL = { 목: ['교육·강사', '기획·출판·콘텐츠', '의료·복지', '디자인·패션'], 화: ['방송·미디어·연예', '요식·뷰티', 'IT·마케팅', '영업·서비스'], 토: ['부동산·건설', '공무원·공공기관', '금융·보험', '농식품·유통'], 금: ['법률·수사·군경', '기계·제조·엔지니어', '금융·회계', '의료기기·정밀'], 수: ['무역·물류·유통', '연구·학술', '여행·항공·관광', '상담·심리'] };
  var MEET = { 목: ['배움의 자리(학원·강의·독서모임)', '소개·지인 모임', '자연·야외 활동'], 화: ['사람 많은 모임·행사·SNS', '일 관련 네트워크', '공연·전시·축제'], 토: ['직장·거래처·오래 알던 사이', '가족·친척의 소개', '지역 모임·동호회'], 금: ['직장·전문직 네트워크', '운동·자기계발 모임', '지인의 정식 소개'], 수: ['여행·이동 중 인연', '온라인·커뮤니티', '친구의 친구'] };
  var BR_TRAIT = { 자: ["영리하고 눈치가 빠른 편이에요.", "생각이 많고 속마음을 잘 숨기는 편이에요."], 축: ["성실하고 책임감이 강한 편이에요.", "고집이 세고 마음 표현이 서툴 수 있어요."], 인: ["밀고 나가는 힘과 정의감이 있는 편이에요.", "자존심이 세서 상대를 이끌려고만 할 수 있어요."], 묘: ["다정하게 배려하면서 작은 반응까지 세심하게 살펴요.", "상처를 오래 마음에 담아 두는 편이에요."], 진: ["목표를 크게 잡고 자기 힘을 시험해 보려 해요.", "자기 방식을 고집하고 간섭할 때가 있어요."],
    사: ["주변의 작은 차이를 세밀하게 살피고 생각을 정리해요.", "확인할 시간이 필요해서 속마음을 쉽게 드러내지 않아요."], 오: ["자기 생각과 관심을 솔직하게 표현해요.", "마음이 앞서서 반응이 빨라질 때가 있어요."], 미: ["편안한 분위기에서 정을 나누려 해요.", "결정을 미루고 서운함을 마음에 쌓아 두기 쉬워요."], 신: ["떠오른 방법을 바로 시도해 보는 편이에요.", "마음이 자주 바뀌고 약속을 가볍게 여길 때가 있어요."], 유: ["일을 깔끔하게 정리하고 정한 기준을 지키려 해요.", "날카롭게 지적하고 완벽을 바랄 때가 있어요."], 술: ["가까운 사람과의 약속을 무겁게 여겨요.", "고집이 세고 의심이 많은 편이에요."], 해: ["다른 사람 생각을 잘 받아들이고 가능성을 넓게 봐요.", "편안함에 머물다 보면 할 일과 경계가 흐려질 수 있어요."] };
  // 2026-12-06 성격(BR_TRAIT)은 운명 기록 카드 '성격 특징' 한 곳에만. 깊이 풀이 카드는 같은 성향이 함께 지낼 때 드러나는 장면(＋)과 대하는 법(－ 대신 조언)으로
  var BR_GOOD = { 자: '말하지 않아도 내 기분을 먼저 알아채고 분위기를 맞춰 줘요.', 축: '한번 한 약속은 시간이 걸려도 끝까지 지켜 줘요.', 인: '어려운 일이 생기면 앞장서서 막아 주고 길을 터 줘요.', 묘: '기념일이나 작은 변화까지 기억했다가 챙겨 줘요.', 진: '둘의 앞날을 크게 그리고 함께 해낼 계획을 세워요.', 사: '복잡한 일도 차분히 따져 보고 정리해서 알려 줘요.',
    오: '좋은 건 좋다고 바로 말해 줘서 관계가 밝아져요.', 미: '집밥과 쉬는 시간을 함께 아끼며 편안한 일상을 만들어요.', 신: '새로운 곳과 재미있는 계획을 먼저 꺼내 일상을 환기해 줘요.', 유: '살림과 일정을 깔끔하게 챙겨 생활을 정돈해 줘요.', 술: '한번 내 편이 되면 어떤 상황에서도 곁을 지켜 줘요.', 해: '내 이야기를 끝까지 들어 주고 해 보라고 등을 밀어 줘요.' };
  var BR_TIP = { 자: '속마음 꺼낼 시간을 따로 만들어 주세요. 안 물어보면 끝까지 말 안 해요.', 축: '말이 적어도 행동을 보세요. 이 사람 마음은 말 말고 행동으로 와요.', 인: '중요한 결정은 "같이 정하자"고 먼저 못 박아 두세요. 안 그러면 혼자 정해 와요.', 묘: '서운한 일은 그날 바로 가볍게 풀어 주세요. 하루 넘기면 한 달 가요.', 진: '각자 맡을 영역을 미리 나눠 두세요. 선이 없으면 간섭이 시작돼요.', 사: '대답을 재촉하지 마세요. 기다려 주면 진심이 나오고, 재촉하면 벽이 나와요.',
    오: '감정이 올라오면 "10분 뒤에 얘기하자"를 둘만의 규칙으로 정해 두세요.', 미: '작은 결정은 기한을 정해 같이 내리세요. 미룬 결정이 그대로 서운함이 돼요.', 신: '중요한 약속은 글로 남겨 두세요. 말은 진심인데 일정이 자주 바뀌는 사람이에요.', 유: '지적보다 고마운 점을 먼저 말하기로 둘이 정하세요. 순서만 바꿔도 싸움이 확 줄어요.', 술: '믿음이 쌓일 시간을 넉넉히 주세요. 서두르면 의심만 늘어요.', 해: '함께 할 일의 마감과 선을 미리 정해 두세요. 편한 게 길어지면 흐지부지돼요.' };
  // 배우자 자리에 앉은 힘 → 어떤 사람과 인연이 닿기 쉬운지
  var SPOUSE_TG = { 비견: '친구처럼 동등하게 지내는 사람', 겁재: '나와 지지 않고 겨루는 활발한 사람', 식신: '먹고 쉬는 일상을 편안하게 아끼는 사람', 상관: '말이 많고 솔직하게 표현하는 사람', 편재: '넓게 움직이며 일을 크게 벌이는 사람',
    정재: '꼼꼼하게 살림과 돈을 챙기는 사람', 편관: '강단 있고 나를 긴장하게 만드는 사람', 정관: '반듯하고 맡은 일에 책임감 있는 사람', 편인: '자기 세계가 뚜렷하고 생각이 깊은 사람', 정인: '나를 보살피고 품어 주는 사람' };
  function partnerOf(H) {
    var sd = H.sd, male = sd.gender === 'M', grp = male ? '재성' : '관성', el = sd.groupEl[grp], day = sd.pillars.day, br = day.ko.charAt(1), tg = day.branchTG, g = sd.groups[grp] || 0, from = 'day';
    // 2026-12-06 예측 배우자 인상(동물상)은 「맞는 일주」 장의 잘 맞는 사람 1위 인상과 같게 — 같은 장 묶음에서 '배우자는 사슴상'인데 사슴상이 부딪힘 최하점으로 나오던 문제
    var dayBr = br;
    try { var top = H.M && H.ch && H.M.compatDayPillars(H.ch); var tb = top && top[0] && String(top[0].ganzhiK || '').charAt(1); if (tb && FACE[tb]) { br = tb; from = 'top'; } } catch (e) {}
    return { male: male, grp: grp, el: el, br: br, dayBr: dayBr, from: from, tg: tg, face: FACE[br] || FACE.자, share: g, slot: 'spouse:' + br + ':' + (male ? 'F' : 'M') };
  }
  // 2026-12-05 연애 지수 요약(엔진 문장)을 생활 말로, 같은 요약이 여러 해에 나오면 다른 문장으로 돌려 쓴다
  var LOVE_SUM = [
    [/활발하지만 변동도 큰/, ['만남과 연락은 늘어요. 대신 마음이 하루에도 몇 번씩 오르내려요.', '인연이 들고 나는 해예요. 들어온다고 다 붙잡지 마세요.', '설렘이 많은 만큼 관계도 출렁여요. 이 해의 확신은 반만 믿으세요.']],
    [/활발하지만 안정성은 낮은/, ['만남은 느는데, 오래 가려면 공이 더 드는 해예요.', '연락하고 만날 일은 많아요. 관계가 자리 잡기까지 시간이 걸릴 뿐이에요.', '사람은 많이 만나요. 마음을 정하는 게 어려울 뿐이죠.']],
    [/활발하고 안정성도/, ['만남도 많고 관계도 자리 잡기 좋은 해예요. 이런 해는 흔치 않아요.', '새 인연이든 지금 인연이든 한 걸음 깊어지기 좋은 해예요. 미루면 아까워요.', '마음을 주고받기 편한 해예요. 고백도 약속도 이때가 제일 덜 어려워요.']],
    [/조용하고 안정적으로/, ['요란한 만남은 없어요. 대신 지금 곁의 사람과 조용히 다지기 좋은 해예요.', '새 만남은 적어요. 있는 관계가 편안하게 깊어지는 해예요.', '조용히 믿음을 쌓기 좋은 해예요. 화려하진 않아도 남는 게 있어요.']],
    [/변동 신호가 큰/, ['관계에 변화가 오기 쉬운 해예요. 큰 결정은 감정이 가라앉은 뒤에 하세요.', '만남과 이별 소식이 생기기 쉬운 해예요. 감정이 센 날 보낸 문자가 제일 오래 남아요.', '관계의 모양이 바뀌기 쉬운 해예요. 붙잡을지 놓을지, 한쪽은 정해야 해요.']],
    [/뚜렷한 쏠림이 없는/, ['연애 쪽으로 크게 터지는 건 없는 해예요. 가만있으면 정말 아무 일도 안 생겨요.', '들뜨지도 가라앉지도 않는 해예요. 들어온 소개 한 번을 받느냐 마느냐가 차이를 만들어요.', '관계가 평소대로 흘러가요. 바뀌길 바란다면 내가 먼저 움직여야 해요.']]];
  function loveSum(t, cnt) { t = String(t || ''); for (var i = 0; i < LOVE_SUM.length; i++) if (LOVE_SUM[i][0].test(t)) { var n = cnt[i] = (cnt[i] || 0) + 1; return LOVE_SUM[i][1][(n - 1) % LOVE_SUM[i][1].length]; } return yo(t); }
  // 2026-12-05 갈등 줄이 위 성격 카드(BR_TRAIT 단점)를 그대로 되풀이하지 않게 생활 장면으로 따로 씀
  var BR_CLASH = { 자: '속마음을 말 안 하고 눈치로만 넘기다가, 나중에 "왜 그때 말 안 했어"로 터져요.', 축: '고집끼리 부딪히면 둘 다 안 물러서요. 냉전이 일주일 가는 것도 우스워요.', 인: '누가 운전대를 잡을지를 두고 자존심 싸움이 돼요.', 묘: '말 한마디에 상처받고, 그걸 몇 달 뒤에 다시 꺼내요.', 진: '"내 일에 왜 끼어들어"가 싸움의 첫 문장이 되기 쉬워요.', 사: '속을 다 안 보여 줘서, 상대는 벽 앞에 선 기분이 들어요.', 오: '둘 다 감정이 앞서면 말이 빨라지고, 치약 뚜껑 하나로 큰 싸움이 나요.', 미: '결정을 미루다 서운함이 쌓이고, 어느 날 한꺼번에 터져요.', 신: '약속이 자꾸 바뀌면, 상대는 어느 순간 기대 자체를 접어요.', 유: '지적이 날카로워지면 상대는 잔소리로 듣고 입을 닫아요.', 술: '의심이 한번 생기면 잘 안 풀려요. 같은 얘기로 세 번째 싸우고 있다면 그거예요.', 해: '편한 대로 미루다 할 일의 선이 흐려지고, 집안일·돈 문제로 터져요.' };
  S.deep_spouse = function (H) {
    var P = partnerOf(H), sd = H.sd, M = H.M, out = [], t = BR_TRAIT[P.br] || BR_TRAIT.자, vibe = VIBE[P.el] || VIBE.토, partner = P.male ? '아내(여자친구)' : '남편(남자친구)';
    out.push(scene(sec('dp-hero', cap('미래 연인 · 배우자 추정') + '<p class="lead">태어난 날에 깃든 <b>배우자 자리</b>와, 내 사주에서 <b>' + (P.male ? '아내' : '남편') + ' 인연을 뜻하는 기운</b>을 겹쳐 읽은 <b>상징적 추정</b>이에요.' + (P.from === 'top' ? ' 인상은 「맞는 사람」 순위에서 나와 가장 잘 맞는 날에 태어난 사람의 모습으로 골랐어요.' : '') + ' 사주만으로 사람의 얼굴이나 직업을 알 수는 없어서, 닮은 인상의 "경향"으로 재미있게 읽어 주세요.</p>' +
      fig(H, P.slot, 'spouse', P.face[0], '') + '<h3 class="dp-h">' + esc(P.face[0]) + ' · ' + esc(vibe[0]) + '</h3><p class="lead">' + esc(P.face[1]) + '</p>' +
      basis('<p class="dp-note">' + esc('배우자 자리: 일지 ' + P.dayBr + (P.tg ? '(' + P.tg + ')' : '') + ' · 배우자별: ' + P.grp + '(' + P.el + (EL_HJ && EL_HJ[P.el] ? EL_HJ[P.el] : '') + ') ' + Math.round(P.share || 0) + '% · 인상은 ' + (P.from === 'top' ? '잘 맞는 일주 1위(' + P.br + ')의 동물' : '일지 동물') + ', 분위기·직업·만남 장소는 배우자별 오행으로 골랐어요.') + '</p>'))));
    var jobs = (JOBS_BY_EL[P.el] || JOBS_BY_EL.토).map(function (j, i) { return [j, clamp(46 - i * 9 + (P.share > 20 ? 6 : 0), 8, 60)]; });
    var meets = (MEET[P.el] || MEET.토).map(function (m, i) { return [m, clamp(52 - i * 14, 10, 60)]; });
    var age = P.el === '수' || P.el === '금' ? [['연상', 40], ['동갑', 35], ['연하', 25]] : P.el === '화' || P.el === '목' ? [['연하', 42], ['동갑', 33], ['연상', 25]] : [['동갑', 40], ['연상', 32], ['연하', 28]];
    out.push(scene(sec('', cap('이런 사람일 가능성이 높아요') + '<div class="dp-grid2"><div class="dp-card"><h4>풍기는 분위기</h4><p>' + esc(vibe[1]) + '</p></div><div class="dp-card"><h4>함께 지내면</h4><p class="dp-pl">＋ ' + esc(BR_GOOD[P.br] || t[0]) + '</p><p class="dp-mi">→ ' + esc(BR_TIP[P.br] || t[1]) + '</p></div></div>' +
      '<h4 class="dp-sh">추정 직업군</h4><div class="dp-bars">' + jobs.map(function (j) { return bar(j[0], j[1] * 1.6, { text: '' }); }).join('') + '</div><h4 class="dp-sh">나이 차이</h4><div class="dp-bars">' + age.map(function (a) { return bar(a[0], a[1] * 2, { text: '' }); }).join('') + '</div><h4 class="dp-sh">만날 가능성이 높은 곳</h4><div class="dp-bars">' + meets.map(function (m) { return bar(m[0], m[1] * 1.6, { text: '' }); }).join('') + '</div>')));
    // 만날 시기 후보: 앞으로 10년 세운 중 연애 지수가 높은 해(엔진 evaluateDomainLuck)
    var yrs = []; try { M.seunRange(H.ch, H.sd.nowYear, H.sd.nowYear + 9).forEach(function (x) { var d; try { d = M.evaluateDomainLuck(H.ch, x, 'seun'); } catch (e) { } if (d && d.love) yrs.push({ y: x.year, gz: M.gzNameK(x), s: d.love.score, band: d.love.band, sum: d.love.summary }); }); } catch (e) { }
    yrs.sort(function (a, b) { return b.s - a.s; });
    if (yrs.length) out.push(scene(sec('', cap('인연이 움직이는 시기 후보') + '<p class="dp-lead2">앞으로 10년 중 연애 지수(관계 활동·궁합 적합도·안정성을 합친 값)가 높은 해예요. 새로 만나는 해이기도 하고, 이미 있는 관계가 깊어지는 해이기도 해요.</p><div class="dp-bars">' + yrs.slice(0, 3).map(function (y, i) { return bar((i + 1) + '순위 · ' + y.y + '년', y.s, { text: y.s + '점', color: '#D9869A' }); }).join('') + '</div><ul class="dp-ul">' + (function () { var lc = {}; return yrs.slice(0, 3).map(function (y) { return '<li><b>' + y.y + '년</b> — ' + esc(loveSum(y.sum || y.band, lc)) + '</li>'; }).join(''); })() + '</ul>' +
      basis('<p class="dp-note">' + esc('세운 연애 지수(evaluateDomainLuck): ' + yrs.slice(0, 3).map(function (y) { return y.y + '년 ' + y.gz + ' ' + y.s + '점'; }).join(' · ')) + '</p>'))));
    var dayHits = (sd.clashes || []).filter(function (c) { return (c.members || []).indexOf('day') >= 0; });
    out.push(scene(sec('', cap('솔직하게, 부딪힐 수 있는 부분') + '<div class="dp-pc"><div class="dp-con" style="grid-column:1/-1"><h4>이 사람과 갈등이 생기기 쉬운 점</h4><ul><li><span>' + esc(BR_CLASH[P.br] || soft(t[1]).replace(/[.]$/, '') + '. 이런 면 때문에 섭섭함을 쌓아 두면 한 번에 터지기 쉬워요.') + '</span></li><li><span>' + (dayHits.length ? '배우자 자리를 흔들거나 긁는 기운이 사주 안에 있어요. 이사·이직처럼 생활의 자리가 바뀔 때마다 관계도 같이 흔들리고, 그 긴장이 되풀이돼요.' : '배우자 자리를 크게 흔드는 기운은 없어요. 대신 서로 생활 속도가 달라서 생기는 서운함은 있어요.') + '</span></li></ul></div></div><p class="dp-note">내가 먼저 할 일: 서운함은 쌓아 두면 이자가 붙어요. 그때그때 한 문장으로 말하세요.</p>' +
      basis('<p class="dp-note">' + esc('근거 · 일지 ' + P.dayBr + (P.tg ? ' (' + P.tg + ')' : '') + ' · 일지가 걸린 충·형: ' + (dayHits.map(function (c) { return c.name || c.type; }).filter(Boolean).join(' · ') || '없음')) + '</p>'))));
    return { title: '미래 연인 · 배우자 추정', sub: P.face[0] + ' · ' + vibe[0], scenes: out };
  };

  // ───────── 자식운: 부모의 시주를 관계 방식으로 읽는다 ─────────
  // 전통 자녀성 참고: 淵海子平 論子息 (남명 관살·여명 식상). 수·성별·건강·출산 시기는 추정하지 않는다.
  // https://zh.wikisource.org/zh-hant/淵海子平大全#論子息
  var CHILD_TG = {
    비견: ['자율을 존중하는 동반형', '아이의 선택을 한 사람의 의견으로 듣고 함께 경험하는 힘이 있어요.', '내가 해 본 방식이 정답이 되는 순간, 아이의 다른 속도가 고집으로 보이기 시작해요.', '함께 정할 규칙과 아이가 혼자 선택할 일을 구분해 주세요.'],
    겁재: ['경험을 함께 넓히는 활동형', '아이와 함께 시도하고 밖에서 경험을 넓히는 데 적극적으로 참여할 수 있어요.', '같이 하자는 게 많아질수록 아이는 쉬거나 거절할 틈을 잃어요.', '활동을 정하기 전에 참여할지 먼저 묻고, 거절할 수 있는 선택지도 남겨 두세요.'],
    식신: ['일상의 안정으로 돌보는 양육형', '식사·놀이·생활 리듬처럼 매일 반복되는 돌봄을 차분하게 이어 가는 힘을 살릴 수 있어요.', '편하게 해 주려다 아이가 직접 해 볼 일까지 대신 끝내 버리기 쉬워요.', '생활의 바탕은 챙기되 아이가 직접 마무리할 작은 일 하나는 남겨 두세요.'],
    상관: ['질문과 표현을 키우는 대화형', '왜 그런지 묻고 감정을 말하게 해 주는 방식으로 아이의 표현을 넓힐 수 있어요.', '설명이 길어지고 틀린 점을 바로 고쳐 주다 보면, 아이는 말을 꺼내기도 전에 답부터 듣게 돼요.', '아이의 말을 끝까지 듣고, 조언은 필요한지 먼저 물은 뒤 한 가지씩 전해 주세요.'],
    편재: ['경험과 가능성을 열어 주는 지원형', '여러 경험을 접하게 하고 새로운 기회를 찾아 주는 지원을 살릴 수 있어요.', '"좋은 기회니까 이것도" 하다 보면 일정·비용·기대가 한꺼번에 불어나요.', '새 활동을 더하기 전에 아이의 흥미와 가족의 시간·비용 한도를 함께 확인해 보세요.'],
    정재: ['생활의 기반을 지키는 계획형', '돌봄의 비용과 일정을 꾸준히 챙기고 예측 가능한 생활 기반을 만드는 힘을 살릴 수 있어요.', '계획은 완벽한데 아이는 그 계획대로 안 자라요. 그때 조급해지는 쪽은 부모예요.', '지킬 생활 기준은 단순하게 두고, 바뀔 수 있는 일정에는 여유를 남겨 두세요.'],
    편관: ['보호와 책임을 먼저 세우는 보호형', '위험을 살피고 필요한 경계를 분명히 세우는 보호 역할을 맡을 수 있어요.', '걱정이 커지면 확인이 잦아지고, 아이 귀에는 그게 믿음보다 감시로 들려요.', '안전과 관련된 기준은 명확히 설명하고, 안전한 범위 안에서는 결정권을 돌려주세요.'],
    정관: ['공정한 기준으로 이끄는 원칙형', '약속과 책임의 기준을 일관되게 보여 주어 안정적인 관계를 만드는 힘을 살릴 수 있어요.', '옳은 행동만 강조하면, 아이는 실수한 날 부모에게 말을 안 하게 돼요.', '행동의 기준과 감정에 대한 공감을 나눠 말하고, 규칙의 이유를 함께 설명해 주세요.'],
    편인: ['개별 관심을 깊이 살피는 관찰형', '아이마다 다른 관심과 반응을 세밀하게 관찰하고 혼자 몰입하는 시간을 지켜 줄 수 있어요.', '관찰이 지나치면 작은 반응에도 의미를 붙이고, 일어나지 않은 일까지 미리 걱정해요.', '추측한 마음을 사실로 말하지 않고, 지금 필요한 도움을 직접 물어보세요.'],
    정인: ['배움과 정서를 받쳐 주는 지지형', '안심하고 배우며 질문할 수 있도록 정서적·학습적 바탕을 받쳐 주는 힘을 살릴 수 있어요.', '도와주려다 아이가 실패해 볼 기회까지 막고, 답을 대신 정해 버리기 쉬워요.', '답을 주기 전에 아이가 시도한 방법을 묻고, 다시 해 볼 시간을 남겨 두세요.']
  };
  var CHILD_GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 정재: '재성', 편재: '재성', 정관: '관성', 편관: '관성', 정인: '인성', 편인: '인성' };
  function childProfile(H) {
    var sd = H.sd, hp = sd.pillars && sd.pillars.hour, known = !!(sd.birth && sd.birth.hourKnown && hp), star = sd.gender === 'F' ? '식상' : '관성';
    if (!known) return { known: false, star: star, basis: '태어난 시간 미상 · 시주 해석 보류' };
    var cell = H.ch.cells && H.ch.cells.hour || {}, hidden = (cell.hidden || []).map(function (h) { return { stem: H.M.STEM_K[h.s], tg: h.tg, label: h.label }; }), type = CHILD_TG[hp.branchTG] ? hp.branchTG : hp.stemTG, group = CHILD_GROUP[type] || '인성';
    var rels = (H.ch.relations || []).filter(function (x) { return (x.members || []).indexOf('hour') >= 0; });
    var tags = [hp.stemTG, hp.branchTG].concat(hidden.map(function (h) { return h.tg; })), visible = tags.some(function (t) { return CHILD_GROUP[t] === star; });
    return { known: true, hour: hp.ko, stemTG: hp.stemTG, branchTG: hp.branchTG, hidden: hidden, type: type, group: group, style: CHILD_TG[type] || CHILD_TG.정인, star: star, visible: visible, stage: hp.unseong, relations: rels.map(function (x) { return { type: x.type, name: x.name, members: x.members }; }), slot: 'children:' + group + ':' + (sd.gender === 'F' ? 'F' : 'M') };
  }
  // 자녀궁의 십성은 실제 아이의 사주 대신, 자녀와 관계를 맺는 장면의 모티프로 쓴다.
  var CHILD_PORTRAIT = {
    비견: ['자기 생각이 분명한 아이', '좋아하는 것과 싫어하는 것을 또렷하게 말하고, 직접 해 보아야 납득하는 아이의 모습이 그려져요.', '선택할 여지를 받으면 스스로 목표를 정하고 끝까지 책임지는 방향으로 성장할 가능성을 이야기할 수 있어요.', '부모가 답을 먼저 정하면 작은 선택도 주도권 다툼으로 번질 수 있어요.'],
    겁재: ['사람 속에서 도전하는 아이', '친구와 어울리고 새로운 놀이에 뛰어들며, 지기 싫어하는 마음도 드러내는 아이의 모습이에요.', '함께 도전하는 경험 속에서 추진력과 협동을 배우고, 사람들을 움직이는 강점을 펼칠 수 있어요.', '다른 아이와 비교하거나 승패만 강조하면 경쟁심이 앞서 자기 속도를 놓칠 수 있어요.'],
    식신: ['좋아하는 일을 꾸준히 즐기는 아이', '만들고 놀고 익히는 과정을 즐기며, 익숙한 일상 안에서 자기 재주를 차곡차곡 쌓는 모습이에요.', '충분히 반복할 기회를 받으면 손으로 만드는 일이나 표현 활동에서 자신만의 솜씨를 키워 갈 수 있어요.', '부모가 서두르며 결과를 재촉하면 즐기던 일도 평가받는 숙제처럼 느낄 수 있어요.'],
    상관: ['질문이 많고 표현이 선명한 아이', '왜 그래야 하는지 묻고, 남들과 다른 답이나 새로운 방법을 내놓는 아이의 모습이 그려져요.', '질문을 받아 주고 표현할 통로를 열어 주면 자기 생각을 말과 창작으로 펼치는 방향으로 성장할 수 있어요.', '말대꾸로만 받아들이면 서로 설명하기보다 반박하는 관계가 될 수 있어요.'],
    편재: ['세상 경험에 호기심이 많은 아이', '낯선 장소와 사람에게 관심을 보이고, 재미있는 기회를 발견하면 먼저 움직여 보는 모습이에요.', '여러 경험을 스스로 고르고 돌아볼 수 있다면 넓은 시야와 현실 감각을 함께 키워 갈 수 있어요.', '흥미가 옮겨 갈 때마다 부모가 계획을 더하면 경험이 지나치게 많아져 한 가지를 깊이 해 볼 여유가 줄어들 수 있어요.'],
    정재: ['차분하게 자기 몫을 챙기는 아이', '정해진 약속을 기억하고, 작은 일도 순서대로 마무리하면서 안정감을 얻는 아이의 모습이에요.', '과정의 성실함을 인정받으면 생활을 스스로 관리하고 맡은 일을 꾸준히 이어 가는 강점을 펼칠 수 있어요.', '실수까지 모두 점검하면 잘해야 한다는 부담 때문에 새 시도를 망설일 수 있어요.'],
    편관: ['도전 앞에서 힘을 내는 아이', '어려운 과제에도 승부욕을 보이고, 자기 힘으로 넘어서려는 모습이 자식 자리에서 그려져요.', '도전의 크기를 함께 조절하면 용기와 책임감을 살리며 어려운 상황에 대응하는 힘을 키워 갈 수 있어요.', '강하게 밀어붙이는 양육과 만나면 서로 버티며 힘겨루기를 할 수 있어요.'],
    정관: ['약속과 인정을 소중히 여기는 아이', '규칙과 역할을 이해하려 하고, 믿고 맡겨 주는 말에 힘을 얻는 아이의 모습이에요.', '성과뿐 아니라 노력과 마음도 인정받으면 신뢰를 쌓고 공동체에서 자기 역할을 해내는 방향으로 성장할 수 있어요.', '착한 아이여야 한다는 기대가 커지면 속상한 마음을 숨기고 부모가 바라는 답만 말할 수 있어요.'],
    편인: ['자기만의 관심을 깊이 파는 아이', '혼자 생각하거나 독특한 관심사에 오래 몰입하며, 낯선 상황에서는 먼저 지켜보는 모습이에요.', '자기 방식으로 탐색할 시간을 받으면 남들이 지나치는 것을 발견하고 관심 분야를 깊이 익히는 강점을 펼칠 수 있어요.', '조용함을 무관심으로 보거나 남들과 같은 방식을 요구하면 자기 세계를 설명하기 어려워질 수 있어요.'],
    정인: ['배우고 마음을 나누는 아이', '익숙한 사람에게 질문하고 이야기를 나누며, 안심할 수 있는 관계 안에서 배움을 넓히는 모습이에요.', '정서적 지지와 직접 해 볼 기회가 함께 주어지면 배운 것을 자기 것으로 만들고 다른 사람도 돌보는 힘을 키울 수 있어요.', '부모가 대신 결정하고 해결해 주는 일이 많아지면 혼자 시도할 때 주저할 수 있어요.']
  };
  S.deep_children = function (H) {
    var p = childProfile(H), out = [], sd = H.sd;
    var note = '부모의 사주에서 아이 자리를 바탕으로 그려 본 자녀상과 관계의 가능성이에요. 실제 아이의 성격과 미래를 확인한 결과는 아니에요. 자녀 수·아들딸·시기는 아래 「솔직하게, 자녀는 생길까」에서 옛 방식의 경향으로만 짚어요.';
    if (!p.known) return { title: '자식운 · 내 자식 자리의 모습', sub: '시간 미상 · 구체적인 자녀상 해석 보류', scenes: [scene(sec('', cap('어떤 아이의 모습이 그려질까') + '<p class="lead">태어난 시간이 없어 자식 자리의 구체적인 모습을 고르기 어려워요. 출생 시간을 확인하면 어떤 성향의 자녀상이 그려지고, 부모와 어떤 장면에서 가까워지거나 부딪힐 수 있는지 더 구체적으로 풀어 볼 수 있어요.</p><p class="dp-note">' + esc(note) + '</p>')), scene(sec('', cap('이미 자녀가 있다면 먼저 볼 것') + '<p class="lead">아이가 스스로 고르는 일, 오래 즐기는 활동, 속상할 때 보이는 반응부터 살펴보세요. 그 모습이 실제 아이를 이해하는 출발점이에요.</p>'))] };
    var st = p.style, child = CHILD_PORTRAIT[p.type] || CHILD_PORTRAIT.정인, surface = CHILD_PORTRAIT[p.stemTG] || child;
    var tension = p.relations.some(function (r) { return /충|형|해|파|원진/.test(r.type); });
    var bond = p.relations.some(function (r) { return /합/.test(r.type); });
    out.push(scene(sec('dp-hero', cap('내 자식 자리에는 어떤 아이가 그려질까') + fig(H, p.slot, 'children', child[0], '') + '<h3 class="dp-h">' + esc(child[0]) + '</h3><p class="lead">' + esc(child[1]) + '</p><p class="dp-note">' + esc(note) + '</p>')));
    out.push(scene(sec('', cap('겉으로 보이는 모습과 가까이서 보는 모습') + '<p class="lead">' + esc(p.stemTG === p.type ? '아이 자리의 겉모습과 속모습에 같은 성향이 거듭 보여요. ' + child[0] + '의 모습을 중심으로 이야기를 풀어 볼 수 있어요.' : '겉으로는 ' + surface[0] + '의 모습이 먼저 보이지만, 가까이 지내는 일상에서는 ' + child[0] + '의 모습도 함께 그려져요. 한 가지 성격으로만 정리하기보다 두 모습을 함께 이해하는 관계가 될 수 있어요.') + '</p><p class="lead">' + esc('부모인 ' + who(H) + '에게는 ' + st[0] + '의 양육 방식이 관계의 한 축으로 그려져요. 아이의 성향과 나의 돌봄 방식이 만나는 지점을 함께 살펴봐요.') + '</p>')));
    out.push(scene(sec('', cap("어떤 방향으로 자랄 가능성이 있을까요") + '<p class="lead">' + esc(child[2]) + '</p><p class="lead">' + esc(sd.strength.band === '신약' ? '부모가 모든 지원을 혼자 떠안기보다 주변의 도움을 함께 쓰는 조건에서 아이가 자기 시도를 이어 갈 여유를 만들 수 있어요.' : sd.strength.band === '신강' ? '부모가 이끄는 힘이 큰 만큼, 아이가 정한 목표도 함께 존중하면 부모의 추진력과 아이의 자율성이 서로 힘을 보탤 수 있어요.' : '꾸준한 생활 기준과 바꿔 볼 여지를 함께 두면 아이가 안정감 속에서 자기 관심을 넓히는 장면을 기대해 볼 수 있어요.') + '</p><p class="dp-note">학업 성적이나 직업·성공 여부를 미리 정하는 풀이가 아니에요.</p>')));
    out.push(scene(sec('', cap('부모와 아이 사이에 생길 수 있는 장면') + '<div class="dp-pc"><div class="dp-pro"><h4>가까워지는 방향</h4><p class="lead">' + esc(st[1]) + '</p></div><div class="dp-con"><h4>부딪힐 수 있는 지점</h4><p class="lead">' + esc(child[3] + ' ' + st[2]) + '</p></div></div><p class="lead">' + esc(tension && bond ? '서로 많이 관여하고 힘이 되어 주면서도, 선택과 생활 기준에서는 의견이 엇갈리는 관계로 그려 볼 수 있어요. 가까운 사이일수록 아이의 몫과 부모의 몫을 구분하는 일이 도움이 돼요.' : tension ? '생활 방식이나 선택을 조정하는 과정에서 의견 차이가 두드러지는 장면을 그려 볼 수 있어요. 그것을 아이의 잘못으로 정하기보다 서로 다른 속도를 확인하는 대화가 필요해요.' : bond ? '부모와 아이가 서로의 일에 관심을 갖고 함께 움직이는 장면이 그려져요. 가까운 만큼 아이가 혼자 선택하고 경험할 공간도 남겨 두는 편이 좋아요.' : '아이 자리의 신호만으로 가까움이나 갈등의 정도를 정하기는 어려워요. 아이의 실제 반응을 보며 도움과 자율의 균형을 맞춰 가세요.') + '</p>')));
    out.push(scene(sec('', cap('이 가능성을 좋은 관계로 키우려면') + '<p class="lead">' + esc(st[3]) + '</p><p class="lead">이번 주에는 아이가 고를 일 하나를 남겨 두고, 선택한 이유를 끝까지 들어 보세요. 잘했는지부터 평가하기보다 무엇이 재미있었고 어려웠는지 묻는 대화로 이어 가세요.</p>' + basis('<p class="dp-note">' + esc('원국 전체의 일간 ' + sd.dayMaster.stem + sd.dayMaster.el + ' · 월주 ' + sd.pillars.month.ko + ' · ' + __jo(sd.strength.band, '을', '를') + ' 함께 참고했습니다. 자녀궁은 ' + p.hour + ' 시주이며 시간 ' + p.stemTG + ', 시지 본기 ' + __jo(p.branchTG, '을', '를') + ' 이야기의 모티프로 읽었습니다. 자녀성 ' + __jo(p.star, '은', '는') + ' 시주에 ' + (p.visible ? '확인됩니다.' : '뚜렷하지 않지만 자녀가 없다는 뜻은 아니에요.')) + '</p><p class="dp-note">' + esc('지장간: ' + (p.hidden.map(function (h) { return h.stem + '(' + h.tg + ')'; }).join(' · ') || '자료 없음') + ' · 관계: ' + (p.relations.map(function (r) { return r.name; }).join(' · ') || '직접 참여 관계 없음')) + '</p>'))));
    return { title: '자식운 · 내 자식 자리의 모습', sub: child[0] + ' · 성장 가능성 · 부모와의 관계', scenes: out };
  };
  R.ChildReading = { profile: childProfile, TG: CHILD_TG, GROUP: CHILD_GROUP, PORTRAIT: CHILD_PORTRAIT };
  // 2026-12-16 결혼·독신·자녀 솔직 판정(marriage-verdict.js, 만세력과 같은 판정): 배우자 장·자식 장 첫 장면 뒤에 쉬운 말로 끼운다
  (function () {
    var MV = function (H, part) { var X = root.MantraMarriage; if (!X) return ''; try { var v = X.build(H.M, H.ch, H.sd); return v ? X.plainHtml(v, { part: part, basis: basis }) : ''; } catch (er) { return ''; } };
    [['deep_spouse', 'marry'], ['deep_children', 'child']].forEach(function (a) { var f0 = S[a[0]]; if (!f0) return;
      S[a[0]] = function (H) { var r = f0.apply(this, arguments), h = MV(H, a[1]); if (r && r.scenes && h) r.scenes.splice(1, 0, scene(sec('', h))); return r; }; });
  })();

  // ───────── 일주 궁합 후보 ─────────
  S.deep_ilju = function (H) {
    var M = H.M, cd = M.compatDayPillars(H.ch), ca = M.compatAttraction(H.ch, 'opposite'), out = [];
    var good = cd.slice(0, 5), bad = cd.slice().sort(function (a, b) { return a.score - b.score || b.risk - a.risk; }).slice(0, 5);
    var mutual = ca.slice().sort(function (a, b) { return (b.attract.mutual || 0) - (a.attract.mutual || 0); }).slice(0, 5);
    // 상대 일주의 일지(배우자 인상과 같은 12지 동물상)를 얼굴 이미지로 쓴다. 이미지가 없으면 한자 자리표시.
    var face = function (x) { var br = String(x.ganzhiK || '').charAt(1), f = FACE[br]; return f ? fig(H, 'spouse:' + br + ':' + (H.sd.gender === 'M' ? 'F' : 'M'), 'spouse', f[0], 'dp-thumb dp-ithumb') + '<span class="dp-iface">' + esc(f[0]) + '</span>' : ''; };
    // 2026-12-04 엔진 근거 문장(만세력용 명리 용어)을 고객 화면용 쉬운 말로 바꾼다. 못 바꾸는 전문 문장은 뺀다
    var GRP_SAY = { 비겁: '나와 같은 기운이라 생각과 속도가 비슷해요', 식상: '내가 마음을 표현하고 챙겨 주게 되는 사이예요', 재성: '내가 이끌고 챙기는 사이예요', 관성: '나를 다잡아 주는 사이예요', 인성: '나를 받쳐 주고 채워 주는 사이예요' };
    var HIT_SAY = { 원진: '밉다가도 끌리는 사이라, 이유 없는 서운함이 쌓이기 쉬워요', 충: '함께 있으면 생활 리듬과 자리가 자주 흔들리고 바뀌기 쉬워요', 형: '서로 긁으며 다듬는 마찰이 생겨, 말에 상처가 남기 쉬워요', 파: '다 된 계획이 마지막에 어긋나기 쉬워요', 해: '가까울수록 사소한 오해가 쌓이기 쉬워요', 귀문: '서로의 예민한 곳을 건드려 신경이 곤두서기 쉬워요' };
    var cut = function (s) { s = String(s || ''); var m;
      if ((m = /\((비겁|식상|재성|관성|인성)\) 기운입니다/.exec(s))) return GRP_SAY[m[1]];
      if (/필요(한|로 하는) 기운/.test(s)) return '내게 부족한 기운을 채워 줘요';
      if (/이미 많거나 꺼리는|이미 많은 오행을 더 키울/.test(s)) return '이미 많은 기운을 더 키워 부담이 될 수 있어요';
      if (/지장간.*공급/.test(s)) return '속에 품은 기운이 내게 필요한 힘을 보태 줘요';
      if ((m = /(원진|귀문|충|형|파|해)(?:\([^)]*\))? — /.exec(s))) return HIT_SAY[m[1]];
      if (/^더운의 기후 치우침을 (크게 )?맞춰/.test(s)) return '내 사주의 뜨거운 기운을 식혀 줘서, 곁에 있으면 마음이 차분해져요';
      if (/^추운의 기후 치우침을 (크게 )?맞춰/.test(s)) return '내 사주의 찬 기운을 데워 줘서, 곁에 있으면 마음이 풀려요';
      if (/기후 치우침을 (크게 )?맞춰/.test(s)) return '내 사주의 덥거나 찬 쏠림을 알맞게 맞춰 줘요';
      if (/기후 치우침을 더 키웁/.test(s)) return '내 사주의 덥거나 찬 쏠림을 더 키워, 함께 있으면 쉽게 지칠 수 있어요';
      if (/균형 면에서 원국의 부족한 곳을 채워/.test(s)) return '내 사주에 모자란 힘을 채워 줘요';
      if (/균형 면에서 원국의 쏠림을 키우/.test(s)) return '이미 많은 쪽 힘을 더 키워 한쪽으로 쏠리게 해요';
      if (/온도·습도.*맞춰/.test(s)) return '서로의 온도를 맞춰 주는 사이예요';
      if (/온도·습도.*키웁/.test(s)) return '한쪽으로 치우친 기운을 더 키워요';
      if (/원국 구조와 잘 맞물/.test(s)) return '내 사주 구조와 잘 맞물려요';
      if (/결속·연결/.test(s)) return '서로 끌어당기는 연결이 있어요';
      if (/뚜렷한 끌림 신호가 적/.test(s)) return '뚜렷하게 끌리는 점은 적어요';
      if (/[一-鿿]|십성|일간|일지|용신|지장간|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성|육합|삼합|반합/.test(s)) return '';
      return s.replace(/입니다$/, '이에요').replace(/합니다$/, '해요').replace(/습니다$/, '어요'); };
    var whys = function (list, k) { var seen = whys.u || {};   /* 2026-12-04: 한 목록(TOP 5) 안에서 앞 카드가 쓴 이유는 다시 쓰지 않는다 */ return (list || []).map(cut).filter(function (t) { if (!t || seen[t]) return false; seen[t] = 1; return true; }).slice(0, k || 2).join(' · '); };
    // 쉬운 말로 바꾼 이유의 원문(명리 근거)은 장면 끝 접기에 모은다
    var raw = function (list, get) { var h = (list || []).map(function (x) { var r = (get(x) || []).slice(0, 3); return r.length ? '<p class="dp-note">' + esc(x.ganzhiK + '일주(' + x.ganzhi + '): ' + r.join(' / ')) + '</p>' : ''; }).join(''); return basis(h); };
    // 일주 한 줄 설명 + 같은 일주 유명인(ilju-data.js)
    // 2026-12-06 일주별 사람 특징(ilju-traits.js): 평소 모습·가까워지면·잘 지내려면. 같은 일주가 다른 목록에 또 나오면 한 줄로 줄인다
    var infoSeen = {}, trait = function (x) { var Tr = R.IljuTraits && R.IljuTraits.get(x.ganzhiK); if (!Tr) return ''; if (infoSeen[x.ganzhiK]) return '<p class="dp-itrait-again">' + esc(x.ganzhiK + '일 사람은 위에서 소개했어요.') + '</p>'; infoSeen[x.ganzhiK] = 1;
      return '<div class="dp-itrait">' + [['평소 모습', Tr.p], ['가까워지면', Tr.r], ['잘 지내려면', Tr.t]].map(function (a) { return '<p class="rk-line"><span class="rk-k2">' + a[0] + '</span>' + esc(a[1]) + '</p>'; }).join('') + '</div>'; };
    var info = function (x) { var I = R.IljuInfo && R.IljuInfo.get(x.ganzhiK); return I ? '<p class="dp-idesc">' + esc(I.d) + '</p>' + trait(x) + '<div class="dp-ifam" role="note"><span class="dp-ifam-label">이 날에 태어난 유명인</span><span class="dp-ifam-names">' + I.f.map(function (name) { return '<span class="dp-ifam-person">' + esc(name) + '</span>'; }).join('<span class="dp-ifam-sep" aria-hidden="true"> · </span>') + '</span></div>' : trait(x); };
    var row = function (x, score, sub, color, why) { return '<div class="dp-ilju"><div class="dp-iname">' + face(x) + '<b>' + esc(x.ganzhiK) + '일</b><small>이 날 태어난 사람</small></div><div class="dp-iscore">' + bar('', score, { cls: 'dp-slim', color: color, text: score + '점' }) + '<small>' + esc(sub) + '</small></div>' + info(x) + (why ? '<p class="dp-iwhy"><span class="rk-k2">나와는</span>' + esc(why) + '</p>' : '') + '</div>'; };
    out.push(scene(sec('', cap('잘 맞는 사람 · 서로 끌리는 사람 · 부딪히기 쉬운 사람') + '<p class="lead">상대의 생년월일시는 모르니, 사람이 태어나는 날을 <b>60가지 종류</b>(갑자일·을축일…)로 나눠 전부 ' + esc(who(H)) + ' 사주와 맞대어 점수를 냈어요. 태어난 날은 그 사람의 본바탕이라 큰 경향을 보기에 좋아요. 100점 만점이고, 순위를 보는 참고 점수예요.</p>' + basis('<p class="dp-note">60갑자 일주 전체를 compatDayPillars(잘 맞음·부딪힘)와 compatAttraction(끌림)으로 점수 냈어요. 동물상은 상대 일지의 12지 동물이에요.</p>'))));
    out.push(scene(sec('', cap('내게 잘 맞는 사람 TOP 5') + (whys.u = {}, good).map(function (x) { return row(x, x.score, x.type + ' · ' + (x.condition === '혼합' ? '장단점 섞임' : x.condition), '#5FBF9A', whys(x.reasons)); }).join('') + raw(good, function (x) { return x.reasons; }))));
    // 2026-12-06 색으로 한눈에: 둘 다 높으면 초록 '서로 강하게', 한쪽만 높으면 노랑, 둘 다 낮으면 빨강
    var mchip = function (a, b) { var hi = Math.min(a, b), d = a - b, k = hi >= 75 ? 'is-good' : Math.max(a, b) >= 75 ? 'is-mid' : 'is-warn', t = hi >= 75 ? '서로 강하게 끌리는 사이' : Math.max(a, b) < 75 ? '끌림이 천천히 자라는 사이' : d > 0 ? '내 쪽이 더 끌리는 사이' : '상대 쪽이 더 좋아하는 사이'; return '<p class="dp-mchip ' + k + '"><b>' + t + '</b>' + (hi >= 75 ? ' — 둘 다 75점이 넘어요.' : Math.max(a, b) < 75 ? ' — 둘 다 75점 아래예요.' : ' — ' + Math.abs(d) + '점 차이예요.') + '</p>'; };
    out.push(scene(sec('', cap('서로 끌리는 사람 TOP 5') + '<p class="dp-lead2">잘 맞는 것과 끌리는 것은 달라요. 여기는 <b>마음이 움직이는 정도</b>예요. 내가 끌리는 점수와 상대가 나를 좋아할 점수를 같이 보여 드려요.</p>' + (whys.u = {}, mutual).map(function (x) { var a = x.attract; return '<div class="dp-ilju"><div class="dp-iname">' + face(x) + '<b>' + esc(x.ganzhiK) + '일</b><small>이 날 태어난 사람</small></div><div class="dp-iscore">' + bar('내가 끌림', a.toThem.score, { cls: 'dp-slim', color: '#D9869A', text: a.toThem.score + '점' }) + bar('나를 좋아함', a.toMe.score, { cls: 'dp-slim', color: '#E6B866', text: a.toMe.score + '점' }) + mchip(a.toThem.score, a.toMe.score) + '</div>' + info(x) + (function (w) { return w ? '<p class="dp-iwhy"><span class="rk-k2">나와는</span>' + esc(w) + '</p>' : ''; })(whys(a.reasons)) + '</div>'; }).join('') + raw(mutual, function (x) { return x.attract.reasons; }))));
    out.push(scene(sec('', cap('부딪히기 쉬운 사람 TOP 5') + '<p class="dp-lead2">나쁜 사람이라는 뜻이 아니라, <b>서로 속도와 기운이 달라 마찰이 생기기 쉬운</b> 조합이라는 뜻이에요. 알고 만나면 맞춰 갈 수 있어요.</p>' + (whys.u = {}, bad).map(function (x) { return row(x, x.score, x.type + ' · ' + (x.condition === '혼합' ? '장단점 섞임' : x.condition), '#ea6b5f', whys(x.cautions) || whys(x.reasons, 1)); }).join('') + raw(bad, function (x) { return (x.cautions || []).concat(x.reasons || []); }))));
    whys.u = null;
    return { title: '잘 맞는 사람 · 끌리는 사람 · 부딪히기 쉬운 사람', sub: '60가지 태어난 날을 모두 견줘 고른 후보', scenes: out };
  };

  // ───────── 전생 ─────────
  var ROLE = { 비겁: { 목: '두레패를 이끌던 마을의 접장', 화: '불같은 성미로 의병을 모으던 장정', 토: '마을 장정들의 우두머리', 금: '의리로 사람을 지키던 호위무사', 수: '포구의 뱃사공 무리를 이끌던 사람' },
    식상: { 목: '글방에서 글을 가르치던 학자', 화: '장터에서 사람을 웃기던 연희패', 토: '손맛이 이름난 요리사·도공', 금: '쇠를 다루던 이름난 대장장이', 수: '밤마다 이야기를 풀던 이야기꾼' },
    재성: { 목: '약초·목재를 다루던 상인', 화: '비단과 등불을 팔던 장사꾼', 토: '곡물과 땅을 거래하던 객주', 금: '금은방·환전을 하던 상인', 수: '포구에서 배로 물건을 사고팔던 상인' },
    관성: { 목: '향교에서 일하던 서리', 화: '밤길을 지키던 포도청 관리', 토: '고을을 다스리던 향리·이장', 금: '성을 지키던 무관', 수: '말과 문서를 다루던 역관·밀사' },
    인성: { 목: '서당을 열던 훈장', 화: '사찰의 승려이자 제사를 맡던 사람', 토: '명당 자리를 보던 풍수가', 금: '법과 율을 가르치던 율사', 수: '병을 보고 길흉을 짚던 의원·점술가' } };
  var HOMEWORK = { 비겁: '혼자 버티는 것과 함께 가는 것의 균형', 식상: '재능을 제대로 표현하고 말을 다듬는 일', 재성: '돈과 현실을 다루면서 욕심을 다스리는 일', 관성: '책임과 규칙 속에서도 나를 잃지 않는 일', 인성: '배운 것을 행동으로 옮기는 일' };
  var PAST_SCENE = {
    목: ['숲 끝의 작은 마을', '비에 젖은 나무 냄새가 골목에 머물던 아침'], 화: ['등불이 늦게까지 켜지던 성문 안 거리', '장터의 마지막 등불이 꺼지기 직전'],
    토: ['논과 오래된 돌담 사이의 마을', '추수가 끝난 들판에 찬 바람이 불던 저녁'], 금: ['돌로 쌓은 성벽 아래 거리', '첫눈이 성벽의 틈을 하얗게 메우던 날'], 수: ['물길과 나루터를 끼고 선 마을', '안개가 나루터의 배들을 가리던 새벽']
  };
  var PAST_PLOT = {
    비겁: ["어릴 때부터 혼자 잘되는 일보다 함께 버티는 일이 눈에 띄었어요. 먹을 것이 넉넉하지 않은 날에도 자기 몫을 조금 떼어 친구에게 건넸어요. 어른들은 손해 보는 버릇이라고 했지만 그에게는 누군가 곁에 남는다는 사실이 더 중요했어요.", "일이 생기면 사람들은 자연스럽게 그분을 찾았어요. 처음에는 힘을 보태는 것으로 충분했어요. 그러나 맡은 일이 늘어날수록 모두의 기대를 등에 지고 혼자 결정하는 날도 많아졌어요. 어느 겨울, 함께 일하던 벗이 조용히 말했어요. “네가 다 정하면, 우리는 네 곁에 서 있을 뿐이야.”", "그 말을 듣고도 한동안 화가 났어요. 자신이 얼마나 애썼는지 아무도 모른다고 생각했어요. 하지만 빈 작업터에 혼자 남은 밤, 가장 아팠던 것은 일이 틀어진 사실보다 벗의 자리가 비었다는 사실이었어요. 다음 날 그는 사람들을 불러 자기 계획 대신 각자의 생각부터 물었어요."],
    식상: ["어릴 적 그는 버려진 물건에서도 쓸모를 찾아냈어요. 깨진 그릇 조각으로 무늬를 만들고, 어른들이 흘려 말한 이야기를 자기 말로 바꾸어 동생들에게 들려주곤 했어요. 잘했다는 칭찬보다 사람들이 잠시 웃는 얼굴이 오래 기억에 남았어요.", "솜씨가 알려지자 찾아오는 사람이 늘었어요. 그는 누구보다 오래 일했고 자기 방식이 옳다는 자신감도 커졌어요. 어느 날 오래된 손님이 완성된 물건을 한참 바라보다 말했어요. “훌륭하네요. 그런데 제가 부탁한 것은 조금 다른 것이었어요.”", "처음에는 그 말이 자기 재주를 무시하는 것처럼 들렸어요. 며칠 뒤 다시 찾아온 손님은 서툰 그림 한 장을 내밀었고, 그제야 자신이 보여 주고 싶은 것과 상대가 필요로 한 것이 다르다는 것을 깨달았어요. 그날부터 일을 시작하기 전에는 상대의 이야기를 좀 더 오래 듣게 되었어요."],
    재성: ["그는 어릴 때부터 장터에서 손이 오가는 모습을 유심히 지켜보았어요. 같은 물건도 누구에게 언제 건네느냐에 따라 값과 쓰임이 달라짐을 알게 되었어요. 처음 자기 손으로 번 작은 동전을 집에 가져왔을 때, 식탁 위에 놓인 따뜻한 한 끼가 세상을 배우는 이유가 되었어요.", "세월이 흘러 맡은 일과 거래가 늘어났지만, 장부의 숫자는 또렷했어도 집에서 나눈 말은 짧아졌어요. 어느 날 멀리 떠날 채비를 하면서 문턱에 앉은 가족에게 “돌아올 때 무엇을 가져다줄까요?”라고 물었더니, 상대는 물건 이름 대신 “저녁 한 번 같이 먹어요”라고 답했어요.", "그는 짐을 다 싸고도 한참 움직이지 못했어요. 다음 거래를 놓치는 일은 계산할 수 있었지만 함께하지 못한 시간의 가치는 장부 어디에도 적혀 있지 않았기 때문이에요. 그날은 출발을 하루 미루고 식탁에 앉았으며, 그 뒤로 그의 장부에는 돈으로 적을 수 없는 약속도 남기기 시작했어요."],
    관성: ["어릴 적 그는 어른이 한 약속을 오래 기억했어요. 약속이 지켜지는 집에서는 마음을 놓을 수 있었고, 말이 바뀌는 날에는 작은 일에도 긴장하곤 했어요. 자라서는 자신만큼은 믿고 맡길 수 있는 사람이 되겠다고 다짐했어요.", "책임 있는 자리에 오른 뒤 그는 규칙을 분명히 세웠어요. 덕분에 혼란은 줄었지만 사람들의 표정도 점점 굳어졌어요. 어느 날 늦게 도착한 젊은이가 사정을 설명하려 할 때, 그는 말을 끝까지 듣지 않고 정해진 벌부터 이야기했어요. 젊은이는 고개를 숙였고 그날 이후로 질문을 하지 않았어요.", "며칠 뒤 그는 그 젊은이가 매일 먼 곳에서 가족을 돌보고 돌아온다는 사실을 알게 되었어요. 규칙을 없애지는 않았지만, 사정을 먼저 듣고 함께 지킬 방법을 찾기 시작했어요. 사람들은 다시 그에게 말을 걸기 시작했고, 그는 빈틈없는 사람보다 믿고 이야기할 수 있는 사람이 되는 법을 배웠어요."],
    인성: ["어릴 때 그는 시끄러운 자리보다 누군가의 이야기를 듣는 시간을 더 좋아했어요. 남들이 놓친 말 한마디를 오래 기억했고, 이해되지 않는 것은 혼자서 되짚곤 했어요. 누군가 빌려준 낡은 기록 한 권은 익숙한 마을 밖에도 다른 세상이 있다는 것을 알려 주었어요.", "배움이 쌓이자 도움을 청하는 사람이 늘어났어요. 그는 답을 찾는 데는 익숙했지만, 막상 자기 선택 앞에서는 오래 망설였어요. 어느 저녁, 늘 조언을 구하던 사람이 되물었어요. “선생님은 정말 무엇을 하고 싶으신가요?” 그는 준비해 둔 말이 하나도 나오지 않았어요.", "그날 밤 그는 모아 둔 기록을 펼쳤다가 다시 덮었어요. 충분히 알게 된 뒤 움직이겠다는 생각 때문에 시작하지 못한 일이 너무 많음을 깨달았어요. 다음 날 작은 모임을 열어 자신이 배운 것을 사람들과 나누었는데, 완벽한 답은 없었지만 질문이 오가자 오래 혼자 품었던 생각들이 비로소 살아 움직였어요."]
  };
  // 이야기가 무슨 뜻인지 한 줄로: 읽기 전에 먼저 보여 준다.
  var LESSON = { 비겁: '혼자 다 짊어지던 사람이, 함께 가는 법을 배운 이야기', 식상: '보여 주고 싶은 것과 상대가 필요로 한 것이 다르다는 걸 배운 이야기', 재성: '장부에 적을 수 없는 시간의 값을 깨달은 이야기',
    관성: '규칙을 지키던 사람이, 사정을 먼저 듣는 법을 배운 이야기', 인성: '충분히 알 때까지 미루던 사람이, 먼저 나누며 움직인 이야기' };
  var POWER = { 비겁: '내 편을 모으고 스스로 버티는 힘', 식상: '재주와 말을 밖으로 내보내는 힘', 재성: '돈과 현실을 다루는 실속의 힘', 관성: '책임과 규칙으로 나를 단련하는 힘', 인성: '배우고 깊이 이해해 나를 채우는 힘' };
  var TAG_G = { 비겁: '버티는 힘', 식상: '재주와 표현', 재성: '실속', 관성: '책임감', 인성: '배움' };
  var ro = function (w) { w = String(w || ''); var c = w.charCodeAt(w.length - 1) - 0xAC00, f = c >= 0 && c < 11172 ? c % 28 : 0; return w + (f && f !== 8 ? '으로' : '로'); };
  // 2026-12-06 같은 12운성이어도 무대마다 3장·결말 장면이 갈라지게(무대 = 일간 오행)
  var TURN_IMG = { 목: '그날 밤 숲에서 불어온 바람이 오래도록 창을 두드렸어요.', 화: '그날 거리의 등불은 평소보다 늦게까지 꺼지지 않았어요.', 토: '그날 저녁 들판의 찬 바람이 돌담 사이를 오래 맴돌았어요.', 금: '그날 성벽 위에 내린 눈은 유난히 오래 녹지 않았어요.', 수: '그날 새벽 나루터의 안개는 평소보다 일찍 걷혔어요.' };
  var END_PLACE = { 목: '비 그친 숲길 끝 작은 집에서 ', 화: '등불이 하나둘 꺼져 가는 거리에서 ', 토: '추수 끝난 들판 곁 돌담 아래에서 ', 금: '눈 덮인 성문 곁에서 ', 수: '안개 걷힌 나루터에서 ' };
  // 결말의 마지막 감정: 사주에서 가장 약한 힘(그 생에서 끝내 채우지 못한 것)
  var LAST_FEEL = { 비겁: '끝내 기댈 벗 하나를 곁에 더 두지 못한 게 마음에 남았어요.', 식상: '하고 싶던 말을 다 꺼내 놓지 못한 게 마음에 남았어요.', 재성: '애쓴 만큼 제 몫을 챙기지 못한 게 마음에 남았어요.', 관성: '스스로 정한 약속 하나를 끝내 지키지 못한 게 마음에 남았어요.', 인성: '배우고 싶던 것을 끝까지 배우지 못한 게 마음에 남았어요.' };
  var HERO_SHORT = { '포구의 뱃사공 무리를 이끌던 사람': '뱃사공 우두머리', '사찰의 승려이자 제사를 맡던 사람': '승려', '밤길을 지키던 포도청 관리': '포도청 관리', '마을 장정들의 우두머리': '우두머리' };
  function topGroup(g) { g = g || {}; return Object.keys(g).sort(function (a, b) { return g[b] - g[a]; })[0]; }
  function weakGroup(sd, top) { if (sd.weakestGroup && sd.weakestGroup !== top) return sd.weakestGroup; var g = sd.groups || {}; return Object.keys(g).sort(function (a, b) { return g[a] - g[b]; }).filter(function (k) { return k !== top; })[0]; }
  // 전생 장(timeline_self_36)의 주인공 하나: 화면 카드·네 장면·후킹·본문이 모두 이 값을 읽는다.
  function pastHero(sd) {
    if (!sd || !sd.dayMaster || !sd.groups) return null; var top = topGroup(sd.groups), el = sd.dayMaster.el; if (!ROLE[top] || !el) return null;
    var role = ROLE[top][el] || '이름 없는 사람', last = role.split(' ').pop(), short = HERO_SHORT[role] || (last === '사람' ? '그 사람' : last.split('·')[0]);
    return { top: top, el: el, role: role, short: short, weak: weakGroup(sd, top), setting: PAST_SCENE[el] || PAST_SCENE.토 };
  }
  // 장 첫 후킹: '전생의 나는 ○○였을 법해서, 지금도 …'
  var HOOK_G = { 비겁: '지금도 내 사람이 힘들면 내 일 제쳐 두고 먼저 나서요', 식상: '지금도 뭔가 만들어 보여 줄 때 눈빛이 달라져요', 재성: '지금도 뭘 보든 값부터 매기고 있어요', 관성: '지금도 한번 한 약속은 손해를 봐도 지켜요', 인성: '지금도 모르는 게 생기면 그냥 못 넘기고 끝까지 파요' };
  // 게시 문안(일간 강약 세 갈래 인물)을 대신하는 본문: 같은 주인공·같은 교훈(LESSON)으로
  var CORE_G = { 비겁: '흩어지려는 사람들 앞에 서서 함께 버티던 사람이었어요.', 식상: '손과 말로 없던 것을 만들어 사람들을 웃게 하던 사람이었어요.', 재성: '장터의 흐름을 읽고 거래로 살림을 일구던 사람이었어요.', 관성: '맡은 자리를 지키며 흔들리는 사람들 사이에 질서를 세우던 사람이었어요.', 인성: '사람들이 모르는 것을 물으러 찾아오던, 앎을 지키던 사람이었어요.' };
  var STR_G = { 비겁: ['흩어지려는 사람들을 한자리에 붙들어 두는 힘이었어요.', '혼자보다 함께 버틸 때 더 멀리 간다는 걸 몸으로 보여 줬고, 지금의 나에게도 내 사람을 모으는 같은 힘이 있어요.'],
    식상: ['손끝과 말끝으로 사람들 얼굴에 웃음을 만드는 힘이었어요.', '없던 것을 만들어 내는 재주가 사람을 불러 모았고, 지금의 나에게도 생각을 꺼내 모양으로 만드는 같은 힘이 있어요.'],
    재성: ['같은 물건이라도 누구에게 언제 필요한지 먼저 읽어 내는 힘이었어요.', '그 감각 덕분에 살림이 불었고, 지금의 나에게도 흐름을 읽고 실속을 챙기는 같은 감각이 있어요.'],
    관성: ['모두가 우왕좌왕할 때 기준을 세워 자리를 지키는 힘이었어요.', '그가 있는 동안 주변은 쉽게 흔들리지 않았고, 지금의 나에게도 맡은 일을 끝까지 책임지는 같은 힘이 있어요.'],
    인성: ['모르는 것을 묻는 사람에게 알맞은 답을 찾아 주는 힘이었어요.', '조용히 쌓은 앎이 누군가의 막힌 길을 열었고, 지금의 나에게도 배운 것을 내 것으로 소화하는 같은 힘이 있어요.'] };
  var RISK_G = { 비겁: ['모두의 몫을 챙기느라 정작 자기 속마음은 누구에게도 털어놓지 못한 점이었어요.', '지금도 "괜찮아, 내가 할게"를 하루에 몇 번씩 한다면, 그 아쉬움을 그대로 들고 온 거예요.'],
    식상: ['보여 주고 싶은 마음이 앞서 상대가 바란 것을 늦게 알아챈 점이었어요.', '지금도 열심히 했는데 반응이 시큰둥할 때가 있다면, 같은 자리에서 걸린 거예요.'],
    재성: ['장부를 채우는 동안 함께 먹는 저녁을 자꾸 뒤로 미룬 점이었어요.', '지금도 "이번 일만 끝나면" 하고 밀어 둔 약속이 있다면, 그게 같은 장면이에요.'],
    관성: ['규칙을 지키느라 사람의 사정을 끝까지 듣지 못한 날이 있었던 점이었어요.', '지금도 맞는 말을 했는데 분위기가 식었다면, 말의 순서가 틀렸던 거예요.'],
    인성: ['다 알게 될 때까지 기다리다 시작하지 못한 일이 많았던 점이었어요.', '지금도 "조금만 더 알아보고"가 입버릇이라면, 그 생의 숙제를 그대로 들고 온 거예요.'] };
  var APPLY_G = {
    비겁: ['혼자 끌어안은 일 하나를 골라 동료와 나눠 맡아 보세요. 함께 버티는 구조를 만들면 내 힘이 오래가요.', '중요한 결정을 혼자 내리기 전에 함께하는 사람의 생각부터 물어보세요. 내 편이 늘수록 일이 덜 흔들려요.', '비슷한 일을 하는 사람 두세 명과 일을 주고받는 작은 모임을 만들어 보세요. 혼자 버티던 시기에도 기댈 곳이 생겨요.'],
    식상: ['결과물을 내기 전에 요청한 사람이 정말 원하는 게 무엇인지 한 번 더 물어보세요. 내 재주가 상대의 필요와 맞을 때 평가가 달라져요.', '새 상품을 내기 전에 고객 세 명의 이야기를 먼저 들어 보세요. 보여 주고 싶은 것보다 찾는 것을 만들 때 오래 팔려요.', '작업을 시작하기 전에 의뢰인과 완성 모습을 예시로 먼저 맞춰 보세요. 고칠 일이 줄고 다시 찾는 의뢰가 늘어요.'],
    재성: ['성과를 챙기는 만큼 일주일에 한 번은 일찍 퇴근하는 날을 정해 두세요. 쉬는 날이 있어야 숫자를 보는 눈도 오래 맑아요.', '매출 장부 옆에 사람 장부를 하나 두고, 도움받은 사람과 챙길 사람을 적어 보세요. 오래 남는 거래는 결국 사람에게서 나와요.', '의뢰를 받을 때 일정표에서 쉬는 날부터 먼저 비워 두세요. 일이 몰리는 달에도 생활이 무너지지 않아요.'],
    관성: ['규칙을 말하기 전에 상대의 사정을 한 번 끝까지 들어 보세요. 기준은 그대로여도 따르는 사람의 마음이 달라져요.', '회사 규칙을 정할 때 함께 일하는 사람에게 불편한 점을 먼저 물어보세요. 함께 만든 규칙은 지키라고 말하지 않아도 지켜져요.', '계약 조건은 분명히 하되, 의뢰인의 사정을 들을 짧은 통화 시간을 정해 두세요. 믿고 이야기할 수 있는 사람이라는 평판이 다음 일을 불러와요.'],
    인성: ['오래 일하며 익힌 요령 하나를 팀 문서로 정리해 나눠 보세요. 글로 남긴 경험이 팀의 자산이 되고 내 실력도 눈에 보여요.', '준비가 덜 됐다고 느껴도 작은 상품이나 시범 판매로 먼저 내놓아 보세요. 고객의 반응이 다음에 배울 것을 알려 줘요.', '작업하며 배운 점을 한 달에 한 번 짧은 글로 공개해 보세요. 조용히 쌓은 실력이 눈에 띄면 먼저 연락 오는 의뢰가 늘어요.'] };
  var ACT_G = { 비겁: '이번 주 혼자 정하려던 일 하나를 함께하는 사람에게 먼저 물어보는 거예요. 내 계획보다 상대의 생각을 먼저 들으면, 곁에 남는 사람이 늘어요.', 식상: '이번 주 무언가를 만들거나 말하기 전에 상대에게 "어떤 게 필요해요?"라고 한 번 묻는 거예요. 같은 재주도 필요한 곳에 닿을 때 빛나요.', 재성: '이번 주 미뤄 둔 저녁 약속 하나를 먼저 잡는 거예요. 장부에 적히지 않는 시간이 결국 가장 오래 남아요.', 관성: '이번 주 지적하고 싶은 일이 생기면 사정을 먼저 한 번 물어보는 거예요. 기준을 지키면서도 믿고 말 걸 수 있는 사람이 될 수 있어요.', 인성: '이번 주 알고 있는 것 한 가지를 글이나 말로 한 사람에게 나눠 보는 거예요. 완벽하지 않아도 꺼내 놓는 순간 앎이 움직이기 시작해요.' };
  D.pastHero = pastHero;
  D.pastHook = function (sd) { var h = pastHero(sd); return h ? '전생의 나는 ' + jo(h.role, '이었을', '였을') + ' 법해서, ' + HOOK_G[h.top] : null; };
  // 게시 문안 행(title·strength·risk·reinforce·practice)을 같은 주인공으로 다시 만든다. reading-text.js 가 self_36 을 그릴 때 쓴다.
  D.pastRows = function (sd, name) {
    var h = pastHero(sd); if (!h) return null; var t = h.top, nm = name && String(name).trim() ? String(name).trim().slice(0, 40) + '님' : '', sh = h.short, ap = APPLY_G[t];
    return [{ role: 'title', text: (nm ? nm + ', ' : '') + '이 이야기 속 ' + jo(sh, '은', '는') + ' 바로 당신이에요. ' + CORE_G[t] },
      { role: 'strength', text: '이야기 속 ' + sh + '의 힘은 ' + STR_G[t][0] + ' ' + STR_G[t][1] },
      { role: 'risk', text: sh + '에게 남은 아쉬움은 ' + RISK_G[t][0] + ' ' + RISK_G[t][1] },
      { role: 'reinforce', text: '직장: ' + ap[0] + '\n사업: ' + ap[1] + '\n프리랜서: ' + ap[2] },
      { role: 'practice', text: '이야기를 현재로 옮기면, ' + ACT_G[t] }];
  };
  S.deep_past = function (H) {
    var sd = H.sd, g = sd.groups, top = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; })[0], el = sd.dayMaster.el;
    var role = (ROLE[top] || ROLE.비겁)[el] || '이름 없는 사람', ts = sd.twelveStages || {}, setting = PAST_SCENE[el] || PAST_SCENE.토, plot = PAST_PLOT[top] || PAST_PLOT.비겁;
    var turn = /절|목욕/.test(ts.day || '') ? "익숙한 방식에서 한 걸음 물러서 보고 나서야, 그는 자신이 놓치고 있던 것을 알아차렸어요." : /건록|제왕|관대/.test(ts.day || '') ? "가장 많은 일을 해내던 때, 그는 오래 가는 삶에는 힘만큼 여유도 필요하다는 것을 배웠어요." : "분주한 날들이 조금씩 잦아들자, 그는 큰 성과보다는 매일 반복할 수 있는 작은 선택을 남기기로 마음먹었어요.";
    // 2026-12-06 같은 12운성끼리도 갈라지게: 3장 전환은 무대(일간 오행)의 장소에서, 결말은 무대 장소 + 가장 약한 힘(남은 아쉬움)으로
    turn = turn + (TURN_IMG[el] ? ' ' + TURN_IMG[el] : '');
    var ending = /장생|태|양/.test(ts.hour || '') ? "이야기의 마지막에 그는 " + (END_PLACE[el] || '') + "새로 찾아온 이에게 자리를 내어 주었어요. 처음 자신이 배우던 날처럼, 서툰 손을 재촉하지 않고 기다렸어요." : /건록|제왕|관대/.test(ts.hour || '') ? "마지막 장면, 그는 " + (END_PLACE[el] || '') + "여전히 자기 일을 하고 있었어요. 다만 혼자 앞서 걷는 대신 곁에 선 사람들의 걸음에 맞추어 속도를 늦추었어요." : "마지막 장면, 그는 " + (END_PLACE[el] || '') + "오래 쓰던 물건을 정리하다 잠시 손을 멈추었어요. 끝내 해내지 못한 일도 있었지만, 돌아보면 혼자 남지 않으려 애썼던 날들이 더 선명했어요.";
    var lesson = LESSON[top] || LESSON.비겁, dm = sd.dayMaster.stem + '(' + el + ')';
    var out = [scene(sec('dp-hero', cap('전생 · 이걸 드라마로 풀어 본다면') + '<p class="lead">' + esc(setting[0] + '에 살던 ' + jo(role, '이에요.', '예요.')) + '</p>' + fig(H, 'past:' + top + ':' + el + ':' + (sd.gender === 'M' ? 'M' : 'F'), 'past', role, '') + '<h3 class="dp-h">' + esc(role + '의 이야기') + '</h3><p class="lead">' + esc('한 줄 요약 · ' + jo(lesson, '이에요.', '예요.')) + '</p><p class="dp-note">사주에서 읽은 성향을 바탕으로 지어낸 이야기예요. 실제 전생을 맞히는 것이 아니라, 지금의 강점과 숙제를 이야기로 풀어 본 거예요.</p>')),
      scene(sec('', cap("왜 이런 이야기가 나왔을까요") + '<p class="lead">' + esc('타고난 나의 바탕이 ' + (EL_LIFE[el] || '자연') + '의 기운이라, 이야기의 무대가 ' + ro(setting[0]) + ' 정해졌어요.') + '</p><p class="lead">' + esc('사주에서 가장 크게 자리 잡은 힘은 ' + jo(POWER[top] || '균형을 찾는 힘', '이에요.', '예요.') + ' 그래서 주인공의 직업과 성격이 그쪽으로 정해졌어요.') + '</p>' + basis('<p class="dp-note">' + esc('일간 ' + dm + ' → 배경 · 가장 큰 십성 묶음 ' + top + ' ' + Math.round(g[top] || 0) + '% → 직업·성격 · 일지 12운성 ' + (ts.day || '-') + ' → 3장 전환 · 시지 12운성 ' + (ts.hour || '-') + ' → 결말') + '</p>'))),
      scene(sec('', cap('1장 · 처음 세상을 배우던 때') + '<p class="lead">' + esc(setting[1] + ", 한 아이가 집 밖으로 나섰어요. " + plot[0]) + '</p>')),
      scene(sec('', cap('2장 · 익숙한 삶에 생긴 균열') + '<p class="lead">' + esc(ro(role) + " 살아가던 시절의 이야기예요. " + plot[1]) + '</p>')),
      scene(sec('', cap('3장 · 다른 선택을 하던 날') + '<p class="lead">' + esc(plot[2]) + '</p><p class="lead">' + esc(turn) + '</p>')),
      scene(sec('', cap('결말과 이번 생에 남길 질문') + '<p class="lead">' + esc(ending) + '</p><p class="lead">' + esc('이 장면을 지금의 삶에 겹쳐 보면, ' + (HOMEWORK[top] || '균형을 찾는 일') + '이라는 질문이 남아요. 닮은 장면이 있다면 이번에는 어떤 선택을 해 보고 싶은가요?') + '</p>'))];
    return { title: '전생의 모습', sub: role + '의 드라마', scenes: out };
  };

  /* ═════ 2026-11-09 운명 기록 카드(dossier): 미래 배우자 · 전생 ═════
     구성: 일주 카드(한자·납음·네 기둥·핵심 사실) → 서사 한 단락 → 운명의 말 → (초상) → 첫 장면 한 줄 → ✦ 항목 목록 → 점수 막대 → 태그.
     값은 모두 사주(일지·배우자성·가장 큰 십성·12운성·신살)에서 규칙으로 고른 상징 해석이다. 실존 인물(연예인 닮은꼴 등)은 쓰지 않는다. */
  var FD_COLOR = D.EL_COLOR || { 목: '#5E9E78', 화: '#D0634A', 토: '#BC9C62', 금: '#AEB9C6', 수: '#4A7AB5' };
  var GZ_S = '甲乙丙丁戊己庚辛壬癸', GZ_B = '子丑寅卯辰巳午未申酉戌亥';
  var NAEUM = ['해중금 海中金', '노중화 爐中火', '대림목 大林木', '노방토 路傍土', '검봉금 劍鋒金', '산두화 山頭火', '간하수 澗下水', '성두토 城頭土', '백랍금 白蠟金', '양류목 楊柳木', '천중수 泉中水', '옥상토 屋上土', '벽력화 霹靂火', '송백목 松柏木', '장류수 長流水', '사중금 沙中金', '산하화 山下火', '평지목 平地木', '벽상토 壁上土', '금박금 金箔金', '복등화 覆燈火', '천하수 天河水', '대역토 大驛土', '차천금 釵釧金', '상자목 桑柘木', '대계수 大溪水', '사중토 沙中土', '천상화 天上火', '석류목 石榴木', '대해수 大海水'];
  var ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'], STEM_COLOR = ['푸른', '푸른', '붉은', '붉은', '누런', '누런', '하얀', '하얀', '검은', '검은'];
  var CH_EL = { '甲': '목', '乙': '목', '丙': '화', '丁': '화', '戊': '토', '己': '토', '庚': '금', '辛': '금', '壬': '수', '癸': '수', '寅': '목', '卯': '목', '巳': '화', '午': '화', '辰': '토', '戌': '토', '丑': '토', '未': '토', '申': '금', '酉': '금', '亥': '수', '子': '수' };
  // 납음의 그림 뜻(본문용): 이름·한자는 근거 접기에만
  var NAEUM_LIFE = ['바닷속에 잠긴 쇠', '화로 속에서 달궈지는 불', '큰 숲의 나무', '길가의 흙', '칼끝처럼 벼린 쇠', '산꼭대기의 불', '골짜기 시냇물', '성벽 위의 흙', '하얗게 빛나는 쇠', '바람에 흔들리는 버드나무', '샘에서 솟는 물', '지붕 위의 흙', '하늘을 가르는 벼락불', '사철 푸른 소나무', '길게 흐르는 강물', '모래 속에 숨은 쇠', '산 아래 번지는 불', '들판의 나무', '담벼락의 흙', '얇게 편 금박', '어둠을 밝히는 등잔불', '하늘에서 내리는 비', '큰길의 흙', '비녀와 팔찌의 쇠', '뽕나무', '큰 시냇물', '모래 속의 흙', '하늘의 햇빛', '석류나무', '큰 바다'];
  function gzInfo(hz) { var s = GZ_S.indexOf(hz.charAt(0)), b = GZ_B.indexOf(hz.charAt(1)); if (s < 0 || b < 0) return null; var i = ((6 * s - 5 * b) % 60 + 60) % 60; return { naeum: NAEUM[i >> 1], naeumLife: NAEUM_LIFE[i >> 1], animal: STEM_COLOR[s] + ' ' + ANIMAL[b] }; }
  function jo(w, a, b) { w = String(w || ''); var ch = w.replace(/[^가-힣]+$/, '').slice(-1); if (!ch) return w + a; return w + (((ch.charCodeAt(0) - 0xAC00) % 28) ? a : b); }
  function firstSentence(s) { s = String(s || ''); var m = /^.*?[.!?](?=\s|$)/.exec(s); return m ? m[0] : s; }
  // 2026-12-05 본문 카드는 쉬운 말(타고난 나·바탕·품은 기운·흐름·별명), 기둥 표·한자·용어 원문은 근거 접기(basis)로
  function dayCardParts(H, line) {
    var FO = R.FactOnce, chId = D.chapter ? D.chapter() : '';
    if (FO && FO.own && chId && H.sd && !FO.own(H.sd, 'blk:daycard', chId)) { var d0 = (H.sd.pillars || {}).day || {}, i0 = gzInfo(String(d0.hanja || '')) || {};
      return { open: '<div class="fd-card fd-mini"><h3 class="fd-ilju"><b>' + esc(String(d0.ko || '')) + '</b><span>태어난 날</span></h3><p class="fd-sub">' + esc([i0.animal, i0.naeumLife].filter(Boolean).join(' · ')) + '</p>' + (line ? '<p class="fd-line">' + esc(line) + '</p>' : ''),
        basis: '<p class="dp-note">' + esc((d0.ko || '') + '일주 ' + String(d0.hanja || '') + (i0.naeum ? ' · 납음 ' + i0.naeum : '')) + '</p>' }; }
    var sd = H.sd, P = sd.pillars || {}, d = P.day || {}, hz = String(d.hanja || ''), info = gzInfo(hz) || {}, ts = sd.twelveStages || {}, ss = sd.sinsal12 || {};
    var cols = [['hour', '시주'], ['day', '일주'], ['month', '월주'], ['year', '연주']].map(function (k) {
      var p = P[k[0]], h = p && p.hanja ? String(p.hanja) : '';
      var cell = function (ch, tg) { return '<div class="fd-gz" style="--c:' + (FD_COLOR[CH_EL[ch]] || '#777') + '"><small>' + esc(tg || '') + '</small><b>' + esc(ch || '?') + '</b></div>'; };
      return '<div class="fd-col' + (k[0] === 'day' ? ' is-day' : '') + (p ? '' : ' is-none') + '"><p>' + k[1] + '</p>' + cell(h.charAt(0), k[0] === 'day' ? '일간(나)' : p && p.stemTG) + cell(h.charAt(1), p && p.branchTG) + '<em>' + esc(p ? (ts[k[0]] || '') : '시각 미상') + '</em></div>';
    }).join('');
    var uniq = function (x, i, a) { return x && a.indexOf(x) === i; };
    var hid = (d.hidden || []).map(function (x) { return x.stem + '(' + x.tg + ')'; }).join(' · '), stars = (sd.specialStars || []).filter(function (x) { return x.pillar === 'day'; }).map(function (x) { return x.name; }), allStars = [ss.day].concat(stars).filter(uniq);
    var dm = sd.dayMaster || {}, facts = [['나를 뜻하는 글자(일간)', dm.stem ? dm.stem + '(' + dm.hanja + ') · ' + dm.el + '(' + EL_HJ[dm.el] + ')' : ''], ['내가 앉은 자리(일지)', d.ko ? d.ko.charAt(1) + ' · ' + (d.branchTG || '') : ''], ['그 안에 숨은 기운(지장간)', hid], ['그 자리의 힘 단계(12운성)', ts.day || ''], ['붙은 별(신살)', allStars.join(' · ')], ['납음', info.naeum || '']].filter(function (x) { return x[1]; });
    var easy = [['타고난 나', STEM_LIFE[dm.stem] || ''], ['내가 딛고 선 바탕', TG_LIFE[d.branchTG] || ''], ['속에 품은 기운', (d.hidden || []).map(function (x) { return TG_SHORT[x.tg]; }).filter(uniq).join(' · ')],
      ['태어난 날의 리듬', (D.UN_NAME && D.UN_NAME[ts.day]) || STAGE_LIFE[ts.day] || ''], ['타고난 별명', allStars.map(function (x) { return STAR_SHORT[x]; }).filter(uniq).slice(0, 5).join(' · ')]].filter(function (x) { return x[1]; });
    return { open: '<div class="fd-card"><p class="fd-k">내가 태어난 날 · DAY PILLAR</p><h3 class="fd-ilju"><b>' + esc(d.ko || '') + '</b><span>태어난 날</span></h3><p class="fd-sub">' + esc([info.animal, info.naeumLife].filter(Boolean).join(' · ')) + '</p>' +
      '<dl class="fd-facts">' + easy.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' + (line ? '<p class="fd-line">' + esc(line) + '</p>' : ''),
      basis: '<div class="fd-grid">' + cols + '</div><dl class="fd-facts">' + facts.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' };
  }
  function dayCard(H, line) { var p = dayCardParts(H, line); return p.open + basis(p.basis) + '</div>'; }
  function dossier(o) {
    return '<div class="fd"><p class="fd-kick">' + esc(o.kicker) + '</p><h3 class="fd-title">' + esc(o.title) + '</h3><p class="fd-eng">' + esc(o.eng) + '</p>' + o.card +
      (o.story ? '<blockquote class="fd-story">' + esc(o.story) + '</blockquote>' : '') + (o.oracle ? '<div class="fd-oracle"><p class="fd-ok">운명의 말</p><p>' + esc(o.oracle) + '</p></div>' : '') + (o.figure || '') +
      (o.headline ? '<p class="fd-head">' + esc(o.headline) + '</p>' : '') + '<ul class="fd-list">' + o.items.filter(function (x) { return x[1]; }).map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ul>' +
      (o.score ? '<div class="fd-score"><p><b>' + esc(o.score.label) + '</b></p><p class="fd-num"><strong>' + o.score.value + '</strong> / 100</p><span class="fd-track"><i style="width:' + o.score.value + '%"></i></span>' + (o.score.note ? '<small>' + esc(o.score.note) + '</small>' : '') + '</div>' : '') +
      (o.tags && o.tags.length ? '<div class="fd-tags">' + o.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') + (o.basis ? basis(o.basis) : '') + '</div>';
  }
  var BODY_EL = { 목: '키가 크고 길쭉한 선, 마른 듯 단단한 체형', 화: '중간 키에 탄력 있는 체형, 움직임이 경쾌한 편', 토: '평균 키에 어깨와 골격이 듬직한 체형', 금: '군살 없이 반듯한 체형, 자세가 곧은 편', 수: '부드러운 곡선의 유연한 체형, 손끝이 고운 편' };
  var OMEN_EL = { 목: '새로 배우기 시작한 일이나 모임이 생겨요', 화: '사람 만날 일이 갑자기 늘고 연락이 잦아져요', 토: '오래 알던 사람에게서 소개 이야기가 나와요', 금: '미뤄 둔 정리가 끝나고 생활이 한결 단정해져요', 수: '이동·여행 계획이 생기고 낯선 곳에 갈 일이 늘어요' };
  var HOBBY_EL = { 목: '산책·식물 가꾸기·독서 모임처럼 천천히 자라는 취미', 화: '공연·사진·SNS처럼 보여 주고 나누는 취미', 토: '요리·캠핑·집 꾸미기처럼 생활을 채우는 취미', 금: '운동 기록·정리·악기처럼 실력이 쌓이는 취미', 수: '여행·영화·음악처럼 감정을 흘려보내는 취미' };
  var GIFT_EL = { 목: '책이나 화분, 손편지', 화: '함께 갈 공연 티켓이나 향수', 토: '직접 만든 음식이나 오래 쓸 생활용품', 금: '시계·액세서리처럼 단정한 물건', 수: '여행지에서 고른 작은 기념품이나 음반' };
  var SEASON_EL = { 목: '봄 · 새잎이 돋고 바람이 맑은 날', 화: '초여름 · 해가 길고 저녁이 따뜻한 날', 토: '환절기 · 날씨가 바뀌는 즈음의 포근한 날', 금: '가을 · 하늘이 높고 공기가 서늘한 날', 수: '겨울 · 비나 눈이 오는 조용한 날' };
  var WED_TG = { 비견: '친구처럼 동등하게, 각자 몫을 나누는 결혼', 겁재: '함께 도전하며 키워 가는, 활동적인 결혼', 식신: '먹고 쉬는 일상을 아끼는, 편안한 결혼', 상관: '대화가 많고 표현이 솔직한, 생동감 있는 결혼', 편재: '함께 벌고 쓰며 넓게 사는, 실속 있는 결혼', 정재: '계획을 세워 차곡차곡 쌓는, 안정적인 결혼', 편관: '서로를 지키며 버티는, 단단한 결혼', 정관: '약속과 역할이 분명한, 반듯한 결혼', 편인: '각자의 시간을 존중하는, 거리감 있는 결혼', 정인: '서로 돌보고 배우는, 따뜻한 결혼' };
  var EL_WORD = { 목: '청록', 화: '주홍', 토: '황토', 금: '은백', 수: '먹빛 남색' };
  var endS = function (t) { t = String(t || '').trim(); if (!t || /[.!?]$/.test(t)) return t; return jo(t, '이에요.', '예요.'); };
  var VIBE_WORD = { 목: '청량', 화: '화사', 토: '듬직', 금: '단정', 수: '깊은 감성' };
  var soft = function (t) { return String(t || '').replace(/하신 편입니다\./g, '한 편이에요.').replace(/으신 편입니다\./g, '은 편이에요.').replace(/편입니다\./g, '편이에요.').replace(/습니다\./g, '어요.').replace(/하시고/g, '하고').replace(/세시고/g, '세고').replace(/있으시고/g, '있고'); };
  S.dossier_spouse = function (H) {
    var P = partnerOf(H), sd = H.sd, t = BR_TRAIT[P.br] || BR_TRAIT.자, vibe = VIBE[P.el] || VIBE.토, meet = (MEET[P.el] || MEET.토)[0], tg = P.tg || '';
    var dayClash = (sd.clashes || []).some(function (c) { return (c.members || []).indexOf('day') >= 0; }), dayHap = (sd.combinations || []).some(function (c) { return (c.members || []).indexOf('day') >= 0; });
    var score = clamp(Math.round(62 + Math.min(P.share || 0, 30) * 0.6 + (dayHap ? 6 : 0) - (dayClash ? 8 : 0)), 52, 92), wed = WED_TG[tg] || WED_TG.정재;
    var line = SPOUSE_TG[tg] ? '배우자 자리에 앉은 기운으로 보면, ' + jo(SPOUSE_TG[tg], '과', '와') + ' 인연이 닿기 쉬워요.' : '배우자 자리에 앉은 기운으로 인연의 결을 읽었어요.', cardP = dayCardParts(H, line);
    var spouseWhy = '<p class="dp-note">' + esc('배우자 자리: 일지 ' + P.dayBr + (P.from === 'top' ? ' · 인상: 잘 맞는 일주 1위(' + P.br + ')' : '') + (tg ? '(' + tg + ')' : '') + ' · 배우자별: ' + P.grp + '(' + P.el + (EL_HJ && EL_HJ[P.el] ? EL_HJ[P.el] : '') + ') ' + Math.round(P.share || 0) + '% · 일지 합 ' + (dayHap ? '있음' : '없음') + ' · 일지 충 ' + (dayClash ? '있음' : '없음')) + '</p>';
    var story = '미래의 배우자는 ' + vibe[1] + '이에요. 두 사람의 관계는 ' + wed + '으로 이어지기 쉬워요.';   // 2026-12-06 성격은 아래 '성격 특징' 항목에만 // 2026-12-05 외모 묘사는 아래 항목에만(같은 문장 두 번 방지)
    var oracle = who(H) + '의 인연은 ' + vibe[0] + '를 가진 사람이에요. ' + '서로 다른 점을 고치려 드는 순간 싸움이 시작되고, 배우려 들면 오래 가요.';
    var items = [['외모 묘사', P.face[1]], ['키·체형', BODY_EL[P.el]], ['동물상', P.face[0]], ['예상 직업군', (JOBS_BY_EL[P.el] || []).join(' · ')], ['만나기 전 징조', OMEN_EL[P.el]], ['성격 특징', endS(soft(t[0])) + ' 다만 ' + endS(soft(t[1]))], ['취미와 관심사', HOBBY_EL[P.el]], ['받을 법한 선물', GIFT_EL[P.el]], ['만나는 계절과 날씨', SEASON_EL[P.el]]];
    var html = dossier({ kicker: '저승 명부 · 인연의 장', title: '미래 배우자', eng: 'DESTINED PARTNER', card: cardP.open + '</div>', basis: cardP.basis + spouseWhy, story: story, oracle: oracle, figure: fig(H, P.slot, 'spouse', P.face[0], 'fd-fig'), headline: '첫 만남 · ' + meet, items: items,
      score: { label: '사주 궁합 점수', value: score, note: '내 사주에 배우자 인연을 뜻하는 기운이 얼마나 있는지, 배우자 자리가 끌어당기는 기운을 받는지 흔들리는지를 보고 낸 참고 점수예요. 실제 상대와의 궁합은 두 사람의 사주를 함께 봐야 해요.' }, tags: [VIBE_WORD[P.el] || EL_NAME[P.el], P.face[0], SEASON_EL[P.el].split(' ')[0], (EL_NAME[P.el] || '') + '의 기운'] });
    return { title: '미래 배우자 · 인연 기록', sub: P.face[0], scenes: [scene(sec('fd-sec', html))] };
  };
  var ERA_EL = { 목: '조선 초기', 화: '조선 후기', 토: '고려 말', 금: '조선 중기', 수: '삼국 시대' };
  var CLASS_G = { 비겁: '평민 · 무리를 이끌던 삶', 식상: '평민 · 솜씨로 먹고살던 삶', 재성: '중인 · 장사로 일군 삶', 관성: '하급 관리 · 책임을 진 삶', 인성: '중인 · 글과 앎을 다루던 삶' };
  var BOND_G = { 비겁: '함께 버티던 동료. 서로 의지했지만 끝내 각자의 길로 흩어졌어요.', 식상: '그의 솜씨를 아껴 주던 단골. 끝내 마음을 다 전하지 못했어요.', 재성: '함께 장사를 일구던 동업자. 셈이 엇갈려 멀어졌어요.', 관성: '그가 지키려던 고을 사람들. 규칙과 사정 사이에서 마음이 오래 아팠어요.', 인성: '그에게 글을 배우던 제자. 떠나보낸 뒤에야 고마움을 알았어요.' };
  var TALENT_G = { 비겁: '사람을 모으고 끝까지 버티게 하는 힘', 식상: '손과 말로 없던 것을 만들어 내는 재주', 재성: '물건과 기회의 값을 알아보는 눈', 관성: '흔들리는 자리에서 질서를 세우는 힘', 인성: '남들이 지나친 것을 읽고 기억하는 머리' };
  var TRACE_EL = { 목: '그가 심은 나무 몇 그루와 고쳐 쓴 책', 화: '밤마다 밝혀 둔 등과 사람들이 기억하는 노래', 토: '오래 쓰인 돌담과 그릇 몇 점', 금: '손수 벼린 연장과 지켜 낸 성문', 수: '그가 남긴 뱃길과 전해 내려온 이야기' };
  var WAKE_G = { 비겁: '혼자 다 떠안고 버티다 누군가 손을 내밀어 줄 때', 식상: '내가 만든 것을 보고 누군가 진심으로 웃을 때', 재성: '돈보다 사람이 남았다는 걸 느낄 때', 관성: '규칙을 내려놓고 사정을 먼저 들어 줄 때', 인성: '머릿속에만 두던 것을 처음 행동으로 옮길 때' };
  // 2026-12-05 시련 항목이 아래 한 줄 풀이(LESSON)를 그대로 되풀이하지 않게 따로 씀
  var LIFE_LOG = { 비겁: '어려서부터 벗들과 몫을 나누며 자랐고, 어른이 되어서는 무리를 이끄는 자리에 섰어요.', 식상: '어려서부터 손재주로 이름이 났고, 어른이 되어서는 솜씨를 찾는 사람들 속에서 살았어요.', 재성: '어려서 장터에서 셈을 익혔고, 어른이 되어서는 거래를 늘려 살림을 일궜어요.', 관성: '어려서부터 약속을 무겁게 여겼고, 어른이 되어서는 고을의 규칙을 맡는 자리에 올랐어요.', 인성: '어려서부터 글과 이야기를 가까이했고, 어른이 되어서는 사람들이 묻고 찾는 사람이 되었어요.' };
  var TRIAL_G = { 비겁: '모두의 짐을 혼자 지다 지쳐 버린 일. 함께 나눠 드는 법을 그때 배웠어요.', 식상: '정성껏 만든 것이 상대의 바람과 어긋났던 일. 먼저 묻고 듣는 법을 그때 배웠어요.', 재성: '장부는 채웠는데 가족과의 시간이 비어 버린 일. 돈으로 살 수 없는 값을 그때 배웠어요.', 관성: '규칙을 앞세우다 사람의 사정을 놓친 일. 끝까지 들어 주는 법을 그때 배웠어요.', 인성: '다 알기 전까지 미루다 기회를 놓친 일. 아는 만큼 먼저 나누는 법을 그때 배웠어요.' };
  S.dossier_past = function (H) {
    var sd = H.sd, g = sd.groups, top = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; })[0], el = sd.dayMaster.el, ts = sd.twelveStages || {};
    var role = (ROLE[top] || ROLE.비겁)[el] || '이름 없는 사람', setting = PAST_SCENE[el] || PAST_SCENE.토, plot = PAST_PLOT[top] || PAST_PLOT.비겁;
    var line = '타고난 나의 ' + (EL_LIFE[el] || '자연') + ' 기운이 이야기의 무대를, 사주에서 가장 큰 ' + (POWER[top] || '힘') + '이 주인공의 삶을 정했어요.', cardP = dayCardParts(H, line);
    var ending = (/장생|태|양/.test(ts.hour || '') ? '새로 온 이에게 자리를 내어 주며, 처음 배우던 날을 떠올렸어요.' : /건록|제왕|관대/.test(ts.hour || '') ? '마지막까지 자기 일을 하며, 곁에 선 사람들의 걸음에 속도를 맞췄어요.' : '오래 쓰던 물건을 정리하며, 혼자 남지 않으려 애썼던 날들을 떠올렸어요.') + (LAST_FEEL[weakGroup(sd, top)] ? ' ' + LAST_FEEL[weakGroup(sd, top)] : '');   // 2026-12-06 가장 약한 힘으로 마지막 감정을 갈라 씀
    var items = [['흐르던 생의 기록', LIFE_LOG[top] || soft(firstSentence(plot[0]))], ['얽매인 전생의 인연', BOND_G[top]], ['생의 마감과 마지막 감정', ending], ['현생으로 이어진 업보', HOMEWORK[top] + '이 이번 생의 숙제로 남았어요.'], ['전생의 재능', TALENT_G[top] + '이에요. 이번 생에서도 그대로 이어져 있어요.'], ['가장 큰 시련과 배움', TRIAL_G[top]], ['후세에 남긴 흔적', TRACE_EL[el]], ['전생을 상징하는 색', EL_WORD[el] + ' · ' + (EL_NAME[el] || '') + '의 빛'], ['전생이 깨어나는 순간', WAKE_G[top]]];
    var html = dossier({ kicker: '저승 명부 · 전생의 장', title: '전생 모습 보기', eng: 'PAST LIFE VISION', card: cardP.open + '</div>', basis: cardP.basis + '<p class="dp-note">' + esc('사주 근거 · 일간 ' + sd.dayMaster.stem + '(' + el + ') → 배경 · 가장 큰 십성 묶음 ' + top + ' ' + Math.round(g[top] || 0) + '% → 직업·성격 · 일지 12운성 ' + (ts.day || '-') + ' · 시지 12운성 ' + (ts.hour || '-') + ' → 결말') + '</p>', story: setting[1] + ', ' + setting[0] + '에 ' + jo(role, '이', '가') + ' 살았어요. 아래는 그 사람의 한평생을 짧게 적은 기록이에요.', oracle: '이 이야기는 ' + LESSON[top] + '예요. 비슷한 장면, 이번 생에서도 이미 한 번은 겪었을 거예요. 이번엔 다른 선택을 할 차례예요.',
      headline: ERA_EL[el] + ' · ' + setting[0] + ' · ' + role + ' (' + CLASS_G[top] + ')', items: items, tags: [TAG_G[top], (EL_NAME[el] || '') + '의 기운', ERA_EL[el], STAGE_LIFE[ts.day] || ''].filter(Boolean) });
    return { title: '전생 모습 보기', sub: role, scenes: [scene(sec('fd-sec', html))] };
  };
  D.dossier = dossier; D.dayCard = dayCard;
})(typeof window !== 'undefined' ? window : globalThis);
