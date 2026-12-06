/* 유료 풀이 유출 막기 (2026-12-07 사용자 "캡쳐나 오른쪽 클릭 못하는 식으로 유출 못하게 하자. 모바일 환경에서도 캡쳐 못하게")
 *
 * 웹 페이지는 휴대폰·PC 운영체제의 화면 캡처 단추 자체를 막을 수 없다(앱만 가능). 그래서 할 수 있는 것을 겹쳐 쓴다:
 *  1) 오른쪽 클릭·길게 눌러 저장·글자 선택·복사·끌어 가기·인쇄·저장 단축키(Ctrl/⌘+S·P·U) 막기
 *  2) PC 의 PrintScreen 키: 잠깐 화면을 가리고 클립보드를 비운다(브라우저가 허락하는 범위에서)
 *  3) 다른 앱·탭으로 넘어가면 본문을 흐리게(모바일 앱 전환 화면 미리보기에 내용이 남지 않게)
 *  4) 캡처해도 누구 화면인지 남도록 아주 옅은 개인 워터마크(로그인 계정 일부 가림 + 날짜)를 깐다
 * 입력 칸(글자 입력·선택)은 그대로 둔다. 관리자 보기(?preview=1 · 세션 mt_pw)에서는 끈다.
 * 다른 페이지에서: <script src="/report/leak-guard.js?v=…" defer></script>
 */
