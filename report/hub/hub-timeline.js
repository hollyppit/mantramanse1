// 운명의 타임라인(#/timeline) — 태어난 순간 → 인생 전체의 흐름(대운) → 지금과 앞으로(세운·월운·일진) → 인생의 주요 주제.
//   · 모든 값은 기존 엔진의 계산 결과다: Manse.compute(원국·오행·십성·자미두수) / ReportV2.Timeline(대운·세운·월운 + 십신, 근거) / Hub.Saju.todayData(일진).
  //   · 2026-11-20: 시기 이름은 옛 6분류 대신 십신(/ten-god-luck.js). 막대 색(신호등)·흐름 점수·변화/부담 신호는 그대로다.
//   · 이 파일은 점수나 명리 판단을 만들지 않는다. 그래프 높이 = 엔진의 흐름 점수(fit, -100~100)를 0~100 으로 옮긴 값(월운 캘린더와 같은 식).
//   · 심층 풀이(재물·직업·연애 등)는 기존 무빙툰 뷰어(/report/v2/)로 연결한다. 홈(#/)의 기능은 그대로 두고, 홈 상단에서 이 화면으로 들어온다.
//   · 구성(영역 순서·표시·그래프 설정·주제 타일)은 관리자 설정 config.timeline 이 정한다.
(function (root) {
  'use strict';
  var H = root.Hub, Ob = H.Onboard, O = root.Onboard, Q = root.Quest, P = H.profile, esc = H.esc, DOC = document;
  var $ = H.$, $$ = H.$$;
  var V2 = ['chapters', 'saju-data', 'rules', 'narrator', 'content', 'content-pro', 'content-pro2', 'topics', 'story-director', 'luck6', 'timeline', 'explore'];
  var EL_COL = ['#34C26B', '#F0483E', '#E8B23A', '#E6EAF0', '#3B7FF0'], GROUPS5 = ['비겁', '식상', '재성', '관성', '인성'], GROUP_MEAN = { 비겁: '나·동료·자존심', 식상: '표현·재능·활동', 재성: '돈·현실 감각', 관성: '직장·책임·규칙', 인성: '배움·도움·생각' }, EL_HJ = ['木', '火', '土', '金', '水'];
  var clamp = function (v) { return Math.max(0, Math.min(100, Math.round(v))); };
  var pct = function (fit) { return clamp((fit + 100) / 2); };
  var SAMPLE = { year: 1992, month: 6, day: 23, hour: 7, minute: 30, calendar: 'solar', leap: false, gender: 'M', lon: 126.98, timeMode: 'lmt', jasi: 'jeong', sinsalBase: 'year', model: 'season', school: 'auto' };

  // 무빙툰 뷰어의 시간 모듈(대운·세운·월운 + 십신)은 이 화면에서만 필요하므로 처음 열 때 순서대로 불러온다(내려받기는 동시에, 실행은 순서대로).
  var tlP = null;
  function loadTl() {
    if (root.ReportV2 && root.ReportV2.Timeline) return Promise.resolve();
    if (!tlP) tlP = Promise.all(V2.map(function (n) { return new Promise(function (ok, no) { var s = DOC.createElement('script'); s.src = '/report/v2/' + n + '.js?v=20261207-fx'; s.async = false; s.onload = ok; s.onerror = function () { no(new Error('load ' + n)); }; DOC.head.appendChild(s); }); })).catch(function (e) { tlP = null; throw e; });
    return tlP;
  }

  // 신년운세 입구 카드 설정(/api/newyear/entry, 관리자 › 신년운세). undefined = 아직 안 받음, null = 숨김. 못 받으면 숨긴다.
  var NYE, nyP = null;
  function loadNyEntry() {
    if (!nyP) nyP = new Promise(function (ok) {
      var done = false, fin = function (v) { if (!done) { done = true; NYE = v; ok(v); } }; setTimeout(function () { fin(null); }, 5000);
      try { fetch('/api/newyear/entry').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { fin(d && d.entry ? d.entry : null); }).catch(function () { fin(null); }); } catch (e) { fin(null); }
    });
    return nyP;
  }
  // 2026-12-04: 신년운세는 유료 상품이라 '오늘 무료로 보기'에서 '지금 나의 운' 맨 위로 옮겼다. 가격은 상품표 값 그대로(할인·기간 한정 문구 없음),
  // 이미 산 회원(로그인 + 같은 사주)에게는 가격 대신 '구매함 · 이어 읽기'. NYO = { 2027: 1 } 처럼 산 해, 모르면 null.
  var TP = null;   // 주제별 상세풀이 가격 { w: { id: { paid, owned, price } }, bundle } · 못 받으면 false(2026-12-08)
  var NYO = null, NYK = '';   // NYK = 그 답을 받은 로그인·사주(바뀌면 다시 묻는다)
  function nyEntryHtml() {
    var e = NYE; if (!e || !e.year) return '';
    var own = !!(NYO && NYO[e.year]), kick = String(e.kick || '');
    if (own || e.paid) kick = kick.replace(/\s*·\s*무료\s*$/, '');
    var tag = own ? ' · 구매함' : e.paid && e.price > 0 ? ' · ' + (+e.price).toLocaleString('ko-KR') + '원' : '';
    return '<a class="tq-ny' + (own ? ' is-own' : '') + '" href="/report/newyear/?from=timeline" data-ny-go="' + (+e.year) + '" data-track="fortune_content_click" data-p="newyear_' + (+e.year) + '"><i class="tq-ny-seal" aria-hidden="true"><b>' + (+e.year) + '</b><span>新年</span></i><div class="tq-ny-t"><small>' + esc(kick) + esc(tag) + '</small><h4>' + esc(e.title) + '</h4><p>' + esc(e.line) + '</p></div><span class="tq-ny-go">' + esc(own ? '이어 읽기' : e.go) + ' →</span></a>';
  }

  // 관리자가 저장한 세계 정의(/api/worlds). 4초 안에 못 받으면 코드 기본 6개 세계로 간다(운명 세계 지도와 같은 규칙).
  var PIMG = {};   // 관리자가 올린 신년운세·궁합 상품 그림(/api/worlds products, 2026-12-20). 없으면 기본 그림
  function loadWorlds() {
    return new Promise(function (ok) {
      var done = false, fin = function (v) { if (!done) { done = true; ok(v); } }; setTimeout(function () { fin(null); }, 4000);
      try { fetch('/api/worlds').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { PIMG = d && d.products || {}; fin(d && d.worlds && d.worlds.length ? d.worlds : null); }).catch(function () { fin(null); }); } catch (e) { fin(null); }
    });
  }

  // 카드 첫머리 문안(6분류 × 대운·세운·월운, luck-interpret.js SIX) — 스위치 timelineCopy 가 켜졌을 때만 쓴다(기본 꺼짐).
  //   켜는 곳: 관리자 운세 환경 탭(/api/luck-flags timelineCopy) 또는 로컬·미리보기 주소 ?mantraFlags=timelineCopy(feature-flags.js).
  //   무엇이든 실패하거나 4초 안에 답이 없으면 null → 예전 카드 그대로. 게시된 문구(/api/luck-phrases)가 있으면 기본 문구 대신 쓴다.
  var copyP = null;
  function script(src) { return new Promise(function (ok, no) { var s = DOC.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; DOC.head.appendChild(s); }); }
  function getJson(u, ms) { return new Promise(function (ok) { var done = false, fin = function (v) { if (!done) { done = true; ok(v); } }; setTimeout(function () { fin(null); }, ms); try { fetch(u).then(function (r) { return r.ok ? r.json() : null; }).then(fin, function () { fin(null); }); } catch (e) { fin(null); } }); }
  // 스위치가 4초 안에 안 오면 예전에는 꺼진 문안으로 그렸다. 이제 이 기기에 저장된 마지막 스위치 값을 쓴다(report/last-good.js).
  function flagsJson() { var LG = root.MantraLastGood; return LG ? LG.load('/api/luck-flags', { timeout: 4000, coldTimeout: 8000, valid: function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); } }).then(function (x) { return x.data; }) : getJson('/api/luck-flags', 4000); }
  function loadCopy() {
    if (copyP) return copyP;
    copyP = Promise.all([root.MANTRA_FLAGS ? Promise.resolve() : script('/feature-flags.js').catch(function () { }), flagsJson()]).then(function (r) {
      var on = !!(root.MANTRA_FLAGS && root.MANTRA_FLAGS.timelineCopy === true) || !!(r[1] && r[1].timelineCopy === true);
      if (!on) return null;
      return (root.MantraLuckInterpret ? Promise.resolve() : script('/luck-interpret.js?v=20261216-mob3')).then(function () { return getJson('/api/luck-phrases', 4000); }).then(function (d) {
        var LI = root.MantraLuckInterpret; if (!LI || !LI.sixCopy) return null;
        if (d && d.published) try { LI.applyPublished(d.published); } catch (e) { }
        return LI;
      });
    }).catch(function () { return null; });
    return copyP;
  }

  // 그래프 지표 계산 모듈(timeline-graph.js)과 30년·계절 3년 구간(luck-cycle.js, 스위치 luckCycle)·오행 흐름(스위치 elementFlow)을 불러온다. 실패해도 예전 그래프로 그린다.
  var graphP = null;
  function loadGraph() {
    if (graphP) return graphP;
    graphP = Promise.all([root.MantraTLGraph ? Promise.resolve() : H.load('/report/hub/timeline-graph.js?v=20261216-mob3').catch(function () { }), flagsJson(), root.MantraNatal ? Promise.resolve() : H.load('/report/natal-table.js?v=20261207-fx').catch(function () { }),
      // 2026-11-23: /report/ 화면(story.js 가 허브를 끼워 넣음)은 hub/index.html 의 십신 문안·신호 색 모듈을 싣지 않아 시기 카드 제목·설명이 비었다 → 없으면 여기서 싣는다
      root.MantraTenGodLuck ? Promise.resolve() : H.load('/ten-god-luck.js?v=20261216-mob3').catch(function () { }), root.MantraSamjae ? Promise.resolve() : H.load('/samjae-copy.js?v=20261124-sj').catch(function () { }), root.MantraSignalColors ? Promise.resolve() : H.load('/signal-colors.js?v=20261118-sw2').catch(function () { })]).then(function (r) {
      var F = root.MANTRA_FLAGS || {}, f = r[1] || {}, lc = F.luckCycle === true || f.luckCycle === true, ef = F.elementFlow === true || f.elementFlow === true;
      // 운 분석 층(2026-11-18, 만세력 운세 흐름과 같은 계산): 외부 환경·전환·상하위(luckEnv) · 오행 겹쳐 보기(luckOverlay) · 십성 작용(tenGodRoles)
      // 시대 흐름(삼원구운·원회운세·오운육기)은 2026-11-20부터 타임라인에서 빼고 만세력 운세 흐름의 시대 흐름 카드에만 둔다(개인 인생 흐름에 집중)
      var on = function (k) { return F[k] === true || f[k] === true; }, lv = { luckEnv: on('luckEnv'), luckOverlay: on('luckOverlay'), tenGodRoles: on('tenGodRoles') }, LV_V = '?v=20261224-today';
      var need = [].concat(lv.luckOverlay ? ['/luck-overlay.js'] : [], lv.tenGodRoles || lv.luckEnv ? ['/ten-god-roles.js'] : [], lv.luckEnv ? ['/luck-env.js'] : [], ['/amhap.js', '/element-strategy.js', '/luck-layers-view.js']);   // 암합·오행 전략(2026-11-20, 만세력과 같은 공용 모듈)
      var seq = function (list) { return list.reduce(function (pr, u) { return pr.then(function () { return H.load(u + LV_V).catch(function () { }); }); }, Promise.resolve()); };
      // 원국 한눈에 보기(2026-11-20, 만세력 원국 탭과 같은 natal-overview.js): 격국 판정(gyeok-structure.js)을 함께 읽는다. 스위치 없이 늘 보인다
      var ovNeed = [].concat(root.MantraGyeokStructure ? [] : ['/gyeok-structure.js'], root.MantraAmhap ? [] : ['/amhap.js'], root.MantraElementStrategy ? [] : ['/element-strategy.js'], root.MantraNatalOverview ? [] : ['/natal-overview.js']);
      return Promise.all([lc && !root.MantraLuckCycle ? H.load('/luck-cycle.js?v=20261223-flow').catch(function () { }) : Promise.resolve(), root.MantraLuckView ? Promise.resolve() : seq(need), seq(ovNeed)]).then(function () { return { lc: lc && !!root.MantraLuckCycle, ef: ef, lv: root.MantraLuckView ? lv : null, ow: f.overlayWeights || null, simple: on('tlSimple') }; });
    }).catch(function () { return { lc: false, ef: false }; });
    return graphP;
  }
  H.route('timeline', function (q, ctx) {
    var PREVIEW = !!Ob.preview;
    if (!P.has() && !PREVIEW) return H.replace('#/begin');   // 2026-12-11 첫 방문은 온보딩 없이 안내자 선택·입력으로
    // 들어올 때 일주 각성 영상(#/awaken)을 먼저 보여 준다. 탭(세션)마다 한 번: 풀이를 보고 돌아올 때는 다시 틀지 않는다. 각성이 끝나면 이 화면(같은 z)으로 돌아온다.
    if (!PREVIEW && !q.aw) {
      var awk = 'mt_tl_awk', seen = false; try { seen = sessionStorage.getItem(awk) === P.sig(); sessionStorage.setItem(awk, P.sig()); } catch (e) { seen = true; }
      if (!seen) return H.replace('#/awaken?to=timeline' + (P.awakened() ? '&replay=1' : '') + (q.z ? '&z=' + encodeURIComponent(q.z) : ''));
    }
    H.view('<p class="pend">운명의 타임라인을 펼치는 중…</p>');
    Ob.config().then(function (cfg) {
      if (!cfg.timeline || cfg.timeline.enabled === false) return H.replace('#/');
      return Promise.all([H.sajuKit(), PREVIEW ? H.engine().then(function (M) { return M.compute(SAMPLE); }) : H.chart(), loadTl().then(loadWorlds), loadCopy(), loadGraph()]).then(function (r) { if (H.alive(ctx)) draw(q, ctx, cfg, r[0], r[1], PREVIEW, root.ReportV2.Explore.mergeWorlds(r[2]), r[3], r[4]); });
    }).catch(function () { if (!H.alive(ctx)) return; H.view('<p class="pend">타임라인을 불러오지 못했습니다.<br><br><button type="button" class="btn ghost" id="rt">다시 시도</button><br><br><a class="btn ghost sm" href="#/?home=1">홈으로</a></p>'); $('#rt').onclick = function () { H.render(); }; });
  });

  function draw(q, ctx, cfg, kit, ch, PREVIEW, worlds, CP, GF) {
    var M = kit.M, T = kit.T, R = root.ReportV2, TL = R.Timeline, L = R.Luck6, TC = cfg.timeline, G = TC.graph, nm = PREVIEW ? '미리보기' : P.name(), mobile = (root.innerWidth || 1024) < 768;
    var now = Date.now(), nowY = new Date(now + 9 * 3600e3).getUTCFullYear(), day = ch.pillars.day, stemK = M.STEM_K[day.s], ju = M.gzNameK(day), g = ch.gender;
    var ig = T.ilganCard(stemK, nm), jc = T.ijuCard(ju, nm, g), S5 = (T.DATA.S || {})[stemK] || {};
    var dl = TL.daeun(M, ch, now), real = dl.filter(function (x) { return !x.pre; });
    var cur = real.filter(function (x) { return x.isCurrent; })[0] || real[0];
    var st = { d: cur ? cur.idx : null, y: nowY, m: null, ev: null, metric: 'flow' };
    // 2026-11-26 간단 보기(스위치 tlSimple): 무료 콘텐츠 맨 위·시기 카드는 핵심만 보이고 나머지는 '자세히 보기'로 접음·단위 눈금자 숨김·글 폭·글자·모바일 여백 정리(timeline-occult.css, 색·테마는 그대로). 꺼져 있으면 예전 화면 그대로
    var SIMPLE = !!(GF && GF.simple);
    try { var sm = sessionStorage.getItem('mt_tl_metric'); if (sm && root.MantraTLGraph && root.MantraTLGraph.NAME[sm]) st.metric = sm; } catch (e) { }
    if (q.y && +q.y >= 1000 && +q.y <= 2098) st.y = +q.y;   // 2026-11-29 엔진 1000~2100년
    var dOf = function (y) { return real.filter(function (x) { return x.startYear <= y && y <= x.endYear; })[0] || null; };
    var d0 = dOf(st.y); if (d0 && q.y) st.d = d0.idx;
    var yearsCache = {}, monthsCache = {};
    // 해 목록: 대운 구간(10년) 단위. 대운 전(어린 시기)의 해는 출생 해부터 10년 블록으로 묶는다.
    var blockStart = function (y) { var dd = dOf(y); if (dd) return dd.startYear; var first = real[0]; return first && y < first.startYear ? first.startYear - 10 : y; };
    var years = function (start) { return yearsCache[start] || (yearsCache[start] = TL.years(M, ch, start, now)); };
    var months = function (y) { return monthsCache[y] || (monthsCache[y] = TL.months(M, ch, y, now)); };
    var yearItem = function (y) { return years(blockStart(y)).filter(function (x) { return x.year === y; })[0] || null; };

    var A = function () { return O.addr(nm, cfg); };
    var asset = function (key) { return Q.assetUrl(cfg, key, mobile); };

    // 지금 보고 있는 사주의 출생정보 한 줄 + 바꾸기(언제든 수정 화면으로). 미리보기에서는 표본이라 숨긴다.
    var EDIT = '#/begin?edit=1', ME_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
    var birthLine = function () {
      var s = PREVIEW ? null : P.get(); if (!s) return '';
      var hm = s.hourUnknown || s.hour == null || s.hour === '' ? '시각 모름' : ('0' + s.hour).slice(-2) + ':' + ('0' + (+s.minute || 0)).slice(-2);
      var txt = s.year + '.' + ('0' + s.month).slice(-2) + '.' + ('0' + s.day).slice(-2) + ' ' + (s.calendar === 'lunar' ? '음력' + (s.leap ? '(윤달)' : '') : '양력') + ' · ' + hm + ' · ' + (s.gender === 'F' ? '여' : '남');
      return '<p class="tq-birth"><span>' + esc(txt) + '</span><a href="' + EDIT + '" data-track="profile_edit" data-p="timeline_hero">바꾸기</a></p>';
    };

    /* ── 공통 조각 ── */
    var TL_TERMS = Object.assign({}, root.MantraNatal ? root.MantraNatal.TERMS : {}, { '천간': '기둥 위쪽 글자. 겉으로 드러나는 기운이에요(갑을병정무기경신임계).', '지지': '기둥 아래쪽 글자. 바탕·환경이 되는 기운이에요(자축인묘…).', '십성': '나(일간)와 다른 글자의 관계를 열 가지로 나눈 것이에요. 비겁·식상·재성·관성·인성 다섯 묶음으로 봐요.', '지장간': '지지 속에 숨어 있는 천간이에요. 겉으로는 안 보여도 때가 되면 드러나는 잠재된 기운이에요.', '12운성': '일간의 힘이 그 자리에서 어느 단계인지(태어남·자람·전성·쇠퇴…)를 열두 단계로 본 것이에요. "좌"는 그 기둥 천간 자신의 기준이에요.', '12신살': '연지(또는 일지) 기준으로 각 자리에 붙는 열두 가지 신호예요. 길흉을 단정하지 않는 참고 표시예요.', '신살': '특정 글자 조합에 붙는 별칭이에요. 초록은 도움이 되는 신호, 붉은색은 주의 신호이며 참고용이에요.', '원국': '태어난 순간의 네 기둥(연·월·일·시)으로 이루어진 타고난 구조예요.', '세운': '해마다 들어오는 운. 그해의 날씨 같은 1년 단위 환경이에요.', '월운': '달마다 들어오는 운. 이번 달의 노면 같은 환경이에요.', '일진': '그날의 간지. 오늘 직접 마주치는 짧은 흐름이에요.' });
    // 2026-11-23: 화면 용어 풀이가 없으면 상세풀이 용어 사전(term-notes-data.js, 만세력 사전 명리 240개)의 쉬운 뜻을 쓴다
    var TND = function (w) { var d = root.MantraTermNotesData && root.MantraTermNotesData[w]; return d ? (d.e ? d.e.replace(/^["“]|["”]$/g, '') + ' — ' : '') + d.p : ''; };
    var tip = function (w) { var t = O.TERMS[w] || TL_TERMS[w] || TND(w); return t ? '<span class="tip" tabindex="0" role="button" aria-label="' + esc(w + ': ' + t) + '" data-tip="' + esc(t) + '">' + esc(w) + '</span>' : esc(w); };
    var gzc = function (gz) { gz = String(gz || ''); if (gz.length !== 2) return esc(gz); var si = M.STEM_K.indexOf(gz[0]), bi = M.BR_K.indexOf(gz[1]); if (si < 0) si = M.STEM.indexOf(gz[0]); if (bi < 0) bi = M.BR.indexOf(gz[1]); if (si < 0 || bi < 0) return esc(gz); return '<i class="tq-gzc" style="color:' + EL_COL[M.stemEl(si)] + '">' + esc(gz[0]) + '</i><i class="tq-gzc" style="color:' + EL_COL[M.BR_EL[bi]] + '">' + esc(gz[1]) + '</i>'; }; // 2026-11-16: 간지 글자를 오행 원색으로
    var KEYC = function (it) { return 'k-' + (it.tg ? 'tg-' + esc(it.tg.gkey || 'na') : 'pre'); };
    var TGN = function (it) { return (it.tg && it.tg.label) || ''; };
    /* 2026-12-05 사용자 요청: 명리를 모르는 사람도 읽히게 — 간단 보기(무료 화면)에서는 십신 이름·한자 간지 대신 쉬운 뜻을 먼저 쓰고, 용어는 작은 글씨로 뒤에 붙인다.
       뜻풀이는 free-core.js TG_PLAIN 과 같은 문장(긴 말), 칸 아래에는 두 글자(짧은 말). */
    var TG_W = { 비견: '자립', 겁재: '경쟁', 식신: '표현', 상관: '재능', 편재: '기회', 정재: '저축', 편관: '압박', 정관: '책임', 편인: '직감', 정인: '배움' };
    var TG_L = { 비견: '나를 지키고 버티는 힘', 겁재: '경쟁하고 나누는 힘', 식신: '표현하고 만들어 내는 힘', 상관: '말과 아이디어로 드러내는 힘', 편재: '기회와 돈을 움직이는 힘', 정재: '꾸준히 모으고 관리하는 힘', 편관: '압박과 책임을 감당하는 힘', 정관: '규칙과 신뢰를 지키는 힘', 편인: '새로운 것을 받아들이는 힘', 정인: '배우고 보호받는 힘' };
    var EL_P = ['나무', '불', '흙', '쇠', '물'];
    var TGW = function (it) { var t = TGN(it); return SIMPLE && TG_W[t] ? TG_W[t] : t; };
    var hg = function (gz) { return String(gz || '').split('').map(function (c) { var i = M.STEM.indexOf(c), j = M.BR.indexOf(c); return i >= 0 ? M.STEM_K[i] : j >= 0 ? M.BR_K[j] : c; }).join(''); };   // 癸丑 → 계축
    var tech = function (s) { return s ? ' <small class="tq-tech">' + esc(s) + '</small>' : ''; };
    /* 2026-12-08 무료 운 칸 = 만세력 운세 흐름 탭 대운 카드와 같은 글자 타일(index.html luckTile): 천간·지지 글자(오행 원색 · 한자 + 한글 음)와 각 십성.
       색은 오행 그대로(목 초록 · 화 빨강 · 토 노랑 · 금 회색 · 수 검정), 등급·점수·좋고 나쁨 색은 쓰지 않는다(NOG). */
    var GT_CLS = ['wood', 'fire', 'earth', 'metal', 'water'];
    var gzIdx = function (it) {
      var p = it && it._ref && it._ref.p;
      if (p && p.s != null && p.b != null) return { s: p.s, b: p.b, st: p.stemTG || TGN(it), bt: p.branchTG || '' };
      var gz = String(it && it.ganzhi || ''), si = M.STEM_K.indexOf(gz[0]), bi = M.BR_K.indexOf(gz[1]);
      if (si < 0) si = M.STEM.indexOf(gz[0]); if (bi < 0) bi = M.BR.indexOf(gz[1]);
      return si < 0 || bi < 0 ? null : { s: si, b: bi, st: TGN(it), bt: '' };
    };
    var gTile = function (h, k, e) { return '<span class="tq-gt e-' + GT_CLS[e] + '"><span class="tq-gt-h">' + esc(h) + '</span><span class="tq-gt-k">' + esc(k + M.EL_K[e]) + '</span></span>'; };
    var gTG = function (t) { return '<span class="tq-gt-tg">' + (t ? esc(t) : '&nbsp;') + '</span>'; };   /* 2026-12-08 사용자 요청: 십성 아래 쉬운 말은 빼고 신살·합충 줄을 넣는다 */
    /* 신살·합충 줄 = 만세력 luckChips 와 같은 순서(충·형 → 합 → 길한 신살 → 신살 → 그 밖, 3개 + 나머지 수). 무료 화면이라 좋고 나쁨 색은 칠하지 않는다(NOG) */
    var REL_ORD = function (t) { return ['육합', '삼합', '반합', '방합', '천간합'].indexOf(t) >= 0 ? 1 : ['충', '천간충', '형'].indexOf(t) >= 0 ? 0 : 4; };
    var relWho = function (x) { var o = (x.members || []).filter(function (m) { return m !== 'luck'; })[0]; return o && M.POS_K ? M.POS_K[o] + (x.kind === 'stem' ? '간' : '지') : ''; };
    function gzRel(p) {
      if (!p || !M.luckRelations) return ''; var r; try { r = M.luckRelations(ch, p); } catch (e) { return ''; }
      var chips = (r.rels || []).map(function (x) { return [REL_ORD(x.type), (relWho(x) + ' ' + (x.type === '천간합' ? '합' : x.type)).trim()]; })
        .concat((r.sinsal || []).map(function (q) { return [q.good ? 2 : 3, q.name]; }))
        .sort(function (a, b) { return a[0] - b[0]; }).map(function (c) { return c[1]; });
      var us = [p.unseong, p.sinsal12].filter(Boolean).join(' · ');
      return (us ? '<span class="tq-gc-us">' + esc(us) + '</span>' : '') + (chips.length ? '<span class="tq-gc-rel">' + chips.slice(0, 3).map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + (chips.length > 3 ? '<i class="tq-gc-more" title="' + (chips.length - 3) + '개 더" aria-label="더 있음">…</i>' : '') + '</span>' : '');
    }
    function gzCell(it) {
      var g = gzIdx(it); if (!g) return '<span class="tq-gt-gz">' + gzc(it.ganzhi) + '</span>';
      return gTG(g.st) + gTile(M.STEM[g.s], M.STEM_K[g.s], M.stemEl(g.s)) + gTile(M.BR[g.b], M.BR_K[g.b], M.BR_EL[g.b]) + gTG(g.bt) + gzRel(it._ref && it._ref.p);
    }
    // 분야 점수는 분야마다 분포가 달라(재물은 좁게, 직업은 넓게) 같은 숫자가 다른 등급이 된다(engine.js DOMAIN_SCORE_THRESHOLDS).
    // 숫자를 나란히 보여 주면 "직업 34 무난 · 재물 45 다소 낮음"처럼 앞뒤가 안 맞아 보여서, 막대 길이와 표시는 등급 기준으로 맞춘다.
    var BAND_W = { '낮음': 16, '다소 낮음': 34, '무난': 55, '높음': 76, '매우 높음': 94 };
    function fieldBars(it) {
      var f = it.fields || {}, names = { money: '재물', career: '직업', love: '애정·인연' };
      return '<div class="tq-fs">' + ['money', 'career', 'love'].filter(function (k) { return f[k]; }).map(function (k) { var v = f[k], w = BAND_W[v.band] || Math.max(2, Math.min(100, v.score)); return '<div class="tq-f"><span>' + names[k] + '</span><div class="tq-fb" role="img" aria-label="' + names[k] + ' ' + esc(v.band) + '"><i style="width:' + w + '%"></i></div><b><small>' + esc(v.band) + '</small></b></div>'; }).join('') + '</div>';
    }
    function detail(it, title, lvl) { // 한 시기의 상세 카드(십신·분야 점수) + 근거 보기
      var ov = !NOG && it.overlays && (it.overlays.volatility || it.overlays.defense) ? '<p class="tq-ov">' + (it.overlays.volatility ? '<i>변화 신호</i>' : '') + (it.overlays.defense ? '<i>부담 신호</i>' : '') + '</p>' : '';
      var open = st.ev === lvl + ':' + (it.idx != null ? it.idx : it.year != null ? it.year : it.month);
      // 십신 문안(ten-god-luck.js): 시기 첫 문장(제목)·설명·할 일·함정. 십신 이름과 뜻은 작은 글씨로 함께 둔다(2026-11-20, 옛 6분류 문안 대신)
      var TGM = root.MantraTenGodLuck, tg = it.tg || {}, cp = TGM && tg.label ? TGM.copy(tg.label, lvl) : null;
      // 문안은 "올해는…", "이번 달은…"으로 쓰여 있다. 지금이 아닌 해·달을 눌렀을 때는 "이 해", "이 달"로 바꿔 읽히게 한다.
      if (cp && !(it.isNow || it.isCurrent)) { var rel = function (t) { return String(t || '').replace(/올해도/g, '이 해에도').replace(/올해/g, '이 해').replace(/이번 달/g, '이 달'); }; cp = { hook: rel(cp.hook), body: rel(cp.body), do: rel(cp.do), trap: rel(cp.trap) }; }
      var qk = qkHtml(it, lvl, cp); if (SIMPLE) qk = qk.replace(/[가-힣]{2}\([一-龥]\) · /g, '');   // 2026-12-05 간단 보기: '병화(丙) · 정인' → '정인'   // 2026-11-18 한눈에 보기(핵심·큰 운과·바뀌는 점·3년 흐름·해 볼 것·조심할 것)
      var head = cp
        ? '<h3>' + esc(cp.hook) + '<small>' + esc(tg.label) + ' · ' + esc(tg.meaning) + '</small></h3>' + qk + '<p class="tq-copy">' + esc(cp.body) + '</p>' + (qk ? '' : '<ul class="tq-copy-l"><li><b>해 볼 것</b>' + esc(cp.do) + '</li><li><b>조심할 것</b>' + esc(cp.trap) + '</li></ul>')
        : '<h3>' + esc(tg.label) + '<small>' + esc(tg.meaning || '') + '</small></h3>' + qk;
      var acts = '';   /* 2026-12-04 사용자 결정: 간단 보기 카드에서 '이 시기 상세 풀이 →' 링크도 뺀다(자세한 근거 보기와 함께) */   /* 2026-12-04 사용자 결정: 타임라인 홈 카드에서 '자세한 근거 보기'(근거 상자)도 뺀다 */
      var grade = NOG ? '' : root.MantraLuckGrade && it.scores.fit != null ? '<p class="tq-sc">' + (metric() !== 'flow' ? '전체 흐름 등급 ' : '등급 ') + root.MantraLuckGrade.flow(it.scores.fit).n + '</p>' : it.condition ? '<p class="tq-sc">상태 ' + esc(it.condition) + '</p>' : '';
      if (SIMPLE) {   // 간단 보기: 한 줄 결론·한눈에 보기·분야 점수만 보이고, 풀이 전문·오행·겹쳐 보기·구조는 보여 주지 않는다(2026-12-04, 예전 '자세히 보기' 접기 제거)
        var headS = cp ? '<h3>' + esc(cp.hook) + '<small>' + esc(tg.label) + ' · ' + esc(tg.meaning) + '</small></h3>' + qk + (qk ? '' : '<ul class="tq-copy-l"><li><b>해 볼 것</b>' + esc(cp.do) + '</li><li><b>조심할 것</b>' + esc(cp.trap) + '</li></ul>') : head;
        return '<article class="tq-card tq-card-s u-' + lvl + ' ' + KEYC(it) + (cp ? ' has-copy' : '') + '"><p class="tq-ct">' + esc(title) + '</p>' + (domFocus(it, lvl) ? domFocus(it, lvl) + '<p class="tq-whole">이 시기 전체 풀이 · ' + esc(mName()) + josaWa(mName()) + ' 상관없이</p>' : '') + headS + (NOG ? '' : TG && it._ref ? domHtml(it, lvl) : fieldBars(it)) +
          acts + '</article>';   /* 2026-12-04 사용자 결정: 타임라인 홈 대운·세운·월운 카드에서 '자세히 보기'(풀이 전문·오행·겹쳐 보기·구조) 접기는 빼고 보여 주지 않는다 — 너무 다 보여 줌. 자세한 풀이는 유료 상세풀이에서 */
      }
      return '<article class="tq-card u-' + lvl + ' ' + KEYC(it) + (cp ? ' has-copy' : '') + '"><p class="tq-ct">' + esc(title) + '</p>' + (domFocus(it, lvl) ? domFocus(it, lvl) + themeHtml(it, lvl) + '<p class="tq-whole">이 시기 전체 풀이 · ' + esc(mName()) + josaWa(mName()) + ' 상관없이</p>' + head : head + themeHtml(it, lvl)) + '<p class="tq-rule"><b>십신</b> ' + esc(tg.line || '') + '</p>' + ov + (NOG ? '' : TG && it._ref ? domHtml(it, lvl) : fieldBars(it)) +
        (NOG ? '' : root.MantraLuckGrade && it.scores.fit != null ? '<p class="tq-sc">' + (metric() !== 'flow' ? '전체 흐름 등급 ' : '등급 ') + root.MantraLuckGrade.flow(it.scores.fit).n + '</p>' : it.condition ? '<p class="tq-sc">상태 ' + esc(it.condition) + '</p>' : '')   /* 2026-11-24: 흐름 점수·운의 세기·변화 신호 숫자는 타임라인에서 숨김(계산 근거 보호) */ + ovFig(it, lvl) + lvHtml(it, lvl, (TG && it._ref ? structHtml(it, lvl) : '') + (lvl === 'seun' && LV ? pairHtml(it.year) : '')) +
        '<div class="tq-card-acts"><button type="button" class="tq-lnk" data-ev="' + lvl + '" aria-expanded="' + open + '">' + (open ? '근거 닫기' : '자세한 근거 보기') + '</button><a class="tq-lnk" href="#/go?to=future" data-track="timeline_topic_click" data-p="detail_' + lvl + '">이 시기 상세 풀이 →</a></div>' +
        (open ? '<div class="tq-evbox">' + TL.evidenceHtml(TL.evidence(M, ch, it), { secret: true }) + '</div>' : '') + '</article>';
    }
    /* ── 그래프 지표(2026-11-12, 만세력 운세 흐름 탭과 같은 기준): 전체 흐름 · 연애 · 재물 · 건강 · 사고수 · 직업·가족 세부.
          막대 높이 = 고른 지표 점수(0~100), 막대 색·위 글자 = 신호 등급(좋음·무난·조심), 아래 작은 글자 = 그 시기의 성격(6분류).
          계산은 timeline-graph.js(엔진 값 그대로). 모듈을 못 불러오면 예전처럼 흐름 점수·십성 묶음 색으로 그린다. ── */
    var TG = root.MantraTLGraph || null;
    // 2026-11-30 사용자 결정: 무료 타임라인은 '어떤 운이 들어오는지'만 보여 준다. 좋고 나쁨(막대 높이 점수·좋음/무난/조심·좋은 해/조심할 해·분야 점수·지표 고르기)은
    // 유료 상세풀이에서만. NOG = true 면 막대는 같은 높이의 오행 색 칸(간지·십신)이고, 카드·한 줄 결론에도 등급을 쓰지 않는다.
    var NOG = true;
    var metric = function () { return TG && !NOG ? st.metric : 'flow'; };
    var mName = function () { return TG ? TG.NAME[metric()] : '전체 흐름'; };
    var valOf = function (it) { var r = it && it._ref, v = TG && r ? TG.value(M, ch, r.p, r.level, metric()) : null; return v || { v: pct(it.scores.fit), sig: null, tags: [], summary: '' }; };
    // 오행 색(2026-11-25): 전체 흐름 그래프의 막대 색 = 그 시기 지지(地支)의 오행(길흉 아님). 테마별 색은 그릴 때 고른다(안개 테마는 밝은 색)
    var LTm = function () { return root.MantraLuckTheme; }, ELD = ['#46C27E', '#F2604F', '#EDBB3A', '#C9CED9', '#6A8FEA'], ELL = ['#16A34A', '#DC2626', '#CA8A04', '#94A3B8', '#2F55B8'];
    var elC = function (e) { return (document.documentElement.classList.contains('theme-mist') ? ELL : ELD)[e]; };
    // 분야 지표(인연·재물·직업·건강, 2026-11-25)도 같은 오행 색 — 범례·카드 말만 그 분야로(LTm().legendFor·readDomain). 등급(좋음·무난·조심)은 카드·한 줄 결론의 보조
    var domEl = function () { var T = LTm(), m = metric(); return !!(T && m !== 'flow' && T.readDomain && T.DOMAIN && T.DOMAIN[m]); };
    var useEl = function (v) { return (metric() === 'flow' || domEl()) && v && v.el != null && !!LTm(); };
    var elChip = function (e) { return '<i class="tq-elb" style="color:' + elC(e) + '">' + LTm().EL_H[e] + '</i>'; };
    var elLegend = function () { if (domEl()) { var G = LTm().legendFor(metric()), A = G[0].area; return '<p class="tq-elleg">' + G.map(function (g) { return '<span><i style="background:' + elC(g.el) + '"></i><b>' + g.hanja + ' ' + g.name + '</b> ' + esc(g.nature || g.words.join('·')) + (g.nature ? ' <small style="opacity:.7">' + esc(g.words.join('·')) + '</small>' : '') + '</span>'; }).join('') + '<small>' + esc(mName()) + ' 그래프 · 막대 색 = 그 시기에 두드러지는 기운을 ' + esc(A) + ' 쪽 말로 푼 것(길흉 아님) · 막대 높이 = ' + esc(mName()) + ' 점수 · 막대를 누르면 ' + esc(A) + '에서 이 기운을 어떻게 쓰면 좋을지 보여요</small></p>'; } return LTm() ? '<p class="tq-elleg">' + LTm().LEGEND.map(function (g) { return '<span><i style="background:' + elC(g.el) + '"></i><b>' + g.hanja + ' ' + g.name + '</b> ' + esc(g.nature || g.words.slice(0, 2).join('·')) + (g.nature ? ' <small style="opacity:.7">' + esc(g.words.slice(0, 2).join('·')) + '</small>' : '') + '</span>'; }).join('') + '<small>막대 색 = 그 시기에 두드러지는 기운(길흉 아님) · ' + (NOG ? '글자 위·아래 = 천간·지지의 십성 · 맨 아래 = 12운성·12신살과 원국과의 합·충·신살 · ' : '막대 높이 = 흐름 점수 · ') + '막대를 누르면 이 기운을 어떻게 쓰면 좋을지 보여요</small></p>' : ''; };
    // 고른 시기 카드의 오행 테마(만세력 운세 흐름 상세와 같은 공용 계산)
    var themeHtml = function (it, lvl) {
      var T = LTm(), r0 = it && it._ref, dm = domEl(); if (!T || !r0 || (metric() !== 'flow' && !dm)) return '';
      var r; try { r = dm ? T.readDomain(M, ch, r0.p, lvl, metric(), { score: valOf(it).v, name: mName() + (/운$/.test(mName()) ? '' : '운'), grade: valOf(it).sig ? valOf(it).sig.k : null }) : T.read(M, ch, r0.p, lvl); } catch (e) { return ''; } if (!r) return '';
      var li = function (a) { return a.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join(''); };
      return '<div class="tq-elth" style="--ec:' + elC(r.el) + '"><p class="tq-elth-h"><b>' + r.hanja + ' ' + r.elName + '</b> ' + (r.area ? esc(r.area) + '에서 두드러지는 기운' : '이 시기에 두드러지는 기운') + ' <span>' + esc(r.words.join(' · ')) + '</span></p><p class="tq-elth-s">' + esc(r.summary) + '</p>' +
        '<div class="tq-elth-g"><div><b>내 원국과의 작용</b><ul>' + li(r.interact) + '</ul></div><div><b>' + (r.area ? esc(r.area) + ' 쪽 추천·활용 방향' : '추천 활동·활용 방향') + '</b><ul>' + li(r.recommend) + '</ul></div>' + (r.caution.length ? '<div><b>주의할 점</b><ul>' + li(r.caution) + '</ul></div>' : '') + '</div>' +
        '<p class="tq-sub">' + (r.area ? esc(r.basis.filter(function (t) { return /점\(막대 높이/.test(t); }).join(' · ')) + (r.basis.some(function (t) { return /점\(막대 높이/.test(t); }) ? '. ' : '') : '') + '색은 그 시기에 두드러지는 기운이고 길흉이 아니에요.' + (r.area ? ' 좋음·무난·조심은 아래 분야 칸의 보조 표시예요.' : '') + '</p></div>';
    };
    var sgChip = function (sg) { return sg ? '<i class="tq-sgb" style="background:' + sg.c + ';color:' + sg.t + '">' + sg.n + '</i>' : ''; };
    function metricBar(compact) {
      if (!TG) return '';
      if (NOG) return compact ? '' : '<div class="tq-metric" role="group" aria-label="그래프 보는 법"><p class="tq-mh"><b>' + (SIMPLE ? '칸 읽는 법' : '어떤 운이 들어오나') + '</b><span>10년·1년·1달 칸 모두 같은 방식이에요</span></p>' + '<details class="tq-fold tq-more"><summary>칸 위 띠 색이 뜻하는 것 <span>' + (SIMPLE ? '나무 초록 · 불 빨강 · 흙 노랑 · 쇠 회색 · 물 파랑' : '木 초록 · 火 빨강 · 土 노랑 · 金 회색 · 水 파랑') + '</span></summary>' + elLegend() + '</details>' + (SIMPLE ? '<p class="tq-sub">칸마다 그 시기에 들어오는 글자 두 개예요. 위 글자(천간)는 겉으로 드러나는 기운, 아래 글자(지지)는 바탕이 되는 기운이고, 글자 색은 오행이에요. 글자 위·아래 말은 그 글자가 나에게 어떤 힘인지(십성), 맨 아래 줄은 그 시기 글자가 내 원국과 만나는 합·충과 신살이에요. 좋고 나쁨이 아니라 어떤 기운이 오는지만 보여 줘요.</p><details class="tq-fold tq-more"><summary>두 글자 뜻 모아 보기 <span>배움 · 경쟁 · 기회…</span></summary><ul class="tq-tgw">' + Object.keys(TG_W).map(function (k) { return '<li><b>' + TG_W[k] + '</b> ' + esc(TG_L[k]) + tech(k) + '</li>'; }).join('') + '</ul></details>' : '<p class="tq-sub">칸마다 그 시기에 들어오는 천간(위 글자)·지지(아래 글자)와 각 글자의 십신, 맨 아래는 12운성·12신살과 원국과의 합·충·신살이에요. 글자 색은 오행이에요. 좋고 나쁨이 아니라 어떤 기운이 오는지만 보여 줘요.</p>') + '</div>';
      if (compact) return '<div class="tq-metric compact" role="group" aria-label="그래프 지표"><div class="tq-mchips">' + TG.METRICS.map(function (x) { return '<button type="button" class="tq-mchip' + (metric() === x[0] ? ' on' : '') + '" data-metric="' + x[0] + '" aria-pressed="' + (metric() === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>';
      var m = metric(), btn = function (x, suf) { return '<button type="button" class="tq-mchip' + (m === x[0] ? ' on' : '') + '" data-metric="' + x[0] + '" aria-pressed="' + (m === x[0]) + '">' + esc(x[1]) + (suf || '') + '</button>'; };
      var note = TG.NOTE[m] || TG.NOTE.sub;
      var legendTxt = (m !== 'flow' && domEl() ? '막대 색 = 그 시기 지지(地支)의 오행(길흉 아님, ' + LTm().DOMAIN[m].area + ' 쪽 말은 위 범례) · 좋음·무난·조심은 ' + mName() + ' 점수 등급(보조, 막대를 눌러 보는 카드·위 한 줄 결론에 표시)' : m === 'flow' ? (LTm() ? '막대 색 = 그 시기 지지(地支)의 오행(길흉 아님) · 좋음·무난·조심은 점수 등급(보조, 막대를 눌러 보는 카드·위 한 줄 결론에 표시)' : '색 = 이 시기가 나에게 얼마나 유리한가(흐름 점수 기준)') : '색 = 이 사주의 평소 수준보다 얼마나 좋은가' + (m === 'accident' ? '(사고수는 낮을수록 좋음)' : '')) + ' · 막대 높이 = ' + mName() + ' 점수(0~100) · 막대 아래 작은 글자 = 그 시기 천간의 십신(일간 기준)';
      if (SIMPLE) return '<details class="tq-how tq-how-s"><summary>그래프 색 · 지표 보는 법 <span>지금 지표: ' + esc(mName()) + ' · 위 &lsquo;지금 나의 운&rsquo;에서 바꿔요</span></summary><p class="tq-sub">' + esc(note) + '</p>' + (m === 'flow' || domEl() ? elLegend() : '') + '<p class="tq-sgleg">' + TG.SIG.map(function (g) { return sgChip(g); }).join('') + '</p><p class="tq-sub">' + esc(legendTxt) + '</p></details>';
      return '<div class="tq-metric" role="group" aria-label="그래프 지표"><p class="tq-mh"><b>그래프 지표</b><span>인생 전체·대운·해·달 그래프에 함께 적용돼요</span></p>' +
        '<div class="tq-mchips">' + TG.METRICS.map(function (x) { return btn(x); }).join('') + '</div>' +
        '<p class="tq-sub">' + esc(note) + '</p>' + (m === 'flow' || domEl() ? elLegend() : '') +
        '<details class="tq-how"><summary>그래프 보는 법</summary><p class="tq-sgleg">' + ((m === 'flow' && LTm()) || domEl() ? '<small>보조 표시(점수 등급) </small>' : '') + TG.SIG.map(function (g) { return sgChip(g); }).join('') + '</p><p class="tq-sub">' + esc(legendTxt) + '</p></details></div>';
    }
    /* ── 단위 머리띠(2026-11-23): 대운·세운·월운을 헷갈리지 않게 그래프마다 단위(10년·1년·1달)·비유·색을 다르게 하고,
          세 단위가 겹쳐 있는 눈금자(10년 ▸ 1년 ▸ 1달)에 지금 보는 단위와 그 시기를 표시한다. 값은 이미 계산된 대운·해·달 목록 그대로. ── */
    var UNIT = { daeun: { k: '10년', n: '대운', p: '인생의 계절', d: '10년마다 바뀌는 큰 환경이에요.' },
      seun: { k: '1년', n: '세운', p: '그해의 날씨', d: '10년 계절 안에서 해마다 바뀌는 분위기예요.' },
      wolun: { k: '1달', n: '월운', p: '이번 달의 기온', d: '한 해 안에서 달마다 바뀌는 흐름이에요(절기 기준).' } };
    function unitHead(u, ctx) {
      var U = UNIT[u], dd = ctx && ctx.d || real.filter(function (x) { return x.idx === st.d; })[0] || cur, yy = ctx && ctx.y || st.y, mm = ctx && ctx.m != null ? ctx.m : st.m != null ? st.m : (yy === nowY ? new Date(now + 9 * 3600e3).getUTCMonth() + 1 : null);
      var step = function (k, label, val) { return '<li class="u-' + k + (k === u ? ' on' : '') + '"' + (k === u ? ' aria-current="true"' : '') + '><b>' + label + '</b><span>' + esc(val || '—') + '</span></li>'; };
      return '<div class="tq-unit-h"><p class="tq-unit-t"><i class="tq-unit-k">' + U.k + '</i>' + (SIMPLE ? '<b>' + esc(U.p) + ' <small class="tq-tech">' + tip(U.n) + '</small></b>' : '<b>' + tip(U.n) + ' · ' + esc(U.p) + '</b>') + '</p><p class="tq-unit-d">' + esc(U.d) + '</p>' + (SIMPLE ? '</div>' :
        '<ol class="tq-ruler" aria-label="운의 단위: 10년 안에 1년, 1년 안에 1달">' + step('daeun', '10년 · 대운', dd ? dd.ganzhi + ' ' + dd.startYear + '~' + dd.endYear : '') + step('seun', '1년 · 세운', yy + '년') + step('wolun', '1달 · 월운', mm ? mm + '월' : '') + '</ol></div>');
    }
    function unitWrap(u, inner, ctx) { return '<section class="tq-unit u-' + u + '">' + unitHead(u, ctx) + unitLine(u, ctx) + inner + '</section>'; }
    // 그래프 위 한 줄 결론(2026-11-23): 지금 시기의 단계와 가장 좋은·조심할 때를 먼저 말한다. 값은 그래프와 같은 valOf(고른 지표).
    var gradeOf = function (it) { var v = it ? valOf(it) : null; return v ? { v: v.v, n: v.sig ? v.sig.n : (v.v >= 58 ? '좋음' : v.v >= 43 ? '무난' : '조심'), k: v.sig ? v.sig.k : '' } : null; };
    var gTag = function (g) { return g ? '<b class="tq-g tq-g-' + esc(g.k || (g.n === '좋음' ? 'good' : g.n === '조심' ? 'care' : 'ok')) + '">' + esc(g.n) + '</b>' : ''; };
    function bestWorst(list, label) {
      var sc = list.map(function (it) { return { it: it, g: gradeOf(it) }; }).filter(function (x) { return x.g; }), acc = metric() === 'accident';
      if (sc.length < 2) return '';
      sc.sort(function (a, b) { return acc ? a.g.v - b.g.v : b.g.v - a.g.v; });
      var hi = sc[0], lo = sc[sc.length - 1];
      var ie = function (w) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '이에요' : '예요'; }, lw = label(lo.it);
      return hi.g.v === lo.g.v ? '' : ' 가장 힘이 실리는 때는 <b>' + esc(label(hi.it)) + '</b>, ' + (lo.g.n === '조심' ? '가장 조심할 때는' : '상대적으로 가장 약한 때는') + ' <b>' + esc(lw) + '</b>' + ie(lw) + '.';
    }
    // NOG 한 줄: 등급 대신 '어떤 운이 들어오는지'(간지·두드러지는 오행·십신)만
    function inLuck(it, noChip) {
      if (!it) return '';
      var v = valOf(it), E = useEl(v) ? v.el : null, t = TGN(it);
      if (SIMPLE && TG_L[t]) return '<b>' + esc(TG_L[t]) + '</b>';   // 쉬운 뜻 먼저(십신·오행은 luckTech 로 작게)
      return (E != null ? (noChip ? '' : elChip(E) + ' ') + esc(LTm().EL_K[E]) + ' 기운' + (t ? ', ' : '') : '') + (t ? '<b>' + esc(t) + '</b>' : '');
    }
    function luckTech(it, pre) { if (!it) return ''; var v = valOf(it), E = useEl(v) ? v.el : null; return tech([pre, TGN(it), E != null ? EL_P[E] + '(' + LTm().EL_H[E] + ') 기운' : ''].filter(Boolean).join(' · ')); }
    function nogLine(u, ctx) {
      var ie = function (w) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '이에요' : '예요'; };
      if (SIMPLE) {   // 2026-12-05 쉬운 말: "을해 대운 — 목 기운, 편관 운" 대신 "압박과 책임을 감당하는 힘이 들어오는 10년" (간지·십신은 작게)
        if (u === 'daeun') {
          var s0 = real.filter(function (x) { return x.isCurrent; })[0], sn = s0 ? real.filter(function (x) { return x.idx === s0.idx + 1; })[0] : null;
          if (!s0) return '';
          return '<p class="tq-unit-line">지금(만 ' + s0.startAge + '~' + s0.endAge + '세)은 ' + inLuck(s0, 1) + '이 들어오는 10년이에요.' + (sn ? ' ' + sn.startYear + '년부터 다음 10년은 ' + inLuck(sn, 1) + '의 시기예요.' : '') + luckTech(s0, s0.ganzhi + ' 대운') + '</p>';
        }
        if (u === 'seun') {
          var sd = ctx && ctx.d, sys = sd ? years(sd.startYear) : years(blockStart(st.y)), syi = sys.filter(function (x) { return x.year === st.y; })[0];
          return syi ? '<p class="tq-unit-line">' + st.y + '년에는 ' + inLuck(syi, 1) + '이 들어와요.' + luckTech(syi, syi.ganzhi + '년') + '</p>' : '';
        }
        if (u === 'wolun') {
          var smi = months(st.y).filter(function (x) { return st.m != null ? x.month === st.m : x.isNow; })[0];
          return '<p class="tq-unit-line">' + (smi ? (st.m != null ? st.m + '월' : '이번 달') + '에는 ' + inLuck(smi, 1) + '이 들어와요.' + luckTech(smi, smi.ganzhi + '월') : st.y + '년 달마다 들어오는 운이에요.') + '</p>';
        }
      }
      if (u === 'daeun') {
        var c0 = real.filter(function (x) { return x.isCurrent; })[0], nx = c0 ? real.filter(function (x) { return x.idx === c0.idx + 1; })[0] : null;
        if (!c0) return '';
        return '<p class="tq-unit-line">지금은 <b>만 ' + c0.startAge + '~' + c0.endAge + '세 ' + esc(c0.ganzhi) + ' 대운</b> — ' + inLuck(c0, 1) + ' 운이 들어와 있어요.' + (nx ? ' ' + nx.startYear + '년부터 다음 10년은 ' + esc(nx.ganzhi) + ' 대운 — ' + inLuck(nx, 1) + ' 운' + ie('운') + '.' : '') + '</p>';
      }
      if (u === 'seun') {
        var dd = ctx && ctx.d, ys = dd ? years(dd.startYear) : years(blockStart(st.y)), yi = ys.filter(function (x) { return x.year === st.y; })[0];
        return yi ? '<p class="tq-unit-line">' + st.y + '년은 <b>' + esc(yi.ganzhi) + '년</b> — ' + inLuck(yi, 1) + ' 운이 들어와요.</p>' : '';
      }
      if (u === 'wolun') {
        var mi = months(st.y).filter(function (x) { return st.m != null ? x.month === st.m : x.isNow; })[0];
        return '<p class="tq-unit-line">' + (mi ? (st.m != null ? st.m + '월' : '이번 달') + '은 <b>' + esc(mi.ganzhi) + '월</b> — ' + inLuck(mi, 1) + ' 운이 들어와요.' : st.y + '년 달마다 들어오는 운이에요.') + '</p>';
      }
      return '';
    }
    function unitLine(u, ctx) {
      if (NOG) { try { return nogLine(u, ctx); } catch (e) { return ''; } }
      try {
        if (u === 'daeun') {
          var c0 = real.filter(function (x) { return x.isCurrent; })[0], nx = c0 ? real.filter(function (x) { return x.idx === c0.idx + 1; })[0] : null, gc = gradeOf(c0), gn = gradeOf(nx);
          if (!c0 || !gc) return '';
          return '<p class="tq-unit-line">지금은 <b>만 ' + c0.startAge + '~' + c0.endAge + '세 ' + esc(c0.ganzhi) + ' 대운</b>, 흐름은 ' + gTag(gc) + '이에요.' + (nx && gn ? ' ' + nx.startYear + '년부터 다음 10년은 ' + gTag(gn) + '이에요.' : '') + bestWorst(real.filter(function (x) { return x.startAge < 80; }), function (it) { return '만 ' + it.startAge + '~' + it.endAge + '세'; }) + '</p>';
        }
        if (u === 'seun') {
          var dd = ctx && ctx.d, ys = dd ? years(dd.startYear) : years(blockStart(st.y)), yi = ys.filter(function (x) { return x.year === st.y; })[0], gy = gradeOf(yi);
          if (!gy) return '';
          return '<p class="tq-unit-line">' + st.y + '년은 ' + gTag(gy) + '이에요.' + bestWorst(ys, function (it) { return it.year + '년'; }).replace(' 가장 힘이', ' 이 10년 안에서 가장 힘이') + '</p>';
        }
        if (u === 'wolun') {
          var ms = months(st.y), mi = ms.filter(function (x) { return st.m != null ? x.month === st.m : x.isNow; })[0], gm = gradeOf(mi);
          return '<p class="tq-unit-line">' + (mi && gm ? (st.m != null ? st.m + '월' : '이번 달') + '은 ' + gTag(gm) + '이에요.' : st.y + '년의 달별 흐름이에요.') + bestWorst(ms, function (it) { return it.month + '월'; }).replace(' 가장 힘이', ' 이 해 안에서 가장 힘이') + '</p>';
        }
      } catch (e) { }
      return '';
    }
    /* ── 맨 위: 한눈에 보는 나(2026-11-23) — 명리를 몰라도 읽히는 다섯 줄. 나는 · 지금 10년 · 올해 · 이번 달 · 오늘.
          문장은 이미 화면에 쓰는 문안(일주 카드·십신 문안 TenGodLuck.copy·오늘의 일진)에서 첫 줄만 가져온다. ── */
    /* 2026-12-23 사용자 요청: 10년 → 올해 → 이번 달이 한 이야기처럼 이어 읽히게. 십신 문안(TenGodLuck.copy) 첫 줄의 뜻을 '~는 흐름/해/달'로 이어 쓸 수 있게 옮긴 말 [10년, 1년, 1달] */
    var FLOW_W = {
      비견: ['‘내 방식대로’가 기본이 되는', '내가 정해서 움직이고 싶어지는', '내 페이스를 지키는 게 제일 중요한'],
      겁재: ['경쟁 속에서 내 몫을 지켜 내야 하는', '지고 싶지 않은 마음이 커지는', '돈과 사람이 함께 새기 쉬운'],
      식신: ['잘하는 것을 꾸준히 만들어 내는 힘이 붙는', '하던 일을 결과물로 꺼내 놓기 좋은', '손이 가는 일부터 하면 술술 풀리는'],
      상관: ['하고 싶은 말을 참지 않게 되는', '말과 표현이 평소보다 앞서 나가는', '답답한 것을 그냥 넘기기 어려운'],
      편재: ['돈과 활동의 판이 커지는', '돈이 크게 들어오고 크게 나가기 쉬운', '돈 이야기가 여기저기서 들려오는'],
      정재: ['차곡차곡 쌓는 돈이 힘이 되는', '돈을 관리하는 감각이 좋아지는', '꼼꼼할수록 이득인'],
      편관: ['버티는 힘을 시험받는', '해야 할 일이 갑자기 몰려오기 쉬운', '긴장할 일이 하나쯤 생기기 쉬운'],
      정관: ['맡은 자리와 내 이름이 단단해지는', '규칙대로 할수록 인정받는', '정해진 절차를 지키면 일이 매끄러운'],
      편인: ['남들과 다른 길에 눈이 가는', '혼자 생각하는 시간이 길어지기 쉬운', '혼자 파고들기 좋은'],
      정인: ['배우고 도움받는 힘이 들어오는', '도움과 배움이 들어오는', '배우고 정리하기 좋은']
    };
    function glanceHtml() {
      var TGM = root.MantraTenGodLuck, first = function (t) { var m = String(t || '').match(/^[^.!?]+[.!?]/); return (m ? m[0] : String(t || '')).trim(); };
      var hook = function (it, lvl) { var tg = it && it.tg, c = TGM && tg && tg.label ? TGM.copy(tg.label, lvl) : null; return c ? { h: c.hook, d: c.do, w: (FLOW_W[tg.label] || [])[lvl === 'daeun' ? 0 : lvl === 'seun' ? 1 : 2] } : null; };
      var me = first(jc && jc.trait || ig && ig.line || S5.strength || '').replace(/합니다.$/, '해요.').replace(/됩니다.$/, '돼요.').replace(/있습니다.$/, '있어요.').replace(/없습니다.$/, '없어요.').replace(/([가-힣])입니다.$/, function (m, c) { return c + ((c.charCodeAt(0) - 0xAC00) % 28 ? '이에요.' : '예요.'); });   // 다른 줄과 같은 해요체
      var c0 = real.filter(function (x) { return x.isCurrent; })[0] || cur, yi = yearItem(nowY), mi = months(nowY).filter(function (x) { return x.isNow; })[0];
      var hd = hook(c0, 'daeun'), hy = hook(yi, 'seun'), hm = hook(mi, 'wolun'), td = null;
      if (!PREVIEW && H.Saju && H.Saju.todayData) { try { td = H.Saju.todayData(ch); } catch (e) { td = null; } }
      // 10년 → 올해 → 이번 달을 한 문단으로. 옮긴 말(FLOW_W)이 없는 칸은 원래 첫 줄을 그대로 쓴다
      var K = function (t) { return '<em class="tq-gl-k">' + esc(t) + '</em>'; }, P = [];
      if (c0 && hd) P.push(hd.w ? c0.startYear + '년부터 ' + c0.endYear + '년까지, 지금의 10년은 ' + K(hd.w) + ' 큰 흐름이에요.' : esc(hd.h));
      if (yi && hy) P.push(hy.w ? (P.length ? '그중에서도 ' : '') + '올해 ' + nowY + '년은 특히 ' + K(hy.w) + (mi && hm && hm.w ? ' 해이고,' : ' 해예요.') : esc(hy.h));
      if (mi && hm) P.push(hm.w ? (hy && hy.w ? '그 안에서 ' : '') + '이번 ' + mi.month + '월은 ' + K(hm.w) + ' 달이에요.' : esc(hm.h));
      if (hy && hy.d) P.push('그래서 이것부터 해 보면 좋아요. ' + esc(hy.d));
      var terms = SIMPLE ? [['10년', c0], ['올해', yi], ['이번 달', mi]].filter(function (x) { return x[1] && TGN(x[1]); }).map(function (x) { return x[0] + ' ' + TGN(x[1]); }).join(' · ') : '';
      return '<ol class="tq-glance">' +
        (me ? '<li class="tq-gl-r tq-gl-me"><i class="tq-unit-k">나</i><div><p class="tq-gl-w">' + esc(ju) + '일주로 태어난 나</p><p class="tq-gl-h">' + esc(me) + '</p></div><a class="tq-gl-go" href="#tq-birth" data-z="birth" aria-label="태어난 순간 보기">›</a></li>' : '') +
        (P.length ? '<li class="tq-gl-r tq-gl-flow"><div><p class="tq-gl-w">지금의 흐름' + (c0 ? ' · 만 ' + c0.startAge + '~' + c0.endAge + '세의 10년' : '') + '</p><p class="tq-gl-p">' + P.join(' ') + '</p>' + (terms ? '<p class="tq-gl-t">' + tech(terms) + '</p>' : '') + '</div><a class="tq-gl-go" href="#tq-now" data-z="now" aria-label="지금 나의 운 자세히 보기">›</a></li>' : '') +
        (td && !SIMPLE ? '<li class="tq-gl-r u-day"><i class="tq-unit-k">오늘</i><div><p class="tq-gl-w">오늘 · ' + (NOG ? esc(td.gz + '일' + (td.tg ? ' · ' + td.tg : '')) : esc(td.gradeDay || (td.cond ? td.cond + '의 날' : ''))) + '</p><p class="tq-gl-h">' + esc(td.line || '') + '</p></div><a class="tq-gl-go" href="#/today" aria-label="일진 캘린더">›</a></li>' : '') +
        '</ol>' + (NOG ? '<p class="tq-sub">' + (SIMPLE ? '작은 회색 글씨는 명리 용어예요. ›를 누르면 자세히 열려요.' : '10년(대운) · 1년(세운) · 1달(월운)마다 어떤 기운이 들어오는지 보여 줘요. ›를 누르면 자세히 열려요.') + '</p>' : SIMPLE ? '<p class="tq-sub">좋음 · 무난 · 조심 =내 사주와 얼마나 잘 맞는 시기인지예요. ›를 누르면 자세히 열려요.</p>' : '<p class="tq-sub">좋음 · 무난 · 조심은 내 사주에 얼마나 잘 맞는 시기인지예요. 아래로 내려가면 10년(대운) ▸ 1년(세운) ▸ 1달(월운) 순서로 자세히 볼 수 있어요.</p>');
    }
    // 처음 한 번만 보이는 '이 화면 읽는 법'(닫으면 이 기기에서 다시 안 보임)
    var GUIDE_KEY = 'mt_tl_guide_v1', guideSeen = true; try { guideSeen = localStorage.getItem(GUIDE_KEY) === '1'; } catch (e) { guideSeen = true; }
    function guideHtml() {
      if (PREVIEW || guideSeen || SIMPLE) return '';
      return '<aside class="tq-guide" id="tqGuide" role="note"><b>이 화면 읽는 법</b><ol><li><b>한눈에 보는 나</b>에서 나와 지금 시기를 먼저 보세요.</li><li>그래프는 <span class="u-daeun"><i class="tq-unit-k">10년</i></span> 대운 ▸ <span class="u-seun"><i class="tq-unit-k">1년</i></span> 세운 ▸ <span class="u-wolun"><i class="tq-unit-k">1달</i></span> 월운 순서로, 큰 흐름 안에 작은 흐름이 들어 있어요.</li><li>밑줄 친 용어는 누르면 뜻이 나와요. 궁금한 주제는 아래 카드에서 깊게 읽어요.</li></ol><button type="button" class="tq-guide-x" data-guide-x>알겠어요</button></aside>';
    }
    function barChart(items, o) { // 막대 그래프: 버튼 하나가 막대 하나. 높이 = 고른 지표 점수, 색·위 글자 = 신호등 단계, 아래 글자 = 십신(천간 기준)
      return '<div class="tq-chart ' + (o.cls || '') + (NOG ? ' tq-cells tq-gcards sg-skip' : '') + '" role="group" aria-label="' + esc(o.label) + '">' + (o.pre || '') + items.map(function (it, i) {
        if (it.pre) return NOG ? '<span class="tq-bar tq-gcard pre" aria-label="' + esc(it.startAge + '~' + it.endAge + '세 대운 전') + '"><span class="tq-gc-h">' + esc(it.startAge) + '세 · ' + esc(it.startYear) + '</span><span class="tq-gc-pre">대운 전</span></span>' : '<span class="tq-bar pre" aria-label="' + esc(it.startAge + '~' + it.endAge + '세 대운 전') + '"><b>—</b><u></u><span>' + esc(it.startAge) + '세</span><small>대운 전</small></span>';
        var vv = valOf(it), sc = vv.v, sg = vv.sig, sel = o.sel(it), now = o.now(it), sj = o.sj ? o.sj(it) : null, E = useEl(vv) ? vv.el : null;
        if (NOG) { var gi = gzIdx(it); return '<button type="button" class="tq-bar tq-bar-n tq-gcard ' + KEYC(it) + (E != null ? ' sg' : '') + (sel ? ' sel' : '') + (now ? ' now' : '') + (sj ? ' sjy' : '') + '" ' + o.attr(it) + (E != null ? ' style="--bc:' + elC(E) + '"' : '') + ' aria-pressed="' + sel + '" aria-label="' + esc(o.name(it) + (E != null ? ', ' + LTm().EL_K[E] + ' 기운' : '') + (gi ? ', 천간 ' + M.STEM_K[gi.s] + M.EL_K[M.stemEl(gi.s)] + ' ' + gi.st + ', 지지 ' + M.BR_K[gi.b] + M.EL_K[M.BR_EL[gi.b]] + (gi.bt ? ' ' + gi.bt : '') : ', ' + TGN(it)) + (now ? ', 지금' : '') + (sj ? ', 삼재 ' + sj.stage : '')) + '"><span class="tq-gc-h">' + esc(o.head ? o.head(it) : o.top(it)) + (E != null ? elChip(E) : '') + '</span>' + gzCell(it) + (sj ? '<q class="tq-sjq" title="' + esc(sj.stage) + '">' + esc(sj.stage[0]) + '</q>' : '') + (now ? '<s>지금</s>' : '') + '</button>'; }
        return '<button type="button" class="tq-bar ' + KEYC(it) + (sg || E != null ? ' sg' : '') + (sel ? ' sel' : '') + (now ? ' now' : '') + (sj ? ' sjy' : '') + '" ' + o.attr(it) + (E != null ? ' style="--bc:' + elC(E) + '"' : sg ? ' style="--bc:' + sg.c + '"' : '') + ' aria-pressed="' + sel + '" aria-label="' + esc(o.name(it) + ', ' + mName() + ' ' + sc + (E != null ? ' ' + LTm().EL_K[E] + ' 기운' : '') + (sg ? ' ' + sg.n : '') + ', ' + TGN(it) + (now ? ', 지금' : '') + (sj ? ', 삼재 ' + sj.stage : '')) + '"><b>' + sc + (E != null ? elChip(E) : sgChip(sg)) + '</b><u><i style="height:' + sc + '%"></i></u><span>' + esc(o.top(it)) + '</span><small>' + gzc(o.sub(it)) + '</small><em' + (SIMPLE ? ' title="' + esc(TGN(it)) + '"' : '') + '>' + esc(TGW(it)) + '</em>' + (sj ? '<q class="tq-sjq" title="' + esc(sj.stage) + '">' + esc(sj.stage[0]) + '</q>' : '') + (now ? '<s>지금</s>' : '') + '</button>';
      }).join('') + '</div>';
    }
    // 2026-12-16 사용자: '운은 어떻게 작동하나요?'는 처음 방문한 사람만 펼침, 다시 온 사람은 기본 접힘(이 기기 기준). 이 화면을 여는 동안에는 처음 정한 값 그대로
    var CAR_OPEN = null;
    function carFirst() { if (CAR_OPEN == null) { var seen = false; try { seen = localStorage.getItem('mt_car_seen_tl') === '1'; localStorage.setItem('mt_car_seen_tl', '1'); } catch (e) { } CAR_OPEN = !seen; } return CAR_OPEN; }
    // "운은 어떻게 작동하나요?" — 만세력 운세 흐름 탭의 자동차 비유. 지금의 대운·세운·월운·일진을 그대로 넣는다(timeline-graph.js nowChain)
    function carHtml() {
      if (!TG || !TG.nowChain || PREVIEW) return '';
      var c; try { c = TG.nowChain(M, ch, now, { nog: NOG }); }   /* 2026-12-04 사용자 결정: 무료 화면 자동차 비유는 남기고 좋음·부담·조심 등급 글자만 뺀다 */ catch (e) { return ''; }
      var IC = { car: '車', road: '路', weather: '天', signal: '月', pin: '日' };
      var items = c.items.map(function (x) { return '<li><i aria-hidden="true">' + IC[x.k] + '</i><div><p><b>' + tip(x.name) + '</b> <span>= ' + esc(x.role) + '</span></p><p class="tq-sub">' + esc(x.desc) + '</p>' + (x.now ? '<p class="tq-car-now">지금: <b>' + esc(x.now) + '</b></p>' : '') + '</div></li>'; }).join('');
      return '<details class="tq-car"><summary><b>운은 어떻게 작동하나요?</b> <span>자동차로 쉽게 보기</span></summary>' +
        '<p class="tq-car-line">' + esc(c.line) + '</p><ol class="tq-car-stack">' + items + '</ol>' +
        '<p class="tq-sub">운은 한 가지로 정해지지 않아요. 같은 자동차라도 어떤 도로를 달리는지, 날씨와 노면이 어떤지에 따라 주행이 달라지듯, 사주도 원국 위에 대운·세운·월운·일진이 겹쳐 지금의 흐름을 만들어요. 비가 온다고 반드시 사고가 나는 것이 아니듯, 어떤 운이 들어왔다고 특정한 일이 꼭 생기는 것은 아니에요.</p>' +
        '<div class="tq-car-keys"><p><b>그래프 글자는 ' + (NOG ? '두' : '세') + ' 가지를 함께 보여 줘요</b></p><ul>' +
        '<li><b>어떤 기운이 들어오나</b> 십신(비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인) <span>— 막대 아래 작은 글자, 그 운 천간 기준</span></li>' +
        (NOG ? '<li><b>어떤 오행이 두드러지나</b> 木·火·土·金·水 <span>— 칸 색과 한자(길흉 아님)</span></li></ul></div></details>' :
        '<li><b>변화와 부담은 얼마나</b> 변화 신호 · 부담 신호 <span>— 날씨 변화가 크거나, 조심해서 운전할 때</span></li>' +
        '<li><b>나에게 얼마나 잘 맞나</b> 좋음 · 무난 · 조심 <span>— 막대 위 색 이름표</span></li></ul>' +
        '<p><b>점수는 이렇게 읽어요</b></p><ul><li><b>흐름 점수</b> 지금의 자동차와 주행 환경이 얼마나 잘 맞는지(50이 보통, 높을수록 잘 맞음)</li><li><b>인연·재물·직업 점수</b> 그 분야가 이 사주의 평소 수준보다 얼마나 좋은지 — 사건이나 결과를 예측하지 않는 참고 지표예요</li></ul></div></details>');
    }
    /* 2026-12-05 '오늘 무료로 보기' 안 자동차 카드(간단 보기, 기본 펼침): 원국·대운·세운·월운·일진 대신 '타고난 나·10년 운·올해 운·이번 달 운·오늘 운'과 쉬운 뜻을 먼저,
       간지·십신은 작은 회색 글씨로. 값은 타임라인의 지금 대운·올해·이번 달(real·yearItem·months)과 오늘의 일진(todayData) 그대로 — 새 판단 없음. */
    function carPlainHtml() {
      if (PREVIEW) return '';
      var c0 = real.filter(function (x) { return x.isCurrent; })[0], yi = yearItem(nowY), mi = months(nowY).filter(function (x) { return x.isNow; })[0], td = null;
      if (H.Saju && H.Saju.todayData) { try { td = H.Saju.todayData(ch); } catch (e) { td = null; } }
      var L = function (t) { return TG_L[t] ? '‘' + TG_L[t] + '’' : t; };
      var dm = ch.pillars.day, de = M.stemEl(dm.s), zone = (ch.strength || {}).zone;
      var ZP = { 극약: '힘이 아주 약한 편', 태약: '힘이 약한 편', 신약: '힘이 조금 약한 편', 중화: '힘이 고르게 균형 잡힌 편', 신강: '힘이 센 편', 태강: '힘이 아주 센 편', 극왕: '힘이 매우 센 편' };
      var row = function (ic, name, role, desc, nowH, t) { return '<li><i aria-hidden="true">' + ic + '</i><div><p><b>' + esc(name) + '</b> <span>= ' + esc(role) + '</span></p><p class="tq-sub">' + esc(desc) + '</p>' + (nowH ? '<p class="tq-car-now">지금: <b>' + esc(nowH) + '</b>' + tech(t) + '</p>' : '') + '</div></li>'; };
      var parts = [], tail = '';
      if (yi && TGN(yi)) parts.push('올해 날씨는 <b>' + esc(L(TGN(yi))) + '</b>');
      if (mi && TGN(mi)) parts.push('이번 달 노면은 <b>' + esc(L(TGN(mi))) + '</b>');
      if (td && td.tg) parts.push('오늘은 <b>' + esc(L(td.tg)) + '</b>');
      if (parts.length) tail = ' ' + parts.join(', ') + '이에요.';
      var line = c0 && TGN(c0) ? '나라는 자동차가 지금 <b>' + esc(L(TGN(c0))) + '</b>의 도로(10년)를 달리고 있어요.' + tail : '아직 10년 운이 시작되기 전이라, 타고난 자동차만 놓여 있는 시기예요.' + tail;
      var items = row('車', '타고난 나', '자동차', '태어날 때 정해진 내 성향과 힘이에요.', EL_P[de] + '(' + M.EL[de] + ') 기운의 사람' + (ZP[zone] ? ' · ' + ZP[zone] : ''), '원국 · 일간 ' + M.STEM_K[dm.s] + (zone ? ' · ' + zone : '')) +
        row('路', '10년 운', '오래 달리는 도로', '약 10년 동안 이어지는 큰 환경과 방향이에요.', c0 ? (TG_L[TGN(c0)] || TGN(c0)) + ' (만 ' + c0.startAge + '~' + c0.endAge + '세)' : '아직 시작 전', c0 ? '대운 · ' + c0.ganzhi + ' · ' + TGN(c0) : '대운') +
        row('天', '올해 운', '그해의 날씨', '같은 도로라도 해마다 날씨가 다르듯, 1년마다 바뀌는 분위기예요.', yi ? TG_L[TGN(yi)] || TGN(yi) : '', yi ? '세운 · ' + yi.ganzhi + '년 · ' + TGN(yi) : '') +
        row('月', '이번 달 운', '이번 구간의 노면', '이번 달에 몸으로 느끼는 구체적인 변화예요.', mi ? TG_L[TGN(mi)] || TGN(mi) : '', mi ? '월운 · ' + mi.ganzhi + '월 · ' + TGN(mi) : '') +
        row('日', '오늘 운', '오늘의 주행 조건', '오늘 직접 마주치는 짧은 흐름이에요.', td && td.tg ? TG_L[td.tg] || td.tg : '', td ? '일진 · ' + hg(td.gz) + '일' + (td.tg ? ' · ' + td.tg : '') : '');
      return '<details class="tq-car tq-car-free"' + (carFirst() ? ' open' : '') + '><summary><b>운은 어떻게 작동하나요?</b> <span>자동차로 쉽게 보기</span></summary>' +
        '<p class="tq-car-line">' + line + '</p><ol class="tq-car-stack">' + items + '</ol>' +
        '<p class="tq-sub">같은 자동차라도 어떤 도로를 달리는지, 날씨와 노면이 어떤지에 따라 주행이 달라져요. 사주도 타고난 나 위에 10년·1년·1달·하루의 운이 겹쳐 지금의 흐름을 만들어요. 비가 온다고 꼭 사고가 나는 게 아니듯, 어떤 운이 들어왔다고 특정한 일이 꼭 생기지는 않아요.</p>' +
        '<p class="tq-sub">작은 회색 글씨(원국·대운·세운·월운·일진, 편관·정인 같은 이름)는 명리 용어예요. 몰라도 읽는 데 지장 없어요.</p></details>';
    }
    // 인생 전체(태어난 해부터 90년) 연도별 막대 — 대운 구간은 배경 띠, 해를 누르면 그 해의 세운·월운이 열린다
    /* 삼재 보조 지표(2026-11-24): 만세력 운세 흐름 탭과 같은 문장(공용 samjae-copy.js)·같은 계산(엔진 getSamjae, 입춘 기준 연지).
       막대 색·높이·신호 등급과 별개로, 남보라 빗금 띠와 들·눌·날 꼬리표로만 그린다. */
    var SJ = function () { return root.MantraSamjae || null; };
    var sjAt = function (Y) { var S = SJ(); if (S) return S.at(M, ch.pillars.year.b, Y); try { var s = M.getSamjae(ch.pillars.year.b, Y); return s && s.active ? s : null; } catch (e) { return null; } };
    var sjLegend = function () { return '<p class="tq-sjleg"><i></i><b data-mt="1">빗금 · 들/눌/날 = 삼재 3년</b> <span>띠 기준 전통 참고 보조 지표 · ' + (NOG ? '칸 색과 별개' : '막대 색·점수와 별개') + '</span></p>'; };
    function sjLife(data, L0, step, T0, H0, B0) {
      var s = '<defs><pattern id="tqSjh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" class="tq-sjfill"/><line x1="0" y1="0" x2="0" y2="5" class="tq-sjline"/></pattern></defs>';
      data.forEach(function (q, i) {
        var sj = sjAt(q.year); if (!sj) return;
        var x = L0 + i * step;
        s += '<rect x="' + x + '" y="' + T0 + '" width="' + step + '" height="' + (H0 - T0 - B0) + '" fill="url(#tqSjh)"><title>' + esc(q.year + '년 ' + sj.stage + ' (삼재 · 전통 참고, 점수 미반영)') + '</title></rect>';
        s += '<rect x="' + (x + 0.5) + '" y="' + (H0 - B0 + 1) + '" width="' + (step - 1) + '" height="4" rx="1" class="tq-sjmark"/>';
      });
      return s;
    }
    // 앞으로 10년 아래 삼재 카드: 내 띠의 삼재 3년(고른 해가 삼재가 아니면 다음 3년), 몇 번째 해인지, 그 단계의 생활 조심 장면, 접힌 설명
    function sjCard(Y) {
      var S = SJ(); if (!S) { var s0 = sjAt(Y); return s0 ? '<p class="tq-sj"><b>' + Y + '년 삼재 · ' + esc(s0.stage) + '</b> <span>전통 민속 참고 신호이며 흐름 점수에는 넣지 않아요.</span></p>' : ''; }
      var c = S.cycle(M, ch.pillars.year.b, Y); if (!c || c.pos < 0) return '';   // 삼재인 해에만 띄운다(2026-11-24)
      var gOf = function (y) { if (NOG) return null; var it = yearItem(y); return it ? gradeOf(it) : null; };
      var steps = c.years.map(function (q, i) { var g = gOf(q.year); return '<button type="button" class="tq-sjs' + (i === c.pos ? ' on' : '') + '" data-y="' + q.year + '"><span><b>' + q.year + '년</b> ' + esc(q.br) + '년' + (q.year === nowY ? ' <em>올해</em>' : '') + '</span><strong>' + esc(q.stage) + '</strong><small>' + esc(q.nick) + (g ? ' · ' + esc(mName()) + ' ' + esc(g.n) : '') + '</small></button>'; }).join('');
      var cur = c.pos >= 0 ? c.years[c.pos] : null, g = gOf(Y);
      var head = cur ? '<b>' + Y + '년은 삼재 3년 중 ' + (c.pos + 1) + '번째 해, ' + esc(cur.stage) + '(' + esc(cur.nick) + ')</b>예요.' + (g ? ' 이 해의 ' + esc(mName()) + ' ' + g.v + '(' + gTag(g) + ')은 삼재로 깎은 값이 아니라 사주와 운의 관계로만 계산한 값이에요.' : '')
        : '<b>' + Y + '년은 삼재가 아니에요.</b> 다음 삼재는 ' + c.start + '~' + (c.start + 2) + '년(' + c.gap + '년 뒤)이고, 그다음은 ' + c.next + '~' + (c.next + 2) + '년이에요.';
      var why = '<p>' + esc(S.WHAT) + ' ' + esc(c.group || '') + '는 ' + c.years.map(function (q) { return esc(q.br); }).join('·') + '년이 삼재예요.</p><ul>' + c.years.map(function (q) { return '<li><b>' + esc(q.stage) + '(' + esc(q.nick) + ')</b> · ' + esc(q.tip) + '</li>'; }).join('') + '</ul><p class="tq-sub">' + esc(S.NOTE) + ' 띠는 입춘 기준 연지(' + esc(M.BR_K[ch.pillars.year.b]) + '년생)로 계산해요.</p>';
      return ('<div class="tq-sjc sg-skip"><p class="tq-sjc-h"><i>삼재</i><b>' + esc(c.group || '') + '</b><span>사주(입춘) 기준 ' + esc(M.BR_K[ch.pillars.year.b]) + '년생 · 전통 참고 · 점수 미반영</span></p><div class="tq-sjsteps">' + steps + '</div><p class="tq-sjc-t">' + head + '</p>' + (cur ? '<p class="tq-sjc-tip">' + esc(cur.tip) + '</p>' : '') + '<details class="tq-sjc-more"><summary>삼재가 뭔가요? · 들삼재·눌삼재·날삼재 읽는 법</summary>' + why + '</details></div>').replace(/<(b|strong)>/g, '<$1 data-mt="1">');   // 안개 테마 글자 색칠(theme-mist.js tone: '삼재'를 나쁨 빨강으로 칠함)에서 빼서 조심 신호색과 섞이지 않게
    }
    function lifeHtml() {
      if (!TG) return '';
      var data; try { data = TG.life(M, ch, metric(), 90); } catch (e) { return ''; }
      if (!data.length) return '';
      var dEl = function (d) { var g = String(d.ganzhi || ''), si = M.STEM_K.indexOf(g[0]); if (si < 0) si = M.STEM.indexOf(g[0]); return si < 0 ? '#8a8f9c' : EL_COL[M.stemEl(si)]; };
      var n = data.length, step = 8, L0 = 30, R0 = 8, T0 = 14, B0 = 30, H0 = 170, W = L0 + R0 + n * step, y = function (v) { return T0 + (100 - v) / 100 * (H0 - T0 - B0); };
      var s = '<svg class="tq-lifesvg" viewBox="0 0 ' + W + ' ' + H0 + '" width="' + W + '" height="' + H0 + '" role="img" aria-label="' + esc('인생 전체 ' + mName() + ' 그래프') + '">';
      real.forEach(function (d, i) { var a = Math.max(0, d.startYear - data[0].year), b = Math.min(n, d.endYear - data[0].year + 1); if (b <= a) return; s += '<rect x="' + (L0 + a * step) + '" y="' + T0 + '" width="' + ((b - a) * step) + '" height="' + (H0 - T0 - B0) + '" fill="' + dEl(d) + '" fill-opacity="' + (i % 2 ? '.07' : '.11') + '"/><text x="' + (L0 + a * step + 3) + '" y="' + (T0 + 10) + '" font-size="9.5" font-weight="700" fill="' + dEl(d) + '">' + esc(d.ganzhi) + '</text>'; });
      s += sjLife(data, L0, step, T0, H0, B0);
      if (NOG) {   // 같은 높이의 오행 색 칸(점수·등급 없음)
        var top0 = T0 + 18, base0 = H0 - B0;
        data.forEach(function (q, i) {
          var x = L0 + i * step, on = q.year === st.y, isNow = q.year === nowY, c = q.el != null && LTm() ? elC(q.el) : '#8a8f9c';
          s += '<rect data-y="' + q.year + '" x="' + (x + 1) + '" y="' + top0 + '" width="' + (step - 2) + '" height="' + (base0 - top0) + '" rx="1.5" fill="' + c + '" fill-opacity=".8"' + (on ? ' stroke="#fff" stroke-width="1.5"' : '') + ' style="cursor:pointer"><title>' + esc(q.year + '년 ' + q.gz + ' · ' + q.age + '세' + (q.el != null && LTm() ? ' · ' + LTm().EL_K[q.el] + ' 기운' : '')) + '</title></rect>';
          if (isNow) s += '<text x="' + (x + step / 2) + '" y="' + (top0 - 4) + '" font-size="9" text-anchor="middle" fill="#cdb27a">지금</text>';
          if (q.age % 10 === 0) s += '<text x="' + (x + step / 2) + '" y="' + (base0 + 13) + '" font-size="9" text-anchor="middle" fill="#8a8f9c">' + q.age + '세</text><text x="' + (x + step / 2) + '" y="' + (base0 + 24) + '" font-size="8" text-anchor="middle" fill="#6c7180">' + q.year + '</text>';
        });
        s += '</svg>';
        return '<details class="tq-fold tq-lifef"><summary>태어나서 90년까지, 해마다 들어오는 기운 펼쳐 보기</summary><h4 class="tq-h4">인생 전체 · 해마다 두드러지는 기운</h4><p class="tq-unit-key"><span class="u-seun"><i>1년</i>가는 칸 하나 = 한 해(세운)</span><span class="u-daeun"><i>10년</i>뒤의 넓은 띠 = 대운 한 구간</span></p><p class="tq-sub">태어난 해부터 90년을 한 해씩 그 해에 두드러지는 오행 색으로 칠했어요(길흉 아님). 칸을 누르면 아래 "지금과 앞으로"에서 그 해가 열려요.</p>' + sjLegend() + '<div class="tq-life">' + s + '</div></details>';
      }
      [0, 50, 100].forEach(function (g) { s += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="rgba(255,255,255,' + (g === 50 ? '.18' : '.08') + ')" ' + (g === 50 ? 'stroke-dasharray="3 3"' : '') + '/><text x="' + (L0 - 5) + '" y="' + (y(g) + 3) + '" font-size="9" text-anchor="end" fill="#8a8f9c">' + g + '</text>'; });
      data.forEach(function (q, i) {
        var x = L0 + i * step, h = Math.max(2, y(0) - y(q.v)), on = q.year === st.y, isNow = q.year === nowY;
        s += '<rect data-y="' + q.year + '" x="' + (x + 1) + '" y="' + (y(0) - h) + '" width="' + (step - 2) + '" height="' + h + '" rx="1.5" fill="' + (useEl(q) ? elC(q.el) : q.sig.c) + '"' + (on ? ' stroke="#fff" stroke-width="1.5"' : '') + ' style="cursor:pointer"><title>' + esc(q.year + '년 ' + q.gz + ' · ' + q.age + '세 · ' + mName() + ' ' + q.v + (useEl(q) ? ' · ' + LTm().EL_K[q.el] + ' 기운' : '') + ' · ' + q.sig.n) + '</title></rect>';
        if (isNow) s += '<text x="' + (x + step / 2) + '" y="' + (y(0) - h - 4) + '" font-size="9" text-anchor="middle" fill="#cdb27a">지금</text>';
        if (q.age % 10 === 0) s += '<text x="' + (x + step / 2) + '" y="' + (H0 - B0 + 13) + '" font-size="9" text-anchor="middle" fill="#8a8f9c">' + q.age + '세</text><text x="' + (x + step / 2) + '" y="' + (H0 - B0 + 24) + '" font-size="8" text-anchor="middle" fill="#6c7180">' + q.year + '</text>';
      });
      s += '</svg>';
      return '<details class="tq-fold tq-lifef"><summary>태어나서 90년까지, 해마다 한 막대로 펼쳐 보기</summary><h4 class="tq-h4">인생 전체 · ' + esc(mName()) + '</h4><p class="tq-unit-key"><span class="u-seun"><i>1년</i>가는 막대 하나 = 한 해(세운)</span><span class="u-daeun"><i>10년</i>뒤의 넓은 띠 = 대운 한 구간</span></p><p class="tq-sub">태어난 해부터 90년을 한 해씩 그렸어요. 막대를 누르면 아래 "지금과 앞으로"에서 그 해가 열려요.</p>' + sjLegend() + '<div class="tq-life">' + s + '</div></details>';
    }
    // 대운 계절 구간(지지가 같은 계절인 대운 최대 30년, 2026-12-16)·지지 계절 3년 구간 — luck-cycle.js(사전 문구 조합, 스위치 luckCycle)
    var LCm = function () { return GF && GF.lc && root.MantraLuckCycle ? root.MantraLuckCycle : null; }, lcSpans = null;
    // 운 분석 층(luck-layers-view.js): 시기 카드 아래 ①외부 환경 ②내 사주 반응 ③상위·하위 운 ④영역 + 지장간, 대운 그래프 위 시대 흐름
    var LV = GF && GF.lv && root.MantraLuckView ? root.MantraLuckView : null;
    if (LV && !DOC.getElementById('lv-css')) { var lvs = DOC.createElement('style'); lvs.id = 'lv-css'; lvs.textContent = LV.CSS + '#hub .lv-sec{--lv-line:rgba(205,178,122,.3)}#hub .lv-era{color:#1b1b1b}#hub .lv-nf{--lv-halo:#e9eef0}#hub .lv-qr.good .lv-qt,#hub .lv-qr.good b,#hub .lv-qr.good .lv-qm,html:not(.theme-mist) #hub .lv-qr.good .lv-qt,html:not(.theme-mist) #hub .lv-qr.good b,html:not(.theme-mist) #hub .lv-qr.good .lv-qm{color:#178a4a!important}#hub .lv-qr.bad .lv-qt,#hub .lv-qr.bad b,#hub .lv-qr.bad .lv-qm,html:not(.theme-mist) #hub .lv-qr.bad .lv-qt,html:not(.theme-mist) #hub .lv-qr.bad b,html:not(.theme-mist) #hub .lv-qr.bad .lv-qm{color:#c9412d!important}html:not(.theme-mist) #hub .lv-qr.good .lv-qt,html:not(.theme-mist) #hub .lv-qr.good b,html:not(.theme-mist) #hub .lv-qr.good .lv-qm{color:#5fd68d!important}html:not(.theme-mist) #hub .lv-qr.bad .lv-qt,html:not(.theme-mist) #hub .lv-qr.bad b,html:not(.theme-mist) #hub .lv-qr.bad .lv-qm{color:#ff7a66!important}#hub .lv-up,#hub b.lv-up,#hub .lv-r.good,#hub .lv-d.good{color:#178a4a!important}#hub .lv-down,#hub b.lv-down,#hub .lv-r.bad,#hub .lv-d.bad{color:#c9412d!important}html:not(.theme-mist) #hub .lv-up,html:not(.theme-mist) #hub b.lv-up,html:not(.theme-mist) #hub .lv-r.good,html:not(.theme-mist) #hub .lv-d.good{color:#5fd68d!important}html:not(.theme-mist) #hub .lv-down,html:not(.theme-mist) #hub b.lv-down,html:not(.theme-mist) #hub .lv-r.bad,html:not(.theme-mist) #hub .lv-d.bad{color:#ff7a66!important}html:not(.theme-mist) #hub .lv-nf{--lv-halo:#17161d}html:not(.theme-mist) #hub .lv-et0{fill:#8fd19c}html:not(.theme-mist) #hub .lv-et1{fill:#f39a86}html:not(.theme-mist) #hub .lv-et2{fill:#ecc970}html:not(.theme-mist) #hub .lv-et3{fill:#dfe3ea}html:not(.theme-mist) #hub .lv-et4{fill:#8fb0ec}'; DOC.head.appendChild(lvs); }
    function lvHtml(it, lvl, extra, raw) { extra = extra || ''; var h = ''; if (LV && it && it._ref && it._ref.p) { try { h = LV.card(M, ch, it._ref.p, lvl, { flags: GF.lv, esc: esc, secret: true, weights: GF.ow || undefined, noFigure: true }); } catch (e) { h = ''; } } if (!h) return extra; if (raw) return extra + h; return '<details class="tq-fold tq-lvf"><summary>더 깊이 보기 · 운과 원국의 구조 · 오행·십성으로 본 이 시기</summary>' + extra + h + '</details>'; }   /* 구조·오행 흐름(structHtml)도 함께 접는다 */
    function pairOf(y) { var LC = LCm(); if (!LC) return null; try { return LC.seunPair(M, ch, y); } catch (e) { return null; } }
    // 2026-12-16 대운 계절 구간(지지 방합이 같은 대운 묶음): 10년 카드 '한눈에 보기'에 '30년 계절' 한 줄 — 인생의 봄·여름·가을·겨울 중 어디, 그 안에서 들어오는·한창인·거두는 10년인지(좋고 나쁨 없음)
    function spanOf(p) { var LC = LCm(); if (!LC || !LC.daeunSpans || !p) return null; try { if (!lcSpans) lcSpans = LC.daeunSpans(M, ch, { year: nowY }); var i = ch.daeun.list.indexOf(p), k = LC.spanIndexOf(lcSpans, i); return k < 0 ? null : { s: lcSpans[k], d: lcSpans[k].decades.filter(function (d) { return d.i === i; })[0] }; } catch (e) { return null; } }
    // 2026-12-16 대운 칸 위 계절 띠(만세력 운세 흐름 탭과 같은 묶음): 지지가 같은 계절(방합)인 대운 칸들 위에 '수(水) 인생의 겨울 13~42세'. 좋고 나쁨 없음
    var DB = null;
    function dBands(items) {
      if (DB !== null) return DB; DB = ''; var LC = LCm(); if (!LC || !LC.daeunSpans) return DB;
      try { if (!lcSpans) lcSpans = LC.daeunSpans(M, ch, { year: nowY }); var pos = {}; items.forEach(function (it, i) { if (!it.pre) pos[it.idx] = i + 1; });
        DB = lcSpans.map(function (s) { var c = pos[s.idx[0]]; return c && s.season ? '<span class="tq-band e' + s.mainEl + '" style="grid-column:' + c + ' / span ' + s.idx.length + '">' + esc(M.EL_K[s.mainEl] + '(' + M.EL[s.mainEl] + ') 인생의 ' + s.season) + ' <small>' + s.startAge + '~' + s.endAge + '세</small></span>' : ''; }).join(''); } catch (e) { DB = ''; }
      return DB;
    }
    function qkHtml(it, lvl, cp) {
      if (!LV || !LV.quick || !it || !it._ref || !it._ref.p) return '';
      var extra = [], pr = lvl === 'seun' ? pairOf(it.year) : null, sp = lvl === 'daeun' ? spanOf(it._ref.p) : null;
      if (sp && sp.d && sp.s.season) extra.push(['30년 계절', '인생의 <b>' + esc(sp.s.season) + '</b> · 그 안에서 ' + esc(sp.d.posWord) + '이에요. <small class="tq-q-sm">' + sp.s.startYear + '~' + sp.s.endYear + '년 대운 지지 ' + esc(sp.s.items.map(function (x) { return M.BR[x.b]; }).join('·')) + '</small>', '', '30년 단위로 크게 보면 인생의 <b>' + esc(sp.s.season) + '</b>이고, 그중에서도 ' + esc(sp.d.posWord) + '이에요.']);
      if (pr) extra.push(['3년 흐름', esc(pr.hook) + ' <small class="tq-q-sm">' + pr.start + '~' + pr.end + '년 지지 ' + esc(M.EL_K[pr.el]) + '</small>', pr.tone === 'good' ? 'good' : pr.tone === 'bad' ? 'bad' : '', pr.start + '년부터 ' + pr.end + '년까지는 ' + esc(String(pr.hook).split('— ').pop()) + '이에요.']);
      var after = cp && cp.trap ? [['조심할 것', esc(cp.trap)]] : [];
      try { return LV.quick(M, ch, it._ref.p, lvl, { flags: GF.lv, esc: esc, secret: true, weights: GF.ow || undefined, extra: extra, todo: cp && cp.do, after: after, plain: NOG, prose: NOG }); } catch (e) { return ''; }
    }
    // 오행 겹쳐 보기 그림(만세력과 같은 그림): 시기 카드 안에 접지 않고 바로 보인다
    function ovFig(it, lvl) { if (!LV || !GF.lv.luckOverlay || !it || !it._ref || !it._ref.p) return ''; try { return LV.overlayFigure(M, ch, it._ref.p, lvl, { flags: GF.lv, esc: esc, secret: true, weights: GF.ow || undefined }); } catch (e) { return ''; } }
    // 뚜렷한 신호 자동 알림은 2026-11-20 사용자 요청으로 만세력에서만 띄운다(타임라인 알림 제거, luck-alerts.js 는 index.html 에서만 쓴다)
    // 2026-11-24: 판단 근거는 십성·통합 용신 이름만(점수 구성·비중·평균 같은 계산 값은 타임라인에서 숨김)
    var SAFE_BASIS = function (b) { return /^(십성|통합 용신)/.test(String(b || '')); };
    function lcSteps(r) { return '<ol class="tq-lc-steps"><li><b>계절의 특징</b>' + esc(r.steps.trait) + '</li><li><b>나에게 미치는 영향</b>' + esc(r.steps.impact) + '</li><li><b>추천 전략</b>' + esc(r.steps.strategy) + '</li></ol>' + (r.basis && r.basis.filter(SAFE_BASIS).length ? '<details class="tq-how"><summary>판단 근거 보기</summary><ul class="tq-lc-basis">' + r.basis.filter(SAFE_BASIS).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul><p class="tq-sub">미리 써 둔 문구를 이 사주의 계산값으로 골라 조합했어요(AI 미사용). 흐름 점수는 바꾸지 않아요.</p></details>' : ''); }
    // 장기 운세 요약(2026-11-18): 대운 3개를 하나의 오행·하나의 길흉으로 묶던 30년 구간 판정을 걷고, 대운마다의 흐름과 그 사이 변화를 순서대로 보여 준다(luck-cycle.js longSummary)
    // 2026-12-16 자세히 보기(간단 보기 아님)도 대운 계절 구간으로: 계절 목록 + 지금 계절의 특징(좋고 나쁨 문장 없음). 장기 운세 요약은 계절 묶음이 없을 때만
    function spanHtml() {
      var LC = LCm(); if (!LC) return ''; if (SIMPLE) return '';
      if (LC.daeunSpans) { try { if (!lcSpans) lcSpans = LC.daeunSpans(M, ch, { year: nowY }); var cI = real.filter(function (x) { return x.isCurrent; })[0], ck = cI ? LC.spanIndexOf(lcSpans, cI.idx) : -1, s0 = lcSpans[ck >= 0 ? ck : 0];
        if (s0 && s0.season) return '<div class="tq-lc"><p class="tq-lc-k">대운 계절 구간 · 지지가 같은 계절인 대운 묶음</p><ol class="tq-lc-steps">' + lcSpans.map(function (s, k) { return '<li' + (k === ck ? ' style="font-weight:700"' : '') + '><b>' + (k === ck ? '지금 · ' : '') + '인생의 ' + esc(s.season) + '</b> ' + s.startAge + '~' + s.endAge + '세 (' + s.startYear + '~' + s.endYear + '년) · ' + s.decades.map(function (d) { return esc(d.posWord.replace(/ 10년$/, '')); }).join(' → ') + '</li>'; }).join('') + '</ol><p class="tq-sub">' + esc(s0.steps.trait) + '</p></div>'; } catch (e) { } }
      if (!LC.longSummary) return '';
      try { var r = LC.longSummary(M, ch); if (!r || !r.rows.length) return '';
        if (SIMPLE) return '';   /* 2026-12-04 사용자 결정: 무료 화면에서 '장기 운세 요약'은 뺀다(흐름 부담·주의·점수가 드러남) */
        return spanBody(r);
      } catch (e) { return ''; }
    }
    function spanBody(r) {
      try {
        return '<div class="tq-lc"><p class="tq-lc-k">장기 운세 요약 · 대운 ' + r.rows.length + '개를 순서대로</p><ol class="tq-lc-steps">' + r.rows.map(function (x) { return '<li' + (x.tense === 'now' ? ' style="font-weight:700"' : '') + '><b>' + (x.tense === 'now' ? '지금 · ' : x.tense === 'past' ? '지난 · ' : '다음 · ') + esc(x.gz) + '</b>' + esc(x.text) + '</li>'; }).join('') + '</ol>' + (r.shifts.length ? '<p class="tq-sub">' + r.shifts.map(function (t) { return esc(t.text); }).join('<br>') + '</p>' : '') + '<p class="tq-sub">' + esc(r.note) + '</p></div>';
      } catch (e) { return ''; }
    }
    var EL3 = function (r) { return M.EL_K[r.el] + '(' + (r.season || '') + ')'; };
    function pairHtml(y) {
      var LC = LCm(); if (!LC) return '';
      // 2026-11-18(12-16 지지 계절 3년으로): 계절 3년 구간 — 핵심·특징·나에게·해 볼 것 한 줄씩, 전체 문장과 판단 근거는 접는다(세운 카드 '더 깊이 보기' 안)
      try { var r = LC.seunPair(M, ch, y || st.y); if (!r) return '';
        var sent = function (t, n) { var m = String(t || '').match(/[^.!?]+[.!?]/g) || [String(t || '')]; return m.slice(0, n || 1).join(' ').trim(); };
        var yrs = (r.years || []).map(function (y) { return '<span class="tq-q-yr' + (y.year === st.y ? ' on' : '') + '">' + y.year + ' ' + esc(y.gz || '') + '</span>'; }).join('');
        var row = function (k, v) { return v ? '<p class="tq-q-r"><span class="tq-q-k">' + k + '</span><span>' + v + '</span></p>' : ''; };
        return '<div class="tq-lc tq-q"><p class="tq-lc-k">' + esc(EL3(r)) + ' 3년 구간 ' + esc(r.start + '~' + r.end + '년') + '</p>' + (yrs ? '<p class="tq-q-yrs">' + yrs + '</p>' : '') +
          row('핵심', '<b>' + esc(r.hook) + '</b>') + row('특징', esc(sent(r.steps.trait))) + row('나에게', esc(sent(r.steps.impact, 2))) + row('해 볼 것', esc(r.steps.strategy)) +
          '<details class="tq-fold"><summary>자세히 보기 · 3년 전체 풀이와 판단 근거</summary>' + lcSteps(r) + '</details></div>'; } catch (e) { return ''; }
    }
    // 상세 카드 보강: 고른 지표 점수·신호, 분야별 지수, 운+원국 구조·오행 흐름
    // ── 지표 풀이(2026-11-25, 만세력 운세 흐름 탭과 같은 기준): 지표(인연·재물·직업·건강)를 고른 채 시기를 누르면 카드 맨 위에 그 지표 풀이.
    //    점수·등급은 엔진 값 그대로(timeline-graph domainOf·sigMetric), 등급별 한 줄은 luck-element-theme.js gradeLine.
    //    타임라인은 계산 근거를 숨긴다(2026-11-24): 성분 점수는 빼고, 이유 문장 안의 숫자(흐름 점수·비율)도 지운다.
    function josaWa(w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 ? '과' : '와'; }
    function plainReason(t) { return String(t || '').replace(/(\S+?)\([^)]*\)\s+\1(?=[\s·])/g, '$1').replace(/\s*\([^)]*\d[^)]*\)/g, '').replace(/\s*-?\d+(\.\d+)?%(·-?\d+(\.\d+)?%)*/g, '').replace(/\s+-?\d+(\.\d+)?(?=\s*—)/g, '').replace(/\s*—\s*/g, ' — ').replace(/\s{2,}/g, ' ').replace(/(^|\s)(\S+) \2(?=\s)/g, '$1$2').trim(); }
    function unitW(lvl) { return { daeun: '이 10년', seun: '이 해', wolun: '이 달' }[lvl] || ''; }
    function domFocus(it, lvl) {
      var m = metric(); if (!TG || m === 'flow' || !it || !it._ref) return '';
      var r; try { r = TG.domainOf(M, ch, it._ref.p, lvl)[m]; } catch (e) { r = null; } if (!r) return '';
      var sg = TG.sigMetric(m, r.score), T = LTm(), hook = T && T.gradeLine ? T.gradeLine(m, sg.k) : '';
      var calm = /무난|뚜렷한 쏠림이 없/.test(r.summary || '') && sg.k !== 'ok';   // 엔진 요약(절대 기준)이 '무난'인데 등급(이 사주 평소 대비)이 좋음·조심이면 요약은 뺀다
      var rs = (r.reasons || []).map(plainReason).filter(function (t, i, a) { return t && !/\d/.test(t) && a.indexOf(t) === i; }).slice(0, 3);   // 숫자가 남은 문장은 뺀다(계산 근거 숨김)
      var fl = root.MantraLuckGrade && it.scores && it.scores.fit != null ? root.MantraLuckGrade.flow(it.scores.fit).n : '';
      var html = '<div class="tq-dfocus" style="--c:' + sg.c + '"><p class="tq-df-h"><b>' + esc(mName()) + '운 풀이</b><small>' + unitW(lvl) + ' 기준</small><span class="tq-df-s"><b>' + Math.round(r.score) + '</b>' + sgChip(sg) + '</span></p>' +
        (hook ? '<p class="tq-df-hook">' + esc(hook) + '</p>' : '') +
        (!calm && r.summary ? '<p class="tq-sub">' + esc(r.summary) + '</p>' : '') +
        (rs.length ? '<ul class="tq-df-r">' + rs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="tq-sub">' + (fl ? '이 시기 전체 흐름은 ' + esc(fl) + '이에요.' + (fl !== sg.n ? ' ' + esc(mName()) + ' 지표와는 따로 계산해서 다를 수 있어요.' : '') : '') + ' 예측이 아니라 흐름을 읽는 참고예요.</p></div>';
      return html;
    }
    function domHtml(it, lvl) {
      if (!TG || !it._ref) return '';
      var r; try { r = TG.domainOf(M, ch, it._ref.p, lvl); } catch (e) { return ''; }
      var cell = function (k, label) { var x = r[k]; if (!x) return ''; var sg = TG.sigMetric(k, x.score); return '<div class="tq-dc' + (metric() === k ? ' on' : '') + '"><span>' + label + '</span><b>' + Math.round(x.score) + '</b>' + sgChip(sg) + '</div>'; };
      var m = metric(), sel = m !== 'flow' && r[m] && !domFocus(it, lvl) ? r[m] : null;
      var top = sel ? '<p class="tq-dsel"><b>' + esc(mName()) + ' ' + Math.round(sel.score) + '</b> ' + sgChip(TG.sigMetric(m, sel.score)) + (sel.tags && sel.tags.length ? ' <span>' + esc(sel.tags.join(' · ')) + '</span>' : '') + '</p>' + (sel.summary ? '<p class="tq-sub">' + esc(sel.summary) + '</p>' : '') : '';
      var loss = (m === 'wealth' || m === 'windfall') && r.windfall && r.windfall.loss ? '<p class="tq-sub">뜻밖의 재물손실 위험 <b>' + Math.round(r.windfall.loss.score) + '</b> ' + sgChip(TG.sigMetric('windfallLoss', r.windfall.loss.score)) + ' (낮을수록 좋음)</p>' : '';
      return '<div class="tq-dom">' + top + loss + '<div class="tq-dg">' + cell('love', '인연') + cell('wealth', '재물') + cell('career', '직업') + cell('health', '건강') + '</div></div>';
    }
    function structHtml(it, lvl) {
      if (!TG || !it._ref) return '';
      var s = TG.structure(M, ch, it._ref.p, lvl); if (!GF || !GF.ef) s.flow = null;
      if (!s.flow && !s.patterns.length) return '';
      return '<div class="tq-st">' + (s.flow ? '<p><b>오행 흐름 · ' + esc(s.flow.verdict) + '</b> <span>' + esc(s.flow.word) + '</span></p><p class="tq-sub">' + esc(s.flow.text) + '</p>' : '') +
        (s.patterns.length ? '<p class="tq-sub">이 운이 원국과 만드는 구조: ' + s.patterns.map(function (p) { return '<i class="tq-pat ' + (NOG ? '' : p.good ? 'g' : 'b') + '" title="' + esc(p.label || '') + '">' + esc(p.name) + '</i>'; }).join(' ') + '</p>' : '') + '</div>';
    }
    // 지금과 앞으로 맨 위: 앞으로 10년의 좋은 해·조심할 해(고른 지표 기준) + 삼재
    function tenHtml() {
      if (!TG) return '';
      if (NOG) {   // 앞으로 10년 들어오는 운(좋은 해·조심할 해 대신 해마다 간지·십신)
        var chips = []; for (var yy = nowY; yy < nowY + 10; yy++) { var it = yearItem(yy); if (!it) continue; var v = valOf(it), E = useEl(v) ? v.el : null; chips.push('<button type="button" class="tq-ychip' + (yy === st.y ? ' on' : '') + '" data-y="' + yy + '"' + (E != null ? ' style="--bc:' + elC(E) + '"' : '') + (SIMPLE ? ' title="' + esc(it.ganzhi + '년 · ' + TGN(it)) + '"' : '') + '>' + yy + (SIMPLE ? '년' : ' ' + esc(it.ganzhi)) + (TGN(it) ? ' <b>' + esc(TGW(it)) + '</b>' : '') + '</button>'); }
        return '<div class="tq-ten"><p class="tq-mh"><b>앞으로 10년 들어오는 운</b><span>' + nowY + '~' + (nowY + 9) + '년 · ' + (SIMPLE ? '색은 그해 지지의 기운 · 누르면 그해가 열려요' : '색은 두드러지는 오행') + '</span></p><p class="tq-trow">' + chips.join('') + '</p></div>' + sjCard(st.y);
      }
      var t; try { t = TG.tenYears(M, ch, nowY, metric()); } catch (e) { return ''; }
      var chip = function (q) { return '<button type="button" class="tq-ychip' + (q.year === st.y ? ' on' : '') + '" data-y="' + q.year + '" style="--bc:' + (useEl(q) ? elC(q.el) : q.sig.c) + '">' + q.year + ' ' + esc(q.gz) + ' <b>' + q.v + '</b></button>'; };
      var sj = TG.samjae(M, ch, st.y);
      return '<div class="tq-ten"><p class="tq-mh"><b>앞으로 10년 · ' + esc(mName()) + '</b><span>' + nowY + '~' + (nowY + 9) + '년</span></p>' +
        '<p class="tq-trow"><span>좋은 해</span>' + (t.good.length ? t.good.map(chip).join('') : '<em>뚜렷이 좋은 해가 없어요</em>') + '</p>' +
        '<p class="tq-trow"><span>조심할 해</span>' + (t.bad.length ? t.bad.map(chip).join('') : '<em>뚜렷이 조심할 해가 없어요</em>') + '</p></div>' +
        sjCard(st.y, sj);
    }
    var TGM0 = root.MantraTenGodLuck, legend = TGM0 ? '<ul class="tq-leg" aria-label="십신">' + TGM0.TG.map(function (n) { return '<li class="k-tg-' + TGM0.GKEY[TGM0.groupOf(n)] + '"><i></i><b>' + n + '</b><span>' + esc(TGM0.MEAN[n]) + '</span></li>'; }).join('') + '</ul>' : '';

    /* ── 영역 1: 태어난 순간 ── */
    function birthHtml() {
      var order = ['hour', 'day', 'month', 'year'], lab = { hour: '시주', day: '일주', month: '월주', year: '연주' };
      // 2026-11-13: 원국을 만세력처럼 자세히 — 주제별 풀이(/report/v2/)와 같은 공용 표(report/natal-table.js)
      var cols = root.MantraNatal ? '<div class="mt-natal">' + root.MantraNatal.html(M, Object.assign({}, ch, { hourKnown: true }), { tip: tip }) + '</div>' : '';
      // 원국 한눈에 보기(2026-11-20): 신강신약·통근·용신/기신·격국 — 만세력 원국 탭과 같은 natal-overview.js
      var ovw = ''; try { var NO = root.MantraNatalOverview; if (NO) { NO.injectCss(DOC); ovw = NO.html(M, ch, { esc: esc, term: function (k) { return tip(k); } }); } } catch (e) { ovw = ''; }
      // 원국표 아래 '표 읽는 법' 긴 설명은 접는다(natal-table.js 는 상세풀이와 같이 쓰므로 여기서만 감싼다)
      cols = cols.replace(/<p class="tq-sub">(글자 색은 다섯 가지 기운[\s\S]*?)<\/p>/, '<details class="tq-fold tq-more tq-readhow"><summary>표 읽는 법 <span>글자 색 · 지장간 · 12운성 · 십성</span></summary><p class="tq-sub">$1</p></details>');
      var fold = function (title, sub, inner, open) { return inner ? '<details class="tq-fold tq-more tq-bfold"' + (open ? ' open' : '') + '><summary>' + title + ' <span>' + sub + '</span></summary>' + inner + '</details>' : ''; };
      var ovBox = ovw ? '<div class="tq-box tq-ov" style="display:block">' + ovw + '</div>' : '';
      // 2026-12-13 사용자: 원국표 아래 신강신약·통근·용신 카드(쉬운 말) — 간단 보기에서도 바로 보이게
      var ovPlain = ''; try { var NP = root.MantraNatalOverview; if (NP && NP.plainHtml) { NP.injectCss(DOC); ovPlain = NP.plainHtml(M, ch, { esc: esc }); } } catch (e) { ovPlain = ''; }
      if (ovPlain) cols += '<div class="tq-ovp">' + ovPlain + '</div>';
      var pc = (ch.weights && ch.weights.pct) || [], gr = (ch.weights && ch.weights.groups) || [], mi = 0; for (var i = 1; i < gr.length; i++) if (gr[i] > gr[mi]) mi = i;
      var AMT = function (v) { return v < 0.5 ? '없음' : v < 10 ? '적음' : v < 30 ? '보통' : '많음'; };   // 2026-12-10 사용자: % 대신 많음·보통·적음
      // 2026-12-13 사용자: 십성 비율은 십성 용어 중심 — 다섯 묶음마다 원국 글자의 십성(비견·겁재…) 개수, 오행은 아래 보조
      var TG10 = { 비겁: ['비견', '겁재'], 식상: ['식신', '상관'], 재성: ['편재', '정재'], 관성: ['편관', '정관'], 인성: ['편인', '정인'] }, tgN = {};
      try { ['year', 'month', 'day', 'hour'].forEach(function (p) { var c = ch.cells && ch.cells[p]; if (!c || (p === 'hour' && ch.hourKnown === false)) return; [c.stemTG, c.branchTG].forEach(function (t) { if (t && t !== '일간') tgN[t] = (tgN[t] || 0) + 1; }); }); } catch (e) { }
      var tgCss = '<style>#hub .tq-tg{display:grid;gap:8px;margin-top:4px}#hub .tq-tgr{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px 10px;padding:8px 10px;border:1px solid var(--line);border-radius:12px}#hub .tq-tgr.big{border-color:var(--accent,#c39b4a)}#hub .tq-tgr>b{font-size:15px;white-space:nowrap}#hub .tq-tge{font-style:normal;font-size:11.5px;font-weight:800;padding:1px 7px;border-radius:6px;margin-left:4px;vertical-align:2px}#hub .tq-tgr>em{font-style:normal;font-size:12px;font-weight:800;opacity:.8}#hub .tq-tgb{grid-column:1/-1;height:9px;border-radius:999px;background:rgba(127,127,127,.15);overflow:hidden}#hub .tq-tgb>i{display:block;height:100%;border-radius:999px}#hub .tq-tgr .tq-tgc{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px}#hub .tq-tgc>span{font-size:12.5px;padding:2px 9px;border-radius:999px;background:rgba(127,127,127,.12)}#hub .tq-tgc>span.z{opacity:.45}#hub .tq-tgr small{font-size:11.5px;opacity:.7}#hub .tq-elh{margin:14px 0 4px;font-size:12.5px;font-weight:800;opacity:.75}</style>';
      // 2026-12-13 사용자: 만세력 오행·강약 탭의 오행 오각 순환 그래프(생·극)를 위에 — 설명 문장 없이 그림과 범례만
      var pent = ''; try { var LVp = root.MantraLuckView; if (LVp && LVp.natalPentagon) pent = '<div class="tq-pent">' + LVp.natalPentagon(M, ch) + '<p class="tq-pleg"><span><i style="background:#8a90a0"></i>실선: 생(도와줌)</span><span><i style="background:#d9694f"></i>점선: 극(누름)</span><span>원 크기 = 비율</span></p></div>'; } catch (e) { pent = ''; }
      tgCss = tgCss.replace('</style>', '#hub .tq-pent{max-width:380px;margin:0 auto 10px}#hub .tq-pent svg{display:block;width:100%;height:auto}#hub .tq-pleg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;font-size:11.5px;opacity:.75;margin:2px 0 0}#hub .tq-pleg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:0}</style>');
      var EL_TG = ['#2FA866', '#E8402F', '#F5B921', '#D9DDE5', '#2B303C'];   // 2026-12-13 사용자: 오행 색 맞춤(수=검정, 만세력·원국 카드와 같은 색)
      var els = G.elements ? tgCss + '<div class="tq-box"><h4>' + tip('십성') + ' · 오행 비율</h4>' + pent + '<div class="tq-tg">' + GROUPS5.map(function (n, i) { var v = Math.round(gr[i] || 0); var ge = (M.stemEl(ch.pillars.day.s) + i) % 5; return '<div class="tq-tgr' + (i === mi ? ' big' : '') + '"><b>' + esc(n) + ' <i class="tq-tge" style="background:' + (ge === 3 ? '#C9D0DB' : EL_TG[ge]) + ';color:' + (ge === 2 || ge === 3 ? '#2b2b2b' : '#fff') + '">' + EL_HJ[ge] + ' ' + M.EL_K[ge] + '</i></b><small></small><em>' + AMT(v) + '</em><div class="tq-tgb"><i style="width:' + Math.max(2, Math.min(100, v * 2)) + '%;background:' + (ge === 3 ? '#A9B2C2' : EL_TG[ge]) + '"></i></div><div class="tq-tgc">' + TG10[n].map(function (t) { var k = tgN[t] || 0; return '<span class="' + (k ? '' : 'z') + '">' + tip(t) + ' ' + k + '</span>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
        '<p class="tq-sub">가장 큰 비중은 <b>' + GROUPS5[mi] + '</b>이에요. 십성마다 붙은 오행이 그 십성의 기운이에요. 숫자는 원국 ' + Object.keys(tgN).reduce(function (s, k) { return s + tgN[k]; }, 0) + '글자(일간 제외) 가운데 그 십성인 겉 글자 수이고, 많음·보통·적음은 지장간과 계절까지 따진 세력이에요.</p>' +
        '</div>' : '';
      var z = ch.ziwei, zw = '';
      if (G.ziwei) {
        if (z) { var mp = z.palaces.filter(function (p) { return p.name === '명궁'; })[0], sp = z.palaces.filter(function (p) { return p.shen; })[0]; zw = '<div class="tq-box"><h4>자미두수 명반 요약</h4><dl class="tq-dl"><div><dt>명궁 주성</dt><dd>' + esc(mp && mp.main.length ? mp.main.join(' · ') : '주성 없음') + '</dd></div><div><dt>오행국</dt><dd>' + esc(z.gukEl) + ' (' + z.guk + '국)</dd></div><div><dt>명주 · 신주</dt><dd>' + esc(z.mingju + ' · ' + z.shinju) + '</dd></div>' + (sp ? '<div><dt>신궁</dt><dd>' + esc(sp.name) + '</dd></div>' : '') + '</dl><p class="tq-sub">삼합파 기준 명반입니다. 생일은 음력으로 바꿔 계산하며, 태어난 시각이 정확할수록 잘 맞습니다.</p></div>'; }
        else zw = '<div class="tq-box"><h4>자미두수 명반 요약</h4><p class="tq-sub">태어난 시각을 모르면 명반을 세울 수 없습니다.</p></div>';
      }
      // 원국 바로 아래 오행 흐름(2026-11-18, 만세력 오행·강약 탭과 같은 그림·판정 — luck-layers-view.js natalFlowFigure)
      var nf = ''; try { nf = LV ? LV.natalFlowFigure(M, ch, { esc: esc }) : ''; } catch (e) { nf = ''; }
      var nfBox = nf ? '<div class="tq-box tq-nf"><h4>내 사주의 기운 흐름 <small>오행이 서로 돕고(생) 누르는(극) 모습</small></h4>' + nf + '</div>' : '';   // 일간·일주와 오행·십성 아래에 둔다(2026-11-18)
      // 2026-11-23: 명리를 모르는 사용자를 위해 전문 표(원국표·원국 한눈에·오행·십성·기운 흐름·자미두수)는 '명리 자세히 보기'로 접는다. 일간·일주 소개는 그대로 보인다.
      var proOpen = true; try { proOpen = sessionStorage.getItem('mt_tl_pro') !== '0'; } catch (e) { }   // 2026-12-01 사용자 요청: 원국은 기본으로 펼침(이 탭에서 접으면 그대로 기억)
      var hourNote = ch.hourKnown ? '' : '<p class="tq-sub">태어난 시각을 몰라 시주(時柱) 없이 계산했어요. 일간·일주는 날짜로 정해져서 그대로예요.</p>';
      return hourNote +
        '<div class="tq-two tq-two-me"><div class="tq-box tq-me"><h4>' + tip('일간') + ' · ' + tip('일주') + '</h4><p class="tq-ju"><b>' + esc(M.STEM[day.s] + M.BR[day.b]) + '</b><span>' + esc(ju) + '일주</span></p>' + (ig ? '<p class="tq-line">' + esc(String(ig.line).replace(/\n/g, ' ')) + '</p>' : '') + (jc ? '<p class="tq-trait">' + esc(jc.trait) + '</p>' : S5.strength ? '<p class="tq-trait">' + esc(S5.strength) + '</p>' : '') +
        '<a class="tq-lnk" href="#/awaken?replay=1&to=timeline" data-track="fortune_content_click" data-p="ilju_replay">일주 각성 영상 다시 보기 →</a></div></div>' +
        '<details class="tq-pro" data-pro' + (proOpen ? ' open' : '') + '><summary><b>내 원국</b><span>태어난 순간의 여덟 글자</span></summary>' + cols +
          fold('원국 한눈에 보기', '강약 · 필요한 기운 · 격', SIMPLE ? '' : ovBox) + fold('십성 · 오행 비율', '나와 다른 글자의 관계', els, true)   /* 2026-12-13 사용자: 원국 카드와 함께 기본 펼침 */ + fold('내 사주의 기운 흐름', '기운끼리 돕고 누르는 모습', SIMPLE ? '' : nfBox) + (SIMPLE ? '' : fold('자미두수', '별자리로 본 나', G.ziwei && TG && TG.ziwei ? zwHtml() : zw))   /* 2026-12-04 사용자 결정: 간단 보기(무료)에서 자미두수 접기는 뺀다 */  + '</details>';
    }
    // 2026-11-13: 자미두수 — 만세력 자미두수 탭의 "쉽게 보기"와 10년 대한·유년 그래프(같은 계산: timeline-graph.js ziwei)
    function zwHtml() {
      var z; try { z = TG.ziwei(M, ch, now); } catch (e) { z = null; }
      if (!z) return '<div class="tq-box"><h4>자미두수 쉽게 보기</h4><p class="tq-sub">태어난 시각을 모르면 자미두수 명반을 세울 수 없어요.</p></div>';
      var bars = function (items, o) {
        var n = items.length, step = o.step, W = n * step, H = o.h, T0 = 22, B0 = o.b, base = H - B0, hMax = base - T0;
        var s = '<svg class="tq-zwsvg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.label) + '"><line x1="0" x2="' + W + '" y1="' + (base - hMax * 0.5) + '" y2="' + (base - hMax * 0.5) + '" stroke="rgba(255,255,255,.15)" stroke-dasharray="3 3"/><text x="' + (W - 2) + '" y="' + (base - hMax * 0.5 - 3) + '" text-anchor="end" font-size="9" fill="#8a8f9c">내 평균(50)</text>';
        items.forEach(function (it, i) {
          var cx = step * (i + 0.5), h = hMax * it.v / 100, top = base - h;
          if (it.cur) s += '<rect x="' + (cx - step / 2) + '" y="0" width="' + step + '" height="' + H + '" fill="rgba(205,178,122,.10)"/>';
          s += '<rect x="' + (cx - 14) + '" y="' + top + '" width="28" height="' + h + '" rx="4" fill="' + it.col + '"' + (it.cur ? ' stroke="#fff" stroke-width="1.5"' : '') + '/><text x="' + cx + '" y="' + (top - 5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#C9C2B2">' + it.v + '</text>';
          s += o.label2(it, cx, base);
        });
        return '<div class="tq-zwchart">' + s + '</svg></div>';
      };
      var dh = bars(z.daehan, { step: 50, h: 190, b: 50, label: '10년 대한 흐름', label2: function (it, cx, base) { return '<text x="' + cx + '" y="' + (base + 14) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#E9E4D8">' + esc(it.name) + '</text><text x="' + cx + '" y="' + (base + 27) + '" text-anchor="middle" font-size="9.5" fill="#8a8f9c">' + it.from + '~' + it.to + '세</text>' + (it.cur ? '<text x="' + cx + '" y="' + (base + 40) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#cdb27a">▲ 지금</text>' : ''); } });
      var lv = bars(z.liu, { step: 56, h: 180, b: 48, label: '유년 흐름', label2: function (it, cx, base) { return '<text x="' + cx + '" y="' + (base + 14) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#E9E4D8">' + it.Y + '</text><text x="' + cx + '" y="' + (base + 27) + '" text-anchor="middle" font-size="9.5" fill="#8a8f9c">' + esc(it.name) + ' · ' + it.age + '세</text><text x="' + cx + '" y="' + (base + 40) + '" text-anchor="middle" font-size="9"><tspan fill="#7FD3A0">록' + esc(it.lu) + '</tspan> <tspan fill="#EB6B5B">기' + esc(it.gi) + '</tspan></text>'; } });
      return '<div class="tq-box tq-zw"><h4>자미두수 쉽게 보기 <small>자미두수 용어 옆 괄호에 쉬운 풀이를 붙였어요</small></h4><div class="tq-zw-rows">' + z.rows.map(function (r) { return '<div class="tq-zw-row"><span>' + esc(r.t) + '</span><p>' + r.b + (r.s ? '<br><small>' + esc(r.s) + '</small>' : '') + '</p></div>'; }).join('') + '</div>' + (SIMPLE ? '</div>' : '' +
        '<details class="tq-fold"><summary>10년·해마다 자미두수 흐름 보기</summary>' +
        '<h4 class="tq-h4">10년 대한 흐름 <small>막대 = 그 10년 동안 명궁 역할을 하는 칸의 강도</small></h4>' + dh + '<p class="tq-sub">칸 하나가 10년이에요. 금색 배경이 지금 걷는 대한이며, 막대가 높을수록 그 10년은 해당 영역을 중심으로 힘이 실린다고 읽어요.</p>' +
        '<h4 class="tq-h4">유년 흐름 <small>앞으로 10년</small></h4>' + lv + '<p class="tq-sub">막대는 그해 명궁 역할을 하는 칸의 강도, 아래 글자는 그해 화록(초록)·화기(빨강)가 떨어지는 영역이에요. 점수는 좋고 나쁨의 판정이 아니라 내 명반 안에서 비교한 상대 지표예요. 삼합파 기준이며 태어난 시각이 정확할수록 잘 맞아요.</p></details></div>');   /* 2026-12-04 사용자 결정: 무료 화면(간단 보기)에서 10년·해마다 자미두수 점수 흐름은 뺀다 */
    }

    /* ── 영역 2: 인생 전체의 흐름 ── */
    var LIFE_AFTER = '';
    // 2026-12-16 사용자 "'지금 나의 운'은 '인생의 큰 물줄기' 카드랑 합쳐서 대운(10년)-세운-월운 순으로": 간단 보기(홈)는 두 영역을 한 영역(now)으로.
    //   ① 10년(대운) 칸 + 고른 10년 풀이 → ② 그 10년 안의 해 칸 + 고른 해 풀이 → ③ 그해 달 칸 + 고른 달 풀이. 대운을 누르면 해가 그 10년 안으로(올해가 들어 있으면 올해) 옮겨 간다
    var MERGE = !!SIMPLE;
    function yearsChart(sel) {
      var ys = years(sel.startYear);
      return '<h4 class="tq-h4">' + sel.startYear + '~' + sel.endYear + '년 · 이 10년 안의 해</h4><p class="tq-sub">해를 누르면 바로 아래에 그해의 운과 달마다의 운이 열려요.</p>' + barChart(ys, { label: sel.ganzhi + ' 대운 안의 해별 흐름', cls: 'seun', attr: function (it) { return 'data-y="' + it.year + '"'; }, sel: function (it) { return st.y === it.year; }, now: function (it) { return !!it.isNow; }, name: function (it) { return it.year + '년 ' + it.ganzhi + ' 세운'; }, top: function (it) { return String(it.year).slice(2) + '년'; }, head: function (it) { return it.year + (it.age != null ? ' · ' + it.age + '세' : ''); }, sub: function (it) { return it.age + '세'; }, sj: function (it) { return sjAt(it.year); } }) + (ys.some(function (it) { return sjAt(it.year); }) ? sjLegend() : '');
    }
    function flowHtml() {
      var graph = G.daeun ? barChart(dl, { label: '대운 흐름 그래프', cls: 'daeun' + (dBands(dl) ? ' tq-bands' : ''), pre: dBands(dl), attr: function (it) { return 'data-d="' + it.idx + '"'; }, sel: function (it) { return st.d === it.idx; }, now: function (it) { return !!it.isCurrent; }, name: function (it) { return it.startAge + '~' + it.endAge + '세 ' + it.ganzhi + ' 대운'; }, top: function (it) { return it.startAge + '세'; }, head: function (it) { return it.startAge + '세 · ' + it.startYear; }, sub: function (it) { return it.ganzhi; } })
        : '<div class="tq-chips">' + real.map(function (it) { return '<button type="button" class="tq-chip ' + KEYC(it) + (st.d === it.idx ? ' sel' : '') + '" data-d="' + it.idx + '"><b>' + it.startAge + '~' + it.endAge + '세</b><span>' + esc(it.ganzhi) + ' · ' + esc(TGN(it)) + '</span></button>'; }).join('') + '</div>';
      var sel = real.filter(function (x) { return x.idx === st.d; })[0], body = '';
      if (sel) {
        body = detail(sel, SIMPLE ? sel.startYear + '~' + sel.endYear + '년 (만 ' + sel.startAge + '~' + sel.endAge + '세)의 10년 운 · ' + sel.ganzhi + ' 대운' : '대운 ' + sel.ganzhi + ' · ' + sel.startYear + '~' + sel.endYear + '년 (만 ' + sel.startAge + '~' + sel.endAge + '세)', 'daeun');
        if (G.seun && !MERGE) {
          var ys = years(sel.startYear);
          body += unitWrap('seun', (SIMPLE ? '<h4 class="tq-h4">이 10년 안의 해</h4><p class="tq-sub">해를 누르면 위 ‘지금 나의 운’에서 그해와 달마다의 운이 열려요.</p>' : '<h4 class="tq-h4">' + esc(sel.ganzhi) + ' 대운 10년 안의 해</h4><p class="tq-sub">해를 누르면 아래 “지금과 앞으로”에서 그 해의 세운과 월운이 열립니다.</p>') + barChart(ys, { label: sel.ganzhi + ' 대운 안의 해별 흐름', cls: 'seun', attr: function (it) { return 'data-y="' + it.year + '"'; }, sel: function (it) { return st.y === it.year; }, now: function (it) { return !!it.isNow; }, name: function (it) { return it.year + '년 ' + it.ganzhi + ' 세운'; }, top: function (it) { return String(it.year).slice(2) + '년'; }, head: function (it) { return it.year + (it.age != null ? ' · ' + it.age + '세' : ''); }, sub: function (it) { return it.age + '세'; }, sj: function (it) { return sjAt(it.year); } }) + (ys.some(function (it) { return sjAt(it.year); }) ? sjLegend() : ""), { d: sel });
        }
      }
      if (TG) return metricBar() +   /* 2026-12-05 사용자 요청: 자동차로 쉽게 보기는 '오늘 무료로 보기'로 옮겨 펼쳐 둔다(freeHtml) */ (function () { var lf = lifeHtml(); return LIFE_AFTER = SIMPLE ? '' : lf, ''; /* 2026-12-04 사용자 결정: 간단 보기(타임라인 홈)에서 '인생 전체 한 줄로 보기'는 뺀다 */ })() + unitWrap('daeun', (NOG ? '<p class="tq-sub">칸을 누르면 그 10년이 아래에 열려요.</p>' : SIMPLE ? '<p class="tq-sub">막대가 높을수록 ' + (metric() === 'accident' ? '주의 신호가 많은 10년' : '나에게 유리한 10년') + '이에요(지표: ' + esc(mName()) + '). 막대를 누르면 그 10년이 아래에 열려요.</p>' : '<p class="tq-sub">지표: ' + esc(mName()) + ' · 막대가 높을수록 ' + (metric() === 'accident' ? '주의 신호가 많은 시기예요(사고수는 낮을수록 좋음)' : '나에게 유리한 시기예요') + '. ' + ((metric() === 'flow' && LTm()) || domEl() ? '막대 색과 위 글자는 그 시기에 두드러지는 오행(길흉 아님' + (domEl() ? ', ' + LTm().DOMAIN[metric()].area + ' 쪽 뜻은 위 범례' : '') + ')' : '막대 위 글자는 좋고 나쁨 단계') + ', 아래 작은 글자는 그 시기의 성격이에요. 막대를 누르면 자세한 풀이가 열려요.</p>') + graph) + LIFE_AFTER + spanHtml() + body;
      return unitWrap('daeun', '<p class="tq-sub">막대가 높을수록 내 사주에 잘 맞는 시기예요(흐름 점수 0~100, 50이 보통). 색과 이름은 그 시기의 성격 6가지 중 하나예요. 막대를 누르면 자세한 풀이가 열려요.</p>' + graph + legend) + spanHtml() + body;
    }

    /* ── 영역 3: 지금과 앞으로 ── */
    function nowHtml() {
      var yi = yearItem(st.y), ms = months(st.y), isThis = st.y === nowY;
      var yr = '<div class="tq-yrnav"><button type="button" data-yy="-1" aria-label="이전 해"' + (st.y <= 1000 ? ' disabled' : '') + '>‹</button><h3>' + st.y + '년' + (isThis ? ' <small>올해</small>' : '') + '</h3><button type="button" data-yy="1" aria-label="다음 해"' + (st.y >= 2098 ? ' disabled' : '') + '>›</button></div>';
      var seun = yi ? detail(yi, SIMPLE ? yi.year + '년' + (yi.age != null ? ' (만 ' + yi.age + '세)' : '') + '의 1년 운 · ' + yi.ganzhi + '년 세운' : '세운 ' + yi.ganzhi + ' · ' + yi.year + '년' + (yi.age != null ? ' (만 ' + yi.age + '세)' : ''), 'seun') : '';
      var mon = G.wolun ? '<h4 class="tq-h4">' + st.y + '년 월별 흐름 (절기 기준)</h4>' + barChart(ms, { label: st.y + '년 월별 흐름', cls: 'wolun', attr: function (it) { return 'data-m="' + it.month + '"'; }, sel: function (it) { return st.m === it.month; }, now: function (it) { return !!it.isNow; }, name: function (it) { return st.y + '년 ' + it.month + '월 ' + it.ganzhi + ' 월운'; }, top: function (it) { return it.month + '월'; }, sub: function (it) { return it.ganzhi; } }) : '';
      var cm = st.m != null ? ms.filter(function (x) { return x.month === st.m; })[0] : null, monthCard = cm ? detail(cm, SIMPLE ? st.y + '년 ' + cm.month + '월의 한 달 운 · ' + cm.ganzhi + '월 월운' : '월운 ' + cm.ganzhi + ' · ' + st.y + '년 ' + cm.month + '월 (' + cm.term + ' 이후)', 'wolun') : '';
      var dy = dOf(st.y);
      // 만트라 개운 5계 '그해의 개운 원칙' 상자는 2026-12-01 사용자 요청으로 뺐다(개운법은 상세풀이 개운법 장에서 명리 근거와 함께 본다)
      var gwH = '';
      if (MERGE) { var dsel = real.filter(function (x) { return x.idx === st.d; })[0] || dy; return flowHtml() + unitWrap('seun', (dsel && G.seun ? yearsChart(dsel) : '') + yr + seun + gwH + (LV && LV.quick ? '' : pairHtml()), { d: dy }) +
        (mon ? unitWrap('wolun', mon + monthCard + '<p class="tq-sub">달은 절기 기준이에요(1월 칸은 소한부터). 날짜별 운은 <a class="tq-lnk" href="#/today">일진 캘린더</a>에서 볼 수 있어요.</p>', { d: dy }) : '<p class="tq-sub">날짜별 운은 <a class="tq-lnk" href="#/today">일진 캘린더</a>에서 볼 수 있어요.</p>'); }
      return (TG ? metricBar(true) + tenHtml() : '') + unitWrap('seun', yr + seun + gwH + (LV && LV.quick ? '' : pairHtml()), { d: dy }) +
        (mon ? unitWrap('wolun', mon + monthCard + '<p class="tq-sub">달은 절기 기준이에요(1월 칸은 소한부터). 날짜별 운은 <a class="tq-lnk" href="#/today">일진 캘린더</a>에서 볼 수 있어요.</p>', { d: dy }) : '<p class="tq-sub">날짜별 운은 <a class="tq-lnk" href="#/today">일진 캘린더</a>에서 볼 수 있어요.</p>');
    }

    /* ── 주제별 상세풀이(유료) ──
       2026-12-08 사용자 "홈에서 주제별 유료 상세풀이는 사용자 입장에서 더 잘 보이게 디자인하고 구성하고 배치해 줘. 가격도 보이고":
       옆으로 넘기던 슬라이드(4개 중 1~2개만 보임)를 한눈에 다 보이는 목록으로 바꾸고, 주제마다 가격(또는 구매함·무료), 위에 '전체 한 번에' 묶음 가격과 아끼는 금액을 둔다.
       가격·구매 여부는 구매 창과 같은 /api/commerce/access(상품표 값 그대로, 로그인했으면 이 사주로 산 주제는 '구매함'). 못 받으면 가격 줄만 비운다.
       세계 데이터(이름·한 줄 설명·아이콘·이미지·순서·켜기)는 여전히 관리자 "세계관" 탭 그대로, 누르면 그 세계가 열린다(?world=). */
    var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
    function themeBundle() { return TP && TP.bundle && !TP.bundle.owned ? TP.bundle : null; }
    // 2026-12-10 사용자 '첫 장 무료로 읽기는 구미가 안 당긴다, 주제마다 문구를 달리': 버튼은 그 주제에서 알게 되는 것, '첫 장 무료'는 버튼 옆 작은 글씨로. 새 주제(관리자 추가)는 기본 문구
    function topicGo(w) {
      var n = String(w.name || '') + ' ' + String(w.line || '');
      if (/재물|돈|수입/.test(n)) return '내 돈 그릇 확인하기';
      if (/커리어|직업|일·|사업/.test(n)) return '나에게 맞는 일 보기';
      if (/인연|연애|사랑|궁합/.test(n)) return '나와 맞는 사람 보기';
      if (/종합|사주 전체|命/.test(n)) return '내 인생 전성기 보기';
      return '내 풀이 펼쳐 보기';
    }
    function topicAsk(w) {
      var n = String(w.name || '') + ' ' + String(w.line || ''), J = ju + '일주';
      if (/재물|돈|수입/.test(n)) return J + '의 돈 그릇, 크게 들어오는 해는 언제일까?';
      if (/커리어|직업|일·|사업/.test(n)) return J + '에게 맞는 일, 움직일 때와 버틸 때는 언제일까?';
      if (/인연|연애|사랑|궁합/.test(n)) return J + '와 맞는 사람, 인연이 들어오는 해는 언제일까?';
      return J + '로 태어난 나, 인생의 전성기는 언제일까?';
    }
    // 2026-12-08 결제 유도: 주제 카드에 이 사람 원국 숫자로 만든 한 줄. 사용자 요청: 짧게·사주 이름 넣기·영업 말투 말고 호기심.
    //   '사실 한 마디 + 아직 말하지 않은 반전 한 마디'. 좋고 나쁨·시기 판정은 말하지 않는다(무료 화면 규칙).
    //   모바일 검토(같은 날): 카드끼리 같은 숫자가 겹치지 않게 주제마다 다른 값을 쓴다.
    //     종합 = 나를 받쳐 주는 힘(강약 %) · 재물 = 재능+돈 감각(식상+재성) · 인연 = 배우자 자리(남 재성·여 관성) · 커리어 = 배우자 자리를 뺀 나머지 중 가장 큰 십성
    //   2026-12-10 사용자 "% 숫자도 쉬운 말로": 카드 문장에 % 숫자를 쓰지 않는다. 같은 값으로 '센 편·고르게·옅은 편'처럼 말로만 (본문 % 금지 원칙)
    //   이름: 입력 화면에 이름 칸이 없어 대부분 비어 있다 → 이름이 없으면 '○○일주는'
    function topicMe(w) {
      var n = String(w.name || '') + ' ' + String(w.line || ''), gr = (ch.weights && ch.weights.groups) || [], pc = (ch.weights && ch.weights.pct) || [];
      if (gr.length < 5) return '';
      var who = nm && !PREVIEW ? String(nm).replace(/님$/, '') + '님은 ' : ju ? ju + '일주는 ' : '내 사주는 ';
      var v = function (i) { return Math.round(gr[i] || 0); }, sp = ch.gender === 'F' ? 3 : 2;
      if (/재물|돈|수입/.test(n)) {
        var r = v(1) + v(2);
        return who + (r >= 45 ? '재능과 돈 감각이 강한 편이에요. 그런데 돈이 새는 자리가 하나 있어요.' : r >= 25 ? '재능과 돈 감각이 고르게 있는 편이에요. 돈이 모이는 방식이 정해져 있어요.' : '재능과 돈 감각이 겉으로 크게 드러나진 않아요. 그런데 돈이 붙는 길은 따로 있어요.');
      }
      if (/커리어|직업|일·|사업/.test(n)) {
        var best = -1; [3, 1, 0, 4, 2].forEach(function (i) { if (i !== sp && (best < 0 || gr[i] > gr[best])) best = i; });
        var L = { 3: ['책임·규칙의 기운', '버틸 때와 떠날 때가 분명한 사주예요.'], 1: ['표현·재능의 기운', '이 재능이 돈이 되는 방식은 따로 있어요.'], 0: ['나·동료의 기운', '남 밑에 오래 있기 힘든 이유가 있어요.'], 4: ['배움·생각의 기운', '이 힘이 결실로 바뀌는 시점이 있어요.'], 2: ['돈 감각', '일을 고르는 기준부터 남과 달라요.'] }[best];
        return who + L[0] + '이 가장 두드러져요. ' + L[1];
      }
      if (/인연|연애|사랑|궁합/.test(n)) {
        var q = v(sp);
        return who + (q >= 25 ? '배우자 자리 기운이 강한 편이에요. ' : q >= 10 ? '배우자 자리 기운이 알맞게 있는 편이에요. ' : '배우자 자리 기운이 옅은 편이에요. ') + (q >= 25 ? '그런데 끌리는 사람과 맞는 사람이 달라요.' : q >= 10 ? '맞는 사람의 조건이 꽤 분명해요.' : '그래서 인연이 들어오는 때가 따로 있어요.');
      }
      // 종합 = 나를 받쳐 주는 힘(신강·신약 %, 타임라인 '내 힘' 줄과 같은 값). 오행 비율은 일간 오행이 곧 비겁이라 커리어 숫자와 겹쳤다
      var hp = Math.round(((ch.strength || {}).help) || 0); if (!hp) return '';
      return who + '나를 받쳐 주는 힘이 ' + (hp >= 55 ? '센 편이에요. 이 힘이 오히려 발목 잡는 때가 있어요.' : hp <= 45 ? '약한 편이에요. 그런데 이런 사주가 크게 피는 때가 있어요.' : '균형 잡힌 편이에요. 그래서 흐름을 타는 때가 더 중요해요.');
    }
    // 2026-12-10 사용자 "가격은 숨기고 읽기 시작하기만?" → 중간안: 아직 안 산 유료 주제는 버튼을 앞세우고(같은 날 주제별 문구로 바꿈, topicGo) 가격은 '첫 장 무료 · 전체 12,900원' 작은 회색 글씨로만(.tq-t-pr.is-sm). 묶음 상자는 그대로
    function themesHtml() {
      var list = worlds.filter(function (w) { return w.enabled !== false; }), bd = themeBundle();
      // 2026-12-18 사용자 "가격은 빼자"(모바일·PC 모두): 묶음 상자도 금액 없이 '주제 N개 한 번에 · 따로 사는 것보다 아껴요'만. 가격은 구매 창에서
      var top = bd ? '<a class="tq-bundle" href="#/go?to=life&world=' + encodeURIComponent(bd.first) + '" data-track="timeline_topic_click" data-p="bundle"><div><small>전체 열기</small><p><b>주제 ' + bd.count + '개 한 번에</b>' +
        (bd.sum > bd.price ? '<em>따로 사는 것보다 아껴요</em>' : '') + '</p></div><span>한 번에 열기 ›</span></a>' : '';
      return top + '<div class="tq-tlist">' + list.map(function (w, i) {
        var href = '#/go?to=life&world=' + encodeURIComponent(w.id) + '&start=1', accent = /^#[0-9a-fA-F]{6}$/.test(w.accent || '') ? w.accent : '#D5B97F';
        var p = TP && TP.w[w.id], paid = p ? p.paid : w.access === 'paid';
        // 2026-12-08 결제 유도 검토: 아직 안 산 유료 주제는 '첫 장 무료'를 앞세우고, 이 사람 일주로 만든 궁금증 한 줄을 붙인다(답은 풀이 안에서)
        var trial = paid && !(p && p.owned) && p && p.fc, ask = paid && !(p && p.owned) ? topicAsk(w) : '', me = ''; if (ask) try { me = topicMe(w); } catch (e) { me = ''; }
        // 2026-12-18 사용자 "상품 구성 더 확 꽂히게, 가격은 빼자"(손그림: 왼쪽 세로 큰 그림 · 오른쪽 제목·소개 2줄·버튼): 금액 줄을 없애고 '첫 장 무료'·'구매함'·'무료'는 그림 위 띠(tq-t-badge)로
        var badge = p && p.owned && paid ? '<i class="tq-t-badge is-own">구매함</i>' : !paid ? '<i class="tq-t-badge is-free">무료</i>' : '';   // 2026-12-18 사용자 "지금은 또 과해, 첫 장 무료 빼고": '첫 장 무료' 띠 없음(구매함·무료만)
        return '<a class="tq-t' + (i === 0 ? ' lead' : '') + '" href="' + esc(href) + '" style="--wa:' + accent + '" data-track="timeline_topic_click" data-p="' + esc(w.id) + '" data-ob-ev="timeline_topic_click" data-case="t-' + esc(w.id) + '">' +
          '<span class="tq-t-img"><img src="' + esc(R.Explore.artOf(w)) + '" alt="" loading="lazy" decoding="async">' + badge + '</span>' +
          '<span class="tq-t-b"><span class="tq-t-h"><span class="tq-ic" aria-hidden="true">' + esc(w.icon || '') + '</span>' + esc(w.name) + '</span><span class="tq-t-l">' + esc(w.line || '') + '</span>' + (me || ask ? '<span class="tq-t-me">' + esc(me || ask) + '</span>' : '') +
          '<span class="tq-t-f"><span class="tq-t-go">' + (p && p.owned && paid ? '바로 읽기' : topicGo(w)) + ' ›</span></span></span></a>';
      }).join('') + newyearCardHtml() + compatCardHtml() + '</div><p class="tq-sub">' + (TP && Object.keys(TP.w).every(function (k) { return !TP.w[k].paid || TP.w[k].fc; }) ? '주제마다 앞부분은 무료로 읽어 볼 수 있어요. ' : '') + '한 번 사면 이 사주로 12개월 동안 다시 볼 수 있고, 다른 기기에서도 로그인하면 열려요.</p>';
    }
    // 2026-12-13 사용자 "신년운세는 주제별 상세풀이 상품 구성에 합치자": '지금 나의 운' 맨 위 큰 띠(#tqNy) 대신 상세풀이 목록 안 카드로. 보이기·문구·가격은 그대로 관리자 › 신년운세(/api/newyear/entry)
    function newyearCardHtml() {
      var e = NYE; if (!e || !e.year || PREVIEW) return '';
      // 2026-12-18 가격 빼기: 금액 대신 그림 위 띠(구매함 · 무료 · 12개월 운세)
      var own = !!(NYO && NYO[e.year]), badge = own ? '<i class="tq-t-badge is-own">구매함</i>' : !(e.paid && e.price > 0) ? '<i class="tq-t-badge is-free">무료</i>' : '<i class="tq-t-badge">12개월 운세</i>';
      return '<a class="tq-t tq-t-ny" href="/report/newyear/?from=timeline" style="--wa:#9E3B2C" data-ny-go="' + (+e.year) + '" data-track="timeline_topic_click" data-p="newyear_' + (+e.year) + '">' +
        (PIMG.newyear ? '<span class="tq-t-img"><img src="' + esc(PIMG.newyear) + '" alt="" loading="lazy" decoding="async">' + badge + '</span>' : '<span class="tq-t-img tq-t-nyseal"><b aria-hidden="true">' + (+e.year) + '</b><small aria-hidden="true">新年</small>' + badge + '</span>') +
        '<span class="tq-t-b"><span class="tq-t-h">' + esc(e.title) + '</span><span class="tq-t-l">' + esc(e.line) + '</span>' +
        '<span class="tq-t-f"><span class="tq-t-go">' + esc(own ? '이어 읽기' : (e.go || '신년운세 보기')) + ' ›</span></span></span></a>';
    }
    // 2026-12-08 궁합 단독 상품(cpm): 관리자가 가격을 넣어 판매 중일 때만 주제 목록 끝에 카드. 그림은 내 일주 포스터(타임라인 프로필 사진과 같은 저장값), 없으면 인연운 표지
    function compatCardHtml() {
      var c = TP && TP.compat; if (!c || PREVIEW) return '';
      var whoW = nm ? String(nm).replace(/님$/, '') + '님과' : ju ? ju + '일주와' : '내 사주와', img = PIMG.compat || '';   // 관리자가 올린 그림이 먼저
      if (!img) try { img = sessionStorage.getItem('mt_tl_poster:' + ju + ':' + ch.gender) || ''; } catch (e) { img = ''; }
      if (!img) { var w3 = worlds.filter(function (x) { return x.id === 'w3'; })[0]; try { img = w3 ? R.Explore.artOf(w3) : ''; } catch (e) { img = ''; } }
      // 2026-12-18 가격 빼기: 금액 대신 그림 위 띠(구매함 · N회 포함)
      var badge = c.owned ? '<i class="tq-t-badge is-own">구매함</i>' : '<i class="tq-t-badge">' + (+c.uses || 25) + '회 포함</i>';
      return '<a class="tq-t tq-t-cpm" href="/report/compat/" style="--wa:#C8463B" data-track="timeline_topic_click" data-p="compat">' + (img ? '<span class="tq-t-img"><img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' + badge + '</span>' : '') +
        '<span class="tq-t-b"><span class="tq-t-h"><span class="tq-ic" aria-hidden="true">合</span>궁합</span><span class="tq-t-l">두 사람·여러 명 · 연인·직장·친구·가족</span><span class="tq-t-me">' + esc(whoW + ' 그 사람, 몇 점일까요? 궁합을 열면 점수와 이유까지 볼 수 있어요.') + '</span>' +
        '<span class="tq-t-f"><span class="tq-t-go">' + (c.owned ? '바로 보기' : '그 사람과 궁합 보기') + ' ›</span></span></span></a>';
    }
    // 한눈에 보는 나 아래 작은 안내: 아래쪽 '주제별 상세풀이'로 바로 내려간다(가격을 받으면 'N원부터')
    function themePromoHtml() {
      var n = worlds.filter(function (w) { return w.enabled !== false; }).length;   // 2026-12-18 가격 빼기: 'N원부터' 없음
      return '<a class="tq-promo" id="tqThemePromo" href="#tq-themes" data-z="themes" data-track="timeline_topic_promo"><span class="tq-promo-k">주제별 상세풀이</span><span class="tq-promo-t">돈·일·인연까지 내 사주로 깊이 읽기 · 주제 ' + n + '개</span><span class="tq-promo-go">' + (TP && Object.keys(TP.w).some(function (k) { return TP.w[k].paid && !TP.w[k].owned && TP.w[k].fc; }) ? '첫 장 무료 ›' : '보러 가기 ›') + '</span></a>';
    }

    /* ── 맨 위: 오늘 · 무료 콘텐츠 (2026-11-12, 예전 홈·MY 운명 홈의 무료 콘텐츠를 여기로 모음) ── */
    function freeHtml() {
      var today = '';
      if (!PREVIEW && H.Saju && H.Saju.todayData) { try { var t = H.Saju.todayData(ch), ph = t.tg || ''; today = SIMPLE && TG_L[ph] ? '<a class="tq-today" href="#/today" data-track="fortune_content_click" data-p="today_card"><div class="ring" style="--p:0"><b>' + esc(TG_W[ph]) + '</b></div><div><small>TODAY · 오늘의 운</small><h4>오늘은 ' + esc('‘' + TG_L[ph] + '’') + '이 들어와요</h4><p>' + esc(t.line || '') + tech('일진 · ' + hg(t.gz) + '일 · ' + ph) + '</p><span>일진 캘린더 열기 →</span></div></a>' : '<a class="tq-today" href="#/today" data-track="fortune_content_click" data-p="today_card">' + (NOG ? '<div class="ring" style="--p:0"><b>' + esc(t.gz) + '</b></div>' : '<div class="ring" style="--p:' + t.score + '"><b>' + t.score + '</b></div>') + '<div><small>TODAY · 오늘의 일진 ' + esc(t.gz) + '日' + (ph ? ' · ' + esc(ph) : '') + '</small><h4>' + esc(NOG ? '오늘은 ' + t.gz + '일' + (ph ? ', ' + ph + ' 기운이 들어와요' : '') : t.gradeDay || t.cond + '의 날') + '</h4><p>' + esc(t.line || '') + '</p><span>일진 캘린더 열기 →</span></div></a>'; } catch (e) { } }
      var card = function (href, p, kick, title, line, go, ic) { return '<a class="tq-fc' + (ic ? ' has-ic' : '') + '" href="' + href + '" data-track="fortune_content_click" data-p="' + p + '">' + (ic ? '<i class="tq-fc-ic" aria-hidden="true">' + ic + '</i>' : '') + '<small>' + kick + '</small><h4>' + title + '</h4><p>' + line + '</p><span>' + go + ' →</span></a>'; };
      var chip = function (f, label, p) { return '<a class="tq-fchip" href="#/today?f=' + f + '" data-track="fortune_content_click" data-p="' + p + '">' + label + '</a>'; };
      return today + (SIMPLE ? carPlainHtml() : (carFirst() ? carHtml().replace('<details class="tq-car">', '<details class="tq-car" open>') : carHtml())) +
        '<div class="tq-fcs">' +
        card('#/today', 'calendar', 'CALENDAR · 무료', '일진 캘린더', '달마다·날마다 들어오는 운, 내 일정에 맞는 날 고르기', '캘린더 열기', '曆') +
        card('#/tarot', 'tarot', 'TAROT CARD · 무료 이벤트 중', '타로 카드', '마음속 질문 하나, 카드 한 장으로 가볍게 확인합니다', '카드 뽑기', '占') +
        card('#/awaken?replay=1&to=timeline', 'ilju_replay', 'ILJU · 무료', '일주 각성 영상 다시 보기', esc(ju) + '일주 · 타고난 기질과 강점을 영상으로 다시 만납니다', '영상 보기', '柱') +
        // 신년운세(별도 연도 상품, /report/newyear/) 입구 큰 띠(#tqNy)는 2026-12-04부터 '지금 나의 운' 맨 위(nowHtml). 보이기·문구는 관리자 › 신년운세 › 공개 범위(/api/newyear/entry, nyEntryHtml).
        '</div><p class="tq-fh">오늘의 분야별 흐름</p><div class="tq-fchips">' +
        chip('money', '재물운', 'today_money') + chip('work', '일·사업운', 'today_work') + chip('love', '연애운', 'today_love') + chip('health', '컨디션', 'today_health') + chip('action', '오늘의 행동 가이드', 'today_action') + '</div>';
    }
    /* ── 맨 아래: 내 정보 → 마이페이지 입구 (2026-11-13). 출생정보 수정·안내자 변경·온보딩·삭제는 마이페이지(#/me, hub-me.js) 안으로 옮겼다.
       로그인 여부는 네트워크 없이 이 기기의 Supabase 세션 키로만 본다(H.Auth.peek). 실제 확인은 마이페이지가 한다. */
    function mineHtml() {
      if (PREVIEW) return '<p class="tq-sub">미리보기에서는 내 정보 메뉴를 숨깁니다.</p>';
      var me = H.Auth && H.Auth.peek ? H.Auth.peek() : null;
      return '<a class="tq-mypage" href="#/me" data-track="mypage_open" data-p="timeline_foot"><span class="tq-mypage-ic" aria-hidden="true">' + ME_ICON + '</span><div><b>' + (me ? '마이페이지' : '로그인하고 마이페이지 보기') + '</b><small>' +
        (me ? esc(me.email ? me.email + ' 로그인 중 · ' : '') + '이용 중인 주제 · 결제 기록 · 1:1 문의 · 내 사주 관리' : '구매한 주제·결제 기록을 어느 기기에서든 한 곳에서 확인') + '</small></div><span class="tq-mypage-go">›</span></a>' +
        '<p class="tq-sub">출생정보 바꾸기·안내자 바꾸기·이 기기에서 지우기는 마이페이지에서 할 수 있어요. 출생정보는 이 기기에만 저장하고 서버로 보내지 않아요.</p>';
    }

    function avatarHtml() { return '<a class="tq-ava" id="tqAva" href="#/awaken?replay=1&to=timeline" data-track="fortune_content_click" data-p="ilju_avatar" aria-label="' + esc(ju + '일주 각성 영상 다시 보기') + '"><span class="tq-ava-ring"><img alt="" decoding="async"></span><b>' + esc(M.gzName(day)) + ' · ' + esc(ju) + '일주</b><small>눌러서 일주 영상 보기</small></a>'; }
    /* ── 화면 조립 ── */
    var secs = [{ id: 'glance', title: '한눈에 보는 나', sub: '명리를 몰라도 읽혀요 · 나와 지금 시기' }, { id: 'free', title: '오늘 · 무료 콘텐츠', sub: '오늘의 일진과 바로 볼 수 있는 무료 풀이' }].concat(TC.sections.filter(function (s) { return s.enabled !== false && s.id !== 'free' && s.id !== 'mine'; })).concat([{ id: 'mine', title: '내 정보', sub: '마이페이지 · 출생정보 관리' }]);
    var TNm = function (id, h) { return root.ReportV2 && root.ReportV2.TermNotes && (id === 'birth' || id === 'flow' || id === 'now') ? root.ReportV2.TermNotes.mark(h) : h; };
    var build = function (id) { var h = TNm(id, builders[id]()); return id === 'glance' && !PREVIEW && !SIMPLE && secs.some(function (x) { return x.id === 'themes'; }) ? h + themePromoHtml() : h; };
    // 2026-11-24 홈 구성: 사람들이 먼저 궁금한 '지금'을 위로, 전문 표(태어난 순간)는 아래로. 켜고 끄기는 관리자 설정을 따른다
    var SEC_ORDER = ['glance', 'now', 'themes', 'birth', 'free', 'flow', 'mine'], SEC_NAME = { now: ['지금 나의 운', '올해 · 이번 달 — 지금 내게 오는 흐름'], free: ['오늘 무료로 보기', '오늘의 일진 · 타로 카드 · 일진 캘린더'], flow: ['인생의 큰 물줄기', '10년마다 바뀌는 계절(대운)과 그 안의 해'], themes: ['주제별 상세풀이', '돈 · 일 · 인연… 내 사주로 깊이 읽는 풀이'] /* 2026-12-18 가격 빼기: '유료 풀이와 가격' → '풀이' */, birth: ['태어난 순간의 명부', '원국표 · 오행 · 십성 — 명리를 아는 분을 위한 기록'] };
    if (SIMPLE) { SEC_ORDER = ['free', 'glance', 'themes', 'birth', 'now', 'mine']; secs = secs.filter(function (x) { return x.id !== 'flow'; });   /* 2026-12-16 '인생의 큰 물줄기'는 '지금 나의 운'에 합침(MERGE) */   /* 2026-12-01 사용자 요청: 타고난 나의 명부를 3번째로. 2026-12-08 주제별 상세풀이를 6번째→4번째(명부 바로 아래)로. 2026-12-10 사용자 '명부 위로 올리기': 운영 모바일에서 목록이 긴 명부 아래라 '접혀 있는' 것처럼 보여 주제별 상세풀이 3번째·명부 4번째 */ SEC_NAME.free = ['오늘 무료로 보기', '오늘의 운 · 운이 작동하는 방식 · 일진 캘린더 · 타로 카드 — 누구나 바로']; SEC_NAME.now = ['지금 나의 운', '10년(대운) → 올해(세운) → 이번 달(월운) — 큰 흐름부터 차례로']; SEC_NAME.flow = ['인생의 큰 물줄기', '10년마다 바뀌는 인생의 계절 · 칸을 누르면 그 10년이 열려요']; }
    secs = secs.map(function (x) { var nm2 = SEC_NAME[x.id]; return nm2 ? Object.assign({}, x, { title: nm2[0], sub: nm2[1] }) : x; }).sort(function (a, b) { var ia = SEC_ORDER.indexOf(a.id), ib = SEC_ORDER.indexOf(b.id); return (ia < 0 ? 50 : ia) - (ib < 0 ? 50 : ib); });
    var builders = { glance: glanceHtml, free: freeHtml, birth: birthHtml, flow: flowHtml, now: nowHtml, themes: themesHtml, mine: mineHtml };
    var heroBg = asset('archive'), pos = Q.assetFocus(cfg, 'archive', mobile);
    var html = '<div class="tq' + (SIMPLE ? ' tq-simple' : '') + '" id="tq"><header class="tq-hero" style="--hero:url(\'' + esc(heroBg) + '\');--pos:' + esc(pos) + '"><p class="kick">MANTRA · FATE TIMELINE</p><h1>운명의 타임라인</h1>' + (nm ? '<p class="tq-who">' + esc(A()) + '</p>' : '') + birthLine() + '<p class="tq-intro">' + esc(O.fill(TC.texts.intro, nm, cfg)) + '</p></header>' +
      '<nav class="tq-nav" id="tqNav" aria-label="타임라인 영역">' + secs.map(function (s, i) { return '<a href="#tq-' + s.id + '" data-z="' + s.id + '"><i>' + (i + 1) + '</i>' + esc(s.title) + '</a>'; }).join('') + (PREVIEW ? '' : '<a class="tq-edit" href="#/me" data-track="mypage_open" data-p="timeline_nav" aria-label="마이페이지">' + ME_ICON + ' 마이페이지</a>') + '</nav>' + guideHtml() +
      secs.map(function (s, i) { return '<section class="tq-sec" id="tq-' + s.id + '" data-z="' + s.id + '">' + (s.id === 'glance' && !PREVIEW ? avatarHtml() : '') + '<div class="tq-sech"><span>' + (i + 1) + '</span><div><h2>' + esc(s.title) + '</h2>' + (s.sub ? '<p>' + esc(s.sub) + '</p>' : '') + '</div></div><div class="tq-body" id="tqb-' + s.id + '">' + build(s.id) + '</div></section>'; }).join('') +
      '<footer class="tq-foot"><p class="dis">' + esc(TC.texts.notice) + '</p></footer></div>';
    var el = H.view(html);
    var swPaint = function (x) { if (root.MantraSignalColors && x) { try { root.MantraSignalColors.paint(x); } catch (e) { } } cellScroll(x); };
    // 2026-12-08 가로로 넘기는 운 칸: 다시 그려도 고른 칸(없으면 '지금' 칸)이 보이게 가운데로 옮긴다(페이지 세로 위치는 그대로)
    function cellScroll(x) { if (!x || !x.querySelectorAll) return; var go = function () { Array.prototype.forEach.call(x.querySelectorAll('.tq-gcards'), function (c) { var t = c.querySelector('.tq-bar.sel') || c.querySelector('.tq-bar.now'); if (!t || c.scrollWidth <= c.clientWidth + 2) return; var cr = c.getBoundingClientRect(), tr = t.getBoundingClientRect(); c.scrollLeft = Math.max(0, c.scrollLeft + tr.left - cr.left - (c.clientWidth - tr.width) / 2); }); }; go(); if (root.requestAnimationFrame) root.requestAnimationFrame(go); }   // 좋은 신호·주의할 신호 글자 색(signal-colors.js)
    swPaint(el);
    DOC.body.classList.add('tq-wide'); var prevClean = H.cleanup; H.cleanup = function () { DOC.body.classList.remove('tq-wide'); if (io) io.disconnect(); if (prevClean) prevClean(); };
    var root0 = $('#tq', el);
    if (!PREVIEW && H.Auth && H.Auth.badge) H.Auth.badge(root0);   // 1:1 문의 새 답변 표시(hub-me.js)
    var nyPaint = function () { if (H.alive(ctx)) redraw('themes'); };   // 2026-12-13: 신년운세 카드는 상세풀이 목록 안
    // 유료 해면 로그인한 회원만 이 사주로 샀는지 묻는다(무빙툰·신년운세와 같은 사주 열쇠: 네 기둥 한자 + 성별). 실패하면 가격 그대로
    var nyOwned = function () {
      var tok = H.Auth && H.Auth.token ? H.Auth.token() : ''; if (!tok || !NYE || !NYE.paid) { NYO = null; NYK = ''; return null; }
      var Pp = ch.pillars, hz = function (p) { return p ? { hanja: M.gzName(p) } : null; };
      var sd = { pillars: { year: hz(Pp.year), month: hz(Pp.month), day: hz(Pp.day), hour: ch.hourKnown ? hz(Pp.hour) : null }, gender: ch.gender }, key = tok.slice(-24) + JSON.stringify(sd);
      if (key === NYK) return null; if (NYK) { NYO = null; nyPaint(); } NYK = key;
      return fetch('/api/commerce/access', { method: 'POST', headers: { 'content-type': 'application/json', 'x-member-token': tok }, body: JSON.stringify({ sd: sd }) })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
          if (!d || !d.member || NYK !== key) return; var o = {};
          (d.annual || []).forEach(function (a) { var y = a.year || +((String(a.id).match(/(\d{4})$/) || [])[1]); if (a.owned && y) o[y] = 1; });
          NYO = o; nyPaint();
        }).catch(function () { });
    };
    if (!PREVIEW) loadNyEntry().then(function () { nyPaint(); nyOwned(); });   // 신년운세 입구 카드(관리자 설정)
    // 주제별 상세풀이 가격·구매 여부(2026-12-08): 구매 창과 같은 응답. 로그인했으면 이 사주로 산 주제를 '구매함'으로
    (function () {
      var tok = H.Auth && H.Auth.token ? H.Auth.token() : '', Pp = ch.pillars, hz = function (p) { return p ? { hanja: M.gzName(p) } : null; };
      var sd = tok ? { pillars: { year: hz(Pp.year), month: hz(Pp.month), day: hz(Pp.day), hour: ch.hourKnown ? hz(Pp.hour) : null }, gender: ch.gender } : null;
      fetch('/api/commerce/access', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, tok ? { 'x-member-token': tok } : {}), body: JSON.stringify({ sd: sd }) })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
          if (!H.alive(ctx)) return;
          if (!d || !d.worlds) { TP = false; redraw('themes'); return; }
          var w = {}, prods = d.products || [];
          Object.keys(d.worlds).forEach(function (id) { var x = d.worlds[id], one = prods.filter(function (p) { return p.worlds && p.worlds.length === 1 && p.worlds[0] === id; })[0]; w[id] = { paid: !!x.paid, owned: !!x.owned, price: one ? one.price : 0, fc: !!x.freeChapter }; });
          var big = prods.filter(function (p) { return p.worlds && p.worlds.length > 1; }).sort(function (a, b) { return b.worlds.length - a.worlds.length; })[0], bundle = null;
          if (big) { var sum = 0, all = true; big.worlds.forEach(function (id) { if (w[id] && w[id].price) sum += w[id].price; else all = false; }); bundle = { price: big.price, count: big.worlds.length, sum: all ? sum : 0, owned: !!big.owned, first: worlds.filter(function (x) { return x.enabled !== false && big.worlds.indexOf(x.id) >= 0; }).map(function (x) { return x.id; })[0] || big.worlds[0] }; }
          TP = { w: w, bundle: bundle, compat: (d.compat || [])[0] || null }; redraw('themes');
          var pr = $('#tqThemePromo', root0); if (pr) pr.outerHTML = themePromoHtml();
        });
    })();

    function redraw(id) { if (MERGE && id === 'flow') id = 'now'; var b = $('#tqb-' + id, root0); if (b) { var y = root.scrollY; b.innerHTML = build(id); swPaint(b); root.scrollTo(0, y); } }
    root0.addEventListener('click', function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-ny-go]'))) {   // 신년운세로 지금 사주 넘기기(report/newyear/newyear-app.js 가 mt_ny_input 을 읽는다)
        var s = P.get();
        if (s) {
          var nb = { year: +s.year, month: +s.month, day: +s.day, calendar: s.calendar === 'lunar' ? 'lunar' : 'solar', gender: s.gender, hour: null };
          if (nb.calendar === 'lunar' && s.leap) nb.leap = true;
          if (!s.hourUnknown && s.hour != null && s.hour !== '') { nb.hour = +s.hour; nb.minute = +s.minute || 0; }
          try { sessionStorage.setItem('mt_ny_input', JSON.stringify({ birth: nb, year: +b.getAttribute('data-ny-go') })); } catch (er) { }
        }
        return;   // 링크 이동은 그대로(넘기기에 실패하면 신년운세 화면에서 입력)
      }
      if ((b = t.closest('[data-guide-x]'))) { try { localStorage.setItem(GUIDE_KEY, '1'); } catch (er) { } guideSeen = true; var gd = $('#tqGuide', root0); if (gd) gd.remove(); H.track('timeline_guide_close', {}); return; }
      if ((b = t.closest('[data-topic-slide]'))) {
        var track = $('.tq-topics', root0), first = track && $('.tq-topic', track);
        if (first) track.scrollBy({ left: (+b.getAttribute('data-topic-slide')) * (first.getBoundingClientRect().width + 16), behavior: H.reduce ? 'auto' : 'smooth' });
        return;
      }
      if ((b = t.closest('[data-d]'))) { st.d = +b.getAttribute('data-d'); st.ev = null; if (MERGE) { var dd2 = real.filter(function (x) { return x.idx === st.d; })[0]; if (dd2) { st.y = nowY >= dd2.startYear && nowY <= dd2.endYear ? nowY : dd2.startYear; st.m = null; } } redraw('flow'); return; }
      if ((b = t.closest('[data-metric]'))) { st.metric = b.getAttribute('data-metric'); st.ev = null; try { sessionStorage.setItem('mt_tl_metric', st.metric); } catch (e) { } H.track('timeline_metric_select', { m: st.metric }); redraw('flow'); if (!MERGE) redraw('now'); return; }
      if ((b = t.closest('[data-y]'))) { st.y = +b.getAttribute('data-y'); st.m = null; st.ev = null; Ob.track('timeline_year_select', {}); redraw('flow'); if ($('#tqb-now', root0)) { if (!MERGE) redraw('now'); var s3 = MERGE ? null : $('#tq-now', root0); if (s3) s3.scrollIntoView({ behavior: H.reduce ? 'auto' : 'smooth', block: 'start' }); } return; }
      if ((b = t.closest('[data-yy]'))) { st.y = Math.max(1000, Math.min(2098, st.y + (+b.getAttribute('data-yy')))); st.m = null; st.ev = null; var dd = dOf(st.y); if (dd) st.d = dd.idx; redraw('now'); if (!MERGE) redraw('flow'); return; }
      if ((b = t.closest('[data-m]'))) { var mm = +b.getAttribute('data-m'); st.m = st.m === mm ? null : mm; st.ev = null; redraw('now'); return; }
      if ((b = t.closest('[data-ev]'))) { var lvl = b.getAttribute('data-ev'), key = lvl + ':' + (lvl === 'daeun' ? st.d : lvl === 'seun' ? st.y : st.m); st.ev = st.ev === key ? null : key; redraw(lvl === 'daeun' ? 'flow' : 'now'); return; }
      if ((b = t.closest('.tip'))) { e.preventDefault(); var open = b.classList.contains('open'); $$('.tip.open', root0).forEach(function (x) { x.classList.remove('open'); }); if (!open) b.classList.add('open'); return; }
      if ((b = t.closest('[data-z]')) && b.tagName === 'A') { e.preventDefault(); var sec = $('#tq-' + b.getAttribute('data-z'), root0); if (sec) sec.scrollIntoView({ behavior: H.reduce ? 'auto' : 'smooth', block: 'start' }); }
    });
    root0.addEventListener('toggle', function (e) { if (e.target && e.target.matches && e.target.matches('[data-pro]')) { try { sessionStorage.setItem('mt_tl_pro', e.target.open ? '1' : '0'); } catch (er) { } if (e.target.open) H.track('timeline_pro_open', {}); } }, true);   // 명리 자세히 보기 펼침 기억(탭 세션)
    // 현재 보고 있는 영역을 상단 바로가기에 표시
    var io = null;
    if ('IntersectionObserver' in root) { io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { var nv = $('#tqNav', root0); $$('#tqNav a', root0).forEach(function (a) { var on = a.getAttribute('data-z') === x.target.getAttribute('data-z'); a.classList.toggle('on', on); if (on && nv && nv.scrollWidth > nv.clientWidth + 4) { try { nv.scrollTo({ left: Math.max(0, a.offsetLeft - 8), behavior: 'smooth' }); } catch (_) { nv.scrollLeft = Math.max(0, a.offsetLeft - 8); } } }); } }); }, { rootMargin: '-35% 0px -55% 0px' }); $$('.tq-sec', root0).forEach(function (s) { io.observe(s); }); }
    if (q.z) { var zt = $('#tq-' + q.z, root0); if (zt) setTimeout(function () { zt.scrollIntoView({ block: 'start' }); }, 60); }
    // 일주 포스터를 프로필 사진처럼(태어난 순간 위 가운데, 둥둥 뜨는 애니메이션). 포스터는 일주 각성 영상 설정(/api/awakening)의 posterUrl.
    (function () {
      var box = $('#tqAva', root0); if (!box) return;
      var key = 'mt_tl_poster:' + ju + ':' + g, put = function (u) { if (!u || !box.isConnected) return; var im = box.querySelector('img'); im.onload = function () { box.classList.add('on'); }; im.src = u; };
      var saved = null; try { saved = sessionStorage.getItem(key); } catch (e) { }
      if (saved) return put(saved);
      fetch('/api/awakening?pillar=' + encodeURIComponent(ju) + '&gender=' + g).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var u = d && ((d.video && d.video.posterUrl) || (d.fallback && d.fallback.posterUrl) || (d.ilgan && d.ilgan.posterUrl)); if (!u) return;
        try { sessionStorage.setItem(key, u); } catch (e) { } put(u);
      }).catch(function () { });
    })();
    Ob.track('timeline_view', {}, true);
  }
})(window);
