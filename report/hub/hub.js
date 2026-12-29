// 무료 콘텐츠 허브(/report/hub/): 공통 도구 · 해시 라우터 · 분석 이벤트 · 저장된 사주 정보 · 허브 홈.
//   타로    → hub-tarot.js (데이터·해석은 /shared-core.js 의 MantraCore.Tarot, 생성형 AI 호출 없음)
//   사주    → hub-saju.js  (입력 · 오늘의 운세 · 일주 각성 · MY 운명 — 계산은 /engine.js 의 Manse 그대로)
//   심층    → /report/v2/?from=hub (기존 무빙툰 뷰어. 허브에서 넘어오면 인트로·프롤로그를 건너뛰고 인생 지도로 바로 들어간다)
// 사주 엔진(246KB)은 사주가 필요한 화면에서 처음 필요할 때만 불러와, 타로·허브 첫 화면은 가볍게 뜬다.
(function (root) {
  'use strict';
  var H = root.Hub = { routes: {}, ctx: {} };
  var DOC = root.document, DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]dev=1\b/.test(location.search);

  /* ── 공통 도구 ─────────────────────────────────────────────── */
  var esc = H.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  H.br = function (s) { return esc(s).replace(/\n/g, '<br>'); };
  H.$ = function (s, e) { return (e || DOC).querySelector(s); };
  H.$$ = function (s, e) { return [].slice.call((e || DOC).querySelectorAll(s)); };
  H.reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sget = function (k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var sset = function (k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  H.ss = function (k, v) { return arguments.length > 1 ? sset(k, v) : sget(k); };
  H.toast = function (m, ms) { var t = H.$('#toast'); t.textContent = m; t.hidden = false; clearTimeout(H.toast._t); H.toast._t = setTimeout(function () { t.hidden = true; }, ms || 2800); };

  /* ── 분석 이벤트 ───────────────────────────────────────────────
     랜딩(story.js)과 같은 연결 지점: GA4(gtag) · dataLayer · 'mantra:track' 이벤트로 내보낸다. 사이트에 분석 도구가 없으면 아무 일도 일어나지 않는다(개발 화면은 콘솔에 표시).
     생년월일·이름 등 개인정보는 보내지 않는다.
     퍼널: landing_view → explore_click → tarot_view → tarot_category_select → tarot_card_select → tarot_result_view → tarot_to_saju_click → saju_input_start → saju_input_complete
           → ilju_awakening_start → ilju_awakening_complete → fortune_home_view → fortune_content_click → movingtoon_start/complete → premium_cta_click */
  var sent = {};
  H.track = function (name, props, once) {
    if (!name) return; if (once) { if (sent[name]) return; sent[name] = 1; }
    props = Object.assign({ src: 'hub' }, props || {});
    try { if (typeof root.gtag === 'function') root.gtag('event', name, props); } catch (e) { }
    try { if (root.dataLayer && root.dataLayer.push) root.dataLayer.push(Object.assign({ event: name }, props)); } catch (e) { }
    try { root.dispatchEvent(new CustomEvent('mantra:track', { detail: { name: name, props: props } })); } catch (e) { }
    if (DEV && root.console) console.log('[track]', name, props);
  };

  /* ── 저장된 사주 정보 ──────────────────────────────────────────
     만세력 앱·랜딩과 같은 키(mantra-manse-v1)와 같은 모양으로 이 기기(localStorage)에만 저장한다. 한 번 입력하면 모든 콘텐츠에서 다시 쓴다. */
  var STORE = 'mantra-manse-v1';
  // 저장이 막힌 브라우저(사생활 보호 모드·저장 거부): 계산한 정보를 이 탭 메모리에만 들고 있어(mem) 이번 방문 동안 다음 화면이 열린다. 새로고침하면 사라진다.
  var mem = null, memAwk = '';
  var okP = function (s) { return s && s.year && s.month && s.day && (s.gender === 'M' || s.gender === 'F') ? s : null; };
  var P = H.profile = {
    get: function () { if (okP(mem)) return mem; try { return okP(JSON.parse(localStorage.getItem(STORE) || 'null')); } catch (e) { return null; } },
    has: function () { return !!P.get(); },
    save: function (saved) {
      var old = {}; try { old = JSON.parse(localStorage.getItem(STORE) || 'null') || {}; } catch (e) { old = mem || {}; } if (typeof old !== 'object' || Array.isArray(old)) old = {};
      var next = Object.assign({}, old, saved);
      if (saved && saved.year && !('twin' in saved)) delete next.twin;   // 다른 사람의 쌍둥이 표시가 남지 않게
      // 출생정보를 새로 저장할 때는 출생지 시간대·나라를 그 입력 값으로 덮어쓴다(해외 → 국내로 고쳐 저장해도 예전 tz 가 남지 않게)
      if (saved && saved.year) { if (saved.tz) next.tz = saved.tz; else delete next.tz; next.country = saved.country || (saved.tz ? 'OT' : 'KR'); }
      try { localStorage.setItem(STORE, JSON.stringify(next)); mem = null; return true; } catch (e) { mem = JSON.parse(JSON.stringify(next)); return false; }
    },
    forget: function () { mem = null; memAwk = ''; },
    // 저장 형태 → 엔진 입력(만세력 앱 run() 과 같은 변환)
    toInput: function (s) { s = s || P.get(); if (!s) return null; return { twin: +s.twin > 0 ? +s.twin : undefined, year: +s.year, month: +s.month, day: +s.day, hour: s.hourUnknown || s.hour == null || s.hour === '' ? null : +s.hour, minute: +s.minute || 0, calendar: s.calendar || 'solar', leap: !!s.leap, gender: s.gender, lon: +s.lon || 126.98, tz: typeof s.tz === 'string' && s.tz ? s.tz : undefined, timeMode: s.timeMode || 'lmt', jasi: s.jasi || 'jeong', sinsalBase: s.sinsalBase || 'year', model: s.model || 'season', school: s.schoolPicked && s.school ? s.school : 'auto', combinationMode:s.combinationMode||'auto', climatePalaceMode:s.climatePalaceMode||'auto', oldSolar: s.oldSolar === 'greg' ? 'greg' : undefined }; },
    name: function () { var s = P.get(); return s && s.name ? String(s.name).slice(0, 20) : ''; },
    sig: function () { var s = P.get(); return s ? [s.name || '', s.year, s.month, s.day, s.hour, s.minute, !!s.hourUnknown, s.gender, s.calendar, !!s.leap, s.lon, s.timeMode, s.jasi, s.sinsalBase, s.model, s.school, s.combinationMode||'auto', s.climatePalaceMode||'auto'].join('|') + (s.tz ? '|' + s.tz : '') + (+s.twin > 0 ? '|tw' + s.twin : '') : ''; },
    awakened: function () { var sg = P.sig(); if (memAwk && memAwk === sg) return true; try { return localStorage.getItem('mt_hub_awk') === sg; } catch (e) { return false; } },
    markAwakened: function () { memAwk = P.sig(); try { localStorage.setItem('mt_hub_awk', memAwk); } catch (e) { } },
  };

  /* ── 지연 로딩 ─────────────────────────────────────────────── */
  var loaded = {}, FX = '?v=20261220-card';   // 지연 로딩 파일 캐시 꼬리표(운영 JS 4시간 브라우저 캐시) — 엔진·소개 문구가 바뀌면 올린다
  H.load = function (src) {
    return loaded[src] || (loaded[src] = new Promise(function (ok, no) { var s = DOC.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete loaded[src]; no(new Error('load ' + src)); }; DOC.head.appendChild(s); }));
  };
  // 사주 엔진 + 일간·일주 소개 문구(순수 데이터 파일). 둘 다 기존 파일을 그대로 쓴다.
  // 엔진 다음에 일주 적합도 2판(compat-day.js — 스위치가 꺼져 있으면 기존 계산 그대로)을 함께 불러온다
  H.engine = function () { if (root.Manse && root.MantraDayCompat) return Promise.resolve(root.Manse); return (root.Manse ? Promise.resolve() : H.load('/engine.js' + FX)).then(function () { return root.MantraDayCompat ? null : H.load('/compat-day.js' + FX).catch(function () { }); }).then(function () { return root.Manse; }); };
  H.sajuKit = function () { return H.engine().then(function () { return root.ReportV2 && root.ReportV2.IntroText ? 1 : H.load('/report/v2/intro-text.js' + FX); }).then(function () { return { M: root.Manse, T: root.ReportV2.IntroText }; }); };
  var chartCache = { sig: '', ch: null };
  H.chart = function () { // 저장된 정보로 계산한 사주(같은 정보면 재사용)
    var s = P.get(); if (!s) return Promise.reject(new Error('no profile'));
    return H.engine().then(function (M) { var sg = P.sig(); if (chartCache.sig !== sg) chartCache = { sig: sg, ch: M.compute(P.toInput(s)) }; return chartCache.ch; });
  };
  H.afterInput = function () { chartCache = { sig: '', ch: null }; };
  // 관리자가 고친 무료 콘텐츠 문장(/api/free-content). 실패하거나 느리면 기본 문구로 간다(최대 1.5초만 기다림). 한 번만 불러온다.
  var freeP = null;
  H.freeContent = function () {
    if (!freeP) freeP = new Promise(function (ok) { var done = false, fin = function (v) { if (!done) { done = true; ok(v); } }; setTimeout(function () { fin(null); }, 1500); try { fetch('/api/free-content').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { fin(d && d.content || null); }).catch(function () { fin(null); }); } catch (e) { fin(null); } });
    return freeP;
  };

  /* ── 기존 무빙툰 뷰어로 이어 가기 (입력값은 이 탭의 sessionStorage 로만 넘기고 서버로 보내지 않는다) ── */
  H.toV2 = function (o) {
    o = o || {}; var s = P.get(); if (!s) { H.go('#/input?next=' + encodeURIComponent(o.next || 'my')); return; }
    var guide = 'male'; try { guide = JSON.parse(localStorage.getItem('mt_guide') || 'null') === 'female' ? 'female' : 'male'; } catch (e) { }
    try { sessionStorage.setItem('mt_v2_input', JSON.stringify({ inp: P.toInput(s), name: P.name(), interest: o.interest || '', guide: guide })); } catch (e) { H.toast('이 브라우저에서는 이어 볼 수 없습니다.'); return; }
    location.href = '/report/v2/?from=hub' + (o.classic ? '&flow=classic' : '') + (o.world && /^[\w-]{1,30}$/.test(o.world) ? '&world=' + o.world + (o.start ? '&start=1' : '') : ''); // world: 운명 세계 지도에서 그 세계를 바로 연다 · start: 목차 없이 첫(안 읽은) 장부터(2026-12-08)
  };

  /* ── 라우터: #/경로?키=값 ──────────────────────────────────── */
  H.route = function (name, fn) { H.routes[name] = fn; };
  H.go = function (hash) { if (location.hash === hash) H.render(); else location.hash = hash; };
  H.replace = function (hash) { history.replaceState(null, '', location.pathname + location.search + hash); H.render(); };
  function parse() { var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), path = i < 0 ? h : h.slice(0, i), q = {}; (i < 0 ? '' : h.slice(i + 1)).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); try { q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); } catch (e) { } }); return { path: path.replace(/\/$/, ''), q: q }; }
  // 랜딩(/report/)에 끼워 넣은 모드(#hub[data-embed]): 화면을 바꿀 때 페이지 맨 위가 아니라 허브 영역 맨 위로 간다. 첫 그리기는 스크롤하지 않는다(사용자가 내려와야 보인다).
  H.embed = !!H.$('#hub[data-embed]'); var first = true;
  function toTop() { if (!H.embed) { root.scrollTo(0, 0); return; } if (first) return; var hb = H.$('#hub'); root.scrollTo(0, Math.max(0, hb.getBoundingClientRect().top + root.scrollY - 8)); }
  // 스크롤해서 화면에 들어올 때 자연스럽게 나타난다(IntersectionObserver). 지원하지 않으면 바로 보인다.
  var io = root.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  function reveal(el) { H.$$('.hero, .cards > *, .more, .grp, .todaycard, .myhead', el).forEach(function (n) { n.classList.add('rvl'); if (io) io.observe(n); else n.classList.add('in'); }); }
  // 허브 홈이 아닌 모든 화면에 "홈화면으로 가기"를 둔다(위쪽 링크 + 결과·운세·MY 화면은 아래쪽 버튼도). 랜딩에 끼워 넣은 모드에는 위쪽 막대가 없어 꼭 필요하다.
  var HOME_BOTTOM = { 'tarot/play': 1, today: 1, my: 1, me: 1 };
  // 2026-11-12: 홈·MY 운명 홈을 운명의 타임라인 하나로 모았다. 사주가 저장돼 있으면 "홈으로"는 타임라인으로 간다.
  function withHome(html) { var p = H.ctx.path; if (!p || p === 'timeline') return html; var tl = P.has(), href = tl ? '#/timeline' : '#/', lb = tl ? '운명의 타임라인으로' : '홈화면으로 가기'; return '<a class="homebar" href="' + href + '" data-track="hub_home_click">‹ ' + lb + '</a>' + html + (HOME_BOTTOM[p] ? '<a class="btn ghost sm homebtn" href="' + href + '" data-track="hub_home_click">' + lb + '</a>' : ''); }
  H.view = function (html, o) { // 화면 교체: 위로 스크롤 + 부드러운 등장
    var el = H.$('#screen'); el.className = ''; el.innerHTML = withHome(html); void el.offsetWidth; el.className = 'fx'; if (!(o && o.keepScroll)) toTop(); reveal(el); return el;
  };
  H.render = function () {
    var r = parse(), fn = H.routes[r.path]; H.ctx = { token: (H.ctx.token || 0) + 1, q: r.q, path: r.path };
    var aw = H.$('#awk'); if (aw) aw.remove(); // 각성 연출 중 뒤로가기
    if (H.cleanup) { try { H.cleanup(); } catch (e) { } H.cleanup = null; }
    var tb = H.$('#tbBack'); if (tb) tb.style.visibility = r.path ? 'visible' : 'hidden';
    if (!fn) { H.replace('#/'); return; }
    fn(r.q, H.ctx); first = false;
  };
  H.alive = function (ctx) { return ctx.token === H.ctx.token; }; // 비동기 작업이 끝났을 때 아직 같은 화면인지
  H.start = function () {
    H.load('/report/guide-control.js').catch(function () {});
    // 오류 수집(report/v2/ERROR_LOG_DESIGN.md): 지금 화면 이름(경로의 첫 마디, 쿼리 제외)과 흐름만 알려 준다. 서버가 켜져 있을 때만 저장된다.
    try { var EL = root.ReportV2 && root.ReportV2.ErrLog; if (EL) EL.setContext(function () { return { ch: String((H.ctx && H.ctx.path) || 'home').replace(/[^\w.-]/g, '').slice(0, 40) || 'home', flow: 'hub' }; }); } catch (e) { }
    // 카드 이미지 불러오기 실패 시 깨진 아이콘 대신 자리표시를 남긴다(error 는 버블링하지 않으므로 캡처 단계에서 받는다)
    DOC.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('tcimg')) t.remove(); }, true);
    DOC.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('tcimg')) t.classList.add('on'); }, true);
    DOC.addEventListener('click', function (e) { // data-track="이벤트" data-p="값": 링크·버튼 클릭 측정
      var a = e.target.closest && e.target.closest('[data-track]'); if (a) H.track(a.getAttribute('data-track'), a.getAttribute('data-p') ? { content: a.getAttribute('data-p') } : null);
    });
    if (H.$('#tbBack')) H.$('#tbBack').onclick = function () { if (history.length > 1) history.back(); else H.go('#/'); }; // 브라우저 뒤로가기와 같다 — 화면 상태는 sessionStorage 에 있어 그대로 돌아온다
    first = !location.hash || location.hash === '#/'; root.addEventListener('hashchange', H.render); H.render(); first = false; if (H.embed && !first && location.hash.length > 2) { var hb = H.$('#hub'); root.scrollTo(0, hb.getBoundingClientRect().top + root.scrollY - 8); } // 새로고침했을 때 허브 하위 화면이면 그 자리로
  };

  /* ── 허브 홈 ───────────────────────────────────────────────── */
  H.route('', function (q, ctx) {
    var has = P.has(), nm = P.name(), need = function (next, to) { return has ? to : '#/input?next=' + next; };
    var el = H.view(
      '<section class="hero"><p class="kick">MANTRA FORTUNE</p><h1 class="h1">잠시, 운명의 이야기를<br>들여다볼까요?</h1><p class="sub">가볍게 오늘의 운세를 확인하거나,<br>당신이 타고난 이야기를 시작해보세요.</p></section>' +
      (has ? '<a class="todaybar" id="tbar" href="#/today" data-track="fortune_content_click" data-p="today_bar"><b>·</b><div><span>' + (nm ? esc(nm) + '님의 ' : '') + '오늘의 흐름</span><p id="tbarT">불러오는 중…</p><em class="why" id="tbarW"></em></div></a>' : '') +
      '<div class="cards">' +
      '<a class="cc main" href="#/tarot" data-track="fortune_content_click" data-p="tarot"><i class="glyph" aria-hidden="true">運</i><small>TAROT CARD · 무료 이벤트 중</small><h3>타로 카드</h3><p>마음속 질문 하나를 떠올려보세요.</p><div class="chips"><i>오늘의 카드</i><i>연애운</i><i>재물운</i><i>일·사업운</i><i>YES / NO</i></div><span class="go">카드 한 장 뽑기 →</span></a>' +
      '<a class="cc" href="' + need('today', '#/today') + '" data-track="fortune_content_click" data-p="today"><small>FORTUNE CALENDAR</small><h3>월운 그래프 · 일진 캘린더</h3><p>달의 흐름을 보고, 내 일정에 맞는 날을 골라보세요.</p><span class="go">' + (has ? '내 운 캘린더 보기 →' : '생년월일로 확인하기 →') + '</span></a>' +
      '<a class="cc" href="' + need('awaken', '#/awaken') + "\" data-track=\"fortune_content_click\" data-p=\"ilju\"><small>ILJU</small><h3>나의 일주 각성</h3><p>저는 어떤 기질을 타고났을까요?</p><span class=\"go\">나의 일주 확인하기 →</span></a>" +
      '<a class="cc" href="' + need('deep', '#/go?to=deep') + '" data-track="fortune_content_click" data-p="movingtoon_classic"><small>DEEP MOVINGTOON</small><h3>심층 무빙툰</h3><p>세계를 골라 탐험하는<br>나의 종합 리포트</p><span class="go">심층 무빙툰 보기 →</span></a>' +
      '</div>' +
      '<details class="more"><summary>더 많은 운세 콘텐츠</summary>' +
      '<a href="#/my" data-track="fortune_content_click" data-p="my_home">MY 운명 홈 <small>내 사주 콘텐츠 모아보기</small></a>' +
      /* 2026-12-07 만세력 링크 뺌(고객은 만세력을 모름) */
      '<a href="#/go?to=life" data-track="fortune_content_click" data-p="life">내 인생의 흐름 <small>인생 지도</small></a></details>');
    if (has) H.sajuKit().then(function () { return H.chart(); }).then(function (ch) { if (!H.alive(ctx)) return; var t = H.Saju && H.Saju.todayData(ch); if (t) { H.$('#tbar b', el).textContent = t.score; H.$('#tbarT', el).textContent = t.flowLabel + ' · ' + t.line; H.$('#tbarW', el).textContent = '왜 ' + t.score + '점일까요? →'; } }).catch(function () { var b = H.$('#tbar', el); if (b) b.hidden = true; });
    H.track('hub_view', { profile: has ? 1 : 0 }, true); H.track('free_home_view', { profile: has ? 1 : 0 }, true);
  });
  H.route('go', function (q) { // 저장된 정보가 있어야 하는 심층 콘텐츠로의 관문
    if (!P.has()) return H.replace('#/input?next=' + encodeURIComponent(q.to || 'my'));
    // 2026-12-04: 상세풀이에서 뒤로 오면 #/go 주소 그대로 예전 화면이 복원돼 타임라인 테마(theme-mist, 주소로 판단)가 꺼져 보였다 → 떠나기 전에 주소를 타임라인으로 바꿔 둔다
    try { if (history.replaceState) history.replaceState(history.state, '', location.pathname + location.search + '#/timeline'); } catch (e) { }
    var INT = ['money', 'career', 'love', 'marriage', 'future', 'relation', 'self'];
    if (q.world) H.toV2({ world: q.world, start: q.start === '1' }); else if (q.to === 'deep') H.toV2({ classic: true }); else if (INT.indexOf(q.to) >= 0) H.toV2({ interest: q.to }); else H.toV2(); // life(기본): 인생 지도 문서. 관심 분야(interest)를 넘기면 그 이야기가 먼저 나온다
  });
})(window);
