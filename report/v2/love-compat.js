/* 인연운 심화 마지막 장 '그 사람과 나의 궁합'(2026-11-20, timeline_love_compat)
   · 인연운 심화(세계 w3)를 구매해 보유한 기간(받은 날부터 12개월)에는 언제든 상대 정보를 넣어 궁합을 본다.
   · 계산은 서버(/api/love-compat, functions/_love-compat.js)가 만세력 궁합 탭과 같은 엔진으로 한다:
     compat-pair.js(PairCompat.evaluate) · compat-day.js(일주 적합도) · amhap.js(MantraAmhap.compat, 숨은 인연 — 암합).
     잠금(구매·12개월 만료)과 횟수(평생 기본 3회 + 10회 이용권)는 서버가 검사하고, 이 화면은 남은 횟수를 보여 준다.
   · 화면 구성은 만세력 index.html prResult()(점수 → 한눈에 정리 → 서로에게 주는 것 → 두 사람의 간지 관계 → 숨은 인연 암합 → 근거)를 따른다.
   · 자리: 인연운 심화의 마지막 장(placeLast — explore.js·관리자 타임라인 구성이 세계 끝에 고정). 관리자에서 노출·제목을 바꿀 수 있다.
   · 상대 생년월일은 이 기기(localStorage)에만 최근 8명 저장한다. 서버는 저장하지 않는다. */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'love-compat-20261120-1';
  var ID = 'timeline_love_compat', TITLE = '그 사람과 나의 궁합', TOPIC = 'love';
  // 2026-12-07 최근 본 사람 목록은 상세풀이 궁합 블록(topic-deep.js)과 같은 풀이 전용 목록을 쓴다. 옛 목록(mt_love_compat_partners)은 처음 한 번 합쳐 옮긴다.
  //   만세력 궁합 탭 목록(만세력 전용 저장 공간)은 읽지도 쓰지도 않는다.
  var API = '/api/love-compat', LIST_KEY = 'mantra-report-v1-partners', OLD_LIST_KEY = 'mt_love_compat_partners', DEV = 'mt_dev_id';
  var CITIES = [['서울', 126.98], ['부산', 129.08], ['대구', 128.60], ['인천', 126.70], ['광주', 126.85], ['대전', 127.38], ['울산', 129.31], ['세종', 127.29], ['수원', 127.03], ['고양', 126.83], ['성남', 127.14], ['용인', 127.18], ['청주', 127.49], ['천안', 127.15], ['전주', 127.15], ['목포', 126.39], ['여수', 127.66], ['포항', 129.36], ['경주', 129.22], ['안동', 128.73], ['창원', 128.68], ['진주', 128.11], ['춘천', 127.73], ['강릉', 128.90], ['제주', 126.53]];
  var REL = { lover: '연인·부부', work: '직장·동업', friend: '친구', family: '가족' };
  var ERR = { 'quota-out': '궁합 보기 횟수를 모두 썼어요. 아래 이용권으로 10회를 더 볼 수 있어요.', 'daily-limit': '오늘 궁합 보기를 모두 썼어요. 내일(한국 시간 자정) 다시 열려요.', 'ip-limit': '이 네트워크에서 오늘 볼 수 있는 궁합을 모두 썼어요. 내일 다시 열려요.', unavailable: '지금은 궁합을 볼 수 없어요. 잠시 후 다시 시도해 주세요.', 'commerce-unavailable': '구매 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.' };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = { get: function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { root.localStorage.setItem(k, v); } catch (e) { } }, del: function (k) { try { root.localStorage.removeItem(k); } catch (e) { } } };
  function josa(w, pair) { var M = root.Manse; if (M && M.josa) return M.josa(w, pair); var t = String(w), c = t.charCodeAt(t.length - 1), p = pair.split('/'); return t + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? p[0] : p[1]); }
  function device() {
    var v = store.get(DEV); if (v && /^[a-z0-9]{16,40}$/.test(v)) return v;
    var a = new Uint8Array(12); try { root.crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256); }
    v = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); store.set(DEV, v); return v;
  }

  // ───────── 장 만들기·끼우기 ─────────
  var S = { me: null, name: '', gender: 'M', chapter: null, status: null, statusP: null, inp: null, res: null, rel: 'lover', editing: true, busy: false, err: '', locked: null, list: [], mode: 'pair' };
  // 여러 명 보기(2026-11-25, 스위치 loveGroup — 서버 status.group 이 true 일 때만 전환 단추가 보인다). 고른 사람·역할은 이 기기에만 저장
  var GROUP_KEY = 'mt_love_compat_group', VIEW_SRC = '/report/v2/love-group-view.js?v=20261220-card', GC_SRC = '/compat-group.js?v=20261220-fix';
  var GS = (function () { var d = {}; try { d = JSON.parse(store.get(GROUP_KEY) || '{}') || {}; } catch (e) { } return { me: d.me !== false, sel: Array.isArray(d.sel) ? d.sel.filter(function (x) { return typeof x === 'string'; }) : [], roles: d.roles && typeof d.roles === 'object' ? d.roles : {}, rel: REL[d.rel] ? d.rel : 'family', res: null, editing: true, busy: false, err: '', adding: false, more: false }; })();
  function gSave() { store.set(GROUP_KEY, JSON.stringify({ me: GS.me, sel: GS.sel, roles: GS.roles, rel: GS.rel })); }
  var groupOn = function () { return !!(S.status && S.status.group); };
  function meOf(ch) {
    var i = (ch && ch.input) || {}, o = {};
    ['year', 'month', 'day', 'hour', 'minute', 'calendar', 'leap', 'gender', 'lon', 'tz', 'timeMode', 'jasi', 'sinsalBase', 'model', 'school', 'combinationMode', 'climatePalaceMode'].forEach(function (k) { if (i[k] !== undefined) o[k] = i[k]; });
    if (!o.gender && ch) o.gender = ch.gender === 'F' ? 'F' : 'M';
    if (o.hour == null) o.hourUnknown = true;
    return o;
  }
  function chapter(act) {
    var head = '<section class="scene rd-head rd-chead" data-sc="lc-head"><div class="rd-rule" aria-hidden="true"></div><div class="no">LOVE · MATCH</div><h2>' + esc(TITLE) + '</h2><p class="sub">마음에 둔 사람, 지금 곁에 있는 사람의 생년월일을 넣으면 두 사람의 사주를 직접 맞대어 봐요.</p></section>';
    var body = '<section class="scene rv rd-react lc-wrap" data-sc="lc-main"><div class="lc-root" data-lc-root>' + rootHtml() + '</div></section>';
    return {
      id: ID, base: ID, title: TITLE, kind: 'life', act: act, editorialTopicId: TOPIC, editorialContractId: ID, aiEnabled: false, readingDeferred: false,   // aiEnabled:false → 풀이 AI(full-reading.js) 대상 아님. readingSupplementary 는 본문을 '더 깊이 읽기'로 접어서 쓰지 않는다
      readingProvider: 'local-engine-compat', loveCompat: true, placeLast: true,
      scenes: [{ sceneId: 'lc-head', sceneType: 'life', episode: true, html: head }, { sceneId: 'lc-main', sceneType: 'life', episode: true, html: body }],
    };
  }
  function add(rep, sd, name, M, ch) {
    if (!rep || !rep.chapters || rep.chapters.some(function (c) { return c.id === ID; })) return rep;
    var list = rep.chapters.slice(), last = -1;
    list.forEach(function (c, i) { if (c.editorialTopicId === TOPIC) last = i; });
    if (last < 0) return rep;   // 인연운 장이 없는 문서(주제 꺼짐·미리보기)에는 넣지 않는다
    S.me = meOf(ch); S.name = String(name || '').trim().replace(/님$/, '').slice(0, 12); S.gender = S.me.gender || 'M';
    var c = chapter(list[last].act); S.chapter = c;
    list.splice(last + 1, 0, c);
    list.forEach(function (x, j) { if (x.no !== j + 1) list[j] = Object.assign({}, x, { no: j + 1 }); });
    S.chapter = list[last + 1];
    watch();
    return Object.assign({}, rep, { chapters: list });
  }

  // 궁합 단독 화면(report/compat/compat-app.js): 인연운 장 없이 [data-lc-root] 하나에 붙인다
  function mount(o) {
    o = o || {}; S.me = meOf(o.ch); S.name = String(o.name || '').trim().replace(/님$/, '').slice(0, 12); S.gender = S.me.gender || 'M'; S.standalone = true; S.chapter = null;
    if (!S.list.length) S.list = loadList();
    watch(); return loadStatus(true);
  }
  function refresh() { S.statusP = null; S.tres = null; return loadStatus(true); }

  // ───────── 서버 ─────────
  function headers() { var h = { 'content-type': 'application/json' }; try { if (R.Paywall && R.Paywall.headers) Object.assign(h, R.Paywall.headers()); } catch (e) { } return h; }
  function post(body) {
    body.device = device(); body.me = S.me; body.name = S.name;
    return root.fetch(API, { method: 'POST', headers: headers(), body: JSON.stringify(body), cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d = d || {}; d.status = r.status; return d; }); });
  }
  function loadStatus(force) {
    if (!S.me || !root.fetch) return Promise.resolve(null);
    if (S.statusP && !force) return S.statusP;
    S.statusP = post({ a: 'status' }).then(function (d) { S.checked = true; if (d && d.ok) { S.status = d; if (d.access && !d.access.ok) S.locked = d.access.reason; else S.locked = null; } paint(); return d; }).catch(function () { S.statusP = null; S.checked = true; paint(); return null; });
    return S.statusP;
  }

  // ───────── 입력 ─────────
  function defaults() { return { rel: 'lover', name: '', gender: S.gender === 'M' ? 'F' : 'M', calendar: 'solar', leap: false, year: 1990, month: 1, day: 1, hour: 12, minute: 0, hourUnknown: false, city: '서울', lon: 126.98 }; }
  var parseList = function (s) { try { var l = JSON.parse(s || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object'; }) : []; } catch (e) { return []; } };
  function loadList() {
    var l = parseList(store.get(LIST_KEY)), old = store.get(OLD_LIST_KEY);
    if (old != null) {   // 옛 목록을 한 번만 합친다(같은 사람은 하나만)
      var seen = {}; l.forEach(function (x) { seen[keyOf(x)] = 1; });
      parseList(old).forEach(function (x) { if (!seen[keyOf(x)]) { seen[keyOf(x)] = 1; l.push(x); } });
      l = l.slice(0, 8); store.set(LIST_KEY, JSON.stringify(l)); store.del(OLD_LIST_KEY);
    }
    return l.slice(0, 8);
  }
  // 생년월일 확인: 양력은 달력에 있는 날, 음력은 만세력 엔진이 바꿀 수 있는 날만. 윤달은 그 해 그 달에 윤달이 있을 때만 묻는다
  var MIN_YEAR = 1900;
  function leapMonthOf(i) { var M = root.Manse; if (!M || !M.lunarLeapMonth || i.calendar !== 'lunar') return 0; try { return M.lunarLeapMonth(+i.year) || 0; } catch (e) { return 0; } }
  function leapAsk(i) { var lm = leapMonthOf(i); return lm > 0 && +i.month === lm; }
  function daysIn(i) {
    if (i.calendar !== 'lunar') return new Date(Date.UTC(+i.year, +i.month, 0)).getUTCDate();
    var M = root.Manse; if (!M || !M.lunarToSolar) return 30;
    try { M.lunarToSolar(+i.year, +i.month, 30, leapAsk(i) && !!i.leap); return 30; } catch (e) { return 29; }
  }
  function validDate(i) {
    var y = new Date().getFullYear();
    if (!(+i.year >= MIN_YEAR && +i.year <= y && +i.month >= 1 && +i.month <= 12 && +i.day >= 1)) return false;
    if (i.calendar !== 'lunar') return +i.day <= daysIn(i);
    var M = root.Manse; if (!M || !M.lunarToSolar) return +i.day <= 30;
    try { M.lunarToSolar(+i.year, +i.month, +i.day, leapAsk(i) && !!i.leap); return true; } catch (e) { return false; }
  }
  var BAD_DATE = '없는 날짜예요. 생년월일을 다시 확인해 주세요.';
  function saveList(l) { store.set(LIST_KEY, JSON.stringify(l.slice(0, 8))); }
  var keyOf = function (x) { return [x.name, x.year, x.month, x.day, x.hourUnknown ? '-' : x.hour, x.minute, x.gender, x.calendar].join('|'); };
  function quotaLine() {
    var q = S.status && S.status.quota;
    if (!q) return '<p class="lc-q" data-lc-quota>남은 횟수를 확인하는 중…</p>';
    if (q.unlimited) return '<p class="lc-q" data-lc-quota>관리자 보기 — 횟수 제한 없이 볼 수 있어요.</p>';
    // 2026-12-06 기본 3회(평생) + 궁합 이용권(1장 10회, 12개월). 남은 횟수가 없으면 이용권 사기 상자
    // 2026-12-08 궁합 단독 상품(cpm): 인연운 없이 궁합 상품으로만 열면 기본 횟수 없이 상품 횟수(q.cpm 개 × q.cpmSize)
    var base = q.base == null ? 3 : q.base, ps = q.passes || 0, cm = q.cpm || 0, parts = [];
    if (base) parts.push('기본 ' + base + '회'); if (cm) parts.push('궁합 ' + (q.cpmSize || 25) * cm + '회'); if (ps) parts.push('이용권 ' + ps + '장(' + (q.passSize || 10) * ps + '회)');
    return '<p class="lc-q' + (q.left <= 0 ? ' lc-q0' : '') + '" data-lc-quota>남은 궁합 보기 <b>' + q.left + '</b>회 <span>· ' + parts.join(' + ') + '</span>' + (q.left > 0 ? ' <button type="button" class="lc-qbuy" data-lc="pass">+10회 이용권</button>' : '') + '</p>';
  }
  function passInfo() { try { var d = R.Paywall && R.Paywall.info(); return d && (d.passes || [])[0] || null; } catch (e) { return null; } }
  function passBox() {
    var p = passInfo(), price = p && p.price ? p.price : 1900;
    return '<div class="lc-pass"><p><b>궁합 보기 10회 이용권 · ' + price.toLocaleString('ko-KR') + '원</b></p><p class="lc-muted">한 번 사면 궁합을 10번 더 볼 수 있어요. 산 날부터 12개월 안에 쓰면 되고, 필요하면 여러 장 살 수 있어요. 결제 후 7일 안이면 쓰지 않은 횟수만큼 환불돼요(1회 ' + Math.floor(price / 10).toLocaleString('ko-KR') + '원).</p>' +
      (S.passMsg ? '<p class="lc-err" role="alert">' + esc(S.passMsg) + '</p>' : '') +
      '<button type="button" class="btn lc-btn lc-primary" data-lc="pass"' + (S.passBusy ? ' disabled' : '') + '>' + (S.passBusy ? '결제 준비 중…' : '이용권 사고 10회 더 보기') + '</button></div>';
  }
  function buyPass(btn) {
    var P = R.Paywall, d = P && P.info();
    if (!P || !d) { S.passMsg = '결제 정보를 불러오는 중이에요. 잠시 후 다시 눌러 주세요.'; paint(); return; }
    if (!d.member) { S.passMsg = '이용권은 회원만 살 수 있어요. 로그인 창을 열게요.'; paint(); try { if (S.chapter) P.show(S.chapter, { worldName: '인연운 심화' }); else showCpm(); } catch (e) { } return; }
    var p = passInfo(); if (!p) { S.passMsg = '지금은 이용권을 판매하지 않아요.'; paint(); return; }
    S.passBusy = true; S.passMsg = ''; paint();
    var r = P.buy(p.id, null, btn);
    Promise.resolve(r).then(function () { S.passBusy = false; return loadStatus(true); }, function () { S.passBusy = false; paint(); });
  }
  // ───────── 궁합 단독 상품(2026-12-08, report/compat/) ─────────
  //   인연운 심화 없이 '궁합'만 산다: 처음 살 때 N회(관리자 설정) + 더 필요하면 10회 이용권. 두 사람·여러 명, 연인·직장·친구·가족.
  //   아직 못 여는 사람은 상대를 바꿔 가며 결과 화면을 미리 본다(서버 a:'teaser', 2026-12-11부터 횟수 제한 없음). 2026-12-11부터 점수·등급도 내려오지 않아
  //   흐린 자리표시(늘 같은 가짜 글자, 진짜 숫자 아님)와 '궁합을 열면 점수가 보여요' 안내만 그린다.
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  function cpmProd() { return S.status && S.status.compat && S.status.compat.product || null; }
  // 2026-12-11: 로그인 안 한 사람에게도 '로그인하고 …' 대신 같은 '궁합 열기' 단추를 보인다 — 로그인은 결제창(Paywall)이 첫 단계에서 묻는다
  function showCpm() {
    var P = R.Paywall; if (!P) return;
    try { P.show({ id: 'cpm_main', title: '궁합', readingLocked: { world: 'cpm' } }, { worldName: '궁합', who: S.name || '내 사주' }); } catch (e) { }
    track('compat_buy_open');
  }
  function offerHtml() {
    var p = cpmProd(), r = S.locked, pass = passInfo();
    if (r === 'unavailable') return '<div class="lc-lock"><p>' + ERR['commerce-unavailable'] + '</p></div>';
    if (!p) return '<div class="lc-lock"><p><b>지금은 궁합 상품을 판매하지 않아요.</b></p><p class="lc-muted">인연운 심화를 보유하면 그 안에서 궁합을 볼 수 있어요.</p></div>';
    return '<div class="lc-lock lc-offer"><p class="lc-offer-k">궁합 · ' + esc(S.name || '내 사주') + ' 사주로 12개월</p><p class="lc-offer-p"><b>' + won(p.price) + '</b><span>궁합 보기 ' + p.uses + '회 포함</span></p>' +
      '<ul class="lc-offer-l"><li>두 사람 궁합, 또는 3~6명을 한 번에 보는 여러 명 궁합</li><li>연인·부부 / 직장·동업 / 친구 / 가족, 관계마다 다르게</li><li>점수·서로에게 주는 것·갈등 이유·간지 관계·숨은 인연(암합)까지</li><li>' + p.uses + '회를 다 쓰면 10회 이용권' + (pass && pass.price ? '(' + won(pass.price) + ')' : '') + '으로 더 볼 수 있어요</li></ul>' +
      (R.Paywall ? '<button type="button" class="btn lc-btn lc-primary lc-offer-go" data-lc="buycpm">' + '궁합 열기 · ' + won(p.price) + '</button>' : '') +
      '<p class="lc-muted">결제 후 7일 이내·한 번도 안 봤으면 전액 환불. <a href="/report/legal/products.html" target="_blank" rel="noopener">상품 안내</a> · <a href="/report/legal/refund.html" target="_blank" rel="noopener">환불정책</a></p></div>';
  }
  function teaserHtml() {
    var res = S.tres, Rr = res.views[S.rel] || res.views.lover, a = Rr.names.a, b = Rr.names.b, p = cpmProd();
    var relSeg = '<div class="lc-seg" role="group" aria-label="관계">' + Object.keys(REL).map(function (k) { return '<button type="button" data-lc-rel="' + k + '" aria-pressed="' + (S.rel === k) + '">' + REL[k] + '</button>'; }).join('') + '</div>';
    var go = R.Paywall && p ? '<button type="button" class="btn lc-btn lc-primary lc-veil-go" data-lc="buycpm">' + '궁합 열고 점수 보기 · ' + won(p.price) + '</button>' : '';
    // 흐린 자리표시: 진짜 점수가 아니라 늘 같은 가짜 글자(서버도 점수를 보내지 않는다)
    return '<div class="lc-hero lc-veiled"><div class="lc-names"><div>' + avaHtml(res.gz.a, S.me && S.me.gender, a) + '<span>' + esc(a) + '</span><b>' + esc(res.gz.a) + '</b></div><i aria-hidden="true">♡</i><div>' + avaHtml(res.gz.b, S.resInp && S.resInp.gender, b) + '<span>' + esc(b) + '</span><b>' + esc(res.gz.b) + '</b></div></div>' +
      '<div class="lc-veil-wrap"><div class="lc-veil" aria-hidden="true"><div class="lc-ring" style="--p:62"><div><b>??</b><span>점</span></div></div><div class="lc-grade"><span class="lc-gb">○○○</span></div></div>' +
      '<div class="lc-veil-msg"><b>🔒 궁합 점수는 가려져 있어요</b><span>궁합을 열면 두 사람의 점수와 등급이 선명하게 보여요</span>' + go + '</div></div>' +
      '<div class="lc-grade"><span class="lc-muted">' + esc(Rr.relLabel) + ' 기준</span></div><div class="lc-acts"><button type="button" class="btn lc-btn" data-lc="edit">다른 사람 넣기</button>' + relSeg + '</div></div>' +
      '<div class="lc-card"><h3>한눈에 정리</h3><p class="lc-lead lc-veil" aria-hidden="true">두 사람은 서로 다른 속도를 가졌지만 맞춰 가는 힘이 있는 사이예요. 어디서 부딪히고 어디서 채워 주는지 알면 훨씬 편해져요.</p><p class="lc-muted">점수와 한눈에 정리, 왜 이런 결과가 나왔는지(서로에게 주는 것·갈등이 생기는 이유·간지 관계·숨은 인연)는 궁합을 열면 볼 수 있어요.</p></div>';
  }
  function standaloneLocked() {
    if (S.tres && !S.editing) return teaserHtml() + offerHtml();
    var t = S.status && S.status.compat ? S.status.compat.teaser : 0;
    return offerHtml() + (t > 0 && cpmProd() ? '<div class="lc-card lc-try"><h3>먼저 무료로 미리 보기</h3><p class="lc-sub">상대 생년월일을 넣으면 두 사람의 궁합 결과 화면을 미리 보여 드려요. 점수와 등급은 궁합을 열면 보여요</p>' + formHtml() + '</div>' : '');
  }
  function teaserSubmit() {
    if (S.busy) return;
    var i = S.inp;
    if (!validDate(i)) { S.err = BAD_DATE; paint(); return; }
    S.err = ''; S.busy = true; paint();
    post({ a: 'teaser', partner: i, partnerName: i.name }).then(function (d) {
      S.busy = false;
      if (d && d.ok && d.result) { S.tres = d.result; S.resInp = Object.assign({}, i); S.rel = REL[i.rel] ? i.rel : 'lover'; S.editing = false; track('compat_teaser_view'); }
      else { S.err = (d && d.message) || '궁합을 보지 못했어요. 잠시 후 다시 시도해 주세요.';  }
      paint(); scrollTop();
    }).catch(function () { S.busy = false; S.err = '연결이 불안정해요. 잠시 후 다시 시도해 주세요.'; paint(); });
  }
  function lockHtml() {
    var r = S.locked;
    return '<div class="lc-lock"><p><b>인연운 심화를 보유한 동안 열리는 장이에요.</b></p><p>' + (r === 'login' ? '구매한 계정으로 로그인하면 바로 볼 수 있어요.' : r === 'unavailable' ? ERR['commerce-unavailable'] : '인연운 심화를 구매하면 이용 기간(12개월) 동안 상대를 바꿔 가며 궁합을 볼 수 있어요. 기본 3회가 들어 있고, 더 보고 싶으면 10회 이용권(1,900원)을 사면 돼요.') + '</p>' +
      (r !== 'unavailable' && R.Paywall ? '<button type="button" class="btn lc-btn" data-lc="buy">' + (r === 'login' ? '로그인하기' : '구매하고 열기') + '</button>' : '') + '</div>';
  }
  function formHtml() {
    var i = S.inp || (S.inp = defaults()), y = new Date().getFullYear(), minY = MIN_YEAR;
    if (!leapAsk(i)) i.leap = false;
    var dim = daysIn(i); if (+i.day > dim) i.day = dim;   // 달을 바꾸면 그 달의 날 수로 다시 채운다
    var sel = function (name, a, b, v, suf) { var h = '<select data-f="' + name + '" aria-label="' + suf + '">'; for (var k = a; k <= b; k++) h += '<option value="' + k + '"' + (+v === k ? ' selected' : '') + '>' + k + suf + '</option>'; return h + '</select>'; };
    var seg = function (name, opts, v) { return '<div class="lc-seg" role="group">' + opts.map(function (o) { return '<button type="button" data-lc-set="' + name + ':' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    var recent = S.list.length ? '<div class="lc-recent"><span>최근 본 사람</span>' + S.list.map(function (x, k) { return '<span class="lc-chip"><button type="button" data-lc-pick="' + k + '">' + esc(x.name || (x.year + '.' + x.month + '.' + x.day)) + '</button><button type="button" class="lc-x" data-lc-del="' + k + '" aria-label="지우기">×</button></span>'; }).join('') + '</div>' : '';
    var q = S.status && S.status.quota, out = !(S.locked && S.standalone) && q && !q.unlimited && q.left <= 0;   // 단독 화면 무료 미리보기는 횟수와 무관
    return '<form class="lc-form" data-lc-form novalidate>' + recent +
      '<div class="lc-f"><span>어떤 사이인가요?</span>' + seg('rel', Object.keys(REL).map(function (k) { return [k, REL[k]]; }), REL[i.rel] ? i.rel : 'lover') + '</div>' +
      '<label class="lc-f lc-wide"><span>상대 이름 (선택)</span><input data-f="name" maxlength="12" value="' + esc(i.name) + '" placeholder="이름 또는 별명"></label>' +
      '<div class="lc-row"><div class="lc-f"><span>성별</span>' + seg('gender', [['M', '남'], ['F', '여']], i.gender) + '</div><div class="lc-f"><span>달력</span>' + seg('calendar', [['solar', '양력'], ['lunar', '음력']], i.calendar) + '</div>' + (leapAsk(i) ? '<label class="lc-ck"><input type="checkbox" data-f="leap"' + (i.leap ? ' checked' : '') + '> 윤달(' + esc(i.year) + '년 윤' + esc(i.month) + '월)</label>' : '') + '</div>' +
      '<div class="lc-row"><div class="lc-f"><span>생년월일</span><div class="lc-sel">' + sel('year', minY, y, i.year, '년') + sel('month', 1, 12, i.month, '월') + sel('day', 1, dim, i.day, '일') + '</div></div></div>' +
      '<div class="lc-row"><div class="lc-f"><span>태어난 시각</span><div class="lc-sel">' + sel('hour', 0, 23, i.hour, '시') + sel('minute', 0, 59, i.minute, '분') + '</div></div><label class="lc-ck"><input type="checkbox" data-f="hourUnknown"' + (i.hourUnknown ? ' checked' : '') + '> 시간 모름</label></div>' +
      '<div class="lc-row"><label class="lc-f"><span>출생지</span><select data-f="city">' + CITIES.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === i.city ? ' selected' : '') + '>' + c[0] + '</option>'; }).join('') + '</select></label></div>' +
      '<p class="lc-note">태어난 시간은 내 사주와 같은 기준(진태양시·자시 등)으로 계산해요. 상대가 태어난 시간을 모르면 시간은 빼고 비교해요. 상대 정보는 이 기기에만 저장돼요.</p>' +
      (GS.adding ? '<div class="lc-go"><button type="submit" class="btn lc-btn lc-primary">목록에 추가</button><button type="button" class="btn lc-btn" data-lc="gcancel">취소</button><span class="lc-muted">추가만 하고 횟수는 쓰지 않아요</span></div></form>' :
      '<div class="lc-go"><button type="submit" class="btn lc-btn lc-primary"' + (S.busy || out ? ' disabled' : '') + '>' + (S.busy ? '두 사주를 맞대어 보는 중…' : S.locked && S.standalone ? '무료로 미리 보기' : '궁합 보기') + '</button>' + (S.err || out ? '<span class="lc-err" role="alert">' + esc(S.err || ERR['quota-out']) + '</span>' : '') + '</div>' + (out ? passBox() : '') + '</form>');
  }
  function readForm(form) {
    var i = S.inp || (S.inp = defaults()), g = function (k) { return form.querySelector('[data-f="' + k + '"]'); };
    if (g('name')) i.name = g('name').value.trim().slice(0, 12);
    ['year', 'month', 'day', 'hour', 'minute'].forEach(function (k) { if (g(k)) i[k] = +g(k).value; });
    i.hourUnknown = !!(g('hourUnknown') && g('hourUnknown').checked); i.leap = leapAsk(i) && !!(g('leap') && g('leap').checked);
    if (g('city')) { i.city = g('city').value; var c = CITIES.filter(function (x) { return x[0] === i.city; })[0]; i.lon = c ? c[1] : 126.98; }
  }
  // 여러 명 보기에서 '새 사람 입력': 서버를 부르지 않고(횟수 차감 없음) 최근 본 사람에 저장한 뒤 고른 목록에 넣는다
  function addToGroup() {
    var i = S.inp;
    if (!validDate(i)) { S.err = BAD_DATE; paint(); return; }
    var rec = Object.assign({}, i); S.list = [rec].concat(S.list.filter(function (x) { return keyOf(x) !== keyOf(rec); })).slice(0, 8); saveList(S.list);
    if (GS.sel.indexOf(keyOf(rec)) < 0) GS.sel.push(keyOf(rec));
    GS.adding = false; GS.err = ''; S.err = ''; S.mode = 'group'; gSave(); paint(); scrollTop();
  }
  function gPeople() { var keys = {}; S.list.forEach(function (x) { keys[keyOf(x)] = x; }); return GS.sel.filter(function (k) { return keys[k]; }).map(function (k) { return keys[k]; }); }
  function gCount() { return gPeople().length + (GS.me ? 1 : 0); }
  function gSubmit() {
    if (GS.busy) return;
    var ppl = gPeople(), n = ppl.length + (GS.me ? 1 : 0);
    if (n < 3 || n > 6) { GS.err = '3~6명을 골라 주세요. 지금 ' + n + '명이에요.'; paint(); return; }
    GS.err = ''; GS.busy = true; paint(); viewScript();
    var people = ppl.map(function (x) { return { name: x.name || (x.year + '년생'), role: GS.roles[keyOf(x)] || '', year: x.year, month: x.month, day: x.day, hour: x.hour, minute: x.minute, hourUnknown: !!x.hourUnknown, calendar: x.calendar, leap: !!x.leap, gender: x.gender, lon: x.lon, tz: x.tz }; });
    var sent = (GS.me ? [{ me: true, name: S.name || '나' }] : []).concat(ppl.map(function (x, k) { return Object.assign({}, x, { name: people[k].name }); }));
    post({ a: 'group', includeMe: GS.me, people: people }).then(function (d) {
      GS.busy = false;
      if (d && d.quota && S.status) S.status.quota = d.quota;
      if (d && d.ok) { GS.res = d.result; GS.inp = sent; GS.editing = false; GS.more = false; track('love_compat_group_view'); }
      else if (d && (d.status === 401 || d.status === 402)) { S.locked = d.locked && d.locked.reason || 'purchase'; }
      else GS.err = (d && (ERR[d.error] || d.message)) || '여러 명 궁합을 보지 못했어요. 잠시 후 다시 시도해 주세요.';
      paint(); if (!GS.editing) scrollTop();
    }).catch(function () { GS.busy = false; GS.err = '연결이 불안정해요. 잠시 후 다시 시도해 주세요.'; paint(); });
  }
  var viewP = null;
  // 명식 나란히 보기(2026-11-28, /compat-natal.js — 만세력 궁합 탭과 같은 카드, 어두운 화면용 dark): 결과 맨 위. 원국은 서버 chartOf 와 같게 이 기기 엔진으로 계산(합충 판정은 엔진 relationsAmong 그대로)
  var NC_SRC = '/compat-natal.js?v=20261220-fix', ncP = null;
  function ncScript() {
    if (root.MantraNatalCompare || !root.document) return Promise.resolve();
    return ncP || (ncP = new Promise(function (ok) { var s = root.document.createElement('script'); s.src = NC_SRC; s.onload = function () { ok(); paint(); }; s.onerror = function () { ncP = null; ok(); }; root.document.head.appendChild(s); }));
  }
  var NC_KEYS = ['timeMode', 'jasi', 'sinsalBase', 'model', 'school', 'combinationMode', 'climatePalaceMode'];
  function ncChart(b) {
    var M = root.Manse; if (!M || !b) return null;
    var o = { year: +b.year, month: +b.month, day: +b.day, hour: b.hourUnknown || b.hour == null ? null : +b.hour, minute: +b.minute || 0, calendar: b.calendar, leap: !!b.leap, gender: b.gender, lon: b.lon, tz: b.tz };
    NC_KEYS.forEach(function (k) { if (S.me && S.me[k] !== undefined) o[k] = S.me[k]; });
    try { return M.compute(o); } catch (e) { return null; }
  }
  function ncPair() {
    if (!S.res || !S.resInp || !S.me) return '';
    if (!root.MantraNatalCompare) { ncScript(); return ''; }
    var Rr = S.res.views[S.rel] || S.res.views.lover, A = ncChart(S.me), B = ncChart(S.resInp);
    if (!A || !B) return '';
    try { return root.MantraNatalCompare.pairHTML(root.Manse, { name: Rr.names.a, ch: A }, { name: Rr.names.b, ch: B }, { dark: true }); } catch (e) { return ''; }
  }
  function ncGroup() {
    if (!GS.res || !GS.inp) return '';
    if (!root.MantraNatalCompare) { ncScript(); return ''; }
    var V = GS.res.views[GS.rel] || GS.res.views.lover, P = (V && V.people) || [], mem = GS.inp.map(function (x) { return { name: x.name, ch: x.me ? ncChart(S.me) : ncChart(x) }; });
    if (mem.length !== P.length || mem.some(function (m) { return !m.ch; })) return '';
    P.forEach(function (p, i) { if (p && p.name) mem[i].name = p.name; });   // 이름은 서버 결과와 같게
    try { return root.MantraNatalCompare.groupHTML(root.Manse, mem, { dark: true }); } catch (e) { return ''; }
  }
  // 두 사람의 운 흐름 겹쳐 보기(2026-12-24): 만세력 궁합 탭과 같은 점수·그림(/compat-flow.js·/compat-flow-view.js). 산 결과(res.verdict)에만, 쉬운 말로
  var FLOW_SRC = ['/luck-grade.js?v=20261224a', '/compat-flow.js?v=20261224a', '/compat-flow-view.js?v=20261224b'], flowP = null;
  var flowReady = function () { return !!(root.MantraLuckGrade && root.MantraPairFlow && root.MantraPairFlowView); };
  function flowScript() {
    if (flowReady() || !root.document) return Promise.resolve();
    var js = function (src) { return new Promise(function (ok, no) { var s = root.document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; root.document.head.appendChild(s); }); };
    return flowP || (flowP = FLOW_SRC.reduce(function (p, src) { return p.then(function () { return js(src); }); }, Promise.resolve()).then(function () { paint(); }, function () { flowP = null; }));
  }
  var FL = { span: 'near', sel: null, key: '' };
  function flowCard() {
    if (!S.res || !S.res.verdict || !S.resInp || !S.me || !root.document) return '';
    if (!flowReady()) { flowScript(); return ''; }
    var M = root.Manse, PF = root.MantraPairFlow, V = root.MantraPairFlowView, Rr = S.res.views[S.rel] || S.res.views.lover, A = ncChart(S.me), B = ncChart(S.resInp);
    if (!M || !A || !B) return '';
    try {
      var key = JSON.stringify([S.me, S.resInp]); if (FL.key !== key) { FL.key = key; FL.sel = null; V.reset(); }
      var curY = M.yearPillarAt(new Date()).sajuYear, g = V.range(FL.span, [A, B], curY);
      var D = PF.build(M, A, B, { from: g.from, to: g.to, names: Rr.names, LG: root.MantraLuckGrade, curY: curY });
      if (!D.rows.some(function (r) { return r.a && r.b; })) return '';
      if (FL.sel == null || FL.sel < D.from || FL.sel > D.to) FL.sel = curY;
      var r = D.rows.filter(function (q) { return q.year === FL.sel; })[0], a = D.names.a, b = D.names.b, SA = V.SERIES[0], SB = V.SERIES[1];
      var series = function (ser, name, k) { return Object.assign({ name: name, vals: D.rows.map(function (q) { return q[k]; }), dm: D.daeunMarks[k] }, ser); };
      var G = { from: D.from, to: D.to, attr: 'lc-fy', plain: true, focus: -1, label: a + '와 ' + b + '의 연도별 운 흐름 곡선',
        rows: D.rows.map(function (q) { return { year: q.year, kind: q.kind, move: q.move, tip: q.year + '년 · ' + a + ' ' + (q.a ? q.a.gn : '—') + ' · ' + b + ' ' + (q.b ? q.b.gn : '—') }; }),
        series: [series(SA, a, 'a'), series(SB, b, 'b')],
        crosses: D.crosses.map(function (c) { var i = Math.floor(c.x - D.from), r0 = D.rows[i], r1 = D.rows[i + 1]; return r0 && r1 && r0.a && r1.a ? { x: c.x, v: r0.a.v + (r1.a.v - r0.a.v) * (c.x - r0.year) } : null; }).filter(Boolean) };
      var who = function (name, p, ser) {
        return '<div class="lc-fwho" style="border-color:' + ser.col + '"><div><b>' + esc(name) + '</b>' + (p ? ' <span class="lc-muted">' + p.age + '세</span> <em class="g-' + p.g + '">' + p.gn + '</em>' : '') + '</div><div class="lc-muted">' +
          (p ? (p.daeun ? '10년 운: ' + p.daeun.startYear + '년부터의 흐름' : '첫 10년 운이 시작되기 전') : '아직 태어나기 전이에요') + '</div></div>';
      };
      var ICO = { both: '◼︎', split: '◼︎', care: '◼︎', diverge: '⇅', cross: '✕' };
      var keys = '<p class="lc-muted lc-fkeys"><span><i style="background:var(--sg-good)"></i>함께 좋음</span><span><i style="background:var(--samjae)"></i>한 사람 좋음·한 사람 조심</span><span><i style="background:var(--sg-care)"></i>함께 조심</span><span>⇅ 방향이 엇갈리는 해</span><span>✕ 곡선이 엇갈리는 자리</span><span>▲ 10년 운이 바뀌는 해</span></p>', narrow = V.isNarrow();   // 휴대폰은 누른 해 카드를 그림 바로 아래에
      return '<div class="lc-card lc-flow" data-lc-flow><h3>두 사람의 운 흐름 겹쳐 보기</h3><p class="lc-sub">해마다 누구의 흐름이 여유 있는지 나란히 봐요 · 연도를 누르면 아래 내용이 바뀌어요</p>' +
        '<div class="lc-flegend"><span><i style="border-top:3px solid ' + SA.col + '"></i>' + esc(a) + '</span><span><i style="border-top:3px dashed ' + SB.col + '"></i>' + esc(b) + '</span></div>' +
        V.seg(FL.span, 'data-lc-fspan') + '<div class="pf-chart">' + V.svg(M, G, curY, FL.sel) + '</div>' +
        (narrow ? '' : keys) +
        (r ? '<div class="lc-fyear"><b>' + r.year + '년' + (r.year === curY ? ' · 올해' : '') + '</b><div class="lc-2">' + who(a, r.a, SA) + who(b, r.b, SB) + '</div><p>' + esc(PF.yearLine(r, D.names, true)) + '</p></div>' : '') +
        (narrow ? keys : '') +
        '<ul class="lc-flines">' + D.lines.map(function (l) { return '<li><b class="k-' + l.k + '">' + ICO[l.k] + '</b> ' + esc(l.t) + '</li>'; }).join('') + '</ul>' +
        '<p class="lc-note">각자의 사주로 본 해마다의 흐름을 겹친 그림이에요. 궁합 점수와는 따로이고, 관계가 잘되고 못되는 것을 정하지 않아요.</p></div>';
    } catch (e) { return ''; }
  }
  function flowRefresh() {
    var html = flowCard(); Array.prototype.forEach.call(root.document.querySelectorAll('[data-lc-flow]'), function (el) { el.outerHTML = html; });
  }
  function viewScript() {
    if ((R.LoveGroupView && root.GroupCompat) || !root.document) return Promise.resolve();
    var js = function (src) { return new Promise(function (ok, no) { var s = root.document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; root.document.head.appendChild(s); }); };
    // 2026-12-16: 여러 명 궁합 자세히 보기(무리 성격·사람별 역할·이럴 땐 이 사람·두 사람 양쪽 방향)는 compat-group.js 공용 화면을 쓴다
    return viewP || (viewP = (root.GroupCompat ? Promise.resolve() : js(GC_SRC).catch(function () { })).then(function () { return R.LoveGroupView ? null : js(VIEW_SRC); })
      .then(function () { styleGroup(); paint(); }, function () { viewP = null; }));
  }
  function styleGroup() { var d = root.document; if (!d || !R.LoveGroupView || d.getElementById('lg-style')) return; var s = d.createElement('style'); s.id = 'lg-style'; s.textContent = R.LoveGroupView.css(); d.head.appendChild(s); }
  function modeSeg() { return groupOn() && !GS.adding ? '<div class="lc-seg lg-mode" role="group" aria-label="궁합 방식"><button type="button" data-lc="mode-pair" aria-pressed="' + (S.mode !== 'group') + '">두 사람</button><button type="button" data-lc="mode-group" aria-pressed="' + (S.mode === 'group') + '">여러 명</button></div>' : ''; }
  var ROLE_OPTS = [['', '역할 없음'], ['parent', '부모'], ['child', '자녀'], ['spouse', '배우자'], ['sibling', '형제·자매'], ['grand', '조부모'], ['grandchild', '손주'], ['relative', '친척']];
  function groupPickHtml() {
    var fam = GS.rel === 'family', n = gCount(), q = S.status && S.status.quota, out = q && !q.unlimited && q.left <= 0, bad = n < 3 || n > 6;
    var row = function (key, name, sub, on, me) {
      return '<div class="lg-pick' + (on ? ' on' : '') + '"><label><input type="checkbox" ' + (me ? 'data-lc-gme' : 'data-lc-gsel="' + esc(key) + '"') + (on ? ' checked' : '') + '><b>' + esc(name) + '</b><span>' + esc(sub) + '</span></label>' +
        (fam && on && !me ? '<select data-lc-grole="' + esc(key) + '" aria-label="' + esc(name) + ' 역할">' + ROLE_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + ((GS.roles[key] || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : '') + '</div>';
    };
    var seg = '<div class="lc-seg" role="group" aria-label="관계">' + Object.keys(REL).map(function (k) { return '<button type="button" data-lc-gset="' + k + '" aria-pressed="' + (GS.rel === k) + '">' + REL[k] + '</button>'; }).join('') + '</div>';
    return '<div class="lc-intro"><p>가족·직장·친구처럼 <b>3~6명</b>이 함께 있을 때 누가 누구와 잘 맞물리고, 누가 무리를 이어 주는지, 언제 함께 움직이면 좋은지 보여 드려요. 한 번 보면 남은 횟수가 <b>1회</b>만 줄어요.</p>' + quotaLine() + '</div>' +
      '<div class="lc-form"><div class="lc-f"><span>어떤 사이인가요?</span>' + seg + '</div>' +
      '<div>' + row('me', S.name || '나', '내 사주', GS.me, true) + S.list.map(function (x) { var k = keyOf(x); return row(k, x.name || (x.year + '년생'), x.year + '.' + x.month + '.' + x.day + ' · ' + (x.gender === 'M' ? '남' : '여'), GS.sel.indexOf(k) >= 0, false); }).join('') + '</div>' +
      (S.list.length ? '' : '<p class="lc-muted">아직 저장된 사람이 없어요. 아래 ‘새 사람 입력’으로 함께 볼 사람을 넣어 주세요.</p>') +
      '<div class="lc-go"><button type="button" class="btn lc-btn" data-lc="gadd">+ 새 사람 입력</button><span class="lc-muted">최근 본 사람은 8명까지 저장돼요' + (fam ? ' · 가족이면 부모·자녀 같은 역할을 고를 수 있어요(표시용)' : '') + '</span></div>' +
      '<div class="lc-go"><button type="button" class="btn lc-btn lc-primary" data-lc="ggo"' + (GS.busy || out || bad ? ' disabled' : '') + '>' + (GS.busy ? '여러 사주를 맞대어 보는 중…' : '여러 명 궁합 보기') + '</button><span class="' + (bad ? 'lc-err' : 'lc-muted') + '">' + n + '명 골랐어요 · 3~6명</span>' + (GS.err || out ? '<span class="lc-err" role="alert">' + esc(GS.err || ERR['quota-out']) + '</span>' : '') + '</div>' + (out ? passBox() : '') + '</div>' +
      (GS.res ? '<p><button type="button" class="btn lc-btn" data-lc="gback">지난 결과 다시 보기</button></p>' : '');
  }
  function groupHtml() {
    if (GS.res && !GS.editing) {
      if (!R.LoveGroupView) { viewScript(); return '<p class="lc-muted">결과 화면을 불러오는 중…</p>'; }
      try { return ncGroup() + R.LoveGroupView.html(GS.res, GS.rel, { quota: quotaLine(), moreArrows: GS.more }); } catch (e) { return '<p class="lc-err">결과를 그리지 못했어요. 다시 시도해 주세요.</p>'; }
    }
    return groupPickHtml();
  }
  function submit() {
    if (GS.adding) { addToGroup(); return; }
    if (S.locked && S.standalone) { teaserSubmit(); return; }
    if (S.busy) return;
    var i = S.inp;
    if (!validDate(i)) { S.err = BAD_DATE; paint(); return; }
    S.err = ''; S.busy = true; paint();
    post({ a: 'run', partner: i, partnerName: i.name }).then(function (d) {
      S.busy = false;
      if (d && d.quota && S.status) S.status.quota = d.quota;
      if (d && d.ok) {
        S.res = d.result; S.resInp = Object.assign({}, i); S.rel = REL[i.rel] ? i.rel : 'lover'; S.editing = false;   // 폼에서 고른 관계로 결과를 연다(결과 화면 단추로 바꿔도 횟수는 그대로)
        var rec = Object.assign({}, i); S.list = [rec].concat(S.list.filter(function (x) { return keyOf(x) !== keyOf(rec); })).slice(0, 8); saveList(S.list);
        track('love_compat_view');
      } else if (d && (d.status === 401 || d.status === 402)) { S.locked = d.locked && d.locked.reason || 'purchase'; }
      else S.err = (d && (ERR[d.error] || d.message)) || '궁합을 보지 못했어요. 잠시 후 다시 시도해 주세요.';
      paint(); if (!S.editing) scrollTop();
    }).catch(function () { S.busy = false; S.err = '연결이 불안정해요. 잠시 후 다시 시도해 주세요.'; paint(); });
  }
  function track(name) { try { root.dispatchEvent(new CustomEvent('mt:track', { detail: { name: name, chapter: ID } })); } catch (e) { } }
  function scrollTop() { var el = root.document && root.document.querySelector('[data-lc-root]'); if (el && el.scrollIntoView) try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { } }

  // ───────── 결과(만세력 prResult 와 같은 구성) ─────────
  var EL = '木火土金水', EL_K = ['목', '화', '토', '금', '수'];
  var elTxt = function (e) { return EL_K[e] + '(' + EL[e] + ')'; };
  var BAND = function (s) { return s >= 72 ? 0 : s >= 50 ? 1 : 2; };
  var PART_TXT = {
    yong: ['서로 부족한 기운을 채워 줘요. 같이 있으면 힘이 나는 사이예요.', '기운 면에서는 크게 돕지도 해치지도 않아요.', '서로에게 필요한 기운이 아니라서, 오래 붙어 있으면 기운이 새요.'],
    dayStem: ['성향과 생각하는 방식이 잘 맞아요. 말이 통하는 사이예요.', '성향은 무난하게 맞춰 갈 수 있어요.', '생각하는 방식이 달라 자주 엇갈려요. 같은 말을 서로 다르게 알아듣는 사이예요.'],
    dayBranch: ['마음 깊은 곳이 통해요. 속마음을 편하게 터놓을 수 있어요.', '속마음은 무난하게 맞아요.', '마음자리가 부딪쳐요. 가까울수록 서운함과 마찰이 커져요.'],
    harmony: ['두 사람의 사주 전체가 잘 맞물려 있어요.', '맞물리는 자리와 부딪치는 자리가 섞여 있어요.', '사주 곳곳에서 부딪치는 자리가 많아 신경 쓸 일이 자주 생겨요.'],
    balance: ['한쪽이 끌고 한쪽이 받쳐 주는 균형이 좋아요.', '균형은 무난해요.', '둘 다 같은 쪽으로 치우쳐 있어서, 같은 약점이 둘에게서 한꺼번에 드러나요.'],
    tenGod: ['서로가 가진 십성이 상대에게 꼭 필요한 역할(보호·표현·성과·책임·협력)로 작동해요.', '서로 주고받는 역할에 도움과 부담이 같이 들어 있어요.', '서로가 주는 역할이 상대에겐 부담으로 다가와요. 역할을 따로 정해 두는 게 좋아요.'],
    relation: ['이 관계에서 기대하는 역할이 자연스럽게 맞물려요.', '이 관계에서 필요한 역할은 무난하게 맞춰 갈 수 있어요.', '이 관계에서 서로 기대하는 역할이 어긋나요. "그 정도는 해 줘야지"의 기준이 서로 달라요.'],
  };
  var REL_TIP = { lover: '중요한 얘기는 감정이 가라앉은 다음에 하세요. 기념일과 돈 문제는 미리 약속해 두는 것만으로 싸움이 절반으로 줄어요.', work: '역할과 책임을 문서로 나누고, 의견이 갈리면 근거 자료로 결정하세요.', friend: '서운한 건 쌓아 두지 말고 가볍게 바로 말하세요. 쌓아 둔 서운함엔 이자가 붙어요.', family: '가까운 사이일수록 말투가 제일 중요해요. 돌봄과 간섭의 선은 미리 정해 두세요.' };
  var SUMMARY = {
    lover: ['서로 부족한 곳을 채우고 속마음까지 통하는 짝이에요. 이런 궁합, 솔직히 흔하지 않아요.', '큰 틀에서 서로 힘이 되는 짝이에요. 싸워도 하루를 넘기지 않는 편이에요.', '잘 맞는 부분이 확실히 많은 짝이에요. 부딪치는 한두 군데만 알고 있으면 오래 편해요.', '무난한 짝이에요. 저절로 맞는 사이는 아니라서, 맞춰 가는 만큼만 깊어져요.', '끌림과 마찰이 같이 있는 짝이에요. 끌려서 만나고, 같은 이유로 싸워요. 속도와 표현 방식을 맞추지 않으면 오래 가기 어려워요.', '솔직히 자주 부딪치는 짝이에요. 감정이 오를 때의 규칙과 거리를 미리 정해 두지 않으면, 같은 싸움을 계속 되풀이해요.'],
    work: ['역할이 저절로 나뉘고 손발이 척척 맞는 파트너예요. 같이 일하면 진짜 득이 되는 사이예요.', '서로의 빈자리를 채워 주는 든든한 동료예요. 의견이 갈려도 결과로 금방 맞춰져요.', '같이 일하면 득이 많은 사이예요. 역할과 책임만 분명하면 성과가 나요.', '무난하게 협업하는 사이예요. 처음에 일하는 방식을 맞춰 두지 않으면 사소한 걸로 계속 걸려요.', '일하는 방식이 자주 엇갈리는 사이예요. "알아서 하겠지"가 제일 위험해요. 결정 기준과 역할은 글로 정해 두세요.', '솔직히 같이 일하면 마찰이 커지는 사이예요. 업무 범위를 나누고, 중요한 결정은 감이 아니라 근거 자료로 하세요.'],
    friend: ['말 안 해도 통하고 같이 있으면 편한, 오래 갈 친구예요.', '서로 힘이 되는 좋은 친구예요. 서운한 일이 생겨도 금방 풀려요.', '잘 맞는 구석이 많은 친구예요. 가끔 생기는 서운함만 바로 풀면 오래가요.', '편하게 어울리는 무난한 친구예요. 자주 볼수록 가까워지는 사이예요.', '취향이나 속도가 엇갈려 서운함이 쌓이기 쉬운 친구예요. 다른 점을 인정하지 않으면 "쟤는 왜 저래"만 남아요.', '솔직히 가까워질수록 부딪치는 친구예요. 적당한 거리가 오히려 이 우정을 오래 지켜요.'],
    family: ['서로 든든하게 받쳐 주는, 마음이 잘 통하는 가족이에요.', '서로 힘이 되는 가족이에요. 다퉈도 금방 풀리는 편이에요.', '대체로 잘 맞는 가족이에요. 생활 습관 몇 가지만 맞추면 편해요.', '무난한 가족 사이예요. 서로의 생활 방식을 존중할수록 사이가 좋아져요.', '가까운 만큼 부딪치기 쉬운 가족이에요. 돌봄과 간섭의 선을 같이 정하지 않으면 걱정이 잔소리로 바뀌어요.', '솔직히 말 한마디에도 마찰이 커지는 가족이에요. 각자의 공간과 시간을 지켜 주는 게 먼저예요.'],
  };
  var gradeIdx = function (s) { return s >= 90 ? 0 : s >= 80 ? 1 : s >= 70 ? 2 : s >= 60 ? 3 : s >= 50 ? 4 : 5; };
  var ZONE_B = { year: '집안 배경·어린 시절 습관', month: '일하는 방식·사회생활', day: '속마음·함께하는 일상', hour: '앞날 계획·자녀관' };
  var ZONE_S = { year: '집안에서 배운 가치관', month: '사회에서 보이는 모습', day: '생각과 성격', hour: '앞날에 대한 생각' };
  var POS_K = { year: '년', month: '월', day: '일', hour: '시' };
  var posName = function (p, kind) { return [].concat(p).map(function (k) { return POS_K[k] + (kind === 'stem' ? '간' : '지'); }).join('·'); };
  var TG_KW = { '비견': '나와 같은 편 — 형제·동료, 자립심과 경쟁', '겁재': '나와 닮은 경쟁자 — 승부욕, 재물 다툼', '식신': '내 재능과 솜씨 — 먹고사는 능력, 여유', '상관': '날카로운 표현력 — 창의력, 반항심', '편재': '크게 벌고 쓰는 돈 — 사업·투자, 넓은 활동', '정재': '꾸준히 모으는 돈 — 월급·저축, 성실함', '편관': '강한 압박 — 책임·권력, 위기 극복', '정관': '규칙과 명예 — 직장, 안정된 지위', '편인': '남다른 직관 — 특수한 공부, 영감', '정인': '배움과 보살핌 — 학문·자격, 후원' };
  // 쉬운 항목 이름은 서버가 compat-pair.js 의 PART_PLAIN 을 결과에 함께 보낸다
  function partPlain() { return (S.res && S.res.partPlain) || (root.PairCompat && root.PairCompat.PART_PLAIN) || {}; }
  var ul = function (arr, empty) { return arr && arr.length ? '<ul>' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="lc-muted">' + empty + '</p>'; };
  function scene(r, Rr) {
    var Z = r.kind === 'stem' ? ZONE_S : ZONE_B, za = [].concat(r.aPos).map(function (k) { return Z[k]; }).join(', '), zb = [].concat(r.bAll || r.bPos).map(function (k) { return Z[k]; }).join(', ');
    if (za === zb) return '두 사람의 ' + za + '에서 드러나요.';
    return esc(Rr.names.a) + '의 ' + josa(za, '과/와') + ' ' + esc(Rr.names.b) + '의 ' + zb + ' 사이에서 드러나요.';
  }
  function relGroups(rels) {
    var m = {}, order = [], w = function (r) { return r.txt[4] * 2 + (r.txt[0] === 'bad' ? 1 : 0); };
    rels.forEach(function (r) { var k = r.kind + ':' + [].concat(r.aPos).join('-') + '|' + [].concat(r.bAll || r.bPos).join('-'); if (!m[k]) { m[k] = []; order.push(k); } m[k].push(r); });
    return order.map(function (k) { return m[k].sort(function (a, b) { return w(b) - w(a); }); });
  }
  function relCard(rs, Rr) {
    var r = rs[0], t = r.txt, strong = Math.max(1, Math.min(3, Math.round(Math.max.apply(null, rs.map(function (x) { return x.txt[4]; })))));
    var also = rs.slice(1).map(function (x) { return '<b>' + esc(x.type) + '</b> ' + esc(x.txt[1]); });
    return '<article class="lc-rel tone-' + t[0] + '"><div class="lc-rel-top">' + rs.map(function (x) { return '<span class="lc-badge">' + esc(x.type) + '</span>'; }).join('') + '<span class="lc-muted">' + rs.map(function (x) { return esc(x.name); }).join(' · ') + '</span><span class="lc-str" title="영향 세기">' + '●●●'.slice(0, strong) + '○○○'.slice(0, 3 - strong) + '</span></div>' +
      '<div class="lc-muted">' + esc(Rr.names.a) + '의 ' + posName(r.aPos, r.kind) + ' ↔ ' + esc(Rr.names.b) + '의 ' + posName(r.bAll || r.bPos, r.kind) + '</div>' +
      '<p><b>' + esc(t[1]) + '</b></p><p><b>어디서 나타나요</b> ' + scene(r, Rr) + '</p>' + (also.length ? '<p><b>같은 자리에 함께</b> ' + also.join(' · ') + '</p>' : '') + '<p>' + esc(t[2]) + '</p><p class="lc-tip">' + esc(t[3]) + '</p></article>';
  }
  var AM_POS = { year: '연', month: '월', day: '일', hour: '시' };
  function amRec(r, a, b) {
    var posTxt = function (p) { var s = String(p), id = s.split(':').pop(), ow = s.indexOf(':') >= 0 ? s.split(':')[0] : ''; return (ow ? (ow === 'A' ? a : b) + ' ' : '') + (AM_POS[id] || id); };
    var title = r.type === 'stem-hidden-stem' ? r.stem + '·' + r.branch + '(' + r.hiddenStem + ') ' + (r.samePillar ? '간지 암합' : '명암합') : r.branchA + r.branchB + ' 암합';
    var where = (r.positions || []).map(function (pp) { return pp.map(posTxt).join('–'); }).join(' · '), tx = r.text || {};
    var tg = (r.relatedTenGods || []).map(function (t) { return t.stem + ' ' + t.tenGod; }).join(' · ');
    var depth = r.type === 'stem-hidden-stem' ? r.branch + ' 속 ' + r.depth + ' ' + r.hiddenStem : r.branchA + ' 속 ' + (r.depthA || '-') + ' ' + r.hiddenStemA + ' · ' + r.branchB + ' 속 ' + (r.depthB || '-') + ' ' + r.hiddenStemB;
    return '<div class="lc-am"><div class="lc-am-h"><b>' + esc(title) + '</b><span class="lc-muted">' + esc(r.combination) + ' ' + esc(r.element) + ' · ' + esc(where) + '</span></div><p>' + esc(tx.general || '') + (tx.love ? '<br><b>인연</b> ' + esc(tx.love) : '') + '</p><p class="lc-muted">' + esc(depth) + ' · 십성 ' + esc(tg) + '</p></div>';
  }
  function amhapCard(res) {
    var recs = res.amhap || [], a = res.names.a, b = res.names.b;
    var br = recs.filter(function (r) { return r.type === 'branch-hidden-stem'; }), my = recs.filter(function (r) { return r.type !== 'branch-hidden-stem'; }), dayLink = recs.filter(function (r) { return r.loveLink; }).length;
    return '<div class="lc-card"><h3>숨은 인연 — 암합 분석</h3><p class="lc-sub">두 사람의 지지·지장간을 교차해 본 보조 해석 · 궁합 점수에는 넣지 않아요</p>' +
      '<p>' + (recs.length ? '두 사람 사이에 지지 암합 ' + br.length + '개, 명암합 ' + my.length + '개가 있어요' + (dayLink ? ' · 그중 ' + dayLink + '개는 일지(배우자궁)나 배우자 자리 십성과 이어져 있어요' : '') + '. 겉으로 드러나는 관계와 별개로 서로에게 느끼는 내면의 끌림을 보여 주는 자리예요.' : '두 사람 사이에 확인되는 기본 암합이 없어요. 암합이 없다고 인연이 약하다는 뜻은 아니에요.') + '</p>' +
      (br.length ? br.map(function (r) { return amRec(r, a, b); }).join('') : '') +
      (my.length ? '<details class="lc-fold"><summary>천간과 지장간의 명암합 ' + my.length + '개</summary>' + my.map(function (r) { return amRec(r, a, b); }).join('') + '</details>' : '') +
      '<p class="lc-note">암합이 많다고 좋은 궁합이고 없다고 나쁜 궁합인 것은 아니에요. ' + esc(res.amhapNote || '') + '</p></div>';
  }
  function dayCard(res) {
    var d = res.day; if (!d) return '';
    return '<div class="lc-card"><h3>상대 일주 적합도</h3><p class="lc-sub">내 원국 기준으로 60일주를 줄 세웠을 때 상대 일주(' + esc(res.gz.b) + ')의 자리</p>' +
      '<p><b>' + d.of + '개 일주 중 ' + d.rank + '번째</b>로 내 사주와 잘 맞는 일주예요 (적합도 <b>' + d.score + '점</b>' + (d.type ? ' · ' + esc(d.type) : '') + ').</p>' + ul(d.reasons.concat(d.cautions), '') +
      '<p class="lc-note">상대의 전체 원국이 아니라 일간·일지만 내 원국과 비교한 지표라, 위 궁합 점수와는 다를 수 있어요.</p></div>';
  }
  // 2026-12-08 궁합 결과 맨 위: 두 사람의 일주 포스터를 둥근 사각 프로필 사진처럼 보여 준다.
  //   포스터는 일주 각성 영상 설정(/api/awakening)의 posterUrl — 타임라인 '한눈에 보는 나' 사진과 같은 출처·같은 저장 키(mt_tl_poster:일주:성별).
  //   그림이 없거나 못 불러오면 자리만 비운 채(글자 일주 표시는 그대로) 둔다.
  var AVA = {};
  function juOf(gz) { var M = root.Manse; if (!M || !M.STEM || !gz) return ''; var s = M.STEM.indexOf(String(gz).charAt(0)), b = M.BR.indexOf(String(gz).charAt(1)); return s >= 0 && b >= 0 ? M.STEM_K.charAt(s) + M.BR_K.charAt(b) : ''; }
  function avaHtml(gz, g, nm) {
    var ju = juOf(gz); g = g === 'F' ? 'F' : 'M'; if (!ju) return '';
    var key = ju + ':' + g, u = AVA[key]; if (u === undefined) { try { u = root.sessionStorage.getItem('mt_tl_poster:' + key) || undefined; } catch (e) { } if (u) AVA[key] = u; }
    return '<span class="lc-ava' + (u ? ' on' : '') + '" data-lc-ava="' + esc(key) + '"><img alt="' + esc(nm + ' · ' + ju + '일주') + '" decoding="async"' + (u ? ' src="' + esc(u) + '"' : '') + '></span>';
  }
  function fillAva() {
    var d = root.document; if (!d || !root.fetch) return;
    Array.prototype.forEach.call(d.querySelectorAll('[data-lc-ava]:not(.on)'), function (box) {
      var key = box.getAttribute('data-lc-ava'), show = function (u) { if (!u || !box.isConnected) return; var im = box.querySelector('img'); im.onload = function () { box.classList.add('on'); }; im.src = u; };
      if (AVA[key]) return show(AVA[key]); if (AVA[key] === '') return;
      var p = AVA['p:' + key] || (AVA['p:' + key] = root.fetch('/api/awakening?pillar=' + encodeURIComponent(key.split(':')[0]) + '&gender=' + key.split(':')[1]).then(function (r) { return r.ok ? r.json() : null; }).then(function (x) {
        var u = x && ((x.video && x.video.posterUrl) || (x.fallback && x.fallback.posterUrl) || (x.ilgan && x.ilgan.posterUrl)) || '';
        AVA[key] = u; if (u) try { root.sessionStorage.setItem('mt_tl_poster:' + key, u); } catch (e) { } return u;
      }).catch(function () { AVA[key] = ''; return ''; }));
      p.then(show);
    });
  }
  function resultHtml() {
    var res = S.res, Rr = res.views[S.rel] || res.views.lover, a = Rr.names.a, b = Rr.names.b, sc = Rr.score, gi = gradeIdx(sc), D = Rr.directions, S3 = Rr.summary3, PP = partPlain();
    var relSeg = '<div class="lc-seg" role="group" aria-label="관계">' + Object.keys(REL).map(function (k) { return '<button type="button" data-lc-rel="' + k + '" aria-pressed="' + (S.rel === k) + '">' + REL[k] + '</button>'; }).join('') + '</div>';
    var hero = '<div class="lc-hero tone-' + esc(Rr.grade.tone) + '"><div class="lc-names"><div>' + avaHtml(res.gz.a, S.me && S.me.gender, a) + '<span>' + esc(a) + '</span><b>' + esc(res.gz.a) + '</b></div><i aria-hidden="true">♡</i><div>' + avaHtml(res.gz.b, S.resInp && S.resInp.gender, b) + '<span>' + esc(b) + '</span><b>' + esc(res.gz.b) + '</b></div></div>' +
      '<div class="lc-ring" style="--p:' + sc + '"><div><b>' + sc + '</b><span>점</span></div></div><div class="lc-grade"><span class="lc-gb">' + esc(Rr.grade.name) + '</span><span class="lc-muted">' + esc(Rr.relLabel) + ' 기준</span></div>' +
      '<div class="lc-acts"><button type="button" class="btn lc-btn" data-lc="edit">상대 바꾸기</button>' + relSeg + '</div>' + quotaLine() + '</div>';
    if (!D || !D.ab || !D.ab.plain) return hero + '<div class="lc-card"><p>' + esc(SUMMARY[Rr.rel] ? SUMMARY[Rr.rel][gi] : '') + '</p></div>' + amhapCard(res);
    var used = {}, key = function (t) { return String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
    var once = function (arr) { return arr.filter(Boolean).map(function (t) { if (/<b>/.test(t)) { var k = key(t); if (!k || used[k]) return ''; used[k] = 1; return t; } return String(t).split(/(?<=[.!?])\s+/).filter(function (x) { var k = key(x); if (!k || used[k]) return false; used[k] = 1; return true; }).join(' '); }).filter(Boolean); };
    var rels = (function (arr) { var seen = {}; return arr.filter(function (x) { var k = x.name + x.aPos.join() + x.bPos; if (seen[k]) return false; seen[k] = 1; return true; }); })(Rr.relations || []);
    var groups = relGroups(rels), goodG = groups.filter(function (g) { return g[0].tone === 'good'; }), badG = groups.filter(function (g) { return g[0].tone === 'bad'; });
    var relPlain = function (g) { var r = g[0]; return '<b>' + esc(r.txt[1]) + '</b> — ' + scene(r, Rr) + ' ' + esc(r.txt[2]); };
    var lead = (SUMMARY[Rr.rel] || SUMMARY.lover)[gi] + (PP[Rr.best.key] && PP[Rr.worst.key] ? ' 가장 힘이 되는 건 ' + josa(PP[Rr.best.key], '이고/고') + ', 가장 신경 쓸 곳은 ' + josa(PP[Rr.worst.key], '이에요/예요') + '.' : '');
    var helpA = D.ab.plain.help.slice(), helpB = D.ba.plain.help.slice();
    if (D.ab.best && D.ba.best && D.ab.best.g === D.ba.best.g && helpA[0] && helpB[0]) {
      var pre = function (d) { return (d.from === '나' ? '나는' : josa(d.from, '은/는')) + ' ' + (d.to === '나' ? '나에게' : d.to + '에게') + ' '; };
      if (helpA[0].indexOf(pre(D.ab)) === 0) helpA[0] = '두 사람은 서로에게 ' + helpA[0].slice(pre(D.ab).length);
      if (helpB[0].indexOf(pre(D.ba)) === 0) helpB[0] = helpB[0].replace(/^[^.]*\.\s*/, '');
    }
    var LOW = '배우자로 끌리는 기운이 적어', ia = helpA.findIndex(function (x) { return x.indexOf(LOW) >= 0; }), ib = helpB.findIndex(function (x) { return x.indexOf(LOW) >= 0; });
    if (ia >= 0 && ib >= 0) { helpA[ia] = '두 사람 모두 서로에게 배우자로 끌리는 기운이 적어, 설렘보다 편안함으로 이어지는 사이예요.'; helpB.splice(ib, 1); }
    var sHelp = once([helpA[0], helpB[0]]), sBad = once([D.ab.plain.burden[0], D.ba.plain.burden[0]]);
    if (badG[0] && sBad.length < 3) { var t0 = relPlain(badG[0]); if (once([t0]).length) sBad.push(t0); }
    var advA = D.ab.plain.advice.slice(), advB = D.ba.plain.advice.slice();
    if (D.ab.best && D.ba.best && D.ab.best.g === D.ba.best.g && advA[1] && advB[1]) { advA[1] = advA[1].replace(/^.+?에게 /, '서로에게 '); advB.splice(1, 1); }
    var sTip = once([S3 && S3.grow[0], advA[0], advB[0], badG[0] && badG[0][0].txt[3]]).slice(0, 4);
    var asym = Rr.asym && Rr.asym.plain ? once([Rr.asym.plain])[0] : '';
    var glance = '<div class="lc-card"><h3>한눈에 정리</h3><p class="lc-lead">' + esc(lead) + '</p>' + (asym ? '<p>' + esc(asym) + '</p>' : '') + '<div class="lc-3">' +
      '<div class="lc-box good"><b>서로에게 도움 되는 점</b>' + ul(sHelp, '뚜렷하게 맞는 점은 솔직히 적어요.') + '</div>' +
      '<div class="lc-box bad"><b>갈등이 생기는 이유</b>' + (sBad.length ? '<ul>' + sBad.map(function (x) { return '<li>' + (/<b>/.test(x) ? x : esc(x)) + '</li>'; }).join('') + '</ul>' : '<p class="lc-muted">크게 부딪치는 점은 없어요.</p>') + '</div>' +
      '<div class="lc-box"><b>이렇게 해 보세요</b>' + ul(sTip.length ? sTip : [REL_TIP[Rr.rel]], '') + '</div></div></div>';
    var dirPlain = function (d, help, adv) {
      var h = once(help), bd = once(d.plain.burden), ad = once(adv); if (!h.length && !bd.length && !ad.length) return '';
      return '<div class="lc-box"><b>' + esc(d.from) + ' → ' + esc(d.to) + '</b>' + (h.length ? '<div class="lc-k">더 주는 도움</div>' + ul(h) : '') + (bd.length ? '<div class="lc-k">조심할 점</div>' + ul(bd) : '') + (ad.length ? '<div class="lc-k">이렇게 해 보세요</div>' + ul(ad) : '') + '</div>';
    };
    var dAB = dirPlain(D.ab, helpA, advA), dBA = dirPlain(D.ba, helpB, advB);
    var dirs = dAB || dBA ? '<div class="lc-card"><h3>서로에게 주는 것</h3><p class="lc-sub">한쪽이 받는 것과 다른 쪽이 받는 것은 다를 수 있어요</p><div class="lc-2">' + dAB + dBA + '</div></div>' : '';
    var relOver = [];
    if (groups.length) {
      relOver.push('두 사람의 사주가 맞닿는 자리가 ' + groups.length + '곳 있어요. ' + (goodG.length && badG.length ? '그중 ' + goodG.length + '곳은 서로 끌어당기고 ' + badG.length + '곳은 부딪쳐, ' + (goodG.length > badG.length ? '끌림이 조금 더 큰 사이예요' : goodG.length < badG.length ? '부딪침이 조금 더 많은 사이예요' : '끌림과 부딪침이 비슷하게 섞인 사이예요') + '.' : goodG.length ? '대부분 서로 끌어당기는 자리라 큰 틀에서 잘 맞물려요.' : badG.length ? '대부분 부딪치는 자리라, 가까울수록 규칙과 거리를 정해 두는 편이 좋아요.' : '대부분 예민하게 얽히는 자리예요.'));
      once([goodG[0] && relPlain(goodG[0]), badG[0] && relPlain(badG[0])]).forEach(function (x) { relOver.push(x); });
    }
    var relSec = '<div class="lc-card"><h3>두 사람의 간지 관계</h3><p class="lc-sub">종합 해석 · 개별 근거는 펼쳐서</p>' + (groups.length ? '<ul>' + relOver.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><details class="lc-fold"><summary>개별 관계 근거 ' + groups.length + '개 보기</summary>' + groups.map(function (g) { return relCard(g, Rr); }).join('') + '</details>' : '<p>두 사람 사이에 뚜렷한 합·충이 없어요. 크게 끌리지도 부딪치지도 않는 담백한 사이예요.</p>') + '</div>';
    var rows = Rr.parts.map(function (p) { return '<div class="lc-part"><div><b>' + esc(p.label) + '</b><span>' + p.score + '</span></div><i style="width:' + p.score + '%"></i><p class="lc-muted">' + esc((PART_TXT[p.key] || [])[BAND(p.score)] || '') + '</p></div>'; }).join('');
    var tgLine = function (who, other, tg) { return '<li><b>' + esc(other) + '</b>의 일간은 <b>' + esc(who) + '</b>에게 <b>' + esc(tg) + '</b> — ' + esc(TG_KW[tg] || '') + '</li>'; };
    var evDir = function (d) { return '<div class="lc-box"><b>' + esc(d.from) + ' → ' + esc(d.to) + ' · ' + d.score + '</b><p class="lc-muted">' + (d.best ? '가장 크게 채워 주는 십성: ' + esc(d.best.name) + '(' + elTxt(d.best.e) + ')' : '뚜렷하게 채워 주는 십성이 적어요.') + (d.element ? ' · 오행으로는 ' + elTxt(d.element.e) + '(' + esc(d.element.role) + ')' : '') + '</p><div class="lc-k">근거 — 도움</div>' + ul(d.help, '뚜렷한 도움은 적어요.') + '<div class="lc-k">근거 — 부담</div>' + ul(d.burden, '크게 부담되는 점은 없어요.') + '</div>'; };
    var ip = Rr.interplay || [];
    var evidence = '<details class="lc-card lc-fold lc-ev"><summary><b>명리학적 근거 모두 보기</b> <span class="lc-muted">항목별 점수 · 십성·오행 · 일간 · 원국 상호작용</span></summary>' +
      '<h4>항목별 점수</h4>' + rows + (Rr.relWhy ? '<p class="lc-note">' + esc(Rr.relWhy) + ' (반영 비율 ' + Rr.parts.map(function (p) { return p.label + ' ' + p.weight + '%'; }).join(' · ') + ')</p>' : '') +
      '<h4>양방향 근거(십성·오행)</h4><div class="lc-2">' + evDir(D.ab) + evDir(D.ba) + '</div>' +
      '<h4>일간으로 본 서로의 자리 · 강약</h4><ul>' + tgLine(a, b, Rr.stems.aSeesB) + tgLine(b, a, Rr.stems.bSeesA) + (Rr.stems.hap ? '<li><b>일간끼리 천간합</b> — 마음이 쉽게 끌리는 인연이에요.</li>' : '') + (Rr.stems.chung ? '<li><b>일간끼리 천간충</b> — 생각이 정면으로 맞서 말다툼이 잦아요.</li>' : '') + '<li>강약: ' + esc(a) + ' ' + esc(Rr.strength.a) + ' · ' + esc(b) + ' ' + esc(Rr.strength.b) + '</li>' + (Rr.balanceNotes || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      (ip.length ? '<h4>원국 상호작용</h4>' + ul(ip.map(function (x) { return x.text; })) : '') + (res.hourKnown && !res.hourKnown.b ? '<p class="lc-note">상대의 태어난 시각을 몰라 시주 없이 비교했어요.</p>' : '') + '</details>';
    var cvx = root.MantraCompatVerdict, verdictCard = res.verdict && cvx ? (cvx.injectCss(), '<div class="lc-card lc-cv"><h3>관계 흐름, 솔직하게</h3>' + cvx.plainHtml(res.verdict, { rel: S.rel, esc: esc }) + '</div>') : '';
    return hero + glance + verdictCard + flowCard() + dirs + relSec + amhapCard(res) + dayCard(res) + aptPairCard(Rr) + evidence + '<p class="lc-note">궁합 점수는 두 사람의 사주를 견주어 본 참고 점수예요. 잘될 확률이 아니니, 같은 점수라도 서로 맞춰 가는 만큼 관계는 달라져요.</p>';
  }

  // 두 사람이 함께 하면 좋은 활동(2026-11-25, aptitude-chapters.js pairHtml — 스위치 aptChapters). 서버 호출 없이 두 명식을 화면에서 계산한다
  var aptCache = { key: '', html: '' };
  function aptPairCard(Rr) {
    var AC = R.AptChapters, M = root.Manse, p = S.resInp; if (!AC || !AC.on || !AC.pairHtml || !M || !S.me || !p) return '';
    var key = JSON.stringify([S.me, p, Rr.names]); if (aptCache.key === key) return aptCache.html;
    var html = ''; try {
      var inB = { year: +p.year, month: +p.month, day: +p.day, hour: p.hourUnknown ? null : +p.hour, minute: +p.minute || 0, calendar: p.calendar, leap: !!p.leap, gender: p.gender, lon: +p.lon || 126.98 };
      var inA = Object.assign({}, S.me); if (inA.hourUnknown) inA.hour = null; delete inA.hourUnknown;
      html = AC.pairHtml(M, M.compute(inA), M.compute(inB), Rr.names.a, Rr.names.b) || '';
    } catch (e) { html = ''; }
    aptCache = { key: key, html: html }; return html;
  }

  // ───────── 그리기 ─────────
  function rootHtml() {
    if (!S.me) return '<p class="lc-muted">사주 정보를 불러오는 중…</p>';
    if (S.locked) return S.standalone ? standaloneLocked() : lockHtml();
    if (S.standalone && !S.checked) return '<p class="lc-muted" data-lc-wait>궁합 정보를 불러오는 중…</p>';   // 산 사람인지 모를 때 입력 폼을 먼저 보이지 않는다
    if (groupOn() && S.mode === 'group' && !GS.adding) return modeSeg() + groupHtml();
    if (GS.adding) return '<div class="lc-intro"><p><b>여러 명 궁합에 넣을 사람</b>을 입력해 주세요. 저장만 하고 횟수는 쓰지 않아요.</p></div>' + formHtml();
    if (S.res && !S.editing) return modeSeg() + ncPair() + resultHtml();
    return modeSeg() + '<div class="lc-intro"><p>상대의 생년월일을 넣으면 <b>점수·한눈에 정리·서로에게 주는 것·간지 관계·숨은 인연(암합)</b>까지 바로 보여 드려요. ' + (S.standalone ? '궁합을 보유한 동안(12개월)' : '인연운 심화를 보유한 동안') + ' 상대를 바꿔 가며 볼 수 있어요.</p>' + quotaLine() + '</div>' + formHtml() + (S.res ? '<p><button type="button" class="btn lc-btn" data-lc="back">지난 결과 다시 보기</button></p>' : '');
  }
  function paint() {
    if (!root.document) return;
    Array.prototype.forEach.call(root.document.querySelectorAll('[data-lc-root]'), function (el) { el.innerHTML = rootHtml(); el.setAttribute('data-lc-ready', '1'); });
    fillAva();
  }
  function ensure() {
    var d = root.document; if (!d) return;
    var fresh = d.querySelector('[data-lc-root]:not([data-lc-ready])'); if (!fresh) return;
    if (!S.list.length) S.list = loadList();
    paint(); loadStatus(!!S.locked);   // 잠겨 있던 화면이 다시 그려지면(로그인·구매 뒤) 권한을 다시 확인한다
  }
  var watching = false;
  function watch() {
    if (watching || !root.document || !root.MutationObserver) return;
    try { if (/\/admin\//.test(root.location.pathname)) return; } catch (e) { }   // 관리자 '내용 확인'은 입력 폼 모양만 보여 준다
    watching = true;
    style();
    var queued = false, mo = new root.MutationObserver(function () { if (queued) return; queued = true; (root.requestAnimationFrame || setTimeout)(function () { queued = false; ensure(); }); });
    var start = function () { mo.observe(root.document.body, { childList: true, subtree: true }); ensure(); };
    if (root.document.body) start(); else root.addEventListener('DOMContentLoaded', start);
    root.document.addEventListener('click', onClick, true);
    root.document.addEventListener('submit', function (e) { var f = e.target && e.target.closest && e.target.closest('[data-lc-form]'); if (!f) return; e.preventDefault(); readForm(f); submit(); }, true);
    root.document.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.closest || !t.closest('[data-lc-root]')) return;
      if (t.hasAttribute('data-lc-gme')) { GS.me = !!t.checked; GS.err = ''; gSave(); paint(); return; }
      if (t.hasAttribute('data-lc-gsel')) { var k = t.getAttribute('data-lc-gsel'); GS.sel = GS.sel.filter(function (x) { return x !== k; }); if (t.checked) GS.sel.push(k); GS.err = ''; gSave(); paint(); return; }
      if (t.hasAttribute('data-lc-grole')) { GS.roles[t.getAttribute('data-lc-grole')] = t.value; gSave(); return; }
      var f = t.closest('[data-lc-form]'); if (f) { readForm(f); var fk = t.getAttribute('data-f'); if (fk === 'year' || fk === 'month' || fk === 'leap') { S.err = ''; paint(); } }   // 해·달·윤달이 바뀌면 날 수와 윤달 칸을 다시 그린다
    }, true);
  }
  function onClick(e) {
    var t = e.target && e.target.closest && e.target.closest('[data-lc],[data-lc-fy],[data-lc-fspan],[data-lc-set],[data-lc-rel],[data-lc-pick],[data-lc-del],[data-lc-gset],[data-lc-grel]'); if (!t || !t.closest('[data-lc-root]')) return;
    e.preventDefault(); e.stopPropagation();
    var f = t.closest('[data-lc-root]').querySelector('[data-lc-form]'); if (f) readForm(f);
    if (t.hasAttribute('data-lc-fy')) { FL.sel = +t.getAttribute('data-lc-fy'); flowRefresh(); return; }
    if (t.hasAttribute('data-lc-fspan')) { if (flowReady()) { FL.span = root.MantraPairFlowView.spanKey(t.getAttribute('data-lc-fspan')); root.MantraPairFlowView.reset(); flowRefresh(); } return; }
    if (t.hasAttribute('data-lc-set')) { var kv = t.getAttribute('data-lc-set').split(':'); S.inp[kv[0]] = kv[1]; if (kv[0] === 'calendar' && kv[1] !== 'lunar') S.inp.leap = false; paint(); return; }
    if (t.hasAttribute('data-lc-rel')) { S.rel = t.getAttribute('data-lc-rel'); if (S.inp) S.inp.rel = S.rel; paint(); return; }
    if (t.hasAttribute('data-lc-pick')) { var p = S.list[+t.getAttribute('data-lc-pick')]; if (p) { S.inp = Object.assign(defaults(), p); S.err = ''; } paint(); return; }
    if (t.hasAttribute('data-lc-del')) { S.list.splice(+t.getAttribute('data-lc-del'), 1); saveList(S.list); paint(); return; }
    if (t.hasAttribute('data-lc-gset')) { GS.rel = t.getAttribute('data-lc-gset'); gSave(); paint(); return; }
    if (t.hasAttribute('data-lc-grel')) { GS.rel = t.getAttribute('data-lc-grel'); gSave(); paint(); return; }   // 결과 화면: 관계 네 가지는 이미 계산돼 있어 횟수를 다시 쓰지 않는다
    var a = t.getAttribute('data-lc');
    if (a === 'mode-pair' || a === 'mode-group') { S.mode = a === 'mode-group' ? 'group' : 'pair'; if (S.mode === 'group') viewScript(); paint(); return; }
    if (a === 'gadd') { GS.adding = true; S.inp = defaults(); S.err = ''; paint(); scrollTop(); return; }
    if (a === 'gcancel') { GS.adding = false; S.err = ''; S.mode = 'group'; paint(); return; }
    if (a === 'ggo') { gSubmit(); return; }
    if (a === 'gedit') { GS.editing = true; GS.err = ''; paint(); scrollTop(); return; }
    if (a === 'gback') { GS.editing = false; paint(); scrollTop(); return; }
    if (a === 'garrows') { GS.more = !GS.more; paint(); return; }
    if (a === 'edit') { S.editing = true; S.err = ''; paint(); scrollTop(); }
    else if (a === 'back') { S.editing = false; paint(); scrollTop(); }
    else if (a === 'pass') { buyPass(t); }
    else if (a === 'buy' && R.Paywall && S.chapter) { try { R.Paywall.show(S.chapter, { worldName: '인연운 심화' }); } catch (err) { } }
    else if (a === 'buycpm') showCpm();
  }
  function style() {
    var d = root.document; if (!d || d.getElementById('lc-style')) return;
    var s = d.createElement('style'); s.id = 'lc-style';
    s.textContent = '.lc-root{text-align:left;color:var(--ink,#EDE8DC);line-height:1.7}.lc-root .lc-muted{color:var(--ink3,#8A8678);font-size:.86rem}.lc-root p{margin:6px 0}' +
      '.lc-q{font-size:.88rem;color:var(--ink2,#BDB8AB);margin:10px 0}.lc-q b{color:var(--gold,#D5B97F);font-size:1.05rem}.lc-q span{color:var(--ink3,#8A8678)}.lc-q0 b{color:var(--red,#D9694F)}' +
      '.lc-form{display:flex;flex-direction:column;gap:12px;margin-top:8px}.lc-row{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}.lc-f{display:flex;flex-direction:column;gap:6px;min-width:0}.lc-f>span{font-size:.82rem;color:var(--ink2,#BDB8AB)}' +
      '.lc-root input[data-f=name],.lc-root select{font:inherit;color:var(--ink,#EDE8DC);background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:9px 10px;min-height:44px;box-sizing:border-box}.lc-root input[data-f=name]{width:100%;max-width:360px}.lc-root select option{color:#111}' +
      '.lc-sel{display:flex;flex-wrap:wrap;gap:6px}.lc-ck{display:flex;align-items:center;gap:6px;font-size:.9rem;min-height:44px}' +
      '.lc-seg{display:inline-flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:12px;background:rgba(255,255,255,.06)}.lc-seg button{font:inherit;font-size:.9rem;color:var(--ink2,#BDB8AB);background:none;border:0;border-radius:9px;padding:8px 14px;min-height:40px;cursor:pointer}.lc-seg button[aria-pressed=true]{background:#c8463b;color:#fff;font-weight:800;box-shadow:0 0 0 1px #ea6b5f inset}.lc-pass{margin:14px 0 0;padding:14px 16px;border-radius:14px;border:1px solid rgba(213,185,127,.45);background:rgba(213,185,127,.07)}.lc-pass p{margin:.2em 0 .5em}.lc-qbuy{font:inherit;font-size:.8rem;margin-left:6px;padding:3px 10px;border-radius:999px;border:1px solid rgba(213,185,127,.5);background:none;color:var(--gold,#D5B97F);cursor:pointer}' +
      '.lc-btn{min-height:44px;border-radius:10px}.lc-primary{border-color:var(--gold,#D5B97F)!important;font-weight:700}.lc-btn[disabled]{opacity:.55}.lc-go{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.lc-err{color:#FF9C8A;font-size:.9rem}.lc-note{font-size:.8rem;color:var(--ink3,#8A8678)}' +
      '.lc-recent{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.82rem;color:var(--ink2,#BDB8AB)}.lc-chip{display:inline-flex;border:1px solid rgba(255,255,255,.16);border-radius:99px;overflow:hidden}.lc-chip button{font:inherit;color:var(--ink,#EDE8DC);background:none;border:0;padding:6px 10px;min-height:36px;cursor:pointer}.lc-chip .lc-x{color:var(--ink3,#8A8678);padding:6px 9px}' +
      '.lc-lock{padding:16px;border:1px solid var(--line,rgba(205,178,122,.2));border-radius:14px;background:rgba(255,255,255,.03)}' +
      '.lc-hero{text-align:center;padding:18px 12px;border:1px solid var(--line,rgba(205,178,122,.2));border-radius:16px;background:rgba(255,255,255,.03)}.lc-names{display:flex;justify-content:center;align-items:center;gap:22px}.lc-names div{display:flex;flex-direction:column}.lc-names span{font-size:.8rem;color:var(--ink3,#8A8678)}.lc-names b{font-family:var(--f-serif,serif);font-size:1.5rem}.lc-names i{color:var(--red,#D9694F);font-style:normal}' +
      '.lc-ava{display:block;box-sizing:border-box;width:clamp(88px,26vw,118px);height:clamp(88px,26vw,118px);flex:none;margin:0 auto 8px;padding:3px;border-radius:18%;background:conic-gradient(from 210deg,#cdb27a,#f3e3b8,#8a6f3d,#cdb27a);box-shadow:0 0 24px rgba(205,178,122,.22);opacity:.25;transition:opacity .5s}.lc-ava.on{opacity:1}.lc-ava img{display:block;width:100%;height:100%;border-radius:15%;object-fit:cover;object-position:50% 18%;background:#0b0e17;border:2px solid #0b0e17}.lc-ava img:not([src]){visibility:hidden}' +
      '.lc-veil-wrap{margin:4px 0}.lc-veil{filter:blur(7px);-webkit-user-select:none;user-select:none;pointer-events:none}p.lc-veil{filter:blur(5px);opacity:.6}.lc-veil-msg{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:6px;padding:0 8px;text-align:center}.lc-veil-msg b{font-size:1.02rem}.lc-veil-msg span{font-size:.86rem;color:var(--ink2,#BDB8AB)}.lc-veil-go{margin-top:6px}' +
      '.lc-offer{border-color:rgba(213,185,127,.45)}.lc-offer-k{font-size:.82rem;letter-spacing:.04em;color:var(--gold,#D5B97F)}.lc-offer-p{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.lc-offer-p b{font-size:1.6rem}.lc-offer-p span{color:var(--ink2,#BDB8AB)}.lc-offer-l{margin:8px 0 12px;padding-left:1.1em;font-size:.92rem}.lc-offer-l li{margin:3px 0}.lc-offer-go{width:100%;margin:4px 0 6px}.lc-offer a{color:inherit}.lc-try{margin-top:16px}' +
      '.lc-ring{--p:0;width:118px;height:118px;margin:14px auto;border-radius:50%;background:conic-gradient(var(--gold,#D5B97F) calc(var(--p)*1%),rgba(255,255,255,.1) 0);display:grid;place-items:center}.lc-ring>div{width:92px;height:92px;border-radius:50%;background:var(--bg2,#0D1120);display:flex;align-items:baseline;justify-content:center;padding-top:26px;box-sizing:border-box;gap:2px}.lc-ring b{font-size:2rem}.lc-ring span{font-size:.8rem;color:var(--ink3,#8A8678)}' +
      '.lc-grade{display:flex;justify-content:center;gap:8px;align-items:center}.lc-gb{background:var(--gold,#D5B97F);color:#1a1408;font-weight:700;border-radius:99px;padding:4px 14px}.tone-bad .lc-gb,.tone-warn .lc-gb{background:var(--red,#D9694F);color:#fff}.lc-acts{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:12px}' +
      '.lc-card{margin-top:14px;padding:16px;border:1px solid var(--line2,rgba(236,231,219,.1));border-radius:14px;background:rgba(255,255,255,.03)}.lc-card h3{margin:0 0 2px;font-size:1.05rem}.lc-card h4{margin:14px 0 6px;font-size:.95rem}.lc-sub{font-size:.8rem;color:var(--ink3,#8A8678)}.lc-lead{font-weight:600}.lc-card ul{margin:6px 0;padding-left:1.1em}.lc-card li{margin:4px 0}' +
      '.lc-3,.lc-2{display:grid;gap:10px;margin-top:10px}@media(min-width:760px){.lc-3{grid-template-columns:repeat(3,minmax(0,1fr))}.lc-2{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
      '.lc-box{padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.04);font-size:.92rem}.lc-box.good{background:rgba(94,158,120,.14)}.lc-box.bad{background:rgba(217,105,79,.13)}.lc-k{margin-top:8px;font-size:.8rem;color:var(--ink3,#8A8678)}' +
      '.lc-fold summary{cursor:pointer;margin-top:8px;color:var(--ink2,#BDB8AB)}.lc-rel{margin:10px 0;padding:12px;border-radius:12px;background:rgba(255,255,255,.04);font-size:.9rem}.lc-rel.tone-good{border-left:3px solid var(--wood,#5E9E78)}.lc-rel.tone-bad{border-left:3px solid var(--red,#D9694F)}.lc-rel-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.lc-badge{font-size:.75rem;border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:1px 8px}.lc-str{margin-left:auto;color:var(--gold,#D5B97F);font-size:.75rem}.lc-tip{color:var(--ink2,#BDB8AB)}' +
      '.lc-am{padding:10px 0;border-top:1px solid var(--line2,rgba(236,231,219,.1));font-size:.9rem}.lc-am-h{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}' +
      // 운 흐름 겹쳐 보기 카드(그림은 compat-flow-view.js)
      '.lc-flow{--accent:#4C7DD9;--surface:var(--bg2,#0D1120);--ink-2:var(--ink2,#BDB8AB);--ink-3:var(--ink3,#8A8678);--sg-good:#2DB36B;--sg-care:#E8622C;--samjae:#8B7CF0;--seal:#CC4A3C}html.lt .lc-flow{--surface:#fff}' +
      '.lc-flow .pf-chart{box-sizing:border-box;padding:12px 8px 8px;border:1px solid var(--line,rgba(205,178,122,.2));border-radius:14px;background:var(--surface)}html.lt .lc-flow .pf-chart{border-color:#c9d3d7}.lc-flow .pf-swipe{font-size:.8rem;color:var(--ink-3)}' +
      '.lc-flegend{display:flex;flex-wrap:wrap;gap:4px 16px;margin:10px 0 6px;font-weight:700;font-size:.9rem}.lc-flegend i{display:inline-block;width:24px;vertical-align:middle;margin-right:6px}' +
      '.lc-flow .pf-seg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.lc-flow .pf-seg button{font:inherit;font-size:.86rem;min-height:40px;padding:6px 14px;border:1px solid var(--line2,rgba(236,231,219,.18));border-radius:3px;background:none;color:var(--ink-2);cursor:pointer}.lc-flow .pf-seg button[aria-pressed=true]{border-color:var(--seal);color:var(--ink);font-weight:800;box-shadow:inset 0 -2px 0 var(--seal)}' +
      '.lc-fkeys{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:.8rem}.lc-fkeys i{display:inline-block;width:10px;height:10px;border-radius:2px;opacity:.45;margin-right:4px}' +
      '.lc-fwho{border-left:4px solid;padding:4px 10px}.lc-fwho em{font-style:normal;font-weight:800;margin-left:4px}.lc-fwho em.g-good{color:var(--sg-good)}.lc-fwho em.g-care{color:var(--sg-care)}' +
      '.lc-flow .lc-flines{list-style:none;padding:0}.lc-flines b.k-both{color:var(--sg-good)}.lc-flines b.k-care{color:var(--sg-care)}.lc-flines b.k-split,.lc-flines b.k-diverge{color:var(--samjae)}' +
      '.lc-part{margin:8px 0}.lc-part>div{display:flex;justify-content:space-between}.lc-part i{display:block;height:6px;border-radius:3px;background:var(--gold,#D5B97F);margin:4px 0}';
    d.head.appendChild(s);
  }

  R.LoveCompat = { VERSION: VERSION, ID: ID, TITLE: TITLE, TOPIC: TOPIC, API: API, add: add, chapter: chapter, meOf: meOf, fillAva: fillAva, mount: mount, refresh: refresh, resultHtml: function (res, rel, partnerInp) { var keep = { res: S.res, rel: S.rel, resInp: S.resInp }; S.res = res; S.rel = rel || 'lover'; S.resInp = partnerInp || null; try { return resultHtml(); } finally { S.res = keep.res; S.rel = keep.rel; S.resInp = keep.resInp; } }, _state: S };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.LoveCompat;
})(typeof window !== 'undefined' ? window : globalThis);
