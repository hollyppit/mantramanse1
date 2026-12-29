/* 만트라 사주 무빙툰 v2 뷰어: 입력 → 계산(기존 Manse 엔진) → 단계형 로딩 → 캐릭터 소개 영상(있을 때) → 프롤로그 → ACT/챕터 스크롤 리포트 → 최종 화면.
   모든 장면(Scene)은 ReportV2.Compose.build 가 만든 데이터를 그리기만 한다. 입력한 생년월일은 서버로 보내지 않는다. */
(function () {
  'use strict';
  var R = window.ReportV2, T0 = R.Analytics.trackEvent, T = function (n, p) { if (!/[?&]preview=1/.test(location.search)) T0(n, p); }, SEA = R.SajuData.SEASONS;
  var $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var CITIES = [['서울', 126.98], ['부산', 129.08], ['대구', 128.60], ['인천', 126.70], ['광주', 126.85], ['대전', 127.38], ['울산', 129.31], ['세종', 127.29], ['수원', 127.03], ['고양', 126.83], ['성남', 127.14], ['용인', 127.18], ['청주', 127.49], ['천안', 127.15], ['전주', 127.15], ['목포', 126.39], ['여수', 127.66], ['포항', 129.36], ['경주', 129.22], ['안동', 128.73], ['창원', 128.68], ['진주', 128.11], ['춘천', 127.73], ['강릉', 128.90], ['제주', 126.53]];
  var EL_COLOR = { wood: '#5E9E78', fire: '#D0634A', earth: '#BC9C62', metal: '#AEB9C6', water: '#4A7AB5' };
  var SEA_ICON = { opportunity: '◆', expansion: '▲', harvest: '●', accumulation: '■', transition: '◇', defense: '▽' }; // 색만으로 상태를 구분하지 않도록 글자·기호를 함께 쓴다
  var STAGES = ['타고난 명(命)을 읽고 있습니다', '기질과 힘의 방향을 가늠하고 있습니다', '10년마다 달라지는 운의 길을 이어 붙이고 있습니다', '움직일 때와 준비할 때를 가리고 있습니다', '한 편의 運路로 구성하고 있습니다'];
  var PREVIEW = /[?&]preview=1(&|$)/.test(location.search);
  var ADMIN_VIEW = PREVIEW || (function () { try { return !!sessionStorage.getItem('mt_pw'); } catch (e) { return false; } })(); // 오류 코드·요청 번호 접기는 관리자에게만
  var elog = function (kind, where) { try { if (R.ErrLog) R.ErrLog.report(kind, { where: where }); } catch (e) { } }; // 잡아서 넘어가는 오류를 기록만 한다(메시지는 보내지 않음)
  var MAPQ = !PREVIEW && /[?&]map=[^&]+/.test(location.search); // ?map=생년월일,시각,성별 — 프롤로그를 건너뛰고 곧바로 세계 지도(확인용)
  var HUB = !PREVIEW && /[?&]from=hub(&|$)/.test(location.search); // /report/hub/ 에서 넘어온 경우: 일간·일주 영상·프롤로그는 허브가 이미 보여 줬으므로 건너뛰고 바로 인생 지도로 간다
  var WORLD = (/[?&]world=([\w-]{1,30})(&|$)/.exec(location.search) || [])[1] || '';
  var START = !!WORLD && /[?&]start=1(&|$)/.test(location.search); // 2026-12-08 모바일 검토: 타임라인 '첫 장 읽기'·각성 '이야기 읽기'는 목차를 건너뛰고 첫 장으로
  var S = { bg: [], cur: false, sd: null, rep: null, pack: null, awk: null, idx: 0, visited: {}, ended: {}, scroll: {}, name: '', pdfUnlocked: false, started: false, media: [] };
  var view = function (v) { document.documentElement.classList.remove('v2-handoff'); var steps0 = document.getElementById('wsteps'); if (steps0 && v !== 'reader') steps0.hidden = true; var ws0 = document.getElementById('wstrip'); if (ws0 && v !== 'reader' && v !== 'home') { ws0.hidden = true; document.documentElement.style.removeProperty('--bar-h'); } if(v!=='reader'&&R.FullReading&&R.FullReading.cancelMany)R.FullReading.cancelMany();if (v !== 'reader' && R.ReadingMedia)R.ReadingMedia.unmount($('#chapter')); if (v !== 'reader' && S.mv) { S.mv.destroy(); S.mv = null; } $('#app').dataset.view = v; $$('.view').forEach(function (e) { e.hidden = e.id !== 'v-' + v; }); window.scrollTo(0, 0); };
  // 좋은 신호(초록)·주의할 신호(빨강) 글자 색(2026-11-18, /signal-colors.js) — 장이 그려지거나 봉인이 열려 새 문단이 생기면 다시 칠한다(이미 칠한 곳은 건너뜀)
  var swObs = null, swT = 0;
  function swWatch() { var el = document.getElementById('chapter'); if (!el || !window.MantraSignalColors) return; var run = function () { try { window.MantraSignalColors.paint(el); } catch (e) { } }; run(); if (!swObs && window.MutationObserver) { swObs = new MutationObserver(function () { clearTimeout(swT); swT = setTimeout(run, 150); }); swObs.observe(el, { childList: true, subtree: true }); } if (!document.getElementById('sw-css')) { var st = document.createElement('style'); st.id = 'sw-css'; st.textContent = '#chapter .sw-g{color:#5fd68d;font-weight:700}#chapter .sw-b{color:#ff7a66;font-weight:700}html.theme-mist #chapter .sw-g,.light #chapter .sw-g{color:#178a4a}html.theme-mist #chapter .sw-b,.light #chapter .sw-b{color:#c9412d}'; document.head.appendChild(st); } }
  function toast(msg, ms) { var t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, ms || 3200); }
  var sg = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, ss = function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } };

  /* ── 1. 입력 ──────────────────────────────────────────────────────────── */
  var F = $('#form');
  (function initForm() {
    var y = new Date().getFullYear(), minY = (window.Manse && window.Manse.MIN_Y) || 1900, o = function (a, b, sel, suf) { var h = ''; for (var i = a; i <= b; i++) h += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + i + suf + '</option>'; return h; };
    F.year.innerHTML = o(minY, y, 1990, '년'); F.month.innerHTML = o(1, 12, 1, '월'); F.day.innerHTML = o(1, 31, 1, '일');
    F.city.innerHTML = CITIES.map(function (c) { return '<option value="' + c[1] + '">' + c[0] + '</option>'; }).join('');
    function fix() { F.querySelector('.leap').hidden = F.calendar.value !== 'lunar'; F.time.disabled = F.unknown.checked; }
    F.addEventListener('change', fix); fix();
  })();
  F.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('#msg'); msg.textContent = '';
    if (!window.Manse) { msg.textContent = '분석 엔진을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.'; return; }
    if (!F.gender.value) { msg.textContent = '성별을 선택해 주세요.'; return; }
    var t = F.time.value, hasT = !F.unknown.checked && /^\d\d:\d\d$/.test(t);
    var inp = { year: +F.year.value, month: +F.month.value, day: +F.day.value, hour: hasT ? +t.slice(0, 2) : null, minute: hasT ? +t.slice(3) : 0, calendar: F.calendar.value, leap: F.calendar.value === 'lunar' && F.leap.checked, gender: F.gender.value, lon: +F.city.value, timeMode: 'lmt', jasi: 'jeong', sinsalBase: 'year', model: 'season', school: 'auto', combinationMode:F.combinationMode.value, climatePalaceMode:F.climatePalaceMode.value };
    if (F.twin && +F.twin.value > 0) inp.twin = +F.twin.value;
    var ch; try { ch = window.Manse.compute(inp); } catch (err) { msg.textContent = (err && err.message) || '입력을 확인해 주세요.'; return; }
    S.name = String(F.name.value || '').trim().slice(0, 20); S.ch = ch; start(ch, inp.gender);
  });

  /* ── 2. 계산 결과 → 데이터 로딩(단계형 안내) → 리포트 구성 ───────────────── */
  // ?project=love 처럼 프로젝트(상품)를 고른다. 없거나 모르는 값이면 종합(full)
  function projectId() { var m = /[?&]project=([\w.-]{1,40})/.exec(location.search); return m ? m[1] : 'full'; }
  function getJson(u) { // Optional assets/settings must never trap the whole report on its loading screen.
    return new Promise(function (resolve) {
      var done = false, ctl = window.AbortController ? new AbortController() : null;
      function finish(value) { if (done) return; done = true; clearTimeout(timer); resolve(value && typeof value === 'object' ? value : {}); }
      var timer = setTimeout(function () { finish({}); if (ctl) ctl.abort(); }, 8000);
      Promise.resolve().then(function () { return fetch(u, { signal: ctl && ctl.signal }); }).then(function (r) { return r.ok ? r.json() : {}; }).then(finish).catch(function () { finish({}); });
    });
  }
  function birthOf(ch) { // 만세력이 정한 양력 출생일시(시 모름이면 시각 없음) + 입력한 출생지 이름
    var s = ch.solar || {}, lon = ch.input && ch.input.lon, c = CITIES.filter(function (x) { return x[1] === lon; })[0];
    return { y: s.y, m: s.m, d: s.d, hour: ch.hourKnown ? s.h : null, minute: ch.hourKnown ? s.mi : 0, hourKnown: !!ch.hourKnown, place: c ? c[0] : '' };
  }
  function saveReadingSession(chapter) {
    if (!S.ch || S.guideResume) return;
    ss('mt_v2_restore', JSON.stringify({ inp:S.ch.input, name:S.name, interest:S.interest || '', guide:S.guide, realityContext:S.realityContext || {}, resumeChapter:chapter || null, scope:location.search }));
  }
  // 게시 목차(/api/reading-editorial)는 사주 계산·프롤로그와 겹치게 미리 받아 둔다. 같은 약속을 beginReader 가 기다린다.
  var editorialValid=function(d){return !!(d&&Number.isInteger(d.version)&&d.version>0&&Array.isArray(d.chapters)&&Array.isArray(d.topics));};
  function editorialCatalogP(){
    if(S.editorialP)return S.editorialP;
    S.editorialP=(window.MantraLastGood?window.MantraLastGood.load('/api/reading-editorial',{timeout:6000,coldTimeout:15000,valid:editorialValid}):
      fetch('/api/reading-editorial',{signal:AbortSignal.timeout(15000)}).then(function(r){return r.ok?r.json():null;}).then(function(d){return {data:editorialValid(d)?d:null,source:'network'};}))
      .catch(function(){return {data:null,source:'none'};});
    return S.editorialP;
  }
  function start(ch, gender) {
    saveReadingSession();
    if(!PREVIEW && R.Editorial)editorialCatalogP();
    view('load'); var tx = $('#loadText'), i = 0, tick;
    function show() { tx.style.opacity = 0; setTimeout(function () { tx.textContent = STAGES[Math.min(i, STAGES.length - 1)]; tx.style.opacity = 1; i++; }, 250); }
    show(); tick = setInterval(show, 1100);
    var sd; try { sd = R.SajuData.build(ch, { now: Date.now() }); } catch (e) { elog('caught', 'sd.build'); clearInterval(tick); view('input'); $('#msg').textContent = '계산 결과를 정리하지 못했습니다.'; return; }
    S.sd = sd; S.birth = birthOf(ch); if (R.AgeFit) R.AgeFit.set(sd); if (R.EngineBlocks) R.EngineBlocks.set(window.Manse, ch); if (R.LuckLayerBlocks) R.LuckLayerBlocks.set(window.Manse, ch); if (R.DeepAsk) R.DeepAsk.init(); var t0 = Date.now();
    // 유료 잠금(paywall.js): 잠금 정보는 늦게 와도 된다. 오기 전에는 아무것도 잠그지 않고, 도착하면 세계 화면의 자물쇠만 다시 그린다
    if (R.Paywall && !PREVIEW) R.Paywall.init(sd, { chapters: function () { return (S.rep && S.rep.chapters) || []; }, onChange: function () { relockDocs(); if (R.TopicSlides) R.TopicSlides.refresh(); if (S.view === 'home' && S.rep && S.xp) showHome(S.xpWorld || undefined); },
      // 결제창·로그인으로 떠나기 직전 저장할 이어 읽기 값(handoff 가 돌아온 페이지에서 한 번 쓴다)
      resume: function (chapterId) { var c = S.rep && S.rep.chapters[S.idx]; return { inp: S.ch.input, name: S.name, interest: S.interest || '', realityContext: S.realityContext || {}, guide: S.guide, resumeChapter: chapterId || (c && c.id) || null }; },
      // 구매가 끝나면 사려던 장으로 바로 들어간다. 본문이 아직 준비되지 않았으면 세계에 들어갈 때 guideResume 이 대신 이어 준다
      onPurchased: function () { var cur = R.Paywall && R.Paywall._state && R.Paywall._state.current, ci = cur && S.rep ? S.rep.chapters.indexOf(cur) : -1; if (!S.payResume && ci >= 0 && S.wmap) { worldPrologue(S.wmap.idx[ci], function () { enterFromHome(ci); }); return; } var id = S.payResume; if (!id || !S.rep) return; S.payResume = null; var i = S.rep.chapters.map(function (c) { return c.id; }).indexOf(id); if (i >= 0) enterFromHome(i); } });
    // 서버 저장본(콘텐츠·미디어·일간 소개 영상)은 필요한 것만 요청한다. 실패해도 기본 시드로 계속 진행한다.
    Promise.all([getJson('/api/report-content'), getJson('/api/media'), getJson('/api/awakening?pillar=' + encodeURIComponent(sd.dayPillar.ko) + '&gender=' + sd.gender), getJson('/api/story'), getJson('/api/assets'), getJson('/api/prologue'), getJson('/api/seal-scenes')]).then(function (a) {
      S.sealPresentations=(a[6]&&a[6].chapters)||[]; S.media = a[1].media || []; S.pack = R.Compose.fromSaved(a[0].content, S.media, projectId()); S.ts = S.pack.textStyles;
      S.rep = R.Compose.build(sd, S.pack.lib, S.pack.cfg, { name: S.name }); S.assets = (a[4] && a[4].assets) || {}; S.assetVideos = (a[4] && a[4].videos) || {}; S.proVid = prologueUrl(a[5], WORLD, selectedGuide()); S.proImg = prologueImage(a[5], WORLD, selectedGuide()); S.proSec = (a[5] && +a[5].imgSec) || 6; S.proCfg = a[5] || null;
      if (R.Deep && S.ch && !PREVIEW) { try { R.Deep.augment(S.rep, { M: window.Manse, ch: S.ch, sd: sd, now: Date.now(), name: S.name, assets: S.assets, videos: S.assetVideos }); } catch (e) { elog('caught', 'deep.augment'); /* 깊이 풀이가 실패해도 기본 리포트는 그대로 */ } S.repPdf = plainRep(S.rep); } // 자동차 비유·장단점·12운성·직업·배우자·일주·전생·대운/세운/월운·개운 근거·명소 챕터를 끼운다
      S.awk = { video: (a[2] && a[2].video) || null, ilgan: (a[2] && a[2].ilgan) || null, fallback: (a[2] && a[2].fallback) || null, textOnly: !!(a[2] && a[2].textOnly) }; S.story = a[3] && a[3].story; if (R.Bgm) R.Bgm.init(S.pack.bgm); // 배경 음악(있을 때만)
      if (LIFE && S.ch && R.IKDeep) S.ikP = R.IKDeep.load(window.Manse, S.ch, sd, 16000); // AI 합성과 나란히 먼저 시작
      return aiCompose().then(function () { if (LIFE && S.ch && R.LifeDoc) S.socP = R.LifeDoc.loadSocial({ M: window.Manse, ch: S.ch, sd: sd, now: Date.now() }); return a; });
    }).then(function () {
      clearInterval(tick);
      try { localStorage.setItem('mt_v2_seen', '1'); } catch (e) { }
      T('report_started', { hourKnown: sd.birth.hourKnown, chapters: S.rep.chapters.length });
      startGate();
    }).catch(function () { clearInterval(tick); view('input'); $('#msg').textContent = '리포트를 구성하지 못했습니다. 잠시 후 다시 시도해 주세요.'; });
  }

  // AI 컴포저(선택): 최대 9초만 기다리고, 실패·시간 초과·응답 불량이면 원본 모듈 문장으로 그대로 진행한다. 서버가 현재 문체와 입력 문장 기준으로 캐시한다.
  function aiCompose() { return Promise.resolve(); } // Reviewed basic reading has no paid smoothing call.
  /* ── 3. 캐릭터 소개(영상이 있을 때만): ① 일간 소개(10일간×성별 20) → ② 일주 캐릭터(60일주×성별 120) 영상. ──
     음소거 자동재생·SKIP·소리 켜기·poster 대체. 영상이 없으면 이 단계는 건너뛰고, 끝나면 자동으로 프롤로그로 넘어간다. */
  function playStage(cfg) {
    view('awk'); var box = $('#awkMedia'), clip = cfg.clip || null, done = false;
    var cap = $('#awkCap'), start = $('#awkStart'), snd = $('#awkSound'), skip = $('#awkSkip');
    var startTxt = start.textContent; start.hidden = true; snd.hidden = true; skip.hidden = false;
    var title = cfg.title, sub = cfg.sub || '', kw = cfg.kw || [], poster = clip && clip.posterUrl || '', rp = cfg.kind === 'iju' ? 'awk' : 'ilgan', ev = cfg.kind === 'iju' ? 'iju' : cfg.kind === 'prologue' ? 'prologue' : 'ilgan';
    cap.innerHTML = '<div class="t" data-tx="' + rp + '.title">' + esc(title) + '</div>' + (sub ? '<div class="s" data-tx="' + rp + '.sub">' + esc(sub).replace(/\n/g, '<br>') + '</div>' : '') + (kw.length ? '<div class="k" data-tx="' + rp + '.kw">' + kw.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div>' : '');
    if (cfg.capHtml) cap.innerHTML = cfg.capHtml; if (cfg.noCap) cap.innerHTML = ''; cap.style.opacity = ''; cap.classList.remove('mcard'); var capT = cfg.capMs ? setTimeout(function () { cap.style.transition = 'opacity .6s'; cap.style.opacity = 0; }, cfg.capMs) : 0; // 소개 문구는 capMs 뒤에 사라진다(영상은 계속)
    var cardT = 0, cardAt = 0, proFadeFrame = 0;
    function showCard() { // 일주 소개 카드: 투명에서 서서히 나타난다(영상 위, 배경 상자 없음)
      var cd = cfg.card; if (!cd || cardAt) return; cardAt = Date.now(); clearTimeout(capT); cap.style.transition = 'none'; cap.style.opacity = 0; cap.classList.add('mcard'); cap.innerHTML = cd.html; void cap.offsetWidth; cap.style.transition = 'opacity 1.2s ease'; cap.style.opacity = 1;
    }
    function endCard(kind) { // 영상이 끝나면 카드가 최소 cd.hold 만큼은 읽히게 남겨 둔다. 건너뛰기 하면 카드도 건너뛴다
      clearTimeout(capT); clearTimeout(cardT); var cd = cfg.card; if (!cd || kind === 'skipped') { cfg.onDone(kind); return; }
      showCard(); skip.hidden = false; var left = Math.max(600, cd.hold - (Date.now() - cardAt));
      var t = setTimeout(function () { cap.classList.remove('mcard'); cfg.onDone(kind); }, left); skip.onclick = function () { clearTimeout(t); cap.classList.remove('mcard'); cfg.onDone('skipped'); };
    }
    function finish(kind) {
      if (done) return; done = true; if (proFadeFrame) cancelAnimationFrame(proFadeFrame); clearTimeout(capT); skip.hidden = true; snd.hidden = true; start.hidden = true; start.textContent = startTxt; if (R.Bgm) R.Bgm.duck(false);
      if (kind === 'completed') T(ev + '_video_completed', {}); else if (kind === 'skipped') T(ev + '_video_skipped', {});
      endCard(kind);
    }
    function still() { if (done) return; done = true; if (proFadeFrame) cancelAnimationFrame(proFadeFrame); endCard('missing'); } // 영상이 없거나 재생이 막힌 경우: 건너뜀
    txApply(cap, '_', true); // 자막 스타일(영상 단계)
    var url = clip && (clip.videoUrl || clip.videoWebm);
    if (cfg.cardOnly) { box.innerHTML = ''; still(); return; }
    if (!url && cfg.stillImage) { // 이미지 프롤로그: 서서히 나타나 천천히 다가오고(움직임 줄이기면 정지), 정해진 시간 뒤 서서히 사라진다
      var im = new Image(), rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, hold = Math.max(2000, cfg.stillMs || 6000), tA = 0, tB = 0;
      im.alt = ''; im.decoding = 'async'; im.src = cfg.stillImage; im.style.cssText = 'width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1);transition:opacity .9s ease' + (rm ? '' : ',transform ' + (hold + 1500) / 1000 + 's linear');
      box.innerHTML = ''; box.appendChild(im); T(ev + '_video_started', { image: 1 });
      var show = function () { if (done) return; void im.offsetWidth; im.style.opacity = 1; if (!rm) im.style.transform = 'scale(1.06)'; tA = setTimeout(function () { im.style.opacity = 0; tB = setTimeout(function () { finish('completed'); }, 900); }, hold); };
      if (im.complete && im.naturalWidth) show(); else { im.onload = show; im.onerror = function () { elog('asset', 'asset.image'); still(); }; }
      skip.onclick = function () { clearTimeout(tA); clearTimeout(tB); finish('skipped'); };
      return;
    }
    if (!url && cfg.textOnly && (title || sub)) { // 영상이 없어도 문구 화면(설정 "영상 없어도 문구만 보여 주기"): 포스터가 있으면 배경으로, 몇 초 뒤 자동으로 넘어간다
      box.innerHTML = poster ? '<img alt="" src="' + esc(poster) + '" style="width:100%;height:100%;object-fit:cover">' : ''; var tm = setTimeout(function () { finish('completed'); }, cfg.capMs ? cfg.capMs + 600 : 7000);
      skip.onclick = function () { clearTimeout(tm); finish('skipped'); };
    }
    else if (!url || saveData && !poster) { still(); }
    else {
      var v = document.createElement('video'), silent = cfg.kind === 'prologue'; v.muted = true; v.defaultMuted = true;
      if (silent) { v.style.opacity = 0; v.volume = 0; v.addEventListener('volumechange', function () { if (!v.muted) v.muted = true; if (v.volume !== 0) v.volume = 0; }); }
      v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.autoplay = true; v.preload = 'auto'; v.setAttribute('aria-label', (title || '캐릭터 소개') + ' 영상'); if (poster) v.poster = poster;
      if (clip.videoWebm && v.canPlayType && v.canPlayType('video/webm')) { var s1 = document.createElement('source'); s1.src = clip.videoWebm; s1.type = 'video/webm'; v.appendChild(s1); }
      if (clip.videoUrl) { var s2 = document.createElement('source'); s2.src = clip.videoUrl; s2.type = /\.webm(\?|$)/.test(clip.videoUrl) ? 'video/webm' : 'video/mp4'; v.appendChild(s2); }
      box.innerHTML = ''; box.appendChild(v);
      function fadePrologue() {
        if (done) return;
        var duration = isFinite(v.duration) && v.duration > 0 ? v.duration : 5;
        var span = Math.min(0.6, duration / 2), t = v.currentTime || 0;
        v.style.opacity = Math.max(0, Math.min(1, t / span, (duration - t) / span));
        proFadeFrame = requestAnimationFrame(fadePrologue);
      }

      v.addEventListener('playing', function once() { v.removeEventListener('playing', once); if (silent) fadePrologue(); start.hidden = true; if (cfg.card) cardT = setTimeout(showCard, cfg.cardAt != null ? cfg.cardAt : 3000); T(ev + '_video_started', {}); snd.hidden = silent; snd.setAttribute('aria-pressed', String(!v.muted)); snd.textContent = v.muted ? '🔇 소리 켜기' : '🔊 소리 끄기'; if (!v.muted && R.Bgm) R.Bgm.duck(true); });
      v.addEventListener('ended', function () { if (silent) v.style.opacity = 0; finish('completed'); });
      var endGuard = 0, nearEnd = function () { return isFinite(v.duration) && v.duration > 1 && v.currentTime >= v.duration - 0.35; };
      var armEnd = function () { if (done || endGuard || !nearEnd()) return; endGuard = setTimeout(function () { endGuard = 0; if (!done && nearEnd()) finish('completed'); }, 1200); }; // 'ended' 가 먼저 오면 그쪽이 처리한다
      v.addEventListener('timeupdate', armEnd); v.addEventListener('pause', armEnd); v.addEventListener('waiting', armEnd);
      v.addEventListener('error', function () { if (!done) { elog('asset', 'asset.video'); v.remove(); still(); } }, true);
      function tapToPlay() { // 자동 재생이 막힌 기기(iOS 저전력 모드·데이터 절약 등): 영상을 건너뛰지 않고 탭 한 번으로 재생한다(프롤로그는 탭으로 시작해도 무음 유지)
        if (done) return; start.textContent = '▶ 탭해서 영상 보기'; start.hidden = false;
        start.onclick = function () { start.hidden = true; v.muted = true; var q = v.play(); if (q && q.catch) q.catch(function () { v.muted = true; var q2 = v.play(); if (q2 && q2.catch) q2.catch(function () { if (!done) { v.remove(); still(); } }); }); };
      }
      var p = v.play(); if (p && p.catch) p.catch(tapToPlay);
      snd.onclick = function () { if (silent) return; v.muted = !v.muted; if (R.Bgm) R.Bgm.duck(!v.muted); snd.setAttribute('aria-pressed', String(!v.muted)); snd.textContent = v.muted ? '🔇 소리 켜기' : '🔊 소리 끄기'; };
      skip.onclick = function () { v.pause(); finish('skipped'); };
    }
  }
  // 영상에 관리자가 쓴 부제가 없으면 기본 설명(일간 4줄·일주 4줄)을 보여 준다
  function introLines(kind) { var T = R.IntroText, sd = S.sd; if (!T || !sd) return ''; return (kind === 'ilgan' ? T.ilgan(sd.dayMaster.stem) : T.iju(sd.dayPillar.ko)).join('\n'); }
  function ilganStage(next) { // 일간 소개: 3~5초 이내의 짧은 카드(庚金 · 경금 + 한 문장). 영상은 그대로 재생하고 문구만 4.5초 뒤 사라진다
    var ig = S.awk && S.awk.ilgan, sd = S.sd, tOnly = !!(S.awk && S.awk.textOnly);
    if (!ig || !(ig.videoUrl || ig.videoWebm || tOnly)) { next(); return; }
    var c = R.IntroText.ilganCard(sd.dayMaster.stem, S.name); if (!c) { next(); return; }
    var hh = function (t) { return esc(t).replace(/\n/g, '<br>'); };
    playStage({ textOnly: tOnly, clip: ig, title: c.title, sub: c.line, kw: [], capMs: 4500, capHtml: (c.name ? '<div class="ic-name">' + hh(c.name) + '</div>' : '') + '<div class="ic-film">' + hh(c.line) + '</div><div class="ic-ttl">' + esc(c.title) + '</div>', onDone: next });
  }
  /* ── 3b. 프롤로그 → 리포트. 사용자가 곧 이야기의 주인공이다. 결제·무료 결과 화면은 두지 않는다. ── */
  function ijuStage(next) { // 일주: 기존 변신(캐릭터) 영상은 설명 없이 재생 → 끝나면 주인공 소개 카드(이름 · 한 문장 · 庚午 · 경오일주 · 장점 1 + 약점 1) 약 7초
    var v = S.awk && S.awk.video, fb = S.awk && S.awk.fallback, sd = S.sd, clip = v || fb, hasClip = !!(clip && (clip.videoUrl || clip.videoWebm));
    var c = R.IntroText.ijuCard(sd.dayPillar.ko, S.name, sd.gender), br = function (t) { return esc(t).replace(/\n/g, '<br>'); };
    var card = c ? { hold: 5000, html: '<div class="ic-ttl">' + esc(c.title) + '</div><div class="ic-trait">' + br(c.trait) + '</div>' } : null;
    if (!hasClip && !card) { next(); return; }
    playStage({ kind: 'iju', clip: hasClip ? clip : null, noCap: true, cardOnly: !hasClip, card: card, cardAt: 3000, onDone: next });
  }
  // 본편 연결: 일주 소개 직후 두 문장(약 6초) → 본편 인트로 또는 인생 지도
  function bridgeStage(next) {
    view('awk'); var box = $('#awkMedia'), cap = $('#awkCap'), skip = $('#awkSkip'), L = ['그렇다면 이런 기질을 타고난 사람은\n어떤 인생을 살아가게 될까요?', '당신의 인생 전체를\n먼저 펼쳐보겠습니다.'], i = 0, t, done = false;
    box.innerHTML = ''; $('#awkSound').hidden = true; $('#awkStart').hidden = true; skip.hidden = false; cap.className = 'awk-cap awk-mid'; cap.style.transition = 'opacity .5s'; cap.style.opacity = 0;
    function end() { if (done) return; done = true; clearTimeout(t); cap.className = 'awk-cap'; cap.style.opacity = ''; next(); }
    function show() { cap.style.opacity = 0; setTimeout(function () { if (done) return; cap.innerHTML = '<div class="s bs">' + esc(L[i]).replace(/\n/g, '<br>') + '</div>'; cap.style.opacity = 1; }, 400); t = setTimeout(function () { if (++i >= L.length) end(); else show(); }, 3000); }
    skip.onclick = end; show();
  }
  var withCopy = function (scenes) { return R.Translator.applyCopy(scenes, S.pack && S.pack.sceneCopy, R.Narrator.heroVars(S.sd, S.name)); }; // 관리자가 고친 문구·이름 강조(content.sceneCopy)
  // 탭해서 시작: 배경음악이 있으면 일간 소개 직전에 한 번 터치를 받는다(터치가 있어야 소리를 낼 수 있다). 음악이 없거나 꺼 둔 경우·미리보기에서는 바로 시작한다.
  // 허브 퍼널 이벤트: 허브(/report/hub/)와 같은 이름 그대로(gtag · dataLayer · 'mantra:track')로 내보낸다. v2 자체 이벤트(T)와는 따로 센다.
  function funnel(n, p) { if (!HUB) return; p = Object.assign({ src: 'v2', from: 'hub' }, p || {}); try { if (typeof window.gtag === 'function') window.gtag('event', n, p); } catch (e) { } try { if (window.dataLayer && window.dataLayer.push) window.dataLayer.push(Object.assign({ event: n }, p)); } catch (e) { } try { window.dispatchEvent(new CustomEvent('mantra:track', { detail: { name: n, props: p } })); } catch (e) { } }
  // 홈으로 가는 버튼은 어느 단계에서든(입력·로딩·영상·본문) 항상 보인다: 허브에서 왔으면 MY 운명, 아니면 허브 첫 화면. 관리자 미리보기에서는 숨긴다
  (function () { var hb = $('#hubBack'); if (!hb) return; if (PREVIEW) { hb.hidden = true; return; } if (HUB || WORLD) { hb.href = '/report/#/timeline?z=themes'; hb.textContent = '‹ 운명의 타임라인'; } })();
  function hubStart() { funnel('movingtoon_start'); if (R.Bgm && !hasProVideo()) R.Bgm.play('cinematic'); proVideo(function () { if (LIFE) lifeBegin(); else beginReader(); }); }
  // 프롤로그 영상(관리자 > 챕터 관리 > 프롤로그 영상): 올려 둔 영상이 있으면 재생하고 끝나면 next(true), 없으면 곧바로 next(false)
  // 프롤로그 영상이 있으면 그 동안은 영상 원래 소리만 들리고, 배경음악은 영상이 끝난(또는 건너뛴) 뒤 무빙툰 시작(일간)부터 흐른다
  function selectedGuide() {
    if (S.guide === 'female' || S.guide === 'male') return S.guide;
    try { return JSON.parse(localStorage.getItem('mt_guide') || 'null') === 'female' ? 'female' : 'male'; } catch (e) { return 'male'; }
  }
  function prologueUrl(config, world, guide) {
    if (!config || config.on === false) return '';
    // 기존 영상 주소를 보존한다. M/F 저장 슬롯은 사용자 성별이 아닌 안내자에 대응한다.
    var g = guide === 'female' ? 'F' : 'M', topic = config.worlds && config.worlds[world];
    return (topic && topic[g]) || config[g] || '';
  }
  function prologueImage(config, world, guide) { // 관리자 > 프롤로그: 안내자별 이미지(주제 → 공통). 영상이 있으면 포스터, 영상이 없으면 이미지 프롤로그
    if (!config || config.on === false) return '';
    var g = guide === 'female' ? 'FI' : 'MI', topic = config.worlds && config.worlds[world];
    return (topic && topic[g]) || config[g] || '';
  }
  function hasProVideo() { return !PREVIEW && !!(S.proVid || S.proImg); }
  /* 2026-11-16 주제(세계) 프롤로그: 고른 안내자의 프롤로그(관리자 > 프롤로그 영상 업로드: 주제 → 공통, 영상 또는 이미지).
     유료 주제는 결제(열람 권한)가 확인된 뒤에만 보인다. 잠긴 장이 하나라도 있으면 아직 안 산 것으로 보고 띄우지 않는다(산 직후 다시 판단).
     같은 탭에서는 주제마다 한 번만(sessionStorage mt_pro_seen:<세계>). 무료 주제는 들어갈 때 바로 보인다. */
  function worldPrologue(wid, next) {
    if (PREVIEW || !wid || !S.proCfg) { next(); return; }
    var guide = selectedGuide(), vid = prologueUrl(S.proCfg, wid, guide), img = prologueImage(S.proCfg, wid, guide), key = 'mt_pro_seen:' + wid;
    if (!(vid || img) || sg(key) === '1') { next(); return; }
    var PW = R.Paywall, wait = PW && PW._state && PW._state.loading ? Promise.race([PW._state.loading.catch(function () { }), new Promise(function (ok) { setTimeout(ok, 3000); })]) : Promise.resolve();
    wait.then(function () {
      var idxs = (S.wmap && S.wmap.by[wid]) || [], locked = !!(PW && PW.lockOf && idxs.some(function (i) { var c = S.rep.chapters[i]; return c && PW.lockOf(c); }));
      if (locked) { T('prologue_waiting_purchase', { world: wid }); next(); return; }
      ss(key, '1'); proVideo(function (played) { next(!!played); }, { vid: vid, img: img });
    });
  }
  function proVideo(next, src) {
    if (src) { var keep = { v: S.proVid, i: S.proImg }; S.proVid = src.vid || ''; S.proImg = src.img || ''; var done0 = next; next = function (p) { S.proVid = keep.v; S.proImg = keep.i; done0(p); }; }
    if (!hasProVideo()) { next(false); return; }
    var bb = $('#bgmBtn'); if (bb) bb.hidden = true; // 영상 동안은 ♪ 버튼도 숨겨 배경음악이 끼어들지 않게
    T('prologue_started', { video: 1 }); playStage({ kind: 'prologue', clip: { videoUrl: S.proVid, posterUrl: S.proImg }, stillImage: !S.proVid && S.proImg, stillMs: S.proSec * 1000, noCap: true, onDone: function (kind) { T(kind === 'skipped' ? 'prologue_skipped' : 'prologue_completed', { video: 1 }); if (bb && R.Bgm && R.Bgm.has()) bb.hidden = false; try { if (R.Bgm) R.Bgm.play('cinematic'); } catch (e) { } try { next(true); } catch (e) { if (window.console) console.error('prologue→next', e); try { beginReader(); } catch (e2) { toast('화면을 여는 중 문제가 생겼습니다. 새로고침해 주세요.'); } } } });
  }
  function startGate() {
    if(R.ReadingText){if(LIFE)lifeBegin();else beginReader();return;}
    if (S.guideResume) { if (LIFE) lifeBegin(); else beginReader(); return; }
    if (MAPQ) { if (LIFE) lifeBegin(); else beginReader(); return; }
    if (HUB) { hubStart(); return; }
    if (PREVIEW || !R.Bgm || !R.Bgm.has() || R.Bgm.isMuted()) { intro(); return; }
    var nm = S.name; view('gate'); $('#gateName').innerHTML = nm ? esc(nm) + '에게는,<br>' + esc(nm) + "때가 있습니다." : "모든 사람에게는,<br>자신에게 맞는 때가 있습니다.";
    var b = $('#gateBtn'); b.onclick = function () { b.onclick = null; T('gate_tapped', {}); intro(); }; try { b.focus({ preventScroll: true }); } catch (e) { }
  }
  function intro() { if (R.Bgm && !hasProVideo()) R.Bgm.play('cinematic'); proVideo(function (played) { if (played) { if (LIFE) lifeBegin(); else beginReader(); } else prologue(); }); } // 배경음악은 일간 인트로(첫 화면)부터 흐른다(입력 제출 = 사용자의 첫 터치)
  function cinemaMediaFor(used) { return function (sc) { if (sc.bg === 'black' || sc.phTone) return null; return R.Director.pickMedia(sc, (S.pack && S.pack.lib && S.pack.lib.media) || S.media, { usedIds: used }, sc.chapterId || 'c00'); }; }
  /* 재생 속도(관리자 설정 flow.playbackRate · 확인용 ?rate=3): INTRO 타임라인·본문 머묾·이동에 적용한다. 허용: 0.5 · 0.75 · 1 · 1.25 · 1.5 · 2 · 3 · 4 · 5 */
  var RATES = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5];
  function playbackRate() { var m = /[?&]rate=([\d.]+)/.exec(location.search), v = m ? +m[1] : +(S.pack && S.pack.flow && S.pack.flow.playbackRate); return RATES.indexOf(v) >= 0 ? v : 1; }
  // 저사양·동작 줄이기·데이터 절약: INTRO 의 ink/scale 연출을 fade 로 대신한다
  var lowFx = reduce || saveData || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2;
  // INTRO 는 배경음악 신호(끊기·올리기)만 쓴다. 효과음(SFX)·음성(TTS)은 없다 — 북·바람 신호(drum·deepDrum·sfx)는 데이터로만 남아 있고 재생하지 않는다.
  function introCue(c) {
    var k = c.cue || '', B = R.Bgm && R.Bgm.mix ? R.Bgm : null; if (!B) return;
    if (k === 'bgmCut') B.mix(0, 350); else if (k === 'bgmUp') B.mix(1, 2400); else if (k === 'full') B.mix(1.6, 1500); else if (k === 'bgmDrone') B.mix(0.45, 800);
  }
  // 글자 애니메이션은 INTRO(프롤로그)에서만 허용한다(allowTextAnimation). 엔딩·본문은 단순 fade 만.
  function playCinema(scenes, onEnd, label, skipLabel) {
    if(R.ReadingText){onEnd('skipped');return;}
    if (!R.CinemaRender || !scenes || !scenes.length) { onEnd('missing'); return; }
    view('cinema'); var stage = $('#cnStage'), used = [], introMode = label === '프롤로그';
    S.cn = R.CinemaRender.play(stage, scenes, { reduce: reduce, saveData: saveData, intro: introMode, lowFx: lowFx, rate: playbackRate(), mediaFor: cinemaMediaFor(used), layers: [], label: label, skipLabel: skipLabel, onScene: function (sc, c) { if (R.Bgm) R.Bgm.play(c.bgmMood); },
      onCue: introCue,
      onEnd: function (kind) { if (R.Bgm && R.Bgm.mix) R.Bgm.mix(1, 900); S.cn = null; onEnd(kind); } });
  }
  /* 프롤로그: "모든 사람에게는 각자의 이야기가 있다" → 주인공 이름 → 타이틀 → 캐릭터 프로필 → 영화로 비유하면 → CHAPTER 01 */
  function introOverride() { var m = /[?&]intro=(short|journey|epic|cinematic|minimal)(&|$)/.exec(location.search); return m ? { style: { short: 'EPIC_WUXIA_JOURNEY_SHORT', journey: 'EPIC_WUXIA_JOURNEY', epic: 'EPIC_WUXIA_PARODY', cinematic: 'CINEMATIC', minimal: 'MINIMAL' }[m[1]] } : {}; } // 확인용: ?intro=journey
  function prologueScenes() { // 실제 재생과 관리자 미리보기가 같은 장면을 만든다
    var sd = S.sd, E = Object.assign({}, R.EpicIntro && R.EpicIntro.DEFAULTS, (S.pack && S.pack.introEpic) || {}, introOverride());
    return { E: E, scenes: withCopy(R.Translator.prologue(sd, S.name, R.Narrator.heroVars(sd, S.name), { style: E.style, humor: E.humor, epicLevel: E.epicLevel, birth: S.birth, nowYear: sd.nowYear })) };
  }
  function prologue() {
    T('prologue_started', {}); var p = prologueScenes();
    if (/^EPIC_WUXIA_/.test(p.E.style) && R.Bgm && R.Bgm.mix) R.Bgm.mix(0.45, 300);
    playCinema(p.scenes, function (kind) { T(kind === 'skipped' ? 'prologue_skipped' : 'prologue_completed', {}); if (LIFE) lifeBegin(); else beginReader(); }, '프롤로그');
  }
  /* 엔딩: 사주는 결말을 적어 놓은 대본이 아니다 … 다음 장면을 만드는 사람은 결국 당신이다 */
  function endingCinema(then) {
    if(R.ReadingText){then();return;}
    var sd = S.sd; S.scroll.doc = window.scrollY; T('ending_started', {});
    playCinema(withCopy(R.Translator.ending(sd, S.name, R.Narrator.heroVars(sd, S.name))), function () { then(); }, '엔딩');
  }
  var elKey = function (k) { return { '목': 'wood', '화': 'fire', '토': 'earth', '금': 'metal', '수': 'water' }[k] || 'water'; };

  /* ── 4. 리포트(챕터·Scene) ──────────────────────────────────────────────── */
  /* ── 4a. 인생 지도 흐름(?flow=life): 기존 챕터는 그대로 두고, 이야기 순서만 StoryDirector 가 정한다 ── */
  var LIFE = !PREVIEW && !/[?&]flow=(classic|old)(&|$)/.test(location.search); // 인생 지도 흐름이 기본. ?flow=classic 으로 예전 20챕터 순서 흐름, 관리자 미리보기(?preview=1)는 예전 흐름
  // 인생 지도 흐름도 기존과 같은 "자동 스크롤 읽기 문서"다. 선택·탭 없이 하나의 긴 문서로 이어지고(R.LifeDoc), 관심 분야(온보딩에서 고른 값)가 있으면 그 이야기가 먼저 나온다.
  function plainRep(rep) { return Object.assign({}, rep, { chapters: rep.chapters.filter(function (c) { return !c.deep; }) }); }
  /* 프롤로그가 끝난 뒤 본문이 준비되기까지(AI 풀이·검수 지식 대기) 길어지면 등불 아이콘과 '로딩 중' 안내를 띄운다. 1.2초 안에 끝나면 아무것도 보이지 않는다. */
  function waitNotice() {
    var t = null, el = null, done = false;
    t = setTimeout(function () {
      if (done) return;
      el = document.createElement('div'); el.className = 'wait-note'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<div class="text-loading-mark" aria-hidden="true">運</div><p class="loadtext">풀이중입니다.<br><small>잠시만 기다려 주세요</small></p>';
      document.body.appendChild(el);
    }, 1200);
    return function () { done = true; clearTimeout(t); if (el && el.parentNode) { var e = el; e.classList.add('off'); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 400); } };
  }
  function lifeBegin() {
    S.stopWait = waitNotice();
    var rep0 = S.rep, plan = (rep0.chapters.filter(function (c) { return c.plan; })[0] || {}).plan || null; S.repPdf = plainRep(rep0); // PDF·공유카드는 기존 20챕터 구성으로 만든다(깊이 풀이 챕터는 뺀다)
    var wait = new Promise(function (ok) { setTimeout(function () { ok(null); }, 4000); }); // 관계·결혼 AI 추정이 늦으면 규칙 추정으로 먼저 진행한다
    var waitIk = new Promise(function (ok) { setTimeout(function () { ok(null); }, 16000); }); // 검수된 풀이 지식(더 깊이 보기)이 늦으면 기존 구성으로 진행
    Promise.all([Promise.race([S.socP || Promise.resolve(null), wait]), Promise.race([S.ikP || Promise.resolve(null), waitIk])]).then(function (got) {
      var soc = got[0], H = { M: window.Manse, ch: S.ch, sd: S.sd, now: Date.now(), name: S.name, interest: S.interest || '', rep: rep0, soc: soc, plan: plan, ik: got[1] };
      if (!H.soc) { try { H.soc = R.StoryDirector.social(H.M, H.ch, H.sd, H.now); } catch (e) { H.soc = null; } }
      var doc = null; try { doc = R.LifeDoc.build(H); } catch (e) { doc = null; }
      if (doc && doc.chapters.length) { S.rep = Object.assign({}, rep0, { acts: doc.acts, chapters: doc.chapters }); S.visited = {}; S.ended = {}; T('life_doc_built', { chapters: doc.chapters.length }); }
      beginReader();
    }).catch(function (e) { if (window.console) console.error('lifeBegin', e); try { beginReader(); } catch (e2) { toast('화면을 여는 중 문제가 생겼습니다. 새로고침해 주세요.'); } });
  }
  /* ── 운명 탐험 홈(ACT 01 각성 이후 챕터를 골라 읽는다). ?explore=0 이면 예전처럼 처음부터 한 문서로 읽는다. 읽은 챕터·이어 읽을 위치는 이 기기에만 저장한다. ── */
  var EXPLORE = !PREVIEW && !!R.Explore && (!!WORLD || (!/[?&]explore=0(&|$)/.test(location.search) && (projectId() !== 'full' || MAPQ || /[?&]explore=1(&|$)/.test(location.search)))); // 주제 링크는 세계 탐험으로, 종합 기본은 15주제 순서
  // 오류 수집(ERROR_LOG_DESIGN.md): 지금 보던 챕터·세계·흐름·콘텐츠 버전만 알려 준다. 이름·입력값은 읽지 않는다.
  if (R.ErrLog) R.ErrLog.setContext(function () {
    var c = S.rep && S.rep.chapters && S.rep.chapters[S.idx];
    return { ch: c ? c.id : '', world: (S.wmap && S.wmap.idx && S.wmap.idx[S.idx]) || '', flow: PREVIEW ? 'preview' : EXPLORE ? 'explore' : 'classic', v: String((S.pack && S.pack.lib && S.pack.lib.version) || '').slice(0, 40) };
  });
  function xpSave() { if (!S.xp || !S.xpKey) return; S.xp.ended = S.ended; S.xp.last = S.cur ? S.idx : S.xp.last; R.Explore.save(S.xpKey, S.xp); }
  // 2026-12-04: 옛 운명 세계 지도는 쓰지 않는다. 주제 없이 들어오면(인생 흐름·심층 무빙툰·내 구매 내역 등) 관심 분야의 주제로, 없으면 종합풀이로 바로 연다.
  //    지도는 관리자 미리보기(?preview=1)·확인용(?map=)에서만 남긴다
  var NO_MAP = !PREVIEW && !MAPQ, INTEREST_WORLD = { money: 'w2', career: 'w7', love: 'w3', marriage: 'w3', relation: 'w3' };
  function toTimeline() { try { if (S.mv) S.mv.pause(); } catch (e) { } T('map_to_timeline', {}); location.href = '/report/#/timeline?z=themes'; }
  function exploreEntry() {
    if (NO_MAP && !WORLD) WORLD = INTEREST_WORLD[S.interest] || 'w1';
    ensureStrip();
    S.xpKey = (S.rep.meta && S.rep.meta.key) || 'default'; S.xp = R.Explore.load(S.xpKey); S.xpWorlds = R.Explore.mergeWorlds(null); S.topicSource = S.rep.chapters.slice(); S.rep.chapters = R.Explore.applyTopics(S.topicSource, S.xpWorlds); buildWmap();
    Object.keys(S.xp.ended).forEach(function (id) { S.ended[id] = 1; S.visited[id] = 1; });
    // 프롤로그(영상 또는 텍스트)가 끝나면 곧바로 세계 지도. 일간·일주 소개와 일주 영상은 지도에서 '천명의 서고'로 들어가 볼 수 있다.
    // 2026-12-03: 타임라인 주제 타일(?world=)·이어 읽기(resumeChapter)로 들어오면 목적지가 열릴 때까지 불러오는 화면을 둔다(세계 지도가 잠깐 비치지 않게).
    //    목적지를 못 찾거나 잠긴 장이라 구매 창만 뜨면 land() 가 세계 지도(또는 그 세계)로 돌아간다
    var direct = !PREVIEW && !!((WORLD && !S.deepWorld) || S.guideResume);
    var land = function (wid) { if (direct && $('#app').dataset.view === 'load') showHome(wid); };
    openDoc(0, { autoStart: false });
    if (direct) { view('load'); S.view = 'load'; var lt = $('#loadText'); if (lt) { lt.style.opacity = 1; lt.textContent = '고른 이야기를 펼치는 중이에요'; } } else showHome();
    // 관리자가 저장한 세계 정의(이름·색·연결 챕터·순서·활성화)가 있으면 기본값 위에 덮어 쓴다. 실패하면 기본 6개 세계 그대로.
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 4000);
    fetch('/api/worlds', { signal: ctl && ctl.signal }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      clearTimeout(tm); if (d && d.worlds && d.worlds.length) { if(S.view==='reader'){S.pendingWorlds=d.worlds;return;} S.xpWorlds = R.Explore.mergeWorlds(d.worlds); S.rep.chapters = R.Explore.applyTopics(S.topicSource, S.xpWorlds); buildWmap(); var home = S.view === 'home', currentWorld = S.xpWorld; S.readerWorld = null; if (R.FactOnce && R.FactOnce.setScope) R.FactOnce.setScope(''); openDoc(0, { autoStart: false }); if (home) showHome(currentWorld); else renderStrip(); }
    }).catch(function () { clearTimeout(tm); }).then(function () {
      // 허브 운명의 타임라인 주제 타일에서 넘어온 경우(?world=w2): 그 세계를 바로 연다(세계 지도의 카드를 누른 것과 같다). 한 번만.
      if (S.guideResume && !PREVIEW) {
        var resumeId = S.guideResume; S.guideResume = null;
        var resumeIndex = S.rep.chapters.findIndex(function (c) { return c.id === resumeId; });
        if (resumeIndex >= 0) { worldPrologue(S.wmap && S.wmap.idx[resumeIndex], function () { enterFromHome(resumeIndex); land(S.wmap && S.wmap.idx[resumeIndex]); }); return; }
      }
      if (!WORLD || PREVIEW || S.deepWorld) { land(); return; } S.deepWorld = 1;
      var g = R.Explore.worldsModel(S.rep.chapters, S.xpWorlds, S.ended, S.idx).filter(function (x) { return x.world.id === WORLD; })[0];
      if (g) worldPrologue(g.world.id, function (shown) { var go = function () { if (START && !R.TopicSlides) { var nx = g.items.filter(function (x) { return !(S.ended || {})[x.id]; })[0] || g.items[0]; if (nx && nx.index >= 0) { enterFromHome(nx.index); land(g.world.id); return; } } enterWorld(g.world.id); land(g.world.id); }; if (shown) { if (S.xp) { (S.xp.introSeen = S.xp.introSeen || {})[g.world.id] = 1; xpSave(); } go(); } else worldIntro(g, go); }); else { toast('찾을 수 없는 주제예요. 처음 화면으로 이동할게요.'); land(); } // 2026-12-07: 잘못된 ?world= 는 말없이 넘기지 않는다
    });
  }
  /* ── 챕터 탭 줄: 지금 읽는 챕터가 속한 세계의 챕터를 가로로 늘어놓는다. 읽는 중·세계 도구 화면 어디서든 바로 이동. ── */
  var TOOL_LABEL = { w1: '기둥·십성', w2: '재물 탐색', w7: '커리어 탐색', w3: '궁합 탐색', w4: '타임라인', w8: '건강·안전 점검', w5: '전생 무빙툰', w6: '행동 가이드' };
  var pinTo = function (i) { S.pin = { idx: i, until: Date.now() + 3000 }; }, pinned = function () { return S.pin && Date.now() < S.pin.until ? S.pin.idx : null; };
  function buildWmap() {
    if (!S.rep || !R.Explore) return; var list = (S.xpWorlds || R.Explore.mergeWorlds(null)).map(function (w) { return Object.assign({}, w, { enabled: true }); }), idx = [], by = {};
    S.rep.chapters.forEach(function (c, i) { var id = R.Explore.worldFor(c, list, 'life'); idx[i] = id; if (!c.mergedInto) (by[id] = by[id] || []).push(i); });
    S.wmap = { idx: idx, by: by, list: list}; chapterTags();
    // 주제 마지막 장 끝 후기 남기기(chapter-review.js): 장이 2개 이상인 주제의 마지막 장. 미리보기에서는 끈다
    if (R.ChapterReview && !PREVIEW) { var last = {}; Object.keys(by).forEach(function (w) { var ix = by[w]; if (ix.length < 2) return; var c = S.rep.chapters[ix[ix.length - 1]], wd = list.filter(function (x) { return x.id === w; })[0]; if (c) last[c.id] = { world: w, name: wd && wd.name || '' }; }); R.ChapterReview.setLast(last, S.sd); S.rep.chapters.forEach(function (c) { if (last[c.id] && c.aiEnabled === false && c.scenes && !c.scenes.some(function (x) { return x.sceneId === 'cr-review'; })) { var rv = R.ChapterReview.html(c, esc); if (rv) c.scenes.push({ sceneId: 'cr-review', sceneType: 'life', episode: true, html: '<section class="scene rv" data-sc="cr-review">' + rv + '</section>' }); } }); }   // 풀이 본문 없이 화면을 직접 그리는 장(인연운 마지막 '그 사람과 나의 궁합')은 장면으로 붙인다
  }
  // 챕터가 속한 세계(세계 지도 흐름에서만). 없으면 null → 예전 막(ACT) 표기를 쓴다.
  // 표시용 번호: 세계 지도 흐름이면 세계 안에서의 순번과 그 세계의 챕터 수, 아니면 문서 번호와 전체 수.
  function numOf(ci) {
    var c = S.rep.chapters[ci], w = worldOf(ci), arr = w && S.wmap.by && S.wmap.by[w.id];
    return arr && arr.indexOf(ci) >= 0 ? { n: arr.indexOf(ci) + 1, tot: arr.length } : { n: c.no, tot: S.rep.chapters.length };
  }
  function worldOf(ci) {
    if (!EXPLORE || !S.wmap || !S.wmap.idx) return null; var id = S.wmap.idx[ci];
    var w = (S.wmap.list || []).filter(function (x) { return x.id === id; })[0]; return w && w.name ? w : null;
  }
  // 챕터 첫 화면 머리글의 "ACT II · 10" → "🏯 황금의 성채 · 10". 문서는 지도보다 먼저 만들어질 수 있고 세계 이름이 서버에서 바뀔 수도 있어, 만든 뒤 글자만 맞춘다.
  function linkBasisReferences(root) {
    var target=(S.rep && S.rep.chapters || []).find(function(c){return c.readingSection===2 && !c.readingSupplementary;});if(!target || !root)return;
    root.querySelectorAll('p').forEach(function(p){var walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[],n;while((n=walker.nextNode()))if(n.nodeValue.includes('본래의 나') && !n.parentElement.closest('a,button'))nodes.push(n);nodes.forEach(function(n){var parts=n.nodeValue.split('본래의 나'),frag=document.createDocumentFragment();parts.forEach(function(t,i){if(i){var a=document.createElement('a');a.href='#ch-'+target.id;a.textContent='본래의 나';a.setAttribute('data-basis-reference','self');frag.appendChild(a);}frag.appendChild(document.createTextNode(t));});n.parentNode.replaceChild(frag,n);});});
  }
  function chapterTags() {
    if (!S.rep) return; var root = document.getElementById('chapter'); if (!root) return;
    S.rep.chapters.forEach(function (c, ci) {
      var els = root.querySelectorAll('[data-cno="' + c.id + '"]'); if (!els.length) return;
      var w = worldOf(ci), act = S.rep.acts.filter(function (a) { return a.id === c.act; })[0] || {}, lead = w ? (w.icon ? w.icon + ' ' : '') + w.name : (act.roman || '');
      for (var k = 0; k < els.length; k++) els[k].textContent = lead + ' · ' + String(numOf(ci).n).padStart(2, '0');
    });
  }
  function ensureStrip() {
    if (document.getElementById('wstrip')) return; var n = document.createElement('nav'); n.id = 'wstrip'; n.setAttribute('aria-label', '챕터 이동'); n.hidden = true; document.body.appendChild(n);
    var steps = document.createElement('nav'); steps.id = 'wsteps'; steps.setAttribute('aria-label', '이전 다음 챕터'); steps.hidden = true; document.body.appendChild(steps);
    // 2026-12-07 모바일: 위에 붙은 머리(바·탭 줄·이전/다음)가 150px 넘게 화면을 가려서, 아래로 읽을 때는 이전/다음 줄을 접고 위로 올리면 다시 보인다. 키보드로 들어오면 늘 보인다.
    (function () { var lastY = window.scrollY || 0, mq = window.matchMedia ? window.matchMedia('(max-width:560px)') : null; window.addEventListener('scroll', function () { var y = window.scrollY || 0, d = y - lastY; if (Math.abs(d) < 8) return; lastY = y; var hd = [steps, n, document.getElementById('bar')], ae = document.activeElement, inHd = !!(ae && ae.matches && ae.matches(':focus-visible')) && hd.some(function (el) { return el && el.contains(ae); }); var tuck = !!(mq && mq.matches) && d > 0 && y > 120 && !inHd; steps.classList.toggle('ws-tuck', tuck); document.body.classList.toggle('hd-tuck', tuck); }, { passive: true }); [steps, n, document.getElementById('bar')].forEach(function (el) { if (el) el.addEventListener('focusin', function () { steps.classList.remove('ws-tuck'); document.body.classList.remove('hd-tuck'); }); }); })();
    steps.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'); if (!b || b.disabled) return;
      var i = +b.dataset.step; pinTo(i); gotoChapter(i, false, !!(S.mv && S.mv.state() === 'PLAYING')); renderStrip();
    });
    n.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ws]'); if (!b) return; var k = b.dataset.ws, vw = $('#app').dataset.view, wid = S.wmap && (vw === 'reader' ? S.wmap.idx[pinned() != null ? pinned() : S.idx] : S.xpWorld);
      if (k === 'mv') { openMv(wid); } else if (k === 'resume') { resumeReader(); } else if (k === 'map') { if (S.mv) S.mv.pause(); showHome(); } else if (k === 'tool') { if (S.mv) S.mv.pause(); showHome(wid); }
      else if (k === 'go') { var i = +b.dataset.i; var lc = S.rep && S.rep.chapters[i]; if (R.Paywall && !PREVIEW && lc && R.Paywall.lockOf(lc)) { R.Paywall.show(lc, { worldName: paywallWorldName(i), who: S.name }); return; } if (vw === 'reader') { pinTo(i); renderStrip(); gotoChapter(i, false, !!(S.mv && S.mv.state() === 'PLAYING')); T('strip_go', { index: i }); } else enterFromHome(i); }
    });
  }
  // 읽기 화면 상단 바: 세계 지도로 들어온 흐름에서는 막(ACT II · 財·業·緣)이 아니라 지금 있는 세계 이름을 보여 준다.
  // 막 이름은 옛 20챕터 문서의 분류라 세계 이름과 겹쳐 보였다. 세계 지도가 없는 흐름(?explore=0·미리보기)은 예전 표기 그대로.
  function barLabel(ci) {
    var rep = S.rep, c = rep && rep.chapters[ci]; if (!c) return;
    var act = rep.acts.filter(function (a) { return a.id === c.act; })[0] || {}, w = worldOf(ci);
    if (w) { $('#barAct').textContent = (w.icon ? w.icon + ' ' : '') + w.name; $('#barTitle').textContent = c.title; }
    else { $('#barAct').textContent = act.roman || ''; $('#barTitle').textContent = act.title ? act.title + ' · ' + c.title : c.title; }
    var nm = numOf(ci); $('#barNo').textContent = String(nm.n).padStart(2, '0'); $('#barTot').textContent = nm.tot;
  }
  function renderStrip() {
    var n = document.getElementById('wstrip'); if (!n || !S.wmap || !S.rep) return; var vw = $('#app').dataset.view, cur = pinned() != null ? pinned() : S.idx, wid = vw === 'reader' ? S.wmap.idx[cur] : (vw === 'home' ? S.xpWorld : null);
    if (!wid || (vw === 'home' && R.TopicSlides)) { n.hidden = true; document.documentElement.style.removeProperty('--bar-h'); return; }
    var w = (S.wmap.list || []).filter(function (x) { return x.id === wid; })[0] || {}, idxs = S.wmap.by[wid] || [], h = '';
    h += '<button type="button" class="ws-m" data-ws="map">주제 목록</button><button type="button" class="ws-t' + (vw === 'home' ? ' on' : '') + '" data-ws="tool">' + (R.TopicSlides ? '넘겨 보기' : esc(w.icon || '') + ' ' + esc(TOOL_LABEL[wid] || '살펴보기')) + '</button>';
    if (mvState(wid)) h += '<button type="button" class="ws-m" data-ws="mv">내 사주 뮤직비디오</button>';   // 옛 '내 사주 웹소설 감상하기'(창작 단편) 자리
    if (vw === 'home' && S.cur && S.readerWorld === wid) h += '<button type="button" class="ws-m" data-ws="resume">읽던 곳으로 돌아가기</button>';
    idxs.forEach(function (i) { var c = S.rep.chapters[i]; h += '<button type="button" class="ws-c' + (vw === 'reader' && i === cur ? ' on' : '') + (S.ended[c.id] ? ' dn' : '') + '" data-ws="go" data-i="' + i + '">' + esc(c.title) + '</button>'; });
    n.innerHTML = h; n.className = vw === 'reader' ? 'ws-r' : 'ws-h'; n.style.setProperty('--wa', w.accent || '#D5B97F'); n.hidden = false;
    if (vw === 'reader') barLabel(cur); // 서버에서 세계 이름이 바뀌어 지도를 다시 만든 경우에도 상단 바가 따라가게 한다
    var steps = document.getElementById('wsteps'), pos = idxs.indexOf(cur);
    if (steps) {
      steps.hidden = vw !== 'reader';
      steps.innerHTML = '<button type="button" data-step="' + (pos > 0 ? idxs[pos - 1] : cur) + '"' + (pos > 0 ? ' title="' + esc(S.rep.chapters[idxs[pos - 1]].title) + '"' : ' disabled') + '>‹ 이전 챕터</button><span>' + (pos + 1) + ' / ' + idxs.length + '</span><button type="button" data-step="' + (pos >= 0 && pos < idxs.length - 1 ? idxs[pos + 1] : cur) + '"' + (pos >= 0 && pos < idxs.length - 1 ? ' title="' + esc(S.rep.chapters[idxs[pos + 1]].title) + '"' : ' disabled') + '>다음 챕터 ›</button>';
    }
    document.documentElement.style.setProperty('--bar-h', vw === 'reader' ? '154px' : '62px');
    var on = n.querySelector('.on'); if (on) n.scrollLeft = Math.max(0, on.offsetLeft - 90);
  }
  /* 세계 무빙툰: 세계의 챕터들이 화면에 그려진 내용에서 앞부분 핵심 컷을 뽑아 한 편으로 감상한다(문장은 원문 그대로). */
  function panelPool(){return (S.media||[]).concat(R.ReadingMedia?R.ReadingMedia.fromAssets(S.assets,S.assetVideos,S.sd).concat(R.ReadingMedia.fromAwakening(S.awk,S.sd)):[]);}
  function worldToonModel(w) {
    return R.ShortStory ? R.ShortStory.build(w,S.sd,null,{name:S.name,media:panelPool()}) : null;
  }
  function worldToonCard(w) {
    var story=worldToonModel(w);return story?'<div class="cs-card"><div><p class="cs-ct">내 이름으로 읽는 창작 단편</p><h4>'+esc(story.title)+'</h4><p class="cs-sum">'+story.frames.length+'개 장면 · 사주 유형에 맞춰 고른 완성된 이야기입니다.</p><button type="button" class="chipbtn" data-wtoon="'+esc(w.id)+'">단편 읽기</button></div></div>':'';
  }
  /* 내 사주 뮤직비디오(2026-11-18, music-video.js): 창작 단편 자리를 대신한다. 유료 주제(w1 종합·w2 재물·w3 연애·w7 커리어)에서만, 스위치 musicVideo 켜졌을 때만 */
  function mvState(wid) {
    var MV = R.MusicVideo, topic = MV && MV.topicOfWorld(wid); if (!topic || !S.mvOn || !S.sd) return null;
    if (PREVIEW) return { topic: topic, locked: false };
    var info = R.Paywall && R.Paywall.info && R.Paywall.info(), w = info && info.worlds && info.worlds[wid];
    if (!w || !w.paid) return null;
    return { topic: topic, locked: !w.owned };
  }
  function mvCard(wid) { var st = mvState(wid); return st ? R.MusicVideo.cardHtml({ topic: st.topic, sd: S.sd, locked: st.locked, esc: esc }) : ''; }
  function openMv(wid) {
    var st = mvState(wid); if (!st) return; if (S.mv) S.mv.pause();
    var lockShow = function () { var idxs = (S.wmap && S.wmap.by[wid]) || [], i = idxs.filter(function (k) { return R.Paywall.lockOf(S.rep.chapters[k]); })[0]; if (i != null) R.Paywall.show(S.rep.chapters[i], { worldName: paywallWorldName(i), who: S.name }); else toast('이 주제를 구매하면 뮤직비디오를 볼 수 있어요.'); };
    if (st.locked) { lockShow(); return; }
    R.MusicVideo.open({ sd: S.sd, topic: st.topic, headers: function () { return R.Paywall && R.Paywall.headers ? R.Paywall.headers() : {}; }, onLocked: lockShow, track: T });
  }
  if (R.MusicVideo) R.MusicVideo.ready().then(function (on) { S.mvOn = !!on; if (on && S.view === 'home' && S.rep && S.xp) showHome(S.xpWorld || undefined); });
  $('#v-home').addEventListener('click', function (e) {
    var m = e.target.closest('[data-mvopen]'); if (m) { openMv(S.xpWorld); return; }
  });
  async function openWorldToon(wid) {
    var w = ((S.wmap && S.wmap.list) || []).filter(function (x) { return x.id === wid; })[0]; if (!w || !R.Samsara) return;
    if(S.toonLoading)return;S.toonLoading=true;
    try{
      // Complete stories are already local; opening them never fetches readings or AI.
    S.toonVisits=S.toonVisits||{};S.toonVisits[wid]=(S.toonVisits[wid]||Date.now())+1;
    var model = null; try { model = worldToonModel(w); } catch (err) { model = null; } if (!model) { toast('웹소설을 준비하지 못했습니다. 잠시 후 다시 시도해 주세요.'); return; }
    if (S.mv) S.mv.pause();
    // The selected, reviewed plot is rendered locally with the reader name.
    T('world_toon_open', { world: wid, frames: model.frames.length });
    R.Samsara.open(model, S.assets || {}, S.assetVideos || {}, { reduce: reduce, saveData: saveData, rate: playbackRate(), onDone: function () { S.xp.seen['toon:' + wid] = 1; xpSave(); T('world_toon_done', { world: wid }); showHome(wid); } });
    }catch(e){toast('문안을 불러오지 못했습니다. 잠시 후 다시 열어주세요.');}finally{S.toonLoading=false;}
  }
  function enterWorld(wid) {
    var idxs = (S.wmap && S.wmap.by[wid]) || []; if (!idxs.length) { showHome(wid); return; }
    if (S.guideResume) {
      var resume = idxs.filter(function (i) { return S.rep.chapters[i].id === S.guideResume; })[0]; S.guideResume = null;
      if (resume != null) { enterFromHome(resume); return; }
    }
    showHome(wid);
  }
  /* 세계 첫 입장 연출: 3.5초 안팎의 짧은 전환(영상·이미지가 없으면 색과 이름만). 탭하면 바로 건너뛰고, 두 번째 입장부터는 보이지 않는다. */
  function worldIntro(g, done) {
    // 2026-12-07 사용자 "입장 연출 다시 켜 줘": 2026-10-19 글 읽기 화면 전환 때 넣은 건너뛰기(R.ReadingText 면 항상 생략)를 걷어 낸다.
    //   그때 건너뛰며 남긴 seen 표시 때문에 기존 손님도 못 보는 일이 없게, 본 기록은 새 칸 introSeen 에 둔다(주제마다 한 번)
    var w = g.world, seen = S.xp.introSeen = S.xp.introSeen || {}; S.xp.seen[w.id] = 1;
    if (seen[w.id] || reduce) { seen[w.id] = 1; xpSave(); done(); return; }
    seen[w.id] = 1; xpSave();
    var el = document.createElement('div'); el.className = 'xp-intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', w.name + ' 입장');
    var fem = selectedGuide() === 'female', iImg = (fem && w.introImageF) || w.introImage, iVid = (fem && w.introVideoF) || w.introVideo;
    el.style.cssText = '--wc:' + w.color + ';--wa:' + w.accent + (iImg || w.bgImage ? ';background-image:url(' + (iImg || w.bgImage) + ')' : '');
    el.innerHTML = (iVid && !saveData ? '<video src="' + esc(iVid) + '" autoplay muted playsinline preload="metadata"></video>' : '') + '<div class="xi-t"><p>' + esc(w.line) + '</p><h3>' + esc(w.icon || '') + ' ' + esc(w.name) + '</h3></div><span class="xi-s">탭하면 건너뜁니다</span>';
    var fin = false, go = function () { if (fin) return; fin = true; clearTimeout(t); el.classList.add('off'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300); done(); }, t = setTimeout(go, 3500);
    el.addEventListener('click', go); document.body.appendChild(el); T('world_intro', { world: w.id });
  }
  function showHome(worldId) {
    if (!worldId && NO_MAP) { toTimeline(); return; }   // 2026-12-04: 전체 지도 대신 운명의 타임라인 주제 목록
    if(S.pendingWorlds){var current=S.rep.chapters[S.idx];S.xpWorlds=R.Explore.mergeWorlds(S.pendingWorlds);S.pendingWorlds=null;S.rep.chapters=R.Explore.applyTopics(S.topicSource,S.xpWorlds);buildWmap();if(current){var nextIndex=S.rep.chapters.findIndex(function(c){return c.id===current.id;});if(nextIndex>=0)S.idx=nextIndex;}}
    var rep = S.rep, st = S.xp; if (!st) return;
    if ($('#app').dataset.view === 'reader') S.scroll.doc = window.scrollY; xpSave();
    var worlds = R.Explore.worldsModel(rep.chapters, S.xpWorlds || R.Explore.mergeWorlds(null), S.ended, S.cur ? S.idx : st.last), cur = null;
    if (worldId) cur = worlds.filter(function (g) { return g.world.id === worldId; })[0] || null;
    S.xpWorld = cur ? cur.world.id : null;
    var widget = cur && cur.world.id === 'w4' ? worldTimelineHtml() : cur && cur.world.id === 'w1' ? worldLibraryHtml()+'<details class="xp-time-details"><summary>대운·세운·월운 타임라인</summary>'+worldTimelineHtml()+'</details>' : cur && cur.world.id === 'w7' ? worldCastleHtml() : cur && cur.world.id === 'w3' ? worldGardenHtml() : cur && cur.world.id === 'w6' ? worldSanctuaryHtml() : cur && cur.world.id === 'w5' ? worldSamsaraHtml() : '';
    if(R.ReadingText && cur && ['w1','w3','w4','w7'].indexOf(cur.world.id)>=0 && widget)widget='<details class="text-world-basis"><summary>계산값과 명리 근거 살펴보기</summary>'+widget+'</details>';
    if (cur) widget = mvCard(cur.world.id) + widget;   // 창작 단편 카드는 뺐다(2026-11-18) — 그 자리에 내 사주 뮤직비디오
    var m = { mode: cur ? 'world' : 'map', widget: widget, name: S.name, progress: R.Explore.progress(rep.chapters, S.ended), resume: R.Explore.resumeIndex(rep.chapters, { ended: S.ended, last: S.cur ? S.idx : st.last }), auto: st.auto, rate: playbackRate(),
      worlds: worlds, current: cur, ended: S.ended, last: S.cur ? S.idx : st.last };
    var deck = !!(cur && R.TopicSlides), keep = deck ? R.TopicSlides.currentId() : null, page = R.Explore.html(m, esc);
    // 주제 화면은 넘겨 보기가 먼저, 뮤직비디오·계산 근거·안내는 그 아래
    if (deck) page = '<div id="ts-home"></div><div class="xp xp-wv ts-extra">' + widget + (cur.world.notice ? '<p class="xp-note" role="note">' + esc(cur.world.notice) + '</p>' : '') + '</div>';
    else if (R.TopicSlides) R.TopicSlides.close();
    $('#v-home').innerHTML = R.ReadingText?R.ReadingText.stripVisuals(page):page; view('home'); S.view = 'home'; renderStrip(); if (deck) { mountSlides(cur.world.id, keep); if (!keep) window.scrollTo(0, 0); } T('explore_home_viewed', { done: m.progress.done, world: S.xpWorld || '' });
  }
  /* 윤회의 문 인터랙션: 개인화된 전생 서사를 컷 단위 무빙툰으로 감상(R.Samsara). 이미 만들어진 전생 챕터의 문장을 그대로 쓰고, 에셋이 없으면 색 바탕으로 대신한다. */
  function worldSamsaraHtml() {
    if(!R.Samsara||!S.rep)return '';
    try{return '';/* 전생 창작 단편(윤회의 문) 카드는 뺐다(2026-11-18) */}catch(e){return '';}
  }
  $('#v-home').addEventListener('click', function (e) {
    if (e.target.closest('[data-smopen]')) openWorldToon('w5');
  });
  /* 개운의 성역 인터랙션: 개운법 · 명소 · 실천 계획 · 종합 리포트(R.Sanctuary). 체크리스트는 기기에만 저장한다. */
  function sanctuaryModel() { return R.Sanctuary.model(S.rep, S.sd); }
  function worldSanctuaryHtml() {
    if (!R.Sanctuary || !S.rep || !S.sd) return '';
    try {
      var N0 = S.sn = S.sn || { tab: 'remedy', type: '' }, rep = S.rep, done = rep.chapters.filter(function (c) { return !c.mergedInto && S.ended[c.id]; }).length;
      return R.Sanctuary.html(sanctuaryModel(), N0, { checks: (S.xp && S.xp.checks) || {}, readDone: done, readTotal: rep.chapters.filter(function (c) { return !c.mergedInto; }).length, unlocked: !!S.pdfUnlocked }, esc);
    } catch (e) { return ''; }
  }
  $('#v-home').addEventListener('click', function (e) {
    var b = e.target.closest('[data-snt],[data-snk],[data-snshare]'); if (!b) return; var N0 = S.sn = S.sn || { tab: 'remedy', type: '' };
    if (b.dataset.snshare != null) { var C = R.ShareCard; if (C && C.create) { T('share_clicked', { from: 'sanctuary' }); C.create(S.repPdf || S.rep, S.sd, S.awk).then(function () { T('share_card_created', {}); }).catch(function (err) { toast(err.message || '카드를 만들지 못했습니다.'); }); } else toast('공유 카드는 곧 제공됩니다.'); return; }
    if (b.dataset.snt) N0.tab = b.dataset.snt; else N0.type = b.dataset.snk;
    var y = window.scrollY; showHome('w6'); window.scrollTo(0, y); T('sanctuary_select', { tab: N0.tab });
  });
  $('#v-home').addEventListener('change', function (e) {
    var i = e.target.getAttribute && e.target.getAttribute('data-snc'); if (i == null || !S.xp) return;
    var text = ((S.rep.plan && S.rep.plan.checklist) || [])[+i]; if (!text) return;
    S.xp.checks = S.xp.checks || {}; if (e.target.checked) S.xp.checks[text] = 1; else delete S.xp.checks[text]; xpSave();
    var y = window.scrollY; showHome('w6'); window.scrollTo(0, y); T('plan_checked', { done: Object.keys(S.xp.checks).length });
  });
  /* 인연의 정원 인터랙션: 궁합 일주 탐색 · 사랑의 흐름(R.Garden). 상대 일주 입력은 기기 밖으로 나가지 않는다. */
  function worldGardenHtml() {
    if (!R.Garden || !window.Manse || !S.ch) return '';
    try { var G0 = S.gd = S.gd || { tab: 'pair', type: '', sort: 'score', pick: null, ps: null, pb: null, year: null, topic: '', partner: 'opposite' };
      return R.Garden.html(R.Garden.model(window.Manse, S.ch, S.sd, Date.now(), G0.partner), G0, esc); } catch (e) { return ''; }
  }
  $('#v-home').addEventListener('click', function (e) {
    var b = e.target.closest('[data-gdt],[data-gdp],[data-gdy],[data-gds],[data-gdk],[data-gdps],[data-gdpb],[data-gdy2],[data-gdo]'); if (!b) return;
    var G0 = S.gd = S.gd || { tab: 'pair', type: '', sort: 'score', pick: null, ps: null, pb: null, year: null, topic: '', partner: 'opposite' }, d = b.dataset;
    if (d.gdt != null) G0.tab = d.gdt; else if (d.gdp != null) G0.partner = d.gdp; else if (d.gdy != null) G0.type = d.gdy; else if (d.gds != null) G0.sort = d.gds;
    else if (d.gdk != null) { G0.pick = +d.gdk; G0.ps = null; G0.pb = null; } else if (d.gdps != null) { G0.ps = G0.ps === +d.gdps ? null : +d.gdps; G0.pick = null; } else if (d.gdpb != null) { G0.pb = G0.pb === +d.gdpb ? null : +d.gdpb; G0.pick = null; }
    else if (d.gdy2 != null) G0.year = +d.gdy2; else if (d.gdo != null) G0.topic = d.gdo;
    var y = window.scrollY; showHome('w3'); window.scrollTo(0, y); T('garden_select', { tab: G0.tab });
  });
  /* 황금의 성채 인터랙션: 직업 분야 비교 · 사업·독립 성향 · 10년 재물 지수(R.Castle). 선택 상태만 기기 메모리에 둔다. */
  function worldCastleHtml() {
    if (!R.Castle || !window.Manse || !S.ch) return '';
    try { var C0 = S.cs = S.cs || { tab: 'job', jobs: [], year: null }; return R.Castle.html(R.Castle.model(window.Manse, S.ch, Date.now()), C0, esc); } catch (e) { return ''; }
  }
  $('#v-home').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cst],[data-csj],[data-csy]'); if (!b) return; var C0 = S.cs = S.cs || { tab: 'job', jobs: [], year: null };
    if (b.dataset.cst) C0.tab = b.dataset.cst;
    else if (b.dataset.csy) C0.year = +b.dataset.csy;
    else {
      var k = b.dataset.csj; if (b.dataset.csgo) C0.tab = b.dataset.csgo;
      if (!C0.jobs.length) { try { var mm = R.Castle.model(window.Manse, S.ch, Date.now()); C0.jobs = [mm.jobs[0].key, mm.jobs[1].key]; } catch (err) { C0.jobs = []; } }
      var at = C0.jobs.indexOf(k); if (at >= 0) { if (C0.jobs.length > 1) C0.jobs.splice(at, 1); } else { C0.jobs.push(k); if (C0.jobs.length > 2) C0.jobs.shift(); }
    }
    var y = window.scrollY; showHome('w7'); window.scrollTo(0, y); T('castle_select', { tab: C0.tab });
  });
  /* 천명의 서고 인터랙션: 사주 네 기둥·십성군을 눌러 해석을 확인(R.Library). 선택 상태만 기기 메모리에 둔다. */
  function worldLibraryHtml() {
    if (!R.Library || !window.Manse || !S.ch) return '';
    try { var L0 = S.lb = S.lb || { p: null, g: null }; return R.Library.html(R.Library.model(window.Manse, S.ch, S.sd), L0, esc); } catch (e) { return ''; }
  }
  $('#v-home').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lbp],[data-lbg]'); if (!b) return; var L0 = S.lb = S.lb || { p: null, g: null };
    if (b.dataset.lbp) L0.p = L0.p === b.dataset.lbp ? null : b.dataset.lbp; else L0.g = L0.g === b.dataset.lbg ? null : b.dataset.lbg;
    var y = window.scrollY; showHome('w1'); window.scrollTo(0, y); T('library_select', { kind: b.dataset.lbp ? 'pillar' : 'group' });
  });
  /* 시간의 회랑 인터랙션: 대운 → 연도 → 월. 모두 엔진 계산값(R.Timeline)이며 선택 상태만 기기 메모리에 둔다. */
  function worldTimelineHtml() {
    if (!R.Timeline || !window.Manse || !S.ch) return '';
    try {
      var T0 = S.tl = S.tl || { d: null, y: null, m: null }, now = Date.now(), M = window.Manse;
      var st = { daeun: R.Timeline.daeun(M, S.ch, now), years: null, months: null, d: T0.d, y: T0.y, m: T0.m };
      if (st.d == null) { var cur = st.daeun.filter(function (x) { return x.isCurrent && !x.pre; })[0]; if (cur) st.d = T0.d = cur.idx; }
      var dd = st.d != null ? st.daeun.filter(function (x) { return x.idx === st.d; })[0] : null;
      if (dd) st.years = R.Timeline.years(M, S.ch, dd.startYear, now);
      if (st.y != null && st.years && st.years.some(function (y) { return y.year === st.y; })) st.months = R.Timeline.months(M, S.ch, st.y, now); else { st.y = T0.y = null; st.m = T0.m = null; }
      return R.Timeline.html(st, esc);
    } catch (e) { return ''; }
  }
  /* 근거 확인 팝업: 현재 선택한 대운/세운/월운의 계산 근거를 원국·대운·세운·월운으로 나눠 보여 준다 */
  function openEvidence(level) {
    var T0 = S.tl || {}, M = window.Manse, now = Date.now(), item = null;
    try {
      var ds = R.Timeline.daeun(M, S.ch, now), d = ds.filter(function (x) { return x.idx === T0.d; })[0];
      if (level === 'daeun') item = d; else if (d) { var ys = R.Timeline.years(M, S.ch, d.startYear, now), y = ys.filter(function (x) { return x.year === T0.y; })[0]; if (level === 'seun') item = y; else if (y) item = R.Timeline.months(M, S.ch, y.year, now).filter(function (x) { return x.month === T0.m; })[0]; }
    } catch (err) { item = null; }
    if (!item) return; var dlg = document.getElementById('evDlg');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'evDlg'; dlg.className = 'ev-dlg'; dlg.setAttribute('aria-label', '근거 확인'); dlg.innerHTML = '<div class="ev-bar"><b>근거 확인</b><button type="button" class="chipbtn" data-evx>닫기</button></div><div class="ev-body"></div>';
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-evx]')) dlg.close(); }); document.body.appendChild(dlg); }
    dlg.querySelector('.ev-body').innerHTML = R.Timeline.evidenceHtml(R.Timeline.evidence(M, S.ch, item)); dlg.showModal(); T('evidence_opened', { level: level });
  }
  $('#v-home').addEventListener('click', function (e) {
    var ev = e.target.closest('[data-tle]'); if (ev) { openEvidence(ev.dataset.tle); return; }
    var b = e.target.closest('[data-tld],[data-tly],[data-tlm]'); if (!b) return; var T0 = S.tl = S.tl || { d: null, y: null, m: null };
    if (b.dataset.tld != null) { T0.d = +b.dataset.tld; T0.y = null; T0.m = null; } else if (b.dataset.tly != null) { T0.y = +b.dataset.tly; T0.m = null; } else { T0.m = +b.dataset.tlm; }
    var y = window.scrollY; showHome('w1'); window.scrollTo(0, y); T('timeline_select', { level: b.dataset.tld != null ? 'daeun' : b.dataset.tly != null ? 'year' : 'month' });
  });
  function paywallWorldName(ci) { var wid = S.wmap && S.wmap.idx[ci], w = (S.xpWorlds || []).filter(function (x) { return x.id === wid; })[0]; return w ? w.name : ''; }
  // 주제 첫 화면 = 전체 주제 넘겨 보기(topic-slides.js, 2026-12-23): 주제 순서대로 모든 장을 옆으로 넘겨 본다
  function mountSlides(wid, keep) {
    return R.TopicSlides.mount({ host: $('#ts-home'), chapters: S.rep.chapters, sd: S.sd, worlds: (S.wmap.list || []).filter(function (w) { return w.name; }), by: S.wmap.by, name: S.name, world: wid, keep: keep,
      start: S.cur && S.readerWorld === wid ? S.idx : null,
      onRead: function (i) { enterFromHome(i); },
      onBuy: function (i) { R.Paywall.show(S.rep.chapters[i], { worldName: paywallWorldName(i), who: S.name }); } });
  }
  function enterFromHome(idx, navigation) {
    var lockC = S.rep && S.rep.chapters[idx]; if (R.Paywall && !PREVIEW && lockC && R.Paywall.lockOf(lockC)) { R.Paywall.show(lockC, { worldName: paywallWorldName(idx), who: S.name }); return; }
    if (R.TopicSlides) R.TopicSlides.close();
    var targetWorld=S.wmap&&S.wmap.idx[idx];if(R.SealReader&&targetWorld&&!(navigation&&navigation.history===false)){var targetUrl=new URL(location.href);if(targetUrl.searchParams.get('world')!==targetWorld){targetUrl.searchParams.set('world',targetWorld);targetUrl.hash='';history.pushState({sealWorld:targetWorld},'',targetUrl.href);}}

    if(R.FullReading&&R.FullReading.cancelMany)R.FullReading.cancelMany();
    if(R.FullReading && S.rep.chapters[idx])R.FullReading.prioritize(S.rep.chapters[idx].id);
    S.readerWorld = (S.wmap && S.wmap.idx[idx]) || null; if (R.FactOnce && R.FactOnce.setScope) R.FactOnce.setScope(S.readerWorld);
    S.view = 'reader'; view('reader'); pinTo(idx); renderStrip(); openDoc(idx, { autoStart: S.xp ? S.xp.auto : true }); renderStrip(); T('explore_chapter_picked', { index: idx });
  }
  $('#v-home').addEventListener('click', function (e) {
    var b = e.target.closest('[data-xgo]'); if (b) { enterFromHome(+b.dataset.xgo); return; }
    if (e.target.closest('[data-xmap]')) { showHome(); return; }
    var w = e.target.closest('[data-xw]'); if (w) {
      var g = R.Explore.worldsModel(S.rep.chapters, S.xpWorlds || R.Explore.mergeWorlds(null), S.ended, S.idx).filter(function (x) { return x.world.id === w.dataset.xw; })[0];
      if (g) worldIntro(g, function () { enterWorld(g.world.id); });
    }
  });
  $('#v-home').addEventListener('change', function (e) { if (e.target.id === 'xAuto' && S.xp) { S.xp.auto = e.target.checked; xpSave(); } });
  var loveCompatP=null;
  function loveCompatScript(){if(R.LoveCompat)return Promise.resolve();return loveCompatP||(loveCompatP=new Promise(function(ok){var s=document.createElement('script');var add=function(){s.src='love-compat.js?v=20261224-flow2';s.onload=ok;s.onerror=ok;setTimeout(ok,4000);document.head.appendChild(s);};if(window.MantraCompatVerdict)add();else{var c=document.createElement('script');c.src='/compat-verdict.js?v=20261224-year';c.onload=add;c.onerror=add;document.head.appendChild(c);}/* 2026-12-16 궁합 결과 '관계 흐름·시기별 카드'(compat-verdict.js)를 먼저 */}));}
  async function beginReader() {
    if(!PREVIEW && R.Editorial && !S.editorialLoaded){
      S.editorialLoaded=true;
      // 게시 목차가 늦으면(운영 1~30초) 예전에는 3.5초 뒤 기본 목차(옛 107장 구성)로 그려 새로 고칠 때마다 버전이 바뀌었다.
      // 이제 처음 방문은 15초, 저장된 목차가 있으면 6초까지 기다리고, 그래도 늦으면 이 기기에 저장된 마지막 게시 목차를 쓴다(report/last-good.js).
      try{var editorialLoaded=await editorialCatalogP();S.editorialCatalog=editorialLoaded.data||undefined;S.editorialSource=editorialLoaded.source;if(!S.editorialCatalog)elog('caught','editorial.unavailable');}catch(e){}
    }
    if (!PREVIEW && !EXPLORE && R.ReadingFlow && projectId() === "full") {
      S.rep = R.ReadingFlow.build(S.rep, S.sd, { M: window.Manse, ch: S.ch });
      S.repPdf = S.rep; // 같은 공통 풀이 객체를 사용해 AI 수정도 PDF에 반영한다.
    }
    addCharIntro();
    if(!PREVIEW && R.Editorial){try{S.rep=R.Editorial.prepare(S.rep,S.editorialCatalog,S.sd);if(S.rep.chapters.some(function(c){return /^timeline_/.test(c.editorialContractId || '');})&&!/[?&]explore=0(&|$)/.test(location.search))EXPLORE=true;}catch(e){elog('caught','editorial.prepare');}S.rep.realityContext=R.Editorial.cleanContext(S.realityContext);S.repPdf=S.rep;}
    if(!PREVIEW && R.RealityContext)R.RealityContext.mount(S.realityContext,function(context){
      var c=S.rep && S.rep.chapters[S.idx];sessionStorage.setItem('mt_v2_input',JSON.stringify({inp:S.ch.input,name:S.name,interest:S.interest || '',guide:S.guide,resumeChapter:c && c.id,realityContext:context}));location.reload();
    });
    // 2026-11-28 전성기 순위에 주특기 칼날 반영 — 주특기 모듈(스위치 weaponChapters)을 먼저 기다린다(아래 줄과 같은 준비, 두 번째는 바로 끝남)
    if(!PREVIEW&&R.WeaponChapters){try{await R.WeaponChapters.readyWithin(2500);}catch(e){elog('caught','weapon.chapters');}}
    if(!PREVIEW&&R.PeakReading)S.rep=R.PeakReading.add(S.rep,S.sd,S.name,{M:window.Manse,ch:S.ch,now:Date.now()});
    // 오행 흐름·격국 상세 풀이 장(flow-chapters.js, 스위치 flowChapters): 종합풀이 기질 장 뒤 2장, 재물·커리어·인연 첫 장 뒤 1장씩
    if(!PREVIEW&&R.FlowChapters){try{if(await R.FlowChapters.readyWithin(2500))S.rep=R.FlowChapters.add(S.rep,S.sd,S.name,window.Manse,S.ch);}catch(e){elog('caught','flow.chapters');}}
    // 건강·사고수 상세 장 6개(health-chapters.js, 스위치 healthChapters): 종합풀이 '건강 및 사고수' 장 바로 뒤
    if(!PREVIEW&&R.HealthChapters){try{if(await R.HealthChapters.readyWithin(2500))S.rep=R.HealthChapters.add(S.rep,S.sd,S.name,window.Manse,S.ch);}catch(e){elog('caught','health.chapters');}}
    // 특기·적성 장 3개(aptitude-chapters.js, 스위치 aptChapters): 종합풀이 '타고난 강점과 맞는 일' 뒤 1장, 커리어 '내 재능의 값' 뒤 1장·'앞으로 10년 일의 흐름 그래프' 뒤 1장
    // 주특기 블록(weapon-chapters.js, 스위치 weaponChapters): 장을 새로 끼우지 않고 기존 장 끝에 블록만 붙인다 — 첫 풀이가 그려지기 전에 스위치·장별 설정을 받아 둔다
    if(!PREVIEW&&R.WeaponChapters){try{await R.WeaponChapters.readyWithin(2500);}catch(e){elog('caught','weapon.chapters');}}
    // 그림으로 보는 나(scene-blocks.js, 스위치 mulsangScene·houseScene): 첫 풀이가 그려지기 전에 스위치를 받고 켜진 그림 모듈만 싣는다
    if(!PREVIEW&&R.SceneBlocks){try{await R.SceneBlocks.readyWithin(2500);}catch(e){elog('caught','scene.blocks');}}
    if(!PREVIEW&&R.AptChapters){try{if(await R.AptChapters.readyWithin(2500))S.rep=R.AptChapters.add(S.rep,S.sd,S.name,window.Manse,S.ch);}catch(e){elog('caught','apt.chapters');}}
    // 주제별 장소·시기 장(place-chapters.js, 스위치 placeChapters): 종합(개운 뒤)·인연·커리어·재물 끝에 2장씩 — 궁합 장보다 먼저 끼워 궁합이 인연운 맨 끝에 남게
    if(!PREVIEW&&R.PlaceChapters){try{if(await R.PlaceChapters.readyWithin(4000))S.rep=R.PlaceChapters.add(S.rep,S.sd,S.name,window.Manse,S.ch);}catch(e){elog('caught','place.chapters');}}
    // 인연운 심화 마지막 장 '그 사람과 나의 궁합'(love-compat.js, /api/love-compat): 보유 기간 동안 기본 3회 + 이용권(10회) 궁합. 스크립트는 여기서만 불러 index.html 은 그대로 둔다
    if(!PREVIEW){try{await loveCompatScript();if(R.LoveCompat)S.rep=R.LoveCompat.add(S.rep,S.sd,S.name,window.Manse,S.ch);}catch(e){elog('caught','love.compat');}}
    // 장 합치기(chapter-merge.js, 스위치 chapterMerge): 겹치는 장을 대표 장 하나로 묶어 보여 준다(본문은 장마다 그대로 불러옴)
    if(!PREVIEW&&R.ChapterMerge){try{if(await R.ChapterMerge.readyWithin(2500))S.rep=R.ChapterMerge.apply(S.rep);}catch(e){elog('caught','chapter.merge');}}
    // 쌍둥이 참고 문단(twin-notes.js): 입력에서 몇째인지 고른 사람만, 장은 늘리지 않는다
    if(!PREVIEW&&R.TwinNotes){try{S.rep=R.TwinNotes.add(S.rep,window.Manse,S.ch);}catch(e){elog('caught','twin.notes');}}
    if (!PREVIEW) S.rep.readingPrefetch = true;
    // 서사 엔진(life-narrative.js) 스위치·게시 규칙이 본문보다 늦게 도착하면, 이미 그려진 시범 장만 다시 그린다
    if(!PREVIEW&&R.LifeNarrative&&window.addEventListener)window.addEventListener('mantra:life-narrative',function(){(S.rep&&S.rep.chapters||[]).forEach(function(c,ci){var id=c.editorialContractId||c.id,article=document.getElementById('ch-'+c.id);if(!R.LifeNarrative.CHAPTERS[id]||!article||!c.readingCore||!c.readingFeature||!R.ReadingText)return;try{var f=R.SealReader&&R.SealReader.capture(article);if(R.SealReader)R.SealReader.unmount(article);if(R.ReadingMedia)R.ReadingMedia.unmount(article);R.ReadingText.update(article,c,ci);mountSeal(article,c,ci);if(R.SealReader)R.SealReader.restoreFocus(article,f);if(R.ReadingMedia)R.ReadingMedia.mount(article,{reduce:reduce,saveData:saveData});linkBasisReferences(article);}catch(e){elog('caught','life-narrative.rerender');}});});
    // 서버가 장 본문을 잠갔을 때(402·401): '불러오는 중'에 멈추지 않게 안내 문구를 바꾸고, 지금 보는 장이면 구매 창을 띄운다
    if(!PREVIEW&&!S.lockListen&&window.addEventListener){S.lockListen=true;window.addEventListener('mantra:reading-locked',function(e){try{
      var id=e.detail&&e.detail.id,ci=S.rep?S.rep.chapters.findIndex(function(x){return x.id===id;}):-1;if(ci<0)return;var c=S.rep.chapters[ci];
      if(e.detail.locked){c.readingLocked=e.detail.locked;c.readingNotice=e.detail.locked.reason==='login'?'이 장은 로그인하고 구매하면 열립니다.':'이 장은 구매 후 열립니다.';}
      var article=document.getElementById('ch-'+id);if(article){article.querySelectorAll('[data-reading-notice]').forEach(function(n){n.textContent=c.readingNotice;if(!n.parentNode.querySelector('[data-reading-unlock]'))n.insertAdjacentHTML('afterend','<button type="button" class="chipbtn" data-reading-unlock>구매 안내 보기</button>');});}
      if(S.view==='reader'&&ci===S.idx&&R.Paywall&&!document.getElementById('pw-sheet'))R.Paywall.show(c,{worldName:paywallWorldName(ci),who:S.name,onClose:function(){showHome(S.wmap&&S.wmap.idx[ci]);}});
    }catch(err){elog('caught','reading.locked');}});}
    var reading = !PREVIEW && R.FullReading ? R.FullReading.prepare(S.rep, S.sd, S.name, function (c, job, result) {
      var liveChapter=S.rep.chapters.find(function(item){return item.id===c.id;});
      if(liveChapter && liveChapter!==c){Object.keys(c).forEach(function(k){if(/^reading/.test(k)||['scenes','headline','chapterHook','chapterQuality','interpretationAnalysis','writingQuality','hookName'].indexOf(k)>=0)liveChapter[k]=c[k];});}
      var ci = S.rep.chapters.findIndex(function(item){return item.id===c.id;}), article = document.getElementById('ch-' + c.id);
      if(article && R.ReadingText && c.readingCore){
        var anchor=null;if(S.view==='reader'){var activeIndex=pinned()!=null?pinned():S.idx,activeArticle=document.querySelector('#chapter .chap[data-ch="'+activeIndex+'"]');if(activeArticle){var anchorNode=Array.from(activeArticle.querySelectorAll('.rd-sec')).find(function(n){return n.getBoundingClientRect().bottom>160;})||activeArticle;anchor={chapter:activeIndex,key:anchorNode.dataset.sc,top:anchorNode.getBoundingClientRect().top};}}
        c.readingVisualData=Object.assign({},c.readingVisualData,{name:S.name,daewoon:S.sd.daewoon,nowYear:S.sd.nowYear,currentDaewoon:S.sd.currentDaewoon,sewoon:S.sd.sewoon,monthlyLuck:S.sd.monthlyLuck,annualLuck:S.sd.annualLuck,compat:S.sd.compat,currentRoots:S.sd.currentRoots,specialStars:S.sd.specialStars,groups:S.sd.groups,tenGods:S.sd.tenGods,fiveElements:S.sd.fiveElements,strength:S.sd.strength,pillars:S.sd.pillars,dayMaster:S.sd.dayMaster,dayPillar:S.sd.dayPillar,sinsal12:S.sd.sinsal12,combinations:S.sd.combinations,clashes:S.sd.clashes,usefulElements:S.sd.usefulElements,reviewConditions:S.sd.reviewConditions});try{Object.defineProperty(c,'readingFeature',{value:{M:window.Manse,ch:S.ch,sd:S.sd,now:Date.now(),name:S.name,assets:S.assets||{},videos:S.assetVideos||{}},writable:true,configurable:true,enumerable:false});}catch(e){}prepareSeal(c);
        var sealFocus=R.SealReader&&R.SealReader.capture(article);if(R.SealReader)R.SealReader.unmount(article);if(R.ReadingMedia)R.ReadingMedia.unmount(article);R.ReadingText.update(article,c,ci);mountSeal(article,c,ci);if(R.SealReader)R.SealReader.restoreFocus(article,sealFocus);if(R.ReadingMedia)R.ReadingMedia.mount(article,{reduce:reduce,saveData:saveData}); linkBasisReferences(article);
        if(anchor){var nextArticle=document.querySelector('#chapter .chap[data-ch="'+anchor.chapter+'"]'),nextNode=nextArticle&&(Array.from(nextArticle.querySelectorAll('[data-sc]')).find(function(n){return n.dataset.sc===anchor.key;})||nextArticle);if(nextNode)window.scrollBy(0,nextNode.getBoundingClientRect().top-anchor.top);}
        if(S.mv){S.mv.measure();if(!c.readingDeferred||c.readingWarning)S.mv.readingReady();}return;
      }
      if(article && c.readingDeferred){
        var head=article.querySelector('[data-reading-notice]');
        if(!head){head=document.createElement('p');head.setAttribute('data-reading-notice','');head.setAttribute('role','status');var title=article.querySelector('h2');if(title)title.insertAdjacentElement('afterend',head);}
        if(head)head.textContent=String(c.readingNotice||'').replace(/ \(오류: [^)]*\)$/,'');
      }
      planPanels(S.rep);
      var wasPending=article && article.querySelector('[data-reading-notice]');
      if (!article || !wasPending && !c.readingDeferred && ci <= S.idx) return;
      if (!wasPending && !c.readingDeferred && S.visited[c.id]) return;
      var sections=[].slice.call(article.querySelectorAll(':scope > section[data-sc]')), fragment=document.createDocumentFragment(), retained=new Set();
      c.scenes.forEach(function(scene,i){
        if(scene.readingSupplementary && !scene.readingInline)return;
        var existing=sections.find(function(node){return node.dataset.sc===scene.sceneId;});
        if(existing && (scene.readingSupplementary || /^(chart|dataVisualization|timeline)$/.test(scene.sceneType))){retained.add(existing);fragment.appendChild(existing);return;}
        var html=secWrap(sceneHtml(c,scene,i),scene,c,ci);if(!html)return;
        var box=document.createElement('div');box.innerHTML=html;var fresh=box.firstElementChild;if(!fresh)return;
        fresh.dataset.sc=scene.sceneId;fresh.dataset.ch=ci;fresh.classList.add('rd-sec');
        if(existing){existing.classList.toggle('reading-pending',fresh.classList.contains('reading-pending'));if(fresh.hasAttribute('aria-busy'))existing.setAttribute('aria-busy',fresh.getAttribute('aria-busy'));else existing.removeAttribute('aria-busy');existing.hidden=fresh.hidden;existing.toggleAttribute('data-reading-placeholder',fresh.hasAttribute('data-reading-placeholder'));existing.innerHTML=fresh.innerHTML;['rd-head','rd-chead','rd-mini','rv','rd-prose'].forEach(function(name){existing.classList.toggle(name,fresh.classList.contains(name));});}
        else {existing=fresh;existing.dataset.layout=scene.layout || 'TEXT';existing.dataset.bg='-1';}
        retained.add(existing);fragment.appendChild(existing);
      });
      sections.forEach(function(node){if(!retained.has(node))node.remove();});
      article.insertBefore(fragment,article.firstChild);
      if(!c.readingDeferred)article.querySelectorAll('[data-reading-notice]').forEach(function(n){n.remove();});
      linkBasisReferences(article); emphasize(article); watchVideos();
      if (S.mv) { S.mv.measure(); if (!c.readingDeferred || c.readingWarning) S.mv.readingReady(); }
    }) : null;
    var ready = reading ? Promise.race([reading.first, new Promise(function (ok) { setTimeout(ok, 18000); })]) : Promise.resolve();
    if (!S.stopWait && !PREVIEW) S.stopWait = waitNotice();
    ready.then(function () { if (S.stopWait) { S.stopWait(); S.stopWait = null; } view('reader'); if (EXPLORE) { try { exploreEntry(); } catch (e) { elog('caught', 'explore.entry'); if (window.console) console.error('exploreEntry', e); openDoc(0, { autoStart: !PREVIEW }); } } else openDoc(0, { autoStart: !PREVIEW }); });
  }
  // 일간 소개·일주 캐릭터 영상은 프롤로그 앞이 아니라 본문의 첫 챕터(영상과 글을 따로)로 둔다
  // 일간 소개 챕터(no 0)·"더 깊이 읽기"(복사본이라 no 0)를 끼운 뒤에도 번호가 문서 순서와 맞도록 1부터 다시 매긴다.
  // 이 번호는 "N / 전체" 표시에 쓰이므로 겹치거나(00·00) 전체 개수와 어긋나면 안 된다. 다른 곳(PDF 등)이 같은 챕터 객체를 쓸 수 있어 번호가 다른 것만 복사한다.
  function renumbered(list) { return list.map(function (c, i) { return c.no === i + 1 ? c : Object.assign({}, c, { no: i + 1 }); }); }
  function addCharIntro() {
    var rep = S.rep; if (PREVIEW || !R.CharIntro || !rep || !rep.chapters || rep.chapters.some(function (c) { return c.id === 'c-char'; })) return;
    var ch = null; try { ch = R.CharIntro.chapter(S.sd, S.name, S.awk, (rep.acts[0] || {}).id); } catch (e) { ch = null; }
    if (ch && EXPLORE) { // 각성 연출(일간 소개 → 일주 영상 → 일주 소개 → 맺음)만 앞에 두고, 길게 읽는 해설은 해독 구간(타고난 오행 앞)으로 옮긴다
      var KEEP = { 'ci-head': 1, 'ci-v1': 1, 'ci-t1': 1, 'ci-v2': 1, 'ci-t3': 1, 'ci-end': 1 }, main = [], more = [];
      ch.scenes.forEach(function (s) { (KEEP[s.sceneId] ? main : more).push(s); });
      if (more.length && main.length) {
        var mainCh = Object.assign({}, ch, { scenes: main }), moreCh = Object.assign({}, ch, { id: 'c-char-more', base: 'c-char-more', aiEnabled: false /* 글이 화면에 다 있는 장 — 서버에 풀이를 청하면 400 으로 거절돼 '불러오지 못한 장 1'이 떴다(2026-12-19) */, title: '일간·일주 더 깊이 읽기', scenes: [{ sceneId: 'ci-more-head', sceneType: 'life', html: '<section class="scene rd-sec rd-head" data-sc="ci-more-head"><div class="no">CHARACTER</div><h2>일간과 일주, 조금 더 깊이</h2></section>' }].concat(more) });
        var list = rep.chapters.slice(), at = -1; list.forEach(function (c, i) { if (c.id === 'life_here') at = i; });
        list.splice(at >= 0 ? at + 1 : 0, 0, moreCh);
        S.rep = Object.assign({}, rep, { chapters: renumbered([mainCh].concat(list)) }); S.visited = {}; S.ended = {}; return;
      }
    }
    if (ch) { S.rep = Object.assign({}, rep, { chapters: renumbered([ch].concat(rep.chapters)) }); S.visited = {}; S.ended = {}; }
  }
  // 본문 안의 영상은 화면에 들어오면 재생하고 벗어나면 멈춘다(소리는 꺼진 채, 컨트롤 없이 액자처럼 무한 루프)
  function watchVideos() {
    var vs = $$('#chapter video[data-ci-vid]'); if (!vs.length) return; if (S.vio) S.vio.disconnect();
    vs.forEach(function (v) { v.muted = true; v.defaultMuted = true; v.playsInline = true; }); // innerHTML 로 만든 video 는 모바일 Safari 에서 muted 속성만으로는 자동재생이 안 되는 경우가 있어 프로퍼티로도 지정
    if (!window.IntersectionObserver || reduce || saveData) return;
    var tapArmed = false; // 자동 재생이 막힌 기기(iOS 저전력 모드 등): 다음 터치·스크롤 입력에서 화면에 보이는 영상을 재생한다
    function armTap() {
      if (tapArmed) return; tapArmed = true; var ev = ['pointerdown', 'touchstart', 'click', 'keydown'];
      var go = function () { tapArmed = false; ev.forEach(function (n) { document.removeEventListener(n, go, true); }); vs.forEach(function (v) { var r = v.getBoundingClientRect(); if (r.bottom > 0 && r.top < window.innerHeight) { var q = v.play(); if (q && q.catch) q.catch(function () { }); } }); };
      ev.forEach(function (n) { document.addEventListener(n, go, true); });
    }
    S.vio = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(armTap); } else v.pause(); }); }, { threshold: 0.5 });
    vs.forEach(function (v) { S.vio.observe(v); });
  }

  var seaChip = function (k, name) { var hj = R.Translator && R.Translator.SEASON[k]; return k ? '<span class="sea s-' + k + '"><b aria-hidden="true">' + SEA_ICON[k] + '</b>' + (hj ? '<i class="hj" aria-hidden="true">' + hj.h + '</i> ' : '') + esc(name || SEA[k]) + '</span>' : ''; };
  var list = function (a) { a = Array.isArray(a) ? a : (a ? [a] : []); return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
  var warnify = function (h) { return String(h).replace(/조심할 점:\s*([^.!?\n<]*[.!?]?)/g, '<mark class="wn"><i aria-hidden="true">⚠</i><b>조심할 점</b>$1</mark>'); }; // 주황색 경고 강조(아이콘 포함)
  var lines = function (t) { return warnify(esc(t).replace(/\n/g, '<br>')); };
  /* 긴 풀이 문단 나누기: 문장 경계에서만 자르고, 한 덩어리는 문장 2개·약 110자 안쪽으로 둔다. "조심할 점:" 문장은 홀로 둔다(줄바꿈이 든 글은 그대로). */
  function chunk(text, max) {
    var t = String(text == null ? '' : text).trim(); max = max || 110;
    if (!t) return []; if (t.length <= max || /\n/.test(t)) return [t];
    var out = [], cur = '', n = 0;
    t.split(/(?<=[.!?])\s+/).forEach(function (s) {
      var warn = /^조심할 점:/.test(s);
      if (cur && (warn || n >= 2 || cur.length + s.length + 1 > max)) { out.push(cur); cur = ''; n = 0; }
      cur = cur ? cur + ' ' + s : s; n++;
      if (warn) { out.push(cur); cur = ''; n = 0; }
    });
    if (cur) out.push(cur); return out;
  }
  // 문서 안의 일반 문단(<p class="lead">글자만</p>)이 길면 덩어리로 나눈다. 글자 스타일 역할(data-tx)이나 태그가 든 문단은 건드리지 않는다.
  function splitLeads(h) {
    return String(h).replace(/<p class="lead">([^<]{111,})<\/p>/g, function (m, t) { var parts = chunk(t); return parts.length > 1 ? parts.map(function (x) { return '<p class="lead">' + x + '</p>'; }).join('') : m; });
  }
  // 글자 스타일 역할이 붙은 문단: 관리자가 문장을 직접 지정했으면 나누지 않고, 아니면 덩어리마다 같은 역할을 붙인다.
  function leadPs(c, role, text, cls) {
    var st = TSX && TSX.resolve(S.ts, c.id, role), parts = st && st.text ? [String(text || '')] : chunk(text); if (!parts.length) parts = [''];
    return parts.map(function (p) { return '<p class="lead' + (cls ? ' ' + cls : '') + '" data-tx="' + role + '">' + lines(p) + '</p>'; }).join('');
  }
  /* 본문 읽기 쉽게: 렌더된 문서의 글자 노드에서 핵심 문구만 은은하게 색으로 구분한다(글 내용은 그대로, 감싸기만 한다).
     조심할 점(주황) · 지금 해 볼 것(초록) · "따옴표 문구"(금색) · 숫자+단위(하늘색) · 사주 용어(금색). 문맥을 모르는 낱말 색칠(긍정·부정어)은 하지 않는다.
     용어·숫자는 앞뒤가 한글로 이어지면 건너뛴다('일주일'의 '일주' 같은 오탐 방지). 같은 용어는 한 장면에 한 번만, 숫자는 문단당 3개까지. */
  var EMPH_SKIP = 'mark,b,strong,em,h1,h2,h3,h4,button,a,figure,script,style,.cap,.rd-cin,.rd-head,.tm,.tms,.k';
  var HAN = /[가-힣]/;
  var EMPH_RE = /(조심할 점:\s*[^.!?\n]*[.!?]?)|(지금 해 볼 것:\s*[^.!?\n]*[.!?]?)|([“"][^“”"\n]{2,28}[”"])|(\d[\d,.]{0,5}\s?(?:%|퍼센트|(?:년|세|개월|살|배|원|번)(?=$|[^가-힣]|[은는이가을를의과와도만로에서])))|(신강|신약|대운|세운|월운|용신|희신|비견|겁재|식신|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성)(?=$|[^가-힣]|[은는이가을를의과와도만로에서])/g;
  function emphMark(cls, txt) {
    var e, ix;
    if (cls === 'wn' || cls === 'ac') {
      ix = txt.indexOf(':'); e = document.createElement('mark'); e.className = cls;
      var i = document.createElement('i'); i.setAttribute('aria-hidden', 'true'); i.textContent = cls === 'wn' ? '⚠' : '✓';
      var b = document.createElement('b'); b.textContent = txt.slice(0, ix); e.appendChild(i); e.appendChild(b); e.appendChild(document.createTextNode(txt.slice(ix + 1).trim()));
    } else { e = document.createElement('span'); e.className = 'k ' + cls; e.textContent = txt; }
    return e;
  }
  function emphasize(root) {
    if (!root || !document.createTreeWalker) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n, seen = new WeakMap();
    while ((n = tw.nextNode())) { if (n.nodeValue.length > 3 && n.parentElement && !n.parentElement.closest(EMPH_SKIP)) nodes.push(n); }
    nodes.forEach(function (t) {
      var s = t.nodeValue, re = new RegExp(EMPH_RE.source, 'g'), m, last = 0, frag = null, blk = t.parentElement.closest('p,li,.lead,.body,section') || t.parentElement, set = seen.get(blk), sec = t.parentElement.closest('section') || blk, tset = seen.get(sec);
      if (!set) { set = {}; seen.set(blk, set); } if (!tset) { tset = {}; seen.set(sec, tset); }
      while ((m = re.exec(s))) {
        var cls = m[1] ? 'wn' : m[2] ? 'ac' : m[3] ? 'kq' : m[4] ? 'kn' : 'kt', term = cls === 'kt', pv = m.index ? s.charAt(m.index - 1) : '';
        if ((term && HAN.test(pv)) || (cls === 'kn' && /[\d.]/.test(pv))) continue; // 앞이 한글·숫자로 이어지면 다른 낱말의 일부
        if (term && tset[m[0]]) continue; if (cls === 'kn' && (set.n = (set.n || 0) + 1) > 3) continue;
        if (term) tset[m[0]] = 1;
        if (!frag) frag = document.createDocumentFragment();
        frag.appendChild(document.createTextNode(s.slice(last, m.index))); frag.appendChild(emphMark(cls, m[0])); last = m.index + m[0].length;
      }
      if (frag) { frag.appendChild(document.createTextNode(s.slice(last))); t.parentNode.replaceChild(frag, t); }
    });
  }

  /* ── 시네마틱 장면: 챕터 오프닝·현실 장면(리더 안에서 화면에 들어오면 재생) ── */
  function layersOf(s) { return R.Director ? R.Director.layersFor(s, S.pack && S.pack.cinemaDefaults) : []; }
  // 시네마 장면(챕터 오프닝·현실 장면)은 문서 안의 정적 섹션이다. 문장 분절·강조는 그대로 쓰되 글자는 움직이지 않는다. 배경 미디어는 고정 배경이 맡는다.
  function cinemaHtml(c, s) {
    s = withCopy([s])[0];
    var b = R.Cinema.build(s, layersOf(s)), blocks = {}, nm = b.c.nameEmphasis !== 'NONE';
    b.segments.forEach(function (g) { (blocks[g.block] = blocks[g.block] || []).push(g); });
    var body = Object.keys(blocks).map(Number).sort(function (x, y) { return x - y; }).map(function (k) {
      return '<p class="rd-line" data-tx="scene.caption">' + blocks[k].map(function (g) { return '<span data-e="' + g.emphasis + '"' + (g.name && nm ? ' data-nm="1"' : '') + '>' + esc(g.text) + '</span>'; }).join(' ') + '</p>';
    }).join('');
    var kick = s.kind === 'opener' && s.hook ? '<div class="rd-kick">' + esc(s.hook.label) + '</div>' : '';
    return '<section class="scene rd-cin' + (s.kind === 'opener' ? ' rd-open' : '') + '" data-sc="' + esc(s.sceneId) + '">' + kick + body + '</section>';
  }
  var BG_BLACK = '-1', BG_PH = '-2';
  // 장면 → 읽기 섹션: rd-sec 클래스 · 소속 챕터 · 고정 배경(미디어 번호)을 붙인다. 배경이 없는 섹션은 앞 배경을 그대로 이어 쓴다.
  function secWrap(h, s, c, ci) {
    var m = h && /^<section ([^>]*)>/.exec(h); if (!m) return h;
    var attrs = m[1].replace(/\brv\b/g, '').replace(/class="/, 'class="rd-sec ').replace(/\s+/g, ' ') + ' data-ch="' + ci + '" data-layout="' + layoutOf(s) + '"';
    var pan = panelOf(s), bgv = s.bg === 'black' ? BG_BLACK : s.media && !pan ? String(S.bg.push(s.media) - 1) : (s.sceneType === 'chapterIntro' ? BG_PH : null);
    if (bgv != null) attrs += ' data-bg="' + bgv + '" data-pc="' + EL_COLOR[((s.intent && s.intent.desiredElements) || ['water'])[0]] + '"' + (s.sceneType === 'chapterIntro' && c.actTransition ? ' data-dip="1"' : '');
    return '<section ' + attrs + '>' + (pan ? panelHtml(pan) : '') + h.slice(m[0].length);
  }
  // 패널: 이미지가 글과 함께 나오는 무빙툰 한 컷. 이미지형 미디어(영상은 포스터)가 있는 본문 장면에만 붙고, 배경은 앞 배경을 이어 쓴다. 장·ACT 머리글·그래프·타임라인에는 붙이지 않는다.
  function panelOf(s) {
    if (s && s.panel) return s.panel;
    var m = s && s.media; if (!m || s.sceneType === 'chapterIntro' || s.bg === 'black' || /^(chart|dataVisualization|timeline)$/.test(s.sceneType)) return '';
    var u = /video|transition/i.test(m.type) ? m.posterUrl : (m.url || m.posterUrl); return /^(\/|https:\/\/)/.test(u || '') ? u : '';
  }
  function panelHtml(u) { var pv = S.pv && S.pv[u]; if (pv) return '<figure class="rd-fig rd-pv"><video muted playsinline loop autoplay disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback" tabindex="-1" aria-hidden="true" preload="metadata" data-ci-vid="1" poster="' + esc(u) + '" src="' + esc(pv) + '"></video></figure>'; return '<figure class="rd-fig"><img src="' + esc(u) + '" alt="" loading="lazy" decoding="async"></figure>'; }
  // 레이아웃 종류의 기준값(자동): TEXT · TEXT_MEDIA · HIGHLIGHT · DATA · TIMELINE · QUOTE · CHAPTER_HEADER
  function layoutOf(s) { var t = s.sceneType; return t === 'chapterIntro' ? 'CHAPTER_HEADER' : t === 'chart' || t === 'dataVisualization' ? 'DATA' : t === 'timeline' ? 'TIMELINE' : t === 'chapterEnding' ? 'QUOTE' : /^verdict/.test(t) ? 'HIGHLIGHT' : s.media ? 'TEXT_MEDIA' : 'TEXT'; }

  function sceneHtml(c, s, i) {
    var t = s.sceneType, id = 'data-sc="' + esc(s.sceneId) + '"';
    if(s.readingRole && !c.readingDeferred && !String(c.readingCore && c.readingCore[s.readingRole] || '').trim())return '';
    if(c.readingDeferred && s.readingRole && s.readingLayer!=='fact')return '<section class="scene rd-prose" '+id+' data-reading-placeholder hidden></section>';
    if (t === 'life') return s.episode ? s.html : splitLeads(s.html); // 인생 지도 문서의 새 구성 조각(R.LifeDoc 가 만든 HTML). 긴 문단은 읽기 좋게 나눈다
    if (t === 'cinema') return cinemaHtml(c, s);
    if (t === 'chapterIntro') {
      var act = S.rep.acts.filter(function (a) { return a.id === c.act; })[0] || {};
      if(c.readingDeferred && !s.readingSupplementary)return '<section class="scene rd-head rd-chead reading-pending" '+id+' aria-busy="'+(!c.readingWarning)+'"><h2>'+esc(c.title)+'</h2><p role="status" data-reading-notice>'+esc(String(c.readingNotice || '').replace(/ \(오류: [^)]*\)$/, ''))+'</p>'+(c.readingFailure&&ADMIN_VIEW?'<details class="reading-error-detail"><summary>오류 상세 정보</summary><p>'+esc(c.readingFailure.code)+(c.readingFailure.requestId?' · 요청 '+esc(c.readingFailure.requestId):'')+'</p></details>':'')+(c.readingWarning&&!c.readingPermanent?'<button type="button" class="chipbtn" data-reading-retry>이 장 다시 불러오기</button>':'')+'</section>';
      if (c.chapterHook) { var hook=c.chapterHook; return '<section class="scene rd-head rd-chead" '+id+'><div class="rd-rule" aria-hidden="true"></div><div class="no" data-hook-hanja> '+esc(hook.hanja)+'</div><h2>'+esc(c.title)+'</h2><p class="hl">'+esc(c.hookName || S.name || '귀인')+'님, '+lines(hook.text)+'</p><p class="intro">'+lines(hook.explanation)+'</p><div class="rd-rule" aria-hidden="true"></div></section>'; }
      if (s.compact) return '<section class="scene rv rd-mini" ' + id + '><div class="no" data-cno="' + esc(c.id) + '">' + esc(act.roman || '') + ' · ' + String(c.no).padStart(2, '0') + '</div><h2>' + esc(c.title) + '</h2>' + (c.introText || s.subtitle ? '<p class="sub">' + esc(c.introText || s.subtitle) + '</p>' : '') + '</section>'; // 종합 풀이 안에서 순서대로 이어지는 작은 제목(서두 없이 바로 본론)
      return '<section class="scene rd-head rd-chead" ' + id + '><div class="rd-rule" aria-hidden="true"></div><div class="no" data-tx="intro.no" data-cno="' + esc(c.id) + '">' + esc(act.roman || '') + ' · ' + String(c.no).padStart(2, '0') + '</div><h2 data-tx="intro.title">' + esc(c.title) + '</h2><p class="hl" data-tx="intro.headline">' + lines(c.headline) + '</p>' + (c.introText || s.subtitle ? '<p class="intro" data-tx="intro.note">' + esc(c.introText || s.subtitle) + '</p>' : '') + '<div class="rd-rule" aria-hidden="true"></div></section>';
    }
    if (t === 'insight') return '<section class="scene rv rd-box" ' + id + '><div class="cap">풀이</div><span class="fact" data-tx="insight.fact">' + esc(s.fact || c.fact) + '</span>' + leadPs(c, 'insight.lead', s.body, c.lead && /_fallback$/.test(c.lead.id || '') ? 'faint' : '') + (c.choice ? '<p class="lead choice rd-hl" data-tx="choice.line">' + lines(c.choice) + '</p>' : '') + '' + '</section>';
    if (t === 'verdictFind') return '<section class="scene rv s-verdict" ' + id + '><div class="cap">' + esc(s.headline) + '</div><p class="lead rd-hl">' + lines(s.body) + '</p></section>';
    if (t === 'verdictBlock') return '<section class="scene rv s-verdict" ' + id + '><div class="cap">' + esc(s.headline) + '</div>' + (s.sub ? '<p class="lead" style="font-size:1.05rem">' + esc(s.sub) + '</p>' : '') + '<p style="color:var(--ink2)">' + lines(s.body) + '</p></section>';
    if (t === 'verdictEvidence') return '<section class="scene rv s-verdict" ' + id + '><div class="cap">' + esc(s.headline) + '</div><p class="lead">' + lines(s.body) + '</p>' + (R.ReadingAnswer ? R.ReadingAnswer.card('self') : '') + '</section>';
    if (t === 'verdictAdvice') return '<section class="scene rv s-verdict" ' + id + '><div class="cap">' + esc(s.headline) + '</div><p class="lead" style="font-size:1.05rem">' + lines(s.body) + '</p><div class="cards"><div class="card">' + list(((s.bullets || [])[0] || {}).items || []) + '</div></div></section>';
    if (t === 'chart') { var ch = R.Charts.html(s.chart, S.sd, { chapter: s.chartBase }); return ch ? '<section class="scene rv" ' + id + '><div class="cap">내 사주에서 읽은 값</div>' + ch + '<p class="faint">이 값이 이어지는 풀이의 근거입니다.</p></section>' : ''; }
    if (t === 'topics') return '<section class="scene rv" ' + id + '><div class="cap">더 알아보기</div><div class="tps">' + (s.cards || []).map(function (k) {
      return '<article class="tp"><small>' + (k.hanja ? '<i class="hj" aria-hidden="true">' + esc(k.hanja) + '</i> ' : '') + esc(k.title) + '</small><h3>' + esc(k.headline) + '</h3><p>' + esc(k.summary) + '</p></article>'; }).join('') + '</div></section>';
    if (t === 'terms') return '<section class="scene rv" ' + id + '><div class="cap">쉬운 용어 풀이</div><div class="tms">' + (s.terms || []).map(function (k) {
      return '<article class="tm"><div class="tmh"><b>' + esc(k.term) + '</b>' + (k.hanja ? '<i aria-hidden="true">' + esc(k.hanja) + '</i>' : '') + '</div>' + (k.here ? '<p class="tmhere">' + esc(k.here) + '</p>' : '') + '<p>' + esc(k.plain) + '</p>' + (k.analogy ? '<p class="tmeg">' + esc(k.analogy) + '</p>' : '') + '</article>'; }).join('') + '</div></section>';
    if (t === 'explanation') {
      var det = (c.details || []).map(function (d) { return /_fallback$/.test(d.id || '') ? '<p class="faint">' + esc(d.summary) + '</p>' : '<div class="item"><b>' + esc(d.headline) + '</b><span>' + esc(d.summary) + '</span>' + chunk(d.detail, 80).map(function (x) { return '<em class="tip">' + esc(x) + '</em>'; }).join('') + '</div>'; }).join('');
      var mt = String(c.meaning || ''), cut = mt.search(/[.!?]\s/), first = cut > 0 ? mt.slice(0, cut + 1) : mt, rest = cut > 0 ? mt.slice(cut + 1).trim() : '';
      var more = rest || det ? '<div class="more open"><div class="body"><div>' + chunk(rest).map(function (x) { return '<p>' + lines(x) + '</p>'; }).join('') + det + '</div></div></div>' : '';
      return '<section class="scene rv rd-box" ' + id + '>' + '' + '<div class="cap">풀이 · 더 깊이</div>' + leadPs(c, 'explain.lead', first) + more + '</section>';
    }
    if (t === 'dataVisualization') return monthsHtml(c, s);
    if (t === 'timeline') return timelineHtml(c, s);
    if (t === 'recommendation') return recoHtml(c, s);
    if (t === 'warning') return '<section class="scene rv" ' + id + '>' + '' + '<div class="cards">' + (s.bullets || []).map(function (b, i) { return '<div class="card' + (i ? '' : ' warn') + '"><h3>' + esc(b.label) + '</h3>' + list(b.items) + '</div>'; }).join('') + '</div></section>';
    if (t === 'action') return actionHtml(c, s);
    if (t === 'chapterEnding') {
      var last = c === S.rep.chapters[S.rep.chapters.length - 1];
      return '<section class="scene s-end rv" ' + id + '>' + (c.disclaimer ? '<p class="disc" style="margin:0 0 26px">' + esc(c.disclaimer) + '</p>' : '') + (c.cta ? '<button type="button" class="btn" data-cta="' + esc(c.cta.action) + '" style="margin-bottom:26px">' + esc(c.cta.label) + '</button>' : '') +
        '<p class="q rd-hl" data-tx="end.quote">' + lines(c.headline) + '</p>' + (s.nextHook ? '<p class="nexthook"><small>다음 길 · ' + esc(s.nextHook.label) + '</small>' + lines(s.nextHook.line) + '</p>' : '') + (last ? '<button type="button" class="btn gold big" id="finishBtn">나의 이야기 마무리하기</button>' : '') + '</section>';
    }
    return '';
  }

  function monthsHtml(c, s) {
    var items = s.data || [];
    return '<section class="scene rv" data-sc="' + esc(s.sceneId) + '"><div class="cap">12 MONTHS</div><p class="lead" style="font-size:.95rem;color:var(--ink2)">좋고 나쁨이 아니라 달마다 어울리는 움직임이 다릅니다. 달을 눌러 보세요.</p><div class="months" role="group" aria-label="앞으로 12개월">' +
      items.map(function (m, i) { return '<button type="button" class="mo' + (m.isNow ? ' now' : '') + '" data-mo="' + i + '" aria-label="' + m.month + '월 ' + esc(m.seasonName || '') + '" style="background:var(--panel);color:inherit"><b>' + m.month + '월</b>' + seaChip(m.season, m.seasonName) + '</button>'; }).join('') + '</div><div class="card modetail" id="moDetail" aria-live="polite"></div></section>';
  }
  function moDetail(c, i) {
    var m = ((c.items || [])[i]) || {}, x = (m.module && m.module.extra) || {}, box = $('#moDetail'); if (!box) return;
    box.innerHTML = '<h3>' + m.month + '월 · ' + esc(m.seasonName || '') + '</h3><p style="color:var(--ink2)">' + esc((m.module && m.module.headline) || '') + (x.state ? ' — ' + esc(x.state) : '') + '</p>' +
      (x.dos && x.dos.length ? '<div class="cap" style="margin-top:12px">DO</div>' + list(x.dos) : '') + (x.cautions && x.cautions.length ? '<div class="cap" style="margin-top:8px">CAUTION</div>' + list(x.cautions) : '');
  }
  function timelineHtml(c, s) {
    return '<section class="scene rv" data-sc="' + esc(s.sceneId) + '"><div class="cap">10-YEAR SEASONS</div><div class="tl">' + (s.data || []).map(function (d) {
      return '<div class="tli' + (d.isCurrent ? ' cur' : '') + '"><div class="yr"><b>' + d.startAge + '세</b>' + d.startYear + '–' + String(d.endYear).slice(2) + '</div><div>' + seaChip(d.season, d.seasonName) + (d.isCurrent ? ' <span class="sea">지금</span>' : '') + '<small>' + esc(d.ganzhi) + ' 대운 · ' + esc((d.module && d.module.headline) || '') + '</small></div></div>'; }).join('') + '</div></section>';
  }
  function recoHtml(c, s) {
    var h = '<section class="scene rv" data-sc="' + esc(s.sceneId) + '">';
    if (c.kind === 'remedy') {
      var ch = (c.timing && c.timing.chain) || [];
      h += '<div class="cap">TIMING</div><div class="chain">' + ch.map(function (x, i) { return (i ? '<div class="ar" aria-hidden="true">↓</div>' : '') + '<div class="st"><small style="color:var(--ink3)">' + esc(x.level) + ' · ' + esc(x.ganzhi) + '</small><br>' + seaChip(x.season) + '</div>'; }).join('') + '<div class="ar" aria-hidden="true">↓</div></div>' +
        '<div class="strategy" aria-label="현재 전략">' + ((c.timing && c.timing.strategy) || []).map(function (x, i) { return (i ? '<i aria-hidden="true">→</i>' : '') + '<b>' + esc(x.label) + '</b>'; }).join('') + '</div><div class="cards">';
      var KO = { action: '행동', growth: '성장 · 학습', people: '사람', place: '공간', environment: '환경', timing: '타이밍' };
      ['action', 'growth', 'people', 'place', 'environment'].forEach(function (k) {
        var a = (c.remedy && c.remedy[k]) || []; if (!a.length) return;
        h += '<div class="card"><h3>' + KO[k] + '</h3>' + a.map(function (x) { return '<p style="margin-bottom:8px"><b style="font-weight:500">' + esc(x.title) + '</b>' + (x.kind === 'exercise' ? ' <span class="sea" style="padding:0 8px;font-size:.7rem">운동·활동</span>' : '') + '<br><span style="color:var(--ink2);font-size:.9rem">' + esc(x.summary) + '</span></p>'; }).join('') + '</div>';
      });
      h += '</div>';
    } else {
      h += '<div class="cards">' + (s.bullets || []).map(function (b) { return '<div class="card' + (b.label === '주의' || b.label === '위험 요소' || b.label === '갈등 패턴' ? ' warn' : '') + '"><h3>' + esc(b.label) + '</h3>' + list(b.items) + '</div>'; }).join('') + '</div>';
    }
    return h + '</section>';
  }
  var SUM = [['core', '나의 핵심'], ['strengths', '나의 강점'], ['weaknesses', '나의 약점'], ['work', '일'], ['money', '돈'], ['people', '사람'], ['love', '사랑'], ['growth', '성장'], ['body', '몸과 활동'], ['place', '공간'], ['daewoon', '현재 대운'], ['thisYear', '올해']];
  var chkKey = function (t) { return 'mt_v2_chk_' + t; };
  function actionHtml(c, s) {
    var h = '<section class="scene rv" data-sc="' + esc(s.sceneId) + '">';
    if (c.kind === 'summary' && c.plan) {
      var sm = S.rep.summary, p = c.plan, mo = sm.months || [];
      h += '<div class="cap">MY MANUAL</div><div class="cards">' + SUM.map(function (k) { return sm[k[0]] ? '<div class="card"><h3>' + k[1] + '</h3><p style="color:var(--ink)">' + esc(sm[k[0]]) + '</p></div>' : ''; }).join('') + (mo.length ? '<div class="card"><h3>앞으로 12개월</h3><p style="color:var(--ink2);font-size:.88rem">' + esc(mo.join(' · ')) + '</p></div>' : '') + '</div>' +
        '<div class="cap" style="margin-top:28px">STRATEGY</div><div class="strategy">' + p.strategy.map(function (x, i) { return (i ? '<i aria-hidden="true">→</i>' : '') + '<b>' + esc(x.label) + '</b>'; }).join('') + '</div>' +
        '<div class="cap">지금 해야 할 것</div><div class="check">' + p.checklist.map(function (x, i) { var k = chkKey(x), on = sg(k) === '1'; return '<label><input type="checkbox" data-chk="' + esc(k) + '"' + (on ? ' checked' : '') + '><span>' + esc(x) + '</span></label>'; }).join('') + '</div>' +
        (p.avoid.length ? '<div class="card warn" style="margin-top:14px"><h3>피해야 할 것</h3>' + list(p.avoid) + '</div>' : '');
    } else {
      return ''; // 챕터 중간의 ACTION 카드는 쓰지 않는다(행동은 마지막 개운 가이드·종합에서 한 번에)
      var items = ((s.bullets || [])[0] || {}).items || [];
      var notes = ((s.bullets || [])[0] || {}).notes || [];
      h += '<div class="cap">ACTION</div><div class="cards"><div class="card"><ul>' + items.map(function (x, i) { return '<li>' + esc(x) + (notes[i] ? '<br><span class="faint" style="font-size:.8rem">' + esc(notes[i]) + '</span>' : '') + '</li>'; }).join('') + '</ul></div></div>';
    }
    return h + '</section>';
  }

  /* ── 문서(Reading Flow): 모든 챕터를 하나의 긴 문서로 이어 붙인다. 지나간 내용은 사라지지 않고, 챕터 사이에는 버튼 대신 넓은 여백과 헤더가 있다. ── */
  function actHeadHtml(c, ci) {
    var t = c.actTransition;
    return '<section class="scene rd-sec rd-head rd-act" data-ch="' + ci + '" data-layout="CHAPTER_HEADER" data-bg="' + BG_BLACK + '" data-dip="1"><div class="rd-rule" aria-hidden="true"></div><div class="no">' + esc(t.kicker) + '</div><h2>' + esc(t.headline) + '</h2><p class="hl">' + lines(t.body) + '</p><div class="rd-rule" aria-hidden="true"></div></section>';
  }
  // 챕터 → 이야기 주제(패널 이미지 선택용). 챕터 id·제목의 말로 가른다. 못 가르면 identity.
  var THEME_OF = [[/shadow|weak|약점|그림자|십성|신살/, 'shadow'], [/remedy|action|개운|행동|해 볼|최종|버릴/, 'remedy'], [/money|wealth|돈|재물|재성/, 'wealth'], [/career|work|직업|일의|성공|커리어/, 'career'], [/marriage|love|결혼|연애|사랑|궁합|인연/, 'love'],
    [/family|가족|부모|자녀/, 'family'], [/relation|사람|관계|대인/, 'relationship'], [/talent|재능|공부|학업/, 'talent'], [/daewoon|sewoon|monthly|future|timing|대운|세운|월운|시기|흐름|앞으로|올해/, 'daewoon']];
  function themeOf(c) { if (R.Scenes && R.Scenes.panelThemes) return R.Scenes.panelThemes(c)[0]; var t = (c.id || '') + ' ' + (c.base || '') + ' ' + (c.title || ''); for (var i = 0; i < THEME_OF.length; i++) if (THEME_OF[i][0].test(t)) return THEME_OF[i][1]; return 'identity'; }
  // 본문 장면에 이미지 한 컷을 짝지어 준다(무빙툰 = 이미지 + 글). 챕터마다 첫 본문 장면, 긴 챕터는 중간에 한 컷 더. 라이브러리에 맞는 이미지가 없으면 붙이지 않는다.
  function planPanels(rep) {
    var lib = (S.pack && S.pack.lib && S.pack.lib.media) || S.media || [], ctx = { usedIds: [], pool: 'panel', gender: S.sd && S.sd.gender }, el = (S.sd && S.sd.dayMaster && S.sd.dayMaster.el) || 'water';
    S.pv = {}; (S.media || []).concat(lib).forEach(function (m) { if (m && m.panelVideo && m.url) S.pv[m.url] = m.panelVideo; }); S.pv = {}; (S.media || []).concat(lib).forEach(function (m) { if (m && m.panelVideo && m.url) S.pv[m.url] = m.panelVideo; }); if (!R.Director || !lib.length) return;
    var host = function (s) { return !s.readingSupplementary && !s.media && !s.panel && (s.sceneType === 'insight' || (s.sceneType === 'life' && /rd-prose|rd-cin/.test(s.html || '') && s.layout !== 'DATA')); };
    rep.chapters.forEach(function (c) {
      var scs = c.scenes || [], th = themeOf(c), place = function (s, th2) {
        var intent = { mediaIntent: { elements: [(s.intent && s.intent.desiredElements && s.intent.desiredElements[0]) || el], themes: [th2] } }, choices = R.Scenes && R.Scenes.panelThemes ? R.Scenes.panelThemes(c) : [th2], m = null;
        choices.some(function (topic) { var themed = lib.filter(function (a) { return (a.themeTags || a.themes || []).indexOf(topic) >= 0; }); intent.mediaIntent.themes = [topic]; m = R.Director.pickMedia(intent, themed, ctx, c.id); return !!m; });
        if (m && !/video|transition/i.test(m.type) && (m.url || m.posterUrl)) s.panel = m.url || m.posterUrl; return !!s.panel;
      };
      var first = c.readingDeferred ? scs.find(function(s){return s.sceneType==='chapterIntro' && !s.readingSupplementary;}) : scs.filter(host)[0]; if (first && !first.panel) place(first, th);
      if (scs.length > 9) { var mid = scs.slice(Math.floor(scs.length / 2)).filter(host)[0]; if (mid && mid !== first) place(mid, th); }
    });
  }
  // 패널 그림은 리포트 전체에서 한 번씩만(2026-11-24): 장마다 따로 고르면 같은 장면 그림이 수십 장에 반복됐다. 패널 목록·장 목록이 바뀌면 다시 배정한다.
  // 그림 배정 범위(2026-12-07): 지금 읽는 책(주제 세계)의 장만. 리포트 전체(최대 64장)로 나누면 사람마다 27종뿐인 그림이
  // 다른 주제 책의 장에 먼저 돌아가 종합풀이의 '미래 배우자'·'재물 그릇' 같은 장이 빈다. 같은 책 안에서는 여전히 한 번만 쓴다
  // 처음 그리는 문서도 배정표를 따른다(2026-12-07): 장마다 따로 고르면 다시 그리지 않는 장(기운 흐름 등)이 배정표가 다른 장에 준 그림을 그대로 들고 있어 같은 그림이 두 번 보였다
  function docMedia(c){if(!R.ReadingMedia)return [];var mp=mediaPlan();if(mp&&mp[c.id]){if(mp[c.id].length){if(S.mediaFixedFor!==S.sd){S.mediaFixed={};S.mediaFixedFor=S.sd;}S.mediaFixed[c.id]=mp[c.id];}return mp[c.id];}var used=new Set();if(mp&&R.ReadingMedia.identity)Object.keys(mp).forEach(function(k){(mp[k]||[]).forEach(function(m){var id=R.ReadingMedia.identity(m);if(id)used.add(id);});});return R.ReadingMedia.pick(panelPool(),c,S.sd,3,used);}
  function readerChapters(){var all=S.rep&&S.rep.chapters||[],ix=S.readerWorld&&S.wmap&&S.wmap.by&&S.wmap.by[S.readerWorld];return ix&&ix.length?ix.map(function(i){return all[i];}).filter(Boolean):all;}
  function mediaPlan(){if(!R.ReadingMedia||!R.ReadingMedia.planReport||!S.rep||!S.sd)return null;var pool=panelPool(),chs=readerChapters(),key=pool.length+'|'+pool.map(function(m){return m.id;}).join(',')+'|'+chs.map(function(c){return c.id;}).join(',')+'|'+(S.sealPresentations||[]).length;if(S.mediaPlanKey===key&&S.mediaPlanMap)return S.mediaPlanMap;if(S.mediaFixedFor!==S.sd){S.mediaFixed={};S.mediaFixedFor=S.sd;}S.mediaPlanMap=R.ReadingMedia.planReport(pool,chs,S.sd,3,function(c,used){var keep=c.sealPresentation;c.sealPresentation=(S.sealPresentations||[]).find(function(m){return m.chapterId===(c.editorialContractId||c.id);})||null;var r=R.SealReader?R.SealReader.media(pool,c,S.sd,used):R.ReadingMedia.pick(pool,c,S.sd,3,used);c.sealPresentation=keep;return r;},S.mediaFixed);S.mediaPlanKey=key;return S.mediaPlanMap;}
  function prepareSeal(c){
    c.sealPresentation=(S.sealPresentations||[]).find(function(m){return m.chapterId===(c.editorialContractId||c.id);})||null;
    var mp=mediaPlan();if(mp&&mp[c.id]){if(S.mediaFixedFor!==S.sd){S.mediaFixed={};S.mediaFixedFor=S.sd;}S.mediaFixed[c.id]=mp[c.id];}var planUsed=null;if(mp&&!mp[c.id]&&R.ReadingMedia&&R.ReadingMedia.identity){planUsed=new Set();Object.keys(mp).forEach(function(k){(mp[k]||[]).forEach(function(m){var id=R.ReadingMedia.identity(m);if(id)planUsed.add(id);});});}/* 2026-12-07: 배정표에 아직 없는 장(늦게 붙는 기운 흐름 장 등)은 배정표가 다른 장에 준 그림을 쓰지 않는다 */c.readingMedia=mp&&mp[c.id]?mp[c.id]:R.SealReader?R.SealReader.media(panelPool(),c,S.sd,planUsed||undefined):R.ReadingMedia?R.ReadingMedia.pick(panelPool(),c,S.sd,3,planUsed||undefined):[];c.readingMediaAudit=R.ReadingMedia&&R.ReadingMedia.explain?R.ReadingMedia.explain(panelPool(),c,S.sd,c.readingMedia):[];
  }
  function sealIdentity(){return {input:S.ch&&S.ch.input,birth:S.sd.birth,gender:S.sd.gender,pillars:S.sd.pillars,adjustments:S.sd.elementAdjustments};}
  function sealIndexes(c){var wid=c&&S.wmap&&S.wmap.idx[S.rep.chapters.indexOf(c)]||S.readerWorld;return wid&&S.wmap?S.wmap.by[wid]||[]:S.rep.chapters.map(function(c,i){return i;});}
  function sealNavigate(id){var index=S.rep.chapters.findIndex(function(c){return c.id===id;});if(index<0)return;var c=S.rep.chapters[index];if(c.readingWarning&&!c.readingPermanent&&R.FullReading)R.FullReading.retry(c.id);gotoChapter(index,false,false);}
  window.addEventListener('popstate',function(){if(!R.SealReader||!S.rep||!S.wmap)return;var wid=new URL(location.href).searchParams.get('world');if(!wid){showHome();return;}var indexes=S.wmap.by[wid]||[];if(!indexes.length)return;var remembered=S.sealTopicLast&&S.sealTopicLast[wid];enterFromHome(indexes.indexOf(remembered)>=0?remembered:indexes[0],{history:false});});
  function mountSealBook(){if(!R.SealReader)return;var all=S.rep.chapters,rows=all.filter(function(c,i){return !c.mergedInto&&(!S.readerWorld||S.wmap.idx[i]===S.readerWorld);}),topics=['self','wealth','career','love'].map(function(id){var pool=all.filter(function(c){return !c.mergedInto&&R.SealTopics&&R.SealTopics.topicOf(c)===id;}),info=pool.length&&R.SealTopics.describe(pool[0]);return info?{id:id,title:info.title,total:pool.length}:null;}).filter(Boolean),first=rows[0],info=first&&R.SealTopics?R.SealTopics.describe(first):null;if(!S.readerWorld&&topics.length>1)info={id:'all',title:'나의 운명 이야기',label:'네 가지 주제',intro:'종합·재물·커리어·인연의 봉인을 편한 순서로 읽어 보세요.',accent:'#d5b97f'};
    R.SealReader.mountBook($('#chapter'),{identity:sealIdentity(),chapters:rows,topic:info,topics:topics,currentId:all[S.idx]&&all[S.idx].id,onNavigate:sealNavigate,onTopic:function(id){var pool=all.filter(function(c){return R.SealTopics.topicOf(c)===id;}),resume=pool.slice().sort(function(a,b){return R.SealReader.progress(b,{identity:sealIdentity()}).lastVisitedAt-R.SealReader.progress(a,{identity:sealIdentity()}).lastVisitedAt;}).find(function(c){var p=R.SealReader.progress(c,{identity:sealIdentity()});return p.opened&&!p.read;})||pool[0];if(resume)enterFromHome(all.indexOf(resume));},onReadAll:function(ids,report){return R.FullReading&&R.FullReading.requestMany?R.FullReading.requestMany(ids,{onProgress:report}):null;},onLayout:function(){if(S.mv){S.mv.pause();S.mv.measure();}}});
  }
  function mountSeal(article,c,ci){
    if(!R.SealReader)return;
    c.sealPresentation=(S.sealPresentations||[]).find(function(m){return m.chapterId===(c.editorialContractId||c.id);})||null;
    var mHost=c.mergedInto?S.rep.chapters.find(function(x){return x.id===c.mergedInto;}):null,mC=mHost||c,indexes=sealIndexes(mC),position=indexes.indexOf(S.rep.chapters.indexOf(mC)),next=indexes[position+1],topicId=R.SealTopics&&R.SealTopics.topicOf(c),topicOrder=['self','wealth','career','love'],nextTopic=topicOrder[topicOrder.indexOf(topicId)+1];
    R.SealReader.mount(article,c,ci,{identity:sealIdentity(),ordinal:position+1,total:indexes.length,reduce:reduce,saveData:saveData,nextLabel:next!=null?'다음 봉인 · '+S.rep.chapters[next].title:nextTopic?'다음 주제로':'주제 목록으로',onNext:function(){if(next!=null)sealNavigate(S.rep.chapters[next].id);else if(nextTopic){var i=S.rep.chapters.findIndex(function(x){return R.SealTopics.topicOf(x)===nextTopic;});if(i>=0)enterFromHome(i);}else showHome();},onChange:function(change){if(change&&(change.reason==='read'||change.reason==='reset')){if(change.read)S.ended[c.id]=1;else delete S.ended[c.id];if(S.xp)xpSave();renderStrip();}if(S.mv){S.mv.pause();S.mv.measure();}}});article.dispatchEvent(new CustomEvent('sealchange',{bubbles:true}));
  }
  // 2026-12-07 유료 전환: 화면에서 만드는 장은 잠겼으면 본문 없이 그려진다(reading-text.js readingLockStub). 잠금 정보가 바뀌면(구매·로그인·늦게 도착) 잠금 상태가 달라진 장만 다시 그린다
  function relockDocs(){if(PREVIEW||!S.rep||!R.ReadingText||!R.Paywall)return;S.rep.chapters.forEach(function(c,ci){var a=document.getElementById('ch-'+c.id);if(!a||!c.readingCore||c.readingLocked)return;var want=!!R.Paywall.lockOf(c);if(want===!!c.readingLockStub)return;try{var f=R.SealReader&&R.SealReader.capture(a);if(R.SealReader)R.SealReader.unmount(a);if(R.ReadingMedia)R.ReadingMedia.unmount(a);R.ReadingText.update(a,c,ci);mountSeal(a,c,ci);if(R.SealReader)R.SealReader.restoreFocus(a,f);if(R.ReadingMedia)R.ReadingMedia.mount(a,{reduce:reduce,saveData:saveData});linkBasisReferences(a);if(S.mv)S.mv.measure();}catch(e){elog('caught','relock');}});}
  function buildDoc() {
    var rep = S.rep, h = ''; S.bg = []; if(!R.ReadingText)planPanels(rep);
    rep.chapters.forEach(function (c, ci) {
      if (S.readerWorld && S.wmap && S.wmap.idx[ci] !== S.readerWorld) return;
      if(R.ReadingText && c.readingCore){c.readingVisualData=Object.assign({},c.readingVisualData,{name:S.name,daewoon:S.sd.daewoon,nowYear:S.sd.nowYear,currentDaewoon:S.sd.currentDaewoon,sewoon:S.sd.sewoon,monthlyLuck:S.sd.monthlyLuck,annualLuck:S.sd.annualLuck,compat:S.sd.compat,currentRoots:S.sd.currentRoots,specialStars:S.sd.specialStars,groups:S.sd.groups,tenGods:S.sd.tenGods,fiveElements:S.sd.fiveElements,strength:S.sd.strength,pillars:S.sd.pillars,dayMaster:S.sd.dayMaster,dayPillar:S.sd.dayPillar,sinsal12:S.sd.sinsal12,combinations:S.sd.combinations,clashes:S.sd.clashes,usefulElements:S.sd.usefulElements,reviewConditions:S.sd.reviewConditions});try{Object.defineProperty(c,'readingFeature',{value:{M:window.Manse,ch:S.ch,sd:S.sd,now:Date.now(),name:S.name,assets:S.assets||{},videos:S.assetVideos||{}},writable:true,configurable:true,enumerable:false});}catch(e){}c.readingMedia=docMedia(c);h+='<article class="chap" id="ch-'+esc(c.id)+'" data-ch="'+ci+'" aria-label="'+esc(c.title)+'">'+R.ReadingText.html(c,ci)+'</article>';return;}
      if (!h && S.readerWorld && R.StoryComposer && R.StoryComposer.worldHook) {
        var intro = R.StoryComposer.worldHook(S.readerWorld, S.sd, selectedGuide());
        if (intro) {
          var opening = { sceneType: 'life', sceneId: 'world-hook-' + S.readerWorld, html: '<section class="scene rv rd-prose world-hook"><p>' + (selectedGuide() === 'male' ? '' : esc(S.name || '당신') + (S.name ? '님, ' : ', ')) + esc(intro[0]) + '</p><p class="lead"><strong>' + esc(intro[1]) + '</strong></p></section>' };
          h += secWrap(sceneHtml(c, opening, -1), opening, c, ci);
        }
      }
      if (c.actTransition) h += actHeadHtml(c, ci);
      var main='', extra='';
      c.scenes.forEach(function(s,k){ var html=secWrap(sceneHtml(c,s,k),s,c,ci); if((c.readingSupplementary || s.readingSupplementary) && !s.readingInline) extra+=html; else main+=html; });
      if(extra) main+='<details class="reading-supplement" style="margin:16px auto;max-width:720px;padding:16px"><summary>더 깊이 읽기 · '+esc(c.originalTitle || c.title)+'</summary>'+extra+'</details>';
      if(c.readingCore)main+='<section class="scene rd-prose"><p>이 장의 풀이가 어땠나요?</p>'+[['helpful','도움이 됨'],['specific','구체적임'],['unclear','근거·설명이 부족함']].map(function(r){return '<button type="button" class="chipbtn" data-reading-feedback="'+r[0]+'">'+r[1]+'</button>';}).join('')+'<p role="status" data-feedback-status></p></section>';
      if (S.readerWorld && R.DeepAsk && R.DeepAsk.offered(S.readerWorld) && S.wmap && S.wmap.by && ci === R.DeepAsk.anchorFor(S.wmap.by[S.readerWorld])) { // 주제별 풀이 끝의 "마지막 질문"(타로·주역 탭, 선택·건너뛰기 가능)
        var dkScene = { sceneType: 'life', sceneId: 'deep-ask-' + S.readerWorld, episode: true, html: '<section class="scene rv rd-react">' + R.DeepAsk.html(S.readerWorld) + '</section>' };
        main += secWrap(sceneHtml(c, dkScene, -1), dkScene, c, ci); T('deep_ask_shown', { world: S.readerWorld });
      }
      h += (c.legacyIds || []).filter(function(id){return id!==c.id;}).map(function(id){return '<span id="ch-'+esc(id)+'" aria-hidden="true"></span>';}).join('');
      h += '<article class="chap" id="ch-' + esc(c.id) + '" data-ch="' + ci + '" aria-label="' + esc(c.title) + '">' + main + '</article>';
    });
    // 2026-11-09 장 위 '원국 계산 기준'(합·조후 보정) 안내 상자는 읽는 흐름을 끊어 보이지 않게 한다. 계산값(S.sd.elementAdjustments)은 그대로 쓴다.
    if(R.SealReader)R.SealReader.unmountBook($('#chapter'));if(R.SealReader)$('#chapter').querySelectorAll('.chap').forEach(function(a){R.SealReader.unmount(a);});if(R.ReadingMedia)R.ReadingMedia.unmount($('#chapter'));$('#chapter').innerHTML = h; swWatch(); if(R.SealReader)S.rep.chapters.forEach(function(c,ci){var a=document.getElementById('ch-'+c.id);if(a)mountSeal(a,c,ci);}); if(R.SealReader)mountSealBook(); chapterTags(); linkBasisReferences($('#chapter')); try { emphasize($('#chapter')); } catch (e) { /* 강조가 실패해도 본문은 그대로 */ }
    rep.chapters.forEach(function (c) { if (c.kind === 'monthly') { var cur = (c.items || []).findIndex(function (x) { return x.isNow; }); moDetail(c, Math.max(0, cur)); } });
  }
  function openDoc(start, o) {
    o = o || {}; if (S.mv) { S.mv.destroy(); S.mv = null; } if (S.watch) { S.watch.destroy(); S.watch = null; }
    $('#barTot').textContent = S.rep.chapters.length; S.idx = start || 0; S.cur = false; buildDoc(); watchVideos(); txApplyDoc(); document.title = '運路 · 만트라 사주 무빙툰';
    if (R.CinemaRender) S.watch = R.CinemaRender.watch($('#chapter'), { reduce: reduce }); // 그래프 막대가 처음 한 번만 짧게 자란다
    window.scrollTo(0, 0); mountReading(o.autoStart !== false); gotoChapter(start || 0, true, false);
  }
  function mountReading(auto) {
    if(R.ReadingMedia)R.ReadingMedia.mount($('#chapter'),{reduce:reduce,saveData:saveData});
    S.mv = R.Reading.mount($('#chapter'), { flow: Object.assign({}, S.pack && S.pack.flow, { playbackRate: playbackRate(), auto:R.SealReader?false:undefined }), reduce: reduce, saveData: saveData, bgList: S.bg, autoStart: R.SealReader?false:auto, bgm: R.Bgm && R.Bgm.has() ? R.Bgm : null, onSection: onSection, onEnd: onDocEnd, canAdvance: function(sec){var c=S.rep.chapters[+sec.dataset.ch];return !c || !c.readingDeferred || !!c.readingWarning;},
      onProgress: function (fr) { $('#progFill').style.width = Math.round(fr * 1000) / 10 + '%'; $('#prog').setAttribute('aria-valuenow', String(Math.round(fr * 100))); } });
  }
  function resumeReader() { view('reader'); S.view = 'reader'; if (EXPLORE) renderStrip(); mountReading(false); window.scrollTo(0, S.scroll.doc || 0); if (S.mv) S.mv.measure(); }
  function gotoChapter(i, instant, resume) {
    i = mergeHostIndex(i);
    pinTo(i);
    if(R.FullReading && S.rep.chapters[i])R.FullReading.prioritize(S.rep.chapters[i].id);
    if (S.readerWorld && S.wmap && S.wmap.idx[i] && S.wmap.idx[i] !== S.readerWorld) { enterFromHome(i); return; }
    var el = $('#chapter .chap[data-ch="' + i + '"]'); if (!el || !S.mv) return;enterChapter(S.rep.chapters[i],i);if(R.SealReader&&el.querySelector('.seal-gate,h2')){S.mv.pause();el.querySelector('.seal-gate,h2').scrollIntoView({block:'start',behavior:instant||reduce||R.SealReader.focus?'auto':'smooth'});}else S.mv.gotoEl(el, instant, resume);
  }
  function onSection(sec) { // 현재 읽고 있는 섹션이 바뀔 때(자동 진행·직접 스크롤 모두)
    var ci = +sec.dataset.ch, c = S.rep.chapters[ci]; if (!c) return;
    if(pinned()!=null&&ci!==pinned())return;
    if (ci !== S.idx || !S.cur) enterChapter(c, ci);
    if (!(R.SealReader&&c.readingCore) && sec.classList.contains('s-end') && !c.readingDeferred && !S.ended[c.id]) { S.ended[c.id] = 1; T('chapter_completed', { chapter: c.id }); checkUnlock(); if (EXPLORE) { xpSave(); if (c.id === 'c-char' && !S.homeShown && !S.readerWorld) { S.homeShown = 1; setTimeout(function () { if(S.view!=='reader'||S.readerWorld||!S.rep.chapters[S.idx]||S.rep.chapters[S.idx].id!==c.id)return; if (S.mv) S.mv.pause(); showHome(); }, 900); } } }
  }
  // 장 합치기: 묶음에 든 장(part)이면 대표 장 번호로 바꾼다. 대표 장을 보일 때 part 들도 함께 보이게 표시한다.
  function mergeHostIndex(i){var c=S.rep&&S.rep.chapters[i];if(!c||!c.mergedInto)return i;var h=S.rep.chapters.findIndex(function(x){return x.id===c.mergedInto;});return h>=0?h:i;}
  function markMergeGroup(c){var host=document.getElementById('ch-'+c.id);document.querySelectorAll('#chapter .chap.chap-host,#chapter .chap.chap-part').forEach(function(a){a.classList.remove('chap-host','chap-part','chap-last');});var parts=c.mergedParts||[];if(!parts.length||!host)return;host.classList.add('chap-host');parts.forEach(function(id,k){var a=document.getElementById('ch-'+id);if(a){a.classList.add('chap-part','is-current');if(k===parts.length-1)a.classList.add('chap-last');}});}
  function enterChapter(c, ci) {
    if (c && c.mergedInto) { var hi = mergeHostIndex(ci); if (hi !== ci) { if (ci !== S.idx && hi === S.idx && S.cur) return; c = S.rep.chapters[hi]; ci = hi; } }
    // 잠긴 장으로 넘어가려 하면 구매 창을 띄우고, 화면은 지금 장에 그대로 둔다(첫 장 다음에서 멈춤)
    if (R.Paywall && !PREVIEW && R.Paywall.lockOf(c)) { if (!document.getElementById('pw-sheet')) R.Paywall.show(c, { worldName: paywallWorldName(ci), who: S.name, onClose: function () { showHome(S.wmap && S.wmap.idx[ci]); } }); return; }
    if (S.pin) { if (Date.now() < S.pin.until && ci !== S.pin.idx) return; if(Date.now()>=S.pin.until)S.pin=null; } // 이동 중 앞·뒤 챕터 감지가 선택을 덮어쓰지 않게 한다.
    var rep = S.rep, n = rep.chapters.length, prev = S.cur ? rep.chapters[S.idx] : null, act = rep.acts.filter(function (a) { return a.id === c.act; })[0] || {}; S.idx = ci; S.cur = true; if(R.FullReading && R.FullReading.prioritize){(c.mergedParts||[]).slice().reverse().forEach(function(id){R.FullReading.prioritize(id);});R.FullReading.prioritize(c.id);}
    if(S.wmap){S.sealTopicLast=S.sealTopicLast||{};S.sealTopicLast[S.wmap.idx[ci]]=ci;}barLabel(ci); saveReadingSession(c.id);if(R.SealReader)mountSealBook();
    if(R.SealReader&&R.SealReader.focus&&prev!==c){R.SealReader.focus($('#chapter'),ci);markMergeGroup(c);if(S.mv&&S.mv.measure)S.mv.measure();}   // 한 번에 한 장만 보이게(2026-11-06 읽기 흐름 정리)
    if (prev && prev.act !== c.act && !S.visited[c.id]) { T('act_completed', { act: prev.act }); var a = rep.acts.filter(function (x) { return x.id === prev.act; })[0]; }
    if (!S.visited[c.id]) { S.visited[c.id] = 1; T('chapter_viewed', { chapter: c.id, act: c.act, no: c.no }); if ((c.base || c.id) === 'c19') T('remedy_viewed', {}); if (c.kind === 'summary') T('action_plan_viewed', {}); }
    if (R.Bgm && R.Bgm.has()) { var mo = c.scenes.filter(function (s) { return s.sceneType === 'insight' || s.sceneType === 'chapterIntro'; })[0]; R.Bgm.play(mo ? R.Cinema.resolve(mo, layersOf(mo)).bgmMood : 'minimal'); } // 챕터 분위기에 맞는 BGM
    checkUnlock(); ss('mt_v2_idx', String(ci)); if (EXPLORE) { xpSave(); renderStrip(); }
  }
  function onDocEnd() { if (S.readerWorld) { if(S.mv)S.mv.pause();toast('이 주제의 끝입니다. 읽던 화면을 유지합니다.');return; } if (!PREVIEW) endingCinema(finalView); } // 주제를 마치면 해당 세계로, 종합 문서는 엔딩으로
  // 문서 안 클릭·체크 처리(한 번만 등록). 어느 챕터의 것인지는 가장 가까운 .chap 에서 읽는다.
  (function () { var root = $('#chapter'), chOf = function (el) { var a = el.closest('.chap'); return S.rep.chapters[a ? +a.dataset.ch : S.idx]; };
    root.addEventListener('toggle',function(e){if(!e.target.matches('details')||!S.mv)return;if(e.target.open)S.mv.pause();S.mv.measure();},true);
    root.addEventListener('click', function (e) {
      var c = chOf(e.target);
      if(e.target.closest('[data-reading-retry]')){if(R.FullReading && R.FullReading.retry)R.FullReading.retry(c.id);return;}
      var ctu=e.target.closest('[data-ct-unlock]');if(ctu){if(R.Paywall&&S.rep){var tch=S.rep.chapters.filter(function(x){return (x.editorialContractId||x.id)===ctu.getAttribute('data-ct-unlock');})[0];if(tch){try{if(window.mtGa)window.mtGa('tease_unlock_click',{chapter:ctu.getAttribute('data-ct-unlock')});}catch(_){}R.Paywall.show(tch,{worldName:paywallWorldName(S.rep.chapters.indexOf(tch)),who:S.name});}}return;}
      if(e.target.closest('[data-reading-unlock]')){if(R.Paywall&&c){var li=S.rep.chapters.indexOf(c);if(!R.Paywall.show(c,{worldName:paywallWorldName(li),who:S.name})&&R.FullReading&&R.FullReading.unlock)R.FullReading.unlock([c.id],c.id);}return;}
      var feedback=e.target.closest('[data-reading-feedback]');if(feedback){T('chapter_feedback',{chapter:c.id,answer:feedback.dataset.readingFeedback});feedback.parentNode.querySelector('[data-feedback-status]').textContent='의견을 남겼습니다. 수집이 켜진 경우에만 익명 집계됩니다.';return;}
      var dkOpt = { sd: S.sd, onPause: function () { if (S.mv) S.mv.pause(); }, onMeasure: function () { if (S.mv) S.mv.measure(); }, onContinue: function () { var w = e.target.closest && e.target.closest('.rd-deep'); if (w) w.dataset.completed = '1'; if (S.mv) { S.mv.measure(); S.mv.play(); } }, onTrack: function (n, p) { T(n, p); } };
      if (R.DeepAsk && R.DeepAsk.handleClick(e.target, dkOpt)) return;
      if (R.IchingCard && R.IchingCard.handleClick(e.target, dkOpt)) return;
      if (R.ReadingAnswer && R.ReadingAnswer.handleClick(e.target, { sd: S.sd, onPause: function () { if (S.mv) S.mv.pause(); }, onMeasure: function () { if (S.mv) S.mv.measure(); }, onContinue: function () { if (S.mv) S.mv.play(); }, onChoice: function (topic, choice) { T('reading_question_selected', { topic: topic, choice: choice }); } })) return;
      var mo = e.target.closest('[data-mo]'); if (mo) { $$('.mo.sel', root).forEach(function (x) { x.classList.remove('sel'); x.style.borderColor = ''; }); mo.style.borderColor = 'var(--gold)'; moDetail(c, +mo.dataset.mo); return; }
      var vd = e.target.closest('[data-vd]'); if (vd) { var rp = vd.closest('.scene').querySelector('.vd-reply'); $$('[data-vd]', vd.parentNode).forEach(function (x) { x.setAttribute('aria-pressed', String(x === vd)); x.style.borderColor = x === vd ? 'var(--gold)' : ''; }); if (rp) rp.textContent = rp.getAttribute('data-' + vd.dataset.vd) || ''; T('verdict_answer', { chapter: c.id, answer: vd.dataset.vd }); if (S.mv) S.mv.choiceMade(); return; }
      var cta = e.target.closest('[data-cta]'); if (cta) { T('compatibility_cta_clicked', { chapter: c.id }); toast('두 사람의 궁합은 곧 열립니다. 조금만 기다려 주세요.'); }
      if (e.target.id === 'finishBtn') { if (S.mv) S.mv.pause(); endingCinema(finalView); }
    });
    root.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-chk'); if (k) ss(k, e.target.checked ? '1' : '0'); });
  })();

  // PDF 해금: 관리자 requiredCompletionRate(챕터 방문 비율) 또는 기본값(최종 챕터 도달)
  function checkUnlock() {
    if (S.pdfUnlocked) return; var vis = S.rep.chapters.filter(function (c) { return !c.mergedInto; }), n = vis.length, rate = S.pack && S.pack.cfg && S.pack.cfg.project && S.pack.cfg.project.requiredCompletionRate; if (rate == null) rate = S.pack && S.pack.scoring && S.pack.scoring.requiredCompletionRate; var visited = vis.filter(function (c) { return S.visited[c.id]; }).length;
    var ok = rate != null ? visited / n >= rate : !!(vis[n - 1] && S.visited[vis[n - 1].id]);
    if (ok) { S.pdfUnlocked = true; T('pdf_unlocked', {}); }
  }

  /* ── 5. 최종 화면 ──────────────────────────────────────────────────────── */
  function finalView() {
    view('final'); funnel('movingtoon_complete'); T('report_completed', { viewed: Object.keys(S.visited).length }); checkUnlock();
    var rep = S.rep, a4 = rep.acts[rep.acts.length - 1], steps = rep.plan.strategy;
    $('#v-final').innerHTML = '<div class="fin"><p class="kicker">運路</p><h2>' + (S.name ? esc(S.name) + '에게는,<br>' + esc(S.name) + "때가 있습니다." : "모든 사람에게는,<br>자신에게 맞는 때가 있습니다.") + '</h2><p>' + rep.chapters.filter(function (c) { return !c.mergedInto; }).length + "개의 챕터를 살펴봤습니다.<br>타고난 특징부터 운의 흐름,<br>일상에서 시도할 행동까지 정리했습니다.</p>" +
      '<div class="cap" style="margin-top:28px">다음 장면의 전략</div><div class="strategy">' + steps.map(function (x, i) { return (i ? '<i aria-hidden="true">→</i>' : '') + '<b>' + esc(x.label) + '</b>'; }).join('') + '</div>' +
      '<div class="btns"><button type="button" class="btn gold big" id="fShare">공유 카드 만들기</button><button type="button" class="btn" id="fCompat">궁합 볼 사람 추가하기</button><button type="button" class="btn" id="fBack">리포트 다시 보기</button></div>' + '<p class="fine">사주는 참고용 콘텐츠이며 미래를 단정하지 않습니다.</p></div>';
    if (EXPLORE) { var bk = $('#fBack'), mp = document.createElement('button'); mp.type = 'button'; mp.className = 'btn big'; mp.id = 'fMap'; mp.textContent = '다른 주제 보기'; bk.parentNode.insertBefore(mp, bk); mp.onclick = function () { showHome(); }; }
    $('#fBack').onclick = function () { resumeReader(); };
    $('#fCompat').onclick = function () { T('compatibility_cta_clicked', { chapter: 'final' }); toast('두 사람의 궁합은 곧 열립니다.'); };
    $('#fShare').onclick = function () { var C = R.ShareCard; if (C && C.create) { T('share_clicked', {}); C.create(S.repPdf || S.rep, S.sd, S.awk).then(function () { T('share_card_created', {}); }).catch(function (e) { toast(e.message || '카드를 만들지 못했습니다.'); }); } else toast('공유 카드는 곧 제공됩니다.'); };
  }

  /* ── 6. 상단 바·챕터 목록·스와이프·키보드 ────────────────────────────────── */
  var dr = $('#drawer'), drPick = false;
  $('#barBtn').onclick = function () {
    var rep = S.rep, h = '', act = 0; drPick = false; S.drWas = !!(S.mv && S.mv.state() === 'PLAYING'); if (S.drWas) S.mv.pause();
    var item = function (c, i, no) { return '<li><button type="button" data-go="' + i + '"' + (i === S.idx ? ' class="cur" aria-current="true"' : '') + '><span>' + String(no == null ? c.no : no).padStart(2, '0') + ' ' + esc(c.title) + '</span><small>' + (S.ended[c.id] ? '읽음' : '') + '</small></button></li>'; };
    if(rep.editorialTopics && rep.editorialTopics.length){
      rep.editorialTopics.filter(function(t){return t.enabled;}).sort(function(a,b){return a.order-b.order;}).forEach(function(t){var matches=rep.chapters.map(function(c,i){return {c:c,i:i};}).filter(function(x){return x.c.editorialTopicId===t.id;});if(!matches.length)return;h+='<li class="act">'+esc(t.title)+'</li>';matches.forEach(function(x,k){h+=item(x.c,x.i,k+1);});});
      var rest=rep.chapters.map(function(c,i){return {c:c,i:i};}).filter(function(x){return !x.c.editorialTopicId;});if(rest.length){h+='<li class="act">기존 추가 콘텐츠</li>';rest.forEach(function(x){h+=item(x.c,x.i);});}
    } else if (EXPLORE && S.wmap && S.wmap.by) { // 세계별로 묶는다: 사용자가 길을 찾는 분류와 같게(옛 막 이름은 쓰지 않는다)
      (S.wmap.list || []).forEach(function (w) { var idxs = S.wmap.by[w.id]; if (!idxs || !idxs.length) return; h += '<li class="act">' + esc((w.icon ? w.icon + ' ' : '') + (w.name || '')) + '</li>'; idxs.forEach(function (i, k) { h += item(rep.chapters[i], i, k + 1); }); });
    } else rep.chapters.forEach(function (c, i) { if (c.act !== act) { act = c.act; var a = rep.acts.filter(function (x) { return x.id === act; })[0] || {}; h += '<li class="act">' + esc(a.roman || '') + ' · ' + esc(a.title || '') + '</li>'; }
      h += item(c, i); });
    $('#drHome').hidden = !EXPLORE; $('#drList').innerHTML = h; dr.showModal();
  };
  $('#drList').onclick = function (e) { var b = e.target.closest('[data-go]'); if (!b) return; drPick = true; dr.close(); gotoChapter(+b.dataset.go, false, S.drWas); }; // 어느 챕터든 바로 갈 수 있다(모두 하나의 문서)
  $('#drClose').onclick = function () { dr.close(); };
  $('#drHome').onclick = function () { drPick = true; dr.close(); if (S.mv) S.mv.pause(); showHome(); };
  dr.addEventListener('click', function (e) { if (e.target === dr) dr.close(); });
  dr.addEventListener('close', function () { if (!drPick && S.drWas && S.mv) S.mv.play(); });

  /* QA 편의: ?qa=1990-05-15,14:30,M 로 입력 없이 바로 시작(개인정보를 서버로 보내지 않는다) */
  var qa = /[?&](?:qa|map)=([^&]+)/.exec(location.search);
  if (qa) { var p = decodeURIComponent(qa[1]).split(','), d = (p[0] || '').split('-'); if (d.length === 3 && window.Manse) { F.year.value = +d[0]; F.month.value = +d[1]; F.day.value = +d[2]; if (p[1]) F.time.value = p[1]; F.gender.value = p[2] === 'F' ? 'F' : 'M'; setTimeout(function () { F.requestSubmit(); }, 50); } }

  /* /report/ 스토리 페이지에서 넘어온 입력(sessionStorage, 서버 전송 없음): 폼을 건너뛰고 바로 시작한다. 한 번 쓰면 지운다. */
  (function handoff() {
    var raw = sg('mt_v2_input');
    if (!raw) { try {
      var navigation = performance.getEntriesByType('navigation')[0], restored = sg('mt_v2_restore');
      if (navigation && (navigation.type === 'reload' || navigation.type === 'back_forward') && restored && JSON.parse(restored).scope === location.search) raw = restored;
    } catch (e) { } }
    var isAdmin = false; try { isAdmin = !!sessionStorage.getItem('mt_pw'); } catch (e) { }
    if (!raw && !PREVIEW && !isAdmin && !/[?&](preview|qa|map|mantraFlags|explore|flow|pay|paymentKey|paymentId|orderId|txId|code)=/.test(location.search)) { location.replace('/report/#/timeline'); return; }   // 2026-12-04: 넘겨받은 입력 없이 직접 열면 옛 생년월일시 입력 화면 대신 운명의 타임라인
    if (!raw || !window.Manse) { document.documentElement.classList.remove('v2-handoff'); return; } try { sessionStorage.removeItem('mt_v2_input'); } catch (e) { }
    try { var h = JSON.parse(raw), ch = window.Manse.compute(h.inp); S.ch = ch; S.name = String(h.name || '').slice(0, 20); S.interest = h.interest || ''; S.realityContext=R.Editorial?R.Editorial.cleanContext(h.realityContext):{}; S.guide = h.guide; S.guideResume = h.resumeChapter || null; S.payResume = h.resumeChapter || null; setTimeout(function () { start(ch, h.inp.gender); }, 0); } catch (e) { /* 입력이 올바르지 않으면 폼을 그대로 보여 준다 */ document.documentElement.classList.remove('v2-handoff'); }
  })();
  window.addEventListener('mantra:guide-change', function (e) {
    S.guide = e.detail.guide;
    if (!S.ch || PREVIEW) return;
    // 기존 문장을 섞어 재사용하지 않고 선택 안내자의 캐시/풀이로 다시 연다.
    var c = S.rep && S.rep.chapters[S.idx];
    try {
      sessionStorage.setItem('mt_v2_input', JSON.stringify({ inp: S.ch.input, name: S.name, interest: S.interest || '', realityContext:S.realityContext || {}, guide: S.guide, resumeChapter: c && c.id }));
      location.reload();
    } catch (err) { toast('안내자는 저장했습니다. 다음 진입부터 적용됩니다.'); }
  });

  /* ── 글자(자막) 스타일: [data-tx="역할"] 글자마다 글씨체·크기·색·정렬·위치·등장/사라짐 효과·나타나는/사라지는 시기를 적용한다 ──
     값은 관리자(조합 테스트 → 글자 편집)에서 정하고 content.textStyles 로 저장된다. 챕터별 값이 전체 값 위에 덮어쓴다. */
  var TSX = R.TextStyle, txTimers = [], txObs = null;
  S.ts = { all: {}, chapters: {} };
  function txClear() { txTimers.forEach(clearTimeout); txTimers = []; if (txObs) { txObs.disconnect(); txObs = null; } }
  function splitLettersTx(box) { // 글자를 단어(.w) > 글자(.lt) span 으로 쪼갠다(태그 구조 유지)
    var idx = 0, w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [], n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var frag = document.createDocumentFragment();
      String(t.nodeValue).split(/(\s+)/).forEach(function (part) {
        if (!part) return; if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        var word = document.createElement('span'); word.className = 'w';
        part.split('').forEach(function (ch) { var s = document.createElement('span'); s.className = 'lt'; s.style.setProperty('--i', idx++); s.textContent = ch; word.appendChild(s); });
        frag.appendChild(word);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }
  function splitSeqTx(box) { // 줄바꿈(<br>)마다 한 줄씩 .sq 로 감싼다 → 줄이 차례로 나타난다. 줄이 하나뿐이면 0
    var parts = box.innerHTML.split(/<br\s*\/?>/i).filter(function (p) { return p.replace(/<[^>]*>|&nbsp;/g, '').trim(); });
    if (parts.length < 2) return 0;
    box.innerHTML = parts.map(function (p, i) { return '<span class="sq" style="--sq:' + i + '">' + p + '</span>'; }).join(''); return parts.length;
  }
  function txPlain(el) { // 지금 화면에 쓰인 원래 문장(관리자 편집창의 "현재 문장 가져오기"용)
    var d = document.createElement('div'); d.innerHTML = (el._orig != null ? el._orig : el.innerHTML).replace(/<br\s*\/?>/gi, '\n').replace(/<\/span>\s*<span/gi, '</span> <span'); return d.textContent.trim();
  }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function txDeco(el, inner, st) { // 글자 테두리·그림자·빛번짐·배경 상자·상자 테두리·투명도
    inner.style.cssText = ''; el.classList.remove('tx-box'); var hx = function (v, d) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d; }; // 입력 중인 불완전한 색은 기본색으로
    st = Object.assign({}, st, { strokeC: hx(st.strokeC, '#000000'), shC: hx(st.shC, '#000000'), glowC: hx(st.glowC, '#FFD27A'), bgC: hx(st.bgC, ''), bdC: hx(st.bdC, '#CDB27A') });
    if (st.strokeW) { el.style.webkitTextStroke = st.strokeW + 'px ' + st.strokeC; el.style.paintOrder = 'stroke fill'; }
    var sh = []; if (st.shX || st.shY || st.shB) sh.push((st.shX || 0) + 'px ' + (st.shY || 0) + 'px ' + (st.shB || 0) + 'px ' + st.shC);
    if (st.glowB) { var g = st.glowC; sh.push('0 0 ' + st.glowB + 'px ' + g, '0 0 ' + Math.round(st.glowB * 2) + 'px ' + g); }
    if (sh.length) el.style.textShadow = sh.join(', ');
    if (st.opacity) el.style.opacity = st.opacity;
    var box = st.bgC && (st.bgA == null || st.bgA > 0) || st.bdW; // 배경색이 있거나 상자 테두리가 있으면 상자를 만든다
    if (box) {
      el.classList.add('tx-box'); if (st.bgC) inner.style.background = rgba(st.bgC, st.bgA == null ? 0.6 : st.bgA);
      inner.style.padding = (st.padY != null ? st.padY : 8) + 'px ' + (st.padX != null ? st.padX : 16) + 'px'; if (st.radius) inner.style.borderRadius = st.radius + 'px';
      if (st.bdW) inner.style.border = st.bdW + 'px ' + (st.bdS || 'solid') + ' ' + st.bdC;
    }
  }
  // 글자는 움직이지 않는다(저장된 in·out·loop·seq·hold 값은 지우지 않고 그리기에서만 무시한다)
  var MOTION_KEYS = ['in', 'inSpeed', 'inDelay', 'hold', 'out', 'outSpeed', 'loop', 'loopSpeed', 'seq', 'seqGap'];
  function still(st) { var o = Object.assign({}, st || {}); MOTION_KEYS.forEach(function (k) { delete o[k]; }); return o; }
  var TX_PROPS = ['fontFamily', 'fontSize', 'color', 'fontWeight', 'textAlign', 'letterSpacing', 'lineHeight', 'position', 'left', 'top', 'webkitTextStroke', 'paintOrder', 'textShadow', 'opacity'];
  function txStyle(el, st, immediate) {
    var inner = el.querySelector(':scope > .tx-i');
    if (!inner) { el._orig = el.innerHTML; inner = document.createElement('span'); inner.className = 'tx-i'; inner.innerHTML = el._orig; el.innerHTML = ''; el.appendChild(inner); }
    else { inner.innerHTML = el._orig; inner.className = 'tx-i'; }
    el.className = el.className.split(/\s+/).filter(function (c) { return c.indexOf('tx-') !== 0 || c === 'tx-sel'; }).join(' ');
    TX_PROPS.forEach(function (p) { el.style[p] = ''; }); ['--tx-id', '--tx-il', '--tx-od', '--tx-ls', '--tx-sh'].forEach(function (v) { el.style.removeProperty(v); });
    el._txGo = null;
    st = still(st); var SF = window.StoryFonts;
    if (st.font) { var ff = st.font === 'sans' ? 'var(--f-sans)' : st.font === 'serif' ? 'var(--f-serif)' : (SF && SF.css(st.font)); if (ff) { if (SF) SF.ensure(st.font); el.style.fontFamily = ff; } }
    var size = window.innerWidth <= 700 && st.sizeM ? st.sizeM : st.size; if (size) el.style.fontSize = size + 'px';
    if (st.color) el.style.color = st.color; if (st.weight) el.style.fontWeight = st.weight; if (st.align) el.style.textAlign = st.align;
    if (st.spacing != null) el.style.letterSpacing = st.spacing + 'px'; if (st.line) el.style.lineHeight = st.line;
    if (st.x || st.y) { el.style.position = 'relative'; el.style.left = (st.x || 0) + 'vw'; el.style.top = (st.y || 0) + 'svh'; }
    txDeco(el, inner, st);
    if (st.loop) { el.classList.add('tx-an-' + st.loop); el.style.setProperty('--tx-ls', (st.loopSpeed || 6) + 's'); el.style.setProperty('--tx-sh', getComputedStyle(el).color); }
    if (st.text) inner.innerHTML = esc(st.text).replace(/\n/g, '<br>'); // 관리자가 직접 쓴 문장(줄바꿈 유지)
    var seqN = st.seq ? splitSeqTx(inner) : 0, gap = +st.seqGap || 1;
    if (seqN) { el.classList.add('tx-seq'); el.style.setProperty('--tx-gap', gap + 's'); }
    var inFx = seqN ? (st.in === 'letters' ? 'rise' : (st.in || 'fade')) : (st.in || (+st.inDelay > 0 ? 'fade' : '')), delay = +st.inDelay || 0, dur = st.inSpeed || (st.in ? 0.9 : 0.4), hold = +st.hold || 0, extra = seqN ? (seqN - 1) * gap : 0;
    el.style.setProperty('--tx-id', dur + 's'); el.style.setProperty('--tx-il', delay + 's'); el.style.setProperty('--tx-od', (st.outSpeed || 0.8) + 's');
    if (!inFx && !hold) return; // 효과·시기 설정이 없으면 그대로 보인다
    if (inFx) el.classList.add('tx-in-' + inFx); if (inFx === 'letters') splitLettersTx(inner);
    el.classList.add('tx-pend');
    el._txGo = function () { // 들어왔을 때 재생: 지연 → 나타남 → (hold 초 뒤) 사라짐
      el.classList.remove('tx-pend', 'tx-out'); [].slice.call(el.classList).forEach(function (c) { if (c.indexOf('tx-ot-') === 0) el.classList.remove(c); });
      void el.offsetWidth; el.classList.add('tx-go');
      if (hold > 0) txTimers.push(setTimeout(function () { el.classList.add('tx-out', 'tx-ot-' + (st.out || 'fade')); }, (delay + extra + dur + hold) * 1000));
    };
    if (immediate) txTimers.push(setTimeout(function () { el._txGo(); }, 30));
  }
  function txApply(scope, cid, immediate) {
    txClear(); var els = [].slice.call((scope || document).querySelectorAll('[data-tx]')), roles = [];
    els.forEach(function (el) { roles.push(el.getAttribute('data-tx')); txStyle(el, TSX.resolve(S.ts, cid, el.getAttribute('data-tx')), immediate); });
    if (!immediate) { // 화면에 들어오면 재생
      var pend = els.filter(function (e) { return e._txGo; });
      if (pend.length) { txObs = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.target._txGo && !e.target.classList.contains('tx-go')) e.target._txGo(); }); }, { threshold: 0.3 }); pend.forEach(function (e) { txObs.observe(e); }); setTimeout(function () { pend.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && !e.classList.contains('tx-go') && e._txGo) e._txGo(); }); }, 120); }
    }
    if (PREVIEW && window.parent !== window) window.parent.postMessage({ type: 'mt-v2-txlist', cid: cid, roles: roles }, location.origin);
  }
  function txApplyDoc() { // 문서 전체: 챕터마다 그 챕터의 글자 스타일을 적용한다
    txClear(); var roles = {};
    $$('#chapter .chap').forEach(function (art) {
      var c = S.rep.chapters[+art.dataset.ch]; roles[c.id] = [];
      $$('[data-tx]', art).forEach(function (el) { var r = el.getAttribute('data-tx'); roles[c.id].push(r); txStyle(el, TSX.resolve(S.ts, c.id, r), true); });
    });
    if (PREVIEW && window.parent !== window) { var cid = txCid(); window.parent.postMessage({ type: 'mt-v2-txlist', cid: cid, roles: roles[cid] || [] }, location.origin); }
  }
  var txCid = function () { return S.rep && S.rep.chapters[S.idx] ? S.rep.chapters[S.idx].id : '_'; };
  function txReapply() { if ($('#app').dataset.view === 'awk') txApply($('#awkCap'), '_', true); else txApplyDoc(); }
  if (PREVIEW) { // 관리자 미리보기: 글자를 누르면 선택·끌어서 위치 이동, 관리자에서 값이 바뀌면 바로 반영
    var txDrag = null, txSel = null;
    var txPost = function (o) { if (window.parent !== window) window.parent.postMessage(o, location.origin); };
    var txSelect = function (el) { if (txSel) txSel.classList.remove('tx-sel'); txSel = el; if (el) { el.classList.add('tx-sel'); txPost({ type: 'mt-v2-tx', orig: txPlain(el), role: el.getAttribute('data-tx'), cid: $('#app').dataset.view === 'awk' ? '_' : txCid() }); } else txPost({ type: 'mt-v2-tx', role: null }); };
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('[data-tx]');
      if (!el) { if (!(e.target.closest && e.target.closest('#bar, #drawer, button'))) txSelect(null); return; }
      txSelect(el); var cs = TSX.resolve(S.ts, $('#app').dataset.view === 'awk' ? '_' : txCid(), el.getAttribute('data-tx')); txDrag = { el: el, x: e.clientX, y: e.clientY, sx: cs.x || 0, sy: cs.y || 0, moved: false }; e.preventDefault();
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (!txDrag) return; var dx = e.clientX - txDrag.x, dy = e.clientY - txDrag.y; if (!txDrag.moved && Math.abs(dx) + Math.abs(dy) < 5) return; txDrag.moved = true;
      txDrag.cx = Math.round((txDrag.sx + dx / innerWidth * 100) * 10) / 10; txDrag.cy = Math.round((txDrag.sy + dy / innerHeight * 100) * 10) / 10;
      txDrag.el.style.position = 'relative'; txDrag.el.style.left = txDrag.cx + 'vw'; txDrag.el.style.top = txDrag.cy + 'svh';
    }, true);
    document.addEventListener('pointerup', function () { if (txDrag && txDrag.moved) txPost({ type: 'mt-v2-txmove', role: txDrag.el.getAttribute('data-tx'), cid: $('#app').dataset.view === 'awk' ? '_' : txCid(), x: txDrag.cx, y: txDrag.cy }); txDrag = null; }, true);
    window.addEventListener('message', function (e) {
      var m = e.data; if (e.origin !== location.origin || !m) return;
      if (m.type === 'mt-v2-textstyle') { S.ts = m.ts || { all: {}, chapters: {} }; if (S.rep || $('#app').dataset.view === 'awk') { txReapply(); if (m.replay) $$('[data-tx]').forEach(function (el) { if (el._txGo) { el.classList.remove('tx-go', 'tx-out'); el.classList.add('tx-pend'); setTimeout(function () { el._txGo && el._txGo(); }, 60); } }); } }
      else if (m.type === 'mt-v2-txselect') { var el = document.querySelector('[data-tx="' + m.role + '"]'); if (el) { txSelect(el); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
    });
  }

  /* ── 관리자 미리보기(?preview=1): 저장 전 콘텐츠를 postMessage 로 받아 같은 화면 그대로 그린다. 추적·localStorage·AI 호출은 하지 않는다. ── */
  if (PREVIEW) {
    document.documentElement.classList.add('pv'); view('load'); $('#loadText').textContent = '미리보기를 기다리는 중…';
    window.addEventListener('message', function (e) {
      var m = e.data; if (e.origin !== location.origin || !m || m.type !== 'mt-v2-preview') return;
      try {
        var ch = window.Manse.compute(m.input); S.sd = R.SajuData.build(ch, { now: m.now || Date.now() }); S.name = m.name || ''; S.media = m.media || [];
        S.pack = R.Compose.fromSaved(m.content, S.media, m.project || 'full'); S.ts = S.pack.textStyles; S.rep = R.Compose.build(S.sd, S.pack.lib, S.pack.cfg, { name: S.name }); S.awk = { video: (m.awk && m.awk.video) || null, ilgan: (m.awk && m.awk.ilgan) || null, fallback: (m.awk && m.awk.fallback) || null, textOnly: !!(m.awk && m.awk.textOnly) }; S.visited = {}; S.ended = {};
        if (m.chapter === 'ilgan') { ilganStage(function () { }); return; }
        if (m.chapter === 'awakening') { ijuStage(function () { }); return; }
        if (m.chapter === 'prologue') { S.birth = birthOf(ch); playCinema(prologueScenes().scenes, function () { }, '프롤로그'); return; }
        if (m.chapter === 'ending') { playCinema(withCopy(R.Translator.ending(S.sd, S.name, R.Narrator.heroVars(S.sd, S.name))), function () { }, '엔딩'); return; }
        var i = Math.max(0, S.rep.chapters.map(function (c) { return c.id; }).indexOf(m.chapter)); view('reader');
        openDoc(i, { autoStart: false });
      } catch (err) { $('#loadText').textContent = '미리보기를 만들지 못했습니다: ' + (err && err.message); view('load'); }
    });
    // 관리자 미리보기 "멈춤": 영상·소리를 멈추고 CSS 애니메이션을 정지한다(다시 누르면 재생). 새로 그려진 영상도 멈춘 채로 둔다.
    var paused = false, pst = document.createElement('style'); pst.textContent = 'html.pv-paused *,html.pv-paused *::before,html.pv-paused *::after{animation-play-state:paused!important}';
    document.head.appendChild(pst);
    function applyPause() { [].forEach.call(document.querySelectorAll('video,audio'), function (v) { try { if (paused) v.pause(); else if (v.autoplay || v.loop) v.play().catch(function () { }); } catch (x) { } }); }
    new MutationObserver(function () { if (paused) applyPause(); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('play', function (e) { if (paused && e.target && e.target.pause) e.target.pause(); }, true);
    window.addEventListener('message', function (e) { var m = e.data; if (e.origin !== location.origin || !m || m.type !== 'mt-v2-pause') return; paused = !!m.on; document.documentElement.classList.toggle('pv-paused', paused); applyPause(); });
    if (window.parent !== window) window.parent.postMessage({ type: 'mt-v2-ready' }, location.origin);
  }

  window.MantraV2 = { state: S, gotoChapter: gotoChapter, T: T, intro: intro, prologue: prologue };
})();
