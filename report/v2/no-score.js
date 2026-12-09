/* 상세풀이 점수 숫자 걷기(2026-12-10, 사용자 "상세풀이 점수도 다 빼")
 * 계산·순위·막대 길이·색은 그대로 두고, 화면 글자에서 점수 숫자만 뺀다(그려진 뒤 글자만 고친다 — 이 파일을 빼면 예전 화면).
 *  · 이름표: '어울림 72점'·'2027년 64점 좋음'·'= 64점'·'(26점)' → 숫자 없이
 *  · 문장: '둘 다 75점 아래예요' → '둘 다 낮은 편이에요', '100점에 가까울수록' → '막대가 길수록' 등 뜻을 살려 다시 쓴다
 *  · 막대 끝 숫자(.dp-bar > b)·그래프 안 숫자 글자(svg text)·숫자만 든 칸은 비운다
 *  · 궁합 결과(.lc-*: 궁합 점수 자체가 상품)·만세력은 건드리지 않는다
 * Node: module.exports = { text } (검사용). 브라우저: #chapter 를 지켜보며 새로 그려진 장에도 적용. */
(function (root) {
  'use strict';
  var N = '[-+]?\\d+(?:\\.\\d+)?';
  var RULES = [
    // 생활 조언 속 점수 비유(완벽주의·컨디션 매기기)도 말로
    [/남들이 \d+점짜리를 내고 고치는 동안 당신은 \d+점을 붙들고/g, '남들이 적당히 내고 고치는 동안 당신은 완벽을 붙들고'],
    [/[‘'"]\d+점이면 낸다[’'"]/g, '‘이 정도면 낸다’'],
    [/\d+점이면 일단 내보내세요/g, '이 정도면 됐다 싶을 때 일단 내보내세요'],
    [/\d+점은 내보낸 다음에 만들어져요/g, '완성도는 내보낸 다음에 올라가요'],
    [/완성도 기준을 \d+점으로 정하고/g, "완성도 기준을 '이 정도면 됐다'로 정하고"],
    [/\d+~\d+점만 매기고/g, '긴장되는 정도만 적고'],
    [/[‘'"]오늘 컨디션 \d+점이에요[’'"]처럼 점수로 알려 보세요/g, "'오늘 컨디션이 바닥이에요'처럼 짧게 알려 보세요"],
    [/오늘 몸 상태에 \d+~\d+점을 매겨 보세요\.\s*\d+점 이하가 이틀 이어지면/g, '오늘 몸 상태를 좋음·보통·지침으로 적어 보세요. 지침이 이틀 이어지면'],
    [/끝에 \d+~\d+점과 세 줄 소감을/g, '끝에 세 줄 소감을'],
    [/끝낸 \d+점이 못 끝낸 \d+점보다 나아요/g, '끝낸 덜 완벽한 일이 못 끝낸 완벽한 일보다 나아요'],
    [/\d+점짜리 계획보다 \d+점짜리 결과물이/g, '완벽한 계획보다 덜 완벽한 결과물이'],
    [new RegExp('100점 만점이고,\\s*', 'g'), ''],
    [new RegExp('\\d+점 만점으로\\s*', 'g'), ''],
    [new RegExp(N + '점 이상은 잘 맞음,\\s*' + N + '점 아래는 힘이 덜 실리는 쪽이에요', 'g'), '막대가 길수록 잘 맞고, 짧을수록 힘이 덜 실리는 쪽이에요'],
    [/(?:점수는\s*)?100점에 가까울수록/g, '막대가 길수록'],
    [/100점이 가장 높음/g, '막대가 길수록 높음'],
    [new RegExp('둘 다 ' + N + '점 아래예요', 'g'), '둘 다 낮은 편이에요'],
    [new RegExp('둘 다 ' + N + '점이 넘어요', 'g'), '둘 다 높은 편이에요'],
    [new RegExp('\\s*—\\s*' + N + '점 차이예요\\.?', 'g'), ''],
    [new RegExp('모두 기본 점수\\(' + N + '점\\) 그대로인 ', 'g'), '모두 '],
    [new RegExp('기본 점수\\(' + N + '점\\)', 'g'), '기본 수준'],
    [new RegExp('흐름 점수가 ' + N + '점으로,\\s*', 'g'), '흐름이 '],
    [new RegExp('([이가]) ' + N + '점으로 ', 'g'), '$1 '],
    [/점수가 높을수록/g, '위에 있을수록'],
    [new RegExp('\\s*=\\s*' + N + '점', 'g'), ''],
    [new RegExp('\\s*\\(' + N + '점\\)', 'g'), ''],
    [new RegExp('(흐름|점수|어울림|지수)\\s*' + N + '점?(?![가-힣\\d])', 'g'), '$1'],
    [new RegExp('\\s?' + N + '점(?![가-힣])', 'g'), ''],
  ];
  function text(t) { var s = String(t == null ? '' : t); if (!/\d/.test(s)) return s; for (var i = 0; i < RULES.length; i++) s = s.replace(RULES[i][0], RULES[i][1]); return s; }
  var API = { text: text };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var doc = root.document; if (!doc || root.__noScore) return; root.__noScore = 1; (root.ReportV2 = root.ReportV2 || {}).NoScore = API;
  var SKIP = function (el) { for (var p = el; p && p !== doc.body; p = p.parentNode) { var c = p.className; if (typeof c === 'string' && /(^|\s)lc-|love-compat|tq-/.test(c)) return true; if (p.tagName === 'SCRIPT' || p.tagName === 'STYLE' || p.tagName === 'TEXTAREA') return true; } return false; };
  var PURE = /^\s*[-+]?\d+(?:\.\d+)?\s*점?\s*$/;
  function fix(rootEl) {
    if (!rootEl || !rootEl.querySelectorAll) return;
    // 숫자만 든 칸: 막대 끝 숫자·그래프 안 숫자 글자·'64점'만 든 칸
    [].forEach.call(rootEl.querySelectorAll('.dp-bar > b, svg text, b, span, small, em, i, strong'), function (el) {
      if (el.__ns || SKIP(el)) return; var t = el.textContent;
      if (el.children.length && !(el.matches('svg text') && /\d\s*(%|점)/.test(t))) return;
      // '어울림 72점'처럼 이름+점수만 든 칩은 숫자를 빼면 빈말이라 통째로 숨김
      if (!el.children.length && /^\s*[가-힣·]+(?:\s[가-힣·]+){0,2}\s?[-+]?\d+점\s*$/.test(t) && !/년|월|세/.test(t)) { el.__ns = 1; el.style.display = 'none'; return; }
      if (PURE.test(t) && (/점/.test(t) || el.matches('.dp-bar > b, svg text') )) { el.__ns = 1; el.textContent = ''; return; }
      // 그래프 이름표 '41% ▼12 · 힘든' → '힘든'(숫자·화살표만 걷고 뜻 낱말은 남김)
      if (el.matches('svg text') && /\d\s*(%|점)/.test(t)) { el.__ns = 1; el.textContent = t.replace(/[-+]?\d+(?:\.\d+)?\s*(%|점)?|[▲▼]\s*\d+/g, '').replace(/^[\s·]+|[\s·]+$/g, '').replace(/(\s*·\s*){2,}/g, ' · '); }
    });
    var w = doc.createTreeWalker(rootEl, 4, null), n, list = [];
    while ((n = w.nextNode())) if (/\d/.test(n.nodeValue)) list.push(n);
    list.forEach(function (tn) { if (!tn.parentNode || SKIP(tn.parentNode)) return; var v = text(tn.nodeValue); if (v !== tn.nodeValue) tn.nodeValue = v; });
  }
  function init() {
    if (!doc.getElementById('ns-css')) { var st = doc.createElement('style'); st.id = 'ns-css'; st.textContent = '.rk-calc{display:none!important}'; (doc.head || doc.documentElement).appendChild(st); } // '점수 계산 기본 52 +10 …' 줄은 통째로 숨김
    var run = function () { fix(doc.getElementById('chapter') || doc.body); }; run();
    var pending = false; // 본문 틀(#chapter)이 다시 만들어질 수 있어 body 를 지켜보고, 고칠 때마다 본문을 새로 찾는다
    new MutationObserver(function () { if (pending) return; pending = true; setTimeout(function () { pending = false; run(); }, 30); }).observe(doc.body, { childList: true, subtree: true });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
