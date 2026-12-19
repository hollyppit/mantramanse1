/* 타임라인에 아직 안 쓰던 만세력 엔진을 맞는 장에 붙이는 블록(2026-11-15, 챕터 고도화 3묶음)
   · timeline_self_20 '전체 인생 흐름' ← /luck-cycle.js 대운 계절 구간(2026-12-16: 지지가 같은 계절(방합)인 대운끼리 최대 30년): 인생의 봄·여름·가을·겨울, 10년마다 계절 자리
   · timeline_self_03 '나의 타고난 기질' ← /gyeok-structure.js 대표 격국·주요 구조 요약
   · timeline_self_02 '내 사주를 자동차로 비유하면' ← 같은 격국 판정을 '설계도'로(성립·안정성)
   · 표시 전용: 엔진 결과를 읽기만 한다. 점수·용신·DB 문안 변경 없음. 엔진 모듈이 없거나 계산이 실패하면 블록을 붙이지 않는다.
   · viewer 가 R.EngineBlocks.set(Manse, ch)로 지금 사주를 알려 준다(본문 객체에는 원국 계산값이 없어서). 검사: tests/engine-blocks-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var cur = null;
  function set(M, ch) { cur = M && ch ? { M: M, ch: ch } : null; }
  var esc0 = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); };
  function box(kick, title, lead, body, note, E) {
    return '<section class="dp-embed dp fx eb-blk"><p class="fx-kick">' + E(kick) + '</p><h3 class="fx-title">' + E(title) + '</h3>' + (lead ? '<p class="fx-lead">' + E(lead) + '</p>' : '') + body + (note ? '<p class="fx-note">' + E(note) + '</p>' : '') + '</section>';
  }
  var TONE = { good: '순풍', mid: '보통', mixed: '좋고 나쁨이 섞임', bad: '맞바람' };
  var ROLE_PLAIN = { 용신: '가장 필요한 기운', 희신: '필요한 기운을 돕는 기운', 한신: '크게 돕지도 막지도 않는 기운', 기신: '넘치면 부담이 되는 기운', 구신: '부담을 거드는 기운' };
  function rolePlain(r) { var cond = /^조건부 /.test(r), k = String(r).replace(/^조건부 /, ''); return (ROLE_PLAIN[k] || k) + '(' + k + (cond ? ', 조건부' : '') + ')'; }
  function first(t) { var m = String(t || '').match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : String(t || ''); }

  // 전체 인생 흐름(2026-12-16 사용자 "대운에서도 지지로 30년을 묶어서 풀이", 만세력·타임라인과 같은 daeunSpans): 대운 지지가 같은 계절인 대운끼리 묶어
  //   인생의 봄·여름·가을·겨울 목록 + 지금 계절의 특징·나에게·10년마다 자리(들어오는·한창인·거두는). 대운이 바뀔 때(longSummary shifts)는 그대로 덧붙인다
  function cycle30(E) {
    var L = root.MantraLuckCycle; if (!L || !L.daeunSpans || !cur) return cycle30Old(E);
    var M = cur.M, ch = cur.ch, now = cur.now || Date.now(), sp;
    try { sp = L.daeunSpans(M, ch, { year: new Date(now + 9 * 3600e3).getUTCFullYear() }); } catch (e) { return cycle30Old(E); }
    if (!sp || !sp.length || !sp[0].season) return cycle30Old(E);
    var du = null; try { du = M.daeunAt(ch, now); } catch (e) { }
    var ck = du ? L.spanIndexOf(sp, ch.daeun.list.indexOf(du)) : -1, s = sp[ck >= 0 ? ck : 0];
    // 2026-12-16 사용자 "너무 글만 주르륵이야, 가독성 있게": 계절 카드 줄 → 지금 계절(요약 한 줄 + 10년 세 칸 + 나에게는) → 대운 바뀔 때(오름·내림 표시). 긴 문장은 접기
    var sents = function (t) { return String(t || '').match(/[^.!?]+[.!?]+/g) || (t ? [String(t)] : []); };
    var cutHook = function (h) { var t = String(h || '').replace(/^인생의 [^·]+· /, ''), p = t.split(' — '); return { h: p[0] || t, t: p[1] || '' }; };
    var curI = du ? ch.daeun.list.indexOf(du) : -1;
    var cards = sp.map(function (x, k) { var hk = cutHook(x.hook);
      return '<li class="lsz-s e' + x.mainEl + (k === ck ? ' now' : k < ck ? ' past' : '') + '">' + (k === ck ? '<i class="lsz-tag">지금</i>' : '') +
        '<b class="lsz-n">' + E('인생의 ' + x.season) + '</b><span class="lsz-a">' + E(x.startAge + '~' + x.endAge + '세') + '</span>' +
        '<small class="lsz-y">' + E(x.startYear + '~' + x.endYear + '년 · ' + x.items.map(function (q) { return M.BR[q.b]; }).join('') + ' 대운') + '</small>' +
        '<span class="lsz-h">' + E(hk.h) + '</span>' + (hk.t ? '<span class="lsz-t">' + E(hk.t) + '</span>' : '') + '</li>'; }).join('');
    var tr = sents(s.steps.trait), im = sents(s.steps.impact);
    var lead = tr.slice(0, 2).join(' ').trim(), trRest = tr.slice(2).join(' ').trim(), me = im.slice(0, 2).join(' ').trim(), meRest = im.slice(2).join(' ').trim();
    var dec = s.decades.map(function (d) { return '<li class="lsz-d p-' + E(d.pos || '') + (d.i === curI ? ' now' : '') + '">' + (d.i === curI ? '<i class="lsz-tag">지금</i>' : '') + '<span class="lsz-dp">' + E(d.posWord) + '</span><b>' + E(d.head) + '</b><span>' + E(d.text) + '</span></li>'; }).join('');
    var shs = []; try { var ls = L.longSummary ? L.longSummary(M, ch, { ms: now }) : null; shs = ls ? ls.shifts : []; } catch (e) { shs = []; }
    var sh = shs.map(function (t) { var m = String(t.text || '').match(/^([^:]+):\s*(.*)$/); return '<li class="' + (t.dir === 'up' ? 'up' : t.dir === 'down' ? 'down' : 'flat') + '"><i aria-hidden="true">' + (t.dir === 'up' ? '▲' : t.dir === 'down' ? '▼' : '■') + '</i><b>' + E(m ? m[1] : '') + '</b><span>' + E(m ? m[2] : t.text) + '</span></li>'; }).join('');
    var more = (trRest || meRest) ? '<details class="lsz-more"><summary>이 계절 풀이 더 읽기</summary>' + (trRest ? '<p>' + E(trRest) + '</p>' : '') + (meRest ? '<p>' + E(meRest) + '</p>' : '') + '</details>' : '';
    return box('運路 · 인생의 사계절', '내 인생은 지금 어느 계절일까', '인생에도 봄·여름·가을·겨울이 있어요. 한 계절이 길면 30년까지 가요. 겨울이라고 나쁜 게 아니라, 계절마다 할 일이 다를 뿐이에요.',
      '<div class="lsz"><ol class="lsz-row">' + cards + '</ol>' +
      '<section class="lsz-cur e' + s.mainEl + '"><p class="lsz-k">' + E((ck >= 0 ? '지금 지나는 ' : '') + '인생의 ' + s.season) + '<small>' + E(s.startAge + '~' + s.endAge + '세 · ' + s.startYear + '~' + s.endYear + '년') + '</small></p>' +
      (lead ? '<p class="lsz-lead">' + E(lead) + '</p>' : '') +
      (dec ? '<p class="lsz-sub">10년씩 나눠 보면</p><ol class="lsz-dec">' + dec + '</ol>' : '') +
      (me ? '<div class="lsz-me"><b>나에게는</b><p>' + E(me) + '</p></div>' : '') + more + '</section>' +
      (sh ? '<div class="lsz-sh"><p class="lsz-sub">10년이 바뀔 때</p><ul>' + sh + '</ul></div>' : '') + '</div>',
      '계절 묶음은 대운 지지 기준이에요. 같은 계절 안에서도 10년마다 흐름은 따로 보고, 대운마다의 흐름 상태는 운세 흐름 탭의 대운 막대와 같은 계산이에요.', E);
  }
  function cycle30Old(E) {
    var L = root.MantraLuckCycle; if (!L || !L.longSummary || !cur) return '';
    var r; try { r = L.longSummary(cur.M, cur.ch, { ms: cur.now }); } catch (e) { return ''; }
    if (!r || r.rows.length < 2) return '';
    var li = r.rows.map(function (x) { return '<li><b>' + E((x.tense === 'now' ? '지금 · ' : x.tense === 'past' ? '지난 · ' : '다음 · ') + x.startAge + '세 ' + x.gz + ' 대운') + '</b> ' + E(x.text) + '</li>'; }).join('');
    var sh = r.shifts.map(function (t) { return '<li>' + E(t.text) + '</li>'; }).join('');
    return box('運路 · 앞으로의 대운', '지난 10년, 지금 10년, 다음 10년', '지난 10년과 지금이 왜 이렇게 다른지, 다음 10년에는 뭐가 달라지는지 차례로 적었어요.', '<ul class="fx-ul">' + li + '</ul>' + (sh ? '<p><b>10년이 바뀔 때</b></p><ul class="fx-ul">' + sh + '</ul>' : ''),
      '세 대운을 하나의 오행이나 하나의 점수로 묶지 않았어요. 대운마다의 흐름 상태는 운세 흐름 탭의 대운 막대와 같은 계산이에요.', E);
  }
  function gyeok() { var GS = root.MantraGyeokStructure; if (!GS || !cur) return null; try { return GS.analyze(cur.M, cur.ch); } catch (e) { return null; } }
  // 나의 타고난 기질: 격국 요약
  function gyeokSummary(E) {
    if (R.FlowChapters && R.FlowChapters.on) return '';   // 흐름·격국 장(timeline_self_gyeok)이 들어가 있으면 같은 내용이라 뺀다
    var g = gyeok(); if (!g) return '';
    var rep = g.rep, li = [];
    li.push('<li><b>' + E(rep.type === 'hold' ? '격국 판정 유보' : rep.name) + '</b> ' + E(rep.type === 'hold' ? '한마디로 딱 잘라 말하기 어려운 사람이에요. 상황에 따라 다른 모습이 나와요.' : rep.easy.replace(/구조입니다\.$/, '구조예요.')) + (rep.type === 'jeong' ? '<small>' + E((rep.establishLabel || '') + ' · ' + (rep.stabilityLabel || '')) + '</small>' : '') + '</li>');
    g.major.slice(0, 2).forEach(function (o) { li.push('<li><b>' + E(o.name) + '</b> ' + E(String(o.txt.easy).replace(/흐름입니다\.$/, '흐름이에요.').replace(/구조입니다\.$/, '구조예요.')) + '</li>'); });
    return box('命簿 · 사주의 뼈대', '기질을 받치는 사주의 뼈대', '겉으로 보이는 성격 밑에는 잘 안 바뀌는 속 성격이 있어요. 급할 때 튀어나오는 게 바로 이거예요.', '<ul class="fx-ul">' + li.join('') + '</ul>',
      '격국은 짜임새를 읽는 한 가지 틀이라, 이것만으로 성격이나 길흉을 정하지 않아요.', E);
  }
  // 자동차 비유: 격국 = 설계도, 안정성 = 차체 상태
  var BODY = { seong: '필요한 부품이 다 있어서 웬만해서는 안 흔들리는 차예요.', rescued: '덜컹거릴 때는 있어도 브레이크가 잘 듣는 차예요.', plain: '크게 좋은 부품도, 말썽 부리는 부품도 없는 무난한 차예요. 잘 맞는 때가 오면 속도가 확 붙어요.', pa: '길이 험하면 많이 흔들리는 차예요. 힘든 일이 몰리기 전에 쉬는 날과 기댈 사람을 미리 챙겨 두세요.', hold: '한 종류로 딱 나누기 어려운 차예요. 어떤 길을 달리느냐에 따라 다르게 달려요.' };
  // 격국마다 잘 달리는 길 한 줄(고객용 쉬운 말). gyeok-structure.js 의 good 문장은 상담용이라 괄호에 그대로 넣지 않는다(2026-12-20)
  var ROAD = { 정관: '규칙과 역할이 분명한 곳에서 차근차근 올라갈 때 가장 잘 달려요.', 편관: '책임도 크고 결정권도 있는 자리에서 가장 잘 달려요.', 정재: '일한 만큼 쌓이는 곳에서 꾸준히 갈 때 가장 잘 달려요.', 편재: '떠오른 생각을 실제 거래로 바꿀 수 있는 곳에서 가장 잘 달려요.', 식신: '좋아하는 걸 꾸준히 만들어 돈으로 바꾸는 길에서 가장 잘 달려요.', 상관: '재주를 갈고닦아 전문가로 인정받는 길에서 가장 잘 달려요.', 정인: '공부한 것이 자격과 자리로 이어지는 길에서 가장 잘 달려요.', 편인: '남들이 잘 모르는 분야를 깊이 파고드는 길에서 가장 잘 달려요.', 건록: '내 힘을 마음껏 쓸 일이 있는 곳에서 가장 잘 달려요.', 양인: '빠른 결단이 필요한 자리에서 가장 잘 달려요.', 월겁: '목표와 규칙이 분명해서 경쟁심을 쏟을 수 있는 곳에서 가장 잘 달려요.' };
  function roadOf(name) { var k = Object.keys(ROAD).filter(function (x) { return String(name).replace('칠살', '편관').indexOf(x) >= 0; })[0]; return k ? ROAD[k] : '나에게 맞는 환경을 고르면 가장 잘 달려요.'; }
  function carPlan(E) {
    var g = gyeok(); if (!g) return '';
    var rep = g.rep, st = rep.type === 'special' ? 'seong' : rep.type === 'hold' ? 'hold' : (rep.stability || 'plain');
    var li = '<li><b>설계도 · ' + E(rep.type === 'hold' ? '판정 유보' : rep.name) + '</b> ' + E(rep.type === 'special' ? '한 가지만 아주 잘하도록 만든 차예요. 이것저것 하지 말고 잘하는 길로만 달리세요.' : rep.type === 'hold' ? '' : roadOf(rep.name)) + '</li>' +
      '<li><b>차체 상태</b> ' + E(BODY[st] || BODY.plain) + '</li>' +
      (g.major.length ? '<li><b>달린 장치</b> ' + E(g.major.map(function (o) { return o.name; }).join(' · ')) + '<small>' + E(g.major.map(function (o) { return o.txt.short || ''; }).filter(Boolean).join(' / ')) + '</small></li>' : '');
    return box('命簿 · 설계도', '이 차의 설계도와 차체 상태', '엔진이 같아도 설계도와 차체가 다르면 달리는 모습이 달라요. 당신 차는 이래요.', '<ul class="fx-ul">' + li + '</ul>', '격국 판정은 오행·강약 탭의 사주 격국 분석과 같은 계산이에요.', E);
  }
  var MAP = { timeline_self_20: cycle30, timeline_self_03: gyeokSummary, timeline_self_02: carPlan };
  // 같은 계약 장이 옛 장 여러 개로 나뉘어 보일 때(게시 목차가 없는 기본 목차) 블록은 한 사람에게 한 번만
  function html(c, esc) { var id = c && (c.editorialContractId || c.id), f = MAP[id]; if (!f) return ''; var FO = R.FactOnce, sd = c.readingVisualData; if (FO && sd && c.id && !FO.own(sd, 'eb:' + id, c.id)) return ''; try { return f(esc || esc0) || ''; } catch (e) { return ''; } }
  R.EngineBlocks = { set: set, html: html, MAP: MAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.EngineBlocks;
})(typeof window !== 'undefined' ? window : globalThis);