(function (root) {
  'use strict';
  var doc = root.document; if (!doc || root.__mtLeakGuard) return; root.__mtLeakGuard = true;
  var admin = (function () { try { return !!(root.sessionStorage && root.sessionStorage.getItem('mt_pw')) || /[?&]preview=1(&|$)/.test(root.location.search || ''); } catch (e) { return false; } })();
  if (admin) return;

  var FIELD = 'input,textarea,select,[contenteditable=""],[contenteditable="true"]';
  var inField = function (t) { return !!(t && t.closest && t.closest(FIELD)); };

  // ── 화면 규칙 ──
  var css = '' +
    'html.mt-guard body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html.mt-guard input,html.mt-guard textarea,html.mt-guard select,html.mt-guard [contenteditable]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}' +
    'html.mt-guard img,html.mt-guard video,html.mt-guard canvas,html.mt-guard svg{-webkit-user-drag:none;-webkit-touch-callout:none}' +
    'html.mt-guard.mt-hide body>*:not(#mtGuardVeil){filter:blur(18px)!important}' +
    '#mtGuardVeil{position:fixed;inset:0;z-index:2147483646;background:#0b0b0d;display:none;align-items:center;justify-content:center;color:#cfc8b6;font:600 15px/1.6 system-ui,sans-serif;text-align:center;padding:24px}' +
    'html.mt-veil #mtGuardVeil{display:flex}' +
    '#mtGuardMark{position:fixed;inset:-50%;z-index:2147483000;pointer-events:none;opacity:.06;transform:rotate(-24deg);display:flex;flex-wrap:wrap;align-content:flex-start;gap:70px 90px;padding:40px;color:#888;font:600 13px/1 system-ui,sans-serif;white-space:nowrap;overflow:hidden}' +
    '@media print{html.mt-guard body *{display:none!important}html.mt-guard body:after{content:"이 화면은 인쇄할 수 없어요. 구매한 계정으로 화면에서 읽어 주세요.";display:block;padding:40px;font:16px/1.6 sans-serif;color:#000}}';
  var st = doc.createElement('style'); st.id = 'mtGuardCss'; st.textContent = css; (doc.head || doc.documentElement).appendChild(st);
  doc.documentElement.classList.add('mt-guard');

  // ── 오른쪽 클릭·길게 누르기·선택·복사·끌기 ──
  var stop = function (e) { if (inField(e.target)) return; e.preventDefault(); };
  doc.addEventListener('contextmenu', stop, true);
  doc.addEventListener('selectstart', stop, true);
  doc.addEventListener('dragstart', stop, true);
  ['copy', 'cut'].forEach(function (k) { doc.addEventListener(k, function (e) { if (inField(e.target)) return; e.preventDefault(); try { e.clipboardData && e.clipboardData.setData('text/plain', ''); } catch (x) { } }, true); });

  // ── 저장·인쇄·소스 보기 단축키, PrintScreen ──
  var veilTimer = null;
  function veil(ms, msg) {
    var v = doc.getElementById('mtGuardVeil');
    if (!v) { v = doc.createElement('div'); v.id = 'mtGuardVeil'; v.setAttribute('role', 'status'); (doc.body || doc.documentElement).appendChild(v); }
    v.textContent = msg || '화면 저장은 막혀 있어요. 구매한 풀이는 이 화면에서 읽어 주세요.';
    doc.documentElement.classList.add('mt-veil'); clearTimeout(veilTimer);
    veilTimer = setTimeout(function () { doc.documentElement.classList.remove('mt-veil'); }, ms || 1600);
  }
  function wipeClip() { try { if (root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText('').catch(function () { }); } catch (e) { } }
  doc.addEventListener('keydown', function (e) {
    var k = String(e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'printscreen') { veil(); wipeClip(); return; }
    if (mod && (k === 's' || k === 'p' || k === 'u')) { e.preventDefault(); e.stopPropagation(); veil(1400, k === 'p' ? '이 화면은 인쇄할 수 없어요.' : '이 화면은 저장할 수 없어요.'); return; }
    if (mod && e.shiftKey && (k === 's' || k === '4' || k === '3' || k === '5')) { veil(); }   // Windows 캡처 도구·맥 캡처 단축키(가로채지는 못해도 그 순간 가린다)
    if (mod && (k === 'c' || k === 'a') && !inField(e.target)) { e.preventDefault(); }
  }, true);
  doc.addEventListener('keyup', function (e) { if (String(e.key || '').toLowerCase() === 'printscreen') { veil(); wipeClip(); } }, true);
  root.addEventListener('beforeprint', function () { veil(2500, '이 화면은 인쇄할 수 없어요.'); });

  // ── 다른 앱·탭으로 넘어가면 흐리게(앱 전환 미리보기 대비) ──
  doc.addEventListener('visibilitychange', function () { doc.documentElement.classList.toggle('mt-hide', doc.visibilityState === 'hidden'); });
  root.addEventListener('pagehide', function () { doc.documentElement.classList.add('mt-hide'); });
  root.addEventListener('pageshow', function () { doc.documentElement.classList.remove('mt-hide'); });

  // ── 개인 워터마크: 캡처돼도 어느 계정 화면인지 남는다 ──
  function mask(email) {
    email = String(email || ''); var at = email.indexOf('@');
    if (at < 1) return email ? email.slice(0, 2) + '***' : '';
    var id = email.slice(0, at); return id.slice(0, Math.min(3, Math.max(1, id.length - 2))) + '***' + email.slice(at);
  }
  function storedEmail() {   // Supabase 로그인 기록(sb-…-auth-token)의 user.email — 기기 밖으로 보내지 않고 화면 워터마크에만 쓴다
    try {
      var ls = root.localStorage;
      for (var i = 0; i < ls.length; i++) {
        var k = ls.key(i); if (!/^sb-.+-auth-token$/.test(k)) continue;
        var v = JSON.parse(ls.getItem(k) || 'null'), u = v && (v.user || (v.currentSession && v.currentSession.user));
        if (u && u.email) return u.email;
      }
    } catch (e) { }
    return '';
  }
  function today() { var d = new Date(); return d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2); }
  var lastMark = '';
  function paintMark() {
    var who = ''; try { var P = (root.ReportV2 && root.ReportV2.Paywall) || null, i = P && P.info && P.info(); who = i && i.member ? mask(i.member.email) : ''; } catch (e) { who = ''; }
    if (!who) who = mask(storedEmail());   // 구매 정보를 아직 안 받은 화면(신년운세 입력 등): 이 기기의 로그인 기록에서 읽는다(2026-12-07 사용자 "신년운세에도 이메일 넣어 줘")
    var line = (who ? who + ' · ' : '') + '만트라 포춘 · 개인 열람용 · ' + today();
    if (line === lastMark || !doc.body) return; lastMark = line;
    var m = doc.getElementById('mtGuardMark');
    if (!m) { m = doc.createElement('div'); m.id = 'mtGuardMark'; m.setAttribute('aria-hidden', 'true'); doc.body.appendChild(m); }
    var cell = '<span>' + line.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '</span>', h = ''; for (var n = 0; n < 160; n++) h += cell;
    m.innerHTML = h;
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', paintMark); else paintMark();
  setInterval(paintMark, 4000);   // 로그인·로그아웃 뒤 계정 표시를 맞춘다(같으면 다시 그리지 않음)
})(typeof window !== 'undefined' ? window : this);
