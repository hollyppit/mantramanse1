/* 한자 옆 한글음 붙이기(2026-12-05 사용자 요청: "한자가 나와야 할 때는 필수로 '한자(한글음)'")
 * 고객 화면(타임라인 /report/, 상세풀이 /report/v2/, 신년운세 /report/newyear/)에 그려진 글자에서 한자 덩어리를 찾아
 * 丁 → 丁(정), 丙午 → 丙午(병오) 로 바꾼다. 이미 읽는 소리가 붙은 곳(丙(병)·병화(丙)·己卯 기묘일주)은 건드리지 않는다.
 * 원문 서찰(토정 옛 글귀 — 아래에 해석이 따로 있음)·원국표(한자 아래 한글)·그림 속 글자·장식 글자는 뺀다(SKIP).
 * 사전에 없는 한자가 섞인 덩어리는 그대로 둔다(틀린 소리를 붙이지 않게). 브라우저 전용, MutationObserver 로 새로 그린 글자에도 적용.
 * 문자열용 annotate(text) 도 내보낸다(검사·서버 문안 확인용). */
(function (root) {
  'use strict';
  // 한자 → 한글음(본음). 낱말 첫 글자는 두음법칙을 따로 적용한다(年 → 연, 流 → 유).
  var PAIRS = '火화土토命명水수金금木목運운丁정未미簿부路로財재時시日일緣연午오四사己기丑축寅인卯묘辰진申신戌술柱주月월丙병庚경辛신子자巳사酉유亥해甲갑乙을戊무壬임癸계' +
    '業업年년八팔章장大대十십一일生생官관序서三삼五오終종機기二이六육七칠勢세中중天천字자轉전合합正정偏편九구星성干간春춘夏하秋추冬동支지性성上상食식傷상殺살車차' +
    '之지流류人인像상壁벽蓄축商상下하冥명府부劫겁今금身신印인第제歲세相상地지富부職직原원本본解해喪상家가陽양石석我아展전收수防방海해山산頭두沙사燈등驛역沖충前전處처' +
    '重중靜정行행守수最최弱약神신桃도花화覺각卷권新신曆력占점亭정秘비訣결說설雖수吉길愼신不불能능鬼귀汾분崇숭然연物물戀련愛애婚혼姻인事사間간關관係계活활均균衡형' +
    '想상門문開개法법羊양刃인創창策책究구敎교販판營영統통技기話화公공船선爐로林림傍방劍검鋒봉澗간城성白백蠟랍楊양柳류泉천屋옥霹벽靂력松송柏백長장平평箔박覆복河하' +
    '釵차釧천桑상柘자溪계榴류刑형害해怨원嗔진氣기奪탈器기裝장育육小소容용剛강精정安안憶억好호忌기逆역光광疲피引인動동準준貴귀警경週주方방群군爭쟁多다剋극制제見견' +
    '混혼雜잡災재疊첩閻염羅라條조禁금錄록隊대擴확穫확庫고季계義의仁인孟맹智지仲중墓묘君군信신禮례比비局국強강和화用용馬마' +
    // 자주 쓰는 글자 보충(명리·생활)
    '凶흉福복禍화祿록貧빈貪탐閑한空공亡망破파絶절胎태養양沐목浴욕冠관帶대臨림旺왕衰쇠病병死사陰음兩량儀의卦괘爻효易역乾건坤곤震진巽손坎감離리艮간兌태' +
    '東동西서南남北북左좌右우內내外외老로少소男남女녀父부母모兄형弟제夫부妻처兒아孫손友우師사王왕臣신民민國국城성市시村촌家가門문戶호心심意의情정思사' +
    '樂락喜희怒노哀애悲비恐공驚경憂우德덕仁인忠충孝효學학文문武무才재藝예術술功공名명利리益익損손得득失실成성敗패始시末말先선後후新신舊구高고低저深심淺천' +
    '風풍雨우雪설雲운雷뢰電전霜상露로草초樹수葉엽根근龍룡虎호鳳봉龜귀鶴학牛우鷄계犬견豚돈鼠서兎토蛇사猴후猪저狗구' +
    '白백黑흑赤적靑청黃황紅홍綠록紫자玉옥銀은銅동鐵철珠주光광明명暗암淸청濁탁寒한暑서溫온熱열冷랭' +
    '百백千천萬만億억半반全전每매各각個개數수量량度도時시分분秒초週주朝조夕석晝주夜야今금昔석春춘秋추' +
    '吉길兆조祥상瑞서緣연因인果과報보運운勢세格격局국旺왕相상休휴囚수從종化화專전官관印인比비劫겁食식傷상財재殺살刑형沖충破파害해合합會회空공亡망' +
    '奎규古고句구理리鑑감定정速속表표太태建건遁둔莫막勿물厄액慎신難난畏외紛분散산亂란虛허無무奈내免면妄망別별退퇴窮궁困곤疾질橫횡有유口구舌설是시非비訟송谷곡錢전在재求구科과振진榮영昇승權권出출遠원他타鄕향移이徙사到도宅택膝슬弄롱璋장色색與여同동言언親친交교遊유則즉居거慶경餘여滿만愁수邊변聚취來래助조興흥豊풍順순通통如여陳진自자隨수而이所소美미姓성苦고盡진甘감初초泰태京경淵연論론息식持지' +
    // 주역 64괘 이름(토정 괘 머리 '夬之革' 등)
    '屯둔蒙몽需수訟송師사畜축履리泰태否비謙겸豫예隨수蠱고臨림觀관噬서嗑합賁비剝박復복无무妄망頤이過과咸함恆항遯돈壯장晉진夷이睽규蹇건損손益익夬쾌姤구萃췌升승' +
    '困곤井정革혁鼎정漸점歸귀妹매豐풍旅려渙환節절孚부既기濟제之지' +
    '簿부命명宮궁殿전室실堂당院원寺사廟묘社사稷직祖조宗종神신佛불仙선道도敎교經경典전書서冊책筆필墨묵紙지硯연';
  var MAP = {}; for (var i = 0; i + 1 < PAIRS.length; i += 2) if (!MAP[PAIRS[i]]) MAP[PAIRS[i]] = PAIRS[i + 1];
  // 두음법칙: 낱말 첫 소리 ㄹ → ㄴ/ㅇ, 녀·뇨·뉴·니 → 여·요·유·이
  function dueum(s) {
    var c = s.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return s;
    var ini = Math.floor(c / 588), med = Math.floor((c % 588) / 28), fin = c % 28, Y = [2, 6, 7, 12, 17, 20];   // ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ
    if (ini === 5) ini = Y.indexOf(med) >= 0 ? 11 : 2;   // ㄹ → ㅇ / ㄴ
    else if (ini === 2 && Y.indexOf(med) >= 0) ini = 11;   // ㄴ → ㅇ
    return String.fromCharCode(0xAC00 + ini * 588 + med * 28 + fin) + s.slice(1);
  }
  function reading(run) { var out = ''; for (var k = 0; k < run.length; k++) { var r = MAP[run[k]]; if (!r) return null; out += r; } return dueum(out); }
  var RUN = /[㐀-鿿豈-﫿]+/g;
  // 앞뒤 글자(before·after)를 보고 이미 소리가 붙어 있으면 건너뛴다
  function needs(run, rd, before, after) {
    if (/^\s*\(\s*[가-힣]/.test(after)) return false;               // 丙(병) · 丙午(병오) · 丁(불)
    if (/[가-힣]\s*\(\s*$/.test(before) && /^\s*\)/.test(after)) return false;   // 병화(丙) · 재물(財)
    if (/^\s*\(\s*[㐀-鿿]/.test(after)) return false;      // 丁(火) 꼴 — 괄호 안 한자가 따로 소리를 받는다
    var a = after.replace(/^[\s·:—-]+/, ''), b = before.replace(/[\s·:—-]+$/, '');
    if (a.indexOf(rd) === 0 || b.slice(-rd.length) === rd) return false;   // 己卯 기묘일주 · 庚 경 · 금
    return true;
  }
  function annotate(text, ctxBefore, ctxAfter) {
    ctxBefore = ctxBefore || ''; ctxAfter = ctxAfter || '';
    // 丁(火) 꼴: 丁(정, 火·화) — 괄호 속 한자의 소리를 같은 괄호 안에
    text = String(text).replace(/([㐀-鿿]+)\(([㐀-鿿]+)\)/g, function (m, a, b) { var ra = reading(a), rb = reading(b); return ra && rb ? a + '(' + ra + ', ' + b + '·' + rb + ')' : m; });
    // 원문 글귀(金入鍊爐 終成大器)처럼 사전에 없는 덩어리가 섞인 줄은 세 글자 넘는 덩어리에 소리를 붙이지 않는다(반쪽만 붙지 않게)
    var partial = (String(text).match(RUN) || []).some(function (r) { return r.length >= 2 && !reading(r); });
    return String(text).replace(RUN, function (run, at, s) {
      if (partial && run.length >= 3) return run;
      var rd = reading(run); if (!rd) return run;
      var before = ctxBefore + s.slice(0, at), after = s.slice(at + run.length) + ctxAfter;
      return needs(run, rd, before, after) ? run + '(' + rd + ')' : run;
    });
  }
  var api = { annotate: annotate, reading: reading, MAP: MAP };
  root.MantraHanja = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  var doc = root.document; if (!doc || !doc.createTreeWalker || root.__mantraHanja) return; root.__mantraHanja = 1;
  var SKIP = 'script,style,textarea,input,select,option,svg,canvas,code,pre,[aria-hidden="true"],[data-nohj],[contenteditable="true"],' +
    '.ny-vh,.ny-gua .gx,.mt-natal,.tq-elb,.tq-sgb,.ring,.tq-car-stack li>i,.tq-ic,.tq-fc-ic,.seal-mark,.tq-bar,.natal-table,.nt-wrap,.hj-skip,#mantraAdmin';
  function skipped(n) { var e = n.parentElement; return !e || !!e.closest(SKIP); }
  // 이웃 글자 노드의 앞뒤 몇 글자(<b>丁</b>(정) 처럼 태그로 나뉜 경우)
  function near(n, dir) {
    var w = doc.createTreeWalker(doc.body, 4, null), s = ''; w.currentNode = n;
    for (var k = 0; k < 3 && s.length < 12; k++) { var m = dir > 0 ? w.nextNode() : w.previousNode(); if (!m) break; s = dir > 0 ? s + m.nodeValue : m.nodeValue + s; }
    return dir > 0 ? s.slice(0, 12) : s.slice(-12);
  }
  function fix(n) {
    var v = n.nodeValue; if (!v || !/[㐀-鿿]/.test(v) || skipped(n)) return;
    var nv = annotate(v, near(n, -1), near(n, 1)); if (nv !== v) n.nodeValue = nv;
  }
  function scan(el) {
    if (!el) return; if (el.nodeType === 3) return fix(el); if (el.nodeType !== 1 || el.closest && el.closest(SKIP)) return;
    var w = doc.createTreeWalker(el, 4, null), list = [], t; while ((t = w.nextNode())) list.push(t); list.forEach(fix);
  }
  var queue = [], busy = false;
  function flush() { busy = false; var q = queue; queue = []; q.forEach(function (n) { if (n.isConnected) scan(n); }); }
  function push(n) { queue.push(n); if (!busy) { busy = true; (root.requestAnimationFrame || setTimeout)(flush); } }
  function start() {
    scan(doc.body);
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'characterData') push(m.target); else for (var k = 0; k < m.addedNodes.length; k++) push(m.addedNodes[k]); }); })
      .observe(doc.body, { childList: true, subtree: true, characterData: true });
  }
  if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start);
})(typeof window !== 'undefined' ? window : globalThis);
