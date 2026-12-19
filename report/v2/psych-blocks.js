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
  var VERSION = 'psych-blocks-20261213-first';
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
    '.psb-note{margin-top:8px;font-size:11.5px;opacity:.6}'+
    '.psb-first{margin:4px 0 22px;padding:20px 16px 14px;border:1px solid rgba(255,74,61,.45);background:rgba(255,74,61,.05)}.psb-first h4{color:#ff4a3d;font-size:21px;line-height:1.35;margin-bottom:6px;word-break:keep-all}.psb-first .psb-sub{font-size:13.5px;opacity:.8;margin-bottom:16px;word-break:keep-all}'+
    '.pf-w{padding:16px 0 12px;border-top:1px solid rgba(255,255,255,.1)}.pf-q{margin:0 0 10px;font-size:19px;font-weight:800;line-height:1.5;color:#fff;word-break:keep-all}.pf-no{display:inline-block;margin-right:6px;color:#ff4a3d}'+
    '.pf-sc{margin:0 0 10px;padding:0 0 0 12px;border-left:3px solid rgba(255,255,255,.25)}.pf-sc p{margin:2px 0;font-size:15px;line-height:1.65;color:#e9e6f2;word-break:keep-all}.pf-sc small,.pf-now small{display:block;font-size:12px;font-weight:700;letter-spacing:.02em;opacity:.6;margin-bottom:3px}'+
    '.pf-now{border-radius:10px;padding:10px 12px;background:rgba(255,74,61,.12);font-size:15px;font-weight:700;line-height:1.6;color:#ffd9d4;word-break:keep-all}.pf-now small{color:#ff8a80;opacity:1}'+
    '.pf-w details{margin-top:8px}';
  function css() { var d = root.document; if (!d || d.getElementById('psb-css')) return; var s = d.createElement('style'); s.id = 'psb-css'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  var NOTE = '<p class="psb-note">사주로 본 마음 이야기예요. 실제 경험을 판정하거나 진단하지 않아요. 맞지 않는 부분은 가볍게 넘기세요.</p>';
  function wound(w, full) {
    return '<div class="psb-w"><b class="n">' + esc(w.name) + '</b><p class="hk">' + esc(w.hook) + '</p>' +
      (full && w.scenes && w.scenes.length ? '<ul>' + w.scenes.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="psb-two"><div class="g">' + esc(w.guard) + '</div><div class="h">' + esc(w.heal) + '</div></div>' +
      '<details><summary>근거 자세히</summary>' + esc(basisOf(w)) + '</details></div>';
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
  /* 2026-12-13 마음의 결은 주제별 무료 첫 장 초반(firstHtml)으로 옮김 */
  var unusedSelf18 = function (r) {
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
    return '<figure class="psb"><h4>요즘 마음이 먼저 지치는 이유</h4><p class="psb-sub">몸이 지치기 전에 마음이 먼저 힘들다고 말할 때가 많아요. 지금 시기에는 이런 마음이 올라오기 쉬워요.</p>' +
      (cur ? '<div class="psb-k">지금 10년' + lv(cur) + '</div><p style="margin:0 0 6px">' + esc(cur.theme) + '</p>' : '') +
      (yr ? '<div class="psb-k">' + esc(yr.year) + '년' + lv(yr) + '</div><p style="margin:0 0 6px">' + esc(yr.theme) + '</p>' : '') +
      (rows ? '<div class="psb-k">올라오기 쉬운 마음과 다루는 법</div><div class="psb-e">' + rows + '</div>' : '') + trHtml + NOTE + '</figure>';
  };
  B[CH.self22] = function (r) {
    var s = r.solution, techs = (s.psych.techs || []).slice(0, 3), acts = (s.myeongri.acts || []).slice(0, 4), el = s.myeongri.elem;
    if (!techs.length && !acts.length) return '';
    return '<figure class="psb"><h4>내 마음 사용법</h4><p class="psb-sub">마음이 힘든 날에 꺼내 쓸 수 있도록, 마음을 다루는 연습과 생활에서 해 볼 일을 함께 골랐어요.</p>' +
      (techs.length ? '<div class="psb-k">마음 다루는 연습</div>' + techs.map(tool).join('') : '') +
      (acts.length ? '<div class="psb-k">생활에서 해 볼 것</div><ul class="psb-acts">' + acts.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      (el && el.mind ? '<div class="psb-tr"><b>마음을 받쳐 주는 기운</b> — ' + esc(el.mind) + ' (' + esc(el.acts.slice(0, 3).join(' · ')) + ')</div>' : '') +
      help() + NOTE + '</figure>';
  };
  function areaBlock(r, ids, title, sub) {   // 마음의 결 자체는 첫 장에서 보여 주고, 여기는 그 결의 반응·필요한 것 + 연습만
    var ws = r.wounds.filter(function (w) { return ids.indexOf(w.id) >= 0; }).slice(0, 2); if (!ws.length) return '';
    var ts = toolsFor(r, ids);
    return '<figure class="psb"><h4>' + title + '</h4><p class="psb-sub">' + sub + '</p>' + ws.map(function (w) { return '<div class="psb-w"><b class="n">' + esc(w.name) + '</b><div class="psb-two"><div class="g">' + esc(w.guard) + '</div><div class="h">' + esc(w.heal) + '</div></div></div>'; }).join('') +
      (ts.length ? '<div class="psb-k">반복을 끊는 연습</div>' + ts.map(tool).join('') : '') + NOTE + '</figure>';
  }
  B[CH.love06] = function (r) { return areaBlock(r, LOVE_W, '관계에서 되풀이되는 내 마음', '사람만 바뀌고 같은 실수가 반복된다면, 예전에 몸에 밴 버릇 때문일 수 있어요.'); };
  B[CH.career10] = function (r) { return areaBlock(r, WORK_W, '일할 때 나를 붙잡는 마음', '잘 안 고쳐지는 습관 뒤에는 오래된 마음이 있을 때가 많은데, 당신 사주에서는 이런 마음이 보여요.'); };
  B[CH.wealth07] = function (r) {
    var E = root.MantraPsychData && root.MantraPsychData.EMOTION || {}, seen = {}, list = [];
    r.daeun.filter(function (p) { return p.now; }).concat(r.seun.slice(0, 1)).forEach(function (p) { (p.emotions || []).forEach(function (e) { if (MONEY_E.indexOf(e.id) >= 0 && !seen[e.id]) { seen[e.id] = 1; list.push(e); } }); });
    if (!list.length) return '';
    return '<figure class="psb"><h4>지금 돈 결정에 섞이기 쉬운 마음</h4><p class="psb-sub">돈을 잘못 쓰는 건 몰라서가 아니라 마음이 흔들려서일 때가 많아요. 요즘은 이런 마음이 끼어들기 쉬워요.</p><div class="psb-e">' +
      list.slice(0, 3).map(function (e) { return '<div><b>' + esc(e.name) + '</b><span>' + esc(e.when) + '</span><em>' + esc(MONEY_TIP[e.id] || e.care) + '</em></div>'; }).join('') + '</div>' + NOTE + '</figure>';
  };
  // 2026-12-13 주제별 무료 첫 장 초반: 같은 사람의 상위 마음의 결 2개를 주제 장면으로 다시 쓴 문안 — [짧은 제목(명사구), 장면1, 장면2, 그래서 지금]
  var FIRST = { timeline_self_03: 'self', timeline_wealth_01: 'wealth', timeline_career_01: 'career', timeline_love_01: 'love' };
  var FIRST_HEAD = {
    self: ['혹시, 이런 기억 있나요?', '사주로 보면, {님}은 이런 장면이 익숙했을 가능성이 커요.'],
    wealth: ['돈 앞에서, 이런 적 있지 않았나요?', '돈 쓰는 버릇은 예전에 겪은 일에서 생길 때가 많아요. {님}의 사주에서는 이런 장면이 보여요.'],
    career: ['일하면서, 이런 순간 있었을 가능성이 커요', '일할 때 나오는 버릇은 예전에 겪은 일에서 생길 때가 많아요. {님}의 사주에서는 이런 모습이 보여요.'],
    love: ['사람 사이에서, 이런 일 겪어 봤죠?', '연애가 늘 비슷하게 끝난다면 나도 모르게 하는 행동 때문일 수 있어요. {님}의 사주에서는 이런 모습이 보여요.']
  };
  var FIRST_COPY = {
    unseen: {
      self: ['해도 티 안 나던 노력', '성적표를 들고 가면 틀린 문제부터 물어보던 집', '힘들다는 말보다 "알아서 할게"가 먼저 나오던 어린 나', '그래서 지금도 칭찬을 들으면 어색해하면서, 막상 아무도 안 알아주면 서운해져요.'],
      wealth: ['고생하고도 못 들은 고맙다는 말', '집안 돈 일에 보탰는데 아무도 기억하지 않던 일', '내가 아껴 둔 돈이 원래 있던 돈처럼 취급되던 순간', '그래서 지금도 내 몫을 당당히 말하기보다, 일단 더 해 주고 속으로 서운해해요.'],
      career: ['내가 하고 남이 받은 공', '밤새 만든 결과물이 "수고했어" 한마디로 끝났던 날', '잘한 건 조용히 지나가고 실수만 크게 남던 회의', '그래서 지금도 연봉이나 직급 얘기는 꺼내기 어렵고, 묵묵히 더 일하는 쪽을 골라요.'],
      love: ['당연해져 버린 내 배려', '기념일 준비는 늘 내 몫이었던 연애', '"고마워"보다 "이건 왜 안 했어"를 더 많이 들은 관계', '그래서 지금도 사랑받으려고 먼저 맞춰 주다가, 혼자 지쳐요.']
    },
    pressed: {
      self: ['언성만 높아져도 굳는 몸', '문 닫는 소리만 커도 눈치를 보던 집', '실수 하나에 오래 혼나서 틀리는 게 무서웠던 시절', '그래서 지금도 내 뜻보다 분위기를 먼저 읽고 맞춰요.'],
      wealth: ['나를 위해 돈 쓰는 게 낯선 나', '용돈 하나 받는 데도 이유를 길게 대야 했던 집', '내가 산 물건을 두고 한소리 들었던 날', '그래서 지금도 나한테 필요한 걸 살 때조차 이게 꼭 필요한지 몇 번이고 따지게 돼요.'],
      career: ['윗사람 표정에 달린 하루', '보고하러 들어가기 전에 할 말을 몇 번이고 연습하던 날', '질문 하나 했다가 "그것도 몰라?"를 들은 기억', '그래서 지금도 내 말이 맞는 것 같아도 세게 말하지 못하고, 결정은 남에게 넘기게 돼요.'],
      love: ['상대 기분부터 살피는 연애', '연락이 늦었다고 크게 다투던 연애', '상대 기분을 맞추느라 하고 싶은 걸 접던 날들', '그래서 지금도 연애하면 나를 줄이고 상대에게 맞추는 쪽으로 기울어요.']
    },
    silenced: {
      self: ['머릿속으로만 하는 말', '"말대꾸하지 마"를 듣고 입을 닫았던 기억', '내 감정을 꺼내면 분위기가 싸해지던 식탁', '그래서 지금도 서운한 걸 쌓아 두다가, 어느 날 한꺼번에 터지거나 조용히 멀어져요.'],
      wealth: ['돌려 달라는 말을 못 한 돈', '"그 돈 언제 줄 거야" 한마디가 목에 걸렸던 날', '깎아 달라는 말을 못 해서 그냥 낸 돈', '그래서 지금도 돈 얘기만 나오면 손해 보는 쪽을 먼저 골라요.'],
      career: ['회의에서 삼킨 맞는 말', '나중에 다른 사람이 같은 말을 해서 칭찬받던 순간', '부당한 지시에 "네" 하고 집에 와서 곱씹던 밤', '그래서 지금도 부딪히기보다 할 말을 삼키고, 그 일을 혼자 더 해 버려요.'],
      love: ['하나도 안 괜찮은 "괜찮아"', '서운한 걸 말하면 싸움이 될까 봐 넘긴 날들', '헤어질 때가 돼서야 쌓인 말을 한꺼번에 꺼낸 기억', '그래서 지금도 상대는 내가 괜찮은 줄 알고, 나만 속으로 멀어져요.']
    },
    taken: {
      self: ['늘 비교당하던 나', '형제나 친구와 늘 비교당하던 집', '내 것을 양보해야 착한 아이가 되던 시절', '그래서 지금도 남과 나를 자꾸 견주면서, 정작 내 몫을 챙겨야 할 때는 머뭇거려요.'],
      wealth: ['남이 번 얘기에 급해지는 마음', '형제와 비교해 용돈이나 지원이 달랐던 기억', '내 몫이라 생각한 걸 다른 사람이 가져간 일', '그래서 지금도 남이 번 얘기에 흔들려 무리하거나, 반대로 아예 손을 놓아요.'],
      career: ['동기 승진에 쓰린 속', '늘 누군가와 성과를 비교당하던 자리', '내 아이디어가 다른 사람 이름으로 올라간 기억', '그래서 지금도 이기려고 무리하거나, 질 것 같으면 아예 시작을 안 해요.'],
      love: ['자꾸 비교하게 되는 연애', '"누구는 이렇게 해 주던데"를 들었던 연애', '내가 덜 소중한 사람처럼 느껴지던 순간', '그래서 지금도 사랑을 확인받고 싶어서, 작은 일에도 마음이 흔들려요.']
    },
    burden: {
      self: ['너무 일찍 짊어진 책임', '집안 사정을 너무 일찍 알아 버린 시절', '동생이나 부모를 챙기느라 내 것을 미뤘던 기억', '그래서 지금도 쉬고 있으면 불안해서, 남의 일까지 거들어야 마음이 놓여요.'],
      wealth: ['벌어도 내 것 같지 않은 돈', '일찍부터 집에 보태거나 집안 돈 걱정을 하던 시절', '내가 사고 싶은 건 늘 마지막 순서였던 기억', '그래서 지금도 남을 챙기는 데는 돈이 쉽게 나가서, 벌어도 내 손에 남는 게 없어요.'],
      career: ['결국 내가 떠안는 일', '팀의 빈자리를 늘 내가 메우던 날들', '"너라면 해 줄 줄 알았어"를 몇 번이고 들은 기억', '그래서 지금도 일이 넘치는데 거절을 못 하다가, 몸이 먼저 지쳐요.'],
      love: ['보호자가 돼 버리는 연애', '상대 문제를 내 일처럼 해결해 주던 관계', '기대고 싶었는데 늘 기대받기만 했던 기억', '그래서 지금도 챙겨 주는 건 익숙한데, 누가 나를 챙겨 주면 오히려 어색해요.']
    },
    roots: {
      self: ['좋은 일 앞에서도 드는 불안', '이사와 전학에 집안 변화까지 잦았던 시절', '집 안 공기가 늘 살얼음 같던 기억', '그래서 지금도 모든 게 편안해지면 오히려 불안해서, 먼저 떠날 준비를 해요.'],
      wealth: ['돈이 있어도 불안한 통장', '집안 형편이 갑자기 바뀌던 시절', '있던 게 한순간에 없어지는 걸 본 기억', '그래서 지금도 불안해서 모으기만 하거나, 반대로 있을 때 써 버려요.'],
      career: ['오래 있으면 불안해지는 자리', '환경이 자주 바뀌어 적응만 하다 끝난 시절', '믿었던 자리가 갑자기 흔들렸던 기억', '그래서 지금도 자리가 잡힐 즈음이면 다른 길을 찾거나, 말없이 다른 계획을 품고 있어요.'],
      love: ['편해질수록 커지는 이별 걱정', '가족 분위기가 자주 흔들리던 어린 시절', '좋던 관계가 갑자기 끝났던 기억', '그래서 지금도 너무 가까워지면 먼저 거리를 두거나, 마음을 자꾸 확인해요.']
    },
    close: {
      self: ['가까운 사람에게 입는 상처', '믿었던 사람에게 실망했던 기억', '가까워질수록 다투거나 멀어지던 관계', '그래서 지금도 마음을 열기 전에 오래 재고, 열면 너무 깊게 들어가요.'],
      wealth: ['가까운 사람과의 돈 문제', '가족이나 친구에게 빌려준 돈이 관계까지 가져간 일', '믿고 맡겼다가 손해 본 기억', '그래서 지금도 돈 얘기로 사이가 틀어질까 봐, 가까운 사람이 부탁하면 거절을 못 해요.'],
      career: ['일보다 힘든 사람 문제', '믿고 따르던 선배나 동료에게 배신감을 느낀 일', '친했던 동료와 일 때문에 멀어진 기억', '그래서 지금도 일터에서는 마음을 덜 주려 하는데, 지나고 보면 또 사람 때문에 흔들려요.'],
      love: ['사랑할수록 아프게 끝나는 연애', '가장 믿은 사람에게 가장 크게 실망했던 연애', '가까워질수록 다툼이 잦아지던 관계', '그래서 지금도 다칠까 봐 먼저 거리를 두거나, 반대로 놓칠까 봐 매달려요.']
    },
    antenna: {
      self: ['늘 켜져 있는 눈치', '어른들 기분을 살피며 행동했던 어린 시절', '작은 말 한마디를 밤새 곱씹은 날', '그래서 지금도 남의 기분을 제일 먼저 알아채고, 그만큼 남들보다 먼저 지쳐요.'],
      wealth: ['남의 눈치로 쓰는 돈', '계산할 때 누가 낼지 분위기부터 살피던 자리', '비싼 걸 사고 나서 누가 뭐라 할까 신경 쓰인 기억', '그래서 지금도 남의 시선에 맞춰 돈을 쓰고, 집에 오면 왜 그랬나 싶어 피곤해져요.'],
      career: ['메시지 말투에 흔들리는 하루', '회의 분위기가 싸해지면 내 탓 같던 날들', '동료 표정 하나를 두고 퇴근길 내내 생각한 기억', '그래서 지금도 일보다 사람 기분을 챙기는 데 힘을 더 써요.'],
      love: ['답장 하나에 오르내리는 마음', '읽고 답 없는 메시지를 한참 들여다보던 밤', '상대 표정이 조금만 달라도 "무슨 일 있어?"라고 묻던 연애', '그래서 지금도 연애하면 신경 쓸 게 너무 많아져서 쉽게 지쳐요.']
    },
    alone: {
      self: ['"도와줘"가 제일 어려운 나', '힘든 일을 아무에게도 말하지 않고 넘긴 시절', '기대면 짐이 될까 봐 참았던 기억', '그래서 지금도 다 끝난 다음에야 "사실 힘들었어"라고 말해요.'],
      wealth: ['손 벌리기 싫어 혼자 버티는 돈', '어려울 때 혼자 해결하려고 버틴 기억', '도움을 받으면 빚진 기분이 들던 경험', '그래서 지금도 물어보면 쉽게 풀릴 돈 문제까지 혼자 짊어지다가, 도움받을 때를 놓쳐요.'],
      career: ['"제가 할게요"가 먼저 나오는 버릇', '모르는 걸 묻지 못해 혼자 밤새 찾던 날', '도움을 청하면 무능해 보일까 걱정한 기억', '그래서 지금도 힘들다는 티를 안 내고 혼자 다 해내다가, 인정받기도 전에 지쳐 버려요.'],
      love: ['연인에게도 말 못 하는 힘든 날', '기대고 싶은데 기대는 법을 몰랐던 연애', '혼자 감당하다 "왜 말 안 했어"를 들은 기억', '그래서 지금도 상대는 나를 강한 사람으로만 알고, 나는 옆에 사람이 있어도 외로워요.']
    },
    burnout: {
      self: ['달리다 한 번에 방전되는 패턴', '밤새 몰아치고 며칠 앓아누운 기억', '쉬는 날에도 머리가 계속 돌아가던 시기', '그래서 지금도 쉬는 법을 몰라서, 몸이 멈춰 세울 때까지 가요.'],
      wealth: ['정신없이 벌고 한 번에 쓰는 돈', '바쁘게 번 돈을 지친 날 보상으로 써 버린 기억', '열심히 했는데 통장은 그대로였던 시기', '그래서 지금도 많이 벌어도 그만큼 빨리 나가서, 지치도록 일한 티가 안 나요.'],
      career: ['끝나면 텅 비는 몰입', '프로젝트가 끝나고 며칠 아무것도 못 한 기억', '주말에도 일 생각이 꺼지지 않던 시기', '그래서 지금도 성과는 잘 내는데, 쉬지 않고 달리다 갑자기 손을 놓게 돼요.'],
      love: ['뜨겁게 시작해 갑자기 식는 연애', '몰아서 쏟아붓다 내가 먼저 지친 연애', '바빠서 연락이 끊기며 멀어진 기억', '그래서 지금도 연애에 쓸 힘이 남아 있지 않은 때가 많아요.']
    },
    frozen: {
      self: ['시작도 전에 지치는 마음', '의욕보다 걱정이 먼저였던 시절', '누가 등을 떠밀어야 겨우 움직였던 기억', '그래서 지금도 "내일부터"를 자주 말하고, 그런 나를 또 탓해요.'],
      wealth: ['열기 싫은 통장 앱', '고지서나 카드값을 미뤄 두다 몰아서 본 기억', '저축이든 투자든 "나중에"로 넘긴 시간', '그래서 지금도 돈 생각만 하면 마음이 무거워져서, 그냥 덮어 둬요.'],
      career: ['몇 년째 생각만 하는 이직', '이력서 파일만 열었다 닫은 날들', '기회가 왔는데 "아직 준비가 안 됐어"로 넘긴 기억', '그래서 지금도 실력이 모자라서가 아니라, 첫발을 떼는 게 제일 어려워요.'],
      love: ['잘 안 데워지는 마음', '설레야 할 때 피곤함이 먼저 오던 만남', '연락을 미루다 흐지부지된 인연', '그래서 지금도 연애를 원하면서도, 시작하는 게 귀찮고 무서워요.']
    },
    storm: {
      self: ['참다가 한 번에 터지는 성격', '극단적으로 좋거나 나쁜 시기가 번갈아 온 기억', '참다가 크게 부딪혀 관계가 끊긴 일', '그래서 지금도 적당히 하는 게 어려워서, 지나고 나면 "좀 덜 할걸" 하고 후회해요.'],
      wealth: ['늘 크게, 한 번에 하는 돈 결정', '확 질렀다가 크게 벌거나 크게 잃은 기억', '홧김에 쓴 돈을 오래 후회한 날', '그래서 지금도 들어올 때와 나갈 때의 차이가 커서, 돈이 롤러코스터처럼 오르내려요.'],
      career: ['참다가 판을 엎는 퇴사', '윗사람과 정면으로 부딪혔던 날', '잘 나가다 한 번에 무너졌던 시기', '그래서 지금도 잘 참다가 몇 년에 한 번은 일을 크게 바꾸게 돼요.'],
      love: ['세게 사랑하고 세게 싸우는 연애', '크게 싸우고 연락을 끊었던 연애', '뜨겁게 시작해 극적으로 끝난 기억', '그래서 지금도 잔잔한 사람은 심심하게 느껴지고, 강하게 끌리는 사람에게는 자꾸 다쳐요.']
    }
  };
  // 고객 화면용 근거: psych-data.js 의 myeongri(상담자 용어)는 쉬운 말 변환을 거치면 문장이 깨져서 따로 쓴다(2026-12-13)
  var BASIS = {
   "unseen": "나를 받쳐 주는 돌봄·인정의 기운이 약하거나, 돈과 일의 기운에 눌려 힘을 못 쓰는 사주예요. 그래서 기댈 곳이 늘 모자라게 느껴지기 쉬워요.",
   "pressed": "나를 누르는 규칙·압박의 기운이 내 힘보다 훨씬 센 사주예요. 그 압박을 받아 줄 여유의 기운까지 약하면, 작은 압박에도 몸이 먼저 굳기 쉬워요.",
   "silenced": "생각을 밖으로 꺼내는 표현의 기운이 다른 기운에 막혀 있거나 아주 약한 사주예요. 생각은 많은데 말로 나가는 길이 좁은 편이에요.",
   "taken": "나와 같은 기운은 많고 나눠 가질 몫은 적은 사주예요. 그래서 내 것을 지키려는 긴장이 늘 깔려 있기 쉬워요.",
   "burden": "책임과 결과의 기운이 많은데 나를 지탱하는 힘은 약한 사주예요. 감당할 일이 내 체력보다 늘 큰 편이에요.",
   "roots": "성장 환경을 뜻하는 태어난 달이나 어린 시절을 뜻하는 태어난 해의 글자가 부딪히는 사주예요. 바탕이 한 번씩 흔들려 온 흐름으로 읽어요.",
   "close": "배우자·가까운 사람을 뜻하는 태어난 날의 글자가 부딪히거나 비어 있는 사주예요. 가까운 자리에서 긴장이 생기기 쉬운 흐름이에요.",
   "antenna": "예민한 감각과 직관을 뜻하는 글자 조합이 있는 사주예요. 감각이 섬세한 만큼 마음이 쉽게 달아오르기 쉬워요.",
   "alone": "외로움을 뜻하는 글자가 있거나, 내 힘이 아주 세서 남에게 기대지 않는 사주예요. 스스로 다 해내지만 혼자 남기 쉬워요.",
   "burnout": "불기운이 많아 뜨겁고 메마른 사주예요. 열이 잘 식지 않아 과열과 방전을 오가기 쉬워요.",
   "frozen": "물기운이 많고 따뜻한 불기운이 모자란 사주예요. 마음이 쉽게 가라앉고 웅크리기 쉬워요.",
   "storm": "기운이 세고 날카로운 글자가 있는 사주예요. 힘이 큰 만큼 부딪힐 때 상처도 크게 남기 쉬워요."
  };
  function basisOf(w) { return BASIS[w.id] || w.myeongri; }
  // 2026-12-18 이름표('떠오르는 장면'·'그래서 지금도') 대신 두 장면을 한 문장으로 잇는다
  function recall(a, b, k) {
    b = String(b).replace(/어린 나$/, '어린 내 모습'); var c = b.charCodeAt(b.length - 1) - 0xAC00, bat = c >= 0 && c <= 11171 && c % 28 > 0;
    return a + ', ' + b + (k ? '도 낯설지 않을 거예요.' : (bat ? '이' : '가') + ' 떠오를 거예요.');
  }
  function firstHtml(c) {
    var id = c && (c.editorialContractId || c.id), topic = FIRST[id], f = c && c.readingFeature;
    if (!topic || !f || !f.ch) return '';
    var r = data(f.ch, f.now); if (!r || !r.wounds || !r.wounds.length) return '';
    var ws = r.wounds.filter(function (w) { return FIRST_COPY[w.id]; }).slice(0, 2); if (!ws.length) return '';
    var head = FIRST_HEAD[topic], who = f.name ? esc(f.name) + '님' : '당신';
    try {
      css();
      var no = ['①', '②'];
      return '<figure class="psb psb-first"><h4>' + esc(head[0]) + '</h4><p class="psb-sub">' + esc(head[1]).replace('{님}', who) + '</p>' +
        ws.map(function (w, k) { var t = FIRST_COPY[w.id][topic];
          return '<div class="pf-w"><p class="pf-q"><span class="pf-no">' + no[k] + '</span>' + esc(t[0]) + '</p>' +
            '<div class="pf-sc"><p>' + esc(recall(t[1], t[2], k)) + '</p></div>' +
            '<div class="pf-now">' + esc(t[3]) + '</div>' +
            '<details><summary>근거 자세히 · ' + esc(w.name) + '</summary>' + esc(basisOf(w)) + '</details></div>'; }).join('') + NOTE + '</figure>';
    } catch (e) { return ''; }
  }
  function html(c) {
    var id = c && (c.editorialContractId || c.id), fn = B[id], f = c && c.readingFeature;
    if (!fn || !f || !f.ch) return '';
    var r = data(f.ch, f.now); if (!r) return '';
    try { css(); return fn(r); } catch (e) { return ''; }
  }
  var api = { VERSION: VERSION, CHAPTERS: Object.keys(B), html: html, data: data, firstHtml: firstHtml, FIRST: FIRST, FIRST_COPY: FIRST_COPY };
  R.PsychBlocks = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
