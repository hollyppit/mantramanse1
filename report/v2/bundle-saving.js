/* 묶음(전체 패키지) 가격 비교 — 표시 전용. 결제 금액은 서버 상품표(functions/_commerce.js loadProducts)로만 정해지고, 이 파일은 그 값을 읽어 보여 줄 뿐이다.
   비교 규칙(2026-12-03):
   - 묶음이 여는 주제 하나하나가 같은 조건(같은 사주·같은 이용 기간)으로 따로 판매 중이고, 아직 하나도 사지 않았을 때만 비교한다.
   - 합계·절약액은 상품 데이터(/api/commerce/access 의 products)에서 계산한다. 가격을 바꾸면 따라 바뀐다.
   - 하나라도 따로 살 수 없거나(판매 안 함·가격 0) 이미 산 주제가 있거나 절약액이 0 이하면 null → 비교 문구를 숨긴다.
   - '할인'·'특별가'·취소선·할인율 같은 행사 표현은 쓰지 않는다. */
(function (root) {
  'use strict';
  var won = function (n) { return (+n || 0).toLocaleString('ko-KR') + '원'; };
  function bundleSaving(products) {
    var list = Array.isArray(products) ? products : [];
    var b = list.filter(function (p) { return p && p.kind === 'bundle'; })[0];
    if (!b || !(b.price > 0) || b.owned || !Array.isArray(b.worlds) || b.worlds.length < 2) return null;
    var items = [];
    for (var i = 0; i < b.worlds.length; i++) {
      var w = b.worlds[i];
      var one = list.filter(function (p) { return p && p.kind === 'world' && Array.isArray(p.worlds) && p.worlds.length === 1 && p.worlds[0] === w; })[0];
      if (!one || !(one.price > 0) || one.owned) return null;
      items.push({ id: one.id, name: one.name, price: +one.price, at: list.indexOf(one) });
    }
    items.sort(function (x, y) { return x.at - y.at; });   // 상품표 순서(종합 → 재물 → 커리어 → 인연)
    items.forEach(function (x) { delete x.at; });
    var sum = items.reduce(function (s, x) { return s + x.price; }, 0), save = sum - b.price;
    if (!(save > 0)) return null;
    return { bundleId: b.id, items: items, sum: sum, price: +b.price, save: save, text: '개별 구매 대비 ' + won(save) + ' 절약' };
  }
  // 묶음이 여는 주제 이름(비교가 없을 때도 구성은 보여 준다). names: { w1: '종합풀이', … } — 판매 목록에 있는 상품 이름이 먼저
  function bundleNames(products, bundle, names) {
    var list = Array.isArray(products) ? products : [];
    return ((bundle && bundle.worlds) || []).map(function (w) {
      var one = list.filter(function (p) { return p && p.kind === 'world' && p.worlds && p.worlds[0] === w; })[0];
      return { name: one ? one.name : (names && names[w]) || w, at: one ? list.indexOf(one) : 999 };
    }).sort(function (x, y) { return x.at - y.at; }).map(function (x) { return x.name; });   // 상품표 순서
  }
  var api = { bundleSaving: bundleSaving, bundleNames: bundleNames, won: won };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BundleSaving = api;
})(typeof window !== 'undefined' ? window : globalThis);
