// 용어 각주(2026-11-23): 상세풀이 본문의 명리 용어를 누르면 한두 문장짜리 뜻이 말풍선으로 뜬다.
//   mark(html, sd) → html   본문 HTML 의 글자 부분에서 용어를 찾아 <button class="tn"> 로 감싼다.
//     · 장(호출) 하나에서 같은 용어는 처음 나올 때만 단추로 만든다.
//     · "대운(10년 단위의 흐름)"처럼 용어 바로 뒤 괄호 뜻(숫자 없는 짧은 괄호)은 걷어내고, 그 자리는 늘 단추로 만든다(뜻을 말풍선으로 옮김).
//     · 제목(h2·h3)·단추·링크·펼침 제목·그림·표 머리 안은 건드리지 않는다.
//   뜻: term-notes-data.js(만세력 용어 사전 명리 분야, tools/build-term-notes.cjs 로 생성) + terms.js 의 "내 사주에서는" 한 줄(sd 값).
//   계산은 하지 않는다. 화면 전용이라 DB 게시본은 바뀌지 않는다.
(function (root) {
  var R = root.ReportV2 = root.ReportV2 || {};
  var data = function () { return root.MantraTermNotesData || {}; };
  var SKIP_TAGS = { h1: 1, h2: 1, h3: 1, h4: 1, button: 1, a: 1, summary: 1, figcaption: 1, figure: 1, svg: 1, script: 1, style: 1, textarea: 1, select: 1, label: 1, dt: 1, dd: 1, title: 1 };
  // 용어 뒤에 붙으면 동사·형용사·다른 낱말이라 용어로 보지 않는다(무관해요·관대한·지지해·상관없이·파격적·고지서·일원으로)
  var AFTER_SKIP = /^(?:하|해|한|할|합|했|함|없|적|서|으로)/;
  var NO_MARK = { '태세': 1, '일원': 1, '고지': 1, '극약': 1, '병존': 1, '일진': 1 };
  // 같은 글자의 일상어(2026-11-30 전수 검토, tools/term-notes-false-audit.cjs):
  //   pre: 용어 바로 앞 글자들, after: 용어 바로 뒤 글자들 모양이 맞으면 용어가 아니다.
  //   ctx·life: 같은 문장에 사주 맥락(ctx)이 있으면 용어, 없고 생활 맥락(life)이 있으면 일상어, 둘 다 없으면 용어.
  //   예) 척 지지 않기·정서적 지지·지지받는 / 계획을 세운 / 일주일 / 월간 점검·3년간·몇 년간 / 무관심·성을 지키던 무관 / 아무 상관 없는 / 비가 개고
  var SAJU_CTX = /천간|간지|기둥|지장간|일간|일주|원국|[년연월일시]지(?![가-힣])|[子丑寅卯辰巳午未申酉戌亥]|[갑을병정무기경신임계][자축인묘진사오미신유술해](?![가-힣])|글자|본기|정기|뿌리|[삼육방반]합|암합|충(?![분실격동전족고성])|형충|병존|오행|운성|신살|대운|세운|월운|일진|십성|용신|[목화토금수] 기운/;
  var PERIOD_PRE = /(?:\d|(?:^|[^가-힣])(?:몇|수천|수십|수백|여러|지난|최근)\s)$/;
  // 지지(支持·지다)의 생활 맥락: 사주 맥락이 없는 문장에 이런 말이 같이 있으면 일상어로 본다
  var SUPPORT_CTX = /정서|응원|격려|이해|돌봄|도움|조언|인정|가족|주변|동료|친구|부모|배우자|연인|받는|받은|받고|얻|기반|압박|안정|든든|따뜻|보호|배움|지식|사회적|아군|울타리|소개|팀|힘이 되|바탕|의존|기대|학습|재능|불안|자신감|버티/;
  var EVERYDAY = {
    '지지': { after: /^(?:\s?않|\s?말[고아]|\s?마[라세]|받|자|대|해|형|를\s(?:받|해|보내|얻|기대|잃)|와\s(?:격려|응원|안정|인정|공감)|\s덕|가\s(?:사라지|있으면 힘|있어야|힘의|쌓여|두툼)|에\s기대)/, pre: /(?:정서적|정서적인|응원과|인정과|격려와|공감과|준비와|배움과|지식과|돌봄과|이해와|조언과|보호와|압박과|압박에|곁의|동료의|주변의|가족의|부모의|부모님의|사람의|사람들의|친구의|모두의|든든한|따뜻한|꾸준한|많은|큰|혼자|척|환경과)\s$/, ctx: SAJU_CTX, life: SUPPORT_CTX },
    '세운': { pre: /(?:[을를에로가]|내가|처음|혼자|앞서|먼저|그때|나서|일으켜|이달|곧게|직접|미리|스스로|새로|다시|함께|날|한번|한 번)\s$/, after: /^\s(?:계획|기준|목표|규칙|원칙|사람|공|뒤|적|채|문|검|습관|약속|방향|전략|뜻|다짐|틀|예산|일정|순서|체계|기준표|계획표|목표치)(?=[\s은는이가을를의에도만과와,.)]|$)/ },
    '일주': { after: /^일/ },
    '년간': { pre: PERIOD_PRE },
    '월간': { pre: PERIOD_PRE, after: /^\s(?:일정|점검|목표|지표|평가|성과|리포트|보고|결산|계획|매출|예산|회의|정리|루틴|기록|잡지|구독|소식|통계)/ },
    '일간': { pre: PERIOD_PRE },
    '무관': { after: /^(?:심|\(武)/, pre: /(?:성별|나이|연령|지키던|장수와|문관과|무사와)\s?$/ },
    '상관': { after: /^\s?없(?:이|는\s(?:사람|일|얘기|이야기|곳))/, pre: /(?:아무|큰|별)\s$/ },
    '개고': { pre: /(?:[이가]|(?:^|\s)비)\s$/ },
    '통관': { pre: /(?:관세사·|세관\s?)$/, after: /^\s(?:대행|업무|절차|서류)/ },
    '인성': { after: /^(?:\s교육|이\s(?:좋|바르|훌륭|나쁘)|과\s실력)/, pre: /(?:좋은|바른|착한|훌륭한)\s$/ },
    '정화': { after: /^(?:\s?(?:작용|효과|시설|조))/, pre: /(?:마음을?|물을?|공기를?|수질|자정|기운의|마음의|몸의|물의)\s?$/ },
    '중화': { after: /^(?:요리|권|민국|인민)/ },
    '제왕': { after: /^절개/ },
    '장생': { after: /^\s?불사/ },
    '관대': { after: /^히/ },
    '신약': { after: /^\s(?:개발|성경)/ },
    '반음': { after: /^\s(?:올|내|낮|높)/ },
    '계수': { after: /^나무/ },
    '편인': { after: /^(?:가|데|지|걸|만큼|듯|셈)/, pre: /[한는운된진던린]\s$/ },
    '정관': { pre: /(?:회사|법인|조합|협회)(?:의)?\s$/ },
    '복음': { after: /^(?:서|성가|주의|을\s전)/ }
  };
  function sentenceAt(t, s, e) {
    var a = Math.max(0, s - 80), b = Math.min(t.length, e + 80), L = t.slice(a, s), Rt = t.slice(e, b);
    var i = Math.max(L.lastIndexOf('. '), L.lastIndexOf('? '), L.lastIndexOf('! '), L.lastIndexOf('\n'));
    var j = Rt.search(/[.?!](?:\s|$)|\n/);
    return (i >= 0 ? L.slice(i + 1) : L) + t.slice(s, e) + (j >= 0 ? Rt.slice(0, j + 1) : Rt);
  }
  // 일상어 판정. t: 글자 조각, s·e: 용어 위치, ctx: 문장 맥락을 볼 글(없으면 t)
  function everyday(k, t, s, e, ctx) {
    var r = EVERYDAY[k]; if (!r) return false;
    var pre = t.slice(Math.max(0, s - 12), s), after = t.slice(e, e + 12);
    if (r.after && r.after.test(after)) return true;
    if (r.pre && r.pre.test(pre)) return true;
    if (r.life) { var sen = ctx ? ctx(s, e) : sentenceAt(t, s, e); if (!r.ctx.test(sen) && r.life.test(sen)) return true; }
    return false;
  }
  var re = null, reKeys = 0;
  function pattern() {
    var D = data(), keys = Object.keys(D).filter(function (k) { return k.length >= 2 && !NO_MARK[k]; });
    if (re && reKeys === keys.length) return re;
    keys.sort(function (a, b) { return b.length - a.length; });
    reKeys = keys.length; re = keys.length ? new RegExp(keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g') : null;
    return re;
  }
  var HANGUL = /[가-힣]/;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function btn(k, label) { return '<button type="button" class="tn" data-tn="' + esc(k) + '" aria-expanded="false" aria-haspopup="dialog">' + label + '</button>'; }
  // 글자 조각 하나 처리. seen: 이 장에서 이미 단추로 만든 용어
  // folded: 접힌 <details> 안. 거기서는 괄호 뜻을 걷은 자리만 단추로 만들고 '처음 나옴'으로 치지 않는다(펼친 본문에 단추가 남게)
  function markText(t, seen, folded, ctx) {
    var P = pattern(); if (!P) return t;
    var out = '', last = 0, m; P.lastIndex = 0;
    while ((m = P.exec(t))) {
      var k = m[0], s = m.index, e = s + k.length, prev = s > 0 ? t.charAt(s - 1) : '';
      if (prev && HANGUL.test(prev)) continue;                       // 열정인·현재성 같은 낱말 속
      var after = t.slice(e);
      if (AFTER_SKIP.test(after)) continue;
      if (everyday(k, t, s, e, ctx)) continue;
      // 걷는 괄호: 한글 뜻풀이만. 연도(2017)·범위(~)·비율(%)·점수처럼 이 사주의 값이 든 괄호는 남긴다
      var gloss = after.match(/^\(([^()%~]{1,40})\)/), strip = gloss && /[가-힣]/.test(gloss[1]) && !/\d{3,}|\d+\s*(?:점|세|살)/.test(gloss[1]) ? gloss[0].length : 0;
      if (!strip && (seen[k] || folded)) continue;
      if (!folded) seen[k] = 1;
      out += t.slice(last, s) + btn(k, t.slice(s, e)); last = e + strip; P.lastIndex = e + strip;
    }
    return out + t.slice(last);
  }
  function mark(html, sd) {
    if (sd) R.TermNotes.sd = sd;
    if (!html || !pattern()) return html;
    var parts = String(html).split(/(<[^>]+>)/), skip = [], seen = {}, folded = 0;
    // 문장 맥락은 태그를 걷은 글 전체에서 본다(조각이 단추·굵은 글씨로 잘려도 같은 문장을 보게)
    var plain = '', offs = [];
    for (var q = 0; q < parts.length; q++) { offs.push(plain.length); if (parts[q] && parts[q].charAt(0) !== '<') plain += parts[q]; }
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i]; if (!p) continue;
      if (p.charAt(0) === '<') {
        var tm = p.match(/^<\/?([a-zA-Z0-9]+)/); if (!tm) continue; var tag = tm[1].toLowerCase();
        if (tag === 'details' && !/\bopen\b/.test(p)) { folded += p.charAt(1) === '/' ? -1 : 1; if (folded < 0) folded = 0; continue; }
        // 이미 자체 용어 풍선이 붙은 요소(타임라인 .tip)는 건드리지 않는다
        if (!SKIP_TAGS[tag]) { if (p.charAt(1) !== '/' && /\bclass="(?:[^"]*\s)?tip(?:\s[^"]*)?"/.test(p)) skip.push(tag); else if (p.charAt(1) === '/' && skip.length && skip[skip.length - 1] === tag) skip.pop(); continue; }
        if (p.charAt(1) === '/') { var at = skip.lastIndexOf(tag); if (at >= 0) skip.splice(at, 1); }
        else if (!/\/>$/.test(p)) skip.push(tag);
        continue;
      }
      if (!skip.length) { var o = offs[i]; parts[i] = markText(p, seen, folded > 0, function (a, b) { return sentenceAt(plain, o + a, o + b); }); }
    }
    return parts.join('');
  }
  function note(k, sd) {
    var d = data()[k]; if (!d) return null;
    var here = '';
    try { var x = R.Terms && R.Terms.explain(k, sd || R.TermNotes.sd || {}); here = x && x.here || ''; } catch (e) { here = ''; }
    return { term: k, easy: String(d.e || '').replace(/^["“]|["”]$/g, ''), plain: d.p || '', here: here };
  }

  // ── 말풍선(브라우저)
  // 2026-12-01 모바일 정리(사용자 요청: "주석을 열면 글씨가 겹쳐 안 보이고, 쉽게 닫히지도 않는다")
  //   · 좁은 화면(640px 미만)에서는 글 위에 뜨는 풍선 대신 화면 아래에서 올라오는 판(바텀 시트)으로 연다 — 본문 글자와 겹치지 않고 잘리지 않는다
  //   · 닫기: 바깥(어두운 바탕 포함) 누르기 · 같은 용어 다시 누르기 · 닫기 단추 · 스크롤 · Esc
  //     아이폰은 글자 같은 평범한 곳을 눌러도 click 이 안 생겨 바깥 누르기로 안 닫혔다 → pointerdown 으로도 닫는다
  //   · 타임라인·원국표의 옛 글자 풍선(.tip[data-tip], CSS ::after)도 같은 판으로 연다(풍선이 화면 밖으로 잘리고 표 글씨에 겹치던 문제)
  var pop = null, back = null, owner = null, scrollAt = 0, lastW = 0;
  var narrow = function () { return (root.innerWidth || 1024) < 640; };
  function close(focusBack) {
    if (!pop) return; pop.remove(); pop = null; if (back) { back.remove(); back = null; }
    if (owner) { owner.setAttribute('aria-expanded', 'false'); if (owner.classList) owner.classList.remove('open'); if (focusBack) try { owner.focus({ preventScroll: true }); } catch (e) { } }
    owner = null;
  }
  function tipNote(el) { var t = el.getAttribute('data-tip') || ''; return t ? { term: (el.textContent || '').trim(), easy: '', plain: t, here: '' } : null; }
  function open(b) {
    var n = b.classList && b.classList.contains('tn') ? note(b.getAttribute('data-tn')) : tipNote(b); if (!n) return;
    close(false); owner = b; b.setAttribute('aria-expanded', 'true');
    var doc = root.document, sheet = narrow();
    if (sheet) { back = doc.createElement('div'); back.className = 'tn-back'; doc.body.appendChild(back); }
    pop = doc.createElement('div'); pop.className = 'tn-pop' + (sheet ? ' tn-sheet' : ''); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', n.term + ' 뜻');
    pop.innerHTML = '<div class="tn-pop-h"><b>' + esc(n.term) + '</b>' + (n.easy ? '<span>' + esc(n.easy) + '</span>' : '') + '</div>'
      + (n.plain ? '<p>' + esc(n.plain) + '</p>' : '')
      + (n.here ? '<p class="tn-here"><em>내 사주에서는</em> ' + esc(n.here.replace(/^여기서 /, '')) + '</p>' : '')
      + '<button type="button" class="tn-x" aria-label="닫기">닫기</button>';
    doc.body.appendChild(pop);
    if (!sheet) {
      var r = b.getBoundingClientRect(), W = root.innerWidth, H = root.innerHeight, pw = pop.offsetWidth, ph = Math.min(pop.offsetHeight, H - 24);
      var left = Math.max(12, Math.min(r.left, W - pw - 12)), top = r.bottom + 8;
      if (top + ph > H - 12) top = r.top - ph - 8 > 12 ? r.top - ph - 8 : Math.max(12, H - ph - 12);
      pop.style.left = left + 'px'; pop.style.top = Math.max(12, top) + 'px';
    }
    scrollAt = root.scrollY || 0; lastW = root.innerWidth || 0;
    try { pop.querySelector('.tn-x').focus({ preventScroll: true }); } catch (e) { }
  }
  // 스타일은 이 모듈이 직접 넣는다(상세풀이·타임라인 어디서 불러도 같은 모양). 페이지 CSS 가 같은 규칙을 다시 정의해도 된다.
  var CSS = 'button.tn{all:unset;display:inline;cursor:pointer;color:inherit;font:inherit;line-height:inherit;border-bottom:1px dashed rgba(192,150,80,.85);padding:0 1px;border-radius:2px;-webkit-tap-highlight-color:transparent}'
    + 'button.tn:hover,button.tn[aria-expanded="true"]{background:rgba(213,185,127,.2);border-bottom-style:solid}button.tn:focus-visible{outline:2px solid #D5B97F;outline-offset:2px}button.tn{position:relative}button.tn::after{content:\'\';position:absolute;left:-2px;right:-2px;top:-9px;bottom:-9px}'
    + '.tn-pop{position:fixed;z-index:9999;width:min(320px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:14px 16px 12px;border-radius:14px;background:#1d1a16;color:#ece6d8;border:1px solid rgba(213,185,127,.45);box-shadow:0 12px 32px rgba(0,0,0,.45);font-size:14px;line-height:1.65;word-break:keep-all;overflow-wrap:anywhere;text-align:left;font-family:inherit;letter-spacing:normal;white-space:normal}'
    + '.tn-pop *{position:static;float:none}'
    + '.tn-pop-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin-bottom:6px}.tn-pop-h b{font-size:15px;color:#D5B97F}.tn-pop-h span{font-size:13px;color:#cfc6b4}'
    + '.tn-pop p{margin:0 0 8px;color:#ece6d8}.tn-pop .tn-here{padding:8px 10px;border-radius:10px;background:rgba(213,185,127,.12)}.tn-pop .tn-here em{display:block;font-style:normal;font-size:12px;color:#D5B97F}'
    + '.tn-pop .tn-x{display:block;margin:4px 0 0 auto;min-height:40px;min-width:72px;padding:6px 16px;border-radius:999px;border:1px solid rgba(213,185,127,.5);background:transparent;color:#ece6d8;font:inherit;font-size:14px;cursor:pointer}'
    // 좁은 화면: 아래에서 올라오는 판 + 어두운 바탕(누르면 닫힘)
    + '.tn-back{position:fixed;inset:0;z-index:9998;background:rgba(10,12,16,.35);-webkit-tap-highlight-color:transparent}'
    + 'body .tn-pop.tn-sheet{left:0;right:0;top:auto;bottom:0;width:100%;max-width:none;max-height:min(60vh,480px);border-radius:16px 16px 0 0;border-width:1px 0 0;padding:18px 20px calc(14px + env(safe-area-inset-bottom,0px));font-size:15.5px;line-height:1.75;box-shadow:0 -10px 30px rgba(0,0,0,.35)}'
    + 'body .tn-pop.tn-sheet .tn-pop-h b{font-size:17px}body .tn-pop.tn-sheet .tn-pop-h span{font-size:14px}body .tn-pop.tn-sheet .tn-x{width:100%;margin-top:8px}'
    // 옛 글자 풍선(CSS ::after)은 끈다 — 이 모듈의 판으로 연다
    + '.tip[data-tip]::after,.tip[data-tip]:hover::after,.tip[data-tip]:focus::after,.tip[data-tip].open::after{content:none!important;display:none!important}'
    + '.tip[data-tip]{cursor:pointer;-webkit-tap-highlight-color:transparent}';
  var TRIGGER = 'button.tn, .tip[data-tip]';
  function install() {
    var doc = root.document; if (!doc || doc.__tnInstalled) return; doc.__tnInstalled = true;
    try { if (!doc.getElementById('tn-css')) { var stl = doc.createElement('style'); stl.id = 'tn-css'; stl.textContent = CSS; (doc.head || doc.documentElement).appendChild(stl); } } catch (e) { }
    doc.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var b = t.closest(TRIGGER);
      if (b && !(pop && pop.contains(b))) { e.preventDefault(); e.stopPropagation(); if (owner === b) close(true); else open(b); return; }
      if (pop && t.closest('.tn-x')) { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (pop && !t.closest('.tn-pop')) close(false);
    }, true);
    // 바깥 누르기(아이폰: 평범한 글자를 누르면 click 이 안 생긴다)
    doc.addEventListener('pointerdown', function (e) {
      if (!pop) return; var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('.tn-pop')) return;
      if (t.closest(TRIGGER)) return;   // 용어 누르기는 click 에서 열기·닫기
      close(false);
    }, true);
    doc.addEventListener('keydown', function (e) {
      if (pop && e.key === 'Escape') { close(true); return; }
      var b = e.target && e.target.closest && e.target.closest('.tip[data-tip]');   // 키보드로 옛 글자 풍선 열기
      if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (owner === b) close(true); else open(b); }
    });
    root.addEventListener('scroll', function () { if (pop && Math.abs((root.scrollY || 0) - scrollAt) > 40) close(false); }, { passive: true });
    // 안쪽 스크롤은 용어가 들어 있는 상자가 움직일 때만 닫는다(타임라인 바로가기 줄이 스스로 가로로 움직여도 닫히던 문제)
    doc.addEventListener('scroll', function (e) { var x = e.target; if (pop && owner && x !== doc && x.contains && x.contains(owner) && !(x.closest && x.closest('.tn-pop'))) close(false); }, { capture: true, passive: true });
    // 모바일은 스크롤할 때 주소창이 줄며 높이만 바뀐다 → 폭이 바뀔 때만 닫는다
    root.addEventListener('resize', function () { if (pop && (root.innerWidth || 0) !== lastW) close(false); });
  }
  R.TermNotes = { mark: mark, markText: markText, note: note, close: close, sd: null };
  if (root.document) install();
  if (typeof module !== 'undefined' && module.exports) module.exports = R.TermNotes;
})(typeof window !== 'undefined' ? window : globalThis);
