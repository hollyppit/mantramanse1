/* 구글 애널리틱스 4(GA4) 연결 — 2026-12-08. 측정 ID: G-8SVC848LD9
   - 사용자 화면 HTML 머리에서 이 파일 하나만 불러온다. GTM 은 쓰지 않는다(같은 이벤트가 두 번 세지지 않게).
   - 운영 주소(mantrafortune.com)에서만 켠다. 개발·미리보기 주소, 관리자로 보는 탭, 추적 거부(Do Not Track) 브라우저는 보내지 않는다.
   - 화면 코드의 기존 연결 지점은 그대로: hub.js·story.js 는 window.gtag 를 직접 부르고,
     무빙툰(report/v2/analytics.js)은 'mt:track' 이벤트를 내보내므로 여기서 받아 GA4 로 넘긴다.
   - 이름·생년월일 같은 개인정보는 보내지 않는다(각 화면의 track 이 이미 거르고, 여기서도 한 번 더 거른다). */
(function (root) {
  'use strict';
  var ID = 'G-8SVC848LD9';
  var host = (root.location && root.location.hostname) || '';
  var on = /(^|\.)mantrafortune\.com$/.test(host);
  try { if (root.sessionStorage.getItem('mt_pw')) on = false; } catch (e) { }   // 관리자로 보는 탭
  try { var n = root.navigator || {}; if (n.doNotTrack === '1' || root.doNotTrack === '1' || n.globalPrivacyControl) on = false; } catch (e) { }
  if (!on || root.__mtGa) return;
  root.__mtGa = true;
  root.dataLayer = root.dataLayer || [];
  root.gtag = function () { root.dataLayer.push(arguments); };
  root.gtag('js', new Date());
  root.gtag('config', ID, { anonymize_ip: true });
  var s = root.document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  (root.document.head || root.document.documentElement).appendChild(s);

  var BLOCK = /^(name|birth|year|month|day|hour|minute|gender|input|dayPillar|email|phone|label)$/i;
  function clean(p) { var o = {}; Object.keys(p || {}).forEach(function (k) { var v = p[k]; if (!BLOCK.test(k) && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) o[k] = v; }); return o; }
  // 무빙툰 analytics.js → GA4
  root.addEventListener('mt:track', function (e) { var d = e && e.detail; if (d && d.name) root.gtag('event', String(d.name).slice(0, 40), clean(d.props)); });
  // 결제 쪽(paywall.js)이 부르는 함수: 이름 그대로 이벤트, 구매 완료는 GA4 표준 purchase 로도 남긴다
  root.mtGa = function (name, props) {
    root.gtag('event', name, clean(props));
    if (name === 'purchase_done' && props && props.order) {
      var p = { transaction_id: String(props.order), currency: 'KRW', value: +props.value || 0 };
      if (props.product) p.items = [{ item_id: String(props.product), item_name: String(props.item || props.product), price: +props.value || 0, quantity: 1 }];
      root.gtag('event', 'purchase', p);
    }
  };
})(window);
