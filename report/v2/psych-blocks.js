/* 심리 블록(2026-12-13): 만세력 '심리 솔루션' 탭(psych.js·psych-data.js) 내용을 상세풀이 기존 장 안에 나눠 넣는다 — 새 장은 만들지 않는다.
 *  · 계산은 MantraPsych.build(Manse, ch) 그대로(같은 사주면 만세력 탭과 같은 결). 고객 화면이라 '트라우마'·진단명·치료 효과 말 금지,
 *    명리 근거(일지·충·형 등)는 '근거 자세히' 접기 안에만.
 *  · 장 배치:
 *      timeline_self_18  최고의 나와 최악의 나      → 마음에 남은 결(상위 2개): 장면·반응·필요한 것
 *      timeline_self_h3  스트레스가 몸으로 오는 길   → 지금 시기에 올라오기 쉬운 마음(대운·올해)·다루는 법·교운기
 *      timeline_self_22  나라는 사람의 최종 사용설명서 → 마음 다루는 법(심리 기법 + 명리 실천) + 도움 받을 곳
 *      timeline_love_06  연애에서 반복하기 쉬운 실수  → 관계 쪽 결만
 *      timeline_career_10 성공을 가로막는 나의 습관  → 일 쪽 결만
 *      timeline_wealth_07 돈 때문에 가장 조심해야 할 선택 → 지금 돈 결정에 섞이기 쉬운 마음만
 *  · reading-text.js 가 장 본문 뒤에 R.PsychBlocks.html(c) 를 넣는다. Node: module.exports = api(검사용). */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'psych-blocks-20261213';
  var CH = { self18: 'timeline_self_18', selfH3: 'timeline_self_h3', self22: 'timeline_self_22', love06: 'timeline_love_06', career10: 'timeline_career_10', wealth07: 'timeline_wealth_07' };
  var LOVE_W = ['close', 'silenced', 'alone', 'antenna', 'roots'];
  var WORK_W = ['burnout', 'burden', 'pressed', 'unseen', 'taken', 'frozen', 'storm'];
  var MONEY_E = ['greed', 'rush', 'rival', 'excite', 'anxious'];
  var MONEY_TIP = { greed: '큰 결제·투자는 하루 묵혀서 다시 보기', rush: '계약·송금 전 "오늘 꼭 해야 하나?" 한 번 묻기', rival: '남이 번 이야기에 따라 사지 않기', excite: '들뜬 날엔 장바구니에만 담아 두기', anxious: '불안해서 급히 팔거나 빼지 않기' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  var cache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function data(ch, now) {
    var P = root.MantraPsych, M = root.Manse; if (!P || !M || !ch) return null;
    if (cache && cache.has(ch)) return cache.get(ch);
    var r = null; try { r = P.build(M, ch, { now: now || Date.now() }); } catch (e) { r = null; }
    if (r && !r.ok) r = null; if (cache) cache.set(ch, r); return r;
  }
  var CSS = '.psb{margin:6px 0 18px;padding:16px 14px 14px;border:1px solid rgba(160,170,230,.3);border-radius:16px;background:rgba(120,130,220,.06);font-size:14px;line-height:1.6}' +
    '.psb h4{margin:0 0 2px;font-size:16px;font-weight:800;color:#c9cdf5}.psb .psb-sub{margin:0 0 12px;font-size:12.5px;opacity:.7}' +
    '.psb-w{border-radius:12px;padding:11px 12px;background:rgba(0,0,0,.2);border-left:4px solid #9aa3ea;margin-bottom:8px}' +
    '.psb-w b.n{display:block;font-size:15px;font-weight:800;color:#dfe2ff}.psb-w .hk{margin:3px 0 6px;font-size:13.5px;color:#f3b7ae;font-weight:600}' +
    '.psb-w ul{margin:0 0 6px;padding-left:18px;font-size:13px;opacity:.9}.psb-w li{margin:1px 0}' +
    '.psb-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;margin-top:4px}' +
    '.psb-two div{border-radius:9px;padding:7px 9px;background:rgba(255,255,255,.05);font-size:13px}.psb-two small{display:block;font-size:11.5px;font-weight:800;opacity:.7;margin-bottom:1px}' +
    '.psb-two .g small{color:#f09a91;opacity:1}.psb-two .h small{color:#7fd3a7;opacity:1}' +
    '.psb details{margin-top:6px;font-size:12px;opacity:.75}.psb summary{cursor:pointer}' +
    '.psb-e{display:grid;gap:6px}.psb-e div{border-radius:10px;padding:8px 10px;background:rgba(0,0,0,.2)}.psb-e b{color:#dfe2ff}.psb-e span{display:block;font-size:13px;opacity:.85;margin-top:1px}.psb-e em{display:block;font-style:normal;font-size:13px;color:#7fd3a7;margin-top:3px}' +
    '.psb-chip{display:inline-block;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700;margin-left:6px;background:rgba(154,163,234,.18);color:#c9cdf5}' +
    '.psb-k{margin:12px 0 6px;font-size:13px;font-weight:800;color:#b9bff0}' +
    '.psb-t{border-radius:10px;padding:9px 11px;background:rgba(0,0,0,.2);margin-bottom:6px}.psb-t b{color:#dfe2ff}.psb-t small{opacity:.6;margin-left:6px}.psb-t ol{margin:5px 0 0;padding-left:18px;font-size:13px}' +
    '.psb-acts{margin:0;padding-left:18px;font-size:13.5px}.psb-tr{border-radius:10px;padding:9px 11px;border:1px dashed rgba(154,163,234,.5);font-size:13.5px;margin-top:8px}' +
    '.psb-help{margin-top:12px;border-radius:10px;padding:9px 11px;background:rgba(233,122,112,.08);border:1px solid rgba(233,122,112,.35);font-size:12.5px}.psb-help b{color:#f3b7ae}.psb-help a{color:inherit;font-weight:800;white-space:nowrap}' +
    '.psb-note{margin-top:8px;font-size:11.5px;opacity:.6}';
  function css() { var d = root.document; if (!d || d.getElementById('psb-css')) return; var s = d.createElement('style'); s.id = 'psb-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  var NOTE = '<p class="psb-note">사주로 읽은 마음의 결이에요. 실제 경험을 판정하거나 진단하지 않아요. 맞지 않는 부분은 가볍게 넘기세요.</p>';
  function wound(w, full) {
    return '<div class="psb-w"><b class="n">' + esc(w.name) + '</b><p class="hk">' + esc(w.hook) + '</p>' +
      (full && w.scenes && w.scenes.length ? '<ul>' + w.scenes.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="psb-two"><div class="g"><small>이럴 때 이렇게 반응해요</small>' + esc(w.guard) + '</div><div class="h"><small>필요한 건</small>' + esc(w.heal) + '</div></div>' +
      '<details><summary>근거 자세히</summary>' + esc(w.myeongri) + '</details></div>';
  }
  function tool(t) { return '<div class="psb-t"><b>' + esc(t.name) + '</b><small>' + esc(t.from) + '</small><ol>' + t.how.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>'; }
  function toolsFor(r, ids) {
    var D = root.MantraPsychData; if (!D || !D.TOOLS) return [];
    var seen = {}, out = [];
    r.wounds.filter(function (w) { return ids.indexOf(w.id) >= 0; }).forEach(function (w) { (w.tools || []).forEach(function (id) { if (!seen[id] && D.TOOLS[id] && out.length < 2) { seen[id] = 1; out.push({ name: D.TOOLS[id].name, from: D.TOOLS[id].from, how: D.TOOLS[id].how }); } }); });
    return out;
  }
  function help() {
    var D = root.MantraPsychData, S = D && D.SAFETY; if (!S) return '';
    return '<div class="psb-help"><b>' + esc(S.head) + '</b> — ' + esc(S.body) + '<br>' + S.lines.map(function (l) { return esc(l.name) + ' <a href="tel:' + esc(l.tel) + '">' + esc(l.tel) + '</a>'; }).join(' · ') + '</div>';
  }
  var B = {};
  B[CH.self18] = function (r) {
    if (!r.wounds.length) return '';
    return '<figure class="psb"><h4>마음에 남은 결</h4><p class="psb-sub">최악의 나는 대개 오래전에 배운 반응에서 나와요. 사주로 보면 이런 결이 먼저 보여요.</p>' +
      r.wounds.slice(0, 2).map(function (w) { return wound(w, true); }).join('') + NOTE + '</figure>';
  };
  B[CH.selfH3] = function (r) {
    var cur = r.daeun.filter(function (p) { return p.now; })[0], yr = r.seun[0], tr = r.transition;
    if (!cur && !yr) return '';
    var emo = (r.solution.psych.now || []).slice(0, 3), E = root.MantraPsychData && root.MantraPsychData.EMOTION || {};
    var whenOf = function (name) { var k = Object.keys(E).filter(function (id) { return E[id].name === name; })[0]; return k ? E[k].when : ''; };
    var rows = emo.map(function (e) { return '<div><b>' + esc(e.name) + '</b><span>' + esc(whenOf(e.name)) + '</span><em>' + esc(e.care) + '</em></div>'; }).join('');
    var lv = function (p) { return p ? '<span class="psb-chip">' + esc(p.levelK) + '</span>' : ''; };
    var trHtml = tr && tr.cur && (tr.inWindow || (tr.next && tr.next.inYears <= 2)) ? '<div class="psb-tr"><b>' + (tr.inWindow ? '지금이 10년 흐름이 바뀌는 길목이에요' : '곧 10년 흐름이 바뀌어요') + '</b> (' + esc(tr.next ? tr.next.start : '') + ' 무렵). ' + (tr.from && tr.to ? esc('"' + tr.from + '"에서 "' + tr.to + '"로 옮겨 가는 때라, 이유 없이 마음이 흔들려도 자연스러워요.') : '') + '</div>' : '';
    return '<figure class="psb"><h4>요즘 마음이 먼저 지치는 이유</h4><p class="psb-sub">스트레스는 몸보다 마음에 먼저 와요. 지금 시기에 올라오기 쉬운 마음이에요.</p>' +
      (cur ? '<div class="psb-k">지금 10년' + lv(cur) + '</div><p style="margin:0 0 6px">' + esc(cur.theme) + '</p>' : '') +
      (yr ? '<div class="psb-k">' + esc(yr.year) + '년' + lv(yr) + '</div><p style="margin:0 0 6px">' + esc(yr.theme) + '</p>' : '') +
      (rows ? '<div class="psb-k">올라오기 쉬운 마음과 다루는 법</div><div class="psb-e">' + rows + '</div>' : '') + trHtml + NOTE + '</figure>';
  };
  B[CH.self22] = function (r) {
    var s = r.solution, techs = (s.psych.techs || []).slice(0, 3), acts = (s.myeongri.acts || []).slice(0, 4), el = s.myeongri.elem;
    if (!techs.length && !acts.length) return '';
    return '<figure class="psb"><h4>내 마음 사용법</h4><p class="psb-sub">마음이 무너질 때 꺼내 쓰는 방법이에요. 심리 기법과 사주 쪽 실천을 함께 골랐어요.</p>' +
      (techs.length ? '<div class="psb-k">마음 다루는 연습</div>' + techs.map(tool).join('') : '') +
      (acts.length ? '<div class="psb-k">생활에서 해 볼 것</div><ul class="psb-acts">' + acts.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      (el && el.mind ? '<div class="psb-tr"><b>마음을 받쳐 주는 기운</b> — ' + esc(el.mind) + ' (' + esc(el.acts.slice(0, 3).join(' · ')) + ')</div>' : '') +
      help() + NOTE + '</figure>';
  };
  function areaBlock(r, ids, title, sub) {
    var ws = r.wounds.filter(function (w) { return ids.indexOf(w.id) >= 0; }).slice(0, 2); if (!ws.length) return '';
    var ts = toolsFor(r, ids);
    return '<figure class="psb"><h4>' + title + '</h4><p class="psb-sub">' + sub + '</p>' + ws.map(function (w) { return wound(w, false); }).join('') +
      (ts.length ? '<div class="psb-k">이렇게 연습해 봐요</div>' + ts.map(tool).join('') : '') + NOTE + '</figure>';
  }
  B[CH.love06] = function (r) { return areaBlock(r, LOVE_W, '관계에서 반복되는 마음의 결', '같은 실수가 반복된다면, 마음이 먼저 배운 반응 때문일 수 있어요.'); };
  B[CH.career10] = function (r) { return areaBlock(r, WORK_W, '일에서 나를 붙잡는 마음의 결', '습관 뒤에는 대개 오래된 마음이 있어요. 사주로 보면 이런 결이 보여요.'); };
  B[CH.wealth07] = function (r) {
    var E = root.MantraPsychData && root.MantraPsychData.EMOTION || {}, seen = {}, list = [];
    r.daeun.filter(function (p) { return p.now; }).concat(r.seun.slice(0, 1)).forEach(function (p) { (p.emotions || []).forEach(function (e) { if (MONEY_E.indexOf(e.id) >= 0 && !seen[e.id]) { seen[e.id] = 1; list.push(e); } }); });
    if (!list.length) return '';
    return '<figure class="psb"><h4>지금 돈 결정에 섞이기 쉬운 마음</h4><p class="psb-sub">나쁜 선택은 정보보다 마음 상태에서 먼저 나와요. 지금 시기에 이런 마음이 끼어들기 쉬워요.</p><div class="psb-e">' +
      list.slice(0, 3).map(function (e) { return '<div><b>' + esc(e.name) + '</b><span>' + esc(e.when) + '</span><em>' + esc(MONEY_TIP[e.id] || e.care) + '</em></div>'; }).join('') + '</div>' + NOTE + '</figure>';
  };
  function html(c) {
    var id = c && (c.editorialContractId || c.id), fn = B[id], f = c && c.readingFeature;
    if (!fn || !f || !f.ch) return '';
    var r = data(f.ch, f.now); if (!r) return '';
    try { css(); return fn(r); } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, CHAPTERS: Object.keys(B), html: html, data: data };
  R.PsychBlocks = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
