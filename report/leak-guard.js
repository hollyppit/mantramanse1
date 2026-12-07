/* 유료 풀이 유출 막기 (2026-12-07 사용자 "캡쳐나 오른쪽 클릭 못하는 식으로 유출 못하게 하자. 모바일 환경에서도 캡쳐 못하게")
 *
 * 웹 페이지는 휴대폰·PC 운영체제의 화면 캡처 단추 자체를 막을 수 없다(앱만 가능). 그래서 할 수 있는 것을 겹쳐 쓴다:
 *  1) 오른쪽 클릭·길게 눌러 저장·글자 선택·복사·끌어 가기·인쇄·저장 단축키(Ctrl/⌘+S·P·U) 막기
 *  2) PC 의 PrintScreen 키: 잠깐 화면을 가리고 클립보드를 비운다(브라우저가 허락하는 범위에서)
 *  3) 다른 앱·탭으로 넘어가면 본문을 흐리게(모바일 앱 전환 화면 미리보기에 내용이 남지 않게)
 *  (4) 개인 워터마크는 2026-12-08 사용자 요청으로 뺐다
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

  // 2026-12-08 사용자 "'만트라 개인열람용' 문구 너무 거슬린다": 화면 전체에 깔던 개인 워터마크(계정 일부·날짜)는 뺐다. 나머지 막기는 그대로
})(typeof window !== 'undefined' ? window : this);
