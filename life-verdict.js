/* 가족·인생 시기·돈·일·이동 솔직 판정(2026-12-16, 사용자 "추천대로 넣어 줘" — 부모·형제·자녀 속썩임, 초·중·말년, 말년 고독, 재물 그릇, 큰 손실 시기, 해고·좌천·승진 시기, 이동)
 *  · 만세력 원국 탭 상담자용 카드만(이 파일은 만세력 index.html 만 불러온다). 명리 용어 그대로, 솔직하게.
 *  · 엔진 값만 읽는다: SajuData 십성·강약, ch.cells(12신살·공망), ch.sinsal, ch.relations, ch.daeun.list(score), M.seunRange.
 *  · 수명·사망 시기는 넣지 않는다(틀렸을 때 피해가 크다).
 *  브라우저: window.MantraLife
 */
(function (root) {
  'use strict';
  var VERSION = 'life-3-2026-12-16';
  var PIL = ['year', 'month', 'day', 'hour'], PIL_K = { year: '연주', month: '월주', day: '일주', hour: '시주' };
  var r0 = function (v) { return Math.round(+v || 0); };
  var YM = { 0: 2, 4: 2, 8: 2, 2: 8, 6: 8, 10: 8, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 };   // 삼합 첫 글자 충 = 역마
  var BR = '子丑寅卯辰巳午未申酉戌亥';
  var clash = function (a, b) { return a >= 0 && b >= 0 && Math.abs(a - b) === 6; };
  var lvOf = function (s) { return s >= 5 ? 'high' : s >= 3 ? 'mid' : 'low'; };

  var BLUNT = {
    parent: { high: '부모 덕 약함 — 일찍 독립, 부모 이별·별거나 한쪽 부모와 인연 약함', mid: '부모와 거리감 — 도움보다 스스로 서는 편', low: '부모 인연 무난' },
    sibling: { high: '형제 덕 약함 — 형제가 짐이 되거나 재산 다툼', mid: '형제와 경쟁·서운함 — 돈은 섞지 말 것', low: '형제 인연 무난' },
    kid: { high: '자녀가 속 썩임 — 자녀 문제로 마음고생 큼', mid: '자녀와 부딪힘 — 사춘기·독립 시기 갈등', low: '자녀 걱정 적음' },
    lonely: { high: '말년 고독 — 자녀·배우자와 떨어져 혼자 지내기 쉬움', mid: '말년에 외로움 탐 — 모임·취미를 미리 만들 것', low: '말년 고독 신호 약함' },
    move: { high: '한곳에 오래 못 있음 — 이사·이직·해외 이동 잦음', mid: '이동수 있음 — 바깥으로 나가야 기회', low: '정착형 — 한 동네·한 직장 오래' },
    loss: { high: '큰 손실 구조 뚜렷 — 동업·보증·투자로 한 번에 크게 잃기 쉬움', mid: '손실 조심 구조 — 돈이 모이면 새는 길이 생김', low: '큰 손실 신호 약함' },
  };
  var NOTE = {
    parent: '대처: 부모 기대보다 내 길을 먼저, 부모와 돈 얽힘은 문서로',
    sibling: '대처: 형제와 동업·보증·공동명의 피하기, 상속은 미리 정리',
    kid: '대처: 간섭보다 거리 두기, 자녀 독립 시기를 앞당기는 편이 낫다',
    lonely: '대처: 50대부터 혼자서도 이어 갈 일·모임·신앙을 만들어 둘 것',
    move: '쓰임: 해외·출장·영업·무역·운송·여행업처럼 움직이는 일에서 풀림',
    loss: '대처: 동업·보증 거절, 큰돈은 나눠 넣고 운이 약한 해엔 확장 금지',
  };
  var LABEL = { parent: '부모 인연', sibling: '형제·자매', kid: '자녀가 속 썩임', lonely: '말년 고독', move: '이동·이주', loss: '큰 손실' };

  function build(M, ch, sd, opt) {
    if (!M || !ch || !sd || !sd.tenGods || !ch.pillars) return null;
    opt = opt || {};
    var male = sd.gender === 'M', tg = sd.tenGods || {}, g = sd.groups || {}, band = (sd.strength || {}).band || '';
    var weak = /약/.test(band), strong = /강/.test(band);
    var t = function (n) { return +tg[n] || 0; }, G = function (n) { return +g[n] || 0; };
    var P = ch.pillars, cells = ch.cells || {};
    var b = function (p) { return P[p] ? P[p].b : -1; };
    var st = {}; PIL.forEach(function (p) { ((ch.sinsal || {})[p] || []).forEach(function (s) { (st[s.name] = st[s.name] || []).push(p); }); });
    var has = function (n, ps) { return (st[n] || []).some(function (p) { return !ps || ps.indexOf(p) >= 0; }); };
    var rel = ch.relations || [];
    var relOf = function (type, a, c) { return rel.filter(function (r) { return r.kind === 'branch' && r.type === type && r.members && r.members.indexOf(a) >= 0 && (!c || r.members.indexOf(c) >= 0); }); };
    var stems = function (name) { return PIL.filter(function (p) { return p !== 'day' && sd.pillars[p] && sd.pillars[p].stemTG === name; }).length; };
    var gm = function (p) { return !!(cells[p] && cells[p].gongmang); };
    var hourOk = !!P.hour && !(ch.input && ch.input.unknownTime);
    var out = {}, add = function (k, pts, why) { var o = out[k] || (out[k] = { s: 0, why: [] }); o.s += pts; if (why) o.why.push(why); };
    var who = [];

    // ── 부모 인연: 연주(조상·부모)·월주(부모궁) 충형·공망, 아버지(편재)·어머니(정인) 별이 다쳤는가
    if (relOf('충', 'year', 'month').length) add('parent', 2, '연월 충 — 부모궁이 깨짐');
    if (relOf('형', 'year', 'month').length || relOf('원진', 'year', 'month').length) add('parent', 1, '연월 형·원진');
    if (relOf('충', 'month', 'day').length) add('parent', 1, '월일 충 — 부모와 내가 부딪힘');
    if (gm('year') || gm('month')) add('parent', 1, (gm('month') ? '월주' : '연주') + ' 공망');
    var dad = t('편재') + t('정재') * 0.5, mom = t('정인') + t('편인') * 0.5;
    if (dad < 4 && G('비겁') >= 25) { add('parent', 2, '재성 ' + r0(G('재성')) + '%에 비겁 ' + r0(G('비겁')) + '% — 아버지 별이 눌림'); who.push('아버지 쪽'); }
    else if (dad < 2) { add('parent', 1, '재성 없음 — 아버지 인연 엷음'); who.push('아버지 쪽'); }
    if (mom < 4 && G('재성') >= 30) { add('parent', 2, '인성 ' + r0(G('인성')) + '%에 재성 ' + r0(G('재성')) + '% — 재극인, 어머니 별이 눌림'); who.push('어머니 쪽'); }
    else if (G('인성') < 2) { add('parent', 1, '인성 없음 — 어머니 덕 엷음'); who.push('어머니 쪽'); }
    if (G('인성') >= 45) add('parent', 1, '인성 과다 — 부모 간섭·과보호');
    // ── 형제·자매: 비겁 많아 재산 다툼, 겁재, 월주(형제궁) 충
    if (G('비겁') >= 35 && G('재성') >= 8) add('sibling', 2, '비겁 ' + r0(G('비겁')) + '%가 재성을 나눔 — 군겁쟁재');
    if (t('겁재') >= 20) add('sibling', 2, '겁재 ' + r0(t('겁재')) + '%');
    else if (t('겁재') >= 12) add('sibling', 1, '겁재 ' + r0(t('겁재')) + '%');
    if (P.month && sd.pillars.month && /겁재/.test(sd.pillars.month.stemTG + sd.pillars.month.branchTG)) add('sibling', 1, '월주 겁재 — 형제궁에 경쟁자');
    if (relOf('충', 'month').length) add('sibling', 1, '월지 충 — 형제궁이 흔들림');
    if (G('비겁') < 5) add('sibling', 1, '비겁 ' + r0(G('비겁')) + '% — 형제 인연 적음·기댈 형제 없음');
    // ── 자녀가 속 썩임: 자녀궁(시주) 충·형·흉살, 자녀성(남 관성·여 식상) 과다·극
    if (hourOk) {
      if (relOf('충', 'hour').length) add('kid', 2, '시지 충 — 자녀궁 흔들림');
      if (relOf('형', 'hour').length || relOf('원진', 'hour').length) add('kid', 1, '시지 형·원진');
      ['백호대살', '양인살', '괴강살'].forEach(function (n) { if (has(n, ['hour'])) add('kid', 1, '시주 ' + n); });
      if (gm('hour')) add('kid', 1, '시주 공망');
    }
    if (male) {
      if (G('관성') >= 35) add('kid', 2, '관성 ' + r0(G('관성')) + '% — 자녀에게 휘둘림');
      if (G('관성') >= 5 && t('상관') >= 20) add('kid', 2, '상관 ' + r0(t('상관')) + '%가 관성(자녀)을 침');
    } else {
      if (G('식상') >= 35) add('kid', 2, '식상 ' + r0(G('식상')) + '% — 자녀에 매달림');
      if (G('식상') >= 5 && t('편인') >= 20) add('kid', 2, '편인 ' + r0(t('편인')) + '%가 식신(자녀)을 침 — 도식');
    }
    // ── 말년 고독: 시주 고신·과숙·고란·화개, 자녀성 약, 시지 공망·충
    if (hourOk) {
      if (has('고신살', ['hour']) || has('과숙살', ['hour'])) add('lonely', 2, '시주 ' + (has('고신살', ['hour']) ? '고신' : '과숙'));
      if (has('고란살')) add('lonely', 1, '고란살');
      if (cells.hour && cells.hour.sinsal12 === '화개살') add('lonely', 1, '시주 화개');
      if (gm('hour')) add('lonely', 1, '시주 공망');
      if (relOf('충', 'hour').length) add('lonely', 1, '시지 충');
    }
    if (!hourOk && (has('고신살') || has('과숙살'))) add('lonely', 1, '고신·과숙');
    var kidStar = male ? G('관성') : G('식상');
    if (kidStar < 5) add('lonely', 2, (male ? '관성' : '식상') + ' ' + r0(kidStar) + '% — 자녀 인연 엷음');
    // ── 이동: 역마·지살, 인신사해, 일지·월지 충
    var ym = 0; PIL.forEach(function (p) { var s = cells[p] && cells[p].sinsal12; if (s === '역마살') { ym++; add('move', p === 'day' || p === 'hour' ? 2 : 1, PIL_K[p] + ' 역마'); } else if (s === '지살') add('move', 1, PIL_K[p] + ' 지살'); });
    var yin = PIL.filter(function (p) { return [2, 8, 5, 11].indexOf(b(p)) >= 0; }).length;
    if (yin >= 3) add('move', 2, '인신사해 ' + yin + '자'); else if (yin === 2) add('move', 1, '인신사해 2자');
    if (relOf('충', 'day').length) add('move', 2, '일지 충 — 자리가 자주 바뀜');
    else if (relOf('충', 'month').length) add('move', 1, '월지 충');
    var abroad = ym > 0 && (stems('편재') > 0 || has('역마살', ['day', 'hour']) || (cells.day && cells.day.sinsal12 === '역마살'));
    // ── 큰 손실(구조): 군겁쟁재·재다신약·비겁 투간
    if (G('비겁') >= 35 && G('재성') >= 8) add('loss', 3, '군겁쟁재 — 비겁 ' + r0(G('비겁')) + '%');
    else if (G('비겁') >= 28) add('loss', 1, '비겁 ' + r0(G('비겁')) + '%');
    if (weak && G('재성') >= 35) add('loss', 3, '재다신약 — 감당 못 할 돈');
    if (stems('겁재')) add('loss', 1, '겁재 투간');
    if (t('편재') >= 20 && weak) add('loss', 1, '신약에 편재 ' + r0(t('편재')) + '% — 큰 판에 끌림');

    // ── 재물 그릇
    var cap = 0, capWhy = [], leak = [];
    if (strong) { cap += 2; capWhy.push('신강 — 돈을 감당하는 힘'); } else if (weak) { cap -= 1; capWhy.push('신약'); }
    if (G('재성') >= 15 && G('재성') <= 40) { cap += 2; capWhy.push('재성 ' + r0(G('재성')) + '%'); }
    else if (G('재성') < 5) { cap -= 2; capWhy.push('재성 ' + r0(G('재성')) + '% — 돈 별이 약함'); }
    if (G('식상') >= 12 && G('재성') >= 12) { cap += 2; capWhy.push('식상생재 — 벌어서 쌓는 흐름'); }
    if (G('관성') >= 12 && G('재성') >= 12 && !weak) { cap += 1; capWhy.push('재생관 — 돈이 자리로 이어짐'); }
    if (weak && G('재성') >= 35) leak.push('재다신약');
    if (G('비겁') >= 35 && G('재성') >= 8) leak.push('군겁쟁재');
    var capLv = cap >= 4 ? 'big' : cap >= 1 ? 'mid' : 'small';

    // ── 운: 대운으로 초·중·말년, 세운으로 손실·해고·승진·이동 해
    var dl = (ch.daeun && ch.daeun.list) || [];
    var stage = [['초년', 0, 29], ['중년', 30, 54], ['말년', 55, 84]].map(function (s) {
      var sum = 0, w = 0, best = null;
      dl.forEach(function (d) {
        var a0 = Math.max(d.startAge, s[1]), a1 = Math.min(d.startAge + 9, s[2]); if (a1 < a0) return;
        var v = d.score ? +d.score.total || 0 : 0, n = a1 - a0 + 1; sum += v * n; w += n;
        if (!best || v > best.v) best = { v: v, age: d.startAge };
      });
      // 대운이 시작되기 전 어린 시절은 월주 기운이라 점수 없이 뺀다
      var avg = w ? sum / w : 0;
      return { name: s[0], from: s[1], to: s[2], avg: avg, grade: avg >= 15 ? '좋음' : avg <= -15 ? '힘듦' : '무난', best: best };
    });
    var bestD = dl.filter(function (d) { return d.startAge <= 76; }).reduce(function (m, d) { var v = d.score ? +d.score.total || 0 : 0; return !m || v > m.v ? { v: v, age: d.startAge } : m; }, null);
    var worstD = dl.filter(function (d) { return d.startAge <= 76; }).reduce(function (m, d) { var v = d.score ? +d.score.total || 0 : 0; return !m || v < m.v ? { v: v, age: d.startAge } : m; }, null);
    var gr = stage.map(function (s) { return s.grade; }).join('');
    var head = gr === '힘듦무난좋음' || gr === '힘듦좋음좋음' || gr === '무난무난좋음' || gr === '힘듦힘듦좋음' || gr === '무난좋음좋음' || (stage[0].avg < stage[1].avg && stage[1].avg < stage[2].avg && stage[2].avg - stage[0].avg >= 20) ? '초년 고생 · 갈수록 핌(대기만성)'
      : stage[0].avg > stage[1].avg && stage[1].avg > stage[2].avg && stage[0].avg - stage[2].avg >= 20 ? '초년에 핌 · 갈수록 지킴이 중요'
        : stage[1].avg >= stage[0].avg + 10 && stage[1].avg >= stage[2].avg + 10 ? '중년에 핌 · 초년·말년은 평범'
          : stage[1].avg <= stage[0].avg - 10 && stage[1].avg <= stage[2].avg - 10 ? '중년이 고비 · 버티면 말년에 회복'
            // 2026-12-16 평균 차로 못 가른 경우 등급으로 다시 본다(초년 좋음·중년 힘듦인데 '고른 편'으로 나오던 것 수정)
            : stage[0].grade === '좋음' && (stage[1].grade === '힘듦' || stage[2].grade === '힘듦') ? '초년에 핌 · 갈수록 지킴이 중요'
              : stage[1].grade === '힘듦' && stage[2].grade !== '힘듦' ? '중년이 고비 · 버티면 말년에 회복'
                : stage[1].grade === '좋음' ? '중년에 핌 · 초년·말년은 평범'
                  : stage[0].grade === '힘듦' && stage[2].grade !== '힘듦' ? '초년 고생 · 갈수록 핌(대기만성)'
                    : stage[2].grade === '힘듦' && stage[0].grade !== '힘듦' ? '초년에 핌 · 갈수록 지킴이 중요'
                    : stage[0].grade === '좋음' && stage[2].grade !== '좋음' ? '초년에 핌 · 갈수록 지킴이 중요'
                      : '굴곡 고른 편 · 한 시기에 몰리지 않음';
    if (stage[2].grade === '힘듦' && out.lonely) add('lonely', 1, '말년 대운 약함');

    var now = opt.now || Date.now(), Y0 = M.yearPillarAt ? M.yearPillarAt(now).sajuYear : new Date(now).getFullYear();
    var seun = []; try { seun = M.seunRange(ch, Y0, Y0 + 14) || []; } catch (e) { seun = []; }
    var bAt = function (tgs) { return PIL.filter(function (p) { return sd.pillars[p] && tgs.indexOf(sd.pillars[p].branchTG) >= 0; }).map(b); };
    var jaeB = bAt(['정재', '편재']), gwanB = bAt(['정관', '편관']), dayB = b('day'), yBase = [b('year'), dayB];
    var sc = function (x) { return x.score ? +x.score.total || 0 : 0; };
    var gz = function (x) { return M.gzNameK ? M.gzNameK(x) : ''; };
    // rank: 신호가 많은(같으면 운 점수가 센) 해부터 골라 연도순으로 — 15년 안에 누구나 한 번은 있는 신호라 '가장 센 해'를 짚는다
    var yrs = function (fn, max, rank) { var a = seun.map(function (x) { var w = fn(x); return w && w.length >= 2 ? { y: x.year, gz: gz(x), why: w, sc: sc(x) } : null; }).filter(Boolean); if (rank) a.sort(function (p, q) { return q.why.length - p.why.length || (rank < 0 ? p.sc - q.sc : q.sc - p.sc); }); return a.slice(0, max || 3).sort(function (p, q) { return p.y - q.y; }); };
    var lossY = yrs(function (x) {
      var w = [];
      if (x.stemTG === '겁재' || x.branchTG === '겁재') w.push('겁재 운');
      else if ((x.stemTG === '비견' || x.branchTG === '비견') && G('비겁') >= 25) w.push('비견 운');
      if (jaeB.some(function (q) { return clash(q, x.b); })) w.push('재성 자리 충');
      if (sc(x) <= -20) w.push('운 점수 낮음');
      return w;
    });
    var fireY = yrs(function (x) {
      var w = [];
      if ((x.stemTG === '상관' || x.branchTG === '상관') && (G('관성') >= 8 || stems('정관'))) w.push('상관견관');
      if (gwanB.some(function (q) { return clash(q, x.b); })) w.push('관성 자리 충');
      if ((x.stemTG === '편관' || x.branchTG === '편관') && weak && G('관성') >= 25) w.push('신약에 관살 더해짐');
      if (!w.length || (w.length < 2 && sc(x) > -15)) return null;
      if (sc(x) <= -15) w.push('운 점수 낮음');
      return w;
    });
    var upY = yrs(function (x) {
      var w = [];
      if (/관/.test(x.stemTG + x.branchTG) && G('인성') >= 10) w.push('관인상생');
      if (/인/.test(x.stemTG + x.branchTG) && G('관성') >= 10) w.push('인성이 관을 받침');
      if (!w.length || sc(x) < 15) return null;
      if (x.stemTG === '정관') w.push('정관 투출');
      w.push('운 점수 높음');
      return w;
    });
    var moveY = yrs(function (x) {
      var w = [];
      if (yBase.some(function (q) { return q >= 0 && YM[q] === x.b; })) w.push(BR[x.b] + ' 역마 해');
      if (clash(dayB, x.b)) w.push('일지 충');
      if (clash(b('month'), x.b)) w.push('월지 충');
      return w;
    });

    // ── 몸: 사고·수술 조심 해 + 약한·넘치는 오행 부위(2026-12-16)
    var EL5 = ['목', '화', '토', '금', '수'], BEL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4], ds = P.day ? P.day.s : -1;
    var YANGIN = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 }, BAEKHO = ['0-4', '1-7', '2-10', '3-1', '4-4', '8-10', '9-1'], GOEGANG = ['6-4', '6-10', '8-4', '8-10', '4-10'];
    var CHEONEUL = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 7: [2, 6], 8: [5, 3], 9: [5, 3] };
    var fe = sd.fiveElements || {}, weakEl = EL5.filter(function (e) { return (+fe[e] || 0) <= 10; }), overEl = EL5.filter(function (e) { return (+fe[e] || 0) >= 40; });
    var ORGAN = { '목': '간·담·눈·근육·관절', '화': '심장·혈압·혈관·눈', '토': '위장·비장·소화·당', '금': '폐·호흡기·대장·피부', '수': '신장·방광·생식기·뼈·귀' };
    var press = weakEl.map(function (e) { return (EL5.indexOf(e) + 3) % 5; });   // 약한 오행을 치는 오행
    var bodyY = yrs(function (x) {
      var w = [], k = x.s + '-' + x.b;
      if (YANGIN[ds] === x.b) w.push('양인 세운');
      if (BAEKHO.indexOf(k) >= 0) w.push('백호 세운');
      if (GOEGANG.indexOf(k) >= 0) w.push('괴강 세운');
      if (clash(dayB, x.b)) w.push('일지 충');
      var pe = press.filter(function (q) { return Math.floor(x.s / 2) === q || BEL[x.b] === q; });
      if (pe.length) { var we = weakEl[press.indexOf(pe[0])]; w.push('약한 ' + we + (/[목금]/.test(we) ? '을' : '를') + ' 침'); }
      if (w.length < 2) return null;
      if (sc(x) <= -20) w.push('운 점수 낮음');
      return w;
    }, 2, -1);
    var useEl = (sd.usefulElements || {}).yong || '', heeEl = (sd.usefulElements || {}).hee || '';
    var exitY = yrs(function (x) {
      var w = [];
      if (/인/.test(x.stemTG)) w.push('인성 천간(공부·문서)');
      if (/관/.test(x.stemTG + x.branchTG) && /인/.test(x.stemTG + x.branchTG)) w.push('관인상생');
      if (!w.length || sc(x) < 25) return null;
      w.push('운 점수 좋음'); return w;
    }, 2, 1);
    var STORE = [4, 10, 1, 7];
    var homeY = yrs(function (x) {
      var w = [], hasIn = /인/.test(x.stemTG + x.branchTG), hasJae = /재/.test(x.stemTG + x.branchTG);
      if (hasIn && hasJae) w.push('인성(문서)·재성 함께');
      else if (hasIn) w.push('인성(문서) 운');
      if (STORE.indexOf(x.b) >= 0 && PIL.some(function (p) { return STORE.indexOf(b(p)) >= 0 && clash(b(p), x.b); })) w.push('재물 창고 열림(' + BR[x.b] + ' 충)');
      if (!w.length || (w.length < 2 && !(hasIn && hasJae)) || sc(x) < 0) return null;
      return w;
    });
    var guiY = yrs(function (x) {
      var w = [];
      if ((CHEONEUL[ds] || []).indexOf(x.b) >= 0) w.push('천을귀인 해');
      if (useEl && (EL5[Math.floor(x.s / 2)] === useEl || EL5[BEL[x.b]] === useEl)) w.push('용신 ' + useEl + ' 들어옴');
      else if (heeEl && (EL5[Math.floor(x.s / 2)] === heeEl || EL5[BEL[x.b]] === heeEl) && w.length) w.push('희신 ' + heeEl);
      var ce = w.indexOf('천을귀인 해') >= 0;
      if (!(ce && (w.length >= 2 || sc(x) >= 15)) && !(w.length && sc(x) >= 40)) return null;
      if (sc(x) >= 15) w.push('운 점수 높음');
      return w;
    }, 2, 1);
    var axis = function (k, years) { var o = out[k] || { s: 0, why: [] }; var lv = lvOf(o.s); return { k: k, label: LABEL[k], lv: lv, score: o.s, why: o.why, years: lv === 'low' ? [] : (years || []) }; };
    return {
      version: VERSION, from: Y0, to: Y0 + 14, male: male,
      family: [axis('parent'), axis('sibling'), axis('kid')], who: who.filter(function (q, i) { return who.indexOf(q) === i; }),
      life: { stage: stage, head: head, best: bestD, worst: worstD, lonely: axis('lonely') },
      money: { cap: capLv, capWhy: capWhy, leak: leak, loss: axis('loss', lossY) },
      work: { fire: fireY, up: upY, gwan: G('관성'), in: G('인성') },
      body: { years: bodyY, weak: weakEl.map(function (e) { return { el: e, organ: ORGAN[e] }; }), over: overEl.map(function (e) { return { el: e, organ: ORGAN[e] }; }) },
      good: { exam: exitY, home: homeY, gui: guiY },
      move: axis('move', moveY), abroad: abroad && lvOf((out.move || { s: 0 }).s) !== 'low',
    };
  }

  var esc0 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LV = { high: '강', mid: '중', low: '약' };
  var CAP = { big: ['큰 그릇', 'lv-good', '큰돈을 쥘 수 있는 구조 — 벌고 지키는 힘이 함께 있음'], mid: ['보통 그릇', 'lv-mid', '월급·사업으로 꾸준히 모으는 구조 — 한 방보다 쌓기'], small: ['작은 그릇', 'lv-bad', '큰돈보다 안정이 맞는 구조 — 무리한 확장은 손해'] };
  // 2026-12-16 카드 정리(사용자 "뚜렷한·주의할 신호를 몰아서 먼저, 무난하거나 좋은 신호는 따로"): 먼저 볼 신호 → 좋은 신호 → 무난한 항목(접힘)
  function consultHtml(v, o) {
    if (!v) return ''; o = o || {}; var esc = o.esc || esc0;
    var B = { alert: [], good: [], calm: [] };
    var yl = function (ys, lab) { return ys && ys.length ? '<span class="lv-s">' + lab + ys.map(function (q) { return '<b>' + q.y + '</b>(' + esc(q.gz) + ' ' + esc(q.why.join('·')) + ')'; }).join(' · ') + '</span>' : ''; };
    var row = function (grp, k, lv, cls, head, why, extra) { return '<div class="lv-row ' + cls + '"><span class="lv-k"><em>' + esc(grp) + '</em>' + esc(k) + (lv ? '<i>' + esc(lv) + '</i>' : '') + '</span><span class="lv-v"><b>' + esc(head) + '</b>' + (why ? '<span class="lv-s">' + esc(why) + '</span>' : '') + (extra || '') + '</span></div>'; };
    var ax = function (grp, a, ylab, extraTxt) {
      B[a.lv === 'low' ? 'calm' : 'alert'].push(row(grp, a.label, LV[a.lv], 'lv-' + a.lv, BLUNT[a.k][a.lv], a.why.join(' · ') || '해당 신호 없음',
        (extraTxt ? '<span class="lv-s">' + esc(extraTxt) + '</span>' : '') + yl(a.years, ylab) + (a.lv === 'low' ? '' : '<span class="lv-s lv-use">' + esc(NOTE[a.k]) + '</span>')));
    };
    var none = v.from + '~' + v.to + '년 사이 뚜렷한 해 없음';
    var yrRow = function (bucket, grp, k, ys, onTxt, offTxt, lab) { B[ys.length ? bucket : 'calm'].push(row(grp, k, ys.length ? '해 있음' : '', ys.length ? (bucket === 'good' ? 'lv-good' : 'lv-mid') : 'lv-low', ys.length ? onTxt : (offTxt || none), '', yl(ys, lab))); };
    v.family.forEach(function (a) { ax('가족 인연', a, '', a.k === 'parent' && a.lv !== 'low' && v.who.length ? '더 엷은 쪽: ' + v.who.join('·') : ''); });
    var L = v.life, lk = /고생|고비/.test(L.head) ? 'alert' : /핌/.test(L.head) ? 'good' : 'calm';
    B[lk].push(row('인생 시기', '언제 풀리나', '', 'lv-plain', L.head, L.stage.map(function (s) { return s.name + '(' + s.from + '~' + s.to + '세) ' + s.grade; }).join(' · '),
      (L.best ? '<span class="lv-s">가장 좋은 대운: <b>' + L.best.age + '~' + (L.best.age + 9) + '세</b>' + (L.worst && L.worst.age !== L.best.age ? ' · 가장 힘든 대운: <b>' + L.worst.age + '~' + (L.worst.age + 9) + '세</b>' : '') + '</span>' : '')));
    ax('인생 시기', L.lonely, '');
    var Mo = v.money, c = CAP[Mo.cap];
    B[Mo.cap === 'small' || Mo.leak.length ? 'alert' : Mo.cap === 'big' ? 'good' : 'calm'].push(row('돈', '재물 그릇', c[0], c[1], c[2] + (Mo.leak.length ? ' — 다만 들어와도 새는 구조(' + Mo.leak.join('·') + ')' : ''), Mo.capWhy.join(' · ')));
    ax('돈', Mo.loss, '조심할 해: ');
    var W = v.work;
    yrRow('alert', '일', '해고·좌천·관재', W.fire, '자리가 흔들리는 해가 있음 — 이 해엔 이직·충돌 미루기', '', '조심할 해: ');
    yrRow('good', '일', '승진·발탁', W.up, '자리가 올라가는 해가 있음 — 이 해에 시험·지원·도전', W.gwan < 5 && W.in < 5 ? '관성·인성이 약해 조직 승진보다 자기 일에서 풀림' : '', '좋은 해: ');
    ax('이동', v.move, '이동 해: ', v.abroad ? '해외 인연 있음 — 고향·국내보다 먼 곳에서 풀릴 수 있음' : '');
    var Bd = v.body;
    B.calm.push(row('몸', '약한 곳', '', Bd.weak.length ? 'lv-mid' : 'lv-low', Bd.weak.length ? Bd.weak.map(function (q) { return q.el + '(약함) — ' + q.organ; }).join(' · ') : '크게 모자란 오행 없음', Bd.over.length ? '넘치는 오행: ' + Bd.over.map(function (q) { return q.el + ' — ' + q.organ + ' 과열'; }).join(' · ') : ''));
    yrRow('alert', '몸', '사고·수술 조심 해', Bd.years, '다치거나 수술·입원 조심할 해 — 운전·운동·시술은 이 해에 무리하지 말 것' + (Bd.weak.length ? ' (약한 곳: ' + Bd.weak.map(function (q) { return q.organ; }).join(' · ') + ')' : ''), '', '조심할 해: ');
    var Gd = v.good;
    yrRow('good', '좋은 해', '시험·합격·자격', Gd.exam, '시험·자격증·승급 심사에 붙기 좋은 해', '', '좋은 해: ');
    yrRow('good', '좋은 해', '집 장만·부동산', Gd.home, '계약·문서·집 장만에 좋은 해', '', '좋은 해: ');
    yrRow('good', '좋은 해', '귀인 만나는 해', Gd.gui, '도와줄 사람이 나타나는 해 — 이 해의 인연은 잡을 것', '', '좋은 해: ');
    var h = '<p class="lv-g">먼저 볼 신호 · ' + B.alert.length + '</p>' + (B.alert.length ? B.alert.join('') : '<p class="lv-none">뚜렷한 주의 신호 없음</p>') +
      (B.good.length ? '<p class="lv-g lv-g-good">좋은 신호 · ' + B.good.length + '</p>' + B.good.join('') : '') +
      (B.calm.length ? '<details class="lv-more"><summary>무난한 항목 ' + B.calm.length + '개 보기</summary>' + B.calm.join('') + '</details>' : '');
    return '<section class="card lv-card"><div class="card-h"><h2>가족·인생 시기·돈·일·이동·몸 · 솔직 판정</h2><span class="note">상담자용 · 원국·대운·' + v.from + '~' + v.to + ' 세운</span></div>' + h +
      '<p class="note">옛 명리 신호(궁성 충·형·공망, 십성 많고 적음, 신살, 대운·세운 점수)가 겹친 정도입니다. 몸 부위는 오행으로 본 옛 경향이지 진단이 아니며, 수명·사망 시기는 다루지 않습니다. 고객에게 그대로 전하지 말고 상담 참고로만 쓰세요.</p></section>';
  }
  var CSS = '.lv-card .lv-row{display:grid;grid-template-columns:132px 1fr;gap:10px;padding:8px 0;border-top:1px dashed var(--line,#ddd);font-size:14px;line-height:1.55}.lv-card .lv-k{font-weight:800}.lv-card .lv-k i{font-style:normal;margin-left:6px;padding:0 7px;border-radius:999px;font-size:11.5px;color:#fff;background:var(--ink-3,#888);white-space:nowrap}.lv-card .lv-high .lv-k i,.lv-card .lv-bad .lv-k i{background:var(--bad,#d2462f)}.lv-card .lv-mid .lv-k i{background:#d98a2b}.lv-card .lv-low .lv-k i,.lv-card .lv-good .lv-k i{background:var(--good,#3f8f5a)}.lv-card .lv-s{display:block;color:var(--ink-3,#888);font-size:12.5px}.lv-card .lv-use{color:var(--ink-2,#666)}.lv-card .lv-g{margin:14px 0 2px;font-weight:900;font-size:13px;color:var(--seal,#b3402a)}.lv-card .lv-k em{display:block;font-style:normal;font-weight:700;font-size:11px;color:var(--ink-3,#999)}.lv-card .lv-g-good{color:var(--good,#3f8f5a)}.lv-card .lv-none{margin:6px 0;color:var(--ink-3,#888);font-size:13px}.lv-card .lv-more{margin-top:12px;border-top:1px solid var(--line,#ddd);padding-top:6px}.lv-card .lv-more>summary{cursor:pointer;font-weight:800;font-size:13px;color:var(--ink-2,#666);padding:6px 0}';
  function injectCss() { try { var d = root.document; if (!d || d.getElementById('lv-style')) return; var s = d.createElement('style'); s.id = 'lv-style'; s.textContent = CSS; d.head.appendChild(s); } catch (e) { } }
  root.MantraLife = { build: build, consultHtml: consultHtml, injectCss: injectCss, VERSION: VERSION, BLUNT: BLUNT };
})(typeof window !== 'undefined' ? window : globalThis);
