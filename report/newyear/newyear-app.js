/* 2027 정미년 신년운세 화면. 풀이는 서버(/api/newyear/reading)가 조합하고, 이 파일은 입력·장 넘김·잠금/구매·이어보기만 맡는다.
   로그인·결제는 무빙툰과 같은 흐름(report/v2/paywall.js: Supabase 로그인, 포트원 KPN 결제, 복귀 확인)을 그대로 쓴다. */
(function (root) {
  'use strict';
  var YEAR = 2027, PRODUCT = 'tj' + YEAR, LS_KEY = 'mt_ny_' + YEAR, HANDOFF = 'mt_ny_input';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  var lsGet = function (k) { try { return JSON.parse(root.localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { if (v == null) root.localStorage.removeItem(k); else root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var ssTake = function (k) { try { var v = root.sessionStorage.getItem(k); root.sessionStorage.removeItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  var ssGet = function (k) { try { return JSON.parse(root.sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var ssSet = function (k, v) { try { root.sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var PW = function () { return root.ReportV2 && root.ReportV2.Paywall; };
  var S = { birth: null, data: null, idx: 0, month: 0, remember: true, pwReady: null };
  var DIR = { good: '좋음', neutral: '보통', caution: '조심', burden: '버팀' };
  var CMP = { same: '두 풀이 같은 방향', near: '결이 조금 다름', different: '두 풀이 다르게 봄', unknown: '' };

  // ── 화면 전환
  function view(name) { ['input', 'loading', 'msg', 'read'].forEach(function (v) { $('#v-' + v).hidden = v !== name; }); $('#ny').dataset.view = name; root.scrollTo(0, 0); }
  function msg(title, body, retry) { $('#ny-msg-t').textContent = title; $('#ny-msg-b').textContent = body || ''; $('#ny-retry').hidden = !retry; view('msg'); }

  // ── 입력 폼
  var form = $('#ny-form');
  function fillSelect(sel, from, to, suffix, keep) { var v = keep || sel.value; sel.innerHTML = ''; for (var i = from; i <= to; i++) { var o = document.createElement('option'); o.value = i; o.textContent = i + suffix; sel.appendChild(o); } if (v && +v >= from && +v <= to) sel.value = v; }
  function daysIn() {
    var y = +form.year.value, m = +form.month.value, lunar = form.calendar.value === 'lunar';
    if (!lunar) return new Date(Date.UTC(y, m, 0)).getUTCDate();
    try { root.Manse.lunarToSolar(y, m, 30, form.leap.checked); return 30; } catch (e) { return 29; }
  }
  function syncForm() {
    var lunar = form.calendar.value === 'lunar';
    form.leap.parentNode.classList.toggle('off', !lunar); if (!lunar) form.leap.checked = false;
    fillSelect(form.day, 1, daysIn(), '일');
    form.time.disabled = form.unknown.checked;
  }
  fillSelect(form.year, 1900, YEAR - 1, '년', 1990); fillSelect(form.month, 1, 12, '월', 1); fillSelect(form.day, 1, 31, '일', 1);
  form.addEventListener('change', syncForm); syncForm();
  function readForm() {
    var b = { year: +form.year.value, month: +form.month.value, day: +form.day.value, calendar: form.calendar.value };
    if (b.calendar === 'lunar' && form.leap.checked) b.leap = true;
    if (!form.unknown.checked && form.time.value) { var t = form.time.value.split(':'); b.hour = +t[0]; b.minute = +t[1]; } else b.hour = null;
    var g = form.querySelector('input[name=gender]:checked'); if (g) b.gender = g.value;
    return b;
  }
  function writeForm(b) {
    if (!b) return;
    form.calendar.value = b.calendar === 'lunar' ? 'lunar' : 'solar'; form.year.value = b.year; form.month.value = b.month; syncForm();
    form.leap.checked = !!b.leap; syncForm(); form.day.value = b.day;
    if (Number.isInteger(b.hour)) { form.unknown.checked = false; form.time.value = String(b.hour).padStart(2, '0') + ':' + String(b.minute || 0).padStart(2, '0'); } else form.unknown.checked = true;
    var g = form.querySelector('input[name=gender][value="' + b.gender + '"]'); if (g) g.checked = true;
    syncForm();
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = readForm(), err = $('#ny-form-err');
    try { if (b.calendar === 'lunar') root.Manse.lunarToSolar(b.year, b.month, b.day, !!b.leap); } catch (x) { err.textContent = x.message; err.hidden = false; return; }
    err.hidden = true; S.remember = form.remember.checked; start(b, 0);
  });

  // ── 사주 식별값(구매 권한 열쇠): 무빙툰과 같은 규칙 — 네 기둥 한자 + 성별(서버 _commerce.sajuKey 와 같음)
  function sdOf(b) {
    var inp = { year: b.year, month: b.month, day: b.day, calendar: b.calendar, leap: !!b.leap };
    if (Number.isInteger(b.hour)) { inp.hour = b.hour; inp.minute = b.minute || 0; }
    var ch = root.Manse.compute(inp), P = ch.pillars, h = function (p) { return p ? { hanja: root.Manse.gzName(p) } : null; };
    return { pillars: { year: h(P.year), month: h(P.month), day: h(P.day), hour: ch.hourKnown ? h(P.hour) : null }, gender: b.gender };
  }

  // ── 시작·불러오기
  function start(b, idx) {
    S.birth = b; S.idx = idx || 0; S.month = 0;
    try { if (root.NewyearLook) root.NewyearLook.setPerson(sdOf(b).pillars.day.hanja.charAt(0), b.gender); } catch (e) { }   // 패널 이미지: 일간 오행·성별
    lsSet(LS_KEY, S.remember ? { birth: b, idx: S.idx } : null);
    var pw = PW();
    // onChange: 로그인 토큰은 구매 창 정보를 처음 받은 뒤에야 잡힌다(카카오 등 로그인 복귀·재방문). 회원 상태가 바뀌면 풀이를 다시 받아 '로그인해 주세요'에 멈추지 않게 한다(2026-12-03)
    if (pw && !S.pwReady) S.pwReady = pw.init(sdOf(b), { chapters: function () { return []; }, resume: function () { return { inp: S.birth, __ny: true }; }, onPurchased: function () { load(); }, onChange: memberChanged }).catch(function () { });
    else if (pw) pw._state.sd = sdOf(b);
    load();
  }
  function memberChanged(d) {
    if (!d) return;   // 구매 창 정보를 못 받은 경우: 회원 상태를 알 수 없으니 그대로 둔다
    var m = d.member && d.member.id || '';
    if (S.member === undefined) { S.member = m; return; }   // 처음 받은 상태는 load() 가 이미 쓴다
    if (m !== S.member) { S.member = m; if (S.birth) load(); }
  }
  function headers() {
    var h = { 'content-type': 'application/json' }, pw = PW();
    if (pw) Object.assign(h, pw.headers());
    if (/[?&]preview=1/.test(root.location.search) && h.authorization) h['x-content-mode'] = 'preview';   // 관리자 미리보기(검수 전 문구 포함)
    return h;
  }
  function load() {
    view('loading');
    var go = function () {
      return fetch('/api/newyear/reading', { method: 'POST', headers: headers(), body: JSON.stringify({ birth: S.birth, year: YEAR }) })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); });
    };
    var panels = root.NewyearLook ? root.NewyearLook.loadPanels().catch(function () { }) : Promise.resolve();
    var seq = S.loadSeq = (S.loadSeq || 0) + 1;   // 로그인 전·후 요청이 겹치면 가장 최근 답만 쓴다
    (S.pwReady || Promise.resolve()).then(go).then(function (x) { return panels.then(function () { return x; }); }).then(function (x) {
      if (seq !== S.loadSeq) return;
      if (x.status === 400) return msg('출생 정보를 확인해 주세요', x.j.message || '입력한 날짜로 계산하지 못했어요.', false);
      if (!x.j.ok) return msg('풀이를 불러오지 못했어요', '잠시 후 다시 시도해 주세요.', true);
      if (x.j.access.state === 'closed') return msg('2027 신년운세는 곧 열려요', '지금은 준비 중이에요. 공개되면 이 화면에서 바로 볼 수 있어요.', false);
      S.data = x.j; S.idx = Math.min(S.idx, x.j.reading.chapters.length - 1);
      view('read'); render();
    }).catch(function () { if (seq !== S.loadSeq) return; msg('연결이 끊겼어요', '인터넷 연결을 확인한 뒤 다시 시도해 주세요. 입력한 정보는 그대로 있어요.', true); });
  }

  // ── 읽기 화면
  function chapters() { return S.data ? S.data.reading.chapters : []; }
  // 옛 글귀 서찰: 원문 한 줄 바로 아래에 그 줄의 고전체 해석
  function verseBox(x) {
    var label = String(x.text).split(':')[0];
    return '<div class="ny-p tojeong ny-verse"><span class="ny-vlabel">' + esc(label) + '</span>' + x.verses.map(function (v) {
      return '<div class="ny-vpair"><p class="ny-vh" lang="ko-Hant">' + esc(v.h).replace(/\n/g, '<br>') + '</p>' + (v.k ? '<p class="ny-vk">' + esc(v.k) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // 좋은 점·조심할 점: 문장마다 한 줄
  function listBox(x) {
    var items = String(x.text).split(/(?<=[.!?])\s+/).filter(Boolean);
    return items.length < 2 ? null : '<div class="ny-p ny-list ' + x.role + '"><ul>' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
  }
  // 줄 목록(분기별 흐름·이달 네 가지·분기별 할 일): 한 줄에 하나, 앞머리(재물 —, 1분기(...):)는 굵게
  function rowsBox(x) {
    var lines = String(x.text).split('\n').filter(Boolean);
    return '<div class="ny-p ny-rows">' + (x.label ? '<p class="ny-rows-t">' + esc(x.label) + '</p>' : '') + '<ul>' + lines.map(function (t) {
      var m = /^(.{1,24}?)(:| —) (.*)$/.exec(t);
      return m ? '<li><b>' + esc(m[1]) + '</b> ' + esc(m[3]) + '</li>' : '<li class="sum">' + esc(t) + '</li>';   // 앞머리 없는 줄 = 이달 세기 한 줄(맺음)
    }).join('') + '</ul></div>';
  }
  function p(x) {
    if (x.merged) return '';
    if (x.role === 'rows') return rowsBox(x);
    if (x.role === 'tips') return '<div class="ny-p tips ny-list"><ul>' + String(x.text).split('\n').filter(Boolean).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    if (x.verses && x.verses.length) return verseBox(x);
    if (x.role === 'good' || x.role === 'caution') { var l = listBox(x); if (l) return l; }
    var cls = 'ny-p ' + x.role + (x.plain ? ' plain' : '');   // plain: 토정 칸이지만 옛 글귀가 아닌 풀이
    return '<p class="' + cls + '">' + esc(x.text) + '</p>';
  }
  /* 2026-12-05 사용자 요청: "쉬운 문구를 먼저, 명리 근거는 그다음" — 문단을 문장으로 나눠 명리 용어·한자·지수가 든 문장(TECH)과 근거 문단(role basis)은
     장 칸 끝 '명리 근거 보기' 접기로 옮긴다(근거 문단도 문장마다 보고, 쉬운 연결 문장은 본문에 남긴다). 원문 서찰·목록·할 일·좋은 점/조심할 점·토정 풀이는 그 자리 그대로. 문장 자체는 바꾸지 않는다. */
  var TECH = /[\u3400-\u9FFF]|일간|천간|십신|십성|비견|겁재|식신|상관(?!없|이 없)|편재|정재|편관|정관|편인|정인|용신|희신|기신|구신|한신|원국|하늘 글자|땅 글자|대운|세운|월운|격국|지장간|지수[는가]? \d|\d+점\(|괘는 \d|괘예요/;
  var YEARNAME = /[㐀-鿿]{2}(\([가-힣]{2}\))?[년월일]/g;   // 丙午년·癸卯(계묘)월 같은 해·달·날 이름만으로는 근거로 보지 않는다(날짜 줄이 본문에 남아야 '이 무렵'이 이어진다)
  var KEEP = { rows: 1, tips: 1, good: 1, caution: 1, tojeong: 1 };
  /* 2026-12-05 사용자 요청 2차: "전문적인 명리 용어는 다 쉬운 생활 언어로 바꾸고 명리 근거에만 따로" —
     한자·지수·점수·괘 번호가 든 문장(HARD)만 근거로 옮기고, 용어만 든 문장은 생활 말(report/plain-terms.js)로 바꿔 본문에 둔다.
     바꾼 문장의 원래 글(용어 그대로)은 근거 접기에 함께 남긴다. 목록·할 일·좋은 점/조심할 점도 생활 말로. 옛 글귀(verses)는 그대로. */
  var HARD = /[㐀-鿿]|지수[는가]? \d|\d+점\(|괘는 \d|괘예요/;
  function PT(t) { return root.MantraPlainTerms ? root.MantraPlainTerms.text(t) : t; }
  /* 2026-12-05: 괄호 속 한자만 지운다 — '목(木)성'→'목성', '불(화·火)'→'불(화)', '(丙午)'→''. 괄호 밖 한자는 그대로 */
  function stripHj(t) {
    return String(t).replace(/\(([^()]*)\)/g, function (all, inner) {
      if (!/[㐀-鿿]/.test(inner)) return all;
      var rest = inner.replace(/[㐀-鿿]+/g, '').replace(/^[\s·,、/]+|[\s·,、/]+$/g, '').replace(/([·,、/])\s*[·,、/]+/g, '$1');
      return rest ? '(' + rest + ')' : '';
    }).replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1');
  }
  var WHOLE = { symbol: 1 };   // 토정비결 풀이·상징 문장은 한자 하나 때문에 쪼개 근거로 빼지 않는다(괄호 한자만 지우고 본문에 그대로)
  function plainFirst(list) {
    var main = [], basis = [];
    (list || []).forEach(function (x) {
      if (!x || x.merged || !x.text && !x.verses) return;
      if (x.verses) return main.push(x);
      if (KEEP[x.role] || WHOLE[x.role]) return main.push(x.text ? Object.assign({}, x, { text: PT(stripHj(x.text)) }) : x);
      var a = [], b = []; String(x.text).split(/(?<=[.!?])\s+/).forEach(function (s) {
        if (!s) return; var bare = s.replace(YEARNAME, '');
        if (HARD.test(bare)) return b.push(s);
        if (TECH.test(bare)) b.push(s);   // 용어 문장: 본문엔 생활 말, 근거엔 원래 글
        a.push(PT(s));
      });
      if (a.length) main.push(Object.assign({}, x, { text: a.join(' '), role: x.role === 'basis' ? 'body' : x.role }));
      if (b.length) basis.push(Object.assign({}, x, { text: b.join(' '), role: 'basis' }));
    });
    return { main: main, basis: basis };
  }
  function parasRaw(list) { return (list || []).map(p).join(''); }
  function paras(list) { var sp = plainFirst(list); if (!sp.main.length) return parasRaw(sp.basis.map(function (x) { return Object.assign({}, x, { text: PT(x.text) }); }));   /* 쉬운 문장이 없는 칸은 접지 않는다(빈 칸 방지) — 용어만 생활 말로 */ return parasRaw(sp.main) + (sp.basis.length ? '<details class="ny-basis"><summary>명리 근거 보기 <span>왜 이렇게 읽었나요?</span></summary>' + parasRaw(sp.basis) + '</details>' : ''); }
  function lockCard(ch) {
    var a = S.data.access, prod = S.data.product || {}, info = PW() && PW().info(), cfg = (info && info.configured) || {};
    var titles = chapters().filter(function (c) { return c.locked; }).map(function (c) { return '<li>' + esc(c.title) + '</li>'; }).join('');
    var body;
    if (!prod.onSale) body = '<p>이 장은 정식 판매가 시작되면 열려요. 조금만 기다려 주세요.</p>';
    else if (a.reason === 'login') {
      var ls = ['kakao', 'naver', 'google'].filter(function (k) { return k === 'naver' ? cfg.naver : cfg.login; });
      body = '<div class="price">' + won(prod.price) + '</div><p>구매하려면 먼저 로그인해 주세요. 로그인한 뒤 이 화면으로 돌아와요.</p>' +
        '<div class="ny-actions" style="justify-content:center">' + ls.map(function (k) { return '<button type="button" class="ny-btn' + (k === 'kakao' ? '' : ' ghost') + '" data-login="' + k + '">' + { kakao: '카카오', naver: '네이버', google: '구글' }[k] + '로 시작하기</button>'; }).join('') + '</div>';
    } else if (a.reason === 'purchase') {
      body = '<div class="price">' + won(prod.price) + '</div><p>' + esc(prod.name) + ' — 이 사주로 2027년 안에 몇 번이든 다시 볼 수 있어요. 결제 후 7일 안, 유료 장을 열기 전이면 바로 환불할 수 있어요.</p>' +
        '<button type="button" class="ny-btn" data-buy="1">구매하고 전체 보기</button>' +
        '<label class="ny-save"><input type="checkbox" id="pw-save"> 내 구매 내역에 이 출생 정보를 저장해 다른 기기에서도 열기</label>';
    } else body = '<p>지금은 구매 정보를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.</p><button type="button" class="ny-btn ghost" data-reload="1">다시 확인</button>';
    var partial = ch.sections && ch.sections.length;
    return '<div class="ny-lock"><h3>' + (partial ? '이어지는 풀이는 구매 후 열려요' : '「' + esc(ch.title) + '」 장은 구매 후 열려요') + '</h3>' + body + '<ul class="ny-locked-list">' + titles + '</ul></div>';
  }
  function renderOpen(ch) {
    var t = S.data.reading.tojeong;
    return '<div class="ny-gua"><div class="num">' + esc(t.gua) + '</div><div class="zy">' + esc(t.zhouyi || '보충본 괘') + (t.source === 'nl-supplement' ? ' · 국립중앙도서관 필사본 보충' : ' · 규장각본') + '</div>' +
      (t.guaxiang ? '<div class="gx">' + esc(t.guaxiang.join(' ')) + '</div>' : '') + '</div>' + (S.data.intro ? '<p class="ny-p note">' + esc(S.data.intro) + '</p>' : '') + paras(ch.paras) + mvCard();
  }
  // 내 사주 뮤직비디오(2026-11-18, /report/v2/music-video.js): 유료로 판매하는 해에만, 산 사람(또는 관리자)에게 열린다. 스위치 musicVideo
  function mvState() {
    var MV = root.ReportV2 && root.ReportV2.MusicVideo, a = S.data && S.data.access; if (!MV || !S.mvOn || !a) return null;
    if (a.reason === 'owned' || a.reason === 'admin') return { locked: false };
    if (a.reason === 'login' || a.reason === 'purchase') return { locked: true };
    return null;   // 무료 공개(free)·비공개 해에는 보이지 않는다
  }
  function mvCard() { var st = mvState(); return st ? '<div class="ny-mv">' + root.ReportV2.MusicVideo.cardHtml({ topic: 'newyear', year: YEAR, locked: st.locked, esc: esc }) + '</div>' : ''; }
  if (root.ReportV2 && root.ReportV2.MusicVideo) root.ReportV2.MusicVideo.ready().then(function (on) { S.mvOn = !!on; if (on && S.data && !$('#v-read').hidden) render(); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-mvopen]')) return; var st = mvState(); if (!st) return;
    var toLock = function () { var i = chapters().findIndex(function (c) { return c.locked; }); if (i >= 0) go(i); };
    if (st.locked) return toLock();
    root.ReportV2.MusicVideo.open({ topic: 'newyear', birth: S.birth, year: YEAR, headers: headers, onLocked: toLock });
  });
  // 사주 월운 별도 상자(심화 월 카드 시범) — 토정 본문과 섞지 않고 아래 접는 상자로 보여 준다
  function sajuBox(x) { return x && x.paras && x.paras.length ? '<details class="ny-saju"><summary>명리 근거 보기 · ' + esc(String(x.title).replace(/^사주 월운으로 본 이달/, '사주로 본 이달')) + '</summary>' + parasRaw(x.paras) + '</details>' : ''; }
  // 한 해의 흐름(시범): 음력 열두 달 원문 결을 한 줄 띠로
  function toneStrip(tl) { return tl && tl.length ? '<ol class="ny-tones">' + tl.map(function (t) { return '<li class="t-' + esc(t.tone || 'none') + '" title="' + esc(t.theme || '') + '"><b>' + t.m + '월</b><span>' + esc(DIR[t.tone] || '-') + '</span></li>'; }).join('') + '</ol>' : ''; }
  function fd(s) { return String(s || '').replace(/(\d{4})-(\d\d)-(\d\d)/g, function (x, y, mo, d) { return (+y !== YEAR ? y + '년 ' : '') + (+mo) + '월 ' + (+d) + '일'; }); }
  // 월 카드 끝에서 바로 앞뒤 달로(위로 올라가 칩을 누르지 않아도 되게)
  function monthNav(ms) {
    var a = ms[S.month - 1], b = ms[S.month + 1];
    return '<div class="ny-mnav">' + (a ? '<button type="button" class="ny-btn ghost" data-m="' + (S.month - 1) + '">← ' + esc(a.label) + '</button>' : '<span></span>') + (b ? '<button type="button" class="ny-btn ghost" data-m="' + (S.month + 1) + '">' + esc(b.label) + ' →</button>' : '') + '</div>';
  }
  function renderMonths(ch) {
    var ms = ch.months || [], m = ms[S.month] || ms[0];
    var chips = '<div class="ny-mchips" role="tablist">' + ms.map(function (x, i) { return '<button type="button" role="tab" data-m="' + i + '" aria-current="' + (i === S.month) + '">' + x.lunarMonth + '월' + (x.direction ? '<i class="d-' + x.direction + '"></i>' : '') + '</button>'; }).join('') + '</div>';
    var card = !m ? '' : m.locked ? '<div class="ny-month"><h3>' + esc(m.label) + '</h3><p class="when">' + esc(m.solar) + '</p></div>' + lockCard(ch) :
      '<div class="ny-month"><h3>' + esc(m.label) + (m.compare && CMP[m.compare] ? '<span class="ny-cmp ' + m.compare + '">' + CMP[m.compare] + '</span>' : '') + '</h3>' +
      '<p class="when">양력 ' + esc(fd(m.solar)) + ' · 사주 ' + esc(m.sajuMonth) + '월 흐름 ' + esc(DIR[m.direction] || '') + (m.tojeongTone ? ' · 토정 ' + esc(DIR[m.tojeongTone]) : '') + '</p>' +
      (m.hook ? '<p class="ny-p hook">' + esc(PT(stripHj(m.hook))) + '</p>' : '') + paras(m.paras) + sajuBox(m.saju) + monthNav(ms) + '</div>';
    return (ch.note ? '<p class="ny-p note">' + esc(ch.note) + '</p>' : '') + chips + card;
  }
  function panel(ch, slot) { return root.NewyearLook ? root.NewyearLook.panelHtml(ch.id, slot) : ''; }   // 관리자 패널 이미지에서 고른 삽화(없으면 빈 문자열)
  function renderChapter(ch) {
    var html = '<p class="ny-ch-k">CHAPTER ' + (S.idx + 1) + '</p><h2 class="ny-ch-t">' + esc(ch.title) + '</h2>';
    if (!(ch.locked && !(ch.sections && ch.sections.length))) html += panel(ch, 0);
    if (ch.id === 'open') return html + renderOpen(ch);
    if (ch.id === 'months') return html + renderMonths(ch);
    if (ch.locked && !(ch.sections && ch.sections.length)) return html + lockCard(ch);
    if (ch.score != null) html += '<div class="ny-score">지수 <b>' + esc(ch.score) + '</b> ' + esc(ch.band || '') + '</div>';
    if (ch.sections && ch.sections.length >= 4 && !ch.locked) html += '<nav class="ny-secnav" aria-label="이 장 바로가기">' + ch.sections.map(function (s, si) { return '<button type="button" data-sec="' + si + '">' + esc(s.title.replace(/ —.*$/, '').replace(/ \(.*\)$/, '')) + '</button>'; }).join('') + '</nav>';
    html += paras(ch.paras);
    (ch.sections || []).forEach(function (s, si, all) {
      if (si === 2 && all.length >= 3) html += panel(ch, 1);
      html += '<section class="ny-sec" id="ny-sec-' + si + '"><h3 class="ny-sec-t">' + esc(s.title) + (s.compare && CMP[s.compare.kind] ? '<span class="ny-cmp ' + s.compare.kind + '">' + CMP[s.compare.kind] + '</span>' : '') + '</h3>' + toneStrip(s.timeline) + paras(s.paras) + '</section>';
    });
    if (ch.locked) html += lockCard(ch);
    if (ch.note) html += '<p class="ny-p note">' + esc(ch.note) + '</p>';
    return html;
  }
  function render() {
    var cs = chapters(), ch = cs[S.idx]; if (!ch) return;
    $('#ny-stage').innerHTML = renderChapter(ch);
    $('#ny-stage').style.animation = 'none'; void $('#ny-stage').offsetWidth; $('#ny-stage').style.animation = '';
    $('#ny-prog-i').style.width = ((S.idx + 1) / cs.length * 100) + '%';
    $('#ny-count').textContent = (S.idx + 1) + '/' + cs.length;
    $('#ny-prev').disabled = S.idx === 0; $('#ny-next').textContent = S.idx === cs.length - 1 ? '처음으로' : '다음 · ' + cs[S.idx + 1].title.replace(/^2027 /, '');
    $('#ny-toc').innerHTML = cs.map(function (c, i) { return '<button type="button" data-go="' + i + '" aria-current="' + (i === S.idx) + '"><span>' + esc(c.title) + '</span><small>' + (c.locked ? '잠김' : '') + '</small></button>'; }).join('');
    root.scrollTo(0, 0); $('#ny-stage').focus({ preventScroll: true });
    if (S.restoreY) { var y = S.restoreY; S.restoreY = 0; root.requestAnimationFrame(function () { root.scrollTo(0, y); }); }
    saveResume();
  }
  function go(i) { var n = chapters().length; if (!n) return; S.idx = (i + n) % n; S.month = 0; $('#ny-toc-wrap').hidden = true; render(); }

  // ── 이어 읽기(2026-12-03): 운명의 타임라인 등으로 나갔다 들어오면 읽던 장·달·스크롤 위치로 돌아온다.
  //    이 탭(sessionStorage)에는 늘 남기고, '이 기기에서 이어보기'를 켰으면 기기(localStorage)에도 남긴다
  var RESUME = 'mt_ny_resume_' + YEAR;
  function saveResume() {
    if (!S.birth || $('#v-read').hidden) return;
    var v = { birth: S.birth, idx: S.idx, month: S.month, y: Math.round(root.scrollY || 0) };
    ssSet(RESUME, v); if (S.remember) lsSet(LS_KEY, v);
  }
  var saveT = null;
  root.addEventListener('scroll', function () { if (saveT) return; saveT = setTimeout(function () { saveT = null; saveResume(); }, 400); }, { passive: true });
  root.addEventListener('pagehide', saveResume);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveResume(); });

  // ── 버튼·키보드·쓸어넘기기
  $('#ny-prev').onclick = function () { if (S.idx > 0) go(S.idx - 1); };
  $('#ny-next').onclick = function () { go(S.idx + 1); };
  $('#ny-home').onclick = function () { writeForm(S.birth); view('input'); };
  $('#ny-back').onclick = function () { writeForm(S.birth); view('input'); };
  $('#ny-retry').onclick = function () { load(); };
  $('#ny-toc-btn').onclick = function () { $('#ny-toc-wrap').hidden = !$('#ny-toc-wrap').hidden; };
  document.addEventListener('click', function (e) { if (e.target.closest('[data-tl]')) saveResume(); }, true);
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-sec]'); if (!t) return; var el = document.getElementById('ny-sec-' + t.dataset.sec); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });   // 타임라인으로 나가기 직전 위치 저장
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-m],[data-login],[data-buy],[data-reload]'); if (!t) return;
    if (t.dataset.go) return go(+t.dataset.go);
    if (t.dataset.m) { S.month = +t.dataset.m; return render(); }
    if (t.dataset.reload) return load();
    // 로그인·결제로 페이지를 떠났다 돌아오면 같은 사주·같은 장으로 이어지게
    ssSet(HANDOFF, { birth: S.birth, year: YEAR, idx: S.idx, remember: S.remember });
    if (t.dataset.login) return PW() && PW().login(t.dataset.login);
    if (t.dataset.buy) return PW() && PW().buy(PRODUCT, null, t);
  });
  document.addEventListener('keydown', function (e) {
    if ($('#v-read').hidden || /input|select|textarea/i.test((e.target || {}).tagName || '')) return;
    if (e.key === 'ArrowRight') go(S.idx + 1); else if (e.key === 'ArrowLeft' && S.idx > 0) go(S.idx - 1);
  });
  /* 손가락으로 옆으로 밀어 장 넘기기. 2026-12-05 작가 피드백 "읽다가 페이지가 실수로 넘어가져": 예전엔 옆으로 70px만 움직여도
     넘어갔다(세로로 스크롤하다 비스듬히 밀린 손가락도 포함). 이제는 확실히 옆으로 빠르게 민 경우만 넘긴다 —
     가로 120px 이상 · 세로 움직임의 3배 넘게 가로 · 0.6초 안 · 한 손가락 · 가로 스크롤 칸·버튼·링크·접기·글자 선택 중이면 무시. */
  var tx = null;
  $('#ny-stage').addEventListener('touchstart', function (e) {
    tx = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
  }, { passive: true });
  $('#ny-stage').addEventListener('touchmove', function (e) { if (e.touches.length > 1) tx = null; }, { passive: true });
  $('#ny-stage').addEventListener('touchend', function (e) {
    if (!tx) return; var c = e.changedTouches[0], dx = c.clientX - tx.x, dy = c.clientY - tx.y, dt = Date.now() - tx.t; tx = null;
    if (Math.abs(dx) < 120 || Math.abs(dx) < Math.abs(dy) * 3 || dt > 600) return;
    if (e.target.closest('.ny-mchips,a,button,summary,details[open] table,input,select,textarea')) return;
    for (var el = e.target; el && el !== this; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    var sel = root.getSelection && root.getSelection(); if (sel && String(sel).length) return;
    if (dx < 0) go(S.idx + 1); else if (S.idx > 0) go(S.idx - 1);
  }, { passive: true });

  // ── 시작: 넘겨받기(내 구매 내역·로그인/결제 복귀) → 이 기기 이어보기 → 입력
  (function boot() {
    if (root.NewyearLook) root.NewyearLook.boot(YEAR);   // 관리자 화면 꾸미기: 배경 이미지·진입 프롤로그(같은 탭 한 번)
    try { var v2 = JSON.parse(root.sessionStorage.getItem('mt_v2_input') || 'null'); if (v2 && v2.__ny) root.sessionStorage.removeItem('mt_v2_input'); } catch (e) { }   // 구매 창이 남긴 무빙툰용 값은 지운다
    var h = ssTake(HANDOFF), saved = lsGet(LS_KEY), tab = ssGet(RESUME);
    if (h && h.birth) { S.remember = h.remember !== false; writeForm(h.birth); return start(h.birth, h.idx || 0); }
    // 이어 읽기: 이 탭에서 읽던 것 → 이 기기에 남긴 것. 같은 사주면 둘 중 더 최근인 이 탭 값을 쓴다
    var r = tab && tab.birth ? tab : saved && saved.birth ? saved : null;
    if (r) { S.remember = !!(saved && saved.birth); form.remember.checked = S.remember; writeForm(r.birth); start(r.birth, r.idx || 0); S.month = r.month || 0; S.restoreY = r.y || 0; return; }
    view('input');
    // 결제창에서 바로 돌아왔는데 넘겨받기 값이 없으면(다른 탭 등) 구매 확인만 처리해 둔다
    if (/[?&]pay=/.test(root.location.search) && PW()) PW().init(null, { chapters: function () { return []; } }).catch(function () { });
  })();
  // 이 기기 기억 지우기: 입력 화면에서 '이어보기'를 끄면 바로 지운다
  form.remember.addEventListener('change', function () { if (!form.remember.checked) lsSet(LS_KEY, null); });

  root.NewyearApp = { state: S, go: go, load: load };
})(typeof window !== 'undefined' ? window : globalThis);
